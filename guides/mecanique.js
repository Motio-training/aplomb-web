// Tester un projet de l'atelier : ce qu'une étagère, un plateau ou une planche plie sous une charge, et la force qui fait
// basculer un meuble. Calcul de poutre classique (flexion simple), dans le téléphone, sans connexion.
// Formules, sources des chiffres et limites : docs/atelier-3d.md. Ce sont des ESTIMATIONS : ni les fixations, ni les taquets,
// ni les défauts du bois ne sont vérifiés, et la page le dit à côté de chaque résultat.
//
// Unités : millimètres, newtons, N/mm² (MPa) ; les charges montrées sont en kilogrammes (1 kg pèse 9,81 N).
"use strict";
(function () {
  var G = 9.81;

  // E : raideur moyenne ; f : résistance caractéristique en flexion ; ro : kg/m³ ; g : coefficient du matériau (γM) ;
  // kl, kc : part de la résistance gardée sous une charge longue / courte (kmod) ; fl : fluage (kdef), le bois continue
  // de plier avec les années. Les panneaux qui peuvent être coupés dans les deux sens prennent le sens le plus faible.
  var BOIS = {
    agglo: { nom: "aggloméré mélaminé", E: 2000, f: 11, ro: 650, g: 1.3, kl: 0.45, kc: 0.85, fl: 2.25 },
    mdf: { nom: "MDF", E: 2750, f: 20, ro: 740, g: 1.3, kl: 0.4, kc: 0.8, fl: 2.25 },
    peuplier: { nom: "contreplaqué peuplier", E: 5000, f: 20, ro: 480, g: 1.2, kl: 0.7, kc: 0.9, fl: 0.8 },
    bouleau: { nom: "contreplaqué bouleau", E: 7500, f: 30, ro: 680, g: 1.2, kl: 0.7, kc: 0.9, fl: 0.8 },
    osb: { nom: "OSB 3", E: 1980, f: 7.4, ro: 620, g: 1.2, kl: 0.5, kc: 0.9, fl: 1.5 },
    resineux: { nom: "pin ou sapin", E: 9000, f: 18, ro: 480, g: 1.3, kl: 0.7, kc: 0.9, fl: 0.6 },
    dehors: { nom: "pin traité, dehors", E: 9000, f: 18, ro: 560, g: 1.3, kl: 0.55, kc: 0.7, fl: 2 },
    chene: { nom: "chêne", E: 10000, f: 24, ro: 700, g: 1.3, kl: 0.7, kc: 0.9, fl: 0.6 },
    noyer: { nom: "noyer", E: 10000, f: 24, ro: 640, g: 1.3, kl: 0.7, kc: 0.9, fl: 0.6 }
  };
  var DE = { mela18: "agglo", mela_noir: "agglo", mela_chene: "agglo", mdf18: "mdf", hdf3: "mdf", hdf_brun: "mdf", cp3: "peuplier", cp18: "peuplier", bouleau18: "bouleau", osb12: "osb", osb18: "osb",
    pin18: "resineux", chene18: "chene", noyer18: "noyer", sap27: "resineux", sap45: "resineux", sap70: "resineux", pl22: "resineux" };
  function bois(mat) {
    if (DE[mat]) return BOIS[DE[mat]];
    var M = window.Atelier.MAT[mat]; return M && M.type === "barre" ? BOIS.dehors : null;
  }

  // Ce qu'on pose dessus. lin : kg par mètre d'étagère (la charge proposée suit la longueur) ; kg : charge fixe ;
  // centre : tout au milieu (le cas le plus dur) ; court : quelques heures (quelqu'un d'assis), pas des années.
  var CHARGES = {
    livres: { nom: "Livres", lin: 30, note: "une rangée de livres pèse environ 30 kg par mètre" },
    vaisselle: { nom: "Vaisselle", lin: 25, note: "assiettes et plats empilés, environ 25 kg par mètre" },
    objets: { nom: "Objets", lin: 8, note: "cadres, plantes, boîtes : environ 8 kg par mètre" },
    lourd: { nom: "Lourd au milieu", kg: 20, centre: true, note: "tout le poids au même endroit : le cas le plus dur" },
    bureau: { nom: "Bureau", kg: 30, note: "écran, ordinateur et papiers, répartis" },
    repas: { nom: "Repas", kg: 40, note: "les plats et les coudes, répartis" },
    assis: { nom: "Quelqu'un assis", kg: 100, centre: true, court: true, note: "une personne de 100 kg, au milieu" },
    machine: { nom: "Machine", kg: 60, centre: true, note: "une scie ou une perceuse à colonne, au milieu" }
  };
  function chargesDe(pr) {
    if (pr.gen === "table") return pr.modele === "banc" ? ["assis", "objets"] : pr.modele === "etabli" ? ["machine", "bureau", "assis"] : pr.modele === "bureau" ? ["bureau", "lourd", "assis"] : ["repas", "lourd", "assis"];
    if (pr.gen === "bac" || pr.gen === "abri" || pr.gen === "carport" || pr.gen === "poulailler" || pr.gen === "plateau") return [];
    return ["livres", "vaisselle", "objets", "lourd"];
  }

  // ------------------------------------------------------------ la poutre
  // Section faite de rectangles collés [largeur, z bas, z haut] : aire, inertie, module de flexion (le plus faible).
  function section(rs) {
    var a = 0, s = 0, lo = 1e9, hi = -1e9;
    rs.forEach(function (r) { var h = r[2] - r[1]; a += r[0] * h; s += r[0] * h * (r[1] + r[2]) / 2; lo = Math.min(lo, r[1]); hi = Math.max(hi, r[2]); });
    var c = s / a, I = 0;
    rs.forEach(function (r) { var h = r[2] - r[1], m = (r[1] + r[2]) / 2; I += r[0] * h * h * h / 12 + r[0] * h * (m - c) * (m - c); });
    return { A: a, I: I, W: I / Math.max(hi - c, c - lo), c: c };
  }
  // Une poutre posée sur deux appuis (le cas prudent : les bouts vissés ou l'étagère continue plieraient moins).
  // P : force en N, L : portée en mm. Rend la flèche (mm) et la contrainte (N/mm²).
  function poutre(P, L, S, E, centre) {
    return centre ? { fleche: P * L * L * L / (48 * E * S.I), contrainte: P * L / (4 * S.W) } : { fleche: 5 * P * L * L * L / (384 * E * S.I), contrainte: P * L / (8 * S.W) };
  }
  // DROIT : la flèche des années ne dépasse pas 1/200 de la portée, on la voit à peine. PLIE : 1/100 dès la pose, trop.
  var DROIT = 200, PLIE = 100;
  // Un élément chargé de kg ; parts : le nombre d'éléments pareils qui se partagent la charge.
  function juger(el, kg, ch) {
    if (el.plaque) return jugerPlaque(el, kg, ch);
    var B = el.bois, parts = el.parts || 1, court = !!ch.court, k = court ? B.kc : B.kl, fl = court ? 0 : 0.8 * B.fl;
    var P = kg * G / parts, r = poutre(P, el.L, el.S, B.E, ch.centre && !el.reparti), u = poutre(G / parts, el.L, el.S, B.E, ch.centre && !el.reparti);
    var fd = B.f * k / B.g, propre = poutre(el.S.A * el.L * B.ro * 1e-9 * G, el.L, el.S, B.E, false);
    // Une sollicitation de plus à compter : la charge est majorée de moitié avant d'être comparée à la résistance (γQ de l'Eurocode).
    var kgCasse = Math.max(0, fd - 1.35 * propre.contrainte) / (1.5 * u.contrainte), kgPlie = el.L / PLIE / u.fleche;
    var droit = el.L / DROIT / (1 + fl) / u.fleche, limite = Math.min(kgCasse, kgPlie);
    return { kg: kg, inst: r.fleche, fin: r.fleche * (1 + fl) + propre.fleche * (1 + (court ? 0 : B.fl)), droit: droit, limite: limite, casse: kgCasse < kgPlie,
      etat: kg > limite ? "trop" : kg > droit * 1.02 ? "plie" : "bien" };
  }

  // ------------------------------------------------------------ ce qui porte quoi
  function boite(q) { return window.Atelier.boiteEnglobante([q]); }
  function elements(R) {
    var A = window.Atelier, l = [];
    if (R.gen === "table") {
      var plats = R.pieces.filter(function (q) { return /^Plateau/.test(q.nom); }), longues = R.pieces.filter(function (q) { return /^Traverse longue/.test(q.nom); }), courtes = R.pieces.filter(function (q) { return q.nom === "Traverse courte"; });
      var tab = R.pieces.filter(function (q) { return q.nom === "Tablette basse"; })[0], lisses = R.pieces.filter(function (q) { return q.nom === "Lisse basse"; });
      if (longues.length >= 2 && plats.length) {
        var bl = boite(longues[0]), B2 = bois(longues[0].mat), bp = boite(plats[plats.length - 1]), b0 = boite(plats[0]);
        l.push({ cle: longues[0].cle, piece: R.pieces.indexOf(longues[0]), avec: longues.slice(1).map(function (q) { return R.pieces.indexOf(q); }).concat(plats.map(function (q) { return R.pieces.indexOf(q); })), nom: "Les traverses sous le plateau", bois: B2, mat: longues[0].mat, parts: longues.length,
          L: bl[1][0] - bl[0][0], x0: bl[0][0], x1: bl[1][0], S: section([[bl[1][1] - bl[0][1], bl[0][2], bl[1][2]]]), dessus: bp[1][2], bornes: [[bl[0][0], bp[0][1], b0[0][2]], [bl[1][0], bp[1][1], bp[1][2]]] });
        // Le plateau plie en travers, entre les deux traverses longues : la bande de 40 cm sous la charge travaille seule (prudent).
        var yb = boite(longues[1]), y0 = Math.min(bl[1][1], yb[1][1]), y1 = Math.max(bl[0][1], yb[0][1]), Bp = bois(plats[0].mat);
        if (Bp && y1 - y0 > 100) l.push({ cle: plats[plats.length - 1].cle, piece: R.pieces.indexOf(plats[plats.length - 1]), nom: "Le plateau", rep: plats[plats.length - 1].rep, bois: Bp, mat: plats[0].mat, travers: true, L: y1 - y0,
          S: plats.length > 1 ? section([[400, 0, 18 * plats.length]]) : section([[400, 0, b0[1][2] - b0[0][2]]]), dessus: bp[1][2], bornes: [[bp[0][0], y0, bp[0][2]], [bp[1][0], y1, bp[1][2]]] });
      }
      if (tab && lisses.length === 2) {
        var bt = boite(tab), bs = boite(lisses[0]);
        l.push({ cle: tab.cle, piece: R.pieces.indexOf(tab), avec: lisses.map(function (q) { return R.pieces.indexOf(q); }), nom: "La tablette basse", rep: tab.rep, bois: bois(lisses[0].mat), mat: tab.mat, parts: 2, basse: true,
          L: bs[1][0] - bs[0][0], x0: bs[0][0], x1: bs[1][0], S: section([[bs[1][1] - bs[0][1], bs[0][2], bs[1][2]]]), dessus: bt[1][2], bornes: bt });
      }
    }
    return l;
  }

  // ------------------------------------------------------------ le meuble entier
  // Chaque planche à plat est une plaque qui plie dans les deux sens ; chaque panneau debout la porte, et pèse à son tour sur
  // ce qui est dessous. Le calcul donne la hauteur perdue en tout point du meuble, et l'image montre exactement ce champ :
  // une planche ne descend pas à travers son appui. Méthode, essais et limites : docs/atelier-3d.md, « Le test du meuble entier ».
  var RAIDE = 1e6;   // N/mm : un appui serré ne s'écrase pas
  function herm(t, h) { var a = t * t, b = a * t; return [1 - 3 * a + 2 * b, h * (t - 2 * a + b), 3 * a - 2 * b, h * (b - a)]; }
  function herm2(t, h) { return [(12 * t - 6) / (h * h), (6 * t - 4) / h, (6 - 12 * t) / (h * h), (6 * t - 2) / h]; }
  function hermS(t, h) { var a = t * t, b = a * t, c = b * t; return [h * (t - b + c / 2), h * h * (a / 2 - 2 * b / 3 + c / 4), h * (b - c / 2), h * h * (c / 4 - b / 3)]; }
  function matK(h) { var a = 1 / (h * h * h); return [[12, 6 * h, -12, 6 * h], [6 * h, 4 * h * h, -6 * h, 2 * h * h], [-12, -6 * h, 12, -6 * h], [6 * h, 2 * h * h, -6 * h, 4 * h * h]].map(function (l) { return l.map(function (v) { return v * a; }); }); }
  function matM(h) { var a = h / 420, q = h * h; return [[156, 22 * h, 54, -13 * h], [22 * h, 4 * q, 13 * h, -3 * q], [54, 13 * h, 156, -22 * h], [-13 * h, -3 * q, -22 * h, 4 * q]].map(function (l) { return l.map(function (v) { return v * a; }); }); }
  function matG(h) { var a = 1 / (30 * h), q = h * h; return [[36, 3 * h, -36, 3 * h], [3 * h, 4 * q, -3 * h, -q], [-36, -3 * h, 36, -3 * h], [3 * h, -q, -3 * h, 4 * q]].map(function (l) { return l.map(function (v) { return v * a; }); }); }
  function dedans(P, x, y) { var r = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; }
  function versBord(P, x, y) {   // le point du contour le plus proche
    var m = null; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var a = P[j], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy, t = n ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / n)) : 0, q = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(q[0] - x, q[1] - y); if (!m || d < m.d) m = { d: d, p: q }; }
    return m;
  }
  // La part de la plaque entre ses bords, à la largeur x : [avant, arrière].
  function profondeur(P, x) { var l = []; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var a = P[j], b = P[i]; if ((a[0] > x) !== (b[0] > x)) l.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); } return l.length ? [Math.min.apply(null, l), Math.max.apply(null, l)] : null; }

  var PAS_PORTEUR = /Porte|Abattant|Façade|Poignée|Renfort|iroir/;
  // Un panneau debout, coupé à la hauteur z : les morceaux de son tracé au sol, au milieu de son épaisseur.
  function coupe(p, z) {
    var l = [], n = p.pts.length; for (var i = 0; i < n; i++) { var a = p.pts[i], b = p.pts[(i + 1) % n]; if ((a[2] > z) !== (b[2] > z)) { var f = (z - a[2]) / (b[2] - a[2]); l.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } }
    l.sort(function (a, b) { return (a[0] - b[0]) * p.dir[0] + (a[1] - b[1]) * p.dir[1]; }); var r = []; for (i = 0; i + 1 < l.length; i += 2) r.push([l[i], l[i + 1]]); return r;
  }
  // Une planche au bout taillé en biais est décrite par son profil, tiré dans la profondeur (ou la largeur) : on lui rend sa face et son épaisseur.
  function profil(q, m, b) {
    var k = Math.abs(q.w[1]) > 0.9 ? 1 : Math.abs(q.w[0]) > 0.9 ? 0 : -1; if (k < 0 || q.ep <= 60) return null;
    var h = 1 - k, n = m.B.length, lg = 0, pente = 0, aire = 0, y0 = b[0][k], y1 = b[1][k];
    for (var i = 0; i < n; i++) { var a = m.B[i], c = m.B[(i + 1) % n], l = Math.hypot(c[h] - a[h], c[2] - a[2]); aire += a[h] * c[2] - c[h] * a[2]; if (l > lg) { lg = l; pente = Math.abs(c[2] - a[2]) / l; } }
    var ep = Math.abs(aire) / 2 / lg; if (ep > 60) return null;
    function milieu(z) { var t = []; for (var i = 0; i < n; i++) { var a = m.B[i], c = m.B[(i + 1) % n]; if ((a[2] > z) !== (c[2] > z)) t.push(a[h] + (c[h] - a[h]) * (z - a[2]) / (c[2] - a[2])); } return [Math.min.apply(null, t), Math.max.apply(null, t)]; }
    function pt(x, y, z) { return k ? [x, y, z] : [y, x, z]; }
    if (pente < 0.43) { var e = pente < 0.02 ? milieu((b[0][2] + b[1][2]) / 2) : [b[0][h], b[1][h]]; return { plat: true, ep: ep, poly: [pt(e[0], y0), pt(e[1], y0), pt(e[1], y1), pt(e[0], y1)].map(function (p) { return [p[0], p[1]]; }) }; }
    if (pente < 0.6) return null;
    // Les bouts sont coupés d'onglet : l'axe se lit au quart et aux trois quarts de la hauteur.
    var H = b[1][2] - b[0][2], bas = milieu(b[0][2] + H / 4), haut = milieu(b[1][2] - H / 4), xq = (bas[0] + bas[1]) / 2, xt = (haut[0] + haut[1]) / 2, xb = xq - (xt - xq) / 2, xh = xt + (xt - xq) / 2;
    return { ep: ep, dir: k ? [0, 1] : [1, 0], pts: [pt(xb, y0, b[0][2]), pt(xh, y0, b[1][2]), pt(xh, y1, b[1][2]), pt(xb, y1, b[0][2])] };
  }
  // Les plaques et les panneaux du meuble, et qui touche le sol.
  function charpente(R) {
    var S = { plaques: [], debout: [], sol: 1e9 }, mural = R.params && R.params.pose === "mur", A = window.Atelier, suites = {};
    R.pieces.forEach(function (q) { if (q.tout) q.avec.forEach(function (c) { suites[c] = q.cle; }); });
    R.pieces.forEach(function (q, i) {
      var B = bois(q.mat), t = (A.MAT[q.mat] || {}).type; if (!B || t === "quinc" || t === "beton" || q.glisse || PAS_PORTEUR.test(q.nom)) return;
      var b = boite(q), m = A.maille(q), W = Math.abs(q.w[2]); S.sol = Math.min(S.sol, b[0][2]);
      // Un L en deux planches tenues par un renfort : calculé d'un seul tenant, comme le renfort le fait travailler.
      if (suites[q.cle] != null) return;
      if (q.tout) {
        var lx = q.tout.map(function (p) { return p[0]; }), ly = q.tout.map(function (p) { return p[1]; });
        S.plaques.push({ i: i, q: q, bois: B, poly: q.tout.map(function (p) { return p.slice(); }), bas: b[0][2], haut: b[1][2], b: [[Math.min.apply(null, lx), Math.min.apply(null, ly), b[0][2]], [Math.max.apply(null, lx), Math.max.apply(null, ly), b[1][2]]], ep: q.ep, aussi: q.avec.map(function (c) { return R.pieces.map(function (x) { return x.cle; }).indexOf(c); }).filter(function (k) { return k >= 0; }) }); return;
      }
      var pf = profil(q, m, b);
      if (pf) { if (pf.plat) S.plaques.push({ i: i, q: q, bois: B, poly: pf.poly, bas: b[0][2], haut: b[1][2], b: b, ep: pf.ep }); else S.debout.push({ i: i, q: q, bois: B, b: b, dir: pf.dir, ep: pf.ep, mince: pf.ep < 10, pts: pf.pts, pos: [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2] }); return; }
      if (W > 0.9 && q.ep <= 60 && b[1][0] - b[0][0] > 60 && b[1][1] - b[0][1] > 40) S.plaques.push({ i: i, q: q, bois: B, poly: m.B.map(function (p) { return [p[0], p[1]]; }), bas: b[0][2], haut: b[1][2], b: b, ep: q.ep });
      else if (W < 0.1) {
        var d = [-q.w[1], q.w[0]], n = Math.hypot(d[0], d[1]); d = [d[0] / n, d[1] / n]; if (d[1] < 0 || d[1] < 1e-9 && d[0] < 0) d = [-d[0], -d[1]];
        S.debout.push({ i: i, q: q, bois: B, b: b, dir: d, ep: q.ep, mince: q.ep < 10, pts: m.B.map(function (p, k) { return [(p[0] + m.T[k][0]) / 2, (p[1] + m.T[k][1]) / 2, (p[2] + m.T[k][2]) / 2]; }), pos: [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2] });
      }
    });
    var cotes = mural ? S.debout.filter(function (p) { return /^Côté/.test(p.q.nom); }) : [];
    S.plaques.forEach(function (p) { p.sol = !mural && p.bas <= S.sol + 4; });
    S.debout.forEach(function (p) { p.fixe = mural ? cotes.indexOf(p) >= 0 || !cotes.length : p.b[0][2] <= S.sol + 4; });
    // Posé sur ce qui est déjà par terre : il ne descend pas non plus.
    for (var tour = true; tour;) { tour = false; S.debout.forEach(function (p) {
      if (p.fixe || p.mince) return; var c = coupe(p, p.b[0][2] + 2);
      if (S.plaques.some(function (s) { return s.sol && Math.abs(s.haut - p.b[0][2]) < 4 && c.some(function (g) { return dedans(s.poly, (g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2); }); }) ||
        S.debout.some(function (o) { return o !== p && o.fixe && !o.mince && Math.abs(o.b[1][2] - p.b[0][2]) < 4 && Math.abs(o.dir[0] * p.dir[1] - o.dir[1] * p.dir[0]) < 0.1 && c.some(function (g) { return coupe(o, o.b[1][2] - 2).some(function (k) { return Math.hypot((g[0][0] + g[1][0] - k[0][0] - k[1][0]) / 2, (g[0][1] + g[1][1] - k[0][1] - k[1][1]) / 2) < 60; }); }); })) { p.fixe = true; tour = true; }
    }); }
    S.debout.forEach(function (p) { p.kg = volume(p.q) * 1e-9 * p.bois.ro; });
    S.plaques.forEach(function (s) { if (!s.sol) contacts(S, s, R); });
    // Le fond mince et un panneau que rien ne charge ne bougent pas.
    S.debout.forEach(function (p) { if (p.mince || !S.plaques.some(function (s) { return s.tient && s.appuis.some(function (a) { return a.p === p; }); })) p.fixe = true; });
    return S;
  }
  // Ce qui touche une plaque : un panneau contre son bord, dessous ou dessus. Chaque contact devient une file de points tenus.
  function contacts(S, s, R) {
    s.appuis = []; var zm = (s.bas + s.haut) / 2, socle = /^Dessous/.test(s.q.nom);
    S.debout.forEach(function (p) {
      // Le fond de 3 mm cloué derrière n'est compté que sous le caisson, où il tient avec la plinthe.
      if (p.mince && !(socle && s.bas > S.sol + 20)) return;
      if (p.b[1][2] < s.bas - 2 || p.b[0][2] > s.haut + 2 || p.b[1][0] < s.b[0][0] - 30 || p.b[0][0] > s.b[1][0] + 30 || p.b[1][1] < s.b[0][1] - 30 || p.b[0][1] > s.b[1][1] + 30) return;
      var pts = [], bord = coupe(p, zm), marge = p.ep / 2 + 4.5;
      function file(seg, f) { var l = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]), n = Math.max(1, Math.ceil(l / 30)); for (var k = 0; k <= n; k++) { var x = f([seg[0][0] + (seg[1][0] - seg[0][0]) * k / n, seg[0][1] + (seg[1][1] - seg[0][1]) * k / n]); if (x) pts.push(x); } }
      function dans(x) { return dedans(s.poly, x[0], x[1]) || versBord(s.poly, x[0], x[1]).d < 0.6 ? x : null; }
      bord.forEach(function (g) { file(g, function (x) { var v = versBord(s.poly, x[0], x[1]); return v.d <= marge ? v.p : null; }); });
      if (!bord.length || p.b[1][2] < s.haut || p.b[0][2] > s.bas || p.q.pts.length > 4) {
        coupe(p, s.bas - 2).forEach(function (g) { file(g, dans); });
        if (!/réglable/.test(s.q.nom)) coupe(p, s.haut + 2).forEach(function (g) { file(g, dans); });
      }
      // Un même point trouvé deux fois ne compte qu'une fois.
      pts = pts.filter(function (x, k) { return !pts.some(function (y, j) { return j < k && Math.hypot(x[0] - y[0], x[1] - y[1]) < 3; }); });
      if (pts.length < 2) return;
      var t = pts.map(function (x) { return (x[0] - p.pos[0]) * p.dir[0] + (x[1] - p.pos[1]) * p.dir[1]; }), lo = Math.min.apply(null, t), hi = Math.max.apply(null, t); if (hi - lo < 30) return;
      function au(v) { var k = t.indexOf(v); return pts[k]; }
      s.appuis.push({ p: p, pts: pts, t: t, seg: [au(lo), au(hi)], dessous: !bord.length && p.b[1][2] <= s.bas + 3 });
    });
    // Le tasseau du coin, vissé au mur sous le bord arrière de l'étagère, la porte sur toute sa longueur.
    R.pieces.forEach(function (r) {
      if (!r.mural) return; var c = boite(r), y = (c[0][1] + c[1][1]) / 2, pts = []; if (Math.abs(c[1][2] - s.bas) > 1 || c[0][0] < s.b[0][0] - 1 || c[1][0] > s.b[1][0] + 1 || y < s.b[0][1] || y > s.b[1][1]) return;
      var n = Math.max(1, Math.ceil((c[1][0] - c[0][0]) / 30)), pos = [(c[0][0] + c[1][0]) / 2, y]; for (var k = 0; k <= n; k++) pts.push([c[0][0] + (c[1][0] - c[0][0]) * k / n, y]);
      s.appuis.push({ p: { i: -1, q: r, fixe: true, b: c, dir: [1, 0], ep: 27, mince: false, pos: pos, pts: [] }, pts: pts, t: pts.map(function (x) { return x[0] - pos[0]; }), seg: [pts[0], pts[n]], dessous: true });
    });
    s.renforts = R.pieces.filter(function (r) { if (!/^Renfort/.test(r.nom) || r.raccord || r.mural) return false; var c = boite(r); return Math.abs(c[1][2] - s.bas) < 1 && c[0][0] >= s.b[0][0] - 1 && c[1][0] <= s.b[1][0] + 1; }).map(function (r) { var c = boite(r); return { y: (c[0][1] + c[1][1]) / 2, x0: c[0][0], x1: c[1][0], b: c[1][1] - c[0][1], h: c[1][2] - c[0][2], bois: bois(r.mat) || s.bois, piece: R.pieces.indexOf(r) }; });
    // Tenue par une seule ligne, elle tournerait : on ne sait pas dire par quoi elle est retenue.
    var Q = []; s.appuis.forEach(function (a) { Q.push(a.seg[0], a.seg[1]); });
    s.tient = Q.some(function (a) { return Q.some(function (b) { return Q.some(function (c) { return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 3000; }); }); });
  }

  // La plaque découpée en rectangles ; seize inconnues par rectangle (Bogner, Fox et Schmit), exactes pour une poutre.
  function grille(l, lo, hi, pas) {
    var v = l.filter(function (x) { return x > lo + 14 && x < hi - 14; }).sort(function (a, b) { return a - b; }), u = [lo], r = [];
    v.forEach(function (x) { if (x - u[u.length - 1] >= 14) u.push(x); }); u.push(hi);
    for (var i = 0; i + 1 < u.length; i++) { var n = Math.max(1, Math.ceil((u[i + 1] - u[i]) / pas - 0.05)); for (var k = 0; k < n; k++) r.push(u[i] + (u[i + 1] - u[i]) * k / n); } r.push(hi); return r;
  }
  var DEUX_SENS = { resineux: 30, chene: 15, noyer: 15 };   // le bois massif plie bien plus en travers de ses fibres
  var DEJA = {}, RANG = [];
  function retenir(cle, faire) { if (DEJA[cle]) return DEJA[cle]; RANG.push(cle); if (RANG.length > 80) delete DEJA[RANG.shift()]; return (DEJA[cle] = faire()); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function signature(s) { return JSON.stringify([s.poly.map(function (p) { return p.map(r1); }), s.ep, s.bois.nom, s.large, s.appuis.map(function (a) { return [a.p.fixe ? 1 : 0, a.p.dir.map(function (v) { return Math.round(v * 1e4); }), a.p.pos.map(r1), a.seg.map(function (p) { return p.map(r1); }), a.pts.length]; }), s.renforts.map(function (q) { return [r1(q.y), r1(q.x0), r1(q.x1), q.b, q.h, q.bois.nom]; })]); }
  function plaque(s) {
    s.large = !!s.q.fil || s.b[1][0] - s.b[0][0] >= s.b[1][1] - s.b[0][1]; s.cle = signature(s); var c = retenir(s.cle, function () { var t = { large: s.large, b: s.b, ep: s.ep, bois: s.bois, poly: s.poly, appuis: s.appuis, renforts: s.renforts, w: {} }; plaquer(t); mesurer(t); return t; });
    ["fx", "fy", "Ex", "Ey", "X", "Y", "n", "L", "K", "part", "ddl", "trouver", "resoudre", "fibre", "pts", "tension"].forEach(function (k) { s[k] = c[k]; });
    s.lien = c.lien.map(function (l, i) { return { a: s.appuis[i], c: l.c, k: l.k, phi: l.phi }; });
    // La réponse à une charge posée au même endroit est retenue elle aussi.
    s.sous = function (rects) { var k = rects ? JSON.stringify(rects.map(function (r) { return r.map(r1); })) : "tout"; return c.w[k] || (c.w[k] = s.resoudre(pousser(s, rects))); };
  }
  function plaquer(s) {
    var b = s.b, E = s.bois.E, cle = Object.keys(BOIS).filter(function (k) { return BOIS[k] === s.bois; })[0], iso = /agglo|mdf|osb/.test(cle), trav = DEUX_SENS[cle] || 1, large = s.large;   // le sens du fil, celui du plan de découpe
    var Ex = large ? E : E / trav, Ey = large ? E / trav : E, G2 = iso ? E / 2.6 : E / 16, J = s.ep * s.ep * s.ep / 12;
    s.fx = large || trav === 1 ? 1 : 6; s.fy = !large || trav === 1 ? 1 : 6; s.Ex = Ex; s.Ey = Ey;
    var lx = s.poly.map(function (p) { return p[0]; }), ly = s.poly.map(function (p) { return p[1]; });
    s.appuis.forEach(function (a) { if (Math.abs(a.p.dir[0]) < 0.02) { lx.push(a.seg[0][0]); ly.push(a.seg[0][1], a.seg[1][1]); } else if (Math.abs(a.p.dir[1]) < 0.02) { ly.push(a.seg[0][1]); lx.push(a.seg[0][0], a.seg[1][0]); } });
    var X = s.X = grille(lx, b[0][0], b[1][0], 95), Y = s.Y = grille(ly, b[0][1], b[1][1], 110), nx = X.length - 1, ny = Y.length - 1, n = (nx + 1) * (ny + 1) * 4, L = 4 * (ny + 2) + 4, K = new Float64Array(n * L), i, j;
    s.n = n; s.L = L; s.K = K; s.part = []; var cx = {}, cy = {};
    function mat(c, h) { var k = h.toFixed(4); return c[k] || (c[k] = { K: matK(h), M: matM(h), G: matG(h) }); }
    s.ddl = function (i, j) { var r = []; for (var b2 = 0; b2 < 4; b2++) for (var a = 0; a < 4; a++) r.push(4 * ((i + (a >> 1)) * (ny + 1) + j + (b2 >> 1)) + (a & 1) + 2 * (b2 & 1)); return r; };
    function plus(r, c, v) { if (r >= c) K[r * L + (r - c)] += v; }
    for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) {
      var hx = X[i + 1] - X[i], hy = Y[j + 1] - Y[j], f = 0; for (var u = 0; u < 4; u++) for (var v = 0; v < 4; v++) if (dedans(s.poly, X[i] + hx * (u + 0.5) / 4, Y[j] + hy * (v + 0.5) / 4)) f += 1 / 16;
      s.part.push(f < 0.1 ? 0 : f); if (f < 0.1) continue;
      var mx = mat(cx, hx), my = mat(cy, hy), D = s.ddl(i, j);
      for (var a = 0; a < 16; a++) for (var c = 0; c < 16; c++) { var ax = a & 3, ay = a >> 2, bx = c & 3, by = c >> 2; plus(D[a], D[c], f * J * (Ex * mx.K[ax][bx] * my.M[ay][by] + Ey * mx.M[ax][bx] * my.K[ay][by] + 4 * G2 * mx.G[ax][bx] * my.G[ay][by])); }
    }
    s.trouver = function (x, y) {   // le rectangle plein qui contient ce point, et le poids de ses seize inconnues
      var i0 = 0, j0 = 0, k; while (i0 < nx - 1 && X[i0 + 1] < x) i0++; while (j0 < ny - 1 && Y[j0 + 1] < y) j0++;
      var mieux = null; for (var di = -1; di <= 1; di++) for (var dj = -1; dj <= 1; dj++) { var ii = i0 + di, jj = j0 + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny || !s.part[ii * ny + jj]) continue; var ex = Math.max(X[ii] - x, 0, x - X[ii + 1]), ey = Math.max(Y[jj] - y, 0, y - Y[jj + 1]), d = ex + ey + (di || dj ? 1e-6 : 0); if (!mieux || d < mieux.d) mieux = { d: d, i: ii, j: jj }; }
      if (!mieux) return null; i0 = mieux.i; j0 = mieux.j; var hx = X[i0 + 1] - X[i0], hy = Y[j0 + 1] - Y[j0], nxv = herm(Math.max(0, Math.min(1, (x - X[i0]) / hx)), hx), nyv = herm(Math.max(0, Math.min(1, (y - Y[j0]) / hy)), hy), N = []; for (k = 0; k < 16; k++) N.push(nxv[k & 3] * nyv[k >> 2]); return { D: s.ddl(i0, j0), N: N };
    };
    // Le renfort collé dessous travaille avec l'étagère : ce qu'il ajoute à la raideur de la plaque, le long de son tracé.
    // Un tasseau de sapin, plus raide que l'aggloméré, compte pour une bande plus large. r.c : du milieu qui ne travaille pas au bas de la bande.
    s.renforts.forEach(function (r) {
      var W0 = b[1][1] - b[0][1], S0 = section([[W0, 0, s.ep]]), S1 = section([[W0, 0, s.ep], [r.b * r.bois.E / E, -r.h, 0]]), pl = E * (S1.I - S0.I); r.c = S1.c + r.h; r.sous = {};
      for (i = 0; i < nx; i++) { if (X[i + 1] < r.x0 + 1 || X[i] > r.x1 - 1) continue; j = 0; while (j < ny - 1 && Y[j + 1] < r.y) j++; var hx = X[i + 1] - X[i], hy = Y[j + 1] - Y[j], k = matK(hx); r.sous[i + "," + j] = 1; var ny1 = herm((r.y - Y[j]) / hy, hy), D = s.ddl(i, j); for (var a = 0; a < 16; a++) for (var c = 0; c < 16; c++) plus(D[a], D[c], pl * k[a & 3][c & 3] * ny1[a >> 2] * ny1[c >> 2]); }
    });
    // Les appuis : des ressorts très raides entre la plaque et la ligne du panneau (sa descente et sa bascule).
    s.lien = []; s.appuis.forEach(function (a) {
      var l = { fixe: a.p.fixe, c: [new Float64Array(n), new Float64Array(n)], k: [0, 0, 0] };
      a.pts.forEach(function (p, q) { var e = s.trouver(p[0], p[1]); if (!e) return; var v = a.t[q] / 100; for (var g = 0; g < 16; g++) { l.c[0][e.D[g]] += RAIDE * e.N[g]; l.c[1][e.D[g]] += RAIDE * e.N[g] * v; for (var h = 0; h < 16; h++) plus(e.D[g], e.D[h], RAIDE * e.N[g] * e.N[h]); } l.k[0] += RAIDE; l.k[1] += RAIDE * v; l.k[2] += RAIDE * v * v; });
      s.lien.push(l);
    });
    for (i = 0; i < n; i++) if (K[i * L] === 0) K[i * L] = 1;
    // Cholesky en bande.
    for (i = 0; i < n; i++) { var i0 = Math.max(0, i - L + 1); for (j = i0; j <= i; j++) { var som = K[i * L + i - j], j0 = Math.max(i0, j - L + 1); for (var k = j0; k < j; k++) som -= K[i * L + i - k] * K[j * L + j - k]; K[i * L + i - j] = j === i ? Math.sqrt(Math.max(som, 1e-9)) : som / K[j * L]; } }
    s.resoudre = function (f) { var x = Float64Array.from(f), i, k, v; for (i = 0; i < n; i++) { v = x[i]; for (k = Math.max(0, i - L + 1); k < i; k++) v -= K[i * L + i - k] * x[k]; x[i] = v / K[i * L]; } for (i = n - 1; i >= 0; i--) { v = x[i]; for (k = Math.min(n - 1, i + L - 1); k > i; k--) v -= K[k * L + k - i] * x[k]; x[i] = v / K[i * L]; } return x; };
    s.lien.forEach(function (l) { l.phi = l.fixe ? null : [s.resoudre(l.c[0]), s.resoudre(l.c[1])]; });
    return s;
  }
  function scal(a, b) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
  // La force (N) posée sur des rectangles [x0, x1, y0, y1], répartie ; total 1 N. Sans rectangle : toute la plaque.
  function pousser(s, rects) {
    var f = new Float64Array(s.n), X = s.X, Y = s.Y, ny = Y.length - 1, aire = 0;
    (rects || [[X[0], X[X.length - 1], Y[0], Y[ny]]]).forEach(function (r) { for (var i = 0; i < X.length - 1; i++) for (var j = 0; j < ny; j++) {
      var p = s.part[i * ny + j]; if (!p) continue; var a = Math.max(r[0], X[i]), b = Math.min(r[1], X[i + 1]), c = Math.max(r[2], Y[j]), d = Math.min(r[3], Y[j + 1]); if (b - a < 1e-6 || d - c < 1e-6) continue;
      var hx = X[i + 1] - X[i], hy = Y[j + 1] - Y[j], u1 = hermS((b - X[i]) / hx, hx), u0 = hermS((a - X[i]) / hx, hx), v1 = hermS((d - Y[j]) / hy, hy), v0 = hermS((c - Y[j]) / hy, hy), D = s.ddl(i, j); aire += p * (b - a) * (d - c);
      for (var k = 0; k < 16; k++) f[D[k]] += p * (u1[k & 3] - u0[k & 3]) * (v1[k >> 2] - v0[k >> 2]);
    } });
    if (aire) for (var q = 0; q < f.length; q++) f[q] /= aire; return f;
  }

  // Où l'on pose quelque chose sur une plaque : entre les panneaux qui se dressent dessus. Une niche est remplie à l'aplomb de ses
  // montants ; ce qui dépasse devant reste libre. y(x) rend [avant, arrière] de la place à cet endroit.
  function zones(S, s, R) {
    var z = s.haut + 10, b = s.b, murs = [], travers = [];
    S.debout.forEach(function (p) { if (p.mince) return; coupe(p, z).forEach(function (g) {
      var x0 = Math.min(g[0][0], g[1][0]), x1 = Math.max(g[0][0], g[1][0]), y0 = Math.min(g[0][1], g[1][1]), y1 = Math.max(g[0][1], g[1][1]); if (x1 < b[0][0] - 30 || x0 > b[1][0] + 30 || y1 < b[0][1] + 5 || y0 > b[1][1] - 5) return;
      if (Math.abs(p.dir[1]) > 0.7) { if (Math.min(y1, b[1][1]) - Math.max(y0, b[0][1]) > 60) murs.push({ x0: x0 - p.ep / 2, x1: x1 + p.ep / 2, av: y0 }); } else travers.push({ x0: x0, x1: x1, y: (y0 + y1) / 2, e: p.ep / 2 });
    }); });
    murs.sort(function (a, c) { return a.x0 - c.x0; }); var l = [], x = b[0][0], av = null;
    murs.concat([{ x0: b[1][0], x1: b[1][0], av: null }]).forEach(function (m) {
      if (Math.min(m.x0, b[1][0]) - x > 80) l.push({ x0: x, x1: Math.min(m.x0, b[1][0]), av: av == null ? m.av : m.av == null ? av : Math.max(av, m.av) });
      if (m.x1 > x) { x = m.x1; av = m.av; }
    });
    l.forEach(function (o) {
      var T = travers.filter(function (t) { return Math.min(t.x1, o.x1) - Math.max(t.x0, o.x0) > 0.5 * (o.x1 - o.x0); });
      o.y = function (x) { var d = profondeur(s.poly, Math.max(b[0][0] + 0.5, Math.min(b[1][0] - 0.5, x))); if (!d) return null; var a = Math.max(d[0], o.av == null ? -1e9 : o.av), c = d[1], m = (a + c) / 2; T.forEach(function (t) { if (t.y > m) c = Math.min(c, t.y - t.e); else a = Math.max(a, t.y + t.e); }); return c - a > 50 ? [a, c] : null; };
    });
    // L'aile d'un L ouverte vers l'intérieur se remplit le long de son côté ouvert, le dos des livres vers l'intérieur. Sa place se compte
    // en y, sa profondeur en x : tourne dit de quel côté (voir auMonde).
    (R.ailes || []).forEach(function (a) {
      if (z < a.bas - 40 || z > a.haut + 60) return; var y0 = Math.max(a.y0, b[0][1]), y1 = Math.min(a.y1, b[1][1]), xm = (a.x0 + a.x1) / 2; if (xm < b[0][0] || xm > b[1][0]) return;
      // Coin ouvert : la partie du fond va d'un bout à l'autre, et l'aile s'arrête devant elle.
      if (!a.ferme) l.forEach(function (o) { if (Math.min(o.x1, a.x1) - Math.max(o.x0, a.x0) < 30) return; var f = o.y; o.coin = true; o.y = function (x) { var d = f(x); if (!d || x < a.x0 - 2 || x > a.x1 + 2) return d; var v = Math.max(d[0], a.y1 - 10); return d[1] - v > 50 ? [v, d[1]] : null; }; });
      if (y1 - y0 < 80) return; var coupesA = travers.filter(function (t) { return Math.min(t.x1, a.x1) - Math.max(t.x0, a.x0) >= 0.5 * (a.x1 - a.x0) && t.y > y0 - 30 && t.y < y1 + 30; }).sort(function (t, u) { return t.y - u.y; });
      var x0 = Math.max(a.x0, b[0][0]), x1 = Math.min(a.x1, b[1][0]); murs.forEach(function (m) { if (m.av > y1 - 40) return; if (m.x1 > x0 && m.x1 < xm) x0 = m.x1; if (m.x0 < x1 && m.x0 > xm) x1 = m.x0; });
      if (x1 - x0 < 50) return; var s0 = a.droite ? 1 : -1;
      l = l.map(function (o) { if (o.coin) return o; if (a.droite ? o.x1 <= a.x0 + 2 : o.x0 >= a.x1 - 2) return o; if (a.droite) o.x1 = a.x0; else o.x0 = a.x1; return o; }).filter(function (o) { return o.x1 - o.x0 > 80; });
      var u = y0; coupesA.map(function (t) { return [t.y - t.e, t.y + t.e]; }).concat([[y1, y1]]).forEach(function (t) { if (t[0] - u >= 80) l.push({ x0: u, x1: Math.min(t[0], y1), tourne: s0, y: function () { return a.droite ? [x0, x1] : [-x1, -x0]; } }); u = Math.max(u, t[1]); });
    });
    // Une place déjà prise par un tiroir ne reçoit rien d'autre.
    return l.filter(function (o) { if (o.tourne) return true; var d = o.y((o.x0 + o.x1) / 2); return d && !R.pieces.some(function (q) { if (!q.glisse) return false; var c = boite(q); return c[0][2] < s.haut + 200 && c[1][2] > s.haut + 2 && Math.min(c[1][0], o.x1) - Math.max(c[0][0], o.x0) > 30 && Math.min(c[1][1], d[1]) - Math.max(c[0][1], d[0]) > 30; }); });
  }
  // Un rectangle [le long de la place, puis en profondeur] remis dans le meuble : [x0, x1, y0, y1].
  function auMonde(o, r) { return !o.tourne ? r : o.tourne > 0 ? [r[2], r[3], r[0], r[1]] : [-r[3], -r[2], r[0], r[1]]; }
  // Les rectangles où pèse ce qu'on voit posé : les livres à l'avant de leur niche, le reste au milieu, une charge seule au plus long.
  function empreinte(zs, ch) {
    var r = [], livres = ch === CHARGES.livres;
    if (ch.centre) { var z = zs.slice().sort(function (a, b) { return b.x1 - b.x0 - a.x1 + a.x0; })[0], xm = (z.x0 + z.x1) / 2, d = z.y(xm), l = Math.min(125, (z.x1 - z.x0) / 2 - 5), m = (d[0] + d[1]) / 2, p = Math.min(125, (d[1] - d[0]) / 2); z.seule = true; return [auMonde(z, [xm - l, xm + l, m - p, m + p])]; }
    zs.forEach(function (z) { var n = Math.max(1, Math.round((z.x1 - z.x0) / 90)); for (var i = 0; i < n; i++) { var a = z.x0 + (z.x1 - z.x0) * i / n, b = z.x0 + (z.x1 - z.x0) * (i + 1) / n, d = z.y((a + b) / 2); if (!d) continue; var h = d[1] - d[0], p = livres ? Math.min(180, h - 30) : Math.min(250, h - 10), c = livres ? d[0] + 12 : (d[0] + d[1] - p) / 2; r.push(auMonde(z, [a, b, c, c + Math.max(20, p)])); } });
    return r;
  }
  // Entre quels appuis un point se trouve : les deux qu'il a de part et d'autre, ou, au bout d'un débord, le plus proche.
  function portees(s, x, y, fermes) {
    var g = null, d = null, av = null, ar = null, p = null;
    s.appuis.forEach(function (a, rang) {
      if (fermes && !a.p.fixe) return; var A = a.seg[0], B = a.seg[1], dx = B[0] - A[0], dy = B[1] - A[1], n = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (y - A[1]) * dy) / n)), q = [A[0] + dx * t, A[1] + dy * t], e = Math.hypot(q[0] - x, q[1] - y); if (!p || e < p.d) p = { d: e, a: rang, p: q };
      var debord = Math.abs(dy) > Math.abs(dx) ? Math.abs(q[1] - y) : Math.abs(q[0] - x); if (debord > 30) return;
      if (Math.abs(dy) > Math.abs(dx)) { if (q[0] <= x && (!g || q[0] > g.p[0])) g = { a: rang, p: q }; if (q[0] >= x && (!d || q[0] < d.p[0])) d = { a: rang, p: q }; }
      else { if (q[1] <= y && (!av || q[1] > av.p[1])) av = { a: rang, p: q }; if (q[1] >= y && (!ar || q[1] < ar.p[1])) ar = { a: rang, p: q }; }
    });
    var lx = g && d ? d.p[0] - g.p[0] : 1e9, ly = av && ar ? ar.p[1] - av.p[1] : 1e9;
    if (lx <= ly && lx < 1e9) return { L: lx, a: g, b: d, f: lx ? (x - g.p[0]) / lx : 0 }; if (ly < 1e9) return { L: ly, a: av, b: ar, f: ly ? (y - av.p[1]) / ly : 0, travers: true };
    // Rien en face : la planche dépasse de son appui jusqu'à son bord, et c'est toute cette longueur qui compte. Juste à côté de
    // l'appui elle est déjà en pente, ce n'est pas un petit morceau qui plie (le coin ouvert d'un L).
    if (fermes) return null; var bord = p.d < 1 ? 0 : jusquAuBord(s.poly, p.p, x, y); return { L: 2 * Math.max(p.d, bord), a: p, b: p, f: 0, debord: Math.max(p.d, bord) };
  }
  // De o vers (x, y) et au-delà : la distance où l'on sort du contour.
  function jusquAuBord(P, o, x, y) {
    var d = Math.hypot(x - o[0], y - o[1]), ux = (x - o[0]) / d, uy = (y - o[1]) / d, m = 1e9;
    for (var i = 0, j = P.length - 1; i < P.length; j = i++) {
      var a = P[j], b = P[i], ex = b[0] - a[0], ey = b[1] - a[1], den = ux * ey - uy * ex; if (Math.abs(den) < 1e-9) continue;
      var t = ((a[0] - o[0]) * ey - (a[1] - o[1]) * ex) / den, k = ((a[0] - o[0]) * uy - (a[1] - o[1]) * ux) / den; if (t >= d - 0.5 && k > -1e-6 && k < 1 + 1e-6) m = Math.min(m, t);
    }
    return m < 1e9 ? m : d;
  }
  // Les points où l'on regarde la plaque (flèche) et ceux où l'on regarde le bois (contrainte).
  function mesurer(s) {
    var X = s.X, Y = s.Y, ny = Y.length - 1; s.pts = []; s.tension = []; var vus = {};
    for (var i = 0; i < X.length - 1; i++) for (var j = 0; j < ny; j++) {
      if (!s.part[i * ny + j]) continue; var hx = X[i + 1] - X[i], hy = Y[j + 1] - Y[j], D = s.ddl(i, j);
      for (var u = 0; u <= 2; u++) for (var v = 0; v <= 2; v++) { var c = (i * 2 + u) + "," + (j * 2 + v); if (vus[c]) continue; vus[c] = 1; var x = X[i] + hx * u / 2, y = Y[j] + hy * v / 2; if (s.part[i * ny + j] < 0.99 && !dedans(s.poly, x, y) && versBord(s.poly, x, y).d > 1) continue; var p = portees(s, x, y), q = [], pf = null; if (p.L >= 80) q.push(p);
        // Un appui qui descend lui-même ne redresse pas la planche : on la regarde aussi entre ceux qui ne bougent pas.
        if (!s.appuis[p.a.a].p.fixe || !s.appuis[p.b.a].p.fixe) { pf = portees(s, x, y, true); if (pf && pf.L >= 80) q.push(pf); } if (!q.length) continue; var N = [], a = herm(u / 2, hx), b = herm(v / 2, hy); for (var k = 0; k < 16; k++) N.push(a[k & 3] * b[k >> 2]); q.forEach(function (o) { s.pts.push({ x: x, y: y, D: D, N: N, p: o }); }); }
      var bandes = s.renforts.filter(function (r) { return r.sous[i + "," + j]; });
      [0.2113, 0.7887].forEach(function (tx) { [0.2113, 0.7887].forEach(function (ty) { var a = herm(tx, hx), b = herm(ty, hy), a2 = herm2(tx, hx), b2 = herm2(ty, hy), nx = [], nn = []; for (var k = 0; k < 16; k++) { nx.push(a2[k & 3] * b[k >> 2]); nn.push(a[k & 3] * b2[k >> 2]); } s.tension.push({ D: D, kx: nx, ky: nn, r: bandes }); }); });
    }
  }
  function valeur(e, N, w) { var v = 0; for (var k = 0; k < 16; k++) v += N[k] * w[e.D[k]]; return v; }

  // Le meuble chargé : kgs[j], ce que porte la plaque j. Rend, pour chaque plaque, la flèche du premier jour et celle des années,
  // et de combien chaque panneau descend (un montant posé sur un plateau qui plie descend avec lui).
  function resoudreMeuble(S, kgs, chs) {
    var mob = S.debout.filter(function (p) { return !p.fixe; }), P = S.plaques.filter(function (s) { return s.K; }), m = mob.length * 2; mob.forEach(function (p, i) { p.rang = i; });
    function systeme(ech) {
      var M = [], i; for (i = 0; i < m; i++) { M.push(new Float64Array(m)); M[i][i] = 1e-4; }
      P.forEach(function (s, j) { s.lien.forEach(function (a) { if (!a.phi) return; s.lien.forEach(function (b) { if (!b.phi) return; var ra = a.a.p.rang * 2, rb = b.a.p.rang * 2; for (var u = 0; u < 2; u++) for (var v = 0; v < 2; v++) M[ra + u][rb + v] += ((a === b ? a.k[u + v] : 0) - scal(a.c[u], b.phi[v])) / ech[j]; }); }); });
      var perm = []; for (i = 0; i < m; i++) { var piv = i, k, c; for (k = i + 1; k < m; k++) if (Math.abs(M[k][i]) > Math.abs(M[piv][i])) piv = k; var t = M[i]; M[i] = M[piv]; M[piv] = t; perm.push(piv); for (k = i + 1; k < m; k++) { var f = M[k][i] = M[k][i] / M[i][i]; if (f) for (c = i + 1; c < m; c++) M[k][c] -= f * M[i][c]; } }
      return function (r) { var x = Array.from(r), i, k; for (i = 0; i < m; i++) { var t = x[i]; x[i] = x[perm[i]]; x[perm[i]] = t; for (k = i + 1; k < m; k++) x[k] -= M[k][i] * x[i]; } for (i = m - 1; i >= 0; i--) { for (k = i + 1; k < m; k++) x[i] -= M[i][k] * x[k]; x[i] /= M[i][i]; } return x; };
    }
    function pousse(s, w, r, k) { s.lien.forEach(function (l) { if (!l.phi) return; var d = l.a.p.rang * 2; r[d] += k * scal(l.c[0], w); r[d + 1] += k * scal(l.c[1], w); }); return r; }
    function champ(s, w, k, u) { var r = new Float64Array(s.n), i; if (k) for (i = 0; i < s.n; i++) r[i] = k * w[i]; s.lien.forEach(function (l) { if (!l.phi) return; var d = l.a.p.rang * 2, a = u[d], b = u[d + 1]; for (var i = 0; i < s.n; i++) r[i] += a * l.phi[0][i] + b * l.phi[1][i]; }); return r; }
    function zero() { return new Float64Array(m); }
    var un = P.map(function () { return 1; }), lent = P.map(function (s) { return 1 + (chs[S.plaques.indexOf(s)] && chs[S.plaques.indexOf(s)].court ? 0 : 0.8 * s.bois.fl); }), vieux = P.map(function (s) { return 1 + (chs[S.plaques.indexOf(s)] && chs[S.plaques.indexOf(s)].court ? 0 : s.bois.fl); });
    var jour = systeme(un), ans = systeme(lent), poids1 = systeme(vieux), rc = zero(), rp = zero();
    P.forEach(function (s) { var kg = kgs[S.plaques.indexOf(s)] * G; pousse(s, s.w1, rc, kg); pousse(s, s.wp, rp, s.poids); }); mob.forEach(function (p) { rp[p.rang * 2] += p.kg * G; });
    var uj = jour(rc), ua = ans(rc), up = poids1(rp), upj = jour(rp);
    P.forEach(function (s, j) {
      var kg = kgs[S.plaques.indexOf(s)] * G, seul = pousse(s, s.w1, zero(), 1), sj = jour(seul), sa = ans(seul);
      s.jour = champ(s, s.w1, kg, uj); s.ans = champ(s, s.w1, kg * lent[j], ua); s.propre = champ(s, s.wp, s.poids * vieux[j], up); s.propreJour = champ(s, s.wp, s.poids, upj);
      s.unJour = champ(s, s.w1, G, sj.map(function (v) { return v * G; })); s.unAns = champ(s, s.w1, G * lent[j], sa.map(function (v) { return v * G; }));
      s.u = { jour: uj, ans: ua, propre: up, unJour: sj.map(function (v) { return v * G; }), unAns: sa.map(function (v) { return v * G; }) };
    });
    mob.forEach(function (p) { var d = p.rang * 2; p.desc = [ua[d] + up[d], ua[d + 1] + up[d + 1]]; }); S.debout.forEach(function (p) { if (p.fixe) p.desc = [0, 0]; });
    return Math.max.apply(null, [0].concat(Array.from(ua), Array.from(up)).map(Math.abs)) < 2000;
  }
  function bouge(p, u, q) { if (p.fixe) return 0; var t = (q[0] - p.pos[0]) * p.dir[0] + (q[1] - p.pos[1]) * p.dir[1]; return u[p.rang * 2] + u[p.rang * 2 + 1] * t / 100; }
  // Ce que la plaque perd de droiture en un point : sa descente, moins celle de la ligne tendue entre ses appuis.
  function ecartDe(s, e, w, u) { var a = bouge(s.appuis[e.p.a.a].p, u, e.p.a.p), b = bouge(s.appuis[e.p.b.a].p, u, e.p.b.p); return valeur(e, e.N, w) - a - (b - a) * e.p.f; }
  function jugerPlaque(el, kg, ch) {
    var s = el.plaque, B = el.bois, k = ch.court ? B.kc : B.kl, fd = B.f * k / B.g, autres = el.kg0, pire = null, droit = 1e9, plie = 1e9, casse = 1e9;
    s.pts.forEach(function (e) {
      var a1 = ecartDe(s, e, s.unAns, s.u.unAns), t1 = ecartDe(s, e, s.ans, s.u.ans) + (kg - autres) * a1, p1 = ecartDe(s, e, s.propre, s.u.propre), aj = ecartDe(s, e, s.unJour, s.u.unJour), tj = ecartDe(s, e, s.jour, s.u.jour) + (kg - autres) * aj, L = e.p.L;
      if (a1 > L * 1e-8) droit = Math.min(droit, (L / DROIT - (t1 - kg * a1)) / a1); else if (t1 > L / DROIT) droit = 0;
      if (aj > L * 1e-8) plie = Math.min(plie, (L / PLIE - (tj - kg * aj)) / aj); else if (tj > L / PLIE) plie = 0;
      var f = (t1 + p1) / L; if (!pire || f > pire.f) pire = { f: f, e: e, fin: t1 + p1, inst: tj };
    });
    // La planche dans ses deux sens ; la bande collée dessous, dans sa longueur, là où elle passe.
    s.tension.forEach(function (e) { [["kx", s.Ex, s.fx], ["ky", s.Ey, s.fy]].concat((e.r || []).map(function (r) { return ["kx", r.bois.E, 1, r.c, r.bois.f * (ch.court ? r.bois.kc : r.bois.kl) / r.bois.g]; })).forEach(function (d) {
      var c = d[3] || s.ep / 2, m = d[1] * c, a = valeur(e, e[d[0]], s.unJour) * m, t = valeur(e, e[d[0]], s.jour) * m + (kg - autres) * a, p = valeur(e, e[d[0]], s.propreJour) * m, o = 1.35 * p + 1.5 * (t - kg * a), lim = (d[4] || fd) / d[2];
      // Les autres charges et celle-ci s'ajoutent, dans un sens ou dans l'autre.
      if (Math.abs(a) > 1e-9) casse = Math.min(casse, Math.max(0, ((a > 0 ? lim : -lim) - o) / (1.5 * a))); else if (Math.abs(o) > lim) casse = 0;
    }); });
    if (!pire) { el.L = Math.min(s.b[1][0] - s.b[0][0], s.b[1][1] - s.b[0][1]); el.x0 = s.b[0][0]; el.x1 = s.b[1][0]; pire = { inst: 0, fin: 0 }; } else { el.L = pire.e.p.L; el.debord = pire.e.p.debord || 0; el.x0 = pire.e.p.a.p[0]; el.x1 = pire.e.p.b.p[0]; el.enTravers = !!pire.e.p.travers; }
    droit = Math.max(0, droit); var limite = Math.max(0, Math.min(casse, plie));
    return { kg: kg, inst: Math.max(0, pire.inst), fin: Math.max(0, pire.fin), droit: droit, limite: limite, casse: casse < plie, etat: kg > limite || casse === 0 || plie === 0 ? "trop" : droit <= 0 || kg > droit * 1.02 ? "plie" : "bien" };   // vide, une planche peut plier sous le montant posé dessus
  }

  // Le meuble et ce qu'on pose dessus, du bas en haut. choix : voir analyser.
  function analyserMeuble(R, ch, choix) {
    var S = charpente(R), kgs = [], chs = [], l = [];
    S.plaques.forEach(function (s, j) {
      var q = s.q, el = s.el = { cle: q.cle, piece: s.i, nom: q.nom, rep: q.rep, bois: s.bois, mat: q.mat, dessus: s.haut, bornes: s.b, plaque: s, sol: s.sol }; if (s.aussi) el.avec = s.aussi; kgs[j] = 0; chs[j] = ch;
      el.zones = zones(S, s, R); if (s.sol) { el.charge = ch.centre ? null : ch; return; }
      if (!s.tient) { el.inconnu = "un bout ne repose sur aucun panneau vertical"; el.tombe = true; l.push(el); return; }
      var c = el.charge = /^Dessus/.test(q.nom) && s.haut - S.sol > 1400 && !ch.centre ? CHARGES.objets : ch, lon = el.zones.reduce(function (t, z) { return t + z.x1 - z.x0; }, 0); chs[j] = c;
      var kg = (choix.kg || {})[el.cle]; if (kg == null) kg = c.kg != null ? c.kg : Math.max(1, Math.round(c.lin * lon / 1000)); kgs[j] = el.zones.length ? kg : 0; el.libre = lon;
      plaque(s); s.poids = (s.aussi || []).reduce(function (t, k) { return t + volume(R.pieces[k]); }, volume(q)) * 1e-9 * s.bois.ro * G; s.wp = s.sous(null); s.w1 = s.sous(el.zones.length ? empreinte(el.zones, c) : null); l.push(el);
    });
    var ok = resoudreMeuble(S, kgs, chs);
    l = l.filter(function (el) {
      if (el.inconnu) return true; if (!ok) { el.inconnu = "ce qui porte cette planche ne descend pas jusqu'au sol"; return true; }
      el.kg0 = kgs[S.plaques.indexOf(el.plaque)]; el.res = jugerPlaque(el, el.kg0, el.charge); return el.zones.length || el.res.etat !== "bien";
    });
    return { S: S, elements: l, ok: ok };
  }
  // De combien (mm) le point (x, y, z) de la pièce i descend, une fois tout chargé. Rien ne bouge : null.
  function mouvementDe(S, R) {
    var par = {}; S.plaques.forEach(function (s) { if (s.K) par[s.i] = { plaque: s, f: function (x, y) { var e = s.trouver(x, y); return e ? valeur(e, e.N, s.ans) + valeur(e, e.N, s.propre) : 0; } }; else if (!s.sol) par[s.i] = null; });
    S.plaques.forEach(function (s) { (s.aussi || []).forEach(function (k) { par[k] = par[s.i]; }); });
    S.debout.forEach(function (p) { if (!p.fixe) par[p.i] = { f: function (x, y) { return p.desc[0] + p.desc[1] * ((x - p.pos[0]) * p.dir[0] + (y - p.pos[1]) * p.dir[1]) / 100; } }; });
    S.plaques.forEach(function (s) { (s.renforts || []).forEach(function (r) { if (par[s.i]) par[r.piece] = { plaque: s, f: function (x) { return par[s.i].f(x, r.y); } }; }); });
    R.pieces.forEach(function (q, i) {
      if (par[i] !== undefined || S.debout.some(function (p) { return p.i === i; }) && !/^Fond/.test(q.nom)) return; var b = boite(q);
      if (/^Fond/.test(q.nom) && q.ep < 10) {   // cloué derrière : son bord du haut suit le dessus
        var t = S.plaques.filter(function (s) { return s.K && Math.abs(s.haut - b[1][2]) < 40 && s.b[0][0] < b[1][0] && s.b[1][0] > b[0][0]; })[0]; if (t) par[i] = { bande: true, f: function (x, y, z) { return par[t.i].f(Math.max(t.b[0][0], Math.min(t.b[1][0], x)), Math.min(y, t.b[1][1])) * Math.max(0, Math.min(1, (z - b[0][2]) / (b[1][2] - b[0][2]))); } }; return;
      }
      // Portes, façades, tiroirs et poignées suivent les panneaux qui les portent, à gauche et à droite.
      var g = null, d = null; S.debout.forEach(function (p) { if (p.mince || Math.abs(p.dir[1]) < 0.7 || Math.min(p.b[1][2], b[1][2]) - Math.max(p.b[0][2], b[0][2]) < 0.4 * (b[1][2] - b[0][2])) return; var x = p.pos[0]; if (x <= b[0][0] + 30 && (!g || x > g.pos[0])) g = p; if (x >= b[1][0] - 30 && (!d || x < d.pos[0])) d = p; });
      if (!g && !d || (!g || g.fixe) && (!d || d.fixe)) return; var G1 = g || d, D1 = d || g; par[i] = { f: function (x) { var a = G1.desc[0], c = D1.desc[0], n = D1.pos[0] - G1.pos[0]; return n ? a + (c - a) * Math.max(0, Math.min(1, (x - G1.pos[0]) / n)) : a; } };
    });
    return function (i) { return par[i] || null; };
  }

  // ------------------------------------------------------------ poids et basculement
  function volume(q) { var s = 0, p = q.pts; for (var i = 0; i < p.length; i++) { var a = p[i], c = p[(i + 1) % p.length]; s += a[0] * c[1] - c[0] * a[1]; } return Math.abs(s) / 2 * q.ep; }
  function poids(R) {
    var m = 0, y = 0;
    R.pieces.forEach(function (q) {
      var B = bois(q.mat); if (!B) return;
      var k = volume(q) * 1e-9 * B.ro, b = boite(q); m += k; y += k * (b[0][1] + b[1][1]) / 2;
    });
    return { kg: m, y: m ? y / m : 0 };
  }
  // La force qui, tirée vers soi en haut du meuble vide, le fait partir en avant. Le bas avant sert de charnière.
  function basculement(R) {
    if ((R.gen !== "meuble" && R.gen !== "dessin") || R.params.pose === "mur") return null;
    var p = poids(R), sol = 1e9, av = 1e9, haut = 0;
    R.pieces.forEach(function (q) { if (/Porte|Abattant|Façade|Poignée/.test(q.nom)) return; var b = boite(q); sol = Math.min(sol, b[0][2]); haut = Math.max(haut, b[1][2]); });
    R.pieces.forEach(function (q) { if (/Porte|Abattant|Façade|Poignée/.test(q.nom)) return; var b = boite(q); if (b[0][2] < sol + 3) av = Math.min(av, b[0][1]); });
    var h = Math.min(haut - sol, 1500);   // on tire à hauteur de bras
    var kg = Math.max(0, p.kg * (p.y - av) / h);
    return { kg: kg, h: h, haut: haut - sol, mur: haut - sol > 900 || kg < 12, poids: p.kg };
  }

  // La terre d'un bac pousse les planches : pression au repos (la moitié du poids de la terre mouillée au-dessus).
  function terre(R) {
    var B = BOIS.dehors, L = R.dims[0], H = R.dims[2], ajoure = !!R.params.ajoure, mil = R.pieces.filter(function (q) { return q.nom === "Pied du milieu"; }).length / 2;
    var portee = mil ? Math.max(L / (mil + 1) - 27 - 45 - 45 / 2, mil > 1 ? L / (mil + 1) - 45 : 0) : L - 2 * (27 + 45), prof = Math.max(0, H - 145 / 2) / 1000, ro = ajoure ? 700 : 1700, q = 0.5 * ro * G * prof * 0.145;   // N par mètre
    var S = section([[145, 0, 27]]), r = poutre(q * portee / 1000, portee, S, B.E, false), fd = B.f * B.kl / B.g, fin = r.fleche * (1 + 0.8 * B.fl);
    var i = -1; R.pieces.forEach(function (x, k) { if (i < 0 && x.nom === "Planche de long côté") i = k; });
    return { cle: R.pieces[i].cle, piece: i, nom: "La planche du bas, long côté", bois: B, mat: "cl4_145", L: portee, x0: 72, x1: 72 + portee, S: S, terre: true, ajoure: ajoure,
      bornes: boite(R.pieces[i]), dessus: 145, res: { inst: r.fleche, fin: fin, contrainte: r.contrainte, etat: r.contrainte * 1.35 > fd || fin > portee / 60 ? "trop" : fin > portee / 150 ? "plie" : "bien" } };
  }

  var PAS_ICI = {
    plateau: "Un plan de travail tient par ce qui le porte : les meubles, les consoles ou les tasseaux, et leur écartement. Aplomb ne les connaît pas. Garde un appui tous les 60 cm, et un autre sous chaque joint entre deux parties.",
    abri: "La neige, le vent et la façon dont l'abri tient au sol comptent plus que le bois : Aplomb ne sait pas les estimer honnêtement.",
    poulailler: "La neige, le vent et le sol comptent plus que le bois : Aplomb ne sait pas les estimer honnêtement.",
    carport: "Neige, vent, plots, ancrages et assemblages décident de sa tenue. C'est à un charpentier de le vérifier, avant d'acheter."
  };
  // L'analyse d'un projet calculé (R) sous une charge : type (CHARGES) et kg par élément ({ cle: kg }) si on les a changés.
  function analyser(R, pr, choix) {
    choix = choix || {};
    var r = { poids: poids(R).kg, elements: [], bascule: null, impossible: "" };
    if (PAS_ICI[pr.gen]) { r.impossible = PAS_ICI[pr.gen]; return r; }
    if (pr.gen === "bac") { r.elements = [terre(R)]; r.terre = true; return r; }
    var type = CHARGES[choix.type] ? choix.type : chargesDe(pr)[0], ch = CHARGES[type];
    r.type = type; r.charge = ch;
    if (R.gen === "meuble" || R.gen === "dessin") { var m = analyserMeuble(R, ch, choix); r.elements = m.elements; r.meuble = m; if (m.ok) r.bouge = mouvementDe(m.S, R); r.bascule = basculement(R); return r; }
    r.elements = elements(R).map(function (el) {
      if (el.inconnu) return el;
      // Une tablette basse porte des chaussures ou des caisses, pas la personne assise au-dessus ; le haut d'une bibliothèque, des objets.
      var c = el.basse || (/^Dessus/.test(el.nom) && el.dessus > 1400 && !ch.centre) ? CHARGES.objets : ch, lon = el.travers ? el.bornes[1][0] - el.bornes[0][0] : el.bornes[1][0] - el.bornes[0][0];
      var kg = (choix.kg || {})[el.cle]; if (kg == null) kg = c.kg != null ? c.kg : Math.max(1, Math.round(c.lin * lon / 1000));
      el.charge = c;
      // Un plateau sur sa ceinture reçoit la charge répartie sur toute sa longueur : seule la part d'une bande de 40 cm le fait plier.
      // Une étagère sur plusieurs appuis : la portée la plus longue porte sa part.
      var part = c.centre ? 1 : el.travers ? Math.min(1, 400 / lon) : Math.min(1, (el.L + 40) / lon), res = juger(el, kg * part, c);
      if (part < 1) { res.kg = kg; res.droit /= part; res.limite /= part; }
      el.res = res; return el;
    });
    r.bascule = basculement(R);
    return r;
  }
  function pire(an) {
    var o = { trop: 3, plie: 2, bien: 1 }, m = null;
    an.elements.forEach(function (e) { if (e.res && (!m || o[e.res.etat] > o[m.res.etat] || (e.res.etat === m.res.etat && e.res.fin / e.L > m.res.fin / m.L))) m = e; });
    return m;
  }

  // ------------------------------------------------------------ renforcer
  // Chaque idée est essayée pour de vrai sur une copie du projet : on ne propose que ce qui améliore, avec le résultat recalculé.
  function* chercher(pr, choix) {
    var A = window.Atelier, R0 = A.calculer(pr), a0 = analyser(R0, pr, choix), p0 = pire(a0), l = [];
    if (!p0 || p0.res.etat === "bien") return l;
    function fermetures(R) { return R.pieces.filter(function (q) { return /^Porte|^Abattant|^Façade/.test(q.nom); }).length; }
    function essayer(titre, texte, f) {
      var c = A.copie(pr); if (f(c) === false) return;
      var R = A.calculer(c); if (R.bloquants.length > R0.bloquants.length || fermetures(R) !== fermetures(R0)) return;
      var p = pire(analyser(R, c, choix)); if (!p || p.res.fin > p0.res.fin * 0.8) return;
      l.push({ titre: titre, texte: texte, avant: p0.res.fin, apres: p.res.fin, etat: p.res.etat, prix: Math.round((R.budget - R0.budget) / 5) * 5, appliquer: f });
    }
    if (pr.gen === "meuble") {
      if (!pr.params.renfort) { yield; essayer("Coller un renfort dessous", "Une bande de 4 cm, sur chant, sous le bord avant de chaque étagère.", function (c) { c.params.renfort = true; }); }
      yield; essayer("Ajouter une séparation au milieu", "Elle coupe la portée en deux.", function (c) {
        var q = R0.pieces[p0.piece]; if (!q) return false;
        var xm = (p0.x0 + p0.x1) / 2 / c.params.L, uid = String(q.uid || ""), t = (c.layout.etageres || []).filter(function (e) { return uid.indexOf("etagere:" + e.id) === 0; })[0];
        if (!A.cases(c.layout, true).every(function (k) { return xm <= k.x0 || xm >= k.x1 || A.typeCase(c, k) === "ouvert"; })) return false;
        if (!t && !/^Dessus/.test(q.nom)) return false;
        c.layout.montants.push({ x: Math.round(xm * 1000) / 1000, y0: 0, y1: 1 });
      });
    }
    if (pr.gen === "dessin" && !pr.params.renfort && /^Étagère/.test(p0.nom) && (R0.ailes || []).some(function (a) { return !a.ferme && p0.bornes[0][1] < a.y1 - 30 && p0.bornes[1][1] > a.y1 + 60; })) { yield; essayer("Mettre un renfort dessous", "Un tasseau de 27 mm, collé et vissé sous le bord de l'étagère du coin. L'espace reste libre.", function (c) { c.params.renfort = true; }); }
    // Sur un meuble dessiné : un montant au milieu de la portée, de la planche du dessous jusqu'à celle qui plie.
    if (pr.gen === "dessin" && pr.dessin && pr.dessin.segments && p0.plaque && !p0.debord && !p0.enTravers) {
      var xs = (p0.x0 + p0.x1) / 2, S0 = a0.meuble.S, s1 = p0.plaque;
      // La planche posée juste dessous, d'où part la séparation.
      function socle(s0) { var ys = (s0.b[0][1] + s0.b[1][1]) / 2; return S0.plaques.filter(function (s) { return s.haut < s0.bas - 60 && s.b[0][0] < xs && s.b[1][0] > xs && s.b[0][1] < ys && s.b[1][1] > ys; }).sort(function (a, b) { return b.haut - a.haut; })[0]; }
      function v(c, z) { return [Math.round(xs / c.params.L * 1e4) / 1e4, Math.round((z - S0.sol) / c.params.H * 1e4) / 1e4]; }
      // Toutes les planches qui plient à cet endroit : n'en soulager qu'une laisserait l'autre aussi pliée.
      var plient = a0.elements.filter(function (e) { return e.res && e.plaque && e.res.etat !== "bien" && !e.debord && !e.enTravers && e.x0 < xs - 100 && e.x1 > xs + 100 && socle(e.plaque); }).map(function (e) { return e.plaque; });
      // Au coin ouvert d'un L, rien ne se dresse : un tasseau sous l'étagère à la place.
      var coin = (R0.ailes || []).some(function (a) { var t = a.droite ? a.x0 : a.x1; return !a.ferme && s1.b[0][0] < t - 60 && s1.b[1][0] > t + 60 && s1.b[0][1] < a.y1 - 30 && Math.abs(xs - t) < 300; });
      function separer(l0, texte) { essayer("Ajouter une séparation au milieu", texte, function (c) { l0.forEach(function (s) { c.dessin.segments.push({ a: v(c, socle(s).haut), b: v(c, s.bas) }); }); }); }
      var avant = l.length, s0 = p0.plaque;
      yield; if (plient.length > 1 && !coin) separer(plient, "Sous les " + plient.length + " planches qui plient le plus : elle coupe leur portée en deux.");
      yield; if (l.length === avant && !coin && socle(s0)) separer([s0], "Sous " + (/^Dessus/.test(s0.q.nom) ? "le dessus" : /^Dessous/.test(s0.q.nom) ? "le dessous" : "l'étagère") + " qui plie le plus : elle coupe la portée en deux.");
    }
    if (pr.gen === "meuble" || pr.gen === "dessin") {
      for (var k = 0, mats = ["cp18", "pin18", "bouleau18"]; k < mats.length; k++) {
        if (pr.params.mat === mats[k]) continue; yield; var n = l.length, m = A.MAT[mats[k]];
        essayer("Passer en " + m.court.replace(/ 18 mm$/, "").toLowerCase(), "Plus raide que " + (/^[aeiouyéèh]/i.test(p0.bois.nom) ? "l'" : "le ") + p0.bois.nom + ", à la même épaisseur.", (function (id) { return function (c) { c.params.mat = id; }; })(mats[k]));
        if (l.length > n && l[n].etat === "bien") break;
      }
    }
    if (pr.gen === "table") {
      if (!pr.params.double) { yield; essayer("Doubler le plateau", "Deux épaisseurs collées et vissées : bien plus raide.", function (c) { c.params.double = true; }); }
      if (pr.params.plateau !== "bouleau18") { yield; essayer("Prendre du bouleau pour le plateau", "Plus raide, à la même épaisseur.", function (c) { c.params.plateau = "bouleau18"; }); }
      if (!pr.params.renfort) { yield; essayer("Doubler les traverses longues", "Une deuxième planche collée contre la première : deux fois plus raide.", function (c) { c.params.renfort = true; }); }
    }
    if (pr.gen === "bac" && !pr.params.renfort) { yield; essayer("Ajouter un pied au milieu", "Les longs côtés sont tenus au milieu : la terre les bombe beaucoup moins.", function (c) { c.params.renfort = true; }); }
    var o = { bien: 0, plie: 1, trop: 2 };
    return l.sort(function (a, b) { return o[a.etat] - o[b.etat] || a.prix - b.prix; }).slice(0, 4);
  }
  // Les mêmes idées, essayées d'un coup. L'écran « Tester », lui, les essaie une par une (chercher), sans se figer.
  function solutions(pr, choix) { var g = chercher(pr, choix), x = g.next(); while (!x.done) x = g.next(); return x.value; }
  // La forme pliée : 0 aux appuis, 1 au milieu (x de 0 à 1).
  function forme(x, centre) {
    x = Math.max(0, Math.min(1, x));
    if (!centre) return 3.2 * (x - 2 * x * x * x + x * x * x * x);
    if (x > 0.5) x = 1 - x; return 3 * x - 4 * x * x * x;
  }

  // ------------------------------------------------------------ est-ce que ça rentre ?
  // Les emplacements du meuble, lus sur ses pièces : chaque tablette, fond de tiroir ou plateau, coupé par les
  // séparations posées dessus, avec la hauteur libre jusqu'à la pièce du dessus. Cotes en millimètres ; l'avant du
  // meuble est du côté des petits y.
  var JEU = 5;   // de quoi glisser l'objet sans forcer
  function places(R) {
    var A = window.Atelier, B = R.pieces.map(function (q) { var b = boite(q), t = (A.MAT[q.mat] || {}).type; return { q: q, a: b[0], b: b[1], hors: t === "quinc" || t === "beton" || q.raccord && q.raccord.sens < 0 || /^Poign/.test(q.nom) }; });
    function plat(p) { return !p.hors && p.b[2] - p.a[2] <= 40 && p.b[0] - p.a[0] > 100 && p.b[1] - p.a[1] > 60; }
    // Deux planches côte à côte, au même niveau, font un seul plateau.
    var plats = B.filter(plat).map(function (p) { return { x0: p.a[0], x1: p.b[0], y0: p.a[1], y1: p.b[1], z: p.b[2], bas: p.a[2], de: [p], tiroir: !!p.q.glisse }; }), fusion = true;
    function colle(u, v, a0, a1, b0, b1) { return Math.max(u[a0], v[a0]) - Math.min(u[a1], v[a1]) <= 15 && Math.min(u[b1], v[b1]) - Math.max(u[b0], v[b0]) >= 0.5 * Math.min(u[b1] - u[b0], v[b1] - v[b0]); }
    while (fusion) {
      fusion = false;
      for (var i = 0; i < plats.length && !fusion; i++) for (var j = i + 1; j < plats.length && !fusion; j++) {
        var u = plats[i], v = plats[j]; if (Math.abs(u.z - v.z) > 3 || u.tiroir !== v.tiroir) continue;
        if (colle(u, v, "x0", "x1", "y0", "y1") || colle(u, v, "y0", "y1", "x0", "x1")) { plats[i] = { x0: Math.min(u.x0, v.x0), x1: Math.max(u.x1, v.x1), y0: Math.min(u.y0, v.y0), y1: Math.max(u.y1, v.y1), z: Math.max(u.z, v.z), bas: Math.min(u.bas, v.bas), de: u.de.concat(v.de), tiroir: u.tiroir }; plats.splice(j, 1); fusion = true; }
      }
    }
    var l = [];
    // L'aile d'un L ouverte vers l'intérieur : on y entre par son long côté. Le reste de la planche garde l'avant du meuble.
    (R.ailes || []).forEach(function (a) {
      plats.slice().forEach(function (s) {
        var xm = (a.x0 + a.x1) / 2; if (s.tiroir || s.aile || s.x0 > xm || s.x1 < xm || s.y0 > a.y1 - 80 || s.z < a.bas - 40 || s.z > a.haut + 60) return; plats.splice(plats.indexOf(s), 1);
        plats.push({ x0: Math.max(s.x0, a.x0), x1: Math.min(s.x1, a.x1), y0: Math.max(s.y0, a.y0), y1: Math.min(s.y1, a.y1), z: s.z, bas: s.bas, de: s.de, tiroir: false, aile: a });
        var r = { x0: a.droite || !a.ferme ? s.x0 : a.x1, x1: a.droite && a.ferme ? a.x0 : s.x1, y0: Math.max(s.y0, a.y1), y1: s.y1, z: s.z, bas: s.bas, de: s.de, tiroir: false }; if (r.x1 - r.x0 > 80 && r.y1 - r.y0 > 40) plats.push(r);
      });
    });
    plats.forEach(function (s) {
      function au_dessus(p) { return s.de.indexOf(p) < 0 && !p.hors && p.b[2] > s.z + 4; }
      // Ce qui se dresse sur la surface : une cloison coupe la largeur, une paroi en travers borne la profondeur.
      var murs = B.filter(function (p) { return au_dessus(p) && p.a[2] < s.z + 60 && p.b[0] > s.x0 + 1 && p.a[0] < s.x1 - 1 && p.b[1] > s.y0 + 1 && p.a[1] < s.y1 - 1 && !!p.q.glisse === s.tiroir; });
      if (s.aile) {
        var x0 = s.x0, x1 = s.x1, u0 = s.y0, trav = []; murs.forEach(function (p) {
          if (p.b[0] - p.a[0] <= 60 && Math.min(p.b[1], s.y1) - Math.max(p.a[1], s.y0) > 0.6 * (s.y1 - s.y0)) { if ((p.a[0] + p.b[0]) / 2 > (x0 + x1) / 2) x1 = Math.min(x1, p.a[0]); else x0 = Math.max(x0, p.b[0]); }
          if (p.b[1] - p.a[1] <= 60 && Math.min(p.b[0], x1) - Math.max(p.a[0], x0) > 0.6 * (x1 - x0)) trav.push([p.a[1], p.b[1]]);
        });
        // Les séparations de l'aile la coupent en plusieurs cases, de l'avant vers le fond.
        trav.sort(function (a, b) { return a[0] - b[0]; }).concat([[s.y1, s.y1]]).forEach(function (t) {
          var u1 = Math.min(t[0], s.y1), v0 = u0, haut = Infinity; u0 = Math.max(u0, t[1]); if (x1 - x0 < 60 || u1 - v0 < 80) return;
          B.forEach(function (p) { if (!au_dessus(p) || p.a[2] < s.z - 1 || murs.indexOf(p) >= 0 && (p.b[0] - p.a[0] <= 60 || p.b[1] - p.a[1] <= 60)) return; if (Math.min(p.b[0], x1) - Math.max(p.a[0], x0) > 15 && Math.min(p.b[1], u1) - Math.max(p.a[1], v0) > 15) haut = Math.min(haut, p.a[2] - s.z); });
          if (haut >= 40) l.push({ x0: x0, x1: x1, y0: v0, y1: u1, z: s.z, L: u1 - v0, P: x1 - x0, H: haut, tiroir: false, tourne: s.aile.droite ? 1 : -1, piece: R.pieces.indexOf(s.de[0].q) });
        });
        return;
      }
      var coupes = murs.filter(function (p) { return p.b[0] - p.a[0] <= 60 && Math.min(p.b[1], s.y1) - Math.max(p.a[1], s.y0) >= 0.6 * (s.y1 - s.y0); }).sort(function (a, b) { return a.a[0] - b.a[0]; });
      var x = s.x0, bandes = [];
      coupes.forEach(function (p) { if (p.a[0] - x >= 80) bandes.push([x, p.a[0]]); x = Math.max(x, p.b[0]); });
      if (s.x1 - x >= 80) bandes.push([x, s.x1]);
      bandes.forEach(function (bd) {
        var y0 = s.y0, y1 = s.y1, ym = (s.y0 + s.y1) / 2;
        murs.forEach(function (p) {
          if (p.b[1] - p.a[1] > 60 || Math.min(p.b[0], bd[1]) - Math.max(p.a[0], bd[0]) < 0.6 * (bd[1] - bd[0])) return;
          if ((p.a[1] + p.b[1]) / 2 > ym) y1 = Math.min(y1, p.a[1]); else y0 = Math.max(y0, p.b[1]);
        });
        if (y1 - y0 < 60) return;
        var H = Infinity;
        B.forEach(function (p) { if (!au_dessus(p) || p.a[2] < s.z - 1 || murs.indexOf(p) >= 0 && (p.b[0] - p.a[0] <= 60 || p.b[1] - p.a[1] <= 60)) return; if (Math.min(p.b[0], bd[1]) - Math.max(p.a[0], bd[0]) > 15 && Math.min(p.b[1], y1) - Math.max(p.a[1], y0) > 15) H = Math.min(H, p.a[2] - s.z); });
        if (H < 40) return;
        l.push({ x0: bd[0], x1: bd[1], y0: y0, y1: y1, z: s.z, L: bd[1] - bd[0], P: y1 - y0, H: H, tiroir: s.tiroir, piece: R.pieces.indexOf(s.de[0].q) });
      });
    });
    // Leur nom : de bas en haut, de gauche à droite.
    l.sort(function (a, b) { return Math.abs(a.z - b.z) > 5 ? a.z - b.z : a.x0 - b.x0; });
    var cases = l.filter(function (p) { return !p.tiroir && isFinite(p.H); }), tiroirs = l.filter(function (p) { return p.tiroir; }), niveaux = [];
    cases.forEach(function (p) { if (!niveaux.length || p.z - niveaux[niveaux.length - 1] > 5) niveaux.push(p.z); });
    function niveau(z) { var k = 0; niveaux.forEach(function (n, i) { if (Math.abs(n - z) <= 5) k = i; }); return k; }
    function cote(k, n) { return n < 2 ? "" : n === 2 ? [" à gauche", " à droite"][k] : n === 3 ? [" à gauche", " au milieu", " à droite"][k] : ", la " + (k + 1) + (k ? "e" : "re") + " depuis la gauche"; }
    l.forEach(function (p) {
      if (p.tourne && isFinite(p.H)) {
        var ka = niveau(p.z), va = cases.filter(function (o) { return o.tourne === p.tourne && Math.abs(o.z - p.z) <= 5; }).sort(function (a, b) { return a.y0 - b.y0; }), ia = va.indexOf(p);
        p.nom = "Case de l'aile" + (niveaux.length < 2 ? "" : ka === 0 ? ", en bas" : ka === niveaux.length - 1 ? ", en haut" : ", niveau " + (ka + 1)) + (va.length < 2 ? "" : ia === 0 ? ", devant" : ia === va.length - 1 ? ", au fond" : va.length === 3 ? ", au milieu" : ", la " + (ia + 1) + "e depuis l'avant"); return;
      }
      if (p.tiroir) { var kt = tiroirs.filter(function (t) { return Math.abs(t.x0 - p.x0) < 40; }), it = kt.indexOf(p); p.nom = kt.length < 2 ? "Tiroir" : it === 0 ? "Tiroir du bas" : it === kt.length - 1 ? "Tiroir du haut" : "Tiroir n° " + (it + 1) + " depuis le bas"; if (tiroirs.length > kt.length) p.nom += cote(tiroirs.filter(function (t) { return Math.abs(t.z - p.z) <= 5; }).indexOf(p), tiroirs.filter(function (t) { return Math.abs(t.z - p.z) <= 5; }).length); return; }
      if (!isFinite(p.H) && p.tourne) { p.nom = "Sur l'aile"; return; }
      if (!isFinite(p.H)) { p.nom = l.some(function (o) { return !isFinite(o.H) && o.z > p.z + 5; }) ? "Sur la tablette" : "Sur le dessus"; return; }
      var k = niveau(p.z), meme = cases.filter(function (o) { return !o.tourne && Math.abs(o.z - p.z) <= 5; });
      p.nom = "Case" + (niveaux.length < 2 ? "" : k === 0 ? " du bas" : k === niveaux.length - 1 ? " du haut" : " du niveau " + (k + 1)) + cote(meme.indexOf(p), meme.length);
    });
    return l;
  }
  // d : [largeur, profondeur, hauteur] de l'objet posé debout ; couche : vrai s'il peut être couché.
  // Pour chaque emplacement : { p, ok, d (l'objet tourné), couche, marges [largeur, profondeur, hauteur], manque }.
  function ranger(lieux, d, couche) {
    var sens = [[0, 1, 2], [1, 0, 2]]; if (couche) sens = sens.concat([[0, 2, 1], [2, 0, 1], [1, 2, 0], [2, 1, 0]]);
    return lieux.map(function (p) {
      var mieux = null;
      sens.forEach(function (s, k) {
        var o = [d[s[0]], d[s[1]], d[s[2]]], m = [p.L - o[0] - JEU, p.P - o[1], (isFinite(p.H) ? p.H : 1e6) - o[2] - JEU], pire = Math.min(m[0], m[1], m[2]);
        if (!mieux || (pire >= 0) > mieux.ok || (pire >= 0) === mieux.ok && !mieux.ok && pire > mieux.pire + 0.5) mieux = { p: p, ok: pire >= 0, d: o, sens: s, couche: k > 1, marges: [m[0] + JEU, m[1], isFinite(p.H) ? m[2] + JEU : Infinity], pire: pire };
      });
      var m = mieux.marges, noms = ["largeur", "profondeur", "hauteur"], k = 0; [1, 2].forEach(function (i) { if (m[i] - (i === 1 ? 0 : JEU) < m[k] - (k === 1 ? 0 : JEU)) k = i; });
      mieux.manque = mieux.ok ? null : { sens: noms[k], mm: Math.ceil((k === 1 ? 0 : JEU) - m[k]), libre: Math.round([p.L, p.P, p.H][k]) };
      mieux.juste = noms[k]; mieux.jeu = Math.max(0, Math.floor(m[k]));
      return mieux;
    });
  }
  // Les objets courants proposés d'un geste (largeur, profondeur, hauteur debout, en millimètres).
  var OBJETS = [
    { cle: "classeur", nom: "Classeur A4", d: [80, 285, 320] }, { cle: "livre", nom: "Grand livre", d: [40, 240, 310] }, { cle: "carton", nom: "Carton de déménagement", d: [550, 350, 300], couche: true },
    { cle: "bac", nom: "Bac de rangement", d: [390, 280, 220] }, { cle: "bouteille", nom: "Bouteille", d: [80, 80, 320], couche: true }, { cle: "panier", nom: "Panier à linge", d: [450, 350, 550] },
    { cle: "microondes", nom: "Four à micro-ondes", d: [460, 360, 280] }, { cle: "tele", nom: "Téléviseur 109 cm (43 pouces)", d: [970, 220, 610] }
  ];

  window.Mecanique = { BOIS: BOIS, CHARGES: CHARGES, chargesDe: chargesDe, bois: bois, section: section, poutre: poutre, juger: juger, analyser: analyser, pire: pire, solutions: solutions, chercher: chercher, forme: forme, poids: poids, basculement: basculement, charpente: charpente, places: places, ranger: ranger, OBJETS: OBJETS };
})();
