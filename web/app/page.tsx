import Link from 'next/link';
import { Clock3, HandCoins, Lock, Scale } from 'lucide-react';
import evidence from '../../docs/evidence/stress-run.json';
import { CureExample } from '@/components/cure-example';
import { Estimator } from '@/components/estimator';
import { Hero } from '@/components/hero';
import { Logo } from '@/components/logo';
import { ChainProvider } from '@/components/provider';
import { PRODUCT, contractUrl, contracts, txUrl } from '@/lib/config';

const FACTS = [
  { icon: HandCoins, title: 'Repay whenever you like', text: 'Weekends and holidays included. Repaying early costs less, with a one-day minimum fee.' },
  { icon: Scale, title: 'Odd prices are held', text: 'A jump of more than 10% is not used until a second reading, at least a minute later, agrees.' },
  { icon: Lock, title: 'Your limits stay put', text: 'The limits you borrow under are saved in your loan. Nobody can change them later.' },
  { icon: Clock3, title: 'The fee is set up front', text: '0.25% for 7 days or 1% for 30 days. It does not move with demand for loans.' },
];

type Entry = { step: string; hash?: string };
const log = evidence.log as Entry[];
const find = (text: string) => log.find((e) => e.hash && e.step.includes(text));
const PROOF = [
  {
    title: 'Part of a loan is liquidated',
    text: 'The price fell from $100 to $73 and nobody acted. Enough shares were sold to make the loan healthy. The borrower kept 38 of the 60.',
    entry: log.find((e) => e.step.startsWith('liquidate') && e.step.includes('21.51')),
  },
  {
    title: 'A margin call is fixed',
    text: 'The same fall, but this borrower added 20 shares in time. The margin call ended in the same transaction.',
    entry: find('cured'),
  },
  {
    title: 'A sudden price is held',
    text: 'The next reading was 40% lower. The contract refused to use it for new loans or liquidations until it was confirmed.',
    entry: find('HELD'),
  },
];

export default function Landing() {
  return (
    <ChainProvider>
      <Hero />
      <main>
        <section className="wrap section" id="estimate">
          <header className="section-head">
            <h2>See what you could borrow</h2>
            <p>Pick a stock, or XLM, and an amount. The limits come from the contracts on testnet.</p>
          </header>
          <Estimator />
        </section>

        <section className="band-dark" id="margin-call">
          <div className="wrap section">
            <header className="section-head centered">
              <h2>If the price falls, you get time to act</h2>
              <p>
                You have at least 24 hours, and at least 2 of them have to be trading hours. Closing
                time stops the trading clock, so a weekend cannot use up your chance.
              </p>
            </header>
            <CureExample />
            <div className="pair">
              <article className="panel-dark">
                <h3>Fix it your way</h3>
                <p>
                  Repay some of the loan, add shares, or wait for the price. The margin call ends as
                  soon as the loan is back under its limit.
                </p>
              </article>
              <article className="panel-dark">
                <h3>Only enough is sold</h3>
                <p>
                  If time runs out, a liquidator repays just enough to make the loan healthy and gets
                  shares worth that plus 5%. The rest stay in your loan.
                </p>
              </article>
            </div>
            <p className="exception">
              There is one exception. In a steep fall, a loan past its hard limit can be liquidated
              without the 24 hours, but only while the market is open and the price is fresh.
            </p>
            <ul className="facts">
              {FACTS.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <Icon aria-hidden />
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="wrap section" id="proof">
          <header className="section-head split">
            <h2>See it on Stellar</h2>
            <p>
              These ran on testnet against a separate copy of the contracts, where we set the price
              ourselves. The app uses real stock prices.
            </p>
          </header>
          <div className="proof">
            {PROOF.map(({ title, text, entry }) => (
              <article key={title}>
                <span className="tag">Simulated price</span>
                <h3>{title}</h3>
                <p>{text}</p>
                {entry?.hash && (
                  <a href={txUrl(entry.hash)} target="_blank" rel="noreferrer">
                    View transaction
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="wrap section start" id="start">
          <div>
            <h2>Try it with test money</h2>
            <ol>
              <li>Connect a Stellar wallet set to testnet, or start with a temporary test account.</li>
              <li>Get test dollars and test shares. They are free and worth nothing.</li>
              <li>Open a loan, then repay it or sell shares to close it. XLM works too, at any hour.</li>
            </ol>
            <div className="connect">
              <Link className="button" href="/app/try">
                Try without a wallet
              </Link>
              <Link href="/app">Open the app</Link>
            </div>
          </div>
          <aside>
            <h3>What to know first</h3>
            <ul>
              <li>The contracts have not been audited.</li>
              <li>The shares are test tokens. They are not stock and carry no rights.</li>
              <li>One publisher sends the prices, taken from Yahoo Finance. A real launch needs several.</li>
              <li>Lenders can lose money if a stock falls faster than loans can be reduced.</li>
            </ul>
          </aside>
        </section>
      </main>
      <footer className="footer">
        <div className="wrap">
          <Logo />
          <p>{PRODUCT} runs on Stellar testnet. Nothing here is an offer or financial advice.</p>
          <nav aria-label="Contracts">
            <a href={contractUrl(contracts.loanBook)}>Loan contract</a>
            <a href={contractUrl(contracts.priceGuard)}>Price contract</a>
            <a href={contractUrl(contracts.stockDesk)}>Trading contract</a>
          </nav>
        </div>
      </footer>
    </ChainProvider>
  );
}
