/*
 * Retrouver les murs, les pièces, les portes et les niveaux dans ce que le téléphone a mesuré en marchant (0.94).
 * Les calculs, sans écran et sans IA : tout se passe sur le téléphone.
 *
 * Avant, il fallait viser chaque coin de chaque pièce, en suivant des lettres (« mur A, mur B ») que personne ne
 * retient. Ici on marche, et le plan sort de la mesure :
 *  1. le sol : sous le trajet du téléphone, la hauteur où il y a le plus de points. Des hauteurs séparées de plus de
 *     1,50 m sont des niveaux différents ; le trajet qui monte de l'un à l'autre est l'escalier ;
 *  2. les murs : vus de dessus, un mur est une ligne où des points s'empilent du sol au plafond (un meuble s'arrête
 *     plus bas, une planche appuyée ne fait que passer). On cherche ces lignes une par une, dans toutes les directions
 *     (les vieilles maisons ne sont pas d'équerre) ;
 *  3. ce qui est libre : là où le regard du téléphone est passé, il n'y a rien. C'est ce qui dit de quel côté d'un mur
 *     est la pièce, et qu'un trou dans un mur est une porte ;
 *  4. les deux faces d'un même mur, vues de deux pièces, donnent son axe et son épaisseur ;
 *  5. les lignes découpent le plan en cases ; deux cases voisines sont dans la même pièce s'il n'y a pas de mur entre
 *     elles. Une porte (trou de moins de 1,30 m dans un mur, ou plus large sous un linteau) ferme la pièce ;
 *  6. une pièce est gardée si on y est entré : ce qui n'est qu'aperçu par une porte ouverte n'est pas inventé.
 *
 * Unités : centimètres, repère du plan (x à droite, y vers le bas, z vers le haut).
 * Entrées : pts, Float32Array [x, y, z, nombre de mesures…] ; libre { pas, dz, z0, c: [i, j, bas, haut…] } (cases de 10 cm,
 * 62 tranches de 20 cm en deux entiers) ; chemin [[x, y, z]…], la place du téléphone.
 */
