'use client';

import { useState } from 'react';
import { addShares, quoteSell, repay, sellToRepay, takeShares, type Loan, type Stock } from '@/lib/chain';
import { amountText, dollars, duration, parseAmount, percent, shares, when } from '@/lib/format';
import { loanState, priceAt, repayAllAmount, type LoanState } from '@/lib/loan-math';
import { DropScale } from './drop-scale';
import { useChain } from './provider';
import { ReminderLinks } from './reminder';
import { ActionButton, AmountField, Choice, Rows } from './ui';

export const STATE_TEXT: Record<LoanState, string> = {
  healthy: 'Healthy',
  near: 'Getting close to a margin call',
  callable: 'Over its limit',
  called: 'Margin call',
  overdue: 'Past due',
  liquidatable: 'Can be liquidated now',
};

/** What the borrower should do, in one or two sentences. */
export function nextStep(loan: Loan): string {
  const { health, risk, call } = loan;
  const left = `${duration(Number(health.cure_seconds_left))} on the clock and ${duration(
    Number(health.cure_open_seconds_left),
  )} of trading left`;
  switch (loanState(loan)) {
    case 'liquidatable':
      return `Anyone can repay ${dollars(health.liquidatable)} of this loan and take shares for it. Repay or add shares now.`;
    case 'overdue':
      return call.length
        ? `Repay in full to keep all your shares. You have ${left}.`
        : 'The loan was due. Repay in full. Once someone reports it, you have 24 hours including 2 trading hours.';
    case 'called':
      return `Repay some of it or add shares to get to ${percent(risk.cure_ltv)} or less. You have ${left}.`;
    case 'callable':
      return `The loan is at ${percent(health.ltv, 1)} of its shares' value. A margin call can start whenever the market is open.`;
    case 'near':
      return `The loan is at ${percent(health.ltv, 1)}. A margin call can start at ${percent(risk.call_ltv)}.`;
    default:
      return `The loan is at ${percent(health.ltv, 1)} of its shares' value. A margin call can start at ${percent(risk.call_ltv)}.`;
  }
}

type Action = 'repay' | 'add' | 'take' | 'sell';

