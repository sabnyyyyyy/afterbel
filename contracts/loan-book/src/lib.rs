#![no_std]
//! Fixed-term loans against test stocks, funded by a shared lender pool.
//!
//! The promise to a borrower: while the US market is closed, a loan can always be repaid or
//! topped up, and never be liquidated. A margin call starts a cure period that needs both
//! clock time and market-open time to run out. When collateral must be sold, only enough to
//! make the loan healthy again is taken.

use shared::{
    bump_instance, mul_down, mul_up, PriceGuardClient, Quote, StockDeskClient, BPS, TTL_EXTEND,
    TTL_THRESHOLD,
};
use soroban_sdk::{
    auth::{ContractContext, InvokerContractAuthEntry, SubContractInvocation},
    contract, contractimpl, panic_with_error, token, vec, Address, Env, IntoVal, Symbol, Vec,
};

mod math;
mod pool;
#[cfg(test)]
mod test;
mod types;

pub use types::*;

const MAX_LOANS_PER_BORROWER: u32 = 20;
/// Pool shares of the very first deposit that nobody owns (0.0001 dollars). Without them one
/// remaining share could own a large pool, and rounding would eat into the next deposit.
const LOCKED_SHARES: i128 = 1_000;

#[contract]
pub struct LoanBook;

#[contractimpl]
impl LoanBook {
    pub fn __constructor(env: Env, admin: Address, treasury: Address, config: Config) {
        let terms_ok = !config.terms.is_empty()
            && config
                .terms
                .iter()
                .all(|t| t.seconds > 0 && t.fee_bps > 0 && t.fee_bps as i128 <= BPS);
        if !terms_ok
            || config.min_loan <= 0
            || config.reserve_bps as i128 + config.platform_bps as i128 > BPS
            || config.max_utilization_bps as i128 > BPS
            || config.fee_vesting_seconds == 0
        {
            panic_with_error!(&env, Error::InvalidConfig);
        }
        let s = env.storage().instance();
        s.set(&Key::Admin, &admin);
        s.set(&Key::Treasury, &treasury);
        s.set(&Key::Config, &config);
        s.set(&Key::Paused, &false);
        s.set(&Key::NextLoan, &1u64);
        s.set(&Key::Assets, &Vec::<Address>::new(&env));
        pool::save(
            &env,
            &Pool {
                cash: 0,
                principal: 0,
                reserve: 0,
                platform: 0,
                shares: 0,
                vesting: 0,
                vesting_start: 0,
                vesting_end: 0,
            },
        );
    }

    // ---------------------------------------------------------------- admin

    /// List a stock or change its limits. Open loans keep the limits they started with.
    pub fn set_market(env: Env, asset: Address, risk: Risk, debt_cap: i128) {
        admin(&env).require_auth();
        let ordered = risk.closed_ltv > 0
            && risk.closed_ltv <= risk.open_ltv
            && risk.open_ltv <= risk.cure_ltv
            && risk.cure_ltv < risk.call_ltv
            && risk.call_ltv < risk.hard_ltv;
        // A loan at the hard limit must still be able to pay the bonus in full.
        let solvent = risk.hard_ltv as i128 * (BPS + risk.bonus_bps as i128) <= BPS * BPS;
        if !ordered || !solvent || debt_cap < 0 {
            panic_with_error!(&env, Error::InvalidConfig);
        }
        let principal = match find_market(&env, &asset) {
            Some(m) => m.principal,
            None => {
                let mut assets = Self::assets(env.clone());
                assets.push_back(asset.clone());
                env.storage().instance().set(&Key::Assets, &assets);
                0
            }
        };
        let market = Market {
            risk,
            debt_cap,
            principal,
        };
        put(&env, &Key::Market(asset), &market);
        bump_instance(&env);
    }

    /// Stop or resume new loans. Repaying, topping up and withdrawing cannot be paused.
    pub fn set_paused(env: Env, paused: bool) {
        admin(&env).require_auth();
        env.storage().instance().set(&Key::Paused, &paused);
    }

    /// Change who receives the platform's share of fees.
    pub fn set_treasury(env: Env, treasury: Address) {
        admin(&env).require_auth();
        env.storage().instance().set(&Key::Treasury, &treasury);
        bump_instance(&env);
    }

