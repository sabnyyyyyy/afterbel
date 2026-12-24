#![no_std]
//! Stock prices with a market calendar.
//!
//! Three rules set it apart from a plain feed:
//! 1. It knows when the US market is open, and counts open time, so a borrower's deadline
//!    can stop while nobody can trade.
//! 2. A closed market keeps its closing price. Time alone never lowers a price.
//! 3. A suspicious jump is neither accepted nor clamped to a made-up number. The feed stops
//!    being usable until a second, later observation confirms the move.

use shared::{bump_instance, Quote, TTL_EXTEND, TTL_THRESHOLD};
use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, Address,
    Env, Vec,
};

#[cfg(test)]
mod test;

const MAX_SESSIONS: u32 = 12;
/// The regular US session, 9:30 to 16:00.
const MAX_SESSION_SECS: u64 = 23_400;
/// A closing price must come from the end of the session, not from its morning.
const CLOSE_WINDOW: u64 = 30 * 60;
/// Longest closure a closing price may bridge.
const MAX_CLOSED_SECS: u64 = 5 * 86_400;
const CONFIRM_DELAY: u64 = 60;
const CONFIRM_BPS: i128 = 200;

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Session {
    pub open: u64,
    pub close: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Feed {
    pub price: i128,
    pub time: u64,
    /// Oldest price accepted while the market is open.
    pub max_age: u64,
    /// Largest move accepted without confirmation.
    pub max_jump_bps: u32,
    /// Unconfirmed jump, zero when there is none.
    pub pending_price: i128,
    pub pending_time: u64,
}

#[contracttype]
pub enum Key {
    Admin,
    Publisher,
    Sessions,
    /// Open seconds of sessions already dropped from `Sessions`.
    FoldedSeconds,
    /// Last session dropped from `Sessions`.
    LastFolded,
    Feed(Address),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    UnknownAsset = 1,
    InvalidPrice = 2,
    FutureTime = 3,
    OldTime = 4,
    InvalidSession = 5,
    InvalidConfig = 6,
    CalendarFull = 7,
}

#[contractevent]
pub struct PriceSet {
    #[topic]
    pub asset: Address,
    pub price: i128,
    pub time: u64,
}

#[contractevent]
pub struct JumpHeld {
    #[topic]
    pub asset: Address,
    pub last_price: i128,
    pub pending_price: i128,
}

#[contractevent]
pub struct SessionAdded {
    pub open: u64,
    pub close: u64,
}

#[contract]
pub struct PriceGuard;

#[contractimpl]
impl PriceGuard {
    pub fn __constructor(env: Env, admin: Address, publisher: Address) {
        let s = env.storage().instance();
        s.set(&Key::Admin, &admin);
        s.set(&Key::Publisher, &publisher);
        s.set(&Key::Sessions, &Vec::<Session>::new(&env));
        s.set(&Key::FoldedSeconds, &0u64);
    }

    pub fn set_publisher(env: Env, publisher: Address) {
        Self::admin(env.clone()).require_auth();
        env.storage().instance().set(&Key::Publisher, &publisher);
    }

    /// Register a stock. Existing prices are kept when settings change.
    pub fn set_feed(env: Env, asset: Address, max_age: u64, max_jump_bps: u32) {
        Self::admin(env.clone()).require_auth();
        if max_age == 0 || max_jump_bps == 0 || max_jump_bps > 5_000 {
            panic_with_error!(&env, Error::InvalidConfig);
        }
        let mut feed = env
            .storage()
            .persistent()
            .get(&Key::Feed(asset.clone()))
            .unwrap_or(Feed {
                price: 0,
                time: 0,
                max_age,
                max_jump_bps,
                pending_price: 0,
                pending_time: 0,
            });
        feed.max_age = max_age;
        feed.max_jump_bps = max_jump_bps;
        put_feed(&env, &asset, &feed);
    }

    /// Append a trading session. Sessions are append-only and must not overlap, so the
    /// publisher cannot rewrite open time that deadlines have already counted.
    pub fn add_session(env: Env, open: u64, close: u64) {
        Self::publisher(env.clone()).require_auth();
        let now = env.ledger().timestamp();
        let store = env.storage().instance();
        let mut sessions = sessions(&env);
        let mut folded: u64 = store.get(&Key::FoldedSeconds).unwrap_or(0);

        let previous_close = match sessions.last() {
            Some(s) => s.close,
            None => last_folded(&env).map_or(0, |s| s.close),
        };
        // A session may be added late, but not one that has already finished.
        if open >= close || close - open > MAX_SESSION_SECS || open < previous_close || close <= now
        {
            panic_with_error!(&env, Error::InvalidSession);
        }
        while let Some(first) = sessions.first() {
            if first.close > now {
                break;
            }
            folded += first.close - first.open;
            store.set(&Key::LastFolded, &first);
            sessions.pop_front();
        }
        if sessions.len() >= MAX_SESSIONS {
            panic_with_error!(&env, Error::CalendarFull);
        }
        // Open time counts from when the session is known, never retroactively.
        let open = if open < now { now } else { open };
        sessions.push_back(Session { open, close });
        store.set(&Key::Sessions, &sessions);
        store.set(&Key::FoldedSeconds, &folded);
        bump_instance(&env);
        SessionAdded { open, close }.publish(&env);
    }

    /// Publish an observed price. Returns false when the move is held for confirmation.
    pub fn publish(env: Env, asset: Address, price: i128, time: u64) -> bool {
        Self::publisher(env.clone()).require_auth();
        let now = env.ledger().timestamp();
        let mut feed = feed(&env, &asset);
        if price <= 0 {
            panic_with_error!(&env, Error::InvalidPrice);
        }
        if time > now {
            panic_with_error!(&env, Error::FutureTime);
        }
        if time <= feed.time || time <= feed.pending_time {
            panic_with_error!(&env, Error::OldTime);
        }
        bump_instance(&env);

        let jumped = feed.price > 0 && !within(feed.price, price, feed.max_jump_bps as i128);
        if jumped {
            let confirmed = feed.pending_price > 0
                && time >= feed.pending_time + CONFIRM_DELAY
                && within(feed.pending_price, price, CONFIRM_BPS);
            if !confirmed {
                feed.pending_price = price;
                feed.pending_time = time;
                put_feed(&env, &asset, &feed);
                JumpHeld {
                    asset,
                    last_price: feed.price,
                    pending_price: price,
                }
                .publish(&env);
                return false;
            }
        }
        feed.price = price;
        feed.time = time;
        feed.pending_price = 0;
        feed.pending_time = 0;
        put_feed(&env, &asset, &feed);
        PriceSet { asset, price, time }.publish(&env);
        true
    }

    pub fn quote(env: Env, asset: Address) -> Quote {
        let feed = feed(&env, &asset);
        let now = env.ledger().timestamp();
        let current = started_session(&env, now);
        let market_open = current.as_ref().is_some_and(|s| now < s.close);
        let usable = feed.price > 0
            && feed.pending_price == 0
            && current.is_some_and(|s| {
                if now < s.close {
                    feed.time >= s.open && now - feed.time <= feed.max_age
                } else {
                    feed.time + CLOSE_WINDOW >= s.close && now - s.close <= MAX_CLOSED_SECS
                }
            });
        Quote {
            price: feed.price,
            time: feed.time,
            market_open,
            usable,
        }
    }

    pub fn open_seconds(env: Env) -> u64 {
        let now = env.ledger().timestamp();
        let folded: u64 = env
            .storage()
            .instance()
            .get(&Key::FoldedSeconds)
            .unwrap_or(0);
        sessions(&env)
            .iter()
            .filter(|s| s.open < now)
            .fold(folded, |sum, s| sum + s.close.min(now) - s.open)
    }

    pub fn session_key(env: Env) -> u64 {
        started_session(&env, env.ledger().timestamp()).map_or(0, |s| s.close)
    }

    /// Known sessions, oldest first. The app uses it to show the next open.
    pub fn calendar(env: Env) -> Vec<Session> {
        sessions(&env)
    }

    pub fn feed(env: Env, asset: Address) -> Feed {
        feed(&env, &asset)
    }

    pub fn admin(env: Env) -> Address {
        env.storage().instance().get(&Key::Admin).unwrap()
    }

    pub fn publisher(env: Env) -> Address {
        env.storage().instance().get(&Key::Publisher).unwrap()
    }
}

fn within(reference: i128, value: i128, bps: i128) -> bool {
    let diff = (value - reference).abs();
    diff.checked_mul(shared::BPS).expect("overflow")
        <= reference.checked_mul(bps).expect("overflow")
}

fn feed(env: &Env, asset: &Address) -> Feed {
    env.storage()
        .persistent()
        .get(&Key::Feed(asset.clone()))
        .unwrap_or_else(|| panic_with_error!(env, Error::UnknownAsset))
}

fn put_feed(env: &Env, asset: &Address, feed: &Feed) {
    let key = Key::Feed(asset.clone());
    let store = env.storage().persistent();
    store.set(&key, feed);
    store.extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
}

fn sessions(env: &Env) -> Vec<Session> {
    env.storage().instance().get(&Key::Sessions).unwrap()
}

fn last_folded(env: &Env) -> Option<Session> {
    env.storage().instance().get(&Key::LastFolded)
}

/// The latest session that has started, whether or not it has ended.
fn started_session(env: &Env, now: u64) -> Option<Session> {
    sessions(env)
        .iter()
        .filter(|s| s.open <= now)
        .last()
        .or_else(|| last_folded(env))
}
