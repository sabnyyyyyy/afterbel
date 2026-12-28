<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
  <img src="docs/images/logo-light.svg" alt="Afterbell" width="420">
</picture>

### Borrow against your stocks. Sleep when the market does.

Fixed-term loans against tokenized US stocks on Stellar.<br>
While the US market is closed, your loan cannot be liquidated.

**[Try it without a wallet](https://www.afterbell.web.id/app/try)** · **[Watch the demo](https://x.com/AfterbellLoans/status/2136182135338029524)** · [The problem](#the-problem) · [The solution](#the-solution) · [User flow](#user-flow) · [Website guide](#website-guide) · [Check it yourself](#check-it-yourself) · [Proof on testnet](#proof-on-testnet) · [How to run](#how-to-run)

<img src="docs/images/landing.webp" alt="The Afterbell landing page: a stock exchange at night, with the market status under it" width="860">

[![Tests](https://github.com/sabnyyyyyy/afterbel/actions/workflows/tests.yml/badge.svg)](https://github.com/sabnyyyyyy/afterbel/actions/workflows/tests.yml)

</div>

> **Status, 29 December 2026.** Runs on Stellar **testnet** with test tokens that are worth nothing. Built for Stellar Hacks: Full Orbit. Not audited. See [what is real and what is not](#what-is-real-and-what-is-not).

## What it is

Afterbell lets someone who holds tokenized stock get dollars without selling it. They lock shares in a contract, receive dollars from a shared pool, and get the shares back when they repay.

It has three parts that work together:

- **Loans** for 7 or 30 days, with the fee known up front.
- **Loans against XLM**, at any hour, from a separate pool with prices from [Reflector](https://developers.stellar.org/docs/data/oracles/oracle-providers). XLM has no closing bell, so these loans have no weekend protection.
- **A lending pool** where others deposit dollars and earn the fees.
- **A trading desk** to buy and sell the test shares, settled on Stellar in one transaction. A borrower can also sell just enough shares to close a loan.

## The problem

US stocks trade about [32.5 of the 168 hours in a week](https://www.redstone.finance/research/tokenized-stocks-2026/). Loans on a blockchain run through all 168.

That gap hurts everyone:

- **Borrowers** can be liquidated on a Sunday, when there is no market in which to check the price, and at a moment when they cannot sell a share to fix it.
- **Lenders** depend on a price that may be days old. Pools that insist on fresh prices, such as Blend v2, which [refuses prices older than 24 hours](https://github.com/blend-capital/blend-contracts-v2/blob/main/pool/src/pool/pool.rs), would stop every weekend if they were fed raw stock prices.
- **The assets sit idle.** About [$3.17 billion of tokenized stock exists across chains, and only about 2.6% of it is used as collateral](https://www.redstone.finance/research/tokenized-stocks-2026/) (RedStone, 28 September 2026).

## The solution

Afterbell makes the stock market's opening hours part of the loan contract.

| When | What the contract does |
|---|---|
| Market open, price fresh | Lends up to 40% of value on TSLA, 50% on AAPL, 60% on SPY |
| Market closed | Lends less: 28%, 35% and 45%. **No margin calls and no liquidations** |
| A loan gets too close to its limit | A margin call gives the borrower at least 24 hours, and at least 2 of them must be trading hours |
| Time runs out | Only enough is repaid to make the loan healthy again. The other shares stay with the borrower |
| Any time, with or without a price | Repaying and adding shares always work |

A margin call on Friday afternoon therefore lasts until Monday morning. The weekend cannot use up the borrower's chance.

<div align="center">
<img src="docs/images/margin-call.webp" alt="A margin call on Friday at 3 PM lasts until Monday at 10:30 AM New York time" width="760">
</div>

## What is new

1. **A margin call that knows the trading calendar.** The contract counts seconds of open market, not only seconds. Closing time stops the clock.
2. **Closed means closed.** Liquidation needs an open market and a fresh price. This is enforced in the contract, not in the website.
3. **Waiting does not shrink your collateral.** The last closing price counts in full over a closure, for up to five days. The risk is covered by lending less while the market is closed.
4. **Sudden prices are held, not trusted.** A jump of more than 10% waits for a second observation at least 60 seconds later. New loans and liquidations stop until then. The contract never stores a made-up price in between.
5. **Sell just enough.** A borrower can close a loan in one transaction by selling only the shares that cover the debt.
6. **Terms cannot change under you.** Each loan carries its own copy of the risk limits. The contracts have no upgrade function, and the admin cannot stop repayments.

There is one exception to the 24 hours. In a steep fall, a loan past its hard limit (70% on TSLA) can be liquidated without the waiting time, but still only while the market is open and the price is fresh.

## User flow

### Borrowing

```mermaid
flowchart TD
  A[Connect a wallet on testnet] --> B[Get test dollars and test shares]
  B --> C[Choose stock, shares and 7 or 30 days]
  C --> D{Usable price and<br>enough shares?}
  D -- no --> C
  D -- yes --> E[Sign once:<br>shares go in, dollars come out]
  E --> F{Close the loan}
  F -- repay dollars --> G[All shares come back]
  F -- sell just enough --> H[Debt is paid,<br>the other shares come back]
```

### When the price falls

```mermaid
flowchart TD
  A[Loan passes its limit, or is overdue] --> B[Anyone starts a margin call<br>while the market is open]
  B --> C{Fixed in time?}
  C -- repay, add shares,<br>or the price recovers --> D[The margin call ends]
  C -- 24 hours and 2 trading<br>hours have passed --> E[Liquidation, market open only]
  E -- too close to the limit --> F[Part of the loan is repaid,<br>the rest continues]
  E -- overdue --> G[The debt is closed,<br>remaining shares go back]
```

An overdue loan can only be fixed by repaying it in full.

### An example

You lock 2 TSLA shares worth $788.04 and borrow $200 for 7 days.

| Step | Amount |
|---|---|
| You receive | $200.00 |
| Fee for 7 days (0.25%) | $0.50 |
| You repay at the end | $200.50 |
| A margin call can start if TSLA falls to | $182.27, which is 54% lower |

Of the fee, 80% goes to lenders, 10% to a reserve that absorbs losses first, and 10% to Afterbell. That last part is how the platform earns money: the borrower pays nothing extra, and the contract can send it only to the platform's own address.

## Website guide

| Page | Path | What you do there |
|---|---|---|
| Landing | `/` | Estimate a loan and see how a margin call plays out over a weekend |
| Try | `/app/try` | Borrow and repay with a temporary test account, and ask the contract to liquidate a loan |
| Overview | `/app` | See what you owe or could borrow, what you hold, trading hours for the next 7 days, and the most urgent thing to do |
| Borrow | `/app/borrow` | Open a loan. Shows the fee, due date, and the prices that would cause trouble |
| Loans | `/app/loans` | See what to repay or add to end a margin call. Repay, add shares, take shares out, sell to close, put the deadline in your calendar, or ask the contract whether anyone could liquidate the loan now |
| Trade | `/app/trade` | Buy or sell test shares |
| Lend | `/app/lend` | Deposit dollars in the pool or withdraw them |

Add `?address=G…` to any app page to look at an account without a wallet.

**Overview**

<img src="docs/images/overview.webp" alt="Overview page with debt, shares, trading hours and stock prices" width="860">

**Borrow.** Without a usable price the page says so, and the contract refuses the loan.

<img src="docs/images/borrow.webp" alt="Borrow page with the loan's fee, due date and price limits" width="860">

**Trade and Lend**

| Trade | Lend |
|---|---|
| <img src="docs/images/trade.webp" alt="Trade page"> | <img src="docs/images/lend.webp" alt="Lend page"> |

**On a phone**

<img src="docs/images/landing-phone.webp" alt="Landing page on a phone" width="260"> <img src="docs/images/borrow-phone.webp" alt="Borrow page on a phone" width="260">

### Try it without a wallet

Open https://www.afterbell.web.id/app/try and choose **Start with a test account**. The page creates a testnet key, keeps it in memory only, and takes free test money. From there you open a real loan, ask the contract to liquidate it, and repay. It takes about a minute. The account is gone when the page reloads.

<img src="docs/images/try.webp" alt="The try page: four steps on the left, two equal loans on the right, and the contract refusing to liquidate one of them" width="860">

### With your own wallet

1. Open https://www.afterbell.web.id/app, or start the website yourself as shown in [How to run](#how-to-run).
2. Choose **Connect wallet**. Use Varial (formerly Freighter) set to testnet, or MetaMask.
3. Under **Test funds**, get testnet XLM, then test dollars, then TSLA shares.
4. Open **Borrow**, enter shares and dollars, and sign.
5. Open **Loans** and choose **Max**, then **Repay**. Your shares come back.

New loans need a stock price from the current or last session. Repaying does not.

**MetaMask:** its built-in Stellar support [refuses testnet](https://github.com/MetaMask/connect-stellar/issues/19), so the website asks to add the [Stellar Snap](https://snaps.metamask.io/snap/npm/stellar-snap/), made by a third party. The Snap has its own Stellar address. Use it for test funds only.

### When something goes wrong

| What happens | What the website does |
|---|---|
| You decline in the wallet | Says that nothing was sent |
| The wallet signs for another account or network | Refuses the signature before sending it |
| Stellar is slow to confirm | Asks you to check your loans before trying again, with a link to the transaction |
| There is no fresh price | Turns off new loans and trades. Repaying still works |
| The pool is short of cash | Says how much a lender can withdraw now |

## How it is built

```mermaid
flowchart LR
  Y[Yahoo Finance quotes] --> P[Price publisher]
  P -- signs --> G[price-guard]
  K[Keeper] -- margin calls,<br>liquidations --> L[loan-book]
  W[Website and wallet] --> L
  W --> D[stock-desk]
  L --> G
  D --> G
  L -- sell to repay --> D
  L --- T[test-asset:<br>dollars and shares]
  D --- T
  R[Reflector oracle] --> RG[reflector-guard]
  RG --> X[loan-book and stock-desk,<br>second copy for XLM]
  W --> X
  K --> X
```

| Contract | Job | Testnet address |
|---|---|---|
| `loan-book` | Pool, loans, margin calls, liquidations | [`CCQNE7WW…BPAHD`](https://stellar.expert/explorer/testnet/contract/CCQNE7WWPJOELFD4IO2YUOGH5AQKUCGAWU77F7MVLD4RVKYKACMBPAHD) |
| `price-guard` | Prices, their age, the market calendar, the trading clock | [`CDFN7UYN…S6L2I`](https://stellar.expert/explorer/testnet/contract/CDFN7UYNKTDSPONUJNFYHMBOYSRGVGJ3BWTC53OANXC7NNI43H6S6L2I) |
| `stock-desk` | Buys and sells test shares | [`CB65MASL…MGHTZ`](https://stellar.expert/explorer/testnet/contract/CB65MASLKWYFSL3IVKXEVNV4XU4X5VYD4NUB5E6BGBCOMALQZ6KMGHTZ) |
| `reflector-guard` | Reads XLM's price from Reflector and refuses old or jumping prices | [`CBFK4UNZ…PGYCV`](https://stellar.expert/explorer/testnet/contract/CBFK4UNZJFZL74RS7HQUF43LH5275OV55CLTRIGIV5DAJ4PE4PRPGYCV) |
| `loan-book` for XLM | The same contract, with its own money | [`CBGZJLKL…SJ756`](https://stellar.expert/explorer/testnet/contract/CBGZJLKL5BXH7UIOA7WQXNJ4XG5JGOPO2V4N6KXLMUCQPK3YMWXSJ756) |
| `test-asset` | Test dollars and shares, with a faucet | [All addresses](docs/deployment.md) |

The contracts are written in Rust with `soroban-sdk` 28 and OpenZeppelin's Stellar token library. The website uses Next.js 16, the Stellar SDK and Stellar Wallets Kit. The street in the hero was modelled and rendered in Blender by [`design/hero.py`](design/hero.py), then animated in the browser.

## Check it yourself

| Claim | How to check it |
|---|---|
| A loan opens and closes on testnet | Follow the four steps on [the try page](https://www.afterbell.web.id/app/try). Each transaction has a link |
| The contract, not the website, refuses to liquidate while the market is closed | On the same page, ask about loan 13. It is past the limit where its twin, loan 12, [was liquidated](https://stellar.expert/explorer/testnet/tx/cf844d16002a5b17ead6c3336726fe556629fb15f4297c3efb81b6e1747c3368), but the market closed first. The answer is contract error 8 |
| The rule in code | [`open_quote`](contracts/loan-book/src/lib.rs) runs before every margin call and liquidation |
| The tests pass | [The Tests workflow](.github/workflows/tests.yml) runs the 46 contract tests, the website and script tests, and the build for each change |
| You can run it | [How to run](#how-to-run) needs two commands and no key |

## Proof on testnet

| What | Result |
|---|---|
| Two equal loans in the same fall to $58 (simulated prices): one liquidated while the market was open, the other refused after it closed | [Loan 12](https://stellar.expert/explorer/testnet/tx/5b6a8f217a03539d01280253d0fd0a8e35550b64dd8185a888a271f03236d4b2), [its liquidation](https://stellar.expert/explorer/testnet/tx/cf844d16002a5b17ead6c3336726fe556629fb15f4297c3efb81b6e1747c3368), [loan 13](https://stellar.expert/explorer/testnet/tx/7c21679cb222af50e95ad30ae42ea2879036d94d48373f67dcae22f277194e84) |
| Without a wallet, on the website: 170 test dollars against 2 TSLA test shares at the real closing price, then repaid | [Borrow](https://stellar.expert/explorer/testnet/tx/9d7d0b7e69d39f04c3b9476683e605c0527f8aa317b6811d3a84ed7d2344ec6b), [repay](https://stellar.expert/explorer/testnet/tx/cbc82f0323472a33366cd2e1c29b8fdb795071b27ec1207c74e54e57dfe4ab02) |
| A loan at a real TSLA price from a MetaMask wallet: 2 test shares in, 250 test dollars out, repaid 85 seconds later (on the previous loan contract, before the platform share) | [Borrow](https://stellar.expert/explorer/testnet/tx/e83c3ce28c7386d4c3e67c41742d825e12a567f0b3cde6979a13ff74620d5c35), [repay](https://stellar.expert/explorer/testnet/tx/84891eb930f15e4c83f336768e0611da486ad45eacad6610ef74eee778a93b33) |
| The full loan test at a real TSLA price, from a script | [Borrow](https://stellar.expert/explorer/testnet/tx/49c1c085dae36448e694074c9503272a2c88918defe61d5ab656fec0ad9250e4), [repay](https://stellar.expert/explorer/testnet/tx/344661dfeb324de56cd98e306c113acf3c1df79b75c8858a20b55d461ae91c46) |
| Afterbell's 10% of that loan's fee, sent to its treasury address | [Claim](https://stellar.expert/explorer/testnet/tx/222ec0c4534629f2172c63806613f60fb692b5b4208b6187075d17298fd476e8) |
| With the market closed for Christmas: a new stock loan at the lower limit, and its repayment. A margin call and a liquidation were refused | [Borrow](https://stellar.expert/explorer/testnet/tx/2d222409b9eadf073fae1a737cb1ca00d59cffaa42b4374e8390f378878cdfb5), [repay](https://stellar.expert/explorer/testnet/tx/2c35aea36f14afe2accec64e0cc0205f5944a38ad488957644c03f860561b0eb) |
| An XLM loan during the same closure | [Borrow](https://stellar.expert/explorer/testnet/tx/12103e2fad1bd96d020b4927ae04260f6429dbf8b238cd37215452524c0faaf5) |
| A loan against 2,000 XLM at Reflector's live price, repaid in full, and one closed by selling just enough XLM | [Borrow](https://stellar.expert/explorer/testnet/tx/98742c88708472fddc9fe775f1c406bee142c70b304fb23ccb86ed6bb54f72f4), [repay](https://stellar.expert/explorer/testnet/tx/20a705fe275c9e7f4045dd5524c4d46104593044305f09590a25e1d8a3f62a8d), [sell to close](https://stellar.expert/explorer/testnet/tx/a0cf2f6f3f8ef469e5eba0b66c758f920a47ebc4781d1b6cce861ec805da0e73) |
| From the same MetaMask wallet, on the current XLM pool: 1,000 XLM in, 41.16 test dollars out, repaid 15 seconds later | [Borrow](https://stellar.expert/explorer/testnet/tx/a66317b7c4375ccf07a0865e09be7f8a49d3b8541758283232df896a2244f1ba), [repay](https://stellar.expert/explorer/testnet/tx/1631d0396ef560c15ee1eb3e23e30d1d4b3087b5602e32b0a2a2d963876cfe34) |
| First transactions from a real MetaMask wallet | [Test dollars](https://stellar.expert/explorer/testnet/tx/457802f1a92267769a6753ad69b71daf0907d004c6a630b69a871e36f3983b2e), [TSLA test shares](https://stellar.expert/explorer/testnet/tx/caacc615963982035c99ffa9d2092bed17f2dd80e330211777c209f0ce33cc8b) |
| Margin call, then a fix with more shares (simulated prices) | [Call](https://stellar.expert/explorer/testnet/tx/d636fabe4e36ed155488110af4d638b88f4158a351ddf407ea84ad69392e7f23), [fix](https://stellar.expert/explorer/testnet/tx/80a7eca7beeda1ad4e97cc4369eabd65fd78a673cd0241ff76308f6a8972f679) |
| Partial liquidation; the borrower keeps 38.49 of 60 shares (simulated prices) | [Liquidation](https://stellar.expert/explorer/testnet/tx/929b4298c35a4326c6bebc869f3a42a6a5f64f8b9a4b325ea28106965b08e9b6) |
| A sudden price is held (simulated prices) | [Held price](https://stellar.expert/explorer/testnet/tx/bbde6b3fc7405db219392798475c6df6d5f8f6542afecf588af519392ba296d0) |

Every transaction, including the refused ones, is in [the test record](docs/transaction-test-plan.md).

## What is real and what is not

| Part | State |
|---|---|
| Contracts and transactions | Real, on Stellar testnet |
| Stocks and dollars | Test tokens from a faucet. They are not stock and carry no rights |
| Stock prices | Real quotes from an unofficial Yahoo Finance endpoint, published by one key we control |
| XLM price | Real, from Reflector's testnet oracle. We cannot change it |
| Margin calls and liquidations | Real transactions, on a **separate copy with simulated prices** and shorter times |
| Loan with real stock prices | Tested on 24 December 2026, and on 28 December on the current contracts, while the US market was open: borrow, add shares, repay, buy and sell |
| Test account without a wallet | A real testnet account and real transactions. The key exists only in the open page, so it is for test money only |
| Real wallet | Loans against TSLA and against XLM were opened and repaid with MetaMask. Other wallets are **not tested yet** |

Known limits:

- One publisher and one admin key are only acceptable on testnet. A wrong price from the publisher could hurt users.
- Loan limits and fees are our assumptions. They are not calibrated on price history.
- If a stock falls faster than loans can be reduced, the reserve pays first and lenders share the rest of the loss.
- One key sets all stock prices, and its thief could fake them. Real money would need several independent sources. This and other open risks are in the [security review](docs/security-review.md), which was not an independent audit.
- Stock prices are published by a [GitHub workflow](.github/workflows/prices.yml) while the market is open, and GitHub may start it late: on 28 December the first price came three hours after the opening bell. Without a fresh price, new stock loans have to wait. The keeper, which starts margin calls and liquidations, is a [second workflow](.github/workflows/keeper.yml). We ask GitHub to start it every 15 minutes, but from 25 to 28 December it ran about every 4 to 7 hours, and once more than 10 hours passed. Anyone else can make the same calls at any time. XLM loans do not need the publisher.
- The XLM pool is funded by us and takes no deposits yet. Margin calls and liquidations have not been run on it; its loan contract is the same code that was tested with simulated prices.

## How to run

Needs Node 22.12 or newer. This starts the website against the contracts already on testnet, at http://localhost:3100:

```sh
npm install
npm run dev
```

Then open http://localhost:3100/app/try to use it without a wallet.

Tests, and building the contracts, which also needs Rust 1.95 with `wasm32v1-none` and Stellar CLI 30:

```sh
npm run test:web
npm run test:ops
cargo test --workspace
CARGO_TARGET_DIR=target-wasm stellar contract build --optimize
```

<details>
<summary>All testnet scripts</summary>

| Command | What it does |
|---|---|
| `npm run deploy:live` | Deploys a new copy. Creates and funds testnet keys in the Stellar CLI keystore |
| `node ops/deploy.mjs live --replace-book` | Deploys only a new loan contract and keeps prices, tokens and the desk |
| `npm run prices -- --watch` | Publishes stock prices every five minutes. [A GitHub workflow](.github/workflows/prices.yml) can do this while the market is open |
| `npm run keeper` | Looks at every loan once, starts margin calls and liquidates when allowed. `-- --watch` repeats it every minute. [A GitHub workflow](.github/workflows/keeper.yml) can do this |
| `npm run deploy:stress`, `npm run stress` | Deploys the simulated-price copy and runs every loan ending on it |
| `node ops/twins.mjs` | Opens the two equal loans shown on the try page. Takes five minutes, on the simulated-price copy |
| `node ops/deploy-xlm.mjs`, `node ops/xlm-flow.mjs` | Deploys the XLM pool, and tests its loans with the live price |
| `npm run test:web-flow` | Runs the website's own transaction code on the simulated-price copy |
| `node ops/live-flow.mjs open`, then `closed` | Runs the same code with real stock prices, waiting for the US market to open or close |
| `npm run test:wallet` | Stand-in wallet for clicking through the website without a real one |
| `node ops/dev-simulated.mjs` | Serves the website against the simulated-price copy, port 3101 |
| `node design/screenshots.mjs` | Takes the pictures in this README again |
| `bash design/render.sh`, `node design/logo.mjs` | Makes the hero images and the logo again |
| `node ops/why.mjs <hash>` | Explains a failed transaction |

</details>

`STELLAR_RPC_URL` is optional. Signing keys stay in the Stellar CLI keystore, and no secret belongs in this repository.

## Documents

Most of these are in Indonesian.

[Product](docs/product-and-business.md) · [User flows](docs/user-flows.md) · [Architecture](docs/architecture.md) · [Features](docs/feature-matrix.md) · [Roadmap](docs/roadmap.md) · [Test record](docs/transaction-test-plan.md) · [Deployment](docs/deployment.md) · [Wallets and fees](docs/wallet-and-fees.md) · [Research](docs/research-and-sources.md) · [Design references](docs/ui-references.md) · [Handoff](docs/handoff.md)

## License

The code in this repository is under the [MIT License](LICENSE). Packages it installs keep their own licenses. Two are worth knowing:

- The LOBSTR wallet package, which comes with Stellar Wallets Kit and is part of the built website, is under GPL-3.0.
- [Remotion](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md), used only to make the demo video, has its own license.

---

Afterbell is a hackathon prototype. Nothing here is an offer or financial advice.
