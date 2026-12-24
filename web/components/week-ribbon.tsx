import { newYorkMidnight, sessionsBetween } from '@/lib/market-hours';
import { when } from '@/lib/format';

const DAY = 86_400;
export type Mark = { at: number; text: string; tone?: 'call' | 'end' };

/** A strip of days. Trading hours are lit, everything else is dark. */
export function WeekRibbon({ from, days, marks = [] }: { from: number; days: number; marks?: Mark[] }) {
  const start = newYorkMidnight(from);
  const end = start + days * DAY;
  const x = (t: number) => ((t - start) / (end - start)) * 100;
  return (
    <div className="ribbon" role="img" aria-label={marks.map((m) => `${m.text}: ${when(m.at)}`).join('. ')}>
      <div className="ribbon-bar">
        {sessionsBetween(start, end).map((s) => (
          <span key={s.open} style={{ left: `${x(s.open)}%`, width: `${x(s.close) - x(s.open)}%` }} />
        ))}
        {marks.length === 2 && (
          <em style={{ left: `${x(marks[0].at)}%`, width: `${x(marks[1].at) - x(marks[0].at)}%` }} />
        )}
        {marks.map((m) => (
          <b key={m.text} data-tone={m.tone} style={{ left: `${x(m.at)}%` }} />
        ))}
      </div>
      <div className="ribbon-days">
        {Array.from({ length: days }, (_, i) => (
          <span key={i}>
            {new Date((start + i * DAY + DAY / 2) * 1000).toLocaleDateString('en-US', {
              weekday: 'short',
              timeZone: 'America/New_York',
            })}
          </span>
        ))}
      </div>
    </div>
  );
}
