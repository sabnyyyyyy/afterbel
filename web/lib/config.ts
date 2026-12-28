import live from '../../deployments/live.json' with { type: 'json' };
import stress from '../../deployments/stress.json' with { type: 'json' };
import twins from '../../deployments/twins.json' with { type: 'json' };

export const PRODUCT = 'Afterbell';

/** `NEXT_PUBLIC_DEPLOYMENT=stress` points a local build at the simulated-price copy. */
export const SIMULATED = process.env.NEXT_PUBLIC_DEPLOYMENT === 'stress';
export const { contracts, stocks } = SIMULATED ? stress : live;
/** Loans against XLM live in a second, separate pool with prices from Reflector. */
export const xlm = SIMULATED ? undefined : live.xlm;

/** Two equal loans on the simulated-price copy. See ops/twins.mjs. */
export { twins };

export const RPC_URL =
  process.env.NEXT_PUBLIC_STELLAR_RPC_URL ?? 'https://soroban-testnet.stellar.org';
export const PASSPHRASE = 'Test SDF Network ; September 2015';

export const txUrl = (hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`;
export const contractUrl = (id: string) =>
  `https://stellar.expert/explorer/testnet/contract/${id}`;