    /// Send the platform's share of fees to the treasury. Anyone may call this: the money
    /// can only go to that one address, and only this share can leave.
    pub fn claim_platform_fees(env: Env) -> i128 {
        let mut pool = pool::load(&env);
        let usd = pool.platform;
        require_positive(&env, usd);
        pool.platform = 0;
        pool::save(&env, &pool);
        let treasury = Self::treasury(env.clone());
        usd_client(&env).transfer(&env.current_contract_address(), &treasury, &usd);
        bump_instance(&env);
        PlatformFeesClaimed { treasury, usd }.publish(&env);
        usd
    }

    // --------------------------------------------------------------- lenders

    pub fn deposit(env: Env, lender: Address, usd: i128) -> i128 {
        lender.require_auth();
        require_positive(&env, usd);
        let now = env.ledger().timestamp();
        let mut pool = pool::load(&env);
        let minted = pool::shares_for(&env, &pool, usd, now);
        let shares = if pool.shares == 0 {
            minted - LOCKED_SHARES
        } else {
            minted
        };
        require_positive(&env, shares);
        pool.cash += usd;
        pool.shares += minted;
        pool::save(&env, &pool);
        let held = Self::shares_of(env.clone(), lender.clone());
        put(&env, &Key::Shares(lender.clone()), &(held + shares));
        usd_client(&env).transfer(&lender, env.current_contract_address(), &usd);
        bump_instance(&env);
        Deposited {
            lender,
            usd,
            shares,
        }
        .publish(&env);
        shares
    }

    pub fn withdraw(env: Env, lender: Address, shares: i128) -> i128 {
        lender.require_auth();
        require_positive(&env, shares);
        let held = Self::shares_of(env.clone(), lender.clone());
        if shares > held {
            panic_with_error!(&env, Error::InsufficientShares);
        }
        let mut pool = pool::load(&env);
        let usd = pool::usd_for(&pool, shares, env.ledger().timestamp());
        require_positive(&env, usd);
        if usd > pool.cash {
            panic_with_error!(&env, Error::PoolLiquidity);
        }
        pool.cash -= usd;
        pool.shares -= shares;
        pool::save(&env, &pool);
        put(&env, &Key::Shares(lender.clone()), &(held - shares));
        usd_client(&env).transfer(&env.current_contract_address(), &lender, &usd);
        bump_instance(&env);
        Withdrawn {
            lender,
            usd,
            shares,
        }
        .publish(&env);
        usd
    }

    // ------------------------------------------------------------- borrowers

    pub fn borrow(
        env: Env,
        borrower: Address,
        asset: Address,
        collateral: i128,
        usd: i128,
        term_index: u32,
    ) -> u64 {
        borrower.require_auth();
        require_positive(&env, collateral);
        let config = Self::config(env.clone());
        if env.storage().instance().get(&Key::Paused).unwrap_or(false) {
            panic_with_error!(&env, Error::BorrowingPaused);
        }
        if usd < config.min_loan {
            panic_with_error!(&env, Error::InvalidAmount);
        }
        let term = config
            .terms
            .get(term_index)
            .unwrap_or_else(|| panic_with_error!(&env, Error::UnknownTerm));
        let mut market = Self::market(env.clone(), asset.clone());
        let mut pool = pool::load(&env);

        let available = mul_down(
            pool.cash + pool.principal,
            config.max_utilization_bps as i128,
            BPS,
        ) - pool.principal;
        if usd > available.min(pool.cash) {
            panic_with_error!(&env, Error::PoolLiquidity);
        }
        if market.principal + usd > market.debt_cap {
            panic_with_error!(&env, Error::DebtCapReached);
        }
        let mut ids = Self::loans_of(env.clone(), borrower.clone());
        if ids.len() >= MAX_LOANS_PER_BORROWER {
            panic_with_error!(&env, Error::TooManyLoans);
        }

        let now = env.ledger().timestamp();
        let id: u64 = env.storage().instance().get(&Key::NextLoan).unwrap();
        let loan = Loan {
            id,
            borrower: borrower.clone(),
            asset: asset.clone(),
            collateral,
            principal: usd,
            fee: math::fee_for(
                usd,
                term.fee_bps,
                config.min_fee_seconds as i128,
                term.seconds as i128,
            ),
            fee_time: now + config.min_fee_seconds,
            fee_bps: term.fee_bps,
            term: term.seconds,
            opened: now,
            due: now + term.seconds,
            risk: market.risk.clone(),
            call: Vec::new(&env),
        };
        require_within_borrow_limit(&env, &loan, now);

        pool.cash -= usd;
        pool.principal += usd;
        pool::save(&env, &pool);
        market.principal += usd;
        put(&env, &Key::Market(asset.clone()), &market);
        env.storage().instance().set(&Key::NextLoan, &(id + 1));
        ids.push_back(id);
        put(&env, &Key::LoansOf(borrower.clone()), &ids);
        save_loan(&env, &loan);

        let me = env.current_contract_address();
        token::TokenClient::new(&env, &asset).transfer(&borrower, &me, &collateral);
        usd_client(&env).transfer(&me, &borrower, &usd);
        bump_instance(&env);
        Borrowed {
            borrower,
            loan_id: id,
            asset,
            collateral,
            usd,
            due: loan.due,
        }
        .publish(&env);
        id
    }

