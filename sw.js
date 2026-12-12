/* ऑफ़लाइन खुलने के लिए: पेज पहले नेटवर्क से लिए जाते हैं (4 सेकंड तक), न मिलें तो फ़ोन में सेव कॉपी खुलती है */
var CACHE = 'rb-shell-v1';
var SHELL = ['./', 'index.html', 'Dash.html', 'config.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () { }); }));
  }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    new Promise(function (resolve) {
      var settled = false;
      function fromCache() {
        return caches.match(req, { ignoreSearch: true }).then(function (m) { return m || caches.match('index.html'); });
      }
      var timer = setTimeout(function () {
        fromCache().then(function (m) { if (m && !settled) { settled = true; resolve(m); } });
      }, 4000);
      fetch(req).then(function (res) {
        clearTimeout(timer);
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
        if (!settled) { settled = true; resolve(res); }
      }).catch(function () {
        clearTimeout(timer);
        fromCache().then(function (m) { if (!settled) { settled = true; resolve(m || Response.error()); } });
      });
    })
  );
});
