/*
 * Les objets posés dans une pièce scannée (0.94) : les retrouver dans les points mesurés, leur donner un nom, et les
 * montrer en vrai volume dans la vue « En l'état », au lieu de les laisser peints à plat sur un mur ou le sol.
 *
 *  - trouver : sans IA. Ce qui dépasse des murs et du sol est découpé en panneaux appuyés, pièces longues (poutre, tube),
 *    couronnes au sol et volumes. La place, la taille et l'inclinaison viennent de la mesure ; le nom est une
 *    supposition (conf « basse »), que la personne peut corriger.
 *  - lire : avec « Générer » (Claude a entouré et nommé les objets sur les photos). Le cadre dit quels points mesurés
 *    sont l'objet ; la place et la taille viennent toujours de la mesure, pas de Claude.
 *  - construire : le modèle 3D. D'abord celui de la bibliothèque Blender (3d/biblio/<id>.js), ou un meuble du
 *    catalogue ; tant qu'il manque, une forme simple. Un volume non reconnu garde sa forme mesurée, lissée.
 *
 * Unités : cm, repère de la pièce (x à droite, y vers le bas, z vers le haut).
 * Un objet : { id, type, nom, forme, x, y, z (milieu du pied), w, d, h (largeur, épaisseur, hauteur), a (degrés : l'arrière
 *   regarde vers (sin a, −cos a)), haut ([x, y, z] : l'axe de l'objet s'il est penché), couleur, conf, src }
 *   + pour une forme mesurée : { o, n, pas, v (cases pleines), c (couleurs) }.
 */
