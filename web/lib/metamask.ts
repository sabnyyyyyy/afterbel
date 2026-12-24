import type { ModuleInterface, ModuleType } from '@creit.tech/stellar-wallets-kit/types';

// MetaMask's own Stellar support refuses testnet (MetaMask/connect-stellar issue 19). This goes
// through the "Stellar" Snap instead, which is in MetaMask's directory and does support it.
// The Snap has its own Stellar account, different from the one MetaMask shows for mainnet.
// The version is fixed, so that a newer one is never installed without us reading it first.
const SNAP = 'npm:stellar-snap';
const VERSION = '1.0.9';

type Provider = { request(call: { method: string; params?: unknown }): Promise<unknown> };

/** MetaMask announces itself (EIP-6963). Other wallets that imitate it have another name. */
function findProvider(): Promise<Provider | undefined> {
  return new Promise((resolve) => {
    const finish = (provider?: Provider) => {
      window.removeEventListener('eip6963:announceProvider', listen);
      clearTimeout(timer);
      resolve(provider);
    };
    const listen = (event: Event) => {
      const { info, provider } = (event as CustomEvent).detail;
      if (/^io\.metamask(\.|$)/.test(info.rdns)) finish(provider);
    };
    const timer = setTimeout(finish, 600);
    window.addEventListener('eip6963:announceProvider', listen);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
  });
}

async function provider() {
  const found = await findProvider();
  if (!found) throw new Error('MetaMask is not connected');
  return found;
}

async function callSnap(method: string, params: object = {}): Promise<string> {
  const answer = await (await provider()).request({
    method: 'wallet_invokeSnap',
    params: { snapId: SNAP, request: { method, params: { ...params, testnet: true } } },
  });
  if (typeof answer !== 'string') throw new Error('The user rejected this request.');
  return answer;
}

const unsupported = () => Promise.reject({ code: -3, message: 'MetaMask cannot do this on testnet' });

export const metamaskOnTestnet = (type: ModuleType, icon: string): ModuleInterface => ({
  moduleType: type,
  productId: 'metamask-snap',
  productName: 'MetaMask',
  productUrl: 'https://metamask.io',
  productIcon: icon,
  isAvailable: async () => Boolean(await findProvider()),
  getAddress: async () => {
    // Asks to add the Snap the first time, and to connect this site to it.
    await (await provider()).request({
      method: 'wallet_requestSnaps',
      params: { [SNAP]: { version: VERSION } },
    });
    return { address: await callSnap('getAddress') };
  },
  signTransaction: async (xdr) => ({
    signedTxXdr: await callSnap('signTransaction', { transaction: xdr }),
  }),
  signAuthEntry: unsupported,
  signMessage: unsupported,
  getNetwork: async () => ({
    network: 'TESTNET',
    networkPassphrase: 'Test SDF Network ; September 2015',
  }),
});
