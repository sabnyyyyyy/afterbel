'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DropScale } from '@/components/drop-scale';
import { useChain, useNow } from '@/components/provider';
import { TestFunds } from '@/components/test-funds';
import { ActionButton, AmountField, Choice, Reading, Rows, priceAge } from '@/components/ui';
import { borrow } from '@/lib/chain';
import { amountText, dollars, parseAmount, percent, shares, when } from '@/lib/format';
import { borrowLimit, choices, feeFor, ltvOf, maxBorrow, priceAt, valueOf } from '@/lib/loan-math';
import { goods, isXlm, quantity } from '@/lib/words';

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

  if (!market) return <Reading />;
  const all = choices(market);
  const { stock, pool } = all.find((c) => c.stock.ticker === ticker) ?? all[0];
  const lumens = isXlm(stock.token);
  const it = goods(stock.token);
  const term = pool.terms[termIndex];
  const collateral = parseAmount(collateralText) ?? 0n;
  const usd = parseAmount(usdText) ?? 0n;
  const held = account?.stocks[stock.token] ?? 0n;
  const limit = borrowLimit(stock);
  const most = maxBorrow(stock, collateral, term, pool, limit);
  const fee = feeFor(usd, term);
  const debt = usd + fee;
  const value = valueOf(collateral, stock.quote.price);

  const problem = !stock.quote.usable
    ? `There is no fresh price for ${stock.ticker}. New loans start again when one arrives.${!lumens && market.xlm?.stocks[0].quote.usable ? ' Loans against XLM work at any hour.' : ''}`
    : account && collateral > held
      ? lumens
        ? `You can put up ${shares(held)} XLM. The rest covers your account and fees.`
        : `You have ${quantity(stock, shares(held))}.`
      : usd > 0n && usd < pool.minLoan
        ? `The smallest loan is ${dollars(pool.minLoan, 0)}.`
        : usd > most && collateral > 0n
          ? `${lumens ? 'This XLM' : 'These shares'} can back ${dollars(most)} right now.`
          : undefined;
  const ready = !problem && collateral > 0n && usd > 0n;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Get a loan</h1>
          <p>What you put up is locked in the contract until the loan is closed.</p>
        </div>
      </div>
      <div className="two">
        <section className="card form">
          <Choice
            label="What do you put up?"
            value={stock.ticker}
            onChange={(t) => {
              setTicker(t);
              setCollateral('');
              setUsd('');
            }}
            options={all.map(({ stock: s }) => ({
              value: s.ticker,
              text: s.ticker,
              note: dollars(s.quote.price, s.digits),
            }))}
          />
          <AmountField
            label={lumens ? 'XLM to put up' : 'Shares to put up'}
            unit={stock.ticker}
            value={collateralText}
            onChange={setCollateral}
            invalid={Boolean(account && collateral > held)}
            onMax={account ? () => setCollateral(amountText(held)) : undefined}
            hint={
              collateral > 0n
                ? `Worth ${dollars(value)}. ${priceAge(stock.quote.time)}.`
                : account
                  ? `You ${lumens ? 'can put up' : 'have'} ${shares(held)}.`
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
                ? `Up to ${percent(limit)} of the value of your ${it}: ${dollars(most)}.${lumens ? ' XLM trades at all hours, so a margin call can come at night or on a weekend.' : ''}`
                : `Up to ${percent(limit)} while the market is closed: ${dollars(most)}. It is ${percent(stock.risk.open_ltv)} when it opens.`
            }
          />
          <Choice
            label="Pay back within"
            value={termIndex}
            onChange={setTerm}
            options={pool.terms.map((t, i) => ({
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
              if (!ok) return;
              // Without this the loans page opens as far down as this one was.
              window.scrollTo({ top: 0, behavior: 'instant' });
              router.push('/app/loans');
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
                [`Loan compared with the value of your ${it}`, percent(ltvOf(debt, value), 1)],
              ]}
            />
            {collateral > 0n && usd > 0n && (
              <DropScale
                digits={stock.digits}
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
