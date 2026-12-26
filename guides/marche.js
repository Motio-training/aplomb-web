/*
 * Du scan « en marchant, sans rien marquer » (ScanAR.kt, Marche.kt) au plan et aux carnets des pièces (0.94).
 *
 *  - decoder : les fichiers du téléphone (millimètres, est / nord / haut) deviennent des points en cm dans un repère
 *    orienté comme le plan (x vers l'est, y vers le sud).
 *  - pieceSeule : batir.js retrouve la pièce, puis un scan au format habituel est fabriqué : le reste de l'appli (page
 *    Photos, « En l'état ») n'a pas à savoir comment il a été pris.
 *  - logement : batir.js retrouve niveaux, pièces et portes ; tout est posé sur le plan existant s'il y en a un (une seule
 *    rotation et un seul glissement pour tout le logement), puis la personne choisit : remplacer le plan, ou le garder et
 *    ranger seulement le scan dans chaque pièce. Rien n'est changé sans son accord, et l'ancien plan reste dans l'historique.
 */
"use strict";
(function () {
  function Sc() { return window.Scan; }
  function Ba() { return window.Batir; }
  function r5(v) { return Math.round(v * 1e5) / 1e5; }

  function decoder(texte) {
    var j; try { j = JSON.parse(texte); } catch (e) { return null; }
    if (!j || !j.p || j.p.length < 400 || !j.chemin || j.chemin.length < 4 || !j.libre) return null;
    var n = j.p.length >> 2, pts = new Float32Array(n * 4), k;
    for (k = 0; k < n; k++) { pts[k * 4] = j.p[k * 4] / 10; pts[k * 4 + 1] = -j.p[k * 4 + 1] / 10; pts[k * 4 + 2] = j.p[k * 4 + 2] / 10; pts[k * 4 + 3] = j.p[k * 4 + 3]; }
    var c = j.libre.c.slice(); for (k = 0; k + 3 < c.length; k += 4) c[k + 1] = -c[k + 1] - 1;   // la case j vers le nord devient la case −j−1 vers le sud
    var ch = []; for (k = 0; k + 3 < j.chemin.length; k += 4) ch.push([j.chemin[k] / 10, -j.chemin[k + 1] / 10, j.chemin[k + 2] / 10]);
    return { pts: pts, libre: { pas: Math.round(j.libre.pas * 100), dz: Math.round(j.libre.dz * 100), z0: j.libre.z0 * 100, c: c }, chemin: ch, sorte: j.sorte, pas: j.pas };
  }
  function lirePoints(sc, Photos) { var t = ""; try { t = Photos.texte(sc.nuage.nom); } catch (e) { } return t ? decoder(t) : null; }

  // ------------------------------------------------------------ une pièce -> un scan au format habituel
  function croise(a, b) { var d = a.nx * b.ny - a.ny * b.nx; return Math.abs(d) < 0.15 ? null : [(a.r * b.ny - b.r * a.ny) / d, (a.nx * b.r - b.nx * a.r) / d]; }
  // De quel côté de la ligne est la pièce, le long de ce côté ? (+1 : vers sa normale)
  function coteDe(coins, i, l) {
    var a = coins[i], b = coins[(i + 1) % coins.length], X = (a[0] + b[0]) / 2, Y = (a[1] + b[1]) / 2;
    return Ba().dansPoly(coins, X + l.nx * 4, Y + l.ny * 4) ? 1 : -1;
  }
  // Un contour dont chaque côté glisse de d(ligne, numéro, sens) le long de sa normale (vers la pièce si positif).
  function glisser(R, lignes, d) {
    var n = R.coins.length, L = R.lignes.map(function (il, i) {
      var l = lignes[il]; if (!l) { var a = R.coins[i], b = R.coins[(i + 1) % n], D = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / D, ny = (b[0] - a[0]) / D; return { nx: nx, ny: ny, r: a[0] * nx + a[1] * ny }; }
      var s = coteDe(R.coins, i, l); return { nx: l.nx, ny: l.ny, r: l.r + s * d(l, il, s) };
    });
    return R.coins.map(function (q, i) { var P = croise(L[(i + n - 1) % n], L[i]); return P && Math.hypot(P[0] - q[0], P[1] - q[1]) < 80 ? P : q; });
  }

  // Les photos d'une pièce : 16 au plus, une ou deux par mur, pour Claude si on le lui demande ; une du sol ; le reste sert à la vue 3D.
  function trier(photos, coins, z0) {
    var liste = photos.map(function (ph) {
      var q = JSON.parse(JSON.stringify(ph)); q.p = [ph.p[0], ph.p[1], r5(ph.p[2] - z0 / 100)];
      var o = [q.p[0] * 100, -q.p[1] * 100], d = [q.av[0], -q.av[1]], h = Math.hypot(d[0], d[1]) || 1e-6, m = -1, bt = 1e9, cs = 0; d = [d[0] / h, d[1] / h];
      coins.forEach(function (a, i) {
        var b = coins[(i + 1) % coins.length], ex = b[0] - a[0], ey = b[1] - a[1], det = d[0] * -ey + d[1] * ex; if (Math.abs(det) < 1e-6) return;
        var bx = a[0] - o[0], by = a[1] - o[1], t = (bx * -ey + by * ex) / det, u = (d[0] * by - d[1] * bx) / det;
        if (t > 0 && u >= 0 && u <= 1 && t < bt) { bt = t; m = i; cs = Math.abs(d[0] * ey - d[1] * ex) / Math.hypot(ex, ey); }
      });
      return { ph: q, haut: Math.asin(Math.max(-1, Math.min(1, q.av[2]))) * 180 / Math.PI, m: m, t: bt, cs: cs };
    });
    var murs = [], sol = null, vus = {};
    liste.filter(function (x) { return x.haut < -35; }).sort(function (a, b) { return a.haut - b.haut; }).slice(0, 1).forEach(function (x) { sol = x; });
    var bons = liste.filter(function (x) { return x !== sol && Math.abs(x.haut) < 25 && x.m >= 0 && x.t > 90 && x.cs > 0.5; }).sort(function (a, b) { return b.cs * Math.min(b.t, 300) - a.cs * Math.min(a.t, 300); });
    [1, 2, 3].forEach(function (k) { bons.forEach(function (x) { if (murs.length < 16 && murs.indexOf(x) < 0 && (vus[x.m] || 0) < k) { vus[x.m] = (vus[x.m] || 0) + 1; murs.push(x); } }); });
    var ph = function (x) { return x.ph; };
    return { photos: murs.map(ph), sol: sol ? sol.ph : null, plus: liste.filter(function (x) { return x !== sol && murs.indexOf(x) < 0; }).map(ph) };
  }

  // Le nuage d'une pièce : ses points et ses cases libres, hauteurs comptées depuis son sol ; le format que lit etat.js.
  function decouperNuage(D, coins, z0, H) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, M = 60; coins.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    x0 -= M; y0 -= M; x1 += M; y1 += M;
    var p = [], n = D.pts.length >> 2, P = D.pts, c = [], k;
    for (k = 0; k < n; k++) { var x = P[k * 4], y = P[k * 4 + 1], z = P[k * 4 + 2] - z0; if (x < x0 || x > x1 || y < y0 || y > y1 || z < -30 || z > H + 30) continue; p.push(Math.round(x * 10), Math.round(-y * 10), Math.round(z * 10), Math.round(P[k * 4 + 3])); }
    var L = D.libre; for (k = 0; k + 3 < L.c.length; k += 4) { var X = L.c[k] * L.pas, Y = L.c[k + 1] * L.pas; if (X < x0 || X > x1 || Y < y0 || Y > y1) continue; c.push(L.c[k], -L.c[k + 1] - 1, L.c[k + 2], L.c[k + 3]); }
    return { v: 2, pas: D.pas, sorte: D.sorte, n: p.length >> 2, p: p, libre: { pas: L.pas / 100, dz: L.dz / 100, z0: r5((L.z0 - z0) / 100), c: c } };
  }

  // Le scan d'une pièce : contour (cm, repère décodé), ouvertures, photos prises dedans. nom : le fichier de ses points.
  function fabriquer(sc, D, R, photos, z0, H, mesuree, nom, Photos) {
    var N = decouperNuage(D, R.coins, z0, H), T = trier(photos, R.coins, z0);
    var ok = false; try { ok = Photos.garderTexte(nom, JSON.stringify(N)); } catch (e) { }
    var s = { v: 3, ar: true, marche: true, date: sc.date, pertes: sc.pertes || 0, coins: R.coins.map(function (q) { return [r5(q[0] / 100), r5(-q[1] / 100)]; }), photos: T.photos };
    if (mesuree) s.hauteur = r5(H / 100);
    if (T.sol) s.sol = T.sol; if (T.plus.length) s.plus = T.plus;
    s.ouvertures = (R.ouvertures || []).map(function (o) { return { c: [r5(o.P[0] / 100), r5(-o.P[1] / 100)], cote: o.cote, x0: Math.round(o.x0), larg: Math.round(o.larg), type: o.type, allege: o.allege || 0, haut: o.haut || 0 }; });
    if (ok !== false) s.nuage = { nom: nom, n: N.n, sorte: D.sorte, pas: D.pas };
    return s;
  }

  // Une pièce scannée seule. Rend le scan prêt à ranger, ou { erreur }.
  function pieceSeule(sc, Photos) {
    var D = lirePoints(sc, Photos); if (!D) return { erreur: "Les mesures du scan n'ont pas pu être lues." };
    var R = null; try { R = Ba().piece(D.pts, D.libre, D.chemin); } catch (e) { if (window.console) console.error(e); }
    if (sc.murs && sc.murs.length) { R = window.Contour.seule(R, sc.murs, D); if (R.erreur) return R; }   // les murs touchés font foi
    if (!R) return { erreur: "Je n'ai pas retrouvé les murs de la pièce dans ce scan : fais le tour plus lentement, en filmant chaque mur du sol au plafond, ou marque les coins toi-même." };
    var s = fabriquer(sc, D, R, sc.photos || [], R.z, R.H, R.hauteurMesuree, sc.nuage.nom, Photos);
    if (sc.murs) s.murs = sc.murs;   // les touches d'origine : on pourra refaire le contour sans rescanner
    return s;
  }

  // ------------------------------------------------------------ tout le logement
  var EP_EXT = 30, EP_INT = 7;
  // Une ligne vue d'un seul côté : le mur est derrière, d'épaisseur inconnue. Vue des deux : son axe est au milieu.
  function lignesDe(N) {
    var c = {}; N.pieces.forEach(function (R) { R.lignes.forEach(function (il, i) { if (il >= 0) { var s = coteDe(R.coins, i, N.lignes[il]); c[il] = c[il] || {}; c[il][s] = true; } }); });
    return N.lignes.map(function (l, il) { var q = c[il] || {}, deux = !!(q[1] && q[-1]); return { deux: deux || l.ep > 0, ep: l.ep > 0 ? Math.max(5, Math.round(l.ep)) : deux ? EP_INT : EP_EXT, mesuree: l.ep > 0 }; });
  }
  function axes(N, S) { return N.pieces.map(function (R) { return glisser(R, N.lignes, function (l, il) { return S[il].deux ? 0 : -S[il].ep / 2; }); }); }
  function dedans(N, S, R) { return glisser(R, N.lignes, function (l, il) { return S[il].deux ? S[il].ep / 2 : 0; }); }

  function mettre(o, P) { var c = Math.cos(o.a), s = Math.sin(o.a); return [c * P[0] - s * P[1] + o.tx, s * P[0] + c * P[1] + o.ty]; }
  function airePoly(c) { return Math.abs(Ba().aire(c)); }
  function part(A, B) {   // part de A couverte par B
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, n = 0, v = 0; A.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    var p = Math.max(6, Math.min(x1 - x0, y1 - y0) / 14); for (var y = y0 + p / 2; y < y1; y += p) for (var x = x0 + p / 2; x < x1; x += p) if (Ba().dansPoly(A, x, y)) { n++; if (Ba().dansPoly(B, x, y)) v++; }
    return n ? v / n : 0;
  }

  /**
   * Lit le scan de tout le logement et le pose sur le plan. nCur : le niveau où la marche a commencé.
   * Rend { niveaux: [{ N, S, axes, dedans, id (niveau du plan) ou null, ordre }], pose, cale (posé sur un plan existant ?),
   * trouvees, absentes, nouvelles, escaliers, D, sc } ou { erreur }.
   */
  function logement(sc, Photos, l, nCur) {
    var D = lirePoints(sc, Photos); if (!D) return { erreur: "Les mesures du scan n'ont pas pu être lues." };
    var G = null; try { G = Ba().logement(D.pts, D.libre, D.chemin); } catch (e) { if (window.console) console.error(e); }
    if (sc.murs && sc.murs.length) { G = window.Contour.logement(G, sc.murs, D); if (G.erreur) return G; }   // les murs touchés font foi
    if (!G || !G.niveaux.length || !G.niveaux.some(function (n) { return n.pieces.length; })) return { erreur: "Je n'ai retrouvé aucune pièce dans ce scan. Marche plus lentement, entre dans chaque pièce, et filme les murs du sol au plafond." };
    return poserLogement(sc, D, G, l, nCur);
  }
  function poserLogement(sc, D, G, l, nCur) {
    var M = window.Maison, B = l.bati, z0 = D.chemin[0][2] - 145, i0 = 0;
    G.niveaux.forEach(function (n, i) { if (Math.abs(n.z - z0) < Math.abs(G.niveaux[i0].z - z0)) i0 = i; });
    var ns = B ? M.niveaux(B) : [], ic = Math.max(0, ns.map(function (n) { return n.id; }).indexOf(nCur));
    var P = { sc: sc, D: D, G: G, depart: i0, niveaux: G.niveaux.map(function (N, i) { var S = lignesDe(N), x = ns[ic + i - i0]; return { N: N, S: S, axes: axes(N, S), dedans: N.pieces.map(function (R) { return dedans(N, S, R); }), id: x ? x.id : null, ordre: (ns[ic] ? ns[ic].ordre : 0) + i - i0 }; }), escaliers: G.escaliers || [] };
    // la pose : sur les pièces déjà dessinées du même niveau
    var anciennes = l.pieces.filter(function (p) { return p.derive && p.type !== "exterieur" && p.coins && p.coins.length >= 3; }), cand = null;
    P.niveaux.forEach(function (x) {
      var Q = anciennes.filter(function (p) { return p.n === x.id; }).map(function (p) { return p.coins.map(function (c) { return [c.x, c.y]; }); }); if (!Q.length || !x.dedans.length) return;
      var r = Sc().recaler(x.dedans, Q)[0]; if (r && (!cand || r.ecart < cand.ecart)) cand = r;
    });
    P.cale = !!(cand && cand.ecart < 40);
    if (P.cale) P.pose = { a: cand.a, tx: cand.tx, ty: cand.ty };
    else {   // rien à quoi se caler : le mur le plus long à l'horizontale, le coin en haut à gauche à 1 m de l'origine
      var long = null; P.niveaux.forEach(function (x) { x.N.pieces.forEach(function (R) { R.coins.forEach(function (q, i) { var r = R.coins[(i + 1) % R.coins.length], L = Math.hypot(r[0] - q[0], r[1] - q[1]); if (!long || L > long.L) long = { L: L, ux: r[0] - q[0], uy: r[1] - q[1] }; }); }); });
      var a = -Math.atan2(long.uy, long.ux); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI;
      var o = { a: a, tx: 0, ty: 0 }, x0 = Infinity, y0 = Infinity; P.niveaux.forEach(function (x) { x.axes.forEach(function (c) { c.forEach(function (q) { var m = mettre(o, q); x0 = Math.min(x0, m[0]); y0 = Math.min(y0, m[1]); }); }); });
      P.pose = { a: a, tx: 100 - x0, ty: 100 - y0 };
    }
    // quelle pièce du plan est quelle pièce mesurée ? Sans assez de ressemblance, ce n'est pas le même logement (ou un
    // plan trop loin de la réalité) : mieux vaut le dire que mélanger les pièces.
    function reconnaitre() {
      P.trouvees = []; P.absentes = []; P.nouvelles = 0; var som = 0;
      P.niveaux.forEach(function (x) {
        x.fiche = x.N.pieces.map(function () { return null; });
        var ps = anciennes.filter(function (p) { return p.n === x.id; }), T = x.dedans.map(function (c) { return c.map(function (q) { return mettre(P.pose, q); }); });
        if (P.cale) ps.forEach(function (p) {
          var c = p.coins.map(function (q) { return [q.x, q.y]; }), m = -1, mv = 0.4; T.forEach(function (t, i) { var v = Math.min(part(c, t), part(t, c)); if (v > mv) { mv = v; m = i; } });
          if (m >= 0 && (!x.fiche[m] || x.fiche[m].v < mv)) { if (x.fiche[m]) P.absentes.push(x.fiche[m].p); x.fiche[m] = { p: p, v: mv }; } else P.absentes.push(p);
        }); else P.absentes = P.absentes.concat(ps);
        x.fiche.forEach(function (f) { if (f) { P.trouvees.push(f.p); som += f.v; } else P.nouvelles++; });
      });
      return som;
    }
    var som = reconnaitre(), nP = P.trouvees.length + P.absentes.length, nM = P.trouvees.length + P.nouvelles;
    if (P.cale && !(P.trouvees.length >= 0.5 * Math.min(nP, nM) && som / P.trouvees.length >= 0.6)) { P.cale = false; reconnaitre(); }
    P.surface = 0; P.nPieces = 0; P.niveaux.forEach(function (x) { x.dedans.forEach(function (c) { P.surface += airePoly(c); P.nPieces++; }); });
    return P;
  }

  // Remplacer le plan des niveaux scannés par ce qui a été mesuré (à appeler dans une modification annulable).
  function construire(P, l) {
    var M = window.Maison, B = l.bati, ids = [], refaits = P.niveaux.filter(function (x) { return x.N.pieces.length && x.id; }).map(function (x) { return x.id; });
    // sur les niveaux refaits, seules les pièces reconnues gardent leur fiche ; les autres restent dans la version d'avant
    var hors = function (p) { return refaits.indexOf(p.n) >= 0 && P.trouvees.indexOf(p) < 0; };
    l.pieces = l.pieces.filter(function (p) { return !(p.derive && hors(p)); });
    B.orphelines = (B.orphelines || []).filter(function (p) { return !hors(p); });
    if (!P.cale) B.elements = B.elements.filter(function (e) { return refaits.indexOf(e.n) < 0; });
    // un étage traversé sans être mesuré existe quand même : créé vide s'il manque, il garde celui du dessus à sa hauteur
    var vus = [P.depart || 0]; P.niveaux.forEach(function (x, i) { if (x.N.pieces.length) vus.push(i); });
    var bas0 = Math.min.apply(null, vus), haut0 = Math.max.apply(null, vus);
    P.niveaux.forEach(function (x, i) {
      if (!x.N.pieces.length) { if (!x.id && i >= bas0 && i <= haut0) x.id = M.ajouterNiveau(B, { ordre: x.ordre }).id; return; }
      var N = x.id && M.niveau(B, x.id);
      if (!N) { N = M.ajouterNiveau(B, { ordre: x.ordre }); x.id = N.id; }
      else {
        B.murs.filter(function (m) { return m.n === N.id; }).forEach(function (m) { M.supprimerMur(B, m.id); });
        B.noeuds = B.noeuds.filter(function (q) { return q.n !== N.id; });
      }
      ids.push(N.id);
      if (x.N.hauteurMesuree) { N.hsp = Math.round(x.N.H); delete N.hspDefaut; }
      murs(P, x, B, N.id); M.normaliser(B, N.id); debris(P, x, B, N.id); ouvertures(P, x, B, N.id);
      // la graine de chaque fiche reconnue suit sa pièce : elle garde son nom, ses équipements, ses meubles
      x.fiche.forEach(function (f, i) { if (!f) return; var q = M.pointInterieur(x.dedans[i].map(function (w) { var m = mettre(P.pose, w); return { x: m[0], y: m[1] }; })); if (q) f.p.graine = q; });
    });
    P.niveaux.forEach(function (x, i) { var y = P.niveaux[i + 1]; if (!y || !y.id) return; var N = M.niveau(B, y.id), e = Math.round(y.N.z - x.N.z - x.N.H); if (N && x.N.hauteurMesuree && e >= 8 && e <= 60) N.plancher = e; });
    P.escaliers.forEach(function (e) {
      var bas = P.niveaux[e.du], haut = P.niveaux[e.du + 1]; if (!bas || !haut || !bas.id || !haut.id) return;
      B.elements = B.elements.filter(function (q) { return !(q.n === bas.id && q.type === "escalier" && q.src === "scan"); });
      if (B.elements.some(function (q) { return q.n === bas.id && q.type === "escalier"; })) return;   // celui du plan reste
      var c = mettre(P.pose, [e.x, e.y]);
      B.elements.push({ id: M.id("e"), n: bas.id, type: "escalier", x: Math.round(c[0]), y: Math.round(c[1]), w: Math.round(e.w), d: Math.round(e.d), a: Math.round((e.a + P.pose.a * 180 / Math.PI + 720) % 360), vers: haut.id, src: "scan", conf: "estimee" });
      var e1 = B.elements[B.elements.length - 1];   // on est monté par là : le plancher du dessus est donc ouvert
      if (!B.elements.some(function (q) { return q.n === haut.id && q.type === "tremie" && Math.hypot(q.x - e1.x, q.y - e1.y) < 150; }))
        B.elements.push({ id: M.id("e"), n: haut.id, type: "tremie", x: e1.x, y: e1.y, w: e1.w + 10, d: e1.d, a: e1.a, src: "scan", escalier: e1.id });
    });
    B.echelle = B.echelle || {}; B.echelle.approx = false;
    M.deriver(l);
    return ids;
  }
  function murs(P, x, B, n) {
    var M = window.Maison, par = {};
    x.N.pieces.forEach(function (R, ir) {
      var c = x.axes[ir].map(function (q) { return mettre(P.pose, q); });
      c.forEach(function (a, i) { var il = R.lignes[i], cle = il >= 0 ? il : "b" + ir + "-" + i; (par[cle] = par[cle] || []).push({ a: a, b: c[(i + 1) % c.length], ir: ir, i: i, il: il }); });
    });
    Object.keys(par).forEach(function (cle) {
      var L = par[cle], long = L.slice().sort(function (u, v) { return Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1]) - Math.hypot(u.b[0] - u.a[0], u.b[1] - u.a[1]); })[0];
      var D = Math.hypot(long.b[0] - long.a[0], long.b[1] - long.a[1]); if (D < 1) return;
      var ux = (long.b[0] - long.a[0]) / D, uy = (long.b[1] - long.a[1]) / D, t = function (q) { return (q[0] - long.a[0]) * ux + (q[1] - long.a[1]) * uy; }, bornes = [];
      L.forEach(function (e) { e.t0 = Math.min(t(e.a), t(e.b)); e.t1 = Math.max(t(e.a), t(e.b)); [e.a, e.b].forEach(function (q) { if (!bornes.some(function (w) { return Math.abs(w.t - t(q)) < 4; })) bornes.push({ t: t(q), q: q }); }); });
      bornes.sort(function (u, v) { return u.t - v.t; });
      for (var k = 0; k + 1 < bornes.length; k++) {
        var m = (bornes[k].t + bornes[k + 1].t) / 2, ici = L.filter(function (e) { return m > e.t0 && m < e.t1; }); if (!ici.length) continue;
        var il = ici[0].il, S = il >= 0 ? x.S[il] : { ep: EP_EXT }, deux = ici.length > 1, vu = il >= 0 ? soutien(x.N, il, P.pose, bornes[k].q, bornes[k + 1].q) : 0;
        var na = M.noeudEn(B, n, bornes[k].q[0], bornes[k].q[1], 5), nb = M.noeudEn(B, n, bornes[k + 1].q[0], bornes[k + 1].q[1], 5);
        // le caractère porteur n'est jamais déduit : il reste « inconnu »
        var w = M.ajouterMur(B, n, na, nb, { sorte: deux ? (vu < 0.3 ? "limite" : "cloison") : "exterieur", ep: deux && vu < 0.3 ? 0 : S.ep, src: "scan", epInconnue: !S.mesuree });
        if (w && vu < 0.5) w.conf = "incertaine";
      }
    });
  }
  // Deux pièces mesurées voisines posent chacune leur bord : quand ils ne tombent pas exactement l'un sur l'autre, il
  // reste entre eux un espace fermé de quelques dizaines de cm² que le plan prendrait pour une pièce (et la 3D pour
  // une fente). Un espace fermé qui ne contient aucune pièce mesurée et qui est petit (moins de 1,5 m²) n'en est pas
  // une : on retire le mur qui le sépare de sa plus grande voisine, il en fait partie.
  function debris(P, x, B, n) {
    var M = window.Maison, cles = x.dedans.map(function (c) { return M.pointInterieur(c.map(function (w) { var m = mettre(P.pose, w); return { x: m[0], y: m[1] }; })); }).filter(Boolean);
    for (var tour = 0; tour < 12; tour++) {
      var F = M.faces(B, n), fait = false;
      F.toutes.some(function (f) {
        if (f.aire <= 500 || f.aire >= 15000 || cles.some(function (q) { return M.dedansPts(f.pts, q.x, q.y); })) return false;
        var mieux = null;
        f.tour.forEach(function (h) { var v = F.toutes[h.autre]; if (!v || v === f || v.aire <= 0 || h.m.src !== "scan") return; var L = M.geo(B, h.m).L; if (!mieux || v.aire > mieux.aire || (v.aire === mieux.aire && L > mieux.L)) mieux = { aire: v.aire, L: L, m: h.m }; });
        if (!mieux) return false;
        M.supprimerMur(B, mieux.m.id); M.normaliser(B, n); fait = true; return true;
      });
      if (!fait) break;
    }
  }
  function soutien(N, il, pose, a, b) {   // part du morceau où un mur a vraiment été mesuré (ou une porte fermée par le calcul)
    if (!N.detail) return 1;   // un mur touché avec le téléphone : mesuré sur toute sa longueur
    var l = N.lignes[il], c = Math.cos(pose.a), s = Math.sin(pose.a), inv = function (q) { var x = q[0] - pose.tx, y = q[1] - pose.ty; return [c * x + s * y, -s * x + c * y]; };
    var A = inv(a), Bq = inv(b), t0 = A[0] * l.ux + A[1] * l.uy, t1 = Bq[0] * l.ux + Bq[1] * l.uy, P = N.detail.profils[il], m = N.detail.fermes[il].mur, n = 0, v = 0;
    for (var k = Math.floor((Math.min(t0, t1) - P.t0) / Ba().G); k < (Math.max(t0, t1) - P.t0) / Ba().G; k++) if (k >= 0 && k < P.n) { n++; v += m[k]; }
    return n ? v / n : 0;
  }
  var LARGEURS = [63, 73, 83, 93];
  function ouvertures(P, x, B, n) {
    var M = window.Maison, faites = [];
    x.N.pieces.forEach(function (R) {
      R.ouvertures.forEach(function (o) {
        var C = mettre(P.pose, o.P); if (faites.some(function (q) { return Math.hypot(q[0] - C[0], q[1] - C[1]) < 45; })) return;
        var best = null; B.murs.forEach(function (m) { if (m.n !== n || m.sorte === "limite") return; var g = M.geo(B, m), t = (C[0] - g.a.x) * g.ux + (C[1] - g.a.y) * g.uy, d = Math.abs((C[0] - g.a.x) * g.nx + (C[1] - g.a.y) * g.ny); if (t < 0 || t > g.L || d > 30) return; if (!best || d < best.d) best = { d: d, m: m, g: g, t: t }; });
        if (!best) return; faites.push(C);
        var type = o.type, larg = Math.round(o.larg), dehors = best.m.sorte === "exterieur", T;
        if (type === "porte") { var st = LARGEURS.filter(function (v) { return Math.abs(v - larg) <= 6; }).sort(function (a, b) { return Math.abs(a - larg) - Math.abs(b - larg); })[0]; if (st) larg = st; if (dehors && larg >= 190) type = "baie"; else if (dehors && larg >= 105) type = "porte-fenetre"; else if (larg > 105) type = "passage"; }
        T = M.TYPES_OUVERTURE[type]; larg = Math.min(larg, best.g.L - 4); if (larg < 40) return;
        var all = type === "fenetre" ? o.allege || T.allege : 0, ht = o.haut ? Math.max(40, o.haut - all) : T.haut; if (type === "porte" && Math.abs(ht - 204) <= 14) ht = 204;
        B.ouvertures.push({ id: M.id("o"), mur: best.m.id, type: type, pos: Math.round(Math.max(2, Math.min(best.g.L - larg - 2, best.t - larg / 2))), larg: Math.round(larg), haut: Math.round(ht), allege: Math.round(all), cote: 1, charniere: 0, src: "scan", conf: "estimee" });
      });
    });
  }

  // Ranger dans chaque pièce du plan ce que le scan en a vu : son contour, ses photos, ses points. Rend [{ id, ok, prof }].
  // La pièce d'une photo : celle qu'elle regarde. On suit son axe de visée, à l'horizontale, jusqu'au premier mur mesuré
  // (4 m au plus) : une photo prise sur un seuil vers la pièce voisine, ou d'un endroit que le plan n'a pas gardé (un
  // recoin, un passage), va à la pièce qu'elle montre ; sans cela, on la projetait sur les murs de la pièce d'où elle
  // était prise (images fantômes), ou elle n'allait nulle part.
  function piecesDesPhotos(P, x) {
    var B = Ba(), M = x.N.carte, Rs = x.N.pieces, de = {}, aussi = {};
    function ou(X, Y) { for (var i = 0; i < Rs.length; i++) if (B.dansPoly(Rs[i].coins, X, Y)) return i; return -1; }
    function plein(X, Y) { if (!M) return false; var i = Math.floor((X - M.x0) / B.G), j = Math.floor((Y - M.y0) / B.G); return i >= 0 && j >= 0 && i < M.nx && j < M.ny && B.nPlein(M, i + j * M.nx) >= 3; }
    (P.sc.photos || []).forEach(function (f) {
      var z = f.p[2] * 100 - x.N.z; if (!(z > 40 && z < x.N.H)) return;
      var X = f.p[0] * 100, Y = -f.p[1] * 100, ici = ou(X, Y), av = f.av || [0, 0, 0], h = Math.hypot(av[0], av[1]), n = {};
      if (h > 0.3) for (var d = 20; d <= 400; d += 5) {
        var qx = X + av[0] / h * d, qy = Y - av[1] / h * d; if (d > 40 && plein(qx, qy)) break;
        var k = ou(qx, qy); if (k >= 0) n[k] = (n[k] || 0) + 5;
      }
      var vue = -1; Object.keys(n).forEach(function (k) { if (vue < 0 || n[k] > n[vue]) vue = +k; });
      if (vue >= 0 && vue !== ici && n[vue] >= 80) aussi[f.nom] = vue;   // elle sert aussi à la pièce qu'elle montre
      if (ici >= 0 && (vue < 0 || vue === ici || n[vue] < 2 * (n[ici] || 0) || n[vue] < 80)) de[f.nom] = ici;
      else if (vue >= 0 && n[vue] >= 40) de[f.nom] = vue;
      else if (ici >= 0) de[f.nom] = ici;
      else {   // ni dedans ni rien devant : la plus proche, à 1 m au plus
        var mieux = -1, dm = 100; Rs.forEach(function (R, i) { R.coins.forEach(function (a, k) { var b = R.coins[(k + 1) % R.coins.length], dd = distSeg(X, Y, a, b); if (dd < dm) { dm = dd; mieux = i; } }); });
        if (mieux >= 0) de[f.nom] = mieux;
      }
      if (aussi[f.nom] === de[f.nom]) delete aussi[f.nom];
    });
    de.aussi = aussi;
    return de;
  }
  function distSeg(X, Y, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((X - a[0]) * dx + (Y - a[1]) * dy) / L)) : 0; return Math.hypot(X - a[0] - t * dx, Y - a[1] - t * dy); }
  function ranger(P, l, Photos) {
    var res = [], pris = {};
    P.niveaux.forEach(function (x) {
      var ps = l.pieces.filter(function (p) { return p.derive && p.n === x.id && p.type !== "exterieur" && p.coins && p.coins.length >= 3; }), de = piecesDesPhotos(P, x);
      x.N.pieces.forEach(function (R, i) {
        var c = x.dedans[i], t = c.map(function (q) { return mettre(P.pose, q); }), p = null, mv = 0.4;
        ps.forEach(function (q) { var k = q.coins.map(function (w) { return [w.x, w.y]; }), v = (part(k, t) + part(t, k)) / 2; if (v > mv) { mv = v; p = q; } });
        if (!p) return; ps.splice(ps.indexOf(p), 1);
        var ph = (P.sc.photos || []).filter(function (f) { return de[f.nom] === i || de.aussi[f.nom] === i; });
        ph.forEach(function (f) { pris[f.nom] = true; });   // même prêtée par la pièce d'à côté : son carnet la cite
        var court = String(p.id).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16), nom = "scan-" + court + "-" + Math.floor((P.sc.date || Date.now()) / 1000).toString(36) + "l-nuage";
        var s = fabriquer(P.sc, P.D, { coins: c, ouvertures: R.ouvertures }, ph, x.N.z, x.N.H, x.N.hauteurMesuree, nom, Photos);
        s.cale = { a: P.pose.a, tx: P.pose.tx, ty: P.pose.ty };
        var pose = null, rate = false; try { pose = Sc().ranger(p, s, Photos, 0); } catch (e) { rate = true; if (window.console) console.error(e); }
        res.push({ id: p.id, rate: rate, ok: !!(pose && pose.ok), prof: s.nuage ? s.nuage.sorte : "", photos: ph.length });
      });
    });
    res.libres = (P.sc.photos || []).map(function (f) { return f.nom; }).filter(function (n) { return !pris[n]; });
    return res;
  }

  window.Marche = { decoder: decoder, pieceSeule: pieceSeule, logement: logement, poserLogement: poserLogement, construire: construire, ranger: ranger, mettre: mettre };
})();
