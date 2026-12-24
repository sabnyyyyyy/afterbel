extern crate std;
use super::*;
use price_guard::{PriceGuard, PriceGuardClient as Guard};
use shared::UNIT;
use soroban_sdk::{
    testutils::{Address as _, AuthorizedFunction, Ledger},
    FromVal, String,
};
use std::vec::Vec as StdVec;
use stock_desk::{Config as DeskConfig, StockDesk};
use test_asset::{TestAsset, TestAssetClient};

const HOUR: u64 = 3_600;
const DAY: u64 = 24 * HOUR;
const SESSION: u64 = 23_400;
/// Opening bell of the first session.
const BELL: u64 = 1_800_000_000;

struct T {
    env: Env,
    guard: Guard<'static>,
    book: LoanBookClient<'static>,
    usd: TestAssetClient<'static>,
    stock: TestAssetClient<'static>,
    lender: Address,
    borrower: Address,
    keeper: Address,
    treasury: Address,
}

fn risk() -> Risk {
    Risk {
        open_ltv: 5_000,
        closed_ltv: 3_500,
        cure_ltv: 6_000,
        call_ltv: 6_500,
        hard_ltv: 8_000,
        bonus_bps: 500,
    }
}

/// Sessions on day 0, 1, then a three-day closure, then days 5 to 9.
fn setup() -> T {
    let env = Env::default();
    env.cost_estimate().budget().reset_unlimited();
    env.mock_all_auths();
    env.ledger().set_timestamp(BELL);
    let admin = Address::generate(&env);
    let asset = || {
        let n = String::from_str(&env, "T");
        let id = env.register(TestAsset, (admin.clone(), n.clone(), n, UNIT));
        TestAssetClient::new(&env, &id)
    };
    let (usd, stock) = (asset(), asset());
    let guard = Guard::new(
        &env,
        &env.register(PriceGuard, (admin.clone(), admin.clone())),
    );
    guard.set_feed(&stock.address, &900, &5_000);
    for day in [0, 1, 5, 6, 7, 8, 9] {
        guard.add_session(&(BELL + day * DAY), &(BELL + day * DAY + SESSION));
    }
    let desk = env.register(
        StockDesk,
        (
            admin.clone(),
            DeskConfig {
                guard: guard.address.clone(),
                usd: usd.address.clone(),
                open_spread_bps: 30,
                closed_spread_bps: 150,
                closed_cap: 1_000_000 * UNIT,
            },
        ),
    );
    let config = Config {
        guard: guard.address.clone(),
        desk: desk.clone(),
        usd: usd.address.clone(),
        terms: vec![
            &env,
            Term {
                seconds: 7 * DAY,
                fee_bps: 25,
            },
            Term {
                seconds: 30 * DAY,
                fee_bps: 100,
            },
        ],
        cure_seconds: DAY,
        cure_open_seconds: 2 * HOUR,
        min_loan: 10 * UNIT,
        min_fee_seconds: DAY,
        reserve_bps: 1_000,
        platform_bps: 1_000,
        max_utilization_bps: 9_000,
        fee_vesting_seconds: 7 * DAY,
    };
    let treasury = Address::generate(&env);
    let book = LoanBookClient::new(
        &env,
        &env.register(LoanBook, (admin, treasury.clone(), config)),
    );
    book.set_market(&stock.address, &risk(), &(1_000_000 * UNIT));

    let who = || Address::generate(&env);
    let (lender, borrower, keeper) = (who(), who(), who());
    usd.mint(&desk, &(1_000_000 * UNIT));
    usd.mint(&lender, &(100_000 * UNIT));
    usd.mint(&keeper, &(1_000_000 * UNIT));
    usd.mint(&borrower, &(10_000 * UNIT));
    stock.mint(&borrower, &(1_000 * UNIT));
    book.deposit(&lender, &(100_000 * UNIT));
    T {
        env,
        guard,
        book,
        usd,
        stock,
        lender,
        borrower,
        keeper,
        treasury,
    }
}

impl T {
    fn at(&self, t: u64) {
        self.env.ledger().set_timestamp(t);
    }

