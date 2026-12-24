// Runs the website's own transaction code with real stock prices on the live testnet copy.
//
//   node ops/live-flow.mjs open     waits for the market to open and a usable price, then borrows
//   node ops/live-flow.mjs closed   waits for the close, then borrows, repays and tries to liquidate
//
// Leaves one 7-day loan open after `open`, so that a loan really lives through the closure.

import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { contract } from '@stellar/stellar-sdk';
import { PASSPHRASE, connect, ensureKey, errorCode, key, load, now, read, show, sleep, usd } from './lib.mjs';

const chain = await import('../web/lib/chain.ts');
const { maxBorrow, repayAllAmount } = await import('../web/lib/loan-math.ts');
const { explain } = await import('../web/lib/errors.ts');

const part = process.argv[2];
assert.ok(['open', 'closed'].includes(part), 'say `open` or `closed`');
const { contracts, stocks } = load('live');
const tesla = stocks.find((s) => s.ticker === 'TSLA').token;
ensureKey('stockloan-borrower');
const pair = key('stockloan-borrower');
const me = { address: pair.publicKey(), ...contract.basicNodeSigner(pair, PASSPHRASE) };

const log = [];
const note = (step, extra = {}) => {
  log.push({ step, at: new Date(now() * 1000).toISOString(), ...extra });
  console.log(step, extra.hash ?? '');
};
const step = async (name, action) => note(name, { hash: (await action).hash });
const wallet = () => chain.readAccount(me.address);
const market = async () => {
  const all = await chain.readMarket();
  return { all, stock: all.stocks.find((s) => s.token === tesla) };
};

async function waitFor(open) {
  const deadline = now() + 9 * 3600;
  for (;;) {
    try {
      const { quote } = (await market()).stock;
      if (quote.market_open === open && quote.usable) return;
    } catch (error) {
      console.error(String(error.message).split('\n')[0]);
    }
    assert.ok(now() < deadline, 'no usable price arrived in time');
    await sleep(30);
  }
}

await waitFor(part === 'open');
const { all, stock } = await market();
const term = all.terms[0];
note(`TSLA ${show(stock.quote.price)} from ${new Date(Number(stock.quote.time) * 1000).toISOString()}, market ${part}`);

if (part === 'open') {
  await chain.fundAccount(me.address);
  for (const [name, id] of [['TSLA', tesla], ['dollars', contracts.testDollar]]) {
    await step(`get test ${name}`, chain.faucet(me, id)).catch((e) => {
      if (errorCode(e) !== 1) throw e; // still in the hour after an earlier run
    });
  }
  const before = (await wallet()).stocks[tesla];
  const most = maxBorrow(stock, usd(2), term, all, stock.risk.open_ltv);
  await assert.rejects(chain.borrow(me, tesla, usd(2), most + usd(5), 0), (e) => /more than these shares/.test(explain(e, 'borrow')));
  note('refused: borrowing above the open-market limit', { contractError: 9 });
  await step(`borrow ${show(most - usd(1))} against 2 shares`, chain.borrow(me, tesla, usd(2), most - usd(1), 0));
  let loan = (await wallet()).loans.at(-1);
  await step('add 1 share', chain.addShares(me, loan.id, usd(1)));
  await step('repay 100', chain.repay(me, loan.id, usd(100)));
  loan = (await wallet()).loans.find((l) => l.id === loan.id);
  await step('repay the rest', chain.repay(me, loan.id, repayAllAmount(loan)));
  assert.equal((await wallet()).stocks[tesla], before, 'all shares are back');
  const { platform, treasury } = (await market()).all;
  assert.ok(platform > 0n, 'the platform earned its share');
  await step(`send the platform share of ${show(platform)} to ${treasury.slice(0, 4)}…${treasury.slice(-4)}`, chain.claimPlatformFees(me));
  assert.equal((await market()).all.platform, 0n);
  await step('buy TSLA for 100', chain.buy(me, tesla, usd(100), ((await chain.quoteBuy(tesla, usd(100))) * 99n) / 100n));
  await step('sell 0.2 TSLA', chain.sell(me, tesla, usd(0.2), ((await chain.quoteSell(tesla, usd(0.2))) * 99n) / 100n));
  await step('borrow 250 against 2 shares, left open over the closure', chain.borrow(me, tesla, usd(2), usd(250), 0));
} else {
  const shares = usd(1);
  const most = maxBorrow(stock, shares, term, all, stock.risk.closed_ltv);
  await assert.rejects(chain.borrow(me, tesla, shares, most + usd(5), 0), (e) => /more than these shares/.test(explain(e, 'borrow')));
  note('refused: borrowing above the lower closed-market limit', { contractError: 9 });
  await step(`borrow ${show(most - usd(1))} against 1 share`, chain.borrow(me, tesla, shares, most - usd(1), 0));
  const loan = (await wallet()).loans.at(-1);
  const keeper = await connect(contracts.loanBook, key('stockloan-keeper'));
  const tries = {
    'margin call': ['margin_call', { loan_id: loan.id }],
    liquidation: ['liquidate', { liquidator: key('stockloan-keeper').publicKey(), loan_id: loan.id, max_usd: usd(50), min_shares: 0n }],
  };
  for (const [name, [method, args]] of Object.entries(tries)) {
    await assert.rejects(read(keeper, method, args), (e) => {
      note(`refused: ${name} while the market is closed`, { contractError: errorCode(e) });
      return errorCode(e) === 8;
    });
  }
  await step('repay in full while the market is closed', chain.repay(me, loan.id, repayAllAmount(loan)));
  assert.ok(!(await wallet()).loans.some((l) => l.id === loan.id));
}

mkdirSync('docs/evidence', { recursive: true });
writeFileSync(
  `docs/evidence/live-${part}.json`,
  `${JSON.stringify({ network: 'testnet', prices: 'Yahoo Finance quotes, one publisher', loanBook: contracts.loanBook, borrower: me.address, log }, null, 2)}\n`,
);
console.log('PASS');
