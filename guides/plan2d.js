// Les plans 2D d'un projet de l'atelier (face, côtés, dessus, dessous) et le pavé numérique.
// On touche un côté, un angle ou une étagère : il passe en jaune, une seule ligne donne sa mesure. Sa valeur ouvre le pavé ;
// à la validation, la page montre ce que la nouvelle mesure change ailleurs, et demande jusqu'où la porter.
// Le calcul (contourDe, regler, proposer) ne touche pas à la page : il est essayé par outils/tests-calculs/plan2d.test.js.
(function () {
  "use strict";
  var A = window.Atelier;
  function E(s) { return A.echapper(String(s)); }

  // ------------------------------------------------------------ la feuille du bas (pavé, conséquences)
  // Elle se pose en bas de l'écran sans cacher le plan ; le bouton Retour du téléphone la ferme (window.fermerDialogue).
  var ouverte = null;
  function feuille(classe, titre, html, annule) {
    if (ouverte) ouverte.fermer(true);
    var f = document.createElement("div"); f.className = "feuille-bas " + classe; f.setAttribute("role", "dialog"); f.setAttribute("aria-label", titre);
    f.innerHTML = html; document.body.appendChild(f); document.body.classList.add("avec-feuille");
    function place() { document.documentElement.style.setProperty("--haut-feuille", f.offsetHeight + "px"); window.dispatchEvent(new Event("feuille")); }
    var moi = { el: f, place: place, fermer: function (sansDire) {
      if (ouverte !== moi) return; ouverte = null; window.fermerDialogue = null; window.removeEventListener("resize", place); document.removeEventListener("keydown", clavier, true);
      if (f.parentNode) f.parentNode.removeChild(f); document.body.classList.remove("avec-feuille"); document.documentElement.style.removeProperty("--haut-feuille"); window.dispatchEvent(new Event("feuille"));
      if (!sansDire && annule) annule();
    } };
    function clavier(ev) { if (ev.key === "Escape") { ev.preventDefault(); moi.fermer(); } else if (moi.touche && moi.touche(ev)) ev.preventDefault(); }
    document.addEventListener("keydown", clavier, true); window.addEventListener("resize", place);
    ouverte = moi; window.fermerDialogue = function () { moi.fermer(); return true; }; place();
    return moi;
  }

  // ------------------------------------------------------------ le pavé numérique
  // o : { titre, avant (ligne sous le titre), valeur, unite: "cm" | "°" | "", min, max, entier, essai(v), action(v) → message si refusé, annule }.
  // Une longueur arrive et repart en millimètres ; elle s'écrit en centimètres, en millimètres ou en mètres, au choix.
  var UNITES = { cm: 10, mm: 1, m: 1000 }, uniteChoisie = "cm";
  function ouvrirPave(o) {
    var longueur = o.unite === "cm", u = longueur ? uniteChoisie : o.unite || "", texte = "", neuf = true;
    function dit(v, un) { return v == null ? "" : longueur ? A.fmt(v / UNITES[un || u], (un || u) === "m" ? 3 : (un || u) === "mm" ? 0 : 1) : A.fmt(v, o.entier ? 0 : 1); }
    texte = dit(o.valeur).replace(/\s/g, "");
    var h = '<div class="tete-pave"><div><b>' + E(o.titre) + "</b><small>" + E(o.avant || (o.valeur != null && o.unite ? "Valeur actuelle : " + dit(o.valeur) + " " + (longueur ? u : o.unite) : "")) + '</small></div><button type="button" class="leger" data-p="annuler" aria-label="Annuler"><i class=pic-fermer></i></button></div>' +
      '<div class="ecran-pave"><output aria-live="polite"></output>' + (longueur ? '<button type="button" class="leger" data-p="unite" aria-label="Changer d\'unité"></button>' : "<span>" + E(o.unite || "") + "</span>") + "</div>" +
      '<p class="erreur-pave" role="alert"></p><div class="touches">' +
      ["7", "8", "9", "4", "5", "6", "1", "2", "3"].map(function (t) { return '<button type="button" data-t="' + t + '">' + t + "</button>"; }).join("") +
      '<button type="button" data-t="," aria-label="Virgule"' + (o.entier ? " disabled" : "") + '>,</button><button type="button" data-t="0">0</button><button type="button" data-p="effacer" aria-label="Effacer un chiffre"><i class=pic-fleche-gauche></i></button></div>' +
      '<div class="bas-pave"><button type="button" class="leger" data-p="vider">Effacer</button><button type="button" class="plein" data-p="valider">Valider</button></div>';
    var f = feuille("pave", o.titre, h, o.annule), el = f.el, out = el.querySelector("output"), err = el.querySelector(".erreur-pave"), bu = el.querySelector('[data-p="unite"]');
    function valeur() { if (!/\d/.test(texte)) return null; var v = parseFloat(texte.replace(",", ".")); return isFinite(v) ? longueur ? Math.round(v * UNITES[u] * 10) / 10 : v : null; }
    function borne(v) {
      if (o.min != null && v < o.min) return "Le minimum est " + dit(o.min) + " " + (longueur ? u : o.unite || "") + ".";
      if (o.max != null && v > o.max) return "Le maximum est " + dit(o.max) + " " + (longueur ? u : o.unite || "") + ".";
      return "";
    }
    function montrer(essai) {
      out.textContent = texte || "0"; out.className = neuf ? "ancien" : ""; if (bu) bu.textContent = u; err.textContent = "";
      if (essai && o.essai) { var v = valeur(); if (v != null && !borne(v)) o.essai(v); }
    }
    function taper(t) {
      if (neuf) { texte = ""; neuf = false; }
      if (t === ",") { if (o.entier || texte.indexOf(",") >= 0) return; texte = (texte || "0") + ","; }
      else { if (texte.replace(",", "").length >= 6 || /,\d\d$/.test(texte) && u !== "m") return; texte = texte === "0" ? t : texte + t; }
      montrer(true);
    }
    function effacer(tout) { texte = tout || neuf ? "" : texte.slice(0, -1); neuf = false; montrer(true); }
    function valider() {
      var v = valeur(); if (v == null) { err.textContent = "Tape une valeur."; f.place(); return; }
      if (o.entier) v = Math.round(v);
      var m = borne(v); if (m) { err.textContent = m; f.place(); return; }
      var garde = ouverte; m = o.action(v);
      if (typeof m === "string" && m) { err.textContent = m; f.place(); return; }   // refusé : le pavé reste, avec la raison
      if (ouverte === garde) f.fermer(true);
    }
    el.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("button"); if (!b) return;
      var t = b.getAttribute("data-t"), p = b.getAttribute("data-p");
      if (t) taper(t); else if (p === "effacer") effacer(); else if (p === "vider") effacer(true); else if (p === "valider") valider(); else if (p === "annuler") f.fermer();
      else if (p === "unite") { var v = valeur(), l = ["cm", "mm", "m"]; u = uniteChoisie = l[(l.indexOf(u) + 1) % 3]; if (v != null) texte = dit(v).replace(/\s/g, ""); montrer(); }
    });
    f.touche = function (ev) {   // un vrai clavier, sur le site ou une tablette
      if (/^\d$/.test(ev.key)) taper(ev.key); else if (ev.key === "," || ev.key === ".") taper(","); else if (ev.key === "Backspace") effacer(); else if (ev.key === "Enter") valider(); else return false;
      return true;
    };
    montrer();
    return f;
  }
  window.Pave = { ouvrir: ouvrirPave, feuille: feuille, fermer: function () { if (ouverte) ouverte.fermer(); }, ouvert: function () { return !!ouverte; } };

  // ------------------------------------------------------------ les vues d'un projet
  // Chaque vue est un contour en fractions de son cadre : x vers la droite (ou vers le mur), y vers le haut (ou vers le mur).
  // Le contour porte les cotes : quand il sort de son cadre, la largeur, la hauteur ou la profondeur du projet suivent, et les autres vues avec.
  var VUES = {
    face: { nom: "Face", long: "la face", dims: ["L", "H"], note: "Le meuble vu de face. L'arrière a la même forme." },
    droite: { nom: "Droite", long: "le côté droit", cle: "profil", opp: "profilG", oppose: "le côté gauche", dims: ["P", "H"], sorte: "cote", note: "Le côté droit : l'avant à gauche, le mur à droite." },
    gauche: { nom: "Gauche", long: "le côté gauche", cle: "profilG", opp: "profil", oppose: "le côté droit", dims: ["P", "H"], sorte: "cote", miroir: true, note: "Le côté gauche : le mur à gauche, l'avant à droite." },
    dessus: { nom: "Dessus", long: "le dessus", cle: "dessus", opp: "dessous", oppose: "le dessous", dims: ["L", "P"], sorte: "dessus", note: "Vu d'en haut : le mur en haut, l'avant en bas." },
    dessous: { nom: "Dessous", long: "le dessous", cle: "dessous", opp: "dessus", oppose: "le dessus", dims: ["L", "P"], sorte: "dessus", miroir: true, note: "Vu d'en dessous : le mur en haut, l'avant en bas. Sa gauche se retrouve à droite." }
  };
  function vuesDe(pr) { return pr.gen === "plateau" ? ["dessus"] : ["face", "droite", "gauche", "dessus", "dessous"]; }
  function carre() { return [[0, 0], [1, 0], [1, 1], [0, 1]]; }
  function estCarre(pts) { return pts.length === 4 && pts.every(function (q) { return (q[0] < 1e-4 || q[0] > 1 - 1e-4) && (q[1] < 1e-4 || q[1] > 1 - 1e-4); }); }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function contourDe(pr, vue) {
    var V = VUES[vue], p = pr.params, W = p[V.dims[0]], H = p[V.dims[1]], face = vue === "face";
    var propre = (face ? pr.gen === "dessin" && pr.dessin && pr.dessin.contour : pr[V.cle]) || null, autre = face ? null : pr[V.opp];
    if (propre && propre.length < 3) propre = null; if (!autre || autre.length < 3) autre = null;
    var pts = propre || autre || carre(), C = { vue: vue, V: V, W: W, H: H, face: face, modele: face && pr.gen !== "dessin", propre: propre, autre: autre, herite: !propre && !!autre, pts: pts };
    C.mm = pts.map(function (q) { return [q[0] * W, q[1] * H]; });
    C.cloisons = face && pr.gen === "dessin" ? (pr.dessin.segments || []).map(function (s, j) {
      var k = Math.abs(s.a[0] - s.b[0]) < 1e-3 ? 0 : Math.abs(s.a[1] - s.b[1]) < 1e-3 ? 1 : -1;
      return { j: j, k: k, a: [s.a[0] * W, s.a[1] * H], b: [s.b[0] * W, s.b[1] * H] };
    }) : [];
    return C;
  }

  // ------------------------------------------------------------ les noms
  function sens(C) { return A.aire2(C.mm) >= 0 ? 1 : -1; }
  function versLe(C, i) {   // de quel côté regarde le bord i : "bas", "haut", "g", "d" ou "" (en biais)
    var a = C.mm[i], b = C.mm[(i + 1) % C.mm.length], l = dist(a, b) || 1, s = sens(C), nx = s * (b[1] - a[1]) / l, ny = -s * (b[0] - a[0]) / l;
    return ny < -0.985 ? "bas" : ny > 0.985 ? "haut" : nx < -0.985 ? "g" : nx > 0.985 ? "d" : "";
  }
  var COTES = { face: { bas: "Côté du bas", haut: "Côté du haut", g: "Côté gauche", d: "Côté droit" }, cote: { bas: "Côté du bas", haut: "Côté du haut", g: "Côté de l'avant", d: "Côté du mur" }, dessus: { bas: "Côté de l'avant", haut: "Côté du mur", g: "Côté gauche", d: "Côté droit" } };
  function sorteDe(C) { return C.face ? "face" : C.V.sorte; }
  function rang(noms, i) { var l = noms.filter(function (x) { return x === noms[i]; }).length; return l < 2 ? "" : " (" + noms.slice(0, i + 1).filter(function (x) { return x === noms[i]; }).length + " sur " + l + ")"; }
  function nomsCotes(C) { return C.mm.map(function (q, i) { return COTES[sorteDe(C)][versLe(C, i)] || "Côté en biais"; }); }
  function nomsAngles(C) {
    var s = sorteDe(C);
    return C.mm.map(function (q, i) {
      if (A.angleCoin(C.mm, i) > 180.05) return "Angle rentrant";
      var x = q[0] / C.W, b = q[1] < C.H / 2, ou = x < 1 / 3 ? (s === "cote" ? "à l'avant" : "à gauche") : x > 2 / 3 ? (s === "cote" ? "côté mur" : "à droite") : "au milieu";
      return (s === "dessus" ? "Angle " + (b ? "de l'avant" : "du mur") : "Angle du " + (b ? "bas" : "haut")) + ", " + ou;
    });
  }
  function nomsCloisons(C) { var e = 0, s = 0, b = 0; return C.cloisons.map(function (c) { return c.k === 1 ? "Étagère " + (++e) : c.k === 0 ? "Séparation " + (++s) : "Panneau en biais " + (++b); }); }
  function nommer(C, x) { var l = x.t === "cote" ? nomsCotes(C) : x.t === "angle" ? nomsAngles(C) : nomsCloisons(C); return l[x.i] + (x.t === "cloison" ? "" : rang(l, x.i)); }
  // La mesure de ce qui est choisi : une longueur ou une place en mm, un angle en degrés.
  function mesure(C, x) {
    if (x.t === "cote") return A.longueurBord(C.mm, x.i);
    if (x.t === "angle") return A.angleCoin(C.mm, x.i);
    var c = C.cloisons[x.i]; return c.k < 0 ? dist(c.a, c.b) : c.a[c.k];
  }

  // ------------------------------------------------------------ régler une mesure
  // Un bout d'étagère ou de séparation posé sur le contour suit ce contour quand il change.
  function suivre(ancien, neuf, P, k) {
    if (ancien.length !== neuf.length) return P;
    var n = ancien.length, mieux = null;
    for (var i = 0; i < n; i++) {
      var a = ancien[i], b = ancien[(i + 1) % n], l2 = (b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]); if (l2 < 1) continue;
      var t = Math.max(0, Math.min(1, ((P[0] - a[0]) * (b[0] - a[0]) + (P[1] - a[1]) * (b[1] - a[1])) / l2)), d = dist(P, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      // Au coin de deux bords : celui que l'étagère vient buter, pas celui qu'elle longe.
      var long = k >= 0 && Math.abs(b[k] - a[k]) < 1e-6 ? 0.5 : 0;
      if (d < 14 && (!mieux || d + long < mieux.d)) mieux = { d: d + long, i: i, t: t };
    }
    if (!mieux) return P;
    var A1 = neuf[mieux.i], B1 = neuf[(mieux.i + 1) % n];
    if (k >= 0 && Math.abs(B1[k] - A1[k]) > 1) {   // étagère : même hauteur ; séparation : même place en largeur
      var u = (P[k] - A1[k]) / (B1[k] - A1[k]); if (u > -0.002 && u < 1.002) { var r = [0, 0]; r[k] = P[k]; r[1 - k] = A1[1 - k] + u * (B1[1 - k] - A1[1 - k]); return r; }
    }
    return [A1[0] + mieux.t * (B1[0] - A1[0]), A1[1] + mieux.t * (B1[1] - A1[1])];
  }
  function dedans(P, q) { var r = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > q[1]) !== (P[j][1] > q[1]) && q[0] < (P[j][0] - P[i][0]) * (q[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; }
  function champ(pr, k) { return (A.CHAMPS[pr.gen] || []).filter(function (f) { return f.k === k; })[0]; }
  // Écrit un contour (mm) dans une copie du projet. opp : le contour de la vue d'en face, s'il ne suit pas tout seul.
  // Rend { pr, perdus: [phrases] } ou { erreur }.
  function ecrire(pr, C, nv, opp) {
    if (!A.contourSimple(nv)) return { erreur: "Avec cette valeur, le contour se croise ou s'écrase. Essaie une valeur plus proche de l'actuelle." };
    if (nv.some(function (q, i) { var a = A.angleCoin(nv, i); return a < 12 || a > 348 || A.longueurBord(nv, i) < 5; }) && !C.mm.some(function (q, i) { return A.angleCoin(C.mm, i) < 12; })) return { erreur: "Avec cette valeur, un coin devient trop pointu ou un côté trop court pour être fabriqué." };
    var k = A.cadrer(nv.concat(opp || [])), d = k.dims.map(function (x) { return Math.round(x * 10) / 10; }), V = C.V, q = A.copie(pr), perdus = [];
    var hors = [0, 1].map(function (j) { var f = champ(pr, V.dims[j]); return f && (d[j] < f.min - 0.05 || d[j] > f.max + 0.05) ? A.limite(f, d[j]) : null; }).filter(Boolean);
    if (hors.length) return { erreur: "Le projet sortirait de ses limites : " + hors.join(" ; ") + "." };
    function frac(z) { return [Math.round((z[0] - k.min[0]) / k.dims[0] * 1e5) / 1e5, Math.round((z[1] - k.min[1]) / k.dims[1] * 1e5) / 1e5]; }
    if (C.modele) { /* un modèle : sa face reste un rectangle, seules ses cotes changent */ }
    else if (C.face) {
      var n0 = pr.dessin.contour.length, garde = [];
      (pr.dessin.segments || []).forEach(function (s, j) {
        var c = C.cloisons[j], a = suivre(C.mm, nv, c.a, c.k), b = suivre(C.mm, nv, c.b, c.k), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (dist(a, b) < 30 || nv.length === C.mm.length && !dedans(nv, m)) { perdus.push(nomsCloisons(C)[j] + " n'a plus de place : elle est retirée."); return; }
        var r = A.copie(s); r.a = frac(a); r.b = frac(b); garde.push(r);
      });
      q.dessin.segments = garde; q.dessin.contour = nv.map(frac);
      (q.cellules || []).forEach(function (c) { var z = frac([c.x * C.W, c.y * C.H]); c.x = z[0]; c.y = z[1]; if (c.avec) c.avec = c.avec.map(function (a) { return frac([a[0] * C.W, a[1] * C.H]); }); });
      if (nv.length !== n0 && q.retouches) Object.keys(q.retouches).forEach(function (c) { if (/^c\d+$/.test(c)) delete q.retouches[c]; });
    } else {
      var f = nv.map(frac), cle = C.herite && !opp ? V.opp : V.cle;   // une vue qui suit l'autre écrit chez elle : les deux restent liées
      q[cle] = estCarre(f) && !opp ? null : f; if (opp) q[V.opp] = opp.map(frac);
    }
    q.params[V.dims[0]] = d[0]; q.params[V.dims[1]] = d[1]; A.suivreMur(q);
    return { pr: q, perdus: perdus };
  }
  // Déplace un seul sommet le long du bord : les autres côtés gardent leur place, les angles suivent.
  function seulSommet(mm, i, len, ref) {
    var n = mm.length, r = mm.map(function (q) { return q.slice(); }), a = r[i], b = r[(i + 1) % n], L0 = dist(a, b), u = [(b[0] - a[0]) / L0, (b[1] - a[1]) / L0], d = len - L0;
    var pa = ref === "b" ? d : ref === "c" ? d / 2 : 0, pb = d - pa;
    r[i] = [a[0] - u[0] * pa, a[1] - u[1] * pa]; r[(i + 1) % n] = [b[0] + u[0] * pb, b[1] + u[1] * pb];
    return A.contourSimple(r) ? r : null;
  }
  function glisser(mm, i, len, ref) {
    if (ref === "c") { var m = A.reglerLongueur(mm, i, (A.longueurBord(mm, i) + len) / 2, true); return m && A.reglerLongueur(m, i, len, false); }
    return A.reglerLongueur(mm, i, len, ref === "b");
  }
  // Ce bord est-il contre le mur ou au sol ? Il ne bouge pas de lui-même.
  function fixe(C, i) { var v = versLe(C, i), s = sorteDe(C); return s === "dessus" ? v === "haut" : s === "cote" ? v === "d" ? 2 : v === "bas" : v === "bas"; }
  function refParDefaut(C, x) {
    var n = C.mm.length;
    if (x.t === "angle") { var av = fixe(C, (x.i - 1 + n) % n), ap = fixe(C, x.i); return +ap > +av ? "b" : "a"; }   // "a" : le bord d'après pivote
    var a = C.mm[x.i], b = C.mm[(x.i + 1) % n], k = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 0 : 1, s = sorteDe(C);
    var versFin = s === "cote" && k === 0 || s === "dessus" && k === 1;   // le bout qui reste : contre le mur ; sinon à gauche, en bas
    var finFixe = versFin ? b[k] > a[k] : b[k] < a[k];
    return finFixe ? "b" : "a";
  }
  // Les choix de repère, en mots : quel bout ne bouge pas (une longueur), quel côté pivote (un angle).
  function references(C, x) {
    var n = C.mm.length, a = C.mm[x.i], b = C.mm[(x.i + 1) % n], noms = nomsCotes(C);
    if (x.t === "angle") { if (n < 4) return []; return [["a", x.i], ["b", (x.i - 1 + n) % n]].map(function (r) { var j = r[1]; return [r[0], (rang(noms, j) ? "Le côté de " + A.fmt(dist(C.mm[j], C.mm[(j + 1) % n]) / 10, 1) + "\u00a0cm" : noms[j])]; }); }
    if (x.t !== "cote") return [];
    var k = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 0 : 1, s = sorteDe(C), mots = k === 0 ? (s === "cote" ? ["l'avant", "le mur"] : ["la gauche", "la droite"]) : s === "dessus" ? ["l'avant", "le mur"] : ["le bas", "le haut"];
    var debut = a[k] < b[k] ? 0 : 1;
    mots = mots.map(function (z) { return z.charAt(0).toUpperCase() + z.slice(1); });
    return [["a", mots[debut]], ["c", "Le milieu"], ["b", mots[1 - debut]]].sort(function (p, q) { var o = debut ? { b: 0, c: 1, a: 2 } : { a: 0, c: 1, b: 2 }; return o[p[0]] - o[q[0]]; });
  }
  // Le même bord, ou le même coin, dans la vue d'en face quand elle a sa propre forme. inverse : parcouru dans l'autre sens.
  function pareil(C, opp, x) {
    var tol = Math.max(C.W, C.H) * 0.05, n = opp.length, a = C.mm[x.i], b = C.mm[(x.i + 1) % C.mm.length];
    for (var j = 0; j < n; j++) {
      if (x.t === "angle") { if (dist(opp[j], a) < tol) return { i: j, inverse: A.aire2(opp) * A.aire2(C.mm) < 0 }; continue; }
      var c = opp[j], d = opp[(j + 1) % n];
      if (dist(c, a) < tol && dist(d, b) < tol) return { i: j }; if (dist(c, b) < tol && dist(d, a) < tol) return { i: j, inverse: true };
    }
    return null;
  }
  // Une mesure (mm ou degrés) donnée à ce qui est choisi. portee : "tout" ; "cote" (ce côté seulement) ; "avant" (la façade
  // seulement, l'arrière garde sa largeur) ; "vue" (cette vue seulement, celle d'en face garde sa forme).
  function regler(pr, vue, x, v, o) {
    o = o || {}; var C = contourDe(pr, vue), portee = o.portee || "tout", ref = o.ref || refParDefaut(C, x), r, nv;
    if (x.t === "cloison") return reglerCloison(pr, C, x, v);
    if (C.modele) {
      if (x.t === "angle") return { erreur: "La face d'un meuble à cases reste d'équerre. Pour un côté ou un dessus de travers, règle l'angle dans sa vue." };
      var hor = x.i % 2 === 0, d0 = hor ? C.W : C.H, m2 = hor ? [[0, 0], [v, 0], [v, C.H], [0, C.H]] : [[0, 0], [C.W, 0], [C.W, v], [0, v]];
      r = ecrire(pr, C, m2);
      return portee === "avant" && r.pr ? evaser(r.pr, d0, v, ref) : r;
    }
    function forme(mm, i, rf) {
      if (x.t === "cote") return portee === "cote" ? seulSommet(mm, i, v, rf) : glisser(mm, i, v, rf);
      if (pr.gen === "plateau" && portee === "tout" && i === A.coinDesMurs(mm)) { var l = A.planEnL(mm, v); if (l) return l; }
      return A.reglerAngle(mm, i, v, rf === "b") || (o.ref ? null : A.reglerAngle(mm, i, v, rf !== "b"));
    }
    nv = forme(C.mm, x.i, ref);
    if (!nv) return { erreur: x.t === "cote" ? "Cette longueur ne ferme plus le contour. Essaie une valeur plus proche de l'actuelle, ou garde l'autre bout." : "Cet angle ne ferme plus le contour. Essaie une valeur plus proche de l'actuelle, ou fais pivoter l'autre côté." };
    if (C.face) { r = ecrire(pr, C, nv); return portee === "avant" && r.pr ? evaser(r.pr, A.longueurBord(C.mm, x.i), v, ref) : r; }
    var opp = null, dit = "";
    if (portee === "vue") opp = (C.autre || C.pts).map(function (q) { return [q[0] * C.W, q[1] * C.H]; });
    else if (C.propre && C.autre) {
      opp = C.autre.map(function (q) { return [q[0] * C.W, q[1] * C.H]; });
      var p2 = pareil(C, opp, x), o2 = p2 && forme(opp, p2.i, p2.inverse && ref !== "c" ? (ref === "a" ? "b" : "a") : ref);
      if (o2) opp = o2; else dit = C.V.oppose.charAt(0).toUpperCase() + C.V.oppose.slice(1) + " a sa propre forme : il ne change pas.";
    }
    r = ecrire(pr, C, nv, opp); if (r.erreur) return r;
    if (portee === "vue") { r.pr.vuesLibres = true; if (!C.propre && !C.herite && !r.pr[C.V.opp]) r.pr[C.V.opp] = carre(); if (r.pr[C.V.cle] && r.pr[C.V.opp] && r.pr[C.V.cle].length !== r.pr[C.V.opp].length) A.raccorder(r.pr); }
    if (dit) r.dit = dit;
    return r;
  }
  // La façade change de largeur, l'arrière garde la sienne : vu de dessus, un trapèze.
  function evaser(q, avant, apres, ref) {
    var L = Math.max(avant, apres), r = avant / L, f = apres / L, g = ref === "b" ? 1 : ref === "c" ? 0.5 : 0;
    function x(l, t) { return Math.round((t ? g * (1 - l) + l : g * (1 - l)) * 1e5) / 1e5; }
    q.dessus = [[x(f), 0], [x(f, 1), 0], [x(r, 1), 1], [x(r), 1]]; q.dessous = null; q.params.L = Math.round(L * 10) / 10;
    return { pr: q, perdus: [] };
  }
  // La place d'une étagère (depuis le sol) ou d'une séparation (depuis la gauche) : ce qui s'y appuie suit.
  function reglerCloison(pr, C, x, v) {
    var c = C.cloisons[x.i]; if (c.k < 0) return { erreur: "Un panneau en biais se règle dans le dessin." };
    var r = A.deplacerTrait(pr, x.i, v);
    return r.erreur || r.borne ? { erreur: nomsCloisons(C)[x.i] + " : à cette place, elle touche une autre pièce ou sort du meuble." } : { pr: r.pr, perdus: [] };
  }
  function surContour(mm, P) { return mm.some(function (a, i) { var b = mm[(i + 1) % mm.length], l2 = (b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) || 1, t = Math.max(0, Math.min(1, ((P[0] - a[0]) * (b[0] - a[0]) + (P[1] - a[1]) * (b[1] - a[1])) / l2)); return dist(P, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]) < 14; }); }
  function croisements(mm, k, v) { var r = []; mm.forEach(function (a, i) { var b = mm[(i + 1) % mm.length]; if ((a[k] - v) * (b[k] - v) <= 0 && Math.abs(b[k] - a[k]) > 1e-6) r.push(a[1 - k] + (v - a[k]) / (b[k] - a[k]) * (b[1 - k] - a[1 - k])); }); return r; }

  // ------------------------------------------------------------ ce que la mesure change
  function gabarit(q) {
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, a = 0; (q.pts || []).forEach(function (p, i, l) { var s = l[(i + 1) % l.length]; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); a += p[0] * s[1] - s[0] * p[1]; });
    return [x1 - x0, y1 - y0, Math.sqrt(Math.abs(a / 2))];
  }
  // { n, noms: ["Étagère (3)"…], ajout, retrait, bloquants, alertes } entre deux calculs du même projet.
  function effets(R0, R1) {
    var vieux = {}, vus = {}, noms = {}, ordre = [], n = 0, ajout = 0, retrait = 0;
    function cle(q, compte) { var c = q.uid || q.cle || q.nom; compte[c] = (compte[c] || 0) + 1; return c + "|" + compte[c]; }
    var c0 = {}, c1 = {}; R0.pieces.forEach(function (q) { vieux[cle(q, c0)] = q; });
    R1.pieces.forEach(function (q) {
      var c = cle(q, c1), o = vieux[c]; vus[c] = true; if (!/^(panneau|barre)$/.test((A.MAT[q.mat] || {}).type)) return;
      if (!o) { ajout++; return; }
      var g = gabarit(q), h = gabarit(o); if (Math.abs(g[0] - h[0]) < 0.6 && Math.abs(g[1] - h[1]) < 0.6 && Math.abs(g[2] - h[2]) < 0.6) return;
      n++; var nom = q.nom.replace(/ \(.*\)$/, "").replace(/ (gauche|droite?|\d+)$/, function (m) { return /\d/.test(m) ? "" : m; }); if (!noms[nom]) { noms[nom] = 0; ordre.push(nom); } noms[nom]++;
    });
    Object.keys(vieux).forEach(function (c) { if (!vus[c] && /^(panneau|barre)$/.test((A.MAT[vieux[c].mat] || {}).type)) retrait++; });
    function neuf(l1, l0) { return (l1 || []).filter(function (a) { return (l0 || []).indexOf(a) < 0; }); }
    return { n: n, noms: ordre.map(function (k) { return k + (noms[k] > 1 ? " (" + noms[k] + ")" : ""); }), ajout: ajout, retrait: retrait, bloquants: neuf(R1.bloquants, R0.bloquants) };
  }
  function equipes(R) { var p = {}, t = {}; R.pieces.forEach(function (q) { var g = String(q.groupe || q.uid || ""); if (/^tiroir/.test(g)) t[g] = 1; else if (/^Porte|^Vantail|^Façade de porte/.test(q.nom)) p[q.uid || q.cle] = 1; }); return { portes: Object.keys(p).length, tiroirs: Object.keys(t).length }; }
  // Les cases d'un meuble dessiné gardent leur porte ou leurs tiroirs : leur repère va au même rang dans le nouveau meuble.
  function recaserCellules(pr, R0, q, R1) {
    if (q.gen !== "dessin" || !(q.cellules || []).length || !R0.cases || !R1.cases || R0.cases.length !== R1.cases.length) return false;
    var bouge = false;
    q.cellules.forEach(function (c, j) {
      var o = pr.cellules[j]; if (!o) return;
      function rang(p) {
        var x = p[0] * pr.params.L, z = p[1] * pr.params.H, i = -1; R0.cases.forEach(function (k, m) { if (x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1) i = m; }); if (i < 0) return null;
        var k1 = R1.cases[i]; return [Math.round((k1.x0 + 15) / q.params.L * 1e5) / 1e5, Math.round((k1.z0 + 15) / q.params.H * 1e5) / 1e5];
      }
      var p = rang([o.x, o.y]); if (p) { c.x = p[0]; c.y = p[1]; bouge = true; }
      if (o.avec) c.avec = o.avec.map(function (a, m) { var r = rang(a); if (r) bouge = true; return r || c.avec[m]; });
    });
    return bouge;
  }
  function vuesFausses(pr) {
    var l = []; ["droite", "gauche", "dessus", "dessous"].forEach(function (v) { var V = VUES[v]; if (pr[V.cle] && !(pr.gen === "plateau" && v === "dessous")) A.verifierVue(pr[V.cle], V.sorte, pr[V.opp]).forEach(function (m) { l.push(m); }); });
    return l;
  }
  function deg(a) { return A.fmt(a, 1) + "°"; }
  // Les façons d'appliquer une mesure, de la plus complète à la plus locale, chacune déjà calculée.
  // calcul(pr) → R. Rend { options: [{ portee, titre, texte, pr, R, effets, perdus, attention }] } ou { erreur }.
  function proposer(pr, R0, vue, x, v, calcul, ref) {
    var C = contourDe(pr, vue), n = C.mm.length, l = [], erreur = "", deja = vuesFausses(pr), vues = {}, v0 = mesure(C, x);
    function essayer(portee, titre, texte) {
      var r = regler(pr, vue, x, v, { portee: portee, ref: ref }); if (r.erreur) { erreur = erreur || r.erreur; return; }
      var fausses = vuesFausses(r.pr).filter(function (m) { return deja.indexOf(m) < 0; }); if (fausses.length) { erreur = erreur || fausses[0]; return; }
      var cle = JSON.stringify([r.pr.params, r.pr.dessin && r.pr.dessin.contour, r.pr.dessin && r.pr.dessin.segments, r.pr.profil, r.pr.profilG, r.pr.dessus, r.pr.dessous]); if (vues[cle]) return; vues[cle] = true;
      var R1; try { R1 = calcul(r.pr); if (recaserCellules(pr, R0, r.pr, R1)) R1 = calcul(r.pr); } catch (e) { erreur = erreur || "Le meuble ne se calcule plus avec cette valeur."; return; }
      var f = effets(R0, R1), e0 = equipes(R0), e1 = equipes(R1), perdus = r.perdus.slice();
      if (e1.portes < e0.portes) perdus.push(A.pluriel(e0.portes - e1.portes, "porte n'a plus sa place", "portes n'ont plus leur place") + "."); if (e1.tiroirs < e0.tiroirs) perdus.push(A.pluriel(e0.tiroirs - e1.tiroirs, "tiroir n'a plus sa place", "tiroirs n'ont plus leur place") + ".");
      l.push({ portee: portee, titre: titre, texte: typeof texte === "function" ? texte(r.pr) : texte, dit: r.dit || "", pr: r.pr, R: R1, effets: f, perdus: perdus, attention: f.bloquants });
    }
    var liees = !C.face && pr.gen !== "plateau", propres = C.propre && C.autre;
    if (x.t === "cloison") essayer("tout", "Déplacer", "");
    else if (x.t === "angle") {
      essayer("tout", liees && !propres ? "Les deux : " + VUES[vue].long + " et " + C.V.oppose : C.face ? "La face et l'arrière" : "Tout le plan", C.face ? "L'arrière garde la même forme que la face." : pr.gen === "plateau" ? (x.i === A.coinDesMurs(C.mm) ? "Les deux retours tournent, leurs bouts restent d'équerre." : "") : "Les étagères et les panneaux qui touchent cet angle le prennent aussi.");
      if (pr.gen === "plateau" && x.i === A.coinDesMurs(C.mm)) essayer("cote", "Cet angle seulement", "Un seul côté pivote.");
      if (liees) essayer("vue", VUES[vue].long.charAt(0).toUpperCase() + VUES[vue].long.slice(1) + " seulement", C.V.oppose.charAt(0).toUpperCase() + C.V.oppose.slice(1) + " garde sa forme : les panneaux entre les deux sont en biais.");
    } else {
      var bout = versLe(C, x.i), dimension = (bout === "bas" || bout === "haut") ? 0 : bout ? 1 : -1, toute = dimension >= 0 && Math.abs(v0 - [C.W, C.H][dimension]) < 1;
      essayer("tout", C.face ? "La face et l'arrière" : liees && !propres ? "Les deux : " + VUES[vue].long + " et " + C.V.oppose : "Tout le plan", "Le côté d'en face prend la même mesure, les angles ne changent pas.");
      if (C.face && dimension === 0 && toute && !pr.dessus && !pr.dessous && (C.modele || n === 4)) essayer("avant", "La façade seulement", "L'arrière garde " + A.cm(v0) + " : vu de dessus, le meuble s'évase.");
      if (!C.modele && n > 3) essayer("cote", "Ce côté seulement", function (q) { var D = contourDe(q, vue), i = x.i, a = [A.angleCoin(D.mm, i), A.angleCoin(D.mm, (i + 1) % n)], b = [A.angleCoin(D.mm, (i - 1 + n) % n), A.angleCoin(D.mm, (i + 2) % n)]; return "Les autres côtés ne bougent pas, les angles changent : " + a.concat(b).filter(function (z, m, t) { return Math.abs(z - 90) > 0.05 && Math.abs(z - 270) > 0.05 && t.indexOf(z) === m; }).slice(0, 4).map(deg).join(", ") + "."; });
      if (liees) essayer("vue", VUES[vue].long.charAt(0).toUpperCase() + VUES[vue].long.slice(1) + " seulement", C.V.oppose.charAt(0).toUpperCase() + C.V.oppose.slice(1) + " garde sa forme.");
    }
    return l.length ? { options: l, avant: v0, apres: v } : { erreur: erreur || "Cette valeur ne va pas." };
  }

  // ------------------------------------------------------------ l'écran
  // o : { bloc, lire() → { pr, R }, calculer(pr) → R, changer(pr neuf), annuler(), refaire(), peut() → [annuler, refaire] }
  function creer(o) {
    var bloc = o.bloc, vue = null, choix = null, grand = false, zoom = { k: 1, x: 0, y: 0 }, apercu = null, pivote = null, message = "", svg = null, C = null, ech = 1, coin = [0, 0], bas = 0;
    function pr() { return o.lire().pr; }
    function R() { return o.lire().R; }
    function changer(q, quoi) { message = quoi || ""; apercu = null; o.changer(q); }

    function maj() {
      if (!bloc) return; var liste = vuesDe(pr()); if (!vue || liste.indexOf(vue) < 0) vue = liste[0];
      C = contourDe(pr(), vue); if (choix && !existe(choix)) choix = null;
      var h = "";
      if (liste.length > 1) h += '<div class="vues-onglets" role="tablist">' + liste.map(function (k) { return '<button type="button" role="tab" aria-selected="' + (k === vue) + '" data-vue="' + k + '" class="' + (k === vue ? "noir" : "leger") + '">' + VUES[k].nom + "</button>"; }).join("") + "</div>";
      var p = o.peut ? o.peut() : [false, false];
      h += '<div class="toile-plan"><svg id="vueforme" role="group" xmlns="http://www.w3.org/2000/svg" font-family="Manrope, system-ui, sans-serif"></svg><div class="poignee-coin" hidden aria-hidden="true"></div><span class="unite-plan">en cm</span>' +
        '<div class="outils-plan"><button type="button" data-a="annuler" aria-label="Annuler"' + (p[0] ? "" : " disabled") + '><i class=pic-annuler></i></button><button type="button" data-a="refaire" aria-label="Rétablir"' + (p[1] ? "" : " disabled") + '><i class=pic-refaire></i></button>' +
        '<button type="button" data-a="recentrer" aria-label="Recentrer le plan" hidden><i class=pic-loupe></i> Recentrer</button><button type="button" data-a="grand" aria-label="' + (grand ? "Réduire le plan" : "Agrandir le plan") + '"><i class="' + (grand ? "ic-reduire" : "ic-plein") + '"></i></button></div></div>';
      h += '<div class="mesure-plan"></div>';
      bloc.innerHTML = h; bloc.classList.add("plan2d"); bloc.classList.toggle("plan-grand", grand);
      svg = bloc.querySelector("svg"); svg.setAttribute("aria-label", "Le plan : " + VUES[vue].long);
      brancher(); dessin(); ligne();
    }
    function existe(x) { return x.i < (x.t === "cloison" ? C.cloisons.length : C.mm.length); }
    function E2(q) { return [C.V.miroir ? C.W - q[0] : q[0], C.H - q[1]]; }   // du plan (mm) à l'image (mm)

    // L'image : tout est dessiné à la taille de l'écran (traits, chiffres, zones à toucher), quel que soit le zoom.
    function dessin() {
      if (!svg) return; var boite = svg.parentNode, lw = boite.clientWidth || 340, D = apercu ? contourDe(apercu, vue) : null, W = Math.max(C.W, D ? D.W : 0), H = Math.max(C.H, D ? D.H : 0);
      var saisie = bloc.classList.contains("saisie") || grand, m = 46, mt = bloc.classList.contains("saisie") ? m : 92;   // en haut, la place des boutons
      var lh = saisie ? boite.clientHeight : Math.max(260, Math.min((window.innerHeight || 700) * 0.62, (lw - 2 * m) * H / W + m + mt)); bas = (mt - m) / 2;
      if (!saisie) boite.style.height = lh + "px"; else boite.style.height = "";
      var s0 = Math.max(0.01, Math.min((lw - 2 * m) / W, (lh - m - mt) / H)); ech = s0 * zoom.k;
      var cx = W / 2 + zoom.x, cy = C.H - H / 2 + zoom.y; coin = [cx - lw / 2 / ech, cy - (lh / 2 + bas) / ech];
      svg.setAttribute("viewBox", coin[0] + " " + coin[1] + " " + lw / ech + " " + lh / ech); svg.setAttribute("width", lw); svg.setAttribute("height", lh);
      svg.style.touchAction = zoom.k > 1.01 || saisie ? "none" : "pan-y";
      function px(n) { return n / ech; }
      var h = "", V = C.V, pts = C.mm.map(E2), n = pts.length, montre = D ? D.mm.map(function (q) { return [V.miroir ? D.W - q[0] : q[0], C.H - q[1]]; }) : pts;
      function ln(a, b, plus) { return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" ' + plus + "/>"; }
      function txt(x, y, t, taille, plus) { return '<text x="' + x + '" y="' + y + '" font-size="' + px(taille) + '" text-anchor="middle" pointer-events="none" ' + (plus || 'fill="#222420"') + ">" + t + "</text>"; }
      var gris = 'stroke="#B9B6AC" stroke-width="' + px(4) + '" pointer-events="none"', dg = pr().gen === "plateau";
      // Le mur et le sol, avec leur nom : on sait toujours dans quel sens on regarde.
      if (V.sorte === "cote") { var xm = V.miroir ? -px(2) : C.W + px(2); h += ln([xm, -px(26)], [xm, -px(5)], gris) + ln([xm, C.H + px(3)], [xm, C.H + px(20)], gris) + txt(xm, -px(32), "Mur", 12, 'fill="#6E6B62"'); }   // de part et d'autre, pour laisser la place aux mesures
      if (V.sorte === "dessus") h += ln([-px(10), -px(28)], [W + px(10), -px(28)], gris) + txt(W / 2, -px(35), "Mur", 12, 'fill="#6E6B62"') + txt(W / 2, C.H + px(38), "Avant", 12, 'fill="#6E6B62"');
      else h += ln([-px(34), C.H], [-px(5), C.H], gris) + ln([C.W + px(5), C.H], [C.W + px(34), C.H], gris);
      if (D) h += '<polygon points="' + pts.map(function (q) { return q.join(); }).join(" ") + '" fill="none" stroke="#6E6B62" stroke-width="' + px(1.2) + '" stroke-dasharray="' + px(5) + '" pointer-events="none"/>';
      h += '<polygon points="' + montre.map(function (q) { return q.join(); }).join(" ") + '" fill="#F7EFD9" stroke="#222420" stroke-width="' + px(2) + '" stroke-linejoin="round" pointer-events="none"/>';
      // Pendant la saisie, ce qu'on règle reste en jaune, avec sa nouvelle mesure.
      if (choix && choix.t !== "cloison" && bloc.classList.contains("saisie") && montre.length === n) {
        var ia = montre[choix.i], ib = montre[(choix.i + 1) % n], ca = [(Math.min(ia[0], ib[0]) + Math.max(ia[0], ib[0])) / 2, (ia[1] + ib[1]) / 2], cen = montre.reduce(function (t, q) { return [t[0] + q[0] / n, t[1] + q[1] / n]; }, [0, 0]), M = D || C;
        if (choix.t === "cote") { h += ln(ia, ib, 'stroke="#E8A400" stroke-width="' + px(6) + '" stroke-linecap="round" pointer-events="none"'); var hz = Math.abs(ib[0] - ia[0]) > Math.abs(ib[1] - ia[1]); h += txt(ca[0] + (hz ? 0 : (ca[0] < cen[0] ? -1 : 1) * px(26)), ca[1] + (hz ? (ca[1] < cen[1] ? -px(12) : px(22)) : px(5)), A.fmt(A.longueurBord(M.mm, choix.i) / 10, 1), 16, 'fill="#222420" font-weight="700"'); }
        else { var jp = (pivote || refParDefaut(C, choix)) === "b" ? (choix.i - 1 + n) % n : choix.i;   // le côté qui bouge, en jaune lui aussi
          if (D) h += ln(montre[jp], montre[(jp + 1) % n], 'stroke="#E8A400" stroke-width="' + px(6) + '" stroke-linecap="round" pointer-events="none"');
          h += '<circle cx="' + ia[0] + '" cy="' + ia[1] + '" r="' + px(10) + '" fill="#FFC93C" stroke="#222420" stroke-width="' + px(2) + '" pointer-events="none"/>' + txt(ia[0] + (ia[0] < cen[0] ? -1 : 1) * px(28), ia[1] + px(5), deg(A.angleCoin(M.mm, choix.i)), 16, 'fill="#222420" font-weight="700"'); }
      }
      // Les étagères et les séparations.
      var tiret = 'stroke="#8D8A80" stroke-width="' + px(1.4) + '" stroke-dasharray="' + px(5) + '" pointer-events="none"';
      if (C.face && !C.modele) (D || C).cloisons.forEach(function (c, i) { var a = [c.a[0], C.H - c.a[1]], b = [c.b[0], C.H - c.b[1]], on = choix && choix.t === "cloison" && choix.i === i; h += ln(a, b, on ? 'stroke="#E8A400" stroke-width="' + px(5) + '" stroke-linecap="round" pointer-events="none"' : 'stroke="#5E5B52" stroke-width="' + px(2) + '" pointer-events="none"'); });
      else if (!dg) { h += '<clipPath id="planDedans"><polygon points="' + pts.map(function (q) { return q.join(); }).join(" ") + '"/></clipPath><g clip-path="url(#planDedans)">'; (R() ? R().pieces : []).forEach(function (q) {
        if (!/^(Étagère|Dessus|Dessous|Séparation|Côté gauche|Côté droit)/.test(q.nom)) return; var b = A.boiteEnglobante([q]), z;
        if (V.sorte === "dessus") { if (/Séparation/.test(q.nom)) { z = (b[0][0] + b[1][0]) / 2; if (V.miroir) z = C.W - z; h += ln([z, 0], [z, C.H], tiret); } }
        else if (/^Étagère/.test(q.nom)) { z = C.H - (b[0][2] + b[1][2]) / 2; h += C.face ? ln([b[0][0], z], [b[1][0], z], tiret) : ln([0, z], [C.W, z], tiret); }
        else if (C.face && /Séparation/.test(q.nom)) { z = (b[0][0] + b[1][0]) / 2; h += ln([z, C.H - b[1][2]], [z, C.H - b[0][2]], tiret); }
      }); h += "</g>"; }
      if (!D) h += zones(pts, px, ln, txt);
      svg.innerHTML = h;
      var hd = bloc.querySelector(".poignee-coin"), la = !D && choix && choix.t === "angle" && !C.modele; hd.hidden = !la;
      if (la) { var q = pts[choix.i]; hd.style.left = (q[0] - coin[0]) * ech - 24 + "px"; hd.style.top = (q[1] - coin[1]) * ech - 24 + "px"; }
      var rc = bloc.querySelector('[data-a="recentrer"]'); if (rc) rc.hidden = zoom.k < 1.02 && Math.abs(zoom.x) + Math.abs(zoom.y) < 1;
    }
    // Les côtés, les angles, leurs mesures, et par-dessus les zones à toucher (invisibles, 44 points au moins ; les angles d'abord).
    function zones(pts, px, ln, txt) {
      var h = "", z = "", n = pts.length, s = 0, i; for (i = 0; i < n; i++) { var j = (i + 1) % n; s += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1]; } var sg = s >= 0 ? 1 : -1;
      var noms = nomsCotes(C), na = nomsAngles(C), nc = nomsCloisons(C);
      C.cloisons.forEach(function (c, i) { if (c.k < 0) return; var a = E2(c.a), b = E2(c.b), on = choix && choix.t === "cloison" && choix.i === i; z += ln(a, b, 'data-x="cloison" data-i="' + i + '" tabindex="0" role="button" aria-label="' + E(nc[i]) + '" stroke="transparent" stroke-width="' + px(34) + '"'); if (on) h += txt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - px(8), A.fmt(mesure(C, { t: "cloison", i: i }) / 10, 1), 15, 'fill="#222420" font-weight="700"'); });
      for (i = 0; i < n; i++) {
        var a = pts[i], b = pts[(i + 1) % n], l = dist(a, b), lp = l * ech, nx = sg * (b[1] - a[1]) / (l || 1), ny = -sg * (b[0] - a[0]) / (l || 1), on = choix && choix.t === "cote" && choix.i === i;
        if (on) h += ln(a, b, 'stroke="#E8A400" stroke-width="' + px(6) + '" stroke-linecap="round" pointer-events="none"');
        z += ln(a, b, 'data-x="cote" data-i="' + i + '" tabindex="0" role="button" aria-label="' + E(noms[i] + rang(noms, i) + ", " + A.cm(l)) + '" stroke="transparent" stroke-width="' + px(44) + '"');
        if (lp > 30 || on) h += txt((a[0] + b[0]) / 2 + nx * px(on ? 19 : 16) * (Math.abs(nx) > 0.5 ? 1.25 : 1), (a[1] + b[1]) / 2 + ny * px(on ? 19 : 16) + px(5), A.fmt(l / 10, 1), on ? 20 : 15, on ? 'fill="#222420" font-weight="700"' : 'fill="#3B3D36"');
      }
      for (i = 0; i < n; i++) {
        var p = pts[i], ang = A.angleCoin(C.mm, i), oa = choix && choix.t === "angle" && choix.i === i, avant = pts[(i - 1 + n) % n], apres = pts[(i + 1) % n], court = Math.min(dist(p, avant), dist(p, apres)) * ech;
        h += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + px(oa ? 12 : 7) + '" fill="' + (oa ? "#FFC93C" : "#FFFFFF") + '" stroke="#222420" stroke-width="' + px(oa ? 2 : 1.5) + '" pointer-events="none"/>';
        z += '<circle data-x="angle" data-i="' + i + '" tabindex="0" role="button" aria-label="' + E(na[i] + rang(na, i) + ", " + deg(ang)) + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + px(Math.max(11, Math.min(22, court * 0.36))) + '" fill="transparent"/>';
        if (!oa && (Math.abs(ang - 90) < 0.05 || Math.abs(ang - 270) < 0.05)) continue;
        var l1 = dist(avant, p) || 1, l2 = dist(apres, p) || 1, bx = (avant[0] - p[0]) / l1 + (apres[0] - p[0]) / l2, by = (avant[1] - p[1]) / l1 + (apres[1] - p[1]) / l2, lb = Math.hypot(bx, by);
        if (lb < 1e-6) { bx = -sg * (apres[1] - p[1]) / l2; by = sg * (apres[0] - p[0]) / l2; lb = 1; } if (ang > 180) { bx = -bx; by = -by; }
        h += txt(p[0] + bx / lb * px(oa ? 40 : 32), p[1] + by / lb * px(oa ? 38 : 30) + px(5), deg(ang), oa ? 20 : 15, oa ? 'fill="#222420" font-weight="700"' : 'fill="#7A5B00" font-weight="600"');
      }
      return h + z;
    }

    // La seule ligne sous le plan : ce qui est choisi, et sa valeur.
    function ligne() {
      var el = bloc.querySelector(".mesure-plan"); if (!el) return; var h = "";
      if (!choix) h += '<p class="note">Touche un côté' + (C.cloisons.length ? ", un angle ou une étagère" : C.modele ? "" : " ou un angle") + " pour lui donner sa mesure. Deux doigts agrandissent le plan.</p>";
      else {
        var v = mesure(C, choix), c = choix.t === "cloison" ? C.cloisons[choix.i] : null;
        h += '<div class="ligne-mesure"><span><b>' + E(nommer(C, choix)) + "</b><small>" + (c ? (c.k ? "hauteur depuis le sol" : "depuis la gauche") : choix.t === "cote" ? "longueur" : C.modele ? "d'équerre" : "") + '</small></span><button type="button" class="valeur" data-a="valeur"' + (C.modele && choix.t === "angle" ? " disabled" : "") + ">" + (choix.t === "angle" ? deg(v) : A.fmt(v / 10, 1) + " cm") + " <i class=pic-crayon></i></button></div>";
        if (!C.modele && choix.t !== "cloison") h += '<div class="actions-face">' + (choix.t === "cote" ? '<button type="button" class="leger" data-a="ajouter"><i class=pic-plus></i> Ajouter un angle</button>' : (C.mm.length > 3 ? '<button type="button" class="leger" data-a="retirer"><i class=pic-fermer></i> Supprimer cet angle</button>' : "") + '<span class="note">ou tire le point jaune</span>') + "</div>";
      }
      if (message) h += '<p class="note fait" role="status">' + E(message) + "</p>";
      var pb = C.face ? (A.contourSimple(C.mm) ? [] : ["Le contour se croise ou s'écrase."]) : C.propre ? A.verifierVue(C.pts, C.V.sorte, C.autre) : [];
      if (pb.length) h += '<aside class="attention"><b>À corriger</b><p>' + pb.map(E).join("<br>") + " Tant que ce n'est pas corrigé, cette vue est ignorée.</p></aside>";
      h += accords();
      el.innerHTML = h;
      el.querySelectorAll("[data-a]").forEach(function (b) { b.addEventListener("click", function () { action(b.getAttribute("data-a")); }); });
    }
    // Deux vues opposées presque pareilles (un ancien dessin), ou à remettre d'équerre.
    function accords() {
      if (C.face || pr().gen === "plateau") return C.propre && !C.face ? '<div class="actions-face"><button type="button" class="leger" data-a="droit">Remettre d\'équerre</button></div>' : "";
      var P = pr(), q = !P.vuesLibres && A.comparerVues(C.vue === "gauche" || C.vue === "dessous" ? C.autre : C.propre, C.vue === "gauche" || C.vue === "dessous" ? C.propre : C.autre);
      if (q) return '<aside class="attention"><b>Deux formes ' + (q === "pareilles" ? "presque pareilles" : "en miroir") + "</b><p>" + E(VUES[vue].long.charAt(0).toUpperCase() + VUES[vue].long.slice(1) + " et " + C.V.oppose) + (q === "pareilles" ? " ne sont pas tout à fait pareils : les panneaux entre les deux partent en biais." : " sont dessinés dans le même sens : l'un des deux est à l'envers.") + '</p><button type="button" class="plein" data-a="accorder">Rendre identiques</button> <button type="button" class="leger" data-a="libre">C\'est voulu</button></aside>';
      return passage(P) + ((C.propre || C.autre) ? '<div class="actions-face">' + (C.propre && C.autre ? '<button type="button" class="leger" data-a="comme">Comme ' + E(C.V.oppose) + "</button>" : "") + '<button type="button" class="leger" data-a="droit">Remettre d\'équerre</button></div>' : "");
    }
    // Deux vues opposées de formes différentes : où et comment le meuble passe de l'une à l'autre.
    function clesPassage() { return C.vue === "droite" || C.vue === "gauche" ? ["cotes", "x", "L", "de la gauche"] : ["plans", "z", "H", "du sol"]; }
    function passage(P) {
      if (P.gen !== "dessin" || !C.propre || !C.autre || JSON.stringify(C.propre) === JSON.stringify(C.autre)) return "";
      var k = clesPassage(), r = P.raccord || {}, m = r[k[0]] === "marche", t = (r[k[1]] > 0 ? r[k[1]] : 0.5) * P.params[k[2]];
      function b(a, nom, oui) { return '<button type="button" data-a="' + a + '" aria-pressed="' + oui + '" class="' + (oui ? "noir" : "leger") + '">' + nom + "</button>"; }
      return '<div class="passage"><p class="note">' + E(VUES[vue].long.charAt(0).toUpperCase() + VUES[vue].long.slice(1) + " et " + C.V.oppose) + " n'ont pas la même forme. Entre les deux :</p>" + '<div class="actions-face">' + b("marche", "Un décrochement", m) + b("biais", "Une face en biais", !m) + "</div>" +
        (m ? '<div class="ligne"><label>Il se trouve à</label><button type="button" class="valeur" data-a="ou">' + A.cm(Math.round(t)) + " " + k[3] + "</button></div>" : '<p class="note">Une face en biais demande des coupes en angle : plus long à faire.</p>') + "</div>";
    }

    function action(a) {
      var P = pr(), q, r;
      if (a === "valeur") { saisir(); return; }
      if (a === "annuler") { choix = null; message = ""; o.annuler(); return; }
      if (a === "refaire") { choix = null; message = ""; o.refaire(); return; }
      if (a === "recentrer") { zoom = { k: 1, x: 0, y: 0 }; dessin(); return; }
      if (a === "grand") { grand = !grand; zoom = { k: 1, x: 0, y: 0 }; document.body.classList.toggle("plan-ouvert", grand); maj(); return; }
      if (a === "accorder") { q = A.copie(P); var dit = A.accorderVues(q); changer(q, dit.join(" ")); return; }
      if (a === "marche" || a === "biais") { q = A.copie(P); r = q.raccord = q.raccord || {}; var c = clesPassage(); r[c[0]] = a; if (a === "marche" && !(r[c[1]] > 0)) { r[c[0]] = ""; A.raccorder(q); r = q.raccord; } choix = null; changer(q, a === "marche" ? "Le meuble passe d'une forme à l'autre par un décrochement." : "Le meuble passe d'une forme à l'autre en biais."); return; }
      if (a === "ou") { var z = clesPassage(), T = P.params[z[2]]; window.Pave.ouvrir({ titre: "Place du décrochement, à partir " + z[3], valeur: Math.round(((P.raccord || {})[z[1]] || 0.5) * T), unite: "cm", min: Math.ceil(T * 0.04), max: Math.floor(T * 0.96), action: function (v) { var n = A.copie(pr()); n.raccord[z[1]] = v / T; changer(n, "Décrochement à " + A.cm(v) + " " + z[3] + "."); } }); return; }
      if (a === "libre") { q = A.copie(P); q.vuesLibres = true; changer(q); return; }
      if (a === "comme") { q = A.copie(P); q[C.V.cle] = null; changer(q, "Même forme que " + C.V.oppose + "."); return; }
      if (a === "droit") { q = A.copie(P); if (P.gen === "plateau") q.dessus = null; else { q[C.V.cle] = null; q[C.V.opp] = null; } choix = null; changer(q, "Remis d'équerre."); return; }
      if (a === "ajouter") {   // au milieu du côté : la forme ne change pas encore, le nouveau point se tire ou se règle
        var i = choix.i, n = C.mm.length, m1 = C.mm[i], m2 = C.mm[(i + 1) % n], nv = C.mm.slice(); nv.splice(i + 1, 0, [(m1[0] + m2[0]) / 2, (m1[1] + m2[1]) / 2]);
        q = A.copie(P); var f = nv.map(function (z) { return [Math.round(z[0] / C.W * 1e5) / 1e5, Math.round(z[1] / C.H * 1e5) / 1e5]; });
        if (C.face) { q.dessin.contour = f; if (q.retouches) Object.keys(q.retouches).forEach(function (c) { if (/^c\d+$/.test(c)) delete q.retouches[c]; }); } else q[C.herite ? C.V.opp : C.V.cle] = f;
        choix = { t: "angle", i: i + 1 }; changer(q, "Tire le nouveau point, ou donne son angle."); return;
      }
      if (a === "retirer") { nv = C.mm.slice(); nv.splice(choix.i, 1); r = ecrire(P, C, nv, C.propre && C.autre ? C.autre.map(function (z) { return [z[0] * C.W, z[1] * C.H]; }) : null); choix = null; if (r.erreur) { message = r.erreur; ligne(); dessin(); } else changer(r.pr, r.perdus.join(" ")); }
    }

    // Le pavé, avec le plan au-dessus qui montre la forme pendant qu'on tape.
    function modeSaisie(oui) { bloc.classList.toggle("saisie", oui); dessin(); }
    function saisir() {
      if (!choix) return; var x = choix, angle = x.t === "angle"; message = ""; modeSaisie(true); zoom = { k: 1, x: 0, y: 0 };
      window.Pave.ouvrir({ titre: nommer(C, x), valeur: Math.round(mesure(C, x) * 10) / 10, unite: angle ? "°" : "cm", min: angle ? 1 : 1, max: angle ? 359 : 6000,
        essai: function (v) { var r = regler(pr(), vue, x, v); apercu = r.pr || null; dessin(); },
        annule: function () { apercu = null; modeSaisie(false); ligne(); },
        action: function (v) {
          if (Math.abs(v - mesure(C, x)) < 0.05) { apercu = null; modeSaisie(false); return ""; }
          var p = proposer(pr(), R(), vue, x, v, o.calculer); if (p.erreur) { apercu = null; dessin(); return p.erreur; }
          consequences(x, v, p); return "";
        } });
    }
    // Ce que la mesure change, avant de l'appliquer. Une mesure qui ne touche qu'une pièce passe sans question.
    function consequences(x, v, p) {
      var l = p.options, un = l[0], sel = 0, ref = null;
      if (l.length === 1 && un.effets.n + un.effets.ajout + un.effets.retrait <= 1 && !un.perdus.length && !un.attention.length) { window.Pave.fermer(); bloc.classList.remove("saisie"); changer(un.pr); return; }
      var dit = function (z) { return x.t === "angle" ? deg(z) : A.fmt(z / 10, 1) + " cm"; }, refs = C.modele || C.mm.length < 5 && !C.cloisons.length && x.t === "cote" ? [] : references(C, x); ref = refParDefaut(C, x);
      var f = window.Pave.feuille("consequences", "Ce que cette mesure change", "", function () { apercu = null; pivote = null; modeSaisie(false); ligne(); });
      function peindre() {
        var c = l[sel], e = c.effets, h = '<div class="tete-pave"><div><b>' + E(nommer(C, x)) + " : " + dit(p.avant) + " → " + dit(v) + "</b><small>" + (l.length > 1 ? "Quelles parties modifier ?" : "Ce qui change avec elle") + "</small></div></div>";
        h += '<div class="choix-portee" role="radiogroup">' + l.map(function (y, i) { return '<button type="button" role="radio" aria-checked="' + (i === sel) + '" data-o="' + i + '"><b>' + E(y.titre) + "</b><small>" + E(y.texte + (y.dit ? " " + y.dit : "")) + "</small></button>"; }).join("") + "</div>";
        if (refs.length) h += '<p class="titre-refs">' + (x.t === "angle" ? "Quel côté bouge ? Il est en jaune." : "Qu'est-ce qui reste en place ?") + '</p><div class="actions-face refs">' + refs.map(function (r) { return '<button type="button" data-r="' + r[0] + '" class="' + (r[0] === ref ? "noir" : "leger") + '">' + E(r[1]) + "</button>"; }).join("") + "</div>";
        h += '<p class="note"><b>' + A.pluriel(e.n, "pièce sera adaptée", "pièces seront adaptées") + "</b>" + (e.noms.length ? " : " + E(e.noms.slice(0, 6).join(", ").toLowerCase()) + (e.noms.length > 6 ? "…" : "") : "") + "." + (e.ajout ? " " + A.pluriel(e.ajout, "pièce en plus", "pièces en plus") + "." : "") + (e.retrait ? " " + A.pluriel(e.retrait, "pièce en moins", "pièces en moins") + "." : "") + "</p>";
        if (c.perdus.length || c.attention.length) h += '<aside class="attention"><p>' + c.perdus.concat(c.attention).map(E).join("<br>") + "</p></aside>";
        h += '<div class="bas-pave"><button type="button" class="leger" data-b="annuler">Annuler</button><button type="button" class="plein" data-b="appliquer">Appliquer</button></div>';
        f.el.innerHTML = h; f.place(); apercu = c.pr; pivote = ref; dessin();
      }
      f.el.addEventListener("click", function (ev) {
        var b = ev.target.closest && ev.target.closest("button"); if (!b) return;
        if (b.hasAttribute("data-o")) { sel = +b.getAttribute("data-o"); peindre(); }
        else if (b.hasAttribute("data-r")) { var p2 = proposer(pr(), R(), vue, x, v, o.calculer, b.getAttribute("data-r")); if (p2.erreur) return; ref = b.getAttribute("data-r"); var tenu = l[sel].portee; l = p2.options; sel = Math.max(0, l.map(function (y) { return y.portee; }).indexOf(tenu)); peindre(); }
        else if (b.getAttribute("data-b") === "annuler") f.fermer();
        else if (b.getAttribute("data-b") === "appliquer") { var q = l[sel].pr, t = l[sel].perdus.join(" "); f.fermer(true); pivote = null; bloc.classList.remove("saisie"); changer(q, t); }
      });
      f.touche = function (ev) { if (ev.key !== "Enter" || /BUTTON/.test((document.activeElement || {}).tagName)) return false; f.el.querySelector('[data-b="appliquer"]').click(); return true; };
      peindre();
    }

    // ---- les gestes : toucher choisit ; deux doigts agrandissent et déplacent le plan, sans toucher à la page ; un doigt déplace un plan agrandi.
    function choisir(x) { if (window.Pave.ouvert()) return; choix = choix && choix.t === x.t && choix.i === x.i ? null : x; message = ""; dessin(); ligne(); }
    function brancher() {
      var boite = svg.parentNode, doigts = {}, bouge = 0, base = null;
      bloc.querySelectorAll("[data-vue]").forEach(function (b) { b.addEventListener("click", function () { if (window.Pave.ouvert()) return; vue = b.getAttribute("data-vue"); choix = null; message = ""; zoom = { k: 1, x: 0, y: 0 }; maj(); }); });
      bloc.querySelectorAll(".outils-plan [data-a]").forEach(function (b) { b.addEventListener("click", function (ev) { ev.stopPropagation(); action(b.getAttribute("data-a")); }); });
      function ou(ev) { var r = svg.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
      function liste() { return Object.keys(doigts).map(function (k) { return doigts[k]; }); }
      function poser() { var l = liste(); if (!l.length) { base = null; return; } var m = l.length > 1 ? [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2] : l[0]; base = { n: l.length, m: m, d: l.length > 1 ? dist(l[0], l[1]) || 1 : 1, z: { k: zoom.k, x: zoom.x, y: zoom.y }, e: ech }; }
      function viser(k, m, z0, e0, m0) {   // garde sous les doigts le point du plan qui y était
        k = Math.max(1, Math.min(8, k)); var r = svg.getBoundingClientRect(), e1 = e0 / z0.k * k;
        zoom.k = k; zoom.x = z0.x + (m0[0] - r.width / 2) / e0 - (m[0] - r.width / 2) / e1; zoom.y = z0.y + (m0[1] - r.height / 2 - bas) / e0 - (m[1] - r.height / 2 - bas) / e1;
        var bx = C.W * 0.6, by = C.H * 0.6; zoom.x = Math.max(-bx, Math.min(bx, zoom.x)); zoom.y = Math.max(-by, Math.min(by, zoom.y)); if (k <= 1.001) { zoom.x = zoom.y = 0; }
        dessin();
      }
      svg.addEventListener("pointerdown", function (ev) { doigts[ev.pointerId] = ou(ev); if (liste().length === 1) bouge = 0; poser(); });
      svg.addEventListener("pointermove", function (ev) {
        if (!doigts[ev.pointerId] || !base) return; var p = ou(ev); bouge += dist(p, doigts[ev.pointerId]); doigts[ev.pointerId] = p; var l = liste();
        if (l.length > 1) viser(base.z.k * (dist(l[0], l[1]) || 1) / base.d, [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2], base.z, base.e, base.m);
        else if (zoom.k > 1.01 && bouge > 6) { try { svg.setPointerCapture(ev.pointerId); } catch (e) { } viser(base.z.k, p, base.z, base.e, base.m); }
      });
      function fin(ev) { delete doigts[ev.pointerId]; poser(); }
      svg.addEventListener("pointerup", fin); svg.addEventListener("pointercancel", fin); svg.addEventListener("pointerleave", function (ev) { if (ev.pointerType === "mouse") fin(ev); });
      // Sans ceci, deux doigts agrandiraient toute la page.
      ["touchstart", "touchmove"].forEach(function (t) { boite.addEventListener(t, function (ev) { if (ev.touches.length > 1 && ev.cancelable) ev.preventDefault(); }, { passive: false }); });
      boite.addEventListener("wheel", function (ev) { if (!ev.ctrlKey && !grand) return; ev.preventDefault(); var p = ou(ev); viser(zoom.k * Math.exp(-ev.deltaY * 0.004), p, { k: zoom.k, x: zoom.x, y: zoom.y }, ech, p); }, { passive: false });
      svg.addEventListener("click", function (ev) { if (bouge > 10) return; var t = ev.target.closest && ev.target.closest("[data-x]"); if (t) choisir({ t: t.getAttribute("data-x"), i: +t.getAttribute("data-i") }); else if (choix && !window.Pave.ouvert()) { choix = null; dessin(); ligne(); } });
      svg.addEventListener("keydown", function (ev) { if (ev.key !== "Enter" && ev.key !== " ") return; var t = ev.target.closest && ev.target.closest("[data-x]"); if (!t) return; ev.preventDefault(); choix = { t: t.getAttribute("data-x"), i: +t.getAttribute("data-i") }; message = ""; dessin(); ligne(); });
      // Le point jaune se tire : pas de 5 mm, aligné sur les autres points.
      var h = bloc.querySelector(".poignee-coin"), tire = null;
      h.addEventListener("pointerdown", function (ev) { tire = C.mm.map(function (q) { return q.slice(); }); h.setPointerCapture(ev.pointerId); ev.preventDefault(); });
      h.addEventListener("pointermove", function (ev) {
        if (!tire) return; var p = ou(ev), x = p[0] / ech + coin[0], y = C.H - (p[1] / ech + coin[1]), pas = 5; if (C.V.miroir) x = C.W - x;
        x = Math.round(x / pas) * pas; y = Math.round(y / pas) * pas; C.mm.forEach(function (q, i) { if (i === choix.i) return; if (Math.abs(q[0] - x) < 9 / ech) x = q[0]; if (Math.abs(q[1] - y) < 9 / ech) y = q[1]; });
        tire[choix.i] = [x, y]; if (A.contourSimple(tire)) { h.classList.remove("non"); montrer(tire); } else h.classList.add("non");
        h.style.left = p[0] - 24 + "px"; h.style.top = p[1] - 24 + "px"; tire.bouge = true;
      });
      function montrer(mm) { var g = svg.querySelector("#fantome") || svg.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "polygon")); g.id = "fantome"; g.setAttribute("points", mm.map(function (q) { return E2(q).join(); }).join(" ")); g.setAttribute("fill", "rgba(255,201,60,.25)"); g.setAttribute("stroke", "#E8A400"); g.setAttribute("stroke-width", 2.5 / ech); g.setAttribute("pointer-events", "none"); }
      function lacher(ev) {
        if (!tire) return; var mm = tire; tire = null; h.classList.remove("non"); if (!mm.bouge || ev.type === "pointercancel") { dessin(); return; }
        delete mm.bouge; var opp = C.propre && C.autre ? C.autre.map(function (z) { return [z[0] * C.W, z[1] * C.H]; }) : null, r = ecrire(pr(), C, mm, opp);
        if (r.erreur) { message = r.erreur; dessin(); ligne(); } else changer(r.pr, r.perdus.join(" "));
      }
      h.addEventListener("pointerup", lacher); h.addEventListener("pointercancel", lacher);
    }
    window.addEventListener("resize", function () { if (svg && svg.isConnected) dessin(); });
    window.addEventListener("feuille", function () { if (svg && svg.isConnected && bloc.classList.contains("saisie")) dessin(); });
    return { maj: maj, montrer: function (v) { vue = v; choix = null; maj(); }, reculer: function () { if (!grand) return false; action("grand"); return true; } };
  }

  window.Plan2D = { VUES: VUES, vuesDe: vuesDe, contourDe: contourDe, regler: regler, proposer: proposer, nommer: nommer, mesure: mesure, references: references, effets: effets, creer: creer };
})();
