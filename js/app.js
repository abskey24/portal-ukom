/* app.js — Alur masuk (Google, akses darurat), lengkapi profil, disclaimer, kerangka aplikasi siswa & admin, layar status, PWA. */
(function (W) {
  'use strict';
  var $ = U.$, $$ = U.$$, esc = U.esc, ik = U.ikon, F = U.F;
  var root = function () { return $('#app'); };
  var pasangPrompt = null, daftarToken = '', gisMuat = null;

  var MENU_SISWA = [['beranda', 'layout-grid', 'Beranda'], ['video', 'play-circle', 'Video'], ['bayar', 'credit-card', 'Pembayaran'], ['profil', 'user', 'Profil']];
  var MENU_ADMIN = [
    ['PANTAU', [['dashboard', 'layout-grid', 'Dashboard'], ['siswa', 'users', 'Data Siswa'], ['progres', 'trending-up', 'Progres Belajar']]],
    ['OPERASIONAL', [['verifikasi', 'wallet', 'Verifikasi Pembayaran', 'verifikasi'], ['kecurangan', 'triangle-alert', 'Pemantauan Kecurangan', 'flag']]],
    ['KOMUNIKASI', [['kontak', 'contact', 'Kontak (CRM)'], ['blast', 'megaphone', 'Blast WhatsApp']], true],
    ['PENGATURAN', [['sekolah', 'school', 'Kelola Sekolah'], ['video-kelola', 'film', 'Kelola Video'], ['admin', 'user-cog', 'Kelola Admin'], ['impor', 'database', 'Impor Data'], ['pengaturan', 'settings', 'Pengaturan']], true]
  ];

  var App = {
    halamanAwal: function () { return Sesi.peran === 'siswa' ? 'beranda' : 'dashboard'; },
    tandaiMenu: function (id) {
      var peta = { putar: 'video', 'siswa-detail': 'siswa' }, a = peta[id] || id;
      $$('[data-menu]').forEach(function (e) { e.classList.toggle('aktif', e.getAttribute('data-menu') === a); });
    },

    /* ---------- titik mulai ---------- */
    mulai: function () {
      terapkanTema(localStorage.getItem('ukom_tema') || '');
      if (!U.urlValid()) return layarKonfig();
      API.hangatkan('app');
      if (location.hash === '#darurat') return layarDarurat();
      if (!Sesi.muat()) return layarMasuk();
      var lama = Sesi.bootTersimpan();
      if (lama) {                                               // F5: tampil seketika dari boot tersimpan, segarkan diam-diam
        Data.pulihkanSesi(); masukKe(lama);
        API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (U.hashData(b) !== U.hashData(lama)) masukKe(b, true); }).catch(function () { });
        return;
      }
      root().innerHTML = '<div class="layar-penuh"><div class="tumpuk" style="justify-items:center"><div class="rangka" style="width:56px;height:56px;border-radius:16px"></div><p class="pudar">Memuat Portal UKOM…</p></div></div>';
      API.panggil('auth.boot', {}).then(function (b) { masukKe(b); }).catch(function (e) { if (!Sesi.peran) return; tampilGagalBoot(e); });
    },
    keluar: function () {
      var t = API.token;
      if (t) API.panggil('auth.keluar', {}, { diam: true }).catch(function () { });
      Sesi.hapus(); location.hash = ''; layarMasuk();
    },
    layarStatus: function (code, pesan) {
      if (code === 'AUTH_REQUIRED') { U.toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'peringatan'); layarMasuk(); return; }
      var d = code === 'AKUN_DIBLOKIR' ? ['salem', 'shield-alert', 'Akun Ditangguhkan', pesan || 'Akun ditangguhkan karena aktivitas tidak wajar.', 'Hubungi Admin', 'gelap'] :
        ['abu', 'monitor-smartphone', 'Sesi Berakhir', pesan || 'Akun Anda login di perangkat lain. Sesi ini telah diakhiri.', 'Masuk Lagi', 'primer'];
      U.tutupLapis();
      root().innerHTML = '<div class="layar-penuh"><div class="layar-status ringkas ' + d[0] + '"><div class="bulat">' + ik(d[1], 'b') + '</div><h2>' + d[2] + '</h2><p>' + esc(d[3]) + '</p>' +
        '<p class="kecil pudar">Satu akun hanya boleh aktif di satu perangkat. Aktivitas login dicatat untuk keamanan.</p><button class="btn ' + d[5] + ' penuh" id="stLanjut">' + d[4] + '</button></div></div>';
      $('#stLanjut').onclick = function () { if (code === 'AKUN_DIBLOKIR') { location.href = 'mailto:?subject=' + encodeURIComponent('Akun Portal UKOM ditangguhkan'); } else layarMasuk(); };
    },
    segarkanBoot: function () { return API.panggil('auth.boot', {}, { diam: true }).then(function (b) { Sesi.terapkanBoot(b); perbaruiLencana(b); return b; }); },
    pasangPrompt: function () { return pasangPrompt; },
    pasang: function () {
      if (!pasangPrompt) return false;
      pasangPrompt.prompt();
      pasangPrompt.userChoice.then(function (c) { if (c.outcome === 'accepted') U.toast('Aplikasi dipasang di perangkat Anda.', 'sukses'); pasangPrompt = null; $$('[data-pasang]').forEach(function (e) { e.hidden = true; }); });
      return true;
    },
    tema: function () { var t = document.documentElement.getAttribute('data-tema') === 'gelap' ? 'terang' : 'gelap'; localStorage.setItem('ukom_tema', t); terapkanTema(t); }
  };
  function terapkanTema(t) { if (t === 'gelap') document.documentElement.setAttribute('data-tema', 'gelap'); else document.documentElement.removeAttribute('data-tema'); }

  /* ---------- layar konfigurasi belum lengkap ---------- */
  function layarKonfig() {
    root().innerHTML = '<div class="layar-penuh"><div class="layar-status ringkas"><div class="bulat">' + ik('settings', 'b') + '</div><h2>Konfigurasi belum lengkap</h2><p>Berkas <code>js/config.js</code> masih berisi alamat contoh. Isi <b>GAS_API_URL</b> dengan URL Aplikasi web Apps Script (berakhiran <code>/exec</code>), lalu unggah ulang ke GitHub.</p></div></div>';
  }
  function tampilGagalBoot(e) {
    root().innerHTML = '<div class="layar-penuh"><div class="layar-status ringkas abu"><div class="bulat">' + ik('triangle-alert', 'b') + '</div><h2>Tidak dapat memuat</h2><p>' + esc(e.message) + '</p><button class="btn primer penuh" id="ulangBoot">' + ik('refresh-cw') + 'Coba lagi</button><button class="tautan" id="keluarBoot">Keluar</button></div></div>';
    $('#ulangBoot').onclick = function () { App.mulai(); }; $('#keluarBoot').onclick = App.keluar;
  }

  /* ---------- layar masuk ---------- */
  function kepalaMasuk(sub) {
    return '<div class="logo-baris"><span class="logo">' + ik('stethoscope') + '</span>SMK Keperawatan</div><div><h1>Portal <span class="aksen">UKOM</span> Keperawatan</h1><p class="pudar" style="margin-top:8px">' + (sub || 'Belajar persiapan UKOM lewat 18 video kompetensi') + '</p></div>';
  }
  function layarMasuk() {
    root().innerHTML = '<div class="layar-penuh"><div class="gumpal"></div><div class="masuk">' + kepalaMasuk() +
      '<div class="ilustrasi"><img src="img/login.webp" alt="Ilustrasi perawat belajar dengan tablet" width="720" height="495"></div>' +
      '<div class="tumpuk"><div class="tombol-google" id="gBtn"><button class="btn penuh" disabled>' + ik('refresh-cw') + 'Menyiapkan tombol Google…</button></div>' +
      '<p class="kecil pudar" style="text-align:center">Gunakan akun Google pribadi. Satu akun hanya untuk satu siswa.</p></div></div></div>';
    siapkanGoogle($('#gBtn'));
  }
  function muatGis() {
    if (gisMuat) return gisMuat;
    gisMuat = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = function () { gisMuat = null; gagal(new Error('Layanan Google tidak dapat dimuat. Periksa internet.')); }; document.head.appendChild(s); });
    return gisMuat;
  }
  function siapkanGoogle(wadah) {
    Promise.all([Q('auth.config', {}, { ttl: 600000 }), muatGis()]).then(function (h) {
      var cid = h[0].googleClientId;
      if (!cid) { wadah.innerHTML = '<div class="catatan kuning">' + ik('info') + '<span>Login Google belum diaktifkan admin. Admin: buka <a href="#darurat" onclick="location.reload()">akses darurat</a>, lalu isi Client ID di Pengaturan.</span></div>'; return; }
      google.accounts.id.initialize({ client_id: cid, callback: function (r) { kredensialGoogle(r.credential, wadah); }, ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true });
      wadah.innerHTML = '';
      google.accounts.id.renderButton(wadah, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id', width: Math.min(400, wadah.clientWidth || 340), logo_alignment: 'center' });
    }).catch(function (e) { wadah.innerHTML = '<div class="catatan merah">' + ik('circle-x') + '<span>' + esc(e.message) + '</span></div><button class="btn penuh" onclick="location.reload()">Coba lagi</button>'; });
  }
  function kredensialGoogle(cred, wadah) {
    wadah.innerHTML = '<button class="btn penuh memuat" disabled>Memeriksa akun…</button>';
    U.perangkat().then(function (prg) {
      return API.panggil('auth.google', { credential: cred, perangkat: prg }, { lengkap: true, sesudah: SESUDAH_MASUK });
    }).then(function (res) {
      var d = res.data;
      if (d.perluProfil) { daftarToken = d.daftarToken; return layarProfil(d); }
      selesaiMasuk(d.token, res.sesudah && res.sesudah[0], res.sesudah);
    }).catch(function (e) {
      if (e.code === 'AKUN_DIBLOKIR') return App.layarStatus(e.code, e.message);
      U.toast(e.message, 'galat'); layarMasuk();
    });
  }
  /* Login = 1 panggilan: token + boot + data halaman awal admin sekaligus (siswa cukup boot). */
  var SESUDAH_MASUK = [['auth.boot', {}], ['dash.data', {}]];
  function selesaiMasuk(token, boot, sesudah) {
    Data.hapusSemua(); Sesi.simpanToken(token);
    (sesudah || []).forEach(function (r, i) { var q = SESUDAH_MASUK[i]; if (i > 0 && r && r.ok && q) Data.c[Data.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: U.hashData(r.data) }; });
    location.hash = '';
    if (boot && boot.ok) masukKe(boot.data);
    else API.panggil('auth.boot', {}).then(masukKe).catch(tampilGagalBoot);
  }

  /* ---------- lengkapi profil (pendaftaran pertama) ---------- */
  function layarProfil(d) {
    root().innerHTML = '<div class="layar-penuh"><div class="masuk"><div class="langkah-pil"><i class="on"></i><i></i></div><div><p class="kecil pudar tebal">Langkah 1 dari 2</p><h1 style="margin-top:6px">Lengkapi Profil</h1><p class="pudar" style="margin-top:6px">Data ini dipakai sekolah untuk memverifikasi pembayaran Anda.</p></div>' +
      '<form id="fProfil" class="tumpuk" novalidate>' +
      '<div class="medan"><label>Email Google</label><div class="ikon-input"><input value="' + esc(d.email) + '" readonly>' + ik('lock') + '</div></div>' +
      '<div class="medan"><label for="pNama">Nama Lengkap <span class="wajib">*</span></label><input id="pNama" name="nama_lengkap" value="' + esc(d.nama) + '" autocomplete="name" required></div>' +
      '<div class="grid-2"><div class="medan"><label for="pKelas">Kelas <span class="wajib">*</span></label><select id="pKelas" name="kelas"><option value="XII">XII</option><option value="XI">XI</option><option value="X">X</option><option value="Alumni">Alumni</option></select></div>' +
      '<div class="medan"><label for="pWa">Nomor WhatsApp <span class="wajib">*</span></label><input id="pWa" name="no_wa" inputmode="tel" placeholder="08xx" autocomplete="tel"><span class="bantu">08xx atau 628xx</span></div></div>' +
      '<div class="medan"><label for="pKode">Kode Sekolah <span class="wajib">*</span></label><input id="pKode" name="kode_sekolah" placeholder="Contoh: UKAB12" autocapitalize="characters" spellcheck="false"><span class="bantu">Minta kode ini ke koordinator/guru di sekolah Anda.</span><div id="hasilKode"></div></div>' +
      '<button class="btn primer penuh" id="bLanjut" type="submit">Lanjut ' + ik('arrow-right') + '</button><button class="tautan" type="button" id="bBatal">Batal & ganti akun</button></form></div></div>';
    var f = $('#fProfil'), kode = $('#pKode'), hasil = $('#hasilKode');
    kode.addEventListener('input', U.debounce(function () {
      var v = kode.value.trim(); hasil.innerHTML = ''; if (v.length < 4) return;
      Q('sekolah.cek', { kode: v.toUpperCase() }).then(function (s) { if (kode.value.trim() === v) hasil.innerHTML = '<div class="kartu-sekolah" style="margin-top:8px">' + ik('circle-check') + esc(s.nama) + ' · ' + esc(s.kota) + ', ' + esc(s.provinsi) + '</div>'; })
        .catch(function (e) { if (kode.value.trim() === v) hasil.innerHTML = '<div class="galat" style="margin-top:6px;color:var(--merah-terang);font-size:13px">' + esc(e.message) + '</div>'; });
    }, 400));
    $('#bBatal').onclick = function () { daftarToken = ''; layarMasuk(); };
    f.onsubmit = function (e) {
      e.preventDefault();
      var p = U.dataForm(f);
      U.sibuk($('#bLanjut'), function () {
        return U.perangkat().then(function (prg) { p.perangkat = prg; p.daftarToken = daftarToken; return API.panggil('siswa.daftar', p, { lengkap: true, sesudah: [['auth.boot', {}]] }); });
      }).then(function (res) { selesaiMasuk(res.data.token, res.sesudah && res.sesudah[0]); }).catch(function (er) { U.tampilGalat(f, er); if (er.code === 'AUTH_REQUIRED') layarMasuk(); });
    };
  }

  /* ---------- disclaimer ---------- */
  function layarDisclaimer(b) {
    var ulang = b.me && b.disclaimer && Sesi.boot && Sesi.boot.disclaimer && b.disclaimer.versi !== '1.0';
    root().innerHTML = '<div class="layar-penuh"><div class="masuk"><div class="langkah-pil"><i class="on"></i><i class="on"></i></div><p class="kecil pudar tebal">' + (ulang ? 'Ketentuan diperbarui' : 'Langkah 2 dari 2') + '</p>' +
      '<div class="disclaimer"><div class="ikon-o">' + ik('shield-check', 'b') + '</div><h2>Pernyataan & Ketentuan Akses</h2><ol>' +
      b.disclaimer.poin.map(function (p) { return '<li>' + ik('circle-check') + '<span>' + esc(p) + '</span></li>'; }).join('') + '</ol><span class="lencana" style="justify-self:start;background:#2A2A2D;color:#A1A1AA">Versi ' + esc(b.disclaimer.versi) + '</span></div>' +
      '<label class="centang"><input type="checkbox" id="dSetuju"> Saya telah membaca dan menyetujui ketentuan di atas</label>' +
      '<button class="btn primer penuh" id="dLanjut" disabled>Setuju & Masuk</button><button class="tautan" id="dKeluar">Keluar</button></div></div>';
    $('#dSetuju').onchange = function () { $('#dLanjut').disabled = !this.checked; };
    $('#dKeluar').onclick = App.keluar;
    $('#dLanjut').onclick = function () {
      U.sibuk(this, function () { return API.panggil('siswa.setujui', {}, { lengkap: true, sesudah: [['auth.boot', {}]] }); })
        .then(function (res) { var bb = res.sesudah && res.sesudah[0]; if (bb && bb.ok) masukKe(bb.data); else App.mulai(); }).catch(function (e) { U.toast(e.message, 'galat'); });
    };
  }

  /* ---------- akses darurat ---------- */
  function layarDarurat() {
    root().innerHTML = '<div class="layar-penuh"><div class="masuk">' + kepalaMasuk('Akses darurat untuk Super Admin') +
      '<form id="fDar" class="kartu tumpuk" autocomplete="off"><div class="catatan kuning">' + ik('shield-alert') + '<span>Halaman ini hanya untuk pemilik aplikasi. Setiap percobaan dicatat.</span></div>' +
      '<div class="medan"><label for="dUser">Nama pengguna</label><input id="dUser" name="username" autocomplete="username"></div>' +
      '<div class="medan"><label for="dPass">Kata sandi</label><input id="dPass" name="password" type="password" autocomplete="current-password"></div>' +
      '<button class="btn gelap penuh" id="dMasuk" type="submit">' + ik('key-round') + 'Masuk</button><a class="tautan" href="#" id="dKembali" style="text-align:center">Kembali ke halaman masuk</a></form></div></div>';
    $('#dKembali').onclick = function (e) { e.preventDefault(); location.hash = ''; layarMasuk(); };
    $('#fDar').onsubmit = function (e) {
      e.preventDefault(); var p = U.dataForm(this), f = this;
      U.sibuk($('#dMasuk'), function () { return API.panggil('auth.darurat', p, { lengkap: true, sesudah: SESUDAH_MASUK }); })
        .then(function (res) { selesaiMasuk(res.data.token, res.sesudah && res.sesudah[0], res.sesudah); }).catch(function (er) { U.tampilGalat(f, er); $('#dPass').value = ''; });
    };
  }

  /* ---------- kerangka aplikasi ---------- */
  function masukKe(b, diam) {
    Sesi.terapkanBoot(b);
    Data.c[Data.kunci('auth.boot', {})] = { d: b, t: Date.now(), h: U.hashData(b) };
    if (b.peran === 'siswa' && b.disclaimer && b.disclaimer.perlu) return layarDisclaimer(b);
    if (!diam || !$('#isi')) { gambarShell(b); }
    else { perbaruiLencana(b); }
    if (!diam || !Router.kini) Router.tampilkan();
    else Router.segarkanDiam();
    if (!diam) {
      var siswa = b.peran === 'siswa';
      var daftar = siswa ? ['beranda', 'video', 'bayar'] : ['dashboard', 'verifikasi', 'siswa', 'kecurangan', 'progres'].concat(b.peran === 'super_admin' ? ['sekolah', 'video-kelola', 'admin', 'pengaturan', 'blast'] : []);
      setTimeout(function () { Data.prefetch(daftar.reduce(function (a, id) { var d = Halaman[id]; return d && d.muat ? a.concat(d.muat({}, [])) : a; }, [])); }, 400);
    }
  }
  function itemMenu(m, b) {
    var badge = m[3] && b.badge && b.badge[m[3]] ? '<span class="lencana angka-o">' + b.badge[m[3]] + '</span>' : '';
    return '<a href="#/' + m[0] + '" data-menu="' + m[0] + '">' + ik(m[1]) + '<span>' + m[2] + '</span>' + badge + '</a>';
  }
  function gambarShell(b) {
    var siswa = b.peran === 'siswa', sa = b.peran === 'super_admin', me = b.me || {};
    var sidebar = siswa
      ? '<div class="grup">BELAJAR</div><nav class="menu">' + MENU_SISWA.map(function (m) { return itemMenu(m, b); }).join('') + '</nav>'
      : MENU_ADMIN.filter(function (g) { return !g[2] || sa; }).map(function (g) { return '<div class="grup">' + g[0] + '</div><nav class="menu">' + g[1].map(function (m) { return itemMenu(m, b); }).join('') + '</nav>'; }).join('');
    var subjudul = siswa ? 'Portal Siswa' : sa ? 'Super Admin' : 'Koordinator · ' + esc((me.sekolah && me.sekolah.nama) || '');
    var navBawah = siswa ? MENU_SISWA.map(function (m) { return '<a href="#/' + m[0] + '" data-menu="' + m[0] + '">' + ik(m[1]) + m[2] + '</a>'; }).join('')
      : [['dashboard', 'layout-grid', 'Dashboard'], ['siswa', 'users', 'Siswa'], ['verifikasi', 'wallet', 'Verifikasi', 'verifikasi'], ['kecurangan', 'triangle-alert', 'Flag', 'flag']].map(function (m) {
        var bd = m[3] && b.badge && b.badge[m[3]] ? '<span class="lencana angka-o" data-badge="' + m[3] + '">' + b.badge[m[3]] + '</span>' : '';
        return '<a href="#/' + m[0] + '" data-menu="' + m[0] + '">' + ik(m[1]) + bd + m[2] + '</a>'; }).join('') + '<a href="#" id="navLain">' + ik('more-vertical') + 'Lainnya</a>';
    root().innerHTML = '<div class="app ' + (siswa ? 'peran-siswa' : 'peran-admin') + '">' +
      '<aside class="sidebar"><div class="merek"><span class="logo">' + ik(siswa ? 'stethoscope' : 'shield-check') + '</span><div><b>' + (siswa ? 'Portal UKOM' : 'UKOM Admin') + '</b><small>' + subjudul + '</small></div></div>' + sidebar +
      '<div class="bawah"><nav class="menu"><a href="#/pasang" data-menu="pasang" class="pasang">' + ik('smartphone') + '<span>Pasang Aplikasi</span></a><a href="#" id="sbKeluar">' + ik('log-out') + '<span>Keluar</span></a></nav></div></aside>' +
      '<div class="utama"><header class="topbar' + (siswa ? ' topbar-siswa' : '') + '"><div class="judul" id="judulHal">' + (siswa ? 'Halo, <span class="aksen">' + esc(String(me.nama || '').split(' ')[0]) + '</span>' : 'Selamat datang di <span class="aksen">Portal UKOM</span>') + '</div>' +
      (siswa ? '' : '<form class="cari" id="cariAtas" role="search"><input name="q" placeholder="Cari siswa, email, atau nomor WA…" aria-label="Cari siswa">' + ik('search') + '<button class="tombol-cari" aria-label="Cari">' + ik('search', 'k') + '</button></form>') +
      '<div class="kanan">' + (sa && b.sekolah && b.sekolah.length ? '' : '') +
      '<button class="btn-ikon" id="tbTema" aria-label="Ganti tema">' + ik('moon') + '</button>' +
      (siswa ? '' : '<a class="btn-ikon" href="#/verifikasi" aria-label="Pembayaran menunggu">' + ik('bell') + (b.badge && b.badge.verifikasi ? '<span class="titik" data-titik></span>' : '') + '</a>') +
      '<div class="profil"><span class="avatar">' + esc(F.inisial(me.nama)) + '</span><div class="teks"><b>' + esc(me.nama || '') + '</b><small>' + esc(me.email || '') + '</small></div></div></div></header>' +
      '<main class="isi" id="isi"></main></div><nav class="nav-bawah" aria-label="Navigasi utama">' + navBawah + '</nav></div>';
    $('#sbKeluar').onclick = function (e) { e.preventDefault(); U.konfirmasi('Keluar dari Portal?', 'Anda perlu masuk dengan Google lagi untuk membuka video.', 'Keluar').then(function (y) { if (y) App.keluar(); }); };
    $('#tbTema').onclick = App.tema;
    var cari = $('#cariAtas'); if (cari) cari.onsubmit = function (e) { e.preventDefault(); var q = this.q.value.trim(); Router.ke('#/siswa' + (q ? '?q=' + encodeURIComponent(q) : '')); };
    var lain = $('#navLain'); if (lain) lain.onclick = function (e) { e.preventDefault(); menuLainnya(b); };
    if (siswa) { var st = document.createElement('style'); st.id = 'gayaSiswa'; st.textContent = '@media (max-width:1023px){.peran-siswa .topbar{display:none}}'; if (!$('#gayaSiswa')) document.head.appendChild(st); }
  }
  function menuLainnya(b) {
    var sa = b.peran === 'super_admin', isi = MENU_ADMIN.filter(function (g) { return !g[2] || sa; }).map(function (g) {
      return '<div class="grup" style="color:var(--pudar);padding-left:0">' + g[0] + '</div>' + g[1].map(function (m) { return '<a class="btn hantu penuh" style="justify-content:flex-start" href="#/' + m[0] + '" data-tutup>' + ik(m[1]) + m[2] + '</a>'; }).join('');
    }).join('') + '<div class="grup" style="color:var(--pudar);padding-left:0">AKUN</div><a class="btn hantu penuh" style="justify-content:flex-start" href="#/pasang" data-tutup>' + ik('smartphone') + 'Pasang Aplikasi</a>' +
      '<button class="btn hantu penuh" style="justify-content:flex-start" id="lnTema">' + ik('moon') + 'Ganti tema</button><button class="btn hantu penuh" style="justify-content:flex-start;color:var(--merah-terang)" id="lnKeluar">' + ik('log-out') + 'Keluar</button>';
    var m = U.laci('<h2>Menu</h2><p class="pudar kecil">' + esc(b.me.nama) + ' · ' + esc(b.me.email) + '</p>', '<div style="display:grid;gap:2px">' + isi + '</div>');
    $('#lnTema', m).onclick = App.tema; $('#lnKeluar', m).onclick = function () { U.tutupLapis(); App.keluar(); };
  }
  function perbaruiLencana(b) {
    if (!b || !b.badge) return;
    $$('.menu a[data-menu]').forEach(function (a) {
      var m = { verifikasi: 'verifikasi', kecurangan: 'flag' }[a.getAttribute('data-menu')]; if (!m) return;
      var l = $('.lencana', a), n = b.badge[m];
      if (n && !l) a.insertAdjacentHTML('beforeend', '<span class="lencana angka-o">' + n + '</span>'); else if (l) { if (n) l.textContent = n; else l.remove(); }
    });
    $$('[data-badge]').forEach(function (e) { var n = b.badge[e.getAttribute('data-badge')]; e.textContent = n || ''; e.hidden = !n; });
    var t = $('[data-titik]'); if (t) t.hidden = !b.badge.verifikasi;
  }

  /* ---------- polling ringan (hanya saat tab terlihat) ---------- */
  var aktifTerakhir = Date.now();
  ['click', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { aktifTerakhir = Date.now(); }, { passive: true }); });
  function jadwalPoll() {
    var jeda = Date.now() - aktifTerakhir > 120000 ? 180000 : 60000;
    setTimeout(function () { if (document.visibilityState === 'visible' && Sesi.peran && Sesi.peran !== 'siswa' && $('#isi')) App.segarkanBoot().catch(function () { }); jadwalPoll(); }, jeda);
  }
  jadwalPoll();

  /* ---------- prefetch berdasarkan niat (kursor/jari mendekati menu) ---------- */
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
      var bag = a.getAttribute('href').slice(2).split('?'), jalur = bag[0].split('/'), id = jalur[0], d = Halaman[id];
      if (!d || !d.muat || Date.now() - (niat[a.getAttribute('href')] || 0) < 30000) return;
      niat[a.getAttribute('href')] = Date.now();
      var q = {}; if (bag[1]) bag[1].split('&').forEach(function (kv) { var p = kv.split('='); q[p[0]] = decodeURIComponent(p[1] || ''); });
      Data.prefetch(d.muat(q, jalur.slice(1)), true);
    }, { passive: true });
  });

  /* ---------- PWA ---------- */
  W.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); pasangPrompt = e; $$('[data-pasang]').forEach(function (x) { x.hidden = false; }); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') W.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });

  W.addEventListener('hashchange', function () { if (location.hash === '#darurat') return layarDarurat(); if ($('#isi')) { U.tutupLapis(); Router.tampilkan(); } });
  W.App = App;
  document.addEventListener('DOMContentLoaded', App.mulai);
})(window);
