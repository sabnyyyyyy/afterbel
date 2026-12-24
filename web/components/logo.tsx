import Link from 'next/link';
import { PRODUCT } from '@/lib/config';
import { LOGO } from './logo-shapes';

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label={PRODUCT}>
      <svg viewBox={LOGO.viewBox} aria-hidden>
        <path fill="currentColor" d={LOGO.ink} />
        <path className="sun" d={LOGO.sun} />
      </svg>
    </Link>
  );
}
