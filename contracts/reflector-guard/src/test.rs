extern crate std;
use super::*;
use soroban_sdk::{
    symbol_short,
    testutils::{Address as _, Ledger},
    vec,
};

const NOW: u64 = 1_800_000_000;
const ONE: i128 = 100_000_000_000_000; // 14 decimals

/// Answers with whatever the test stored, or fails when told to.
#[contract]
struct Oracle;

#[contractimpl]
impl Oracle {
    pub fn set(env: Env, rounds: Option<Vec<PriceData>>) {
        env.storage().instance().set(&0, &rounds);
    }
    pub fn fail(env: Env) {
        env.storage().instance().set(&1, &true);
    }
    pub fn decimals(_env: Env) -> u32 {
        14
    }
    pub fn prices(env: Env, asset: Asset, records: u32) -> Option<Vec<PriceData>> {
        assert!(!env.storage().instance().has(&1), "oracle is down");
        assert_eq!(asset, Asset::Other(symbol_short!("XLM")));
        assert_eq!(records, 2);
        env.storage().instance().get(&0).unwrap()
    }
}

struct T {
    env: Env,
    oracle: OracleClient<'static>,
    guard: ReflectorGuardClient<'static>,
    asset: Address,
}

fn setup() -> T {
    let env = Env::default();
    env.ledger().set_timestamp(NOW);
    let oracle = OracleClient::new(&env, &env.register(Oracle, ()));
    let asset = Address::generate(&env);
    let config = Config {
        reflector: oracle.address.clone(),
        asset: asset.clone(),
        symbol: symbol_short!("XLM"),
        max_age: 900,
        max_jump_bps: 1_000,
    };
    let guard = ReflectorGuardClient::new(&env, &env.register(ReflectorGuard, (config,)));
    T {
        env,
        oracle,
        guard,
        asset,
    }
}

impl T {
    /// Rounds as (price, age), newest first.
    fn quote(&self, rounds: &[(i128, u64)]) -> Quote {
        let mut all = Vec::new(&self.env);
        for (price, age) in rounds {
            all.push_back(PriceData {
                price: *price,
                timestamp: NOW - age,
            });
        }
        self.oracle.set(&Some(all));
        self.guard.quote(&self.asset)
    }
}

#[test]
fn a_fresh_price_is_converted_to_seven_decimals() {
    let t = setup();
    let q = t.quote(&[(11_945_533_110_487, 60), (11_914_087_992_433, 360)]);
    assert_eq!(q.price, 1_194_553, "$0.1194553, rounded down");
    assert_eq!(q.time, NOW - 60);
    assert!(q.usable && q.market_open);
}

#[test]
fn an_old_price_is_shown_but_not_usable() {
    let t = setup();
    assert!(t.quote(&[(ONE, 900), (ONE, 1_200)]).usable);
    let q = t.quote(&[(ONE, 901), (ONE, 1_201)]);
    assert!(!q.usable && q.market_open);
    assert_eq!(q.price, UNIT);
}

#[test]
fn a_jump_waits_for_the_next_round() {
    let t = setup();
    let (up, down) = (ONE * 11 / 10, ONE * 9 / 10);
    assert!(t.quote(&[(up, 0), (ONE, 300)]).usable);
    assert!(t.quote(&[(down, 0), (ONE, 300)]).usable);
    assert!(!t.quote(&[(up + 1, 0), (ONE, 300)]).usable);
    assert!(!t.quote(&[(down - 1, 0), (ONE, 300)]).usable);
    assert!(t.quote(&[(ONE / 2, 0), (ONE / 2, 300)]).usable, "confirmed");
}

#[test]
fn missing_or_nonsense_data_is_never_usable_and_never_fails() {
    let t = setup();
    t.oracle.set(&None);
    assert!(!t.guard.quote(&t.asset).usable);
    assert!(!t.quote(&[]).usable);
    assert!(!t.quote(&[(ONE, 0)]).usable, "nothing to compare with");
    assert!(!t.quote(&[(0, 0), (ONE, 300)]).usable);
    assert!(!t.quote(&[(-ONE, 0), (ONE, 300)]).usable);
    assert!(!t.quote(&[(ONE, 0), (0, 300)]).usable);
    assert!(!t.quote(&[(i128::MAX, 0), (i128::MAX, 300)]).usable);
    assert!(!t.quote(&[(ONE, 300), (ONE, 0)]).usable, "wrong order");
    assert!(!t.quote(&[(1, 0), (1, 300)]).usable, "rounds to zero");
    t.oracle.set(&Some(vec![
        &t.env,
        PriceData {
            price: ONE,
            timestamp: NOW + 1,
        },
        PriceData {
            price: ONE,
            timestamp: NOW,
        },
    ]));
    assert!(!t.guard.quote(&t.asset).usable, "from the future");
    t.oracle.fail();
    let q = t.guard.quote(&t.asset);
    assert!(!q.usable && q.price == 0);
}

#[test]
fn only_the_configured_asset_has_a_price() {
    let t = setup();
    assert!(t.guard.try_quote(&Address::generate(&t.env)).is_err());
    assert_eq!(t.guard.open_seconds(), NOW);
}
