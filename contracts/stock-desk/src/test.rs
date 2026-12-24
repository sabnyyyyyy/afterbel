extern crate std;
use super::*;
use price_guard::{PriceGuard, PriceGuardClient as Guard};
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    String,
};
use test_asset::{TestAsset, TestAssetClient};

const START: u64 = 1_800_000_000;
const CLOSE: u64 = START + 6 * 3_600;

struct T {
    env: Env,
    guard: Guard<'static>,
    desk: StockDeskClient<'static>,
    usd: TestAssetClient<'static>,
    stock: TestAssetClient<'static>,
    user: Address,
}

fn setup() -> T {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(START);
    let admin = Address::generate(&env);
    let user = Address::generate(&env);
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
    guard.set_feed(&stock.address, &900, &1_000);
    guard.add_session(&START, &CLOSE);
    let config = Config {
        guard: guard.address.clone(),
        usd: usd.address.clone(),
        open_spread_bps: 30,
        closed_spread_bps: 150,
        closed_cap: 5_000 * UNIT,
    };
    let desk = StockDeskClient::new(&env, &env.register(StockDesk, (admin, config)));
    usd.mint(&desk.address, &(100_000 * UNIT));
    stock.mint(&desk.address, &(1_000 * UNIT));
    usd.mint(&user, &(50_000 * UNIT));
    T {
        env,
        guard,
        desk,
        usd,
        stock,
        user,
    }
}

impl T {
    fn price_at(&self, usd: i128, time: u64) {
        self.env.ledger().set_timestamp(time);
        self.guard
            .publish(&self.stock.address, &(usd * UNIT), &time);
    }
}

#[test]
fn round_trip_costs_the_spread() {
    let t = setup();
    t.price_at(100, START + 60);
    let shares = t
        .desk
        .buy(&t.user, &t.stock.address, &(1_003 * UNIT), &(10 * UNIT));
    assert_eq!(shares, 10 * UNIT);
    let usd = t.desk.sell(&t.user, &t.stock.address, &shares, &1);
    assert_eq!(usd, 997 * UNIT);
    assert_eq!(t.usd.balance(&t.user), (50_000 - 6) * UNIT);
    assert_eq!(t.stock.balance(&t.user), 0);
}

#[test]
fn closure_widens_the_spread_and_limits_each_direction_until_the_next_session() {
    let t = setup();
    t.price_at(100, CLOSE - 60);
    t.guard.add_session(&(CLOSE + 1_000), &(CLOSE + 2_000));
    t.env.ledger().set_timestamp(CLOSE + 10);
    let shares = t.desk.buy(&t.user, &t.stock.address, &(1_015 * UNIT), &1);
    assert_eq!(shares, 10 * UNIT);
    assert!(t
        .desk
        .try_buy(&t.user, &t.stock.address, &(3_990 * UNIT), &1)
        .is_err());
    t.desk.buy(&t.user, &t.stock.address, &(3_985 * UNIT), &1);
    // The limit is used up for buying. Selling moves away from it.
    assert!(t
        .desk
        .try_buy(&t.user, &t.stock.address, &UNIT, &1)
        .is_err());
    t.desk.sell(&t.user, &t.stock.address, &UNIT, &1);
    t.stock.mint(&t.user, &(200 * UNIT));
    assert!(t
        .desk
        .try_sell(&t.user, &t.stock.address, &(110 * UNIT), &1)
        .is_err());
    t.price_at(100, CLOSE + 1_900);
    t.env.ledger().set_timestamp(CLOSE + 2_001);
    t.desk.sell(&t.user, &t.stock.address, &(50 * UNIT), &1);
}

#[test]
fn rejects_slippage_empty_inventory_stale_price_and_strangers() {
    let t = setup();
    let s = &t.stock.address;
    assert!(t.desk.try_buy(&t.user, s, &UNIT, &0).is_err(), "no price");
    t.price_at(100, START + 60);
    assert!(t.desk.try_buy(&t.user, s, &(100 * UNIT), &UNIT).is_err());
    assert!(t.desk.try_buy(&t.user, s, &0, &0).is_err());
    assert!(t.desk.try_buy(&t.user, s, &-5, &0).is_err());
    assert!(t.desk.try_sell(&t.user, s, &0, &0).is_err());
    t.usd.mint(&t.user, &(500_000 * UNIT));
    assert!(t.desk.try_buy(&t.user, s, &(200_000 * UNIT), &0).is_err());
    t.env.ledger().set_timestamp(START + 60 + 901);
    assert!(t.desk.try_buy(&t.user, s, &UNIT, &0).is_err(), "stale");
    t.env.set_auths(&[]);
    assert!(t
        .desk
        .try_withdraw_inventory(&t.usd.address, &t.user, &1)
        .is_err());
}

#[test]
fn trading_back_and_forth_cannot_use_up_the_closed_market_limit() {
    let t = setup();
    t.price_at(100, CLOSE - 60);
    t.env.ledger().set_timestamp(CLOSE + 10);
    let s = &t.stock.address;
    for _ in 0..10 {
        let shares = t.desk.buy(&t.user, s, &(1_000 * UNIT), &1);
        t.desk.sell(&t.user, s, &shares, &1);
    }
    let other = Address::generate(&t.env);
    t.stock.mint(&other, &(20 * UNIT));
    t.desk.sell(&other, s, &(20 * UNIT), &1);
}
