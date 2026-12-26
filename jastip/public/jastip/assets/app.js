import { rupiah, tanggal, rentang, pilihanVarian, bisaDipesan, labelStok, cocokkan, nomorWa, nomorPesanan, pesanWa } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const awal = JSON.parse($('#awal').textContent);
const isi = $('#isi');
let kat = awal.katalog, gagal = false, tunggu = null;

/* ---------- Data ---------- */
function ambil(baru = false) {
  if (tunggu && !baru) return tunggu;
  const p = fetch('/jastip/api/katalog' + (baru ? '?baru=1' : ''), { signal: AbortSignal.timeout(15000) })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((d) => { kat = d; gagal = false; return d; })
    .finally(() => { if (tunggu === p) tunggu = null; });
  return (tunggu = p);
}

/* ---------- Keranjang (tersimpan di browser) ---------- */
const KUNCI = 'jastip-keranjang', PEMBELI = 'jastip-pembeli';
const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* mode privat */ } };
let tas = baca(KUNCI, []);
if (!Array.isArray(tas)) tas = [];
const simpanTas = () => {
  tulis(KUNCI, tas);
  const n = tas.reduce((a, b) => a + b.qty, 0), i = $('#jumlah');
  i.hidden = !n; i.textContent = n;
  $('.tas').setAttribute('aria-label', n ? `Keranjang, ${n} barang` : 'Keranjang kosong');
};
const samakan = () => {
  const c = cocokkan(tas, kat);
  tas = c.baris.map(({ id, nama, varian, detail, qty, harga }) => ({ id, nama, varian, detail, qty, harga }));
  simpanTas();
  return c;
};
function kabar(t) {
  const p = $('#pesan'); p.innerHTML = t; p.classList.add('ada');
  clearTimeout(kabar.t); kabar.t = setTimeout(() => p.classList.remove('ada'), 4500);
}

