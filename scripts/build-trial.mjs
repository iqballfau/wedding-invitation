#!/usr/bin/env node
// Build versi TRIAL (branch trial/aprilivia), tanpa dependency.
// Menyalin file publik ke dist/undangan/ agar Cloudflare Workers static assets
// menyajikan situs di https://aprilivia.iqbalfauzan.my.id/undangan
// Jalankan: node scripts/build-trial.mjs   (otomatis dipanggil oleh `wrangler deploy`)

import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
const DIST = join(ROOT, 'dist');
const BASE = 'undangan';
const OUT = join(DIST, BASE);

// Hanya file yang memang publik. scripts/, docs/, konfigurasi tidak ikut.
const PUBLIC = ['index.html', 'style.css', 'script.js', 'config.js', 'reveal.js', 'src'];

rmSync(DIST, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const p of PUBLIC) {
  const from = join(ROOT, p);
  if (!existsSync(from)) throw new Error(`Berkas publik tidak ditemukan: ${p}`);
  cpSync(from, join(OUT, p), { recursive: true, filter: (f) => !f.endsWith('.DS_Store') });
}

// Akar domain diarahkan ke /undangan.
writeFileSync(join(DIST, '_redirects'), `/ /${BASE} 302\n`);

console.log(`Build trial selesai: dist/${BASE}/ (${PUBLIC.join(', ')}) + dist/_redirects`);