export function LoanCard({ loan, stock }: { loan: Loan; stock: Stock }) {
  const { account, run } = useChain();
  const [action, setAction] = useState<Action>('repay');
  const [text, setText] = useState('');
  const [quote, setQuote] = useState<bigint>();
  const state = loanState(loan);
  const amount = parseAmount(text) ?? 0n;
  const usd = account?.usd ?? 0n;
  const free = account?.stocks[loan.asset] ?? 0n;
  const all = repayAllAmount(loan);
  const paysAll = amount >= loan.health.debt;
  const id = loan.id;

  const pick = (next: Action) => {
    setAction(next);
    setText('');
    if (next === 'sell') {
      setQuote(undefined);
      quoteSell(loan.asset, loan.collateral).then(setQuote, () => setQuote(0n));
    }
  };
  const finish = (ok: boolean) => ok && setText('');
  // Shares the desk needs for the whole debt, with room for the price to move 1%.
  const toSell = quote ? (loan.collateral * loan.health.debt) / quote : 0n;
  const maxSell = (toSell * 101n) / 100n < loan.collateral ? (toSell * 101n) / 100n : loan.collateral;
  const canSell = Boolean(quote && quote >= loan.health.debt);

  return (
    <article className="card loan" data-state={state}>
      <header>
        <div>
          <h2>
            Loan {String(id)}: {shares(loan.collateral)} {stock.ticker} shares
          </h2>
          <p>
            <i data-state={state} aria-hidden /> {STATE_TEXT[state]}
          </p>
        </div>
        <p className="figure">{dollars(loan.health.debt)}</p>
      </header>
      <p className="advice">{nextStep(loan)}</p>
      <div className="loan-body">
        <div>
          <DropScale
            price={stock.quote.price}
            call={priceAt(loan.health.debt, loan.collateral, loan.risk.call_ltv)}
            hard={priceAt(loan.health.debt, loan.collateral, loan.risk.hard_ltv)}
          />
          <Rows
            items={[
              ['Due', when(loan.due)],
              ['Borrowed', dollars(loan.principal)],
              ['Fee so far', dollars(loan.health.debt - loan.principal)],
              ['Shares are worth', dollars(loan.health.collateral_value)],
            ]}
          />
          <ReminderLinks loan={loan} />
        </div>
        <div className="loan-actions">
          <Choice<Action>
            label="What do you want to do?"
            value={action}
            onChange={pick}
            options={[
              { value: 'repay', text: 'Repay' },
              { value: 'add', text: 'Add shares' },
              { value: 'take', text: 'Take shares out' },
              { value: 'sell', text: 'Sell to close' },
            ]}
          />
          {action === 'repay' && (
            <>
              <AmountField
                label="Amount to repay"
                unit="USD"
                value={text}
                onChange={setText}
                invalid={amount > usd}
                onMax={() => setText(amountText(all < usd ? all : usd, 2))}
                hint={
                  amount > usd
                    ? `You have ${dollars(usd)}.`
                    : paysAll
                      ? 'This closes the loan. Anything above the debt comes back to you in the same transaction.'
                      : `You have ${dollars(usd)}. Max closes the loan.`
                }
              />
              <ActionButton
                method="repay"
                busyText="Repaying"
                disabled={amount === 0n || amount > usd}
                onClick={() =>
                  run('repay', paysAll ? 'Loan repaid. Your shares are back.' : 'Repayment received.', (s) =>
                    repay(s, id, amount),
                  ).then(finish)
                }
              >
                Repay
              </ActionButton>
            </>
          )}
          {action === 'add' && (
            <>
              <AmountField
                label="Shares to add"
                unit={stock.ticker}
                value={text}
                onChange={setText}
                invalid={amount > free}
                onMax={() => setText(amountText(free))}
                hint={`You have ${shares(free)} ${stock.ticker} shares outside loans.`}
              />
              <ActionButton
                method="add_collateral"
                busyText="Adding shares"
                disabled={amount === 0n || amount > free}
                onClick={() =>
                  run('add_collateral', 'Shares added.', (s) => addShares(s, id, amount)).then(finish)
                }
              >
                Add shares
              </ActionButton>
            </>
          )}
          {action === 'take' && (
            <>
              <AmountField
                label="Shares to take out"
                unit={stock.ticker}
                value={text}
                onChange={setText}
                invalid={amount >= loan.collateral}
                hint="The loan has to stay under today's borrowing limit."
              />
              <ActionButton
                method="withdraw_collateral"
                busyText="Taking shares out"
                disabled={amount === 0n || amount >= loan.collateral}
                onClick={() =>
                  run('withdraw_collateral', 'Shares are back in your wallet.', (s) =>
                    takeShares(s, id, amount),
                  ).then(finish)
                }
              >
                Take shares out
              </ActionButton>
            </>
          )}
          {action === 'sell' && (
            <>
              <p className="hint">
                {quote === undefined
                  ? 'Asking the desk for a price'
                  : canSell
                    ? `Sells about ${shares(toSell)} ${stock.ticker} to pay the whole debt and returns about ${shares(loan.collateral - toSell)}. It stops if more than ${shares(maxSell)} would be needed.`
                    : 'The desk cannot buy enough shares to pay this debt right now, or it has no fresh price.'}
              </p>
              <ActionButton
                method="sell_to_repay"
                busyText="Selling and repaying"
                disabled={!canSell}
                onClick={() =>
                  run('sell_to_repay', 'Loan closed. The rest of your shares are back.', (s) =>
                    sellToRepay(s, id, maxSell),
                  )
                }
              >
                Sell shares and close the loan
              </ActionButton>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
