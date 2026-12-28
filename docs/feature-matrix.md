# Fitur

"Testnet" berarti ada transaksi sukses di [bukti uji](transaction-test-plan.md). "Unit test" berarti belum ada transaksinya.

| Fitur | Jenis | Phase | Status |
|---|---|---|---|
| Deposit dan tarik lender | Wajib | 1 | Testnet |
| Pinjam bertenor | Wajib | 1 | Testnet |
| Lunasi, tambah jaminan | Wajib | 1 | Testnet |
| Tarik jaminan berlebih | Wajib | 1 | Testnet |
| Beli dan jual saham uji | Wajib | 1 | Testnet, harga simulasi |
| Margin call yang berhenti saat bursa tutup | Pembeda | 1 | Margin call: testnet. Ditolak saat bursa tutup: testnet dengan harga asli, 25 Des. Hitungan waktu yang berhenti: unit test |
| Likuidasi sebagian, sisa kembali | Pembeda | 1 | Testnet, harga simulasi |
| Lompatan harga ditahan sampai dikonfirmasi | Pembeda | 1 | Testnet, harga simulasi |
| Jual secukupnya untuk melunasi | Pembeda | 1 | Testnet, harga simulasi |
| Harga saham asli | Wajib | 1 | Terkirim ke testnet; dipakai mulai bursa buka 24 Des 21:30 WIB |
| Landing dan dashboard | Wajib | 1 | Berjalan lokal; dicek di browser desktop dan mobile |
| Wallet | Wajib | 2 | Testnet. MetaMask sungguhan: sambung dan faucet. Langkah lain: wallet pengganti |
| Bagian platform 10% dari biaya, dengan tombol tarik | Tambahan | 3 | Testnet, harga asli dan simulasi. Tombol tarik: browser dengan wallet pengganti |
| Tambah tenggat pinjaman ke kalender | Tambahan | 3 | Tanggal jatuh tempo dicek di browser desktop dan mobile. Tenggat margin call: unit test |
| Pinjaman jaminan XLM, harga Reflector | Tambahan | 3 | Testnet, harga Reflector asli. Browser desktop dan mobile dengan wallet pengganti. Margin call dan likuidasi di pool ini belum dijalankan |
| Coba tanpa wallet, akun testnet sementara | Tambahan | 4 | Testnet, harga asli. Browser desktop dan mobile, juga build produksi |
| Tanya kontrak: bisakah pinjaman ini dilikuidasi sekarang? | Pembeda | 4 | Testnet. Error 8 saat bursa tutup, error 15 untuk pinjaman XLM yang sehat |
| Passkey tanpa private key di browser | Tambahan | 3 | Disarankan tidak dikerjakan |
