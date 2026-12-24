// Stock loans speak of shares and trading hours; XLM loans have neither.

import type { LoanRef } from './chain.ts';
import { xlm } from './config.ts';

export const isXlm = (asset: string) => asset === xlm?.token;

/** What was put up: "shares" or "XLM". */
export const goods = (asset: string) => (isXlm(asset) ? 'XLM' : 'shares');

/** "2 TSLA shares" or "500 XLM". */
export const quantity = (stock: { token: string; ticker: string }, amount: string) =>
  `${amount} ${stock.ticker}${isXlm(stock.token) ? '' : ' shares'}`;

/** Both pools have a loan 1, so the XLM ones say so. */
export const loanName = ({ id, asset }: LoanRef) => (isXlm(asset) ? `XLM loan ${id}` : `Loan ${id}`);
