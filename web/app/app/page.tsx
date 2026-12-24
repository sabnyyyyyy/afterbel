'use client';

import Link from 'next/link';
import { UNIT, type Account, type Market } from '@/lib/chain';
import { dollars, duration, percent, shares, when } from '@/lib/format';
import { canBorrow, choices, loanState, stockOf, valueOf } from '@/lib/loan-math';
import { goods, isXlm, loanName } from '@/lib/words';
import { newYorkMidnight, sessionsBetween } from '@/lib/market-hours';
import { STATE_TEXT, nextStep } from '@/components/loan-card';
import { useChain, useNow } from '@/components/provider';
import { TestFunds } from '@/components/test-funds';
import { PoolRows, Reading } from '@/components/ui';

const DAY = 86_400;

export default function Overview() {
  const { market, account, address, readOnly } = useChain();
  if (!market || (address && !account)) return <Reading />;
  const borrowing = Boolean(account?.loans.length);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{address && !readOnly ? 'Your loans and shares' : 'Overview'}</h1>
          <p>Everything here is read from Stellar testnet.</p>
        </div>
        {borrowing && (
          <Link className="button" href="/app/borrow">
            New loan
          </Link>
        )}
      </div>
      <div className="grid" data-view={borrowing ? 'borrower' : account ? 'holder' : 'visitor'}>
        {!account ? (
          <Welcome />
        ) : borrowing ? (
          <DebtPanel account={account} market={market} />
        ) : (
          <RoomPanel account={account} market={market} />
        )}
        {account && <Holdings account={account} market={market} />}
        {borrowing && <LoanList account={account!} market={market} />}
        {borrowing && <NextStep account={account!} />}
        <WeekHours />
        <Prices market={market} />
        <PoolCard market={market} />
        {account && <TestFunds />}
      </div>
    </>
  );
}

/** Without a wallet: how to start. */
function Welcome() {
  const { connect } = useChain();
  return (
    <section className="card debt welcome">
      <div>
        <h2>Borrow test dollars against test shares or XLM</h2>
        <button type="button" className="button brass" onClick={connect}>
          Connect wallet
        </button>
      </div>
      <ol>
        <li>Connect a Stellar wallet set to testnet.</li>
        <li>Take free test shares.</li>
        <li>Put some up and borrow for 7 or 30 days.</li>
      </ol>
    </section>
  );
}

const poolPart = (account: Account, market: Market) =>
  market.shares > 0n ? (account.poolShares * market.assets) / market.shares : 0n;

/** With a wallet but no loan: what could be borrowed. */
function RoomPanel({ account, market }: { account: Account; market: Market }) {
  const room = canBorrow(market, account);
  const held = choices(market).filter(({ stock }) => (account.stocks[stock.token] ?? 0n) > 0n);
  const stale = held.length > 0 && held.every(({ stock }) => !stock.quote.usable);
  const enough = room >= market.minLoan;
  return (
    <section className="card debt">
      <div>
        <h2>You can borrow up to</h2>
        <p className="figure">{dollars(room)}</p>
        <p>
          {stale
            ? 'There is no fresh price for what you hold. New loans start again when one arrives.'
            : !enough
              ? 'Take some test funds first. They are free.'
              : market.stocks[0].quote.market_open
                ? 'Against the shares and XLM in your wallet, at current prices.'
                : 'Against the shares and XLM in your wallet. Stocks back less until the market opens.'}
        </p>
        {enough || stale ? (
          <Link className="button brass" href="/app/borrow">
            Get a loan
          </Link>
        ) : (
          <a className="button brass" href="#funds">
            Get test funds
          </a>
        )}
      </div>
      <dl>
        <div>
          <dt>You owe</dt>
          <dd>$0</dd>
        </div>
        <div>
          <dt>Test dollars</dt>
          <dd>{dollars(account.usd, 0)}</dd>
        </div>
        <div>
          <dt>In the lending pool</dt>
          <dd>{dollars(poolPart(account, market), 0)}</dd>
        </div>
      </dl>
    </section>
  );
}

function DebtPanel({ account, market }: { account: Account; market: Market }) {
  const { loans } = account;
  const debt = loans.reduce((sum, l) => sum + l.health.debt, 0n);
  const backing = loans.reduce((sum, l) => sum + l.health.collateral_value, 0n);
  // The loan closest to its margin call decides how full the bar is.
  const worst = loans.toSorted((a, b) => b.health.ltv / b.risk.call_ltv - a.health.ltv / a.risk.call_ltv)[0];
  const used = Math.min(100, (worst.health.ltv / worst.risk.call_ltv) * 100);
  return (
    <section className="card debt">
      <div>
        <h2>You owe</h2>
        <p className="figure">{dollars(debt)}</p>
        <div className="meter" aria-hidden>
          <span style={{ width: `${used}%` }} />
        </div>
        <p>
          {used < 100
            ? `${loanName(worst)} has used ${percent(used * 100)} of the room before a margin call.`
            : `${loanName(worst)} is past its margin call limit.`}
        </p>
      </div>
      <dl>
        <div>
          <dt>Backing your loans</dt>
          <dd>{dollars(backing, 0)}</dd>
        </div>
        <div>
          <dt>Test dollars</dt>
          <dd>{dollars(account.usd, 0)}</dd>
        </div>
        <div>
          <dt>In the lending pool</dt>
          <dd>{dollars(poolPart(account, market), 0)}</dd>
        </div>
      </dl>
    </section>
  );
}

