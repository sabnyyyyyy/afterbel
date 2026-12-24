// Runs margin calls, cures and liquidations on testnet against SIMULATED prices, on the
// separate `stress` deployment. Writes every transaction hash to docs/evidence/stress-run.json.
// Takes about five minutes: cure periods and price confirmation run on the ledger's clock.

import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Keypair } from '@stellar/stellar-sdk';
import { connect, errorCode, key, load, now, read, send, show, sleep, usd } from './lib.mjs';
import { sweep } from './keeper.mjs';

const { contracts, stocks } = load('stress');
const asset = stocks[0].token;
const log = [];
const note = (step, detail) => {
  log.push({ step, ...detail });
  console.log(step.padEnd(44), Object.values(detail).join('  '));
};

const publisher = await connect(contracts.priceGuard, key('stockloan-stress-publisher'));
const keeperKey = key('stockloan-stress-keeper');
const keeper = await connect(contracts.loanBook, keeperKey);
const viewer = await connect(contracts.loanBook);

async function price(value) {
  const { hash, result } = await send(publisher, 'publish', {
    asset,
    price: usd(value),
    time: BigInt(now() - 8),
  });
  note(`price ${value} ${result ? 'accepted' : 'HELD, waiting for confirmation'}`, { hash });
  return result;
}

async function mustFail(step, code, call) {
  const error = await call().then(() => undefined, (e) => e);
  assert.equal(errorCode(error), code, `${step}: ${error?.message ?? 'succeeded'}`);
  note(`refused: ${step}`, { contractError: code });
}

/** A throwaway funded account with test shares and test dollars. Its key is never saved. */
async function person() {
  const pair = Keypair.random();
  const response = await fetch(`https://friendbot.stellar.org?addr=${pair.publicKey()}`);
  assert.ok(response.ok, 'friendbot failed');
  const to = pair.publicKey();
  for (const id of [asset, contracts.testDollar]) await send(await connect(id, pair), 'faucet', { to });
  return { address: to, book: await connect(contracts.loanBook, pair), stock: await connect(asset, pair) };
}

async function borrow(who, shares, amount, term_index) {
  const args = { borrower: who.address, asset, collateral: usd(shares), usd: usd(amount), term_index };
  const { hash, result } = await send(who.book, 'borrow', args);
  note(`loan ${result}: ${amount} against ${shares} shares`, { hash });
  return result;
}
/** One keeper pass. A loan the keeper could not handle fails the run. */
async function keep() {
  for (const act of await sweep(keeper, keeperKey.publicKey())) {
    assert.ok(!act.error, `loan ${act.loan}: ${act.error}`);
    const amount = act.paid ? `: ${act.paid} for ${act.shares} shares` : '';
    note(`${act.action} loan ${act.loan}${amount}`, { hash: act.hash });
  }
}
const health = (loan_id) => read(viewer, 'health', { loan_id });

// Setup.
const calendar = await read(publisher, 'calendar');
if (!calendar.some((s) => Number(s.close) > now() + 600)) {
  const { hash } = await send(publisher, 'add_session', { open: BigInt(now() - 5), close: BigInt(now() + 6 * 3600) });
  note('market opened (simulated session)', { hash });
}
const [people] = await Promise.all([Promise.all([1, 2, 3, 4, 5].map(person)), sleep(15)]);
const [falls, cures, overdue, sells, repays] = people;
await send(await connect(contracts.testDollar, keeperKey), 'faucet', { to: keeperKey.publicKey() }).catch(
  (e) => assert.ok(errorCode(e), String(e)), // cooldown from an earlier run
);
let start = Number((await read(publisher, 'feed', { asset })).price) / 1e7;
if (!start) await price((start = 100));
while (start !== 100) await price((start = Math.min(100, Math.round(start * 1.09 * 100) / 100)));

const [a, b, c, d, e] = await Promise.all([
  borrow(falls, 60, 2_900, 0),
  borrow(cures, 60, 2_900, 0),
  borrow(overdue, 40, 1_000, 1),
  borrow(sells, 60, 2_900, 0),
  borrow(repays, 60, 2_900, 0),
]);

// Normal endings.
const [paid, sold] = await Promise.all([
  send(repays.book, 'repay', { payer: repays.address, loan_id: e, usd: usd(4_000) }),
  send(sells.book, 'sell_to_repay', { loan_id: d, max_shares: usd(31) }),
]);
note(`loan ${e} repaid: ${show(paid.result)}`, { hash: paid.hash });
note(`loan ${d} closed by selling ${show(sold.result)} shares`, { hash: sold.hash });
assert.equal(await read(repays.stock, 'balance', { account: repays.address }), usd(100));

