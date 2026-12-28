import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Account, Keypair, Networks, Operation, TransactionBuilder } from '@stellar/stellar-sdk';
import { contractError, explain, hashOf, isCancelled } from './errors.ts';
import { amountText, duration, parseAmount } from './format.ts';
import { cureEnds, marketStatus, newYorkMidnight } from './market-hours.ts';
import type { Loan } from './chain.ts';
import { xlm } from './config.ts';
import { ltvOf, toCure } from './loan-math.ts';
import { loanName } from './words.ts';
import { calendarFile, googleUrl, reminderFor } from './reminder.ts';
import { WalletMismatch, checkSigned } from './signed.ts';
import { forgetTestAccount, openTestAccount, testAddress, testSigner } from './test-account.ts';

const at = (text: string) => Date.parse(text) / 1000;

test('amounts survive a round trip and bad input is refused', () => {
  assert.equal(parseAmount('1,234.5'), 12_345_000_000n);
  assert.equal(parseAmount('.5'), 5_000_000n);
  assert.equal(parseAmount('0.00000019'), 1n);
  for (const bad of ['', '.', '-1', '1e5', 'abc', '1.2.3']) assert.equal(parseAmount(bad), undefined);
  assert.equal(amountText(12_345_000_000n), '1234.5');
  assert.equal(amountText(1n), '0.0000001');
});

test('durations read naturally', () => {
  assert.equal(duration(90), '2 min');
  assert.equal(duration(3 * 3600), '3 h');
  assert.equal(duration(92.5 * 3600), '3 days 20 h');
});

test('market status over the Christmas closure', () => {
  assert.deepEqual(marketStatus(at('2026-12-24T17:00:00Z')), {
    open: true,
    changesAt: at('2026-12-24T18:00:00Z'),
  });
  assert.deepEqual(marketStatus(at('2026-12-26T12:00:00Z')), {
    open: false,
    changesAt: at('2026-12-28T14:30:00Z'),
  });
});

test('the cure period needs trading time and ends while the market is open', () => {
  // Wednesday 11:00: 24 hours later.
  assert.equal(cureEnds(at('2026-12-16T16:00:00Z')), at('2026-12-17T16:00:00Z'));
  // Friday 15:00: one hour on Friday, one on Monday.
  assert.equal(cureEnds(at('2026-12-18T20:00:00Z')), at('2026-12-21T15:30:00Z'));
  // Christmas Eve 12:00, one hour before the early close.
  assert.equal(cureEnds(at('2026-12-24T17:00:00Z')), at('2026-12-28T15:30:00Z'));
});

test('New York midnight', () => {
  assert.equal(newYorkMidnight(at('2026-12-24T03:00:00Z')), at('2026-12-23T05:00:00Z'));
});

test('a wallet answer is used only if it signs our transaction for our account on testnet', () => {
  const [me, other] = [Keypair.random(), Keypair.random()];
  const build = (bumpTo: string, networkPassphrase: string = Networks.TESTNET) =>
    new TransactionBuilder(new Account(me.publicKey(), '1'), { fee: '100', networkPassphrase, timebounds: { minTime: 0, maxTime: 0 } })
      .addOperation(Operation.bumpSequence({ bumpTo }))
      .build();
  const asked = build('5').toXDR();
  const signedBy = (tx: ReturnType<typeof build>, ...keys: Keypair[]) => {
    tx.sign(...keys);
    return tx.toXDR();
  };
  checkSigned(asked, signedBy(build('5'), me), me.publicKey());
  checkSigned(asked, signedBy(build('5'), other, me), me.publicKey());
  for (const bad of [
    asked,
    signedBy(build('5'), other),
    signedBy(build('6'), me),
    signedBy(build('5', Networks.PUBLIC), me),
  ]) {
    assert.throws(() => checkSigned(asked, bad, me.publicKey()), WalletMismatch);
  }
});

test('failures say what happened and what to do', () => {
  const hash = 'ab'.repeat(32);
  assert.match(explain({ code: -4, message: 'User declined access' }, 'borrow'), /cancelled/);
  assert.ok(isCancelled({ code: -1, message: 'The user closed the modal.' }));
  assert.ok(!isCancelled(new Error('Varial is not connected')));
  assert.match(explain(new WalletMismatch('x'), 'borrow'), /Switch it to testnet/);
  const mainnetOnly = { code: -4, message: 'Unknown network passphrase: Test SDF Network ; September 2015' };
  assert.match(explain(mainnetOnly, 'faucet'), /does not accept Stellar testnet/);
  assert.match(explain(new TypeError('Failed to fetch'), 'faucet'), /testnet did not answer/);
  assert.match(explain(new Error('Network Error'), 'faucet'), /testnet did not answer/);
  const pending = new Error(`Waited 60 seconds for transaction to complete. Sent transaction: {"status": "PENDING", "hash": "${hash}"}`);
  assert.match(explain(pending, 'borrow'), /may still go through/);
  assert.equal(hashOf(pending), hash);
  assert.equal(hashOf(new Error(`Transaction failed ${hash}`)), hash);
  assert.match(explain(new Error('HostError: Error(Contract, #7)'), 'borrow'), /no fresh price/);
  assert.match(explain(new Error('friendbot failed'), 'faucet'), /Wait a minute/);
  assert.equal(contractError(new Error('HostError: Error(Contract, #8)\n\nEvent log')), 8);
  assert.equal(contractError(new Error('Failed to fetch')), undefined);
});

