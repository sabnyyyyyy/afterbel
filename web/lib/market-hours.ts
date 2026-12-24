import { session } from '../../ops/calendar.mjs';

const DAY = 86_400;
export type Session = { open: number; close: number };

/** Sessions that overlap the period. */
export function sessionsBetween(from: number, to: number): Session[] {
  const out: Session[] = [];
  for (let t = from - DAY; t <= to + DAY; t += DAY) {
    const s = session(new Date(t * 1000).toISOString().slice(0, 10));
    if (s && s.close > from && s.open < to) out.push(s);
  }
  return out;
}

export function marketStatus(now: number): { open: boolean; changesAt?: number } {
  const next = sessionsBetween(now, now + 10 * DAY)[0];
  if (!next) return { open: false };
  return next.open <= now ? { open: true, changesAt: next.close } : { open: false, changesAt: next.open };
}

/**
 * When a margin call started at `start` can first lead to a liquidation: after 24 hours on
 * the clock and 2 hours of trading, and only while the market is open.
 */
export function cureEnds(start: number, clock = DAY, trading = 7_200): number | undefined {
  let left = trading;
  for (const s of sessionsBetween(start, start + 14 * DAY)) {
    const from = Math.max(s.open, start);
    const enough = from + left; // second at which the trading hours are used up
    const earliest = Math.max(enough, start + clock);
    if (enough <= s.close && earliest < s.close) return Math.max(earliest, s.open);
    left = Math.max(0, left - (s.close - from));
  }
  return undefined;
}

/** Midnight in New York on the day that contains `time`. */
export function newYorkMidnight(time: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(new Date(time * 1000));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return time - get('hour') * 3600 - get('minute') * 60 - get('second');
}
