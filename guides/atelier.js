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
  // f : les formats de panneau vraiment vendus en grande surface de bricolage, relevés le 31/12/2026 (docs/formats-magasin.md) :
  // [longueur, largeur, prix, niveau, mot]. Niveau 1 : courant ; 2 : une seule enseigne ; 3 : négoce ou commande, jamais proposé d'office.
  // Le premier est le format de référence (L, l, prix). Un seul endroit pour toute l'appli : plan de découpe, achats, film, fichiers.
  var MAT = {
    mela18: { nom: "Panneau mélaminé blanc 18 mm", court: "Mélaminé blanc 18 mm", type: "panneau", ep: 18, rot: true, c: "#F1F0EB", t: 9, chant: "mela", f: [[2500, 600, 16.5, 1], [2500, 500, 13.9, 1], [2500, 400, 12.9, 1], [2500, 300, 10.5, 1], [2500, 1250, 62.9, 1], [1200, 800, 19.9, 1], [1200, 600, 17.9, 1], [1200, 400, 12.9, 1], [1200, 300, 10.9, 1]] },
    cp18: { nom: "Contreplaqué peuplier 18 mm", court: "Contreplaqué 18 mm", type: "panneau", ep: 18, rot: true, c: "#E4CB9E", t: 4, chant: "bois", f: [[2500, 1220, 112, 1], [2440, 1220, 112.5, 1]] },
    mdf18: { nom: "Panneau MDF 18 mm (à peindre)", court: "MDF 18 mm", type: "panneau", ep: 18, rot: true, c: "#C7A27C", t: 9, peindre: true, f: [[2440, 1220, 49.9, 1], [2500, 1220, 54.9, 1], [1600, 800, 28.9, 1], [1200, 600, 19.9, 1]] },
    pin18: { nom: "Panneau pin massif lamellé-collé 18 mm", court: "Pin massif 18 mm", type: "panneau", ep: 18, rot: false, c: "#EACB92", t: 4, f: [[2000, 600, 23.9, 1], [2000, 500, 19.9, 1], [2000, 400, 16.9, 1], [2000, 300, 12.9, 1], [2500, 600, 42.9, 1, "en sapin"]] },
    osb12: { nom: "Panneau OSB 3 de 12 mm", court: "OSB 12 mm", type: "panneau", ep: 12, rot: true, c: "#D6AE6C", t: 9, exterieur: true, f: [[2500, 1250, 30, 1], [2440, 1220, 30, 1]] },
    osb18: { nom: "Panneau OSB 3 de 18 mm", court: "OSB 18 mm", type: "panneau", ep: 18, rot: true, c: "#D2A965", t: 9, exterieur: true, f: [[2500, 1250, 38, 1], [2440, 1220, 38, 1], [1220, 610, 23, 2]] },
    mela_noir: { nom: "Panneau mélaminé noir 18 mm", court: "Mélaminé noir 18 mm", type: "panneau", ep: 18, rot: true, c: "#2E2F33", t: 9, chant: "noir", f: [[2500, 600, 34.9, 1], [2500, 500, 30.9, 1], [1200, 800, 26.9, 1], [1200, 600, 23.9, 1], [1200, 400, 18.9, 1]] },
    mela_chene: { nom: "Panneau mélaminé décor chêne 18 mm", court: "Mélaminé chêne 18 mm", type: "panneau", ep: 18, rot: false, c: "#C9A57A", t: 4, chant: "chene", f: [[2500, 600, 34.9, 1], [2500, 500, 30.9, 1], [2500, 400, 28.9, 1], [1200, 400, 18.9, 1], [1200, 300, 15.9, 1], [1200, 200, 14.9, 1]] },
    bouleau18: { nom: "Contreplaqué bouleau 18 mm", court: "Bouleau 18 mm", type: "panneau", ep: 18, rot: true, c: "#E9D6B2", t: 4, chant: "bois", f: [[1220, 610, 52.5, 2], [2500, 1250, 240, 3]] },
    chene18: { nom: "Panneau chêne massif lamellé-collé 18 mm", court: "Chêne massif 18 mm", type: "panneau", ep: 18, rot: false, c: "#B98B5E", t: 4, f: [[2000, 600, 66.9, 1], [2000, 500, 55.9, 1], [2000, 400, 45.9, 1], [2000, 300, 35.9, 1], [2500, 600, 83.9, 1]] },
    noyer18: { nom: "Panneau noyer massif lamellé-collé 18 mm", court: "Noyer massif 18 mm", type: "panneau", ep: 18, rot: false, c: "#6F4A33", t: 4, f: [[2000, 600, 139.9, 2], [2000, 400, 94.9, 2], [800, 400, 56.9, 2]] },
    pdt38: { nom: "Plan de travail stratifié 38 mm", court: "Plan stratifié 38 mm", type: "panneau", ep: 38, rot: false, c: "#D8D4CA", t: 9, plan: "strat", f: [[3150, 650, 139, 1], [3000, 630, 100, 1], [3000, 620, 110, 1]] },
    pdt_chene26: { nom: "Plan de travail chêne massif lamellé-collé 26 mm", court: "Plan chêne massif 26 mm", type: "panneau", ep: 26, rot: false, c: "#B98B5E", t: 4, plan: "bois", f: [[2500, 650, 99, 1]] },
    pdt_chene38: { nom: "Plan de travail chêne massif lamellé-collé 38 mm", court: "Plan chêne massif 38 mm", type: "panneau", ep: 38, rot: false, c: "#B98B5E", t: 4, plan: "bois", f: [[2500, 650, 180, 2]] },
    pdt_hetre26: { nom: "Plan de travail hêtre massif lamellé-collé 26 mm", court: "Plan hêtre massif 26 mm", type: "panneau", ep: 26, rot: false, c: "#DDB98A", t: 4, plan: "bois", f: [[2500, 650, 90, 1], [2000, 650, 80, 1]] },
    hdf3: { nom: "Panneau de fond HDF blanc 3 mm", court: "Fond HDF 3 mm", type: "panneau", ep: 3, rot: true, c: "#F4F3EF", t: 9, f: [[2440, 1220, 18, 1]] },
    hdf_brun: { nom: "Panneau de fond HDF brut brun 3 mm", court: "Fond HDF brun 3 mm", type: "panneau", ep: 3, rot: true, c: "#8A6244", t: 9, f: [[2440, 1220, 21.9, 1]] },
    cp3: { nom: "Panneau contreplaqué 3 mm (pour le fond)", court: "Contreplaqué 3 mm", type: "panneau", ep: 3, rot: true, c: "#E4CB9E", t: 4, f: [[2500, 1220, 24, 1]] },   // prix estimé : aucune page ne l'affichait le 01/01/2027
    sap27: { nom: "Tasseau sapin raboté 27 × 27 mm", court: "Tasseau 27 × 27", type: "barre", sec: [27, 27], longueurs: [2400], c: "#E8C88E", t: 4, prixM: 2 },
    sap45: { nom: "Carrelet sapin raboté 45 × 45 mm", court: "Carrelet 45 × 45", type: "barre", sec: [45, 45], longueurs: [2400], c: "#E6C489", t: 4, prixM: 5 },
    sap70: { nom: "Carrelet sapin raboté 70 × 70 mm", court: "Carrelet 70 × 70", type: "barre", sec: [70, 70], longueurs: [2400], c: "#E2BF84", t: 4, prixM: 11 },
    pl22: { nom: "Planche sapin rabotée 18 × 96 mm", court: "Planche 18 × 96", type: "barre", sec: [18, 96], longueurs: [2400], c: "#E9C98F", t: 4, prixM: 5 },
    cl4_45: { nom: "Carrelet pin traité classe 4, 45 × 45 mm", court: "Carrelet traité 45 × 45", type: "barre", sec: [45, 45], longueurs: [2400], c: "#BDAA78", t: 4, prixM: 3, exterieur: true },
    cl4_70: { nom: "Poteau pin traité classe 4, 70 × 70 mm", court: "Poteau traité 70 × 70", type: "barre", sec: [70, 70], longueurs: [2400, 3000], c: "#B8A473", t: 4, prixM: 5, exterieur: true },
    cl4_145: { nom: "Planche pin traité classe 4, 27 × 145 mm", court: "Planche traitée 27 × 145", type: "barre", sec: [27, 145], longueurs: [2400, 3000, 3600, 4200], c: "#C2AE7C", t: 4, prixM: 3, exterieur: true },
    cl4_95: { nom: "Lame pin traité classe 4, 21 × 95 mm", court: "Lame traitée 21 × 95", type: "barre", sec: [21, 95], longueurs: [2400], c: "#C4B07E", t: 4, prixM: 1.6, exterieur: true },
    lit38: { nom: "Liteau sapin traité 38 × 40 mm", court: "Liteau 38 × 40", type: "barre", sec: [38, 40], longueurs: [3000, 4000], c: "#C9B482", t: 4, prixM: 1.6, exterieur: true },
    ch63: { nom: "Chevron sapin traité 63 × 75 mm", court: "Chevron 63 × 75", type: "barre", sec: [63, 75], longueurs: [3000, 4000], c: "#C6B07D", t: 4, prixM: 2.6, exterieur: true },
    bast: { nom: "Bastaing sapin traité 63 × 175 mm", court: "Bastaing 63 × 175", type: "barre", sec: [63, 175], longueurs: [3000, 4000, 5000, 6000], c: "#C9B381", t: 4, prixM: 5.8, exterieur: true },
    pot120: { nom: "Poteau pin traité classe 4, 120 × 120 mm", court: "Poteau 120 × 120", type: "barre", sec: [120, 120], longueurs: [2400], c: "#C99A6B", t: 4, prixM: 15.5, exterieur: true },
    pot145: { nom: "Poteau douglas ou pin traité, 150 × 150 mm", court: "Poteau 150 × 150", type: "barre", sec: [150, 150], longueurs: [2400, 3000], c: "#C89868", t: 4, prixM: 20, exterieur: true },
    bac: { nom: "Bac acier prélaqué (tôle nervurée)", court: "Bac acier", type: "couverture", utile: 840, longueurs: [2000, 2500, 3000], c: "#5E646B", t: 2, metal: 1, prixM2: 17 },
    poly: { nom: "Plaque polycarbonate alvéolaire 16 mm, largeur 98 cm", court: "Polycarbonate 16 mm", type: "couverture", utile: 980, longueurs: [2000, 2500, 3000, 3500, 4000], c: "#CFE2EC", t: 0, prixM2: 26 },
    ondu: { nom: "Plaque ondulée bitumée 200 × 81 cm", court: "Plaque ondulée", type: "plaque", plaque: [2000, 810], utile: [1830, 720], c: "#6E3B2E", t: 9, prix: 18 },
    grillage: { nom: "Grillage soudé galvanisé maille 13 mm, rouleau de 1 m × 5 m", court: "Grillage soudé 13 mm", type: "grille", rouleau: 5, c: "#9AA1A8", t: 2, metal: 1, prix: 33 },
    beton: { nom: "Plot béton", court: "Plot béton", type: "beton", c: "#B9B6AE", t: 9 },
    poignee: { nom: "Poignée", court: "Poignée", type: "quinc", c: "#26272A", t: 2, metal: 1 },
    poigneeInox: { nom: "Poignée", court: "Poignée", type: "quinc", c: "#C6C5C1", t: 2, metal: 1 },
    rail: { nom: "Rail de porte coulissante", court: "Rail", type: "quinc", c: "#B9BDC3", t: 2, metal: 1 }
  };
  Object.keys(MAT).forEach(function (k) {
    var M = MAT[k]; if (!M.f) return;
    M.formats = M.f.map(function (x) { return { L: x[0], l: x[1], prix: x[2], niveau: x[3], mot: x[4] || "" }; }); delete M.f;
    M.L = M.formats[0].L; M.l = M.formats[0].l; M.prix = M.formats[0].prix;
  });
  var CHANTS = { mela: "Chant mélaminé blanc thermocollant 22 ou 23 mm (rouleau de 5 m)", noir: "Chant mélaminé noir thermocollant 22 ou 23 mm (rouleau de 5 m)", chene: "Chant décor chêne thermocollant 22 ou 23 mm (rouleau de 5 m)", bois: "Chant bois thermocollant 22 ou 23 mm (rouleau de 5 m)" };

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
      // Plus d'oreille : un coin sans angle (deux points au même endroit, trois points alignés) bloque ; il ne cache rien, on l'enlève.
      if (!trouve) for (k = 0; k < idx.length && !trouve; k++) {
        A = pts[idx[(k + idx.length - 1) % idx.length]]; B = pts[idx[k]]; C = pts[idx[(k + 1) % idx.length]];
        if (Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) < 1e-6) { idx.splice(k, 1); trouve = true; }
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
    // pts2 : la face d'en face quand les bouts sont biseautés (mêmes sommets, un peu décalés).
    var T = (p.pts2 ? maille({ pts: p.pts2, o: p.o, u: p.u, v: p.v, w: p.w, ep: 0, tri: [] }, d).B : B).map(function (x) { return plus(x, fois(p.w, p.ep)); });
    var faces = [], n = B.length;
    faces.push({ tris: p.tri.map(function (t) { return [B[t[0]], B[t[2]], B[t[1]]]; }), n: fois(p.w, -1) });
    faces.push({ tris: p.tri.map(function (t) { return [T[t[0]], T[t[1]], T[t[2]]]; }), n: p.w });
    var aretes = [];
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n;
      faces.push({ tris: [[B[i], B[j], T[j]], [B[i], T[j], T[i]]], n: unit(pv(sous(B[j], B[i]), p.pts2 ? sous(T[i], B[i]) : p.w)) });
      aretes.push([B[i], B[j]], [T[i], T[j]], [B[i], T[i]]);
    }
    return { faces: faces, aretes: aretes, B: B, T: T };
  }
  // Les cotes d'une pièce : [longueur, largeur, épaisseur] (barres : [longueur, section a, section b]).
  function cotes(p) {
    var u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    (p.pts2 ? p.pts.concat(p.pts2) : p.pts).forEach(function (q) { u0 = Math.min(u0, q[0]); u1 = Math.max(u1, q[0]); v0 = Math.min(v0, q[1]); v1 = Math.max(v1, q[1]); });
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
  // Une cellule est un point posé dans une case. Une grande porte couvre plusieurs cases : elle a un point de plus dans chacune (« avec »).
  function pointsDe(q) { return [[q.x, q.y]].concat(q.avec || []); }
  function dansCase(q, c) { return pointsDe(q).some(function (z) { return z[0] > c.x0 && z[0] < c.x1 && z[1] > c.y0 && z[1] < c.y1; }); }
  // L'emprise de plusieurs cases (fractions) : { x0, x1, y0, y1, rect } ; rect : elles forment un rectangle plein, une seule porte peut les couvrir.
  function emprise(l) {
    if (!l.length) return null;
    var b = { x0: 1, x1: 0, y0: 1, y1: 0 }, a = 0; l.forEach(function (c) { b.x0 = Math.min(b.x0, c.x0); b.x1 = Math.max(b.x1, c.x1); b.y0 = Math.min(b.y0, c.y0); b.y1 = Math.max(b.y1, c.y1); a += (c.x1 - c.x0) * (c.y1 - c.y0); });
    b.rect = l.every(function (c) { return c.rect; }) && Math.abs(a - (b.x1 - b.x0) * (b.y1 - b.y0)) < 1e-4; return b;
  }
  // La même chose pour un meuble dessiné (mm) : entre les cases, il n'y a que l'épaisseur des panneaux.
  // Une case est trouvée par carrés de 1 cm : ses bords sont remis au ras des panneaux qui la ferment, sinon deux façades voisines se touchent.
  function caserJuste(c, obstacles) {
    var x0 = c.x0, x1 = c.x1, z0 = c.z0, z1 = c.z1, v = { x0: [], x1: [], z0: [], z1: [] };
    (obstacles || []).forEach(function (o) {
      var b = [1e9, -1e9, 1e9, -1e9]; o.poly.forEach(function (z) { b = [Math.min(b[0], z[0]), Math.max(b[1], z[0]), Math.min(b[2], z[1]), Math.max(b[3], z[1])]; });
      if (o.sorte === "V" && b[2] < z1 - 15 && b[3] > z0 + 15) { if (Math.abs(b[1] - x0) < 8) v.x0.push(b[1]); if (Math.abs(b[0] - x1) < 8) v.x1.push(b[0]); }
      if (o.sorte === "H" && b[0] < x1 - 15 && b[1] > x0 + 15) { if (Math.abs(b[3] - z0) < 8) v.z0.push(b[3]); if (Math.abs(b[2] - z1) < 8) v.z1.push(b[2]); }
    });
    Object.keys(v).forEach(function (k) { if (v[k].length) c[k] = Math[/0/.test(k) ? "max" : "min"].apply(null, v[k]); });
  }
  // Un panneau (à la largeur x et à la hauteur z) qui avance plus loin que la façade posée en y : la façade se loge à côté, elle ne le recouvre pas.
  function bordDevant(F, x, z, y) { return F.actif && F.corde(x - 1, x + 1, z - 1, z + 1)[0] < y - 3; }
  function empriseDessin(l, obstacles) {
    if (!l.length) return null;
    var b = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; l.forEach(function (c) { b.x0 = Math.min(b.x0, c.x0); b.x1 = Math.max(b.x1, c.x1); b.z0 = Math.min(b.z0, c.z0); b.z1 = Math.max(b.z1, c.z1); });
    b.rect = l.every(function (c) { return c.rect; });
    for (var i = 0; i < 40 && b.rect; i++) for (var j = 0; j < 40 && b.rect; j++) {
      var x = b.x0 + (i + 0.5) / 40 * (b.x1 - b.x0), z = b.z0 + (j + 0.5) / 40 * (b.z1 - b.z0);
      if (l.some(function (c) { return x > c.x0 - 11 && x < c.x1 + 11 && z > c.z0 - 11 && z < c.z1 + 11; })) continue;
      if (!(obstacles || []).some(function (o) { return !o.bord && dedans2(o.poly, x, z); })) b.rect = false;
    }
    return b;
  }
  function typeCase(pr, c) {   // c : un compartiment (cases(lay, true))
    var t = "ouvert";
    (pr.cellules || []).forEach(function (q) { if (dansCase(q, c)) t = q.type; });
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
    (pr.cellules || []).forEach(function (q) { if (dansCase(q, c)) r = q; });
    return r;
  }

  // ------------------------------------------------------------ les portes (meuble à caisson et meuble dessiné)
  // ------------------------------------------------------------ les poignées
  // Leur vraie forme en 3D, aux cotes des modèles de la liste du matériel (3d/biblio/m_meuble.py). Le repère d'une poignée, en mm :
  // a le long d'elle, s la distance devant la porte, b = s × a. Une forme : des triangles de points [a, b, s] avec leur normale.
  var COTES_POIGNEE = { barre: [188, 12, 32], arc: [136, 20, 40], bouton: [30, 30, 25], cuvette: [41, 41, 1.3] }, formesPoignee = {};
  function formePoignee(sorte, L) {
    var cle = sorte + L; if (formesPoignee[cle]) return formesPoignee[cle];
    var T = [];
    function tri(x, y, z) {   // tourné pour regarder dehors, quel que soit l'ordre des points
      var m = pv(sous(y[0], x[0]), sous(z[0], x[0])); if (Math.hypot(m[0], m[1], m[2]) < 1e-9) return;
      if (ps(m, plus(x[1], plus(y[1], z[1]))) < 0) T.push(x, z, y); else T.push(x, y, z);
    }
    // Une pièce tournée : le profil (rayon, hauteur) part de l'axe, sort, monte et revient. Un angle franc garde son arête.
    function tourner(P, n, place, normales) {
      var N = P.slice(1).map(function (p, i) { return unit([p[1] - P[i][1], P[i][0] - p[0], 0]); });
      function moyenne(i, j) { var q = N[j]; return q && ps(N[i], q) > 0.77 ? unit(plus(N[i], q)) : N[i]; }
      N.forEach(function (_, i) {
        var n0 = normales ? normales[i] : moyenne(i, i - 1), n1 = normales ? normales[i + 1] : moyenne(i, i + 1);
        function pt(p, q, k) { var c = Math.cos(k * 2 * Math.PI / n), s = Math.sin(k * 2 * Math.PI / n); return [place(p[0] * c, p[0] * s, p[1], 1), place(q[0] * c, q[0] * s, q[1], 0)]; }
        for (var k = 0; k < n; k++) { var a = pt(P[i], n0, k), b = pt(P[i], n0, k + 1), c = pt(P[i + 1], n1, k + 1), d = pt(P[i + 1], n1, k); tri(a, b, c); tri(a, c, d); }
      });
    }
    function debout(a0) { return function (x, y, h, lieu) { return [x + a0 * lieu, y, h]; }; }
    if (sorte === "barre") {
      var l = L / 2;
      tourner([[0, -l], [5.1, -l], [5.75, 0.25 - l], [6, 0.9 - l], [6, l - 0.9], [5.75, l - 0.25], [5.1, l], [0, l]], 24, function (x, y, h, lieu) { return [h, x, y + 26 * lieu]; });
      [-64, 64].forEach(function (a0) { tourner([[4.5, 0], [5.1, 0.6], [5.1, 23]], 20, debout(a0)); });
    } else if (sorte === "arc") {
      // La ligne moyenne du plat : un pied droit, un coude rond, puis le cintre. Le plat s'épaissit vers ses pieds.
      var demi = [[64, 0], [64, 8], [64, 16]], k, i, W = [[-1, -1], [1, -1], [1, 1], [-1, 1]], coupes;
      for (k = 0; k < 8; k++) demi.push([53.5 + 10.5 * Math.cos(k * 82 / 7 * Math.PI / 180), 19.8 + 10.5 * Math.sin(k * 82 / 7 * Math.PI / 180)]);
      for (k = 1; k < 9; k++) demi.push([54.96 * (1 - k / 8), 30.2 + 6.8 * (1 - (1 - k / 8) * (1 - k / 8))]);
      demi = demi.concat(demi.slice(0, -1).reverse().map(function (p) { return [-p[0], p[1]]; }));
      coupes = demi.map(function (p, j) {
        var m = demi[Math.max(0, j - 1)], q = demi[Math.min(demi.length - 1, j + 1)], t = unit([q[0] - m[0], 0, q[1] - m[1]]), u = [t[2], 0, -t[0]], f = Math.min(j, demi.length - 1 - j), e = 3.1 + Math.max(0, 0.8 - f * 0.09), r = [];
        if (u[2] < 0 && f > 3 || f <= 3 && u[0] * p[0] < 0) u = fois(u, -1);   // vers l'extérieur de l'arc
        W.forEach(function (w, c) {   // huit points : chaque coin arrondi a les normales de ses deux côtés
          var larg = fois(u, w[0]), haut = [0, w[1], 0], x = [p[0], 0, p[1]], deux = [[plus(plus(x, fois(larg, e - 0.9)), fois(haut, 10)), haut], [plus(plus(x, fois(larg, e)), fois(haut, 9.1)), larg]];
          r = r.concat(c % 2 ? deux : deux.reverse());
        });
        return r;
      });
      for (i = 1; i < coupes.length; i++) for (k = 0; k < 8; k++) { var c0 = coupes[i - 1], c1 = coupes[i], k1 = (k + 1) % 8; tri(c0[k], c0[k1], c1[k1]); tri(c0[k], c1[k1], c1[k]); }
    } else if (sorte === "bouton") {
      tourner([[6.6, 0], [7, 0.4], [7, 1.2], [5.6, 3.2], [5.1, 6], [5.3, 9.5], [6.8, 12.6], [10.5, 15], [13.8, 17], [14.8, 18.8], [15, 20.4], [14.5, 21.9], [12.6, 23.2], [8.5, 24.3], [0, 24.9]], 32, debout(0));
    } else {
      // La porte reste pleine dans la 3D : le creux est à fleur, ce sont ses normales qui le font voir.
      tourner([[20.5, 0], [20.5, 0.5], [19.8, 1.3], [16.6, 1.3]], 40, debout(0));
      tourner([[16.6, 1.3], [16.2, 0.7], [14.6, 0.5], [12.6, 0.4], [0, 0.4]], 40, debout(0), [[-0.3, 0.95, 0], [-0.96, 0.28, 0], [-0.9, 0.44, 0], [-0.1, 0.995, 0], [0, 1, 0]]);
    }
    return (formesPoignee[cle] = T);
  }
  // Une poignée posée sur la face avant d'une façade (y = face) : sa boîte, aux vraies cotes, et de quoi la dessiner en vrai. place : la longueur libre.
  function poignee(sorte, x, face, z, debout, place, o) {
    var C = COTES_POIGNEE[sorte], L = sorte === "barre" ? Math.round(Math.max(146, Math.min(C[0], place - 20))) : C[0], l = debout ? C[1] : L, h = debout ? L : C[1];
    var q = boite("Poignée", sorte === "barre" ? "poignee" : "poigneeInox", [x - l / 2, face - C[2], z - h / 2], [l, C[2], h], o);
    // La pièce peut tourner ensuite (avant en biais) : on retient lequel de ses axes suit la poignée, et lequel va vers la porte.
    q.forme = { sorte: sorte, L: L, long: q.v[0] && !debout || q.v[2] && debout ? "v" : "u", fond: q.w[1] ? "w" : q.v[1] ? "v" : "u" };
    return q;
  }
  // Ses triangles à sa place, en mm : { p : positions, n : normales }, prêts pour modele3D.
  function enVraie(q) {
    var F = q.forme, A = q[F.long], S = fois(q[F.fond], -1), B = pv(S, A), P = COTES_POIGNEE[F.sorte][2], r = { p: [], n: [] }, d = q.pts[2];
    var c = plus(plus(q.o, plus(fois(q.u, d[0] / 2), fois(q.v, d[1] / 2))), fois(q.w, q.ep / 2)); c = plus(c, fois(S, -P / 2));
    formePoignee(F.sorte, F.L).forEach(function (x) { [[x[0], r.p, c], [x[1], r.n, [0, 0, 0]]].forEach(function (y) { for (var i = 0; i < 3; i++) y[1].push(y[2][i] + A[i] * y[0][0] + B[i] * y[0][1] + S[i] * y[0][2]); }); });
    return r;
  }
  // La hauteur d'une poignée de porte : à 1 m du sol, sans s'approcher du bord (une barre dépasse de 30 mm de chaque côté de ses vis).
  function hauteurPoignee(sorte, bas, haut) { var m = sorte === "barre" ? 130 : 100; return haut - bas < 300 ? (bas + haut) / 2 : Math.max(bas + m, Math.min(haut - m, 1000)); }

  // Une case « porte » garde ses réglages dans sa cellule : cellule.porte = { sorte, sens, poignee, charn, mat, teinte, jeu }.
  // sens : où sont les charnières d'une porte seule (gauche, droite, haut, bas). Avant la 1.68, « bas » était une sorte à part, « abattante ».
  var SORTES_PORTE = [["simple", "Une porte"], ["double", "Deux portes"], ["coulissante", "Coulissantes"]];
  var SENS_PORTE = { gauche: "Gauche", droite: "Droite", haut: "Haut", bas: "Bas" };
  var POIGNEES = {
    barre: { nom: "Poignée barre, entraxe 128 mm (avec vis M4)", court: "Barre noire" },
    arc: { nom: "Poignée en arc, entraxe 128 mm (avec vis M4)", court: "Arc en inox" },
    bouton: { nom: "Bouton de meuble (avec vis M4)", court: "Bouton" },
    cuvette: { nom: "Poignée cuvette ronde Ø 35 mm à encastrer", court: "Cuvette" },
    poussoir: { nom: "Poussoir magnétique d'ouverture (push), à visser", court: "Push to open" }
  };
  var CHARNIERES = { invisible: "Invisibles Ø 35", amortie: "Invisibles Ø 35 amorties", visible: "Visibles à visser" };
  function optionsPorte(cel, W) {
    var o = (cel && cel.porte) || {};
    var bas = o.sorte === "abattante", r = { sorte: bas ? "simple" : o.sorte || (W > 600 ? "double" : "simple"), sens: bas ? "bas" : SENS_PORTE[o.sens] ? o.sens : cel && cel.x > 0.5 ? "droite" : "gauche", poignee: POIGNEES[o.poignee] ? o.poignee : "barre",
      charn: CHARNIERES[o.charn] ? o.charn : "invisible", mat: MAT[o.mat] && MAT[o.mat].type === "panneau" ? o.mat : "", teinte: o.teinte || "", jeu: o.jeu || 3 };
    // Des vantaux qui se croisent : rien ne doit dépasser de leur face.
    if (r.sorte === "coulissante" && r.poignee !== "cuvette") r.poignee = "cuvette";
    r.axe = r.sorte !== "simple" ? "" : { gauche: "g", droite: "d", haut: "h", bas: "b" }[r.sens];
    return r;
  }
  // Comment s'ouvre une porte, pour l'étape « Poser les portes ».
  function genreDe(op) { return op.axe === "b" ? "abattante" : op.axe === "h" ? "relevante" : op.sorte; }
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
        ajout(poignee("cuvette", xc, y, zc, false, 0, { uid: vantail + ".po", avec: vantail, etape: et, ex: ex, glisse: pc.glisse }));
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
    if (op.sorte === "double" && W >= 260) { var w2 = (W - j) / 2; vantaux.push({ x: o.g, w: w2, axe: "g" }, { x: o.g + w2 + j, w: w2, axe: "d" }); }
    else vantaux.push({ x: o.g, w: W, axe: op.axe || "g" });
    if (op.sorte === "double" && W < 260) acc.alertes.push("Une case est trop étroite pour deux portes (" + cm(W) + ") : elle en reçoit une seule.");
    vantaux.forEach(function (v, k) {
      var x = v.x, w = v.w, y = -e, ouvre;
      if (v.axe === "g") ouvre = { o: [x, -e, o.bas], a: [0, 0, 1], ang: -1.92 };
      else if (v.axe === "d") ouvre = { o: [x + w, -e, o.bas], a: [0, 0, 1], ang: 1.92 };
      else if (v.axe === "h") ouvre = { o: [x, -e, o.haut], a: [1, 0, 0], ang: -1.57 };
      else ouvre = { o: [x, -e, o.bas], a: [1, 0, 0], ang: 1.57 };
      var couche = v.axe === "b" || v.axe === "h", nom = v.axe === "b" ? "Abattant" : "Porte", poids = w * Hh * e * 680e-9;
      if (v.axe === "h" && Hh > 600) acc.alertes.push("Une porte qui s'ouvre vers le haut fait " + cm(Hh) + " de haut : au-delà de 60 cm, elle devient lourde et vient loin devant toi. Mets plutôt ses charnières sur un côté.");
      if (v.axe === "h" && o.haut > 2100) acc.alertes.push("Une porte qui s'ouvre vers le haut monte à " + cm(o.haut) + " : ouverte, son bord sera difficile à rattraper sans marchepied.");
      if (!couche && w > 800) acc.alertes.push("Une porte fait " + cm(w) + " de large d'un seul tenant : elle est lourde et tire sur ses charnières. Prends deux portes, ou des portes coulissantes.");
      var vantailP = ajout(boite(nom, matP, [x, y, o.bas], [w, e, Hh], { cle: o.cle + "." + k, uid: cleVantail(k), etape: et, ex: ex, chant: 2 * (w + Hh), ouvre: ouvre }));
      // Les compas à gaz se vissent contre les faces intérieures des côtés de la case : [x, sens] (un seul sous 45 cm de large).
      if (v.axe === "h") vantailP.compas = [[o.bordG ? o.g + e : o.logeG ? o.g - 2 : o.g + e / 2 - 1.5, 1], [(o.dm || o.d) - (o.bordD ? e : o.logeD ? -2 : e / 2 - 1.5), -1]].slice(0, w > 450 ? 2 : 1);
      // Charnières : sur le chant côté axe, cuvettes Ø 35 sur la face intérieure de la porte, embases sur le caisson.
      var long = couche ? w : Hh, nC = couche ? (w > 900 ? 3 : 2) : charnieres(Hh) + (w > 600 ? 1 : 0);
      var surBord = v.axe === "g" ? o.bordG : v.axe === "d" ? o.bordD : v.axe === "h" ? o.bordH : true, loge = v.axe === "g" ? o.logeG : v.axe === "d" ? o.logeD : v.axe === "h" ? o.logeH : false;
      positionsLe(long, nC).forEach(function (t) {
        // Le montant qui porte la charnière : son milieu et sa face côté case.
        var dm = o.dm || o.d, milieu = v.axe === "g" ? (o.bordG ? o.g + e / 2 : o.g - 1.5) : (o.bordD ? dm - e / 2 : dm + 1.5);
        if (loge) milieu = v.axe === "g" ? o.g - 2 - e / 2 : dm + 2 + e / 2;
        var faceM = v.axe === "g" ? milieu + e / 2 : milieu - e / 2, nm = v.axe === "g" ? [-1, 0, 0] : [1, 0, 0];
        // Une étagère arrive juste à cette hauteur : la charnière passe au-dessus ou en dessous.
        if (!couche) acc.pieces.forEach(function (s) {
          if (!/^Étagère/.test(s.nom)) return; var b = boiteEnglobante([s]), m2 = (b[0][2] + b[1][2]) / 2 - o.bas, dz = 34 + (b[1][2] - b[0][2]) / 2;
          if (Math.abs((v.axe === "g" ? b[0][0] : b[1][0]) - faceM) < 25 && Math.abs(t - m2) < dz) t = m2 + dz < long - 40 && (t >= m2 || m2 - dz < 40) ? m2 + dz : m2 - dz;
        });
        if (v.axe === "b") {
          // Abattant : charnières sur le chant avant du dessous de la case et sur la face intérieure de l'abattant.
          trou([x + t, 0, o.bas + 25], [0, -1, 0], 2, 10, "Avant-trou de charnière d'abattant (porte)", "charniere");
          trou([x + t, 0, o.bas + 9], [0, 1, 0], 2, 12, "Avant-trou de charnière d'abattant (meuble)", "charniere");
          return;
        }
        if (v.axe === "h") {
          // Charnières en haut : cuvettes le long du bord haut de la porte, embases sous le panneau du dessus.
          var mh = loge ? o.haut + 2 + e / 2 : surBord ? o.haut - e / 2 : o.haut + 1.5;
          if (op.charn === "visible") { trou([x + t, 0, o.haut - 12], [0, -1, 0], 2, 10, "Avant-trou de charnière (porte)", "charniere"); trou([x + t, 0, mh], [0, 1, 0], 2, 12, "Avant-trou de charnière (montant)", "charniere"); return; }
          trou([x + t, 0, o.haut - 22.5], [0, -1, 0], 35, 13, "Cuvette de charnière", "charniere");
          [-16, 16].forEach(function (dx) { trou([x + t + dx, 37, mh - e / 2], [0, 0, 1], 5, 11, "Embase de charnière", "charniere"); });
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
      var typeC = op.charn === "visible" ? null : loge ? "encastrée (bras très coudé, 16 à 18 mm)" : surBord ? "applique totale (bras droit)" : "semi-applique (bras coudé 9,5 mm)";
      if (v.axe === "b") {
        q("Charnière d'abattant (secrétaire), à visser", nC);
        q("Compas d'abattant à frein (garde l'abattant à plat)", w > 450 ? 2 : 1, "un de chaque côté");
      } else if (op.charn === "visible") q("Charnière de meuble visible à lames, avec vis", nC, "pour panneau de " + e + " mm");
      else q("Charnière invisible Ø 35 mm " + (op.charn === "amortie" ? "amortie, " : "") + (op.poignee === "poussoir" ? "sans ressort, " : "") + typeC + ", avec embase", nC);
      if (v.axe === "h") {
        // Plusieurs portes : la force de chaque compas se choisit d'après le poids de la sienne.
        q("Compas à gaz pour porte relevante", w > 450 ? 2 : 1); var cg = acc.quinc["Compas à gaz pour porte relevante"], kgs = (acc.kgPortes = (acc.kgPortes || []).concat([Math.max(0.5, poids)])).slice().sort(function (a, b) { return a - b; }), leger = fmt(kgs[0], 1), lourd = fmt(kgs[kgs.length - 1], 1);
        cg.note = (acc.kgLarge = acc.kgLarge || w > 450) ? "un de chaque côté d'une porte de plus de 45 cm de large, " : ""; cg.note += kgs.length === 1 ? "pour une porte d'environ " + lourd + " kg" : leger === lourd ? "pour des portes d'environ " + lourd + " kg" : "à choisir porte par porte : elles pèsent de " + leger + " à " + lourd + " kg";
      }
      if (op.charn !== "visible" && v.axe !== "b") acc.outils["Mèche Forstner Ø 35 mm"] = 1;
      // Poignée : du côté qui s'ouvre.
      var bordLibre = v.axe === "g" ? x + w : v.axe === "d" ? x : null;
      var zc2 = v.axe === "b" ? o.haut - 40 : v.axe === "h" ? o.bas + 40 : hauteurPoignee(op.poignee, o.bas, o.haut);
      var xp = couche ? x + w / 2 : (v.axe === "g" ? bordLibre - 40 : bordLibre + 40);
      if (op.poignee !== "poussoir") ajout(poignee(op.poignee, xp, -e, zc2, !couche, couche ? w : Hh, { uid: vantail + ".po", avec: vantail, etape: et, ex: ex, ouvre: ouvre }));
      if (op.poignee === "barre" || op.poignee === "arc") [-64, 64].forEach(function (d) { trou(couche ? [xp + d, -e, zc2] : [xp, -e, zc2 + d], [0, 1, 0], 5, "trav", "Poignée (Ø 5 traversant)"); });
      else if (op.poignee === "bouton") trou([xp, -e, zc2], [0, 1, 0], 5, "trav", "Bouton (Ø 5 traversant)");
      else if (op.poignee === "cuvette") { trou([xp, -e, zc2], [0, 1, 0], 35, 10, "Cuvette de poignée"); acc.outils["Mèche Forstner Ø 35 mm"] = 1; }
      if (op.poignee === "poussoir") q(POIGNEES.poussoir.nom, 1, "un par porte, du côté qui s'ouvre");
      else q(POIGNEES[op.poignee].nom, 1);
      acc.n++;
    });
  }

  // Les tiroirs d'une case : cellule.tiroir = { n, poignee, mat, teinte }. Sans réglage, un tiroir tous les 20 cm environ.
  var POIGNEES_TIROIR = { barre: { nom: "Poignées de tiroir, entraxe 128 mm", court: "Barre noire" }, arc: { nom: "Poignées de tiroir en arc, entraxe 128 mm", court: "Arc en inox" }, bouton: { nom: "Boutons de tiroir (avec vis M4)", court: "Bouton" }, poussoir: { nom: POIGNEES.poussoir.nom, court: "Push to open" } };
  function optionsTiroirs(cel, H) {
    var o = (cel && cel.tiroir) || {}, max = borne(Math.floor(H / 90), 1, 6);
    return { n: o.n ? borne(o.n, 1, max) : borne(Math.round(H / 200), 1, 4), max: max, choisi: !!o.n, poignee: POIGNEES_TIROIR[o.poignee] ? o.poignee : "barre", mat: MAT[o.mat] && MAT[o.mat].type === "panneau" ? o.mat : "", teinte: o.teinte || "" };
  }
  // o : { xa, xb, za, zb (dedans de la case), g, d, bas, haut (façades, jeux compris), mx (milieu des poignées), Ld (coulisses), e, mat, X, cel, cle }.
  // acc : { pieces, poigneesT, coul, tiroirs }. Rend le nombre de tiroirs posés.
  function poserTiroirs(o, acc) {
    var op = optionsTiroirs(o.cel, o.zb - o.za), nt = op.n, hf = (o.haut - o.bas - (nt - 1) * 3) / nt, hs = (o.zb - o.za) / nt, bw = o.xb - o.xa - 26, e = o.e, mat = o.mat, X = o.X, Ld = o.Ld;
    for (var k = 0; k < nt; k++) {
      var zf = o.bas + k * (hf + 3), z0 = o.za + k * hs + 10, bh = Math.max(50, Math.round(hs - 45)), gl = { dy: -Ld * 0.55 }, base = "tiroir:" + (o.cel || {}).id + "." + k;
      var et = function (c, plus) { var r = { uid: base + "." + c, groupe: base, etape: 4, ex: [0, -X * 1.25, 0], glisse: gl }; if (o.cle) r.cle = o.cle + "." + k + c; for (var j in plus) r[j] = plus[j]; return r; };
      acc.pieces.push(boite("Côté de tiroir", mat, [o.xa + 13, 2, z0 + 3], [e, Ld, bh], et("g")));
      acc.pieces.push(boite("Côté de tiroir", mat, [o.xb - 13 - e, 2, z0 + 3], [e, Ld, bh], et("d")));
      acc.pieces.push(boite("Avant de tiroir", mat, [o.xa + 13 + e, 2, z0 + 3], [bw - 2 * e, e, bh], et("av")));
      acc.pieces.push(boite("Arrière de tiroir", mat, [o.xa + 13 + e, 2 + Ld - e, z0 + 3], [bw - 2 * e, e, bh], et("ar")));
      acc.pieces.push(boite("Fond de tiroir", "hdf3", [o.xa + 13, 2, z0], [bw, Ld, 3], et("f")));
      var fa = boite("Façade de tiroir", op.mat || mat, [o.g, -e, zf], [o.d - o.g, e, hf], et("fa", { ex: [0, -X * 1.8, 0], chant: 2 * (o.d - o.g + hf) })); if (op.teinte) fa.teinte = op.teinte; acc.pieces.push(fa);
      var po = { ex: [0, -X * 1.8, 0], avec: base + ".fa", cle: undefined };
      if (op.poignee !== "poussoir") acc.pieces.push(poignee(op.poignee, o.mx, -e, op.poignee === "bouton" ? zf + hf / 2 : zf + hf * 0.62 + 6, false, o.d - o.g, et("po", po)));
      acc.poigneesT[op.poignee] = (acc.poigneesT[op.poignee] || 0) + 1; acc.coul[Ld] = (acc.coul[Ld] || 0) + 1; acc.tiroirs.push([base, Ld, op.poignee]);
    }
    return nt;
  }
  // Les poignées des tiroirs dans la liste d'achats. Un tiroir « Push to open » n'en a pas : un poussoir au fond de sa case, le même que
  // pour une porte.
  function acheterPoigneesT(acc, quinc) {
    Object.keys(acc.poigneesT).forEach(function (k) {
      var n = acc.poigneesT[k], deja = quinc.filter(function (x) { return x.nom === POIGNEES_TIROIR[k].nom; })[0]; if (deja) { deja.qte += n; deja.note = "un par porte, du côté qui s'ouvre, et un au fond de chaque tiroir"; } else quinc.push(k === "poussoir" ? { nom: POIGNEES_TIROIR[k].nom, qte: n, note: "un au fond de chaque tiroir" } : { nom: POIGNEES_TIROIR[k].nom, qte: n });
    });
  }
  function direTiroirs(acc) { return acc.poigneesT.poussoir ? " Tiroirs « Push to open » : visse un poussoir au fond de la case, au milieu, face au dos du tiroir, et garde 3 mm entre la façade et le meuble pour pouvoir appuyer." : ""; }

  // ------------------------------------------------------------ vues de côté et de dessus
  // pr.profil : le côté droit, points [profondeur (0 avant, 1 mur), hauteur (0 sol, 1 haut)] ; pr.profilG : le côté gauche,
  // dans le même repère. pr.dessus : le dessus, points [largeur (0 gauche, 1 droite), profondeur (0 avant, 1 mur)] ;
  // pr.dessous : le dessous, dans le même repère. Une vue absente reprend celle d'en face ; sans aucune, le meuble garde
  // la même profondeur partout. Quand deux vues opposées diffèrent, la forme passe de l'une à l'autre en ligne droite
  // (d'un côté à l'autre, du bas vers le haut). Une vue est un contour libre : le dos peut suivre un mur pas droit.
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
  // autre : la vue d'en face (côté gauche pour le droit, dessous pour le dessus). À deux, elles remplissent la boîte :
  // l'une peut être moins profonde que l'autre (un dessus qui dépasse du dessous).
  function verifierVue(pts, sorte, autre) {
    if (!pts || pts.length < 3) return [];
    var m = [], xs = pts.map(function (q) { return q[0]; }), ys = pts.map(function (q) { return q[1]; });
    var prof = (autre && autre.length >= 3 ? pts.concat(autre) : pts).map(function (q) { return q[sorte === "cote" ? 0 : 1]; });
    var mn = function (a) { return Math.min.apply(null, a); }, mx = function (a) { return Math.max.apply(null, a); };
    var aire = Math.abs(aire2(pts)), c = sorte === "cote";
    for (var i = 0; i < pts.length; i++) for (var j = i + 2; j < pts.length; j++) {
      if (i === 0 && j === pts.length - 1) continue;
      if (croise(pts[i], pts[(i + 1) % pts.length], pts[j], pts[(j + 1) % pts.length])) { m.push("Le contour se croise lui-même : déplace un point."); i = pts.length; break; }
    }
    // La vue remplit sa boîte : c'est elle qui porte les cotes communes avec les autres vues.
    if (c ? mn(ys) > 0.01 || mx(ys) < 0.99 : mn(xs) > 0.01 || mx(xs) < 0.99) m.push(c ? "Vue de côté : la hauteur doit être celle de la vue de face." : "Vue de dessus : la largeur doit être celle de la vue de face.");
    if (mn(prof) > 0.01 || mx(prof) < 0.99) m.push((c ? "Vue de côté" : "Vue de dessus") + " : la forme doit aller de l'avant jusqu'au mur (profondeur totale)" + (autre && autre.length >= 3 ? ", elle ou la vue d'en face." : "."));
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
  // Un polygone sans points doublés, sans points alignés ni allers-retours (après une découpe).
  function nettoyer(poly) {
    var r = [];
    poly.forEach(function (q) { var d = r[r.length - 1]; if (!d || Math.hypot(q[0] - d[0], q[1] - d[1]) > 0.05) r.push(q); });
    while (r.length > 1 && Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]) <= 0.05) r.pop();
    for (var garde = 0, change = true; change && garde < 60; garde++) {
      change = false;
      for (var i = 0; i < r.length && r.length > 3; i++) {
        var a = r[(i - 1 + r.length) % r.length], b = r[i], c = r[(i + 1) % r.length];
        var l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
        if (l1 < 0.05 || l2 < 0.05 || Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 1e-4 * l1 * l2) { r.splice(i, 1); i--; change = true; }
      }
    }
    return r;
  }
  function tourne2(pts) { return pts.map(function (q) { return [q[1], q[0]]; }); }
  // Un contour bâti par tranches selon sa 2e coordonnée : ss, les cotes où il change ; f(s), son [début, fin] à la cote s (null : rien).
  function parTranches(ss, f) {
    ss = ss.slice().sort(function (a, b) { return a - b; }).filter(function (x, i, l) { return !i || x - l[i - 1] > 1e-6; });
    var av = [], ar = [];
    for (var k = 0; k + 1 < ss.length; k++) {
      var s0 = ss[k], s1 = ss[k + 1], e = Math.min(0.01, (s1 - s0) / 4);
      [[s0 + e, s0], [s1 - e, s1]].forEach(function (c) {
        var r = f(c[0]); if (!r || r[1] - r[0] < 1e-6) return;
        av.push([r[0], c[1]]); ar.push([r[1], c[1]]);
      });
    }
    return nettoyer(av.concat(ar.reverse()));
  }
  function cotes2(P) { return P.map(function (q) { return q[1]; }); }
  // Le contour à mi-chemin entre A (t = 0) et B (t = 1), lus tous deux par tranches selon leur 2e coordonnée.
  function melange(A, B, t) {
    return parTranches(cotes2(A).concat(cotes2(B)), function (s) {
      var a = coupe(A, s), b = coupe(B, s); return a && b ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : null;
    });
  }
  // Ce que couvrent deux contours posés l'un sur l'autre (une séparation posée pile sur un décrochement ferme la partie la plus profonde).
  function reunion(A, B) {
    return parTranches(cotes2(A).concat(cotes2(B)), function (s) {
      var a = coupe(A, s), b = coupe(B, s); return a && b ? [Math.min(a[0], b[0]), Math.max(a[1], b[1])] : a || b;
    });
  }

  // ------------------------------------------------------------ deux vues opposées
  // Deux vues opposées dessinées à la main (côté droit et côté gauche, dessus et dessous) ne sont jamais tout à fait
  // pareilles. Prises pour deux formes voulues, elles étaient reliées en ligne droite : un meuble en L se retrouvait
  // avec un dessus à quatre côtés et une diagonale.
  // Le plus grand écart entre deux contours (fractions du cadre).
  function ecartVues(A, B) {
    function points(P) { var r = []; P.forEach(function (a, i) { var b = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.04)); for (var k = 0; k < n; k++) r.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }); return r; }
    function loin(P, Q) { return points(P).reduce(function (m, p) { var d = 1e9; Q.forEach(function (a, i) { d = Math.min(d, distSeg(p, a, Q[(i + 1) % Q.length])); }); return Math.max(m, d); }, 0); }
    return Math.max(loin(A, B), loin(B, A));
  }
  // La même vue lue dans l'autre sens : l'avant à la place du mur pour un côté, la gauche à la place de la droite pour le dessus.
  function retourner(P) { return P.map(function (q) { return [Math.round((1 - q[0]) * 1e5) / 1e5, q[1]]; }).reverse(); }
  var PRESQUE = 0.13;
  // Ce que sont l'une pour l'autre deux vues opposées : "pareilles" (à la main près), "retournee" (la deuxième est dessinée
  // dans le même sens que la première, sans tenir compte du miroir), ou "" (deux formes différentes, voulues).
  function comparerVues(a, b) {
    if (!a || !b || a.length < 3 || b.length < 3) return "";
    if (JSON.stringify(a) === JSON.stringify(b)) return "";
    var e = ecartVues(a, b), r = ecartVues(a, retourner(b));
    if (e <= PRESQUE) return "pareilles";
    return r <= PRESQUE && e > r + 0.08 ? "retournee" : "";
  }
  var PAIRES = [["profil", "profilG", "Le côté gauche", "le côté droit"], ["dessus", "dessous", "Le dessous", "le dessus"]];
  function penche(a, b) { return Math.abs(a[0] - b[0]) > 1e-3 && Math.abs(a[1] - b[1]) > 1e-3; }
  function nbBiais(P) { return P.filter(function (a, i) { return penche(a, P[(i + 1) % P.length]); }).length; }
  // Le même tracé, coin pour coin : le rang dans B de chaque coin de A, ou null.
  function memeTrace(A, B) {
    if (!A || !B || A.length !== B.length) return null; var bon = null, m = 0.2;
    A.forEach(function (_, s) { var d = Math.max.apply(null, A.map(function (p, i) { var q = B[(i + s) % B.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]); })); if (d < m) { m = d; bon = s; } });
    return bon == null ? null : A.map(function (_, i) { return (i + bon) % B.length; });
  }
  // La forme commune à deux vues opposées dessinées à la main : un bord qui penche dans l'une et pas dans l'autre est droit
  // (la main a tremblé) ; un biais voulu se voit dans les deux.
  function commune(A, B) {
    var t = memeTrace(A, B); if (!t) return A.length + nbBiais(A) <= B.length + nbBiais(B) ? A : B;
    var R = A.map(function (p) { return p.slice(); });
    A.forEach(function (_, i) {
      var j = (i + 1) % A.length, k = Math.abs(R[i][0] - R[j][0]) < Math.abs(R[i][1] - R[j][1]) ? 0 : 1; if (!penche(R[i], R[j]) || penche(B[t[i]], B[t[j]])) return;
      var v = [R[i][k], R[j][k]], x = Math.min(v[0], v[1]) < 0.001 ? 0 : Math.max(v[0], v[1]) > 0.999 ? 1 : (v[0] + v[1]) / 2; R[i][k] = R[j][k] = x;
    });
    return contourSimple(R.map(function (p) { return [p[0] * 1000, p[1] * 1000]; })) ? R : A;
  }
  function profonde(P, k) { var v = P.map(function (q) { return q[k === "profil" ? 0 : 1]; }); return Math.min.apply(null, v) <= 0.01 && Math.max.apply(null, v) >= 0.99; }
  function plein4(P) { return !P || (P.length === 4 && !nbBiais(P) && Math.abs(aire2(P)) > 0.99); }
  // Donne la même forme aux vues opposées qui se ressemblent. Rend ce qui a été fait, en phrases.
  // voulues : les paires (par leur première vue) dont la différence est dessinée exprès et ne s'efface pas.
  function accorderVues(pr, voulues) {
    var dit = [];
    PAIRES.forEach(function (c) {
      if (pr[c[0]] && JSON.stringify(pr[c[0]]) === JSON.stringify(pr[c[1]])) { pr[c[1]] = null; return; }
      if ((voulues || []).indexOf(c[0]) >= 0 && pr[c[0]] && pr[c[1]]) return;
      var a = pr[c[0]], b = pr[c[1]], q = comparerVues(a, b) || (a && b && JSON.stringify(a) !== JSON.stringify(b) && memeTrace(a, b) ? "pareilles" : ""); if (!q) return;
      if (q === "pareilles") {
        // Un dessus posé en retrait et un dessous complet : la forme commune va de l'avant au mur. Restée en retrait, elle ne comptait plus
        // du tout, et le meuble perdait son décroché.
        var R = commune(a, b); if (!profonde(R, c[0])) R = [a, b].filter(function (P) { return profonde(P, c[0]); })[0]; if (!R) return;
        pr[c[0]] = plein4(R) ? null : R;
      }
      pr[c[1]] = null;
      dit.push(c[2] + (q === "pareilles" ? " était presque comme " + c[3] + " : ils ont maintenant la même forme." : " était dessiné dans le même sens que " + c[3] + " : il est remis à l'endroit, et ils ont la même forme."));
    });
    return dit;
  }
  // Le premier décrochement d'une vue : k = 0, un bord debout (la largeur où un L change) ; 1, un bord couché (la hauteur). 0 : aucun.
  function cranDe(P, k) { var v = 0; (P || []).forEach(function (a, i) { var b = P[(i + 1) % P.length]; if (Math.abs(a[k] - b[k]) < 0.012 && a[k] > 0.12 && a[k] < 0.88 && Math.abs(a[1 - k] - b[1 - k]) > 0.1) v = v || (a[k] + b[k]) / 2; }); return v; }
  // Deux vues opposées vraiment différentes : où la forme passe de l'une à l'autre. pr.raccord = { cotes, x, plans, z } :
  // "marche" (un décrochement franc, à la fraction x de la largeur ou z de la hauteur) ou "biais" (en ligne droite, l'ancien calcul).
  // Un nouveau dessin prend le décrochement, posé sur la séparation ou l'étagère la plus proche du milieu.
  function raccorder(pr) {
    var s = (pr.dessin && pr.dessin.segments) || [], r = pr.raccord || {};
    function proche(k) {
      var l = s.filter(function (q) { return Math.abs(q.a[k] - q.b[k]) < 1e-3 && Math.abs(q.a[1 - k] - q.b[1 - k]) > 0.8 && q.a[k] > 0.12 && q.a[k] < 0.88; }).map(function (q) { return q.a[k]; });
      return l.sort(function (a, b) { return Math.abs(a - 0.5) - Math.abs(b - 0.5); })[0] || 0.5;
    }
    // Un L vu de dessus : les deux côtés se rejoignent à son décrochement. Un L vu de côté : dessus et dessous se rejoignent au sien.
    if (pr.profil && pr.profilG && !r.cotes) { r.cotes = "marche"; r.x = cranDe(pr.dessus, 0) || proche(0); }
    if (pr.dessus && pr.dessous && !r.plans) { r.plans = "marche"; r.z = cranDe(pr.profil || pr.profilG, 1) || proche(1); }
    if (r.cotes || r.plans) pr.raccord = r;
  }
  // Le meuble dessiné a-t-il un décrochement (un L vu de dessus, un bas plus profond que le haut) ?
  function decroche(pr) {
    if (pr.gen !== "dessin" || !(pr.profil || pr.profilG || pr.dessus || pr.dessous)) return false;
    var FM = formes(pr, pr.params.L, pr.params.H, pr.params.P); return !!(FM.sauts().length || FM.etages().length);
  }
  // Les ailes d'un L vu de dessus, et de quel côté elles s'ouvrent d'office : vers l'intérieur si l'aile est plus longue que large
  // (Nico, 02/01/2027), sinon par le bout.
  function ailesDe(pr) { return pr.gen !== "dessin" || !(pr.dessus || pr.dessous || pr.profil || pr.profilG || pr.zones) ? [] : formes(pr, pr.params.L, pr.params.H, pr.params.P - (pr.params.fond === "hdf" ? 3 : 0)).ailes(); }
  function aileAuto(pr) { var l = ailesDe(pr); return l.length && l.every(function (a) { return a.y1 - a.y0 > a.x1 - a.x0; }) ? "interieur" : ""; }
  // Le dos d'un plan vu de dessus (x, y vers le mur) : ses bords tournés vers le mur, de gauche à droite.
  // Un bord qui file surtout vers l'avant (plus de 45°) est un côté, pas un dos : un mur de côté qui n'est pas d'équerre.
  function dosDe(plan) {
    var Q = aire2(plan) < 0 ? plan.slice().reverse() : plan, YX = tourne2(Q), l = [];
    for (var i = 0; i < Q.length; i++) {
      var a = Q[i], b = Q[(i + 1) % Q.length]; if (b[0] - a[0] > -0.5 || a[0] - b[0] < Math.abs(b[1] - a[1])) continue;
      var c = coupe(YX, (a[0] + b[0]) / 2); if (c && Math.abs(c[1] - (a[1] + b[1]) / 2) < 0.5) l.push({ a: b, b: a });
    }
    return l.sort(function (p, q) { return p.a[0] - q.a[0]; });
  }
  // Les zones d'un meuble dessiné : pr.zones = [{ k, s: "H" (un niveau) ou "V" (une colonne), a, b (de 0 à 1, entre deux traits de la
  // face), c (sa forme : [largeur, profondeur] pour un niveau, [profondeur, hauteur] pour une colonne ; null : toute la tranche), vide }].
  // Les lignes où une tranche peut commencer ou finir : k = 1, les hauteurs ; 0, les largeurs. Elles viennent de la face, et des
  // décrochements que montrent les côtés (dans la hauteur) ou le dessus (dans la largeur).
  function lignesDe(pr, k) {
    var d = pr.dessin || {}, C = d.contour || [], l = [0, 1];
    (k ? [pr.profil, pr.profilG] : [pr.dessus, pr.dessous]).forEach(function (P) { (P || []).forEach(function (a, i) { var b = P[(i + 1) % P.length]; if (Math.abs(a[k] - b[k]) < 0.01 && Math.abs(a[1 - k] - b[1 - k]) > 0.08) l.push((a[k] + b[k]) / 2); }); });
    C.forEach(function (a, i) { var b = C[(i + 1) % C.length]; if (Math.abs(a[k] - b[k]) < 0.02) l.push((a[k] + b[k]) / 2); });
    (d.segments || []).forEach(function (s) { if (Math.abs(s.a[k] - s.b[k]) < 0.02 && Math.abs(s.a[1 - k] - s.b[1 - k]) > 0.08) l.push((s.a[k] + s.b[k]) / 2); });
    return l.sort(function (a, b) { return a - b; }).filter(function (v, i, t) { return !i || v - t[i - 1] > 0.025; });
  }
  function zonesCalees(pr) {
    if (pr.gen !== "dessin" || !pr.zones || !pr.zones.length) return [];
    return pr.zones.map(function (z) {
      var l = lignesDe(pr, z.s === "H" ? 1 : 0); function pres(v) { var b = v, m = 0.06; l.forEach(function (x) { if (Math.abs(x - v) < m) { m = Math.abs(x - v); b = x; } }); return b; }
      return { k: z.k, s: z.s, a: pres(z.a), b: pres(z.b), c: z.c, vide: z.vide };
    }).filter(function (z) { return z.b - z.a > 0.02 && (z.vide || z.c && z.c.length > 2); });
  }
  // Les formes d'un meuble de largeur L, hauteur H, profondeur D (sans le fond).
  function formes(pr, L, H, D) {
    function vue(pts, sorte, sx, sy, autre) { return pts && pts.length >= 3 && !verifierVue(pts, sorte, autre).length ? pts.map(function (q) { return [q[0] * sx, q[1] * sy]; }) : null; }
    function autre(a, b) { return !!(a && b && JSON.stringify(a) !== JSON.stringify(b)); }
    var cD = vue(pr.profil, "cote", D, H, pr.profilG), cG = vue(pr.profilG, "cote", D, H, pr.profil), dH = vue(pr.dessus, "dessus", L, D, pr.dessous), dB = vue(pr.dessous, "dessus", L, D, pr.dessus);
    var cote = cD || cG, coteG = cG || cD, dessus = dH || dB, dessous = dB || dH;
    var varieC = autre(cD, cG), varieP = autre(dH, dB);
    var dessusYX = dessus ? tourne2(dessus) : null, dessousYX = dessous ? tourne2(dessous) : null;
    // Le décrochement entre deux vues opposées différentes : la largeur ou la hauteur où l'on passe de l'une à l'autre (null : en ligne droite).
    var rac = pr.raccord || {};
    var xm = varieC && rac.cotes === "marche" ? borne(rac.x > 0 ? rac.x : 0.5, 0.04, 0.96) * L : null;
    // Jusqu'à la 1.71, faute d'étagère dessinée, cette hauteur était mise à la moitié : elle suit le décrochement des côtés s'il y en a un.
    var rz = rac.z > 0 && rac.z !== 0.5 ? rac.z : cranDe(pr.profil || pr.profilG, 1) || 0.5;
    var zm = varieP && rac.plans === "marche" ? borne(rz, 0.04, 0.96) * H : null;
    // Les niveaux et les colonnes dessinés à part (pr.zones) : chaque tranche a sa propre forme. niv : les tranches dans la hauteur, leur
    // forme vue de dessus ; col : dans la largeur, leur forme vue de côté. Q : points [profondeur, largeur ou hauteur].
    // absents : là où une tranche ne laisse rien. Au bord, le contour du meuble se creuse ; au milieu, c'est une niche ouverte, sans fond.
    var niv = null, col = null, absents = [], creuse = null, ouverts = [], flottants = [], ZS = zonesCalees(pr), ep0 = (MAT[pr.params.mat] || MAT.mela18).ep;
    if (ZS.length) {
      niv = tranches("H", H, L, varieP ? zm == null ? H / 2 : zm : null, dessousYX, dessusYX); col = tranches("V", L, H, varieC ? xm == null ? L / 2 : xm : null, coteG, cote);
      creuserFace();
    }
    function tranches(s, T, U, m, A, B) {
      var zs = ZS.filter(function (z) { return z.s === s; }); if (!zs.length) return null;
      var ss = [0, T].concat(m == null ? [] : [m]), R = [[0, 0], [D, 0], [D, U], [0, U]], l = []; zs.forEach(function (z) { ss.push(z.a * T, z.b * T); });
      ss = ss.sort(function (a, b) { return a - b; }).filter(function (v, i, t) { return !i || v - t[i - 1] > 2; });
      for (var i = 0; i + 1 < ss.length; i++) {
        var c = (ss[i] + ss[i + 1]) / 2, Q = (m == null ? B || A : c < m ? A : B) || R, d = l[l.length - 1];
        zs.forEach(function (z) { if (z.a * T < c && z.b * T > c) Q = tailler(Q, z, s, ss[i], ss[i + 1], U); });
        if (d && JSON.stringify(d.Q) === JSON.stringify(Q)) d.b = ss[i + 1]; else l.push({ a: ss[i], b: ss[i + 1], Q: Q });
      }
      return l;
    }
    // La forme Q d'une tranche, une fois la zone dessinée dedans : gardée (pleine) ou retirée (vide).
    function tailler(Q, z, s, t0, t1, U) {
      function absent(u0, u1) { absents.push(s === "H" ? { x0: u0, x1: u1, z0: t0, z1: t1 } : { x0: t0, x1: t1, z0: u0, z1: u1 }); }
      if (!z.c || z.c.length < 3) { if (z.vide) { absents.push(s === "H" ? { x0: 0, x1: U, z0: t0, z1: t1, tout: true } : { x0: t0, x1: t1, z0: 0, z1: U, tout: true }); } return Q; }
      var Z = z.c.map(function (q) { return s === "H" ? [q[1] * D, q[0] * U] : [q[0] * D, q[1] * U]; }), ss = cotes2(Q).concat(cotes2(Z), [0, U]), trou = [];
      Q.forEach(function (a, i) { var b = Q[(i + 1) % Q.length]; Z.forEach(function (c, j) { var d = Z[(j + 1) % Z.length]; if (!croise(a, b, c, d)) return; var x = inter2(a, [b[0] - a[0], b[1] - a[1]], c, [d[0] - c[0], d[1] - c[1]]); if (x) ss.push(x[1]); }); });
      function reste(u) {   // [avant, arrière] qui reste à cette place ; null : rien
        var r = coupe(Q, u), q = coupe(Z, u); if (!r) return null; var v = r;
        if (!z.vide) v = q ? [Math.max(r[0], q[0]), Math.min(r[1], q[1])] : null;
        else if (q) { if (q[0] <= r[0] + 20) v = [Math.max(r[0], q[1]), r[1]]; else if (q[1] >= r[1] - 20) v = [r[0], Math.min(r[1], q[0])]; else flottants.push(z); }
        return v && v[1] - v[0] >= 40 ? v : null;
      }
      ss = ss.map(function (v) { return borne(v, 0, U); }).sort(function (a, b) { return a - b; }).filter(function (v, i, t) { return !i || v - t[i - 1] > 1; });
      for (var i = 0; i + 1 < ss.length; i++) if (!reste((ss[i] + ss[i + 1]) / 2)) { var d = trou[trou.length - 1]; if (d && Math.abs(d[1] - ss[i]) < 2) d[1] = ss[i + 1]; else trou.push([ss[i], ss[i + 1]]); }
      trou.forEach(function (r) { if (r[0] < 30) r[0] = 0; if (r[1] > U - 30) r[1] = U; if (r[1] - r[0] >= 40) absent(r[0], r[1]); });
      var N = parTranches(ss, function (u) { return reste(u) || coupe(Q, u); }); return N.length > 2 ? N : Q;
    }
    // Un vide qui touche le bord creuse le contour vu de face, si le meuble reste d'un seul morceau.
    function creuserFace() {
      var C = ((pr.dessin && pr.dessin.contour) || [[0, 0], [1, 0], [1, 1], [0, 1]]).map(function (q) { return [q[0] * L, q[1] * H]; }), S = (pr.dessin && pr.dessin.segments) || []; if (aire2(C) < 0) C.reverse();
      // Sur un trait dessiné, le panneau garde son milieu sur le trait.
      function bord(v, k, sens) { var T = k ? H : L, m = null; if (v < 1 || v > T - 1) return v; S.forEach(function (s) { if (Math.abs(s.a[k] - s.b[k]) * T > 20) return; var w = (s.a[k] + s.b[k]) / 2 * T; if (Math.abs(w - v) < 40 && (m == null || Math.abs(w - v) < Math.abs(m - v))) m = w; }); return m == null ? v : m + sens * ep0 / 2; }
      function retire(C, c, k) {   // k = 0 : le vide part d'un côté (gauche ou droite) ; 1 : du bas ou du haut
        var P = k ? tourne2(C) : C, a = k ? c.z0 : c.x0, b = k ? c.z1 : c.x1, u = k ? c.x0 : c.z0, v = k ? c.x1 : c.z1, T = k ? H : L, debut = a < 1; if (debut === (b > T - 1)) return null;
        var N = parTranches(cotes2(P).concat([u, v]), function (s) { var r = coupe(P, s); if (!r || s < u || s > v) return r; r = debut ? [Math.max(r[0], b), r[1]] : [r[0], Math.min(r[1], a)]; return r[1] - r[0] > 40 ? r : null; });
        if (k) N = tourne2(N); if (N.length < 4) return null; if (aire2(N) < 0) N.reverse();
        var X0 = cotes2(tourne2(N)), Z0 = cotes2(N), perdu = aire2(C) - aire2(N);
        return contourSimple(N) && Math.min.apply(null, X0) < 2 && Math.max.apply(null, X0) > L - 2 && Math.min.apply(null, Z0) < 2 && Math.max.apply(null, Z0) > H - 2 && perdu > 0 && perdu < 1.02 * (c.x1 - c.x0) * (c.z1 - c.z0) ? N : null;
      }
      absents.forEach(function (c) {
        var d = { x0: bord(c.x0, 0, 1), x1: bord(c.x1, 0, -1), z0: bord(c.z0, 1, 1), z1: bord(c.z1, 1, -1) }, N = c.tout ? null : retire(C, d, 0) || retire(C, d, 1); if (N) { C = N; creuse = N; } else ouverts.push(c);
      });
    }
    function couches(l, a, b) { var r = l.filter(function (t) { return Math.min(t.b, b) - Math.max(t.a, a) > 0.5; }); if (r.length) return r; var m = (a + b) / 2; return [l.filter(function (t) { return m <= t.b; })[0] || l[l.length - 1]]; }
    function unies(l) { return l.slice(1).reduce(function (Q, t) { return reunion(Q, t.Q); }, l[0].Q); }
    // [avant, arrière] d'un contour sur toute la plage a0..a1 de sa 2e coordonnée : ce qui est commun (strict) ou l'avant le plus avancé.
    // Où regarder entre a0 et a1 : régulièrement, et de part et d'autre de chaque coin (un poteau étroit ne passe pas entre deux mesures).
    function reperes(poly, a0, a1) {
      // Une plage plus fine qu'un millimètre (un panneau qui penche, mesuré au ras d'un décrochement) se lit en son milieu : ramenée
      // d'un demi-millimètre, la mesure passait de l'autre côté de la marche, et un côté en L devenait une diagonale.
      if (a1 - a0 < 1) { var b = cotes2(poly); return [borne((a0 + a1) / 2, Math.min.apply(null, b) + 0.01, Math.max.apply(null, b) - 0.01)]; }
      var l = []; for (var k = 0; k <= 6; k++) l.push(Math.min(Math.max(a0 + (a1 - a0) * k / 6, a0 + 0.5), a1 - 0.5));
      poly.forEach(function (q) { [-0.5, 0.5].forEach(function (d) { var t = q[1] + d; if (t > a0 + 0.5 && t < a1 - 0.5) l.push(t); }); });
      return l;
    }
    function plage(poly, a0, a1) {
      var r = [0, D]; if (!poly) return r;
      reperes(poly, a0, a1).forEach(function (t) { var c = coupe(poly, t); if (c) { r[0] = Math.max(r[0], c[0]); r[1] = Math.min(r[1], c[1]); } });
      return r;
    }
    function avantMin(poly, a0, a1) {
      var r = D; if (!poly) return 0;
      reperes(poly, a0, a1).forEach(function (t) { var c = coupe(poly, t); if (c) r = Math.min(r, c[0]); });
      return r;
    }
    function entre(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    // Ce que les côtés laissent à la largeur x, entre les hauteurs z0 et z1 ; ce que dessus et dessous laissent à la hauteur z, entre x0 et x1.
    function parCotes(x, z0, z1) { return xm != null ? plage(x < xm ? coteG : cote, z0, z1) : varieC ? entre(plage(coteG, z0, z1), plage(cote, z0, z1), x / L) : plage(cote, z0, z1); }
    // Sous un flanc en biais, la vue de dessus n'a presque plus de profondeur : on mesure entre les flancs.
    function serre(x0, x1) { var a = bG ? Math.max(x0, bG.a[0], bG.b[0]) : x0, b = bD ? Math.min(x1, bD.a[0], bD.b[0]) : x1; return a < b - 1 ? [a, b] : [x0, x1]; }
    function parPlans(z, x0, x1) { var x = serre(x0, x1); return zm != null ? plage(z < zm ? dessousYX : dessusYX, x[0], x[1]) : varieP ? entre(plage(dessousYX, x[0], x[1]), plage(dessusYX, x[0], x[1]), z / H) : plage(dessusYX, x[0], x[1]); }
    function corde(x0, x1, z0, z1) {
      var sx = serre(x0, x1), l = (col ? couches(col, x0, x1).map(function (t) { return plage(t.Q, z0, z1); }) : [parCotes(x0, z0, z1), parCotes(x1, z0, z1)])
        .concat(niv ? couches(niv, z0, z1).map(function (t) { return plage(t.Q, sx[0], sx[1]); }) : [parPlans(z0, x0, x1), parPlans(z1, x0, x1)]);
      return [Math.max.apply(null, l.map(function (c) { return c[0]; })), Math.min.apply(null, l.map(function (c) { return c[1]; }))];
    }
    function avantC(x, z0, z1) { return xm != null ? avantMin(x < xm ? coteG : cote, z0, z1) : varieC ? avantMin(coteG, z0, z1) + (avantMin(cote, z0, z1) - avantMin(coteG, z0, z1)) * x / L : avantMin(cote, z0, z1); }
    function avantP(z, x0, x1) { var x = serre(x0, x1); x0 = x[0]; x1 = x[1]; return zm != null ? avantMin(z < zm ? dessousYX : dessusYX, x0, x1) : varieP ? avantMin(dessousYX, x0, x1) + (avantMin(dessusYX, x0, x1) - avantMin(dessousYX, x0, x1)) * z / H : avantMin(dessusYX, x0, x1); }
    // Les décrochements d'un contour : plan, ses points [t, profondeur] ; YX, les mêmes à l'envers ; T, l'étendue de t.
    // Rend { t, avant } : avant = -1 quand la partie profonde est avant t (à gauche, en bas), 1 quand elle est après.
    // dos : les décrochements du dos comptent aussi, s'ils ne sont pas une simple entaille de plinthe.
    function marches(plan, YX, T, dos) {
      var l = [];
      plan.forEach(function (a, i) {
        var b = plan[(i + 1) % plan.length], t = a[0]; if (Math.abs(a[0] - b[0]) > 0.5 || Math.abs(a[1] - b[1]) < 30 || t < 40 || t > T - 40) return;
        var g = coupe(YX, t - 1), d = coupe(YX, t + 1); if (!g || !d || l.some(function (s) { return Math.abs(s.t - t) < 40; })) return;
        if (Math.abs(g[0] - d[0]) >= 30) l.push({ t: t, avant: g[0] < d[0] ? -1 : 1 });
        else if (dos && Math.abs(g[1] - d[1]) >= 60 && t > 150 && t < T - 150) l.push({ t: t, avant: g[1] > d[1] ? -1 : 1 });
      });
      return l;
    }
    // Deux vues opposées différentes qui se rejoignent en t : laquelle des deux avance le plus (0 : l'une ici, l'autre là).
    function ecartsDe(A, B, t, S, T) {
      var g = false, d = false; if (t < 40 || t > T - 40) return null;
      for (var k = 0; k <= 12; k++) { var s = Math.min(Math.max(S * k / 12, 1), S - 1), a = coupe(A, s), b = coupe(B, s); if (a && b) { if (a[0] < b[0] - 30) g = true; if (b[0] < a[0] - 30) d = true; } }
      return g || d ? { t: t, avant: g && d ? 0 : g ? -1 : 1 } : null;
    }
    // Entre deux tranches qui se suivent, le dos compte aussi.
    function ecartsTranches(l, S, T) {
      var r = []; l.forEach(function (c, i) {
        var n = l[i + 1], g = false, d = false; if (!n || c.b < 40 || c.b > T - 40) return;
        for (var k = 0; k <= 12; k++) { var s = Math.min(Math.max(S * k / 12, 1), S - 1), a = coupe(c.Q, s), b = coupe(n.Q, s); if (a && b) { if (a[0] < b[0] - 30 || a[1] > b[1] + 60) g = true; if (b[0] < a[0] - 30 || b[1] > a[1] + 60) d = true; } }
        if (g || d) r.push({ t: c.b, avant: g && d ? 0 : g ? -1 : 1 });
      }); return r;
    }
    // Les marches de chaque tranche, d'un seul tenant quand elles se suivent. de, a : d'où à où (rien : d'un bout à l'autre).
    function marchesTranches(l, T, S, dos, de, a) {
      var r = []; l.forEach(function (c) {
        marches(tourne2(c.Q), c.Q, T, dos).forEach(function (m) {
          var q = r.filter(function (o) { return o.avant === m.avant && Math.abs(o.t - m.t) < 40 && Math.abs(o[a] - c.a) < 1; })[0];
          if (q) { q[a] = c.b; q.t = m.avant < 0 ? Math.min(q.t, m.t) : Math.max(q.t, m.t); } else { var n = { t: m.t, avant: m.avant }; n[de] = c.a; n[a] = c.b; r.push(n); }
        });
      });
      r.forEach(function (o) { if (o[de] < 1 && o[a] > S - 1) { delete o[de]; delete o[a]; } }); return r;
    }
    var loin = 1e6;
    // Un mur de côté qui n'est pas d'équerre : le flanc du meuble le suit, d'un seul tenant, d'un angle à l'autre. C'est le bord extérieur
    // de la vue de dessus : tout le meuble est du même côté de lui. La marche d'un L ou le creux du dos n'en sont pas, même tournés
    // du même côté. Un bord brisé de quelques centimètres garde un flanc droit, posé au plus près sans jamais entrer dans le mur.
    function bordSeul(P, gauche) {
      var n = P.length, sens = aire2(P) < 0 ? -1 : 1, k = gauche ? -1 : 1, bons = [], suites = [];
      function versCote(i) { var a = P[i % n], b = P[(i + 1) % n], dy = b[1] - a[1]; return Math.abs(dy) > Math.abs(b[0] - a[0]) && (dy * sens < 0) === gauche; }
      for (var i = 0; i < n; i++) {
        if (!versCote(i) || versCote(i + n - 1)) continue;
        var s = [P[i]]; for (var j = i; versCote(j) && s.length <= n; j++) s.push(P[(j + 1) % n]);
        suites.push(s[0][1] > s[s.length - 1][1] ? s.reverse() : s);
      }
      suites.forEach(function (s) {
        var t = droiteDe(s, k), m, vide;
        function jour(q) { m = (t[1][0] - t[0][0]) / (t[1][1] - t[0][1]); return (q[0] - t[0][0] - m * (q[1] - t[0][1])) * k; }
        if (P.some(function (q) { return s.indexOf(q) < 0 && jour(q) > 1; })) return;
        // Un grand pan coupé : le côté garde le plus long des pans, s'il reste assez profond pour porter les étagères.
        vide = Math.max.apply(null, s.map(jour));
        if (vide > 80) {
          var droite = t, mieux = D * 0.35;
          s.slice(1).forEach(function (b, j) { var a = s[j], l = b[1] - a[1]; t = [a, b]; if (l > mieux && !P.some(function (q) { return jour(q) > 1; })) { mieux = l; droite = t; } });
          t = droite;
        }
        bons.push({ a: t[0], b: t[1], jour: t[0][1] === s[0][1] && t[1][1] === s[s.length - 1][1] ? vide : 0, loin: Math.max.apply(null, s.map(function (q) { return q[0] * k; })) * k });
      });
      return bons.length === 1 ? bons[0] : null;
    }
    // La droite la plus proche d'une suite de points rangés du devant vers le dos, sans la dépasser du côté k (1 : vers la droite, -1 : vers la gauche).
    function droiteDe(s, k) {
      var h = [], y0 = s[0][1], y1 = s[s.length - 1][1], ym = (y0 + y1) / 2;
      function pente(a, b) { return (b[0] - a[0]) / (b[1] - a[1]); }
      s.forEach(function (q) { q = [q[0] * k, q[1]]; while (h.length > 1 && pente(h[h.length - 2], h[h.length - 1]) >= pente(h[h.length - 1], q)) h.pop(); h.push(q); });
      var i = 0; while (i + 2 < h.length && h[i + 1][1] < ym) i++;
      var p = h[i], m = pente(h[i], h[i + 1]);
      // Un creux au milieu du mur : la droite passe par lui, la plus d'équerre possible.
      for (var j = 1; j + 1 < h.length; j++) if (Math.abs(h[j][1] - ym) < (y1 - y0) * 0.1) { p = h[j]; m = Math.min(Math.max(0, pente(h[j - 1], h[j])), pente(h[j], h[j + 1])); }
      return [[(p[0] + m * (y0 - p[1])) * k, y0], [(p[0] + m * (y1 - p[1])) * k, y1]];
    }
    function bordCote(gauche) {
      var t = dessus && bordSeul(dessus, gauche), t2 = t && varieP ? bordSeul(dessous, gauche) : t;
      if (!t || !t2 || Math.abs(t.b[0] - t.a[0]) < 1 && t.jour < 1 || Math.hypot(t.a[0] - t2.a[0], t.a[1] - t2.a[1]) > 2 || Math.hypot(t.b[0] - t2.b[0], t.b[1] - t2.b[1]) > 2) return null;
      if (gauche ? t.loin > 1 : t.loin < L - 1) return null;
      var len = Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]), u = [(t.b[0] - t.a[0]) / len, (t.b[1] - t.a[1]) / len];
      return { a: t.a, b: t.b, u: u, len: len, n: gauche ? [u[1], -u[0]] : [-u[1], u[0]], jour: t.jour };
    }
    var bG = bordCote(true), bD = bordCote(false);
    // Un trait dessiné ferme-t-il déjà une niche ? k = 0 : un trait debout à la largeur t, de a à b ; 1 : un trait couché à la hauteur t.
    function ferme(k, t, a, b) {
      var T = k ? H : L, U = k ? L : H, vu = 0;
      (pr.dessin && pr.dessin.segments || []).forEach(function (s) { if (Math.abs(s.a[k] - s.b[k]) < 0.02 && Math.abs((s.a[k] + s.b[k]) / 2 * T - t) < 60) vu += Math.max(0, Math.min(b, Math.max(s.a[1 - k], s.b[1 - k]) * U) - Math.max(a, Math.min(s.a[1 - k], s.b[1 - k]) * U)); });
      return vu > 0.85 * (b - a);
    }
    // L'aile d'un L vu de dessus : ce qui avance, à un bout du meuble. s : son décrochement, parmi l. Rend { droite, x0, x1 (sa largeur),
    // y0 (son bout), y1 (l'avant de la partie du fond), z0, z1 (sa hauteur) } ; null : ce n'en est pas une, ou son bout n'est pas d'équerre.
    function aile(s, l) {
      if (!s.avant) return null; var dr = s.avant > 0, zb = s.z0 == null ? 0 : s.z0, zh = s.z1 == null ? H : s.z1, x0 = dr ? s.t : 0, x1 = dr ? L : s.t;
      if (x1 - x0 < 150 || l.some(function (o) { return o !== s && (dr ? o.t > s.t : o.t < s.t) && Math.min(o.z1 == null ? H : o.z1, zh) - Math.max(o.z0 == null ? 0 : o.z0, zb) > 40; })) return null;
      var C = creuse || ((pr.dessin && pr.dessin.contour) || [[0, 0], [1, 0], [1, 1], [0, 1]]).map(function (q) { return [q[0] * L, q[1] * H]; }), X = [x0 + 30, (x0 + x1) / 2, x1 - 30], P = X.map(function (x) { return passages(C, 0, x); });
      if (P.some(function (p) { return p.length !== 2 || Math.abs(p[0].v - P[0][0].v) > 1 || Math.abs(p[1].v - P[0][1].v) > 1; })) return null;
      zb = Math.max(zb, P[0][0].v); zh = Math.min(zh, P[0][1].v); if (zh - zb < 200) return null;
      var Z = [zb + 30, (zb + zh) / 2, zh - 30], F = [], y1 = D, xr = dr ? s.t - 12 : s.t + 12;
      X.forEach(function (x) { Z.forEach(function (z) { F.push(corde(x - 1, x + 1, z - 1, z + 1)[0]); }); }); Z.forEach(function (z) { y1 = Math.min(y1, corde(xr - 1, xr + 1, z - 1, z + 1)[0]); });
      var y0 = Math.min.apply(null, F); return Math.max.apply(null, F) - y0 > 2 || y1 - y0 < 150 ? null : { droite: dr, x0: x0, x1: x1, y0: y0, y1: y1, z0: zb, z1: zh };
    }
    // La largeur où se trouve un bord de côté en biais, à la profondeur y.
    function xBord(bd, y, retrait) { return bd.a[0] + bd.n[0] * retrait + (Math.min(Math.max(y, bd.a[1]), bd.b[1]) - bd.a[1] - bd.n[1] * retrait) / bd.u[1] * bd.u[0]; }
    return {
      L: L, biaisG: !!bG, biaisD: !!bD,
      // Le contour vu de face, creusé par les zones vides (null : inchangé) ; les niches ouvertes ; les vides qu'on ne sait pas faire.
      creuse: creuse, ouverts: ouverts, flottants: flottants,
      // Ce qui reste de vide, au plus, entre un flanc droit et un mur brisé.
      jourCote: function (gauche) { var bd = gauche ? bG : bD; return bd ? bd.jour : 0; },
      // L'angle d'un côté en biais avec le dos, en degrés (90 : d'équerre).
      angleCote: function (gauche) { var bd = gauche ? bG : bD; return bd ? Math.round((90 + Math.atan2(gauche ? bd.u[0] : -bd.u[0], bd.u[1]) * 180 / Math.PI) * 10) / 10 : 90; },
      // Le flanc qui suit un mur de côté en biais : son profil (longueur le long du mur, hauteur), son origine et sa direction ; null s'il est d'équerre.
      flanc: function (gauche, ep, z0, z1) {
        var bd = gauche ? bG : bD; if (!bd) return null;
        var poly = !cote ? [[0, 0], [D, 0], [D, H], [0, H]] : (gauche ? coteG : cote).map(function (q) { return q.slice(); });
        // Les bouts sont coupés d'équerre : le panneau est raccourci pour que sa face intérieure ne dépasse ni devant ni derrière.
        var t = ep * bd.n[1] / bd.u[1], s0 = Math.max(0, -t), s1 = Math.min(bd.len, bd.len - t);
        poly = decoupe(decoupe(poly, 1, z0, true), 1, z1, false);
        poly = decoupe(decoupe(poly, 0, bd.a[1] + s0 * bd.u[1], true), 0, bd.a[1] + s1 * bd.u[1], false);
        return { pts: poly.map(function (q) { return [(q[0] - bd.a[1]) / bd.u[1], q[1]]; }), u: [bd.u[0], bd.u[1], 0],
          o: gauche ? [bd.a[0], bd.a[1], 0] : [bd.a[0] + bd.n[0] * ep, bd.a[1] + bd.n[1] * ep, 0] };
      },
      // La largeur libre entre les deux flancs, d'épaisseur ep, sur les profondeurs y0 à y1.
      dedans: function (ep, y0, y1) {
        var r = [ep, L - ep];
        if (bG) r[0] = Math.max(r[0], xBord(bG, y0, ep), xBord(bG, y1, ep));
        if (bD) r[1] = Math.min(r[1], xBord(bD, y0, ep), xBord(bD, y1, ep));
        return r;
      },
      // La largeur du meuble, flancs compris, à la profondeur y.
      dehors: function (y) { return [bG ? Math.max(0, xBord(bG, y, 0)) : 0, bD ? Math.min(L, xBord(bD, y, 0)) : L]; },
      // Les décrochements de l'avant dans la largeur (un L vu de dessus) : c'est là qu'une séparation ferme le retour.
      sauts: function () {
        var l = [];
        if (niv) l = marchesTranches(niv, L, H, false, "z0", "z1");
        else if (dessus && !varieP) l = marches(dessus, dessusYX, L);
        if (col) ecartsTranches(col, H, L).forEach(function (s) { if (!l.some(function (o) { return o.z0 == null && Math.abs(o.t - s.t) < 40; })) l.push(s); });
        else if (xm != null) { var s = ecartsDe(coteG, cote, xm, H, L); if (s) l.push(s); }
        // Une niche ouverte au milieu du meuble se ferme de chaque côté.
        // Si une séparation ferme déjà un autre niveau à cet endroit, c'est la même, prolongée.
        ouverts.forEach(function (c) { [c.x0, c.x1].forEach(function (x) { l.forEach(function (o) { if (o.z0 == null || Math.abs(o.t - x) >= 60 || o.z0 > c.z1 + 45 || o.z1 < c.z0 - 45) return; o.z0 = Math.min(o.z0, c.z0); o.z1 = Math.max(o.z1, c.z1); if (o.z0 < 40 && o.z1 > H - 40) { delete o.z0; delete o.z1; } }); }); });
        ouverts.forEach(function (c) { [[c.x0, -1], [c.x1, 1]].forEach(function (b) { if (b[0] > 40 && b[0] < L - 40 && !l.some(function (o) { return Math.abs(o.t - b[0]) < 60; }) && !ferme(0, b[0], c.z0, c.z1)) l.push(c.z0 < 40 && c.z1 > H - 40 ? { t: b[0], avant: b[1] } : { t: b[0], avant: b[1], z0: c.z0, z1: c.z1 }); }); });
        // Ouverte vers l'intérieur du L, l'aile n'a plus de panneau sur ce côté : celui qui reste ferme le coin, derrière.
        if (pr.params.aile === "interieur" && pr.params.joues) l.forEach(function (s) { var a = aile(s, l); if (a) s.ouvre = a; });
        return l.sort(function (a, b) { return a.t - b.t; });
      },
      ailes: function () { var l = this.sauts(); return l.map(function (s) { return aile(s, l); }).filter(Boolean); },
      // ... et dessous comme dessus, si aucune étagère dessinée ne le fait déjà.
      platsDesNiches: function () {
        var l = []; ouverts.forEach(function (c) { [c.z0, c.z1].forEach(function (z) { if (z > 40 && z < H - 40 && !ferme(1, z, c.x0, c.x1)) l.push({ z: z, x0: c.x0, x1: c.x1 }); }); }); return l;
      },
      // Les décrochements du dos (le mur a un renfoncement) : { t, sens } ; sens = 1 quand la partie profonde est à droite de t, -1 à gauche.
      crans: function () {
        var l = [];
        if (niv) {   // seulement ceux que tous les niveaux partagent
          niv.forEach(function (c, i) { var P = dosDe(tourne2(c.Q)), ici = []; P.forEach(function (s, k) { var n = P[k + 1]; if (n && Math.abs(n.a[0] - s.b[0]) <= 2 && Math.abs(n.a[1] - s.b[1]) >= 30) ici.push({ t: s.b[0], sens: n.a[1] > s.b[1] ? 1 : -1 }); }); l = i ? l.filter(function (o) { return ici.some(function (n) { return Math.abs(n.t - o.t) < 2 && n.sens === o.sens; }); }) : ici; });
          return l;
        }
        if (dessus && !varieP) { var P = dosDe(dessus); P.forEach(function (s, k) { var n = P[k + 1]; if (n && Math.abs(n.a[0] - s.b[0]) <= 2 && Math.abs(n.a[1] - s.b[1]) >= 30) l.push({ t: s.b[0], sens: n.a[1] > s.b[1] ? 1 : -1 }); }); }
        if (xm != null && !l.length) { var a = coupe(coteG, H / 2), b = coupe(cote, H / 2); if (a && b && Math.abs(a[1] - b[1]) >= 30) l.push({ t: xm, sens: b[1] > a[1] ? 1 : -1 }); }
        return l;
      },
      // Les mêmes dans la hauteur (un bas plus profond que le haut) : c'est là qu'un plateau ferme la partie profonde.
      // Deux côtés différents : une marche qu'ils ont tous les deux va d'un bord à l'autre ; une marche d'un seul côté s'arrête où il s'arrête.
      etages: function () {
        var l = [];
        if (col) l = marchesTranches(col, H, L, true, "x0", "x1");
        else if (cote && !varieC) l = marches(tourne2(cote), cote, H, true);
        else if (varieC) {
          var d = marches(tourne2(cote), cote, H, true);
          marches(tourne2(coteG), coteG, H, true).forEach(function (s) {
            var q = d.filter(function (o) { return !o.pris && o.avant === s.avant && Math.abs(o.t - s.t) < 40; })[0];
            if (q) { q.pris = true; l.push({ t: s.avant < 0 ? Math.min(s.t, q.t) : Math.max(s.t, q.t), avant: s.avant }); } else if (xm != null) l.push({ t: s.t, avant: s.avant, x0: 0, x1: xm });
          });
          if (xm != null) d.forEach(function (o) { if (!o.pris) l.push({ t: o.t, avant: o.avant, x0: xm, x1: L }); });
        }
        if (niv) ecartsTranches(niv, L, H).forEach(function (s) { l = l.filter(function (o) { return Math.abs(o.t - s.t) >= 40; }); if (change(s)) l.push(s); });
        else if (zm != null) { var s = ecartsDe(dessousYX, dessusYX, zm, L, H); if (s) { if (!l.some(function (o) { return o.x0 == null && Math.abs(o.t - s.t) < 1; })) l.push(s); l = l.filter(change); } }
        return l.sort(function (a, b) { return a.t - b.t; });
        // Un plateau seulement là où la profondeur change pour de bon : la même marche, vue de côté et vue de dessus, n'en fait qu'un.
        function change(s) {
          var a = (s.x0 || 0) + 30, b = (s.x1 == null ? L : s.x1) - 30;
          for (var k = 0; k <= 12; k++) { var x = a + (b - a) * k / 12, u = corde(x - 1, x + 1, s.t - 6, s.t - 4), v = corde(x - 1, x + 1, s.t + 4, s.t + 6); if (Math.abs(u[0] - v[0]) >= 25 || Math.abs(u[1] - v[1]) >= 25) return true; }
          return false;
        }
      },
      actif: !!(cote || dessus || ZS.length), cote: cote, coteG: coteG, dessus: dessus, dessous: dessous, varie: varieC || varieP || !!niv || !!col,
      // plan : les panneaux horizontaux ne sont plus des rectangles (vue de dessus, ou côtés gauche et droit différents).
      plan: !!(dessus || varieC || niv || col),
      corde: corde,
      // L'avant le plus avancé d'une case (une porte ou une façade se pose devant).
      avant: function (x0, x1, z0, z1) {
        var c = col ? couches(col, x0, x1).map(function (t) { return avantMin(t.Q, z0, z1); }) : [avantC(x0, z0, z1), avantC(x1, z0, z1)];
        var q = niv ? couches(niv, z0, z1).map(function (t) { var x = serre(x0, x1); return avantMin(t.Q, x[0], x[1]); }) : [avantP(z0, x0, x1), avantP(z1, x0, x1)];
        return Math.max(Math.min.apply(null, c), Math.min.apply(null, q));
      },
      // Profil (profondeur, hauteur) d'un panneau vertical entre x0 et x1.
      profilV: function (x0, x1, z0, z1) {
        var poly = col ? unies(couches(col, x0, x1)).map(function (q) { return q.slice(); }) : !cote ? [[0, 0], [D, 0], [D, H], [0, H]] : xm != null ? (x1 <= xm + 0.5 ? coteG : x0 >= xm - 0.5 ? cote : reunion(coteG, cote)).map(function (q) { return q.slice(); }) : varieC ? melange(coteG, cote, (x0 < 0.5 ? 0 : x1 > L - 0.5 ? L : (x0 + x1) / 2) / L) : cote.map(function (q) { return q.slice(); });
        poly = nettoyer(decoupe(decoupe(poly, 1, z0, true), 1, z1, false));
        if (niv) return parTranches(cotes2(poly).concat(niv.map(function (t) { return t.b; })), function (s) { var c = coupe(poly, s), p = plage(couches(niv, s, s)[0].Q, x0, x1); return c && [Math.max(c[0], p[0]), Math.min(c[1], p[1])]; });
        if (!varieP) { var c = plage(dessusYX, x0, x1); return decoupe(decoupe(poly, 0, c[0], true), 0, c[1], false); }
        // Dessus et dessous différents : l'avant et l'arrière penchent, du bas vers le haut.
        var b = plage(dessousYX, x0, x1), h = plage(dessusYX, x0, x1);
        if (zm != null) return parTranches(cotes2(poly).concat([zm]), function (s) { var c = coupe(poly, s), p = s < zm ? b : h; return c && [Math.max(c[0], p[0]), Math.min(c[1], p[1])]; });
        poly = couper(poly, { p: [b[0], 0], d: [h[0] - b[0], H] }, [loin, H / 2]);
        return nettoyer(couper(poly, { p: [b[1], 0], d: [h[1] - b[1], H] }, [-loin, H / 2]));
      },
      // La forme d'un panneau penché (vu de face, il monte en biais) : il part de A et avance selon d (largeur, hauteur) de t0 à t1.
      // Rend ses points [distance le long de la pente, profondeur] ; null si la profondeur ne change pas en route.
      pente: function (A, d, t0, t1) {
        var ss = [t0, t1];
        function ajoute(v, k) { if (Math.abs(d[k]) > 1e-3) { var t = (v - A[k]) / d[k]; if (t > t0 + 0.5 && t < t1 - 0.5) ss.push(t); } }
        [dessus, dessous].forEach(function (P) { if (P) P.forEach(function (q) { ajoute(q[0], 0); }); });
        [cote, coteG].forEach(function (P) { if (P) P.forEach(function (q) { ajoute(q[1], 1); }); });
        if (xm != null) ajoute(xm, 0); if (zm != null) ajoute(zm, 1);
        (col || []).forEach(function (c) { ajoute(c.b, 0); c.Q.forEach(function (q) { ajoute(q[1], 1); }); }); (niv || []).forEach(function (c) { ajoute(c.b, 1); c.Q.forEach(function (q) { ajoute(q[1], 0); }); });
        var P = parTranches(ss, function (t) { var x = A[0] + d[0] * t, z = A[1] + d[1] * t, c = corde(x - 0.01, x + 0.01, z - 0.01, z + 0.01); return c; });
        return rectangle(P) ? null : tourne2(P);
      },
      // Plan (largeur, profondeur) d'un panneau horizontal entre z0 et z1.
      planH: function (x0, x1, z0, z1) {
        var poly = niv ? tourne2(unies(couches(niv, z0, z1))) : !dessus ? [[0, 0], [L, 0], [L, D], [0, D]] : zm != null ? (z1 <= zm + 0.5 ? dessous : z0 >= zm - 0.5 ? dessus : tourne2(reunion(dessousYX, dessusYX))).map(function (q) { return q.slice(); }) : varieP ? tourne2(melange(dessousYX, dessusYX, (z0 < 0.5 ? 0 : z1 > H - 0.5 ? H : (z0 + z1) / 2) / H)) : dessus.map(function (q) { return q.slice(); });
        poly = nettoyer(decoupe(decoupe(poly, 0, x0, true), 0, x1, false));   // une coupe pile sur un décrochement laisse un bord sans largeur
        // Contre un flanc en biais, le bout suit sa face intérieure (x0 et L - x1 donnent le retrait : l'épaisseur du flanc, plus le jeu).
        if (bG && x0 <= 45) poly = nettoyer(couper(poly, { p: [bG.a[0] + bG.n[0] * x0, bG.a[1] + bG.n[1] * x0], d: bG.u }, [bG.a[0] + bG.n[0] * loin, bG.a[1] + bG.n[1] * loin]));
        if (bD && L - x1 <= 45) poly = nettoyer(couper(poly, { p: [bD.a[0] + bD.n[0] * (L - x1), bD.a[1] + bD.n[1] * (L - x1)], d: bD.u }, [bD.a[0] + bD.n[0] * loin, bD.a[1] + bD.n[1] * loin]));
        if (col) { var qx = tourne2(poly); return tourne2(parTranches(cotes2(qx).concat(col.map(function (t) { return t.b; })), function (s) { var c = coupe(qx, s), p = plage(couches(col, s, s)[0].Q, z0, z1); return c && [Math.max(c[0], p[0]), Math.min(c[1], p[1])]; })); }
        if (!varieC) { var c = plage(cote, z0, z1); return nettoyer(decoupe(decoupe(poly, 1, c[0], true), 1, c[1], false)); }
        // Côtés gauche et droit différents : l'avant et l'arrière vont de l'un à l'autre en ligne droite.
        var g = plage(coteG, z0, z1), d = plage(cote, z0, z1);
        if (xm != null) { var yx = tourne2(poly); return tourne2(parTranches(cotes2(yx).concat([xm]), function (s) { var c = coupe(yx, s), p = s < xm ? g : d; return c && [Math.max(c[0], p[0]), Math.min(c[1], p[1])]; })); }
        poly = couper(poly, { p: [0, g[0]], d: [L, d[0] - g[0]] }, [L / 2, loin]);
        return nettoyer(couper(poly, { p: [0, g[1]], d: [L, d[1] - g[1]] }, [L / 2, -loin]));
      },
      // Où poser le fond : { plaques: [{ x0, x1, z0, z1, y(x, z) }], raison }. Le dos est lu par régions : entre deux décrochements (dans la
      // largeur et dans la hauteur), il est plan, droit ou penché, et une plaque le suit. raison : une région se vrille, rien ne s'y pose.
      fond: function () {
        var xs = [0, L], zs = [0, H], raison = null, lignes = [], dos = [dessus, dessous].filter(Boolean).map(dosDe);
        function y(x, z) { var c = corde(x, x, z, z); return c[1] - c[0] > 20 ? c[1] : null; }
        dos.forEach(function (P) { P.forEach(function (s) { xs.push(s.a[0], s.b[0]); }); });
        [cote, coteG].forEach(function (P) { if (P) P.forEach(function (q) { zs.push(q[1]); }); });
        if (xm != null) xs.push(xm); if (zm != null) zs.push(zm);
        (col || []).forEach(function (c) { xs.push(c.b); c.Q.forEach(function (q) { zs.push(q[1]); }); }); (niv || []).forEach(function (c) { zs.push(c.b); c.Q.forEach(function (q) { xs.push(q[1]); }); });
        ouverts.forEach(function (c) { xs.push(c.x0, c.x1); zs.push(c.z0, c.z1); });
        function ranger(l, max) { return l.map(function (v) { return borne(v, 0, max); }).sort(function (a, b) { return a - b; }).filter(function (v, i, t) { return !i || v - t[i - 1] > 2; }); }
        xs = ranger(xs, L); zs = ranger(zs, H);
        // Le plan du dos sur une région : sa profondeur aux quatre coins, lue juste à l'intérieur. null : vide ou vrillé.
        function plan(x0, x1, z0, z1) {
          if (ouverts.some(function (c) { return (x0 + x1) / 2 > c.x0 && (x0 + x1) / 2 < c.x1 && (z0 + z1) / 2 > c.z0 && (z0 + z1) / 2 < c.z1; })) return null;   // une niche ouverte n'a pas de fond
          var ex = Math.min(1, (x1 - x0) / 4), ez = Math.min(1, (z1 - z0) / 4), a = [Math.max(x0 + ex, bG ? Math.max(bG.a[0], bG.b[0]) + 1 : 0), Math.min(x1 - ex, bD ? Math.min(bD.a[0], bD.b[0]) - 1 : L)], b = [z0 + ez, z1 - ez]; if (a[1] - a[0] < 10) return null;   // entre les flancs
          var q = [y(a[0], b[0]), y(a[1], b[0]), y(a[0], b[1]), y(a[1], b[1]), y((a[0] + a[1]) / 2, (z0 + z1) / 2)];
          if (q.some(function (v) { return v == null; })) return null;
          if (Math.abs(q[0] + q[3] - q[1] - q[2]) > 2 || Math.abs(q[4] - (q[0] + q[1] + q[2] + q[3]) / 4) > 2) { raison = "Le dos n'est pas le même vu de dessus et vu de dessous : le fond n'est pas posé là où il se vrille (une plaque ne se vrille pas)."; return null; }
          var kx = (q[1] + q[3] - q[0] - q[2]) / 2 / (a[1] - a[0]), kz = (q[2] + q[3] - q[0] - q[1]) / 2 / (b[1] - b[0]), m = (q[0] + q[1] + q[2] + q[3]) / 4, cx = (a[0] + a[1]) / 2, cz = (z0 + z1) / 2;
          if (Math.abs(kx) < 1e-3) kx = 0; if (Math.abs(kz) < 1e-3) kz = 0;
          return { x0: x0, x1: x1, z0: z0, z1: z1, kx: kx, kz: kz, y: function (x, z) { return m + kx * (x - cx) + kz * (z - cz); } };
        }
        function memePlan(p, q) { return [[p.x0, p.z0], [p.x1, p.z1], [q.x0, q.z0], [q.x1, q.z1]].every(function (c) { return Math.abs(p.y(c[0], c[1]) - q.y(c[0], c[1])) < 1.5; }); }
        for (var i = 0; i + 1 < xs.length; i++) {
          var xc = (xs[i] + xs[i + 1]) / 2, col = []; if (xs[i + 1] - xs[i] < 20 || !dos.every(function (P) { return P.some(function (s) { return s.a[0] <= xc && s.b[0] >= xc; }); })) continue;   // sous un flanc en biais, il n'y a pas de dos
          for (var k = 0; k + 1 < zs.length; k++) {
            if (zs[k + 1] - zs[k] < 4) continue; var p = plan(xs[i], xs[i + 1], zs[k], zs[k + 1]), d = col[col.length - 1]; if (!p) continue;
            if (d && Math.abs(d.z1 - p.z0) < 5 && memePlan(d, p)) d.z1 = p.z1; else col.push(p);
          }
          // Une entaille de plinthe reste ouverte ; un pan plus haut que penché est un dos, le reste est un dessus.
          col = col.filter(function (p) { return Math.abs(p.kz) <= 1 && !(p.z1 - p.z0 < 150 && (p.z0 < 2 || p.z1 > H - 2) && col.length > 1); });
          lignes.push(col);
        }
        var plaques = []; lignes.forEach(function (col) {
          col.forEach(function (p) { var d = plaques.filter(function (q) { return Math.abs(q.x1 - p.x0) < 3 && Math.abs(q.z0 - p.z0) < 3 && Math.abs(q.z1 - p.z1) < 3 && memePlan(q, p); })[0]; if (d) d.x1 = p.x1; else plaques.push(p); });
        });
        return { plaques: plaques, raison: raison };
      }
    };
  }
  // Ce qui est dans deux contours à la fois (la face du meuble, et ce qu'on a dessiné au dos).
  function encommunDe(A, B) {
    var ss = cotes2(A).concat(cotes2(B));
    A.forEach(function (a, i) { var b = A[(i + 1) % A.length]; B.forEach(function (c, j) { var d = B[(j + 1) % B.length]; if (!croise(a, b, c, d)) return; var p = inter2(a, [b[0] - a[0], b[1] - a[1]], c, [d[0] - c[0], d[1] - c[1]]); if (p) ss.push(p[1]); }); });
    return parTranches(ss, function (s) { var a = coupe(A, s), b = coupe(B, s); if (!a || !b) return null; var r = [Math.max(a[0], b[0]), Math.min(a[1], b[1])]; return r[1] > r[0] ? r : null; });
  }
  // Le fond d'un meuble : face est son contour vu de face (x, z). Une plaque par pan de dos, droit ou penché.
  // dos : ce qu'on a dessiné à l'arrière, { contour, traits } en mm ; le fond ne va que là, et un trait le coupe en deux plaques.
  function poserFond(pieces, alertes, FM, face, D, X, dos) {
    var H = Math.max.apply(null, cotes2(face)) + 2, f = FM.actif ? FM.fond() : { plaques: [{ x0: 0, x1: FM.L, z0: 0, z1: H, kx: 0, kz: 0, y: function () { return D; } }], raison: null }, n = 0, posees = [];
    if (f.raison) alertes.push(f.raison + " Des étagères fixes ou une traverse à l'arrière tiennent alors le meuble d'équerre.");
    if (FM.biaisG || FM.biaisD) { var bords = FM.dehors(D); face = nettoyer(decoupe(decoupe(face, 0, bords[0] + 2, true), 0, bords[1] - 2, false)); if (face.length < 3) return 0; }
    if (dos && dos.contour) { face = encommunDe(face, decaler(aire2(dos.contour) < 0 ? dos.contour.slice().reverse() : dos.contour, 2)); if (face.length < 3) { alertes.push("Le fond dessiné à l'arrière tombe à côté du meuble : il n'est pas posé."); return 0; } }
    if (aire2(face) < 0) face.reverse();
    function plaque(g, p, x0, z0) {
      // u suit la largeur, v monte le long du dos, w regarde vers l'avant.
      var u = unit([1, p.kx, 0]), w = unit([p.kx, -1, p.kz]), v = pv(w, u), O = [x0, p.y(x0, z0), z0], pts;
      if (!p.kx && !p.kz) { O = [0, p.y(0, 0), 0]; u = [1, 0, 0]; v = [0, 0, 1]; w = [0, -1, 0]; }
      pts = g.map(function (q) { var d = [q[0] - O[0], p.y(q[0], q[1]) - O[1], q[1] - O[2]]; return [d[0] * u[0] + d[1] * u[1] + d[2] * u[2], d[0] * v[0] + d[1] * v[1] + d[2] * v[2]]; });
      if (aire2(pts) < 0) pts.reverse();
      pieces.push(completer({ nom: "Fond", mat: "hdf3", pts: pts, ep: 3, o: [O[0] - w[0] * 3, O[1] - w[1] * 3, O[2] - w[2] * 3], u: u, v: v, w: w }, { cle: "fond" + (n ? n : ""), etape: 3, ex: [0, X * 1.1, 0], biais: !rectangle(pts) })); n++;
    }
    f.plaques.forEach(function (p) {
      var morceaux = [nettoyer(decoupe(decoupe(decoupe(decoupe(face, 0, p.x0, true), 0, p.x1, false), 1, p.z0, true), 1, p.z1, false))];
      (dos && dos.traits || []).forEach(function (t) {
        var k = Math.abs(t.b[0] - t.a[0]) < Math.abs(t.b[1] - t.a[1]) ? 0 : 1, v = (t.a[k] + t.b[k]) / 2, lo = Math.min(t.a[1 - k], t.b[1 - k]), hi = Math.max(t.a[1 - k], t.b[1 - k]); if (Math.abs(t.a[k] - t.b[k]) > 0.1 * (hi - lo)) return;
        morceaux = [].concat.apply([], morceaux.map(function (g) {
          var c = coupe(k ? g : tourne2(g), v); if (!c || Math.min(hi, c[1]) - Math.max(lo, c[0]) < 0.7 * (c[1] - c[0])) return [g];
          var l = [nettoyer(decoupe(g, k, v, false)), nettoyer(decoupe(g, k, v, true))]; return l.every(function (z) { return z.length > 2 && Math.abs(aire2(z)) > 4000; }) ? l : [g];
        }));
      });
      var fait = false; morceaux.forEach(function (g) { if (g.length < 3 || Math.abs(aire2(g)) < 400) return; plaque(g, p, Math.max(p.x0, 2), Math.max(p.z0, 2)); fait = true; }); if (fait) posees.push(p);
    });
    // Un décrochement du dos (un poteau, un conduit, un L) : une plaque étroite ferme le retour entre deux pans.
    posees.forEach(function (p) {
      posees.forEach(function (q) {
        if (Math.abs(p.x1 - q.x0) > 3) return; var x = p.x1, z0 = Math.max(p.z0, q.z0), z1 = Math.min(p.z1, q.z1), zx = tourne2(face), g = coupe(zx, x - 1), d = coupe(zx, x + 1); if (!g || !d) return;
        z0 = Math.max(z0, g[0], d[0]); z1 = Math.min(z1, g[1], d[1]); if (z1 - z0 < 60) return;
        var a = [p.y(x, z0), p.y(x, z1)], b = [q.y(x, z0), q.y(x, z1)], dr = a[0] > b[0], h = dr ? a : b, l = dr ? b : a; if (h[0] - l[0] < 30 && h[1] - l[1] < 30 || (a[0] > b[0]) !== (a[1] > b[1])) return;
        // Une séparation calée là ferme déjà le retour, d'un seul tenant ou coupée par un plateau.
        var haut = z0; pieces.filter(function (s) { return s.nom === "Séparation"; }).map(function (s) { return boiteEnglobante([s]); }).filter(function (B) { return Math.abs(B[dr ? 1 : 0][0] - x) < 1 && B[1][1] > Math.max(h[0], h[1]) - 5; })
          .sort(function (A, B) { return A[0][2] - B[0][2]; }).forEach(function (B) { if (B[0][2] < haut + 40) haut = Math.max(haut, B[1][2]); }); if (haut > z1 - 40) return;
        var y0 = Math.min(l[0], l[1]) + 3, pts = [[l[0] + 3 - y0, z0], [h[0] + 3 - y0, z0], [h[1] + 3 - y0, z1], [l[1] + 3 - y0, z1]];
        pieces.push(completer({ nom: "Fond", mat: "hdf3", pts: pts, ep: 3, o: [dr ? x : x - 3, y0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, { cle: "fond" + (n ? n : ""), etape: 3, ex: [0, X * 1.1, 0], biais: !rectangle(pts) })); n++;
      });
    });
    if (posees.some(function (p) { return Math.abs(p.y(p.x0, p.z0) - posees[0].y(p.x0, p.z0)) > 2 || Math.abs(p.y(p.x1, p.z1) - posees[0].y(p.x1, p.z1)) > 2; })) alertes.push((posees.some(function (p) { return p.kx; }) ? "Le dos suit un mur qui n'est pas droit" : "Le dos a un décrochement") + " : le fond est en " + n + " plaques, une par pan de mur.");
    return n;
  }
  // Pièces taillées aux formes : un panneau vertical (épaisseur selon la largeur), un panneau horizontal (selon la hauteur).
  // Rien à découper : une forme vide, ou une bande de moins de 5 mm (une vue qui finit en pointe), même très longue.
  function tropMince(poly) {
    if (poly.length < 3) return true;
    var a = Math.abs(aire2(poly)), u = poly.map(function (q) { return q[0]; }), v = poly.map(function (q) { return q[1]; });
    var long = Math.max(Math.max.apply(null, u) - Math.min.apply(null, u), Math.max.apply(null, v) - Math.min.apply(null, v));
    return a < 400 || a < 5 * long;
  }
  function pieceV(nom, mat, F, x0, x1, z0, z1, opts) {
    var fl = x0 < 0.5 ? F.flanc(true, x1 - x0, z0, z1) : x1 > F.L - 0.5 ? F.flanc(false, x1 - x0, z0, z1) : null;
    if (fl) return tropMince(fl.pts) ? null : prisme(nom, mat, fl.pts, x1 - x0, fl.o, fl.u, [0, 0, 1], opts);
    var poly = F.profilV(x0, x1, z0, z1); if (tropMince(poly)) return null;
    return prisme(nom, mat, poly, x1 - x0, [x0, 0, 0], [0, 1, 0], [0, 0, 1], opts);
  }
  function pieceH(nom, mat, F, x0, x1, z0, z1, opts) {
    var poly = F.planH(x0, x1, z0, z1); if (tropMince(poly)) return null;
    return prisme(nom, mat, poly, z1 - z0, [0, 0, z0], [1, 0, 0], [0, 1, 0], opts);
  }
  // Recule les pièces (et perçages) ajoutées depuis n0 / k0 jusqu'à l'avant de leur case.
  // Les embases de charnière se vissent à 37 mm de l'avant du montant, là où il est : F donne cet avant.
  // L'avant d'une case, vu de dessus, quand il part en biais d'un seul trait : { y (à gauche), a (angle) }. null : il est droit, coudé,
  // ou pas le même en haut et en bas.
  function avantBiais(F, g, d, z0, z1) {
    if (!F || !F.actif || d - g < 60) return null;
    var X = [0, 1, 2, 3, 4].map(function (k) { return g + 25 + (d - g - 50) * k / 4; });
    function en(x, z) { return F.avant(x - 0.5, x + 0.5, z - 0.5, z + 0.5); }
    var l = [z0 + 20, (z0 + z1) / 2, z1 - 20].map(function (z) { return X.map(function (x) { return en(x, z); }); }), p = (l[0][4] - l[0][0]) / (X[4] - X[0]);
    if (Math.abs(p) * (d - g) < 5 || Math.abs(p) > 1) return null;
    if (!l.every(function (r) { return r.every(function (y, k) { return isFinite(y) && Math.abs(y - l[0][0] - p * (X[k] - X[0])) < 2.5; }); })) return null;
    return { y: l[0][0] - p * (X[0] - g), p: p, a: Math.atan(p) };
  }
  // Les portes d'une case dont l'avant est en biais : dessinées droites, puis tournées pour le suivre. Ce qui se visse dans le montant y reste.
  function tournerPortes(pieces, n0, ops, k0, g, b, alertes) {
    var c = Math.cos(b.a), s = Math.sin(b.a), vus = {};
    function dir(v) { return v && [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; }
    function point(p) { var r = dir([p[0] - g, p[1], p[2]]); return [g + r[0], b.y + r[1], r[2]]; }
    for (var i = n0; i < pieces.length; i++) {
      var q = pieces[i]; q.o = point(q.o); q.u = dir(q.u); q.v = dir(q.v); q.w = dir(q.w);
      if (q.ouvre) { if (q.ouvre.a[2]) vus[Math.round(90 - (q.ouvre.ang < 0 ? 1 : -1) * b.a * 180 / Math.PI)] = 1; q.ouvre = { o: point(q.ouvre.o), a: dir(q.ouvre.a), ang: q.ouvre.ang }; }
      delete q.compas;
      if (q.glisse) q.glisse = { dx: (q.glisse.dx || 0) * c, dy: (q.glisse.dx || 0) * s };
    }
    for (var k = k0; k < ops.length; k++) {
      var o = ops[k];
      if (/^Embase|\(montant\)$/.test(o.nom)) o.p = [o.p[0], b.y + b.p * (o.p[0] - g) + o.p[1], o.p[2]]; else { o.p = point(o.p); o.n = dir(o.n); }
    }
    Object.keys(vus).forEach(function (t) {
      var z = "Une porte suit l'avant en biais : elle fait " + t + "° avec le montant qui la porte, au lieu de 90°. Ajoute une cale d'angle sous chaque embase, ou prends des charnières pour porte en angle, et essaie d'abord sur une chute.";
      if (alertes.indexOf(z) < 0) alertes.push(z);
    });
  }
  // Une façade de tiroir reste d'équerre : devant un avant en biais, il reste un jour d'un côté.
  function tiroirBiais(b, large, alertes) {
    if (b) alertes.push("Des tiroirs sont dans une case dont l'avant est en biais : leur façade reste droite, il reste un jour de " + cm(Math.abs(b.p) * large) + " d'un côté. Mets une porte dans cette case, ou redresse son avant.");
  }
  function avancerA(pieces, n0, ops, k0, dy, F, alertes) {
    for (var i = n0; i < pieces.length && dy; i++) { var q = pieces[i]; q.o = [q.o[0], q.o[1] + dy, q.o[2]]; if (q.ouvre) q.ouvre = { o: [q.ouvre.o[0], q.ouvre.o[1] + dy, q.ouvre.o[2]], a: q.ouvre.a, ang: q.ouvre.ang }; }   // la porte et sa poignée partagent leur charnière : chacune la sienne, avancée une fois
    if (!ops) return;
    var retrait = 0;
    for (var k = k0; k < ops.length; k++) {
      var o = ops[k], y = o.p[1] + dy;
      if (F && F.actif && /^Embase/.test(o.nom)) {
        var x = o.p[0] + o.n[0] * 5, av = Math.max(dy, F.corde(x - 1, x + 1, o.p[2] - 1, o.p[2] + 1)[0]);
        y = av + (o.p[1] - 0); retrait = Math.max(retrait, av - dy);
      }
      o.p = [o.p[0], y, o.p[2]];
    }
    if (retrait > 5 && alertes) alertes.push("Une porte est posée d'aplomb devant la partie la plus avancée de sa case, mais le montant qui porte ses charnières est en retrait de " + cm(retrait) + " : il faut des charnières à embase rehaussée, ou une case dont l'avant est droit.");
  }

  // L'étape « Poser les portes », écrite d'après les portes du meuble.
  function etapePortes(acc) {
    var t = [], s = acc.sortes || {}, q = Object.keys(acc.quinc).join(" ");
    if (/Ø 35 mm (amortie, )?(sans ressort, )?(applique|semi|encastr)/.test(q) || /invisible/.test(q)) t.push("Charnières invisibles : sur la face intérieure de chaque porte, perce les cuvettes Ø 35 mm, 13 mm de profondeur, le centre à 22,5 mm du chant (voir le plan de chaque porte). Visse les embases dans le meuble à 37 mm du chant avant, clipse les portes, puis règle le jeu avec les trois vis de chaque charnière.");
    if (/visible à lames/.test(q)) t.push("Charnières visibles : présente la porte avec des cales de 2 mm, trace, fais les avant-trous Ø 2 mm puis visse chaque charnière.");
    if (s.abattante) t.push("Abattant : visse les charnières d'abattant sur le chant avant du dessous de la case et sur l'abattant, puis les compas de chaque côté : l'abattant doit s'arrêter à plat.");
    if (s.relevante) t.push("Portes relevantes : pose la porte avec ses charnières en haut, puis les compas à gaz de chaque côté : une platine sur la porte, une sur le côté du meuble, à l'endroit dit par leur notice. Porte ouverte, elle doit tenir toute seule.");
    if (s.coulissante) t.push("Portes coulissantes : coupe les rails à la largeur (scie à métaux), visse-les en haut et en bas, bien parallèles. Engage les vantaux par le haut, puis fais-les descendre dans le rail du bas.");
    if (/cuvette/.test(q)) t.push("Cuvettes : perce Ø 35 mm sur 10 mm, sans traverser, puis enfonce la cuvette.");
    if (/barre|en arc|Bouton/.test(q)) t.push("Poignées : perce Ø 5 mm de part en part depuis l'avant, une chute serrée derrière pour ne pas faire éclater la face intérieure.");
    if (/Poussoir/.test(q)) t.push("Push to open : visse chaque poussoir dans le meuble, du côté qui s'ouvre, et règle sa longueur pour laisser 3 mm entre la porte et le meuble. Un appui ouvre, un appui referme." + (s.relevante ? " Avec un compas à gaz, vérifie sur son emballage qu'il accepte un poussoir." : ""));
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
      if (FM.plan) return pieceH(nom, mat, FM, x0, x1, z0, z1, opts);
      var c = corde(z0, z1); return boite(nom, mat, [x0, c[0], z0], [x1 - x0, c[1] - c[0], z1 - z0], opts);
    }
    function vert(nom, x0, x1, z0, z1, opts) {
      if (FM.actif) return pieceV(nom, mat, FM, x0, x1, z0, z1, opts);
      var c = corde(z0, z1); return boite(nom, mat, [x0, c[0], z0], [x1 - x0, c[1] - c[0], z1 - z0], opts);
    }
    function poser(q) { if (q) pieces.push(q); return q; }
    var X = Math.max(L, H, P) * 0.3, pieces = [], quinc = [], alertes = [], vis = 0;
    alertesVues(pr, alertes);
    if (p.pose !== "mur" && p.socle > s) alertes.push("La plinthe est ramenée à " + cm(s) + " : plus haute, il ne resterait pas de place pour le caisson.");
    function joint(l) { vis += Math.max(2, Math.ceil(l / 150) + 1); }
    var Zf = function (f) { return s + e / 2 + f * (H - s - e); }, Xf = function (f) { return f * L; };
    var zb = s + e, zt = H - e;
    // Caisson.
    if (FM.plan || FM.varie) {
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
    if (s >= 30) { var xp = FM.dedans(e, c[0] + 20, c[0] + 20 + e); pieces.push(boite("Plinthe", mat, [xp[0], c[0] + 20, 0], [xp[1] - xp[0], e, s], { etape: 1, ex: [0, -X * 0.8, -X * 0.3], chant: xp[1] - xp[0] })); vis += 4; }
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
    var tablettes = [], nFixes = 0, nRegl = 0, nRenforts = 0;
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
      if (FM.plan) poser(pieceH(fixe ? "Étagère fixe" : "Étagère réglable", mat, FM, xa + jeu / 2, xb - jeu / 2, z, z + e, oe));
      else pieces.push(boite(fixe ? "Étagère fixe" : "Étagère réglable", mat, [xa + jeu / 2, cc[0] + jeu, z], [xb - xa - jeu, cc[1] - cc[0] - jeu, e], oe));
      if (fixe) { joint(cc[1] - cc[0]); joint(cc[1] - cc[0]); nFixes++; } else nRegl++;
      // Le renfort : une bande de 4 cm sur chant, collée sous le bord avant (pas là où une séparation porte déjà l'étagère).
      if (p.renfort && !FM.plan && !lay.montants.some(function (q) { return Math.abs(q.y1 - t.y) < 1e-3 && q.x > t.x0 + 1e-3 && q.x < t.x1 - 1e-3; })) {
        pieces.push(boite("Renfort d'étagère", mat, [xa + jeu / 2, cc[0] + jeu + 8, z - 40], [xb - xa - jeu, e, 40], { uid: t.uid + ".r", avec: t.uid, etape: fixe ? 2 : 6, ex: [0, -X * (fixe ? 0.9 : 1.1), -X * 0.12], chant: xb - xa })); nRenforts++;
      }
      if (!p.renfort && xb - xa > (mat === "mela18" ? 800 : 900)) alertes.push("Une étagère mesure " + cm(xb - xa) + " de long : au-delà de " + (mat === "mela18" ? 80 : 90) + " cm, elle fléchit sous des livres. Ajoute une séparation ou un renfort.");
    });
    // Fond.
    if (ef) {
      var fo = FM.actif ? FM.fond() : null, f1 = fo && fo.plaques[0];
      if (!fo || !fo.raison && fo.plaques.length === 1 && !f1.kx && !f1.kz && Math.abs(f1.y(0, 0) - D) < 0.5 && f1.x0 < 1 && f1.x1 > L - 1 && f1.z0 <= s + 2 && f1.z1 >= H - 2) pieces.push(boite("Fond", "hdf3", [2, D, s + 2], [L - 4, 3, H - s - 4], { etape: 3, ex: [0, X * 1.1, 0] }));
      else poserFond(pieces, alertes, FM, [[2, s + 2], [L - 2, s + 2], [L - 2, H - 2], [2, H - 2]], D, X);
    }
    // Portes et tiroirs, case par case.
    var nPortes = 0, nTiroirs = 0, coul = {}, pasDeTiroir = false, tiroirsPoses = [];
    var acc = { pieces: pieces, quinc: {}, ops: [], alertes: alertes, n: 0, outils: {}, sortes: {} };
    var touche = [false, false], devant = FM.dehors(FM.avant(0, L, s, H)), entre = FM.dedans(e, 0, D);
    acc.poigneesT = {}; acc.coul = coul; acc.tiroirs = tiroirsPoses; var grandes = {};
    grosses.forEach(function (cs) {
      var type = typeCase(pr, cs); if (type === "ouvert") return;
      var cel = celluleDe(pr, cs);
      if (type === "porte" && cel.avec) {   // une grande porte : posée une fois, sur l'emprise de ses cases
        if (grandes[cel.id]) return; grandes[cel.id] = 1;
        var em = emprise(grosses.filter(function (c) { return celluleDe(pr, c) === cel; }));
        if (em.rect) cs = em; else alertes.push("Les cases d'une grande porte ne forment plus un rectangle : elle ne ferme plus que la première. Choisis de nouveau ses cases.");
      }
      var g = cs.x0 <= 0.001 ? devant[0] : Xf(cs.x0), d = cs.x1 >= 0.999 ? devant[1] : Xf(cs.x1), bas = cs.y0 <= 0.001 ? s : Zf(cs.y0), haut = cs.y1 >= 0.999 ? H : Zf(cs.y1);
      if (cs.x0 <= 0.001) touche[0] = true; if (cs.x1 >= 0.999) touche[1] = true;
      var jg = cs.x0 <= 0.001 ? 0 : 1.5, jd = cs.x1 >= 0.999 ? 0 : 1.5, jb = cs.y0 <= 0.001 ? 0 : 1.5, jh = cs.y1 >= 0.999 ? 0 : 1.5, lg = false, ld = false;
      if (FM.actif && !avantBiais(FM, g, d, bas, haut)) {
        var av0 = FM.avant(g + e, d - e, bas + e, haut - e), zm0 = (bas + haut) / 2, xm0 = (g + d) / 2;
        lg = jg > 0 && bordDevant(FM, g, zm0, av0); ld = jd > 0 && bordDevant(FM, d, zm0, av0);
        if (lg) jg = e / 2 + 2; if (ld) jd = e / 2 + 2; if (jb && bordDevant(FM, xm0, bas, av0)) jb = e / 2 + 2; if (jh && bordDevant(FM, xm0, haut, av0)) jh = e / 2 + 2;
      }
      if (type === "porte") {
        var n0 = pieces.length, k0 = acc.ops.length, bi = avantBiais(FM, g + jg, d - jd, bas, haut), dp = d - jd; if (bi) dp = g + jg + (d - jd - g - jg) / Math.cos(bi.a);
        acc.sortes[genreDe(optionsPorte(cel, d - g - jg - jd))] = 1;
        poserPortes({ g: g + jg, d: dp, dm: d - jd, bas: bas + jb, haut: haut - jh, bordG: cs.x0 <= 0.001, bordD: cs.x1 >= 0.999, bordH: cs.y1 >= 0.999, logeG: lg, logeD: ld, logeH: jh > 2, e: e, mat: mat, X: X,
          cle: "porte" + Math.round(cs.x0 * 1000) + "-" + Math.round(cs.y0 * 1000), uid: cel && "porte:" + cel.id, cel: cel, etape: 5 }, acc);
        if (bi) tournerPortes(pieces, n0, acc.ops, k0, g + jg, bi, alertes);
        else if (FM.actif) avancerA(pieces, n0, acc.ops, k0, FM.avant(g + jg, d - jd, bas + jb, haut - jh), FM, alertes);
      } else if (type === "tiroirs") {
        var ixa = cs.x0 <= 0.001 ? entre[0] : Xf(cs.x0) + e / 2, ixb = cs.x1 >= 0.999 ? entre[1] : Xf(cs.x1) - e / 2;
        var iza = cs.y0 <= 0.001 ? zb : Zf(cs.y0) + e / 2, izb = cs.y1 >= 0.999 ? zt : Zf(cs.y1) - e / 2;
        var cc = corde(iza, izb, ixa, ixb), Ld = 0, n0t = pieces.length, avT = FM.actif ? FM.avant(g + jg, d - jd, bas + jb, haut - jh) : 0;
        cc = [avT, cc[1]];
        COULISSES.forEach(function (l) { if (l <= cc[1] - cc[0] - 20) Ld = l; });
        if (!Ld || ixb - ixa < 150 || izb - iza < 70) { pasDeTiroir = true; return; }
        var nt = poserTiroirs({ xa: ixa, xb: ixb, za: iza, zb: izb, g: g + jg, d: d - jd, bas: bas + jb, haut: haut - jh, mx: (g + d) / 2, Ld: Ld, e: e, mat: mat, X: X, cel: cel }, acc);
        vis += 8 * nt; nTiroirs += nt;
        avancerA(pieces, n0t, null, 0, avT); tiroirBiais(avantBiais(FM, ixa, ixb, iza, izb), ixb - ixa, alertes);
      }
    });
    if (pasDeTiroir) alertes.push("Un tiroir n'a pas la place (profondeur, largeur ou hauteur trop faible) : la case reste ouverte.");
    alertesBiais(FM, alertes, touche);
    nPortes = acc.n;
    // Quincaillerie.
    var chant = pieces.reduce(function (t, q) { return t + (q.chant || 0); }, 0);
    quinc.push({ nom: "Vis à bois 4 × 50 mm (tête fraisée)", qte: vis, note: "boîte de " + (vis > 100 ? 200 : 100) });
    if (mat === "mela18") quinc.push({ nom: "Cache-vis blancs adhésifs", qte: vis });
    quinc.push({ nom: "Colle à bois (vinylique)", qte: 1, unite: "flacon" });
    if (ef) quinc.push({ nom: "Pointes à tête plate 20 mm (pour le fond)", qte: Math.ceil(2 * (L + H) / 120) + (nFixes + nMontants) * 4 });
    if (nRegl) quinc.push({ nom: "Taquets d'étagère Ø 5 mm", qte: nRegl * 4, note: "trous Ø 5 mm, 12 mm de profondeur" });
    Object.keys(acc.quinc).forEach(function (k) { quinc.push({ nom: k, qte: acc.quinc[k].qte, note: acc.quinc[k].note }); });
    acheterPoigneesT(acc, quinc);
    Object.keys(coul).forEach(function (l) { quinc.push({ nom: "Coulisses de tiroir à billes " + l + " mm (paire)", qte: coul[l], note: "12 vis 4 × 16 mm par paire, si elles ne sont pas fournies" }); });
    if (M.chant && chant) quinc.push({ nom: CHANTS[M.chant], qte: Math.ceil(chant * 1.1 / 5000), unite: "rouleau", note: m(chant) + " de chants visibles" });
    if (p.pose === "mur") quinc.push({ nom: "Équerres de suspension (ou rail) + chevilles adaptées au mur", qte: L > 1000 ? 3 : 2, note: "voir le guide «\u00a0Fixer une étagère sur du placo\u00a0» ou «\u00a0sur un mur plein\u00a0»" });
    else if (H > 900 || pr.profil) quinc.push({ nom: "Fixation anti-basculement (équerre ou sangle) + cheville", qte: L > 1200 ? 2 : 1 });
    if (M.peindre) quinc.push({ nom: "Sous-couche et peinture pour bois", qte: 1, unite: "lot" });
    // Le montage.
    var etapes = [
      { titre: "Assembler le caisson", texte: "Pose un côté à plat. Encolle les chants du dessus et du dessous, place-les et visse à travers le côté (pré-perce Ø 3 mm à 9 mm du bord). Retourne et fixe le second côté." + (s >= 30 ? " Visse la plinthe en retrait, sous le dessous." : ""), astuce: "Vise le milieu de l'épaisseur du panneau : trace un trait à 9 mm du bord avant de pré-percer.", n: 1 }
    ];
    if (nMontants || nFixes) etapes.push({ titre: "Poser les séparations et les étagères fixes", texte: "Trace leur emplacement sur les côtés et le dessous, à l'équerre. Pré-perce, encolle, visse. Commence par le bas et monte.", astuce: "Une cale coupée à la hauteur voulue tient l'étagère pendant le vissage.", n: 2 });
    if (ef) etapes.push({ titre: "Mettre d'équerre et poser le fond", texte: "Mesure les deux diagonales : elles doivent être égales. Le meuble est alors d'équerre. Pose le fond et cloue tous les 12 cm sur le pourtour et sur les étagères fixes.", astuce: "Le fond, une fois cloué, bloque l'équerrage : vérifie bien avant.", n: 3 });
    if (nTiroirs) etapes.push({ titre: "Monter les tiroirs", texte: "Assemble chaque caisson de tiroir (deux côtés, avant, arrière), cloue le fond dessous. Visse les coulisses dans le meuble, de niveau, puis sur les tiroirs, aux positions et avec le jeu donnés par leur notice. Fixe les façades depuis l'intérieur en laissant 3 mm entre elles." + direTiroirs(acc), astuce: "Pose d'abord la façade avec du double face, règle le jeu, puis visse.", n: 4 });
    if (nPortes) etapes.push(etapePortes(acc));
    if (nRegl) etapes.push({ titre: "Installer les étagères réglables", texte: "Perce les trous de taquets Ø 5 mm tous les 32 mm à 4 cm de l'avant et de l'arrière, avec un gabarit. Pose les taquets et les étagères.", astuce: "Un bout de tasseau percé sert de gabarit : tous les trous seront à la même hauteur.", n: 6 });
    if (nRenforts) etapes.forEach(function (et) { if (et.n === (nFixes ? 2 : 6)) et.texte = "Colle d'abord le renfort sous le bord avant de chaque étagère et serre-le une heure aux serre-joints. " + et.texte; });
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
    var hc = Math.min(MAT.pl22.sec[1], Math.round((H - eT) * 0.3)), ec = MAT.pl22.sec[0], zc = H - eT - hc;
    for (iy = 0; iy < 2; iy++) pieces.push(boite("Traverse longue", "pl22", [d + a, iy ? P - d - 5 - ec : d + 5, zc], [L - 2 * d - 2 * a, ec, hc], { etape: 1, ex: [0, (iy ? 1 : -1) * X * 0.5, 0] }));
    // Traverses longues doublées : une deuxième planche collée contre la première, à l'intérieur.
    if (p.renfort) for (iy = 0; iy < 2; iy++) pieces.push(boite("Traverse longue (doublure)", "pl22", [d + a, iy ? P - d - 5 - 2 * ec : d + 5 + ec, zc], [L - 2 * d - 2 * a, ec, hc], { etape: 1, ex: [0, (iy ? 1 : -1) * X * 0.3, 0] }));
    for (ix = 0; ix < 2; ix++) pieces.push(boite("Traverse courte", "pl22", [ix ? L - d - 5 - ec : d + 5, d + a, zc], [ec, P - 2 * d - 2 * a, hc], { etape: 1, ex: [(ix ? 1 : -1) * X * 0.5, 0, 0] }));
    if (p.tablette) {
      var zt = Math.min(180, (H - eT) * 0.3);
      for (iy = 0; iy < 2; iy++) pieces.push(boite("Lisse basse", "sap45", [d + a, iy ? P - d - 45 : d, zt - 45], [L - 2 * d - 2 * a, 45, 45], { etape: 1, ex: [0, (iy ? 1 : -1) * X * 0.4, -X * 0.2] }));
      pieces.push(boite("Tablette basse", p.plateau, [d + a + 2, d, zt], [L - 2 * d - 2 * a - 4, P - 2 * d, MP.ep], { etape: 2, ex: [0, 0, X * 0.35] }));
    }
    for (var k = 0; k < nP; k++) pieces.push(boite(nP > 1 ? (k ? "Plateau (dessus)" : "Plateau (dessous)") : "Plateau", p.plateau, [0, 0, H - eT + k * MP.ep], [L, P, MP.ep], { etape: 3, ex: [0, 0, X * (0.9 + k * 0.35)] }));
    if (L - 2 * d - 2 * a > 1600) alertes.push("Plus de 1,60 m entre les pieds : ajoute une traverse au milieu, sous le plateau.");
    quinc.push({ nom: "Tourillons hêtre Ø 8 × 40 mm", qte: 16 + (p.tablette ? 8 : 0), note: "2 par bout de traverse" });
    quinc.push({ nom: "Colle à bois (vinylique)", qte: 1, unite: "flacon" });
    quinc.push({ nom: p.plateau === "pin18" ? "Équerres réglables à trou allongé + vis 4 × 16 mm (le plateau en bois massif bouge)" : "Équerres 40 mm + vis 4 × 16 mm (fixer le plateau)", qte: L > 1200 ? 10 : 8 });
    if (p.renfort) quinc.push({ nom: "Vis à bois 4 × 40 mm (doublure des traverses)", qte: 2 * Math.ceil((L - 2 * d - 2 * a) / 200) });
    if (nP > 1) quinc.push({ nom: "Vis à bois 4 × 30 mm (coller-visser les deux plateaux)", qte: Math.ceil(L / 200) * Math.ceil(P / 200) });
    if (p.tablette) quinc.push({ nom: "Vis à bois 4 × 60 mm (tablette, à travers les lisses)", qte: 8 });
    var surf = (L * P * 2 + (p.tablette ? L * P * 2 : 0) + 4 * a * 4 * H) / 1e6;
    quinc.push({ nom: "Vernis, huile ou cire pour bois", qte: Math.max(0.5, Math.ceil(surf * 2 / 12 * 2) / 2), unite: "L", note: "2 couches, environ " + fmt(surf, 1) + " m²" });
    var etapes = [
      { titre: "Assembler les deux cadres", texte: "Perce les tourillons au bout des traverses et dans les pieds (Ø 8 mm, gabarit de tourillonnage). Encolle, emboîte les traverses courtes entre deux pieds, serre aux serre-joints. Fais le second cadre.", astuce: "Les traverses sont en retrait de 5 mm sur la face des pieds : ça cache les petits décalages.", n: 1 },
      { titre: "Relier les cadres", texte: "Emboîte les traverses longues" + (p.tablette ? " et les lisses basses" : "") + " entre les deux cadres, encolle, serre. Mesure les diagonales sur le dessus : elles doivent être égales. Laisse sécher." + (p.renfort ? " Colle ensuite la doublure contre chaque traverse longue, à l'intérieur, et visse-la tous les 20 cm." : ""), n: 1 }
    ];
    if (p.tablette) etapes.push({ titre: "Poser la tablette basse", texte: "Pose la tablette sur les deux lisses basses, centre-la entre les pieds, retourne l'ensemble et visse-la par-dessous, quatre vis par lisse.", n: 2 });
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
    var px = [e, L - e - a], milieu = (L > 1200 ? 1 : 0) + (p.renfort ? 1 : 0);
    px.forEach(function (x, i) { [e, l - e - a].forEach(function (y, j) { pieces.push(boite("Pied d'angle", "cl4_45", [x, y, 0], [a, a, H], { etape: 1, ex: [(i ? 1 : -1) * X * 0.15, (j ? 1 : -1) * X * 0.15, 0] })); }); });
    for (var im = 1; im <= milieu; im++) [e, l - e - a].forEach(function (y, j) { pieces.push(boite("Pied du milieu", "cl4_45", [L * im / (milieu + 1) - a / 2, y, 0], [a, a, H], { etape: 1, ex: [0, (j ? 1 : -1) * X * 0.15, 0] })); });
    for (var r = 0; r < rangs; r++) {
      var z = r * (145 + gap);
      pieces.push(boite("Planche de long côté", "cl4_145", [0, 0, z], [L, e, 145], { etape: 1, ex: [0, -X * 0.8, 0] }));
      pieces.push(boite("Planche de long côté", "cl4_145", [0, l - e, z], [L, e, 145], { etape: 1, ex: [0, X * 0.8, 0] }));
      pieces.push(boite("Planche de petit côté", "cl4_145", [0, e, z], [e, l - 2 * e, 145], { etape: 2, ex: [-X * 0.8, 0, 0] }));
      pieces.push(boite("Planche de petit côté", "cl4_145", [L - e, e, z], [e, l - 2 * e, 145], { etape: 2, ex: [X * 0.8, 0, 0] }));
    }
    var nVis = rangs * 4 * 2 * 2 + milieu * rangs * 2 * 2;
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
    var lys = [-80, (P - a) / 2, P + 80], hl = MAT.lit38.sec[1], sp = MAT.ondu;
    lys.forEach(function (y) { pieces.push(barre("Liteau de toit", "lit38", [-100, y, dessus(y) + hl / 2 / cosA], [L + 100, y, dessus(y) + hl / 2 / cosA], [0, 0, 1], { etape: 3, ex: [0, 0, X * 0.8] })); });
    var yA = -150, yB = P + 150, lp = Math.hypot(yB - yA, k2 * (yB - yA)), np = Math.ceil((L + 200) / sp.utile[1]);
    for (i = 0; i < np; i++) {
      var x0 = -100 + i * sp.utile[1], lgp = Math.min(sp.plaque[1], L + 100 - x0 + 10);
      pieces.push(prisme("Plaque ondulée", "ondu", [[0, 0], [lgp, 0], [lgp, Math.min(lp, sp.plaque[0])], [0, Math.min(lp, sp.plaque[0])]], 3,
        [x0, yA, dessus(yA) + (hl + 2) / cosA], [1, 0, 0], [0, yB - yA, k2 * (yB - yA)], { etape: 4, ex: [0, 0, X * 1.1] }));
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
    var ond = MAT.ondu, np = Math.ceil((W + 224) / ond.utile[1]);
    for (var i = 0; i < np; i++) {
      var w2 = Math.min(ond.plaque[1], W + 224 - i * ond.utile[1]);
      pieces.push(prisme("Plaque ondulée", "ondu", [[0, 0], [w2, 0], [w2, larg], [0, larg]], 3, plus(o2, [i * ond.utile[1], 0, 0]), [1, 0, 0], v, { etape: 3, ex: [0, 0, X * 0.9] }));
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
    quinc.push({ nom: "Verrous à targette + mousqueton (un renard fait glisser un verrou simple)", qte: 2 + (p.parc ? 1 : 0) });
    quinc.push({ nom: "Grille d'aération en métal (haut de façade)", qte: 2 });
    quinc.push({ nom: "Clous à tête large pour plaques ondulées", qte: np * 20 });
    quinc.push({ nom: "Lasure ou peinture extérieure (OSB)", qte: Math.max(1, Math.ceil((2 * W * Hf + 2 * D * Hf + W * D) / 1e6 * 2 / 10)), unite: "L" });
    if (p.parc) {
      quinc.push({ nom: "Cavaliers galvanisés (fixer le grillage)", qte: Math.ceil(grillM2 * 8), note: "environ tous les 15 cm" });
      quinc.push({ nom: "Portillon de jardin grillagé (ou cadre en carrelet, grillage et deux charnières)", qte: 1 });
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
    var p = pr.params, L = p.L, l = p.l, Hb = p.H, pente = (p.pente || 8) / 100, hb = 175, gros = p.l > 3500 || Hb + pente * l > 2400;
    // La hauteur demandée est libre sous la sablière : Hb devient le dessus de la sablière arrière. Un poteau de 120 se vend en 2,40 m, un 150 en 3 m.
    Hb += hb;
    var pm = gros ? "pot145" : "pot120", a = MAT[pm].sec[0], Hh = Hb + pente * (l - a), X = Math.max(L, l) * 0.18;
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
    // Sablières sur les poteaux : deux bastaings du rayon, côte à côte et vissés entre eux (une poutre 90 × 200 ne se vend qu'en négoce).
    // Plus long que les barres de 6 m : chacun se raccorde au milieu d'un poteau, pas le même pour les deux.
    var cxs = xs.map(function (x) { return x + a / 2; }), plis = L <= 6000 ? [[0, L], [0, L]] : [[0, cxs[1], L], [0, cxs[n - 2], L]];
    [[0, Hh - hb], [l - a, Hb - hb]].forEach(function (q, j) {
      plis.forEach(function (bouts, ip) {
        for (var ib = 0; ib + 1 < bouts.length; ib++) pieces.push(boite("Sablière (bastaing)", "bast", [bouts[ib], q[0] + a / 2 - 63 + 63 * ip, q[1]], [bouts[ib + 1] - bouts[ib], 63, hb], { etape: 3, ex: [0, (j ? 1 : -1) * X * 0.4 + (ip ? 1 : -1) * X * 0.05, X * 0.4] }));
      });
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
    var cv = MAT[p.couverture] ? p.couverture : "bac", ut = MAT[cv].utile, ns = Math.ceil((L + 200) / ut);
    // Les tôles et les plaques se vendent en longueurs fixes : au-delà, deux rangs, celui du haut par-dessus celui du bas.
    var vendues = MAT[cv].longueurs, plusL = vendues[vendues.length - 1], recouvre = 300, rangsT = lp <= plusL ? [[0, lp]] : null;
    if (!rangsT) { var bas = Math.min(plusL, longueurVendue(MAT[cv], (lp + recouvre) / 2)), haut = lp + recouvre - bas; if (haut > plusL) { haut = plusL; bas = lp + recouvre - haut; } rangsT = [[lp - bas, bas], [0, haut]]; }
    if (rangsT.length > 1) alertes.push(cv === "bac" ? "Le toit fait " + cm(Math.round(lp)) + " dans la pente et les tôles du commerce s'arrêtent à " + m(plusL) + " : deux rangs, celui du haut recouvre l'autre de 30 cm au moins, avec un joint mousse sous le recouvrement." : "Le toit fait " + cm(Math.round(lp)) + " dans la pente et les plaques s'arrêtent à " + m(plusL) + " : deux polycarbonates ne se recouvrent pas sans fuite. Réduis la largeur, ou choisis le bac acier.");
    var v = [0, yb - ya, k * (yb - ya)];
    for (i = 0; i < ns; i++) {
      var w2 = Math.min(ut, L + 200 - i * ut);
      rangsT.forEach(function (rg, ir) {
        var s = rg[0] / lp, dz = (75 + ir * 4) / cosA;
        pieces.push(prisme(cv === "bac" ? "Tôle de bac acier" : "Plaque de polycarbonate", cv, [[0, 0], [w2, 0], [w2, rg[1]], [0, rg[1]]], cv === "bac" ? 30 : 16,
          [-100 + i * ut, ya + v[1] * s, dessus(ya) + v[2] * s + dz], [1, 0, 0], v, { etape: 6, ex: [0, 0, X * 1.9] }));
      });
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
    quinc.push({ nom: "Pieds de poteau galvanisés pour bois de " + a / 10 + " × " + a / 10 + " cm (en U ou à platine)", qte: 2 * n });
    quinc.push({ nom: "Boulons Ø 12 mm + rondelles (pieds de poteau)", qte: 4 * n, note: "ou tige filetée de 12 coupée à longueur, avec ses écrous" });
    quinc.push({ nom: "Équerres de charpente renforcées (sablière sur poteau)", qte: 4 * n });
    quinc.push({ nom: "Sabots ou équerres de chevron", qte: 2 * nc * 2 });
    quinc.push({ nom: "Vis de charpente 6 × 120 mm", qte: 4 * 2 * n * 2 + nc * nl * 2 + 2 * Math.ceil(L / 300) });
    quinc.push({ nom: cv === "bac" ? "Vis autoperceuses avec rondelle étanche" : "Vis de fixation polycarbonate avec rondelle", qte: ns * nl * 4 });
    if (cv === "poly") quinc.push({ nom: "Profilés de jonction et bandes d'obturation pour polycarbonate", qte: ns + 1 });
    quinc.push({ nom: "Lasure ou saturateur extérieur", qte: Math.max(2, Math.ceil(L * l / 1e6 * 0.6)), unite: "L" });
    var etapes = [
      { titre: "Implanter et couler les plots", texte: "Trace l'emprise au cordeau et vérifie les diagonales. Creuse " + 2 * n + " trous de 40 × 40 × 50 cm, coule le béton, scelle les pieds de poteau alignés au cordeau, de niveau entre eux. Laisse durcir au moins une semaine.", astuce: "Plante un piquet à chaque angle, tends le cordeau : deux diagonales égales = rectangle juste.", n: 1 },
      { titre: "Dresser les poteaux", texte: "Coupe les poteaux à la longueur (la rangée avant est plus haute). Boulonne-les dans les pieds, mets-les d'aplomb sur deux faces et étaie-les avec des planches en biais.", n: 2 },
      { titre: "Poser les sablières et les contrefiches", texte: "Chaque sablière est faite de deux bastaings côte à côte" + (L > 6000 ? ", raccordés au milieu d'un poteau, jamais entre deux" : "") + ". À deux, pose-les sur les poteaux, visse-les l'un à l'autre tous les 30 cm, en quinconce, puis vérifie le niveau et fixe-les avec les équerres. Visse les contrefiches à 45° entre poteau et sablière : elles empêchent le car-port de se déformer.", n: 3 },
      { titre: "Poser les chevrons", texte: "Trace un chevron tous les " + cm((L - 63) / (nc - 1)) + ". Pose-les sur les sablières avec 30 cm de débord, fixe-les avec les sabots.", n: 4 },
      { titre: "Visser les liteaux", texte: "Visse les liteaux en travers des chevrons, parallèles entre eux, tous les " + cm((yb - ya - 80) / (nl - 1)) + " environ." + (nm > 1 ? " Les liteaux trop longs sont en " + nm + " morceaux : aboute-les au milieu d'un chevron." : ""), n: 5 },
      { titre: "Couvrir", texte: "Pose les " + (cv === "bac" ? "tôles" : "plaques") + " en commençant à l'opposé des vents dominants, recouvrement d'une nervure. Visse en haut des nervures, dans chaque liteau. Retire les étais.", astuce: "Travaille à deux et jamais par grand vent : une tôle fait voile.", n: 6 }
    ];
    return {
      pieces: pieces, quinc: quinc, etapes: etapes, alertes: alertes, dims: [L, l, Math.round(Hh + sb + 130)],
      chiffres: [{ v: fmt(emprise, 1) + " m²", t: "d'emprise au sol" }, { v: cm(p.H), t: "sous la sablière basse" }],
      outils: ["Mètre ruban", "Niveau à bulle", "Cordeau", "Équerre", "Bêche", "Brouette", "Scie circulaire", "Perceuse-visseuse", "Clés plates", "Serre-joints", "Escabeau", "Gants", "Lunettes", "Casque antibruit"],
      avant: [{ titre: "Faire valider le projet", texte: "Avant d'acheter et de couper, montre ce plan à un charpentier : il confirme ou corrige les sections, les assemblages, les plots et les ancrages. Passe aussi en mairie, et attends sa réponse écrite.", astuce: "Emporte une photo de l'emplacement et les cotes : la pente du terrain et la distance à la limite de propriété comptent." }],
      risque: true,   // le chantier fait confirmer les consignes avant de valider une étape
      securite: "À deux au minimum pour lever les bastaings et les tôles. Escabeau stable sur sol plat ; ne marche jamais sur la couverture. Gants pour les tôles : les bords coupent.",
      controle: "Poteaux d'aplomb, structure qui ne bouge pas quand on la pousse, eau qui s'écoule à l'arrière.",
      temps: 960 + pieces.length * 6
    };
  }

  // ------------------------------------------------------------ le meuble dessiné d'un seul jet
  // On lit tout le dessin : le contour (rempli par l'intérieur, les traits qui dépassent sont ignorés),
  // puis les traits intérieurs (étagères, séparations, panneaux en biais).
  // Les angles droits l'emportent : un petit trait n'est gardé en biais que s'il penche franchement (plus de 22°). Un long
  // trait se tire plus droit à la main : au-delà de 9° de pente, le biais est voulu (un côté à 80° n'est pas redressé).
  // libreMain : l'aide « Angles droits » est coupée, tout biais de plus de 3° est gardé. T : la taille du dessin.
  // Une vue de côté penche au doigt plus que le meuble voulu : un bord n'y est en biais que s'il se décale d'au moins 22 % de la
  // vue. Le bas d'un meuble posé au sol est plat. (Un biais plus léger se donne dans les plans 2D, au degré près.)
  var BIAIS = 22, FRANC = 0.22, libreMain = false, cadreLu = null;
  function sorteBord(a, b, T) {
    var dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]), s = sorte(b[0] - a[0], b[1] - a[1], T), c = cadreLu; if (s !== "D" || libreMain || !c) return s;
    if (dx > c.W * 0.5 && dy < c.H * FRANC && Math.max(a[1], b[1]) > c.y1 - c.H * 0.08) return "H";
    if (!c.cote || sorte(dx, dy) === "D") return s;
    if (dx < dy ? dx >= c.W * FRANC : dy >= c.H * FRANC) return s;
    if (dx < dy ? dy > c.H * 0.45 : dx > c.W * 0.45) c.droit = true;
    return dx < dy ? "V" : "H";
  }
  function sorte(dx, dy, T) {
    var a = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI), s = BIAIS; if (a > 90) a = 180 - a;
    if (T) s = libreMain ? 3 : BIAIS - 13 * Math.min(1, Math.max(0, (Math.hypot(dx, dy) / T - 0.15) / 0.3));
    return a < s ? "H" : a > 90 - s ? "V" : "D";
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
  // Rend aussi ferme (le contour ne se fermait pas : ses bouts ont été reliés) ou ouvert (rien à faire : le rectangle qui
  // l'entoure est pris), et arrondis (le nombre de coins arrondis au doigt redevenus droits).
  // o.libre : sans redresser les angles.
  function lireDessin(traits, essai, o) {
    libreMain = !!(o && o.libre); cadreLu = null;
    traits = traits.filter(function (t) { return t.length > 1; });
    var tous = [].concat.apply([], traits);
    if (tous.length < 6) return null;
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    tous.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var W = x1 - x0, H = y1 - y0, T = Math.max(W, H); if (W < 40 || H < 40) return null;
    if (o && o.vue && o.vue !== "dessus" && o.vue !== "dessous") cadreLu = { W: W, H: H, y1: y1, cote: o.vue === "droite" || o.vue === "gauche" };
    var cadre0 = cadreLu;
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
    var contour = null, arrondis = 0;
    if (nb > 0.12 * (W / c) * (H / c)) contour = bord(plein);
    // Des traits loin de la forme trouvée : le contour ne se ferme pas. On relie ses bouts libres, et on relit.
    var gros = dilater(plein, 3), horsLa = 0, total = 0;
    traits.forEach(function (t) { for (var i = 0; i + 1 < t.length; i++) { var l = Math.hypot(t[i + 1][0] - t[i][0], t[i + 1][1] - t[i][1]), mx = Math.round(((t[i][0] + t[i + 1][0]) / 2 - x0) / c) + pad, my = Math.round(((t[i][1] + t[i + 1][1]) / 2 - y0) / c) + pad; total += l; if (!gros[my * gw + mx]) horsLa += l; } });
    if (!contour || contour.length < 3 || horsLa > 0.14 * total) {
      if (!essai) {
        var bords0 = bordsAbsents(traits, x0, y0, x1, y1, T), entier = bords0.length ? lireDessin(traits.concat(bords0), true, o) : null;
        if (entier && !entier.ouvert && entier.hors < 0.03) { entier.ferme = true; entier.ajouts = bords0; return entier; }
        var plus2 = relier(traits, T);
        if (plus2.length) { var relu = lireDessin(traits.concat(plus2), true, o); if (relu && !relu.ouvert) { relu.ferme = true; relu.ajouts = plus2; return relu; } }
      }
      contour = null;
    }
    // Un coin resté entrouvert vide la case voisine : des traits restent hors de la forme. Si relier les bouts les y ramène, c'est la bonne.
    if (contour && !essai && horsLa > 0.015 * total) {
      var plus3 = relier(traits, T), mieux = plus3.length ? lireDessin(traits.concat(plus3), true, o) : null;
      if (mieux && !mieux.ouvert && mieux.hors < 0.4 * horsLa / total) { mieux.ferme = true; mieux.ajouts = plus3; return mieux; }
      cadreLu = cadre0;
    }
    var ouvert = !contour;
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
      var dense = contour;
      contour = simplifier(contour.slice(0, kf + 1), tol).slice(0, -1).concat(simplifier(contour.slice(kf).concat([contour[0]]), tol).slice(0, -1));
      dense = dense.slice(); contour = recaler(contour, dense, T);
      var cr = coinsRonds(contour, dense, T); contour = cr.pts; arrondis = cr.n;
    }
    contour = redresser(contour, T);
    if (!contour || contour.length < 3 || Math.abs(aire2(contour)) < 0.08 * W * H) contour = [[x0, y1], [x1, y1], [x1, y0], [x0, y0]];
    if (!ouvert) contour = rentrer(sansTalon(contour, T), 2 * c);
    // 4. Les traits intérieurs : ceux qui ne longent pas le contour.
    var segs = [];
    traits.forEach(function (t) {
      var s = simplifier(t, T * 0.04);
      for (var i = 0; i + 1 < s.length; i++) {
        var a = s[i], b = s[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < Math.min(W, H) * 0.14) continue;
        var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], so = sorte(b[0] - a[0], b[1] - a[1], T), longe = false;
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
    var res = { ratio: (bx1 - bx0) / (by1 - by0), cadre: [bx0, by0, bx1, by1], contour: C, segments: fus.map(function (s) { return { a: f(s.a), b: f(s.b) }; }) };
    res.hors = total ? horsLa / total : 0; if (ouvert) res.ouvert = true; if (cadreLu && cadreLu.droit) res.redresse = true; if (arrondis) res.arrondis = arrondis;
    return res;
  }
  // Un petit bout droit au pied d'un biais (le doigt a tourné trop tard) : le biais, prolongé, arrive au même coin.
  function sansTalon(P, T) {
    for (var i = 0; i < P.length && P.length > 4; i++) {
      var n = P.length, a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n];   // b-c : le petit bout
      if (Math.hypot(c[0] - b[0], c[1] - b[1]) > T * 0.17) continue;
      var s0 = sorteBord(a, b, T), s1 = sorteBord(b, c, T), s2 = sorteBord(c, d, T); if (s1 === "D") continue;
      var X = s2 === "D" && s0 !== "D" && s0 !== s1 ? inter2(a, [b[0] - a[0], b[1] - a[1]], c, [d[0] - c[0], d[1] - c[1]]) : null, coin = b;
      if (!X && s0 === "D" && s2 !== "D" && s2 !== s1) { X = inter2(a, [b[0] - a[0], b[1] - a[1]], c, [d[0] - c[0], d[1] - c[1]]); coin = c; }
      if (X && Math.hypot(X[0] - coin[0], X[1] - coin[1]) < T * 0.045) { P = P.filter(function (q) { return q !== b && q !== c; }); P.splice(i < n - 1 ? i : P.length, 0, X); i = -1; }
    }
    return P;
  }
  // Le contour suivi fait le tour des traits épaissis : chaque bord revient de d vers l'intérieur, sur le trait lui-même.
  function rentrer(P, d) {
    var s = aire2(P) > 0 ? 1 : -1, n = P.length, l = P.map(function (a, i) { var b = P[(i + 1) % n], w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / w, (b[1] - a[1]) / w]; return { p: [a[0] - u[1] * d * s, a[1] + u[0] * d * s], d: u }; });
    var r = l.map(function (e, i) { var f = l[(i + n - 1) % n]; return inter2(f.p, f.d, e.p, e.d) || e.p; });
    return r.every(function (q, i) { return Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) < 6 * d; }) && contourSimple(r) ? r : P;
  }
  // En 3D, deux faces ont une arête en commun, et la main ne la dessine qu'une fois. Les bords entiers du cadre qu'aucun trait
  // ne suit, d'un coin à l'autre : ils ne servent que s'ils ferment le contour à eux seuls.
  function bordsAbsents(traits, x0, y0, x1, y1, T) {
    return [[0, y0, 1], [0, y1, 1], [1, x0, 0], [1, x1, 0]].map(function (c) {   // c : 0 un bord couché, 1 un bord debout ; sa place ; l'axe de cette place
      var k = 1 - c[2], m = c[2], a = k ? y0 : x0, b = k ? y1 : x1, l = [], suivi = 0;
      traits.forEach(function (t) { for (var i = 0; i + 1 < t.length; i++) if (Math.abs(t[i][m] - c[1]) < T * 0.08 && Math.abs(t[i + 1][m] - c[1]) < T * 0.08) l.push([Math.min(t[i][k], t[i + 1][k]), Math.max(t[i][k], t[i + 1][k])]); });
      l.sort(function (p, q) { return p[0] - q[0]; }); var fin = a; l.forEach(function (p) { suivi += Math.max(0, p[1] - Math.max(fin, p[0])); fin = Math.max(fin, p[1]); });
      return suivi > (b - a) * 0.2 ? null : k ? [[c[1], y0], [c[1], y1]] : [[x0, c[1]], [x1, c[1]]];
    }).filter(Boolean);
  }
  // Les traits à ajouter pour fermer un contour : chaque bout libre rejoint le plus proche. Deux bouts qui filent l'un vers
  // l'autre à angle droit se prolongent jusqu'à leur coin ; sinon, un trait droit.
  function relier(traits, T) {
    var bouts = [];
    traits.forEach(function (t, i) {
      [0, 1].forEach(function (fin) {
        var P = fin ? t[t.length - 1] : t[0], k = fin ? t.length - 1 : 0, pas = fin ? -1 : 1, lg = 0, Q = P;
        while (t[k + pas] && lg < T * 0.12) { k += pas; lg = Math.hypot(t[k][0] - P[0], t[k][1] - P[1]); Q = t[k]; }
        // Libre : aucun autre trait ne passe tout près (ni le sien, plus loin que son propre bout).
        var pris = traits.some(function (o, j) { for (var m = 0; m + 1 < o.length; m++) { if (j === i && Math.hypot(o[m][0] - P[0], o[m][1] - P[1]) < T * 0.16) continue; if (distSeg(P, o[m], o[m + 1]) < T * 0.05) return true; } return false; });
        if (!pris) { var dx = P[0] - Q[0], dy = P[1] - Q[1], n = Math.hypot(dx, dy) || 1; if (Math.abs(dx) > 2.4 * Math.abs(dy)) dy = 0; else if (Math.abs(dy) > 2.4 * Math.abs(dx)) dx = 0; n = Math.hypot(dx, dy) || 1; bouts.push({ p: P, d: [dx / n, dy / n], i: i }); }
      });
    });
    var paires = [], r = [];
    bouts.forEach(function (a, i) { bouts.forEach(function (b, j) { if (j > i) paires.push({ a: a, b: b, l: Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) }); }); });
    paires.sort(function (p, q) { return p.l - q.l; }).forEach(function (c) {
      var a = c.a, b = c.b; if (a.pris || b.pris || c.l < 1) return; a.pris = b.pris = true;
      var X = Math.abs(a.d[0] * b.d[0] + a.d[1] * b.d[1]) < 0.35 ? inter2(a.p, a.d, b.p, b.d) : null;
      var devant = X && (X[0] - a.p[0]) * a.d[0] + (X[1] - a.p[1]) * a.d[1] > -T * 0.04 && (X[0] - b.p[0]) * b.d[0] + (X[1] - b.p[1]) * b.d[1] > -T * 0.04;
      r.push(devant ? [a.p, X, b.p] : [a.p, b.p]);
    });
    return r;
  }
  // Chaque bord suit le milieu de son tracé, pas ses deux bouts : un coin un peu rond ne fait plus pencher les bords voisins.
  // Les points déplacés prennent leur place dans dense.
  function recaler(S, dense, T) {
    var n = S.length, idx = S.map(function (p) { return dense.indexOf(p); });
    var lignes = S.map(function (a, i) {
      var b = S[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ia = idx[i], nb = (idx[(i + 1) % n] - ia + dense.length) % dense.length, p = { p: a, d: [b[0] - a[0], b[1] - a[1]] };
      if (l < T * 0.12 || ia < 0 || nb < 8) return p;
      var P = []; for (var k = Math.ceil(nb * 0.2); k <= nb * 0.8; k++) P.push(dense[(ia + k) % dense.length]);
      var mx = 0, my = 0; P.forEach(function (q) { mx += q[0] / P.length; my += q[1] / P.length; });
      var xx = 0, yy = 0, xy = 0; P.forEach(function (q) { xx += (q[0] - mx) * (q[0] - mx); yy += (q[1] - my) * (q[1] - my); xy += (q[0] - mx) * (q[1] - my); });
      var t = Math.atan2(2 * xy, xx - yy) / 2; return { p: [mx, my], d: [Math.cos(t), Math.sin(t)] };
    });
    return S.map(function (a, i) {
      var u = lignes[(i - 1 + n) % n], v = lignes[i], X = inter2(u.p, u.d, v.p, v.d);
      if (!X || Math.hypot(X[0] - a[0], X[1] - a[1]) > T * 0.1) return a;
      if (idx[i] >= 0) dense[idx[i]] = X; return X;
    });
  }
  // Un coin arrondi au doigt devient, une fois simplifié, un ou deux petits biais entre un bord droit et un autre : il redevient
  // un coin. Un vrai pan coupé, dessiné droit, reste : c'est le tracé qui le dit (bombé, ou droit). dense : le contour point par point.
  function coinsRonds(S, dense, T) {
    var nb = 0;
    for (var tour = 0; tour < 12; tour++) {
      var n = S.length, fait = false; if (n < 5) break;
      var so = S.map(function (a, i) { return sorteBord(a, S[(i + 1) % n], T); });
      for (var i = 0; i < n && !fait; i++) {
        if (so[i] !== "D" || so[(i - 1 + n) % n] === "D") continue;
        var k = 1; while (k < 4 && so[(i + k) % n] === "D") k++;
        var av = so[(i - 1 + n) % n], ap = so[(i + k) % n]; if (ap === "D" || ap === av || n - k + 1 < 4) continue;
        var A = S[i], B = S[(i + k) % n], X = av === "H" ? [B[0], A[1]] : [A[0], B[1]], ch = Math.hypot(B[0] - A[0], B[1] - A[1]);
        if (ch < T * 0.03 || ch > T * 0.5) continue;
        var ia = dense.indexOf(A), ib = dense.indexOf(B); if (ia < 0 || ib < 0) continue;
        var nx = -(B[1] - A[1]) / ch, ny = (B[0] - A[0]) / ch, vers = (X[0] - A[0]) * nx + (X[1] - A[1]) * ny > 0 ? 1 : -1, bombe = 0;
        for (var m = ia; m !== ib; m = (m + 1) % dense.length) bombe = Math.max(bombe, vers * ((dense[m][0] - A[0]) * nx + (dense[m][1] - A[1]) * ny));
        if (bombe / ch < 0.12) continue;
        // A, B et ce qui les sépare laissent la place au coin.
        var ote = {}; for (m = 0; m <= k; m++) ote[(i + m) % n] = 1;
        var nv = []; for (m = 0; m < n; m++) { var q = (i + m) % n; if (!m) nv.push(X); if (!ote[q]) nv.push(S[q]); }
        // Le nouveau coin garde une place dans le tracé, pour les coins suivants.
        dense = dense.slice(); dense[ia] = X; S = nv; nb++; fait = true;
      }
      if (!fait) break;
    }
    return { pts: S, n: nb };
  }
  // Une vue de côté, de dessus ou de dessous dessinée au doigt : son contour en fractions de son cadre (y vers le
  // haut de la toile), ou null (rien de lisible). droit : c'est un simple rectangle, la vue n'apporte pas de forme.
  function lireVue(traits, o) {
    var f = lireDessin(traits, false, o); if (!f) return null;
    var C = f.contour, droit = C.length === 4 && C.every(function (q) { return (q[0] < 0.001 || q[0] > 0.999) && (q[1] < 0.001 || q[1] > 0.999); });
    return { ratio: f.ratio, contour: C, droit: droit, ferme: f.ferme, ouvert: f.ouvert, arrondis: f.arrondis };
  }
  // Un contour à main levée devient un polygone net : côtés horizontaux et verticaux, biais seulement s'ils sont francs.
  function redresser(pts, T) {
    for (var passe = 0; passe < 4; passe++) {
      var n = pts.length; if (n < 3) return null;
      var bords = [];
      for (var i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % n]; bords.push({ a: a, b: b, s: sorteBord(a, b, T) }); }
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
      f.forEach(function (e) { if (e.s === "H") e.v = (e.a[1] + e.b[1]) / 2; else if (e.s === "V") e.v = (e.a[0] + e.b[0]) / 2; e.l = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]); });
      // Deux morceaux d'un même bord, que le petit biais séparait : un seul, là où il est le plus long.
      for (i = 0; i < f.length && f.length > 3; i++) {
        var e1 = f[i], e2 = f[(i + 1) % f.length]; if (e1.s === "D" || e1.s !== e2.s || Math.abs(e1.v - e2.v) > T * 0.13) continue;
        e1.v = (e1.v * e1.l + e2.v * e2.l) / (e1.l + e2.l); e1.b = e2.b; e1.l += e2.l; f.splice((i + 1) % f.length, 1); i = -1;
      }
      ["H", "V"].forEach(function (s) {
        var l = f.filter(function (e) { return e.s === s; }).sort(function (p, q) { return p.v - q.v; }), g = [];
        l.forEach(function (e) { var d = g[g.length - 1]; if (d && e.v - d[d.length - 1].v < T * 0.045) d.push(e); else g.push([e]); });
        g.forEach(function (gr) { var m = gr.reduce(function (t, e) { return t + e.v; }, 0) / gr.length; gr.forEach(function (e) { e.v = m; }); });
      });
      // Une fois les bords droits à leur place, un petit biais qui ne fait qu'écorner leur coin s'en va aussi.
      function coin(e) { return e.s === "H" ? { p: [0, e.v], d: [1, 0] } : { p: [e.v, 0], d: [0, 1] }; }
      for (i = 0; i < f.length && f.length > 4; i++) {
        var av = f[(i - 1 + f.length) % f.length], ap = f[(i + 1) % f.length]; if (f[i].s !== "D" || av.s === "D" || ap.s === "D" || av.s === ap.s) continue;
        var dl = { p: f[i].a, d: [f[i].b[0] - f[i].a[0], f[i].b[1] - f[i].a[1]] }, q1 = inter2(coin(av).p, coin(av).d, dl.p, dl.d), q2 = inter2(coin(ap).p, coin(ap).d, dl.p, dl.d);
        if (q1 && q2 && Math.hypot(q1[0] - q2[0], q1[1] - q2[1]) < T * 0.13) { f.splice(i, 1); i = -1; }
      }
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
    var FM = formes(pr, L, H, D), C = FM.creuse || dz.contour.map(function (q) { return [q[0] * L, q[1] * H]; }); if (aire2(C) < 0) C.reverse();
    var n = C.length, pieces = [], quinc = [], alertes = [], vis = 0, obstacles = [], onglets = 0;
    if (FM.flottants.length) alertes.push("Un vide dessiné ne touche ni l'avant ni le mur : on ne pourrait pas y accéder, il n'est pas creusé. Tire-le jusqu'à l'avant.");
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
    // Un décrochement de l'avant (un L vu de dessus) : une séparation monte de bas en haut et ferme le retour. Le dessus, le
    // dessous et les étagères viennent buter contre elle : rien que des rectangles, faciles à trouver et à couper.
    var joues = [], etages = [], entiers = {}, partages = [], infos = [], tasseaux = false;
    if (p.joues) {
      joues = FM.sauts().map(function (s, k) { var x0 = milieuJoue(s, e) - e / 2; return { k: k, t: s.t, x0: x0, x1: x0 + e, z0: s.z0, z1: s.z1, ouvre: s.ouvre }; });
      etages = FM.etages().map(function (s) { return { t: s.t, z: milieuJoue(s, e), x0: s.x0 || 0, x1: s.x1 == null ? L : s.x1 }; });
      // Une séparation qui ne ferme qu'un niveau s'arrête contre un panneau, en bas et en haut.
      joues.forEach(function (j) { if (j.z0 == null) return; [j.z0, j.z1].forEach(function (z) { if (z > 40 && z < H - 40 && !etages.some(function (s) { return Math.abs(s.t - z) < 40; })) etages.push({ t: z, z: z, x0: 0, x1: L }); }); });
      // Le plateau qui ferme le bas s'arrête lui aussi au bord d'une zone vide.
      FM.ouverts.forEach(function (c) {
        etages = [].concat.apply([], etages.map(function (s) {
          if (s.t < c.z0 + 45 || s.t > c.z1 - 45 || Math.min(s.x1, c.x1) - Math.max(s.x0, c.x0) < 20) return [s];
          return [[s.x0, Math.min(s.x1, c.x0)], [Math.max(s.x0, c.x1), s.x1]].filter(function (r) { return r[1] - r[0] > 45; }).map(function (r) { return { t: s.t, z: s.z, x0: r[0], x1: r[1], coupe: true }; });
        }));
      });
      etages.sort(function (a, b) { return a.t - b.t; });
    }
    // Ouverte vers l'intérieur, l'aile d'un L et la partie du fond ne font qu'un volume : rien ne se dresse au coin, sauf ce qu'on y dessine
    // ou ce qu'il faut pour tenir une planche qui s'y arrête (Nico, 02/01/2027).
    var coins = joues.filter(function (j) { return j.ouvre; }); if (coins.length) dz = souder(dz, coins);
    joues = joues.filter(function (j) { return !j.ouvre || (j.ferme = coinTenu(j)); });
    var libres0 = coins.filter(function (j) { return !j.ferme; }), derriere = false, murales = false; if (libres0.length) dz = passerDerriere(dz, libres0);
    // Une étagère du fond qui s'arrête au coin continue derrière l'aile, jusqu'au côté : elle y tient, et rien ne ferme le coin. Une étagère de
    // l'aile s'arrête net au bord de l'aile. ras : les ailes derrière lesquelles elle passe ; bordA, bordB : son bout libre (Nico, 02/01/2027).
    function passerDerriere(z, l) {
      var S = (z.segments || []).map(function (s) {
        if (Math.abs(s.a[1] - s.b[1]) * H > 20 || Math.abs(s.a[0] - s.b[0]) * L < 30) return s; var n = copie(s), v = (s.a[1] + s.b[1]) / 2, x = [Math.min(s.a[0], s.b[0]) * L, Math.max(s.a[0], s.b[0]) * L], sens = s.a[0] <= s.b[0], change = false;
        l.forEach(function (j) {
          var a = j.ouvre, d = !!a.droite, t = j.t; if (v * H < a.z0 || v * H > a.z1) return;
          if (d ? x[0] >= t - 60 : x[1] <= t + 60) { x[d ? 0 : 1] = t; n[d === sens ? "bordA" : "bordB"] = change = true; }
          else if (!s.y && Math.abs(x[d ? 1 : 0] - t) <= 60) { x[d ? 1 : 0] = d ? L : 0; (n.ras = n.ras || []).push(d ? "d" : "g"); n.avant = Math.min(n.avant || 1e9, a.y1); change = derriere = true; }
        });
        if (change) { n.a = [x[sens ? 0 : 1] / L, v]; n.b = [x[sens ? 1 : 0] / L, v]; n.dessine = [Math.abs(n.a[0] - s.a[0]) * L > 0.5 ? s.a[0] : null, Math.abs(n.b[0] - s.b[0]) * L > 0.5 ? s.b[0] : null]; } return n;
      });
      return { contour: z.contour, segments: S };
    }
    // Deux traits à la même hauteur qui se rejoignent au coin sont une seule étagère, en L.
    function souder(z, l) {
      var S = (z.segments || []).slice(); function plat(s) { return Math.abs(s.a[1] - s.b[1]) * H < 20 && Math.abs(s.a[0] - s.b[0]) * L > 30; } function bornes(s) { return [Math.min(s.a[0], s.b[0]) * L, Math.max(s.a[0], s.b[0]) * L]; }
      l.forEach(function (j) { S.forEach(function (s, i) {
        if (!s || !plat(s) || Math.abs(bornes(s)[1] - j.t) > 60) return; var g = !j.ouvre.droite, n = -1; function auMur(x) { return !x.y || Math.max(x.y[0], x.y[1]) * p.P >= j.ouvre.y1 + 30; }
        S.forEach(function (o, k) { if (n < 0 && o && k !== i && plat(o) && (g ? !o.y && auMur(s) : !s.y && auMur(o)) && Math.abs(o.a[1] + o.b[1] - s.a[1] - s.b[1]) * H < 80 && Math.abs(bornes(o)[0] - j.t) <= 60) n = k; });
        if (n < 0) return; var y = (s.a[1] + s.b[1]) / 2, r = copie(s); r.a = [bornes(s)[0] / L, y]; r.b = [bornes(S[n])[1] / L, y]; S[i] = r;
        // L'étagère de l'aile partait d'une séparation : la planche en L aussi (des). soude : de quoi la réécrire en deux traits.
        var w = g ? s : S[n]; if (w.y) { r.des = Object.assign({}, s.des); r.des[g ? "g" : "d"] = Math.min(w.y[0], w.y[1]) * p.P; } delete r.y; r.soude = (s.soude || []).concat([{ n: n, t: j.t, de: S[n] }]); if (!s.soude) r.avant0 = s; S[n] = { a: [0, 0], b: [0, 0], mort: true };
      }); });
      return { contour: z.contour, segments: S };
    }
    // Les traits comme ils sont dessinés : jusqu'au coin, sans la partie que l'aile cache.
    function commeDessine(s) { if (!s.dessine) return s; var r = copie(s); ["a", "b"].forEach(function (w, k) { if (s.dessine[k] != null) r[w] = [s.dessine[k], s[w][1]]; }); ["dessine", "ras", "avant", "bordA", "bordB"].forEach(function (c) { delete r[c]; }); return r; }
    // Pourquoi il faut quand même une séparation au coin : dessinée là, ou une porte la touche. Un L trop grand pour un
    // panneau n'en demande pas : ses deux planches tiennent par un renfort (partager, plus bas).
    function coinTenu(j) {
      var S = dz.segments || [], a = j.ouvre;
      if (S.some(function (s) { return Math.abs(s.a[0] - s.b[0]) * L < 20 && Math.abs(s.a[1] - s.b[1]) * H > 60 && Math.abs((s.a[0] + s.b[0]) / 2 * L - j.t) < 60; })) return "trait";
      if ((pr.cellules || []).some(function (q) { return q.type && q.type !== "ouvert" && pointsDe(q).some(function (z) {
        var x = z[0] * L, h = z[1] * H; if (h < a.z0 || h > a.z1 || (a.droite ? x > j.t : x < j.t)) return false;
        return !S.some(function (s) { var v = (s.a[0] + s.b[0]) / 2 * L; return Math.abs(s.a[0] - s.b[0]) * L < 20 && Math.min(s.a[1], s.b[1]) * H < h && Math.max(s.a[1], s.b[1]) * H > h && (a.droite ? v > x && v < j.t : v < x && v > j.t); });
      }); })) { alertes.push("Une porte ou des tiroirs touchent le coin du meuble : une séparation les y tient."); return "porte"; }
      return "";
    }
    function bute(j, s) { return s.entier || j.z0 != null && (Math.abs(s.t - j.z0) < 40 || Math.abs(s.t - j.z1) < 40); }   // la séparation s'arrête à ce plateau
    function auNiveau(j, z0, z1) { return j.z0 == null || Math.min(z1, j.z1) - Math.max(z0, j.z0) > 0.5 * Math.min(z1 - z0, j.z1 - j.z0) || Math.min(z1, j.z1 + 2) - Math.max(z0, j.z0 - 2) > e * 0.6 && z1 - z0 < 3 * e; }
    // Dessiné d'un seul trait, le dessus d'un L est d'une seule planche, si un panneau de cette matière est assez grand. Sinon il se
    // partage au décrochement, et on dit pourquoi.
    function dUnePiece(nom, x0, x1, z0, z1) {
      var P = FM.planH(x0, x1, z0, z1); if (P.length < 3 || rectangle(P)) return false;
      var l = Math.max.apply(null, P.map(function (q) { return q[0]; })) - Math.min.apply(null, P.map(function (q) { return q[0]; })), d = Math.max.apply(null, cotes2(P)) - Math.min.apply(null, cotes2(P));
      if (M.formats.some(function (f) { return tientDans(f, { w: l, h: d }, M.rot); })) return true;
      if (!partages.length) alertes.push(nom + " en L se fait en deux parties : en " + M.court.replace(/ \d+ mm$/, "").toLowerCase() + ", aucun panneau ne fait " + cm(l) + " sur " + cm(d) + ". Pour une seule planche, prends une matière vendue en grand panneau, ou un meuble moins profond.");
      partages.push(nom); return false;
    }
    dz = suivreCrans(dz, FM, L, H, e);
    for (i = 0; i < n; i++) {
      var s = bout(i, i, true), t = bout(i, (i + 1) % n, false), poly = [s[0], t[0], t[1], s[1]];
      var nom = typ[i] === "V" ? (nor[i][0] > 0 ? "Côté gauche" : "Côté droit") : typ[i] === "H" ? (nor[i][1] > 0 ? "Dessous" : "Dessus") : "Panneau en biais";
      var bords = [poly], bx = poly.map(function (z) { return z[0]; }), lx = [Math.min.apply(null, bx), Math.max.apply(null, bx)], bz = cotes2(poly);
      var ici = joues.filter(function (j) { return auNiveau(j, Math.min.apply(null, bz), Math.max.apply(null, bz)); });
      entiers[i] = typ[i] === "H" && ici.some(function (j) { return lx[0] < j.x0 - 30 && lx[1] > j.x1 + 30; }) && dUnePiece(nom === "Dessus" ? "Le dessus" : "Le dessous", lx[0], lx[1], Math.min.apply(null, bz), Math.max.apply(null, bz));
      if (typ[i] === "H" && !entiers[i]) ici.forEach(function (j) {
        bords = [].concat.apply([], bords.map(function (q) {
          var a = Math.min.apply(null, q.map(function (z) { return z[0]; })), b = Math.max.apply(null, q.map(function (z) { return z[0]; }));
          if (a > j.x0 - 30 || b < j.x1 + 30) return [q];
          vis += 2 * Math.max(2, Math.ceil(D / 150) + 1);
          return [decoupe(q, 0, j.x0, false), decoupe(q, 0, j.x1, true)];
        }));
      });
      bords.forEach(function (q, k) {
        var lg = bords.length > 1 ? Math.max.apply(null, q.map(function (z) { return z[0]; })) - Math.min.apply(null, q.map(function (z) { return z[0]; })) : Math.hypot(t[0][0] - s[0][0], t[0][1] - s[0][1]);
        pieces.push(panneauFace(nom, mat, q, D, { cle: "c" + i + (k ? "." + k : ""), etape: 1, ex: [-nor[i][0] * X, 0, -nor[i][1] * X], chant: lg }));
        obstacles.push({ poly: q, sorte: typ[i], bord: true });
      });
      joint(D);
    }
    etages.forEach(function (s) { s.entier = joues.some(function (j) { return s.x0 < j.x0 - 30 && s.x1 > j.x1 + 30; }) && dUnePiece("Le plateau", s.x0 < 1 ? e : s.x0, s.x1 > L - 1 ? L - e : s.x1, s.z - e / 2, s.z + e / 2); });
    joues.forEach(function (j, k) {
      // À cette largeur, le contour est traversé de bas en haut : la séparation va d'un bord à l'autre (sous un bord en biais, elle s'arrête dessous).
      var xm = (j.x0 + j.x1) / 2, cr = [];
      for (i = 0; i < n; i++) { var a = C[i], b = C[(i + 1) % n]; if ((a[0] - xm) * (b[0] - xm) < 0) cr.push({ i: i, z: a[1] + (b[1] - a[1]) * (xm - a[0]) / (b[0] - a[0]) }); }
      cr.sort(function (a, b) { return a.z - b.z; });
      for (var q = 0; q + 1 < cr.length; q += 2) {
        var mil = [xm, (cr[q].z + cr[q + 1].z) / 2], pl = [[j.x0, cr[q].z - X], [j.x1, cr[q].z - X], [j.x1, cr[q + 1].z + X], [j.x0, cr[q + 1].z + X]];
        [cr[q], cr[q + 1]].forEach(function (c) { pl = couper(pl, typ[c.i] === "H" && !entiers[c.i] ? ext(c.i) : intl(c.i), mil); });
        if (pl.length < 3 || cr[q + 1].z - cr[q].z < 60) continue;
        if (j.z0 != null && (cr[q].z > j.z1 - 60 || cr[q + 1].z < j.z0 + 60)) continue;
        // Le côté de la partie haute tombe au même endroit : un seul panneau, du bas jusqu'en haut.
        var zj = [cr[q].z - e, cr[q + 1].z + e];
        pieces = pieces.filter(function (w) {
          if (!/^c\d/.test(w.cle) || !/^Côté/.test(w.nom)) return true; var B = boiteEnglobante([w]); if (Math.min(B[1][0], j.x1) - Math.max(B[0][0], j.x0) < e * 0.5 || B[0][2] < zj[0] || B[1][2] > zj[1]) return true;
          obstacles = obstacles.filter(function (ob) { return !(ob.bord && ob.sorte === "V" && ob.poly.every(function (z) { return z[0] > B[0][0] - 1 && z[0] < B[1][0] + 1 && z[1] > B[0][2] - 1 && z[1] < B[1][2] + 1; })); }); return false;
        });
        // Un plateau d'une seule planche passe entre la partie basse et la partie haute : la séparation s'arrête dessous et repart dessus.
        var bouts = [pl]; etages.forEach(function (s) { if (bute(j, s) && s.x0 < xm - e / 2 && s.x1 > xm + e / 2) bouts = [].concat.apply([], bouts.map(function (b) { var z = cotes2(b); return Math.min.apply(null, z) > s.z || Math.max.apply(null, z) < s.z ? [b] : [decoupe(b, 1, s.z - e / 2, false), decoupe(b, 1, s.z + e / 2, true)]; })); });
        bouts.filter(function (b) { var z = cotes2(b); return b.length > 2 && Math.abs(aire2(b)) > 40 * e && auNiveau(j, Math.min.apply(null, z), Math.max.apply(null, z)); }).forEach(function (b, r) {
          var z = cotes2(b); pieces.push(panneauFace("Séparation", mat, b, D, { cle: "j" + j.k + (q ? "." + q : "") + (r ? ".b" + r : ""), etape: 1, ex: [0, -X * 0.7, 0], chant: Math.max.apply(null, z) - Math.min.apply(null, z) }));
          obstacles.push({ poly: b, sorte: "V" }); if (b !== pl || entiers[cr[q].i] || entiers[cr[q + 1].i]) { joint(D); joint(D); }
        });
      }
    });
    // Une zone vide n'a ni étagère ni séparation : un trait qui la traverse s'arrête à son bord et repart de l'autre côté.
    function horsVides(segments) {
      var l = segments.map(function (sg, j) { var N = { j0: j }; Object.keys(sg).forEach(function (q) { N[q] = sg[q]; }); return N; });
      FM.ouverts.forEach(function (c) {
        l = [].concat.apply([], l.map(function (sg) {
          var k = Math.abs(sg.a[0] - sg.b[0]) * L < 20 ? 0 : Math.abs(sg.a[1] - sg.b[1]) * H < 20 ? 1 : -1; if (k < 0) return [sg];
          var T = k ? H : L, U = k ? L : H, t = (sg.a[k] + sg.b[k]) / 2 * T, u0 = Math.min(sg.a[1 - k], sg.b[1 - k]), u1 = Math.max(sg.a[1 - k], sg.b[1 - k]), v0 = (k ? c.x0 : c.z0) / U, v1 = (k ? c.x1 : c.z1) / U;
          if (t < (k ? c.z0 : c.x0) + 45 || t > (k ? c.z1 : c.x1) - 45 || Math.min(u1, v1) - Math.max(u0, v0) < 0.01) return [sg];
          return [[u0, Math.min(u1, v0)], [Math.max(u0, v1), u1]].filter(function (r) { return (r[1] - r[0]) * U > 45; }).map(function (r, i) {
            var N = {}; Object.keys(sg).forEach(function (q) { N[q] = sg[q]; }); N.a = k ? [r[0], t / T] : [t / T, r[0]]; N.b = k ? [r[1], t / T] : [t / T, r[1]]; N.rang = (sg.rang || 0) + 20 * i; return N;
          });
        }));
      });
      // Ce qui ferme une zone vide est d'un seul tenant, même dessiné en plusieurs traits : les étagères et le plateau viennent buter contre.
      FM.ouverts.forEach(function (c) { [c.x0, c.x1].forEach(function (xb) {
        var avant = null; if (xb < 40 || xb > L - 40) return;
        l.filter(function (sg) { return Math.abs(sg.a[0] - sg.b[0]) * L < 20 && Math.abs(sg.a[0] * L - xb) < 45 && Math.max(sg.a[1], sg.b[1]) * H > c.z0 - 45 && Math.min(sg.a[1], sg.b[1]) * H < c.z1 + 45; })
          .sort(function (p, q) { return Math.min(p.a[1], p.b[1]) - Math.min(q.a[1], q.b[1]); }).forEach(function (sg) {
            var z0 = Math.min(sg.a[1], sg.b[1]), z1 = Math.max(sg.a[1], sg.b[1]);
            if (avant && z0 * H - avant.b[1] * H < 45) { avant.b = [avant.a[0], Math.max(avant.b[1], z1)]; l.splice(l.indexOf(sg), 1); } else { sg.a = [sg.a[0], z0]; sg.b = [sg.a[0], z1]; avant = sg; }
          });
      }); });
      FM.platsDesNiches().forEach(function (c, i) { if (!etages.some(function (s) { return Math.abs(s.t - c.z) < 60; })) l.push({ j0: "n" + i, a: [c.x0 / L, c.z / H], b: [c.x1 / L, c.z / H], fixe: true }); });
      return l;
    }
    FM.ouverts.forEach(function (c) {
      if (c.x1 - c.x0 < 1200 || c.z1 > H - 40) return;
      alertes.push("La zone vide laisse " + cm(c.x1 - c.x0) + " sans appui sous la partie haute : elle ne tient que par ses bouts. Garde une séparation vers le milieu (une zone vide moins large), ou fixe le haut au mur par des équerres.");
    });
    // Traits intérieurs, du plus long au plus court.
    var segs = horsVides(dz.segments || []).map(function (sg) {
      var j = sg.j0;
      var A = [sg.a[0] * L, sg.a[1] * H], B = [sg.b[0] * L, sg.b[1] * H];
      var r = { A: A, B: B, j: j, rang: sg.rang || 0, long: Math.hypot(B[0] - A[0], B[1] - A[1]), s: sorte(B[0] - A[0], B[1] - A[1]), fixe: sg.fixe };
      if (sg.y) r.y = sg.y; if (sg.ras) r.ras = sg.ras; r.bordA = sg.bordA; r.bordB = sg.bordB; if (sg.des) r.des = sg.des; r.prof = sg.soude ? (sg.des ? [Math.min(sg.des.g == null ? 1e9 : sg.des.g, sg.des.d == null ? 1e9 : sg.des.d), p.P] : null) : sg.y ? [Math.min(sg.y[0], sg.y[1]) * p.P, Math.max(sg.y[0], sg.y[1]) * p.P] : sg.ras ? [sg.avant, p.P] : null; r.passe = sg.passe === true ? 2 : pr.montants && sg.passe !== false && filant(C, r, Math.max(40, Math.max(L, H) * 0.04)) ? 1 : 0; return r;
    }).filter(function (sg) {   // un trait dessiné tout près d'un décrochement est le panneau qui le ferme : il n'y en a qu'un
      var k = sg.s === "V" ? 0 : 1, pres = Math.max(60, (k ? H : L) * 0.07);
      return sg.s === "D" || !(k ? etages : joues).some(function (j) {
        if (Math.abs((sg.A[k] + sg.B[k]) / 2 - j.t) >= pres) return false;
        if (!k) {   // elle ne ferme qu'un niveau : le trait garde ce qui en dépasse
          if (j.z0 == null) return true; var h0 = Math.min(sg.A[1], sg.B[1]), h1 = Math.max(sg.A[1], sg.B[1]), sous = Math.min(h1, j.z0) - h0, sur = h1 - Math.max(h0, j.z1); if (sous < 60 && sur < 60) return Math.min(h1, j.z1) - Math.max(h0, j.z0) > 0;
          if (Math.min(h1, j.z1) - Math.max(h0, j.z0) < 1) return false; if (sous >= sur) h1 = Math.min(h1, j.z0); else h0 = Math.max(h0, j.z1); var xv = (sg.A[0] + sg.B[0]) / 2; sg.A = [xv, h0]; sg.B = [xv, h1]; sg.long = h1 - h0; return false;
        }
        // Ce panneau ne ferme que d'un côté du meuble : l'étagère dessinée garde ce qui en dépasse.
        var a = Math.min(sg.A[0], sg.B[0]), b = Math.max(sg.A[0], sg.B[0]), g = Math.min(b, j.x0) - a, d = b - Math.max(a, j.x1); if (g < 60 && d < 60) return true;
        if (g >= d) b = Math.min(b, j.x0); else a = Math.max(a, j.x1); var z = (sg.A[1] + sg.B[1]) / 2; sg.A = [a, z]; sg.B = [b, z]; sg.long = b - a; return false;
      });
    }).concat(etages.map(function (j, k) { return { A: [j.x0, j.z], B: [j.x1, j.z], j: "e" + k, rang: 0, long: j.x1 - j.x0, s: "H", ferme: !j.coupe, plateau: true }; }))
      .sort(function (p1, p2) { return (p2.ferme ? 1 : 0) - (p1.ferme ? 1 : 0) || (p2.passe || 0) - (p1.passe || 0) || p2.long - p1.long; });
    segs = ordrePose(segs, Math.max(40, Math.max(L, H) * 0.04));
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
      // Deux étagères de la même aile, l'une devant l'autre, ou une du fond et une de l'aile : vues de face elles se recouvrent, mais ne se touchent pas.
      function ailleurs(ob) { return !!(sg.prof && ob.prof && Math.min(sg.prof[1], ob.prof[1]) - Math.max(sg.prof[0], ob.prof[0]) < 30); }
      obstacles.forEach(function (ob, k) { if (!ailleurs(ob)) traverser(ob.poly, k); });
      ev.sort(function (p1, p2) { return p1.t - p2.t; });
      var libres = [];
      for (var k = 0; k + 1 < ev.length; k++) {
        if (ev[k + 1].t - ev[k].t < 2) continue;
        var tm = (ev[k].t + ev[k + 1].t) / 2, m = [sg.A[0] + d[0] * tm, sg.A[1] + d[1] * tm];
        var ok = dedans2(C, m[0], m[1]) && !obstacles.some(function (ob) { return !ailleurs(ob) && dedans2(ob.poly, m[0], m[1]); });
        if (ok) libres.push({ a: ev[k], b: ev[k + 1] });
      }
      var morceaux = 0;
      libres.forEach(function (iv) {
        var a = iv.a.t, b = iv.b.t, rec = Math.min(b, sg.long) - Math.max(a, 0);
        if (rec < Math.min(40, (b - a) * 0.25)) return;
        var libreA = sg.bordA && -a > 1 || -a > Math.max(tol, (b - a) * 0.3), libreB = sg.bordB && b - sg.long > 1 || b - sg.long > Math.max(tol, (b - a) * 0.3);
        var t0 = libreA ? 0 : a, t1 = libreB ? sg.long : b;
        var P0 = [sg.A[0] + d[0] * (t0 - e), sg.A[1] + d[1] * (t0 - e)], P1 = [sg.A[0] + d[0] * (t1 + e), sg.A[1] + d[1] * (t1 + e)];
        var poly = [[P0[0] - nn[0] * e / 2, P0[1] - nn[1] * e / 2], [P1[0] - nn[0] * e / 2, P1[1] - nn[1] * e / 2], [P1[0] + nn[0] * e / 2, P1[1] + nn[1] * e / 2], [P0[0] + nn[0] * e / 2, P0[1] + nn[1] * e / 2]];
        var mil = [sg.A[0] + d[0] * (t0 + t1) / 2, sg.A[1] + d[1] * (t0 + t1) / 2];
        poly = couper(poly, libreA ? { p: [sg.A[0] + d[0] * t0, sg.A[1] + d[1] * t0], d: nn } : iv.a.l, mil);
        poly = couper(poly, libreB ? { p: [sg.A[0] + d[0] * t1, sg.A[1] + d[1] * t1], d: nn } : iv.b.l, mil);
        if (poly.length < 3) return;
        var nom = sg.s === "H" ? "Étagère" : sg.s === "V" ? "Séparation" : "Panneau en biais";
        var q = panneauFace(nom, mat, poly, D, { cle: "s" + sg.j + "." + (sg.rang + morceaux), etape: 2, ex: [0, -X * (sg.s === "V" ? 0.7 : 0.9), 0], chant: t1 - t0 });
        q.appuis = [libreA ? -2 : iv.a.qui, libreB ? -2 : iv.b.qui]; q.sorte = sg.s; if (sg.plateau) q.ferme = true; if (sg.ras) q.ras = sg.ras; if (sg.des) q.des = sg.des;
        pieces.push(q); interieurs.push(q);
        obstacles.push({ poly: poly, sorte: sg.s, piece: q, prof: sg.prof });
        if (!libreA) joint(D); if (!libreB) joint(D);
        q.trait = sg; sg.pieces = (sg.pieces || 0) + 1;
        if ((libreA || libreB) && !(sg.y && coins.length) && !(libreA && sg.bordA || libreB && sg.bordB)) alertes.push("Un panneau intérieur n'est tenu que d'un côté : prolonge le trait jusqu'au bord ou à une séparation.");
        morceaux++;
      });
    });
    // Portée sans appui des étagères : les séparations qui arrivent dessous ou qui les traversent les soutiennent. Posée dessus, une séparation pèse, elle ne porte pas.
    var limite = mat.indexOf("mela") === 0 ? 800 : 900;
    interieurs.forEach(function (q) {
      if (q.sorte !== "H") return;
      var x0 = Math.min.apply(null, q.face.map(function (z) { return z[0]; })), x1 = Math.max.apply(null, q.face.map(function (z) { return z[0]; }));
      var zq = q.face.reduce(function (t, z) { return t + z[1]; }, 0) / q.face.length, appuis = [x0, x1];
      obstacles.forEach(function (o) {
        if (o.sorte !== "V") return;
        var ox = o.poly.reduce(function (t, z) { return t + z[0]; }, 0) / o.poly.length, oz0 = Math.min.apply(null, o.poly.map(function (z) { return z[1]; })), oz1 = Math.max.apply(null, o.poly.map(function (z) { return z[1]; }));
        if (ox > x0 && ox < x1 && (Math.abs(oz1 - zq) < e * 1.5 || (oz0 < zq - e * 1.5 && oz1 > zq))) appuis.push(ox);
      });
      appuis.sort(function (a2, b2) { return a2 - b2; });
      var portee = 0; for (var k = 0; k + 1 < appuis.length; k++) portee = Math.max(portee, appuis[k + 1] - appuis[k]);
      var auCoin = coins.some(function (j) { return j.t > x0 + 30 && j.t < x1 - 30 && !j.ferme; }), large = auCoin && portee > 1400;
      if (portee > (auCoin && p.renfort ? 1400 : limite)) alertes.push((auCoin ? "Dans le coin du meuble, une étagère a " : "Une étagère a ") + cm(portee) + " sans appui : au-delà de " + limite / 10 + " cm, elle fléchit sous des livres. " + (!auCoin ? "Ajoute une séparation." : large ? "Ajoute une séparation, plus loin dans le meuble." : "Mets le renfort sous l'étagère du coin (dans les réglages), ou charge-la peu."));
    });
    // Un L sans rien à l'intérieur : plus aucune séparation ne se pose toute seule, on dit ce qu'il faut avant de le charger.
    if (coins.some(function (j) { return !j.ferme; })) {
      var sousD = [e, L - e]; obstacles.forEach(function (o) { if (o.sorte === "V" && Math.max.apply(null, o.poly.map(function (z) { return z[1]; })) > H - 2 * e) sousD.push(o.poly.reduce(function (t, z) { return t + z[0]; }, 0) / o.poly.length); });
      var vide = sousD.sort(function (a, b) { return a - b; }).reduce(function (t, x, i) { return i ? Math.max(t, x - sousD[i - 1]) : 0; }, 0);
      if (vide > 1400) alertes.push("Le dessus a " + cm(vide) + " sans appui : ajoute des séparations avant de le charger.");
    }
    // Étagères libres (rien ne repose dessus) : réglables sur taquets si on le veut.
    var nRegl = 0;
    interieurs.forEach(function (q) {
      if (q.sorte !== "H" || !p.reglables || q.ferme) return;
      var idx = obstacles.map(function (o) { return o.piece; }).indexOf(q);
      var porte = interieurs.some(function (o) { return o !== q && o.appuis && o.appuis.indexOf(idx) >= 0; });
      // Une étagère qui continue de part et d'autre d'une séparation d'un seul tenant la tient droite : elle reste fixe.
      if (!porte && pr.montants && (q.trait.pieces > 1 || q.trait.fixe)) porte = true;
      // Dans une aile ouverte vers l'intérieur, elle tient le bout de l'aile : elle reste fixe aussi.
      var bq = q.face.map(function (z) { return z[0]; }); if (coins.some(function (j) { return j.ouvre.droite ? Math.max.apply(null, bq) > j.x1 + 30 : Math.min.apply(null, bq) < j.x0 - 30; })) porte = true;
      if (!porte) { q.nom = "Étagère réglable"; q.etape = 6; nRegl++; vis -= 2 * Math.max(2, Math.ceil(D / 150) + 1); }
    });
    interieurs.forEach(function (q) { if (q.trait && q.trait.y) q.y = q.trait.y; delete q.trait; });
    // Une aile ouverte vers l'intérieur : un panneau ferme son bout, du dessous jusqu'au dessus. Ses étagères s'arrêtent derrière lui.
    var ailes = coins.map(function (j) {
      var a = j.ouvre, xm = (a.x0 + a.x1) / 2, r = { droite: a.droite, x0: a.droite ? j.x1 : a.x0, x1: a.droite ? a.x1 : j.x0, y0: a.y0, y1: a.y1, bas: a.z0, haut: a.z1, ferme: j.ferme || "" };
      obstacles.forEach(function (o) {
        if (o.sorte !== "H" || !(o.bord || o.piece && o.piece.ferme)) return; var b = cadre(o.poly); if (xm < b[0] || xm > b[1]) return;
        if (Math.abs((b[2] + b[3]) / 2 - a.z0) < 45) r.bas = Math.max(r.bas, b[3]); if (Math.abs((b[2] + b[3]) / 2 - a.z1) < 45) r.haut = Math.min(r.haut, b[2]);
      }); return r;
    });
    function cadre(poly) { var b = [1e9, -1e9, 1e9, -1e9]; poly.forEach(function (z) { b = [Math.min(b[0], z[0]), Math.max(b[1], z[0]), Math.min(b[2], z[1]), Math.max(b[3], z[1])]; }); return b; }
    // L'aile où se trouve un panneau ; dedans : entre son dessous et son dessus.
    // L'aile qu'une planche occupe, même si elle continue dans la partie du fond (une étagère en L).
    function aileSous(x0, x1, z0, z1, ras) { return ailesSous(x0, x1, z0, z1, ras)[0]; }
    function ailesSous(x0, x1, z0, z1, ras) { return ailes.filter(function (a) { var z = (z0 + z1) / 2; return !(ras && ras.indexOf(a.droite ? "d" : "g") >= 0) && Math.min(x1, a.x1) - Math.max(x0, a.x0) > 30 && z > a.bas && z < a.haut; }); }
    // La planche P sans ce qui est devant la ligne y, entre x0 et x1 ; et ce qu'elle occupe en profondeur au milieu de cette bande.
    function creuserDevant(P, x0, x1, y) {
      var YX = P.map(function (v) { return [v[1], v[0]]; }), xs = P.map(function (v) { return v[0]; }), b = [Math.min.apply(null, xs), Math.max.apply(null, xs)]; x0 = Math.max(x0, b[0]); x1 = Math.min(x1, b[1]); if (x1 - x0 < 1) return P;
      xs = xs.concat([x0, x1]).sort(function (u, v) { return u - v; }).filter(function (v, i, l) { return !i || v - l[i - 1] > 0.5; });
      return nettoyer(parTranches(xs, function (s) { var c = coupe(YX, s); if (!c) return null; var r = [s > x0 && s < x1 ? Math.max(c[0], y) : c[0], c[1]]; return r[1] - r[0] > 1 ? r : null; }).map(function (v) { return [v[1], v[0]]; }));
    }
    function profondeurEn(P, a) { return coupe(P.map(function (v) { return [v[1], v[0]]; }), (Math.max(a.x0, e) + Math.min(a.x1, L - e)) / 2); }
    function dansAile(q, k) { return q.aile === k + 1 || !!q.ailes && q.ailes.indexOf(k + 1) >= 0; }
    function aileA(x0, x1, z0, z1, dedans) { return ailes.filter(function (a) { var z = (z0 + z1) / 2; return x0 > a.x0 - 2 && x1 < a.x1 + 2 && (dedans ? z > a.bas && z < a.haut : z > a.bas - 2 * e && z < a.haut + 2 * e); })[0]; }
    // Vues de côté et de dessus : chaque panneau prend la profondeur et la forme qu'elles donnent à sa place.
    alertesVues(pr, alertes);
    if (FM.actif) {
      var trop = false, coupee = false;
      pieces = pieces.map(function (q) {
        if (!q.face) return q;
        var bx = q.face.map(function (z) { return z[0]; }), bz = q.face.map(function (z) { return z[1]; });
        var x0 = Math.min.apply(null, bx), x1 = Math.max.apply(null, bx), z0 = Math.min.apply(null, bz), z1 = Math.max.apply(null, bz), r = null;
        var garder = {}; Object.keys(q).forEach(function (k) { if (["pts", "ep", "o", "u", "v", "w", "biais", "tri"].indexOf(k) < 0) garder[k] = q[k]; });   // tri : les triangles sont ceux de la nouvelle forme
        if (rectangle(q.face) && Math.abs(x1 - x0 - e) < 1) r = pieceV(q.nom, q.mat, FM, x0, x1, z0, z1, {});
        else if (rectangle(q.face) && Math.abs(z1 - z0 - e) < 1) r = pieceH(q.nom, q.mat, FM, x0, x1, z0, z1, {});
        else {
          var pc = pieceD(q, FM, e); if (pc) return pc;
          var c = FM.corde(x0, x1, z0, z1);
          if (c[1] - c[0] > 20) { q.ep = c[1] - c[0]; q.o = [q.o[0], q.w[1] < 0 ? c[1] : c[0], q.o[2]]; }
          return q;
        }
        if (!r) { trop = true; return null; }
        var plate = Math.abs(z1 - z0 - e) < 1, la = interieurs.indexOf(q) < 0 ? [] : plate ? ailesSous(x0, x1, z0, z1, q.ras) : [aileA(x0, x1, z0, z1, true)].filter(Boolean), ai = la[0];
        if (q.ras && plate) ailes.forEach(function (a) { if (q.ras.indexOf(a.droite ? "d" : "g") >= 0) r = prisme(r.nom, r.mat, creuserDevant(r.pts, a.x0 - 1, a.x1 + 1, a.y1), r.ep, r.o, r.u, r.v, {}); });
        if (ai) { var deb = plate ? la.reduce(function (P, a) { var u = q.des && q.des[a.droite ? "d" : "g"]; return creuserDevant(P, a.x0 - 1, a.x1 + 1, u == null ? a.y0 + e : Math.max(a.y0 + e, u + e / 2)); }, r.pts) : nettoyer(decoupe(r.pts, r.u[1] > 0.5 ? 0 : 1, ai.y0 + e, true)); r = prisme(r.nom, r.mat, deb, r.ep, r.o, r.u, r.v, {}); }
        Object.keys(garder).forEach(function (k) { r[k] = garder[k]; });
        var o2 = obstacles.filter(function (ob) { return ob.piece === q; })[0]; if (o2) o2.piece = r;
        var i2 = interieurs.indexOf(q); if (i2 >= 0) interieurs[i2] = r;
        // Les chants qui se voient : le long côté ouvert de l'aile, pas seulement l'avant. Ses étagères entrent par l'arrière, avant le fond.
        if (ai) { if (plate) { r.aile = ailes.indexOf(ai) + 1; if (la.length > 1) r.ailes = la.map(function (a) { return ailes.indexOf(a) + 1; }); r.chant = ai.y1 - ai.y0 - e + Math.max(0, ai.droite ? ai.x0 - x0 : x1 - ai.x1); r.ex = [0, X * 0.9, 0]; joint(x1 - x0); joint(ai.y1 - ai.y0); } else coupee = true; }
        else if (Math.abs(z1 - z0 - e) < 1) ailes.forEach(function (a) { if (x0 < a.x0 + e + 2 && x1 > a.x1 - e - 2 && (z0 + z1) / 2 > a.bas - 2 * e && (z0 + z1) / 2 < a.haut + 2 * e) r.chant = (r.chant || 0) + a.y1 - a.y0; });
        return r;
      }).filter(function (q) { return q; });
      ailes.forEach(function (a, k) {
        var xs = a.droite ? [a.x0, FM.dedans(e, a.y0, a.y0 + e)[1]] : [FM.dedans(e, a.y0, a.y0 + e)[0], a.x1];
        cloisonner(a, k, xs);
        pieces.push(boite("Bout de l'aile", mat, [xs[0], a.y0, a.bas], [xs[1] - xs[0], e, a.haut - a.bas], { cle: "a" + k, aile: k + 1, etape: a.cloisons.length ? 2 : 1, ex: [0, -X * 1.1, 0], chant: a.haut - a.bas })); joint(xs[1] - xs[0]); joint(xs[1] - xs[0]); joint(a.haut - a.bas);
      });
      // Les séparations dessinées dans l'aile (pr.cloisons : { d (aile de droite), y, z: [de, à] }, en parts de la profondeur et de la hauteur) :
      // d'un seul tenant, elles coupent en deux les étagères qu'elles croisent. Une étagère qui n'occupe qu'un bout de l'aile (trait.y) s'y arrête.
      function cloisonner(a, k, xs) {
        var K = (pr.cloisons || []).map(function (c, i) { return { i: i, c: c, y: c.y * p.P }; }).filter(function (c) { return !!c.c.d === !!a.droite; }).sort(function (c1, c2) { return c1.y - c2.y; }), vus = [], m0 = a.y0 + e + 40 + e / 2, m1 = a.y1 - e / 2;
        a.cloisons = [];
        K.forEach(function (c) {
          var y = borne(c.y, m0, Math.max(m0, m1)); if (a.y1 - a.y0 < 160 || vus.some(function (v) { return Math.abs(v - y) < 40 + e; })) { alertes.push("Une séparation de l'aile n'a pas la place d'être posée : elle est trop près d'un autre panneau."); return; } vus.push(y);
          // En haut et en bas, elle va jusqu'à ce qui la tient : le dessous, le dessus ou une étagère.
          var H2 = pieces.filter(function (q) { return dansAile(q, k) && q.sorte === "H" && q.face; }).map(function (q) { var b = boiteEnglobante([q]); return [b[0][2], b[1][2]]; }), z = (c.c.z || [0, 1]).map(function (v) { return v * H; }).sort(function (u, v) { return u - v; });
          var bas = [a.bas].concat(H2.map(function (h) { return h[1]; })).sort(function (u, v) { return Math.abs(u - z[0]) - Math.abs(v - z[0]); })[0], haut = [a.haut].concat(H2.map(function (h) { return h[0]; })).filter(function (v) { return v > bas + 60; }).sort(function (u, v) { return Math.abs(u - z[1]) - Math.abs(v - z[1]); })[0];
          if (haut == null) return; a.cloisons.push({ i: c.i, y: y, z0: bas, z1: haut });
        });
        a.cloisons.forEach(function (c) { couperEtageres(k, c); });
        pieces.filter(function (q) { return q.aile === k + 1 && q.y; }).forEach(function (q) {   // une étagère d'un seul côté de la séparation
          var b = boiteEnglobante([q]), z = (b[0][2] + b[1][2]) / 2, B = [a.y0 + e, D].concat([].concat.apply([], a.cloisons.filter(function (c) { return z > c.z0 && z < c.z1; }).map(function (c) { return [c.y - e / 2, c.y + e / 2]; }))), v = [Math.min(q.y[0], q.y[1]) * p.P, Math.max(q.y[0], q.y[1]) * p.P].map(function (w) { return B.slice().sort(function (u, t) { return Math.abs(u - w) - Math.abs(t - w); })[0]; });
          if (v[1] - v[0] < 40 || b[1][1] <= v[0] + 1 || b[0][1] >= v[1] - 1) { pieces.splice(pieces.indexOf(q), 1); return; } tailler(q, v[0], v[1]);
        });
        a.cloisons.forEach(function (c, r) {
          pieces.push(boite("Séparation de l'aile", mat, [xs[0], c.y - e / 2, c.z0], [xs[1] - xs[0], e, c.z1 - c.z0], { cle: "v" + c.i, aile: k + 1, etape: 2, ex: [(a.droite ? -1 : 1) * X * 0.9, 0, 0], chant: c.z1 - c.z0 })); joint(xs[1] - xs[0]); joint(xs[1] - xs[0]); joint(c.z1 - c.z0);
        });
        // Du fond vers l'avant, dans l'ordre du montage : la séparation, puis ce qui vient devant elle.
        function milieuY(q) { var b = boiteEnglobante([q]); return b[0][1] + b[1][1]; }
        var l = a.cloisons.length ? pieces.filter(function (q) { return dansAile(q, k) && (q.devant || q.y || /^v/.test(q.cle)); }).sort(function (u, v) { return milieuY(v) - milieuY(u); }) : []; l.forEach(function (q) { pieces.splice(pieces.indexOf(q), 1); pieces.push(q); });
      }
      // Une séparation qui traverse l'aile de part en part entre par l'arrière, avant le fond : le bout de l'aile est déjà là.
      pieces.forEach(function (q) { if (q.nom !== "Séparation") return; var b = boiteEnglobante([q]); if (ailes.some(function (a) { return !a.ferme && b[0][0] > a.x0 - 1 && b[1][0] < a.x1 + 1 && b[0][1] < a.y1 - 60 && b[1][1] > a.y1 + 60; })) q.entre = [0, 1, 0]; });
      if (ailes.some(function (a) { return !a.ferme; })) { pieces.slice().forEach(partager); if (p.renfort) pieces.slice().forEach(renforcerCoin); }
      // Une étagère de l'aile qui va jusqu'au mur sans rien pour la tenir au coin : ni séparation, ni étagère du fond au même niveau.
      function seuleAuCoin(q) { if (!/^Étagère/.test(q.nom) || q.devant || q.ras || Math.abs(q.w[2]) < 0.9) return null; var b = boiteEnglobante([q]); return ailes.filter(function (a) { return !a.ferme && b[0][0] > a.x0 - 1 && b[1][0] < a.x1 + 1 && b[0][1] < a.y1 - 60 && b[1][1] > a.y1 + 60 && Math.abs((a.droite ? b[0][0] - a.x0 : b[1][0] - a.x1)) < 2; })[0] || null; }
      if (!p.renfort && pieces.some(seuleAuCoin)) alertes.push("Au coin, une étagère de l'aile n'est tenue que par son côté. Mets le renfort sous l'étagère du coin (dans les réglages), ou dessine l'étagère du fond à la même hauteur : elles ne feront qu'une planche.");
      // Un tasseau sous le bord de l'étagère du coin : il va d'un appui à l'autre et laisse l'espace libre (Nico, 02/01/2027). En sapin : bien plus
      // raide qu'une bande de mélaminé, qui casserait avant la planche.
      function renforcerCoin(q) {
        if (!/^Étagère/.test(q.nom) || Math.abs(q.w[2]) < 0.9 || q.devant) return; var z = boiteEnglobante([q])[0][2], seule = seuleAuCoin(q);
        // Tenue par son côté et par l'avant, elle aurait son coin du fond en l'air : le tasseau se pose au mur, sous son bord arrière.
        if (seule) { var S0 = boiteEnglobante([q]), g = seule.droite ? [S0[0][0] + 10, S0[1][0] - 1] : [S0[0][0] + 1, S0[1][0] - 10];
          if (pieces.some(function (o) { var O = boiteEnglobante([o]); return o !== q && O[1][2] > z - 26 && O[0][2] < z - 1 && O[1][0] > g[0] && O[0][0] < g[1] && O[1][1] > S0[1][1] - 26 && O[0][1] < S0[1][1] - 1; })) return;
          pieces.push(boite("Renfort d'étagère", "sap27", [g[0], S0[1][1] - 27, z - 27], [g[1] - g[0], 27, 27], { cle: "f" + q.cle, avec: q.cle, visse: q.cle, mural: true, etape: q.etape, entre: [0, -1, 0], ex: [0, -X * 0.9, -X * 0.12] })); tasseaux = murales = true; return; }
        var T = cadre((q.tout || q.pts).map(function (v) { return [v[0], v[1]]; })), P = [[T[0], T[2]], [T[1], T[3]]];
        var faits = []; ailes.forEach(function (a) {
          var t = a.droite ? a.x0 : a.x1; if (a.ferme || z < a.bas || z > a.haut || t < P[0][0] + 60 || t > P[1][0] - 60 || P[0][1] > a.y1 + 30 || P[1][1] < a.y1 + 60) return;
          var la = pieces.filter(function (o) { return o.raccord && Math.abs(boiteEnglobante([o])[1][2] - z) < 2 && o.raccord.de.indexOf(q.cle) >= 0; }), y = la.reduce(function (m, o) { return Math.max(m, boiteEnglobante([o])[1][1] + 1); }, a.y1 + 8); if (la.some(function (o) { return o.raccord.axe; }) || y + 27 > P[1][1] - 20) return;
          var bandes = [[P[0][0] + 1, P[1][0] - 1]];
          pieces.forEach(function (o) { if (o === q || Math.abs(o.w[2]) > 0.9) return; var O = boiteEnglobante([o]); if (O[1][2] < z - 26 || O[0][2] > z - 1 || O[1][1] < y || O[0][1] > y + 27) return; bandes = [].concat.apply([], bandes.map(function (s) { return O[1][0] < s[0] || O[0][0] > s[1] ? [s] : [[s[0], O[0][0] - 1], [O[1][0] + 1, s[1]]]; })); });
          bandes.filter(function (s) { return s[0] < t - 60 && s[1] > t + 60 && !faits.some(function (f) { return Math.abs(f - s[0]) < 2; }); }).forEach(function (s) { faits.push(s[0]); pieces.push(boite("Renfort d'étagère", "sap27", [s[0], y, z - 27], [s[1] - s[0], 27, 27], { cle: "f" + q.cle + (faits.length > 1 ? "." + (faits.length - 1) : ""), avec: q.cle, visse: q.cle, etape: q.etape, entre: [0, 0, -1], ex: [0, -X * 0.9, -X * 0.12] })); tasseaux = true; });
        });
      }
      // Un L trop grand pour un panneau se fait en deux planches, sans rien dresser au coin : celle du fond va d'un bout à l'autre, celle de
      // l'aile vient contre elle, et un renfort vissé à plat tient le raccord (Nico, 02/01/2027). Le calcul de mecanique.js garde la planche entière (q.tout).
      function partager(q) {
        if (!q.face || Math.abs(q.w[2]) < 0.9 || !/^(Dessous|Dessus|Étagère)/.test(q.nom)) return;
        var b = boiteEnglobante([q]), z = (b[0][2] + b[1][2]) / 2, F = formatsDe(M).length ? formatsDe(M) : M.formats;
        var la = ailes.filter(function (a) { var y2 = profondeurEn(q.pts, a); return !a.ferme && !!y2 && Math.min(b[1][0], a.x1) - Math.max(b[0][0], a.x0) > 60 && y2[0] < a.y1 - 60 && b[1][1] > a.y1 + 60 && (a.droite ? b[0][0] < a.x0 - 60 : b[1][0] > a.x1 + 60) && z > a.bas - 2 * e && z < a.haut + 2 * e; });
        function cadre2(P) { return cadre(P.map(function (v) { return [v[0], v[1]]; })); }
        function entre(P, rot) { var c = cadre2(P); return F.some(function (f) { return tientDans(f, { w: c[1] - c[0], h: c[3] - c[2] }, rot); }); }
        if (!la.length || entre(q.pts, M.rot)) return;
        var tout = q.pts.map(function (v) { return v.slice(); }), y = la[0].y1;
        // En long : le raccord part du côté, contre la partie du fond. En travers : il part du fond, contre l'aile. Le premier travaille moins.
        var long = { axe: 0, fond: decoupe(tout, 1, y, true), bouts: la.map(function (a) { return decoupe(decoupe(tout, 1, y, false), 0, a.droite ? a.x0 : a.x1, a.droite); }) };
        var travers = { axe: 1, fond: la.reduce(function (P, a) { return decoupe(P, 0, a.droite ? a.x0 : a.x1, !a.droite); }, tout), bouts: la.map(function (a) { return decoupe(tout, 0, a.droite ? a.x0 : a.x1, a.droite); }) };
        function rates(c) { return [c.fond].concat(c.bouts).filter(function (P) { return !entre(P, true); }).length; }
        var pris = la.some(function (a) { return Math.abs(a.y1 - y) > 2 || (a.cloisons || []).some(function (c) { return z > c.z0 - 2 * e && z < c.z1 + 2 * e && a.y1 - c.y < 46 + e / 2; }); });   // une séparation de l'aile occupe déjà la place du renfort
        var c = pris || rates(long) > rates(travers) ? travers : long, etagere = /^Étagère/.test(q.nom), visible = b[1][0] - b[0][0];
        var deux = la.map(function (a, k) {
          var r = {}, l = Math.min(b[1][0], a.x1) - Math.max(b[0][0], a.x0); Object.keys(q).forEach(function (w) { r[w] = q[w]; }); visible -= l;
          r.cle = q.cle + "~0" + (k ? "0" : ""); r.chant = etagere ? a.y1 - a.y0 - e : l + a.y1 - a.y0; if (etagere) { r.aile = ailes.indexOf(a) + 1; r.devant = true; r.ex = [0, -X * 0.9, 0]; r.entre = [a.droite ? -1 : 1, 0, 0]; }   // au montage, elle entre par le côté ouvert de l'aile
          refaire(r, c.bouts[k]); pieces.splice(pieces.indexOf(q) + 1 + k, 0, r); return r;
        });
        refaire(q, c.fond); q.chant = Math.max(0, visible); delete q.aile; delete q.ailes; q.tout = tout; q.avec = deux.map(function (r) { return r.cle; });
        la.forEach(function (a, k) {
          // Sous la planche ; par-dessus pour le dessous d'un meuble suspendu. Posé au sol, le dessous tient par terre.
          var bas = b[0][2] > e + 2 ? 1 : p.pose === "mur" ? -1 : 0; if (!bas) return;
          var B = cadre2(c.bouts[k]), t = c.axe ? (a.droite ? a.x0 : a.x1) : y, l = c.axe ? [a.y1 + 10, b[1][1] - 1] : a.droite ? [B[0] + 10, B[1] - 1] : [B[0] + 1, B[1] - 10], h = [t - 100, t + 100], z0 = bas > 0 ? b[0][2] - e : b[1][2], bandes = [l];
          if (!c.axe) h[1] = Math.min(h[1], b[1][1] - 1);
          pieces.forEach(function (o) {   // il s'arrête contre ce qui est debout
            if (Math.abs(o.w[2]) > 0.1) return; var O = boiteEnglobante([o]), A = c.axe; if (O[1][2] < z0 + 1 || O[0][2] > z0 + e - 1 || O[1][A] < l[0] || O[0][A] > l[1] || O[1][1 - A] < h[0] || O[0][1 - A] > h[1]) return;
            if (O[1][1 - A] - O[0][1 - A] < O[1][A] - O[0][A]) { if (O[0][1 - A] + O[1][1 - A] > 2 * t) h[1] = Math.min(h[1], O[0][1 - A] - 1); else h[0] = Math.max(h[0], O[1][1 - A] + 1); }
            else bandes = [].concat.apply([], bandes.map(function (s) { return O[1][A] < s[0] || O[0][A] > s[1] ? [s] : [[s[0], O[0][A] - 1], [O[1][A] + 1, s[1]]]; }));
          });
          if (t - h[0] < 40 || h[1] - t < 40) return;
          bandes.filter(function (s) { return s[1] - s[0] > 80; }).forEach(function (s, i) {
            var r = boite("Renfort du raccord", mat, c.axe ? [h[0], s[0], z0] : [s[0], h[0], z0], c.axe ? [h[1] - h[0], s[1] - s[0], e] : [s[1] - s[0], h[1] - h[0], e], { cle: "r" + deux[k].cle + (i ? "." + i : ""), etape: q.etape, ex: [0, 0, -bas * X * 0.5], chant: h[1] - h[0] });
            // Les deux planches qu'il tient, de part et d'autre du raccord, et le sens des vis.
            r.raccord = { axe: c.axe, t: t, sens: bas, de: c.axe ? (a.droite ? [q.cle, deux[k].cle] : [deux[k].cle, q.cle]) : [deux[k].cle, q.cle] }; pieces.push(r); q.avec.push(r.cle);
          });
        });
        infos.push({ nom: q.nom, n: la.length, l: b[1][0] - b[0][0], d: b[1][1] - b[0][1] });
      }
      function refaire(q, P) { var r = prisme(q.nom, q.mat, nettoyer(P), q.ep, q.o, q.u, q.v, {}); ["pts", "tri", "biais", "u", "v", "w"].forEach(function (c) { q[c] = r[c]; }); }
      function tailler(q, y0, y1) { var P = nettoyer(decoupe(decoupe(q.pts, 1, y0, true), 1, y1, false)), r = prisme(q.nom, q.mat, P, q.ep, q.o, q.u, q.v, {}); ["pts", "tri", "biais", "u", "v", "w"].forEach(function (c) { q[c] = r[c]; }); return q; }
      function couperEtageres(k, c) {
        pieces.slice().forEach(function (q) {
          if (!dansAile(q, k) || q.sorte !== "H") return; var b = boiteEnglobante([q]), z = (b[0][2] + b[1][2]) / 2, a = ailes[k], pr2 = profondeurEn(q.pts, a); if (!pr2) return; var seule = b[0][0] > a.x0 - 2 && b[1][0] < a.x1 + 2; b[0][1] = pr2[0]; b[1][1] = pr2[1]; if (z < c.z0 || z > c.z1 || b[0][1] > c.y - e / 2 - 1 || b[1][1] < c.y + e / 2 + 1) return;
          if (!seule && c.y - b[0][1] < 60) { refaire(q, creuserDevant(q.pts, a.x0 - 1, a.x1 + 1, c.y + e / 2)); return; }
          if (c.y - b[0][1] < 60 || b[1][1] - c.y < 60) { tailler(q, c.y - b[0][1] < 60 ? c.y + e / 2 : b[0][1], c.y - b[0][1] < 60 ? b[1][1] : c.y - e / 2); return; }
          var n = {}; Object.keys(q).forEach(function (w) { n[w] = q[w]; }); n.cle = q.cle + "~" + (c.i + 1); n.devant = true; n.ex = [0, -X * 0.9, 0]; n.chant = c.y - e / 2 - b[0][1]; q.chant = Math.max(0, (q.chant || 0) - n.chant - e); n.aile = k + 1; delete n.ailes;
          if (!seule) { refaire(n, decoupe(decoupe(q.pts, 0, a.x0 - 1, true), 0, a.x1 + 1, false)); refaire(q, creuserDevant(q.pts, a.x0 - 1, a.x1 + 1, c.y + e / 2)); } tailler(n, b[0][1], c.y - e / 2); if (seule) tailler(q, c.y + e / 2, b[1][1]); pieces.push(n); joint(b[1][0] - b[0][0]); joint(b[1][0] - b[0][0]);
        });
      }
      if (coupee) alertes.push("Une séparation coupe l'aile dans sa largeur : ce qui est derrière ne s'attrape plus par l'intérieur. Retire-la, ou ouvre l'aile par le bout.");
      if (trop) alertes.push("Un panneau n'a plus de profondeur avec les vues de côté et de dessus : il est retiré. Vérifie les formes.");
    }
    // Le fond, à la forme du contour.
    if (ef) {
      var F = decaler(C, 2);
      var ar = pr.arriere && pr.arriere.contour && pr.arriere.contour.length > 2 ? pr.arriere : null;
      function enMM(q) { return [q[0] * L, q[1] * H]; }
      poserFond(pieces, alertes, FM, F, D, X, ar && { contour: ar.contour.map(enMM), traits: (ar.segments || []).map(function (s) { return { a: enMM(s.a), b: enMM(s.b) }; }) });
    }
    // Les cases : on remplit le devant par carrés de 1 cm pour trouver chaque compartiment.
    var pas = 10, gw = Math.ceil(L / pas), gh = Math.ceil(H / pas), occ = new Int32Array(gw * gh);
    var cadres = obstacles.map(function (o) { var b = [1e9, -1e9, 1e9, -1e9]; o.poly.forEach(function (z) { b = [Math.min(b[0], z[0]), Math.max(b[1], z[0]), Math.min(b[2], z[1]), Math.max(b[3], z[1])]; }); return { b: b, poly: o.poly }; });
    for (var gy = 0; gy < gh; gy++) for (var gx = 0; gx < gw; gx++) {
      var px = (gx + 0.5) * pas, pz = (gy + 0.5) * pas;
      if (!dedans2(C, px, pz) || cadres.some(function (o) { return px >= o.b[0] && px <= o.b[1] && pz >= o.b[2] && pz <= o.b[3] && dedans2(o.poly, px, pz); })) occ[gy * gw + gx] = -1;
    }
    var cases = [], numero = 0, portesAile = false;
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
      (pr.cellules || []).forEach(function (pt) { pointsDe(pt).forEach(function (z) { var X2 = Math.floor(z[0] * L / pas), Y2 = Math.floor(z[1] * H / pas); if (X2 >= 0 && Y2 >= 0 && X2 < gw && Y2 < gh && occ[Y2 * gw + X2] === numero) { cs.type = pt.type; cs.cel = pt; } }); });
      cs.aile = !!aileA(cs.x0, cs.x1, cs.z0, cs.z1, true); var ac = aileSous(cs.x0, cs.x1, cs.z0, cs.z1); if (ac && !cs.aile) cs.coin = ac.droite ? "droite" : "gauche"; if (ac && cs.type !== "ouvert") portesAile = true;
      if (!cs.rect || ac) cs.type = "ouvert"; else caserJuste(cs, obstacles);
      cases.push(cs);
    }
    if (portesAile) alertes.push("L'aile s'ouvre vers l'intérieur du meuble : ses portes et ses tiroirs ne sont pas posés. Pour les garder, ouvre l'aile par le bout.");
    // Portes et tiroirs.
    var nPortes = 0, nTiroirs = 0, coul = {}, tiroirsPoses = [], pasDeTiroir = false;
    var acc = { pieces: pieces, quinc: {}, ops: [], alertes: alertes, n: 0, outils: {}, sortes: {} };
    acc.poigneesT = {}; acc.coul = coul; acc.tiroirs = tiroirsPoses; var grandes = {}, touche = [false, false];
    cases.forEach(function (cs) {
      if (cs.type === "ouvert") return;
      if (cs.type === "porte" && cs.cel.avec) {   // une grande porte : posée une fois, sur l'emprise de ses cases
        if (grandes[cs.cel.id]) return; grandes[cs.cel.id] = 1;
        var em = empriseDessin(cases.filter(function (c) { return c.cel === cs.cel; }), obstacles);
        if (em.rect) { em.type = "porte"; em.cel = cs.cel; cs = em; } else alertes.push("Les cases d'une grande porte ne forment plus un rectangle : elle ne ferme plus que la première. Choisis de nouveau ses cases.");
      }
      function bordure(px, pz) { return !dedans2(C, px, pz); }
      var mx = (cs.x0 + cs.x1) / 2, mz = (cs.z0 + cs.z1) / 2;
      var g = cs.x0 - (bordure(cs.x0 - e * 1.5, mz) ? e : e / 2 - 1.5), dr = cs.x1 + (bordure(cs.x1 + e * 1.5, mz) ? e : e / 2 - 1.5);
      var bas = cs.z0 - (bordure(mx, cs.z0 - e * 1.5) ? e : e / 2 - 1.5), haut = cs.z1 + (bordure(mx, cs.z1 + e * 1.5) ? e : e / 2 - 1.5);
      var id = Math.round(mx / 10) + "." + Math.round(mz / 10);
      var n0 = pieces.length, k0 = acc.ops.length, dav = FM.actif ? FM.avant(cs.x0, cs.x1, cs.z0, cs.z1) : 0;
      // Contre un côté en biais, la façade s'arrête à son bord avant et le tiroir passe entre les deux flancs.
      var lg = false, ld = false;
      if (!avantBiais(FM, cs.x0, cs.x1, cs.z0, cs.z1)) {
        lg = bordDevant(FM, cs.x0 - e / 2, mz, dav); ld = bordDevant(FM, cs.x1 + e / 2, mz, dav);
        if (lg) g = cs.x0 + 2; if (ld) dr = cs.x1 - 2;
        if (bordDevant(FM, mx, cs.z0 - e / 2, dav)) bas = cs.z0 + 2; if (bordDevant(FM, mx, cs.z1 + e / 2, dav)) haut = cs.z1 - 2;
      }
      if (FM.actif && cs.type === "porte" && FM.corde(cs.x0, cs.x1, cs.z0, cs.z1)[1] - dav < 40) { alertes.push("Une case n'a presque plus de profondeur : sa porte n'est pas posée."); return; }
      if (FM.actif) dav = FM.avant(g, dr, bas, haut);
      var tg = FM.biaisG && g < 12, td = FM.biaisD && dr > L - 12, dehors = FM.dehors(dav), xa = cs.x0, xb = cs.x1;
      if (tg) { g = dehors[0]; touche[0] = true; } if (td) { dr = dehors[1]; touche[1] = true; }
      if (cs.type === "porte") {
        acc.sortes[genreDe(optionsPorte(cs.cel, dr - g))] = 1;
        var bi = avantBiais(FM, g, dr, bas, haut);
        poserPortes({ g: g, d: bi ? g + (dr - g) / Math.cos(bi.a) : dr, dm: dr, bas: bas, haut: haut, bordG: bordure(cs.x0 - e * 1.5, mz), bordD: bordure(cs.x1 + e * 1.5, mz), bordH: bordure(mx, cs.z1 + e * 1.5), logeG: lg, logeD: ld, logeH: haut < cs.z1, e: e, mat: mat, X: X,
          cle: "porte" + id, uid: cs.cel && "porte:" + cs.cel.id, cel: cs.cel, etape: 5 }, acc);
        if (bi) tournerPortes(pieces, n0, acc.ops, k0, g, bi, alertes); else avancerA(pieces, n0, acc.ops, k0, dav, FM, alertes);
      } else if (cs.type === "tiroirs") {
        var cfo = FM.actif ? FM.corde(cs.x0, cs.x1, cs.z0, cs.z1) : [0, D], Ld = 0;
        COULISSES.forEach(function (l) { if (l <= cfo[1] - dav - 20) Ld = l; });
        var entre = FM.dedans(e, dav, dav + Ld); if (tg) xa = Math.max(xa, entre[0]); if (td) xb = Math.min(xb, entre[1]);
        if (!Ld || xb - xa < 150 || cs.z1 - cs.z0 < 70) { pasDeTiroir = true; return; }
        var nt = poserTiroirs({ xa: xa, xb: xb, za: cs.z0, zb: cs.z1, g: g, d: dr, bas: bas, haut: haut, mx: (g + dr) / 2, Ld: Ld, e: e, mat: mat, X: X, cel: cs.cel, cle: "tiroir" + id }, acc);
        vis += 8 * nt; nTiroirs += nt;
        avancerA(pieces, n0, null, 0, dav); tiroirBiais(avantBiais(FM, cs.x0, cs.x1, cs.z0, cs.z1), cs.x1 - cs.x0, alertes);
      }
    });
    if (pasDeTiroir) alertes.push("Un tiroir n'a pas la place (profondeur, largeur ou hauteur trop faible) : la case reste ouverte.");
    alertesBiais(FM, alertes, touche);
    nPortes = acc.n;
    // Quincaillerie.
    var chant = pieces.reduce(function (t, q) { return t + (q.chant || 0); }, 0);
    quinc.push({ nom: "Vis à bois 4 × 50 mm (tête fraisée)", qte: vis, note: "boîte de " + (vis > 100 ? 200 : 100) });
    if (mat.indexOf("mela") === 0) quinc.push({ nom: "Cache-vis adhésifs", qte: vis });
    quinc.push({ nom: "Colle à bois (vinylique)", qte: 1, unite: "flacon" });
    if (tasseaux) quinc.push({ nom: "Colle de fixation", qte: 1, unite: "cartouche", note: "pour le renfort" + (mat.indexOf("mela") === 0 ? " : la colle à bois ne prend pas sur le mélaminé" : "") });
    if (ef) quinc.push({ nom: "Pointes à tête plate 20 mm (pour le fond)", qte: Math.ceil(perimetre2(C) / 120) + interieurs.length * 4 });
    if (nRegl) quinc.push({ nom: "Taquets d'étagère Ø 5 mm", qte: nRegl * 4, note: "trous Ø 5 mm, 12 mm de profondeur" });
    Object.keys(acc.quinc).forEach(function (k) { quinc.push({ nom: k, qte: acc.quinc[k].qte, note: acc.quinc[k].note }); });
    acheterPoigneesT(acc, quinc);
    Object.keys(coul).forEach(function (l) { quinc.push({ nom: "Coulisses de tiroir à billes " + l + " mm (paire)", qte: coul[l], note: "12 vis 4 × 16 mm par paire, si elles ne sont pas fournies" }); });
    if (M.chant && chant) quinc.push({ nom: CHANTS[M.chant], qte: Math.ceil(chant * 1.1 / 5000), unite: "rouleau", note: m(chant) + " de chants visibles" });
    if (p.pose === "mur") quinc.push({ nom: "Équerres de suspension (ou rail) + chevilles adaptées au mur", qte: L > 1000 ? 3 : 2 });
    else if (H > 900) quinc.push({ nom: "Fixation anti-basculement (équerre ou sangle) + cheville", qte: L > 1200 ? 2 : 1 });
    if (murales) quinc.push({ nom: "Vis 6 × 80 mm + chevilles adaptées au mur", qte: pieces.reduce(function (t, q) { if (!q.mural) return t; var b = boiteEnglobante([q]); return t + Math.ceil((b[1][0] - b[0][0]) / 300) + 1; }, 0), note: "pour le tasseau du coin, sous l'étagère de l'aile" });
    if (M.peindre) quinc.push({ nom: "Sous-couche et peinture pour bois", qte: 1, unite: "lot" });
    var etapes = [];
    if (onglets) etapes.push({ titre: "Couper les angles", texte: "Certaines pièces ont un bout coupé en biais : l'angle est noté dans la liste des pièces. Règle la scie à cet angle, fais un essai sur une chute, puis coupe.", astuce: "Les deux pièces d'un même coin se coupent au même angle : elles se rejoignent sans jour.", n: 1 });
    etapes.push({ titre: "Assembler le contour", texte: "Pose un côté à plat. Encolle les bouts qui viennent buter contre lui, place-les et visse à travers le côté (pré-perce Ø 3 mm à 9 mm du bord). Ferme avec l'autre côté. Les coupes en biais se collent et se vissent l'une contre l'autre." + (ailes.length && pieces.some(function (q) { return /^Bout de l'aile/.test(q.nom) && q.etape === 1; }) ? " Le bout de l'aile se place entre le dessous et le dessus, contre le côté : il ferme l'avant de l'aile" + (pieces.some(function (q) { return q.aile && q.sorte === "H"; }) ? " et porte ses étagères." : ".") : ""), astuce: "Serre les coins en biais avec une sangle de serrage le temps que la colle prenne.", n: 1 });
    if (pieces.some(function (q) { return q.etape === 2; })) etapes.push({ titre: "Poser les séparations et les étagères fixes", texte: "Trace leur emplacement, à l'équerre. Pré-perce, encolle, visse. Commence par les plus longues." + (ailes.length && interieurs.some(function (q) { return q.sorte === "H" && q.ex && q.ex[1] > 0; }) ? " Celles de l'aile entrent par l'arrière, avant le fond : elles tiennent sur trois bords." : ""), astuce: "Une cale coupée à la bonne hauteur tient la pièce pendant le vissage.", n: 2 });
    if (ef) etapes.push({ titre: "Mettre d'équerre et poser le fond", texte: "Vérifie l'équerrage (diagonales égales sur les parties rectangulaires), pose le fond et cloue tous les 12 cm.", n: 3 });
    if (nTiroirs) etapes.push({ titre: "Monter les tiroirs", texte: "Assemble chaque caisson de tiroir, cloue le fond dessous. Visse les coulisses de niveau, selon leur notice, puis les façades en laissant 3 mm entre elles." + direTiroirs(acc), n: 4 });
    if (nPortes) etapes.push(etapePortes(acc));
    if (nRegl) etapes.push({ titre: "Installer les étagères réglables", texte: "Perce les trous de taquets Ø 5 mm tous les 32 mm avec un gabarit, pose les taquets et les étagères.", n: 6 });
    etapes.push({ titre: p.pose === "mur" ? "Fixer au mur" : "Mettre en place", texte: (p.pose === "mur" ? "Trace au niveau, fixe les équerres ou le rail avec les chevilles adaptées au mur, accroche le meuble." : "Place le meuble, cale-le de niveau." + (H > 900 ? " Fixe-le au mur avec la fixation anti-basculement." : "")) + (murales ? " Visse ensuite le tasseau du coin dans le mur, à travers le fond : il porte le bout de l'étagère de l'aile." : ""), n: 7 });
    return {
      infos: direPartage(infos, M).concat(derriere && ailes.length ? ["Une étagère du fond qui touche le coin passe derrière l'aile, jusqu'au côté : elle y tient sans séparation au coin."] : []), pieces: pieces, quinc: quinc, etapes: etapes, alertes: alertes, dims: [L, p.P + (nPortes + nTiroirs ? (acc.coulissantes ? 2 * e + 14 : e) : 0), H], tiroirs: tiroirsPoses, avec: acc.avec || {}, cases: cases, ailes: ailes.length ? ailes : undefined, contour: C, obstacles: obstacles, traits: (dz.segments || []).map(commeDessine), ops: acc.ops,
      outils: ["Mètre ruban", "Équerre", "Crayon", "Perceuse-visseuse", "Serre-joints", "Scie circulaire ou scie sauteuse (ou débit en magasin)"].concat(onglets ? ["Fausse équerre", "Scie à onglet ou rail de guidage", "Sangle de serrage"] : []).concat(M.chant ? ["Fer à repasser (chants)", "Cutter"] : []).concat(Object.keys(acc.outils)).concat(ef ? ["Marteau"] : []).concat(["Cale à poncer", "Lunettes", "Masque FFP2", "Casque antibruit"]),
      securite: "Lunettes et casque à la scie, masque pour le ponçage. Un grand meuble se fixe toujours au mur : il peut basculer sur un enfant.",
      controle: ["Les coins se rejoignent sans jour", "le meuble ne bouge pas quand on le pousse", { n: 5, t: "les portes ferment sans frotter" }, { n: 4, t: "les tiroirs coulissent sans frotter" }],
      temps: 60 + pieces.length * 10 + nTiroirs * 40 + nPortes * 20 + onglets * 10
    };
  }
  // ------------------------------------------------------------ caler : ce que la main voulait, à quelques centimètres près
  // Un doigt vise à un ou deux millimètres sur l'écran, soit plusieurs centimètres sur le meuble. Après « Générer », une séparation
  // dessinée près d'un décrochement du mur se cale dessus, des étagères presque régulières prennent le même écart, et chaque bout
  // de trait s'accroche à ce qui le tient : déplacer une séparation emmène alors ses étagères (Nico, 31/12/2026).
  var LECTURE = 3;   // la version de la lecture d'un dessin à main levée (pr.lecture)
  // Le milieu du panneau qui ferme un décrochement : du côté de la partie profonde ; de l'autre, si l'aile s'ouvre vers l'intérieur.
  function milieuJoue(s, e) { if (s.ouvre) return s.avant > 0 ? s.t - e / 2 : s.t + e / 2; return s.avant < 0 ? s.t - e / 2 : s.avant > 0 ? s.t + e / 2 : s.t; }
  function milieuCran(c, e) { return c.t + c.sens * e / 2; }
  // À moins de ça d'un décrochement du mur, une séparation est celle qui le ferme, même tracée à la règle.
  function presDuCran(L) { return Math.max(60, L * 0.04); }
  function rond5(x) { return Math.round(x * 1e5) / 1e5; }
  // Une séparation calée (trait.cran) reste sur le décrochement du dos quand il bouge, et ce qui s'y appuie la suit. Rend dz, ou une copie.
  function suivreCrans(dz, FM, L, H, e) {
    if (!(dz.segments || []).some(function (s) { return s.cran; })) return dz;
    var crans = FM.crans(), r = { contour: dz.contour, segments: copie(dz.segments) };
    r.segments.forEach(function (s) {
      if (!s.cran) return; var x = (s.a[0] + s.b[0]) / 2, z = [Math.min(s.a[1], s.b[1]) - 0.01, Math.max(s.a[1], s.b[1]) + 0.01];
      var c = crans.map(function (q) { return milieuCran(q, e) / L; }).sort(function (a, b) { return Math.abs(a - x) - Math.abs(b - x); })[0]; if (c == null || Math.abs(c - x) > 0.2) return;
      r.segments.forEach(function (o) { if (o !== s && Math.abs(o.a[1] - o.b[1]) < 1e-3) ["a", "b"].forEach(function (w) { if (Math.abs(o[w][0] - x) * L < 2 && o[w][1] > z[0] && o[w][1] < z[1]) o[w] = [rond5(c), o[w][1]]; }); });
      s.a = [rond5(c), s.a[1]]; s.b = [rond5(c), s.b[1]];
    });
    return r;
  }
  // La même chose, écrite dans le projet (les plans 2D viennent de changer le mur).
  function suivreMur(pr) {
    if (pr.gen !== "dessin" || !pr.dessin) return pr; var p = pr.params;
    pr.dessin = suivreCrans(pr.dessin, formes(pr, p.L, p.H, p.P - (p.fond === "hdf" ? 3 : 0)), p.L, p.H, (MAT[p.mat] || MAT.mela18).ep); accrocherCrans(pr); return pr;
  }
  // Une séparation dessinée du bas jusqu'en haut du meuble, à peu près (jeu).
  function filant(C, t, jeu) {
    if (t.s !== "V") return false;
    var x = (t.A[0] + t.B[0]) / 2, z0 = Math.min(t.A[1], t.B[1]), z1 = Math.max(t.A[1], t.B[1]), p = passages(C, 0, x);
    for (var i = 0; i + 1 < p.length; i += 2) if (p[i].v < (z0 + z1) / 2 && p[i + 1].v > (z0 + z1) / 2) return z0 <= p[i].v + jeu && z1 >= p[i + 1].v - jeu;
    return false;
  }
  // Une séparation de toute la hauteur, tout près d'un décrochement du mur : elle se cale dessus, du côté profond, et le ferme
  // d'une seule pièce. Sinon elle s'arrête à la petite profondeur et une plaque de fond bouche le reste. Rend vrai si une a bougé.
  function accrocherCrans(pr) {
    if (!pr.montants || !pr.dessin) return false;
    var p = pr.params, L = p.L, H = p.H, e = (MAT[p.mat] || MAT.mela18).ep, C = pr.dessin.contour.map(function (q) { return [q[0] * L, q[1] * H]; }); if (aire2(C) < 0) C.reverse();
    var S = pr.dessin.segments, pris = false;
    formes(pr, L, H, p.P - (p.fond === "hdf" ? 3 : 0)).crans().forEach(function (c) {
      var v = milieuCran(c, e), l = S.filter(function (s) {
        var A = [s.a[0] * L, s.a[1] * H], B = [s.b[0] * L, s.b[1] * H];
        return filant(C, { A: A, B: B, s: sorte(B[0] - A[0], B[1] - A[1]) }, Math.max(40, Math.max(L, H) * 0.04)) && Math.abs((A[0] + B[0]) / 2 - v) <= presDuCran(L);
      }).sort(function (a, b) { return Math.abs(a.a[0] * L - v) - Math.abs(b.a[0] * L - v); });
      if (!l.length || l.some(function (s) { return s.cran; })) return;
      l[0].cran = true; pris = true;
    });
    if (pris) pr.dessin = suivreCrans(pr.dessin, formes(pr, L, H, p.P - (p.fond === "hdf" ? 3 : 0)), L, H, e);
    return pris;
  }
  // Les traits qui en croisent un autre (numéros) : l'un des deux passe, l'autre est coupé.
  function croisements(pr, j) {
    var S = pr.dessin.segments, L = pr.params.L, H = pr.params.H, s = S[j], u = [(s.b[0] - s.a[0]) * L, (s.b[1] - s.a[1]) * H], r = [];
    S.forEach(function (o, k) {
      if (k === j) return; var v = [(o.b[0] - o.a[0]) * L, (o.b[1] - o.a[1]) * H], den = u[0] * v[1] - u[1] * v[0]; if (Math.abs(den) < 1) return;
      var w = [(o.a[0] - s.a[0]) * L, (o.a[1] - s.a[1]) * H], t = (w[0] * v[1] - w[1] * v[0]) / den, q = (w[0] * u[1] - w[1] * u[0]) / den;
      if (t > 0.01 && t < 0.99 && q > 0.01 && q < 0.99) r.push(k);
    });
    return r;
  }
  // « D'un seul tenant » : la pièce choisie passe, celles qui la croisent viennent contre elle. Rend le projet changé, ou null s'il n'y a rien à changer.
  function dUnSeulTenant(pr, cle) {
    var m = /^s(\d+)\.\d+$/.exec(cle || ""); if (pr.gen !== "dessin" || !m || !pr.dessin.segments[+m[1]]) return null;
    var n0 = genDessin(pr).pieces.filter(function (q) { return (q.cle || "").indexOf("s" + m[1] + ".") === 0; }).length; if (n0 < 2) return null;
    var q = copie(pr), c = croisements(q, +m[1]); if (!c.length) return null;
    q.montants = true; q.dessin.segments[+m[1]].passe = true; c.forEach(function (k) { delete q.dessin.segments[k].passe; }); accrocherCrans(q);
    var R = genDessin(q); if (R.pieces.filter(function (x) { return (x.cle || "").indexOf("s" + m[1] + ".") === 0; }).length >= n0) return null;
    // Les retouches des pièces redécoupées ne correspondent plus à rien.
    [+m[1]].concat(c).forEach(function (k) { Object.keys(q.retouches || {}).forEach(function (x) { if (x.indexOf("s" + k + ".") === 0) delete q.retouches[x]; }); });
    if (q.lu) q.lu.face = signeFace(q); return q;
  }
  // Un meuble dessiné avant la 1.65 : les étagères, plus longues, coupaient les séparations en morceaux. Rend vrai si le projet a changé.
  function redresserMontants(pr) {
    if (pr.gen !== "dessin" || pr.montants || !pr.dessin || !(pr.dessin.segments || []).length) return false;
    function compte(R) { return { n: R.cases.length, mal: R.alertes.filter(function (t) { return /plus de profondeur|tenu que d'un côté|n'a pas la place/.test(t); }).length, v: R.pieces.filter(function (q) { return q.nom === "Séparation"; }).length, f: R.pieces.filter(function (q) { return q.nom === "Fond"; }).length }; }
    var q = copie(pr), avant = compte(genDessin(pr)); q.montants = true; accrocherCrans(q);
    var apres = compte(genDessin(q)); if (apres.v >= avant.v && apres.f >= avant.f || apres.n !== avant.n || apres.mal > avant.mal) return false;
    if (Object.keys(pr.retouches || {}).some(function (c) { return /^s\d+\./.test(c); })) return false;   // des pièces réglées une à une : rien ne change sans le demander
    var signe = pr.lu && String(pr.lu.face).replace(/"/g, "") === signeFace(pr);
    pr.montants = true; pr.dessin = q.dessin; if (signe) pr.lu.face = signeFace(pr); return true;
  }
  // Un meuble tracé à la règle avant la 1.75 : une séparation à quelques centimètres d'un décrochement du mur s'arrêtait à la petite
  // profondeur, et une plaque de fond finissait la joue (deux matières). Elle se cale dessus et la ferme seule ; ses étagères et ses portes suivent.
  function fermerCrans(pr) {
    if (pr.gen !== "dessin" || !pr.montants || pr.crans || !pr.dessin || !(pr.dessin.segments || []).length) return 0;
    function compte(R) { return { n: R.cases.length, mal: R.alertes.filter(function (t) { return /plus de profondeur|tenu que d'un côté|n'a pas la place/.test(t); }).length + R.bloquants.length, p: R.pieces.filter(function (q) { return /^Porte|^Façade|^Abattant/.test(q.nom); }).length }; }
    var p = pr.params, L = p.L, e = (MAT[p.mat] || MAT.mela18).ep, q = copie(pr), R = calculer(q), c0 = compte(R), fait = 0, signe = pr.lu && String(pr.lu.face).replace(/"/g, "") === signeFace(pr);
    formes(pr, L, p.H, p.P - (p.fond === "hdf" ? 3 : 0)).crans().forEach(function (c) {
      var v = milieuCran(c, e), T = traitsDe(q, R).filter(function (t) { return t.k === 0 && t.pieces.length && Math.abs(t.v - v) <= presDuCran(L); }).sort(function (a, b) { return Math.abs(a.v - v) - Math.abs(b.v - v); });
      if (!T.length || Math.abs(T[0].v - v) < 1) return;
      var n = deplacerTrait(q, T[0].j, v); if (n.erreur || Math.abs(n.v - v) > 1) return;
      var R1 = calculer(n.pr), c1 = compte(R1); if (c1.n !== c0.n || c1.mal > c0.mal || c1.p !== c0.p) return; q = n.pr; R = R1; fait++;
    });
    if (!fait) return 0;
    ["dessin", "cellules", "retouches", "zones"].forEach(function (c) { if (q[c] !== undefined) pr[c] = q[c]; }); pr.crans = 1; if (signe) pr.lu.face = signeFace(pr); return fait;
  }
  // La face telle qu'elle est écrite dans pr.lu (sans guillemets : charger() les retire des textes).
  function signeFace(pr) { return JSON.stringify(pr.dessin ? [pr.dessin.contour, (pr.dessin.segments || []).filter(function (s) { return !s.v; })] : null).replace(/"/g, ""); }
  // Où le contour est traversé par la ligne coord[k] = v : les places sur l'autre axe, dans l'ordre.
  function passages(C, k, v) {
    var r = []; C.forEach(function (a, i) { var b = C[(i + 1) % C.length]; if ((a[k] - v) * (b[k] - v) < 0) r.push({ v: a[1 - k] + (v - a[k]) / (b[k] - a[k]) * (b[1 - k] - a[1 - k]), droit: Math.abs(a[1 - k] - b[1 - k]) < 1 }); });
    return r.sort(function (a, b) { return a.v - b.v; });
  }
  // Les étagères et les séparations d'un meuble dessiné, avec ce qui tient chacun de leurs bouts (lu sur le meuble calculé, R).
  // { j, k (0 : séparation, 1 : étagère, -1 : en biais), v (sa place, mm), bouts (mm, dans le sens du trait), liens, pieces }
  function traitsDe(pr, R) {
    var L = pr.params.L, H = pr.params.H, par = {};
    R.pieces.forEach(function (q) { var m = /^s(\d+)\.(\d+)$/.exec(q.cle || ""); if (m) (par[m[1]] = par[m[1]] || []).push(q); });
    return R.traits.map(function (s, j) {
      var A = [s.a[0] * L, s.a[1] * H], B = [s.b[0] * L, s.b[1] * H], so = sorte(B[0] - A[0], B[1] - A[1]), k = s.mort ? -1 : so === "V" ? 0 : so === "H" ? 1 : -1, l = (par[j] || []).sort(function (a, b) { return +a.cle.split(".")[1] - +b.cle.split(".")[1]; });
      var t = { j: j, k: k, v: k < 0 ? 0 : (A[k] + B[k]) / 2, bouts: k < 0 ? [0, 0] : [A[1 - k], B[1 - k]], liens: [null, null], pieces: l, cran: !!s.cran, rang: s.rang || 0, soude: s.soude, avant0: s.avant0 };
      if (k >= 0 && l.length) t.liens = [lien(R, l[0], 0, k, t.bouts), lien(R, l[l.length - 1], 1, k, t.bouts)];
      // Une étagère qui passe derrière une aile reste écrite là où elle est dessinée : jusqu'au coin.
      if (k === 1 && l.length) [l[0], l[l.length - 1]].forEach(function (q) { (q.ras || []).forEach(function (r) { var b = (r === "g") === (A[0] <= B[0]) ? 0 : 1; t.liens[b] = null; (t.coin = t.coin || [])[b] = true; }); });
      return t;
    });
  }
  // Ce qui tient un bout d'une pièce : { mur: place } (le contour), { t: numéro du trait }, { fixe: place } ou null (il est en l'air).
  function lien(R, q, bout, k, bouts) {
    var a = (q.appuis || [])[bout], o = a >= 0 ? R.obstacles[a] : null, m = o && o.piece && /^s(\d+)\./.exec(o.piece.cle || ""); if (a == null || a === -2) return null;
    if (m) return { t: +m[1] };
    var l = q.face.map(function (z) { return z[1 - k]; }), croit = bouts[1] >= bouts[0];
    if (a === -1 || o.bord) return { mur: (bout === 1) === croit ? Math.max.apply(null, l) : Math.min.apply(null, l) };
    return { fixe: o.poly.reduce(function (s, z) { return s + z[1 - k]; }, 0) / o.poly.length };
  }
  // Chaque bout tenu va exactement jusqu'à ce qui le tient.
  function poserBouts(T, C) {
    T.forEach(function (t) {
      if (t.k >= 0) t.liens.forEach(function (l, b) {
        if (!l) return;
        if (l.t != null) t.bouts[b] = T[l.t].v; else if (l.fixe != null) t.bouts[b] = l.fixe;
        else { var p = passages(C, t.k, t.v).sort(function (a, c) { return Math.abs(a.v - l.mur) - Math.abs(c.v - l.mur); })[0]; if (p) { t.bouts[b] = p.v; l.mur = p.v; } }
      });
    });
  }
  // Une étagère en L se dessine en deux traits, un par partie du meuble : chacune garde le sien, à la même hauteur.
  function dessouder(S, L) {
    var r = S.map(function (s) { s = copie(s); ["soude", "avant0", "des"].forEach(function (c) { delete s[c]; }); return s; });
    S.forEach(function (s, i) {
      if (!s.soude) return; var x = [s.a[0]].concat(s.soude.map(function (q) { return rond5(q.t / L); }), [s.b[0]]), z = s.a[1];
      [s.avant0].concat(s.soude.map(function (q) { return q.de; })).forEach(function (o, k) { var n = copie(o); n.a = [x[k], z]; n.b = [x[k + 1], z]; if (!k && s.rang) n.rang = s.rang; r[k ? s.soude[k - 1].n : i] = n; });
    });
    return r;
  }
  function ecrireTraits(pr, T) {
    var D = [pr.params.L, pr.params.H];
    pr.dessin.segments = dessouder(pr.dessin.segments.map(function (s, j) {
      var t = T[j], r = copie(s); if (!t || t.k < 0) return r;
      ["a", "b"].forEach(function (w, b) { r[w] = []; r[w][t.k] = rond5(t.v / D[t.k]); r[w][1 - t.k] = rond5(t.bouts[b] / D[1 - t.k]); });
      if (t.cran) r.cran = true; else delete r.cran; if (t.soude) { r.soude = t.soude; r.avant0 = t.avant0; } return r;
    }), D[0]);
  }
  function etendue(t) { return [Math.min(t.bouts[0], t.bouts[1]), Math.max(t.bouts[0], t.bouts[1])]; }
  function encommun(a, b) { var x = etendue(a), y = etendue(b); return Math.min(x[1], y[1]) - Math.max(x[0], y[0]); }
  // Ce qui borde la place v d'un trait de sorte k, à la hauteur (ou largeur) m : les parois les plus proches, [avant, après],
  // { v : leur milieu, f : leur face, droit }. autres : les traits de même sorte qui comptent.
  function parois(R, FM, C, k, v, m, e, autres, joues) {
    var l = passages(C, 1 - k, m).map(function (p, i) { return { v: p.v, f: p.v + (i % 2 ? -e : e), droit: p.droit, mur: true }; });
    autres.forEach(function (t) { var x = etendue(t); if (x[0] < m && x[1] > m) l.push({ v: t.v, e: e / 2, droit: true, t: t.j }); });
    if (joues) (k ? FM.etages() : FM.sauts()).forEach(function (s) { l.push({ v: milieuJoue(s, e), e: e / 2, droit: true }); });
    var av = null, ap = null; l.forEach(function (p) { if (p.v <= v && (!av || p.v > av.v)) av = p; if (p.v > v && (!ap || p.v < ap.v)) ap = p; });
    if (!av || !ap) return null;
    return [{ v: av.v, f: av.mur ? av.f : av.v + e / 2, droit: av.droit, t: av.t, mur: av.mur }, { v: ap.v, f: ap.mur ? ap.f : ap.v - e / 2, droit: ap.droit, t: ap.t, mur: ap.mur }];
  }
  // Un trait qui dépasse un peu la séparation (ou l'étagère) où il devait s'arrêter : le bout en trop est retiré. S'il traverse
  // presque toute la case d'à côté, il va jusqu'au bout. Un trait qui reste dans une seule case ne change pas.
  function ebarber(pr, R, fixes) {
    var p = pr.params, e = (MAT[p.mat] || MAT.mela18).ep, C = R.contour, FM = formes(pr, p.L, p.H, p.P - (p.fond === "hdf" ? 3 : 0)), T = traitsDe(pr, R), faire = [];
    poserBouts(T, C);
    T.forEach(function (t) {
      if (t.k < 0 || t.j < fixes || !t.pieces.length) return;
      [0, 1].forEach(function (b) {
        var y = t.bouts[b], fin = t.bouts[1 - b] < y ? 1 : 0; if (t.liens[b] && t.liens[b].mur != null || t.coin && t.coin[b]) return;
        var w = parois(R, FM, C, 1 - t.k, y, t.v, e, T.filter(function (o) { return o.k === 1 - t.k && o.pieces.length; }), p.joues); if (!w) return;
        var ici = w[1 - fin], loin = w[fin], part = Math.abs(y - ici.v) / Math.max(1, loin.v - ici.v ? Math.abs(loin.v - ici.v) : 1);
        if (ici.mur || (fin ? t.bouts[1 - b] > ici.v - 60 : t.bouts[1 - b] < ici.v + 60)) return;   // il ne traverse rien
        var g = part < 0.35 ? ici : part > 0.6 ? loin : null; if (g && Math.abs(g.v - y) > 0.5) faire.push([t, b, g.t != null ? { t: g.t } : g.mur ? { mur: g.v } : { fixe: g.v }]);
      });
    });
    if (!faire.length) return false;
    faire.forEach(function (f) { f[0].liens[f[1]] = f[2]; }); poserBouts(T, C); ecrireTraits(pr, T); return true;
  }
  // Cale les traits d'un meuble qui vient d'être dessiné. o.fixes : les premiers traits, déjà mis au net, ne bougent pas.
  // Rend ce qui a été fait, en morceaux de phrase. Le projet garde sa face d'origine si le résultat perd une case ou un panneau.
  function caler(pr, o) {
    o = o || {}; if (pr.gen !== "dessin" || !pr.dessin || !(pr.dessin.segments || []).length) return [];
    var signe = pr.lu && String(pr.lu.face).replace(/"/g, "") === signeFace(pr), R0 = genDessin(pr), dit = null; if (ebarber(pr, R0, o.fixes || 0)) R0 = genDessin(pr);
    var avant = copie(pr.dessin.segments);
    function bilan(R) { return { n: R.cases.length, mal: R.alertes.filter(function (t) { return /plus de profondeur|tenu que d'un côté/.test(t); }).length }; }
    var b0 = bilan(R0);
    for (var niveau = 0; niveau < 3 && !dit; niveau++) {
      pr.dessin.segments = copie(avant); var r = calerTraits(pr, R0, o.fixes || 0, niveau), b1 = bilan(genDessin(pr));
      if (b1.mal <= b0.mal && (b1.n === b0.n || r.joues && b1.n < b0.n)) dit = r.dit;
    }
    if (!dit) { pr.dessin.segments = avant; dit = []; }
    if (signe) pr.lu.face = signeFace(pr);
    return dit;
  }
  // niveau 0 : tout ; 1 : les décrochements seulement ; 2 : seulement les bouts de traits.
  function calerTraits(pr, R, fixes, niveau) {
    var p = pr.params, L = p.L, H = p.H, e = (MAT[p.mat] || MAT.mela18).ep, C = R.contour, FM = formes(pr, L, H, p.P - (p.fond === "hdf" ? 3 : 0)), T = traitsDe(pr, R), feuille = Math.max(L, H) / 0.7;
    var res = { dit: [], joues: false }, mur = 0, egales = [0, 0], milieu = [0, 0], alignes = 0;
    T.forEach(function (t) { t.fixe = t.j < fixes; t.libre = t.k >= 0 && t.pieces.length && !t.fixe; });
    poserBouts(T, C);
    // 1. Un trait près d'un décrochement est le panneau qui le ferme.
    if (niveau < 2) {
      var cibles = FM.crans().map(function (c) { return { k: 0, v: milieuCran(c, e), tol: Math.max(60, L * 0.11), cran: true }; });
      if (p.joues) cibles = cibles.concat(FM.sauts().map(function (s) { return { k: 0, v: milieuJoue(s, e), tol: Math.max(60, L * 0.09), joue: true }; }), FM.etages().map(function (s) { return { k: 1, v: milieuJoue(s, e), tol: Math.max(60, H * 0.09), joue: true }; }));
      // De face, une séparation presque dans le prolongement d'un côté rentrant (ou une étagère, d'un dessus plus bas) le prolonge.
      C.forEach(function (a, i) {
        var b = C[(i + 1) % C.length], k = Math.abs(a[0] - b[0]) < 1 ? 0 : Math.abs(a[1] - b[1]) < 1 ? 1 : -1; if (k < 0 || a[k] < 1 || a[k] > (k ? H : L) - 1) return;
        cibles.push({ k: k, v: a[k] + (k ? (b[0] > a[0] ? 1 : -1) : (b[1] > a[1] ? -1 : 1)) * e / 2, tol: Math.max(25, feuille * 0.018), sauf: [Math.min(a[1 - k], b[1 - k]), Math.max(a[1 - k], b[1 - k])] });
      });
      cibles.forEach(function (c) {
        var pris = [];
        T.filter(function (t) { return t.k === c.k && t.pieces.length && !t.ancre && Math.abs(t.v - c.v) <= (t.fixe ? (c.cran ? presDuCran(L) : e / 2 + 3) : c.tol) && !(c.sauf && encommun(t, { bouts: c.sauf }) > 20); })
          .sort(function (a, b) { return Math.abs(a.v - c.v) - Math.abs(b.v - c.v); }).forEach(function (t) {
            if (pris.some(function (o) { return encommun(o, t) > 20; })) return; pris.push(t);
            if (Math.abs(t.v - c.v) > 5 && (c.cran || c.joue)) mur++;
            t.v = c.v; t.ancre = true; t.cran = !!c.cran; if (c.joue) res.joues = true;
          });
      });
      poserBouts(T, C);
    }
    if (niveau < 1) {
      // 2. Presque régulier : le même écart partout. Les colonnes d'abord, les étagères se posent ensuite entre elles.
      [0, 1].forEach(function (k) {
        var restes = T.filter(function (t) { return t.k === k && t.libre && !t.ancre && t.liens[0] && t.liens[1]; });
        while (restes.length) {
          var x = etendue(restes[0]), G = restes.filter(function (t) { var y = etendue(t); return Math.abs(x[0] - y[0]) < 12 && Math.abs(x[1] - y[1]) < 12; }), m = (x[0] + x[1]) / 2, suites = {};
          restes = restes.filter(function (t) { return G.indexOf(t) < 0; });
          var autres = T.filter(function (t) { return t.k === k && t.pieces.length && G.indexOf(t) < 0; });
          G.forEach(function (t) { var w = parois(R, FM, C, k, t.v, m, e, autres, p.joues); if (!w || !w[0].droit || !w[1].droit) return; var c = Math.round(w[0].v) + "|" + Math.round(w[1].v); (suites[c] = suites[c] || { w: w, l: [] }).l.push(t); });
          Object.keys(suites).forEach(function (c) {
            var s = suites[c], n = s.l.length, F0 = s.w[0].f, g = (s.w[1].f - F0 - n * e) / (n + 1), tol = Math.max(10, Math.min(feuille * 0.028, (g + e) * 0.26)); if (g < 40) return;
            s.l.sort(function (a, b) { return a.v - b.v; }); var veut = s.l.map(function (t, i) { return F0 + (i + 1) * g + (i + 0.5) * e; }), d = Math.max.apply(null, s.l.map(function (t, i) { return Math.abs(t.v - veut[i]); }));
            if (d > tol) return; s.l.forEach(function (t, i) { t.v = veut[i]; t.ancre = true; }); if (d > 5) { if (n > 1 || k === 0) egales[k]++; else milieu[k]++; }
          });
        }
        poserBouts(T, C);
        // 3. Presque à la même hauteur (ou d'aplomb l'une sur l'autre) : pareil.
        var l = T.filter(function (t) { return t.k === k && t.pieces.length; }).sort(function (a, b) { return a.v - b.v; }), pres = Math.min(45, feuille * 0.018), tas = [];
        l.forEach(function (t) { var d = tas[tas.length - 1]; if (d && t.v - d[d.length - 1].v <= pres) d.push(t); else tas.push([t]); });
        tas.forEach(function (d) {
          if (d.length < 2 || d.some(function (a, i) { return d.some(function (b, j) { return j > i && encommun(a, b) > 20; }); })) return;
          var sur = d.filter(function (t) { return t.ancre || t.fixe; }), moy = d.reduce(function (s, t) { return s + t.v; }, 0) / d.length;
          d.forEach(function (t) {
            if (t.ancre || !t.libre) return; var v = sur.length ? sur.slice().sort(function (a, b) { return Math.abs(a.v - t.v) - Math.abs(b.v - t.v); })[0].v : moy;
            if (Math.abs(v - t.v) > 5) alignes++; t.v = v; t.pareil = true;
          });
        });
        poserBouts(T, C);
      });
    }
    ecrireTraits(pr, T);
    if (mur) res.dit.push(mur > 1 ? "les panneaux dessinés près d'un décrochement sont calés dessus" : "la séparation dessinée près du décrochement est calée dessus");
    if (egales[0]) res.dit.push("les colonnes ont la même largeur"); if (egales[1]) res.dit.push("les étagères ont le même écart");
    if (milieu[1] && !egales[1]) res.dit.push("l'étagère est au milieu"); if (alignes) res.dit.push("les panneaux presque alignés le sont");
    return res;
  }
  function direCalage(dit) { return dit.length ? ["Aplomb a rattrapé les petits écarts de la main : " + (dit.length > 1 ? dit.slice(0, -1).join(", ") + " et " + dit[dit.length - 1] : dit[0]) + ". Pour changer, touche une pièce et tire sa cote."] : []; }

  // ------------------------------------------------------------ déplacer une étagère ou une séparation dessinée
  // Ce qu'une pièce du meuble calculé permet de déplacer pour de vrai : { sorte ("m" : une séparation, "t" : une étagère), v (son milieu, mm) } ou null.
  function traitDe(pr, q) {
    if (pr.gen !== "dessin" || !q || !q.cle || !/^(s\d+\.\d+(~\d+)*|j\d+(\.\d+)?)$/.test(q.cle) || !/^(Séparation|Étagère)/.test(q.nom)) return null;
    var B = boiteEnglobante([q]), k = /^Sép/.test(q.nom) ? 0 : 2; return { sorte: k ? "t" : "m", v: (B[0][k] + B[1][k]) / 2 };
  }
  // Un trait que d'autres panneaux coupent en plusieurs pièces : la pièce choisie devient un trait à elle, et garde sa clé.
  function separer(pr, R, j, rang) {
    var T = traitsDe(pr, R), t = T[j]; if (!t || t.k < 0 || t.pieces.length < 2) return R;
    var garde = copie(pr), S = pr.dessin.segments, base = S[j], D = [pr.params.L, pr.params.H]; pr.retouches = pr.retouches || {};
    // Une étagère en L : chaque morceau garde le trait de sa partie. libres : les places des traits qu'elle réunissait.
    var coupes = (t.soude || []).map(function (q) { return q.t; }), de = [t.avant0].concat((t.soude || []).map(function (q) { return q.de; })), places = (t.soude || []).map(function (q) { return q.n; });
    function enParties(s) {
      if (!coupes.length) return [s]; var x = [s.a[0] * D[0], s.b[0] * D[0]].sort(function (u, v) { return u - v; }), b = [-1e9].concat(coupes, [1e9]);
      return de.map(function (o, k) { var u = Math.max(x[0], b[k]), v = Math.min(x[1], b[k + 1]); if (v - u < 20) return null; var n = copie(o); n.a = [rond5(u / D[0]), s.a[1]]; n.b = [rond5(v / D[0]), s.a[1]]; if (s.fixe) n.fixe = true; return n; }).filter(Boolean);
    }
    function ranger(s) { var n = places.length ? places.shift() : S.length; S[n] = s; return n; }
    t.pieces.forEach(function (q) {
      var i = +q.cle.split(".")[1], l = [0, 1].map(function (b) { return lien(R, q, b, t.k, t.bouts); }), x = q.face.map(function (z) { return z[1 - t.k]; }), croit = t.bouts[1] >= t.bouts[0], libres = croit ? [Math.min.apply(null, x), Math.max.apply(null, x)] : [Math.max.apply(null, x), Math.min.apply(null, x)];
      var s = copie(base); ["a", "b"].forEach(function (w, b) { var z = l[b], v = !z ? (t.coin && t.coin[b] && q.ras ? t.bouts[b] : libres[b]) : z.t != null ? T[z.t].v : z.fixe != null ? z.fixe : z.mur; s[w] = []; s[w][t.k] = base[w][t.k]; s[w][1 - t.k] = rond5(v / D[1 - t.k]); });
      if (t.k === 1 && pr.montants) s.fixe = true;
      var l2 = enParties(s), n0 = j; s = l2[0]; if (i === rang) { s.rang = i; S[j] = s; } else { delete s.rang; n0 = ranger(s); if (pr.retouches[q.cle]) { pr.retouches["s" + n0 + ".0"] = pr.retouches[q.cle]; delete pr.retouches[q.cle]; } }
      l2.slice(1).forEach(ranger);
    });
    // Le meuble doit rester exactement le même ; sinon le trait reste entier et bouge d'un bloc.
    function forme(X) { return X.pieces.map(function (q) { return JSON.stringify(boiteEnglobante([q]).map(function (z) { return z.map(function (v) { return Math.round(v / 2); }); })); }).sort().join(); }
    var R2 = genDessin(pr); if (forme(R2) === forme(R)) return R2;
    pr.dessin = garde.dessin; pr.retouches = garde.retouches || {}; return R;
  }
  // Déplace un trait : ce qui s'y appuie suit, les portes et les tiroirs gardent leur case. quoi : la clé d'une pièce, ou le numéro d'un
  // trait ; v : la place voulue de son milieu, en mm (depuis la gauche, depuis le bas). Rend { pr, v, borne } ou { erreur }.
  function deplacerTrait(pr, quoi, v, aimant) {
    quoi = typeof quoi === "string" ? quoi.replace(/~.*$/, "") : quoi;   // le bout d'étagère que la séparation de l'aile coupe suit l'étagère entière
    var q = copie(pr); q.crans = 1;   // placée à la main : on ne la recale plus à l'ouverture
    var p = q.params, L = p.L, H = p.H, e = (MAT[p.mat] || MAT.mela18).ep, m = /^s(\d+)\.(\d+)$/.exec(quoi), jo = /^j(\d+)/.exec(quoi), R = genDessin(q), C = R.contour, FM = formes(q, L, H, p.P - (p.fond === "hdf" ? 3 : 0));
    q.dessin.segments = dessouder(R.traits, L); if (m) R = separer(q, R, +m[1], +m[2]);
    var T = traitsDe(q, R), saut = jo && p.joues ? FM.sauts()[+jo[1]] : null, t = saut ? { k: 0, v: milieuJoue(saut, e), bouts: passages(C, 0, milieuJoue(saut, e)).map(function (x) { return x.v; }).filter(function (x, i, l) { return !i || i === l.length - 1; }), j: -1 } : jo ? null : T[m ? +m[1] : +quoi];
    if (!t || t.k < 0) return { erreur: "Un panneau en biais se règle dans le dessin." };
    poserBouts(T, C);
    var k = t.k, x = etendue(t), v0 = t.v, min = -1e9, max = 1e9, w0 = null, w1 = null, autres = T.filter(function (o) { return o !== t && o.k === k && o.pieces.length && encommun(o, t) > 20; });
    [0.04, 0.5, 0.96].forEach(function (f) {
      var w = parois(R, FM, C, k, v0, x[0] + (x[1] - x[0]) * f, e, autres, p.joues && !saut); if (!w) return;
      min = Math.max(min, w[0].f + 40 + e / 2); max = Math.min(max, w[1].f - 40 - e / 2); w0 = w0 == null ? w[0].v : Math.max(w0, w[0].v); w1 = w1 == null ? w[1].v : Math.min(w1, w[1].v);
    });
    autres.forEach(function (o) { if (o.v < v0) min = Math.max(min, o.v + 40 + e); else max = Math.min(max, o.v - 40 - e); });
    if (w0 == null || max < min) return { erreur: "Il n'y a pas la place de la déplacer." };
    var n = borne(v, min, max), limite = Math.abs(n - v) > 0.5;
    if (!saut) {
      t.cran = false; if (k === 0) FM.crans().forEach(function (c) { var z = milieuCran(c, e); if (Math.abs(z - n) < (aimant || 6)) { n = z; t.cran = true; } });
      t.v = n; poserBouts(T, C);
    } else {
      // Le panneau qui ferme un décrochement de l'avant : c'est le décrochement qui se déplace.
      var d = n - v0; ["dessus", "dessous"].forEach(function (c) { if (q[c]) q[c] = q[c].map(function (z) { return Math.abs(z[0] * L - saut.t) < 1 ? [rond5((saut.t + d) / L), z[1]] : z; }); });
      if (q.raccord && q.raccord.x && Math.abs(q.raccord.x * L - saut.t) < 1) q.raccord.x = rond5((saut.t + d) / L);
      T.forEach(function (o) { o.liens.forEach(function (l, b) { if (l && l.fixe != null && o.k === 1 && Math.abs(l.fixe - v0) < 2) o.bouts[b] = l.fixe = n; }); });
    }
    // Un niveau ou une colonne dessinés à part suivent le trait qui les borde.
    (q.zones || []).forEach(function (z) { if ((z.s === "H" ? 1 : 0) !== k) return; ["a", "b"].forEach(function (c) { if (Math.abs(z[c] * [L, H][k] - v0) < 40) z[c] = rond5(n / [L, H][k]); }); });
    ecrireTraits(q, T);
    // Le repère d'une porte ou d'un tiroir reste dans sa case, qui s'élargit d'un côté et se resserre de l'autre.
    var D = [L, H];
    function suit(z) { var r = z.slice(), a = z[k] * D[k], b = z[1 - k] * D[1 - k]; if (b < x[0] || b > x[1] || a <= w0 || a >= w1) return z; r[k] = rond5((a < v0 ? w0 + (a - w0) * (n - w0) / (v0 - w0) : n + (a - v0) * (w1 - n) / (w1 - v0)) / D[k]); return r; }
    (q.cellules || []).forEach(function (c) { var z = suit([c.x, c.y]); c.x = z[0]; c.y = z[1]; if (c.avec) c.avec = c.avec.map(suit); });
    return { pr: q, v: n, borne: limite };
  }
  // Une séparation de l'aile d'un L avance ou recule, de mm millimètres. Rend { pr, borne } ou { erreur }.
  // Une séparation de l'aile en moins : les étagères qu'elle coupait se rejoignent, et les retouches des suivantes gardent leur pièce.
  function retirerCloison(pr, cle) {
    var i = +String(cle).slice(1), q = copie(pr), r = {}; if (!/^v\d+$/.test(cle) || !(q.cloisons || [])[i]) return null; q.cloisons.splice(i, 1); if (!q.cloisons.length) delete q.cloisons;
    Object.keys(q.retouches || {}).forEach(function (k) { var m = /^v(\d+)$/.exec(k); if (!m) r[k] = q.retouches[k]; else if (+m[1] !== i) r["v" + (+m[1] - (+m[1] > i ? 1 : 0))] = q.retouches[k]; }); if (q.retouches) q.retouches = r; return q;
  }
  function deplacerCloison(pr, cle, mm) {
    var i = +String(cle).slice(1), q = copie(pr), c = (q.cloisons || [])[i], a = c && (calculer(copie(pr)).ailes || []).filter(function (z) { return !!z.droite === !!c.d; })[0]; if (!a) return { erreur: "Cette séparation ne se déplace pas." };
    var P = q.params.P, e = (MAT[q.params.mat] || MAT.mela18).ep, l = a.cloisons || [], y = c.y * P, moi = l.filter(function (z) { return z.i === i; })[0]; if (moi) y = moi.y; var min = a.y0 + e * 1.5 + 40, max = a.y1 - e / 2;
    l.forEach(function (o) { if (o.i === i) return; if (o.y < y) min = Math.max(min, o.y + e + 41); else max = Math.min(max, o.y - e - 41); });
    var n = borne(y + mm, min, max); if (Math.abs(n - y) < 0.5) return { erreur: mm > 0 ? "Elle touche déjà la partie du fond." : "Elle ne peut pas avancer plus." }; c.y = rond5(n / P); return { pr: q, borne: Math.abs(n - y - mm) > 0.5 };
  }
  // Les anciens « Déplacer de 1 cm » ne bougeaient que la pièce : ses étagères restaient en arrière. Ils deviennent de vrais déplacements.
  function vraisDeplacements(pr) {
    if (!pr || !pr.params || !pr.retouches) return pr;
    Object.keys(pr.retouches).forEach(function (cle) {
      var r = pr.retouches[cle]; if (!r || r.suppr || !r.dx && !r.dz) return;
      if (pr.gen === "dessin") {
        var q = genDessin(pr).pieces.filter(function (x) { return x.cle === cle; })[0], t = traitDe(pr, q), c = t && (t.sorte === "m" ? "dx" : "dz"); if (!t || !r[c]) return;
        var n = deplacerTrait(pr, cle, t.v + r[c]); if (n.erreur) return; ["dessin", "dessus", "dessous", "raccord", "zones", "cellules", "retouches"].forEach(function (x) { if (n.pr[x] !== undefined) pr[x] = n.pr[x]; });
        r = pr.retouches[cle]; if (!r) return; delete r[c]; if (!Object.keys(r).length) delete pr.retouches[cle];
      }
    });
    return pr;
  }
  // Un meuble dessiné à main levée avec la version 1.60 : ses traits sont calés à l'ouverture. Rend { avant (le projet sans calage), dit } ou null.
  function reprendre(pr) {
    if (!pr || !pr.params) return null;
    var a = copie(pr), r = reprendreCales(pr), d = mettreDaplomb(pr);
    if (d) a.daplomb = true;   // « Annuler » rend l'ancien pour de bon
    if (d) r = { avant: a, dit: (r ? r.dit : []).concat(d) };
    var m = redresserMontants(pr), c = fermerCrans(pr);
    if (c) { a.crans = 1; r = { avant: a, dit: (r ? r.dit : []).concat((c > 1 ? "Les séparations au bord du renfoncement le ferment maintenant chacune d'une seule planche" : "La séparation au bord du renfoncement le ferme maintenant d'une seule planche") + ", jusqu'au mur. Si tu as déjà coupé tes pièces, garde ton ancien meuble.") }; }
    if (!m) return r;
    return { avant: a, dit: (r ? r.dit : []).concat("Les séparations qui vont du bas jusqu'en haut sont maintenant d'un seul tenant, et les étagères viennent contre elles : c'est plus solide. Si tu as déjà coupé tes pièces, garde ton ancien meuble.") };
  }
  // Un meuble dessiné avant la 1.68, dont un bord de la face penche de moins de 2° (le doigt a dévié) : il est remis d'aplomb, une fois.
  // Rien ne change si la face a été réglée depuis dans les plans 2D. Rend la phrase à dire, ou null.
  function mettreDaplomb(pr) {
    if (pr.gen !== "dessin" || pr.daplomb || !pr.dessin) return null;
    if (!pr.lu || String(pr.lu.face).replace(/"/g, "") !== signeFace(pr)) return null;
    var C = copie(pr.dessin.contour), n = C.length, T = [pr.params.L, pr.params.H], fait = false;
    C.forEach(function (a, i) {
      var b = C[(i + 1) % n], d = [Math.abs(a[0] - b[0]) * T[0], Math.abs(a[1] - b[1]) * T[1]], k = d[0] < d[1] ? 0 : 1; if (d[k] < 0.01 || d[k] > 0.035 * d[1 - k]) return;
      var p = Math.min(a[k], b[k]), g = Math.max(a[k], b[k]); a[k] = b[k] = p < 0.001 ? 0 : g > 0.999 ? 1 : (p + g) / 2; fait = true;
    });
    if (!fait || !contourSimple(C.map(function (p) { return [p[0] * 1000, p[1] * 1000]; }))) return null;
    var q = copie(pr); q.dessin.contour = C; if (calculer(q).bloquants.length) return null;
    pr.dessin.contour = C; pr.daplomb = true; pr.lu.face = signeFace(pr); return "Un côté penchait d'un rien : il est remis d'aplomb.";
  }
  function reprendreCales(pr) {
    if (!pr || pr.gen !== "dessin" || pr.lecture !== 2 || !(pr.traits || []).some(function (t) { var a = t[0], b = t[t.length - 1]; return t.length > 3 && (a[0] !== b[0] || a[1] !== b[1]); })) return null;
    pr.lecture = LECTURE; if (!pr.lu || String(pr.lu.face).replace(/"/g, "") !== signeFace(pr)) return null;
    var avant = copie(pr), dit = caler(pr); if (!dit.length) return null;
    // Une pièce remise à sa place n'a plus besoin du déplacement donné à la main.
    var R = genDessin(pr); traitsDe(pr, R).forEach(function (t, j) { if (JSON.stringify(pr.dessin.segments[j]) !== JSON.stringify(avant.dessin.segments[j])) t.pieces.forEach(function (q) { var r = (pr.retouches || {})[q.cle]; if (!r) return; delete r[t.k ? "dz" : "dx"]; if (!Object.keys(r).length) delete pr.retouches[q.cle]; }); });
    return { avant: avant, dit: direCalage(dit) };
  }
  // Une vue qui ne tient pas debout est ignorée par le calcul : on dit laquelle, et pourquoi.
  var NOMS_VUES = { profil: ["cote", "du côté droit", "profilG"], profilG: ["cote", "du côté gauche", "profil"], dessus: ["dessus", "de dessus", "dessous"], dessous: ["dessus", "de dessous", "dessus"] };
  // Un flanc qui suit un mur pas d'équerre : ce que ça change à la coupe, et aux portes ou tiroirs qui le touchent.
  function alertesBiais(F, alertes, facades) {
    [true, false].forEach(function (g) {
      if (!(g ? F.biaisG : F.biaisD)) return;
      var nom = g ? "gauche" : "droit";
      var vide = F.jourCote(g), a = String(F.angleCote(g)).replace(".", ",") + "°";
      alertes.push((vide >= 3 ? "Le mur de " + (g ? "gauche" : "droite") + " n'est pas droit : le côté " + nom + " va droit d'un angle à l'autre" + (a === "90°" ? "" : ", à " + a + " du dos") + ". Il reste jusqu'à " + cm(vide) + " de vide contre le mur, à cacher avec une baguette ou un joint." :
        "Le côté " + nom + " suit le mur, qui fait " + a + " avec le dos : le dessus, le dessous et les étagères ont un bout coupé en biais de ce côté.") +
        (facades && facades[g ? 0 : 1] ? " Une porte ou un tiroir touche ce côté : cale la charnière ou la glissière pour qu'elle reste d'équerre avec la façade." : ""));
    });
  }
  function alertesVues(pr, alertes) {
    Object.keys(NOMS_VUES).forEach(function (k) {
      var pb = pr[k] && pr[k].length >= 3 ? verifierVue(pr[k], NOMS_VUES[k][0], pr[NOMS_VUES[k][2]]) : [];
      if (pb.length) alertes.push("La vue " + NOMS_VUES[k][1] + " n'est pas cohérente : elle est ignorée. " + pb.join(" ").replace(/Vue de (côté|dessus) : /g, ""));
    });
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
  // L'ordre de pose des panneaux intérieurs : du plus long au plus court, mais un trait qui s'arrête sur un autre se pose après lui.
  // Sans ça, une séparation dessinée de l'étagère jusqu'en haut, plus longue que l'étagère, descendrait jusqu'au sol.
  function ordrePose(segs, pres) {
    function bute(a, b) {   // un bout de a touche le milieu de b
      if (a === b || a.ferme || a.long < 30 || b.long < 30) return false;
      var u = [(a.B[0] - a.A[0]) / a.long, (a.B[1] - a.A[1]) / a.long], v = [b.B[0] - b.A[0], b.B[1] - b.A[1]], den = u[0] * v[1] - u[1] * v[0]; if (Math.abs(den) < b.long * 0.2) return false;
      var w = [b.A[0] - a.A[0], b.A[1] - a.A[1]], t = (w[0] * v[1] - w[1] * v[0]) / den, k = (w[0] * u[1] - w[1] * u[0]) / den * b.long;
      // Un bout posé pile sur l'autre trait (dessin mis au net, pièce déplacée) : il bute dessus, même tout près de son extrémité.
      var marge = Math.min(Math.abs(t), Math.abs(t - a.long)) < 2 ? 22 : pres;
      if (k < marge || k > b.long - marge) return false;
      return t > -pres && t < 30 || t > a.long - 30 && t < a.long + pres;
    }
    var reste = segs.slice(), r = [];
    while (reste.length) {
      for (var i = 0; i < reste.length; i++) if (!reste.some(function (b) { return bute(reste[i], b); })) break;
      r.push(reste.splice(i < reste.length ? i : 0, 1)[0]);
    }
    return r;
  }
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
  // Un panneau penché dont la profondeur change en route (un L vu de dessus sous un toit en pente) : il prend la forme du plan,
  // à plat dans sa pente, avec ses deux bouts biseautés. Rend null si sa profondeur est la même partout.
  function pieceD(q, FM, e) {
    var F = q.face, A = [q.o[0], q.o[2]], d = [q.u[0], q.u[2]], nn = [q.v[0], q.v[2]];
    var l = F.map(function (z) { var dx = z[0] - A[0], dz = z[1] - A[1]; return [dx * d[0] + dz * d[1], dx * nn[0] + dz * nn[1]]; });
    var ext = l.filter(function (z) { return z[1] < e / 2; }).map(function (z) { return z[0]; }), int = l.filter(function (z) { return z[1] >= e / 2; }).map(function (z) { return z[0]; });
    if (!ext.length || !int.length) return null;
    var a = [Math.min.apply(null, ext), Math.max.apply(null, ext)], b = [Math.min.apply(null, int), Math.max.apply(null, int)], t0 = Math.min(a[0], b[0]), t1 = Math.max(a[1], b[1]);
    var P = FM.pente([A[0] + nn[0] * e / 2, A[1] + nn[1] * e / 2], d, t0, t1); if (!P || P.length < 3) return null;
    if (aire2(P) < 0) P.reverse();
    function bouts(c) { return P.map(function (z) { return [z[0] < t0 + 0.5 ? c[0] : z[0] > t1 - 0.5 ? c[1] : z[0], z[1]]; }); }
    var u = [d[0], 0, d[1]], v = [0, 1, 0], w = unit(pv(u, v)), dedans = w[0] * nn[0] + w[2] * nn[1] > 0;   // la face extérieure dessous, ou dessus
    var r = {}; Object.keys(q).forEach(function (k) { r[k] = q[k]; });
    r.pts = bouts(dedans ? a : b); r.pts2 = bouts(dedans ? b : a); r.ep = e; r.u = u; r.v = v; r.w = w; r.biais = true; r.bouts = anglesBouts(q);
    r.o = dedans ? [A[0], 0, A[1]] : [A[0] + nn[0] * e, 0, A[1] + nn[1] * e]; r.tri = trianguler(r.pts);
    return r;
  }
  // Les angles des deux bouts d'une pièce en biais (pour la liste de débit).
  function anglesBouts(q) {
    if (q.bouts) return q.bouts;   // panneau penché : les angles lus avant de lui donner la forme du plan
    if (q.pts.length !== 4) return null;
    function ang(p, a, b) { var u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]]; return Math.round(Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]) || 1)))) * 1800 / Math.PI) / 10; }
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
    function etirer(l) { return l.map(function (z) { var r = z.slice(); r[k] = c + (z[k] - c) * f; return r; }); }
    q.pts = etirer(q.pts); if (q.pts2) q.pts2 = etirer(q.pts2);
  }
  function reglerAngles(q, a1, a2) {
    var ax = axesPiece(q); if (ax.long === "w") return;
    var k = ax.long === "u" ? 0 : 1, o = 1 - k, autre = ax.long === "u" ? "v" : "u", bl = ax.bornes[ax.long], bo = ax.bornes[autre], w = bo[1] - bo[0];
    var cot = function (a) { a = Math.max(20, Math.min(160, a || 90)); return 1 / Math.tan(a * Math.PI / 180); };
    var p0 = [], p1 = [], p2 = [], p3 = [];
    p0[k] = bl[0]; p0[o] = bo[0]; p1[k] = bl[1]; p1[o] = bo[0];
    p2[k] = bl[1] - w * cot(a2); p2[o] = bo[1]; p3[k] = bl[0] + w * cot(a1); p3[o] = bo[1];
    q.pts = [p0, p1, p2, p3]; if (aire2(q.pts) < 0) q.pts.reverse(); delete q.pts2; delete q.bouts;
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

  // ------------------------------------------------------------ plans 2D : longueurs et angles d'un contour
  // Un contour en millimètres, dans l'ordre de ses points : le bord i va du point i au point i + 1.
  function longueurBord(pts, i) { var a = pts[i], b = pts[(i + 1) % pts.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  // L'angle au point i, côté matière, en degrés (90 : d'équerre ; plus de 180 : coin rentrant).
  function angleCoin(pts, i) {
    var n = pts.length, a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n], s = aire2(pts) >= 0 ? 1 : -1;
    var u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
    var ang = Math.atan2(s * (v[0] * u[1] - v[1] * u[0]), u[0] * v[0] + u[1] * v[1]) * 180 / Math.PI;
    return ang < 0 ? ang + 360 : ang;
  }
  // Un contour qui tient debout : pas de bord nul, pas de croisement, une surface.
  function contourSimple(pts) {
    var n = pts.length; if (n < 3) return false;
    for (var i = 0; i < n; i++) {
      if (!isFinite(pts[i][0]) || !isFinite(pts[i][1]) || longueurBord(pts, i) < 1) return false;
      for (var j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (croise(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return false; }
      var a = angleCoin(pts, i); if (a < 0.5 || a > 359.5) return false;
    }
    return Math.abs(aire2(pts)) > 100;
  }
  // Change la longueur du bord i sans toucher aux angles : le point i + 1 avance le long du bord, et le bord suivant
  // glisse en restant parallèle à lui-même (son autre bout suit le bord d'après). Rend le nouveau contour, ou null.
  // avant : c'est le point i qui recule (et le bord d'avant qui glisse) ; sinon le point i + 1 avance.
  function reglerLongueur(pts, i, len, avant) {
    if (avant) { var m = pts.length, inv = reglerLongueur(pts.slice().reverse(), (2 * m - 2 - i) % m, len); return inv && inv.reverse(); }
    var n = pts.length, r = pts.map(function (q) { return q.slice(); }), a = r[i], j = (i + 1) % n, k = (i + 2) % n, l = (i + 3) % n, b = r[j], L0 = longueurBord(pts, i);
    if (!(len >= 1) || L0 < 1e-6) return null;
    var nb = [a[0] + (b[0] - a[0]) * len / L0, a[1] + (b[1] - a[1]) * len / L0];
    if (n > 3) {
      var q = inter2(nb, [r[k][0] - b[0], r[k][1] - b[1]], r[k], [r[l][0] - r[k][0], r[l][1] - r[k][1]]);
      var portee = 20 * (Math.abs(len - L0) + 1);
      r[k] = q && Math.hypot(q[0] - r[k][0], q[1] - r[k][1]) < portee ? q : [r[k][0] + nb[0] - b[0], r[k][1] + nb[1] - b[1]];
    }
    r[j] = nb;
    return contourSimple(r) ? r : null;
  }
  // Change l'angle au point i : un des deux bords pivote autour du point, l'autre ne bouge pas. Le bout du bord qui
  // pivote glisse le long du bord voisin, qui garde sa direction : seul l'angle d'à côté rattrape l'écart.
  // avant : c'est le bord qui arrive au point (i - 1 → i) qui pivote ; sinon celui qui en part (i → i + 1).
  function reglerAngle(pts, i, deg, avant) {
    if (!(deg >= 1 && deg <= 359)) return null;
    var n = pts.length, r = pts.map(function (q) { return q.slice(); }), s = aire2(pts) >= 0 ? 1 : -1;
    var th = (avant ? 1 : -1) * s * (deg - angleCoin(pts, i)) * Math.PI / 180, p = r[i], j = avant ? (i - 1 + n) % n : (i + 1) % n, k = avant ? (i - 2 + n) % n : (i + 2) % n;
    var v = [r[j][0] - p[0], r[j][1] - p[1]], c = Math.cos(th), sn = Math.sin(th), w = [v[0] * c - v[1] * sn, v[0] * sn + v[1] * c], q = null;
    if (n > 3) {
      q = inter2(p, w, r[j], [r[k][0] - r[j][0], r[k][1] - r[j][1]]);
      // Le bout doit rester devant le point, et le bord voisin garder son sens.
      if (q && ((q[0] - p[0]) * w[0] + (q[1] - p[1]) * w[1] <= 1e-6 || (r[k][0] - q[0]) * (r[k][0] - r[j][0]) + (r[k][1] - q[1]) * (r[k][1] - r[j][1]) <= 1e-6)) q = null;
    }
    r[j] = q || [p[0] + w[0], p[1] + w[1]];
    return contourSimple(r) ? r : null;
  }
  // Le contour ramené à son cadre : { min, dims, pts (fractions du cadre, au dix-millième) }.
  function cadrer(pts) {
    var x0 = 1e12, x1 = -1e12, y0 = 1e12, y1 = -1e12;
    pts.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    var w = x1 - x0 || 1, h = y1 - y0 || 1, f = function (x) { return Math.round(x * 1e5) / 1e5; };
    return { min: [x0, y0], dims: [w, h], pts: pts.map(function (q) { return [f((q[0] - x0) / w), f((q[1] - y0) / h)]; }) };
  }

  // ------------------------------------------------------------ le plateau seul (plan de travail, tablette)
  // Un plan dessiné de dessus, sans vue de face : une seule épaisseur, à la forme du plan. Un plan trop large pour
  // le panneau du commerce (un L, un U) est partagé en parties droites, à partir de ses coins rentrants.
  // Un plan en L : six points, un seul coin rentrant. Le coin des murs est celui d'en face (-1 si ce n'est pas un L).
  function coinDesMurs(pts) {
    if (!pts || pts.length !== 6) return -1;
    var r = []; pts.forEach(function (q, i) { if (angleCoin(pts, i) > 180.05) r.push(i); });
    return r.length === 1 ? (r[0] + 3) % 6 : -1;
  }
  // Le même L avec un autre angle entre ses deux murs : chaque retour garde sa largeur et sa longueur le long du mur,
  // ses bouts restent d'équerre. Le plus long des deux murs ne bouge pas, l'autre pivote autour du coin.
  function planEnL(pts, deg) {
    var c = coinDesMurs(pts); if (c < 0 || !(deg >= 45 && deg <= 170)) return null;
    function P(k) { return pts[((c + k) % 6 + 6) % 6]; }
    function vers(a, b) { var l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; }
    var a = P(0), A1 = vers(a, P(1)), B1 = vers(a, P(-1)), w1 = vers(P(1), P(2))[2], w2 = vers(P(-1), P(-2))[2];
    var s = A1[0] * B1[1] - A1[1] * B1[0] >= 0 ? 1 : -1, t = deg * Math.PI / 180, dA, dB;
    function tourne(d, ang) { return [d[0] * Math.cos(ang) - d[1] * Math.sin(ang), d[0] * Math.sin(ang) + d[1] * Math.cos(ang)]; }
    if (B1[2] >= A1[2]) { dB = [B1[0], B1[1]]; dA = tourne(dB, -s * t); } else { dA = [A1[0], A1[1]]; dB = tourne(dA, s * t); }
    var nA = [-s * dA[1], s * dA[0]], nB = [s * dB[1], -s * dB[0]];
    // Le coin rentrant : là où se croisent les deux bords avant, chacun à sa largeur de son mur.
    var u = w2 / Math.sin(t) , v = w1 / Math.sin(t);
    if (u >= A1[2] - 1 || v >= B1[2] - 1) return null;
    var nv = pts.map(function (q) { return q.slice(); });
    function pose(k, q) { nv[((c + k) % 6 + 6) % 6] = q; }
    var p1 = [a[0] + dA[0] * A1[2], a[1] + dA[1] * A1[2]], pm1 = [a[0] + dB[0] * B1[2], a[1] + dB[1] * B1[2]];
    pose(1, p1); pose(2, [p1[0] + nA[0] * w1, p1[1] + nA[1] * w1]);
    pose(-1, pm1); pose(-2, [pm1[0] + nB[0] * w2, pm1[1] + nB[1] * w2]);
    pose(3, [a[0] + dA[0] * u + dB[0] * v, a[1] + dA[1] * u + dB[1] * v]);
    return contourSimple(nv) ? nv : null;
  }
  function etroit(P) {   // la plus petite largeur de panneau qui contient P, sa plus longue arête le long du panneau
    var best = 0, d = [1, 0];
    for (var i = 0; i < P.length; i++) { var l = longueurBord(P, i); if (l > best) { best = l; var b = P[(i + 1) % P.length]; d = [(b[0] - P[i][0]) / l, (b[1] - P[i][1]) / l]; } }
    var v = P.map(function (q) { return -q[0] * d[1] + q[1] * d[0]; });
    return { larg: Math.max.apply(null, v) - Math.min.apply(null, v), d: d };
  }
  function partagerPlan(plan, larg) {
    var file = [plan], out = [], joints = [], garde = 0;
    while (file.length && garde++ < 12) {
      var P = file.shift(), n = P.length;
      if (aire2(P) < 0) P.reverse();
      if (etroit(P).larg <= larg + 0.5) { out.push(P); continue; }
      var mieux = null;
      for (var i = 0; i < n; i++) {
        var a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
        if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > -1e-6) continue;   // pas un coin rentrant
        [[b[0] - a[0], b[1] - a[1]], [b[0] - c[0], b[1] - c[1]]].forEach(function (d) {
          var ld = Math.hypot(d[0], d[1]); d = [d[0] / ld, d[1] / ld];
          var t = 1e12;   // où la coupe ressort du plan
          for (var k = 0; k < n; k++) {
            var p1 = P[k], p2 = P[(k + 1) % n]; if (k === i || (k + 1) % n === i) continue;
            var e2 = [p2[0] - p1[0], p2[1] - p1[1]], den = d[0] * e2[1] - d[1] * e2[0]; if (Math.abs(den) < 1e-9) continue;
            var tt = ((p1[0] - b[0]) * e2[1] - (p1[1] - b[1]) * e2[0]) / den, u2 = ((p1[0] - b[0]) * d[1] - (p1[1] - b[1]) * d[0]) / den;
            if (tt > 1e-3 && u2 >= -1e-6 && u2 <= 1 + 1e-6) t = Math.min(t, tt);
          }
          if (t > 1e11) return;
          var nn = [-d[1], d[0]], ligne = { p: b, d: d };
          var A1 = nettoyer(couper(P, ligne, [b[0] + nn[0], b[1] + nn[1]])), B1 = nettoyer(couper(P, ligne, [b[0] - nn[0], b[1] - nn[1]]));
          if (A1.length < 3 || B1.length < 3 || Math.abs(aire2(A1)) < 400 || Math.abs(aire2(B1)) < 400) return;
          var note = Math.max(etroit(A1).larg, etroit(B1).larg);
          if (!mieux || note < mieux.note - 0.5 || (Math.abs(note - mieux.note) <= 0.5 && t < mieux.t - 0.5)) mieux = { note: note, t: t, A: A1, B: B1 };
        });
      }
      if (!mieux) { out.push(P); continue; }
      joints.push(mieux.t); file.push(mieux.A, mieux.B);
    }
    return { parties: out.concat(file), joints: joints };
  }
  function genPlateau(pr) {
    var p = pr.params, mat = MAT[p.mat] && MAT[p.mat].type === "panneau" ? p.mat : "pdt38", M = MAT[mat], e = M.ep, L = p.L, P = p.P;
    var alertes = [], quinc = [], pieces = [], X = Math.max(L, P) * 0.3;
    var vu = pr.dessus && pr.dessus.length >= 3 ? verifierVue(pr.dessus, "dessus") : null;
    if (vu && vu.length) alertes.push("Le plan dessiné n'est pas cohérent : il est remplacé par un rectangle. " + vu.join(" ").replace(/Vue de dessus : /g, ""));
    var plan = (vu && !vu.length ? pr.dessus : [[0, 0], [1, 0], [1, 1], [0, 1]]).map(function (q) { return [q[0] * L, q[1] * P]; });
    if (aire2(plan) < 0) plan.reverse();
    var part = partagerPlan(plan, largeurMax(M)), parties = part.parties.sort(function (a, b) { return Math.abs(aire2(b)) - Math.abs(aire2(a)); });
    parties.forEach(function (Q, i) {
      // Chaque partie dans son propre repère : sa plus longue arête le long du panneau.
      var d = etroit(Q).d, nn = [-d[1], d[0]], pts = Q.map(function (q) { return [q[0] * d[0] + q[1] * d[1], q[0] * nn[0] + q[1] * nn[1]]; });
      var u0 = Math.min.apply(null, pts.map(function (q) { return q[0]; })), v0 = Math.min.apply(null, pts.map(function (q) { return q[1]; }));
      pts = pts.map(function (q) { return [q[0] - u0, q[1] - v0]; });
      var c = Q.reduce(function (t, q) { return [t[0] + q[0] / Q.length, t[1] + q[1] / Q.length]; }, [0, 0]);
      pieces.push(prisme(parties.length > 1 ? "Plan de travail, partie " + lettre(i) : p.tablette ? "Tablette" : "Plan de travail", mat, pts, e,
        [d[0] * u0 + nn[0] * v0, d[1] * u0 + nn[1] * v0, 0], [d[0], d[1], 0], [nn[0], nn[1], 0], { cle: "plan" + i, etape: part.joints.length ? 2 : 3, ex: [(c[0] - L / 2) * 0.5, (c[1] - P / 2) * 0.5, 0] }));
    });
    var dos = dosDe(plan), lDos = dos.reduce(function (t, s2) { return t + Math.hypot(s2.b[0] - s2.a[0], s2.b[1] - s2.a[1]); }, 0), tour = perimetre2(plan), nj = part.joints.length;
    if (M.plan === "strat") quinc.push({ nom: "Bande de chant stratifiée assortie au plan", qte: 1, unite: "rouleau", note: "pour les bouts coupés qui restent visibles" });
    if (nj) {
      quinc.push({ nom: "Boulons d'assemblage de plan de travail (tirants)", qte: part.joints.reduce(function (t, l) { return t + Math.max(2, Math.ceil(l / 300)); }, 0), note: "sous le plan, à cheval sur chaque joint" });
      quinc.push({ nom: "Lamelles d'assemblage n° 20 (ou tourillons Ø 8 mm)", qte: part.joints.reduce(function (t, l) { return t + Math.max(2, Math.ceil(l / 200)); }, 0), note: "pour aligner les deux dessus" });
      quinc.push({ nom: M.plan === "bois" ? "Colle à bois (vinylique)" : "Colle-mastic d'étanchéité pour joint de plan de travail", qte: 1, unite: M.plan === "bois" ? "flacon" : "tube" });
    }
    quinc.push({ nom: "Équerres de fixation et vis 4 × " + (e >= 30 ? 30 : 16) + " mm", qte: Math.max(4, Math.ceil(tour / 600)), note: "par-dessous, sans traverser le plan" });
    quinc.push({ nom: "Joint silicone sanitaire (le long des murs)", qte: Math.max(1, Math.ceil(lDos / 8000)), unite: "cartouche" });
    if (M.plan === "bois") quinc.push({ nom: "Huile pour plan de travail (contact alimentaire)", qte: 1, unite: "bidon" });
    var biais = plan.some(function (q, i) { var a = angleCoin(plan, i); return Math.abs(a - 90) > 0.05 && Math.abs(a - 270) > 0.05; });
    var etapes = [
      { titre: "Relever les murs", texte: "Mesure chaque bord du plan le long des murs, puis chaque angle avec une fausse équerre (ou plaque un gabarit en carton contre les murs et relève-le). Reporte ces cotes dans les plans 2D : la forme et les coupes se recalculent." + (biais ? " Un angle n'est pas d'équerre : contrôle-le deux fois, c'est lui qui décide si le plan plaque au mur." : ""), astuce: "Un mur n'est presque jamais droit ni d'équerre. Un gabarit en carton, ajusté sur place, ne se trompe pas.", n: 1, sansImage: true },
      { titre: "Tracer et couper", texte: "Trace chaque partie d'après son dessin (longueur de chaque bord, angle de chaque coin). Coupe à la scie circulaire sur rail, lame fine, en soutenant la chute. " + (M.plan === "strat" ? "Face décor dessous avec une scie circulaire : la lame éclate en sortant." : "Coupe dans le sens du fil quand c'est possible."), astuce: "Fais un essai sur une chute : l'éclat se voit tout de suite.", n: 1, sansImage: true }
    ];
    if (nj) etapes.push({ titre: "Assembler les parties", texte: "Présente les parties à sec. Fraise sous le plan les logements des boulons d'assemblage, à cheval sur le joint. Pose les lamelles, encolle le chant, serre les boulons en gardant les deux dessus au même niveau.", astuce: "Essuie tout de suite ce qui déborde du joint.", n: 2 });
    etapes.push({ titre: "Poser et fixer", texte: "Pose le plan sur ses appuis, vérifie le niveau dans les deux sens. Visse par-dessous dans les traverses des meubles ou sur les équerres, avec des vis plus courtes que l'épaisseur du plan. Termine par un joint silicone le long des murs.", n: 3 });
    if (M.plan === "bois") etapes.push({ titre: "Protéger le bois", texte: "Ponce au grain 120 puis 180, dépoussière, passe deux à trois couches d'huile pour plan de travail, dessus, dessous et chants.", n: 4 });
    return {
      pieces: pieces, quinc: quinc, etapes: etapes, alertes: alertes, dims: [L, P, e], contourPlan: plan,
      outils: ["Mètre ruban", "Fausse équerre", "Équerre", "Crayon", "Scie circulaire et rail de guidage", "Serre-joints", "Perceuse-visseuse", "Niveau à bulle"].concat(nj ? ["Défonceuse ou fraise pour boulons d'assemblage", "Lamelleuse (ou gabarit de tourillonnage)"] : []).concat(["Pistolet à cartouche", "Cale à poncer", "Lunettes", "Masque FFP2"]),
      securite: "Lunettes et casque à la scie, masque pour le ponçage. Un plan de travail est lourd : porte-le à deux, et soutiens la chute pendant la coupe.",
      controle: "Le plan plaque aux murs sans jour, il est de niveau dans les deux sens" + (nj ? ", le joint ne s'accroche pas sous l'ongle" : "") + ".",
      temps: 90 + parties.length * 40 + nj * 60
    };
  }

  var GENERATEURS = { dessin: genDessin, plateau: genPlateau, meuble: genMeuble, table: genTable, bac: genBac, abri: genAbri, poulailler: genPoulailler, carport: genCarport };

  // Les réglages proposés pour chaque générateur. Longueurs en mm, affichées en cm.
  var PANNEAUX = ["mela18", "mela_noir", "mela_chene", "cp18", "bouleau18", "mdf18", "pin18", "chene18", "noyer18"];
  var PLANS = ["pdt38", "pdt_chene26", "pdt_chene38", "pdt_hetre26", "cp18", "bouleau18", "mdf18", "pin18", "chene18"];
  // Teintes proposées pour une pièce peinte (MDF) ou pour changer l'aspect d'une pièce.
  var TEINTES = [["#F4F2EC", "Blanc cassé"], ["#D9D6CE", "Gris clair"], ["#7C8B7A", "Vert sauge"], ["#5F7591", "Bleu ardoise"], ["#C47A4E", "Terracotta"], ["#2B2C30", "Noir"]];
  // Le panneau de fond. En 3 mm, les grandes surfaces n'ont que du blanc, du brun brut et du contreplaqué : les autres couleurs se peignent.
  var FONDS = [["", "Blanc"], ["meuble", "Comme le meuble"], ["cp3", "Bois clair, contreplaqué"], ["hdf_brun", "Brun, brut"]];
  // « Comme le meuble » : [matière du fond, teinte].
  var FOND_DE = { mela18: ["hdf3"], mela_noir: ["hdf3", "#2B2C30"], mela_chene: ["cp3", "#C9A57A"], mdf18: ["hdf_brun"], chene18: ["cp3", "#B98B5E"], noyer18: ["cp3", "#6F4A33"] };
  function fondDe(p) {
    var f = p.fondMat === "meuble" ? FOND_DE[p.mat] || ["cp3"] : [MAT[p.fondMat] && MAT[p.fondMat].ep === 3 ? p.fondMat : "hdf3"];
    return { mat: f[0], teinte: /^#[0-9a-f]{6}$/i.test(p.fondTeinte || "") ? p.fondTeinte : f[1] || "" };
  }
  function avecFond(p) { return p.fond === "hdf"; }
  // La peinture ou la teinte à bois des pièces qu'on n'achète pas dans leur couleur.
  function acheterCouleurs(R) {
    var par = {};
    R.pieces.forEach(function (q) {
      if (!q.teinte || MAT[q.mat].type !== "panneau") return;
      var b = q.mat === "cp3" && !TEINTES.some(function (t) { return t[0] === q.teinte; }), c = b ? "bois" : q.teinte, x = par[c] = par[c] || { s: 0, noms: [], bois: b }, n = q.nom.toLowerCase().replace(/ de tiroir$/, "");
      x.s += Math.abs(aire2(q.pts)) / 1e6 * (q.nom === "Fond" ? 1 : 2); if (x.noms.indexOf(n) < 0) x.noms.push(n);
    });
    Object.keys(par).forEach(function (c) {
      var x = par[c], t = TEINTES.filter(function (z) { return z[0] === c; })[0], l = Math.max(0.5, Math.ceil(x.s * 2 / 10 * 2) / 2);
      R.quinc.push({ nom: x.bois ? "Teinte à bois, ton du meuble" : "Peinture multi-supports" + (t ? ", " + t[1].toLowerCase() : ""), qte: l, unite: "L", note: "deux couches, pièces démontées : " + x.noms.join(", ") });
    });
  }
  var CHAMPS = {
    dessin: [
      { k: "L", nom: "Largeur", cm: true, min: 200, max: 2500 }, { k: "H", nom: "Hauteur", cm: true, min: 150, max: 2500 }, { k: "P", nom: "Profondeur", cm: true, min: 100, max: 2500 },
      { k: "mat", nom: "Panneau", choix: PANNEAUX },
      { k: "fond", nom: "Fond", choix: [["hdf", "Panneau de fond 3 mm"], ["aucun", "Sans fond"]] },
      { k: "fondMat", nom: "Couleur du fond", choix: FONDS, si: avecFond }, { k: "fondTeinte", nom: "Fond peint en", teinte: true, si: avecFond },
      { k: "pose", nom: "Pose", choix: [["sol", "Au sol"], ["mur", "Fixé au mur, suspendu"]] },
      { k: "reglables", nom: "Étagères réglables (taquets)", oui: true },
      { k: "aile", nom: "L'aile s'ouvre", choix: [["interieur", "Vers l'intérieur"], ["devant", "Par le bout"]], defaut: "devant", projet: true, si: function (pr) { return !!ailesDe(pr).length; } },
      { k: "renfort", nom: "Renfort sous l'étagère du coin", oui: true, projet: true, si: function (pr) { return pr.params.aile === "interieur" && !!ailesDe(pr).length && (pr.params.renfort || (pr.dessin.segments || []).some(function (s) { return Math.abs(s.a[0] - s.b[0]) * pr.params.L > 300; })); } },
      { k: "joues", nom: "Panneau de fermeture au décrochement", oui: true, projet: true, si: function (pr) { return decroche(pr) && !(pr.params.aile === "interieur" && ailesDe(pr).length); } }
    ],
    plateau: [
      { k: "L", nom: "Longueur", cm: true, min: 200, max: 4500 }, { k: "P", nom: "Largeur", cm: true, min: 100, max: 3500 },
      { k: "mat", nom: "Panneau", choix: PLANS }
    ],
    meuble: [
      { k: "L", nom: "Largeur", cm: true, min: 300, max: 2500 }, { k: "H", nom: "Hauteur", cm: true, min: 200, max: 2500 }, { k: "P", nom: "Profondeur", cm: true, min: 150, max: 800 },
      { k: "mat", nom: "Panneau", choix: PANNEAUX },
      { k: "fond", nom: "Fond", choix: [["hdf", "Panneau de fond 3 mm"], ["aucun", "Sans fond"]] },
      { k: "fondMat", nom: "Couleur du fond", choix: FONDS, si: avecFond }, { k: "fondTeinte", nom: "Fond peint en", teinte: true, si: avecFond },
      { k: "pose", nom: "Pose", choix: [["sol", "Au sol"], ["mur", "Fixé au mur, suspendu"]] },
      { k: "socle", nom: "Plinthe en bas", cm: true, min: 0, max: 200, si: function (p) { return p.pose !== "mur"; } },
      { k: "reglables", nom: "Étagères réglables (taquets)", oui: true },
      { k: "renfort", nom: "Renfort collé sous les étagères", oui: true }
    ],
    table: [
      { k: "L", nom: "Longueur", cm: true, min: 400, max: 2500 }, { k: "P", nom: "Largeur", cm: true, min: 250, max: 1200 }, { k: "H", nom: "Hauteur", cm: true, min: 250, max: 1100 },
      { k: "plateau", nom: "Plateau", choix: PANNEAUX }, { k: "double", nom: "Plateau double épaisseur", oui: true },
      { k: "pied", nom: "Pieds", choix: [["sap45", "Carrelet 45 × 45"], ["sap70", "Carrelet 70 × 70"]] },
      { k: "tablette", nom: "Tablette basse", oui: true },
      { k: "renfort", nom: "Traverses longues doublées", oui: true }
    ],
    bac: [
      { k: "L", nom: "Longueur", cm: true, min: 400, max: 3000 }, { k: "l", nom: "Largeur", cm: true, min: 300, max: 1500 }, { k: "H", nom: "Hauteur", cm: true, min: 145, max: 1000, note: "arrondie au rang de planches" },
      { k: "ajoure", nom: "Planches espacées de 2 cm (composteur)", oui: true }, { k: "geotextile", nom: "Feutre géotextile à l'intérieur", oui: true },
      { k: "renfort", nom: "Un pied de plus au milieu", oui: true }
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
      params: { L: 5000, l: 3000, H: 2100, pente: 8, couverture: "bac" } }
  };

  // ------------------------------------------------------------ calcul complet d'un projet
  // Des pièces retirées à la main emportent leur quincaillerie, leurs perçages et les étapes qui n'ont plus d'objet.
  function retirer(R, ret) {
    var partie = {}, avant = {}, entier = R.pieces;
    R.pieces.forEach(function (q) { avant[q.etape] = 1; if (ret[q.cle] && ret[q.cle].suppr) partie[q.cle] = q; });
    if (!Object.keys(partie).length) return;
    R.pieces = R.pieces.filter(function (q) { return !partie[q.cle] && !(q.avec && partie[q.avec]); });
    function oter(nom, n) { R.quinc.forEach(function (x) { if (nom.test ? nom.test(x.nom) : x.nom === nom) x.qte -= n; }); }
    (R.tiroirs || []).forEach(function (t) {
      var reste = R.pieces.filter(function (q) { return q.groupe === t[0]; });
      if (!reste.some(function (q) { return q.nom === "Côté de tiroir"; })) { oter("Coulisses de tiroir à billes " + t[1] + " mm (paire)", 1); oter(/^(Vis à bois 4 × 50|Cache-vis)/, 8); }
      var po = entier.filter(function (q) { return q.groupe === t[0] && q.nom === "Poignée"; })[0];
      if (po ? !reste.some(function (q) { return q.nom === "Poignée"; }) : t[2] === "poussoir" && !reste.some(function (q) { return q.nom === "Façade de tiroir"; })) oter(POIGNEES_TIROIR[po ? po.forme.sorte : "poussoir"].nom, 1);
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
  // Le bois massif plie quinze à trente fois plus en travers de son fil. Une planche à plat plus profonde que large se coupe donc avec le
  // fil d'un montant à l'autre, et non dans sa longueur, tant que la largeur du panneau le permet (1.75).
  // « Le dessus et le dessous en L se font chacun en deux planches… » : rien d'anormal, mais on dit pourquoi et ce qui les tient.
  function direPartage(l, M) {
    if (!l.length) return []; var noms = ["Dessous", "Dessus", "Étagère"].filter(function (n) { return l.some(function (x) { return x.nom.indexOf(n) === 0; }); }).map(function (n) { return n === "Étagère" ? "l'étagère" : "le " + n.toLowerCase(); });
    var s = noms.length > 1 ? noms.slice(0, -1).join(", ") + " et " + noms[noms.length - 1] : noms[0], g = l[0]; s = s.charAt(0).toUpperCase() + s.slice(1);
    var u = g.n > 1;
    return [s + " en " + (u ? "U" : "L") + " se " + (noms.length > 1 ? "font chacun" : "fait") + " en " + (u ? "trois" : "deux") + " planches : en " + M.court.replace(/ \d+ mm$/, "").toLowerCase() + ", aucun panneau ne fait " + cm(g.l) + " sur " + cm(g.d) + ". Un renfort vissé à plat tient " + (u ? "chaque" : "le") + " raccord, sans séparation au coin."];
  }
  function filEnLargeur(q, format) {
    var M = MAT[q.mat]; if (!M || M.type !== "panneau" || M.rot || !/massif/.test(M.nom) || !/^(Étagère|Dessus|Dessous)/.test(q.nom)) return false;
    var B = boiteEnglobante([q]), x = B[1][0] - B[0][0], y = B[1][1] - B[0][1];
    return B[1][2] - B[0][2] < M.ep + 2 && x < y - 5 && y <= largeurMax(M) && !(format && (Math.min(format[0], format[1]) < y || Math.max(format[0], format[1]) < x));
  }
  // Les pièces qui tiennent dans les chutes notées dans l'appli (Restes.kt) : une pièce par chute, la plus grande d'abord,
  // dans la plus petite chute qui suffit. Rend [{ g : le groupe de pièces, r : la chute, q : combien }]. La liste reçue n'est pas modifiée.
  function dansLesChutes(debit, chutes) {
    var marge = 4, trouve = [], l = chutes.map(function (r) { return { r: r, n: r.n }; });
    l.sort(function (a, b) { return a.r.l * (a.r.w || 1) - b.r.l * (b.r.w || 1); });
    debit.filter(function (g) { return !g.biais && (MAT[g.mat].type === "panneau" || MAT[g.mat].type === "barre"); }).sort(function (a, b) { return b.cotes[0] - a.cotes[0]; }).forEach(function (g) {
      var M = MAT[g.mat], c = g.fil ? [g.cotes[1], g.cotes[0]] : g.cotes, pris = [];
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
  // Une planche en L faite de deux parties se colore et se retire d'un bloc, avec son renfort ; le tasseau part avec son étagère.
  function suivreEnsemble(R, ret) {
    var n = null;
    R.pieces.forEach(function (q) {
      var r = ret[q.cle]; if (!r) return; var l = Array.isArray(q.avec) ? q.avec : []; if (r.suppr) l = l.concat(R.pieces.filter(function (x) { return x.visse === q.cle; }).map(function (x) { return x.cle; }));
      l.forEach(function (c) { var d = {}; ["mat", "teinte", "suppr"].forEach(function (k) { if (r[k]) d[k] = r[k]; }); n = n || Object.assign({}, ret); n[c] = Object.assign(d, ret[c]); });
    });
    return n || ret;
  }
  // chutes : les restes à utiliser ; leurs pièces ne sont ni achetées, ni dans le plan de découpe (R.chutes, g.pris). Sans elles, tout est compté en neuf.
  function calculer(pr, chutes) {
    if (!numerotes(pr).every(function (x) { return x[0].id; })) pr = identifier(copie(pr));
    var R = GENERATEURS[pr.gen](pr);
    R.params = pr.params; R.gen = pr.gen; R.modele = pr.modele || null;
    var ret = pr.retouches || {}, cles = clesDe(R.pieces);
    R.pieces.forEach(function (q, i) { q.cle = cles[i][1]; });
    if (R.pieces.some(function (q) { return q.nom === "Fond"; })) { var cf = fondDe(pr.params); R.pieces.forEach(function (q) { if (q.nom === "Fond") { q.mat = cf.mat; if (cf.teinte) q.teinte = cf.teinte; } }); }
    ret = suivreEnsemble(R, ret); retirer(R, ret);
    // « C'est réussi si » ne parle de portes (étape 5) ou de tiroirs (étape 4) que si le meuble en a encore.
    if (Array.isArray(R.controle)) R.controle = R.controle.filter(function (c) { return !c.n || R.pieces.some(function (q) { return q.etape === c.n; }); }).map(function (c) { return c.t || c; }).join(", ") + ".";
    R.pieces.forEach(function (q) { if (ret[q.cle]) retoucher(q, ret[q.cle]); });
    R.pieces.forEach(function (q) { if (q.tout && [q.cle].concat(q.avec).some(function (c) { var r = ret[c]; return !R.pieces.some(function (x) { return x.cle === c; }) || r && (r.long || r.larg || r.a1 || r.a2 || r.dx || r.dy || r.dz); })) delete q.tout; });   // ses parties ne se suivent plus : chacune compte seule
    acheterCouleurs(R);
    R.alertes = R.alertes.filter(function (a, i) { return R.alertes.indexOf(a) === i; });
    // Repères : une lettre par pièce identique (même matériau, mêmes cotes, même forme).
    var groupes = [], parCle = {};
    R.pieces.forEach(function (q) {
      var M = MAT[q.mat]; if (M.type === "beton" || M.type === "quinc") return;
      q.fil = filEnLargeur(q, ((pr.decoupe || {})[q.mat] || {}).f);
      var c = cotes(q), cle = q.mat + "|" + c.join("x") + "|" + (q.fil ? "fil|" : "") + (q.biais ? q.pts.map(function (z) { return Math.round(z[0]) + "," + Math.round(z[1]); }).join(";") : "");
      var g = parCle[cle];
      if (!g) { g = parCle[cle] = { rep: lettre(groupes.length), noms: [], qte: 0, cotes: c, fil: q.fil, mat: q.mat, biais: q.biais, angles: q.biais ? anglesBouts(q) : null, chant: 0, pieces: [] }; groupes.push(g); }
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
    var larges = [];
    // Les matières du même genre où cette pièce se trouve d'un seul tenant, en rayon.
    function autresMatieres(g, k) {
      var M = MAT[k], it = { w: g.cotes[0], h: g.cotes[1] }, l = M.ep < 10 ? [] : (M.plan ? PLANS : PANNEAUX).filter(function (x) { return x !== k && formatsDe(MAT[x]).some(function (f) { return tientDans(f, it, MAT[x].rot); }); });
      return l.length ? "D'un seul tenant, elle existe en " + l.slice(0, 3).map(function (x) { return MAT[x].court.toLowerCase(); }).join(", ") + "." : "";
    }
    function tropGrandePour(g, k) {
      var M = MAT[k], F = formatsDe(M).length ? formatsDe(M) : M.formats, plus = F.slice().sort(function (a, b) { return b.L * b.l - a.L * a.l; })[0], autre = autresMatieres(g, k);
      return "aucun panneau de " + M.court.toLowerCase() + " vendu en grande surface de bricolage ne la contient (au plus " + nomFormat(plus) + (M.rot ? "" : ", dans le sens du bois") + "). " +
        (M.ep < 10 ? "Réduis cette cote, ou fais le meuble sans fond." : autre ? autre + " Ou réduis cette cote." : "Réduis cette cote, ou fais deux meubles posés l'un sur l'autre ou côte à côte.");
    }
    var parMat = {};
    groupes.forEach(function (g) { if (neuves(g)) (parMat[g.mat] = parMat[g.mat] || []).push(g); });
    Object.keys(parMat).forEach(function (k) {
      var M = MAT[k], gs = parMat[k];
      if (M.type === "panneau") {
        var items = []; gs.forEach(function (g) { for (var i = 0; i < neuves(g); i++) items.push({ w: g.cotes[g.fil ? 1 : 0], h: g.cotes[g.fil ? 0 : 1], rep: g.rep }); });
        var c = decouper(items, M, (pr.decoupe || {})[k]), nomsDe = function (rep) { var g = gs.filter(function (x) { return x.rep === rep; })[0]; return g ? g.noms.join(", ") : ""; };
        gs.forEach(function (g) {
          if (c.tropGrand.indexOf(g.rep) >= 0) R.bloquants.push("La pièce " + g.rep + " (" + g.noms.join(", ") + ") mesure " + taille(g) + " : " + tropGrandePour(g, k));
          if (c.commande.indexOf(g.rep) >= 0) R.alertes.push("La pièce " + g.rep + " (" + g.noms.join(", ") + ") mesure " + taille(g) + " : en " + M.court.toLowerCase() + ", ce format se commande en négoce, pas dans une grande surface de bricolage. " + autresMatieres(g, k));
        });
        c.collees.forEach(function (x) {
          var g = gs.filter(function (q) { return q.rep === x.rep; })[0], nb = neuves(g), fond = M.ep < 10; g.collee = x.n;
          R.alertes.push("La pièce " + x.rep + " (" + nomsDe(x.rep) + ") mesure " + taille(g) + ", plus grande que les panneaux du rayon : " + (fond ? "elle se pose en " + x.n + " plaques, le joint sur une étagère ou une séparation." : "elle se fait en " + x.n + " bandes collées et tourillonnées bord à bord" + (/^mela/.test(k) ? " (le joint reste visible). " : ". ") + autresMatieres(g, k)));
          if (fond) return;
          R.quinc.push({ nom: "Tourillons hêtre Ø 8 × 40 mm", qte: nb * (x.n - 1) * (Math.ceil(x.long / 200) + 1), note: "pour coller les pièces larges" });
          larges.push(x);
        });
        // Les achats : une ligne par format.
        var parFormat = {}, ordreF = [];
        c.feuilles.forEach(function (F) { if (F.possede) return; var cle = F.L + "x" + F.l; if (!parFormat[cle]) { parFormat[cle] = { F: F, n: 0 }; ordreF.push(cle); } parFormat[cle].n++; budget += F.prix; });
        ordreF.forEach(function (cle) {
          var x = parFormat[cle], F = x.F;
          achats.push({ nom: M.nom, qte: x.n, unite: "panneau", note: nomFormat(F) + (F.mot ? ", " + F.mot : "") + (F.niveau === 3 ? ", à commander en négoce" : F.niveau === 2 ? ", pas dans tous les magasins" : F.niveau === 0 && !F.prix ? ", ton format" : "") + (F.mx ? "" : ", bords d'usine gardés : une pièce prend toute la longueur"), famille: "Panneaux" });
        });
        plans.push({ mat: k, feuilles: c.feuilles, marge: 0, M: M, variantes: c.variantes, v: c.v, collees: c.collees, perso: c.perso || null });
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
        gs.forEach(function (g) { var lv = longueurVendue(M, g.cotes[0]); parLong[lv] = (parLong[lv] || 0) + g.qte; budget += g.qte * lv * M.utile / 1e6 * M.prixM2; });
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
    if (larges.length) {
      if (!R.quinc.some(function (q) { return /^Colle à bois/.test(q.nom); })) R.quinc.push({ nom: "Colle à bois (vinylique)", qte: 1, unite: "flacon" });
      if (R.outils.indexOf("Gabarit de tourillonnage") < 0) R.outils = R.outils.concat(["Gabarit de tourillonnage"]);
      R.etapes = [{ titre: "Coller les pièces larges", sansImage: true, n: 1, texte: "Les pièces " + larges.map(function (x) { return x.rep; }).join(", ") + " sont plus larges que les panneaux vendus : elles se font en bandes. Coupe les bandes, perce un tourillon tous les 20 cm sur les chants à réunir, encolle, serre avec trois serre-joints et laisse sécher une nuit. Coupe ensuite la pièce à sa cote.", astuce: "Alterne les serre-joints dessus et dessous : le panneau reste plat." }].concat(R.etapes);
    }
    // Deux fois le même article (les tourillons d'un assemblage et ceux d'un collage) : une seule ligne.
    R.quinc = R.quinc.filter(function (q, i) { var d = R.quinc.filter(function (x, j) { return j < i && x.nom === q.nom && /^Tourillons/.test(q.nom); })[0]; if (d) { d.qte += q.qte; d.note = d.note ? d.note + ", et " + (q.note || "") : q.note; } return !d; });
    R.quinc.forEach(function (q) { achats.push({ nom: q.nom, qte: q.qte, unite: q.unite, note: q.note, famille: "Quincaillerie et finition" }); });
    // Le budget ne compte que ce qui a un prix indicatif (panneaux, bois, couverture) : pas la quincaillerie.
    R.alertes = R.bloquants.concat(R.alertes);
    R.achats = achats; R.plans = plans; R.budget = budget;
    return R;
  }

  // La longueur de tôle ou de plaque à acheter pour en couvrir une : la plus courte vendue qui suffit.
  function longueurVendue(M, l) { var x = M.longueurs.filter(function (v) { return v >= l - 1; })[0]; return x || Math.ceil(l / 100) * 100; }
  // ------------------------------------------------------------ plan de découpe
  // Un panneau acheté se découpe en bandes, de bout en bout, puis chaque bande en pièces : des coupes droites, faciles à la scie
  // ou au comptoir du magasin. Trait de scie : 4 mm. Un grand panneau perd 5 mm au bord pour être dressé ; une tablette
  // (62 cm ou moins) sort de l'usine avec ses deux grands bords droits. Une pièce qui n'est pas un rectangle réserve celui qui l'entoure.
  var TRAIT_SCIE = 4;
  // Une pièce du plan de découpe qui n'est pas un rectangle : son contour dans le rectangle qui lui est réservé, en millimètres,
  // depuis le coin en haut à gauche (y vers le bas). null : c'est un rectangle, ou un morceau d'une pièce en plusieurs plaques.
  function formeDansPlan(R, q) {
    var g = R.debit.filter(function (x) { return x.rep === q.rep && x.biais && x.pieces[0]; })[0]; if (!g) return null;
    var c = cadrer(g.pieces[0].pts), w = c.dims[0], h = c.dims[1], ici = function (a, b) { return Math.abs(a - q.w) < 3 && Math.abs(b - q.h) < 3; };
    if (ici(w, h)) return c.pts.map(function (p) { return [p[0] * q.w, (1 - p[1]) * q.h]; });
    return ici(h, w) ? c.pts.map(function (p) { return [p[1] * q.w, p[0] * q.h]; }) : null;   // couchée d'un quart de tour, sans la retourner
  }
  function nomFormat(f) { return fmt(f.L / 10) + " × " + fmt(f.l / 10) + " cm"; }
  // Les formats proposés d'office : ceux du rayon. Tous : avec ceux du négoce.
  function formatsDe(M, tous) { return M.formats.filter(function (f) { return tous || f.niveau < 3; }); }
  // La plus grande largeur vendue en rayon (pour partager un plan de travail en L).
  function largeurMax(M) { return Math.max.apply(null, (formatsDe(M).length ? formatsDe(M) : M.formats).map(function (f) { return f.l; })); }
  function tientDans(f, it, rot) { return it.w <= f.L && it.h <= f.l || rot && it.h <= f.L && it.w <= f.l; }
  function ouvrirFeuille(f, it, rot) {
    var my = f.l <= 650 ? 0 : 5, mx = 5, w = it.w, h = it.h;
    if (!(w <= f.L && h <= f.l) || rot && h > w && h <= f.L && w <= f.l) { var t = w; w = h; h = t; }
    if (w > f.L - 2 * mx) mx = 0; if (h > f.l - 2 * my) my = 0;
    return { L: f.L, l: f.l, prix: f.possede ? 0 : f.prix, niveau: f.niveau, mot: f.mot || "", possede: !!f.possede, mx: mx, my: my, bandes: [], pieces: [], y: 0 };
  }
  // Pose une pièce dans une feuille : dans la bande qui perd le moins, sinon dans une nouvelle bande.
  function poserPiece(F, it, rot) {
    var SL = F.L - 2 * F.mx, Sl = F.l - 2 * F.my, sens = [[it.w, it.h]], mieux = null; if (rot && it.w !== it.h) sens.push([it.h, it.w]);
    F.bandes.forEach(function (B) { sens.forEach(function (s) { if (s[1] <= B.h && B.x + s[0] <= SL && (!mieux || B.h - s[1] < mieux.p)) mieux = { p: B.h - s[1], B: B, s: s }; }); });
    if (!mieux) {
      sens.sort(function (a, b) { return b[0] - a[0]; });
      sens.forEach(function (s) { if (!mieux && s[0] <= SL && F.y + s[1] <= Sl) mieux = { s: s }; });
      if (!mieux) return false;
      mieux.B = { y: F.y, h: mieux.s[1], x: 0 }; F.bandes.push(mieux.B); F.y += mieux.s[1] + TRAIT_SCIE;
    }
    F.pieces.push({ x: mieux.B.x, y: mieux.B.y, w: mieux.s[0], h: mieux.s[1], rep: it.rep }); mieux.B.x += mieux.s[0] + TRAIT_SCIE;
    return true;
  }
  function toutDans(f, items, rot) { var F = ouvrirFeuille(f, items[0], rot); return items.every(function (it) { return poserPiece(F, it, rot); }) ? F : null; }
  function piecesDe(F) { return F.pieces.map(function (p) { return { w: p.w, h: p.h, rep: p.rep }; }).sort(function (a, b) { return b.h - a.h || b.w - a.w; }); }
  function sommePrix(l) { return l.reduce(function (t, F) { return t + F.prix; }, 0); }
  function mesurer(l) {
    var a = 0, p = 0; l.forEach(function (F) { a += F.L * F.l; F.pieces.forEach(function (q) { p += q.w * q.h; }); });
    return { prix: sommePrix(l), n: l.length, chute: a ? 1 - p / a : 0, perdu: a - p, Lmax: Math.max.apply(null, l.map(function (F) { return F.L; })), lmax: Math.max.apply(null, l.map(function (F) { return F.l; })) };
  }
  // reglage : { v: la variante choisie } ou { f: [L, l], n: combien j'en ai déjà } (un format à soi, ou un panneau qu'on possède).
  // Rend { feuilles, tropGrand (repères), collees: [{ rep, n, l }] (pièces plus larges que tout ce qui se vend : en bandes collées),
  // commande (repères qui demandent un format de négoce), variantes: [{ v, nom, mesure, feuilles }], v }.
  var VARIANTES = [["conseille", "Conseillé"], ["eco", "Le moins cher"], ["chutes", "Le moins de chutes"], ["transport", "Facile à transporter"]];
  // Le même calcul revient souvent (film, aperçu, essais de charge) : les derniers résultats sont gardés.
  var dejaDecoupe = {}, nDecoupe = 0;
  function decouper(items, M, reglage) {
    var cle = M.court + JSON.stringify([items, reglage || 0]); if (dejaDecoupe[cle]) return dejaDecoupe[cle];
    if (++nDecoupe > 60) { dejaDecoupe = {}; nDecoupe = 1; }
    return dejaDecoupe[cle] = decouperNeuf(items, M, reglage);
  }
  function decouperNeuf(items, M, reglage) {
    reglage = reglage || {}; var rot = !!M.rot, tropGrand = [], collees = [], commande = [], moi = null;
    var F0 = formatsDe(M);
    if (reglage.f) { moi = { L: Math.max(reglage.f[0], reglage.f[1]), l: Math.min(reglage.f[0], reglage.f[1]), prix: 0, niveau: 0, perso: true }; M.formats.forEach(function (f) { if (f.L === moi.L && f.l === moi.l) { moi.prix = f.prix; moi.perso = false; moi.niveau = f.niveau; } }); }
    var offre = moi && !(reglage.n > 0) ? [moi] : F0, l = [];
    items.forEach(function (it) {
      var ou = offre.concat(moi && offre[0] !== moi ? [moi] : []);
      if (ou.some(function (f) { return tientDans(f, it, rot); })) { l.push(it); return; }
      if (offre !== F0 && F0.some(function (f) { return tientDans(f, it, rot); })) { l.push(it); return; }
      // Trop large pour le rayon : des bandes collées bord à bord, sauf pour un plan de travail (partagé autrement).
      var lg = Math.max(it.w, it.h), la = Math.min(it.w, it.h), large = 0;
      F0.forEach(function (f) { if (lg <= f.L) large = Math.max(large, f.l); });
      var nb = large ? Math.ceil(la / large) : 9;
      if (M.ep < 10 && !large && F0.length) {   // un fond plus long que la plaque : deux plaques l'une au-dessus de l'autre
        var np = Math.ceil(lg / F0[0].L); collees.push({ rep: it.rep, n: np, l: lg / np, long: la });
        for (var kp = 1; kp <= np; kp++) l.push({ w: Math.max(la, Math.round(lg / np)), h: Math.min(la, Math.round(lg / np)), rep: it.rep + kp });
        return;
      }
      if (!M.plan && nb <= 3) {
        if (!collees.some(function (c) { return c.rep === it.rep; })) collees.push({ rep: it.rep, n: nb, l: la / nb, long: lg });
        for (var k = 1; k <= nb; k++) l.push({ w: lg, h: Math.round(la / nb), rep: it.rep + k });
        return;
      }
      if (M.formats.some(function (f) { return tientDans(f, it, rot); })) { if (commande.indexOf(it.rep) < 0) commande.push(it.rep); l.push(it); return; }
      if (tropGrand.indexOf(it.rep) < 0) tropGrand.push(it.rep);
    });
    if (commande.length) F0 = M.formats.slice();
    var vides = { feuilles: [], tropGrand: tropGrand, collees: collees, commande: commande, variantes: [], v: "conseille" };
    if (!l.length) return vides;
    // Une façon de remplir : l'ordre des pièces, et les formats à ouvrir de préférence.
    function remplir(ordre, prefere, dispo) {
      var fs = [], reste = l.slice().sort(ordre);
      if (moi && reglage.n > 0) for (var i = 0; i < Math.min(reglage.n, 40); i++) { var it0 = reste.filter(function (it) { return tientDans(moi, it, rot); })[0]; if (!it0) break; var P = ouvrirFeuille({ L: moi.L, l: moi.l, prix: 0, niveau: moi.niveau, possede: true }, it0, rot); reste = reste.filter(function (it) { return !poserPiece(P, it, rot); }); if (P.pieces.length) fs.push(P); }
      reste.forEach(function (it) {
        var chezMoi = moi && !(reglage.n > 0) && tientDans(moi, it, rot);   // un format imposé garde ses pièces
        for (var i = 0; i < fs.length; i++) if (!fs[i].possede && (!chezMoi || fs[i].L === moi.L && fs[i].l === moi.l) && poserPiece(fs[i], it, rot)) return;
        var f = prefere(it, dispo) || prefere(it, F0) || F0.filter(function (f) { return tientDans(f, it, rot); })[0]; if (!f) return;
        var F = ouvrirFeuille(f, it, rot); poserPiece(F, it, rot); fs.push(F);
      });
      return fs;
    }
    // Chaque feuille dans le format le moins cher qui contient ses pièces ; deux feuilles en une quand c'est moins cher.
    function reduire(fs, dispo) {
      fs = fs.map(function (F) { if (F.possede) return F; var ps = piecesDe(F), m = F; dispo.forEach(function (f) { if (f.prix < m.prix - 0.01) { var G = toutDans(f, ps, rot); if (G) m = G; } }); return m; });
      for (var i = 0; i < fs.length; i++) for (var j = i + 1; j < fs.length; j++) {
        if (fs[i].possede || fs[j].possede) continue;
        var ps = piecesDe(fs[i]).concat(piecesDe(fs[j])).sort(function (a, b) { return b.h - a.h || b.w - a.w; }), m = null;
        dispo.forEach(function (f) { if (f.prix < fs[i].prix + fs[j].prix - 0.01 && (!m || f.prix < m.prix)) { var G = toutDans(f, ps, rot); if (G) m = G; } });
        if (m) { fs[i] = m; fs.splice(j, 1); j = i; }
      }
      return fs;
    }
    var parHauteur = function (a, b) { return b.h - a.h || b.w - a.w; }, parLongueur = function (a, b) { return b.w - a.w || b.h - a.h; }, plans = [];
    function essayer(dispo) {
      if (!dispo.length) return;
      var pref = dispo.map(function (f) { return function (it) { return tientDans(f, it, rot) ? f : null; }; });
      // Au plus juste : le format qui perd le moins de largeur, puis le moins cher.
      pref.push(function (it, d) { return d.filter(function (f) { return tientDans(f, it, rot); }).sort(function (a, b) { return a.prix - b.prix || a.l - b.l; })[0]; });
      pref.push(function (it, d) { return d.filter(function (f) { return tientDans(f, it, rot); }).sort(function (a, b) { return a.prix / (a.L * a.l) - b.prix / (b.L * b.l); })[0]; });
      pref.forEach(function (p) { [parHauteur, parLongueur].forEach(function (o) { var fs = remplir(o, p, dispo); plans.push(fs); plans.push(reduire(fs.slice(), dispo)); }); });
    }
    if (moi && !(reglage.n > 0)) {   // un format imposé : tout dedans, et seulement ce qui n'y tient pas dans le rayon
      [parHauteur, parLongueur].forEach(function (o) { plans.push(remplir(o, function (it, d) { return tientDans(moi, it, rot) ? moi : null; }, F0)); });
    } else { essayer(F0); essayer(F0.filter(function (f) { return f.l <= 650; })); essayer(F0.filter(function (f) { return f.L <= 1300; })); }
    plans = plans.map(function (fs) { return { feuilles: fs, mesure: mesurer(fs) }; });
    function choisir(note) { return plans.slice().sort(function (a, b) { return note(a.mesure, a) - note(b.mesure, b); })[0]; }
    var notes = {
      // Conseillé : le prix, moins les tracas (un panneau de plus à porter, un grand panneau à faire couper au magasin).
      conseille: function (m, p) { return m.prix + 1.5 * m.n + p.feuilles.reduce(function (t, F) { return t + (F.l > 650 ? 6 : 0) + (F.niveau > 1 ? 8 : 0); }, 0) + m.chute * 4; },
      eco: function (m) { return m.prix * 1000 + m.n; },
      chutes: function (m) { return m.perdu / 1000 + m.prix * 0.5; },
      transport: function (m, p) { return p.feuilles.reduce(function (t, F) { return t + Math.max(0, F.L - 1200) / 10 + (F.l > 650 ? 200 : 0); }, 0) + m.prix * 0.3; }
    }, vus = {}, variantes = [];
    VARIANTES.forEach(function (v) {
      var p = choisir(notes[v[0]]), cle = p.feuilles.map(function (F) { return F.L + "x" + F.l; }).sort().join() + Math.round(p.mesure.prix);
      if (vus[cle]) { vus[cle].aussi.push(v[0]); return; }
      variantes.push(vus[cle] = { v: v[0], nom: v[1], mesure: p.mesure, feuilles: p.feuilles, aussi: [] });
    });
    var pris = variantes.filter(function (x) { return x.v === reglage.v || x.aussi.indexOf(reglage.v) >= 0; })[0] || variantes[0];
    pris.feuilles.sort(function (a, b) { return b.L * b.l - a.L * a.l; });
    // Une pièce qui ne tenait que dans les panneaux qu'on possède, quand il n'y en a plus : elle est dite, jamais oubliée.
    var posees = {}; pris.feuilles.forEach(function (F) { F.pieces.forEach(function (q) { posees[q.rep] = (posees[q.rep] || 0) + 1; }); });
    l.forEach(function (it) { if (posees[it.rep]) posees[it.rep]--; else if (tropGrand.indexOf(it.rep) < 0) tropGrand.push(it.rep); });
    return { feuilles: pris.feuilles, tropGrand: tropGrand, collees: collees, commande: commande, variantes: moi && !(reglage.n > 0) ? [] : variantes, v: pris.v, perso: moi };
  }
  // Les barres : la plus longue d'abord, puis on réduit chaque barre à la longueur vendue la plus courte qui suffit.
  function optimiserBarres(items, M) {
    var trait = TRAIT_SCIE, std = M.longueurs.slice().sort(function (a, b) { return a - b; }), max = std[std.length - 1], barres = [];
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

  // L'univers d'un projet : l'endroit où il vit (salon, entrée, atelier, potager…). Ici seulement son nom et les cotes
  // de la pièce ; ce qui la meuble est posé par 3d/moteur/univers.js. gauche, droite, recul : la place laissée autour
  // du meuble (mm) ; pose : hauteur d'un meuble suspendu ; sol, mur : les matières de la pièce.
  var UNIVERS = {
    salon: { gauche: 2300, droite: 1100, teinte: "#D6D1C4" }, tele: { gauche: 2100, droite: 1100, teinte: "#C9D0C8" }, canape: { gauche: 1900, droite: 1500, pose: 1320, teinte: "#D9CEC0" },
    lecture: { gauche: 2200, droite: 1100, teinte: "#CBD0D2" }, salonbas: { gauche: 2100, droite: 1500, recul: 1500, teinte: "#D8D2C6" }, sejour: { teinte: "#D6D1C4" },
    bureau: { gauche: 1900, droite: 1300, recul: 30, teinte: "#D0D5CE" }, entree: { gauche: 1700, droite: 1300, recul: 20, sol: "carrelage", teinte: "#DCD5C8" },
    atelier: { gauche: 2300, droite: 1500, recul: 40, sol: "beton", mur: "brique" },
    potager: { dehors: true }, fondjardin: { dehors: true }, enclos: { dehors: true }, maison: { dehors: true, recul: 120 }, allee: { dehors: true, recul: 600 }
  };
  var UNIVERS_DE = { bibliotheque: "salon", "meuble-bas": "tele", "etagere-murale": "canape", "etagere-echelle": "lecture", "table-basse": "salonbas", bureau: "bureau", banc: "entree", etabli: "atelier",
    "bac-sur-mesure": "potager", composteur: "fondjardin", "abri-buches": "maison", poulailler: "enclos", carport: "allee" };
  function univers(R) {
    var nom = UNIVERS_DE[R.modele] || { bac: "potager", abri: "maison", poulailler: "enclos", carport: "allee", table: "sejour" }[R.gen] || (R.params && R.params.pose === "mur" ? "canape" : "salon");
    var u = { nom: nom }; for (var k in UNIVERS[nom]) u[k] = UNIVERS[nom][k];
    return u;
  }
  function decors(R) {
    var U = univers(R);
    var bb = boiteEnglobante(R.pieces.filter(function (q) { var t = MAT[q.mat].type; return t !== "quinc" && t !== "beton"; }));
    var x0 = bb[0][0], y0 = bb[0][1], x1 = bb[1][0], y1 = bb[1][1], z0 = bb[0][2], z1 = bb[1][2];
    var hasard = (function () { var g = 7; return function () { g = (g * 16807) % 2147483647; return g / 2147483647; }; })();
    function bt(mat, mn, dim, o) { var q = boite("décor", "d_" + mat, mn, dim); for (var k in (o || {})) q[k] = o[k]; return q; }
    var res = [], m = function (v) { return v / 1000; };
    // ---- Une pièce.
    var mural = R.params && R.params.pose === "mur", libre = R.gen === "table";
    var pose = U.dehors ? 900 : U.pose || 900, recul = !U.dehors && U.recul != null ? U.recul : libre ? 700 : 2;
    var zf = mural ? Math.min(z0 - pose, -pose) : Math.min(0, z0), yb = y1 + recul, xr0 = x0 - (!U.dehors && U.gauche || 1700), xr1 = x1 + (!U.dehors && U.droite || 1000), yf = yb - 4000, Hm = Math.max(2700, z1 - zf + 450);
    var P = [], F = { fond: true };
    var dos = { plan: [0, -1, 0, yb / 1000], fond: true }, droit = { plan: [-1, 0, 0, xr1 / 1000], fond: true };
    var xg = xr0 - 2600, ya = yf - 3000;   // le mur du fond file à gauche et la pièce vers l'avant, hors du cadre : la vue large n'en montre pas le bout
    P.push(bt("mur", [xg, yb, zf], [xr1 - xg + 100, 100, Hm], dos));
    P.push(bt("plinthe", [xg, yb - 12, zf], [xr1 - xg, 12, 80], dos));
    // Mur de droite percé d'une fenêtre, avec tableau (épaisseur du mur), appui, cadre à deux vantaux et vitrage.
    var w0 = (yf + yb) / 2 + 250, w1 = w0 + 1200, za = zf + 900, zh = zf + 2150;
    P.push(bt("mur", [xr1, ya - 100, zf], [200, w0 - ya + 100, Hm], droit));
    P.push(bt("mur", [xr1, w1, zf], [200, yb + 100 - w1, Hm], droit));
    P.push(bt("mur", [xr1, w0, zf], [200, w1 - w0, za - zf], droit));
    P.push(bt("mur", [xr1, w0, zh], [200, w1 - w0, zf + Hm - zh], droit));
    P.push(bt("plinthe", [xr1 - 12, ya, zf], [12, yb - ya, 80], droit));
    P.push(bt("appui", [xr1 - 40, w0 - 40, za - 22], [140, w1 - w0 + 80, 22], droit));
    P.push(bt("vitre", [xr1 + 125, w0 + 40, za + 40], [6, w1 - w0 - 80, zh - za - 80], { plan: droit.plan, fond: true, ombre: false }));
    [[w0, za, 55, zh - za], [w1 - 55, za, 55, zh - za], [w0, za, w1 - w0, 55], [w0, zh - 55, w1 - w0, 55], [(w0 + w1) / 2 - 30, za, 60, zh - za]].forEach(function (c) {
      P.push(bt("cadre", [xr1 + 100, c[0], c[1]], [65, c[2], c[3]], droit));
    });
    // La vue du dehors, derrière la vitre (lumineuse, ne porte pas d'ombre).
    P.push(bt("dehors", [xr1 + 900, w0 - 1500, za - 700], [20, w1 - w0 + 3000, Math.min(zh - za + 1300, zf + Hm - 30 - (za - 700))], { plans: [droit.plan, [0, 0, -1, (zf + Hm) / 1000]], fond: true, ombre: false }));
    // Pour les ombres seulement : plafond et mur de devant ; la lumière du soleil n'entre que par la fenêtre.
    P.push(bt("ombre", [xg - 200, ya - 200, zf + Hm], [xr1 - xg + 600, yb - ya + 400, 100], { cache: true, fond: true }));
    P.push(bt("ombre", [xg - 200, ya - 200, zf], [xr1 - xg + 600, 100, Hm], { cache: true, fond: true }));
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
      zone: [[m(xg - 300), m(ya - 300), m(zf - 50)], [m(xr1 + 300), m(yb + 200), m(zf + Hm + 150)]], solZ: m(zf), murY: m(yb),
      univers: U.dehors ? "sejour" : U.nom, sol: !U.dehors && U.sol || "parquet", mur: !U.dehors && U.mur || null, teinte: !U.dehors && U.teinte || null,
      salle: { x0: m(xr0), x1: m(xr1), y0: m(yf), y1: m(yb), z: m(zf), H: m(Hm), fenetre: [m(w0), m(w1), m(za), m(zh)] }, meuble: [[m(x0), m(y0), m(z0)], [m(x1), m(y1), m(z1)]] });
    // ---- Dehors.
    var J = [], g0 = x0 - 9000, g1 = x1 + 9000, h0 = y0 - 9000, h1 = y1 + 9000;
    J.push(bt("herbe1", [g0, h0, -20], [g1 - g0, h1 - h0, 20], F));   // une seule pelouse : le grain de la matière fait les nuances
    if (R.gen === "carport") {   // une allée pavée sous le car-port
      J.push(bt("joint", [x0 - 400, y0 - 2500, 0], [x1 - x0 + 800, y1 - y0 + 2900, 2], F));
      for (var px = x0 - 400; px < x1 + 400; px += 404) for (var py = y0 - 2500; py < y1 + 400; py += 204)
        J.push(bt(hasard() < 0.5 ? "paves1" : "paves2", [px, py, 2], [Math.min(400, x1 + 400 - px), Math.min(200, y1 + 400 - py), 40], F));
    }
    var yc = y1 + (U.dehors && U.recul || 1800), cl = { plan: [0, -1, 0, yc / 1000] };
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
      brume: [14, 40, 0.8], brumeC: [0.86, 0.90, 0.94], degrade: ["to bottom", "#8DB6E2", "#CFE0EE 55%", "#E8EEF2"],
      univers: U.dehors ? U.nom : "jardin", cloture: m(yc), meuble: [[m(x0), m(y0), m(z0)], [m(x1), m(y1), m(z1)]] });
    var exterieur = ["bac", "abri", "poulailler", "carport"].indexOf(R.gen) >= 0;
    return { liste: res, defaut: exterieur ? "jardin" : "piece" };
  }

  // ------------------------------------------------------------ modèle pour la visionneuse 3D (en mètres)
  // Étapes 1 à 7 : le montage ; 99 : fini ; 100 : vue éclatée.
  // opts.decors : avec la pièce et le jardin ; opts.nu : les pièces seules, sans leur double éclaté (le nouvel atelier les écarte lui-même) ; opts.vide : le décor seul.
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
      var me = q.mesh || q.forme && enVraie(q), dd = q.forme ? d : [0, 0, 0];
      if (me) {   // maillage lisse (le décor, les poignées) : positions et normales déjà prêtes (mm)
        for (var i = 0; i < me.p.length; i += 3) {
          var X = (me.p[i] + dd[0]) / 1000, Y = (me.p[i + 1] + dd[1]) / 1000, Z = (me.p[i + 2] + dd[2]) / 1000;
          g.f.push(X, Y, Z); g.lf.push(X, Y, Z);
          g.n.push(Math.round(me.n[i] * 127), Math.round(me.n[i + 1] * 127), Math.round(me.n[i + 2] * 127));
        }
        return;
      }
      var mm = maille(q, d), c = cotes(q);
      // Le fil du bois suit la plus grande dimension de la pièce, sauf une planche à plat plus profonde que large (filEnLargeur).
      var axes = [[q.u, 0], [q.v, 1], [q.w, 2]], ext = [0, 0, 0];
      q.pts.forEach(function (z) { ext[0] = Math.max(ext[0], Math.abs(z[0])); ext[1] = Math.max(ext[1], Math.abs(z[1])); }); ext[2] = q.ep;
      var lon = ext[0] >= ext[1] && ext[0] >= ext[2] ? q.u : ext[1] >= ext[2] ? q.v : q.w; if (q.fil) lon = [q.u, q.v, q.w].sort(function (a, b) { return Math.abs(b[0]) - Math.abs(a[0]); })[0]; var a2 = lon === q.w ? q.u : q.w, a3 = pv(lon, a2);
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
    if (!opts.vide) R.pieces.forEach(function (q, iq) {
      numero = iq;
      var pose = function (d, e, f) { if (q.grille) fils(q, d, e, f); else ajouter(q, d, e, f); };
      pose([0, 0, 0], q.etape, 99);
      if (!opts.nu) pose(q.ex, 100, 100);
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
  // Un fichier abîmé ou fabriqué exprès : une cote démesurée remplirait la mémoire et figerait la page. Les vraies cotes, même un peu
  // hors des limites des réglages (d'anciens projets), ne changent pas.
  function borner(p) {
    var q = p && typeof p === "object" && p.params; if (!q || typeof q !== "object") return p;
    Object.keys(q).forEach(function (k) {
      var f = (CHAMPS[p.gen] || []).filter(function (x) { return x.k === k && x.max; })[0], v = q[k], haut = f ? 3 * f.max : 20000;
      if (f && v != null && typeof v !== "number") q[k] = f.min;
      else if (typeof v === "number" && !(Math.abs(v) <= haut)) q[k] = v < 0 ? (f ? f.min : -haut) : haut;
    });
    return p;
  }
  function charger() {
    var s = "", o = null;
    try { s = (pontAtelier() ? pontAtelier().lire() : localStorage.getItem(CLE)) || ""; } catch (e) { }
    try { o = s ? JSON.parse(s, sansCode) : null; } catch (e) { }
    ILLISIBLE = "";
    if (o && o.projets && typeof o.projets === "object") {
      [o.projets, o.brouillons].forEach(function (l) { if (l && typeof l === "object") Object.keys(l).forEach(function (k) { borner(l[k]); }); });
      return o;
    }
    if (s.trim() && s.trim() !== "null" && !mettreDeCote("atelier", "Tes meubles sur mesure", s, pontAtelier())) ILLISIBLE = s;
    if (s.trim() && s.trim() !== "null" && !dejaDit && document.body) {
      dejaDit = true;
      dialogue("Tes meubles n'ont pas pu être lus", "L'original est gardé : tu peux essayer de le reprendre dans " + (pontAtelier() ? "«\u00a0Confidentialité et données\u00a0»." : "«\u00a0Mon compte\u00a0»."), [{ texte: "Compris", style: "plein" }]);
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
    dialogue("Pas enregistré", "Il n'y a plus assez de place. Tes changements sont encore sur cette page : libère de la place, puis touche de nouveau «\u00a0Enregistrer\u00a0».", [{ texte: "Compris", style: "plein" }]);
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
  function garderMiniature(id, url) { if (url) { var b = charger(); b.miniatures = b.miniatures || {}; b.miniatures[id] = url; enregistrer(b); } }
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
      garderMiniature(t.pr.id, url);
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
  // Le projet demandé par l'adresse d'une page : ?id=<projet> (enregistré), &brouillon=1 (avec ce qui n'est pas encore enregistré),
  // ou ?modele=<modèle> à ses cotes de départ. null s'il n'existe plus.
  function demande(q) {
    var b = charger(), id = q.get("id"), k = q.get("modele"), p; if (k) return MODELES[k] ? depuisModele(k) : null;
    p = id && (q.get("brouillon") && (b.brouillons || {})[id] || b.projets[id]); return p ? copie(p) : null;
  }
  function sortir(versUrl) {
    if (versUrl) { location.href = versUrl; return; }
    var pont = window.AplombAtelier && window.AplombAtelier.retour ? window.AplombAtelier : null;
    if (pont) pont.retour(); else if (history.length > 1) history.back(); else location.href = "atelier.html";
  }

  // Pendant qu'on écrit, la barre des étapes s'efface : le clavier la remonterait par-dessus le texte.
  if (document.addEventListener) ["focusin", "focusout"].forEach(function (n) {
    document.addEventListener(n, function (ev) { var c = ev.target, ecrit = c && (c.tagName === "TEXTAREA" || c.tagName === "INPUT" && !/^(checkbox|radio|range|button|submit|file|color)$/.test(c.type)); if (document.body) document.body.classList.toggle("clavier-ouvert", n === "focusin" && !!ecrit); });
  });
  // Les quatre étapes d'un meuble, les mêmes sur la page de dessin et sur celle du projet (studio.js les branche).
  var ETAPES = [["dessiner", "Dessiner"], ["concevoir", "Ajuster"], ["equiper", "Équiper"], ["construire", "Construire"]];
  function parcours(ici, equipable, dessinable) {
    var l = ETAPES.filter(function (e) { return (e[0] !== "equiper" || equipable !== false) && (e[0] !== "dessiner" || dessinable !== false); });
    return '<div class="onglets-atelier parcours" role="tablist" aria-label="Les étapes du projet">' + l.map(function (e, i) {
      return '<button type="button" role="tab" id="onglet-' + e[0] + '" data-atelier="' + e[0] + '" aria-selected="' + (e[0] === ici) + '"' + (e[0] === ici ? "" : ' tabindex="-1"') + ">" + e[1] + "</button>";
    }).join("") + "</div>";
  }

  window.Atelier = { dUnSeulTenant: dUnSeulTenant, fermerCrans: fermerCrans, accrocherCrans: accrocherCrans,
    parcours: parcours,
    ailesDe: ailesDe, aileAuto: aileAuto,
    MAT: MAT, MODELES: MODELES, CHAMPS: CHAMPS, GENERATEURS: GENERATEURS, socleDe: socleDe,
    calculer: calculer, dansLesChutes: dansLesChutes, limite: limite, reporter: reporter, identifier: identifier, empreinte: empreinte, dessiner: dessiner, modele3D: modele3D, maille: maille, enVraie: enVraie, hauteurPoignee: hauteurPoignee, cases: cases, typeCase: typeCase, libre: libre,
    lireFace: lireFace, lireCote: lireCote, simplifier: simplifier, lireDessin: lireDessin, lireVue: lireVue, PLANS: PLANS,
    formeDansPlan: formeDansPlan, TRAIT_SCIE: TRAIT_SCIE, longueurBord: longueurBord, angleCoin: angleCoin, contourSimple: contourSimple, reglerLongueur: reglerLongueur, reglerAngle: reglerAngle, coinDesMurs: coinDesMurs, planEnL: planEnL, cadrer: cadrer,
    nettoyer: nettoyer, aire2: aire2, partagerPlan: partagerPlan, axesPiece: axesPiece, anglesBouts: anglesBouts, cotes: cotes,
    PANNEAUX: PANNEAUX, TEINTES: TEINTES, FONDS: FONDS, fondDe: fondDe, boiteEnglobante: boiteEnglobante, choisirA: choisirA,
    charger: charger, borner: borner, enregistrer: enregistrer, pasEnregistre: pasEnregistre, depuisModele: depuisModele, nouvelId: nouvelId, nomLibre: nomLibre, copie: copie,
    fmt: fmt, cm: cm, m: m, echapper: echapper, pluriel: pluriel,
    signature: signature, miniature: miniature, garderMiniature: garderMiniature, dialogue: dialogue, sortir: sortir, demande: demande,
    LECTURE: LECTURE, caler: caler, direCalage: direCalage, reprendre: reprendre, vraisDeplacements: vraisDeplacements, traitDe: traitDe, deplacerTrait: deplacerTrait, retirerCloison: retirerCloison, deplacerCloison: deplacerCloison, suivreMur: suivreMur, signeFace: signeFace,
    accorderVues: accorderVues, cranDe: cranDe, decroche: decroche, lignesDe: lignesDe, zonesCalees: zonesCalees, coupe: coupe, parTranches: parTranches, comparerVues: comparerVues, raccorder: raccorder, retourner: retourner,
    decouper: decouper, formatsDe: formatsDe, nomFormat: nomFormat, VARIANTES: VARIANTES,
    FORMES_COTE: FORMES_COTE, FORMES_DESSUS: FORMES_DESSUS, verifierVue: verifierVue, formes: formes,
    SORTES_PORTE: SORTES_PORTE, SENS_PORTE: SENS_PORTE, POIGNEES: POIGNEES, CHARNIERES: CHARNIERES, optionsPorte: optionsPorte, celluleDe: celluleDe, pointsDe: pointsDe, dansCase: dansCase, emprise: emprise, empriseDessin: empriseDessin, optionsTiroirs: optionsTiroirs, POIGNEES_TIROIR: POIGNEES_TIROIR
  };
})();
