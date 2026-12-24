import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { ChainProvider } from '@/components/provider';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <ChainProvider>
      <AppShell>{children}</AppShell>
    </ChainProvider>
  );
}
