// Deploy one environment to testnet: `node ops/deploy.mjs live` or `... stress`.
//
// live    real delayed stock prices, 7 and 30 day loans, 24 h cure period
// stress  SIMULATED prices and minutes instead of days, to exercise calls and liquidation
//
// `--replace` deploys everything again. `--replace-book` deploys only a new loan contract and
// keeps prices, tokens and the desk. Loans in the old contract stay there. Add `--replace-desk`
// for a new trading desk as well.

import { cli, connect, deployed, ensureKey, key, load, send, store, usd } from './lib.mjs';

const kind = process.argv[2];
if (!['live', 'stress'].includes(kind)) throw new Error('Usage: deploy.mjs live|stress');
const bookOnly = process.argv.includes('--replace-book');
const newDesk = !bookOnly || process.argv.includes('--replace-desk');
const old = deployed(kind) ? load(kind) : undefined;
if (bookOnly ? !old : old && !process.argv.includes('--replace')) {
  throw new Error(`deployments/${kind}.json ${old ? 'exists. Pass --replace or --replace-book' : 'does not exist'}.`);
}

const live = kind === 'live';
const DAY = 86_400;
const stocks = live
  ? [
      { ticker: 'TSLA', name: 'Tesla', faucet: 5, inventory: 20_000, risk: [4000, 2800, 5000, 5500, 7000] },
      { ticker: 'AAPL', name: 'Apple', faucet: 5, inventory: 20_000, risk: [5000, 3500, 6000, 6500, 8000] },
      { ticker: 'SPY', name: 'S&P 500 ETF', faucet: 3, inventory: 10_000, risk: [6000, 4500, 6800, 7300, 8500] },
    ]
  : [{ ticker: 'SIM', name: 'Simulated Stock', faucet: 100, inventory: 100_000, risk: [5000, 3500, 6000, 6500, 8000] }];

// Separate keys, so the two environments can be deployed and used at the same time.
const prefix = live ? 'stockloan' : 'stockloan-stress';
const names = ['admin', 'publisher', 'keeper', 'lender'].map((r) => `${prefix}-${r}`);
const [admin, publisher, , lender] = names.map(ensureKey);
const adminKey = key(names[0]);
const wasm = (name) => `target-wasm/wasm32v1-none/release/${name}.wasm`;

function deploy(contractName, args) {
  const id = cli([
    'contract', 'deploy', '--wasm', wasm(contractName), '--source', names[0],
    '--network', 'testnet', '--', ...args,
  ]).split('\n').pop();
  console.log(contractName.padEnd(12), id);
  return id;
}
const token = (name, symbol, faucet) =>
  deploy('test_asset', ['--admin', admin, '--name', name, '--symbol', symbol, '--faucet_amount', String(usd(faucet))]);

const guard = bookOnly ? old.contracts.priceGuard : deploy('price_guard', ['--admin', admin, '--publisher', publisher]);
const dollar = bookOnly ? old.contracts.testDollar : token('Test Dollar', 'tUSD', 5_000);
for (const s of stocks) {
  s.token = bookOnly
    ? old.stocks.find((o) => o.ticker === s.ticker).token
    : token(`Test ${s.name}`, `t${s.ticker}`, s.faucet);
}
const desk = !newDesk ? old.contracts.stockDesk : deploy('stock_desk', [
  '--admin', admin,
  '--config', JSON.stringify({
    guard, usd: dollar, open_spread_bps: 30, closed_spread_bps: 150, closed_cap: String(usd(80_000)),
  }),
]);
const book = deploy('loan_book', [
  '--admin', admin,
  '--treasury', admin, // change with set_treasury
  '--config', JSON.stringify({
    guard, desk, usd: dollar,
    terms: live
      ? [{ seconds: 7 * DAY, fee_bps: 25 }, { seconds: 30 * DAY, fee_bps: 100 }]
      : [{ seconds: 3_600, fee_bps: 25 }, { seconds: 100, fee_bps: 100 }],
    cure_seconds: live ? DAY : 45,
    cure_open_seconds: live ? 7_200 : 45,
    min_loan: String(usd(10)),
    min_fee_seconds: live ? DAY : 10,
    reserve_bps: 1_000,
    platform_bps: 1_000,
    max_utilization_bps: 9_000,
    fee_vesting_seconds: live ? 7 * DAY : 60,
  }),
]);

const guardClient = await connect(guard, adminKey);
const bookClient = await connect(book, adminKey);
for (const s of stocks) {
  const [open_ltv, closed_ltv, cure_ltv, call_ltv, hard_ltv] = s.risk;
  if (!bookOnly) {
    await send(guardClient, 'set_feed', { asset: s.token, max_age: 1_200n, max_jump_bps: 1_000 });
  }
  if (newDesk) await send(await connect(s.token, adminKey), 'mint', { to: desk, amount: usd(s.inventory) });
  await send(bookClient, 'set_market', {
    asset: s.token,
    risk: { open_ltv, closed_ltv, cure_ltv, call_ltv, hard_ltv, bonus_bps: 500 },
    debt_cap: usd(400_000),
  });
}
const dollarClient = await connect(dollar, adminKey);
await send(dollarClient, 'mint', { to: lender, amount: usd(1_000_000) });
if (newDesk) await send(dollarClient, 'mint', { to: desk, amount: usd(2_000_000) });
if (!bookOnly) {
  await send(dollarClient, 'mint', { to: cli(['keys', 'address', names[2]]), amount: usd(250_000) }); // for liquidations
}
await send(await connect(book, key(names[3])), 'deposit', { lender, usd: usd(1_000_000) });

store(kind, {
  network: 'testnet',
  prices: live ? 'delayed quotes, one publisher' : 'SIMULATED',
  deployed: new Date().toISOString(),
  contracts: { priceGuard: guard, stockDesk: desk, loanBook: book, testDollar: dollar },
  stocks: stocks.map(({ ticker, name, token }) => ({ ticker, name, token })),
  ...(bookOnly && { retiredLoanBooks: [...(old.retiredLoanBooks ?? []), old.contracts.loanBook] }),
  ...(bookOnly && old.xlm && { xlm: old.xlm }),
});
console.log(`Saved deployments/${kind}.json`);