    fn price_at(&self, usd: i128, t: u64) {
        self.at(t);
        self.guard.publish(&self.stock.address, &(usd * UNIT), &t);
    }

    /// 100 shares at $100, $5,000 borrowed for 7 days: exactly 50% before the fee.
    fn loan(&self) -> u64 {
        self.price_at(100, BELL + 60);
        self.book.borrow(
            &self.borrower,
            &self.stock.address,
            &(101 * UNIT),
            &(5_000 * UNIT),
            &0,
        )
    }

    fn check_books(&self) {
        let pool = self.book.pool();
        assert_eq!(
            self.usd.balance(&self.book.address),
            pool.cash + pool.reserve + pool.platform,
            "every dollar is accounted for"
        );
        let (mut principal, mut collateral) = (0, 0);
        for id in 1..self.book.next_loan() {
            if let Ok(Ok(loan)) = self.book.try_loan(&id) {
                assert!(loan.principal >= 0 && loan.fee >= 0 && loan.collateral >= 0);
                assert!(loan.principal + loan.fee > 0);
                principal += loan.principal;
                collateral += loan.collateral;
            }
        }
        assert_eq!(pool.principal, principal);
        assert_eq!(self.book.market(&self.stock.address).principal, principal);
        assert_eq!(self.stock.balance(&self.book.address), collateral);
        assert!(pool.cash >= 0 && pool.reserve >= 0 && pool.platform >= 0);
        assert!(pool.cash + pool.principal >= pool::unvested(&pool, self.env.ledger().timestamp()));
    }
}

fn code<T, E: std::fmt::Debug>(
    r: Result<Result<T, E>, Result<soroban_sdk::Error, soroban_sdk::InvokeError>>,
) -> u32 {
    match r {
        Err(Ok(e)) => e.get_code(),
        _ => 0,
    }
}

#[test]
fn borrow_and_repay_returns_all_collateral_and_pays_lenders() {
    let t = setup();
    let id = t.loan();
    assert_eq!(t.usd.balance(&t.borrower), 15_000 * UNIT);
    t.check_books();
    t.at(BELL + 60 + 7 * DAY);
    let health = t.book.health(&id);
    // Principal plus 0.25%. Charging in two steps may round up by one unit.
    assert!((0..=1).contains(&(health.debt - 5_012 * UNIT - UNIT / 2)));
    let paid = t.book.repay(&t.borrower, &id, &(9_999 * UNIT));
    assert_eq!(paid, health.debt, "never takes more than is owed");
    assert_eq!(t.stock.balance(&t.borrower), 1_000 * UNIT);
    assert!(t.book.loans_of(&t.borrower).is_empty());
    assert_eq!(code(t.book.try_loan(&id)), Error::UnknownLoan as u32);
    t.check_books();

    // 10% of the fee stays in reserve, 10% is the platform's, and the rest reaches lenders
    // over a week.
    assert_eq!(t.book.pool().reserve, 125 * UNIT / 100);
    assert_eq!(t.book.pool().platform, 125 * UNIT / 100);
    assert_eq!(t.book.pool_assets(), 100_000 * UNIT);
    t.at(BELL + 60 + 14 * DAY);
    let grown = t.book.pool_assets();
    assert!((0..=1).contains(&(grown - 100_010 * UNIT)));
    let shares = t.book.shares_of(&t.lender);
    // All but the first deposit's locked shares, worth 0.0001 dollars.
    let left = grown - t.book.withdraw(&t.lender, &shares);
    assert!((LOCKED_SHARES..=LOCKED_SHARES + 1).contains(&left));
}

#[test]
fn platform_fees_go_only_to_the_treasury() {
    let t = setup();
    let nothing = Error::InvalidAmount as u32;
    assert_eq!(code(t.book.try_claim_platform_fees()), nothing);
    let id = t.loan();
    t.at(BELL + 60 + 7 * DAY);
    t.book.repay(&t.borrower, &id, &(9_999 * UNIT));
    let (before, assets) = (t.book.pool(), t.book.pool_assets());

    // Anyone may trigger it, without a signature, and it pays the treasury alone.
    t.env.set_auths(&[]);
    assert_eq!(t.book.claim_platform_fees(), before.platform);
    assert_eq!(t.usd.balance(&t.treasury), before.platform);
    assert_eq!(t.book.pool().platform, 0);
    assert_eq!(t.book.pool().cash, before.cash);
    assert_eq!(t.book.pool().reserve, before.reserve);
    assert_eq!(t.book.pool_assets(), assets);
    t.check_books();
    assert_eq!(code(t.book.try_claim_platform_fees()), nothing);

    // Only the admin can choose another treasury.
    assert!(t.book.try_set_treasury(&t.keeper).is_err());
    t.env.mock_all_auths();
    t.book.set_treasury(&t.keeper);
    assert_eq!(t.book.treasury(), t.keeper);
}

