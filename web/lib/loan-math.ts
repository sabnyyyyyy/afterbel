// Estimates shown before signing. The contract makes the final calculation.

import { BPS, UNIT, type Account, type Loan, type Market, type Pool, type Stock, type Term } from './chain.ts';

const up = (a: bigint, b: bigint) => (a + b - 1n) / b;

/** Everything that can back a loan, with the pool it borrows from. */
export const choices = (market: Market): { stock: Stock; pool: Pool }[] =>
  [market, ...(market.xlm ? [market.xlm] : [])].flatMap((pool) => pool.stocks.map((stock) => ({ stock, pool })));

export const stockOf = (market: Market, asset: string) =>
  choices(market).find((c) => c.stock.token === asset)!.stock;

export const valueOf = (shares: bigint, price: bigint) => (shares * price) / UNIT;

export const feeFor = (usd: bigint, term: Term, seconds = term.seconds) =>
  up(usd * BigInt(term.fee_bps) * seconds, term.seconds * BigInt(BPS));

export const borrowLimit = (stock: Stock) =>
  stock.quote.market_open ? stock.risk.open_ltv : stock.risk.closed_ltv;

/** The most that can be borrowed, in whole cents. The first day's fee counts as debt. */
export function maxBorrow(stock: Stock, shares: bigint, term: Term, market: Pool, limit: number) {
  const debt = (valueOf(shares, stock.quote.price) * BigInt(limit)) / BigInt(BPS);
  const perYear = term.seconds * BigInt(BPS);
  const firstDay = BigInt(term.fee_bps) * market.minFeeSeconds;
  const backed = (debt * perYear) / (perYear + firstDay) - 1n;
  const pool =
    ((market.cash + market.principal) * BigInt(market.maxUtilization)) / BigInt(BPS) -
    market.principal;
  const cap = stock.debtCap - stock.principal;
  const cent = UNIT / 100n;
  const most = [backed, pool, market.cash, cap].reduce((a, b) => (a < b ? a : b));
  return most > 0n ? (most / cent) * cent : 0n;
}

/** The most that everything outside loans could back right now. */
export const canBorrow = (market: Market, account: Account) =>
  choices(market).reduce(
    (sum, { stock, pool }) =>
      stock.quote.usable
        ? sum + maxBorrow(stock, account.stocks[stock.token] ?? 0n, pool.terms[0], pool, borrowLimit(stock))
        : sum,
    0n,
  );

/** Share price at which debt reaches `ltv` of the collateral. */
export const priceAt = (debt: bigint, shares: bigint, ltv: number) =>
  shares === 0n ? 0n : up(debt * UNIT * BigInt(BPS), shares * BigInt(ltv));

export const ltvOf = (debt: bigint, value: bigint) =>
  value === 0n ? 0 : Number((debt * BigInt(BPS)) / value);

/** What brings a called loan back under its limit: dollars to repay, or collateral to add. */
export function toCure({ health, risk, collateral }: Loan): { usd: bigint; add: bigint } {
  const [debt, value, limit, bps] = [health.debt, health.collateral_value, BigInt(risk.cure_ltv), BigInt(BPS)];
  // Round up to a whole dollar and to a hundredth, which also covers fees added in the meantime.
  const usd = up(debt - (value * limit) / bps, UNIT) * UNIT;
  const add = value === 0n ? 0n : up((debt * bps * collateral) / (limit * value) - collateral, UNIT / 100n) * (UNIT / 100n);
  return { usd: usd > 0n ? usd : 0n, add: add > 0n ? add : 0n };
}

/** The amount to sign so that a full repayment still covers fees added until it lands. */
export const repayAllAmount = (loan: Loan) => loan.health.debt + loan.health.debt / 1_000n + UNIT / 100n;

export type LoanState = 'healthy' | 'near' | 'callable' | 'called' | 'overdue' | 'liquidatable';

export function loanState({ health, risk, call }: Loan): LoanState {
  if (health.liquidatable > 0n) return 'liquidatable';
  if (health.overdue) return 'overdue';
  if (call.length) return 'called';
  if (health.ltv >= risk.call_ltv) return 'callable';
  if (health.ltv >= (risk.open_ltv + risk.call_ltv) / 2) return 'near';
  return 'healthy';
}
