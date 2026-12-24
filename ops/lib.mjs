// Shared helpers for the testnet scripts.
//
// Signing keys live in the Stellar CLI keystore, outside this repository. They are read
// into memory when needed and never printed or written to a file.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Keypair, contract } from '@stellar/stellar-sdk';
import { makeRoomForOthers } from './borrow-room.mjs';

export const RPC = process.env.STELLAR_RPC_URL ?? 'https://soroban-testnet.stellar.org';
export const PASSPHRASE = 'Test SDF Network ; September 2015';
export const UNIT = 10_000_000n;
export const usd = (n) => BigInt(Math.round(n * 1e7));
export const show = (n) => (Number(n) / 1e7).toFixed(2);
export const now = () => Math.floor(Date.now() / 1000);
export const sleep = (seconds) => new Promise((r) => setTimeout(r, seconds * 1000));

export function cli(args) {
  return execFileSync('stellar', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 1 << 26,
  }).trim();
}

/** A key from the CLI keystore, or from the environment in CI. */
export function key(name) {
  const env = process.env[`KEY_${name.replaceAll('-', '_').toUpperCase()}`]?.trim();
  return Keypair.fromSecret(env ?? cli(['keys', 'secret', name]));
}

/** Create and fund a testnet key unless it already exists. */
export function ensureKey(name) {
  try {
    return cli(['keys', 'address', name]);
  } catch {
    cli(['keys', 'generate', name, '--network', 'testnet', '--fund']);
    return cli(['keys', 'address', name]);
  }
}

const file = (name) => new URL(`../deployments/${name}.json`, import.meta.url);
export const deployed = (name) => existsSync(file(name));
export const load = (name) => JSON.parse(readFileSync(file(name), 'utf8'));
export const store = (name, data) =>
  writeFileSync(file(name), `${JSON.stringify(data, null, 2)}\n`);

/** A contract client that signs with `signer`, or a read-only one without it. */
export function connect(contractId, signer) {
  const options = { contractId, rpcUrl: RPC, networkPassphrase: PASSPHRASE };
  if (signer) {
    Object.assign(options, contract.basicNodeSigner(signer, PASSPHRASE), {
      publicKey: signer.publicKey(),
    });
  }
  return contract.Client.from(options);
}

const plain = (value) => {
  if (value && typeof value.isErr === 'function') {
    if (value.isErr()) throw new Error(value.unwrapErr().message);
    return value.unwrap();
  }
  return value;
};

/** The simulated return value. Throws the simulation's own message, which names the error. */
export function outcome(tx) {
  if (tx.simulation?.error) throw new Error(tx.simulation.error);
  return plain(tx.result);
}

/** Read a value without sending a transaction. */
export const read = async (client, method, args = {}) => outcome(await client[method](args));

/** Simulate, sign, send and wait. Resolves only once the network reports success. */
export async function send(client, method, args = {}) {
  const tx = await client[method](args);
  outcome(tx);
  if (method === 'borrow') makeRoomForOthers(tx, client.options.contractId);
  const sent = await tx.signAndSend({ force: true });
  const hash = sent.sendTransactionResponse?.hash;
  if (sent.getTransactionResponse?.status !== 'SUCCESS') {
    throw new Error(`${method} did not succeed (${hash ?? 'not sent'})`);
  }
  return { hash, result: plain(sent.result) };
}

/** The contract error number behind a failed call, if there is one. */
export const errorCode = (error) => {
  const match = /Error\(Contract, #(\d+)\)/.exec(String(error?.message ?? error));
  return match ? Number(match[1]) : undefined;
};
