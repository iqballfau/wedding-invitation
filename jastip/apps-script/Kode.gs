/**
 * Katalog publik Jastip Aprilivia (hanya baca).
 *
 * Mengembalikan HANYA data yang boleh dilihat pelanggan: produk, harga jual,
 * ketersediaan, jadwal, dan ketentuan. Nama, nomor, pesanan, modal, dan laba
 * tidak pernah dibaca atau dikirim. Dari Jastip_Order hanya dibaca dua kolom
 * angka (nomor produk dan jumlah) untuk menghitung sisa kuota.
 *
 * Deploy: Deploy > New deployment > Web app
 *   Execute as: Me    Who has access: Anyone
 */
var SHEET_ID = 'ISI_ID_SPREADSHEET';

function doGet() {
  var hasil;
  try {
    hasil = bacaKatalog_(SpreadsheetApp.openById(SHEET_ID), new Date());
  } catch (e) {
    console.error(e);
    hasil = { ok: false, pesan: 'Katalog belum bisa dibaca.' };
  }
  return ContentService.createTextOutput(JSON.stringify(hasil)).setMimeType(ContentService.MimeType.JSON);
}

function bacaKatalog_(ss, sekarang) {
  var TZ = 'Asia/Jakarta';
  var tgl = function (d) { return d instanceof Date ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd') : ''; };
  var teks = function (v) { return v === null || v === undefined ? '' : String(v).trim(); };
  var nama = function (n) { var r = ss.getRangeByName(n); return r ? r.getValue() : ''; };

  // Membaca tabel dan mencari kolom lewat judulnya, bukan lewat posisinya.
  var tabel = function (sheet, barisJudul, wajib) {
    var s = ss.getSheetByName(sheet);
    if (!s) throw new Error('Sheet tidak ditemukan: ' + sheet);
    var nilai = s.getRange(barisJudul, 1, Math.max(1, s.getLastRow() - barisJudul + 1), s.getLastColumn()).getValues();
    var kolom = {};
    nilai[0].forEach(function (h, i) { h = teks(h); if (h && !(h in kolom)) kolom[h] = i; });
    wajib.forEach(function (h) { if (!(h in kolom)) throw new Error('Kolom "' + h + '" tidak ada di ' + sheet); });
    return nilai.slice(1).map(function (b) {
      return function (h) { return h in kolom ? b[kolom[h]] : ''; };
    });
  };

  // --- Status PO dan jadwal
  var deadline = tgl(nama('Deadline_PO'));
  var hariIni = tgl(sekarang);
  var gerbang = teks(ss.getSheetByName('Siap_Buka_PO').getRange('A4').getValue());
  var status = deadline && hariIni > deadline ? 'tutup' : (gerbang.indexOf('BOLEH') === 0 ? 'buka' : 'minat');

  // --- Kuota: hanya nomor produk (Idx) dan jumlah yang sudah dipesan
  var sOrder = ss.getSheetByName('Jastip_Order');
  var judulOrder = sOrder.getRange(4, 1, 1, sOrder.getLastColumn()).getValues()[0].map(teks);
  var iIdx = judulOrder.indexOf('Idx'), iQty = judulOrder.indexOf('Qty Dipesan');
  if (iIdx < 0 || iQty < 0) throw new Error('Kolom kuota tidak ada di Jastip_Order');
  var idx = sOrder.getRange(5, iIdx + 1, 100, 1).getValues();
  var qty = sOrder.getRange(5, iQty + 1, 100, 1).getValues();
  var dipesan = {}, totalDipesan = 0;
  idx.forEach(function (b, i) {
    var q = Number(qty[i][0]) || 0;
    dipesan[b[0]] = (dipesan[b[0]] || 0) + q;
    totalDipesan += q;
  });
  var kuota = Number(nama('Kuota_Unit')) || 0;
  var sisaKuota = Math.max(0, kuota - totalDipesan);

  // --- Produk yang sedang ditawarkan (hasil saringan sheet Katalog_Penawaran)
  var tawaran = {}, daftarTawaran = [];
  tabel('Katalog_Penawaran', 8, ['No', 'ID', 'Produk', 'Varian', 'Harga jadi']).forEach(function (b) {
    var id = teks(b('ID'));
    if (!/^RK-\d+$/.test(id)) return;
    tawaran[id] = { urut: Number(b('No')) || 999, nama: teks(b('Produk')), varian: teks(b('Varian')) };
    daftarTawaran.push(id);
  });

  var produk = [];
  tabel('Jastip_Katalog', 4, ['Product ID', 'Product Name', 'Category', 'Brand', 'Toko', 'Product URL', 'Stok / Kuota', 'Catatan', 'Product Status', 'Selling Price']).forEach(function (b, i) {
    var id = teks(b('Product ID')), judul = teks(b('Product Name')), harga = Number(b('Selling Price'));
    if (!id || !judul || !(harga > 0)) return;
    var rk = (teks(b('Catatan')).match(/RK-\d+/) || [''])[0];
    var t = tawaran[rk];
    var st = teks(b('Product Status'));
    // AKTIF = bisa dipesan. CEK STOK = dibuka admin, stok belum pasti.
    // TAHAN hanya tampil bila sheet Katalog_Penawaran sedang menawarkannya.
    var stok = st === 'AKTIF' ? 'tersedia' : st === 'CEK STOK' ? 'cek' : st === 'HABIS' ? 'habis' : (st === 'TAHAN' && t ? 'cek' : '');
    if (!stok) return;
    var sisa = Math.min(sisaKuota, Math.max(0, (Number(b('Stok / Kuota')) || 0) - (dipesan[i + 1] || 0)));
    if (stok === 'tersedia' && sisa < 1) stok = 'habis';
    var request = /\(request\)/i.test(judul);
    var potong = judul.lastIndexOf(' - ');
    var link = teks(b('Product URL'));
    var foto = teks(b('Image URL')) || teks(b('Gambar')) || teks(b('Foto'));
    produk.push({
      id: id.toLowerCase(),
      nama: (t ? t.nama : potong > 0 ? judul.slice(0, potong) : judul).replace(/\s*\(request\)/i, ''),
      varian: t ? t.varian : potong > 0 ? judul.slice(potong + 3) : '',
      kategori: teks(b('Category')),
      brand: teks(b('Brand')),
      toko: teks(b('Toko')),
      harga: harga,
      request: request,
      stok: stok,
      sisa: sisa,
      urut: t ? t.urut : 500 + i,
      tautan: t && /^https:\/\//.test(link) ? link : '',
      gambar: /^https:\/\//.test(foto) ? foto : '',
      deskripsi: teks(b('Deskripsi')) || teks(b('Description'))
    });
  });
  produk.sort(function (a, b) { return a.urut - b.urut; });

  // --- Tanggal belanja: hanya toko dari produk yang tampil
  var dipakai = {};
  produk.forEach(function (p) { dipakai[p.toko] = true; });
  var hari = tabel('Jastip_Toko', 4, ['Toko', 'Tanggal Belanja'])
    .filter(function (b) { return dipakai[teks(b('Toko'))]; })
    .map(function (b) { return tgl(b('Tanggal Belanja')); }).filter(String).sort();

  // --- Ketentuan dan jadwal kirim dari Jastip_SOP
  var sop = ss.getSheetByName('Jastip_SOP');
  var baris = sop.getRange(1, 1, sop.getLastRow(), 3).getValues();
  var ketentuan = [], kirim = '', dalam = false;
  baris.forEach(function (b) {
    var a = teks(b[0]), j = teks(b[1]), isi = teks(b[2]);
    var k = j.match(/^Kirim lokal\s+(.+)$/i);
    if (k) kirim = k[1];
    if (/TERMS AND CONDITIONS/i.test(a)) { dalam = true; return; }
    if (dalam && !j) { dalam = false; return; }
    if (dalam && isi) ketentuan.push({ judul: j, isi: isi });
  });

  return {
    ok: true,
    dibaca: sekarang.toISOString(),
    info: {
      status: status, deadline: deadline,
      belanjaMulai: hari[0] || '', belanjaSelesai: hari[hari.length - 1] || '',
      kirim: kirim, kuota: kuota, sisaKuota: sisaKuota
    },
    produk: produk,
    ketentuan: ketentuan
  };
}
