# Riset dan sumber

Tanggal riset: 24 Desember 2026. Status bukti:

- **[P]** dibaca langsung dari sumber primer, atau dicek langsung ke jaringan
- **[S]** sumber sekunder, atau ringkasan hasil pencarian; belum dibuka di sumber primernya
- **[A]** asumsi atau hipotesis kami

## 1. Hackathon

| Fakta | Status | Sumber |
|---|---|---|
| Deadline 30 Des 2026 03:00 UTC+7 (29 Des 20:00 UTC). Countdown DoraHacks adalah jam resmi | [P] | [Detail](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail), [Rules](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules) |
| Periode kerja yang dinilai dimulai 14 Des 2026 23:00 UTC+7 | [P] | Detail, Rules §4 |
| Tidak ada tema atau teknologi wajib. Testnet boleh. Video opsional | [P] | Detail |
| Wajib: repo publik, README, cara menjalankan, contract ID atau tx hash | [P] | Detail |
| Nilai: working product 30, innovation 25, market fit 25, code quality 20. Seri dimenangkan working product | [P] | Rules §5 |
| Hadiah top 10: $3.000 / 2.000 / 1.250 / 1.000 / 750 / 5 x 400, dibayar XLM | [P] | Rules §6 |
| Repo dinilai sesuai keadaannya saat deadline | [P] | Rules §4 |
| 927 build dan 1.862 hacker tercatat; daftar build disembunyikan penyelenggara | [P] | [Builds](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/build) |
| Tab Ideas menyebut "borrow against" aset tokenisasi sebagai arah yang disarankan | [P] | [Ideas](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/ideas) |

Yang perlu dicek sendiri oleh peserta (jangan kirim datanya ke chat): usia minimal 18 tahun dan dewasa menurut
hukum setempat; bukan warga atau penduduk wilayah yang dikecualikan; tidak ada di daftar sanksi; legalitas menerima kripto
di tempat tinggal; bukan pegawai SDF, juri, atau keluarganya; tidak melanggar perjanjian kerja. Pemenang
harus lolos verifikasi identitas Didit dan formulir pajak dalam 14 hari (Rules §3 dan §7).

## 2. Saham AS tokenisasi di Stellar

**Kesimpulan: kami tidak menemukan token saham tunggal AS (TSLA, AAPL, dan sejenisnya) dari penerbit resmi di Stellar.
Yang ada adalah fund indeks dengan akses terbatas.** Pencarian ini tidak bisa membuktikan ketiadaan secara mutlak.

