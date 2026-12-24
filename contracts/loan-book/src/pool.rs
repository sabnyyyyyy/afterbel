//! Lender accounting. Works from its own ledger, never from the token balance, so sending
//! tokens to the contract cannot move the share price.

use crate::types::{Config, Error, Key, Pool};
use shared::{mul_down, mul_up, BPS};
use soroban_sdk::{panic_with_error, Env};

pub fn load(env: &Env) -> Pool {
    env.storage().instance().get(&Key::Pool).unwrap()
}

pub fn save(env: &Env, pool: &Pool) {
    env.storage().instance().set(&Key::Pool, pool);
}

/// Fees received but not yet credited to lenders.
pub fn unvested(pool: &Pool, now: u64) -> i128 {
    if now >= pool.vesting_end {
        return 0;
    }
    let left = (pool.vesting_end - now) as i128;
    let span = (pool.vesting_end - pool.vesting_start) as i128;
    mul_up(pool.vesting, left, span)
}

/// What all lender shares are worth together.
pub fn assets(pool: &Pool, now: u64) -> i128 {
    (pool.cash + pool.principal - unvested(pool, now)).max(0)
}

pub fn shares_for(env: &Env, pool: &Pool, usd: i128, now: u64) -> i128 {
    if pool.shares == 0 {
        return usd;
    }
    let assets = assets(pool, now);
    if assets == 0 {
        panic_with_error!(env, Error::PoolLiquidity);
    }
    mul_down(usd, pool.shares, assets)
}

pub fn usd_for(pool: &Pool, shares: i128, now: u64) -> i128 {
    if pool.shares == 0 {
        return 0;
    }
    mul_down(shares, assets(pool, now), pool.shares)
}

/// Book a payment. The fee is split between the reserve, the platform and lenders. The
/// lenders' part goes to a vesting balance, so nobody can deposit just before a repayment and leave with someone else's fee.
pub fn receive(pool: &mut Pool, config: &Config, principal: i128, fee: i128, now: u64) {
    pool.principal -= principal;
    pool.cash += principal;
    if fee > 0 {
        let to_reserve = mul_down(fee, config.reserve_bps as i128, BPS);
        let to_platform = mul_down(fee, config.platform_bps as i128, BPS);
        let to_lenders = fee - to_reserve - to_platform;
        pool.reserve += to_reserve;
        pool.platform += to_platform;
        // The new wait is the average of the old and the new one, weighted by amount. Starting
        // over each time would let tiny repayments hold back everyone's fees.
        let waiting = unvested(pool, now);
        let left = pool.vesting_end.saturating_sub(now) as i128;
        let full = config.fee_vesting_seconds as i128;
        pool.vesting = waiting + to_lenders;
        pool.vesting_start = now;
        pool.vesting_end = now + ((waiting * left + to_lenders * full) / pool.vesting) as u64;
        pool.cash += to_lenders;
    }
}

/// Write off principal: the reserve pays first, then vesting fees, then lenders.
/// Returns the part covered by the reserve.
pub fn take_loss(pool: &mut Pool, principal: i128, now: u64) -> i128 {
    pool.principal -= principal;
    let covered = principal.min(pool.reserve);
    pool.reserve -= covered;
    pool.cash += covered;
    let rest = principal - covered;
    if now < pool.vesting_end {
        pool.vesting = (unvested(pool, now) - rest).max(0);
        pool.vesting_start = now;
    }
    covered
}
