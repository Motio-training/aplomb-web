// « Le plafond en 3D » : le plafond suspendu d'une pièce, monté étape par étape avec le moteur d'Aplomb.
// La pose vient de Calepin.calculer (calepin.js) : mêmes rails, fourrures, suspentes, raccords, plaques et vis que le
// plan de « Chez toi ». Sans pièce dans « Mon plan », PlafondPiece.exemple() donne celle du guide, 4 × 3 m.
// Cotes, matières et lumières : celles des schémas du guide (3d/schemas/s_plafond.py et s_plafond_vues.py).
//
// Repère de travail : mètres, a le long des fourrures, b en travers, z = 0 au trait de niveau (dessous des rails,
// dessus des plaques). Un seul groupe amène le tout dans la scène : tourné comme la pièce, centré, agrandi GRAND fois
// (de près, le moteur garde ainsi des ombres nettes et le sens normal des gestes).
"use strict";
var PlafondPiece = (function () {
  var A = window.Aplomb3D, T = window.THREE;
  var GRAND = 4, MUR = 0.2, BAS = -0.65, EP = 0.0006;
  var SOLIVE = { l: 0.07, h: 0.18, z: 0.075 };           // section, et vide entre les fourrures et le bois
  var TROUS = []; for (var zt = 18.61; zt < 160; zt += 14.06) TROUS.push(zt);

  // ------------------------------------------------------------ la pièce d'exemple (guides-src/plafond_suspendu.py), en cm
  function exemple() {
    var P = 300, fourrures = [], suspentes = [], bout = [300, 100, 300, 100, 300];
    [50, 100, 150, 200, 250].forEach(function (y, i) {
      fourrures.push({ v: P - y, u0: 0, u1: 400, raccords: [bout[i]] });
      [20, 140, 260, 380, bout[i] === 300 ? 320 : 80].forEach(function (u) { suspentes.push({ u: u, v: P - y }); });
    });
    return {
      piece: { nom: "Exemple", coins: [{ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 400, y: P }, { x: 0, y: P }], equipements: [] },
      sol: 90, ux: 1, uy: 0, vx: 0, vy: 1, u0: 0, u1: 400, v0: 0, v1: P, poly: [[0, 0], [400, 0], [400, P], [0, P]],
      solives: [20, 80, 140, 200, 260, 320, 380].map(function (u) { return { u: u, v0: 0, v1: P }; }),
      fourrures: fourrures, suspentes: suspentes, montee: 3,
      morceaux: [[0, 0, 120, 250], [0, 250, 120, 50], [120, 0, 120, 50], [120, 50, 120, 250], [240, 0, 120, 250], [240, 250, 120, 50], [360, 0, 40, 50], [360, 50, 40, 250]].map(function (m) {
        var x = m[0], v = P - m[1] - m[3], l = m[2], h = m[3];
        return { u: x, v: v, larg: l, long: h, forme: [[x, v], [x + l, v], [x + l, v + h], [x, v + h]] };
      })
    };
  }

  // ------------------------------------------------------------ petites géométries
  function hasard(g) { return function () { g = (g + 0x6D2B79F5) | 0; var t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function tri(g, a, b, c) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    [a, b, c].forEach(function (q) { g.p.push(q[0], q[1], q[2]); g.n.push(n[0], n[1], n[2]); });
  }
  // Un carreau tourné vers « vers ».
  function carreau(g, a, b, c, d, vers) {
    var ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
    if ((uy * vz - uz * vy) * vers[0] + (uz * vx - ux * vz) * vers[1] + (ux * vy - uy * vx) * vers[2] < 0) { var t = b; b = d; d = t; }
    tri(g, a, b, c); tri(g, a, c, d);
  }
  function v2(l) { return l.map(function (q) { return new T.Vector2(q[0], q[1]); }); }
  function aire(l) { var s = 0; l.forEach(function (a, i) { var b = l[(i + 1) % l.length]; s += a[0] * b[1] - b[0] * a[1]; }); return s / 2; }
  // Un polygone à plat, à la hauteur z, vu de dessous (bas) ou de dessus.
  function plat(g, pts, z, bas) {
    if (pts.length < 3 || Math.abs(aire(pts)) < 1e-7) return;
    var l = aire(pts) < 0 ? pts.slice().reverse() : pts;
    T.ShapeUtils.triangulateShape(v2(l), []).forEach(function (t) {
      var q = t.map(function (i) { return [l[i][0], l[i][1], z]; });
      if (bas) tri(g, q[0], q[2], q[1]); else tri(g, q[0], q[1], q[2]);
    });
  }
  // Une section fermée [(x, z)] menée d'un bout (fonction p0) à l'autre (p1) ; bouts : fermer aux deux extrémités.
  function mener(g, sec, p0, p1, bouts) {
    if (aire(sec) < 0) sec = sec.slice().reverse();
    var o = new T.Vector3().fromArray(p0([0, 0])), e = function (q, f) { return new T.Vector3().fromArray(f(q)).sub(o); };
    var direct = e([1, 0], p0).cross(e([0, 1], p0)).dot(e([0, 0], p1)) > 0;
    sec.forEach(function (a, i) {
      var b = sec[(i + 1) % sec.length], q = [p0(a), p0(b), p1(b), p1(a)]; if (!direct) q.reverse();
      tri(g, q[0], q[1], q[2]); tri(g, q[0], q[2], q[3]);
    });
    if (bouts) T.ShapeUtils.triangulateShape(v2(sec), []).forEach(function (t) {
      var a = sec[t[0]], b = sec[t[1]], c = sec[t[2]];
      if (direct) { tri(g, p0(a), p0(c), p0(b)); tri(g, p1(a), p1(b), p1(c)); } else { tri(g, p0(a), p0(b), p0(c)); tri(g, p1(a), p1(c), p1(b)); }
    });
  }
  // Une ligne pliée -> la section d'une tôle d'épaisseur e ; arrondir : ses plis au rayon r.
  function arrondir(l, r, n) {
    var s = [l[0]];
    for (var i = 1; i < l.length - 1; i++) {
      var p = l[i], a = l[i - 1], b = l[i + 1], da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]), ka = Math.min(r / da, 0.45), kb = Math.min(r / db, 0.45);
      for (var k = 0; k <= n; k++) {
        var t = k / n, u = 1 - t;
        s.push([0, 1].map(function (c) { return u * u * (p[c] + (a[c] - p[c]) * ka) + 2 * u * t * p[c] + t * t * (p[c] + (b[c] - p[c]) * kb); }));
      }
    }
    return s.concat([l[l.length - 1]]);
  }
  function tole(l, e) {
    var g = [], d = [];
    l.forEach(function (p, i) {
      function nor(a, b) { var x = b[0] - a[0], y = b[1] - a[1], k = Math.hypot(x, y) || 1; return [-y / k, x / k]; }
      var n1 = i ? nor(l[i - 1], p) : nor(p, l[i + 1]), n2 = i < l.length - 1 ? nor(p, l[i + 1]) : n1, k = e / 2 / Math.max(0.3, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
      var x = (n1[0] + n2[0]) * k, y = (n1[1] + n2[1]) * k;
      g.push([p[0] + x, p[1] + y]); d.push([p[0] - x, p[1] - y]);
    });
    return g.concat(d.reverse());
  }
  function mm(l) { return l.map(function (q) { return [q[0] / 1000, q[1] / 1000]; }); }

  // Rail de rive R 30/28 : aile large en bas, dos contre le mur (x = 0).
  var RAIL = mm(tole(arrondir([[30, 0.3], [0.3, 0.3], [0.3, 18.2], [22, 18.2]], 0.8, 2), 0.6));
  // Fourrure F530, 47 × 17 : dos plat en bas avec ses deux filets, lèvres rentrées en haut.
  var FOURRURE = (function () {
    var a = 23.2, h = 16.7, b = 0.3, f = arrondir([[-a + 1, h - 1.05], [-a + 3.4, h - 1.05], [-a + 3.4, h], [-a, h], [-a, 9]], 0.5, 2).slice(0, -1);
    f = f.concat(arrondir([[-a, 9], [-a, b], [-17.5, b]], 2, 3), [[-16.3, b], [-14.8, b + 0.38], [-13.3, b]]);
    return mm(tole(f.concat(f.slice().reverse().map(function (q) { return [-q[0], q[1]]; })), 0.6)).map(function (q) { return [q[0], q[1] + EP]; });
  })();
  var ECLISSE = mm(tole(arrondir([[-21.6, 2], [-21.6, 15], [21.6, 15], [21.6, 2]], 1, 2), 1));

  function propre(g, pli) {   // plis vifs gardés, arrondis lissés
    var n = T.BufferGeometryUtils && T.BufferGeometryUtils.toCreasedNormals;
    return n ? n(g, pli) : g;
  }
  function geo(g, fil) { return A.geometrie(new Float32Array(g.p), g.n, fil); }

  // La suspente pour bois (3d/suspente_reelle.py) : contour, trous tous les 14 mm, contre le flanc de la solive (a = 0).
  function suspenteBois() {
    var c = [[0, 9], [0.6, 8.5], [3.2, 3.6], [6.2, 0.6], [9.6, 0], [14.1, 1.1], [17.9, 3.9], [20.1, 7], [20.9, 10.2], [20.5, 10.9], [17.7, 11.3], [17.3, 12.2], [17.9, 13.2],
      [20.9, 13.5], [20.7, 17.1], [19.4, 18.4], [16.4, 18.8], [14.1, 20.9], [13, 24.2], [12.6, 29.7], [12.4, 103.9], [12.2, 161.3], [11.7, 165.6], [10, 168], [7, 168.8], [0, 168.8]];
    var s = new T.Shape(v2(mm(c.slice(1, -1).concat(c.slice(1, -1).reverse().map(function (q) { return [-q[0], q[1]]; })))));
    TROUS.forEach(function (z) { var h = new T.Path(); h.absarc(0, z / 1000, 0.00207, 0, 2 * Math.PI, true); s.holes.push(h); });
    var g = new T.ExtrudeGeometry(s, { depth: 0.0011, bevelEnabled: false, curveSegments: 3 }).toNonIndexed(), l = { p: [], n: [] };
    [-7.7, 7.7].forEach(function (x) { mener(l, mm([[x - 1.1, 1.05], [x - 0.5, 1.7], [x + 0.5, 1.7], [x + 1.1, 1.05]]), function (q) { return [q[0], 0.022, q[1]]; }, function (q) { return [q[0], 0.158, q[1]]; }, true); });   // les deux nervures
    var M = new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0)).setPosition(0, 0, 0.005);
    var P = Array.from(g.attributes.position.array).concat(l.p), N = Array.from(g.attributes.normal.array).concat(l.n), v = new T.Vector3();
    for (var i = 0; i < P.length; i += 3) { v.fromArray(P, i).applyMatrix4(M).toArray(P, i); v.fromArray(N, i).transformDirection(M).toArray(N, i); }
    return geo({ p: P, n: N });
  }
  // Sous une dalle : une patte clipsée dans la fourrure et sa tige filetée.
  function suspenteBeton() {
    var g = { p: [], n: [] }, rond = [];
    mener(g, mm(tole(arrondir([[-20, 8], [-20, 15.4], [20, 15.4], [20, 8]], 1.5, 2), 1.2)), function (q) { return [-0.022, q[0], q[1]]; }, function (q) { return [0.022, q[0], q[1]]; }, true);
    for (var i = 0; i < 10; i++) rond.push([0.003 * Math.cos(i * Math.PI / 5), 0.003 * Math.sin(i * Math.PI / 5)]);
    mener(g, rond, function (q) { return [q[0], q[1], 0.012]; }, function (q) { return [q[0], q[1], 0.31]; });
    var ecrou = [0, 1, 2, 3, 4, 5].map(function (k) { return [0.0058 * Math.cos(k * Math.PI / 3), 0.0058 * Math.sin(k * Math.PI / 3)]; });
    mener(g, ecrou, function (q) { return [q[0], q[1], 0.016]; }, function (q) { return [q[0], q[1], 0.021]; }, true);
    return propre(geo(g), 0.6);
  }
  function raccord() {
    var g = { p: [], n: [] };
    mener(g, ECLISSE, function (q) { return [-0.045, q[0], q[1] + EP]; }, function (q) { return [0.045, q[0], q[1] + EP]; }, true);
    [-1, 1].forEach(function (s) { mener(g, mm([[-2.2, 2.4], [2.2, 2.4], [2.2, 8], [-2.2, 8]]), function (q) { return [q[0], s * 0.0219, q[1]]; }, function (q) { return [q[0], s * 0.0238, q[1]]; }, true); });   // le picot où butent les fourrures
    return propre(geo(g), 0.6);
  }
  // Une tête de vis vue de dessus (+z), empreinte cruciforme foncée (couleur des sommets).
  function tete() {
    var g = { p: [], n: [] }, n = 14, k, R = [[4.2, -0.3], [4.1, 0.25], [2.9, 0.45], [0, 0.4]], c = [];
    function r(i, j) { var a = 2 * Math.PI * j / n; return [R[i][0] * Math.cos(a) / 1000, R[i][0] * Math.sin(a) / 1000, R[i][1] / 1000]; }
    for (var j = 0; j < n; j++) for (k = 0; k < 3; k++) { tri(g, r(k, j), r(k, j + 1), r(k + 1, j)); if (k < 2) tri(g, r(k, j + 1), r(k + 1, j + 1), r(k + 1, j)); }
    var clair = g.p.length;
    [[2.3, 0.45], [0.45, 2.3]].forEach(function (d) { carreau(g, [-d[0] / 1000, -d[1] / 1000, 0.00052], [d[0] / 1000, -d[1] / 1000, 0.00052], [d[0] / 1000, d[1] / 1000, 0.00052], [-d[0] / 1000, d[1] / 1000, 0.00052], [0, 0, 1]); });
    for (k = 0; k < g.p.length; k++) c.push(k < clair ? 1 : 0.06);
    var G = geo(g); G.setAttribute("color", new T.BufferAttribute(new Float32Array(c), 3)); return G;
  }
  function touche() {   // une touche d'enduit sur une vis
    var g = { p: [], n: [] }, R = hasard(11), l = []; for (var i = 0; i < 11; i++) { var r = 0.021 * (0.86 + 0.28 * R()), a = i * 2 * Math.PI / 11; l.push([r * Math.cos(a), r * Math.sin(a)]); }
    plat(g, l, 0); return geo(g);
  }

  // Garde d'un polygone la partie où (q[k] - lim) * s >= 0.
  function couper(poly, k, lim, s) {
    var r = [];
    poly.forEach(function (a, i) {
      var b = poly[(i + 1) % poly.length], da = (a[k] - lim) * s, db = (b[k] - lim) * s;
      if (da >= 0) r.push(a);
      if ((da >= 0) !== (db >= 0)) { var t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    });
    return r;
  }

  // ------------------------------------------------------------ la construction
  function construire(V, c, VUES) {
    var p = c.piece, xs = p.coins.map(function (q) { return q.x; }), ys = p.coins.map(function (q) { return q.y; });
    var X0 = Math.min.apply(null, xs), Y1 = Math.max.apply(null, ys), W = (Math.max.apply(null, xs) - X0) / 100, H = (Y1 - Math.min.apply(null, ys)) / 100;
    var phi = Math.atan2(-c.uy, c.ux), beton = c.sol == null, HAUT = beton ? 0.31 : SOLIVE.z + SOLIVE.h;
    // Travail (a = u, b = -v, en m) -> pièce (x à droite, y vers le fond, depuis le coin) -> scène (centrée, agrandie).
    var place = new T.Matrix4().makeRotationZ(phi).setPosition(-X0 / 100, Y1 / 100, 0);
    var S = new T.Matrix4().makeScale(GRAND, GRAND, GRAND).multiply(new T.Matrix4().makeTranslation(-W / 2, -H / 2, 0)).multiply(place);
    var racine = new T.Group(); racine.matrixAutoUpdate = false; racine.matrix.copy(S);
    function L(q) { return [q[0] / 100, -q[1] / 100]; }
    function dansPiece(a, b) { var q = new T.Vector3(a, b, 0).applyMatrix4(place); return [q.x, q.y]; }

    // Matières, nommées comme dans les schémas.
    function mat(nom, creux) {
      var f = nom.split("|"), m = f[0].split(":"); if (m[0] !== "maison") return Biblio.matiere(V, nom, null, creux);
      return V.matiere(m[1], f[1], { echelle: f[2] ? +f[2] : undefined, cle: "plat" });
    }
    var ZINC = "acier_satine|#a1a7a8", GALVA = "acier_satine|#a8afb0", BETON = "maison:beton|#a89e8f|0.5", VIS = "acier_noir|#58585c", CARTON = "carton_placo|#c5c3c3", PLATRE = "platre|#edebe3", ENDUIT = "platre|#ebe9e6";

    // Des triangles rangés par étape et par matière : un seul objet à dessiner pour chacun. o : drapeaux du moteur.
    var lots = {};
    function lot(etape, nom, o) {
      o = o || {}; var k = etape + nom + (o.id || "") + (o.fin || "");
      return lots[k] || (lots[k] = { p: [], n: [], etape: etape, nom: nom, o: o });
    }
    // Les pièces répétées (vis, suspentes, raccords) : une seule géométrie, une matrice par exemplaire.
    function repeter(g, m, M, etape, fin, ombre) {
      if (!M.length) return null;
      var o = new T.InstancedMesh(g, m, M.length); M.forEach(function (x, i) { o.setMatrixAt(i, x); });
      o.castShadow = ombre !== false; o.receiveShadow = true; o.userData = { etape: etape, matiere: m }; if (fin) o.userData.fin = fin;
      racine.add(o); return o;
    }
    // Matrice : l'axe z de l'objet vers « vers », tourné de t autour, posé en o.
    function pose(o, vers, t) {
      var z = new T.Vector3().fromArray(vers), x = Math.abs(z.z) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1).cross(z).normalize(), y = new T.Vector3().crossVectors(z, x);
      return new T.Matrix4().makeBasis(x, y, z).setPosition(o[0], o[1], o[2]).multiply(new T.Matrix4().makeRotationZ(t || 0));
    }

    // Le contour, dans le sens direct ; dec(i, d) : le coin i décalé de d vers la pièce (d < 0 : dehors), en onglet.
    var poly = c.poly.map(L); poly = poly.filter(function (q, i) { var r = poly[(i + 1) % poly.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > 0.005; });
    if (aire(poly) < 0) poly.reverse();
    var N = poly.length, dans = poly.map(function (a, i) { var b = poly[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    function dec(i, d) { i = (i + N) % N; var n = dans[(i + N - 1) % N], m = dans[i], k = d / Math.max(0.25, 1 + n[0] * m[0] + n[1] * m[1]); return [poly[i][0] + (n[0] + m[0]) * k, poly[i][1] + (n[1] + m[1]) * k]; }
    var dehors = poly.map(function (_, i) { return dec(i, -MUR); });
    function plan(o, n) {   // le plan du moteur : la face s'efface quand l'œil passe derrière
      var q = new T.Vector3().fromArray(o).applyMatrix4(S), m = new T.Vector3().fromArray(n).transformDirection(S); return [m.x, m.y, m.z, -m.dot(q)];
    }

    // ---- la maquette : murs coupés, solives et plancher (ou dalle)
    var vis = [], visSus = [], DESSOUS = { id: "haut", plan: plan([0, 0, HAUT], [0, 0, -1]) }, R = hasard(8);
    poly.forEach(function (a, i) {
      var j = (i + 1) % N, b = poly[j], e = dehors[i], f = dehors[j], n = dans[i], vers = [n[0], n[1], 0], o = { id: "m" + i, plan: plan([a[0], a[1], 0], vers), ombre: false };
      function h(q, z) { return [q[0], q[1], z]; }
      var g = lot(0, "maison:enduit|#dbd4c4|0.6", o), t = lot(0, BETON, o);
      carreau(g, h(a, BAS), h(b, BAS), h(b, HAUT), h(a, HAUT), vers);
      carreau(t, h(a, BAS), h(b, BAS), h(f, BAS), h(e, BAS), [0, 0, -1]); carreau(t, h(a, HAUT), h(b, HAUT), h(f, HAUT), h(e, HAUT), [0, 0, 1]);
      var l = [(b[0] - a[0]), (b[1] - a[1]), 0], r = [-l[0], -l[1], 0];
      carreau(t, h(a, BAS), h(e, BAS), h(e, HAUT), h(a, HAUT), r); carreau(t, h(b, BAS), h(f, BAS), h(f, HAUT), h(b, HAUT), l);
      // la tranche du plancher (ou de la dalle)
      carreau(lot(0, beton ? BETON : "maison:chenefil|#947859", DESSOUS), h(e, HAUT), h(f, HAUT), h(f, HAUT + (beton ? 0.14 : 0.025)), h(e, HAUT + (beton ? 0.14 : 0.025)), [-n[0], -n[1], 0]);
      // le trait de niveau et le rail, vissé tous les 50 cm environ
      var w = function (d, z) { return h([a[0] + n[0] * d, a[1] + n[1] * d], z); }, w2 = function (d, z) { return h([b[0] + n[0] * d, b[1] + n[1] * d], z); };
      carreau(lot(1, "plastique|#2d64a8", { ombre: false }), w(0.0005, -0.0024), w2(0.0005, -0.0024), w2(0.0005, 0), w(0.0005, 0), vers);
      mener(lot(1, GALVA), RAIL, function (q) { return h(dec(i, q[0]), q[1]); }, function (q) { return h(dec(j, q[0]), q[1]); });
      var lg = Math.hypot(l[0], l[1]), nb = Math.max(2, Math.floor(lg / 0.5) + 1);
      for (var k = 0; k < nb; k++) { var s = (0.05 + (lg - 0.1) * k / (nb - 1)) / lg; vis.push(pose([a[0] + l[0] * s + n[0] * 0.0009, a[1] + l[1] * s + n[1] * 0.0009, 0.0092], vers, k * 1.3 + i)); }
    });
    var ysd = dehors.map(function (q) { return q[1]; }), b0 = Math.min.apply(null, ysd), b1 = Math.max.apply(null, ysd);
    if (beton) plat(lot(0, BETON, DESSOUS), dehors, HAUT, true);
    else {
      plat(lot(0, "maison:mat|#1a140f", DESSOUS), dehors, HAUT + 0.007, true);
      for (var y = b0, i = 0; y < b1 - 1e-3; i++) {   // les planches, en travers des solives
        var w = Math.min(0.165 + 0.05 * R(), b1 - y); if (b1 - y - w < 0.06) w = b1 - y;
        plat(lot(0, ["maison:chenefil|#b29c7d|0.9", "maison:chenefil|#a89173|1.1", "maison:chenefil|#bba486|1.3"][i * 2 % 3], { id: "haut", plan: DESSOUS.plan, fil: 0 }), couper(couper(dehors, 1, y, 1), 1, y + w - 0.0028, -1), HAUT, true); y += w;
      }
      c.solives.forEach(function (s, i) { solive(s.u / 100, -s.v1 / 100 - 0.15, -s.v0 / 100 + 0.15, i); });
    }
    // Une solive ancienne : arêtes usées, faces un peu ondulées (toujours en retrait : la suspente plaque sur le flanc), fentes de séchage.
    function solive(a, b0, b1, i) {
      var g = lot(0, ["maison:chenefil|#b89166|1", "maison:chenefil|#b08a5e|1.15", "maison:chenefil|#bd966b|1.3"][i % 3], { id: "s", fil: 1 }), Q = hasard(i * 97 + 5), l = SOLIVE.l / 2, h = SOLIVE.h, r = 0.006;
      var sec = [[-l + r, 0], [0, 0], [l - r, 0], [l, r], [l, h * 0.35], [l, h * 0.7], [l, h], [-l, h], [-l, h * 0.7], [-l, h * 0.35], [-l, r]], ph = sec.map(function () { return [Q() * 6.3, Q() * 6.3]; });
      var n = Math.max(2, Math.round((b1 - b0) / 0.11));
      function pt(k, j) {
        var y = b0 + (b1 - b0) * k / n, q = sec[j], e = 0.0013 + 0.0007 * Math.sin(y * 9 + ph[j][0]) + 0.0006 * Math.sin(y * 23 + ph[j][1]);
        if (j === 3 || j === 10 || j === 0 || j === 2) e += 0.0022 * Math.max(0, Math.sin(y * 5 + ph[j][1]) * Math.sin(y * 13 + ph[j][0]));
        return [a + q[0] - Math.sign(q[0]) * e, y, SOLIVE.z + q[1] + (q[1] < 0.01 ? e : 0)];
      }
      for (var k = 0; k < n; k++) for (var j = 0; j < sec.length; j++) { var m = (j + 1) % sec.length; if (j === 6) continue; tri(g, pt(k, j), pt(k, m), pt(k + 1, m)); tri(g, pt(k, j), pt(k + 1, m), pt(k + 1, j)); }
      var bout = lot(0, "maison:chenefil|#947859", { id: "s" }), z = function (y) { return function (q) { return [a + q[0] * 0.97, y, SOLIVE.z + 0.001 + q[1]]; }; };
      T.ShapeUtils.triangulateShape(v2(sec), []).forEach(function (t) { var u = t.map(function (x) { return sec[x]; }); tri(bout, z(b0)(u[0]), z(b0)(u[1]), z(b0)(u[2])); tri(bout, z(b1)(u[0]), z(b1)(u[2]), z(b1)(u[1])); });
      var f = lot(0, "caoutchouc|#3a2415", { id: "s", ombre: false });
      [-1, 1, -1, 1].forEach(function (s) {
        var lg = Math.min(0.35 + Q() * 0.8, (b1 - b0) * 0.6), y0 = b0 + 0.15 + Q() * (b1 - b0 - lg - 0.3), z0 = SOLIVE.z + h * (0.25 + 0.55 * Q()), K = Math.max(8, Math.round(lg / 0.03)), p1 = Q() * 6, p2 = Q() * 6, av = null;
        for (var k = 0; k <= K; k++) {
          var t = k / K, e = (0.0002 + 0.0006 * Math.sin(Math.PI * t)) * (0.7 + 0.5 * Q()), y = y0 + lg * t, zz = z0 + 0.004 * Math.sin(t * lg * 11 + p1) + 0.0012 * Math.sin(t * lg * 47 + p2), q = [[a + s * (l - 0.0001), y, zz - e], [a + s * (l - 0.0001), y, zz + e]];
          if (av) carreau(f, av[0], q[0], q[1], av[1], [s, 0, 0]);
          av = q;
        }
      });
    }

    // ---- l'ossature
    var racc = [], sus = [], bouts = lot(2, ZINC, { pli: 0.55 });
    c.fourrures.forEach(function (f) {
      var u = [f.u0 + 0.25], b = -f.v / 100, r = f.raccords || []; if (!f.raccords) for (var x = f.u0 + 300; x < f.u1 - 5; x += 300) r.push(x);
      r.forEach(function (x) { u.push(x - 0.25, x + 0.25); racc.push({ u: x, f: f, m: new T.Matrix4().makeTranslation(x / 100, b, 0) }); });   // 5 mm entre les deux bouts : on voit le raccord
      u.push(f.u1 - 0.25);
      for (var k = 0; k < u.length; k += 2) mener(bouts, FOURRURE, function (q) { return [u[k] / 100, b + q[0], q[1]]; }, function (q) { return [u[k + 1] / 100, b + q[0], q[1]]; }, true);
    });
    c.suspentes.forEach(function (s, i) {
      var a = s.u / 100, b = -s.v / 100;
      sus.push(new T.Matrix4().makeTranslation(a + (beton ? 0 : SOLIVE.l / 2), b, 0));
      if (!beton) [TROUS[5], TROUS[TROUS.length - 1]].forEach(function (z, k) { visSus.push(pose([a + SOLIVE.l / 2 + 0.0019, b, 0.005 + z / 1000], [1, 0, 0], i + k * 0.8)); });   // une vis juste au-dessus du vide, une dans le trou du haut
    });
    p.equipements.filter(function (e) { return e.type === "point-lumineux" && e.x != null; }).forEach(function (e) {   // la sortie du point lumineux
      var q = L([e.x * c.ux + e.y * c.uy, e.x * c.vx + e.y * c.vy]), l = []; for (var k = 0; k < 20; k++) l.push([q[0] + 0.04 * Math.cos(k * Math.PI / 10), q[1] + 0.04 * Math.sin(k * Math.PI / 10)]);
      mener(lot(2, "plastique|#f0a830", { pli: 0.6 }), l, function (x) { return [x[0], x[1], 0.0002]; }, function (x) { return [x[0], x[1], 0.012]; }, true);
    });

    // ---- les plaques ; à l'étape 3, l'une d'elles monte encore sur le lève-plaque
    var vues = lesVues(), monte = -1, ttpc = [], points = [];
    if (c.montee != null) monte = c.montee;
    else c.morceaux.forEach(function (m, i) {
      if (m.forme.length !== 4 || m.larg < 90 || m.long < 150 || (vues.sous[0] > m.u - 5 && vues.sous[0] < m.u + m.larg + 5 && vues.sous[1] > m.v - 5 && vues.sous[1] < m.v + m.long + 5)) return;
      if (monte < 0 || m.larg * m.long > c.morceaux[monte].larg * c.morceaux[monte].long + 100 || i <= c.morceaux.length / 2) monte = i;
    });
    c.morceaux.forEach(function (m, i) {
      var su = 0, sv = 0; m.forme.forEach(function (q) { su += q[0] / m.forme.length; sv += q[1] / m.forme.length; });
      var f = m.forme.map(function (q) { return L([q[0] + Math.sign(su - q[0]) * 0.2, q[1] + Math.sign(sv - q[1]) * 0.2]); });   // 4 mm entre deux plaques
      function plaque(etape, fin, z) {
        var o = { fin: fin }; plat(lot(etape, CARTON, o), f, z - 0.0125, true); plat(lot(etape, CARTON, o), f, z, false);
        var s = aire(f) > 0 ? 1 : -1, g = lot(etape, PLATRE, o);
        f.forEach(function (a, k) { var b = f[(k + 1) % f.length]; carreau(g, [a[0], a[1], z - 0.0125], [b[0], b[1], z - 0.0125], [b[0], b[1], z], [a[0], a[1], z], [s * (b[1] - a[1]), -s * (b[0] - a[0]), 0]); });
      }
      if (i === monte) { plaque(3, 3, -0.65); plaque(4, 0, 0); } else plaque(3, 0, 0);
      c.fourrures.forEach(function (r) {   // vis tous les 30 cm au plus, sous chaque fourrure
        if (r.v < m.v - 0.1 || r.v > m.v + m.long + 0.1) return;
        var a = Math.max(r.u0, m.u) + 1.5, b = Math.min(r.u1, m.u + m.larg) - 1.5; if (b < a) return;
        var n = Math.ceil((b - a) / 30) + 1, v = Math.min(Math.max(r.v, m.v + 1.2), m.v + m.long - 1.2);
        for (var k = 0; k < n; k++) {
          var q = L([n === 1 ? (a + b) / 2 : a + (b - a) * k / (n - 1), v]);
          if (i !== monte) ttpc.push(pose([q[0], q[1], -0.0125], [0, 0, -1], k * 0.7 + i));
          points.push(pose([q[0], q[1], -0.01295], [0, 0, -1], k * 2.1 + i));
        }
      });
    });

    // ---- les joints : enduit et bande sur chaque raccord de plaques, puis le pourtour
    var longs = {}, abouts = {};
    function auMur(a, b) { return poly.some(function (p, i) { var n = dans[i]; return [a, b].every(function (q) { return Math.abs((q[0] - p[0]) * n[0] + (q[1] - p[1]) * n[1]) < 0.004; }); }); }
    c.morceaux.forEach(function (m) {
      m.forme.forEach(function (q, i) {
        var r = m.forme[(i + 1) % m.forme.length], a = L(q), b = L(r); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01 || auMur(a, b)) return;
        var sens = Math.abs(a[0] - b[0]) < 0.003 ? 0 : 1, t = sens ? abouts : longs, k = Math.round(a[sens] * 200);
        (t[k] = t[k] || { c: a[sens], s: [] }).s.push([Math.min(a[1 - sens], b[1 - sens]), Math.max(a[1 - sens], b[1 - sens])]);
      });
    });
    function reunir(s) { var r = []; s.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (x) { var d = r[r.length - 1]; if (d && x[0] < d[1] + 0.005) d[1] = Math.max(d[1], x[1]); else r.push(x.slice()); }); return r; }
    function joint(sens, k, a, b, large, bave, z) {   // une passe d'enduit aux bords un peu irréguliers, et sa bande à joint
      var n = Math.max(3, Math.round((b - a) / 0.17)), l = [], j; function q(x, y) { return sens ? [x, y] : [y, x]; }
      for (j = 0; j <= n; j++) l.push(q(a + (b - a) * j / n, k - large / 2 - bave * R()));
      for (j = n; j >= 0; j--) l.push(q(a + (b - a) * j / n, k + large / 2 + bave * R()));
      plat(lot(4, ENDUIT, { id: "j", ombre: false }), l, z, true); plat(lot(4, ENDUIT, { id: "j", ombre: false }), l, z + 0.0009, false);   // vu d'en haut, l'enduit ferme le jour entre deux plaques
      plat(lot(4, "papier|#deccab", { id: "j", ombre: false }), [q(a, k - 0.026), q(b, k - 0.026), q(b, k + 0.026), q(a, k + 0.026)], z - 0.0003, true);
    }
    Object.keys(longs).forEach(function (k) { reunir(longs[k].s).forEach(function (s) { joint(0, longs[k].c, s[0], s[1], 0.15, 0.007, -0.0136); }); });
    Object.keys(abouts).forEach(function (k) {
      abouts[k].s = abouts[k].s.filter(function (s, i, l) { return !l.slice(0, i).some(function (t) { return Math.abs(t[0] - s[0]) < 0.01 && Math.abs(t[1] - s[1]) < 0.01; }); });
      abouts[k].s.forEach(function (s) {
        function bord(x) { return poly.some(function (p, i) { var n = dans[i], b = abouts[k].c; return Math.abs((x - p[0]) * n[0] + (b - p[1]) * n[1]) < 0.02; }); }
        var a = s[0] + (bord(s[0]) ? 0 : 0.06), b = s[1] - (bord(s[1]) ? 0 : 0.06); if (b - a > 0.03) joint(1, abouts[k].c, a, b, 0.25, 0.011, -0.0134);
      });
    });
    poly.forEach(function (_, i) { var a = dec(i, 0), b = dec(i + 1, 0), e = dec(i, 0.045), f = dec(i + 1, 0.045), g = lot(4, ENDUIT, { id: "j", ombre: false }); carreau(g, a.concat(-0.0132), b.concat(-0.0132), f.concat(-0.0132), e.concat(-0.0132), [0, 0, -1]); });

    // ---- mise en scène
    Object.keys(lots).forEach(function (k) {
      var l = lots[k]; if (!l.p.length) return;
      var g = geo(l, l.o.fil), d = {}, metal = l.nom === ZINC || l.nom === GALVA;
      if (metal || l.o.pli) g = propre(g, l.o.pli || 0.55); else if (l.o.id === "s" && l.o.fil === 1) g = propre(g, 0.5);
      if (l.etape) d.etape = l.etape; if (l.o.fin) d.fin = l.o.fin; if (l.o.plan) d.plan = l.o.plan; if (l.o.ombre === false) d.ombre = false;
      racine.add(V.maille(g, mat(l.nom), d));
    });
    var TETE = tete(), NOIR = mat(VIS, true);
    repeter(TETE, NOIR, vis, 1, 0, false); repeter(TETE, NOIR, visSus, 2, 0, false); repeter(TETE, NOIR, ttpc, 3, 3, false);
    repeter(touche(), mat(ENDUIT), points, 4, 0, false);
    var iSus = repeter(beton ? suspenteBeton() : suspenteBois(), mat(ZINC), sus, 2), iRac = repeter(raccord(), mat(ZINC), racc.map(function (r) { return r.m; }), 2);
    V.ajouter(racine); racine.updateMatrixWorld(true);
    Biblio.echelle.value = 1 / GRAND; Biblio.studio.value = 1.08 / (Math.max(W, H) * GRAND);

    // Les modèles détaillés de la bibliothèque, là où les zooms du guide regardent de près, et le lève-plaque.
    function detail(id, m, etape, fin, apres) {
      Biblio.charger(V, id, "|plafond").then(function (r) {
        if (!r) return;
        var g = new T.Group(), o = r.objet; g.matrixAutoUpdate = false; g.matrix.copy(m); g.add(o);
        o.traverse(function (x) { if (x.isMesh) { x.userData.etape = etape; if (fin) x.userData.fin = fin; } });
        racine.add(g); g.updateMatrixWorld(true); if (apres) apres(); V.redessiner();
      }).catch(function (e) { if (window.console) console.error("Plafond 3D :", e); });
    }
    function m34(m) { return new T.Matrix4().set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], 0, 0, 0, 1); }
    function retirer(o, i) { return function () { o.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); o.instanceMatrix.needsUpdate = true; }; }
    function details() {
      if (!beton) vues.suspentes.forEach(function (i) {
        var s = c.suspentes[i], m = m34([0, 0, 0.856, 0.035, 0.8509932, -0.0924481, 0, -0.0048939, 0.0825121, 0.7595313, 0, 0.0892486]);   // ramenée à 25 × 169 mm
        detail("suspente_plate", new T.Matrix4().makeTranslation(s.u / 100, -s.v / 100, 0).multiply(m), 2, 0, retirer(iSus, i));
      });
      racc.forEach(function (r, i) { if (vues.racc && r.f === vues.racc.f && r.u === vues.racc.u) detail("raccord_f530", r.m.clone().multiply(m34([0.8853937, 0.4648419, 0, 0, 0.4578693, -0.8721128, 0, 0, 0, 0, -0.76, 0.01525])), 2, 0, retirer(iRac, i)); });
      if (monte >= 0) { var q = c.morceaux[monte], o = L([q.u + q.larg / 2, q.v + q.long / 2]); detail("leve_plaque", m34([-0.4131044, 0.9106837, 0, o[0], -0.9106837, -0.4131044, 0, o[1], 0, 0, 1, -2.222]), 3, 3); }
    }

    // ------------------------------------------------------------ les vues et leur lumière
    function lesVues() {
      var v = {}, taille = Math.max(W / 4, H / 3, 0.6), mil = c.fourrures[Math.floor(c.fourrures.length / 2)] || { u0: c.u0, u1: c.u1, v: (c.v0 + c.v1) / 2 };
      if (c.montee != null) mil = c.fourrures[2];
      var susp = c.suspentes.filter(function (s) { return s.v === mil.v; }), s1 = susp[c.montee != null ? 1 : Math.floor(susp.length / 2)] || { u: (mil.u0 + mil.u1) / 2, v: mil.v };
      // le raccord : sur l'exemple, celui de la légende ; sinon le premier
      var f = c.fourrures.filter(function (f) { return !f.raccords ? f.u1 - f.u0 > 305 : c.montee != null ? f.raccords[0] === 300 : f.raccords.length; })[0], r = f && { f: f, u: f.raccords ? f.raccords[0] : f.u0 + 300 }, ru = r ? r.u : (mil.u0 + mil.u1) / 2, rv = r ? r.f.v : mil.v;
      var pres = c.suspentes.map(function (s, i) { return [s.v === rv ? Math.abs(s.u - ru) : 1e9, i]; }).sort(function (a, b) { return a[0] - b[0]; })[0];
      var bord = c.montee != null ? c.fourrures[0].v : mil.v;
      var but = { zoom1: [s1.u + 4.5, s1.v + 0.4, 0.088], zoom2: [mil.u0 + 3.4, mil.v + 1.4, 0.008], zoom3: [ru + 3, rv - 0.2, 0.018], zoom4: [mil.u0 + 16, bord - 1.5, -0.012] };
      Object.keys(VUES).forEach(function (nom) {
        var o = VUES[nom], q = but[nom], az = o.az, cible;
        if (q) {
          // l'œil tomberait dans une solive : la même vue, prise de l'autre côté
          var oeil = function (z) { return q[0] + 100 * o.d * Math.cos(o.el) * Math.cos(z); };
          if (nom === "zoom3" && !beton && c.solives.some(function (s) { return Math.abs(s.u - oeil(az)) < 7; })) { q[0] -= 6; az = Math.PI - az; }
          var m = L(q); cible = dansPiece(m[0], m[1]).concat(q[2]); az += phi;
          v[nom] = scene({ cible: cible, az: az, el: o.el, d: o.d, fov: o.fov, etape: o.etape });
        } else   // l'œil des images du guide, qui regarde un peu à côté du milieu (s_plafond_vues.py, VUE)
          v[nom] = scene({ cible: [W / 2 + 1.3789 * taille, H / 2 + 0.5703 * taille, 0], az: 0.66104, el: -0.70323, d: 3.33843 * taille, fov: o.fov, etape: o.etape });
        v[nom].lum = q ? nom : "ensemble";
      });
      return { v: v, sous: [but.zoom4[0], but.zoom4[1]], racc: r, suspentes: [c.suspentes.indexOf(s1), r && pres && pres[0] < 60 ? pres[1] : -1].filter(function (x, i, l) { return x >= 0 && l.indexOf(x) === i; }) };
    }
    function scene(v) { v.cible = [(v.cible[0] - W / 2) * GRAND, (v.cible[1] - H / 2) * GRAND, v.cible[2] * GRAND]; v.d *= GRAND; return v; }
    function tourne(d) { var k = Math.cos(phi), s = Math.sin(phi); return [d[0] * k - d[1] * s, d[0] * s + d[1] * k, d[2]]; }
    var enCours = null, studio = null;
    // Les lumières des schémas ; de près, les ombres ne couvrent que ce qu'on regarde. « dessus » : la pièce vue d'en haut,
    // éclairée comme les objets de la bibliothèque, avec les reflets du studio (gardés : on passe dessus et dessous sans les refaire).
    function eclairer(nom, cible) {
      if (nom === "ensemble" && V.camera2().el > 0) nom = "dessus";
      if (nom === enCours) return; enCours = nom;
      var c0 = new T.Vector3().fromArray(cible || [0, 0, 0]), l = { soleil: [-0.4, -0.55, 2.1], soleilI: 1.7, soleilAngle: 0.14, flou: [5, 14] };
      l.zone = nom === "ensemble" || nom === "dessus" ? new T.Box3(new T.Vector3(-W / 2 - MUR, -H / 2 - MUR, BAS - 0.1).multiplyScalar(GRAND), new T.Vector3(W / 2 + MUR, H / 2 + MUR, HAUT + 0.1).multiplyScalar(GRAND))
        : new T.Box3(c0.clone().addScalar(-0.75 * GRAND), c0.clone().addScalar(0.75 * GRAND));
      if (!studio) { BiblioPhoto.lumiere(V, l.zone); studio = V.scene.environment; }
      if (nom === "ensemble") { l.soleil = [1.3, 0.5, -1.6]; l.soleilI = 1.3; l.soleilAngle = 0.05; }   // un projecteur de chantier posé au sol
      if (nom === "zoom2") { l.soleil = tourne([1, -0.7, 2.4]); l.soleilI = 1.6; l.soleilAngle = 0.03; l.flou = [2, 5]; }
      if (nom === "zoom4") { l.soleil = tourne([-0.5, 0.9, -1.3]); l.soleilI = 1; }
      V.lumiere(l);
      if (nom === "dessus" || nom === "zoom1" || nom === "zoom3") V.scene.environment = studio;
    }
    // La vue de départ : toute la pièce, vue d'en bas, cadrée au-dessus des boutons (« bas » : leur part de l'écran), avec le lève-plaque à l'étape 3.
    function depart(bas, n) {
      var pts = []; dehors.forEach(function (q) { [BAS, HAUT].forEach(function (z) { pts.push(new T.Vector3(q[0], q[1], z).applyMatrix4(S).toArray()); }); });
      if (n === 3 && monte >= 0) { var q = c.morceaux[monte], leve = L([q.u + q.larg / 2, q.v + q.long / 2]); [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].forEach(function (k) { pts.push(new T.Vector3(leve[0] + k[0], leve[1] + k[1], -2.2).applyMatrix4(S).toArray()); }); }
      return V.cadrer(pts, 0.66, -0.72, { haut: 0.08, bas: bas || 0.2, cote: 0.03 });
    }
    return { vues: vues.v, depart: depart, eclairer: eclairer, details: details, largeur: W, profondeur: H };
  }
  return { exemple: exemple, construire: construire };
})();
