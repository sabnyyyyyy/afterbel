# Produk dan bisnis

**Janji:** pinjam dolar dengan jaminan saham tokenisasi. Selama bursa tutup, pinjaman tidak bisa dilikuidasi.

## Pengguna

| Siapa | Kebutuhan | Yang didapat |
|---|---|---|
| Pemegang token saham | Kas tanpa menjual saham | Biaya diketahui di depan, waktu untuk memperbaiki posisi |
| Lender | Hasil dari stablecoin | 80% biaya pinjaman, cadangan kerugian 20% |
| Keeper | Insentif | Bonus 5% saat likuidasi |

Kebutuhan ini masih **asumsi**. Belum ada wawancara pengguna.

## Pendapatan

Kontrak sekarang tidak mengambil pendapatan untuk operator: 80% biaya ke lender, 20% ke cadangan. Sumber yang mungkin nanti adalah potongan dari biaya pinjaman atau spread jual beli. Keduanya belum dibuat.

Contoh: pinjaman $5.000 selama 7 hari dengan biaya 0,25% menghasilkan $12,50; lender menerima $10 dan cadangan $2,50.

## Yang harus ada sebelum uang sungguhan

- Token saham yang boleh dijaminkan dan bisa dijual saat likuidasi.
- Data harga berlisensi dari lebih dari satu penyedia.
- Audit kontrak, dan admin yang bukan satu key.
- Pendapat ahli hukum per yurisdiksi.
