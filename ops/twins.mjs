// One experiment about the closing bell, on the separate copy with SIMULATED prices.
//
// Two people open the same loan. The price falls far below both hard limits. One loan is liquidated
// while the market is open; for the other, the market closes first. That one is left as it is, so
// that anyone can ask the contract about it: /app/try does. Writes deployments/twins.json.
// Takes about five minutes.

import assert from 'node:assert/strict';
import { Keypair } from '@stellar/stellar-sdk';
import { connect, errorCode, key, load, now, read, send, show, sleep, store, usd } from './lib.mjs';

const { contracts, stocks } = load('stress');
const asset = stocks[0].token;
const publisher = await connect(contracts.priceGuard, key('stockloan-stress-publisher'));
const keeperKey = key('stockloan-stress-keeper');
const keeper = await connect(contracts.loanBook, keeperKey);
const say = (text, hash = '') => console.log(new Date(now() * 1000).toISOString().slice(11, 19), text, hash);

async function price(value) {
  const { hash, result } = await send(publisher, 'publish', { asset, price: usd(value), time: BigInt(now() - 8) });
  assert.ok(result, `price ${value} was held`);
  say(`price ${value}`, hash);
}

/** A throwaway account with test shares. Its key is never saved. */
async function person() {
  const pair = Keypair.random();
  assert.ok((await fetch(`https://friendbot.stellar.org?addr=${pair.publicKey()}`)).ok, 'friendbot failed');
  await send(await connect(asset, pair), 'faucet', { to: pair.publicKey() });
  return { address: pair.publicKey(), book: await connect(contracts.loanBook, pair) };
}

const calendar = await read(publisher, 'calendar');
assert.ok(!calendar.some((s) => Number(s.close) > now()), 'a simulated session is still running');
const close = now() + 270;
const session = await send(publisher, 'add_session', { open: BigInt(now() - 5), close: BigInt(close) });
say('market opened', session.hash);

const twins = Promise.all([person(), person()]);
await send(await connect(contracts.testDollar, keeperKey), 'faucet', { to: keeperKey.publicKey() }).catch(
  (e) => assert.ok(errorCode(e), String(e)), // cooldown from an earlier run
);
let at = Number((await read(publisher, 'feed', { asset })).price) / 1e7;
while (at !== 100) await price((at = at < 100 ? Math.min(100, Math.floor(at * 109) / 100) : Math.max(100, Math.ceil(at * 91) / 100)));

const loans = await Promise.all(
  (await twins).map(async (who) => {
    const args = { borrower: who.address, asset, collateral: usd(60), usd: usd(2_980), term_index: 0 };
    const { hash, result } = await send(who.book, 'borrow', args);
    say(`loan ${result}: 2980 against 60 shares`, hash);
    return { id: Number(result), opened: hash };
  }),
);
for (const p of [91, 83, 75.5, 69, 63, 58]) await price(p);

const [sold, kept] = loans;
const ltv = async ({ id }) => (await read(keeper, 'health', { loan_id: BigInt(id) })).ltv;
const same = [await ltv(sold), await ltv(kept)];
assert.ok(Math.abs(same[0] - same[1]) <= 1 && same[1] > 8_000, `not twins: ${same}`);
const attempt = ({ id }) => ({
  liquidator: keeperKey.publicKey(), loan_id: BigInt(id), max_usd: usd(5_000), min_shares: 0n,
});
const paid = await send(keeper, 'liquidate', attempt(sold));
say(`loan ${sold.id} liquidated: ${show(paid.result[0])} for ${show(paid.result[1])} shares`, paid.hash);
// The other one could have been liquidated at this moment too.
await read(keeper, 'liquidate', attempt(kept));
assert.ok(now() < close, 'the market closed before the experiment was done');

await sleep(close - now() + 15);
const refusal = await read(keeper, 'liquidate', attempt(kept)).then(() => undefined, errorCode);
assert.equal(refusal, 8, `expected "market closed", got ${refusal}`);
say(`loan ${kept.id}: refused with error 8, the market is closed`);

store('twins', {
  network: 'testnet',
  prices: 'SIMULATED',
  loanBook: contracts.loanBook,
  closed: new Date(close * 1000).toISOString(),
  ltv: same[1],
  liquidated: { ...sold, hash: paid.hash, paid: show(paid.result[0]), shares: show(paid.result[1]) },
  refused: kept,
});
console.log('PASS');
