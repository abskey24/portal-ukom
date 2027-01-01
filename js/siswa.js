/* siswa.js — Halaman siswa: Beranda, Daftar Video, Pemutar (watermark + progres), Pembayaran, Profil, Pasang Aplikasi. */
(function (W) {
  'use strict';
  var $ = U.$, $$ = U.$$, esc = U.esc, ik = U.ikon, F = U.F;
  var SISWA = ['siswa'], SEMUA = ['siswa', 'admin', 'super_admin'];
  var WARNA_KOMP = { 'Keterampilan Klinis': ['#FDE7C8', '#FBD0C0'], 'Pencegahan Infeksi': ['#D9F2E3', '#BFE8D2'], 'Pemberian Obat': ['#E4DEFF', '#D5CCFB'], 'Kebutuhan Dasar': ['#FCEBAA', '#F8DD86'], 'Kegawatdaruratan': ['#FBD6D6', '#F7B9B9'], 'Komunikasi': ['#DCEBFF', '#C4DBFB'], 'Dokumentasi': ['#ECECEC', '#DCDCD8'] };

  function thumb(v, besar) {
    var w = WARNA_KOMP[v.kompetensi] || ['#FDE7C8', '#FBD0C0'];
    var isi = v.thumbnail ? '<img src="' + esc(v.thumbnail) + '" alt="" loading="lazy" onerror="this.remove()">'
      : '<div style="position:absolute;inset:0;display:grid;place-items:center;color:#1A1A1A;opacity:.85">' + ik('play-circle', 'b') + '</div><div style="position:absolute;left:14px;bottom:10px;font-weight:800;font-size:' + (besar ? 40 : 32) + 'px;opacity:.16;color:#1A1A1A">' + ('0' + v.urutan).slice(-2) + '</div>';
    return '<div class="thumb' + (v.terkunci ? ' terkunci' : '') + '" style="background:linear-gradient(135deg,' + w[0] + ',' + w[1] + ')">' + isi +
      '<span class="lencana hitam no">Video ' + ('0' + v.urutan).slice(-2) + '</span>' +
      (v.persen >= 90 ? '<span class="lencana emas st">' + ik('circle-check', 'k') + 'Selesai</span>' : v.persen > 0 ? '<span class="lencana emas st">' + v.persen + '%</span>' : '') +
      (v.durasi ? '<span class="dur">' + F.durasi(v.durasi) + '</span>' : '') +
      (v.terkunci ? '<div class="gembok"><span>' + ik('lock') + '</span></div>' : '') + '</div>';
  }
  function kartuAkses(a, b) {
    if (a.status === 'aktif') return '<div class="ringkas"><div class="atas"><span>Masa Akses</span><span class="btn-ikon">' + ik('calendar-check', 'k') + '</span></div><div><div class="nilai">' + a.sisa + ' hari tersisa</div><div class="sub">Berlaku sampai ' + F.tgl(a.berakhir) + '</div></div></div>';
    var tertunda = b.bayar && (b.bayar.status === 'menunggu' || b.bayar.status === 'dicek_koordinator');
    var judul = a.status === 'kedaluwarsa' ? 'Akses Berakhir' : a.status === 'dicabut' ? 'Akses Dicabut' : tertunda ? 'Sedang Diperiksa' : 'Akses Belum Aktif';
    var sub = a.status === 'kedaluwarsa' ? 'Berakhir ' + F.tgl(a.berakhir) + '. Perpanjang untuk menonton lagi.' : a.status === 'dicabut' ? 'Hubungi koordinator sekolah.' : tertunda ? 'Bukti transfer Anda sedang diverifikasi.' : 'Selesaikan pembayaran untuk membuka 18 video.';
    return '<div class="ringkas salem"><div class="atas"><span>Masa Akses</span><span class="btn-ikon">' + ik(tertunda ? 'clock' : 'lock', 'k') + '</span></div><div><div class="nilai" style="font-size:21px">' + judul + '</div><div class="sub">' + sub + '</div></div>' +
      (!tertunda && a.status !== 'dicabut' ? '<a class="btn primer kecil" href="#/bayar" style="justify-self:start">' + (a.status === 'kedaluwarsa' ? 'Perpanjang' : 'Bayar Sekarang') + '</a>' : '') + '</div>';
  }

  /* ================= BERANDA ================= */
  Router.daftar('beranda', { judul: 'Beranda', peran: SISWA, kerangka: 'kartu',
    muat: function () { return [['auth.boot', {}]]; },
    render: function (ctx) {
      return Q('auth.boot', {}).then(function (b) {
        if (ctx.basi()) return;
        var a = b.akses || { status: 'belum' }, pg = b.progres || {}, l = pg.lanjut, me = b.me, set = b.setelan || {};
        var st = b.bayar ? b.bayar.status : '';
        var kartuBayar = '<div class="ringkas ' + (st === 'disetujui' ? '' : st === 'ditolak' ? 'salem' : 'abu') + '"><div class="atas"><span>Pembayaran</span><span class="btn-ikon">' + ik('credit-card', 'k') + '</span></div><div><div class="nilai" style="font-size:21px">' +
          ({ disetujui: 'Disetujui', menunggu: 'Menunggu Cek', dicek_koordinator: 'Dicek Koordinator', ditolak: 'Ditolak' }[st] || 'Belum Bayar') + '</div><div class="sub">' + (st === 'ditolak' ? esc(b.bayar.alasan || 'Unggah ulang bukti') : F.rp(set.BIAYA) + ' · akses ' + set.MASA_AKSES_HARI + ' hari') + '</div></div></div>';
        var lanjut = '';
        if (l && a.status === 'aktif') lanjut = '<section class="tumpuk"><div class="baris antara"><h3>' + (l.persen > 0 ? 'Lanjutkan Menonton' : 'Mulai Belajar') + '</h3><a class="tautan" href="#/video">Lihat Semua</a></div>' +
          '<a class="kartu-video sorot interaktif" href="#/putar/' + esc(l.id) + '" style="text-decoration:none;color:inherit">' + thumb(l, true) + '<span class="lencana lav" style="justify-self:start">' + esc(l.kompetensi) + '</span><h3>' + esc(l.judul) + '</h3>' +
          '<div class="baris antara meta"><span>' + ik('clock', 'k') + (l.posisi ? 'Terakhir ' + F.durasi(l.posisi) + (l.durasi ? ' / ' + F.durasi(l.durasi) : '') : 'Belum ditonton') + '</span><span class="tebal">' + l.persen + '%</span></div><div class="bilah tipis"><i style="width:' + l.persen + '%"></i></div>' +
          '<span class="btn primer penuh">' + ik('play') + (l.persen > 0 ? 'Lanjutkan' : 'Tonton Video') + '</span></a></section>';
        var umum = set.PENGUMUMAN ? '<section class="kartu gelap tumpuk"><div class="baris"><span class="btn-ikon" style="background:var(--oranye);border:0;color:#fff;border-radius:12px">' + ik('message-square') + '</span><div><h3>Pengumuman</h3><small class="pudar">' + esc(set.NAMA_INSTITUSI) + '</small></div></div><p style="color:#D4D4D8;white-space:pre-line">' + esc(set.PENGUMUMAN) + '</p></section>' : '';
        ctx.el.innerHTML = '<div class="sapa"><div><h1>Halo, ' + esc(String(me.nama).split(' ')[0]) + ' 👋</h1><p>' + esc(me.sekolah.nama) + (me.sekolah.kota ? ' · ' + esc(me.sekolah.kota) : '') + '</p></div><button class="btn-ikon" data-aksi="tema" aria-label="Ganti tema">' + ik('moon') + '</button></div>' +
          '<div class="tumpuk lebar"><div class="geser-ringkas" id="ringkasSiswa">' + kartuAkses(a, b) +
          '<div class="ringkas abu"><div class="atas"><span>Progres Belajar</span><span class="btn-ikon">' + ik('trending-up', 'k') + '</span></div><div><div class="nilai">' + pg.selesai + ' / ' + pg.total + ' Video</div><div class="sub">' + pg.persen + '% materi selesai</div></div><div class="bilah tipis"><i style="width:' + pg.persen + '%"></i></div></div>' + kartuBayar + '</div>' +
          lanjut + umum +
          '<section class="kartu tumpuk" data-pasang ' + (App.pasangPrompt() ? '' : 'hidden') + '><div class="baris"><span class="btn-ikon">' + ik('smartphone') + '</span><div style="flex:1"><h3>Pasang di HP</h3><p class="pudar kecil">Buka lebih cepat dari layar utama, tanpa Play Store.</p></div><button class="btn primer kecil" data-aksi="pasang">Pasang</button></div></section>' +
          '</div>';
        ctx.aksi.tema = App.tema;
        ctx.aksi.pasang = function () { if (!App.pasang()) Router.ke('#/pasang'); };
        ctx.nanti.push(function () { var g = $('#ringkasSiswa'); if (g && W.innerWidth >= 1024) { g.className = 'grid-ringkas'; } });
      });
    } });

  /* ================= DAFTAR VIDEO ================= */
  Router.daftar('video', { judul: 'Video Kompetensi', peran: SISWA, kerangka: 'video',
    muat: function () { return [['video.list', {}]]; },
    render: function (ctx) {
      var h = W.HST.video = W.HST.video || { f: 'semua', q: '' };
      return Q('video.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var lolos = d.video.filter(function (v) {
          if (h.q && (v.judul + ' ' + v.kompetensi).toLowerCase().indexOf(h.q.toLowerCase()) === -1) return false;
          return h.f === 'semua' || (h.f === 'belum' && v.persen === 0) || (h.f === 'sedang' && v.persen > 0 && v.persen < 90) || (h.f === 'selesai' && v.persen >= 90);
        });
        var selesai = d.video.filter(function (v) { return v.persen >= 90; }).length, terkunci = d.akses !== 'aktif';
        var chip = function (k, l) { return '<button class="chip' + (h.f === k ? ' aktif' : '') + '" data-aksi="saring" data-f="' + k + '">' + l + '</button>'; };
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Video Kompetensi</h1><p>' + d.video.length + ' video · ' + selesai + ' selesai</p></div></div>' +
          (terkunci ? '<div class="catatan kuning" style="margin-bottom:16px">' + ik('lock') + '<span>' + (d.akses === 'kedaluwarsa' ? 'Masa akses Anda telah berakhir.' : 'Video terkunci sampai pembayaran disetujui.') + ' <a class="tautan" href="#/bayar">Buka Pembayaran →</a></span></div>' : '') +
          '<div class="tumpuk"><div class="chips">' + chip('semua', 'Semua') + chip('belum', 'Belum ditonton') + chip('sedang', 'Sedang ditonton') + chip('selesai', 'Selesai') + '</div>' +
          '<div class="cari"><input id="cariVideo" placeholder="Cari judul atau kompetensi…" value="' + esc(h.q) + '" aria-label="Cari video">' + ik('search') + '</div>' +
          (lolos.length ? '<div class="grid-video">' + lolos.map(function (v, i) {
            var pertama = !terkunci && v.persen < 90 && lolos.filter(function (x) { return x.persen < 90; })[0] === v;
            return '<a class="kartu-video interaktif' + (pertama ? ' sorot' : '') + '" href="' + (v.terkunci ? '#/bayar' : '#/putar/' + esc(v.id)) + '" style="text-decoration:none;color:inherit">' + thumb(v) +
              '<span class="lencana lav" style="justify-self:start">' + esc(v.kompetensi || 'Kompetensi') + '</span><h3>' + esc(v.judul) + '</h3>' +
              '<div class="meta"><span>' + ik('clock', 'k') + (v.durasi ? F.durasi(v.durasi) : '—') + '</span><span>' + (v.persen >= 90 ? 'Selesai' : v.persen > 0 ? v.persen + '% ditonton' : 'Belum ditonton') + '</span></div>' +
              (v.persen > 0 ? '<div class="bilah tipis"><i style="width:' + Math.min(100, v.persen) + '%"></i></div>' : '') +
              (v.terkunci ? '<span class="btn penuh kecil" style="background:var(--redup);border-color:var(--garis)">' + ik('lock', 'k') + 'Terkunci</span>' : '<span class="btn ' + (v.persen >= 90 ? '' : 'primer') + ' penuh kecil">' + ik('play', 'k') + (v.persen >= 90 ? 'Tonton Ulang' : v.persen > 0 ? 'Lanjutkan' : 'Tonton Video') + '</span>') + '</a>';
          }).join('') + '</div>' : '<div class="kartu">' + U.kosong('Tidak ada video', 'Coba ganti saringan atau kata kunci.', 'film') + '</div>') + '</div>';
        ctx.aksi.saring = function (t) { h.f = t.getAttribute('data-f'); Router.tampilkan({ diam: true }); };
        var cari = $('#cariVideo', ctx.el); cari.addEventListener('input', U.debounce(function () { h.q = cari.value.trim(); Router.tampilkan({ diam: true }); ctx.nanti.length = 0; }, 250));
        ctx.nanti.push(function () { if (h.q) { var c = $('#cariVideo'); c.focus(); c.setSelectionRange(c.value.length, c.value.length); } });
      });
    } });

  /* ================= PEMUTAR ================= */
  Router.daftar('putar', { judul: 'Putar Video', peran: SEMUA, kerangka: 'kartu',
    render: function (ctx) {
      var id = ctx.param[0];
      ctx.tanpaSegar = true;
      return Q('video.putar', { id: id }, { paksa: true }).then(function (v) {
        if (ctx.basi()) return;
        var siswa = Sesi.peran === 'siswa', kembali = siswa ? '#/video' : '#/video-kelola';
        ctx.el.innerHTML = '<a class="kembali" href="' + kembali + '">' + ik('arrow-left', 'k') + (siswa ? 'Daftar Video' : 'Kelola Video') + '</a>' +
          '<div class="tata-putar"><div class="tumpuk">' +
          '<div class="pemutar" id="pemutar">' + (v.url ? '<iframe id="bunny" src="' + esc(v.url) + '" loading="eager" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" referrerpolicy="origin" title="' + esc(v.judul) + '"></iframe>' :
            '<div class="layar-pesan"><div>' + ik('film', 'b') + '</div><b>Video belum tersedia</b><p style="color:#A1A1AA;max-width:420px;font-size:14px">' + esc(v.pesan) + '</p></div>') +
          '<div class="watermark" id="wm" style="left:8%;top:10%">' + esc(v.watermark.nama) + ' · ' + esc(v.watermark.email) + ' · <span id="wmJam"></span></div>' +
          '<button class="tombol-layar" id="bLayar" aria-label="Layar penuh">' + ik('maximize', 'k') + '</button></div>' +
          '<p class="kecil pudar" style="text-align:right;margin-top:-8px">Watermark berpindah posisi tiap 20–30 detik</p>' +
          '<div><span class="lencana lav">' + esc(v.kompetensi) + '</span><h1 style="margin-top:10px">' + esc(v.judul) + '</h1><p class="pudar" style="margin-top:4px">Video ' + v.urutan + ' dari ' + v.total + (v.durasi ? ' · ' + F.durasi(v.durasi) : '') + '</p></div>' +
          (v.deskripsi ? '<p style="white-space:pre-line">' + esc(v.deskripsi) + '</p>' : '') + '</div>' +
          '<div class="tumpuk"><div class="kartu rapat tumpuk" style="gap:10px"><div class="baris antara"><span class="tebal kecil">Terakhir ditonton <span id="posTxt">' + F.durasi(v.posisi) + '</span></span><span class="tebal kecil aksen" id="pctTxt">' + v.persen + '%</span></div><div class="bilah"><i id="pctBar" style="width:' + v.persen + '%"></i></div></div>' +
          '<div class="grid-2" style="gap:10px">' + (v.sebelum ? '<a class="btn" href="#/putar/' + esc(v.sebelum) + '">' + ik('chevron-left') + 'Sebelumnya</a>' : '<span></span>') +
          (v.sesudah ? '<a class="btn primer" href="#/putar/' + esc(v.sesudah) + '">Berikutnya' + ik('chevron-right') + '</a>' : '<a class="btn" href="' + kembali + '">Selesai</a>') + '</div>' +
          '<div class="pita">' + ik('shield-check') + '<span>Aktivitas menonton dicatat untuk keamanan. Dilarang merekam atau menyebarkan video.</span></div></div></div>';
        ctx.nanti.push(function () { pasangPemutar(ctx, v, siswa); });
      });
    } });

  function pasangPemutar(ctx, v, siswa) {
    var wrap = $('#pemutar'), wm = $('#wm'), jam = $('#wmJam'), frame = $('#bunny');
    var st = { pos: v.posisi || 0, dur: v.durasi || 0, last: null, delta: 0, main: false, persen: v.persen || 0, kirim: 0 };
    var tikJam = function () { var d = new Date(); jam.textContent = ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
    var pindah = function () { wm.style.left = (4 + Math.random() * 58) + '%'; wm.style.top = (6 + Math.random() * 74) + '%'; tWm = setTimeout(pindah, 20000 + Math.random() * 10000); };
    tikJam(); var tJam = setInterval(tikJam, 30000), tWm = setTimeout(pindah, 1500);
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    $('#bLayar').onclick = function () {
      if (document.fullscreenElement) return document.exitFullscreen();
      if (wrap.requestFullscreen) wrap.requestFullscreen().then(function () { try { screen.orientation.lock('landscape').catch(function () { }); } catch (e) { } }).catch(function () { semu(); });
      else if (wrap.webkitRequestFullscreen) wrap.webkitRequestFullscreen(); else semu();
    };
    function semu() { var on = wrap.style.position === 'fixed'; wrap.style.cssText = on ? '' : 'position:fixed;inset:0;z-index:95;border-radius:0;aspect-ratio:auto'; }
    function kirim(akhir) {
      if (!siswa || (!st.delta && !akhir)) return;
      var d = Math.round(st.delta); st.delta = 0;
      var p = { id: v.id, posisi: Math.round(st.pos), durasi: Math.round(st.dur), detik: d, selesai: !!akhir };
      if (akhir === 'tutup') { API.suar('video.progres', p); return; }
      API.panggil('video.progres', p, { diam: true }).then(function (r) { st.persen = Math.max(st.persen, r.persen); }).catch(function () { st.delta += d; });
    }
    function ui() {
      if (st.dur) st.persen = Math.max(st.persen, Math.round(st.pos / st.dur * 100));
      $('#posTxt').textContent = F.durasi(st.pos); $('#pctTxt').textContent = Math.min(100, st.persen) + '%'; $('#pctBar').style.width = Math.min(100, st.persen) + '%';
    }
    function pesan(e) {
      if (!frame || e.source !== frame.contentWindow) return;
      var m = e.data; if (typeof m === 'string') { try { m = JSON.parse(m); } catch (x) { return; } }
      if (!m || m.context !== 'player.js') return;
      if (m.event === 'ready') ['timeupdate', 'play', 'pause', 'ended'].forEach(function (ev) { frame.contentWindow.postMessage(JSON.stringify({ context: 'player.js', version: '0.0.11', method: 'addEventListener', value: ev, listener: ev }), '*'); });
      else if (m.event === 'timeupdate' && m.value) {
        var s = Number(m.value.seconds) || 0; if (m.value.duration) st.dur = Number(m.value.duration);
        if (st.last !== null && s > st.last && s - st.last < 3) st.delta += s - st.last;
        st.last = s; st.pos = s; ui();
      } else if (m.event === 'play') { st.main = true; st.last = null; }
      else if (m.event === 'pause') { st.main = false; kirim(); }
      else if (m.event === 'ended') { st.main = false; st.pos = st.dur; ui(); kirim(true); }
    }
    W.addEventListener('message', pesan);
    var tPing = setInterval(function () { if (st.delta >= 1) kirim(); }, 30000);
    var tutup = function () { if (document.visibilityState === 'hidden') kirim('tutup'); };
    document.addEventListener('visibilitychange', tutup);
    var pagehide = function () { kirim('tutup'); }; W.addEventListener('pagehide', pagehide);
    ctx.bersih = function () {
      kirim(); clearInterval(tPing); clearInterval(tJam); clearTimeout(tWm);
      W.removeEventListener('message', pesan); document.removeEventListener('visibilitychange', tutup); W.removeEventListener('pagehide', pagehide);
      if (document.fullscreenElement) document.exitFullscreen().catch(function () { });
      if (siswa) setTimeout(function () { Data.ambil('video.list', {}, { paksa: true }).catch(function () { }); Data.ambil('auth.boot', {}, { paksa: true }).catch(function () { }); }, 50);
    };
  }

  /* ================= PEMBAYARAN ================= */
  var BANK = ['BRI', 'BCA', 'Mandiri', 'BNI', 'BSI', 'BTN', 'CIMB Niaga', 'Bank Daerah', 'DANA', 'OVO', 'GoPay', 'ShopeePay', 'Lainnya'];
  Router.daftar('bayar', { judul: 'Pembayaran', peran: SISWA, kerangka: 'kartu',
    muat: function () { return [['auth.boot', {}]]; },
    render: function (ctx) {
      return Q('auth.boot', {}).then(function (b) {
        if (ctx.basi()) return;
        var set = b.setelan, bayar = b.bayar, a = b.akses || {}, st = bayar ? bayar.status : '';
        var tertunda = st === 'menunggu' || st === 'dicek_koordinator', bolehUnggah = !tertunda && (a.status !== 'aktif' || a.sisa <= 7);
        var langkah = [['Bukti dikirim', bayar ? F.tglPendek(bayar.tanggal) : ''], ['Dicek koordinator', ''], ['Disetujui', ''], ['Akses aktif', a.status === 'aktif' ? 'sampai ' + F.tgl(a.berakhir) : '']];
        var lvl = !bayar ? -1 : st === 'menunggu' ? 1 : st === 'dicek_koordinator' ? 2 : st === 'disetujui' ? 4 : 1;
        var stepper = '<div class="stepper">' + langkah.map(function (l, i) {
          var k = st === 'ditolak' && i === 1 ? 'gagal' : i < lvl ? 'selesai' : i === lvl && st !== 'ditolak' ? 'kini' : '';
          return '<div class="' + k + '"><span class="t">' + (k === 'selesai' ? ik('check', 'k') : k === 'gagal' ? ik('x', 'k') : (i + 1)) + '</span><div><b>' + l[0] + '</b>' + (l[1] ? '<small>' + esc(l[1]) + '</small>' : '') + '</div></div>';
        }).join('') + '</div>';
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Pembayaran</h1><p>Transfer biaya administrasi, lalu unggah bukti transfer.</p></div></div><div class="dua-kolom">' +
          '<div class="tumpuk"><div class="ringkas"><div class="atas"><span>Biaya Administrasi</span><span class="btn-ikon">' + ik('wallet', 'k') + '</span></div><div><div class="nilai">' + F.rp(set.BIAYA) + '</div><div class="sub">Akses 18 video selama ' + set.MASA_AKSES_HARI + ' hari</div></div></div>' +
          '<div class="kartu tumpuk"><h3>Transfer ke</h3><div><small class="pudar">' + esc(set.BANK_NAMA) + '</small><div class="rek"><span class="nomor">' + esc(set.BANK_REKENING) + '</span><button class="btn kecil" data-aksi="salin">' + ik('copy', 'k') + 'Salin</button></div><small class="pudar">a.n. ' + esc(set.BANK_ATAS_NAMA) + '</small></div>' +
          '<div class="catatan info">' + ik('info') + '<span>Transfer tepat <b>' + F.rp(set.BIAYA) + '</b> agar cepat diverifikasi.</span></div></div>' +
          '<div class="kartu tumpuk"><h3>Status Pembayaran</h3>' + (bayar ? stepper : '<p class="pudar">Belum ada bukti yang dikirim.</p>') + '</div></div>' +
          '<div class="tumpuk">' +
          (st === 'ditolak' ? '<div class="ringkas salem"><div class="atas"><span class="lencana merah">Ditolak</span></div><div><b>Bukti belum dapat diterima</b><p class="sub" style="font-size:14px;margin-top:4px">Alasan: ' + esc(bayar.alasan || '-') + '</p></div></div>' : '') +
          (tertunda ? '<div class="kartu tumpuk" style="justify-items:center;text-align:center;padding:40px 24px"><div class="kosong" style="padding:0"><div class="bulat">' + ik('clock', 'b') + '</div><b>Bukti sedang diperiksa</b><p>Dikirim ' + F.tgl(bayar.tanggal) + ' · ' + F.rp(bayar.nominal) + '. Kami akan mengabari lewat WhatsApp/email setelah disetujui.</p></div></div>' : '') +
          (a.status === 'aktif' && !bolehUnggah ? '<div class="kartu tumpuk">' + U.kosong('Akses Anda aktif', 'Berlaku sampai ' + F.tgl(a.berakhir) + '. Perpanjangan bisa diajukan 7 hari sebelum berakhir.', 'circle-check', '<a class="btn primer" href="#/video">' + ik('play') + 'Tonton Video</a>') + '</div>' : '') +
          (bolehUnggah ? '<form class="kartu tumpuk" id="fBayar" novalidate><h3>' + (st === 'ditolak' ? 'Unggah Ulang Bukti Transfer' : 'Unggah Bukti Transfer') + '</h3>' +
            '<label class="dropzone" id="dz"><input type="file" id="fBukti" accept="image/jpeg,image/png,image/webp,application/pdf" hidden><span class="bulat">' + ik('upload') + '</span><b>Ketuk untuk pilih foto bukti transfer</b><span class="pudar kecil">JPG/PNG/PDF, maks 2 MB · foto otomatis diperkecil</span></label>' +
            '<div id="pratinjau" hidden></div>' +
            '<div class="grid-2"><div class="medan"><label for="bTgl">Tanggal Transfer <span class="wajib">*</span></label><input type="date" id="bTgl" name="tanggal_transfer" value="' + new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10) + '"></div>' +
            '<div class="medan"><label for="bNom">Nominal Ditransfer <span class="wajib">*</span></label><input id="bNom" name="nominal" inputmode="numeric" value="' + esc(set.BIAYA) + '"></div></div>' +
            '<div class="medan"><label for="bBank">Bank / Dompet Pengirim</label><select id="bBank" name="bank_pengirim">' + BANK.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></div>' +
            '<div class="medan" data-medan="berkas"><input type="hidden" name="berkas"></div>' +
            '<button class="btn primer penuh" id="bKirim" type="submit">' + ik('send') + 'Kirim Bukti</button></form>' : '') +
          '</div></div>';
        ctx.aksi.salin = function () { U.salin(set.BANK_REKENING, 'Nomor rekening'); };
        if (!bolehUnggah) return;
        var f = $('#fBayar', ctx.el), inp = $('#fBukti', ctx.el), dz = $('#dz', ctx.el), prv = $('#pratinjau', ctx.el), data = '';
        function pilih(file) {
          if (!file) return;
          U.kompresGambar(file, 1600, .8).then(function (d) {
            data = d; dz.hidden = true; prv.hidden = false;
            prv.innerHTML = '<div class="baris" style="padding:12px;border:1px solid var(--garis);border-radius:12px">' + (/^data:image/.test(d) ? '<img src="' + d + '" alt="Pratinjau bukti" style="width:84px;height:84px;object-fit:cover;border-radius:10px">' : '<span class="btn-ikon">' + ik('file-text') + '</span>') +
              '<div style="flex:1;min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(file.name) + '</b><span class="pudar kecil">' + Math.round(d.length * .75 / 1024) + ' KB siap dikirim</span></div><button type="button" class="tautan" id="gantiBukti">Ganti</button></div>';
            $('#gantiBukti').onclick = function () { inp.value = ''; inp.click(); };
          }).catch(function (e) { U.toast(e.message, 'galat'); });
        }
        inp.onchange = function () { pilih(inp.files[0]); };
        ['dragover', 'dragenter'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('seret'); }); });
        ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('seret'); if (ev === 'drop') pilih(e.dataTransfer.files[0]); }); });
        f.onsubmit = function (e) {
          e.preventDefault();
          if (!data) { U.toast('Pilih foto bukti transfer dulu.', 'peringatan'); return; }
          var p = U.dataForm(f); p.berkas = data; p.nominal = String(p.nominal).replace(/\D/g, '');
          if (Number(p.nominal) !== Number(set.BIAYA) && !confirm('Nominal berbeda dari biaya ' + F.rp(set.BIAYA) + '. Tetap kirim?')) return;
          U.sibuk($('#bKirim'), function () { return T('bayar.kirim', p, { sesudah: [['auth.boot', {}]] }); })
            .then(function () { U.toast('Bukti terkirim. Kami akan memeriksanya.', 'sukses'); Router.muatUlang(); })
            .catch(function (er) { U.tampilGalat(f, er); });
        };
      });
    } });

  /* ================= PROFIL ================= */
  Router.daftar('profil', { judul: 'Profil', peran: SISWA, kerangka: 'kartu',
    muat: function () { return [['auth.boot', {}]]; },
    render: function (ctx) {
      return Q('auth.boot', {}).then(function (b) {
        if (ctx.basi()) return;
        var me = b.me, a = b.akses || {};
        var baris = function (i, l, v, aksi) { return '<div>' + ik(i) + '<div style="flex:1;min-width:0"><small>' + l + '</small><b>' + v + '</b></div>' + (aksi || '') + '</div>'; };
        ctx.el.innerHTML = '<div class="dua-kolom"><div class="tumpuk"><div class="kartu tumpuk" style="justify-items:center;text-align:center"><span class="avatar besar">' + esc(F.inisial(me.nama)) + '</span><div><h2>' + esc(me.nama) + '</h2><p class="pudar">' + esc(me.email) + '</p></div>' + U.lencanaStatus(a.status) + '</div>' +
          '<div class="kartu tumpuk"><div class="baris"><span class="btn-ikon">' + ik('smartphone') + '</span><div style="flex:1"><b>Perangkat Aktif</b><div class="pudar kecil">' + esc(me.perangkat || 'Perangkat ini') + ' · ' + F.waktu(me.terakhir) + '</div></div><span class="lencana hijau">Perangkat ini</span></div>' +
          '<p class="kecil pudar">Login di perangkat lain akan mengeluarkan sesi ini secara otomatis.</p></div></div>' +
          '<div class="tumpuk"><div class="kartu"><div class="daftar-info">' + baris('school', 'Sekolah', esc(me.sekolah.nama) + '<span class="pudar"> · ' + esc(me.sekolah.kota) + '</span>') + baris('users', 'Kelas', esc(me.kelas)) +
          baris('phone', 'Nomor WhatsApp', esc(F.hp(me.no_wa)), '<button class="tautan" data-aksi="ubahWa">Ubah</button>') +
          baris('calendar-check', 'Masa Akses', a.status === 'aktif' ? 'Sampai ' + F.tgl(a.berakhir) + ' (' + a.sisa + ' hari)' : U.lencanaStatus(a.status)) + '</div></div>' +
          '<div class="kartu tanpa-pad"><div style="display:grid">' +
          '<button class="btn hantu penuh" style="justify-content:flex-start;border-radius:0;min-height:52px" data-aksi="ketentuan">' + ik('file-text') + 'Lihat Ketentuan Akses</button>' +
          '<a class="btn hantu penuh" style="justify-content:flex-start;border-radius:0;min-height:52px" href="#/pasang">' + ik('smartphone') + 'Pasang Aplikasi di HP</a>' +
          '<button class="btn hantu penuh" style="justify-content:flex-start;border-radius:0;min-height:52px" data-aksi="tema">' + ik('moon') + 'Ganti Tema Terang/Gelap</button></div></div>' +
          '<button class="btn merah penuh" data-aksi="keluar">' + ik('log-out') + 'Keluar</button></div></div>';
        ctx.aksi.tema = App.tema;
        ctx.aksi.keluar = function () { U.konfirmasi('Keluar dari Portal?', 'Anda perlu masuk dengan Google lagi.', 'Keluar').then(function (y) { if (y) App.keluar(); }); };
        ctx.aksi.ketentuan = function () { U.modal('Ketentuan Akses', '<div class="disclaimer"><ol>' + b.disclaimer.poin.map(function (p) { return '<li>' + ik('circle-check') + '<span>' + esc(p) + '</span></li>'; }).join('') + '</ol><span class="kecil" style="color:#A1A1AA">Versi ' + esc(b.disclaimer.versi) + '</span></div>', '<button class="btn primer" data-tutup>Mengerti</button>'); };
        ctx.aksi.ubahWa = function () {
          var m = U.modal('Ubah Nomor WhatsApp', '<form id="fWa" class="tumpuk"><div class="medan"><label for="nWa">Nomor WhatsApp</label><input id="nWa" name="no_wa" inputmode="tel" value="' + esc(me.no_wa) + '"><span class="bantu">Dipakai untuk notifikasi pembayaran & pengingat.</span></div></form>', '<button class="btn" data-tutup>Batal</button><button class="btn primer" id="sWa">Simpan</button>');
          $('#sWa', m).onclick = function () { var f = $('#fWa', m); U.sibuk(this, function () { return T('siswa.profil', U.dataForm(f), { sesudah: [['auth.boot', {}]] }); }).then(function () { U.tutupLapis(); U.toast('Nomor tersimpan.', 'sukses'); Router.muatUlang(); }).catch(function (e) { U.tampilGalat(f, e); }); };
        };
      });
    } });

  /* ================= PASANG APLIKASI (semua peran) ================= */
  Router.daftar('pasang', { judul: 'Pasang Aplikasi', peran: SEMUA,
    render: function (ctx) {
      var terpasang = W.matchMedia && matchMedia('(display-mode: standalone)').matches, bisa = !!App.pasangPrompt(), ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Pasang <span class="aksen">Aplikasi</span></h1><p>Portal UKOM bisa dipasang seperti aplikasi: ikon di layar utama, terbuka layar penuh, lebih cepat.</p></div></div>' +
        '<div class="grid-ringkas" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">' +
        '<div class="ringkas"><div class="atas"><b>Status perangkat ini</b><span class="btn-ikon">' + ik('smartphone', 'k') + '</span></div><div><div class="nilai" style="font-size:21px">' + (terpasang ? 'Sudah terpasang' : bisa ? 'Siap dipasang' : 'Pasang lewat menu browser') + '</div><div class="sub">' + (terpasang ? 'Anda sedang membuka versi aplikasi.' : 'Tanpa Play Store / App Store, ukuran kecil.') + '</div></div>' +
        (bisa && !terpasang ? '<button class="btn primer" data-aksi="pasang" style="justify-self:start">' + ik('download') + 'Pasang Sekarang</button>' : '') + '</div>' +
        '<div class="kartu tumpuk"><h3>' + ik('smartphone') + ' Android (Chrome)</h3><ol style="margin:0;padding-left:20px;display:grid;gap:6px"><li>Buka portal di <b>Chrome</b>.</li><li>Ketuk menu <b>⋮</b> di kanan atas.</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li></ol></div>' +
        '<div class="kartu tumpuk' + (ios ? ' sorot' : '') + '"><h3>' + ik('smartphone') + ' iPhone (Safari)</h3><ol style="margin:0;padding-left:20px;display:grid;gap:6px"><li>Buka portal di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambahkan ke Layar Utama</b> → <b>Tambah</b>.</li></ol></div></div>' +
        '<div class="catatan info" style="margin-top:16px">' + ik('info') + '<span>Video tetap diputar online. Satu akun hanya aktif di satu perangkat; memasang di HP lain akan mengeluarkan sesi di HP sebelumnya.</span></div>';
      ctx.aksi.pasang = function () { if (!App.pasang()) U.toast('Gunakan menu browser untuk memasang.', 'info'); };
    } });
})(window);
