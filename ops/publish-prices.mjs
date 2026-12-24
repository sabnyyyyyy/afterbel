// Publishes stock prices to the live testnet deployment and keeps its market calendar filled.
// Run once: `node ops/publish-prices.mjs`. Keep running: `... --watch` (every five minutes).
//
// Source: Yahoo Finance chart data. It is unofficial and has a single publisher, which is
// acceptable for a testnet demo and not for real money.

import { upcoming } from './calendar.mjs';
import { connect, key, load, now, read, send, sleep, usd } from './lib.mjs';

const EVERY = 300;
const SESSIONS_AHEAD = 10;
const LEDGER_LAG = 12;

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

async function publishAll(guard, stocks) {
  for (const { ticker, token } of stocks) {
    try {
      const quote = await latest(ticker);
      const feed = await read(guard, 'feed', { asset: token });
      if (quote.time <= Number(feed.time) || quote.time <= Number(feed.pending_time)) continue;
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
      console.error(ticker, String(error.message).split('\n')[0]); // the other stocks still go out
    }
  }
}

const { contracts, stocks } = load('live');
const guard = await connect(contracts.priceGuard, key('stockloan-publisher'));
const watch = process.argv.includes('--watch');
do {
  try {
    await fillCalendar(guard);
  } catch (error) {
    console.error('calendar', String(error.message).split('\n')[0]);
  }
  await publishAll(guard, stocks);
  if (watch) await sleep(EVERY - (now() % EVERY));
} while (watch);
