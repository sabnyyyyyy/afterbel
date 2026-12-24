'use client';

import Link from 'next/link';
import { LoanCard } from '@/components/loan-card';
import { useChain } from '@/components/provider';
import { stockOf } from '@/lib/loan-math';
import { loanName } from '@/lib/words';

export default function Loans() {
  const { market, account, address, connect } = useChain();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Loans</h1>
          <p>Repaying and topping up work at any hour.</p>
        </div>
        <Link className="button" href="/app/borrow">
          New loan
        </Link>
      </div>
      {!address ? (
        <section className="card empty-page">
          <p>Connect the wallet you borrowed with to see its loans.</p>
          <button type="button" className="button" onClick={connect}>
            Connect wallet
          </button>
        </section>
      ) : !market || !account ? (
        <p className="card loading">Reading from testnet</p>
      ) : account.loans.length === 0 ? (
        <section className="card empty-page">
          <p>You have no open loans.</p>
          <Link className="button" href="/app/borrow">
            Get a loan
          </Link>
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