/* ---------- Potongan tampilan ---------- */
const NAMA_KATEGORI = {
  'Barang cetakan': 'Kartu & stiker', 'Aksesori plastik': 'Aksesori',
  'Kuas rias (tanpa kosmetik)': 'Alat kecantikan', 'Puff rias (tanpa kosmetik)': 'Alat kecantikan', 'Aksesori rambut plastik': 'Alat kecantikan',
};
const kategori = (k) => NAMA_KATEGORI[k] || k;
const GAMBAR = {
  stiker: '<path d="M22 14h44l12 12v60H22z"/><path d="M66 14v12h12"/><path d="m50 38 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z"/>',
  kartu: '<rect x="18" y="24" width="42" height="60" rx="3" transform="rotate(-9 39 54)"/><rect x="42" y="18" width="42" height="60" rx="3" transform="rotate(7 63 48)"/><path d="m64 40 3 7 7 1-5 5 1 7-6-3-7 3 1-7-5-5 7-1z"/>',
  strap: '<path d="M50 12c-14 0-18 12-10 20l10 8 10-8c8-8 4-20-10-20Z"/><circle cx="50" cy="45" r="4"/><rect x="32" y="50" width="36" height="42" rx="3"/><rect x="38" y="56" width="24" height="30"/>',
  stand: '<path d="M30 78V24a8 8 0 0 1 8-8h24a8 8 0 0 1 8 8v54"/><path d="M18 78h64v8H18z"/><circle cx="50" cy="38" r="8"/><path d="M36 66c0-16 28-16 28 0"/>',
  album: '<rect x="16" y="20" width="52" height="60"/><path d="M24 20v60"/><path d="M68 28a22 22 0 1 1 0 44"/><circle cx="72" cy="50" r="5"/>',
  kuas: '<path d="M44 52h12v32a6 6 0 0 1-12 0z"/><path d="M42 40h16v12H42z"/><path d="M42 40c-6-12 0-22 8-28 8 6 14 16 8 28"/>',
  puff: '<path d="M50 18c10 0 32 36 30 48-2 14-58 14-60 0-2-12 20-48 30-48Z"/><path d="M36 62c8 5 20 5 28 0"/>',
  jepit: '<path d="M18 60c4-24 18-34 32-34s28 10 32 34"/><path d="M18 60h64M26 60v14M38 60v16M50 60v16M62 60v16M74 60v14"/><circle cx="50" cy="26" r="6"/>',
  memo: '<path d="M24 20h52v46L62 82H24z"/><path d="M76 66H62v16M34 34h32M34 46h32M34 58h18"/>',
};
const jenis = (p) => {
  const t = (p.nama + ' ' + p.kategori).toLowerCase();
  return /kuas/.test(t) ? 'kuas' : /puff/.test(t) ? 'puff' : /rambut/.test(t) ? 'jepit' : /album/.test(t) ? 'album' : /memo|stationery/.test(t) ? 'memo' : /sticker|stiker/.test(t) ? 'stiker' : /strap/.test(t) ? 'strap' : /stand/.test(t) ? 'stand' : 'kartu';
};
const label = (n) => (n.match(/^(KPop Demon Hunters|THE BOYZ|Mark Lee|Daiso Korea)/) || [n.split(' ')[0]])[0];
const foto = (p, besar) => p.gambar
  ? `<img src="${e(p.gambar)}" alt="${e(p.nama)}" width="800" height="1000" ${besar ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
  : `<div class="ubin u${[...p.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 4}"><span>${e(label(p.nama))}</span><svg viewBox="0 0 100 100" aria-hidden="true">${GAMBAR[jenis(p)]}</svg></div>`;
const harga = (p) => `${p.request ? '<small>contoh</small> ' : ''}${rupiah(p.harga)}`;

const kartu = (p) => `<li class="kartu${bisaDipesan(p, kat.info) ? '' : ' mati'}"><a href="/jastip/produk/${p.id}" data-r>
  <div class="foto">${foto(p)}</div>
  <p class="jen">${e(kategori(p.kategori))}</p><h3>${e(p.nama)}</h3>
  <p class="hrg">${harga(p)}</p><p class="stk s-${p.stok}">${e(labelStok(p, kat.info))}</p></a></li>`;
const rak = (daftar) => `<ul class="rak">${daftar.map(kartu).join('')}</ul>`;

function rute(i) {
  const lewat = { buka: 0, minat: 0, tutup: 1 }[i.status];
  const titik = [
    i.deadline && [tanggal(i.deadline), i.status === 'tutup' ? 'PO sudah ditutup' : 'Batas akhir pesan'],
    i.belanjaMulai && [rentang(i.belanjaMulai, i.belanjaSelesai), 'Belanja di Seoul'],
    i.kirim && [i.kirim.replace(/\bFeb\b/, 'Februari').replace(/\bJan\b/, 'Januari').replace(/\bMar\b/, 'Maret'), 'Kirim dari Indonesia'],
  ].filter(Boolean);
  return `<ol class="rute" aria-label="Jadwal jastip">${titik.map((t, n) => `<li${n < lewat ? ' class="lewat"' : ''}><b>${e(t[0])}</b><span>${t[1]}</span></li>`).join('')}</ol>`;
}
const BAR = {
  buka: (i) => `PO dibuka sampai ${tanggal(i.deadline, true)}. Sisa kuota ${i.sisaKuota} dari ${i.kuota} barang.`,
  minat: () => 'PO belum dibuka. Kirim minat dulu, belum perlu bayar.',
  tutup: () => 'PO periode ini sudah ditutup. Terima kasih sudah menitip.',
};
const STATUS_HERO = {
  buka: (i) => `Merchandise K-pop resmi dan alat kecantikan Korea, dibeli langsung di toko. Kuotanya ${i.kuota} barang saja, jadi bagasi dan perhatian kami cukup untuk semuanya.`,
  minat: (i) => `Merchandise K-pop resmi dan alat kecantikan Korea, dibeli langsung di toko. Sekarang kami sedang mengecek stok; pilih barang yang kamu mau dan kami kabari saat PO dibuka. Kuotanya ${i.kuota} barang.`,
  tutup: () => 'Merchandise K-pop resmi dan alat kecantikan Korea, dibeli langsung di toko. Pemesanan periode ini sudah selesai; katalog masih bisa dilihat.',
};
const LANGKAH = {
  buka: [['Pilih barang', 'Tentukan varian dan jumlah, lalu masukkan ke keranjang.'], ['Kirim lewat WhatsApp', 'Isi nama dan nomor. Pesan pesanan tersusun otomatis; kamu tinggal menekan kirim.'], ['Tunggu konfirmasi', 'Kami memastikan stok dan harga pastinya. Pembayaran dilakukan setelah itu.'], ['Terima barang', 'Kami belanja di Seoul, mengirim foto barang, lalu mengirim paketnya dari Indonesia.']],
};
LANGKAH.minat = [['Pilih barang', 'Tentukan varian dan jumlah, lalu masukkan ke keranjang.'], ['Kirim minat lewat WhatsApp', 'Isi nama dan nomor. Pesannya tersusun otomatis. Belum perlu bayar.'], ['Kami kabari saat PO dibuka', 'Stok dan harga pasti dikonfirmasi dulu, baru kamu memutuskan jadi atau tidak.'], ['Terima barang', 'Kami belanja di Seoul, mengirim foto barang, lalu mengirim paketnya dari Indonesia.']];
LANGKAH.tutup = LANGKAH.buka;

const tunggui = `<div class="muat" aria-busy="true"><p>Mengambil katalog terbaru…</p><ul class="rak">${'<li class="kartu"><div class="foto"></div><i></i><i></i></li>'.repeat(4)}</ul></div>`;
const galat = `<section class="kosong"><h1>Katalog belum bisa dimuat</h1><p>Data belum terbaca dari sumbernya. Isi keranjangmu tetap aman.</p><button class="tbl" data-ulang>Coba lagi</button></section>`;

/* ---------- Halaman ---------- */
let saring = { q: '', k: '', u: 'pilihan' };

function beranda() {
  const i = kat.info, siap = kat.produk.filter((p) => bisaDipesan(p, i)), unggul = (siap.length ? siap : kat.produk).slice(0, 4);
  const lain = kat.produk.filter((p) => !unggul.includes(p)).slice(0, 4);
  const jum = {}; kat.produk.forEach((p) => { const k = kategori(p.kategori); jum[k] = (jum[k] || 0) + 1; });
  return `<section class="hero"><h1>Titip belanja<br>dari Seoul</h1><p>${STATUS_HERO[i.status](i)}</p><a class="tbl" href="/jastip/katalog" data-r>Lihat Katalog</a>${rute(i)}</section>
  ${unggul.length ? `<section><div class="jdl"><h2>Pilihan kami</h2><a href="/jastip/katalog" data-r>Semua barang</a></div>${rak(unggul)}</section>
  <section class="kat"><h2>Kategori</h2><ul>${Object.entries(jum).map(([k, n]) => `<li><a href="/jastip/katalog?kategori=${encodeURIComponent(k)}" data-r><span>${e(k)}</span><i>${n}</i></a></li>`).join('')}</ul></section>
  ${lain.length ? `<section><div class="jdl"><h2>Di katalog juga ada</h2></div>${rak(lain)}</section>` : ''}` : '<section class="kosong"><h2>Katalog sedang disiapkan</h2><p>Belum ada barang yang ditawarkan. Coba lihat lagi nanti.</p></section>'}
  <section class="cara" id="cara"><h2>Cara pesan</h2><ol>${LANGKAH[i.status].map((l) => `<li><h3>${l[0]}</h3><p>${l[1]}</p></li>`).join('')}</ol></section>
  ${kat.ketentuan.length ? `<section class="tanya" id="tanya"><h2>Ketentuan dan FAQ</h2>${kat.ketentuan.map((t) => `<details><summary>${e(t.judul)}</summary><p>${e(t.isi)}</p></details>`).join('')}</section>` : ''}`;
}

function daftarHasil() {
  const q = saring.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const h = kat.produk.filter((p) => (!saring.k || kategori(p.kategori) === saring.k) && q.every((w) => `${p.nama} ${p.varian} ${p.brand} ${kategori(p.kategori)} ${p.toko}`.toLowerCase().includes(w)));
  const urut = { murah: (a, b) => a.harga - b.harga, mahal: (a, b) => b.harga - a.harga, nama: (a, b) => a.nama.localeCompare(b.nama) }[saring.u];
  if (urut) h.sort(urut);
  h.sort((a, b) => bisaDipesan(b, kat.info) - bisaDipesan(a, kat.info));
  return h.length ? `<p class="jml">${h.length} barang</p>${rak(h)}` : `<div class="kosong"><h2>Tidak ada yang cocok</h2><p>Coba kata lain, misalnya nama grup, atau hapus saringannya.</p><button class="tbl garis" data-hapus>Hapus saringan</button></div>`;
}
function katalogHlm() {
  const ks = [...new Set(kat.produk.map((p) => kategori(p.kategori)))];
  saring.k = kategori(saring.k);
  if (!ks.includes(saring.k)) saring.k = '';
  return `<section class="ktl"><h1>Katalog</h1><p class="ket">Harga perkiraan, sudah termasuk estimasi pajak impor dan fee. Belum termasuk ongkir dalam negeri.</p>
  <div class="alat"><label class="cari"><span class="sr">Cari barang</span><input type="search" id="q" placeholder="Cari grup atau barang" value="${e(saring.q)}" enterkeyhint="search"></label>
  <label class="urut"><span class="sr">Urutkan</span><select id="u">${[['pilihan', 'Pilihan kami'], ['murah', 'Harga terendah'], ['mahal', 'Harga tertinggi'], ['nama', 'Nama A–Z']].map(([v, t]) => `<option value="${v}"${v === saring.u ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
  <div class="pil" role="group" aria-label="Kategori">${['', ...ks].map((k) => `<button type="button" data-k="${e(k)}" aria-pressed="${k === saring.k}">${k ? e(k) : 'Semua'}</button>`).join('')}</div>
  <div id="hasil" aria-live="polite">${daftarHasil()}</div></section>`;
}

const pengatur = (n, maks, label) => `<div class="atur" role="group" aria-label="${label}"><button type="button" data-q="-1" aria-label="Kurangi"${n <= 1 ? ' disabled' : ''}>−</button><output>${n}</output><button type="button" data-q="1" aria-label="Tambah"${n >= maks ? ' disabled' : ''}>+</button></div>`;

function produkHlm(id) {
  const p = kat.produk.find((x) => x.id === id);
  if (!p) return `<section class="kosong"><h1>Barang ini tidak ada di katalog</h1><p>Mungkin sudah tidak ditawarkan. Barang lain masih bisa kamu lihat.</p><a class="tbl" href="/jastip/katalog" data-r>Lihat Katalog</a></section>`;
  const i = kat.info, opsi = pilihanVarian(p.varian), bisa = bisaDipesan(p, i), maks = Math.min(p.sisa, i.sisaKuota);
  const lain = kat.produk.filter((x) => x.id !== p.id && kategori(x.kategori) === kategori(p.kategori)).slice(0, 4);
  return `<article class="prd"><a class="balik" href="/jastip/katalog" data-r>Katalog</a><div class="prd-g"><div class="foto">${foto(p, true)}</div>
  <form id="beli" data-id="${p.id}" data-maks="${maks}"><p class="jen">${e(kategori(p.kategori))}</p><h1>${e(p.nama)}</h1><p class="hrg">${harga(p)}</p>
  <p class="ket">${p.request ? 'Harga akhirnya mengikuti harga barang yang kamu cari di toko, dan kami konfirmasi dulu.' : 'Harga perkiraan, sudah termasuk estimasi pajak impor dan fee.'}</p>
  <p class="stk s-${p.stok}">${e(labelStok(p, i))}</p>
  ${p.deskripsi ? `<p class="desk">${e(p.deskripsi)}</p>` : ''}
  ${opsi.length ? `<fieldset class="opsi"><legend>Varian</legend>${opsi.map((o, n) => `<label><input type="radio" name="varian" value="${e(o)}"${n ? '' : ' checked'}><span>${e(o)}</span></label>`).join('')}</fieldset>` : ''}
  ${!opsi.length && p.varian.includes(' / ') ? `<label class="isian"><span>Versi yang kamu mau <i>opsional</i></span><input name="detail" maxlength="160" placeholder="${e(p.varian)}"></label>` : ''}
  ${p.request ? `<label class="isian"><span>Barang yang dicari</span><input name="detail" maxlength="160" required placeholder="Grup, member, dan versi"></label>` : ''}
  ${bisa ? `<div class="beli"><div id="atur">${pengatur(1, maks, 'Jumlah')}</div><button class="tbl" type="submit">Masukkan Keranjang</button></div>` : `<p class="tahan">${i.status === 'tutup' ? 'PO periode ini sudah ditutup.' : p.stok === 'habis' || p.sisa < 1 ? 'Barang ini sedang habis.' : 'Stoknya masih kami cek, jadi belum bisa dipesan.'}</p>`}
  <dl>${[!opsi.length && p.varian && ['Isi', p.varian], p.brand && ['Merek', p.brand], p.toko && ['Dibeli di', p.toko]].filter(Boolean).map(([a, b]) => `<div><dt>${a}</dt><dd>${e(b)}</dd></div>`).join('')}</dl>
  ${p.tautan ? `<a class="luar" href="${e(p.tautan)}" target="_blank" rel="noopener nofollow">Lihat foto dan detail di situs toko</a>` : ''}
  <button class="luar" type="button" data-bagi>Bagikan barang ini</button></form></div>
  ${lain.length ? `<section><div class="jdl"><h2>Sejenis</h2></div>${rak(lain)}</section>` : ''}</article>`;
}

const kosongTas = `<section class="kosong"><h1>Keranjangmu masih kosong</h1><p>Pilih barang dari katalog, lalu kirim lewat WhatsApp.</p><a class="tbl" href="/jastip/katalog" data-r>Lihat Katalog</a></section>`;
const catat = (l) => (l.length ? `<ul class="ubah" role="alert">${l.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : '');

function keranjangHlm(perubahan = []) {
  const c = samakan(), ubah = [...perubahan, ...c.perubahan];
  if (!c.baris.length) return catat(ubah) + kosongTas;
  return `<section class="krj"><h1>Keranjang</h1>${catat(ubah)}<ul class="isi">${c.baris.map((b, n) => { const o = pilihanVarian(b.produk.varian); return `<li data-n="${n}" data-maks="${b.maks}"><a class="foto" href="/jastip/produk/${b.id}" data-r tabindex="-1" aria-hidden="true">${foto(b.produk)}</a><div><h2><a href="/jastip/produk/${b.id}" data-r>${e(b.nama)}</a></h2>
  ${o.length ? `<label class="pilih"><span class="sr">Varian ${e(b.nama)}</span><select data-var>${o.map((v) => `<option${v === b.varian ? ' selected' : ''}>${e(v)}</option>`).join('')}</select></label>` : ''}${b.detail ? `<p class="ket">${e(b.detail)}</p>` : ''}
  <div class="brs">${pengatur(b.qty, b.maks, `Jumlah ${e(b.nama)}`)}<b>${rupiah(b.harga * b.qty)}</b></div><button type="button" class="buang" data-buang>Hapus<span class="sr"> ${e(b.nama)}</span></button></div></li>`; }).join('')}</ul>
  <div class="tot"><p><span>Subtotal, ${c.unit} barang</span><span>${rupiah(c.total)}</span></p><p><span>Ongkir dalam negeri</span><span>dihitung nanti</span></p><p class="b"><span>Total estimasi</span><span>${rupiah(c.total)}</span></p><a class="tbl" href="/jastip/checkout" data-r>Lanjut isi data</a></div></section>`;
}

function checkoutHlm(perubahan = []) {
  const c = samakan(), ubah = [...perubahan, ...c.perubahan];
  if (!c.baris.length) return catat(ubah) + kosongTas;
  const b = baca(PEMBELI, {}), pesan = kat.info.status === 'buka';
  return `<section class="cko"><h1>${pesan ? 'Kirim pesanan' : 'Kirim minat'}</h1><div id="ubah">${catat(ubah)}</div><div class="cko-g"><form id="kirim" novalidate>
  <label class="isian"><span>Nama</span><input name="nama" autocomplete="name" maxlength="60" required value="${e(b.nama)}"><em></em></label>
  <label class="isian"><span>Nomor WhatsApp</span><input name="wa" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required placeholder="0812 3456 7890" value="${e(b.wa)}"><em></em></label>
  <label class="isian"><span>Instagram <i>opsional</i></span><input name="ig" maxlength="40" autocapitalize="none" placeholder="@namakamu" value="${e(b.ig)}"></label>
  <label class="isian"><span>Catatan <i>opsional</i></span><textarea name="catatan" rows="3" maxlength="400"></textarea></label>
  <button class="tbl" type="submit">${awal.wa ? (pesan ? 'Pesan Sekarang via WhatsApp' : 'Kirim Minat via WhatsApp') : 'Salin Pesan'}</button>
  <p class="ket">${awal.wa ? 'WhatsApp akan terbuka dengan pesan yang sudah tersusun.' : 'Pesan disalin, lalu kirim ke admin Aprilivia lewat chat.'} ${pesan ? 'Pesanan baru berlaku setelah kami konfirmasi.' : 'Ini belum pesanan dan belum ada pembayaran.'}</p></form>
  <aside><h2>Ringkasan</h2><ul>${c.baris.map((x) => `<li><span>${e(x.nama)}<small>${[x.varian, x.detail].filter(Boolean).map(e).join(', ')}${x.varian || x.detail ? ', ' : ''}${x.qty} × ${rupiah(x.harga)}</small></span><b>${rupiah(x.harga * x.qty)}</b></li>`).join('')}</ul><p class="b"><span>Total estimasi</span><span>${rupiah(c.total)}</span></p><p class="ket">Belum termasuk ongkir dalam negeri.</p></aside></div></section>`;
}

/* ---------- Rute dan gambar ulang ---------- */
const JUDUL = { katalog: 'Katalog', keranjang: 'Keranjang', checkout: 'Kirim pesanan' };
function gambar(perubahan) {
  const [, , hal = '', id = ''] = location.pathname.split('/');
  if (!kat) { isi.innerHTML = gagal ? galat : tunggui; return; }
  const i = kat.info, bar = $('#bar');
  bar.hidden = false; bar.textContent = BAR[i.status](i);
  const peta = { '': beranda, katalog: katalogHlm, produk: () => produkHlm(id), keranjang: () => keranjangHlm(perubahan), checkout: () => checkoutHlm(perubahan) };
  isi.innerHTML = peta[hal] ? peta[hal]() : `<section class="kosong"><h1>Halaman tidak ditemukan</h1><p>Alamatnya mungkin salah ketik.</p><a class="tbl" href="/jastip" data-r>Ke halaman utama</a></section>`;
  const p = hal === 'produk' && kat.produk.find((x) => x.id === id);
  document.title = `${p ? p.nama + ' | ' : JUDUL[hal] ? JUDUL[hal] + ' | ' : ''}Jastip Seoul Aprilivia`;
  document.body.dataset.hal = hal || 'beranda';
  const w = kat.dibaca && new Date(kat.dibaca);
  $('#kaki').innerHTML = `<p class="merek"><b>Aprilivia</b><span>Jastip Seoul</span></p><p>Titipan dibeli langsung di toko di Seoul dan dilaporkan ke bea cukai sesuai aturan. Alat kecantikan dijual tanpa isi kosmetik. Skincare, makanan, dan boneka tidak kami terima karena butuh izin.</p><p class="kcl">${w ? `Data katalog per ${w.toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })} WIB.${kat.basi ? ' Pembaruan terakhir gagal, jadi data ini mungkin sedikit tertinggal.' : ''}` : ''}</p>`;
}
function bacaAlamat() {
  if (location.pathname.endsWith('/katalog')) {
    const s = new URLSearchParams(location.search);
    saring = { q: s.get('q') || '', k: s.get('kategori') || '', u: s.get('urut') || 'pilihan' };
  }
}
function gulir() {
  const t = location.hash && document.getElementById(location.hash.slice(1));
  if (t) t.scrollIntoView(); else scrollTo(0, 0);
}
function pergi(url) {
  history.pushState(null, '', url); bacaAlamat(); gambar(); gulir();
  if (!location.hash) isi.focus({ preventScroll: true });
}
addEventListener('popstate', () => { bacaAlamat(); gambar(); });

document.addEventListener('click', async (ev) => {
  const a = ev.target.closest('a[data-r]');
  if (a && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && ev.button === 0) { ev.preventDefault(); return pergi(a.href); }
  const t = ev.target.closest('button');
  if (!t) return;
  if (t.dataset.k !== undefined) { saring.k = t.dataset.k; document.querySelectorAll('[data-k]').forEach((x) => x.setAttribute('aria-pressed', x === t)); terapkan(); }
  else if ('hapus' in t.dataset) { saring = { q: '', k: '', u: saring.u }; alamat(); gambar(); }
  else if ('ulang' in t.dataset) { gagal = false; gambar(); muat(); }
  else if (t.dataset.q) ubahJumlah(t);
  else if ('buang' in t.dataset) { tas.splice(+t.closest('li').dataset.n, 1); simpanTas(); gambar(); }
  else if ('kosongkan' in t.dataset) { tas = []; simpanTas(); pergi('/jastip'); }
  else if ('bagi' in t.dataset) {
    const d = { title: document.title, url: location.origin + location.pathname };
    try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); kabar('Tautan disalin.'); } } catch { /* dibatalkan */ }
  }
});
function ubahJumlah(t) {
  const li = t.closest('li[data-n]');
  if (li) { const n = +li.dataset.n, q = +t.dataset.q; tas[n].qty = Math.min(Math.max(1, tas[n].qty + q), +li.dataset.maks); simpanTas(); gambar(); $(`li[data-n="${n}"] [data-q="${q}"]:not(:disabled)`)?.focus(); return; }
  const f = $('#beli'), n = Math.min(Math.max(1, +$('output', f).textContent + +t.dataset.q), +f.dataset.maks);
  $('#atur').innerHTML = pengatur(n, +f.dataset.maks, 'Jumlah'); $(`#atur [data-q="${t.dataset.q}"]:not(:disabled)`)?.focus();
}
function alamat() {
  const s = new URLSearchParams();
  if (saring.q.trim()) s.set('q', saring.q.trim());
  if (saring.k) s.set('kategori', saring.k);
  if (saring.u !== 'pilihan') s.set('urut', saring.u);
  history.replaceState(null, '', '/jastip/katalog' + (s.size ? '?' + s : ''));
}
function terapkan() { alamat(); $('#hasil').innerHTML = daftarHasil(); }
document.addEventListener('input', (ev) => { if (ev.target.getAttribute('aria-invalid') === 'true') { ev.target.setAttribute('aria-invalid', 'false'); ev.target.parentNode.querySelector('em').textContent = ''; } if (ev.target.id === 'q') { saring.q = ev.target.value; terapkan(); } });
document.addEventListener('change', (ev) => {
  if (ev.target.id === 'u') { saring.u = ev.target.value; terapkan(); }
  else if ('var' in ev.target.dataset) {
    const n = +ev.target.closest('li').dataset.n, v = ev.target.value;
    const kembar = tas.findIndex((x, j) => j !== n && x.id === tas[n].id && x.varian === v && x.detail === tas[n].detail);
    if (kembar >= 0) { tas[kembar].qty += tas[n].qty; tas.splice(n, 1); } else tas[n].varian = v;
    simpanTas(); gambar();
  }
});

document.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  if (f.id === 'beli') {
    const p = kat.produk.find((x) => x.id === f.dataset.id), varian = f.elements.varian?.value || '', detail = f.elements.detail?.value.trim() || '', qty = +$('output', f).textContent;
    const ada = tas.find((x) => x.id === p.id && x.varian === varian && x.detail === detail), punya = tas.filter((x) => x.id === p.id).reduce((a, b) => a + b.qty, 0);
    const muatan = Math.min(qty, +f.dataset.maks - punya);
    if (muatan < 1) return kabar('Jumlah maksimal barang ini sudah ada di keranjang. <a href="/jastip/keranjang" data-r>Buka keranjang</a>');
    if (ada) ada.qty += muatan; else tas.push({ id: p.id, nama: p.nama, varian, detail, qty: muatan, harga: p.harga });
    simpanTas(); kabar(`${muatan} barang masuk keranjang. <a href="/jastip/keranjang" data-r>Buka keranjang</a>`);
  } else if (f.id === 'kirim') kirim(f);
});