const tryLiquidate = () =>
  read(keeper, 'liquidate', { liquidator: keeperKey.publicKey(), loan_id: a, max_usd: usd(5_000), min_shares: 0n });

// The price falls and the keeper calls two loans.
for (const p of [91, 83, 75, 73]) await price(p);
await mustFail('liquidation before a margin call', 15, tryLiquidate);
await keep();
await mustFail('liquidation during the cure period', 16, tryLiquidate);
const top = await send(cures.book, 'add_collateral', { payer: cures.address, loan_id: b, shares: usd(20) });
assert.equal((await read(viewer, 'loan', { loan_id: b })).call.length, 0);
note(`loan ${b} cured with 20 more shares`, { hash: top.hash });

// Cure period runs out: only part of the loan is liquidated. The overdue loan is closed.
const until = now() + 170;
while (now() < until) {
  await keep();
  const open = await read(viewer, 'loans_of', { borrower: overdue.address });
  const h = await health(a);
  if (open.length === 0 && h.ltv < 5_100) break;
  await sleep(8);
}
const left = await read(viewer, 'loan', { loan_id: a });
assert.ok((await health(a)).ltv <= 5_005 && left.collateral > usd(25));
assert.equal((await read(viewer, 'loans_of', { borrower: overdue.address })).length, 0);
const back = await read(overdue.stock, 'balance', { account: overdue.address });
assert.ok(back > usd(80), 'the overdue borrower got the rest back');
note(`loan ${a} healthy again, kept ${show(left.collateral)} of 60 shares`, {});
note(`overdue loan ${c} closed, borrower holds ${show(back)} of 100 shares`, {});

// The keeper sells what it received, which pays for the next liquidation.
const seized = await read(await connect(asset), 'balance', { account: keeperKey.publicKey() });
const desk = await connect(contracts.stockDesk, keeperKey);
const sale = await send(desk, 'sell', {
  seller: keeperKey.publicKey(), asset, shares: seized, min_usd: 1n,
});
note(`keeper sold ${show(seized)} shares for ${show(sale.result)}`, { hash: sale.hash });

// A gap: the new price is held, then confirmed, and only then used.
assert.equal(await price(44), false);
assert.equal((await health(a)).price_usable, false);
await mustFail('liquidation on an unconfirmed price', 7, tryLiquidate);
await sleep(62);
assert.equal(await price(44.2), true);
await keep();

for (const id of [a, b]) assert.ok((await health(id)).ltv <= 5_005, `loan ${id} is healthy again`);

// Buying shares and withdrawing part of the pool.
const lenderKey = key('stockloan-stress-lender');
const lender = lenderKey.publicKey();
const [buy, out] = await Promise.all([
  send(await connect(contracts.stockDesk, keeperKey), 'buy', {
    buyer: keeperKey.publicKey(), asset, usd: usd(100), min_shares: 1n,
  }),
  send(await connect(contracts.loanBook, lenderKey), 'withdraw', { lender, shares: usd(1_000) }),
]);
note(`bought ${show(buy.result)} shares for 100`, { hash: buy.hash });
note(`lender withdrew ${show(out.result)} for 1000 pool shares`, { hash: out.hash });

// The platform's share of fees goes to the treasury, whoever asks for it.
const treasury = await read(viewer, 'treasury');
const dollarsOf = async (account) => read(await connect(contracts.testDollar), 'balance', { account });
const [due, had] = [(await read(viewer, 'pool')).platform, await dollarsOf(treasury)];
assert.ok(due > 0n, 'the platform earned something');
const claim = await send(repays.book, 'claim_platform_fees');
assert.equal(claim.result, due);
assert.equal(await dollarsOf(treasury), had + due);
note(`platform share claimed: ${show(due)}`, { hash: claim.hash });

// Books: tokens held equal cash, reserve and the platform's share.
const pool = await read(viewer, 'pool');
const held = await read(await connect(contracts.testDollar), 'balance', { account: contracts.loanBook });
assert.equal(held, pool.cash + pool.reserve + pool.platform);
note('pool balance equals cash, reserve and platform share', { usd: show(held) });

mkdirSync('docs/evidence', { recursive: true });
writeFileSync(
  'docs/evidence/stress-run.json',
  `${JSON.stringify({ network: 'testnet', prices: 'SIMULATED', finished: new Date().toISOString(), loanBook: contracts.loanBook, log }, null, 2)}\n`,
);
console.log('PASS');