    /// Repay up to `usd`; anything above the debt comes straight back. Anyone may pay. Works at any hour
    /// and without a price. Returns the amount taken.
    pub fn repay(env: Env, payer: Address, loan_id: u64, usd: i128) -> i128 {
        payer.require_auth();
        require_positive(&env, usd);
        let now = env.ledger().timestamp();
        let mut loan = Self::loan(env.clone(), loan_id);
        let paid = usd.min(loan.principal + math::fee_at(&loan, now));
        collect(&env, &payer, usd, paid);
        apply_payment(&env, &mut loan, paid, false);
        let remaining = loan.principal + loan.fee;
        settle(&env, loan);
        Repaid {
            loan_id,
            payer,
            usd: paid,
            remaining,
        }
        .publish(&env);
        paid
    }

    /// Add collateral. Anyone may add; works at any hour and without a price.
    pub fn add_collateral(env: Env, payer: Address, loan_id: u64, shares: i128) {
        payer.require_auth();
        require_positive(&env, shares);
        let mut loan = Self::loan(env.clone(), loan_id);
        token::TokenClient::new(&env, &loan.asset).transfer(
            &payer,
            env.current_contract_address(),
            &shares,
        );
        loan.collateral += shares;
        CollateralChanged {
            loan_id,
            collateral: loan.collateral,
        }
        .publish(&env);
        settle(&env, loan);
    }

    /// Take back collateral the loan does not need.
    pub fn withdraw_collateral(env: Env, loan_id: u64, shares: i128) {
        let mut loan = Self::loan(env.clone(), loan_id);
        loan.borrower.require_auth();
        require_positive(&env, shares);
        let now = env.ledger().timestamp();
        if !loan.call.is_empty() || now >= loan.due {
            panic_with_error!(&env, Error::LoanCalled);
        }
        if shares >= loan.collateral {
            panic_with_error!(&env, Error::InvalidAmount);
        }
        loan.collateral -= shares;
        require_within_borrow_limit(&env, &loan, now);
        save_loan(&env, &loan);
        token::TokenClient::new(&env, &loan.asset).transfer(
            &env.current_contract_address(),
            &loan.borrower,
            &shares,
        );
        CollateralChanged {
            loan_id,
            collateral: loan.collateral,
        }
        .publish(&env);
    }

