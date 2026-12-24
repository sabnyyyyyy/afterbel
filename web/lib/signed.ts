import { Keypair, TransactionBuilder } from '@stellar/stellar-sdk';
import { PASSPHRASE } from './config.ts';

/** The wallet answered, but not with a signature this site can use. */
export class WalletMismatch extends Error {}

/**
 * Checks what a wallet returned before it goes to the network: it must be the transaction we
 * asked for, signed by the connected account, for testnet.
 */
export function checkSigned(asked: string, signed: string, address: string) {
  const before = TransactionBuilder.fromXDR(asked, PASSPHRASE).hash();
  const after = TransactionBuilder.fromXDR(signed, PASSPHRASE);
  if (!before.every((byte, i) => byte === after.hash()[i])) {
    throw new WalletMismatch('The wallet returned a different transaction.');
  }
  const account = Keypair.fromPublicKey(address);
  const valid = after.signatures.some((s) => {
    try {
      return account.verify(before, s.signature.value);
    } catch {
      return false;
    }
  });
  if (!valid) throw new WalletMismatch('The wallet signed for another account or network.');
}
