'use client';

import { useState } from 'react';
import { faucet, fundAccount } from '@/lib/chain';
import { contracts, stocks } from '@/lib/config';
import { useChain } from './provider';
import { ActionButton } from './ui';

/** Free test money. Each token needs its own signature, so people take what they need. */
export function TestFunds() {
  const { account, address, run } = useChain();
  const [pick, setPick] = useState(contracts.testDollar);
  const needsAccount = Boolean(account && !account.funded);
  const options = [
    { id: contracts.testDollar, text: 'test dollars' },
    ...stocks.map((s) => ({ id: s.token, text: `${s.ticker} shares` })),
  ];
  const chosen = options.find((o) => o.id === pick) ?? options[0];
  return (
    <section className="card funds">
      <h2>Test funds</h2>
      {needsAccount ? (
        <>
          <p>Your wallet is new to testnet. It needs XLM to pay network fees.</p>
          <ActionButton
            method="fund"
            busyText="Getting XLM"
            onClick={() => run('fund', 'Your testnet account is ready.', () => fundAccount(address!))}
          >
            Get testnet XLM
          </ActionButton>
        </>
      ) : (
        <>
          <p>Free, worth nothing, and available once an hour for each kind.</p>
          <div className="funds-row">
            <select aria-label="Kind of test funds" value={pick} onChange={(e) => setPick(e.target.value)}>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.text}
                </option>
              ))}
            </select>
            <ActionButton
              method="faucet"
              busyText="Getting funds"
              onClick={() => run('faucet', `You received ${chosen.text}.`, (s) => faucet(s, chosen.id))}
            >
              Get {chosen.text}
            </ActionButton>
          </div>
        </>
      )}
    </section>
  );
}
