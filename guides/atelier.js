// L'atelier sur mesure : des projets réglables (meubles, extérieur) construits pièce par pièce.
// Unités : millimètres. x vers la droite, y vers le fond (0 = devant), z vers le haut.
// Chaque pièce est un profil plat (points u, v) extrudé sur son épaisseur : un pavé, un côté en biais, un plancher entaillé.
// Tout se calcule dans le téléphone, sans réseau : la 3D, la vue éclatée, la liste de débit, le plan de découpe et les achats.
"use strict";
(function () {
  // ------------------------------------------------------------ petits calculs
  function sous(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function plus(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function fois(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function pv(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function ps(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function unit(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function borne(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function fmt(x, d) { var k = Math.pow(10, d == null ? 1 : d); return String(Math.round(x * k) / k).replace(".", ","); }
  function cm(mm) { return fmt(mm / 10) + " cm"; }
  function m(mm) { return fmt(mm / 1000, 2) + " m"; }
  function echapper(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function lettre(i) { var s = ""; i++; while (i > 0) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; }
  function pluriel(n, mot, mots) { return n + " " + (n > 1 ? (mots || (/(au|eu)$/.test(mot) ? mot + "x" : /[sxz]$/.test(mot) ? mot : mot + "s")) : mot); }

  // ------------------------------------------------------------ matériaux
  // c : couleur, t : matière de la visionneuse (4 = bois, fil selon la longueur ; 9 = grain léger ; 2 = métal lisse).
  // Prix : ordres de grandeur en magasin de bricolage, pour un budget indicatif seulement.
  var MAT = {
    mela18: { nom: "Panneau mélaminé blanc 18 mm", court: "Mélaminé blanc 18 mm", type: "panneau", ep: 18, L: 2800, l: 2070, rot: true, c: "#F1F0EB", t: 9, prix: 60, chant: "mela" },
    cp18: { nom: "Contreplaqué peuplier 18 mm", court: "Contreplaqué 18 mm", type: "panneau", ep: 18, L: 2500, l: 1220, rot: true, c: "#E4CB9E", t: 4, prix: 75, chant: "bois" },
    mdf18: { nom: "Panneau MDF 18 mm (à peindre)", court: "MDF 18 mm", type: "panneau", ep: 18, L: 2440, l: 1220, rot: true, c: "#C7A27C", t: 9, prix: 45, peindre: true },
    pin18: { nom: "Panneau pin massif lamellé-collé 18 mm (200 × 60 cm)", court: "Pin massif 18 mm", type: "panneau", ep: 18, L: 2000, l: 600, rot: false, c: "#EACB92", t: 4, prix: 40 },
    osb12: { nom: "Panneau OSB 3 de 12 mm", court: "OSB 12 mm", type: "panneau", ep: 12, L: 2500, l: 1250, rot: true, c: "#D6AE6C", t: 9, prix: 22, exterieur: true },
    osb18: { nom: "Panneau OSB 3 de 18 mm", court: "OSB 18 mm", type: "panneau", ep: 18, L: 2500, l: 1250, rot: true, c: "#D2A965", t: 9, prix: 30, exterieur: true },
    mela_noir: { nom: "Panneau mélaminé noir 18 mm", court: "Mélaminé noir 18 mm", type: "panneau", ep: 18, L: 2800, l: 2070, rot: true, c: "#2E2F33", t: 9, prix: 70, chant: "mela" },
    mela_chene: { nom: "Panneau mélaminé décor chêne 18 mm", court: "Mélaminé chêne 18 mm", type: "panneau", ep: 18, L: 2800, l: 2070, rot: false, c: "#C9A57A", t: 4, prix: 75, chant: "bois" },
    bouleau18: { nom: "Contreplaqué bouleau 18 mm", court: "Bouleau 18 mm", type: "panneau", ep: 18, L: 2500, l: 1250, rot: true, c: "#E9D6B2", t: 4, prix: 110, chant: "bois" },
    chene18: { nom: "Panneau chêne massif lamellé-collé 18 mm", court: "Chêne massif 18 mm", type: "panneau", ep: 18, L: 2500, l: 600, rot: false, c: "#B98B5E", t: 4, prix: 160 },
    noyer18: { nom: "Panneau noyer massif lamellé-collé 18 mm", court: "Noyer massif 18 mm", type: "panneau", ep: 18, L: 2500, l: 600, rot: false, c: "#6F4A33", t: 4, prix: 260 },
    hdf3: { nom: "Panneau de fond HDF blanc 3 mm", court: "Fond HDF 3 mm", type: "panneau", ep: 3, L: 2440, l: 1220, rot: true, c: "#F4F3EF", t: 9, prix: 15 },
    sap27: { nom: "Tasseau sapin raboté 27 × 27 mm", court: "Tasseau 27 × 27", type: "barre", sec: [27, 27], longueurs: [2400], c: "#E8C88E", t: 4, prixM: 1.5 },
    sap45: { nom: "Carrelet sapin raboté 45 × 45 mm", court: "Carrelet 45 × 45", type: "barre", sec: [45, 45], longueurs: [2400], c: "#E6C489", t: 4, prixM: 3 },
    sap70: { nom: "Carrelet sapin raboté 70 × 70 mm", court: "Carrelet 70 × 70", type: "barre", sec: [70, 70], longueurs: [2000, 2400], c: "#E2BF84", t: 4, prixM: 7 },
    pl22: { nom: "Planche sapin rabotée 22 × 95 mm", court: "Planche 22 × 95", type: "barre", sec: [22, 95], longueurs: [2400], c: "#E9C98F", t: 4, prixM: 2.5 },
    cl4_45: { nom: "Carrelet pin traité classe 4, 45 × 45 mm", court: "Carrelet traité 45 × 45", type: "barre", sec: [45, 45], longueurs: [2400], c: "#BDAA78", t: 4, prixM: 2.5, exterieur: true },
    cl4_70: { nom: "Poteau pin traité classe 4, 70 × 70 mm", court: "Poteau traité 70 × 70", type: "barre", sec: [70, 70], longueurs: [2400, 3000], c: "#B8A473", t: 4, prixM: 5, exterieur: true },
    cl4_145: { nom: "Planche pin traité classe 4, 27 × 145 mm", court: "Planche traitée 27 × 145", type: "barre", sec: [27, 145], longueurs: [2000, 2400, 3000], c: "#C2AE7C", t: 4, prixM: 4, exterieur: true },
    cl4_95: { nom: "Lame pin traité classe 4, 21 × 95 mm", court: "Lame traitée 21 × 95", type: "barre", sec: [21, 95], longueurs: [2400], c: "#C4B07E", t: 4, prixM: 2, exterieur: true },
    lit38: { nom: "Liteau sapin traité 38 × 50 mm", court: "Liteau 38 × 50", type: "barre", sec: [38, 50], longueurs: [2500, 4000], c: "#C9B482", t: 4, prixM: 1.8, exterieur: true },
    ch63: { nom: "Chevron sapin traité 63 × 75 mm", court: "Chevron 63 × 75", type: "barre", sec: [63, 75], longueurs: [2500, 3000, 4000], c: "#C6B07D", t: 4, prixM: 4, exterieur: true },
    bast: { nom: "Bastaing sapin traité 63 × 175 mm", court: "Bastaing 63 × 175", type: "barre", sec: [63, 175], longueurs: [3000, 4000, 5000], c: "#C9B381", t: 4, prixM: 9, exterieur: true },
    pot120: { nom: "Poteau douglas 120 × 120 mm", court: "Poteau 120 × 120", type: "barre", sec: [120, 120], longueurs: [2500, 3000], c: "#C99A6B", t: 4, prixM: 14, exterieur: true },
    pot145: { nom: "Poteau douglas 145 × 145 mm", court: "Poteau 145 × 145", type: "barre", sec: [145, 145], longueurs: [3000, 4000], c: "#C89868", t: 4, prixM: 20, exterieur: true },
    blc: { nom: "Poutre lamellé-collé 90 × 200 mm (usage extérieur)", court: "Poutre 90 × 200", type: "barre", sec: [90, 200], longueurs: [3000, 4000, 5000, 6000], c: "#D7AC75", t: 4, prixM: 30, exterieur: true },
    bac: { nom: "Bac acier prélaqué (tôle nervurée), coupé à la longueur", court: "Bac acier", type: "couverture", utile: 1000, c: "#5E646B", t: 2, metal: 1, prixM2: 15 },
    poly: { nom: "Plaque polycarbonate alvéolaire 16 mm", court: "Polycarbonate 16 mm", type: "couverture", utile: 1050, c: "#CFE2EC", t: 0, prixM2: 30 },
    ondu: { nom: "Plaque ondulée bitumée 200 × 95 cm", court: "Plaque ondulée", type: "plaque", plaque: [2000, 950], utile: [1830, 860], c: "#6E3B2E", t: 9, prix: 15 },
    grillage: { nom: "Grillage soudé galvanisé maille 13 mm, rouleau de 1 m × 25 m", court: "Grillage soudé 13 mm", type: "grille", rouleau: 25, c: "#9AA1A8", t: 2, metal: 1, prix: 70 },
    beton: { nom: "Plot béton", court: "Plot béton", type: "beton", c: "#B9B6AE", t: 9 },
    poignee: { nom: "Poignée", court: "Poignée", type: "quinc", c: "#3A3D46", t: 2, metal: 1 },
    rail: { nom: "Rail de porte coulissante", court: "Rail", type: "quinc", c: "#B9BDC3", t: 2, metal: 1 }
  };
  var CHANTS = { mela: "Chant mélaminé blanc thermocollant 22 mm (rouleau de 5 m)", bois: "Chant bois thermocollant 22 mm (rouleau de 5 m)" };

  // ------------------------------------------------------------ pièces
  // Un pavé aligné sur les axes : l'épaisseur est sa plus petite cote.
  function boite(nom, mat, mn, dim, o) {
    var k = dim[0] <= dim[1] && dim[0] <= dim[2] ? 0 : dim[1] <= dim[2] ? 1 : 2, a = (k + 1) % 3, b = (k + 2) % 3;
    var u = [0, 0, 0], v = [0, 0, 0], w = [0, 0, 0]; u[a] = 1; v[b] = 1; w[k] = 1;
    return completer({ nom: nom, mat: mat, pts: [[0, 0], [dim[a], 0], [dim[a], dim[b]], [0, dim[b]]], ep: dim[k], o: mn.slice(), u: u, v: v, w: w }, o);
  }
  // Un profil quelconque (points dans le plan u, v), extrudé selon u × v.
  function prisme(nom, mat, pts, ep, o, u, v, opts) {
    u = unit(u); v = unit(v);
    var s = 0; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; }
    if (s < 0) pts = pts.slice().reverse();
    return completer({ nom: nom, mat: mat, pts: pts, ep: ep, o: o.slice(), u: u, v: v, w: unit(pv(u, v)), biais: !rectangle(pts) }, opts);
  }
  // Une barre de section mat.sec entre deux points de son axe ; « haut » oriente la grande face de la section.
  function barre(nom, mat, A, B, haut, opts) {
    var M = MAT[mat], a = M.sec[0], b = M.sec[1], d = sous(B, A), L = Math.hypot(d[0], d[1], d[2]), u = unit(d);
    var v = unit(sous(haut, fois(u, ps(haut, u)))), w = pv(u, v);
    return completer({ nom: nom, mat: mat, pts: [[0, -b / 2], [L, -b / 2], [L, b / 2], [0, b / 2]], ep: a, o: sous(A, fois(w, a / 2)), u: u, v: v, w: w }, opts);
  }
  function completer(p, o) { o = o || {}; for (var k in o) p[k] = o[k]; if (!p.ex) p.ex = [0, 0, 0]; if (!p.etape) p.etape = 1; p.tri = trianguler(p.pts); return p; }
  function rectangle(pts) {
    if (pts.length !== 4) return false;
    for (var i = 0; i < 4; i++) { var a = pts[i], b = pts[(i + 1) % 4], c = pts[(i + 2) % 4]; if (Math.abs((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) > 1e-3) return false; }
    return true;
  }
  // Triangulation d'un polygone simple (oreilles).
  function trianguler(pts) {
    var idx = pts.map(function (_, i) { return i; }), r = [], garde = 0, s = 0;
    for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; }
    var orient = s >= 0 ? 1 : -1;
    while (idx.length > 3 && garde++ < 500) {
      var trouve = false;
      for (var k = 0; k < idx.length; k++) {
        var i0 = idx[(k + idx.length - 1) % idx.length], i1 = idx[k], i2 = idx[(k + 1) % idx.length];
        var A = pts[i0], B = pts[i1], C = pts[i2], cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
        if (cr * orient <= 1e-9) continue;
        var vide = true;
        for (var j = 0; j < idx.length && vide; j++) {
          var q = idx[j]; if (q === i0 || q === i1 || q === i2) continue;
          var P = pts[q];
          var d1 = (B[0] - A[0]) * (P[1] - A[1]) - (B[1] - A[1]) * (P[0] - A[0]);
          var d2 = (C[0] - B[0]) * (P[1] - B[1]) - (C[1] - B[1]) * (P[0] - B[0]);
          var d3 = (A[0] - C[0]) * (P[1] - C[1]) - (A[1] - C[1]) * (P[0] - C[0]);
          if (d1 * orient >= 0 && d2 * orient >= 0 && d3 * orient >= 0) vide = false;
        }
        if (!vide) continue;
        r.push([i0, i1, i2]); idx.splice(k, 1); trouve = true; break;
      }
      if (!trouve) break;
    }
    if (idx.length === 3) r.push(idx.slice());
    return r;
  }
  // Les sommets (bas et haut) et les faces d'une pièce, décalée de d (vue éclatée).
  function maille(p, d) {
    d = d || [0, 0, 0];
    var B = p.pts.map(function (q) { return [p.o[0] + p.u[0] * q[0] + p.v[0] * q[1] + d[0], p.o[1] + p.u[1] * q[0] + p.v[1] * q[1] + d[1], p.o[2] + p.u[2] * q[0] + p.v[2] * q[1] + d[2]]; });
    var T = B.map(function (x) { return plus(x, fois(p.w, p.ep)); });
    var faces = [], n = B.length;
    faces.push({ tris: p.tri.map(function (t) { return [B[t[0]], B[t[2]], B[t[1]]]; }), n: fois(p.w, -1) });
    faces.push({ tris: p.tri.map(function (t) { return [T[t[0]], T[t[1]], T[t[2]]]; }), n: p.w });
    var aretes = [];
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n;
      faces.push({ tris: [[B[i], B[j], T[j]], [B[i], T[j], T[i]]], n: unit(pv(sous(B[j], B[i]), p.w)) });
      aretes.push([B[i], B[j]], [T[i], T[j]], [B[i], T[i]]);
    }
    return { faces: faces, aretes: aretes, B: B, T: T };
  }
  // Les cotes d'une pièce : [longueur, largeur, épaisseur] (barres : [longueur, section a, section b]).
  function cotes(p) {
    var u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    p.pts.forEach(function (q) { u0 = Math.min(u0, q[0]); u1 = Math.max(u1, q[0]); v0 = Math.min(v0, q[1]); v1 = Math.max(v1, q[1]); });
    var a = Math.round(u1 - u0), b = Math.round(v1 - v0), M = MAT[p.mat];
    if (M.type === "barre") return [Math.max(a, b, Math.round(p.ep)), M.sec[0], M.sec[1]];
    return [a, b, Math.round(p.ep)].sort(function (x, y) { return y - x; });
  }

  // ------------------------------------------------------------ profils et coupes
  // Les points où une horizontale z coupe un polygone (y, z) : [avant, arrière].
  function coupe(pts, z) {
    var xs = [];
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= z && b[1] > z) || (b[1] <= z && a[1] > z)) xs.push(a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
    }
    if (xs.length < 2) return null;
    return [Math.min.apply(null, xs), Math.max.apply(null, xs)];
  }

  // ------------------------------------------------------------ dessin à main levée
  // Simplification d'un trait (Ramer-Douglas-Peucker).
  function simplifier(pts, tol) {
    if (pts.length < 3) return pts.slice();
    var a = pts[0], b = pts[pts.length - 1], dmax = 0, k = 0, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    for (var i = 1; i < pts.length - 1; i++) {
      var d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L;
      if (d > dmax) { dmax = d; k = i; }
    }
    if (dmax <= tol) return [a, b];
    return simplifier(pts.slice(0, k + 1), tol).slice(0, -1).concat(simplifier(pts.slice(k), tol));
  }
  // La face d'un meuble dessinée au doigt : le contour, des traits horizontaux (étagères) et verticaux (séparations).
  // Rend { ratio: largeur / hauteur, etageres: [{y, x0, x1}], montants: [{x, y0, y1}] } en fractions (y depuis le bas).
  function lireFace(traits) {
    var tous = [].concat.apply([], traits);
    if (tous.length < 4) return null;
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    tous.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var W = x1 - x0, H = y1 - y0; if (W < 30 || H < 30) return null;
    var tol = Math.max(W, H) * 0.035, bordX = W * 0.07, bordY = H * 0.07;
    var hs = [], vs = [];
    traits.forEach(function (t) {
      var s = simplifier(t, tol);
      for (var i = 0; i + 1 < s.length; i++) {
        var a = s[i], b = s[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
        if (L < Math.min(W, H) * 0.12) continue;
        var ang = Math.abs(Math.atan2(dy, dx)) * 180 / Math.PI;
        if (ang < 22 || ang > 158) {   // horizontal
          var y = (a[1] + b[1]) / 2; if (y - y0 < bordY || y1 - y < bordY) continue;
          hs.push({ y: 1 - (y - y0) / H, x0: (Math.min(a[0], b[0]) - x0) / W, x1: (Math.max(a[0], b[0]) - x0) / W });
        } else if (ang > 68 && ang < 112) {   // vertical
          var x = (a[0] + b[0]) / 2; if (x - x0 < bordX || x1 - x < bordX) continue;
          vs.push({ x: (x - x0) / W, y0: 1 - (Math.max(a[1], b[1]) - y0) / H, y1: 1 - (Math.min(a[1], b[1]) - y0) / H });
        }
      }
    });
    // Les traits presque confondus n'en font qu'un.
    function fusion(l, cle, a, b) {
      l.sort(function (p, q) { return p[cle] - q[cle]; });
      var r = [];
      l.forEach(function (s) {
        var d = r.length && r[r.length - 1];
        if (d && Math.abs(d[cle] - s[cle]) < 0.04 && s[a] < d[b] + 0.08 && s[b] > d[a] - 0.08) { d[a] = Math.min(d[a], s[a]); d[b] = Math.max(d[b], s[b]); d[cle] = (d[cle] + s[cle]) / 2; }
        else r.push({ y: s.y, x0: s.x0, x1: s.x1, x: s.x, y0: s.y0, y1: s.y1 });
      });
      return r;
    }
    hs = fusion(hs, "y", "x0", "x1"); vs = fusion(vs, "x", "y0", "y1");
    // Accrocher les bouts : une séparation va d'une étagère (ou du bas) à la suivante, une étagère d'une séparation (ou d'un côté) à l'autre.
    vs.forEach(function (v) {
      var ys = [0, 1].concat(hs.filter(function (h) { return h.x0 <= v.x + 0.06 && h.x1 >= v.x - 0.06; }).map(function (h) { return h.y; }));
      v.y0 = proche(ys, v.y0, -1); v.y1 = proche(ys, v.y1, 1);
    });
    hs.forEach(function (h) {
      var xs = [0, 1].concat(vs.filter(function (v) { return v.y0 <= h.y + 0.01 && v.y1 >= h.y - 0.01; }).map(function (v) { return v.x; }));
      h.x0 = proche(xs, h.x0, -1); h.x1 = proche(xs, h.x1, 1);
    });
    function proche(l, x, sens) {   // la ligne la plus proche, en tirant vers l'extérieur du trait
      var best = sens < 0 ? 0 : 1, d = 1e9;
      l.forEach(function (c) { var e = Math.abs(c - x) + ((c - x) * sens < -0.05 ? 0.5 : 0); if (e < d) { d = e; best = c; } });
      return best;
    }
    return {
      ratio: W / H,
      etageres: hs.filter(function (h) { return h.x1 - h.x0 > 0.05; }).map(function (h) { return { y: arrondi(h.y), x0: arrondi(h.x0), x1: arrondi(h.x1) }; }),
      montants: vs.filter(function (v) { return v.y1 - v.y0 > 0.05; }).map(function (v) { return { x: arrondi(v.x), y0: arrondi(v.y0), y1: arrondi(v.y1) }; })
    };
  }
  function arrondi(x) { return Math.round(x * 1000) / 1000; }
  // Le côté dessiné au doigt : un profil (avant à gauche). Rend { ratio: profondeur / hauteur, profil: [[p, h]] } ou un rectangle.
  function lireCote(traits) {
    var tous = [].concat.apply([], traits);
    if (tous.length < 4) return null;
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    tous.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var W = x1 - x0, H = y1 - y0; if (W < 20 || H < 30) return null;
    // Le trait le plus long porte le contour ; on le referme.
    var t = traits.slice().sort(function (a, b) { return b.length - a.length; })[0];
    // Un contour fermé : on le coupe au point le plus loin du départ, puis on simplifie chaque moitié.
    var loin = 0, k = 0;
    t.forEach(function (p, i) { var d = Math.hypot(p[0] - t[0][0], p[1] - t[0][1]); if (d > loin) { loin = d; k = i; } });
    var tol = Math.max(W, H) * 0.06, s = simplifier(t.slice(0, k + 1), tol).slice(0, -1).concat(simplifier(t.slice(k).concat([t[0]]), tol).slice(0, -1));
    var pts = s.map(function (p) { return [(p[0] - x0) / W, 1 - (p[1] - y0) / H]; });
    // Aimanter aux bords et aux angles droits.
    pts = pts.map(function (p) { return [p[0] < 0.1 ? 0 : p[0] > 0.9 ? 1 : arrondi(p[0]), p[1] < 0.08 ? 0 : p[1] > 0.92 ? 1 : arrondi(p[1])]; });
    pts = pts.filter(function (p, i) { var q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05; });
    var rect = pts.length < 3 || pts.length === 4 && pts.every(function (p) { return (p[0] === 0 || p[0] === 1) && (p[1] === 0 || p[1] === 1); });
    if (!rect && pts.length >= 3) {
      // Un profil utilisable touche le sol et l'arrière (le fond contre le mur).
      var aire = 0; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; aire += a[0] * b[1] - b[0] * a[1]; }
      if (Math.abs(aire) < 0.15) rect = true;
    }
    return { ratio: W / H, profil: rect ? null : pts };
  }

  // ------------------------------------------------------------ les cases d'une façade (portes, tiroirs)
  // Une étagère « libre » ne porte aucune séparation : elle peut être derrière une porte.
  function libre(lay, t) { return !t.fixe && !lay.montants.some(function (q) { return (Math.abs(q.y0 - t.y) < 1e-3 || Math.abs(q.y1 - t.y) < 1e-3) && q.x >= t.x0 - 1e-3 && q.x <= t.x1 + 1e-3; }); }
  // grosses : les compartiments (pour les portes et tiroirs), sans tenir compte des étagères libres.
  function cases(lay, grosses) {
    var e = 1e-3;
    if (grosses) lay = { montants: lay.montants, etageres: lay.etageres.filter(function (t) { return !libre(lay, t); }) };
    function uniq(l) { l.sort(function (a, b) { return a - b; }); return l.filter(function (x, i) { return i === 0 || x - l[i - 1] > e; }); }
    var xs = uniq([0, 1].concat(lay.montants.map(function (q) { return q.x; }), [].concat.apply([], lay.etageres.map(function (t) { return [t.x0, t.x1]; }))));
    var ys = uniq([0, 1].concat(lay.etageres.map(function (t) { return t.y; }), [].concat.apply([], lay.montants.map(function (q) { return [q.y0, q.y1]; }))));
    var nx = xs.length - 1, ny = ys.length - 1, par = [];
    for (var k = 0; k < nx * ny; k++) par.push(k);
    function chef(k) { while (par[k] !== k) k = par[k] = par[par[k]]; return k; }
    function unir(a, b) { par[chef(a)] = chef(b); }
    for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) {
      if (i + 1 < nx) {
        var mur = lay.montants.some(function (q) { return Math.abs(q.x - xs[i + 1]) < e && q.y0 <= ys[j] + e && q.y1 >= ys[j + 1] - e; });
        if (!mur) unir(i * ny + j, (i + 1) * ny + j);
      }
      if (j + 1 < ny) {
        var tab = lay.etageres.some(function (t) { return Math.abs(t.y - ys[j + 1]) < e && t.x0 <= xs[i] + e && t.x1 >= xs[i + 1] - e; });
        if (!tab) unir(i * ny + j, i * ny + j + 1);
      }
    }
    var g = {};
    for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) {
      var c = chef(i * ny + j), b = g[c] || (g[c] = { x0: 1, x1: 0, y0: 1, y1: 0, aire: 0 });
      b.x0 = Math.min(b.x0, xs[i]); b.x1 = Math.max(b.x1, xs[i + 1]); b.y0 = Math.min(b.y0, ys[j]); b.y1 = Math.max(b.y1, ys[j + 1]);
      b.aire += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]);
    }
    return Object.keys(g).map(function (k) { var b = g[k]; b.rect = Math.abs(b.aire - (b.x1 - b.x0) * (b.y1 - b.y0)) < 1e-4; return b; });
  }
  function typeCase(pr, c) {   // c : un compartiment (cases(lay, true))
    var t = "ouvert";
    (pr.cellules || []).forEach(function (q) { if (q.x > c.x0 && q.x < c.x1 && q.y > c.y0 && q.y < c.y1) t = q.type; });
    return c.rect ? t : "ouvert";
  }
  // Chaque étagère, séparation et case fermée a un numéro à elle : une retouche suit sa pièce quand une autre s'ajoute ou
  // s'enlève. Un projet d'avant reçoit ses numéros à l'ouverture, et ses retouches suivent (clesDe : clé d'avant, clé fixe).
  function numerotes(pr) {
    var l = pr.layout || {};
    return [].concat((l.etageres || []).map(function (t) { return [t, "e"]; }), (l.montants || []).map(function (q) { return [q, "m"]; }), (pr.cellules || []).map(function (q) { return [q, "c"]; }));
  }
  function identifier(pr) {
    var tous = numerotes(pr), premier = pr.nid == null, ret = pr.retouches || {}, neuves = {}, cle = {};
    if (tous.every(function (x) { return x[0].id; })) return pr;
    tous.forEach(function (x) { if (!x[0].id) x[0].id = x[1] + (pr.nid = (pr.nid || 0) + 1); });
    if (!premier || !Object.keys(ret).length || !GENERATEURS[pr.gen]) return pr;
    clesDe(GENERATEURS[pr.gen](pr).pieces).forEach(function (k) { cle[k[0]] = k[1]; });
    Object.keys(ret).forEach(function (k) { neuves[cle[k] || k] = ret[k]; });
    pr.retouches = neuves;
    return pr;
  }
  function clesDe(pieces) {
    var vus = {};
    return pieces.map(function (q) { var c = q.cle; if (!c) { vus[q.nom] = (vus[q.nom] || 0) + 1; c = q.nom + "#" + vus[q.nom]; } return [c, q.uid || c]; });
  }
  function celluleDe(pr, c) {
    var r = null;
    (pr.cellules || []).forEach(function (q) { if (q.x > c.x0 && q.x < c.x1 && q.y > c.y0 && q.y < c.y1) r = q; });
    return r;
  }

  // ------------------------------------------------------------ les portes (meuble à caisson et meuble dessiné)
  // Une case « porte » garde ses réglages dans sa cellule : cellule.porte = { sorte, sens, poignee, charn, mat, teinte, jeu }.
  var SORTES_PORTE = [["simple", "Une porte"], ["double", "Deux portes"], ["coulissante", "Coulissantes"], ["abattante", "Abattante"]];
  var POIGNEES = {
    barre: { nom: "Poignée barre, entraxe 128 mm (avec vis M4)", court: "Barre 128 mm" },
    bouton: { nom: "Bouton de meuble (avec vis M4)", court: "Bouton" },
    cuvette: { nom: "Poignée cuvette ronde Ø 35 mm à encastrer", court: "Cuvette" },
    poussoir: { nom: "Poussoir magnétique d'ouverture (push), à visser", court: "Sans poignée" }
  };
  var CHARNIERES = { invisible: "Invisibles Ø 35", amortie: "Invisibles Ø 35 amorties", visible: "Visibles à visser" };
  function optionsPorte(cel, W) {
    var o = (cel && cel.porte) || {};
    var r = { sorte: o.sorte || (W > 600 ? "double" : "simple"), sens: o.sens === "droite" || o.sens === "gauche" ? o.sens : cel && cel.x > 0.5 ? "droite" : "gauche", poignee: POIGNEES[o.poignee] ? o.poignee : "barre",
      charn: CHARNIERES[o.charn] ? o.charn : "invisible", mat: MAT[o.mat] && MAT[o.mat].type === "panneau" ? o.mat : "", teinte: o.teinte || "", jeu: o.jeu || 3 };
    // Des vantaux qui se croisent : rien ne doit dépasser de leur face.
    if (r.sorte === "coulissante" && r.poignee !== "cuvette") r.poignee = "cuvette";
    return r;
  }
  function positionsLe(long, n) {   // n points le long d'un chant : 100 mm des bouts (moins sur une petite porte), puis réguliers
    var m = long < 400 ? Math.max(50, long * 0.15) : 100, r = [];
    for (var i = 0; i < n; i++) r.push(n === 1 ? long / 2 : m + i * (long - 2 * m) / (n - 1));
    return r;
  }
  // Pose les portes d'une case. o : { g, d, bas, haut (façade, jeux compris), bordG, bordD (la case touche le bord du meuble),
  // e, mat, X, cle, cel, etape }. acc : { pieces, quinc (nom → { qte, note }), ops, alertes, n, outils }.
  // Les perçages (acc.ops) sont en coordonnées du meuble : un point sur la surface et la direction de la mèche.
  function poserPortes(o, acc) {
    var op = optionsPorte(o.cel, o.d - o.g), e = o.e, matP = op.mat || o.mat, W = o.d - o.g, Hh = o.haut - o.bas, j = op.jeu;
    var et = o.etape || 5, ex = [0, -o.X * 1.6, 0];
    // Ce qui va avec un vantail (charnières, poignée, perçages) s'en va avec lui s'il est retiré.
    var vantail = null; acc.avec = acc.avec || {};
    function cleVantail(k) { vantail = (o.uid || o.cle) + "." + k; return vantail; }
    function q(nom, qte, note) { var k = acc.quinc[nom] || (acc.quinc[nom] = { qte: 0, note: note }); k.qte += qte; if (vantail) (acc.avec[vantail] = acc.avec[vantail] || []).push([nom, qte]); }
    function ajout(piece) { if (op.teinte && MAT[piece.mat].type === "panneau") piece.teinte = op.teinte; acc.pieces.push(piece); return piece; }
    function trou(p, n, d, prof, nom, quoi) { acc.ops.push({ p: p, n: n, d: d, prof: prof, nom: nom, quoi: quoi || "porte", pour: vantail }); }
    var vantaux = [];
    if (op.sorte === "coulissante") {
      var nv = W > 1600 ? 3 : 2, rec = 30, lw = (W + (nv - 1) * rec) / nv;
      for (var i = 0; i < nv; i++) {
        var x = o.g + i * (lw - rec), y = -e - 2 - (i % 2) * (e + 6);
        var pc = ajout(boite("Porte coulissante", matP, [x, y, o.bas + 3], [lw, e, Hh - 6], { cle: o.cle + "." + i, uid: cleVantail(i), etape: et, ex: [ex[0], ex[1] - (i % 2) * o.X * 0.3, 0], chant: 2 * (lw + Hh),
          glisse: i === 0 ? { dx: lw - rec } : undefined }));
        // Cuvette près du bord qui ne passe pas derrière l'autre vantail.
        var xc = i === 0 ? x + 45 : x + lw - 45, zc = o.bas + Math.min(Hh / 2, 1000 - o.bas > 200 ? 1000 - o.bas : Hh / 2);
        ajout(boite("Poignée", "poignee", [xc - 17, y - 1, zc - 17], [34, 2, 34], { uid: vantail + ".po", avec: vantail, etape: et, ex: ex, glisse: pc.glisse }));
        q(POIGNEES.cuvette.nom, 1);
        trou([xc, y, zc], [0, 1, 0], 35, 10, "Cuvette de poignée");
        vantaux.push(pc);
      }
      vantail = null;
      acc.pieces.push(boite("Rail", "rail", [o.g, -2 * e - 14, o.haut - 3], [W, 2 * e + 12, 3], { etape: et, ex: ex }));
      acc.pieces.push(boite("Rail", "rail", [o.g, -2 * e - 14, o.bas], [W, 2 * e + 12, 3], { etape: et, ex: ex }));
      q("Kit de rails pour portes coulissantes en applique (haut et bas, " + Math.ceil(W / 100) * 10 + " cm)", 1, "pour panneaux de " + e + " mm, " + nv + " vantaux");
      acc.outils["Mèche Forstner Ø 35 mm"] = 1; acc.outils["Scie à métaux"] = 1;
      acc.n += nv; acc.coulissantes = (acc.coulissantes || 0) + 1;
      return;
    }
    if (op.sorte === "abattante") vantaux.push({ x: o.g, w: W, axe: "b" });
    else if (op.sorte === "double" && W >= 260) { var w2 = (W - j) / 2; vantaux.push({ x: o.g, w: w2, axe: "g" }, { x: o.g + w2 + j, w: w2, axe: "d" }); }
    else vantaux.push({ x: o.g, w: W, axe: op.sens === "droite" ? "d" : "g" });
    if (op.sorte === "double" && W < 260) acc.alertes.push("Une case est trop étroite pour deux portes (" + cm(W) + ") : elle en reçoit une seule.");
    vantaux.forEach(function (v, k) {
      var x = v.x, w = v.w, y = -e, ouvre;
      if (v.axe === "g") ouvre = { o: [x, -e, o.bas], a: [0, 0, 1], ang: -1.92 };
      else if (v.axe === "d") ouvre = { o: [x + w, -e, o.bas], a: [0, 0, 1], ang: 1.92 };
      else ouvre = { o: [x, -e, o.bas], a: [1, 0, 0], ang: 1.57 };
      var nom = op.sorte === "abattante" ? "Abattant" : "Porte";
      ajout(boite(nom, matP, [x, y, o.bas], [w, e, Hh], { cle: o.cle + "." + k, uid: cleVantail(k), etape: et, ex: ex, chant: 2 * (w + Hh), ouvre: ouvre }));
      // Charnières : sur le chant côté axe, cuvettes Ø 35 sur la face intérieure de la porte, embases sur le caisson.
      var long = v.axe === "b" ? w : Hh, nC = v.axe === "b" ? (w > 900 ? 3 : 2) : charnieres(Hh) + (w > 600 ? 1 : 0);
      var surBord = v.axe === "g" ? o.bordG : v.axe === "d" ? o.bordD : true;
      positionsLe(long, nC).forEach(function (t) {
        // Le montant qui porte la charnière : son milieu et sa face côté case.
        var milieu = v.axe === "g" ? (o.bordG ? o.g + e / 2 : o.g - 1.5) : (o.bordD ? o.d - e / 2 : o.d + 1.5);
        var faceM = v.axe === "g" ? milieu + e / 2 : milieu - e / 2, nm = v.axe === "g" ? [-1, 0, 0] : [1, 0, 0];
        if (v.axe === "b") {
          // Abattant : charnières sur le chant avant du dessous de la case et sur la face intérieure de l'abattant.
          trou([x + t, 0, o.bas + 25], [0, -1, 0], 2, 10, "Avant-trou de charnière d'abattant (porte)", "charniere");
          trou([x + t, 0, o.bas + 9], [0, 1, 0], 2, 12, "Avant-trou de charnière d'abattant (meuble)", "charniere");
          return;
        }
        if (op.charn === "visible") {
          // Charnière à lames : une lame sur la face intérieure de la porte, l'autre sur le chant avant du montant.
          trou([v.axe === "g" ? x + 12 : x + w - 12, 0, o.bas + t], [0, -1, 0], 2, 10, "Avant-trou de charnière (porte)", "charniere");
          trou([milieu, 0, o.bas + t], [0, 1, 0], 2, 12, "Avant-trou de charnière (montant)", "charniere");
          return;
        }
        var xc = v.axe === "g" ? x + 22.5 : x + w - 22.5, zc = o.bas + t;
        trou([xc, 0, zc], [0, -1, 0], 35, 13, "Cuvette de charnière", "charniere");
        // Embase : deux trous (vis Euro Ø 5) à 37 mm du chant avant du montant, 32 mm d'écart.
        [-16, 16].forEach(function (dz) { trou([faceM, 37, zc + dz], nm, 5, 11, "Embase de charnière", "charniere"); });
      });
      var typeC = op.charn === "visible" ? null : surBord ? "applique totale (bras droit)" : "semi-applique (bras coudé 9,5 mm)";
      if (v.axe === "b") {
        q("Charnière d'abattant (secrétaire), à visser", nC);
        q("Compas d'abattant à frein (garde l'abattant à plat)", w > 450 ? 2 : 1, "un de chaque côté");
      } else if (op.charn === "visible") q("Charnière de meuble visible à lames, avec vis", nC, "pour panneau de " + e + " mm");
      else q("Charnière invisible Ø 35 mm " + (op.charn === "amortie" ? "amortie, " : "") + (op.poignee === "poussoir" ? "sans ressort, " : "") + typeC + ", avec embase", nC);
      if (op.charn !== "visible" && v.axe !== "b") acc.outils["Mèche Forstner Ø 35 mm"] = 1;
      // Poignée : du côté qui s'ouvre.
      var bordLibre = v.axe === "g" ? x + w : v.axe === "d" ? x : null;
      var zc2 = v.axe === "b" ? o.haut - 40 : (Hh < 300 ? o.bas + Hh / 2 : Math.max(o.bas + 100, Math.min(o.haut - 100, 1000)));
      var xp = v.axe === "b" ? x + w / 2 : (v.axe === "g" ? bordLibre - 40 : bordLibre + 40);
      if (op.poignee === "barre") {
        if (v.axe === "b") { ajout(boite("Poignée", "poignee", [xp - 64, -e - 26, zc2 - 6], [128, 26, 12], { uid: vantail + ".po", avec: vantail, etape: et, ex: ex, ouvre: ouvre })); [-64, 64].forEach(function (d) { trou([xp + d, -e, zc2], [0, 1, 0], 5, "trav", "Poignée (Ø 5 traversant)"); }); }
        else { ajout(boite("Poignée", "poignee", [xp - 6, -e - 26, zc2 - 64], [12, 26, 128], { uid: vantail + ".po", avec: vantail, etape: et, ex: ex, ouvre: ouvre })); [-64, 64].forEach(function (d) { trou([xp, -e, zc2 + d], [0, 1, 0], 5, "trav", "Poignée (Ø 5 traversant)"); }); }
      } else if (op.poignee === "bouton") {
        ajout(boite("Poignée", "poignee", [xp - 12, -e - 24, zc2 - 12], [24, 24, 24], { uid: vantail + ".po", avec: vantail, etape: et, ex: ex, ouvre: ouvre }));
        trou([xp, -e, zc2], [0, 1, 0], 5, "trav", "Bouton (Ø 5 traversant)");
      } else if (op.poignee === "cuvette") {
        ajout(boite("Poignée", "poignee", [xp - 17, -e - 1, zc2 - 17], [34, 2, 34], { uid: vantail + ".po", avec: vantail, etape: et, ex: ex, ouvre: ouvre }));
        trou([xp, -e, zc2], [0, 1, 0], 35, 10, "Cuvette de poignée");
        acc.outils["Mèche Forstner Ø 35 mm"] = 1;
      }
      if (op.poignee === "poussoir") q(POIGNEES.poussoir.nom, 1, "un par porte, en haut côté ouverture");
      else q(POIGNEES[op.poignee].nom, 1);
      acc.n++;
    });
  }

  // ------------------------------------------------------------ vues de côté et de dessus
  // pr.profil : le côté, points [profondeur (0 avant, 1 mur), hauteur (0 sol, 1 haut)].
  // pr.dessus : le dessus, points [largeur (0 gauche, 1 droite), profondeur (0 avant, 1 mur)].
  // Sans l'une ou l'autre, le meuble garde la même profondeur partout.
  var FORMES_COTE = [
    ["droit", "Droit", null],
    ["incline", "Avant incliné", [[0, 0], [1, 0], [1, 1], [0.5, 1]]],
    ["haut", "Haut moins profond", [[0, 0], [1, 0], [1, 1], [0.5, 1], [0.5, 0.5], [0, 0.5]]],
    ["avancee", "Haut en avancée", [[0.4, 0], [1, 0], [1, 1], [0, 1], [0, 0.7], [0.4, 0.7]]]
  ];
  var FORMES_DESSUS = [
    ["droit", "Droit", null],
    ["gauche", "Moins profond à gauche", [[0, 0.4], [0.4, 0.4], [0.4, 0], [1, 0], [1, 1], [0, 1]]],
    ["droite", "Moins profond à droite", [[0, 0], [0.6, 0], [0.6, 0.4], [1, 0.4], [1, 1], [0, 1]]],
    ["pans", "Pans coupés", [[0, 0.35], [0.2, 0], [0.8, 0], [1, 0.35], [1, 1], [0, 1]]],
    ["arc", "Avant en arc", (function () { var r = []; for (var i = 0; i <= 8; i++) { var x = i / 8; r.push([x, Math.round(0.35 * Math.pow(2 * x - 1, 2) * 1000) / 1000]); } return r.concat([[1, 1], [0, 1]]); })()]
  ];
  // Ce qui ne va pas dans une vue (une vue fausse est ignorée par le calcul).
  function verifierVue(pts, sorte) {
    if (!pts || pts.length < 3) return [];
    var m = [], xs = pts.map(function (q) { return q[0]; }), ys = pts.map(function (q) { return q[1]; });
    var mn = function (a) { return Math.min.apply(null, a); }, mx = function (a) { return Math.max.apply(null, a); };
    var aire = Math.abs(aire2(pts));
    for (var i = 0; i < pts.length; i++) for (var j = i + 2; j < pts.length; j++) {
      if (i === 0 && j === pts.length - 1) continue;
      if (croise(pts[i], pts[(i + 1) % pts.length], pts[j], pts[(j + 1) % pts.length])) { m.push("Le contour se croise lui-même : déplace un point."); i = pts.length; break; }
    }
    function a(x, y) { return pts.some(function (q) { return Math.abs(q[0] - x) < 0.02 && Math.abs(q[1] - y) < 0.02; }); }
    if (sorte === "cote") {
      if (!a(1, 0) || !a(1, 1)) m.push("Vue de côté : l'arrière doit toucher le mur sur toute la hauteur (coins en bas et en haut à l'arrière).");
      if (mn(ys) > 0.01 || mx(ys) < 0.99) m.push("Vue de côté : la hauteur doit être celle de la vue de face.");
      if (mn(xs) > 0.01) m.push("Vue de côté : un point au moins doit être à l'avant (profondeur totale).");
    } else {
      if (!a(0, 1) || !a(1, 1)) m.push("Vue de dessus : l'arrière doit être droit, contre le mur, sur toute la largeur.");
      if (mn(xs) > 0.01 || mx(xs) < 0.99) m.push("Vue de dessus : la largeur doit être celle de la vue de face.");
      if (mn(ys) > 0.01) m.push("Vue de dessus : un point au moins doit être à l'avant (profondeur totale).");
    }
    if (aire < 0.1) m.push("La forme est trop étroite.");
    return m;
  }
  function croise(a, b, c, d) {
    function o(p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); }
    var d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
    return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9));
  }
  function decoupe(poly, ax, val, plus) {   // garde la partie de poly où coord[ax] >= val (plus) ou <= val
    var out = [];
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length];
      var ia = plus ? a[ax] >= val - 1e-6 : a[ax] <= val + 1e-6, ib = plus ? b[ax] >= val - 1e-6 : b[ax] <= val + 1e-6;
      if (ia) out.push(a);
      if (ia !== ib) { var t = (val - a[ax]) / (b[ax] - a[ax]); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
    }
    return out;
  }
  // Les formes d'un meuble de largeur L, hauteur H, profondeur D (sans le fond).
  function formes(pr, L, H, D) {
    var cote = pr.profil && pr.profil.length >= 3 && !verifierVue(pr.profil, "cote").length ? pr.profil.map(function (q) { return [q[0] * D, q[1] * H]; }) : null;
    var dessus = pr.dessus && pr.dessus.length >= 3 && !verifierVue(pr.dessus, "dessus").length ? pr.dessus.map(function (q) { return [q[0] * L, q[1] * D]; }) : null;
    var dessusYX = dessus ? dessus.map(function (q) { return [q[1], q[0]]; }) : null;
    function plage(poly, a0, a1) {   // [avant, arrière] commun à toute la plage a0..a1
      var r = [0, D]; if (!poly) return r;
      var n = 6; for (var k = 0; k <= n; k++) {
        var t = a0 + (a1 - a0) * k / n; t = Math.min(Math.max(t, a0 + 0.5), a1 - 0.5);
        var c = coupe(poly, t); if (c) { r[0] = Math.max(r[0], c[0]); r[1] = Math.min(r[1], c[1]); }
      }
      return r;
    }
    function avantMin(poly, a0, a1) {   // le point le plus en avant sur la plage
      var r = D; if (!poly) return 0;
      for (var k = 0; k <= 6; k++) { var c = coupe(poly, a0 + (a1 - a0) * k / 6 + (k === 0 ? 0.5 : k === 6 ? -0.5 : 0)); if (c) r = Math.min(r, c[0]); }
      return r;
    }
    return {
      actif: !!(cote || dessus), cote: cote, dessus: dessus,
      corde: function (x0, x1, z0, z1) { var a = plage(cote, z0, z1), b = plage(dessusYX, x0, x1); return [Math.max(a[0], b[0]), Math.min(a[1], b[1])]; },
      // L'avant le plus avancé d'une case (une porte ou une façade se pose devant).
      avant: function (x0, x1, z0, z1) { return Math.max(avantMin(cote, z0, z1), avantMin(dessusYX, x0, x1)); },
      // Profil (profondeur, hauteur) d'un panneau vertical entre x0 et x1.
      profilV: function (x0, x1, z0, z1) {
        var poly = cote ? cote.map(function (q) { return q.slice(); }) : [[0, 0], [D, 0], [D, H], [0, H]];
        poly = decoupe(decoupe(poly, 1, z0, true), 1, z1, false);
        var c = plage(dessusYX, x0, x1);
        return decoupe(decoupe(poly, 0, c[0], true), 0, c[1], false);
      },
      // Plan (largeur, profondeur) d'un panneau horizontal entre z0 et z1.
      planH: function (x0, x1, z0, z1) {
        var poly = dessus ? dessus.map(function (q) { return q.slice(); }) : [[0, 0], [L, 0], [L, D], [0, D]];
        poly = decoupe(decoupe(poly, 0, x0, true), 0, x1, false);
        var c = plage(cote, z0, z1);
        return decoupe(decoupe(poly, 1, c[0], true), 1, c[1], false);
      }
    };
  }
  // Pièces taillées aux formes : un panneau vertical (épaisseur selon la largeur), un panneau horizontal (selon la hauteur).
  function pieceV(nom, mat, F, x0, x1, z0, z1, opts) {
    var poly = F.profilV(x0, x1, z0, z1); if (poly.length < 3 || Math.abs(aire2(poly)) < 400) return null;
    return prisme(nom, mat, poly, x1 - x0, [x0, 0, 0], [0, 1, 0], [0, 0, 1], opts);
  }
  function pieceH(nom, mat, F, x0, x1, z0, z1, opts) {
    var poly = F.planH(x0, x1, z0, z1); if (poly.length < 3 || Math.abs(aire2(poly)) < 400) return null;
    return prisme(nom, mat, poly, z1 - z0, [0, 0, z0], [1, 0, 0], [0, 1, 0], opts);
  }
  // Recule les pièces (et perçages) ajoutées depuis n0 / k0 jusqu'à l'avant de leur case.
  // Les embases de charnière se vissent à 37 mm de l'avant du montant, là où il est : F donne cet avant.
  function avancerA(pieces, n0, ops, k0, dy, F, alertes) {
    for (var i = n0; i < pieces.length && dy; i++) { var q = pieces[i]; q.o = [q.o[0], q.o[1] + dy, q.o[2]]; if (q.ouvre) q.ouvre.o = [q.ouvre.o[0], q.ouvre.o[1] + dy, q.ouvre.o[2]]; }
    if (!ops) return;
    var retrait = 0;
    for (var k = k0; k < ops.length; k++) {
      var o = ops[k], y = o.p[1] + dy;
      if (F && F.actif && /^Embase/.test(o.nom)) {
        var x = o.p[0] + o.n[0] * 5, av = F.corde(x - 1, x + 1, o.p[2] - 1, o.p[2] + 1)[0];
        y = av + (o.p[1] - 0); retrait = Math.max(retrait, av - dy);
      }
      o.p = [o.p[0], y, o.p[2]];
    }
    if (retrait > 5 && alertes) alertes.push("Une porte est posée d'aplomb devant la partie la plus avancée de sa case, mais le montant qui porte ses charnières est en retrait de " + cm(retrait) + " : il faut des charnières à embase rehaussée, ou une case dont l'avant est droit.");
  }

  // L'étape « Poser les portes », écrite d'après les portes du meuble.
  function etapePortes(acc) {
    var t = [], s = acc.sortes || {}, q = Object.keys(acc.quinc).join(" ");
    if (/Ø 35 mm (amortie, )?(sans ressort, )?(applique|semi)/.test(q) || /invisible/.test(q)) t.push("Charnières invisibles : sur la face intérieure de chaque porte, perce les cuvettes Ø 35 mm, 13 mm de profondeur, le centre à 22,5 mm du chant (voir le plan de chaque porte). Visse les embases dans le meuble à 37 mm du chant avant, clipse les portes, puis règle le jeu avec les trois vis de chaque charnière.");
    if (/visible à lames/.test(q)) t.push("Charnières visibles : présente la porte avec des cales de 2 mm, trace, fais les avant-trous Ø 2 mm puis visse chaque charnière.");
    if (s.abattante) t.push("Abattant : visse les charnières d'abattant sur le chant avant du dessous de la case et sur l'abattant, puis les compas de chaque côté : l'abattant doit s'arrêter à plat.");
    if (s.coulissante) t.push("Portes coulissantes : coupe les rails à la largeur (scie à métaux), visse-les en haut et en bas, bien parallèles. Engage les vantaux par le haut, puis fais-les descendre dans le rail du bas.");
    if (/cuvette/.test(q)) t.push("Cuvettes : perce Ø 35 mm sur 10 mm, sans traverser, puis enfonce la cuvette.");
    if (/barre|Bouton/.test(q)) t.push("Poignées : perce Ø 5 mm de part en part depuis l'avant, une chute serrée derrière pour ne pas faire éclater la face intérieure.");
    if (/Poussoir/.test(q)) t.push("Poussoirs : visse-les dans le meuble en haut, côté ouverture, et règle leur longueur pour que la porte affleure.");
    if (/charnière/i.test(q)) t.push("Avant de percer, compare avec la notice des charnières que tu as achetées : diamètre, profondeur, distance au chant et position des embases changent d'un modèle à l'autre. Si elles diffèrent, c'est la notice qui a raison.");
    return { titre: "Poser les portes", texte: t.join(" "), astuce: "Une mèche Forstner avec butée de profondeur évite de traverser la porte. Perce d'abord sur une chute pour régler la butée.", n: 5 };
  }

  // ------------------------------------------------------------ générateurs
  var COULISSES = [250, 300, 350, 400, 450, 500, 550];
  // La plinthe laisse toujours 10 cm au caisson : plus haute, elle donnait un fond et des portes de hauteur nulle ou négative.
  function socleDe(p) { return p.pose === "mur" ? 0 : Math.max(0, Math.min(p.socle || 0, p.H - 100)); }
  function charnieres(h) { return h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5; }

  // Un meuble à caisson : bibliothèque, étagère, buffet, étagère échelle, meuble dessiné au doigt.
  function genMeuble(pr) {
    var p = pr.params, M = MAT[p.mat] || MAT.mela18, e = M.ep, mat = MAT[p.mat] ? p.mat : "mela18";
    var L = p.L, H = p.H, P = p.P, s = socleDe(p), ef = p.fond === "hdf" ? 3 : 0, D = P - ef;
    var lay = pr.layout || { etageres: [], montants: [] };
    var FM = formes(pr, L, H, D), prof = FM.cote || [[0, 0], [D, 0], [D, H], [0, H]];
    function corde(z0, z1, x0, x1) { return FM.corde(x0 == null ? 0 : x0, x1 == null ? L : x1, z0, z1); }
    // Avec une vue de dessus, les panneaux prennent sa forme ; sinon ce sont des pavés, comme avant.
    function horiz(nom, x0, x1, z0, z1, opts) {
      if (FM.dessus) return pieceH(nom, mat, FM, x0, x1, z0, z1, opts);
      var c = corde(z0, z1); return boite(nom, mat, [x0, c[0], z0], [x1 - x0, c[1] - c[0], z1 - z0], opts);
    }
    function vert(nom, x0, x1, z0, z1, opts) {
      if (FM.actif) return pieceV(nom, mat, FM, x0, x1, z0, z1, opts);
      var c = corde(z0, z1); return boite(nom, mat, [x0, c[0], z0], [x1 - x0, c[1] - c[0], z1 - z0], opts);
    }
    function poser(q) { if (q) pieces.push(q); return q; }
    var X = Math.max(L, H, P) * 0.3, pieces = [], quinc = [], alertes = [], vis = 0;
    if (p.pose !== "mur" && p.socle > s) alertes.push("La plinthe est ramenée à " + cm(s) + " : plus haute, il ne resterait pas de place pour le caisson.");
    function joint(l) { vis += Math.max(2, Math.ceil(l / 150) + 1); }
    var Zf = function (f) { return s + e / 2 + f * (H - s - e); }, Xf = function (f) { return f * L; };
    var zb = s + e, zt = H - e;
    // Caisson.
    if (FM.dessus) {
      poser(pieceV("Côté gauche", mat, FM, 0, e, 0, H, { etape: 1, ex: [-X, 0, 0], chant: H }));
      poser(pieceV("Côté droit", mat, FM, L - e, L, 0, H, { etape: 1, ex: [X, 0, 0], chant: H }));
    } else {
      pieces.push(prisme("Côté gauche", mat, prof, e, [0, 0, 0], [0, 1, 0], [0, 0, 1], { etape: 1, ex: [-X, 0, 0], chant: H }));
      pieces.push(prisme("Côté droit", mat, prof, e, [L - e, 0, 0], [0, 1, 0], [0, 0, 1], { etape: 1, ex: [X, 0, 0], chant: H }));
    }
    var c = corde(H - e, H);
    poser(horiz("Dessus", e, L - e, H - e, H, { etape: 1, ex: [0, 0, X * 0.8], chant: L - 2 * e })); joint(c[1] - c[0]); joint(c[1] - c[0]);
    c = corde(s, s + e);
    poser(horiz("Dessous", e, L - e, s, s + e, { etape: 1, ex: [0, 0, -X * 0.35], chant: L - 2 * e })); joint(c[1] - c[0]); joint(c[1] - c[0]);
    if (s >= 30) { pieces.push(boite("Plinthe", mat, [e, c[0] + 20, 0], [L - 2 * e, e, s], { etape: 1, ex: [0, -X * 0.8, -X * 0.3], chant: L - 2 * e })); vis += 4; }
    // Séparations (montants) et étagères ; une étagère traversée par un montant est coupée en deux.
    var nMontants = 0;
    lay.montants.forEach(function (q) {
      var z0 = q.y0 <= 0.001 ? zb : Zf(q.y0) + e / 2, z1 = q.y1 >= 0.999 ? zt : Zf(q.y1) - e / 2;
      if (z1 - z0 < 20) return;
      var cc = corde(z0, z1, Xf(q.x) - e / 2, Xf(q.x) + e / 2);
      poser(vert("Séparation", Xf(q.x) - e / 2, Xf(q.x) + e / 2, z0, z1, { uid: "separation:" + q.id, etape: 2, ex: [0, -X * 0.7, 0], chant: z1 - z0 }));
      joint(cc[1] - cc[0]); joint(cc[1] - cc[0]); nMontants++;
    });
    var grosses = cases(lay, true), tiroirs = grosses.filter(function (c) { return typeCase(pr, c) === "tiroirs"; });
    var tablettes = [], nFixes = 0, nRegl = 0;
    lay.etageres.forEach(function (t) {
      var coupes = lay.montants.filter(function (q) { return q.x > t.x0 + 1e-3 && q.x < t.x1 - 1e-3 && q.y0 < t.y - 1e-3 && q.y1 > t.y + 1e-3; }).sort(function (a, b) { return a.x - b.x; });
      var xs = [t.x0].concat(coupes.map(function (q) { return q.x; }), [t.x1]);
      // Une étagère coupée : chaque morceau se reconnaît à la séparation qui le borde à gauche.
      for (var i = 0; i + 1 < xs.length; i++) tablettes.push({ y: t.y, x0: xs[i], x1: xs[i + 1], fixe: t.fixe, uid: "etagere:" + t.id + (i ? ":" + coupes[i - 1].id : "") });
    });
    tablettes = tablettes.filter(function (t) { return !tiroirs.some(function (c) { return t.y > c.y0 + 1e-3 && t.y < c.y1 - 1e-3 && t.x0 < c.x1 - 1e-3 && t.x1 > c.x0 + 1e-3; }); });
    tablettes.forEach(function (t) {
      var fixe = !p.reglables || t.fixe || lay.montants.some(function (q) { return (Math.abs(q.y0 - t.y) < 1e-3 || Math.abs(q.y1 - t.y) < 1e-3) && q.x >= t.x0 - 1e-3 && q.x <= t.x1 + 1e-3; });
      var xa = t.x0 <= 0.001 ? e : Xf(t.x0) + e / 2, xb = t.x1 >= 0.999 ? L - e : Xf(t.x1) - e / 2, z = Zf(t.y) - e / 2;
      if (xb - xa < 40) return;
      var cc = corde(z, z + e, xa, xb), jeu = fixe ? 0 : 2, oe = { uid: t.uid, etape: fixe ? 2 : 6, ex: [0, -X * (fixe ? 0.9 : 1.1), 0], chant: xb - xa };
      if (FM.dessus) poser(pieceH(fixe ? "Étagère fixe" : "Étagère réglable", mat, FM, xa + jeu / 2, xb - jeu / 2, z, z + e, oe));
      else pieces.push(boite(fixe ? "Étagère fixe" : "Étagère réglable", mat, [xa + jeu / 2, cc[0] + jeu, z], [xb - xa - jeu, cc[1] - cc[0] - jeu, e], oe));
      if (fixe) { joint(cc[1] - cc[0]); joint(cc[1] - cc[0]); nFixes++; } else nRegl++;
      if (xb - xa > (mat === "mela18" ? 800 : 900)) alertes.push("Une étagère mesure " + cm(xb - xa) + " de long : au-delà de " + (mat === "mela18" ? 80 : 90) + " cm, elle fléchit sous des livres. Ajoute une séparation.");
    });
    // Fond.
    if (ef) pieces.push(boite("Fond", "hdf3", [2, D, s + 2], [L - 4, 3, H - s - 4], { etape: 3, ex: [0, X * 1.1, 0] }));
    // Portes et tiroirs, case par case.
    var nPortes = 0, nTiroirs = 0, coul = {}, pasDeTiroir = false, tiroirsPoses = [];
    var acc = { pieces: pieces, quinc: {}, ops: [], alertes: alertes, n: 0, outils: {}, sortes: {} };
    grosses.forEach(function (cs) {
      var type = typeCase(pr, cs); if (type === "ouvert") return;
      var g = cs.x0 <= 0.001 ? 0 : Xf(cs.x0), d = cs.x1 >= 0.999 ? L : Xf(cs.x1), bas = cs.y0 <= 0.001 ? s : Zf(cs.y0), haut = cs.y1 >= 0.999 ? H : Zf(cs.y1);
      var jg = cs.x0 <= 0.001 ? 0 : 1.5, jd = cs.x1 >= 0.999 ? 0 : 1.5, jb = cs.y0 <= 0.001 ? 0 : 1.5, jh = cs.y1 >= 0.999 ? 0 : 1.5;
      if (type === "porte") {
        var cel = celluleDe(pr, cs), n0 = pieces.length, k0 = acc.ops.length;
        acc.sortes[optionsPorte(cel, d - g - jg - jd).sorte] = 1;
        poserPortes({ g: g + jg, d: d - jd, bas: bas + jb, haut: haut - jh, bordG: cs.x0 <= 0.001, bordD: cs.x1 >= 0.999, e: e, mat: mat, X: X,
          cle: "porte" + Math.round(cs.x0 * 1000) + "-" + Math.round(cs.y0 * 1000), uid: cel && "porte:" + cel.id, cel: cel, etape: 5 }, acc);
        if (FM.actif) avancerA(pieces, n0, acc.ops, k0, FM.avant(g, d, bas, haut), FM, alertes);
      } else if (type === "tiroirs") {
        var ixa = cs.x0 <= 0.001 ? e : Xf(cs.x0) + e / 2, ixb = cs.x1 >= 0.999 ? L - e : Xf(cs.x1) - e / 2;
        var iza = cs.y0 <= 0.001 ? zb : Zf(cs.y0) + e / 2, izb = cs.y1 >= 0.999 ? zt : Zf(cs.y1) - e / 2;
        var cc = corde(iza, izb, ixa, ixb), Ld = 0, n0t = pieces.length, avT = FM.actif ? FM.avant(ixa, ixb, iza, izb) : 0;
        cc = [avT, cc[1]];
        COULISSES.forEach(function (l) { if (l <= cc[1] - cc[0] - 20) Ld = l; });
        if (!Ld || ixb - ixa < 150) { pasDeTiroir = true; return; }
        var nt = borne(Math.round((izb - iza) / 200), 1, 4), hf = (haut - bas - jb - jh - (nt - 1) * 3) / nt, hs = (izb - iza) / nt;
        var bw = ixb - ixa - 2 * 13, cid = (celluleDe(pr, cs) || {}).id;
        for (var k = 0; k < nt; k++) {
          var zf = bas + jb + k * (hf + 3), z0 = iza + k * hs + 10, bh = Math.max(60, Math.round(hs - 45)), y0 = 2;
          var gl0 = { dy: -Ld * 0.55 }, base = "tiroir:" + cid + "." + k, et = function (c) { return { uid: base + "." + c, groupe: base, etape: 4, ex: [0, -X * 1.25, 0], glisse: gl0 }; };
          pieces.push(boite("Côté de tiroir", mat, [ixa + 13, y0, z0 + 3], [e, Ld, bh], et("g")));
          pieces.push(boite("Côté de tiroir", mat, [ixb - 13 - e, y0, z0 + 3], [e, Ld, bh], et("d")));
          pieces.push(boite("Avant de tiroir", mat, [ixa + 13 + e, y0, z0 + 3], [bw - 2 * e, e, bh], et("av")));
          pieces.push(boite("Arrière de tiroir", mat, [ixa + 13 + e, y0 + Ld - e, z0 + 3], [bw - 2 * e, e, bh], et("ar")));
          pieces.push(boite("Fond de tiroir", "hdf3", [ixa + 13, y0, z0], [bw, Ld, 3], et("f")));
          pieces.push(boite("Façade de tiroir", mat, [g + jg, -e, zf], [d - g - jg - jd, e, hf], { uid: base + ".fa", groupe: base, etape: 4, ex: [0, -X * 1.8, 0], chant: 2 * (d - g + hf), glisse: gl0 }));
          pieces.push(boite("Poignée", "poignee", [(g + d) / 2 - 64, -e - 26, zf + hf * 0.62], [128, 26, 12], { uid: base + ".po", groupe: base, avec: base + ".fa", etape: 4, ex: [0, -X * 1.8, 0], glisse: gl0 }));
          vis += 8; nTiroirs++; coul[Ld] = (coul[Ld] || 0) + 1; tiroirsPoses.push([base, Ld]);
        }
        avancerA(pieces, n0t, null, 0, avT);
      }
    });
    if (pasDeTiroir) alertes.push("Un tiroir n'a pas la place (profondeur ou largeur trop faible) : la case reste ouverte.");
    nPortes = acc.n;
    // Quincaillerie.
    var chant = pieces.reduce(function (t, q) { return t + (q.chant || 0); }, 0);
    quinc.push({ nom: "Vis à bois 4 × 50 mm (tête fraisée)", qte: vis, note: "boîte de " + (vis > 100 ? 200 : 100) });
    if (mat === "mela18") quinc.push({ nom: "Cache-vis blancs adhésifs", qte: vis });
    quinc.push({ nom: "Colle à bois (vinylique)", qte: 1, unite: "flacon" });
    if (ef) quinc.push({ nom: "Pointes à tête plate 20 mm (pour le fond)", qte: Math.ceil(2 * (L + H) / 120) + (nFixes + nMontants) * 4 });
    if (nRegl) quinc.push({ nom: "Taquets d'étagère Ø 5 mm", qte: nRegl * 4, note: "trous Ø 5 mm, 12 mm de profondeur" });
    Object.keys(acc.quinc).forEach(function (k) { quinc.push({ nom: k, qte: acc.quinc[k].qte, note: acc.quinc[k].note }); });
    if (nTiroirs) quinc.push({ nom: "Poignées de tiroir, entraxe 128 mm", qte: nTiroirs });
    Object.keys(coul).forEach(function (l) { quinc.push({ nom: "Coulisses de tiroir à billes " + l + " mm (paire)", qte: coul[l] }); });
    if (M.chant && chant) quinc.push({ nom: CHANTS[M.chant], qte: Math.ceil(chant * 1.1 / 5000), unite: "rouleau", note: m(chant) + " de chants visibles" });
    if (p.pose === "mur") quinc.push({ nom: "Équerres de suspension (ou rail) + chevilles adaptées au mur", qte: L > 1000 ? 3 : 2, note: "voir le guide « Fixer une étagère sur du placo » ou « sur un mur plein »" });
    else if (H > 900 || pr.profil) quinc.push({ nom: "Fixation anti-basculement (équerre ou sangle) + cheville", qte: L > 1200 ? 2 : 1 });
    if (M.peindre) quinc.push({ nom: "Sous-couche et peinture pour bois", qte: 1, unite: "lot" });
    // Le montage.
    var etapes = [
      { titre: "Assembler le caisson", texte: "Pose un côté à plat. Encolle les chants du dessus et du dessous, place-les et visse à travers le côté (pré-perce Ø 3 mm à 9 mm du bord). Retourne et fixe le second côté." + (s >= 30 ? " Visse la plinthe en retrait, sous le dessous." : ""), astuce: "Vise le milieu de l'épaisseur du panneau : trace un trait à 9 mm du bord avant de pré-percer.", n: 1 }
    ];
    if (nMontants || nFixes) etapes.push({ titre: "Poser les séparations et les étagères fixes", texte: "Trace leur emplacement sur les côtés et le dessous, à l'équerre. Pré-perce, encolle, visse. Commence par le bas et monte.", astuce: "Une cale coupée à la hauteur voulue tient l'étagère pendant le vissage.", n: 2 });
    if (ef) etapes.push({ titre: "Mettre d'équerre et poser le fond", texte: "Mesure les deux diagonales : elles doivent être égales. Le meuble est alors d'équerre. Pose le fond et cloue tous les 12 cm sur le pourtour et sur les étagères fixes.", astuce: "Le fond, une fois cloué, bloque l'équerrage : vérifie bien avant.", n: 3 });
    if (nTiroirs) etapes.push({ titre: "Monter les tiroirs", texte: "Assemble chaque caisson de tiroir (deux côtés, avant, arrière), cloue le fond dessous. Visse les coulisses dans le meuble, de niveau, puis sur les tiroirs, aux positions et avec le jeu donnés par leur notice. Fixe les façades depuis l'intérieur en laissant 3 mm entre elles.", astuce: "Pose d'abord la façade avec du double face, règle le jeu, puis visse.", n: 4 });
    if (nPortes) etapes.push(etapePortes(acc));
    if (nRegl) etapes.push({ titre: "Installer les étagères réglables", texte: "Perce les trous de taquets Ø 5 mm tous les 32 mm à 4 cm de l'avant et de l'arrière, avec un gabarit. Pose les taquets et les étagères.", astuce: "Un bout de tasseau percé sert de gabarit : tous les trous seront à la même hauteur.", n: 6 });
    etapes.push({ titre: p.pose === "mur" ? "Fixer au mur" : "Mettre en place", texte: p.pose === "mur" ? "Trace l'emplacement au niveau. Fixe les équerres ou le rail avec les chevilles qui conviennent au mur, puis accroche le meuble." : "Place le meuble, cale-le de niveau." + (H > 900 || pr.profil ? " Fixe-le au mur avec la fixation anti-basculement : c'est indispensable." : ""), n: 7 });
    return {
      pieces: pieces, quinc: quinc, etapes: etapes, alertes: alertes, dims: [L, P + (nPortes + nTiroirs ? (acc.coulissantes ? 2 * e + 14 : e) : 0), H], ops: acc.ops, tiroirs: tiroirsPoses, avec: acc.avec || {},
      outils: ["Mètre ruban", "Équerre", "Crayon", "Perceuse-visseuse", "Serre-joints", "Scie circulaire ou scie sauteuse (ou débit en magasin)"].concat(M.chant ? ["Fer à repasser (chants)", "Cutter"] : []).concat(Object.keys(acc.outils)).concat(ef ? ["Marteau"] : []).concat(["Cale à poncer", "Lunettes", "Masque FFP2", "Casque antibruit"]),
      securite: "Lunettes et casque à la scie, masque pour le ponçage (la poussière de MDF et d'aggloméré est irritante). Un grand meuble se fixe toujours au mur : il peut basculer sur un enfant.",
      controle: ["Diagonales égales", { n: 5, t: "portes alignées avec un jeu régulier" }, { n: 4, t: "tiroirs qui coulissent sans frotter" }, "meuble fixé au mur"],
      temps: 60 + pieces.length * 10 + nTiroirs * 40 + nPortes * 20
    };
  }

  // Une table : table basse, bureau, banc, établi.
  function genTable(pr) {
    var p = pr.params, L = p.L, P = p.P, H = p.H, MP = MAT[p.plateau] || MAT.cp18, Mp = MAT[p.pied] || MAT.sap45, a = Mp.sec[0];
    var nP = p.double ? 2 : 1, eT = MP.ep * nP, d = p.debord == null ? 20 : p.debord, X = Math.max(L, P, H) * 0.3, pieces = [], quinc = [], alertes = [];
    for (var ix = 0; ix < 2; ix++) for (var iy = 0; iy < 2; iy++)
      pieces.push(boite("Pied", p.pied, [ix ? L - d - a : d, iy ? P - d - a : d, 0], [a, a, H - eT], { etape: 1, ex: [(ix ? 1 : -1) * X * 0.25, (iy ? 1 : -1) * X * 0.25, 0] }));
    var hc = Math.min(95, Math.round((H - eT) * 0.3)), ec = 22, zc = H - eT - hc;
    for (iy = 0; iy < 2; iy++) pieces.push(boite("Traverse longue", "pl22", [d + a, iy ? P - d - 5 - ec : d + 5, zc], [L - 2 * d - 2 * a, ec, hc], { etape: 1, ex: [0, (iy ? 1 : -1) * X * 0.5, 0] }));
    for (ix = 0; ix < 2; ix++) pieces.push(boite("Traverse courte", "pl22", [ix ? L - d - 5 - ec : d + 5, d + a, zc], [ec, P - 2 * d - 2 * a, hc], { etape: 1, ex: [(ix ? 1 : -1) * X * 0.5, 0, 0] }));
    if (p.tablette) {
      var zt = Math.min(180, (H - eT) * 0.3);
      for (iy = 0; iy < 2; iy++) pieces.push(boite("Lisse basse", "sap45", [d + a, iy ? P - d - 45 : d, zt - 45], [L - 2 * d - 2 * a, 45, 45], { etape: 2, ex: [0, (iy ? 1 : -1) * X * 0.4, -X * 0.2] }));
      pieces.push(boite("Tablette basse", p.plateau, [d + a + 2, d, zt], [L - 2 * d - 2 * a - 4, P - 2 * d, MP.ep], { etape: 2, ex: [0, 0, X * 0.35] }));
    }
    for (var k = 0; k < nP; k++) pieces.push(boite(nP > 1 ? (k ? "Plateau (dessus)" : "Plateau (dessous)") : "Plateau", p.plateau, [0, 0, H - eT + k * MP.ep], [L, P, MP.ep], { etape: 3, ex: [0, 0, X * (0.9 + k * 0.35)] }));
    if (L - 2 * d - 2 * a > 1600) alertes.push("Plus de 1,60 m entre les pieds : ajoute une traverse au milieu, sous le plateau.");
    if (p.plateau === "pin18" && (L > 2000 || P > 600)) alertes.push("Le pin massif se vend en 200 × 60 cm : pour ce plateau, prends du contreplaqué ou colle deux panneaux.");
    quinc.push({ nom: "Tourillons hêtre Ø 8 × 40 mm", qte: 16 + (p.tablette ? 8 : 0), note: "2 par bout de traverse" });
    quinc.push({ nom: "Colle à bois (vinylique)", qte: 1, unite: "flacon" });
    quinc.push({ nom: p.plateau === "pin18" ? "Fixations de plateau (taquets en 8, le bois massif bouge)" : "Équerres 40 mm + vis 4 × 16 mm (fixer le plateau)", qte: L > 1200 ? 10 : 8 });
    if (nP > 1) quinc.push({ nom: "Vis à bois 4 × 30 mm (coller-visser les deux plateaux)", qte: Math.ceil(L / 200) * Math.ceil(P / 200) });
    if (p.tablette) quinc.push({ nom: "Vis à bois 4 × 40 mm (tablette)", qte: 8 });
    var surf = (L * P * 2 + (p.tablette ? L * P * 2 : 0) + 4 * a * 4 * H) / 1e6;
    quinc.push({ nom: "Vernis, huile ou cire pour bois", qte: Math.max(0.5, Math.ceil(surf * 2 / 12 * 2) / 2), unite: "L", note: "2 couches, environ " + fmt(surf, 1) + " m²" });
    var etapes = [
      { titre: "Assembler les deux cadres", texte: "Perce les tourillons au bout des traverses et dans les pieds (Ø 8 mm, gabarit de tourillonnage). Encolle, emboîte les traverses courtes entre deux pieds, serre aux serre-joints. Fais le second cadre.", astuce: "Les traverses sont en retrait de 5 mm sur la face des pieds : ça cache les petits décalages.", n: 1 },
      { titre: "Relier les cadres", texte: "Emboîte les traverses longues entre les deux cadres, encolle, serre. Mesure les diagonales sur le dessus : elles doivent être égales. Laisse sécher.", n: 1 }
    ];
    if (p.tablette) etapes.push({ titre: "Poser la tablette basse", texte: "Visse les lisses basses entre les pieds, à la même hauteur des deux côtés. Pose la tablette et visse-la par-dessous.", n: 2 });
    etapes.push({ titre: "Fixer le plateau", texte: (nP > 1 ? "Colle et visse les deux épaisseurs du plateau l'une sur l'autre. " : "") + "Pose le plateau à l'envers sur une couverture, centre la structure dessus et fixe-la par en dessous.", astuce: "Les vis ne doivent pas dépasser : vérifie leur longueur avec l'épaisseur du plateau.", n: 3 });
    etapes.push({ titre: "Poncer et protéger", texte: "Casse les angles au papier de verre (grain 120 puis 180), dépoussière, passe deux couches de finition.", n: 3 });
    return {
      pieces: pieces, quinc: quinc, etapes: etapes, alertes: alertes, dims: [L, P, H],
      outils: ["Mètre ruban", "Équerre", "Crayon", "Perceuse-visseuse", "Gabarit de tourillonnage", "Serre-joints", "Scie circulaire ou scie sauteuse (ou débit en magasin)", "Cale à poncer", "Lunettes", "Masque FFP2"],
      securite: "Lunettes et casque à la scie, masque pour le ponçage. Serre toujours la pièce avant de la couper ou de la percer.",
      controle: "La table ne boite pas, les diagonales sont égales, le plateau ne bouge pas quand on appuie sur un coin.",
      temps: 120 + pieces.length * 8
    };
  }

  // Un bac en planches sur des pieds d'angle : bac potager, composteur.
  function genBac(pr) {
    var p = pr.params, L = p.L, l = p.l, gap = p.ajoure ? 20 : 0, rangs = Math.max(1, Math.round((p.H + gap) / (145 + gap))), H = rangs * (145 + gap) - gap;
    var e = 27, a = 45, X = Math.max(L, l, H) * 0.3, pieces = [], quinc = [], alertes = [];
    var px = [e, L - e - a], milieu = L > 1200;
    px.forEach(function (x, i) { [e, l - e - a].forEach(function (y, j) { pieces.push(boite("Pied d'angle", "cl4_45", [x, y, 0], [a, a, H], { etape: 1, ex: [(i ? 1 : -1) * X * 0.15, (j ? 1 : -1) * X * 0.15, 0] })); }); });
    if (milieu) [e, l - e - a].forEach(function (y, j) { pieces.push(boite("Pied du milieu", "cl4_45", [L / 2 - a / 2, y, 0], [a, a, H], { etape: 1, ex: [0, (j ? 1 : -1) * X * 0.15, 0] })); });
    for (var r = 0; r < rangs; r++) {
      var z = r * (145 + gap);
      pieces.push(boite("Planche de long côté", "cl4_145", [0, 0, z], [L, e, 145], { etape: 1, ex: [0, -X * 0.8, 0] }));
      pieces.push(boite("Planche de long côté", "cl4_145", [0, l - e, z], [L, e, 145], { etape: 1, ex: [0, X * 0.8, 0] }));
      pieces.push(boite("Planche de petit côté", "cl4_145", [0, e, z], [e, l - 2 * e, 145], { etape: 2, ex: [-X * 0.8, 0, 0] }));
      pieces.push(boite("Planche de petit côté", "cl4_145", [L - e, e, z], [e, l - 2 * e, 145], { etape: 2, ex: [X * 0.8, 0, 0] }));
    }
    var nVis = rangs * 4 * 2 * 2 + (milieu ? rangs * 2 * 2 : 0);
    quinc.push({ nom: "Vis inox 5 × 50 mm", qte: nVis, note: "2 par planche et par pied" });
    if (p.geotextile) quinc.push({ nom: "Feutre géotextile (ou film à excroissances)", qte: Math.ceil(2 * (L + l) * H / 1e6 * 1.15 * 10) / 10, unite: "m²", note: "sur les côtés seulement" });
    if (L > 1500) alertes.push("Au-delà de 1,50 m, la terre pousse les longs côtés : ajoute un tirant (une tige filetée ou une planche) au milieu, d'un long côté à l'autre.");
    var vol = L * l * H / 1e9;
    var etapes = [
      { titre: "Monter les deux longs côtés", texte: "Pose deux pieds à plat, écartés de la longueur. Visse les planches des longs côtés dessus (deux vis par planche et par pied), en commençant par le bas. Pré-perce Ø 3 mm à 3 cm des bouts.", astuce: "Une cale de " + gap + " mm entre deux planches donne un espacement régulier.".replace("de 0 mm", ""), n: 1 },
      { titre: "Fermer avec les petits côtés", texte: "Relève les deux longs côtés, visse les planches des petits côtés entre eux, sur les pieds. Mesure les diagonales : elles doivent être égales.", n: 2 }
    ];
    if (gap === 0) etapes[0].astuce = "Pré-percer à 3 cm des bouts évite de fendre le bois.";
    if (p.geotextile) etapes.push({ titre: "Doubler l'intérieur", texte: "Agrafe le feutre sur les côtés intérieurs, pas au fond : l'eau doit s'écouler.", n: 2 });
    etapes.push({ titre: p.ajoure ? "Installer" : "Installer et remplir", texte: p.ajoure ? "Pose le bac à même la terre, dans un coin mi-ombre, de niveau. Alterne déchets verts et bruns (feuilles, carton)." : "Place le bac de niveau. Mets des branchages au fond, puis de la terre, puis un mélange terre et compost. Arrose : la terre se tasse, complète.", n: 2 });
    return {
      pieces: pieces, quinc: quinc, etapes: etapes, alertes: alertes, dims: [L, l, H],
      chiffres: p.ajoure ? [{ v: fmt(vol * 1000, 0) + " L", t: "de compost" }] : [{ v: fmt(vol, 2) + " m³", t: "de terre (" + Math.ceil(vol * 1000 / 40) + " sacs de 40 L)" }],
      outils: ["Mètre ruban", "Équerre", "Crayon", "Scie égoïne ou scie sauteuse", "Perceuse-visseuse", "Gants", "Lunettes"].concat(p.geotextile ? ["Agrafeuse"] : []),
      securite: "Gants pour le bois traité, lunettes pour couper. Lave-toi les mains après avoir coupé du bois traité.",
      controle: "Le bac est de niveau, rien ne bouge quand on pousse un coin, l'eau s'écoule par le fond.",
      temps: 60 + rangs * 30
    };
  }

  // Les démarches pour une petite construction de jardin. Seuils vérifiés sur service-public.gouv.fr (F662, F36773) ; le PLU de la commune passe avant.
  function demarches(quoi, emprise) {
    return "Emprise de " + fmt(emprise, 1) + " m². " + quoi + " séparé de la maison " + (emprise > 20 ? "demande un permis de construire au-delà de 20 m²." : emprise > 5 ? "demande une déclaration préalable entre 5 et 20 m²." : "est en général dispensé de démarche jusqu'à 5 m².") +
      " Accolé à la maison, ou près d'un monument ou d'un site protégé, il demande souvent une déclaration. Demande à la mairie ce que prévoit le PLU, distance à la limite du terrain comprise, avant d'acheter.";
  }

  // Un abri à bûches : toit en pente vers l'arrière, plancher ajouré, côtés et dos à claire-voie.
  function genAbri(pr) {
    var p = pr.params, L = p.L, P = p.P, H = p.H, a = 70, dz = Math.round(P * 0.27), Hb = H - dz, X = Math.max(L, P, H) * 0.3;
    var pieces = [], quinc = [], alertes = [];
    var n = Math.max(2, Math.ceil(L / 1200) + 1), xs = [];
    for (var i = 0; i < n; i++) xs.push(i * (L - a) / (n - 1));
    xs.forEach(function (x, i) {
      var sx = i === 0 ? -1 : i === n - 1 ? 1 : 0;
      pieces.push(boite("Poteau avant", "cl4_70", [x, 0, 0], [a, a, H], { etape: 1, ex: [sx * X * 0.3, -X * 0.3, 0] }));
      pieces.push(boite("Poteau arrière", "cl4_70", [x, P - a, 0], [a, a, Hb], { etape: 1, ex: [sx * X * 0.3, X * 0.3, 0] }));
      pieces.push(boite("Traverse basse", "cl4_45", [x + (a - 45) / 2, a, 150], [45, P - 2 * a, 45], { etape: 1, ex: [sx * X * 0.3, 0, -X * 0.1] }));
      // Chevron posé sur le haut des poteaux, en pente, débordant de 15 cm devant et derrière.
      var k = (Hb - H) / (P - a), y0 = -150, y1 = P + 150, zc = 75 / 2 / Math.cos(Math.atan(k));
      pieces.push(barre("Chevron", "ch63", [x + a / 2, y0, H + k * (y0 - a / 2) + zc], [x + a / 2, y1, H + k * (y1 - a / 2) + zc], [0, 0, 1], { etape: 2, ex: [sx * X * 0.3, 0, X * 0.5] }));
    });
    // Plancher ajouré.
    var nl = Math.floor((P + 20) / 115);
    for (i = 0; i < nl; i++) pieces.push(boite("Lame de plancher", "cl4_95", [0, i * (P - 95) / Math.max(1, nl - 1), 195], [L, 95, 21], { etape: 1, ex: [0, 0, X * 0.15] }));
    // Liteaux du toit, puis plaques.
    var k2 = (Hb - H) / (P - a), cosA = Math.cos(Math.atan(k2)), dessus = function (y) { return H + k2 * (y - a / 2) + 75 / cosA; };
    var lys = [-80, (P - a) / 2, P + 80];
    lys.forEach(function (y) { pieces.push(barre("Liteau de toit", "lit38", [-100, y, dessus(y) + 19 / cosA], [L + 100, y, dessus(y) + 19 / cosA], [0, 0, 1], { etape: 3, ex: [0, 0, X * 0.8] })); });
    // On garde le liteau couché (50 de large, 38 de haut) : section orientée par haut = z → b = 50 vertical ; acceptable à cette échelle.
    var yA = -150, yB = P + 150, lp = Math.hypot(yB - yA, k2 * (yB - yA)), np = Math.ceil((L + 200) / 860);
    var sp = MAT.ondu;
    for (i = 0; i < np; i++) {
      var x0 = -100 + i * 860;
      pieces.push(prisme("Plaque ondulée", "ondu", [[0, 0], [Math.min(950, L + 100 - x0 + 10), 0], [Math.min(950, L + 100 - x0 + 10), Math.min(lp, sp.plaque[0])], [0, Math.min(lp, sp.plaque[0])]], 3,
        [x0, yA, dessus(yA) + 50 / cosA], [1, 0, 0], [0, yB - yA, k2 * (yB - yA)], { etape: 4, ex: [0, 0, X * 1.1] }));
    }
    if (lp > sp.plaque[0]) alertes.push("Le toit fait plus de 2 m dans la pente : il faut deux rangs de plaques qui se recouvrent de 15 cm.");
    alertes.push(demarches("Un abri", L * P / 1e6));
    // Dos et côtés à claire-voie.
    var rangs = Math.floor((Hb - 230) / 115);
    for (i = 0; i < rangs; i++) {
      var z = 230 + i * 115;
      pieces.push(boite("Lame du dos", "cl4_95", [0, P, z], [L, 21, 95], { etape: 3, ex: [0, X * 0.7, 0] }));
      pieces.push(boite("Lame de côté", "cl4_95", [-21, 0, z], [21, P, 95], { etape: 3, ex: [-X * 0.7, 0, 0] }));
      pieces.push(boite("Lame de côté", "cl4_95", [L, 0, z], [21, P, 95], { etape: 3, ex: [X * 0.7, 0, 0] }));
    }
    quinc.push({ nom: "Pieds de poteau à visser ou plots béton", qte: 2 * n, note: "le bois ne doit pas toucher la terre" });
    quinc.push({ nom: "Vis inox 5 × 50 mm (lames)", qte: (nl * n + rangs * (n + 4)) * 2 });
    quinc.push({ nom: "Vis 6 × 120 mm (chevrons sur poteaux)", qte: 4 * n });
    quinc.push({ nom: "Équerres renforcées 70 mm + vis", qte: 4 * n, note: "traverses basses sur poteaux" });
    quinc.push({ nom: "Clous à tête large pour plaques ondulées", qte: np * 20 });
    var vol = L * P * (H + Hb) / 2 / 1e9 * 0.85;
    var etapes = [
      { titre: "Préparer les appuis et monter les cadres", texte: "Pose les pieds de poteau sur des plots ou des dalles de niveau. Pour chaque cadre, relie un poteau avant et un poteau arrière par une traverse basse à 15 cm du sol (équerres). Dresse les cadres et visse les lames du plancher dessus.", astuce: "Monte un cadre à plat au sol, puis copie-le : tous seront identiques.", n: 1 },
      { titre: "Poser les chevrons", texte: "Coupe le haut des poteaux arrière à la bonne hauteur, pose un chevron sur chaque cadre, en pente vers l'arrière, et visse-le dans les poteaux (vis 6 × 120).", n: 2 },
      { titre: "Liteaux, dos et côtés", texte: "Visse les liteaux en travers des chevrons (devant, milieu, derrière). Visse les lames du dos et des côtés en laissant 2 cm entre elles : l'air sèche le bois.", n: 3 },
      { titre: "Couvrir", texte: "Pose les plaques ondulées en partant du côté opposé aux vents dominants, avec une onde de recouvrement. Cloue en haut des ondes, dans les liteaux.", astuce: "Jamais de clou au creux de l'onde : l'eau y coule.", n: 4 }
    ];
    return {
      pieces: pieces, quinc: quinc, etapes: etapes, alertes: alertes, dims: [L, P, H],
      chiffres: [{ v: "≈ " + fmt(vol, 1) + " m³", t: "de bûches rangées" }],
      outils: ["Mètre ruban", "Niveau à bulle", "Équerre", "Crayon", "Scie égoïne ou scie circulaire", "Perceuse-visseuse", "Marteau", "Gants", "Lunettes", "Escabeau"],
      securite: "Gants pour le bois traité, lunettes à la scie. Sur l'escabeau, ne te penche pas au-delà des montants.",
      controle: "L'abri est d'aplomb et ne bouge pas quand on le pousse, l'eau du toit tombe derrière.",
      temps: 240 + pieces.length * 4
    };
  }

  // Un poulailler surélevé, toit en pente, nids et perchoirs, avec un parc grillagé autour si on veut.
  function genPoulailler(pr) {
    var p = pr.params, nb = borne(p.poules || 4, 1, 12), D = 900, W = Math.max(900, Math.min(2400, Math.ceil(nb * 0.3e6 / D / 100) * 100));
    var h0 = 600, Hf = 1000, Hb = 800, a = 70, X = 900, pieces = [], quinc = [], alertes = [];
    var k = (Hb - Hf) / D, toit = function (y) { return h0 + Hf + k * y; };
    // Pieds-poteaux d'angle.
    [[0, 0], [W - a, 0], [0, D - a], [W - a, D - a]].forEach(function (q, i) {
      var top = toit(q[1] + (q[1] ? a : 0)) - 12;
      pieces.push(boite("Poteau d'angle", "cl4_70", [q[0], q[1], 0], [a, a, top], { etape: 1, ex: [(q[0] ? 1 : -1) * X * 0.3, (q[1] ? 1 : -1) * X * 0.3, 0] }));
    });
    // Plancher sur deux traverses.
    [a, D - a - 45].forEach(function (y, j) { pieces.push(boite("Traverse de plancher", "cl4_45", [a, y, h0 - 45], [W - 2 * a, 45, 45], { etape: 1, ex: [0, (j ? 1 : -1) * X * 0.2, -X * 0.15] })); });
    pieces.push(prisme("Plancher (encoché aux angles)", "osb18", [[a, 0], [W - a, 0], [W - a, a], [W, a], [W, D - a], [W - a, D - a], [W - a, D], [a, D], [a, D - a], [0, D - a], [0, a], [a, a]], 18, [0, 0, h0], [1, 0, 0], [0, 1, 0], { etape: 1, ex: [0, 0, X * 0.1] }));
    // Murs : façade avec la trappe, dos qui s'ouvre (nettoyage), côtés en pente.
    var tl = 260, th = 320, tx = W / 2 - tl / 2;
    pieces.push(prisme("Façade (avec la trappe)", "osb12", [[0, 0], [tx, 0], [tx, th], [tx + tl, th], [tx + tl, 0], [W, 0], [W, Hf], [0, Hf]], 12, [0, 0, h0], [1, 0, 0], [0, 0, 1], { etape: 2, ex: [0, -X * 0.7, 0] }));
    pieces.push(boite("Porte de nettoyage (le dos)", "osb12", [0, D, h0], [W, 12, Hb], { etape: 2, ex: [0, X * 0.8, 0] }));
    [0, W + 12].forEach(function (x, j) {
      pieces.push(prisme("Côté", "osb12", [[0, 0], [D, 0], [D, Hb], [0, Hf]], 12, [x, 0, h0], [0, 1, 0], [0, 0, 1], { etape: 2, ex: [(j ? 1 : -1) * X * 0.7, 0, 0] }));
    });
    // Aération haute (grille) sur la façade : notée dans les achats.
    // Toit : OSB et plaque ondulée, débord de 10 cm.
    var v = [0, 1, k], lv = Math.hypot(1, k), larg = (D + 24 + 200) * lv;
    pieces.push(prisme("Toit", "osb12", [[0, 0], [W + 224, 0], [W + 224, larg], [0, larg]], 12, [-112, -112, toit(-112)], [1, 0, 0], v, { etape: 3, ex: [0, 0, X * 0.6] }));
    var nw = unit(pv([1, 0, 0], v));
    var o2 = plus([-112, -112, toit(-112)], fois(nw, 13));
    var np = Math.ceil((W + 224) / 860);
    for (var i = 0; i < np; i++) {
      var w2 = Math.min(950, W + 224 - i * 860);
      pieces.push(prisme("Plaque ondulée", "ondu", [[0, 0], [w2, 0], [w2, larg], [0, larg]], 3, plus(o2, [i * 860, 0, 0]), [1, 0, 0], v, { etape: 3, ex: [0, 0, X * 0.9] }));
    }
    // Intérieur : nids (un pour 4 poules) et perchoirs (22 cm par poule).
    var nids = Math.max(1, Math.ceil(nb / 4)), nidL = 300;
    for (i = 0; i < nids; i++) {
      var nx = W - 12 - (i + 1) * nidL;
      if (nx < 0) break;
      pieces.push(boite("Cloison de nid", "osb12", [nx, D - 320, h0 + 18], [12, 320, 300], { etape: 4, ex: [0, 0, X * 0.5] }));
      pieces.push(boite("Rebord de nid", "osb12", [nx + 12, D - 320, h0 + 18], [nidL - 12, 12, 100], { etape: 4, ex: [0, -X * 0.3, X * 0.5] }));
    }
    var perch = Math.max(1, Math.ceil(nb * 220 / (W - 24)));
    if (perch > 3) { perch = 3; alertes.push("Pour " + nb + " poules, il faut plus de perchoirs : allonge le poulailler."); }
    for (i = 0; i < perch; i++) {
      var y = 120 + i * 220, z = h0 + 380 + i * 120;
      pieces.push(boite("Perchoir (angles arrondis)", "sap45", [12, y, z], [W - 24, 45, 45], { etape: 4, ex: [0, -X * 0.2, X * 0.3 + i * 80] }));
    }
    // Trappe et rampe.
    pieces.push(boite("Trappe coulissante", "osb12", [tx - 20, -26, h0 + 20], [tl + 40, 12, th + 60], { etape: 5, ex: [0, -X * 0.4, X * 0.3] }));
    [tx - 47, tx + tl + 20].forEach(function (x) { pieces.push(boite("Glissière de trappe", "sap27", [x, -39, h0], [27, 27, th + 400], { etape: 5, ex: [0, -X * 0.3, 0] })); });
    pieces.push(barre("Rampe (avec des lattes tous les 10 cm)", "cl4_145", [W / 2, -60, h0 + 15], [W / 2, -60 - Math.sqrt(Math.max(0, 900 * 900 - h0 * h0)), 15], [1, 0, 0], { etape: 5, ex: [0, -X * 0.6, 0] }));
    // Parc grillagé autour du poulailler.
    var nPoteaux = 0, grillM2 = 0, Wr = 0, Lr = 0;
    if (p.parc) {
      Lr = Math.max(1500, p.parcL || 3000); Wr = Math.max(2000, W + 1000);
      var xa = -(Wr - W) / 2, xb = xa + Wr, ya = -Lr, yb = D + 500, Hp = 1800;
      var cotesParc = [[[xa, ya], [xb, ya]], [[xb, ya], [xb, yb]], [[xb, yb], [xa, yb]], [[xa, yb], [xa, ya]]];
      cotesParc.forEach(function (sg, ci) {
        var A = sg[0], B = sg[1], len = Math.hypot(B[0] - A[0], B[1] - A[1]), nn = Math.ceil(len / 1500), ux = (B[0] - A[0]) / len, uy = (B[1] - A[1]) / len;
        var exP = [ci === 1 ? X * 0.4 : ci === 3 ? -X * 0.4 : 0, ci === 0 ? -X * 0.4 : ci === 2 ? X * 0.4 : 0, 0];
        for (var j = 0; j < nn; j++) {
          var t0 = j * len / nn, t1 = (j + 1) * len / nn, P0 = [A[0] + ux * t0, A[1] + uy * t0], P1 = [A[0] + ux * t1, A[1] + uy * t1];
          pieces.push(boite("Poteau du parc", "cl4_70", [P0[0] - a / 2, P0[1] - a / 2, 0], [a, a, Hp], { etape: 6, ex: exP })); nPoteaux++;
          var ga = [P0[0] + ux * a / 2, P0[1] + uy * a / 2], gb = [P1[0] - ux * a / 2, P1[1] - uy * a / 2];
          pieces.push(barre("Lisse haute du parc", "cl4_45", [ga[0], ga[1], Hp - 22], [gb[0], gb[1], Hp - 22], [0, 0, 1], { etape: 6, ex: exP }));
          pieces.push(barre("Lisse basse du parc", "cl4_45", [ga[0], ga[1], 120], [gb[0], gb[1], 120], [0, 0, 1], { etape: 6, ex: exP }));
          var wl = Math.hypot(gb[0] - ga[0], gb[1] - ga[1]);
          pieces.push(prisme("Grillage", "grillage", [[0, 0], [wl, 0], [wl, Hp], [0, Hp]], 1, [ga[0] - uy * 25, ga[1] + ux * 25, 0], [ux, uy, 0], [0, 0, 1], { etape: 7, ex: [exP[0] * 1.3, exP[1] * 1.3, 0], grille: true }));
          grillM2 += wl * (Hp + 300) / 1e6;
        }
      });
      var surf = Wr * (yb - ya) / 1e6;
      if (surf < nb * 5) alertes.push("Le parc fait " + fmt(surf, 1) + " m² : compte au moins 5 m² par poule (10 m² pour garder de l'herbe).");
    }
    alertes.push(demarches("Un poulailler", W * D / 1e6) + " Demande aussi les règles de ta commune pour les poules : nombre, distance des voisins, déclaration.");
    quinc.push({ nom: "Vis inox 4 × 30 mm (panneaux)", qte: 120 + nids * 8 });
    quinc.push({ nom: "Vis inox 5 × 70 mm (structure)", qte: 40 + nPoteaux * 6 });
    quinc.push({ nom: "Charnières inox (porte de nettoyage)", qte: 2 });
    quinc.push({ nom: "Targettes ou loquets à double verrou (anti-renard)", qte: 2 + (p.parc ? 1 : 0) });
    quinc.push({ nom: "Grille d'aération en métal (haut de façade)", qte: 2 });
    quinc.push({ nom: "Clous à tête large pour plaques ondulées", qte: np * 20 });
    quinc.push({ nom: "Lasure ou peinture extérieure (OSB)", qte: Math.max(1, Math.ceil((2 * W * Hf + 2 * D * Hf + W * D) / 1e6 * 2 / 10)), unite: "L" });
    if (p.parc) {
      quinc.push({ nom: "Cavaliers galvanisés (fixer le grillage)", qte: Math.ceil(grillM2 * 8), note: "environ tous les 15 cm" });
      quinc.push({ nom: "Kit de portillon de parc (ou cadre en carrelet + grillage)", qte: 1 });
    }
    quinc.push({ nom: "Copeaux de bois ou paille (litière)", qte: 1, unite: "balle" });
    var etapes = [
      { titre: "Monter la base", texte: "Visse les deux traverses de plancher entre les poteaux d'angle, à 60 cm du sol, de niveau. Pose le plancher encoché aux angles et visse-le sur les traverses.", astuce: "Monte la base à l'envers sur une surface plane, puis retourne-la.", n: 1 },
      { titre: "Fermer les murs", texte: "Visse la façade (trappe découpée à la scie sauteuse) et les deux côtés en pente sur les poteaux. Le dos est une grande porte : pose-le avec deux charnières en haut ou sur le côté, et un loquet.", n: 2 },
      { titre: "Poser le toit", texte: "Visse le panneau du toit sur les poteaux et le haut des murs, avec 10 cm de débord. Couvre-le de plaques ondulées, clouées en haut des ondes.", n: 3 },
      { titre: "Aménager l'intérieur", texte: "Visse les cloisons et rebords des nids au fond, et les perchoirs à 40 cm au-dessus du plancher, en escalier, à 25 cm des murs. Arrondis leurs angles à la râpe.", astuce: "Les perchoirs plus hauts que les nids : sinon les poules dorment dans les nids.", n: 4 },
      { titre: "Trappe et rampe", texte: "Visse les deux glissières de part et d'autre de la trappe : elle coulisse de haut en bas. Pose la rampe, avec une latte clouée tous les 10 cm.", n: 5 }
    ];
    if (p.parc) {
      etapes.push({ titre: "Planter les poteaux du parc", texte: "Enfonce ou scelle les poteaux tous les 1,50 m au plus, d'aplomb, alignés au cordeau. Visse les lisses hautes et basses.", n: 6 });
      etapes.push({ titre: "Tendre le grillage", texte: "Agrafe le grillage à l'extérieur des poteaux avec les cavaliers. Enterre le bas sur 30 cm, ou rabats-le à plat vers l'extérieur : le renard creuse.", astuce: "Un filet tendu sur le dessus protège des rapaces.", n: 7 });
    }
    return {
      pieces: pieces, quinc: quinc, etapes: etapes, alertes: alertes, dims: [p.parc ? Wr : W, p.parc ? Lr + D + 500 : D, h0 + Hf],
      chiffres: [{ v: fmt(W * D / 1e6, 2) + " m²", t: "d'abri pour " + nb + " poules" }].concat(p.parc ? [{ v: fmt(Wr * (Lr + D + 500) / 1e6, 1) + " m²", t: "de parc" }] : []),
      outils: ["Mètre ruban", "Niveau à bulle", "Équerre", "Crayon", "Scie sauteuse", "Scie égoïne ou scie circulaire", "Perceuse-visseuse", "Marteau", "Gants", "Lunettes"].concat(p.parc ? ["Pince coupante", "Bêche", "Cordeau"] : []),
      securite: "Gants pour le grillage et le bois traité, lunettes à la scie. Le grillage coupé pique : rabats les bouts.",
      controle: "Le poulailler est de niveau, la trappe coulisse, les loquets ferment, aucun trou de plus de 2 cm (un renard ou une fouine passe par là).",
      temps: 360 + pieces.length * 4
    };
  }

  // Un car-port en bois, toit à une pente vers l'arrière.
  function genCarport(pr) {
    var p = pr.params, L = p.L, l = p.l, Hb = p.H, pente = (p.pente || 8) / 100, gros = p.l > 3500 || Hb + pente * l > 2800;
    var pm = gros ? "pot145" : "pot120", a = MAT[pm].sec[0], hb = 200, Hh = Hb + pente * (l - a), X = Math.max(L, l) * 0.18;
    var pieces = [], quinc = [], alertes = [];
    var n = Math.max(2, Math.ceil((L - 600) / 3000) + 1), xs = [];
    for (var i = 0; i < n; i++) xs.push(300 - a / 2 + i * (L - 600) / (n - 1));
    var entraxe = (L - 600) / (n - 1);
    // Plots béton et poteaux.
    xs.forEach(function (x, i) {
      [[0, Hh - hb], [l - a, Hb - hb]].forEach(function (q, j) {
        pieces.push(boite("Plot béton", "beton", [x - (400 - a) / 2, q[0] - (400 - a) / 2, -500], [400, 400, 500], { etape: 1, ex: [0, 0, -X * 0.5] }));
        pieces.push(boite("Poteau", pm, [x, q[0], 0], [a, a, q[1]], { etape: 2, ex: [0, (j ? 1 : -1) * X * 0.4, -X * 0.1] }));
      });
    });
    // Sablières (poutres) sur les poteaux.
    [[0, Hh - hb], [l - a, Hb - hb]].forEach(function (q, j) {
      pieces.push(boite("Sablière", "blc", [0, q[0] + (a - 90) / 2, q[1]], [L, 90, hb], { etape: 3, ex: [0, (j ? 1 : -1) * X * 0.4, X * 0.4] }));
      // Contrefiches à 45° de part et d'autre de chaque poteau.
      xs.forEach(function (x) {
        [-1, 1].forEach(function (sx) {
          var cx = x + a / 2, y = q[0] + a / 2, ztop = q[1];
          var A = [cx + sx * (a / 2 + 10), y, ztop - 520], B = [cx + sx * (a / 2 + 520), y, ztop - 10];
          if (B[0] < 0 || B[0] > L) return;
          pieces.push(barre("Contrefiche", "cl4_70", A, B, [0, 1, 0], { etape: 3, ex: [0, (j ? 1 : -1) * X * 0.4, X * 0.2] }));
        });
      });
    });
    // Chevrons dans la pente, tous les 90 cm au plus, débord de 30 cm.
    var k = -pente, cosA = Math.cos(Math.atan(pente)), sb = 175, ya = -300, yb = l + 300;
    var surSab = function (y) { return Hh + k * (y - a / 2); };   // dessus des sablières, ligne d'appui
    var nc = Math.ceil(L / 900) + 1, xc = [];
    for (i = 0; i < nc; i++) {
      var x = 31 + i * (L - 63) / (nc - 1), zc = sb / 2 / cosA;
      xc.push(x);
      pieces.push(barre("Chevron", "bast", [x, ya, surSab(ya) + zc], [x, yb, surSab(yb) + zc], [0, -k, 1], { etape: 4, ex: [0, 0, X * 0.9] }));
    }
    // Liteaux en travers, puis la couverture.
    var dessus = function (y) { return surSab(y) + sb / cosA; }, lp = (yb - ya) / cosA, nl = Math.ceil(lp / 900) + 1;
    // Un liteau plus long que 4 m est fait de plusieurs morceaux aboutés au milieu d'un chevron.
    var nm = Math.ceil((L + 200) / 3900), joints = [-100];
    for (i = 1; i < nm; i++) {
      var cible = -100 + i * (L + 200) / nm, best = xc[0];
      xc.forEach(function (x) { if (Math.abs(x - cible) < Math.abs(best - cible)) best = x; });
      joints.push(best);
    }
    joints.push(L + 100);
    for (i = 0; i < nl; i++) {
      var y = ya + 40 + i * (yb - ya - 80) / (nl - 1), zl = dessus(y) + 37 / cosA;
      for (var j = 0; j + 1 < joints.length; j++)
        pieces.push(barre("Liteau", "ch63", [joints[j] + (j ? 1 : 0), y, zl], [joints[j + 1] - (j + 1 < joints.length - 1 ? 1 : 0), y, zl], [0, -k, 1], { etape: 5, ex: [0, 0, X * 1.4] }));
    }
    var cv = MAT[p.couverture] ? p.couverture : "bac", ut = MAT[cv].utile, ns = Math.ceil((L + 200) / ut), lt = Math.ceil(lp / 100) * 100;
    var v = [0, yb - ya, k * (yb - ya)];
    for (i = 0; i < ns; i++) {
      var w2 = Math.min(ut, L + 200 - i * ut);
      pieces.push(prisme(cv === "bac" ? "Tôle de bac acier" : "Plaque de polycarbonate", cv, [[0, 0], [w2, 0], [w2, lt], [0, lt]], cv === "bac" ? 30 : 16,
        [-100 + i * ut, ya, dessus(ya) + 75 / cosA], [1, 0, 0], v, { etape: 6, ex: [0, 0, X * 1.9] }));
    }
    // Contrôles et quincaillerie.
    var emprise = L * l / 1e6;
    // Seuils vérifiés sur service-public.gouv.fr (F36773, abri de voiture). 40 m² ne vaut que pour un car-port accolé, en zone urbaine d'un PLU.
    alertes.push("À faire valider avant d'acheter et de fabriquer : ce dessin et cette liste servent à te projeter et à chiffrer, ils ne remplacent pas un calcul. Un charpentier confirme les sections, les assemblages, les plots et les ancrages, selon la neige, le vent et le sol de chez toi.");
    alertes.push("Emprise de " + fmt(emprise, 1) + " m². " + (emprise > 20 ? "Un car-port séparé de la maison, de plus de 20 m², demande un permis de construire." : emprise > 5 ? "Un car-port séparé de la maison, de plus de 5 m² et jusqu'à 20 m², demande une déclaration préalable." : "Un car-port séparé de la maison, de 5 m² ou moins, est en général dispensé de démarche.") +
      " Accolé à la maison, ou près d'un monument ou d'un site protégé, d'autres limites s'appliquent. Dans tous les cas, demande à la mairie ce que prévoit le PLU, et attends sa réponse écrite avant d'acheter.");
    if (entraxe > 3200) alertes.push("Plus de 3,20 m entre deux poteaux : ajoute un poteau.");
    if (l > 4500) alertes.push("Plus de 4,50 m de large : les chevrons ne suffisent plus, demande l'avis d'un charpentier.");
    var beton = 2 * n * 0.4 * 0.4 * 0.5;
    quinc.push({ nom: "Béton prêt à gâcher (sac de 35 kg)", qte: Math.ceil(beton * 1000 / 16), note: fmt(beton, 2) + " m³ pour " + 2 * n + " plots de 40 × 40 × 50 cm" });
    quinc.push({ nom: "Pieds de poteau en U réglables (à sceller ou à cheviller)", qte: 2 * n });
    quinc.push({ nom: "Boulons Ø 12 mm + rondelles (pieds de poteau)", qte: 4 * n });
    quinc.push({ nom: "Équerres de charpente renforcées (sablière sur poteau)", qte: 4 * n });
    quinc.push({ nom: "Sabots ou équerres de chevron", qte: 2 * nc * 2 });
    quinc.push({ nom: "Vis de charpente 6 × 120 mm", qte: 4 * 2 * n * 2 + nc * nl * 2 });
    quinc.push({ nom: cv === "bac" ? "Vis autoperceuses avec rondelle étanche" : "Vis de fixation polycarbonate avec rondelle", qte: ns * nl * 4 });
    if (cv === "poly") quinc.push({ nom: "Profilés de jonction et bandes d'obturation pour polycarbonate", qte: ns + 1 });
    quinc.push({ nom: "Lasure ou saturateur extérieur", qte: Math.max(2, Math.ceil(L * l / 1e6 * 0.6)), unite: "L" });
    var etapes = [
      { titre: "Implanter et couler les plots", texte: "Trace l'emprise au cordeau et vérifie les diagonales. Creuse " + 2 * n + " trous de 40 × 40 × 50 cm, coule le béton, scelle les pieds de poteau alignés au cordeau, de niveau entre eux. Laisse durcir au moins une semaine.", astuce: "Plante un piquet à chaque angle, tends le cordeau : deux diagonales égales = rectangle juste.", n: 1 },
      { titre: "Dresser les poteaux", texte: "Coupe les poteaux à la longueur (la rangée avant est plus haute). Boulonne-les dans les pieds, mets-les d'aplomb sur deux faces et étaie-les avec des planches en biais.", n: 2 },
      { titre: "Poser les sablières et les contrefiches", texte: "À deux, pose les sablières sur les poteaux, vérifie le niveau, fixe-les avec les équerres. Visse les contrefiches à 45° entre poteau et sablière : elles empêchent le car-port de se déformer.", n: 3 },
      { titre: "Poser les chevrons", texte: "Trace un chevron tous les " + cm((L - 63) / (nc - 1)) + ". Pose-les sur les sablières avec 30 cm de débord, fixe-les avec les sabots.", n: 4 },
      { titre: "Visser les liteaux", texte: "Visse les liteaux en travers des chevrons, parallèles entre eux, tous les " + cm((yb - ya - 80) / (nl - 1)) + " environ." + (nm > 1 ? " Les liteaux trop longs sont en " + nm + " morceaux : aboute-les au milieu d'un chevron." : ""), n: 5 },
      { titre: "Couvrir", texte: "Pose les " + (cv === "bac" ? "tôles" : "plaques") + " en commençant à l'opposé des vents dominants, recouvrement d'une nervure. Visse en haut des nervures, dans chaque liteau. Retire les étais.", astuce: "Travaille à deux et jamais par grand vent : une tôle fait voile.", n: 6 }
    ];
    return {
      pieces: pieces, quinc: quinc, etapes: etapes, alertes: alertes, dims: [L, l, Hh + hb + sb + 100],
      chiffres: [{ v: fmt(emprise, 1) + " m²", t: "d'emprise au sol" }, { v: cm(Hb), t: "sous la sablière basse" }],
      outils: ["Mètre ruban", "Niveau à bulle", "Cordeau", "Équerre", "Bêche", "Brouette", "Scie circulaire", "Perceuse-visseuse", "Clés plates", "Serre-joints", "Escabeau", "Gants", "Lunettes", "Casque antibruit"],
      avant: [{ titre: "Faire valider le projet", texte: "Avant d'acheter et de couper, montre ce plan à un charpentier : il confirme ou corrige les sections, les assemblages, les plots et les ancrages. Passe aussi en mairie, et attends sa réponse écrite.", astuce: "Emporte une photo de l'emplacement et les cotes : la pente du terrain et la distance à la limite de propriété comptent." }],
      risque: true,   // le chantier fait confirmer les consignes avant de valider une étape
      securite: "À deux au minimum pour lever poutres et tôles. Escabeau stable sur sol plat ; ne marche jamais sur la couverture. Gants pour les tôles : les bords coupent.",
      controle: "Poteaux d'aplomb, structure qui ne bouge pas quand on la pousse, eau qui s'écoule à l'arrière.",
      temps: 960 + pieces.length * 6
    };
  }

  // ------------------------------------------------------------ le meuble dessiné d'un seul jet
  // On lit tout le dessin : le contour (rempli par l'intérieur, les traits qui dépassent sont ignorés),
  // puis les traits intérieurs (étagères, séparations, panneaux en biais).
  // Les angles droits l'emportent : un trait n'est gardé en biais que s'il penche franchement (plus de 22°).
  var BIAIS = 22;
  function sorte(dx, dy) {
    var a = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI); if (a > 90) a = 180 - a;
    return a < BIAIS ? "H" : a > 90 - BIAIS ? "V" : "D";
  }
  function inter2(p1, d1, p2, d2) {
    var den = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(den) < 1e-9) return null;
    var t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den;
    return [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
  }
  function aire2(pts) { var s = 0; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  function dedans2(pts, x, y) {
    var ok = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      if ((pts[i][1] > y) !== (pts[j][1] > y) && x < (pts[j][0] - pts[i][0]) * (y - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) ok = !ok;
    }
    return ok;
  }
  function distSeg(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
  }
  function lireDessin(traits) {
    traits = traits.filter(function (t) { return t.length > 1; });
    var tous = [].concat.apply([], traits);
    if (tous.length < 6) return null;
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    tous.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var W = x1 - x0, H = y1 - y0, T = Math.max(W, H); if (W < 40 || H < 40) return null;
    // 1. Les traits sur une grille, épaissis pour refermer les petits trous.
    var n = 80, c = T / n, pad = 5, gw = Math.ceil(W / c) + 2 * pad + 1, gh = Math.ceil(H / c) + 2 * pad + 1, g = new Uint8Array(gw * gh);
    traits.forEach(function (t) {
      for (var i = 0; i + 1 < t.length; i++) {
        var a = t[i], b = t[i + 1], k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (c * 0.4)) + 1;
        for (var s = 0; s <= k; s++) { var x = Math.round((a[0] + (b[0] - a[0]) * s / k - x0) / c) + pad, y = Math.round((a[1] + (b[1] - a[1]) * s / k - y0) / c) + pad; g[y * gw + x] = 1; }
      }
    });
    function dilater(m, r) {
      var o = new Uint8Array(m.length);
      for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) if (m[y * gw + x])
        for (var j = -r; j <= r; j++) for (var i = -r; i <= r; i++) { var X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < gw && Y < gh && i * i + j * j <= r * r + r) o[Y * gw + X] = 1; }
      return o;
    }
    function eroder(m, r) { var inv = new Uint8Array(m.length); for (var i = 0; i < m.length; i++) inv[i] = m[i] ? 0 : 1; var d = dilater(inv, r); for (i = 0; i < m.length; i++) inv[i] = d[i] ? 0 : 1; return inv; }
    g = dilater(g, 2);
    // 2. Tout ce qu'on n'atteint pas depuis le bord est le meuble ; une ouverture efface les traits qui dépassent.
    var ext = new Uint8Array(gw * gh), pile = [];
    for (var x = 0; x < gw; x++) { pile.push(x, (gh - 1) * gw + x); }
    for (var y = 0; y < gh; y++) { pile.push(y * gw, y * gw + gw - 1); }
    while (pile.length) {
      var k = pile.pop(); if (ext[k] || g[k]) continue; ext[k] = 1;
      var cx = k % gw, cy = (k - cx) / gw;
      if (cx > 0) pile.push(k - 1); if (cx < gw - 1) pile.push(k + 1); if (cy > 0) pile.push(k - gw); if (cy < gh - 1) pile.push(k + gw);
    }
    var plein = new Uint8Array(gw * gh), nb = 0;
    for (var i = 0; i < plein.length; i++) plein[i] = ext[i] ? 0 : 1;
    plein = dilater(eroder(plein, 3), 3);
    for (i = 0; i < plein.length; i++) nb += plein[i];
    var contour = null;
    if (nb > 0.12 * (W / c) * (H / c)) contour = bord(plein);
    if (!contour || contour.length < 3) contour = [[x0, y1], [x1, y1], [x1, y0], [x0, y0]];   // dessin ouvert : le rectangle qui l'entoure
    // 3. Le contour suivi case par case, puis simplifié et redressé.
    function bord(m) {
      var s = -1; for (var i = 0; i < m.length; i++) if (m[i]) { s = i; break; }
      if (s < 0) return null;
      var D = [[-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1]];
      function idx(dx, dy) { for (var k = 0; k < 8; k++) if (D[k][0] === dx && D[k][1] === dy) return k; return 0; }
      var cur = [s % gw, Math.floor(s / gw)], dep = cur.slice(), bd = 0, pts = [cur.slice()];
      for (var it = 0; it < 40000; it++) {
        var trouve = false;
        for (var k = 1; k <= 8; k++) {
          var d = (bd + k) % 8, nx = cur[0] + D[d][0], ny = cur[1] + D[d][1];
          if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && m[ny * gw + nx]) {
            var pd = (bd + k - 1) % 8, px = cur[0] + D[pd][0], py = cur[1] + D[pd][1];
            cur = [nx, ny]; bd = idx(px - nx, py - ny); trouve = true; break;
          }
        }
        if (!trouve) break;
        if (cur[0] === dep[0] && cur[1] === dep[1]) break;
        pts.push(cur.slice());
      }
      return pts.map(function (q) { return [(q[0] - pad) * c + x0, (q[1] - pad) * c + y0]; });
    }
    if (contour.length > 4) {
      var loin = 0, kf = 0;
      contour.forEach(function (p, i) { var d = Math.hypot(p[0] - contour[0][0], p[1] - contour[0][1]); if (d > loin) { loin = d; kf = i; } });
      var tol = T * 0.05;
      contour = simplifier(contour.slice(0, kf + 1), tol).slice(0, -1).concat(simplifier(contour.slice(kf).concat([contour[0]]), tol).slice(0, -1));
    }
    contour = redresser(contour, T);
    if (!contour || contour.length < 3 || Math.abs(aire2(contour)) < 0.08 * W * H) contour = [[x0, y1], [x1, y1], [x1, y0], [x0, y0]];
    // 4. Les traits intérieurs : ceux qui ne longent pas le contour.
    var segs = [];
    traits.forEach(function (t) {
      var s = simplifier(t, T * 0.04);
      for (var i = 0; i + 1 < s.length; i++) {
        var a = s[i], b = s[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < Math.min(W, H) * 0.14) continue;
        var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], so = sorte(b[0] - a[0], b[1] - a[1]), longe = false;
        for (var j = 0; j < contour.length; j++) {
          var p = contour[j], q = contour[(j + 1) % contour.length];
          if (distSeg(m, p, q) < T * 0.07 && distSeg(a, p, q) < T * 0.12 && distSeg(b, p, q) < T * 0.12) longe = true;
        }
        if (longe || !dedans2(contour, m[0], m[1])) continue;
        if (so === "H") { a = [a[0], m[1]]; b = [b[0], m[1]]; }
        else if (so === "V") { a = [m[0], a[1]]; b = [m[0], b[1]]; }
        segs.push({ a: a, b: b, s: so });
      }
    });
    // Deux traits presque confondus n'en font qu'un.
    var fus = [];
    segs.forEach(function (s) {
      var d = fus.filter(function (f) {
        if (f.s !== s.s || s.s === "D") return false;
        var k = s.s === "H" ? 1 : 0, o = 1 - k;
        return Math.abs(f.a[k] - s.a[k]) < T * 0.04 && Math.min(Math.max(f.a[o], f.b[o]), Math.max(s.a[o], s.b[o])) > Math.max(Math.min(f.a[o], f.b[o]), Math.min(s.a[o], s.b[o])) - T * 0.05;
      })[0];
      if (!d) { fus.push(s); return; }
      var k = s.s === "H" ? 1 : 0, o = 1 - k, lo = Math.min(d.a[o], d.b[o], s.a[o], s.b[o]), hi = Math.max(d.a[o], d.b[o], s.a[o], s.b[o]), v = (d.a[k] + s.a[k]) / 2;
      d.a = []; d.b = []; d.a[k] = v; d.b[k] = v; d.a[o] = lo; d.b[o] = hi;
    });
    // 5. En fractions du cadre du contour, y vers le haut.
    var bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
    contour.forEach(function (p) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); });
    function f(p) { return [arrondi((p[0] - bx0) / (bx1 - bx0)), arrondi(1 - (p[1] - by0) / (by1 - by0))]; }
    var C = contour.map(f); if (aire2(C) < 0) C.reverse();
    return { ratio: (bx1 - bx0) / (by1 - by0), contour: C, segments: fus.map(function (s) { return { a: f(s.a), b: f(s.b) }; }) };
  }
  // Un contour à main levée devient un polygone net : côtés horizontaux et verticaux, biais seulement s'ils sont francs.
  function redresser(pts, T) {
    for (var passe = 0; passe < 4; passe++) {
      var n = pts.length; if (n < 3) return null;
      var bords = [];
      for (var i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % n]; bords.push({ a: a, b: b, s: sorte(b[0] - a[0], b[1] - a[1]) }); }
      // Bords voisins de même sens : un seul bord.
      var f = [];
      function angle(e) { return Math.atan2(e.b[1] - e.a[1], e.b[0] - e.a[0]); }
      bords.forEach(function (e) {
        var d = f[f.length - 1];
        if (d && d.s === e.s && (e.s !== "D" || Math.abs(angle(e) - angle(d)) < 0.25)) d.b = e.b;
        else f.push({ a: e.a, b: e.b, s: e.s });
      });
      if (f.length > 1 && f[0].s === f[f.length - 1].s && (f[0].s !== "D" || Math.abs(angle(f[0]) - angle(f[f.length - 1])) < 0.25)) { f[0].a = f[f.length - 1].a; f.pop(); }
      // Un petit biais entre deux bords droits vient d'un coin arrondi au doigt : on le retire (le coin redevient droit).
      f = f.filter(function (e) { return e.s !== "D" || Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) > T * 0.13; });
      if (f.length < 3) return null;
      // Les droites : alignées sur les mêmes cotes quand elles sont presque égales.
      f.forEach(function (e) { if (e.s === "H") e.v = (e.a[1] + e.b[1]) / 2; else if (e.s === "V") e.v = (e.a[0] + e.b[0]) / 2; });
      ["H", "V"].forEach(function (s) {
        var l = f.filter(function (e) { return e.s === s; }).sort(function (p, q) { return p.v - q.v; }), g = [];
        l.forEach(function (e) { var d = g[g.length - 1]; if (d && e.v - d[d.length - 1].v < T * 0.045) d.push(e); else g.push([e]); });
        g.forEach(function (gr) { var m = gr.reduce(function (t, e) { return t + e.v; }, 0) / gr.length; gr.forEach(function (e) { e.v = m; }); });
      });
      var lignes = f.map(function (e) { return e.s === "H" ? { p: [0, e.v], d: [1, 0] } : e.s === "V" ? { p: [e.v, 0], d: [0, 1] } : { p: e.a, d: [e.b[0] - e.a[0], e.b[1] - e.a[1]] }; });
      var nv = [];
      for (i = 0; i < f.length; i++) {
        var l1 = lignes[(i - 1 + f.length) % f.length], l2 = lignes[i], q = inter2(l1.p, l1.d, l2.p, l2.d);
        nv.push(q || f[i].a);
      }
      // Les tout petits bords disparaissent, puis on recommence.
      var garde = nv.filter(function (p, i) { var q = nv[(i + 1) % nv.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > T * 0.04; });
      if (garde.length === nv.length) return nv;
      pts = garde;
    }
    return pts;
  }

  // Le meuble à partir du dessin : chaque bord du contour et chaque trait intérieur devient un panneau
  // qui traverse toute la profondeur. Angle droit : le côté vertical passe, l'autre vient buter contre lui.
  // Angle en biais : coupe d'onglet. Les traits intérieurs les plus longs passent, les plus courts viennent buter.
  function genDessin(pr) {
    var p = pr.params, M = MAT[p.mat] || MAT.mela18, mat = MAT[p.mat] ? p.mat : "mela18", e = M.ep;
    var L = p.L, H = p.H, ef = p.fond === "hdf" ? 3 : 0, D = p.P - ef, X = Math.max(L, H, p.P) * 0.3;
    var dz = pr.dessin || { contour: [[0, 0], [1, 0], [1, 1], [0, 1]], segments: [] };
    var C = dz.contour.map(function (q) { return [q[0] * L, q[1] * H]; }); if (aire2(C) < 0) C.reverse();
    var n = C.length, pieces = [], quinc = [], alertes = [], vis = 0, obstacles = [], onglets = 0;
    function joint(l) { vis += Math.max(2, Math.ceil(l / 150) + 1); }
    var dir = [], nor = [], typ = [];
    for (var i = 0; i < n; i++) {
      var a = C[i], b = C[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      dir.push(d); nor.push([-d[1], d[0]]); typ.push(Math.abs(d[0]) < 0.02 ? "V" : Math.abs(d[1]) < 0.02 ? "H" : "D");
    }
    function ext(i) { return { p: C[i], d: dir[i] }; }
    function intl(i) { return { p: [C[i][0] + nor[i][0] * e, C[i][1] + nor[i][1] * e], d: dir[i] }; }
    function x(l1, l2) { return inter2(l1.p, l1.d, l2.p, l2.d); }
    function proj(i, q) { return q[0] * dir[i][0] + q[1] * dir[i][1]; }
    // Le bout du bord i au coin k (debut : le coin où il commence).
    function bout(i, k, debut) {
      var o = debut ? (k - 1 + n) % n : k % n;   // au coin k se rejoignent le bord k-1 (qui y finit) et le bord k (qui en part)
      var droit = Math.abs(dir[i][0] * dir[o][0] + dir[i][1] * dir[o][1]) < 0.05 && ((typ[i] === "V" && typ[o] === "H") || (typ[i] === "H" && typ[o] === "V"));
      if (!droit) {
        onglets++;
        var po = x(ext(i), ext(o)) || C[k], pi = x(intl(i), intl(o)) || [C[k][0] + nor[i][0] * e, C[k][1] + nor[i][1] * e];
        return [po, pi];
      }
      var cands = [ext(o), intl(o)].map(function (lo) { return { l: lo, q: x(ext(i), lo) }; }).filter(function (c) { return c.q; });
      var passe = typ[i] === "V";   // le côté vertical passe, l'horizontal bute
      cands.sort(function (c1, c2) { return proj(i, c1.q) - proj(i, c2.q); });
      // Au bout (fin du bord) : passer = aller le plus loin ; buter = s'arrêter au plus tôt. Au début, l'inverse.
      var c = (passe !== debut) ? cands[cands.length - 1] : cands[0];
      return [c.q, x(intl(i), c.l) || c.q];
    }
    for (i = 0; i < n; i++) {
      var s = bout(i, i, true), t = bout(i, (i + 1) % n, false), poly = [s[0], t[0], t[1], s[1]];
      var nom = typ[i] === "V" ? (nor[i][0] > 0 ? "Côté gauche" : "Côté droit") : typ[i] === "H" ? (nor[i][1] > 0 ? "Dessous" : "Dessus") : "Panneau en biais";
      pieces.push(panneauFace(nom, mat, poly, D, { cle: "c" + i, etape: 1, ex: [-nor[i][0] * X, 0, -nor[i][1] * X], chant: Math.hypot(t[0][0] - s[0][0], t[0][1] - s[0][1]) }));
      obstacles.push({ poly: poly, sorte: typ[i], bord: true });
      joint(D);
    }
    // Traits intérieurs, du plus long au plus court.
    var segs = (dz.segments || []).map(function (sg, j) {
      var A = [sg.a[0] * L, sg.a[1] * H], B = [sg.b[0] * L, sg.b[1] * H];
      return { A: A, B: B, j: j, long: Math.hypot(B[0] - A[0], B[1] - A[1]), s: sorte(B[0] - A[0], B[1] - A[1]) };
    }).sort(function (p1, p2) { return p2.long - p1.long; });
    var tol = Math.max(L, H) * 0.1, interieurs = [];
    segs.forEach(function (sg) {
      if (sg.long < 30) return;
      var d = [(sg.B[0] - sg.A[0]) / sg.long, (sg.B[1] - sg.A[1]) / sg.long], nn = [-d[1], d[0]];
      // Les passages de la droite à travers le contour et les panneaux déjà posés.
      var ev = [];
      function traverser(poly, qui) {
        for (var k = 0; k < poly.length; k++) {
          var p1 = poly[k], p2 = poly[(k + 1) % poly.length], e2 = [p2[0] - p1[0], p2[1] - p1[1]];
          var den = d[0] * e2[1] - d[1] * e2[0]; if (Math.abs(den) < 1e-9) continue;
          var tt = ((p1[0] - sg.A[0]) * e2[1] - (p1[1] - sg.A[1]) * e2[0]) / den, u2 = ((p1[0] - sg.A[0]) * d[1] - (p1[1] - sg.A[1]) * d[0]) / den;
          if (u2 >= -1e-6 && u2 <= 1 + 1e-6) ev.push({ t: tt, l: { p: p1, d: e2 }, qui: qui });
        }
      }
      traverser(C, -1);
      obstacles.forEach(function (ob, k) { traverser(ob.poly, k); });
      ev.sort(function (p1, p2) { return p1.t - p2.t; });
      var libres = [];
      for (var k = 0; k + 1 < ev.length; k++) {
        if (ev[k + 1].t - ev[k].t < 2) continue;
        var tm = (ev[k].t + ev[k + 1].t) / 2, m = [sg.A[0] + d[0] * tm, sg.A[1] + d[1] * tm];
        var ok = dedans2(C, m[0], m[1]) && !obstacles.some(function (ob) { return dedans2(ob.poly, m[0], m[1]); });
        if (ok) libres.push({ a: ev[k], b: ev[k + 1] });
      }
      var morceaux = 0;
      libres.forEach(function (iv) {
        var a = iv.a.t, b = iv.b.t, rec = Math.min(b, sg.long) - Math.max(a, 0);
        if (rec < Math.min(40, (b - a) * 0.25)) return;
        var libreA = -a > Math.max(tol, (b - a) * 0.3), libreB = b - sg.long > Math.max(tol, (b - a) * 0.3);
        var t0 = libreA ? 0 : a, t1 = libreB ? sg.long : b;
        var P0 = [sg.A[0] + d[0] * (t0 - e), sg.A[1] + d[1] * (t0 - e)], P1 = [sg.A[0] + d[0] * (t1 + e), sg.A[1] + d[1] * (t1 + e)];
        var poly = [[P0[0] - nn[0] * e / 2, P0[1] - nn[1] * e / 2], [P1[0] - nn[0] * e / 2, P1[1] - nn[1] * e / 2], [P1[0] + nn[0] * e / 2, P1[1] + nn[1] * e / 2], [P0[0] + nn[0] * e / 2, P0[1] + nn[1] * e / 2]];
        var mil = [sg.A[0] + d[0] * (t0 + t1) / 2, sg.A[1] + d[1] * (t0 + t1) / 2];
        poly = couper(poly, libreA ? { p: [sg.A[0] + d[0] * t0, sg.A[1] + d[1] * t0], d: nn } : iv.a.l, mil);
        poly = couper(poly, libreB ? { p: [sg.A[0] + d[0] * t1, sg.A[1] + d[1] * t1], d: nn } : iv.b.l, mil);
        if (poly.length < 3) return;
        var nom = sg.s === "H" ? "Étagère" : sg.s === "V" ? "Séparation" : "Panneau en biais";
        var q = panneauFace(nom, mat, poly, D, { cle: "s" + sg.j + "." + morceaux, etape: 2, ex: [0, -X * (sg.s === "V" ? 0.7 : 0.9), 0], chant: t1 - t0 });
        q.appuis = [libreA ? -2 : iv.a.qui, libreB ? -2 : iv.b.qui]; q.sorte = sg.s;
        pieces.push(q); interieurs.push(q);
        obstacles.push({ poly: poly, sorte: sg.s, piece: q });
        if (!libreA) joint(D); if (!libreB) joint(D);
        if (libreA || libreB) alertes.push("Un panneau intérieur n'est tenu que d'un côté : prolonge le trait jusqu'au bord ou à une séparation.");
        morceaux++;
      });
    });
    // Portée sans appui des étagères : les séparations qui les touchent (dessus ou dessous) les soutiennent.
    var limite = mat.indexOf("mela") === 0 ? 800 : 900;
    interieurs.forEach(function (q) {
      if (q.sorte !== "H") return;
      var x0 = Math.min.apply(null, q.face.map(function (z) { return z[0]; })), x1 = Math.max.apply(null, q.face.map(function (z) { return z[0]; }));
      var zq = q.face.reduce(function (t, z) { return t + z[1]; }, 0) / q.face.length, appuis = [x0, x1];
      obstacles.forEach(function (o) {
        if (o.sorte !== "V") return;
        var ox = o.poly.reduce(function (t, z) { return t + z[0]; }, 0) / o.poly.length, oz0 = Math.min.apply(null, o.poly.map(function (z) { return z[1]; })), oz1 = Math.max.apply(null, o.poly.map(function (z) { return z[1]; }));
        if (ox > x0 && ox < x1 && (Math.abs(oz0 - zq) < e * 1.5 || Math.abs(oz1 - zq) < e * 1.5 || (oz0 < zq && oz1 > zq))) appuis.push(ox);
      });
      appuis.sort(function (a2, b2) { return a2 - b2; });
      var portee = 0; for (var k = 0; k + 1 < appuis.length; k++) portee = Math.max(portee, appuis[k + 1] - appuis[k]);
      if (portee > limite) alertes.push("Une étagère a " + cm(portee) + " sans appui : au-delà de " + limite / 10 + " cm, elle fléchit sous des livres. Ajoute une séparation.");
    });
    // Étagères libres (rien ne repose dessus) : réglables sur taquets si on le veut.
    var nRegl = 0;
    interieurs.forEach(function (q) {
      if (q.sorte !== "H" || !p.reglables) return;
      var idx = obstacles.map(function (o) { return o.piece; }).indexOf(q);
      var porte = interieurs.some(function (o) { return o !== q && o.appuis && o.appuis.indexOf(idx) >= 0; });
      if (!porte) { q.nom = "Étagère réglable"; q.etape = 6; nRegl++; vis -= 2 * Math.max(2, Math.ceil(D / 150) + 1); }
    });
    // Vues de côté et de dessus : chaque panneau prend la profondeur et la forme qu'elles donnent à sa place.
    var FM = formes(pr, L, H, D);
    if (pr.profil && !FM.cote) alertes.push("La vue de côté n'est pas cohérente : elle est ignorée. " + verifierVue(pr.profil, "cote").join(" "));
    if (pr.dessus && !FM.dessus) alertes.push("La vue de dessus n'est pas cohérente : elle est ignorée. " + verifierVue(pr.dessus, "dessus").join(" "));
    if (FM.actif) {
      var trop = false;
      pieces = pieces.map(function (q) {
        if (!q.face) return q;
        var bx = q.face.map(function (z) { return z[0]; }), bz = q.face.map(function (z) { return z[1]; });
        var x0 = Math.min.apply(null, bx), x1 = Math.max.apply(null, bx), z0 = Math.min.apply(null, bz), z1 = Math.max.apply(null, bz), r = null;
        var garder = {}; Object.keys(q).forEach(function (k) { if (["pts", "ep", "o", "u", "v", "w", "biais"].indexOf(k) < 0) garder[k] = q[k]; });
        if (rectangle(q.face) && Math.abs(x1 - x0 - e) < 1) r = pieceV(q.nom, q.mat, FM, x0, x1, z0, z1, {});
        else if (rectangle(q.face) && Math.abs(z1 - z0 - e) < 1) r = pieceH(q.nom, q.mat, FM, x0, x1, z0, z1, {});
        else {
          var c = FM.corde(x0, x1, z0, z1);
          if (c[1] - c[0] > 20) { q.ep = c[1] - c[0]; q.o = [q.o[0], q.w[1] < 0 ? c[1] : c[0], q.o[2]]; }
          return q;
        }
        if (!r) { trop = true; return null; }
        Object.keys(garder).forEach(function (k) { r[k] = garder[k]; });
        var o2 = obstacles.filter(function (ob) { return ob.piece === q; })[0]; if (o2) o2.piece = r;
        var i2 = interieurs.indexOf(q); if (i2 >= 0) interieurs[i2] = r;
        return r;
      }).filter(function (q) { return q; });
      if (trop) alertes.push("Un panneau n'a plus de profondeur avec les vues de côté et de dessus : il est retiré. Vérifie les formes.");
    }
    // Le fond, à la forme du contour.
    if (ef) {
      var F = decaler(C, 2);
      pieces.push(completer({ nom: "Fond", mat: "hdf3", pts: F, ep: 3, o: [0, D + 3, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, { cle: "fond", etape: 3, ex: [0, X * 1.1, 0], biais: !rectangle(F) }));
    }
    // Les cases : on remplit le devant par carrés de 1 cm pour trouver chaque compartiment.
    var pas = 10, gw = Math.ceil(L / pas), gh = Math.ceil(H / pas), occ = new Int32Array(gw * gh);
    for (var gy = 0; gy < gh; gy++) for (var gx = 0; gx < gw; gx++) {
      var px = (gx + 0.5) * pas, pz = (gy + 0.5) * pas;
      if (!dedans2(C, px, pz) || obstacles.some(function (o) { return dedans2(o.poly, px, pz); })) occ[gy * gw + gx] = -1;
    }
    var cases = [], numero = 0;
    for (i = 0; i < occ.length; i++) {
      if (occ[i] !== 0) continue;
      numero++; var pile = [i], cs = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, n: 0 };
      occ[i] = numero;
      while (pile.length) {
        var kk = pile.pop(), cx = kk % gw, cy = (kk - cx) / gw;
        cs.n++; cs.x0 = Math.min(cs.x0, cx * pas); cs.x1 = Math.max(cs.x1, (cx + 1) * pas); cs.z0 = Math.min(cs.z0, cy * pas); cs.z1 = Math.max(cs.z1, (cy + 1) * pas);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (v) {
          var X2 = cx + v[0], Y2 = cy + v[1]; if (X2 < 0 || Y2 < 0 || X2 >= gw || Y2 >= gh) return;
          var k2 = Y2 * gw + X2; if (occ[k2] === 0) { occ[k2] = numero; pile.push(k2); }
        });
      }
      if (cs.n < 60) continue;
      cs.rect = cs.n * pas * pas >= 0.9 * (cs.x1 - cs.x0) * (cs.z1 - cs.z0);
      cs.type = "ouvert";
      (pr.cellules || []).forEach(function (pt) { var X2 = Math.floor(pt.x * L / pas), Y2 = Math.floor(pt.y * H / pas); if (X2 >= 0 && Y2 >= 0 && X2 < gw && Y2 < gh && occ[Y2 * gw + X2] === numero) { cs.type = pt.type; cs.cel = pt; } });
      if (!cs.rect) cs.type = "ouvert";
      cases.push(cs);
    }
    // Portes et tiroirs.
    var nPortes = 0, nTiroirs = 0, coul = {}, tiroirsPoses = [];
    var acc = { pieces: pieces, quinc: {}, ops: [], alertes: alertes, n: 0, outils: {}, sortes: {} };
    cases.forEach(function (cs) {
      if (cs.type === "ouvert") return;
      function bordure(px, pz) { return !dedans2(C, px, pz); }
      var mx = (cs.x0 + cs.x1) / 2, mz = (cs.z0 + cs.z1) / 2;
      var g = cs.x0 - (bordure(cs.x0 - e * 1.5, mz) ? e : e / 2 - 1.5), dr = cs.x1 + (bordure(cs.x1 + e * 1.5, mz) ? e : e / 2 - 1.5);
      var bas = cs.z0 - (bordure(mx, cs.z0 - e * 1.5) ? e : e / 2 - 1.5), haut = cs.z1 + (bordure(mx, cs.z1 + e * 1.5) ? e : e / 2 - 1.5);
      var id = Math.round(mx / 10) + "." + Math.round(mz / 10);
      var n0 = pieces.length, k0 = acc.ops.length, dav = FM.actif ? FM.avant(cs.x0, cs.x1, cs.z0, cs.z1) : 0;
      if (cs.type === "porte") {
        acc.sortes[optionsPorte(cs.cel, dr - g).sorte] = 1;
        poserPortes({ g: g, d: dr, bas: bas, haut: haut, bordG: bordure(cs.x0 - e * 1.5, mz), bordD: bordure(cs.x1 + e * 1.5, mz), e: e, mat: mat, X: X,
          cle: "porte" + id, uid: cs.cel && "porte:" + cs.cel.id, cel: cs.cel, etape: 5 }, acc);
        avancerA(pieces, n0, acc.ops, k0, dav, FM, alertes);
      } else if (cs.type === "tiroirs") {
        var cfo = FM.actif ? FM.corde(cs.x0, cs.x1, cs.z0, cs.z1) : [0, D], Ld = 0;
        COULISSES.forEach(function (l) { if (l <= cfo[1] - dav - 20) Ld = l; });
        if (!Ld || cs.x1 - cs.x0 < 150) return;
        var nt = borne(Math.round((cs.z1 - cs.z0) / 200), 1, 4), hf = (haut - bas - (nt - 1) * 3) / nt, hs = (cs.z1 - cs.z0) / nt, bw = cs.x1 - cs.x0 - 26;
        for (var k = 0; k < nt; k++) {
          var zf = bas + k * (hf + 3), z0 = cs.z0 + k * hs + 10, bh = Math.max(60, Math.round(hs - 45)), base = "tiroir" + id + "." + k, fixe = "tiroir:" + (cs.cel || {}).id + "." + k;
          var gl1 = { dy: -Ld * 0.55 }, et = function (c) { return { cle: base + c, uid: fixe + "." + c, groupe: fixe, etape: 4, ex: [0, -X * 1.25, 0], glisse: gl1 }; };
          pieces.push(boite("Côté de tiroir", mat, [cs.x0 + 13, 2, z0 + 3], [e, Ld, bh], et("g")));
          pieces.push(boite("Côté de tiroir", mat, [cs.x1 - 13 - e, 2, z0 + 3], [e, Ld, bh], et("d")));
          pieces.push(boite("Avant de tiroir", mat, [cs.x0 + 13 + e, 2, z0 + 3], [bw - 2 * e, e, bh], et("av")));
          pieces.push(boite("Arrière de tiroir", mat, [cs.x0 + 13 + e, 2 + Ld - e, z0 + 3], [bw - 2 * e, e, bh], et("ar")));
          pieces.push(boite("Fond de tiroir", "hdf3", [cs.x0 + 13, 2, z0], [bw, Ld, 3], et("f")));
          pieces.push(boite("Façade de tiroir", mat, [g, -e, zf], [dr - g, e, hf], { cle: base + "fa", uid: fixe + ".fa", groupe: fixe, etape: 4, ex: [0, -X * 1.8, 0], chant: 2 * (dr - g + hf), glisse: gl1 }));
          pieces.push(boite("Poignée", "poignee", [mx - 64, -e - 26, zf + hf * 0.62], [128, 26, 12], { uid: fixe + ".po", groupe: fixe, avec: fixe + ".fa", etape: 4, ex: [0, -X * 1.8, 0], glisse: gl1 }));
          vis += 8; nTiroirs++; coul[Ld] = (coul[Ld] || 0) + 1; tiroirsPoses.push([fixe, Ld]);
        }
        avancerA(pieces, n0, null, 0, dav);
      }
    });
    nPortes = acc.n;
    // Quincaillerie.
    var chant = pieces.reduce(function (t, q) { return t + (q.chant || 0); }, 0);
    quinc.push({ nom: "Vis à bois 4 × 50 mm (tête fraisée)", qte: vis, note: "boîte de " + (vis > 100 ? 200 : 100) });
    if (mat.indexOf("mela") === 0) quinc.push({ nom: "Cache-vis adhésifs", qte: vis });
    quinc.push({ nom: "Colle à bois (vinylique)", qte: 1, unite: "flacon" });
    if (ef) quinc.push({ nom: "Pointes à tête plate 20 mm (pour le fond)", qte: Math.ceil(perimetre2(C) / 120) + interieurs.length * 4 });
    if (nRegl) quinc.push({ nom: "Taquets d'étagère Ø 5 mm", qte: nRegl * 4, note: "trous Ø 5 mm, 12 mm de profondeur" });
    Object.keys(acc.quinc).forEach(function (k) { quinc.push({ nom: k, qte: acc.quinc[k].qte, note: acc.quinc[k].note }); });
    if (nTiroirs) quinc.push({ nom: "Poignées de tiroir, entraxe 128 mm", qte: nTiroirs });
    Object.keys(coul).forEach(function (l) { quinc.push({ nom: "Coulisses de tiroir à billes " + l + " mm (paire)", qte: coul[l] }); });
    if (M.chant && chant) quinc.push({ nom: CHANTS[M.chant], qte: Math.ceil(chant * 1.1 / 5000), unite: "rouleau", note: m(chant) + " de chants visibles" });
    if (p.pose === "mur") quinc.push({ nom: "Équerres de suspension (ou rail) + chevilles adaptées au mur", qte: L > 1000 ? 3 : 2 });
    else if (H > 900) quinc.push({ nom: "Fixation anti-basculement (équerre ou sangle) + cheville", qte: L > 1200 ? 2 : 1 });
    if (M.peindre) quinc.push({ nom: "Sous-couche et peinture pour bois", qte: 1, unite: "lot" });
    var etapes = [];
    if (onglets) etapes.push({ titre: "Couper les angles", texte: "Certaines pièces ont un bout coupé en biais : l'angle est noté dans la liste des pièces. Règle la scie à cet angle, fais un essai sur une chute, puis coupe.", astuce: "Les deux pièces d'un même coin se coupent au même angle : elles se rejoignent sans jour.", n: 1 });
    etapes.push({ titre: "Assembler le contour", texte: "Pose un côté à plat. Encolle les bouts qui viennent buter contre lui, place-les et visse à travers le côté (pré-perce Ø 3 mm à 9 mm du bord). Ferme avec l'autre côté. Les coupes en biais se collent et se vissent l'une contre l'autre.", astuce: "Serre les coins en biais avec une sangle de serrage le temps que la colle prenne.", n: 1 });
    if (interieurs.some(function (q) { return q.etape === 2; })) etapes.push({ titre: "Poser les séparations et les étagères fixes", texte: "Trace leur emplacement, à l'équerre. Pré-perce, encolle, visse. Commence par les plus longues.", astuce: "Une cale coupée à la bonne hauteur tient la pièce pendant le vissage.", n: 2 });
    if (ef) etapes.push({ titre: "Mettre d'équerre et poser le fond", texte: "Vérifie l'équerrage (diagonales égales sur les parties rectangulaires), pose le fond et cloue tous les 12 cm.", n: 3 });
    if (nTiroirs) etapes.push({ titre: "Monter les tiroirs", texte: "Assemble chaque caisson de tiroir, cloue le fond dessous. Visse les coulisses de niveau, selon leur notice, puis les façades en laissant 3 mm entre elles.", n: 4 });
    if (nPortes) etapes.push(etapePortes(acc));
    if (nRegl) etapes.push({ titre: "Installer les étagères réglables", texte: "Perce les trous de taquets Ø 5 mm tous les 32 mm avec un gabarit, pose les taquets et les étagères.", n: 6 });
    etapes.push({ titre: p.pose === "mur" ? "Fixer au mur" : "Mettre en place", texte: p.pose === "mur" ? "Trace au niveau, fixe les équerres ou le rail avec les chevilles adaptées au mur, accroche le meuble." : "Place le meuble, cale-le de niveau." + (H > 900 ? " Fixe-le au mur avec la fixation anti-basculement." : ""), n: 7 });
    return {
      pieces: pieces, quinc: quinc, etapes: etapes, alertes: alertes, dims: [L, p.P + (nPortes + nTiroirs ? (acc.coulissantes ? 2 * e + 14 : e) : 0), H], tiroirs: tiroirsPoses, avec: acc.avec || {}, cases: cases, contour: C, obstacles: obstacles, ops: acc.ops,
      outils: ["Mètre ruban", "Équerre", "Crayon", "Perceuse-visseuse", "Serre-joints", "Scie circulaire ou scie sauteuse (ou débit en magasin)"].concat(onglets ? ["Fausse équerre", "Scie à onglet ou rail de guidage", "Sangle de serrage"] : []).concat(M.chant ? ["Fer à repasser (chants)", "Cutter"] : []).concat(Object.keys(acc.outils)).concat(ef ? ["Marteau"] : []).concat(["Cale à poncer", "Lunettes", "Masque FFP2", "Casque antibruit"]),
      securite: "Lunettes et casque à la scie, masque pour le ponçage. Un grand meuble se fixe toujours au mur : il peut basculer sur un enfant.",
      controle: ["Les coins se rejoignent sans jour", "le meuble ne bouge pas quand on le pousse", { n: 5, t: "les portes ferment sans frotter" }, { n: 4, t: "les tiroirs coulissent sans frotter" }],
      temps: 60 + pieces.length * 10 + nTiroirs * 40 + nPortes * 20 + onglets * 10
    };
  }
  function perimetre2(C) { var s = 0; for (var i = 0; i < C.length; i++) { var a = C[i], b = C[(i + 1) % C.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; }
  // Un polygone rentré de e (coins en onglet).
  function decaler(C, e) {
    var n = C.length, r = [];
    for (var i = 0; i < n; i++) {
      var a = C[(i - 1 + n) % n], b = C[i], c = C[(i + 1) % n];
      var d1 = [b[0] - a[0], b[1] - a[1]], d2 = [c[0] - b[0], c[1] - b[1]], l1 = Math.hypot(d1[0], d1[1]) || 1, l2 = Math.hypot(d2[0], d2[1]) || 1;
      var n1 = [-d1[1] / l1, d1[0] / l1], n2 = [-d2[1] / l2, d2[0] / l2];
      r.push(inter2([a[0] + n1[0] * e, a[1] + n1[1] * e], d1, [b[0] + n2[0] * e, b[1] + n2[1] * e], d2) || [b[0] + n1[0] * e, b[1] + n1[1] * e]);
    }
    return r;
  }
  // Garde la partie d'un polygone du même côté d'une droite que le point m.
  function couper(poly, ligne, m) {
    function cote(q) { return ligne.d[0] * (q[1] - ligne.p[1]) - ligne.d[1] * (q[0] - ligne.p[0]); }
    var sm = cote(m) >= 0 ? 1 : -1, r = [];
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length], ca = cote(a) * sm, cb = cote(b) * sm;
      if (ca >= 0) r.push(a);
      if ((ca >= 0) !== (cb >= 0)) { var t = ca / (ca - cb); r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return r;
  }
  // Un panneau vu de face (polygone x, z) qui traverse la profondeur D. Repère propre : u le long du panneau, v dans son épaisseur.
  function panneauFace(nom, mat, poly, D, opts) {
    var best = 0, ia = 0;
    for (var i = 0; i < poly.length; i++) { var a = poly[i], b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > best) { best = l; ia = i; } }
    var A = poly[ia], B = poly[(ia + 1) % poly.length], d = [(B[0] - A[0]) / best, (B[1] - A[1]) / best], nn = [-d[1], d[0]];
    var c = poly.reduce(function (s, q) { return [s[0] + q[0] / poly.length, s[1] + q[1] / poly.length]; }, [0, 0]);
    if ((c[0] - A[0]) * nn[0] + (c[1] - A[1]) * nn[1] < 0) nn = [-nn[0], -nn[1]];
    var pts = poly.map(function (q) { return [(q[0] - A[0]) * d[0] + (q[1] - A[1]) * d[1], (q[0] - A[0]) * nn[0] + (q[1] - A[1]) * nn[1]]; });
    if (aire2(pts) < 0) pts.reverse();
    var u = [d[0], 0, d[1]], v = [nn[0], 0, nn[1]], w = unit(pv(u, v));
    var o = w[1] < 0 ? [A[0], D, A[1]] : [A[0], 0, A[1]];
    var q = completer({ nom: nom, mat: mat, pts: pts, ep: D, o: o, u: u, v: v, w: w, face: poly }, opts);
    q.biais = !rectangle(q.pts);
    return q;
  }
  // Les angles des deux bouts d'une pièce en biais (pour la liste de débit).
  function anglesBouts(q) {
    if (q.pts.length !== 4) return null;
    function ang(p, a, b) { var u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]]; return Math.round(Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]) || 1)))) * 180 / Math.PI); }
    var ax = axesPiece(q), k = ax.long === "v" ? 1 : 0, P = q.pts.slice();
    // Les deux sommets du bord le plus long, puis leurs voisins.
    var best = 0, ia = 0;
    for (var i = 0; i < 4; i++) { var a = P[i], b = P[(i + 1) % 4], l = Math.abs(b[k] - a[k]); if (l > best) { best = l; ia = i; } }
    var p0 = P[ia], p1 = P[(ia + 1) % 4], p2 = P[(ia + 2) % 4], p3 = P[(ia + 3) % 4];
    return [ang(p0, p1, p3), ang(p1, p0, p2)];
  }

  // ------------------------------------------------------------ retouches pièce par pièce
  // pr.retouches[clé] = { mat, long, larg, a1, a2, dx, dy, dz, teinte, suppr } : appliquées après le calcul.
  function axesPiece(q) {
    var a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    q.pts.forEach(function (z) { a0 = Math.min(a0, z[0]); a1 = Math.max(a1, z[0]); b0 = Math.min(b0, z[1]); b1 = Math.max(b1, z[1]); });
    var M = MAT[q.mat], ex = { u: a1 - a0, v: b1 - b0, w: q.ep }, ep;
    if (M.type === "barre" || !M.ep) ep = ["u", "v", "w"].sort(function (x, y) { return ex[x] - ex[y]; })[0];
    else ep = ["u", "v", "w"].sort(function (x, y) { return Math.abs(ex[x] - M.ep) - Math.abs(ex[y] - M.ep) || ex[x] - ex[y]; })[0];
    var reste = ["u", "v", "w"].filter(function (k) { return k !== ep; }).sort(function (x, y) { return ex[y] - ex[x]; });
    return { ex: ex, ep: ep, long: reste[0], larg: reste[1], bornes: { u: [a0, a1], v: [b0, b1] } };
  }
  function reglerAxe(q, axe, val) {
    var ax = axesPiece(q), cur = ax.ex[axe]; if (!(val > 0) || Math.abs(val - cur) < 0.1) return;
    if (axe === "w") { q.o = plus(q.o, fois(q.w, (cur - val) / 2)); q.ep = val; return; }
    var k = axe === "u" ? 0 : 1, b = ax.bornes[axe], c = (b[0] + b[1]) / 2, f = val / (cur || 1);
    q.pts = q.pts.map(function (z) { var r = z.slice(); r[k] = c + (z[k] - c) * f; return r; });
  }
  function reglerAngles(q, a1, a2) {
    var ax = axesPiece(q); if (ax.long === "w") return;
    var k = ax.long === "u" ? 0 : 1, o = 1 - k, autre = ax.long === "u" ? "v" : "u", bl = ax.bornes[ax.long], bo = ax.bornes[autre], w = bo[1] - bo[0];
    var cot = function (a) { a = Math.max(20, Math.min(160, a || 90)); return 1 / Math.tan(a * Math.PI / 180); };
    var p0 = [], p1 = [], p2 = [], p3 = [];
    p0[k] = bl[0]; p0[o] = bo[0]; p1[k] = bl[1]; p1[o] = bo[0];
    p2[k] = bl[1] - w * cot(a2); p2[o] = bo[1]; p3[k] = bl[0] + w * cot(a1); p3[o] = bo[1];
    q.pts = [p0, p1, p2, p3]; if (aire2(q.pts) < 0) q.pts.reverse();
    q.biais = !rectangle(q.pts);
  }
  function retoucher(q, r) {
    var M = MAT[q.mat], N = r.mat && MAT[r.mat];
    if (N && N.type === M.type && (M.type !== "barre" || N.sec.join() === M.sec.join())) {
      if (M.type === "panneau" && N.ep !== M.ep) { var ax = axesPiece(q); q.mat = r.mat; reglerAxe(q, ax.ep, N.ep); } else q.mat = r.mat;
    }
    var a = axesPiece(q);
    if (r.long) reglerAxe(q, a.long, r.long);
    a = axesPiece(q);
    if (r.larg) reglerAxe(q, a.larg, r.larg);
    if (r.a1 || r.a2) reglerAngles(q, r.a1, r.a2);
    if (r.dx || r.dy || r.dz) q.o = plus(q.o, [r.dx || 0, r.dy || 0, r.dz || 0]);
    if (r.teinte) q.teinte = r.teinte;
    q.tri = trianguler(q.pts);
    q.retouche = true;
  }

  var GENERATEURS = { dessin: genDessin, meuble: genMeuble, table: genTable, bac: genBac, abri: genAbri, poulailler: genPoulailler, carport: genCarport };

  // Les réglages proposés pour chaque générateur. Longueurs en mm, affichées en cm.
  var PANNEAUX = ["mela18", "mela_noir", "mela_chene", "cp18", "bouleau18", "mdf18", "pin18", "chene18", "noyer18"];
  // Teintes proposées pour une pièce peinte (MDF) ou pour changer l'aspect d'une pièce.
  var TEINTES = [["#F4F2EC", "Blanc cassé"], ["#D9D6CE", "Gris clair"], ["#7C8B7A", "Vert sauge"], ["#5F7591", "Bleu ardoise"], ["#C47A4E", "Terracotta"], ["#2B2C30", "Noir"]];
  var CHAMPS = {
    dessin: [
      { k: "L", nom: "Largeur", cm: true, min: 200, max: 2800 }, { k: "H", nom: "Hauteur", cm: true, min: 150, max: 2800 }, { k: "P", nom: "Profondeur", cm: true, min: 100, max: 900 },
      { k: "mat", nom: "Panneau", choix: PANNEAUX },
      { k: "fond", nom: "Fond", choix: [["hdf", "Panneau de fond 3 mm"], ["aucun", "Sans fond"]] },
      { k: "pose", nom: "Pose", choix: [["sol", "Au sol"], ["mur", "Fixé au mur, suspendu"]] },
      { k: "reglables", nom: "Étagères réglables (taquets)", oui: true }
    ],
    meuble: [
      { k: "L", nom: "Largeur", cm: true, min: 300, max: 2600 }, { k: "H", nom: "Hauteur", cm: true, min: 200, max: 2600 }, { k: "P", nom: "Profondeur", cm: true, min: 150, max: 800 },
      { k: "mat", nom: "Panneau", choix: PANNEAUX },
      { k: "fond", nom: "Fond", choix: [["hdf", "Panneau de fond 3 mm"], ["aucun", "Sans fond"]] },
      { k: "pose", nom: "Pose", choix: [["sol", "Au sol"], ["mur", "Fixé au mur, suspendu"]] },
      { k: "socle", nom: "Plinthe en bas", cm: true, min: 0, max: 200, si: function (p) { return p.pose !== "mur"; } },
      { k: "reglables", nom: "Étagères réglables (taquets)", oui: true }
    ],
    table: [
      { k: "L", nom: "Longueur", cm: true, min: 400, max: 2600 }, { k: "P", nom: "Largeur", cm: true, min: 250, max: 1200 }, { k: "H", nom: "Hauteur", cm: true, min: 250, max: 1100 },
      { k: "plateau", nom: "Plateau", choix: PANNEAUX }, { k: "double", nom: "Plateau double épaisseur", oui: true },
      { k: "pied", nom: "Pieds", choix: [["sap45", "Carrelet 45 × 45"], ["sap70", "Carrelet 70 × 70"]] },
      { k: "tablette", nom: "Tablette basse", oui: true }
    ],
    bac: [
      { k: "L", nom: "Longueur", cm: true, min: 400, max: 3000 }, { k: "l", nom: "Largeur", cm: true, min: 300, max: 1500 }, { k: "H", nom: "Hauteur", cm: true, min: 145, max: 1000, note: "arrondie au rang de planches" },
      { k: "ajoure", nom: "Planches espacées de 2 cm (composteur)", oui: true }, { k: "geotextile", nom: "Feutre géotextile à l'intérieur", oui: true }
    ],
    abri: [{ k: "L", nom: "Longueur", cm: true, min: 800, max: 4000 }, { k: "P", nom: "Profondeur", cm: true, min: 400, max: 1200 }, { k: "H", nom: "Hauteur devant", cm: true, min: 1000, max: 2200 }],
    poulailler: [
      { k: "poules", nom: "Nombre de poules", min: 1, max: 12, entier: true },
      { k: "parc", nom: "Parc grillagé autour", oui: true }, { k: "parcL", nom: "Longueur du parc devant", cm: true, min: 1500, max: 8000, si: function (p) { return p.parc; } }
    ],
    carport: [
      { k: "L", nom: "Longueur", cm: true, min: 2500, max: 9000 }, { k: "l", nom: "Largeur", cm: true, min: 2000, max: 5000 }, { k: "H", nom: "Hauteur libre à l'arrière", cm: true, min: 1900, max: 2800 },
      { k: "pente", nom: "Pente du toit", min: 5, max: 15, unite: "%", entier: true }, { k: "couverture", nom: "Couverture", choix: [["bac", "Bac acier"], ["poly", "Polycarbonate (laisse passer la lumière)"]] }
    ]
  };

  // Les modèles de départ : chacun est aussi un tutoriel de l'application (guides/projet-<slug>.html).
  var MODELES = {
    bibliotheque: { nom: "Fabriquer une bibliothèque sur mesure", court: "Bibliothèque", gen: "meuble", resume: "Une bibliothèque à tes cotes, avec étagères réglables, fond et plinthe.", niveau: 2,
      params: { L: 800, H: 2000, P: 300, mat: "mela18", fond: "hdf", pose: "sol", socle: 70, reglables: true },
      layout: { etageres: [{ y: 0.2, x0: 0, x1: 1 }, { y: 0.4, x0: 0, x1: 1 }, { y: 0.6, x0: 0, x1: 1 }, { y: 0.8, x0: 0, x1: 1 }], montants: [] } },
    "etagere-murale": { nom: "Fabriquer une étagère murale", court: "Étagère murale", gen: "meuble", resume: "Un caisson ouvert à suspendre, avec une séparation.", niveau: 1,
      params: { L: 1000, H: 600, P: 220, mat: "cp18", fond: "aucun", pose: "mur", socle: 0, reglables: false },
      layout: { etageres: [{ y: 0.5, x0: 0, x1: 0.6 }], montants: [{ x: 0.6, y0: 0, y1: 1 }] } },
    "meuble-bas": { nom: "Fabriquer un meuble bas avec portes et tiroirs", court: "Meuble bas", gen: "meuble", resume: "Un buffet ou meuble TV : deux portes, et des tiroirs au milieu.", niveau: 2,
      params: { L: 1500, H: 600, P: 420, mat: "mela18", fond: "hdf", pose: "sol", socle: 80, reglables: true },
      layout: { etageres: [{ y: 0.5, x0: 0, x1: 0.33 }, { y: 0.5, x0: 0.67, x1: 1 }], montants: [{ x: 0.33, y0: 0, y1: 1 }, { x: 0.67, y0: 0, y1: 1 }] },
      cellules: [{ x: 0.16, y: 0.5, type: "porte" }, { x: 0.5, y: 0.5, type: "tiroirs" }, { x: 0.84, y: 0.5, type: "porte" }] },
    "etagere-echelle": { nom: "Fabriquer une étagère échelle", court: "Étagère échelle", gen: "meuble", resume: "Des côtés en biais : profonde en bas, fine en haut, à fixer au mur.", niveau: 2,
      params: { L: 700, H: 1800, P: 420, mat: "pin18", fond: "aucun", pose: "sol", socle: 0, reglables: false },
      layout: { etageres: [{ y: 0.26, x0: 0, x1: 1 }, { y: 0.52, x0: 0, x1: 1 }, { y: 0.78, x0: 0, x1: 1 }], montants: [] },
      profil: [[0, 0], [1, 0], [1, 1], [0.62, 1]] },
    "table-basse": { nom: "Fabriquer une table basse", court: "Table basse", gen: "table", resume: "Quatre pieds, une ceinture, un plateau et une tablette pour ranger.", niveau: 2,
      params: { L: 1100, P: 600, H: 420, plateau: "cp18", double: false, pied: "sap70", tablette: true } },
    bureau: { nom: "Fabriquer un bureau", court: "Bureau", gen: "table", resume: "Un bureau solide, à ta largeur.", niveau: 2,
      params: { L: 1200, P: 600, H: 740, plateau: "cp18", double: false, pied: "sap45", tablette: false } },
    banc: { nom: "Fabriquer un banc", court: "Banc", gen: "table", resume: "Un banc d'entrée ou de table, avec une tablette à chaussures.", niveau: 1,
      params: { L: 1200, P: 350, H: 450, plateau: "pin18", double: false, pied: "sap45", tablette: true } },
    etabli: { nom: "Fabriquer un établi", court: "Établi", gen: "table", resume: "Un établi lourd : plateau double, pieds 70 × 70, tablette basse.", niveau: 2,
      params: { L: 1500, P: 700, H: 900, plateau: "cp18", double: true, pied: "sap70", tablette: true } },
    "bac-sur-mesure": { nom: "Fabriquer un bac potager sur mesure", court: "Bac potager", gen: "bac", resume: "Un bac surélevé à tes dimensions, avec la quantité de terre.", niveau: 1,
      params: { L: 1200, l: 800, H: 435, ajoure: false, geotextile: true } },
    composteur: { nom: "Fabriquer un composteur", court: "Composteur", gen: "bac", resume: "Un bac à planches espacées pour aérer le compost.", niveau: 1,
      params: { L: 1000, l: 1000, H: 900, ajoure: true, geotextile: false } },
    "abri-buches": { nom: "Fabriquer un abri à bûches", court: "Abri à bûches", gen: "abri", resume: "Un abri ventilé, toit en pente, plancher au-dessus du sol.", niveau: 2,
      params: { L: 1600, P: 700, H: 1500 } },
    poulailler: { nom: "Fabriquer un poulailler", court: "Poulailler", gen: "poulailler", resume: "Un poulailler surélevé avec nids, perchoirs, trappe et parc grillagé.", niveau: 2,
      params: { poules: 4, parc: true, parcL: 3000 } },
    carport: { nom: "Fabriquer un car-port en bois", court: "Car-port", gen: "carport", resume: "Un abri de voiture sur plots béton, toit à une pente.", niveau: 3,
      params: { L: 5000, l: 3000, H: 2200, pente: 8, couverture: "bac" } }
  };

  // ------------------------------------------------------------ calcul complet d'un projet
  // Des pièces retirées à la main emportent leur quincaillerie, leurs perçages et les étapes qui n'ont plus d'objet.
  function retirer(R, ret) {
    var partie = {}, avant = {};
    R.pieces.forEach(function (q) { avant[q.etape] = 1; if (ret[q.cle] && ret[q.cle].suppr) partie[q.cle] = q; });
    if (!Object.keys(partie).length) return;
    R.pieces = R.pieces.filter(function (q) { return !partie[q.cle] && !(q.avec && partie[q.avec]); });
    function oter(nom, n) { R.quinc.forEach(function (x) { if (nom.test ? nom.test(x.nom) : x.nom === nom) x.qte -= n; }); }
    (R.tiroirs || []).forEach(function (t) {
      var reste = R.pieces.filter(function (q) { return q.groupe === t[0]; });
      if (!reste.some(function (q) { return q.nom === "Côté de tiroir"; })) { oter("Coulisses de tiroir à billes " + t[1] + " mm (paire)", 1); oter(/^(Vis à bois 4 × 50|Cache-vis)/, 8); }
      if (!reste.some(function (q) { return q.nom === "Poignée"; })) oter(/^Poignées de tiroir/, 1);
    });
    Object.keys(partie).forEach(function (k) {
      ((R.avec || {})[k] || []).forEach(function (x) { oter(x[0], x[1]); });
      if (partie[k].nom === "Étagère réglable") oter(/^Taquets d'étagère/, 4);
    });
    R.quinc = R.quinc.filter(function (x) { return x.qte > 0; });
    if (R.ops) R.ops = R.ops.filter(function (o) { return !o.pour || !partie[o.pour]; });
    var apres = {}; R.pieces.forEach(function (q) { apres[q.etape] = 1; });
    R.etapes = R.etapes.filter(function (e) { return !avant[e.n] || apres[e.n]; });
  }
  // Ce qui sert à une étape : ses pièces, leurs cotes, leur place et la façon de les assembler. Si cela change, l'étape est à refaire
  // dans le chantier déjà commencé (mettreAJour, dans l'appli).
  function empreinte(R, n) {
    var l = R.pieces.filter(function (q) { return q.etape === n; }).map(function (q) {
      return JSON.stringify([q.nom, q.mat, q.pts, q.ep, q.o, q.u, q.v, R.assemblage ? R.assemblage.cle : ""], function (k, v) { return typeof v === "number" ? Math.round(v * 10) / 10 : v; });
    }).sort().join("|"), h = 5381;
    for (var i = 0; i < l.length; i++) h = (h * 33 ^ l.charCodeAt(i)) >>> 0;
    return l ? h.toString(36) + "." + l.length.toString(36) : "";
  }
  // Une cote hors limites : ce qui a été demandé et la limite appliquée, ou "" si elle passe.
  function limite(f, v) {
    if (v >= f.min && v <= f.max) return "";
    function dit(x) { return f.cm ? cm(x) : fmt(x) + (f.unite ? " " + f.unite : ""); }
    return f.nom.toLowerCase() + " " + dit(v) + " : " + (v < f.min ? "le minimum est " + dit(f.min) : "le maximum est " + dit(f.max));
  }
  // Reporte dans params ce qui a été dit dans le chat. Rend ce qui a vraiment été fait (une cote hors limites est ramenée à la limite, et c'est dit), ou null.
  function reporter(gen, params, r) {
    var fait = { limites: [] }, ok = false;
    Object.keys(r).forEach(function (k) {
      var f = (CHAMPS[gen] || []).filter(function (x) { return x.k === k; })[0]; if (!f) return;
      if (k === "mat" && f.choix && f.choix.indexOf(r.mat) < 0) return;
      params[k] = fait[k] = f.cm ? borne(r[k], f.min, f.max) : r[k]; ok = true;
      if (fait[k] !== r[k]) fait.limites.push(limite(f, r[k]));
    });
    return ok ? fait : null;
  }
  // Les pièces qui tiennent dans les chutes notées dans l'appli (Restes.kt) : une pièce par chute, la plus grande d'abord,
  // dans la plus petite chute qui suffit. Rend [{ g : le groupe de pièces, r : la chute, q : combien }]. La liste reçue n'est pas modifiée.
  function dansLesChutes(debit, chutes) {
    var marge = 4, trouve = [], l = chutes.map(function (r) { return { r: r, n: r.n }; });
    l.sort(function (a, b) { return a.r.l * (a.r.w || 1) - b.r.l * (b.r.w || 1); });
    debit.filter(function (g) { return !g.biais && (MAT[g.mat].type === "panneau" || MAT[g.mat].type === "barre"); }).sort(function (a, b) { return b.cotes[0] - a.cotes[0]; }).forEach(function (g) {
      var M = MAT[g.mat], c = g.cotes, pris = [];
      for (var i = 0; i < g.qte; i++) {
        var x = l.filter(function (x) {
          var r = x.r; if (r.matiere !== g.mat || x.n < 1) return false;
          if (M.type === "barre") return r.l >= c[0] + marge;
          return r.l >= c[0] + marge && r.w >= c[1] + marge || M.rot && r.l >= c[1] + marge && r.w >= c[0] + marge;
        })[0];
        if (!x) break;
        x.n--; var t = pris.filter(function (p) { return p.r === x.r; })[0];
        if (!t) { t = { g: g, r: x.r, q: 0 }; pris.push(t); trouve.push(t); } t.q++;
      }
    });
    return trouve;
  }
  // chutes : les restes à utiliser ; leurs pièces ne sont ni achetées, ni dans le plan de découpe (R.chutes, g.pris). Sans elles, tout est compté en neuf.
  function calculer(pr, chutes) {
    if (!numerotes(pr).every(function (x) { return x[0].id; })) pr = identifier(copie(pr));
    var R = GENERATEURS[pr.gen](pr);
    R.params = pr.params; R.gen = pr.gen;
    var ret = pr.retouches || {}, cles = clesDe(R.pieces);
    R.pieces.forEach(function (q, i) { q.cle = cles[i][1]; });
    retirer(R, ret);
    // « C'est réussi si » ne parle de portes (étape 5) ou de tiroirs (étape 4) que si le meuble en a encore.
    if (Array.isArray(R.controle)) R.controle = R.controle.filter(function (c) { return !c.n || R.pieces.some(function (q) { return q.etape === c.n; }); }).map(function (c) { return c.t || c; }).join(", ") + ".";
    R.pieces.forEach(function (q) { if (ret[q.cle]) retoucher(q, ret[q.cle]); });
    R.alertes = R.alertes.filter(function (a, i) { return R.alertes.indexOf(a) === i; });
    // Repères : une lettre par pièce identique (même matériau, mêmes cotes, même forme).
    var groupes = [], parCle = {};
    R.pieces.forEach(function (q) {
      var M = MAT[q.mat]; if (M.type === "beton" || M.type === "quinc") return;
      var c = cotes(q), cle = q.mat + "|" + c.join("x") + "|" + (q.biais ? q.pts.map(function (z) { return Math.round(z[0]) + "," + Math.round(z[1]); }).join(";") : "");
      var g = parCle[cle];
      if (!g) { g = parCle[cle] = { rep: lettre(groupes.length), noms: [], qte: 0, cotes: c, mat: q.mat, biais: q.biais, angles: q.biais ? anglesBouts(q) : null, chant: 0, pieces: [] }; groupes.push(g); }
      if (g.noms.indexOf(q.nom) < 0) g.noms.push(q.nom);
      g.qte++; g.chant += q.chant || 0; g.pieces.push(q); q.rep = g.rep;
    });
    R.debit = groupes;
    R.chutes = chutes && chutes.length ? dansLesChutes(groupes, chutes) : [];
    R.chutes.forEach(function (t) { t.g.pris = (t.g.pris || 0) + t.q; });
    function neuves(g) { return g.qte - (g.pris || 0); }
    // Assemblages et perçages (fabrication.js, chargé par les pages de projet).
    if (window.Fabrication) window.Fabrication.appliquer(R, pr);
    // Achats : panneaux calepinés, barres optimisées, couvertures, grillage.
    // R.bloquants : ce qui empêche de fabriquer. Une pièce qui ne rentre pas dans un panneau n'est jamais réduite en silence.
    var achats = [], plans = [], budget = 0; R.bloquants = [];
    function taille(g) { return fmt(g.cotes[0] / 10) + " × " + fmt(g.cotes[1] / 10) + " cm"; }
    var parMat = {};
    groupes.forEach(function (g) { if (neuves(g)) (parMat[g.mat] = parMat[g.mat] || []).push(g); });
    Object.keys(parMat).forEach(function (k) {
      var M = MAT[k], gs = parMat[k];
      if (M.type === "panneau") {
        var items = []; gs.forEach(function (g) { for (var i = 0; i < neuves(g); i++) items.push({ w: g.cotes[0], h: g.cotes[1], rep: g.rep }); });
        var c = calepiner(items, M);
        gs.forEach(function (g) {
          if (c.tropGrand.indexOf(g.rep) >= 0) R.bloquants.push("La pièce " + g.rep + " (" + g.noms.join(", ") + ") mesure " + taille(g) + " : elle ne rentre pas dans " + (k === "hdf3" ? "un panneau de fond de 3 mm" : "un panneau de " + M.court.toLowerCase()) + ", vendu en " + M.L / 10 + " × " + M.l / 10 + " cm" + (M.rot ? "" : ", dans le sens du bois") + ". Réduis cette cote, ou " + (k === "hdf3" ? "fais le meuble sans fond." : "choisis une matière vendue en plus grand : le mélaminé blanc va jusqu'à " + MAT.mela18.L / 10 + " × " + MAT.mela18.l / 10 + " cm."));
        });
        if (c.feuilles.length) achats.push({ nom: M.nom, qte: c.feuilles.length, unite: "panneau", note: M.L / 10 + " × " + M.l / 10 + " cm" + (c.marge ? "" : ", bords d'usine gardés : une pièce prend toute la longueur"), famille: "Panneaux" });
        budget += c.feuilles.length * M.prix;
        plans.push({ mat: k, feuilles: c.feuilles, marge: c.marge, M: M });
      } else if (M.type === "barre") {
        var ls = []; gs.forEach(function (g) { for (var i = 0; i < neuves(g); i++) ls.push({ l: g.cotes[0], rep: g.rep }); });
        var b = optimiserBarres(ls, M), parL = {}, plusLongue = Math.max.apply(null, M.longueurs);
        gs.forEach(function (g) { if (g.cotes[0] > plusLongue) R.alertes.push("La pièce " + g.rep + " (" + g.noms.join(", ") + ") mesure " + cm(g.cotes[0]) + ", plus que les barres courantes de " + M.court.toLowerCase() + " (" + m(plusLongue) + "). Demande-la sur commande, ou réduis la cote : une pièce qui porte ne se rallonge pas bout à bout."); });
        b.forEach(function (x) { parL[x.L] = (parL[x.L] || 0) + 1; budget += x.L / 1000 * M.prixM; });
        Object.keys(parL).sort(function (a, c) { return a - c; }).forEach(function (L) {
          achats.push({ nom: M.nom, qte: parL[L], unite: "barre", note: "de " + m(+L) + (b.some(function (x) { return x.sur && x.L === +L; }) ? " (sur commande)" : ""), famille: "Bois" });
        });
        plans.push({ mat: k, barres: b, M: M });
      } else if (M.type === "couverture") {
        var parLong = {};
        gs.forEach(function (g) { parLong[g.cotes[0]] = (parLong[g.cotes[0]] || 0) + g.qte; budget += g.qte * g.cotes[0] * M.utile / 1e6 * M.prixM2; });
        Object.keys(parLong).forEach(function (L) { achats.push({ nom: M.nom, qte: parLong[L], unite: "plaque", note: "de " + m(+L) + " de long", famille: "Couverture" }); });
      } else if (M.type === "plaque") {
        var nq = gs.reduce(function (t, g) { return t + g.qte; }, 0);
        achats.push({ nom: M.nom, qte: nq, unite: "plaque", famille: "Couverture" }); budget += nq * M.prix;
      } else if (M.type === "grille") {
        var s = 0; gs.forEach(function (g) { s += g.qte * g.cotes[0] * (g.cotes[1] + 300) / 1e6; });
        var nr = Math.ceil(s / M.rouleau);
        achats.push({ nom: M.nom, qte: nr, unite: "rouleau", note: fmt(s, 1) + " m² avec 30 cm enterrés", famille: "Couverture" }); budget += nr * M.prix;
      }
    });
    R.quinc.forEach(function (q) { achats.push({ nom: q.nom, qte: q.qte, unite: q.unite, note: q.note, famille: "Quincaillerie et finition" }); });
    // Le budget ne compte que ce qui a un prix indicatif (panneaux, bois, couverture) : pas la quincaillerie.
    R.alertes = R.bloquants.concat(R.alertes);
    R.achats = achats; R.plans = plans; R.budget = budget;
    return R;
  }

  // Calepinage d'un panneau en bandes (coupes droites de bout en bout, faciles à la scie ou en magasin).
  function calepiner(items, M) {
    // 5 mm de chaque côté pour dresser les bords ; si une pièce prend toute la longueur ou la largeur vendue, on garde ces bords.
    var auRas = items.some(function (it) { var a = Math.max(it.w, it.h), b = Math.min(it.w, it.h); return a <= M.L && b <= M.l && (a > M.L - 10 || b > M.l - 10); });
    var trait = 4, marge = auRas ? 0 : 5, SL = M.L - 2 * marge, Sl = M.l - 2 * marge, feuilles = [], tropGrand = [];
    items = items.map(function (it) {
      var w = it.w, h = it.h;
      if (w > SL && M.rot && w <= Sl && h <= SL) { var t = w; w = h; h = t; }
      return { w: w, h: h, rep: it.rep };
    });
    items.sort(function (a, b) { return b.h - a.h || b.w - a.w; });
    items.forEach(function (it) {
      if (it.w > SL || it.h > Sl) { if (tropGrand.indexOf(it.rep) < 0) tropGrand.push(it.rep); return; }
      for (var f = 0; f < feuilles.length; f++) {
        var F = feuilles[f];
        for (var b = 0; b < F.bandes.length; b++) {
          var B = F.bandes[b];
          if (it.h <= B.h && B.x + it.w <= SL) { F.pieces.push({ x: B.x, y: B.y, w: it.w, h: it.h, rep: it.rep }); B.x += it.w + trait; return; }
          if (M.rot && it.w <= B.h && B.x + it.h <= SL) { F.pieces.push({ x: B.x, y: B.y, w: it.h, h: it.w, rep: it.rep }); B.x += it.h + trait; return; }
        }
        if (F.y + it.h <= Sl) { F.bandes.push({ y: F.y, h: it.h, x: it.w + trait }); F.pieces.push({ x: 0, y: F.y, w: it.w, h: it.h, rep: it.rep }); F.y += it.h + trait; return; }
      }
      feuilles.push({ bandes: [{ y: 0, h: it.h, x: it.w + trait }], pieces: [{ x: 0, y: 0, w: it.w, h: it.h, rep: it.rep }], y: it.h + trait });
    });
    return { feuilles: feuilles, tropGrand: tropGrand, marge: marge };
  }
  // Les barres : la plus longue d'abord, puis on réduit chaque barre à la longueur vendue la plus courte qui suffit.
  function optimiserBarres(items, M) {
    var trait = 3, std = M.longueurs.slice().sort(function (a, b) { return a - b; }), max = std[std.length - 1], barres = [];
    items.sort(function (a, b) { return b.l - a.l; });
    items.forEach(function (it) {
      if (it.l > max) { barres.push({ L: Math.ceil(it.l / 100) * 100, coupes: [it], reste: 0, sur: true }); return; }
      for (var i = 0; i < barres.length; i++) {
        var b = barres[i]; if (b.sur) continue;
        if (b.reste >= it.l + trait) { b.coupes.push(it); b.reste -= it.l + trait; return; }
      }
      barres.push({ L: max, coupes: [it], reste: max - it.l });
    });
    barres.forEach(function (b) {
      if (b.sur) return;
      var u = b.coupes.reduce(function (t, c) { return t + c.l; }, 0) + trait * (b.coupes.length - 1);
      for (var i = 0; i < std.length; i++) if (std[i] >= u) { b.L = std[i]; break; }
      b.reste = b.L - u;
    });
    return barres;
  }

  // ------------------------------------------------------------ rendu au trait (notice), sans WebGL
  function hexRgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function vue(az, el) {
    var e = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)], d = fois(e, -1);
    var r = unit(pv(d, [0, 0, 1])), h = pv(r, d);
    return { e: e, r: r, h: h };
  }
  // Dessine les pièces dans un canevas : opts { etape, eclate, cotes, reperes, az, el }.
  function dessiner(cv, R, opts) {
    opts = opts || {};
    var css = cv.clientWidth || 340, ratio = opts.ratio || 0.78, S = opts.S || 2, W = Math.round(css * S), H = Math.round(css * ratio * S);
    cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d"), V = vue(opts.az == null ? -0.95 : opts.az, opts.el == null ? 0.5 : opts.el);
    var k = opts.eclate ? 1 : 0;
    var vis = R.pieces.filter(function (q) { return (opts.etape == null || q.etape <= opts.etape) && !(opts.eclate && q.grille); });
    // Les mailles ne changent pas quand on tourne : on les garde avec le calcul.
    R._m = R._m || {}; R._m[k] = R._m[k] || R.pieces.map(function (q) { return maille(q, fois(q.ex, k)); });
    var tous = R._m[k], mailles = vis.map(function (q) { return tous[R.pieces.indexOf(q)]; });
    // Cadrage : toujours sur l'ensemble (même cadre pour toutes les étapes).
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    tous.forEach(function (mm) { mm.B.concat(mm.T).forEach(function (P) { var x = ps(P, V.r), y = ps(P, V.h); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); });
    var marge = (opts.cotes ? 46 : 18) * S, sc = Math.min((W - 2 * marge) / (x1 - x0 || 1), (H - 2 * marge) / (y1 - y0 || 1));
    var ox = W / 2 - (x0 + x1) / 2 * sc, oy = H / 2 + (y0 + y1) / 2 * sc;
    if (opts.orbite) {   // on tourne autour du meuble : le cadre ne bouge pas (sphère qui l'entoure)
      var bb = R._bb || (R._bb = boiteEnglobante(R.pieces)), cc = [(bb[0][0] + bb[1][0]) / 2, (bb[0][1] + bb[1][1]) / 2, (bb[0][2] + bb[1][2]) / 2];
      var ray = Math.hypot(bb[1][0] - bb[0][0], bb[1][1] - bb[0][1], bb[1][2] - bb[0][2]) / 2 * (opts.eclate ? 1.45 : 1);
      sc = Math.min(W - 2 * marge, H - 2 * marge) / 2 / ray;
      ox = W / 2 - ps(cc, V.r) * sc; oy = H / 2 + ps(cc, V.h) * sc;
    }
    function proj(P) { return [ox + ps(P, V.r) * sc, oy - ps(P, V.h) * sc, ps(P, V.e)]; }
    var zb = new Float32Array(W * H).fill(-1e9), ids = new Int16Array(W * H).fill(-1), img = ctx.createImageData(W, H), px = img.data;
    var L = unit([-0.35, -0.75, 0.9]);
    mailles.forEach(function (mm, id) {
      var q = vis[id], M = MAT[q.mat], base = hexRgb(q.teinte || M.c), neuf = (opts.etape != null && q.etape === opts.etape && opts.etape > 0) || (opts.choix && q.cle === opts.choix);
      if (neuf) base = [Math.round(base[0] * 0.45 + 255 * 0.55), Math.round(base[1] * 0.45 + 201 * 0.55), Math.round(base[2] * 0.45 + 60 * 0.55)];
      mm.faces.forEach(function (f) {
        if (ps(f.n, V.e) <= 0.01) return;
        var lum = 0.66 + 0.34 * Math.max(0, ps(f.n, L)) + 0.08 * f.n[2], col = [Math.min(255, base[0] * lum), Math.min(255, base[1] * lum), Math.min(255, base[2] * lum)];
        f.tris.forEach(function (t) { tri(proj(t[0]), proj(t[1]), proj(t[2]), col, id, q.grille); });
      });
    });
    function tri(a, b, c, col, id, grille) {
      var area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(area) < 1e-6) return;
      var mnx = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), mxx = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
      var mny = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), mxy = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
      if (mnx > mxx || mny > mxy) return;
      // Fonctions d'arête linéaires : on avance d'un pixel en ajoutant un pas (pas de division par pixel).
      var inv = 1 / area, A0 = (b[1] - c[1]) * inv, B0 = (c[0] - b[0]) * inv, C0 = (b[0] * c[1] - b[1] * c[0]) * inv;
      var A1 = (c[1] - a[1]) * inv, B1 = (a[0] - c[0]) * inv, C1 = (c[0] * a[1] - c[1] * a[0]) * inv;
      var Az = A0 * (a[2] - c[2]) + A1 * (b[2] - c[2]), Bz = B0 * (a[2] - c[2]) + B1 * (b[2] - c[2]), Cz = c[2] + C0 * (a[2] - c[2]) + C1 * (b[2] - c[2]);
      var r0 = col[0], g0 = col[1], b0 = col[2], eps = -1e-6;
      for (var y = mny; y <= mxy; y++) {
        var Y = y + 0.5, X = mnx + 0.5, w0 = A0 * X + B0 * Y + C0, w1 = A1 * X + B1 * Y + C1, z = Az * X + Bz * Y + Cz, i = y * W + mnx;
        for (var x = mnx; x <= mxx; x++, w0 += A0, w1 += A1, z += Az, i++) {
          if (w0 < eps || w1 < eps || 1 - w0 - w1 < eps || z <= zb[i]) continue;
          if (grille && (x + y) % 9 !== 0 && (x - y + 9000) % 9 !== 0) continue;
          zb[i] = z; ids[i] = id; var j = i * 4; px[j] = r0; px[j + 1] = g0; px[j + 2] = b0; px[j + 3] = 255;
        }
      }
    }
    // Ombre douce au sol, puis l'image, puis les arêtes visibles.
    ctx.clearRect(0, 0, W, H);
    var bb = boiteEnglobante(R.pieces.filter(function (q) { return MAT[q.mat].type !== "beton"; })), bas = proj([(bb[0][0] + bb[1][0]) / 2, (bb[0][1] + bb[1][1]) / 2, Math.max(0, bb[0][2])]);
    var g = ctx.createRadialGradient(bas[0], bas[1], 0, bas[0], bas[1], (x1 - x0) * sc * 0.55);
    g.addColorStop(0, "rgba(22,24,43,.16)"); g.addColorStop(1, "rgba(22,24,43,0)");
    ctx.save(); ctx.translate(bas[0], bas[1]); ctx.scale(1, 0.3); ctx.translate(-bas[0], -bas[1]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bas[0], bas[1], (x1 - x0) * sc * 0.55, 0, 7); ctx.fill(); ctx.restore();
    var tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H; tmp.getContext("2d").putImageData(img, 0, 0);
    ctx.drawImage(tmp, 0, 0);
    cv._pick = { ids: ids, W: W, H: H, cles: vis.map(function (q) { return q.cle; }) };
    var tol = 1 + 0.6 / sc;   // mm : juste de quoi absorber l'arrondi des pixels
    ctx.strokeStyle = "rgba(22,24,43,.88)"; ctx.lineWidth = 1.6; ctx.lineCap = "round";
    ctx.beginPath();
    mailles.forEach(function (mm, id) {
      if (vis[id].grille) return;
      mm.aretes.forEach(function (ar) {
        var a = proj(ar[0]), b = proj(ar[1]), n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))), dedans = false;
        for (var s = 0; s <= n; s++) {
          var t = s / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
          var xi = Math.round(x - 0.5), yi = Math.round(y - 0.5), ok = xi >= 0 && yi >= 0 && xi < W && yi < H && z >= zb[yi * W + xi] - tol;
          if (ok && !dedans) { ctx.moveTo(x, y); dedans = true; } else if (ok) ctx.lineTo(x, y); else dedans = false;
        }
      });
    });
    ctx.stroke();
    // Repères : une pastille par lettre, au centre de la partie visible de la pièce la plus visible.
    if (opts.reperes) {
      var sx = new Float64Array(vis.length), sy = new Float64Array(vis.length), nb = new Float64Array(vis.length);
      for (var i = 0; i < W * H; i += 3) { var id = ids[i]; if (id >= 0) { sx[id] += i % W; sy[id] += Math.floor(i / W); nb[id]++; } }
      var meilleur = {};
      vis.forEach(function (q, id) { if (!q.rep || (opts.etape != null && opts.etape > 0 && q.etape !== opts.etape)) return; var b = meilleur[q.rep]; if (nb[id] > 25 && (!b || nb[id] > nb[b])) meilleur[q.rep] = id; });
      ctx.font = "700 " + 11 * S + "px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      Object.keys(meilleur).forEach(function (rep) {
        var id = meilleur[rep], x = sx[id] / nb[id], y = sy[id] / nb[id], r = 9 * S;
        ctx.fillStyle = "#16182B"; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillText(rep, x, y + 1);
      });
    }
    // Cotes d'ensemble.
    if (opts.cotes && !opts.eclate) {
      var d = R.dims, bx = boiteEnglobante(R.pieces.filter(function (q) { var t = MAT[q.mat].type; return t !== "beton" && t !== "quinc"; }));
      ctx.strokeStyle = "#474A5C"; ctx.fillStyle = "#16182B"; ctx.lineWidth = 1.4; ctx.font = "700 " + 11.5 * S + "px system-ui, sans-serif";
      cote(proj([bx[0][0], bx[0][1], bx[0][2]]), proj([bx[1][0], bx[0][1], bx[0][2]]), cm(bx[1][0] - bx[0][0]));
      cote(proj([bx[1][0], bx[0][1], bx[0][2]]), proj([bx[1][0], bx[1][1], bx[0][2]]), cm(bx[1][1] - bx[0][1]));
      cote(proj([bx[0][0], bx[0][1], bx[0][2]]), proj([bx[0][0], bx[0][1], bx[1][2]]), cm(bx[1][2] - bx[0][2]), true);
    }
    function cote(a, b, texte, gauche) {
      var cx = W / 2, cy = H / 2, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      var nx = -dy / l, ny = dx / l; if (nx * (mx - cx) + ny * (my - cy) < 0) { nx = -nx; ny = -ny; }
      var o = 16 * S, A = [a[0] + nx * o, a[1] + ny * o], B = [b[0] + nx * o, b[1] + ny * o];
      ctx.beginPath(); ctx.moveTo(a[0] + nx * 4 * S, a[1] + ny * 4 * S); ctx.lineTo(A[0] + nx * 3 * S, A[1] + ny * 3 * S);
      ctx.moveTo(b[0] + nx * 4 * S, b[1] + ny * 4 * S); ctx.lineTo(B[0] + nx * 3 * S, B[1] + ny * 3 * S); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
      [[A, B], [B, A]].forEach(function (pp) { var u = [(pp[1][0] - pp[0][0]) / l, (pp[1][1] - pp[0][1]) / l]; ctx.beginPath(); ctx.moveTo(pp[0][0], pp[0][1]); ctx.lineTo(pp[0][0] + u[0] * 7 * S - u[1] * 3 * S, pp[0][1] + u[1] * 7 * S + u[0] * 3 * S); ctx.lineTo(pp[0][0] + u[0] * 7 * S + u[1] * 3 * S, pp[0][1] + u[1] * 7 * S - u[0] * 3 * S); ctx.closePath(); ctx.fill(); });
      ctx.save(); ctx.translate((A[0] + B[0]) / 2 + nx * 9 * S, (A[1] + B[1]) / 2 + ny * 9 * S);
      var ang = Math.atan2(dy, dx); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
      ctx.rotate(ang); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 4; ctx.strokeStyle = "#FFF9EC"; ctx.strokeText(texte, 0, 0); ctx.fillText(texte, 0, 0); ctx.restore();
      ctx.strokeStyle = "#474A5C"; ctx.lineWidth = 1.4;
    }
  }
  function boiteEnglobante(pieces) {
    var a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    pieces.forEach(function (q) { var mm = maille(q); mm.B.concat(mm.T).forEach(function (P) { for (var k = 0; k < 3; k++) { a[k] = Math.min(a[k], P[k]); b[k] = Math.max(b[k], P[k]); } }); });
    return [a, b];
  }

  // ------------------------------------------------------------ le décor de la 3D réaliste
  // Pour se projeter : le meuble posé dans une pièce claire (parquet, murs peints, plinthes, fenêtre vitrée qui laisse
  // entrer le soleil, vue sur le jardin, tapis, plante, tableau, livres et objets posés sur le meuble)
  // ou dehors (pelouse, clôture, massifs, arbre, ciel). Les objets (« objet ») peuvent être enlevés ; les murs
  // et le sol (« fond ») ne comptent pas pour les ombres de contact ; les pièces « cache » ne servent qu'aux ombres
  // (plafond et mur de devant : la lumière n'entre que par la fenêtre).
  var DECOR_MAT = {
    parquet1: { c: "#B5895A", t: 4, rugo: 0.42 }, parquet2: { c: "#A87D50", t: 4, rugo: 0.42 }, parquet3: { c: "#C09466", t: 4, rugo: 0.42 }, sousparquet: { c: "#5A4734", t: 9 },
    mur: { c: "#ECE7DE", t: 12, rugo: 0.85 }, plinthe: { c: "#F6F4EF", t: 9, rugo: 0.4 }, vitre: { c: "#E6EEF3", t: 0, rugo: 0.04, alpha: 0.16 },
    cadre: { c: "#F7F6F2", t: 9, rugo: 0.35 }, appui: { c: "#F4F2EC", t: 9, rugo: 0.3 }, dehors: { c: "#FFFFFF", t: 15 }, ombre: { c: "#000000", t: 9 },
    tapis: { c: "#D6CBB6", t: 13 }, tapisbord: { c: "#B9A88C", t: 13 }, frange: { c: "#E4DCCB", t: 18 },
    pot: { c: "#B86A45", t: 17, rugo: 0.8 }, terre: { c: "#3E2E22", t: 9, rugo: 1 }, feuille: { c: "#3F6B33", t: 16, rugo: 0.45 }, tige: { c: "#5D7C3A", t: 9, rugo: 0.6 },
    vase: { c: "#EEEAE2", t: 14, rugo: 0.18 }, vase2: { c: "#9DAE9A", t: 14, rugo: 0.25 }, cadretab: { c: "#B38A5E", t: 4, rugo: 0.5 },
    toile1: { c: "#C9D6DC", t: 18 }, toile2: { c: "#8FA27A", t: 18 }, toile3: { c: "#D9BE85", t: 18 }, toile4: { c: "#6E8562", t: 18 }, passe: { c: "#F5F2EA", t: 9 },
    livre1: { c: "#7A3B2E", t: 18 }, livre2: { c: "#2F4858", t: 18 }, livre3: { c: "#C9A66B", t: 18 }, livre4: { c: "#4E6E58", t: 18 }, livre5: { c: "#8C8C88", t: 18 },
    livre6: { c: "#B5523B", t: 18 }, livre7: { c: "#33415C", t: 18 }, livre8: { c: "#D8CFC0", t: 18 }, pages: { c: "#F1EAD9", t: 9 },
    herbe1: { c: "#5A7A36", t: 11 }, herbe2: { c: "#789850", t: 9 }, herbe3: { c: "#64833F", t: 9 },
    paves1: { c: "#AAA49A", t: 8 }, paves2: { c: "#9D978C", t: 8 }, joint: { c: "#6B675F", t: 9 },
    cloture: { c: "#8E6C4B", t: 4 }, poteau: { c: "#7C5D40", t: 4 }, massif: { c: "#476832", t: 16, rugo: 0.6 }, massif2: { c: "#5C7E3A", t: 16, rugo: 0.6 },
    tronc: { c: "#6A5440", t: 9, rugo: 0.9 }
  };
  Object.keys(DECOR_MAT).forEach(function (k) { var d = DECOR_MAT[k]; MAT["d_" + k] = { nom: k, court: k, type: "decor", c: d.c, t: d.t, rugo: d.rugo, alpha: d.alpha }; });

  // ---- maillages lisses du décor (en mm) : chaque triangle porte ses normales, pour des formes rondes.
  function maillage(nom, mat, p, n, o) { var q = { nom: nom, mat: "d_" + mat, mesh: { p: p, n: n }, ex: [0, 0, 0], etape: 1 }; for (var k in (o || {})) q[k] = o[k]; return q; }
  function grilleMesh(nom, mat, nu, nv, P, o) {   // surface P(i/nu, j/nv) -> [x, y, z] ; normales par différences
    var p = [], n = [], pts = [], nor = [];
    for (var i = 0; i <= nu; i++) { pts.push([]); for (var j = 0; j <= nv; j++) pts[i].push(P(i / nu, j / nv)); }
    for (i = 0; i <= nu; i++) { nor.push([]); for (j = 0; j <= nv; j++) {
      var a = pts[Math.min(nu, i + 1)][j], b = pts[Math.max(0, i - 1)][j], c = pts[i][Math.min(nv, j + 1)], d = pts[i][Math.max(0, j - 1)];
      nor[i].push(unit(pv(sous(a, b), sous(c, d))));
    } }
    function som(i, j) { p.push(pts[i][j][0], pts[i][j][1], pts[i][j][2]); n.push(nor[i][j][0], nor[i][j][1], nor[i][j][2]); }
    for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) { som(i, j); som(i + 1, j); som(i + 1, j + 1); som(i, j); som(i + 1, j + 1); som(i, j + 1); }
    return maillage(nom, mat, p, n, o);
  }
  // Un objet tourné (pot, vase) : profil [[rayon, hauteur]...] de bas en haut, autour de l'axe vertical passant par c.
  function tourne(nom, mat, c, profil, o) {
    var lon = [0]; for (var i = 1; i < profil.length; i++) lon.push(lon[i - 1] + Math.hypot(profil[i][0] - profil[i - 1][0], profil[i][1] - profil[i - 1][1]));
    function sur(s) { var L = s * lon[lon.length - 1], k = 1; while (k < profil.length - 1 && lon[k] < L) k++; var t = (L - lon[k - 1]) / ((lon[k] - lon[k - 1]) || 1); return [profil[k - 1][0] + (profil[k][0] - profil[k - 1][0]) * t, profil[k - 1][1] + (profil[k][1] - profil[k - 1][1]) * t]; }
    return grilleMesh(nom, mat, 28, Math.max(8, profil.length * 3), function (a, s) { var rz = sur(s), an = a * 2 * Math.PI; return [c[0] + rz[0] * Math.cos(an), c[1] + rz[0] * Math.sin(an), c[2] + rz[1]]; }, o);
  }
  // Une boule irrégulière (massif, feuillage) : rayons rx, ry, rz, bosses selon g.
  function boule(nom, mat, c, r, g, o) {
    return grilleMesh(nom, mat, 18, 10, function (a, b) {
      var th = a * 2 * Math.PI, ph = b * Math.PI, k = 1 + 0.09 * Math.sin(th * 3 + g) * Math.sin(ph * 4 + g * 1.7) + 0.05 * Math.sin(th * 7 + g * 2.3);
      if (b === 0 || b === 1) k = 1;
      return [c[0] + r[0] * k * Math.sin(ph) * Math.cos(th), c[1] + r[1] * k * Math.sin(ph) * Math.sin(th), c[2] - r[2] * k * Math.cos(ph)];
    }, o);
  }
  // Une feuille : de la base b, dans la direction d (montante), largeur l, qui retombe en arc et se creuse au milieu.
  function feuille(b, d, Lf, l, retombe, o, vrille) {
    d = unit(d); var cote = unit(pv(d, [0, 0, 1])); if (!isFinite(cote[0]) || Math.hypot(cote[0], cote[1], cote[2]) < 0.5) cote = [1, 0, 0];
    var haut = unit(pv(cote, d)), cv = Math.cos(vrille || 0), sv = Math.sin(vrille || 0);
    var c2 = plus(fois(cote, cv), fois(haut, sv)); haut = plus(fois(haut, cv), fois(cote, -sv)); cote = c2;   // la feuille penche sur sa nervure
    return grilleMesh("feuille", "feuille", 8, 4, function (s, t) {
      var w = Math.sin(Math.PI * Math.pow(s, 0.75)) * l / 2 * (t * 2 - 1), x = s * Lf;
      var chute = -retombe * s * s * Lf, creux = 0.12 * l * (t * 2 - 1) * (t * 2 - 1);
      return [b[0] + d[0] * x + cote[0] * w + haut[0] * (chute + creux) + 0 * d[0], b[1] + d[1] * x + cote[1] * w + haut[1] * (chute + creux), b[2] + d[2] * x + cote[2] * w + haut[2] * (chute + creux) - retombe * 0.4 * s * s * Lf];
    }, o);
  }
  function tige(A, B, r, o) {
    var d = unit(sous(B, A)), e1 = unit(pv(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), e2 = pv(d, e1), L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
    return grilleMesh("tige", "tige", 6, 1, function (a, s) { var an = a * 2 * Math.PI; return plus(plus(A, fois(d, s * L)), plus(fois(e1, r * Math.cos(an)), fois(e2, r * Math.sin(an)))); }, o);
  }
  // Une plante en pot, posée en c (centre du fond du pot), de hauteur totale h environ.
  function plante(c, h, g, o, P) {
    var rp = h * 0.16, hp = h * 0.3, hasard = (function () { var s = g * 9301 + 49297; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    P.push(tourne("pot", "pot", c, [[0, 0], [rp * 0.78, 0], [rp * 0.86, hp * 0.08], [rp, hp * 0.9], [rp * 1.08, hp * 0.92], [rp * 1.08, hp], [rp * 0.95, hp], [rp * 0.93, hp * 0.93]], o));
    P.push(tourne("terre", "terre", c, [[0, hp * 0.88], [rp * 0.93, hp * 0.88]], o));
    var nf = 10 + Math.floor(hasard() * 5);
    for (var i = 0; i < nf; i++) {
      var an = i / nf * 2 * Math.PI * 1.618 + hasard() * 0.6, mont = 0.6 + hasard() * 0.8, ls = h * (0.2 + hasard() * 0.32);
      var base = [c[0] + Math.cos(an) * rp * 0.2, c[1] + Math.sin(an) * rp * 0.2, c[2] + hp * 0.88];
      var dir = [Math.cos(an) * Math.cos(mont), Math.sin(an) * Math.cos(mont), Math.sin(mont)], bout = plus(base, fois(dir, ls));
      P.push(tige(base, bout, Math.max(2.5, h * 0.006), o));
      var lf = h * (0.3 + hasard() * 0.14);
      P.push(feuille(bout, [dir[0], dir[1], dir[2] * 0.5 + 0.15], lf, lf * 0.7, 0.3 + hasard() * 0.3, o, (hasard() - 0.5) * 1.6));
    }
  }
  function vase(c, h, mat, o, P) {
    var r = h * 0.3;
    P.push(tourne("vase", mat, c, [[0, 0], [r * 0.7, 0], [r * 0.95, h * 0.18], [r, h * 0.45], [r * 0.7, h * 0.78], [r * 0.42, h * 0.92], [r * 0.48, h], [r * 0.38, h], [r * 0.36, h * 0.9]], o));
  }
  // Livres debout, du point a vers +x, au fond de la tablette (dos vers l'avant, -y), sur une largeur l.
  function livres(a, l, hmax, pmax, g, o, P) {
    var hs = (function () { var s = g * 7919 + 13; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    var x = a[0], fin = a[0] + l;
    while (x < fin - 18) {
      var ep = 16 + Math.floor(hs() * 26), h = Math.min(hmax, 170 + hs() * 90), p = Math.min(pmax, 120 + hs() * 50);
      if (x + ep > fin) break;
      var m = "livre" + (1 + Math.floor(hs() * 8));
      P.push(boite("livre", "d_" + m, [x, a[1] - p, a[2]], [ep, p, h], o));
      P.push(boite("pages", "d_pages", [x + 2, a[1] - p - 1, a[2] + 3], [ep - 4, 1, h - 6], o));
      x += ep + (hs() < 0.15 ? 1 : 0);
    }
    return x;
  }

  // Les surfaces horizontales du meuble où poser des objets : dessus et tablettes, avec la hauteur libre au-dessus.
  function surfacesLibres(R) {
    var solides = R.pieces.filter(function (q) { var t = MAT[q.mat].type; return t !== "quinc" && t !== "beton" && t !== "grille"; });
    var boites = solides.map(function (q) { var mm = maille(q), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; mm.B.concat(mm.T).forEach(function (P) { for (var k = 0; k < 3; k++) { a[k] = Math.min(a[k], P[k]); b[k] = Math.max(b[k], P[k]); } }); return [a, b]; });
    var res = [];
    solides.forEach(function (q, i) {
      if (MAT[q.mat].type !== "panneau" || Math.abs(q.w[2]) < 0.99 || /tiroir|socle|plinthe|fond|porte|abattant|façade/i.test(q.nom)) return;
      var bx = boites[i], top = bx[1][2], libre = 1e9;
      if (bx[1][0] - bx[0][0] < 180 || bx[1][1] - bx[0][1] < 130) return;
      boites.forEach(function (o, j) {
        if (j === i || o[0][2] < top - 1) return;
        if (o[1][0] <= bx[0][0] + 6 || o[0][0] >= bx[1][0] - 6 || o[1][1] <= bx[0][1] + 6 || o[0][1] >= bx[1][1] - 6) return;
        libre = Math.min(libre, o[0][2] - top);
      });
      // Les séparations qui coupent la tablette : on garde le plus large morceau libre.
      var coupes = [bx[0][0], bx[1][0]];
      boites.forEach(function (o, j) { if (j !== i && o[0][2] <= top + 5 && o[1][2] > top + 60 && o[0][0] > bx[0][0] && o[1][0] < bx[1][0] && o[1][1] > bx[0][1] + 20 && o[0][1] < bx[1][1] - 20) coupes.push(o[0][0], o[1][0]); });
      coupes.sort(function (a, b) { return a - b; });
      for (var k = 0; k + 1 < coupes.length; k += 2) {
        var x0 = coupes[k], x1 = coupes[k + 1];
        if (x1 - x0 >= 180 && libre >= 150) res.push({ x0: x0, x1: x1, y0: bx[0][1], y1: bx[1][1], z: top, libre: libre });
      }
    });
    return res;
  }

  function decors(R) {
    var bb = boiteEnglobante(R.pieces.filter(function (q) { var t = MAT[q.mat].type; return t !== "quinc" && t !== "beton"; }));
    var x0 = bb[0][0], y0 = bb[0][1], x1 = bb[1][0], y1 = bb[1][1], z0 = bb[0][2], z1 = bb[1][2];
    var hasard = (function () { var g = 7; return function () { g = (g * 16807) % 2147483647; return g / 2147483647; }; })();
    function bt(mat, mn, dim, o) { var q = boite("décor", "d_" + mat, mn, dim); for (var k in (o || {})) q[k] = o[k]; return q; }
    var res = [], m = function (v) { return v / 1000; };
    // ---- Une pièce.
    var mural = R.params && R.params.pose === "mur", libre = R.gen === "table";
    var zf = mural ? Math.min(z0 - 900, -900) : Math.min(0, z0), yb = libre ? y1 + 700 : y1 + 2, xr0 = x0 - 1700, xr1 = x1 + 1000, yf = yb - 4000, Hm = Math.max(2500, z1 - zf + 450);
    var P = [], F = { fond: true };
    var dos = { plan: [0, -1, 0, yb / 1000], fond: true }, droit = { plan: [-1, 0, 0, xr1 / 1000], fond: true };
    P.push(bt("mur", [xr0 - 100, yb, zf], [xr1 - xr0 + 200, 100, Hm], dos));
    P.push(bt("plinthe", [xr0, yb - 12, zf], [xr1 - xr0, 12, 80], dos));
    // Mur de droite percé d'une fenêtre, avec tableau (épaisseur du mur), appui, cadre à deux vantaux et vitrage.
    var w0 = (yf + yb) / 2 + 250, w1 = w0 + 1200, za = zf + 900, zh = zf + 2150;
    P.push(bt("mur", [xr1, yf - 100, zf], [200, w0 - yf + 100, Hm], droit));
    P.push(bt("mur", [xr1, w1, zf], [200, yb + 100 - w1, Hm], droit));
    P.push(bt("mur", [xr1, w0, zf], [200, w1 - w0, za - zf], droit));
    P.push(bt("mur", [xr1, w0, zh], [200, w1 - w0, zf + Hm - zh], droit));
    P.push(bt("plinthe", [xr1 - 12, yf, zf], [12, yb - yf, 80], droit));
    P.push(bt("appui", [xr1 - 40, w0 - 40, za - 22], [140, w1 - w0 + 80, 22], droit));
    P.push(bt("vitre", [xr1 + 125, w0 + 40, za + 40], [6, w1 - w0 - 80, zh - za - 80], { plan: droit.plan, fond: true, ombre: false }));
    [[w0, za, 55, zh - za], [w1 - 55, za, 55, zh - za], [w0, za, w1 - w0, 55], [w0, zh - 55, w1 - w0, 55], [(w0 + w1) / 2 - 30, za, 60, zh - za]].forEach(function (c) {
      P.push(bt("cadre", [xr1 + 100, c[0], c[1]], [65, c[2], c[3]], droit));
    });
    // La vue du dehors, derrière la vitre (lumineuse, ne porte pas d'ombre).
    P.push(bt("dehors", [xr1 + 900, w0 - 1500, za - 700], [20, w1 - w0 + 3000, Math.min(zh - za + 1300, zf + Hm - 30 - (za - 700))], { plans: [droit.plan, [0, 0, -1, (zf + Hm) / 1000]], fond: true, ombre: false }));
    // Pour les ombres seulement : plafond et mur de devant ; la lumière du soleil n'entre que par la fenêtre.
    P.push(bt("ombre", [xr0 - 200, yf - 200, zf + Hm], [xr1 - xr0 + 600, yb - yf + 400, 100], { cache: true, fond: true }));
    P.push(bt("ombre", [xr0 - 200, yf - 200, zf], [xr1 - xr0 + 600, 100, Hm], { cache: true, fond: true }));
    // Parquet : lames de 18 cm sur 1,20 à 1,80 m, décalées d'une rangée à l'autre, sur une sous-couche sombre (les joints).
    P.push(bt("sousparquet", [xr0, yf, zf - 14], [xr1 - xr0, yb - yf, 1], F));
    for (var y = yb, rang = 0; y > yf; y -= 182, rang++) {
      for (var x = xr0 - Math.floor(hasard() * 1200); x < xr1; ) {
        var lg = 1200 + Math.floor(hasard() * 4) * 200, a = Math.max(xr0, x), b = Math.min(xr1, x + lg);
        if (b - a >= 20) P.push(bt(["parquet1", "parquet2", "parquet3"][Math.floor(hasard() * 3)], [a, Math.max(yf, y - 180), zf - 12], [b - a, Math.min(180, y - yf), 12], F));
        x += lg + 2;
      }
    }
    // Tapis : sous une table, ou devant le meuble ; bordure, champ tissé et franges.
    var O = { objet: true }, OT = { objet: true, fond: true };
    var tx0 = libre ? x0 - 450 : (x0 + x1) / 2 - 800, tx1 = libre ? x1 + 450 : (x0 + x1) / 2 + 800, ty0 = libre ? y0 - 500 : y0 - 1750, ty1 = libre ? y1 + 500 : y0 - 650;
    if (!mural || true) {
      P.push(bt("tapisbord", [tx0, ty0, zf], [tx1 - tx0, ty1 - ty0, 7], OT));
      P.push(bt("tapis", [tx0 + 90, ty0 + 90, zf + 1], [tx1 - tx0 - 180, ty1 - ty0 - 180, 7], OT));
      P.push(bt("tapisbord", [tx0 + 150, ty0 + 150, zf + 2], [tx1 - tx0 - 300, 18, 7], OT)); P.push(bt("tapisbord", [tx0 + 150, ty1 - 168, zf + 2], [tx1 - tx0 - 300, 18, 7], OT));
      P.push(bt("tapisbord", [tx0 + 150, ty0 + 150, zf + 2], [18, ty1 - ty0 - 300, 7], OT)); P.push(bt("tapisbord", [tx1 - 168, ty0 + 150, zf + 2], [18, ty1 - ty0 - 300, 7], OT));
      for (var fx = tx0; fx < tx1 - 10; fx += 22) { P.push(bt("frange", [fx, ty0 - 60, zf], [8, 60, 3], OT)); P.push(bt("frange", [fx, ty1, zf], [8, 60, 3], OT)); }
    }
    // Une grande plante dans l'angle, près de la fenêtre ; un tableau au mur, à gauche du meuble.
    plante([xr1 - 380, yb - 380, zf], 1250, 3, O, P);
    var tw = 620, th = 470, tcx = Math.max(xr0 + 450, x0 - 700), tcz = zf + 1550;
    if (tcx + tw / 2 > x0 - 150) tcx = x0 - 150 - tw / 2;
    if (!mural && !libre && z1 - zf < 1150 && x1 - x0 > 700) { tcx = (x0 + x1) / 2 - (x1 - x0) * 0.12; tcz = Math.max(z1 + 330 + th / 2, zf + 1450); }
    if (tcx - tw / 2 > xr0 + 50) {
      var ty = yb - 28, cx0 = tcx - tw / 2, cz0 = tcz - th / 2;
      [[cx0, cz0, tw, 32], [cx0, cz0 + th - 32, tw, 32], [cx0, cz0, 32, th], [cx0 + tw - 32, cz0, 32, th]].forEach(function (c) { P.push(bt("cadretab", [c[0], ty, c[1]], [c[2], 28, c[3]], O)); });
      P.push(bt("passe", [cx0 + 32, ty + 8, cz0 + 32], [tw - 64, 12, th - 64], O));
      var ix0 = cx0 + 75, iz0 = cz0 + 75, iw = tw - 150, ih = th - 150;
      P.push(bt("toile1", [ix0, ty + 6, iz0 + ih * 0.45], [iw, 4, ih * 0.55], O));
      P.push(prisme("toile", "d_toile2", [[0, 0], [iw, 0], [iw, ih * 0.52], [iw * 0.7, ih * 0.62], [iw * 0.38, ih * 0.5], [0, ih * 0.58]], 4, [ix0, ty + 5, iz0], [1, 0, 0], [0, 0, 1], O));
      P.push(prisme("toile", "d_toile3", [[0, 0], [iw, 0], [iw, ih * 0.22], [iw * 0.55, ih * 0.34], [0, ih * 0.26]], 4, [ix0, ty + 4, iz0], [1, 0, 0], [0, 0, 1], O));
      P.push(prisme("toile", "d_toile4", [[iw * 0.62, ih * 0.5], [iw * 0.66, ih * 0.5], [iw * 0.66, ih * 0.62], [iw * 0.7, ih * 0.78], [iw * 0.64, ih * 0.86], [iw * 0.58, ih * 0.76]], 4, [ix0, ty + 3, iz0], [1, 0, 0], [0, 0, 1], O));
    }
    // Des objets posés sur le meuble : livres, vases, petite plante, selon la place sous chaque tablette.
    if (R.gen === "meuble" || R.gen === "table") {
      var OM = { objet: true, meuble: true };
      surfacesLibres(R).forEach(function (s, i) {
        var l = s.x1 - s.x0, p = s.y1 - s.y0, h = Math.min(s.libre, 600), ouvert = s.libre > 5000;
        if (ouvert && s.z - zf > 1550) return;
        var genre = ouvert ? (l > 700 ? "dessus" : "vase") : ["livres", "vase", "livres", "plante", "livres", "rien"][i % 6];
        if (genre === "plante" && (h < 230 || p < 170)) genre = "livres";
        if (genre === "livres" && h < 180) genre = h >= 140 ? "vase" : "rien";
        var arr = s.y1 - 15, mx = (s.x0 + s.x1) / 2, my = (s.y0 + s.y1) / 2;
        if (genre === "livres") { var xf = livres([s.x0 + 20, arr, s.z], Math.min(l - 40, l * (0.45 + 0.3 * ((i * 37) % 10) / 10)), h - 22, p - 30, i + 2, OM, P); if (s.x1 - xf > 130 && h > 150) vase([xf + 70, my + 10, s.z], Math.min(h - 25, 150), "vase2", OM, P); }
        else if (genre === "vase") vase([mx, my, s.z], Math.min(h - 25, ouvert ? 260 : 190), "vase", OM, P);
        else if (genre === "plante") plante([mx, my, s.z], Math.min(h - 20, 320), i + 5, OM, P);
        else if (genre === "dessus") {
          plante([s.x1 - Math.min(180, l * 0.15), my, s.z], 380, 11, OM, P);
          vase([s.x0 + Math.min(160, l * 0.14), my + 20, s.z], 240, "vase", OM, P);
          livres([s.x0 + l * 0.38, my - 80, s.z], 0, 0, 0, 1, OM, P);
          P.push(bt("livre7", [s.x0 + l * 0.38, my - 110, s.z], [230, 160, 28], OM));
          P.push(bt("livre3", [s.x0 + l * 0.38 + 12, my - 100, s.z + 28], [200, 150, 24], OM));
        }
      });
    }
    var fen = { p: [m(xr1 + 60), m((w0 + w1) / 2), m((za + zh) / 2)], n: [-1, 0, 0], a: m(w1 - w0) * m(zh - za) * 1.4, c: [2.6, 2.5, 2.3] };
    res.push({ nom: "piece", titre: "Dans une pièce", pieces: P, soleil: [0.95, -0.45, 0.8], fond: [0.93, 0.91, 0.88],
      soleilC: [2.4, 2.2, 1.9], cielH: [0.66, 0.65, 0.62], cielB: [0.56, 0.48, 0.39], expo: 1.0, fenetre: fen,
      zone: [[m(xr0 - 300), m(yf - 300), m(zf - 50)], [m(xr1 + 300), m(yb + 200), m(zf + Hm + 150)]], solZ: m(zf), murY: m(yb) });
    // ---- Dehors.
    var J = [], g0 = x0 - 9000, g1 = x1 + 9000, h0 = y0 - 9000, h1 = y1 + 9000;
    J.push(bt("herbe1", [g0, h0, -20], [g1 - g0, h1 - h0, 20], F));   // une seule pelouse : le grain de la matière fait les nuances
    if (R.gen === "carport") {   // une allée pavée sous le car-port
      J.push(bt("joint", [x0 - 400, y0 - 2500, 0], [x1 - x0 + 800, y1 - y0 + 2900, 2], F));
      for (var px = x0 - 400; px < x1 + 400; px += 404) for (var py = y0 - 2500; py < y1 + 400; py += 204)
        J.push(bt(hasard() < 0.5 ? "paves1" : "paves2", [px, py, 2], [Math.min(400, x1 + 400 - px), Math.min(200, y1 + 400 - py), 40], F));
    }
    var yc = y1 + 1800, cl = { plan: [0, -1, 0, yc / 1000] };
    for (var cx = g0 + 3000; cx < g1 - 3000; cx += 150) J.push(bt("cloture", [cx, yc, 0], [140, 22, 1800], cl));
    for (cx = g0 + 3000; cx < g1 - 3000; cx += 1800) J.push(bt("poteau", [cx, yc + 22, 0], [90, 90, 1850], cl));
    // Massifs le long de la clôture, et un arbre au fond à gauche.
    for (var k = 0; k < 7; k++) {
      var bxm = x0 - 3800 + k * ((x1 - x0) + 7600) / 6 + (hasard() - 0.5) * 500, r0 = 450 + hasard() * 350;
      if (bxm > x0 - 600 && bxm < x1 + 600) continue;
      J.push(boule("massif", k % 2 ? "massif" : "massif2", [bxm, yc - r0 * 0.9, r0 * 0.75], [r0, r0 * 0.8, r0 * 0.85], k * 1.3, { objet: true }));
    }
    var ax = x0 - 3200, ay = yc + 1500;
    J.push(tige([ax, ay, 0], [ax + 80, ay, 2600], 130, { objet: true }));
    J[J.length - 1].mat = "d_tronc";
    [[0, 0, 3300, 1500], [-700, 200, 2900, 1000], [650, -150, 3000, 1100], [100, 300, 4000, 1000]].forEach(function (b, i) {
      J.push(boule("feuillage", i % 2 ? "massif" : "massif2", [ax + b[0], ay + b[1], b[2]], [b[3], b[3] * 0.9, b[3] * 0.8], i * 2.1, { objet: true }));
    });
    res.push({ nom: "jardin", titre: "Dehors", pieces: J, soleil: [-0.45, -0.75, 1.5], fond: [0.86, 0.90, 0.94],
      soleilC: [1.75, 1.66, 1.5], cielH: [0.68, 0.77, 0.92], cielB: [0.40, 0.44, 0.30], expo: 0.95,
      zone: [[m(x0 - 4500), m(y0 - 3500), m(-100)], [m(x1 + 3500), m(yc + 2500), m(Math.max(z1, 2000) + 600)]], solZ: 0,
      brume: [14, 40, 0.8], brumeC: [0.86, 0.90, 0.94], degrade: ["to bottom", "#8DB6E2", "#CFE0EE 55%", "#E8EEF2"] });
    var exterieur = ["bac", "abri", "poulailler", "carport"].indexOf(R.gen) >= 0;
    return { liste: res, defaut: exterieur ? "jardin" : "piece" };
  }

  // ------------------------------------------------------------ modèle pour la visionneuse 3D (en mètres)
  // Étapes 1 à 7 : le montage ; 99 : fini ; 100 : vue éclatée.
  function modele3D(R, opts) {
    opts = opts || {};
    var groupes = {}, matieres = [], index = {};
    var numero = -1;
    function groupe(q, etape, fin) {
      var M = MAT[q.mat], teinte = q.teinte || M.c, im = q.mat + teinte, cle = numero + "|" + etape + "|" + fin;
      if (index[im] == null) { index[im] = matieres.length; var c = hexRgb(teinte); matieres.push([c[0] / 255, c[1] / 255, c[2] / 255, M.metal || 0, M.rugo != null ? M.rugo : M.metal ? 0.4 : (M.t === 9 ? 0.55 : 0.7), q.teinte && M.t === 9 ? 0 : M.t || 0, M.alpha != null ? M.alpha : 1]); }
      var gq = groupes[cle] || (groupes[cle] = { f: [], n: [], lf: [], etape: etape, fin: fin, matiere: index[im], piece: numero, decor: q.decor, plan: q.plan, ombre: q.ombre,
        cache: q.cache, objet: q.objet, fond: q.fond, plans: q.plans });
      // Portes et tiroirs du meuble fini : de quoi les ouvrir dans la 3D (charnière en mètres, ou glissement).
      if (fin === 99 && q.ouvre) gq.ouvre = { o: [q.ouvre.o[0] / 1000, q.ouvre.o[1] / 1000, q.ouvre.o[2] / 1000], a: q.ouvre.a, ang: q.ouvre.ang };
      if (fin === 99 && q.glisse) gq.glisse = { dx: (q.glisse.dx || 0) / 1000, dy: (q.glisse.dy || 0) / 1000 };
      return gq;
    }
    function ajouter(q, d, etape, fin) {
      var g = groupe(q, etape, fin);
      if (q.mesh) {   // maillage lisse du décor : positions et normales déjà prêtes (mm)
        for (var i = 0; i < q.mesh.p.length; i += 3) {
          g.f.push(q.mesh.p[i] / 1000, q.mesh.p[i + 1] / 1000, q.mesh.p[i + 2] / 1000);
          g.n.push(Math.round(q.mesh.n[i] * 127), Math.round(q.mesh.n[i + 1] * 127), Math.round(q.mesh.n[i + 2] * 127));
          g.lf.push(q.mesh.p[i] / 1000, q.mesh.p[i + 1] / 1000, q.mesh.p[i + 2] / 1000);
        }
        return;
      }
      var mm = maille(q, d), c = cotes(q);
      // Le fil du bois suit la plus grande dimension de la pièce.
      var axes = [[q.u, 0], [q.v, 1], [q.w, 2]], ext = [0, 0, 0];
      q.pts.forEach(function (z) { ext[0] = Math.max(ext[0], Math.abs(z[0])); ext[1] = Math.max(ext[1], Math.abs(z[1])); }); ext[2] = q.ep;
      var lon = ext[0] >= ext[1] && ext[0] >= ext[2] ? q.u : ext[1] >= ext[2] ? q.v : q.w, a2 = lon === q.w ? q.u : q.w, a3 = pv(lon, a2);
      var ctr = mm.B[0];
      mm.faces.forEach(function (f) {
        f.tris.forEach(function (t) {
          t.forEach(function (P) {
            g.f.push(P[0] / 1000, P[1] / 1000, P[2] / 1000);
            g.n.push(Math.round(f.n[0] * 127), Math.round(f.n[1] * 127), Math.round(f.n[2] * 127));
            var r = sous(P, ctr); g.lf.push(ps(r, lon) / 1000, ps(r, a2) / 1000 + 0.031, ps(r, a3) / 1000 + 0.017);
          });
        });
      });
    }
    function fils(q, d, etape, fin) {   // le grillage en fils fins tous les 5 cm
      var l = q.pts[1][0], h = q.pts[2][1], pas = 50;
      for (var x = 0; x <= l; x += pas) fil(q, d, [x, 0], [x, h], etape, fin);
      for (var y = 0; y <= h; y += pas) fil(q, d, [0, y], [l, y], etape, fin);
    }
    function fil(q, d, a, b, etape, fin) {
      var A = plus(plus(q.o, plus(fois(q.u, a[0]), fois(q.v, a[1]))), d), B = plus(plus(q.o, plus(fois(q.u, b[0]), fois(q.v, b[1]))), d);
      var p2 = { nom: "fil", mat: q.mat, pts: [[0, -1], [Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), -1], [Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), 1], [0, 1]], ep: 2 };
      var u = unit(sous(B, A)), v = Math.abs(u[2]) > 0.9 ? q.u : [0, 0, 1], w = pv(u, v);
      p2.o = sous(A, fois(w, 1)); p2.u = u; p2.v = v; p2.w = w; p2.tri = trianguler(p2.pts);
      ajouter(p2, [0, 0, 0], etape, fin);
    }
    R.pieces.forEach(function (q, iq) {
      numero = iq;
      var pose = function (d, e, f) { if (q.grille) fils(q, d, e, f); else ajouter(q, d, e, f); };
      pose([0, 0, 0], q.etape, 99);
      pose(q.ex, 100, 100);
    });
    var dc = opts.decors ? decors(R) : null;
    if (dc) dc.liste.forEach(function (d) {
      d.pieces.forEach(function (q) {
        q.decor = d.nom; numero = "d|" + d.nom + "|" + q.mat + "|" + (q.plan ? q.plan.join() : "") + (q.plans ? q.plans.join("/") : "") + "|" + !!q.cache + !!q.objet + !!q.meuble + (q.ombre === false);
        if (q.meuble) ajouter(q, [0, 0, 0], 99, 99);   // posé sur le meuble : seulement quand il est fini
        else ajouter(q, [0, 0, 0], 0, 100);   // visible à toutes les étapes, et en vue éclatée
      });
    });
    var gr = [], mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    Object.keys(groupes).forEach(function (k) {
      var g = groupes[k]; if (!g.f.length) return;
      if (g.fin === 99) for (var i = 0; i < g.f.length; i++) { var a = i % 3; mn[a] = Math.min(mn[a], g.f[i]); mx[a] = Math.max(mx[a], g.f[i]); }
      gr.push({ f: new Float32Array(g.f), n: new Int8Array(g.n), lf: new Float32Array(g.lf), etape: g.etape, fin: g.fin, matiere: g.matiere, piece: g.piece, decor: g.decor, plan: g.plan, ombre: g.ombre,
        cache: g.cache, objet: g.objet, fond: g.fond, ouvre: g.ouvre, glisse: g.glisse, plans: g.plans });
    });
    var diag = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]);
    if (dc) {
      var d0 = dc.liste.filter(function (d) { return d.nom === dc.defaut; })[0];
      return { matieres: matieres, groupes: gr, sol: false, marge: 2.4, decor: d0.nom, soleil: d0.soleil, fond: d0.fond,
        decors: dc.liste.map(function (d) { var r = {}; for (var k in d) if (k !== "pieces") r[k] = d[k]; return r; }),
        // Vue d'ensemble de la pièce, un peu en hauteur, comme une photo d'intérieur ; on zoome sur le meuble au doigt.
        camera: { cible: [(mn[0] + mx[0]) / 2 + 0.25, (mn[1] + mx[1]) / 2 - 0.5, (mn[2] + mx[2]) / 2.2], az: -2.05, el: 0.42, d: Math.max(3, diag * 1.5 + 1.4), etape: 99 },
        // Plan serré sur le meuble, pour les miniatures des projets.
        proche: { cible: [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2.2], az: -2.2, el: 0.36, d: diag * 1.3 + 0.35, etape: 99 } };
    }
    return { matieres: matieres, groupes: gr, sol: true, soleil: [-0.6, -0.9, 1.3],
      camera: { cible: [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2.4], az: -2.2, el: 0.42, d: diag * 1.5 + 0.25, etape: 99 } };
  }

  // La pièce sous le doigt dans un dessin fait par dessiner() (ou null), en cherchant un peu autour.
  function choisirA(cv, cx, cy) {
    var pk = cv._pick; if (!pk) return null;
    var r = cv.getBoundingClientRect(), x = Math.round((cx - r.left) * pk.W / r.width), y = Math.round((cy - r.top) * pk.H / r.height);
    for (var rayon = 0; rayon <= 14; rayon += 2) for (var j = -rayon; j <= rayon; j += 2) for (var i = -rayon; i <= rayon; i += 2) {
      var X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= pk.W || Y >= pk.H) continue;
      var id = pk.ids[Y * pk.W + X]; if (id >= 0) return pk.cles[id];
    }
    return null;
  }

  // ------------------------------------------------------------ mémoire
  var CLE = "aplomb-atelier";
  function pontAtelier() { return window.AplombAtelier && window.AplombAtelier.lire ? window.AplombAtelier : null; }
  // Sur le site, les versions mises de côté sont dans la mémoire du navigateur (web/src/compte.js les montre et les reprend).
  function mettreDeCote(cle, nom, texte, pont) {
    try {
      if (pont && pont.mettreDeCote) return pont.mettreDeCote(texte) !== false;
      var C = "aplomb-mis-de-cote", v = JSON.parse(localStorage.getItem(C) || "[]");
      if (v.some(function (x) { return x.cle === cle && x.texte === texte; })) return true;
      v.unshift({ id: Date.now().toString(36), cle: cle, nom: nom, raison: "Aplomb n'a pas pu la lire", illisible: true, quand: Date.now(), texte: texte });
      localStorage.setItem(C, JSON.stringify(v)); return true;
    } catch (e) { return false; }
  }
  // Des projets que la page ne sait pas lire : l'original est mis de côté, et tant qu'il ne l'est pas, rien n'est écrit par-dessus.
  var ILLISIBLE = "", dejaDit = false;
  // Un projet peut venir d'une sauvegarde ou d'un autre appareil : hors des textes libres (échappés à l'affichage), rien de
  // ce qu'il contient ne doit pouvoir sortir d'un attribut de la page.
  function sansCode(k, v) { return typeof v === "string" && k !== "nom" && k !== "texte" && /[<>"]/.test(v) ? v.replace(/[<>"]/g, "") : v; }
  function charger() {
    var s = "", o = null;
    try { s = (pontAtelier() ? pontAtelier().lire() : localStorage.getItem(CLE)) || ""; } catch (e) { }
    try { o = s ? JSON.parse(s, sansCode) : null; } catch (e) { }
    ILLISIBLE = "";
    if (o && o.projets && typeof o.projets === "object") return o;
    if (s.trim() && s.trim() !== "null" && !mettreDeCote("atelier", "Tes meubles sur mesure", s, pontAtelier())) ILLISIBLE = s;
    if (s.trim() && s.trim() !== "null" && !dejaDit && document.body) {
      dejaDit = true;
      dialogue("Tes meubles n'ont pas pu être lus", "L'original est gardé : tu peux essayer de le reprendre dans " + (pontAtelier() ? "« Confidentialité et données »." : "« Mon compte »."), [{ texte: "Compris", style: "plein" }]);
    }
    return { v: 1, projets: {} };
  }
  // Vrai quand c'est écrit. L'appli attend que ce soit sur le téléphone avant de répondre.
  function ecrireTexte(s) {
    var P = pontAtelier();
    try { if (!P) localStorage.setItem(CLE, s); else if (P.ecrireSur) return P.ecrireSur(s) !== false; else P.ecrire(s); return true; } catch (e) { return false; }
  }
  function enregistrer(o) {
    if (ILLISIBLE) { if (!mettreDeCote("atelier", "Tes meubles sur mesure", ILLISIBLE, pontAtelier())) return false; ILLISIBLE = ""; }
    if (ecrireTexte(JSON.stringify(o))) return true;
    // Plus de place : les aperçus des projets se refont tout seuls, ils laissent la leur (pas ceux des chantiers sans projet).
    var m = o.miniatures || {}, sans = Object.assign({}, o, { miniatures: {} });
    Object.keys(m).forEach(function (k) { if (!o.projets[k]) sans.miniatures[k] = m[k]; });
    return ecrireTexte(JSON.stringify(sans));
  }
  function pasEnregistre() {
    dialogue("Pas enregistré", "Il n'y a plus assez de place. Tes changements sont encore sur cette page : libère de la place, puis touche de nouveau « Enregistrer ».", [{ texte: "Compris", style: "plein" }]);
  }
  function copie(o) { return JSON.parse(JSON.stringify(o)); }
  // Un numéro de projet jamais pris, sur cet appareil ni sur un autre du même compte (l'heure et un tirage).
  function nouvelId(b) { var id; do { id = "p-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); } while (b && (b.projets[id] || (b.brouillons || {})[id])); return id; }
  // « Bibliothèque », puis « Bibliothèque 2 », « Bibliothèque 3 »…
  function nomLibre(b, nom) {
    var racine = nom.replace(/ \d+$/, ""), pris = {}, n = 1;
    Object.keys(b.projets).forEach(function (k) { var p = b.projets[k]; pris[p.nom || (MODELES[p.modele] || {}).court || "Mon meuble"] = 1; });
    if (!pris[nom]) return nom;
    while (pris[racine + (n > 1 ? " " + n : "")]) n++;
    return racine + (n > 1 ? " " + n : "");
  }
  // Un projet neuf à partir d'un modèle. b : les projets déjà là, pour un numéro et un nom à lui ; sans b, le modèle nu (vignettes).
  // Les projets d'avant la 1.24 s'appellent « m-<modèle> », un seul par modèle : ils gardent ce numéro, leur chantier aussi.
  function depuisModele(slug, b) {
    var md = MODELES[slug]; if (!md) return null;
    return { id: b ? nouvelId(b) : "m-" + slug, modele: slug, nom: b ? nomLibre(b, md.court) : md.court, gen: md.gen, params: copie(md.params), layout: md.layout ? copie(md.layout) : null, cellules: md.cellules ? copie(md.cellules) : [], profil: md.profil ? copie(md.profil) : null };
  }

  // ------------------------------------------------------------ enregistrement, brouillons, miniatures
  // Une page de projet travaille sur un brouillon (base.brouillons) : rien n'est perdu si l'appli se ferme,
  // et le projet enregistré (base.projets) ne change qu'au bouton « Enregistrer ».
  // Ce qui compte pour savoir si le meuble a changé : tout, sauf la date et la discussion.
  function signature(p) {
    if (!p) return "";
    var o = copie(p); delete o.maj; delete o.discussion; delete o.nid;
    return JSON.stringify(o);
  }
  // L'aperçu d'un projet : une photo de sa vraie scène 3D (3d/atelier.html en mode miniature), en JPEG.
  // fin(url) est appelée dans tous les cas (url vide si la 3D n'a pas pu se faire).
  var fileMini = [], miniEnCours = false;
  function miniature(pr, fin) {
    fileMini.push({ pr: copie(pr), fin: fin || function () { } });
    if (!miniEnCours) miniSuivante();
  }
  function miniSuivante() {
    var t = fileMini.shift(); if (!t) { miniEnCours = false; return; }
    miniEnCours = true;
    var f = document.createElement("iframe"), fini = false;
    // Visible pour le navigateur (sinon il ne dessine pas), mais transparente et sans toucher.
    f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
    f.style.cssText = "position:fixed;right:0;bottom:0;width:480px;height:360px;border:0;opacity:0.01;pointer-events:none;z-index:-1";
    function terminer(url) {
      if (fini) return; fini = true;
      window.removeEventListener("message", recu); clearTimeout(minuterie);
      if (f.parentNode) f.parentNode.removeChild(f);
      if (url) { var b = charger(); b.miniatures = b.miniatures || {}; b.miniatures[t.pr.id] = url; enregistrer(b); }
      try { t.fin(url || ""); } catch (e) { }
      setTimeout(miniSuivante, 0);
    }
    // Seulement de la part de notre cadre, et seulement une image : cette adresse est écrite telle quelle dans les pages.
    function recu(ev) { var d = ev.data; if (d && ev.source === f.contentWindow && d.atelier === "miniature" && d.id === t.pr.id) terminer(/^data:image\/[a-z]+;base64,[\w+\/=]+$/.test(d.url) ? d.url : ""); }
    window.addEventListener("message", recu);
    var minuterie = setTimeout(function () { terminer(""); }, 14000);   // la scène 3D charge ses matières avant la photo
    f.src = "3d/atelier.html?miniature=1#" + encodeURIComponent(JSON.stringify(t.pr));
    document.body.appendChild(f);
  }
  // Une fenêtre de choix, au style d'Aplomb (clair et sombre). boutons : [{ texte, style: "plein"|"leger"|"danger", action }].
  function dialogue(titre, texte, boutons) {
    var fond = document.createElement("div");
    fond.className = "dialogue-fond";
    fond.innerHTML = '<div class="dialogue" role="alertdialog" aria-modal="true" aria-labelledby="dlgT"><h3 id="dlgT"></h3><p></p><div class="dialogue-boutons"></div></div>';
    fond.querySelector("h3").textContent = titre;
    fond.querySelector("p").textContent = texte;
    var zone = fond.querySelector(".dialogue-boutons");
    function fermer() { if (fond.parentNode) fond.parentNode.removeChild(fond); window.fermerDialogue = null; }
    boutons.forEach(function (b) {
      var el = document.createElement("button"); el.type = "button"; el.className = b.style || "leger"; el.textContent = b.texte;
      el.addEventListener("click", function () { fermer(); if (b.action) b.action(); });
      zone.appendChild(el);
    });
    fond.addEventListener("click", function (e) { if (e.target === fond) fermer(); });
    document.body.appendChild(fond);
    // Le bouton Retour du téléphone ferme d'abord la fenêtre (voir aplombRetour).
    window.fermerDialogue = function () { fermer(); return true; };
    var p = zone.querySelector("button"); if (p) p.focus();
    return fermer;
  }
  // Quitter la page : l'appli décide (page précédente, ou écran d'avant), sinon l'historique du navigateur.
  function sortir(versUrl) {
    if (versUrl) { location.href = versUrl; return; }
    var pont = window.AplombAtelier && window.AplombAtelier.retour ? window.AplombAtelier : null;
    if (pont) pont.retour(); else if (history.length > 1) history.back(); else location.href = "atelier.html";
  }

  window.Atelier = {
    MAT: MAT, MODELES: MODELES, CHAMPS: CHAMPS, GENERATEURS: GENERATEURS, socleDe: socleDe,
    calculer: calculer, dansLesChutes: dansLesChutes, limite: limite, reporter: reporter, identifier: identifier, empreinte: empreinte, dessiner: dessiner, modele3D: modele3D, maille: maille, cases: cases, typeCase: typeCase, libre: libre,
    lireFace: lireFace, lireCote: lireCote, simplifier: simplifier, lireDessin: lireDessin, axesPiece: axesPiece, anglesBouts: anglesBouts, cotes: cotes,
    PANNEAUX: PANNEAUX, TEINTES: TEINTES, boiteEnglobante: boiteEnglobante, choisirA: choisirA,
    charger: charger, enregistrer: enregistrer, pasEnregistre: pasEnregistre, depuisModele: depuisModele, nouvelId: nouvelId, nomLibre: nomLibre, copie: copie,
    fmt: fmt, cm: cm, m: m, echapper: echapper, pluriel: pluriel,
    signature: signature, miniature: miniature, dialogue: dialogue, sortir: sortir,
    FORMES_COTE: FORMES_COTE, FORMES_DESSUS: FORMES_DESSUS, verifierVue: verifierVue, formes: formes,
    SORTES_PORTE: SORTES_PORTE, POIGNEES: POIGNEES, CHARNIERES: CHARNIERES, optionsPorte: optionsPorte, celluleDe: celluleDe
  };
})();
