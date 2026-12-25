# /jastip: katalog Jastip Seoul Aprilivia

Google Sheets → Apps Script (hanya baca) → Worker `aprilivia-jastip` (cache) → website → WhatsApp.

Worker ini terpisah dari `/undangan` (`aprilivia-undangan`) dan `/photobooth`. Route-nya hanya `/jastip` dan `/jastip/*`.
Tidak ada database, admin, login, atau dependency runtime.

## Sumber data

| Sheet | Yang dibaca | Dipakai untuk |
|---|---|---|
| `Jastip_Katalog` | Product ID, Product Name, Category, Brand, Toko, Product URL, Stok / Kuota, Catatan (hanya kode RK), Product Status, Selling Price | produk, harga, ketersediaan |
| `Katalog_Penawaran` | No, ID, Produk, Varian | urutan, nama, varian, produk yang ditawarkan |
| `Siap_Buka_PO` | A4 | "BOLEH…" = pesanan dibuka; selain itu = cek minat |
| Named range | `Deadline_PO`, `Kuota_Unit` | tenggat, kuota |
| `Jastip_Toko` | Toko, Tanggal Belanja | tanggal belanja |
| `Jastip_Order` | Idx, Qty Dipesan (angka saja) | sisa kuota |
| `Jastip_SOP` | bagian E dan baris "Kirim lokal" | FAQ, jadwal kirim |

Status produk: `AKTIF` = tersedia, `CEK STOK` = stok dicek, `HABIS` = habis. `TAHAN` hanya tampil bila ada di
`Katalog_Penawaran`. `DIBLOKIR` dan `NEED INPUT` tidak pernah tampil.

Kolom opsional di ujung `Jastip_Katalog`: `Image URL` (tautan https ke gambar) dan `Deskripsi`. Bila ada, langsung dipakai.

Perubahan di spreadsheet terlihat dalam sekitar 1–2 menit. Bila Sheets tidak bisa dibuka, data terakhir tetap tampil (maksimal 7 hari),
tetapi checkout ditahan sampai harga dan stok bisa dicek lagi.

## Pasang

1. script.google.com → New project → isi `apps-script/Kode.gs` (ganti `SHEET_ID`) dan `appsscript.json` → Deploy → Web app (Execute as: Me, Access: Anyone).
2. Isi `SHEET_API_URL` (alamat `/exec`) dan `WA_NUMBER` (`628…`) di `wrangler.jsonc`.
3. Dari folder ini: `npx wrangler login`, lalu `npx wrangler deploy`.

Batalkan: `npx wrangler delete` di folder ini. `/undangan` dan `/photobooth` tidak terpengaruh.

## Uji

`node --test test/`
