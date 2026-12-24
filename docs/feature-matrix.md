# Fitur

"Testnet" berarti ada transaksi sukses di [bukti uji](transaction-test-plan.md). "Unit test" berarti belum ada transaksinya.

| Fitur | Jenis | Phase | Status |
|---|---|---|---|
| Deposit dan tarik lender | Wajib | 1 | Testnet |
| Pinjam bertenor | Wajib | 1 | Testnet |
| Lunasi, tambah jaminan | Wajib | 1 | Testnet |
| Tarik jaminan berlebih | Wajib | 1 | Testnet |
| Beli dan jual saham uji | Wajib | 1 | Testnet, harga simulasi |
| Margin call yang berhenti saat bursa tutup | Pembeda | 1 | Margin call: testnet. Berhenti saat tutup: unit test |
| Likuidasi sebagian, sisa kembali | Pembeda | 1 | Testnet, harga simulasi |
| Lompatan harga ditahan sampai dikonfirmasi | Pembeda | 1 | Testnet, harga simulasi |
| Jual secukupnya untuk melunasi | Pembeda | 1 | Testnet, harga simulasi |
| Harga saham asli | Wajib | 1 | Terkirim ke testnet; dipakai mulai bursa buka 24 Des 21:30 WIB |
| Landing dan dashboard | Wajib | 1 | Berjalan lokal; dicek di browser desktop dan mobile |
| Wallet | Wajib | 2 | Testnet. MetaMask sungguhan: sambung dan faucet. Langkah lain: wallet pengganti |
| Harga XLM lewat Reflector | Tambahan | 3 | Belum |
| Passkey tanpa private key di browser | Tambahan | 3 | Belum, perlu spike |
