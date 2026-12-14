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
| Tema | Classic Intimate Wedding Stationery (ivory, taupe/mocha, sage, blush); token di `style.css` |

## Palet (Classic Intimate Wedding Stationery)

Proporsi visual 45 / 30 / 20 / 5. Nilai hanya didefinisikan di `:root` pada `style.css`;
komponen memakai alias semantik.

| Token | Nilai | Pemakaian |
|---|---|---|
| `--color-ivory` | `#F6F3ED` | latar halaman, kartu, input |
| `--color-beige` | `#E7E1D6` | section Profil, Countdown, Akad, Ucapan, Photobooth, Gift |
| `--color-taupe` | `#BFAF9D` | border 1px, divider, label tracked caps (dekoratif), tombol disabled |
| `--color-mocha` | `#8B735B` | nama mempelai, judul section di latar ivory, "&" (teks besar saja) |
| `--color-brown` | `#6B4F3B` | semua teks isi, angka, quote, bayangan hangat |
| `--color-sage` | `#A8B59A` | ornamen daun, sudut kartu, focus ring |
| `--color-eucalyptus` | `#6E856F` | ikon, garis tombol sekunder, outline fokus, tombol musik |
| `--color-olive` | `#556B4D` | tombol primer (teks putih), tanggal/link/teks tombol sekunder |
| `--color-dusty` | `#D8A8A4` | berry/titik, divider hero & penutup, tint quote box |
| `--color-blush` | `#F2C7C4` | `::selection`, hover tombol sekunder |

Alias semantik: `--bg-page`, `--bg-section-alt`, `--bg-card`, `--text-primary`, `--text-secondary`,
`--text-muted`, `--text-sage`, `--border-soft`, `--accent-primary`, `--accent-secondary`,
`--accent-romantic`, `--btn-primary`, `--btn-secondary`, `--btn-disabled`, `--focus-ring`, `--focus-outline`.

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
