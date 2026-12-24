// Explains a failed testnet transaction: `node ops/why.mjs <hash>`.
import { RPC } from './lib.mjs';

const response = await fetch(RPC, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'getTransaction',
    params: { hash: process.argv[2], xdrFormat: 'json' },
  }),
});
const { result } = await response.json();
console.log(result.status, JSON.stringify(result.resultJson ?? {}));
for (const { event } of result.diagnosticEventsJson ?? []) {
  const { topics, data } = event.body.v0;
  if (JSON.stringify(topics).includes('"error"')) console.log(JSON.stringify({ topics, data }));
}
const resources = result.envelopeJson?.tx?.tx?.ext?.v1?.resources;
if (resources) console.log({ instructions: resources.instructions, writeBytes: resources.write_bytes });