"use strict";
(function () {
  // src : « b » modèle Blender 3d/biblio, « m » meuble du catalogue, « f » forme simple seulement.
  // modele : fichier de 3d/biblio quand ce n'est pas l'identifiant (le modèle de l'icône est de biais, avec ses accessoires).
  // cotes : largeur, épaisseur, hauteur d'usage (cm). etire : les cotes mesurées commandent (sinon ± 25 % autour des cotes).
  var CATALOGUE = {
    plaque_platre_debout: { nom: "Plaque de plâtre", forme: "panneau", src: "b", cotes: [120, 1.3, 100], etire: true, couleur: "#A8967E" },
    panneau_osb: { nom: "Panneau OSB", forme: "panneau", src: "b", cotes: [40, 1.8, 125], etire: true, couleur: "#C79A5B" },
    poutre_ancienne: { nom: "Poutre en bois", forme: "long", src: "b", cotes: [20, 8, 260], etire: true, couleur: "#6E6355" },
    planches: { nom: "Planches", forme: "long", src: "b", modele: "planches_scan", cotes: [15, 5, 200], couleur: "#C9A878" },
    profiles_botte: { nom: "Profilés métalliques", forme: "long", src: "b", cotes: [10, 6, 250], etire: true, couleur: "#A9B0B6", matiere: "acier" },
    perche_laser: { nom: "Perche de laser", forme: "long", src: "b", cotes: [12, 12, 260], couleur: "#1F2F5A", matiere: "acier" },
    regle: { nom: "Règle de maçon", forme: "long", src: "b", modele: "regle_scan", cotes: [10, 2, 200], couleur: "#C9CCD0", matiere: "acier" },
    balai_chantier: { nom: "Balai", forme: "long", src: "b", modele: "balai_chantier_scan", cotes: [40, 12, 135], couleur: "#4A6FA5" },
    porte_panneaux_losange: { nom: "Porte ancienne", forme: "panneau", src: "b", cotes: [83, 4, 204], couleur: "#4B3524" },
    porte_entree_vitree: { nom: "Porte d'entrée vitrée", forme: "panneau", src: "b", cotes: [90, 6, 215], couleur: "#8A5A2E" },
    gaine_couronne: { nom: "Couronne de gaine", forme: "couronne", src: "b", cotes: [75, 75, 22], couleur: "#1F4FD0" },
    rallonge_enroulee: { nom: "Rallonge électrique", forme: "couronne", src: "b", cotes: [45, 40, 6], couleur: "#E8E6E0" },
    tamis_macon: { nom: "Tamis de maçon", forme: "tamis", src: "b", cotes: [40, 40, 9], couleur: "#B3261E" },
    seau: { nom: "Seau", forme: "cuve", src: "b", cotes: [32, 32, 30], couleur: "#2B2B2B" },
    poubelle_chantier: { nom: "Poubelle de chantier", forme: "cuve", src: "b", cotes: [56, 52, 56], couleur: "#26282A" },
    sac_poubelle: { nom: "Sac-poubelle", forme: "sac", src: "b", cotes: [48, 42, 38], couleur: "#17181A" },
    sac_dechets: { nom: "Sac à gravats", forme: "sac", src: "b", cotes: [55, 45, 70], couleur: "#D8D8D4" },
    carton_haut: { nom: "Carton d'emballage", forme: "boite", src: "b", cotes: [40, 35, 125], etire: true, couleur: "#B58A5A" },
    carton: { nom: "Carton", forme: "boite", src: "f", cotes: [40, 30, 30], etire: true, couleur: "#B58A5A" },
    caisse_outils: { nom: "Caisse à outils", forme: "boite", src: "f", cotes: [50, 28, 28], etire: true, couleur: "#3A3F45", matiere: "plastique" },
    rouleau_isolant: { nom: "Rouleau d'isolant", forme: "rouleau", src: "b", cotes: [120, 48, 48], couleur: "#D9D9D2" },
    escabeau: { nom: "Escabeau", forme: "echelle", src: "b", modele: "escabeau_scan", cotes: [50, 90, 160], couleur: "#C2C6CA", matiere: "acier" },
    echelle_double: { nom: "Échelle double", forme: "echelle", src: "b", cotes: [65, 130, 210], couleur: "#C2C6CA", matiere: "acier" },
    brouette: { nom: "Brouette", forme: "boite", src: "b", modele: "brouette_scan", cotes: [65, 140, 60], couleur: "#3C6E47" },
    aquarium_couvercle: { nom: "Aquarium", forme: "boite", src: "b", cotes: [120, 40, 55], couleur: "#9FB7BD" },
    cheminee_simple: { nom: "Cheminée", forme: "boite", src: "b", cotes: [150, 45, 100], etire: true, couleur: "#D9D4C8" },
    perceuse_percussion: { nom: "Perforateur", forme: "boite", src: "b", modele: "perceuse_percussion_scan", cotes: [32, 9, 24], couleur: "#9C2B22", matiere: "plastique" },
    souffleur_feuilles: { nom: "Souffleur à feuilles", forme: "boite", src: "b", cotes: [90, 20, 30], couleur: "#B3261E", matiere: "plastique" },
    outil_electrique: { nom: "Outil électrique", forme: "mesuree", src: "f", cotes: [35, 25, 25], etire: true, couleur: "#9C2B22", matiere: "plastique" },
    metre: { nom: "Mètre", forme: "boite", src: "b", modele: "metre_scan", cotes: [8, 4, 7], couleur: "#FFC93C", matiere: "plastique" },
    ampoule_douille: { nom: "Ampoule nue", forme: "ampoule", src: "b", cotes: [10, 10, 25], couleur: "#F2F0EA", plafond: true },
    autre: { nom: "Autre objet", forme: "mesuree", src: "f", cotes: [40, 40, 40], etire: true, couleur: "#8E8A82" }
  };
  // Les meubles du catalogue de l'appli : lus à la demande (clé « meuble:<k> »).
  function meuble(type) {
    var k = type.slice(7), K = window.CatalogueMeubles || { CAT: {}, FAM: {} }, m = K.CAT[k]; if (!m) return null;
    return { nom: m.nom, forme: "boite", src: "m", cotes: [m.w || 80, m.d || 45, m.h || 80], couleur: (K.FAM[m.f] || {}).c || "#C9B79C", meuble: k };
  }
  function fiche(type) { return !type ? CATALOGUE.autre : type.indexOf("meuble:") === 0 ? meuble(type) || CATALOGUE.autre : CATALOGUE[type] || CATALOGUE.autre; }

  // ------------------------------------------------------------ outils de calcul
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function unite(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function dedans(cs, x, y) {
    var d = false;
    for (var i = 0, j = cs.length - 1; i < cs.length; j = i++) { var a = cs[i], b = cs[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; }
    return d;
  }
  function mursDe(cs) {
    return cs.map(function (A, i) {
      var B = cs[(i + 1) % cs.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-u[1], u[0]];
      if (!dedans(cs, (A[0] + B[0]) / 2 + n[0] * 3, (A[1] + B[1]) / 2 + n[1] * 3)) n = [-n[0], -n[1]];
      return { i: i, A: A, L: L, u: u, n: n };
    });
  }
  // La distance au mur le plus proche : { d, m, t (cm le long du mur) }.
  function auMur(ms, x, y) {
    var b = null;
    ms.forEach(function (m) {
      var dx = x - m.A[0], dy = y - m.A[1], t = dx * m.u[0] + dy * m.u[1], tc = Math.max(0, Math.min(m.L, t)), d = Math.hypot(dx - tc * m.u[0], dy - tc * m.u[1]);
      if (!b || d < b.d) b = { d: d, m: m, t: tc };
    });
    return b;
  }
  function hasard(g) { return function () { g = (g * 1664525 + 1013904223) >>> 0; return g / 4294967296; }; }
  function quantile(l, q) { if (!l.length) return 0; l = l.slice().sort(function (a, b) { return a - b; }); return l[Math.max(0, Math.min(l.length - 1, Math.round(q * (l.length - 1))))]; }
  // Des points -> morceaux qui se touchent (cases de « pas » cm, voisines comprises).
  function morceaux(P, pas) {
    var c = {}, res = [], vu = {};
    P.forEach(function (p) { var k = Math.floor(p[0] / pas) + "," + Math.floor(p[1] / pas) + "," + Math.floor(p[2] / pas); (c[k] = c[k] || []).push(p); });
    Object.keys(c).forEach(function (k0) {
      if (vu[k0]) return; vu[k0] = 1;
      var pile = [k0], m = [], n = 0;
      while (pile.length) {
        var k = pile.pop(), a = k.split(",").map(Number); n++; c[k].forEach(function (p) { m.push(p); });
        for (var x = -1; x <= 1; x++) for (var y = -1; y <= 1; y++) for (var z = -1; z <= 1; z++) { var v = (a[0] + x) + "," + (a[1] + y) + "," + (a[2] + z); if (c[v] && !vu[v]) { vu[v] = 1; pile.push(v); } }
      }
      m.cases = n; res.push(m);
    });
    return res.sort(function (a, b) { return b.length - a.length; });
  }

  // ------------------------------------------------------------ ajuster une forme à des points
  // Le plus petit rectangle posé au sol qui entoure les points (en écartant 3 % de points isolés de chaque côté).
  function boite(P, ms) {
    var best = null, z0 = quantile(P.map(function (p) { return p[2]; }), 0.02), z1 = quantile(P.map(function (p) { return p[2]; }), 0.98);
    for (var t = 0; t < 90; t += 3) {
      var c = Math.cos(t * Math.PI / 180), s = Math.sin(t * Math.PI / 180), U = P.map(function (p) { return p[0] * c + p[1] * s; }), V = P.map(function (p) { return -p[0] * s + p[1] * c; });
      var u0 = quantile(U, 0.03), u1 = quantile(U, 0.97), v0 = quantile(V, 0.03), v1 = quantile(V, 0.97), a = (u1 - u0 + 4) * (v1 - v0 + 4);
      if (!best || a < best.aire * 0.985) best = { aire: a, t: t, u0: u0, u1: u1, v0: v0, v1: v1, c: c, s: s };
    }
    var w = best.u1 - best.u0, d = best.v1 - best.v0, um = (best.u0 + best.u1) / 2, vm = (best.v0 + best.v1) / 2, x = um * best.c - vm * best.s, y = um * best.s + vm * best.c;
    // l'arrière : vers le mur le plus proche, parmi les quatre côtés ; la largeur est le côté le long de ce mur
    var am = auMur(ms, x, y), bm = null;
    [[best.c, best.s, d, w], [-best.c, -best.s, d, w], [-best.s, best.c, w, d], [best.s, -best.c, w, d]].forEach(function (k) {
      var v = -(k[0] * am.m.n[0] + k[1] * am.m.n[1]) + (am.d > k[3] / 2 + 40 ? (k[2] >= k[3] ? 2 : 0) : 0); if (!bm || v > bm.v) bm = { v: v, b: k };
    });
    if (z0 < 25) z0 = 0;
    return { x: x, y: y, z: z0, w: Math.max(3, bm.b[2]), d: Math.max(3, bm.b[3]), h: Math.max(3, z1 - z0), a: Math.atan2(bm.b[0], -bm.b[1]) * 180 / Math.PI, b: [bm.b[0], bm.b[1], 0], haut: null };
  }
  // Le plan debout (à 35° près) qui passe par le plus de points : { n, r, P (points du plan, d'un seul tenant) }.
  function planDebout(P, alea) {
    var best = null, N = P.length; if (N < 25) return null;
    for (var it = 0; it < 260; it++) {
      var a = P[(alea() * N) | 0], b = P[(alea() * N) | 0], c = P[(alea() * N) | 0], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      if (dot(u, u) > 8100 || dot(v, v) > 8100) continue;
      var n = croix(u, v), l = Math.sqrt(dot(n, n)); if (l < 60) continue; n = [n[0] / l, n[1] / l, n[2] / l]; if (Math.abs(n[2]) > 0.36) continue;
      var r = dot(n, a), k = 0; for (var i = 0; i < N; i++) if (Math.abs(dot(n, P[i]) - r) < 3) k++;
      if (!best || k > best.k) best = { k: k, n: n, r: r };
    }
    if (!best || best.k < 25) return null;
    var I = P.filter(function (p) { return Math.abs(dot(best.n, p) - best.r) < 3.5; }), m = morceaux(I, 8)[0];
    return m && m.length >= 25 ? { n: best.n, r: best.r, P: m } : null;
  }
  // Un morceau de plan -> panneau ou pièce longue : axes, cotes, pied.
  function plaque(pl, ms, C) {
    var P = pl.P, n = pl.n.slice(), g = [0, 0, 0]; P.forEach(function (p) { g[0] += p[0] / P.length; g[1] += p[1] / P.length; g[2] += p[2] / P.length; });
    // la face vue regarde l'intérieur de la pièce : l'arrière est vers le mur le plus proche
    var am = auMur(ms, g[0], g[1]); if (n[0] * am.m.n[0] + n[1] * am.m.n[1] < 0) n = [-n[0], -n[1], -n[2]];
    var e1 = unite([-n[1], n[0], 0]), e2 = croix(n, e1); if (e2[2] < 0) e2 = [-e2[0], -e2[1], -e2[2]];
    var A = P.map(function (p) { var q = [p[0] - g[0], p[1] - g[1], p[2] - g[2]]; return [dot(q, e1), dot(q, e2)]; }), sxx = 0, syy = 0, sxy = 0;
    A.forEach(function (q) { sxx += q[0] * q[0]; syy += q[1] * q[1]; sxy += q[0] * q[1]; });
    var t = 0.5 * Math.atan2(2 * sxy, sxx - syy), m = (sxx + syy) / 2, dl = Math.hypot((sxx - syy) / 2, sxy), rap = Math.sqrt((m + dl) / Math.max(1e-6, m - dl)), penche = 0;
    if (rap > 2.6) { penche = Math.PI / 2 - t; while (penche > Math.PI / 2) penche -= Math.PI; while (penche < -Math.PI / 2) penche += Math.PI; }   // l'axe long, compté depuis la verticale
    if (Math.abs(penche) > 1.1) penche = 0;   // couché : on garde les axes droits
    var c = Math.cos(penche), s = Math.sin(penche), X = A.map(function (q) { return q[0] * c - q[1] * s; }), Z = A.map(function (q) { return q[0] * s + q[1] * c; });
    var x0 = quantile(X, 0.03) - 1.5, x1 = quantile(X, 0.97) + 1.5, z0 = quantile(Z, 0.015) - 1.5, z1 = quantile(Z, 0.985) + 1.5;
    var ex = [e1[0] * c - e2[0] * s, e1[1] * c - e2[1] * s, e1[2] * c - e2[2] * s], ez = [e1[0] * s + e2[0] * c, e1[1] * s + e2[1] * c, e1[2] * s + e2[2] * c];
    var xm = (x0 + x1) / 2, pied = [g[0] + ex[0] * xm + ez[0] * z0, g[1] + ex[1] * xm + ez[1] * z0, g[2] + ex[2] * xm + ez[2] * z0], h = z1 - z0;
    // le bas est souvent caché par ce qui est posé devant : une pièce debout continue jusqu'au sol
    if (pied[2] < 70 && ez[2] > 0.5) { var k = pied[2] / ez[2]; pied = [pied[0] - ez[0] * k, pied[1] - ez[1] * k, 0]; h += k; }
    var w = x1 - x0, cases = {}; A.forEach(function (q) { cases[Math.floor(q[0] / 6) + "," + Math.floor(q[1] / 6)] = 1; });
    return { x: pied[0], y: pied[1], z: Math.max(0, pied[2]), w: w, h: h, n: n, ex: ex, haut: ez, b: [-n[0], -n[1], -n[2]], a: Math.atan2(-n[0], n[1]) * 180 / Math.PI, aire: Object.keys(cases).length * 36, long: h > 3.2 * w && w < 45, mur: am, g: g };
  }
  // Les points pris par une plaque (la face, les chants, ce qui est caché juste derrière).
  function dansPlaque(q, p, ep) {
    var v = [p[0] - q.x, p[1] - q.y, p[2] - q.z], x = dot(v, q.ex), z = dot(v, q.haut), y = dot(v, q.n);
    return Math.abs(x) < q.w / 2 + 6 && z > -8 && z < q.h + 6 && y < 5 && y > -ep;
  }

  // Le vrai sol sous chaque point : un sol de chantier ondule ou penche de quelques centimètres. Par case de 25 cm, la
  // hauteur la plus basse bien fournie, lissée ; rend sol(x, y) en cm (0 là où l'on ne sait pas).
  function solDe(cs, pts) {
    var C = 25, c = {}, n = pts.length >> 2, z0 = {}, k;
    for (k = 0; k < n; k++) { var z = pts[k * 4 + 2]; if (z < -15 || z > 15 || pts[k * 4 + 3] < 3) continue; var e = Math.floor(pts[k * 4] / C) + "," + Math.floor(pts[k * 4 + 1] / C); (c[e] = c[e] || []).push(z); }
    Object.keys(c).forEach(function (e) { if (c[e].length >= 8) z0[e] = quantile(c[e], 0.35); });
    function lire(i, j) {
      var l = []; for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var v = z0[(i + a) + "," + (j + b)]; if (v != null) l.push(v); }
      return l.length >= 2 ? Math.max(-8, Math.min(10, quantile(l, 0.4))) : 0;   // sous un objet posé, les voisines disent le sol
    }
    var memo = {};
    return function (x, y) { var i = Math.floor(x / C), j = Math.floor(y / C), e = i + "," + j; return e in memo ? memo[e] : (memo[e] = lire(i, j)); };
  }

  // ------------------------------------------------------------ trouver les objets dans les points
  /**
   * o : { coins, H, pts (Float32Array x, y, z, nombre), ouvertures: [{ i (mur), x0, x1 (cm depuis le premier coin) }] }
   * Rend { objets, libres (points de tous les objets, pour cacher ce qu'ils masquent), pris (par point : 1 = objet) }.
   */
  var RAS = 11;   // au ras du sol, la mesure tremble de ±9 cm (vrais scans) : plus bas, on ne sait pas si c'est un objet
  function trouver(o) {
    var cs = o.coins, H = o.H, pts = o.pts, ms = mursDe(cs), n = pts.length >> 2, P = [], pris = new Uint8Array(n), alea = hasard(7), sol = solDe(cs, pts), k;
    for (k = 0; k < n; k++) {
      var x = pts[k * 4], y = pts[k * 4 + 1], z = pts[k * 4 + 2]; if (pts[k * 4 + 3] < 3 || z > H - 12 || !dedans(cs, x, y) || z < sol(x, y) + RAS) continue;
      var am = auMur(ms, x, y); if (am.d <= 7) continue;
      P.push([x, y, z, k, am.d]);
    }
    var objets = [], refus = [];
    function garder(q, L) {
      // un « volume » de la taille d'un pan de pièce n'est pas un objet : c'est le plafond, des murs ou tout un coin de
      // chantier pris d'un bloc (un canapé fait 2 m², un lit double 3 m²). Il cachait la pièce et ses photos.
      if (q.forme === "volume" && (q.w * q.d > 40000 || Math.max(q.w, q.d) > 320)) return;
      L.forEach(function (p) { pris[p[3]] = 1; }); q.P = L; objets.push(q);
    }
    function volumes(L) {
      // une colonne qui ne monte pas à 16 cm, c'est le sol qui tremble
      var haut = {}; L.forEach(function (p) { var e = Math.floor(p[0] / 8) + "," + Math.floor(p[1] / 8); haut[e] = Math.max(haut[e] || 0, p[2] - sol(p[0], p[1])); });
      L = L.filter(function (p) { return haut[Math.floor(p[0] / 8) + "," + Math.floor(p[1] / 8)] > 16; });
      morceaux(L, 6).forEach(function (m) {
        if (m.cases < 30) return;
        var q = boite(m, ms), bas = quantile(m.map(function (p) { return p[2]; }), 0.05);
        if (q.h < 7 && q.w * q.d < 1200) return;
        if (bas > H * 0.45 || (bas > 35 && auMur(ms, q.x, q.y).d < Math.max(q.w, q.d) / 2 + 12)) return;   // accroché : linteau, corniche, dessous d'escalier, tuyau
        if (Math.min(q.w, q.d) < 9 && auMur(ms, q.x, q.y).d < 14) return;   // encadrement, plinthe, chant de mur
        var rond = Math.max(q.w, q.d) / Math.min(q.w, q.d) < 1.7;
        q.forme = q.z < 6 && q.h < 36 && rond && Math.max(q.w, q.d) > 42 && Math.max(q.w, q.d) < 125 ? "couronne?" : "volume";
        garder(q, m);
      });
    }
    morceaux(P, 6).forEach(function (m) {
      if (m.cases < 14) return;
      var q = boite(m, ms), bord = 0;
      // un vrai volume (meuble, carton) : ses points sont sur les faces d'une boîte
      if (Math.min(q.w, q.d) > 22 && q.h > 25) {
        var ca = [-q.b[1], q.b[0]];
        m.forEach(function (p) { var dx = p[0] - q.x, dy = p[1] - q.y, u = Math.abs(dx * ca[0] + dy * ca[1]), v = Math.abs(dx * q.b[0] + dy * q.b[1]); if (Math.abs(u - q.w / 2) < 5 || Math.abs(v - q.d / 2) < 5 || Math.abs(p[2] - q.z - q.h) < 5) bord++; });
        if (bord > 0.78 * m.length) { q.forme = "volume"; garder(q, m); return; }
      }
      var reste = m;
      for (var t = 0; t < 9 && reste.length > 25; t++) {
        var pl = planDebout(reste, alea); if (!pl) break;
        var f = plaque(pl, ms), M = f.mur.m;
        if (f.aire < 900) break;
        var L = reste.filter(function (p) { return dansPlaque(f, p, f.long ? 16 : 14); }), aplomb = Math.abs(f.n[2]) < 0.05, droit = aplomb && Math.abs(f.n[0] * M.n[0] + f.n[1] * M.n[1]) > 0.985;
        reste = reste.filter(function (p) { return !dansPlaque(f, p, f.long ? 16 : 14); });
        // un encadrement, un tableau de porte, un pan de mur que la lecture des murs a mis un peu à côté : d'aplomb et presque jusqu'au plafond
        if (aplomb && !f.long && f.mur.d < 26 && f.z + f.h > H * 0.6) { refus = refus.concat(L); continue; }
        // un soubassement, un coffrage : à plomb, collé au mur, et d'un bout à l'autre de ce pan de mur (c'est le mur, pas un objet)
        if (droit && f.mur.d < 17 && !f.long) {
          var t0 = f.mur.t - f.w / 2, t1 = f.mur.t + f.w / 2, g0 = 0, g1 = M.L;
          (o.ouvertures || []).forEach(function (v) { if (v.i !== M.i) return; if (v.x1 <= f.mur.t) g0 = Math.max(g0, v.x1); if (v.x0 >= f.mur.t) g1 = Math.min(g1, v.x0); });
          if ((t0 - g0 < 22 && g1 - t1 < 22) || f.z > 40) { refus = refus.concat(L); continue; }
        }
        if (f.aire < 0.4 * f.w * f.h || f.w > 320) { refus = refus.concat(L); continue; }   // trop de vide : des points sans rapport
        if (f.h < 25 || f.z > H * 0.5 || (!f.long && f.w < 12)) { refus = refus.concat(L); continue; }
        if (f.z > 45) { refus = refus.concat(L); continue; }             // ne touche pas le sol : c'est du bâti
        f.forme = f.long ? "long" : "panneau"; f.d = f.long ? Math.max(3, Math.min(9, f.w * 0.5)) : 2;
        garder(f, L);
      }
      volumes(reste);
    });
    // ce qui est sous un objet, au ras du sol, est encore lui
    var sous = {}; P.forEach(function (p) { if (pris[p[3]] && p[2] < 40) sous[Math.floor(p[0] / 6) + "," + Math.floor(p[1] / 6)] = 1; });
    var bas = []; for (k = 0; k < n; k++) { var zb = pts[k * 4 + 2]; if (zb < 3 || zb > 13 || pris[k] || !sous[Math.floor(pts[k * 4] / 6) + "," + Math.floor(pts[k * 4 + 1] / 6)]) continue; pris[k] = 1; bas.push([pts[k * 4], pts[k * 4 + 1], zb, k, 0]); }
    var libres = bas; P.forEach(function (p) { if (pris[p[3]]) libres.push(p); });
    return { objets: objets, libres: libres, pris: pris, murs: ms, P: P };
  }

  // ------------------------------------------------------------ les couleurs, et un nom supposé
  function tsv(hex) {
    var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m;
    var t = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [t * 60, M ? d / M : 0, M];
  }
  // La couleur d'un objet : la médiane de ce que les photos montrent à ses points.
  function teinte(P, couleurs) {
    if (!couleurs || !P || !P.length) return "#9A948A";
    var l = [[], [], []], pas = Math.max(1, Math.floor(P.length / 150));
    for (var k = 0; k < P.length; k += pas) { var h = couleurs(P[k]); if (h) for (var e = 0; e < 3; e++) l[e].push(parseInt(h.substr(1 + e * 2, 2), 16)); }
    return l[0].length < 5 ? "#9A948A" : "#" + l.map(function (x) { var t = quantile(x, 0.5).toString(16); return t.length < 2 ? "0" + t : t; }).join("").toUpperCase();
  }
  // Sans IA : un nom prudent, d'après la forme et la couleur. Il est marqué « à vérifier ».
  function supposer(q) {
    var c = tsv(q.couleur), bois = c[0] > 15 && c[0] < 50 && c[1] > 0.2;
    if (q.forme === "panneau") return bois && c[1] > 0.42 && c[2] > 0.4 ? "panneau_osb" : "plaque_platre_debout";
    if (q.forme === "long") return bois || (q.w > 11 && c[1] < 0.5) ? "poutre_ancienne" : "profiles_botte";
    if (q.forme === "couronne?" && c[1] > 0.45) return "gaine_couronne";
    return "autre";
  }

  // ------------------------------------------------------------ finir un objet : cotes, forme mesurée
  function finir(q, type, src, conf, couleurs) {
    var F = fiche(type), w = q.w, d = q.d, h = q.h, C = F.cotes, x = q.x, y = q.y, forme = F.forme;
    if (!F.etire) {   // un objet de taille connue : la mesure l'ajuste, sans le déformer
      var borne = function (v, c) { return Math.max(c * 0.78, Math.min(c * 1.28, v)); };
      if (forme === "couronne" || forme === "cuve" || forme === "tamis" || forme === "sac") { var r = Math.max(w, d); w = borne(r, C[0]); d = w * C[1] / C[0]; h = borne(h, C[2]); }
      else { if (forme !== "panneau" && (w - d) * (C[0] - C[1]) < 0 && Math.abs(w - d) > 12 && Math.abs(C[0] - C[1]) > 12) { var t = w; w = d; d = t; q = tourner(q, 90); } w = borne(w, C[0]); d = borne(d, C[1]); h = borne(h, C[2]); }
    } else if (forme === "panneau" || forme === "long") { d = forme === "panneau" ? C[1] : Math.max(C[1] * 0.6, Math.min(C[1] * 1.6, q.d || C[1])); }
    var o = { type: type, nom: F.nom, forme: forme, x: r1(x), y: r1(y), z: r1(q.z || 0), w: r1(w), d: r1(d), h: r1(h), a: r1(q.a), couleur: q.couleur || F.couleur, conf: conf, src: src };
    if (q.haut && q.haut[2] < 0.9995) o.haut = q.haut.map(function (v) { return Math.round(v * 1e4) / 1e4; });
    if (forme === "mesuree" && q.P && q.P.length) cases(o, q.P, couleurs);
    return o;
  }
  function tourner(q, deg) { var r = {}; Object.keys(q).forEach(function (k) { r[k] = q[k]; }); r.a = q.a + deg; return r; }
  // La forme mesurée : cases de 5 cm, remplies vers le bas (on ne voit jamais le dessous ni l'intérieur d'un objet).
  function cases(o, P, couleurs) {
    var pas = 5, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], col = {}, V = [];
    P.forEach(function (p) { for (var i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], Math.floor(p[i] / pas)); mx[i] = Math.max(mx[i], Math.floor(p[i] / pas)); } });
    if (o.z < 6) mn[2] = 0;
    var n = [mx[0] - mn[0] + 1, mx[1] - mn[1] + 1, mx[2] - mn[2] + 1]; if (n[0] * n[1] * n[2] > 60000) return;
    P.forEach(function (p) { var i = Math.floor(p[0] / pas) - mn[0], j = Math.floor(p[1] / pas) - mn[1], k = Math.floor(p[2] / pas) - mn[2]; (col[i + n[0] * j] = col[i + n[0] * j] || []).push([k, p]); });
    var c = "";
    Object.keys(col).forEach(function (ij) {
      var l = col[ij].sort(function (a, b) { return a[0] - b[0]; }), z1 = l[l.length - 1][0], z0 = o.z < 6 ? 0 : l[0][0];
      for (var k = z0; k <= z1; k++) {
        var pr = l.reduce(function (m, e) { return !m || Math.abs(e[0] - k) < Math.abs(m[0] - k) ? e : m; }, null);
        V.push(+ij + n[0] * n[1] * k); c += (couleurs && couleurs(pr[1]) || o.couleur).slice(1).toLowerCase();
      }
    });
    o.o = mn.map(function (v) { return v * pas; }); o.n = n; o.pas = pas; o.v = V; o.c = c;
  }

  // ------------------------------------------------------------ ce que Claude a vu -> des objets placés
  /**
   * lus : [{ photo (rang dans cams), type, nom, couleur, box: [x0, y0, x1, y1], confiance }] ; T : résultat de trouver.
   * Rend { objets, sansPlace (nommés mais que la mesure ne place pas) }.
   */
  function lire(lus, T, cams, o, couleurs) {
    var ms = T.murs, groupes = [], sansPlace = [], tous = T.P, parType = {}, vues = {};
    lus.forEach(function (L) { if (cams[L.photo]) { (parType[L.type] = parType[L.type] || []).push(L); vues[L.photo] = 1; } });
    function image(cam, p) { var v = [p[0] - cam.C[0], p[1] - cam.C[1], p[2] - cam.C[2]], z = dot(v, cam.f); return z < 15 ? null : [cam.cx + cam.F * dot(v, cam.r) / z, cam.cy - cam.F * dot(v, cam.u) / z, z]; }
    function cadre(cam, q) { return q && q[0] > 0 && q[1] > 0 && q[0] < (cam.w || 2 * cam.cx) && q[1] < (cam.h || 2 * cam.cy); }
    // Un point est-il d'accord avec les autres photos où cette sorte d'objet est entourée ? (dans un cadre, ou hors champ)
    function accord(type, p) {
      var par = {}, oui = 0, non = 0;
      parType[type].forEach(function (L) { var cam = cams[L.photo], q = image(cam, p); if (!cadre(cam, q)) return; var b = L.box, m = 0.04 * (b[2] - b[0]) + 6; par[L.photo] = par[L.photo] || (q[0] > b[0] - m && q[0] < b[2] + m && q[1] > b[1] - m && q[1] < b[3] + m); });
      Object.keys(par).forEach(function (k) { if (par[k]) oui++; else non++; });
      return oui > 0 && non <= oui * 0.5;
    }
    lus.forEach(function (L) {
      var cam = cams[L.photo], F = fiche(L.type); if (!cam) return;
      var b = L.box, mx = (b[2] - b[0]) * 0.04, my = (b[3] - b[1]) * 0.03, D = [];
      tous.forEach(function (p) { var q = image(cam, p); if (q && q[0] > b[0] + mx && q[0] < b[2] - mx && q[1] > b[1] + my && q[1] < b[3] - my) D.push([q[2], p, q[0], q[1]]); });
      // devant : la couche la plus proche, case par case de l'image (ce qui est derrière n'est pas l'objet)
      var pc = Math.max(12, (b[2] - b[0]) / 14), g = {};
      D.forEach(function (e) { var k = Math.floor(e[2] / pc) + "," + Math.floor(e[3] / pc); g[k] = Math.min(g[k] || 1e9, e[0]); });
      D = D.filter(function (e) { return e[0] < g[Math.floor(e[2] / pc) + "," + Math.floor(e[3] / pc)] + 14 && accord(L.type, e[1]); }).map(function (e) { return e[1]; });
      // un seul tenant : le morceau le plus fourni
      var plat = F.forme === "panneau" || F.forme === "long", m = D.length ? morceaux(D, plat ? 11 : 8)[0] : null, G = null;
      if (!m || m.length < 10) { var q0 = auSol(L, F, cam, o, ms); if (q0) G = { L: [L], F: F, P: [], pose: q0, c: [q0.x, q0.y] }; else { sansPlace.push(L); return; } }
      else { var c = [0, 0]; m.forEach(function (p) { c[0] += p[0] / m.length; c[1] += p[1] / m.length; }); G = { L: [L], F: F, P: m, c: c }; }
      // le même objet sur une autre photo ? jamais deux cadres de la même photo
      var gr = groupes.filter(function (q) {
        if (q.L[0].type !== L.type || q.L.some(function (x) { return x.photo === L.photo; })) return false;
        if (!plat) return Math.hypot(q.c[0] - G.c[0], q.c[1] - G.c[1]) < Math.max(30, 0.8 * Math.max(F.cotes[0], F.cotes[1]));
        var d = {}; q.P.forEach(function (p) { d[p[3]] = 1; }); var k = 0; G.P.forEach(function (p) { if (d[p[3]]) k++; });
        return k > 0.25 * Math.min(G.P.length, q.P.length) || (F.forme === "long" && Math.hypot(q.c[0] - G.c[0], q.c[1] - G.c[1]) < 35);
      })[0];
      if (!gr) { groupes.push(G); return; }
      gr.L.push(L); if (!gr.pose) gr.pose = G.pose;
      var deja = {}; gr.P.forEach(function (p) { deja[p[3]] = 1; }); G.P.forEach(function (p) { if (!deja[p[3]]) gr.P.push(p); });
    });
    var res = [], pris = {}, alea = hasard(11);
    // les formes franches d'abord (elles écartent mieux leurs voisines), puis les plus vus : un point ne sert qu'à un objet
    var ordre = { long: 0, couronne: 1, tamis: 1, cuve: 1, sac: 1 };
    function rang(G) { var r = ordre[G.F.forme]; return r == null ? 2 : r; }
    groupes.sort(function (a, b) { return rang(a) - rang(b) || b.L.length * 100 + b.P.length - a.L.length * 100 - a.P.length; });
    groupes.forEach(function (G) {
      var F = G.F, L = G.L.reduce(function (m, x) { return RANG[x.confiance] > RANG[m.confiance] ? x : m; }), q = null;
      var P = G.P.filter(function (p) { return !pris[p[3]]; });
      if (G.P.length && P.length < 0.3 * G.P.length && !G.pose) return;   // déjà pris par un autre : le même objet nommé deux fois
      if (P.length >= 10) {
        if (F.forme === "long") q = tige(P, F.cotes[0], ms, alea);
        else if (F.forme === "panneau") { var pl = planDebout(P, alea); q = pl ? plaque(pl, ms) : null; if (q) q.d = F.cotes[1]; }
        if (!q) q = boite(P, ms);
        q.P = P; P.forEach(function (p) { if (!q.ex || dansPlaque(q, p, 10)) pris[p[3]] = 1; });
        if (q.ex) tous.forEach(function (p) { if (dansPlaque(q, p, 10)) pris[p[3]] = 1; });
        if (!F.plafond && !q.ex && q.z < 60 && F.src !== "f") { q.h += q.z; q.z = 0; }   // posé : le dessous n'a pas été vu
      } else if (G.pose) q = G.pose; else return;
      if (q.ex) hauteurVue(q, G.L, cams, o.H);
      q.couleur = /^#[0-9a-f]{6}$/i.test(L.couleur || "") ? L.couleur : P.length ? teinte(P, couleurs) : null;
      var ob = finir(q, L.type, "claude", L.confiance === "haute" ? "haute" : "moyenne", couleurs);
      if ((L.type === "autre" || L.type === "outil_electrique") && L.nom) ob.nom = L.nom.charAt(0).toUpperCase() + L.nom.slice(1, 60);
      if (F.forme === "panneau" && ob.w < 16) return;   // vu par la tranche seulement
      if (P.length < 10) ob.estime = true;
      res.push(ob);
    });
    // ce que la mesure a vu, hors des photos que Claude a regardées, reste sous un nom supposé ; ce qu'il a vu sans le
    // nommer est du bâti, ou une erreur de mesure
    T.objets.forEach(function (q) {
      if (!q.P || !q.P.length || (!lus.length && !net(q))) return;
      var k = 0, vu = 0;
      q.P.forEach(function (p) { if (pris[p[3]]) k++; if (Object.keys(vues).some(function (i) { return cadre(cams[i], image(cams[i], p)); })) vu++; });
      if (k > 0.3 * q.P.length || vu > 0.25 * q.P.length || (lus.length && q.P.length < 200)) return;
      q.couleur = q.couleur || teinte(q.P, couleurs);
      res.push(finir(q, supposer(q), "mesure", "basse", couleurs));
    });
    return { objets: sansDoubles(res), sansPlace: sansPlace };
  }
  // Sans Claude pour regarder les photos, on ne montre que ce qui est net : assez de points, et pour une pièce debout,
  // vraiment appuyée (penchée, le haut contre un mur). Une pièce d'aplomb contre un mur est un montant de porte.
  function net(q) {
    var n = q.P.length;
    if (q.forme === "long") return n >= 200 && q.haut[2] < 0.99;
    // plus grand qu'une plaque du commerce (120 × 300) ou plein de vides : plusieurs objets confondus
    if (q.forme === "panneau") return n >= 400 && (q.haut[2] < 0.995 || q.h < 160) && Math.min(q.w, q.h) < 135 && Math.max(q.w, q.h) < 310 && q.aire > 0.55 * q.w * q.h;
    return n >= 400;
  }
  // Un même panneau repéré en deux morceaux (une photo n'en montre qu'un bout) : le plus grand reste, à sa hauteur la plus sûre.
  function sansDoubles(l) {
    l = l.slice().sort(function (a, b) { return b.w * b.h - a.w * a.h; }); var r = [];
    l.forEach(function (o) {
      var F = fiche(o.type), dble = F.forme === "panneau" && r.some(function (g) {
        if (g.type !== o.type) return false;
        var B = base(g), dx = o.x - g.x, dy = o.y - g.y, t = Math.abs(dx * B.X[0] + dy * B.X[1]), e = Math.abs(dx * B.Y[0] + dy * B.Y[1]), commun = Math.min(g.w / 2, t + o.w / 2) - Math.max(-g.w / 2, t - o.w / 2);
        return e < 14 && (commun > 0.3 * o.w || (o.w < 28 && t < g.w / 2 + 18));
      });
      if (!dble) r.push(o);
    });
    return r;
  }

  // Le haut d'une pièce debout : là où, le long de son axe, elle atteint le haut du cadre sur les photos (les points
  // mesurés s'arrêtent souvent avant : trop fin, trop loin).
  function hauteurVue(q, L, cams, H) {
    var hs = [];
    L.forEach(function (l) {
      var cam = cams[l.photo], b = l.box, haut = cam.h || 2 * cam.cy; if (b[1] < 0.015 * haut) return;
      for (var t = 10, av = null; t <= H + 20; t += 2) {
        var P = [q.x + q.haut[0] * t, q.y + q.haut[1] * t, q.z + q.haut[2] * t], v = [P[0] - cam.C[0], P[1] - cam.C[1], P[2] - cam.C[2]], z = dot(v, cam.f); if (z < 25) { av = null; continue; }
        var y = cam.cy - cam.F * dot(v, cam.u) / z; if (av != null && av > b[1] && y <= b[1]) { hs.push(t); break; } av = y;
      }
    });
    if (!hs.length) return;
    var h = quantile(hs, 0.5), mx = (H - 1 - q.z) / Math.max(0.3, q.haut[2]);
    q.h = Math.min(mx, Math.max(q.h * 0.8, h));
  }
  // Une pièce longue (poutre, tube) : l'axe, presque debout, autour duquel ses points se serrent sur la plus grande longueur.
  function tige(P, larg, ms, alea) {
    var r = Math.max(4.5, larg * 0.62), N = P.length, best = null;
    for (var it = 0; it < 420; it++) {
      var a = P[(alea() * N) | 0], b = P[(alea() * N) | 0], v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.sqrt(dot(v, v)); if (l < 35) continue;
      v = [v[0] / l, v[1] / l, v[2] / l]; if (v[2] < 0) v = [-v[0], -v[1], -v[2]]; if (v[2] < 0.72) continue;
      var bandes = {}, dehors = 0, n = 0;
      for (var i = 0; i < N; i++) { var p = P[i], w = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = dot(w, v), d = Math.sqrt(Math.max(0, dot(w, w) - t * t)); if (d < r) { bandes[Math.floor(t / 8)] = 1; n++; } else if (d < 2 * r) dehors++; }
      var note = Object.keys(bandes).length * 6 + 40 * n / (n + dehors + 1) + Math.min(60, n / 8); if (!best || note > best.note) best = { note: note, a: a, v: v };
    }
    if (!best) return null;
    var I = P.filter(function (p) { var w = [p[0] - best.a[0], p[1] - best.a[1], p[2] - best.a[2]], t = dot(w, best.v); return dot(w, w) - t * t < r * r * 1.5; }); if (I.length < 10) return null;
    var ez = best.v, g = [0, 1, 2].map(function (e) { return I.reduce(function (s, p) { return s + p[e]; }, 0) / I.length; }), am = auMur(ms, g[0], g[1]), nz = dot([am.m.n[0], am.m.n[1], 0], ez), n0 = unite([am.m.n[0] - ez[0] * nz, am.m.n[1] - ez[1] * nz, -ez[2] * nz]), ex = croix(n0, ez);
    var X = I.map(function (p) { return dot([p[0] - g[0], p[1] - g[1], p[2] - g[2]], ex); }), Z = I.map(function (p) { return dot([p[0] - g[0], p[1] - g[1], p[2] - g[2]], ez); });
    var w2 = Math.max(larg * 0.6, Math.min(larg * 1.5, quantile(X, 0.93) - quantile(X, 0.07) + 2)), xm = quantile(X, 0.5), z0 = quantile(Z, 0.01) - 1, h = quantile(Z, 0.99) + 1 - z0, pied = [0, 1, 2].map(function (e) { return g[e] + ex[e] * xm + ez[e] * z0; });
    if (pied[2] < 130) { var k = pied[2] / ez[2]; pied = [pied[0] - ez[0] * k, pied[1] - ez[1] * k, 0]; h += k; }
    return { x: pied[0], y: pied[1], z: pied[2], w: w2, d: w2 * 0.5, h: h, n: n0, ex: ex, haut: ez, b: [-n0[0], -n0[1], -n0[2]], a: Math.atan2(-n0[0], n0[1]) * 180 / Math.PI, mur: am };
  }
  var RANG = { basse: 0, moyenne: 1, haute: 2 };
  // Pas assez de points mesurés : le bas du cadre posé sur le sol, la taille d'après la distance.
  function auSol(L, F, cam, o, ms) {
    var b = L.box; if (F.plafond || L.coupeBas || F.forme === "panneau" || F.forme === "long") return null;
    var u = (b[0] + b[2]) / 2 - cam.cx, v = b[3] - cam.cy, d = [0, 1, 2].map(function (i) { return cam.f[i] * cam.F + cam.r[i] * u - cam.u[i] * v; });
    if (d[2] >= -1e-3) return null;
    var t = -cam.C[2] / d[2], x = cam.C[0] + t * d[0], y = cam.C[1] + t * d[1]; if (!dedans(o.coins, x, y)) return null;
    var w = (b[2] - b[0]) * t; if (w < F.cotes[0] * 0.5 || w > F.cotes[0] * 2) w = F.cotes[0];
    var am = auMur(ms, x, y), k = w / F.cotes[0], vx = x - cam.C[0], vy = y - cam.C[1], lv = Math.hypot(vx, vy) || 1;
    return { x: x + vx / lv * F.cotes[1] * k / 2, y: y + vy / lv * F.cotes[1] * k / 2, z: 0, w: w, d: F.cotes[1] * k, h: F.cotes[2] * k, a: Math.atan2(-am.m.n[0], am.m.n[1]) * 180 / Math.PI, haut: null };
  }

  // La personne corrige le nom d'un objet : sa place et sa mesure restent, ses cotes d'usage suivent.
  function changer(o, type) {
    var q = { x: o.x, y: o.y, z: o.z, w: o.w, d: o.d, h: o.h, a: o.a, haut: o.haut || null, couleur: o.couleur }, r = finir(q, type, "main", "haute");
    r.id = o.id; r.main = true; if (o.v) { r.v = o.v; r.c = o.c; r.o = o.o; r.n = o.n; r.pas = o.pas; }
    return r;
  }

  // Des points sur toute la surface d'un objet : ce qu'il cache sur les photos (la mesure a des trous, l'objet non).
  function surface(o) {
    if (o.v && o.forme === "mesuree") return [];
    var B = base(o), r = [], pas = 5, nx = Math.max(1, Math.ceil(o.w / pas)), nz = Math.max(1, Math.ceil(o.h / pas)), ny = Math.max(1, Math.ceil(o.d / pas));
    function mettre(x, y, z) { r.push([o.x + B.X[0] * x + B.Y[0] * y + B.Z[0] * z, o.y + B.X[1] * x + B.Y[1] * y + B.Z[1] * z, (o.z || 0) + B.X[2] * x + B.Y[2] * y + B.Z[2] * z]); }
    if (nx * nz > 4000) return [];
    for (var i = 0; i <= nx; i++) for (var k = 0; k <= nz; k++) { mettre(-o.w / 2 + i * o.w / nx, -o.d / 2, k * o.h / nz); if (o.d > 6) mettre(-o.w / 2 + i * o.w / nx, o.d / 2, k * o.h / nz); }
    if (o.d > 6) for (var j = 0; j <= ny; j++) { for (k = 0; k <= nz; k++) { mettre(-o.w / 2, -o.d / 2 + j * o.d / ny, k * o.h / nz); mettre(o.w / 2, -o.d / 2 + j * o.d / ny, k * o.h / nz); } for (i = 0; i <= nx; i++) mettre(-o.w / 2 + i * o.w / nx, -o.d / 2 + j * o.d / ny, o.h); }
    return r;
  }
  // Les axes de l'objet dans le repère de la pièce : X largeur, Y vers l'arrière, Z vers le haut (repère direct en 3D).
  function base(o) {
    var a = (o.a || 0) * Math.PI / 180, Z = o.haut ? unite(o.haut) : [0, 0, 1], b = [Math.sin(a), -Math.cos(a), 0], k = dot(b, Z);
    var Y = unite([b[0] - Z[0] * k, b[1] - Z[1] * k, b[2] - Z[2] * k]), X = croix(Z, Y);   // y du plan vers le bas : X = Z × Y est direct une fois en 3D
    return { X: X, Y: Y, Z: Z };
  }

  // ------------------------------------------------------------ pour « Générer » : ce qu'on demande, ce qu'on relit
  function schema() {
    var nb = { type: "number" };
    return { type: "array", items: { type: "object", additionalProperties: false, required: ["type", "nom", "couleur", "x0", "y0", "x1", "y1", "confiance"],
      properties: { type: { type: "string", enum: Object.keys(CATALOGUE) }, nom: { type: "string" }, couleur: { type: "string" }, x0: nb, y0: nb, x1: nb, y1: nb, confiance: { type: "string", enum: ["haute", "moyenne", "basse"] } } } };
  }
  function consignes() {
    return "Les objets posés dans la pièce ce jour-là (liste « poses »), parmi : " + Object.keys(CATALOGUE).map(function (k) { return k + " : " + CATALOGUE[k].nom.toLowerCase(); }).join(" ; ") +
      ". Ce sont les outils, les matériaux et ce qui encombre : panneaux et pièces longues appuyés aux murs, seaux, couronnes, sacs, cartons, escabeaux. Un cadre au plus près par objet et par photo (un panneau = un cadre, même s'ils se touchent), y compris quand il est coupé par le bord de la photo : arrête alors le cadre au bord. « nom » : ce que c'est, en quelques mots français, sans marque. « couleur » : sa couleur dominante, « #RRGGBB ». Prends « autre » si rien ne convient. Ne mets ni ce qui est dans la pièce d'à côté (vu par une porte ouverte), ni ce qui fait partie du bâti (portes en place, escalier, soubassement, tuyaux fixés, bâche tendue sur un mur), ni les pieds de la personne.";
  }
  // La réponse, photo par photo, en objets sûrs (tout ce qui n'a pas la bonne forme est écarté).
  function relire(liste, ph, i) {
    var r = []; if (!Array.isArray(liste)) return r;
    liste.slice(0, 40).forEach(function (b) {
      if (!b || !CATALOGUE[b.type] || ![b.x0, b.y0, b.x1, b.y1].every(function (v) { return typeof v === "number" && isFinite(v); })) return;
      var cl = function (v, m) { return Math.max(0, Math.min(m, v)); }, x0 = cl(Math.min(b.x0, b.x1), ph.w), x1 = cl(Math.max(b.x0, b.x1), ph.w), y0 = cl(Math.min(b.y0, b.y1), ph.h), y1 = cl(Math.max(b.y0, b.y1), ph.h);
      if (x1 - x0 < 8 || y1 - y0 < 8) return;
      r.push({ photo: i, type: b.type, nom: typeof b.nom === "string" ? b.nom.slice(0, 60) : "", couleur: /^#[0-9a-f]{6}$/i.test(b.couleur || "") ? b.couleur.toUpperCase() : "", box: [Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1)],
        coupeBas: y1 > 0.985 * ph.h, confiance: b.confiance in RANG ? b.confiance : "basse" });
    });
    return r;
  }

  // ------------------------------------------------------------ la 3D
  // Une forme simple aux bonnes cotes (mètres), pied sur z = 0, arrière vers +y : en attendant le modèle Blender.
  function formeSimple(M, o, F) {
    var T = window.THREE, A = window.Aplomb3D, g = new T.Group(), w = o.w / 100, d = o.d / 100, h = o.h / 100, c = o.couleur || F.couleur, k;
    var bois = /osb|poutre|planche|porte_/.test(o.type), mat = M.matiere(F.matiere || (bois ? "chene" : "mat"), c);
    function aj(geo, m) { g.add(M.maille(geo, m || mat, { etatObjet: true })); }
    function pave(a, b, e, x, y, z, m, r) { var q = A.pave(a, b, e, r == null ? Math.min(a, b, e) * 0.12 : r); q.translate(x || 0, y || 0, (z || 0) + e / 2); aj(A.deplier(q), m); }
    if (F.src === "m") return window.Aplomb3D.Meubles.construire(M, F.meuble, w * 100, d * 100, h * 100, {});
    if (F.forme === "couronne") {
      var n = o.type === "gaine_couronne" ? 13 : 7, R = w / 2, t = Math.min(h / 4.2, 0.016), al = hasard(5), pl = M.matiere("plastique", c);
      for (k = 0; k < n; k++) {
        var pts = [], r0 = R - t - (k % 4) * t * 1.7 - al() * 0.012, z0 = t + Math.floor(k / 4) * t * 1.9 + al() * 0.006, f = al() * 6.28, dx = (al() - 0.5) * 0.025, dy = (al() - 0.5) * 0.025;
        for (var i = 0; i < 40; i++) { var an = i / 40 * Math.PI * 2; pts.push(new T.Vector3(dx + Math.cos(an) * r0, dy + Math.sin(an) * r0 * d / w, z0 + Math.sin(an * 2 + f) * t * 0.35)); }
        aj(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 90, t, 10, true), pl);
      }
    } else if (F.forme === "cuve") {
      var ep = 0.004, pr = [[0, 0], [w * 0.38, 0], [w * 0.47, h * 0.96], [w * 0.5, h * 0.965], [w * 0.5, h], [w * 0.47 - ep, h], [w * 0.38 - ep, 0.01], [0, 0.01]].map(function (q) { return new T.Vector2(q[0], q[1]); });
      var lg = new T.LatheGeometry(pr, 40); lg.rotateX(Math.PI / 2); lg.scale(1, d / w, 1); lg.computeVertexNormals(); aj(lg, M.matiere("plastique", c));
    } else if (F.forme === "tamis") {
      var pt = [[w * 0.5, 0], [w * 0.5, h], [w * 0.47, h], [w * 0.47, 0.01]].map(function (q) { return new T.Vector2(q[0], q[1]); }), l2 = new T.LatheGeometry(pt, 48); l2.rotateX(Math.PI / 2); l2.computeVertexNormals(); aj(l2, M.matiere("plastique", c));
      var fo = new T.CircleGeometry(w * 0.47, 40); fo.translate(0, 0, 0.012); aj(fo, M.matiere("acier", "#8A8D8F"));
    } else if (F.forme === "sac") {
      var sp = new T.SphereGeometry(0.5, 48, 32), ps = sp.attributes.position; sp.rotateX(Math.PI / 2);
      for (k = 0; k < ps.count; k++) {
        var x = ps.getX(k), y = ps.getY(k), z = ps.getZ(k) + 0.5, an2 = Math.atan2(y, x), pli = 1 + 0.05 * Math.sin(an2 * 9 + z * 5) + 0.03 * Math.sin(an2 * 17 - z * 9), ser = z > 0.72 ? 1 - (z - 0.72) * 2.4 : 1.08 - 0.25 * Math.max(0, 0.15 - z);
        ps.setXYZ(k, x * w * pli * Math.max(0.12, ser), y * d * pli * Math.max(0.12, ser), Math.max(0, z < 0.12 ? z * 0.3 : z) * h);
      }
      sp.computeVertexNormals(); aj(sp, M.matiere("plastique", c));
    } else if (F.forme === "rouleau") {
      var cy = new T.CylinderGeometry(h / 2, h / 2, w, 40); cy.rotateZ(Math.PI / 2); cy.translate(0, 0, h / 2); aj(cy);
      [-1, 1].forEach(function (s) { var b = new T.CylinderGeometry(h * 0.46, h * 0.46, 0.01, 36); b.rotateZ(Math.PI / 2); b.translate(s * (w / 2 + 0.002), 0, h / 2); aj(b, M.matiere("mat", "#8A6B45")); });
    } else if (F.forme === "echelle") {
      [-1, 1].forEach(function (s) {   // deux plans en A
        var gr = new T.Group(), lp = Math.hypot(h, d / 2), av = Math.atan2(d / 2, h);
        function m2(a, b, e, x, z) { var q = A.pave(a, b, e, 0.004); q.translate(x, 0, z + e / 2); gr.add(M.maille(A.deplier(q), mat, { etatObjet: true })); }
        [-1, 1].forEach(function (c2) { m2(0.025, 0.05, lp, c2 * (w / 2 - 0.0125), 0); });
        for (var e = 0.25; e < lp - 0.1; e += 0.27) m2(w - 0.04, s < 0 ? 0.08 : 0.03, 0.03, 0, e);
        gr.position.set(0, s * d / 2, 0); gr.rotation.x = s * av; g.add(gr);
      });
    } else if (F.forme === "ampoule") {
      var am = new T.SphereGeometry(0.03, 20, 14); am.translate(0, 0, 0.03); aj(am, M.matiere("lampe", "#FFF4DC")); var ca = new T.CylinderGeometry(0.004, 0.004, Math.max(0.02, h - 0.1), 8); ca.rotateX(Math.PI / 2); ca.translate(0, 0, 0.1 + (h - 0.1) / 2); aj(ca, M.matiere("plastique", "#22252A")); aj(ca); var dl = new T.CylinderGeometry(0.02, 0.02, 0.05, 16); dl.rotateX(Math.PI / 2); dl.translate(0, 0, 0.08); aj(dl);
    } else if (F.forme === "mesuree" && o.v) { var gm = lisser(o); if (gm) aj(gm, matiereMesuree()); }
    else pave(w, d, h);
    return g;
  }
  var mMes = null;
  function matiereMesuree() { return mMes || (mMes = new window.THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, envMapIntensity: 0.6, side: window.THREE.DoubleSide })); }
  // Les cases mesurées -> une surface lisse (filet : un sommet par case traversée par la surface, placé au milieu des
  // passages), en couleurs. Sommets en mètres, dans le repère de la pièce, relativement au pied de l'objet.
  function lisser(o) {
    var T = window.THREE, B = 3, n = [o.n[0] + 2 * B, o.n[1] + 2 * B, o.n[2] + 2 * B], N = n[0] * n[1] * n[2], f = new Float32Array(N), cr = new Float32Array(N * 3), cw = new Float32Array(N), pas = o.pas;
    function id(i, j, k) { return i + n[0] * (j + n[1] * k); }
    o.v.forEach(function (v, q) {
      var i = v % o.n[0], j = Math.floor(v / o.n[0]) % o.n[1], k = Math.floor(v / (o.n[0] * o.n[1])), t = id(i + B, j + B, k + B), hx = o.c.substr(q * 6, 6);
      f[t] = 1; cw[t] = 1; for (var e = 0; e < 3; e++) cr[t * 3 + e] = Math.pow(parseInt(hx.substr(e * 2, 2), 16) / 255, 2.2);
      if (k === 0 && o.z < 6) for (var s = 1; s <= B; s++) f[id(i + B, j + B, B - s)] = 1;   // posé au sol : le pied reste franc
    });
    function flou(a, m) { [1, n[0], n[0] * n[1]].forEach(function (p) { var b = new Float32Array(a.length); for (var t = p; t < N - p; t++) for (var e = 0; e < m; e++) b[t * m + e] = a[(t - p) * m + e] * 0.25 + a[t * m + e] * 0.5 + a[(t + p) * m + e] * 0.25; a.set(b); }); }
    flou(f, 1); flou(f, 1); for (var c = 0; c < 3; c++) { flou(cr, 3); flou(cw, 1); }
    var ISO = 0.36, som = new Int32Array(N).fill(-1), pos = [], col = [], idx = [], i, j, k, S = o;
    for (k = 0; k < n[2] - 1; k++) for (j = 0; j < n[1] - 1; j++) for (i = 0; i < n[0] - 1; i++) {
      var v = [], plein = 0, s = [0, 0, 0], ns = 0;
      for (var q = 0; q < 8; q++) { v[q] = f[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (v[q] > ISO) plein++; }
      if (!plein || plein === 8) continue;
      [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (a) {
        if ((v[a[0]] > ISO) === (v[a[1]] > ISO)) return;
        var t = (ISO - v[a[0]]) / (v[a[1]] - v[a[0]]), A = [a[0] & 1, (a[0] >> 1) & 1, a[0] >> 2], C = [a[1] & 1, (a[1] >> 1) & 1, a[1] >> 2];
        for (var e = 0; e < 3; e++) s[e] += A[e] + (C[e] - A[e]) * t; ns++;
      });
      var t0 = id(i, j, k), X = S.o[0] + (i + s[0] / ns - B + 0.5) * pas, Y = S.o[1] + (j + s[1] / ns - B + 0.5) * pas, Z = S.o[2] + (k + s[2] / ns - B + 0.5) * pas;
      som[t0] = pos.length / 3; pos.push((X - S.x) / 100, -(Y - S.y) / 100, Math.max(S.z < 6 ? 0 : -9, Z - S.z) / 100);
      var w = cw[t0] || 1e-6; col.push(cr[t0 * 3] / w, cr[t0 * 3 + 1] / w, cr[t0 * 3 + 2] / w);
    }
    for (k = 1; k < n[2] - 1; k++) for (j = 1; j < n[1] - 1; j++) for (i = 1; i < n[0] - 1; i++) [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(function (a) {
      var p = f[id(i, j, k)] > ISO, r = f[id(i + a[0], j + a[1], k + a[2])] > ISO; if (p === r) return;
      var u = a[0] ? [0, 1, 0] : a[1] ? [0, 0, 1] : [1, 0, 0], w2 = a[0] ? [0, 0, 1] : a[1] ? [1, 0, 0] : [0, 1, 0];
      var t = [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (z) { return som[id(i - u[0] * z[0] - w2[0] * z[1], j - u[1] * z[0] - w2[1] * z[1], k - u[2] * z[0] - w2[2] * z[1])]; });
      if (t.some(function (z) { return z < 0; })) return;
      if (p) idx.push(t[0], t[2], t[1], t[0], t[3], t[2]); else idx.push(t[0], t[1], t[2], t[0], t[2], t[3]);
    });
    if (!idx.length) return null;
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  // Un objet dans la scène : P2(x, y) rend le point 3D (m) d'un point de la pièce (cm) ; hz : hauteur du sol (m).
  function construire(M, o, P2, hz) {
    var T = window.THREE, F = fiche(o.type), g = new T.Group(), B = base(o), c = P2(o.x, o.y);
    g.name = "objet-" + (o.id || o.type); g.matrixAutoUpdate = false;
    if (F.forme === "mesuree" && o.v) g.matrix.setPosition(c[0], c[1], hz + (o.z || 0) / 100);   // la forme mesurée est déjà tournée comme il faut
    else g.matrix.makeBasis(new T.Vector3(B.X[0], -B.X[1], B.X[2]), new T.Vector3(B.Y[0], -B.Y[1], B.Y[2]), new T.Vector3(B.Z[0], -B.Z[1], B.Z[2])).setPosition(c[0], c[1], hz + (o.z || 0) / 100);
    function finirGroupe() { g.traverse(function (x) { if (x.isMesh) x.userData.zmin = hz; }); g.updateMatrixWorld(true); }
    var s = formeSimple(M, o, F); if (s) g.add(s);
    if (F.src === "b" && window.Biblio) window.Biblio.charger(M, F.modele || o.type).then(function (x) {
      if (!x || !g.parent) return;   // pas encore modélisé, ou vue refaite entre-temps : la forme simple reste
      var b = new T.Box3().setFromObject(x.objet), t = b.getSize(new T.Vector3()), m = b.getCenter(new T.Vector3()), e = new T.Group();
      x.objet.position.set(-m.x, -m.y, -b.min.z); e.add(x.objet); e.scale.set(o.w / 100 / t.x, o.d / 100 / t.y, o.h / 100 / t.z);
      if (s) g.remove(s); g.add(e); finirGroupe(); g.userData.modele = true; if (M.redessiner) M.redessiner();
    });
    finirGroupe();
    return g;
  }

  window.ObjetsScan = { CATALOGUE: CATALOGUE, fiche: fiche, trouver: trouver, supposer: supposer, finir: finir, lire: lire, relire: relire, schema: schema, consignes: consignes, surface: surface, base: base, changer: changer, construire: construire, lisser: lisser };
})();
