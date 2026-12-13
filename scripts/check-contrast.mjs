#!/usr/bin/env node
// Cek rasio kontras WCAG 2.x untuk pasangan token tema (tanpa dependency).
// Jalankan: node scripts/check-contrast.mjs
// Keluar dengan kode 1 bila ada pasangan "text" atau "ui" yang gagal ambangnya.
// Nilai token di sini harus sama dengan --inv-* di style.css.

const T = {
  cream: '#F8F4EE',
  linen: '#EFE9E0',
  alabaster: '#FBF8F3',
  ink: '#2A1215',
  taupe: '#6B5B54',
  gold: '#C69C45',
  'gold-soft': '#E0BE74',
  'gold-deep': '#8F6A1F',
  maroon: '#5C161D',
  'maroon-deep': '#430E14',
};

// kind: text = teks biasa (>= 4.5), large = teks besar/judul (>= 3),
//       ui = batas/ikon fungsional (>= 3), deco = dekoratif (dilaporkan saja)
const PAIRS = [
  ['ink', 'cream', 'text'],
  ['ink', 'linen', 'text'],
  ['ink', 'alabaster', 'text'],
  ['taupe', 'cream', 'text'],
  ['taupe', 'linen', 'text'],
  ['taupe', 'alabaster', 'text'],
  ['maroon', 'cream', 'text'],
  ['maroon', 'linen', 'text'],
  ['cream', 'maroon', 'text'],
  ['cream', 'maroon-deep', 'text'],
  ['gold-soft', 'maroon', 'text'],
  ['gold-soft', 'maroon-deep', 'text'],
  ['gold-deep', 'cream', 'text'],
  // gold-deep di atas linen = 4.10:1 -> TIDAK boleh untuk teks kecil.
  // Aturan tema: teks kecil gold-deep hanya di atas cream/alabaster;
  // di atas linen hanya untuk teks besar (>= 24px, atau >= 18.67px tebal) dan batas/ikon.
  ['gold-deep', 'linen', 'large'],
  ['gold-deep', 'alabaster', 'ui'],
  ['maroon-deep', 'gold-soft', 'text'],
  ['gold', 'cream', 'deco'],
  ['gold', 'linen', 'deco'],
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
