# Uji transaksi

Semua di Stellar **testnet**. Dua uji di bawah memakai salinan kontrak terpisah dengan **harga simulasi** dan masa margin call 45 detik, supaya semua akhir pinjaman bisa dijalankan. Kodenya sama dengan salinan yang memakai harga saham asli.

## Siklus lengkap: `npm run stress`

Selesai 2026-12-24T15:17:08.865Z, dengan pembagian biaya 80/10/10. Loan book `CCRGM46KYHWKMRX5QONCVKAGOV5HWLUAZDBZCUZSFJNYJXBEXZGHZAQ4`.

| Langkah | Bukti |
|---|---|
| price 14.24 accepted | [7f3f3e09bc…](https://stellar.expert/explorer/testnet/tx/7f3f3e09bc1ead02d37fe2fa1dc023d8c59aecba23f9915680469328b5e657a5) |
| price 15.52 accepted | [cd5f91034c…](https://stellar.expert/explorer/testnet/tx/cd5f91034cf2931dee9d923bde168e6264fc1c7cdb97e65dec6703f55ff1c470) |
| price 16.92 accepted | [e4b29db887…](https://stellar.expert/explorer/testnet/tx/e4b29db887a0e6c0384fe3264c582e19de2f5480c9dda1a934089066cfcd6bf6) |
| price 18.44 accepted | [e5ffff20b1…](https://stellar.expert/explorer/testnet/tx/e5ffff20b123e07d6f122e9f816f9dccd9ce34ea7ec498434ef878c60c09135c) |
| price 20.1 accepted | [b299f98c0e…](https://stellar.expert/explorer/testnet/tx/b299f98c0eae01ec15eece6b7a3fcf9db8aedd59d174fa29a93bfea07c2979a3) |
| price 21.91 accepted | [8d805a39ff…](https://stellar.expert/explorer/testnet/tx/8d805a39ff171e719a043442997cc209d478181d27e9d8d90eac062720a20123) |
| price 23.88 accepted | [c3bd789f82…](https://stellar.expert/explorer/testnet/tx/c3bd789f829065109db7a70b8d09d660433d69303fcc489c594f288aefde8bbb) |
| price 26.03 accepted | [4875601849…](https://stellar.expert/explorer/testnet/tx/4875601849230950b9f5bbb9f527ebb555bb43d32fadf36bc5f9a326ca3bef56) |
| price 28.37 accepted | [7794130023…](https://stellar.expert/explorer/testnet/tx/7794130023f057a3d3ef7e426c050f3599bd2ba55190ed5cbc5746c09423a4fa) |
| price 30.92 accepted | [6665e35c3d…](https://stellar.expert/explorer/testnet/tx/6665e35c3d6a38e157da588f05b6bb0cf4576ce844351bdbba91332abf564564) |
| price 33.7 accepted | [0cfc0fb47f…](https://stellar.expert/explorer/testnet/tx/0cfc0fb47ffa68fc870da32d46f9c4215698e76c38dedbdb4733ac9455a5156d) |
| price 36.73 accepted | [743d258098…](https://stellar.expert/explorer/testnet/tx/743d25809832fc53bd72d698a6e86d4a9510ab1d2c2c333ddf83945cbdfc0ed4) |
| price 40.04 accepted | [b28fe6329f…](https://stellar.expert/explorer/testnet/tx/b28fe6329ff7086816116e64265938d017526c4cb5fadca6843097b5db70742b) |
| price 43.64 accepted | [d7c02100a5…](https://stellar.expert/explorer/testnet/tx/d7c02100a5d4f70938e33160a9c500d1ad9aa1b633d13f1d7f7ba17fe4b38b42) |
| price 47.57 accepted | [c03c961221…](https://stellar.expert/explorer/testnet/tx/c03c9612218ce8b88c970cec0358f5627d021872ea4c40c5be2f81d9cc97c0c2) |
| price 51.85 accepted | [bc3b6b1e35…](https://stellar.expert/explorer/testnet/tx/bc3b6b1e3503996b43d23e966f8d1ddf5f284802dc9e8c0113995f31accca18f) |
| price 56.52 accepted | [23806646b0…](https://stellar.expert/explorer/testnet/tx/23806646b06374acfb045151298a54bfce0350a3d5894044fde8b910ba812abc) |
| price 61.61 accepted | [94c5b44704…](https://stellar.expert/explorer/testnet/tx/94c5b44704cc817a0579171f4de2f05d6682cdd8d9b6d24c35de3314da8e015c) |
| price 67.15 accepted | [824ffb689e…](https://stellar.expert/explorer/testnet/tx/824ffb689e9ce50a24a0d19ea18f138e4a2cce1b66a2d70a27f9243b5bdd3d09) |
| price 73.19 accepted | [df803e9f88…](https://stellar.expert/explorer/testnet/tx/df803e9f88ba085e155b3744c0a89dd7646ef135469568c3deb8346d162ba14b) |
| price 79.78 accepted | [e2e7f508ff…](https://stellar.expert/explorer/testnet/tx/e2e7f508ff6aaa7e51b4c08b38990da7c9ee271050917aa8d2bea73c33c5d33f) |
| price 86.96 accepted | [6513fc882b…](https://stellar.expert/explorer/testnet/tx/6513fc882bc9f76a152ec34d5a25ee0636b45c674eb53624a46d216d671b9d7f) |
| price 94.79 accepted | [1f96544155…](https://stellar.expert/explorer/testnet/tx/1f965441553a795e77b4acc261a592fce48a6abc31303420d2f1dc3b40a761bc) |
| price 100 accepted | [79cbb2a958…](https://stellar.expert/explorer/testnet/tx/79cbb2a958203d89e3923e64ec780889976e56ccd74de7f08a3589a807f84055) |
| loan 3: 2900 against 60 shares | [7c30c281ed…](https://stellar.expert/explorer/testnet/tx/7c30c281eda5bbb0f83f2ac977f1669211fac61b360fdd906372afeee5ccbf78) |
| loan 1: 2900 against 60 shares | [a64f5e8507…](https://stellar.expert/explorer/testnet/tx/a64f5e85075e529c87ca1ba2c6666e017700e060702f09c3adb760a4e2a92d0d) |
| loan 2: 1000 against 40 shares | [87171b2065…](https://stellar.expert/explorer/testnet/tx/87171b2065c95d7e63198fb6e8b9e0dad9b80d10cb7e2c53fdd844c4121b4472) |
| loan 5: 2900 against 60 shares | [20a42a9069…](https://stellar.expert/explorer/testnet/tx/20a42a9069e77923cf6dc0ec90fef148ac7c9c5c6646fbc56b112d0ed6a6f260) |
| loan 4: 2900 against 60 shares | [fccfff5805…](https://stellar.expert/explorer/testnet/tx/fccfff5805927fd81807579b08838b8148feb0e0e5ba846fedc43fc32452f975) |
| loan 1 repaid: 2900.03 | [92457833ac…](https://stellar.expert/explorer/testnet/tx/92457833ac628a7b5a98f7fb4bb0f7011a741542d1db570743ea67ae8c24031b) |
| loan 5 closed by selling 29.09 shares | [ecdeb0bdad…](https://stellar.expert/explorer/testnet/tx/ecdeb0bdad8e84a9061109c25d250e988f6c378b805d86f3895971996622ddaa) |
| price 91 accepted | [bd2388857b…](https://stellar.expert/explorer/testnet/tx/bd2388857bb6aaa79f42b99beed38908701214700d9dba78c6799524a6ce0a24) |
| price 83 accepted | [94633290db…](https://stellar.expert/explorer/testnet/tx/94633290dbea1cce9b27a0d72d74c9c510eb8431f6f8aab7a1a1b651fc607a39) |
| price 75 accepted | [9ce2d4b8b8…](https://stellar.expert/explorer/testnet/tx/9ce2d4b8b857e24b3776579a2c16f511002224cde53e4c6338fc787d0def41e8) |
| price 73 accepted | [7d9cd609b3…](https://stellar.expert/explorer/testnet/tx/7d9cd609b3f736946ddc7fcf4b2b7000b00a046e2238c7d607e5ba2e85031fed) |
| refused: liquidation before a margin call | Ditolak saat simulasi, kode 15 |
| margin_call loan 3 | [d636fabe4e…](https://stellar.expert/explorer/testnet/tx/d636fabe4e36ed155488110af4d638b88f4158a351ddf407ea84ad69392e7f23) |
| margin_call loan 4 | [ef72000577…](https://stellar.expert/explorer/testnet/tx/ef72000577e01bdef04405c40d2a1488f82736e4a270d32820f7349de2ee4f48) |
| refused: liquidation during the cure period | Ditolak saat simulasi, kode 16 |
| loan 3 cured with 20 more shares | [80a7eca7be…](https://stellar.expert/explorer/testnet/tx/80a7eca7beeda1ad4e97cc4369eabd65fd78a673cd0241ff76308f6a8972f679) |
| liquidate loan 4: 1495.20 for 21.51 shares | [929b4298c3…](https://stellar.expert/explorer/testnet/tx/929b4298c35a4326c6bebc869f3a42a6a5f64f8b9a4b325ea28106965b08e9b6) |
| margin_call loan 2 | [7436021dee…](https://stellar.expert/explorer/testnet/tx/7436021dee2c37b6b1c6c4c489af75fd25b1ae0465da99aae29af2c1b393c9cc) |
| liquidate loan 2: 1018.00 for 14.64 shares | [556ebdded0…](https://stellar.expert/explorer/testnet/tx/556ebdded000101601fc07239b76c1fe25812699b53546568590c3736746775d) |
| loan 4 healthy again, kept 38.49 of 60 shares | Dibaca dari kontrak |
| overdue loan 2 closed, borrower holds 85.36 of 100 shares | Dibaca dari kontrak |
| keeper sold 36.15 shares for 2630.95 | [bf45f0858d…](https://stellar.expert/explorer/testnet/tx/bf45f0858da0a38361f5fa1013d01d879453ed929e4acb2c20c2f41fd28f5e3b) |
| price 44 HELD, waiting for confirmation | [bbde6b3fc7…](https://stellar.expert/explorer/testnet/tx/bbde6b3fc7405db219392798475c6df6d5f8f6542afecf588af519392ba296d0) |
| refused: liquidation on an unconfirmed price | Ditolak saat simulasi, kode 7 |
| price 44.2 accepted | [91456133f8…](https://stellar.expert/explorer/testnet/tx/91456133f8a0bdb02eea9732cefd63b4989672c1688c215d6ab578dec1a244d9) |
| liquidate loan 3: 2384.32 for 56.64 shares | [843a0cf67a…](https://stellar.expert/explorer/testnet/tx/843a0cf67a598b8c26b731a12cb4c3312f7ae408b1e1a25fe054952efe1eee64) |
| liquidate loan 4: 1167.31 for 27.73 shares | [6fd7d38a08…](https://stellar.expert/explorer/testnet/tx/6fd7d38a087c5ad77a36e04177abf43bd89ea245df226766851e2e5b55f20d0b) |
| bought 2.26 shares for 100 | [47f7e94d9c…](https://stellar.expert/explorer/testnet/tx/47f7e94d9c8c5efe6fec32c3650d9b771329b534e035f6717fd683010d1e8ea6) |
| lender withdrew 1000.01 for 1000 pool shares | [2060306a21…](https://stellar.expert/explorer/testnet/tx/2060306a21d9441bddddc1d1ba403f648cf940d2dfb228eac9563205c600efb7) |
| platform share claimed: 1.81 | [c4db576418…](https://stellar.expert/explorer/testnet/tx/c4db576418829818830bbf2c824f1085c46175145200ac198d4eee1be8c97c6c) |
| pool balance equals cash, reserve and platform share | Dibaca dari kontrak |

Hasil sebelum bagian platform ditambahkan ada di `docs/evidence/stress-run-before-platform-fee.json`.

## Kode transaksi website: `npm run test:web-flow`

Selesai 2026-12-24T15:38:11.281Z. Menjalankan `web/lib/chain.ts`, kode yang sama dengan tombol di website, memakai kunci sekali pakai. Yang tidak tercakup hanya jendela tanda tangan wallet.

| Langkah | Bukti |
|---|---|
| get test shares | [4e0be3e54e…](https://stellar.expert/explorer/testnet/tx/4e0be3e54ef0d9b1ce914ce3d687550b5db162678086b23f15249cb1ecb0a12c) |
| lender gets test dollars | [fcc242d5dd…](https://stellar.expert/explorer/testnet/tx/fcc242d5dd7702e74617715b3eb0a56d4d0fb613312cae0d407e624124f57ab0) |
| get test dollars | [ffdc272a28…](https://stellar.expert/explorer/testnet/tx/ffdc272a28f139d10489aef68cb436da9924d0589ce5527a82a353d4468ef4ce) |
| deposit 1000 | [00279619c6…](https://stellar.expert/explorer/testnet/tx/00279619c667d0ad6ea5b525e105504a9b152cd6e102a0d08978f421eb48ad03) |
| borrow the maximum, 1104.99 | [745aa7aded…](https://stellar.expert/explorer/testnet/tx/745aa7aded017e81407907e46d073d1d3114a234dda507a5011a5d605ab40859) |
| add 10 shares | [da2382146f…](https://stellar.expert/explorer/testnet/tx/da2382146f6319bec58835229930ecbb749e1e6af69ba694eb4b919b7852ffe5) |
| take 5 shares out | [261e0f2222…](https://stellar.expert/explorer/testnet/tx/261e0f2222917735ab167466d776ee58c3f07ab7ce4330f4363df662f39a88d6) |
| repay 200 | [f2e415ea43…](https://stellar.expert/explorer/testnet/tx/f2e415ea4387be1af2e972a7148c1764eceb02e00427cba5fb855c45eb9380e2) |
| repay the rest | [e431da8c99…](https://stellar.expert/explorer/testnet/tx/e431da8c99893fcac49335612e7a9cc317ad9402332a00b92cd9d79e3c0160b1) |
| borrow again | [c4aeadff5d…](https://stellar.expert/explorer/testnet/tx/c4aeadff5dad7081081fd8d203642389a031248c3a310e0366d259e7378ba690) |
| sell shares to close | [efd3b1402a…](https://stellar.expert/explorer/testnet/tx/efd3b1402a42c9feb426725ef5f5ea38741f30584d079d0fcc2ff0ea84d16cf8) |
| buy shares for 100 | [19b6255ab5…](https://stellar.expert/explorer/testnet/tx/19b6255ab50bcc44fee700dabd0f0fd3d38b019d535cf00c24ceeacaa28feddd) |
| sell 1 share | [3a33ee3745…](https://stellar.expert/explorer/testnet/tx/3a33ee37452b16f251261ac0eea1a283bef0b46c4e06bd79e4be1c0b8c1e3ca1) |
| withdraw everything | [441f9a9998…](https://stellar.expert/explorer/testnet/tx/441f9a9998f336e35ccabe5c6a27d3e5d50abece646ca189c835cbbccc547136) |

Dua penolakan juga diperiksa: meminta token uji lagi sebelum satu jam, dan meminjam melebihi batas. Keduanya menghasilkan pesan yang bisa dibaca pengguna.

## Tombol website dengan wallet pengganti: `npm run test:wallet`

24 Des 2026, di browser, harga simulasi. `ops/test-wallet.mjs` berperan sebagai ekstensi wallet dan menandatangani dengan kunci sekali pakai di luar browser. **Ini bukan wallet sungguhan.** Yang terbukti: tombol, pesan, dan angka di layar. Kelima belas hash dicek ulang ke RPC testnet dan sukses.

| Langkah | Bukti |
|---|---|
| Ambil saham uji | [6be76a2d32…](https://stellar.expert/explorer/testnet/tx/6be76a2d32fdd666cd3cf05e060b38c667f7d4b222e9394384ccd4808be01c78) |
| Ambil dolar uji | [1dd010429f…](https://stellar.expert/explorer/testnet/tx/1dd010429f747b83fe376cfe47986546540a2356fbf36281902c9617ac243182) |
| Pinjam 1.104,99 dengan jaminan 50 saham | [9a470cd856…](https://stellar.expert/explorer/testnet/tx/9a470cd8563641ca8d0c135efebada5a953fd8f11f74587d51a1cfc384467480) |
| Tambah 10 saham | [247d597a78…](https://stellar.expert/explorer/testnet/tx/247d597a787a4c853b0a7f8ccacf19220333026d26f8d13ad12387048e0a0fe3) |
| Tarik 5 saham | [c415b64d22…](https://stellar.expert/explorer/testnet/tx/c415b64d22b3fde8d9b43ac958b6c66ee9b0756df16d98c856ea085b9cb9605a) |
| Lunasi 200 | [118ef0b264…](https://stellar.expert/explorer/testnet/tx/118ef0b26490ddb33762d2d9c10f23a9e1479ff3b92ff866d72e42f8185364ba) |
| Lunasi sisanya | [5f06e2f8d4…](https://stellar.expert/explorer/testnet/tx/5f06e2f8d44c91a3999264cf94a258bdb02c9f95c6b564649fd272a61824f7f4) |
| Beli saham seharga 100 | [b4e7ea81d3…](https://stellar.expert/explorer/testnet/tx/b4e7ea81d3625624f5a87553cac0ad068492389e40b8ebab960a812f4c059562) |
| Jual 1 saham | [33daa9cf8d…](https://stellar.expert/explorer/testnet/tx/33daa9cf8dc83b627c1c1ddb183ea6e34cabcc282a402416f92175b45f17fe06) |
| Setor 1.000 ke pool | [db48408fcc…](https://stellar.expert/explorer/testnet/tx/db48408fcc06e64f08092ea0bc0bb4a7d3fc31d0f3fc68b2aaca00420566931c) |
| Tarik semuanya dari pool | [488c006688…](https://stellar.expert/explorer/testnet/tx/488c006688ac9896cd8acd15479fa6c8dfea242ba40b6317f764bdac809650ea) |
| Pinjam 300 | [f73015f23a…](https://stellar.expert/explorer/testnet/tx/f73015f23a39469d1a4c7c89cb1811d4095f3f40b16153ef4c7b45f2f4bd2899) |
| Jual saham untuk menutup pinjaman | [8fc807c74e…](https://stellar.expert/explorer/testnet/tx/8fc807c74e256e862d1001cc8b052093c5402076133e761274d0d8948ae55dd5) |
| Pinjam 300 di layar HP | [dd365bd33e…](https://stellar.expert/explorer/testnet/tx/dd365bd33ef89ecfc190dd0db55240557af8da90896d54a1527c90b8822b3559) |
| Lunasi di layar HP | [20721935bc…](https://stellar.expert/explorer/testnet/tx/20721935bc8ad17d08ace144b2884a013de0ba4fd1aff1f56c619bb8e567a320) |

| Gangguan yang dicoba | Hasil |
|---|---|
| Pengguna menolak tanda tangan | "You cancelled in your wallet. Nothing was sent." |
| Wallet memakai akun lain, atau jaringan mainnet | Ditolak sebelum dikirim, diminta pindah ke testnet dan akun yang benar |
| Wallet tidak menjawab setelah halaman dimuat ulang | Diminta membuka atau menghubungkan ulang wallet |
| Mengambil dana uji dua kali, menarik saham terlalu banyak | Ditolak dengan alasannya |

Keeper juga diuji menjual saham hasil likuidasi: [8696393b1f…](https://stellar.expert/explorer/testnet/tx/8696393b1f028b50039bb9f28ad95b8ca4baf1113e1c10acb33d07a803520e5a), 86,63 saham menjadi 3.817,38 dolar uji (harga simulasi).

## Harga saham asli, bursa buka: `node ops/live-flow.mjs open`

24 Des 2026, 21:31 WIB, salinan `live`, TSLA $397,905. Semua lolos, dan kesembilan hash dicek ulang ke Horizon. Meminjam di atas batas juga ditolak seperti seharusnya.

| Langkah | Bukti |
|---|---|
| get test TSLA | [b28985d9e9…](https://stellar.expert/explorer/testnet/tx/b28985d9e9b2c1c417a8d4124ff68fbbd1b72923ff8f26141263b400c4ed7a5a) |
| get test dollars | [64818f31b0…](https://stellar.expert/explorer/testnet/tx/64818f31b00ebe7fb1152f7005bb6beaf684eb10e9473efb5ffd116dd0bc0085) |
| borrow 317.21 against 2 shares | [305d6ed9f5…](https://stellar.expert/explorer/testnet/tx/305d6ed9f57aa44b24828ddef623687d20c1ec64f22da88d480fb84f0cafdbe7) |
| add 1 share | [7120e65cc5…](https://stellar.expert/explorer/testnet/tx/7120e65cc5fa550b9ee6394484d71dc45415c3e34374328a8df9f4a7e92259d9) |
| repay 100 | [17b786cec0…](https://stellar.expert/explorer/testnet/tx/17b786cec0a58e79beae9571e5d7df79a1609ebcd448942b09569b1ca919bed8) |
| repay the rest | [378b7635b9…](https://stellar.expert/explorer/testnet/tx/378b7635b9bf1a9234951382c68e23aa991776f83be79dae6115ed56eee5a366) |
| buy TSLA for 100 | [0f618776a3…](https://stellar.expert/explorer/testnet/tx/0f618776a3f0ef360efc2b66233eadb7f432da64c7dc9dadddd44cba232ffbe2) |
| sell 0.2 TSLA | [f65dd5b7e4…](https://stellar.expert/explorer/testnet/tx/f65dd5b7e49ddcc20774ff079a2bf8aaef0e89ca3bf824b444cfb0a4be373a67) |
| borrow 250 against 2 shares, left open over the closure | [17dc6e8732…](https://stellar.expert/explorer/testnet/tx/17dc6e8732f0f1bd556fb3b90e5cd32ef3a58a86818d88a4c9c93caa87593401) |

Rekaman demo mengulang alurnya di website dengan wallet pengganti:

| Pesan di website | Bukti |
|---|---|
| You received test dollars | [4bbb897601…](https://stellar.expert/explorer/testnet/tx/4bbb8976017991d546498febf806e6aea13cc4a553b852e401e8c3b21296cdb3) |
| You received TSLA shares | [aaf210c542…](https://stellar.expert/explorer/testnet/tx/aaf210c542d34ed333477107284180bced636cd7b6e210d7d90ee9043f2dec85) |
| You borrowed $250.00 | [791d943e1f…](https://stellar.expert/explorer/testnet/tx/791d943e1f4d36ed7175892865f71fbadad981e4fff3cb54c8d34d3efe9e81d3) |
| Loan repaid. Your shares are back | [b5be5e2ed1…](https://stellar.expert/explorer/testnet/tx/b5be5e2ed1a24b0ff11b62add832887c0287a4d4d90e3b96ce5d07827ca0165d) |
| You bought TSLA shares | [725eca3554…](https://stellar.expert/explorer/testnet/tx/725eca3554057a468369259b2634499fb1a37d0c3f4a93d9b252888de0ab0948) |
| You deposited $1,000.00 | [9ca5093887…](https://stellar.expert/explorer/testnet/tx/9ca5093887aeb11d0350ecc76d667c53de524a0fb9da85cb98aad272abafe6e3) |

## Wallet sungguhan: MetaMask di Edge

24 Des 2026, dijalankan pengguna di website dengan salinan `live`. Pinjaman dan pelunasannya dilakukan di https://www.afterbell.web.id dengan harga TSLA asli.

| Langkah | Bukti |
|---|---|
| Ambil 5.000 dolar uji | [457802f1a9…](https://stellar.expert/explorer/testnet/tx/457802f1a92267769a6753ad69b71daf0907d004c6a630b69a871e36f3983b2e) |
| Ambil 5 saham TSLA uji | [caacc61596…](https://stellar.expert/explorer/testnet/tx/caacc615963982035c99ffa9d2092bed17f2dd80e330211777c209f0ce33cc8b) |
| Ambil 5.000 dolar uji lagi | [1533327921…](https://stellar.expert/explorer/testnet/tx/1533327921046a3f0d86fe1819f6f1573f89a678a8f58eaee7004a95b183b418) |
| Ambil 5 saham TSLA uji lagi | [168159b1f2…](https://stellar.expert/explorer/testnet/tx/168159b1f20eeebc85f409200c109ff1ce6ede0d3d0024176db1f257705d6392) |
| Pinjam 250 dengan jaminan 2 TSLA, 7 hari | [e83c3ce28c…](https://stellar.expert/explorer/testnet/tx/e83c3ce28c7386d4c3e67c41742d825e12a567f0b3cde6979a13ff74620d5c35) |
| Lunasi, saham kembali | [84891eb930…](https://stellar.expert/explorer/testnet/tx/84891eb930f15e4c83f336768e0611da486ad45eacad6610ef74eee778a93b33) |

MetaMask bawaan menolak testnet ([laporan terbuka](https://github.com/MetaMask/connect-stellar/issues/19)), jadi website memakai Stellar Snap ([web/lib/metamask.ts](../web/lib/metamask.ts)). Sebelumnya jalur ini diuji dengan MetaMask pengganti: [1aa11e4add…](https://stellar.expert/explorer/testnet/tx/1aa11e4add54cb9658a1fe2169e01435945d2cf58ff3bbb847b35a20c1285742).

## Pengingat kalender

24 Des 2026, wallet pengganti di browser, salinan `live`: pinjam $20 dengan jaminan 1 TSLA (pinjaman 6), lalu unduh `.ics` dan periksa tautan Google Calendar. Waktunya cocok dengan jatuh tempo di kontrak. Hash tidak dicatat. Kunci wallet itu sekali pakai, jadi pinjaman 6 tidak akan dilunasi dan akan jatuh tempo 31 Des 22:02 WIB.

## Kontrak pinjaman baru dengan harga asli

Setelah bagian platform ditambahkan. Loan book `CDRKFA63SM6LKOTCVESU32ICLOXYB3YSCOSC4YZN22KOK6V726OBLN4J`, harga Yahoo Finance quotes, one publisher.

| Langkah | Bukti |
|---|---|
| TSLA 395.71 from 2026-12-24T15:14:57.000Z, market open | Dibaca dari kontrak |
| refused: borrowing above the open-market limit | Ditolak saat simulasi, kode 9 |
| borrow 315.45 against 2 shares | [49c1c085da…](https://stellar.expert/explorer/testnet/tx/49c1c085dae36448e694074c9503272a2c88918defe61d5ab656fec0ad9250e4) |
| add 1 share | [7af1b3b6f5…](https://stellar.expert/explorer/testnet/tx/7af1b3b6f540aebe19c3661767616204da741f09793532961087273677831bb5) |
| repay 100 | [ff1b6b2c63…](https://stellar.expert/explorer/testnet/tx/ff1b6b2c630bffa6c6ea7a116b57da7d67c8a4aab5a56da496f4e66e26f15da9) |
| repay the rest | [344661dfeb…](https://stellar.expert/explorer/testnet/tx/344661dfeb324de56cd98e306c113acf3c1df79b75c8858a20b55d461ae91c46) |
| send the platform share of 0.01 to GAFW…E6JT | [222ec0c453…](https://stellar.expert/explorer/testnet/tx/222ec0c4534629f2172c63806613f60fb692b5b4208b6187075d17298fd476e8) |
| buy TSLA for 100 | [b69731ba5a…](https://stellar.expert/explorer/testnet/tx/b69731ba5aff80e3fa21674757ae6c8de07266f1218dd2d5cbeeacdcd473a5e1) |
| sell 0.2 TSLA | [b66fc8bdbd…](https://stellar.expert/explorer/testnet/tx/b66fc8bdbdaefd5288a2cc164a799e2b3deb1188690185cb4b83a3fd48732803) |
| borrow 250 against 2 shares, left open over the closure | [7c18efcd3d…](https://stellar.expert/explorer/testnet/tx/7c18efcd3d44b27126f7516d0e753f919ed24ab9cdcadb4a76cb6ef36ac8adca) |

## Pinjaman XLM: `node ops/xlm-flow.mjs`

Selesai 2026-12-24T15:31:57.000Z. Harga dari Reflector, loan book `CB4NOBR3FHRZ35WWBPFCKUKVCIBC6GUD2WHBTTTRZJLMFJ76J2SQGCMM`.

| Langkah | Bukti |
|---|---|
| XLM at 0.120489 dollars from Reflector, 2026-12-24T15:30:00.000Z | Dibaca dari kontrak |
| US stock market open, XLM market open | Dibaca dari kontrak |
| refused: borrowing above the limit | Ditolak saat simulasi, kode 9 |
| borrow 83.31 against 2000 XLM | [98742c8870…](https://stellar.expert/explorer/testnet/tx/98742c88708472fddc9fe775f1c406bee142c70b304fb23ccb86ed6bb54f72f4) |
| refused: margin call on a healthy loan | Ditolak saat simulasi, kode 15 |
| add 500 XLM | [a8f2326d92…](https://stellar.expert/explorer/testnet/tx/a8f2326d92e5187070e0fa280b6afed8d7d196c49866fce76107fe0530ab8daf) |
| take 200 XLM out | [269fa143b5…](https://stellar.expert/explorer/testnet/tx/269fa143b5b0853fdc2f9258fe2835469125a4383122d6d0d4a6449897c48470) |
| repay 20 | [57d35589cb…](https://stellar.expert/explorer/testnet/tx/57d35589cbd25c2c557ba9028012f11e8a00312ad8a7926aa561b37e40884a07) |
| repay the rest | [20a705fe27…](https://stellar.expert/explorer/testnet/tx/20a705fe275c9e7f4045dd5524c4d46104593044305f09590a25e1d8a3f62a8d) |
| all 2300 XLM back; network fees so far 0.17 XLM | Dibaca dari kontrak |
| borrow 50 against 2000 XLM | [c5f8ce38f6…](https://stellar.expert/explorer/testnet/tx/c5f8ce38f6a08ec99c527f758f28aabfea1208c120d2799e5e73e358362aa3b0) |
| sell just enough XLM to close | [a0cf2f6f3f…](https://stellar.expert/explorer/testnet/tx/a0cf2f6f3f8ef469e5eba0b66c758f920a47ebc4781d1b6cce861ec805da0e73) |
| platform share claimed: 0.00 | [ff3460e1be…](https://stellar.expert/explorer/testnet/tx/ff3460e1be9ea3ee405cc8b47c59339ab51e114e91b8f968394862a9f51241de) |
| pool balance equals cash, reserve and platform share: 100000.04 | Dibaca dari kontrak |

Lewat tombol website, wallet pengganti, 24 Des 2026:

| Langkah | Bukti |
|---|---|
| Pinjam $80 dengan jaminan 2.000 XLM | [f6c2c97166…](https://stellar.expert/explorer/testnet/tx/f6c2c971661bf432820d6e8bab37525b234c4179df783974ec9d6a0bb1ce8eaf) |
| Tambah 100 XLM | [24112c8599…](https://stellar.expert/explorer/testnet/tx/24112c8599e35adcd2fe7fde326a3be7cde9986658bd80eaf90860a15f50f5ec) |
| Lunasi, XLM kembali | [477055cfc9…](https://stellar.expert/explorer/testnet/tx/477055cfc98a3cf962bb2ebc3139083389518efce417f09c0884dcbd0b4ac761) |

## Saat bursa tutup, harga asli

25 Des 2026, 01:20 WIB, setelah penutupan awal menjelang Natal. Harga penutupan dikirim oleh GitHub Actions saat laptop tertutup.

Pinjaman saham, `node ops/live-flow.mjs closed`:

| Langkah | Bukti |
|---|---|
| TSLA 393.52 from 2026-12-24T18:00:00.000Z, market closed | Dibaca dari kontrak |
| refused: borrowing above the lower closed-market limit | Ditolak saat simulasi, kode 9 |
| borrow 109.14 against 1 share | [854862862e…](https://stellar.expert/explorer/testnet/tx/854862862e41598d789eaf7f4e5c7fd9ade2bca055fc820b25b0a6eb7f93c92a) |
| refused: margin call while the market is closed | Ditolak saat simulasi, kode 8 |
| refused: liquidation while the market is closed | Ditolak saat simulasi, kode 8 |
| repay in full while the market is closed | [3bfd6b2479…](https://stellar.expert/explorer/testnet/tx/3bfd6b24796bfd417c94c8234ebf88b61fbf83b0d62be517402245d4b5066596) |

Pinjaman XLM pada jam yang sama, `node ops/xlm-flow.mjs`:

| Langkah | Bukti |
|---|---|
| XLM at 0.1190967 dollars from Reflector, 2026-12-24T18:20:00.000Z | Dibaca dari kontrak |
| US stock market closed, XLM market open | Dibaca dari kontrak |
| refused: borrowing above the limit | Ditolak saat simulasi, kode 9 |
| borrow 82.33 against 2000 XLM | [ba27e27394…](https://stellar.expert/explorer/testnet/tx/ba27e27394428c6a4da0f4668951f81634ba6265941eba79571c215f09c87a4a) |
| refused: margin call on a healthy loan | Ditolak saat simulasi, kode 15 |
| add 500 XLM | [389a6a149e…](https://stellar.expert/explorer/testnet/tx/389a6a149ebee7016f2f985dc0346646af7774bfc3cfbdcc3c70a46fc348bcee) |
| take 200 XLM out | [909e10b8dd…](https://stellar.expert/explorer/testnet/tx/909e10b8dd285199828b7b4f8a10ad430529a024db07093f632423fd9625f94a) |
| repay 20 | [1d55d83c45…](https://stellar.expert/explorer/testnet/tx/1d55d83c45faa96ad908bf4eb6c5964c140f648f653bd23b89922e8ce0edb17a) |
| repay the rest | [56221db066…](https://stellar.expert/explorer/testnet/tx/56221db066f6f7ce539778981fe9758e4be2e36404d319ee367f6b68ac6457a4) |
| all 2300 XLM back; network fees so far 0.15 XLM | Dibaca dari kontrak |
| borrow 50 against 2000 XLM | [b8e6d2a79f…](https://stellar.expert/explorer/testnet/tx/b8e6d2a79f5d640fcfec106fdb8549d15f63df74f3e378011221de330d60e2be) |
| sell just enough XLM to close | [4bdfdbacad…](https://stellar.expert/explorer/testnet/tx/4bdfdbacade3c9363c644e5ca1ccc35962ed6e49af8184ea2938aa42e21e0a47) |
| platform share claimed: 0.01 | [91d93d33f6…](https://stellar.expert/explorer/testnet/tx/91d93d33f629768a4573e7e8fcfad64d7dd00572cd48ce0b0b2c86e76debe97c) |
| pool balance equals cash, reserve and platform share: 100000.11 | Dibaca dari kontrak |

## Belum diuji

| Uji | Alasan |
|---|---|
| Wallet selain MetaMask | Belum ada yang dicoba dengan tanda tangan sungguhan |
| Berkas `.ics` di aplikasi kalender dan penyimpanan di Google Calendar | Baru isi berkas dan tautannya yang diperiksa |
| Margin call dan likuidasi di pool XLM | Harga asli tidak bisa kita turunkan. Kode kontraknya sama dengan yang lolos di salinan simulasi |
| XLM dengan wallet sungguhan | Belum dicoba |
| Pengingat margin call di browser | Baru unit test |
| Bitget | Tidak terdeteksi di Edge pengguna; dokumentasi dukungan testnet-nya tidak ditemukan |
| Margin call asli yang melewati malam atau akhir pekan | Butuh waktu nyata; logikanya diuji di unit test |
