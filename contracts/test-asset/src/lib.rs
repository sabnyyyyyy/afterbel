#![no_std]
//! A worthless SEP-41 token for testnet, with a public faucet.
//!
//! It stands in for a tokenized stock or a stablecoin. It represents no share, no claim
//! and no money. The faucet mints a fixed amount per address once per cooldown.

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, panic_with_error, Address, Env,
    MuxedAddress, String,
};
use stellar_tokens::fungible::{Base, FungibleToken};

#[cfg(test)]
mod test;

const COOLDOWN: u64 = 3_600;

#[contracttype]
pub enum Key {
    Admin,
    FaucetAmount,
    LastClaim(Address),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    FaucetCooldown = 1,
}

#[contract]
pub struct TestAsset;

#[contractimpl]
impl TestAsset {
    pub fn __constructor(
        env: Env,
        admin: Address,
        name: String,
        symbol: String,
        faucet_amount: i128,
    ) {
        Base::set_metadata(&env, 7, name, symbol);
        env.storage().instance().set(&Key::Admin, &admin);
        env.storage()
            .instance()
            .set(&Key::FaucetAmount, &faucet_amount);
    }

    /// Claim free test tokens.
    pub fn faucet(env: Env, to: Address) -> i128 {
        to.require_auth();
        let now = env.ledger().timestamp();
        let key = Key::LastClaim(to.clone());
        let last: Option<u64> = env.storage().temporary().get(&key);
        if last.is_some_and(|t| now < t + COOLDOWN) {
            panic_with_error!(&env, Error::FaucetCooldown);
        }
        env.storage().temporary().set(&key, &now);
        env.storage().temporary().extend_ttl(&key, 1_440, 1_440);
        let amount: i128 = env.storage().instance().get(&Key::FaucetAmount).unwrap();
        Base::mint(&env, &to, amount);
        amount
    }

    /// Mint pool and desk inventory for the test deployment.
    pub fn mint(env: Env, to: Address, amount: i128) {
        let admin: Address = env.storage().instance().get(&Key::Admin).unwrap();
        admin.require_auth();
        Base::mint(&env, &to, amount);
    }
}

#[contractimpl(contracttrait)]
impl FungibleToken for TestAsset {
    type ContractType = Base;
}
