import shell from './shell.html';

const SEGAR = 60; // detik: di bawah ini langsung pakai cache
const LAYAK = 600; // detik: masih ditampilkan sambil diperbarui di belakang
const SIMPAN = 7 * 86400; // cadangan bila Google Sheets tidak bisa dibuka
const RUTE = /^\/jastip(?:\/(?:custom|katalog|keranjang|checkout|produk\/([a-z0-9-]+)))?$/;

const kunci = (url) => new Request(new URL('/jastip/__katalog', url).toString());

/** Satu-satunya tempat yang mengambil, memeriksa, dan merapikan data spreadsheet. */
export function rapikan(d) {
  if (!d || d.ok !== true || !Array.isArray(d.produk) || !d.info) throw new Error('Format data tidak dikenal');
  const s = (v, n = 300) => (typeof v === 'string' ? v.slice(0, n) : '');
  const produk = d.produk
    .filter((p) => p && /^[a-z0-9-]+$/.test(p.id) && p.nama && p.harga > 0 && !/^titipan custom/i.test(p.nama)) // baris custom hanya untuk pencatatan admin
    .map((p) => ({
      id: p.id, nama: s(p.nama), varian: s(p.varian), kategori: s(p.kategori), brand: s(p.brand), toko: s(p.toko),
      harga: Math.round(p.harga), request: p.request === true,
      stok: ['tersedia', 'cek', 'habis'].includes(p.stok) ? p.stok : 'habis',
      sisa: Math.max(0, Math.floor(Number(p.sisa) || 0)),
      tautan: /^https:\/\//.test(p.tautan) ? p.tautan : '', gambar: /^https:\/\//.test(p.gambar) ? p.gambar : '',
      deskripsi: s(p.deskripsi, 2000),
    }));
  const i = d.info;
  return {
    ok: true, dibaca: s(d.dibaca),
    info: {
      status: ['buka', 'minat', 'tutup'].includes(i.status) ? i.status : 'tutup',
      deadline: s(i.deadline), belanjaMulai: s(i.belanjaMulai), belanjaSelesai: s(i.belanjaSelesai), kirim: s(i.kirim),
      kuota: Number(i.kuota) || 0, sisaKuota: Number(i.sisaKuota) || 0,
    },
    produk,
    ketentuan: (Array.isArray(d.ketentuan) ? d.ketentuan : []).map((k) => ({ judul: s(k.judul), isi: s(k.isi, 1000) })),
  };
}

async function ambilSheet(env) {
  if (!env.SHEET_API_URL) throw new Error('SHEET_API_URL belum diisi');
  const r = await fetch(env.SHEET_API_URL, { redirect: 'follow', signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`Spreadsheet menjawab ${r.status}`);
  return rapikan(await r.json());
}

async function perbarui(env, url) {
  const data = await ambilSheet(env);
  data.disimpan = Date.now();
  await caches.default.put(kunci(url), new Response(JSON.stringify(data), {
    headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${SIMPAN}` },
  }));
  return data;
}

async function katalog(env, ctx, url, { baru = false, cepat = false } = {}) {
  const simpanan = await caches.default.match(kunci(url));
  const lama = simpanan ? await simpanan.json() : null;
  const umur = lama ? (Date.now() - lama.disimpan) / 1000 : Infinity;
  if (umur < (baru ? 10 : SEGAR)) return lama;
  const proses = perbarui(env, url);
  if (!baru && umur < LAYAK) {
    ctx.waitUntil(proses.catch((e) => console.error(e.message)));
    return lama;
  }
  if (cepat) {
    // Halaman HTML tidak menunggu spreadsheet lama-lama; browser mengambil sisanya.
    ctx.waitUntil(proses.catch((e) => console.error(e.message)));
    return Promise.race([proses.catch(() => lama && { ...lama, basi: true }), new Promise((ok) => setTimeout(ok, cepat, null))]);
  }
  try {
    return await proses;
  } catch (e) {
    console.error(e.message);
    if (lama) return { ...lama, basi: true };
    throw e;
  }
}

const KEAMANAN = {
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin',
};
const rupiah = (n) => 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const aman = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function halaman(url, env, data, produk, status) {
  const asal = 'https://aprilivia.iqbalfauzan.my.id';
  const judul = produk ? `${produk.nama} | Jastip Seoul Aprilivia` : status === 404 ? 'Halaman tidak ditemukan | Jastip Seoul Aprilivia' : url.pathname === '/jastip/custom' ? 'Titip custom dari Seoul | Jastip Seoul Aprilivia' : 'Jastip Seoul Aprilivia | Titip belanja dari Korea';
  const isi = produk
    ? `${produk.request ? 'Contoh harga' : 'Perkiraan harga'} ${rupiah(produk.harga)}, sudah termasuk estimasi pajak impor dan fee. Dibeli langsung di ${produk.toko}.`
    : 'Punya barang incaran di Korea? Kirim link atau fotonya. Kami cek stok, izin, dan harganya dulu, lalu kami cari saat di Seoul.';
  const ganti = {
    JUDUL: aman(judul), DESKRIPSI: aman(isi), URL: aman(asal + url.pathname),
    GAMBAR: aman((produk && produk.gambar) || `${asal}/jastip/assets/og.jpg`),
    ROBOTS: status === 404 || /keranjang|checkout/.test(url.pathname) ? 'noindex' : 'index,follow',
    DATA: JSON.stringify({ wa: /^\d{9,15}$/.test(env.WA_NUMBER || '') ? env.WA_NUMBER : '', katalog: data || null }).replace(/</g, '\\u003c'),
  };
  return new Response(shell.replace(/%%([A-Z]+)%%/g, (_, k) => ganti[k]), {
    status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', ...KEAMANAN },
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });

    if (url.pathname === '/jastip/api/katalog') {
      try {
        const data = await katalog(env, ctx, url, { baru: url.searchParams.has('baru') });
        return Response.json(data, { headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
      } catch {
        return Response.json({ ok: false }, { status: 503, headers: { 'cache-control': 'no-store' } });
      }
    }
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
      url.pathname = url.pathname.replace(/\/+$/, '');
      return Response.redirect(url.toString(), 301);
    }
    const cocok = url.pathname.match(RUTE);
    const idProduk = cocok && cocok[1];
    const data = cocok ? await katalog(env, ctx, url, { cepat: idProduk ? 4000 : 800 }).catch(() => null) : null;
    const produk = idProduk && data ? data.produk.find((p) => p.id === idProduk) : null;
    return halaman(url, env, data, produk, !cocok || (idProduk && data && !produk) ? 404 : 200);
  },
};
