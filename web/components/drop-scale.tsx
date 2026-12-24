import type { ReactNode } from 'react';
import { dollars } from '@/lib/format';

/** Where the price stands against the margin call and the hard limit. */
export function DropScale({
  price,
  call,
  hard,
  digits,
}: {
  price: bigint;
  call: bigint;
  hard: bigint;
  digits?: number;
}) {
  // After a fall the limits are above the price, so the bar runs to whichever is higher.
  const end = Number(price > call ? price : call);
  const at = (v: bigint) => Math.min(100, (Number(v) / end) * 100);
  const room = (v: bigint) =>
    price <= v ? 'passed' : `${Math.round((1 - Number(v) / Number(price)) * 100)}% lower`;
  const item = (tone: string, name: string, value: bigint, note?: ReactNode) => (
    <span>
      <i data-tone={tone} />
      <span>
        {name} <b>{dollars(value, digits)}</b> {note && <small>{note}</small>}
      </span>
    </span>
  );
  return (
    <figure className="drop">
      <div className="drop-bar" aria-hidden>
        <span className="hard" style={{ width: `${at(hard)}%` }} />
        <span className="call" style={{ width: `${at(call) - at(hard)}%` }} />
        <b style={{ left: `${at(price)}%` }} />
      </div>
      <figcaption>
        {item('hard', 'Hard limit', hard, room(hard))}
        {item('call', 'Margin call', call, room(call))}
        {item('now', 'Price now', price)}
      </figcaption>
    </figure>
  );
}