    /// Sell just enough collateral on the desk to clear the whole debt and return the rest,
    /// in one transaction. Fails if more than `max_shares` would be sold.
    pub fn sell_to_repay(env: Env, loan_id: u64, max_shares: i128) -> i128 {
        let mut loan = Self::loan(env.clone(), loan_id);
        loan.borrower.require_auth();
        let config = Self::config(env.clone());
        let desk = StockDeskClient::new(&env, &config.desk);
        let debt = loan.principal + math::fee_at(&loan, env.ledger().timestamp());

        // Size the sale from the desk's own quote, then step over rounding.
        let whole = desk.quote_sell(&loan.asset, &loan.collateral);
        if whole < debt {
            panic_with_error!(&env, Error::LtvTooHigh);
        }
        let mut shares = mul_up(loan.collateral, debt, whole);
        if desk.quote_sell(&loan.asset, &shares) < debt {
            shares = (shares + 1 + shares / 1_000_000).min(loan.collateral);
        }
        if shares > max_shares {
            panic_with_error!(&env, Error::Slippage);
        }

        let me = env.current_contract_address();
        env.authorize_as_current_contract(vec![
            &env,
            InvokerContractAuthEntry::Contract(SubContractInvocation {
                context: ContractContext {
                    contract: loan.asset.clone(),
                    fn_name: Symbol::new(&env, "transfer"),
                    args: (me.clone(), config.desk.clone(), shares).into_val(&env),
                },
                sub_invocations: vec![&env],
            }),
        ]);
        let usd = desk.sell(&me, &loan.asset, &shares, &debt);
        loan.collateral -= shares;
        apply_payment(&env, &mut loan, debt, false);
        if usd > debt {
            usd_client(&env).transfer(&me, &loan.borrower, &(usd - debt));
        }
        Repaid {
            loan_id,
            payer: loan.borrower.clone(),
            usd: debt,
            remaining: 0,
        }
        .publish(&env);
        settle(&env, loan);
        shares
    }

    /// Send collateral that could not be returned when its loan closed. Anyone may call this:
    /// it can only go to the borrower.
    pub fn claim_collateral(env: Env, borrower: Address, asset: Address) -> i128 {
        let key = Key::Unreturned(borrower.clone(), asset.clone());
        let shares = Self::unreturned(env.clone(), borrower.clone(), asset.clone());
        require_positive(&env, shares);
        env.storage().persistent().remove(&key);
        token::TokenClient::new(&env, &asset).transfer(
            &env.current_contract_address(),
            &borrower,
            &shares,
        );
        bump_instance(&env);
        shares
    }

    // --------------------------------------------------- margin calls, open to anyone

    /// Start the cure period of a loan that is over its call limit or past due.
    pub fn margin_call(env: Env, loan_id: u64) {
        let mut loan = Self::loan(env.clone(), loan_id);
        let now = env.ledger().timestamp();
        let quote = open_quote(&env, &loan.asset);
        let ltv = loan_ltv(&loan, &quote, now);
        let reason = if now >= loan.due {
            CallReason::Overdue
        } else if ltv >= loan.risk.call_ltv {
            CallReason::Ltv
        } else {
            panic_with_error!(&env, Error::LoanHealthy)
        };
        if let Some(call) = loan.call.first() {
            // A price call may turn into an overdue call, with its own cure period. Not when
            // the loan can already be liquidated: that would buy the borrower extra time.
            let upgrade = reason == CallReason::Overdue && call.reason == CallReason::Ltv;
            if !upgrade || liquidatable(&env, &loan, &quote, now) > 0 {
                panic_with_error!(&env, Error::LoanCalled);
            }
        }
        loan.call = vec![
            &env,
            MarginCall {
                reason: reason.clone(),
                started: now,
                open_seconds: guard(&env).open_seconds(),
            },
        ];
        save_loan(&env, &loan);
        Called {
            loan_id,
            reason,
            ltv,
        }
        .publish(&env);
    }

    /// End a margin call after the price has recovered.
    pub fn clear_call(env: Env, loan_id: u64) {
        let loan = Self::loan(env.clone(), loan_id);
        if loan.call.is_empty() || !cured(&env, &loan) {
            panic_with_error!(&env, Error::LoanCalled);
        }
        settle(&env, loan);
    }

