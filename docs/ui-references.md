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
| Craftsman | Daftar pilihan dan panel besar | Kalkulator pinjaman |
| Craftsman | Dua kartu besar lalu empat kecil | Cara kerja margin call |
| Craftsman | Tiga kartu portofolio | Bukti transaksi testnet |

Ulasan, media sosial, dan form kontak dihapus karena tidak ada isinya yang nyata.

## Identitas

Hijau botol `#12372a`, kuningan `#d9a441`, kertas `#eef2ed`, huruf Libre Franklin.

Hero adalah render 3D buatan sendiri di Blender (`design/hero.py`), tanpa aset luar: gedung bursa di ujung jalan. Malam dan gelap di dalam saat bursa tutup; pagi dan menyala saat bursa buka. Website memilih gambarnya dari jadwal bursa. HP memakai komposisi tegak sendiri.

Gerakannya digambar di browser (`web/components/hero-motion.ts`) dari lapisan render: lampu nyala, lampu mati, kedalaman, dan langit. Lampu dan jendela berkedip, bendera berkibar, awan bergerak, pantulan di jalan beriak, dan sudut pandang bergeser mengikuti mouse. Ada tombol jeda, dan gerakan mati sejak awal bagi pengguna yang memilih "reduced motion".