#[test]
fn fee_shares_above_the_whole_fee_are_refused() {
    let t = setup();
    let config = |reserve_bps, platform_bps| Config {
        reserve_bps,
        platform_bps,
        ..t.book.config()
    };
    let deploy = |c: Config| {
        let args = (t.keeper.clone(), t.treasury.clone(), c);
        std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            t.env.register(LoanBook, args)
        }))
    };
    assert!(deploy(config(5_000, 5_000)).is_ok());
    assert!(deploy(config(5_000, 5_001)).is_err());
}

#[test]
fn early_repayment_costs_less_but_at_least_one_day() {
    let t = setup();
    let id = t.loan();
    let day = 5_000 * UNIT * 25 / 10_000 / 7 + 1;
    assert_eq!(t.book.health(&id).debt, 5_000 * UNIT + day);
    t.at(BELL + 60 + DAY);
    assert_eq!(t.book.health(&id).debt, 5_000 * UNIT + day);
    t.at(BELL + 60 + 2 * DAY);
    assert_eq!(t.book.health(&id).debt, 5_000 * UNIT + 2 * day);
}

#[test]
fn borrow_limit_is_lower_while_the_market_is_closed() {
    let t = setup();
    t.price_at(100, BELL + SESSION - 60);
    let borrow = |usd: i128| {
        t.book.try_borrow(
            &t.borrower,
            &t.stock.address,
            &(100 * UNIT),
            &(usd * UNIT),
            &0,
        )
    };
    assert_eq!(code(borrow(5_000)), Error::LtvTooHigh as u32, "fee counts");
    t.at(BELL + SESSION + HOUR);
    assert_eq!(code(borrow(3_500)), Error::LtvTooHigh as u32);
    assert!(borrow(3_490).is_ok());
    t.check_books();
}

#[test]
fn time_alone_never_makes_a_closed_market_loan_liquidatable() {
    let t = setup();
    t.price_at(100, BELL + DAY);
    let id = t.book.borrow(
        &t.borrower,
        &t.stock.address,
        &(101 * UNIT),
        &(5_000 * UNIT),
        &1,
    );
    t.price_at(100, BELL + DAY + SESSION - 60);
    let value = t.book.health(&id).collateral_value;
    for hours in [1, 24, 48, 72, 89] {
        t.at(BELL + DAY + SESSION + hours * HOUR);
        let h = t.book.health(&id);
        assert_eq!(h.collateral_value, value);
        assert_eq!((h.market_open, h.liquidatable), (false, 0));
        assert_eq!(
            code(t.book.try_margin_call(&id)),
            Error::MarketClosed as u32
        );
    }
}

#[test]
fn cure_period_stops_over_a_long_closure() {
    let t = setup();
    let id = t.loan();
    // Called one hour before the close that starts the three-day closure.
    t.price_at(75, BELL + DAY + SESSION - HOUR);
    t.book.margin_call(&id);
    t.at(BELL + 4 * DAY);
    let h = t.book.health(&id);
    assert_eq!((h.cure_seconds_left, h.cure_open_seconds_left), (0, HOUR));
    assert_eq!(
        code(t.book.try_liquidate(&t.keeper, &id, &(9_999 * UNIT), &0)),
        Error::MarketClosed as u32
    );
    // Reopened, but the second hour of trading has not passed.
    t.price_at(75, BELL + 5 * DAY + HOUR - 1);
    assert_eq!(
        code(t.book.try_liquidate(&t.keeper, &id, &(9_999 * UNIT), &0)),
        Error::CureRunning as u32
    );
    t.price_at(75, BELL + 5 * DAY + HOUR);
    assert!(t.book.health(&id).liquidatable > 0);
    t.book.liquidate(&t.keeper, &id, &(9_999 * UNIT), &0);
    t.check_books();
}

