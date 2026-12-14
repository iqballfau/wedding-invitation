# Tema "Classic Intimate Wedding Stationery" (gold)

> **Catatan branch `trial/aprilivia`:** dokumen ini menjelaskan versi produksi (`main`).
> Perbedaan versi trial (sub-path `/undangan`, urutan nama, palet sage & blush, hadiah, dll.)
> dicatat di [`TRIAL_APRILIVIA.md`](./TRIAL_APRILIVIA.md).

Panduan tema undangan Iqbal & Aprilivia: kartu undangan cetak klasik di atas kertas linen,
aksen emas tipis, selaras dengan aplikasi Virtual Photobooth.

Situs ini statis murni (tanpa build): `index.html`, `style.css`, `script.js`, `config.js`, `reveal.js`, folder `src/`.

---

## 1. Token warna

Didefinisikan di `style.css` (`:root`) sebagai saluran RGB, dipakai dengan `rgb(var(--inv-x) / <alpha>)`.

| Token | Hex | Peran |
|---|---|---|
| `--inv-cream` | `#F8F4EE` | permukaan kartu |
| `--inv-linen` | `#EFE9E0` | latar halaman |
| `--inv-alabaster` | `#FBF8F3` | area terang tambahan (input, tombol ghost) |
| `--inv-ink` | `#2A1215` | teks utama |
| `--inv-taupe` | `#6B5B54` | teks sekunder, label |
| `--inv-gold` | `#C69C45` | **dekoratif saja**: hairline, ornamen |
| `--inv-gold-soft` | `#E0BE74` | aksen di atas maroon |
| `--inv-gold-deep` | `#8F6A1F` | ikon, batas input, "&", teks emas di atas terang |
| `--inv-maroon` | `#5C161D` | tombol utama, judul, kartu gelap |
| `--inv-maroon-deep` | `#430E14` | hover/active |

### Aturan kontras (WCAG)

Cek dengan `node scripts/check-contrast.mjs` (keluar non-nol bila gagal).

- `gold` di atas cream/linen hanya ~2,1–2,3:1. **Jangan** dipakai untuk teks, ikon fungsional, batas input, atau fokus.
- `gold-deep` di atas cream = 4,51:1 (lulus teks, tipis). Di atas **linen = 4,10:1**: hanya untuk teks besar
  (>= 24px, atau >= 18,67px tebal) dan batas/ikon. Teks kecil gold-deep hanya di atas cream/alabaster.
- Di atas maroon: pakai `cream` (12:1) atau `gold-soft` (7,4:1).
- Fokus keyboard: outline maroon di latar terang, gold-soft di latar gelap.

### Tipografi

Dimuat lewat satu `<link>` Google Fonts (`display=swap`, subset otomatis):

- **Great Vibes 400**: nama panggilan dan judul besar saja (>= 32px). Kelas `.script-names`, tiap nama satu baris.
- **Cormorant Garamond 500/600/700**: heading, nama lengkap, tanggal, label kapital (`.label`, letter-spacing .22em).
- **Plus Jakarta Sans 400/500/600**: paragraf, tombol, form.
- Fallback bermetrik (`Jakarta Fallback`, `Cormorant Fallback`) menekan pergeseran tata letak saat font dimuat.
- `font-variant-numeric: lining-nums` global (angka Cormorant default naik-turun).

---

## 2. Komponen ornamen

