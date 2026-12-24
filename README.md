# Afterbell

Borrow test dollars against tokenized US stocks for a fixed term. While the US market is closed, a loan can always be repaid or topped up, and it cannot be liquidated.

**Status, 24 December 2026:** contracts, scripts and website work on testnet. Every button is tested in a browser with a stand-in wallet; a real MetaMask wallet has signed the first transactions, but not a loan yet. Not audited.

## The problem

Stocks trade about 6.5 hours a day. Loans on a blockchain run all day. A borrower can be liquidated on a Sunday, when there is no market in which to check the price or sell a share.

## How a loan works

1. Deposit test stock, borrow test dollars for 7 or 30 days. The fee is known up front.
2. If the loan gets too close to its limit, anyone can start a margin call. The borrower gets 24 hours, of which at least 2 must be market hours, to repay or add shares.
3. If nothing happens, a liquidator repays only enough to make the loan healthy again. The rest of the shares stay with the borrower.
4. In a steep fall the cure period is skipped, but only while the market is open and the price is fresh.

Lenders fund a shared pool and earn 80% of the fees. The other 20% is a reserve that absorbs losses first.

## What is real and what is a stand-in

| Part | State |
|---|---|
| Contracts and transactions | Real, on Stellar testnet |
| Stocks and dollars | Test tokens from a faucet, worth nothing |
| Stock prices | Real quotes from Yahoo Finance, published by one key we control |
| Margin call and liquidation evidence | Real transactions on a **separate deployment with simulated prices** |
| Website | Reads live testnet data. Its buttons are tested on testnet with a stand-in wallet and simulated prices. With a real wallet, only getting test funds is tested so far |
| Hero scene | Rendered in Blender from `design/hero.py`, animated by `web/components/hero-motion.ts` |

## Run it

Needs Rust 1.95 with `wasm32v1-none`, Stellar CLI 30 and Node 22.12 or newer.

```sh
npm install
cargo test --workspace
npm run test:ops
npm run test:web
CARGO_TARGET_DIR=target-wasm stellar contract build --optimize
```

Website, at http://localhost:3100:

```sh
npm run dev
```

Scripts for testnet:

| Command | What it does |
|---|---|
| `npm run deploy:live` | Deploys a new copy. Creates and funds testnet keys in the Stellar CLI keystore |
| `npm run prices -- --watch` | Publishes stock prices every five minutes |
| `npm run keeper -- --watch` | Starts margin calls and liquidates when allowed |
| `npm run deploy:stress`, `npm run stress` | Deploys the simulated-price copy and runs every loan ending on it |
| `npm run test:web-flow` | Runs the website's own transaction code on the simulated-price copy |
| `node ops/live-flow.mjs open`, then `closed` | Runs the same code with real stock prices, waiting for the US market to open or close |
| `npm run test:wallet` | Stand-in wallet for clicking through the website without a real one |
| `node ops/dev-simulated.mjs` | Serves the website against the simulated-price copy, port 3101 |
| `bash design/render.sh` | Renders the hero images again |
| `node ops/why.mjs <hash>` | Explains a failed transaction |

`STELLAR_RPC_URL` is optional. No secret belongs in this repository.

## Documents

[Product](docs/product-and-business.md) · [User flows](docs/user-flows.md) · [Architecture](docs/architecture.md) · [Features](docs/feature-matrix.md) · [Roadmap](docs/roadmap.md) · [Transaction tests](docs/transaction-test-plan.md) · [Deployment](docs/deployment.md) · [Research](docs/research-and-sources.md) · [Design references](docs/ui-references.md) · [Handoff](docs/handoff.md)
