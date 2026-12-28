'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { LiquidationCheck } from '@/components/liquidation-check';
import { useChain } from '@/components/provider';
import { ActionButton, Reading } from '@/components/ui';
import { UNIT, borrow, loanBookOf, repay, type Account, type Market, type Sent } from '@/lib/chain';
import { twins, txUrl } from '@/lib/config';
import { dollars, parseAmount, percent, shares, shortAddress } from '@/lib/format';
import { borrowLimit, choices, maxBorrow, repayAllAmount, stockOf } from '@/lib/loan-math';
import { goods, isXlm, loanName, quantity } from '@/lib/words';

/** A small first loan: stock if it has a usable price, otherwise XLM. */
function firstLoan(market: Market, account: Account) {
  for (const { stock, pool } of choices(market)) {
    const held = account.stocks[stock.token] ?? 0n;
    const wanted = (isXlm(stock.token) ? 1_000n : 2n) * UNIT;
    const collateral = held < wanted ? held : wanted;
    if (!stock.quote.usable) continue;
    const most = maxBorrow(stock, collateral, pool.terms[0], pool, borrowLimit(stock));
    const usd = ((most * 8n) / 10n / (10n * UNIT)) * 10n * UNIT; // well inside the limit, whole tens
    if (usd >= pool.minLoan) return { stock, collateral, usd };
  }
}

export default function Try() {
  const { market, account, address, readOnly, temporary, busy, run, tryWithoutWallet, connect } = useChain();
  const [sent, setSent] = useState<{ borrowed?: string; repaid?: string }>({});
  const [asked, setAsked] = useState(false);
  if (!market || (address && !account && !busy)) return <Reading />;

  const mine = address && !readOnly ? account : undefined;
  const preparing = busy === 'test-account';
  const ready = Boolean(mine) && !preparing;
  const loan = ready ? mine!.loans.at(-1) : undefined;
  const offer = ready ? firstLoan(market, mine!) : undefined;
  const keep = (name: 'borrowed' | 'repaid', action: Promise<Sent>) =>
    action.then((result) => {
      setSent((old) => ({ ...old, [name]: result.hash }));
      return result;
    });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Try it without a wallet</h1>
          <p>You use the same contracts as everyone else, with real transactions on Stellar testnet.</p>
        </div>
      </div>
      <div className="two">
        <section className="card">
          <ol className="steps">
            <Step title="Get a temporary account" done={ready}>
              {ready ? (
                <p>
                  {temporary ? 'Test account' : 'Your wallet'} {shortAddress(address!)} holds {dollars(mine!.usd, 0)} in test
                  dollars and {quantity(market.stocks[0], shares(mine!.stocks[market.stocks[0].token] ?? 0n))}.
                </p>
              ) : (
                <>
                  <p>
                    This page makes a key, keeps it in memory and never saves it. The account comes with free test XLM,
                    dollars and shares. Reloading the page ends it.
                  </p>
                  <div className="connect">
                    <button type="button" className="button" disabled={Boolean(busy)} onClick={tryWithoutWallet}>
                      {preparing ? 'Preparing your account, about 20 seconds' : 'Start with a test account'}
                    </button>
                    {!preparing && (
                      <button type="button" className="link" onClick={connect}>
                        Use my wallet
                      </button>
                    )}
                  </div>
                </>
              )}
            </Step>
            <Step title="Borrow against it" done={Boolean(loan || sent.borrowed || sent.repaid)} hash={sent.borrowed}>
              {loan ? (
                <p>
                  {loanName(loan)} is open. You owe {dollars(loan.health.debt)} against{' '}
                  {quantity(stockOf(market, loan.asset), shares(loan.collateral))}, which the contract holds.
                </p>
              ) : sent.borrowed || sent.repaid ? (
                <p>You borrowed test dollars and the contract held your collateral.</p>
              ) : (
                <>
                  <p>Put up shares and receive test dollars. The shares are locked until the loan is closed.</p>
                  {offer ? (
                    <ActionButton
                      method="borrow"
                      busyText="Opening the loan"
                      onClick={() =>
                        run('borrow', `You borrowed ${dollars(offer.usd, 0)}.`, (s) =>
                          keep('borrowed', borrow(s, offer.stock.token, offer.collateral, offer.usd, 0)),
                        )
                      }
                    >
                      Borrow {dollars(offer.usd, 0)} against {quantity(offer.stock, shares(offer.collateral))}
                    </ActionButton>
                  ) : (
                    ready && (
                      <p className="problem">
                        This account has nothing to put up that has a fresh price. <Link href="/app#funds">Get test funds</Link>
                      </p>
                    )
                  )}
                </>
              )}
            </Step>
            <Step title="Try to take the collateral" done={asked}>
              <p>
                Ask the loan contract to liquidate your loan now. The network runs the call and shows the contract’s
                answer, but nothing is sent.
              </p>
              {loan && (
                <LiquidationCheck
                  key={loanName(loan)}
                  loanBook={loanBookOf(loan.asset)}
                  id={loan.id}
                  debt={loan.health.debt}
                  onAnswer={() => setAsked(true)}
                />
              )}
            </Step>
            <Step title="Repay and get it back" done={Boolean(sent.repaid)} hash={sent.repaid}>
              <p>
                {sent.repaid
                  ? 'The loan is closed and everything you put up is back in your account.'
                  : 'Repaying works at any hour, weekends included. Your collateral comes back in the same transaction.'}
              </p>
              {loan && !sent.repaid && (
                <ActionButton
                  method="repay"
                  busyText="Repaying"
                  disabled={mine!.usd < repayAllAmount(loan)}
                  onClick={() =>
                    run('repay', `Loan repaid. Your ${goods(loan.asset)} ${isXlm(loan.asset) ? 'is' : 'are'} back.`, (s) =>
                      keep('repaid', repay(s, loan, repayAllAmount(loan))),
                    )
                  }
                >
                  Repay {dollars(loan.health.debt)}
                </ActionButton>
              )}
              {sent.repaid && <Link href="/app/borrow">Now choose your own amount</Link>}
            </Step>
          </ol>
        </section>
        <Twins />
      </div>
    </>
  );
}

