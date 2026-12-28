# Working on Afterbell

Fixed-term loans against tokenized US stocks on Stellar testnet. While the US market is closed, the loan contract refuses margin calls and liquidations.

## Run it

Needs Node 22.12 or newer. No key, wallet or environment variable.

```sh
npm install
npm run dev   # http://localhost:3100, against the contracts already on testnet
```

To see it work without a wallet, open `/app/try` and follow the four steps. They send real testnet transactions from a temporary account.

## Check it

```sh
npm run test:web          # website logic
npm run test:ops          # market calendar and price shifts
npm run build:web         # types and production build
cargo test --workspace    # contracts, Rust 1.95
```

`.github/workflows/tests.yml` runs the same for every change.

## Where things are

| Path | What |
|---|---|
| `contracts/loan-book` | Pool, loans, margin calls, liquidations. `open_quote` is the market-hours rule |
| `contracts/price-guard` | Prices, their age, the market calendar, the trading clock |
| `contracts/stock-desk`, `reflector-guard`, `test-asset` | Trading, XLM prices, test tokens |
| `web/` | Website (Next.js). Read `web/AGENTS.md` before changing it |
| `ops/` | Deploy, price publisher, keeper, and the testnet runs |
| `deployments/` | Addresses. `live` uses real prices, `stress` uses simulated prices |
| `docs/` | Test record, security review, architecture. Mostly in Indonesian |

## Rules

- Testnet only. Never put a secret key in a file, a log or browser storage.
- Say what is simulated. Do not present a simulated price or an untested path as real.
- After a contract change, run `node ops/specs.mjs` so the website knows the new interface.
