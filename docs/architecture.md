# Arsitektur

```mermaid
flowchart LR
  Y[Yahoo Finance] --> P[ops/publish-prices]
  P -->|tanda tangan publisher| G[price-guard]
  K[ops/keeper] --> L[loan-book]
  W[Website] --> L
  W --> D[stock-desk]
  L --> G
  D --> G
  L -->|jual untuk melunasi| D
  L --- T[test-asset: tUSD dan saham uji]
  D --- T
```

| Kontrak | Tugas |
|---|---|
| `price-guard` | Harga, umur harga, kalender bursa, penghitung waktu bursa buka |
| `reflector-guard` | Harga XLM dari Reflector, dengan antarmuka yang sama seperti `price-guard`. Tanpa admin |
| `loan-book` | Pool lender, pinjaman, margin call, likuidasi |
| `stock-desk` | Jual beli saham uji dari persediaan sendiri |
| `test-asset` | Token SEP-41 (OpenZeppelin) dengan faucet |

## Keputusan

- **soroban-sdk 28, bukan 30.** `stellar-tokens` 0.8.0 dari OpenZeppelin memakai SDK 28; dua versi SDK membuat tipe tidak cocok.
- **Waktu saja tidak menurunkan nilai jaminan.** Harga penutupan dipakai penuh sampai lima hari. Risikonya ditutup dengan batas pinjam yang lebih rendah saat bursa tutup.
- **Lompatan harga ditahan, tidak dipotong.** Kontrak tidak pernah menyimpan angka yang bukan pengamatan.
- **Batas risiko disalin ke tiap pinjaman.** Admin tidak bisa mengubah pinjaman yang berjalan. Kontrak tidak punya fungsi upgrade.
- **Biaya dibagi 80% lender, 10% cadangan, 10% platform.** Bagian platform dicatat terpisah, tidak dipinjamkan, dan tidak menanggung kerugian. `claim_platform_fees` bisa dipanggil siapa pun tetapi hanya mengirim ke alamat `treasury`. Cadangan turun dari 20%, jadi lebih lambat terkumpul. Pembanding: Aave memakai konsep serupa, dengan [satu reserve di Avalanche 10%](https://dash.tools.aave.com/reserve/43114-0xb97ef9ef8734c71904d8002f8b6bc66dd9c48a6e-aave-v3/) dan [usulan 25% ke 30% untuk USDC.e](https://governance.aave.com/t/arfc-increase-bridged-usdc-reserve-factor-across-all-deployments/17787/5) (dibaca lewat hasil pencarian 24 Des 2026).
- **XLM memakai pool kedua yang terpisah.** Sumber harga di `loan-book` dikunci saat deploy, dan pemisahan ini membuat kerugian pinjaman XLM tidak pernah sampai ke lender pool saham. Nomor pinjaman kedua pool bisa sama, jadi website selalu menentukan kontrak dari aset jaminannya.
- **Gangguan Reflector tidak menggagalkan pelunasan.** `reflector-guard` menangkap kegagalan panggilan dan menjawab "harga tidak layak", sehingga hanya pinjaman baru dan likuidasi yang berhenti.
- **Biaya sampai ke lender bertahap selama 7 hari**, supaya orang tidak bisa masuk sesaat sebelum pelunasan dan mengambil biayanya.
- **Pembayaran menarik jumlah yang ditandatangani, lalu mengembalikan sisanya.** Utang bertambah tiap detik, jadi transfer sejumlah utang persis akan ditolak karena tidak cocok dengan tanda tangan. Ditemukan di testnet, bukan di unit test.
- **Klien mendaftarkan enam nomor pinjaman berikutnya** ([ops/borrow-room.mjs](../ops/borrow-room.mjs)). Tanpa itu, dua orang yang meminjam bersamaan saling menggagalkan. Lebih dari enam peminjam di sela yang sama tetap bisa gagal dan harus mencoba lagi.

- **Akun sementara memakai jalur yang sama dengan wallet** ([web/lib/test-account.ts](../web/lib/test-account.ts)): kuncinya dibuat di browser, hanya ada di satu variabel, dan menandatangani lewat antarmuka `Signer` yang sama. Tidak ada mode demo di kontrak maupun jalur palsu di website.
- **Pertanyaan likuidasi hanya simulasi** (`askToLiquidate` di [web/lib/chain.ts](../web/lib/chain.ts)): jaringan menjalankan `liquidate` di kontrak asli lalu membuang hasilnya. Yang ditampilkan adalah kode error dari kontrak.
- **Jawaban wallet diperiksa sebelum dikirim** ([web/lib/signed.ts](../web/lib/signed.ts)): harus transaksi yang sama, ditandatangani akun yang terhubung, untuk testnet.

- **MetaMask lewat Stellar Snap, bukan dukungan Stellar bawaannya.** Bawaannya menolak testnet ([laporan](https://github.com/MetaMask/connect-stellar/issues/19)). Snap ini pihak ketiga, ada di [registry MetaMask](https://github.com/MetaMask/snaps-registry), audit Cure53 untuk versi 1.0.6; versi 1.0.9 dikunci. Akunnya berbeda dari akun Stellar bawaan MetaMask.

## Batas kepercayaan

| Pihak | Bisa | Tidak bisa |
|---|---|---|
| Publisher | Menentukan harga dan jam bursa, jadi **bisa merugikan pengguna** | Mengambil dana langsung |
| Reflector | Menentukan harga XLM | Mengambil dana, memengaruhi pinjaman saham |
| Admin | Menambah pasar, mengubah batas untuk pinjaman baru, menghentikan pinjaman baru, mengganti publisher, mengganti alamat penerima bagian platform, mengambil persediaan `stock-desk`, mencetak token uji | Mengambil dana pool, mengubah pinjaman berjalan, menghentikan pelunasan |
| Keeper | Memulai margin call dan likuidasi sesuai aturan | Melewati masa perbaikan |

Satu publisher dan satu admin hanya wajar untuk testnet.
