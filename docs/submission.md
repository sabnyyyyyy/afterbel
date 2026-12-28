# Bahan submit DoraHacks

Disusun 25 Des 2026 untuk [Stellar Hacks: Full Orbit](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail). Deadline 30 Des 2026 03:00 WIB. Dikirim pengguna 25 Des 2026: https://dorahacks.io/build/56384

## Isian singkat

| Kolom | Isi |
|---|---|
| Name | Afterbell |
| Brief description | Borrow dollars against tokenized US stocks on Stellar. While the US market is closed, your loan cannot be liquidated. |
| Category | Crypto / Web3 |
| Sub-categories | DeFi, Lending, RWA |
| Layer-1 | Stellar |
| Layer-2, appchain | Kosong, karena tidak dipakai |
| Other open source ecosystems | MetaMask, Reflector |
| Website | https://www.afterbell.web.id |
| GitHub | https://github.com/sabnyyyyyy/afterbel |
| X | https://x.com/AfterbellLoans |
| Demo video | https://x.com/AfterbellLoans/status/2136182135338029524. Ganti dengan tautan YouTube kalau sudah ada |
| Team info, contact info | Diisi pengguna sendiri |

## Details

Teks di antara dua garis di bawah ini ditempel ke kolom Details.

---

## The stock market closes. On-chain loans don't.

Picture this. You own Tesla stock as a token, and you need cash. You don't want to sell, so you borrow against it.

On Sunday night, something moves on a thin market somewhere. The exchange in New York is dark. Nobody can say what your shares are really worth, and you can't sell a single one to save yourself. But the blockchain never sleeps, and neither does the liquidation bot.

By the time the opening bell rings on Monday, your shares are gone.

US stocks trade about 32.5 of the 168 hours in a week. Loans on a blockchain run through all 168. **Afterbell is built for the other 135.5.**