"use strict";
(function () {
  var G = 5;               // côté des cases du plan (cm)
  var BANDE = 9;           // demi-épaisseur d'une ligne de points (le bruit de la mesure)
  var PORTE = 130, BAIE = 320;
  var BORD = 8;            // ce que le bruit mange de chaque côté d'une ouverture

  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function mediane(l) { if (!l.length) return 0; l = l.slice().sort(function (a, b) { return a - b; }); return l[l.length >> 1]; }
  function bits(v) { v = v - ((v >>> 1) & 0x55555555); v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return (((v + (v >>> 4)) & 0xF0F0F0F) * 0x1010101) >>> 24; }

  // ------------------------------------------------------------ 1. les niveaux
  // Le sol sous chaque point du trajet, puis les hauteurs regroupées : [{ z, part }] du plus bas au plus haut, et l'escalier.
  function niveaux(pts, chemin) {
    var C = 40, cases = {}, n = pts.length >> 2, k;
    for (k = 0; k < n; k++) {
      var c = Math.floor(pts[k * 4] / C) + "," + Math.floor(pts[k * 4 + 1] / C);
      (cases[c] = cases[c] || []).push(pts[k * 4 + 2], Math.min(30, pts[k * 4 + 3]));
    }
    var sols = chemin.map(function (q) {
      var h = {}, ci = Math.floor(q[0] / C), cj = Math.floor(q[1] / C);
      for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) {
        var l = cases[(ci + a) + "," + (cj + b)]; if (!l) continue;
        for (var t = 0; t < l.length; t += 2) { var d = q[2] - l[t]; if (d > 70 && d < 215) { var e = Math.round(l[t] / 4); h[e] = (h[e] || 0) + l[t + 1]; } }
      }
      var m = null, mv = 0; Object.keys(h).forEach(function (e) { var v = (h[+e - 1] || 0) + h[e] + (h[+e + 1] || 0); if (v > mv) { mv = v; m = +e * 4; } });
      return m != null && mv > 20 ? m : null;
    });
    var tri = sols.filter(function (z) { return z != null; }).sort(function (a, b) { return a - b; });
    if (!tri.length) return { liste: [], sols: sols };
    // les hauteurs où l'on a passé du temps
    var groupes = [];
    tri.forEach(function (z) { var g = groupes[groupes.length - 1]; if (g && z - g[g.length - 1] <= 8) g.push(z); else groupes.push([z]); });
    groupes = groupes.filter(function (g) { return g.length >= Math.max(4, tri.length * 0.06); }).map(function (g) { return { z: mediane(g), n: g.length }; });
    if (!groupes.length) groupes = [{ z: mediane(tri), n: tri.length }];
    // une marche ou deux : même niveau ; au-delà de 1,50 m : un autre étage
    groupes.sort(function (a, b) { return b.n - a.n; });
    var liste = [];
    groupes.forEach(function (g) { if (!liste.some(function (x) { return Math.abs(x.z - g.z) < 150; })) liste.push({ z: g.z, n: g.n }); });
    liste.sort(function (a, b) { return a.z - b.z; });
    // l'escalier entre deux niveaux : le morceau de trajet où le sol n'est ni l'un ni l'autre
    var escaliers = [];
    for (var i = 0; i + 1 < liste.length; i++) {
      var bas = liste[i].z, haut = liste[i + 1].z, dernier = null, sens = 0;
      for (k = 0; k < chemin.length; k++) {
        var h0 = chemin[k][2] - 145, r = (h0 - bas) / (haut - bas);
        if (r < 0.12) { if (dernier && sens < 0) { escaliers.push(marches(chemin.slice(dernier.k, k + 1).reverse(), i)); break; } dernier = { k: k }; sens = 1; }
        else if (r > 0.88) { if (dernier && sens > 0) { escaliers.push(marches(chemin.slice(dernier.k, k + 1), i)); break; } dernier = { k: k }; sens = -1; }
      }
    }
    return { liste: liste, sols: sols, escaliers: escaliers.filter(Boolean) };
  }
  // Un escalier droit posé au mieux sur le trajet qui monte (il reste à préciser à la main s'il tourne).
  function marches(t, i) {
    if (t.length < 2) return null;
    var a = t[0], b = t[t.length - 1], L = hyp(b[0] - a[0], b[1] - a[1]);
    return { du: i, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, w: 90, d: Math.max(150, Math.min(500, L)), a: Math.round(Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI), droit: L > 180 };
  }

  // ------------------------------------------------------------ 2 et 3. ce qui est plein, ce qui est libre
  // Une carte du niveau, cases de 5 cm : plein (tranches de 10 cm occupées, deux entiers), libre (tranches de 20 cm traversées).
  function carte(pts, libre, chemin, z0, H, marge) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, n = pts.length >> 2, k;
    chemin.forEach(function (q) { if (q[2] < z0 + 40 || q[2] > z0 + H + 20) return; x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    if (!(x1 > x0 - 1)) return null;
    x0 -= marge; y0 -= marge; x1 += marge; y1 += marge;
    var nx = Math.ceil((x1 - x0) / G), ny = Math.ceil((y1 - y0) / G), N = nx * ny;
    var pb = new Int32Array(N), ph = new Int32Array(N), poids = new Float32Array(N), sol = new Float32Array(N), lb = new Int32Array(N), lh = new Int32Array(N);
    var hMax = Math.min(62, Math.floor((H - 12) / 10));
    for (k = 0; k < n; k++) {
      var i = Math.floor((pts[k * 4] - x0) / G), j = Math.floor((pts[k * 4 + 1] - y0) / G); if (i < 0 || j < 0 || i >= nx || j >= ny) continue;
      var z = pts[k * 4 + 2] - z0, c = j * nx + i, w = Math.min(40, pts[k * 4 + 3]);
      if (z > -14 && z < 12) sol[c] += w;
      var s = Math.floor(z / 10); if (s < 2 || s >= hMax) continue;
      if (s < 31) pb[c] |= 1 << s; else ph[c] |= 1 << (s - 31);
      poids[c] += w;
    }
    if (libre && libre.c) {
      var P = libre.pas, r = Math.max(1, Math.round(P / G)), dec = Math.round((z0 - libre.z0) / libre.dz);
      for (k = 0; k + 3 < libre.c.length; k += 4) {
        var X = libre.c[k] * P, Y = libre.c[k + 1] * P, bas = libre.c[k + 2], haut = libre.c[k + 3];
        var i0 = Math.round((X - x0) / G), j0 = Math.round((Y - y0) / G); if (i0 < 0 || j0 < 0 || i0 + r > nx || j0 + r > ny) continue;
        // les tranches de ce niveau (16 : 3,20 m), ramenées à son sol
        var v = 0; for (var t = 0; t < 16; t++) { var u = t + dec; if (u < 0 || u > 61) continue; if (u < 31 ? (bas >>> u) & 1 : (haut >>> (u - 31)) & 1) v |= 1 << t; }
        for (var b = 0; b < r; b++) for (var a = 0; a < r; a++) lb[(j0 + b) * nx + i0 + a] |= v;
      }
    }
    return { x0: x0, y0: y0, nx: nx, ny: ny, pb: pb, ph: ph, poids: poids, sol: sol, libre: lb, H: H, z0: z0, tranches: hMax };
  }
  function nPlein(M, c) { return bits(M.pb[c]) + bits(M.ph[c]); }
  // Libre : le regard y est passé entre 40 cm et 2 m, ou le sol y a été vu.
  function estLibre(M, c) { return bits(M.libre[c] & 0x3FC) >= 2 || M.sol[c] >= 6; }

  // Sans les cases libres du téléphone (scans d'avant 0.94) : on les retrouve d'après les photos. Pour chaque photo,
  // la profondeur la plus proche par carreau, puis le regard jusque-là.
  function libreDepuisPhotos(pts, cams, z0) {
    var P = 10, dz = 20, bas = {}, n = pts.length >> 2, NU = 48, NV = 64;
    cams.forEach(function (cam) {
      var W = cam.w, Hh = cam.h, prof = new Float32Array(NU * NV).fill(1e9), k;
      for (k = 0; k < n; k++) {
        if (pts[k * 4 + 3] < 4) continue;
        var v = [pts[k * 4] - cam.C[0], pts[k * 4 + 1] - cam.C[1], pts[k * 4 + 2] - cam.C[2]], z = v[0] * cam.f[0] + v[1] * cam.f[1] + v[2] * cam.f[2]; if (z < 25) continue;
        var u = Math.floor((cam.cx + cam.F * (v[0] * cam.r[0] + v[1] * cam.r[1] + v[2] * cam.r[2]) / z) / W * NU), t = Math.floor((cam.cy - cam.F * (v[0] * cam.u[0] + v[1] * cam.u[1] + v[2] * cam.u[2]) / z) / Hh * NV);
        if (u >= 0 && t >= 0 && u < NU && t < NV && z < prof[t * NU + u]) prof[t * NU + u] = z;
      }
      for (var tt = 0; tt < NV; tt++) for (var uu = 0; uu < NU; uu++) {
        var d = prof[tt * NU + uu]; if (d > 1e8) continue; if (d > 450) d = 450;
        var a = ((uu + 0.5) / NU * W - cam.cx) / cam.F, b = -((tt + 0.5) / NV * Hh - cam.cy) / cam.F;
        var D = [cam.f[0] + a * cam.r[0] + b * cam.u[0], cam.f[1] + a * cam.r[1] + b * cam.u[1], cam.f[2] + a * cam.r[2] + b * cam.u[2]];
        for (var s = 10; s < d - 18; s += 8) {
          var h = Math.floor((cam.C[2] + s * D[2] - z0) / dz); if (h < 0 || h > 30) continue;
          var cle = Math.floor((cam.C[0] + s * D[0]) / P) + "," + Math.floor((cam.C[1] + s * D[1]) / P); bas[cle] = (bas[cle] | 0) | (1 << h);
        }
      }
    });
    var c = []; Object.keys(bas).forEach(function (q) { var x = q.split(","); c.push(+x[0], +x[1], bas[q], 0); });
    return { pas: P, dz: dz, z0: z0, c: c };
  }

  // La hauteur sous plafond d'un niveau : la couche la plus étendue entre 1,90 m et 4,50 m. On compte des cases de
  // 10 cm, pas des points, et sans celles des murs (remplies à toutes les hauteurs) : sinon les murs noient le plafond.
  function plafond(pts, chemin, z0) {
    var n = pts.length >> 2, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, cases = {}, h = new Float32Array(150), i;
    chemin.forEach(function (q) { if (q[2] < z0 + 60 || q[2] > z0 + 230) return; x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    for (var k = 0; k < n; k++) {
      var z = pts[k * 4 + 2] - z0; if (z < 190 || z >= 450 || pts[k * 4] < x0 - 80 || pts[k * 4] > x1 + 80 || pts[k * 4 + 1] < y0 - 80 || pts[k * 4 + 1] > y1 + 80) continue;
      var c = Math.floor(pts[k * 4] / 10) + "," + Math.floor(pts[k * 4 + 1] / 10), q = cases[c] || (cases[c] = { s: {}, z: {} });
      q.s[Math.floor(z / 10)] = 1; q.z[Math.floor(z / 3)] = 1;
    }
    Object.keys(cases).forEach(function (c) { if (Object.keys(cases[c].s).length > 4) return; Object.keys(cases[c].z).forEach(function (e) { h[e]++; }); });
    var l = h.map(function (v, i) { return v + (h[i - 1] || 0) + (h[i + 1] || 0); }), tri = Array.prototype.slice.call(l, 63).sort(function (a, b) { return a - b; });
    var fond = tri[Math.floor(tri.length * 0.7)] || 0, mx = 0, im = -1;
    for (i = 63; i < 149; i++) if (l[i] > mx) { mx = l[i]; im = i; }
    if (im < 0 || mx < Math.max(20, fond * 1.8)) return null;
    var zs = [], zc = (im + 0.5) * 3;   // la hauteur juste : la médiane des points de cette couche
    for (k = 0; k < n; k++) { z = pts[k * 4 + 2] - z0; if (Math.abs(z - zc) > 9) continue; q = cases[Math.floor(pts[k * 4] / 10) + "," + Math.floor(pts[k * 4 + 1] / 10)]; if (q && Object.keys(q.s).length <= 4) zs.push(z); }
    return mediane(zs);
  }

  // Sans plafond net (solives apparentes, plafond démonté, peu vu) : le haut de ce qui a été mesuré, au-dessus du trajet.
  // Ce n'est pas une hauteur sous plafond (elle reste « supposée ») ; c'est jusqu'où les murs ont pu être vus.
  function hautVu(pts, chemin, z0) {
    var n = pts.length >> 2, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, zs = [];
    chemin.forEach(function (q) { if (q[2] < z0 + 60 || q[2] > z0 + 230) return; x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    for (var k = 0; k < n; k++) { var z = pts[k * 4 + 2] - z0; if (z > 120 && z < 450 && pts[k * 4] > x0 - 80 && pts[k * 4] < x1 + 80 && pts[k * 4 + 1] > y0 - 80 && pts[k * 4 + 1] < y1 + 80) zs.push(z); }
    if (zs.length < 500) return null;
    zs.sort(function (a, b) { return a - b; });
    var h = zs[Math.floor(zs.length * 0.985)];
    return h >= 220 ? Math.min(400, Math.round(h)) : null;
  }

  // ------------------------------------------------------------ les lignes de murs
  // Une ligne : { a (angle de sa direction), ux, uy, nx, ny (vers la pièce quand on le sait), r (x·n = r), t0, t1, ep }
  function lignes(M) {
    var pt = [], c, N = M.nx * M.ny, besoin = Math.max(5, Math.round(M.tranches * 0.32));
    for (c = 0; c < N; c++) { var v = nPlein(M, c); if (v >= 3) pt.push([M.x0 + (c % M.nx + 0.5) * G, M.y0 + (Math.floor(c / M.nx) + 0.5) * G, Math.min(1, v / besoin), 1, Math.pow(v / M.tranches, 2)]); }
    // vote de chaque point pour toutes les lignes qui y passent (90 directions, bandes de 6 cm) ; on retient la plus
    // fournie, on retire ses points et leurs votes, et on recommence
    var NA = 90, PR = 6, cos = [], sin = [], diag = Math.ceil(hyp(M.nx, M.ny) * G / PR) + 4, NR = 2 * diag, A = new Float32Array(NA * NR), cx = M.x0 + M.nx * G / 2, cy = M.y0 + M.ny * G / 2, L = [];
    for (var a = 0; a < NA; a++) { cos.push(Math.cos(a * Math.PI / NA)); sin.push(Math.sin(a * Math.PI / NA)); }
    function voter(p, sg) { for (var q = 0; q < NA; q++) A[q * NR + Math.round((-(p[0] - cx) * sin[q] + (p[1] - cy) * cos[q]) / PR) + diag] += sg * p[2]; }
    pt.forEach(function (p) { voter(p, 1); });
    for (var tour = 0; tour < 160; tour++) {
      var bs = 0, ba = 0, br = 0;
      for (a = 0; a < NA; a++) for (var q = 1; q < NR - 1; q++) { var o = a * NR + q, s = A[o] + 0.6 * (A[o - 1] + A[o + 1]); if (s > bs) { bs = s; ba = a; br = q; } }
      if (bs < 9) break;
      var an = ba * Math.PI / NA, r0 = (br - diag) * PR - cx * sin[ba] + cy * cos[ba], l = affiner(pt, an, r0), pris = 0, k, p, d;
      function oter(p2) { p2[3] = 0; voter(p2, -1); pris++; }
      if (l) for (k = 0; k < pt.length; k++) { p = pt[k]; if (!p[3]) continue; d = p[0] * l.nx + p[1] * l.ny - l.r; if (Math.abs(d) >= BANDE + 3) continue; var t = p[0] * l.ux + p[1] * l.uy; if (l.morceaux.some(function (m) { return t > m[0] - 8 && t < m[1] + 8; })) oter(p); }
      if (!pris) { for (k = 0; k < pt.length; k++) { p = pt[k]; if (p[3] && Math.abs(-p[0] * sin[ba] + p[1] * cos[ba] - r0) < 8) oter(p); } if (!pris) A[ba * NR + br] = 0; continue; }
      if (l.long >= 35 && mural(M, l)) L.push(l); else if (M.rejets) M.rejets.push(l);   // rejets : pour les pages d'essai
    }
    // les restes : des miettes sans vrai morceau, ou un bout court collé à un mur plus long qu'il longe de travers
    L.sort(function (a2, b2) { return b2.long - a2.long; });
    return L.filter(function (l2, i2) {
      var mx = 0, n2 = 0, pres = 0; l2.morceaux.forEach(function (m) { mx = Math.max(mx, m[1] - m[0] + G); });
      if (mx < 30 || (mx < 45 && l2.haut < 0.6)) return false;
      if (l2.long > 110) return true;
      l2.morceaux.forEach(function (m) { for (var t2 = m[0]; t2 <= m[1]; t2 += G) {
        var X = l2.ux * t2 + l2.nx * l2.r, Y = l2.uy * t2 + l2.ny * l2.r; n2++;
        if (L.some(function (o2, j2) { if (j2 >= i2 || Math.abs(o2.ux * l2.ux + o2.uy * l2.uy) < 0.8 || Math.abs(X * o2.nx + Y * o2.ny - o2.r) > 22) return false; var t3 = X * o2.ux + Y * o2.uy; return o2.morceaux.some(function (w) { return t3 > w[0] - 20 && t3 < w[1] + 20; }); })) pres++;
      } });
      return pres / Math.max(1, n2) < 0.6 || paralleleA(L, l2, i2);
    });
  }
  // Les bouts de murs de chaque côté d'un passage touchent un grand mur, qui a pris leurs points. On les cherche en travers
  // des grands murs : une rangée bien pleine jusqu'en haut, alors que 25 cm plus loin il n'y a presque plus rien.
  function bouts(M, L) {
    var fort = [], c, res = [], besoin = M.tranches * 0.5;
    for (c = 0; c < M.nx * M.ny; c++) if (nPlein(M, c) >= besoin) fort.push([M.x0 + (c % M.nx + 0.5) * G, M.y0 + (Math.floor(c / M.nx) + 0.5) * G]);
    var angles = []; L.forEach(function (l) { if (l.long < 110) return; var a = Math.atan2(l.uy, l.ux) * 180 / Math.PI + 90; for (var e = -8; e <= 8; e += 2) if (!angles.some(function (b) { var d = Math.abs(a + e - b) % 180; return Math.min(d, 180 - d) < 1; })) angles.push(a + e); });
    var cand = [];
    angles.forEach(function (a) {
      var ux = Math.cos(a * Math.PI / 180), uy = Math.sin(a * Math.PI / 180), nx = -uy, ny = ux, h = {};
      fort.forEach(function (p) { var r = Math.round((p[0] * nx + p[1] * ny) / G), t = Math.round((p[0] * ux + p[1] * uy) / G); (h[r] = h[r] || {})[t] = 1; });
      var n = {}; Object.keys(h).forEach(function (r) { n[r] = Object.keys(h[r]).length; });
      Object.keys(n).forEach(function (r) { var g = Math.min(n[+r - 5] || 0, n[+r + 5] || 0), net = n[r] - g; if (net * G >= 50) cand.push({ ux: ux, uy: uy, nx: nx, ny: ny, r: +r * G, net: net, h: h }); });
    });
    cand.sort(function (a, b) { return b.net - a.net; });
    cand.forEach(function (l) {
      var pareil = L.concat(res).some(function (o) { return Math.abs(o.ux * l.ux + o.uy * l.uy) > 0.9 && o.morceaux.some(function (q) { return [q[0], (q[0] + q[1]) / 2, q[1]].some(function (t) { return Math.abs((o.ux * t + o.nx * o.r) * l.nx + (o.uy * t + o.ny * o.r) * l.ny - l.r) < 35; }); }); });
      if (pareil) return;
      var k = Math.round(l.r / G), a = l.h[k - 5] || {}, b = l.h[k + 5] || {}, ts = Object.keys(l.h[k]).map(Number).filter(function (t) { return !(a[t] && b[t]); }).sort(function (x, y) { return x - y; }), m = [];
      ts.forEach(function (t) { var q = m[m.length - 1]; if (q && t * G - q[1] <= 2 * G) { q[1] = t * G; q[2]++; } else m.push([t * G, t * G, 1]); });
      m = m.filter(function (q) { return q[2] >= 3; }); var long = 0; m.forEach(function (q) { long += q[1] - q[0] + G; }); if (long < 45 || m[m.length - 1][1] - m[0][0] < 90) return;   // un passage : quelque chose des deux côtés
      var n = { ux: l.ux, uy: l.uy, nx: l.nx, ny: l.ny, r: l.r, morceaux: m, long: long, t0: m[0][0], t1: m[m.length - 1][1], ep: 0, bout: true };
      if (mural(M, n) && n.haut >= 0.7) res.push(n);
    });
    return res;
  }
  function paralleleA(L, l, i) { return L.some(function (o, j) { return j < i && Math.abs(o.ux * l.ux + o.uy * l.uy) > 0.9985; }); }   // l'autre face d'une cloison
  // Un mur monte jusqu'au plafond. Si le regard passe au-dessus (vers 2,20 m) et que rien n'y a été mesuré, c'est un meuble.
  function mural(M, l) {
    var haut = 0, dessus = 0, n = 0, plein = 0, i0 = Math.min(M.tranches - 2, 21);
    l.morceaux.forEach(function (q) {
      for (var t = q[0]; t <= q[1]; t += G) {
        var vb = 0, vh = 0, lib = 0; n++;
        for (var d = -10; d <= 10; d += 5) { var c = lisible(M, l.ux * t + l.nx * (l.r + d), l.uy * t + l.ny * (l.r + d)); if (c < 0) continue; vb |= M.pb[c]; vh |= M.ph[c]; if (!d) lib = M.libre[c]; }
        var h = false; for (var s = i0; s < M.tranches; s++) if (s < 31 ? (vb >>> s) & 1 : (vh >>> (s - 31)) & 1) h = true;
        if (h) haut++; else if (lib & (3 << 10)) dessus++;
        plein += (bits(vb) + bits(vh)) / M.tranches;
      }
    });
    l.haut = n ? haut / n : 0; l.dessus = n ? dessus / n : 0; l.plein = n ? plein / n : 0;
    // Un meuble dépasse rarement 1,80 m de long ; et quand le téléphone a un peu glissé entre deux passages, le regard
    // d'un passage traverse l'endroit du mur vu dans l'autre : « vu au-dessus » ne suffit plus à faire un meuble.
    if (l.long >= 180 && l.plein >= 0.35) return !(l.dessus > 0.6 && l.haut < 0.12);
    return !(l.dessus > 0.35 && l.haut < 0.35) && !(l.plein < 0.45 && l.haut < 0.3);
  }
  function affiner(pt, a, r) {
    var ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, k, tour;
    for (tour = 0; tour < 5; tour++) {
      var tol = tour < 2 ? 13 : BANDE, sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
      for (k = 0; k < pt.length; k++) { var p = pt[k]; if (!p[3]) continue; var d = p[0] * nx + p[1] * ny - r; if (Math.abs(d) > tol) continue; var w = p[4]; sw += w; sx += w * p[0]; sy += w * p[1]; }
      if (sw < 0.3) return null; sx /= sw; sy /= sw;
      for (k = 0; k < pt.length; k++) { p = pt[k]; if (!p[3]) continue; d = p[0] * nx + p[1] * ny - r; if (Math.abs(d) > tol) continue; w = p[4]; var x = p[0] - sx, y = p[1] - sy; sxx += w * x * x; sxy += w * x * y; syy += w * y * y; }
      var b = 0.5 * Math.atan2(2 * sxy, sxx - syy); if (Math.cos(b) * ux + Math.sin(b) * uy < 0) b += Math.PI;
      if (Math.abs(Math.cos(b) * ux + Math.sin(b) * uy) < 0.985) b = Math.atan2(uy, ux);
      ux = Math.cos(b); uy = Math.sin(b); nx = -uy; ny = ux; r = sx * nx + sy * ny;
    }
    // les morceaux pleins le long de la ligne
    var h = {}, l = [];
    for (k = 0; k < pt.length; k++) { p = pt[k]; if (!p[3] || Math.abs(p[0] * nx + p[1] * ny - r) > BANDE) continue; var t = Math.round((p[0] * ux + p[1] * uy) / G); h[t] = Math.max(h[t] || 0, p[2]); }
    var ts = Object.keys(h).filter(function (t2) { return h[t2] >= 0.55; }).map(Number).sort(function (a2, b2) { return a2 - b2; });
    ts.forEach(function (t2) { var m = l[l.length - 1]; if (m && t2 * G - m[1] <= 3 * G) { m[1] = t2 * G; m[2]++; } else l.push([t2 * G, t2 * G, 1]); });
    l = l.filter(function (m) { return m[2] >= 3; });
    var long = 0; l.forEach(function (m) { long += m[1] - m[0] + G; });
    return { ux: ux, uy: uy, nx: nx, ny: ny, r: r, morceaux: l, long: long, t0: l.length ? l[0][0] : 0, t1: l.length ? l[l.length - 1][1] : 0, ep: 0 };
  }
  function lisible(M, x, y) { var i = Math.floor((x - M.x0) / G), j = Math.floor((y - M.y0) / G); return i < 0 || j < 0 || i >= M.nx || j >= M.ny ? -1 : j * M.nx + i; }
  // De quel côté de la ligne regarde-t-on ? Part de cases libres de chaque côté, à 15-45 cm.
  function cotes(M, l) {
    var p = 0, m = 0, n = 0;
    l.morceaux.forEach(function (q) {
      for (var t = q[0]; t <= q[1]; t += G) for (var d = 15; d <= 45; d += 10) {
        var X = l.ux * t + l.nx * l.r, Y = l.uy * t + l.ny * l.r, a = lisible(M, X + l.nx * d, Y + l.ny * d), b = lisible(M, X - l.nx * d, Y - l.ny * d);
        n++; if (a >= 0 && estLibre(M, a)) p++; if (b >= 0 && estLibre(M, b)) m++;
      }
    });
    l.p = n ? p / n : 0; l.m = n ? m / n : 0;
  }
  // Les directions qui reviennent souvent attirent leurs voisines (à 3° près) : un angle de 89,2° mesuré est un angle droit.
  function redresser(L, pt) {
    var h = new Float32Array(180);
    L.forEach(function (l) { var a = ((Math.atan2(l.uy, l.ux) * 180 / Math.PI) % 90 + 90) % 90; for (var d = -4; d <= 4; d++) h[((Math.round(a * 2) + d) % 180 + 180) % 180] += l.long * (5 - Math.abs(d)); });
    var dirs = [];
    for (var k = 0; k < 3; k++) {
      var b = 0; for (var i = 1; i < 180; i++) if (h[i] > h[b]) b = i;
      if (h[b] <= 0) break;
      var s = 0, sw = 0; L.forEach(function (l) { var a = ((Math.atan2(l.uy, l.ux) * 180 / Math.PI) % 90 + 90) % 90, e = a - b / 2; if (e > 45) e -= 90; if (e < -45) e += 90; if (Math.abs(e) < 3) { s += e * l.long; sw += l.long; } });
      if (sw) dirs.push(b / 2 + s / sw);
      for (i = -8; i <= 8; i++) h[((b + i) % 180 + 180) % 180] = 0;
      if (!sw) break;
    }
    L.forEach(function (l) {
      var a = Math.atan2(l.uy, l.ux) * 180 / Math.PI, m = null;
      dirs.forEach(function (d) { var e = (a - d) % 90; if (e > 45) e -= 90; if (e < -45) e += 90; if (Math.abs(e) < Math.max(1, Math.min(9, Math.atan(9 / l.long) * 180 / Math.PI)) && (m == null || Math.abs(e) < Math.abs(m))) m = e; });
      if (m == null) return;
      var na = (a - m) * Math.PI / 180, tm = 0, w = 0; l.morceaux.forEach(function (q) { tm += (q[0] + q[1]) / 2 * (q[1] - q[0] + 1); w += q[1] - q[0] + 1; }); tm = w ? tm / w : 0;
      var X = l.ux * tm + l.nx * l.r, Y = l.uy * tm + l.ny * l.r; l.ux = Math.cos(na); l.uy = Math.sin(na); l.nx = -l.uy; l.ny = l.ux; l.r = X * l.nx + Y * l.ny;
      var dt = X * l.ux + Y * l.uy - tm; l.morceaux = l.morceaux.map(function (q) { return [q[0] + dt, q[1] + dt, q[2]]; }); l.t0 += dt; l.t1 += dt;
    });
    return dirs;
  }
  function chevauche(a, b) {   // longueur commune de deux lignes presque parallèles
    var s = 0; a.morceaux.forEach(function (q) { b.morceaux.forEach(function (w) {
      var t0 = (b.ux * w[0] + b.nx * b.r) * a.ux + (b.uy * w[0] + b.ny * b.r) * a.uy, t1 = (b.ux * w[1] + b.nx * b.r) * a.ux + (b.uy * w[1] + b.ny * b.r) * a.uy;
      s += Math.max(0, Math.min(q[1], Math.max(t0, t1)) - Math.max(q[0], Math.min(t0, t1))); }); });
    return s;
  }
  function entre(M, a, b) {   // part de libre à mi-chemin entre deux lignes, le long de ce qu'elles ont en commun
    var n = 0, v = 0, d = ecartLignes(a, b) / 2;
    b.morceaux.forEach(function (w) { for (var t = w[0]; t <= w[1]; t += G) {
      var X = b.ux * t + b.nx * b.r, Y = b.uy * t + b.ny * b.r, u = X * a.ux + Y * a.uy;
      if (!a.morceaux.some(function (q) { return u >= q[0] && u <= q[1]; })) continue;
      var c = lisible(M, a.ux * u + a.nx * (a.r + d), a.uy * u + a.ny * (a.r + d)); n++; if (c >= 0 && estLibre(M, c)) v++;
    } });
    return n ? v / n : 1;
  }
  function ecartLignes(a, b) {   // distance signée (selon la normale de a) du milieu de b à a
    var t = (b.t0 + b.t1) / 2; return (b.ux * t + b.nx * b.r) * a.nx + (b.uy * t + b.ny * b.r) * a.ny - a.r;
  }
  // Réunir ce qui est le même mur : deux morceaux alignés, ou ses deux faces (axes : vrai) -> l'axe et l'épaisseur.
  function reunir(M, L, axes) {
    L.forEach(function (l) { cotes(M, l); });
    L.sort(function (a, b) { return b.long - a.long; });
    var R = [];
    L.forEach(function (l) {
      var hote = null, faces = false;
      R.some(function (m) {
        if (Math.abs(l.ux * m.ux + l.uy * m.uy) < 0.995) return false;
        var e = Math.abs(ecartLignes(m, l)), com = chevauche(m, l);
        // presque confondues, ou à moins de 20 cm l'une de l'autre côte à côte : le même mur (le bruit de la mesure l'épaissit)
        if (e < 13 || (e < 20 && com > 0.3 * l.long)) { hote = m; return true; }
        // deux faces : à moins de 45 cm, en vis-à-vis, et rien de libre entre les deux
        if (axes && !m.ep && e < 45 && com > 40 && entre(M, m, l) < 0.35) { hote = m; faces = true; return true; }
        return false;
      });
      if (!hote) { R.push(l); return; }
      if (faces) { var e2 = ecartLignes(hote, l); hote.ep = Math.abs(e2); hote.r += e2 / 2; hote.deux = true; }
      else if (!hote.deux) { var w = l.long * l.plein / (l.long * l.plein + hote.long * hote.plein); hote.r += ecartLignes(hote, l) * w * (chevauche(hote, l) > 0.3 * l.long ? 0.5 : 1); }
      l.morceaux.forEach(function (q) {
        var a = (l.ux * q[0] + l.nx * l.r) * hote.ux + (l.uy * q[0] + l.ny * l.r) * hote.uy, b = (l.ux * q[1] + l.nx * l.r) * hote.ux + (l.uy * q[1] + l.ny * l.r) * hote.uy;
        hote.morceaux.push([Math.min(a, b), Math.max(a, b), q[2]]);
      });
      hote.morceaux.sort(function (a, b) { return a[0] - b[0]; }); hote.long += l.long; hote.p = Math.max(hote.p, l.p); hote.m = Math.max(hote.m, l.m);
      hote.t0 = hote.morceaux[0][0]; hote.t1 = Math.max.apply(null, hote.morceaux.map(function (q) { return q[1]; }));
    });
    return R;
  }

  // Le long d'une ligne, tous les 5 cm : 2 mur, 1 passage (on voit au travers), 0 on ne sait pas. Puis les ouvertures.
  function profil(M, l) {
    var t0 = Infinity, t1 = -Infinity, coins = [[M.x0, M.y0], [M.x0 + M.nx * G, M.y0], [M.x0, M.y0 + M.ny * G], [M.x0 + M.nx * G, M.y0 + M.ny * G]];
    coins.forEach(function (q) { var t = q[0] * l.ux + q[1] * l.uy; t0 = Math.min(t0, t); t1 = Math.max(t1, t); });
    var n = Math.ceil((t1 - t0) / G), e = new Uint8Array(n), bas = new Uint8Array(n), haut = new Uint8Array(n), vuHaut = new Uint8Array(n), vide = new Uint8Array(n), b = l.ep / 2 + BANDE, nh = M.tranches;
    var iHaut = Math.min(nh - 2, 21), besoin = Math.max(5, Math.round(nh * 0.32));
    var masque = 0; for (var h0 = 11; (h0 + 1) * 20 <= M.H - 6; h0++) masque |= 1 << h0;   // au-dessus du plafond, c'est l'étage
    for (var k = 0; k < n; k++) {
      var t = t0 + (k + 0.5) * G, X = l.ux * t + l.nx * l.r, Y = l.uy * t + l.ny * l.r, vb = 0, vh = 0, lib = 0, nd = 0, avant = false, apres = false;
      for (var d = -b; d <= b; d += G / 2) {
        for (var dt = -1; dt <= 1; dt++) { var c = lisible(M, X + l.nx * d + l.ux * dt * 3, Y + l.ny * d + l.uy * dt * 3); if (c < 0) continue; vb |= M.pb[c]; vh |= M.ph[c]; }
      }
      // le regard a-t-il traversé la ligne ? libre au milieu et des deux côtés
      var c0 = lisible(M, X, Y), c1 = lisible(M, X + l.nx * (b + 6), Y + l.ny * (b + 6)), c2 = lisible(M, X - l.nx * (b + 6), Y - l.ny * (b + 6)), tr = 0;
      if (c0 >= 0 && c1 >= 0 && c2 >= 0) tr = M.libre[c0] & M.libre[c1] & M.libre[c2];
      [-5, 5].forEach(function (v) { var c3 = lisible(M, X + l.nx * v, Y + l.ny * v); if (c3 >= 0) tr &= M.libre[c3]; });
      var plein = bits(vb) + bits(vh);
      for (var s = iHaut; s < nh; s++) if (s < 31 ? (vb >>> s) & 1 : (vh >>> (s - 31)) & 1) haut[k] = 1;
      if (bits(vb & 0x3FC) >= 3) bas[k] = 1;                    // plein entre 20 cm et 1 m (allège d'une fenêtre)
      if (tr & masque) vuHaut[k] = 1;                      // on voit au travers au-dessus de 2,20 m : pas de linteau
      if (bits(vb & 0x7FFF8) <= 1) vide[k] = 1;            // rien entre 30 cm et 1,90 m
      var trans = bits(tr & 0x7FC);
      e[k] = plein >= besoin && (trans < 4 || plein >= besoin * 1.8) ? 2 : trans >= 2 ? 1 : 0;
    }
    return { t0: t0, n: n, e: e, bas: bas, haut: haut, vuHaut: vuHaut, vide: vide };
  }
  // Fermer les trous d'une ligne qui sont des portes, des fenêtres ou des bouts non vus : { mur: [0/1 par case], ouv: [...] }
  function fermer(M, l, P) {
    var n = P.n, mur = new Uint8Array(n), runs = [], k = 0, ouv = [], prop = new Uint8Array(n);
    // ses propres morceaux ; le reste de ce qui est plein sur la ligne, ce sont d'autres murs qui la croisent
    l.morceaux.forEach(function (q) { for (var a0 = Math.floor((q[0] - P.t0) / G) - 1; a0 <= Math.ceil((q[1] - P.t0) / G) + 1; a0++) if (a0 >= 0 && a0 < n) prop[a0] = 1; });
    while (k < n) { if (P.e[k] !== 2) { k++; continue; } var a = k; while (k < n && P.e[k] === 2) k++; runs.push([a, k]); }
    // les tout petits bouts isolés ne sont pas des murs (un mur qui croise la ligne en fait un, un pied d'escabeau aussi)
    runs.forEach(function (r) { if ((r[1] - r[0]) * G >= 10) for (var q = r[0]; q < r[1]; q++) mur[q] = 1; });
    runs = runs.filter(function (r) { return (r[1] - r[0]) * G >= 10; });
    runs.forEach(function (r) { var q = 0; for (var k2 = r[0]; k2 < r[1]; k2++) q += prop[k2]; r[2] = q * G; if (q * G < 15 && (r[1] - r[0]) * G > 20) for (k2 = r[0]; k2 < r[1]; k2++) mur[k2] = 0; });
    function monte(r) { var q = 0; for (var k3 = r[0]; k3 < r[1]; k3++) q += P.haut[k3]; return q / (r[1] - r[0]); }
    for (var i = 0; i + 1 < runs.length; i++) {
      var A = runs[i], B = runs[i + 1], g0 = A[1], g1 = B[0], L = (g1 - g0) * G, la = A[2], lb = B[2];
      var nh = 0, nv = 0, nb = 0, nt = 0, nz = 0; for (k = g0; k < g1; k++) { nz += P.vide[k]; nh += P.haut[k]; nv += P.vuHaut[k]; nb += P.bas[k]; if (P.e[k] === 1) nt++; }
      var m = g1 - g0, linteau = nh / m > 0.8 || (nh / m > 0.5 && nv / m < 0.4), ouvertHaut = nv / m > 0.3 && !linteau;
      var ferme = L <= 20 ? !ouvertHaut || L <= 10 : linteau ? L <= BAIE : !ouvertHaut && L <= PORTE && ((la >= 25 && lb >= 25) || Math.max(la, lb) >= 40);
      if (la < 15 && lb < 15) ferme = false;
      // sans linteau vu, il faut de vrais murs de chaque côté (jusqu'en haut), et que le téléphone ne soit pas passé là
      // au milieu d'une pièce qu'on relève seule
      if (ferme && L > 20 && !linteau && nt / m > 0.15 && (Math.min(monte(A), monte(B)) < 0.5 || l.traverse && l.traverse(P.t0 + g0 * G, P.t0 + g1 * G))) ferme = false;
      if (!ferme && nt / m < 0.15 && Math.min(la, lb) >= 40 && L <= 250) ferme = true;   // pas vu, entre deux bouts du même mur (un meuble devant)
      if (!ferme) continue;
      for (k = g0; k < g1; k++) mur[k] = 1;
      // une porte vue seulement de face : un linteau tout du long, et plus rien dessous
      var deFace = nh / m > 0.85 && nz / m > 0.75 && L >= 50 && L <= 110 && la >= 15 && lb >= 15;
      if (L >= 45 && nt / m > 0.3 || deFace) ouv.push({ k0: g0, k1: g1, t0: P.t0 + g0 * G - BORD, t1: P.t0 + g1 * G + BORD, larg: L + 2 * BORD, type: nb / m > 0.5 ? "fenetre" : L > 130 ? "passage" : "porte", linteau: linteau });
    }
    ouv.forEach(function (o) { hauteurs(M, l, o); });
    return { mur: mur, ouv: ouv };
  }
  // L'allège et le haut d'une ouverture : les tranches de 10 cm pleines sur au moins la moitié de sa largeur.
  function hauteurs(M, l, o) {
    var nh = M.tranches, plein = new Float32Array(nh), n = 0;
    for (var t = o.t0 + 15; t <= o.t1 - 15; t += G) {
      var vb = 0, vh = 0; n++;
      for (var d = -l.ep / 2 - BANDE; d <= l.ep / 2 + BANDE; d += G / 2) { var c = lisible(M, l.ux * t + l.nx * (l.r + d), l.uy * t + l.ny * (l.r + d)); if (c >= 0) { vb |= M.pb[c]; vh |= M.ph[c]; } }
      for (var s = 0; s < nh; s++) if (s < 31 ? (vb >>> s) & 1 : (vh >>> (s - 31)) & 1) plein[s]++;
    }
    if (!n) return;
    // l'allège se reconnaît à son dessus (le bas est souvent caché, ou hors du cadre) : deux tranches pleines de suite entre 50 cm et 1,50 m, du vide au-dessus
    var a = 0, h; for (var u = 5; u < 15; u++) if (plein[u] / n >= 0.5 && plein[u - 1] / n >= (u > 6 ? 0.4 : 0.5) && [1, 2, 3].every(function (q) { return plein[u + q] / n < 0.5; })) a = u + 1;
    o.allege = a * 10;
    for (h = Math.max(a + 4, 15); h < nh && plein[h] / n < 0.5; h++);
    o.hautVu = h < nh; o.haut = (h < nh ? h * 10 : 0);   // du sol au linteau
    o.type = o.allege ? "fenetre" : o.type === "fenetre" ? "porte" : o.type;
  }

  // ------------------------------------------------------------ 5. les cases, puis les pièces
  function decouper(M, L) {
    var x0 = M.x0, y0 = M.y0, x1 = x0 + M.nx * G, y1 = y0 + M.ny * G;
    // les quatre bords de la carte sont des lignes de plus (-1 à -4) ; chaque sommet connaît ses deux lignes
    var cs = [{ s: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], l: [-1, -2, -3, -4] }];   // l[i] : la ligne du côté s[i] -> s[i+1]
    L.forEach(function (l, il) {
      var r = [];
      cs.forEach(function (c) {
        var n = c.s.length, d = c.s.map(function (p) { var v = p[0] * l.nx + p[1] * l.ny - l.r; return Math.abs(v) < 1e-6 ? 0 : v; });
        if (d.every(function (v) { return v >= 0; }) || d.every(function (v) { return v <= 0; })) { r.push(c); return; }
        [1, -1].forEach(function (sg) {
          var s = [], li = [];
          for (var i = 0; i < n; i++) {
            var a = c.s[i], b = c.s[(i + 1) % n], da = d[i] * sg, db = d[(i + 1) % n] * sg;
            if (da >= 0) { s.push(a); li.push(da === 0 && db < 0 ? il : c.l[i]); }
            if ((da > 0 && db < 0) || (da < 0 && db > 0)) { var t = da / (da - db); s.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); li.push(da > 0 ? il : c.l[i]); }
          }
          if (s.length >= 3) r.push({ s: s, l: li });
        });
      });
      cs = r;
    });
    return cs;
  }
  function aire(s) { var a = 0; for (var i = 0; i < s.length; i++) { var b = s[(i + 1) % s.length]; a += s[i][0] * b[1] - b[0] * s[i][1]; } return a / 2; }
  function dansPoly(s, x, y) {
    var d = false; for (var i = 0, j = s.length - 1; i < s.length; j = i++) { var a = s[i], b = s[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; }
    return d;
  }
  function partLibre(M, s) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; s.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var n = 0, v = 0, pas = Math.max(2.5, Math.min(10, Math.min(x1 - x0, y1 - y0) / 6));
    for (var y = y0 + pas / 2; y < y1; y += pas) for (var x = x0 + pas / 2; x < x1; x += pas) if (dansPoly(s, x, y)) { n++; var c = lisible(M, x, y); if (c >= 0 && estLibre(M, c)) v++; }
    if (!n) { var gx = 0, gy = 0; s.forEach(function (p) { gx += p[0] / s.length; gy += p[1] / s.length; }); c = lisible(M, gx, gy); return c >= 0 && estLibre(M, c) ? 1 : 0; }
    return v / n;
  }

  // ------------------------------------------------------------ 5 bis. les cœurs des pièces, d'après l'espace libre
  // Les lignes de murs seules laissent des fuites : un mur mal pris, un bout non vu, et deux pièces n'en font qu'une. On
  // regarde aussi la place libre (là où le regard est passé, sans rien de mesuré du sol au plafond) : une pièce, c'est un
  // grand vide ; une porte, un passage étroit entre deux grands vides. On « érode » cette place libre de plus en plus
  // (passages de 1,80 m, puis 1,60 m… jusqu'à 60 cm) : chaque vide qui se détache avec une vraie surface est le cœur
  // d'une pièce. Puis chaque case libre rejoint le cœur qu'elle atteint par le plus large chemin (ligne de partage des
  // eaux) : la limite tombe dans les passages étroits, là où sont les portes. Rend { z: Int32Array (0 : rien), n }.
  function zones(M) {
    var nx = M.nx, ny = M.ny, N = nx * ny, c, i, j, k, F = new Uint8Array(N), W = new Uint8Array(N);
    // plein : au moins 5 tranches de 10 cm mesurées, sur des carrés de 10 cm (le bruit d'une case de 5 cm seule)
    for (j = 0; j + 1 < ny; j += 2) for (i = 0; i + 1 < nx; i += 2) {
      var a = j * nx + i, vb = M.pb[a] | M.pb[a + 1] | M.pb[a + nx] | M.pb[a + nx + 1], vh = M.ph[a] | M.ph[a + 1] | M.ph[a + nx] | M.ph[a + nx + 1];
      if (bits(vb) + bits(vh) >= 5) W[a] = W[a + 1] = W[a + nx] = W[a + nx + 1] = 1;
    }
    for (c = 0; c < N; c++) F[c] = (M.libre[c] & 0x3FC) || M.sol[c] >= 6 ? 1 : 0;
    // fermer les trous du libre (les rayons sont espacés) : 20 cm, puis les petits trous qui restent (< 0,3 m²)
    var d = dist(F, nx, ny, 0); for (c = 0; c < N; c++) F[c] = d[c] <= 16 ? 1 : 0;   // en cases², 4 cases = 20 cm
    d = dist(F, nx, ny, 1); for (c = 0; c < N; c++) F[c] = d[c] > 16 ? 1 : 0;
    var trou = composantes(F, nx, ny, 0); for (c = 0; c < N; c++) { var e0 = trou.z[c]; if (e0 && trou.tailles[e0] < 120 && !trou.bord[e0]) F[c] = 1; }
    // sans le plein, élargi de 10 cm
    d = dist(W, nx, ny, 0); for (c = 0; c < N; c++) if (d[c] <= 4) F[c] = 0;
    var D = dist(F, nx, ny, 1); for (c = 0; c < N; c++) D[c] = Math.sqrt(D[c]) * G;   // distance au plus proche obstacle (cm)
    var Z = new Int32Array(N), n = 0;
    [90, 80, 70, 60, 50, 45, 40, 35, 30].forEach(function (t) {
      var B = new Uint8Array(N); for (c = 0; c < N; c++) B[c] = D[c] > t ? 1 : 0;
      var C = composantes(B, nx, ny, 1), deja = new Uint8Array(C.tailles.length), nouveau = new Int32Array(C.tailles.length);
      for (c = 0; c < N; c++) if (C.z[c] && Z[c]) deja[C.z[c]] = 1;
      C.tailles.forEach(function (tl, e) { if (e && !deja[e] && tl * G * G >= (t >= 45 ? 5000 : 3500)) nouveau[e] = ++n; });
      for (c = 0; c < N; c++) if (nouveau[C.z[c]]) Z[c] = nouveau[C.z[c]];
    });
    // la ligne de partage des eaux : on inonde depuis les cœurs, le plus large d'abord
    var tas = [], prio = [];
    function pousser(c2, p) { tas.push(c2); prio.push(p); var x = tas.length - 1; while (x > 0) { var y = (x - 1) >> 1; if (prio[y] >= prio[x]) break; var t1 = tas[x]; tas[x] = tas[y]; tas[y] = t1; t1 = prio[x]; prio[x] = prio[y]; prio[y] = t1; x = y; } }
    function tirer() { var r = tas[0], lt = tas.pop(), lp = prio.pop(); if (tas.length) { tas[0] = lt; prio[0] = lp; var x = 0; for (;;) { var a2 = 2 * x + 1, b2 = a2 + 1, m = x; if (a2 < tas.length && prio[a2] > prio[m]) m = a2; if (b2 < tas.length && prio[b2] > prio[m]) m = b2; if (m === x) break; var t1 = tas[x]; tas[x] = tas[m]; tas[m] = t1; t1 = prio[x]; prio[x] = prio[m]; prio[m] = t1; x = m; } } return r; }
    var vu = new Uint8Array(N);
    for (c = 0; c < N; c++) if (Z[c]) voisins(c, function (v) { if (F[v] && !Z[v] && !vu[v]) { vu[v] = 1; pousser(v, D[v]); } });
    while (tas.length) {
      c = tirer(); var lab = 0; voisins(c, function (v) { if (!lab && Z[v]) lab = Z[v]; }); Z[c] = lab;
      voisins(c, function (v) { if (F[v] && !Z[v] && !vu[v]) { vu[v] = 1; pousser(v, D[v]); } });
    }
    function voisins(c2, f) { var x = c2 % nx; if (x > 0) f(c2 - 1); if (x < nx - 1) f(c2 + 1); if (c2 >= nx) f(c2 - nx); if (c2 + nx < N) f(c2 + nx); }
    return { z: Z, n: n };
  }
  // Composantes (4 voisins) des cases qui valent v : { z, tailles, bord (touche le bord de la carte) }.
  function composantes(B, nx, ny, v) {
    var N = nx * ny, z = new Int32Array(N), tailles = [0], bord = [false], pile = [];
    for (var c = 0; c < N; c++) {
      if (B[c] !== v || z[c]) continue;
      var e = tailles.length, t = 0, b = false; z[c] = e; pile.push(c);
      while (pile.length) {
        var q = pile.pop(), x = q % nx; t++; if (x === 0 || x === nx - 1 || q < nx || q >= N - nx) b = true;
        if (x > 0 && B[q - 1] === v && !z[q - 1]) { z[q - 1] = e; pile.push(q - 1); }
        if (x < nx - 1 && B[q + 1] === v && !z[q + 1]) { z[q + 1] = e; pile.push(q + 1); }
        if (q >= nx && B[q - nx] === v && !z[q - nx]) { z[q - nx] = e; pile.push(q - nx); }
        if (q + nx < N && B[q + nx] === v && !z[q + nx]) { z[q + nx] = e; pile.push(q + nx); }
      }
      tailles.push(t); bord.push(b);
    }
    return { z: z, tailles: tailles, bord: bord };
  }
  // Distance (au carré, en cases) de chaque case à la plus proche case qui ne vaut pas v (Felzenszwalb).
  function dist(B, nx, ny, v) {
    var INF = 1e9, N = nx * ny, f = new Float64Array(N), k, i, j;
    for (k = 0; k < N; k++) f[k] = B[k] === v ? INF : 0;
    var n = Math.max(nx, ny), g = new Float64Array(n), h = new Float64Array(n), w = new Int32Array(n), zz = new Float64Array(n + 1);
    function passe(m) {
      var q, kk = 0; w[0] = 0; zz[0] = -INF; zz[1] = INF;
      for (q = 1; q < m; q++) { var s; for (;;) { s = ((g[q] + q * q) - (g[w[kk]] + w[kk] * w[kk])) / (2 * q - 2 * w[kk]); if (s <= zz[kk]) kk--; else break; } kk++; w[kk] = q; zz[kk] = s; zz[kk + 1] = INF; }
      kk = 0; for (q = 0; q < m; q++) { while (zz[kk + 1] < q) kk++; h[q] = (q - w[kk]) * (q - w[kk]) + g[w[kk]]; }
    }
    for (i = 0; i < nx; i++) { for (j = 0; j < ny; j++) g[j] = f[j * nx + i]; passe(ny); for (j = 0; j < ny; j++) f[j * nx + i] = h[j]; }
    for (j = 0; j < ny; j++) { for (i = 0; i < nx; i++) g[i] = f[j * nx + i]; passe(nx); for (i = 0; i < nx; i++) f[j * nx + i] = h[i]; }
    return f;
  }

  // Le cœur de pièce d'une case : celui de la plupart de sa place libre (0 : aucun, ou trop peu de place étiquetée).
  function zoneDe(M, z, s) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; s.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var n = 0, v = {}, pas = Math.max(2.5, Math.min(10, Math.min(x1 - x0, y1 - y0) / 6));
    for (var y = y0 + pas / 2; y < y1; y += pas) for (var x = x0 + pas / 2; x < x1; x += pas) if (dansPoly(s, x, y)) { n++; var c = lisible(M, x, y), e = c >= 0 ? z[c] : 0; if (e) v[e] = (v[e] || 0) + 1; }
    var m = 0, mv = 0; Object.keys(v).forEach(function (e) { if (v[e] > mv) { mv = v[e]; m = +e; } });
    return n && mv >= 0.25 * n ? m : 0;
  }
  function pieces(M, L, chemin, o) {
    if (o.seule) L.forEach(function (l) {
      l.traverse = function (a, b) { return chemin.some(function (q, i) { if (!i) return false; var p = chemin[i - 1], d0 = p[0] * l.nx + p[1] * l.ny - l.r, d1 = q[0] * l.nx + q[1] * l.ny - l.r; if (d0 * d1 > 0 || d0 === d1) return false; var k = d0 / (d0 - d1), t = (p[0] + k * (q[0] - p[0])) * l.ux + (p[1] + k * (q[1] - p[1])) * l.uy; return t > a && t < b; }); };
    });
    var prof = L.map(function (l) { return profil(M, l); }), F = L.map(function (l, i) { return fermer(M, l, prof[i]); }), cs = decouper(M, L);
    // les côtés communs : même ligne, mêmes bornes (à 1 mm près)
    var cotesDe = {}, Z = o.seule ? null : zones(M);
    cs.forEach(function (c, ic) {
      c.libre = partLibre(M, c.s); c.aire = Math.abs(aire(c.s)); c.v = []; c.g = -1; c.z = Z ? zoneDe(M, Z.z, c.s) : 0;
      c.s.forEach(function (a, i) {
        var il = c.l[i], b = c.s[(i + 1) % c.s.length]; if (il < 0) { c.v.push({ il: il, mur: 1, L: hyp(b[0] - a[0], b[1] - a[1]) }); return; }
        var l = L[il], ta = a[0] * l.ux + a[1] * l.uy, tb = b[0] * l.ux + b[1] * l.uy, t0 = Math.min(ta, tb), t1 = Math.max(ta, tb);
        var k0 = Math.floor((t0 - prof[il].t0) / G + 0.5), k1 = Math.ceil((t1 - prof[il].t0) / G - 0.5), n = 0, m = 0, vu = 0;
        for (var k = k0; k < Math.max(k1, k0 + 1); k++) if (k >= 0 && k < prof[il].n) { n++; m += F[il].mur[k]; if (!F[il].mur[k] && prof[il].e[k] === 1) vu++; }
        var w = { il: il, t0: t0, t1: t1, L: t1 - t0, mur: n ? m / n : 0, vu: vu * G, ic: ic, i: i }; c.v.push(w);
        var cle = il + ":" + Math.round((t0 + t1) / 2 * 2); [cle, il + ":" + (Math.round((t0 + t1) / 2 * 2) + 1), il + ":" + (Math.round((t0 + t1) / 2 * 2) - 1)].some(function (q) {
          var y = cotesDe[q]; if (y && y.ic !== ic && !y.vis && Math.abs(y.L - w.L) < 1) { y.vis = w; w.vis = y; return true; } return false;
        });
        if (!w.vis) cotesDe[cle] = w;
      });
    });
    // réunir de proche en proche : deux cases libres sans mur entre elles
    var ng = 0;
    function propager(ic, g) {
      var pile = [ic]; cs[ic].g = g;
      while (pile.length) { var c = cs[pile.pop()]; c.v.forEach(function (w) { if (!w.vis || w.mur >= 0.5 || !ouvert(w)) return; var q = cs[w.vis.ic]; if (q.g >= 0 || q.libre < 0.3 || q.z !== c.z) return; q.g = g; pile.push(w.vis.ic); }); }
    }
    // Un côté sans mur n'est pas forcément ouvert : on peut ne pas l'avoir vu (derrière un meuble, un coin d'ombre, ou un
    // mur que le téléphone a mal pris). On passe d'une case à l'autre si le regard l'a traversé, ou si on y est passé.
    function ouvert(w) {
      if (w.L < 25 || w.vu >= Math.min(40, 0.3 * w.L)) return true;
      if (w.passe == null) { var c = cs[w.ic], a = c.s[w.i], b = c.s[(w.i + 1) % c.s.length]; w.passe = w.vis.passe = traverse(a, b); }
      return w.passe;
    }
    function traverse(a, b) {
      for (var i = 1; i < chemin.length; i++) {
        var p = chemin[i - 1], q = chemin[i], d1 = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), d2 = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
        if (d1 * d2 > 0) continue;
        var d3 = (q[0] - p[0]) * (a[1] - p[1]) - (q[1] - p[1]) * (a[0] - p[0]), d4 = (q[0] - p[0]) * (b[1] - p[1]) - (q[1] - p[1]) * (b[0] - p[0]);
        if (d3 * d4 <= 0) return true;
      }
      return false;
    }
    chemin.forEach(function (q) {
      cs.some(function (c, ic) { if (!dansPoly(c.s, q[0], q[1])) return false; if (c.g < 0 && c.libre >= 0.15) propager(ic, ng++); if (c.g >= 0) c.passe = (c.passe || 0) + 1; return true; });
    });
    // un petit morceau sans cœur (moins de 2,5 m²), collé à une pièce par un côté ouvert : il en fait partie
    var zg = [], ag = [];
    cs.forEach(function (c) { if (c.g < 0) return; ag[c.g] = (ag[c.g] || 0) + c.aire; if (c.z) zg[c.g] = c.z; });
    for (var g0 = 0; g0 < ng; g0++) {
      if (zg[g0] || !ag[g0] || ag[g0] >= 25000) continue;
      var lien = {}; cs.forEach(function (c) { if (c.g !== g0) return; c.v.forEach(function (w) { var q = w.vis && cs[w.vis.ic]; if (q && q.g >= 0 && q.g !== g0 && w.mur < 0.5 && ouvert(w)) lien[q.g] = (lien[q.g] || 0) + w.L; }); });
      var meilleur = -1; Object.keys(lien).forEach(function (k) { if (meilleur < 0 || lien[k] > lien[meilleur]) meilleur = +k; });
      if (meilleur >= 0) { cs.forEach(function (c) { if (c.g === g0) c.g = meilleur; }); ag[meilleur] += ag[g0]; ag[g0] = 0; }
    }
    // les cases oubliées, presque entourées par une même pièce (derrière un meuble, un coin sombre)
    for (var tour = 0; tour < 4; tour++) cs.forEach(function (c) {
      if (c.g >= 0) return;
      var t = {}, tot = 0; c.v.forEach(function (w) { tot += w.L; var q = w.vis && cs[w.vis.ic]; if (q && w.mur < 0.5 && q.g >= 0 && (!c.z || !zg[q.g] || zg[q.g] === c.z)) t[q.g] = (t[q.g] || 0) + w.L; });
      Object.keys(t).forEach(function (g) {
        var murs = c.v.reduce(function (s, w) { return s + (w.mur >= 0.5 ? w.L : 0); }, 0);
        if (t[g] > 0.2 * tot && t[g] + murs > 0.92 * tot && (c.libre > 0.1 || murs > 0.25 * tot || t[g] > 0.6 * tot)) c.g = +g;
      });
    });
    // les pièces : surface, temps passé
    var res = [];
    for (var g = 0; g < ng; g++) {
      var A = 0, passe = 0, cg = cs.filter(function (c) { return c.g === g; }); cg.forEach(function (c) { A += c.aire; passe += c.passe || 0; });
      if (A < (o.mini || 9000) || !passe) { cg.forEach(function (c) { c.g = -2; }); continue; }
      var ct = contour(cs, g, L); if (!ct) continue;
      res.push({ g: g, aire: A, passe: passe, coins: ct.coins, lignes: ct.lignes });
    }
    // les ouvertures : entre deux pièces, ou d'une pièce vers dehors ; pas au milieu d'une même pièce
    res.forEach(function (R) {
      R.ouvertures = [];
      R.coins.forEach(function (a, i) {
        var il = R.lignes[i]; if (il < 0) return; var l = L[il], b = R.coins[(i + 1) % R.coins.length], ta = a[0] * l.ux + a[1] * l.uy, tb = b[0] * l.ux + b[1] * l.uy, t0 = Math.min(ta, tb), t1 = Math.max(ta, tb);
        F[il].ouv.forEach(function (o2) {
          var x0 = Math.max(o2.t0, t0), x1 = Math.min(o2.t1, t1); if (x1 - x0 < 40) return;
          var X = l.ux * (x0 + x1) / 2 + l.nx * l.r, Y = l.uy * (x0 + x1) / 2 + l.ny * l.r, d = l.ep / 2 + 25, g1 = groupe(cs, X + l.nx * d, Y + l.ny * d), g2 = groupe(cs, X - l.nx * d, Y - l.ny * d);
          if (g1 === g2 && g1 >= 0) return;
          R.ouvertures.push({ cote: i, ligne: il, x0: Math.abs(x0 - ta) < Math.abs(x1 - ta) ? Math.abs(x0 - ta) : Math.abs(x1 - ta), larg: x1 - x0, type: o2.type, allege: o2.allege || 0, haut: o2.haut || 0, vers: g1 === R.g ? g2 : g1, P: [X, Y] });
        });
      });
    });
    // Les passages pris à pied : là où le trajet sort d'une pièce par un côté sans mur mesuré, il y a une ouverture,
    // même si le calcul n'y a pas vu de porte (le regard ne l'a pas prise de face, ou la pièce voisine est restée à
    // part). Sans elle, le passage devenait un mur dans le plan et, en 3D, un mur peint de ce qu'on voyait au travers.
    if (!o.seule) res.forEach(function (R) {
      var n = R.coins.length;
      R.coins.forEach(function (a, i) {
        var b = R.coins[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], Lc = hyp(dx, dy); if (Lc < 60) return;
        var ux = dx / Lc, uy = dy / Lc, il = R.lignes[i], l = il >= 0 ? L[il] : null, ts = [];
        for (var k = 1; k < chemin.length; k++) {
          var p0 = chemin[k - 1], q = chemin[k], d1 = ux * (p0[1] - a[1]) - uy * (p0[0] - a[0]), d2 = ux * (q[1] - a[1]) - uy * (q[0] - a[0]);
          if (d1 * d2 > 0 || d1 === d2) continue;
          var f = d1 / (d1 - d2), X = p0[0] + f * (q[0] - p0[0]), Y = p0[1] + f * (q[1] - p0[1]), t = (X - a[0]) * ux + (Y - a[1]) * uy;
          if (t > 15 && t < Lc - 15) ts.push(t);
        }
        ts.sort(function (u, v) { return u - v; });
        var tas = []; ts.forEach(function (t) { var d = tas[tas.length - 1]; if (d && t - d[d.length - 1] < 60) d.push(t); else tas.push([t]); });
        tas.forEach(function (d) {
          var tm = d[Math.floor(d.length / 2)], X = a[0] + ux * tm, Y = a[1] + uy * tm;
          if (R.ouvertures.some(function (o2) { return o2.cote === i && tm > o2.x0 - 30 && tm < o2.x0 + o2.larg + 30; })) return;
          var x0 = Math.max(0, tm - 40), x1 = Math.min(Lc, tm + 40);
          if (l) {   // le long de la ligne : jusqu'au mur mesuré de chaque côté (1,20 m au plus) ; un mur mesuré au passage : c'est la dérive, pas une porte
            var Fm = F[il].mur, P0 = prof[il].t0, ta = a[0] * l.ux + a[1] * l.uy, sg = ux * l.ux + uy * l.uy > 0 ? 1 : -1, kk = function (t) { return Math.floor((ta + sg * t - P0) / G); };
            var mu = function (t) { var c = kk(t); return c >= 0 && c < Fm.length ? Fm[c] : 0; };
            if (mu(tm) || mu(tm - 10) && mu(tm + 10)) return;
            x0 = tm; while (x0 > Math.max(0, tm - 60) && !mu(x0 - G)) x0 -= G;
            x1 = tm; while (x1 < Math.min(Lc, tm + 60) && !mu(x1 + G)) x1 += G;
            if (x1 - x0 < 70) { var c0 = (x0 + x1) / 2; x0 = Math.max(0, c0 - 35); x1 = Math.min(Lc, c0 + 35); }
          }
          var lg = x1 - x0, PX = a[0] + ux * (x0 + x1) / 2, PY = a[1] + uy * (x0 + x1) / 2;
          // de l'autre côté, à 30 à 80 cm : une autre pièce mesurée ; sinon (le trajet sort vers ce que le plan n'a pas
          // gardé), on ne perce rien : ce serait une ouverture inventée
          var vers = -1; [30, 55, 80].some(function (e) { [1, -1].some(function (sg) { var g2 = groupe(cs, PX + sg * uy * e, PY - sg * ux * e); if (g2 >= 0 && g2 !== R.g) vers = g2; return vers >= 0; }); return vers >= 0; });
          if (vers < 0) return;
          R.ouvertures.push({ cote: i, ligne: il, x0: x0, larg: lg, type: lg > 105 ? "passage" : "porte", allege: 0, haut: 204, vers: vers, P: [PX, PY], pied: true });
        });
      });
    });
    return { pieces: res, cases: cs, profils: prof, fermes: F };
  }
  function groupe(cs, x, y) { for (var i = 0; i < cs.length; i++) if (cs[i].g >= 0 && dansPoly(cs[i].s, x, y)) return cs[i].g; return -1; }
  // Le tour d'une pièce : les côtés de ses cases qui donnent ailleurs, mis bout à bout ; les coins alignés disparaissent.
  function contour(cs, g, L) {
    var ar = [];
    cs.forEach(function (c) { if (c.g !== g) return; var sens = aire(c.s) > 0; c.v.forEach(function (w, i) { if (w.vis && cs[w.vis.ic].g === g) return; var a = c.s[i], b = c.s[(i + 1) % c.s.length]; ar.push(sens ? { a: a, b: b, il: w.il } : { a: b, b: a, il: w.il }); }); });
    var tours = [];
    while (ar.length) {
      var t = [ar.shift()], ok = true;
      while (ok) {
        var f = t[t.length - 1].b; if (t.length > 2 && hyp(f[0] - t[0].a[0], f[1] - t[0].a[1]) < 0.5) break;
        var ik = -1, bd = 0.5; ar.forEach(function (x, i) { var d = hyp(x.a[0] - f[0], x.a[1] - f[1]); if (d < bd) { bd = d; ik = i; } });
        if (ik < 0) { ok = false; break; } t.push(ar.splice(ik, 1)[0]);
      }
      if (ok && t.length >= 3) tours.push(t);
    }
    if (!tours.length) return null;
    tours.sort(function (a, b) { return Math.abs(aire(b.map(function (e) { return e.a; }))) - Math.abs(aire(a.map(function (e) { return e.a; }))); });
    var T = tours[0].slice(), chg = true;
    while (chg && T.length > 3) {   // même ligne à la suite : un seul côté
      chg = false;
      for (var i = 0; i < T.length; i++) { var n = T[(i + 1) % T.length]; if (T[i].il === n.il) { T[i] = { a: T[i].a, b: n.b, il: n.il }; T.splice((i + 1) % T.length, 1); chg = true; break; } }
    }
    T = nettoyer(T, L);
    return { coins: T.map(function (e) { return e.a; }), lignes: T.map(function (e) { return e.il; }) };
  }
  // Les petits crans (moins de 24 cm) viennent du bruit : le côté court disparaît, ses voisins se rejoignent.
  function nettoyer(T, L) {
    function croise(i, j) { var a = L[i], b = L[j]; if (!a || !b) return null; var d = a.nx * b.ny - a.ny * b.nx; if (Math.abs(d) < 0.15) return null; return [(a.r * b.ny - b.r * a.ny) / d, (a.nx * b.r - b.nx * a.r) / d]; }
    // un côté court et de biais, sans vrai mur derrière : un coin mal vu, ses deux voisins se rejoignent
    function biais(e, i) {
      var n = T.length, l = L[e.il]; if (l && l.haut >= 0.7 && l.long >= 90) return false;
      return [T[(i + n - 1) % n], T[(i + 1) % n]].every(function (v) { var a = L[v.il]; if (!a || !l) return true; var c = Math.abs(a.ux * l.ux + a.uy * l.uy); return c > 0.3 && c < 0.96; });
    }
    for (var tour = 0; tour < 40 && T.length > 3; tour++) {
      var k = -1, bl = 24; T.forEach(function (e, i) { var l = hyp(e.b[0] - e.a[0], e.b[1] - e.a[1]); if (T.length > 4 && biais(e, i)) l *= 0.33; if (l < bl) { bl = l; k = i; } });
      if (k < 0) break;
      var n = T.length, a = T[(k + n - 1) % n], b = T[(k + 1) % n], P = croise(a.il, b.il), M = [(T[k].a[0] + T[k].b[0]) / 2, (T[k].a[1] + T[k].b[1]) / 2];
      if (P && hyp(P[0] - M[0], P[1] - M[1]) < 55) { a.b = P; b.a = P; T.splice(k, 1); continue; }
      // deux côtés parallèles décalés de presque rien : un seul, sur le plus long
      var la = hyp(a.b[0] - a.a[0], a.b[1] - a.a[1]), lb = hyp(b.b[0] - b.a[0], b.b[1] - b.a[1]), av = T[(k + n - 2) % n], ap = T[(k + 2) % n], il = la >= lb ? a.il : b.il, l = L[il];
      function surLigne(q, autre) { var Q = croise(il, autre); if (Q && hyp(Q[0] - q[0], Q[1] - q[1]) < 60) return Q; if (!l) return q; var d = q[0] * l.nx + q[1] * l.ny - l.r; return [q[0] - d * l.nx, q[1] - d * l.ny]; }
      if (n <= 4) break;
      var p0 = surLigne(a.a, av.il), p1 = surLigne(b.b, ap.il), neuf = { a: p0, b: p1, il: il };
      av.b = p0; ap.a = p1; T = T.filter(function (e) { return e !== a && e !== b && e !== T[k]; }); var ia = T.indexOf(av); T.splice(ia + 1, 0, neuf);
    }
    return T;
  }

  // ------------------------------------------------------------ tout un niveau
  // o.axes : vrai pour un logement (les deux faces d'un mur donnent son axe) ; faux pour une pièce seule (ses murs vus de dedans).
  function niveau(pts, libre, chemin, z0, o) {
    o = o || {};
    var Hm = plafond(pts, chemin, z0), H = o.hauteur || Hm || hautVu(pts, chemin, z0) || 250, M = carte(pts, libre, chemin, z0, H, o.marge || 450); if (!M) return null;
    var L = lignes(M); redresser(L); L = L.concat(bouts(M, L)); L = reunir(M, L, !!o.axes).filter(function (l) { return l.long >= (l.bout ? 40 : 45); });
    var ici = chemin.filter(function (q) { return q[2] > z0 + 60 && q[2] < z0 + 215; });
    var R = pieces(M, L, ici, o);
    return { z: z0, H: H, hauteurMesuree: !!(o.hauteur || Hm), lignes: L, pieces: R.pieces, carte: M, detail: R };
  }
  // Tout le logement : { niveaux: [{ z, H, lignes, pieces }], escaliers }
  function logement(pts, libre, chemin, o) {
    var N = niveaux(pts, chemin), res = { niveaux: [], escaliers: N.escaliers || [] };
    N.liste.forEach(function (n) { var r = niveau(pts, libre, chemin, n.z, { axes: true, mini: o && o.mini }); if (r && r.pieces.length) res.niveaux.push(r); });
    return res;
  }
  // Une pièce seule : celle où le téléphone a passé le plus de temps.
  function piece(pts, libre, chemin, o) {
    var N = niveaux(pts, chemin), g = N.liste.slice().sort(function (a, b) { return b.n - a.n; })[0], z0 = g ? g.z : 0;
    var r = niveau(pts, libre, chemin, z0, { hauteur: o && o.hauteur, seule: true }); if (!r || !r.pieces.length) return null;
    var b = r.pieces.slice().sort(function (a, c) { return c.passe - a.passe || c.aire - a.aire; })[0];
    return { z: z0, coins: b.coins, lignes: b.lignes, ouvertures: b.ouvertures, H: r.H, hauteurMesuree: r.hauteurMesuree, aire: b.aire, niveau: r };
  }

  window.Batir = { niveaux: niveaux, niveau: niveau, logement: logement, piece: piece, libreDepuisPhotos: libreDepuisPhotos, plafond: plafond, carte: carte, estLibre: estLibre, nPlein: nPlein, aire: aire, dansPoly: dansPoly, G: G,
    _: { zones: zones, lignes: lignes, redresser: redresser, bouts: bouts, reunir: reunir, mural: mural, pieces: pieces, affiner: affiner } };   // _ : pour les pages d'essai
})();
