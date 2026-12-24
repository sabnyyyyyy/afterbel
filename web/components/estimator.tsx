'use client';

import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { UNIT } from '@/lib/chain';
import { dollars, percent, when } from '@/lib/format';
import { choices, feeFor, maxBorrow, priceAt, valueOf } from '@/lib/loan-math';
import { isXlm } from '@/lib/words';
import { DropScale } from './drop-scale';
import { useChain } from './provider';

const XLM_STEP = 100; // one notch of the slider is 1 share or 100 XLM

export function Estimator() {
  const { market, offline } = useChain();
  const [ticker, setTicker] = useState('TSLA');
  const [notches, setNotches] = useState(10);
  if (!market) {
    return (
      <div className="panel loading">
        {offline ? 'The Stellar testnet did not answer. Trying again.' : 'Reading prices and limits from testnet'}
      </div>
    );
  }
  const all = choices(market);
  const { stock, pool } = all.find((c) => c.stock.ticker === ticker) ?? all[0];
  const lumens = isXlm(stock.token);
  const count = lumens ? notches * XLM_STEP : notches;
  const amount = BigInt(count) * UNIT;
  const [week, month] = pool.terms;
  const open = maxBorrow(stock, amount, week, pool, stock.risk.open_ltv);
  const closed = maxBorrow(stock, amount, week, pool, stock.risk.closed_ltv);
  const debt = open + feeFor(open, week);
  const results: [string, bigint][] = lumens
    ? [
        ['Borrow at any hour', open],
        ['Fee for 7 days', feeFor(open, week)],
        ['Fee for 30 days', feeFor(open, month)],
      ]
    : [
        ['Borrow while the market is open', open],
        ['Borrow while it is closed', closed],
        [`Fee for 7 days on ${dollars(open)}`, feeFor(open, week)],
      ];
  return (
    <div className="estimator">
      <div className="stock-list" role="radiogroup" aria-label="What to borrow against">
        {all.map(({ stock: s }) => (
          <button
            key={s.ticker}
            type="button"
            role="radio"
            aria-checked={s.ticker === stock.ticker}
            onClick={() => setTicker(s.ticker)}
          >
            <b>{s.ticker}</b>
            <strong>{dollars(s.quote.price, s.digits)}</strong>
            <span>{s.name}</span>
            <small>Borrow up to {percent(s.risk.open_ltv)} of its value</small>
          </button>
        ))}
      </div>
      <div className="panel estimate">
        <label htmlFor="estimate-amount">
          <b>{count.toLocaleString('en-US')}</b> {stock.ticker}
          {lumens ? '' : count === 1 ? ' share' : ' shares'}, worth {dollars(valueOf(amount, stock.quote.price))}
        </label>
        <input
          id="estimate-amount"
          type="range"
          min={1}
          max={100}
          value={notches}
          aria-valuetext={`${count} ${stock.ticker}`}
          style={{ '--at': `${((notches - 1) / 99) * 100}%` } as CSSProperties}
          onChange={(e) => setNotches(Number(e.target.value))}
        />
        <div className="estimate-result">
          {results.map(([name, value]) => (
            <p key={name}>
              <span>{name}</span>
              <strong>{dollars(value)}</strong>
            </p>
          ))}
        </div>
        <DropScale
          digits={stock.digits}
          price={stock.quote.price}
          call={priceAt(debt, amount, stock.risk.call_ltv)}
          hard={priceAt(debt, amount, stock.risk.hard_ltv)}
        />
        <div className="estimate-foot">
          <Link className="button" href={`/app/borrow?stock=${stock.ticker}`}>
            Borrow against {stock.ticker}
          </Link>
          <p className="hint">
            Price from {when(stock.quote.time)}, your time.
            {lumens && ' XLM trades at all hours, so a margin call can come at night or on a weekend.'}
          </p>
        </div>
      </div>
    </div>
  );
}
