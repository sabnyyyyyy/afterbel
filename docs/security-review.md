# Pemeriksaan keamanan

25 Des 2026. Diperiksa oleh asisten AI (Claude) yang juga ikut menulis kodenya. **Ini bukan audit independen**, dan hasilnya tidak berarti kontrak ini aman untuk uang sungguhan. Lingkupnya lima kontrak, keeper, pengirim harga, workflow GitHub, dan website.

Setiap celah kontrak di bawah dibuktikan dulu dengan tes serangan yang berhasil di kode lama. Tes yang sama gagal menyerang kode baru dan sekarang ikut dijalankan `cargo test --workspace`.

## Diperbaiki

| # | Tingkat | Celah | Perbaikan | Tes |
|---|---|---|---|---|
| 1 | Sedang | **Satu orang bisa menutup perdagangan selama akhir pekan.** Batas volume saat bursa tutup dihitung kotor untuk semua saham. Beli dan jual bolak-balik menghabiskannya, lalu "Sell to close" ditolak untuk semua orang | Batas dihitung bersih per saham. Beli dan jual saling meniadakan | `trading_back_and_forth_cannot_use_up_the_closed_market_limit` |
| 2 | Sedang | **Akun yang dibekukan melindungi pinjamannya.** Token saham sungguhan bisa membekukan akun. Pengembalian sisa jaminan lalu gagal, dan likuidasi ikut batal. Token uji kita tidak punya fitur itu | Pinjaman tetap ditutup. Sisa jaminan disimpan dan hanya bisa dikirim ke peminjam, lewat `claim_collateral` | `a_frozen_borrower_does_not_block_liquidation` |
| 3 | Rendah | **Pembayaran receh menahan pendapatan lender.** Setiap pembayaran mengulang masa tunggu 7 hari. Dengan satu unit terkecil tiap 6 jam, hanya 64% yang cair setelah seminggu | Masa tunggu memakai rata-rata tertimbang jumlahnya. Sekarang sedikitnya 99% cair | `dust_repayments_cannot_hold_back_the_lenders_fees` |
| 4 | Rendah | **Lender pertama bisa menyisakan satu bagian pool.** Pembulatan lalu merugikan penyetor berikutnya. Tidak bisa dilakukan di pool yang sudah berisi | 1.000 bagian pertama, senilai $0,0001, dikunci selamanya | `the_first_lender_cannot_round_away_the_next_deposit` |
| 5 | Rendah | **Pinjaman kecil dalam jumlah besar memperlambat keeper.** Semua nomor pinjaman, termasuk yang sudah lunas, dibaca satu per satu setiap menit | Dibaca 10 sekaligus, dan yang sudah lunas tidak dibaca lagi | Siklus `npm run stress` |
| 6 | Rendah | **Website tidak menolak skrip dari situs lain.** | Header `Content-Security-Policy` dan `Permissions-Policy` | Skrip luar ditolak di build produksi, desktop dan mobile |
| 7 | Rendah | `axios` 1.20.0 punya celah yang diketahui ([1](https://github.com/advisories/GHSA-6746-99mh-37fc), [2](https://github.com/advisories/GHSA-26pv-57r2-4g6r)) dan ikut terkirim ke browser | Dinaikkan ke 1.23.0 | Tes dan build website |

## Dicoba dan tidak berhasil diserang

| Percobaan | Hasil |
|---|---|
| Peminjam XLM menghapus akunnya supaya pinjamannya tidak bisa ditutup | Pinjaman tetap tertutup di testnet; jaringan membuat ulang akunnya. [Akun dihapus](https://stellar.expert/explorer/testnet/tx/196670b2ecca0f1484d22be7fc77a013d637fb08ce3b0e875cc2a79db3e4fec8), [pinjaman ditutup](https://stellar.expert/explorer/testnet/tx/d63f14f81a7446141aec7cee84446ec8b5abb412fcc9e9cf7aa9affe1a88fe4e) |
| Mengambil fee platform ke wallet lain | Fee hanya bisa ke alamat penerima, dan hanya admin yang bisa menggantinya |
| Mengubah harga bagian pool dengan mengirim token langsung ke kontrak | Tidak berpengaruh; pool memakai pembukuannya sendiri |
| Pinjam dan lunasi seketika tanpa biaya | Biaya minimal satu hari |
| Margin call atau likuidasi saat bursa tutup | Ditolak kontrak, diuji di testnet dengan harga asli |
| Wallet mengembalikan transaksi lain, akun lain, atau jaringan lain | Ditolak website sebelum dikirim |
| Kunci rahasia di repo | Tidak ada di berkas maupun riwayat commit |
| Kunci akun sementara tertinggal di browser (29 Des) | Tidak ada di localStorage, sessionStorage, atau cookie. Hanya di memori, hilang saat dimuat ulang |

## Risiko yang tersisa

| Tingkat untuk uang sungguhan | Risiko | Keadaan sekarang |
|---|---|---|
| **Kritis** | **Satu kunci menentukan harga saham.** Pencurinya bisa memindahkan harga lebih dari 40% dalam 8 detik, karena batas 10% berlaku per kiriman. Harga palsu bisa dipakai untuk melikuidasi dengan murah atau menguras pool | Diterima di testnet. Ditunjukkan oleh tes `a_stolen_publisher_key_can_walk_the_price_down`. Untuk mainnet butuh beberapa sumber harga independen. XLM memakai Reflector dan tidak terkena |
| Tinggi | Satu kunci admin bisa mengganti pengirim harga, penerima fee, dan batas pinjaman baru | Pinjaman berjalan memakai batas saat dibuka. Untuk mainnet butuh multisig dan jeda waktu |
| Sedang | Desk memakai harga yang bisa berumur sampai 20 menit. Orang yang melihat harga lebih baru bisa untung dari desk | Token uji tidak bernilai |
| Sedang | Keeper bergantung pada satu jadwal GitHub Actions, yang nyatanya jalan sekitar tiap 4–7 jam (paling lama 10,6 jam, 25–28 Des) | Siapa pun bisa memanggil margin call dan likuidasi |
| Sedang | Lender bisa menarik dana saat harga jatuh, sebelum kerugian dibukukan | Belum ditangani |
| Rendah | Token uji gratis dan akun sementara dibuat sekali klik, jadi banyak akun bisa menghabiskan pool uji | Pool bisa diisi ulang admin |
| Rendah | Skrip jahat di halaman bisa memakai kunci akun sementara selama halaman terbuka | Hanya testnet dan uang uji. Halaman tidak pernah meminta kunci milik pengguna |
| Rendah | `npm audit` masih melaporkan celah di paket turunan Stellar Wallets Kit | Penanda `elliptic`, `zod`, `stream-json`, `semver`, dan `template` dari `es-toolkit` tidak ditemukan di JavaScript yang dikirim ke browser (dicek ulang 29 Des) |

Yang tidak diperiksa: kode Stellar Wallets Kit, Snap MetaMask, kontrak Reflector, hosting Vercel, dan pengaturan akun GitHub.
