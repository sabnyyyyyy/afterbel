# Handoff

Diperbarui: 29 Desember 2026

**29 Des, untuk penilaian juri:** ditambah halaman [`/app/try`](../web/app/app/try/page.tsx) (coba tanpa wallet dengan akun testnet sementara), tombol yang meminta kontrak asli melikuidasi pinjaman, dua pinjaman kembar di salinan simulasi (`ops/twins.mjs`, `deployments/twins.json`), tes otomatis di [tests.yml](../.github/workflows/tests.yml), dan `AGENTS.md`. Alurnya lolos di browser desktop dan mobile, lihat [catatan uji](transaction-test-plan.md). Tes, build website, dan `npm ci` lolos dari salinan bersih di laptop. **Belum terbukti:** tests.yml di GitHub, sampai perubahan ini di-push.

**Submit, 25 Des 2026:** pengguna sudah mengirim Afterbell ke lomba: [halaman project](https://dorahacks.io/build/56384), track Default. Isinya di [submission.md](submission.md). Repo dinilai sesuai keadaannya saat deadline, 30 Des 03:00 WIB. Uji saat bursa buka lolos di kontrak terbaru 29 Des 02:29 WIB. Sisa: pinjaman saham kecil dengan MetaMask dan tautan YouTube, keduanya opsional.

**Posisi:** Phase 1 disetujui. Phase 2: semua tombol website lolos di browser dengan wallet pengganti dan harga simulasi. Pinjam dan lunasi dengan harga TSLA asli lolos, lewat skrip dan lewat MetaMask pengguna di website yang live. Uji saat bursa tutup lolos 25 Des 01:20 WIB, untuk saham dan XLM. Video demo sudah dirender, lihat [demo-video.md](demo-video.md). Repo: https://github.com/sabnyyyyyy/afterbel (pengguna yang push). Commit pertama sudah di-push. README baru (gambar dari `node design/screenshots.mjs`) siap di-commit; `npm install`, tes web dan ops, dan build website lolos dari salinan bersih. Website di-hosting pengguna di Vercel: https://www.afterbell.web.id. Pengirim harga jalan di GitHub Actions (`.github/workflows/prices.yml`). [Run pertama](https://github.com/sabnyyyyyy/afterbel/actions/runs/51620764548) dimulai manual 24 Des 2026 dan mengirim ketiga harga saat pengirim di laptop dimatikan, misalnya [TSLA](https://stellar.expert/explorer/testnet/tx/49adef7a3f7fd80b2826d1df0fcdf06587810b9d9967df3c0ce13916a84d8719). Jadwal otomatisnya menyala 28 Des. Keeper juga di GitHub. `docs/mvp-proposal.md` dan file skill sengaja hanya ada di laptop (`.git/info/exclude`).

**Kontrak pinjaman diganti 24 Des 22:19 WIB** (bagian platform 10%, [panduan wallet dan fee](wallet-and-fees.md)). Website di Vercel masih memakai kontrak lama sampai perubahan ini di-push. Pinjaman yang masih terbuka di kontrak lama tidak akan tampil di website baru; pinjaman MetaMask pengguna sudah lunas sebelum penggantian.

**Skill:** pakai `hackathon-product-delivery/SKILL.md`. `SKILL.md` di root dan semua `SKILL - Copy.md` adalah versi lama (referensi TapDrop/Zen).

**Keputusan pengguna:** opsi B, pinjaman bertenor dengan margin call yang mengikuti jam bursa; ide awal tetap dipakai; hero memakai render 3D dari Blender yang bergerak (lampu, bendera, awan, sudut pandang).

## Jalankan

`npm run dev` (website), `npm run prices -- --watch` (harga asli), `npm run keeper -- --watch` (penjaga). Kunci testnet ada di keystore Stellar CLI dengan awalan `stockloan-`.

Uji tombol website tanpa wallet: `npm run test:wallet`, langkahnya di bagian atas `ops/test-wallet.mjs`. Log ada di `logs/`.

## Yang mudah terlewat

- Publisher harga harus hidup sampai bursa tutup. Tanpa harga penutupan, pinjaman saham baru tidak bisa dibuat sampai bursa buka lagi. Harga penutupan 24 Des sudah masuk.
- Beberapa pinjaman yang dikirim bersamaan bisa gagal karena berebut slot. `ops/borrow-room.mjs` dan `web/lib/chain.ts` menambah ruang di footprint transaksi.
- Harga saham berasal dari endpoint Yahoo yang tidak resmi, lewat satu publisher. Hanya untuk testnet.
- Nama produk: **Afterbell** (disetujui 24 Des 2026), di `web/lib/config.ts`. Logo digambar di `design/logo.mjs`: huruf A berbentuk lonceng bursa, palangnya cakrawala, bandulnya matahari terbenam. Skrip itu menulis `web/components/logo-shapes.ts` dan `web/app/icon.svg`. Key testnet tetap berawalan `stockloan-`; jangan diganti karena kontrak dan skrip memakainya.

- Sebagian router (termasuk Wi-Fi pengguna) memberi alamat IPv6 lokal `fd00:…` untuk situs publik. Browser lalu memblokirnya, dan stellar.expert menampilkan "Transaction not found" walau transaksinya ada. Cek lewat `https://api.stellar.expert/explorer/testnet/tx/HASH` atau jaringan lain.
- Jam ledger testnet beberapa detik di belakang jam komputer. `ops/publish-prices.mjs` menunggu 12 detik supaya harga tidak ditolak sebagai harga masa depan (error 3).

## Berikutnya

1. Harga saham: dua run terjadwal pertama (24 dan 25 Des) mulai setelah bursa tutup atau saat libur, jadi tidak pernah mengirim harga. `prices.yml` diperbaiki 28 Des: mulai lebih awal, dipicu juga oleh keeper, dan menyalakan penggantinya sendiri. 28 Des menyala sendiri lewat keeper, tetapi baru 00:33 WIB, tiga jam setelah bursa buka. 29 Des ditambah [hourly.yml](../.github/workflows/hourly.yml), yang menyalakan harga dan keeper tiap jam lalu dirinya sendiri ([panduan](wallet-and-fees.md)). Logikanya lolos di laptop dengan `gh` tiruan. Rantai per jam sudah terbukti menyambung sendiri di GitHub 29 Des 03:48 WIB: menyalakan keeper, harga, dan run berikutnya. **Belum terbukti:** pergantian run harga di tengah hari bursa. Pinjaman TSLA 30 hari di kontrak baru ([transaksi](https://stellar.expert/explorer/testnet/tx/61253863b166b1c0633fe86b53703f5970863fc217b7a593fb8a609495135dd3)) sengaja dibiarkan terbuka supaya `?address=` akun uji punya isi.
2. Laporan akhir Phase 2.
3. Keeper dipindah ke GitHub Actions ([keeper.yml](../.github/workflows/keeper.yml), [panduan](wallet-and-fees.md)). Satu putaran lolos di folder bersih dengan kunci sekali pakai, tanpa ada pinjaman yang perlu ditindak. Di GitHub, [run manual pertama](https://github.com/sabnyyyyyy/afterbel/actions/runs/51655401777) berhasil 25 Des 02:45 WIB, dan keeper di laptop sudah dihentikan. Jadwal otomatisnya menyala, 15 run berhasil sampai 28 Des, tetapi hanya sekitar tiap 4–7 jam. **Belum terbukti:** margin call atau likuidasi yang dikirim dari GitHub.
4. Phase 3 selesai: kalender (`web/lib/reminder.ts`), bagian platform, dan pool XLM (`contracts/reflector-guard`, `ops/deploy-xlm.mjs`, `ops/xlm-flow.mjs`). Alamat pool XLM ada di `xlm` dalam `deployments/live.json`.
5. Phase 4: [pemeriksaan keamanan](security-review.md) selesai 25 Des, kedua pool sudah diganti di testnet. Desain dirapikan 25 Des, daftarnya di [ui-references.md](ui-references.md). Uji salinan bersih, bahan submit, dan uji bursa buka di kontrak baru sudah selesai.
