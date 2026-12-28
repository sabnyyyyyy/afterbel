'use client';

import { ArrowLeftRight, Banknote, LayoutGrid, LogOut, PiggyBank, ReceiptText } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { SIMULATED } from '@/lib/config';
import { shortAddress } from '@/lib/format';
import { loanState } from '@/lib/loan-math';
import { Logo } from './logo';
import { useChain } from './provider';
import { MarketStatus, NoticeBar } from './ui';

const TABS = [
  { href: '/app', text: 'Overview', icon: LayoutGrid },
  { href: '/app/borrow', text: 'Borrow', icon: Banknote },
  { href: '/app/loans', text: 'Loans', icon: ReceiptText },
  { href: '/app/trade', text: 'Trade', icon: ArrowLeftRight },
  { href: '/app/lend', text: 'Lend', icon: PiggyBank },
];

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { address, readOnly, temporary, account, market, offline, connect, disconnect } = useChain();
  // A link to someone's account keeps working while moving between pages.
  const keep = readOnly && address ? `?address=${address}` : '';
  const urgent = account?.loans.some((l) => !['healthy', 'near'].includes(loanState(l)));
  return (
    <div className="app">
      <header className="app-bar">
        <Logo />
        <nav className="app-tabs" aria-label="App">
          {TABS.map(({ href, text, icon: Icon }) => (
            <Link key={href} href={href + keep} aria-current={path === href ? 'page' : undefined}>
              <Icon aria-hidden />
              {text}
              {href === '/app/loans' && Boolean(account?.loans.length) && (
                <span className="count" data-urgent={urgent || undefined}>
                  {account?.loans.length}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="app-side">
          <MarketStatus />
          {address ? (
            <span className="wallet">
              {shortAddress(address)}
              <button
                type="button"
                className="icon-button"
                onClick={disconnect}
                aria-label={readOnly ? 'Stop viewing this account' : temporary ? 'Leave the test account' : 'Disconnect wallet'}
              >
                <LogOut aria-hidden />
              </button>
            </span>
          ) : (
            <button type="button" className="button small" onClick={connect}>
              Connect wallet
            </button>
          )}
        </div>
      </header>
      <div className="market-line">
        <MarketStatus />
      </div>
      {SIMULATED && <p className="banner warn">This build uses simulated prices.</p>}
      {readOnly && <p className="banner">You are viewing someone else's account. Actions are off.</p>}
      {temporary && (
        <p className="banner">
          You are using a temporary test account. It is gone when you reload or close this page.
        </p>
      )}
      {offline && market && (
        <p className="banner warn">The Stellar testnet did not answer. The numbers below may be old.</p>
      )}
      <main className="app-main">{children}</main>
      <NoticeBar />
    </div>
  );
}
