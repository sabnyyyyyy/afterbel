'use client';

import { useState } from 'react';
import { Keypair } from '@stellar/stellar-sdk';
import { askToLiquidate } from '@/lib/chain';
import { useChain } from './provider';

const ANSWERS: Record<number, string> = {
  7: 'There is no fresh price, so the contract will not act on this loan.',
  8: 'The US market is closed. Nobody can liquidate this loan until it opens.',
  15: 'The loan is within its limits.',
  16: 'There was a margin call, and the time to fix the loan has not run out.',
};

type Verdict = { refused?: number } | 'unreachable';

/** Asks the contract to liquidate a loan and shows what it says. Nothing is sent. */
export function LiquidationCheck({
  loanBook,
  id,
  debt,
  onAnswer,
}: {
  loanBook: string;
  id: bigint;
  debt: bigint;
  onAnswer?: () => void;
}) {
  const { address } = useChain();
  const [asking, setAsking] = useState(false);
  const [verdict, setVerdict] = useState<Verdict>();

  const ask = async () => {
    setAsking(true);
    setVerdict(undefined);
    try {
      // Anyone may liquidate, so a made-up address does for a visitor.
      const liquidator = address ?? Keypair.random().publicKey();
      setVerdict({ refused: await askToLiquidate(loanBook, id, liquidator, debt) });
      onAnswer?.();
    } catch (error) {
      console.error('liquidate', error);
      setVerdict('unreachable');
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="check">
      <button type="button" className="button quiet" disabled={asking} onClick={ask}>
        {asking ? 'Asking the contract' : 'Try to liquidate it'}
      </button>
      <div role="status">
        {verdict === 'unreachable' ? (
          <p className="problem">The Stellar testnet did not answer. Try again.</p>
        ) : verdict?.refused ? (
          <p className="verdict">
            <b>Refused, contract error {verdict.refused}.</b>{' '}
            {ANSWERS[verdict.refused] ?? 'The contract does not allow it.'}
          </p>
        ) : verdict ? (
          <p className="problem">
            <b>The contract would allow it now.</b> The loan is past its limit and nothing protects it any more.
          </p>
        ) : null}
      </div>
    </div>
  );
}
