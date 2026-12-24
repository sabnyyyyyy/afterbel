// Extracts contract interfaces from the built wasm for the website: `node ops/specs.mjs`.
import { writeFileSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { contract } from '@stellar/stellar-sdk';

const out = {};
for (const name of ['loan_book', 'price_guard', 'stock_desk', 'test_asset']) {
  const wasm = readFileSync(`target-wasm/wasm32v1-none/release/${name}.wasm`);
  out[name] = contract.Spec.fromWasm(wasm).entries.map((entry) => entry.toXdr('base64'));
}
writeFileSync('web/lib/specs.json', `${JSON.stringify(out, null, 1)}\n`);
