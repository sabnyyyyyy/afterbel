// Regular NYSE sessions, in UTC seconds.
// Source: https://www.nyse.com/markets/hours-calendars. Extend before April 2027.

const HOLIDAYS = new Set(['2026-12-25', '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26']);
const EARLY_CLOSE = new Set(['2026-12-24']);
export const LAST_DAY = '2027-03-31';

const HOUR = 3600;
const iso = (date) => date.toISOString().slice(0, 10);

/** Offset of New York from UTC in hours at noon UTC on `day`. */
function newYorkOffset(day) {
  const hour = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    hourCycle: 'h23',
  }).format(new Date(`${day}T12:00:00Z`));
  return Number(hour) - 12;
}

export function session(day) {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  if (weekday === 0 || weekday === 6 || HOLIDAYS.has(day)) return undefined;
  const midnight = Date.parse(`${day}T00:00:00Z`) / 1000 - newYorkOffset(day) * HOUR;
  return {
    open: midnight + 9.5 * HOUR,
    close: midnight + (EARLY_CLOSE.has(day) ? 13 : 16) * HOUR,
  };
}

/** The next `count` sessions that have not closed at `time`. */
export function upcoming(time, count) {
  const out = [];
  for (let d = new Date((time - 24 * HOUR) * 1000); out.length < count; d = new Date(+d + 864e5)) {
    if (iso(d) > LAST_DAY) break;
    const s = session(iso(d));
    if (s && s.close > time) out.push(s);
  }
  return out;
}

/** A scheduled run waits for an opening bell this close. Early, because GitHub starts late. */
const WAIT_FOR_OPEN = 5.5 * HOUR;
/** Long enough after the bell for the closing price to arrive. */
const AFTER_CLOSE = 600;
/** GitHub ends a job after 6 hours. */
const LONGEST = 5.6 * HOUR;

/** How long a run started at `time` publishes, and whether another must take over before the close. */
export function shift(time) {
  const [next] = upcoming(time, 1);
  if (!next || next.open - time > WAIT_FOR_OPEN) return undefined;
  const limit = time + LONGEST;
  return { stop: Math.min(next.close + AFTER_CLOSE, limit), again: limit < next.close };
}