    /// Repay part of an unhealthy loan and receive collateral worth that plus the bonus.
    /// `max_usd` limits the payment and `min_shares` the collateral received.
    /// Returns (USD paid, shares received).
    pub fn liquidate(
        env: Env,
        liquidator: Address,
        loan_id: u64,
        max_usd: i128,
        min_shares: i128,
    ) -> (i128, i128) {
        liquidator.require_auth();
        require_positive(&env, max_usd);
        let config = Self::config(env.clone());
        let mut loan = Self::loan(env.clone(), loan_id);
        let now = env.ledger().timestamp();
        let quote = open_quote(&env, &loan.asset);

        let due_now = liquidatable(&env, &loan, &quote, now);
        if due_now == 0 {
            let error = if loan.call.is_empty() {
                Error::LoanHealthy
            } else {
                Error::CureRunning
            };
            panic_with_error!(&env, error);
        }
        let debt = loan.principal + math::fee_at(&loan, now);
        let value = math::value(loan.collateral, quote.price);
        let payable = math::payable(value, &loan.risk);
        // The collateral no longer covers the debt. It must then go in one piece, so the loss
        // is booked at once instead of surviving as a loan with nothing behind it.
        let wiped_out = payable < debt;
        let usd = due_now.min(max_usd);
        if usd < due_now && (wiped_out || usd < config.min_loan) {
            panic_with_error!(&env, Error::InvalidAmount);
        }
        let shares = if wiped_out {
            loan.collateral
        } else {
            math::seized(usd, quote.price, &loan.risk).min(loan.collateral)
        };
        if shares < min_shares {
            panic_with_error!(&env, Error::Slippage);
        }

        let me = env.current_contract_address();
        collect(&env, &liquidator, max_usd, usd);
        apply_payment(&env, &mut loan, usd, true);
        loan.collateral -= shares;
        let loss = if wiped_out { loan.principal } else { 0 };
        if wiped_out {
            if loss > 0 {
                let mut pool = pool::load(&env);
                let from_reserve = pool::take_loss(&mut pool, loss, now);
                pool::save(&env, &pool);
                reduce_market(&env, &loan.asset, loss);
                LossTaken {
                    loan_id,
                    principal: loss,
                    from_reserve,
                }
                .publish(&env);
            }
            loan.principal = 0;
            loan.fee = 0;
        }
        token::TokenClient::new(&env, &loan.asset).transfer(&me, &liquidator, &shares);
        Liquidated {
            loan_id,
            liquidator,
            usd,
            seized: shares,
            collateral_left: loan.collateral,
            debt_left: loan.principal + loan.fee,
        }
        .publish(&env);
        settle(&env, loan);
        (usd, shares)
    }

    // ----------------------------------------------------------------- views

    pub fn config(env: Env) -> Config {
        env.storage().instance().get(&Key::Config).unwrap()
    }

    /// Who receives the platform's share of fees.
    pub fn treasury(env: Env) -> Address {
        env.storage().instance().get(&Key::Treasury).unwrap()
    }

    pub fn pool(env: Env) -> Pool {
        pool::load(&env)
    }

    /// What all lender shares are worth now.
    pub fn pool_assets(env: Env) -> i128 {
        pool::assets(&pool::load(&env), env.ledger().timestamp())
    }

    pub fn shares_of(env: Env, lender: Address) -> i128 {
        env.storage()
            .persistent()
            .get(&Key::Shares(lender))
            .unwrap_or(0)
    }

    /// Collateral waiting for a borrower who could not receive it.
    pub fn unreturned(env: Env, borrower: Address, asset: Address) -> i128 {
        env.storage()
            .persistent()
            .get(&Key::Unreturned(borrower, asset))
            .unwrap_or(0)
    }

    pub fn assets(env: Env) -> Vec<Address> {
        env.storage().instance().get(&Key::Assets).unwrap()
    }

    pub fn market(env: Env, asset: Address) -> Market {
        find_market(&env, &asset).unwrap_or_else(|| panic_with_error!(&env, Error::UnknownMarket))
    }

    /// Active loans of a borrower.
    pub fn loans_of(env: Env, borrower: Address) -> Vec<u64> {
        env.storage()
            .persistent()
            .get(&Key::LoansOf(borrower))
            .unwrap_or_else(|| Vec::new(&env))
    }

    /// Identifier the next loan will get; keepers scan below it.
    pub fn next_loan(env: Env) -> u64 {
        env.storage().instance().get(&Key::NextLoan).unwrap()
    }

    pub fn loan(env: Env, loan_id: u64) -> Loan {
        env.storage()
            .persistent()
            .get(&Key::Loan(loan_id))
            .unwrap_or_else(|| panic_with_error!(&env, Error::UnknownLoan))
    }

