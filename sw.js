// Aplomb hors ligne : chaque page ou image vue une fois reste disponible sans réseau.
// « reload » : à l'installation, les fichiers viennent du serveur, jamais de la mémoire du navigateur (10 minutes chez GitHub).
// Le nom du cache change à chaque construction du site (web/construire.py) : l'ancien est effacé.
var CACHE = "aplomb-1.81-20270102164028";
var BASE = ["./", "index.html", "app.css", "app.js", "corrections.js", "compte.js", "config.js", "donnees.js", "manifest.webmanifest", "icone.svg", "guides/polices.css", "guides/logement.js", "guides/calepin.js", "guides/chez-toi-renovation.js", "guides/chez-toi.js", "guides/etape.js", "guides/prix-donnees.js", "guides/prix-formats.js", "guides/prix.js", "guides/materiel-etapes.json"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(BASE.map(function (u) { return new Request(u, { cache: "reload" }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (l) { return Promise.all(l.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); })
    .then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;   // le serveur des comptes passe toujours par le réseau
  if (/\.mp4$/.test(u.pathname)) return;   // une vidéo se lit par morceaux, en direct : elle n'entre pas dans la mémoire hors ligne
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: u.pathname.indexOf("/guides/") < 0 }).then(function (garde) {
      var reseau = fetch(e.request).then(function (r) { if (r.ok) c.put(e.request, r.clone()); return r; });
      // Déjà vu : tout de suite, et la version du réseau remplace la copie pour la prochaine fois.
      if (garde) { reseau.catch(function () { }); return garde; }
      return reseau;
    });
  }));
});
