// Max - Limon: o'rnatilgan veb-ilova uchun service worker.
// Qoida: internet bo'lsa HAR DOIM eng yangi kod olinadi (tarmoq birinchi),
// internet bo'lmasa oxirgi saqlangan nusxa ochiladi. Eski kod "yopishib" qolmaydi.
// Ma'lumotlar (localStorage) bu faylga bog'liq emas, ularga tegmaydi.
var VER = "01f049a-20261214183639";
var CACHE = "max-limon-" + VER;
var CORE = ["./", "./index.html", "./jsQR.js", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(CORE.map(function (u) {
      return fetch(u, { cache: "reload" }).then(function (r) { if (r.ok) return c.put(u, r); }).catch(function () {});
    }));
  }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("max-limon-") === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function fresh(req) {
  // brauzer keshini chetlab, serverdan tekshirib oladi
  return fetch(req, { cache: "no-cache" }).then(function (r) {
    if (r && r.ok && (r.type === "basic" || r.type === "cors")) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { c.put(req.mode === "navigate" ? "./index.html" : req, copy); });
    }
    return r;
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;               // Bulutga yuborish (POST) tegilmaydi
  var url = new URL(req.url);
  if (url.hostname.indexOf("script.google") >= 0 || url.hostname.indexOf("googleusercontent") >= 0) return; // sinxronlash har doim to'g'ridan-to'g'ri
  var same = url.origin === self.location.origin;
  var lib = /fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com/.test(url.hostname);
  if (!same && !lib) return;
  if (req.mode === "navigate" || same) {
    e.respondWith(fresh(req).catch(function () {
      return caches.match(req.mode === "navigate" ? "./index.html" : req, { ignoreSearch: true })
        .then(function (m) { return m || caches.match("./"); });
    }));
    return;
  }
  // shrift va Excel kutubxonasi: keshdan tez, orqada yangilanadi
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req).then(function (m) {
      var net = fetch(req).then(function (r) { if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone()); return r; });
      return m || net;
    });
  }));
});
