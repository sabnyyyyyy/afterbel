#![no_std]
//! Buys and sells test stocks against the test dollar at the guarded price plus a spread.
//!
//! The desk trades from its own inventory: it is not an exchange and it does not route
//! orders anywhere. While the market is closed it charges a wider spread and limits how much of
//! each stock it buys or sells on balance, which bounds what news it cannot price may cost it.

use shared::{
    bump_instance, mul_down, mul_up, PriceGuardClient, BPS, TTL_EXTEND, TTL_THRESHOLD, UNIT,
};
use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, token,
    Address, Env,
};

#[cfg(test)]
mod test;

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub guard: Address,
    pub usd: Address,
    pub open_spread_bps: u32,
    pub closed_spread_bps: u32,
    /// Most USD of one stock the desk buys or sells on balance during one closure. Trades in
    /// opposite directions cancel out, so trading back and forth does not use it up.
    pub closed_cap: i128,
}

#[contracttype]
pub enum Key {
    Admin,
    Config,
    /// (session close, USD bought by traders minus USD sold since)
    ClosedNet(Address),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    InvalidAmount = 1,
    PriceUnusable = 2,
    Slippage = 3,
    ClosedCapReached = 4,
    InsufficientInventory = 5,
    InvalidConfig = 6,
}

#[contractevent]
pub struct Trade {
    #[topic]
    pub trader: Address,
    #[topic]
    pub asset: Address,
    pub bought: bool,
    pub shares: i128,
    pub usd: i128,
    pub price: i128,
}

#[contract]
pub struct StockDesk;

#[contractimpl]
impl StockDesk {
    pub fn __constructor(env: Env, admin: Address, config: Config) {
        if config.open_spread_bps > config.closed_spread_bps
            || config.closed_spread_bps > 2_000
            || config.closed_cap < 0
        {
            panic_with_error!(&env, Error::InvalidConfig);
        }
        env.storage().instance().set(&Key::Admin, &admin);
        env.storage().instance().set(&Key::Config, &config);
    }

    pub fn config(env: Env) -> Config {
        config(&env)
    }

    /// Shares received for `usd`, before inventory and volume limits.
    pub fn quote_buy(env: Env, asset: Address, usd: i128) -> i128 {
        let (price, spread, _) = pricing(&env, &asset);
        let ask = mul_up(price, BPS + spread, BPS);
        mul_down(usd, UNIT, ask)
    }

    /// USD received for `shares`, before inventory and volume limits.
    pub fn quote_sell(env: Env, asset: Address, shares: i128) -> i128 {
        let (price, spread, _) = pricing(&env, &asset);
        let bid = mul_down(price, BPS - spread, BPS);
        mul_down(shares, bid, UNIT)
    }

    /// Spend exactly `usd`; fails if fewer than `min_shares` would arrive.
    pub fn buy(env: Env, buyer: Address, asset: Address, usd: i128, min_shares: i128) -> i128 {
        buyer.require_auth();
        let (price, _, open) = pricing(&env, &asset);
        if usd <= 0 {
            panic_with_error!(&env, Error::InvalidAmount);
        }
        let shares = Self::quote_buy(env.clone(), asset.clone(), usd);
        if shares <= 0 {
            panic_with_error!(&env, Error::InvalidAmount);
        }
        if shares < min_shares {
            panic_with_error!(&env, Error::Slippage);
        }
        if !open {
            use_closed_cap(&env, &asset, usd);
        }
        let desk = env.current_contract_address();
        let stock = token::TokenClient::new(&env, &asset);
        if stock.balance(&desk) < shares {
            panic_with_error!(&env, Error::InsufficientInventory);
        }
        token::TokenClient::new(&env, &config(&env).usd).transfer(&buyer, &desk, &usd);
        stock.transfer(&desk, &buyer, &shares);
        bump_instance(&env);
        Trade {
            trader: buyer,
            asset,
            bought: true,
            shares,
            usd,
            price,
        }
        .publish(&env);
        shares
    }

    /// Sell exactly `shares`; fails if less than `min_usd` would arrive.
    pub fn sell(env: Env, seller: Address, asset: Address, shares: i128, min_usd: i128) -> i128 {
        seller.require_auth();
        let (price, _, open) = pricing(&env, &asset);
        if shares <= 0 {
            panic_with_error!(&env, Error::InvalidAmount);
        }
        let usd = Self::quote_sell(env.clone(), asset.clone(), shares);
        if usd <= 0 {
            panic_with_error!(&env, Error::InvalidAmount);
        }
        if usd < min_usd {
            panic_with_error!(&env, Error::Slippage);
        }
        if !open {
            use_closed_cap(&env, &asset, -usd);
        }
        let desk = env.current_contract_address();
        let dollar = token::TokenClient::new(&env, &config(&env).usd);
        if dollar.balance(&desk) < usd {
            panic_with_error!(&env, Error::InsufficientInventory);
        }
        token::TokenClient::new(&env, &asset).transfer(&seller, &desk, &shares);
        dollar.transfer(&desk, &seller, &usd);
        bump_instance(&env);
        Trade {
            trader: seller,
            asset,
            bought: false,
            shares,
            usd,
            price,
        }
        .publish(&env);
        usd
    }

    /// The operator owns the inventory and may take it back.
    pub fn withdraw_inventory(env: Env, token: Address, to: Address, amount: i128) {
        let admin: Address = env.storage().instance().get(&Key::Admin).unwrap();
        admin.require_auth();
        token::TokenClient::new(&env, &token).transfer(
            &env.current_contract_address(),
            &to,
            &amount,
        );
    }
}

fn config(env: &Env) -> Config {
    env.storage().instance().get(&Key::Config).unwrap()
}

/// (price, spread in bps, market open)
fn pricing(env: &Env, asset: &Address) -> (i128, i128, bool) {
    let c = config(env);
    let q = PriceGuardClient::new(env, &c.guard).quote(asset);
    if !q.usable {
        panic_with_error!(env, Error::PriceUnusable);
    }
    let spread = if q.market_open {
        c.open_spread_bps
    } else {
        c.closed_spread_bps
    };
    (q.price, spread as i128, q.market_open)
}

fn use_closed_cap(env: &Env, asset: &Address, usd: i128) {
    let c = config(env);
    let session = PriceGuardClient::new(env, &c.guard).session_key();
    let store = env.storage().persistent();
    let key = Key::ClosedNet(asset.clone());
    let (of, net): (u64, i128) = store.get(&key).unwrap_or((0, 0));
    let net = if of == session { net } else { 0 };
    let net = net.checked_add(usd).expect("overflow");
    if net.abs() > c.closed_cap {
        panic_with_error!(env, Error::ClosedCapReached);
    }
    store.set(&key, &(session, net));
    store.extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
}
