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
  ['text', 'bg', 'text'],
  ['text', 'surface', 'text'],
  ['text-muted', 'bg', 'text'],
  ['text-muted', 'surface', 'text'],
  ['primary-deep', 'bg', 'text'],
  ['primary-deep', 'surface', 'text'],
  ['on-primary', 'primary-strong', 'text'],   // tombol solid, kartu gelap, toast
  ['on-primary', 'primary-hover', 'text'],    // hover/active tombol
  ['primary-deep', 'accent', 'text'],         // hover tombol di atas kartu gelap
  // sage asli #6F8F6B: hanya teks besar di atas latar putih (judul section)
  ['primary', 'bg', 'large'],
  ['primary', 'surface', 'deco'],             // TIDAK dipakai untuk teks di atas kartu
  ['primary-strong', 'surface', 'ui'],        // ikon, garis tombol ghost di kartu
  ['primary-strong', 'bg', 'ui'],             // batas input
  ['accent', 'primary-strong', 'large'],      // nama di footer, judul/ikon di kartu gelap
  ['accent', 'bg', 'deco'],
  ['border', 'bg', 'deco'],
  ['border', 'surface', 'deco'],
];

const MIN = { text: 4.5, large: 3, ui: 3, deco: 0 };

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
  else { status = 'GAGAL'; failed++; }
  return { pasangan: `${fg} di atas ${bg}`, jenis: kind, rasio: r.toFixed(2) + ':1', minimum: min ? min + ':1' : '-', status };
});

console.table(rows);
if (failed) {
  console.error(`\n${failed} pasangan gagal ambang kontras.`);
  process.exit(1);
}
console.log('\nSemua pasangan teks/UI lulus ambang kontras WCAG.');
