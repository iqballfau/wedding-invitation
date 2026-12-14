(function(){
  "use strict";

  /* ---------- 1) Nama tamu dari parameter URL ---------- */
  function getGuestName(){
    var params = new URLSearchParams(window.location.search);
    
    // Parameter 'guest' ditambahkan di sini agar sinkron dengan Google Sheets
    var keys = ['guest', 'to', 'dear', 'kepada']; 
    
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
  var target = new Date('2027-01-10T08:00:00+07:00').getTime();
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
    var mapLink = 'https://www.google.com/maps/search/?api=1&query=SDN+1+Cijolang%2C+Balubur+Limbangan%2C+Garut+Regency%2C+West+Java+44186';
    copyText(mapLink, 'Link Maps disalin ke clipboard.', 'Gagal menyalin link.');
  });

  /* ---------- 5) Bagikan via WhatsApp ---------- */
  document.getElementById('shareBtn').addEventListener('click', function(){
    var text = encodeURIComponent('Anda diundang ke pernikahan Aprilivia & Iqbal, Minggu 10 Januari 2027. Lihat undangan lengkap di sini: ' + window.location.href);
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

  // Fungsi untuk membaca (Read) data dari Spreadsheet
  function fetchMessages() {
    if(!scriptURL) return;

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

    // --- EFEK REALTIME: Langsung tampilkan pesan di layar sebelum dikirim ke server ---
    emptyNote.style.display = 'none';
    var tempItem = document.createElement('div');
    tempItem.className = 'msg-item';
    tempItem.innerHTML = '<span class="who">' + escapeHtml(name) + '</span><div class="txt">' + escapeHtml(msg) + '</div>';
    listEl.prepend(tempItem); // Masukkan di urutan paling atas

    // Siapkan data
    var urlEncodedData = new URLSearchParams();
    urlEncodedData.append('name', name);
    urlEncodedData.append('msg', msg);

    // Kirim ke Spreadsheet
    fetch(scriptURL, {
      method: 'POST',
      body: urlEncodedData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      mode: 'no-cors'
    })
    .then(() => {
      showToast('Terima kasih, ucapan Anda telah diterima.');
      document.getElementById('rsvpForm').reset();
      
      // Sinkronisasi ulang dengan server setelah 2 detik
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

  // Panggil fetchMessages() secara otomatis setiap 10 detik agar chat tersinkronisasi (Realtime untuk tamu lain)
  setInterval(fetchMessages, 10000);

  /* ---------- 7) Wedding Gift: salin nomor rekening/GoPay ---------- */
  document.querySelectorAll('.gift-copy').forEach(function(btn){
    btn.addEventListener('click', function(){
      var num = (btn.getAttribute('data-copy') || '').replace(/\D/g, ''); // hanya angka, tanpa spasi
      copyText(num, 'Berhasil disalin.', num);
    });
  });

  var copyGiftAddrBtn = document.getElementById('copyGiftAddrBtn');
  if (copyGiftAddrBtn){
    copyGiftAddrBtn.addEventListener('click', function(){
      var addr = 'Penerima: Iqbal (081220227189), Kp. Ciseureuh 001/014, Kec. Limbangan Timur, Ds. BL. Limbangan, Kab. Garut, Jawa Barat';
      copyText(addr, 'Alamat disalin ke clipboard.', addr);
    });
  }

  /* ---------- Salin teks: Clipboard API, fallback execCommand untuk iOS/in-app browser ---------- */
  // Pesan gagal sama seperti perilaku lama (menampilkan teks agar bisa disalin manual).
  function copyText(text, okMsg, failMsg){
    function fallback(){
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.opacity = '0';
      ta.style.fontSize = '16px'; // cegah zoom otomatis iOS
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e) {}
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      showToast(ok ? okMsg : failMsg);
    }
    if (navigator.clipboard && window.isSecureContext){
      navigator.clipboard.writeText(text).then(function(){ showToast(okMsg); }, fallback);
    } else {
      fallback();
    }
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