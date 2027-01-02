// Le lecteur des films de tutoriel : la scène 3D, la phrase du geste en cours, la barre de lecture et la liste des étapes.
// film.html?t=<guide>&e=<étape> ; chaque étape du tutoriel peut lancer sa scène. Le film est un aperçu des
// étapes : il va deux fois plus vite qu'une vraie main, ralentit sur le geste technique, et ce qui se répète défile
// (film.js, « allure ») : l'image le dit alors (« Accéléré »).
"use strict";
(function () {
  var app = document.getElementById("app"), q = new URLSearchParams(location.search), id = (q.get("t") || "").replace(/[^a-z0-9-]/g, ""), perso = q.get("perso");
  function E(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function calme() { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function duree(s) { s = Math.round(s); return s < 60 ? s + " s" : Math.floor(s / 60) + " min" + (s % 60 ? " " + (s % 60 < 10 ? "0" : "") + s % 60 : ""); }
  function entete(titre) { return '<header><div class="entete"><button type="button" class="leger retour" id="fRetour" aria-label="Retour"><i class="pic-retour"></i></button><h1>' + E(titre) + "</h1></div></header>"; }
  function absent(m) { app.innerHTML = entete("Le tutoriel en 3D") + '<p class="vide">' + E(m) + "</p>"; retour(); }
  function retour() { document.getElementById("fRetour").addEventListener("click", function () { var pont = window.AplombAtelier && AplombAtelier.retour ? AplombAtelier : null; if (pont) pont.retour(); else history.back(); }); }
  // Le scénario : celui du tutoriel (film/s/<guide>.js), ou celui d'un tutoriel sur mesure, gardé avec lui.
  function charger() {
    if (perso) return new Promise(function (ok) {
      var s = null; try { s = JSON.parse((window.AplombFilms && AplombFilms.lire(perso)) || localStorage.getItem("aplomb-film-" + perso) || "null"); } catch (e) { s = null; }
      if (s) s.id = "perso-" + perso; ok(s);
    });
    return new Promise(function (ok) {
      if (!id) { ok(null); return; }
      var s = document.createElement("script"); s.src = "film/s/" + id + ".js"; s.onload = function () { ok(Film.scenario(id)); }; s.onerror = function () { ok(null); }; document.head.appendChild(s);
    });
  }
  charger().then(function (sc) {
    if (!sc) { absent("Le film de ce tutoriel n'est pas encore prêt."); return; }
    var fautes = Film.verifier(sc); if (fautes.length) { if (window.console) console.error("Film :", fautes.join(" ; ")); if (perso) { absent("Ce film n'a pas pu être préparé."); return; } }
    var film = Film.construire(sc), t = 0, joue = false, vitesse = 1, manuel = false, image = 0, dernier = 0, scene = null, vue = -1;
    app.innerHTML = entete(sc.titre || "Le tutoriel en 3D") +
      '<div class="film-scene"><canvas id="toile" aria-label="Le geste en trois dimensions"></canvas><div class="attente" id="attente">Préparation de la scène…</div><button type="button" class="recentrer" id="fCentre" hidden>Recentrer</button><div class="film-vite" id="fAccel" hidden><i class="pic-suivant"></i><i class="pic-suivant"></i><span>Accéléré</span></div></div>' +
      '<div class="film-dit" id="fDit" aria-live="polite"></div>' +
      '<div class="lecteur film-barre"><button type="button" id="fAvant" aria-label="Étape précédente"><i class="pic-retour"></i></button><button type="button" id="fJoue" class="plein" aria-label="Lire"><i class="ic-lecture"></i></button><button type="button" id="fApres" aria-label="Étape suivante"><i class="pic-suivant"></i></button>' +
      '<div class="piste"><input type="range" id="fTemps" min="0" max="1000" value="0" aria-label="Avancer dans le film"><div id="fMarques"></div></div><button type="button" id="fVite" aria-label="Vitesse normale">1×</button></div>' +
      '<div class="film-etapes" role="list">' + film.scenes.map(function (s, i) { return '<div role="listitem"><button type="button" class="leger" data-etape="' + i + '"><span>' + (i + 1) + "</span><em>" + E(s.titre) + "</em><small>" + duree(s.t1 - s.t0) + "</small></button></div>"; }).join("") + "</div>" +
      '<p class="film-pied">Film de ' + duree(film.duree) + ". Tourne l'image au doigt pour voir le geste sous un autre angle.</p>";
    retour();
    function $(n) { return document.getElementById(n); }
    $("fMarques").innerHTML = film.scenes.slice(1).map(function (s) { return '<i style="left:' + s.t0 / film.duree * 100 + '%"></i>'; }).join("");
    var boutons = [].slice.call(app.querySelectorAll("[data-etape]")), dit = "", accel = false;
    function instant(x) {
      t = Math.max(0, Math.min(film.duree, x)); var e = Film.etat(film, t);
      if (scene) scene.montrer(e, manuel);
      $("fTemps").value = Math.round(t / film.duree * 1000);
      var s = film.scenes[e.scene], h = "<small>Étape " + (e.scene + 1) + " sur " + film.scenes.length + "</small><b>" + E(s.titre) + "</b><p>" + E(e.texte) + "</p>";
      if (h !== dit) { dit = h; $("fDit").innerHTML = h; }
      if ((e.vite > film.base * 1.3) !== accel) { accel = e.vite > film.base * 1.3; $("fAccel").hidden = !accel; }
      if (e.scene !== vue) { vue = e.scene; boutons.forEach(function (b, i) { b.setAttribute("aria-current", i === vue); }); }
    }
    function icone() { var b = $("fJoue"); b.querySelector("i").className = joue ? "ic-pause" : "ic-lecture"; b.setAttribute("aria-label", joue ? "Mettre en pause" : "Lire"); }
    function arreter() { joue = false; cancelAnimationFrame(image); icone(); }
    function lire() {
      if (joue) return; if (t >= film.duree - 0.05) t = 0; joue = true; icone(); dernier = performance.now();
      (function pas(x) { if (!joue) return; x = x || performance.now(); instant(t + Math.min(0.1, Math.max(0, x - dernier) / 1000) * vitesse); dernier = x; if (t >= film.duree) { arreter(); return; } image = requestAnimationFrame(pas); })();
    }
    function sauter(k) { manuel = false; $("fCentre").hidden = true; instant(film.scenes[k].t0 + 0.01); }
    $("fJoue").addEventListener("click", function () { if (joue) arreter(); else lire(); });
    $("fAvant").addEventListener("click", function () { var k = Film.etat(film, t).scene; sauter(t - film.scenes[k].t0 > 1.2 || !k ? k : k - 1); });
    $("fApres").addEventListener("click", function () { var k = Film.etat(film, t).scene; if (k + 1 < film.scenes.length) sauter(k + 1); else { arreter(); instant(film.duree); } });
    $("fVite").addEventListener("click", function () { vitesse = vitesse === 1 ? 2 : vitesse === 2 ? 0.5 : 1; this.textContent = vitesse === 0.5 ? "½×" : vitesse + "×"; this.setAttribute("aria-label", vitesse === 1 ? "Vitesse normale" : vitesse === 2 ? "Deux fois plus vite" : "Deux fois plus lent"); });
    $("fTemps").addEventListener("input", function () { arreter(); instant(this.value / 1000 * film.duree); });
    boutons.forEach(function (b) { b.addEventListener("click", function () { sauter(+b.dataset.etape); lire(); $("toile").scrollIntoView({ block: "start", behavior: calme() ? "auto" : "smooth" }); }); });
    // Dès qu'on tourne l'image au doigt, le film garde cet angle ; « Recentrer » rend la vue du film.
    $("toile").addEventListener("pointerdown", function () { if (!manuel) { manuel = true; $("fCentre").hidden = false; } });
    $("fCentre").addEventListener("click", function () { manuel = false; this.hidden = true; instant(t); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) arreter(); });
    instant(0);
    scene = window.FilmScene && FilmScene.creer($("toile"), film);
    if (!scene) { $("attente").textContent = "Ce téléphone n'affiche pas la 3D. Les étapes du tutoriel restent lisibles dans l'appli."; return; }
    scene.pret.then(function () {
      $("attente").hidden = true; window.FILM = { film: film, scene: scene, instant: instant, lire: lire, arreter: arreter };
      // L'étape demandée : par son titre (l'appli ne connaît que lui quand le tutoriel a des cas), sinon par son numéro.
      var voulu = q.get("etape"), parTitre = voulu ? film.scenes.findIndex(function (s) { return s.titre === voulu; }) : -1;
      var e = parTitre >= 0 ? parTitre + 1 : Math.max(1, Math.min(film.scenes.length, parseInt(q.get("e") || "1", 10) || 1)); sauter(e - 1);
      if (!calme()) lire();
    });
  });
})();
