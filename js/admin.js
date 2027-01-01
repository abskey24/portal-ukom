/* admin.js — Panel admin: Dashboard, Data Siswa, Detail, Progres, Verifikasi, Kecurangan, CRM, Blast, Sekolah, Video, Admin, Impor, Pengaturan. */
(function (W) {
  'use strict';
  var $ = U.$, $$ = U.$$, esc = U.esc, ik = U.ikon, F = U.F;
  var ADM = ['admin', 'super_admin'], SA = ['super_admin'];
  var boot = function () { return Sesi.boot || {}; };
  var isSA = function () { return Sesi.peran === 'super_admin'; };
  var hst = function (k, def) { return (W.HST[k] = W.HST[k] || def); };

  function pilihSekolah(nilai, nama) {
    if (!isSA()) return '';
    return '<select class="pilih-pil" name="' + (nama || 'id_sekolah') + '" aria-label="Sekolah"><option value="">Semua Sekolah</option>' + (boot().sekolah || []).map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === nilai ? ' selected' : '') + '>' + esc(s.nama) + '</option>'; }).join('') + '</select>';
  }
  function pilihProvinsi(nilai) {
    if (!isSA()) return '';
    return '<select class="pilih-pil" name="provinsi" aria-label="Provinsi"><option value="">Semua Provinsi</option>' + (boot().provinsi || []).map(function (p) { return '<option' + (p === nilai ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select>';
  }
  function pilihan(nama, nilai, opsi, label) { return '<select class="pilih-pil" name="' + nama + '" aria-label="' + esc(label || nama) + '">' + opsi.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(nilai) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }
  /* Saringan: setiap perubahan menyimpan state halaman lalu render ulang tanpa kedip. */
  function ikatSaringan(ctx, h, kunciCari) {
    ctx.on('change', 'select.pilih-pil', function (e, t) { h[t.name] = t.value; h.hal = 1; Router.tampilkan({ diam: true }); });
    var c = $('input[data-cari]', ctx.el);
    if (c) { c.addEventListener('input', U.debounce(function () { h[kunciCari || 'q'] = c.value.trim(); h.hal = 1; Router.tampilkan({ diam: true }); }, 300)); if (h.q) ctx.nanti.push(function () { var x = $('input[data-cari]'); if (x && document.activeElement !== x && h._fokus) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }); c.addEventListener('focus', function () { h._fokus = true; }); c.addEventListener('blur', function () { h._fokus = false; }); }
    ctx.on('click', '[data-hal]', function (e, t) { if (t.disabled) return; h.hal = Number(t.getAttribute('data-hal')); Router.tampilkan({ diam: true }); });
  }
  function cari(nilai, ph) { return '<div class="cari"><input data-cari value="' + esc(nilai || '') + '" placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '">' + ik('search') + '</div>'; }
  function saring(o) { var p = {}; Object.keys(o).forEach(function (k) { if (k.charAt(0) !== '_' && o[k] !== '' && o[k] !== undefined) p[k] = o[k]; }); return p; }
  function orang(nama, sub) { return '<div class="orang"><span class="avatar">' + esc(F.inisial(nama)) + '</span><div class="teks"><div>' + esc(nama) + '</div><div class="pudar kecil">' + esc(sub || '') + '</div></div></div>'; }
  function kartuRingkas(label, nilai, ikon, kelas, sub) { return '<div class="ringkas ' + (kelas || '') + '"><div class="atas"><span>' + label + '</span><span class="btn-ikon">' + ik(ikon, 'k') + '</span></div><div><div class="nilai">' + nilai + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div></div>'; }

  /* ================= DASHBOARD ================= */
  Router.daftar('dashboard', { judul: 'Dashboard', peran: ADM, kerangka: 'kartu',
    judulAtas: 'Selamat datang di <span class="aksen">Portal UKOM</span>',
    muat: function () { return [['dash.data', saring(hst('dash', { id_sekolah: '', provinsi: '' }))]]; },
    render: function (ctx) {
      var h = hst('dash', { id_sekolah: '', provinsi: '' }), sa = isSA();
      return Q('dash.data', saring(h)).then(function (d) {
        if (ctx.basi()) return;
        var s = d.stat, dn = d.donat;
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Dashboard</h1><p>' + (sa ? 'Ringkasan seluruh sekolah mitra' : esc((boot().me.sekolah || {}).nama || '')) + '</p></div><div class="aksi">' + pilihProvinsi(h.provinsi) + pilihSekolah(h.id_sekolah) +
          '<button class="btn-ikon" data-aksi="segar" aria-label="Segarkan">' + ik('refresh-cw') + '</button></div></div>' +
          '<div class="grid-ringkas" style="margin-bottom:20px">' + kartuRingkas('Total Siswa', F.angka(s.siswa), 'users', '', sa && !h.id_sekolah ? F.angka(s.sekolah) + ' sekolah aktif' : '') +
          kartuRingkas('Menunggu Verifikasi', F.angka(s.menunggu), 'clock', 'abu') + kartuRingkas('Akses Aktif', F.angka(s.aktif), 'circle-check', 'salem', F.angka(s.selesaiSemua) + ' tuntas 18 video') +
          (sa ? kartuRingkas('Pendapatan', F.rpRingkas(s.pendapatan), 'wallet', '') : kartuRingkas('Belum Mulai Menonton', F.angka(s.belumMulai), 'play-circle', '')) + '</div>' +
          '<div class="dasbor"><div class="kiri2">' +
          '<div class="kartu"><h3 style="margin-bottom:18px">' + (sa ? 'Siswa per Provinsi' : 'Rata-rata Progres') + '</h3>' + (sa ? U.Grafik.barH(d.provinsi.map(function (x) { return { label: x.label, n: x.n }; })) : U.Grafik.barH(d.progresSekolah, 'kuning', '%')) + '</div>' +
          '<div class="kartu"><h3 style="margin-bottom:18px">Status Pembayaran</h3>' + U.Grafik.donat([{ label: 'Disetujui', n: dn.disetujui, w: '#166534' }, { label: 'Menunggu', n: dn.menunggu, w: '#B45309' }, { label: 'Ditolak', n: dn.ditolak, w: '#991B1B' }, { label: 'Belum bayar', n: dn.belum, w: '#52525B' }]) + '</div>' +
          '<div class="kartu"><h3 style="margin-bottom:12px">Pendaftaran Mingguan</h3>' + U.Grafik.garis(d.minggu) + '</div>' +
          '<div class="kartu"><h3 style="margin-bottom:18px">Rata-rata Progres per Sekolah</h3>' + U.Grafik.barH(d.progresSekolah, 'kuning', '%') + '</div>' +
          '<div class="kartu tanpa-pad" style="grid-column:1/-1"><div class="baris antara" style="padding:20px 20px 12px"><h3>Pembayaran Terbaru</h3><a class="tautan" href="#/verifikasi">Lihat Antrean (' + F.angka(s.menunggu) + ')</a></div>' +
          (d.bayar.length ? '<div class="tabel-bungkus"><table class="tabel ke-kartu"><thead><tr><th>Siswa</th><th>Sekolah</th><th>Nominal</th><th>Status</th></tr></thead><tbody>' + d.bayar.map(function (r) {
            return '<tr class="klik" data-href="#/verifikasi?tab=' + r.status + '"><td class="nama">' + esc(r.nama) + '</td><td data-l="Sekolah" class="pudar">' + esc(r.sekolah) + '</td><td data-l="Nominal" class="angka">' + F.rp(r.nominal) + '</td><td>' + U.lencanaStatus(r.status) + '</td></tr>'; }).join('') + '</tbody></table></div>' : U.kosong('Belum ada pembayaran', '', 'wallet')) + '</div></div>' +
          '<div class="kanan1"><div class="kartu gelap tumpuk"><div class="baris antara"><div class="baris"><span class="btn-ikon" style="background:var(--oranye);border:0;color:#fff;border-radius:12px">' + ik('shield-alert') + '</span><h3>Flag Terbaru</h3></div>' + (d.flagBaru ? '<span class="lencana emas">' + d.flagBaru + ' Baru</span>' : '') + '</div>' +
          (d.flag.length ? '<div class="daftar-gelap">' + d.flag.map(function (f) { return '<div><div><b>' + esc(f.nama) + '</b><small>' + esc(f.jenis) + ' · ' + esc(f.detail) + '</small></div>' + U.lencanaStatus(f.tingkat) + '</div>'; }).join('') + '</div>' : '<p class="pudar">Belum ada aktivitas mencurigakan.</p>') +
          '<a class="btn primer penuh" href="#/kecurangan">Lihat Semua ' + ik('arrow-right') + '</a></div></div></div>';
        ctx.aksi.segar = function () { Data.ambil('dash.data', saring(h), { paksa: true }).then(function () { Router.tampilkan({ diam: true }); }); };
        ctx.on('click', 'tr[data-href]', function (e, t) { Router.ke(t.getAttribute('data-href')); });
        ikatSaringan(ctx, h);
      });
    } });

  /* ================= DATA SISWA ================= */
  var STATUS_SISWA = [['', 'Semua Status'], ['aktif', 'Akses Aktif'], ['belum_bayar', 'Belum Bayar'], ['belum', 'Belum Aktif'], ['kedaluwarsa', 'Kedaluwarsa'], ['dicabut', 'Dicabut'], ['diblokir', 'Diblokir']];
  var KOLOM_SISWA = [{ label: 'Nama', k: 'nama', w: 26 }, { label: 'Email', k: 'email', w: 28 }, { label: 'WhatsApp', k: 'no_wa', w: 16 }, { label: 'Sekolah', k: 'sekolah', w: 28 }, { label: 'Provinsi', k: 'provinsi' }, { label: 'Kelas', k: 'kelas', w: 8 },
    { label: 'Status Akses', v: function (r) { return r.status_akun === 'diblokir' ? 'Diblokir' : r.akses; } }, { label: 'Berakhir', k: 'berakhir', w: 12 }, { label: 'Pembayaran', k: 'bayar' }, { label: 'Video Selesai', v: function (r) { return r.selesai; }, w: 12 }, { label: 'Progres (%)', v: function (r) { return r.persen; }, w: 11 }, { label: 'Terdaftar', k: 'daftar', w: 18 }];
  function eksporSiswa(h, jenis) {
    U.toast('Menyiapkan unduhan…', 'info');
    return Q('siswa.list', Object.assign(saring(h), { per: 'semua', hal: 1 })).then(function (d) {
      var nama = 'Data-Siswa-UKOM-' + new Date().toISOString().slice(0, 10);
      if (jenis === 'xlsx') U.Ekspor.xlsx(nama, 'Data Siswa', KOLOM_SISWA, d.rows);
      else U.Ekspor.pdf('Data Siswa Portal UKOM', KOLOM_SISWA.filter(function (k) { return ['Email', 'Provinsi', 'Terdaftar', 'Berakhir'].indexOf(k.label) === -1; }), d.rows, d.total + ' siswa');
    }).catch(function (e) { U.toast(e.message, 'galat'); });
  }
  Router.daftar('siswa', { judul: 'Data Siswa', peran: ADM, kerangka: 'tabel',
    muat: function (q) { var h = hst('siswa', { q: '', id_sekolah: '', provinsi: '', status: '', hal: 1 }); if (q && q.q !== undefined) h.q = q.q; return [['siswa.list', saring(h)]]; },
    render: function (ctx) {
      var h = hst('siswa', { q: '', id_sekolah: '', provinsi: '', status: '', hal: 1 });
      if (ctx.q.q !== undefined && ctx.q.q !== h._qUrl) { h.q = ctx.q.q; h._qUrl = ctx.q.q; h.hal = 1; }
      return Q('siswa.list', saring(h)).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Data Siswa</h1><p>' + F.angka(d.total) + ' siswa' + (isSA() ? '' : ' di sekolah Anda') + '</p></div><div class="aksi"><button class="btn kecil" data-aksi="xlsx">' + ik('file-spreadsheet', 'k') + 'Unduh Excel</button><button class="btn kecil" data-aksi="pdf">' + ik('file-text', 'k') + 'Unduh PDF</button></div></div>' +
          '<div class="saringan">' + cari(h.q, 'Cari nama, email, atau nomor WA') + pilihSekolah(h.id_sekolah) + pilihProvinsi(h.provinsi) + pilihan('status', h.status, STATUS_SISWA, 'Status') + '</div>' +
          '<div class="kartu tanpa-pad">' + (d.rows.length ? '<div class="tabel-bungkus"><table class="tabel ke-kartu"><thead><tr><th>Siswa</th><th>Sekolah</th><th>Kelas</th><th>Status</th><th>Sisa Akses</th><th>Progres</th><th></th></tr></thead><tbody>' +
            d.rows.map(function (r) {
              return '<tr class="klik" data-id="' + esc(r.id) + '"><td class="lebar">' + orang(r.nama, r.email) + '</td><td data-l="Sekolah" class="sembunyi-hp">' + esc(r.sekolah) + '</td><td data-l="Kelas" class="sembunyi-hp">' + esc(r.kelas) + '</td>' +
                '<td data-l="Status">' + (r.status_akun === 'diblokir' ? U.lencanaStatus('diblokir') : r.akses === 'belum' && r.bayar !== 'belum' ? U.lencanaStatus(r.bayar) : U.lencanaStatus(r.akses)) + (r.flag ? ' <span class="lencana sedang" title="Flag baru">' + ik('triangle-alert', 'k') + r.flag + '</span>' : '') + '</td>' +
                '<td data-l="Sisa" class="angka">' + (r.akses === 'aktif' ? r.sisa + ' hari' : '—') + '</td><td data-l="Progres"><div class="mini-bilah"><div class="bilah"><i style="width:' + (r.total ? Math.round(r.selesai / r.total * 100) : 0) + '%"></i></div>' + r.selesai + '/' + r.total + '</div></td>' +
                '<td class="ka sembunyi-hp"><a class="btn-ikon" href="#/siswa-detail/' + esc(r.id) + '" aria-label="Detail">' + ik('eye', 'k') + '</a></td></tr>';
            }).join('') + '</tbody></table></div>' + U.paginasi(d, null) : U.kosong('Tidak ada siswa', h.q || h.status ? 'Coba ubah kata kunci atau saringan.' : 'Siswa akan muncul setelah mendaftar dengan kode sekolah.', 'users')) + '</div>';
        ctx.on('click', 'tr[data-id]', function (e, t) { if (!e.target.closest('a')) Router.ke('#/siswa-detail/' + t.getAttribute('data-id')); });
        ctx.aksi.xlsx = function () { eksporSiswa(h, 'xlsx'); }; ctx.aksi.pdf = function () { eksporSiswa(h, 'pdf'); };
        ikatSaringan(ctx, h);
      });
    } });

  /* ================= DETAIL SISWA ================= */
  Router.daftar('siswa-detail', { judul: 'Detail Siswa', peran: ADM, kerangka: 'kartu',
    muat: function (q, p) { return p && p[0] ? [['siswa.detail', { id: p[0] }]] : []; },
    render: function (ctx) {
      var id = ctx.param[0];
      return Q('siswa.detail', { id: id }).then(function (d) {
        if (ctx.basi()) return;
        var p = d.profil, a = d.akses, sa = isSA(), sel = d.video.filter(function (v) { return v.persen >= 90; }).length, tot = d.video.length, pct = tot ? Math.round(d.video.reduce(function (t, v) { return t + Math.min(100, v.persen); }, 0) / tot) : 0;
        var r = 42, kel = 2 * Math.PI * r;
        ctx.el.innerHTML = '<a class="kembali" href="#/siswa">' + ik('arrow-left', 'k') + 'Data Siswa</a><div class="kepala-hal"><div class="baris"><h1>' + esc(p.nama) + '</h1>' + (p.status === 'diblokir' ? U.lencanaStatus('diblokir') : U.lencanaStatus(a.status)) + '</div><div class="aksi">' +
          (sa ? (p.status === 'diblokir' ? '<button class="btn kecil" data-aksi="pulihkan">' + ik('circle-check', 'k') + 'Pulihkan Akun</button>' : '<button class="btn merah kecil" data-aksi="blokir">' + ik('ban', 'k') + 'Blokir Akun</button>') : '') + '</div></div>' +
          (p.status === 'diblokir' ? '<div class="catatan merah" style="margin-bottom:16px">' + ik('shield-alert') + '<span>Diblokir: ' + esc(p.alasan_blokir || '-') + '</span></div>' : '') +
          '<div class="dua-kolom"><div class="tumpuk"><div class="kartu"><div class="daftar-info">' +
          [['mail', 'Email', esc(p.email)], ['phone', 'WhatsApp', esc(F.hp(p.no_wa))], ['school', 'Sekolah', esc(p.sekolah) + '<span class="pudar"> · ' + esc(p.kota) + '</span>'], ['users', 'Kelas', esc(p.kelas)], ['calendar-check', 'Terdaftar', F.waktu(p.daftar)], ['file-text', 'Disclaimer', esc(p.disclaimer)]]
            .map(function (x) { return '<div>' + ik(x[0]) + '<div style="min-width:0"><small>' + x[1] + '</small><b>' + x[2] + '</b></div></div>'; }).join('') + '</div></div>' +
          '<div class="ringkas' + (a.status === 'aktif' ? '' : ' salem') + '"><div class="atas"><span>Masa Akses</span><span class="btn-ikon">' + ik('calendar-check', 'k') + '</span></div><div><div class="nilai" style="font-size:22px">' + (a.status === 'aktif' ? a.sisa + ' hari tersisa' : U.lencanaStatus(a.status)) + '</div><div class="sub">' + (a.berakhir ? (a.status === 'aktif' ? 'Berakhir ' : 'Terakhir ') + F.tgl(a.berakhir) : 'Belum pernah aktif') + '</div></div>' +
          (sa ? '<div class="baris"><button class="btn primer kecil" data-aksi="perpanjang">' + ik('plus', 'k') + (a.status === 'aktif' ? 'Perpanjang' : 'Beri Akses') + '</button>' + (a.status === 'aktif' ? '<button class="btn merah kecil" data-aksi="cabut">Cabut Akses</button>' : a.status === 'dicabut' ? '<button class="btn kecil" data-aksi="pulihAkses">Pulihkan Akses</button>' : '') + '</div>' : '') + '</div>' +
          '<div class="kartu tumpuk"><div class="baris antara"><h3>Perangkat</h3>' + (p.sesiAktif ? '<button class="btn kecil" data-aksi="logout">' + ik('power', 'k') + 'Paksa Logout</button>' : '<span class="lencana">Tidak ada sesi</span>') + '</div>' +
          '<div class="info-grid"><div><small>Aktif sekarang</small><b>' + esc(p.perangkat || '-') + '</b></div><div><small>Terakhir masuk</small><b>' + F.waktu(p.terakhir) + '</b></div><div><small>Perangkat (7 hari)</small><b>' + p.perangkat7 + '</b></div><div><small>Ditendang (24 jam)</small><b>' + p.ditendang24 + '</b></div></div></div>' +
          '<div class="kartu tumpuk"><h3>Riwayat Pembayaran</h3>' + (d.bayar.length ? d.bayar.map(function (b) { return '<div class="baris antara" style="border-bottom:1px solid var(--garis);padding-bottom:10px"><div><b>' + F.rp(b.nominal) + '</b><div class="pudar kecil">' + F.tgl(b.tanggal_transfer) + ' · ' + esc(b.bank || '-') + '</div>' + (b.alasan ? '<div class="kecil" style="color:var(--merah-terang)">' + esc(b.alasan) + '</div>' : '') + '</div>' + U.lencanaStatus(b.status) + '</div>'; }).join('') : '<p class="pudar">Belum ada.</p>') + '</div></div>' +
          '<div class="tumpuk"><div class="kartu"><div class="baris" style="gap:24px"><svg width="104" height="104" viewBox="0 0 104 104" role="img" aria-label="Progres ' + pct + '%"><circle cx="52" cy="52" r="' + r + '" fill="none" stroke="var(--redup)" stroke-width="10"/><circle cx="52" cy="52" r="' + r + '" fill="none" stroke="#FF5B2E" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (kel * pct / 100).toFixed(1) + ' ' + kel.toFixed(1) + '" transform="rotate(-90 52 52)"/><text x="52" y="58" text-anchor="middle" font-size="20" font-weight="800" fill="currentColor">' + pct + '%</text></svg>' +
          '<div><h2>' + sel + ' dari ' + tot + ' selesai</h2><p class="pudar">Rata-rata progres seluruh video</p></div></div></div>' +
          '<div class="kartu tanpa-pad"><div class="tabel-bungkus"><table class="tabel"><thead><tr><th>No</th><th>Judul</th><th>Progres</th><th>Ditonton</th><th class="sembunyi-hp">Terakhir</th></tr></thead><tbody>' + d.video.map(function (v) {
            return '<tr><td class="pudar">' + v.urutan + '</td><td class="nama">' + esc(v.judul) + '</td><td><div class="mini-bilah"><div class="bilah' + (v.persen >= 90 ? ' hijau' : '') + '"><i style="width:' + Math.min(100, v.persen) + '%"></i></div>' + v.persen + '%</div></td><td class="angka pudar">' + (v.detik ? F.durasi(v.detik) : '—') + '</td><td class="pudar kecil sembunyi-hp">' + (v.terakhir ? F.waktu(v.terakhir) : '—') + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
          (d.flag.length ? '<div class="kartu tumpuk"><h3>Flag Kecurangan</h3>' + d.flag.map(function (f) { return '<div class="baris antara"><div><b>' + esc(f.jenis) + '</b><div class="pudar kecil">' + esc(f.detail) + ' · ' + F.waktu(f.waktu) + '</div></div><div class="baris">' + U.lencanaStatus(f.tingkat) + U.lencanaStatus(f.status) + '</div></div>'; }).join('') + '</div>' : '') +
          '<div class="kartu tumpuk"><h3>Riwayat Sesi</h3>' + riwayatSesi(d.sesi) + '</div></div></div>';
        var ubah = function (aksi, isian, judul, pesan, bahaya) {
          return U.konfirmasi(judul, pesan, 'Ya, lanjutkan', bahaya, isian).then(function (v) {
            if (!v) return;
            var payload = aksi[1]; if (isian) payload[aksi[2] || 'catatan'] = v;
            return T(aksi[0], payload, { sesudah: [['siswa.detail', { id: id }]] }).then(function () { U.toast('Tersimpan.', 'sukses'); Router.muatUlang(); });
          }).catch(function (e) { U.toast(e.message, 'galat'); });
        };
        ctx.aksi.blokir = function () { ubah(['siswa.blokir', { id: id, blokir: true }, 'alasan'], 'Alasan pemblokiran', 'Blokir akun ' + p.nama + '?', 'Siswa langsung keluar dan tidak bisa masuk lagi sampai dipulihkan.', true); };
        ctx.aksi.pulihkan = function () { ubah(['siswa.blokir', { id: id, blokir: false }], null, 'Pulihkan akun?', 'Siswa dapat masuk kembali.'); };
        ctx.aksi.logout = function () { ubah(['siswa.logout', { id: id }], null, 'Paksa logout?', 'Sesi siswa di perangkatnya langsung diakhiri.'); };
        ctx.aksi.cabut = function () { ubah(['akses.ubah', { id_siswa: id, aksi: 'cabut' }], 'Alasan pencabutan', 'Cabut akses?', 'Siswa tidak bisa menonton video sampai akses dipulihkan.', true); };
        ctx.aksi.pulihAkses = function () { ubah(['akses.ubah', { id_siswa: id, aksi: 'pulihkan' }], null, 'Pulihkan akses?', 'Akses yang dicabut diaktifkan kembali.'); };
        ctx.aksi.perpanjang = function () {
          var m = U.modal(a.status === 'aktif' ? 'Perpanjang Akses' : 'Beri Akses Manual', '<form id="fPj" class="tumpuk"><div class="medan"><label for="pjHari">Tambah hari</label><input id="pjHari" name="hari" type="number" min="1" max="365" value="30"></div><div class="medan"><label for="pjCat">Catatan</label><input id="pjCat" name="catatan" placeholder="Mis. kompensasi gangguan"></div></form>', '<button class="btn" data-tutup>Batal</button><button class="btn primer" id="pjOk">Simpan</button>');
          $('#pjOk', m).onclick = function () { var v = U.dataForm($('#fPj', m)); U.sibuk(this, function () { return T('akses.ubah', { id_siswa: id, aksi: 'perpanjang', hari: v.hari, catatan: v.catatan }); }).then(function () { U.tutupLapis(); U.toast('Akses diperbarui.', 'sukses'); Router.muatUlang(); }).catch(function (e) { U.toast(e.message, 'galat'); }); };
        };
      });
    } });
  function riwayatSesi(sesi) {
    if (!sesi || !sesi.length) return '<p class="pudar">Belum ada riwayat.</p>';
    var ikon = { LOGIN: ['log-out', 'hijau'], DITENDANG: ['monitor-smartphone', 'merah'], LOGOUT: ['log-out', ''], DIPAKSA_KELUAR: ['power', 'sedang'], DIBLOKIR: ['ban', 'merah'] };
    return '<div class="garis-waktu">' + sesi.slice(0, 15).map(function (s) { var x = ikon[s.peristiwa] || ['history', '']; return '<div><span class="t">' + ik(x[0]) + '</span><div><div class="baris" style="gap:8px"><b class="kecil">' + F.waktu(s.waktu) + '</b><span class="lencana ' + x[1] + '">' + esc(s.peristiwa.replace('_', ' ').toLowerCase()) + '</span></div><div class="pudar kecil">' + esc(s.perangkat || '') + '</div></div></div>'; }).join('') + '</div>';
  }

  /* ================= PROGRES BELAJAR ================= */
  Router.daftar('progres', { judul: 'Progres Belajar', peran: ADM, kerangka: 'tabel',
    muat: function () { var h = hst('progres', { id_sekolah: '', urut: 'rendah', f: '', q: '', hal: 1 }); return [['siswa.list', { status: 'aktif', per: 'semua', id_sekolah: h.id_sekolah || undefined }]]; },
    render: function (ctx) {
      var h = hst('progres', { id_sekolah: '', urut: 'rendah', f: '', q: '', hal: 1 });
      return Q('siswa.list', saring({ status: 'aktif', per: 'semua', id_sekolah: h.id_sekolah })).then(function (d) {
        if (ctx.basi()) return;
        var rows = d.rows.filter(function (r) { return (!h.q || (r.nama + r.email).toLowerCase().indexOf(h.q.toLowerCase()) > -1) && (!h.f || (h.f === 'belum' ? r.persen === 0 : h.f === 'tuntas' ? r.total && r.selesai >= r.total : r.persen > 0 && r.selesai < r.total)); });
        rows.sort(function (a, b) { return h.urut === 'tinggi' ? b.persen - a.persen : h.urut === 'nama' ? (a.nama < b.nama ? -1 : 1) : a.persen - b.persen; });
        var per = 25, jml = Math.max(1, Math.ceil(rows.length / per)); if (h.hal > jml) h.hal = jml;
        var pg = { rows: rows.slice((h.hal - 1) * per, h.hal * per), total: rows.length, hal: h.hal, per: per, jmlHal: jml };
        var belum = d.rows.filter(function (r) { return r.persen === 0; }).length, tuntas = d.rows.filter(function (r) { return r.total && r.selesai >= r.total; }).length;
        var rata = d.rows.length ? Math.round(d.rows.reduce(function (t, r) { return t + r.persen; }, 0) / d.rows.length) : 0;
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Progres Belajar</h1><p>Siswa dengan akses aktif</p></div><div class="aksi"><button class="btn kecil" data-aksi="xlsx">' + ik('file-spreadsheet', 'k') + 'Unduh Excel</button></div></div>' +
          '<div class="grid-ringkas" style="margin-bottom:20px">' + kartuRingkas('Akses Aktif', F.angka(d.rows.length), 'users') + kartuRingkas('Rata-rata Progres', rata + '%', 'trending-up', 'abu') + kartuRingkas('Belum Mulai', F.angka(belum), 'play-circle', 'salem') + kartuRingkas('Tuntas 18 Video', F.angka(tuntas), 'circle-check') + '</div>' +
          '<div class="saringan">' + cari(h.q, 'Cari siswa') + pilihSekolah(h.id_sekolah) + pilihan('f', h.f, [['', 'Semua'], ['belum', 'Belum mulai'], ['sedang', 'Sedang belajar'], ['tuntas', 'Tuntas']], 'Saring') + pilihan('urut', h.urut, [['rendah', 'Progres terendah'], ['tinggi', 'Progres tertinggi'], ['nama', 'Nama A–Z']], 'Urutkan') + '</div>' +
          '<div class="kartu tanpa-pad">' + (pg.rows.length ? '<div class="tabel-bungkus"><table class="tabel ke-kartu"><thead><tr><th>Siswa</th><th>Sekolah</th><th>Selesai</th><th>Progres</th><th>Sisa Akses</th><th>Terakhir Aktif</th></tr></thead><tbody>' + pg.rows.map(function (r) {
            return '<tr class="klik" data-id="' + esc(r.id) + '"><td class="lebar">' + orang(r.nama, r.email) + '</td><td data-l="Sekolah" class="sembunyi-hp">' + esc(r.sekolah) + '</td><td data-l="Selesai" class="angka">' + r.selesai + '/' + r.total + '</td><td data-l="Progres"><div class="mini-bilah"><div class="bilah' + (r.persen >= 90 ? ' hijau' : '') + '"><i style="width:' + r.persen + '%"></i></div>' + r.persen + '%</div></td><td data-l="Sisa">' + r.sisa + ' hari</td><td data-l="Terakhir" class="pudar kecil">' + F.waktu(r.terakhir) + '</td></tr>'; }).join('') + '</tbody></table></div>' + U.paginasi(pg) : U.kosong('Tidak ada data', 'Belum ada siswa dengan akses aktif yang cocok.', 'trending-up')) + '</div>';
        ctx.on('click', 'tr[data-id]', function (e, t) { Router.ke('#/siswa-detail/' + t.getAttribute('data-id')); });
        ctx.aksi.xlsx = function () { U.Ekspor.xlsx('Progres-Belajar-' + new Date().toISOString().slice(0, 10), 'Progres', [{ label: 'Nama', k: 'nama', w: 26 }, { label: 'Email', k: 'email', w: 28 }, { label: 'Sekolah', k: 'sekolah', w: 28 }, { label: 'Video Selesai', v: function (r) { return r.selesai; } }, { label: 'Total Video', v: function (r) { return r.total; } }, { label: 'Progres (%)', v: function (r) { return r.persen; } }, { label: 'Sisa Akses (hari)', v: function (r) { return r.sisa; } }, { label: 'Terakhir Aktif', k: 'terakhir', w: 18 }], rows); };
        ikatSaringan(ctx, h);
      });
    } });

  /* ================= VERIFIKASI PEMBAYARAN ================= */
  Router.daftar('verifikasi', { judul: 'Verifikasi Pembayaran', peran: ADM, kerangka: 'tabel',
    muat: function (q) { var h = hst('bayar', { tab: 'menunggu', q: '', id_sekolah: '', hal: 1 }); if (q && q.tab) h.tab = q.tab; return [['bayar.list', saring(h)]]; },
    render: function (ctx) {
      var h = hst('bayar', { tab: 'menunggu', q: '', id_sekolah: '', hal: 1 }), sa = isSA();
      if (ctx.q.tab && ctx.q.tab !== h._tabUrl) { h.tab = ctx.q.tab; h._tabUrl = ctx.q.tab; h.hal = 1; }
      var pilih = h._pilih = h._pilih || {};
      return Q('bayar.list', saring(h)).then(function (d) {
        if (ctx.basi()) return;
        var bisaCentang = sa && (h.tab === 'menunggu' || h.tab === 'dicek_koordinator'), n = d.hitung;
        Object.keys(pilih).forEach(function (k) { if (!d.rows.some(function (r) { return r.id === k; })) delete pilih[k]; });
        var tab = function (k, l, c, kl) { return '<button class="chip' + (h.tab === k ? ' aktif' : '') + '" data-aksi="tab" data-t="' + k + '">' + l + (c ? ' <span class="lencana ' + (kl || 'angka-o') + '">' + c + '</span>' : '') + '</button>'; };
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Verifikasi Pembayaran</h1><p>' + (sa ? 'Koordinator mengecek bukti, Super Admin menyetujui akhir dan akses ' + esc(boot().setelan.MASA_AKSES_HARI) + ' hari aktif otomatis.' : 'Periksa bukti transfer siswa sekolah Anda, lalu tandai Sesuai atau Tolak.') + '</p></div></div>' +
          '<div class="chips" style="margin-bottom:16px">' + tab('menunggu', 'Menunggu Cek', n.menunggu) + tab('dicek_koordinator', 'Siap Disetujui', n.dicek_koordinator, 'hijau') + tab('disetujui', 'Disetujui') + tab('ditolak', 'Ditolak') + '</div>' +
          '<div class="saringan">' + cari(h.q, 'Cari nama, email, sekolah, atau kode') + pilihSekolah(h.id_sekolah) + '</div>' +
          '<div class="kartu tanpa-pad">' + (d.rows.length ? '<div class="tabel-bungkus"><table class="tabel ke-kartu"><thead><tr>' + (bisaCentang ? '<th><input type="checkbox" data-semua aria-label="Pilih semua"></th>' : '') + '<th>Siswa</th><th>Sekolah</th><th>Nominal</th><th>Transfer</th><th>Status</th></tr></thead><tbody>' +
            d.rows.map(function (r) {
              var beda = r.tagihan && r.nominal !== r.tagihan;
              return '<tr class="klik' + (pilih[r.id] ? ' terpilih' : '') + '" data-id="' + esc(r.id) + '">' + (bisaCentang ? '<td><input type="checkbox" data-pilih="' + esc(r.id) + '"' + (pilih[r.id] ? ' checked' : '') + ' aria-label="Pilih ' + esc(r.nama) + '"></td>' : '') +
                '<td class="lebar"><div class="nama">' + esc(r.nama) + '</div><div class="pudar kecil">' + F.waktu(r.dibuat) + ' · ' + esc(r.id) + '</div></td><td data-l="Sekolah" class="pudar">' + esc(r.sekolah) + '</td>' +
                '<td data-l="Nominal" class="angka tebal" style="' + (beda ? 'color:var(--merah-terang)' : '') + '">' + F.rp(r.nominal) + (beda ? ' ' + ik('triangle-alert', 'k') : '') + '</td><td data-l="Transfer" class="pudar kecil">' + F.tglPendek(r.tanggal_transfer) + ' · ' + esc(r.bank || '-') + '</td><td>' + U.lencanaStatus(r.status) + '</td></tr>';
            }).join('') + '</tbody></table></div>' + U.paginasi(d) : U.kosong(h.tab === 'menunggu' ? 'Tidak ada bukti yang menunggu' : 'Belum ada data', h.tab === 'menunggu' ? 'Semua bukti sudah diperiksa. 🎉' : '', 'circle-check')) + '</div>' +
          '<div id="aksiMassal" style="position:sticky;bottom:calc(var(--nav-bawah) + 16px);display:flex;justify-content:center;margin-top:16px;pointer-events:none"></div>';
        function massal() {
          var ids = Object.keys(pilih), w = $('#aksiMassal', ctx.el) || $('#aksiMassal');
          if (!w) return;
          w.innerHTML = ids.length ? '<div style="pointer-events:auto;display:flex;align-items:center;gap:14px;background:var(--gelap);color:#fff;border-radius:999px;padding:8px 8px 8px 22px;box-shadow:0 8px 24px rgba(0,0,0,.2)"><b>' + ids.length + ' dipilih</b><button class="btn primer kecil" data-aksi="setujuiMassal">' + ik('check-check', 'k') + 'Setujui Terpilih</button></div>' : '';
        }
        massal();
        ctx.aksi.tab = function (t) { h.tab = t.getAttribute('data-t'); h.hal = 1; h._pilih = {}; Router.tampilkan({ diam: true }); };
        ctx.on('change', '[data-pilih]', function (e, t) { if (t.checked) pilih[t.getAttribute('data-pilih')] = 1; else delete pilih[t.getAttribute('data-pilih')]; t.closest('tr').classList.toggle('terpilih', t.checked); massal(); });
        ctx.on('change', '[data-semua]', function (e, t) { $$('[data-pilih]', ctx.el.isConnected ? ctx.el : document).forEach(function (c) { c.checked = t.checked; if (t.checked) pilih[c.getAttribute('data-pilih')] = 1; else delete pilih[c.getAttribute('data-pilih')]; c.closest('tr').classList.toggle('terpilih', t.checked); }); massal(); });
        ctx.on('click', 'tr[data-id]', function (e, t) { if (e.target.closest('input')) return; bukaBukti(d.rows.filter(function (r) { return r.id === t.getAttribute('data-id'); })[0], h); });
        ctx.aksi.setujuiMassal = function (b) {
          var ids = Object.keys(pilih);
          U.konfirmasi('Setujui ' + ids.length + ' pembayaran?', 'Akses ' + esc(boot().setelan.MASA_AKSES_HARI) + ' hari langsung aktif dan siswa menerima notifikasi.', 'Setujui').then(function (y) {
            if (!y) return;
            U.sibuk(b, function () { return T('bayar.setujui', { ids: ids }, { sesudah: [['bayar.list', saring(h)], ['auth.boot', {}]] }); }).then(function (r) { h._pilih = {}; U.toast(r.disetujui + ' pembayaran disetujui.', 'sukses'); App.segarkanBoot().catch(function () { }); Router.muatUlang(); }).catch(function (e) { U.toast(e.message, 'galat'); });
          });
        };
        ikatSaringan(ctx, h);
      });
    } });
  function bukaBukti(r, h) {
    var sa = isSA(), proses = r.status === 'menunggu' || (sa && r.status === 'dicek_koordinator');
    var beda = r.tagihan && r.nominal !== r.tagihan;
    var m = U.laci('<h2>' + esc(r.nama) + '</h2><p class="pudar kecil">' + esc(r.sekolah) + ' · Kelas ' + esc(r.kelas) + '</p>',
      '<div id="wadahBukti" class="rangka" style="height:280px;border-radius:16px"></div>' +
      '<div class="info-grid"><div><small>Kode Pembayaran</small><b class="mono">' + esc(r.id) + '</b></div><div><small>Bank Pengirim</small><b>' + esc(r.bank || '-') + '</b></div><div><small>Tanggal Transfer</small><b>' + F.tgl(r.tanggal_transfer) + '</b></div><div><small>Nomor WhatsApp</small><b>' + esc(F.hp(r.no_wa)) + '</b></div><div><small>Nominal</small><b>' + F.rp(r.nominal) + '</b></div><div><small>Status</small>' + U.lencanaStatus(r.status) + '</div>' +
      (r.dicek_oleh ? '<div><small>Dicek oleh</small><b>' + esc(r.dicek_oleh) + '</b></div>' : '') + (r.disetujui_oleh ? '<div><small>Disetujui oleh</small><b>' + esc(r.disetujui_oleh) + '</b></div>' : '') + '</div>' +
      (beda ? '<div class="catatan kuning">' + ik('triangle-alert') + '<span>Nominal berbeda: tagihan ' + F.rp(r.tagihan) + ' vs transfer ' + F.rp(r.nominal) + '</span></div>' : '') +
      (r.alasan ? '<div class="catatan merah">' + ik('circle-x') + '<span>Alasan tolak: ' + esc(r.alasan) + '</span></div>' : ''),
      proses ? (sa && r.status === 'dicek_koordinator' ? '<button class="btn hijau penuh" id="vSetuju">' + ik('check-check') + 'Setujui & Aktifkan Akses</button>' : '<button class="btn hijau penuh" id="vSesuai">' + ik('circle-check') + 'Sesuai</button>' + (sa ? '<button class="btn primer penuh" id="vSetuju">' + ik('check-check') + 'Setujui Langsung</button>' : '')) +
        '<button class="btn merah penuh" id="vTolak">' + ik('circle-x') + 'Tolak</button>' : '');
    Q('bayar.bukti', { id: r.id }, { ttl: 600000 }).then(function (b) {
      var w = $('#wadahBukti'); if (!w) return; w.className = ''; w.style.height = '';
      if (/^data:application\/pdf/.test(b.data)) {
        var bin = atob(b.data.split(',')[1]), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        var url = URL.createObjectURL(new Blob([u8], { type: 'application/pdf' }));
        w.innerHTML = '<iframe src="' + url + '" style="width:100%;height:420px;border:1px solid var(--garis);border-radius:16px" title="Bukti PDF"></iframe><a class="tautan" href="' + url + '" target="_blank" rel="noopener">Buka PDF di tab baru</a>';
      } else {
        w.innerHTML = '<div style="position:relative;border-radius:16px;overflow:hidden;background:var(--redup);border:1px solid var(--garis)"><img src="' + b.data + '" alt="Bukti transfer" style="width:100%;max-height:460px;object-fit:contain;cursor:zoom-in" id="imgBukti"><button class="btn gelap kecil" id="bPerbesar" style="position:absolute;right:10px;bottom:10px">' + ik('zoom-in', 'k') + 'Perbesar</button></div>';
        var buka = function () { var t = W.open(); if (t) { t.document.write('<title>Bukti ' + esc(r.id) + '</title><body style="margin:0;background:#111"><img src="' + b.data + '" style="max-width:100%;display:block;margin:auto">'); } };
        $('#imgBukti').onclick = buka; $('#bPerbesar').onclick = buka;
      }
    }).catch(function (e) { var w = $('#wadahBukti'); if (w) { w.className = 'catatan merah'; w.style.height = ''; w.innerHTML = ik('circle-x') + '<span>' + esc(e.message) + '</span>'; } });
    var selesai = function (pesan) { U.tutupLapis(); U.toast(pesan, 'sukses'); App.segarkanBoot().catch(function () { }); Router.muatUlang(); };
    var s1 = $('#vSesuai', m); if (s1) s1.onclick = function () { U.sibuk(s1, function () { return T('bayar.cek', { id: r.id, sesuai: true }, { sesudah: [['bayar.list', saring(h)]] }); }).then(function () { selesai(sa ? 'Ditandai sesuai — pindah ke Siap Disetujui.' : 'Ditandai sesuai. Super Admin akan menyetujui.'); }).catch(function (e) { U.toast(e.message, 'galat'); }); };
    var s2 = $('#vSetuju', m); if (s2) s2.onclick = function () { U.sibuk(s2, function () { return T('bayar.setujui', { ids: [r.id] }, { sesudah: [['bayar.list', saring(h)]] }); }).then(function () { selesai('Disetujui. Akses siswa aktif.'); }).catch(function (e) { U.toast(e.message, 'galat'); }); };
    var s3 = $('#vTolak', m); if (s3) s3.onclick = function () {
      var mm = U.modal('Tolak Pembayaran', '<form id="fTolak" class="tumpuk"><div class="medan"><label for="tAlasan">Alasan</label><select id="tAlasan" name="pilihan"><option>Nominal tidak sesuai</option><option>Bukti tidak jelas / buram</option><option>Bukan bukti transfer</option><option>Rekening tujuan salah</option><option value="">Lainnya</option></select></div><div class="medan"><label for="tCat">Catatan untuk siswa</label><textarea id="tCat" name="catatan" rows="3" placeholder="Opsional, akan dikirim ke siswa"></textarea></div></form>',
        '<button class="btn" data-tutup>Batal</button><button class="btn merah isi" id="tKirim">Kirim Penolakan</button>');
      $('#tKirim', mm).onclick = function () {
        var v = U.dataForm($('#fTolak', mm)), alasan = [v.pilihan, v.catatan].filter(Boolean).join('. ');
        if (!alasan) { U.toast('Tuliskan alasannya.', 'peringatan'); return; }
        U.sibuk(this, function () { return T('bayar.cek', { id: r.id, sesuai: false, alasan: alasan }, { sesudah: [['bayar.list', saring(h)]] }); }).then(function () { selesai('Pembayaran ditolak. Siswa diberi tahu.'); }).catch(function (e) { U.toast(e.message, 'galat'); });
      };
    };
  }

  /* ================= PEMANTAUAN KECURANGAN ================= */
  var JENIS = ['Banyak perangkat', 'Login beruntun', 'Jam tonton tidak wajar', 'Tonton paralel', 'Pemutaran berulang'];
  Router.daftar('kecurangan', { judul: 'Pemantauan Kecurangan', peran: ADM, kerangka: 'tabel',
    muat: function () { return [['flag.list', saring(hst('flag', { jenis: '', tingkat: '', status: 'baru', q: '', id_sekolah: '', hal: 1 }))]]; },
    render: function (ctx) {
      var h = hst('flag', { jenis: '', tingkat: '', status: 'baru', q: '', id_sekolah: '', hal: 1 });
      return Q('flag.list', saring(h)).then(function (d) {
        if (ctx.basi()) return;
        var k = d.kartu;
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Pemantauan Kecurangan</h1><p>Sistem hanya menandai. Keputusan blokir diambil Super Admin setelah meninjau.</p></div></div>' +
          '<div class="grid-ringkas" style="margin-bottom:20px">' + kartuRingkas('Flag Baru', k.baru, 'shield-alert', 'salem') + kartuRingkas('Tingkat Tinggi', k.tinggi, 'triangle-alert', 'salem') + kartuRingkas('Ditinjau Minggu Ini', k.ditinjau, 'check-check', 'abu') + kartuRingkas('Akun Diblokir', k.diblokir, 'ban', 'abu') + '</div>' +
          '<div class="chips" style="margin-bottom:12px"><button class="chip' + (!h.jenis ? ' aktif' : '') + '" data-aksi="jenis" data-j="">Semua jenis</button>' + JENIS.map(function (j) { return '<button class="chip' + (h.jenis === j ? ' aktif' : '') + '" data-aksi="jenis" data-j="' + esc(j) + '">' + esc(j) + '</button>'; }).join('') + '</div>' +
          '<div class="saringan">' + cari(h.q, 'Cari nama siswa') + pilihSekolah(h.id_sekolah) + pilihan('tingkat', h.tingkat, [['', 'Semua tingkat'], ['Tinggi', 'Tinggi'], ['Sedang', 'Sedang'], ['Rendah', 'Rendah']], 'Tingkat') +
          pilihan('status', h.status, [['', 'Semua status'], ['baru', 'Baru'], ['diusulkan', 'Diusulkan blokir'], ['ditinjau', 'Ditinjau'], ['ditindak', 'Ditindak'], ['diabaikan', 'Diabaikan']], 'Status') + '</div>' +
          '<div class="kartu tanpa-pad">' + (d.rows.length ? '<div class="tabel-bungkus"><table class="tabel ke-kartu"><thead><tr><th>Waktu</th><th>Siswa</th><th>Jenis</th><th>Detail</th><th>Tingkat</th><th>Status</th></tr></thead><tbody>' + d.rows.map(function (f) {
            return '<tr class="klik" data-id="' + esc(f.id) + '"><td data-l="Waktu" class="pudar kecil">' + F.waktu(f.waktu) + '</td><td class="lebar">' + orang(f.nama, f.sekolah) + '</td><td data-l="Jenis" class="tebal">' + esc(f.jenis) + '</td><td data-l="Detail" class="pudar">' + esc(f.detail) + '</td><td>' + U.lencanaStatus(f.tingkat) + '</td><td>' + U.lencanaStatus(f.status) + (f.akun === 'diblokir' ? ' ' + U.lencanaStatus('diblokir') : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' + U.paginasi(d)
            : U.kosong('Tidak ada flag', h.status === 'baru' ? 'Belum ada aktivitas mencurigakan baru. 👍' : 'Tidak ada data untuk saringan ini.', 'shield-check')) + '</div>' +
          '<div class="catatan info" style="margin-top:16px">' + ik('info') + '<span>Rekam layar dan foto layar tidak dapat dicegah sepenuhnya. Watermark nama & email di video membuat pelaku bisa dilacak.</span></div>';
        ctx.aksi.jenis = function (t) { h.jenis = t.getAttribute('data-j'); h.hal = 1; Router.tampilkan({ diam: true }); };
        ctx.on('click', 'tr[data-id]', function (e, t) { bukaFlag(t.getAttribute('data-id')); });
        ikatSaringan(ctx, h);
      });
    } });
  function bukaFlag(id) {
    var m = U.laci('<h2>Memuat…</h2>', '<div class="rangka" style="height:120px"></div><div class="rangka" style="height:240px"></div>');
    Q('flag.detail', { id: id }).then(function (d) {
      var f = d.flag, s = d.siswa, sa = isSA(), tabAktif = 'sesi';
      var isiTab = function () {
        return tabAktif === 'sesi' ? riwayatSesi(d.sesi) : (d.tonton.length ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Video</th><th>Mulai</th><th>Durasi</th><th>Sesi</th></tr></thead><tbody>' + d.tonton.map(function (w) { return '<tr><td class="kecil">' + esc(w.judul) + '</td><td class="pudar kecil">' + F.waktu(w.waktu_mulai) + '</td><td class="angka">' + F.durasi(w.detik_ditonton) + '</td><td class="mono pudar">' + esc(String(w.id_sesi).slice(0, 6)) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="pudar">Belum ada riwayat tonton.</p>');
      };
      m.querySelector('.kepala').firstElementChild.innerHTML = '<div class="baris">' + U.lencanaStatus(f.tingkat) + U.lencanaStatus(f.status) + '</div><h2 style="margin-top:8px">' + esc(f.jenis) + '</h2><p class="pudar kecil">' + esc(f.detail) + ' · ' + F.waktu(f.waktu) + '</p>';
      m.querySelector('.badan').innerHTML = '<div class="kartu rapat">' + orang(s.nama, s.email) + '<div class="info-grid" style="margin-top:12px"><div><small>Sekolah</small><b>' + esc(s.sekolah) + '</b></div><div><small>Status akun</small>' + U.lencanaStatus(s.status === 'diblokir' ? 'diblokir' : 'aktif') + '</div><div><small>Perangkat aktif</small><b>' + esc(s.perangkat || '-') + '</b></div><div><small>Terakhir masuk</small><b>' + F.waktu(s.terakhir) + '</b></div></div>' +
        '<a class="tautan" href="#/siswa-detail/' + esc(s.id) + '" data-tutup style="display:inline-block;margin-top:10px">Buka profil siswa →</a></div>' +
        (f.catatan ? '<div class="catatan">' + ik('info') + '<span>' + esc(f.catatan) + ' — ' + esc(f.ditinjau_oleh) + '</span></div>' : '') +
        '<div class="chips"><button class="chip aktif" data-tab="sesi">Riwayat Sesi</button><button class="chip" data-tab="tonton">Riwayat Tonton</button></div><div id="isiTab">' + isiTab() + '</div>';
      m.querySelector('.badan').querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { tabAktif = b.getAttribute('data-tab'); m.querySelectorAll('[data-tab]').forEach(function (x) { x.classList.toggle('aktif', x === b); }); $('#isiTab').innerHTML = isiTab(); }; });
      var kaki = document.createElement('div'); kaki.className = 'kaki';
      kaki.innerHTML = '<div class="grid-2" style="gap:10px"><button class="btn hantu" data-t="abaikan">Abaikan</button><button class="btn" data-t="ditinjau">' + ik('check', 'k') + 'Tandai Ditinjau</button></div><div class="grid-2" style="gap:10px"><button class="btn" data-t="logout">' + ik('power', 'k') + 'Paksa Logout</button>' +
        (sa ? '<button class="btn merah isi" data-t="blokir">' + ik('ban', 'k') + 'Blokir Akun</button>' : '<button class="btn merah" data-t="usulkan">Usulkan Blokir</button>') + '</div>';
      m.appendChild(kaki);
      kaki.querySelectorAll('[data-t]').forEach(function (b) {
        b.onclick = function () {
          var t = b.getAttribute('data-t');
          var jalan = function (catatan) {
            var pr = t === 'logout' ? T('siswa.logout', { id: s.id }) : T('flag.tinjau', { id: f.id_flag, aksi: t, catatan: catatan || '' });
            return U.sibuk(b, function () { return pr; }).then(function () { U.tutupLapis(); U.toast(t === 'logout' ? 'Sesi siswa diakhiri.' : 'Flag diperbarui.', 'sukses'); App.segarkanBoot().catch(function () { }); Router.muatUlang(); });
          };
          if (t === 'blokir' || t === 'usulkan') U.konfirmasi(t === 'blokir' ? 'Blokir ' + s.nama + '?' : 'Usulkan blokir?', t === 'blokir' ? 'Siswa langsung keluar dan tidak bisa masuk sampai dipulihkan.' : 'Super Admin akan meninjau usulan Anda.', t === 'blokir' ? 'Blokir' : 'Kirim Usulan', true, 'Alasan').then(function (v) { if (v) jalan(v).catch(function (e) { U.toast(e.message, 'galat'); }); });
          else jalan().catch(function (e) { U.toast(e.message, 'galat'); });
        };
      });
    }).catch(function (e) { U.tutupLapis(); U.toast(e.message, 'galat'); });
  }

  /* ================= KONTAK (CRM) ================= */
  Router.daftar('kontak', { judul: 'Kontak (CRM)', peran: SA, kerangka: 'tabel',
    muat: function () { return [['crm.list', saring(hst('crm', { q: '', segmen: '', id_sekolah: '', akses: '', tag: '', hal: 1 }))]]; },
    render: function (ctx) {
      var h = hst('crm', { q: '', segmen: '', id_sekolah: '', akses: '', tag: '', hal: 1 });
      return Q('crm.list', saring(h)).then(function (d) {
        if (ctx.basi()) return;
        var r = d.ringkas;
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Kontak <span class="aksen">CRM</span></h1><p>Database penerima info & blast WhatsApp. Kontak siswa tersinkron otomatis saat mendaftar.</p></div><div class="aksi">' +
          '<button class="btn kecil" data-aksi="sync">' + ik('refresh-cw', 'k') + 'Sinkron</button><button class="btn kecil" data-aksi="cekwa">' + ik('phone', 'k') + 'Cek Nomor WA</button><button class="btn kecil" data-aksi="impor">' + ik('upload', 'k') + 'Impor CSV</button><button class="btn kecil" data-aksi="xlsx">' + ik('file-spreadsheet', 'k') + 'Excel</button><button class="btn primer kecil" data-aksi="tambah">' + ik('plus', 'k') + 'Tambah</button></div></div>' +
          '<div class="grid-ringkas" style="margin-bottom:20px">' + kartuRingkas('Total Kontak', F.angka(r.total), 'contact') + kartuRingkas('WA Terdaftar', F.angka(r.terdaftar), 'circle-check', 'abu') + kartuRingkas('Belum Dicek', F.angka(r.belumCek), 'clock', 'abu') + kartuRingkas('Opt-out', F.angka(r.optOut), 'ban', 'salem') + '</div>' +
          '<div class="saringan">' + cari(h.q, 'Cari nama, WA, email') + pilihan('segmen', h.segmen, [['', 'Semua segmen'], ['Siswa', 'Siswa'], ['Koordinator', 'Koordinator'], ['Umum', 'Umum']], 'Segmen') + pilihSekolah(h.id_sekolah) +
          pilihan('akses', h.akses, [['', 'Semua akses'], ['aktif', 'Akses aktif'], ['belum', 'Belum bayar'], ['kedaluwarsa', 'Kedaluwarsa']], 'Akses') + '<input class="input" name="tag" data-tag value="' + esc(h.tag) + '" placeholder="Tag" style="width:130px;border-radius:999px;min-height:44px" aria-label="Tag"></div>' +
          '<div class="kartu tanpa-pad">' + (d.rows.length ? '<div class="tabel-bungkus"><table class="tabel ke-kartu"><thead><tr><th>Nama</th><th>WhatsApp</th><th>Segmen</th><th>Sekolah</th><th>Tag</th><th>Pesan</th><th>Opt-out</th></tr></thead><tbody>' + d.rows.map(function (k) {
            return '<tr class="klik" data-id="' + esc(k.id) + '"><td class="lebar">' + orang(k.nama, k.email) + '</td><td data-l="WhatsApp"><span class="mono">' + esc(F.hp(k.no_wa)) + '</span> ' + (k.status_wa ? U.lencanaStatus(k.status_wa) : '') + '</td><td data-l="Segmen"><span class="lencana lav">' + esc(k.segmen) + '</span></td><td data-l="Sekolah" class="pudar kecil sembunyi-hp">' + esc(k.sekolah) + '</td><td data-l="Tag" class="kecil">' + esc(k.tag || '—') + '</td><td data-l="Pesan" class="angka">' + k.jumlah_pesan + '</td><td data-l="Opt-out">' + (k.opt_out === 'YA' ? '<span class="lencana merah">Opt-out</span>' : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>' + U.paginasi(d) : U.kosong('Belum ada kontak', 'Tekan Sinkron untuk menarik kontak siswa & koordinator.', 'contact')) + '</div>';
        var lakukan = function (b, aksi, pesan) { U.sibuk(b, function () { return T(aksi, {}); }).then(function (x) { U.toast(pesan(x), 'sukses'); Router.muatUlang(); }).catch(function (e) { U.toast(e.message, 'galat'); }); };
        ctx.aksi.sync = function (b) { lakukan(b, 'crm.sync', function (x) { return x.disinkron + ' kontak disinkron.'; }); };
        ctx.aksi.cekwa = function (b) { lakukan(b, 'crm.cekWA', function (x) { return x.dicek ? x.dicek + ' nomor dicek, ' + x.terdaftar + ' terdaftar.' : 'Semua nomor sudah dicek.'; }); };
        ctx.aksi.tambah = function () { formKontak(); };
        ctx.aksi.impor = imporCsv;
        ctx.aksi.xlsx = function () { Q('crm.list', Object.assign(saring(h), { per: 'semua' })).then(function (x) { U.Ekspor.xlsx('Kontak-CRM-' + new Date().toISOString().slice(0, 10), 'Kontak', [{ label: 'Nama', k: 'nama', w: 26 }, { label: 'WhatsApp', k: 'no_wa', w: 16 }, { label: 'Email', k: 'email', w: 28 }, { label: 'Segmen', k: 'segmen' }, { label: 'Sekolah', k: 'sekolah', w: 28 }, { label: 'Tag', k: 'tag' }, { label: 'Status WA', k: 'status_wa' }, { label: 'Opt-out', k: 'opt_out' }, { label: 'Jumlah Pesan', v: function (k) { return k.jumlah_pesan; } }], x.rows); }); };
        ctx.on('click', 'tr[data-id]', function (e, t) { formKontak(d.rows.filter(function (k) { return k.id === t.getAttribute('data-id'); })[0]); });
        var tg = $('[data-tag]', ctx.el); tg.addEventListener('change', function () { h.tag = tg.value.trim(); h.hal = 1; Router.tampilkan({ diam: true }); });
        ikatSaringan(ctx, h);
      });
    } });
  function formKontak(k) {
    var m = U.modal(k ? k.nama : 'Tambah Kontak', '<form id="fK" class="tumpuk">' + (k ? '<div class="info-grid"><div><small>WhatsApp</small><b class="mono">' + esc(k.no_wa) + '</b></div><div><small>Segmen</small><b>' + esc(k.segmen) + ' · ' + esc(k.sumber) + '</b></div></div>' :
      '<div class="medan"><label for="kNama">Nama</label><input id="kNama" name="nama"></div><div class="grid-2"><div class="medan"><label for="kWa">WhatsApp</label><input id="kWa" name="no_wa" inputmode="tel"></div><div class="medan"><label for="kEm">Email</label><input id="kEm" name="email" type="email"></div></div>') +
      '<div class="medan"><label for="kTag">Tag (pisahkan dengan koma)</label><input id="kTag" name="tag" value="' + esc(k ? k.tag : '') + '" placeholder="mis. tryout1, alumni"></div><div class="medan"><label for="kCat">Catatan</label><textarea id="kCat" name="catatan" rows="2">' + esc(k ? k.catatan : '') + '</textarea></div>' +
      '<label class="centang"><input type="checkbox" name="opt_out"' + (k && k.opt_out === 'YA' ? ' checked' : '') + '> Opt-out (jangan kirimi blast)</label></form>', '<button class="btn" data-tutup>Batal</button><button class="btn primer" id="kSimpan">Simpan</button>');
    $('#kSimpan', m).onclick = function () { var f = $('#fK', m), p = U.dataForm(f); if (k) p.id = k.id; U.sibuk(this, function () { return T('crm.simpan', p); }).then(function () { U.tutupLapis(); U.toast('Kontak tersimpan.', 'sukses'); Router.muatUlang(); }).catch(function (e) { U.tampilGalat(f, e); }); };
  }
  function urai(csv) {
    var baris = [], sel = '', row = [], kutip = false;
    for (var i = 0; i < csv.length; i++) { var c = csv[i];
      if (kutip) { if (c === '"' && csv[i + 1] === '"') { sel += '"'; i++; } else if (c === '"') kutip = false; else sel += c; }
      else if (c === '"') kutip = true; else if (c === ',' || c === ';') { row.push(sel); sel = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && csv[i + 1] === '\n') i++; row.push(sel); baris.push(row); row = []; sel = ''; } else sel += c; }
    if (sel || row.length) { row.push(sel); baris.push(row); }
    var h = (baris.shift() || []).map(function (x) { return x.trim().toLowerCase().replace(/[^a-z_]/g, ''); });
    return baris.filter(function (r) { return r.join('').trim(); }).map(function (r) { var o = {}; h.forEach(function (k, j) { o[k] = (r[j] || '').trim(); }); return o; });
  }
  function imporCsv() {
    var m = U.modal('Impor Kontak dari CSV', '<p class="pudar">Kolom: <code>nama</code>, <code>no_wa</code>, <code>email</code> (opsional), <code>tag</code> (opsional). Nomor ganda dilewati otomatis.</p><label class="dropzone"><input type="file" id="csvF" accept=".csv,text/csv" hidden><span class="bulat">' + ik('upload') + '</span><b>Pilih berkas CSV</b></label><div id="csvInfo"></div>',
      '<button class="btn" id="csvTpl">' + ik('download', 'k') + 'Unduh Template</button><button class="btn primer" id="csvGo" disabled>Impor</button>');
    var rows = [];
    $('#csvTpl', m).onclick = function () { U.Ekspor.unduh(new Blob(['nama,no_wa,email,tag\nContoh Nama,081234567890,contoh@gmail.com,tryout1\n'], { type: 'text/csv' }), 'template-kontak.csv'); };
    $('#csvF', m).onchange = function () { var r = new FileReader(); r.onload = function () { rows = urai(String(r.result).replace(/^\uFEFF/, '')); $('#csvInfo', m).innerHTML = '<div class="catatan info">' + ik('info') + '<span>' + rows.length + ' baris terbaca. Contoh: ' + esc(rows.slice(0, 2).map(function (x) { return x.nama + ' ' + x.no_wa; }).join(' · ')) + '</span></div>'; $('#csvGo', m).disabled = !rows.length; }; r.readAsText(this.files[0]); };
    $('#csvGo', m).onclick = function () { U.sibuk(this, function () { return T('crm.impor', { rows: rows }); }).then(function (x) { U.tutupLapis(); U.toast(x.ditambah + ' ditambah, ' + x.dilewati + ' dilewati.', 'sukses'); Router.muatUlang(); }).catch(function (e) { U.toast(e.message, 'galat'); }); };
  }

  /* ================= BLAST WA ================= */
  Router.daftar('blast', { judul: 'Blast WhatsApp', peran: SA, kerangka: 'tabel',
    muat: function () { return [['blast.list', {}]]; },
    render: function (ctx) {
      return Q('blast.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var adaJalan = d.rows.some(function (b) { return b.status === 'Berjalan'; });
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Blast <span class="aksen">WhatsApp</span></h1><p>Kirim info massal ber-batch dengan jeda agar nomor aman dari blokir. Kontak opt-out tidak dikirimi.</p></div><div class="aksi"><button class="btn primer" data-aksi="buat">' + ik('megaphone') + 'Buat Blast</button></div></div>' +
          (!d.token ? '<div class="catatan kuning" style="margin-bottom:16px">' + ik('triangle-alert') + '<span>Token Fonnte belum diisi. Buka <a class="tautan" href="#/pengaturan?tab=integrasi">Pengaturan → Integrasi</a>.</span></div>' : '') +
          '<div class="tumpuk">' + (d.rows.length ? d.rows.map(function (b) {
            var pct = b.total ? Math.round((b.terkirim + b.gagal) / b.total * 100) : 0;
            return '<div class="kartu tumpuk"><div class="baris antara"><div><h3>' + esc(b.judul) + '</h3><p class="pudar kecil">' + F.waktu(b.tanggal) + ' · ' + esc(b.oleh) + ' · batch ' + esc(b.batch) + '/menit · jeda ' + esc(b.jeda) + ' dtk</p></div><div class="baris">' + U.lencanaStatus(b.status) +
              (b.status === 'Berjalan' ? '<button class="btn merah kecil" data-aksi="henti" data-id="' + esc(b.id) + '">Hentikan</button>' : '') + '</div></div>' +
              '<p class="pudar" style="white-space:pre-line;max-height:66px;overflow:hidden">' + esc(b.pesan) + '</p><div class="bilah"><i style="width:' + pct + '%"></i></div><div class="meta"><span>' + ik('send', 'k') + F.angka(b.terkirim) + ' terkirim</span><span>' + ik('circle-x', 'k') + F.angka(b.gagal) + ' gagal</span><span>dari ' + F.angka(b.total) + ' penerima</span></div></div>';
          }).join('') : '<div class="kartu">' + U.kosong('Belum ada blast', 'Buat blast pertama untuk mengirim info ke siswa.', 'megaphone') + '</div>') + '</div>';
        ctx.aksi.buat = formBlast;
        ctx.aksi.henti = function (t) { U.konfirmasi('Hentikan blast?', 'Pesan yang belum terkirim dibatalkan.', 'Hentikan', true).then(function (y) { if (y) T('blast.hentikan', { id: t.getAttribute('data-id') }).then(function () { U.toast('Blast dihentikan.', 'sukses'); Router.muatUlang(); }).catch(function (e) { U.toast(e.message, 'galat'); }); }); };
        if (adaJalan) { var t = setTimeout(function () { if (Router.kini && Router.kini.id === 'blast') Data.ambil('blast.list', {}, { paksa: true }).then(function () { Router.segarkanDiam(); }); }, 20000); ctx.bersih = function () { clearTimeout(t); }; }
      });
    } });
  function formBlast() {
    var m = U.modal('Buat Blast WhatsApp', '<form id="fB" class="tumpuk"><div class="medan"><label for="bJ">Judul (internal)</label><input id="bJ" name="judul" placeholder="mis. Info Tryout Gelombang 1"></div>' +
      '<div class="medan"><label for="bP">Pesan</label><textarea id="bP" name="pesan" rows="5" placeholder="Halo {nama}, ..."></textarea><div class="baris" style="gap:6px">' + ['{nama}', '{sekolah}', '{link}', '{institusi}'].map(function (v) { return '<button type="button" class="chip" style="height:32px" data-var="' + v + '">' + v + '</button>'; }).join('') + '<span class="bantu">*tebal* untuk huruf tebal</span></div></div>' +
      '<div class="label">Sasaran</div><div class="grid-2">' + pilihan('segmen', '', [['', 'Semua segmen'], ['Siswa', 'Siswa'], ['Koordinator', 'Koordinator'], ['Umum', 'Umum']], 'Segmen') + pilihan('akses', '', [['', 'Semua status akses'], ['aktif', 'Akses aktif'], ['belum', 'Belum bayar'], ['kedaluwarsa', 'Kedaluwarsa']], 'Akses') +
      pilihSekolah('', 'id_sekolah') + pilihProvinsi('') + '</div><div class="medan"><input name="tag" placeholder="Hanya tag tertentu (opsional)" aria-label="Tag"></div><label class="centang"><input type="checkbox" name="hanyaTerdaftar"> Hanya nomor yang sudah dicek terdaftar WA</label>' +
      '<div class="grid-2"><div class="medan"><label for="bBt">Ukuran batch / menit</label><select id="bBt" name="ukuran_batch"><option>10</option><option selected>20</option><option>50</option></select></div><div class="medan"><label for="bJd">Jeda antar pesan (detik)</label><input id="bJd" name="jeda_detik" type="number" min="3" max="30" value="5"></div></div>' +
      '<div id="bPre" class="catatan info">' + ik('users') + '<span>Tekan <b>Pratinjau</b> untuk menghitung penerima.</span></div></form>', '<button class="btn" id="bCek">' + ik('eye', 'k') + 'Pratinjau</button><button class="btn primer" id="bKirim">' + ik('send', 'k') + 'Kirim Blast</button>', true);
    var f = $('#fB', m);
    $$('[data-var]', m).forEach(function (b) { b.onclick = function () { var t = $('#bP', m), s = t.selectionStart || t.value.length; t.value = t.value.slice(0, s) + b.getAttribute('data-var') + t.value.slice(s); t.focus(); }; });
    var sasaran = function () { var v = U.dataForm(f); return saring({ segmen: v.segmen, akses: v.akses, id_sekolah: v.id_sekolah, provinsi: v.provinsi, tag: v.tag, hanyaTerdaftar: v.hanyaTerdaftar || '' }); };
    $('#bCek', m).onclick = function () { U.sibuk(this, function () { return Q('blast.pratinjau', { sasaran: sasaran() }, { paksa: true }); }).then(function (x) { $('#bPre', m).innerHTML = ik('users') + '<span><b>' + F.angka(x.jumlah) + ' penerima</b>' + (x.contoh.length ? ' · ' + esc(x.contoh.slice(0, 3).join(' · ')) : '') + '. Perkiraan selesai ±' + Math.ceil(x.jumlah / Number(f.ukuran_batch.value)) + ' menit.</span>'; }).catch(function (e) { U.toast(e.message, 'galat'); }); };
    $('#bKirim', m).onclick = function () {
      var v = U.dataForm(f); v.sasaran = sasaran();
      U.sibuk(this, function () { return T('blast.buat', v, { sesudah: [['blast.list', {}]] }); }).then(function (x) { U.tutupLapis(); U.toast('Blast dijadwalkan ke ' + x.total + ' penerima (±' + x.perkiraanMenit + ' menit).', 'sukses'); Router.muatUlang(); }).catch(function (e) { U.tampilGalat(f, e); });
    };
  }

  /* ================= KELOLA SEKOLAH ================= */
  var PROVINSI = ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi', 'Sumatera Selatan', 'Kepulauan Bangka Belitung', 'Bengkulu', 'Lampung', 'DKI Jakarta', 'Banten', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur', 'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur', 'Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara', 'Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara', 'Maluku', 'Maluku Utara', 'Papua', 'Papua Barat', 'Papua Barat Daya', 'Papua Tengah', 'Papua Pegunungan', 'Papua Selatan'];
  Router.daftar('sekolah', { judul: 'Kelola Sekolah', peran: SA, kerangka: 'tabel',
    muat: function () { return [['sekolah.list', saring(hst('sekolah', { q: '', provinsi: '', hal: 1 }))]]; },
    render: function (ctx) {
      var h = hst('sekolah', { q: '', provinsi: '', hal: 1 });
      return Q('sekolah.list', saring(h)).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Kelola Sekolah</h1><p>Siswa mendaftar memakai <b>Kode Sekolah</b>. Bagikan kode ke koordinator tiap sekolah.</p></div><div class="aksi"><button class="btn primer" data-aksi="tambah">' + ik('plus') + 'Tambah Sekolah</button></div></div>' +
          '<div class="saringan">' + cari(h.q, 'Cari nama, kode, kota, NPSN') + pilihProvinsi(h.provinsi) + '</div>' +
          '<div class="kartu tanpa-pad">' + (d.rows.length ? '<div class="tabel-bungkus"><table class="tabel ke-kartu"><thead><tr><th>Kode</th><th>Sekolah</th><th>Wilayah</th><th>Zona</th><th>Koordinator</th><th>Siswa</th><th>Status</th><th></th></tr></thead><tbody>' + d.rows.map(function (s) {
            return '<tr><td data-l="Kode"><button class="lencana hitam mono" data-aksi="salin" data-k="' + esc(s.kode) + '" style="border:0;cursor:pointer" title="Salin kode">' + esc(s.kode) + ' ' + ik('copy', 'k') + '</button></td><td class="lebar"><div class="nama">' + esc(s.nama) + '</div><div class="pudar kecil">NPSN ' + esc(s.npsn || '-') + '</div></td><td data-l="Wilayah" class="pudar">' + esc(s.kota) + ', ' + esc(s.provinsi) + '</td><td data-l="Zona"><span class="lencana">' + esc(s.zona) + '</span></td><td data-l="Koordinator" class="kecil">' + esc(s.koordinator || '—') + '</td><td data-l="Siswa" class="angka">' + F.angka(s.siswa) + '</td><td>' + U.lencanaStatus(s.status === 'aktif' ? 'aktif' : 'nonaktif').replace('Akses Aktif', 'Aktif') + '</td><td class="ka"><button class="btn-ikon" data-aksi="ubah" data-id="' + esc(s.id) + '" aria-label="Ubah">' + ik('pencil', 'k') + '</button></td></tr>'; }).join('') + '</tbody></table></div>' + U.paginasi(d) : U.kosong('Belum ada sekolah', 'Tambahkan sekolah mitra pertama.', 'school')) + '</div>';
        ctx.aksi.tambah = function () { formSekolah(); };
        ctx.aksi.ubah = function (t) { formSekolah(d.rows.filter(function (s) { return s.id === t.getAttribute('data-id'); })[0]); };
        ctx.aksi.salin = function (t) { U.salin(t.getAttribute('data-k'), 'Kode sekolah'); };
        ikatSaringan(ctx, h);
      });
    } });
  function formSekolah(s) {
    s = s || {};
    var m = U.laci('<h2>' + (s.id ? 'Ubah Sekolah' : 'Tambah Sekolah') + '</h2>' + (s.kode ? '<p class="pudar kecil">Kode: <b class="mono">' + esc(s.kode) + '</b></p>' : ''),
      '<form id="fS" class="tumpuk"><div class="medan"><label for="sN">Nama Sekolah <span class="wajib">*</span></label><input id="sN" name="nama" value="' + esc(s.nama) + '"></div><div class="grid-2"><div class="medan"><label for="sNp">NPSN</label><input id="sNp" name="npsn" inputmode="numeric" value="' + esc(s.npsn) + '"></div>' +
      '<div class="medan"><label for="sZ">Zona Waktu</label><select id="sZ" name="zona">' + ['WIB', 'WITA', 'WIT'].map(function (z) { return '<option' + (s.zona === z ? ' selected' : '') + '>' + z + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="grid-2"><div class="medan"><label for="sK">Kota/Kabupaten <span class="wajib">*</span></label><input id="sK" name="kota" value="' + esc(s.kota) + '"></div><div class="medan"><label for="sP">Provinsi <span class="wajib">*</span></label><select id="sP" name="provinsi"><option value="">Pilih…</option>' + PROVINSI.map(function (p) { return '<option' + (s.provinsi === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="label" style="margin-top:6px">Koordinator (admin sekolah)</div><div class="medan"><label for="sE">Email Google koordinator</label><input id="sE" name="email_koordinator" type="email" placeholder="guru@gmail.com"><span class="bantu">' + (s.koordinator ? 'Saat ini: ' + esc(s.koordinator) + '. ' : '') + 'Koordinator masuk dengan akun Google ini.</span></div>' +
      '<div class="grid-2"><div class="medan"><label for="sKN">Nama koordinator</label><input id="sKN" name="nama_koordinator"></div><div class="medan"><label for="sKW">WA koordinator</label><input id="sKW" name="wa_koordinator" inputmode="tel"></div></div>' +
      (s.id ? '<label class="centang"><input type="checkbox" name="kode_baru"> Buat kode sekolah baru (kode lama tidak berlaku)</label><div class="medan"><label for="sSt">Status</label><select id="sSt" name="status"><option value="aktif">Aktif</option><option value="nonaktif"' + (s.status === 'nonaktif' ? ' selected' : '') + '>Nonaktif (siswa baru tidak bisa mendaftar)</option></select></div>' : '') + '</form>',
      '<button class="btn primer penuh" id="sSimpan">Simpan</button><button class="btn penuh" data-tutup>Batal</button>');
    $('#sSimpan', m).onclick = function () {
      var f = $('#fS', m), p = U.dataForm(f); if (s.id) p.id = s.id;
      U.sibuk(this, function () { return T('sekolah.simpan', p); }).then(function (r) {
        U.tutupLapis(); App.segarkanBoot().catch(function () { });
        U.modal('Sekolah tersimpan', '<p>Bagikan kode ini ke koordinator agar siswa bisa mendaftar:</p><div class="ringkas" style="min-height:0;justify-items:center;text-align:center"><div class="nilai mono" style="font-size:34px;letter-spacing:.08em">' + esc(r.kode) + '</div></div>', '<button class="btn" id="kS">' + ik('copy', 'k') + 'Salin Kode</button><button class="btn primer" data-tutup>Selesai</button>');
        $('#kS').onclick = function () { U.salin(r.kode, 'Kode sekolah'); };
        Router.muatUlang();
      }).catch(function (e) { U.tampilGalat(f, e); });
    };
  }

  /* ================= KELOLA VIDEO ================= */
  Router.daftar('video-kelola', { judul: 'Kelola Video', peran: SA, kerangka: 'tabel',
    muat: function () { return [['video.kelola', {}]]; },
    render: function (ctx) {
      return Q('video.kelola', {}).then(function (d) {
        if (ctx.basi()) return;
        var b = d.bunny, siap = b.library && b.key;
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Kelola Video</h1><p>' + d.video.length + ' video kompetensi · seret untuk mengubah urutan</p></div><div class="aksi"><button class="btn primer" data-aksi="tambah">' + ik('plus') + 'Tambah Video</button></div></div>' +
          (siap ? '<div class="catatan hijau" style="margin-bottom:16px">' + ik('circle-check') + '<span>Bunny Stream terhubung (Library ID & Token Key terisi). ' + (b.cdn ? 'Thumbnail otomatis dari ' + esc(b.cdn) + '.' : 'Isi CDN Host di Pengaturan agar thumbnail otomatis tampil.') + '</span></div>'
            : '<div class="catatan kuning" style="margin-bottom:16px">' + ik('triangle-alert') + '<span>Bunny Stream belum terhubung. Isi <b>Library ID</b> dan <b>Token Key</b> di <a class="tautan" href="#/pengaturan?tab=integrasi">Pengaturan → Integrasi</a>.</span></div>') +
          '<div class="kartu tanpa-pad" id="daftarVid">' + d.video.map(function (v, i) {
            return '<div class="urut-baris" draggable="true" data-id="' + esc(v.id) + '"><span class="pegangan" aria-hidden="true">' + ik('grip-vertical') + '</span><span class="lencana hitam no-urut">' + ('0' + v.urutan).slice(-2) + '</span>' +
              '<div class="thumb" style="background:linear-gradient(135deg,#FDE7C8,#FBD0C0)">' + (v.thumb ? '<img src="' + esc(v.thumb) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</div>' +
              '<div style="min-width:0"><div class="tebal" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(v.judul) + '</div><div class="meta"><span class="lencana lav">' + esc(v.kompetensi || '-') + '</span><span>' + (v.durasi ? F.durasi(v.durasi) : 'durasi —') + '</span><span class="mono">' + (v.bunny_video_id ? esc(v.bunny_video_id.slice(0, 13)) + '…' : '<span style="color:var(--merah-terang)">ID Bunny kosong</span>') + '</span>' + (v.status === 'draf' ? '<span class="lencana">Draf</span>' : '') + '</div></div>' +
              '<div class="baris aksi-baris" style="gap:6px"><button class="btn-ikon" data-aksi="naik" data-i="' + i + '" aria-label="Naikkan">' + ik('chevron-left', 'k').replace('class="ik k"', 'class="ik k" style="transform:rotate(90deg)"') + '</button><button class="btn-ikon" data-aksi="turun" data-i="' + i + '" aria-label="Turunkan">' + ik('chevron-right', 'k').replace('class="ik k"', 'class="ik k" style="transform:rotate(90deg)"') + '</button>' +
              '<a class="btn-ikon" href="#/putar/' + esc(v.id) + '" aria-label="Pratinjau">' + ik('eye', 'k') + '</a><button class="btn-ikon" data-aksi="ubah" data-id="' + esc(v.id) + '" aria-label="Ubah">' + ik('pencil', 'k') + '</button></div></div>';
          }).join('') + '</div>';
        var urutan = d.video.map(function (v) { return v.id; });
        var simpanUrut = U.debounce(function () { T('video.urut', { ids: urutan }).then(function () { U.toast('Urutan disimpan.', 'sukses'); Router.muatUlang(); }).catch(function (e) { U.toast(e.message, 'galat'); }); }, 500);
        var tukar = function (i, j) { if (j < 0 || j >= urutan.length) return; var t = urutan[i]; urutan[i] = urutan[j]; urutan[j] = t; var w = $('#daftarVid'), el = w.children; if (j > i) w.insertBefore(el[j], el[i]); else w.insertBefore(el[i], el[j]); simpanUrut(); };
        ctx.aksi.naik = function (t) { var i = urutan.indexOf(t.closest('[data-id]').getAttribute('data-id')); tukar(i, i - 1); };
        ctx.aksi.turun = function (t) { var i = urutan.indexOf(t.closest('[data-id]').getAttribute('data-id')); tukar(i, i + 1); };
        var seret = null;
        ctx.on('dragstart', '.urut-baris', function (e, t) { seret = t; t.classList.add('diseret'); e.dataTransfer.effectAllowed = 'move'; });
        ctx.on('dragend', '.urut-baris', function (e, t) { t.classList.remove('diseret'); urutan = $$('#daftarVid .urut-baris').map(function (x) { return x.getAttribute('data-id'); }); simpanUrut(); });
        ctx.on('dragover', '.urut-baris', function (e, t) { e.preventDefault(); if (!seret || seret === t) return; var r = t.getBoundingClientRect(); t.parentNode.insertBefore(seret, e.clientY > r.top + r.height / 2 ? t.nextSibling : t); });
        ctx.aksi.tambah = function () { formVideo(); };
        ctx.aksi.ubah = function (t) { formVideo(d.video.filter(function (v) { return v.id === t.getAttribute('data-id'); })[0]); };
      });
    } });
  function formVideo(v) {
    v = v || {};
    var m = U.modal(v.id ? 'Ubah Video ' + v.urutan : 'Tambah Video', '<form id="fV" class="tumpuk"><div class="medan"><label for="vJ">Judul <span class="wajib">*</span></label><input id="vJ" name="judul" value="' + esc(v.judul) + '"></div>' +
      '<div class="grid-2"><div class="medan"><label for="vK">Kompetensi</label><input id="vK" name="kompetensi" value="' + esc(v.kompetensi) + '" list="dlKomp"><datalist id="dlKomp"><option>Keterampilan Klinis</option><option>Pencegahan Infeksi</option><option>Pemberian Obat</option><option>Kebutuhan Dasar</option><option>Kegawatdaruratan</option><option>Komunikasi</option><option>Dokumentasi</option></datalist></div>' +
      '<div class="medan"><label for="vD">Durasi (mm:ss)</label><input id="vD" name="durasi" value="' + (v.durasi ? F.durasi(v.durasi) : '') + '" placeholder="12:30"></div></div>' +
      '<div class="medan"><label for="vB">Bunny Video ID</label><input id="vB" name="bunny_video_id" class="mono" value="' + esc(v.bunny_video_id) + '" placeholder="32d140e2-e4f4-4eec-9d53-20371e9be607"><span class="bantu">Bunny → Stream → Library → Video → salin <b>Video ID</b> (GUID).</span></div>' +
      '<div class="medan"><label for="vT">URL thumbnail (opsional)</label><input id="vT" name="thumbnail" value="' + esc(v.thumbnail) + '" placeholder="Kosongkan agar memakai thumbnail Bunny"></div>' +
      '<div class="medan"><label for="vDs">Deskripsi</label><textarea id="vDs" name="deskripsi" rows="3">' + esc(v.deskripsi) + '</textarea></div>' +
      '<div class="medan"><label for="vS">Status</label><select id="vS" name="status"><option value="tayang">Tayang</option><option value="draf"' + (v.status === 'draf' ? ' selected' : '') + '>Draf (disembunyikan dari siswa)</option></select></div></form>',
      '<button class="btn" data-tutup>Batal</button><button class="btn primer" id="vSimpan">Simpan</button>', true);
    $('#vSimpan', m).onclick = function () { var f = $('#fV', m), p = U.dataForm(f); if (v.id) p.id = v.id; U.sibuk(this, function () { return T('video.simpan', p); }).then(function () { U.tutupLapis(); U.toast('Video tersimpan.', 'sukses'); Router.muatUlang(); }).catch(function (e) { U.tampilGalat(f, e); }); };
  }

  /* ================= KELOLA ADMIN ================= */
  Router.daftar('admin', { judul: 'Kelola Admin', peran: SA, kerangka: 'tabel',
    muat: function () { return [['admin.list', {}]]; },
    render: function (ctx) {
      return Q('admin.list', {}).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Kelola Admin</h1><p>Super Admin mengelola semua sekolah. Koordinator (Admin) hanya melihat sekolahnya.</p></div><div class="aksi"><button class="btn primer" data-aksi="tambah">' + ik('plus') + 'Tambah Admin</button></div></div>' +
          '<div class="kartu tanpa-pad"><div class="tabel-bungkus"><table class="tabel ke-kartu"><thead><tr><th>Nama</th><th>Peran</th><th>Sekolah</th><th>WhatsApp</th><th>Status</th><th></th></tr></thead><tbody>' + d.rows.map(function (a, i) {
            return '<tr><td class="lebar">' + orang(a.nama || a.email, a.email) + '</td><td data-l="Peran">' + (a.peran === 'super_admin' ? '<span class="lencana hitam">Super Admin</span>' : '<span class="lencana emas">Koordinator</span>') + '</td><td data-l="Sekolah" class="pudar">' + esc(a.sekolah || '—') + '</td><td data-l="WhatsApp" class="mono">' + esc(F.hp(a.no_wa) || '—') + '</td><td>' + (a.status === 'aktif' ? '<span class="lencana hijau">Aktif</span>' : '<span class="lencana">Nonaktif</span>') + '</td><td class="ka"><button class="btn-ikon" data-aksi="ubah" data-i="' + i + '" aria-label="Ubah">' + ik('pencil', 'k') + '</button></td></tr>'; }).join('') + '</tbody></table></div></div>';
        ctx.aksi.tambah = function () { formAdmin(); };
        ctx.aksi.ubah = function (t) { formAdmin(d.rows[Number(t.getAttribute('data-i'))]); };
      });
    } });
  function formAdmin(a) {
    a = a || { peran: 'admin', status: 'aktif' };
    var m = U.modal(a.email ? 'Ubah Admin' : 'Tambah Admin', '<form id="fA" class="tumpuk"><div class="medan"><label for="aE">Email Google <span class="wajib">*</span></label><input id="aE" name="email" type="email" value="' + esc(a.email) + '"' + (a.email ? ' readonly' : '') + '></div>' +
      '<div class="grid-2"><div class="medan"><label for="aN">Nama <span class="wajib">*</span></label><input id="aN" name="nama" value="' + esc(a.nama) + '"></div><div class="medan"><label for="aW">WhatsApp</label><input id="aW" name="no_wa" value="' + esc(a.no_wa) + '" inputmode="tel"></div></div>' +
      '<div class="grid-2"><div class="medan"><label for="aP">Peran</label><select id="aP" name="peran"><option value="admin">Koordinator (Admin sekolah)</option><option value="super_admin"' + (a.peran === 'super_admin' ? ' selected' : '') + '>Super Admin</option></select></div>' +
      '<div class="medan"><label for="aS">Sekolah</label><select id="aS" name="id_sekolah"><option value="">—</option>' + (boot().sekolah || []).map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === a.id_sekolah ? ' selected' : '') + '>' + esc(s.nama) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="medan"><label for="aSt">Status</label><select id="aSt" name="status"><option value="aktif">Aktif</option><option value="nonaktif"' + (a.status === 'nonaktif' ? ' selected' : '') + '>Nonaktif (langsung keluar)</option></select></div></form>', '<button class="btn" data-tutup>Batal</button><button class="btn primer" id="aSimpan">Simpan</button>');
    $('#aSimpan', m).onclick = function () { var f = $('#fA', m); U.sibuk(this, function () { return T('admin.simpan', U.dataForm(f)); }).then(function () { U.tutupLapis(); U.toast('Admin tersimpan.', 'sukses'); Router.muatUlang(); }).catch(function (e) { U.tampilGalat(f, e); }); };
  }

  /* ================= IMPOR DATA ================= */
  var TABEL_IMPOR = [['SEKOLAH', 'Sekolah'], ['ADMIN', 'Admin / koordinator'], ['VIDEO', 'Video'], ['SISWA', 'Siswa'], ['PEMBAYARAN', 'Pembayaran'], ['AKSES', 'Masa akses']];
  Router.daftar('impor', { judul: 'Impor Data', peran: SA,
    render: function (ctx) {
      var h = hst('impor', { sumber: '', hasil: null });
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Impor <span class="aksen">Data</span></h1><p>Pindahkan data dari spreadsheet lain (app lama/versi sebelumnya). Sumber hanya dibaca, kolom dicocokkan berdasarkan nama header, aman diulang.</p></div></div>' +
        '<div class="dua-kolom"><form class="kartu tumpuk" id="fI"><div class="medan"><label for="iS">URL atau ID spreadsheet sumber</label><input id="iS" name="sumber" value="' + esc(h.sumber) + '" placeholder="https://docs.google.com/spreadsheets/d/…"><span class="bantu">Harus milik akun Google yang sama dengan pemilik aplikasi.</span></div>' +
        '<div class="label">Data yang diimpor</div>' + TABEL_IMPOR.map(function (t) { return '<label class="centang"><input type="checkbox" name="t_' + t[0] + '" checked> ' + t[1] + ' <span class="pudar kecil">(tab "' + t[0] + '")</span></label>'; }).join('') +
        '<label class="centang"><input type="checkbox" name="timpa"> Timpa data yang sudah ada (default: hanya tambah yang baru)</label>' +
        '<div class="grid-2" style="gap:10px"><button class="btn" type="button" id="iPindai">' + ik('search', 'k') + 'Pindai (uji)</button><button class="btn primer" type="button" id="iJalan">' + ik('database', 'k') + 'Jalankan Impor</button></div></form>' +
        '<div class="tumpuk" id="iHasil">' + (h.hasil ? hasilImpor(h.hasil) : '<div class="kartu">' + U.kosong('Belum ada hasil', 'Tekan Pindai dulu untuk melihat perkiraan tanpa menulis apa pun.', 'database') + '</div>') +
        '<div class="kartu tumpuk"><h3>Tips</h3><ul style="margin:0;padding-left:20px;display:grid;gap:6px" class="pudar"><li>Header boleh berbeda urutan, mis. <code>Email</code>, <code>Nama</code>, <code>No WA</code>, <code>Kode Sekolah</code>.</li><li>Siswa dicocokkan dengan email, sekolah dengan kode/NPSN/nama.</li><li>Jalankan impor sekali lagi tepat sebelum pindah (delta).</li><li>Sesi login lama tidak ikut pindah; siswa cukup masuk ulang.</li></ul></div></div></div>';
      var f = $('#fI', ctx.el);
      var payload = function () { var v = U.dataForm(f); h.sumber = v.sumber; return { sumber: v.sumber, timpa: v.timpa, tabel: TABEL_IMPOR.filter(function (t) { return v['t_' + t[0]]; }).map(function (t) { return t[0]; }) }; };
      var tampil = function (r) { h.hasil = r; $('#iHasil').firstElementChild.outerHTML = hasilImpor(r); };
      $('#iPindai', ctx.el).onclick = function () { U.sibuk(this, function () { return Q('impor.pindai', payload(), { paksa: true }); }).then(tampil).catch(function (e) { U.toast(e.message, 'galat'); }); };
      $('#iJalan', ctx.el).onclick = function () { var b = this; U.konfirmasi('Jalankan impor?', 'Data dari spreadsheet sumber akan ditambahkan ke database aplikasi.', 'Jalankan').then(function (y) { if (y) U.sibuk(b, function () { return T('impor.jalankan', payload()); }).then(function (r) { tampil(r); U.toast('Impor selesai.', 'sukses'); App.segarkanBoot().catch(function () { }); }).catch(function (e) { U.toast(e.message, 'galat'); }); }); };
    } });
  function hasilImpor(r) {
    return '<div class="kartu tanpa-pad"><div style="padding:18px 20px 10px"><h3>' + (r.dry ? 'Hasil Pindai (belum ditulis)' : 'Hasil Impor') + '</h3><p class="pudar kecil">Sumber: ' + esc(r.sumber.nama) + '</p></div><div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Data</th><th class="ka">Di sumber</th><th class="ka">Ditambah</th><th class="ka">Diperbarui</th><th class="ka">Dilewati</th></tr></thead><tbody>' +
      Object.keys(r.laporan).map(function (k) { var x = r.laporan[k]; return '<tr><td class="nama">' + k + (x.catatan ? '<div class="pudar kecil">' + esc(x.catatan) + '</div>' : '') + '</td><td class="ka angka">' + x.sumber + '</td><td class="ka angka tebal" style="color:var(--hijau)">' + x.ditambah + '</td><td class="ka angka">' + x.diperbarui + '</td><td class="ka angka pudar">' + x.dilewati + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      (r.peringatan.length ? '<div style="padding:14px 20px"><div class="catatan kuning">' + ik('triangle-alert') + '<span>' + r.peringatan.map(esc).join('<br>') + '</span></div></div>' : '') + '</div>';
  }

  /* ================= PENGATURAN ================= */
  Router.daftar('pengaturan', { judul: 'Pengaturan', peran: SA,
    muat: function () { return [['setelan.get', {}]]; },
    render: function (ctx) {
      var h = hst('setelan', { tab: 'umum' }); if (ctx.q.tab) h.tab = ctx.q.tab;
      return Q('setelan.get', {}).then(function (d) {
        if (ctx.basi()) return;
        var v = function (k) { return esc(d.nilai[k] ? d.nilai[k].nilai : ''); }, rh = d.rahasia;
        var medan = function (k, label, tipe, bantu) { return '<div class="medan"><label for="s_' + k + '">' + label + '</label>' + (tipe === 'area' ? '<textarea id="s_' + k + '" name="' + k + '" rows="4">' + v(k) + '</textarea>' : '<input id="s_' + k + '" name="' + k + '" value="' + v(k) + '"' + (tipe ? ' type="' + tipe + '"' : '') + '>') + (bantu ? '<span class="bantu">' + bantu + '</span>' : '') + '</div>'; };
        var saklar = function (k, label) { return '<label class="baris antara" style="padding:6px 0"><span class="tebal">' + label + '</span><span class="saklar"><input type="checkbox" name="' + k + '"' + (d.nilai[k] && d.nilai[k].nilai === 'YA' ? ' checked' : '') + '><span></span></span></label>'; };
        var rahasia = function (k, label, bantu, publik) { var x = rh[k]; return '<div class="medan"><label for="r_' + k + '">' + label + ' ' + (x.ada ? '<span class="lencana hijau">Terisi</span>' : '<span class="lencana">Belum</span>') + '</label><div class="baris" style="flex-wrap:nowrap"><input id="r_' + k + '" data-rahasia="' + k + '" ' + (publik ? '' : 'type="password" ') + 'autocomplete="off" placeholder="' + esc(x.ada ? x.samar : 'Belum diisi') + '" class="input"><button class="btn kecil" type="button" data-aksi="simpanR" data-k="' + k + '">Simpan</button></div>' + (bantu ? '<span class="bantu">' + bantu + '</span>' : '') + '</div>'; };
        var tabs = [['umum', 'Umum'], ['bayar', 'Pembayaran & Akses'], ['disclaimer', 'Disclaimer'], ['flag', 'Aturan Flag'], ['notif', 'Notifikasi'], ['integrasi', 'Integrasi & Keamanan']];
        var isi = {
          umum: medan('NAMA_INSTITUSI', 'Nama institusi') + medan('APP_URL', 'Alamat aplikasi (frontend)', 'url', 'Dipakai sebagai {link} di pesan. Contoh: https://username.github.io/portal-ukom') + medan('PENGUMUMAN', 'Pengumuman di beranda siswa', 'area', 'Kosongkan untuk menyembunyikan.'),
          bayar: '<div class="grid-2">' + medan('BIAYA', 'Biaya administrasi (Rp)', 'number') + medan('MASA_AKSES_HARI', 'Masa akses (hari)', 'number') + '</div><div class="grid-2">' + medan('BANK_NAMA', 'Nama bank') + medan('BANK_REKENING', 'Nomor rekening') + '</div>' + medan('BANK_ATAS_NAMA', 'Atas nama') + medan('PENGINGAT_HARI', 'Kirim pengingat sebelum berakhir (hari)', 'number'),
          disclaimer: medan('DISCLAIMER_TEKS', 'Teks disclaimer (satu poin per baris)', 'area') + '<div class="baris"><span class="lencana">Versi ' + v('DISCLAIMER_VERSI') + '</span></div><label class="centang"><input type="checkbox" name="minta_ulang"> Minta semua siswa menyetujui ulang (versi naik)</label>',
          flag: '<div class="grid-2">' + medan('FLAG_MAKS_PERANGKAT', 'Maks perangkat per 7 hari', 'number') + medan('FLAG_MAKS_DITENDANG', 'Maks sesi ditendang per 24 jam', 'number') + medan('FLAG_MAKS_JAM', 'Maks jam tonton per hari', 'number') + medan('FLAG_MAKS_PUTAR', 'Maks putar ulang 1 video per hari', 'number') + '</div><div class="catatan info">' + ik('info') + '<span>Melewati batas hanya membuat flag. Tidak ada pemblokiran otomatis.</span></div>',
          notif: saklar('NOTIF_WA_AKTIF', 'WhatsApp (Fonnte) aktif') + saklar('NOTIF_EMAIL_AKTIF', 'Email aktif') + '<div class="label" style="margin-top:6px">Kejadian</div>' + Object.keys(d.notif).map(function (k) { var e = d.notif[k];
            return '<div class="kartu rapat tumpuk" style="gap:10px"><div class="baris antara"><b>' + esc(e.label) + '</b><div class="baris"><label class="centang kecil"><input type="checkbox" data-ev="' + k + '" data-kanal="wa"' + (e.wa ? ' checked' : '') + '> WA</label><label class="centang kecil"><input type="checkbox" data-ev="' + k + '" data-kanal="email"' + (e.email ? ' checked' : '') + '> Email</label></div></div><textarea class="input" rows="3" data-ev="' + k + '" data-kanal="pesan" style="min-height:84px">' + esc(e.pesan) + '</textarea></div>'; }).join(''),
          integrasi: '<div class="label">Login Google</div>' + rahasia('GOOGLE_CLIENT_ID', 'OAuth Client ID', 'Google Cloud Console → Clients → Web application. Berakhiran .apps.googleusercontent.com', true) +
            '<div class="label" style="margin-top:8px">Bunny Stream</div>' + rahasia('BUNNY_LIBRARY_ID', 'Video Library ID', 'Bunny → Stream → library → API → Video Library ID (angka).', true) + rahasia('BUNNY_TOKEN_KEY', 'Token Authentication Key', 'Bunny → Stream → library → Security → Embed view token authentication → salin key.') + rahasia('BUNNY_CDN_HOST', 'CDN Hostname (untuk thumbnail)', 'Contoh: vz-abc123-456.b-cdn.net', true) +
            '<div class="label" style="margin-top:8px">WhatsApp</div>' + rahasia('FONNTE_TOKEN', 'Token Fonnte', 'fonnte.com → Device → Token.') +
            '<div class="label" style="margin-top:8px">Akses darurat</div><div class="medan"><label for="dS">Sandi darurat baru (nama pengguna: ' + esc(d.darurat.user || 'darurat') + ')</label><div class="baris" style="flex-wrap:nowrap"><input id="dS" type="password" class="input" autocomplete="new-password" placeholder="Minimal 12 karakter, huruf + angka"><button class="btn kecil" type="button" data-aksi="ganti">Ganti</button></div></div>' +
            '<div class="catatan info">' + ik('lock') + '<span>Rahasia disimpan di Script Properties Apps Script, tidak di Sheets atau kode. Nilai yang tersimpan hanya ditampilkan tersamar.</span></div>'
        };
        ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Pengaturan</h1><p>Perubahan langsung berlaku untuk semua pengguna.</p></div></div>' +
          '<div class="chips" style="margin-bottom:16px">' + tabs.map(function (t) { return '<button class="chip' + (h.tab === t[0] ? ' aktif' : '') + '" data-aksi="tab" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
          '<form class="kartu tumpuk" id="fSet" style="max-width:820px" novalidate>' + isi[h.tab] + '</form>' +
          (h.tab !== 'integrasi' ? '<div style="position:sticky;bottom:calc(var(--nav-bawah) + 12px);max-width:820px;margin-top:16px;display:flex;justify-content:flex-end;gap:10px;padding:12px;background:var(--kartu);border:1px solid var(--garis);border-radius:999px;box-shadow:var(--bayang-naik)"><button class="btn" data-aksi="batal">Batal</button><button class="btn primer" data-aksi="simpan">' + ik('check') + 'Simpan Pengaturan</button></div>' : '');
        ctx.aksi.tab = function (t) { h.tab = t.getAttribute('data-t'); Router.tampilkan({ diam: true }); };
        ctx.aksi.batal = function () { Router.tampilkan({ diam: true }); };
        ctx.aksi.simpan = function (b) {
          var f = $('#fSet'), p = { nilai: {} };
          $$('[name]', f).forEach(function (e) { if (e.name === 'minta_ulang') p.minta_ulang = e.checked; else if (e.type === 'checkbox') p.nilai[e.name] = e.checked ? 'YA' : 'TIDAK'; else p.nilai[e.name] = e.value.trim(); });
          if (h.tab === 'notif') { p.notif = {}; $$('[data-ev]', f).forEach(function (e) { var k = e.getAttribute('data-ev'), c = e.getAttribute('data-kanal'); p.notif[k] = p.notif[k] || {}; p.notif[k][c] = c === 'pesan' ? e.value : e.checked; }); }
          U.sibuk(b, function () { return T('setelan.simpan', p, { sesudah: [['setelan.get', {}]] }); }).then(function () { U.toast('Pengaturan tersimpan.', 'sukses'); App.segarkanBoot().catch(function () { }); Router.muatUlang(); }).catch(function (e) { U.tampilGalat(f, e); });
        };
        ctx.aksi.simpanR = function (b) {
          var k = b.getAttribute('data-k'), inp = $('[data-rahasia="' + k + '"]'), val = inp.value.trim();
          if (!val) { U.toast('Isi nilai baru dulu (kosong = tidak diubah).', 'peringatan'); return; }
          U.sibuk(b, function () { return T('rahasia.simpan', { kunci: k, nilai: val }); }).then(function () { inp.value = ''; U.toast('Tersimpan aman di Script Properties.', 'sukses'); Router.muatUlang(); App.segarkanBoot().catch(function () { }); }).catch(function (e) { U.toast(e.message, 'galat'); });
        };
        ctx.aksi.ganti = function (b) { var inp = $('#dS'); U.sibuk(b, function () { return T('darurat.ganti', { sandi: inp.value }); }).then(function () { inp.value = ''; U.toast('Sandi darurat diganti. Simpan baik-baik.', 'sukses'); }).catch(function (e) { U.toast(e.message, 'galat'); }); };
      });
    } });
})(window);
