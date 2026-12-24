# Uji transaksi

Semua di Stellar **testnet**. Dua uji di bawah memakai salinan kontrak terpisah dengan **harga simulasi** dan masa margin call 45 detik, supaya semua akhir pinjaman bisa dijalankan. Kodenya sama dengan salinan yang memakai harga saham asli.

## Siklus lengkap: `npm run stress`

Selesai 2026-12-24T10:36:33.011Z. Loan book `CC6F7V5OOQBJO7HDJCSASOAP3JF2EBDLVJA4ITMWESLIAWKHOYFHOZ7K`.

| Langkah | Bukti |
|---|---|
| market opened (simulated session) | [62c8ecb142…](https://stellar.expert/explorer/testnet/tx/62c8ecb1421ea023bd5df1d2f6dbf4804e55e7732d56c60153335094a4c76978) |
| price 100 accepted | [ce4a0e731a…](https://stellar.expert/explorer/testnet/tx/ce4a0e731a8aa09e56c9fab43038e4cab05a6ea5acd58477cd50e40eed4b0e97) |
| loan 1: 1000 against 40 shares | [065fa6328f…](https://stellar.expert/explorer/testnet/tx/065fa6328f1c6b3be11e95760c6952b1a2c5dc0e0242fc794eda6692f48254c5) |
| loan 3: 2900 against 60 shares | [ea7617ec61…](https://stellar.expert/explorer/testnet/tx/ea7617ec6118e903d2ee3b42b25202faf063e03ac53d3a962a0352d37fdb3925) |
| loan 4: 2900 against 60 shares | [9cffbc66a4…](https://stellar.expert/explorer/testnet/tx/9cffbc66a4c1bac697de3714ed4fd6dba5dcf41cc3296e155f9e956c72e66b48) |
| loan 2: 2900 against 60 shares | [b19bdb7b20…](https://stellar.expert/explorer/testnet/tx/b19bdb7b20efbd72e245cde7bcb4e3c4caff4f7c006e456b4ece41f59a69e801) |
| loan 5: 2900 against 60 shares | [bd882a8387…](https://stellar.expert/explorer/testnet/tx/bd882a838732d1fbb870bffa9e547cc029f91467838c02a1fb356271b576a6dc) |
| loan 3 repaid: 2900.02 | [b63858ce62…](https://stellar.expert/explorer/testnet/tx/b63858ce6202de01e1dafabc82959ba7ccf857312fa9ede8c3682f9847781a93) |
| loan 4 closed by selling 29.09 shares | [eeca8d68af…](https://stellar.expert/explorer/testnet/tx/eeca8d68af12dd93973e88deedf8608c73797bffec1dd4e56cee15cb645c6955) |
| price 91 accepted | [7f6028e8a2…](https://stellar.expert/explorer/testnet/tx/7f6028e8a2bc1ef599a6805075abe77ad707d332f994e1eaca9bca40cfe2ce20) |
| price 83 accepted | [63bfd9f445…](https://stellar.expert/explorer/testnet/tx/63bfd9f44578991a941fe8fe5d4a211ad50d89fadebbd1287de41ab47689c95d) |
| price 75 accepted | [1bb5a829c8…](https://stellar.expert/explorer/testnet/tx/1bb5a829c81e23bd7fa83e7921667864a0c2d7e8cc4c3c2beba7cbfb155f914d) |
| price 73 accepted | [96a014d61b…](https://stellar.expert/explorer/testnet/tx/96a014d61ba49d02fae758b847e90eda8c920b43907ac7d9e0d7143d29a6622d) |
| refused: liquidation before a margin call | Ditolak saat simulasi, kode 15 |
| margin_call loan 2 | [5501468d08…](https://stellar.expert/explorer/testnet/tx/5501468d08281ecaa2187de61327c923d1944d522ae524f4e0279615e6a02c18) |
| margin_call loan 5 | [0a6c5bc980…](https://stellar.expert/explorer/testnet/tx/0a6c5bc98076174c17eab56ceccfd3c3aba8e7b1e3d0f438d8d650a41de9b7da) |
| refused: liquidation during the cure period | Ditolak saat simulasi, kode 16 |
| loan 2 cured with 20 more shares | [6aeba080f8…](https://stellar.expert/explorer/testnet/tx/6aeba080f89ddd928944d1a73ee93c3fc36fc41f749b3f2fe8f4274e8b8306f3) |
| liquidate loan 5: 1495.12 for 21.51 shares | [2450b50f4f…](https://stellar.expert/explorer/testnet/tx/2450b50f4f2738e3bcebc436edf44c209460c456802a9d99faf6eb98d833075a) |
| margin_call loan 1 | [b20d02fb97…](https://stellar.expert/explorer/testnet/tx/b20d02fb97be1e067826057ebb6049a51034636b2c13bfd4fd667ad72a94343a) |
| liquidate loan 1: 1016.00 for 14.61 shares | [f6f3ac35b4…](https://stellar.expert/explorer/testnet/tx/f6f3ac35b49d7dc77db37af2b40d42d0cc64aff0d1d60a17a9e2f1199acee7ac) |
| loan 5 healthy again, kept 38.49 of 60 shares | Dibaca dari kontrak |
| overdue loan 1 closed, borrower holds 85.39 of 100 shares | Dibaca dari kontrak |
| keeper sold 36.12 shares for 2628.76 | [7681d33693…](https://stellar.expert/explorer/testnet/tx/7681d33693e66b420615d6831e89074de68fdc92963399c01602ca38c482faf1) |
| price 44 HELD, waiting for confirmation | [6fd5973df9…](https://stellar.expert/explorer/testnet/tx/6fd5973df9ed56dc7e995b699467d79e1d1748ef715175fb707fb6c8d29d04c1) |
| refused: liquidation on an unconfirmed price | Ditolak saat simulasi, kode 7 |
| price 44.2 accepted | [35d2b06347…](https://stellar.expert/explorer/testnet/tx/35d2b06347c3b7f91dfe059aa141067d4381bae0adedc426fbdde23117a1c907) |
| liquidate loan 2: 2384.24 for 56.64 shares | [ffe7cb9498…](https://stellar.expert/explorer/testnet/tx/ffe7cb94984524bc32243bd1c1a1b8c67f8b9464566f2d074b7e78c12b36b342) |
| liquidate loan 5: 1167.35 for 27.73 shares | [8d791fc078…](https://stellar.expert/explorer/testnet/tx/8d791fc0780c75171d20de3ed92c8367d485f46f647dc5e5c3a19766197ad025) |
| bought 2.26 shares for 100 | [0cfb599737…](https://stellar.expert/explorer/testnet/tx/0cfb5997375ad344b3a28e08e021be6213ab8fb16aca07e3379d24b828076dd2) |
| lender withdrew 1000.01 for 1000 pool shares | [4f2210abdb…](https://stellar.expert/explorer/testnet/tx/4f2210abdb18f9ef40d8c21f9f9608c2b611290b04721c8d1a84b2e68df50d31) |
| pool balance equals cash plus reserve | Dibaca dari kontrak |

## Kode transaksi website: `npm run test:web-flow`

Selesai 2026-12-24T10:47:11.428Z. Menjalankan `web/lib/chain.ts`, kode yang sama dengan tombol di website, memakai kunci sekali pakai. Yang tidak tercakup hanya jendela tanda tangan wallet.

| Langkah | Bukti |
|---|---|
| get test shares | [cad7b3ac20…](https://stellar.expert/explorer/testnet/tx/cad7b3ac2083fa69f8fef8f3296245c6f0d008a2f627fda3b7bf13b27166a62c) |
| lender gets test dollars | [4598238ebf…](https://stellar.expert/explorer/testnet/tx/4598238ebfe0218a13fcb3ec84ca6869812a74921bd503dac5f33628cc491d19) |
| get test dollars | [ffebe8561d…](https://stellar.expert/explorer/testnet/tx/ffebe8561dcaad19fef076ee6d7d3a0ed6449b20b731a8e1f085a0e9ab24d32b) |
| deposit 1000 | [bf831db4df…](https://stellar.expert/explorer/testnet/tx/bf831db4df186dce1867b99389149b42a0eda05dfea42fbe95f588c6a596afcc) |
| borrow the maximum, 1104.99 | [138e345531…](https://stellar.expert/explorer/testnet/tx/138e345531ab8cd27d7d1f40097f73c07b2f9239b9f364c1ebe75ec6775fa1d3) |
| add 10 shares | [2fbda051dc…](https://stellar.expert/explorer/testnet/tx/2fbda051dc22523120540473b4c03fe42def689e684138ca6d0f53ebd238c564) |
| take 5 shares out | [bd57888e16…](https://stellar.expert/explorer/testnet/tx/bd57888e16bbb325caa0a37fb3cabc7274aa9e2722d22aefdd338e6135afd4f0) |
| repay 200 | [bfb4d288d0…](https://stellar.expert/explorer/testnet/tx/bfb4d288d0ce4c95fc2e30381eedcf284a4e45215c7aae7dc93bf445a35cbc52) |
| repay the rest | [39dc7f8924…](https://stellar.expert/explorer/testnet/tx/39dc7f892493361155d4dd139688dea01c0c342f7ca8155e5a481a4f22afd1ac) |
| borrow again | [b4c5be5aab…](https://stellar.expert/explorer/testnet/tx/b4c5be5aab2e217b50f7ef0bde4deb0b17069a8ecbcbdc5b2eae125059d84992) |
| sell shares to close | [64d0c37321…](https://stellar.expert/explorer/testnet/tx/64d0c373211701ec836d261e000f0f91d7f041d7be38b936e42cb367fd65a0e2) |
| buy shares for 100 | [85398f3c19…](https://stellar.expert/explorer/testnet/tx/85398f3c199070c99e3b04d6badbe5072a90462ce6f1671087998818cd2952f0) |
| sell 1 share | [facfff71b7…](https://stellar.expert/explorer/testnet/tx/facfff71b7086cee48c7a05364c85219a98ef87421df03a683cc82efe520900e) |
| withdraw everything | [89cbb6cb6c…](https://stellar.expert/explorer/testnet/tx/89cbb6cb6c74364bc809807ac730ec3b7206ae9c23011fa72ec9be243f9ed75e) |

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

## Belum diuji

| Uji | Alasan |
|---|---|
| Wallet selain MetaMask | Belum ada yang dicoba dengan tanda tangan sungguhan |
| Bitget | Tidak terdeteksi di Edge pengguna; dokumentasi dukungan testnet-nya tidak ditemukan |
| Aturan saat bursa tutup dengan harga asli | `ops/live-flow.mjs closed` menunggu bursa tutup 25 Des 01:00 WIB |
| Margin call asli yang melewati malam atau akhir pekan | Butuh waktu nyata; logikanya diuji di unit test |
