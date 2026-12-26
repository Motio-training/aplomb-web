/*
 * État des lieux : la pièce telle qu'elle était le jour du scan (vue 3D « En l'état »). Les calculs, sans écran.
 *
 * Avant (0.85 à 0.90), chaque mur recevait un carré de 45 à 100 cm découpé dans une photo, puis répété : un placard
 * ou un escabeau pris dans le carré se retrouvait partout sur le mur. Ici, chaque surface (chaque mur, le sol, le
 * plafond) est reconstruite EN ENTIER, une seule fois, à sa vraie taille :
 *  - le scan donne, pour chaque photo, la place et l'orientation de l'appareil (mesure en marchant : mesurées par
 *    ARCore ; scan à 360° : calculées après « Générer ») ; la pièce est connue (coins mesurés, hauteur) ;
 *  - chaque point d'une surface est donc visible à un endroit précis de chaque photo (projection, sans IA) : on va y
 *    lire sa couleur. Plusieurs photos voient le même point : la plus de face et la plus proche l'emporte nettement
 *    (deux photos prises de deux endroits ne montrent pas un escabeau au même endroit du mur : les mélanger le
 *    dédouble), et le bord d'une photo compte peu (pas de raccord visible) ;
 *  - les photos n'ont pas la même exposition : un gain par photo est réglé pour qu'elles s'accordent là où elles se
 *    recouvrent ;
 *  - dans une pièce en L, un mur peut en cacher un autre : un point caché n'est pas lu sur cette photo ;
 *  - un mur que le scan n'a pas vu est complété par la photo de ce mur prise à la main (« Mes photos »), si ses
 *    quatre coins y sont pointés : elle ne sert que là où le scan n'a rien ;
 *  - ce qu'aucune photo n'a vu est complété par les couleurs voisines (flou), et compté : « vu » donne la part de la
 *    surface réellement photographiée.
 * Limite, à dire : sans mesure de profondeur (scans d'avant 0.93, téléphones sans « Depth API »), ce qui est posé DEVANT
 * un mur (escabeau, meuble) est vu comme peint sur ce mur. Avec la profondeur, voir « la forme mesurée » plus bas.
 *
 * Unités : centimètres, repère de la pièce (x à droite, y vers le bas, z vers le haut), comme scan.js.
 * Sortie de fabriquer : { v, date, ar, hauteur, coins: [[x, y]…], sens, oeil: [x, y, z], cap: [dx, dy],
 *   murs: { i: { data, w, h, vu, couleur, renfort } | { couleur, vu: 0 } }, sol: { data, w, h, x, y, dx, dy, vu, couleur },
 *   plafond: { … } }   (data : image JPEG en data URL ; l'image d'un mur se lit comme on le voit de la pièce, de gauche
 *   à droite ; « sens » dit si son coin de départ est à gauche (1) ou à droite (-1)).
 */
