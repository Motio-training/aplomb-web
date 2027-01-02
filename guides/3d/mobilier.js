// Le mobilier en 3D, fabriqué dans la page : canapé, lit, cuisine, salle de bain, atelier, lumières…
// Aucun fichier à télécharger : chaque meuble est construit à ses cotes, avec les matières du moteur (bois, tissu, laqué, inox, céramique).
// Repère local en mètres : x en largeur (centré, +x à droite quand on regarde l'avant), y en profondeur (−d/2 au dos, +d/2 devant), z vers le haut.
// Les matières dont le nom commence par « ~ » sont des objets de décor (livres, plantes, vases) qu'on peut enlever.
"use strict";
(function () {
  // Les styles : les teintes du bois, des tissus, des façades et du plan de travail.
  var STYLES = {
    scandinave: { nom: "Scandinave", bois: [0.80, 0.64, 0.45], tissu: [0.74, 0.73, 0.70], tissu2: [0.81, 0.80, 0.77], accent: [0.45, 0.56, 0.52], laque: [0.94, 0.93, 0.90], facade: [0.94, 0.93, 0.90], metal: [0.07, 0.07, 0.07], plan: [0.80, 0.65, 0.47], planT: 3, couverture: [0.72, 0.76, 0.78], tapis: [0.90, 0.87, 0.80], tapisbord: [0.62, 0.58, 0.50], electro: "blanc" },
    industriel: { nom: "Industriel", bois: [0.46, 0.31, 0.20], tissu: [0.40, 0.28, 0.20], tissu2: [0.45, 0.32, 0.23], accent: [0.30, 0.33, 0.36], laque: [0.24, 0.25, 0.26], facade: [0.20, 0.21, 0.22], metal: [0.05, 0.05, 0.05], plan: [0.55, 0.55, 0.53], planT: 19, couverture: [0.36, 0.40, 0.44], tapis: [0.42, 0.40, 0.38], tapisbord: [0.25, 0.24, 0.23], electro: "inox" },
    contemporain: { nom: "Contemporain", bois: [0.40, 0.27, 0.18], tissu: [0.30, 0.34, 0.39], tissu2: [0.36, 0.40, 0.45], accent: [0.82, 0.62, 0.28], laque: [0.30, 0.31, 0.32], facade: [0.93, 0.92, 0.90], metal: [0.70, 0.60, 0.42], plan: [0.90, 0.89, 0.87], planT: 14, couverture: [0.80, 0.78, 0.74], tapis: [0.70, 0.70, 0.68], tapisbord: [0.35, 0.37, 0.40], electro: "inox", laiton: true },
    nature: { nom: "Nature", bois: [0.72, 0.55, 0.37], tissu: [0.82, 0.77, 0.67], tissu2: [0.86, 0.82, 0.73], accent: [0.48, 0.57, 0.40], laque: [0.89, 0.86, 0.79], facade: [0.60, 0.66, 0.56], metal: [0.12, 0.11, 0.10], plan: [0.74, 0.57, 0.39], planT: 3, couverture: [0.88, 0.84, 0.76], tapis: [0.80, 0.74, 0.62], tapisbord: [0.55, 0.47, 0.35], electro: "blanc" },
    rustique: { nom: "Rustique", bois: [0.45, 0.29, 0.16], tissu: [0.49, 0.34, 0.28], tissu2: [0.58, 0.43, 0.36], accent: [0.55, 0.20, 0.16], laque: [0.82, 0.76, 0.64], facade: [0.47, 0.31, 0.18], metal: [0.10, 0.09, 0.08], plan: [0.48, 0.32, 0.18], planT: 4, couverture: [0.74, 0.62, 0.48], tapis: [0.62, 0.30, 0.22], tapisbord: [0.36, 0.20, 0.15], electro: "blanc" },
    minimaliste: { nom: "Minimaliste", bois: [0.82, 0.74, 0.65], tissu: [0.88, 0.87, 0.85], tissu2: [0.92, 0.91, 0.89], accent: [0.20, 0.20, 0.20], laque: [0.97, 0.97, 0.96], facade: [0.97, 0.97, 0.96], metal: [0.85, 0.85, 0.85], plan: [0.96, 0.96, 0.95], planT: 14, couverture: [0.94, 0.94, 0.93], tapis: [0.92, 0.91, 0.89], tapisbord: [0.86, 0.85, 0.82], electro: "blanc" },
    campagne: { nom: "Campagne", bois: [0.78, 0.66, 0.50], tissu: [0.80, 0.83, 0.86], tissu2: [0.88, 0.89, 0.90], accent: [0.62, 0.70, 0.58], laque: [0.90, 0.89, 0.84], facade: [0.68, 0.76, 0.73], metal: [0.20, 0.18, 0.16], plan: [0.82, 0.70, 0.54], planT: 3, couverture: [0.90, 0.86, 0.80], tapis: [0.86, 0.82, 0.72], tapisbord: [0.52, 0.60, 0.66], electro: "blanc", laiton: true },
    moderne: { nom: "Moderne", bois: [0.30, 0.22, 0.17], tissu: [0.55, 0.56, 0.57], tissu2: [0.62, 0.63, 0.64], accent: [0.85, 0.45, 0.25], laque: [0.12, 0.12, 0.13], facade: [0.13, 0.13, 0.14], metal: [0.04, 0.04, 0.04], plan: [0.92, 0.92, 0.91], planT: 14, couverture: [0.30, 0.32, 0.36], tapis: [0.35, 0.36, 0.38], tapisbord: [0.18, 0.18, 0.19], electro: "inox" }
  };

  // Les matières : [r, v, b, métal, rugosité, type du moteur, opacité].
  function matieres(style) {
    var S = STYLES[style] || STYLES.scandinave, c = function (a, reste) { return a.concat(reste); };
    return {
      bois: c(S.bois, [0, 0.55, 4]), boisclair: [0.80, 0.68, 0.50, 0, 0.55, 4],
      tissu: c(S.tissu, [0, 1, 18]), tissu2: c(S.tissu2, [0, 1, 18]), accent: c(S.accent, [0, 1, 18]), "~coussin": c(S.accent, [0, 1, 18]),
      laque: c(S.laque, [0, 0.3, 9]), facade: c(S.facade, [0, 0.3, 9]),
      metal: c(S.metal, [S.laiton ? 1 : 0.6, 0.38, 0]), inox: [0.80, 0.80, 0.82, 1, 0.26, 0], galva: [0.72, 0.73, 0.74, 1, 0.45, 2],
      plan: c(S.plan, [0, S.planT === 3 ? 0.45 : 0.25, S.planT]),
      ceram: [0.95, 0.95, 0.94, 0, 0.1, 14], ceramsol: [0.95, 0.95, 0.94, 0, 0.1, 14], blanc: [0.93, 0.93, 0.92, 0, 0.3, 0],
      drap: [0.95, 0.94, 0.92, 0, 1, 18], couverture: c(S.couverture, [0, 1, 13]), "~plaid": c(S.accent, [0, 1, 13]),
      noir: [0.025, 0.025, 0.03, 0, 0.12, 0], joint: [0.04, 0.04, 0.04, 0, 0.9, 0],
      verre: [0.72, 0.80, 0.82, 0, 0.08, 0, 0.12], lampe: [1, 0.98, 0.93, 0, 0.6, 0], abat: [0.93, 0.90, 0.83, 0, 1, 18], "~abat": [0.93, 0.90, 0.83, 0, 1, 18],
      rouge: [0.66, 0.10, 0.08, 0.2, 0.35, 0], bleu: [0.16, 0.30, 0.55, 0.3, 0.4, 0], isorel: [0.56, 0.43, 0.29, 0, 0.85, 6],
      tapis: c(S.tapis, [0, 1, 13]), tapisbord: c(S.tapisbord, [0, 1, 13]),
      "~livre1": [0.46, 0.25, 0.20, 0, 0.8, 18], "~livre2": [0.25, 0.31, 0.37, 0, 0.8, 18], "~livre3": [0.82, 0.74, 0.56, 0, 0.8, 18],
      "~livre4": [0.32, 0.38, 0.32, 0, 0.8, 18], "~livre5": [0.90, 0.88, 0.84, 0, 0.8, 18], "~livre6": [0.12, 0.12, 0.13, 0, 0.8, 18],
      "~ceram": [0.93, 0.92, 0.88, 0, 0.25, 14], "~pot": [0.72, 0.42, 0.28, 0, 0.85, 17], "~feuille": [0.22, 0.42, 0.18, 0, 0.6, 16], "~terre": [0.25, 0.18, 0.12, 0, 1, 0],
      "~bac": [0.74, 0.63, 0.48, 0, 0.8, 0], "~bac2": [0.36, 0.38, 0.38, 0, 0.6, 0], "~outil": [0.55, 0.56, 0.58, 1, 0.35, 0],
      "~manche": [0.70, 0.52, 0.32, 0, 0.6, 4], "~manche2": [0.85, 0.65, 0.10, 0, 0.4, 0], "~manche3": [0.70, 0.15, 0.10, 0, 0.4, 0],
      "~vet1": [0.85, 0.84, 0.80, 0, 1, 18], "~vet2": [0.25, 0.30, 0.42, 0, 1, 18], "~vet3": [0.55, 0.42, 0.30, 0, 1, 18], "~vet4": [0.20, 0.20, 0.21, 0, 1, 18], "~vet5": [0.66, 0.62, 0.55, 0, 1, 18]
    };
  }

  // ------------------------------------------------------------ l'établi : les formes de base
  function chantier(graine) {
    var parts = {}, s = graine || 1;
    function hasard() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    function g(m) { return parts[m] || (parts[m] = { p: [], n: [] }); }
    function v(G, P, N) { G.p.push(P[0], P[1], P[2]); G.n.push(N[0], N[1], N[2]); }
    function tri(m, a, b, c, na, nb, nc) { var G = g(m); v(G, a, na); v(G, b, nb || na); v(G, c, nc || na); }
    function quad(m, a, b, c, d, na, nb, nc, nd) { tri(m, a, b, c, na, nb, nc); tri(m, a, c, d, na, nc, nd || na); }
    function unit(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
    function pv(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function moins(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function face(m, a, b, c, d) { quad(m, a, b, c, d, unit(pv(moins(b, a), moins(c, a)))); }

    // Pavé ; sans : faces à ne pas dessiner (h haut, b bas, d droite, g gauche, a avant, r arrière).
    // Une pièce entière d'au moins 8 mm a ses arêtes cassées de 1,5 mm : aucun vrai meuble n'a d'arête vive, et c'est elle qui accroche la lumière.
    function boite(m, x0, y0, z0, x1, y1, z1, sans) {
      if (!sans && Math.min(x1 - x0, y1 - y0, z1 - z0) >= 0.008 && !/^(joint|verre|lampe|tapisbord)$/.test(m)) return ronde(m, x0, y0, z0, x1, y1, z1, /^~livre/.test(m) ? 0.001 : 0.0015, 1);
      sans = sans || "";
      if (sans.indexOf("d") < 0) quad(m, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]);
      if (sans.indexOf("g") < 0) quad(m, [x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [-1, 0, 0]);
      if (sans.indexOf("a") < 0) quad(m, [x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [0, 1, 0]);
      if (sans.indexOf("r") < 0) quad(m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
      if (sans.indexOf("h") < 0) quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
      if (sans.indexOf("b") < 0) quad(m, [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [0, 0, -1]);
    }
    // Pavé aux arêtes arrondies (coussins, matelas, électroménager) : chaque point de la boîte est ramené sur l'arrondi.
    function ronde(m, x0, y0, z0, x1, y1, z1, r, n) {
      n = n || 3;
      var lo = [x0, y0, z0], hi = [x1, y1, z1];
      r = Math.max(0.0005, Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2));
      function axe(k) {
        var t = [lo[k]], i;
        for (i = 1; i < n; i++) t.push(lo[k] + r * (1 - Math.cos(i / n * Math.PI / 2)));
        t.push(lo[k] + r); t.push(hi[k] - r);
        for (i = n - 1; i >= 1; i--) t.push(hi[k] - r * (1 - Math.cos(i / n * Math.PI / 2)));
        t.push(hi[k]);
        return t;
      }
      function pt(q, fn) {
        var c = [0, 1, 2].map(function (k) { return Math.min(Math.max(q[k], lo[k] + r), hi[k] - r); });
        var d = moins(q, c), L = Math.hypot(d[0], d[1], d[2]);
        var nn = L < 1e-9 ? fn : [d[0] / L, d[1] / L, d[2] / L];
        return { p: [c[0] + nn[0] * r, c[1] + nn[1] * r, c[2] + nn[2] * r], n: nn };
      }
      for (var k = 0; k < 3; k++) {
        var a = (k + 1) % 3, b = (k + 2) % 3, A = axe(a), B = axe(b);
        [0, 1].forEach(function (cote) {
          var fn = [0, 0, 0]; fn[k] = cote ? 1 : -1;
          for (var i = 0; i + 1 < A.length; i++) for (var j = 0; j + 1 < B.length; j++) {
            var Q = [[A[i], B[j]], [A[i + 1], B[j]], [A[i + 1], B[j + 1]], [A[i], B[j + 1]]].map(function (ab) {
              var q = [0, 0, 0]; q[k] = cote ? hi[k] : lo[k]; q[a] = ab[0]; q[b] = ab[1]; return pt(q, fn);
            });
            if (!cote) Q.reverse();
            quad(m, Q[0].p, Q[1].p, Q[2].p, Q[3].p, Q[0].n, Q[1].n, Q[2].n, Q[3].n);
          }
        });
      }
    }
    // Pièce de révolution autour d'un axe vertical : prof = [[rayon, hauteur], …] du bas vers le haut, côté extérieur à droite.
    function tour(m, cx, cy, z0, prof, n, sx, sy) {
      n = n || 20; sx = sx || 1; sy = sy || 1;
      var segN = [];
      for (var i = 0; i + 1 < prof.length; i++) {
        var dr = prof[i + 1][0] - prof[i][0], dz = prof[i + 1][1] - prof[i][1], L = Math.hypot(dr, dz) || 1;
        segN.push([dz / L, -dr / L]);
      }
      function nPt(i, s) {   // normale (radiale, verticale) au point i du segment s, lissée si l'angle est doux
        var a = segN[s], o = s === i ? segN[s - 1] : segN[s + 1];
        if (o && a[0] * o[0] + a[1] * o[1] > 0.8) { var x = a[0] + o[0], y = a[1] + o[1], L = Math.hypot(x, y) || 1; return [x / L, y / L]; }
        return a;
      }
      for (var s2 = 0; s2 < segN.length; s2++) {
        var P0 = prof[s2], P1 = prof[s2 + 1], n0 = nPt(s2, s2), n1 = nPt(s2 + 1, s2);
        for (var j = 0; j < n; j++) {
          var t0 = j / n * 2 * Math.PI, t1 = (j + 1) / n * 2 * Math.PI, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
          var P = function (R, z, c, s) { return [cx + R * c * sx, cy + R * s * sy, z0 + z]; };
          var N = function (nn, c, s) { return unit([nn[0] * c / sx, nn[0] * s / sy, nn[1]]); };
          quad(m, P(P0[0], P0[1], c0, s0), P(P0[0], P0[1], c1, s1), P(P1[0], P1[1], c1, s1), P(P1[0], P1[1], c0, s0),
            N(n0, c0, s0), N(n0, c1, s1), N(n1, c1, s1), N(n1, c0, s0));
        }
      }
    }
    function cyl(m, cx, cy, z0, z1, r, n) { tour(m, cx, cy, z0, [[0, 0], [r, 0], [r, z1 - z0], [0, z1 - z0]], n || 16); }
    // Tube entre deux points, bouché aux deux bouts.
    function tube(m, a, b, r, n) {
      n = n || 10;
      var d = unit(moins(b, a)), h = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], e1 = unit(pv(d, h)), e2 = pv(d, e1);
      function P(c, t) { var cs = Math.cos(t), sn = Math.sin(t); return [c[0] + (e1[0] * cs + e2[0] * sn) * r, c[1] + (e1[1] * cs + e2[1] * sn) * r, c[2] + (e1[2] * cs + e2[2] * sn) * r]; }
      function N(t) { var cs = Math.cos(t), sn = Math.sin(t); return [e1[0] * cs + e2[0] * sn, e1[1] * cs + e2[1] * sn, e1[2] * cs + e2[2] * sn]; }
      for (var i = 0; i < n; i++) {
        var t0 = i / n * 2 * Math.PI, t1 = (i + 1) / n * 2 * Math.PI;
        quad(m, P(a, t0), P(a, t1), P(b, t1), P(b, t0), N(t0), N(t1), N(t1), N(t0));
        tri(m, b, P(b, t0), P(b, t1), d); tri(m, a, P(a, t1), P(a, t0), [-d[0], -d[1], -d[2]]);
      }
    }
    function boule(m, cx, cy, cz, rx, ry, rz, n) {
      n = n || 10;
      for (var i = 0; i < n; i++) for (var j = 0; j < 2 * n; j++) {
        var Q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(function (ij) {
          var ph = ij[0] / n * Math.PI, th = ij[1] / (2 * n) * 2 * Math.PI, x = Math.sin(ph) * Math.cos(th), y = Math.sin(ph) * Math.sin(th), z = -Math.cos(ph);
          return { p: [cx + x * rx, cy + y * ry, cz + z * rz], n: unit([x / rx, y / ry, z / rz]) };
        });
        quad(m, Q[0].p, Q[1].p, Q[2].p, Q[3].p, Q[0].n, Q[1].n, Q[2].n, Q[3].n);
      }
    }
    // Point d'un super-ellipsoïde plat (e = 2 : ellipse ; e grand : rectangle aux coins arrondis).
    function superE(t, rx, ry, e) { var c = Math.cos(t), s = Math.sin(t); return [rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / e), ry * Math.sign(s) * Math.pow(Math.abs(s), 2 / e)]; }
    // Plateau percé (vasque, évier, baignoire) : le dessus a un trou, les côtés et le dessous sont pleins.
    function dalle(m, x0, y0, x1, y1, z0, z1, tr) {
      boite(m, x0, y0, z0, x1, y1, z1, "h");
      // Des rayons partent du centre du trou : du bord du trou au bord du plateau. Les coins ont leur propre rayon.
      var n = 48, ts = [];
      for (var i = 0; i < n; i++) ts.push(i / n * 2 * Math.PI);
      [[x1, y1], [x0, y1], [x0, y0], [x1, y0]].forEach(function (c) { var t = Math.atan2(c[1] - tr.cy, c[0] - tr.cx); ts.push(t < 0 ? t + 2 * Math.PI : t); });
      ts.sort(function (a, b) { return a - b; });
      var pts = ts.map(function (t) {
        var e = superE(t, tr.rx, tr.ry, tr.e || 2), dx = Math.cos(t), dy = Math.sin(t);
        var sx = dx > 1e-6 ? (x1 - tr.cx) / dx : dx < -1e-6 ? (x0 - tr.cx) / dx : 1e9, sy = dy > 1e-6 ? (y1 - tr.cy) / dy : dy < -1e-6 ? (y0 - tr.cy) / dy : 1e9, sm = Math.min(sx, sy);
        return { dedans: [tr.cx + e[0], tr.cy + e[1], z1], bord: [tr.cx + dx * sm, tr.cy + dy * sm, z1] };
      });
      for (var k = 0; k < pts.length; k++) { var a = pts[k], b = pts[(k + 1) % pts.length]; quad(m, a.dedans, a.bord, b.bord, b.dedans, [0, 0, 1]); }
    }
    // Cuve creusée sous un trou de dalle : prof = [[échelle, dz], …] du bord vers le fond.
    function cuve(m, cx, cy, ztop, rx, ry, e, prof) {
      var n = 40, P = function (k, i) { var e2 = superE(i / n * 2 * Math.PI, rx * prof[k][0], ry * prof[k][0], e); return [cx + e2[0], cy + e2[1], ztop + prof[k][1]]; };
      for (var k = 0; k + 1 < prof.length; k++) for (var i = 0; i < n; i++) {
        var a = P(k, i), b = P(k, i + 1), c = P(k + 1, i + 1), d = P(k + 1, i);
        var nn = unit(pv(moins(b, a), moins(d, a)));
        if (!isFinite(nn[0]) || Math.hypot(nn[0], nn[1], nn[2]) < 0.5) nn = unit(pv(moins(c, b), moins(d, b)));
        var vers = [cx - a[0], cy - a[1], ztop + 0.3 - a[2]];
        if (nn[0] * vers[0] + nn[1] * vers[1] + nn[2] * vers[2] < 0) nn = [-nn[0], -nn[1], -nn[2]];
        quad(m, a, b, c, d, nn);
      }
    }
    // Tronc de pyramide entre deux rectangles horizontaux (hotte).
    function tronc(m, r0, z0, r1, z1) {
      var A = [[r0[0], r0[1], z0], [r0[2], r0[1], z0], [r0[2], r0[3], z0], [r0[0], r0[3], z0]], B = [[r1[0], r1[1], z1], [r1[2], r1[1], z1], [r1[2], r1[3], z1], [r1[0], r1[3], z1]];
      for (var i = 0; i < 4; i++) face(m, A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]);
      face(m, B[0], B[1], B[2], B[3]); face(m, A[3], A[2], A[1], A[0]);
    }
    // Poignée barre sur pieds, devant la face yf : barre ronde de 12 mm aux bouts bombés, pieds de 8 mm avec leur embase, à 3 cm de la façade.
    function poignee(m, x, z, L, verticale, yf) {
      var yb = yf + 0.03, a = L / 2 - 0.004, p = L / 2 - 0.03;
      function P(o, y) { return verticale ? [x, y, z + o] : [x + o, y, z]; }
      tube(m, P(-a, yb), P(a, yb), 0.006, 18);
      [-a, a].forEach(function (o) { var q = P(o, yb); boule(m, q[0], q[1], q[2], verticale ? 0.006 : 0.004, 0.006, verticale ? 0.004 : 0.006, 9); });
      [-p, p].forEach(function (o) {
        tube(m, P(o, yf), P(o, yb), 0.0042, 14);
        tube(m, P(o, yf), P(o, yf + 0.0018), 0.0078, 18); tube(m, P(o, yf + 0.0018), P(o, yf + 0.003), 0.0062, 18);
      });
    }
    // Façade de meuble de x0 à x1 et de z0 à z1, face avant en yf, 19 mm d'épaisseur. À cadre : montants sur toute la hauteur, traverses
    // entre eux, moulure en pente puis panneau en retrait de 9 mm. Pleine : chants arrondis. Rend la largeur du cadre (0 si pleine).
    function facade(m, x0, z0, x1, z1, yf, cadre) {
      var lw = x1 - x0, lh = z1 - z0, c = Math.min(0.062, 0.24 * Math.min(lw, lh)), yr = yf - 0.019, r = 0.0018, f = 0.0004;
      if (!cadre || lw < 0.18 || lh < 0.13) { ronde(m, x0, yr, z0, x1, yf, z1, 0.0022, 3); return 0; }
      ronde(m, x0, yr, z0, x0 + c, yf, z1, r, 2); ronde(m, x1 - c, yr, z0, x1, yf, z1, r, 2);
      ronde(m, x0 + c + f, yr, z0, x1 - c - f, yf, z0 + c, r, 2); ronde(m, x0 + c + f, yr, z1 - c, x1 - c - f, yf, z1, r, 2);
      var a = x0 + c, b = x1 - c, e = z0 + c, h = z1 - c, k = 0.007, y1 = yf - 0.0022, y2 = yf - 0.0085;
      boite(m, a - 0.004, yr + 0.002, e - 0.004, b + 0.004, y2, h + 0.004, "hbdgr");
      face(m, [b, y1, e], [a, y1, e], [a + k, y2, e + k], [b - k, y2, e + k]);        // moulure : en bas, en haut, à gauche, à droite
      face(m, [a, y1, h], [b, y1, h], [b - k, y2, h - k], [a + k, y2, h - k]);
      face(m, [a, y1, e], [a, y1, h], [a + k, y2, h - k], [a + k, y2, e + k]);
      face(m, [b, y1, h], [b, y1, e], [b - k, y2, e + k], [b - k, y2, h - k]);
      return c;
    }
    return { parts: parts, hasard: hasard, boite: boite, ronde: ronde, tour: tour, cyl: cyl, tube: tube, boule: boule, dalle: dalle, cuve: cuve, tronc: tronc, poignee: poignee, facade: facade };
  }

  // ------------------------------------------------------------ éléments communs
  // Caisson et façades : fr = [{ x0, x1, z0, z1, p }] ; p : h (barre en haut, ou au milieu d'un tiroir), hb (en bas), vg / vd (verticale à gauche / à droite), four, aucune.
  function caisson(b, W, D, z0, z1, fr, o) {
    o = o || {};
    var yb = o.yb != null ? o.yb : -D / 2, yf = D / 2, mat = o.mat || "laque", fac = o.fac || "facade", poi = o.poi || "metal";
    b.boite(mat, -W / 2, yb, z0, W / 2, yf - 0.019, z1, o.sansDessus ? "h" : "");
    b.boite("joint", -W / 2 + 0.003, yf - 0.02, z0 + 0.003, W / 2 - 0.003, yf - 0.0185, z1 - 0.003);
    fr.forEach(function (f) {
      var x0 = f.x0 != null ? f.x0 : -W / 2, x1 = f.x1 != null ? f.x1 : W / 2, g = 0.0022, lw = x1 - x0, lh = f.z1 - f.z0;
      if (f.p === "four") { four(b, x0 + g, x1 - g, f.z0 + g, f.z1 - g, yf); return; }
      var c = b.facade(f.mat || fac, x0 + g, f.z0 + g, x1 - g, f.z1 - g, yf, b.cadre), m = c ? g + c / 2 : 0;   // la poignée se visse au milieu du cadre
      var L = Math.min(0.32, lw * 0.55);
      if (f.p === "h") b.poignee(poi, (x0 + x1) / 2, m ? f.z1 - m : lh < 0.3 ? (f.z0 + f.z1) / 2 : f.z1 - 0.06, L, false, yf);
      else if (f.p === "hb") b.poignee(poi, (x0 + x1) / 2, f.z0 + (m || 0.06), L, false, yf);
      else if (f.p === "vg" || f.p === "vd") {
        var Lv = Math.min(0.35, lh * 0.5), zc = Math.min(Math.max(1.05, f.z0 + Lv / 2 + 0.05), f.z1 - Lv / 2 - 0.05);
        if (lh < 1.2) zc = f.z1 - Lv / 2 - 0.06;
        b.poignee(poi, f.p === "vg" ? x0 + (m || 0.045) : x1 - (m || 0.045), zc, Lv, true, yf);
      }
    });
  }
  function four(b, x0, x1, z0, z1, yf) {
    b.boite("noir", x0, yf - 0.019, z0, x1, yf + 0.002, z1 - 0.08);
    b.boite("inox", x0, yf - 0.019, z1 - 0.08, x1, yf + 0.002, z1);
    b.boite("noir", (x0 + x1) / 2 - 0.05, yf + 0.002, z1 - 0.06, (x0 + x1) / 2 + 0.05, yf + 0.004, z1 - 0.025);
    b.poignee("inox", (x0 + x1) / 2, z1 - 0.115, (x1 - x0) * 0.8, false, yf + 0.002);
  }
  function plinthe(b, W, D, h, yb) { b.boite("facade", -W / 2 + 0.005, yb != null ? yb : -D / 2, 0, W / 2 - 0.005, D / 2 - 0.07, h); }
  function pieds(b, W, D, h, mat, r, retrait) {
    retrait = retrait == null ? 0.06 : retrait;
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { b.cyl(mat, sx * (W / 2 - retrait), sy * (D / 2 - retrait), 0, h, r || 0.018, 10); }); });
  }
  function plante(b, x, y, z, h) {
    b.tour("~pot", x, y, z, [[0, 0], [h * 0.15, 0], [h * 0.19, h * 0.3], [h * 0.175, h * 0.31]], 18);
    b.tour("~terre", x, y, z, [[h * 0.18, h * 0.28], [0, h * 0.28]], 18);
    for (var k = 0; k < 7; k++) {
      var a = k * 2.39996 + b.hasard(), rr = h * (0.05 + 0.14 * b.hasard()), cz = z + h * (0.45 + 0.42 * b.hasard());
      b.boule("~feuille", x + Math.cos(a) * rr, y + Math.sin(a) * rr, cz, h * 0.17, h * 0.17, h * 0.13, 8);
    }
  }
  function vase(b, x, y, z, h) {
    b.tour("~ceram", x, y, z, [[0, 0], [h * 0.28, 0], [h * 0.36, h * 0.35], [h * 0.22, h * 0.8], [h * 0.14, h * 0.95], [h * 0.16, h]], 18);
  }
  // Une rangée de livres entre x0 et x1, posés à l'avant de la tablette (yf), sous la hauteur hmax.
  function livres(b, x0, x1, yf, z, hmax) {
    var x = x0;
    while (x < x1 - 0.03) {
      var r = b.hasard();
      if (r < 0.12) { x += 0.05 + 0.1 * b.hasard(); continue; }
      if (r < 0.24 && x1 - x > 0.26) {   // une pile couchée
        var nb = 2 + Math.floor(b.hasard() * 3), zz = z, lw = 0.18 + 0.06 * b.hasard();
        for (var i = 0; i < nb && zz < z + hmax - 0.05; i++) { var ep = 0.025 + 0.015 * b.hasard(); b.boite("~livre" + (1 + Math.floor(b.hasard() * 6)), x, yf - 0.2, zz, x + lw - 0.01 * i, yf - 0.02, zz + ep); zz += ep; }
        x += lw + 0.02; continue;
      }
      if (r < 0.3 && hmax > 0.18) { vase(b, x + 0.05, yf - 0.1, z, Math.min(0.2, hmax * 0.7)); x += 0.12; continue; }
      var n = 4 + Math.floor(b.hasard() * 7);
      for (var j = 0; j < n && x < x1 - 0.02; j++) {
        var e = 0.016 + 0.03 * b.hasard(), h = Math.min(hmax - 0.02, 0.32) * (0.62 + 0.36 * b.hasard()), p = 0.14 + 0.07 * b.hasard();
        b.boite("~livre" + (1 + Math.floor(b.hasard() * 6)), x, yf - 0.02 - p, z, Math.min(x + e, x1), yf - 0.02, z + h);
        x += e + 0.001;
      }
      x += 0.01;
    }
  }

  // ------------------------------------------------------------ le catalogue
  function canape(b, W, D, H, n) {
    var pied = 0.1, bras = Math.min(0.2, W * 0.13), dos = Math.min(0.2, D * 0.24), y0 = -D / 2, y1 = D / 2, zs = pied + 0.2;
    pieds(b, W, D, pied + 0.01, "bois", 0.018, 0.07);
    b.ronde("tissu", -W / 2 + 0.01, y0 + 0.01, pied, W / 2 - 0.01, y1 - 0.01, zs, 0.03);
    b.ronde("tissu", -W / 2, y0, pied, -W / 2 + bras, y1, 0.62, 0.06);
    b.ronde("tissu", W / 2 - bras, y0, pied, W / 2, y1, 0.62, 0.06);
    b.ronde("tissu", -W / 2 + bras - 0.02, y0, pied, W / 2 - bras + 0.02, y0 + dos, H - 0.06, 0.05);
    var lw = (W - 2 * bras) / n;
    for (var i = 0; i < n; i++) {
      var xa = -W / 2 + bras + i * lw + 0.004, xb = xa + lw - 0.008;
      b.ronde("tissu2", xa, y0 + dos - 0.02, zs, xb, y1 - 0.01, zs + 0.16, 0.06);
      b.ronde("tissu2", xa, y0 + dos - 0.06, zs + 0.14, xb, y0 + dos + 0.13, H, 0.08);
    }
    if (n >= 2) {
      b.ronde("~coussin", -W / 2 + bras + 0.03, y0 + dos + 0.1, zs + 0.15, -W / 2 + bras + 0.45, y0 + dos + 0.25, zs + 0.52, 0.07);
      b.ronde("~coussin", W / 2 - bras - 0.45, y0 + dos + 0.1, zs + 0.15, W / 2 - bras - 0.03, y0 + dos + 0.25, zs + 0.52, 0.07);
    }
  }
  function lit(b, W, D, H) {
    var y0 = -D / 2, y1 = D / 2;
    pieds(b, W, D, 0.12, "bois", 0.025, 0.05);
    b.boite("bois", -W / 2, y0 + 0.06, 0.12, W / 2, y1, 0.3);
    b.ronde("drap", -W / 2 + 0.02, y0 + 0.08, 0.28, W / 2 - 0.02, y1 - 0.02, H, 0.05);
    b.ronde("tissu", -W / 2, y0, 0, W / 2, y0 + 0.08, 1.05, 0.03);
    b.ronde("couverture", -W / 2 + 0.005, y0 + 0.55, 0.3, W / 2 - 0.005, y1 + 0.005, H + 0.06, 0.05);
    b.ronde("drap", -W / 2 + 0.01, y0 + 0.5, H - 0.03, W / 2 - 0.01, y0 + 0.66, H + 0.075, 0.035);
    var n = W > 1.2 ? 2 : 1, lw = (W - 0.12) / n;
    for (var i = 0; i < n; i++) b.ronde("drap", -W / 2 + 0.06 + i * lw + 0.01, y0 + 0.1, H - 0.01, -W / 2 + 0.06 + (i + 1) * lw - 0.01, y0 + 0.44, H + 0.13, 0.06);
    b.ronde("~plaid", -W / 2 - 0.01, y1 - 0.52, H + 0.02, W / 2 + 0.01, y1 - 0.2, H + 0.075, 0.02);
  }
  function table(b, W, D, H) {
    b.ronde("bois", -W / 2, -D / 2, H - 0.035, W / 2, D / 2, H, 0.008, 2);
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { var x = sx * (W / 2 - 0.08), y = sy * (D / 2 - 0.08); b.boite("bois", x - 0.025, y - 0.025, 0, x + 0.025, y + 0.025, H - 0.035); }); });
    b.boite("bois", -W / 2 + 0.1, -D / 2 + 0.075, H - 0.11, W / 2 - 0.1, -D / 2 + 0.095, H - 0.035);
    b.boite("bois", -W / 2 + 0.1, D / 2 - 0.095, H - 0.11, W / 2 - 0.1, D / 2 - 0.075, H - 0.035);
  }
  function chaise(b, W, D, H) {
    var zs = 0.45;
    [-1, 1].forEach(function (sx) {
      b.tube("bois", [sx * (W / 2 - 0.03), D / 2 - 0.04, 0], [sx * (W / 2 - 0.03), D / 2 - 0.05, zs], 0.016, 8);
      b.tube("bois", [sx * (W / 2 - 0.03), -D / 2 + 0.05, 0], [sx * (W / 2 - 0.03), -D / 2 + 0.02, H], 0.016, 8);
    });
    b.ronde("bois", -W / 2, -D / 2 + 0.02, zs, W / 2, D / 2, zs + 0.03, 0.01, 2);
    b.ronde("bois", -W / 2 + 0.01, -D / 2 + 0.005, H - 0.22, W / 2 - 0.01, -D / 2 + 0.03, H - 0.04, 0.01, 2);
  }
  function basCuisine(b, W, D, H, sansDessus) {
    var p = 0.1, zt = H - 0.04, cols = Math.max(1, Math.round(W / 0.6)), cw = W / cols, fr = [];
    plinthe(b, W, D, p);
    for (var i = 0; i < cols; i++) { var xa = -W / 2 + i * cw, xb = xa + cw; fr.push({ x0: xa, x1: xb, z0: zt - 0.17, z1: zt, p: "h" }, { x0: xa, x1: xb, z0: p, z1: zt - 0.17, p: "h" }); }
    caisson(b, W, D, p, zt, fr, { sansDessus: sansDessus });
    return zt;
  }
  function armoire(b, W, D, H, surPieds) {
    var z0 = surPieds ? 0.12 : 0.08, n = W > 0.75 ? 2 : 1, fr = [], lw = W / n;
    if (surPieds) pieds(b, W, D, z0 + 0.01, "bois", 0.02, 0.05); else plinthe(b, W, D, z0);
    for (var i = 0; i < n; i++) fr.push({ x0: -W / 2 + i * lw, x1: -W / 2 + (i + 1) * lw, z0: z0, z1: H, p: n === 1 ? "vd" : i === 0 ? "vd" : "vg" });
    caisson(b, W, D, z0, H, fr);
  }
  function tiroirs(b, W, D, z0, H, n, o) {
    var fr = [], h = (H - z0) / n;
    for (var i = 0; i < n; i++) fr.push({ z0: z0 + i * h, z1: z0 + (i + 1) * h, p: "h" });
    caisson(b, W, D, z0, H, fr, o);
  }
  function lampeChevet(b, x, y, z) {
    b.tour("~ceram", x, y, z, [[0, 0], [0.05, 0], [0.06, 0.05], [0.035, 0.16], [0.012, 0.2], [0, 0.2]], 16);
    b.tour("~abat", x, y, z + 0.17, [[0.11, 0], [0.08, 0.16]], 20);
  }

  var F = {
    canape: function (b, W, D, H) { canape(b, W, D, H, W > 1.6 ? 3 : 2); },
    fauteuil: function (b, W, D, H) { canape(b, W, D, H, 1); },
    table4: table,
    chaise: chaise,
    lit140: lit, lit90: lit,
    armoire: function (b, W, D, H) { armoire(b, W, D, H, true); },
    placard: function (b, W, D, H) { armoire(b, W, D, H, false); },
    commode: function (b, W, D, H) { pieds(b, W, D, 0.11, "bois", 0.018, 0.05); tiroirs(b, W, D, 0.1, H, 3); },
    chevet: function (b, W, D, H) { pieds(b, W, D, 0.13, "bois", 0.014, 0.04); tiroirs(b, W, D, 0.12, H, 2); lampeChevet(b, 0.05, -0.02, H); },
    bureau: function (b, W, D, H) {
      b.ronde("bois", -W / 2, -D / 2, H - 0.028, W / 2, D / 2, H, 0.006, 2);
      [-1, 1].forEach(function (sx) {
        var x = sx * (W / 2 - 0.05);
        b.boite("metal", x - 0.015, -D / 2 + 0.04, 0, x + 0.015, D / 2 - 0.04, 0.03);
        b.boite("metal", x - 0.015, -0.02, 0.03, x + 0.015, 0.02, H - 0.028);
        b.boite("metal", x - 0.015, -D / 2 + 0.04, H - 0.06, x + 0.015, D / 2 - 0.04, H - 0.028);
      });
      b.boite("metal", -W / 2 + 0.05, -0.015, H - 0.1, W / 2 - 0.05, 0.015, H - 0.07);
      lampeChevet(b, -W / 2 + 0.18, -D / 2 + 0.15, H);
      b.boite("~outil", -0.17, -0.05, H, 0.17, 0.18, H + 0.012);
      b.boite("~livre6", -0.17, -0.07, H + 0.012, 0.17, -0.055, H + 0.24);
    },
    bas60: function (b, W, D, H) { basCuisine(b, W, D, H); b.ronde("plan", -W / 2, -D / 2, H - 0.04, W / 2, D / 2 + 0.02, H, 0.004, 3); },
    bas120: function (b, W, D, H) { basCuisine(b, W, D, H); b.ronde("plan", -W / 2, -D / 2, H - 0.04, W / 2, D / 2 + 0.02, H, 0.004, 3); },
    "plan-travail": function (b, W, D, H) { basCuisine(b, W, D, H); b.ronde("plan", -W / 2, -D / 2, H - 0.04, W / 2, D / 2 + 0.02, H, 0.004, 3); },
    haut60: function (b, W, D, H) { caisson(b, W, D, 0, H, [{ z0: 0, z1: H, p: "hb" }]); },
    colonne: function (b, W, D, H) { plinthe(b, W, D, 0.1); caisson(b, W, D, 0.1, H, [{ z0: 0.1, z1: 0.72, p: "h" }, { z0: 0.72, z1: 1.32, p: "four" }, { z0: 1.32, z1: H, p: "hb" }]); },
    frigo: function (b, W, D, H, S) {
      var m = S.electro, zs = Math.min(0.8, H * 0.42);
      b.ronde(m, -W / 2, -D / 2, 0.02, W / 2, D / 2, H, 0.015);
      b.boite("joint", -W / 2 + 0.004, D / 2 - 0.004, zs - 0.003, W / 2 - 0.004, D / 2 + 0.0008, zs + 0.003);
      b.poignee(m === "inox" ? "inox" : "~outil", W / 2 - 0.05, zs + 0.3, 0.42, true, D / 2);
      b.poignee(m === "inox" ? "inox" : "~outil", W / 2 - 0.05, zs - 0.2, 0.28, true, D / 2);
      pieds(b, W, D, 0.025, "noir", 0.015, 0.05);
    },
    lv: function (b, W, D, H, S, o) {
      plinthe(b, W, D, 0.1);
      b.boite("laque", -W / 2, -D / 2, 0.1, W / 2, D / 2 - 0.02, H);
      b.boite(S.electro, -W / 2 + 0.002, D / 2 - 0.02, 0.1, W / 2 - 0.002, D / 2, H - 0.002);
      b.boite("noir", -W / 2 + 0.02, D / 2, H - 0.07, W / 2 - 0.02, D / 2 + 0.002, H - 0.02);
      b.poignee("inox", 0, H - 0.12, W * 0.6, false, D / 2);
      if (o && o.plan) b.ronde("plan", -W / 2, -D / 2, 0.86, W / 2, D / 2 + 0.02, 0.9, 0.004, 3);   // sous le plan de travail des meubles voisins
    },
    plaque: function (b, W, D, H) {
      b.ronde("noir", -W / 2, -D / 2, 0, W / 2, D / 2, 0.006, 0.003, 1);
      [[-0.15, -0.1, 0.1], [0.15, -0.1, 0.08], [-0.15, 0.12, 0.08], [0.15, 0.12, 0.1]].forEach(function (f) {
        b.tour("~outil", f[0] * W / 0.6, f[1] * D / 0.52, 0.006, [[f[2], 0], [f[2], 0.0004], [f[2] - 0.004, 0.0004]], 28);
      });
    },
    hotte: function (b, W, D, H) {
      b.boite("inox", -W / 2, -D / 2, 0, W / 2, D / 2, 0.05);
      b.tronc("inox", [-W / 2, -D / 2, W / 2, D / 2], 0.05, [-0.14, -D / 2, 0.14, -D / 2 + 0.25], Math.min(H, 0.22));
      b.boite("inox", -0.13, -D / 2, Math.min(H, 0.22), 0.13, -D / 2 + 0.24, Math.max(H, 0.6));
    },
    ilot: function (b, W, D, H) {
      var p = 0.1, zt = H - 0.04, yb = -D / 2 + 0.28, cols = Math.max(1, Math.round(W / 0.6)), cw = W / cols, fr = [];
      plinthe(b, W, D, p, yb + 0.05);
      for (var i = 0; i < cols; i++) { var xa = -W / 2 + i * cw; fr.push({ x0: xa, x1: xa + cw, z0: zt - 0.17, z1: zt, p: "h" }, { x0: xa, x1: xa + cw, z0: p, z1: zt - 0.17, p: "h" }); }
      caisson(b, W, D, p, zt, fr, { yb: yb });
      b.ronde("plan", -W / 2 - 0.02, -D / 2, zt, W / 2 + 0.02, D / 2 + 0.02, H, 0.004, 3);
      vase(b, W / 2 - 0.25, -D / 2 + 0.2, H, 0.24);
    },
    tablebasse: function (b, W, D, H) {
      b.ronde("bois", -W / 2, -D / 2, H - 0.035, W / 2, D / 2, H, 0.012, 2);
      b.boite("bois", -W / 2 + 0.04, -D / 2 + 0.04, 0.1, W / 2 - 0.04, D / 2 - 0.04, 0.12);
      [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { var x = sx * (W / 2 - 0.04), y = sy * (D / 2 - 0.04); b.boite("metal", x - 0.012, y - 0.012, 0, x + 0.012, y + 0.012, H - 0.035); }); });
      b.boite("~livre2", -W * 0.25 - 0.11, -0.08, H, -W * 0.25 + 0.11, 0.07, H + 0.03);
      b.boite("~livre5", -W * 0.25 - 0.09, -0.07, H + 0.03, -W * 0.25 + 0.08, 0.06, H + 0.052);
      vase(b, W * 0.22, 0.02, H, 0.16);
    },
    meubletv: function (b, W, D, H) {
      [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { b.tube("metal", [sx * (W / 2 - 0.06), sy * (D / 2 - 0.06), 0], [sx * (W / 2 - 0.07), sy * (D / 2 - 0.07), 0.13], 0.012, 8); }); });
      var n = Math.max(2, Math.round(W / 0.55)), lw = W / n, fr = [];
      for (var i = 0; i < n; i++) fr.push({ x0: -W / 2 + i * lw, x1: -W / 2 + (i + 1) * lw, z0: 0.12, z1: H, p: "aucune" });
      caisson(b, W, D, 0.12, H, fr, { mat: "bois", fac: "bois" });
      var sw = Math.min(W * 0.8, 1.23), sh = sw * 0.5625;
      b.boite("metal", -0.13, -0.09, H, 0.13, 0.07, H + 0.01);
      b.boite("metal", -0.02, -0.03, H + 0.01, 0.02, -0.01, H + 0.08);
      b.boite("noir", -sw / 2, -0.045, H + 0.06, sw / 2, -0.02, H + 0.06 + sh);
      if (W > 1.4) plante(b, W / 2 - 0.16, 0, H, 0.38);
    },
    biblio: function (b, W, D, H) {
      var e = 0.018, n = Math.max(3, Math.round((H - 0.1) / 0.34)), z0 = 0.06, sp = (H - z0 - e) / n;
      b.boite("bois", -W / 2, -D / 2, 0, -W / 2 + e, D / 2, H); b.boite("bois", W / 2 - e, -D / 2, 0, W / 2, D / 2, H);
      b.boite("bois", -W / 2 + e, -D / 2, H - e, W / 2 - e, D / 2, H); b.boite("bois", -W / 2 + e, -D / 2, 0, W / 2 - e, -D / 2 + 0.006, H - e);
      b.boite("bois", -W / 2 + e, -D / 2, 0, W / 2 - e, D / 2 - 0.02, z0);
      for (var k = 0; k < n; k++) {
        var z = z0 + k * sp;
        b.boite("bois", -W / 2 + e, -D / 2 + 0.006, z, W / 2 - e, D / 2, z + e);
        if (D > 0.2) livres(b, -W / 2 + e + 0.01, W / 2 - e - 0.01, D / 2, z + e, sp - e);
      }
    },
    tapis: function (b, W, D) {
      b.ronde("tapis", -W / 2, -D / 2, 0, W / 2, D / 2, 0.012, 0.004, 1);
      var i = 0.08, l = 0.025;
      b.boite("tapisbord", -W / 2 + i, -D / 2 + i, 0.012, W / 2 - i, -D / 2 + i + l, 0.0128); b.boite("tapisbord", -W / 2 + i, D / 2 - i - l, 0.012, W / 2 - i, D / 2 - i, 0.0128);
      b.boite("tapisbord", -W / 2 + i, -D / 2 + i, 0.012, -W / 2 + i + l, D / 2 - i, 0.0128); b.boite("tapisbord", W / 2 - i - l, -D / 2 + i, 0.012, W / 2 - i, D / 2 - i, 0.0128);
    },
    etabli: function (b, W, D, H) {
      b.boite("boisclair", -W / 2, -D / 2, H - 0.06, W / 2, D / 2, H);
      [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { var x = sx * (W / 2 - 0.08), y = sy * (D / 2 - 0.08); b.boite("boisclair", x - 0.035, y - 0.035, 0, x + 0.035, y + 0.035, H - 0.06); }); });
      b.boite("boisclair", -W / 2 + 0.05, -D / 2 + 0.06, 0.15, W / 2 - 0.05, D / 2 - 0.06, 0.17);
      b.boite("bleu", -W / 2 + 0.08, D / 2, H - 0.13, -W / 2 + 0.3, D / 2 + 0.07, H - 0.01);
      b.boite("galva", -W / 2 + 0.1, D / 2 + 0.07, H - 0.06, -W / 2 + 0.28, D / 2 + 0.09, H + 0.02);
      b.tube("galva", [-W / 2 + 0.19, D / 2 + 0.09, H - 0.08], [-W / 2 + 0.19, D / 2 + 0.25, H - 0.08], 0.01, 8);
      b.boite("~manche", W / 2 - 0.45, -0.05, H, W / 2 - 0.17, -0.025, H + 0.025);
      b.boite("~outil", W / 2 - 0.2, -0.09, H, W / 2 - 0.16, 0.01, H + 0.03);
    },
    rayonnage: function (b, W, D, H) {
      [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { var x = sx * (W / 2 - 0.018), y = sy * (D / 2 - 0.018); b.boite("galva", x - 0.018, y - 0.018, 0, x + 0.018, y + 0.018, H); }); });
      for (var k = 0; k < 5; k++) {
        var z = 0.1 + k * (H - 0.12) / 4;
        b.boite("galva", -W / 2, -D / 2, z - 0.02, W / 2, D / 2, z);
        if (k < 4) {
          var x = -W / 2 + 0.03;
          while (x < W / 2 - 0.2) { var lw = 0.22 + 0.15 * b.hasard(), h = 0.12 + 0.12 * b.hasard(); if (x + lw > W / 2 - 0.03) break; b.boite(b.hasard() < 0.6 ? "~bac" : "~bac2", x, -D / 2 + 0.03, z, x + lw, D / 2 - 0.03, z + h); x += lw + 0.03; }
        }
      }
    },
    servante: function (b, W, D, H) {
      b.ronde("rouge", -W / 2, -D / 2, 0.1, W / 2, D / 2, H - 0.03, 0.01);
      b.boite("noir", -W / 2 - 0.005, -D / 2 - 0.005, H - 0.03, W / 2 + 0.005, D / 2 + 0.005, H);
      var n = 5, h = (H - 0.2) / n;
      for (var i = 0; i < n; i++) {
        var z = 0.13 + i * h;
        b.boite("joint", -W / 2 + 0.015, D / 2 - 0.001, z - 0.002, W / 2 - 0.015, D / 2 + 0.0015, z + 0.002);
        b.poignee("inox", 0, z + h - 0.03, W * 0.7, false, D / 2);
      }
      [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) {
        var x = sx * (W / 2 - 0.06), y = sy * (D / 2 - 0.06);
        b.tube("noir", [x - 0.016, y, 0.045], [x + 0.016, y, 0.045], 0.045, 12);
        b.boite("galva", x - 0.02, y - 0.012, 0.045, x + 0.02, y + 0.012, 0.1);
      }); });
    },
    panneau: function (b, W, D, H) {
      b.boite("isorel", -W / 2, -D / 2, 0, W / 2, D / 2, H);
      var y = D / 2;
      b.boite("~manche", -W / 2 + 0.12, y + 0.005, 0.2, -W / 2 + 0.145, y + 0.03, 0.5); b.boite("~outil", -W / 2 + 0.08, y + 0.003, 0.5, -W / 2 + 0.19, y + 0.032, 0.535);
      [0, 1, 2].forEach(function (k) { var x = -W / 2 + 0.3 + k * 0.06; b.tube("~manche" + (k === 1 ? "3" : "2"), [x, y + 0.02, 0.4], [x, y + 0.02, 0.5], 0.013, 8); b.tube("~outil", [x, y + 0.02, 0.22], [x, y + 0.02, 0.4], 0.003, 6); });
      b.boite("~outil", 0.05, y + 0.004, 0.3, 0.4, y + 0.006, 0.42); b.boite("~manche", 0.4, y + 0.002, 0.28, 0.52, y + 0.03, 0.44);
      b.boite("~outil", W / 2 - 0.25, y + 0.004, 0.12, W / 2 - 0.23, y + 0.01, 0.6); b.boite("~outil", W / 2 - 0.25, y + 0.004, 0.58, W / 2 - 0.05, y + 0.01, 0.6);
    },
    etagerem: function (b, W, D, H) {
      [0, H * 0.6].forEach(function (z, k) {
        b.boite("bois", -W / 2, -D / 2, z, W / 2, D / 2, z + 0.025);
        [-1, 1].forEach(function (sx) { var x = sx * (W / 2 - 0.12); b.boite("metal", x - 0.008, -D / 2, z - 0.12, x + 0.008, -D / 2 + 0.006, z); b.boite("metal", x - 0.008, -D / 2, z - 0.006, x + 0.008, D / 2 - 0.04, z); });
        if (k === 0) livres(b, -W / 2 + 0.05, W * 0.15, D / 2, z + 0.025, H * 0.55); else { plante(b, W / 2 - 0.15, 0, z + 0.025, 0.24); vase(b, -W / 2 + 0.15, 0, z + 0.025, 0.18); }
      });
    },
    dressing: function (b, W, D, H) {
      var e = 0.02, zr = H - 0.38;
      b.boite("laque", -W / 2, -D / 2, 0, -W / 2 + e, D / 2, H); b.boite("laque", W / 2 - e, -D / 2, 0, W / 2, D / 2, H);
      b.boite("laque", -W / 2 + e, -D / 2, H - e, W / 2 - e, D / 2, H); b.boite("laque", -W / 2 + e, -D / 2, H - 0.32, W / 2 - e, D / 2, H - 0.3);
      b.boite("laque", -W / 2 + e, -D / 2, 0, W / 2 - e, D / 2, 0.06);
      b.tube("inox", [-W / 2 + e, 0, zr], [W / 2 - e, 0, zr], 0.012, 10);
      var x = -W / 2 + 0.06;
      while (x < W / 2 - 0.08) {
        var L = 0.6 + 0.45 * b.hasard(), k = 1 + Math.floor(b.hasard() * 5);
        b.ronde("~vet" + k, x - 0.012, -D / 2 + 0.05, zr - 0.02 - L, x + 0.012, D / 2 - 0.05, zr - 0.02, 0.01, 1);
        x += 0.045 + 0.03 * b.hasard();
      }
      for (var p = -W / 2 + 0.1; p < W / 2 - 0.3; p += 0.35) for (var j = 0; j < 3; j++) b.ronde("~vet" + (1 + (j + Math.round(p * 7)) % 5), p, -D / 2 + 0.08, H - 0.3 + j * 0.05, p + 0.28, D / 2 - 0.08, H - 0.3 + (j + 1) * 0.05 - 0.004, 0.012, 1);
    },
    chaussures: function (b, W, D, H) {
      caisson(b, W, D, 0.04, H - 0.02, [{ z0: H / 2, z1: H - 0.02, p: "h" }, { z0: 0.04, z1: H / 2, p: "h" }]);
      b.boite("bois", -W / 2 - 0.005, -D / 2, H - 0.02, W / 2 + 0.005, D / 2 + 0.01, H);
      b.boite("facade", -W / 2 + 0.01, -D / 2, 0, W / 2 - 0.01, D / 2 - 0.04, 0.04);
      plante(b, W / 2 - 0.12, 0, H, 0.25);
    },
    echelle: function (b, W, D, H) {
      function yRail(z) { return D / 2 - 0.03 - (D - 0.06) * z / H; }
      [-1, 1].forEach(function (sx) { b.tube("bois", [sx * (W / 2 - 0.02), yRail(0), 0], [sx * (W / 2 - 0.02), yRail(H), H], 0.018, 8); });
      for (var k = 0; k < 4; k++) {
        var z = 0.18 + k * (H - 0.4) / 3, yr = yRail(z), dk = Math.max(0.16, (D - 0.04) * (1 - k / 4.2));
        b.boite("bois", -W / 2 + 0.035, yr - dk, z, W / 2 - 0.035, yr + 0.015, z + 0.02);
        if (k === 0) livres(b, -W / 2 + 0.06, W / 2 - 0.1, yr + 0.01, z + 0.02, 0.3);
        else if (k === 2) plante(b, 0, yr - dk / 2, z + 0.02, 0.22);
        else if (k === 1) vase(b, -W / 4, yr - dk / 2, z + 0.02, 0.18);
      }
    },
    plafonnier: function (b, W, D, H) { b.tour("lampe", 0, 0, 0, [[0, 0], [W * 0.38, 0], [W / 2, H * 0.4], [W / 2, H], [0, H]], 28); },
    suspension: function (b, W, D, H, S, o) {
      var cord = o && o.cordon ? o.cordon : 0.55;
      b.tube("noir", [0, 0, H], [0, 0, H + cord], 0.003, 6);
      b.tour("metal", 0, 0, 0, [[W / 2, 0], [W / 2, 0.015], [0.04, H], [0.02, H]], 28);
      b.boule("lampe", 0, 0, 0.06, 0.045, 0.045, 0.05, 8);
    },
    spot: function (b, W, D, H) { b.tour("inox", 0, 0, -0.002, [[W / 2, 0], [W / 2, 0.004], [0, 0.004]], 16); b.cyl("lampe", 0, 0, -0.003, H, W * 0.35, 16); },
    reglette: function (b, W, D, H) { b.boite("blanc", -W / 2, -D / 2, 0.01, W / 2, D / 2, H); b.boite("lampe", -W / 2 + 0.01, -D / 2 + 0.008, 0, W / 2 - 0.01, D / 2 - 0.008, 0.01); },
    applique: function (b, W, D, H) {
      b.boite("metal", -0.04, -D / 2, 0.02, 0.04, -D / 2 + 0.012, 0.12);
      b.tube("metal", [0, -D / 2 + 0.012, 0.07], [0, 0, 0.07], 0.006, 8);
      b.tour("abat", 0, 0.01, 0.0, [[0.07, 0], [0.05, H]], 20);
    },
    ruban: function (b, W, D) { b.boite("lampe", -W / 2, -D / 2, 0, W / 2, D / 2, 0.004); },
    lampadaire: function (b, W, D, H) {
      b.tour("metal", 0, 0, 0, [[0, 0], [0.14, 0], [0.14, 0.012], [0.1, 0.025], [0, 0.025]], 24);
      b.tube("metal", [0, 0, 0.02], [0, 0, H - 0.25], 0.011, 8);
      b.tour("abat", 0, 0, H - 0.3, [[0.18, 0], [0.15, 0.3]], 28);
    },

    // ---- équipements du logement (salle de bain, cuisine, chauffage)
    evier: function (b, W, D, H) {
      H = H || 0.9;
      var zt = basCuisine(b, W, D, H, true), sx = -W / 4, sy = 0.03;
      b.dalle("plan", -W / 2, -D / 2, W / 2, D / 2 + 0.02, zt, H, { cx: sx, cy: sy, rx: 0.24, ry: 0.19, e: 10 });
      b.cuve("inox", sx, sy, H, 0.24, 0.19, 10, [[1, 0], [1, -0.16], [0.95, -0.19], [0.85, -0.2], [0, -0.2]]);
      b.tour("inox", sx, -D / 2 + 0.08, H, [[0, 0], [0.028, 0], [0.024, 0.05], [0, 0.05]], 14);
      b.tube("inox", [sx, -D / 2 + 0.08, H + 0.04], [sx, -D / 2 + 0.08, H + 0.3], 0.012, 10);
      b.tube("inox", [sx, -D / 2 + 0.08, H + 0.3], [sx, -D / 2 + 0.26, H + 0.3], 0.012, 10);
      b.tube("inox", [sx, -D / 2 + 0.26, H + 0.3], [sx, -D / 2 + 0.26, H + 0.25], 0.012, 10);
      b.tube("inox", [sx + 0.02, -D / 2 + 0.08, H + 0.07], [sx + 0.08, -D / 2 + 0.08, H + 0.1], 0.006, 8);
    },
    lavabo: function (b, W, D) {
      var zt = 0.85, rx = W * 0.36, ry = D * 0.3;
      caisson(b, W, D, 0.35, zt - 0.03, [{ z0: 0.35, z1: zt - 0.03, p: "h" }], { mat: "bois", fac: "bois", sansDessus: true });
      b.dalle("ceram", -W / 2, -D / 2, W / 2, D / 2 + 0.01, zt - 0.03, zt, { cx: 0, cy: 0.02, rx: rx, ry: ry, e: 2.6 });
      b.cuve("ceram", 0, 0.02, zt, rx, ry, 2.6, [[1, 0], [0.96, -0.04], [0.82, -0.1], [0.55, -0.14], [0, -0.15]]);
      b.tour("inox", 0, -D / 2 + 0.06, zt, [[0, 0], [0.022, 0], [0.02, 0.12], [0, 0.12]], 14);
      b.tube("inox", [0, -D / 2 + 0.06, zt + 0.11], [0, -D / 2 + 0.17, zt + 0.1], 0.01, 10);
      b.tube("inox", [0.005, -D / 2 + 0.05, zt + 0.12], [0.005, -D / 2 + 0.11, zt + 0.15], 0.005, 8);
    },
    wc: function (b, W, D) {
      b.ronde("ceram", -0.19, -D / 2, 0.42, 0.19, -D / 2 + 0.17, 0.8, 0.02);
      b.cyl("inox", 0, -D / 2 + 0.085, 0.8, 0.806, 0.03, 16);
      b.ronde("ceram", -0.11, -D / 2 + 0.16, 0, 0.11, D / 2 - 0.2, 0.3, 0.05);
      b.tour("ceram", 0, 0.06, 0.25, [[0.1, 0], [0.17, 0.08], [0.18, 0.15], [0.18, 0.16]], 24, 1, 1.35);
      b.tour("blanc", 0, 0.06, 0.41, [[0.183, 0], [0.183, 0.012], [0.17, 0.025], [0, 0.025]], 24, 1, 1.35);
    },
    douche: function (b, W, D) {
      b.ronde("ceramsol", -W / 2, -D / 2, 0, W / 2, D / 2, 0.05, 0.01);
      b.cyl("inox", 0, 0, 0.05, 0.053, 0.05, 16);
      b.boite("verre", -W / 2, D / 2 - 0.012, 0.05, W * 0.1, D / 2 - 0.004, 2.0);
      b.boite("inox", -W / 2, D / 2 - 0.015, 1.98, W * 0.1, D / 2, 2.0);
      b.tube("inox", [W / 2 - 0.1, -D / 2 + 0.03, 0.9], [W / 2 - 0.1, -D / 2 + 0.03, 2.0], 0.012, 10);
      b.tube("inox", [W / 2 - 0.1, -D / 2 + 0.03, 1.98], [W / 2 - 0.1, -D / 2 + 0.25, 1.98], 0.01, 10);
      b.tour("inox", W / 2 - 0.1, -D / 2 + 0.3, 1.95, [[0, 0], [0.1, 0], [0.1, 0.012], [0, 0.03]], 24);
      b.boite("inox", W / 2 - 0.17, -D / 2, 1.0, W / 2 - 0.03, -D / 2 + 0.06, 1.07);
    },
    baignoire: function (b, W, D, H) {
      H = H || 0.55;
      b.boite("ceram", -W / 2, -D / 2, 0, W / 2, D / 2, H - 0.02, "h");
      b.dalle("ceram", -W / 2, -D / 2, W / 2, D / 2, H - 0.02, H, { cx: 0.04, cy: 0, rx: W / 2 - 0.11, ry: D / 2 - 0.08, e: 5 });
      b.cuve("ceram", 0.04, 0, H, W / 2 - 0.11, D / 2 - 0.08, 5, [[1, 0], [0.97, -0.15], [0.9, -0.33], [0.78, -0.4], [0, -0.42]]);
      b.tube("inox", [-W / 2 + 0.06, 0, H], [-W / 2 + 0.06, 0, H + 0.08], 0.012, 10);
      b.tube("inox", [-W / 2 + 0.06, 0, H + 0.08], [-W / 2 + 0.16, 0, H + 0.08], 0.012, 10);
    },
    "lave-linge": function (b, W, D, H) {
      H = H || 0.85;
      b.ronde("blanc", -W / 2, -D / 2, 0.01, W / 2, D / 2, H, 0.012);
      b.tube("~outil", [0, D / 2 - 0.005, 0.42], [0, D / 2 + 0.03, 0.42], 0.2, 28);
      b.tube("noir", [0, D / 2, 0.42], [0, D / 2 + 0.034, 0.42], 0.155, 28);
      b.boite("~outil", -W / 2 + 0.03, D / 2 - 0.002, H - 0.11, -W / 2 + 0.2, D / 2 + 0.003, H - 0.04);
      b.tube("~outil", [W / 2 - 0.1, D / 2, H - 0.075], [W / 2 - 0.1, D / 2 + 0.02, H - 0.075], 0.025, 16);
    },
    "chauffe-eau": function (b, W, D, H) {
      var r = Math.min(W, D) / 2 * 0.95; H = H || 1.4;
      b.tour("blanc", 0, 0, 0.3, [[0, 0], [r * 0.85, 0], [r, 0.06], [r, H - 0.36], [r * 0.85, H - 0.3], [0, H - 0.3]], 28);
      b.tube("~manche3", [-0.07, 0, 0.3], [-0.07, 0, 0.05], 0.011, 8); b.tube("bleu", [0.07, 0, 0.3], [0.07, 0, 0.05], 0.011, 8);
    },
    radiateur: function (b, W, D, H) {
      var z0 = 0.15, n = Math.max(4, Math.round(W / 0.05));
      for (var i = 0; i < n; i++) { var x = -W / 2 + (i + 0.5) * W / n; b.ronde("blanc", x - 0.018, -D / 2 + 0.02, z0, x + 0.018, D / 2, z0 + H, 0.008, 1); }
      b.boite("blanc", -W / 2, -D / 2 + 0.02, z0 + H - 0.005, W / 2, D / 2, z0 + H);
      b.tube("inox", [W / 2 + 0.03, 0, z0 - 0.1], [W / 2 + 0.03, 0, z0 + 0.05], 0.012, 10);
      b.tour("blanc", W / 2 + 0.03, 0, z0 + 0.05, [[0.022, 0], [0.022, 0.07], [0, 0.07]], 14);
    },
    chaudiere: function (b, W, D, H) {
      var z0 = 0.9;
      b.ronde("blanc", -W / 2, -D / 2, z0, W / 2, D / 2, z0 + H, 0.02);
      b.boite("noir", -0.08, D / 2, z0 + 0.06, 0.08, D / 2 + 0.003, z0 + 0.12);
      [-0.12, -0.04, 0.04, 0.12].forEach(function (x, i) { b.tube(i === 0 ? "~manche3" : i === 3 ? "bleu" : "inox", [x, 0, z0], [x, 0, z0 - 0.3], 0.011, 8); });
    }
  };

  // Construit un meuble à ses cotes (cm) ; rend ses morceaux par matière, en mètres, dans le repère du meuble.
  function construire(type, wcm, dcm, hcm, o) {
    o = o || {};
    var f = F[type]; if (!f) return null;
    var S = STYLES[o.style] || STYLES.scandinave;
    var graine = 7; for (var i = 0; i < type.length; i++) graine = (graine * 31 + type.charCodeAt(i)) % 2147483647;
    graine = (graine + Math.round(wcm * 13 + dcm * 7 + hcm * 3) + (o.graine || 0)) % 2147483647 || 1;
    var b = chantier(graine);
    b.cadre = !/^(industriel|contemporain|moderne|minimaliste)$/.test(o.style || "");   // façades à cadre, ou pleines pour les styles sobres
    f(b, (wcm || 60) / 100, (dcm || 60) / 100, (hcm || 80) / 100, S, o);
    return { parts: b.parts, matieres: matieres(o.style) };
  }

  window.Mobilier = {
    STYLES: STYLES, construire: construire, connu: function (t) { return !!F[t]; },
    types: function () { return Object.keys(F); }
  };
})();