#[test]
fn liquidation_sells_only_enough_and_leaves_a_healthy_loan() {
    let t = setup();
    let id = t.loan();
    t.price_at(75, BELL + HOUR);
    t.book.margin_call(&id);
    t.price_at(75, BELL + DAY + 2 * HOUR);
    let (paid, seized) = t.book.liquidate(&t.keeper, &id, &(9_999 * UNIT), &0);
    let h = t.book.health(&id);
    let loan = t.book.loan(&id);
    // (5,001.79 - 50% of 7,575) / (1 - 50% * 1.05) = 2,556
    assert_eq!(paid / UNIT, 2_556);
    assert!(loan.collateral > 60 * UNIT, "most shares stay");
    assert!((4_990..=5_001).contains(&h.ltv), "ltv {}", h.ltv);
    assert!(loan.call.is_empty(), "the call is lifted");
    // The keeper receives the payment plus 5% in shares.
    let worth = seized * 75;
    assert!((worth - paid * 105 / 100).abs() < 100);
    assert_eq!(
        code(t.book.try_liquidate(&t.keeper, &id, &(9_999 * UNIT), &0)),
        Error::LoanHealthy as u32
    );
    t.check_books();
}

#[test]
fn margin_call_is_cured_by_payment_collateral_or_price() {
    for way in 0..3 {
        let t = setup();
        let id = t.loan();
        t.price_at(75, BELL + SESSION - 60);
        t.book.margin_call(&id);
        assert_eq!(code(t.book.try_clear_call(&id)), Error::LoanCalled as u32);
        assert_eq!(code(t.book.try_margin_call(&id)), Error::LoanCalled as u32);
        assert_eq!(
            code(t.book.try_withdraw_collateral(&id, &UNIT)),
            Error::LoanCalled as u32
        );
        t.at(BELL + SESSION + HOUR); // payments work after hours
        match way {
            0 => {
                t.book.repay(&t.borrower, &id, &(1_000 * UNIT));
            }
            1 => t.book.add_collateral(&t.borrower, &id, &(20 * UNIT)),
            _ => {
                t.price_at(90, BELL + DAY + 60);
                t.book.clear_call(&id);
            }
        }
        assert!(t.book.loan(&id).call.is_empty(), "way {way}");
        t.check_books();
    }
}

#[test]
fn repay_and_top_up_work_without_any_usable_price() {
    let t = setup();
    let id = t.loan();
    t.at(BELL + 40 * DAY);
    assert!(!t.book.health(&id).price_usable);
    t.book.add_collateral(&t.borrower, &id, &UNIT);
    t.book.repay(&t.borrower, &id, &(100 * UNIT));
    t.book.set_paused(&true);
    t.book.repay(&t.borrower, &id, &(9_000 * UNIT));
    assert_eq!(t.stock.balance(&t.borrower), 1_000 * UNIT);
    t.check_books();
}

#[test]
fn hard_limit_skips_the_cure_period_but_not_market_hours() {
    let t = setup();
    let id = t.loan();
    t.price_at(60, BELL + SESSION - 60);
    assert!(t.book.health(&id).ltv >= 8_000);
    t.at(BELL + SESSION + 1);
    assert_eq!(
        code(t.book.try_liquidate(&t.keeper, &id, &(9_999 * UNIT), &0)),
        Error::MarketClosed as u32
    );
    t.price_at(60, BELL + DAY + 1);
    t.book.liquidate(&t.keeper, &id, &(9_999 * UNIT), &0);
    assert!(t.book.health(&id).ltv <= 5_001);
    t.check_books();
}

