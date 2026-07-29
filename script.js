(function(){
  "use strict";

  /* ---------- 1) Nama tamu dari parameter URL ---------- */
  function getGuestName(){
    var params = new URLSearchParams(window.location.search);
    var keys = ['to','dear','kepada'];
    for (var i=0;i<keys.length;i++){
      var v = params.get(keys[i]);
      if (v && v.trim()) return v.trim();
    }
    return 'Tamu Undangan';
  }
  document.getElementById('coverGuestName').textContent = getGuestName();

  /* ---------- 2) Buka undangan ---------- */
  var cover = document.getElementById('cover');
  var openBtn = document.getElementById('openBtn');
  var bgm = document.getElementById('bgm');
  var musicToggle = document.getElementById('musicToggle');

  openBtn.addEventListener('click', function(){
    cover.classList.add('opened');
    document.body.classList.remove('locked');
    
    bgm.volume = 1.0;
    var playPromise = bgm.play();
    
    if (playPromise !== undefined) {
      playPromise.then(function(){
        musicToggle.classList.add('spinning');
      }).catch(function(error){ 
        console.warn("Autoplay diblokir browser:", error); 
      });
    }
  });

  musicToggle.addEventListener('click', function(){
    if (!bgm.getAttribute('src')) {
      showToast('File musik belum ditambahkan.');
      return;
    }
    
    if (bgm.paused){ 
      bgm.play(); 
      musicToggle.classList.add('spinning'); 
    } else { 
      bgm.pause(); 
      musicToggle.classList.remove('spinning'); 
    }
  });

  document.addEventListener('visibilitychange', function(){
    if (!bgm.getAttribute('src')) return;
    
    if (document.visibilityState === 'visible' && musicToggle.classList.contains('spinning')) {
      bgm.play();
    } else {
      bgm.pause();
    }
  });

  /* ---------- 3) Countdown ---------- */
  var target = new Date('2027-01-24T08:00:00+07:00').getTime();
  function tick(){
    var now = Date.now();
    var diff = Math.max(0, target - now);
    var d = Math.floor(diff / 86400000);
    var h = Math.floor((diff % 86400000) / 3600000);
    var m = Math.floor((diff % 3600000) / 60000);
    var s = Math.floor((diff % 60000) / 1000);
    document.getElementById('cd-days').textContent = String(d).padStart(2,'0');
    document.getElementById('cd-hours').textContent = String(h).padStart(2,'0');
    document.getElementById('cd-mins').textContent = String(m).padStart(2,'0');
    document.getElementById('cd-secs').textContent = String(s).padStart(2,'0');
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- 4) Salin Link Maps ---------- */
  document.getElementById('copyBtn').addEventListener('click', function(){
    var mapLink = 'https://maps.app.goo.gl/2CAge3JEioZc7xtM6';
    if (navigator.clipboard){
      navigator.clipboard.writeText(mapLink).then(function(){ showToast('Link Maps disalin ke clipboard.'); });
    } else {
      showToast('Gagal menyalin link.');
    }
  });

  /* ---------- 5) Bagikan via WhatsApp ---------- */
  document.getElementById('shareBtn').addEventListener('click', function(){
    var text = encodeURIComponent('Anda diundang ke pernikahan April & Iqbal, Minggu 24 Januari 2027. Lihat undangan lengkap di sini: ' + window.location.href);
    window.open('https://wa.me/?text=' + text, '_blank');
  });

  /* ---------- 6) RSVP + Ucapan Sederhana ---------- */
  var listEl = document.getElementById('msgList');
  var emptyNote = document.getElementById('emptyNote');

  // URL Web App Apps Script Anda
  var scriptURL = 'https://script.google.com/macros/s/AKfycbz3aNO3jUX_FyxKeSD2-ZLKeFv6weE8P0GFHWqnCxEIMhJIjntZRQTxJEXaF7Y7wX0u/exec'; 

  // Fungsi untuk menampilkan list ucapan
  function renderResponses(responses){
    listEl.innerHTML = '';
    
    if(!responses || responses.length === 0){
      emptyNote.style.display = 'block';
      return;
    }
    emptyNote.style.display = 'none';

    // Membalik urutan agar yang terbaru (di baris bawah spreadsheet) tampil di atas
    responses.reverse().forEach(function(r){
      var item = document.createElement('div');
      item.className = 'msg-item';
      item.innerHTML =
        '<span class="who">' + escapeHtml(r.name) + '</span>' +
        (r.msg ? '<div class="txt">' + escapeHtml(r.msg) + '</div>' : '');
      listEl.appendChild(item);
    });
  }
  
  function escapeHtml(str){
    var d = document.createElement('div'); d.textContent = str; return d.innerHTML;
  }

  // Fungsi untuk membaca (Read) data dari Spreadsheet saat halaman dimuat
  function fetchMessages() {
    if(!scriptURL) return; // <-- PERBAIKAN: Hanya berhenti jika scriptURL KOSONG

    // Tambahkan parameter waktu unik agar browser memotong cache dan menarik data riwayat terbaru
    var urlFetch = scriptURL + '?t=' + new Date().getTime();

    fetch(urlFetch)
      .then(response => response.json())
      .then(data => {
        renderResponses(data);
      })
      .catch(error => {
        console.error('Gagal mengambil data:', error);
      });
  }

  // Fungsi untuk mengirim (Write) data saat form disubmit
  document.getElementById('rsvpForm').addEventListener('submit', function(e){
    e.preventDefault();
    var name = document.getElementById('fName').value.trim();
    if (!name){ showToast('Mohon isi nama Anda.'); return; }
    var msg = document.getElementById('fMsg').value.trim();
    
    var submitBtn = this.querySelector('button[type="submit"]');
    var originalText = submitBtn.textContent;
    submitBtn.textContent = 'Mengirim...';
    submitBtn.disabled = true;

    // Gunakan URLSearchParams agar kompatibel dengan semua browser HP
    var urlEncodedData = new URLSearchParams();
    urlEncodedData.append('name', name);
    urlEncodedData.append('msg', msg);

    // Kirim menggunakan format form-urlencoded
    fetch(scriptURL, {
      method: 'POST',
      body: urlEncodedData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      mode: 'no-cors'
    })
    .then(response => {
      showToast('Terima kasih, ucapan Anda telah diterima.');
      document.getElementById('rsvpForm').reset();
      setTimeout(fetchMessages, 2000); 
    })

    // Gunakan mode: 'no-cors' agar browser tidak memblokir redirect dari Google
    fetch(scriptURL, {
      method: 'POST',
      body: formData,
      mode: 'no-cors'
    })
    .then(response => {
      showToast('Terima kasih, ucapan Anda telah diterima.');
      document.getElementById('rsvpForm').reset();
      
      // Beri jeda 2 detik (2000ms) agar Google Sheets selesai menulis data, lalu ambil data baru
      setTimeout(fetchMessages, 2000); 
    })
    .catch(error => {
      console.error('Error:', error);
      showToast('Terjadi kesalahan koneksi.');
    })
    .finally(() => {
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
    });
  });
  
  // Panggil fetchMessages() saat web pertama kali dibuka
  fetchMessages();

  /* ---------- 7) Wedding Gift: salin nomor rekening/GoPay ---------- */
  document.querySelectorAll('.gift-copy').forEach(function(btn){
    btn.addEventListener('click', function(){
      var num = btn.getAttribute('data-copy');
      if (navigator.clipboard){
        navigator.clipboard.writeText(num).then(function(){ showToast('Berhasil disalin.'); });
      } else {
        showToast(num);
      }
    });
  });

  var copyGiftAddrBtn = document.getElementById('copyGiftAddrBtn');
  if (copyGiftAddrBtn){
    copyGiftAddrBtn.addEventListener('click', function(){
      var addr = 'Penerima: Iqbal (081220227189), Kp. Ciseureuh 001/014, Kec. Limbangan Timur, Ds. BL. Limbangan, Kab. Garut, Jawa Barat';
      if (navigator.clipboard){
        navigator.clipboard.writeText(addr).then(function(){ showToast('Alamat disalin ke clipboard.'); });
      } else {
        showToast(addr);
      }
    });
  }

  /* ---------- 8) Toast ---------- */
  var toastTimer;
  function showToast(msg){
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ t.classList.remove('show'); }, 3200);
  }

})();