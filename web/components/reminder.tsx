'use client';

import type { Loan } from '@/lib/chain';
import { when } from '@/lib/format';
import { calendarFile, googleUrl, reminderFor } from '@/lib/reminder';
import { loanName } from '@/lib/words';
import { useNow } from './provider';

/** Puts the loan's next deadline in the borrower's own calendar. */
export function ReminderLinks({ loan }: { loan: Loan }) {
  const now = useNow();
  const reminder = now ? reminderFor(loan, window.location.origin, now) : undefined;
  if (!now || !reminder) return null;
  const save = () => {
    const file = new Blob([calendarFile(reminder, loan, now)], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = `afterbell-${loanName(loan).toLowerCase().replaceAll(' ', '-')}.ics`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  };
  return (
    <div className="reminder">
      <h3>Add to calendar</h3>
      <p className="hint">
        {reminder.kind === 'call'
          ? `The margin call can run out on ${when(reminder.at)}.`
          : `The loan is due ${when(reminder.at)}.`}{' '}
        A margin call will not show up in your calendar by itself.
      </p>
      <div>
        <a className="button small quiet" href={googleUrl(reminder)} target="_blank" rel="noreferrer">
          Google Calendar
        </a>
        <button type="button" className="button small quiet" onClick={save}>
          Apple or Outlook
        </button>
      </div>
    </div>
  );
}
