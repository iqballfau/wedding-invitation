// node --test jastip/test
import test from 'node:test';
import assert from 'node:assert/strict';
import { cocokkan, pilihanVarian, bisaDipesan, nomorWa, pesanWa, rentang } from '../public/jastip/assets/data.js';

const info = { status: 'buka', sisaKuota: 5, kuota: 25 };
const p = (x) => ({ id: 'prd-001', nama: 'Stiker', varian: 'A / B', harga: 100000, stok: 'tersedia', sisa: 3, request: false, ...x });
const k = (x) => ({ id: 'prd-001', nama: 'Stiker', varian: 'A', qty: 1, harga: 100000, ...x });

test('varian: hanya daftar pilihan yang dipecah', () => {
  assert.deepEqual(pilihanVarian('A / B'), ['A', 'B']);
  assert.deepEqual(pilihanVarian('2 kartu acak, versi RIIZE / HUG'), []);
  assert.deepEqual(pilihanVarian('Biru'), []);
});
test('ketersediaan mengikuti status PO', () => {
  assert.equal(bisaDipesan(p({ stok: 'cek' }), info), false);
  assert.equal(bisaDipesan(p({ stok: 'cek' }), { ...info, status: 'minat' }), true);
  assert.equal(bisaDipesan(p(), { ...info, status: 'tutup' }), false);
  assert.equal(bisaDipesan(p(), { ...info, sisaKuota: 0 }), false);
});
test('keranjang: harga baru, kuota per barang dan kuota total', () => {
  const c = cocokkan([k({ qty: 2, harga: 90000 }), k({ varian: 'B', qty: 4 })], { info, produk: [p()] });
  assert.equal(c.unit, 3); assert.equal(c.total, 300000); assert.equal(c.perubahan.length, 2);
  assert.equal(cocokkan([k({ qty: 9 })], { info: { ...info, sisaKuota: 2 }, produk: [p({ sisa: 9 })] }).unit, 2);
  assert.equal(cocokkan([k()], { info, produk: [] }).baris.length, 0);
});
test('nomor WhatsApp', () => {
  for (const n of ['0812-3456-7890', '+62 812 3456 7890', '81234567890']) assert.equal(nomorWa(n), '6281234567890');
  for (const n of ['', '12345', '021555555']) assert.equal(nomorWa(n), '');
});
test('pesan WhatsApp', () => {
  const c = cocokkan([k({ qty: 2 })], { info, produk: [p()] });
  const m = pesanWa({ nomor: 'WEB-1', pembeli: { nama: '*Sari*', wa: '628', ig: '@@sari', catatan: '' }, baris: c.baris, total: c.total, status: 'buka' });
  assert.match(m, /PESANAN JASTIP SEOUL/); assert.match(m, /Nama: Sari\n/); assert.match(m, /@sari\n/); assert.match(m, /2 x Rp100\.000 = Rp200\.000/);
});
test('rentang tanggal', () => { assert.equal(rentang('2027-02-06', '2027-02-07'), '6–7 Februari'); assert.equal(rentang('2027-02-06', '2027-02-06'), '6 Februari'); });
