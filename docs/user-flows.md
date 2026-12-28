# Alur pengguna

Layar: `/` landing, `/app/try` coba tanpa wallet, `/app` ringkasan, `/app/borrow` pinjam, `/app/loans` kelola pinjaman, `/app/trade` jual beli, `/app/lend` pool. Tambahkan `?address=G…` untuk melihat akun mana pun tanpa wallet.

## Mencoba tanpa wallet

```mermaid
flowchart TD
  A[Buka /app/try] --> B[Halaman membuat kunci testnet di memori]
  B --> C[Friendbot, lalu saham uji dan dolar uji]
  C --> D[Pinjam: transaksi asli di kontrak yang sama]
  D --> E[Minta kontrak melikuidasi pinjaman itu]
  E --> F{Jawaban kontrak}
  F -->|bursa tutup| G[Ditolak, error 8]
  F -->|bursa buka, pinjaman sehat| H[Ditolak, error 15]
  D --> I[Lunasi, saham kembali]
```

Akun sementara juga bisa dipakai di halaman lain. Akun itu hilang saat halaman dimuat ulang, dan spanduk di atas mengatakannya. Permintaan likuidasi hanya disimulasikan jaringan, jadi tidak ada yang dikirim. Di sampingnya ada dua pinjaman kembar dari salinan dengan harga simulasi: satu dilikuidasi saat bursa buka, satunya ditolak karena bursa sudah tutup (`ops/twins.mjs`).

## Meminjam dan melunasi

```mermaid
flowchart TD
  A[Hubungkan wallet testnet] --> B[Ambil dolar dan saham uji]
  B --> C[Pilih saham, jumlah, tenor]
  C --> D{Harga layak dan LTV cukup?}
  D -- tidak --> C
  D -- ya --> E[Tanda tangan: saham masuk, dolar keluar]
  E --> F{Melunasi}
  F -->|bayar dolar| G[Saham kembali]
  F -->|jual secukupnya| H[Utang lunas, sisa saham kembali]
```

Saat bursa tutup batas pinjam lebih rendah. Melunasi dan menambah jaminan tetap bisa kapan saja, juga tanpa harga.

Di halaman Loans, peminjam bisa menyimpan tenggat berikutnya ke Google Calendar atau berkas `.ics`: tanggal jatuh tempo, atau akhir margin call jika sedang berjalan. Berkas `.ics` membawa pengingat 24 jam dan 3 jam sebelumnya; di Google Calendar pengingatnya mengikuti setelan pengguna. Kalender tidak ikut berubah kalau pinjaman berubah.

Jaminan XLM memakai alur yang sama di halaman Borrow, dengan dua perbedaan: harganya dari Reflector, dan karena XLM diperdagangkan 24 jam, margin call bisa mulai kapan saja dan waktunya 24 jam tanpa syarat jam bursa. Sebagian XLM disisakan untuk saldo minimum akun dan biaya jaringan.

## Margin call

```mermaid
flowchart TD
  A[LTV melewati batas, atau jatuh tempo] --> B[Siapa pun memulai margin call]
  B --> C{Diperbaiki?}
  C -->|bayar, tambah saham, atau harga pulih| D[Margin call selesai]
  C -->|24 jam dan 2 jam bursa buka lewat| E[Likuidasi saat bursa buka]
  E -->|LTV| F[Sebagian dijual, pinjaman sehat lagi]
  E -->|jatuh tempo| G[Utang ditutup, sisa saham kembali]
```

Pinjaman yang jatuh tempo hanya selesai lewat pelunasan penuh.

## Pemulihan

| Kejadian | Yang terjadi |
|---|---|
| Harga melompat lebih dari 10% | Harga ditahan. Pinjaman baru dan likuidasi berhenti sampai pengamatan kedua, minimal 60 detik kemudian |
| Publisher mati | Harga kedaluwarsa. Tidak ada pinjaman baru atau likuidasi; pelunasan tetap jalan |
| Wallet menolak, memakai akun atau jaringan lain, atau tidak menjawab | Tidak ada yang dikirim; layar menjelaskan langkah berikutnya |
| Friendbot tidak menjawab saat membuat akun sementara | Akun tidak dibuat; diminta mencoba lagi sebentar kemudian |
| Jaringan lambat mengonfirmasi | Diminta memeriksa pinjaman dulu sebelum mencoba lagi, dengan tautan transaksinya |
| Lender menarik saat pool terpakai | Ditolak dengan alasan; bisa menarik sebatas kas |
| Jaminan tidak menutup utang | Cadangan menanggung dulu, lalu biaya yang belum dibagikan, lalu lender |
