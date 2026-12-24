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
stellar contract invoke --id CDRKFA63SM6LKOTCVESU32ICLOXYB3YSCOSC4YZN22KOK6V726OBLN4J --source-account stockloan-admin --network testnet --send no -- pool
```

## Tarik fee

Uangnya selalu masuk ke wallet penerima, siapa pun yang menjalankan perintah ini. Kalau belum ada fee, kontrak menolak dengan kode 2.

```powershell
stellar contract invoke --id CDRKFA63SM6LKOTCVESU32ICLOXYB3YSCOSC4YZN22KOK6V726OBLN4J --source-account stockloan-admin --network testnet --send yes -- claim_platform_fees
```

Cara lain: hubungkan wallet penerima di website, buka halaman **Lend**, lalu tekan **Collect**. Kartu itu hanya muncul untuk wallet penerima.

## Ganti wallet penerima

Ganti `G...` dengan alamat tujuan. Fee yang belum ditarik ikut masuk ke alamat baru.

```powershell
stellar contract invoke --id CDRKFA63SM6LKOTCVESU32ICLOXYB3YSCOSC4YZN22KOK6V726OBLN4J --source-account stockloan-admin --network testnet --send yes -- set_treasury --treasury G...
```

Periksa hasilnya:

```powershell
stellar contract invoke --id CDRKFA63SM6LKOTCVESU32ICLOXYB3YSCOSC4YZN22KOK6V726OBLN4J --source-account stockloan-admin --network testnet --send no -- treasury
```

## Fee dari pinjaman XLM

Pool XLM adalah kontrak terpisah dengan fee dan wallet penerimanya sendiri. Pakai perintah yang sama dengan `--id CB4NOBR3FHRZ35WWBPFCKUKVCIBC6GUD2WHBTTTRZJLMFJ76J2SQGCMM`. Kalau wallet penerima diganti, ganti di kedua kontrak.

## Kontrak lama

Kontrak sebelum 24 Des 2026 22:19 WIB tidak punya bagian platform. Fee dari pinjaman yang masih terbuka di sana dibagi 80% lender dan 20% cadangan.
