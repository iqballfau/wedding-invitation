#!/usr/bin/env node
// Pindai sisa template/acara lama (tanpa dependency).
// Jalankan: node scripts/check-leftovers.mjs
// Keluar dengan kode 1 bila ada temuan GAGAL. PERINGATAN tidak menggagalkan.
// Catatan: hanya pola penanda, tidak ada nomor rekening/data pribadi di sini.

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
const SELF = 'scripts/check-leftovers.mjs';
const TEXT_EXT = new Set(['.html', '.css', '.js', '.mjs', '.json', '.md', '.txt', '.xml', '.webmanifest', '.svg']);
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', '.wrangler']);

// Pola sisa template lama -> GAGAL bila ditemukan.
const FAIL = [
  [/Iqbal(\s+Fauzan)?\s*(<[^>]+>\s*)*(&amp;|&|\bdan\b)\s*(<[^>]+>\s*)*Aprilivia/i, 'urutan nama lama "Iqbal & Aprilivia" (trial: Aprilivia & Iqbal)'],
  [/\bI\s*(&|&amp;)\s*A\b/, 'inisial lama "I & A" (trial: A & I)'],
  [/The Wedding of/i, 'judul lama "The Wedding of"'],
  [/24\s+Januari/i, 'tanggal lama 24 Januari'],
  [/2027-01-24/, 'tanggal lama 2027-01-24 (countdown)'],
  [/17[.:]00/, 'jam lama 17.00'],
  [/Resepsi/i, 'resepsi (acara hanya akad)'],
  [/\b(Buzz|Woody|Jessie|Slinky)\b/i, 'karakter kartun template lama'],
  [/\bRex\b/, 'karakter kartun template lama (Rex)'],
  [/Toy\s*Story/i, 'tema template lama'],
  [/\.ts-char\b|buzz-bg/, 'kelas CSS ornamen kartun'],
  [/Poppins/i, 'font lama Poppins'],
  [/\.(jago|gopay)\b/, 'kelas warna brand kartu hadiah lama'],
  [/background\.avif/, 'rujukan latar footer lama'],
  [/user-scalable\s*=\s*no/i, 'viewport memblokir zoom'],
  [/Ponyo|Nagreg|Kabupaten Bandung/i, 'lokasi akad lama (bukan di Garut)'],
  [/maps\.google\.com\/maps\?q=/, 'peta tersemat lokasi lama'],
  [/2CAge3JEioZc7xtM6/, 'link Maps lokasi lama'],
  [/undangan\.example/, 'domain placeholder'],
  [/Bank Jago|109034849444/i, 'rekening Bank Jago (dihapus di trial)'],
  [/Bagikan Undangan|shareBtn|wa\.me\//i, 'fitur Bagikan Undangan (dihapus di trial)'],
  [/maroon|--inv-/i, 'token/sebutan warna maroon lama (trial: sage & blush)'],
  [/#(5C161D|430E14|2A1215|C69C45|E0BE74|8F6A1F|F8F4EE|EFE9E0|FBF8F3|6B5B54)\b|%23(5C161D|2A1215|C69C45)/i, 'hex palet maroon/gold lama'],
  [/\b92\s+22\s+29\b|\b67\s+14\s+20\b|rgba?\(\s*92\s*,\s*22\s*,\s*29/, 'kanal RGB maroon lama'],
  [/#(F8F8F8|C8D8B8|6F8F6B|5A7756|4A6447|3F5B3C|F6C8CF|C9A27A|2D362C|4E5A4B)\b|%23(2D362C|C9A27A|000)\b/i, 'hex palet sage trial sebelumnya / hitam murni'],
  [/--color-(bg|surface|primary|primary-strong|primary-hover|primary-deep|accent|border|text|text-muted|on-primary)\b|--rgb-(bg|surface|primary|accent|border|text)\b/, 'token warna lama (sebelum palet stationery)'],
  [/undangan\.iqbalfauzan\.my\.id/, 'domain produksi (trial memakai aprilivia.iqbalfauzan.my.id/undangan)'],
];

// Perlu konfirmasi pemilik -> PERINGATAN saja (saat ini kosong).
const WARN = [];

// Berkas lama yang tidak boleh ada lagi.
const FORBIDDEN_FILES = [/(^|\/)\.DS_Store$/, /^src\/(buzz|woody|jessie|rex|slinky)\.png$/, /^src\/(img[1-5]|background)\.avif$/];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(relative(ROOT, p).split('\\').join('/'));
  }
  return out;
}

const files = walk(ROOT);
const fails = [];
const warns = [];

for (const f of files) {
  if (FORBIDDEN_FILES.some((re) => re.test(f))) fails.push(`${f}: berkas template lama masih ada`);
  if (f === SELF || !TEXT_EXT.has(extname(f).toLowerCase())) continue;
  if (f.startsWith('docs/')) continue; // dokumentasi boleh menyebut pola sebagai contoh
  const lines = readFileSync(join(ROOT, f), 'utf8').split('\n');
  lines.forEach((line, i) => {
    for (const [re, why] of FAIL) if (re.test(line)) fails.push(`${f}:${i + 1}: ${why}`);
    for (const [re, why] of WARN) if (re.test(line)) warns.push(`${f}:${i + 1}: ${why}`);
  });
}

// Aset di src/ yang tidak dirujuk lagi (PERINGATAN, untuk ditinjau sebelum dihapus).
const refText = ['index.html', 'style.css', 'script.js', 'config.js', 'reveal.js']
  .filter((f) => existsSync(join(ROOT, f)))
  .map((f) => readFileSync(join(ROOT, f), 'utf8'))
  .join('\n');
for (const f of files.filter((x) => x.startsWith('src/'))) {
  if (!refText.includes(f)) warns.push(`${f}: aset tidak dirujuk (tinjau sebelum dihapus)`);
}

if (warns.length) {
  console.log('PERINGATAN (tidak menggagalkan):');
  for (const w of warns) console.log('  - ' + w);
}
if (fails.length) {
  console.error('\nGAGAL: sisa template lama ditemukan:');
  for (const e of fails) console.error('  - ' + e);
  process.exit(1);
}
console.log(`\nBersih: tidak ada sisa template lama di ${files.length} berkas yang dipindai.`);
