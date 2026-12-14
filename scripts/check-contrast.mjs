#!/usr/bin/env node
// Cek rasio kontras WCAG 2.x untuk pasangan token tema (tanpa dependency).
// Jalankan: node scripts/check-contrast.mjs
// Keluar dengan kode 1 bila ada pasangan "text" atau "ui" yang gagal ambangnya.
// Nilai token dibaca langsung dari --color-* di style.css agar selalu sinkron.

import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const T = Object.fromEntries([...css.matchAll(/--color-([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));

// kind: text = teks biasa (>= 4.5), large = teks besar/judul (>= 3),
//       ui = batas/ikon fungsional (>= 3), deco = dekoratif (dilaporkan saja)
const PAIRS = [
  ['brown', 'ivory', 'text'],        // teks isi, angka, quote, kartu
  ['brown', 'beige', 'text'],        // teks di section selang-seling
  ['olive', 'ivory', 'text'],        // tanggal tracked caps, link, IG, teks tombol sekunder
  ['olive', 'beige', 'text'],        // dilaporkan: olive kecil hanya dipakai di atas ivory (kartu/tombol)
  ['white', 'olive', 'text'],        // tombol primer (Kirim Ucapan, Buka Google Maps, Buka Undangan), toast
  ['ivory', 'olive', 'text'],        // teks kartu Photobooth
  ['brown', 'blush', 'text'],        // hover tombol sekunder / tombol di kartu gelap
  ['mocha', 'ivory', 'large'],       // nama mempelai, judul section (>= 24px)
  ['mocha', 'beige', 'large'],
  ['eucalyptus', 'ivory', 'ui'],     // ikon, garis tombol sekunder, outline fokus
  ['eucalyptus', 'beige', 'ui'],
  ['ivory', 'eucalyptus', 'ui'],     // ikon tombol musik
  ['blush', 'olive', 'large'],       // judul/ikon di kartu Photobooth
  ['mocha', 'ivory', 'text'],        // dilaporkan: mocha TIDAK dipakai untuk teks kecil
  ['ivory', 'eucalyptus', 'text'],   // dilaporkan: teks di atas eucalyptus tidak AA
  ['taupe', 'ivory', 'deco'],        // label tracked caps dekoratif, border
  ['sage', 'ivory', 'deco'],         // ornamen daun, focus ring
  ['dusty', 'ivory', 'deco'],        // berry, titik, divider
];

const MIN = { text: 4.5, large: 3, ui: 3, deco: 0 };
// Pasangan yang sengaja dilaporkan sebagai GAGAL (tidak dipakai untuk teks kecil):
const EXPECTED_FAIL = new Set(['mocha/ivory/text', 'ivory/eucalyptus/text', 'olive/beige/text']);

function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function ratio(a, b) {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

let failed = 0;
const rows = PAIRS.map(([fg, bg, kind]) => {
  const r = ratio(T[fg], T[bg]);
  const min = MIN[kind];
  let status;
  if (kind === 'deco') status = r >= 3 ? 'info' : 'info (dekoratif saja)';
  else if (r >= min) status = 'LULUS';
  else if (EXPECTED_FAIL.has(`${fg}/${bg}/${kind}`)) status = 'gagal (tidak dipakai)';
  else { status = 'GAGAL'; failed++; }
  return { pasangan: `${fg} di atas ${bg}`, jenis: kind, rasio: r.toFixed(2) + ':1', minimum: min ? min + ':1' : '-', status };
});

console.table(rows);
if (failed) {
  console.error(`\n${failed} pasangan gagal ambang kontras.`);
  process.exit(1);
}
console.log('\nSemua pasangan teks/UI lulus ambang kontras WCAG.');
