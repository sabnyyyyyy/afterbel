extern crate std;
use super::*;
use soroban_sdk::testutils::{Address as _, Ledger};

const START: u64 = 1_800_000_000;
const HOUR: u64 = 3_600;
const P: i128 = 1_000_000_000; // $100

struct T {
    env: Env,
    guard: PriceGuardClient<'static>,
    asset: Address,
}

fn setup() -> T {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(START);
    let id = env.register(
        PriceGuard,
        (Address::generate(&env), Address::generate(&env)),
    );
    let guard = PriceGuardClient::new(&env, &id);
    let asset = Address::generate(&env);
    guard.set_feed(&asset, &900, &1_000);
    T { env, guard, asset }
}

impl T {
    fn at(&self, t: u64) {
        self.env.ledger().set_timestamp(t);
    }
}

#[test]
fn closed_market_keeps_the_closing_price_at_full_value() {
    let t = setup();
    t.guard.add_session(&START, &(START + 6 * HOUR));
    t.at(START + 6 * HOUR - 60);
    t.guard.publish(&t.asset, &P, &(START + 6 * HOUR - 60));
    for hours in [1, 20, 65, 92, 119] {
        t.at(START + (6 + hours) * HOUR);
        let q = t.guard.quote(&t.asset);
        assert_eq!((q.price, q.market_open, q.usable), (P, false, true));
    }
    t.at(START + 6 * HOUR + 5 * 24 * HOUR + 1);
    assert!(!t.guard.quote(&t.asset).usable);
}

#[test]
fn morning_price_is_not_a_closing_price() {
    let t = setup();
    t.guard.add_session(&START, &(START + 6 * HOUR));
    t.at(START + HOUR);
    t.guard.publish(&t.asset, &P, &(START + HOUR));
    assert!(t.guard.quote(&t.asset).usable);
    t.at(START + 7 * HOUR);
    assert!(!t.guard.quote(&t.asset).usable);
}

#[test]
fn open_market_needs_a_fresh_price_from_this_session() {
    let t = setup();
    t.guard.add_session(&(START + HOUR), &(START + 7 * HOUR));
    t.at(START + HOUR - 10);
    t.guard.publish(&t.asset, &P, &(START + HOUR - 10));
    t.at(START + HOUR + 10);
    assert!(!t.guard.quote(&t.asset).usable, "price predates the open");
    t.guard.publish(&t.asset, &P, &(START + HOUR + 5));
    assert!(t.guard.quote(&t.asset).usable);
    t.at(START + HOUR + 5 + 900);
    assert!(t.guard.quote(&t.asset).usable);
    t.at(START + HOUR + 5 + 901);
    assert!(!t.guard.quote(&t.asset).usable, "price is stale");
}

#[test]
fn jump_is_held_until_confirmed_and_never_clamped() {
    let t = setup();
    t.guard.add_session(&START, &(START + 6 * HOUR));
    t.at(START + 100);
    assert!(t.guard.publish(&t.asset, &P, &(START + 100)));
    let crash = P * 70 / 100;
    t.at(START + 200);
    assert!(!t.guard.publish(&t.asset, &crash, &(START + 200)));
    let q = t.guard.quote(&t.asset);
    assert_eq!((q.price, q.usable), (P, false));
    // Too soon to confirm.
    t.at(START + 230);
    assert!(!t.guard.publish(&t.asset, &crash, &(START + 230)));
    // Later, but a different price: not a confirmation.
    t.at(START + 300);
    assert!(!t.guard.publish(&t.asset, &(P * 60 / 100), &(START + 300)));
    t.at(START + 360);
    assert!(t.guard.publish(&t.asset, &(P * 60 / 100), &(START + 360)));
    let q = t.guard.quote(&t.asset);
    assert_eq!((q.price, q.usable), (P * 60 / 100, true));
}

#[test]
fn wrong_tick_is_dropped_when_the_price_returns() {
    let t = setup();
    t.guard.add_session(&START, &(START + 6 * HOUR));
    t.at(START + 200);
    t.guard.publish(&t.asset, &P, &(START + 100));
    t.guard.publish(&t.asset, &(P * 100), &(START + 150));
    assert!(!t.guard.quote(&t.asset).usable);
    t.guard.publish(&t.asset, &P, &(START + 160));
    assert!(t.guard.quote(&t.asset).usable);
}

#[test]
fn open_seconds_only_run_while_the_market_is_open() {
    let t = setup();
    t.guard.add_session(&(START + HOUR), &(START + 3 * HOUR));
    t.guard
        .add_session(&(START + 10 * HOUR), &(START + 12 * HOUR));
    let cases = [
        (0, 0),
        (1, 0),
        (2, 1),
        (3, 2),
        (9, 2),
        (11, 3),
        (12, 4),
        (99, 4),
    ];
    for (hour, open) in cases {
        t.at(START + hour * HOUR);
        assert_eq!(t.guard.open_seconds(), open * HOUR, "hour {hour}");
    }
    // Dropping finished sessions from storage must not change the count.
    t.guard
        .add_session(&(START + 100 * HOUR), &(START + 101 * HOUR));
    assert_eq!(t.guard.calendar().len(), 1);
    assert_eq!(t.guard.open_seconds(), 4 * HOUR);
    assert_eq!(t.guard.session_key(), START + 12 * HOUR);
}

#[test]
fn calendar_rejects_overlap_past_and_overlong_sessions() {
    let t = setup();
    t.guard.add_session(&(START + HOUR), &(START + 3 * HOUR));
    let bad = [
        (START + 2 * HOUR, START + 4 * HOUR),
        (START + 5 * HOUR, START + 5 * HOUR),
        (START + 5 * HOUR, START + 12 * HOUR),
    ];
    for (open, close) in bad {
        assert!(t.guard.try_add_session(&open, &close).is_err());
    }
    let t = setup();
    assert!(t.guard.try_add_session(&(START - 9), &START).is_err());
    // Added late: open time counts from now on.
    t.guard.add_session(&(START - HOUR), &(START + HOUR));
    assert_eq!(t.guard.open_seconds(), 0);
}

#[test]
fn publish_rejects_bad_input_and_needs_the_publisher() {
    let t = setup();
    t.guard.publish(&t.asset, &P, &(START - 10));
    assert!(t.guard.try_publish(&t.asset, &0, &START).is_err());
    assert!(t.guard.try_publish(&t.asset, &P, &(START + 1)).is_err());
    assert!(t.guard.try_publish(&t.asset, &P, &(START - 10)).is_err());
    assert!(t
        .guard
        .try_publish(&Address::generate(&t.env), &P, &START)
        .is_err());
    t.env.set_auths(&[]);
    assert!(t.guard.try_publish(&t.asset, &P, &START).is_err());
    assert!(t.guard.try_add_session(&START, &(START + 9)).is_err());
    assert!(t.guard.try_set_feed(&t.asset, &900, &1_000).is_err());
    assert!(t.guard.try_set_publisher(&t.asset).is_err());
}

/// A known limit, not a feature: the jump check stops mistakes, not a thief with the
/// publisher's key. Real money needs several independent sources.
#[test]
fn a_stolen_publisher_key_can_walk_the_price_down() {
    let t = setup();
    t.guard.add_session(&START, &(START + 6 * HOUR));
    let mut price = P;
    for second in 1..=8 {
        t.at(START + second);
        assert!(t.guard.publish(&t.asset, &price, &(START + second)));
        price = price * 91 / 100;
    }
    let q = t.guard.quote(&t.asset);
    assert!(q.usable && q.price < P * 6 / 10, "{}", q.price);
}
