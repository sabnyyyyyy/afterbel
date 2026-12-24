# Handoff

Diperbarui: 24 Desember 2026

**Posisi:** Phase 1 disetujui. Phase 2: semua tombol website lolos di browser dengan wallet pengganti dan harga simulasi. Pinjam dan lunasi dengan harga TSLA asli lolos, lewat skrip dan lewat MetaMask pengguna di website yang live. Uji saat bursa tutup menunggu 25 Des 01:00 WIB. Video demo sudah dirender, lihat [demo-video.md](demo-video.md). Repo: https://github.com/sabnyyyyyy/afterbel (pengguna yang push). Commit pertama sudah di-push. README baru (gambar dari `node design/screenshots.mjs`) siap di-commit; `npm install`, tes web dan ops, dan build website lolos dari salinan bersih. Website di-hosting pengguna di Vercel: https://www.afterbell.web.id. Pengirim harga sudah disiapkan di GitHub Actions (`.github/workflows/prices.yml`) dan lolos dari salinan bersih di laptop, tetapi **belum pernah dijalankan di GitHub**: menunggu secret dari pengguna, [langkahnya](wallet-and-fees.md). Keeper masih di laptop. `docs/mvp-proposal.md` dan file skill sengaja hanya ada di laptop (`.git/info/exclude`).

**Kontrak pinjaman diganti 24 Des 22:19 WIB** (bagian platform 10%, [panduan wallet dan fee](wallet-and-fees.md)). Website di Vercel masih memakai kontrak lama sampai perubahan ini di-push. Pinjaman yang masih terbuka di kontrak lama tidak akan tampil di website baru; pinjaman MetaMask pengguna sudah lunas sebelum penggantian.

**Skill:** pakai `hackathon-product-delivery/SKILL.md`. `SKILL.md` di root dan semua `SKILL - Copy.md` adalah versi lama (referensi TapDrop/Zen).

**Keputusan pengguna:** opsi B, pinjaman bertenor dengan margin call yang mengikuti jam bursa; ide awal tetap dipakai; hero memakai render 3D dari Blender yang bergerak (lampu, bendera, awan, sudut pandang).

## Jalankan

`npm run dev` (website), `npm run prices -- --watch` (harga asli), `npm run keeper -- --watch` (penjaga). Kunci testnet ada di keystore Stellar CLI dengan awalan `stockloan-`.

Uji tombol website tanpa wallet: `npm run test:wallet`, langkahnya di bagian atas `ops/test-wallet.mjs`. Log ada di `logs/`.

## Yang mudah terlewat

- Publisher harga harus hidup sampai bursa tutup (25 Des 01:00 WIB). Tanpa harga penutupan, pinjaman baru tidak bisa dibuat sampai 28 Des 21:30 WIB.
- Beberapa pinjaman yang dikirim bersamaan bisa gagal karena berebut slot. `ops/borrow-room.mjs` dan `web/lib/chain.ts` menambah ruang di footprint transaksi.
- Harga saham berasal dari endpoint Yahoo yang tidak resmi, lewat satu publisher. Hanya untuk testnet.
- Nama produk: **Afterbell** (disetujui 24 Des 2026), di `web/lib/config.ts`. Logo digambar di `design/logo.mjs`: huruf A berbentuk lonceng bursa, palangnya cakrawala, bandulnya matahari terbenam. Skrip itu menulis `web/components/logo-shapes.ts` dan `web/app/icon.svg`. Key testnet tetap berawalan `stockloan-`; jangan diganti karena kontrak dan skrip memakainya.

- Sebagian router (termasuk Wi-Fi pengguna) memberi alamat IPv6 lokal `fd00:…` untuk situs publik. Browser lalu memblokirnya, dan stellar.expert menampilkan "Transaction not found" walau transaksinya ada. Cek lewat `https://api.stellar.expert/explorer/testnet/tx/HASH` atau jaringan lain.
- Jam ledger testnet beberapa detik di belakang jam komputer. `ops/publish-prices.mjs` menunggu 12 detik supaya harga tidak ditolak sebagai harga masa depan (error 3).

## Berikutnya

1. `node ops/live-flow.mjs closed` (menunggu 01:00 WIB). Hasilnya ke `docs/evidence/live-*.json`; salin hash-nya ke `transaction-test-plan.md`. Uji `open` lolos lagi di kontrak baru dan sengaja menyisakan satu pinjaman 7 hari yang melewati libur bursa.
2. Laporan akhir Phase 2.
3. Keputusan pengguna: di mana publisher dan keeper dijalankan selama penjurian. Sekarang keduanya hanya hidup di laptop ini.
4. Phase 3 selesai: kalender (`web/lib/reminder.ts`), bagian platform, dan pool XLM (`contracts/reflector-guard`, `ops/deploy-xlm.mjs`, `ops/xlm-flow.mjs`). Alamat pool XLM ada di `xlm` dalam `deployments/live.json`.
5. Phase 4: pemeriksaan keamanan dan penyalahgunaan, clone bersih, bahan submit.
