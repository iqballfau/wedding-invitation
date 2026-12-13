/* Animasi masuk lembut untuk elemen ber-class "reveal".
   Lapisan presentasi saja: tidak menyentuh logika di script.js.
   - Sekali per elemen (unobserve setelah tampil), hanya opacity + transform.
   - Mulai mengamati setelah cover dibuka (body tidak lagi .locked),
     agar animasi tidak "habis" di balik cover.
   - Tanpa IntersectionObserver: tidak ada yang disembunyikan. */
(function () {
  'use strict';

  var els = document.querySelectorAll('.reveal');
  if (!els.length || !('IntersectionObserver' in window)) return;

  var root = document.documentElement;
  var body = document.body;
  root.classList.add('js-reveal');

  var io = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].isIntersecting) {
        entries[i].target.classList.add('is-visible');
        io.unobserve(entries[i].target);
      }
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });

  function start() {
    for (var i = 0; i < els.length; i++) io.observe(els[i]);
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
