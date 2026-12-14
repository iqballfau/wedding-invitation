# Trial: aprilivia.iqbalfauzan.my.id/undangan

Branch `trial/aprilivia` adalah versi uji coba undangan. Branch ini **tidak boleh di-merge ke `main`**.
Produksi (`https://undangan.iqbalfauzan.my.id/`, branch `main`) tidak berubah.

## Perbedaan dari produksi

| Area | Trial |
|---|---|
| URL | `https://aprilivia.iqbalfauzan.my.id/undangan` (root `/` dialihkan 302 ke `/undangan`) |
| Path aset | `<base href="/undangan/">` di `index.html`; semua path tetap relatif (`src/...`, `style.css`) |
| Nama | "Aprilivia Ipara Suryana & Iqbal Fauzan", panggilan "Aprilivia & Iqbal", monogram "A&I" |
| Lokasi | SDN 1 Cijolang, Balubur Limbangan, Garut Regency, West Java 44186 (link pencarian Google Maps) |
| Love Story | Naskah baru "Awal Pertemuan" dan "Menikah" |
| Photobooth | Deskripsi baru |
| Wedding Gift | GoPay, BCA, BNI (ikon generik), alamat kirim tetap; Bank Jago dihapus |
| Bagikan Undangan | Dihapus |
| Tema | Sage & blush; token `--color-*` di `style.css` |

## Palet

| Token | Nilai | Pemakaian |
|---|---|---|
| `--color-bg` | `#F8F8F8` | latar halaman |
| `--color-surface` | `#C8D8B8` | kartu, kotak ucapan |
| `--color-primary` | `#6F8F6B` | judul section (teks besar di atas latar putih) |
| `--color-primary-strong` | `#5A7756` | latar tombol, ikon, kartu gelap |
| `--color-primary-hover` | `#4A6447` | hover/active tombol |
| `--color-primary-deep` | `#3F5B3C` | teks kecil bernuansa sage |
| `--color-accent` | `#F6C8CF` | aksen blush di atas sage (teks besar/ikon/ornamen) |
| `--color-border` | `#C9A27A` | garis dan ornamen (dekoratif) |
| `--color-text` | `#2D362C` | teks utama |
| `--color-text-muted` | `#4E5A4B` | teks sekunder |
| `--color-on-primary` | `#F8F8F8` | teks di atas sage |

`node scripts/check-contrast.mjs` membaca token langsung dari `style.css` dan memeriksa pasangan WCAG AA.

## Build dan deploy (Cloudflare Workers, project terpisah)

Berkas khusus trial: `wrangler.jsonc`, `scripts/build-trial.mjs`.

- Build: `node scripts/build-trial.mjs` membuat `dist/undangan/*` dan `dist/_redirects` (`/ /undangan 302`).
- `html_handling: "drop-trailing-slash"` membuat `/undangan` langsung menyajikan `index.html`
  tanpa redirect, sehingga link tamu `?to=Nama` tetap utuh.
- Worker: `aprilivia-undangan`, custom domain `aprilivia.iqbalfauzan.my.id`.

Deploy dari komputer sendiri:

```bash
git checkout trial/aprilivia
npx wrangler login
npx wrangler deploy
```

Atau lewat dasbor Cloudflare: Workers & Pages → Create → Import a repository → pilih repo ini,
production branch `trial/aprilivia`, deploy command `npx wrangler deploy`.
Jangan mengubah project produksi `wedding-invitation`; di project itu sebaiknya build non-produksi
untuk branch `trial/*` dan `backup/*` dimatikan (Settings → Build → Branch control).

## Uji lokal

```bash
node scripts/build-trial.mjs
node scripts/check-leftovers.mjs
node scripts/check-contrast.mjs
```

Sajikan `dist/` dengan server statis lalu buka `http://localhost:<port>/undangan/`.
