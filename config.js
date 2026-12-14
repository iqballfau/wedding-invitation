/* Konfigurasi tampilan undangan (bukan backend, tanpa kredensial).
   Virtual Photobooth:
   - SHOW_PHOTOBOOTH_LINK: true untuk menampilkan section "Kirim Doa & Foto", false untuk menyembunyikan.
   - PHOTOBOOTH_URL: alamat https lengkap tujuan tombol. Bila kosong/tidak valid, section tetap tersembunyi. */
window.INVITATION_CONFIG = {
  SHOW_PHOTOBOOTH_LINK: true,
  PHOTOBOOTH_URL: 'https://aprilivia.iqbalfauzan.my.id/photobooth'
};

/* --- penerapan (tidak perlu diubah) --- */
(function () {
  'use strict';
  var c = window.INVITATION_CONFIG || {};
  var section = document.getElementById('photobooth');
  var link = document.getElementById('photoboothLink');
  if (!section || !link) return;
  var url = String(c.PHOTOBOOTH_URL || '');
  if (c.SHOW_PHOTOBOOTH_LINK === true && /^https:\/\/[^\s]+$/.test(url)) {
    link.href = url;
    section.hidden = false;
  }
})();
