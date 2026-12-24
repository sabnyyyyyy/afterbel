'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DropScale } from '@/components/drop-scale';
import { useChain, useNow } from '@/components/provider';
import { TestFunds } from '@/components/test-funds';
import { ActionButton, AmountField, Choice, Rows, priceAge } from '@/components/ui';
import { borrow } from '@/lib/chain';
import { amountText, dollars, parseAmount, percent, shares, when } from '@/lib/format';
import { borrowLimit, feeFor, ltvOf, maxBorrow, priceAt, valueOf } from '@/lib/loan-math';

export default function Borrow() {
  const { market, account, run } = useChain();
  const router = useRouter();
  const now = useNow();
  const [ticker, setTicker] = useState<string>();
  const [collateralText, setCollateral] = useState('');
  const [usdText, setUsd] = useState('');
  const [termIndex, setTerm] = useState(0);

  useEffect(() => {
    setTicker(new URLSearchParams(window.location.search).get('stock') ?? undefined);
  }, []);

  if (!market) return <p className="card loading">Reading from testnet</p>;
  const stock = market.stocks.find((s) => s.ticker === ticker) ?? market.stocks[0];
  const term = market.terms[termIndex];
  const collateral = parseAmount(collateralText) ?? 0n;
  const usd = parseAmount(usdText) ?? 0n;
  const held = account?.stocks[stock.token] ?? 0n;
  const limit = borrowLimit(stock);
  const most = maxBorrow(stock, collateral, term, market, limit);
  const fee = feeFor(usd, term);
  const debt = usd + fee;
  const value = valueOf(collateral, stock.quote.price);

  const problem = !stock.quote.usable
    ? `There is no fresh price for ${stock.ticker}. New loans start again when one arrives.`
    : account && collateral > held
      ? `You have ${shares(held)} ${stock.ticker} shares.`
      : usd > 0n && usd < market.minLoan
        ? `The smallest loan is ${dollars(market.minLoan, 0)}.`
        : usd > most && collateral > 0n
          ? `These shares can back ${dollars(most)} right now.`
          : undefined;
  const ready = !problem && collateral > 0n && usd > 0n;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Get a loan</h1>
          <p>Your shares are locked in the contract until the loan is closed.</p>
        </div>
      </div>
      <div className="two">
        <section className="card form">
          <Choice
            label="Stock"
            value={stock.ticker}
            onChange={(t) => {
              setTicker(t);
              setCollateral('');
              setUsd('');
            }}
            options={market.stocks.map((s) => ({
              value: s.ticker,
              text: s.ticker,
              note: dollars(s.quote.price),
            }))}
          />
          <AmountField
            label="Shares to put up"
            unit={stock.ticker}
            value={collateralText}
            onChange={setCollateral}
            invalid={Boolean(account && collateral > held)}
            onMax={account ? () => setCollateral(amountText(held)) : undefined}
            hint={
              collateral > 0n
                ? `Worth ${dollars(value)}. ${priceAge(stock.quote.time)}.`
                : account
                  ? `You have ${shares(held)}.`
                  : priceAge(stock.quote.time)
            }
          />
          <AmountField
            label="Dollars to borrow"
            unit="USD"
            value={usdText}
            onChange={setUsd}
            invalid={usd > 0n && collateral > 0n && usd > most}
            onMax={() => setUsd(amountText(most, 2))}
            hint={
              stock.quote.market_open
                ? `Up to ${percent(limit)} of the shares' value: ${dollars(most)}.`
                : `Up to ${percent(limit)} while the market is closed: ${dollars(most)}. It is ${percent(stock.risk.open_ltv)} when it opens.`
            }
          />
          <Choice
            label="Pay back within"
            value={termIndex}
            onChange={setTerm}
            options={market.terms.map((t, i) => ({
              value: i,
              text: termText(t.seconds),
              note: `${percent(t.fee_bps, 2)} fee`,
            }))}
          />
          {problem && (
            <p className="problem" role="alert">
              {problem}
            </p>
          )}
          <ActionButton
            method="borrow"
            busyText="Opening the loan"
            disabled={!ready}
            onClick={async () => {
              const ok = await run('borrow', `You borrowed ${dollars(usd)}.`, (s) =>
                borrow(s, stock.token, collateral, usd, termIndex),
              );
              if (ok) router.push('/app/loans');
            }}
          >
            {ready ? `Borrow ${dollars(usd)}` : 'Borrow'}
          </ActionButton>
        </section>
        <div className="stack">
          <section className="card">
            <h2>Your loan</h2>
            <Rows
              items={[
                ['You receive', dollars(usd)],
                [`Fee for ${termText(term.seconds)}`, dollars(fee)],
                ['To repay at the end', dollars(debt)],
                ['Due', now ? when(now + Number(term.seconds)) : ''],
                ["Loan compared with shares' value", percent(ltvOf(debt, value), 1)],
              ]}
            />
            {collateral > 0n && usd > 0n && (
              <DropScale
                price={stock.quote.price}
                call={priceAt(debt, collateral, stock.risk.call_ltv)}
                hard={priceAt(debt, collateral, stock.risk.hard_ltv)}
              />
            )}
          </section>
          <TestFunds />
        </div>
      </div>
    </>
  );
}

const termText = (seconds: bigint) =>
  seconds >= 86_400n ? `${seconds / 86_400n} days` : `${seconds} seconds`;
