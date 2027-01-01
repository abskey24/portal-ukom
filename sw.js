/* sw.js — Service worker: aset statis cache-dulu + segarkan di latar; halaman jaringan-dulu; API Apps Script & video TIDAK pernah di-cache.
   Naikkan VERSI setiap rilis agar pengguna mendapat tampilan terbaru. */
var VERSI = 'ukom-1.0.0';
var ASET = ['./', './index.html', './css/style.css?v=1.0.0', './js/config.js?v=1.0.0', './js/ikon.js?v=1.0.0', './js/inti.js?v=1.0.0', './js/siswa.js?v=1.0.0', './js/admin.js?v=1.0.0', './js/app.js?v=1.0.0',
  './manifest.json', './img/ikon-192.png', './img/ikon-512.png', './img/login.webp',
  './fonts/plus-jakarta-sans-latin-400-normal.woff2', './fonts/plus-jakarta-sans-latin-500-normal.woff2', './fonts/plus-jakarta-sans-latin-600-normal.woff2', './fonts/plus-jakarta-sans-latin-700-normal.woff2', './fonts/plus-jakarta-sans-latin-800-normal.woff2', './fonts/fira-code-latin-500-normal.woff2'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;            // Apps Script, Google, Bunny: langsung ke jaringan
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put('./index.html', c); }); return r; }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    var jaringan = fetch(req).then(function (r) { if (r.ok) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put(req, c); }); } return r; }).catch(function () { return hit; });
    return hit || jaringan;
  }));
});
