'use client';

import Link from 'next/link';
import { LoanCard } from '@/components/loan-card';
import { useChain } from '@/components/provider';
import { Reading } from '@/components/ui';
import { stockOf } from '@/lib/loan-math';
import { loanName } from '@/lib/words';

const ENDINGS = [
  ['You repay it', 'At any hour, weekends included. What you put up comes back in the same transaction.'],
  ['You sell to close it', 'The trading desk buys enough of your shares or XLM to pay the debt. The rest is yours.'],
  [
    'It runs out',
    'After the due date you have at least 24 hours. Then someone else can repay it, take what they paid plus 5% in shares or XLM, and you get the rest.',
  ],
];

export default function Loans() {
  const { market, account, address, connect } = useChain();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Loans</h1>
          <p>Repaying and topping up work at any hour.</p>
        </div>
        {Boolean(account?.loans.length) && (
          <Link className="button" href="/app/borrow">
            New loan
          </Link>
        )}
      </div>
      {address && (!market || !account) ? (
        <Reading />
      ) : !market || !account || account.loans.length === 0 ? (
        <section className="card no-loans">
          <div>
            <h2>{address ? 'No open loans' : 'See your loans'}</h2>
            <p>
              {address
                ? 'A loan shows up here as soon as it opens, with its due date and how far the price can fall.'
                : 'Connect the wallet you borrowed with.'}
            </p>
            {address ? (
              <Link className="button" href="/app/borrow">
                Get a loan
              </Link>
            ) : (
              <button type="button" className="button" onClick={connect}>
                Connect wallet
              </button>
            )}
          </div>
          <div>
            <h3>Three ways a loan ends</h3>
            <dl>
              {ENDINGS.map(([title, text]) => (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      ) : (
        <div className="stack">
          {account.loans.map((loan) => (
            <LoanCard
              key={loanName(loan)}
              loan={loan}
              stock={stockOf(market, loan.asset)}
            />
          ))}
        </div>
      )}
    </>
  );
}