function Step({ title, done, hash, children }: { title: string; done: boolean; hash?: string; children: ReactNode }) {
  return (
    <li data-done={done || undefined}>
      <span className="step-mark" aria-hidden>
        {done && <Check />}
      </span>
      <div>
        <h2>
          {title}
          {done && <span className="visually-hidden"> (done)</span>}
        </h2>
        {children}
        {hash && (
          <a href={txUrl(hash)} target="_blank" rel="noreferrer">
            View transaction
          </a>
        )}
      </div>
    </li>
  );
}

/** Two equal loans in the same fall. The closing bell came between them. */
function Twins() {
  return (
    <section className="card twins">
      <span className="tag">Simulated price</span>
      <h2>What the closing bell changes</h2>
      <p>
        We opened two equal loans on a separate copy of the contracts, where we set the price ourselves. Then we dropped the
        price from $100 to $58. Both loans reached {percent(twins.ltv, 1)} of the value of their shares, past the 80% limit
        where a loan can be liquidated at once.
      </p>
      <div>
        <h3>Loan {twins.liquidated.id}, market open</h3>
        <p>
          Liquidated. {twins.liquidated.shares} of its 60 shares were taken for a repayment of{' '}
          {dollars(parseAmount(twins.liquidated.paid)!)}.
        </p>
        <a href={txUrl(twins.liquidated.hash)} target="_blank" rel="noreferrer">
          View transaction
        </a>
      </div>
      <div>
        <h3>Loan {twins.refused.id}, market closed</h3>
        <p>The bell rang before anyone acted. It still has all 60 shares. Ask the contract yourself.</p>
        <LiquidationCheck loanBook={twins.loanBook} id={BigInt(twins.refused.id)} debt={3_000n * UNIT} />
      </div>
      <p className="hint">
        This protects borrowers from being sold out overnight. The cost is carried by lenders: if the price falls further
        before the market opens, they can lose money.
      </p>
    </section>
  );
}
