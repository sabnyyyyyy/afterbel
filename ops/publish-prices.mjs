// Publishes stock prices to the live testnet deployment and keeps its market calendar filled.
//
//   node ops/publish-prices.mjs             once
//   node ops/publish-prices.mjs --watch     every five minutes, until stopped
//   node ops/publish-prices.mjs --session   every five minutes until the market closes, then stops.
//                                           Used by .github/workflows/prices.yml
//   --backup                                only steps in when nobody published for 8 minutes
//
// Source: Yahoo Finance chart data. It is unofficial and has a single publisher, which is
// acceptable for a testnet demo and not for real money.

import { upcoming } from './calendar.mjs';
import { connect, key, load, now, read, send, sleep, usd } from './lib.mjs';

const EVERY = 300;
const SESSIONS_AHEAD = 10;
const LEDGER_LAG = 12;
const BACKUP_AFTER = 480;
/** `--session` waits for an opening bell this close, and gives up when it is further away. */
const WAIT_FOR_OPEN = 2.5 * 3600;
/** Long enough after the bell for the closing price to arrive. */
const AFTER_CLOSE = 600;
/** GitHub ends a job after 6 hours. Stopping earlier lets the next one take over cleanly. */
const LONGEST = 5.6 * 3600;
const MAX_FAILED_ROUNDS = 3;

const flag = (name) => process.argv.includes(name);

async function latest(ticker) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1m&range=1d`;
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`${ticker}: source answered ${response.status}`);
  const meta = (await response.json()).chart.result[0].meta;
  if (meta.symbol !== ticker || meta.currency !== 'USD' || !(meta.regularMarketPrice > 0)) {
    throw new Error(`${ticker}: unexpected answer from the source`);
  }
  return { price: meta.regularMarketPrice, time: meta.regularMarketTime };
}

async function fillCalendar(guard) {
  const known = await read(guard, 'calendar');
  const last = known.length ? Number(known.at(-1).close) : 0;
  for (const s of upcoming(now(), SESSIONS_AHEAD).filter((x) => x.open >= last)) {
    const { hash } = await send(guard, 'add_session', { open: BigInt(s.open), close: BigInt(s.close) });
    console.log('session', new Date(s.open * 1000).toISOString(), hash);
  }
}

/** One pass over all stocks. Returns how many failed. */
async function publishAll(guard, stocks) {
  let failed = 0;
  for (const { ticker, token } of stocks) {
    try {
      const quote = await latest(ticker);
      const feed = await read(guard, 'feed', { asset: token });
      if (quote.time <= Number(feed.time) || quote.time <= Number(feed.pending_time)) continue;
      if (flag('--backup') && now() - Number(feed.time) < BACKUP_AFTER) continue;
      // The ledger's clock runs a few seconds behind, and the contract refuses prices from its future.
      await sleep(Math.max(0, quote.time + LEDGER_LAG - now()));
      const { hash, result } = await send(guard, 'publish', {
        asset: token,
        price: usd(quote.price),
        time: BigInt(quote.time),
      });
      const at = new Date(quote.time * 1000).toISOString();
      console.log(ticker, quote.price, at, result ? 'accepted' : 'HELD', hash);
    } catch (error) {
      failed += 1;
      console.error(ticker, String(error.message).split('\n')[0]); // the other stocks still go out
    }
  }
  return failed;
}

/** When to stop: never with `--watch`, soon after the closing bell with `--session`, else at once. */
function stopTime() {
  if (flag('--watch')) return Infinity;
  if (!flag('--session')) return 0;
  const [next] = upcoming(now(), 1);
  if (!next || next.open - now() > WAIT_FOR_OPEN) {
    console.log('No session is running or about to start.');
    return 0;
  }
  const stop = Math.min(next.close + AFTER_CLOSE, now() + LONGEST);
  console.log('Running until', new Date(stop * 1000).toISOString());
  return stop;
}

const { contracts, stocks } = load('live');
const guard = await connect(contracts.priceGuard, key('stockloan-publisher'));
const stop = stopTime();
let failedRounds = 0;
for (;;) {
  try {
    await fillCalendar(guard);
  } catch (error) {
    console.error('calendar', String(error.message).split('\n')[0]);
  }
  failedRounds = (await publishAll(guard, stocks)) === stocks.length ? failedRounds + 1 : 0;
  if (!flag('--watch') && failedRounds === (stop ? MAX_FAILED_ROUNDS : 1)) {
    console.error('No price could be published. Stopping, so that the failure is visible.');
    process.exit(1);
  }
  const pause = EVERY - (now() % EVERY);
  if (now() + pause > stop) break;
  await sleep(pause);
}
