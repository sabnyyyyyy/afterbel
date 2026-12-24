'use client';

import { Pause, Play } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { marketStatus } from '@/lib/market-hours';
import { HeroScene } from './hero-scene';
import { Logo } from './logo';
import { useNow } from './provider';
import { MarketStatus } from './ui';

export function Hero() {
  const now = useNow();
  const open = now ? marketStatus(now).open : false;
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    setMoving(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);
  return (
    <div className="hero" data-open={open}>
      <header className="nav wrap">
        <Logo />
        <nav aria-label="Main">
          <a href="#estimate">Estimate</a>
          <a href="#margin-call">Margin calls</a>
          <a href="#proof">Proof</a>
        </nav>
        <Link className="button quiet" href="/app">
          Open the app
        </Link>
      </header>
      <div className="hero-copy">
        <h1>Borrow against your stocks. Sleep when the market does.</h1>
        <p>
          Get dollars for 7 or 30 days and keep your shares. Your loan is never liquidated while the
          US market is closed.
        </p>
        <div className="actions">
          <Link className="button brass" href="/app/borrow">
            Get a loan
          </Link>
          <a className="button quiet" href="#margin-call">
            How margin calls work
          </a>
        </div>
      </div>
      <div className="hero-foot">
        <MarketStatus />
        <button
          type="button"
          onClick={() => setMoving(!moving)}
          aria-label={moving ? 'Pause the background' : 'Play the background'}
        >
          {moving ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}
        </button>
      </div>
      {now ? <HeroScene key={String(open)} open={open} moving={moving} /> : null}
    </div>
  );
}
