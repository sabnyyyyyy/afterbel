import type { Metadata, Viewport } from 'next';
import { Libre_Franklin } from 'next/font/google';
import type { ReactNode } from 'react';
import { PRODUCT } from '@/lib/config';
import './globals.css';

const franklin = Libre_Franklin({ subsets: ['latin'], variable: '--font' });

export const metadata: Metadata = {
  title: { default: `${PRODUCT}: borrow against your stocks`, template: `%s | ${PRODUCT}` },
  description:
    'Fixed-term loans against tokenized US stocks on Stellar testnet. Never liquidated while the market is closed.',
};
export const viewport: Viewport = { themeColor: '#12372a' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={franklin.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
