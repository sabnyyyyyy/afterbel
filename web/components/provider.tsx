'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { StrKey } from '@stellar/stellar-sdk';
import { readAccount, readMarket, type Account, type Market, type Sent, type Signer } from '@/lib/chain';
import { explain, hashOf, isCancelled } from '@/lib/errors';
import { forgetTestAccount, openTestAccount, takeFirstFunds, testAddress, testSigner } from '@/lib/test-account';
import { forgetWallet, openWalletPicker, restoreWallet, signerFor } from '@/lib/wallet';

const REFRESH_MS = 20_000;

export type Notice = { kind: 'done' | 'failed'; text: string; hash?: string };

type Chain = {
  market?: Market;
  account?: Account;
  address?: string;
  /** Looking at someone's public account through a link; actions are off. */
  readOnly: boolean;
  /** Using a throwaway account whose key only this page holds. */
  temporary: boolean;
  offline: boolean;
  busy?: string;
  notice?: Notice;
  connect: () => Promise<void>;
  /** Continue without a wallet. Resolves to true once the account has its test funds. */
  tryWithoutWallet: () => Promise<boolean>;
  disconnect: () => Promise<void>;
  dismiss: () => void;
  refresh: () => Promise<void>;
  /** Run one signed action. Resolves to true once the network confirms it. */
  run: (method: string, done: string, action: (signer: Signer) => Promise<Sent | void>) => Promise<boolean>;
};

const Context = createContext<Chain | undefined>(undefined);

export function useChain(): Chain {
  const value = useContext(Context);
  if (!value) throw new Error('useChain needs ChainProvider');
  return value;
}

export function ChainProvider({ children }: { children: ReactNode }) {
  const [market, setMarket] = useState<Market>();
  const [account, setAccount] = useState<Account>();
  const [address, setAddress] = useState<string>();
  const [readOnly, setReadOnly] = useState(false);
  const [temporary, setTemporary] = useState(false);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState<string>();
  const [notice, setNotice] = useState<Notice>();
  const current = useRef<string>(undefined);
  current.current = address;

  const refresh = useCallback(async () => {
    try {
      const [nextMarket, nextAccount] = await Promise.all([
        readMarket(),
        address ? readAccount(address) : undefined,
      ]);
      setMarket(nextMarket);
      // Ignore an answer for a wallet that was disconnected meanwhile.
      if (current.current === address) setAccount(nextAccount);
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, [address]);

  useEffect(() => {
    const linked = new URLSearchParams(window.location.search).get('address');
    if (linked && StrKey.isValidEd25519PublicKey(linked)) {
      setReadOnly(true);
      setAddress(linked);
      return;
    }
    const test = testAddress(); // still there after a visit to the landing page
    if (test) {
      setTemporary(true);
      setAddress(test);
      return;
    }
    restoreWallet().then((found) => found && !current.current && setAddress(found));
  }, []);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const connect = useCallback(async () => {
    try {
      const found = await openWalletPicker();
      forgetTestAccount();
      setTemporary(false);
      setReadOnly(false);
      setAccount(undefined);
      setAddress(found);
    } catch (error) {
      if (!isCancelled(error)) setNotice({ kind: 'failed', text: explain(error, 'connect') });
    }
  }, []);

  const tryWithoutWallet = useCallback(async () => {
    setBusy('test-account');
    setNotice(undefined);
    try {
      const created = await openTestAccount();
      setReadOnly(false);
      setTemporary(true);
      setAccount(undefined);
      setAddress(created);
      await takeFirstFunds(created);
      const [nextMarket, nextAccount] = await Promise.all([readMarket(), readAccount(created)]);
      setMarket(nextMarket);
      if (current.current === created) setAccount(nextAccount);
      return true;
    } catch (error) {
      console.error('test-account', error);
      setNotice({ kind: 'failed', text: explain(error, 'faucet') });
      return false;
    } finally {
      setBusy(undefined);
    }
  }, []);

  const disconnect = useCallback(async () => {
    if (temporary) forgetTestAccount();
    else if (!readOnly) await forgetWallet();
    setTemporary(false);
    setReadOnly(false);
    setAddress(undefined);
    setAccount(undefined);
  }, [readOnly, temporary]);

  const run = useCallback<Chain['run']>(
    async (method, done, action) => {
      if (!address || readOnly) return false;
      setBusy(method);
      setNotice(undefined);
      try {
        const sent = await action(testSigner(address) ?? signerFor(address));
        await refresh(); // first, so the numbers on screen already match the message
        setNotice({ kind: 'done', text: done, hash: sent?.hash });
        return true;
      } catch (error) {
        console.error(method, error);
        setNotice({ kind: 'failed', text: explain(error, method.split(':')[0]), hash: hashOf(error) });
        return false;
      } finally {
        setBusy(undefined);
      }
    },
    [address, readOnly, refresh],
  );

  const value = useMemo(
    () => ({
      market,
      account,
      address,
      readOnly,
      temporary,
      offline,
      busy,
      notice,
      connect,
      tryWithoutWallet,
      disconnect,
      refresh,
      run,
      dismiss: () => setNotice(undefined),
    }),
    [market, account, address, readOnly, temporary, offline, busy, notice, connect, tryWithoutWallet, disconnect, refresh, run],
  );
  return <Context value={value}>{children}</Context>;
}

/** Seconds since 1970, or undefined on the server and during the first render. */
export function useNow(everyMs = 30_000): number | undefined {
  const [now, setNow] = useState<number>();
  useEffect(() => {
    const tick = () => setNow(Math.floor(Date.now() / 1000));
    tick();
    const timer = setInterval(tick, everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}