#[test]
fn overdue_loan_gets_a_cure_period_then_is_closed_with_the_rest_returned() {
    let t = setup();
    let id = t.loan();
    let due = t.book.loan(&id).due;
    t.price_at(100, due - 10);
    assert_eq!(code(t.book.try_margin_call(&id)), Error::LoanHealthy as u32);
    t.price_at(100, due + 1);
    t.book.margin_call(&id);
    assert_eq!(code(t.book.try_clear_call(&id)), Error::LoanCalled as u32);
    t.price_at(100, due + DAY - 10);
    assert_eq!(
        code(t.book.try_liquidate(&t.keeper, &id, &(9_999 * UNIT), &0)),
        Error::CureRunning as u32
    );
    t.price_at(100, due + DAY + 1);
    t.book.liquidate(&t.keeper, &id, &(9_999 * UNIT), &0);
    assert!(t.book.loans_of(&t.borrower).is_empty());
    let kept = t.stock.balance(&t.borrower);
    assert!(kept > 946 * UNIT && kept < 948 * UNIT, "kept {kept}");
    t.check_books();
}

#[test]
fn price_call_can_become_overdue_but_not_to_dodge_liquidation() {
    let t = setup();
    let id = t.loan();
    let due = t.book.loan(&id).due;
    t.price_at(75, due - DAY);
    t.book.margin_call(&id);
    // Price recovers, nobody clears the call, the loan falls due.
    t.price_at(100, due + 1);
    t.book.margin_call(&id);
    let call = t.book.loan(&id).call.first().unwrap();
    assert_eq!((call.reason, call.started), (CallReason::Overdue, due + 1));

    let t = setup();
    let id = t.loan();
    t.price_at(75, BELL + HOUR);
    t.book.margin_call(&id);
    t.price_at(75, due + 1);
    assert!(t.book.health(&id).liquidatable > 0);
    assert_eq!(code(t.book.try_margin_call(&id)), Error::LoanCalled as u32);
}

#[test]
fn shortfall_hits_the_reserve_first_then_lenders() {
    let t = setup();
    // Build a reserve with an earlier loan.
    let first = t.loan();
    t.book.repay(&t.borrower, &first, &(9_999 * UNIT));
    let reserve = t.book.pool().reserve;
    let platform = t.book.pool().platform;
    assert!(reserve > 0 && platform > 0);
    let id = t.book.borrow(
        &t.borrower,
        &t.stock.address,
        &(101 * UNIT),
        &(5_000 * UNIT),
        &0,
    );
    // Falls 60%: held at first, then confirmed.
    t.price_at(40, BELL + HOUR);
    assert_eq!(
        code(t.book.try_liquidate(&t.keeper, &id, &(9_999 * UNIT), &0)),
        Error::PriceUnusable as u32
    );
    t.price_at(40, BELL + HOUR + 60);
    let before = t.book.pool_assets();
    let vesting = pool::unvested(&t.book.pool(), BELL + HOUR + 60);
    assert_eq!(
        code(t.book.try_liquidate(&t.keeper, &id, &(1_000 * UNIT), &0)),
        Error::InvalidAmount as u32,
        "an underwater loan cannot be picked apart"
    );
    let (paid, seized) = t.book.liquidate(&t.keeper, &id, &(9_999 * UNIT), &0);
    assert_eq!(seized, 101 * UNIT);
    let loss = 5_000 * UNIT - paid;
    assert!(loss > 1_100 * UNIT);
    assert_eq!(t.book.pool().reserve, 0);
    assert!(t.book.pool().platform >= platform, "never pays for losses");
    // Reserve first, then fees still vesting, and only then lenders.
    assert_eq!(t.book.pool_assets(), before + reserve + vesting - loss);
    assert!(t.book.loans_of(&t.borrower).is_empty());
    t.check_books();
}

#[test]
fn sell_to_repay_closes_the_loan_and_returns_the_rest() {
    let t = setup();
    let id = t.loan();
    let usd = t.usd.balance(&t.borrower);
    assert_eq!(
        code(t.book.try_sell_to_repay(&id, &(50 * UNIT))),
        Error::Slippage as u32
    );
    let sold = t.book.sell_to_repay(&id, &(51 * UNIT));
    assert!(sold > 50 * UNIT && sold < 51 * UNIT);
    assert_eq!(t.stock.balance(&t.borrower), 1_000 * UNIT - sold);
    let dust = t.usd.balance(&t.borrower) - usd;
    assert!((0..UNIT / 100).contains(&dust), "dust {dust}");
    assert!(t.book.loans_of(&t.borrower).is_empty());
    t.check_books();
}

