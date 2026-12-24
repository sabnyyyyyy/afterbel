// Runs the website's own transaction code (web/lib/chain.ts) on testnet with throwaway keys,
// against the simulated-price deployment. Covers everything except the wallet's own window.
process.env.NEXT_PUBLIC_DEPLOYMENT = 'stress';

import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Keypair, contract } from '@stellar/stellar-sdk';
import { PASSPHRASE, connect, key, load, now, send, show, usd } from './lib.mjs';

const chain = await import('../web/lib/chain.ts');
const { maxBorrow, repayAllAmount } = await import('../web/lib/loan-math.ts');
const { explain } = await import('../web/lib/errors.ts');

const { contracts, stocks } = load('stress');
const asset = stocks[0].token;
const publisher = await connect(contracts.priceGuard, key('stockloan-stress-publisher'));
const priced = async (value) => {
  await send(publisher, 'publish', { asset, price: usd(value), time: BigInt(now() - 8) });
};
const signer = () => {
  const pair = Keypair.random();
  return { address: pair.publicKey(), ...contract.basicNodeSigner(pair, PASSPHRASE) };
};
const log = [];
async function step(name, action) {
  const { hash } = await action;
  log.push({ step: name, hash });
  console.log(name.padEnd(32), hash);
}

await priced(44.2);
const [borrower, lender] = [signer(), signer()];
await Promise.all([borrower, lender].map((s) => chain.fundAccount(s.address)));
await Promise.all([
  (async () => {
    await step('get test shares', chain.faucet(borrower, asset));
    await step('get test dollars', chain.faucet(borrower, contracts.testDollar));
    await assert.rejects(chain.faucet(borrower, asset), (e) => /already received/.test(explain(e, 'faucet')));
  })(),
  step('lender gets test dollars', chain.faucet(lender, contracts.testDollar)),
]);

const market = await chain.readMarket();
const [stock] = market.stocks;
const term = market.terms[0];
const shares = usd(50);
const most = maxBorrow(stock, shares, term, market, stock.risk.open_ltv);
await assert.rejects(
  chain.borrow(borrower, asset, shares, most + usd(1), 0),
  (e) => /more than this can back/.test(explain(e, 'borrow')),
);
await Promise.all([
  step(`borrow the maximum, ${show(most)}`, chain.borrow(borrower, asset, shares, most, 0)),
  step('deposit 1000', chain.deposit(lender, usd(1_000))),
]);

let account = await chain.readAccount(borrower.address);
const [{ id }] = account.loans;
await step('add 10 shares', chain.addShares(borrower, { id, asset }, usd(10)));
await step('take 5 shares out', chain.takeShares(borrower, { id, asset }, usd(5)));
await step('repay 200', chain.repay(borrower, { id, asset }, usd(200)));
account = await chain.readAccount(borrower.address);
const [loan] = account.loans;
await step('repay the rest', chain.repay(borrower, { id, asset }, repayAllAmount(loan)));
account = await chain.readAccount(borrower.address);
assert.equal(account.loans.length, 0);
assert.equal(account.stocks[asset], usd(100), 'all shares are back');

await step('borrow again', chain.borrow(borrower, asset, shares, usd(500), 0));
const [second] = (await chain.readAccount(borrower.address)).loans;
const quote = await chain.quoteSell(asset, second.collateral);
const needed = (second.collateral * second.health.debt) / quote;
await step('sell shares to close', chain.sellToRepay(borrower, second, (needed * 101n) / 100n));
account = await chain.readAccount(borrower.address);
assert.equal(account.loans.length, 0);

const get = await chain.quoteBuy(asset, usd(100));
await step('buy shares for 100', chain.buy(borrower, asset, usd(100), get));
await step('sell 1 share', chain.sell(borrower, asset, usd(1), await chain.quoteSell(asset, usd(1))));
const { poolShares } = await chain.readAccount(lender.address);
await step('withdraw everything', chain.withdraw(lender, poolShares));
const done = await chain.readAccount(lender.address);
assert.equal(done.poolShares, 0n);
assert.ok(done.usd >= usd(5_000) - 1n, 'the lender got the deposit back');

mkdirSync('docs/evidence', { recursive: true });
writeFileSync(
  'docs/evidence/web-flow.json',
  `${JSON.stringify({ network: 'testnet', prices: 'SIMULATED', finished: new Date().toISOString(), log }, null, 2)}\n`,
);
console.log('PASS');
