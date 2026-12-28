import assert from 'node:assert/strict';
import { test } from 'node:test';
import { session, shift, upcoming } from './calendar.mjs';

const at = (text) => Date.parse(text) / 1000;

test('regular, short, holiday and weekend days', () => {
  assert.deepEqual(session('2026-12-23'), {
    open: at('2026-12-23T14:30:00Z'),
    close: at('2026-12-23T21:00:00Z'),
  });
  assert.equal(session('2026-12-24').close, at('2026-12-24T18:00:00Z'));
  assert.equal(session('2026-12-25'), undefined);
  assert.equal(session('2026-12-26'), undefined);
});

test('daylight saving time moves the session', () => {
  assert.equal(session('2027-03-12').open, at('2027-03-12T14:30:00Z'));
  assert.equal(session('2027-03-15').open, at('2027-03-15T13:30:00Z'));
});

test('upcoming skips closed sessions and holidays', () => {
  const next = upcoming(at('2026-12-24T18:00:00Z'), 5).map((s) => s.open);
  assert.deepEqual(
    next,
    ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-04'].map((d) => session(d).open),
  );
});

test('a run waits for the bell, hands over when it is too short, and stops after the close', () => {
  // Too early, a weekend and a holiday: nothing to do.
  assert.equal(shift(at('2026-12-28T08:59:00Z')), undefined);
  assert.equal(shift(at('2026-12-27T15:00:00Z')), undefined);
  assert.equal(shift(at('2026-12-25T15:00:00Z')), undefined);
  // Started before the bell: it cannot last until the close.
  const early = shift(at('2026-12-28T09:00:00Z'));
  assert.deepEqual(early, { stop: at('2026-12-28T14:36:00Z'), again: true });
  // The one that takes over reaches almost the end, and the third one finishes.
  const second = shift(early.stop);
  assert.equal(second.again, true);
  assert.deepEqual(shift(second.stop), { stop: at('2026-12-28T21:10:00Z'), again: false });
  // Between the bell and the last price, there is no session left to wait for.
  assert.equal(shift(at('2026-12-28T21:00:00Z')), undefined);
});
