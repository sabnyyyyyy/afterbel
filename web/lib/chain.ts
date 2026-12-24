import { contract, rpc } from '@stellar/stellar-sdk';
import { makeRoomForOthers } from '../../ops/borrow-room.mjs';
import { PASSPHRASE, RPC_URL, contracts, stocks } from './config.ts';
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
  quote: Quote;
  risk: Risk;
  principal: bigint;
  debtCap: bigint;
};
export type Market = {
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

const book = (s?: Signer) => client('loan_book', contracts.loanBook, s);
const guard = () => client('price_guard', contracts.priceGuard);
const desk = (s?: Signer) => client('stock_desk', contracts.stockDesk, s);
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
  if (method === 'borrow') makeRoomForOthers(tx, contracts.loanBook);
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
  type Config = {
    terms: Term[];
    min_fee_seconds: bigint;
    min_loan: bigint;
    max_utilization_bps: number;
    reserve_bps: number;
    platform_bps: number;
  };
  type Pool = { cash: bigint; principal: bigint; reserve: bigint; platform: bigint; shares: bigint };
  type OneMarket = { risk: Risk; principal: bigint; debt_cap: bigint };
  const [config, pool, assets, treasury, list] = await Promise.all([
    read<Config>(book(), 'config'),
    read<Pool>(book(), 'pool'),
    read<bigint>(book(), 'pool_assets'),
    read<string>(book(), 'treasury'),
    Promise.all(
      stocks.map(async (stock) => {
        const [quote, market] = await Promise.all([
          read<Quote>(guard(), 'quote', { asset: stock.token }),
          read<OneMarket>(book(), 'market', { asset: stock.token }),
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
  const [funded, usd, held, poolShares, ids] = await Promise.all([
    hasAccount(address),
    balance(contracts.testDollar),
    Promise.all(stocks.map((s) => balance(s.token))),
    read<bigint>(book(), 'shares_of', { lender: address }),
    read<bigint[]>(book(), 'loans_of', { borrower: address }),
  ]);
  const loans = await Promise.all(
    ids.map(async (loan_id) => {
      const [loan, health] = await Promise.all([
        read<Omit<Loan, 'health'>>(book(), 'loan', { loan_id }),
        read<Loan['health']>(book(), 'health', { loan_id }),
      ]);
      return { ...loan, health };
    }),
  );
  return {
    address,
    funded,
    usd,
    stocks: Object.fromEntries(stocks.map((s, i) => [s.token, held[i]])),
    poolShares,
    loans,
  };
}

async function hasAccount(address: string) {
  try {
    await new rpc.Server(RPC_URL).getAccount(address);
    return true;
  } catch (error) {
    if (/not found/i.test(String((error as Error).message))) return false;
    throw error;
  }
}

export const quoteBuy = (asset: string, usd: bigint) =>
  read<bigint>(desk(), 'quote_buy', { asset, usd });
export const quoteSell = (asset: string, shares: bigint) =>
  read<bigint>(desk(), 'quote_sell', { asset, shares });

// ---------------------------------------------------------------- acting

/** Create the account on testnet and give it XLM for network fees. */
export async function fundAccount(address: string) {
  const response = await fetch(`https://friendbot.stellar.org?addr=${address}`);
  if (!response.ok && !(await hasAccount(address))) throw new Error('network: friendbot failed');
}

export const faucet = (s: Signer, id: string) => send(token(id, s), 'faucet', { to: s.address });

export const borrow = (
  s: Signer,
  asset: string,
  collateral: bigint,
  usd: bigint,
  term_index: number,
) => send(book(s), 'borrow', { borrower: s.address, asset, collateral, usd, term_index });

export const repay = (s: Signer, loan_id: bigint, usd: bigint) =>
  send(book(s), 'repay', { payer: s.address, loan_id, usd });

export const addShares = (s: Signer, loan_id: bigint, shares: bigint) =>
  send(book(s), 'add_collateral', { payer: s.address, loan_id, shares });

export const takeShares = (s: Signer, loan_id: bigint, shares: bigint) =>
  send(book(s), 'withdraw_collateral', { loan_id, shares });

export const sellToRepay = (s: Signer, loan_id: bigint, max_shares: bigint) =>
  send(book(s), 'sell_to_repay', { loan_id, max_shares });

export const buy = (s: Signer, asset: string, usd: bigint, min_shares: bigint) =>
  send(desk(s), 'buy', { buyer: s.address, asset, usd, min_shares });

export const sell = (s: Signer, asset: string, shares: bigint, min_usd: bigint) =>
  send(desk(s), 'sell', { seller: s.address, asset, shares, min_usd });

export const deposit = (s: Signer, usd: bigint) =>
  send(book(s), 'deposit', { lender: s.address, usd });

export const claimPlatformFees = (s: Signer) => send(book(s), 'claim_platform_fees', {});

export const withdraw = (s: Signer, shares: bigint) =>
  send(book(s), 'withdraw', { lender: s.address, shares });