    pub fn health(env: Env, loan_id: u64) -> Health {
        let loan = Self::loan(env.clone(), loan_id);
        let now = env.ledger().timestamp();
        let quote = guard(&env).quote(&loan.asset);
        let (cure_seconds_left, cure_open_seconds_left) = cure_left(&env, &loan, now);
        Health {
            debt: loan.principal + math::fee_at(&loan, now),
            collateral_value: math::value(loan.collateral, quote.price),
            ltv: loan_ltv(&loan, &quote, now),
            price_usable: quote.usable,
            market_open: quote.market_open,
            overdue: now >= loan.due,
            cure_seconds_left,
            cure_open_seconds_left,
            liquidatable: if quote.usable && quote.market_open {
                liquidatable(&env, &loan, &quote, now)
            } else {
                0
            },
        }
    }
}

// -------------------------------------------------------------------- internals

fn admin(env: &Env) -> Address {
    env.storage().instance().get(&Key::Admin).unwrap()
}

fn config(env: &Env) -> Config {
    env.storage().instance().get(&Key::Config).unwrap()
}

fn guard(env: &Env) -> PriceGuardClient<'_> {
    PriceGuardClient::new(env, &config(env).guard)
}

fn usd_client(env: &Env) -> token::TokenClient<'_> {
    token::TokenClient::new(env, &config(env).usd)
}

/// Take the amount the payer signed for and return what is not needed.
///
/// Debt grows every second, so the exact amount is only known when the transaction runs.
/// A transfer of that amount would not match the payer's signature and would be refused.
fn collect(env: &Env, payer: &Address, signed: i128, needed: i128) {
    let usd = usd_client(env);
    let me = env.current_contract_address();
    usd.transfer(payer, &me, &signed);
    if signed > needed {
        usd.transfer(&me, payer, &(signed - needed));
    }
}

fn require_positive(env: &Env, amount: i128) {
    if amount <= 0 {
        panic_with_error!(env, Error::InvalidAmount);
    }
}

fn put<V: IntoVal<Env, soroban_sdk::Val>>(env: &Env, key: &Key, value: &V) {
    let store = env.storage().persistent();
    store.set(key, value);
    store.extend_ttl(key, TTL_THRESHOLD, TTL_EXTEND);
}

fn save_loan(env: &Env, loan: &Loan) {
    put(env, &Key::Loan(loan.id), loan);
}

fn find_market(env: &Env, asset: &Address) -> Option<Market> {
    env.storage().persistent().get(&Key::Market(asset.clone()))
}

fn reduce_market(env: &Env, asset: &Address, principal: i128) {
    let mut market = find_market(env, asset).unwrap();
    market.principal -= principal;
    put(env, &Key::Market(asset.clone()), &market);
}

fn loan_ltv(loan: &Loan, quote: &Quote, now: u64) -> u32 {
    math::ltv(
        loan.principal + math::fee_at(loan, now),
        math::value(loan.collateral, quote.price),
    )
}

/// A usable price while the market is open, which margin calls and liquidations need.
fn open_quote(env: &Env, asset: &Address) -> Quote {
    let quote = guard(env).quote(asset);
    if !quote.market_open {
        panic_with_error!(env, Error::MarketClosed);
    }
    if !quote.usable {
        panic_with_error!(env, Error::PriceUnusable);
    }
    quote
}

fn require_within_borrow_limit(env: &Env, loan: &Loan, now: u64) {
    let quote = guard(env).quote(&loan.asset);
    if !quote.usable {
        panic_with_error!(env, Error::PriceUnusable);
    }
    let limit = if quote.market_open {
        loan.risk.open_ltv
    } else {
        loan.risk.closed_ltv
    };
    if loan_ltv(loan, &quote, now) > limit {
        panic_with_error!(env, Error::LtvTooHigh);
    }
}

