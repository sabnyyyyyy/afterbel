//! Loan arithmetic without storage. Rounding always favours the pool.

use crate::types::{Loan, Risk};
use shared::{mul_down, mul_up, BPS, UNIT};

/// Fee owed at `now`. It keeps running at the same rate after the due date.
pub fn fee_at(loan: &Loan, now: u64) -> i128 {
    let elapsed = now.saturating_sub(loan.fee_time) as i128;
    loan.fee + fee_for(loan.principal, loan.fee_bps, elapsed, loan.term as i128)
}

pub fn fee_for(principal: i128, fee_bps: u32, seconds: i128, term: i128) -> i128 {
    mul_up(principal, fee_bps as i128 * seconds, term * BPS)
}

pub fn value(shares: i128, price: i128) -> i128 {
    mul_down(shares, price, UNIT)
}

/// Loan-to-value in basis points, rounded up. `u32::MAX` when the collateral is worthless.
pub fn ltv(debt: i128, value: i128) -> u32 {
    if debt == 0 {
        return 0;
    }
    if value == 0 {
        return u32::MAX;
    }
    u32::try_from(mul_up(debt, BPS, value)).unwrap_or(u32::MAX)
}

/// USD that must be repaid from collateral, bonus included, to bring the loan back to its
/// opening limit. Solves `(debt - x) / (value - x * (1 + bonus)) = target` for x.
pub fn repay_to_target(debt: i128, value: i128, risk: &Risk) -> i128 {
    let target = risk.open_ltv as i128;
    let excess = debt * BPS - target * value;
    if excess <= 0 {
        return 0;
    }
    let slope = BPS * BPS - target * (BPS + risk.bonus_bps as i128);
    mul_up(excess, BPS, slope).min(debt)
}

/// USD of debt that `value` of collateral can pay for once the bonus is taken out.
pub fn payable(value: i128, risk: &Risk) -> i128 {
    mul_down(value, BPS, BPS + risk.bonus_bps as i128)
}

/// Shares a liquidator receives for repaying `usd`.
pub fn seized(usd: i128, price: i128, risk: &Risk) -> i128 {
    let owed = mul_down(usd, BPS + risk.bonus_bps as i128, BPS);
    mul_down(owed, UNIT, price)
}
