'use client';

import { CircleAlert, CircleCheck, X } from 'lucide-react';
import Link from 'next/link';
import { useId, type ReactNode } from 'react';
import { marketStatus } from '@/lib/market-hours';
import type { Market } from '@/lib/chain';
import { dollars, duration, percent, when } from '@/lib/format';
import { SIMULATED, txUrl } from '@/lib/config';
import { useChain, useNow } from './provider';

export function AmountField({
  label,
  value,
  onChange,
  unit,
  hint,
  onMax,
  invalid,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  unit: string;
  hint?: ReactNode;
  onMax?: () => void;
  invalid?: boolean;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-box" data-invalid={invalid || undefined}>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={value}
          aria-invalid={invalid}
          aria-describedby={`${id}-hint`}
          onChange={(e) => onChange(e.target.value)}
        />
        <span>{unit}</span>
        {onMax && (
          <button type="button" className="button small quiet" onClick={onMax}>
            Max
          </button>
        )}
      </div>
      <p className="hint" id={`${id}-hint`}>
        {hint}
      </p>
    </div>
  );
}

export function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; text: string; note?: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div>
        {options.map((o) => (
          <label key={o.value}>
            <input
              type="radio"
              name={name}
              checked={o.value === value}
              onChange={() => onChange(o.value)}
            />
            <span>
              <b>{o.text}</b>
              {o.note && <small>{o.note}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Rows({ items }: { items: [ReactNode, ReactNode][] }) {
  return (
    <dl className="rows">
      {items.map(([k, v], i) => (
        <div key={i}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** What the stock lending pool holds. */
export function PoolRows({ market, first = [] }: { market: Market; first?: [ReactNode, ReactNode][] }) {
  const total = market.cash + market.principal;
  const used = total > 0n ? Number((market.principal * 10_000n) / total) : 0;
  return (
    <>
      <div className="meter" aria-hidden>
        <span style={{ width: `${used / 100}%` }} />
      </div>
      <Rows
        items={[
          ...first,
          ['Lent out', `${dollars(market.principal)} (${percent(used, 1)})`],
          ['Ready to withdraw', dollars(market.cash)],
          ['Reserve for losses', dollars(market.reserve)],
        ]}
      />
    </>
  );
}

/** Shown until the first answer from testnet. */
export function Reading() {
  const { offline } = useChain();
  return (
    <p className="card loading" role="status">
      {offline ? 'The Stellar testnet did not answer. Trying again every 20 seconds.' : 'Reading from testnet'}
    </p>
  );
}

/** Says whether the US market is open and when that changes, in the reader's own time. */
export function MarketStatus() {
  const now = useNow();
  if (!now) return <span className="status">Checking market hours</span>;
  if (SIMULATED) return <span className="status">Simulated market</span>;
  const { open, changesAt } = marketStatus(now);
  return (
    <span className="status" data-open={open}>
      <i aria-hidden />
      {open ? 'Market open' : 'Market closed'}
      {changesAt && (
        <span>
          {open ? 'closes' : 'opens'} in {duration(changesAt - now)}
        </span>
      )}
    </span>
  );
}

export function NoticeBar() {
  const { notice, dismiss } = useChain();
  return (
    <div className="notice-region" role="status" aria-live="polite">
      {notice && (
        <div className="notice" data-kind={notice.kind}>
          {notice.kind === 'done' ? <CircleCheck aria-hidden /> : <CircleAlert aria-hidden />}
          <p>
            {notice.text}{' '}
            {notice.hash && (
              <a href={txUrl(notice.hash)} target="_blank" rel="noreferrer">
                View transaction
              </a>
            )}
          </p>
          <button type="button" className="icon-button" onClick={dismiss} aria-label="Dismiss">
            <X aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

/** For visitors: connect a wallet, or go on without one. */
export function ConnectOrTry({ brass }: { brass?: boolean }) {
  const { connect } = useChain();
  return (
    <div className="connect">
      <button type="button" className={`button${brass ? ' brass' : ''}`} onClick={connect}>
        Connect wallet
      </button>
      <Link href="/app/try">Try without a wallet</Link>
    </div>
  );
}

/** A button that signs something. Offers to connect first when there is no wallet. */
export function ActionButton({
  children,
  disabled,
  busyText,
  method,
  onClick,
  quiet,
  small,
  name,
}: {
  children: ReactNode;
  disabled?: boolean;
  busyText: string;
  method: string;
  onClick: () => void;
  quiet?: boolean;
  small?: boolean;
  /** For screen readers, when the visible text is too short on its own. */
  name?: string;
}) {
  const { address, readOnly, busy } = useChain();
  if (!address) {
    return <ConnectOrTry />;
  }
  return (
    <button
      type="button"
      className={`button${quiet ? ' quiet' : ''}${small ? ' small' : ''}`}
      aria-label={name}
      disabled={disabled || readOnly || Boolean(busy)}
      onClick={onClick}
    >
      {busy === method ? busyText : children}
    </button>
  );
}

export const priceAge = (time: bigint) => `Price from ${when(time)}`;
