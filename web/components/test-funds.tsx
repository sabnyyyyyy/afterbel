'use client';

import { faucet, fundAccount } from '@/lib/chain';
import { contracts, stocks } from '@/lib/config';
import { dollars, shares } from '@/lib/format';
import { useChain } from './provider';
import { ActionButton } from './ui';

/** Free test money. Each token needs its own signature, so people take what they need. */
export function TestFunds() {
  const { account, address, run } = useChain();
  const kinds = [
    { id: contracts.testDollar, text: 'test dollars', held: dollars(account?.usd ?? 0n) },
    ...stocks.map((s) => ({
      id: s.token,
      text: `${s.ticker} shares`,
      held: `${shares(account?.stocks[s.token] ?? 0n)}`,
    })),
  ];
  return (
    <section className="card funds" id="funds">
      <h2>Test funds</h2>
      {!address ? (
        <p>Connect a wallet to take free test dollars and test shares. They are worth nothing.</p>
      ) : account && !account.funded ? (
        <>
          <p>Your wallet is new to testnet. It needs XLM to pay network fees.</p>
          <ActionButton
            method="fund"
            busyText="Getting XLM"
            onClick={() => run('fund', 'Your testnet account is ready.', () => fundAccount(address))}
          >
            Get testnet XLM
          </ActionButton>
        </>
      ) : (
        <>
          <p>Free, worth nothing, and available once an hour for each kind.</p>
          <ul>
            {kinds.map(({ id, text, held }) => (
              <li key={id}>
                <span>
                  {text[0].toUpperCase() + text.slice(1)}
                  <small>You have {held}</small>
                </span>
                <ActionButton
                  small
                  quiet
                  method={`faucet:${id}`}
                  busyText="Getting"
                  name={`Get ${text}`}
                  onClick={() => run(`faucet:${id}`, `You received ${text}.`, (s) => faucet(s, id))}
                >
                  Get
                </ActionButton>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