/// Clock and market-open seconds left before a called loan can be reduced.
fn cure_left(env: &Env, loan: &Loan, now: u64) -> (u64, u64) {
    let Some(call) = loan.call.first() else {
        return (0, 0);
    };
    let config = config(env);
    let open = guard(env).open_seconds().saturating_sub(call.open_seconds);
    (
        (call.started + config.cure_seconds).saturating_sub(now),
        config.cure_open_seconds.saturating_sub(open),
    )
}

/// USD that may be repaid from collateral right now. Assumes an open market and a usable price.
fn liquidatable(env: &Env, loan: &Loan, quote: &Quote, now: u64) -> i128 {
    let debt = loan.principal + math::fee_at(loan, now);
    let value = math::value(loan.collateral, quote.price);
    let ltv = math::ltv(debt, value);
    let expired = !loan.call.is_empty() && cure_left(env, loan, now) == (0, 0);
    let overdue = expired
        && loan
            .call
            .first()
            .is_some_and(|c| c.reason == CallReason::Overdue);

    let needed = if overdue {
        debt
    } else if ltv >= loan.risk.hard_ltv || (expired && ltv > loan.risk.cure_ltv) {
        let part = math::repay_to_target(debt, value, &loan.risk);
        // Do not leave a remainder too small for anyone to bother with.
        if debt - part < config(env).min_loan {
            debt
        } else {
            part
        }
    } else {
        return 0;
    };
    needed.min(math::payable(value, &loan.risk))
}

/// Has the reason for the margin call gone away?
fn cured(env: &Env, loan: &Loan) -> bool {
    let now = env.ledger().timestamp();
    let Some(call) = loan.call.first() else {
        return true;
    };
    if call.reason == CallReason::Overdue || now >= loan.due {
        return false;
    }
    let quote = guard(env).quote(&loan.asset);
    quote.usable && loan_ltv(loan, &quote, now) <= loan.risk.cure_ltv
}

/// Charge the fee up to now and apply a payment that is already in the contract.
fn apply_payment(env: &Env, loan: &mut Loan, usd: i128, principal_first: bool) {
    let now = env.ledger().timestamp();
    loan.fee = math::fee_at(loan, now);
    loan.fee_time = loan.fee_time.max(now);
    let (principal, fee) = if principal_first {
        let principal = usd.min(loan.principal);
        (principal, usd - principal)
    } else {
        let fee = usd.min(loan.fee);
        (usd - fee, fee)
    };
    loan.principal -= principal;
    loan.fee -= fee;
    let mut pool = pool::load(env);
    pool::receive(&mut pool, &config(env), principal, fee, now);
    pool::save(env, &pool);
    reduce_market(env, &loan.asset, principal);
    bump_instance(env);
}

/// Save a loan after a change: lift a cured margin call, or close it when nothing is owed
/// and hand the remaining collateral back.
fn settle(env: &Env, mut loan: Loan) {
    if loan.principal + loan.fee == 0 {
        env.storage().persistent().remove(&Key::Loan(loan.id));
        let key = Key::LoansOf(loan.borrower.clone());
        let mut ids: Vec<u64> = env.storage().persistent().get(&key).unwrap();
        if let Some(i) = ids.first_index_of(loan.id) {
            ids.remove(i);
        }
        put(env, &key, &ids);
        if loan.collateral > 0 {
            return_collateral(env, &loan);
        }
        return;
    }
    if !loan.call.is_empty() && cured(env, &loan) {
        loan.call = Vec::new(env);
        Cured { loan_id: loan.id }.publish(env);
    }
    save_loan(env, &loan);
}

/// Hand collateral back after the loan is closed. A stock issuer can freeze an account, and
/// a refused transfer must not keep the loan open, so it is set aside instead.
fn return_collateral(env: &Env, loan: &Loan) {
    let sent = token::TokenClient::new(env, &loan.asset).try_transfer(
        &env.current_contract_address(),
        &loan.borrower,
        &loan.collateral,
    );
    if matches!(sent, Ok(Ok(()))) {
        return;
    }
    let key = Key::Unreturned(loan.borrower.clone(), loan.asset.clone());
    let before: i128 = env.storage().persistent().get(&key).unwrap_or(0);
    put(env, &key, &(before + loan.collateral));
    CollateralHeld {
        loan_id: loan.id,
        collateral: loan.collateral,
    }
    .publish(env);
}
