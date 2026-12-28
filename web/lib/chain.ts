import { contract, rpc } from '@stellar/stellar-sdk';
import { makeRoomForOthers } from '../../ops/borrow-room.mjs';
import { PASSPHRASE, RPC_URL, contracts, stocks, xlm } from './config.ts';
import { contractError } from './errors.ts';
import specs from './specs.json' with { type: 'json' };

export const UNIT = 10_000_000n;
export const BPS = 10_000;

export type Signer = {
  address: string;
  signTransaction: (xdr: string) => Promise<{ signedTxXdr: string; signerAddress?: string }>;
};

export type Risk = {
  open_ltv: number;
  closed_ltv: number;
  cure_ltv: number;
  call_ltv: number;
  hard_ltv: number;
  bonus_bps: number;
};
export type Term = { seconds: bigint; fee_bps: number };
export type Quote = { price: bigint; time: bigint; market_open: boolean; usable: boolean };
export type Stock = {
  ticker: string;
  name: string;
  token: string;
  /** Decimals worth showing in a price. */
  digits: number;
  quote: Quote;
  risk: Risk;
  principal: bigint;
  debtCap: bigint;
};
/** One lending pool and what can be put up for its loans. */
export type Pool = {
  stocks: Stock[];
  terms: Term[];
  minFeeSeconds: bigint;
  minLoan: bigint;
  maxUtilization: number;
  cash: bigint;
  principal: bigint;
  reserve: bigint;
  /** The platform's share of fees, waiting to be claimed. */
  platform: bigint;
  platformBps: number;
  reserveBps: number;
  treasury: string;
  shares: bigint;
  assets: bigint;
};
/** The stock pool, with the XLM pool beside it. */
export type Market = Pool & { xlm?: Pool };
/** Both pools number their loans from 1, so a loan is only identified together with its asset. */
export type LoanRef = Pick<Loan, 'id' | 'asset'>;
export type Loan = {
  id: bigint;
  asset: string;
  collateral: bigint;
  principal: bigint;
  fee_bps: number;
  term: bigint;
  opened: bigint;
  due: bigint;
  risk: Risk;
  call: { reason: { tag: 'Ltv' | 'Overdue' }; started: bigint }[];
  health: {
    debt: bigint;
    collateral_value: bigint;
    ltv: number;
    price_usable: boolean;
    market_open: boolean;
    overdue: boolean;
    cure_seconds_left: bigint;
    cure_open_seconds_left: bigint;
    liquidatable: bigint;
  };
};
export type Account = {
  address: string;
  funded: boolean;
  usd: bigint;
  stocks: Record<string, bigint>;
  poolShares: bigint;
  loans: Loan[];
};

type SpecName = keyof typeof specs;
// The SDK adds one method per contract function at run time.
type AnyClient = Record<string, (args: object) => Promise<contract.AssembledTransaction<unknown>>>;

const parsed = new Map<SpecName, contract.Spec>();
function client(name: SpecName, contractId: string, signer?: Signer): AnyClient {
  if (!parsed.has(name)) parsed.set(name, new contract.Spec(specs[name]));
  return new contract.Client(parsed.get(name)!, {
    contractId,
    rpcUrl: RPC_URL,
    networkPassphrase: PASSPHRASE,
    ...(signer && { publicKey: signer.address, signTransaction: signer.signTransaction }),
  }) as unknown as AnyClient;
}

type Venue = Pick<typeof contracts, 'loanBook' | 'priceGuard' | 'stockDesk'>;
/** The contracts that handle loans against this asset. */
const venueOf = (asset: string): Venue => (asset === xlm?.token ? xlm.contracts : contracts);

const book = (venue: Venue, s?: Signer) => client('loan_book', venue.loanBook, s);
const desk = (asset: string, s?: Signer) => client('stock_desk', venueOf(asset).stockDesk, s);
const token = (id: string, s?: Signer) => client('test_asset', id, s);

function outcome(tx: contract.AssembledTransaction<unknown>): unknown {
  const failed = (tx.simulation as { error?: string } | undefined)?.error;
  if (failed) throw new Error(failed);
  return tx.result;
}

