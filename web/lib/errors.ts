import { WalletMismatch } from './signed.ts';

type Method = string;

const LOAN: Record<number, string> = {
  2: 'That amount is not allowed. The smallest loan is $10.',
  6: 'New loans are paused. You can still repay and add shares.',
  7: 'There is no fresh price for this stock right now. Repaying and adding shares still work.',
  8: 'This only works while the US market is open.',
  9: 'That is more than these shares can back. Borrow less or add shares.',
  10: 'The pool does not have that much available. Try a smaller amount.',
  11: 'This stock has reached its lending cap. Try a smaller amount.',
  12: 'You already have 20 open loans. Repay one first.',
  14: 'This loan has a margin call or is past due, so shares cannot be taken out.',
  15: 'This loan is healthy.',
  16: 'The time to fix this loan has not run out.',
  17: 'You do not have that much in the pool.',
  18: 'The price moved past your limit. Check the new amount and try again.',
};
const DESK: Record<number, string> = {
  1: 'Enter an amount above zero.',
  2: 'There is no fresh price for this stock right now.',
  3: 'The price moved past your limit. Check the new amount and try again.',
  4: 'The trading limit for this market closure is used up. Try again when the market opens.',
  5: 'The desk does not hold enough to fill this trade.',
};

/** Wallets reject with plain `{ code, message }` objects rather than errors. */
const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : JSON.stringify(error) || String(error);

/** True when someone simply closed the wallet window. */
export const isCancelled = (error: unknown) =>
  /reject|declin|denied|cancel|closed/i.test(messageOf(error));

/** The transaction behind a failure, if one was sent. */
export const hashOf = (error: unknown) =>
  /(?:Transaction failed |"hash":\s*")([0-9a-f]{64})/.exec(messageOf(error))?.[1];

/** Turn a wallet, network or contract failure into something the user can act on. */
export function explain(error: unknown, method: Method): string {
  const text = messageOf(error);
  if (error instanceof WalletMismatch) {
    return 'Your wallet signed for another account or network. Switch it to testnet and to the connected account, then try again.';
  }
  if (/Waited \d+ seconds/.test(text)) {
    return 'Stellar has not confirmed this yet. It may still go through, so check your loans and balances before you try again.';
  }
  const code = Number(/Error\(Contract, #(\d+)\)/.exec(text)?.[1]);
  if (code === 100) return 'Your balance is too low for this.';
  if (method === 'faucet' && code === 1) {
    return 'You already received test funds. You can ask again an hour after the last time.';
  }
  const table = ['buy', 'sell', 'sell_to_repay'].includes(method) && code < 6 ? DESK : LOAN;
  if (code && table[code]) return table[code];
  if (isCancelled(error)) return 'You cancelled in your wallet. Nothing was sent.';
  if (/not connected|set the wallet first|not allowed/i.test(text)) {
    return 'Your wallet did not answer. Unlock it, or connect it again.';
  }
  if (/passphrase|support the network|unsupported network|wrong network/i.test(text)) {
    return 'Your wallet does not accept Stellar testnet. Turn on testnet in its settings, or connect another wallet, such as Varial, xBull or Albedo.';
  }
  if (/txTooLate|tx_too_late/i.test(text)) return 'The approval took too long and expired. Try again.';
  if (/txInsufficientBalance|tx_insufficient_balance/i.test(text)) {
    return 'This account does not have enough XLM for the network fee.';
  }
  if (/to be funded|account not found|does not exist/i.test(text)) {
    return 'This account has no testnet XLM yet. Get test funds first.';
  }
  if (/fetch|network ?error|timeout|timed out/i.test(text)) {
    return 'The Stellar testnet did not answer. Check your connection and try again.';
  }
  return 'The transaction did not go through and nothing changed. Try again.';
}
