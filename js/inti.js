/* inti.js — Mesin aplikasi: klien API (tanpa preflight CORS), cache SWR + batch + prefetch, sesi, router instan, komponen UI. */
(function (W) {
  'use strict';
  var CFG = W.CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ikon(n, k) { return '<svg class="ik' + (k ? ' ' + k : '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }

  /* ---------- format Indonesia ---------- */
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var F = {
    angka: function (n) { return Number(n || 0).toLocaleString('id-ID'); },
    rp: function (n) { return 'Rp ' + Number(n || 0).toLocaleString('id-ID'); },
    rpRingkas: function (n) { n = Number(n || 0); return n >= 1e9 ? 'Rp ' + (n / 1e9).toFixed(1).replace('.', ',') + ' M' : n >= 1e6 ? 'Rp ' + (n / 1e6).toFixed(1).replace('.', ',') + ' jt' : F.rp(n); },
    tgl: function (s) { if (!s) return '-'; var p = String(s).slice(0, 10).split('-'); return p.length === 3 ? Number(p[2]) + ' ' + BULAN[Number(p[1]) - 1] + ' ' + p[0] : s; },
    tglPendek: function (s) { if (!s) return '-'; var p = String(s).slice(0, 10).split('-'); return p.length === 3 ? Number(p[2]) + ' ' + BULAN[Number(p[1]) - 1].slice(0, 3) + ' ' + p[0] : s; },
    waktu: function (s) { if (!s) return '-'; return F.tglPendek(s) + (String(s).length > 10 ? ', ' + String(s).slice(11, 16) : ''); },
    durasi: function (d) { d = Math.max(0, Math.round(d || 0)); var j = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60), s = d % 60; return (j ? j + ':' + ('0' + m).slice(-2) : m) + ':' + ('0' + s).slice(-2); },
    inisial: function (n) { return String(n || '?').trim().charAt(0).toUpperCase() || '?'; },
    hp: function (h) { return String(h || '').replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3'); }
  };

  /* ---------- bilah progres atas ---------- */
  var Muat = { n: 0, el: null, mulai: function () { this.n++; this._set(); }, selesai: function () { this.n = Math.max(0, this.n - 1); this._set(); },
    _set: function () { var e = this.el || (this.el = $('#muatAtas')); if (!e) return; if (this.n > 0) { e.classList.add('jalan'); e.style.width = '70%'; } else { e.style.width = '100%'; setTimeout(function () { if (!Muat.n) { e.classList.remove('jalan'); e.style.width = '0'; } }, 220); } } };

  /* ---------- klien API ---------- */
  var BACA = {};
  function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
  aksiBaca('auth.config auth.boot sekolah.cek video.list video.putar bayar.list bayar.bukti dash.data siswa.list siswa.detail flag.list flag.detail sekolah.list admin.list video.kelola setelan.get crm.list blast.list blast.pratinjau impor.pindai');
  var TANPA_EPOCH = { 'video.progres': 1, 'notif.kuras': 1 };
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);
  function urlValid() { return CFG.GAS_API_URL && !/GANTI|XXXX/.test(CFG.GAS_API_URL); }

  var API = {
    token: '', lastMs: 0, versiServer: '',
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.v) self.versiServer = res.v;
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || {};
          if (['AUTH_REQUIRED', 'SESI_DITENDANG', 'AKUN_DIBLOKIR'].indexOf(er.code) > -1 && !/^auth\.(google|darurat)|siswa\.daftar/.test(action)) Sesi.berakhir(er.code, er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch' && !TANPA_EPOCH[action]) Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = W.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) {
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : (err && /tidak valid/.test(err.message) ? err.message : 'Tidak dapat terhubung ke server. Periksa internet Anda.'));
        });
    },
    hangatkan: function (lingkup) {
      if (!urlValid()) return;
      try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
    },
    suar: function (action, payload) {          // kirim saat halaman ditutup (tanpa menunggu balasan)
      var body = JSON.stringify({ action: action, token: this.token, payload: payload || {} });
      try { if (navigator.sendBeacon && navigator.sendBeacon(CFG.GAS_API_URL, new Blob([body], { type: 'text/plain;charset=utf-8' }))) return; } catch (e) { }
      try { fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, keepalive: true }); } catch (e) { }
    }
  };
  var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

  /* ---------- lapisan data: SWR + dedupe + epoch + batch + prefetch ---------- */
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    punya: function (a, p) { var e = this.c[this.kunci(a, p)]; return !!(e && !e.tulis); },
    _jaringan: function (a, p, k, latar, paksa) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, paksa ? Object.assign({}, p, { _fresh: true }) : p, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
            .then(function (hasil) {
              paket.forEach(function (j, i) {
                var r = hasil[i] || {};
                if (r.ok) j.ok(r.data);
                else { var er = r.error || {}; if (['AUTH_REQUIRED', 'SESI_DITENDANG', 'AKUN_DIBLOKIR'].indexOf(er.code) > -1) Sesi.berakhir(er.code, er.message); j.gagal(new ApiError(er.code, er.message, er.fields)); }
              });
            }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (W.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: debounce(function () {
      try { var o = {}; Object.keys(Data.c).filter(function (k) { return !/^bayar\.bukti|^video\.putar/.test(k); }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; });
        sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { }
    }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
  };
  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }

  /* ---------- sesi ---------- */
  var Sesi = {
    uid: '', peran: '', boot: null,
    muat: function () {
      try { var t = localStorage.getItem('ukom_token') || ''; if (t) this.pasangToken(t); } catch (e) { }
      return !!API.token;
    },
    pasangToken: function (t) {
      API.token = t;
      try { var b = t.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; var p = JSON.parse(decodeURIComponent(escape(atob(b)))); this.uid = p.u; this.peran = p.r; if (p.x < Date.now()) { this.hapus(); return false; } }
      catch (e) { this.uid = ''; this.peran = ''; }
      return true;
    },
    simpanToken: function (t) { this.pasangToken(t); try { localStorage.setItem('ukom_token', t); } catch (e) { } },
    terapkanBoot: function (b) { this.boot = b; try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { } },
    bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
    hapus: function () {
      Data.hapusSemua();
      try { localStorage.removeItem('ukom_token'); sessionStorage.removeItem('boot_' + this.uid); Object.keys(W.HST || {}).forEach(function (k) { delete W.HST[k]; }); } catch (e) { }
      API.token = ''; this.uid = ''; this.peran = ''; this.boot = null;
    },
    berakhir: function (code, pesan) {
      if (this._berakhir) return; this._berakhir = true;
      this.hapus();
      setTimeout(function () { Sesi._berakhir = false; }, 1500);
      if (W.App && App.layarStatus) App.layarStatus(code, pesan);
    }
  };

  /* ---------- router instan ---------- */
  var Halaman = {};
  W.HST = {};
  var Router = {
    seq: 0, kini: null, el: null,
    daftar: function (id, def) { Halaman[id] = def; },
    urai: function () {
      var h = location.hash.replace(/^#\/?/, ''), q = {}, i = h.indexOf('?'), jalur = i > -1 ? h.slice(0, i) : h;
      if (i > -1) h.slice(i + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
      var bag = jalur.split('/');
      return { id: bag[0] || '', param: bag.slice(1).map(decodeURIComponent), q: q };
    },
    ke: function (h) { if (location.hash === h) this.tampilkan(); else location.hash = h; },
    tampilkan: function (opsi) {
      opsi = opsi || {};
      var r = this.urai(), def = Halaman[r.id];
      if (!def || (def.peran && def.peran.indexOf(Sesi.peran) === -1)) { var awal = App.halamanAwal(); if (r.id !== awal) { location.replace('#/' + awal); return; } def = Halaman[awal]; }
      if (!opsi.diam && this.kini && this.kini.ctx.bersih) { try { this.kini.ctx.bersih(); } catch (e) { } this.kini.ctx.bersih = null; }
      var self = this, seq = ++this.seq, isi = $('#isi'), baru = document.createElement('div'), sama = this.kini && this.kini.id === r.id && this.kini.key === location.hash;
      baru.className = 'isi-hal';
      var ctx = { el: baru, q: r.q, param: r.param, id: r.id, seq: seq, basi: function () { return seq !== self.seq; }, nanti: [], aksi: {},
        on: function (ev, sel, fn) { baru.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && baru.contains(t)) fn(e, t); }); } };
      baru.addEventListener('click', function (e) { var t = e.target.closest('[data-aksi]'); if (t && baru.contains(t) && ctx.aksi[t.getAttribute('data-aksi')]) { e.preventDefault(); ctx.aksi[t.getAttribute('data-aksi')](t, e); } });
      if (!opsi.diam) { document.title = (def.judul || 'Portal') + ' · Portal UKOM'; App.tandaiMenu(r.id); }
      var gulir = opsi.diam || sama ? W.scrollY : 0;
      var lama = isi.firstElementChild, rangkaT = null;
      if (opsi.diam && lama) lama.classList.add('meredup');
      else rangkaT = setTimeout(function () { if (seq === self.seq) { isi.innerHTML = '<div class="isi-hal">' + rangka(def.kerangka) + '</div>'; } }, 90);
      Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        clearTimeout(rangkaT);
        if (ctx.basi()) return;
        if (opsi.diam) baru.style.animation = 'none';
        isi.innerHTML = ''; isi.appendChild(baru);
        self.kini = { id: r.id, key: location.hash, ctx: ctx };
        W.scrollTo(0, gulir);
        ctx.nanti.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
      }, function (er) {
        clearTimeout(rangkaT);
        if (ctx.basi()) return;
        if (['AUTH_REQUIRED', 'SESI_DITENDANG', 'AKUN_DIBLOKIR'].indexOf(er && er.code) > -1) return;
        isi.innerHTML = '<div class="isi-hal"><div class="kartu kosong"><div class="bulat">' + ikon('triangle-alert', 'b') + '</div><b>Gagal memuat halaman</b><p>' + esc(er && er.message) + '</p><button class="btn primer" id="ulangHal">' + ikon('refresh-cw') + 'Coba lagi</button></div></div>';
        $('#ulangHal').onclick = function () { self.tampilkan(); };
      });
    },
    segarkanDiam: debounce(function () { if (Router.kini && !Router.kini.ctx.tanpaSegar) Router.tampilkan({ diam: true }); }, 120),
    muatUlang: function () { this.tampilkan({ diam: true }); }
  };
  function rangka(jenis) {
    var b = function (h, w) { return '<div class="rangka" style="height:' + h + 'px;' + (w ? 'width:' + w : '') + '"></div>'; };
    if (jenis === 'tabel') return '<div class="tumpuk">' + b(34, '40%') + '<div class="baris">' + b(44, '260px') + b(44, '160px') + '</div><div class="kartu tumpuk">' + [1, 2, 3, 4, 5, 6].map(function () { return b(40); }).join('') + '</div></div>';
    if (jenis === 'video') return '<div class="tumpuk">' + b(30, '50%') + '<div class="grid-video">' + [1, 2, 3, 4, 5, 6].map(function () { return '<div class="kartu-video">' + b(150) + b(16, '70%') + b(12, '40%') + '</div>'; }).join('') + '</div></div>';
    return '<div class="tumpuk">' + b(34, '45%') + '<div class="grid-ringkas">' + b(130) + b(130) + b(130) + '</div>' + b(220) + b(160) + '</div>';
  }

  /* ---------- komponen UI ---------- */
  function toast(pesan, jenis) {
    var w = $('#toasts'); if (!w) return;
    var t = document.createElement('div'); t.className = 'toast ' + (jenis || ''); t.setAttribute('role', 'status');
    t.innerHTML = ikon(jenis === 'galat' ? 'circle-x' : jenis === 'sukses' ? 'circle-check' : jenis === 'peringatan' ? 'triangle-alert' : 'info') + '<span>' + esc(pesan) + '</span>';
    w.appendChild(t); setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 300); }, jenis === 'galat' ? 5000 : 3200);
  }
  function tutupLapis() { $$('.tirai, .laci, .modal').forEach(function (e) { e.remove(); }); document.removeEventListener('keydown', escTutup); document.body.style.overflow = ''; }
  function escTutup(e) { if (e.key === 'Escape') tutupLapis(); }
  function lapis(html, kelas) {
    tutupLapis();
    var t = document.createElement('div'); t.className = 'tirai'; t.onclick = tutupLapis;
    var m = document.createElement('div'); m.className = kelas; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.innerHTML = html;
    document.body.appendChild(t); document.body.appendChild(m); document.addEventListener('keydown', escTutup); document.body.style.overflow = 'hidden';
    $$('[data-tutup]', m).forEach(function (b) { b.onclick = tutupLapis; });
    var f = $('input, textarea, select', m); if (f && kelas.indexOf('modal') > -1) setTimeout(function () { f.focus(); }, 60);
    return m;
  }
  function modal(judul, isi, aksi, lebar) {
    return lapis('<div class="baris antara"><h2>' + esc(judul) + '</h2><button class="btn-ikon" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div>' + isi + (aksi ? '<div class="aksi">' + aksi + '</div>' : ''), 'modal' + (lebar ? ' lebar' : ''));
  }
  function laci(kepala, badan, kaki) {
    return lapis('<div class="kepala"><div>' + kepala + '</div><button class="btn-ikon" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div><div class="badan">' + badan + '</div>' + (kaki ? '<div class="kaki">' + kaki + '</div>' : ''), 'laci');
  }
  function konfirmasi(judul, pesan, label, bahaya, isian) {
    return new Promise(function (ok) {
      var m = modal(judul, '<p>' + pesan + '</p>' + (isian ? '<div class="medan"><label for="kfIsi">' + esc(isian) + '</label><textarea id="kfIsi" rows="3"></textarea></div>' : ''),
        '<button class="btn" data-tutup>Batal</button><button class="btn ' + (bahaya ? 'merah isi' : 'primer') + '" id="kfYa">' + esc(label || 'Ya, lanjutkan') + '</button>');
      $('#kfYa', m).onclick = function () { var v = isian ? $('#kfIsi', m).value.trim() : true; if (isian && !v) { $('#kfIsi', m).focus(); toast('Tuliskan alasannya dulu.', 'peringatan'); return; } tutupLapis(); ok(v); };
      $$('[data-tutup]', m).forEach(function (b) { b.addEventListener('click', function () { ok(false); }); });
    });
  }
  /* Tombol sibuk + galat ke medan form */
  function sibuk(btn, jalan) {
    if (btn) btn.classList.add('memuat');
    return Promise.resolve().then(jalan).then(function (r) { if (btn) btn.classList.remove('memuat'); return r; }, function (e) { if (btn) btn.classList.remove('memuat'); throw e; });
  }
  function tampilGalat(form, er) {
    $$('.medan.salah', form).forEach(function (m) { m.classList.remove('salah'); var g = $('.galat', m); if (g) g.remove(); });
    if (er && er.fields) Object.keys(er.fields).forEach(function (k) {
      var inp = form && form.querySelector('[name="' + k + '"]'), m = inp && inp.closest('.medan');
      if (m) { m.classList.add('salah'); m.insertAdjacentHTML('beforeend', '<div class="galat">' + ikon('circle-x', 'k') + esc(er.fields[k]) + '</div>'); }
    });
    toast((er && er.message) || 'Terjadi kesalahan.', 'galat');
  }
  function dataForm(form) { var o = {}; $$('[name]', form).forEach(function (e) { if (e.type === 'checkbox') o[e.name] = e.checked; else if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; } else o[e.name] = e.value.trim(); }); return o; }
  function salin(teks, label) {
    var ok = function () { toast((label || 'Teks') + ' tersalin', 'sukses'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(teks).then(ok, function () { cadangan(); }); else cadangan();
    function cadangan() { var ta = document.createElement('textarea'); ta.value = teks; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { toast('Salin manual: ' + teks); } ta.remove(); }
  }
  function lencanaStatus(s) {
    var m = { aktif: ['hijau', 'Akses Aktif'], disetujui: ['hijau', 'Disetujui'], selesai: ['hijau', 'Selesai'], menunggu: ['kuning', 'Menunggu'], dicek_koordinator: ['kuning', 'Dicek Koordinator'],
      ditolak: ['merah', 'Ditolak'], diblokir: ['merah', 'Diblokir'], dicabut: ['merah', 'Dicabut'], kedaluwarsa: ['', 'Kedaluwarsa'], belum: ['', 'Belum Bayar'],
      Tinggi: ['merah', 'Tinggi'], Sedang: ['sedang', 'Sedang'], Rendah: ['rendah', 'Rendah'], baru: ['sedang', 'Baru'], ditinjau: ['', 'Ditinjau'], diabaikan: ['', 'Diabaikan'], diusulkan: ['kuning', 'Diusulkan Blokir'], ditindak: ['merah', 'Ditindak'],
      Berjalan: ['kuning', 'Berjalan'], Selesai: ['hijau', 'Selesai'], Dihentikan: ['merah', 'Dihentikan'], Terdaftar: ['hijau', 'WA Terdaftar'], 'Tidak Terdaftar': ['merah', 'WA Tidak Terdaftar'], nonaktif: ['', 'Nonaktif'] }[s] || ['', s || '-'];
    return '<span class="lencana ' + m[0] + '">' + esc(m[1]) + '</span>';
  }
  function paginasi(pg, onHal) {
    if (!pg || pg.jmlHal <= 1) return pg && pg.total ? '<div class="paginasi"><span>Menampilkan ' + F.angka(pg.rows.length) + ' dari ' + F.angka(pg.total) + '</span></div>' : '';
    var h = [], a = Math.max(1, pg.hal - 2), b = Math.min(pg.jmlHal, a + 4);
    for (var i = a; i <= b; i++) h.push('<button data-hal="' + i + '" class="' + (i === pg.hal ? 'aktif' : '') + '">' + i + '</button>');
    return '<div class="paginasi"><span>Menampilkan ' + F.angka((pg.hal - 1) * pg.per + 1) + '–' + F.angka((pg.hal - 1) * pg.per + pg.rows.length) + ' dari ' + F.angka(pg.total) + '</span><div class="hal">' +
      '<button data-hal="' + (pg.hal - 1) + '" ' + (pg.hal <= 1 ? 'disabled' : '') + ' aria-label="Sebelumnya">‹</button>' + h.join('') + '<button data-hal="' + (pg.hal + 1) + '" ' + (pg.hal >= pg.jmlHal ? 'disabled' : '') + ' aria-label="Berikutnya">›</button></div></div>';
  }
  function kosong(judul, pesan, ik, cta) { return '<div class="kosong"><div class="bulat">' + ikon(ik || 'info', 'b') + '</div><b>' + esc(judul) + '</b>' + (pesan ? '<p>' + esc(pesan) + '</p>' : '') + (cta || '') + '</div>'; }

  /* ---------- grafik SVG buatan sendiri ---------- */
  var Grafik = {
    barH: function (data, kelas, satuan) {
      if (!data || !data.length) return '<p class="pudar">Belum ada data.</p>';
      var maks = Math.max.apply(null, data.map(function (d) { return d.n; }).concat([1]));
      return '<div class="bar-h">' + data.map(function (d) { return '<div class="r"><span title="' + esc(d.label) + '">' + esc(d.label) + '</span><div class="bilah ' + (kelas || '') + '"><i style="width:' + Math.round(d.n / maks * 100) + '%"></i></div><b>' + F.angka(d.n) + (satuan || '') + '</b></div>'; }).join('') + '</div>';
    },
    donat: function (bag) {
      var total = bag.reduce(function (t, b) { return t + b.n; }, 0) || 1, r = 15.9155, off = 25, svg = '';
      bag.forEach(function (b) { var p = b.n / total * 100; if (p > 0) svg += '<circle cx="21" cy="21" r="' + r + '" fill="none" stroke="' + b.w + '" stroke-width="6" stroke-dasharray="' + p + ' ' + (100 - p) + '" stroke-dashoffset="' + off + '"/>'; off -= p; });
      var utama = Math.round(bag[0].n / total * 100);
      return '<div class="donat"><svg viewBox="0 0 42 42" role="img" aria-label="Diagram donat"><circle cx="21" cy="21" r="' + r + '" fill="none" stroke="var(--redup)" stroke-width="6"/>' + svg +
        '<text x="21" y="22.5" text-anchor="middle" font-size="6" font-weight="700" fill="currentColor">' + utama + '%</text></svg><div class="legenda">' +
        bag.map(function (b) { return '<div><i style="background:' + b.w + '"></i>' + esc(b.label) + '<b>' + F.angka(b.n) + '</b></div>'; }).join('') + '</div></div>';
    },
    garis: function (data) {
      if (!data || !data.length) return '<p class="pudar">Belum ada data.</p>';
      var W0 = 320, H0 = 140, maks = Math.max.apply(null, data.map(function (d) { return d.n; }).concat([1])), n = data.length;
      var pts = data.map(function (d, i) { return [10 + i * (W0 - 20) / Math.max(1, n - 1), 12 + (H0 - 34) * (1 - d.n / maks)]; });
      var path = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
      return '<svg class="garis-svg" viewBox="0 0 ' + W0 + ' ' + H0 + '" preserveAspectRatio="none" role="img" aria-label="Grafik garis"><defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF5B2E" stop-opacity=".22"/><stop offset="1" stop-color="#FF5B2E" stop-opacity="0"/></linearGradient></defs>' +
        '<path d="' + path + ' L' + pts[n - 1][0].toFixed(1) + ' ' + (H0 - 22) + ' L' + pts[0][0].toFixed(1) + ' ' + (H0 - 22) + ' Z" fill="url(#gg)"/><path d="' + path + '" fill="none" stroke="#FF5B2E" stroke-width="2.2" vector-effect="non-scaling-stroke"/>' +
        pts.map(function (p, i) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="#FF5B2E"><title>' + esc(data[i].label) + ': ' + data[i].n + '</title></circle>'; }).join('') +
        data.map(function (d, i) { return i % Math.ceil(n / 8) === 0 || i === n - 1 ? '<text x="' + pts[i][0].toFixed(1) + '" y="' + (H0 - 6) + '" font-size="9" text-anchor="middle" fill="var(--pudar)">' + esc(d.label) + '</text>' : ''; }).join('') + '</svg>';
    }
  };

  /* ---------- ekspor Excel (.xlsx tanpa pustaka) & PDF (cetak) ---------- */
  var Ekspor = {
    _crc: null,
    crc32: function (u8) { var t = this._crc; if (!t) { t = this._crc = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } } var crc = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) crc = t[(crc ^ u8[i]) & 0xFF] ^ (crc >>> 8); return (crc ^ 0xFFFFFFFF) >>> 0; },
    zip: function (files) {
      var enc = new TextEncoder(), parts = [], pusat = [], off = 0;
      files.forEach(function (f) {
        var nama = enc.encode(f.n), data = enc.encode(f.d), crc = Ekspor.crc32(data), h = new DataView(new ArrayBuffer(30));
        h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(8, 0, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nama.length, true);
        parts.push(new Uint8Array(h.buffer), nama, data);
        var c = new DataView(new ArrayBuffer(46));
        c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nama.length, true); c.setUint32(42, off, true);
        pusat.push(new Uint8Array(c.buffer), nama);
        off += 30 + nama.length + data.length;
      });
      var ukPusat = pusat.reduce(function (t, p) { return t + p.length; }, 0), e = new DataView(new ArrayBuffer(22));
      e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, ukPusat, true); e.setUint32(16, off, true);
      return new Blob(parts.concat(pusat, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    },
    xlsx: function (namaFile, judulSheet, kolom, baris) {
      var x = function (s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); };
      var ref = function (c, r) { var s = ''; c++; while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s + r; };
      var sel = function (v, c, r, gaya) { return typeof v === 'number' && isFinite(v) ? '<c r="' + ref(c, r) + '"' + (gaya ? ' s="1"' : '') + '><v>' + v + '</v></c>' : '<c r="' + ref(c, r) + '" t="inlineStr"' + (gaya ? ' s="1"' : '') + '><is><t xml:space="preserve">' + x(v) + '</t></is></c>'; };
      var rows = '<row r="1">' + kolom.map(function (k, i) { return sel(k.label, i, 1, true); }).join('') + '</row>' +
        baris.map(function (b, j) { return '<row r="' + (j + 2) + '">' + kolom.map(function (k, i) { return sel(typeof k.v === 'function' ? k.v(b) : b[k.k], i, j + 2); }).join('') + '</row>'; }).join('');
      var cols = '<cols>' + kolom.map(function (k, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (k.w || 18) + '" customWidth="1"/>'; }).join('') + '</cols>';
      var blob = this.zip([
        { n: '[Content_Types].xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
        { n: '_rels/.rels', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
        { n: 'xl/workbook.xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + x(judulSheet).slice(0, 31) + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
        { n: 'xl/_rels/workbook.xml.rels', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
        { n: 'xl/styles.xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFCEBAA"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>' },
        { n: 'xl/worksheets/sheet1.xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' + cols + '<sheetData>' + rows + '</sheetData></worksheet>' }
      ]);
      this.unduh(blob, namaFile + '.xlsx');
    },
    unduh: function (blob, nama) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); },
    pdf: function (judul, kolom, baris, keterangan) {
      var c = document.createElement('div'); c.className = 'cetak-saja';
      c.innerHTML = '<div style="font-family:Arial,sans-serif;padding:8px 4px"><h2 style="margin:0 0 4px">' + esc(judul) + '</h2><p style="margin:0 0 12px;color:#555;font-size:12px">' + esc(keterangan || '') + ' · Dicetak ' + F.waktu(new Date().toISOString().replace('T', ' ')) + '</p>' +
        '<table style="width:100%;border-collapse:collapse;font-size:11px"><thead><tr>' + kolom.map(function (k) { return '<th style="text-align:left;border-bottom:2px solid #1A1A1A;padding:5px 6px;background:#FCEBAA">' + esc(k.label) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        baris.map(function (b) { return '<tr>' + kolom.map(function (k) { return '<td style="border-bottom:1px solid #ddd;padding:5px 6px">' + esc(typeof k.v === 'function' ? k.v(b) : b[k.k]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      document.body.appendChild(c);
      var t = document.title; document.title = judul;
      setTimeout(function () { W.print(); document.title = t; setTimeout(function () { c.remove(); }, 500); }, 60);
    }
  };

  /* ---------- gambar bukti: kompres di browser ---------- */
  function kompresGambar(file, maks, mutu) {
    return new Promise(function (ok, gagal) {
      if (file.type === 'application/pdf') { if (file.size > 2 * 1024 * 1024) return gagal(new Error('PDF maksimal 2 MB.')); var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = gagal; return r.readAsDataURL(file); }
      if (!/^image\//.test(file.type)) return gagal(new Error('Pilih foto (JPG/PNG) atau PDF.'));
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, (maks || 1600) / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        var d = cv.toDataURL('image/jpeg', mutu || .8);
        if (d.length > 2.7 * 1024 * 1024) d = cv.toDataURL('image/jpeg', .6);
        ok(d);
      };
      img.onerror = function () { gagal(new Error('Gambar tidak dapat dibaca.')); };
      img.src = url;
    });
  }
  /* Sidik perangkat ringan (di-hash), untuk deteksi banyak perangkat — bukan pelacakan. */
  function perangkat() {
    var ua = navigator.userAgent, os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Lainnya';
    var br = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    var mentah = [ua, screen.width + 'x' + screen.height, screen.colorDepth, (Intl.DateTimeFormat().resolvedOptions().timeZone || ''), navigator.language, navigator.hardwareConcurrency || ''].join('|');
    var dasar = { label: br + ' · ' + os, ua: ua.slice(0, 300) };
    if (W.crypto && crypto.subtle && W.TextEncoder) return crypto.subtle.digest('SHA-256', new TextEncoder().encode(mentah)).then(function (b) { dasar.sidik = Array.from(new Uint8Array(b)).slice(0, 10).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); return dasar; }, function () { dasar.sidik = String(hashData(mentah)); return dasar; });
    dasar.sidik = String(hashData(mentah)); return Promise.resolve(dasar);
  }

  W.U = { $: $, $$: $$, esc: esc, ikon: ikon, debounce: debounce, jeda: jeda, hashData: hashData, F: F, toast: toast, modal: modal, laci: laci, tutupLapis: tutupLapis, konfirmasi: konfirmasi,
    sibuk: sibuk, tampilGalat: tampilGalat, dataForm: dataForm, salin: salin, lencanaStatus: lencanaStatus, paginasi: paginasi, kosong: kosong, Grafik: Grafik, Ekspor: Ekspor,
    kompresGambar: kompresGambar, perangkat: perangkat, urlValid: urlValid, ApiError: ApiError };
  W.API = API; W.Data = Data; W.Q = Q; W.T = T; W.Sesi = Sesi; W.Router = Router; W.Halaman = Halaman; W.Muat = Muat;
})(window);
