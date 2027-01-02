// La page de dessin : chaque face se dessine au doigt sur un volume de référence, à plat ou directement sur l'image 3D.
// Le trait reste comme la main l'a fait : il n'est lu et mis au propre que par « Générer » (demande de Nico, 31/12/2026).
// Trois niveaux, gardés avec le projet : les traits d'origine (pr.traits, pr.traitsVues, pr.traitsOrigine), la forme
// comprise (pr.dessin, pr.profil, pr.profilG, pr.dessus, pr.dessous) et le meuble (atelier.js, genDessin).
// Dessin.construire, .ouvrir, .lire… : le calcul, sans écran (outils/tests-calculs/dessin.test.js). Dessin.creer : la page.
"use strict";
(function () {
  var A = window.Atelier;
  var ORDRE = ["face", "droite", "gauche", "dessus", "dessous", "arriere"];
  var CLES = { droite: "profil", gauche: "profilG", dessus: "dessus", dessous: "dessous", arriere: "arriere" };
  var OPPOSE = { face: "arriere", droite: "gauche", gauche: "droite", dessus: "dessous", dessous: "dessus", arriere: "face" };
  var AXES = { face: ["L", "H"], droite: ["P", "H"], gauche: ["P", "H"], dessus: ["L", "P"], dessous: ["L", "P"], arriere: ["L", "H"] };
  var LA = { face: "la face", droite: "le côté droit", gauche: "le côté gauche", dessus: "le dessus", dessous: "le dessous", arriere: "l'arrière" };
  // Qui donne quelle cote : la première vue dessinée de la liste.
  var DONNE = { L: ["face", "dessus", "dessous", "arriere"], H: ["face", "droite", "gauche", "arriere"], P: ["droite", "gauche", "dessus", "dessous"] };
  // Une tranche du meuble se dessine à part : un niveau (« N1 », entre deux hauteurs) se voit de dessus, une colonne (« C1 », entre deux
  // largeurs) se voit du côté droit. V.t[clé] = { a, b (de 0 à 1), vide }. Son trait dit où est le meuble, ou ce qui reste vide.
  function zone(k) { return /^[NC]\d+$/.test(k); }
  function base(k) { return k.charAt(0) === "N" ? "dessus" : k.charAt(0) === "C" ? "droite" : k; }
  function axesVue(k) { return AXES[base(k)]; }
  var RECT = [[0, 0], [1, 0], [1, 1], [0, 1]];
  function copie(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function borne(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dix(v) { return Math.round(v / 10) * 10; }
  function limites(plateau) { return plateau ? { L: [200, 4500], H: [150, 2500], P: [100, 3500] } : { L: [200, 2500], H: [150, 2500], P: [100, 2500] }; }
  // Le côté gauche, le dessous et l'arrière sont vus en miroir : les ramener au repère du meuble (ou l'inverse).
  function enMiroir(k) { return k === "gauche" || k === "dessous" || k === "arriere"; }
  function miroir(k, c) { return enMiroir(k) ? c.map(function (p) { return [Math.round((1 - p[0]) * 1e4) / 1e4, p[1]]; }).reverse() : c; }

  // ------------------------------------------------------------ lire des traits (repère de la feuille : y vers le bas)
  function estNet(t) { return t.length > 3 && t.length < 60 && t[0][0] === t[t.length - 1][0] && t[0][1] === t[t.length - 1][1]; }   // un contour déjà mis au net : une ligne fermée
  function cadreDe(l) { var c = [1e9, 1e9, -1e9, -1e9]; l.forEach(function (t) { t.forEach(function (p) { c[0] = Math.min(c[0], p[0]); c[1] = Math.min(c[1], p[1]); c[2] = Math.max(c[2], p[0]); c[3] = Math.max(c[3], p[1]); }); }); return c; }
  function dense(t, pas) {
    var r = [t[0]];
    for (var i = 1; i < t.length; i++) { var a = t[i - 1], b = t[i], n = Math.min(400, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / pas)); for (var j = 1; j <= n; j++) r.push(j === n ? b : [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); }
    return r;
  }
  function fraction(c, p) { return [Math.round((p[0] - c[0]) / (c[2] - c[0]) * 1e4) / 1e4, Math.round((c[3] - p[1]) / (c[3] - c[1]) * 1e4) / 1e4]; }
  function estDroit(C) { return C.length === 4 && C.every(function (q) { return (q[0] < 0.001 || q[0] > 0.999) && (q[1] < 0.001 || q[1] > 0.999); }); }
  // ------------------------------------------------------------ les traits droits : lus exactement, sans rien redresser
  // Un trait droit a deux points. Un biais voulu reste un biais ; seuls les bouts qui se manquent de peu se rejoignent.
  function ecart(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function estTrace(t) { return t.length < 4 || estNet(t); }   // posé d'un point à l'autre, pas suivi par le doigt
  function morceaux(traits) { var r = []; traits.forEach(function (t) { if (estTrace(t)) for (var i = 0; i + 1 < t.length; i++) if (ecart(t[i], t[i + 1]) > 1e-6) r.push([t[i].slice(), t[i + 1].slice()]); }); return r; }
  // Le croisement de deux droites : [x, y, place sur ab, place sur cd], ou null si elles sont presque parallèles.
  function croise(a, b, c, d) {
    var u = [b[0] - a[0], b[1] - a[1]], w = [d[0] - c[0], d[1] - c[1]], n = u[0] * w[1] - u[1] * w[0]; if (Math.abs(n) < 0.02 * Math.hypot(u[0], u[1]) * Math.hypot(w[0], w[1])) return null;
    var t = ((c[0] - a[0]) * w[1] - (c[1] - a[1]) * w[0]) / n, s = ((c[0] - a[0]) * u[1] - (c[1] - a[1]) * u[0]) / n; return [a[0] + u[0] * t, a[1] + u[1] * t, t, s];
  }
  function dansContour(p, C) { var d = false; for (var i = 0, j = C.length - 1; i < C.length; j = i++) { var a = C[i], b = C[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }
  // S : des segments de la feuille ; jeu : l'écart toléré entre deux bouts, en part de la taille du dessin. Rend la même chose que lire(), ou null.
  // Moins d'un degré de travers, ce n'est pas un biais voulu ; de face et de côté, moins de deux (un montant se pose d'aplomb, un mur penche rarement plus).
  function aplomb(S, vue) {
    var m = vue === "face" || vue === "droite" || vue === "gauche" || vue === "arriere" ? 0.035 : 0.0175;
    S.forEach(function (s) { [0, 1].forEach(function (k) { var d = Math.abs(s[0][k] - s[1][k]); if (d && d < m * ecart(s[0], s[1])) s[0][k] = s[1][k] = (s[0][k] + s[1][k]) / 2; }); }); return S;
  }
  function lireDroits(S, libre, jeu, vue) {
    if (S.length < 3 || S.length > 160) return null; var c = cadreDe(S), T = Math.max(c[2] - c[0], c[3] - c[1]), tol = jeu * T; if (T < 0.02) return null;
    S = S.map(function (s) { return [s[0].slice(), s[1].slice()]; });
    if (!libre) aplomb(S, vue);
    // 1. Les bouts voisins se rejoignent, au croisement de leurs deux traits.
    var B = [], tas = []; S.forEach(function (s, i) { [0, 1].forEach(function (e) { B.push({ i: i, e: e, tol: Math.min(tol, 0.4 * ecart(s[0], s[1])) }); }); });
    B.forEach(function (x) {
      var p = S[x.i][x.e], bon = null, m = 1e9; tas.forEach(function (t) { if (t.some(function (y) { return y.i === x.i; })) return; var q = S[t[0].i][t[0].e], d = ecart(p, q); if (d <= Math.min(x.tol, t[0].tol) && d < m) { m = d; bon = t; } });
      if (bon) bon.push(x); else tas.push([x]);
    });
    tas.forEach(function (t) {
      if (t.length < 2) return; var p = null; for (var i = 1; i < t.length && !p; i++) { var a = S[t[0].i], b = S[t[i].i], x = croise(a[0], a[1], b[0], b[1]); if (x && ecart(x, a[t[0].e]) <= 2 * tol && ecart(x, b[t[i].e]) <= 2 * tol) p = [x[0], x[1]]; }
      if (!p) p = S[t[0].i][t[0].e].slice(); t.forEach(function (y) { S[y.i][y.e] = p.slice(); });
    });
    // 2. Un bout qui frôle un autre trait s'y pose, en gardant sa direction.
    tas.forEach(function (t) {
      var p = S[t[0].i][t[0].e], m = tol, bon = null; S.forEach(function (s, j) { if (t.some(function (y) { return y.i === j; })) return; var z = pres(p, s[0], s[1]), d = ecart(p, z); if (d < m) { m = d; bon = { j: j, z: [z[0], z[1]] }; } });
      if (!bon) return; var s = S[bon.j], a = S[t[0].i], x = t.length === 1 ? croise(a[0], a[1], s[0], s[1]) : null; x = x && ecart(x, p) <= 2 * tol && x[3] > -0.03 && x[3] < 1.03 ? [x[0], x[1]] : bon.z; t.forEach(function (y) { S[y.i][y.e] = x.slice(); });
    });
    // 3. Tous les croisements, et les bouts de traits entre deux croisements.
    var eps = 3e-4 * T, N = [], V = [], A1 = {}, src = {};
    function noeud(p) { for (var i = 0; i < N.length; i++) if (ecart(N[i], p) < eps) return i; N.push([p[0], p[1]]); V.push([]); return N.length - 1; }
    var suites = S.map(function (s, i) {
      var l = ecart(s[0], s[1]), t = [0, 1]; if (l < eps) return [];
      S.forEach(function (o2, j) { if (j === i) return; var x = croise(s[0], s[1], o2[0], o2[1]); if (x && x[2] > -eps / l && x[2] < 1 + eps / l && x[3] > -eps / ecart(o2[0], o2[1]) && x[3] < 1 + eps / ecart(o2[0], o2[1])) t.push(borne(x[2], 0, 1)); [0, 1].forEach(function (e) { var z = pres(o2[e], s[0], s[1]); if (ecart(z, o2[e]) < eps) t.push(z[2]); }); });
      var n = []; t.sort(function (a, b) { return a - b; }).forEach(function (k) { var q = noeud([s[0][0] + (s[1][0] - s[0][0]) * k, s[0][1] + (s[1][1] - s[0][1]) * k]); if (n[n.length - 1] !== q) n.push(q); }); return n;
    });
    function cle(a, b) { return a < b ? a + "-" + b : b + "-" + a; }
    suites.forEach(function (n, i) { for (var j = 0; j + 1 < n.length; j++) { var k = cle(n[j], n[j + 1]); if (A1[k]) continue; A1[k] = [n[j], n[j + 1]]; src[k] = i; V[n[j]].push(n[j + 1]); V[n[j + 1]].push(n[j]); } });
    // 4. Le tour : ce qui reste une fois les bouts libres retirés, suivi par l'extérieur.
    var W = V.map(function (v) { return v.slice(); }), file = []; W.forEach(function (v, i) { if (v.length === 1) file.push(i); });
    while (file.length) { var f = file.pop(); if (W[f].length !== 1) continue; var g = W[f][0]; W[f] = []; W[g] = W[g].filter(function (x) { return x !== f; }); if (W[g].length === 1) file.push(g); }
    var vus = {}, tour = null, grand = 0;
    W.forEach(function (v, i) {
      if (!v.length || vus[i]) return; var pile = [i], d = i; vus[i] = 1; while (pile.length) { var x = pile.pop(); if (N[x][0] < N[d][0] || N[x][0] === N[d][0] && N[x][1] < N[d][1]) d = x; W[x].forEach(function (y) { if (!vus[y]) { vus[y] = 1; pile.push(y); } }); }
      var l = [], cur = d, dos = Math.PI, prem = -1;
      for (var tr = 0; tr < 2000; tr++) {
        var best = -1, ang = 9; W[cur].forEach(function (y) { var a = Math.atan2(N[y][1] - N[cur][1], N[y][0] - N[cur][0]) - dos; while (a <= 1e-9) a += 2 * Math.PI; while (a > 2 * Math.PI + 1e-9) a -= 2 * Math.PI; if (a < ang) { ang = a; best = y; } });
        if (cur === d && best === prem) break; if (prem < 0) prem = best; l.push(cur); dos = Math.atan2(N[cur][1] - N[best][1], N[cur][0] - N[best][0]); cur = best;
      }
      if (l.length < 3 || l.some(function (x, j) { return l.indexOf(x) !== j; })) return; var s = Math.abs(A.aire2(l.map(function (x) { return N[x]; }))); if (s > grand) { grand = s; tour = l; }
    });
    if (!tour) return null; var bordure = {}; tour.forEach(function (x, i) { bordure[cle(x, tour[(i + 1) % tour.length])] = 1; });
    var P = tour.map(function (x) { return N[x]; }), C = P.filter(function (p, i) { var a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 0.002 * ecart(a, p) * ecart(p, b); }), k = cadreDe([C]), w = k[2] - k[0], h = k[3] - k[1];
    if (C.length < 3 || w < 0.02 * T || h < 0.02 * T) return null;
    // Trop de traits hors du tour : le contour voulu ne se ferme pas, ce n'est qu'une de ses cases.
    var dehors = 0, total = 0, dedans = {}; Object.keys(A1).forEach(function (q) { var a = N[A1[q][0]], b = N[A1[q][1]], l = ecart(a, b); total += l; if (bordure[q]) return; if (dansContour(milieu(a, b), C)) dedans[q] = 1; else dehors += l; });
    if (dehors > 0.12 * total) return null;
    // 5. Les étagères et les séparations : les traits du dedans, d'un bout à l'autre ; ce qui dépasse à peine est coupé.
    var int = [];
    suites.forEach(function (n, i) {
      var l = []; function finir() { while (l.length > 2 && V[l[0]].length === 1 && ecart(N[l[0]], N[l[1]]) < 0.045 * T) l.shift(); while (l.length > 2 && V[l[l.length - 1]].length === 1 && ecart(N[l[l.length - 1]], N[l[l.length - 2]]) < 0.045 * T) l.pop(); if (l.length > 1 && ecart(N[l[0]], N[l[l.length - 1]]) > 0.03 * T) int.push([l[0], l[l.length - 1]]); l = []; }
      for (var j = 0; j + 1 < n.length; j++) { var q = cle(n[j], n[j + 1]); if (dedans[q] && src[q] === i) { if (!l.length) l.push(n[j]); l.push(n[j + 1]); } else finir(); } finir();
    });
    // Un trait repris là où l'autre s'arrêtait, dans sa suite : un seul panneau.
    for (var i = 0; i < int.length; i++) for (var j = i + 1; j < int.length; j++) {
      var u = int[i], v = int[j], m = [0, 1].map(function (e) { return v.indexOf(u[e]); }), e = m[0] >= 0 ? 0 : m[1] >= 0 ? 1 : -1; if (e < 0 || V[u[e]].length > 3) continue;
      var a = N[u[1 - e]], b = N[u[e]], z = N[v[1 - m[e]]]; if (Math.abs((b[0] - a[0]) * (z[1] - b[1]) - (b[1] - a[1]) * (z[0] - b[0])) > 0.01 * ecart(a, b) * ecart(b, z)) continue;
      int[i] = [u[1 - e], v[1 - m[e]]]; int.splice(j, 1); i = -1; break;
    }
    var F0 = C.map(function (p) { return fraction(k, p); }); if (A.aire2(F0) < 0) F0.reverse(); if (!A.contourSimple(F0.map(function (p) { return [p[0] * 1000, p[1] * 1000]; }))) return null;
    return { ratio: w / h, contour: F0, segments: int.map(function (s) { return { a: fraction(k, N[s[0]]), b: fraction(k, N[s[1]]) }; }), droit: estDroit(F0), cadre: k, net: true, nets: int.length, exact: true };
  }
  // Un dessin où des traits droits se mêlent à des traits à main levée : chaque côté tracé droit reprend exactement sa droite.
  function poserDroits(f, S) {
    var k = f.cadre, T = Math.max(k[2] - k[0], k[3] - k[1]);
    function sur(p) { return [k[0] + p[0] * (k[2] - k[0]), k[3] - p[1] * (k[3] - k[1])]; }
    function sien(a, b) {   // le trait droit que ce côté suit
      var bon = null, m = 0.035 * T, l = ecart(a, b); S.forEach(function (s) { var x = Math.abs((b[0] - a[0]) * (s[1][1] - s[0][1]) - (b[1] - a[1]) * (s[1][0] - s[0][0])) / l / ecart(s[0], s[1]); if (x > 0.14) return; var z = milieu(a, b), y = milieu(s[0], s[1]), d = Math.max(Math.min(versSegment(z, s[0], s[1]), versSegment(y, a, b)), 0); if (d < m) { m = d; bon = s; } }); return bon;
    }
    var C = f.contour.map(sur), n = C.length, L = C.map(function (p, i) { return sien(p, C[(i + 1) % n]); }), pris = [];
    if (L.some(Boolean)) {
      var D = C.map(function (p, i) {
        var a = L[(i + n - 1) % n], b = L[i]; if (!a && !b) return p; L.forEach(function (s) { if (s && pris.indexOf(s) < 0) pris.push(s); });
        var x = croise.apply(null, (a || [C[(i + n - 1) % n], p]).concat(b || [p, C[(i + 1) % n]])); if (x && ecart(x, p) < 0.08 * T) return [x[0], x[1]];
        var s = b || a, d = [s[1][0] - s[0][0], s[1][1] - s[0][1]], l = d[0] * d[0] + d[1] * d[1], t = ((p[0] - s[0][0]) * d[0] + (p[1] - s[0][1]) * d[1]) / l; return [s[0][0] + d[0] * t, s[0][1] + d[1] * t];
      }), k2 = cadreDe([D]), F1 = D.map(function (p) { return fraction(k2, p); });
      if (A.contourSimple(F1.map(function (p) { return [p[0] * 1000, p[1] * 1000]; })) && A.aire2(F1) * A.aire2(f.contour) > 0) { var s2 = f.segments.map(function (s) { return { a: sur(s.a), b: sur(s.b), s: s }; }); f.contour = F1; f.cadre = k2; f.ratio = (k2[2] - k2[0]) / (k2[3] - k2[1]); f.segments = s2.map(function (s) { return Object.assign({}, s.s, { a: fraction(k2, s.a), b: fraction(k2, s.b) }); }); k = k2; }
    }
    var nets = [], mains = []; f.segments.forEach(function (s) { var t = sien(sur(s.a), sur(s.b)); if (!t) { mains.push(s); return; } if (pris.indexOf(t) >= 0) return; pris.push(t); nets.push({ a: fraction(k, t[0]), b: fraction(k, t[1]) }); });
    f.segments = nets.concat(mains); f.nets = nets.length; return f;
  }
  // Rend { ratio, contour, segments, droit, cadre (dans la feuille), ferme, ouvert } ou null.
  function lire(traits, libre, vue) {
    traits = (traits || []).filter(function (t) { return t.length > 1; }); if (!traits.length) return null;
    var c = cadreDe(traits), W = c[2] - c[0], H = c[3] - c[1], T = Math.max(W, H); if (T < 0.02) return null;
    var traces = traits.every(estTrace), aussi = traits.some(function (t) { return t.length < 4; });
    function exact() { var S = morceaux(traits); return lireDroits(S, libre, 0.02, vue) || lireDroits(S, libre, 0.045, vue); }
    if (traces && !traits.some(estNet)) { var x = exact(); if (x) return x; }
    // Une vue très étroite (un côté de 30 cm sur 2 m) est élargie pour être lue, puis remise à sa taille.
    var ex = W < 0.5 * H ? Math.min(4, 0.8 * H / Math.max(W, 1e-6)) : 1, ey = H < 0.5 * W ? Math.min(4, 0.8 * W / Math.max(H, 1e-6)) : 1, e = 400 / Math.max(W * ex, H * ey);
    var f = A.lireDessin(traits.map(function (t) { return dense(t, T / 80).map(function (p) { return [(p[0] - c[0]) * e * ex, (p[1] - c[1]) * e * ey]; }); }), false, { libre: libre, vue: vue });
    if (f) { f.ratio = f.ratio * ey / ex; f.cadre = [f.cadre[0] / e / ex + c[0], f.cadre[1] / e / ey + c[1], f.cadre[2] / e / ex + c[0], f.cadre[3] / e / ey + c[1]]; delete f.ajouts; }
    // Un contour mis au net se lit tel quel, au degré près ; les traits ajoutés à main levée ne le changent que s'ils le débordent.
    var net = traits.filter(estNet)[0];
    if (net) {
      var k = cadreDe([net]), C = net.slice(0, -1).map(function (p) { return fraction(k, p); }); if (A.aire2(C) < 0) C.reverse();
      var pareil = !f || f.ouvert || Math.abs(Math.abs(A.aire2(f.contour)) * (f.cadre[2] - f.cadre[0]) * (f.cadre[3] - f.cadre[1]) / (Math.abs(A.aire2(C)) * (k[2] - k[0]) * (k[3] - k[1])) - 1) < 0.045;
      if (pareil && A.contourSimple(C.map(function (p) { return [p[0] * 1000, p[1] * 1000]; }))) {
        var nets = traits.filter(function (t) { return t.length === 2; }).map(function (t) { return { a: fraction(k, t[0]), b: fraction(k, t[1]) }; });
        var mains = !f || f.ouvert ? [] : f.segments.map(function (s) { function v(q) { return fraction(k, [f.cadre[0] + q[0] * (f.cadre[2] - f.cadre[0]), f.cadre[3] - q[1] * (f.cadre[3] - f.cadre[1])]); } return { a: v(s.a), b: v(s.b) }; })
          .filter(function (s) { return !nets.some(function (n) { return versSegment(milieu(s.a, s.b), n.a, n.b) < 0.04 && Math.abs(Math.sin(cap(s) - cap(n))) < 0.2; }); });
        return { ratio: (k[2] - k[0]) / (k[3] - k[1]), contour: C, segments: nets.concat(mains), droit: estDroit(C), cadre: k, net: true, nets: nets.length };
      }
    }
    if (net && traces && aussi) { var y = exact(); if (y) return y; }
    if (f && !f.ouvert && aussi) { var droits = morceaux(traits).map(function (s) { return [s[0].slice(), s[1].slice()]; }); poserDroits(f, libre ? droits : aplomb(droits, vue)); }
    if (f) f.droit = estDroit(f.contour);
    return f;
  }
  function cap(s) { return Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]); }
  function milieu(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  function versSegment(p, a, b) { return Math.hypot(p[0] - pres(p, a, b)[0], p[1] - pres(p, a, b)[1]); }
  function pres(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? borne(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l, 0, 1) : 0; return [a[0] + dx * t, a[1] + dy * t, t]; }
  // La forme comprise, redessinée au net dans le cadre donné de la feuille : une ligne fermée, puis un trait par étagère.
  function enTraits(contour, segments, c) {
    function v(p) { return [c[0] + p[0] * (c[2] - c[0]), c[3] - p[1] * (c[3] - c[1])]; }
    var t = contour.map(v); t.push(t[0].slice());
    return [t].concat((segments || []).map(function (s) { return [v(s.a), v(s.b)]; }));
  }
  // Les bouts de traits voisins se rejoignent, pour la lecture seulement : le dessin gardé ne bouge pas.
  function accrocher(traits) {
    var c = cadreDe(traits.length ? traits : [[[0, 0]]]), tol = 0.045 * Math.max(c[2] - c[0], c[3] - c[1]);
    return traits.map(function (t, i) {
      if (t.length < 4 || estNet(t)) return t; var r = t.slice();
      [0, t.length - 1].forEach(function (b, fin) {
        var m = tol, bon = null; traits.forEach(function (s, j) { if (j === i) return; for (var q = 0; q + 1 < s.length; q++) { var z = pres(t[b], s[q], s[q + 1]), d = Math.hypot(z[0] - t[b][0], z[1] - t[b][1]); if (d < m) { m = d; bon = [z[0], z[1]]; } } });
        if (bon) { if (fin) r.push(bon); else r.unshift(bon); }
      });
      return r;
    });
  }
  // ------------------------------------------------------------ le contour d'abord, l'intérieur ensuite (Nico, 02/01/2027)
  // Dans chaque vue, les premiers traits font le contour, les suivants sont les étagères et les séparations : ceux-là ne changent jamais
  // la forme du meuble. pr.contours[vue] : combien de traits font le contour.
  function coinsLus(l) { return l.contour.map(function (p) { return [l.cadre[0] + p[0] * (l.cadre[2] - l.cadre[0]), l.cadre[3] - p[1] * (l.cadre[3] - l.cadre[1])]; }); }
  function surContour(t, l) { var C = coinsLus(l), e = 0.03 * Math.max(l.cadre[2] - l.cadre[0], l.cadre[3] - l.cadre[1]); return dense(t, e).every(function (p) { return C.some(function (a, i) { return versSegment(p, a, C[(i + 1) % C.length]) < e; }); }); }
  function memeForme(a, b) { return !!a && !!b && !a.ouvert && !b.ouvert && a.contour.length === b.contour.length && ecart([a.cadre[0], a.cadre[1]], [b.cadre[0], b.cadre[1]]) + ecart([a.cadre[2], a.cadre[3]], [b.cadre[2], b.cadre[3]]) < 0.03 * Math.max(a.cadre[2] - a.cadre[0], a.cadre[3] - a.cadre[1]) && a.contour.every(function (p) { return b.contour.some(function (q) { return ecart(p, q) < 0.03; }); }); }
  // Range les traits d'une vue dont le contour est fermé : { tour, dedans }. Dans le doute, tout reste au contour.
  function separer(t, libre, k) {
    var l = t.length ? lire(t, libre, k) : null, r = { tour: [], dedans: [] }; if (!l || l.ouvert) return { tour: t, dedans: [] };
    t.forEach(function (x) { (surContour(x, l) ? r.tour : r.dedans).push(x); }); if (!r.dedans.length) return { tour: t, dedans: [] };
    return memeForme(l, r.tour.length ? lire(r.tour, libre, k) : null) ? r : { tour: t, dedans: [] };
  }
  // Un côté où l'on n'a tracé que des traits droits à l'intérieur, quand le dessus donne déjà la profondeur : ce sont des séparations et des
  // étagères, pas un nouveau contour. T : les traits de chaque face, en mm sur elle.
  function seulDedans(V, k, T, libre) {
    var t = T[k] || [], P = V.P, H = V.H, tol = Math.max(25, 0.03 * P), tolH = Math.max(25, 0.03 * H), S = [], ys = [0, P], zs = [0, H]; if (k !== "droite" && k !== "gauche" || !t.length) return false;
    var plan = null; ["dessus", "dessous"].forEach(function (j) { if (plan || !(T[j] || []).length) return; var U = Object.assign({}, T); U[k] = []; plan = litMM(T[j], j, [V.L, P], libre) || litMM(T[j].concat(manquants(V, j, U, libre, false)), j, [V.L, P], libre); }); if (!plan) return false;
    plan.forEach(function (p) { ys.push(k === "gauche" ? P - p[1] : p[1]); }); var F = (T.face || []).length ? litMM(T.face, "face", [V.L, H], libre) : null; (F || []).forEach(function (p) { zs.push(p[1]); });
    var ok = t.every(function (x) { var q = coinsDe(x, 0.045 * Math.max(P, H)); if (q.length !== 2) return false; S.push([x[q[0]], x[q[1]]]); return true; }) && S.every(function (s) {
      var l = ecart(s[0], s[1]), dx = Math.abs(s[0][0] - s[1][0]), dy = Math.abs(s[0][1] - s[1][1]), i = dx < 0.14 * l ? 0 : dy < 0.14 * l ? 1 : -1; if (i < 0 || l < 60) return false; var v = (s[0][i] + s[1][i]) / 2;
      return (i ? zs : ys).every(function (w) { return Math.abs(w - v) > (i ? tolH : tol); });
    }); if (!ok) return false;
    // Deux bouts qui se rejoignent dans le vide font une marche : là, c'est bien un contour.
    return !S.some(function (s, i) { return s.some(function (p) { if (p[0] < tol || p[0] > P - tol || p[1] < tolH || p[1] > H - tolH) return false; return S.some(function (o, j) { return j !== i && o.some(function (q) { return ecart(p, q) < 1.5 * tol; }); }); }); });
  }
  // Les traits de l'intérieur, chacun en ligne droite, dans la feuille. T : la taille de la vue.
  function rayons(traits, T, libre, vue) {
    var r = []; traits.forEach(function (t) {
      if (t.length < 2) return; var main = aMain(t), q = coinsDe(t, 0.045 * T);
      for (var i = 0; i + 1 < q.length; i++) { var s = [t[q[i]].slice(), t[q[i + 1]].slice()], l = ecart(s[0], s[1]); if (l < 0.03 * T) continue; if (main && !libre) [0, 1].forEach(function (j) { if (Math.abs(s[0][j] - s[1][j]) < 0.17 * l) s[0][j] = s[1][j] = (s[0][j] + s[1][j]) / 2; }); else if (!libre) aplomb([s], vue); r.push(s); }
    }); return r;
  }
  // Ajoute à une vue lue (l, tirée des traits « tour ») les étagères et les séparations tracées dedans. Le contour ne bouge pas.
  function avecDedans(l, tour, dedans, libre, vue, aimant) {
    function lit(t) { return lire(aimant ? accrocher(t) : t, libre, vue); }
    var m = tour.length ? lit(tour.concat(dedans)) : null; if (m && !m.ferme && memeForme(l, m)) return m;
    m = lit(enTraits(l.contour, l.segments, l.cadre).concat(dedans)); if (m && memeForme(l, m)) return m;
    var k = l.cadre, C = coinsLus(l), S = rayons(dedans, Math.max(k[2] - k[0], k[3] - k[1]), libre, vue).map(function (s) {   // à défaut, chaque trait est coupé au contour
      var t = [0, 1]; C.forEach(function (a, i) { var x = croise(s[0], s[1], a, C[(i + 1) % C.length]); if (x && x[3] > -1e-6 && x[3] < 1 + 1e-6 && x[2] > 0 && x[2] < 1) t.push(x[2]); }); t.sort(function (a, b) { return a - b; });
      function ou(v) { return [s[0][0] + (s[1][0] - s[0][0]) * v, s[0][1] + (s[1][1] - s[0][1]) * v]; } var bon = null; for (var i = 0; i + 1 < t.length; i++) if (dansContour(ou((t[i] + t[i + 1]) / 2), C) && (!bon || t[i + 1] - t[i] > bon[1] - bon[0])) bon = [t[i], t[i + 1]];
      return bon && { a: fraction(k, ou(bon[0])), b: fraction(k, ou(bon[1])) };
    }).filter(Boolean); return Object.assign({}, l, { segments: (l.segments || []).concat(S) });
  }
  // ------------------------------------------------------------ retoucher un trait fait à la main sans le redresser
  function aMain(t) { return t.length > 3 && !estNet(t); }
  // Les coins d'un trait (les rangs de ses points) : là où la main a tourné. Un trait mis au net les a tous.
  function coinsDe(t, tol) {
    if (!aMain(t)) return t.map(function (p, i) { return i; });
    function couper(i, j) {
      var a = t[i], b = t[j], m = 0, k = -1, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (var q = i + 1; q < j; q++) { var z = pres(t[q], a, b), d = l < tol ? Math.hypot(t[q][0] - a[0], t[q][1] - a[1]) : Math.hypot(z[0] - t[q][0], z[1] - t[q][1]); if (d > m) { m = d; k = q; } }
      return m <= tol ? [i] : couper(i, k).concat(couper(k, j));
    }
    return couper(0, t.length - 1).concat([t.length - 1]);
  }
  // Tire des coins (rang → déplacement) : entre deux coins, chaque point suit en proportion, et le trait garde son tremblé.
  function tirer(t, coins, dep) {
    var r = t.map(function (p) { return p.slice(); });
    for (var i = 0; i + 1 < coins.length; i++) {
      var a = coins[i], b = coins[i + 1], da = dep[a], db = dep[b], lg = [0], q; if (!da && !db) continue; da = da || [0, 0]; db = db || [0, 0];
      for (q = a + 1; q <= b; q++) lg.push(lg[lg.length - 1] + Math.hypot(t[q][0] - t[q - 1][0], t[q][1] - t[q - 1][1]));
      for (q = a; q <= b; q++) { var k = lg[b - a] ? lg[q - a] / lg[b - a] : 0; r[q] = [t[q][0] + da[0] * (1 - k) + db[0] * k, t[q][1] + da[1] * (1 - k) + db[1] * k]; }
    }
    return r;
  }
  // ------------------------------------------------------------ les faces dans l'espace, et le regard
  // cam : { a, e (degrés), ech (points par mm), tx, ty, per, c (le point visé), n (la taille qui règle la perspective) }
  function mondeDe(V, k, u, v) { if (zone(k)) return k.charAt(0) === "N" ? [u, v, V.t[k].b * V.H] : [V.t[k].b * V.L, u, v]; return k === "arriere" ? [V.L - u, V.P, v] : k === "face" ? [u, 0, v] : k === "droite" ? [V.L, u, v] : k === "gauche" ? [0, V.P - u, v] : k === "dessus" ? [u, v, V.H] : [V.L - u, v, 0]; }
  function axesDe(cam) { var a = cam.a * DEG, e = cam.e * DEG, r = [Math.cos(a), Math.sin(a), 0], f = [-Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), -Math.sin(e)]; return { r: r, f: f, u: [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]] }; }
  function scal(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function projeterDe(cam, B, LG, HT, P) {
    var d = [P[0] - cam.c[0], P[1] - cam.c[1], P[2] - cam.c[2]], z = scal(d, B.f), k = 1 / (1 + cam.per * z / cam.n);
    return [LG / 2 + cam.tx + scal(d, B.r) * cam.ech * k, HT / 2 + cam.ty - scal(d, B.u) * cam.ech * k, z];
  }
  // Le point d'une face sous un point de l'écran, en mm sur cette face ; null si le regard la rase.
  function surFace(cam, B, LG, HT, V, k, s) { var O = mondeDe(V, k, 0, 0); return surPlan(cam, B, LG, HT, O, moins(mondeDe(V, k, 1, 0), O), moins(mondeDe(V, k, 0, 1), O), s); }
  function moins(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  // La même chose sur un plan quelconque, parti de O le long de a et de b.
  function surPlan(cam, B, LG, HT, O, a, b, s) {
    var q = cam.per / cam.n, X = (s[0] - LG / 2 - cam.tx) / cam.ech, Y = (HT / 2 + cam.ty - s[1]) / cam.ech; O = moins(O, cam.c);
    var z = 1 + q * scal(O, B.f), m = [scal(a, B.r) - X * q * scal(a, B.f), scal(b, B.r) - X * q * scal(b, B.f), scal(a, B.u) - Y * q * scal(a, B.f), scal(b, B.u) - Y * q * scal(b, B.f)], d = m[0] * m[3] - m[1] * m[2];
    if (Math.abs(d) < 0.02) return null; var x = X * z - scal(O, B.r), y = Y * z - scal(O, B.u), r = [(x * m[3] - m[1] * y) / d, (m[0] * y - m[2] * x) / d];
    return 1 + q * scal([O[0] + a[0] * r[0] + b[0] * r[1], O[1] + a[1] * r[0] + b[1] * r[1], O[2] + a[2] * r[0] + b[2] * r[1]], B.f) > 0.2 ? r : null;
  }
  // Un point du volume, vu sur une face : [u, v, distance au plan de cette face].
  function surLaFace(V, k, W) { if (zone(k)) return k.charAt(0) === "N" ? [W[0], W[1], Math.abs(W[2] - V.t[k].b * V.H)] : [W[1], W[2], Math.abs(W[0] - V.t[k].b * V.L)]; return k === "arriere" ? [V.L - W[0], W[2], Math.abs(W[1] - V.P)] : k === "face" ? [W[0], W[2], Math.abs(W[1])] : k === "droite" ? [W[1], W[2], Math.abs(W[0] - V.L)] : k === "gauche" ? [V.P - W[1], W[2], Math.abs(W[0])] : k === "dessus" ? [W[0], W[1], Math.abs(W[2] - V.H)] : [V.L - W[0], W[1], Math.abs(W[2])]; }
  // ------------------------------------------------------------ les plis : une face n'est pas toujours d'un seul plan (1.72)
  // Un bas plus profond que le haut fait reculer le haut de la face ; un L vu de dessus fait reculer un bout de la face, et ainsi de suite.
  // Chaque face se dessine toujours à plat, en largeur et en hauteur ; en 3D, elle se plie comme les autres vues le disent déjà.
  // C : les contours fermés, en mm dans le repère du meuble : { face: [x, z], droite et gauche: [y, z], dessus et dessous: [x, y],
  // xm et zm : là où l'on passe d'une vue à celle d'en face quand elles diffèrent }.
  function echange2(P) { return P && P.map(function (q) { return [q[1], q[0]]; }); }
  function bornesDe(P, i) { return [Math.min.apply(null, P.map(function (q) { return q[i]; })), Math.max.apply(null, P.map(function (q) { return q[i]; }))]; }
  // Ce que les contours disent du meuble : de combien chaque face recule, en un point. Rend { face(x, z), arriere(x, z), droite(y, z)… } en mm.
  // Un bord presque d'équerre est mis d'équerre, et deux coins à un cheveu l'un de l'autre n'en font qu'un : une main qui glisse de
  // quelques millimètres ne fait pas un pli de plus.
  function equerre(P) {
    if (!P || P.length < 4) return P; var N = P.filter(function (p, i) { return ecart(p, P[(i + 1) % P.length]) > 20; }).map(function (p) { return p.slice(); }); if (N.length < 4) return P;
    N.forEach(function (a, i) { var b = N[(i + 1) % N.length], k = Math.abs(a[0] - b[0]) < Math.abs(a[1] - b[1]) ? 0 : 1, e = Math.abs(a[k] - b[k]); if (e > 0 && e < 25 && e < 0.1 * Math.abs(a[1 - k] - b[1 - k])) a[k] = b[k] = (a[k] + b[k]) / 2; });
    return N;
  }
  function solide(V, C) {
    C = { face: equerre(C.face), droite: equerre(C.droite), gauche: equerre(C.gauche), dessus: equerre(C.dessus), dessous: equerre(C.dessous), xm: C.xm, zm: C.zm };
    var F = C.face, D = C.droite || C.gauche, G = C.gauche || C.droite, H = C.dessus || C.dessous, B = C.dessous || C.dessus;
    function autre(a, b, u, v) { function f(P) { return P.map(function (q) { return [q[0] / u, q[1] / v]; }); } return !!(a && b && a !== b && JSON.stringify(a) !== JSON.stringify(b) && !A.comparerVues(f(a), f(b))); }
    var deuxC = autre(D, G, V.P, V.H), deuxP = autre(H, B, V.L, V.P);
    function cran(P, k) { var v = 0, T = k ? V.H : V.L; (P || []).forEach(function (a, i) { var b = P[(i + 1) % P.length]; if (Math.abs(a[k] - b[k]) < 1 && a[k] > 0.12 * T && a[k] < 0.88 * T && Math.abs(a[1 - k] - b[1 - k]) > 60) v = v || a[k]; }); return v; }
    // Un dessus posé en retrait, avec sa propre marche devant : le retrait du haut et celui du côté s'ajoutent, comme à la génération (1.73).
    // Le dessous, s'il n'est pas dessiné ou s'il est en retrait lui aussi, est le même plan ramené à l'avant ; les deux se joignent au décroché.
    var enRetrait = false; if (H && cran(D, 1)) {
      var Y = echange2(H), h0 = bornesDe(H, 1)[0], bas = B && B !== H ? bornesDe(B, 1)[0] : h0;
      function bouts(x) { return [-4, 4].map(function (e) { return A.coupe(Y, borne(x + e, 1, V.L - 1)) || [0, V.P]; }); }
      if (h0 > 30 && H.some(function (a, i) { var b = H[(i + 1) % H.length], g = bouts(a[0]); return Math.abs(a[0] - b[0]) < 2 && a[0] > 0.05 * V.L && a[0] < 0.95 * V.L && Math.abs(g[0][0] - g[1][0]) > 30; })) {
        enRetrait = deuxP = true; if (B === H || bas > 30) B = (B || H).map(function (p) { var g = bouts(p[0]), e = [0, 1].map(function (q) { return Math.min(Math.abs(p[1] - g[0][q]), Math.abs(p[1] - g[1][q])); }); return e[0] <= e[1] ? [p[0], Math.max(0, p[1] - bas)] : p; });
      }
    }
    if (!deuxC) G = D; if (!deuxP) B = H;
    var xm = deuxC ? cran(H, 0) || C.xm || V.L / 2 : null, zm = deuxP ? cran(D, 1) || C.zm || V.H / 2 : null;
    var X = { F: echange2(F), D: echange2(D), G: echange2(G), H: echange2(H), B: echange2(B) };
    // Le bord d'une vue posée en retrait n'est pas un pli : on compte à partir de son point le plus avancé.
    function ext(l, i, haut, T) { l = l.filter(Boolean); if (!l.length) return 0; var v = l.map(function (P) { return bornesDe(P, i)[haut ? 1 : 0]; }); return haut ? T - Math.max.apply(null, v) : Math.min.apply(null, v); }
    var e = { av: [ext([D, G], 0, false), ext([H, B], 1, false)], ar: [ext([D, G], 0, true, V.P), ext([H, B], 1, true, V.P)], dr: [ext([F], 0, true, V.L), ext([H, B], 0, true, V.L)], ga: [ext([F], 0, false), ext([H, B], 0, false)], ha: [ext([F], 1, true, V.H), ext([D, G], 1, true, V.H)], ba: [ext([F], 1, false), ext([D, G], 1, false)] };
    function lit(P, s, haut, T, moins0) { var c = P && A.coupe(P, s); return c ? (haut ? T - c[1] : c[0]) - moins0 : 0; }
    function net(a, b) { var v = Math.max(a, b); return v < 15 ? 0 : v; }
    return {
      deuxC: deuxC, deuxP: deuxP, enRetrait: enRetrait, xm: xm, zm: zm, F: F, D: D, G: G, H: H, B: B,
      face: function (x, z) { var l = xm != null && x < xm, b = zm != null && z < zm; var p = lit(l ? G : D, z, false, 0, e.av[0]), q = lit(b ? X.B : X.H, x, false, 0, e.av[1]); return net(p, q); },
      arriere: function (x, z) { var l = xm != null && x < xm, b = zm != null && z < zm; return net(lit(l ? G : D, z, true, V.P, e.ar[0]), lit(b ? X.B : X.H, x, true, V.P, e.ar[1])); },
      droite: function (y, z) { return net(lit(F, z, true, V.L, e.dr[0]), lit(zm != null && z < zm ? B : H, y, true, V.L, e.dr[1])); },
      gauche: function (y, z) { return net(lit(F, z, false, 0, e.ga[0]), lit(zm != null && z < zm ? B : H, y, false, 0, e.ga[1])); },
      // Dans son contour, un dessus posé en retrait est tout en haut : c'est lui qui dit où le haut commence.
      dessus: function (x, y) { var c = this.enRetrait && A.coupe(X.H, x); if (c && y > c[0] && y < c[1]) return net(lit(X.F, x, true, V.H, e.ha[0]), 0); return net(lit(X.F, x, true, V.H, e.ha[0]), lit(xm != null && x < xm ? X.G : X.D, y, true, V.H, e.ha[1])); },
      dessous: function (x, y) { return net(lit(X.F, x, false, 0, e.ba[0]), lit(xm != null && x < xm ? X.G : X.D, y, false, 0, e.ba[1])); }
    };
  }
  function coupuresEntre(l, T) { return [0].concat(l.filter(function (v) { return v > 15 && v < T - 15; }).sort(function (a, b) { return a - b; }).filter(function (v, i, t) { return !i || v - t[i - 1] > 8; }), [T]); }
  function valeurs(l, i) { var r = []; l.forEach(function (P) { (P || []).forEach(function (q) { r.push(q[i]); }); }); return r; }
  // Les pans d'une face : [{ u0, u1, v0, v1, d: [bas gauche, bas droite, haut droite, haut gauche] }], d : le recul en mm. null : elle est plane.
  function plisDe(V, k, C) {
    if (zone(k)) return null; var S = solide(V, C), d = [V[AXES[k][0]], V[AXES[k][1]]], m = enMiroir(k), cote = k === "droite" || k === "gauche", plan = k === "dessus" || k === "dessous", us, vs;
    if (cote) { us = valeurs([S.H, S.B], 1); vs = valeurs([S.F], 1); } else if (plan) { us = valeurs([S.F, S.enRetrait ? S.H : null], 0); vs = valeurs([S.D, S.G], 0).concat(valeurs([S.enRetrait ? S.H : null], 1)); } else { us = valeurs([S.H, S.B], 0); vs = valeurs([S.D, S.G], 1); }
    if (!cote && S.xm != null) us.push(S.xm); if (!plan && S.zm != null) vs.push(S.zm);
    us = coupuresEntre(us.map(function (u) { return m ? d[0] - u : u; }), d[0]); vs = coupuresEntre(vs, d[1]);
    function f(u, v) { return S[k](m ? d[0] - u : u, v); }
    function pan(i, j) { var u0 = us[i], u1 = us[i + 1], v0 = vs[j], v1 = vs[j + 1], e = Math.min(1, (u1 - u0) / 4), g = Math.min(1, (v1 - v0) / 4); return { u0: u0, u1: u1, v0: v0, v1: v1, d: [f(u0 + e, v0 + g), f(u1 - e, v0 + g), f(u1 - e, v1 - g), f(u0 + e, v1 - g)] }; }
    function suit(a, b, h1, h2) { return Math.abs(a[1] - b[0]) < 2 && Math.abs((a[1] - a[0]) / h1 - (b[1] - b[0]) / h2) < 0.01; }   // le même plan de part et d'autre
    function inutile(l, j, debout) {   // ce pli ne se voit nulle part
      var n = (debout ? vs : us).length - 1; for (var i = 0; i < n; i++) { var a = debout ? pan(j - 1, i) : pan(i, j - 1), b = debout ? pan(j, i) : pan(i, j), h1 = l[j] - l[j - 1], h2 = l[j + 1] - l[j]; if (debout ? !suit([a.d[0], a.d[1]], [b.d[0], b.d[1]], h1, h2) || !suit([a.d[3], a.d[2]], [b.d[3], b.d[2]], h1, h2) : !suit([a.d[0], a.d[3]], [b.d[0], b.d[3]], h1, h2) || !suit([a.d[1], a.d[2]], [b.d[1], b.d[2]], h1, h2)) return false; } return true;
    }
    for (var j = us.length - 2; j > 0; j--) if (inutile(us, j, true)) us.splice(j, 1); for (j = vs.length - 2; j > 0; j--) if (inutile(vs, j, false)) vs.splice(j, 1);
    var r = []; for (var i = 0; i + 1 < us.length; i++) for (j = 0; j + 1 < vs.length; j++) r.push(pan(i, j));
    return r.some(function (p) { return p.d.some(Boolean); }) ? r : null;
  }
  var VERS = { face: [0, 1, 0], arriere: [0, -1, 0], droite: [-1, 0, 0], gauche: [1, 0, 0], dessus: [0, 0, -1], dessous: [0, 0, 1] };
  function recul(p, u, v) { var a = borne((u - p.u0) / (p.u1 - p.u0), 0, 1), b = borne((v - p.v0) / (p.v1 - p.v0), 0, 1); return (p.d[0] * (1 - a) + p.d[1] * a) * (1 - b) + (p.d[3] * (1 - a) + p.d[2] * a) * b; }
  // Les pans où tombe un point, à tol près ; hors de la face, ceux du bord le plus proche.
  function pansEn(plis, u, v, tol) { var U = Math.max.apply(null, plis.map(function (p) { return p.u1; })), W = Math.max.apply(null, plis.map(function (p) { return p.v1; })); u = borne(u, 0, U); v = borne(v, 0, W); return plis.filter(function (p) { return u >= p.u0 - tol && u <= p.u1 + tol && v >= p.v0 - tol && v <= p.v1 + tol; }); }
  // Sur un pli, deux pans se touchent : celui qui avance le plus, c'est là qu'est l'arête qu'on voit.
  function panEn(plis, u, v) { return pansEn(plis, u, v, 1.5).sort(function (a, b) { return recul(a, u, v) - recul(b, u, v); })[0] || plis[0]; }
  function mondePli(V, k, u, v, plis, pan) { var P = mondeDe(V, k, u, v); if (!plis) return P; var d = recul(pan || panEn(plis, u, v), u, v), n = VERS[k]; return [P[0] + n[0] * d, P[1] + n[1] * d, P[2] + n[2] * d]; }
  // Un trait posé sur une face pliée : ses morceaux, pan par pan. { pan, P : les points de l'espace, M : les mêmes en mm sur la face,
  // marche : le premier point est encore sur le pan d'avant, le trait longe la marche }. Sans pli : un seul morceau.
  function cheminPli(V, k, plis, pts) {
    if (!plis) return [{ pan: null, P: pts.map(function (m) { return mondeDe(V, k, m[0], m[1]); }), M: pts, marche: false }];
    var r = [], fin = null, finM = null;
    for (var i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], ts = [0, 1];
      plis.forEach(function (p) { [[0, p.u0], [0, p.u1], [1, p.v0], [1, p.v1]].forEach(function (c) { var n = b[c[0]] - a[c[0]], t = Math.abs(n) < 1e-9 ? -1 : (c[1] - a[c[0]]) / n; if (t > 1e-6 && t < 1 - 1e-6) ts.push(t); }); });
      ts.sort(function (x, y) { return x - y; });
      for (var j = 0; j + 1 < ts.length; j++) {
        if (ts[j + 1] - ts[j] < 1e-6) continue; var q = [ts[j], ts[j + 1]].map(function (t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }), c = panEn(plis, (q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2), P = q.map(function (m) { return mondePli(V, k, m[0], m[1], plis, c); }), d = r[r.length - 1];
        if (d && d.pan === c) { d.P.push(P[1]); d.M.push(q[1]); }
        else { var saut = !!fin && loin3(fin, P[0]) > 5; r.push({ pan: c, P: (saut ? [fin] : []).concat(P), M: (saut ? [finM] : []).concat(q), marche: saut }); }
        fin = P[1]; finM = q[1];
      }
    }
    return r;
  }
  function dansTranche(V, k, P) { var t = V.t[k], n = k.charAt(0) === "N", T = n ? V.H : V.L, c = P[n ? 2 : 0]; return c > t.a * T - 20 && c < t.b * T + 20; }
  function loin3(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  // Un point de l'espace posé sur une face : [u, v] en mm, ou null s'il n'y est pas.
  function placeSur(V, k, plis, P) {
    var d = [V[axesVue(k)[0]], V[axesVue(k)[1]]], b = base(k), t = Math.max(12, 0.03 * (b === "face" || b === "arriere" ? V.P : b === "droite" || b === "gauche" ? V.L : V.H)), m = surLaFace(V, k, P); if (zone(k)) t = 1e9;
    for (var i = 0; i < 2; i++) { if (m[i] < -0.03 * d[i] - 12 || m[i] > 1.03 * d[i] + 12) return null; if (Math.abs(m[i]) < 12) m[i] = 0; else if (Math.abs(m[i] - d[i]) < 12) m[i] = d[i]; }
    return (plis ? pansEn(plis, m[0], m[1], 12).map(function (c) { return recul(c, m[0], m[1]); }) : [0]).some(function (x) { return Math.abs(m[2] - x) < t; }) ? [m[0], m[1]] : null;
  }
  // Le point d'une face pliée sous un point de l'écran : le pan touché, ou le plus proche si le doigt tombe sur une marche ou à côté.
  // Au bord d'un pan, le doigt déborde toujours un peu : le pan de devant le garde à 8 px près, plutôt que de laisser partir le trait
  // 1,30 m derrière. suite { i } : un trait à main levée reste sur son pan tant qu'il n'en sort pas franchement.
  function surPli(cam, B, LG, HT, V, k, plis, s, suite) {
    if (!plis) return surFace(cam, B, LG, HT, V, k, s); var l = [], bon = null, d = [V[AXES[k][0]], V[AXES[k][1]]];
    plis.forEach(function (p, i) {
      var O = mondePli(V, k, p.u0, p.v0, plis, p), U = moins(mondePli(V, k, p.u1, p.v0, plis, p), O), W = moins(mondePli(V, k, p.u0, p.v1, plis, p), O), a = p.u1 - p.u0, b = p.v1 - p.v0, r = surPlan(cam, B, LG, HT, O, U.map(function (x) { return x / a; }), W.map(function (x) { return x / b; }), s); if (!r) return;
      var m = [p.u0 + r[0], p.v0 + r[1]], n = [borne(m[0], p.u0 > 0 ? p.u0 : -1e6, p.u1 < d[0] ? p.u1 : 1e6), borne(m[1], p.v0 > 0 ? p.v0 : -1e6, p.v1 < d[1] ? p.v1 : 1e6)], E = projeterDe(cam, B, LG, HT, mondePli(V, k, n[0], n[1], plis, p)), loin = n[0] === m[0] && n[1] === m[1] ? 0 : Math.hypot(E[0] - s[0], E[1] - s[1]);
      l.push({ m: n, loin: loin, z: E[2], i: i });
    });
    if (!l.length) return null; var pres0 = Math.min.apply(null, l.map(function (x) { return x.loin; }));
    if (suite && suite.i != null) bon = l.filter(function (x) { return x.i === suite.i && x.loin <= 14; })[0];
    bon = bon || l.filter(function (x) { return x.loin <= Math.max(8, pres0 + 0.5); }).sort(function (a, b) { return a.z - b.z; })[0]; if (suite) suite.i = bon.i;
    return bon.m;
  }
  // Ce que le meuble est à un niveau (vu de dessus : [largeur, profondeur]) ou dans une colonne (vue du côté droit : [profondeur, hauteur]), en mm.
  function trancheDe(V, k, C) {
    var S = solide(V, C), t = V.t[k], n = k.charAt(0) === "N", m = (t.a + t.b) / 2 * (n ? V.H : V.L), T = n ? V.L : V.H, e = n ? [V.P, [S.H, S.B]] : [V.P, [S.D, S.G]], P, F = S.F && A.coupe(n ? S.F : echange2(S.F), m);
    var ss = coupuresEntre(valeurs(e[1], n ? 0 : 1).concat(valeurs([n ? null : S.D, n ? null : S.G], 1), n && S.xm != null ? [S.xm] : [], !n && S.zm != null ? [S.zm] : [], F || []), T);
    P = A.parTranches(ss, function (s) { if (F && (s < F[0] - 1 || s > F[1] + 1)) return null; var x = n ? s : m, z = n ? m : s, r = [S.face(x, z), e[0] - S.arriere(x, z)], c = A.coupe(n ? echange2(z < S.zm && S.B || S.H || [[0, 0], [V.L, 0], [V.L, V.P], [0, V.P]]) : x < S.xm && S.G || S.D || [[0, 0], [V.P, 0], [V.P, V.H], [0, V.H]], s); return c && r[1] - r[0] > 20 ? r : null; });
    return P.length > 2 ? (n ? echange2(P) : P) : null;
  }
  // ------------------------------------------------------------ les côtés que les faces voisines donnent déjà (1.72)
  // Sur le côté gauche, l'arête avant est déjà le bord de la face : on ne la redessine pas. traits : ceux de la vue, en mm ; d : sa taille.
  // droit : seulement les manques qui tiennent sur un seul bord. Rend les traits à ajouter pour fermer le contour, ou [].
  function completer(traits, d, vue, libre, droit) {
    var T = Math.max(d[0], d[1]), tol = Math.max(25, 0.035 * T), S = [], bouts = [], tour = 2 * (d[0] + d[1]);
    function ok(l) { return !!l && !l.ouvert && !l.ferme; }
    function feuille(l) { return l.map(function (t) { return t.map(function (p) { return [p[0] / T, 1 - p[1] / T]; }); }); }
    if (!traits.length || ok(lire(feuille(traits), libre, vue))) return [];
    var c = cadreDe(traits), g = 0.045 * Math.max(c[2] - c[0], c[3] - c[1]);
    traits.forEach(function (t, i) { var q = coinsDe(t, g); for (var j = 0; j + 1 < q.length; j++) S.push({ i: i, a: t[q[j]], b: t[q[j + 1]] }); });
    traits.forEach(function (t, i) {
      var n = t.length - 1; if (ecart(t[0], t[n]) < tol) return;
      [0, n].forEach(function (e) {
        var p = t[e]; if (S.some(function (s) { return s.i !== i && versSegment(p, s.a, s.b) < tol; })) return;
        var b = [[Math.abs(p[1]), p[0]], [Math.abs(p[0] - d[0]), d[0] + p[1]], [Math.abs(p[1] - d[1]), 2 * d[0] + d[1] - p[0]], [Math.abs(p[0]), tour - p[1]]].sort(function (x, y) { return x[0] - y[0]; })[0];
        if (b[0] < tol) bouts.push({ p: p, s: ((b[1] % tour) + tour) % tour });
      });
    });
    if (!bouts.length || bouts.length % 2 || bouts.length > 6) return []; bouts.sort(function (a, b) { return a.s - b.s; });
    var coins = [[0, [0, 0]], [d[0], [d[0], 0]], [d[0] + d[1], [d[0], d[1]]], [2 * d[0] + d[1], [0, d[1]]]], bon = [], grand = 0;
    [0, 1].forEach(function (dec) {
      var l = [], refus = false;
      for (var i = 0; i < bouts.length; i += 2) {
        var a = bouts[(i + dec) % bouts.length], b = bouts[(i + dec + 1) % bouts.length], s1 = b.s <= a.s ? b.s + tour : b.s, P = [a.p]; if (s1 - a.s < 1) { refus = true; break; }
        coins.concat(coins.map(function (c2) { return [c2[0] + tour, c2[1]]; })).forEach(function (c2) { if (c2[0] > a.s + tol && c2[0] < s1 - tol) P.push(c2[1]); }); P.push(b.p);
        for (var j = 0; j + 1 < P.length; j++) { var n = 0; for (var q = 1; q < 20; q++) { var m = [P[j][0] + (P[j + 1][0] - P[j][0]) * q / 20, P[j][1] + (P[j + 1][1] - P[j][1]) * q / 20]; if (S.some(function (s) { return versSegment(m, s.a, s.b) < tol; })) n++; } if (n > 4) refus = true; l.push([P[j].slice(), P[j + 1].slice()]); }
      }
      if (refus || droit && l.length > bouts.length / 2) return; var f = lire(feuille(traits.concat(l)), libre, vue); if (!ok(f)) return;
      var aire = Math.abs(A.aire2(f.contour)) * (f.cadre[2] - f.cadre[0]) * (f.cadre[3] - f.cadre[1]); if (aire > grand) { grand = aire; bon = l; }
    });
    return bon;
  }
  // Ce qu'il faut ajouter à une vue pour que son contour se ferme. T : les traits de chaque face, en mm sur elle ; vif : pendant qu'on
  // dessine, seulement ce qu'une face voisine donne déjà (l'arête avant d'un côté est le bord de la face).
  function manquants(V, k, T, libre, vif, prof) {
    var d = [V[AXES[k][0]], V[AXES[k][1]]], t = T[k] || [], o = OPPOSE[k], la = function (j) { return j !== k && (T[j] || []).length; }; if (!t.length || !ORDRE.some(la)) return [];
    // D'abord ce qu'on voit déjà sur le volume : les arêtes des faces voisines, pliées comme à l'écran (Nico, 01/01/2027).
    if (prof !== -1 && !litMM(t, k, d, libre)) { var vus = parVoisines(V, k, T, libre, prof || 0); if (vus.length) return vus; }
    var c = cadreDe(t), f = (c[2] - c[0]) / Math.max(c[3] - c[1], 1e-6) / (d[0] / d[1]); if (f < 0.2 || f > 5) return [];   // une seule ligne : pas encore une vue
    var M = Math.max(d[0], d[1]), tol = Math.max(25, 0.045 * M);
    function feuille(l) { return l.map(function (x) { return x.map(function (p) { return [p[0] / M, 1 - p[1] / M]; }); }); }
    function lit(l, j) { var x = l.length ? lire(feuille(l), libre, j) : null; return x && !x.ouvert && !x.ferme ? x.contour.map(function (p) { return [(x.cadre[0] + p[0] * (x.cadre[2] - x.cadre[0])) * M, (1 - x.cadre[3] + p[1] * (x.cadre[3] - x.cadre[1])) * M]; }) : null; }
    function bord(s) { var b = [Math.abs(s[0][0]) + Math.abs(s[1][0]), Math.abs(s[0][0] - d[0]) + Math.abs(s[1][0] - d[0]), Math.abs(s[0][1]) + Math.abs(s[1][1]), Math.abs(s[0][1] - d[1]) + Math.abs(s[1][1] - d[1])], i = b.indexOf(Math.min.apply(null, b)); return b[i] < 2 * tol && la(VOISINES[k][i]); }
    if (lit(t, k)) return [];
    // En face d'un côté complet dont il suit déjà la forme : les mêmes arêtes, en miroir.
    var C = o && la(o) ? lit(T[o], o) : null;
    if (C) {
      C = C.map(function (p) { return [d[0] - p[0], p[1]]; }); var S = morceauxDe(t), l = [];
      if (t.every(function (x) { return dense(x, M / 60).every(function (p) { return C.some(function (a, i) { return versSegment(p, a, C[(i + 1) % C.length]) < tol; }); }); })) {
        C.forEach(function (a, i) {
          var b = C[(i + 1) % C.length], n = 40, de = null; if (ecart(a, b) < tol) return;
          for (var q = 0; q <= n; q++) { var m = [a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n], pris = S.some(function (x) { return versSegment(m, x[0], x[1]) < tol && Math.abs((x[1][0] - x[0][0]) * (b[1] - a[1]) - (x[1][1] - x[0][1]) * (b[0] - a[0])) < 0.35 * ecart(x[0], x[1]) * ecart(a, b); });
            if (!pris && !de) de = m; if (de && (pris || q === n)) { if (ecart(de, m) > tol) l.push([de, m]); de = null; } }
        });
        if (l.length && lit(t.concat(l), k)) return vif && !l.every(bord) ? [] : l;
      }
    }
    var r = completer(t, d, k, libre, vif); return vif && !r.every(bord) ? [] : r;
  }
  // Le contour fermé d'une vue, en mm sur elle ; null s'il ne l'est pas.
  function litMM(l, j, d, libre) {
    var M = Math.max(d[0], d[1]), x = l.length ? lire(l.map(function (y) { return y.map(function (p) { return [p[0] / M, 1 - p[1] / M]; }); }), libre, j) : null;
    return x && !x.ouvert && !x.ferme ? x.contour.map(function (p) { return [(x.cadre[0] + p[0] * (x.cadre[2] - x.cadre[0])) * M, (1 - x.cadre[3] + p[1] * (x.cadre[3] - x.cadre[1])) * M]; }) : null;
  }
  // Les mêmes traits, avec une seule valeur pour ce qui est au même endroit d'une face à l'autre : le doigt pose le même coin à quelques
  // millimètres près sur la face, le côté et le dessus, et chaque écart ferait un faux pli. Pour lire les plis seulement.
  function accorder(V, T, e) {
    var R = {}, val = { L: [0, V.L], P: [0, V.P], H: [0, V.H] }; function m(j, i, x) { return i === 0 && enMiroir(j) ? V[AXES[j][0]] - x : x; }
    ORDRE.forEach(function (j) {
      var g = 0.02 * Math.max(V[AXES[j][0]], V[AXES[j][1]]);
      R[j] = (T[j] || []).map(function (t) { var q = coinsDe(t, g); return q.length > 6 ? t : q.map(function (i) { return t[i].slice(); }); });
      R[j].forEach(function (t) { if (t.length < 7) t.forEach(function (p) { [0, 1].forEach(function (i) { val[AXES[j][i]].push(m(j, i, p[i])); }); }); });
    });
    var G = {}; ["L", "P", "H"].forEach(function (a) {
      var l = []; val[a].sort(function (x, y) { return x - y; }).forEach(function (x) { var z = l[l.length - 1]; if (z && x - z[z.length - 1] < e && x - z[0] < 2 * e) z.push(x); else l.push([x]); });
      G[a] = l.map(function (z) { var s = z.reduce(function (n, x) { return n + x; }, 0) / z.length; return { de: z[0], a: z[z.length - 1], v: z[0] < 1 && z.indexOf(0) >= 0 ? 0 : z.indexOf(V[a]) >= 0 ? V[a] : s }; });
    });
    ORDRE.forEach(function (j) { R[j] = R[j].map(function (t) { return t.length > 6 ? t : t.map(function (p) { return [0, 1].map(function (i) { var x = m(j, i, p[i]), g = G[AXES[j][i]].filter(function (c) { return x >= c.de - 1e-6 && x <= c.a + 1e-6; })[0]; return m(j, i, g ? g.v : x); }); }); }); });
    return R;
  }
  // Les arêtes des faces voisines qui tombent sur la vue k, en mm sur elle. Une face pliée donne sa ligne brisée : sous un haut en retrait,
  // le bord gauche de la face monte, recule, puis remonte.
  function aretesVoisines(V, k, T, libre, prof) {
    var C = {}, r = [], sans = {}; ORDRE.forEach(function (j) { sans[j] = j === k ? [] : T[j] || []; });
    // Une voisine faite à main levée compte pour la forme qu'on y lit ; d'une face à l'autre, le même coin est moins précis.
    var main = false; ORDRE.forEach(function (j) { if (!sans[j].some(aMain)) return; main = true; var c = litMM(sans[j], j, [V[AXES[j][0]], V[AXES[j][1]]], libre); if (c) sans[j] = c.map(function (p, i) { return [p, c[(i + 1) % c.length]]; }); });
    sans = accorder(V, sans, main ? 40 : 15);
    ORDRE.forEach(function (j) {
      if (!sans[j].length) return; var d = [V[AXES[j][0]], V[AXES[j][1]]], c = litMM(sans[j], j, d, libre), m; if (!c && prof < 2) { m = manquants(V, j, sans, libre, false, prof + 1); if (m.length) { sans[j] = sans[j].concat(m); c = litMM(sans[j], j, d, libre); } }
      if (c) C[j] = c.map(function (p) { return [enMiroir(j) ? d[0] - p[0] : p[0], p[1]]; });
    });
    var ici = plisDe(V, k, C); VOISINES[k].forEach(function (j) {
      if (!sans[j].length) return; var la = plisDe(V, j, C);
      sans[j].forEach(function (x) { cheminPli(V, j, la, x).forEach(function (c) { for (var i = 0; i + 1 < c.P.length; i++) { var a = placeSur(V, k, ici, c.P[i]), b = placeSur(V, k, ici, c.P[i + 1]); if (a && b && ecart(a, b) > 1) r.push([a, b]); } }); });
    });
    return r;
  }
  // Le chemin le plus court qui ferme la vue k en suivant ces arêtes, d'un bout libre à l'autre. [] s'il n'y en a pas.
  function parVoisines(V, k, T, libre, prof) {
    var t = T[k], d = [V[AXES[k][0]], V[AXES[k][1]]], tol = Math.max(25, 0.02 * Math.max(d[0], d[1])), tolB = t.some(aMain) ? Math.max(tol, 0.045 * Math.max(d[0], d[1])) : tol, S = morceauxDe(t.map(function (x) { return coinsDe(x, tol).map(function (i) { return x[i]; }); })), bouts = [], N = [], A1 = [];
    t.forEach(function (x, i) { var n = x.length - 1; if (ecart(x[0], x[n]) < tolB) return; [0, n].forEach(function (e) { if (!t.some(function (y, j) { return j !== i && morceauxDe([y]).some(function (s) { return versSegment(x[e], s[0], s[1]) < tolB; }); })) bouts.push(x[e]); }); });
    if (!bouts.length || bouts.length % 2 || bouts.length > 4) return [];
    var E = aretesVoisines(V, k, T, libre, prof).filter(function (s) {   // celles qui ne sont pas déjà dessinées
      var n = 0; for (var q = 1; q < 10; q++) { var m = [s[0][0] + (s[1][0] - s[0][0]) * q / 10, s[0][1] + (s[1][1] - s[0][1]) * q / 10]; if (S.some(function (x) { return versSegment(m, x[0], x[1]) < tolB && Math.abs((x[1][0] - x[0][0]) * (s[1][1] - s[0][1]) - (x[1][1] - x[0][1]) * (s[1][0] - s[0][0])) < 0.35 * ecart(x[0], x[1]) * ecart(s[0], s[1]); })) n++; } return n < 8;
    }); if (!E.length) return [];
    function noeud(p) { for (var i = 0; i < N.length; i++) if (ecart(N[i], p) < tol) return i; return N.push(p) - 1; }
    E.forEach(function (s) { noeud(s[0]); noeud(s[1]); }); var B = bouts.map(function (p) {
      var i = 0; N.forEach(function (q, j) { if (ecart(q, p) < ecart(N[i], p)) i = j; }); if (ecart(N[i], p) < tolB) return i;
      var l = E.map(function (s) { return [versSegment(p, s[0], s[1]), s]; }).sort(function (a, b) { return a[0] - b[0]; })[0]; return l[0] > tolB ? -1 : N.push(pres(p, l[1][0], l[1][1]).slice(0, 2)) - 1;
    });
    E.forEach(function (s) {   // chaque arête, coupée à tous les nœuds qu'elle porte
      var l = [], L2 = Math.pow(ecart(s[0], s[1]), 2); N.forEach(function (p, i) { if (versSegment(p, s[0], s[1]) < tol) l.push([((p[0] - s[0][0]) * (s[1][0] - s[0][0]) + (p[1] - s[0][1]) * (s[1][1] - s[0][1])) / L2, i]); });
      l.sort(function (a, b) { return a[0] - b[0]; }); for (var i = 0; i + 1 < l.length; i++) if (l[i][1] !== l[i + 1][1]) A1.push([l[i][1], l[i + 1][1], ecart(N[l[i][1]], N[l[i + 1][1]])]);
    });
    function chemin(a, b) {
      var D1 = N.map(function () { return 1e9; }), av = [], libres = N.map(function (_, i) { return i; }); D1[a] = 0;
      while (libres.length) { libres.sort(function (x, y) { return D1[x] - D1[y]; }); var i = libres.shift(); if (D1[i] > 1e8) break; A1.forEach(function (x) { var j = x[0] === i ? x[1] : x[1] === i ? x[0] : -1; if (j >= 0 && D1[i] + x[2] < D1[j]) { D1[j] = D1[i] + x[2]; av[j] = i; } }); }
      if (D1[b] > 1e8) return null; var r = [N[b]]; while (b !== a) { b = av[b]; r.unshift(N[b]); } return { P: r };
    }
    function essai(paires) {
      var l = []; for (var i = 0; i < paires.length; i++) {
        var a = paires[i][0], b = paires[i][1]; if (B[a] < 0 || B[b] < 0 || B[a] === B[b]) return null; var c = chemin(B[a], B[b]); if (!c) return null; var P = c.P.map(function (p) { return p.slice(); }); for (var z = P.length - 2; z > 0; z--) if (versSegment(P[z], P[z - 1], P[z + 1]) < 2) P.splice(z, 1);
        // À quelques millimètres du trait dessiné, l'arête part de son bout : un petit crochet de raccord se lirait comme un coin.
        [[0, 1, bouts[a]], [P.length - 1, P.length - 2, bouts[b]]].forEach(function (x) {
          var p = P[x[0]], q = P[x[1]], e = ecart(p, x[2]); if (e < 1e-6 || e >= 15) return;
          if (P.length > 2) [0, 1].forEach(function (i) { if (Math.abs(p[i] - q[i]) < 1 && Math.abs(p[1 - i] - q[1 - i]) > 30) q[i] = x[2][i]; }); P[x[0]] = x[2].slice();
        });
        if (ecart(P[0], bouts[a]) > 1) P = [bouts[a]].concat(P); if (ecart(P[P.length - 1], bouts[b]) > 1) P = P.concat([bouts[b]]);
        for (var j = 0; j + 1 < P.length; j++) l.push([P[j].slice(), P[j + 1].slice()]);
      }
      return litMM(t.concat(l), k, d, libre) ? l : null;
    }
    var choix = bouts.length === 2 ? [[[0, 1]]] : [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
    return choix.map(essai).filter(Boolean).sort(function (a, b) { function s(l) { return l.reduce(function (n, x) { return n + ecart(x[0], x[1]); }, 0); } return s(a) - s(b); })[0] || [];
  }
  function morceauxDe(t) { var r = []; t.forEach(function (x) { for (var i = 0; i + 1 < x.length; i++) if (ecart(x[i], x[i + 1]) > 1e-6) r.push([x[i], x[i + 1]]); }); return r; }

  // Le nom d'une arête : A, B… Z, puis AA, AB…
  function lettre(i) { var s = ""; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }

  // Les points déjà dessinés sur les faces voisines qui tombent sur l'arête qu'elles partagent avec celle-ci. pts : { face: [[u, v] en mm] } ;
  // plis(face) : ses pans, si elle est pliée. Rend [[u, v]…] en mm sur k.
  function communsDe(V, k, pts, plis) {
    var q = base(k), d = [V[AXES[q][0]], V[AXES[q][1]]], ep = q === "face" || q === "arriere" ? V.P : q === "droite" || q === "gauche" ? V.L : V.H, r = [], ici = plis && !zone(k) ? plis(k) : null;
    ORDRE.forEach(function (j) {
      if (j === k || !zone(k) && j === OPPOSE[k]) return; var la = plis ? plis(j) : null;
      if (zone(k) && plis) {   // un niveau ou une colonne : les points du meuble qui le touchent
        (pts[j] || []).forEach(function (p) { (la ? pansEn(la, p[0], p[1], 1.5) : [null]).forEach(function (pan) { var P = mondePli(V, j, p[0], p[1], la, pan), m = dansTranche(V, k, P) && placeSur(V, k, null, P); if (m && !r.some(function (x) { return ecart(x, m) < 12; })) r.push(m); }); });
        return;
      }
      if (la || ici) {   // une des deux faces est pliée : le point est cherché dans l'espace, sur chaque pan qui le porte
        (pts[j] || []).forEach(function (p) {
          (la ? pansEn(la, p[0], p[1], 1.5) : [null]).forEach(function (pan) {
            var m = placeSur(V, k, ici, mondePli(V, j, p[0], p[1], la, pan)); if (m && !r.some(function (x) { return ecart(x, m) < 12; })) r.push(m);
          });
        });
        return;
      }
      (pts[j] || []).forEach(function (p) {
        var m = surLaFace(V, k, mondeDe(V, j, p[0], p[1])); if (m[2] > Math.max(12, 0.03 * ep)) return;
        // Ce qu'un trait déborde à peine est ramené sur la face ; un point franchement dehors n'est pas partagé.
        for (var i = 0; i < 2; i++) { if (m[i] < -0.03 * d[i] - 12 || m[i] > 1.03 * d[i] + 12) return; if (Math.abs(m[i]) < 12) m[i] = 0; else if (Math.abs(m[i] - d[i]) < 12) m[i] = d[i]; }
        // Sur l'arête elle-même, exactement : c'est là que les deux faces se touchent.
        var inv = q === "dessous" || q === "arriere", cote = q === "droite" || q === "gauche", c = !cote && j === "droite" ? (inv ? 0 : d[0]) : !cote && j === "gauche" ? (inv ? d[0] : 0) : null; if (c != null) m[0] = c;
        if (j === "face" || j === "arriere") { if (cote) m[0] = (q === "droite") === (j === "face") ? 0 : d[0]; else m[1] = j === "face" ? 0 : d[1]; } else if (q !== "dessus" && q !== "dessous") { if (j === "dessus") m[1] = d[1]; else if (j === "dessous") m[1] = 0; }
        if (!r.some(function (q) { return ecart(q, m) < 12; })) r.push([m[0], m[1]]);
      });
    });
    return r;
  }
  // La place d'une vue vide dans la feuille, à l'échelle du volume.
  function placeDe(k, V) { var u = V[axesVue(k)[0]], v = V[axesVue(k)[1]], m = Math.max(u, v) / 0.7; return [0.5 - u / m / 2, 0.55 - v / m / 2, 0.5 + u / m / 2, 0.55 + v / m / 2]; }
  function etirer(traits, c, ratio) {   // ramène un dessin aux proportions voulues, sans toucher à sa hauteur
    var f = ratio * (c[3] - c[1]) / (c[2] - c[0]); if (Math.abs(f - 1) < 0.002) return traits;
    return traits.map(function (t) { return t.map(function (p) { return [c[0] + (p[0] - c[0]) * f, p[1]]; }); });
  }

  // ------------------------------------------------------------ les cotes du volume, d'après les dessins
  function libreDe(d, k, lus, dites) { return !dites[d] && !DONNE[d].slice(0, DONNE[d].indexOf(k)).some(function (j) { return lus[j]; }); }
  function enPlateau(lus) { return !lus.face && !lus.droite && !lus.gauche && !lus.arriere; }   // rien que de dessus : un plan de travail
  function ajuster(V, k, lus, dites) {
    var lu = lus[k], a = AXES[k][0], b = AXES[k][1], W = copie(V); if (!lu || lu.ouvert) return W;
    var r = lu.ratio; if (Math.abs(V[a] / V[b] / r - 1) < 0.04) return W;
    var la = libreDe(a, k, lus, dites), lb = libreDe(b, k, lus, dites), seule = !ORDRE.some(function (j) { return j !== k && lus[j]; });
    var plateau = enPlateau(lus), lim = limites(plateau);
    if (la && lb && seule && !V.regle) {
      if (k === "face") W.H = dix(r < 0.8 ? 1800 : r > 1.6 ? borne(1500 / r, 300, 900) : 900);
      if (plateau) W.P = r >= 1 ? borne(2000 / r, 300, 2000) : 2000;
      W[a] = W[b] * r;
    } else if (la) W[a] = W[b] * r; else if (lb) W[b] = W[a] / r;
    if (la && W[a] > lim[a][1]) { W[a] = lim[a][1]; if (lb) W[b] = W[a] / r; }
    ["L", "H", "P"].forEach(function (d) { W[d] = dix(borne(W[d], lim[d][0], lim[d][1])); });
    return W;
  }

  // Un côté dessiné à la hauteur de la partie basse d'un L, ou un dessus à la largeur de sa partie haute : la vue garde sa vraie
  // place, et le reste du meuble garde toute sa profondeur. C : la vue dans son cadre ; i : l'axe partagé avec la face ; de, a : ce
  // qu'elle en occupe (0 à 1).
  function enPlace(C, i, de, a) {
    function plafond(P, h) {   // referme par le haut une forme qui s'arrête à la hauteur h
      var m = 0, n = 0, r = []; P.forEach(function (p, j) { if (Math.abs(p[1] - h) > 0.002) return; if (Math.abs(P[m][1] - h) > 0.002 || p[0] > P[m][0]) m = j; if (Math.abs(P[n][1] - h) > 0.002 || p[0] < P[n][0]) n = j; });
      for (var j = n; ; j = (j + 1) % P.length) { r.push(P[j]); if (j === m && (m !== n || r.length > 1 || P.length === 1)) break; if (m === n && r.length === P.length) { r.push([P[m][0], h]); break; } }
      if (m === n) { var u = P[m][0], v = u > 0.5 ? u - 0.02 : u + 0.02; if (u > 0.5) r[0] = [v, h]; else r[r.length - 1] = [v, h]; }
      if (r[r.length - 1][0] < 0.99) r.push([1, h]); r.push([1, 1], [0, 1]); if (r[0][0] > 0.01) r.push([0, h]); return r;
    }
    function retourne(P) { return P.map(function (p) { return [p[0], 1 - p[1]]; }).reverse(); }
    function echange(P) { return P.map(function (p) { return [p[1], p[0]]; }).reverse(); }
    var Q = C.map(function (p) { return p.slice(); }); if (A.aire2(Q) < 0) Q.reverse(); if (!i) Q = echange(Q); Q = Q.map(function (p) { return [p[0], de + p[1] * (a - de)]; });
    if (a < 0.98) Q = plafond(Q, a); if (de > 0.02) Q = retourne(plafond(retourne(Q), 1 - de)); if (!i) Q = echange(Q);
    return Q.map(function (p) { return [Math.round(p[0] * 1e4) / 1e4, Math.round(p[1] * 1e4) / 1e4]; });
  }
  // ------------------------------------------------------------ du dessin au meuble
  // Sans guillemets : la relecture des projets les retire des textes (atelier.js, charger), et la vue passerait pour changée.
  function signature(pr, k) { if (k === "arriere") return JSON.stringify(pr.arriere ? [pr.arriere.contour, pr.arriere.segments] : null).replace(/"/g, ""); return JSON.stringify(k === "face" ? (pr.dessin ? [pr.dessin.contour, deFace(pr)] : null) : pr[CLES[k]] || null).replace(/"/g, ""); }
  // Les étagères et les séparations venues d'un trait tracé sur un côté ou sur le dessus portent le nom de cette vue (v) : elles se
  // redessinent là, pas sur la face.
  function deFace(pr) { return (pr.dessin.segments || []).filter(function (s) { return !s.v; }); }
  function signeDedans(pr) { return JSON.stringify([pr.cloisons || [], pr.dessin ? (pr.dessin.segments || []).filter(function (s) { return s.v; }) : []]).replace(/"/g, ""); }
  function signatures(pr) { var s = {}; ORDRE.forEach(function (k) { s[k] = signature(pr, k); }); s.dedans = signeDedans(pr); return s; }
  // Avant la 1.68, la profondeur ne suivait pas un dessus ou un côté dessiné plus grand que le volume : il en dépassait, et le meuble
  // n'avait pas cette taille. On le rouvre tel qu'il a été construit.
  function rasseoir(r, pr) {
    Object.keys(CLES).forEach(function (k) {
      var c = r.cartes[k], a = axesVue(k), i = a.indexOf("P"); if (!c || c.vrai || i < 0 || pr.contours && pr.contours[k] != null || !r.vues[k].every(estTrace)) return;
      var b = cadreDe(r.vues[k]), T = r.V1.P, m = i ? [(c.y - b[3]) * c.s, (c.y - b[1]) * c.s] : [(b[0] - c.x) * c.s, (b[2] - c.x) * c.s]; if (m[0] > -0.12 * T && m[1] < 1.12 * T) return;
      var q = placeDe(k, r.V1); r.vues[k] = enTraits(miroir(k, pr[CLES[k]] || RECT), [], q).reduce(function (l, t) { return l.concat(t.length > 2 ? t.slice(1).map(function (p, j) { return [t[j].slice(), p.slice()]; }) : [t]); }, []); r.cartes[k] = { x: q[0], y: q[3], s: r.V1[a[1]] / (q[3] - q[1]), vrai: true };
    });
  }
  // Une face tracée un peu plus courte que les autres a été construite à la taille du meuble. Au retour dans le dessin, ses traits prennent
  // la place que le meuble leur donne aujourd'hui, cotes d'« Ajuster » comprises ; sinon ils restaient à leur ancienne longueur, à côté du
  // volume (Nico, 02/01/2027). vues et cartes changent sur place ; rend les faces qui ont bougé.
  function remplir(vues, cartes, V, pr, contours) {
    var F = (pr.dessin && pr.dessin.contour) || RECT, change = []; if (pr.gen !== "dessin") return change;
    function etendue(C, i) { var l = C.map(function (p) { return p[i]; }); return [Math.min.apply(null, l), Math.max.apply(null, l)]; }
    function tranche(C, i, t) { var c = C && A.coupe(i ? C.map(function (p) { return [p[1], p[0]]; }) : C, t); return c || [0, 1]; }   // où passe ce contour quand l'autre coordonnée vaut t
    function commun(a, b) { var r = [Math.max(a[0], b[0]), Math.min(a[1], b[1])]; return r[1] - r[0] > 0.02 ? r : a; }
    ["face", "droite", "gauche", "dessus", "dessous"].forEach(function (k) {
      var c = cartes[k], t = vues[k], nc = contours && contours[k] != null ? contours[k] : t && t.length; if (!c || !t || !t.length || !nc) return;
      var C = k === "face" ? RECT : pr[CLES[k]] || pr[CLES[OPPOSE[k]]] || RECT, b = cadreDe(t.slice(0, nc)), a = axesVue(k), T = [V[a[0]], V[a[1]]], cote = k === "droite" || k === "gauche", bord = k === "droite" || k === "dessus" ? 0.985 : 0.015;
      var D = [[(b[0] - c.x) * c.s, (b[2] - c.x) * c.s], [(c.y - b[3]) * c.s, (c.y - b[1]) * c.s]], N = D.map(function (m, i) {
        var f = [m[0] / T[i], m[1] / T[i]], mir = !i && enMiroir(k), l = [etendue(C, i)], prof = a[i] === "P"; if (mir) f = [1 - f[1], 1 - f[0]];
        // Une vue peut aussi n'avoir été tracée que là où le meuble passe : un côté moins profond dans un L, un dessus en retrait.
        if (k !== "face") (prof ? cote ? [pr.dessus, pr.dessous] : [pr.profil, pr.profilG] : [F]).forEach(function (X) { if (X) l.push(commun(l[0], tranche(X, prof ? cote ? 1 : 0 : cote ? 1 : 0, bord))); });
        function loin(r) { return Math.abs(r[0] - f[0]) + Math.abs(r[1] - f[1]); }
        var r = l.sort(function (x, y) { return loin(x) - loin(y); })[0]; if (Math.max(Math.abs(r[0] - f[0]), Math.abs(r[1] - f[1])) * T[i] < 6 || m[1] - m[0] < 20) return m;
        if (mir) r = [1 - r[1], 1 - r[0]]; return [r[0] * T[i], r[1] * T[i]];
      });
      if (N[0] === D[0] && N[1] === D[1]) return; change.push(k);
      function va(i, v) { return N[i][0] + (v - D[i][0]) * (N[i][1] - N[i][0]) / (D[i][1] - D[i][0]); }
      vues[k] = t.map(function (x) { return x.map(function (p) { return [c.x + va(0, (p[0] - c.x) * c.s) / c.s, c.y - va(1, (c.y - p[1]) * c.s) / c.s]; }); });
    });
    return change;
  }
  // Les séparations et les étagères d'un côté ont changé dans « Ajuster », ou arrivent par un lien : leurs traits reprennent la place qu'elles ont.
  function redessinerDedans(r, pr) {
    var S = (pr.dessin && pr.dessin.segments || []).filter(function (s) { return s.v; }), K = pr.cloisons || []; if (!S.length && !K.length && !(pr.lu && pr.lu.dedans) || pr.lu && pr.lu.dedans === signeDedans(pr)) return;
    var A1 = pr.params.aile === "interieur" ? A.ailesDe(pr) : [], W = r.V1 || r.V, P = W.P, H = W.H, neuf = {}; ["droite", "gauche", "dessus", "dessous"].forEach(function (k) { if ((r.vues[k] || []).length > (r.contours[k] == null ? 1e9 : r.contours[k])) neuf[k] = []; });
    function aile(d) { return A1.filter(function (a) { return !!a.droite === !!d; })[0]; } function mettre(k, a, b) { (neuf[k] = neuf[k] || []).push([a, b]); }
    K.forEach(function (c) { var k = c.v || (c.d ? "gauche" : "droite"), a = aile(c.d); if (k === "dessus" || k === "dessous") { if (a) mettre(k, [a.x0 / pr.params.L * W.L, c.y * P], [a.x1 / pr.params.L * W.L, c.y * P]); return; } var z = c.z || [0, 1]; mettre(k, [c.y * P, z[0] * H], [c.y * P, z[1] * H]); });
    S.forEach(function (s) {
      if (s.v === "dessus" || s.v === "dessous") { mettre(s.v, [s.a[0] * W.L, 0], [s.a[0] * W.L, P]); return; } var a = aile((s.a[0] + s.b[0]) / 2 > 0.5), y = s.y || [a ? a.y0 / pr.params.P : 0, 1]; mettre(s.v, [y[0] * P, s.a[1] * H], [y[1] * P, s.b[1] * H]);
    });
    Object.keys(neuf).forEach(function (k) {
      var n = r.contours[k] == null ? r.vues[k].length : r.contours[k], t = r.vues[k].slice(0, n), x = axesVue(k), c = r.cartes && r.cartes[k], q = null;
      if (!c) { q = n ? lire(t, false, k) : null; q = q && !q.ouvert ? q.cadre : placeDe(k, W); c = { x: q[0], y: q[3], s: W[x[1]] / (q[3] - q[1]), vrai: true }; if (r.cartes) r.cartes[k] = c; }
      r.vues[k] = t.concat(neuf[k].map(function (s) { return s.map(function (p) { return [c.x + (enMiroir(k) ? W[x[0]] - p[0] : p[0]) / c.s, c.y - p[1] / c.s]; }); })); r.contours[k] = n; if (r.neuves.indexOf(k) < 0) r.neuves.push(k);
    });
  }
  // Ouvre le dessin d'un projet : { vues, V, origine, neuves (vues redessinées depuis les plans 2D) }.
  function ouvrir(pr) {
    var r = { vues: { face: [], droite: [], gauche: [], dessus: [], dessous: [], arriere: [] }, V: { L: 1000, H: 1800, P: 400 }, origine: {}, neuves: [], contours: {} };
    if (!pr) return r;
    r.V = { L: pr.params.L, H: pr.params.H || 900, P: pr.params.P, regle: true }; r.origine = copie(pr.traitsOrigine) || {}; var places = copie(pr.places) || null;
    if (pr.gen === "dessin" || pr.gen === "plateau") ORDRE.forEach(function (k) {
      if (k === "arriere" && !pr.arriere) return;
      var f2 = k === "face" ? pr.dessin : k === "arriere" ? pr.arriere : null, t = (k === "face" ? pr.traits : (pr.traitsVues || {})[k]) || [], g = f2 ? f2.contour : k === "face" ? null : pr[CLES[k]], u = r.V[AXES[k][0]] / r.V[AXES[k][1]];
      if (pr.lu ? String(pr.lu[k]).replace(/"/g, "") !== signature(pr, k) : !t.length && g) {
        // Les plans 2D ont changé cette vue depuis : on repart de la forme d'aujourd'hui, le premier dessin reste gardé.
        if (t.length && !r.origine[k]) r.origine[k] = copie(t);
        r.vues[k] = g ? enTraits(miroir(k, g), f2 ? f2.segments.filter(function (s) { return !s.v; }).map(function (s) { return { a: miroir(k, [s.a])[0], b: miroir(k, [s.b])[0] }; }) : [], placeDe(k, r.V)) : [];
        r.neuves.push(k); if (r.vues[k].length) r.contours[k] = 1; return;
      }
      if (t.length && pr.contours && pr.contours[k] != null) r.contours[k] = Math.min(pr.contours[k], t.length);
      if (t.length && places && places[k]) { r.vues[k] = copie(t); return; }
      var lu = t.length && r.contours[k] !== 0 ? lire(r.contours[k] == null ? t : t.slice(0, r.contours[k]), false, k) : null; r.vues[k] = lu ? etirer(copie(t), lu.cadre, u) : copie(t); if (t.length) places = null;
    });
    // La face vient d'être refaite d'après le meuble : les étagères de l'aile y sont. Les mêmes traits quittent le côté où ils étaient tracés.
    if (pr.gen === "dessin" && pr.params.aile === "interieur" && r.neuves.indexOf("face") >= 0) ["droite", "gauche"].forEach(function (k) {
      var l = r.neuves.indexOf(k) < 0 && r.vues[k].length && r.contours[k] == null ? lire(r.vues[k], false, k) : null; if (!l || l.ouvert || !l.segments.length) return;
      r.vues[k] = enTraits(miroir(k, pr[CLES[k]] || RECT), [], placeDe(k, r.V)); r.neuves.push(k);
    });
    // Chaque face reprend sa place dans le volume : une partie basse n'est pas étirée sur toute la hauteur. V1 : les cotes d'alors.
    if (places && !r.neuves.length && ORDRE.every(function (k) { return !r.vues[k].length || places[k]; })) { r.V1 = Object.assign({ regle: true }, places.V); r.cartes = {}; ORDRE.forEach(function (k) { if (r.vues[k].length) r.cartes[k] = places[k]; }); rasseoir(r, pr); }
    else if (places) ORDRE.forEach(function (k) {
      var t = r.vues[k], n = r.contours[k], ici = t.length && r.neuves.indexOf(k) < 0 && places[k], lu = ici ? lire(n == null ? t : t.slice(0, n), false, k) : null;
      if (ici && n === 0) {   // rien que des traits de l'intérieur : ils gardent leur place dans le volume
        var c = places[k], x = AXES[k], z = placeDe(k, r.V), s = r.V[x[1]] / (z[3] - z[1]); r.vues[k] = t.map(function (l) { return l.map(function (p) { return [z[0] + (p[0] - c.x) * c.s * r.V[x[0]] / places.V[x[0]] / s, z[3] - (c.y - p[1]) * c.s * r.V[x[1]] / places.V[x[1]] / s]; }); }); return;
      }
      if (lu) r.vues[k] = etirer(t, lu.cadre, r.V[AXES[k][0]] / r.V[AXES[k][1]]); });
    // Les niveaux et les colonnes dessinés à part, à leur place dans le volume d'aujourd'hui.
    if (pr.gen === "dessin" && pr.zones && pr.zones.length) {
      r.V.t = {}; r.cartesZ = {}; pr.zones.forEach(function (z) {
        r.V.t[z.k] = { a: z.a, b: z.b, vide: !!z.vide }; var t = (pr.traitsVues || {})[z.k] || [], c = pr.places && pr.places[z.k], W = pr.places && pr.places.V, q = placeDe(z.k, r.V);
        if (c && t.length && W && axesVue(z.k).every(function (d) { return W[d] === r.V[d]; })) { r.vues[z.k] = copie(t); r.cartesZ[z.k] = copie(c); return; }
        r.vues[z.k] = z.c ? enTraits(z.c, [], q) : []; r.cartesZ[z.k] = { x: q[0], y: q[3], s: r.V[axesVue(z.k)[1]] / (q[3] - q[1]) };
      });
    }
    if (pr.gen === "dessin") redessinerDedans(r, pr);
    if (pr.gen === "meuble") {
      // Un modèle : son contour et ses étagères, pour en dessiner un autre à partir de lui.
      var s = [], cs = A.cases(pr.layout || { etageres: [], montants: [] });
      cs.forEach(function (c) { if (c.y0 > 0.02) s.push({ a: [c.x0, c.y0], b: [c.x1, c.y0] }); if (c.x0 > 0.02) s.push({ a: [c.x0, c.y0], b: [c.x0, c.y1] }); });
      s = s.filter(function (x, i) { return !s.some(function (y, j) { return j < i && JSON.stringify(x) === JSON.stringify(y); }); });
      r.vues.face = enTraits(RECT, s, placeDe("face", r.V));
    }
    return r;
  }
  // Ce qui a été compris ne tient pas debout : un panneau sans profondeur, une vue ignorée, un projet refusé.
  function impossible(q) { var R = A.calculer(A.identifier(copie(q))); return !!R.bloquants.length || R.alertes.some(function (t) { return /n'a plus de profondeur|n'est pas cohérente/.test(t); }); }
  var LECTURE = A.LECTURE, CLES_FORME = ["profil", "profilG", "dessus", "dessous"];
  // Rend { pr, dit, perdus } ou { erreur, vue }. o : { vues, depart (JSON par vue), ancien, V, libre, accroche, caler (false : garder les places dessinées), echelles (mm par unité de feuille), dites, params (dits dans la discussion), origine, id, nom }.
  function construire(o) {
    o = Object.assign({}, o); o.vues = Object.assign({}, o.vues); ORDRE.forEach(function (k) { o.vues[k] = o.vues[k] || []; }); var vues0 = o.vues;
    var lus = {}, dit = [], V = copie(o.V), dites = o.dites || {}, mauvais = null, bp = o.params || {};
    // D'un côté le contour de chaque vue (o.vues), de l'autre ce qui est tracé dedans (INT). brut : tout, tel que dessiné. o.contours : combien
    // de traits font le contour ; sans lui, un côté où rien ne redessine le meuble ne change pas sa forme.
    var brut = o.vues, INT = {}, nc = copie(o.contours) || {}, mms = {};
    if (o.cartes) { ORDRE.forEach(function (k) { var c = o.cartes[k], t = brut[k].slice(0, nc[k] == null ? 1e9 : nc[k]); mms[k] = c ? t.map(function (l) { return l.map(function (p) { return [(p[0] - c.x) * c.s, (c.y - p[1]) * c.s]; }); }) : []; }); ["droite", "gauche"].forEach(function (k) { if (seulDedans(o.V, k, mms, o.libre)) nc[k] = 0; }); }
    ORDRE.forEach(function (k) { if (nc[k] == null || nc[k] >= brut[k].length) return; if (o.vues === brut) { o.vues = Object.assign({}, brut); } INT[k] = brut[k].slice(nc[k]); o.vues[k] = brut[k].slice(0, nc[k]); }); vues0 = o.vues;
    // Rien qu'une ligne sur une face : l'arête de la face voisine, tombée du mauvais côté. Ce n'est pas une vue.
    ORDRE.forEach(function (k) {
      if (!(o.vues[k] || []).length || !ORDRE.some(function (j) { return j !== k && (o.vues[j] || []).length; })) return;
      var c = cadreDe(o.vues[k]), r = (c[2] - c[0]) / Math.max(c[3] - c[1], 1e-6) / (V[AXES[k][0]] / V[AXES[k][1]]);
      if (r < 0.2 || r > 5) { if (o.vues === vues0) o.vues = copie(vues0); o.vues[k] = []; }
    });
    ORDRE.forEach(function (k) { if (!(o.vues[k] || []).length) return; lus[k] = lire(o.accroche ? accrocher(o.vues[k]) : o.vues[k], o.libre, k); if (!lus[k] && !mauvais) mauvais = k; });
    // Un côté dessiné en 3D garde la profondeur qu'on lui a donnée sur le volume, même si le trait ne monte pas tout à fait en haut.
    ["droite", "gauche"].forEach(function (k) { if (lus[k] && o.echelles && o.echelles[k]) lus[k].ratio = (lus[k].cadre[2] - lus[k].cadre[0]) * o.echelles[k] / o.V.H; });
    // De face et de dos, ce qui est tracé dedans se lit avec le contour ; sans contour, le meuble est un rectangle.
    ["face", "arriere"].forEach(function (k) {
      if (!(INT[k] || []).length || lus[k] && lus[k].ouvert) return; var c = (o.cartes || {})[k], W = o.V[AXES[k][0]], H1 = o.V[AXES[k][1]], K = o.parties && c && lus[k] && lus[k].cadre;
      // Le fond d'un L se dessine en vraies mesures : un contour esquissé un peu trop large ou trop haut ne décale pas ce qu'on y a tracé.
      if (K) INT[k] = INT[k].map(function (t) { return t.map(function (p) { return [K[0] + (p[0] - c.x) * c.s / W * (K[2] - K[0]), K[3] - (c.y - p[1]) * c.s / H1 * (K[3] - K[1])]; }); });
      var q = c ? [c.x, c.y - H1 / c.s, c.x + W / c.s, c.y] : placeDe(k, o.V), l = lus[k] || { ratio: (q[2] - q[0]) / (q[3] - q[1]), contour: copie(RECT), segments: [], droit: true, cadre: q, net: true, nets: 0, exact: true };
      lus[k] = avecDedans(l, lus[k] ? o.vues[k] : [], INT[k], o.libre, k, o.accroche); mauvais = mauvais === k ? null : mauvais;
    });
    // Un côté où il manque des traits, en face d'un côté complet : si tout ce qui est dessiné suit la même forme, c'est elle.
    // Refermé au plus court, un L perdait sa marche et devenait une diagonale.
    [["droite", "gauche"], ["gauche", "droite"], ["dessus", "dessous"], ["dessous", "dessus"]].forEach(function (c) {
      var k = c[0], l = lus[k], m = lus[c[1]]; if (!l || !m || !(l.ferme || l.ouvert) || m.ferme || m.ouvert || (l.segments || []).length) return;
      var C = m.contour.map(function (p) { return [1 - p[0], p[1]]; }).reverse(), q = cadreDe(o.vues[k]), T = Math.max(q[2] - q[0], q[3] - q[1]);
      if (k === "dessus" || k === "dessous") C = miroir("dessous", m.contour);
      if (!o.vues[k].every(function (t) { return dense(t, T / 60).every(function (p) { var f = fraction(q, p); return C.some(function (a, i) { return versSegment(f, a, C[(i + 1) % C.length]) < 0.09; }); }); })) return;
      if (l.contour.length === C.length && !l.ouvert) return;
      lus[k] = Object.assign({}, l, { contour: C, droit: m.droit, ouvert: false }); dit.push("Il manquait des traits sur " + LA[k] + " : Aplomb lui a donné la même forme que " + LA[c[1]] + ".");
    });
    if (mauvais) return { vue: mauvais, erreur: mauvais === "face" ? "De face, dessine au moins le contour du meuble." : "Aplomb n'arrive pas à lire " + LA[mauvais] + " : dessine un contour fermé, ou efface cette vue." };
    if (!ORDRE.some(function (k) { return lus[k]; })) return { vue: "face", erreur: "Dessine le meuble de face, ou de dessus pour un plan de travail seul." };
    // Les niveaux et les colonnes : lus à part, ils gardent la place exacte qu'on leur a donnée dans le volume.
    var tranches = Object.keys(o.V.t || {}).filter(function (k) { return zone(k); }), lusZ = {}, rate = null;
    tranches.forEach(function (k) { var t = o.vues[k] || []; if (!t.length) return; lusZ[k] = lire(o.accroche ? accrocher(t) : t, o.libre, base(k)); if ((!lusZ[k] || lusZ[k].ouvert) && !rate) rate = k; });
    if (rate) return { vue: rate, erreur: "La forme de " + (rate.charAt(0) === "N" ? "ce niveau" : "cette colonne") + " n'est pas fermée : complète son contour, ou efface-le." };
    // L'arrière seul : vu de dos, le contour du meuble est le même, en miroir.
    if (!lus.face && lus.arriere && !lus.arriere.ouvert) { lus.face = Object.assign({}, lus.arriere, { contour: miroir("arriere", lus.arriere.contour), segments: [] }); dit.push("Tu n'as pas dessiné la face : Aplomb a repris le contour de l'arrière."); }
    var plan = lus.dessus || lus.dessous, gen = enPlateau(lus) ? "plateau" : "dessin", lim = limites(gen === "plateau");
    var pr = o.ancien ? copie(o.ancien) : null, repris = !!(pr && !pr.modele && (pr.gen === "dessin" || pr.gen === "plateau")), neuf = !repris || pr.gen !== gen;
    // Un dessin à main levée lu par une version plus ancienne est relu en entier.
    var vieux = !!(repris && (pr.lecture || 1) < LECTURE && ORDRE.some(function (k) { return brut[k].some(aMain); }));
    if (vieux && pr.retouches) Object.keys(pr.retouches).forEach(function (c) { if (/^[sj]\d/.test(c)) { delete pr.retouches[c].dx; delete pr.retouches[c].dz; } });
    function avant(k) { var l = o.depart && o.depart[k] ? JSON.parse(o.depart[k]) : [], n = o.departN ? o.departN[k] : o.ancien && o.ancien.contours && o.ancien.contours[k] != null ? o.ancien.contours[k] : nc[k]; return n == null ? [l, []] : [l.slice(0, n), l.slice(n)]; }
    function changeTour(k) { return neuf || vieux && (o.vues[k] || []).some(aMain) || !o.depart || JSON.stringify(o.vues[k] || []) !== JSON.stringify(avant(k)[0]); }
    function changeDedans(k) { return neuf || vieux && (INT[k] || []).some(aMain) || !o.depart || JSON.stringify(INT[k] || []) !== JSON.stringify(avant(k)[1]); }
    function change(k) { return changeTour(k) || (k === "face" || k === "arriere") && changeDedans(k); }
    if (neuf) {
      pr = { id: repris ? pr.id : o.id || "p-" + Date.now(), nom: (repris && pr.nom) || o.nom || (gen === "plateau" ? "Mon plan de travail" : "Mon meuble"), gen: gen, params: {}, cellules: [], discussion: (pr && pr.discussion) || undefined };
      pr.params = gen === "dessin" ? { mat: "mela18", fond: "hdf", pose: "sol", reglables: true, joues: true } : { mat: "pdt38" };
    }
    Object.keys(bp).forEach(function (c) { if (c === "L" || c === "H" || c === "P") V[c] = bp[c]; else if (c !== "mat" || gen === "dessin" || A.PLANS.indexOf(bp[c]) >= 0) pr.params[c] = bp[c]; });
    var planL = lus.dessus && !lus.dessus.droit ? lus.dessus.contour : lus.dessous && !lus.dessous.droit ? miroir("dessous", lus.dessous.contour) : null;
    // Un côté dessiné à la profondeur que le L lui laisse prend sa place dans la profondeur du meuble.
    function surPlan(k, c, m) {
      var x = k === "droite" ? 0.97 : 0.03, y = []; planL.forEach(function (a, i) { var b = planL[(i + 1) % planL.length]; if ((a[0] - x) * (b[0] - x) < 0) y.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); });
      var y0 = Math.min.apply(null, y), y1 = Math.max.apply(null, y); if (y.length !== 2 || y1 - y0 > 0.9 || Math.abs(y1 - y0 - m) > 0.15) return c;
      return c.map(function (p) { return [Math.round((y0 + p[0] * (y1 - y0)) * 1e4) / 1e4, p[1]]; });
    }
    // À l'échelle (en 3D, sur la grille), chaque vue a sa vraie place dans la profondeur : un retrait de 20 cm reste un retrait de 20 cm.
    // Les vues s'accordent avant la lecture : ce que le dessus dit du mur n'est pas redit par les côtés.
    function aSaPlace() {
      var COTES = ["droite", "gauche"].filter(function (k) { return lus[k] && !lus[k].ouvert; }), PLANS = ["dessus", "dessous"].filter(function (k) { return lus[k] && !lus[k].ouvert; }), P = o.V.P, tol = Math.max(30, 0.05 * P), F = {}, E = {};
      // Tracée au trait droit ou à l'échelle, une vue est à sa vraie place ; une esquisse à main levée, ou un trait bien plus grand que le
      // volume, remplit la profondeur.
      function vrai(k) { var c = (o.cartes || {})[k], l = lus[k], i = COTES.indexOf(k) < 0; return !!c && (c.vrai || o.vues[k].every(estTrace) && (i ? l.cadre[3] - l.cadre[1] : l.cadre[2] - l.cadre[0]) * c.s < P + 2 * tol); }
      if (gen !== "dessin" || !(COTES.length + PLANS.length) || !COTES.concat(PLANS).some(vrai)) return null;
      // Les contours dans le repère du meuble, la profondeur en mm.
      COTES.concat(PLANS).forEach(function (k) {
        var c = o.cartes[k] || { x: 0, y: 0, s: 1 }, l = lus[k], i = COTES.indexOf(k) >= 0 ? 0 : 1, a = i ? (c.y - l.cadre[3]) * c.s : (l.cadre[0] - c.x) * c.s, b = i ? (c.y - l.cadre[1]) * c.s : (l.cadre[2] - c.x) * c.s, C = miroir(k, l.contour);
        if (!vrai(k)) { a = 0; b = P; } else if (k === "gauche") { var z = P - b; b = P - a; a = z; } if (Math.abs(a) < tol) a = 0; if (Math.abs(b - P) < tol) b = P;
        F[k] = C.map(function (p) { var v = a + p[i] * (b - a); return i ? [p[0], v] : [v, p[1]]; }); E[k] = [a, b];
      });
      if (COTES.concat(PLANS).every(function (k) { return E[k][0] === 0 && E[k][1] === P; }) && !(COTES.length === 2 && PLANS.length)) return null;
      function bornes(k, t) { var c = A.coupe(PLANS.indexOf(k) >= 0 ? F[k].map(function (p) { return [p[1], p[0]]; }) : F[k], t); return c || E[k]; }
      function deplacer(k, t) {   // t(valeur, devant) : la nouvelle profondeur d'un point, selon qu'il est sur l'avant ou sur le mur
        // Un coin se juge de part et d'autre : pile sur un décrochement, le coin rentrant du mur passait pour un point de l'avant.
        var i = PLANS.indexOf(k) >= 0 ? 1 : 0; F[k] = F[k].map(function (p) {
          var b = [-0.006, 0.006].map(function (d) { return bornes(k, borne(p[1 - i] + d, 0.002, 0.998)); }), e = [0, 1].map(function (q) { return Math.min(Math.abs(p[i] - b[0][q]), Math.abs(p[i] - b[1][q])); }), v = t(p[i], e[0] <= e[1]);
          return i ? [p[0], v] : [v, p[1]];
        }); E[k] = [0, 1].map(function (q) { return (q ? Math.max : Math.min).apply(null, F[k].map(function (p) { return p[i]; })); });
      }
      // Une marche franche sur l'avant d'un plan : sa moitié gauche ou droite recule.
      function marcheDevant(k) { return F[k].some(function (a, i) { var b = F[k][(i + 1) % F[k].length]; return Math.abs(a[0] - b[0]) < 0.012 && Math.abs(a[1] - b[1]) > 30 && a[0] > 0.05 && a[0] < 0.95 && Math.abs(bornes(k, Math.min(a[0], b[0]) - 0.004)[0] - bornes(k, Math.max(a[0], b[0]) + 0.004)[0]) > 30; }); }
      // Un dessus esquissé à côté d'un côté à l'échelle : c'est le côté qui dit jusqu'où va le meuble à cet endroit.
      PLANS.forEach(function (k) {
        if (vrai(k)) return; var N = COTES.filter(vrai).map(function (j) { return [bornes(k, j === "droite" ? 0.985 : 0.015)[1], E[j][1]]; }).sort(function (x, y) { return x[0] - y[0]; }); N = [[0, 0]].concat(N);
        if (N.length < 3 || N.some(function (n, i) { return i && (n[0] - N[i - 1][0] < 30 || n[1] - N[i - 1][1] < 30); })) return;
        deplacer(k, function (v) { for (var i = 1; i < N.length - 1 && v > N[i][0]; i++); return N[i - 1][1] + (v - N[i - 1][0]) * (N[i][1] - N[i - 1][1]) / (N[i][0] - N[i - 1][0]); });
      });
      // L'avant que personne ne dessine plus en avant est à zéro : un dessus posé en retrait, sur la partie haute, ne raccourcit pas le bas.
      var av = function (l) { return Math.min.apply(null, l.map(function (k) { return E[k][0]; })); };
      // Un dessus qui a aussi sa marche devant garde son retrait en haut, et le bas suit la même marche depuis l'avant : ramené partout à
      // l'avant, le retrait du haut et celui du côté ne s'ajoutaient plus.
      var marche = PLANS.some(marcheDevant) && COTES.some(function (k) { return A.cranDe(F[k].map(function (p) { return [p[0] / P, p[1]]; }), 1); });
      if (marche && E.dessus && (av(PLANS) > 30 || E.dessous && E.dessus[0] - E.dessous[0] > 30)) {
        if (!E.dessous) { PLANS.push("dessous"); F.dessous = F.dessus.slice(); E.dessous = E.dessus.slice(); }
        var r0 = E.dessous[0]; if (r0 > 30) deplacer("dessous", function (v, devant) { return devant ? Math.max(0, v - r0) : v; });
        voulues = ["dessus"];
      }
      [COTES, PLANS].forEach(function (l) { var m = l.length ? av(l) : 0; if (m > 0) l.forEach(function (k) { deplacer(k, function (v, devant) { return devant ? Math.max(0, v - m) : v; }); }); });
      // Un côté aussi profond que le dessus le dit à cet endroit : c'est le dessus qui donne le mur. Moins profond que lui : le côté l'emporte.
      var D1 = PLANS.length ? Math.max.apply(null, PLANS.map(function (k) { return E[k][1]; })) : P, D2 = COTES.length ? 0 : P;
      COTES.forEach(function (k) {
        var au = PLANS.length ? Math.max.apply(null, PLANS.map(function (j) { return bornes(j, k === "droite" ? 0.985 : 0.015)[1]; })) : null, av2 = PLANS.length ? Math.min.apply(null, PLANS.map(function (j) { return bornes(j, k === "droite" ? 0.985 : 0.015)[0]; })) : 0, e0 = E[k].slice();
        if (au != null && Math.abs(e0[1] - au) <= 1.6 * tol) { deplacer(k, function (v, devant) { return !devant && v > e0[1] - 1 ? 1e6 : v; }); D2 = Math.max(D2, D1); } else D2 = Math.max(D2, e0[1]);
        if (av2 > 0 && Math.abs(e0[0] - av2) <= 1.6 * tol) deplacer(k, function (v, devant) { return devant && v < e0[0] + 1 ? 0 : v; });
      });
      var W = Math.min(D1, D2); W = bp.P || (Math.abs(W - P) < 1 ? P : dix(borne(W, lim.P[0], lim.P[1])));
      // Deux côtés presque pareils se règlent l'un sur l'autre, à trois centimètres près.
      if (COTES.length === 2) [0, 1].forEach(function (i) { var m = i ? 35 / o.V.H : 35; F.gauche = F.gauche.map(function (p) { var b = null, d = m; F.droite.forEach(function (q) { if (Math.abs(q[i] - p[i]) < d) { d = Math.abs(q[i] - p[i]); b = q[i]; } }); if (b == null) return p; p = p.slice(); p[i] = b; return p; }); });
      var r = { P: W }; COTES.concat(PLANS).forEach(function (k) { var i = PLANS.indexOf(k) >= 0 ? 1 : 0, C = propre(F[k].map(function (p) { p = p.slice(); p[i] = Math.round(borne(p[i] / W, 0, 1) * 1e4) / 1e4; return p; })); r[k] = C && !estDroit(C) ? C : null; if (!C) r.rate = true; });
      return r.rate ? null : r;
    }
    // Ce qui est tracé à l'intérieur d'un côté ou du dessus, dans le repère du meuble, en mm : [profondeur depuis l'avant, hauteur], ou
    // [largeur, profondeur].
    function dansLeMeuble(k) {
      var l = lus[k], c = (o.cartes || {})[k], x = AXES[k], T = [o.V[x[0]], o.V[x[1]]], P1 = [pr.params[x[0]], pr.params[x[1]]], juste = !!c && (!l || c.vrai || !!o.parties && k !== "dessus" && k !== "dessous" || o.vues[k].every(estTrace)), b = l ? l.cadre : placeDe(k, o.V), r = [];
      function ou(p) { var m = juste ? [(p[0] - c.x) * c.s, (c.y - p[1]) * c.s] : fraction(b, p).map(function (f, i) { return f * T[i]; }); if (enMiroir(k)) m[0] = T[0] - m[0]; return m.map(function (v, i) { return borne(Math.abs(T[i] - P1[i]) < 1 || x[i] === "P" ? v : v * P1[i] / T[i], 0, P1[i]); }); }
      if (l && !l.ouvert) (l.segments || []).forEach(function (s) { r.push([s.a, s.b].map(function (f) { return ou([b[0] + f[0] * (b[2] - b[0]), b[3] - f[1] * (b[3] - b[1])]); })); });
      if ((INT[k] || []).length) rayons(INT[k], Math.max(b[2] - b[0], b[3] - b[1]), o.libre, k).forEach(function (s) { r.push(s.map(ou)); });
      return r;
    }
    // Les séparations et les étagères tracées sur un côté ou sur le dessus (Nico, 02/01/2027). Debout dans l'aile d'un L, un trait la partage
    // là où il est ; couché, il y pose une étagère, qui s'arrête à la séparation quand il s'y arrête. Rien ici ne change la forme du meuble.
    function poserDedans() {
      var r = { n: 0, cloisons: 0, debout: 0, couche: 0, plan: 0 }, p = pr.params, P = p.P, H = p.H, toutes = p.aile === "interieur" && p.joues ? A.ailesDe(pr) : [], l = toutes, vus = ["droite", "gauche", "dessus", "dessous"].filter(function (k) { return lus[k] && !lus[k].ouvert && (lus[k].segments || []).length || (INT[k] || []).length || changeDedans(k); }); function r5(x) { return Math.round(x * 1e5) / 1e5; }
      if (o.parties && toutes.length) auCoin(toutes); var av = JSON.stringify([pr.dessin.segments, pr.cloisons || []]); pr.dessin.segments = pr.dessin.segments.filter(function (s) { return vus.indexOf(s.v) < 0; }); var K = (pr.cloisons || []).filter(function (c) { return vus.indexOf(c.v) < 0; }), couches = [];
      function aile(k, y, z) { return l.filter(function (a) { return y[0] < a.y1 - 20 && y[1] > a.y0 + 20 && z[0] < a.z1 - 40 && z[1] > a.z0 + 40; }).sort(function (a, b) { return (k === "droite" ? 1 : -1) * ((b.droite ? 1 : 0) - (a.droite ? 1 : 0)); })[0]; }
      function cloison(k, a, y, z) {
        var c = { d: !!a.droite, y: r5(y / P), v: k }; if (z && (z[0] > a.z0 + 0.06 * H || z[1] < a.z1 - 0.06 * H)) c.z = [r5(z[0] < a.z0 + 0.06 * H ? 0 : z[0] / H), r5(z[1] > a.z1 - 0.06 * H ? 1 : z[1] / H)];
        var b = c.z || [0, 1]; if (K.some(function (o) { var d = o.z || [0, 1]; return !!o.d === c.d && Math.abs(o.y - c.y) * P < 40 && Math.min(d[1], b[1]) - Math.max(d[0], b[0]) > 0.03; })) return; K.push(c); r.cloisons++;
      }
      // Dessinée partie par partie, chaque aile a sa vue : l'intérieur de l'aile gauche se voit du côté droit, et l'inverse.
      function sienne(k) { return !o.parties || k !== "droite" && k !== "gauche" ? toutes : toutes.filter(function (a) { return !!a.droite === (k === "gauche"); }); }
      vus.forEach(function (k) { l = sienne(k); dansLeMeuble(k).forEach(function (s) {
        var d = [Math.abs(s[0][0] - s[1][0]), Math.abs(s[0][1] - s[1][1])], lg = Math.hypot(d[0], d[1]), i = d[0] < 0.2 * lg ? 0 : d[1] < 0.2 * lg ? 1 : -1, v = i < 0 ? 0 : (s[0][i] + s[1][i]) / 2, e = i < 0 ? [0, 0] : [Math.min(s[0][1 - i], s[1][1 - i]), Math.max(s[0][1 - i], s[1][1 - i])], a;
        if (k === "dessus" || k === "dessous") {
          if (i === 1) { a = l.filter(function (z) { return v > z.y0 + 20 && v < z.y1 + 40 && Math.min(e[1], z.x1) - Math.max(e[0], z.x0) > 0.4 * (z.x1 - z.x0); })[0]; if (a) { cloison(k, a, v); return; } }
          if (i === 0 && !l.some(function (z) { return v > z.x0 + 30 && v < z.x1 - 30 && Math.min(e[1], z.y1) - Math.max(e[0], z.y0) > 60; })) {
            var h = A.coupe(pr.dessin.contour.map(function (q) { return [q[1], q[0]]; }), v / p.L); if (h) { if (!pr.dessin.segments.some(function (o) { return Math.abs(o.a[0] - o.b[0]) < 0.02 && Math.abs((o.a[0] + o.b[0]) / 2 * p.L - v) < 40; })) { pr.dessin.segments.push({ a: [r5(v / p.L), r5(h[0])], b: [r5(v / p.L), r5(h[1])], v: k }); r.n++; } return; }
          } r.plan++; return;
        }
        if (i === 0) { a = aile(k, [v - 20, v + 20], e); if (a) cloison(k, a, v, e); else r.debout++; }
        else if (i === 1) couches.push({ k: k, z: v, y: e }); else r.couche++;
      }); });
      couches.forEach(function (c) {
        var pris = false; sienne(c.k).forEach(function (a) {
          if (c.z < a.z0 + 40 || c.z > a.z1 - 40 || Math.min(c.y[1], a.y1) - Math.max(c.y[0], a.y0) < 60) return;
          // Elle va d'un panneau debout à l'autre : ceux que le trait touche, sinon ceux qui l'entourent.
          var B = [a.y0, P].concat(K.filter(function (o) { var z = o.z || [0, 1]; return !!o.d === !!a.droite && z[0] * H < c.z && z[1] * H > c.z; }).map(function (o) { return o.y * P; })).sort(function (u, v) { return u - v; }), i0 = 0, i1 = B.length - 1, m = borne((c.y[0] + c.y[1]) / 2, a.y0 + 1, P - 1); if (c.y[1] >= a.y1 - 60) c.y[1] = P;
          // Le trait s'arrête au coin et l'étagère continue jusqu'au mur : la distance se compte du coin.
          var D2 = B.slice(0, -1).concat([a.y1]), haut = Math.min(c.y[1], a.y1); D2.forEach(function (v, i) { if (Math.abs(v - c.y[0]) < Math.abs(D2[i0] - c.y[0])) i0 = i; if (Math.abs(v - haut) <= Math.abs(D2[i1] - haut)) i1 = i; }); if (i1 <= i0) { i0 = 0; while (i0 < B.length - 2 && B[i0 + 1] < m) i0++; i1 = i0 + 1; }
          if (B.length === 2 && Math.min(c.y[1], a.y1) - Math.max(c.y[0], a.y0) < 0.35 * (a.y1 - a.y0)) return; pris = true; var q = (a.x0 + a.x1) / 2 / p.L, z = r5(c.z / H), y = i0 === 0 && i1 === B.length - 1 ? null : [r5(B[i0] / P), r5(B[i1] / P)];
          if (pr.dessin.segments.some(function (o) { return Math.abs(o.a[1] - o.b[1]) < 0.04 && Math.min(o.a[0], o.b[0]) < q && Math.max(o.a[0], o.b[0]) > q && Math.abs((o.a[1] + o.b[1]) / 2 - z) * H < 60 && (!o.y || !y || Math.min(o.y[1], y[1]) - Math.max(o.y[0], y[0]) > 0.02); })) return;
          var n = { a: [r5(a.x0 / p.L), z], b: [r5(a.x1 / p.L), z], v: c.k }; if (y) n.y = y; pr.dessin.segments.push(n); r.n++;
        });
        if (!pris) r.couche++;
      });
      if (K.length) pr.cloisons = K; else delete pr.cloisons; r.neuf = JSON.stringify([pr.dessin.segments, pr.cloisons || []]) !== av; return r;
    }
    // Dessiné partie par partie, le fond s'arrête aux ailes : un trait qui s'arrête un peu avant le coin y va, un trait qui le dépasse s'y
    // arrête. La place derrière l'aile, le calcul la donne : l'étagère y continue jusqu'au côté.
    function auCoin(l) {
      var p = pr.params, L = p.L, H = p.H, S = pr.dessin.segments, perdu = 0; function r5(x) { return Math.round(x * 1e5) / 1e5; }
      pr.dessin.segments = S.map(function (s) {
        if (s.v) return s; var x = [s.a[0] * L, s.b[0] * L], z = [s.a[1] * H, s.b[1] * H], n = { a: s.a.slice(), b: s.b.slice() }, g = x[0] <= x[1] ? 0 : 1, touche = false, debout = Math.abs(x[0] - x[1]) < 0.2 * Math.abs(z[0] - z[1]);
        for (var i = 0; i < l.length; i++) {
          var a = l[i], m = (z[0] + z[1]) / 2, c = a.droite ? a.x0 : a.x1, sens = a.droite ? -1 : 1, e = a.droite ? 1 - g : g;
          if (debout) { var d = ((x[0] + x[1]) / 2 - c) * sens; if (d < -60 && Math.min(Math.max(z[0], z[1]), a.z1) - Math.max(Math.min(z[0], z[1]), a.z0) > 60) { perdu++; return null; } continue; }
          if (m < a.z0 + 20 || m > a.z1 - 20) continue; var ecart2 = (x[e] - c) * sens, face = l.reduce(function (v, b) { return b.droite !== a.droite && m > b.z0 && m < b.z1 ? b.droite ? Math.min(v, b.x0) : Math.max(v, b.x1) : v; }, a.droite ? 0 : L), tol = borne(0.12 * Math.abs(c - face), 80, 300);
          // Une séparation dessinée plus près que le coin tient déjà ce bout.
          if (ecart2 > tol || ecart2 > 0 && S.some(function (o) { var v = o.v ? null : [o.a[0] * L, o.b[0] * L]; return v && Math.abs(v[0] - v[1]) < 30 && Math.abs(v[0] - x[e]) < ecart2 + 1 && Math.min(o.a[1], o.b[1]) * H < m + 30 && Math.max(o.a[1], o.b[1]) * H > m - 30; })) continue;
          if (Math.abs(ecart2) < 0.5) continue; x[e] = c; n[e ? "b" : "a"][0] = r5(c / L); touche = true;
        }
        if (!touche) return s; if ((x[1 - g] - x[g]) < 60) { perdu++; return null; } return Object.assign({}, s, n);
      }).filter(Boolean);
      if (perdu) dit.push((perdu > 1 ? "Des traits du fond sont" : "Un trait du fond est") + " tout entier derrière une aile : dessine-le dans l'aile.");
    }
    function propre(C) { var N = A.nettoyer(C.map(function (p) { return [p[0] * 1000, p[1] * 1000]; })); return N.length > 2 && A.contourSimple(N) ? N.map(function (p) { return [Math.round(p[0] * 10) / 1e4, Math.round(p[1] * 10) / 1e4]; }) : null; }
    // Deux côtés de profondeurs différentes : le plus étroit part du mur, l'autre garde toute la profondeur.
    var cotes = {}, etroit = null, partiel = {}, cran = null, voulues = [];
    ["droite", "gauche"].forEach(function (k) { cotes[k] = lus[k] && !lus[k].droit ? miroir(k, lus[k].contour) : null; });
    var placees = aSaPlace(), plans = { dessus: lus.dessus && !lus.dessus.droit ? lus.dessus.contour : null, dessous: lus.dessous && !lus.dessous.droit ? miroir("dessous", lus.dessous.contour) : null };
    if (placees) { ["droite", "gauche"].forEach(function (k) { if (lus[k]) cotes[k] = placees[k]; }); ["dessus", "dessous"].forEach(function (k) { if (lus[k] || voulues.length) plans[k] = placees[k]; }); planL = plans.dessus || plans.dessous; V.P = placees.P; }
    // Une vue de la feuille, en fractions du volume, à la place exacte où elle est dessinée ; tout près d'un bord, elle y va.
    function enBoite(k, l, seuil) {
      var c = (o.cartes || {})[k], x = axesVue(k), T = [o.V[x[0]], o.V[x[1]]]; function coller(v, t) { var s = Math.max(seuil, 25 / t); return v < s ? 0 : v > 1 - s ? 1 : Math.round(v * 1e4) / 1e4; }
      return function (p) { if (!c) return p.slice(); var q = [l.cadre[0] + p[0] * (l.cadre[2] - l.cadre[0]), l.cadre[3] - p[1] * (l.cadre[3] - l.cadre[1])]; return [coller((q[0] - c.x) * c.s / T[0], T[0]), coller((c.y - q[1]) * c.s / T[1], T[1])]; };
    }
    function dosDessine() {
      var l = lus.arriere, f = o.cartes && o.cartes.arriere && (o.cartes.arriere.vrai || o.vues.arriere.every(estTrace)) ? enBoite("arriere", l, 0.04) : function (p) { return p.slice(); }; function v(p) { var q = f(p); return [Math.round((1 - q[0]) * 1e4) / 1e4, q[1]]; }
      var C = propre(l.contour.map(f)); return C ? { contour: miroir("arriere", C), segments: (l.segments || []).map(function (s) { return { a: v(s.a), b: v(s.b) }; }) } : null;
    }
    function enZone(k) {
      var t = o.V.t[k], l = lusZ[k], s = k.charAt(0) === "N" ? "H" : "V", C = null; if (!l && !t.vide) return null;
      if (l) { var f = enBoite(k, l, 0.03), P1 = V.P / o.V.P; C = propre(l.contour.map(function (p) { var q = f(p), i = s === "H" ? 1 : 0; if (q[i] < 1) q[i] = Math.min(1, q[i] / P1); return q; })); if (!C) return null; }
      return { k: k, s: s, a: t.a, b: t.b, c: C, vide: !!t.vide };
    }
    // Ce qu'une vue occupe de la face, quand elle s'arrête là où la face s'arrête : la partie basse d'un L, ou le haut de sa partie haute.
    function occupe(k) {
      var c = o.cartes && o.cartes[k], l = lus[k], F = lus.face; if (!c || !l || l.droit || l.ouvert || !F || F.ouvert || F.droit) return null;
      var i = k === "droite" || k === "gauche" ? 1 : 0, T = o.V[AXES[k][i]], v = i ? [(c.y - l.cadre[3]) * c.s / T, (c.y - l.cadre[1]) * c.s / T] : [(l.cadre[0] - c.x) * c.s / T, (l.cadre[2] - c.x) * c.s / T];
      if (v[0] < 0.05 && v[1] > 0.95) return null; if (k === "dessous") v = [1 - v[1], 1 - v[0]];
      var bord = F.contour.filter(function (p) { return k === "droite" ? p[0] > 0.97 : k === "gauche" ? p[0] < 0.03 : k === "dessus" ? p[1] > 0.97 : p[1] < 0.03; }).map(function (p) { return p[i]; }), w = [Math.min.apply(null, bord), Math.max.apply(null, bord)];
      return bord.length > 1 && Math.abs(v[0] - w[0]) < 0.06 && Math.abs(v[1] - w[1]) < 0.06 ? w : null;
    }
    if (!planL) ["droite", "gauche"].forEach(function (k) {
      var w = occupe(k); if (!w) return; partiel[k] = w; cotes[k] = enPlace(cotes[k], 1, w[0], w[1]);
      // Le décrochement de la face dit où ce côté s'arrête et où l'autre commence.
      lus.face.contour.forEach(function (a, i) { var b = lus.face.contour[(i + 1) % lus.face.contour.length], lim2 = [Math.min(a[1], b[1]), Math.max(a[1], b[1])]; if (Math.abs(a[0] - b[0]) < 0.02 && a[0] > 0.05 && a[0] < 0.95 && (Math.abs(lim2[0] - w[1]) < 0.06 || Math.abs(lim2[1] - w[0]) < 0.06) && (cran == null || (k === "droite" ? a[0] > cran : a[0] < cran))) cran = a[0]; });
    });
    var planPartiel = ["dessus", "dessous"].map(occupe);
    if (lus.droite && lus.gauche && !placees) {
      var d = V.H * lus.droite.ratio, g = V.H * lus.gauche.ratio, m = Math.min(d, g) / Math.max(d, g);
      if (m < 0.88) { if (!dites.P && !bp.P) V.P = Math.max(d, g); V.P = dix(borne(V.P, lim.P[0], lim.P[1])); }
      // Un L vu de dessus dit déjà qu'un côté est moins profond : le retirer une deuxième fois viderait le meuble.
      if (m < 0.88 && planL) { ["droite", "gauche"].forEach(function (k) { if (cotes[k]) cotes[k] = surPlan(k, cotes[k], (k === "droite" ? d : g) / V.P); }); m = 1; }
      if (m < 0.88) {
        etroit = d < g ? "droite" : "gauche";
        cotes[etroit] = (cotes[etroit] || RECT).map(function (p) { return [Math.round((1 - (1 - p[0]) * m) * 1e4) / 1e4, p[1]]; });
        dit.push((etroit === "droite" ? "Le côté droit" : "Le côté gauche") + " est moins profond : " + A.cm(dix(V.P * m)) + " au lieu de " + A.cm(V.P) + ".");
      }
    }
    if (!o.ancien || neuf || o.V0 && ["L", "H", "P"].some(function (c) { return V[c] !== o.V0[c]; }) || etroit) {
      ["L", "H", "P"].forEach(function (c) { if (gen === "plateau" && c === "H") return; pr.params[c] = Math.round(borne(V[c], lim[c][0], lim[c][1])); });
    }
    // Une face dessinée à la main est relue à chaque fois : ses traits se calent sur les autres vues, qui ont pu changer.
    var bouge = false, face0 = pr.dessin ? JSON.stringify(pr.dessin) : "", relire = !!(lus.face && !lus.face.ouvert && brut.face.some(aMain) && pr.dessin && !change("face"));
    if (gen === "dessin" && (change("face") || !pr.dessin)) {
      bouge = true;
      pr.dessin = lus.face ? { contour: lus.face.contour, segments: lus.face.segments } : { contour: RECT, segments: [] };
      if (!lus.face) dit.push("Tu n'as pas dessiné la face : Aplomb a pris un rectangle.");
      else if (lus.face.ouvert) dit.push("De face, le contour n'était pas fermé : Aplomb a pris le rectangle qui l'entoure.");
    }
    if (gen === "plateau") { if (change("dessus") || change("dessous")) { bouge = true; pr.dessus = lus.dessus ? (lus.dessus.droit ? null : lus.dessus.contour) : lus.dessous.droit ? null : miroir("dessous", lus.dessous.contour); } }
    else {
      var c1 = change("droite") || change("gauche"), c2 = change("dessus") || change("dessous");
      if (c1) { pr.profil = cotes.droite || (lus.droite && cotes.gauche ? RECT : null); pr.profilG = lus.gauche ? cotes.gauche || (cotes.droite ? RECT : null) : null; if (!lus.droite && lus.gauche) { pr.profil = cotes.gauche; pr.profilG = null; } if (pr.raccord) { delete pr.raccord.cotes; delete pr.raccord.x; }
        // Un seul côté dessiné, et seulement sur la partie basse : l'autre partie garde toute sa profondeur.
        if (cran != null && !(lus.droite && lus.gauche)) { pr.profil = partiel.droite ? cotes.droite : RECT; pr.profilG = partiel.gauche ? cotes.gauche : RECT; }
        if (cran != null && pr.profil && pr.profilG) pr.raccord = Object.assign(pr.raccord || {}, { cotes: "marche", x: cran }); }
      if (placees) c1 = c2 = true;
      if (c2) { pr.dessus = !lus.dessus ? null : plans.dessus || (lus.dessous && plans.dessous ? RECT : null); pr.dessous = plans.dessous || (lus.dessous && pr.dessus ? RECT : null); if (!lus.dessus && lus.dessous) { pr.dessus = pr.dessous; pr.dessous = null; } if (planPartiel[0] && pr.dessus) pr.dessus = enPlace(pr.dessus, 0, planPartiel[0][0], planPartiel[0][1]); if (planPartiel[1] && (pr.dessous || !lus.dessus && pr.dessus)) { var pp = enPlace(pr.dessous || pr.dessus, 0, planPartiel[1][0], planPartiel[1][1]); if (pr.dessous) pr.dessous = pp; else pr.dessus = pp; } if (pr.raccord) { delete pr.raccord.plans; delete pr.raccord.z; } }
      if (c1 || c2) { bouge = true; delete pr.vuesLibres; }
      if (change("arriere")) { bouge = true; pr.arriere = lus.arriere && !lus.arriere.ouvert ? dosDessine() : null; if (!pr.arriere) delete pr.arriere; if (lus.arriere && lus.arriere.ouvert) dit.push("À l'arrière, le contour n'était pas fermé : le fond ferme tout le dos."); }
      var z0 = JSON.stringify(pr.zones || null); pr.zones = tranches.map(enZone).filter(Boolean); if (!pr.zones.length) delete pr.zones; if (JSON.stringify(pr.zones || null) !== z0) bouge = true;
      if (relire && (bouge || o.caler === false)) pr.dessin = { contour: lus.face.contour, segments: lus.face.segments };
      if (bouge) {
        // Une différence de profondeur voulue ne s'efface pas ; deux vues opposées presque pareilles prennent la même forme.
        var garde = etroit ? [pr.profil, pr.profilG] : null; if (garde) pr.profilG = null;
        dit = dit.concat(A.accorderVues(pr, voulues).filter(function (t) { return !placees || t.indexOf("presque comme") < 0; })); if (garde) { pr.profil = garde[0]; pr.profilG = garde[1]; }
        pr.params.joues = true; A.raccorder(pr);
        // L'aile d'un L, plus longue que large, s'ouvre sur son long côté ; un choix fait dans « Ajuster » reste.
        if (!pr.params.aile && A.aileAuto(pr)) { pr.params.aile = "interieur"; dit.push((A.ailesDe(pr).length > 1 ? "Les deux ailes de ton U s'ouvrent vers l'intérieur, et leurs bouts sont fermés." : "L'aile de ton L s'ouvre vers l'intérieur, et son bout est fermé.") + " Pour l'inverse, change « L'aile du L s'ouvre » dans les réglages."); }
        if (impossible(pr)) {
          // Des vues qui se contredisent : la forme la plus proche du dessin dont toutes les pièces existent.
          var bon = (pr.dessus ? [["profil", "profilG"], ["dessous"], ["profil", "profilG", "dessous"]] : [["profilG"]]).map(function (l) { var q = copie(pr); l.forEach(function (c) { q[c] = null; }); delete q.raccord; A.raccorder(q); return q; }).filter(function (q) { return !impossible(q); })[0];
          if (bon) { CLES_FORME.forEach(function (c) { pr[c] = bon[c] || null; }); if (bon.raccord) pr.raccord = bon.raccord; else delete pr.raccord; dit.push("Tes vues de côté et de dessus ne vont pas ensemble : Aplomb a gardé la forme " + (pr.dessus ? "vue de dessus." : "du côté droit.")); }
        }
      }
    }
    if (gen === "dessin" && (bouge || ["droite", "gauche", "dessus", "dessous"].some(function (k) { return changeDedans(k) || changeTour(k); }))) {
      var tb = poserDedans(); if (tb.neuf) bouge = true; if (tb.cloisons) dit.push(tb.cloisons > 1 ? (A.ailesDe(pr).length > 1 ? "Les ailes sont partagées par " : "L'aile est partagée par ") + tb.cloisons + " séparations, là où tu les as tracées." : "L'aile est partagée par une séparation, là où tu l'as tracée.");
      if (tb.debout) dit.push((tb.debout > 1 ? "Les traits debout dessinés sur un côté ne sont pas posés" : "Le trait debout dessiné sur un côté n'est pas posé") + " : il n'y a pas d'aile à partager à cet endroit. Une séparation se dessine de face.");
      if (tb.plan) dit.push((tb.plan > 1 ? "Des traits dessinés sur le dessus ne donnent" : "Un trait dessiné sur le dessus ne donne") + " pas de planche à cet endroit : dessine l'étagère ou la séparation de face.");
      if (tb.couche) dit.push(tb.couche > 1 ? "Les étagères dessinées sur un côté ne sont pas posées : de ce côté, le meuble n'est pas ouvert. Dessine-les de face." : "L'étagère dessinée sur un côté n'est pas posée : de ce côté, le meuble n'est pas ouvert. Dessine-la de face.");
    }
    if (gen === "dessin") { if (o.parties) pr.parties = 1; else delete pr.parties; }
    if (gen === "dessin") pr.montants = true;   // une séparation de toute la hauteur passe d'un seul tenant
    if (gen === "dessin" && lus.face && o.caler !== false && !o.libre && (bouge || relire && JSON.stringify(pr.dessin) !== face0)) dit = dit.concat(A.direCalage(A.caler(pr, { fixes: lus.face.nets || 0 })));
    if (relire && JSON.stringify(pr.dessin) !== face0) bouge = true;
    var droits = ["droite", "gauche"].filter(function (k) { return lus[k] && lus[k].redresse && change(k); });
    if (droits.length) dit.push((droits.length > 1 ? "Les deux côtés penchaient" : "Le côté " + (droits[0] === "droite" ? "droit" : "gauche") + " penchait") + " un peu : Aplomb " + (droits.length > 1 ? "les a" : "l'a") + " mis d'équerre. Pour un vrai biais, règle l'angle dans les plans 2D.");
    pr.traits = copie(brut.face); pr.traitsVues = {}; pr.contours = {}; ORDRE.forEach(function (k) { if (brut[k].length && nc[k] != null) pr.contours[k] = Math.min(nc[k], brut[k].length); }); if (!Object.keys(pr.contours).length) delete pr.contours; pr.lecture = LECTURE; pr.daplomb = true; pr.aretes = 2; pr.crans = 1;
    Object.keys(CLES).concat(tranches).forEach(function (k) { if ((brut[k] || []).length) pr.traitsVues[k] = copie(brut[k]); });
    if (o.origine && Object.keys(o.origine).length) pr.traitsOrigine = copie(o.origine);
    if (o.cartes) { pr.places = { V: { L: o.V.L, H: o.V.H, P: o.V.P } }; ORDRE.concat(tranches).forEach(function (k) { if ((brut[k] || []).length && o.cartes[k]) pr.places[k] = copie(o.cartes[k]); }); } else delete pr.places;
    pr.lu = signatures(pr);
    var perdus = !neuf && bouge && gen === "dessin" ? garderEquipement(o.ancien, pr) : [];
    return { pr: A.identifier(pr), dit: dit, perdus: perdus, lus: lus, neuf: neuf };
  }
  // Portes, tiroirs et réglages de pièces : chacun retrouve sa case ou sa pièce dans le nouveau meuble. Rend ce qui n'a plus de place.
  function garderEquipement(avant, pr) {
    var cel = avant.cellules || [], ret = avant.retouches || {}, perdus = []; pr.cellules = []; pr.retouches = {};
    if (!cel.length && !Object.keys(ret).length) return perdus;
    var nu0 = copie(avant); nu0.retouches = {}; var R0 = A.calculer(nu0), R1 = A.calculer(copie(pr)), p0 = avant.params, p1 = pr.params, pris = [];
    function boite(c, p) { return [c.x0 / p.L, c.x1 / p.L, c.z0 / p.H, c.z1 / p.H]; }
    // La case du nouveau meuble qui reprend celle d'un point de l'ancien (au moins à moitié l'une sur l'autre), une seule fois chacune.
    function suite(z) {
      var c0 = (R0.cases || []).filter(function (c) { return z[0] * p0.L > c.x0 && z[0] * p0.L < c.x1 && z[1] * p0.H > c.z0 && z[1] * p0.H < c.z1; })[0], b0 = c0 ? boite(c0, p0) : [z[0] - 0.05, z[0] + 0.05, z[1] - 0.05, z[1] + 0.05], bon = -1, note = 0.5;
      (R1.cases || []).forEach(function (c, i) {
        if (!c.rect || pris.indexOf(i) >= 0) return; var b = boite(c, p1), w = Math.min(b[1], b0[1]) - Math.max(b[0], b0[0]), h = Math.min(b[3], b0[3]) - Math.max(b[2], b0[2]); if (w <= 0 || h <= 0) return;
        var s = w * h / Math.min((b[1] - b[0]) * (b[3] - b[2]), (b0[1] - b0[0]) * (b0[3] - b0[2])) * 0.6 + w * h / Math.max((b[1] - b[0]) * (b[3] - b[2]), (b0[1] - b0[0]) * (b0[3] - b0[2])) * 0.4; if (s > note) { note = s; bon = i; }
      });
      if (bon >= 0) pris.push(bon); return bon;
    }
    function repere(i) { var c = R1.cases[i]; return [(c.x0 + 15) / p1.L, (c.z0 + 15) / p1.H]; }
    cel.forEach(function (q) {
      var l = A.pointsDe(q).map(suite), n = copie(q), bons = l.filter(function (i) { return i >= 0; });
      if (q.avec) {   // une grande porte : ses cases doivent encore former un rectangle
        var em = A.empriseDessin(bons.map(function (i) { return R1.cases[i]; }), R1.obstacles); if (!bons.length || !em.rect) { perdus.push("une grande porte"); bons.forEach(function (i) { pris.splice(pris.indexOf(i), 1); }); return; }
        if (bons.length > 1) n.avec = bons.slice(1).map(repere); else delete n.avec;
      } else if (!bons.length) { perdus.push(q.type === "tiroirs" ? "des tiroirs" : q.type === "porte" ? "une porte" : "une case réglée"); return; }
      var z = repere(bons[0]); n.x = z[0]; n.y = z[1]; pr.cellules.push(n);
    });
    if (Object.keys(ret).length) {
      R1 = A.calculer(copie(pr));
      Object.keys(ret).forEach(function (cle) {
        var a = R0.pieces.filter(function (q) { return q.cle === cle; })[0]; if (!a) { return; }
        function loin(q) { var x = A.boiteEnglobante([a]), y = A.boiteEnglobante([q]), s = 0; [p0.L, p0.P, p0.H].forEach(function (t, i) { var t1 = [p1.L, p1.P, p1.H][i]; s = Math.max(s, Math.abs((x[0][i] + x[1][i]) / 2 / t - (y[0][i] + y[1][i]) / 2 / t1)); }); return s; }
        var memes = R1.pieces.filter(function (q) { return q.nom === a.nom && !pr.retouches[q.cle] && loin(q) < 0.12; }).sort(function (x, y) { return loin(x) - loin(y); });
        if (memes[0]) pr.retouches[memes[0].cle] = copie(ret[cle]); else perdus.push("ton réglage de la pièce «\u00a0" + a.nom + "\u00a0»");
      });
    }
    return perdus.filter(function (x, i) { return perdus.indexOf(x) === i; });
  }

  // ============================================================ la page : une feuille, une caméra, cinq faces
  var TITRES = { face: "Face", droite: "Droite", gauche: "Gauche", dessus: "Dessus", dessous: "Dessous", arriere: "Arrière" };
  var DITS = { face: "Vue de face", droite: "Vue du côté droit", gauche: "Vue du côté gauche", dessus: "Vue de dessus", dessous: "Vue de dessous", arriere: "Vue de l'arrière" };
  var AIDES = {
    face: "De face : dessine d'abord le contour du meuble. L'intérieur vient après.",
    droite: "Côté droit : l'avant du meuble est à gauche, le mur à droite.",
    gauche: "Côté gauche : le mur est à gauche, l'avant à droite. Sans dessin, il copie le côté droit.",
    dessus: "De dessus : le mur est en haut, l'avant en bas. Pour un plan de travail seul, ne dessine que cette face.",
    dessous: "De dessous : la gauche du meuble se retrouve à droite. Sans dessin, il copie le dessus.",
    arriere: "De dos : le contour dit où va le fond, un trait le coupe en deux. Sans dessin, il ferme tout le dos."
  };
  // Les faces qui touchent chaque bord d'une face : à gauche, à droite, en bas, en haut.
  var VOISINES = { face: ["gauche", "droite", "dessous", "dessus"], droite: ["face", "arriere", "dessous", "dessus"], gauche: ["arriere", "face", "dessous", "dessus"], dessus: ["gauche", "droite", "face", "arriere"], dessous: ["droite", "gauche", "face", "arriere"], arriere: ["droite", "gauche", "dessous", "dessus"] };
  var BORDS = { face: { bas: "Sol" }, droite: { bas: "Sol", gauche: "Avant", droite: "Mur" }, gauche: { bas: "Sol", gauche: "Mur", droite: "Avant" }, dessus: { haut: "Mur", bas: "Avant" }, dessous: { haut: "Mur", bas: "Avant" }, arriere: { bas: "Sol" } };
  var DEG = Math.PI / 180, ANGLES = { arriere: [180, 0], face: [0, 0], droite: [90, 0], gauche: [-90, 0], dessus: [0, 90], dessous: [180, -90] };
  // En 3D, la face choisie est celle qui regarde le plus vers nous.
  var ANGLES3D = { arriere: [148, 22], face: [32, 22], droite: [58, 22], gauche: [-58, 22], dessus: [32, 52], dessous: [32, -52] };
  var ENCRE = "#222420", GRIS = "#B4B1A7", PALE = "#D9D6CE", JAUNE = "#E8A400";

  var NOMS_COTES = { L: "Largeur", H: "Hauteur", P: "Profondeur" };
  var BORDS_U = { face: "Depuis la gauche", droite: "Depuis l'avant", gauche: "Depuis le mur", dessus: "Depuis la gauche", dessous: "Depuis la droite", arriere: "Depuis la droite" }, BORDS_V = { arriere: "Depuis le sol", face: "Depuis le sol", droite: "Depuis le sol", gauche: "Depuis le sol", dessus: "Depuis l'avant", dessous: "Depuis l'avant" };
  // La grille : son carreau suit le zoom, avec un trait plus marqué tous les cinq ou dix carreaux.
  var PAS = [10, 20, 50, 100, 200, 500], GROS = { 10: 100, 20: 100, 50: 500, 100: 500, 200: 1000, 500: 2500 };

  // o : { el, generer (le bouton de l'en-tête), pr (le projet repris ou null), brouillon (dessin commencé), params() (dits dans la discussion),
  //       garder(etat|null), reglages (les aides choisies la dernière fois), regler(aides), parler(bloc) (ouvre la discussion dans un bloc) }
  function creer(o) {
    // Deux calques : le contour (tour), puis l'intérieur (dedans). vues est celui sur lequel on dessine, selon l'étape (Nico, 02/01/2027).
    var el = o.el, etat = ouvrir(o.pr), tour = etat.vues, dedans = sansTraits(), etape = 1, vues, V = etat.V, V0 = copie(V), origine = etat.origine, dites = {}, aides = Object.assign({ droits: true, accrocher: true, caler: true, grille: false, aimant: true, reperes: true, pas: 0, trait: "crayon" }, o.reglages || {});
    function sansTraits() { var r = {}; ORDRE.forEach(function (k) { r[k] = []; }); return r; }
    function couche(n) { etape = n; vues = n === 2 ? dedans : tour; }
    function tous(k) { return dedans[k] && dedans[k].length ? tour[k].concat(dedans[k]) : tour[k]; }   // tout ce qui est dessiné sur une vue
    if (o.pr) ORDRE.forEach(function (k) { var n = etat.contours[k], s = n != null ? { tour: tour[k].slice(0, n), dedans: tour[k].slice(n) } : separer(tour[k], !aides.droits, k); tour[k] = s.tour; dedans[k] = s.dedans; });
    var depart = {}, departD = {}, departT = zonesUtiles(etat.V, tour); toutes(etat.V).forEach(function (k) { depart[k] = JSON.stringify(tour[k]); departD[k] = JSON.stringify(dedans[k] || []); });
    if (o.brouillon && o.brouillon.vues) { tour = o.brouillon.vues; dedans = Object.assign(sansTraits(), o.brouillon.dedans); V = o.brouillon.V || V; ORDRE.concat(Object.keys(V.t || {})).forEach(function (k) { tour[k] = tour[k] || []; }); origine = o.brouillon.origine || origine; dites = o.brouillon.dites || {}; }
    // Un meuble déjà construit se rouvre sur l'intérieur : son contour est fait, il ne bouge que si on le demande.
    couche(o.brouillon ? o.brouillon.etape || 1 : o.pr && !o.pr.modele && o.pr.gen === "dessin" && ORDRE.some(function (k) { return tour[k].length; }) ? 2 : 1);
    var cartes = (o.brouillon && o.brouillon.cartes) || {};
    // Ce qu'on a touché : un point ou un trait de la face (choisi), un point d'une face voisine (ancre, dans la feuille), et le point touché
    // juste avant (premier, dans l'espace) : deux points choisis se relient.
    var ancre = null, premier = null; function laisser() { choisi = null; ancre = null; premier = null; }
    // Toutes les vues : les six faces, et les niveaux ou colonnes dessinés à part.
    function toutes(W) { return ORDRE.concat(Object.keys((W || V).t || {})); }
    var vue = tour.face.length || !(tour.dessus.length || tour.dessous.length) ? "face" : "dessus", outil = aides.trait === "droit" ? "droit" : "crayon", tourne = false, pivote = false, choisi = null, defait = [], refait = [], dit = "";
    // tourne : l'image est en 3D ; pivote : le doigt la fait tourner au lieu de dessiner.
    var lus = {}, luDe = {}, cam = { a: 0, e: 0, ech: 1, tx: 0, ty: 0, per: 0, c: [0, 0, 0], n: 1 }, vol = null, zoome = false, enCours = null, gomme = null, guides = [], sansGrille = false;

    function bouton(attr, pic, nom) { return '<button type="button" ' + attr + '><i class="pic-' + pic + '"></i><span>' + nom + "</span></button>"; }
    function petit1(attr, pic, nom) { return '<button type="button" ' + attr + ' aria-label="' + nom + '"><i class="pic-' + pic + '"></i></button>'; }
    // En haut de la page : le contour, puis l'intérieur.
    if (o.etapes) o.etapes.innerHTML = [[1, "Contour"], [2, "Intérieur"]].map(function (x) { return '<button type="button" role="tab" data-etape="' + x[0] + '"><b>' + x[0] + "</b> " + x[1] + "</button>"; }).join("");
    el.innerHTML =
      '<div class="vues-dessin" role="tablist" aria-label="La face que tu dessines"></div>' +
      '<div class="toile"><canvas id="toile" aria-label="La feuille de dessin"></canvas>' +
        '<div class="modes-toile" role="group" aria-label="Dessiner à plat ou en 3D"><button type="button" data-a="plat" aria-label="À plat">2D</button><button type="button" data-a="tourner" aria-label="En 3D">3D</button></div>' +
        '<div class="aides-toile" role="group" aria-label="Les aides du dessin">' + petit1('data-r="grille"', "grille", "La grille") + petit1('data-r="accrocher"', "aimant", "L'aimant") + petit1('data-r="reperes"', "noms", "Les noms des points et des arêtes") + "</div>" +
        '<button type="button" class="cotes-toile" data-a="cotes"></button>' +
        '<button type="button" class="recentrer" data-a="recentrer" aria-label="Recentrer le dessin" hidden><i class="pic-scan"></i></button><button type="button" class="copier" data-a="copier" hidden>Partir de la forme d\'en face</button>' +
        '<div class="retours-toile" role="group" aria-label="Revenir en arrière">' + petit1('data-a="annuler"', "annuler", "Annuler") + petit1('data-a="refaire"', "refaire", "Rétablir") + '</div><p class="indice"></p></div>' +
      '<div class="dire"><canvas class="repere-face" width="88" height="88" aria-hidden="true"></canvas><div class="lu" role="status"></div></div>' +
      '<div class="outils-dessin" role="toolbar" aria-label="Les outils de dessin">' +
        bouton('data-o="droit"', "trait-droit", "Droit") + bouton('data-o="crayon"', "crayon", "Libre") + bouton('data-o="gomme"', "gomme", "Gomme") + bouton('data-o="points"', "point", "Points") + bouton('data-a="camera"', "tourner", "Tourner") + bouton('data-a="plus"', "points", "Plus") + "</div>";
    var toile = el.querySelector("#toile"), ctx = toile.getContext("2d"), LG = 340, HT = 400, police = "", petit = el.querySelector(".repere-face"), ctx2 = petit.getContext("2d"), memo = {};
    function q(s) { return el.querySelector(s); }

    // ---------------------------------------------------------- les faces dans l'espace
    function dims(k) { return [V[axesVue(k)[0]], V[axesVue(k)[1]]]; }
    function monde(k, u, v) { return mondeDe(V, k, u, v); }
    // Les contours déjà fermés, en mm dans le repère du meuble, et les pans de chaque face qu'ils donnent (voir plisDe).
    function contoursM() {
      if (memo.contours) return memo.contours; var C = {};
      ORDRE.forEach(function (k) {
        var l = luPlein(k), d = dims(k); if (!l || l.ouvert || aFinir(l, k) && !propose(k).length) return;
        C[k] = l.contour.map(function (p) { var m = enUV(k, [l.cadre[0] + p[0] * (l.cadre[2] - l.cadre[0]), l.cadre[3] - p[1] * (l.cadre[3] - l.cadre[1])]); return [enMiroir(k) ? d[0] - m[0] : m[0], m[1]]; });
      });
      return (memo.contours = C);
    }
    function plis(k) { var p = partie(k); return p && p.pans || plis0(k); }
    function plis0(k) { if (zone(k)) return null; var c = "p" + k; if (!(c in memo)) { var l = enPlateau(tousLus()) ? null : plisDe(V, k, contoursM()); memo[c] = l && l.length < 50 ? l : null; } return memo[c]; }
    function mondeP(k, u, v, pan) { return mondePli(V, k, u, v, plis(k), pan); }
    // ---- Un L ou un U ouvert vers l'intérieur : à l'étape 2, il se dessine en deux ou trois parties, le fond et ses ailes, chacune avec
    // toute sa façade (Nico, 02/01/2027). L'aile gauche se voit du côté droit (« droite »), l'aile droite du côté gauche, le fond de face.
    // Le meuble, lui, reste d'un seul tenant. dedans.parties : les traits sont déjà rangés ainsi.
    var lesAilesDe = { cle: null, l: null }, departA = null;
    // D'après le contour, en mm : [{ droite, x0, x1, y0 (son bout), y1 (le coin), z0, z1 }]. null : pas d'aile ; false : contour illisible.
    function lesAiles() {
      if (memo.ailes !== undefined) return memo.ailes; var cle = JSON.stringify([tour, V.L, V.H, V.P, V.t]); if (lesAilesDe.cle === cle) return (memo.ailes = lesAilesDe.l);
      var r = ORDRE.some(function (k) { return tour[k].length; }) ? essai(true) : { erreur: "" }, p = r.pr && r.pr.params, l = r.erreur != null ? false : r.pr.gen === "dessin" && p.aile === "interieur" && p.joues ? A.ailesDe(r.pr) : [];
      if (l) { var f = V.P / (p.P - (p.fond === "hdf" ? 3 : 0)); l = l.length ? l.map(function (a) { return { droite: !!a.droite, x0: a.x0 / p.L * V.L, x1: a.x1 / p.L * V.L, y0: a.y0 * f, y1: a.y1 * f, z0: a.z0 / p.H * V.H, z1: a.z1 / p.H * V.H }; }) : null; }
      lesAilesDe = { cle: cle, l: l }; return (memo.ailes = l);
    }
    // { clé de la vue : { nom, le, pans, cadre : [u0, v0, u1, v1] } }, ou null.
    function parties() {
      if (memo.parties !== undefined) return memo.parties; memo.parties = null; var l = etape === 2 && dedans.parties ? lesAiles() : null, r = {}, G, D; if (!l || !l.length) return null;
      function pan(u0, u1, v0, v1, d) { return { u0: u0, u1: u1, v0: v0, v1: v1, d: [d, d, d, d] }; } G = l.filter(function (a) { return !a.droite; }); D = l.filter(function (a) { return a.droite; });
      if (G.length) r.droite = { nom: "Aile gauche", le: "l'aile gauche", pans: G.map(function (a) { return pan(a.y0, a.y1, a.z0, a.z1, V.L - a.x1); }) };
      var F = (plis0("face") || []).filter(function (p) { var x = (p.u0 + p.u1) / 2, z = (p.v0 + p.v1) / 2; return !l.some(function (a) { return x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1; }); }); if (!F.length) return null;
      r.face = { nom: "Fond", le: "le fond", pans: F };
      if (D.length) r.gauche = { nom: "Aile droite", le: "l'aile droite", pans: D.map(function (a) { return pan(V.P - a.y1, V.P - a.y0, a.z0, a.z1, a.x0); }) };
      if (vue === "arriere" || dedans.arriere.length) r.arriere = { nom: "Arrière", le: "l'arrière", dos: true, pans: plis0("arriere") };
      Object.keys(r).forEach(function (k) { var d = dims(k), P = r[k].pans || [pan(0, d[0], 0, d[1], 0)]; r[k].cadre = [0, 1].map(function (i) { return Math.min.apply(null, P.map(function (p) { return i ? p.v0 : p.u0; })); }).concat([0, 1].map(function (i) { return Math.max.apply(null, P.map(function (p) { return i ? p.v1 : p.u1; })); })); r[k].aire = P.reduce(function (s, p) { return s + (p.u1 - p.u0) * (p.v1 - p.v0); }, 0); });
      return (memo.parties = r);
    }
    function partie(k) { var p = zone(k) ? null : parties(); return p && p[k] || null; }
    function nomDe(k) { var p = partie(k); return p ? p.le : LA[k]; }
    // Les bords de l'ouverture, en traits de la feuille : ils attirent et arrêtent comme un contour.
    function cadres(k) { var c = "b" + k; return memo[c] || (memo[c] = bordsDe(k).map(function (b) { return [deUV(k, b.a), deUV(k, b.b)]; })); }
    function tousIci(k) { return partie(k) ? cadres(k).concat(dedans[k]) : tous(k); }
    // D'où se comptent les mesures de la partie : le coin, ou le bout de l'aile.
    function depuis(k) { var p = partie(k); return p && !p.dos ? p.cadre[0] : 0; }
    function depuisQuoi(k) { var p = partie(k); return !p || p.dos ? BORDS_U[base(k)] : k === "droite" ? "Depuis le bout" : k === "gauche" || p.cadre[0] > 1 ? "Depuis le coin" : BORDS_U.face; }
    // L'étagère d'un L dessinée de face, d'un bout à l'autre, et les traits d'un côté : chacun va dans sa partie. pr : le meuble construit ;
    // sans lui, celui que donnent les traits. Un trait qu'aucune partie ne peut montrer : le dessin reste vu par ses faces.
    function ranger(pr) {
      var l = lesAiles(); if (l === false) return; if (!l) { delete dedans.parties; oublier(); return; } if (!pr && dedans.parties) return;
      if (ORDRE.some(function (k) { return k !== "arriere" && dedans[k].length; })) {
        if (!pr) { var r = essai(false); if (r.erreur) return; pr = r.pr; } if (!parPartie(pr, l)) return;
      }
      dedans.parties = 1; oublier();
    }
    function traverse(s, l) { var x = [s.a[0] * V.L, s.b[0] * V.L].sort(nombre), z = (s.a[1] + s.b[1]) / 2 * V.H; return Math.abs(x[1] - x[0]) > Math.abs(s.a[1] - s.b[1]) * V.H ? l.filter(function (a) { return z > a.z0 && z < a.z1 && Math.min(x[1], a.x1) - Math.max(x[0], a.x0) > 0.35 * (a.x1 - a.x0); }) : []; }
    function nombre(a, b) { return a - b; }
    function parPartie(pr, l) {
      var N = { droite: [], gauche: [] }, F = [], touche = !!(dedans.dessus.length || dedans.dessous.length), rate = false;
      (pr.dessin.segments || []).forEach(function (s) {
        var A1 = traverse(s, l), x = [s.a[0] * V.L, s.b[0] * V.L], z = [s.a[1] * V.H, s.b[1] * V.H], m = (z[0] + z[1]) / 2, i = x[0] <= x[1] ? 0 : 1, b = [x[i], x[1 - i]], h = [z[i], z[1 - i]];
        if (!A1.length) { if (!s.v && l.some(function (a) { return Math.max(x[0], x[1]) > a.x0 + 30 && Math.min(x[0], x[1]) < a.x1 - 30 && Math.min(Math.max(z[0], z[1]), a.z1) - Math.max(Math.min(z[0], z[1]), a.z0) > 60; }) && Math.abs(x[0] - x[1]) < 2 * Math.abs(z[0] - z[1])) rate = true; if (s.v) touche = true; F.push([[x[0], z[0]], [x[1], z[1]]]); return; }
        A1.forEach(function (a) {
          var y = s.y ? [Math.min(s.y[0], s.y[1]) * V.P, Math.max(s.y[0], s.y[1]) * V.P] : [a.y0, a.y1]; N[a.droite ? "gauche" : "droite"].push([[Math.max(a.y0, y[0]), m], [Math.min(a.y1, y[1]), m]]);
          if (a.droite) b[1] = Math.min(b[1], a.x0); else b[0] = Math.max(b[0], a.x1);
        });
        if (!s.v) touche = true; if (b[1] - b[0] > 60) F.push([[b[0], h[0]], [b[1], h[1]]]);
      });
      if (rate) return false;
      (pr.cloisons || []).forEach(function (c) { l.forEach(function (a) { if (a.droite !== !!c.d) return; var z = c.z || [0, 1], z0 = Math.max(a.z0, z[0] * V.H), z1 = Math.min(a.z1, z[1] * V.H); if (z1 - z0 > 40) N[a.droite ? "gauche" : "droite"].push([[c.y * V.P, z0], [c.y * V.P, z1]]); }); });
      ["droite", "gauche"].forEach(function (k) { carte(k); if (!contour(k).length) carte(k).vrai = true; dedans[k] = N[k].map(function (t) { return t.map(function (p) { return deUV(k, [k === "gauche" ? V.P - p[0] : p[0], p[1]]); }); }); });
      if (touche) { dedans.face = F.map(function (t) { return t.map(function (p) { return deUV("face", p); }); }); dedans.dessus = []; dedans.dessous = []; } return true;
    }
    // Les bords d'une face, plis compris : [{ a, b (mm), pan }]. Entre deux pans du même plan, il n'y en a pas. e : la feuille agrandie.
    function bordsDe(k, e, autres) {
      var pl = autres === undefined ? plis(k) : autres, d = dims(k), r = [], p0 = { u0: 0, u1: d[0], v0: 0, v1: d[1], d: [0, 0, 0, 0] };
      (pl || [p0]).forEach(function (p) {
        var g = etendu(p, d, e); [[0, 1, 3, 2, "v0", "v1"], [1, 2, 0, 3, "u1", "u0"], [3, 2, 0, 1, "v1", "v0"], [0, 3, 1, 2, "u0", "u1"]].forEach(function (c) {
          var t = c[4].charAt(0) === "u" ? "v0" : "u0", voisin = (pl || []).filter(function (q) { return q !== p && Math.abs(q[c[5]] - p[c[4]]) < 1 && Math.abs(q[t] - p[t]) < 1; })[0];
          if (voisin && Math.abs(voisin.d[c[2]] - p.d[c[0]]) < 2 && Math.abs(voisin.d[c[3]] - p.d[c[1]]) < 2) return;
          r.push({ a: g[c[0]], b: g[c[1]], pan: pl ? p : null });
        });
      });
      return r;
    }
    // Les quatre coins d'un pan ; au bord de la face, ils vont jusqu'au bout de la feuille e.
    function etendu(p, d, e) { e = e || [0, 0, d[0], d[1]]; var u0 = p.u0 <= 0 ? e[0] : p.u0, u1 = p.u1 >= d[0] ? e[2] : p.u1, v0 = p.v0 <= 0 ? e[1] : p.v0, v1 = p.v1 >= d[1] ? e[3] : p.v1; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; }
    function pansDe(k, e) { var d = dims(k), pl = plis(k); return (pl || [{ u0: 0, u1: d[0], v0: 0, v1: d[1] }]).map(function (p) { return { pan: pl ? p : null, coins: etendu(p, d, e) }; }); }
    // Un trait de la face, en morceaux à l'écran : il suit les plis.
    function aLEcran(k, M, B, pl) {
      if (!tourne && !vol) return [suite(M, deMM)]; B = B || axesDe(cam); var r = [], net0 = M.net || estNet(M);
      cheminPli(V, k, pl === undefined ? plis(k) : pl, M).forEach(function (c) { var E2 = c.P.map(function (P) { return projeter(B, P); }); if (c.marche) { r.push(E2.slice(0, 2)); E2 = E2.slice(1); } E2.net = net0; r.push(E2); }); return r;
    }
    function projeter(B, P) { return projeterDe(cam, B, LG, HT, P); }
    // La feuille d'une face : ses traits bruts, à l'échelle, posés sur le volume.
    function carte(k) {
      if (cartes[k]) return cartes[k];
      var d = dims(k), l = lu(k), c = l ? l.cadre : placeDe(k, V); return (cartes[k] = { x: c[0], y: c[3], s: d[1] / (c[3] - c[1]) });
    }
    function enUV(k, p) { var c = carte(k); return [(p[0] - c.x) * c.s, (c.y - p[1]) * c.s]; }
    function deUV(k, m) { var c = carte(k); return [m[0] / c.s + c.x, c.y - m[1] / c.s]; }
    function plat() { return !tourne && !vol; }
    function deMM(m) { if (tourne) return projeter(axesDe(cam), mondeP(vue, m[0], m[1])); var d = dims(vue); return [LG / 2 + cam.tx + (m[0] - d[0] / 2) * cam.ech, HT / 2 + cam.ty - (m[1] - d[1] / 2) * cam.ech]; }
    function versEcran(p) { return deMM(enUV(vue, p)); }
    function deEcran(x, y, suite) {
      var d = dims(vue), K = partie(vue) && partie(vue).cadre; function dans(m) { return K ? [borne(m[0], K[0], K[2]), borne(m[1], K[1], K[3])] : m; }   // une partie s'arrête à son ouverture
      if (!tourne) return deUV(vue, dans([(x - LG / 2 - cam.tx) / cam.ech + d[0] / 2, (HT / 2 + cam.ty - y) / cam.ech + d[1] / 2]));
      var m = surPli(cam, axesDe(cam), LG, HT, V, vue, plis(vue), [x, y], suite), g = 4 * Math.max(d[0], d[1]); return m && Math.abs(m[0]) < g && Math.abs(m[1]) < g ? deUV(vue, dans(m)) : null;
    }
    function parPx() {   // un point de l'écran, dans la feuille
      if (!tourne) return 1 / (cam.ech * carte(vue).s);
      var d = dims(vue), f = enVolume().filter(function (x) { return x.k === vue; })[0]; return 1 / (Math.sqrt(Math.max(f.aire, 1) / f.mm) * carte(vue).s);
    }
    // Un côté où l'on n'a tracé que des séparations et des étagères : ses traits ne disent rien du contour.
    function seul(k) {
      if (k !== "droite" && k !== "gauche" || !tour[k].length || !cartes[k]) return false; var c = "u" + k; if (c in memo) return memo[c]; memo[c] = false; var T = {};
      ORDRE.forEach(function (j) { T[j] = tour[j].length && cartes[j] ? enMM(j, tour[j]) : []; }); return (memo[c] = seulDedans(V, k, T, !aides.droits));
    }
    function contour(k) { return seul(k) ? [] : tour[k]; }
    function lu(k) {
      var t = contour(k), cle = JSON.stringify(t) + aides.droits + aides.accrocher; if (luDe[k] !== cle) { luDe[k] = cle; lus[k] = t.length ? lire(aides.accrocher ? accrocher(t) : t, !aides.droits, base(k)) : null; }
      return lus[k];
    }
    // Avec ce qui est tracé dedans : ses étagères et ses séparations.
    function luTout(k) { var l = lu(k), c = "d" + k; if (!(dedans[k] || []).length || l && l.ouvert) return l; if (c in memo) return memo[c]; var d = dims(k), q = [[0, 0], [d[0], d[1]]].map(function (m) { return deUV(k, m); }); return (memo[c] = avecDedans(l || { ratio: d[0] / d[1], contour: RECT, segments: [], droit: true, cadre: [q[0][0], q[1][1], q[1][0], q[0][1]], net: true }, contour(k), dedans[k], !aides.droits, k, aides.accrocher)); }
    function enMM(k, l) { return (l || contour(k)).map(function (t) { return t.map(function (p) { return enUV(k, p); }); }); }
    function toutMM() { if (memo.mm) return memo.mm; var T = {}; ORDRE.forEach(function (k) { T[k] = contour(k).length ? enMM(k) : []; }); return (memo.mm = T); }
    // Les arêtes qu'une face voisine donne déjà, dans la feuille : on les voit tout de suite, elles s'écrivent avant de générer (1.72).
    function propose(k) {
      if (zone(k) || !contour(k).length) return []; var c = "a" + k; if (memo[c]) return memo[c]; var l = lu(k);
      return (memo[c] = l && !l.ouvert && !l.ferme && !aFinir(l, k) ? [] : manquants(V, k, toutMM(), !aides.droits, true).map(function (t) { return t.map(function (m) { return deUV(k, m); }); }));
    }
    function luPlein(k) { var p = propose(k); if (!p.length) return lu(k); var c = "l" + k; return memo[c] || (memo[c] = lire(aides.accrocher ? accrocher(tour[k].concat(p)) : tour[k].concat(p), !aides.droits, k)); }
    // Les faces telles qu'on les voit : leurs coins à l'écran, leur surface, tournées vers nous ou non. Un L à l'étape 2 : ses parties ;
    // entier : les six faces du volume quand même.
    function enVolume(entier) {
      var B = axesDe(cam), Pa = entier ? null : parties(); return (Pa ? Object.keys(Pa) : ORDRE.concat(zone(vue) ? [vue] : [])).map(function (k) {
        var d = dims(k), c = [[0, 0], [d[0], 0], [d[0], d[1]], [0, d[1]]].map(function (m) { return projeter(B, monde(k, m[0], m[1])); }), a = 0; c.forEach(function (p, i) { var n = c[(i + 1) % 4]; a += p[0] * n[1] - n[0] * p[1]; });
        // pans : la face pliée, morceau par morceau ; une face plane n'en a qu'un.
        var pl = Pa ? plis(k) : entier ? null : plis(k), pans = [{ coins: c, z: (c[0][2] + c[2][2]) / 2, aire: Math.abs(a) / 2 }], aire = Math.abs(a) / 2, mm = d[0] * d[1];
        if (Pa && pl) { mm = Pa[k].aire; a = 0; }
        if (pl) { aire = 0; pans = pansDe(k).map(function (q) { var C = q.coins.map(function (m) { return projeter(B, mondeP(k, m[0], m[1], q.pan)); }), s = 0; C.forEach(function (p, i) { var n = C[(i + 1) % 4]; s += p[0] * n[1] - n[0] * p[1]; }); aire += Math.abs(s) / 2; if (Pa) a += s; return { coins: C, z: (C[0][2] + C[2][2]) / 2, aire: Math.abs(s) / 2 }; }); }
        return { k: k, coins: c, pans: pans, devant: a < 0, aire: aire, mm: mm, franche: Math.abs(a) / 2 / (mm * cam.ech * cam.ech), z: (c[0][2] + c[2][2]) / 2 };
      });
    }
    function dansPan(p, C) { return C.every(function (z, i) { var n = C[(i + 1) % 4]; return (n[0] - z[0]) * (p[1] - z[1]) - (n[1] - z[1]) * (p[0] - z[0]) <= 0; }); }
    function dansFace(p, f) { return f.pans.some(function (q) { return dansPan(p, q.coins); }); }
    // En 3D, la zone jaune est plus grande que la face : elle continue là où aucune autre face visible ne commence, et partout où le
    // dessin déborde. C'est une feuille posée contre le meuble, on y dessine sans s'arrêter au volume. En mm : [gauche, bas, droite, haut].
    // Une fois le contour fermé, elle a la taille de la face : plus grande que le meuble d'un seul côté, elle le faisait croire trop étroit.
    function feuilleDe(k, F) {
      var d = dims(k), m = 0.2 * Math.max(d[0], d[1]), r = [0, 0, d[0], d[1]], x = []; if (partie(k)) return r;   // une partie a la taille de son ouverture
      if (!zone(k)) { var l = luPlein(k); if (!l || l.ouvert || aFinir(l, k) && !propose(k).length) VOISINES[k].forEach(function (j, i) { var f = F.filter(function (z) { return z.k === j; })[0]; if (f && f.devant || i === 2 && j === "dessous") return; r[i < 2 ? i * 2 : i === 2 ? 1 : 3] += i % 2 ? m : -m; }); }
      else r = [-m / 3, -m / 3, d[0] + m / 3, d[1] + m / 3];
      tous(k).forEach(function (t) { coinsSur(t, k).forEach(function (i) { x.push(enUV(k, t[i])); }); }); if (enCours && k === vue) enCours.forEach(function (p) { x.push(enUV(k, p)); });
      x.forEach(function (p) { [0, 1].forEach(function (i) { if (p[i] < -4) r[i] = Math.min(r[i], p[i] - m / 4); if (p[i] > d[i] + 4) r[i + 2] = Math.max(r[i + 2], p[i] + m / 4); }); }); return r;
    }
    function coinsDeFeuille(B, k, r) { return [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map(function (m) { return projeter(B, monde(k, m[0], m[1])); }); }
    // Sous un point, la face la plus proche de nous : avec un meuble en L, deux faces peuvent s'y croiser.
    function faceSous(p) { var r = null, z = 1e9; enVolume().forEach(function (f) { if (f.devant) f.pans.forEach(function (q) { if (dansPan(p, q.coins) && q.z < z) { z = q.z; r = f; } }); }); return r; }
    function enFace() { if (zone(vue)) return vue; var F = enVolume(), ici = F.filter(function (f) { return f.k === vue; })[0]; if (parties() && (!ici || ici.devant && ici.franche >= 0.17)) return vue;   // une partie choisie le reste tant qu'on la voit
      F = F.filter(function (f) { return f.devant; }); return !F.length ? vue : F.sort(function (a, b) { return b.franche - a.franche; })[0].k; }   // la face qui nous regarde le plus
    function tousLus() { var r = {}; ORDRE.forEach(function (k) { r[k] = lu(k); }); return r; }

    // ---------------------------------------------------------- la caméra
    // La place des boutons posés sur la feuille : plus en bas, où il y a aussi le mot « Sol » ou « Avant ».
    // Ce que prennent les boutons posés sur la feuille : en haut, puis en bas (avec le mot « Sol » quand la place le permet).
    function enHaut() { return HT > 380 ? 66 : 54; } function enBas() { return HT > 380 ? 72 : 56; } function reserve() { return enHaut() + enBas(); }   // en haut, de quoi poser le doigt sur un coin sans toucher les boutons
    // Un L se regarde par où il est ouvert ; un U, par-dessus son aile la plus courte.
    function anglesDe(k) {
      var p = parties(), l = p && k !== "arriere" && p[k] ? lesAiles() : null; if (!l) return ANGLES3D[base(k)]; if (k !== "face") return [k === "droite" ? 52 : -52, 36];
      function long(d) { return l.reduce(function (m, a) { return a.droite === d ? Math.max(m, a.y1 - a.y0) : m; }, 0); } return [p.droite && p.gauche ? long(false) < long(true) ? -16 : 16 : p.droite ? 32 : -32, 36];
    }
    function vise(k, en3d, ang) {
      var c = [V.L / 2, V.P / 2, V.H / 2], n = Math.hypot(V.L, V.P, V.H), b = [1e9, 1e9, -1e9, -1e9], r;
      function compter(p) { b = [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])]; }
      if (en3d) {
        ang = ang || anglesDe(k); r = { a: ang[0], e: ang[1], ech: 1, tx: 0, ty: 0, per: 0.3, c: c, n: n }; var B = axesDe(r);
        [0, V.L].forEach(function (x) { [0, V.P].forEach(function (y) { [0, V.H].forEach(function (z) { compter(projeterDe(r, B, 0, 0, [x, y, z])); }); }); });
        tous(k).forEach(function (t) { coinsSur(t, k).forEach(function (i) { var m = enUV(k, t[i]); compter(projeterDe(r, B, 0, 0, mondeP(k, m[0], m[1]))); }); });   // et ce qui déborde du volume
        var c0 = cam, R; cam = r; R = feuilleDe(k, enVolume()); cam = c0; pansDe(k, R).forEach(function (q) { q.coins.forEach(function (m) { compter(projeterDe(r, B, 0, 0, mondeP(k, m[0], m[1], q.pan))); }); });   // la feuille jaune tient en entier
        r.ech = Math.min(LG * 0.92 / (b[2] - b[0]), (HT - reserve()) * 0.96 / (b[3] - b[1]));
      } else {   // la face, et ses traits s'ils la débordent
        var d = dims(k), K = partie(k) ? partie(k).cadre : [0, 0, d[0], d[1]]; compter([K[0] - d[0] / 2, d[1] / 2 - K[3]]); compter([K[2] - d[0] / 2, d[1] / 2 - K[1]]); (partie(k) ? [] : tous(k)).forEach(function (t) { t.forEach(function (p) { var m = enUV(k, p); compter([m[0] - d[0] / 2, d[1] / 2 - m[1]]); }); });
        r = { a: ANGLES[base(k)][0], e: ANGLES[base(k)][1], per: 0, c: c, n: n, ech: Math.min((partie(k) && !partie(k).dos || BORDS[base(k)].gauche ? Math.min(LG * 0.86, LG - 62) : LG * 0.86) / (b[2] - b[0]), (HT - reserve()) * 0.96 / (b[3] - b[1])) };
      }
      var bas = enBas(); function centrer() { r.tx = -(b[0] + b[2]) / 2 * r.ech; r.ty = -(b[1] + b[3]) / 2 * r.ech + (enHaut() - bas) / 2; } centrer();
      // « Partir de cette forme », posé en bas à gauche d'une vue encore vide, ne cache jamais un coin du dessin.
      if (HT >= 300 && etape === 1 && !tour[k].length && fantome(k).length && LG / 2 + r.tx + b[0] * r.ech < 232 && HT / 2 + r.ty + b[3] * r.ech > HT - 144) { bas = 148; r.ech = Math.min(r.ech, (HT - enHaut() - bas) * 0.96 / (b[3] - b[1])); centrer(); }
      return r;
    }
    function angles() { return tourne ? [cam.a, cam.e] : null; }
    function aller(b, fin) {
      zoome = false;
      if (vol) { cancelAnimationFrame(vol.id); clearTimeout(vol.garde); } var a = copie(cam), da = ((b.a - a.a) % 360 + 540) % 360 - 180, t0 = null, sans = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      function pose(t) { var s = t * t * (3 - 2 * t); cam.a = a.a + da * s; cam.e = a.e + (b.e - a.e) * s; cam.ech = a.ech + (b.ech - a.ech) * s; cam.tx = a.tx * (1 - s) + b.tx * s; cam.ty = a.ty * (1 - s) + b.ty * s; cam.per = a.per * (1 - s) + b.per * s; cam.n = a.n * (1 - s) + b.n * s; cam.c = a.c.map(function (x, i) { return x * (1 - s) + b.c[i] * s; }); }
      function bout() { if (vol) { cancelAnimationFrame(vol.id); clearTimeout(vol.garde); } vol = null; cam = copie(b); if (fin) fin(); peindre(); }
      if (sans || !toile.clientWidth) { bout(); return; }
      vol = { bout: bout, garde: setTimeout(bout, 700) }; (function pas(t) { if (t0 == null) t0 = t; var x = Math.min(1, (t - t0) / 340); pose(x); if (x < 1) { peindre(); vol.id = requestAnimationFrame(pas); } else bout(); })(performance.now());
    }
    function ailleurs() {
      var b = vise(vue, tourne, angles()), p = tourne ? projeter(axesDe(cam), b.c) : [LG / 2 + cam.tx, HT / 2 + cam.ty];
      return Math.abs(cam.ech / b.ech - 1) > 0.08 || Math.hypot(p[0] - LG / 2 - b.tx, p[1] - HT / 2 - b.ty) > 16;
    }
    function activer(k, en3d) {
      if (etape === 2 && (zone(k) || k !== "arriere" && parties() && !partie(k))) couche(1);   // un niveau ou une colonne, c'est encore de la forme ; une face qui n'est pas une partie aussi
      if (vue !== k) { dit = ""; if (zone(vue) && V.t[vue] && !V.t[vue].vide && !vues[vue].length) oterZone(vue); } vue = k; oublier(); tourne = !!en3d; if (!tourne) pivote = false; laisser(); enCours = null;
      if (!trace0() && !vues[k].length) outil = aides.trait;
      aller(vise(k, tourne)); tout();
    }
    // Le bouton en bas à droite : tourner l'image, puis reprendre le dessin sous l'angle où l'on s'est arrêté.
    function pivoter() {
      laisser(); enCours = null; dit = "";
      if (pivote) { pivote = false; if (!trace0() && !vues[vue].length) outil = aides.trait; if (!zoome) aller(vise(vue, true, angles())); tout(); return; }   // bien cadrée, sauf si on s'est approché exprès
      var ang = angles(); pivote = true; tourne = true; aller(vise(vue, true, ang)); tout();
    }

    // ---------------------------------------------------------- peindre
    function poly(l, plein, trait, e, tirets) {
      ctx.beginPath(); l.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      if (plein) { ctx.closePath(); ctx.fillStyle = plein; ctx.fill(); }
      if (trait) { ctx.strokeStyle = trait; ctx.lineWidth = e || 2; ctx.setLineDash(tirets || []); ctx.stroke(); ctx.setLineDash([]); }
    }
    function mot(t, x, y, c, al) { ctx.font = "600 12px " + police; ctx.fillStyle = c || "#73756D"; ctx.textAlign = al || "center"; ctx.textBaseline = "middle"; ctx.fillText(t, x, y); }
    // Les traits d'une face, tels quels, ou en fantôme ceux de la face d'en face quand elle est vide. En mm sur la face.
    function suite(t, f) { var r = t.map(f); r.net = t.net || estNet(t); return r; }
    function traitsDe(k, l) { return (l || tousIci(k)).map(function (t) { return suite(t, function (p) { return enUV(k, p); }); }); }
    // Ce qu'on dessine à cette étape est noir ; l'autre calque est gris, derrière.
    function calques(k) { return [{ l: etape === 2 ? tour[k] : dedans[k] || [], c: "#9A9C93", e: 2.2 }, { l: vues[k] || [], c: ENCRE, e: 3 }]; }
    // Pour un niveau ou une colonne, c'est la forme de tout le meuble.
    function fantome(k) {
      if (zone(k)) { if (vues[k].length) return []; var c = "z" + k; if (!memo[c]) { var P = trancheDe(V, k, contoursM()); memo[c] = P ? enSuite(P.concat([P[0]])) : []; } return memo[c]; }
      var o2 = OPPOSE[k], d = dims(k); return contour(k).length || !o2 || !contour(o2).length ? [] : traitsDe(o2, tour[o2]).map(function (t) { return suite(t, function (m) { return [d[0] - m[0], m[1]]; }); });
    }
    function trace(P, couleur, e, tirets) {   // points de l'écran ; un trait à la main est lissé, un trait mis au net (P.net) reste droit
      ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
      if (P.net || P.length < 4) P.slice(1).forEach(function (p) { ctx.lineTo(p[0], p[1]); });
      else { for (var i = 1; i < P.length - 1; i++) ctx.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); ctx.lineTo(P[P.length - 1][0], P[P.length - 1][1]); }
      ctx.strokeStyle = couleur; ctx.lineWidth = e; ctx.setLineDash(tirets || []); ctx.stroke(); ctx.setLineDash([]);
    }
    // Le nom d'une face ou d'une partie encore vide, sur son plus grand morceau.
    function nommer(f, nom, c2) {
      var C = f.pans.slice().sort(function (a, b) { return (b.aire || 0) - (a.aire || 0); })[0].coins, c = [(C[0][0] + C[2][0]) / 2, (C[0][1] + C[2][1]) / 2], corde = [0, 1].map(function (i) { var x = []; C.forEach(function (p, j) { var n = C[(j + 1) % 4], o = 1 - i; if ((p[o] - c[o]) * (n[o] - c[o]) < 0) x.push(p[i] + (n[i] - p[i]) * (c[o] - p[o]) / (n[o] - p[o])); }); return x.length < 2 ? 0 : Math.abs(x[0] - x[1]); });
      if (corde[0] > nom.length * 7 + 14 && corde[1] > 20) mot(nom, c[0], c[1], c2);
    }
    // Un L ou un U, partie par partie : le meuble en gris, ses autres parties en pâle, et celle qu'on dessine en jaune, par-dessus tout.
    function peindreParties() {
      var B = axesDe(cam), Pa = parties(); if (cam.e > 2) poly([[0, 0, 0], [V.L, 0, 0], [V.L, V.P, 0], [0, V.P, 0]].map(function (p) { return projeter(B, p); }), "rgba(34,36,32,.04)");
      function lignes(k, pl, couleur, ep, tirets) { bordsDe(k, null, pl).forEach(function (b) { poly([b.a, b.b].map(function (m) { return projeter(B, mondePli(V, k, m[0], m[1], pl, b.pan)); }), null, couleur, ep, tirets); }); }
      enVolume(true).forEach(function (f) { ctx.globalAlpha = f.devant ? 0.9 : 0.35; lignes(f.k, plis0(f.k), GRIS, 1.2, f.devant ? [] : [4, 5]); ctx.globalAlpha = 1; });
      var F = enVolume().sort(function (a, b) { return (a.k === vue ? 1 : 0) - (b.k === vue ? 1 : 0) || b.z - a.z; });
      F.forEach(function (f) {
        var ici = f.k === vue; if (!ici && Pa[f.k].dos) return; f.pans.forEach(function (q) { poly(q.coins, ici ? "rgba(255,243,209,.86)" : "rgba(255,255,255,.5)"); });
        if (ici && f.devant) peindreGrille(); lignes(f.k, plis(f.k), ici ? JAUNE : "#8A8C84", ici ? 2.2 : 1.2, ici && !pivote ? [] : [5, 5]);
        if (!dedans[f.k].length && !(enCours && ici)) nommer(f, Pa[f.k].nom, ici ? "#7A5600" : "#73756D");
        ctx.globalAlpha = ici || f.devant ? 1 : 0.35; traitsDe(f.k, dedans[f.k]).forEach(function (t) { aLEcran(f.k, t, B).forEach(function (x) { trace(x, ici ? ENCRE : "#6E7068", ici ? 3 : 2); }); }); ctx.globalAlpha = 1;
      });
      if (!vol) peindreGeste();
    }
    function peindre3d() {
      if (parties() && partie(vue)) { peindreParties(); return; }
      var B = axesDe(cam), faces = enVolume().sort(function (a, b) { return b.z - a.z; });
      function traits(f) {
        fantome(f.k).forEach(function (t) { aLEcran(f.k, t, B).forEach(function (x) { trace(x, GRIS, 1.4, [2, 5]); }); });
        calques(f.k).forEach(function (q) { traitsDe(f.k, q.l).forEach(function (t) { aLEcran(f.k, t, B).forEach(function (x) { trace(x, q.c, f.k === vue ? q.e : q.e - 0.8); }); }); });
        donnees(f.k, B);
      }
      function bords(k, e, couleur, ep, tirets) { bordsDe(k, e).forEach(function (b) { poly([b.a, b.b].map(function (m) { return projeter(B, mondeP(k, m[0], m[1], b.pan)); }), null, couleur, ep, tirets); }); }
      if (zone(vue)) { peindreTranche(B, faces, traits, bords); if (!vol) peindreGeste(); return; }
      if (cam.e > 2) poly([[0, 0, 0], [V.L, 0, 0], [V.L, V.P, 0], [0, V.P, 0]].map(function (p) { return projeter(B, p); }), "rgba(34,36,32,.05)");
      faces.filter(function (f) { return !f.devant; }).forEach(function (f) { ctx.globalAlpha = 0.18; bords(f.k, null, GRIS, 1.2, [5, 5]); traits(f); ctx.globalAlpha = 1; });
      var devant = faces.filter(function (f) { return f.devant; });
      // Morceau par morceau, du plus loin au plus proche : le haut en retrait d'un buffet passe derrière son plateau.
      var R = feuilleDe(vue, faces), M = []; devant.forEach(function (f) {
        if (f.k === vue) pansDe(vue, R).forEach(function (q) { var C = q.coins.map(function (m) { return projeter(B, mondeP(vue, m[0], m[1], q.pan)); }); M.push({ C: C, z: (C[0][2] + C[2][2]) / 2, plein: "rgba(255,243,209,.82)" }); });
        else f.pans.forEach(function (q) { M.push({ C: q.coins, z: q.z, plein: "rgba(255,255,255,.76)" }); });
      });
      M.sort(function (a, b) { return b.z - a.z; }).forEach(function (m) { poly(m.C, m.plein); });
      devant.forEach(function (f) { if (f.k !== vue) bords(f.k, null, GRIS, 1.2, [5, 5]); });
      if (devant.some(function (f) { return f.k === vue; })) { bords(vue, R, JAUNE, 2, pivote ? [5, 5] : []); bords(vue, null, "rgba(122,86,0,.5)", 1.2, [5, 5]); peindreGrille(); }
      devant.forEach(function (f) {   // le nom d'une face encore vide, sur son plus grand morceau
        if (tous(f.k).length || etape === 2 || enCours && f.k === vue) return; nommer(f, TITRES[f.k], f.k === vue ? "#7A5600" : "#73756D");
      });
      devant.forEach(traits);
      if (!vol) peindreGeste();
    }
    // Les arêtes que donne une face voisine : en tirets foncés, elles deviennent de vrais traits avant de générer.
    function donnees(k, B) { if (enCours && k === vue) return; propose(k).forEach(function (t) { aLEcran(k, t.map(function (p) { return enUV(k, p); }), B).forEach(function (x) { trace(x, "#8A5F00", k === vue ? 2.6 : 2, [7, 5]); }); }); }
    // Un niveau ou une colonne : le meuble en fantôme, et la tranche choisie en jaune à sa place, avec son épaisseur.
    function peindreTranche(B, faces, traits, bords) {
      faces.forEach(function (f) { if (f.k === vue) return; ctx.globalAlpha = 0.45; bords(f.k, null, GRIS, 1.2, [5, 5]); traits(f); ctx.globalAlpha = 1; });
      var t = V.t[vue], n = vue.charAt(0) === "N", d = dims(vue), C = [[0, 0], [d[0], 0], [d[0], d[1]], [0, d[1]]], P = coinsDeFeuille(B, vue, feuilleDe(vue, faces));
      function ou(m, v) { return projeter(B, n ? [m[0], m[1], v * V.H] : [v * V.L, m[0], m[1]]); }
      var bas = C.map(function (m) { return ou(m, t.a); }), haut = C.map(function (m) { return ou(m, t.b); }); poly(bas.concat([bas[0]]), "rgba(232,164,0,.10)", JAUNE, 1.2, [4, 4]);
      C.forEach(function (m, i) { poly([bas[i], haut[i]], null, JAUNE, 1.2, [4, 4]); });
      poly(P.concat([P[0]]), "rgba(255,243,209,.82)", JAUNE, 2); poly(haut.concat([haut[0]]), null, "rgba(122,86,0,.5)", 1.2, [5, 5]);
      peindreGrille(); remplirZone(function (m) { return ou(m, t.b); }); var f = faces.filter(function (x) { return x.k === vue; })[0]; if (f) traits(f);
    }
    // Ce que la zone laisse plein (couleur bois) ou vide (rayé), d'après le contour dessiné.
    function remplirZone(ec) {
      var l = lu(vue), t = V.t[vue], d = dims(vue), C = null; if (enCours) return;
      if (l && !l.ouvert) C = l.contour.map(function (p) { return enUV(vue, [l.cadre[0] + p[0] * (l.cadre[2] - l.cadre[0]), l.cadre[3] - p[1] * (l.cadre[3] - l.cadre[1])]); }); else if (!vues[vue].length) { C = fantome(vue).map(function (x) { return x[0]; }); if (!C.length) C = [[0, 0], [d[0], 0], [d[0], d[1]], [0, d[1]]]; }
      if (!C) return; var P = C.map(ec); if (!t.vide) { poly(P, vues[vue].length ? "rgba(201,154,86,.38)" : "rgba(201,154,86,.2)"); return; }
      ctx.save(); ctx.beginPath(); P.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.fill(); ctx.clip();
      var b = cadreDe([P]), h = b[3] - b[1]; for (var x = b[0] - h; x < b[2]; x += 11) poly([[x, b[3]], [x + h, b[1]]], null, "rgba(34,36,32,.34)", 1); ctx.restore();
    }
    // Ce que fait le doigt : le trait en cours, la gomme, les alignements, les points à tirer.
    function peindreGeste() {
      peindrePoints(); if (enCours) aLEcran(vue, suite(enCours, function (p) { return enUV(vue, p); })).forEach(function (x) { trace(x, ENCRE, 3); });
      if (gomme) { ctx.beginPath(); ctx.arc(gomme[0], gomme[1], 14, 0, 7); ctx.strokeStyle = "#73756D"; ctx.lineWidth = 1.5; ctx.stroke(); }
      var d = dims(vue), K = partie(vue) ? partie(vue).cadre : [-d[0], -d[1], 2 * d[0], 2 * d[1]]; guides.forEach(function (x) { var m = enUV(vue, x.p); aLEcran(vue, x.v ? [[m[0], K[1]], [m[0], K[3]]] : [[K[0], m[1]], [K[2], m[1]]]).forEach(function (l) { poly(l, null, JAUNE, 1, [3, 4]); }); });
      peindreCible(); if (outil !== "points" || enCours || pivote) return;
      var B2 = axesDe(cam); if (aides.accrocher) accroches().forEach(function (a) { if (a.sorte !== "coin" && !a.autre) return; var s = versEcran(a.p); ctx.beginPath(); ctx.arc(s[0], s[1], 4, 0, 7); ctx.fillStyle = "#FFFFFF"; ctx.fill(); ctx.strokeStyle = "#8A8C84"; ctx.lineWidth = 1.5; ctx.stroke(); });
      if (premier && pointChoisi()) { var s0 = tourne ? projeter(B2, premier) : deMM(placeSur(V, vue, plis(vue), premier) || [0, 0]), s1 = tourne ? projeter(B2, pointChoisi()) : versEcran(choisi ? vues[vue][choisi.t][choisi.p] : ancre); poly([s0, s1], null, JAUNE, 2.5, [6, 5]); rond(s0); }
      function rond(s) { ctx.beginPath(); ctx.arc(s[0], s[1], 9, 0, 7); ctx.fillStyle = "#FFC93C"; ctx.fill(); ctx.strokeStyle = ENCRE; ctx.lineWidth = 2; ctx.stroke(); }
      if (ancre) rond(versEcran(ancre));
      vues[vue].forEach(function (t, i) {
        if (choisi && choisi.t === i && choisi.e != null) { var X = suite(t.slice(choisi.e, choisi.f + 1), function (p) { return enUV(vue, p); }); X.net = estNet(t); aLEcran(vue, X).forEach(function (x) { x.net = X.net; trace(x, JAUNE, 5); }); }
        coins(t).forEach(function (j) { if (j && j === t.length - 1 && Math.hypot(t[j][0] - t[0][0], t[j][1] - t[0][1]) < 12 * parPx()) return; var s = versEcran(t[j]), oui = choisi && choisi.t === i && choisi.p === j; ctx.beginPath(); ctx.arc(s[0], s[1], oui ? 9 : 6, 0, 7); ctx.fillStyle = oui ? "#FFC93C" : "#FFFFFF"; ctx.fill(); ctx.strokeStyle = ENCRE; ctx.lineWidth = 2; ctx.stroke(); });
      });
    }
    // Un carreau de la grille, en mm : celui qui se lit encore à ce zoom, ou celui qu'on a choisi.
    function pasGrille() { var m = parPx() * carte(vue).s, i = Math.max(0, PAS.indexOf(aides.pas)); while (i < PAS.length - 1 && PAS[i] / m < (aides.pas ? 5 : 7.2)) i++; return PAS[i]; }
    // La grille part du coin avant gauche du meuble, au sol : d'une face à l'autre, les carreaux se suivent.
    function departGrille(k) { if (partie(k)) return depuis(k); return k === "gauche" ? V.P : k === "dessous" || k === "arriere" ? V.L : 0; }
    // Dans un niveau ou une colonne, elle est là d'office : on y dessine à l'échelle, sans la face sous les yeux.
    function avecGrille() { return zone(vue) ? !sansGrille : aides.grille; }
    function peindreGrille() {
      if (!avecGrille() || vol) return; var d = dims(vue), p = pasGrille(), g = GROS[p], u0 = departGrille(vue), L = [], B = axesDe(cam);
      if (!tourne) L = [{ b: [(-LG / 2 - cam.tx) / cam.ech + d[0] / 2, (cam.ty - HT / 2) / cam.ech + d[1] / 2, (LG / 2 - cam.tx) / cam.ech + d[0] / 2, (HT / 2 + cam.ty) / cam.ech + d[1] / 2] }];
      else L = pansDe(vue, feuilleDe(vue, enVolume())).map(function (q) { return { b: [q.coins[0][0], q.coins[0][1], q.coins[2][0], q.coins[2][1]], pan: q.pan }; });
      [false, true].forEach(function (gros) {
        ctx.beginPath(); L.forEach(function (z) {
          var b = z.b; function ligne(m, n) { m = tourne ? projeter(B, mondeP(vue, m[0], m[1], z.pan)) : deMM(m); n = tourne ? projeter(B, mondeP(vue, n[0], n[1], z.pan)) : deMM(n); ctx.moveTo(m[0], m[1]); ctx.lineTo(n[0], n[1]); }
          [0, 1].forEach(function (k) {
            var o0 = k ? 0 : u0, de = Math.ceil((b[k] - o0) / p - 1e-6), a = Math.floor((b[k + 2] - o0) / p + 1e-6), t = Math.round(g / p);
            for (var i = de; i <= a; i++) { if ((i % t === 0) !== gros) continue; var c = o0 + i * p; if (k) ligne([b[0], c], [b[2], c]); else ligne([c, b[1]], [c, b[3]]); }
          });
        });
        ctx.strokeStyle = gros ? "rgba(34,60,90,.22)" : "rgba(34,60,90,.07)"; ctx.lineWidth = gros ? 1 : 0.8; ctx.setLineDash([]); ctx.stroke();
      });
    }
    // Les points où l'on peut repartir : en jaune, ceux qui viennent d'une face voisine.
    function peindrePoints() {
      if (!aides.accrocher || vol || outil === "gomme") return;
      accroches().forEach(function (a) {
        if (a.sorte !== "commun" && (a.sorte !== "point" || outil !== "droit" || pivote)) return; var s = versEcran(a.p), c = a.sorte === "commun";
        ctx.beginPath(); ctx.arc(s[0], s[1], c ? 5.5 : 3, 0, 7); ctx.fillStyle = c ? "#FFC93C" : "#73756D"; ctx.fill(); if (c) { ctx.strokeStyle = ENCRE; ctx.lineWidth = 1.5; ctx.stroke(); }
      });
    }
    function peindreCible() {   // là où le trait se pose
      if (!geste || !geste.cible) return; var c = geste.cible, s = versEcran(c.p);
      if (c.sorte && c.sorte !== "aligne") { ctx.beginPath(); ctx.arc(s[0], s[1], c.sorte === "trait" ? 7 : 11, 0, 7); ctx.strokeStyle = JAUNE; ctx.lineWidth = 3; ctx.stroke(); }
    }
    // La longueur du trait en cours reste au même coin, sous « 2D » : le doigt ne passe plus devant (Nico, 02/01/2027).
    // À main levée, on mesure le côté que le doigt est en train de tirer, depuis son dernier coin.
    function mesureFixe() {
      var g = geste; if (!g || g.sorte !== "droit" && g.sorte !== "trait" || !enCours || enCours.length < 2 || !mesurable()) return;
      var t = enCours, j = 0; if (g.sorte === "trait" && aMain(t)) { var q = coinsDe(t, 14 * parPx()); j = q[q.length - 2]; }
      var a = enUV(vue, t[j]), b = enUV(vue, t[t.length - 1]), l = ecart(a, b); if (l / (parPx() * carte(vue).s) < 8) return;
      var an = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) / DEG); an = Math.round(Math.min(an, 180 - an)); var mot1 = A.cm(Math.round(l)) + (an > 0 && an < 90 ? " · " + an + "°" : "");
      ctx.font = "700 17px " + police; var w = ctx.measureText(mot1).width + 24;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(6, 52, w, 34, 9); else ctx.rect(6, 52, w, 34); ctx.fillStyle = "#FFFFFF"; ctx.fill(); ctx.strokeStyle = ENCRE; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = ENCRE; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(mot1, 18, 69.5);
    }
    // Le doigt cache ce qu'il trace ou gomme : une loupe le montre, du côté libre de la feuille. À gauche, elle passe sous la longueur.
    function loupe() {
      var g = geste; if (!g || !g.loupe || !(g.sorte === "trait" || g.sorte === "gomme" && gomme || g.cible && (g.sorte === "droit" || g.sorte === "point" && g.fait))) return;
      var s = g.sorte === "trait" ? g.ecran[g.ecran.length - 1] : g.sorte === "gomme" ? gomme : versEcran(g.cible.p), R = 48, z = 2.2, bas = (g.sorte === "droit" || g.sorte === "trait") && mesurable() ? 42 : 0;
      function ou(c) { return [c > 0 ? LG - R - 8 : R + 8, R + 52 + (c < 0 ? bas : 0)]; }
      if (!g.cote || ecart(s, ou(g.cote)) < R + 34) g.cote = s[0] < LG / 2 ? 1 : -1;   // elle ne change de côté que si le doigt s'en approche
      var x = ou(g.cote)[0], y = ou(g.cote)[1];
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fillStyle = "#FFFFFF"; ctx.fill(); ctx.clip(); ctx.translate(x - s[0] * z, y - s[1] * z); ctx.scale(z, z); scene(); ctx.restore();
      ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.strokeStyle = "#73756D"; ctx.lineWidth = 1.5; ctx.stroke(); poly([[x - 7, y], [x + 7, y]], null, JAUNE, 1.5); poly([[x, y - 7], [x, y + 7]], null, JAUNE, 1.5);
    }
    function bordsPleins(Pa) { (Pa.pans || [{ u0: Pa.cadre[0], v0: Pa.cadre[1], u1: Pa.cadre[2], v1: Pa.cadre[3] }]).forEach(function (p) { poly([[p.u0, p.v0], [p.u1, p.v0], [p.u1, p.v1], [p.u0, p.v1]].map(deMM), "rgba(255,250,236,.9)"); }); }
    function peindrePlat() {
      var Pa = partie(vue), K = Pa && Pa.cadre; if (Pa) bordsPleins(Pa); peindreGrille();
      var d = dims(vue), g = [LG / 2 + cam.tx - d[0] / 2 * cam.ech, HT / 2 + cam.ty - d[1] / 2 * cam.ech, d[0] * cam.ech, d[1] * cam.ech], b = BORDS[base(vue)], l = zone(vue) ? null : lu(vue);
      if (K) { var z0 = deMM([K[0], K[3]]), z1 = deMM([K[2], K[1]]); g = [z0[0], z0[1], z1[0] - z0[0], z1[1] - z0[1]]; }
      if (Pa && !Pa.dos) { b = K[1] < 2 ? { bas: "Sol" } : {}; var P2 = parties(); if (vue === "droite") { b.gauche = "Bout"; b.droite = "Coin"; } else if (vue === "gauche") { b.gauche = "Coin"; b.droite = "Bout"; } else { if (K[0] > 1 && P2.droite) b.gauche = "Coin"; if (K[2] < d[0] - 1 && P2.gauche) b.droite = "Coin"; } }
      // Le volume de référence, en pointillés tant que le contour n'est pas fait, avec le mur et le sol à leur place.
      if (!Pa && (!l || l.ouvert)) { ctx.strokeStyle = "#CFCBC0"; ctx.lineWidth = 1; ctx.setLineDash([5, 5]); ctx.strokeRect(g[0], g[1], g[2], g[3]); ctx.setLineDash([]); }
      ctx.lineCap = "butt";
      function bord(c, nom) {
        var e = nom === "Mur" ? 6 : nom === "Sol" ? 2 : 0, x0 = g[0] - 10, x1 = g[0] + g[2] + 10, y0 = g[1] - 10, y1 = g[1] + g[3] + 10, m = 9;
        if (e) poly(c === "bas" ? [[x0, y1 - 4], [x1, y1 - 4]] : c === "haut" ? [[x0, y0], [x1, y0]] : c === "gauche" ? [[x0, y0], [x0, y1]] : [[x1, y0], [x1, y1]], null, PALE, e);
        var ex = c === "bas" || c === "haut" ? [g[0] + g[2] / 2, c === "bas" ? y1 + m : y0 - m - 4, 20, 8] : [c === "gauche" ? x0 - m - 3 : x1 + m + 3, g[1] + g[3] / 2, 8, 20]; ecrits.push([ex[0] - ex[2], ex[1] - ex[3], ex[0] + ex[2], ex[1] + ex[3]]);
        ctx.save(); if (c === "bas") mot(nom, g[0] + g[2] / 2, y1 + m); else if (c === "haut") mot(nom, g[0] + g[2] / 2, y0 - m - 4); else { ctx.translate(c === "gauche" ? x0 - m - 3 : x1 + m + 3, g[1] + g[3] / 2); ctx.rotate(-Math.PI / 2); mot(nom, 0, 0); } ctx.restore();
      }
      Object.keys(b).forEach(function (c) { bord(c, b[c]); }); ctx.lineCap = "round"; ctx.lineJoin = "round";
      if (zone(vue)) remplirZone(deMM);
      if (Pa) { cadres(vue).forEach(function (t) { trace(suite(t, versEcran), "#9A9C93", 2.4); }); dedans[vue].forEach(function (t) { trace(suite(t, versEcran), ENCRE, 3); }); peindreGeste(); return; }
      if (!enCours) fantome(vue).forEach(function (t) { trace(suite(t, deMM), GRIS, 1.6, [2, 6]); });
      if (etape === 2 && (vue === "droite" || vue === "gauche") && enAile()) debutAile().forEach(function (y) { var u = vue === "droite" ? y : d[0] - y; trace([deMM([u, 0]), deMM([u, d[1]])], "#CFCBC0", 1.4, [5, 5]); });
      calques(vue).forEach(function (q) { q.l.forEach(function (t) { trace(suite(t, versEcran), q.c, q.e); }); }); if (!zone(vue)) donnees(vue);
      peindreGeste();
    }
    // ---------------------------------------------------------- les repères : un numéro par point, une lettre par arête (Nico, 01/01/2027)
    // Le même point vu sur deux faces n'a qu'un numéro, la même arête qu'une lettre. Un repère ne change pas pendant qu'on dessine.
    var regP = [], regA = {}, ecrits = [];   // ecrits : les mots posés sur la feuille (« Sol », « Mur »)
    function reperes() {
      if (memo.reperes) return memo.reperes; var tol = Math.max(14, 0.012 * Math.max(V.L, V.H, V.P)), pts = [], ar = [], nums = {}, cotes3 = {};
      function point(P, cle) { var q = pts.filter(function (x) { return loin3(x.P, P) < tol; })[0]; if (!q) { q = { P: P, cle: cle, n: 0 }; pts.push(q); } if (cle) nums[cle] = q; return q; }
      (parties() ? Object.keys(parties()) : ORDRE.concat(zone(vue) ? [vue] : [])).forEach(function (k) {
        var T0 = partie(k) ? cadres(k) : tour[k].concat(propose(k)), n1 = T0.length; T0.concat(dedans[k] || []).forEach(function (t, i) {
          var c = coinsSur(t, k), M = t.map(function (p) { return enUV(k, p); }), B = estNet(t) ? 1 : 0, cle = k + (i < n1 ? ":c" + i : ":d" + (i - n1)) + ":"; c.forEach(function (j, q) { point(mondeP(k, M[j][0], M[j][1]), cle + (B && q === c.length - 1 ? 0 : j)); });
          for (var q = 0; q + 1 < c.length; q++) cheminPli(V, k, plis(k), M.slice(c[q], c[q + 1] + 1)).forEach(function (x) {
            function arete(P, m, marche) { var a = point(P[0]), b = point(P[P.length - 1]); if (a === b) return; var l = 0, h = 0; for (var z = 1; z < P.length; z++) l += loin3(P[z - 1], P[z]); for (z = 1; z < P.length; z++) { var d = loin3(P[z - 1], P[z]); if (h + d >= l / 2) break; h += d; } z = Math.min(z, P.length - 1);
              var f = borne((l / 2 - h) / (loin3(P[z - 1], P[z]) || 1), 0, 1), e = { a: a, b: b, k: k, P: [0, 1, 2].map(function (w) { return P[z - 1][w] + (P[z][w] - P[z - 1][w]) * f; }), m: [0, 1].map(function (w) { return m[z - 1][w] + (m[z][w] - m[z - 1][w]) * f; }), de: P[0], vers: P[P.length - 1], marche: marche }; ar.push(e); (cotes3[cle + c[q]] = cotes3[cle + c[q]] || []).push(e); }
            if (x.marche) { arete(x.P.slice(0, 2), x.M.slice(0, 2), true); arete(x.P.slice(1), x.M.slice(1)); } else arete(x.P, x.M);
          });
        });
      });
      // Un point déjà connu garde son numéro, même après l'avoir déplacé ; un nouveau prend le premier numéro libre.
      var pris = {}; function donner(q, x) { q.n = x.n; pris[x.n] = 1; }
      pts.forEach(function (q) { var m = tol, x = null; regP.forEach(function (y) { var d = loin3(y.P, q.P); if (!pris[y.n] && d < m) { m = d; x = y; } }); if (x) donner(q, x); });
      pts.forEach(function (q) { var x = !q.n && q.cle && regP.filter(function (y) { return y.cle === q.cle && !pris[y.n]; })[0]; if (x) donner(q, x); });
      var n = 1; pts.forEach(function (q) { if (q.n) return; while (pris[n]) n++; donner(q, { n: n }); });
      regP = pts.map(function (q) { return { P: q.P, n: q.n, cle: q.cle }; }).concat(regP.filter(function (y) { return !pris[y.n]; })).slice(0, 400);
      var prisA = {}, neufs = {}, reg = {}; ar.forEach(function (e) { e.cle = Math.min(e.a.n, e.b.n) + "-" + Math.max(e.a.n, e.b.n); if (regA[e.cle] != null) { reg[e.cle] = regA[e.cle]; prisA[regA[e.cle]] = 1; } else neufs[e.cle] = 1; });
      n = 0; Object.keys(neufs).forEach(function (c) { while (prisA[n]) n++; reg[c] = n; prisA[n] = 1; }); Object.keys(regA).forEach(function (c) { if (reg[c] == null && !prisA[regA[c]]) reg[c] = regA[c]; }); regA = reg;
      ar.forEach(function (e) { e.l = lettre(regA[e.cle]); }); return (memo.reperes = { pts: pts, aretes: ar, nums: nums, cotes: cotes3, tol: tol });
    }
    function numero(P) { var R = reperes(), q = P && R.pts.filter(function (x) { return loin3(x.P, P) < R.tol; })[0]; return q ? q.n : 0; }
    function peindreReperes() {
      if (!aides.reperes || vol || geste && geste.sorte === "point" && geste.fait) return; var R = reperes(), B = axesDe(cam), boites = [], centre, d = dims(vue), pl = plis(vue);
      function ecran(P, m) { return tourne && !zone(vue) ? projeter(B, P) : deMM(m); } centre = deMM([d[0] / 2, d[1] / 2]);
      // Ni sous un bouton, ni sur un mot du bord, ni sur un trait tant qu'il reste une autre place.
      el.querySelectorAll(".modes-toile,.aides-toile,.cotes-toile,.retours-toile,.recentrer,.copier").forEach(function (b) { if (!b.hidden) boites.push([b.offsetLeft - 1, b.offsetTop - 1, b.offsetLeft + b.offsetWidth + 1, b.offsetTop + b.offsetHeight + 1]); });
      boites.push([0, HT - 36, 116, HT]); boites = boites.concat(ecrits); var traits2 = []; tousIci(vue).concat(partie(vue) ? [] : propose(vue)).forEach(function (t) { var c = coins(t); aLEcran(vue, c.map(function (j) { return enUV(vue, t[j]); }), B).forEach(function (x) { for (var i = 0; i + 1 < x.length; i++) traits2.push([x[i], x[i + 1]]); }); });
      function degage(x, y, w) { return !traits2.some(function (z) { return versSegment([x, y], z[0], z[1]) < 9 || w > 9 && (versSegment([x - w + 8, y], z[0], z[1]) < 8 || versSegment([x + w - 8, y], z[0], z[1]) < 8); }); }
      function libre2(b) { return b[0] > 2 && b[1] > 2 && b[2] < LG - 2 && b[3] < HT - 2 && !boites.some(function (x) { return b[0] < x[2] && b[2] > x[0] && b[1] < x[3] && b[3] > x[1]; }); }
      // Les points d'abord, les leurs et ceux des faces voisines ; puis les lettres, là où il reste de la place.
      var P0 = []; R.pts.forEach(function (q) { var m = zone(vue) && !dansTranche(V, vue, q.P) ? null : placeSur(V, vue, pl, q.P); if (!m) return; var e = ecran(q.P, m); if (P0.some(function (x) { return Math.hypot(x.e[0] - e[0], x.e[1] - e[1]) < 5; })) return; P0.push({ e: e, n: !tourne && !zone(vue) && numero(mondeP(vue, m[0], m[1])) || q.n }); boites.push([e[0] - 5, e[1] - 5, e[0] + 5, e[1] + 5]); });
      function pastille(t, x, y, fond, encre, rond) { var w = Math.max(16, 7.4 * t.length + 7); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - w / 2, y - 8, w, 16, rond ? 8 : 4); else ctx.rect(x - w / 2, y - 8, w, 16); ctx.fillStyle = fond; ctx.fill(); ctx.strokeStyle = encre; ctx.lineWidth = 1; ctx.stroke(); ctx.font = "700 11.5px " + police; ctx.fillStyle = encre; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(t, x, y + 0.5); }
      var jaunes = accroches().filter(function (x) { return x.sorte === "commun"; }).map(function (x) { return versEcran(x.p); }); if (outil !== "points") P0.forEach(function (q) { if (traits2.some(function (z) { return ecart(z[0], q.e) < 3 || ecart(z[1], q.e) < 3; }) || jaunes.some(function (z) { return ecart(z, q.e) < 4; })) return; ctx.beginPath(); ctx.arc(q.e[0], q.e[1], 2.6, 0, 7); ctx.fillStyle = ENCRE; ctx.fill(); });
      P0.forEach(function (q) {
        var t = String(q.n), w = Math.max(16, 7.4 * t.length + 7) / 2, a = Math.atan2(q.e[1] - centre[1], q.e[0] - centre[0]); a = Math.round((a / Math.PI * 4 - 1) / 2) * 2 + 1;
        for (var i = 0; i < 32; i++) { var an = (a + (i % 2 ? 1 : -1) * Math.ceil((i % 8) / 2)) * Math.PI / 4, f = i % 16 < 8 ? 16 : 24, x = q.e[0] + Math.cos(an) * (f + w - 8), y = q.e[1] + Math.sin(an) * f, b = [x - w, y - 8, x + w, y + 8]; if (libre2(b) && (i > 15 || degage(x, y, w))) { boites.push(b); pastille(t, x, y, "#FFFFFF", ENCRE, true); return; } }
      });
      var dites2 = {}; R.aretes.forEach(function (e) {
        if (dites2[e.l] || zone(vue) && e.k !== vue) return; var m, a, b, c; if (e.k === vue) m = e.m; else { m = placeSur(V, vue, pl, e.P); if (!m || !placeSur(V, vue, pl, e.de) || !placeSur(V, vue, pl, e.vers)) return; }
        if (!tourne && e.marche) return; c = ecran(e.P, m); if (tourne && !zone(vue)) { a = projeter(B, e.de); b = projeter(B, e.vers); } else { a = placeSur(V, vue, pl, e.de); b = placeSur(V, vue, pl, e.vers); if (!a || !b) return; a = deMM(a); b = deMM(b); }
        var u = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(u[0], u[1]); if (l < 24) return; u = [u[0] / l, u[1] / l]; var n = [-u[1], u[0]]; if ((c[0] - centre[0]) * n[0] + (c[1] - centre[1]) * n[1] < 0) n = [-n[0], -n[1]];
        for (var i = 0; i < 20; i++) { var s1 = i % 2 ? -1 : 1, g = [0, 0.16, -0.16, 0.3, -0.3][(i >> 1) % 5] * l, w = Math.max(16, 7.4 * e.l.length + 7) / 2, x = c[0] + n[0] * (5 + w) * s1 + u[0] * g, y = c[1] + n[1] * 13 * s1 + u[1] * g, q = [x - w, y - 8, x + w, y + 8]; if (libre2(q) && (i > 9 || degage(x, y, w))) { boites.push(q); dites2[e.l] = 1; pastille(e.l, x, y, "#FFEDC2", "#6B4A00"); return; } }
      });
    }
    // L'échelle, comme sur une carte : une longueur ronde qui suit le zoom, le long de la face.
    var REGLES = [5, 10, 20, 50, 100, 200, 500, 1000, 2000];
    function peindreEchelle() {
      if (vol) return; var d = dims(vue), c = [d[0] / 2, d[1] / 2], a = deMM([c[0] - 50, c[1]]), b = deMM([c[0] + 50, c[1]]), px = Math.hypot(a[0] - b[0], a[1] - b[1]) / 100, l = REGLES.filter(function (x) { return x * px <= 96; }).pop(); if (!l || !(px > 0)) return;
      var w = l * px, x0 = 12, y0 = HT - 13, t = A.cm(l); function regle(c2, e) { poly([[x0, y0 - 6], [x0, y0], [x0 + w, y0], [x0 + w, y0 - 6]], null, c2, e); } regle("rgba(255,255,255,.95)", 5); regle(ENCRE, 1.8);
      ctx.font = "600 12px " + police; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.strokeText(t, x0 + 3, y0 - 9); ctx.fillStyle = ENCRE; ctx.fillText(t, x0 + 3, y0 - 9);
    }
    // Un petit cube dit de quel côté on est : la face que l'on dessine y est jaune.
    // Un L ou un U : son plan, vu de dessus, avec la partie qu'on dessine en jaune.
    function planParties(Pa) {
      var l = lesAiles(), e = 34 / Math.max(V.L, V.P), y1 = Math.max.apply(null, l.map(function (a) { return a.y1; })), c0 = ctx; ctx = ctx2; ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, 44, 44); ctx.lineJoin = "round";
      function carre(x0, y0, x2, y2, ici) { poly([[x0, y0], [x2, y0], [x2, y2], [x0, y2], [x0, y0]].map(function (p) { return [22 + (p[0] - V.L / 2) * e, 22 - (p[1] - V.P / 2) * e]; }), ici ? "#FFC93C" : "#FFFFFF", ici ? "#7A5600" : "#8A8C84", 1.2); }
      l.forEach(function (a) { if (a.droite ? vue !== "gauche" : vue !== "droite") carre(a.x0, a.y0, a.x1, a.y1); }); carre(0, y1, V.L, V.P, vue === "face"); l.forEach(function (a) { if (a.droite ? vue === "gauche" : vue === "droite") carre(a.x0, a.y0, a.x1, a.y1, true); });
      if (Pa[vue].dos) poly([[0, V.P], [V.L, V.P]].map(function (p) { return [22 + (p[0] - V.L / 2) * e, 22 - (p[1] - V.P / 2) * e]; }), null, JAUNE, 4); ctx = c0;
    }
    function repere() {
      if (partie(vue)) { planParties(parties()); return; }
      var B = axesDe({ a: ANGLES3D[base(vue)][0], e: ANGLES3D[base(vue)][1] }), x = 22, y = 22, h = 12, S = { face: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], droite: [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], gauche: [[-1, 1, -1], [-1, -1, -1], [-1, -1, 1], [-1, 1, 1]], dessus: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], dessous: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], arriere: [[1, 1, -1], [-1, 1, -1], [-1, 1, 1], [1, 1, 1]] }, c0 = ctx;
      ctx = ctx2; ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, 44, 44); ctx.lineJoin = "round";
      Object.keys(S).map(function (k) { var P = S[k].map(function (p) { return [x + scal(p, B.r) * h, y - scal(p, B.u) * h]; }), s = 0; P.forEach(function (p, i) { var n = P[(i + 1) % 4]; s += p[0] * n[1] - n[0] * p[1]; }); return { k: k, P: P, d: s < 0 }; })
        .filter(function (f) { return f.d; }).forEach(function (f) { poly(f.P.concat([f.P[0]]), f.k === vue ? "#FFE4A0" : "#FFFFFF", "#8A8C84", 1.1); });
      if (zone(vue)) {   // la tranche choisie, en jaune dans le cube
        var t = V.t[vue], e = vue.charAt(0) === "N" ? 2 : 0; Object.keys(S).forEach(function (k) { var P = S[k].map(function (p) { p = p.slice(); p[e] = 2 * (p[e] > 0 ? t.b : t.a) - 1; return [x + scal(p, B.r) * h, y - scal(p, B.u) * h]; }), s = 0; P.forEach(function (p, i) { var n = P[(i + 1) % 4]; s += p[0] * n[1] - n[0] * p[1]; }); if (s < 0) poly(P.concat([P[0]]), "#FFC93C", "#7A5600", 1.1); });
      }
      ctx = c0;
    }
    function scene() { ecrits = []; if (plat()) peindrePlat(); else peindre3d(); }
    function peindre() {
      if (!toile.width) return; ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, LG, HT); ctx.lineCap = "round"; ctx.lineJoin = "round";
      scene(); peindreReperes(); peindreEchelle(); loupe(); mesureFixe(); var gr = q('[data-r="grille"]'), dg = avecGrille() && !vol ? "La grille, un carreau de " + A.cm(pasGrille()) : "La grille"; if (!vol && gr.getAttribute("aria-label") !== dg) gr.setAttribute("aria-label", dg);   // le bouton dit la taille d'un carreau, qui change avec le zoom
      var ici = !vol && ailleurs(); q('[data-a="recentrer"]').hidden = !ici; var co = q('[data-a="copier"]'); co.hidden = ici || !!vol || HT < 300 || !enFaceVide(); co.textContent = zone(vue) ? "Partir de cette forme" : "Partir de la forme d'en face";
    }

    // ---------------------------------------------------------- l'état : annuler, garder, dire
    function photo() { return JSON.stringify([tour, V, cartes, origine, dites, dedans, etape]); }
    function retenir(avant) { defait.push(avant || photo()); if (defait.length > 60) defait.shift(); refait = []; }
    function voyager(de, vers) {
      if (!de.length) return; vers.push(photo()); var j = JSON.parse(de.pop()), av = JSON.stringify([V, vue, etape, !!parties()]); tour = j[0]; dedans = j[5]; couche(j[6]); V = j[1]; cartes = j[2]; origine = j[3]; dites = j[4]; laisser(); dit = ""; if (zone(vue) && !(V.t || {})[vue]) vue = "face"; oublier(); if (parties() && !partie(vue)) vue = "face";
      if (JSON.stringify([V, vue, etape, !!parties()]) !== av) aller(vise(vue, tourne, angles())); garder(); tout();
    }
    function zonesUtiles(W, l) { var r = {}; Object.keys(W.t || {}).forEach(function (k) { if (W.t[k].vide || (l[k] || []).length) r[k] = W.t[k]; }); return JSON.stringify(r); }
    function modifie() { return zonesUtiles(V, tour) !== departT || toutes().some(function (k) { return JSON.stringify(tour[k]) !== (depart[k] || "[]") || JSON.stringify(dedans[k] || []) !== (departD[k] || "[]"); }) || ["L", "H", "P"].some(function (c) { return V[c] !== V0[c]; }); }
    function oublier() { memo = {}; }
    function trace0() { return outil === "crayon" || outil === "droit"; }
    function regler() { if (o.regler) o.regler(aides); }
    // Le dessin est-il à l'échelle ? En 3D, sur la grille, ou accroché à une face voisine : ce qui est tracé donne alors les cotes.
    function aLEchelle() { return tourne || zone(vue) || aides.grille || tour[vue].some(function (t) { return [t[0], t[t.length - 1]].some(function (p) { return communs(vue).some(function (c) { return ecart(c, p) * carte(vue).s < 2; }); }); }); }
    function mesurable() { return tourne || etape === 2 || aides.grille || V.regle || ["L", "H", "P"].some(function (c) { return dites[c]; }) || ORDRE.some(function (k) { return k !== vue && tour[k].length; }); }
    function garder() { o.garder(modifie() ? { vues: tour, dedans: dedans, etape: etape, V: V, cartes: cartes, origine: origine, dites: dites, t: Date.now() } : null); }
    // Après un changement, les cotes du volume suivent le dessin ; le trait, lui, reste à l'écran là où le doigt l'a laissé.
    function change(avant) {
      retenir(avant); oublier(); if (etape === 2) { if (carte(vue) && !contour(vue).length) carte(vue).vrai = true; garder(); tout(); return; }   // à l'intérieur, rien ne change la forme ni les cotes
      var donne = !zone(vue) && propose(vue).length, l = donne ? luPlein(vue) : lu(vue);
      if (l && !l.ouvert && (donne || !aFinir(l))) caler(l, defait[defait.length - 1]);
      garder(); tout();
    }
    // Une vue qu'on retouche est déjà à l'échelle : tirer un de ses points ne redonne pas ses proportions à tout le meuble.
    function caler(l, avant) {
      var deja = avant ? JSON.parse(avant)[0][vue] : null, retouche = !!(deja && deja.length && (function (x) { return x && !x.ouvert; })(lire(aides.accrocher ? accrocher(deja) : deja, !aides.droits, base(vue))));
      if (ORDRE.some(function (k) { return k !== vue && lu(k); }) && (retouche || aLEchelle())) { if (aLEchelle() || carte(vue).vrai) carte(vue).vrai = true; agrandir(l, avant); } else { suivre(l); if (aLEchelle()) carte(vue).vrai = true; }
    }
    // Au trait droit, le tour se ferme côté après côté : tant qu'il en manque un, le volume attend.
    function aFinir(l, k) { var t = contour(k || vue); return !!l && !l.exact && t.some(estTrace) && !t.some(estNet) && (l.ferme || t.every(estTrace)); }
    // Avant de générer : une face restée sans son dernier côté donne enfin ses cotes.
    function conclure() {
      var v0 = vue, V1 = JSON.stringify(V), av = photo(), plus = false; if (zone(vue) && !tour[vue].length && !V.t[vue].vide) { oterZone(vue); vue = v0 = "face"; }
      // Les arêtes qu'une autre face donne déjà deviennent de vrais traits : on les retrouve en revenant dans « Dessiner » (Nico, 01/01/2027).
      oublier(); var T = toutMM(), neufs = {}; ORDRE.forEach(function (k) { if (!contour(k).length || JSON.stringify(tour[k]) === depart[k]) return; var l = lu(k); if (!l || l.ouvert || l.ferme || aFinir(l, k)) neufs[k] = manquants(V, k, T, !aides.droits, false).map(function (t) { return t.map(function (m) { return deUV(k, m); }); }); });
      Object.keys(neufs).forEach(function (k) { if (neufs[k].length) { tour[k] = tour[k].concat(neufs[k]); plus = true; } });
      ORDRE.forEach(function (k) { if (!contour(k).length || JSON.stringify(tour[k]) === depart[k]) return; vue = k; oublier(); var l = lu(k); if (l && !l.ouvert && (aFinir(l) || (neufs[k] || []).length)) caler(l, null); });   // les faces seulement : un niveau garde sa place
      vue = v0; oublier(); if (JSON.stringify(V) !== V1) cam = vise(vue, tourne, angles()); if (plus) { retenir(av); garder(); tout(); }
    }
    function suivre(l) {   // le volume se cale sur la vue dessinée
      var c = carte(vue), W = ajuster(V, vue, tousLus(), dites), w = l.cadre[2] - l.cadre[0], h = l.cadre[3] - l.cadre[1], ax = AXES[vue];
      // En 3D ou sur la grille, on dessine à l'échelle du volume que l'on voit : ses cotes deviennent celles du trait.
      if (aLEchelle() && !dites[ax[0]] && !dites[ax[1]]) { var lim = limites(enPlateau(tousLus())), D = copie(V); [w, h].forEach(function (x, i) { D[ax[i]] = borne(Math.round(x * c.s / 10) * 10, lim[ax[i]][0], lim[ax[i]][1]); }); if (Math.abs(D[ax[0]] / D[ax[1]] / (w / h) - 1) < 0.05) W = D; }
      var d = [W[ax[0]], W[ax[1]]]; if (Math.abs(d[0] / d[1] / (w / h) - 1) >= 0.05) return;
      var coin = [l.cadre[0], l.cadre[3]], n = { x: coin[0], y: coin[1], s: d[1] / h }, m = n.s / c.s, X = versEcran(coin), uv = enUV(vue, coin), P0 = monde(vue, uv[0], uv[1]), ech = cam.ech / m;
      poserV(W, vue); cartes[vue] = n;
      if (tourne) { var P1 = monde(vue, 0, 0); cam.c = cam.c.map(function (x, i) { return P1[i] + m * (x - P0[i]); }); cam.n *= m; cam.ech = ech; }
      else { var k = vise(vue, false); k.ech = ech; k.tx = X[0] - LG / 2 + d[0] / 2 * ech; k.ty = X[1] - HT / 2 - d[1] / 2 * ech; cam = k; }
    }
    // Ce qu'une face occupe dans le volume, en mm : { L: [de, à], … }.
    function emprise(k, l) { var r = {}, P = [[l.cadre[0], l.cadre[1]], [l.cadre[2], l.cadre[3]]].map(function (p) { var m = enUV(k, p); return monde(k, m[0], m[1]); }); axesVue(k).forEach(function (d) { var i = { L: 0, P: 1, H: 2 }[d]; r[d] = [Math.min(P[0][i], P[1][i]), Math.max(P[0][i], P[1][i])]; }); return r; }
    // À côté d'autres faces, le volume suit le dessin sans rien étirer. Un trait qui le déborde franchement l'agrandit ; un bord entier
    // qu'on rentre le réduit, sauf si une face d'en face va encore jusque-là. Les autres faces gardent leurs cotes (Nico, 01/01/2027).
    function agrandir(l, avant) {
      var W = copie(V), lim = limites(enPlateau(tousLus())), E1 = emprise(vue, l), E0 = null, j = avant ? JSON.parse(avant) : null, l0 = j && j[0][vue].length ? lire(aides.accrocher ? accrocher(j[0][vue]) : j[0][vue], !aides.droits, base(vue)) : null, o = { L: 0, H: 0, P: 0 }, change = false, mots = [];
      if (l0 && !l0.ouvert) E0 = emprise(vue, l0);
      axesVue(vue).forEach(function (d) {
        var T = V[d], marge = Math.max(30, 0.04 * T), de = E1[d][0], a = E1[d][1], autres = ORDRE.filter(function (k) { return k !== vue && axesVue(k).indexOf(d) >= 0 && lu(k); }), face = OPPOSE[vue] && lu(OPPOSE[vue]) ? emprise(OPPOSE[vue], lu(OPPOSE[vue]))[d] : null, hi = T, lo = 0;
        if (a > T + marge) hi = a; else if (!dites[d] && !zone(vue) && a < T - 4 && (E0 ? E0[d][1] > T - 15 : !autres.length) && !(face && face[1] > a + 15)) hi = a; else if (!dites[d] && !autres.length && a > T + 4) hi = a;
        if (de < -marge) lo = de; else if (!dites[d] && !zone(vue) && de > 4 && E0 && E0[d][0] < 15 && !(face && face[0] < de - 15)) lo = de;
        if (hi === T && !lo) return; var n = dix(borne(hi - lo, lim[d][0], lim[d][1])); if (n === T && !lo) return;
        W[d] = n; o[d] = lo; change = true; if (hi > T || lo < 0) delete dites[d]; if (Math.abs(n - T) >= 10) mots.push({ L: "la largeur", H: "la hauteur", P: "la profondeur" }[d] + " passe à " + A.cm(n));
      });
      if (!change) return;
      // À l'écran, le trait reste sous le doigt : c'est l'image qui se recale.
      var p0 = [l.cadre[0], l.cadre[3]], X = versEcran(p0), Y; etendre(W, vue, o); Y = versEcran(p0); cam.tx += X[0] - Y[0]; cam.ty += X[1] - Y[1];
      if (mots.length) { dit = mots.join(" et ") + " : les autres faces suivent ce bord, sans s'étirer."; dit = dit.charAt(0).toUpperCase() + dit.slice(1); }
    }
    // Change le volume : les autres vues s'étirent avec lui, sans se redresser ; celle qu'on dessine (sauf) ne bouge pas.
    function poserV(W, sauf) {
      toutes().forEach(function (k) { if (tous(k).length) carte(k); else cartes[k] = null; }); var av = V; V = W;
      toutes(av).forEach(function (k) {
        var c = cartes[k]; if (!c) return; var u = axesVue(k)[0], v = axesVue(k)[1], fv = k === sauf ? 1 : V[v] / av[v], fu = k === sauf ? 1 : V[u] / av[u], l = lu(k), a = OPPOSE[k] && lu(OPPOSE[k]);
        if (k !== sauf && (k === "droite" || k === "gauche") && l && a && Math.abs(a.ratio / l.ratio - 1) > 0.12) fu = fv;   // un côté moins profond que l'autre le reste
        if (Math.abs(fu / fv - 1) > 0.0005) [[tour, depart], [dedans, departD]].forEach(function (q) { if (!q[0][k]) return; var intact = JSON.stringify(q[0][k]) === q[1][k]; q[0][k] = q[0][k].map(function (t) { return t.map(function (p) { return [c.x + (p[0] - c.x) * fu / fv, p[1]]; }); }); if (intact) q[1][k] = JSON.stringify(q[0][k]); });
        var s = c.s * fv, dec = enMiroir(k) ? V[u] - av[u] * fu : 0; cartes[k] = { x: c.x - dec / s, y: c.y, s: s, vrai: c.vrai };
      });
      oublier();
    }
    // Change le volume sans étirer personne : chaque face garde sa place au millimètre, seul ce qui est posé sur un bord du volume suit ce
    // bord. o : de combien l'origine avance sur chaque axe (un dessin qui déborde à gauche ou vers l'avant la fait reculer).
    function etendre(W, sauf, o) {
      toutes().forEach(function (k) { if (tous(k).length) carte(k); else cartes[k] = null; }); var av = V, neuf = {}; V = W;
      function suivi(d, w) { var T = av[d], e = Math.max(12, 0.02 * T); return w <= e ? 0 : w >= T - e ? W[d] : borne(w - o[d], 0, W[d]); }
      toutes(av).forEach(function (k) {
        var c = cartes[k]; if (!c) return; var u = axesVue(k)[0], v = axesVue(k)[1], m = enMiroir(k), n = { x: m ? c.x - (W[u] - av[u] + o[u]) / c.s : c.x + o[u] / c.s, y: c.y - o[v] / c.s, s: c.s, vrai: c.vrai };
        if (k !== sauf) [tour, dedans].forEach(function (q) { if (q[k]) q[k] = q[k].map(function (t) {
          var C = coinsSur(t, k), dep = {}; C.forEach(function (i) {
            var a = (t[i][0] - c.x) * c.s, b = (c.y - t[i][1]) * c.s, a1 = m ? W[u] - suivi(u, av[u] - a) : suivi(u, a), b1 = suivi(v, b), q = [a1 / c.s + n.x - t[i][0], n.y - b1 / c.s - t[i][1]]; if (Math.hypot(q[0], q[1]) * c.s > 0.5) dep[i] = q;
          }); return Object.keys(dep).length ? tirer(t, C, dep) : t;
        }); });
        neuf[k] = n;
      });
      Object.keys(neuf).forEach(function (k) { cartes[k] = neuf[k]; });
      Object.keys(V.t || {}).forEach(function (k) { var d = k.charAt(0) === "N" ? "H" : "L", t = V.t[k]; t.a = suivi(d, t.a * av[d]) / W[d]; t.b = suivi(d, t.b * av[d]) / W[d]; }); oublier();
    }
    function coter(c, v, ferme) { var W = copie(V); W[c] = v; if (ferme) dites[c] = true; poserV(W); cam = vise(vue, tourne, angles()); }

    // Les coins d'un trait de la vue : là où on peut le tirer.
    function coinsSur(t, k) { var c = cadreDe(tousIci(k)); return coinsDe(t, 0.045 * Math.max(c[2] - c[0], c[3] - c[1])); }
    function coins(t) { return coinsSur(t, vue); }
    // ---------------------------------------------------------- l'aimant : où se pose vraiment le doigt
    function communs(k) {
      if (memo["c" + k]) return memo["c" + k]; var P = {}, Pa = parties(); (Pa ? Object.keys(Pa) : ORDRE).forEach(function (j) { var l = Pa ? dedans[j] : tous(j); if (j === k || !l.length) return; P[j] = []; l.forEach(function (t) { coinsSur(t, j).forEach(function (i) { P[j].push(enUV(j, t[i])); }); }); });
      return (memo["c" + k] = communsDe(V, k, P, plis).map(function (m) { return deUV(k, m); }));
    }
    // Les points d'ancrage de la face : ses bouts de traits, ses coins, ses croisements, et ceux que partagent les faces voisines.
    function accroches() {
      if (memo[vue]) return memo[vue]; var Pa = partie(vue), l = [], e = 5 / carte(vue).s, d = dims(vue), L = lu(vue), S = [];
      function mettre(p, sorte, autre) { if (!l.some(function (x) { return ecart(x.p, p) < e; })) l.push({ p: [p[0], p[1]], sorte: sorte, autre: autre }); }
      vues[vue].forEach(function (t) { coins(t).forEach(function (j) { mettre(t[j], "point"); }); }); (Pa ? cadres(vue) : calques(vue)[0].l.concat(etape === 2 ? propose(vue) : [])).forEach(function (t) { coins(t).forEach(function (j) { mettre(t[j], "point", true); }); }); S = morceaux(tousIci(vue));
      if (S.length < 60) S.forEach(function (a, i) { S.slice(i + 1).forEach(function (b) { var x = croise(a[0], a[1], b[0], b[1]); if (x && x[2] > 0 && x[2] < 1 && x[3] > 0 && x[3] < 1) mettre(x, "point"); }); });
      communs(vue).forEach(function (p) { mettre(p, "commun"); });
      if (!Pa && plis(vue)) reperes().pts.forEach(function (q) { var m = placeSur(V, vue, plis(vue), q.P); if (m) mettre(deUV(vue, m), "commun"); });   // là où un trait passe d'un plan à l'autre
      if (zone(vue)) fantome(vue).forEach(function (t) { mettre(deUV(vue, t[0]), "coin"); });   // les coins de la forme d'aujourd'hui
      if (!Pa && (tourne || !L || L.ouvert || aFinir(L))) [[0, 0], [d[0], 0], [d[0], d[1]], [0, d[1]]].forEach(function (m) { mettre(deUV(vue, m), "coin"); });
      return (memo[vue] = l);
    }
    function surGrille(k, c) { var C = carte(vue), p = pasGrille(), u0 = k ? 0 : departGrille(vue), m = k ? (C.y - c) * C.s : (c - C.x) * C.s; m = u0 + Math.round((m - u0) / p) * p; return k ? C.y - m / C.s : m / C.s + C.x; }
    // Un point déjà là, un trait, un alignement, puis la grille. Rend { p, sorte }.
    // q : { de (le départ d'un trait droit), sans (les points qu'on est en train de tirer), points (les points seulement), nus (sans les traits) }
    function viser(p, q) {
      q = q || {}; guides = []; var e = parPx(), r = p.slice(), fixe = [false, false], bon = null, m = 1e9, sans = (q.sans || []).concat(q.de ? [q.de] : []), aimante = aides.accrocher, grille = aimante && avecGrille() && aides.aimant;
      var l = aimante ? accroches().filter(function (a) { return !sans.some(function (z) { return ecart(z, a.p) < 2 * e; }); }) : [];
      l.forEach(function (a) { var d = ecart(a.p, p) / e; if (d < (a.sorte === "coin" ? 11 : 15) && d < m) { m = d; bon = a; } });
      if (bon) return { p: bon.p.slice(), sorte: bon.sorte };
      if (q.points || !aimante) return { p: r, sorte: null };
      function axe(k, c) {
        var d = 8 * e, v = null; l.forEach(function (a) { var x = Math.abs(a.p[k] - c); if (x < d) { d = x; v = a.p[k]; } });
        if (v != null) { guides.push({ v: k === 0, p: [v, v] }); return v; }
        if (grille) { var g = surGrille(k, c); if (Math.abs(g - c) <= 9 * e) return g; } return null;
      }
      // Presque horizontal ou presque vertical depuis son départ : il l'est.
      if (q.de) { var dx = Math.abs(p[0] - q.de[0]), dy = Math.abs(p[1] - q.de[1]), h = dx > dy ? 1 : 0, court = h ? dy : dx, long = h ? dx : dy; if (long > 12 * e && court < Math.max(10 * e, 0.05 * long)) { r[h] = q.de[h]; fixe[h] = true; guides.push({ v: h === 0, p: r }); } }
      if (!q.nus) {
        var s = null, z = null, L = lu(vue), d = dims(vue), S = tousIci(vue); m = 12 * e;
        if (!partie(vue) && (tourne || !L || L.ouvert || aFinir(L))) S = S.concat([[[0, 0], [d[0], 0], [d[0], d[1]], [0, d[1]], [0, 0]].map(function (x) { return deUV(vue, x); })]);   // les bords du volume attirent aussi
        S.forEach(function (t) { for (var j = 0; j + 1 < t.length; j++) { if (q.de && versSegment(q.de, t[j], t[j + 1]) < e && versSegment(milieu(q.de, r), t[j], t[j + 1]) < 6 * e) continue; var y = pres(r, t[j], t[j + 1]), x = Math.hypot(y[0] - r[0], y[1] - r[1]); if (x < m) { m = x; s = [t[j], t[j + 1]]; z = [y[0], y[1]]; } } });
        if (s) {
          var ax = fixe[1] ? [1, 0] : fixe[0] ? [0, 1] : null, c;
          if (!ax) {   // le long de ce trait, le point s'aligne encore sur les autres et sur la grille
            var k = Math.abs(s[1][1] - s[0][1]) > Math.abs(s[1][0] - s[0][0]) ? 1 : 0, v = axe(k, z[k]); if (v == null) return { p: z, sorte: "trait" };
            ax = k ? [1, 0] : [0, 1]; r = z.slice(); r[k] = v;
          }
          c = croise(r, [r[0] + ax[0], r[1] + ax[1]], s[0], s[1]); if (c && Math.hypot(c[0] - r[0], c[1] - r[1]) < 16 * e && versSegment([c[0], c[1]], s[0], s[1]) < 3 * e) return { p: [c[0], c[1]], sorte: "trait" };
        }
      }
      [0, 1].forEach(function (k) { if (fixe[k]) return; var v = axe(k, r[k]); if (v != null) r[k] = v; });
      return { p: r, sorte: guides.length ? "aligne" : null };
    }
    function enFaceVide() { return !pivote && etape === 1 && !tour[vue].length && !enCours && fantome(vue).length; }
    function net() { return tour[vue].filter(estNet)[0]; }
    // Pendant qu'on tire un point du contour, l'intérieur suit : les deux calques n'en font qu'un, puis se séparent quand le doigt se lève.
    function unir(g) { if (etape !== 1 || !dedans[vue] || !dedans[vue].length) return g; g.n = tour[vue].length; g.vueN = vue; tour[vue] = tour[vue].concat(dedans[vue]); dedans[vue] = []; return g; }
    function separerG(g) { if (!g || g.n == null) return; var k = g.vueN; dedans[k] = tour[k].slice(g.n); tour[k] = tour[k].slice(0, g.n); g.n = null; oublier(); }
    // À l'intérieur, un trait qu'on pousse garde ses bouts posés sur le contour, même en biais.
    function appuis() {
      var r = 6 * parPx(), d = dims(vue), S = morceauxDe(partie(vue) ? cadres(vue) : tour[vue].concat(propose(vue))); if (!S.length) S = morceauxDe([[[0, 0], [d[0], 0], [d[0], d[1]], [0, d[1]], [0, 0]].map(function (m) { return deUV(vue, m); })]);
      return { S: S, l: dedans[vue].map(function (t) { return t.length !== 2 ? null : t.map(function (p) { return S.some(function (s) { return versSegment(p, s[0], s[1]) < r; }); }); }) };
    }
    function tenir(g) {
      dedans[vue].forEach(function (t, i) {
        var a = g.app.l[i]; if (!a || JSON.stringify(t) === JSON.stringify(g.t0[i])) return;
        [0, 1].forEach(function (b) { if (!a[b] || g.x.t === i && g.x.p === b) return; var z = t[1 - b], l = ecart(z, t[b]), u = [(t[b][0] - z[0]) / (l || 1), (t[b][1] - z[1]) / (l || 1)], bon = null; g.app.S.forEach(function (s) { var k = croisement(z, u, s[0], s[1]); if (k != null && k > 0 && (bon == null || Math.abs(k - l) < Math.abs(bon - l))) bon = k; }); if (bon != null && Math.abs(bon - l) < 0.5 * l) t[b] = [z[0] + u[0] * bon, z[1] + u[1] * bon]; });
      });
    }
    function croisement(p, u, a, b) { var w = [b[0] - a[0], b[1] - a[1]], n = u[0] * w[1] - u[1] * w[0]; if (Math.abs(n) < 1e-9) return null; var t = ((a[0] - p[0]) * w[1] - (a[1] - p[1]) * w[0]) / n, s = ((a[0] - p[0]) * u[1] - (a[1] - p[1]) * u[0]) / n; return s > -0.02 && s < 1.02 ? t : null; }
    // Les étagères et séparations qui touchent le contour y restent accrochées quand il bouge, sans s'incliner.
    function attaches() {
      var c = net(), l = []; if (!c) return l;
      vues[vue].forEach(function (t, i) { if (t.length !== 2) return; [0, 1].forEach(function (b) { for (var j = 0; j + 1 < c.length; j++) { var r = pres(t[b], c[j], c[j + 1]); if (Math.hypot(r[0] - t[b][0], r[1] - t[b][1]) < 5 * parPx()) { l.push({ i: i, b: b, j: j, t: r[2] }); break; } } }); });
      return l;
    }
    function raccrocher(l) {
      var c = net(); if (!c) return;
      l.forEach(function (x) {
        var t = vues[vue][x.i], a = c[x.j], b = c[x.j + 1], p = t[x.b], o2 = t[1 - x.b], u = [p[0] - o2[0], p[1] - o2[1]], n = Math.hypot(u[0], u[1]) || 1; u = [u[0] / n, u[1] / n];
        var k = croisement(o2, u, a, b); t[x.b] = k != null && k > 0 ? [o2[0] + u[0] * k, o2[1] + u[1] * k] : [a[0] + (b[0] - a[0]) * x.t, a[1] + (b[1] - a[1]) * x.t];
      });
    }
    function toucher(p, trait) {   // le coin d'abord, puis le trait
      var m = 22 * parPx(), r = null; if (!trait) vues[vue].forEach(function (t, i) { coins(t).forEach(function (j) { var z = t[j]; if (estNet(t) && j === t.length - 1) return; var d = Math.hypot(z[0] - p[0], z[1] - p[1]); if (d < m) { m = d; r = { t: i, p: j }; } }); }); if (r) return r;
      m = 18 * parPx(); vues[vue].forEach(function (t, i) { for (var j = 0; j + 1 < t.length; j++) { var z = pres(p, t[j], t[j + 1]), d = Math.hypot(z[0] - p[0], z[1] - p[1]); if (d < m) { m = d; r = { t: i, e: j, f: j + 1 }; } } });
      if (r) { var c = coins(vues[vue][r.t]), q = 0; while (q + 2 < c.length && c[q + 1] <= r.e) q++; r.e = c[q]; r.f = c[q + 1]; }   // le côté entier, d'un coin à l'autre
      return r;
    }
    // Un point d'une face voisine, un coin du volume ou un croisement sous le doigt : on ne le tire pas, on en part.
    function ancreSous(p) { var m = 22 * parPx(), r = null; accroches().forEach(function (a) { var d = ecart(a.p, p); if (d < m) { m = d; r = a.p.slice(); } }); return r; }
    // Le point choisi, dans l'espace : il reste le même d'une face à l'autre.
    function pointChoisi() { var p = choisi ? choisi.p != null && vues[vue][choisi.t] ? vues[vue][choisi.t][choisi.p] : null : ancre, m = p && enUV(vue, p); return m ? mondeP(vue, m[0], m[1]) : null; }
    function relier() {
      var P = premier, Q = pointChoisi(); if (!P || !Q) return; var F = [vue].concat(tourne && !zone(vue) ? enVolume().filter(function (f) { return f.devant && f.k !== vue; }).map(function (f) { return f.k; }) : []), k = F.filter(function (j) { return placeSur(V, j, plis(j), P) && placeSur(V, j, plis(j), Q); })[0];
      if (!k) { dit = "Ces deux points ne sont pas sur la même face : relie-les en deux fois."; premier = null; tout(); return; }
      var a = placeSur(V, k, plis(k), P), b = placeSur(V, k, plis(k), Q), n1 = numero(P), n2 = numero(Q), tol = 12 * parPx() * carte(vue).s, S = morceauxDe(traitsDe(k)); tol = Math.min(tol, 20);
      if ([0.1, 0.3, 0.5, 0.7, 0.9].every(function (t) { var m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return S.some(function (x) { return versSegment(m, x[0], x[1]) < tol; }); })) { dit = "Ces deux points sont déjà reliés."; premier = null; tout(); return; }
      var av = photo(); vue = k; carte(k); vues[k] = vues[k].concat([[deUV(k, a), deUV(k, b)]]); laisser(); choisi = { t: vues[k].length - 1, p: 1 }; dit = ""; change(av);
      var nom = nomArete(vues[k].length - 1, 0); dit = (nom ? "Arête " + nom + " créée" : "C'est relié") + (n1 && n2 ? " entre les points " + n1 + " et " + n2 : "") + ". Touche un autre point pour continuer."; tout();
    }
    function nomArete(t, e) { return (reperes().cotes[vue + (etape === 2 ? ":d" : ":c") + t + ":" + e] || []).map(function (x) { return x.l; }).filter(function (x, i, l) { return l.indexOf(x) === i; }).join(", "); }
    // Tirer un coin ou un côté d'un dessin à la main : les traits qui le touchent suivent, et gardent leur tremblé.
    function tirerMain(g, p) {
      var T = g.t0, R = 16 * parPx(), t = T[g.x.t], C = T.map(coins), dep = T.map(function () { return {}; }), d, faits; vues[vue] = copie(T);
      if (g.x.p != null) { g.cible = viser([t[g.x.p][0] + p[0] - g.p0[0], t[g.x.p][1] + p[1] - g.p0[1]], { sans: [t[g.x.p]], nus: true }); var P = g.cible.p; dep[g.x.t][g.x.p] = [P[0] - t[g.x.p][0], P[1] - t[g.x.p][1]]; }
      else { var a = t[g.x.e], b = t[g.x.f], w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / w, (b[0] - a[0]) / w]; d = (p[0] - g.p0[0]) * n[0] + (p[1] - g.p0[1]) * n[1];
        if (t.length === 2) d = calerCote(a, b, n, d); else guides = []; dep[g.x.t][g.x.e] = dep[g.x.t][g.x.f] = [n[0] * d, n[1] * d]; }
      faits = [g.x.t];
      for (var tour = 0; tour < 2; tour++) T.forEach(function (s, i) {
        [0, s.length - 1].forEach(function (z) {
          if (dep[i][z]) return; var q = s[z], bon = null, m = R;
          faits.forEach(function (j) { Object.keys(dep[j]).forEach(function (r) { r = +r; if (i === j && r === z) return; var e = Math.hypot(T[j][r][0] - q[0], T[j][r][1] - q[1]); if (e < m) { m = e; bon = dep[j][r]; } }); });
          if (!bon) faits.forEach(function (j) {   // au milieu d'un côté qui bouge : le bout glisse dans sa propre direction
            if (i === j) return; var N = tirer(T[j], C[j], dep[j]); for (var r = 0; r + 1 < T[j].length; r++) { var x = pres(q, T[j][r], T[j][r + 1]), e = Math.hypot(x[0] - q[0], x[1] - q[1]); if (e < m) { var w0 = 1 - x[2]; m = e; bon = [0, 1].map(function (c) { return (N[r][c] - T[j][r][c]) * w0 + (N[r + 1][c] - T[j][r + 1][c]) * x[2]; }); } }
            if (bon) { var o2 = s[z ? 0 : s.length - 1], l = Math.hypot(q[0] - o2[0], q[1] - o2[1]) || 1, u = [(q[0] - o2[0]) / l, (q[1] - o2[1]) / l], k = bon[0] * u[0] + bon[1] * u[1]; bon = [u[0] * k, u[1] * k]; }
          });
          if (bon) { dep[i][z] = bon; if (faits.indexOf(i) < 0) faits.push(i); }
        });
      });
      vues[vue] = T.map(function (s, i) { return tirer(s, C[i], dep[i]); });
    }
    // Un côté droit que l'on pousse se cale sur les autres points et sur la grille. n : sa normale ; d : de combien il bouge.
    function calerCote(a, b, n, d) {
      var w = ecart(a, b) || 1, h = Math.abs(b[0] - a[0]) > 0.999 * w ? 1 : Math.abs(b[1] - a[1]) > 0.999 * w ? 0 : -1; guides = []; if (h < 0) return d;
      var c = viser([a[0] + n[0] * d, a[1] + n[1] * d], { sans: [a, b], nus: true }).p; guides = guides.filter(function (x) { return x.v === (h === 0); }); return (c[h] - a[h]) * n[h];
    }
    function deplacer(g, p) {
      if (etape === 2) { tirerMain(g, p); tenir(g); return; } if (g.t0.some(aMain) || !g.t0.some(estNet)) { tirerMain(g, p); return; }
      var t = vues[vue][g.x.t], T0 = g.t0[g.x.t], c = estNet(T0), n = T0.length - 1; vues[vue] = copie(g.t0); t = vues[vue][g.x.t];
      if (g.x.p != null) {
        g.cible = viser([T0[g.x.p][0] + p[0] - g.p0[0], T0[g.x.p][1] + p[1] - g.p0[1]], { sans: [T0[g.x.p]], nus: true }); var P = g.cible.p; t[g.x.p] = P; if (c && g.x.p === 0) t[n] = P.slice();
        // Un point posé sur un autre trait s'y accroche.
        if (!c && aides.accrocher) { var m = 12 * parPx(), bon = null; vues[vue].forEach(function (z, i) { if (i === g.x.t) return; for (var j = 0; j + 1 < z.length; j++) { var r = pres(t[g.x.p], z[j], z[j + 1]), d = Math.hypot(r[0] - t[g.x.p][0], r[1] - t[g.x.p][1]); if (d < m) { m = d; bon = [r[0], r[1]]; } } }); if (bon) t[g.x.p] = bon; }
      } else {
        // Un trait se déplace parallèlement à lui-même ; ses voisins s'allongent ou raccourcissent.
        var e = g.x.e, a = T0[e], b = T0[e + 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nn = [-(b[1] - a[1]) / w, (b[0] - a[0]) / w], d0 = (p[0] - g.p0[0]) * nn[0] + (p[1] - g.p0[1]) * nn[1], u = [(b[0] - a[0]) / w, (b[1] - a[1]) / w];
        d0 = calerCote(a, b, nn, d0);
        var a1 = [a[0] + nn[0] * d0, a[1] + nn[1] * d0], b1 = [b[0] + nn[0] * d0, b[1] + nn[1] * d0];
        function glisse(pt, av) { if (!av) return pt; var v = [av[1][0] - av[0][0], av[1][1] - av[0][1]], k = (function () { var de = v[0] * u[1] - v[1] * u[0]; return Math.abs(de) < 1e-9 ? null : ((pt[0] - av[0][0]) * u[1] - (pt[1] - av[0][1]) * u[0]) / de; })(); return k == null ? pt : [av[0][0] + v[0] * k, av[0][1] + v[1] * k]; }
        var A1 = glisse(a1, e > 0 ? [T0[e - 1], a] : c ? [T0[n - 1], a] : null), B1 = glisse(b1, e + 2 <= n ? [T0[e + 2], b] : c ? [T0[1], b] : null);
        t[e] = A1; t[e + 1] = B1; if (c) { if (e === 0) t[n] = A1.slice(); if (e + 1 === n) t[0] = B1.slice(); }
      }
      raccrocher(g.att.filter(function (x) { return x.i !== g.x.t || g.x.e != null; }));
    }
    function supprimer() {
      if (!choisi) return; var av = photo(), t = vues[vue][choisi.t];
      if (choisi.p != null && estNet(t) && t.length <= 4) { dit = "Un contour garde au moins trois coins."; tout(); return; }
      if (choisi.p != null && t.length === 2) {   // un coin entre deux traits droits : ils n'en font plus qu'un ; à plusieurs, il faut dire lequel part
        var P = t[choisi.p], l = []; vues[vue].forEach(function (s, i) { if (i !== choisi.t && s.length === 2) [0, 1].forEach(function (b) { if (ecart(s[b], P) < 3 * parPx()) l.push({ i: i, b: b }); }); });
        if (l.length > 1) { dit = "Ce point relie " + (l.length + 1) + " traits : touche plutôt celui que tu veux supprimer."; laisser(); tout(); return; }
        if (l.length) { t[choisi.p] = vues[vue][l[0].i][1 - l[0].b].slice(); vues[vue].splice(l[0].i, 1); laisser(); dit = ""; change(av); return; }
      }
      retirer(); laisser(); dit = ""; change(av);
    }
    function retirer() {
      var t = vues[vue][choisi.t], c = estNet(t);
      if (choisi.p != null) { if (c) { var l = t.slice(0, -1); l.splice(choisi.p, 1); l.push(l[0].slice()); vues[vue][choisi.t] = l; } else if (t.length <= 2) vues[vue].splice(choisi.t, 1); else t.splice(choisi.p, 1); }
      else if (coins(t).length === 2) vues[vue].splice(choisi.t, 1);
      else if (c) { var m = t.slice(0, -1); vues[vue].splice.apply(vues[vue], [choisi.t, 1].concat(enSuite(m.slice(choisi.e + 1)), enSuite(m.slice(0, choisi.e + 1)), choisi.e + 1 < m.length ? [[m[m.length - 1].slice(), m[0].slice()]] : [])); }   // le contour s'ouvre à cet endroit
      else { var g1 = t.slice(0, choisi.e + 1), g2 = t.slice(choisi.f), k = [vue, choisi.t]; vues[k[0]].splice.apply(vues[k[0]], [k[1], 1].concat([g1, g2].filter(function (z) { return z.length > 1; }))); }
    }
    function ajouterPoint() { var av = photo(), t = vues[vue][choisi.t], e = choisi.e, m = milieu(t[e], t[e + 1]); if (t.length === 2) { vues[vue].splice(choisi.t, 1, [t[0], m], [m.slice(), t[1]]); choisi = { t: choisi.t, p: 1 }; } else { t.splice(e + 1, 0, m); choisi = { t: choisi.t, p: e + 1 }; } dit = "Tire ce nouveau point où tu veux."; change(av); }
    function prolonger() {
      var av = photo(), t = vues[vue][choisi.t], n = t.length - 1, dep = {}, fait = false;
      [[0, n], [n, 0]].forEach(function (b) {
        var p = t[b[0]], z = t[b[1]], u = [p[0] - z[0], p[1] - z[1]], w = Math.hypot(u[0], u[1]) || 1, bon = null; u = [u[0] / w, u[1] / w];
        tousIci(vue).forEach(function (s) { if (s === t) return; for (var j = 0; j + 1 < s.length; j++) { var k = croisement(p, u, s[j], s[j + 1]); if (k != null && k > 3 * parPx() && (bon == null || k < bon)) bon = k; if (k != null && Math.abs(k) <= 3 * parPx()) bon = -1; } });
        if (bon > 0) { dep[b[0]] = [u[0] * bon, u[1] * bon]; fait = true; }
      });
      if (fait) { vues[vue][choisi.t] = tirer(t, [0, n], dep); change(av); } else { dit = "Ce trait touche déjà ses deux voisins."; tout(); }
    }
    // La face affichée, recopiée en miroir sur celle d'en face. Entre l'avant et l'arrière, seul le contour passe : une étagère couperait le
    // fond en deux, et un raccord de fond n'est pas une étagère ; les traits intérieurs déjà là-bas restent.
    var VERS_LA = { face: "à l'arrière", arriere: "sur la face avant", droite: "à gauche", gauche: "à droite", dessus: "dessous", dessous: "dessus" };
    function projeterEnFace() {
      var k = vue, j = OPPOSE[k]; if (zone(k) || !j || etape === 2 || !tour[k].length) return; var av = photo(), d = dims(k), l = luPlein(k), dos = k === "face" || k === "arriere", T = vues[k].concat(propose(k)), garde = [], n = vues[j].length, perdu = 0;
      if (dos && l && !l.ouvert) { var T2 = T.filter(function (t) { return surContour(t, l); }); perdu = T.length - T2.length; if (T2.length) T = T2; var L2 = n ? lu(j) : null; if (L2 && !L2.ouvert) garde = vues[j].filter(function (t) { return !surContour(t, L2); }).map(function (t) { return t.map(function (p) { return enUV(j, p); }); }); }
      var M = T.map(function (t) { return t.map(function (p) { var m = enUV(k, p); return [d[0] - m[0], m[1]]; }); }).concat(garde), remettre = decoller(j); cartes[j] = null; vues[j] = []; oublier(); var c = carte(j); remettre();
      vues[j] = M.map(function (t) { return t.map(function (m) { return deUV(j, m); }); }); c.vrai = true; laisser(); retenir(av); garder();
      dit = "C'est projeté " + VERS_LA[k] + (n ? ". «\u00a0Annuler\u00a0» rend l'ancien dessin." : perdu ? " : le contour seulement, sans les étagères." : "."); tout();
    }
    // Une vue qui change de place dans la feuille : ce qui est dessiné dedans la suit. Rend de quoi l'y remettre.
    function decoller(k) { var D = dedans[k] && dedans[k].length ? enMM(k, dedans[k]) : null; return function () { if (D) { oublier(); dedans[k] = D.map(function (t) { return t.map(function (m) { return deUV(k, m); }); }); } }; }
    // Toucher un trait avec la gomme l'enlève en entier ; dans un contour, c'est le côté touché qui part.
    function enlever(p) {
      var m = 20 * parPx(), n = -1; vues[vue].forEach(function (t, i) { for (var j = 0; j + 1 < t.length; j++) { var z = pres(p, t[j], t[j + 1]), d = Math.hypot(z[0] - p[0], z[1] - p[1]); if (d < m) { m = d; n = i; } } });
      if (n < 0) return false; var t = vues[vue][n], a = t[0], b = t[t.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (t.length === 2 || t.every(function (q) { var z = pres(q, a, b); return Math.hypot(z[0] - q[0], z[1] - q[1]) < l * 0.12; })) { vues[vue].splice(n, 1); return true; }
      choisi = toucher(p, true); if (choisi) { retirer(); laisser(); } return true;
    }
    function enSuite(t) { return t.slice(1).map(function (p, i) { return [t[i], p]; }); }
    function gommer(p) {
      var r = 14 * parPx(), l = [];
      vues[vue].forEach(function (t) {
        var touche = false; for (var j = 0; j + 1 < t.length; j++) { var z = pres(p, t[j], t[j + 1]); if (Math.hypot(z[0] - p[0], z[1] - p[1]) < r) { touche = true; break; } }
        if (!touche) { l.push(t); return; }
        var d = dense(t, r / 3), bouts = [[]]; d.forEach(function (z) { if (Math.hypot(z[0] - p[0], z[1] - p[1]) < r) { if (bouts[bouts.length - 1].length) bouts.push([]); } else bouts[bouts.length - 1].push(z); });
        if (estNet(t) && bouts.length > 1 && bouts[0].length && bouts[bouts.length - 1].length) { var f = bouts.pop(); bouts[0] = f.slice(0, -1).concat(bouts[0]); }
        bouts.forEach(function (b) { if (b.length > 1 && cadreDe([b])[2] - cadreDe([b])[0] + cadreDe([b])[3] - cadreDe([b])[1] > r * 0.6) { if (estTrace(t)) l.push.apply(l, enSuite(A.simplifier(b, r * 0.02))); else l.push(b); } });
      });
      if (l.length !== vues[vue].length || JSON.stringify(l) !== JSON.stringify(vues[vue])) { vues[vue] = l; return true; } return false;
    }
    // En 3D, le doigt travaille sur la face qu'il touche. Rend false, avec l'explication, si l'on ne peut pas.
    function choisirFace(p) {
      if (zone(vue)) { var z0 = enVolume().filter(function (x) { return x.k === vue; })[0]; if (z0.devant && z0.franche >= 0.17) return true; dit = "Tu vois cette zone trop de biais : tourne un peu l'image avant d'y dessiner."; tout(); return false; }
      var F = enVolume(), f = null, m = 22, garde = vue, ici0 = null;
      if (!trace0()) F.forEach(function (x) { if (!x.devant) return; vue = x.k; vues[x.k].forEach(function (t) { var P = t.map(versEcran); for (var j = 0; j + 1 < P.length; j++) { var z = pres(p, P[j], P[j + 1]), d = Math.hypot(z[0] - p[0], z[1] - p[1]); if (x.k === garde && d < 22) ici0 = ici0 == null ? d : Math.min(d, ici0); if (d < m) { m = d; f = x; } } }); });
      vue = garde; if (ici0 != null && ici0 < m + 6) f = F.filter(function (x) { return x.k === garde; })[0];   // un coin que deux faces partagent : on reste sur la sienne
      var ici = F.filter(function (x) { return x.k === vue && x.devant && x.franche >= 0.17; })[0];
      if (trace0() && ici && duBord(p, ici) < 22) return true;   // tout près de la face en cours : elle d'abord, le trait dira la suite
      f = f || faceSous(p) || F.filter(function (x) { return x.k === vue && x.devant; })[0];
      if (!f) { dit = "Commence ton trait sur une face du volume."; tout(); return false; }
      if (f.franche < 0.17) { dit = "Tu vois " + nomDe(f.k) + " trop de biais : tourne un peu l'image avant d'y dessiner."; tout(); return false; }
      if (f.k !== vue) { vue = f.k; laisser(); dit = ""; tout(); } return true;
    }
    function duBord(p, f) { var B = axesDe(cam); return Math.min.apply(null, bordsDe(f.k).map(function (b) { var z = [b.a, b.b].map(function (m) { return projeter(B, mondeP(f.k, m[0], m[1], b.pan)); }), x = pres(p, z[0], z[1]); return Math.hypot(x[0] - p[0], x[1] - p[1]); })); }
    // Un trait commencé sur une arête va sur la face qu'il parcourt le plus. Celui qui suit l'arête même reste à la face jaune.
    function faceDuTrait(ecran, de) {
      if (zone(de)) return de;
      var F = enVolume().filter(function (f) { return f.devant && f.franche >= 0.17; }), n = {}; if (!F.some(function (f) { return duBord(ecran[0], f) < 22; })) return de;
      var ici = F.filter(function (f) { return f.k === de; })[0]; if (ici && ecran.every(function (p) { return dansFace(p, ici) || duBord(p, ici) < 22; })) return de;   // il longe la face jaune : il est à elle
      ecran.forEach(function (p) { F.forEach(function (f) { if (dansFace(p, f)) n[f.k] = (n[f.k] || 0) + 1; }); });
      var k = Object.keys(n).sort(function (a, b) { return n[b] - n[a]; })[0]; return !k || k === de || n[k] < 1.5 * (n[de] || 0) + 4 ? de : k;
    }
    function passer(k) { vue = k; laisser(); dit = ""; tout(); }
    function longueur(t) { var l = 0; for (var i = 1; i < t.length; i++) l += ecart(t[i - 1], t[i]); return l; }
    // Le trait libre : ce que le doigt a tracé, sans rien changer ; s'il part d'un point d'ancrage ou y arrive, il s'y attache.
    function libre(ecran, fini) {
      var suite = {}, l = ecran.map(function (p) { return deEcran(p[0], p[1], suite); }).filter(Boolean); if (!l.length) return l;
      var a = viser(l[0], { points: true }), z = viser(l[l.length - 1], { points: true }), e = parPx(), loin = l.some(function (p) { return ecart(p, l[0]) > 30 * e; }); geste.cible = loin ? z : a;
      if (a.sorte) l.unshift(a.p); if (z.sorte && loin) l.push(z.p); return l;
    }
    // Le trait droit : de son départ jusqu'au doigt, chaque bout posé par l'aimant.
    function droit(g, p) {
      if (!g.reste) { var l = []; for (var i = 0; i <= 24; i++) l.push([g.e0[0] + (p[0] - g.e0[0]) * i / 24, g.e0[1] + (p[1] - g.e0[1]) * i / 24]); var k = faceDuTrait(l, g.vue0); if (k !== vue) { passer(k); g.de = null; } }
      if (!g.de) { var d = deEcran(g.e0[0], g.e0[1]); if (!d) return; g.de = viser(d).p; }
      var z = deEcran(p[0], p[1]); if (!z) return; var c = viser(z, { de: g.de }), av = g.cible; g.cible = c; enCours = [g.de, c.p];
      if (g.loupe && navigator.vibrate && /point|commun/.test(c.sorte || "") && !(av && av.sorte && ecart(av.p, c.p) < 1e-6)) try { navigator.vibrate(8); } catch (x) { }
    }

    // ---------------------------------------------------------- les gestes
    var doigts = {}, geste = null;
    function pos(ev) { var r = toile.getBoundingClientRect(); return [(ev.clientX - r.left) * LG / r.width, (ev.clientY - r.top) * HT / r.height]; }
    function deux() { var l = Object.keys(doigts).map(function (i) { return doigts[i]; }); return { c: milieu(l[0], l[1]), d: Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) }; }
    function zoomer(c0, c1, f) { zoome = true;
      var b = vise(vue, tourne), e = borne(cam.ech * f, b.ech * 0.4, b.ech * 10); f = e / cam.ech; cam.ech = e;
      cam.tx = c1[0] - LG / 2 - (c0[0] - LG / 2 - cam.tx) * f; cam.ty = c1[1] - HT / 2 - (c0[1] - HT / 2 - cam.ty) * f;
    }
    toile.addEventListener("pointerdown", function (ev) {
      if (ev.button > 0) return; if (vol) vol.bout();   // un doigt posé pendant le mouvement : on y est tout de suite
      ev.preventDefault(); try { toile.setPointerCapture(ev.pointerId); } catch (e) { }
      if (window.Pave && window.Pave.ouvert()) { window.Pave.fermer(); return; }   // toucher la feuille referme le panneau
      var p = pos(ev); doigts[ev.pointerId] = p; var n = Object.keys(doigts).length, tactile = ev.pointerType === "touch";
      if (n === 2) { if (geste && geste.t0) { vues[vue] = geste.t0; separerG(geste); } enCours = null; gomme = null; guides = []; geste = { sorte: "deux", av: deux() }; peindre(); return; }
      if (n > 2) return; geste = null;
      if (pivote) { geste = { sorte: "tourner", p0: p, p: p, t: Date.now(), bouge: 0 }; return; }
      var avantP = outil === "points" ? pointChoisi() : null; if (tourne && !choisirFace(p)) return;
      var f = deEcran(p[0], p[1]), av = photo(); if (!f) return; q(".indice").textContent = "";   // rien ne cache le trait en cours
      if (trace0()) {
        var reste = !tourne || !vues[vue].length && dansFace(p, enVolume().filter(function (x) { return x.k === vue; })[0]);
        if (outil === "droit") { geste = { sorte: "droit", avant: av, e0: p, vue0: vue, reste: reste, loupe: tactile }; droit(geste, p); }
        else { geste = { sorte: "trait", avant: av, ecran: [p], reste: reste, loupe: tactile }; enCours = libre(geste.ecran); }
      }
      else if (outil === "gomme") { geste = { sorte: "gomme", avant: av, t0: copie(vues[vue]), p0: f, e0: p, frotte: false, fait: false, loupe: tactile }; gomme = p; }
      else {
        var x = toucher(f), an = x && x.p != null ? null : ancreSous(f); laisser(); if (an) { ancre = an; x = null; } else choisi = x; dit = "";
        // Un deuxième point touché s'ajoute au premier : on peut les relier. Retoucher l'un des deux ne garde que lui.
        if (!x && !an) dit = autreCalque(f);
        var ici = pointChoisi(), uni = unir({}); geste = { sorte: "point", n: uni.n, vueN: uni.vueN, app: etape === 2 && x ? appuis() : null, x: x, p0: f, e0: p, avant: av, t0: copie(vues[vue]), att: attaches(), fait: false, loupe: tactile, duo: ici && avantP && loin3(ici, avantP) > reperes().tol ? avantP : null }; tout();
      }
      peindre();
    });
    toile.addEventListener("pointermove", function (ev) {
      if (!doigts[ev.pointerId]) return; var p = pos(ev), av = doigts[ev.pointerId]; doigts[ev.pointerId] = p; if (!geste) return;
      if (geste.sorte === "deux") { if (Object.keys(doigts).length < 2) return; var d = deux(); zoomer(geste.av.c, d.c, d.d / (geste.av.d || 1)); geste.av = d; }
      else if (geste.sorte === "tourner") { geste.bouge += Math.hypot(p[0] - av[0], p[1] - av[1]); if (geste.bouge < 7) return; cam.a -= (p[0] - av[0]) * 0.55; cam.e = borne(cam.e + (p[1] - av[1]) * 0.45, -85, 85); var k = enFace(); if (k !== vue) { vue = k; tout(); } }
      else if (geste.sorte === "trait") { (ev.getCoalescedEvents && ev.getCoalescedEvents().length ? ev.getCoalescedEvents() : [ev]).forEach(function (e) { var z = pos(e); geste.ecran.push(z); }); if (!geste.reste) { var kf = faceDuTrait(geste.ecran, vue); if (kf !== vue) passer(kf); } enCours = libre(geste.ecran); }
      else if (geste.sorte === "droit") droit(geste, p);
      else if (geste.sorte === "gomme") { gomme = p; if (!geste.frotte) { if (Math.hypot(p[0] - geste.e0[0], p[1] - geste.e0[1]) < 7) return; geste.frotte = true; av = geste.e0; geste.fait = gommer(geste.p0); } var n = Math.ceil(Math.hypot(p[0] - av[0], p[1] - av[1]) / 9) || 1; for (var i = 1; i <= n; i++) { var z = deEcran(av[0] + (p[0] - av[0]) * i / n, av[1] + (p[1] - av[1]) * i / n); if (z && gommer(z)) geste.fait = true; } }
      else if (geste.sorte === "point" && geste.x) { if (!geste.fait && Math.hypot(p[0] - geste.e0[0], p[1] - geste.e0[1]) < 5) return; var q2 = deEcran(p[0], p[1]); if (!q2) return; geste.fait = true; deplacer(geste, q2); if (choisi && choisi.p != null && mesurable()) { var mp = placeDuPoint(); el.querySelectorAll("[data-place]").forEach(function (b) { b.lastChild.textContent = A.cm(Math.round(mp[+b.dataset.place])); }); } }
      peindre();
    });
    function lacher(ev, annule) {
      if (!doigts[ev.pointerId]) return; var p = doigts[ev.pointerId]; delete doigts[ev.pointerId]; var g = geste; if (!g) return;
      if (g.sorte === "deux") { if (!Object.keys(doigts).length) { geste = null; peindre(); } return; }
      geste = null; gomme = null; guides = [];
      if (annule) { if (g.t0) vues[vue] = g.t0; separerG(g); enCours = null; peindre(); return; } separerG(g);
      if (g.sorte === "tourner") { peindre(); return; }
      if (g.sorte === "trait") { var t = enCours || []; enCours = null; if (t.length > 1 && (function (c) { return Math.max(c[2] - c[0], c[3] - c[1]) > 8 * parPx(); })(cadreDe([t]))) { dit = ""; vues[vue].push(t.length < 6 ? dense(t, longueur(t) / 8) : t); change(g.avant); } else tout(); return; }
      if (g.sorte === "droit") {
        var s = enCours; enCours = null; if (!s || ecart(s[0], s[1]) < 8 * parPx()) { dit = "Garde le doigt posé et glisse jusqu'à l'autre bout du trait."; tout(); return; }
        dit = ""; vues[vue].push([s[0].slice(), s[1].slice()]); change(g.avant); return;
      }
      if (g.sorte === "gomme" && !g.frotte) { g.fait = enlever(g.p0); if (!g.fait) dit = autreCalque(g.p0); }
      if (g.fait) { dit = ""; if (g.sorte === "gomme") laisser(); change(g.avant); } else { if (g.sorte === "point") premier = g.duo; tout(); }
    }
    toile.addEventListener("pointerup", function (ev) { lacher(ev); });
    toile.addEventListener("pointercancel", function (ev) { lacher(ev, true); });
    toile.addEventListener("wheel", function (ev) { ev.preventDefault(); var p = pos(ev); zoomer(p, p, Math.exp(-ev.deltaY * 0.0014)); peindre(); }, { passive: false });
    toile.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });
    document.addEventListener("keydown", function (ev) { if (!toile.offsetParent || !(ev.ctrlKey || ev.metaKey) || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || "")) return; var k = ev.key.toLowerCase(); if (k === "z" && !ev.shiftKey) { ev.preventDefault(); voyager(defait, refait); } else if (k === "y" || k === "z") { ev.preventDefault(); voyager(refait, defait); } });

    // ---------------------------------------------------------- le contour, puis l'intérieur
    // Ce que le doigt touche sur l'autre calque ne bouge pas : on dit où aller pour le changer.
    function autreCalque(p) {
      var m = 14 * parPx(); if (zone(vue) || !morceauxDe(partie(vue) ? cadres(vue) : calques(vue)[0].l).some(function (s) { return versSegment(p, s[0], s[1]) < m; })) return "";
      return etape === 2 ? "Le contour ne bouge plus ici. Pour le changer, touche «\u00a0Contour\u00a0» en haut." : "C'est une étagère ou une séparation : touche «\u00a0Intérieur\u00a0» en haut pour la changer.";
    }
    // Le contour d'une vue est-il fait ? "" s'il l'est, sinon ce qui manque.
    function manque(k) { var l = lu(k); return !contour(k).length ? "" : !l || l.ouvert ? "Le contour n'est pas encore fermé sur " + LA[k] + " : complète-le, puis passe à l'intérieur." : ""; }
    // Les côtés qu'on n'a pas encore tracés d'un contour qui se lit déjà (deux côtés en équerre donnent un rectangle) : les bouts qui manquent.
    function trous(k) {
      var c = "t" + k; if (c in memo) return memo[c]; var l = lu(k), r = []; if (!l || l.ouvert || zone(k)) return (memo[c] = r);
      var C = l.contour.map(function (p) { return [l.cadre[0] + p[0] * (l.cadre[2] - l.cadre[0]), l.cadre[3] - p[1] * (l.cadre[3] - l.cadre[1])]; }), T = Math.max(l.cadre[2] - l.cadre[0], l.cadre[3] - l.cadre[1]), S = morceauxDe(contour(k).concat(propose(k))), n = 24;
      C.forEach(function (a, i) {
        var b = C[(i + 1) % C.length], nus = []; for (var j = 0; j <= n; j++) { var p = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]; if (!S.some(function (s) { return versSegment(p, s[0], s[1]) < 0.045 * T; })) nus.push(j); }
        if (!nus.length) return; var j0 = nus[0], j1 = nus[nus.length - 1]; if ((j1 - j0) / n * ecart(a, b) < 0.06 * T) return; if (j0 < 4) j0 = 0; if (j1 > n - 4) j1 = n;
        r.push([j0, j1].map(function (j) { return [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]; }));
      });
      return (memo[c] = r);
    }
    function fermer(k) { var l = trous(k); if (!l.length) return false; tour[k] = tour[k].concat(l); oublier(); return true; }
    function pret() { return !enPlateau(tousLus()) && ORDRE.some(function (k) { return lu(k); }) && !ORDRE.some(function (k) { return manque(k) || trous(k).length; }); }
    function versEtape(n) {
      if (pivote) pivoter(); if (n === etape) return; laisser(); dit = ""; if (n === 1) { var Pn = !!parties(); couche(1); oublier(); if (!vues[vue].length && !trace0()) outil = aides.trait; if (Pn) aller(vise(vue, tourne)); garder(); tout(); return; }
      var av = photo(), k, r; if (zone(vue)) vue = "face"; if (!ORDRE.some(function (j) { return tour[j].length; })) { dit = "Dessine d'abord le contour du meuble."; tout(); return; }
      conclure(); var clos = ORDRE.filter(fermer).length; k = ORDRE.filter(manque)[0]; r = k ? { vue: k, erreur: manque(k) } : enPlateau(tousLus()) ? { vue: "face", erreur: "Vu de dessus seulement, c'est un plan de travail : il n'a pas d'intérieur. Dessine aussi la face pour en faire un meuble." } : essai(true);
      if (r.erreur) { if (r.vue && r.vue !== vue) activer(r.vue, tourne); dit = r.erreur; tout(); return; }
      // Ce qui est déjà tracé à l'intérieur du contour change de calque ; le contour, lui, ne bouge plus.
      ORDRE.forEach(function (j) { if (!tour[j].length) return; var s = seul(j) ? { tour: [], dedans: tour[j] } : separer(tour[j], !aides.droits, j); if (!s.dedans.length) return; carte(j); tour[j] = s.tour; dedans[j] = s.dedans.concat(dedans[j]); if (!s.tour.length) cartes[j].vrai = true; });
      couche(2); oublier(); ranger(); if (parties()) { if (!partie(vue)) vue = "face"; aller(vise(vue, tourne)); } outil = aides.trait; if (defait[defait.length - 1] !== av) retenir(av); if (clos) dit = "Aplomb a fermé le contour. Trace maintenant les étagères et les séparations."; garder(); tout();
    }
    // Un meuble en L, vu de dessus : ses côtés ont une aile à partager.
    // Vue de côté, l'endroit où l'aile commence, compté depuis l'avant : sans lui, on ne sait pas où la partager.
    function debutAile() { var C = contoursM(), P = C.dessus || C.dessous, r = []; if (P) P.forEach(function (p) { if (p[1] > 0.02 * V.P && p[1] < 0.98 * V.P && !r.some(function (y) { return Math.abs(y - p[1]) < 0.02 * V.P; })) r.push(p[1]); }); return r; }
    function enAile() { var C = contoursM(), P = C.dessus || C.dessous; if (!P || P.length !== 6) return false; function large(y0, y1) { var l = P.filter(function (p) { return p[1] >= y0 * V.P && p[1] <= y1 * V.P; }).map(function (p) { return p[0]; }); return l.length ? (Math.max.apply(null, l) - Math.min.apply(null, l)) / V.L : 0; } return large(-0.1, 0.03) < 0.95 && large(0.97, 1.1) > 0.95; }
    var DEDANS = {
      face: "Trace les étagères et les séparations. Le contour, en gris, ne bouge plus.", arriere: "Un trait coupe le fond en deux morceaux. Le reste se dessine de face.", dessus: "Les étagères et les séparations se dessinent de face.", dessous: "Les étagères et les séparations se dessinent de face.", droite: "Ici, rien à partager : dessine les étagères et les séparations de face.",
      aile: "Un trait debout dans l'aile du L la partage ; un trait couché y pose une étagère.", aileDessus: "Un trait en travers de l'aile du L la partage. Les étagères se dessinent de face."
    };
    function phraseDedans() {
      var Pa = partie(vue); if (Pa && !dedans[vue].length) return Pa.dos ? DEDANS.arriere : vue === "face" ? "Trace les étagères et les séparations du fond. Au coin, une étagère continue derrière l'aile." : "L'aile " + (vue === "droite" ? "gauche" : "droite") + ", vue de l'intérieur : trace ses étagères et ses séparations.";
      var cote = vue === "droite" || vue === "gauche", plan = vue === "dessus" || vue === "dessous"; if (!dedans[vue].length) return enAile() ? cote ? DEDANS.aile : plan ? DEDANS.aileDessus : DEDANS[vue] : cote ? DEDANS.droite : DEDANS[vue];
      var h = 0, v = 0, b = 0, d = dims(vue); rayons(dedans[vue], Math.max(d[0], d[1]) / carte(vue).s, !aides.droits, vue).forEach(function (s) { var x = Math.abs(s[0][0] - s[1][0]), y = Math.abs(s[0][1] - s[1][1]), l = Math.hypot(x, y); if (y < 0.08 * l) h++; else if (x < 0.08 * l) v++; else b++; });
      if (plan) { v += h; h = 0; } var m = []; if (h) m.push(A.pluriel(h, "étagère")); if (v) m.push(A.pluriel(v, "séparation")); if (b) m.push(b > 1 ? b + " panneaux en biais" : "1 panneau en biais"); return '<i class="pic-coche"></i> ' + m.join(", ") + (Pa ? Pa.dos ? " sur l'arrière" : " dans " + Pa.le : cote || plan ? " " + (vue === "dessus" ? "vu de dessus" : "sur " + LA[vue]) : "") + ".";
    }

    // ---------------------------------------------------------- les boutons
    function phrase() {
      if (etape === 2) return phraseDedans(); if (seul(vue)) return '<i class="pic-coche"></i> Ce trait partage l\'intérieur : la forme du meuble ne change pas.';
      var l = lu(vue), don = propose(vue); if (don.length) return '<i class="pic-coche"></i> ' + (don.length > 1 ? "Les arêtes en tirets viennent des faces voisines : Aplomb les ajoute pour toi." : "L'arête " + nomArete(vues[vue].length, 0) + " vient de la face voisine : Aplomb l'ajoute pour toi.");
      if (l && !l.ouvert && !aFinir(l) && trous(vue).length) return trous(vue).length > 1 ? "Il manque des côtés\u00a0: trace-les, ou laisse Aplomb fermer." : "Il manque un côté\u00a0: trace-le, ou laisse Aplomb fermer.";
      if (l && !l.ouvert && !aFinir(l) && pret()) return '<i class="pic-coche"></i> Contour fermé. Tu peux passer à l\'intérieur.';
      if (!l) return "Continue : Aplomb ne voit pas encore de forme.";
      if (aFinir(l)) return "Continue le tour : un côté laissé ouvert sera fermé tout droit.";
      if (l.ouvert) return "Le contour n'est pas fermé. Complète-le, sinon Aplomb prendra le rectangle autour.";
      var h = 0, v = 0, b = 0; l.segments.forEach(function (s) { var dx = Math.abs(s.a[0] - s.b[0]), dy = Math.abs(s.a[1] - s.b[1]); if (dy < 0.03) h++; else if (dx < 0.03) v++; else b++; });
      var m = [l.contour.length + " côtés"]; if (h) m.push(A.pluriel(h, "étagère")); if (v) m.push(A.pluriel(v, "séparation")); if (b) m.push(b > 1 ? b + " panneaux en biais" : "1 panneau en biais");
      return '<i class="pic-coche"></i> ' + m.join(", ") + ". " + (l.exact ? "Traits gardés tels quels." : l.ferme ? "Tour presque fermé : Aplomb le fermera." : "Mis au propre à la génération.");
    }
    // Ce que dit la ligne sous la feuille : une seule chose à la fois, la plus utile maintenant.
    function conseil() {
      if (dit) return E(dit); if (pivote) return "Un doigt tourne, deux doigts déplacent et zooment. Touche un outil pour dessiner.";
      if (outil === "points") return zone(vue) ? "Tire un point, ou touche deux points pour les relier." : "Tire un point pour le déplacer. Touche deux points pour les relier."; if (outil === "gomme") return "Touche un trait, ou frotte pour en effacer un bout.";
      if (zone(vue)) return direZone();
      if (vues[vue].length || etape === 2) return phrase();
      if (aides.accrocher && communs(vue).length) return "Les points jaunes viennent des faces voisines : repars de l'un d'eux."; return tourne ? "Dessine sur la face que tu veux. «\u00a0Tourner\u00a0» fait le tour du meuble." : AIDES[vue];
    }
    var E = A.echapper;
    // Les niveaux se comptent depuis le sol, les colonnes depuis la gauche, à partir de 0 : « Niveau 1 », « Niveaux 1 à 2 ».
    function tranches(s) { if (memo["t" + s]) return memo["t" + s]; var l = coupuresDe(s), r = []; for (var i = 0; i + 1 < l.length; i++) r.push({ a: l[i], b: l[i + 1] }); return (memo["t" + s] = r); }
    function rangs(s, t) { var T = tranches(s), r = [-1, -1]; T.forEach(function (x, i) { var m = (x.a + x.b) / 2; if (m > t.a && m < t.b) { if (r[0] < 0) r[0] = i; r[1] = i; } }); if (r[0] < 0) T.forEach(function (x, i) { if ((t.a + t.b) / 2 >= x.a) r = [i, i]; }); return r; }
    function nomZone(k, t) { t = t || V.t[k]; var n = k.charAt(0) === "N", r = rangs(k.charAt(0), t); return r[0] === r[1] ? (n ? "Niveau " : "Colonne ") + r[0] : (n ? "Niveaux " : "Colonnes ") + r[0] + " à " + r[1]; }
    function deA(k, t) { var T = k.charAt(0) === "N" ? V.H : V.L; t = t || V.t[k]; return A.fmt(Math.round(t.a * T) / 10, 1) + " à " + A.cm(Math.round(t.b * T)); }
    function direZone() {
      var t = V.t[vue], l = lu(vue), ou = vue.charAt(0) === "N" ? "Vu de dessus. " : "Vue de droite. "; if (!vues[vue].length) return ou + (t.vide ? "Tout est vide ici." : "Dessine sa forme si elle change.");
      if (!l || l.ouvert || aFinir(l)) return ou + "Continue le tour."; return ou + (t.vide ? "Le rayé reste vide." : "Le meuble remplit ta forme.");
    }
    // Les zones à montrer, du bas vers le haut ou de gauche à droite : celles regroupées n'en font qu'une.
    function zonesDe(s) {
      var r = []; tranches(s).forEach(function (t) { var m = (t.a + t.b) / 2, k = Object.keys(V.t || {}).filter(function (j) { return j.charAt(0) === s && V.t[j].a < m && V.t[j].b > m; })[0], d = r[r.length - 1]; if (k && d && d.k === k) return; r.push({ k: k || null, a: k ? V.t[k].a : t.a, b: k ? V.t[k].b : t.b }); }); return r;
    }
    function ouvrirZone(s, t) { couche(1);   // une zone pas encore dessinée n'existe que le temps qu'on la regarde
      var k = t.k; if (!k) { var n = 1; while ((V.t || {})[s + n]) n++; k = s + n; V.t = V.t || {}; V.t[k] = { a: t.a, b: t.b, vide: false }; vues[k] = []; cartes[k] = null; oublier(); } outil = vues[k].length && outil === "points" ? outil : aides.trait; activer(k, tourne);
    }
    function onglesZones() {
      var s = vue.charAt(0), n = s === "N", l = zonesDe(s);
      return '<button type="button" class="leger" data-a="meuble"><i class="pic-retour"></i> Faces</button>' + [["N", "Niveaux"], ["C", "Colonnes"]].map(function (x) { return '<button type="button" data-sorte="' + x[0] + '" aria-pressed="' + (x[0] === s) + '" class="leger' + (x[0] === s ? " actif" : "") + '">' + x[1] + "</button>"; }).join("") + '<button type="button" class="leger" data-a="plan-niveaux" aria-label="' + (n ? "Voir tous les niveaux, les regrouper" : "Voir toutes les colonnes, les regrouper") + '"><i class="pic-tranches"></i></button>' +
        '<div class="puces-zones" role="tablist" aria-label="' + (n ? "Les niveaux, depuis le sol" : "Les colonnes, depuis la gauche") + '">' + l.map(function (t, i) { var oui = t.k === vue, e = t.k && (vues[t.k].length || V.t[t.k].vide); return '<button type="button" role="tab" data-zone="' + i + '" aria-selected="' + oui + '" class="' + (oui ? "noir" : "leger") + '"><b>' + nomZone(s, t) + "</b><small>" + deA(s, t) + "</small>" + (e ? '<i class="fait"></i>' : "") + "</button>"; }).join("") + "</div>";
    }
    function tout() {
      oublier(); repere(); var L = tousLus(), plateau = enPlateau(L) && (L.dessus || L.dessous), rien = !(tourne && !zone(vue) ? ORDRE.some(function (k) { return vues[k].length; }) : vues[vue].length);
      if (o.etapes) o.etapes.querySelectorAll("[data-etape]").forEach(function (b) { b.setAttribute("aria-selected", +b.dataset.etape === etape); });
      q(".vues-dessin").setAttribute("role", zone(vue) ? "group" : "tablist"); q(".vues-dessin").classList.toggle("zones", zone(vue));
      if (zone(vue)) { var pz = q(".puces-zones"), dx = pz ? pz.scrollLeft : 0; q(".vues-dessin").innerHTML = onglesZones(); pz = q(".puces-zones"); pz.scrollLeft = dx; var ch = pz.querySelector(".noir"); if (ch && (ch.offsetLeft < pz.scrollLeft || ch.offsetLeft + ch.offsetWidth > pz.scrollLeft + pz.clientWidth)) pz.scrollLeft = ch.offsetLeft - (pz.clientWidth - ch.offsetWidth) / 2; }
      else if (parties()) q(".vues-dessin").innerHTML = ["droite", "face", "gauche", "arriere"].filter(partie).map(function (k) { var n = dedans[k].length; return '<button type="button" role="tab" data-vue="' + k + '" aria-selected="' + (k === vue) + '" aria-label="' + partie(k).nom + (n ? ", dessinée" : "") + '" class="leger' + (n ? " faite" : "") + '">' + partie(k).nom + "</button>"; }).join("");
      else q(".vues-dessin").innerHTML = ORDRE.map(function (k) { return '<button type="button" role="tab" data-vue="' + k + '" aria-selected="' + (k === vue) + '" aria-label="' + DITS[k] + (tous(k).length ? ", dessinée" : "") + '" class="leger' + (tous(k).length ? " faite" : "") + '">' + TITRES[k] + "</button>"; }).join("");
      q('[data-a="plat"]').setAttribute("aria-pressed", !tourne); q('[data-a="tourner"]').setAttribute("aria-pressed", tourne);
      el.querySelectorAll("[data-o]").forEach(function (b) { b.setAttribute("aria-pressed", !pivote && b.dataset.o === outil); b.disabled = b.dataset.o === "gomme" && rien || b.dataset.o === "points" && rien && !communs(vue).length && !tous(vue).length; });
      q('[data-a="camera"]').setAttribute("aria-pressed", pivote);
      el.querySelectorAll("[data-r]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.r === "grille" ? avecGrille() : !!aides[b.dataset.r]); });
      q('[data-a="annuler"]').disabled = !defait.length; q('[data-a="refaire"]').disabled = !refait.length;
      var x = choisi && !pivote && vues[vue][choisi.t], h = "", Pc = pivote ? null : pointChoisi(), nom = "";
      // Sur une feuille trop basse, ce bouton cacherait le dessin : il passe dans la ligne du dessous.
      var enBas = HT < 300 && enFaceVide(), copieEnBas = '<button type="button" class="leger" data-a="copier">' + (zone(vue) ? "Partir de cette forme" : "Partir de la forme d'en face") + "</button>";
      if (premier && Pc) {   // deux points : on les relie
        var n1 = numero(premier), n2 = numero(Pc); h = "<p>" + (n1 && n2 ? "Points " + n1 + " et " + n2 : "Deux points choisis") + (mesurable() ? " : " + A.cm(Math.round(loin3(premier, Pc))) : "") + '</p><button type="button" class="plein" data-a="relier"><i class="pic-trait-droit"></i> Relier</button>';
      } else if (x) {
        nom = choisi.p != null ? numero(Pc) || "" : nomArete(choisi.t, choisi.e);
        h = choisi.p != null ? "" : '<button type="button" data-a="supprimer">Supprimer</button>' + (aMain(x) ? "" : '<button type="button" data-a="point">Ajouter un point</button>') + (coins(x).length === 2 ? '<button type="button" data-a="prolonger">Prolonger</button>' : "");
        if (choisi.p != null && mesurable()) { var m = placeDuPoint(); h += [depuisQuoi(vue), BORDS_V[base(vue)]].map(function (t, i) { return '<button type="button" class="place" data-place="' + i + '"><small>' + t + "</small><b>" + A.cm(Math.round(m[i])) + "</b></button>"; }).join(""); }
        if (choisi.p != null && !aMain(x)) h += '<button type="button" class="leger" data-a="supprimer">Supprimer</button>';
        if (nom && aides.reperes) h = '<b class="nom-repere' + (choisi.p != null ? "" : " arete") + '" aria-label="' + (choisi.p != null ? "Point " : "Arête ") + nom + '">' + nom + "</b>" + h;
      } else if (Pc) h = "<p>" + (numero(Pc) ? "Point " + numero(Pc) : "Ce point") + " : touche un autre point pour les relier.</p>";
      else if (zone(vue) && !dit && !pivote && !(outil === "gomme" && vues[vue].length)) h = (enBas ? copieEnBas : "<p>" + conseil() + "</p>") + '<div class="deux-choix" role="radiogroup" aria-label="Cette zone est">' + [0, 1].map(function (v) { return '<button type="button" role="radio" data-vide="' + v + '" aria-checked="' + (!!V.t[vue].vide === !!v) + '">' + (v ? "Vide" : "Pleine") + "</button>"; }).join("") + "</div>";
      else if (outil === "gomme" && !pivote && vues[vue].length && !dit) h = "<p>" + conseil() + '</p><button type="button" class="leger" data-a="vider">' + (zone(vue) ? "Tout effacer" : "Effacer la face") + "</button>";
      else if (enBas && !dit) h = copieEnBas;
      else if (etape === 1 && !pivote && !dit && vues[vue].length && !zone(vue) && trous(vue).length && !aFinir(lu(vue))) h = "<p>" + conseil() + '</p><button type="button" class="leger" data-a="fermer">Fermer</button>';
      else if (etape === 1 && !pivote && !dit && o.etapes && vues[vue].length && !zone(vue) && pret()) h = "<p>" + conseil() + '</p><button type="button" class="plein" data-a="interieur">Intérieur</button>';
      q(".dire").classList.toggle("au-point", !!(x && !premier)); q(".lu").innerHTML = h && !((x || Pc) && dit) ? '<div class="actions-face">' + h + "</div>" : "<p>" + conseil() + "</p>";
      q(".indice").textContent = tourne || pivote || tous(vue).length || enCours || fantome(vue).length || etape === 2 ? "" : outil === "droit" ? "Pose le doigt, glisse, lâche : le trait va droit d'un point à l'autre." : "Dessine ici avec le doigt. Deux doigts pour zoomer.";
      var ct = q(".cotes-toile"), dims3 = plateau ? ["L", "P"] : ["L", "H", "P"]; ct.textContent = dims3.map(function (c) { return A.fmt(V[c] / 10, 1); }).join(" × ") + " cm"; ct.setAttribute("aria-label", "Les cotes : " + dims3.map(function (c) { return NOMS_COTES[c].toLowerCase() + " " + A.cm(V[c]); }).join(", ") + ". Les changer");
      if (o.generer) { var g = o.generer, suite2 = o.pr && !o.pr.modele; g.disabled = !ORDRE.some(function (k) { return tour[k].length; }); g.textContent = suite2 ? "Mettre à jour" : "Générer"; g.setAttribute("aria-label", (suite2 ? "Mettre à jour " : "Générer ") + (plateau ? "le plan de travail" : "le meuble")); }
      peindre();
    }
    // La place du point choisi, en mm, depuis le bord gauche et le bas de la face. La changer déplace le point, comme avec le doigt.
    function placeDuPoint() { var m = enUV(vue, vues[vue][choisi.t][choisi.p]); return [m[0] - depuis(vue), m[1]]; }
    function placer(i) {
      var m = placeDuPoint(), c = copie(choisi); window.Pave.ouvrir({ titre: i ? BORDS_V[base(vue)] : depuisQuoi(vue), valeur: Math.round(m[i]), unite: "cm", min: 0, max: i ? 2500 : 4500, action: function (v) {
        var av = photo(), t = vues[vue][c.t][c.p], g = Object.assign(unir({}), { x: c, p0: t.slice() }), a = aides.accrocher; g.t0 = copie(vues[vue]); g.att = attaches(); g.app = etape === 2 ? appuis() : null; m[i] = v; aides.accrocher = false; deplacer(g, deUV(vue, [m[0] + depuis(vue), m[1]])); aides.accrocher = a; separerG(g); guides = []; choisi = c; change(av);
      } });
    }
    // ---------------------------------------------------------- les panneaux : les cotes, les réglages
    function panneau(classe, titre, sous, html) {
      var f = window.Pave.feuille(classe, titre, '<div class="tete-pave"><div><b>' + titre + "</b><small>" + sous + '</small></div><button type="button" class="leger" data-p="fermer" aria-label="Fermer"><i class=pic-fermer></i></button></div>' + html);
      f.el.addEventListener("click", function (ev) { if (ev.target.closest('[data-p="fermer"]')) f.fermer(); }); return f;
    }
    function panneauCotes() {
      var L = tousLus(), plateau = enPlateau(L) && (L.dessus || L.dessous), lim = limites(plateau);
      var f = panneau("cotes-dessin", "La taille du meuble", "Touche une cote pour la changer : le dessin suit.", '<div class="volume" role="group" aria-label="La taille du meuble">' + ["L", "H", "P"].filter(function (c) { return !(plateau && c === "H"); }).map(function (c) { return '<button type="button" class="leger" data-cote="' + c + '"><small>' + NOMS_COTES[c] + "</small><b>" + A.cm(V[c]) + "</b></button>"; }).join("") + "</div>");
      f.el.addEventListener("click", function (ev) {
        var b = ev.target.closest("[data-cote]"); if (!b) return; var c = b.dataset.cote;
        window.Pave.ouvrir({ titre: NOMS_COTES[c] + " du meuble", valeur: V[c], unite: "cm", min: lim[c][0], max: lim[c][1], annule: panneauCotes, action: function (v) { retenir(); coter(c, Math.round(v), true); garder(); tout(); setTimeout(panneauCotes, 0); } });
      });
    }
    // Les niveaux (entre deux hauteurs de la face) et les colonnes (entre deux largeurs) : on touche une tranche, on dit si elle est pleine
    // ou vide, et on lui dessine sa forme. Sans dessin, une tranche pleine suit la forme du meuble, une tranche vide l'est en entier.
    function oterZone(k) { delete V.t[k]; if (!Object.keys(V.t).length) delete V.t; delete tour[k]; delete cartes[k]; }
    // Là où le meuble change de niveau ou de colonne : les traits de la face, et les décrochements que montrent les côtés ou le dessus.
    function coupuresDe(s) {
      var l = luTout("face"), k = s === "N" ? 1 : 0, T = s === "N" ? V.H : V.L, C = contoursM(), pr = {};
      function f(p) { var m = enUV("face", [l.cadre[0] + p[0] * (l.cadre[2] - l.cadre[0]), l.cadre[3] - p[1] * (l.cadre[3] - l.cadre[1])]); return [borne(m[0] / V.L, 0, 1), borne(m[1] / V.H, 0, 1)]; }
      if (l && !l.ouvert) pr.dessin = { contour: l.contour.map(f), segments: l.segments.map(function (x) { return { a: f(x.a), b: f(x.b) }; }) };
      function part(P, u, v) { return P && P.map(function (p) { return [borne(p[0] / u, 0, 1), borne(p[1] / v, 0, 1)]; }); }
      pr.profil = part(C.droite, V.P, V.H); pr.profilG = part(C.gauche, V.P, V.H); pr.dessus = part(C.dessus, V.L, V.P); pr.dessous = part(C.dessous, V.L, V.P);
      return A.lignesDe(pr, k).map(function (v) { return Math.round(v * T) / T; });
    }
    function panneauNiveaux() {
      var s = zone(vue) ? vue.charAt(0) : "N", pris = null, l, f;
      if (zone(vue)) pris = copie(V.t[vue]);
      function celle(t) { return Object.keys(V.t || {}).filter(function (k) { var z = V.t[k]; return k.charAt(0) === s && Math.abs(z.a - t.a) < 0.02 && Math.abs(z.b - t.b) < 0.02; })[0] || null; }
      function sur(m) { return Object.keys(V.t || {}).filter(function (k) { return k.charAt(0) === s && V.t[k].a < m && V.t[k].b > m; })[0] || null; }
      // La zone choisie, créée au besoin : elle remplace celles qu'elle recouvre.
      function poser() {
        var k = celle(pris); if (k) return k; Object.keys(V.t || {}).forEach(function (j) { if (j.charAt(0) === s && V.t[j].a < pris.b - 0.01 && V.t[j].b > pris.a + 0.01) { if (!k && vues[j].length) { k = j; V.t[j] = { a: pris.a, b: pris.b, vide: V.t[j].vide }; } else oterZone(j); } });
        if (k) return k; var n = 1; while ((V.t || {})[s + n]) n++; k = s + n; V.t = V.t || {}; V.t[k] = { a: pris.a, b: pris.b, vide: false }; vues[k] = []; return k;
      }
      function montrer() {
        l = coupuresDe(s); var n = s === "N", r = V.L / V.H, h = 168, w = Math.min(h * r, 300), T = []; h = w / r; for (var i = 0; i + 1 < l.length; i++) T.push({ a: l[i], b: l[i + 1] });
        var fins = T.some(function (t) { return (t.b - t.a) * (n ? h : w) < 30; }), F = lu("face"), k = pris && celle(pris), z = k && V.t[k];
        function etat2(t) { var j = sur((t.a + t.b) / 2); return !j ? "" : V.t[j].vide ? vues[j].length ? "en partie vide" : "vide" : vues[j].length ? "forme dessinée" : ""; }
        function dans(t) { return !!pris && t.a > pris.a - 0.01 && t.b < pris.b + 0.01; }
        function titre(t) { var e = etat2(t); return nomZone(s, t) + ", de " + deA(s, t) + (e ? ", " + e : ""); }
        var dessin = '<div class="tranches" style="width:' + Math.round(w) + "px;height:" + Math.round(h) + 'px">' + T.map(function (t, i) { var e = etat2(t); return '<button type="button" data-tr="' + i + '" aria-pressed="' + dans(t) + '" aria-label="' + titre(t) + '" class="' + (/vide/.test(e) ? "rayee" : e ? "formee" : "") + '" style="' + (n ? "left:0;width:100%;bottom:" + t.a * 100 + "%;height:" + (t.b - t.a) * 100 + "%" : "top:0;height:100%;left:" + t.a * 100 + "%;width:" + (t.b - t.a) * 100 + "%") + '">' + ((n ? (t.b - t.a) * h : (t.b - t.a) * w) > 18 ? "<span>" + i + "</span>" : "") + "</button>"; }).join("") +
          '<svg viewBox="0 0 ' + V.L + " " + V.H + '" preserveAspectRatio="none" aria-hidden="true">' + tous("face").map(function (t) { return '<polyline points="' + t.map(function (p) { var m = enUV("face", p); return Math.round(m[0]) + "," + Math.round(V.H - m[1]); }).join(" ") + '"/>'; }).join("") + "</svg></div>";
        var haut = pris && T.filter(function (t) { return Math.abs(t.a - pris.b) < 0.01; })[0], bas = pris && T.filter(function (t) { return Math.abs(t.b - pris.a) < 0.01; })[0];
        var h2 = '<div class="choix-pas" role="radiogroup" aria-label="Couper le meuble en niveaux ou en colonnes">' + [["N", "Niveaux"], ["C", "Colonnes"]].map(function (x) { return '<button type="button" role="radio" data-sorte="' + x[0] + '" aria-checked="' + (x[0] === s) + '">' + x[1] + "</button>"; }).join("") + "</div>" + dessin +
          (fins ? '<div class="choix-pas puces-tranches">' + T.map(function (t, i) { return '<button type="button" data-tr="' + i + '" aria-pressed="' + dans(t) + '" aria-label="' + titre(t) + '">' + nomZone(s, t) + "</button>"; }).join("") + "</div>" : "");
        if (!F) h2 += '<p class="note">Dessine d\'abord la face : chaque trait ' + (n ? "horizontal" : "vertical") + " y crée " + (n ? "un niveau" : "une colonne") + ".</p>";
        else if (!pris) h2 += '<p class="note">' + (T.length > 1 ? "Touche " + (n ? "un niveau" : "une colonne") + " du meuble." : "Aucun trait " + (n ? "horizontal" : "vertical") + " sur la face : le meuble n'a " + (n ? "qu'un niveau" : "qu'une colonne") + ".") + "</p>";
        if (pris) h2 += '<p class="titre-refs">' + nomZone(s, pris) + ", de " + deA(s, pris) + '</p><div class="choix-pas" role="radiogroup" aria-label="Pleine ou vide">' + [0, 1].map(function (v) { return '<button type="button" role="radio" data-vide="' + v + '" aria-checked="' + (!!(z && z.vide) === !!v) + '">' + (v ? "Zone vide" : "Zone pleine") + "</button>"; }).join("") + "</div>" +
          '<p class="note">' + (z && z.vide ? vues[k].length ? "Seule la forme que tu as dessinée est vide." : "Ni étagère, ni séparation, ni fond ici. Le tour du meuble reste : il le tient. Dessine une forme pour ne vider qu'elle." : k && vues[k].length ? "Cette zone a sa propre forme." : "Cette zone suit la forme du meuble. Dessine-la si elle est différente.") + "</p>" +
          '<div class="actions-face"><button type="button" class="plein" data-n="dessiner">' + (k && vues[k].length ? "Reprendre sa forme" : "Dessiner sa forme") + "</button>" +
          (haut ? '<button type="button" class="leger" data-n="haut">' + (n ? "Avec celui du dessus" : "Avec celle de droite") + "</button>" : "") + (bas ? '<button type="button" class="leger" data-n="bas">' + (n ? "Avec celui du dessous" : "Avec celle de gauche") + "</button>" : "") + (k && (z.vide || vues[k].length) ? '<button type="button" class="leger" data-n="oter">Comme le meuble</button>' : "") + "</div>";
        f.el.lastElementChild.innerHTML = h2; f.place();
        f.el.querySelectorAll("[data-tr]").forEach(function (b) { b.onclick = function () { var t = T[+b.dataset.tr], j = sur((t.a + t.b) / 2); pris = j ? { a: V.t[j].a, b: V.t[j].b } : copie(t); montrer(); }; });
        f.el.querySelectorAll("[data-sorte]").forEach(function (b) { b.onclick = function () { if (s !== b.dataset.sorte) pris = null; s = b.dataset.sorte; montrer(); }; });
        f.el.querySelectorAll("[data-vide]").forEach(function (b) { b.onclick = function () { var v = b.dataset.vide === "1"; if (!!(z && z.vide) === v) return; retenir(); var j = poser(); V.t[j].vide = v; if (!v && !vues[j].length && vue !== j) oterZone(j); garder(); tout(); montrer(); }; });
        f.el.querySelectorAll("[data-n]").forEach(function (b) { b.onclick = function () {
          var a = b.dataset.n; if (a === "dessiner") { retenir(); couche(1); var j = poser(); garder(); f.fermer(); outil = aides.trait; activer(j, tourne); return; }
          if (a === "oter") { retenir(); if (vue === k) { vues[k] = []; cartes[k] = null; V.t[k].vide = false; } else oterZone(k); garder(); tout(); montrer(); return; }
          var t = a === "haut" ? haut : bas, avant = { a: pris.a, b: pris.b }, j2 = celle(avant); pris = { a: Math.min(pris.a, t.a), b: Math.max(pris.b, t.b) }; var autre = sur((t.a + t.b) / 2); if (autre && autre !== j2) pris = { a: Math.min(pris.a, V.t[autre].a), b: Math.max(pris.b, V.t[autre].b) };
          if (j2) { retenir(); if (autre && autre !== j2) oterZone(autre); V.t[j2].a = pris.a; V.t[j2].b = pris.b; garder(); tout(); } montrer();
        }; });
      }
      f = panneau("niveaux-dessin", "Niveaux et colonnes", "Donne sa forme à une tranche du meuble, ou laisse-la vide.", "<div></div>"); montrer();
    }
    // Ce qui sert moins souvent : une ligne par action, avec ce qu'elle fait.
    function panneauPlus() {
      var L = tousLus(), plateau = enPlateau(L) && (L.dessus || L.dessous), nz = Object.keys(V.t || {}).filter(function (k) { return V.t[k].vide || tour[k].length; }).length, l = [];
      if (etape === 1 && !zone(vue)) l.push(["projeter", "projeter", "Projeter sur la face d'en face", "Recopie " + LA[vue] + ", en miroir, sur " + LA[OPPOSE[vue]] + ".", !vues[vue].length]);
      if (parties() && vue !== "arriere") l.push(["dos", "couper-v", "L'arrière du meuble", "Un trait y coupe le panneau de fond en deux."]);
      l.push(["niveaux", "tranches", zone(vue) ? "Revenir aux faces" : "Niveaux et colonnes", nz ? A.pluriel(nz, "zone dessinée", "zones dessinées") + "." : "Donne sa forme à une tranche du meuble, ou laisse-la vide.", !!plateau]);
      l.push(["vider", "gomme", zone(vue) ? "Effacer cette forme" : etape === 2 ? parties() ? "Effacer cette partie" : "Effacer l'intérieur de cette face" : "Effacer le contour de cette face", "«\u00a0Annuler\u00a0» le fait revenir.", !vues[vue].length]);
      l.push(["aides", "reglages", "Réglages du dessin", "La grille, l'aimant, les repères, la mise au propre."]);
      if (o.parler) l.push(["parler", "micro", "Parler de mon projet", "Tes cotes, ta matière, ce que tu veux ranger."]);
      if (o.apprendre) l.push(["apprendre", "info", "Revoir le didacticiel", "Les gestes du dessin, un par un."]);
      var f = panneau("plus-dessin", "Plus d'outils", "Ce qui sert de temps en temps.", '<div class="lignes-plus">' + l.map(function (x) { return '<button type="button" class="leger" data-a="' + x[0] + '"' + (x[4] ? " disabled" : "") + '><i class="pic-' + x[1] + '"></i><span><b>' + x[2] + "</b><small>" + x[3] + "</small></span></button>"; }).join("") + "</div>");
      f.el.addEventListener("click", function (ev) { var b = ev.target.closest("[data-a]"); if (!b || b.disabled) return; f.fermer(); if (b.dataset.a === "parler") direProjet(); else agir(b.dataset.a); });
    }
    function direProjet() { var d = panneau("parler-dessin", "Ton projet", "Tes cotes, ta matière, ce que tu veux ranger.", "<div></div>"); o.parler(d.el.lastElementChild); d.place(); }
    function panneauAides() {
      function cas(k, t) { return '<label class="case"><input type="checkbox" data-aide="' + k + '"' + (aides[k] ? " checked" : "") + "> <span>" + t + "</span></label>"; }
      var f = panneau("aides-dessin", "Réglages du dessin", "Ils restent les mêmes pour tes prochains dessins.",
        '<p class="titre-refs">La grille</p>' + cas("grille", "Afficher la grille") + '<div class="choix-pas" role="radiogroup" aria-label="La taille d\'un carreau">' + [0, 10, 20, 50, 100].map(function (p) { return '<button type="button" role="radio" data-pas="' + p + '" aria-checked="' + (aides.pas === p) + '">' + (p ? A.cm(p) : "Selon le zoom") + "</button>"; }).join("") + "</div>" +
        '<p class="titre-refs">L\'aimant</p>' + cas("accrocher", "Attirer vers les points, les traits et les alignements") + cas("aimant", "Attirer aussi vers la grille, quand elle est affichée") +
          '<p class="titre-refs">Les repères</p>' + cas("reperes", "Numéroter les points, mettre une lettre à chaque arête") +
        '<p class="titre-refs">Quand tu génères le meuble</p>' + cas("droits", "Redresser les traits libres presque droits") + cas("caler", "Caler les étagères et les séparations presque alignées") +
        (origine[vue] ? '<div class="actions-face"><button type="button" class="leger" data-a="premier">Revoir mon premier dessin</button></div>' : ""));
      f.el.addEventListener("change", function (ev) { var k = ev.target.dataset && ev.target.dataset.aide; if (!k) return; aides[k] = ev.target.checked; luDe = {}; regler(); tout(); });
      f.el.addEventListener("click", function (ev) {
        var b = ev.target.closest("[data-pas],[data-a]"); if (!b) return;
        if (b.dataset.pas) { aides.pas = +b.dataset.pas; aides.grille = true; f.el.querySelector('[data-aide="grille"]').checked = true; f.el.querySelectorAll("[data-pas]").forEach(function (x) { x.setAttribute("aria-checked", x === b); }); regler(); tout(); return; }
        f.fermer(); agir(b.dataset.a);
      });
    }
    function resultat() { conclure(); ranger(); return essai(false); }
    // nu : le contour seul, pour savoir s'il tient debout avant de passer à l'intérieur.
    function essai(nu) {
      var T = {}, D0 = {}, N = {}, C = {}, n0 = {}; toutes().forEach(function (k) { var d = nu ? [] : dedans[k] || []; T[k] = d.length ? tour[k].concat(d) : tour[k]; if (ORDRE.indexOf(k) >= 0 && (d.length || etape === 2)) C[k] = tour[k].length; });
      Object.keys(depart).forEach(function (k) { var a = JSON.parse(depart[k] || "[]"); D0[k] = JSON.stringify(a.concat(JSON.parse((departA || departD)[k] || "[]"))); n0[k] = a.length; });
      toutes().forEach(function (k) { if (T[k].length) N[k] = carte(k); });
      return construire({ vues: T, contours: C, parties: !nu && !!dedans.parties, depart: o.pr ? D0 : null, departN: o.pr ? n0 : null, ancien: o.pr, V: V, V0: V0, libre: !aides.droits, accroche: aides.accrocher, caler: aides.caler, echelles: Object.keys(N).reduce(function (r, k) { r[k] = N[k].s; return r; }, {}), cartes: N, dites: dites, params: o.params ? o.params() : {}, origine: origine });
    }
    el.addEventListener("click", function (ev) {
      var b = ev.target.closest("button"); if (!b || b.disabled) return;
      if (b.dataset.vue) { activer(b.dataset.vue, tourne); return; }
      if (b.dataset.sorte) { if (b.dataset.sorte !== vue.charAt(0)) { var so = b.dataset.sorte; ouvrirZone(so, zonesDe(so)[0]); garder(); if (tranches(so).length < 2) { dit = so === "C" ? "Une seule colonne pour l'instant : une séparation en crée d'autres." : "Un seul niveau pour l'instant : une étagère ou un décrochement en crée d'autres."; tout(); } } return; }
      if (b.dataset.zone) { var zc = zonesDe(vue.charAt(0))[+b.dataset.zone]; if (zc && zc.k !== vue) { ouvrirZone(vue.charAt(0), zc); garder(); } return; }
      if (b.dataset.vide) { var vd = b.dataset.vide === "1"; if (!!V.t[vue].vide !== vd) { retenir(); V.t[vue].vide = vd; dit = ""; garder(); tout(); } return; }
      if (b.dataset.o) { outil = b.dataset.o; laisser(); dit = ""; if (trace0() && aides.trait !== outil) { aides.trait = outil; regler(); } if (pivote) pivoter(); else tout(); return; }
      if (b.dataset.r) { var r = b.dataset.r; if (r === "grille" && zone(vue)) { sansGrille = !sansGrille; tout(); return; } aides[r] = !aides[r]; luDe = {}; regler(); dit = r === "grille" ? "" : r === "reperes" ? aides[r] ? "Chaque point a son numéro, chaque arête sa lettre." : "Les noms des points et des arêtes sont cachés." : aides[r] ? "L'aimant attire vers les points, les traits" + (aides.grille && aides.aimant ? ", les alignements et la grille." : " et les alignements.") : "Sans aimant : le trait se pose exactement là où tu lâches."; tout(); return; }
      if (b.dataset.place) { placer(+b.dataset.place); return; }
      agir(b.dataset.a);
    });
    if (o.etapes) o.etapes.onclick = function (ev) { var b = ev.target.closest("[data-etape]"); if (b) versEtape(+b.dataset.etape); };
    function agir(a) {
      if (a === "camera") pivoter(); else if (a === "plus") panneauPlus(); else if (a === "interieur") versEtape(2); else if (a === "fermer") { var pf = photo(); if (fermer(vue)) { retenir(pf); garder(); tout(); } } else if (a === "apprendre") { if (o.apprendre) o.apprendre(); }
      else if (a === "plat") activer(vue, false); else if (a === "tourner") { if (pivote) pivoter(); else if (!tourne) activer(vue, true); } else if (a === "recentrer") { aller(vise(vue, tourne, angles())); }
      else if (a === "cotes") panneauCotes(); else if (a === "aides") panneauAides(); else if (a === "plan-niveaux") panneauNiveaux(); else if (a === "meuble" || a === "niveaux" && zone(vue)) { activer("face", tourne); garder(); }
      else if (a === "niveaux") { ouvrirZone("N", zonesDe("N")[0]); if (tranches("N").length < 2) { dit = "Un seul niveau pour l'instant : une étagère ou un décrochement en crée d'autres."; tout(); } }
      else if (a === "dos") activer("arriere", tourne); else if (a === "relier") relier(); else if (a === "projeter") projeterEnFace();
      else if (a === "annuler") voyager(defait, refait); else if (a === "refaire") voyager(refait, defait);
      else if (a === "supprimer") supprimer(); else if (a === "point") ajouterPoint(); else if (a === "prolonger") prolonger();
      else if (a === "vider") { var p = photo(); vues[vue] = []; if (!tous(vue).length) cartes[vue] = null; laisser(); outil = aides.trait; dit = ""; retenir(p); garder(); aller(vise(vue, tourne, angles())); tout(); }
      else if (a === "premier") { var p2 = photo(), z, rem = decoller(vue); couche(1); z = vues[vue]; vues[vue] = copie(origine[vue]); origine[vue] = z.length ? copie(z) : origine[vue]; cartes[vue] = null; rem(); laisser(); outil = aides.trait; retenir(p2); garder(); aller(vise(vue, tourne, angles())); tout(); }
      else if (a === "copier") { var p3 = photo(), f = fantome(vue), rem3 = decoller(vue); cartes[vue] = null; carte(vue); rem3(); vues[vue] = f.map(function (t) { return t.map(function (m) { return deUV(vue, m); }); }); outil = "points"; retenir(p3); garder(); tout(); }
    }

    // La feuille prend la place que la page lui laisse : rien ne défile. Sans changement de taille, on ne touche pas au cadrage.
    function mesurer(force) {
      var c = toile.parentNode, l = c.clientWidth || 340, h = c.clientHeight || 400, garde = !force && toile.width && zoome; if (!force && toile.width && l === LG && h === HT) return;
      LG = l; HT = h; toile.width = LG * 2; toile.height = HT * 2;
      police = getComputedStyle(document.body).fontFamily; if (vol) { cancelAnimationFrame(vol.id); clearTimeout(vol.garde); vol = null; } if (!garde) cam = vise(vue, tourne, angles()); tout();
    }
    // La feuille change de taille sans que la fenêtre bouge (un titre sur deux lignes, les étapes qui apparaissent) : sans ce rappel, l'image
    // serait étirée. Pas pendant une saisie : la page attend que le panneau se ferme.
    if (window.ResizeObserver) new ResizeObserver(function () { if (!toile.offsetParent || !toile.width || window.Pave && window.Pave.ouvert()) return; mesurer(); }).observe(toile.parentNode);
    // Un projet repris : chaque face est à la place qu'elle avait, puis le volume prend les cotes d'aujourd'hui.
    if (etat.cartes && !o.brouillon) { cartes = etat.cartes; V = etat.V1; poserV(copie(etat.V));
      var T0 = {}, n0 = {}; ORDRE.forEach(function (k) { T0[k] = tous(k); n0[k] = tour[k].length; }); remplir(T0, cartes, V, o.pr, n0).forEach(function (k) { tour[k] = T0[k].slice(0, n0[k]); dedans[k] = T0[k].slice(n0[k]); depart[k] = JSON.stringify(tour[k]); departD[k] = JSON.stringify(dedans[k]); }); couche(etape); oublier(); }
    if (etat.cartesZ && !o.brouillon) Object.assign(cartes, etat.cartesZ);
    // Avant la 1.74, un côté laissé ouvert était parfois fermé tout droit, sans la marche que la face voisine donnait. Ces arêtes-là se
    // reconnaissent : ajoutées en dernier, à des places calculées. Celles de la face les remplacent, et « Mettre à jour » refait le meuble.
    if (o.pr && !o.brouillon && !(o.pr.aretes >= 2)) (function () {
      var refaits = [], libre = !aides.droits;
      function memes(a, b) { return a.length === b.length && a.every(function (x) { return b.some(function (y) { return Math.min(Math.max(ecart(x[0], y[0]), ecart(x[1], y[1])), Math.max(ecart(x[0], y[1]), ecart(x[1], y[0]))) < 3; }); }); }
      ORDRE.forEach(function (k) {
        var T = toutMM(), t = T[k], g = dims(k), d; if (!t.length || !t.every(estTrace)) return;
        for (d = 0; d < 4 && d < t.length - 1; d++) {
          var U = Object.assign({}, T); U[k] = t.slice(0, t.length - d); if (litMM(U[k], k, g, libre)) continue;
          var n = parVoisines(V, k, U, libre, 0); if (!n.length || d && !memes(manquants(V, k, U, libre, false, -1), t.slice(t.length - d))) continue;
          var a = litMM(U[k].concat(n), k, g, libre), b = litMM(t, k, g, libre); if (b && a.length === b.length && a.every(function (p) { return b.some(function (q) { return ecart(p, q) < 20; }); })) return;
          tour[k] = tour[k].slice(0, t.length - d).concat(n.map(function (x) { return x.map(function (m) { return deUV(k, m); }); })); oublier(); refaits.push(LA[k]); return;
        }
      });
      if (refaits.length) { dit = refaits.join(" et ") + (refaits.length > 1 ? " ne suivaient" : " ne suivait") + " pas les autres faces : c'est corrigé. Touche « Mettre à jour »."; dit = dit.charAt(0).toUpperCase() + dit.slice(1); }
    })();
    // Un meuble dessiné avant la 1.72 pouvait garder un côté ouvert : l'arête donnée par la face voisine devient un vrai trait, sans rien
    // changer à sa forme. Ce n'est pas une retouche : tant qu'on ne dessine rien, le projet reste tel quel.
    if (o.pr) (function () {
      var T = toutMM(); ORDRE.forEach(function (k) {
        if (!contour(k).length || JSON.stringify(tour[k]) !== depart[k]) return; var l = lu(k); if (!l || l.ouvert || !l.ferme && !aFinir(l, k)) return;
        var n = tour[k].concat(manquants(V, k, T, !aides.droits, false).map(function (t) { return t.map(function (m) { return deUV(k, m); }); })); if (n.length === tour[k].length) return;
        var f = lire(aides.accrocher ? accrocher(n) : n, !aides.droits, k); if (!f || f.ouvert || f.contour.length !== l.contour.length || !f.contour.every(function (p, i) { return ecart(p, l.contour[i]) < 0.02; })) return;
        tour[k] = n; depart[k] = JSON.stringify(n);
      }); oublier();
    })();
    // Un L ou un U : ce qui était dessiné par ses faces se range par partie. Ce n'est pas une retouche non plus. departA : les traits
    // d'avant, pour que le meuble soit relu d'après ses parties dès qu'on y change quelque chose.
    if (o.pr && !o.brouillon && o.pr.gen === "dessin") (function () {
      var l = lesAiles(); if (!l) return; if (o.pr.parties) { dedans.parties = 1; if (!(o.pr.dessin.segments || []).some(function (s) { return !s.v && traverse(s, l).length; })) return; }
      departA = Object.assign({}, departD); ranger(o.pr); ORDRE.forEach(function (k) { departD[k] = JSON.stringify(dedans[k]); });
    })(); else if (etape === 2) ranger();
    oublier(); if (parties() && !partie(vue)) vue = "face";
    return {
      mesurer: mesurer, modifie: modifie, resultat: resultat, perdre: function () { o.garder(null); },
      montrer: function (k, texte) { if (k && k !== vue) activer(k, tourne); dit = texte || ""; tout(); },
      dits: function (p) { retenir(); ["L", "H", "P"].forEach(function (c) { if (p[c]) coter(c, p[c], true); }); garder(); tout(); },
      reculer: function () { if (choisi) { laisser(); tout(); return true; } if (pivote) { pivoter(); return true; } if (etape === 2 && !o.pr) { versEtape(1); return true; } if (zone(vue)) { activer("face", tourne); garder(); return true; } if (tourne) { activer(vue, false); return true; } return false; }
    };
  }

  window.Dessin = { creer: creer, separer: separer, seulDedans: seulDedans, surContour: surContour, avecDedans: avecDedans, rayons: rayons, ORDRE: ORDRE, CLES: CLES, AXES: AXES, LA: LA, OPPOSE: OPPOSE, RECT: RECT, lire: lire, enTraits: enTraits, placeDe: placeDe, etirer: etirer, ajuster: ajuster, ouvrir: ouvrir, remplir: remplir, construire: construire, limites: limites, miroir: miroir, cadreDe: cadreDe, dense: dense, estNet: estNet, pres: pres, copie: copie, accrocher: accrocher, coinsDe: coinsDe, tirer: tirer, mondeDe: mondeDe, axesDe: axesDe, projeterDe: projeterDe, surFace: surFace, ANGLES3D: ANGLES3D, communsDe: communsDe, estTrace: estTrace, solide: solide, plisDe: plisDe, cheminPli: cheminPli, surPli: surPli, mondePli: mondePli, panEn: panEn, trancheDe: trancheDe, completer: completer, manquants: manquants, aretesVoisines: aretesVoisines, placeSur: placeSur, lettre: lettre };
})();
