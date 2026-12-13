/* Animasi masuk lembut untuk elemen ber-class "reveal".
   Lapisan presentasi saja: tidak menyentuh logika di script.js.
   - Sekali per elemen (unobserve setelah tampil), hanya opacity + transform.
   - Mulai mengamati setelah cover dibuka (body tidak lagi .locked),
     agar animasi tidak "habis" di balik cover.
   - Pengaman: elemen yang "terlompati" saat scroll cepat (fling) atau lompat
     jangkar tetap ditampilkan lewat pemeriksaan ringan per frame saat scroll.
   - Tanpa IntersectionObserver: tidak ada yang disembunyikan. */
(function () {
  'use strict';

  var els = document.querySelectorAll('.reveal');
  if (!els.length || !('IntersectionObserver' in window)) return;

  var root = document.documentElement;
  var body = document.body;
  root.classList.add('js-reveal');

  var pending = Array.prototype.slice.call(els);

  function show(el) {
    el.classList.add('is-visible');
    io.unobserve(el);
    var i = pending.indexOf(el);
    if (i > -1) pending.splice(i, 1);
    if (!pending.length) window.removeEventListener('scroll', onScroll);
  }

  var io = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].isIntersecting) show(entries[i].target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });

  // Tampilkan semua elemen yang sudah berada di atas tepi bawah layar.
  var ticking = false;
  function sweep() {
    ticking = false;
    var limit = window.innerHeight;
    for (var i = pending.length - 1; i >= 0; i--) {
      var el = pending[i];
      if (el.offsetParent !== null && el.getBoundingClientRect().top < limit) show(el);
    }
  }
  function onScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(sweep); }
  }

  function start() {
    for (var i = 0; i < pending.length; i++) io.observe(pending[i]);
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  if (!body.classList.contains('locked')) {
    start();
  } else if ('MutationObserver' in window) {
    var mo = new MutationObserver(function () {
      if (!body.classList.contains('locked')) {
        mo.disconnect();
        start();
      }
    });
    mo.observe(body, { attributes: true, attributeFilter: ['class'] });
  } else {
    start();
  }
})();
