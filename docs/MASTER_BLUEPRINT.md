# Master Blueprint: Undangan Pernikahan Iqbal & Aprilivia

> **Catatan branch `trial/aprilivia`:** dokumen ini menjelaskan versi produksi (`main`).
> Perbedaan versi trial (sub-path `/undangan`, urutan nama, palet sage & blush, hadiah, dll.)
> dicatat di [`TRIAL_APRILIVIA.md`](./TRIAL_APRILIVIA.md).

Dokumen induk yang menjelaskan **cara sistem bekerja**, **komponen**, **design system**, **operasional**, dan **rencana Pull Request (PR) berikutnya**.
Dokumen pendamping: [`THEME_STATIONERY_GOLD.md`](./THEME_STATIONERY_GOLD.md) (panduan tema dan checklist uji HP).

| Info | Nilai |
|---|---|
| Versi dokumen | 1.0 (13 Desember 2026) |
| Status kode | PR [#1](https://github.com/iqballfau/wedding-invitation/pull/1) (tema stationery) sudah di-merge ke `main` (`fcb039c`) |
| Hosting | Cloudflare Workers (static assets), deploy otomatis dari GitHub |
| Domain | `https://undangan.iqbalfauzan.my.id/` |
| Hari-H | Minggu, 10 Januari 2027, Akad Nikah 08.00 - 10.00 WIB, Garut (± 4 minggu dari tanggal dokumen) |

---

## Daftar isi

1. [Ringkasan](#1-ringkasan)
2. [Sumber kebenaran data dan aturan konten](#2-sumber-kebenaran-data-dan-aturan-konten)
3. [Arsitektur sistem](#3-arsitektur-sistem)
4. [Alur pengguna](#4-alur-pengguna)
5. [Modul JavaScript](#5-modul-javascript)
6. [Backend ucapan (Google Apps Script)](#6-backend-ucapan-google-apps-script)
7. [Design system](#7-design-system)
8. [Peta section halaman](#8-peta-section-halaman)
9. [Aset dan anggaran performa](#9-aset-dan-anggaran-performa)
10. [Aksesibilitas](#10-aksesibilitas)
11. [SEO, metadata, dan pratinjau tautan](#11-seo-metadata-dan-pratinjau-tautan)
12. [Keamanan dan privasi](#12-keamanan-dan-privasi)
13. [Kualitas dan pengujian](#13-kualitas-dan-pengujian)
14. [Operasional](#14-operasional)
15. [Masalah diketahui dan utang teknis](#15-masalah-diketahui-dan-utang-teknis)
16. [Roadmap Pull Request](#16-roadmap-pull-request)
17. [Linimasa menuju hari-H](#17-linimasa-menuju-hari-h)
18. [Aturan kerja untuk setiap PR](#18-aturan-kerja-untuk-setiap-pr)

---

## 1. Ringkasan

Website undangan pernikahan **statis** (HTML + CSS + JavaScript murni, tanpa framework, tanpa build) yang dibuka tamu terutama dari **HP lewat tautan WhatsApp**, termasuk browser in-app WhatsApp/Instagram.

Konsep acara **Intimate Wedding**: akad hanya dihadiri keluarga inti; teman, sahabat, dan rekan diajak mendoakan dan mengirim dukungan dari jauh lewat:

- ucapan & doa (tersimpan di Google Sheets melalui Google Apps Script),
- Virtual Photobooth (aplikasi terpisah di `photobooth.iqbalfauzan.my.id`),
- wedding gift (salin nomor rekening/e-wallet/alamat kirim).

Tampilan memakai tema **"Classic Intimate Wedding Stationery"**: kartu undangan cetak klasik di atas kertas linen bertekstur halus, aksen emas tipis, selaras dengan aplikasi Virtual Photobooth.

---

## 2. Sumber kebenaran data dan aturan konten

| Data | Nilai | Lokasi di kode |
|---|---|---|
| Mempelai | Iqbal Fauzan & Aprilivia Ipara Suryana | `index.html` (cover, profil, penutup, title/OG) |
| Nama panggilan | Iqbal & Aprilivia | `.script-names` di cover, hero, penutup |
| Hari/tanggal | Minggu, 10 Januari 2027 | `index.html`; `script.js` target countdown |
| Waktu | Akad Nikah 08.00 - 10.00 WIB | kartu acara |
| Kota | Garut | cover, kartu acara, OG image |
| Lokasi (peta) | link Google Maps pendek | tombol "Buka Google Maps" (`index.html`) dan `mapLink` (`script.js`) |
| Orang tua, Instagram, love story, kutipan | dari pemilik (dikonfirmasi tetap tampil) | `#profil`, `#love-story`, `#hero` |
| Rekening, e-wallet, alamat kirim | dari pemilik (dikonfirmasi berlaku) | `#gift` dan `script.js` (`addr`) |

**Aturan konten (wajib untuk semua PR):**

- Jangan mengarang atau menebak: nama orang tua, alamat/nama tempat, koordinat, nomor rekening, nama bank, tautan musik, kutipan ayat/doa, cerita pasangan, atau jadwal lain.
- Nomor rekening, nomor HP, alamat, dan URL endpoint **tidak boleh** dicetak di laporan, issue, PR, atau log.
- Bila data tidak ada atau meragukan: tandai dan tanyakan ke pemilik, jangan diisi sendiri.
- Bahasa antarmuka: Indonesia. Tanpa emoji keyboard di UI.

---

## 3. Arsitektur sistem

### 3.1 Gambaran besar

```mermaid
flowchart LR
  WA["Tautan WhatsApp<br/>undangan.iqbalfauzan.my.id/?to=Nama"] --> CF["Cloudflare Workers<br/>static assets"]
  CF --> BR["Browser tamu<br/>(HP / in-app browser)"]
  BR -- "CSS font" --> GF["Google Fonts<br/>fonts.googleapis.com / gstatic"]
  BR -- "GET daftar ucapan (polling 10 dtk)<br/>POST ucapan baru" --> GAS["Google Apps Script<br/>Web App"]
  GAS <--> GS[("Google Sheets")]
  BR -- "tombol Buka Google Maps" --> GM["Google Maps"]
  BR -- "Bagikan Undangan" --> WAME["wa.me"]
  BR -- "Buka Virtual Photobooth" --> PB["photobooth.iqbalfauzan.my.id"]
  GH["GitHub repo<br/>branch main"] -- "push / merge" --> CFB["Cloudflare Workers Builds"] --> CF
```

Tidak ada server aplikasi milik sendiri. Satu-satunya penyimpanan data adalah Google Sheets di belakang Apps Script (di luar repo).

### 3.2 Struktur repo

```text
wedding-invitation/
├── index.html                 # seluruh markup: head/meta, sprite SVG, cover, 9 section, footer
├── style.css                  # design tokens, kontrol, tipografi, section, komponen ornamen
├── script.js                  # logika inti: nama tamu, cover+musik, countdown, salin, share, ucapan, toast
├── config.js                  # konfigurasi tampilan: flag dan URL Virtual Photobooth
├── reveal.js                  # animasi masuk (presentasi saja)
├── src/
│   ├── backsound.mp3          # musik latar (1,6 MB, preload="none")
│   ├── galeri/imgN-480.avif   # foto galeri 480x640 (12–14 KB)
│   ├── galeri/imgN-960.avif   # foto galeri 960x1280 (35–43 KB)
│   ├── og-image.jpg           # pratinjau tautan 1200x630 (47 KB)
│   ├── favicon.svg            # monogram I&A
│   ├── favicon-32.png
│   └── apple-touch-icon.png
├── scripts/
│   ├── check-contrast.mjs     # cek kontras WCAG token warna
│   └── check-leftovers.mjs    # cek sisa template lama
├── docs/
│   ├── THEME_STATIONERY_GOLD.md
│   └── MASTER_BLUEPRINT.md    # dokumen ini
└── .gitignore
```

> Catatan: Cloudflare saat ini men-deploy **seluruh isi repo**, termasuk `scripts/` dan `docs/`. Lihat PR-3.

### 3.3 Urutan pemuatan halaman

1. `<head>`: meta (viewport `viewport-fit=cover`, `color-scheme: light`, title, description, OG/Twitter, favicon), `preconnect` Google Fonts, **satu** CSS Google Fonts (`display=swap`), `style.css`.
2. `<body class="locked">`:
   1. sprite SVG (`#orn-branch`, `#orn-divider`, `#orn-sprig`), disembunyikan;
   2. `.backdrop` (latar kertas fixed, `z-index:-10`);
   3. `#cover` (fixed, menutup halaman sampai "Buka Undangan");
   4. `#musicToggle` + `<audio id="bgm" preload="none">`;
   5. `.frame > main` (section) + `footer`;
   6. `#toast` (`role="status"`, `aria-live="polite"`).
3. Skrip di akhir body, berurutan:
   - `script.js`: memasang semua handler dan langsung mengisi nama tamu, countdown, serta mengambil ucapan.
   - `config.js`: menampilkan `#photobooth` bila flag aktif. Harus sebelum `reveal.js` agar elemennya ikut diamati.
   - `reveal.js`: menandai `html.js-reveal` dan mulai mengamati setelah cover dibuka.

### 3.4 Pipeline deploy

```mermaid
flowchart LR
  A["Branch fitur"] --> B["Pull Request ke main"]
  B --> C["Bot Cloudflare: build/preview<br/>komentar status di PR"]
  B --> D["Review + uji HP"]
  D --> E["Merge ke main"]
  E --> F["Cloudflare Workers Builds<br/>deploy production"]
  F --> G["undangan.iqbalfauzan.my.id"]
```

- Tidak ada langkah build: file disajikan apa adanya.
- Konfigurasi Cloudflare (proyek `wedding-invitation`) dikelola di dashboard Cloudflare, bukan di repo (belum ada `wrangler.toml`/`wrangler.jsonc`).
- Rollback: revert commit di `main`, atau rollback deployment dari dashboard Cloudflare.

---

## 4. Alur pengguna

### 4.1 Urutan interaksi

```mermaid
sequenceDiagram
  actor T as Tamu
  participant P as Halaman
  participant S as script.js
  participant R as reveal.js
  participant G as Apps Script
  T->>P: Buka tautan dengan nama tamu
  P->>S: Muat skrip
  S->>P: Isi nama tamu di cover (textContent)
  S->>P: Countdown mulai (1 dtk)
  S->>G: GET daftar ucapan (lalu tiap 10 dtk)
  G-->>S: JSON daftar name dan msg
  S->>P: Render kartu ucapan (escapeHtml)
  T->>P: Ketuk "Buka Undangan"
  S->>P: Cover dibuka, kunci scroll dilepas
  S->>P: bgm.play() (dalam gestur, aman untuk iOS)
  R->>P: Mulai animasi masuk saat scroll
  T->>P: Isi form ucapan + Kirim
  S->>P: Tampilkan ucapan sementara (optimistis)
  S->>G: POST name, msg (no-cors)
  S->>P: Toast terima kasih, refetch 2 dtk kemudian
  T->>P: Salin rekening / alamat / link Maps
  S->>P: Clipboard (fallback execCommand), toast
```

### 4.2 Status halaman

```mermaid
stateDiagram-v2
  [*] --> Terkunci: body.locked, cover tampil
  Terkunci --> Terbuka: klik Buka Undangan
  Terbuka --> MusikMain: play berhasil
  Terbuka --> MusikDiam: play diblokir
  MusikMain --> MusikDiam: klik tombol musik atau tab disembunyikan
  MusikDiam --> MusikMain: klik tombol musik atau tab kembali
```

Setelah dibuka, `#cover` mendapat `visibility:hidden` (setelah transisi 0,9 dtk) sehingga keluar dari pohon aksesibilitas dan urutan fokus.

---

## 5. Modul JavaScript

### 5.1 `script.js` (IIFE, `"use strict"`, tanpa dependency)

| # | Blok | Perilaku | Catatan |
|---|---|---|---|
| 1 | Nama tamu | `URLSearchParams`, kunci berurutan `guest` → `to` → `dear` → `kepada`; di-trim; fallback "Tamu Undangan". Ditulis via `textContent` (aman XSS). | Tidak mendukung nama dari path. `guest` dipakai untuk sinkron dengan Google Sheets. |
| 2 | Buka undangan & musik | Klik `#openBtn`: `.opened` di cover, hapus `body.locked`, `bgm.play()`. Sukses: `#musicToggle.spinning`. `#musicToggle` toggle play/pause. `visibilitychange`: jeda saat tersembunyi, lanjut bila sebelumnya main. | Musik hanya mulai lewat gestur (kebijakan autoplay iOS/Android). |
| 3 | Countdown | Target `2027-01-10T08:00:00+07:00`, `setInterval` 1 dtk, menulis `#cd-days/hours/mins/secs`. | Berhenti di `00` setelah lewat, tanpa pesan (lihat PR-12). |
| 4 | Salin link Maps | `#copyBtn` → `copyText(mapLink, …)`. | `mapLink` harus sama dengan `href` tombol "Buka Google Maps". |
| 5 | Bagikan | `#shareBtn` → `window.open('https://wa.me/?text=…')` berisi teks undangan + `location.href`. | URL ikut menyertakan `?to=` milik tamu yang membagikan (lihat K-08). |
| 6 | Ucapan | GET saat muat + tiap 10 dtk, render terbalik (terbaru di atas). POST `application/x-www-form-urlencoded` mode `no-cors`, tampil optimistis, toast, refetch 2 dtk. | Detail di bagian 6. |
| 7 | Salin hadiah | `.gift-copy[data-copy]` → `copyText(num, 'Berhasil disalin.', num)`; `#copyGiftAddrBtn` → `copyText(addr, …)`. | Nilai tampilan (`.g-num`) dan `data-copy` harus konsisten. |
| — | `copyText` | Clipboard API bila `isSecureContext`, gagal → textarea + `execCommand('copy')` (font 16 px agar iOS tidak zoom); gagal lagi → toast menampilkan teks agar bisa disalin manual. | Ditambahkan di PR #1. |
| 8 | Toast | `#toast.show` selama 3,2 dtk. | `role="status"` membuat pesan dibacakan pembaca layar. |

### 5.2 Kontrak DOM (jangan diubah tanpa mengubah JS)

| Selector | Dipakai oleh | Fungsi |
|---|---|---|
| `body.locked` | script.js, reveal.js, CSS | kunci scroll saat cover tampil |
| `#cover`, `.opened` | script.js, CSS | layar pembuka dan animasinya |
| `#coverGuestName` | script.js | nama tamu |
| `#openBtn` | script.js | buka undangan + musik |
| `#bgm`, `#musicToggle`, `.spinning` | script.js, CSS | musik |
| `#cd-days`, `#cd-hours`, `#cd-mins`, `#cd-secs` | script.js | countdown |
| `#copyBtn` | script.js | salin link Maps |
| `#shareBtn` | script.js | bagikan WhatsApp |
| `#rsvpForm`, `#fName`, `#fMsg`, `button[type=submit]` | script.js | form ucapan |
| `#msgList`, `#emptyNote`, `.msg-item`, `.who`, `.txt` | script.js, CSS | daftar ucapan (elemen dibuat JS) |
| `.gift-copy[data-copy]`, `#copyGiftAddrBtn` | script.js | salin hadiah |
| `#toast`, `.show` | script.js, CSS | notifikasi |
| `#photobooth`, `#photoboothLink` | config.js | section Photobooth |
| `.reveal`, `.is-visible`, `html.js-reveal` | reveal.js, CSS | animasi masuk |

### 5.3 `config.js`

```js
window.INVITATION_CONFIG = {
  SHOW_PHOTOBOOTH_LINK: true,                          // false = sembunyikan section
  PHOTOBOOTH_URL: 'https://photobooth.iqbalfauzan.my.id/'
};
```

Section `#photobooth` ber-atribut `hidden` di HTML; hanya ditampilkan bila flag `true` **dan** URL diawali `https://`. Tanpa JavaScript, section tetap tersembunyi (aman).

### 5.4 `reveal.js`

- Mengamati `.reveal` dengan IntersectionObserver (`rootMargin: 0 0 -8% 0`), sekali per elemen, lalu `unobserve`.
- Baru mulai setelah `body.locked` hilang (MutationObserver), agar animasi tidak "habis" di balik cover.
- Pengaman: listener `scroll` (pasif, dibatasi `requestAnimationFrame`) menampilkan elemen yang terlompati saat fling cepat; listener dilepas setelah semua tampil.
- Browser tanpa IntersectionObserver: tidak ada yang disembunyikan.
- CSS: `opacity` 0→1 + `translateY(8px)` 700 ms; Reduce Motion: fade 250 ms tanpa gerak.

---

## 6. Backend ucapan (Google Apps Script)

URL Web App disimpan di `script.js` (variabel `scriptURL`). **Jangan dicetak di laporan/PR.** Spreadsheet dan kode Apps Script berada di akun Google pemilik, di luar repo.

| Operasi | Permintaan | Respons yang diharapkan |
|---|---|---|
| Baca | `GET {scriptURL}?t={timestamp}` (anti-cache) | JSON array `[{ "name": "...", "msg": "..." }]` urutan lama → baru |
| Tulis | `POST {scriptURL}`, body `name=…&msg=…` (`x-www-form-urlencoded`), `mode: 'no-cors'` | Tidak dapat dibaca (respons *opaque*) |

**Konsekuensi desain saat ini:**

- Karena `no-cors`, browser tidak bisa mengetahui apakah penyimpanan berhasil. Toast "Terima kasih…" muncul selama jaringan tidak error, walaupun Apps Script menolak.
- Polling GET tiap 10 dtk per tamu yang membuka halaman, termasuk saat tab tidak terlihat. Setiap polling = satu eksekusi Apps Script (berpengaruh pada kuota dan baterai HP).
- Tidak ada batas panjang, honeypot, maupun rate limit di sisi klien. Validasi sisi server bergantung pada kode Apps Script (belum terdokumentasi di repo).
- Lingkungan uji: belum ada endpoint staging. Pengujian otomatis wajib mencegat (intercept) request ke `script.google.com`.

---

## 7. Design system

### 7.1 Prinsip

1. **Kertas, bukan layar**: latar linen, kartu krem, garis hairline 1 px, bayangan sangat tipis.
2. **Ruang kosong lega**: ritme kelipatan 4/8 px, satu kolom maks 460 px.
3. **Emas itu aksen**: emas murni hanya dekoratif; fungsi memakai gold-deep/maroon.
4. **Ringan untuk HP kelas menengah**: tanpa filter berat, tanpa animasi berulang, tanpa parallax.
5. **Terbaca semua orang**: kontras WCAG AA, target sentuh 44 px, fokus jelas, gerak bisa dimatikan.

### 7.2 Token warna

Didefinisikan di `:root` sebagai saluran RGB: `--inv-maroon: 92 22 29;` → pakai `rgb(var(--inv-maroon) / .5)`.

| Token | Hex | Peran |
|---|---|---|
| `--inv-cream` | `#F8F4EE` | permukaan kartu |
| `--inv-linen` | `#EFE9E0` | latar halaman |
| `--inv-alabaster` | `#FBF8F3` | input, tombol ghost |
| `--inv-ink` | `#2A1215` | teks utama |
| `--inv-taupe` | `#6B5B54` | teks sekunder, label |
| `--inv-gold` | `#C69C45` | hairline/ornamen saja |
| `--inv-gold-soft` | `#E0BE74` | aksen di atas maroon |
| `--inv-gold-deep` | `#8F6A1F` | ikon, batas input, "&" |
| `--inv-maroon` | `#5C161D` | tombol utama, judul, kartu gelap |
| `--inv-maroon-deep` | `#430E14` | hover/active |

**Matriks kontras** (`node scripts/check-contrast.mjs`):

| Pasangan | Rasio | Boleh untuk |
|---|---|---|
| ink / cream | 16,03 | semua teks |
| ink / linen | 14,55 | semua teks |
| taupe / cream | 5,90 | teks |
| taupe / linen | 5,36 | teks |
| maroon / cream | 12,07 | teks, tombol |
| cream / maroon | 12,07 | teks di kartu gelap |
| gold-soft / maroon | 7,42 | teks/aksen di kartu gelap |
| gold-deep / cream | 4,51 | teks (batas tipis), ikon, batas |
| gold-deep / linen | 4,10 | **hanya teks besar** (≥ 24 px atau ≥ 18,67 px tebal), ikon, batas |
| gold / cream | 2,33 | **dekoratif saja** |
| gold / linen | 2,11 | **dekoratif saja** |

### 7.3 Tipografi

| Peran | Font | Bobot | Pemakaian |
|---|---|---|---|
| Script | Great Vibes | 400 | nama panggilan (`.script-names`, ≥ 32 px), "&" besar |
| Serif | Cormorant Garamond | 500/600/700 | heading, nama lengkap, tanggal, label kapital (letter-spacing .18–.22em) |
| Sans | Plus Jakarta Sans | 400/500/600 | paragraf, tombol, form, detail |

- Skala: `--fs-12 … --fs-52` (12, 13, 14, 15, 16, 18, 20, 24, 28, 32, 40, 52 px).
- Fallback bermetrik `Jakarta Fallback` (Arial) dan `Cormorant Fallback` (Times New Roman) dengan `size-adjust`/`ascent-override` yang dihitung dari file font asli, untuk menekan pergeseran tata letak.
- `.script-names`: setiap nama satu baris (`display:block`), sehingga tinggi tidak berubah saat font dimuat.
- `font-variant-numeric: lining-nums` global (angka Cormorant default *old-style*).
- Input 16 px agar iOS tidak zoom otomatis.

### 7.4 Spasi, bentuk, kedalaman

| Token | Nilai |
|---|---|
| `--sp-1 … --sp-16` | 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64 px |
| `--radius-sm` / `--radius` | 4 px / 6 px |
| `--hairline` | 1 px gold 60% |
| `--shadow-paper` | dua lapis bayangan ink 4–5% |
| `--tap` | 44 px |
| `--maxw` | 460 px |
| `--safe-top` / `--safe-bottom` | `env(safe-area-inset-*)` |

### 7.5 Komponen UI

| Komponen | Kelas | Varian/state |
|---|---|---|
| Tombol | `.btn` | default (untuk latar gelap: border gold-soft, teks cream), `.solid` (maroon + inset gold-soft), `.ghost` (alabaster + border gold-deep); hover hanya di perangkat ber-hover; `:active` turun 1 px; `:disabled` |
| Field | `.field label`, `input`, `textarea` | border gold-deep, fokus border maroon + ring 3 px |
| Tombol musik | `#musicToggle` | lingkaran maroon 44 px, `.spinning` memutar ikon |
| Toast | `.toast` | maroon, border gold-soft, di atas safe-area |
| Fokus | `:focus-visible` | outline maroon 2 px; gold-soft di `#cover`/`footer`/`.st-card--dark` |

### 7.6 Ornamen

| Komponen | Implementasi | Ukuran |
|---|---|---|
| StationeryCard `.st-card` | `border` (garis luar gold-deep) + `::before` (garis dalam gold, jarak 6 px) + `::after` (4 sudut via CSS mask, satu SVG diputar 4 arah, warna `background-color`) | 4 × ~0,4 KB data-URI |
| Varian | `--dark` (maroon, garis gold-soft), `--compact` (sudut 16 px) | — |
| BotanicalDivider `.orn-divider` | `<use href="#orn-divider">`, ranting simetris + belah ketupat; `--sm`, `--on-dark` | ~0,9 KB |
| BotanicalBackdrop `.backdrop` | `--paper-bg` (butiran SVG 18 px + 2 gradien + linen) + 2 daun `#orn-sprig` opacity .07 | ~1 KB + < 1 KB |

Larangan: `feTurbulence` area besar, `background-attachment: fixed`, blur besar, animasi latar.

### 7.7 Motion

| Elemen | Gerak | Reduce Motion |
|---|---|---|
| Cover dibuka | naik 100% + fade, 0,9 dtk | durasi 0,2 dtk |
| `.reveal` | fade + naik 8 px, 700 ms, sekali | fade 250 ms |
| Ikon musik | rotasi 3,5 dtk saat musik main | diam |
| Toast | fade + naik 8 px, 300 ms | 0,2 dtk |

### 7.8 Ikon

SVG inline (tanpa pustaka): amplop (Buka Undangan), not musik, cincin (Akad), pin (Maps), kamera (Photobooth), Instagram. Semua `aria-hidden="true"`, stroke `currentColor` 1,25–1,5 px, `vector-effect="non-scaling-stroke"`.

---

## 8. Peta section halaman

| Urutan | Section | Isi | Komponen | Hook JS |
|---|---|---|---|---|
| 0 | `#cover` | label, nama panggilan, nama lengkap, tanggal • Garut, "Kepada Yth.", tombol | `.st-card.cover-card`, divider, daun | `#coverGuestName`, `#openBtn` |
| 1 | `#hero` | label, **h1** nama panggilan, tanggal, kutipan | `.st-card.hero-card` | — |
| 2 | `#profil` | lead, kartu Iqbal, "&", kartu Aprilivia (urutan anak, orang tua, Instagram) | `.st-card.profile-card` | — |
| 3 | `#countdown-sec` | 4 kotak hari/jam/menit/detik | `.countdown .box` | `#cd-*` |
| 4 | `#acara` | kartu Akad Nikah (tanggal, jam, Garut), tombol Buka Google Maps + Salin Link Maps, catatan intimate | `.st-card.event-card`, `.loc-actions`, `.intimate-note` | `#copyBtn` |
| 5 | `#love-story` | 2 kartu cerita, kutipan | `.st-card.story-item`, `figure.story-quote` | — |
| 6 | `#galeri` | 4 foto 3:4 (`srcset` 480/960, lazy) | `.gal-frame` | — |
| 7 | `#rsvp` | form Nama + Ucapan & Doa, daftar ucapan | `.st-card.rsvp-card`, `.msg-list` | `#rsvpForm`, `#msgList`, `#emptyNote` |
| 8 | `#photobooth` | ajakan Kirim Doa & Foto | `.st-card--dark.pb-card` | `#photobooth`, `#photoboothLink` |
| 9 | `#gift` | 3 kartu rekening/e-wallet, alamat kirim | `.st-card--compact.gift-card` | `.gift-copy`, `#copyGiftAddrBtn` |
| 10 | `footer` | nama panggilan, "Kami yang berbahagia", Bagikan | `.st-card--dark.footer-card` | `#shareBtn` |

Hierarki heading: satu `h1` (hero), `h2` per section, `h3` di kartu.

---

## 9. Aset dan anggaran performa

| Aset | Ukuran | Kapan dimuat |
|---|---|---|
| `index.html` | 20 KB | awal |
| `style.css` | 31 KB | awal (render-blocking) |
| `script.js` + `config.js` + `reveal.js` | 12 KB | awal (akhir body) |
| Google Fonts (3 keluarga, subset latin) | belum diukur, perkirakan beberapa puluh KB per file | awal, `display=swap` |
| Galeri 4 × 480w (atau 960w di layar lebar/DPR tinggi) | 4 × 13 KB (atau 4 × ~40 KB) | lazy, saat mendekati viewport |
| `og-image.jpg` | 47 KB | hanya oleh crawler pratinjau tautan |
| `backsound.mp3` | 1,6 MB | hanya setelah "Buka Undangan" (`preload="none"`) |

**Anggaran (target):** muatan awal sebelum interaksi ≤ 200 KB (tanpa musik); LCP ≤ 2,5 dtk di 4G; CLS ≤ 0,05; tanpa long task > 200 ms saat scroll.

Teknik yang sudah dipakai: tanpa framework, AVIF + `srcset` + `width/height`, `loading="lazy"` + `decoding="async"`, ornamen SVG/CSS (tanpa gambar besar), satu permintaan CSS font, fallback bermetrik, `preload="none"` untuk musik.

---

## 10. Aksesibilitas

- `lang="id"`, satu `h1`, landmark `main` dan `footer`.
- Kontras WCAG AA (bagian 7.2), `color-scheme: light` (mode gelap OS tidak membalik warna).
- Target sentuh ≥ 44 × 44 px (diverifikasi otomatis di 360 px).
- `:focus-visible` jelas di latar terang dan gelap; cover keluar dari urutan fokus setelah dibuka.
- Ornamen `aria-hidden="true"`, foto galeri ber-`alt` bermakna.
- Zoom tidak diblokir (viewport tanpa `user-scalable=no`).
- `prefers-reduced-motion` dihormati.
- Toast diumumkan (`role="status"`).
- Kekurangan: tombol musik belum mengumumkan status main/jeda (lihat PR-7).

---

## 11. SEO, metadata, dan pratinjau tautan

| Tag | Nilai |
|---|---|
| `<title>` / `og:title` | Undangan Pernikahan Iqbal & Aprilivia — 10 Januari 2027 |
| `description` | Intimate wedding di Garut, Minggu, 10 Januari 2027 … |
| `canonical`, `og:url` | `https://undangan.iqbalfauzan.my.id/` |
| `og:image`, `twitter:image` | `https://undangan.iqbalfauzan.my.id/src/og-image.jpg` (1200 × 630) |
| `og:locale` / `og:type` | `id_ID` / `website` |
| `twitter:card` | `summary_large_image` |
| `theme-color` | `#F8F4EE` |
| Ikon | `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` |

Metadata **statis** (tidak bergantung nama tamu), sehingga pratinjau seragam untuk semua tamu. WhatsApp menyimpan cache pratinjau; saat menguji perubahan gambar, tambahkan `?v=2`.

---

## 12. Keamanan dan privasi

| Aspek | Kondisi | Mitigasi |
|---|---|---|
| Nama tamu dari URL | ditulis via `textContent` | aman dari XSS (sudah diuji dengan `<script>`) |
| Ucapan dari Sheets | dirender via `escapeHtml` | aman dari injeksi HTML (sudah diuji) |
| Endpoint Apps Script | URL publik di `script.js` (wajar untuk web app) | validasi dan batas di sisi Apps Script; anti-spam di PR-4 |
| Rekening, e-wallet, alamat, nomor HP | tampil publik di HTML (keputusan pemilik) | jangan disalin ke dokumen lain; opsi PR-16 |
| File non-publik ikut ter-deploy | `scripts/`, `docs/` dapat diakses lewat URL | PR-3 (`.assetsignore`) |
| Header keamanan | belum ada CSP/Referrer-Policy khusus | PR-9 |
| Tautan keluar | `target="_blank" rel="noopener"` | sudah |
| Kredensial | tidak ada di repo; `.env*` di `.gitignore` | pertahankan |

---

## 13. Kualitas dan pengujian

### 13.1 Skrip yang ada

```bash
node scripts/check-contrast.mjs
```

```bash
node scripts/check-leftovers.mjs
```

- `check-contrast.mjs`: gagal bila pasangan teks/UI di bawah ambang WCAG.
- `check-leftovers.mjs`: gagal bila ada sisa template lama (nama urutan lama, 24 Januari, 17.00, resepsi, karakter kartun, Poppins, lokasi/peta lama, domain placeholder, file aset lama).

### 13.2 Skenario uji otomatis (Playwright, pernah dijalankan manual saat PR #1)

Dijalankan dengan server lokal (`python3 -m http.server`) dan **semua request ke `script.google.com` dicegat**:

1. Nama tamu: kosong, spasi, `?guest/to/dear/kepada`, karakter HTML, 100+ karakter.
2. Musik tidak main sebelum gestur; toggle bekerja; `preload="none"`.
3. Countdown sesuai target.
4. Salin rekening (nilai clipboard = `data-copy`), alamat, link Maps; jalur fallback.
5. Form: validasi nama kosong, kirim, render aman.
6. Photobooth tampil sesuai flag.
7. Satu `h1`, target sentuh ≥ 44 px, tanpa scroll horizontal, tanpa error konsol.
8. Viewport 320×568, 360×640 (Reduce Motion), 375×667, 414×896, 1280×800: cover muat, semua `.reveal` tampil.

Skenario ini **belum** disimpan di repo (lihat PR-10).

### 13.3 Uji manual

Checklist HP asli (iPhone Safari, Android Chrome, in-app WhatsApp) ada di `THEME_STATIONERY_GOLD.md` bagian 7.

---

## 14. Operasional

### 14.1 Membuat tautan untuk tamu

Format: `https://undangan.iqbalfauzan.my.id/?to=<nama ter-encode>`

| Nama | Tautan |
|---|---|
| Rina | `?to=Rina` |
| Bapak Ahmad & Keluarga | `?to=Bapak%20Ahmad%20%26%20Keluarga` |

- Spasi → `%20`, `&` → `%26` (wajib, kalau tidak nama terpotong), `#` → `%23`.
- Di Google Sheets: `="https://undangan.iqbalfauzan.my.id/?to="&ENCODEURL(A2)`.
- Parameter `guest` juga didukung (prioritas tertinggi).

### 14.2 Mengganti konten

Lihat tabel "Mengganti teks dan aset acara" di `THEME_STATIONERY_GOLD.md` bagian 3. Setelah mengganti apa pun, jalankan kedua skrip cek.

### 14.3 Sebelum menyebar undangan

1. Uji pratinjau tautan di WhatsApp (judul + gambar kartu).
2. Kirim satu ucapan uji yang boleh tampil publik, lalu hapus dari Sheets bila perlu.
3. Pastikan Photobooth membuka event yang benar.

### 14.4 Hari-H dan sesudahnya

- Pantau Sheets ucapan (spam, konten tidak pantas): hapus baris di Sheets; halaman ikut bersih dalam ≤ 10 dtk.
- Countdown akan menampilkan 00 setelah 10 Januari 2027 08.00 WIB (PR-12 menambahkan pesan hari-H).

---

## 15. Masalah diketahui dan utang teknis

| Kode | Masalah | Dampak | Prioritas | Ditangani di |
|---|---|---|---|---|
| K-01 | POST `no-cors`: sukses/gagal tidak terdeteksi; toast terima kasih tetap muncul | ucapan bisa hilang tanpa diketahui tamu | Tinggi | PR-4 |
| K-02 | Polling 10 dtk tetap berjalan saat tab tersembunyi | kuota Apps Script, baterai | Sedang | PR-4 |
| K-03 | Render ulang seluruh daftar tiap polling | posisi scroll daftar ucapan bisa melompat | Rendah | PR-4 |
| K-04 | Tanpa batas panjang, honeypot, atau jeda kirim | rentan spam/pesan sangat panjang | Sedang | PR-4 |
| K-05 | Respons GET bukan array → error di konsol | daftar tidak tampil (jarang) | Rendah | PR-4 |
| K-06 | Nama tempat & alamat akad tidak tercantum; peta tidak tersemat | tamu harus membuka Maps | Sedang | PR-5 (butuh data) |
| K-07 | Tombol musik tanpa status `aria-pressed`/label dinamis | pembaca layar tidak tahu status | Rendah | PR-7 |
| K-08 | Tombol Bagikan menyertakan `?to=` tamu yang membagikan | penerima melihat nama orang lain di cover | Sedang | PR-11 |
| K-09 | `scripts/` dan `docs/` ikut ter-deploy publik | informasi internal terbuka | Sedang | PR-3 |
| K-10 | Ketergantungan Google Fonts (pihak ketiga) | lambat/terblokir di sebagian jaringan; ada fallback | Rendah | PR-8 |
| K-11 | Belum ada header keamanan/cache khusus | cache aset tidak optimal, tanpa CSP | Rendah | PR-9 |
| K-12 | Belum ada CI | regresi bisa lolos ke production | Sedang | PR-10 |
| K-13 | Countdown berhenti di 00 tanpa pesan | pengalaman hari-H datar | Sedang | PR-12 |
| K-14 | Musik 1,6 MB | boros kuota tamu yang memutar musik | Rendah | PR-14 (butuh izin) |
| K-15 | Fallback bermetrik hanya untuk Arial/Times | sedikit pergeseran di Android (Roboto/Noto) | Rendah | PR-8 |
| K-16 | Belum diuji di Safari/WebKit asli dan in-app WhatsApp | potensi bug khusus iOS | Tinggi | PR-2 |

---

## 16. Roadmap Pull Request

### 16.1 Ringkasan

| PR | Judul | Prioritas | Target merge | Ubah logika? | Butuh dari pemilik |
|---|---|---|---|---|---|
| PR-2 | QA perangkat nyata & perbaikan temuan | P0 | 20 Des 2026 | mungkin (perbaikan bug) | hasil uji HP / screenshot |
| PR-3 | Kecualikan file internal dari deploy | P0 | 17 Des 2026 | tidak | — |
| PR-11 | Generator tautan tamu & perbaikan tombol Bagikan | P0 | 20 Des 2026 | ya (teks share) | persetujuan teks pesan |
| PR-5 | Lokasi akad lengkap + peta tersemat | P1 | 23 Des 2026 | tidak | nama tempat, alamat, kode embed Maps |
| PR-4 | Ketahanan & anti-spam ucapan | P1 | 27 Des 2026 | ya | akses Apps Script (opsional) |
| PR-6 | Simpan ke Kalender | P1 | 27 Des 2026 | tambah fitur | persetujuan teks acara |
| PR-12 | Mode hari-H & pasca-acara | P1 | 5 Jan 2027 | tambah tampilan | teks pesan |
| PR-7 | Tombol musik aksesibel | P2 | 27 Des 2026 | kecil | — |
| PR-10 | CI: cek otomatis + uji Playwright | P2 | 30 Des 2026 | tidak (tooling) | — |
| PR-8 | Self-host font WOFF2 | P2 | 30 Des 2026 | tidak | — |
| PR-9 | Header keamanan & cache | P2 | 30 Des 2026 | tidak | konfirmasi fitur Cloudflare |
| PR-13 | Gambar OG final dengan foto | P2 | 3 Jan 2027 | tidak | foto |
| PR-14 | Kompresi musik | P3 | opsional | tidak | izin mengubah file musik |
| PR-15 | Lightbox galeri | P3 | opsional | tambah fitur | — |
| PR-16 | Privasi nomor hadiah | P3 | opsional | kecil | keputusan desain |

Urutan dependensi:

```mermaid
flowchart LR
  PR3["PR-3 deploy bersih"] --> PR10["PR-10 CI"]
  PR2["PR-2 QA HP"] --> PR12["PR-12 hari-H"]
  PR11["PR-11 tautan tamu"] --> SEBAR(["Sebar undangan"])
  PR5["PR-5 lokasi"] --> SEBAR
  PR2 --> SEBAR
  PR4["PR-4 ucapan"] --> SEBAR
  PR10 --> FREEZE(["Code freeze 6 Jan"])
  PR12 --> FREEZE
```

### 16.2 Spesifikasi detail

---

#### PR-2: QA perangkat nyata & perbaikan temuan (P0)

- **Tujuan:** memastikan tampilan dan fungsi benar di iPhone Safari, Android Chrome, dan browser in-app WhatsApp/Instagram (K-16).
- **Langkah:**
  1. Pemilik menjalankan checklist `THEME_STATIONERY_GOLD.md` bagian 7 di minimal 1 iPhone dan 1 Android, lalu mengirim screenshot/rekaman temuan.
  2. Perbaiki temuan di lapisan presentasi; perbaikan logika hanya dengan persetujuan.
  3. Fokus khusus: cover di layar kecil, `dvh`/safe-area di iOS, CSS mask sudut kartu di WebView lama, fallback salin di in-app browser, musik setelah kembali dari aplikasi lain.
- **File:** kemungkinan `style.css`, sesekali `index.html`.
- **Kriteria penerimaan:** semua butir checklist lulus di 3 lingkungan; tidak ada konten terpotong di 360×640; tidak ada error konsol.
- **Risiko:** rendah. **Estimasi:** 0,5–1 hari setelah temuan masuk.

---

#### PR-3: Kecualikan file internal dari deploy (P0)

- **Tujuan:** `scripts/`, `docs/`, `.gitignore` tidak disajikan publik (K-09).
- **Rencana:** tambahkan `.assetsignore` di root (didukung Cloudflare Workers static assets; sintaks seperti `.gitignore`):

  ```text
  scripts/
  docs/
  .gitignore
  .assetsignore
  ```

- **Langkah:** verifikasi di dokumentasi Cloudflare bahwa proyek memakai Workers static assets dan membaca `.assetsignore`; cek preview deploy dari komentar bot di PR.
- **Kriteria penerimaan:** `https://undangan.iqbalfauzan.my.id/docs/MASTER_BLUEPRINT.md` dan `/scripts/check-leftovers.mjs` menghasilkan 404; halaman utama dan semua aset `src/` tetap 200.
- **Risiko:** salah pola bisa menyembunyikan aset; uji di preview sebelum merge. **Estimasi:** 1 jam.

---

#### PR-4: Ketahanan & anti-spam ucapan (P1, mengubah logika: perlu persetujuan)

- **Tujuan:** menyelesaikan K-01 s.d. K-05 tanpa mengganti backend.
- **Ruang lingkup klien (`script.js`, `index.html`):**
  1. Polling hanya saat `document.visibilityState === 'visible'`; segera refetch saat tab kembali terlihat; backoff (10 → 20 → 40 dtk, maks 60) bila GET gagal berturut-turut.
  2. Render inkremental: hanya tambahkan item baru (bandingkan jumlah/isi), pertahankan posisi scroll `#msgList`.
  3. Validasi tipe respons (`Array.isArray`) sebelum render.
  4. `maxlength` (nama 60, ucapan 500) + penghitung karakter kecil; trim spasi berlebih.
  5. Honeypot: input tersembunyi `name="website"`; bila terisi, jangan kirim (tampilkan sukses palsu).
  6. Jeda kirim 20 dtk per perangkat (`localStorage`), tombol disabled dengan keterangan.
  7. Penanda ucapan sementara ("Mengirim…") pada item optimistis sampai muncul di data server; bila tidak muncul setelah 2 kali refetch, tampilkan ajakan "Belum tersimpan? Coba kirim ulang."
- **Opsional (butuh akses Apps Script):** POST sebagai `text/plain` tanpa `no-cors` agar respons JSON `{ok:true}` bisa dibaca; validasi panjang & honeypot di server.
- **Kriteria penerimaan:** tidak ada request saat tab tersembunyi; daftar tidak melompat; spam honeypot tidak terkirim; uji Playwright dengan request dicegat lulus; tidak ada tulis ke produksi selama uji.
- **Risiko:** sedang (logika inti). Wajib diff kecil dan uji menyeluruh. **Estimasi:** 1 hari.

---

#### PR-5: Lokasi akad lengkap + peta tersemat (P1, butuh data)

- **Tujuan:** menampilkan nama tempat dan alamat akad, serta peta tersemat (K-06).
- **Butuh dari pemilik:** nama tempat, alamat, dan kode "Bagikan → Sematkan peta" dari Google Maps (URL `https://www.google.com/maps/embed?pb=…`). Link pendek `maps.app.goo.gl` tidak bisa disematkan.
- **Langkah:** isi `.event-place` dan `.event-address`; tambahkan kembali `.map-frame` (CSS lama ada di riwayat git, sebelum commit `8481c05`) dengan `iframe` embed, `loading="lazy"`, `title="Peta lokasi akad nikah"`; pertahankan tombol "Buka Google Maps".
- **Kriteria penerimaan:** alamat sesuai data pemilik; peta tampil dan menunjuk lokasi yang sama dengan `mapLink`; `check-leftovers` tetap bersih.
- **Risiko:** rendah. **Estimasi:** 1 jam setelah data diterima.

---

#### PR-6: Simpan ke Kalender (P1)

- **Tujuan:** tamu bisa menyimpan pengingat (doa dari jauh pada jam akad).
- **Rencana:** tombol "Simpan ke Kalender" di `#acara`:
  - Google Calendar: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=…&dates=20270110T010000Z/20270110T030000Z&details=…&location=Garut`
  - File `src/akad-iqbal-aprilivia.ics` (statis, `DTSTART:20270110T010000Z`, `DTEND:20270110T030000Z`) untuk iOS/Outlook.
  - Teks acara hanya dari DATA ACARA; lokasi "Garut" (atau alamat lengkap setelah PR-5).
- **File:** `index.html`, `style.css`, file `.ics` baru.
- **Kriteria penerimaan:** event tersimpan dengan jam 08.00–10.00 WIB di iOS dan Android; tombol 44 px; tanpa JavaScript baru (cukup tautan).
- **Risiko:** rendah. **Estimasi:** 2 jam.

---

#### PR-7: Tombol musik aksesibel (P2)

- **Tujuan:** K-07.
- **Rencana:** sinkronkan `aria-pressed` dan `aria-label` ("Jeda musik" / "Putar musik") setiap kali `.spinning` berubah; ikon jeda/putar berbeda (bukan hanya rotasi).
- **Kriteria penerimaan:** VoiceOver/TalkBack mengumumkan status; perilaku play/pause dan `visibilitychange` tidak berubah.
- **Risiko:** rendah (logika kecil). **Estimasi:** 1 jam.

---

#### PR-8: Self-host font WOFF2 (P2)

- **Tujuan:** menghilangkan ketergantungan Google Fonts (K-10) dan menyempurnakan fallback (K-15).
- **Rencana:** subset latin WOFF2 (Great Vibes 400; Cormorant Garamond variable 500–700; Plus Jakarta Sans variable 400–600) di `src/fonts/` (lisensi OFL, sertakan `OFL.txt`); `@font-face` dengan `font-display: swap` dan `unicode-range`; `<link rel="preload">` hanya untuk font cover (Great Vibes + Cormorant); hapus `preconnect`/link Google Fonts; tambah fallback bermetrik untuk Roboto.
- **Kriteria penerimaan:** total font ≤ 120 KB; tidak ada request ke domain Google Fonts; CLS cover ≤ 0,02 saat font dimuat; tampilan identik.
- **Risiko:** rendah. **Estimasi:** 0,5 hari.

---

#### PR-9: Header keamanan & cache (P2)

- **Tujuan:** K-11.
- **Rencana:** file `_headers` (verifikasi dukungan di Cloudflare Workers static assets; bila tidak didukung, atur lewat dashboard/Worker):
  - `/*`: `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, CSP yang mengizinkan Google Fonts, `script.google.com`/`script.googleusercontent.com` (connect-src), dan `frame-src` Google Maps bila PR-5 menyematkan peta.
  - `/src/galeri/*`, `/src/fonts/*`: `Cache-Control: public, max-age=31536000, immutable` (nama file harus diganti bila isi berubah).
  - `index.html`, `*.js`, `*.css`: cache pendek (mis. `max-age=300`) agar perbaikan cepat sampai ke tamu.
- **Kriteria penerimaan:** header terlihat di respons; tidak ada pelanggaran CSP di konsol pada alur lengkap (termasuk kirim ucapan).
- **Risiko:** sedang (CSP salah memblokir ucapan/font). Uji di preview. **Estimasi:** 0,5 hari.

---

#### PR-10: CI cek otomatis + uji Playwright (P2)

- **Tujuan:** K-12.
- **Rencana:** `.github/workflows/ci.yml` pada `pull_request`:
  1. `node scripts/check-contrast.mjs`
  2. `node scripts/check-leftovers.mjs`
  3. `node --check` semua `.js`
  4. Uji Playwright (`tests/smoke.spec.mjs`) berisi skenario bagian 13.2, dengan **semua request `script.google.com` dicegat**, viewport 360×640 dan 375×667, `--trace off`.
- **Catatan:** menambah `package.json` dev-only (`@playwright/test`) adalah dependency baru; jelaskan di PR dan kecualikan dari deploy (PR-3).
- **Kriteria penerimaan:** workflow hijau di PR; gagal bila nama tamu/salin/ucapan rusak.
- **Risiko:** rendah. **Estimasi:** 0,5–1 hari.

---

#### PR-11: Generator tautan tamu & perbaikan tombol Bagikan (P0)

- **Tujuan:** memudahkan penyebaran undangan dan memperbaiki K-08.
- **Rencana:**
  1. `tools/link-generator.html` (dikecualikan dari deploy lewat PR-3): tempel daftar nama (satu per baris) → tabel tautan `?to=` ter-encode + teks pesan WhatsApp siap salin + tombol "Kirim via WhatsApp" per baris. Tanpa backend, tanpa menyimpan data.
  2. Alternatif dokumentasi: rumus Google Sheets `ENCODEURL` (bagian 14.1).
  3. Tombol "Bagikan Undangan": gunakan URL tanpa parameter (`location.origin + location.pathname`) agar nama tamu pembagi tidak terbawa. Perubahan logika kecil, perlu persetujuan.
  4. Teks pesan WhatsApp disetujui pemilik (tanpa emoji keyboard sesuai aturan UI; pesan chat boleh mengikuti selera pemilik).
- **Kriteria penerimaan:** nama dengan `&`, `#`, dan huruf non-ASCII terbuka benar; tombol Bagikan tidak lagi membawa `?to=`.
- **Risiko:** rendah. **Estimasi:** 0,5 hari.

---

#### PR-12: Mode hari-H & pasca-acara (P1)

- **Tujuan:** K-13.
- **Rencana (teks wajib disetujui pemilik):**
  - Sebelum 10 Jan 2027 08.00 WIB: countdown seperti sekarang.
  - 08.00–10.00 WIB: countdown diganti pesan singkat (mis. "Akad sedang berlangsung. Mohon doanya.").
  - Setelah 10.00 WIB: pesan syukur dan terima kasih; section ucapan tetap aktif.
  - Logika berbasis waktu Asia/Jakarta (UTC+7) memakai target yang sudah ada; tanpa server.
- **Kriteria penerimaan:** diuji dengan memalsukan waktu (Playwright `clock`) untuk ketiga fase; tidak ada layout shift saat pergantian.
- **Risiko:** rendah–sedang. **Estimasi:** 0,5 hari.

---

#### PR-13: Gambar OG final dengan foto (P2, butuh foto)

- **Rencana:** komposisi kartu stationery + foto pilihan pemilik, 1200×630, JPEG progresif ≤ 250 KB; ganti nama file (mis. `og-image-v2.jpg`) agar cache WhatsApp terbarui; perbarui `og:image`/`twitter:image`.
- **Kriteria penerimaan:** pratinjau di WhatsApp menampilkan gambar baru (uji dengan `?v=3`).

---

#### PR-14: Kompresi musik (P3, butuh izin eksplisit)

- **Rencana:** encode ulang `backsound.mp3` ke 96–128 kbps (atau tambahkan versi AAC/Opus dengan `<source>`), target ≤ 700 KB, tanpa mengganti lagu. Aturan proyek melarang mengubah musik tanpa izin.
- **Kriteria penerimaan:** kualitas dapat diterima pemilik; play/pause tetap berfungsi di iOS.

---

#### PR-15: Lightbox galeri (P3)

- **Rencana:** `<dialog>` native, buka saat foto diketuk (versi 960w), tutup dengan tombol, Escape, ketuk latar, dan swipe ke bawah; fokus kembali ke foto asal; tanpa pustaka.
- **Kriteria penerimaan:** dapat dioperasikan keyboard dan pembaca layar; tidak mengunci scroll setelah ditutup.

---

#### PR-16: Privasi nomor hadiah (P3, keputusan desain)

- **Opsi:** nomor ditampilkan sebagian (mis. `•••• ••••` dengan 2–4 digit terakhir terlihat) sampai tamu mengetuk "Tampilkan"; tombol Salin tetap menyalin nomor lengkap. Catatan: nomor tetap ada di HTML (hanya mengurangi pengintipan sekilas, bukan perlindungan dari scraping).
- **Kriteria penerimaan:** salin tetap benar; tidak menambah langkah yang membingungkan.

---

## 17. Linimasa menuju hari-H

| Minggu | Rentang | Fokus |
|---|---|---|
| 1 | 14–20 Des 2026 | PR-3, PR-2 (uji HP), PR-11; minta data lokasi untuk PR-5 |
| 2 | 21–27 Des 2026 | PR-5, PR-4, PR-6, PR-7; **mulai sebar undangan** setelah PR-2/4/5/11 merge |
| 3 | 28 Des 2026–3 Jan 2027 | PR-10, PR-8, PR-9, PR-13 (opsional); pantau ucapan |
| 4 | 4–9 Jan 2027 | PR-12 merge paling lambat 5 Jan; **code freeze 6 Jan**: hanya hotfix |
| Hari-H | 10 Jan 2027 | pantau Sheets dan Photobooth; siapkan revert cepat bila ada masalah |
| Pasca | > 10 Jan 2027 | mode pasca-acara aktif; arsipkan ucapan dari Sheets |

---

## 18. Aturan kerja untuk setiap PR

1. Satu PR = satu tujuan; diff sekecil mungkin; commit per langkah logis.
2. Perubahan logika (`script.js`) hanya dengan persetujuan pemilik dan wajib disertai bukti diff + hasil uji.
3. Jangan mengubah endpoint, kredensial, atau konfigurasi layanan; jangan menulis ke endpoint produksi saat uji (cegat `script.google.com`).
4. Tanpa dependency runtime baru; dependency dev (mis. Playwright untuk CI) harus dijelaskan.
5. Jalankan sebelum membuka PR:

   ```bash
   node scripts/check-contrast.mjs
   ```

   ```bash
   node scripts/check-leftovers.mjs
   ```

6. Deskripsi PR memuat: ringkasan, file diubah, perubahan logika (atau "tidak ada"), cara uji, risiko, dan apa yang dibutuhkan dari pemilik. Jangan mencantumkan nomor rekening, nomor HP, alamat, atau URL endpoint.
7. Gunakan preview deploy Cloudflare (komentar bot di PR) untuk uji HP sebelum merge.
8. Setelah merge: cek production di HP (cover, nama tamu, salin, kirim ucapan uji, pratinjau WhatsApp).
9. Perbarui dokumen ini (bagian 15 dan 16) setiap kali PR selesai.
