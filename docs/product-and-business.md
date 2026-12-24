# Produk dan bisnis

**Janji:** pinjam dolar dengan jaminan saham tokenisasi. Selama bursa tutup, pinjaman tidak bisa dilikuidasi.

## Pengguna

| Siapa | Kebutuhan | Yang didapat |
|---|---|---|
| Pemegang token saham | Kas tanpa menjual saham | Biaya diketahui di depan, waktu untuk memperbaiki posisi |
| Lender | Hasil dari stablecoin | 80% biaya pinjaman, dilindungi cadangan kerugian |
| Keeper | Insentif | Bonus 5% saat likuidasi |

Kebutuhan ini masih **asumsi**. Belum ada wawancara pengguna.

## Pendapatan

Platform mendapat 10% dari biaya pinjaman. Lender mendapat 80% dan cadangan kerugian 10%. Bagian platform terkumpul di kontrak dan bisa ditarik kapan saja ke alamat `treasury`, lewat halaman Lend atau skrip. Di testnet nilainya nol, karena semua dolar adalah dolar uji. Angka 10% adalah **asumsi**, belum diuji ke pengguna.

Spread `stock-desk` menambah persediaan operator, tetapi tidak dicatat sebagai pendapatan terpisah.

Contoh: pinjaman $5.000 selama 7 hari dengan biaya 0,25% menghasilkan $12,50; lender menerima $10, cadangan $1,25 dan platform $1,25. Jika $1 juta terus dipinjamkan dengan biaya 1% per 30 hari, platform menerima sekitar $1.000 per bulan.

## Yang harus ada sebelum uang sungguhan

- Token saham yang boleh dijaminkan dan bisa dijual saat likuidasi.
- Data harga berlisensi dari lebih dari satu penyedia.
- Audit kontrak, dan admin yang bukan satu key.
- Pendapat ahli hukum per yurisdiksi.
