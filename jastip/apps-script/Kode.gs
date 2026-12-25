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
    hasil = bacaKatalog_(ambil_, new Date());
  } catch (e) {
    console.error(e);
    hasil = { ok: false, pesan: 'Katalog belum bisa dibaca.' };
  }
  return ContentService.createTextOutput(JSON.stringify(hasil)).setMimeType(ContentService.MimeType.JSON);
}

/** Membaca beberapa rentang sekaligus lewat Sheets API (cukup izin hanya baca). */
function ambil_(rentang) {
  return Sheets.Spreadsheets.Values.batchGet(SHEET_ID, {
    ranges: rentang, valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER'
  }).valueRanges.map(function (r) { return r.values || []; });
}

function bacaKatalog_(ambil, sekarang) {
  var TZ = 'Asia/Jakarta';
  // Tanggal dari Sheets API berupa nomor urut hari sejak 30 Desember 1899.
  var tgl = function (n) { return typeof n === 'number' && n > 0 ? new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 864e5).toISOString().slice(0, 10) : ''; };
  var teks = function (v) { return v === null || v === undefined ? '' : String(v).trim(); };
  var kolomHuruf = function (i) { var s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };

  var data = ambil(['Deadline_PO', 'Kuota_Unit', 'Siap_Buka_PO!A4', 'Jastip_Order!4:4', 'Katalog_Penawaran!A8:Z100',
    'Jastip_Katalog!A4:BZ200', 'Jastip_Toko!A4:Z60', 'Jastip_SOP!A1:C200']);
  var satu = function (i) { return data[i][0] ? data[i][0][0] : ''; };

  // Membaca tabel dan mencari kolom lewat judulnya, bukan lewat posisinya.
  var tabel = function (sheet, nilai, wajib) {
    if (!nilai.length) throw new Error('Sheet kosong: ' + sheet);
    var kolom = {};
    nilai[0].forEach(function (h, i) { h = teks(h); if (h && !(h in kolom)) kolom[h] = i; });
    wajib.forEach(function (h) { if (!(h in kolom)) throw new Error('Kolom "' + h + '" tidak ada di ' + sheet); });
    return nilai.slice(1).map(function (b) {
      return function (h) { return h in kolom ? b[kolom[h]] : ''; };
    });
  };

  // --- Status PO dan jadwal
  var deadline = tgl(satu(0));
  var hariIni = Utilities.formatDate(sekarang, TZ, 'yyyy-MM-dd');
  var gerbang = teks(satu(2));
  var status = deadline && hariIni > deadline ? 'tutup' : (gerbang.indexOf('BOLEH') === 0 ? 'buka' : 'minat');

  // --- Kuota: hanya nomor produk (Idx) dan jumlah yang sudah dipesan
  var judulOrder = (data[3][0] || []).map(teks);
  var iIdx = judulOrder.indexOf('Idx'), iQty = judulOrder.indexOf('Qty Dipesan');
  if (iIdx < 0 || iQty < 0) throw new Error('Kolom kuota tidak ada di Jastip_Order');
  var k1 = kolomHuruf(iIdx), k2 = kolomHuruf(iQty);
  var angka = ambil(['Jastip_Order!' + k1 + '5:' + k1 + '104', 'Jastip_Order!' + k2 + '5:' + k2 + '104']);
  var dipesan = {}, totalDipesan = 0;
  angka[0].forEach(function (b, i) {
    var q = angka[1][i] ? Number(angka[1][i][0]) || 0 : 0;
    dipesan[b[0]] = (dipesan[b[0]] || 0) + q;
    totalDipesan += q;
  });
  var kuota = Number(satu(1)) || 0;
  var sisaKuota = Math.max(0, kuota - totalDipesan);

  // --- Produk yang sedang ditawarkan (hasil saringan sheet Katalog_Penawaran)
  var tawaran = {}, daftarTawaran = [];
  tabel('Katalog_Penawaran', data[4], ['No', 'ID', 'Produk', 'Varian', 'Harga jadi']).forEach(function (b) {
    var id = teks(b('ID'));
    if (!/^RK-\d+$/.test(id)) return;
    tawaran[id] = { urut: Number(b('No')) || 999, nama: teks(b('Produk')), varian: teks(b('Varian')) };
    daftarTawaran.push(id);
  });

  var produk = [];
  tabel('Jastip_Katalog', data[5], ['Product ID', 'Product Name', 'Category', 'Brand', 'Toko', 'Product URL', 'Stok / Kuota', 'Catatan', 'Product Status', 'Selling Price']).forEach(function (b, i) {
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
  var hari = tabel('Jastip_Toko', data[6], ['Toko', 'Tanggal Belanja'])
    .filter(function (b) { return dipakai[teks(b('Toko'))]; })
    .map(function (b) { return tgl(b('Tanggal Belanja')); }).filter(String).sort();

  // --- Ketentuan dan jadwal kirim dari Jastip_SOP
  var baris = data[7];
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