async function read<T>(from: AnyClient, method: string, args: object = {}): Promise<T> {
  return outcome(await from[method](args)) as T;
}

async function send(to: AnyClient, method: string, args: object) {
  const tx = await to[method](args);
  outcome(tx);
  if (method === 'borrow') makeRoomForOthers(tx, tx.options.contractId);
  const sent = await tx.signAndSend();
  const hash = sent.sendTransactionResponse?.hash;
  if (sent.getTransactionResponse?.status !== 'SUCCESS' || !hash) {
    throw new Error(`Transaction failed ${hash ?? ''}`);
  }
  return { hash, result: sent.result };
}

export type Sent = Awaited<ReturnType<typeof send>>;

// ---------------------------------------------------------------- reading

export async function readMarket(): Promise<Market> {
  const [main, second] = await Promise.all([
    readPool(contracts, stocks.map((s) => ({ ...s, digits: 2 }))),
    xlm && readPool(xlm.contracts, [{ ticker: 'XLM', name: 'Stellar Lumens', token: xlm.token, digits: 4 }]),
  ]);
  return { ...main, xlm: second };
}

async function readPool(
  venue: Venue,
  listed: Pick<Stock, 'ticker' | 'name' | 'token' | 'digits'>[],
): Promise<Pool> {
  type Config = {
    terms: Term[];
    min_fee_seconds: bigint;
    min_loan: bigint;
    max_utilization_bps: number;
    reserve_bps: number;
    platform_bps: number;
  };
  type Money = { cash: bigint; principal: bigint; reserve: bigint; platform: bigint; shares: bigint };
  type OneMarket = { risk: Risk; principal: bigint; debt_cap: bigint };
  const [config, pool, assets, treasury, list] = await Promise.all([
    read<Config>(book(venue), 'config'),
    read<Money>(book(venue), 'pool'),
    read<bigint>(book(venue), 'pool_assets'),
    read<string>(book(venue), 'treasury'),
    Promise.all(
      listed.map(async (stock) => {
        const [quote, market] = await Promise.all([
          read<Quote>(client('price_guard', venue.priceGuard), 'quote', { asset: stock.token }),
          read<OneMarket>(book(venue), 'market', { asset: stock.token }),
        ]);
        return {
          ...stock,
          quote,
          risk: market.risk,
          principal: market.principal,
          debtCap: market.debt_cap,
        };
      }),
    ),
  ]);
  return {
    stocks: list,
    terms: config.terms,
    minFeeSeconds: config.min_fee_seconds,
    minLoan: config.min_loan,
    maxUtilization: config.max_utilization_bps,
    cash: pool.cash,
    principal: pool.principal,
    reserve: pool.reserve,
    platform: pool.platform,
    platformBps: config.platform_bps,
    reserveBps: config.reserve_bps,
    treasury,
    shares: pool.shares,
    assets,
  };
}

export async function readAccount(address: string): Promise<Account> {
  const balance = (id: string) => read<bigint>(token(id), 'balance', { account: address });
  const [lumens, usd, held, poolShares, loans] = await Promise.all([
    spendableXlm(address),
    balance(contracts.testDollar),
    Promise.all(stocks.map((s) => balance(s.token))),
    read<bigint>(book(contracts), 'shares_of', { lender: address }),
    Promise.all([contracts, ...(xlm ? [xlm.contracts] : [])].map((venue) => readLoans(venue, address))),
  ]);
  return {
    address,
    funded: lumens !== undefined,
    usd,
    stocks: {
      ...Object.fromEntries(stocks.map((s, i) => [s.token, held[i]])),
      ...(xlm && { [xlm.token]: lumens ?? 0n }),
    },
    poolShares,
    loans: loans.flat(),
  };
}

async function readLoans(venue: Venue, borrower: string): Promise<Loan[]> {
  const ids = await read<bigint[]>(book(venue), 'loans_of', { borrower });
  return Promise.all(
    ids.map(async (loan_id) => {
      const [loan, health] = await Promise.all([
        read<Omit<Loan, 'health'>>(book(venue), 'loan', { loan_id }),
        read<Loan['health']>(book(venue), 'health', { loan_id }),
      ]);
      return { ...loan, health };
    }),
  );
}

