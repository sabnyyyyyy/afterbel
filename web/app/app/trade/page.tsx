'use client';

import { useEffect, useState } from 'react';
import { useChain } from '@/components/provider';
import { TestFunds } from '@/components/test-funds';
import { ActionButton, AmountField, Choice, Reading, Rows, priceAge } from '@/components/ui';
import { buy, quoteBuy, quoteSell, sell } from '@/lib/chain';
import { amountText, dollars, parseAmount, shares } from '@/lib/format';
import { valueOf } from '@/lib/loan-math';

const SLIPPAGE = 50n; // 0.5%, in basis points

export default function Trade() {
  const { market, account, run } = useChain();
  const [ticker, setTicker] = useState<string>();
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [text, setText] = useState('');
  const [quote, setQuote] = useState<{ for: string; get: bigint }>();
  const stock = market?.stocks.find((s) => s.ticker === ticker) ?? market?.stocks[0];
  const amount = parseAmount(text) ?? 0n;
  const wanted = `${side}:${stock?.token}:${amount}:${stock?.quote.time}`;

  useEffect(() => {
    if (!stock || amount === 0n || !stock.quote.usable) return;
    // Wait until typing stops, and drop answers to an older question.
    let current = true;
    const timer = setTimeout(async () => {
      const get = await (side === 'buy' ? quoteBuy : quoteSell)(stock.token, amount).catch(() => 0n);
      if (current) setQuote({ for: wanted, get });
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [wanted]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!market || !stock) return <Reading />;
  const get = quote?.for === wanted ? quote.get : undefined;
  const have = side === 'buy' ? (account?.usd ?? 0n) : (account?.stocks[stock.token] ?? 0n);
  const least = get ? (get * (10_000n - SLIPPAGE)) / 10_000n : 0n;
  const show = (v: bigint, isUsd: boolean) => (isUsd ? dollars(v) : `${shares(v)} ${stock.ticker}`);
  const buying = side === 'buy';
  const cost = get
    ? buying
      ? amount - valueOf(get, stock.quote.price)
      : valueOf(amount, stock.quote.price) - get
    : 0n;
  const problem = !stock.quote.usable
    ? `There is no fresh price for ${stock.ticker}. Trading starts again when one arrives.`
    : account && amount > have
      ? `You have ${show(have, buying)}.`
      : amount > 0n && get === 0n
        ? 'The desk has no price for this amount right now. Change it to ask again.'
        : undefined;
  const answer = (v: bigint | undefined) =>
    amount === 0n || problem ? show(0n, !buying) : v === undefined ? 'Asking the desk' : show(v, !buying);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Buy or sell shares</h1>
          <p>Trades settle on Stellar in one transaction, at the published price plus a spread.</p>
        </div>
      </div>
      <div className="two">
        <section className="card form">
          <Choice
            label="Direction"
            value={side}
            onChange={(s) => {
              setSide(s);
              setText('');
            }}
            options={[
              { value: 'buy', text: 'Buy' },
              { value: 'sell', text: 'Sell' },
            ]}
          />
          <Choice
            label="Stock"
            value={stock.ticker}
            onChange={(t) => {
              setTicker(t);
              setText('');
            }}
            options={market.stocks.map((s) => ({
              value: s.ticker,
              text: s.ticker,
              note: dollars(s.quote.price),
            }))}
          />
          <AmountField
            label={buying ? 'Dollars to spend' : 'Shares to sell'}
            unit={buying ? 'USD' : stock.ticker}
            value={text}
            onChange={setText}
            invalid={Boolean(account && amount > have)}
            onMax={account ? () => setText(amountText(have)) : undefined}
            hint={account ? `You have ${show(have, buying)}.` : priceAge(stock.quote.time)}
          />
          {problem && (
            <p className="problem" role="alert">
              {problem}
            </p>
          )}
          <ActionButton
            method={side}
            busyText={buying ? 'Buying' : 'Selling'}
            disabled={Boolean(problem) || !get}
            onClick={() =>
              run(
                side,
                buying ? `You bought ${stock.ticker} shares.` : `You sold ${stock.ticker} shares.`,
                (s) => (buying ? buy : sell)(s, stock.token, amount, least),
              ).then((ok) => ok && setText(''))
            }
          >
            {buying ? `Buy ${stock.ticker}` : `Sell ${stock.ticker}`}
          </ActionButton>
        </section>
        <div className="stack">
          <section className="card">
            <h2>Your trade</h2>
            <Rows
              items={[
                ['You pay', show(amount, buying)],
                ['You get about', answer(get)],
                ['You get at least', answer(get === undefined ? undefined : least)],
                ['Cost of the spread', get === undefined && amount > 0n && !problem ? 'Asking the desk' : dollars(cost)],
              ]}
            />
            <p className="hint">
              The spread is 0.3% while the market is open and 1.5% while it is closed, when the
              desk also limits how much of each stock it buys or sells. The desk trades from its own stock of test tokens.
            </p>
          </section>
          <TestFunds />
        </div>
      </div>
    </>
  );
}