| Aset | Temuan | Status |
|---|---|---|
| JQQQ (Janus Henderson / Anemoy / Centrifuge) | Fund BVI yang mengikuti Nasdaq-100, hanya di Stellar, diumumkan 27 Okt 2026. Pemegang mendapat eksposur ekonomi tidak langsung, **bukan** kepemilikan saham dan tanpa hak pemegang saham. Tidak tersedia untuk US persons | [P] [siaran pers](https://www.janushenderson.com/corporate/press-releases/janus-henderson-and-centrifuge-launch-blockchain-native-fund-tracking-the-nasdaq-100-index-jqqq/) |
| JQQQ: akses | Investor profesional non-AS, minimum $100.000 | [S] |
| JQQQ: custody dan redemption | Tidak disebut di siaran pers. **Belum terverifikasi** | - |
| JQQQ di mainnet | Kontrak `CAQYPRTX...SRFEK`, 1 pemegang, 0 trade | [P] API stellar.expert |
| deJQQQ (wrapper) | Kontrak `CDCUIB6A...TJBZ` baru dibuat sekitar 21-22 Des 2026, 2 pemegang, 0 trade. Interface punya `pause`, `block_user`, `force_burn` | [P] stellar.expert dan RPC mainnet |
| SPXUX / kode on-chain SPXU (WisdomTree 500 Digital Fund) | Issuer `stellar.wisdomtree.com` memakai auth_required, auth_revocable, dan clawback | [P] Horizon mainnet |
| SPXUX: hak | Catatan kepemilikan utama ada di transfer agent, blockchain hanya catatan sekunder | [S] |
| DTCC | Aset yang dikustodi DTC (Russell 1000, ETF, Treasury) ditargetkan tersedia di Stellar **H1 2027**. Belum live | [P] [DTCC](https://www.dtcc.com/news/2026/may/27/tokenization-service-to-connect-with-stellar-public-blockchain-as-dtc-advances-multi-chain-strategy) |
| xStocks, Ondo, Dinari | Tidak ditemukan bukti token saham mereka live di Stellar | [S] |
| Token bernama "TSLA" di Stellar DEX | Ada, dari issuer yang tidak terkait Tesla, dengan harga mendekati nol. **Jangan dipakai**; kode aset di Stellar tidak unik | [P] stellar.expert |

## 3. Harga dan oracle

| Sumber | Temuan | Status |
|---|---|---|
| Reflector testnet `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63` | Live, XLM/USD terbaca. 16 aset, semuanya kripto atau stablecoin, **tanpa saham** | [P] dipanggil 24 Des |
| RedStone testnet | BTC, ETH, XLM, USDC, PYUSD, SolvBTC. Tanpa saham | [P] [docs](https://developers.stellar.org/docs/data/oracles/oracle-providers) |
| Pyth Pro | Punya feed saham dan verifier testnet `CAYFT5JE...MRU52`. Verifikasi on-chain permissionless, datanya butuh API key; docs Stellar menyebut trial 14 hari | [P] docs yang sama |
| Pyth: apakah trial mencakup saham? | **Bertentangan.** Laporan forum menyebut HTTP 403 untuk saham; peserta lain berhasil settle TSLA bertanda tangan Pyth pada 21 Des di testnet | [S] [forum](https://dev-forum.pyth.network/t/pyth-pro-equity-entitlement-for-the-stocklana-hackathon-best-use-of-pyth-market-data/837); tx [bf60afd0](https://stellar.expert/explorer/testnet/tx/bf60afd00694e794d20ce96d3a4c0f66881e7f9c533b778692262c76938b33b8) dicek sukses [P], isi klaimnya dari README mereka [S] |
| Pyth Hermes | Sekarang HTTP 401 tanpa key | [P] dicek 24 Des |
| Chainlink Data Streams | Akun harus di-allowlist | [P] docs Stellar |

Kalender bursa: 24 Des tutup 13:00 ET (25 Des 01:00 WIB), 25 Des libur, 26-27 Des akhir pekan [S,
[NYSE](https://www.nyse.com/markets/hours-calendars)]. Pasar reguler buka lagi Senin 28 Des 21:30 WIB. Harga live hanya bisa
diuji malam ini, Senin malam, dan Selasa malam sebelum deadline.

## 4. Lending dan risiko

- Blend v2 menolak harga yang umurnya lebih dari 24 jam. [P] [pool.rs](https://github.com/blend-capital/blend-contracts-v2/blob/main/pool/src/pool/pool.rs) Akibatnya feed saham mentah membuat pool macet setiap akhir pekan.
- Sekitar $4,2 juta dari $3,56 miliar RWA di Stellar (0,1%) dipakai sebagai jaminan; sekitar 83% nilainya tidak punya pasar on-chain; freeze dan clawback menghambat likuidasi. [P, data 16 Okt] [RedStone](https://www.redstone.finance/research/next-phase-rwa-stellar-2026/)
- Nilai token saham lintas chain sekitar $3,17 miliar, hanya sekitar 2,6% dipakai sebagai jaminan. [P, data 28 Sep] [RedStone](https://www.redstone.finance/research/tokenized-stocks-2026/)
- Bursa AS buka sekitar 32,5 dari 168 jam per minggu. [P] sumber yang sama
- Exploit YieldBlox 22 Feb 2026: harga DEX tipis dimanipulasi, lebih dari $10 juta dipinjam. [P] RedStone. Pelajaran: harga DEX tipis tidak boleh menjadi acuan jaminan.
- LTV pembanding di chain lain: Venus 60% dengan likuidasi 70% untuk TSLAB/NVDAB [P, RedStone]; Aave 65-79% per saham [S].

## 5. Pengguna

- Pinjaman beragun efek (SBLOC) adalah produk yang sudah ada di keuangan tradisional. Alasan umumnya: butuh kas tanpa menjual dan memicu pajak. Risikonya: maintenance call yang biasanya memberi 2-3 hari, lalu penjualan paksa. [S] [FINRA](https://www.finra.org/investors/insights/securities-backed-lines-credit), [Investor.gov](https://www.investor.gov/additional-resources/news-alerts/alerts-bulletins/investor-alert-securities-backed-lines-credit)
- [A] Pemegang token saham ingin masa perbaikan serupa SBLOC, bukan likuidasi seketika. **Belum ada wawancara pengguna.**
- [A] Lender bersedia menerima masa perbaikan itu jika LTV rendah dan ada cadangan kerugian.

## 6. Peserta dan kompetitor hackathon

Pencarian GitHub publik 24 Des, tanpa login, sebagian terkena rate limit. Ini **tidak lengkap**: ada 927 build dan daftarnya
tertutup. Klaim di bawah berasal dari README mereka dan belum kami uji.

| Project | Yang dikerjakan | Dampak ke kita |
|---|---|---|
| [Navline](https://github.com/galaxygaming9999-hub/navline) | **Kompetitor langsung.** 31 pool Blend: saham, ETF, emas; harga Yahoo; oracle dengan haircut saat pasar tutup. Mengakui likuidasi belum didemokan | "Pinjam USDC dengan jaminan saham" saja sudah tidak baru |
| [Guarded Feed](https://github.com/jf-cmyk/stellar-guarded-feed) | Harga saham bertanda tangan penyedia data, pool Blend, likuidasi terisi dengan harga simulasi | Oracle saham juga sudah ada |
| [Weekend Bell](https://github.com/LeonardoRyuta/weekend-bell) | Harga saham akhir pekan dari pasar prediksi | Jangan bersaing di oracle akhir pekan |
| [Stayput](https://github.com/Hilda26/stayput) | Pinjaman bertenor tetap; fund tetap di akun peminjam | Tenor tetap saja tidak cukup sebagai pembeda |
| [Overdose](https://github.com/EternalZaeron/overdose), [RWA Guard](https://github.com/Khalid-000-ME/RWA-Guard), [Firebreak](https://github.com/CryptoZephyr/firebreak), [Ballast](https://github.com/Ballast667/ballast-contracts) | Pinjaman beragun fund dan masalah freeze/clawback | Area fund T-bill sudah padat |
| [Parallax](https://github.com/parallaxtoken/parallax) | Mengirim USDC Stellar lewat CCTP untuk membeli token saham di Base | Token sahamnya berada di Base, bukan Stellar |

Agama (`agamafinance/agama-stellar`) muncul di hasil pencarian, tetapi repo-nya 404 saat dibuka.

### Navline: temuan dari kode publiknya

Dibaca 24 Des 2026. Deployment mereka tidak diserang dan alur pinjamnya tidak dicoba. Angka adalah hitungan kami dari parameter di kode.

- Saat bursa tutup, nilai jaminan dipotong setelah 20 jam: 3% per hari untuk kelas TSLA, 2% untuk saham besar. Untuk libur Natal 92,5 jam hasilnya sekitar 9,1% dan 6,0%. README mereka menyebut sekitar 4%. [A] Peminjam yang dekat batas bisa terlikuidasi tanpa ada pergerakan harga.
- `lastprice` selalu memakai waktu sekarang, sehingga harga berumur beberapa hari tampak baru bagi Blend.
- Jika harga melompat melewati batas 15-20%, relayer mengirim harga yang dipotong lalu mendekati harga asli bertahap. [A] Selama itu pinjaman baru memakai harga yang terlalu tinggi.
- Tidak ada tenor, jual beli, layar likuidasi, atau keeper likuidasi.
- Secret demo wallet disimpan di localStorage browser. Admin oracle bisa upgrade tanpa jeda.
- **Mereka unggul:** sudah live, 31 pasar, UI rapi, dan kode lending Blend v2 yang diaudit Code4rena dan Certora. Hash wasm 3 dari 31 pool kami cocokkan dengan Blend v2 resmi.

## 7. Regulasi (area validasi, bukan kesimpulan hukum)

- SEC menerbitkan Innovation Exemption lima tahun pada 17 Sep 2026 untuk venue AMM yang memperdagangkan NMS stock tokenisasi; menurut ringkasan firma hukum, eksposur sintetis tidak tercakup. [S] [SEC 2026-90](https://www.sec.gov/newsroom/press-releases/2026-90-sec-issues-innovation-exemption-facilitate-trading-tokenized-nms-stock-request-comment) (belum dibuka langsung)
- Perlu ahli hukum sebelum mainnet: status token sebagai efek, izin meminjamkan, izin menjual ke tiap yurisdiksi, KYC, lisensi data harga, perlakuan pajak.

## 8. Celah riset

- Hak, custody, redemption, dan prospektus JQQQ/SPXUX belum dibaca dari dokumen penawaran.
- X, Reddit, Discord, dan Telegram belum diteliti; tidak ada validasi pengguna langsung.
- Akses Pyth untuk saham belum diuji karena butuh akun pengguna.
