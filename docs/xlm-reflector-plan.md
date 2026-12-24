# Rencana: pinjaman dengan jaminan XLM

Status: **sudah dibuat** 24 Des 2026, sesuai rancangan ini. Alamat di [deployment.md](deployment.md), bukti di [transaction-test-plan.md](transaction-test-plan.md).

## Kenapa

XLM diperdagangkan 24 jam, jadi siapa pun bisa mencoba pinjaman saat bursa saham tutup. Harganya dari Reflector, bukan dari publisher kita.

## Fakta yang dicek 24 Des 2026

- Kontrak Reflector testnet: `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63` ([docs Stellar](https://developers.stellar.org/docs/data/oracles/oracle-providers)).
- Dipanggil langsung: XLM/USD 0,11945533 pada 15:00:00 UTC, 14 desimal, putaran tiap 300 detik. `prices(asset, records)` mengembalikan beberapa putaran terakhir.
- `loan-book` dan `stock-desk` tidak punya fungsi untuk mengganti sumber harga. XLM tidak bisa ditambahkan ke pool saham yang sudah live.

## Bentuk

Pool kedua yang terpisah, memakai kode `loan-book` (sudah dengan bagian platform 10%) dan `stock-desk` yang sama tanpa perubahan. Kontrak baru hanya satu: `reflector-guard`, dengan antarmuka yang sama seperti `price-guard`.

| Fungsi | Perilaku |
|---|---|
| `quote` | Harga putaran terakhir, diubah ke 7 desimal. Pasar selalu buka |
| Layak dipakai | Umur harga paling lama 15 menit, dan selisihnya dengan putaran sebelumnya paling besar 10% |
| `open_seconds` | Waktu ledger, karena pasar tidak pernah tutup |
| Admin | Tidak ada. Alamat Reflector dan aset dikunci saat deploy |

Batas yang diusulkan, lebih ketat dari TSLA: pinjam 35%, sembuh 45%, margin call 50%, batas keras 65%, bonus 5%. Tenor dan masa perbaikan sama dengan pool saham.

## Di website

- Halaman Borrow: XLM muncul sebagai pilihan jaminan.
- Halaman Loans: pinjaman dari kedua pool, dengan kata "XLM" dan bukan "shares".
- Tidak masuk: jual beli XLM di halaman Trade dan setoran lender ke pool XLM. Pool diisi dolar uji oleh kita, dan README harus menyebutnya.

## Urutan kerja

1. Kontrak dan unit test: harga basi, lompatan, harga kosong, desimal.
2. Deploy pool terpisah di testnet, lalu pinjam, lunasi, dan jual untuk melunasi lewat skrip.
3. Website, lalu cek di browser desktop dan mobile.
4. Keeper ikut memantau pool XLM.
5. Bukti transaksi dan dokumentasi.

## Risiko

- XLM bisa turun tajam dalam 24 jam masa perbaikan. Batas keras 65% mengizinkan likuidasi langsung.
- Reflector berhenti: tidak ada pinjaman baru atau likuidasi, pelunasan tetap jalan.
- Nomor pinjaman kedua pool bisa sama, jadi website harus membedakannya.
- XLM juga dipakai untuk biaya jaringan. Tombol Max harus menyisakan saldo.
- Jika 27 Des malam belum lolos semua uji, fitur ini tidak ikut dirilis.