#[test]
fn admin_changes_do_not_touch_open_loans() {
    let t = setup();
    let id = t.loan();
    let tight = Risk {
        open_ltv: 1_000,
        closed_ltv: 500,
        cure_ltv: 1_100,
        call_ltv: 1_200,
        hard_ltv: 1_300,
        bonus_bps: 500,
    };
    t.book.set_market(&t.stock.address, &tight, &0);
    assert_eq!(t.book.loan(&id).risk, risk());
    assert_eq!(code(t.book.try_margin_call(&id)), Error::LoanHealthy as u32);
    let mut bad = risk();
    bad.hard_ltv = 9_600; // cannot pay a 5% bonus
    assert!(t.book.try_set_market(&t.stock.address, &bad, &0).is_err());
}

#[test]
fn deposit_just_before_a_repayment_earns_nothing_at_once() {
    let t = setup();
    let id = t.loan();
    t.at(BELL + 7 * DAY);
    let whale = Address::generate(&t.env);
    t.usd.mint(&whale, &(900_000 * UNIT));
    let shares = t.book.deposit(&whale, &(900_000 * UNIT));
    t.book.repay(&t.borrower, &id, &(9_999 * UNIT));
    assert!(t.book.withdraw(&whale, &shares) <= 900_000 * UNIT);
    t.check_books();
}

/// The amount in the signed token transfer must not depend on when the transaction runs.
#[test]
fn signed_amounts_do_not_change_with_the_clock() {
    let t = setup();
    let id = t.loan();
    let signed = |t: &T| {
        let (_, call) = t.env.auths().first().unwrap().clone();
        let AuthorizedFunction::Contract((_, name, args)) =
            &call.sub_invocations.first().unwrap().function
        else {
            panic!()
        };
        assert_eq!(*name, Symbol::new(&t.env, "transfer"));
        i128::from_val(&t.env, &args.get(2).unwrap())
    };
    t.price_at(60, BELL + DAY + HOUR);
    let max = 4_000 * UNIT;
    let before = t.usd.balance(&t.keeper);
    let (paid, _) = t.book.liquidate(&t.keeper, &id, &max, &0);
    assert_eq!(signed(&t), max);
    assert_eq!(t.usd.balance(&t.keeper), before - paid);

    t.at(BELL + 3 * DAY + 7);
    let before = t.usd.balance(&t.borrower);
    let paid = t.book.repay(&t.borrower, &id, &max);
    assert_eq!(signed(&t), max);
    assert!(paid < max);
    assert_eq!(t.usd.balance(&t.borrower), before - paid);
    t.check_books();
}

#[test]
fn donated_tokens_do_not_move_the_share_price() {
    let t = setup();
    let before = t.book.pool_assets();
    t.usd.mint(&t.book.address, &(5_000 * UNIT));
    assert_eq!(t.book.pool_assets(), before);
}

#[test]
fn limits_and_authorisation() {
    let t = setup();
    let id = t.loan();
    let s = &t.stock.address;
    let b = &t.borrower;
    let u = UNIT;
    assert_eq!(
        code(t.book.try_borrow(b, s, &u, &u, &0)),
        Error::InvalidAmount as u32
    );
    assert_eq!(
        code(t.book.try_borrow(b, s, &-u, &(20 * u), &0)),
        Error::InvalidAmount as u32
    );
    assert_eq!(
        code(t.book.try_borrow(b, s, &(900 * u), &(20 * u), &9)),
        Error::UnknownTerm as u32
    );
    assert_eq!(
        code(t.book.try_borrow(b, &t.usd.address, &u, &(20 * u), &0)),
        Error::UnknownMarket as u32
    );
    assert_eq!(
        code(t.book.try_borrow(b, s, &(899 * u), &(86_000 * u), &0)),
        Error::PoolLiquidity as u32
    );
    let shares = t.book.shares_of(&t.lender);
    assert_eq!(
        code(t.book.try_withdraw(&t.lender, &shares)),
        Error::PoolLiquidity as u32
    );
    assert_eq!(
        code(t.book.try_withdraw(b, &1)),
        Error::InsufficientShares as u32
    );
    t.book.set_market(s, &risk(), &(5_010 * u));
    assert_eq!(
        code(t.book.try_borrow(b, s, &(100 * u), &(11 * u), &0)),
        Error::DebtCapReached as u32
    );
    t.book.set_paused(&true);
    assert_eq!(
        code(t.book.try_borrow(b, s, &(100 * u), &(20 * u), &0)),
        Error::BorrowingPaused as u32
    );
    t.env.set_auths(&[]);
    assert!(t.book.try_withdraw_collateral(&id, &1).is_err());
    assert!(t.book.try_sell_to_repay(&id, &(99 * u)).is_err());
    assert!(t.book.try_repay(b, &id, &u).is_err());
    assert!(t.book.try_withdraw(&t.lender, &1).is_err());
    assert!(t.book.try_set_paused(&false).is_err());
    assert!(t.book.try_set_market(s, &risk(), &0).is_err());
}

