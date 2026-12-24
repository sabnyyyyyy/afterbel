# Video demo

2 menit 20 detik, 1920×1080, 30 fps, teks dan narasi bahasa Inggris. Hasil render ada di `video/out/afterbell-demo.mp4` dan sengaja tidak masuk Git. Videonya ditayangkan di [X](https://x.com/AfterbellLoans/status/2136182135338029524) pada 25 Des 2026.

## Isi

| Bagian | Isi | Sumber |
|---|---|---|
| Opening | Lonceng penutupan, lalu jalan malam menuju bursa | Blender, `design/film.py` |
| Problem | 32,5 dari 168 jam seminggu | Remotion, `video/src/week.tsx`, angka dari riset bagian 4 |
| Reveal | Logo di depan bursa malam hari | Blender dan Remotion |
| Product | Sambung wallet, ambil saham uji, pinjam, lunasi, beli saham, setor ke pool | Rekaman website, salinan `live`, harga saham asli |
| Real wallet | Pengguna meminjam dan melunasi dengan MetaMask di website yang live | Rekaman layar Edge, `video/screen.py` |
| Example | Contoh margin call Jumat sampai Senin | Rekaman halaman depan |
| Margin call | Harga turun, margin call, tambah saham | Rekaman website, salinan `stress`, **harga simulasi** |
| Proof | Transaksi pinjaman tadi di stellar.expert | Rekaman explorer |
| Ending | Malam menjadi siang, logo, alamat website, link repo | Blender |

## Yang asli dan yang tidak

- Semua layar produk direkam dari website yang berjalan. Transaksinya asli di Stellar testnet. Hash-nya ada di `clip.json` tiap rekaman.
- Wallet di rekaman adalah pengganti (`ops/test-wallet.mjs`) yang tampil sebagai MetaMask. Video menyebutnya "test wallet".
- Bagian Real wallet adalah transaksi pengguna sendiri, bukan pengganti. Perekam sempat mati saat tombol bayar diklik, jadi yang tampil hanya saat pelunasannya selesai. Kunci publik wallet terlihat di layar; kunci rahasia tidak.
- Penunjuk mouse digambar di Remotion, karena browser perekam tidak punya. Posisinya mengikuti klik yang sebenarnya.
- Sebagian waktu tunggu dipercepat, dan itu ditulis di layar. Lama transaksi pinjaman di judul adalah waktu asli dari klik sampai website selesai memperbarui angka.
- Narasi dibacakan suara komputer, bukan orang: [Kokoro-82M](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) (Apache 2.0), suara `af_heart`, berjalan di laptop. Naskahnya `video/narration.json`. Tiap kalimat menunggu kalimat sebelumnya selesai.
- Bunyi lonceng dan latar dibuat oleh `video/sound.mjs`, tanpa rekaman atau sampel orang lain.

## Membuat ulang

Perlu Blender 5.3, Edge atau Chrome, website di port 3100 dan 3101, serta bursa AS yang sedang buka untuk rekaman `product`.

```sh
BLENDER=/path/ke/blender bash design/film.sh   # adegan 3D
node ops/test-wallet.mjs                       # biarkan berjalan
node video/record.mjs landing
node video/record.mjs margin
node video/record.mjs product
node video/record.mjs explorer explorer HASH   # hash pinjaman dari rekaman product
python video/screen.py wallet                  # rekam tab Afterbell di Edge, berhenti kalau ada logs/stop-screen
cd video && npm install && npm run sound && npm run voice && npm run render
```

Waktu potongan rekaman layar ditulis tangan di `video/src/root.tsx`, jadi perlu disesuaikan kalau direkam ulang. `npm run voice` pertama kali mengunduh model suara 326 MB.

`node video/record.mjs rehearse` melatih alur yang sama dengan harga simulasi. `node video/stills.mjs` mengambil gambar diam untuk dicek sebelum render.

Remotion [gratis untuk perorangan dan perusahaan sampai 3 karyawan](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md), dibaca 24 Des 2026.
