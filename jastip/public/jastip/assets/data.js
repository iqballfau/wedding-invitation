// Fungsi murni: format, keranjang, dan pesan WhatsApp. Tidak menyentuh DOM, jadi bisa diuji di Node.
export const rupiah = (n) => 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const urai = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').map(Number) : null);
export function tanggal(iso, tahun = false) {
  const t = urai(iso);
  return t ? `${t[2]} ${BULAN[t[1] - 1]}${tahun ? ' ' + t[0] : ''}` : '';
}
export function rentang(a, b) {
  const x = urai(a), y = urai(b);
  if (!x) return '';
  if (!y || a === b) return tanggal(a);
  return x[1] === y[1] ? `${x[2]}–${y[2]} ${BULAN[y[1] - 1]}` : `${tanggal(a)} – ${tanggal(b)}`;
}

/** Varian "A / B / C" menjadi pilihan. Keterangan lain (ada koma, titik dua, angka isi) tetap teks. */
export function pilihanVarian(varian) {
  if (!varian || !varian.includes(' / ') || /[,:+]/.test(varian)) return [];
  return varian.split(' / ').map((v) => v.trim()).filter(Boolean);
}

/** Boleh masuk pesanan? Saat PO dibuka hanya barang tersedia; sebelum PO, semua barang yang tampil untuk cek minat. */
export function bisaDipesan(p, info) {
  if (!p || !info || p.stok === 'habis' || info.sisaKuota < 1 || p.sisa < 1) return false;
  if (info.status === 'buka') return p.stok === 'tersedia';
  return info.status === 'minat';
}
export function labelStok(p, info) {
  if (p.stok === 'habis' || p.sisa < 1) return 'Habis';
  if (info.status === 'tutup') return 'PO ditutup';
  if (p.stok === 'tersedia') return info.status === 'buka' ? `Tersedia, sisa ${p.sisa}` : 'Tersedia';
  return 'Stok sedang dicek';
}

/** Mencocokkan isi keranjang dengan data terbaru. Mengembalikan baris siap tampil dan daftar perubahan. */
export function cocokkan(keranjang, katalog) {
  const perubahan = [], baris = [], terpakai = {};
  let total = 0, unit = 0;
  for (const k of keranjang) {
    const p = katalog.produk.find((x) => x.id === k.id);
    if (!p) { perubahan.push(`${k.nama} sudah tidak ada di katalog dan dikeluarkan.`); continue; }
    if (!bisaDipesan(p, katalog.info)) { perubahan.push(`${p.nama} tidak bisa dipesan sekarang dan dikeluarkan.`); continue; }
    const batas = Math.min(p.sisa - (terpakai[p.id] || 0), katalog.info.sisaKuota - unit);
    if (batas < 1) { perubahan.push(`Kuota ${p.nama} sudah penuh, jadi satu baris dikeluarkan.`); continue; }
    const opsi = pilihanVarian(p.varian);
    const varian = opsi.length ? (opsi.includes(k.varian) ? k.varian : opsi[0]) : '';
    if (opsi.length && k.varian !== varian) perubahan.push(`Varian ${p.nama} berubah menjadi ${varian}.`);
    const qty = Math.min(Math.max(1, Math.floor(k.qty) || 1), batas);
    if (qty < k.qty) perubahan.push(`Jumlah ${p.nama} disesuaikan menjadi ${qty} sesuai kuota.`);
    if (k.harga !== p.harga) perubahan.push(`Harga ${p.nama} berubah dari ${rupiah(k.harga)} menjadi ${rupiah(p.harga)}.`);
    terpakai[p.id] = (terpakai[p.id] || 0) + qty; unit += qty; total += p.harga * qty;
    baris.push({ id: p.id, nama: p.nama, varian, detail: k.detail || '', qty, harga: p.harga, produk: p, maks: batas });
  }
  return { baris, total, unit, perubahan };
}

export function nomorWa(teks) {
  let n = String(teks || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
  if (n.startsWith('0')) n = '62' + n.slice(1);
  else if (n.startsWith('8')) n = '62' + n;
  return /^628\d{7,11}$/.test(n) ? n : '';
}

export function nomorPesanan(waktu = new Date(), acak = Math.random) {
  const w = new Date(waktu.getTime() + 7 * 3600e3).toISOString();
  const huruf = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += huruf[Math.floor(acak() * huruf.length)];
  return `WEB-${w.slice(2, 10).replace(/-/g, '')}-${s}`;
}

const bersih = (t) => String(t || '').replace(/[*_~`]/g, '').trim();
export function pesanWa({ nomor, pembeli, baris, total, status }) {
  const l = [status === 'buka' ? '*PESANAN JASTIP SEOUL*' : '*CEK MINAT JASTIP SEOUL*', `No. ${nomor}`, '', `Nama: ${bersih(pembeli.nama)}`, `WhatsApp: ${pembeli.wa}`];
  if (pembeli.ig) l.push(`Instagram: @${bersih(pembeli.ig).replace(/^@+/, '')}`);
  baris.forEach((b, i) => {
    l.push('', `${i + 1}. ${b.nama} (${b.id.toUpperCase()})`);
    if (b.varian) l.push(`   Varian: ${b.varian}`);
    if (b.detail) l.push(`   Detail: ${bersih(b.detail)}`);
    l.push(`   ${b.qty} x ${rupiah(b.harga)} = ${rupiah(b.qty * b.harga)}${b.produk.request ? ' (contoh harga)' : ''}`);
  });
  l.push('', `*Total estimasi: ${rupiah(total)}*`, 'Belum termasuk ongkir dalam negeri.');
  if (pembeli.catatan) l.push('', `Catatan: ${bersih(pembeli.catatan)}`);
  l.push('', status === 'buka' ? 'Mohon konfirmasi stok dan harga pastinya dulu, ya.' : 'Saya berminat. Mohon kabari kalau PO sudah dibuka, ya.');
  return l.join('\n');
}
