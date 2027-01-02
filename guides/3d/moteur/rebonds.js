// La lumière qui rebondit, calculée une fois dans le téléphone pour une pièce (radiosité).
// La pièce est découpée en carreaux d'environ 40 cm (sol, murs, plafond) ; les fenêtres laissent entrer le ciel, le
// soleil éclaire les carreaux qu'il atteint par les fenêtres ; chaque carreau renvoie une part de ce qu'il reçoit
// (sa couleur), sur quatre rebonds. Puis on mesure, en chaque point d'une grille de 25 cm qui remplit la pièce, la
// lumière qui arrive de chaque direction (résumée en 4 nombres par couleur : harmoniques sphériques d'ordre 1), tous les 35 cm.
// Le moteur ajoute cette lumière à celle de chaque point de l'image ; le soleil direct reste calculé en temps réel.
// Les meubles massifs (canapé, lit, armoire…) arrêtent la lumière ; ils sont résumés par des boîtes.
// Le calcul se fait par tranches de quelques millisecondes, pour ne pas figer la page.
"use strict";
(function () {
  // d : { pts: [[x, y]…] (contour du sol), z, H, albedo: { sol, mur, plafond } (linéaires), fenetres: [{ a: [x, y, z]
  // (coin bas), u: [ux, uy] (le long du mur), l, h, n: [nx, ny] (vers la pièce) }], boites: [[x0, y0, z0, x1, y1, z1]…],
  // lampes: [{ x, y, L: [r, g, b] }] (au plafond) ; une fenêtre qui porte L (luminance) est un passage vers une pièce voisine,
  // soleil: { d: [x, y, z] (vers le soleil), E: [r, g, b] (éclairement) }, ciel: [r, g, b], dehors: [r, g, b] (luminances
  // du haut et du bas des fenêtres), pas: 0.3, vox: 0.25, marge: écart des points aux murs } ; fini({ n: [nx, ny, nz], o: [x, y, z], vox, a, b, c }) :
  // trois tableaux RGBA (Float32Array) par point de la grille.
  function calculer(d, fini) {
    var pts = d.pts, np = pts.length, z0 = d.z, H = d.H, S = d.pas || 0.4, V = d.vox || 0.35, i, j, k;
    var aire = 0; for (i = 0; i < np; i++) { var p1 = pts[i], p2 = pts[(i + 1) % np]; aire += p1[0] * p2[1] - p2[0] * p1[1]; }
    var sens = aire > 0 ? 1 : -1;   // contour dans le sens direct : la normale intérieure d'un côté (dx, dy) est (-dy, dx)
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    function dedans(x, y) {
      var r = false;
      for (var a = 0, b = np - 1; a < np; b = a++) {
        if ((pts[a][1] > y) !== (pts[b][1] > y) && x < (pts[b][0] - pts[a][0]) * (y - pts[a][1]) / (pts[b][1] - pts[a][1]) + pts[a][0]) r = !r;
      }
      return r;
    }
    // --- les carreaux : position, normale, aire, couleur renvoyée
    var P = [], F = d.fenetres || [], B = d.boites || [];
    function carreau(x, y, z, nx, ny, nz, A, rho, fen, lum) { P.push({ x: x, y: y, z: z, nx: nx, ny: ny, nz: nz, A: A, rho: rho, fen: fen, lum: lum || null }); }
    for (var gx = x0 + S / 2; gx < x1; gx += S) for (var gy = y0 + S / 2; gy < y1; gy += S) {
      if (!dedans(gx, gy)) continue;
      carreau(gx, gy, z0 + 0.002, 0, 0, 1, S * S, d.albedo.sol);
      // une lampe au plafond : le carreau le plus proche éclaire (lum), il ne renvoie rien
      var lampe = (d.lampes || []).filter(function (l) { return Math.abs(l.x - gx) <= S / 2 + 1e-6 && Math.abs(l.y - gy) <= S / 2 + 1e-6; })[0];
      carreau(gx, gy, z0 + H - 0.002, 0, 0, -1, S * S, lampe ? [0, 0, 0] : d.albedo.plafond, lampe ? 1 : null, lampe ? lampe.L : null);
    }
    for (i = 0; i < np; i++) {
      var a = pts[i], b = pts[(i + 1) % np], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 0.05) continue;
      var ux = dx / L, uy = dy / L, nx = -uy * sens, ny = ux * sens, nl = Math.max(1, Math.round(L / S)), nh = Math.max(1, Math.round(H / S));
      // les fenêtres de ce mur (même ligne)
      var fs = F.filter(function (f) { return Math.abs((f.a[0] - a[0]) * nx + (f.a[1] - a[1]) * ny) < 0.25 && Math.abs(f.u[0] * ux + f.u[1] * uy) > 0.99; }).map(function (f) {
        var t = (f.a[0] - a[0]) * ux + (f.a[1] - a[1]) * uy, s2 = f.u[0] * ux + f.u[1] * uy > 0 ? 1 : -1;
        return { t0: Math.min(t, t + s2 * f.l), t1: Math.max(t, t + s2 * f.l), zb: f.a[2] - z0, zh: f.a[2] - z0 + f.h, L: f.L };
      });
      for (var il = 0; il < nl; il++) for (var ih = 0; ih < nh; ih++) {
        var t = (il + 0.5) * L / nl, h = (ih + 0.5) * H / nh;
        var fen = fs.filter(function (f) { return t > f.t0 && t < f.t1 && h > f.zb && h < f.zh; })[0];
        // dans une fenêtre : un carreau qui ne renvoie rien mais laisse entrer le dehors (ciel en haut, jardin en bas)
        carreau(a[0] + ux * t + nx * 0.002, a[1] + uy * t + ny * 0.002, z0 + h, nx, ny, 0, L / nl * H / nh, fen ? [0, 0, 0] : d.albedo.mur,
          fen ? (h - fen.zb) / (fen.zh - fen.zb) : null, fen ? fen.L : null);
      }
    }
    var N = P.length;
    // --- visibilité : le segment reste-t-il dans la pièce, sans traverser un meuble massif ?
    function coupe(ax, ay, bx, by) {
      var ex = bx - ax, ey = by - ay, len = Math.hypot(ex, ey); if (len < 1e-6) return false;
      var m = 0.02 / len;
      for (var e = 0; e < np; e++) {
        var c = pts[e], dd = pts[(e + 1) % np], fx = dd[0] - c[0], fy = dd[1] - c[1], den = ex * fy - ey * fx;
        if (Math.abs(den) < 1e-12) continue;
        var s = ((c[0] - ax) * fy - (c[1] - ay) * fx) / den, u = ((c[0] - ax) * ey - (c[1] - ay) * ex) / den;
        if (s > m && s < 1 - m && u >= -1e-6 && u <= 1 + 1e-6) return true;
      }
      return false;
    }
    function boiteCoupe(ax, ay, az, bx, by, bz, sauf) {
      var dx = bx - ax, dy = by - ay, dz = bz - az;
      for (var q = 0; q < B.length; q++) {
        if (q === sauf) continue;
        var bb = B[q];
        if (Math.max(ax, bx) < bb[0] || Math.min(ax, bx) > bb[3] || Math.max(ay, by) < bb[1] || Math.min(ay, by) > bb[4] || Math.max(az, bz) < bb[2] || Math.min(az, bz) > bb[5]) continue;
        var tmin = 0.001, tmax = 0.999, o = [ax, ay, az], v = [dx, dy, dz], ok = true;
        for (var w = 0; w < 3 && ok; w++) {
          if (Math.abs(v[w]) < 1e-9) { if (o[w] < bb[w] || o[w] > bb[w + 3]) ok = false; continue; }
          var t1 = (bb[w] - o[w]) / v[w], t2 = (bb[w + 3] - o[w]) / v[w];
          if (t1 > t2) { var tt = t1; t1 = t2; t2 = tt; }
          if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) ok = false;
        }
        if (ok) return true;
      }
      return false;
    }
    function boiteDe(x, y, z) {
      for (var q = 0; q < B.length; q++) { var bb = B[q]; if (x > bb[0] && x < bb[3] && y > bb[1] && y < bb[4] && z > bb[2] && z < bb[5]) return q; }
      return -1;
    }
    var concave = false;
    for (i = 0; i < np; i++) { var A0 = pts[i], A1 = pts[(i + 1) % np], A2 = pts[(i + 2) % np]; if (((A1[0] - A0[0]) * (A2[1] - A1[1]) - (A1[1] - A0[1]) * (A2[0] - A1[0])) * sens < -1e-9) concave = true; }
    function voit(ax, ay, az, bx, by, bz, sauf) {
      if (concave && coupe(ax, ay, bx, by)) return false;
      return !boiteCoupe(ax, ay, az, bx, by, bz, sauf);
    }
    function ciel(fen, lum) { if (lum) return lum; var t = Math.max(0, Math.min(1, (fen - 0.3) / 0.4)); return [d.dehors[0] + (d.ciel[0] - d.dehors[0]) * t, d.dehors[1] + (d.ciel[1] - d.dehors[1]) * t, d.dehors[2] + (d.ciel[2] - d.dehors[2]) * t]; }

    // --- le soleil direct sur chaque carreau (passé par une fenêtre, pas arrêté par un meuble)
    var sd = d.soleil && d.soleil.d, E0 = new Float32Array(N * 3);
    function soleilSur(p) {
      if (!sd) return 0;
      var c = p.nx * sd[0] + p.ny * sd[1] + p.nz * sd[2]; if (c <= 0) return 0;
      for (var q = 0; q < F.length; q++) {
        if (F[q].L) continue;   // le passage vers une pièce voisine : du jour, pas de soleil
        var f = F[q], fn = [f.n[0], f.n[1], 0], den = sd[0] * fn[0] + sd[1] * fn[1]; if (den >= -1e-6) continue;
        var t = ((f.a[0] - p.x) * fn[0] + (f.a[1] - p.y) * fn[1]) / den; if (t <= 0) continue;
        var hx = p.x + sd[0] * t, hy = p.y + sd[1] * t, hz = p.z + sd[2] * t;
        var s = (hx - f.a[0]) * f.u[0] + (hy - f.a[1]) * f.u[1], v = hz - f.a[2];
        if (s > 0 && s < f.l && v > 0 && v < f.h && voit(p.x, p.y, p.z, hx - fn[0] * 0.01, hy - fn[1] * 0.01, hz, -1)) return c;
      }
      return 0;
    }

    // --- le travail, par tranches
    var etapes = [], Fm = null, lignes = [], Bx = new Float32Array(N * 3);
    // 1. les liens entre carreaux (part de la vue de l'un occupée par l'autre), une ligne à la fois
    var ligne = 0;
    etapes.push(function () {
      if (!Fm) Fm = new Float32Array(N * N);
      var p = P[ligne];
      for (var q = ligne + 1; q < N; q++) {
        var r = P[q], vx = r.x - p.x, vy = r.y - p.y, vz = r.z - p.z, r2 = vx * vx + vy * vy + vz * vz; if (r2 < 1e-6) continue;
        var ri = 1 / Math.sqrt(r2), ci = (p.nx * vx + p.ny * vy + p.nz * vz) * ri, cj = -(r.nx * vx + r.ny * vy + r.nz * vz) * ri;
        if (ci <= 0 || cj <= 0 || (p.fen != null && r.fen != null)) continue;
        if (!voit(p.x + p.nx * 0.01, p.y + p.ny * 0.01, p.z + p.nz * 0.01, r.x + r.nx * 0.01, r.y + r.ny * 0.01, r.z + r.nz * 0.01, -1)) continue;
        var g = ci * cj / (Math.PI * r2);
        Fm[ligne * N + q] = r.A * g / (1 + r.A / (Math.PI * r2)); Fm[q * N + ligne] = p.A * g / (1 + p.A / (Math.PI * r2));
      }
      return ++ligne >= N;
    });
    // 2. la lumière reçue directement (soleil, dehors par les fenêtres), puis quatre rebonds
    etapes.push(function () {
      var i2, q, e = new Float32Array(N * 3);
      for (i2 = 0; i2 < N; i2++) {
        var p = P[i2], s = soleilSur(p);
        if (s && d.soleil) for (k = 0; k < 3; k++) E0[i2 * 3 + k] = d.soleil.E[k] * s;
        // une lampe éclaire aussi un peu le plafond autour d'elle
        if (d.marge && p.nz < -0.5) (d.lampes || []).forEach(function (l) { var r2 = (p.x - l.x) * (p.x - l.x) + (p.y - l.y) * (p.y - l.y) + 0.2, g = S * S * 0.3 * 0.45 / (r2 * Math.sqrt(r2)); for (k = 0; k < 3; k++) E0[i2 * 3 + k] += l.L[k] * g; });
        if (p.fen != null) { var cl = ciel(p.fen, p.lum); for (k = 0; k < 3; k++) Bx[i2 * 3 + k] = Math.PI * cl[k] * 0.75; }   // le vitrage et le cadre en gardent un quart
      }
      for (var it = 0; it < 5; it++) {
        for (i2 = 0; i2 < N; i2++) {
          var p2 = P[i2]; if (p2.fen != null) continue;
          var er = E0[i2 * 3], eg = E0[i2 * 3 + 1], eb = E0[i2 * 3 + 2], o = i2 * N;
          for (q = 0; q < N; q++) { var f = Fm[o + q]; if (f) { er += f * Bx[q * 3]; eg += f * Bx[q * 3 + 1]; eb += f * Bx[q * 3 + 2]; } }
          e[i2 * 3] = er; e[i2 * 3 + 1] = eg; e[i2 * 3 + 2] = eb;
        }
        for (i2 = 0; i2 < N; i2++) { var p3 = P[i2]; if (p3.fen != null) continue; for (k = 0; k < 3; k++) Bx[i2 * 3 + k] = p3.rho[k] * e[i2 * 3 + k]; }
      }
      Fm = null;
      return true;
    });
    // 3. la grille : en chaque point, la lumière qui arrive des carreaux (luminance B/π, ou le dehors pour une fenêtre)
    var nx3 = Math.max(2, Math.round((x1 - x0) / V) + 1), ny3 = Math.max(2, Math.round((y1 - y0) / V) + 1), nz3 = Math.max(2, Math.round(H / V) + 1);
    var vx3 = (x1 - x0) / (nx3 - 1), vy3 = (y1 - y0) / (ny3 - 1), vz3 = H / (nz3 - 1), NV = nx3 * ny3 * nz3;
    var SH = new Float32Array(NV * 12), valide = new Uint8Array(NV), iv = 0;
    etapes.push(function () {
      var ix = iv % nx3, iy = Math.floor(iv / nx3) % ny3, iz = Math.floor(iv / (nx3 * ny3));
      var x = x0 + ix * vx3, y = y0 + iy * vy3, z = z0 + Math.min(H - 0.06, Math.max(0.06, iz * vz3));
      // un point au bord : on le rentre un peu dans la pièce
      var ok = dedans(x, y);
      if (!ok) { for (var t = 0; t < 8 && !ok; t++) { var an = t * Math.PI / 4, xx = x + Math.cos(an) * V * 0.45, yy = y + Math.sin(an) * V * 0.45; if (dedans(xx, yy)) { x = xx; y = yy; ok = true; } } }
      // (marge) un point collé à un mur est écarté : tout contre une fenêtre, il ne verrait qu'elle, et le mur prendrait ses couleurs
      if (ok && d.marge) for (var e0 = 0; e0 < 2; e0++) for (var c0 = 0; c0 < np; c0++) {
        var ca = pts[c0], cb = pts[(c0 + 1) % np], cx = cb[0] - ca[0], cy = cb[1] - ca[1], cl2 = Math.hypot(cx, cy); if (cl2 < 0.05) continue;
        var ct = ((x - ca[0]) * cx + (y - ca[1]) * cy) / (cl2 * cl2), dist = (-(x - ca[0]) * cy + (y - ca[1]) * cx) / cl2 * sens;
        if (ct > -0.02 && ct < 1.02 && dist > -0.01 && dist < d.marge) { var xm = x - cy / cl2 * sens * (d.marge - dist), ym = y + cx / cl2 * sens * (d.marge - dist); if (dedans(xm, ym)) { x = xm; y = ym; } }
      }
      if (ok) {
        var sauf = boiteDe(x, y, z), o = iv * 12;
        for (var q = 0; q < N; q++) {
          var r = P[q], wx = r.x - x, wy = r.y - y, wz = r.z - z, r2 = wx * wx + wy * wy + wz * wz, ri = 1 / Math.sqrt(r2);
          var cj = -(r.nx * wx + r.ny * wy + r.nz * wz) * ri; if (cj <= 0) continue;
          var lr = Bx[q * 3] / Math.PI, lg = Bx[q * 3 + 1] / Math.PI, lb = Bx[q * 3 + 2] / Math.PI;
          if (r.fen != null) { var cl = ciel(r.fen, r.lum); lr = cl[0] * 0.75; lg = cl[1] * 0.75; lb = cl[2] * 0.75; }
          if (lr + lg + lb < 1e-6) continue;
          if (!voit(x, y, z, r.x + r.nx * 0.01, r.y + r.ny * 0.01, r.z + r.nz * 0.01, sauf)) continue;
          var dw = r.A * cj / (r2 + r.A / Math.PI + (d.marge && r.fen != null ? r.nz < -0.5 ? 1.2 : 0.3 : 0)), ux = wx * ri, uy = wy * ri, uz = wz * ri;
          SH[o] += lr * dw; SH[o + 1] += lg * dw; SH[o + 2] += lb * dw;
          SH[o + 3] += lr * dw * ux; SH[o + 4] += lg * dw * ux; SH[o + 5] += lb * dw * ux;
          SH[o + 6] += lr * dw * uy; SH[o + 7] += lg * dw * uy; SH[o + 8] += lb * dw * uy;
          SH[o + 9] += lr * dw * uz; SH[o + 10] += lg * dw * uz; SH[o + 11] += lb * dw * uz;
        }
        valide[iv] = 1;
      }
      return ++iv >= NV;
    });
    // 4. les points hors de la pièce prennent la valeur de leurs voisins (pas de lumière qui fuit des murs)
    etapes.push(function () {
      for (var passe = 0; passe < 4; passe++) {
        var neuf = [];
        for (var v = 0; v < NV; v++) {
          if (valide[v]) continue;
          var ix = v % nx3, iy = Math.floor(v / nx3) % ny3, iz = Math.floor(v / (nx3 * ny3)), n = 0, acc = new Float32Array(12);
          [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (dd) {
            var a2 = ix + dd[0], b2 = iy + dd[1], c2 = iz + dd[2];
            if (a2 < 0 || b2 < 0 || c2 < 0 || a2 >= nx3 || b2 >= ny3 || c2 >= nz3) return;
            var w = a2 + b2 * nx3 + c2 * nx3 * ny3; if (!valide[w]) return;
            for (var m = 0; m < 12; m++) acc[m] += SH[w * 12 + m]; n++;
          });
          if (n) { for (var m2 = 0; m2 < 12; m2++) SH[v * 12 + m2] = acc[m2] / n; neuf.push(v); }
        }
        neuf.forEach(function (v) { valide[v] = 1; });
      }
      return true;
    });

    var e = 0, t0 = performance.now(), calcul = 0, canal = window.MessageChannel ? new MessageChannel() : null;
    function suite() { if (canal) canal.port2.postMessage(0); else setTimeout(tranche, 0); }
    if (canal) canal.port1.onmessage = tranche;
    function tranche() {
      var debut = performance.now(), fin = debut + (d.tranche || 14);
      while (e < etapes.length && performance.now() < fin) { if (etapes[e]()) e++; }
      calcul += performance.now() - debut;
      if (e < etapes.length) { suite(); return; }
      if (canal) canal.port1.onmessage = null;
      // éclairement pour une normale n : E(n) = c0 + cx·nx + cy·ny + cz·nz (c0 = S0/4, c = S/2)
      var A = new Float32Array(NV * 4), Bt = new Float32Array(NV * 4), C = new Float32Array(NV * 4);
      for (var v = 0; v < NV; v++) {
        var s = SH.subarray(v * 12, v * 12 + 12);
        A[v * 4] = s[0] * 0.25; A[v * 4 + 1] = s[1] * 0.25; A[v * 4 + 2] = s[2] * 0.25; A[v * 4 + 3] = s[3] * 0.5;
        Bt[v * 4] = s[4] * 0.5; Bt[v * 4 + 1] = s[5] * 0.5; Bt[v * 4 + 2] = s[6] * 0.5; Bt[v * 4 + 3] = s[7] * 0.5;
        C[v * 4] = s[8] * 0.5; C[v * 4 + 1] = s[9] * 0.5; C[v * 4 + 2] = s[10] * 0.5; C[v * 4 + 3] = s[11] * 0.5;
      }
      fini({ n: [nx3, ny3, nz3], o: [x0, y0, z0], pas: [vx3, vy3, vz3], a: A, b: Bt, c: C, carreaux: N, ms: Math.round(performance.now() - t0), calcul: Math.round(calcul) });
    }
    tranche();
  }
  Aplomb3D.Rebonds = { calculer: calculer };
})();
