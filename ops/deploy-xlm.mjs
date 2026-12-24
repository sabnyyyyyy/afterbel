// Adds the XLM loan pool to the live testnet copy: `node ops/deploy-xlm.mjs`.
//
// A second, separate pool: the same loan and desk contracts as for stocks, with prices from
// Reflector. Loans, money and losses never mix with the stock pool. Pass --replace for a new copy.

import { Asset } from '@stellar/stellar-sdk';
import { PASSPHRASE, cli, connect, ensureKey, key, load, read, send, show, store, usd } from './lib.mjs';

/** Official testnet address: https://developers.stellar.org/docs/data/oracles/oracle-providers */
const REFLECTOR = 'CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63';
const DAY = 86_400;

const live = load('live');
if (live.xlm && !process.argv.includes('--replace')) {
  throw new Error('deployments/live.json already has an XLM pool. Pass --replace to deploy a new one.');
}
const { testDollar } = live.contracts;
const xlm = Asset.native().contractId(PASSPHRASE);
const [admin, lender] = ['stockloan-admin', 'stockloan-lender'].map(ensureKey);

function deploy(name, args) {
  const wasm = `target-wasm/wasm32v1-none/release/${name}.wasm`;
  const id = cli([
    'contract', 'deploy', '--wasm', wasm, '--source', 'stockloan-admin', '--network', 'testnet', '--', ...args,
  ]).split('\n').pop();
  console.log(name.padEnd(16), id);
  return id;
}

const guard = deploy('reflector_guard', [
  '--config', JSON.stringify({ reflector: REFLECTOR, asset: xlm, symbol: 'XLM', max_age: 900, max_jump_bps: 1_000 }),
]);
const { price, usable } = await read(await connect(guard), 'quote', { asset: xlm });
console.log(`XLM ${Number(price) / 1e7} from Reflector, usable: ${usable}`);

// Buys XLM so that a borrower can sell just enough to close a loan. It holds none for sale.
const desk = deploy('stock_desk', [
  '--admin', admin,
  '--config', JSON.stringify({ guard, usd: testDollar, open_spread_bps: 30, closed_spread_bps: 30, closed_cap: '0' }),
]);
const book = deploy('loan_book', [
  '--admin', admin,
  '--treasury', admin,
  '--config', JSON.stringify({
    guard, desk, usd: testDollar,
    terms: [{ seconds: 7 * DAY, fee_bps: 25 }, { seconds: 30 * DAY, fee_bps: 100 }],
    cure_seconds: DAY,
    cure_open_seconds: 7_200, // the market never closes, so this ends before the clock does
    min_loan: String(usd(10)),
    min_fee_seconds: DAY,
    reserve_bps: 1_000,
    platform_bps: 1_000,
    max_utilization_bps: 9_000,
    fee_vesting_seconds: 7 * DAY,
  }),
]);

const adminKey = key('stockloan-admin');
await send(await connect(book, adminKey), 'set_market', {
  asset: xlm,
  // Tighter than for stocks: XLM moves more, and at any hour.
  risk: { open_ltv: 3_500, closed_ltv: 3_500, cure_ltv: 4_500, call_ltv: 5_000, hard_ltv: 6_500, bonus_bps: 500 },
  debt_cap: usd(80_000),
});
const dollar = await connect(testDollar, adminKey);
await send(dollar, 'mint', { to: desk, amount: usd(100_000) });
await send(dollar, 'mint', { to: lender, amount: usd(100_000) });
await send(await connect(book, key('stockloan-lender')), 'deposit', { lender, usd: usd(100_000) });

store('live', {
  ...live,
  xlm: {
    prices: 'Reflector',
    deployed: new Date().toISOString(),
    reflector: REFLECTOR,
    token: xlm,
    contracts: { priceGuard: guard, stockDesk: desk, loanBook: book },
    ...(live.xlm && { retiredLoanBooks: [...(live.xlm.retiredLoanBooks ?? []), live.xlm.contracts.loanBook] }),
  },
});
console.log(`Pool holds ${show((await read(await connect(book), 'pool')).cash)} test dollars. Saved deployments/live.json`);
