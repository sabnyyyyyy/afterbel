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
| `loan-book` | Pool lender, pinjaman, margin call, likuidasi |
| `stock-desk` | Jual beli saham uji dari persediaan sendiri |
| `test-asset` | Token SEP-41 (OpenZeppelin) dengan faucet |

## Keputusan

- **soroban-sdk 28, bukan 30.** `stellar-tokens` 0.8.0 dari OpenZeppelin memakai SDK 28; dua versi SDK membuat tipe tidak cocok.
- **Waktu saja tidak menurunkan nilai jaminan.** Harga penutupan dipakai penuh sampai lima hari. Risikonya ditutup dengan batas pinjam yang lebih rendah saat bursa tutup.
- **Lompatan harga ditahan, tidak dipotong.** Kontrak tidak pernah menyimpan angka yang bukan pengamatan.
- **Batas risiko disalin ke tiap pinjaman.** Admin tidak bisa mengubah pinjaman yang berjalan. Kontrak tidak punya fungsi upgrade.
- **Biaya sampai ke lender bertahap selama 7 hari**, supaya orang tidak bisa masuk sesaat sebelum pelunasan dan mengambil biayanya.
- **Pembayaran menarik jumlah yang ditandatangani, lalu mengembalikan sisanya.** Utang bertambah tiap detik, jadi transfer sejumlah utang persis akan ditolak karena tidak cocok dengan tanda tangan. Ditemukan di testnet, bukan di unit test.
- **Klien mendaftarkan enam nomor pinjaman berikutnya** ([ops/borrow-room.mjs](../ops/borrow-room.mjs)). Tanpa itu, dua orang yang meminjam bersamaan saling menggagalkan. Lebih dari enam peminjam di sela yang sama tetap bisa gagal dan harus mencoba lagi.

- **Jawaban wallet diperiksa sebelum dikirim** ([web/lib/signed.ts](../web/lib/signed.ts)): harus transaksi yang sama, ditandatangani akun yang terhubung, untuk testnet.

- **MetaMask lewat Stellar Snap, bukan dukungan Stellar bawaannya.** Bawaannya menolak testnet ([laporan](https://github.com/MetaMask/connect-stellar/issues/19)). Snap ini pihak ketiga, ada di [registry MetaMask](https://github.com/MetaMask/snaps-registry), audit Cure53 untuk versi 1.0.6; versi 1.0.9 dikunci. Akunnya berbeda dari akun Stellar bawaan MetaMask.

## Batas kepercayaan

| Pihak | Bisa | Tidak bisa |
|---|---|---|
| Publisher | Menentukan harga dan jam bursa, jadi **bisa merugikan pengguna** | Mengambil dana langsung |
| Admin | Menambah pasar, mengubah batas untuk pinjaman baru, menghentikan pinjaman baru, mengganti publisher, mengambil persediaan `stock-desk`, mencetak token uji | Mengambil dana pool, mengubah pinjaman berjalan, menghentikan pelunasan |
| Keeper | Memulai margin call dan likuidasi sesuai aturan | Melewati masa perbaikan |

Satu publisher dan satu admin hanya wajar untuk testnet.
