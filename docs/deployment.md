# Deployment

Stellar testnet. Tidak ada yang di mainnet. Kode wasm keempat jenis kontrak di bawah diambil kembali dari testnet pada 25 Des 2026 dan hash-nya sama dengan build lokal.

## live: harga saham asli, tenor 7 dan 30 hari

| Kontrak | Alamat | Hash wasm |
|---|---|---|
| price-guard | [`CDFN7UYNKTDSPONUJNFYHMBOYSRGVGJ3BWTC53OANXC7NNI43H6S6L2I`](https://stellar.expert/explorer/testnet/contract/CDFN7UYNKTDSPONUJNFYHMBOYSRGVGJ3BWTC53OANXC7NNI43H6S6L2I) | `0e5b2e4d…22b9` |
| stock-desk | [`CB65MASLKWYFSL3IVKXEVNV4XU4X5VYD4NUB5E6BGBCOMALQZ6KMGHTZ`](https://stellar.expert/explorer/testnet/contract/CB65MASLKWYFSL3IVKXEVNV4XU4X5VYD4NUB5E6BGBCOMALQZ6KMGHTZ) | `2cd6bba8…07d7` |
| loan-book | [`CCQNE7WWPJOELFD4IO2YUOGH5AQKUCGAWU77F7MVLD4RVKYKACMBPAHD`](https://stellar.expert/explorer/testnet/contract/CCQNE7WWPJOELFD4IO2YUOGH5AQKUCGAWU77F7MVLD4RVKYKACMBPAHD) | `c7fd1e1f…52f8` |
| tUSD | [`CAJOUQ4UEHA6TVYZ27KXIWZJMULX2R5MBZ2XU7XKZUGK7FFLWUFYBB2V`](https://stellar.expert/explorer/testnet/contract/CAJOUQ4UEHA6TVYZ27KXIWZJMULX2R5MBZ2XU7XKZUGK7FFLWUFYBB2V) | `88a12b4d…9eeb` |
| tTSLA | [`CCO7LOOI7Z7LIDQHOLBE6HCEL5CCVFLZN5UH5CB6RXO5IOQ4NRCIDWJE`](https://stellar.expert/explorer/testnet/contract/CCO7LOOI7Z7LIDQHOLBE6HCEL5CCVFLZN5UH5CB6RXO5IOQ4NRCIDWJE) | `88a12b4d…9eeb` |
| tAAPL | [`CBSH3Y2TC2PEOVLNW5OSVKENOT3WKDJTRYX6M6NF4TGWHYQEPZ7L2CMN`](https://stellar.expert/explorer/testnet/contract/CBSH3Y2TC2PEOVLNW5OSVKENOT3WKDJTRYX6M6NF4TGWHYQEPZ7L2CMN) | `88a12b4d…9eeb` |
| tSPY | [`CBLGZ3ZRZJO4VCFSR7R5IJVHP22NGY4424CK6CDOUWIIQN3TZZMOIQFL`](https://stellar.expert/explorer/testnet/contract/CBLGZ3ZRZJO4VCFSR7R5IJVHP22NGY4424CK6CDOUWIIQN3TZZMOIQFL) | `88a12b4d…9eeb` |

Kedua pool diganti 25 Des 2026 dengan perbaikan dari [pemeriksaan keamanan](security-review.md). Kontrak harga saham dan token uji tetap sama. Kontrak yang diganti: `loan-book` [`CDRKFA63SM6LKOTCVESU32ICLOXYB3YSCOSC4YZN22KOK6V726OBLN4J`](https://stellar.expert/explorer/testnet/contract/CDRKFA63SM6LKOTCVESU32ICLOXYB3YSCOSC4YZN22KOK6V726OBLN4J), dan `loan-book` XLM [`CB4NOBR3FHRZ35WWBPFCKUKVCIBC6GUD2WHBTTTRZJLMFJ76J2SQGCMM`](https://stellar.expert/explorer/testnet/contract/CB4NOBR3FHRZ35WWBPFCKUKVCIBC6GUD2WHBTTTRZJLMFJ76J2SQGCMM). Yang masih punya pinjaman terbuka hanya akun uji kita, dan keeper tetap memantaunya.

`loan-book` diganti 24 Des 2026 22:19 WIB untuk menambah bagian platform 10%. Kontrak sebelumnya, [`CCDM3KQ7AOIKLWDQD6MGYMGJDXW5YKT3IXX4DZZAZN4SQH2A2VAE7P54`](https://stellar.expert/explorer/testnet/contract/CCDM3KQ7AOIKLWDQD6MGYMGJDXW5YKT3IXX4DZZAZN4SQH2A2VAE7P54) (`35c63e2c…a915`), masih memegang pinjaman yang belum lunas dan tetap dipantau keeper, tetapi tidak tampil lagi di website.

| Saham | Pinjam, bursa buka | Pinjam, bursa tutup | Margin call | Batas keras |
|---|---|---|---|---|
| TSLA | 40% | 28% | 55% | 70% |
| AAPL | 50% | 35% | 65% | 80% |
| SPY | 60% | 45% | 73% | 85% |

Biaya 0,25% untuk 7 hari dan 1% untuk 30 hari. Angka-angka ini **asumsi**, belum dikalibrasi dengan data harga.

## live: pool XLM, harga Reflector

| Kontrak | Alamat | Hash wasm |
|---|---|---|
| reflector-guard | [`CBFK4UNZJFZL74RS7HQUF43LH5275OV55CLTRIGIV5DAJ4PE4PRPGYCV`](https://stellar.expert/explorer/testnet/contract/CBFK4UNZJFZL74RS7HQUF43LH5275OV55CLTRIGIV5DAJ4PE4PRPGYCV) | `78be8fa2…e2a2` |
| stock-desk | [`CDBAXKSUEGUVDVVDGUXX46THXADWHXPOJ22E6FJNDRNVSSLFNEGG4K2E`](https://stellar.expert/explorer/testnet/contract/CDBAXKSUEGUVDVVDGUXX46THXADWHXPOJ22E6FJNDRNVSSLFNEGG4K2E) | `2cd6bba8…07d7` |
| loan-book | [`CBGZJLKL5BXH7UIOA7WQXNJ4XG5JGOPO2V4N6KXLMUCQPK3YMWXSJ756`](https://stellar.expert/explorer/testnet/contract/CBGZJLKL5BXH7UIOA7WQXNJ4XG5JGOPO2V4N6KXLMUCQPK3YMWXSJ756) | `c7fd1e1f…52f8` |
| Reflector (bukan milik kita) | [`CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63`](https://stellar.expert/explorer/testnet/contract/CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63) | |

Pinjam sampai 35%, margin call 50%, batas keras 65%, batas total pinjaman $80.000. Harga paling lama 15 menit, dan lompatan di atas 10% menunggu putaran berikutnya. Pool diisi 100.000 tUSD oleh kita. Deploy ulang: `node ops/deploy-xlm.mjs --replace`.

## stress: harga simulasi

Alamatnya di [deployments/stress.json](../deployments/stress.json). Masa perbaikan dan tenor dipendekkan menjadi detik supaya margin call dan likuidasi bisa diuji. Jangan dipakai sebagai bukti harga pasar.

## Deploy ulang

`npm run deploy:live -- --replace` membuat salinan baru; pinjaman di salinan lama tidak ikut pindah. `--replace-book` hanya mengganti `loan-book`, sehingga saldo token uji tetap berlaku. Tambahkan `--replace-desk` untuk mengganti `stock-desk` juga. Key testnet tersimpan di keystore Stellar CLI dengan awalan `stockloan-`, di luar repository.

Keeper di salinan `live` memegang 250.000 tUSD untuk likuidasi dan menjual saham yang diterimanya lewat `stock-desk`.

Publisher harus jalan selama bursa buka: lewat GitHub Actions ([langkah](wallet-and-fees.md)), dengan laptop sebagai cadangan. Jika tidak ada harga dalam 30 menit terakhir sebelum penutupan, pinjaman baru berhenti sampai bursa buka lagi. Kalender berisi sesi sampai 31 Maret 2027 dan harus diperpanjang sesudahnya.