/// Random actions at random times and prices. After every step all money must be accounted
/// for, and nothing may be liquidated while the market is closed.
fn random_run(seed: u64) {
    let t = setup();
    let mut state = seed.wrapping_mul(0x9E37_79B9_7F4A_7C15) | 1;
    let mut rand = |n: u64| {
        state ^= state << 13;
        state ^= state >> 7;
        state ^= state << 17;
        state % n
    };
    t.usd.mint(&t.borrower, &(100_000 * UNIT));
    let mut now = BELL + 60;
    let mut price: i128 = 100;
    let mut done: StdVec<&str> = StdVec::new();
    for _ in 0..70 {
        now += 1 + rand(5 * HOUR);
        price = (price * (90 + rand(20) as i128) / 100).clamp(5, 500);
        t.at(now);
        let _ = t.guard.try_publish(&t.stock.address, &(price * UNIT), &now);
        let id = 1 + rand(t.book.next_loan().max(2) - 1);
        let amount = (1 + rand(6_000) as i128) * UNIT + rand(9_999_999) as i128;
        let open = t.guard.quote(&t.stock.address).market_open;
        match rand(9) {
            0 | 1 => {
                let shares = amount / price * 2 + amount / 50;
                let term = rand(2) as u32;
                let r = t
                    .book
                    .try_borrow(&t.borrower, &t.stock.address, &shares, &amount, &term);
                if r.is_ok() {
                    done.push("borrow");
                }
            }
            2 => {
                let _ = t.book.try_repay(&t.borrower, &id, &amount);
            }
            3 => {
                let _ = t.book.try_add_collateral(&t.borrower, &id, &(amount / 900));
            }
            4 => {
                let _ = t.book.try_withdraw_collateral(&id, &(amount / 900));
            }
            5 => {
                let _ = t.book.try_margin_call(&id);
            }
            6 | 7 => {
                let before = t.book.try_health(&id);
                if t.book
                    .try_liquidate(&t.keeper, &id, &(amount * 20), &0)
                    .is_ok()
                {
                    assert!(open, "liquidated while closed");
                    assert!(before.unwrap().unwrap().liquidatable > 0);
                    done.push("liquidate");
                }
            }
            _ => {
                let _ = t.book.try_sell_to_repay(&id, &i128::MAX);
                let _ = t.book.try_withdraw(&t.lender, &amount);
                let _ = t.book.try_deposit(&t.keeper, &amount);
                let _ = t.book.try_claim_platform_fees();
            }
        }
        t.check_books();
    }
    assert!(done.contains(&"borrow"), "seed {seed} did nothing");
}

#[test]
fn books_balance_under_random_use_1() {
    (1..=10).for_each(random_run);
}

#[test]
fn books_balance_under_random_use_2() {
    (11..=20).for_each(random_run);
}

#[test]
fn books_balance_under_random_use_3() {
    (21..=30).for_each(random_run);
}

#[test]
fn books_balance_under_random_use_4() {
    (31..=40).for_each(random_run);
}

// ------------------------------------------------ abuse, found in the December 2026 review

