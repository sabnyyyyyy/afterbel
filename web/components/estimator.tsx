'use client';

import Link from 'next/link';
import { useState } from 'react';
import { UNIT } from '@/lib/chain';
import { dollars, percent, when } from '@/lib/format';
import { feeFor, maxBorrow, priceAt, valueOf } from '@/lib/loan-math';
import { DropScale } from './drop-scale';
import { useChain } from './provider';

export function Estimator() {
  const { market, offline } = useChain();
  const [ticker, setTicker] = useState('TSLA');
  const [count, setCount] = useState(10);
  const stock = market?.stocks.find((s) => s.ticker === ticker) ?? market?.stocks[0];
  if (!market || !stock) {
    return (
      <div className="panel loading">
        {offline ? 'The Stellar testnet did not answer. Trying again.' : 'Reading prices and limits from testnet'}
      </div>
    );
  }
  const shares = BigInt(count) * UNIT;
  const term = market.terms[0];
  const open = maxBorrow(stock, shares, term, market, stock.risk.open_ltv);
  const closed = maxBorrow(stock, shares, term, market, stock.risk.closed_ltv);
  const debt = open + feeFor(open, term);
  return (
    <div className="estimator">
      <div className="stock-list" role="radiogroup" aria-label="Stock">
        {market.stocks.map((s) => (
          <button
            key={s.ticker}
            type="button"
            role="radio"
            aria-checked={s.ticker === stock.ticker}
            onClick={() => setTicker(s.ticker)}
          >
            <b>{s.ticker}</b>
            <span>{s.name}</span>
            <strong>{dollars(s.quote.price)}</strong>
            <small>Borrow up to {percent(s.risk.open_ltv)} of its value</small>
          </button>
        ))}
        <p className="hint">Prices from {when(stock.quote.time)}, your time.</p>
      </div>
      <div className="panel estimate">
        <label htmlFor="estimate-shares">
          <b>{count}</b> {stock.ticker} {count === 1 ? 'share' : 'shares'}, worth{' '}
          {dollars(valueOf(shares, stock.quote.price))}
        </label>
        <input
          id="estimate-shares"
          type="range"
          min={1}
          max={100}
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
        />
        <div className="estimate-result">
          <p>
            <span>Borrow while the market is open</span>
            <strong>{dollars(open)}</strong>
          </p>
          <p>
            <span>Borrow while it is closed</span>
            <strong>{dollars(closed)}</strong>
          </p>
          <p>
            <span>Fee for 7 days on {dollars(open)}</span>
            <strong>{dollars(feeFor(open, term))}</strong>
          </p>
        </div>
        <DropScale
          price={stock.quote.price}
          call={priceAt(debt, shares, stock.risk.call_ltv)}
          hard={priceAt(debt, shares, stock.risk.hard_ltv)}
        />
        <Link className="button" href={`/app/borrow?stock=${stock.ticker}`}>
          Borrow against {stock.ticker}
        </Link>
      </div>
    </div>
  );
}
