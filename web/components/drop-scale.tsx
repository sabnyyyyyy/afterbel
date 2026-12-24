import { dollars } from '@/lib/format';

/** Where the share price has to fall for a margin call, and for the hard limit. */
export function DropScale({ price, call, hard }: { price: bigint; call: bigint; hard: bigint }) {
  const at = (v: bigint) => Math.min(100, Math.max(0, (Number(v) / Number(price)) * 100));
  const fall = (v: bigint) => Math.max(0, Math.round(100 - at(v)));
  return (
    <figure className="drop">
      <div className="drop-bar" aria-hidden>
        <span className="hard" style={{ width: `${at(hard)}%` }} />
        <span className="call" style={{ width: `${at(call) - at(hard)}%` }} />
      </div>
      <figcaption>
        <span>
          <i data-tone="hard" /> Hard limit <b>{dollars(hard)}</b> <small>{fall(hard)}% lower</small>
        </span>
        <span>
          <i data-tone="call" /> Margin call <b>{dollars(call)}</b> <small>{fall(call)}% lower</small>
        </span>
        <span>
          <i /> Price now <b>{dollars(price)}</b>
        </span>
      </figcaption>
    </figure>
  );
}
