/* Service worker — hanya menyimpan berkas statis (kerangka aplikasi). Permintaan ke GAS TIDAK PERNAH di-cache. */
var VERSI = 'cbt-mi-v1.2.0';
var ASET = ['./', 'index.html', 'offline.html', 'manifest.json', 'css/style.css', 'js/config.js', 'js/ikon.js', 'js/core.js', 'js/csv.js', 'js/exam.js', 'js/admin1.js', 'js/admin2.js', 'js/app.js', 'assets/logo.svg', 'assets/icon-192.png', 'assets/icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI && x !== VERSI + '-font'; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method === 'GET' && (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com')) {   // font desain: simpan agar tetap tampil saat offline
    e.respondWith(caches.open(VERSI + '-font').then(function (c) { return c.match(r).then(function (hit) { var net = fetch(r).then(function (res) { if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; }).catch(function () { return hit; }); return hit || net; }); })); return;
  }
  if (r.method !== 'GET' || u.origin !== location.origin) return;            // GAS, gambar Drive, QR: langsung ke jaringan
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(function (res) { var c = res.clone(); caches.open(VERSI).then(function (x) { x.put('index.html', c); }); return res; }).catch(function () { return caches.match('index.html').then(function (m) { return m || caches.match('offline.html'); }); })); return; }
  e.respondWith(caches.match(r).then(function (hit) { var net = fetch(r).then(function (res) { if (res && res.ok) { var c = res.clone(); caches.open(VERSI).then(function (x) { x.put(r, c); }); } return res; }).catch(function () { return hit; }); return hit || net; }));   // stale-while-revalidate
});
