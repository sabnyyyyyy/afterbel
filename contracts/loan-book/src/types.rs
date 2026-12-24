use soroban_sdk::{contracterror, contractevent, contracttype, Address, Vec};

/// Risk limits, as loan-to-value in basis points. Copied into each loan when it opens, so
/// a later change by the admin never touches an existing borrower.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Risk {
    /// Most that can be borrowed while the market is open.
    pub open_ltv: u32,
    /// Most that can be borrowed while it is closed.
    pub closed_ltv: u32,
    /// A margin call ends once the loan is back at or below this.
    pub cure_ltv: u32,
    /// A margin call may start here.
    pub call_ltv: u32,
    /// The loan can be reduced at once from here, without a cure period.
    pub hard_ltv: u32,
    /// Extra collateral a liquidator receives.
    pub bonus_bps: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Market {
    pub risk: Risk,
    /// Most principal lent against this stock at one time.
    pub debt_cap: i128,
    pub principal: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Term {
    pub seconds: u64,
    /// Fee for the whole term, in basis points of principal.
    pub fee_bps: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub guard: Address,
    pub desk: Address,
    pub usd: Address,
    pub terms: Vec<Term>,
    /// A cure period lasts at least this long on the clock...
    pub cure_seconds: u64,
    /// ...and at least this long with the market open.
    pub cure_open_seconds: u64,
    pub min_loan: i128,
    /// Fee time charged even if a loan is repaid at once.
    pub min_fee_seconds: u64,
    /// Share of fees kept to absorb losses.
    pub reserve_bps: u32,
    /// Share of fees that belongs to the platform.
    pub platform_bps: u32,
    pub max_utilization_bps: u32,
    /// Fees reach lenders gradually over this period.
    pub fee_vesting_seconds: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum CallReason {
    Ltv,
    Overdue,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MarginCall {
    pub reason: CallReason,
    pub started: u64,
    /// Market open-time counter when the call started.
    pub open_seconds: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Loan {
    pub id: u64,
    pub borrower: Address,
    pub asset: Address,
    pub collateral: i128,
    pub principal: i128,
    /// Fee charged up to `fee_time` and not yet paid.
    pub fee: i128,
    pub fee_time: u64,
    pub fee_bps: u32,
    pub term: u64,
    pub opened: u64,
    pub due: u64,
    pub risk: Risk,
    pub call: Vec<MarginCall>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Pool {
    /// Lender money in the contract, including fees that are still vesting.
    pub cash: i128,
    pub principal: i128,
    pub reserve: i128,
    /// The platform's share of fees, not yet claimed. Never lent and never used for losses.
    pub platform: i128,
    pub shares: i128,
    pub vesting: i128,
    pub vesting_start: u64,
    pub vesting_end: u64,
}

/// Current state of a loan, computed from the live price.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Health {
    pub debt: i128,
    pub collateral_value: i128,
    pub ltv: u32,
    pub price_usable: bool,
    pub market_open: bool,
    pub overdue: bool,
    /// Clock time left in the cure period.
    pub cure_seconds_left: u64,
    /// Market-open time left in the cure period.
    pub cure_open_seconds_left: u64,
    /// USD a liquidator could repay right now. Zero when the loan is protected.
    pub liquidatable: i128,
}

#[contracttype]
pub enum Key {
    Admin,
    Treasury,
    Config,
    Pool,
    Paused,
    NextLoan,
    Assets,
    Market(Address),
    Shares(Address),
    Loan(u64),
    LoansOf(Address),
    /// Collateral of closed loans the borrower could not receive: (borrower, asset).
    Unreturned(Address, Address),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    InvalidConfig = 1,
    InvalidAmount = 2,
    UnknownMarket = 3,
    UnknownLoan = 4,
    UnknownTerm = 5,
    BorrowingPaused = 6,
    PriceUnusable = 7,
    MarketClosed = 8,
    LtvTooHigh = 9,
    PoolLiquidity = 10,
    DebtCapReached = 11,
    TooManyLoans = 12,
    NotBorrower = 13,
    LoanCalled = 14,
    LoanHealthy = 15,
    CureRunning = 16,
    InsufficientShares = 17,
    Slippage = 18,
}

#[contractevent]
pub struct Deposited {
    #[topic]
    pub lender: Address,
    pub usd: i128,
    pub shares: i128,
}

#[contractevent]
pub struct Withdrawn {
    #[topic]
    pub lender: Address,
    pub usd: i128,
    pub shares: i128,
}

#[contractevent]
pub struct Borrowed {
    #[topic]
    pub borrower: Address,
    #[topic]
    pub loan_id: u64,
    pub asset: Address,
    pub collateral: i128,
    pub usd: i128,
    pub due: u64,
}

#[contractevent]
pub struct Repaid {
    #[topic]
    pub loan_id: u64,
    pub payer: Address,
    pub usd: i128,
    pub remaining: i128,
}

#[contractevent]
pub struct CollateralChanged {
    #[topic]
    pub loan_id: u64,
    pub collateral: i128,
}

/// The loan is closed, but its token refused to go back to the borrower.
#[contractevent]
pub struct CollateralHeld {
    #[topic]
    pub loan_id: u64,
    pub collateral: i128,
}

#[contractevent]
pub struct Called {
    #[topic]
    pub loan_id: u64,
    pub reason: CallReason,
    pub ltv: u32,
}

#[contractevent]
pub struct Cured {
    #[topic]
    pub loan_id: u64,
}

#[contractevent]
pub struct Liquidated {
    #[topic]
    pub loan_id: u64,
    pub liquidator: Address,
    pub usd: i128,
    pub seized: i128,
    pub collateral_left: i128,
    pub debt_left: i128,
}

#[contractevent]
pub struct PlatformFeesClaimed {
    #[topic]
    pub treasury: Address,
    pub usd: i128,
}

#[contractevent]
pub struct LossTaken {
    #[topic]
    pub loan_id: u64,
    pub principal: i128,
    pub from_reserve: i128,
}
