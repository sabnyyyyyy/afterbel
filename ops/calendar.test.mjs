import assert from 'node:assert/strict';
import { test } from 'node:test';
import { session, upcoming } from './calendar.mjs';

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