test('the temporary account signs only for itself and can be forgotten', async (t) => {
  const friendbot = t.mock.method(globalThis, 'fetch', async () => new Response('{}'));
  const address = await openTestAccount();
  assert.equal(friendbot.mock.callCount(), 1);
  assert.equal(testAddress(), address);
  assert.equal(testSigner(Keypair.random().publicKey()), undefined);

  const xdr = new TransactionBuilder(new Account(address, '1'), { fee: '100', networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.bumpSequence({ bumpTo: '5' }))
    .setTimeout(60)
    .build()
    .toXDR();
  const signed = await testSigner(address)!.signTransaction(xdr);
  checkSigned(xdr, signed.signedTxXdr, address);

  forgetTestAccount();
  assert.equal(testAddress(), undefined);
  assert.equal(testSigner(address), undefined);
});

test('reminders name the next deadline and make a valid calendar file', () => {
  const now = at('2026-12-18T20:00:00Z'); // Friday 15:00 in New York
  const loan = (over: object = {}, health: object = {}) =>
    ({
      id: 4n, opened: 1n, due: BigInt(at('2026-12-31T14:39:49Z')), call: [],
      health: { liquidatable: 0n, cure_seconds_left: 86_400n, cure_open_seconds_left: 7_200n, ...health },
      ...over,
    }) as unknown as Loan;
  const site = 'https://www.afterbell.web.id';

  const due = reminderFor(loan(), site, now)!;
  assert.equal(due.kind, 'due');
  const file = calendarFile(due, loan(), now);
  assert.match(file, /\r\nDTSTART:20261231T133949Z\r\nDTEND:20261231T143949Z\r\n/);
  assert.ok(file.endsWith('END:VCALENDAR\r\n'));
  for (const line of file.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.ok(file.replaceAll('\r\n ', '').includes('ignore this.\\nhttps://www.afterbell.web.id/app/loans'));
  assert.equal(new URL(googleUrl(due)).searchParams.get('dates'), '20261231T133949Z/20261231T143949Z');

  // A margin call on Friday afternoon runs until Monday, and replaces the due date.
  const call = reminderFor(loan({ call: [{}] }), site, now)!;
  assert.equal(call.kind, 'call');
  assert.equal(call.at, at('2026-12-21T15:30:00Z'));

  assert.equal(reminderFor(loan({ due: BigInt(now) }), site, now), undefined);
  assert.equal(reminderFor(loan({ call: [{}] }, { liquidatable: 1n }), site, now), undefined);
});

test('an XLM loan is named apart from a stock loan and its margin call ignores market hours', () => {
  const saturday = at('2026-12-26T12:00:00Z');
  const loan = {
    id: 4n, opened: 1n, due: BigInt(at('2026-12-31T00:00:00Z')), asset: xlm!.token, call: [{}],
    health: { liquidatable: 0n, cure_seconds_left: 86_400n, cure_open_seconds_left: 7_200n },
  } as unknown as Loan;
  assert.equal(loanName(loan), 'XLM loan 4');
  assert.equal(loanName({ id: 4n, asset: 'C' }), 'Loan 4');
  assert.equal(reminderFor(loan, 'https://x', saturday)!.at, saturday + 86_400);
  assert.match(reminderFor(loan, 'https://x', saturday)!.details, /add XLM/);
});

test('the amounts that end a margin call do so', () => {
  const loan = {
    collateral: 600_000_000n, // 60 shares at $73 against $2,900.10
    health: { debt: 29_001_000_000n, collateral_value: 43_800_000_000n },
    risk: { cure_ltv: 6_000 },
  } as Loan;
  const { usd, add } = toCure(loan);
  assert.equal(usd, 2_730_000_000n);
  assert.ok(ltvOf(loan.health.debt - usd, loan.health.collateral_value) <= 6_000);
  assert.equal(add, 62_200_000n);
  assert.ok(ltvOf(loan.health.debt, (loan.health.collateral_value * (loan.collateral + add)) / loan.collateral) <= 6_000);
});
