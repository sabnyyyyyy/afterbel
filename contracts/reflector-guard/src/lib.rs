#![no_std]
//! The price of one asset that trades around the clock, read from a Reflector oracle.
//!
//! Offers the same interface as `price-guard`, so the loan contract works with either. There
//! is no admin and no publisher: the oracle, the asset and the limits are fixed at deployment.
//!
//! A missing, old or jumping price makes the quote unusable instead of failing the call, so
//! trouble at the oracle can never stop a borrower from repaying.

use shared::{bump_instance, mul_down, Quote, BPS, UNIT};
use soroban_sdk::{
    contract, contractclient, contracterror, contractimpl, contracttype, panic_with_error, Address,
    Env, Symbol, Vec,
};

#[cfg(test)]
mod test;

/// Reflector's own types, as published by its contract.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Asset {
    Stellar(Address),
    Other(Symbol),
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PriceData {
    pub price: i128,
    pub timestamp: u64,
}

#[contractclient(name = "ReflectorClient")]
pub trait Reflector {
    fn decimals(env: Env) -> u32;
    /// The latest `records` rounds, newest first.
    fn prices(env: Env, asset: Asset, records: u32) -> Option<Vec<PriceData>>;
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub reflector: Address,
    /// Token used as collateral, and its name at the oracle.
    pub asset: Address,
    pub symbol: Symbol,
    pub max_age: u64,
    /// Largest move between two rounds that is used at once. After a larger one the next
    /// round has to confirm it.
    pub max_jump_bps: u32,
}

#[contracttype]
enum Key {
    Config,
    /// One whole unit in the oracle's decimals.
    Scale,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    UnknownAsset = 1,
    InvalidConfig = 6,
}

#[contract]
pub struct ReflectorGuard;

#[contractimpl]
impl ReflectorGuard {
    pub fn __constructor(env: Env, config: Config) {
        let decimals = ReflectorClient::new(&env, &config.reflector).decimals();
        if config.max_age == 0
            || config.max_jump_bps == 0
            || config.max_jump_bps as i128 > BPS
            || decimals > 18
        {
            panic_with_error!(&env, Error::InvalidConfig);
        }
        let s = env.storage().instance();
        s.set(&Key::Scale, &10i128.pow(decimals));
        s.set(&Key::Config, &config);
        bump_instance(&env);
    }

    pub fn quote(env: Env, asset: Address) -> Quote {
        let config = Self::config(env.clone());
        if asset != config.asset {
            panic_with_error!(&env, Error::UnknownAsset);
        }
        bump_instance(&env);
        let nothing = Quote {
            price: 0,
            time: 0,
            market_open: true,
            usable: false,
        };
        let rounds = match ReflectorClient::new(&env, &config.reflector)
            .try_prices(&Asset::Other(config.symbol.clone()), &2)
        {
            Ok(Ok(Some(rounds))) => rounds,
            _ => return nothing,
        };
        let Some(last) = rounds.get(0) else {
            return nothing;
        };
        let scale: i128 = env.storage().instance().get(&Key::Scale).unwrap();
        // Far above any real price, and low enough that the arithmetic below cannot overflow.
        let sane = |p: i128| p > 0 && p <= 1_000_000_000 * scale;
        if !sane(last.price) {
            return nothing;
        }
        let now = env.ledger().timestamp();
        let fresh = last.timestamp <= now && now - last.timestamp <= config.max_age;
        let steady = rounds.get(1).is_some_and(|before| {
            sane(before.price)
                && before.timestamp < last.timestamp
                && (last.price - before.price).abs() * BPS
                    <= before.price * config.max_jump_bps as i128
        });
        let price = mul_down(last.price, UNIT, scale);
        Quote {
            price,
            time: last.timestamp,
            market_open: true,
            usable: price > 0 && fresh && steady,
        }
    }

    /// The market never closes, so open time is simply time.
    pub fn open_seconds(env: Env) -> u64 {
        env.ledger().timestamp()
    }

    /// There are no sessions.
    pub fn session_key(_env: Env) -> u64 {
        0
    }

    pub fn config(env: Env) -> Config {
        env.storage().instance().get(&Key::Config).unwrap()
    }
}
