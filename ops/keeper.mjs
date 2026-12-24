// Finds loans that need a margin call or can be reduced, and does it. Anyone can run this.
// Run once: `node ops/keeper.mjs`. Keep running: `node ops/keeper.mjs --watch`.

import { pathToFileURL } from 'node:url';
import { connect, errorCode, key, load, now, read, send, show, sleep } from './lib.mjs';

const UNKNOWN_LOAN = 4;

/** Loans read at the same time. One by one, a flood of tiny loans could hide one that needs help. */
const AT_ONCE = 10;
/** Closed loans, by contract. They never open again, so they are read only once. */
const closed = new Map();

const look = async (book, loan_id) => ({
  loan_id,
  loan: await read(book, 'loan', { loan_id }),
  health: await read(book, 'health', { loan_id }),
});

async function act(book, liquidator, { loan_id, loan, health }) {
  if (!health.market_open || !health.price_usable) return undefined;

  if (health.liquidatable > 0n) {
    // The fee grows between this read and the transaction. The contract returns the rest.
    const max_usd = health.liquidatable + health.liquidatable / 1000n + 1n;
    const args = { liquidator, loan_id, max_usd, min_shares: 0n };
    const { hash, result } = await send(book, 'liquidate', args);
    return { action: 'liquidate', paid: show(result[0]), shares: show(result[1]), hash };
  }
  if (!loan.call.length && (health.overdue || health.ltv >= loan.risk.call_ltv)) {
    const { hash } = await send(book, 'margin_call', { loan_id });
    return { action: 'margin_call', ltv: health.ltv, hash };
  }
  return undefined;
}

/**
 * One pass over all loans. Returns the actions taken, with their transaction hashes.
 * A loan that fails is reported as `{ loan, error }` and does not stop the others.
 */
export async function sweep(book, liquidator) {
  const actions = [];
  const { contractId } = book.options;
  if (!closed.has(contractId)) closed.set(contractId, new Set());
  const gone = closed.get(contractId);
  const last = Number(await read(book, 'next_loan'));
  const ids = Array.from({ length: last - 1 }, (_, i) => i + 1).filter((id) => !gone.has(id));
  for (let i = 0; i < ids.length; i += AT_ONCE) {
    const group = ids.slice(i, i + AT_ONCE);
    const found = await Promise.allSettled(group.map((id) => look(book, BigInt(id))));
    for (const [n, { value, reason }] of found.entries()) {
      try {
        if (reason) throw reason;
        // One at a time: every transaction uses the next number of the same account.
        const done = await act(book, liquidator, value);
        if (done) actions.push({ loan: group[n], ...done });
      } catch (error) {
        if (errorCode(error) === UNKNOWN_LOAN) gone.add(group[n]);
        else actions.push({ loan: group[n], error: String(error.message).split('\n')[0] });
      }
    }
  }
  return actions;
}

/** The XLM token names this argument `id`, the test tokens `account`; extra names are ignored. */
const balanceOf = async (asset, who) => read(await connect(asset), 'balance', { id: who, account: who });

/**
 * Sell what was received in liquidations, so that there are dollars for the next one. `keep`
 * stays behind: the keeper's own XLM, which also pays its network fees, is not for sale.
 */
export async function restock(desk, tokens, seller, keep = 0n) {
  const actions = [];
  for (const asset of tokens) {
    const shares = (await balanceOf(asset, seller)) - keep;
    if (shares <= 0n) continue;
    try {
      const expected = await read(desk, 'quote_sell', { asset, shares });
      const min_usd = (expected * 99n) / 100n;
      const { hash, result } = await send(desk, 'sell', { seller, asset, shares, min_usd });
      actions.push({ action: 'sell', shares: show(shares), usd: show(result), hash });
    } catch (error) {
      actions.push({ action: 'sell', error: String(error.message).split('\n')[0] });
    }
  }
  return actions;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const signer = key('stockloan-keeper');
  const { contracts, stocks, xlm, retiredLoanBooks = [] } = load('live');
  // Loans opened before the contract was replaced still need looking after.
  const stockBooks = [contracts.loanBook, ...retiredLoanBooks];
  const pools = [{ books: stockBooks, desk: contracts.stockDesk, tokens: stocks.map((s) => s.token) }];
  if (xlm) pools.push({ books: [xlm.contracts.loanBook, ...(xlm.retiredLoanBooks ?? [])], desk: xlm.contracts.stockDesk, tokens: [xlm.token], keep: await balanceOf(xlm.token, signer.publicKey()) });
  for (const pool of pools) {
    pool.books = await Promise.all(pool.books.map((id) => connect(id, signer)));
    pool.desk = await connect(pool.desk, signer);
  }
  const dollars = await read(await connect(contracts.testDollar), 'balance', { account: signer.publicKey() });
  console.log(`keeper ${signer.publicKey()} holds ${show(dollars)} test dollars`);
  do {
    try {
      const done = [];
      for (const { books, desk, tokens, keep } of pools) {
        const acts = [];
        for (const book of books) {
          const some = await sweep(book, signer.publicKey());
          acts.push(...some.map((act) => ({ book: book.options.contractId, ...act })));
        }
        if (acts.some((a) => a.action === 'liquidate')) {
          acts.push(...(await restock(desk, tokens, signer.publicKey(), keep)));
        }
        done.push(...acts);
      }
      for (const action of done) {
        console.log(new Date(now() * 1000).toISOString(), JSON.stringify(action));
      }
      if (!process.argv.includes('--watch')) {
        console.log(`done, ${done.length} actions`);
        // A single run reports failure, so that a scheduled job shows it.
        if (done.some((action) => action.error)) process.exitCode = 1;
      }
    } catch (error) {
      if (!process.argv.includes('--watch')) throw error;
      console.error(new Date().toISOString(), String(error.message).split('\n')[0]);
    }
    if (process.argv.includes('--watch')) await sleep(60);
  } while (process.argv.includes('--watch'));
}