async function kirim(f) {
  const d = Object.fromEntries(new FormData(f)), wa = nomorWa(d.wa);
  const salah = { nama: d.nama.trim().length < 2 && 'Isi namamu dulu.', wa: !wa && 'Nomornya belum benar. Contoh: 0812 3456 7890.' };
  for (const k of ['nama', 'wa']) { const x = f.elements[k]; x.setAttribute('aria-invalid', !!salah[k]); x.parentNode.querySelector('em').textContent = salah[k] || ''; }
  const s = ['nama', 'wa'].find((k) => salah[k]);
  if (s) return f.elements[s].focus();
  tulis(PEMBELI, { nama: d.nama.trim(), wa: d.wa.trim(), ig: d.ig.trim() });
  const t = f.querySelector('.tbl'), teks = t.textContent;
  t.disabled = true; t.textContent = 'Mengecek harga dan stok…';
  try { await ambil(true); } catch { t.disabled = false; t.textContent = teks; return kabar('Harga dan stok terbaru belum bisa dicek. Coba lagi sebentar.'); }
  if (kat.basi) { t.disabled = false; t.textContent = teks; return kabar('Harga dan stok terbaru belum bisa dicek. Coba lagi sebentar.'); }
  const c = cocokkan(tas, kat);
  if (c.perubahan.length || !c.baris.length) { const cat = d.catatan; samakan(); gambar(c.perubahan); const n = $('#kirim [name=catatan]'); if (n) n.value = cat; scrollTo(0, 0); return; }
  const nomor = nomorPesanan(), pesan = pesanWa({ nomor, pembeli: { nama: d.nama, wa, ig: d.ig.trim(), catatan: d.catatan.trim() }, baris: c.baris, total: c.total, status: kat.info.status });
  let salin = true;
  if (!awal.wa) { try { await navigator.clipboard.writeText(pesan); } catch { salin = false; } }
  const url = awal.wa && `https://wa.me/${awal.wa}?text=${encodeURIComponent(pesan)}`;
  isi.innerHTML = `<section class="usai"><h1>${url ? 'Tinggal tekan kirim di WhatsApp' : salin ? 'Pesan sudah disalin' : 'Salin pesan ini'}</h1><p>${kat.info.status === 'buka' ? 'Pesananmu belum tercatat sebelum pesannya terkirim dan kami balas.' : 'Minatmu baru kami terima setelah pesannya terkirim. Belum ada yang perlu dibayar.'}</p><p>Nomor: <b>${nomor}</b></p><pre tabindex="0">${e(pesan)}</pre><div class="dua">${url ? `<a class="tbl" href="${e(url)}">Buka WhatsApp lagi</a>` : ''}<button class="tbl garis" type="button" data-kosongkan>Selesai, kosongkan keranjang</button></div></section>`;
  scrollTo(0, 0); isi.focus({ preventScroll: true });
  if (url) location.href = url;
}

/* ---------- Mulai ---------- */
async function muat() {
  const punya = !!kat;
  try { await ambil(); } catch { if (!kat) gagal = true; }
  // Jangan menimpa formulir yang sedang diisi.
  if (!punya || !document.activeElement?.matches('input,textarea,select')) { if (!$('.usai')) { const y = scrollY; gambar(); if (punya) scrollTo(0, y); else gulir(); } }
}
bacaAlamat(); simpanTas(); gambar(); if (kat) gulir();
if (!kat || Date.now() - (kat.disimpan || 0) > 60e3 || kat.basi) muat();
let terakhir = Date.now();
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - terakhir > 120e3 && !location.pathname.endsWith('/checkout') && !$('#beli')) { terakhir = Date.now(); muat(); } });
