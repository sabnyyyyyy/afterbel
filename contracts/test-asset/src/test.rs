extern crate std;
use super::*;
use soroban_sdk::testutils::{Address as _, Ledger};

#[test]
fn faucet_has_a_cooldown_per_address() {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(1_800_000_000);
    let admin = Address::generate(&env);
    let name = String::from_str(&env, "Test");
    let id = env.register(TestAsset, (admin, name.clone(), name, 500i128));
    let token = TestAssetClient::new(&env, &id);
    let (a, b) = (Address::generate(&env), Address::generate(&env));
    assert_eq!(token.faucet(&a), 500);
    assert!(token.try_faucet(&a).is_err());
    token.faucet(&b);
    env.ledger().set_timestamp(1_800_000_000 + COOLDOWN);
    token.faucet(&a);
    assert_eq!((token.balance(&a), token.balance(&b)), (1_000, 500));
    env.set_auths(&[]);
    assert!(token.try_mint(&a, &1).is_err());
}
