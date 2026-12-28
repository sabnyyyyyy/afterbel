'use client';

import { useState } from 'react';
import { addShares, loanBookOf, quoteSell, repay, sellToRepay, takeShares, type Loan, type Stock } from '@/lib/chain';
import { amountText, dollars, duration, parseAmount, percent, shares, when } from '@/lib/format';
import { goods, isXlm, loanName, quantity } from '@/lib/words';
import { loanState, priceAt, repayAllAmount, toCure, type LoanState } from '@/lib/loan-math';
import { DropScale } from './drop-scale';
import { useChain } from './provider';
import { LiquidationCheck } from './liquidation-check';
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
  const { health, risk, call, asset } = loan;
  const it = goods(asset);
  const allHours = isXlm(asset); // XLM has no closing bell
  const at = `The loan is at ${percent(health.ltv, 1)} of the value of its ${it}.`;
  const left = allHours
    ? `${duration(Math.max(Number(health.cure_seconds_left), Number(health.cure_open_seconds_left)))} left`
    : `${duration(Number(health.cure_seconds_left))} on the clock and ${duration(
    Number(health.cure_open_seconds_left),
  )} of trading left`;
  const cure = toCure(loan);
  const fix = `Repay ${dollars(cure.usd, 0)} or add ${shares(cure.add)} ${it} to get to ${percent(risk.cure_ltv)}`;
  switch (loanState(loan)) {
    case 'liquidatable':
      return `Anyone can repay ${dollars(health.liquidatable)} of this loan and take ${it} for it. ${health.overdue ? 'Repay in full' : fix} now.`;
    case 'overdue':
      return call.length
        ? `Repay in full to keep all your ${it}. You have ${left}.`
        : `The loan was due. Repay in full. Once someone reports it, you have 24 hours${allHours ? '' : ' including 2 trading hours'}.`;
    case 'called':
      return `${fix} or less. You have ${left}.`;
    case 'callable':
      return `${at} A margin call can start ${allHours ? 'at any time' : 'whenever the market is open'}.`;
    case 'near':
      return `${at} A margin call can start at ${percent(risk.call_ltv)}.`;
    default:
      return `${at} A margin call can start at ${percent(risk.call_ltv)}.`;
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
  const it = goods(loan.asset);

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
            {loanName(loan)}: {quantity(stock, shares(loan.collateral))}
          </h2>
          <p>
            <i data-state={state} aria-hidden /> {STATE_TEXT[state]}
          </p>
        </div>
        <p className="owed">
          <span>You owe</span>
          <b className="figure">{dollars(loan.health.debt)}</b>
        </p>
      </header>
      <p className="advice">{nextStep(loan)}</p>
      <div className="loan-body">
        <div>
          <DropScale
            digits={stock.digits}
            price={stock.quote.price}
            call={priceAt(loan.health.debt, loan.collateral, loan.risk.call_ltv)}
            hard={priceAt(loan.health.debt, loan.collateral, loan.risk.hard_ltv)}
          />
          <Rows
            items={[
              ['Due', when(loan.due)],
              ['Borrowed', dollars(loan.principal)],
              ['Fee so far', dollars(loan.health.debt - loan.principal)],
              [isXlm(loan.asset) ? 'The XLM is worth' : 'Shares are worth', dollars(loan.health.collateral_value)],
            ]}
          />
        </div>
        <div className="loan-actions">
          <Choice<Action>
            label="What do you want to do?"
            value={action}
            onChange={pick}
            options={[
              { value: 'repay', text: 'Repay' },
              { value: 'add', text: `Add ${it}` },
              { value: 'take', text: `Take ${it} out` },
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
                  run('repay', paysAll ? `Loan repaid. Your ${it} ${isXlm(loan.asset) ? 'is' : 'are'} back.` : 'Repayment received.', (s) =>
                    repay(s, loan, amount),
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
                label={isXlm(loan.asset) ? 'XLM to add' : 'Shares to add'}
                unit={stock.ticker}
                value={text}
                onChange={setText}
                invalid={amount > free}
                onMax={() => setText(amountText(free))}
                hint={isXlm(loan.asset) ? `You can add ${shares(free)} XLM. The rest covers your account and fees.` : `You have ${shares(free)} ${stock.ticker} shares outside loans.`}
              />
              <ActionButton
                method="add_collateral"
                busyText={`Adding ${it}`}
                disabled={amount === 0n || amount > free}
                onClick={() =>
                  run('add_collateral', isXlm(loan.asset) ? 'XLM added.' : 'Shares added.', (s) => addShares(s, loan, amount)).then(finish)
                }
              >
                Add {it}
              </ActionButton>
            </>
          )}
          {action === 'take' && (
            <>
              <AmountField
                label={isXlm(loan.asset) ? 'XLM to take out' : 'Shares to take out'}
                unit={stock.ticker}
                value={text}
                onChange={setText}
                invalid={amount >= loan.collateral}
                hint="The loan has to stay under today's borrowing limit."
              />
              <ActionButton
                method="withdraw_collateral"
                busyText={`Taking ${it} out`}
                disabled={amount === 0n || amount >= loan.collateral}
                onClick={() =>
                  run('withdraw_collateral', isXlm(loan.asset) ? 'The XLM is back in your wallet.' : 'Shares are back in your wallet.', (s) =>
                    takeShares(s, loan, amount),
                  ).then(finish)
                }
              >
                Take {it} out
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
                    : 'The desk cannot buy enough to pay this debt right now, or it has no fresh price.'}
              </p>
              <ActionButton
                method="sell_to_repay"
                busyText="Selling and repaying"
                disabled={!canSell}
                onClick={() =>
                  run('sell_to_repay', `Loan closed. The rest of your ${it} ${isXlm(loan.asset) ? 'is' : 'are'} back.`, (s) =>
                    sellToRepay(s, loan, maxSell),
                  )
                }
              >
                Sell {it} and close the loan
              </ActionButton>
            </>
          )}
        </div>
        <div className="loan-foot">
          <ReminderLinks loan={loan} />
          <div className="reminder">
            <h3>Can someone liquidate it now?</h3>
            <p className="hint">Ask the contract. The network runs the call and shows the answer, but nothing is sent.</p>
            <LiquidationCheck loanBook={loanBookOf(loan.asset)} id={loan.id} debt={loan.health.debt} />
          </div>
        </div>
      </div>
    </article>
  );
}
