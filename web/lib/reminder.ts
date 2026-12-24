import type { Loan } from './chain.ts';
import { cureEnds } from './market-hours.ts';
import { goods, isXlm, loanName } from './words.ts';

export type Reminder = { kind: 'due' | 'call'; at: number; title: string; details: string };

/**
 * The next deadline of a loan: the end of its margin call if there is one, otherwise its due
 * date. Undefined when there is no future deadline left to write down.
 */
export function reminderFor(loan: Loan, site: string, now: number): Reminder | undefined {
  const { health, call } = loan;
  const link = `${site}/app/loans`;
  if (health.liquidatable > 0n) return undefined;
  if (call.length) {
    const [clock, trading] = [Number(health.cure_seconds_left), Number(health.cure_open_seconds_left)];
    const at = isXlm(loan.asset) ? now + Math.max(clock, trading) : cureEnds(now, clock, trading);
    if (!at) return undefined;
    return {
      kind: 'call',
      at,
      title: `Afterbell: margin call ends, ${loanName(loan)}`,
      details: `Repay or add ${goods(loan.asset)} before the end of this event. After that, some of your ${goods(loan.asset)} can be sold. If you already fixed the loan, ignore this.\n${link}`,
    };
  }
  const at = Number(loan.due);
  if (at <= now) return undefined;
  return {
    kind: 'due',
    at,
    title: `Afterbell: repay ${loanName(loan)} in full`,
    details: `The loan is due at the end of this event. A margin call can come earlier if the price falls. If you already repaid, ignore this.\n${link}`,
  };
}

const HOUR = 3_600;
const stamp = (time: number) => new Date(time * 1000).toISOString().replace(/[-:]|\.\d+/g, '');
const escape = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');

/** Calendar lines may hold 75 bytes; longer ones continue after a line break and a space. */
const fold = (line: string) => line.match(/^.{1,74}|.{1,73}/g)!.join('\r\n ');

/** An iCalendar file. The last hour before the deadline is the event; alarms ring 24 and 3 hours before it. */
export function calendarFile(r: Reminder, loan: Loan, now: number): string {
  const alarm = (hours: number) => [
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escape(r.title)}`,
    `TRIGGER;RELATED=END:-PT${hours}H`,
    'END:VALARM',
  ];
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Afterbell//Loan reminders//EN',
    'BEGIN:VEVENT',
    `UID:${goods(loan.asset)}-loan-${loan.id}-${loan.opened}-${r.kind}@afterbell.web.id`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(r.at - HOUR)}`,
    `DTEND:${stamp(r.at)}`,
    `SUMMARY:${escape(r.title)}`,
    `DESCRIPTION:${escape(r.details)}`,
    ...[24, 3].flatMap(alarm),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map((line) => (line ? fold(line) : line))
    .join('\r\n');
}

/** Opens a filled-in event in Google Calendar. Nothing is saved until the person confirms it there. */
export function googleUrl(r: Reminder): string {
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: r.title,
    dates: `${stamp(r.at - HOUR)}/${stamp(r.at)}`,
    details: r.details,
  });
  return `https://calendar.google.com/calendar/render?${query}`;
}
