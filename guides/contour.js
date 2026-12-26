/*
 * « Toucher les murs » : avant de filmer, on plaque l'écran du téléphone contre chaque mur (la caméra regarde la pièce)
 * et on note une touche. ARCore donne où est le téléphone et vers où il regarde : chaque touche est un point du mur et
 * la direction de ce mur. Ce fichier en tire le contour des pièces, plus fiable que la forme devinée dans le nuage de
 * points (meubles, matériaux et pertes de repère n'y touchent pas).
 *
 * Entrée : scan.murs = une liste par pièce, dans l'ordre des touches : { p: [est, nord, haut] m, n: [est, nord] vers la
 * pièce }. Repère de calcul, celui de batir.js : centimètres, X = est, Y = -nord.
 *
 * Règles : des touches de suite de même direction et sur la même droite font un mur ; retoucher le premier mur à la fin
 * mesure la dérive, répartie sur toutes les touches
 * (le premier seul : face à ce mur ; les deux premiers : dans tous les sens) ; deux murs de suite se coupent en un coin ; parallèles, c'est un
 * décroché, fermé à angle droit ; les murs de deux pièces voisines, face à face, deviennent une seule cloison.
 */
"use strict";
(function () {
  var MEME_ANGLE = Math.cos(35 * Math.PI / 180), MEME_DROITE = 30, ECART_MAX = 45;
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1]; }
  function unit(v) { var L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; }
  function moyenne(l, f) { var x = 0, y = 0; l.forEach(function (e) { var v = f(e); x += v[0]; y += v[1]; }); return [x / l.length, y / l.length]; }
  function mediane(l) { l = l.slice().sort(function (a, b) { return a - b; }); return l.length ? l[l.length >> 1] : 0; }
  function Ba() { return window.Batir; }

  function lire(touches) {
    return touches.map(function (t) { return { q: [t.p[0] * 100, -t.p[1] * 100], z: t.p[2] * 100, n: unit([t.n[0], -t.n[1]]) }; });
  }
  function centre(w) { return moyenne(w, function (t) { return t.q; }); }
  function normale(w) { return unit(moyenne(w, function (t) { return t.n; })); }
  function meme(w, t) { var n = normale(w), c = centre(w); return dot(n, t.n) > MEME_ANGLE && Math.abs(dot([t.q[0] - c[0], t.q[1] - c[1]], n)) < MEME_DROITE; }
  function grouper(T) {
    var W = [];
    T.forEach(function (t) { var w = W[W.length - 1]; if (w && meme(w, t)) w.push(t); else W.push([t]); });
    return W;
  }
  // La droite d'un mur. Plusieurs touches écartées : leurs positions disent la direction mieux que la boussole d'une
  // seule ; si elles la contredisent de plus de 12°, on garde la direction du téléphone.
  function droite(w) {
    var c = centre(w), n = normale(w), sxx = 0, syy = 0, sxy = 0, t0 = Infinity, t1 = -Infinity, axe = [-n[1], n[0]];
    w.forEach(function (t) { var x = t.q[0] - c[0], y = t.q[1] - c[1], a = x * axe[0] + y * axe[1]; sxx += x * x; syy += y * y; sxy += x * y; t0 = Math.min(t0, a); t1 = Math.max(t1, a); });
    if (w.length > 1 && t1 - t0 >= 60) {
      var ang = 0.5 * Math.atan2(2 * sxy, sxx - syy), m = [-Math.sin(ang), Math.cos(ang)];
      if (dot(m, n) < 0) m = [-m[0], -m[1]];
      if (dot(m, n) > Math.cos(12 * Math.PI / 180)) n = m;
    }
    return { nx: n[0], ny: n[1], r: c[0] * n[0] + c[1] * n[1], w: w };
  }
  function croiser(a, b) { var d = a.nx * b.ny - a.ny * b.nx; return Math.abs(d) < 0.34 ? null : [(a.r * b.ny - b.r * a.ny) / d, (a.nx * b.r - b.nx * a.r) / d]; }
  function seCoupent(a, b, c, d) {
    function o(p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); }
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  }
  function croisement(C) {
    var n = C.length;
    for (var i = 0; i < n; i++) for (var j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (seCoupent(C[i], C[(i + 1) % n], C[j], C[(j + 1) % n])) return true; }
    return false;
  }

  // Toutes les touches d'un même mur ensemble, quel que soit le moment où on les a prises.
  function regrouper(T) {
    var W = [];
    T.forEach(function (t) { var w = W.filter(function (w) { return meme(w, t); })[0]; if (w) w.push(t); else W.push([t]); });
    return W;
  }
  function angle(a, b) { return Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * 180 / Math.PI; }
  // Les coins à partir des murs, dans l'ordre du tour.
  function fermer(W) {
    if (W.length < 3) return null;
    var L = W.map(droite), coins = [], cotes = [], n = L.length;
    for (var i = 0; i < n; i++) {
      var a = L[(i + n - 1) % n], b = L[i], P = croiser(a, b);
      if (P) { coins.push(P); cotes.push(b); continue; }
      // deux murs parallèles de suite : un décroché entre la dernière touche de l'un et la première de l'autre
      var p = a.w[a.w.length - 1].q, q = b.w[0].q, ax = [-a.ny, a.nx], m = (dot(p, ax) + dot(q, ax)) / 2;
      var sur = function (l) { var x = [-a.ny, a.nx], ecart = l.r - (x[0] * m * l.nx + x[1] * m * l.ny), k = dot(a.w[0].n, [l.nx, l.ny]) || 1; return [x[0] * m + a.nx * ecart / k, x[1] * m + a.ny * ecart / k]; };
      coins.push(sur(a)); cotes.push(null); coins.push(sur(b)); cotes.push(b);
    }
    // le sens des contours de batir.js (aire positive)
    if (Ba().aire(coins) < 0) { coins.reverse(); cotes.reverse(); cotes.push(cotes.shift()); }
    if (croisement(coins) || Math.abs(Ba().aire(coins)) < 3000 || Math.abs(tours(coins)) !== 1) return null;
    return { coins: coins, cotes: cotes };
  }
  // Combien de tours fait le contour : un seul pour une pièce (deux quand les mêmes murs sont parcourus deux fois).
  function tours(C) {
    var E = [], s = 0;
    C.forEach(function (a, i) { var b = C[(i + 1) % C.length], v = [b[0] - a[0], b[1] - a[1]]; if (Math.hypot(v[0], v[1]) > 1) E.push(v); });
    E.forEach(function (a, i) { var b = E[(i + 1) % E.length]; s += Math.atan2(a[0] * b[1] - a[1] * b[0], dot(a, b)); });
    return Math.round(s / (2 * Math.PI));
  }

  // Sans les touches très loin de toutes les autres : le téléphone a perdu ses repères un instant, ou un appui par mégarde…
  // ou une grande pièce, touchée au milieu de chaque mur (piece fait le tri).
  function sansAberrantes(T) {
    if (T.length < 6) return T;
    return T.filter(function (t) { return T.some(function (u) { return u !== t && Math.hypot(u.q[0] - t.q[0], u.q[1] - t.q[1]) < 350; }); });
  }
  // Chaque long côté du contour porte-t-il une touche, tournée vers la pièce ? Un mètre de mur que personne n'a touché
  // vient d'une touche de trop (il y mène) ou d'une touche en moins (il ferme le trou).
  function appuye(R, T) {
    return !R.erreur && R.coins.every(function (_, i) {
      var c = cote(R, i); if (c.L < 100) return true;
      return T.some(function (t) { var a = dot([t.q[0] - c.a[0], t.q[1] - c.a[1]], c.u); return dot(t.n, c.n) > 0.9 && Math.abs(dot(t.q, c.n) - c.r) < 30 && a > -20 && a < c.L + 20; });
    });
  }

  // Une vraie pièce a des décrochés, des tableaux de fenêtre, des pans de biais : des murs courts, parfois avec une
  // seule touche. On suit alors le tour dans l'ordre des touches. Dans un coin, une touche sur chaque mur, l'une après
  // l'autre : les deux murs s'y coupent. Les angles mesurés sont gardés ; seul un mur à moins de 10° de l'équerre de la
  // pièce y est ramené. Entre deux murs presque parallèles de suite, un retour d'équerre.
  function tour_(T) {
    var cs = 0, sn = 0;
    T.forEach(function (t) { var a = 4 * Math.atan2(t.n[1], t.n[0]); cs += Math.cos(a); sn += Math.sin(a); });
    var f = Math.atan2(sn, cs) / 4;
    var W = [];
    T.forEach(function (t) {
      var w = W[W.length - 1];
      if (w) {
        var n = normale(w), c = centre(w), d = Math.abs(dot([t.q[0] - c[0], t.q[1] - c[1]], n));
        if (dot(n, t.n) > Math.cos(30 * Math.PI / 180) && d < 18) { w.push(t); return; }
      }
      W.push([t]);
    });
    if (W.length > 3 && meme(W[0], W[W.length - 1][0])) W[0] = W.pop().concat(W[0]);
    function mur(w) {
      var l = droite(w), a = Math.atan2(l.ny, l.nx), q = f + Math.round((a - f) / (Math.PI / 2)) * Math.PI / 2;
      if (Math.abs(a - q) < 10 * Math.PI / 180) { l.nx = Math.cos(q); l.ny = Math.sin(q); var c = centre(w); l.r = c[0] * l.nx + c[1] * l.ny; }
      return l;
    }
    function sur(l, q) { var k = q[0] * l.nx + q[1] * l.ny - l.r; return [q[0] - k * l.nx, q[1] - k * l.ny]; }
    function contourDe(W) {
      var L = W.map(mur), C = [];
      L.forEach(function (b, i) {
        var a = L[(i + L.length - 1) % L.length], p = a.w[a.w.length - 1].q, q = b.w[0].q, P = croiser(a, b);
        // le coin est là où les deux murs se coupent, s'ils le font près des deux touches
        // (pas de pointe : deux murs qui feraient un angle de moins de 55° sont reliés d'une touche à l'autre)
        if (P && dot([a.nx, a.ny], [b.nx, b.ny]) < Math.cos(125 * Math.PI / 180)) { C.push(sur(a, p), sur(b, q)); return; }
        if (P && Math.min(Math.hypot(P[0] - p[0], P[1] - p[1]), Math.hypot(P[0] - q[0], P[1] - q[1])) < 120) { C.push(P); return; }
        var m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], u = sur(a, m); C.push(u, sur(b, u));
      });
      return C.filter(function (q, i) { var p = C[(i + C.length - 1) % C.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 3; });
    }
    function croisements(C) {
      var n = C.length, k = 0;
      for (var i = 0; i < n; i++) for (var j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (seCoupent(C[i], C[(i + 1) % n], C[j], C[(j + 1) % n])) k++; }
      return k;
    }
    // des côtés se croisent : on retire, un par un, le mur le moins appuyé dont le retrait arrange le plus
    var C = contourDe(W);
    for (var essai = 0; essai < 14 && W.length > 4 && croisements(C); essai++) {
      var mieux = null;
      W.forEach(function (w, i) {
        var X = W.slice(); X.splice(i, 1); var D = contourDe(X), note = croisements(D) * 10 + w.length;
        if (!mieux || note < mieux.note) mieux = { note: note, W: X, C: D };
      });
      W = mieux.W; C = mieux.C;
    }
    if (W.length < 3 || C.length < 3 || croisements(C)) return null;
    if (Ba().aire(C) < 0) C.reverse();
    if (Math.abs(Ba().aire(C)) < 3000 || Math.abs(tours(C)) !== 1) return null;
    return { coins: C, cotes: C.map(function () { return null; }) };
  }

  // Les touches font-elles un seul tour, dans l'ordre ? Le chemin de l'une à l'autre n'est alors guère plus long que
  // le tour de la pièce (l'enveloppe des points) ; les murs puis les coins le parcourent deux fois.
  function unSeulTour(T) {
    function long(P) { return P.reduce(function (s, a, i) { var b = P[(i + 1) % P.length]; return s + Math.hypot(a[0] - b[0], a[1] - b[1]); }, 0); }
    var P = T.map(function (t) { return t.q; }), Q = P.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function demi(l) { var h = []; l.forEach(function (q) { while (h.length > 1) { var a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break; h.pop(); } h.push(q); }); h.pop(); return h; }
    return long(P) < 1.6 * long(demi(Q).concat(demi(Q.slice().reverse())));
  }

  // Une pointe n'existe pas dans une maison : un coin de moins de 50° vient d'une touche de travers ou d'un repère qui
  // a glissé. On l'enlève, la plus aiguë d'abord, tant qu'il reste une pièce.
  function sansPointes(C) {
    C = C.slice();
    for (var tour = 0; tour < 12 && C.length > 4; tour++) {
      var pire = -1, mini = 50;
      C.forEach(function (q, i) {
        var a = C[(i + C.length - 1) % C.length], b = C[(i + 1) % C.length], u = [a[0] - q[0], a[1] - q[1]], v = [b[0] - q[0], b[1] - q[1]];
        var ang = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], dot(u, v))) * 180 / Math.PI;
        if (ang < mini) { mini = ang; pire = i; }
      });
      if (pire < 0) break;
      C.splice(pire, 1);
    }
    return C;
  }

  // Une pièce : { coins, cotes (la droite de chaque côté, null pour un décroché), derive (cm, ou -1), z, remis (les
  // touches ont dû être remises dans l'ordre) } ou { erreur }.
  function piece(touches) {
    var T = lire(touches), sans = sansAberrantes(T); if (sans.length === T.length) return calculer(T);
    // Des touches isolées : de trop, ou celles d'une grande pièce ? On essaie sans elles, sans chacune, puis avec toutes :
    // le premier contour dont chaque mur est touché est le bon. À défaut, sans elles.
    var seules = T.filter(function (t) { return sans.indexOf(t) < 0; }), S = null;
    var essais = [sans].concat(seules.map(function (t) { return T.filter(function (u) { return u !== t; }); }), [T]);
    for (var i = 0; i < essais.length; i++) { var R = calculer(essais[i].map(copie)); if (appuye(R, essais[i])) return R; S = S || R; }
    return S;
  }
  function copie(t) { return { q: t.q.slice(), z: t.z, n: t.n }; }
  function calculer(T) {
    var lues = T.map(copie), derive = -1;
    var brut = T.map(copie);
    var W = grouper(T);
    // les premiers murs retouchés à la fin (un ou deux) : de combien la mesure a-t-elle glissé ? Un seul ne le dit que
    // face à lui ; avec le deuxième, dans les deux sens.
    var k = W.length >= 5 && meme(W[0], W[W.length - 2][0]) && meme(W[1], W[W.length - 1][0]) ? 2 : W.length > 3 && meme(W[0], W[W.length - 1][0]) ? 1 : 0;
    if (k) {
      var fin = W.splice(W.length - k, k), N = T.length - fin.reduce(function (s, w) { return s + w.length; }, 0);
      var a11 = 0.001, a22 = 0.001, a12 = 0, b1 = 0, b2 = 0;
      fin.forEach(function (w, j) {
        var n0 = normale(W[j]), c0 = centre(W[j]);
        w.forEach(function (t) { var e = dot([t.q[0] - c0[0], t.q[1] - c0[1]], n0); a11 += n0[0] * n0[0]; a22 += n0[1] * n0[1]; a12 += n0[0] * n0[1]; b1 += n0[0] * e; b2 += n0[1] * e; });
      });
      var det = a11 * a22 - a12 * a12, v = [(a22 * b1 - a12 * b2) / det, (a11 * b2 - a12 * b1) / det];
      derive = Math.hypot(v[0], v[1]);
      if (derive < 60) {
        T.forEach(function (t, i) { var f = Math.min(1, i / N); t.q = [t.q[0] - v[0] * f, t.q[1] - v[1] * f]; });
        fin.forEach(function (w, j) { w.forEach(function (t) { W[j].push(t); }); });
      }
    }
    var R = fermer(W), remis = false;
    var suivi = unSeulTour(lues);
    // beaucoup de murs, ou un tour qui ne se ferme pas : des décrochés et des pans, suivis touche après touche
    if (suivi && (!R || R.coins.length > 8)) { var S = tour_(lues); if (S) { R = S; derive = -1; } }
    else if (!suivi && R && R.coins.length > 8) R = null;
    if (!R) {   // pas dans l'ordre d'un tour : les murs sont rangés en tournant autour du milieu de la pièce
      var G = regrouper(brut), c = moyenne(G, centre);
      G.sort(function (a, b) { var p = centre(a), q = centre(b); return Math.atan2(p[1] - c[1], p[0] - c[0]) - Math.atan2(q[1] - c[1], q[0] - c[0]); });
      R = fermer(G); remis = !!R; derive = -1;
    }
    if (!R) return { erreur: regrouper(brut).length < 3 ? "Il faut au moins trois murs touchés dans chaque pièce." : "Je n'arrive pas à fermer la pièce avec ces touches : il manque sans doute un mur." };
    var net = sansPointes(R.coins); if (net.length !== R.coins.length) { R = { coins: net, cotes: net.map(function () { return null; }) }; }
    return { coins: R.coins, cotes: R.cotes, derive: derive, remis: remis, z: mediane(T.map(function (t) { return t.z; })) };
  }

  // Les touches vues de dessus, pour comprendre quand le contour ne se ferme pas : un point par touche, son numéro, et
  // un trait vers la pièce.
  function dessin(touches) {
    var T = lire(touches), x = T.map(function (t) { return t.q[0]; }), y = T.map(function (t) { return t.q[1]; });
    var x0 = Math.min.apply(null, x) - 60, y0 = Math.min.apply(null, y) - 60, W = Math.max.apply(null, x) + 60 - x0, H = Math.max.apply(null, y) + 60 - y0, e = Math.max(W, H) / 300;
    var s = '<svg style="display:block;max-width:100%;margin:6px auto" width="' + Math.round(W / e) + '" height="' + Math.round(H / e) + '" viewBox="' + [x0, y0, W, H].map(Math.round).join(" ") + '">';
    T.forEach(function (t, i) {
      var a = t.q.map(Math.round);
      s += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + Math.round(a[0] + t.n[0] * 18 * e) + '" y2="' + Math.round(a[1] + t.n[1] * 18 * e) + '" stroke="#E3A600" stroke-width="' + 3 * e + '"/><circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + 4 * e + '" fill="var(--texte)"/>';
      s += '<text x="' + Math.round(a[0] - t.n[0] * 12 * e) + '" y="' + Math.round(a[1] - t.n[1] * 12 * e + 4 * e) + '" text-anchor="middle" font-size="' + 11 * e + '" fill="var(--texte)">' + (i + 1) + "</text>";
    });
    var liste = T.map(function (t, i) { return (i + 1) + ": " + Math.round(t.q[0] - x0) + "," + Math.round(t.q[1] - y0) + "," + Math.round(Math.atan2(t.n[1], t.n[0]) * 180 / Math.PI); }).join(" · ");
    return s + "</svg>" + '<p class="note" style="font-size:11px">' + liste + "</p>";
  }

  // Un côté d'une pièce comme droite : normale vers la pièce, position.
  function cote(R, i) {
    var a = R.coins[i], b = R.coins[(i + 1) % R.coins.length], u = unit([b[0] - a[0], b[1] - a[1]]), n = [-u[1], u[0]];
    if (!Ba().dansPoly(R.coins, (a[0] + b[0]) / 2 + n[0] * 3, (a[1] + b[1]) / 2 + n[1] * 3)) n = [-n[0], -n[1]];
    return { a: a, b: b, u: u, n: n, r: dot(a, n), L: Math.hypot(b[0] - a[0], b[1] - a[1]) };
  }

  // Les pièces d'un niveau -> ce que marche.js attend de batir.js : { pieces: [{ coins, lignes, ouvertures }], lignes }.
  function assembler(P) {
    var E = [];
    P.forEach(function (R, ir) { R.coins.forEach(function (_, i) { var c = cote(R, i); c.ir = ir; c.i = i; c.g = E.length; E.push(c); }); });
    function racine(i) { while (E[i].g !== i) i = E[i].g = E[E[i].g].g; return i; }
    // deux côtés de pièces différentes, face à face et proches : les deux faces d'une même cloison
    E.forEach(function (a, i) {
      E.forEach(function (b, j) {
        if (j <= i || a.ir === b.ir || dot(a.n, b.n) > -0.94) return;
        var d = -(dot([(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2], a.n) - a.r);   // derrière moi : positif
        if (d < -20 || d > ECART_MAX) return;
        var t0 = dot(a.a, a.u), t1 = dot(a.b, a.u), s0 = dot(b.a, a.u), s1 = dot(b.b, a.u);
        if (Math.min(Math.max(t0, t1), Math.max(s0, s1)) - Math.max(Math.min(t0, t1), Math.min(s0, s1)) < 30) return;
        E[racine(j)].g = racine(i);
      });
    });
    var groupes = {};
    E.forEach(function (e, i) { (groupes[racine(i)] = groupes[racine(i)] || []).push(e); });
    var lignes = [];
    Object.keys(groupes).forEach(function (k) {
      var G = groupes[k], ref = G[0].n, moi = [], face = [];
      var poids = 0, nx = 0, ny = 0;
      G.forEach(function (e) { var s = dot(e.n, ref) > 0 ? 1 : -1; nx += e.n[0] * s * e.L; ny += e.n[1] * s * e.L; });
      var n = unit([nx, ny]);
      G.forEach(function (e) { var r = dot([(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2], n); (dot(e.n, ref) > 0 ? moi : face).push(r); poids += e.L; });
      var moy = function (l) { return l.reduce(function (s, v) { return s + v; }, 0) / l.length; };
      var ep = 0, r;
      if (face.length) { ep = Math.max(7, moy(moi) - moy(face)); r = (moy(moi) + moy(face)) / 2; } else r = moy(moi);
      var il = lignes.length;
      lignes.push({ ux: -n[1], uy: n[0], nx: n[0], ny: n[1], r: r, ep: face.length ? Math.round(ep) : 0 });
      G.forEach(function (e) { e.il = il; });
    });
    // chaque contour repasse par ses droites (l'axe pour une cloison, la face pour un mur vu d'un seul côté)
    var pieces = P.map(function (R, ir) {
      var cs = E.filter(function (e) { return e.ir === ir; }), n = cs.length;
      var coins = R.coins.map(function (q, i) {
        var a = lignes[cs[(i + n - 1) % n].il], b = lignes[cs[i].il], X = croiser(a, b);
        return X && Math.hypot(X[0] - q[0], X[1] - q[1]) < 80 ? X : q;
      });
      return { coins: coins, lignes: cs.map(function (e) { return e.il; }), ouvertures: [] };
    });
    return { pieces: pieces, lignes: lignes };
  }

  // Poser une ouverture (son milieu P) sur le côté de pièce le plus proche. Rend false s'il n'y en a pas à 40 cm.
  function accrocher(pieces, o) {
    var best = null;
    pieces.forEach(function (R) {
      R.coins.forEach(function (_, i) {
        var c = cote(R, i), t = dot([o.P[0] - c.a[0], o.P[1] - c.a[1]], c.u), d = Math.abs(dot(o.P, c.n) - c.r);
        if (t < 5 || t > c.L - 5 || d > 40) return;
        if (!best || d < best.d) best = { d: d, R: R, i: i, t: t, c: c };
      });
    });
    if (!best) return false;
    var larg = Math.min(o.larg, best.c.L - 4), x0 = Math.max(2, Math.min(best.c.L - larg - 2, best.t - larg / 2));
    var P = [best.c.a[0] + best.c.u[0] * (x0 + larg / 2), best.c.a[1] + best.c.u[1] * (x0 + larg / 2)];
    best.R.ouvertures.push({ cote: best.i, ligne: best.R.lignes ? best.R.lignes[best.i] : -1, x0: x0, larg: larg, type: o.type, allege: o.allege || 0, haut: o.haut || 0, P: P });
    return true;
  }
  function deja(pieces, P) { return pieces.some(function (R) { return R.ouvertures.some(function (o) { return Math.hypot(o.P[0] - P[0], o.P[1] - P[1]) < 60; }); }); }
  // Les portes et fenêtres : celles que le calcul voit dans les mesures, posées sur les murs touchés ; puis, là où le
  // trajet filmé traverse un mur touché, un passage est une porte.
  function percer(pieces, vues, chemin) {
    vues.forEach(function (o) { if (!deja(pieces, o.P)) accrocher(pieces, o); });
    for (var k = 1; k < chemin.length; k++) {
      var p = chemin[k - 1], q = chemin[k];
      pieces.forEach(function (R) {
        R.coins.forEach(function (a, i) {
          var b = R.coins[(i + 1) % R.coins.length];
          if (!seCoupent(p, q, a, b)) return;
          var c = cote(R, i), d1 = dot(p, c.n) - c.r, d2 = dot(q, c.n) - c.r, f = d1 / (d1 - d2 || 1);
          // un vrai passage : le trajet s'éloigne d'au moins 35 cm de part et d'autre. En longeant un mur pour le
          // toucher, il le frôle et le chevauche sans le traverser.
          var loin = function (depart, pas, cote_) { for (var j = depart, m = 0; j >= 0 && j < chemin.length && m < 15; j += pas, m++) if ((dot(chemin[j], c.n) - c.r) * cote_ > 35) return true; return false; };
          var sg = d1 < d2 ? -1 : 1;
          if (!loin(k - 1, -1, sg) || !loin(k, 1, -sg)) return;
          var P = [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])];
          if (!deja(pieces, P)) accrocher(pieces, { P: P, larg: 83, type: "porte", haut: 204 });
        });
      });
    }
  }

  // Tout le logement : G (ce que batir.js a trouvé, ou null) reprend les pièces touchées à la place des siennes.
  function logement(G, murs, D) {
    var P = [];
    for (var i = 0; i < murs.length; i++) {
      var R = piece(murs[i]); if (R.erreur) return { erreur: (murs.length > 1 ? "Pièce touchée n° " + (i + 1) + " : " : "") + R.erreur };
      P.push(R);
    }
    var base = G && G.niveaux.length ? G.niveaux : [{ z: D.chemin[0][2] - 145, H: 250, hauteurMesuree: false, pieces: [] }];
    var par = base.map(function () { return []; });
    P.forEach(function (R) {
      var best = 0; base.forEach(function (N, k) { if (Math.abs(R.z - 120 - N.z) < Math.abs(R.z - 120 - base[best].z)) best = k; });
      par[best].push(R);
    });
    // un niveau sans pièce touchée reste, vide : sans lui, celui du dessus prendrait son rang, donc son étage sur le plan
    var niveaux = [];
    base.forEach(function (N, k) {
      var A = assembler(par[k]), vues = [];
      (N.pieces || []).forEach(function (R) { (R.ouvertures || []).forEach(function (o) { if (!o.pied) vues.push(o); }); });
      percer(A.pieces, vues, D.chemin.filter(function (q) { return q[2] > N.z + 40 && q[2] < N.z + 240; }));
      niveaux.push({ z: N.z, H: N.H, hauteurMesuree: N.hauteurMesuree, lignes: A.lignes, pieces: A.pieces, carte: N.carte });
    });
    return { remis: P.some(function (R) { return R.remis; }), niveaux: niveaux, escaliers: (G && G.escaliers || []).filter(function (e) { return par[e.du].length && par[e.du + 1] && par[e.du + 1].length; }) };
  }

  // Une pièce seule : le même retour que Batir.piece (coins, ouvertures). R : ce que Batir.piece a trouvé, ou null.
  function seule(R, murs, D) {
    var C = piece(murs[0]); if (C.erreur) return C;
    var une = { coins: C.coins, ouvertures: [] };
    percer([une], R && R.ouvertures || [], []);
    var z = R ? R.z : D.chemin[0][2] - 145;
    return { z: z, coins: C.coins, ouvertures: une.ouvertures, H: R ? R.H : 250, hauteurMesuree: !!(R && R.hauteurMesuree), derive: C.derive };
  }

  window.Contour = { sansPointes: sansPointes, dessin: dessin, piece: piece, assembler: assembler, logement: logement, seule: seule };
})();