function Holdings({ account, market }: { account: Account; market: Market }) {
  const rows = choices(market).map(({ stock: s }) => {
    const free = account.stocks[s.token] ?? 0n;
    const locked = account.loans
      .filter((l) => l.asset === s.token)
      .reduce((sum, l) => sum + l.collateral, 0n);
    return { ...s, free, locked, value: valueOf(free + locked, s.quote.price) };
  });
  const total = rows.reduce((sum, r) => sum + r.value, 0n);
  return (
    <section className="card holdings">
      <header>
        <h2>{market.xlm ? 'Your shares and XLM' : 'Your shares'}</h2>
        <Link href="/app/trade">Buy or sell</Link>
      </header>
      <p className="figure">{dollars(total)}</p>
      <div className="split-bar" aria-hidden>
        {rows.map((r, i) =>
          r.value > 0n ? <span key={r.ticker} data-i={i} style={{ flexGrow: Number(r.value / UNIT) }} /> : null,
        )}
      </div>
      <ul>
        {rows.map((r, i) => (
          <li key={r.ticker}>
            <i data-i={i} aria-hidden />
            <span>
              {r.ticker}
              <small>
                {shares(r.free)} free, {shares(r.locked)} in loans
              </small>
            </span>
            <b>{dollars(r.value, 0)}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

function WeekHours() {
  const now = useNow();
  if (!now) return <section className="card week" />;
  const today = newYorkMidnight(now);
  const days = Array.from({ length: 7 }, (_, i) => {
    const start = today + i * DAY;
    const session = sessionsBetween(start, start + DAY)[0];
    return { start, hours: session ? (session.close - session.open) / 3600 : 0 };
  });
  return (
    <section className="card week">
      <h2>Trading hours, next 7 days</h2>
      <p>Margin call time on stock loans only runs out during these hours.</p>
      <ol>
        {days.map((d, i) => (
          <li key={d.start} data-today={i === 0 || undefined}>
            <b>{d.hours ? `${d.hours} h` : 'Closed'}</b>
            <span style={{ height: `${(d.hours / 6.5) * 100}%` }} aria-hidden />
            <small>
              {new Date((d.start + DAY / 2) * 1000).toLocaleDateString('en-US', {
                weekday: 'short',
                timeZone: 'America/New_York',
              })}
            </small>
          </li>
        ))}
      </ol>
    </section>
  );
}

function LoanList({ account, market }: { account: Account; market: Market }) {
  const { loans } = account;
  return (
    <section className="card loan-list">
      <header>
        <h2>Open loans</h2>
        <Link href="/app/loans">Manage loans</Link>
      </header>
        <ul>
          {loans.map((loan) => {
            const stock = stockOf(market, loan.asset);
            const state = loanState(loan);
            return (
              <li key={loanName(loan)}>
                <span className="ticker">{stock.ticker}</span>
                <span>
                  {shares(loan.collateral)} {goods(loan.asset)}
                  <small>
                    <i data-state={state} aria-hidden /> {STATE_TEXT[state]}
                  </small>
                </span>
                <b>
                  {dollars(loan.health.debt)}
                  <small>due {when(loan.due, { weekday: undefined, hour: undefined, minute: undefined })}</small>
                </b>
              </li>
            );
          })}
        </ul>
    </section>
  );
}

function NextStep({ account }: { account: Account }) {
  const now = useNow();
  const urgent = ['liquidatable', 'overdue', 'called', 'callable', 'near', 'healthy'];
  const loan = account.loans.toSorted(
    (a, b) => urgent.indexOf(loanState(a)) - urgent.indexOf(loanState(b)) || Number(a.due - b.due),
  )[0];
  if (!now) return <section className="card next" />;
  const state = loanState(loan);
  return (
    <section className="card next" data-state={state}>
      <h2>Next up</h2>
      <p className="next-title">
        {state === 'healthy' || state === 'near'
          ? `Repay ${loanName(loan).replace(/^Loan/, 'loan')} in ${duration(Number(loan.due) - now)}`
          : `${loanName(loan)} needs you`}
      </p>
      <p>{nextStep(loan)}</p>
      <Link className="button" href="/app/loans">
        {state === 'healthy' ? 'See the loan' : 'Fix this loan'}
      </Link>
    </section>
  );
}

function Prices({ market }: { market: Market }) {
  return (
    <section className="card prices">
      <h2>Prices</h2>
      <ul>
        {choices(market).map(({ stock: s }) => (
          <li key={s.ticker}>
            <span>
              {s.ticker}
              <small>
                {s.quote.usable ? '' : 'Not usable for loans, '}
                {when(s.quote.time)}
                {isXlm(s.token) && ', from Reflector'}
              </small>
            </span>
            <b>{dollars(s.quote.price, s.digits)}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PoolCard({ market }: { market: Market }) {
  return (
    <section className="card pool">
      <header>
        <h2>Lending pool</h2>
        <Link href="/app/lend">Lend dollars</Link>
      </header>
      <p className="figure">{dollars(market.cash + market.principal, 0)}</p>
      <PoolRows market={market} />
    </section>
  );
}