| Komponen | Pemakaian |
|---|---|
| StationeryCard | `<div class="st-card">` (terang), `st-card--dark` (maroon), `st-card--compact`. Garis ganda dari pseudo-elemen; sudut = satu SVG diputar 4 arah via CSS mask (`--st-corner-*`). |
| BotanicalDivider | `<div class="orn-divider" aria-hidden="true"><svg viewBox="0 0 160 24" focusable="false"><use href="#orn-divider"/></svg></div>`; varian `--sm`, `--on-dark`. |
| BotanicalBackdrop | `<div class="backdrop">` setelah `<body>`: latar kertas `--paper-bg` + daun `#orn-sprig` di dua sudut (opacity .07). |
| Sprite SVG | `<svg class="orn-sprite">` di awal `<body>`: `#orn-branch`, `#orn-divider`, `#orn-sprig`. |
| Animasi masuk | `class="reveal"` (+ opsional `style="--reveal-delay:120ms"`). `reveal.js`: sekali per elemen, mulai setelah cover dibuka, pengaman untuk scroll cepat, hormati Reduce Motion. |

Larangan performa: tanpa `feTurbulence` besar, tanpa `background-attachment: fixed`, tanpa blur besar, tanpa animasi latar.

---

## 3. Mengganti teks dan aset acara

Semua teks ada di `index.html` (cari nama section: `#cover`, `#hero`, `#profil`, `#countdown-sec`, `#acara`,
`#love-story`, `#galeri`, `#rsvp`, `#photobooth`, `#gift`, `footer`).

| Yang diganti | Lokasi |
|---|---|
| Tanggal/jam di tampilan | `index.html` (cover, hero, kartu acara) |
| Target countdown | `script.js` → `new Date('2027-01-10T08:00:00+07:00')` |
| Teks bagikan WhatsApp | `script.js` → blok "Bagikan via WhatsApp" |
| Lokasi akad | `index.html` → `.event-place`, `.event-address`, tombol "Buka Google Maps" (`.loc-actions a`); `script.js` → `mapLink` (keduanya harus sama) |
| Rekening/e-wallet | `index.html` → `.gift-card` (`.g-num` tampilan dan `data-copy` yang disalin harus sama) |
| Alamat kirim | `index.html` → `.gift-address .g-text`; `script.js` → `addr` (teks yang disalin) |
| Domain (canonical, `og:url`, `og:image`, `twitter:image`) | `index.html` bagian `<head>`: `https://undangan.iqbalfauzan.my.id/` |
| Foto galeri | `src/galeri/imgN-480.avif` dan `-960.avif` (rasio 3:4) |
| Gambar pratinjau tautan | `src/og-image.jpg` (1200x630, JPEG progresif, <= 250 KB) |
| Favicon | `src/favicon.svg`, `src/favicon-32.png`, `src/apple-touch-icon.png` |
| Musik | `src/backsound.mp3` (`preload="none"`, diputar saat "Buka Undangan") |

Membuat varian galeri dari foto baru (Pillow >= 11.2 mendukung AVIF):

```bash
python3 -c "from PIL import Image,ImageOps;im=ImageOps.exif_transpose(Image.open('foto.jpg')).convert('RGB');[ImageOps.fit(im,(w,round(w*4/3)),Image.LANCZOS).save(f'src/galeri/img2-{w}.avif',quality=55) for w in (480,960)]"
```

Setelah mengganti konten, jalankan:

```bash
node scripts/check-leftovers.mjs
```

```bash
node scripts/check-contrast.mjs
```

---

## 4. Section Virtual Photobooth

Diatur di `config.js`:

```js
window.INVITATION_CONFIG = {
  SHOW_PHOTOBOOTH_LINK: true,   // false = sembunyikan section "Kirim Doa & Foto"
  PHOTOBOOTH_URL: 'https://photobooth.iqbalfauzan.my.id/'
};
```

- Section `#photobooth` di `index.html` ber-atribut `hidden`; `config.js` hanya menampilkannya bila flag `true`
  **dan** URL diawali `https://`. Tanpa JavaScript, section tetap tersembunyi.
- Status saat ini: **aktif**, mengarah ke URL root; pemilik mengonfirmasi event default Photobooth sudah
  diarahkan ke acara ini. Bila nanti ada tautan khusus acara, ganti `PHOTOBOOTH_URL`.

---

## 5. Status dan yang masih bisa disiapkan