![Afterbell: a stock exchange at night, with the market status under it](https://raw.githubusercontent.com/sabnyyyyyy/afterbel/main/docs/images/landing.webp)

## A loan that knows when the bell rings

Afterbell lets you borrow dollars against tokenized US stocks without selling them. The difference is that the exchange's opening hours are written into the loan contract itself.

- **When the market closes, liquidations stop.** The contract refuses them, and it refuses new margin calls too. This is a rule on Stellar, not a promise on our website.
- **A Friday margin call waits for Monday.** You get at least 24 hours, and at least 2 of them must be trading hours. A call on Friday at 3 PM New York time lasts until Monday at 10:30 AM.
- **You lose as little as possible.** If time does run out on a falling price, only enough is repaid to make the loan healthy again. The other shares stay with you.
- **The way out is never locked.** Repaying and adding shares work at any hour, even when there is no price at all.

It is a fair deal for lenders too. While the market is closed, new loans are smaller: 28% of the value of TSLA instead of 40%. The weekend's risk is covered when a loan is made, not taken from the borrower at midnight.

There is one exception, and we would rather you hear it from us: in a steep fall, a loan past its hard limit (70% on TSLA) can be liquidated without the 24 hours. Even then, only while the market is open and the price is fresh.

![A margin call on Friday at 3 PM lasts until Monday at 10:30 AM New York time](https://raw.githubusercontent.com/sabnyyyyyy/afterbel/main/docs/images/margin-call.webp)

## Try it yourself

**No wallet needed.** Open https://www.afterbell.web.id/app/try and choose "Start with a test account". In about a minute you open a real testnet loan, ask the contract to liquidate it, and repay it. Every transaction has a link.

On the same page are two equal loans that fell far past their limit in the same drop (simulated price). One was liquidated while the market was open. For the other, the bell rang first. Ask the contract to take it, and it refuses.

You can also connect your own wallet on Stellar testnet. Or [watch the demo](https://x.com/AfterbellLoans/status/2136182135338029524) (2 min 20 s).

**No need to wait for the opening bell.** Afterbell also lends against XLM, around the clock, at a live price from Reflector. XLM never closes, so those loans have lower limits and no weekend protection.

## How it uses Stellar

- Three Soroban contracts in Rust: prices with a trading calendar, loans with a lending pool, and a trading desk.
- Reflector's oracle for XLM prices.
- Stellar Wallets Kit. Loans were opened and repaid with a real MetaMask wallet through the Stellar Snap.
- One signature opens a loan: shares go in and dollars come out in the same transaction.

## Proof on testnet

- XLM loan from a real wallet: [borrow](https://stellar.expert/explorer/testnet/tx/a66317b7c4375ccf07a0865e09be7f8a49d3b8541758283232df896a2244f1ba), [repay](https://stellar.expert/explorer/testnet/tx/1631d0396ef560c15ee1eb3e23e30d1d4b3087b5602e32b0a2a2d963876cfe34)
- TSLA loan with the market closed, from a script: [borrow](https://stellar.expert/explorer/testnet/tx/2d222409b9eadf073fae1a737cb1ca00d59cffaa42b4374e8390f378878cdfb5), [repay](https://stellar.expert/explorer/testnet/tx/2c35aea36f14afe2accec64e0cc0205f5944a38ad488957644c03f860561b0eb)
- Margin call and fix, simulated prices: [call](https://stellar.expert/explorer/testnet/tx/d636fabe4e36ed155488110af4d638b88f4158a351ddf407ea84ad69392e7f23), [fix](https://stellar.expert/explorer/testnet/tx/80a7eca7beeda1ad4e97cc4369eabd65fd78a673cd0241ff76308f6a8972f679)
- Partial liquidation, simulated prices: [liquidation](https://stellar.expert/explorer/testnet/tx/929b4298c35a4326c6bebc869f3a42a6a5f64f8b9a4b325ea28106965b08e9b6)

Contracts:

- Stock loans: `CCQNE7WWPJOELFD4IO2YUOGH5AQKUCGAWU77F7MVLD4RVKYKACMBPAHD`
- Stock prices: `CDFN7UYNKTDSPONUJNFYHMBOYSRGVGJ3BWTC53OANXC7NNI43H6S6L2I`
- Stock desk: `CB65MASLKWYFSL3IVKXEVNV4XU4X5VYD4NUB5E6BGBCOMALQZ6KMGHTZ`
- XLM loans: `CBGZJLKL5BXH7UIOA7WQXNJ4XG5JGOPO2V4N6KXLMUCQPK3YMWXSJ756`

## What is real and what is not

- The contracts and transactions are real, on testnet. The stocks and dollars are test tokens with no value and no shareholder rights.
- Stock prices are real quotes from an unofficial Yahoo Finance endpoint, published by one key we control. XLM prices come from Reflector.
- Margin calls and liquidations were run on a separate copy with simulated prices and shorter times.
- The contracts have not been independently audited. Our own review and the open risks are in the repository.

## Business model

Borrowers pay a fee known up front: 0.25% for 7 days or 1% for 30 days. Lenders receive 80%, a loss reserve 10%, and Afterbell 10%. These numbers are our assumptions and have not been tested with users.

## How to run

Node 22.12 or newer: `npm install`, then `npm run dev`, and open http://localhost:3100. The README has the tests, the contract build and every address.

---

## Catatan presentasi

Nilai resmi: working product 30, innovation 25, market fit 25, code quality 20 ([Rules](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules) §5, dibaca 24 Des).

| Kriteria | Yang ditunjukkan |
|---|---|
| Working product | `/app/try`: pinjam dan lunasi tanpa wallet, transaksi asli |
| Innovation | Pinjaman kembar di `/app/try`: kontrak menolak likuidasi setelah bel tutup. Contoh margin call Jumat sampai Senin di halaman depan. Aturannya ada di kontrak, bukan di website |
| Market fit | 32,5 dari 168 jam, dan token saham yang sedikit dipakai sebagai jaminan. Akui bahwa belum ada wawancara pengguna |
| Code quality | Tes yang jalan otomatis di GitHub, [pemeriksaan keamanan](security-review.md), dan [catatan uji](transaction-test-plan.md) |

Kalau ditanya **"bedanya dengan swap?"**: swap menjual asetnya. Di sini aset hanya dititip dan kembali setelah utang lunas, seperti gadai emas.

## Risiko yang masih ada saat submit

- Satu kunci menentukan harga saham, dan satu kunci admin mengatur batas pinjaman baru. Hanya layak untuk testnet.
- Keeper berjalan lewat jadwal GitHub Actions. Diminta tiap 15 menit, nyatanya sekitar tiap 4–7 jam, paling lama 10,6 jam. Siapa pun juga bisa memanggil margin call.
- Jadwal otomatis harga saham di GitHub sering terlambat. 28 Des menyala sendiri, tetapi baru tiga jam setelah bursa buka. Bisa dimulai manual sebelum bursa buka.
- Pinjaman saham di kontrak terbaru belum dicoba dengan MetaMask.
- Nama Afterbell belum dicek mereknya.
