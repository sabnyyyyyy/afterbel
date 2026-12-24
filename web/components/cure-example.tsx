'use client';

import { useState } from 'react';
import { cureEnds } from '@/lib/market-hours';
import { WeekRibbon } from './week-ribbon';

const at = (text: string) => Date.parse(text) / 1000;
const EXAMPLES = [
  { name: 'Wednesday morning', start: at('2026-12-16T16:00:00Z') },
  { name: 'Friday afternoon', start: at('2026-12-18T20:00:00Z') },
  { name: 'Christmas Eve', start: at('2026-12-24T17:00:00Z') },
];
const newYork = (t: number) =>
  new Date(t * 1000).toLocaleString('en-US', {
    weekday: 'long',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/New_York',
  });

export function CureExample() {
  const [pick, setPick] = useState(1);
  const { start } = EXAMPLES[pick];
  const end = cureEnds(start)!;
  return (
    <div className="cure">
      <div className="tabs" role="group" aria-label="When the margin call starts">
        {EXAMPLES.map((e, i) => (
          <button key={e.name} type="button" aria-pressed={i === pick} onClick={() => setPick(i)}>
            {e.name}
          </button>
        ))}
      </div>
      <WeekRibbon
        from={start}
        days={6}
        marks={[
          { at: start, text: 'Margin call', tone: 'call' },
          { at: end, text: 'Time runs out', tone: 'end' },
        ]}
      />
      <p>
        A margin call on {newYork(start)} gives you until <b>{newYork(end)}</b>, New York time. That is{' '}
        <b>{Math.round((end - start) / 3600)} hours</b>.
      </p>
      <p className="key">
        <span>
          <i /> Market open
        </span>
        <span>
          <i data-tone="call" /> Margin call
        </span>
        <span>
          <i data-tone="end" /> Time runs out
        </span>
      </p>
    </div>
  );
}
