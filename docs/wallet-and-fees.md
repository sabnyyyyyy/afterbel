# Wallet project dan penarikan fee

Semua di Stellar **testnet**. Dolarnya dolar uji dan tidak bernilai. Perintah di bawah untuk PowerShell.

## Aturan kunci

- Kunci rahasia (`S...`) memberi kuasa penuh atas wallet. Jangan ditempel ke chat, repo, tangkapan layar, atau situs mana pun.
- Alamat (`G...`) aman dibagikan.
- Kunci project hanya untuk testnet. Jangan kirim aset sungguhan ke alamatnya.
- Kunci tersimpan sebagai berkas biasa di `%USERPROFILE%\.config\stellar\identity\`, di luar repo. Siapa pun yang bisa membuka akun Windows ini bisa membacanya.
- Kalau berkas `stockloan-admin.toml` hilang, wallet penerima fee tidak bisa diganti lagi. Simpan cadangannya di password manager.

## Wallet yang dipakai

| Nama | Tugas |
|---|---|
| `stockloan-admin` | Mengatur kontrak. Untuk sekarang juga **menerima fee platform** |
| `stockloan-publisher` | Mengirim harga saham |
| `stockloan-keeper` | Margin call dan likuidasi |
| `stockloan-lender` | Mengisi pool dengan dolar uji |
| `stockloan-borrower` | Meminjam saat uji otomatis |

Yang berawalan `stockloan-stress-` untuk salinan dengan harga simulasi.

## Lihat alamat

```powershell
stellar keys address stockloan-admin
```

## Lihat kunci rahasia

Jalankan di jendela PowerShell sendiri, bukan lewat asisten AI. Tutup jendelanya setelah selesai.

```powershell
stellar keys secret stockloan-admin
```

## Lihat fee yang terkumpul

Cari `platform` di hasilnya, lalu bagi 10.000.000 untuk mendapat dolar.

```powershell
stellar contract invoke --id CCQNE7WWPJOELFD4IO2YUOGH5AQKUCGAWU77F7MVLD4RVKYKACMBPAHD --source-account stockloan-admin --network testnet --send no -- pool
```

## Tarik fee

Uangnya selalu masuk ke wallet penerima, siapa pun yang menjalankan perintah ini. Kalau belum ada fee, kontrak menolak dengan kode 2.

```powershell
stellar contract invoke --id CCQNE7WWPJOELFD4IO2YUOGH5AQKUCGAWU77F7MVLD4RVKYKACMBPAHD --source-account stockloan-admin --network testnet --send yes -- claim_platform_fees
```

Cara lain: hubungkan wallet penerima di website, buka halaman **Lend**, lalu tekan **Collect**. Kartu itu hanya muncul untuk wallet penerima.

## Ganti wallet penerima

Ganti `G...` dengan alamat tujuan. Fee yang belum ditarik ikut masuk ke alamat baru.

```powershell
stellar contract invoke --id CCQNE7WWPJOELFD4IO2YUOGH5AQKUCGAWU77F7MVLD4RVKYKACMBPAHD --source-account stockloan-admin --network testnet --send yes -- set_treasury --treasury G...
```

Periksa hasilnya:

```powershell
stellar contract invoke --id CCQNE7WWPJOELFD4IO2YUOGH5AQKUCGAWU77F7MVLD4RVKYKACMBPAHD --source-account stockloan-admin --network testnet --send no -- treasury
```

## Fee dari pinjaman XLM

Pool XLM adalah kontrak terpisah dengan fee dan wallet penerimanya sendiri. Pakai perintah yang sama dengan `--id CBGZJLKL5BXH7UIOA7WQXNJ4XG5JGOPO2V4N6KXLMUCQPK3YMWXSJ756`. Kalau wallet penerima diganti, ganti di kedua kontrak.

## Jam otomatis di GitHub Actions

Jadwal GitHub sering terlambat berjam-jam. [hourly.yml](../.github/workflows/hourly.yml) menyalakan keeper dan harga saham tiap jam, lalu menyalakan dirinya lagi, jadi cukup dimulai sekali. Selama menunggu ia tidak memakai mesin GitHub ([wait timer](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)). Workflow ini tidak memegang kunci.

1. Buat jedanya, sekali saja:

```powershell
gh api -X PUT repos/sabnyyyyyy/afterbel/environments/hourly -F wait_timer=60
```

2. Setelah berkas workflow ada di GitHub, mulai:

```powershell
gh workflow run hourly.yml --repo sabnyyyyyy/afterbel
```

3. Lihat hasilnya:

```powershell
gh run list --workflow hourly.yml --repo sabnyyyyyy/afterbel
```

Yang normal: satu run berstatus *waiting*. Kalau rantainya putus, jadwal enam jam sekali memulainya lagi. Untuk menghentikannya:

```powershell
gh workflow disable hourly.yml --repo sabnyyyyyy/afterbel
```

## Keeper otomatis di GitHub Actions

[keeper.yml](../.github/workflows/keeper.yml) memeriksa semua pinjaman sekali tiap kali jalan, siang dan malam, karena XLM tidak pernah tutup. Jadwalnya tiap 15 menit, tetapi GitHub melewatkan sebagian besar: 25–28 Des nyatanya sekitar tiap 4–7 jam, paling lama 10,6 jam. Workflow itu butuh kunci `stockloan-keeper`. Kunci ini tidak punya hak khusus di kontrak. Pencurinya hanya bisa mengambil isi walletnya: dolar uji dan XLM testnet.

1. Kirim kuncinya ke GitHub Secrets. Kuncinya tidak muncul di layar:

```powershell
stellar keys secret stockloan-keeper | gh secret set KEY_STOCKLOAN_KEEPER --repo sabnyyyyyy/afterbel
```

2. Setelah berkas workflow ada di GitHub, coba jalankan:

```powershell
gh workflow run keeper.yml --repo sabnyyyyyy/afterbel
```

3. Lihat hasilnya:

```powershell
gh run list --workflow keeper.yml --repo sabnyyyyyy/afterbel
```

Status merah berarti ada pinjaman yang gagal diproses, atau jaringan testnet sedang bermasalah. Putaran berikutnya mencoba lagi. Jangan jalankan keeper di laptop bersamaan, karena keduanya memakai akun yang sama.

## Harga otomatis di GitHub Actions

[prices.yml](../.github/workflows/prices.yml) mengirim harga saham selama bursa buka, jadi laptop tidak harus menyala. Workflow itu butuh satu kunci: `stockloan-publisher`. Kunci ini tidak bisa menarik dana secara langsung, tetapi **pencurinya bisa memalsukan harga saham**: menurunkannya untuk melikuidasi pinjaman dengan murah, atau menaikkannya untuk meminjam lebih dari nilai jaminan. Di testnet isinya uang uji. Untuk uang sungguhan satu kunci seperti ini tidak cukup. Pinjaman XLM tidak terpengaruh.

1. Masuk ke GitHub CLI, sekali saja:

```powershell
gh auth login
```

2. Kirim kuncinya langsung ke GitHub Secrets. Kuncinya tidak muncul di layar:

```powershell
stellar keys secret stockloan-publisher | gh secret set KEY_STOCKLOAN_PUBLISHER --repo sabnyyyyyy/afterbel
```

3. Setelah berkas workflow ada di GitHub, coba jalankan:

```powershell
gh workflow run prices.yml --repo sabnyyyyyy/afterbel
```

4. Lihat hasilnya:

```powershell
gh run list --workflow prices.yml --repo sabnyyyyyy/afterbel
```

GitHub sering memulai jadwal berjam-jam terlambat. Karena itu run yang mulai sampai 5,5 jam sebelum bursa buka akan menunggu, dan run yang habis waktunya sebelum bursa tutup menyalakan penggantinya. Kalau harga tetap belum muncul setelah bursa buka, jalankan perintah nomor 3.

Yang normal: beberapa run berstatus *cancelled*. Hanya satu yang jalan, satu menunggu giliran, dan sisanya dibatalkan. Status merah berarti tidak ada harga yang terkirim selama satu jam.

GitHub bisa menunda atau melewatkan jadwal, dan mematikan jadwal setelah 60 hari tanpa aktivitas di repo ([docs](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)). Cadangan di laptop, yang hanya mengirim kalau tidak ada harga baru selama 8 menit:

```powershell
npm run prices -- --watch --backup
```

Kalau kuncinya bocor: buat kunci baru, daftarkan alamatnya dengan `set_publisher` di `price-guard`, lalu ganti isi secret-nya.

## Kontrak lama

Kontrak sebelum 24 Des 2026 22:19 WIB tidak punya bagian platform. Fee dari pinjaman yang masih terbuka di sana dibagi 80% lender dan 20% cadangan.
