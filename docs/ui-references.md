# Referensi UI

| Referensi | Yang benar-benar dilihat, 24 Des 2026 |
|---|---|
| Hero: screenshot Orbit | **Belum diterima.** Hero mengikuti deskripsi teksnya di skill: navbar transparan, teks dan tombol di tengah, visual besar di bagian bawah, tanpa carousel |
| Dashboard: Halden CRM | Versi publiknya di [21st.dev](https://21st.dev/@codeandchill/components/halden-sales-crm) (MIT, Code And Chill), dilihat berjalan di 1440 px dan mobile. Kode sumbernya tidak didapat |
| Bagian landing: [Craftsman](https://craftsman-contractor-landing-page-v1.21st.app/) | Dilihat berjalan di 1440 px. Mobile tidak dilihat |

## Pola yang dipakai

| Dari | Pola | Menjadi |
|---|---|---|
| Halden | Tab di bar atas, pindah ke bawah pada mobile | Navigasi aplikasi |
| Halden | Panel gelap besar berisi angka, progres, tiga angka samping | "You owe" dan jarak ke margin call |
| Halden | Batang mingguan | Jam bursa tujuh hari ke depan |
| Halden | Kartu "Next up" berwarna | Hal paling mendesak untuk peminjam |
| Craftsman | Daftar pilihan dan panel besar | Kalkulator pinjaman, untuk ketiga saham dan XLM |
| Craftsman | Dua kartu besar lalu empat kecil | Cara kerja margin call |
| Craftsman | Tiga kartu portofolio | Bukti transaksi testnet |

Ulasan, media sosial, dan form kontak dihapus karena tidak ada isinya yang nyata.

## Perapian desain, 25 Des 2026

Semua halaman dipotret di 1440 dan 390 px, termasuk pinjaman sungguhan di salinan harga simulasi saat sehat, kena margin call, dan bisa dilikuidasi.

| Yang kurang | Sekarang |
|---|---|
| Overview tanpa wallet berisi deretan $0 dan tiga tombol yang sama | Panel cara mulai dengan satu tombol, lalu harga, jam bursa, dan pool |
| Wallet tanpa pinjaman melihat dua kartu kosong | Panel besar menampilkan berapa yang bisa dipinjam dari isi wallet |
| Peringatan margin call tidak menyebut jumlah | Menyebut dolar yang perlu dibayar atau jaminan yang perlu ditambah. Rumusnya diuji di `web/lib/web.test.ts` |
| Skala harga menulis "0% lower" saat batasnya sudah lewat | Ada penanda harga sekarang dan tulisan "passed" |
| Status bursa tidak ada di HP | Satu baris di bawah bar atas |
| XLM tidak ada di landing dan kartu kepemilikan | Ada di keduanya |
| Test funds: pilih dari dropdown, lalu tekan | Satu tombol per jenis, dengan saldo |
| Loans kosong dan halaman 404 polos | Tiga cara pinjaman berakhir; 404 dengan identitas Afterbell |
| Tanpa jawaban testnet, halaman terus menulis "Reading" | Bilang testnet tidak menjawab dan sedang dicoba lagi |

Hero dan latar 3D tidak diubah. Lebar 320 sampai 1920 px dicek tanpa luapan ke samping, dan kontras teks minimal 4,5:1 (3:1 untuk teks besar), kecuali tombol nonaktif dan teks di atas gambar hero yang tidak ikut diukur.

## Identitas

Hijau botol `#12372a`, kuningan `#d9a441`, kertas `#eef2ed`, huruf Libre Franklin.

Hero adalah render 3D buatan sendiri di Blender (`design/hero.py`), tanpa aset luar: gedung bursa di ujung jalan. Malam dan gelap di dalam saat bursa tutup; pagi dan menyala saat bursa buka. Website memilih gambarnya dari jadwal bursa. HP memakai komposisi tegak sendiri.

Gerakannya digambar di browser (`web/components/hero-motion.ts`) dari lapisan render: lampu nyala, lampu mati, kedalaman, dan langit. Lampu dan jendela berkedip, bendera berkibar, awan bergerak, pantulan di jalan beriak, dan sudut pandang bergeser mengikuti mouse. Ada tombol jeda, dan gerakan mati sejak awal bagi pengguna yang memilih "reduced motion".
