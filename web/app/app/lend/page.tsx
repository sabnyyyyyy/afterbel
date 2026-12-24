'use client';

import { useState } from 'react';
import { useChain } from '@/components/provider';
import { ActionButton, AmountField, Choice, Rows } from '@/components/ui';
import { deposit, withdraw } from '@/lib/chain';
import { amountText, dollars, parseAmount, percent } from '@/lib/format';

export default function Lend() {
  const { market, account, run } = useChain();
  const [side, setSide] = useState<'deposit' | 'withdraw'>('deposit');
  const [text, setText] = useState('');
  if (!market) return <p className="card loading">Reading from testnet</p>;

  const amount = parseAmount(text) ?? 0n;
  const poolShares = account?.poolShares ?? 0n;
  const worth = market.shares > 0n ? (poolShares * market.assets) / market.shares : 0n;
  const depositing = side === 'deposit';
  const available = worth < market.cash ? worth : market.cash;
  const most = depositing ? (account?.usd ?? 0n) : available;
  const total = market.cash + market.principal;
  const used = total > 0n ? Number((market.principal * 10_000n) / total) : 0;
  // Close to everything means everything, so no dust is left behind.
  const toBurn =
    market.assets > 0n && amount < (worth * 9_999n) / 10_000n
      ? (amount * market.shares) / market.assets
      : poolShares;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Lend dollars</h1>
          <p>Your dollars fund loans. You earn 80% of the fees; the other 20% builds the reserve.</p>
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
              { value: 'deposit', text: 'Deposit' },
              { value: 'withdraw', text: 'Withdraw' },
            ]}
          />
          <AmountField
            label={depositing ? 'Dollars to deposit' : 'Dollars to withdraw'}
            unit="USD"
            value={text}
            onChange={setText}
            invalid={Boolean(account && amount > most)}
            onMax={account ? () => setText(amountText(most, 2)) : undefined}
            hint={account ? `${depositing ? 'You have' : 'You can withdraw'} ${dollars(most)}.` : undefined}
          />
          <ActionButton
            method={side}
            busyText={depositing ? 'Depositing' : 'Withdrawing'}
            disabled={amount === 0n || amount > most}
            onClick={() =>
              run(
                side,
                depositing ? `You deposited ${dollars(amount)}.` : 'Your dollars are back in your wallet.',
                (s) => (depositing ? deposit(s, amount) : withdraw(s, toBurn)),
              ).then((ok) => ok && setText(''))
            }
          >
            {depositing ? 'Deposit' : 'Withdraw'}
          </ActionButton>
        </section>
        <section className="card">
          <h2>The pool</h2>
          <Rows
            items={[
              ['Your part', dollars(worth)],
              ['Whole pool', dollars(total)],
              ['Lent out', percent(used, 1)],
              ['Ready to withdraw', dollars(market.cash)],
              ['Reserve for losses', dollars(market.reserve)],
            ]}
          />
          <p className="hint">
            Fees reach lenders over 7 days after a borrower pays them. If a loan cannot be covered by
            its shares, the reserve pays first and lenders share the rest of the loss.
          </p>
        </section>
      </div>
    </>
  );
}
