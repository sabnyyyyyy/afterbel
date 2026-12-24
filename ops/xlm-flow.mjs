// Runs the website's own transaction code against the XLM pool, with Reflector's live price.
// Works at any hour. Uses a throwaway account and writes docs/evidence/xlm-flow.json,
// or xlm-flow-closed.json when the stock market is closed.

import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Keypair, contract } from '@stellar/stellar-sdk';
import { PASSPHRASE, connect, errorCode, key, load, now, read, send, show, usd } from './lib.mjs';

const chain = await import('../web/lib/chain.ts');
const { maxBorrow, repayAllAmount } = await import('../web/lib/loan-math.ts');
const { explain } = await import('../web/lib/errors.ts');

const { contracts, xlm } = load('live');
const pair = Keypair.random();
const me = { address: pair.publicKey(), ...contract.basicNodeSigner(pair, PASSPHRASE) };
const log = [];
const note = (step, extra = {}) => {
  log.push({ step, ...extra });
  console.log(step, extra.hash ?? '');
};
const step = async (name, action) => note(name, { hash: (await action).hash });
const wallet = () => chain.readAccount(me.address);

await chain.fundAccount(me.address);
const [market] = await Promise.all([chain.readMarket(), chain.faucet(me, contracts.testDollar)]);
const pool = market.xlm;
const [stock] = pool.stocks;
const seen = new Date(Number(stock.quote.time) * 1000).toISOString();
note(`XLM at ${Number(stock.quote.price) / 1e7} dollars from Reflector, ${seen}`);
note(`US stock market ${market.stocks[0].quote.market_open ? 'open' : 'closed'}, XLM market open`);
assert.ok(stock.quote.market_open && stock.quote.usable);

const start = (await wallet()).stocks[xlm.token];
const most = maxBorrow(stock, usd(2_000), pool.terms[0], pool, stock.risk.open_ltv);
await assert.rejects(chain.borrow(me, xlm.token, usd(2_000), most + usd(1), 0), (e) =>
  /more than this can back/.test(explain(e, 'borrow')),
);
note('refused: borrowing above the limit', { contractError: 9 });
await step(`borrow ${show(most - usd(1))} against 2000 XLM`, chain.borrow(me, xlm.token, usd(2_000), most - usd(1), 0));
let [loan] = (await wallet()).loans;
assert.equal(loan.asset, xlm.token);

const keeper = await connect(xlm.contracts.loanBook, key('stockloan-keeper'));
await assert.rejects(read(keeper, 'margin_call', { loan_id: loan.id }), (e) => errorCode(e) === 15);
note('refused: margin call on a healthy loan', { contractError: 15 });

await step('add 500 XLM', chain.addShares(me, loan, usd(500)));
await step('take 200 XLM out', chain.takeShares(me, loan, usd(200)));
await step('repay 20', chain.repay(me, loan, usd(20)));
[loan] = (await wallet()).loans;
assert.equal(loan.collateral, usd(2_300));
await step('repay the rest', chain.repay(me, loan, repayAllAmount(loan)));
const after = await wallet();
assert.equal(after.loans.length, 0);
const fees = start - after.stocks[xlm.token];
assert.ok(fees > 0n && fees < usd(5), 'all XLM came back, less network fees');
note(`all 2300 XLM back; network fees so far ${show(fees)} XLM`);

await step('borrow 50 against 2000 XLM', chain.borrow(me, xlm.token, usd(2_000), usd(50), 1));
[loan] = (await wallet()).loans;
const worth = await chain.quoteSell(xlm.token, loan.collateral);
const enough = (((loan.collateral * loan.health.debt) / worth) * 101n) / 100n;
await step('sell just enough XLM to close', chain.sellToRepay(me, loan, enough));
assert.equal((await wallet()).loans.length, 0);

const book = await connect(xlm.contracts.loanBook, pair);
const { platform } = await read(book, 'pool');
const claim = await send(book, 'claim_platform_fees');
assert.equal(claim.result, platform);
note(`platform share claimed: ${show(platform)}`, { hash: claim.hash });
const money = await read(book, 'pool');
const held = await read(await connect(contracts.testDollar), 'balance', { account: xlm.contracts.loanBook });
assert.equal(held, money.cash + money.reserve + money.platform);
note(`pool balance equals cash, reserve and platform share: ${show(held)}`);

const evidence = {
  network: 'testnet',
  prices: 'Reflector',
  finished: new Date(now() * 1000).toISOString(),
  loanBook: xlm.contracts.loanBook,
  borrower: me.address,
  log,
};
mkdirSync('docs/evidence', { recursive: true });
const name = market.stocks[0].quote.market_open ? 'xlm-flow' : 'xlm-flow-closed';
writeFileSync(`docs/evidence/${name}.json`, `${JSON.stringify(evidence, null, 2)}\n`);
console.log('PASS');
