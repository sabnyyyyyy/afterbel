# Uji transaksi

Semua di Stellar **testnet**. Dua uji di bawah memakai salinan kontrak terpisah dengan **harga simulasi** dan masa margin call 45 detik, supaya semua akhir pinjaman bisa dijalankan. Kodenya sama dengan salinan yang memakai harga saham asli.

## Siklus lengkap: `npm run stress`

Selesai 2026-12-24T18:39:17.786Z, dengan pembagian biaya 80/10/10. Loan book `CADRCEAGPSLLJZPAOB6RSR7WHRCEVQO2ZWGMWXUT3FQZL2WPYDYUDMQQ`.

| Langkah | Bukti |
|---|---|
| market opened (simulated session) | [b6a4ba8dad…](https://stellar.expert/explorer/testnet/tx/b6a4ba8dad2683b871750b12b28b0c4d402fae12ed46f1a7b0ab8c85d64b16c6) |
| price 100 accepted | [894fbe223c…](https://stellar.expert/explorer/testnet/tx/894fbe223c355ba39610c6601b13b1203808cc28e0b40bf576a347e942345f1a) |
| loan 3: 2900 against 60 shares | [9d94043325…](https://stellar.expert/explorer/testnet/tx/9d940433255b2bbe26a31a4f03eed268f7190db912e3abe1985b6ea77ccd04b5) |
| loan 4: 2900 against 60 shares | [df669bd1e9…](https://stellar.expert/explorer/testnet/tx/df669bd1e9fdf443d9099d0e245e0ca2e35821c2ef33245b03bcb3cda788dd34) |
| loan 1: 1000 against 40 shares | [6814866fa3…](https://stellar.expert/explorer/testnet/tx/6814866fa3985b52ae988c2f1b14eca47f5496a33b0798185b71f33b69de84d1) |
| loan 2: 2900 against 60 shares | [94dd0bb54b…](https://stellar.expert/explorer/testnet/tx/94dd0bb54b9a76aadad622d257947b632d8a57def34bdb924d3e26347fef1f52) |
| loan 5: 2900 against 60 shares | [7abca1fb12…](https://stellar.expert/explorer/testnet/tx/7abca1fb1205edaa2dda6572f18fa35499cc4b8285a3d202ad7afcbc20e9f504) |
| loan 5 repaid: 2900.02 | [a10bf38b25…](https://stellar.expert/explorer/testnet/tx/a10bf38b25a738c8881338b8a260ffbda44c870af46f8da14819bfb7528d8bd0) |
| loan 4 closed by selling 29.09 shares | [11197d1f49…](https://stellar.expert/explorer/testnet/tx/11197d1f495a67654a37dcf753a01203abd6982318d6849bcee3c60b31892ee1) |
| price 91 accepted | [62d1907930…](https://stellar.expert/explorer/testnet/tx/62d1907930e7f5b9e28d779be6cfad212e08694d62f65a34cd92370510b33ec2) |
| price 83 accepted | [db05b472df…](https://stellar.expert/explorer/testnet/tx/db05b472df87e74749ee3b927fa21310b40c3c3fa77cac05d69cc9c53d4596de) |
| price 75 accepted | [5c02725cd8…](https://stellar.expert/explorer/testnet/tx/5c02725cd89e9c8464352825d95a3349ef795ea18f53d341adf3216b697e463a) |
| price 73 accepted | [2995f8018c…](https://stellar.expert/explorer/testnet/tx/2995f8018c697a8748c87dee93473d0b2f61d5e594216ba605532787d6b0b85b) |
| refused: liquidation before a margin call | Ditolak saat simulasi, kode 15 |
| margin_call loan 2 | [eb64f02932…](https://stellar.expert/explorer/testnet/tx/eb64f0293216ab2a3fc6e88c4b71a2347d1a96fee104c3914f1b58e7d2b5407f) |
| margin_call loan 3 | [d25809c02f…](https://stellar.expert/explorer/testnet/tx/d25809c02f6c4efafb4f16dec9f6084cb3c0ebc796527aabb7b2e31974190540) |
| refused: liquidation during the cure period | Ditolak saat simulasi, kode 16 |
| loan 2 cured with 20 more shares | [ca66793c43…](https://stellar.expert/explorer/testnet/tx/ca66793c435e9abaa3106793039338b90abdf3f5b3b1bd52f2440d43ec46eb23) |
| liquidate loan 3: 1495.14 for 21.51 shares | [eb40949e55…](https://stellar.expert/explorer/testnet/tx/eb40949e55bed1b8969aebcd5e7b37b9bee18b4989035e845693a6f298a8ca6b) |
| margin_call loan 1 | [669fb7b321…](https://stellar.expert/explorer/testnet/tx/669fb7b32114a509c2d97ff7e043e34884a600855ff55cfd3fb52534ffba43e2) |
| liquidate loan 1: 1017.00 for 14.63 shares | [5d3029a7da…](https://stellar.expert/explorer/testnet/tx/5d3029a7da88fb5ec640e07d4eab396e49221a61efde1586ede1925d5578fba1) |
| loan 3 healthy again, kept 38.49 of 60 shares | Dibaca dari kontrak |
| overdue loan 1 closed, borrower holds 85.37 of 100 shares | Dibaca dari kontrak |
| keeper sold 36.13 shares for 2629.83 | [fff0e44b86…](https://stellar.expert/explorer/testnet/tx/fff0e44b86ed5de04101049d191becc730cc893e9bda79ef8ed5c716022641cf) |
| price 44 HELD, waiting for confirmation | [378611059a…](https://stellar.expert/explorer/testnet/tx/378611059afd70e8f899c88fef64304aca3cc1928ffd04b8319ae2289c985081) |
| refused: liquidation on an unconfirmed price | Ditolak saat simulasi, kode 7 |
| price 44.2 accepted | [acb581588f…](https://stellar.expert/explorer/testnet/tx/acb581588fa17473246bad65460c1ea8bdce689c4871dfe17bc35b4472d5862b) |
| liquidate loan 2: 2384.24 for 56.64 shares | [c902b9f8f8…](https://stellar.expert/explorer/testnet/tx/c902b9f8f8e4ceb4d4ec499265f2802518a461d5e8bf170474c504a0f0cd6cba) |
| liquidate loan 3: 1167.33 for 27.73 shares | [c397e7b797…](https://stellar.expert/explorer/testnet/tx/c397e7b79757ddea1af6b4d1f32a72a6d91032f60826d41d6a3bac1180dfee71) |
| bought 2.26 shares for 100 | [31568f6e25…](https://stellar.expert/explorer/testnet/tx/31568f6e250518e46593ff728e45722af74a545be81c1f63a938e01db7d66b4e) |
| lender withdrew 1000.01 for 1000 pool shares | [55833553f1…](https://stellar.expert/explorer/testnet/tx/55833553f12842489c44ed2b02afe8c1f3d2ec30d4b7ba2c610b3606b62841bd) |
| platform share claimed: 1.70 | [77353713aa…](https://stellar.expert/explorer/testnet/tx/77353713aab7a7b66e1aef96d8edbe3d8d75d5e484778af5e8472c1639a4a22f) |
| pool balance equals cash, reserve and platform share | Dibaca dari kontrak |

Hasil sebelum bagian platform ditambahkan ada di `docs/evidence/stress-run-before-platform-fee.json`.

## Kode transaksi website: `npm run test:web-flow`

Selesai 2026-12-24T18:40:41.737Z. Menjalankan `web/lib/chain.ts`, kode yang sama dengan tombol di website, memakai kunci sekali pakai. Yang tidak tercakup hanya jendela tanda tangan wallet.

| Langkah | Bukti |
|---|---|
| get test shares | [42f1264d3d…](https://stellar.expert/explorer/testnet/tx/42f1264d3d1833457126eadec4cf00ceac8f0a1570331fe66c76ae9637b8e12b) |
| lender gets test dollars | [8b4a6f472d…](https://stellar.expert/explorer/testnet/tx/8b4a6f472d657eb608f12fc7b11bb9b9717b2fbd220e73cd88bd82e3d401b8b3) |
| get test dollars | [e812037ed8…](https://stellar.expert/explorer/testnet/tx/e812037ed88969b45fe0d0828efe1b7ca0952fb2a2ba2f26e02a233e40808cd7) |
| deposit 1000 | [9ff939dbc9…](https://stellar.expert/explorer/testnet/tx/9ff939dbc9c35d8ba7eca8310b6228d878c8934da19b67902539dc4b4b1a0c70) |
| borrow the maximum, 1104.99 | [7964c34297…](https://stellar.expert/explorer/testnet/tx/7964c34297591eca5d02c3c1b1884a8f3c497981dc180b2449f26ebae2c321d7) |
| add 10 shares | [24bb63db78…](https://stellar.expert/explorer/testnet/tx/24bb63db7833b3a5acdc34eb0cb6389e1c83737cb8aad8a244b49852ffead873) |
| take 5 shares out | [0cc1b7f2cd…](https://stellar.expert/explorer/testnet/tx/0cc1b7f2cd15ed8f1330484c269310278b5bddafc19981bbba69c50a71544d53) |
| repay 200 | [c601ca1831…](https://stellar.expert/explorer/testnet/tx/c601ca18312f0972768035ef57ed55d76a93cb041d555147996acd7d5517b986) |
| repay the rest | [6740c3ab5d…](https://stellar.expert/explorer/testnet/tx/6740c3ab5d5905afdd4efc633979a4747129948fb1e021a79b62bab09c6d10ec) |
| borrow again | [28999dbdaa…](https://stellar.expert/explorer/testnet/tx/28999dbdaa061a8f93477f7aa28f08da087753cb4713eac21a4903ac256a1047) |
| sell shares to close | [c628713a54…](https://stellar.expert/explorer/testnet/tx/c628713a543509a7cc0b2057428b60ce9e33230f1c92b3713b1b70e3cf991e2a) |
| buy shares for 100 | [d09211979d…](https://stellar.expert/explorer/testnet/tx/d09211979d30bdfe153466cc4d567368756dba1d7fc76bc7037a102009984431) |
| sell 1 share | [be9af4d946…](https://stellar.expert/explorer/testnet/tx/be9af4d9469369e6cb3890a15b496db65dbe50ed75440869bb2544565daa9300) |
| withdraw everything | [bbf8eb1800…](https://stellar.expert/explorer/testnet/tx/bbf8eb1800487cff58b0e41b8f32f318bf079321d0791a6d185a21958a12bfd4) |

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

25 Des 2026, akun yang sama, di pool XLM terbaru saat bursa tutup:

| Langkah | Bukti |
|---|---|
| Pinjam $41.16 dengan jaminan 1.000 XLM, 7 hari | [a66317b7c4…](https://stellar.expert/explorer/testnet/tx/a66317b7c4375ccf07a0865e09be7f8a49d3b8541758283232df896a2244f1ba) |
| Lunasi $41.1747 (fee minimum satu hari $0.0147), 1.000 XLM kembali utuh | [1631d0396e…](https://stellar.expert/explorer/testnet/tx/1631d0396ef560c15ee1eb3e23e30d1d4b3087b5602e32b0a2a2d963876cfe34) |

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

25 Des 2026, di kontrak hasil [pemeriksaan keamanan](security-review.md). Harga penutupan dikirim oleh GitHub Actions saat laptop tertutup. Uji yang sama juga lolos jam 01:20 WIB di kontrak yang diganti.

Pinjaman saham, `node ops/live-flow.mjs closed`:

| Langkah | Bukti |
|---|---|
| TSLA 393.52 from 2026-12-24T18:00:00.000Z, market closed | Dibaca dari kontrak |
| refused: borrowing above the lower closed-market limit | Ditolak saat simulasi, kode 9 |
| borrow 109.14 against 1 share | [2d222409b9…](https://stellar.expert/explorer/testnet/tx/2d222409b9eadf073fae1a737cb1ca00d59cffaa42b4374e8390f378878cdfb5) |
| refused: margin call while the market is closed | Ditolak saat simulasi, kode 8 |
| refused: liquidation while the market is closed | Ditolak saat simulasi, kode 8 |
| repay in full while the market is closed | [2c35aea36f…](https://stellar.expert/explorer/testnet/tx/2c35aea36f14afe2accec64e0cc0205f5944a38ad488957644c03f860561b0eb) |

Pinjaman XLM pada jam yang sama, `node ops/xlm-flow.mjs`:

| Langkah | Bukti |
|---|---|
| XLM at 0.118891 dollars from Reflector, 2026-12-24T18:30:00.000Z | Dibaca dari kontrak |
| US stock market closed, XLM market open | Dibaca dari kontrak |
| refused: borrowing above the limit | Ditolak saat simulasi, kode 9 |
| borrow 82.19 against 2000 XLM | [12103e2fad…](https://stellar.expert/explorer/testnet/tx/12103e2fad1bd96d020b4927ae04260f6429dbf8b238cd37215452524c0faaf5) |
| refused: margin call on a healthy loan | Ditolak saat simulasi, kode 15 |
| add 500 XLM | [913db528ac…](https://stellar.expert/explorer/testnet/tx/913db528ac880bb65545df05f70f84439c2c89bc14864c0db65e37f488d32019) |
| take 200 XLM out | [d6e4ccd5f3…](https://stellar.expert/explorer/testnet/tx/d6e4ccd5f31437b9187c891d138618df8ec313de1ea50a53209b9346888ecdad) |
| repay 20 | [d65684acbe…](https://stellar.expert/explorer/testnet/tx/d65684acbec1b81d959a15e61d1a49b30c25b377eb9bad21b92a14fcdcb851cc) |
| repay the rest | [f91c31cbad…](https://stellar.expert/explorer/testnet/tx/f91c31cbad27c6cdbcaaafb5fb44554fe4e0458e40c2c572a6d8b532e92db200) |
| all 2300 XLM back; network fees so far 0.17 XLM | Dibaca dari kontrak |
| borrow 50 against 2000 XLM | [b95f510201…](https://stellar.expert/explorer/testnet/tx/b95f5102018755c4327e5bd7c2ba96c5753bda23832ffd05babf02983a385bd6) |
| sell just enough XLM to close | [2323eac89a…](https://stellar.expert/explorer/testnet/tx/2323eac89ae6173b912474f41d34a36736c4e5692f9d8727ec4a077a77daa7f4) |
| platform share claimed: 0.00 | [f5be932606…](https://stellar.expert/explorer/testnet/tx/f5be932606471cde8185991f19ac8c4336efa74355a3e7b76171e2e731903273) |
| pool balance equals cash, reserve and platform share: 100000.04 | Dibaca dari kontrak |

## Salinan bersih dari GitHub

25 Des 2026, commit `a0cbf11`, folder baru hasil `git clone`: `npm ci` berhasil, pemeriksaan tipe tanpa error, 13 tes website dan ops lolos, dan `npm run build -w web` berhasil. Tes dan build kontrak Rust tidak diulang di salinan ini. Website di salinan ini juga tidak dibuka di browser.

## Kontrak terbaru, bursa buka, harga dari GitHub Actions

29 Des 2026, 02:29 WIB, `node ops/live-flow.mjs open`, loan book `CCQNE7WWPJOELFD4IO2YUOGH5AQKUCGAWU77F7MVLD4RVKYKACMBPAHD`. Harganya dikirim oleh [run ini](https://github.com/sabnyyyyyy/afterbel/actions/runs/52348598102), yang menyala sendiri tanpa laptop. Semua langkah lolos, dan kesepuluh hash dicek ulang ke Horizon. Run harga itu baru mulai 00:33 WIB, tiga jam setelah bursa buka.

| Langkah | Bukti |
|---|---|
| TSLA 384.19 from 2026-12-28T19:24:59.000Z, market open | Dibaca dari kontrak |
| get test TSLA | [ec14c835ed…](https://stellar.expert/explorer/testnet/tx/ec14c835ed8fc0ad3b3981d962c022a9fc3a8e8645b8a45cf63cfe6f8df57bab) |
| get test dollars | [ba83194934…](https://stellar.expert/explorer/testnet/tx/ba83194934149beeada7109e857511eec603ec79400cc02e1f1e6783017afe41) |
| refused: borrowing above the open-market limit | Ditolak saat simulasi, kode 9 |
| borrow 306.24 against 2 shares | [3178baa6f8…](https://stellar.expert/explorer/testnet/tx/3178baa6f8a070994bffa7ced343de65e1a7347915f19e417a53791e5ff5bf30) |
| add 1 share | [8a3d159046…](https://stellar.expert/explorer/testnet/tx/8a3d15904609b9942f8d6fc06c630f4053604054353214b783614485cb0a12a5) |
| repay 100 | [d6909d360a…](https://stellar.expert/explorer/testnet/tx/d6909d360a18b34f3a514d5f4dc3de18a3a9130773af2b8fc9935cf70417322b) |
| repay the rest | [f1d788d99b…](https://stellar.expert/explorer/testnet/tx/f1d788d99bf99521b4099852125650784892f440b0c52771fd094c4ab224f4bc) |
| send the platform share of 0.01 to GAFW…E6JT | [4c7228ee69…](https://stellar.expert/explorer/testnet/tx/4c7228ee691d60bf226c5da6412ae80c0f4ad8493ad19b94c32159b5475702ca) |
| buy TSLA for 100 | [edc1f26ef4…](https://stellar.expert/explorer/testnet/tx/edc1f26ef4f01633c3bf06f41a05c9d1176d7e0de75558a44526355170d0ef62) |
| sell 0.2 TSLA | [dde0702836…](https://stellar.expert/explorer/testnet/tx/dde07028363715e3f356dd9bbf2810b8a1c9de29261e92bd0abc5952bbd08f40) |
| borrow 250 against 2 shares, left open over the closure | [7807d72dfe…](https://stellar.expert/explorer/testnet/tx/7807d72dfec93f5f5ec01d520d7bf4095a493abf1e6fb1a35e2ce07f1aad0f50) |

## Dua pinjaman kembar dan bel penutupan, harga simulasi

29 Des 2026, 04:26–04:31 WIB, `node ops/twins.mjs`, salinan simulasi `CADRCEAGPSLLJZPAOB6RSR7WHRCEVQO2ZWGMWXUT3FQZL2WPYDYUDMQQ`. Hasilnya ada di `deployments/twins.json` dan ditampilkan di `/app/try`.

| Langkah | Bukti |
|---|---|
| Sesi bursa simulasi dibuka, 4,5 menit | [b79d5b147d…](https://stellar.expert/explorer/testnet/tx/b79d5b147da4af2e0258e055d1c919e5e2c43280dcfafdc7a6735d02ba6cd7c5) |
| Pinjaman 12: 2.980 dengan 60 saham | [5b6a8f217a…](https://stellar.expert/explorer/testnet/tx/5b6a8f217a03539d01280253d0fd0a8e35550b64dd8185a888a271f03236d4b2) |
| Pinjaman 13: sama persis | [7c21679cb2…](https://stellar.expert/explorer/testnet/tx/7c21679cb222af50e95ad30ae42ea2879036d94d48373f67dcae22f277194e84) |
| Harga turun dari 100 ke 58; LTV keduanya 85,6%, batas keras 80% | [61cf4ba364…](https://stellar.expert/explorer/testnet/tx/61cf4ba36458f886adeb131f12cc1ab7ef9fc44d2b89acf309f400b34a34089f) |
| Pinjaman 12 dilikuidasi: 2.610,70 untuk 47,26 saham | [cf844d1600…](https://stellar.expert/explorer/testnet/tx/cf844d16002a5b17ead6c3336726fe556629fb15f4297c3efb81b6e1747c3368) |
| Pinjaman 13 juga bisa dilikuidasi pada saat itu | Simulasi berhasil |
| Bursa tutup; likuidasi pinjaman 13 ditolak | Simulasi ditolak, kode 8 |

Pinjaman 13 sengaja dibiarkan terbuka. Menjalankan `npm run stress` membuka bursa simulasi lagi, dan keeper-nya bisa melikuidasi pinjaman itu. Setelah itu jalankan lagi `ops/twins.mjs`.

## Coba tanpa wallet

29 Des 2026, bursa tutup, kontrak terbaru, lewat tombol di browser. Semua hash sukses di Horizon.

| Langkah | Desktop | Mobile (375 px) |
|---|---|---|
| Akun dibuat friendbot | [9b93dd08b5…](https://stellar.expert/explorer/testnet/tx/9b93dd08b511b6846834381b3e0141db368ef5bbd4e725a2722433881611865a) | [c5d46877c9…](https://stellar.expert/explorer/testnet/tx/c5d46877c980afa6da1463e55b99d57b803b6c20eeace9d86bbf32c19b430ec1) |
| Pinjam 170 dengan 2 TSLA | [9d7d0b7e69…](https://stellar.expert/explorer/testnet/tx/9d7d0b7e69d39f04c3b9476683e605c0527f8aa317b6811d3a84ed7d2344ec6b) | [d48e916ba7…](https://stellar.expert/explorer/testnet/tx/d48e916ba7d513057827087a33022d5bb7ce9f67c3145d676028bb547c331876) |
| Minta kontrak melikuidasi | Ditolak, kode 8 | Ditolak, kode 8 (dicoba di pinjaman 13) |
| Lunasi | [cbc82f0323…](https://stellar.expert/explorer/testnet/tx/cbc82f0323472a33366cd2e1c29b8fdb795071b27ec1207c74e54e57dfe4ab02) | [38b1380eb6…](https://stellar.expert/explorer/testnet/tx/38b1380eb62ab04052f87f354b57066b83e62342082f005298d3e381ec1883d9) |

Akun yang sama lalu [meminjam 25 dengan 1.000 XLM](https://stellar.expert/explorer/testnet/tx/b0d05d5d787ce122f7e6a56bba8a1f4187cc22aad389eeefe37337f6e94a7376) lewat halaman Borrow; likuidasinya ditolak dengan kode 15 (sehat). Friendbot yang gagal (jawaban 429 buatan) menampilkan pesan dan tidak membuat akun. localStorage, sessionStorage, dan cookie kosong. Jalur wallet biasa dicek ulang dengan wallet pengganti: sambung, [ambil saham uji](https://stellar.expert/explorer/testnet/tx/b97c591637cf7f1d23dc3d60c942ca8152501830be6b65f527d0fda91e758fd8), putuskan. Dua bug lama ditemukan dan diperbaiki: halaman baru kadang terbuka di tengah saat pindah tab atau setelah meminjam.

## Belum diuji

| Uji | Alasan |
|---|---|
| Pinjaman saham di kontrak terbaru dengan MetaMask | Lolos di kontrak sebelumnya. Di kontrak terbaru baru lewat skrip |
| Harga otomatis dari GitHub selama satu hari bursa penuh | 28 Des baru mulai tiga jam setelah bursa buka |
| Jawaban kontrak saat bursa asli buka, dari tombol di website | Dicek saat bursa tutup saja. Lewat skrip, kode 15 dan 16 sudah pernah keluar di salinan simulasi |
| Wallet selain MetaMask | Belum ada yang dicoba dengan tanda tangan sungguhan |
| Berkas `.ics` di aplikasi kalender dan penyimpanan di Google Calendar | Baru isi berkas dan tautannya yang diperiksa |
| Margin call dan likuidasi di pool XLM | Harga asli tidak bisa kita turunkan. Kode kontraknya sama dengan yang lolos di salinan simulasi |
| Pengingat margin call di browser | Baru unit test |
| Bitget | Tidak terdeteksi di Edge pengguna; dokumentasi dukungan testnet-nya tidak ditemukan |
| Margin call asli yang melewati malam atau akhir pekan | Butuh waktu nyata; logikanya diuji di unit test |
