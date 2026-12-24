import type { Signer } from './chain.ts';
import { PASSPHRASE } from './config.ts';
import { metamaskOnTestnet } from './metamask.ts';
import { checkSigned } from './signed.ts';

// The kit's MetaMask module only signs for mainnet. See metamask.ts.
const MAINNET_ONLY = 'metamask';
const SAVED = { address: '@StellarWalletsKit/activeAddress', wallet: '@StellarWalletsKit/selectedModuleId' };

// The kit touches `window`, so it is loaded only when the browser needs it.
async function kit() {
  const [{ StellarWalletsKit }, { defaultModules }, { Networks }] = await Promise.all([
    import('@creit.tech/stellar-wallets-kit/sdk'),
    import('@creit.tech/stellar-wallets-kit/modules/utils'),
    import('@creit.tech/stellar-wallets-kit/types'),
  ]);
  if (!started) {
    const modules = defaultModules().map((wallet) =>
      wallet.productId === MAINNET_ONLY
        ? metamaskOnTestnet(wallet.moduleType, wallet.productIcon)
        : wallet,
    );
    StellarWalletsKit.init({ modules, network: Networks.TESTNET });
    started = true;
  }
  return StellarWalletsKit;
}
let started = false;

export async function openWalletPicker(): Promise<string> {
  return (await (await kit()).authModal()).address;
}

/** The address from an earlier visit, if the wallet is still connected. */
export async function restoreWallet(): Promise<string | undefined> {
  try {
    if (localStorage.getItem(SAVED.wallet) === MAINNET_ONLY) {
      Object.values(SAVED).forEach((name) => localStorage.removeItem(name));
    }
    // The wallet library is large. Visitors without a wallet never download it.
    if (!localStorage.getItem(SAVED.address)) return undefined;
    return (await (await kit()).getAddress()).address || undefined;
  } catch {
    return undefined;
  }
}

export async function forgetWallet() {
  await (await kit()).disconnect();
}

export const signerFor = (address: string): Signer => ({
  address,
  signTransaction: async (xdr) => {
    const wallet = await kit();
    const signed = await wallet.signTransaction(xdr, { address, networkPassphrase: PASSPHRASE });
    checkSigned(xdr, signed.signedTxXdr, address);
    return signed;
  },
});
