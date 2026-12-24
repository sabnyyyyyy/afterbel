// A stand-in for a browser wallet, for testing the website's buttons without a real one.
// The throwaway key lives only in this process. The page never sees it.
//
//   node ops/test-wallet.mjs            then, in the console of http://localhost:3100 or :3101:
//   await import('http://127.0.0.1:3199/wallet.js')
//
// The site then finds Varial and MetaMask installed, both signing with that key. Set `window.testWallet` to 'decline',
// 'other-account' or 'mainnet' to make it misbehave.

import { createServer } from 'node:http';
import { Keypair, Networks, TransactionBuilder } from '@stellar/stellar-sdk';

const PORT = 3199;
const SITES = ['http://localhost:3100', 'http://localhost:3101'];
const me = Keypair.random();
const other = Keypair.random();

const PAGE = `
const ask = (path, body) => fetch('http://127.0.0.1:${PORT}' + path, body && { method: 'POST', body: JSON.stringify(body) }).then((r) => r.json());
const { address } = await ask('/address');
window.testWallet = 'normal';
window.addEventListener('message', async ({ source, data }) => {
  if (source !== window || data?.source !== 'FREIGHTER_EXTERNAL_MSG_REQUEST') return;
  const answers = {
    REQUEST_CONNECTION_STATUS: () => ({ isConnected: true }),
    REQUEST_ALLOWED_STATUS: () => ({ isAllowed: true }),
    REQUEST_ACCESS: () => ({ publicKey: address }),
    REQUEST_PUBLIC_KEY: () => ({ publicKey: address }),
    SUBMIT_TRANSACTION: () => window.testWallet === 'decline'
      ? { signedTransaction: '', apiError: { code: -4, message: 'The user rejected this request.' } }
      : ask('/sign', { xdr: data.transactionXdr, how: window.testWallet }),
  };
  const answer = await answers[data.type]?.();
  if (answer) window.postMessage({ source: 'FREIGHTER_EXTERNAL_MSG_RESPONSE', messagedId: data.messageId, ...answer }, location.origin);
});
// The same key behind a pretend MetaMask with the Stellar Snap.
const provider = {
  async request({ method, params }) {
    if (window.testWallet === 'decline') throw { code: 4001, message: 'User rejected the request.' };
    if (method === 'wallet_requestSnaps') return params;
    if (method !== 'wallet_invokeSnap' || params.snapId !== 'npm:stellar-snap') throw { code: 4200, message: 'Unsupported' };
    const call = params.request;
    if (!call.params.testnet) throw new Error('mainnet');
    if (call.method === 'getAddress') return address;
    if (call.method === 'signTransaction') return (await ask('/sign', { xdr: call.params.transaction, how: window.testWallet })).signedTransaction;
  },
};
const announce = () => window.dispatchEvent(new CustomEvent('eip6963:announceProvider', {
  detail: { info: { rdns: 'io.metamask', name: 'MetaMask (stand-in)' }, provider },
}));
window.addEventListener('eip6963:requestProvider', announce);
announce();
export default address;
`;

const read = async (request) => {
  let text = '';
  for await (const part of request) text += part;
  return JSON.parse(text);
};

createServer(async (request, response) => {
  const { origin } = request.headers;
  if (!SITES.includes(origin)) return response.writeHead(403).end();
  response.setHeader('Access-Control-Allow-Origin', origin);
  if (request.url === '/wallet.js') {
    return response.setHeader('Content-Type', 'text/javascript').end(PAGE);
  }
  response.setHeader('Content-Type', 'application/json');
  if (request.url === '/address') return response.end(JSON.stringify({ address: me.publicKey() }));
  if (request.url === '/sign' && request.method === 'POST') {
    const { xdr, how } = await read(request);
    const network = how === 'mainnet' ? Networks.PUBLIC : Networks.TESTNET;
    const signer = how === 'other-account' ? other : me;
    const tx = TransactionBuilder.fromXDR(xdr, network);
    tx.sign(signer);
    console.log('signed', how, Buffer.from(tx.hash()).toString('hex'));
    return response.end(JSON.stringify({ signedTransaction: tx.toXDR(), signerAddress: signer.publicKey() }));
  }
  return response.writeHead(404).end();
}).listen(PORT, '127.0.0.1', () => console.log('test wallet', me.publicKey()));