/**
 * XLM the account can put up. The network locks a minimum balance, and two more stay behind for
 * fees. Undefined when the account does not exist yet.
 */
async function spendableXlm(address: string): Promise<bigint | undefined> {
  try {
    const { balance, numSubEntries } = await new rpc.Server(RPC_URL).getAccountEntry(address);
    const locked = (2n + BigInt(numSubEntries)) * (UNIT / 2n) + 2n * UNIT;
    return balance > locked ? balance - locked : 0n;
  } catch (error) {
    if (/not found/i.test(String((error as Error).message))) return undefined;
    throw error;
  }
}

export const quoteBuy = (asset: string, usd: bigint) =>
  read<bigint>(desk(asset), 'quote_buy', { asset, usd });
export const quoteSell = (asset: string, shares: bigint) =>
  read<bigint>(desk(asset), 'quote_sell', { asset, shares });

/**
 * Asks a loan contract to liquidate a loan now, without sending anything: the network runs the
 * call and throws the result away. Returns the contract's error, or undefined if it would allow it.
 */
export async function askToLiquidate(loanBook: string, loan_id: bigint, liquidator: string, max_usd: bigint) {
  try {
    const args = { liquidator, loan_id, max_usd, min_shares: 0n };
    await read(client('loan_book', loanBook), 'liquidate', args);
  } catch (error) {
    const code = contractError(error);
    if (!code) throw error;
    // Too few test dollars to pay for it. Every check on the loan itself has passed by then.
    return code === 100 ? undefined : code;
  }
}
export const loanBookOf = (asset: string) => venueOf(asset).loanBook;

// ---------------------------------------------------------------- acting

/** Create the account on testnet and give it XLM for network fees. */
export async function fundAccount(address: string) {
  const response = await fetch(`https://friendbot.stellar.org?addr=${address}`);
  if (!response.ok && (await spendableXlm(address)) === undefined) throw new Error('friendbot failed');
}

export const faucet = (s: Signer, id: string) => send(token(id, s), 'faucet', { to: s.address });

export const borrow = (
  s: Signer,
  asset: string,
  collateral: bigint,
  usd: bigint,
  term_index: number,
) => send(book(venueOf(asset), s), 'borrow', { borrower: s.address, asset, collateral, usd, term_index });

export const repay = (s: Signer, loan: LoanRef, usd: bigint) =>
  send(book(venueOf(loan.asset), s), 'repay', { payer: s.address, loan_id: loan.id, usd });

export const addShares = (s: Signer, loan: LoanRef, shares: bigint) =>
  send(book(venueOf(loan.asset), s), 'add_collateral', { payer: s.address, loan_id: loan.id, shares });

export const takeShares = (s: Signer, loan: LoanRef, shares: bigint) =>
  send(book(venueOf(loan.asset), s), 'withdraw_collateral', { loan_id: loan.id, shares });

export const sellToRepay = (s: Signer, loan: LoanRef, max_shares: bigint) =>
  send(book(venueOf(loan.asset), s), 'sell_to_repay', { loan_id: loan.id, max_shares });

export const buy = (s: Signer, asset: string, usd: bigint, min_shares: bigint) =>
  send(desk(asset, s), 'buy', { buyer: s.address, asset, usd, min_shares });

export const sell = (s: Signer, asset: string, shares: bigint, min_usd: bigint) =>
  send(desk(asset, s), 'sell', { seller: s.address, asset, shares, min_usd });

export const deposit = (s: Signer, usd: bigint) =>
  send(book(contracts, s), 'deposit', { lender: s.address, usd });

/** Each pool holds its own fees; `asset` is anything that pool lends against. */
export const claimPlatformFees = (s: Signer, asset: string) =>
  send(book(venueOf(asset), s), 'claim_platform_fees', {});

export const withdraw = (s: Signer, shares: bigint) =>
  send(book(contracts, s), 'withdraw', { lender: s.address, shares });