"use strict";
(function () {
  var PX_CM = 2.8, COTE_MUR = 1400, COTE_SOL = 1100, BORD = 0.14, PUISSANCE = 8, SEUIL = 1e-10, RENFORT = 1e-7;

  function Sc() { return window.Scan; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  // ------------------------------------------------------------ la pièce mesurée
  // Les coins de la pièce le jour du scan (mesurés quand on les a, sinon ceux du plan à l'échelle trouvée) et sa
  // hauteur : comme scan.js (vues).
  function mesure(p, scan) {
    var R = scan && scan.resultat && scan.resultat.pose; if (!R || !R.ok || !R.pose) return null;
    var n = p.coins.length, s = R.pose.s || 1, gx = 0, gy = 0;
    p.coins.forEach(function (c) { gx += c.x / n; gy += c.y / n; });
    var cs0 = p.coins.map(function (c) { return [gx + s * (c.x - gx), gy + s * (c.y - gy)]; });
    var cs = (R.coins || []).map(function (c, k) { return c && !R.horsPlan ? [c.x, c.y] : cs0[k]; });
    if (cs.length !== n) cs = cs0;
    // la pièce mesurée n'a pas les coins du plan : on la montre telle qu'elle a été mesurée
    if (R.autreForme && R.forme && R.forme.length >= 3) return { coins: (window.Contour ? window.Contour.sansPointes : function (C) { return C; })(R.forme.map(function (c) { return [c.x, c.y]; })), propre: true, hauteur: R.hauteur || p.hauteur || 250, pose: R.pose, ar: true };
    return { coins: cs, hauteur: (R.ar && R.hauteur) || p.hauteur || 250, pose: R.pose, ar: !!R.ar };
  }
  // Les ouvertures relevées avec la mesure, posées sur les côtés de la pièce : [{ i, x0, x1 (cm depuis le premier coin du
  // côté), z0, z1, type }]. Un scan d'avant la 0.94 n'en a pas : batir.js les cherche dans ses points.
  function ouverturesMesurees(scan, M, P) {
    var l = scan.ouvertures;
    if (!l && M.ar && scan.nuage && window.Batir) try {
      var N = scan.nuage, b = N.p || JSON.parse(P.texte(N.nom)).p, n = b.length >> 2, pts = new Float32Array(n * 4);
      for (var k = 0; k < n; k++) { pts[k * 4] = b[k * 4] / 10; pts[k * 4 + 1] = -b[k * 4 + 1] / 10; pts[k * 4 + 2] = b[k * 4 + 2] / 10; pts[k * 4 + 3] = b[k * 4 + 3]; }
      var cams = scan.photos.concat(scan.sol ? [scan.sol] : [], scan.plus || []).filter(function (x) { return x && x.p; }).map(function (x) { return Sc().camera(x, { ar: true, c: -Math.PI / 2, tx: 0, ty: 0, kf: 1 }); });
      var R = window.Batir.piece(pts, window.Batir.libreDepuisPhotos(pts, cams, 0), cams.map(function (c) { return c.C; }), {});
      l = R ? R.ouvertures.map(function (o) { return { c: [o.P[0] / 100, -o.P[1] / 100], larg: o.larg, type: o.type, allege: o.allege, haut: o.haut }; }) : [];
    } catch (e) { l = []; }
    var r = [], cs = M.coins;
    (l || []).forEach(function (o) {
      var q = Sc().versPlan(M.pose.c, [o.c[0] * 100, o.c[1] * 100, 0]), x = q[0] + M.pose.tx, y = q[1] + M.pose.ty, best = null;
      cs.forEach(function (A, i) {
        var B = cs[(i + 1) % cs.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < o.larg * 0.8) return;
        var ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, t = (x - A[0]) * ux + (y - A[1]) * uy, d = Math.abs((x - A[0]) * -uy + (y - A[1]) * ux); if (t < 0 || t > L || d > 35) return;
        if (!best || d < best.d) best = { i: i, t: t, d: d, L: L };
      });
      if (!best) return;
      var m = o.type === "fenetre" ? 0 : 3, x0 = Math.max(0, best.t - o.larg / 2 - m), x1 = Math.min(best.L, best.t + o.larg / 2 + m);   // les points du bord d'un tableau rognent un peu l'ouverture
      if (x1 - x0 < 35) return;
      r.push({ i: best.i, x0: x0, x1: x1, z0: o.type === "fenetre" ? o.allege || 90 : 0, z1: Math.min(M.hauteur, o.haut || (o.type === "fenetre" ? 210 : 206)), type: o.type });
    });
    return r;
  }
  // La forme mesurée n'a pas les côtés du plan : un de ses côtés est ouvert (le passage entre deux pièces sans mur, une
  // « limite ») quand il longe, à 30 cm près et presque parallèle, un côté ouvert du plan sur au moins les deux tiers de
  // sa longueur. Sans cela, ce passage devenait un mur, peint de ce qu'on voyait au travers (images fantômes).
  function ouvertsMesures(cs, p) {
    var o = p.ouverts || {}, pc = p.coins || [], r = {}, ouv = Object.keys(o).filter(function (k) { return o[k] && pc[+k]; }).map(function (k) { var a = pc[+k], b = pc[(+k + 1) % pc.length]; return [[a.x, a.y], [b.x, b.y]]; });
    if (!ouv.length) return null;
    cs.forEach(function (A, i) {
      var B = cs[(i + 1) % cs.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 20) return;
      var ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, n = 0, k;
      for (k = 0; k < 10; k++) {
        var t = (k + 0.5) / 10, X = A[0] + (B[0] - A[0]) * t, Y = A[1] + (B[1] - A[1]) * t;
        if (ouv.some(function (s) { var dx = s[1][0] - s[0][0], dy = s[1][1] - s[0][1], l = Math.hypot(dx, dy); if (l < 1 || Math.abs(ux * dy - uy * dx) / l > 0.26) return false; var u = ((X - s[0][0]) * dx + (Y - s[0][1]) * dy) / (l * l); if (u < -0.05 || u > 1.05) return false; return Math.abs((X - s[0][0]) * dy - (Y - s[0][1]) * dx) / l < 30; })) n++;
      }
      if (n >= 7) r[i] = true;
    });
    return r;
  }
  function aire2(cs) { var s = 0; cs.forEach(function (q, i) { var r = cs[(i + 1) % cs.length]; s += q[0] * r[1] - r[0] * q[1]; }); return s; }
  // Les surfaces : pixel (i, j) -> point O + i U + j V ; n : normale tournée vers la pièce.
  function surfaces(cs, H, ouverts) {
    var n = cs.length, sens = aire2(cs) > 0 ? 1 : -1, S = [];
    cs.forEach(function (A, i) {
      var B = cs[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 20 || (ouverts && ouverts[i])) return;
      var G = sens > 0 ? A : B, D = sens > 0 ? B : A;   // G : le coin à gauche quand on regarde le mur depuis la pièce
      var ex = (D[0] - G[0]) / L, ey = (D[1] - G[1]) / L, s = Math.min(PX_CM, COTE_MUR / Math.max(L, H));
      S.push({ sorte: "mur", i: i, w: Math.max(8, Math.round(L * s)), h: Math.max(8, Math.round(H * s)), L: L, H: H,
        O: [G[0], G[1], H], U: [ex * L, ey * L, 0], V: [0, 0, -H], n: [-ey, ex, 0] });
    });
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    cs.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    var dx = x1 - x0, dy = y1 - y0, ss = Math.min(PX_CM * 0.75, COTE_SOL / Math.max(dx, dy));
    [["sol", 0, 1], ["plafond", H, -1]].forEach(function (k) {
      S.push({ sorte: k[0], w: Math.max(8, Math.round(dx * ss)), h: Math.max(8, Math.round(dy * ss)), x: x0, y: y0, dx: dx, dy: dy,
        O: [x0, y0, k[1]], U: [dx, 0, 0], V: [0, dy, 0], n: [0, 0, k[2]] });
    });
    S.forEach(function (s) { s.U = s.U.map(function (v) { return v / s.w; }); s.V = s.V.map(function (v) { return v / s.h; }); });   // par pixel
    return S;
  }
  function dedans(cs, x, y) {
    var d = false;
    for (var i = 0, j = cs.length - 1; i < cs.length; j = i++) {
      var a = cs[i], b = cs[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d;
    }
    return d;
  }
  function convexe(cs) {
    var s = 0, n = cs.length;
    for (var i = 0; i < n; i++) {
      var a = cs[i], b = cs[(i + 1) % n], c = cs[(i + 2) % n], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(z) < 1) continue;
      if (s && (z > 0) !== (s > 0)) return false;
      s = z;
    }
    return true;
  }
  // Un mur de la pièce coupe-t-il la vue entre l'appareil C et le point P (vus de dessus) ? sauf : le mur de P.
  function cache(cs, C, P, sauf) {
    var n = cs.length, dx = P[0] - C[0], dy = P[1] - C[1];
    for (var k = 0; k < n; k++) {
      if (k === sauf) continue;
      var A = cs[k], B = cs[(k + 1) % n], ex = B[0] - A[0], ey = B[1] - A[1], den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      var t = ((A[0] - C[0]) * ey - (A[1] - C[1]) * ex) / den, u = ((A[0] - C[0]) * dy - (A[1] - C[1]) * dx) / den;
      if (t > 0.002 && t < 0.985 && u > 0.004 && u < 0.996) return true;
    }
    return false;
  }
  // Les pixels du sol (ou du plafond) qui sont dans la pièce.
  function zone(s, cs) {
    var w = s.w, h = s.h, z = new Uint8Array(w * h), i, j;
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) if (dedans(cs, s.O[0] + (i + 0.5) * s.U[0], s.O[1] + (j + 0.5) * s.V[1])) z[j * w + i] = 1;
    return z;
  }

  // ------------------------------------------------------------ les images
  function taille(im) { return [im.naturalWidth || im.width, im.naturalHeight || im.height]; }
  function pixels(im, reduit) {
    var t = taille(im), k = reduit ? Math.min(1, reduit / Math.max(t[0], t[1])) : 1, W = Math.max(1, Math.round(t[0] * k)), Hh = Math.max(1, Math.round(t[1] * k));
    var c = document.createElement("canvas"); c.width = W; c.height = Hh;
    var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, W, Hh);
    var d = x.getImageData(0, 0, W, Hh).data; c.width = c.height = 1;   // rend la mémoire du canevas tout de suite
    return { w: W, h: Hh, d: d };
  }
  // Une source : une photo et de quoi trouver, pour le pixel (i, j) d'une surface, le pixel de la photo qui le montre :
  //   z = z0 + i z1 + j z2 ; px = cx + F (r0 + i r1 + j r2) / z ; py = cy - F (u0 + i u1 + j u2) / z
  // Photo du scan : l'appareil est placé (C, f, r, u). Rend null si l'appareil est derrière la surface.
  // k : taille de l'image lue / taille de la photo d'origine.
  function projection(s, cam, k) {
    var oc = [s.O[0] - cam.C[0], s.O[1] - cam.C[1], s.O[2] - cam.C[2]], d0 = -dot(oc, s.n);
    if (d0 < 8) return null;
    k = k || 1;
    return { d0: d0, oc: oc, zmin: 20, F: cam.F * k, cx: cam.cx * k, cy: cam.cy * k, nf: [dot(s.n, cam.f), dot(s.n, cam.r), dot(s.n, cam.u)],
      z: [dot(oc, cam.f), dot(s.U, cam.f), dot(s.V, cam.f)], r: [dot(oc, cam.r), dot(s.U, cam.r), dot(s.V, cam.r)], u: [dot(oc, cam.u), dot(s.U, cam.u), dot(s.V, cam.u)] };
  }
  // Photo d'un mur prise à la main, ses 4 coins pointés [sol gauche, sol droit, plafond droit, plafond gauche] : une
  // homographie de l'image du mur vers la photo. nette : pixels de photo par centimètre de mur, en moyenne.
  function projectionMur(s, ph, k) {
    var Rl = window.Releve; if (!Rl || !ph.coins || ph.coins.length !== 4) return null;
    var c = ph.coins, Hm = Rl.homographie([[0, 0], [s.w, 0], [s.w, s.h], [0, s.h]], [c[3], c[2], c[1], c[0]]); if (!Hm) return null;
    var aire = Math.abs(aire2(c)) / 2, g = Hm[8] + Hm[6] * s.w / 2 + Hm[7] * s.h / 2 > 0 ? 1 : -1;
    k = k || 1;
    return { mur: true, zmin: 1e-6, F: k, cx: 0, cy: 0, nette: Math.min(4, Math.sqrt(aire / (s.L * s.H))),
      z: [g * Hm[8], g * Hm[6], g * Hm[7]], r: [g * Hm[2], g * Hm[0], g * Hm[1]], u: [-g * Hm[5], -g * Hm[3], -g * Hm[4]] };
  }
  // Où la photo tombe-t-elle sur la surface ? Le rectangle de pixels à parcourir (null : nulle part).
  function emprise(s, q, W, Hh) {
    var PAS = 12, i0 = Infinity, j0 = Infinity, i1 = -1, j1 = -1;
    for (var j = 0; j <= s.h + PAS; j += PAS) for (var i = 0; i <= s.w + PAS; i += PAS) {
      var z = q.z[0] + i * q.z[1] + j * q.z[2]; if (z < q.zmin) continue;
      var px = q.cx + q.F * (q.r[0] + i * q.r[1] + j * q.r[2]) / z, py = q.cy - q.F * (q.u[0] + i * q.u[1] + j * q.u[2]) / z;
      if (px < -8 || py < -8 || px > W + 8 || py > Hh + 8) continue;
      if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j;
    }
    if (i1 < 0) return null;
    return [Math.max(0, i0 - PAS), Math.max(0, j0 - PAS), Math.min(s.w, i1 + PAS + 1), Math.min(s.h, j1 + PAS + 1)];
  }
  // Ce que la photo voit de la surface, par bandes (murs : selon la longueur ; sol et plafond : grille) : 1 vu, 0 caché.
  function visibilite(s, C, cs, pasConvexe) {
    if (!pasConvexe) return null;
    var PAS = 8, nx = Math.ceil(s.w / PAS) + 1, ny = s.sorte === "mur" ? 1 : Math.ceil(s.h / PAS) + 1, v = new Uint8Array(nx * ny);
    for (var b = 0; b < ny; b++) for (var a = 0; a < nx; a++) {
      var i = Math.min(s.w, a * PAS), j = Math.min(s.h, b * PAS), P = [s.O[0] + i * s.U[0] + j * s.V[0], s.O[1] + i * s.U[1] + j * s.V[1]];
      v[b * nx + a] = cache(cs, C, P, s.sorte === "mur" ? s.i : -1) ? 0 : 1;
    }
    return { PAS: PAS, nx: nx, ny: ny, v: v };
  }

  // ------------------------------------------------------------ l'exposition : un gain par photo
  // Sur une grille grossière de chaque surface, on compare les photos deux à deux là où elles voient le même point
  // (médiane du rapport des clartés), puis on cherche les gains qui les accordent toutes.
  function gains(S, cams, echelles, petites, cs, pasConvexe) {
    var n = cams.length, paires = {}, PAS = 14;
    S.forEach(function (s) {
      var pr = cams.map(function (cam, k) { return projection(s, cam, echelles[k]); }), vis = cams.map(function (cam, k) { return pr[k] ? visibilite(s, cam.C, cs, pasConvexe) : null; });
      var pasI = Math.max(1, Math.round(PAS * s.w / (s.sorte === "mur" ? s.L : s.dx))), pasJ = Math.max(1, Math.round(PAS * s.h / (s.sorte === "mur" ? s.H : s.dy)));
      for (var j = pasJ >> 1; j < s.h; j += pasJ) for (var i = pasI >> 1; i < s.w; i += pasI) {
        if (s.sorte !== "mur" && !dedans(cs, s.O[0] + i * s.U[0] + j * s.V[0], s.O[1] + i * s.U[1] + j * s.V[1])) continue;
        var vus = [];
        for (var k = 0; k < n; k++) {
          var q = pr[k], I = petites[k]; if (!q || !I) continue;
          var z = q.z[0] + i * q.z[1] + j * q.z[2]; if (z < 20) continue;
          var px = q.cx + q.F * (q.r[0] + i * q.r[1] + j * q.r[2]) / z, py = q.cy - q.F * (q.u[0] + i * q.u[1] + j * q.u[2]) / z;
          var m = 0.2 * Math.min(I.w, I.h); if (px < m || py < m || px > I.w - 1 - m || py > I.h - 1 - m) continue;
          if (vis[k]) { var V = vis[k]; if (!V.v[(V.ny > 1 ? Math.round(j / V.PAS) * V.nx : 0) + Math.round(i / V.PAS)]) continue; }
          var o = ((py | 0) * I.w + (px | 0)) * 4, Y = 0.3 * I.d[o] + 0.59 * I.d[o + 1] + 0.11 * I.d[o + 2];
          if (Y > 14 && Y < 242) vus.push([k, Math.log(Y)]);
        }
        for (var a = 0; a < vus.length; a++) for (var b = a + 1; b < vus.length; b++) {
          var cle = vus[a][0] + ":" + vus[b][0]; (paires[cle] = paires[cle] || []).push(vus[a][1] - vus[b][1]);
        }
      }
    });
    var liens = [];
    Object.keys(paires).forEach(function (cle) {
      var d = paires[cle]; if (d.length < 12) return;
      d.sort(function (a, b) { return a - b; });
      var k = cle.split(":"); liens.push([+k[0], +k[1], d[d.length >> 1], Math.min(200, d.length)]);
    });
    // g[a] - g[b] = -d pour chaque lien ; un petit rappel vers 0 fixe la clarté d'ensemble
    var g = new Float64Array(n);
    for (var it = 0; it < 80; it++) for (var x = 0; x < n; x++) {
      var num = 0, den = 2;
      liens.forEach(function (L) {
        if (L[0] === x) { num += L[3] * (g[L[1]] - L[2]); den += L[3]; }
        else if (L[1] === x) { num += L[3] * (g[L[0]] + L[2]); den += L[3]; }
      });
      g[x] = num / den;
    }
    var moy = 0; for (var y = 0; y < n; y++) moy += g[y] / n;
    return Array.prototype.map.call(g, function (v) { return Math.exp(Math.max(-0.45, Math.min(0.45, v - moy))); });
  }
  // Le gain d'une photo de mur : pour qu'elle s'accorde avec ce que le scan a déjà posé sur ce mur (là où les deux voient).
  function gainRenfort(s, acc, q, I) {
    var r = [], PAS = Math.max(4, Math.round(s.w / 60));
    for (var j = PAS >> 1; j < s.h; j += PAS) for (var i = PAS >> 1; i < s.w; i += PAS) {
      var k = (j * s.w + i) * 4, a = acc[k + 3]; if (a < 1e-4) continue;
      var z = q.z[0] + i * q.z[1] + j * q.z[2]; if (z < q.zmin) continue;
      var px = q.cx + q.F * (q.r[0] + i * q.r[1] + j * q.r[2]) / z, py = q.cy - q.F * (q.u[0] + i * q.u[1] + j * q.u[2]) / z;
      if (px < 8 || py < 8 || px > I.w - 9 || py > I.h - 9) continue;
      var o = ((py | 0) * I.w + (px | 0)) * 4, Y = 0.3 * I.d[o] + 0.59 * I.d[o + 1] + 0.11 * I.d[o + 2], Ys = (0.3 * acc[k] + 0.59 * acc[k + 1] + 0.11 * acc[k + 2]) / a;
      if (Y > 14 && Y < 242 && Ys > 14 && Ys < 242) r.push(Ys / Y);
    }
    if (r.length < 20) return 1;
    r.sort(function (a, b) { return a - b; });
    return Math.max(0.6, Math.min(1.7, r[r.length >> 1]));
  }

  // Sur le sol, la personne qui filme se voit elle-même (ses pieds, ses jambes) : elle est derrière son téléphone. Les
  // points du sol dont le regard passe par elle ne servent pas. Rend, par pixel du sol, 0 si c'est elle.
  function sansPersonne(s, cam, utile) {
    var h = [cam.f[0], cam.f[1]], l = Math.hypot(h[0], h[1]); if (l < 0.35) { h = [cam.u[0], cam.u[1]]; l = Math.hypot(h[0], h[1]) || 1; }
    var cx = cam.C[0] - h[0] / l * 36, cy = cam.C[1] - h[1] / l * 36, r = new Uint8Array(utile), w = s.w;
    for (var j = 0; j < s.h; j++) for (var i = 0; i < w; i++) {
      if (!r[j * w + i]) continue;
      var x = s.O[0] + (i + 0.5) * s.U[0], y = s.O[1] + (j + 0.5) * s.V[1], ex = x - cam.C[0], ey = y - cam.C[1], L2 = ex * ex + ey * ey || 1, t = Math.max(0, Math.min(1, ((cx - cam.C[0]) * ex + (cy - cam.C[1]) * ey) / L2));
      if (Math.hypot(cam.C[0] + t * ex - cx, cam.C[1] + t * ey - cy) < 30 || Math.hypot(x - cx, y - cy) < 52) r[j * w + i] = 0;   // son corps, ou ses chaussures
    }
    return r;
  }

  // ------------------------------------------------------------ une surface : mélange des photos
  // off : décalage de chaque pixel vers la pièce (relief du mur, cm) ; msk : ce que les objets cachent sur cette photo (mk : pixels de l'image lue par carreau du masque).
  function accumuler(s, acc, q, I, gain, vis, utile, force, off, msk, mk) {
    var W = I.w, Hh = I.h, e = emprise(s, q, W, Hh); if (!e) return;
    var w = s.w, d = I.d, bord = BORD * Math.min(W, Hh), F = q.F, cx = q.cx, cy = q.cy, zmin = q.zmin, mur = !!q.mur;
    var ocx = 0, ocy = 0, ocz = 0, fd0 = 0, Ux = s.U[0], Uy = s.U[1], Uz = s.U[2], Vx = s.V[0], Vy = s.V[1], Vz = s.V[2];
    if (!mur) { ocx = q.oc[0]; ocy = q.oc[1]; ocz = q.oc[2]; fd0 = F * q.d0; }
    for (var j = e[1]; j < e[3]; j++) {
      var jj = j + 0.5, z0 = q.z[0] + jj * q.z[2], r0 = q.r[0] + jj * q.r[2], u0 = q.u[0] + jj * q.u[2];
      var X0 = ocx + jj * Vx, Y0 = ocy + jj * Vy, Z0 = ocz + jj * Vz, lv = vis && vis.ny > 1 ? Math.min(vis.ny - 1, Math.round(j / vis.PAS)) * vis.nx : 0;
      for (var i = e[0]; i < e[2]; i++) {
        if (utile && !utile[j * w + i]) continue;
        var ii = i + 0.5, dz = 0, dr = 0, du = 0;
        if (off && !mur) { var de = off[j * w + i]; if (de) { dz = de * q.nf[0]; dr = de * q.nf[1]; du = de * q.nf[2]; } }
        var z = z0 + ii * q.z[1] + dz; if (z < zmin) continue;
        var px = cx + F * (r0 + ii * q.r[1] + dr) / z, py = cy - F * (u0 + ii * q.u[1] + du) / z;
        if (px < 1 || py < 1 || px > W - 2 || py > Hh - 2) continue;
        if (msk) { var gx = (px / mk) | 0, gy = (py / mk) | 0; if (gx < msk.gw && gy < msk.gh && msk.g[gy * msk.gw + gx] < z - 5) continue; }   // un objet devant
        if (vis && !vis.v[lv + Math.min(vis.nx - 1, Math.round(i / vis.PAS))]) continue;
        var b = Math.min(px, W - 1 - px, py, Hh - 1 - py) / bord; if (b > 1) b = 1;
        b = b * b * (3 - 2 * b);
        var poids;
        if (mur) poids = force * b * b;
        else {
          var X = X0 + ii * Ux, Y = Y0 + ii * Uy, Z = Z0 + ii * Uz, nette = fd0 / (X * X + Y * Y + Z * Z);   // pixels de photo par cm de surface
          if (nette > 4) nette = 4;
          poids = Math.pow(b * nette, PUISSANCE);
          if (poids < SEUIL) continue;
        }
        var x0 = px | 0, y0 = py | 0, fx = px - x0, fy = py - y0, o = (y0 * W + x0) * 4, o2 = o + W * 4, k = (j * w + i) * 4;
        var a = (1 - fx) * (1 - fy), bb = fx * (1 - fy), c = (1 - fx) * fy, ee = fx * fy, pg = poids * gain;
        acc[k] += pg * (d[o] * a + d[o + 4] * bb + d[o2] * c + d[o2 + 4] * ee);
        acc[k + 1] += pg * (d[o + 1] * a + d[o + 5] * bb + d[o2 + 1] * c + d[o2 + 5] * ee);
        acc[k + 2] += pg * (d[o + 2] * a + d[o + 6] * bb + d[o2 + 2] * c + d[o2 + 6] * ee);
        acc[k + 3] += poids;
      }
    }
  }
  // Ce qu'aucune photo n'a vu : complété par les couleurs voisines (pyramide : on réduit en ne gardant que le vu, puis
  // on remonte en comblant les trous). Rend la part vue (0 à 1) des pixels utiles et leur couleur moyenne.
  function combler(s, acc, utile) {
    var w = s.w, h = s.h, n = w * h, vus = 0, total = 0, moy = [0, 0, 0], k;
    for (k = 0; k < n; k++) {
      var a = acc[k * 4 + 3], ok = !utile || utile[k];
      if (ok) total++;
      if (a > 0) { acc[k * 4] /= a; acc[k * 4 + 1] /= a; acc[k * 4 + 2] /= a; acc[k * 4 + 3] = 1; if (ok) { vus++; moy[0] += acc[k * 4]; moy[1] += acc[k * 4 + 1]; moy[2] += acc[k * 4 + 2]; } }
    }
    if (!vus) return { vu: 0, moy: null };
    moy = moy.map(function (v) { return v / vus; });
    if (vus < n) {
      // loin de ce qui est vu (plus de 12 cm) : la couleur courante de la surface à cette hauteur (un soubassement et le
      // mur du dessus n'ont pas la même), au lieu d'une bavure tirée du bord d'un objet
      var bande = fond(s, acc, utile, moy), LOIN = Math.max(2, Math.round(Math.log(12 * w / (s.L || s.dx || w)) / Math.LN2));
      var niveaux = [{ w: w, h: h, d: acc }];
      while (niveaux[niveaux.length - 1].w > 1 || niveaux[niveaux.length - 1].h > 1) {
        var A = niveaux[niveaux.length - 1], bw = Math.max(1, Math.ceil(A.w / 2)), bh = Math.max(1, Math.ceil(A.h / 2)), B = new Float32Array(bw * bh * 4);
        for (var y = 0; y < A.h; y++) for (var x = 0; x < A.w; x++) {
          var o = (y * A.w + x) * 4, al = A.d[o + 3]; if (al <= 0) continue;
          var t = ((y >> 1) * bw + (x >> 1)) * 4; B[t] += A.d[o] * al; B[t + 1] += A.d[o + 1] * al; B[t + 2] += A.d[o + 2] * al; B[t + 3] += al;
        }
        for (k = 0; k < bw * bh; k++) { var s4 = B[k * 4 + 3]; if (s4 > 0) { B[k * 4] /= s4; B[k * 4 + 1] /= s4; B[k * 4 + 2] /= s4; B[k * 4 + 3] = Math.min(1, s4); } }
        niveaux.push({ w: bw, h: bh, d: B });
      }
      if (niveaux.length > LOIN + 1) {
        niveaux.length = LOIN + 1; var dn = niveaux[LOIN], pas2 = 1 << LOIN;
        for (var y3 = 0; y3 < dn.h; y3++) for (var x3 = 0; x3 < dn.w; x3++) { var o3 = (y3 * dn.w + x3) * 4, a3 = dn.d[o3 + 3], F3 = bande[Math.min(h - 1, y3 * pas2 + (pas2 >> 1))]; for (var c3 = 0; c3 < 3; c3++) dn.d[o3 + c3] = dn.d[o3 + c3] * a3 + F3[c3] * (1 - a3); dn.d[o3 + 3] = 1; }
      }
      for (var L = niveaux.length - 2; L >= 0; L--) {
        var fin = niveaux[L], gros = niveaux[L + 1];
        for (var y2 = 0; y2 < fin.h; y2++) for (var x2 = 0; x2 < fin.w; x2++) {
          var o2 = (y2 * fin.w + x2) * 4, a2 = fin.d[o2 + 3]; if (a2 >= 1) continue;
          var gx = Math.max(0, Math.min(gros.w - 1, (x2 + 0.5) / 2 - 0.5)), gy = Math.max(0, Math.min(gros.h - 1, (y2 + 0.5) / 2 - 0.5));
          var xa = Math.floor(gx), ya = Math.floor(gy), xb = Math.min(gros.w - 1, xa + 1), yb = Math.min(gros.h - 1, ya + 1), fx = gx - xa, fy = gy - ya;
          for (var c = 0; c < 3; c++) {
            var v = (gros.d[(ya * gros.w + xa) * 4 + c] * (1 - fx) + gros.d[(ya * gros.w + xb) * 4 + c] * fx) * (1 - fy) + (gros.d[(yb * gros.w + xa) * 4 + c] * (1 - fx) + gros.d[(yb * gros.w + xb) * 4 + c] * fx) * fy;
            fin.d[o2 + c] = fin.d[o2 + c] * a2 + v * (1 - a2);
          }
          fin.d[o2 + 3] = 1;
        }
      }
    }
    return { vu: total ? vus / total : 0, moy: moy };
  }
  // La couleur courante de chaque ligne d'une surface (médiane de ce qui est vu sur ±15 cm de hauteur ; sol et plafond : partout la même).
  function fond(s, acc, utile, moy) {
    var w = s.w, h = s.h, r = [], pas = Math.max(1, Math.round(w / 90)), mur = s.sorte === "mur", dem = mur ? Math.max(2, Math.round(15 * h / s.H)) : h, tous = null, NB = Math.max(1, Math.round(dem / 2));
    function med(y0, y1) {
      var l = [[], [], []], sy = Math.max(1, Math.round((y1 - y0) / 24)), tot = 0;
      for (var y = Math.max(0, y0); y < Math.min(h, y1); y += sy) for (var x = 0; x < w; x += pas) { var k = y * w + x; if (utile && !utile[k]) continue; tot++; if (acc[k * 4 + 3] <= 0) continue; for (var c = 0; c < 3; c++) l[c].push(acc[k * 4 + c]); }
      return l[0].length < Math.max(25, mur ? 0.12 * tot : 0) ? null : l.map(function (a) { a.sort(function (p, q) { return p - q; }); return a[a.length >> 1]; });
    }
    tous = med(0, h) || moy;
    for (var j = 0; j < h; j++) r.push(!mur ? tous : j % NB ? r[j - 1] : med(j - dem, j + dem));
    // une hauteur jamais vue : la couleur de la hauteur vue la plus proche (le haut d'un mur, pas son soubassement)
    var pres = r.map(function (v, k) { return v ? k : -1; }), dv = -1;
    for (j = 0; j < h; j++) { if (pres[j] >= 0) dv = j; else pres[j] = dv; }
    for (j = h - 1, dv = -1; j >= 0; j--) { if (r[j]) dv = j; else if (dv >= 0 && (pres[j] < 0 || dv - j < j - pres[j])) pres[j] = dv; }
    return r.map(function (v, k) { return pres[k] >= 0 ? r[pres[k]] : tous; });
  }
  function enImage(s, acc) {
    var c = document.createElement("canvas"); c.width = s.w; c.height = s.h;
    var x = c.getContext("2d"), im = x.createImageData(s.w, s.h), n = s.w * s.h;
    for (var k = 0; k < n; k++) { im.data[k * 4] = acc[k * 4]; im.data[k * 4 + 1] = acc[k * 4 + 1]; im.data[k * 4 + 2] = acc[k * 4 + 2]; im.data[k * 4 + 3] = 255; }
    x.putImageData(im, 0, 0);
    var d = c.toDataURL("image/jpeg", 0.86); c.width = c.height = 1;
    return d;
  }
  function hexa(m) { return "#" + m.map(function (v) { var t = Math.round(Math.max(0, Math.min(255, v))).toString(16); return t.length < 2 ? "0" + t : t; }).join("").toUpperCase(); }

  // ------------------------------------------------------------ la forme mesurée (0.93) : reliefs des murs, objets
  // Quand le téléphone mesure la profondeur, le scan garde un nuage de points (cubes de 4 cm, centre moyen, nombre de
  // mesures ; voir Nuage.kt). On en tire :
  //  - le relief de chaque mur : ce qui avance ou recule de quelques centimètres par rapport au mur (pierre apparente
  //    sur placo, coffrage, niche…), en zones rectangulaires (x de gauche à droite comme l'image du mur, z depuis le
  //    sol, d : de combien la zone avance vers la pièce). Rien n'est supposé : une zone n'existe que si assez de
  //    points, sur assez de surface (20 cases de 10 cm), sont d'accord sur un même décalage d'au moins 2,5 cm ;
  //  - les objets (0.94, objets-scan.js) : ce qui dépasse des murs et du sol, avec le nom que Claude lui a donné si l'on
  //    a demandé « Générer », montré par son modèle 3D à sa place et à sa taille. Ils ne sont plus peints sur les murs :
  //    là où un objet cache un mur sur une photo, cette photo ne sert pas pour ce mur (les autres, prises d'ailleurs, le
  //    montrent ; sinon le trou prend la couleur courante du mur à cette hauteur et compte comme non vu).
  var CASE = 10, RELIEF_MIN = -20, RELIEF_MAX = 15;

  // Les points du nuage, ramenés au plan (cm) : Float32Array [x, y, z, nombre…] ; null sans nuage.
  function points(scan, M, P) {
    var N = scan && scan.nuage; if (!N || !M || !M.ar) return null;
    var brut = N.p;
    if (!brut && N.nom && P && P.texte) { try { var t = P.texte(N.nom); if (t) brut = JSON.parse(t).p; } catch (e) { brut = null; } }
    if (!brut || brut.length < 4) return null;
    var vp = Sc().versPlan, pose = M.pose, n = brut.length >> 2, r = new Float32Array(n * 4);
    for (var k = 0; k < n; k++) {
      var q = vp(pose.c, [brut[k * 4] / 10, brut[k * 4 + 1] / 10, brut[k * 4 + 2] / 10]);
      r[k * 4] = pose.tx + q[0]; r[k * 4 + 1] = pose.ty + q[1]; r[k * 4 + 2] = q[2]; r[k * 4 + 3] = brut[k * 4 + 3];
    }
    return r;
  }
  function mediane(l) {   // [valeur, poids, valeur, poids…] -> médiane pondérée et poids total
    var a = []; for (var t = 0; t < l.length; t += 2) a.push([l[t], l[t + 1]]);
    a.sort(function (x, y) { return x[0] - y[0]; });
    var tot = 0; a.forEach(function (x) { tot += x[1]; });
    var s = 0; for (var i = 0; i < a.length; i++) { s += a[i][1]; if (s >= tot / 2) return [a[i][0], tot]; }
    return [a[a.length - 1][0], tot];
  }
  // Les reliefs de tous les murs : { i: { zones: [{ x0, x1, z0, z1, d }], n, couvert } }.
  function reliefs(S, H, pts) {
    var res = {}, ms = S.filter(function (s) { return s.sorte === "mur"; }).map(function (s) {
      var nx = Math.max(1, Math.ceil(s.L / CASE)), nz = Math.max(1, Math.ceil(H / CASE));
      return { s: s, e: [s.U[0] * s.w / s.L, s.U[1] * s.w / s.L], nx: nx, nz: nz, cases: new Array(nx * nz) };
    });
    if (!ms.length || !pts) return res;
    for (var k = 0, n = pts.length >> 2; k < n; k++) {
      var x = pts[k * 4], y = pts[k * 4 + 1], z = pts[k * 4 + 2], w = pts[k * 4 + 3];
      if (z < 5 || z > H - 5) continue;
      var best = -1, bu = 0, bd = 0;
      for (var a = 0; a < ms.length; a++) {
        var m = ms[a], dx = x - m.s.O[0], dy = y - m.s.O[1], u = dx * m.e[0] + dy * m.e[1];
        if (u < 0 || u >= m.s.L) continue;
        var d = dx * m.s.n[0] + dy * m.s.n[1];
        if (d < RELIEF_MIN || d > RELIEF_MAX) continue;
        if (best < 0 || Math.abs(d) < Math.abs(bd)) { best = a; bu = u; bd = d; }
      }
      if (best < 0) continue;
      var mb = ms[best], c = Math.min(mb.nz - 1, Math.floor(z / CASE)) * mb.nx + Math.min(mb.nx - 1, Math.floor(bu / CASE));
      (mb.cases[c] = mb.cases[c] || []).push(bd, Math.min(50, w));
    }
    ms.forEach(function (m) { var r = reliefMur(m.cases, m.nx, m.nz, m.s.L, H); if (r) res[m.s.i] = r; });
    return res;
  }
  // Un mur : ses cases de 10 cm (listes [décalage, poids…]) -> zones en relief.
  function reliefMur(cases, nx, nz, L, H) {
    var N = nx * nz, val = new Float32Array(N), pds = new Float32Array(N), npts = 0, nd = 0, c;
    for (c = 0; c < N; c++) {
      var l = cases[c]; if (!l) continue;
      npts += l.length >> 1;
      var md = mediane(l); if (md[1] < 4) continue;
      val[c] = md[0]; pds[c] = Math.min(md[1], 200); nd++;
    }
    var couvert = Math.round(nd / N * 100) / 100;
    if (nd < 20) return npts ? { zones: [], n: npts, couvert: couvert } : null;
    // le plan du mur tel que mesuré : d = a + b x + c z, au plus près de la plupart des cases (les zones en relief pèsent peu)
    var p = [0, 0, 0], wr = new Float32Array(N).fill(1);
    for (var it = 0; it < 10; it++) {
      var A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bv = [0, 0, 0];
      for (c = 0; c < N; c++) {
        if (!pds[c]) continue;
        var f = [1, ((c % nx) + 0.5) * CASE / 100, (Math.floor(c / nx) + 0.5) * CASE / 100], w = pds[c] * wr[c];
        for (var i = 0; i < 3; i++) { bv[i] += w * f[i] * val[c]; for (var j = 0; j < 3; j++) A[i][j] += w * f[i] * f[j]; }
      }
      A[1][1] += 1e-3; A[2][2] += 1e-3;
      p = resoudre3(A, bv) || p;
      for (c = 0; c < N; c++) { if (!pds[c]) continue; var r = val[c] - base(p, c, nx); wr[c] = 1 / (1 + (r / 1.5) * (r / 1.5)); }
    }
    var res = new Float32Array(N);
    for (c = 0; c < N; c++) if (pds[c]) res[c] = val[c] - base(p, c, nx);
    // les niveaux : pics de l'histogramme des écarts (0,5 cm), loin de 0 d'au moins 2,5 cm, sur 20 cases au moins
    var B0 = RELIEF_MIN - 5, NB = Math.ceil((RELIEF_MAX + 5 - B0) / 0.5), hist = new Float32Array(NB), cnt = new Float32Array(NB);
    for (c = 0; c < N; c++) if (pds[c]) { var b = Math.floor((res[c] - B0) / 0.5); if (b >= 0 && b < NB) { hist[b] += Math.sqrt(pds[c]); cnt[b]++; } }
    var lisse = new Float32Array(NB);
    for (var q = 0; q < NB; q++) for (var dq = -2; dq <= 2; dq++) { var qq = q + dq; if (qq >= 0 && qq < NB) lisse[q] += hist[qq] * (3 - Math.abs(dq)); }
    var niveaux = [0], cands = [];
    for (q = 1; q < NB - 1; q++) if (lisse[q] > 0 && lisse[q] >= lisse[q - 1] && lisse[q] > lisse[q + 1]) cands.push(q);
    cands.sort(function (a2, b2) { return lisse[b2] - lisse[a2]; });
    cands.forEach(function (q2) {
      var centre = B0 + (q2 + 0.5) * 0.5;
      if (niveaux.length >= 4 || niveaux.some(function (v) { return Math.abs(v - centre) < 2.5; })) return;
      var s = 0, sw = 0, n2 = 0;
      for (var c2 = 0; c2 < N; c2++) if (pds[c2] && Math.abs(res[c2] - centre) <= 1.5) { s += res[c2] * pds[c2]; sw += pds[c2]; n2++; }
      if (n2 < 20 || !sw) return;
      var v = s / sw;
      if (Math.abs(v) >= 2.5 && !niveaux.some(function (x) { return Math.abs(x - v) < 2.5; })) niveaux.push(v);
    });
    if (niveaux.length < 2) return { zones: [], n: npts, couvert: couvert };
    // chaque case prend le niveau le plus proche (à 2,5 cm près), puis on lisse (vote des voisines)
    var lab = new Int8Array(N).fill(-1);
    for (c = 0; c < N; c++) {
      if (!pds[c]) continue;
      var bi = -1, bd2 = 2.5; niveaux.forEach(function (v, k) { var e = Math.abs(res[c] - v); if (e <= bd2) { bd2 = e; bi = k; } }); lab[c] = bi;
    }
    for (var passe = 0; passe < 3; passe++) {
      var lab2 = new Int8Array(lab);
      for (c = 0; c < N; c++) {
        var cx = c % nx, cz = Math.floor(c / nx), votes = new Float32Array(niveaux.length), tot = 0;
        for (var oz = -1; oz <= 1; oz++) for (var ox = -1; ox <= 1; ox++) {
          var X = cx + ox, Z = cz + oz; if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue;
          var l2 = lab[Z * nx + X]; if (l2 >= 0) { votes[l2] += ox || oz ? 1 : 1.5; tot++; }
        }
        if (tot < 3) continue;
        var mx = 0; for (var k2 = 1; k2 < niveaux.length; k2++) if (votes[k2] > votes[mx]) mx = k2;
        if (votes[mx] > tot / 2) lab2[c] = mx;
      }
      lab = lab2;
    }
    // les zones : morceaux d'un même niveau (20 cases au moins), découpés en rectangles
    var zones = [], vu = new Uint8Array(N);
    for (c = 0; c < N; c++) {
      if (lab[c] <= 0 || vu[c]) continue;
      var lv = lab[c], pile = [c], morceau = []; vu[c] = 1;
      while (pile.length) {
        var t = pile.pop(); morceau.push(t);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) {
          var X2 = (t % nx) + o[0], Z2 = Math.floor(t / nx) + o[1]; if (X2 < 0 || Z2 < 0 || X2 >= nx || Z2 >= nz) return;
          var u2 = Z2 * nx + X2; if (!vu[u2] && lab[u2] === lv) { vu[u2] = 1; pile.push(u2); }
        });
      }
      if (morceau.length < 20) continue;
      rectangles(morceau, nx, nz).forEach(function (R) {
        var x0 = R[0] <= 1 ? 0 : R[0] * CASE, x1 = R[1] >= nx - 1 ? L : Math.min(L, R[1] * CASE), z0 = R[2] <= 1 ? 0 : R[2] * CASE, z1 = R[3] >= nz - 1 ? H : Math.min(H, R[3] * CASE);
        zones.push({ x0: Math.round(x0), x1: Math.round(x1), z0: Math.round(z0), z1: Math.round(z1), d: Math.round(niveaux[lv] * 10) / 10 });
      });
    }
    return { zones: zones.slice(0, 12), n: npts, couvert: couvert };
  }
  function base(p, c, nx) { return p[0] + p[1] * ((c % nx) + 0.5) * CASE / 100 + p[2] * (Math.floor(c / nx) + 0.5) * CASE / 100; }
  function resoudre3(A, b) {
    var m = A.map(function (r, i) { return r.concat([b[i]]); });
    for (var i = 0; i < 3; i++) {
      var piv = i; for (var k = i + 1; k < 3; k++) if (Math.abs(m[k][i]) > Math.abs(m[piv][i])) piv = k;
      if (Math.abs(m[piv][i]) < 1e-9) return null;
      var t = m[i]; m[i] = m[piv]; m[piv] = t;
      for (k = 0; k < 3; k++) if (k !== i) { var f = m[k][i] / m[i][i]; for (var j = i; j < 4; j++) m[k][j] -= f * m[i][j]; }
    }
    return [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]];
  }
  // Des cases (indices) -> quelques rectangles [i0, i1, j0, j1) qui les couvrent (le plus grand d'abord).
  function rectangles(morceau, nx, nz) {
    var m = new Uint8Array(nx * nz), reste = morceau.length, r = [];
    morceau.forEach(function (c) { m[c] = 1; });
    while (r.length < 6 && reste > 0.15 * morceau.length) {
      var best = null, ba = 0, h = new Int32Array(nx);
      for (var j = 0; j < nz; j++) {
        for (var i = 0; i < nx; i++) h[i] = m[j * nx + i] ? h[i] + 1 : 0;
        for (i = 0; i < nx; i++) {
          if (!h[i]) continue;
          var mh = h[i];
          for (var k = i; k < nx && h[k]; k++) { mh = Math.min(mh, h[k]); var a = mh * (k - i + 1); if (a > ba) { ba = a; best = [i, k + 1, j - mh + 1, j + 1]; } }
        }
      }
      if (!best || ba < 8) break;
      for (var z = best[2]; z < best[3]; z++) for (var x = best[0]; x < best[1]; x++) if (m[z * nx + x]) { m[z * nx + x] = 0; reste--; }
      r.push(best);
    }
    return r;
  }
  // Décalage (cm, vers la pièce) de chaque pixel de l'image d'un mur, d'après ses zones ; null si aucune.
  function decalages(s, R) {
    if (!R || !R.zones || !R.zones.length) return null;
    var off = new Float32Array(s.w * s.h);
    R.zones.forEach(function (Z) {
      var i0 = Math.max(0, Math.floor(Z.x0 / s.L * s.w)), i1 = Math.min(s.w, Math.ceil(Z.x1 / s.L * s.w));
      var j0 = Math.max(0, Math.floor((s.H - Z.z1) / s.H * s.h)), j1 = Math.min(s.h, Math.ceil((s.H - Z.z0) / s.H * s.h));
      for (var j = j0; j < j1; j++) for (var i = i0; i < i1; i++) off[j * s.w + i] = Z.d;
    });
    return off;
  }

  // La couleur d'un point mesuré, lue sur la photo la plus proche qui le voit. « #rrggbb » ou null.
  function couleurPoint(q, cams, petites, ech) {
    var b = null; if (!petites) return null;
    cams.forEach(function (cam, k) {
      var I = petites[k], v = [q[0] - cam.C[0], q[1] - cam.C[1], q[2] - cam.C[2]], z = dot(v, cam.f); if (!I || z < 25 || (b && z >= b.z)) return;
      var px = (cam.cx + cam.F * dot(v, cam.r) / z) * ech[k], py = (cam.cy - cam.F * dot(v, cam.u) / z) * ech[k]; if (px < 2 || py < 2 || px > I.w - 3 || py > I.h - 3) return;
      b = { z: z, o: ((py | 0) * I.w + (px | 0)) * 4, I: I };
    });
    return b ? hexa([b.I.d[b.o], b.I.d[b.o + 1], b.I.d[b.o + 2]]) : null;
  }
  // Pour une photo : ce que les objets cachent, d'après leurs points [x, y, z] (profondeur la plus proche, par carreau de 8 pixels de la photo d'origine).
  function masque(cam, L) {
    if (!L.length) return null;
    var W = cam.w || 2 * cam.cx, Hh = cam.h || 2 * cam.cy, gw = Math.ceil(W / 8), gh = Math.ceil(Hh / 8), g = new Float32Array(gw * gh).fill(1e9), un = false;
    L.forEach(function (q) {
      var v = [q[0] - cam.C[0], q[1] - cam.C[1], q[2] - cam.C[2]], z = dot(v, cam.f); if (z < 12) return;
      var gx = (cam.cx + cam.F * dot(v, cam.r) / z) / 8, gy = (cam.cy - cam.F * dot(v, cam.u) / z) / 8, rad = cam.F * 7.5 / z / 8;
      var x0 = Math.max(0, Math.floor(gx - rad)), x1 = Math.min(gw - 1, Math.ceil(gx + rad)), y0 = Math.max(0, Math.floor(gy - rad)), y1 = Math.min(gh - 1, Math.ceil(gy + rad));
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) if (z < g[y * gw + x]) { g[y * gw + x] = z; un = true; }
    });
    return un ? { g: g, gw: gw, gh: gh } : null;
  }

  // ------------------------------------------------------------ tout l'état des lieux
  // images : { nom de photo : image chargée } ; o.photosMur : photos de murs prises à la main [{ nom, mur, coins, w, h }] ;
  // o.pas(fait, total) : avancement ; o.direct : sans rendre la main, o.pixels : garder aussi les points de chaque image, x.px (essais) ; fini(etat | null). Le calcul rend la main entre deux surfaces (l'écran reste vivant).
  function fabriquer(p, scan, images, o, fini) {
    o = o || {};
    var M = mesure(p, scan); if (!M || !scan.photos) { fini(null); return; }
    var Scan = Sc(), cs = M.coins, H = M.hauteur, S = surfaces(cs, H, M.propre ? ouvertsMesures(cs, p) : p.ouverts), pasConvexe = !convexe(cs);
    // les photos placées : celles du scan, celle du sol et les photos en plus (sol, plafond) quand elles ont leur orientation
    var photos = scan.photos.concat(scan.sol ? [scan.sol] : [], scan.plus || []).filter(function (ph) { return ph && images[ph.nom] && ph.av && ph.dr && ph.ha && (!M.ar || ph.p); });
    var renforts = (o.photosMur || []).filter(function (ph) { return ph && images[ph.nom] && ph.coins && ph.coins.length === 4 && !ph.coinsProvisoires && !ph.scan && ph.mur != null; });
    if (!photos.length && !renforts.length) { fini(null); return; }
    var cams = photos.map(function (ph) { return Scan.camera(ph, M.pose); });
    var echelles = photos.map(function (ph) { return ph.w ? taille(images[ph.nom])[0] / ph.w : 1; }), g, petites = null;
    try {
      petites = photos.map(function (ph) { return pixels(images[ph.nom], 320); });
      g = gains(S, cams, photos.map(function (ph, k) { return petites[k].w / (ph.w || petites[k].w); }), petites, cs, pasConvexe);
    } catch (e) { g = cams.map(function () { return 1; }); }
    // la forme mesurée (téléphone qui mesure la profondeur) : reliefs des murs, objets, et ce qu'ils cachent sur chaque photo
    var pts = null, R = {}, obs = [], masques = cams.map(function () { return null; }), Ob = window.ObjetsScan, sansPlace = [], lus = [], ouv = [];
    try {
      var pontP = o.pont || pont();
      pts = points(scan, M, pontP);
      ouv = M.ar ? ouverturesMesurees(scan, M, pontP) : [];
      if (pts && Ob) {
        var T0 = Ob.trouver({ coins: cs, H: H, pts: pts, ouvertures: ouv }), ech = photos.map(function (ph, k) { return petites ? petites[k].w / (ph.w || petites[k].w) : 1; });
        var couleurs = function (q) { return couleurPoint(q, cams, petites, ech); };
        var lu = scan.resultat && scan.resultat.lu, rang = {}; photos.forEach(function (ph, k) { rang[ph.nom] = k; });
        if (lu) scan.photos.concat(scan.sol ? [scan.sol] : []).forEach(function (ph, i) {
          var k = rang[ph.nom], x = (lu.photos || [])[i]; if (k == null) return;
          ((lu.poses || [])[i] || []).forEach(function (q) { var z = {}; Object.keys(q).forEach(function (e) { z[e] = q[e]; }); z.photo = k; lus.push(z); });
          ((x && x.objets) || []).forEach(function (q) { if (q.def && q.def.quoi === "meubles") lus.push({ photo: k, type: q.type, nom: q.def.nom, couleur: "", box: q.box, coupeBas: q.coupeBas, confiance: q.confiance }); });
        });
        var Z = Ob.lire(lus, T0, cams, { coins: cs, H: H }, couleurs); obs = Z.objets; sansPlace = Z.sansPlace;
        // ce que la personne a corrigé à la main sur l'état d'avant reste, à la place de ce qui est retrouvé au même endroit
        ((p.etat && p.etat.f >= 2 && p.etat.date === (scan.date || 0) && p.etat.objets) || []).forEach(function (a) {
          if (!a.main) return;
          obs = obs.filter(function (b) { return Math.hypot(a.x - b.x, a.y - b.y) > Math.max(20, 0.4 * Math.min(a.w, b.w)); });
          obs.push(a);   // sans type : un objet enlevé, gardé pour qu'il ne revienne pas
        });
        obs.forEach(function (b, k) { b.id = "o" + k; });
        // les reliefs des murs : sans les points des objets
        var nets = new Float32Array(pts); for (var kp = 0; kp < nets.length >> 2; kp++) if (T0.pris[kp]) nets[kp * 4 + 2] = -999;
        var cachent = T0.libres.slice(); obs.forEach(function (b) { if (b.type && b.type !== "autre") cachent = cachent.concat(Ob.surface(b)); });
        R = reliefs(S, H, nets);
        masques = cams.map(function (cam) { return masque(cam, cachent); });
      }
    } catch (e) { if (window.console) console.warn("forme mesurée", e); R = {}; obs = []; masques = cams.map(function () { return null; }); }
    // les portes et passages sont percés : ce qu'on y voit, c'est la pièce d'à côté, pas ce mur
    function trousDe(s) {
      var sens = aire2(cs) > 0;
      return ouv.filter(function (v) { return v.i === s.i && v.type !== "fenetre"; }).map(function (v) { return { x0: Math.round(sens ? v.x0 : s.L - v.x1), x1: Math.round(sens ? v.x1 : s.L - v.x0), z1: Math.round(v.z1) }; });
    }
    function sansTrous(s, tr) {
      if (!tr.length) return null;
      var z = new Uint8Array(s.w * s.h).fill(1);
      tr.forEach(function (t) { for (var j = Math.max(0, Math.floor((s.H - t.z1) / s.H * s.h)); j < s.h; j++) z.fill(0, j * s.w + Math.max(0, Math.floor(t.x0 / s.L * s.w)), j * s.w + Math.min(s.w, Math.ceil(t.x1 / s.L * s.w))); });
      return z;
    }
    var res = { v: 1, f: FAB, tour: scan.tour || 0, lu: tampon(scan), propre: !!M.propre, sansPlace: sansPlace.map(function (q) { return q.nom || (window.ObjetsScan.fiche(q.type) || {}).nom; }).filter(function (x, i, l) { return x && l.indexOf(x) === i; }).slice(0, 8), date: scan.date || Date.now(), ar: M.ar, hauteur: Math.round(H * 10) / 10, sens: aire2(cs) > 0 ? 1 : -1, murs: {}, sol: null, plafond: null,
      objets: obs, forme: pts ? { sorte: (scan.nuage && scan.nuage.sorte) || "", n: pts.length >> 2 } : null,
      coins: cs.map(function (q) { return [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]; }) };
    if (cams.length) {
      var ox = 0, oy = 0, oz = 0; cams.forEach(function (c) { ox += c.C[0] / cams.length; oy += c.C[1] / cams.length; oz += c.C[2] / cams.length; });
      res.oeil = [Math.round(ox), Math.round(oy), Math.round(oz)];
      var f0 = cams[0].f, lf = Math.hypot(f0[0], f0[1]) || 1; res.cap = [Math.round(f0[0] / lf * 1000) / 1000, Math.round(f0[1] / lf * 1000) / 1000];
    }
    // les photos décodées : les dernières restent sous la main (deux murs voisins sont souvent sur la même photo)
    var decodees = [];
    function decoder(ph) {
      for (var k = 0; k < decodees.length; k++) if (decodees[k].nom === ph.nom) { var x = decodees.splice(k, 1)[0]; decodees.push(x); return x.I; }
      var I = pixels(images[ph.nom]); decodees.push({ nom: ph.nom, I: I }); if (decodees.length > 5) decodees.shift();
      return I;
    }
    function source(s, k) {   // la photo k du scan vue depuis la surface s ; null si elle ne la montre pas
      var q = projection(s, cams[k], echelles[k]), t = taille(images[photos[k].nom]);
      return q && emprise(s, q, t[0], t[1]) ? q : null;
    }
    function finir(s, acc, utile, renfort) {
      var r = combler(s, acc, utile), seuil = s.sorte === "mur" ? 0.2 : 0.12;
      if (!r.moy || r.vu < seuil) return null;
      var x = { data: enImage(s, acc), w: s.w, h: s.h, vu: Math.round(r.vu * 100) / 100, couleur: hexa(r.moy) };
      if (renfort) x.renfort = true;
      if (o.pixels) { x.px = new Uint8ClampedArray(s.w * s.h * 3); for (var k = 0; k < s.w * s.h; k++) { x.px[k * 3] = acc[k * 4]; x.px[k * 3 + 1] = acc[k * 4 + 1]; x.px[k * 3 + 2] = acc[k * 4 + 2]; } }
      if (s.sorte !== "mur") { x.x = Math.round(s.x * 10) / 10; x.y = Math.round(s.y * 10) / 10; x.dx = Math.round(s.dx * 10) / 10; x.dy = Math.round(s.dy * 10) / 10; }
      return x;
    }
    var murs = S.filter(function (s) { return s.sorte === "mur"; }), plats = S.filter(function (s) { return s.sorte !== "mur"; }), etapes = [], fait = 0;
    murs.forEach(function (s) {
      etapes.push(function () {
        var acc = new Float32Array(s.w * s.h * 4), renfort = false, off = decalages(s, R[s.i]), tr = trousDe(s), ut = sansTrous(s, tr);
        photos.forEach(function (ph, k) {
          var q = source(s, k); if (!q) return;
          accumuler(s, acc, q, decoder(ph), g[k], visibilite(s, cams[k].C, cs, pasConvexe), ut, 1, off, masques[k], 8 * echelles[k]);
        });
        // la photo du mur prise à la main : seulement si le scan a laissé un vrai trou (plus de 4 % du mur)
        var trous = 0, nt = s.w * s.h; for (var t = 0; t < nt; t++) if (acc[t * 4 + 3] <= 0 && (!ut || ut[t])) trous++;
        if (trous > 0.04 * nt) renforts.forEach(function (ph) {
          if (ph.mur !== s.i) return;
          var I = decoder(ph), q = projectionMur(s, ph, ph.w ? I.w / ph.w : 1); if (!q) return;
          accumuler(s, acc, q, I, gainRenfort(s, acc, q, I), null, ut, RENFORT * q.nette); renfort = true;
        });
        var x = finir(s, acc, ut, renfort); if (x) { res.murs[s.i] = x; if (R[s.i]) x.relief = R[s.i]; if (tr.length) x.trous = tr; }
      });
    });
    if (plats.length && photos.length) etapes.push(function () {
      var zs = plats.map(function (s) { return zone(s, cs); }), accs = plats.map(function (s) { return new Float32Array(s.w * s.h * 4); });
      photos.forEach(function (ph, k) {
        plats.forEach(function (s, n) {
          var q = source(s, k); if (!q) return;
          accumuler(s, accs[n], q, decoder(ph), g[k], visibilite(s, cams[k].C, cs, pasConvexe), s.sorte === "sol" && M.ar ? sansPersonne(s, cams[k], zs[n]) : zs[n], 1, null, masques[k], 8 * echelles[k]);
        });
      });
      plats.forEach(function (s, n) { var x = finir(s, accs[n], zs[n], false); if (x) res[s.sorte] = x; });
    });
    function suite() {
      if (!etapes.length) {
        // un mur sans image : la couleur moyenne des autres (à plat), pour que la pièce reste fermée
        var cl = Object.keys(res.murs).map(function (i) { return res.murs[i].couleur; });
        if (!cl.length && !res.sol && !res.plafond) { fini(null); return; }
        var moy = cl.length ? hexa([1, 3, 5].map(function (d) { return cl.reduce(function (t, c) { return t + parseInt(c.slice(d, d + 2), 16); }, 0) / cl.length; })) : "#D8D2C6";
        murs.forEach(function (s) { if (!res.murs[s.i]) { res.murs[s.i] = { couleur: moy, vu: 0 }; if (R[s.i]) res.murs[s.i].relief = R[s.i]; var tr = trousDe(s); if (tr.length) res.murs[s.i].trous = tr; } });
        res.gains = g.map(function (v) { return Math.round(v * 100) / 100; });
        fini(res); return;
      }
      try { etapes.shift()(); } catch (e) { if (window.console) console.warn("état des lieux", e); }
      fait++; if (o.pas) o.pas(fait, fait + etapes.length);
      if (o.direct) suite(); else setTimeout(suite, 0);
    }
    if (o.direct) suite(); else setTimeout(suite, 0);   // o.direct : tout d'une traite (essais automatiques)
  }

  // Les noms des images d'un état des lieux rangé dans la pièce (p.etat), pour les supprimer avec lui.
  function noms(etat) {
    var r = []; if (!etat) return r;
    Object.keys(etat.murs || {}).forEach(function (i) { if (etat.murs[i].nom) r.push(etat.murs[i].nom); });
    if (etat.sol && etat.sol.nom) r.push(etat.sol.nom);
    if (etat.plafond && etat.plafond.nom) r.push(etat.plafond.nom);
    return r;
  }

  // ------------------------------------------------------------ pour les pages (Photos, vue 3D)
  // Le pont vers les photos gardées par l'appli (ou celui de la page qui nous contient : 3D ouverte par-dessus une page).
  function pont() {
    var P = window.Logement && window.Logement.pontPhotos ? window.Logement.pontPhotos() : (window.AplombPhotos || null);
    return P ? { lire: function (n) { return P.lire(n); }, garder: function (n, d) { return P.garder(n, d); }, supprimer: function (n) { P.supprimer(n); },
      texte: function (n) { try { return P.texte ? P.texte(n) : ""; } catch (e) { return ""; } } } : null;
  }
  // Ce que la page Photos a gardé pour cette pièce (son scan, ses photos de murs) : { scan, photos } ou null.
  function carnet(p) {
    try { var x = JSON.parse(window.Logement.lireCarnet(p.id) || "null"); if (!x || x.v !== 1) return null; if (window.AffinagePhotos) window.AffinagePhotos.rattacher(p, x); return x; } catch (e) { return null; }
  }
  // Le scan de la pièce, sa pose refaite sur le plan d'aujourd'hui (mesure en marchant) ; null s'il ne peut rien donner.
  function scanPose(p, S) {
    var sc = S && S.scan; if (!sc || !sc.photos || !sc.photos.length || !Sc()) return null;
    var R = sc.resultat || {}, pose = R.pose;
    if (sc.ar) { try { pose = Sc().poserAR(p, sc); } catch (e) { pose = null; } }
    if (!pose || !pose.ok || !pose.pose) return null;
    var c = {}; Object.keys(sc).forEach(function (k) { c[k] = sc[k]; });
    c.resultat = { pose: pose, lu: R.lu, sortie: R.sortie };
    return c;
  }
  // La façon de fabriquer (change avec l'appli : un état d'avant est refait) et la réponse de Claude dont il tient compte.
  var FAB = 6;   // 6 : un objet sans modèle reste sur la photo (1.11) ; 5 : plus de pointes dans la forme mesurée (1.10) ; 4 : plus de faux volume géant (1.09)
  function tampon(sc) { var R = sc.resultat; return R && R.lu ? R.sortie || 1 : 0; }
  function possible(p, S) { return !!scanPose(p, S); }
  // L'état des lieux rangé dans la pièce vient-il bien du scan gardé (et pas d'un scan plus ancien) ?
  function aJour(p, S) { return !!(p.etat && p.etat.v === 1 && p.etat.f === FAB && S && S.scan && (p.etat.lu || 0) === tampon(S.scan) && p.etat.date === (S.scan.date || 0) && (p.etat.tour || 0) === (S.scan.tour || 0)); }
  // Tout faire pour une pièce : charger les photos, reconstruire, garder les images (etat-…). Rend par fini l'état des
  // lieux prêt à ranger dans p.etat (les images y sont nommées, plus de données), ou null. Ne touche ni au plan ni
  // aux anciennes images : la page range le résultat, puis supprime les anciennes (noms(ancien)).
  function preparer(p, S, P, o, fini) {
    o = o || {};
    var sc = scanPose(p, S); if (!sc || !P) { fini(null); return; }
    var murs = ((S && S.photos) || []).filter(function (ph) { return ph && ph.nom && ph.coins && ph.coins.length === 4 && !ph.coinsProvisoires && !ph.scan; });
    var liste = sc.photos.concat(sc.sol ? [sc.sol] : [], sc.plus || [], murs).filter(function (ph) { return ph && ph.nom; }), images = {}, reste = liste.length;
    function suite() {
      fabriquer(p, sc, images, { photosMur: murs, pas: o.pas, pont: P }, function (E) {
        if (!E) { fini(null); return; }
        var base = "etat-" + String(p.id).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16) + "-" + Date.now().toString(36), gardees = 0;
        function ranger(x, suffixe) {
          if (!x || !x.data) return x;
          var n = base + suffixe, ok = false; try { ok = P.garder(n, x.data); } catch (e) { }
          delete x.data;
          if (!ok) return null;
          x.nom = n; gardees++; return x;
        }
        Object.keys(E.murs).forEach(function (i) { var x = E.murs[i], c = x.couleur; E.murs[i] = ranger(x, "-m" + i) || { couleur: c, vu: 0 }; });
        E.sol = ranger(E.sol, "-sol"); E.plafond = ranger(E.plafond, "-pla");
        delete E.gains;
        fini(gardees ? E : null);
      });
    }
    if (!reste) { fini(null); return; }
    liste.forEach(function (ph) {
      var im = new Image(), d = "";
      im.onload = function () { images[ph.nom] = im; if (--reste === 0) suite(); };
      im.onerror = function () { if (--reste === 0) suite(); };
      try { d = P.lire(ph.nom) || ""; } catch (e) { }
      im.src = d || "data:,";
    });
  }

  window.EtatDesLieux = { fabriquer: fabriquer, mesure: mesure, surfaces: surfaces, cache: cache, convexe: convexe, dedans: dedans, noms: noms,
    reliefs: reliefs, reliefMur: reliefMur, points: points,
    pont: pont, carnet: carnet, possible: possible, aJour: aJour, preparer: preparer };
})();
