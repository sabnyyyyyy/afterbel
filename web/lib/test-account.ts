import { Keypair, TransactionBuilder } from '@stellar/stellar-sdk';
import { faucet, fundAccount, type Signer } from './chain.ts';
import { PASSPHRASE, contracts, stocks } from './config.ts';

// The key of the temporary account lives in this variable and nowhere else: not in storage, not in
// a request. It is gone when the page reloads. The key is only ever used for testnet.
let pair: Keypair | undefined;

export const testAddress = () => pair?.publicKey();

export function forgetTestAccount() {
  pair = undefined;
}

/** Signs for the temporary account. Undefined when `address` is not that account. */
export function testSigner(address: string): Signer | undefined {
  const own = pair;
  if (!own || own.publicKey() !== address) return undefined;
  return {
    address,
    signTransaction: async (xdr) => {
      const tx = TransactionBuilder.fromXDR(xdr, PASSPHRASE);
      tx.sign(own);
      return { signedTxXdr: tx.toXDR(), signerAddress: address };
    },
  };
}

/** Creates an account on testnet. Friendbot pays for it. */
export async function openTestAccount(): Promise<string> {
  const fresh = Keypair.random();
  await fundAccount(fresh.publicKey());
  pair = fresh;
  return fresh.publicKey();
}

/** The free test money needed for a first loan. One after the other: they share a sequence number. */
export async function takeFirstFunds(address: string) {
  const signer = testSigner(address)!;
  await faucet(signer, stocks[0].token);
  await faucet(signer, contracts.testDollar);
}
