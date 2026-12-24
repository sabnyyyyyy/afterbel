#![no_std]
//! Types, interfaces and arithmetic shared by the contracts.

use soroban_sdk::{contractclient, contracttype, Address, Env};

/// Basis points in 100%.
pub const BPS: i128 = 10_000;
/// Every token and every USD price in this workspace uses 7 decimals.
pub const UNIT: i128 = 10_000_000;

const DAY_LEDGERS: u32 = 17_280;
pub const TTL_THRESHOLD: u32 = 60 * DAY_LEDGERS;
pub const TTL_EXTEND: u32 = 120 * DAY_LEDGERS;

/// What a consumer needs to know about a stock price right now.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Quote {
    /// USD per whole share, 7 decimals. Zero when there is no price at all.
    pub price: i128,
    /// When the price was observed at the source.
    pub time: u64,
    /// The regular US session is running at this moment.
    pub market_open: bool,
    /// Open market: a price from this session, recent enough. Closed market: the last
    /// session's closing price. Never true while a price jump awaits confirmation.
    pub usable: bool,
}

#[contractclient(name = "PriceGuardClient")]
pub trait PriceGuardInterface {
    fn quote(env: Env, asset: Address) -> Quote;
    /// Seconds the market has been open since the calendar began.
    fn open_seconds(env: Env) -> u64;
    /// Close time of the most recent session that has started, or 0.
    fn session_key(env: Env) -> u64;
}

#[contractclient(name = "StockDeskClient")]
pub trait StockDeskInterface {
    fn quote_sell(env: Env, asset: Address, shares: i128) -> i128;
    fn sell(env: Env, seller: Address, asset: Address, shares: i128, min_usd: i128) -> i128;
}

/// `a * b / d`, rounded down. Inputs must be non-negative.
pub fn mul_down(a: i128, b: i128, d: i128) -> i128 {
    a.checked_mul(b).expect("overflow") / d
}

/// `a * b / d`, rounded up. Inputs must be non-negative.
pub fn mul_up(a: i128, b: i128, d: i128) -> i128 {
    let n = a.checked_mul(b).expect("overflow");
    n / d + i128::from(n % d != 0)
}

pub fn bump_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND);
}