- [x] Domain produksi: `https://undangan.iqbalfauzan.my.id/`.
- [x] Link Google Maps lokasi akad diperbarui; kartu acara menampilkan kota (Garut).
- [x] Virtual Photobooth aktif (URL root, event default sudah diarahkan).
- [x] Aset lama tak terpakai dihapus (tetap ada di riwayat git).
- [ ] **Nama tempat dan alamat akad** (opsional): belum dicantumkan karena hanya link Maps yang diberikan.
      Bila ingin ditampilkan, isi `.event-place` / `.event-address`. Peta tersemat dapat ditambahkan kembali
      dengan kode "Sematkan peta" dari Google Maps (link pendek `maps.app.goo.gl` tidak bisa di-iframe).
- [ ] **Gambar OG final** (opsional): `src/og-image.jpg` saat ini kartu bertema.
- [ ] Data orang tua, Instagram, rekening, e-wallet, alamat kirim, musik: dikonfirmasi pemilik masih berlaku.

---

## 6. Catatan deploy

- Tidak ada build. Unggah seluruh isi repo (kecuali `scripts/`, `docs/` bila tidak ingin dipublikasikan) ke hosting statis.
- Wajib HTTPS: Clipboard API butuh secure context (ada fallback `execCommand` untuk iOS/in-app browser).
- Endpoint ucapan (Google Apps Script) ada di `script.js` dan tidak diubah oleh tema ini.
- Setelah mengganti `og-image.jpg`, WhatsApp/Facebook menyimpan cache: uji dengan menambahkan `?v=2` pada tautan.

---

## 7. Checklist uji di HP asli

Uji di **iPhone Safari**, **Android Chrome**, dan **browser in-app WhatsApp** (kirim tautan ke chat, buka dari sana).

- [ ] Cover di layar kecil (360x640 atau lebih kecil): kartu utuh, tombol "Buka Undangan" terlihat tanpa scroll.
- [ ] Font tampil (script untuk nama, serif untuk judul) tanpa lompatan tata letak yang mengganggu.
- [ ] Nama tamu: `?to=Nama%20Tamu`, `?guest=...`, `?kepada=...`; nama panjang membungkus rapi; tanpa parameter tampil "Tamu Undangan".
- [ ] Musik tidak berbunyi sebelum mengetuk "Buka Undangan"; setelah itu berbunyi; tombol musik jeda/putar; berhenti saat aplikasi ditinggalkan.
- [ ] Animasi masuk halus saat scroll; dengan **Reduce Motion** aktif hanya fade singkat tanpa gerak; tidak ada konten yang tertinggal tak terlihat saat scroll cepat.
- [ ] Countdown berjalan dan menuju 10 Januari 2027 08.00 WIB.
- [ ] "Salin No. Rekening", "Salin No. GoPay", "Salin Alamat", "Salin Link Maps": toast muncul dan isi clipboard benar (tempel di catatan).
- [ ] Form ucapan: nama kosong ditolak; kirim berhasil dan ucapan muncul di daftar (uji dengan pesan yang boleh tampil publik).
- [ ] "Buka Google Maps" membuka lokasi akad yang benar (di HP langsung ke aplikasi Maps).
- [ ] "Buka Virtual Photobooth" membuka tautan yang benar (bila diaktifkan).
- [ ] "Bagikan Undangan" membuka WhatsApp dengan teks "Iqbal & Aprilivia, Minggu 10 Januari 2027".
- [ ] Pratinjau tautan di chat WhatsApp: judul "Undangan Pernikahan Iqbal & Aprilivia — 10 Januari 2027" dan gambar kartu (tambahkan `?v=2` bila pratinjau lama masih tersimpan).
- [ ] Kecepatan muat di data seluler (4G): halaman awal tampil cepat; galeri dimuat saat di-scroll.
- [ ] Mode gelap OS aktif: warna tetap krem/maroon (tidak terbalik).