#[test]
fn dust_repayments_cannot_hold_back_the_lenders_fees() {
    let t = setup();
    let id = t.loan();
    t.price_at(100, BELL + 120);
    let second = t.book.borrow(
        &t.borrower,
        &t.stock.address,
        &(10 * UNIT),
        &(100 * UNIT),
        &1,
    );
    t.at(BELL + 7 * DAY);
    t.book.repay(&t.borrower, &id, &(9_999 * UNIT));
    let start = t.book.pool_assets();
    let coming = pool::unvested(&t.book.pool(), BELL + 7 * DAY);
    assert!(coming > 9 * UNIT);
    // Every six hours someone pays one unit, the smallest amount there is.
    for step in 1..=28 {
        t.at(BELL + 7 * DAY + step * 6 * HOUR);
        t.book.repay(&t.borrower, &second, &1);
    }
    let credited = t.book.pool_assets() - start;
    assert!(
        credited * 100 >= coming * 99,
        "{credited} of {coming} credited after a week"
    );
    t.check_books();
}

#[test]
fn the_first_lender_cannot_round_away_the_next_deposit() {
    let t = setup();
    let everything = t.book.shares_of(&t.lender);
    t.book.withdraw(&t.lender, &(everything - 50_000 * UNIT));
    let id = t.loan();
    t.at(BELL + 60 + 7 * DAY);
    t.book.repay(&t.borrower, &id, &(9_999 * UNIT));
    t.at(BELL + 60 + 20 * DAY);
    // The only lender leaves a single share behind, which then holds the rounding remainder.
    let held = t.book.shares_of(&t.lender);
    t.book.withdraw(&t.lender, &(held - 1));
    assert!(t.book.pool().shares > LOCKED_SHARES);
    // So the next lender gets out what they put in.
    t.usd.mint(&t.keeper, &(7 * UNIT));
    let shares = t.book.deposit(&t.keeper, &(7 * UNIT));
    let back = t.book.withdraw(&t.keeper, &shares);
    assert!(
        7 * UNIT - back < UNIT / 1_000,
        "lost {} units",
        7 * UNIT - back
    );
}

/// A regulated stock token can freeze an account. That must not protect its loan.
#[test]
fn a_frozen_borrower_does_not_block_liquidation() {
    use soroban_sdk::testutils::IssuerFlags;
    let t = setup();
    let sac = t
        .env
        .register_stellar_asset_contract_v2(Address::generate(&t.env));
    sac.issuer().set_flag(IssuerFlags::RevocableFlag);
    let asset = sac.address();
    let issuer = token::StellarAssetClient::new(&t.env, &asset);
    issuer.mint(&t.borrower, &(100 * UNIT));
    t.guard.set_feed(&asset, &900, &5_000);
    t.book.set_market(&asset, &risk(), &(1_000_000 * UNIT));
    t.at(BELL + 60);
    t.guard.publish(&asset, &(100 * UNIT), &(BELL + 60));
    let id = t
        .book
        .borrow(&t.borrower, &asset, &(100 * UNIT), &(4_000 * UNIT), &0);
    issuer.set_authorized(&t.borrower, &false);

    let late = BELL + 7 * DAY + 120;
    t.at(late);
    t.guard.publish(&asset, &(100 * UNIT), &late);
    t.book.margin_call(&id);
    let after = BELL + 8 * DAY + 3 * HOUR;
    t.at(after);
    t.guard.publish(&asset, &(100 * UNIT), &after);
    let (_, seized) = t.book.liquidate(&t.keeper, &id, &(9_999 * UNIT), &0);
    assert!(seized < 100 * UNIT);
    assert_eq!(code(t.book.try_loan(&id)), Error::UnknownLoan as u32);

    // The rest waits for the borrower, and only for the borrower.
    let rest = 100 * UNIT - seized;
    assert_eq!(t.book.unreturned(&t.borrower, &asset), rest);
    assert!(t.book.try_claim_collateral(&t.borrower, &asset).is_err());
    issuer.set_authorized(&t.borrower, &true);
    assert_eq!(t.book.claim_collateral(&t.borrower, &asset), rest);
    assert_eq!(issuer.balance(&t.borrower), rest);
    assert_eq!(issuer.balance(&t.book.address), 0);
    assert!(t.book.try_claim_collateral(&t.borrower, &asset).is_err());
}
