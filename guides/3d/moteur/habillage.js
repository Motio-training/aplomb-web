// L'habillage d'un logement dans la vue 3D : rideaux, cadres, miroirs, tapis, plantes, suspensions, vaisselle, linge…
// Tout est déduit du plan (pièce, ouvertures, meubles, équipements) à chaque affichage : rien n'est rangé dans le
// logement, rien ne compte dans les quantités, et le bouton « Déco » l'enlève d'un geste (drapeau « objet »).
//   A.Habillage.poser(M, l, p, o)    les objets d'une pièce ; o : { P2, z, H, groupe }
//   A.Habillage.revetir(M, l, p, o)  le relief d'un revêtement : moulures, soubassement, poutres (motifs de logement.js)
//   A.Habillage.exemple(l, p)        des meubles d'exemple pour une pièce vide (amenagement.js), jamais rangés non plus
// Repère d'un mur : x le long du mur, y vers la pièce, z vers le haut. Mètres.
"use strict";
(function () {
  var A = window.Aplomb3D; if (!A || !A.Modeles) return;
  var T = A.T || window.THREE, Mo = A.Modeles, PI = Math.PI;
  function graineur(g) { var s = (Math.abs(Math.round(g || 1)) % 2147483646) + 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function hacher(t) { var h = 7; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 2147483647; return h; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mis(g, x, y, z, rx, ry, rz) { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x || 0, y || 0, z || 0); return g; }
  function hex(a) { return "rgb(" + a.map(function (v) { return Math.round(v * 255); }).join(",") + ")"; }
  function mele(a, b, k) { return a.map(function (v, i) { return v * (1 - k) + b[i] * k; }); }
  function cyl(r, h, n, r2) { var g = new T.CylinderGeometry(r2 == null ? r : r2, r, h, n || 16); g.rotateX(PI / 2); return g; }   // debout, centré
  function tube(pts, r, n, k) { return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function (q) { return new T.Vector3(q[0], q[1], q[2]); })), n || 20, r, k || 8, false); }
  function grille(nx, nz, f) {   // une nappe f(u, v) → [x, y, z]
    var P = [], I = [], i, j;
    for (i = 0; i <= nx; i++) for (j = 0; j <= nz; j++) { var q = f(i / nx, j / nz); P.push(q[0], q[1], q[2]); }
    for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) { var a = i * (nz + 1) + j, b = a + nz + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    return g;
  }

  // ------------------------------------------------------------ les images : œuvres et tapis, peints dans la page, sans texte
  function toile(w, h, px) { var k = px / Math.max(w, h), c = document.createElement("canvas"); c.width = Math.max(8, Math.round(w * k)); c.height = Math.max(8, Math.round(h * k)); return c; }
  function grain(x, W, H, hs, n) { var px = x.getImageData(0, 0, W, H), d = px.data; for (var i = 0; i < d.length; i += 4) { var b = (hs() - 0.5) * n; d[i] += b; d[i + 1] += b; d[i + 2] += b; } x.putImageData(px, 0, 0); }
  function matImage(c, rugo) {
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    var m = new T.MeshStandardMaterial({ map: t, roughness: rugo || 0.94 }); m.userData.uv = true; return m;
  }
  var OEUVRES = {
    // une branche à l'aquarelle
    botanique: function (x, W, H, hs, S) {
      x.fillStyle = "#F3EEE2"; x.fillRect(0, 0, W, H);
      var x0 = W * (0.44 + hs() * 0.12), y0 = H * 0.94, n = 9 + Math.floor(hs() * 4), cour = (hs() - 0.5) * W * 0.34, i, k;
      function axe(t) { return [x0 + cour * t * t, y0 - (y0 - H * 0.1) * t]; }
      var vert = hs() < 0.6 ? mele(S.accent, [0.36, 0.45, 0.33], 0.55) : mele(S.accent, [0.60, 0.36, 0.24], 0.7);
      x.strokeStyle = hex(mele(vert, [0.2, 0.18, 0.12], 0.45)); x.lineWidth = W * 0.007; x.lineCap = "round";
      x.beginPath(); for (i = 0; i <= 20; i++) { var q = axe(i / 20); if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); } x.stroke();
      for (i = 0; i < n * 2; i++) {
        var t = 0.14 + 0.84 * (i >> 1) / (n - 1), c = axe(Math.min(1, t)), s = i % 2 ? 1 : -1, L = W * (0.25 - 0.14 * t) * (0.85 + hs() * 0.3), an = -PI / 2 + s * (1.05 - 0.45 * t + (hs() - 0.5) * 0.25);
        for (k = 0; k < 3; k++) {   // trois lavis superposés : le bord est plus soutenu que le cœur
          var e = 1 - k * 0.16, lx = Math.cos(an) * L * e, ly = Math.sin(an) * L * e, px = -Math.sin(an) * L * 0.24 * e, py = Math.cos(an) * L * 0.24 * e;
          x.fillStyle = hex(mele(vert, [0.95, 0.93, 0.86], 0.18 + hs() * 0.3)); x.globalAlpha = 0.5;
          x.beginPath(); x.moveTo(c[0], c[1]); x.quadraticCurveTo(c[0] + lx * 0.45 + px, c[1] + ly * 0.45 + py, c[0] + lx, c[1] + ly); x.quadraticCurveTo(c[0] + lx * 0.45 - px, c[1] + ly * 0.45 - py, c[0], c[1]); x.fill();
        }
        x.globalAlpha = 1;
      }
    },
    // des crêtes dans la brume
    cretes: function (x, W, H, hs, S) {
      var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#E9E2D3"); g.addColorStop(0.55, "#F2E6D2"); g.addColorStop(1, "#DDD5C6"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = "#F7EBD0"; x.beginPath(); x.arc(W * (0.25 + hs() * 0.5), H * 0.27, W * 0.085, 0, 7); x.fill();
      var base = mele(S.accent, [0.30, 0.36, 0.40], 0.5), n = 6;
      for (var k = 0; k < n; k++) {
        var y = H * (0.40 + k * 0.105), f = [hs() * 6, hs() * 6, hs() * 6], am = H * (0.075 - k * 0.004);
        g = x.createLinearGradient(0, y - am, 0, y + H * 0.24); var c = mele([0.90, 0.87, 0.80], base, 0.24 + 0.15 * k);
        g.addColorStop(0, hex(c)); g.addColorStop(1, hex(mele(c, [0.93, 0.90, 0.84], 0.55))); x.fillStyle = g;
        x.beginPath(); x.moveTo(0, H);
        for (var i = 0; i <= 90; i++) { var u = i / 90; x.lineTo(W * u, y - am * (Math.sin(u * 5 + f[0]) + 0.5 * Math.sin(u * 11 + f[1]) + 0.22 * Math.sin(u * 29 + f[2]))); }
        x.lineTo(W, H); x.closePath(); x.fill();
      }
    },
    // deux champs de couleur aux bords flous
    champs: function (x, W, H, hs, S) {
      var a = S.accent, tons = [mele(a, [0.9, 0.86, 0.78], 0.35), mele([0.77, 0.52, 0.38], a, 0.12), mele([0.85, 0.76, 0.62], a, 0.1), mele(a, [0.25, 0.25, 0.25], 0.35)];
      x.fillStyle = "#EDE6D8"; x.fillRect(0, 0, W, H);
      var k0 = Math.floor(hs() * 4), y = H * 0.08, hh = [0.34, 0.2, 0.26];
      hh.forEach(function (v, k) {
        var h = H * v; x.fillStyle = hex(tons[(k0 + k) % 4]);
        for (var i = 0; i < 46; i++) { x.globalAlpha = 0.11; var m = W * (0.085 + hs() * 0.035), e = H * 0.012 * (hs() - 0.5); x.fillRect(m, y + e, W - 2 * m + W * 0.02 * (hs() - 0.5), h + H * 0.014 * (hs() - 0.5)); }
        x.globalAlpha = 0.05; x.fillStyle = "#FFFFFF"; for (i = 0; i < 60; i++) x.fillRect(W * 0.1, y + hs() * h, W * 0.8 * hs(), H * 0.006);
        x.globalAlpha = 1; y += h + H * 0.035;
      });
    },
    // des galets en équilibre
    galets: function (x, W, H, hs, S) {
      x.fillStyle = "#F1ECE1"; x.fillRect(0, 0, W, H);
      var y = H * 0.84, tons = [S.accent, [0.77, 0.55, 0.42], [0.84, 0.77, 0.66], [0.33, 0.33, 0.32], [0.66, 0.61, 0.53]], k0 = Math.floor(hs() * 5), r = W * 0.27;
      x.fillStyle = "rgba(90,80,64,.16)"; x.beginPath(); x.ellipse(W / 2, y + H * 0.01, r * 1.25, H * 0.018, 0, 0, 7); x.fill();
      for (var k = 0; k < 5; k++) {
        var h = H * (0.088 - k * 0.011), cx = W * (0.5 + (hs() - 0.5) * 0.07), rr = r * (1 - k * 0.155); y -= h;
        x.fillStyle = hex(tons[(k0 + k) % 5]); x.beginPath(); x.ellipse(cx, y, rr, h, (hs() - 0.5) * 0.12, 0, 7); x.fill();
        x.fillStyle = "rgba(255,255,255,.13)"; x.beginPath(); x.ellipse(cx - rr * 0.2, y - h * 0.35, rr * 0.62, h * 0.4, 0, 0, 7); x.fill();
        y -= h * 0.9;
      }
    }
  };
  function oeuvre(genre, S, w, h, graine) {
    var c = toile(w, h, 512), x = c.getContext("2d", { willReadFrequently: true }), hs = graineur(graine);
    OEUVRES[genre](x, c.width, c.height, hs, S); grain(x, c.width, c.height, hs, 11);
    return matImage(c);
  }
  // Le dessin d'un tapis tissé : fond de laine, motif losangé, rayures ou cadre.
  function tissage(genre, S, w, d, graine) {
    var c = toile(w, d, 1024), x = c.getContext("2d", { willReadFrequently: true }), W = c.width, H = c.height, hs = graineur(graine), i, j;
    var fond = S.tapis ? S.tapis.slice(0, 3) : [0.9, 0.87, 0.8], trait = mele(S.accent, [0.22, 0.21, 0.19], 0.6), ac = mele(S.accent, fond, 0.25);
    x.fillStyle = hex(fond); x.fillRect(0, 0, W, H);
    function main(a, b, ep) {   // un trait de laine, un peu irrégulier
      var L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 9)); x.lineWidth = ep; x.lineCap = "round"; x.beginPath();
      for (var k = 0; k <= n; k++) { var t = k / n, q = [a[0] + (b[0] - a[0]) * t + (hs() - 0.5) * 2, a[1] + (b[1] - a[1]) * t + (hs() - 0.5) * (genre === "rayures" ? 0.7 : 2)]; if (k) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }
      x.stroke();
    }
    if (genre === "losanges") {
      x.strokeStyle = hex(trait); var nx = Math.max(3, Math.round(w / 0.48)), ny = Math.max(3, Math.round(d / 0.58)), lx = W / nx, ly = H / ny;
      for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) {
        var a = i * lx, b = j * ly; main([a, b + ly / 2], [a + lx / 2, b], 6.5); main([a + lx / 2, b], [a + lx, b + ly / 2], 6.5); main([a + lx, b + ly / 2], [a + lx / 2, b + ly], 6.5); main([a + lx / 2, b + ly], [a, b + ly / 2], 6.5);
      }
    } else if (genre === "rayures") {
      for (j = 0; j < 9; j++) { var y = H * (j + 0.5) / 9; x.strokeStyle = hex(j % 2 ? trait : ac); x.globalAlpha = j % 2 ? 0.7 : 0.9; main([0, y], [W, y], j % 2 ? 7 : H * 0.032); }
      x.globalAlpha = 1;
    } else {
      x.strokeStyle = hex(ac); var k = W * 0.05, e = W * 0.02; x.lineJoin = "miter";
      [[k, e], [k + e * 1.9, e * 0.28]].forEach(function (q) { x.lineWidth = q[1]; x.strokeRect(q[0], q[0], W - 2 * q[0], H - 2 * q[0]); });
    }
    // les rangs du tissage, puis le grain de la laine
    for (j = 0; j < H; j += 4) { x.fillStyle = j % 8 ? "rgba(60,50,35,.05)" : "rgba(255,255,255,.07)"; x.fillRect(0, j, W, 2); }
    grain(x, W, H, hs, 26);
    var m = matImage(c, 1);
    var cb = document.createElement("canvas"); cb.width = cb.height = 128; var xb = cb.getContext("2d"); xb.fillStyle = "#808080"; xb.fillRect(0, 0, 128, 128); grain(xb, 128, 128, hs, 200);
    var tb = new T.CanvasTexture(cb); tb.wrapS = tb.wrapT = T.RepeatWrapping; tb.repeat.set(w / 0.35, d / 0.35); m.bumpMap = tb; m.bumpScale = 1.2;
    return m;
  }

  // ------------------------------------------------------------ l'atelier de la pièce : ses murs, ce qui les occupe, ce qui reste libre
  var HAUT_EQ = { lavabo: 1.25, evier: 1.25, wc: 0.86, douche: 2.1, baignoire: 1.0, "lave-linge": 0.9, "plan-travail": 0.9, "chauffe-eau": 1.6, chaudiere: 0.8, tableau: 0.45, radiateur: 0.65 };
  function Piece(M, l, p, o) {
    var Lg = window.Logement, moi = this;
    this.M = M; this.p = p; this.l = l; this.z = o.z; this.H = o.H; this.P2 = o.P2;
    this.style = p.style || l.style || "scandinave";
    this.S = (window.Mobilier && (window.Mobilier.STYLES[this.style] || window.Mobilier.STYLES.scandinave)) || {};
    this.g = new T.Group(); this.g.name = "deco-" + p.id; o.groupe.add(this.g);
    this.hs = graineur(hacher(p.id + "")); this.lots = {}; this.plaf = new A.Lot(); this.sol = new A.Lot(); this.tapis = new A.Lot();
    this.visMur = {}; this.devant = 0;   // devant : ce qu'on accroche passe devant le relief du mur
    o.groupe.traverse(function (x) { var u = x.userData; if (u && u.groupe && u.cote != null && u.piece === p.id) moi.visMur[u.cote] = u; });
    this.murs = Lg.murs(p).map(function (mu) {
      var a = o.P2(mu.a.x, mu.a.y); return { i: mu.i, L: mu.long / 100, a: a, u: [mu.ux, -mu.uy], n: [mu.nx, -mu.ny], ouvert: mu.ouvert, pris: [], ouv: [] };
    });
    // ce qui tient au mur ou contre lui : ouvertures, meubles, équipements
    p.ouvertures.forEach(function (op) {
      var m = moi.murs[op.mur]; if (!m) return; var t0 = op.pos / 100, t1 = t0 + op.larg / 100, al = (op.allege || 0) / 100, zh = Math.min(moi.H, al + op.haut / 100);
      m.ouv.push({ type: op.type, t0: t0, t1: t1, z0: al, z1: zh }); m.pris.push({ t0: t0 - 0.07, t1: t1 + 0.07, z0: al ? al - 0.05 : 0, z1: zh + 0.07 });
    });
    this.meubles = (o.meubles || []).map(function (mb) { return { type: mb.type, x: mb.x / 100, y: mb.y / 100, w: mb.w / 100, d: mb.d / 100, h: mb.h / 100, z: (mb.z || 0) / 100, a: (mb.a || 0) * PI / 180, plafond: mb.plafond, mb: mb }; });
    this.eqs = p.equipements.map(function (e) {
      var E = Lg.EQUIPEMENTS[e.type] || {};
      return { type: e.type, x: e.x / 100, y: e.y / 100, w: (e.w || E.w || 12) / 100, d: (e.d || E.d || 12) / 100, h: HAUT_EQ[e.type] || 0.16, z: E.w && e.type !== "chaudiere" ? 0 : (e.z != null ? e.z : E.z || 0) / 100, a: (e.a || 0) * PI / 180, eq: true };
    });
    this.meubles.concat(this.eqs).forEach(function (b) {
      if (b.plafond || b.type === "tapis" || b.type === "point-lumineux" || b.type === "bouche-vmc") return;
      var c = Math.cos(b.a), s = Math.sin(b.a), cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (k) { var x = k[0] * b.w / 2, y = k[1] * b.d / 2; return moi.P2((b.x + x * c - y * s) * 100, (b.y + x * s + y * c) * 100); });
      b.coins = cs; b.c = moi.P2(b.x * 100, b.y * 100); b.av = [-Math.sin(b.a), -Math.cos(b.a)];   // vers l'avant du meuble, en vrai
      moi.murs.forEach(function (m) {
        var t = cs.map(function (q) { return (q[0] - m.a[0]) * m.u[0] + (q[1] - m.a[1]) * m.u[1]; }), e = cs.map(function (q) { return (q[0] - m.a[0]) * m.n[0] + (q[1] - m.a[1]) * m.n[1]; });
        var de = Math.min.apply(0, e), t0 = Math.min.apply(0, t), t1 = Math.max.apply(0, t);
        if (de < 0.3 && de > -0.3 && t1 > 0 && t0 < m.L) { m.pris.push({ t0: t0 - 0.03, t1: t1 + 0.03, z0: b.z, z1: b.z + b.h, b: b }); if (de < 0.14 && b.av[0] * m.n[0] + b.av[1] * m.n[1] > 0.9) { b.mur = m; b.t = (t0 + t1) / 2; } }
      });
    });
    this.boites = this.meubles.concat(this.eqs).filter(function (b) { return b.coins && b.z < 0.6 && b.type !== "tapis"; });
  }
  Piece.prototype.mat = function (f, c, o) { return this.M.matiere(f, c, o); };
  Piece.prototype.bois = function () { var c = this.S.bois; return this.mat((c[0] + c[1] + c[2]) / 3 > 0.42 ? "chene" : "noyer", c); };
  Piece.prototype.metal = function () { var S = this.S, c = S.metal; return S.laiton ? this.mat("laiton", c) : (c[0] + c[1] + c[2]) / 3 > 0.5 ? this.mat("inox", c) : this.mat("metalpeint", c); };
  // La place d'un objet sur le mur m : à t du coin de départ, z du sol, e du mur.
  Piece.prototype.auMur = function (m, t, z, e) {
    return new T.Matrix4().makeBasis(new T.Vector3(m.n[1], -m.n[0], 0), new T.Vector3(m.n[0], m.n[1], 0), new T.Vector3(0, 0, 1)).setPosition(m.a[0] + m.u[0] * t + m.n[0] * ((e || 0) + this.devant), m.a[1] + m.u[1] * t + m.n[1] * ((e || 0) + this.devant), this.z + z);
  };
  Piece.prototype.lotMur = function (m) { return (this.lots[m.i] = this.lots[m.i] || new A.Lot()); };
  Piece.prototype.libreMur = function (m, t0, t1, z0, z1, sauf) {
    if (m.ouvert || t0 < 0.05 || t1 > m.L - 0.05 || z1 > this.H - 0.05) return false;
    return !m.pris.some(function (q) { return q.b !== sauf || !sauf ? q.t0 < t1 && q.t1 > t0 && q.z0 < z1 && q.z1 > z0 : false; });
  };
  Piece.prototype.prendre = function (m, t0, t1, z0, z1) { m.pris.push({ t0: t0, t1: t1, z0: z0, z1: z1 }); };
  function dist2(q, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(q[0] - a[0] - dx * t, q[1] - a[1] - dy * t); }
  function dedans(pts, q) { var r = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var a = pts[i], b = pts[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; }
  // Un rond de rayon r au sol est-il libre (dans la pièce, loin des meubles, hors du passage des portes) ?
  Piece.prototype.libreSol = function (q, r, sauf) {
    var pts = this.murs.map(function (m) { return m.a; });
    if (!dedans(pts, q)) return false;
    for (var i = 0; i < this.murs.length; i++) {
      var m = this.murs[i], b = [m.a[0] + m.u[0] * m.L, m.a[1] + m.u[1] * m.L];
      if (dist2(q, m.a, b) < (m.ouvert ? r + 0.5 : r)) return false;
      for (var k = 0; k < m.ouv.length; k++) {
        var x = m.ouv[k]; if (x.type === "fenetre") continue;
        var g = x.type === "porte-fenetre" ? 0.42 : 0.8;
        if (dist2(q, [m.a[0] + m.u[0] * x.t0, m.a[1] + m.u[1] * x.t0], [m.a[0] + m.u[0] * x.t1, m.a[1] + m.u[1] * x.t1]) < r + g) return false;
      }
    }
    return !this.boites.some(function (x) {
      if (x === sauf) return false; if (dedans(x.coins, q)) return true;
      for (var k = 0; k < 4; k++) if (dist2(q, x.coins[k], x.coins[(k + 1) % 4]) < r) return true;
      return false;
    });
  };
  Piece.prototype.occuper = function (q, r) { this.boites.push({ type: "deco", coins: [[q[0] - r, q[1] - r], [q[0] + r, q[1] - r], [q[0] + r, q[1] + r], [q[0] - r, q[1] + r]] }); };
  // Les angles libres, du plus proche d'une fenêtre au plus éloigné.
  Piece.prototype.angles = function (r) {
    var moi = this, n = this.murs.length, R = [], fen = [];
    this.murs.forEach(function (m) { m.ouv.forEach(function (x) { if (/fenetre/.test(x.type)) { var t = (x.t0 + x.t1) / 2; fen.push([m.a[0] + m.u[0] * t, m.a[1] + m.u[1] * t]); } }); });
    this.murs.forEach(function (m, i) {
      var av = moi.murs[(i + n - 1) % n], q = [m.a[0] + (m.n[0] + av.n[0]) * (r + 0.05), m.a[1] + (m.n[1] + av.n[1]) * (r + 0.05)];
      if (Math.abs(m.n[0] * av.n[0] + m.n[1] * av.n[1]) > 0.5 || !moi.libreSol(q, r)) return;
      R.push({ q: q, d: fen.reduce(function (s, f) { return Math.min(s, Math.hypot(f[0] - q[0], f[1] - q[1])); }, 99), k: [m.n[0] + av.n[0], m.n[1] + av.n[1]] });
    });
    return R.sort(function (a, b) { return a.d - b.d; });
  };
  Piece.prototype.meuble = function (re) { return this.meubles.filter(function (b) { return re.test(b.type) && b.coins; })[0]; };
  Piece.prototype.eq = function (t) { return this.eqs.filter(function (b) { return b.type === t; })[0]; };
  // Le repère posé sur un meuble : x sa largeur, y vers son avant, z à la hauteur dite.
  Piece.prototype.surMeuble = function (b, x, y, z, rot) {
    var Y = b.av, X = [Y[1], -Y[0]], m = new T.Matrix4().makeBasis(new T.Vector3(X[0], X[1], 0), new T.Vector3(Y[0], Y[1], 0), new T.Vector3(0, 0, 1)).setPosition(b.c[0] + X[0] * x + Y[0] * y, b.c[1] + X[1] * x + Y[1] * y, this.z + z);
    return rot ? m.multiply(new T.Matrix4().makeRotationZ(rot)) : m;
  };
  Piece.prototype.auSol = function (q, rot, z) { return new T.Matrix4().makeRotationZ(rot || 0).setPosition(q[0], q[1], this.z + (z || 0)); };
  // Un modèle de la bibliothèque (plante, vase) posé en m4, à la hauteur h.
  Piece.prototype.modele = function (nom, m4, h, rot) {
    var K = new Mo.Kit(this.M, { style: this.style }), g = K.groupe, S = this.S; g.matrixAutoUpdate = false; g.matrix.copy(m4);
    K.modele(nom, { objet: true }, function (pv, o, r) {
      pv.scale.setScalar(h / r.dims[2]); pv.rotation.z = rot || 0;
      if (nom === "arbuste") pv.traverse(function (x) {   // le pot du modèle : grès clair
        if (!x.isMesh || !/_pot(_\d+)?$/.test(x.name) || x.material.userData.clair) return;
        x.material = x.material.clone(); x.material.userData.clair = true; x.material.map = null; x.material.color.set("#DDD6C9"); x.userData.matiere = x.material;
      });
    });
    this.g.add(g); return g;
  };
  Piece.prototype.finir = function () {
    var M = this.M, moi = this;
    Object.keys(this.lots).forEach(function (i) {
      var v = moi.visMur[i], gm = new T.Group(); if (v) gm.userData = { groupe: true, plan: v.plan, masque: v.masque, rasant: v.rasant };
      moi.lots[i].mailles(M, { objet: true }, gm); moi.g.add(gm);
    });
    this.sol.mailles(M, { objet: true }, this.g);
    this.tapis.mailles(M, { objet: true, ras: true, ombre: false }, this.g);
    this.plaf.mailles(M, { objet: true, plafond: true }, this.g);
  };

  // ------------------------------------------------------------ les objets
  // Un pan de rideau froncé, haut h, tiré sur w, suspendu à z = 0.
  function pan(w, h, hs) {
    var n = Math.max(3, Math.round(w / 0.085)), f0 = hs() * 6, f1 = hs() * 6, am = 0.03;
    return grille(n * 9, 9, function (u, v) {
      var z = -h * v, k = 0.55 + 0.6 * v, ph = u * n * 2 * PI + 0.35 * Math.sin(v * 3 + f0);
      var y = am * k * (Math.sin(ph) + 0.22 * Math.sin(ph * 0.5 + f1)), x = w * (u - 0.5) * (1 + 0.06 * v) + 0.006 * Math.sin(ph * 2 + f0) * v;
      return [-x, y, z];
    });
  }
  function rideaux(P, m, x, couleur) {
    var long = x.z1 - x.z0, lot = P.lotMur(m), tissu = P.mat("rideau", couleur), metal = P.metal();
    var haut = Math.min(P.H - 0.07, x.z1 + 0.16), e = 0.1;
    // la place de chaque côté : jusqu'au mur voisin ou au meuble haut le plus proche
    function place(s) {
      var bord = s < 0 ? x.t0 : x.t1, max = s < 0 ? x.t0 - 0.04 : m.L - 0.04 - x.t1;
      m.pris.forEach(function (q) { if (!q.b || q.z1 < 1.2 || q.z0 > haut) return; var d = s < 0 ? bord - q.t1 : q.t0 - bord; if (d > -0.1) max = Math.min(max, d); });
      return clamp(max, 0, 0.42);
    }
    var g = place(-1), d = place(1); if (g < 0.1 && d < 0.1) return;
    // un radiateur, une table ou un lit dessous : le rideau s'arrête au-dessus
    var bas = 0.015, gene = m.pris.filter(function (q) { return q.b && q.z0 < 1 && q.z1 > 0.05 && q.t0 < x.t1 + d && q.t1 > x.t0 - g; });
    if (gene.length) { var hm = Math.max.apply(0, gene.map(function (q) { return q.z1; })); bas = x.z0 > 0.5 ? Math.max(x.z0 - 0.14, Math.min(hm + 0.04, x.z0 - 0.02)) : hm + 0.04; }
    if (haut - bas < 0.7) return;
    var t0 = x.t0 - g, t1 = x.t1 + d, c = (t0 + t1) / 2, L = t1 - t0, zt = haut;
    lot.ajouter(mis(new T.CylinderGeometry(0.0115, 0.0115, L, 14), 0, 0, 0, 0, 0, PI / 2), metal, P.auMur(m, c, zt, e));
    [-1, 1].forEach(function (s) {
      var w = clamp((s < 0 ? g : d) + 0.12, 0.2, 0.5), q = s < 0 ? t0 : t1, libre = s < 0 ? g : d;
      if (libre >= 0.1) {
        lot.ajouter(pan(w, zt - bas - 0.03, P.hs), tissu, P.auMur(m, q - s * (w / 2 + 0.015), zt - 0.03, e));
        for (var k = 0; k < 6; k++) lot.ajouter(mis(new T.TorusGeometry(0.019, 0.0022, 5, 14), 0, 0, 0, 0, PI / 2), metal, P.auMur(m, q - s * (0.03 + (w - 0.05) * k / 5), zt - 0.008, e));
      }
      lot.ajouter(mis(new T.SphereGeometry(0.021, 14, 10), 0, 0, 0), metal, P.auMur(m, q, zt, e));
      lot.ajouter(mis(cyl(0.006, e, 8), 0, -e / 2, 0, PI / 2), metal, P.auMur(m, q - s * 0.05, zt, e));
      lot.ajouter(mis(cyl(0.02, 0.006, 16), 0, 0.003, 0, PI / 2), metal, P.auMur(m, q - s * 0.05, zt, 0));
    });
    P.prendre(m, t0 - 0.05, x.t0 + 0.02, bas, P.H); P.prendre(m, x.t1 - 0.02, t1 + 0.05, bas, P.H);
  }
  // Un store bateau, à moitié remonté : cuisine, salle de bain.
  function store(P, m, x, couleur) {
    var w = x.t1 - x.t0 + 0.06, h = Math.min(0.4, (x.z1 - x.z0) * 0.32), lot = P.lotMur(m), t = P.mat("rideau", couleur), z = Math.min(P.H - 0.06, x.z1 + 0.09);
    if (x.t0 < 0.05 || x.t1 > m.L - 0.05) return;
    lot.ajouter(A.pave(w, 0.035, 0.03, 0.003), P.mat("laque", "#F1EEE7", { cle: "store" }), P.auMur(m, (x.t0 + x.t1) / 2, z, 0.022));
    lot.ajouter(grille(2, 44, function (u, v) {   // une toile, puis trois plis ramassés en bas
      var zz = -h * Math.min(1, v * 1.25), pli = v > 0.55 ? Math.pow((v - 0.55) / 0.45, 0.6) : 0;
      return [-w * (u - 0.5), 0.02 + pli * (0.022 + 0.022 * Math.sin((v - 0.55) * 42)) + 0.003 * Math.sin(v * 16), zz];
    }), t, P.auMur(m, (x.t0 + x.t1) / 2, z, 0.02));
  }
  // Un cadre : baguette, passe-partout, œuvre.
  function cadre(P, m, t, z, w, h, genre, o) {
    o = o || {}; var lot = P.lotMur(m), e = o.baguette || 0.018, pr = 0.026, bord = o.noir ? P.mat("metalpeint", "#1E1D1B") : P.bois(), marge = o.marge == null ? Math.min(w, h) * 0.13 : o.marge, M4 = P.auMur(m, t, z, 0.002);
    [-1, 1].forEach(function (s) {
      lot.ajouter(mis(A.pave(e, pr, h, 0.0015), s * (w / 2 - e / 2), pr / 2, 0), bord, M4);
      lot.ajouter(mis(A.pave(w - 2 * e, pr, e, 0.0015), 0, pr / 2, s * (h / 2 - e / 2)), bord, M4);
    });
    if (marge) lot.ajouter(mis(new T.BoxGeometry(w - 2 * e, 0.004, h - 2 * e), 0, 0.012, 0), P.mat("papier", "#F4F1EA"), M4);
    var ow = w - 2 * e - 2 * marge, oh = h - 2 * e - 2 * marge, g = new T.PlaneGeometry(ow, oh); g.rotateX(PI / 2); g.rotateZ(PI); g.translate(0, 0.0148, 0);
    lot.ajouter(g, oeuvre(genre, P.S, ow, oh, P.hs() * 1e6), M4);
    P.prendre(m, t - w / 2 - 0.05, t + w / 2 + 0.05, z - h / 2 - 0.05, z + h / 2 + 0.05);
  }
  var GENRES = ["botanique", "cretes", "champs", "galets"];
  // Une composition centrée en t : un grand format, deux ou trois cadres, selon la place.
  function composition(P, m, t, zc, large, sauf) {
    var i, g0 = Math.floor(P.hs() * 4), noir = P.hs() < 0.4;
    var choix = large > 1.55 ? [[3, 0.46, 0.62, 0.09], [1, 1.15, 0.78, 0], [2, 0.5, 0.68, 0.1]] : large > 0.95 ? [[2, 0.42, 0.56, 0.08], [1, 0.72, 0.9, 0]] : [[1, 0.46, 0.62, 0]];
    if (P.hs() < 0.5) choix.push(choix.shift());
    choix.push([1, 0.5, 0.66, 0], [1, 0.32, 0.42, 0]);
    for (i = 0; i < choix.length; i++) {
      var c = choix[i], W = c[0] * c[1] + (c[0] - 1) * c[3], h = Math.min(c[2], P.H - 0.25 - zc + c[2] / 2);
      if (!P.libreMur(m, t - W / 2, t + W / 2, zc - c[2] / 2, zc + c[2] / 2, sauf)) continue;
      for (var k = 0; k < c[0]; k++) cadre(P, m, t - W / 2 + c[1] / 2 + k * (c[1] + c[3]), zc, c[1], h, c[0] === 1 && c[1] > 1 ? "cretes" : GENRES[(g0 + (c[0] === 3 && k === 1 ? 1 : 0) + (c[0] === 2 ? k : 0)) % 4], { noir: noir });
      return true;
    }
    return false;
  }
  // Le plus long pan de mur libre à hauteur d'œil : [t0, t1], ou rien.
  function panLibre(P, m, z0, z1, mini) {
    var best = null, t = 0.1, pas = 0.05, deb = null;
    for (; t <= m.L - 0.05; t += pas) {
      var ok = P.libreMur(m, t - 0.02, t + 0.02, z0, z1);
      if (ok && deb == null) deb = t; if ((!ok || t + pas > m.L - 0.05) && deb != null) { if (t - deb > (best ? best[1] - best[0] : mini)) best = [deb, t]; deb = null; }
    }
    return best;
  }
  function miroirRond(P, m, t, z, r) {
    var lot = P.lotMur(m), M4 = P.auMur(m, t, z, 0);
    lot.ajouter(mis(new T.TorusGeometry(r, 0.009, 10, 64), 0, 0.016, 0, PI / 2), P.metal(), M4); lot.ajouter(mis(cyl(r, 0.014, 56), 0, 0.008, 0, PI / 2), P.mat("metalpeint", "#3A3835", { cle: "dosmiroir" }), M4);
    var g = new T.CircleGeometry(r - 0.004, 56); g.rotateX(PI / 2); g.rotateZ(PI); g.translate(0, 0.0165, 0); lot.ajouter(g, P.mat("miroir", "#E9ECEC"), M4);
    P.prendre(m, t - r - 0.06, t + r + 0.06, z - r - 0.06, z + r + 0.06);
  }
  function miroirDroit(P, m, t, z, w, h) {
    var lot = P.lotMur(m), M4 = P.auMur(m, t, z, 0), b = P.metal();
    [-1, 1].forEach(function (s) { lot.ajouter(mis(A.pave(0.012, 0.024, h, 0.002), s * (w / 2 - 0.006), 0.012, 0), b, M4); lot.ajouter(mis(A.pave(w - 0.024, 0.024, 0.012, 0.002), 0, 0.012, s * (h / 2 - 0.006)), b, M4); });
    var g = new T.PlaneGeometry(w - 0.02, h - 0.02); g.rotateX(PI / 2); g.rotateZ(PI); g.translate(0, 0.014, 0); lot.ajouter(g, P.mat("miroir", "#E9ECEC"), M4);
    P.prendre(m, t - w / 2 - 0.05, t + w / 2 + 0.05, z - h / 2 - 0.05, z + h / 2 + 0.05);
  }
  function horloge(P, m, t, z, r) {
    var lot = P.lotMur(m), M4 = P.auMur(m, t, z, 0), noir = P.mat("metalpeint", "#1E1D1B"), k;
    lot.ajouter(mis(cyl(r, 0.026, 48), 0, 0.013, 0, PI / 2), P.mat("papier", "#F6F3EC", { cle: "cadran" }), M4);
    lot.ajouter(mis(new T.TorusGeometry(r, 0.009, 10, 56), 0, 0.022, 0, PI / 2), P.bois(), M4);
    for (k = 0; k < 12; k++) { var g = new T.BoxGeometry(k % 3 ? 0.003 : 0.006, 0.002, k % 3 ? 0.014 : 0.026); g.translate(0, 0.0272, r * 0.82); g.rotateY(k * PI / 6); lot.ajouter(g, noir, M4); }
    [[1.0, 0.5, 0.008], [-1.05, 0.74, 0.005]].forEach(function (a) { var g = new T.BoxGeometry(a[2], 0.002, r * a[1]); g.translate(0, 0.029, r * a[1] / 2 - 0.02); g.rotateY(a[0]); lot.ajouter(g, noir, M4); });
    lot.ajouter(mis(cyl(0.009, 0.006, 16), 0, 0.03, 0, PI / 2), noir, M4);
    P.prendre(m, t - r - 0.06, t + r + 0.06, z - r - 0.06, z + r + 0.06);
  }
  // Un tapis : centre et sens en vrai, raccourci tant qu'il touche un mur.
  function tapis(P, c, ang, w, d, genre) {
    var pts = P.murs.map(function (m) { return m.a; }), k, ca = Math.cos(ang), sa = Math.sin(ang);
    function tient() { return [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(function (s) { var x = s[0] * (w / 2 + 0.06), y = s[1] * (d / 2 + 0.06); return dedans(pts, [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca]); }); }
    for (k = 0; k < 9 && !tient(); k++) { w *= 0.93; d *= 0.93; } if (!tient() || Math.min(w, d) < 0.45) return false;
    return nappe(P.M, P.S, P.hs, P.tapis, P.auSol(c, ang, 0), w, d, genre);
  }
  function nappe(M, S, hs, lot, M0, w, d, genre) {
    var e = genre === "bain" ? 0.018 : 0.011, g = Mo.souple(w, d, e, { r: e / 2, pas: 0.3, nr: 2 }), q = g.attributes.position, uv = new Float32Array(q.count * 2), i;
    for (i = 0; i < q.count; i++) { uv[2 * i] = q.getX(i) / w + 0.5; uv[2 * i + 1] = q.getY(i) / d + 0.5; }
    var M4 = M0.clone().multiply(new T.Matrix4().makeTranslation(0, 0, e / 2 + 0.001));
    if (genre === "bain") { lot.ajouter(g, M.matiere("laine", mele(S.accent, [0.93, 0.91, 0.87], 0.55)), M4); return true; }
    if (genre === "coco") { lot.ajouter(g, M.matiere("paillasson", "#9C7B50"), M4); return true; }
    g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    lot.ajouter(g, tissage(genre, S, w, d, hs() * 1e6), M4);
    if (genre !== "cadre") {   // les franges, aux deux bouts
      var fr = M.matiere("papier", "#E4DCCB", { cle: "frange" });
      for (i = 0; i < d / 0.022; i++) [-1, 1].forEach(function (s) {
        var b = new T.BoxGeometry(0.045, 0.0055, 0.003); b.rotateZ((hs() - 0.5) * 0.35); b.translate(s * (w / 2 + 0.02), -d / 2 + 0.011 + i * 0.022, -0.003); lot.ajouter(b, fr, M4);
      });
    }
    return true;
  }
  // Le tapis posé à la main dans le plan (modeles.js) : le même tissage.
  function tisser(K, w, d) { nappe(K.M, K.S, K.h, K.sol, new T.Matrix4(), w, d, K.h() < 0.65 ? "losanges" : "cadre"); }
  // Des branches d'eucalyptus dans un vase de grès.
  function bouquet(P, lot, M4, H, couleur) {
    var hs = P.hs, hv = H * 0.42, R = hv * 0.34, i, j, feu = P.mat("feuille", "#74866C", { cle: "eucalyptus" }), tige = P.mat("mat", "#6B5B45", { cle: "tige-sec" });
    lot.ajouter(Mo.tour(Mo.profil([[0.001, 0], [R * 0.6, 0.001], [R * 0.95, hv * 0.22], [R, hv * 0.45], [R * 0.62, hv * 0.8], [R * 0.42, hv * 0.95], [R * 0.47, hv], [R * 0.36, hv * 0.97], [R * 0.34, hv * 0.8]], 30), 32), P.mat("gres", couleur || "#DDD3C2"), M4);
    for (i = 0; i < 7; i++) {
      var a = i * 2.4 + hs(), e = (0.16 + hs() * 0.24) * H, zt = H * (0.78 + hs() * 0.24), c = [[0, 0, hv * 0.7], [Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, hv], [Math.cos(a) * e * 0.5, Math.sin(a) * e * 0.5, (hv + zt) / 2], [Math.cos(a) * e, Math.sin(a) * e, zt]];
      var cv = new T.CatmullRomCurve3(c.map(function (q) { return new T.Vector3(q[0], q[1], q[2]); }));
      lot.ajouter(new T.TubeGeometry(cv, 8, 0.0016, 4, false), tige, M4);
      for (j = 0; j < 13; j++) {
        var q = cv.getPoint(0.34 + 0.66 * j / 12), s = 0.018 + 0.012 * hs() * (1 - j / 18), g = new T.CircleGeometry(s, 7); g.scale(0.78, 1, 1); g.translate(0, s, 0);
        var ps = g.attributes.position; for (var k = 0; k < ps.count; k++) ps.setZ(k, -Math.abs(ps.getX(k)) * 0.35);
        g.rotateX(0.5 + hs() * 0.8); g.rotateZ(a + (j % 2 ? 1.3 : -1.3) + (hs() - 0.5)); g.computeVertexNormals(); lot.ajouter(mis(g, q.x, q.y, q.z), feu, M4);
      }
    }
  }
  function bol(lot, mat, M4, r, h) { lot.ajouter(Mo.tour(Mo.profil([[0.001, 0.002], [r * 0.42, 0], [r * 0.72, h * 0.3], [r, h], [r - 0.006, h], [r * 0.68, h * 0.34], [r * 0.35, h * 0.13], [0.001, h * 0.12]], 30), 40), mat, M4); }
  function fruits(P, lot, M4, r, h) {
    var citron = P.mat("gres", "#D9B23A", { cle: "citron" }), pomme = P.mat("gres", "#9E4B34", { cle: "pomme" }), q = P.mat("mat", "#4B3A28", { cle: "queue" }), i;
    for (i = 0; i < 6; i++) {
      var a = i * 1.257, k = i < 5, x = k ? Math.cos(a) * r * 0.5 : 0, y = k ? Math.sin(a) * r * 0.5 : 0, z = k ? h * 0.55 : h * 0.98, g;
      if (i % 2) { g = Mo.tour(Mo.profil([[0.001, -0.045], [0.009, -0.039], [0.026, -0.022], [0.031, 0], [0.025, 0.023], [0.009, 0.039], [0.005, 0.045], [0.001, 0.046]], 22), 20); g.rotateX(1.2 + P.hs()); g.rotateZ(a); lot.ajouter(mis(g, x, y, z + 0.018), citron, M4); }
      else { g = Mo.tour(Mo.profil([[0.001, -0.026], [0.016, -0.031], [0.034, -0.012], [0.037, 0.008], [0.026, 0.027], [0.01, 0.027], [0.001, 0.018]], 24), 24); lot.ajouter(mis(g, x, y, z + 0.02), pomme, M4); lot.ajouter(mis(cyl(0.0014, 0.022, 6), x, y, z + 0.046, 0.25), q, M4); }
    }
  }
  function flacon(P, lot, M4, r, h, mat, pompe) {   // un flacon à épaulement, bouchon ou pompe
    lot.ajouter(Mo.tour([[0.001, 0], [r * 0.92, 0], [r, 0.004], [r, h * 0.66], [r * 0.86, h * 0.74], [r * 0.4, h * 0.8], [r * 0.38, h * 0.88], [0.001, h * 0.88]], 28), mat, M4);
    var n = P.mat("plastique", "#22211F", { cle: "bouchon" }); lot.ajouter(mis(cyl(r * 0.44, h * 0.1, 18), 0, 0, h * 0.9), n, M4);
    if (pompe) { lot.ajouter(mis(cyl(0.0035, h * 0.16, 10), 0, 0, h * 1.02), n, M4); lot.ajouter(mis(A.pave(0.042, 0.012, 0.009, 0.003), 0.012, 0, h * 1.1), n, M4); }
  }
  // Une serviette pliée sur sa barre : elle tombe devant et derrière.
  function serviette(P, lot, M4, w, av, ar, couleur) {
    var f = P.hs() * 6, r = 0.016;
    [0, 0.007].forEach(function (ep, s) {
      var g = grille(14, 26, function (u, v) {
        var L = ar + PI * r + av, q = v * L, y, z, rr = r + ep; if (q < ar) { y = -rr; z = -(ar - q); } else if (q < ar + PI * r) { var a = (q - ar) / r; y = -Math.cos(a) * rr; z = Math.sin(a) * rr; } else { y = rr; z = -(q - ar - PI * r); }
        var b = clamp(-z / av, 0, 1); return [(s ? -1 : 1) * w * (u - 0.5), y + 0.006 * b * Math.sin(u * 9 + f) * Math.sign(y || 1) + (y > 0 ? 0.004 * b : 0), z];
      });
      if (s) lot.ajouter(g, P.mat("rideau", couleur, { cle: "eponge" }), M4); else g.dispose();
    });
  }
  function porteServiette(P, m, t, z, w) {
    var lot = P.lotMur(m), me = P.metal(), M4 = P.auMur(m, t, z, 0);
    lot.ajouter(mis(new T.CylinderGeometry(0.008, 0.008, w, 12), 0, 0.07, 0, 0, 0, PI / 2), me, M4);
    [-1, 1].forEach(function (s) { lot.ajouter(mis(cyl(0.006, 0.07, 10), s * (w / 2 - 0.02), 0.035, 0, PI / 2), me, M4); lot.ajouter(mis(cyl(0.018, 0.006, 18), s * (w / 2 - 0.02), 0.003, 0, PI / 2), me, M4); });
    serviette(P, lot, P.auMur(m, t - 0.02, z, 0.07), w * 0.62, 0.52, 0.42, mele(P.S.accent, [0.93, 0.91, 0.86], 0.35));
    P.prendre(m, t - w / 2 - 0.04, t + w / 2 + 0.04, z - 0.6, z + 0.08);
  }
  // Un panier tressé, avec une couverture ou du linge qui dépasse.
  function panier(P, q, r, h, couleur) {
    var lot = P.sol, M4 = P.auSol(q, P.hs() * 6), j = P.mat("osier", "#B08F5E"), i;
    lot.ajouter(Mo.tour(Mo.profil([[0.001, 0.004], [r * 0.8, 0], [r * 0.97, h * 0.3], [r, h * 0.62], [r * 0.9, h], [r * 0.87, h], [r * 0.95, h * 0.6], [r * 0.9, h * 0.3]], 26), 40), j, M4);
    [-1, 1].forEach(function (s) { lot.ajouter(tube([[s * r * 0.9, -0.05, h - 0.03], [s * r * 1.02, -0.045, h + 0.045], [s * r * 1.05, 0, h + 0.07], [s * r * 1.02, 0.045, h + 0.045], [s * r * 0.9, 0.05, h - 0.03]], 0.008, 18, 7), j, M4); });
    var n = P.mat("laine", couleur || mele(P.S.accent, [0.93, 0.9, 0.84], 0.4));
    for (i = 0; i < 3; i++) lot.ajouter(mis(Mo.souple(r * (1.25 - i * 0.16), r * 0.78, 0.07, { r: 0.034, nr: 3, pas: 0.05, bombe: { haut: 0.014 }, bruit: 0.006, graine: P.hs() * 1e6 }), (i - 1) * r * 0.16, (i - 1) * r * 0.3, h * 0.84 + i * 0.022, 0.12 * (i - 1), 0.1, i * 0.7), n, M4);
    P.occuper(q, r);
  }
  // Une suspension : cordon, rosace, abat-jour selon le style.
  function suspension(P, q, chute, r) {
    abatJour(P.M, P.S, P.style, P.plaf, P.auSol(q, 0, 0), r, P.H - chute, P.H);
  }
  function abatJour(M, S, st, lot, M4, r, z, zp) {   // z : le bas de l'abat-jour ; zp : le plafond
    var noir = M.matiere("metalpeint", "#1E1D1B"), chute = zp - z, P = { mat: function (f, c, o) { return M.matiere(f, c, o); } };
    lot.ajouter(mis(cyl(0.05, 0.022, 28), 0, 0, zp - 0.011), noir, M4);
    lot.ajouter(mis(cyl(0.0022, chute - r * 0.9, 6), 0, 0, zp - (chute - r * 0.9) / 2), noir, M4);
    if (/industriel|moderne/.test(st)) {
      lot.ajouter(Mo.tour(Mo.profil([[r, z], [r * 0.97, z + r * 0.16], [r * 0.7, z + r * 0.62], [r * 0.26, z + r * 0.86], [r * 0.14, z + r * 1.02], [0.012, z + r * 1.06]], 28), 48), P.mat("abatmetal", "#2C2E2F"), M4);
    } else if (/contemporain|minimaliste/.test(st)) {
      lot.ajouter(mis(new T.SphereGeometry(r * 0.78, 36, 24), 0, 0, z + r * 0.55), P.mat("lampe", "#FFF3DC", { lueur: 0.5, cle: "opaline" }), M4);
    } else {   // tressé
      lot.ajouter(Mo.tour(Mo.profil([[r * 0.97, z], [r, z + r * 0.12], [r * 0.9, z + r * 0.5], [r * 0.58, z + r * 0.88], [r * 0.2, z + r * 1.02], [0.02, z + r * 1.03]], 28), 48), P.mat("osier", "#C09E6B"), M4);
      lot.ajouter(mis(new T.TorusGeometry(r * 0.97, 0.007, 8, 48), 0, 0, z), P.mat("osier", "#A07E4E", { cle: "ourlet" }), M4);
    }
    if (!/contemporain|minimaliste/.test(st)) lot.ajouter(mis(new T.SphereGeometry(0.045, 20, 14), 0, 0, z + r * 0.42), P.mat("lampe", "#FFE9C4", { lueur: 0.9 }), M4);
  }
  // Un livre couché, une pile.
  function livres(P, lot, M4, n) {
    var tons = [mele(P.S.accent, [0.4, 0.4, 0.38], 0.4), [0.82, 0.76, 0.65], [0.32, 0.34, 0.36], [0.70, 0.45, 0.33]], z = 0, i;
    for (i = 0; i < n; i++) {
      var l = 0.25 - i * 0.025, p = 0.185 - i * 0.016, e = 0.021 + P.hs() * 0.011, c = P.mat("papier", tons[(i + Math.floor(P.hs() * 2)) % 4]), R = M4.clone().multiply(new T.Matrix4().makeRotationZ((P.hs() - 0.5) * 0.4)).multiply(new T.Matrix4().makeTranslation(0, 0, z));
      lot.ajouter(mis(A.pave(l, p, 0.003, 0.001), 0, 0, 0.0015), c, R); lot.ajouter(mis(A.pave(l, p, 0.003, 0.001), 0, 0, e - 0.0015), c, R); lot.ajouter(mis(A.pave(0.003, p, e, 0.001), -l / 2 + 0.0015, 0, e / 2), c, R);
      lot.ajouter(mis(new T.BoxGeometry(l - 0.008, p - 0.008, e - 0.005), 0.002, 0, e / 2), P.mat("papier", "#EDE6D6", { cle: "pages" }), R); z += e;
    }
    return z;
  }
  function bougie(P, lot, M4, r, h) {
    lot.ajouter(Mo.tour([[0.001, 0], [r, 0], [r, h], [r * 0.9, h], [r * 0.86, h - 0.006], [0.001, h - 0.009]], 26), P.mat("papier", "#F2ECDD", { cle: "cire" }), M4);
    lot.ajouter(mis(cyl(0.0011, 0.014, 5), 0, 0, h), P.mat("mat", "#2A2622", { cle: "meche" }), M4);
  }

  // ------------------------------------------------------------ pièce par pièce
  function surUnPlan(P, b, hz) {   // plan de travail : planches, pot à ustensiles, huile, herbes
    var lot = P.sol, w = b.w, y = -b.d / 2, x = -w / 2, hs = P.hs;
    return { planches: function (x) {
      [[0.27, 0.4, -0.05, P.bois()], [0.2, 0.32, 0.08, P.mat("noyer", "#7A5636")]].forEach(function (q, k) {
        var f = new T.Shape(), a = q[0] / 2, h = q[1], r = 0.035; f.moveTo(-a + r, 0); f.lineTo(a - r, 0); f.quadraticCurveTo(a, 0, a, r); f.lineTo(a, h - r); f.quadraticCurveTo(a, h, a - r, h); f.lineTo(-a + r, h); f.quadraticCurveTo(-a, h, -a, h - r); f.lineTo(-a, r); f.quadraticCurveTo(-a, 0, -a + r, 0);
        var t = new T.Path(); t.absarc(a - 0.045, h - 0.045, 0.012, 0, 6.2832, true); f.holes.push(t);
        var g = new T.ExtrudeGeometry(f, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1, curveSegments: 8 }); g.rotateX(PI / 2); g.translate(0, 0.008, 0); g.rotateX(0.16);
        lot.ajouter(g, q[3], P.surMeuble(b, x + q[2], y + 0.085 + k * 0.03, hz + 0.002));
      });
    }, pot: function (x) {
      var M4 = P.surMeuble(b, x, y + 0.14, hz); lot.ajouter(Mo.tour(Mo.profil([[0.001, 0.001], [0.05, 0], [0.056, 0.02], [0.056, 0.12], [0.053, 0.15], [0.048, 0.15], [0.05, 0.11], [0.048, 0.02]], 26), 32), P.mat("gres", "#E2DACB", { cle: "pot" }), M4);
      for (var i = 0; i < 5; i++) { var a = i * 1.26 + hs(), c = Math.cos(a) * 0.03, s = Math.sin(a) * 0.03, h = 0.27 + hs() * 0.05, m = i === 2 ? P.mat("inox", "#C9CCCE") : P.mat("chene", i % 2 ? "#B98E5E" : "#A87C4E");
        lot.ajouter(tube([[c * 0.3, s * 0.3, 0.02], [c, s, 0.15], [c * 1.9, s * 1.9, h - 0.05]], 0.0048, 8, 7), m, M4);
        var g = new T.SphereGeometry(1, 14, 10); g.scale(0.024, 0.007, 0.036); g.rotateZ(a + 1.2); lot.ajouter(mis(g, c * 2.05, s * 2.05, h - 0.02), m, M4); }
    }, huile: function (x) {
      flacon(P, lot, P.surMeuble(b, x, y + 0.11, hz), 0.032, 0.27, P.mat("ceramique", "#4C5A2E", { cle: "huile" })); flacon(P, lot, P.surMeuble(b, x + 0.085, y + 0.12, hz), 0.027, 0.22, P.mat("ceramique", "#7A3A22", { cle: "vinaigre" }));
    }, herbes: function (x) { P.modele("plante_pot", P.surMeuble(b, x, y + 0.15, hz), 0.27, hs() * 6); },
    fruits: function (x, yy) { var M4 = P.surMeuble(b, x, yy == null ? 0.02 : yy, hz); bol(lot, P.mat("noyer", "#8A6340"), M4, 0.14, 0.075); fruits(P, lot, M4, 0.14, 0.075); },
    bouilloire: function (x) {
      var M4 = P.surMeuble(b, x, y + 0.2, hz), m = P.mat("gres", mele(P.S.accent, [0.93, 0.92, 0.88], 0.35), { cle: "bouilloire" }), n = P.mat("plastique", "#22211F", { cle: "bouchon" });
      lot.ajouter(mis(cyl(0.078, 0.014, 32), 0, 0, 0.007), n, M4);
      lot.ajouter(Mo.tour(Mo.profil([[0.074, 0.015], [0.08, 0.03], [0.078, 0.1], [0.062, 0.17], [0.052, 0.19], [0.045, 0.2], [0.001, 0.208]], 28), 40), m, M4); lot.ajouter(mis(new T.SphereGeometry(0.011, 14, 10), 0, 0, 0.216), n, M4);
      lot.ajouter(tube([[0.066, 0, 0.1], [0.1, 0, 0.13], [0.118, 0, 0.175], [0.132, 0, 0.186]], 0.011, 16, 10), m, M4);
      lot.ajouter(tube([[-0.056, 0, 0.18], [-0.1, 0, 0.19], [-0.122, 0, 0.14], [-0.108, 0, 0.07], [-0.078, 0, 0.05]], 0.009, 20, 8), n, M4);
    } };
  }
  function cuisine(P) {
    var plans = P.meubles.filter(function (b) { return /^(bas60|bas120|lv)$/.test(b.type); }).concat(P.eqs.filter(function (b) { return /^(evier|plan-travail)$/.test(b.type); })), faits = {};
    plans.forEach(function (b) { b.zp = b.eq ? 0.9 : b.type === "lv" ? null : b.h; });
    // la crédence : du plan de travail aux meubles hauts, sous les fenêtres
    P.murs.forEach(function (m) {
      var c = plans.filter(function (b) { return b.mur === m; }); if (!c.length) return;
      var t0 = Math.min.apply(0, c.map(function (b) { return b.t - b.w / 2; })), t1 = Math.max.apply(0, c.map(function (b) { return b.t + b.w / 2; })), lot = P.lotMur(m), coupes = [t0, t1];
      t0 = Math.max(0.004, t0); t1 = Math.min(m.L - 0.004, t1); m.ouv.forEach(function (x) { coupes.push(x.t0 - 0.07, x.t1 + 0.07); });
      coupes = coupes.map(function (t) { return clamp(t, t0, t1); }).sort(function (a, b) { return a - b; });
      var mat = P.mat("zellige", mele(P.S.accent, [0.95, 0.94, 0.9], 0.55));
      for (var k = 0; k + 1 < coupes.length; k++) {
        var a = coupes[k], b = coupes[k + 1], haut = 1.45; if (b - a < 0.03) continue;
        m.ouv.forEach(function (x) { if (x.t0 - 0.07 < (a + b) / 2 && x.t1 + 0.07 > (a + b) / 2) haut = Math.min(haut, x.z0 - 0.05); });
        m.pris.forEach(function (q) { if (q.b && /colonne|frigo/.test(q.b.type) && q.t0 < (a + b) / 2 && q.t1 > (a + b) / 2) haut = 0; });
        if (haut > 0.96) lot.ajouter(mis(new T.BoxGeometry(b - a, 0.008, haut - 0.9), 0, 0.004, (haut + 0.9) / 2), mat, P.auMur(m, (a + b) / 2, 0, 0));
      }
    });
    var ordre = ["planches", "pot", "fruits", "bouilloire", "huile", "herbes"], k = Math.floor(P.hs() * 2), plaque = P.meuble(/^plaque$/);
    plans.sort(function (a, b) { return b.w - a.w; }).forEach(function (b) {
      if (b.zp == null) return;
      var o = surUnPlan(P, b, b.zp), xs = b.type === "evier" ? [b.w / 2 - 0.17] : b.w > 1 ? [-b.w / 2 + 0.2, b.w / 2 - 0.2] : [0];
      xs.forEach(function (x) {
        if (k >= ordre.length) return; var q = P.surMeuble(b, x, 0, 0), px = q.elements[12], py = q.elements[13];
        if (plaque && Math.hypot(px - plaque.c[0], py - plaque.c[1]) < 0.48) return;
        o[ordre[k++]](x);
      });
    });
    var il = P.meuble(/^ilot$/); if (il) { var o = surUnPlan(P, il, il.h); o.fruits(-il.w * 0.22, 0.05); }
  }
  function table(P) {
    var b = P.meuble(/^table4$/); if (!b) return; var M4 = P.surMeuble(b, 0, 0, b.h);
    var lot = P.sol; lot.ajouter(mis(cyl(0.17, 0.014, 48), 0, 0, 0.007), P.mat("noyer", "#8A6340"), M4);
    bouquet(P, lot, P.surMeuble(b, -0.045, 0.02, b.h + 0.014), 0.46);
    bougie(P, lot, P.surMeuble(b, 0.08, 0.05, b.h + 0.014), 0.026, 0.085); bougie(P, lot, P.surMeuble(b, 0.075, -0.045, b.h + 0.014), 0.026, 0.055);
  }
  function plantes(P, n, grand) {
    var c = P.angles(grand ? 0.3 : 0.2), i;
    for (i = 0; i < Math.min(n, c.length); i++) {
      var g = grand && i === 0; P.modele(g ? "arbuste" : "plante_pot", P.auSol(c[i].q, 0, g ? 0 : 0.34), g ? clamp(P.H * 0.68, 1.3, 1.8) : 0.52, P.hs() * 6);
      if (!g) {   // un support de bois sous la petite plante
        var M4 = P.auSol(c[i].q, 0.4), L = P.sol, bo = P.bois(); L.ajouter(mis(cyl(0.15, 0.022, 32), 0, 0, 0.33), bo, M4);
        for (var k = 0; k < 3; k++) { var a = k * 2.094; L.ajouter(mis(Mo.pied(0.325, 0.013, 0.009, Math.cos(a) * 0.05, Math.sin(a) * 0.05), Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0), bo, M4); }
      }
      P.occuper(c[i].q, grand ? 0.3 : 0.2);
    }
    return Math.min(n, c.length);
  }
  function surMur(P, z0, z1, mini) {   // le plus beau mur libre (le plus long pan), pour un cadre, une horloge…
    var best = null; P.murs.forEach(function (m) { if (m.ouvert) return; var q = panLibre(P, m, z0, z1, mini); if (q && (!best || q[1] - q[0] > best.q[1] - best.q[0])) best = { m: m, q: q }; });
    return best;
  }
  function auDessus(P, b, zc) { return b && b.mur ? composition(P, b.mur, b.t, zc, b.w, b) : false; }
  var DANS = {
    sejour: function (P) {
      var can = P.meuble(/^canape/), tb = P.meuble(/^tablebasse/), tv = P.meuble(/^meubletv/);
      if (!P.meubles.some(function (b) { return b.type === "tapis"; }) && (can || tb)) {
        var b = can || tb, c = tb ? tb.c : [can.c[0] + can.av[0] * 1.15, can.c[1] + can.av[1] * 1.15], k = can && tb ? 0.12 : 0;
        tapis(P, [c[0] - b.av[0] * k, c[1] - b.av[1] * k], Math.atan2(b.av[1], b.av[0]) - PI / 2, 2.35, 1.65, P.hs() < 0.65 ? "losanges" : "cadre");
      }
      auDessus(P, can, 1.52); table(P); plantes(P, 1, true);
      if (can) { var s, t, q; for (s = 0; s < 2; s++) { t = (s ? 1 : -1) * (can.w / 2 + 0.25); q = P.surMeuble(can, t, -can.d / 2 + 0.3, 0); q = [q.elements[12], q.elements[13]]; if (P.libreSol(q, 0.19)) { panier(P, q, 0.19, 0.3); break; } } }
      var m = surMur(P, 1.1, 1.95, 0.7); if (m) composition(P, m.m, (m.q[0] + m.q[1]) / 2, 1.52, Math.min(m.q[1] - m.q[0], 1.9));
      var bb = P.meuble(/^(commode|buffet|meublebas)/); if (bb) surCommode(P, bb);
    },
    chambre: function (P) {
      var lit = P.meuble(/^lit/), co = P.meuble(/^commode/);
      if (lit) {
        tapis(P, [lit.c[0] + lit.av[0] * lit.d * 0.26, lit.c[1] + lit.av[1] * lit.d * 0.26], Math.atan2(lit.av[1], lit.av[0]) - PI / 2, lit.w + 1.05, 1.5, P.hs() < 0.5 ? "cadre" : "losanges");
        auDessus(P, lit, 1.58);
      }
      if (co) surCommode(P, co); plantes(P, 1, P.aire > 11);
      var m = surMur(P, 1.1, 1.95, 0.6); if (m) composition(P, m.m, (m.q[0] + m.q[1]) / 2, 1.5, Math.min(m.q[1] - m.q[0], 1.2));
    },
    bureau: function (P) {
      var b = P.meuble(/^bureau/);
      if (b) {
        tapis(P, [b.c[0] + b.av[0] * 0.55, b.c[1] + b.av[1] * 0.55], Math.atan2(b.av[1], b.av[0]) - PI / 2, 1.9, 1.35, "rayures"); auDessus(P, b, 1.5);
        livres(P, P.sol, P.surMeuble(b, b.w / 2 - 0.2, -b.d / 2 + 0.17, b.h), 3);
        var M4 = P.surMeuble(b, b.w / 2 - 0.2, 0.1, b.h); P.sol.ajouter(Mo.tour([[0.001, 0], [0.036, 0], [0.039, 0.004], [0.039, 0.095], [0.035, 0.095], [0.035, 0.008], [0.001, 0.008]], 28), P.mat("gres", "#DDD3C2", { cle: "tasse" }), M4);
        for (var i = 0; i < 5; i++) { var a = i * 1.3; P.sol.ajouter(tube([[Math.cos(a) * 0.01, Math.sin(a) * 0.01, 0.01], [Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.17 + 0.01 * i]], 0.0035, 2, 6), P.mat("mat", ["#C4A15A", "#3C4A52", "#9A4B36", "#55604A", "#2B2A28"][i], { cle: "crayons" + i }), M4); }
      }
      plantes(P, 1, false); var m = surMur(P, 1.1, 1.95, 0.6); if (m) composition(P, m.m, (m.q[0] + m.q[1]) / 2, 1.5, Math.min(m.q[1] - m.q[0], 1.2));
    },
    cuisine: function (P) {
      cuisine(P); table(P);
      var m = surMur(P, 1.5, 2.0, 0.5); if (m) horloge(P, m.m, (m.q[0] + m.q[1]) / 2, 1.78, 0.15);
      plantes(P, 1, false);
    },
    sdb: function (P) {
      var la = P.eq("lavabo") || P.eq("evier"), lot, m;
      // le carrelage mural autour de la douche et de la baignoire
      P.eqs.forEach(function (b) {
        if (!/^(douche|baignoire)$/.test(b.type)) return;
        P.murs.forEach(function (m) {
          m.pris.forEach(function (q) {
            if (q.b !== b || m.ouvert) return; var t0 = Math.max(0.003, q.t0 - 0.02), t1 = Math.min(m.L - 0.003, q.t1 + 0.02), h = Math.min(P.H - 0.01, 2.1), za = b.type === "douche" ? 0.04 : 0.5, cs = [t0, t1];
            m.ouv.forEach(function (x) { cs.push(clamp(x.t0 - 0.06, t0, t1), clamp(x.t1 + 0.06, t0, t1)); }); cs.sort(function (a, c) { return a - c; });
            for (var k = 0; k + 1 < cs.length; k++) { var a = cs[k], c = cs[k + 1], mi = (a + c) / 2, hh = h; if (c - a < 0.03) continue; m.ouv.forEach(function (x) { if (mi > x.t0 - 0.06 && mi < x.t1 + 0.06) hh = Math.min(hh, x.z0 - 0.05); });
              if (hh > za + 0.05) P.lotMur(m).ajouter(mis(new T.BoxGeometry(c - a, 0.01, hh - za), 0, 0.005, (hh + za) / 2), P.mat("zellige", mele(P.S.accent, [0.95, 0.94, 0.9], 0.5)), P.auMur(m, mi, 0, 0)); }
          });
        });
      });
      if (la) {
        lot = P.sol; var r = clamp(la.w / 2 + 0.02, 0.24, 0.34), fl = P.surMeuble(la, la.w / 2 - 0.07, -la.d / 2 + 0.07, la.type === "evier" ? 0.9 : 0.85);
        if (la.mur && P.libreMur(la.mur, la.t - r, la.t + r, 1.52 - r, 1.52 + r, la)) miroirRond(P, la.mur, la.t, 1.52, r);
        flacon(P, lot, fl, 0.03, 0.15, P.mat("ceramique", "#5A3A1E", { cle: "ambre" }), true);
        var v = P.surMeuble(la, -la.w / 2 + 0.07, -la.d / 2 + 0.07, la.type === "evier" ? 0.9 : 0.85); lot.ajouter(Mo.tour([[0.001, 0], [0.032, 0], [0.034, 0.004], [0.036, 0.1], [0.033, 0.1], [0.031, 0.008], [0.001, 0.008]], 26), P.mat("gres", "#E6DFD1", { cle: "gobelet" }), v);
        [0, 1].forEach(function (i) { lot.ajouter(tube([[0.012 * (i ? 1 : -1), 0, 0.01], [(i ? 0.03 : -0.03), 0.006, 0.17]], 0.003, 2, 6), P.mat("plastique", i ? "#8FA79A" : "#D9CBB0", { cle: "brosse" + i }), v); });
        tapis(P, [la.c[0] + la.av[0] * (la.d / 2 + 0.36), la.c[1] + la.av[1] * (la.d / 2 + 0.36)], Math.atan2(la.av[1], la.av[0]) - PI / 2, 0.8, 0.5, "bain");
      }
      m = surMur(P, 0.75, 1.4, 0.62); if (m) porteServiette(P, m.m, (m.q[0] + m.q[1]) / 2, 1.3, 0.55);
      var c = P.angles(0.2); if (c.length) panier(P, c[c.length - 1].q, 0.2, 0.42, "#EDE8DC");
      P.fenetres(function (w, x) { if (x.z0 > 0.5) P.modele("plante_grasse", P.auMur(w, x.t0 + 0.16, x.z0 + 0.01, -0.02), 0.13, 1); });
      if (P.eq("wc")) DANS.wc(P);
    },
    wc: function (P) {
      var w = P.eq("wc"); if (!w) return; var lot = P.sol;
      flacon(P, lot, P.surMeuble(w, 0.12, -w.d / 2 + 0.085, 0.8), 0.022, 0.12, P.mat("ceramique", "#5A3A1E", { cle: "ambre" }));
      P.modele("plante_grasse", P.surMeuble(w, -0.1, -w.d / 2 + 0.085, 0.8), 0.12, 2);
      if (w.mur) composition(P, w.mur, w.t, 1.5, 0.6, w);
      // le rouleau : sur le mur de côté le plus proche
      var best = null; P.murs.forEach(function (m) { if (m === w.mur || m.ouvert) return; var e = (w.c[0] - m.a[0]) * m.n[0] + (w.c[1] - m.a[1]) * m.n[1], t = (w.c[0] + w.av[0] * 0.28 - m.a[0]) * m.u[0] + (w.c[1] + w.av[1] * 0.28 - m.a[1]) * m.u[1]; if (e > 0.15 && e < 0.85 && P.libreMur(m, t - 0.1, t + 0.1, 0.58, 0.85) && (!best || e < best.e)) best = { m: m, t: t, e: e }; });
      if (best) {
        var M4 = P.auMur(best.m, best.t, 0.72, 0), L = P.lotMur(best.m), me = P.metal();
        L.ajouter(mis(cyl(0.022, 0.006, 20), -0.07, 0.003, 0.02, PI / 2), me, M4); L.ajouter(tube([[-0.07, 0.004, 0.02], [-0.07, 0.06, 0.02], [-0.064, 0.068, 0.018], [0.07, 0.068, 0.016]], 0.005, 24, 8), me, M4);
        var ro = Mo.tour([[0.02, -0.048], [0.054, -0.048], [0.056, -0.044], [0.056, 0.044], [0.054, 0.048], [0.02, 0.048], [0.02, -0.048]], 36); ro.rotateY(PI / 2); L.ajouter(mis(ro, 0.005, 0.068, 0.0), P.mat("papier", "#F7F5F0", { cle: "rouleau" }), M4);
        L.ajouter(mis(A.pave(0.094, 0.0015, 0.1, 0.0005), 0.005, 0.1235, -0.05), P.mat("papier", "#F7F5F0", { cle: "rouleau" }), M4);
      }
      // la balayette
      var c = P.surMeuble(w, 0.28, -w.d / 2 + 0.12, 0), q = [c.elements[12], c.elements[13]];
      if (P.libreSol(q, 0.06, w)) { var M5 = P.auSol(q, 0); lot.ajouter(Mo.tour([[0.001, 0], [0.045, 0], [0.047, 0.006], [0.043, 0.13], [0.039, 0.13], [0.001, 0.12]], 28), P.mat("gres", "#E6DFD1", { cle: "gobelet" }), M5); lot.ajouter(mis(cyl(0.006, 0.27, 12), 0, 0, 0.25), P.bois(), M5); }
    },
    entree: function (P) {
      var i, m, porte = null, long = P.murs.slice().sort(function (a, b) { return b.L - a.L; })[0];
      // le couloir : un tapis de passage dans le sens de la longueur
      var bo = P.murs.reduce(function (s, m) { return [Math.min(s[0], m.a[0]), Math.min(s[1], m.a[1]), Math.max(s[2], m.a[0]), Math.max(s[3], m.a[1])]; }, [1e9, 1e9, -1e9, -1e9]), cx = (bo[0] + bo[2]) / 2, cy = (bo[1] + bo[3]) / 2;
      if (P.aire > 2.5) tapis(P, [cx, cy], Math.atan2(long.u[1], long.u[0]), clamp(long.L - 0.9, 0.9, 2.6), 0.7, "rayures");
      // les patères : une planche, quatre boutons, un sac, une écharpe, un chapeau
      m = surMur(P, 0.9, 1.85, 0.85);
      if (m) {
        var t = (m.q[0] + m.q[1]) / 2, L = P.lotMur(m.m), M4 = P.auMur(m.m, t, 1.68, 0), b = P.bois(), me = P.metal(); if (m.q[1] - m.q[0] > 1.9) t = m.q[0] + 0.6; M4 = P.auMur(m.m, t, 1.68, 0);
        L.ajouter(mis(A.pave(0.8, 0.02, 0.1, 0.004), 0, 0.01, 0), b, M4);
        for (i = 0; i < 4; i++) { var x = -0.3 + i * 0.2; L.ajouter(mis(cyl(0.008, 0.06, 12), x, 0.05, 0, PI / 2), me, M4); L.ajouter(mis(new T.SphereGeometry(0.016, 16, 12), x, 0.082, 0), me, M4); }
        serviette(P, L, P.auMur(m.m, t + 0.1 * (m.m.n[1] > 0 ? 1 : 1), 1.678, 0.05), 0.17, 0.72, 0.62, mele(P.S.accent, [0.86, 0.8, 0.7], 0.25));
        // le sac de toile
        var sac = Mo.souple(0.34, 0.07, 0.36, { r: 0.03, nr: 3, pas: 0.05, bombe: { avant: 0.018, bas: 0.01 }, bruit: 0.004, graine: 5 }), toile2 = P.mat("rideau", "#D8CDB6", { cle: "sac" }); L.ajouter(mis(sac, -0.3, 0.07, -0.5), toile2, M4);
        [-0.018, 0.018].forEach(function (e) { L.ajouter(tube([[-0.38, 0.07 + e, -0.33], [-0.36, 0.07 + e * 0.6, -0.15], [-0.3, 0.072, -0.008], [-0.24, 0.07 + e * 0.6, -0.15], [-0.22, 0.07 + e, -0.33]], 0.006, 24, 6), toile2, M4); });
        // le chapeau de paille
        var ch = Mo.tour(Mo.profil([[0.19, 0.0], [0.185, 0.006], [0.11, 0.012], [0.092, 0.03], [0.088, 0.085], [0.06, 0.112], [0.001, 0.118]], 30), 44); ch.rotateX(-PI / 2 + 0.12); L.ajouter(mis(ch, 0.3, 0.05, -0.06), P.mat("osier", "#CDAE78", { cle: "chapeau" }), M4);
        P.prendre(m.m, t - 0.5, t + 0.5, 0.8, 1.9);
      }
      m = surMur(P, 1.2, 1.9, 0.6); if (m) { if (m.q[1] - m.q[0] > 1.5) composition(P, m.m, (m.q[0] + m.q[1]) / 2, 1.55, 1.6); else miroirRond(P, m.m, (m.q[0] + m.q[1]) / 2, 1.55, 0.26); }
      // le paillasson devant la porte d'entrée (celle du plus long passage libre : la première porte donnant dehors)
      P.murs.forEach(function (m) { m.ouv.forEach(function (x) { if (!porte && x.type === "porte" && P.dehors && P.dehors(m, x)) porte = { m: m, x: x }; }); });
      if (porte) { var tt = (porte.x.t0 + porte.x.t1) / 2, pm = porte.m; tapis(P, [pm.a[0] + pm.u[0] * tt + pm.n[0] * 0.34, pm.a[1] + pm.u[1] * tt + pm.n[1] * 0.34], Math.atan2(pm.u[1], pm.u[0]), 0.7, 0.42, "coco"); }
    },
    buanderie: function (P) {
      var ll = P.eq("lave-linge");
      if (ll) { flacon(P, P.sol, P.surMeuble(ll, -0.18, -0.15, 0.85), 0.05, 0.27, P.mat("plastique", "#DCE3E0", { cle: "lessive" })); flacon(P, P.sol, P.surMeuble(ll, -0.06, -0.17, 0.85), 0.038, 0.21, P.mat("plastique", mele(P.S.accent, [0.9, 0.9, 0.88], 0.2), { cle: "adoucissant" }));
        for (var i = 0; i < 4; i++) P.sol.ajouter(mis(Mo.souple(0.3, 0.22, 0.042, { r: 0.02, nr: 3, pas: 0.05, bruit: 0.002, graine: i + 3 }), 0.13, 0, 0.021 + i * 0.041), P.mat("laine", i % 2 ? "#ECE6DA" : mele(P.S.accent, [0.93, 0.91, 0.86], 0.45)), P.surMeuble(ll, 0, 0, 0.85)); }
      var c = P.angles(0.22); if (c.length) panier(P, c[0].q, 0.22, 0.45, "#EDE8DC");
    },
    garage: function (P) {   // des cartons fermés, ruban de kraft
      var c = P.angles(0.34)[0]; if (!c) return; var k = P.mat("papier", "#B58F62", { cle: "carton" }), r = P.mat("papier", "#9A7447", { cle: "ruban-carton" });
      [[0, 0, 0, 0.52, 0.38, 0.36, 0.1], [0.02, 0.01, 0.361, 0.42, 0.32, 0.28, -0.12]].forEach(function (b) { var M4 = P.auSol(c.q, b[6], b[2]); P.sol.ajouter(mis(A.pave(b[3], b[4], b[5], 0.003), b[0], b[1], b[5] / 2), k, M4); P.sol.ajouter(mis(new T.BoxGeometry(b[3] + 0.001, 0.05, b[5] * 0.35), b[0], b[1], b[5] * 0.83), r, M4); });
    }
  };
  function surCommode(P, b) {
    var lot = P.sol; bouquet(P, lot, P.surMeuble(b, -b.w / 2 + 0.2, -0.02, b.h), 0.5, "#CFC2AC"); var z = livres(P, lot, P.surMeuble(b, b.w / 2 - 0.22, 0, b.h, 0.2), 2); bougie(P, lot, P.surMeuble(b, b.w / 2 - 0.22, 0, b.h + z), 0.03, 0.07);
    if (b.mur && P.libreMur(b.mur, b.t - 0.31, b.t + 0.31, 1.24, 1.86, b)) miroirRond(P, b.mur, b.t, 1.55, 0.3);
  }
  Piece.prototype.fenetres = function (f) { this.murs.forEach(function (m) { m.ouv.forEach(function (x) { if (/fenetre/.test(x.type)) f(m, x); }); }); };

  function poser(M, l, p, o) {
    var P = new Piece(M, l, p, o), t = p.type, S = P.S; P.aire = window.Logement.surfaceSol(p); P.dehors = o.dehors;
    if (window.Logement.motifDe(p, "murs").cle === "moulures") P.devant = 0.019;
    if (DANS[t]) DANS[t](P);
    // les fenêtres : rideaux dans les pièces à vivre, stores dans les pièces d'eau et la cuisine
    P.fenetres(function (m, x) {
      if (/^(sejour|chambre|bureau)$/.test(t)) rideaux(P, m, x, t === "sejour" ? mele(S.tissu2, [0.93, 0.90, 0.84], 0.6) : mele(S.accent, [0.89, 0.86, 0.80], 0.72));
      else if (/^(cuisine|sdb)$/.test(t) && x.type === "fenetre") store(P, m, x, mele(S.accent, [0.94, 0.92, 0.87], 0.75));
    });
    // la suspension : au-dessus de la table, sinon au milieu, quand rien n'éclaire encore la pièce
    var deja = P.meubles.some(function (b) { return b.plafond; }) || P.eqs.some(function (b) { return b.type === "point-lumineux"; }), ta = P.meuble(/^(table4|ilot)$/);
    if (/^(sejour|chambre|bureau|cuisine|entree)$/.test(t)) {
      if (P.meubles.some(function (b) { return b.type === "suspension"; })) { /* déjà au plan */ }
      else if (ta && P.H > 2.2) suspension(P, ta.c, P.H - 1.5, 0.24);
      else if (!deja && P.H > 2.2 && centre(P.murs.map(function (m) { return m.a; }))) { var c = centre(P.murs.map(function (m) { return m.a; })); if (c) suspension(P, c, Math.min(0.62, P.H - 1.95), t === "entree" ? 0.15 : 0.23); }
    }
    // rien n'éclaire encore la pièce : des plafonniers
    if (!deja && !/^(sejour|chambre|bureau|cuisine|entree|exterieur)$/.test(t) && P.aire > 1.2) lampes(P.murs.map(function (m) { return m.a; })).forEach(function (q) { globe(P, q); });
    P.finir();
  }
  // Un plafonnier : un cerclage noir, un dôme de verre dépoli.
  function globe(P, q) {
    var r = P.aire < 4 ? 0.13 : 0.19, M4 = P.auSol(q, 0, 0);
    P.plaf.ajouter(mis(cyl(r, 0.035, 48), 0, 0, P.H - 0.0175), P.mat("metalpeint", "#1E1D1B"), M4);
    P.plaf.ajouter(Mo.tour(Mo.profil([[0.001, P.H - 0.097], [r * 0.4, P.H - 0.092], [r * 0.72, P.H - 0.075], [r * 0.9, P.H - 0.05], [r * 0.93, P.H - 0.035]], 20), 48), P.mat("lampe", "#FFF3DC", { lueur: 0.5, cle: "opaline" }), M4);
  }
  // Où pendent les lampes d'une pièce : celles du plan, sinon une pour 14 m², réparties loin des murs (en L, chaque branche a la sienne).
  function lampes(pts, deja) {
    if (deja && deja.length) return deja;
    var b = pts.reduce(function (s, q) { return [Math.min(s[0], q[0]), Math.min(s[1], q[1]), Math.max(s[2], q[0]), Math.max(s[3], q[1])]; }, [1e9, 1e9, -1e9, -1e9]), pas = Math.max(0.2, (b[2] - b[0]) / 40, (b[3] - b[1]) / 40), G = [];
    for (var x = b[0] + pas / 2; x < b[2]; x += pas) for (var y = b[1] + pas / 2; y < b[3]; y += pas) if (dedans(pts, [x, y])) G.push([x, y]);
    if (!G.length) return [];
    var n = Math.max(1, Math.min(6, Math.round(G.length * pas * pas / 14))), C = [], i, k;
    for (i = 0; i < n; i++) C.push(G[Math.floor((i + 0.5) * G.length / n)].slice());
    function pres(q, L) { var m = 0; L.forEach(function (c, j) { if (Math.hypot(q[0] - c[0], q[1] - c[1]) < Math.hypot(q[0] - L[m][0], q[1] - L[m][1])) m = j; }); return m; }
    for (k = 0; k < 8; k++) { var S = C.map(function () { return [0, 0, 0]; }); G.forEach(function (q) { var s = S[pres(q, C)]; s[0] += q[0]; s[1] += q[1]; s[2]++; }); C = C.map(function (c, j) { return S[j][2] ? [S[j][0] / S[j][2], S[j][1] / S[j][2]] : c; }); }
    return C.map(function (c) { return dedans(pts, c) ? c : G[pres(c, G)]; });
  }
  function centre(pts) {   // le milieu, s'il est bien dans la pièce
    var c = pts.reduce(function (s, q) { return [s[0] + q[0] / pts.length, s[1] + q[1] / pts.length]; }, [0, 0]); return dedans(pts, c) ? c : null;
  }

  // Le premier regard d'une visite : d'un coin dégagé, vers le fond de la pièce, une fenêtre dans le champ si possible.
  function regard(M, l, p, o) {
    var P = new Piece(M, l, p, { P2: o.P2, z: o.z, H: o.H, groupe: new T.Group(), meubles: o.meubles }), pts = P.murs.map(function (m) { return m.a; }), best = null, fen = [];
    P.murs.forEach(function (m) { m.ouv.forEach(function (x) { if (/fenetre/.test(x.type)) { var t = (x.t0 + x.t1) / 2; fen.push([m.a[0] + m.u[0] * t, m.a[1] + m.u[1] * t]); } }); m.ouv = []; });   // (devant une porte, l'œil a le droit d'être)
    var b = pts.reduce(function (s, q) { return [Math.min(s[0], q[0]), Math.min(s[1], q[1]), Math.max(s[2], q[0]), Math.max(s[3], q[1])]; }, [1e9, 1e9, -1e9, -1e9]);
    function loin(q, d) { var r = 0; for (r = 0.2; r < 9; r += 0.2) if (!dedans(pts, [q[0] + d[0] * r, q[1] + d[1] * r])) break; return r; }
    var hauts = P.boites.filter(function (x) { return x.z + x.h > 1.3; }), bas = P.boites.filter(function (x) { return x.c; });
    for (var x = b[0] + 0.3; x < b[2]; x += 0.25) for (var y = b[1] + 0.3; y < b[3]; y += 0.25) {
      var q = [x, y]; if (!P.libreSol(q, 0.24)) continue;
      for (var k = 0; k < 16; k++) {
        var a = k * PI / 8 + 0.2, d = [Math.cos(a), Math.sin(a)], s = 0, i;
        for (i = -2; i <= 2; i++) { var e = a + i * 0.2; s += Math.min(5, loin(q, [Math.cos(e), Math.sin(e)])) * 0.2; }   // la profondeur de champ
        function vu(c, large) { var v = [c[0] - x, c[1] - y], D = Math.hypot(v[0], v[1]), co = (v[0] * d[0] + v[1] * d[1]) / (D || 1); return co > Math.cos(large) ? D : 0; }
        fen.forEach(function (f) { var D = vu(f, 0.5); if (D > 1) s += 1.1; });
        bas.forEach(function (m) { var D = vu(m.c, 0.5); if (D > 1) s += Math.min(0.5, m.w * m.d * 0.5); });
        hauts.forEach(function (m) { var D = vu(m.c, 0.6); if (D && D < 1.5) s -= 2.5; });
        if (!best || s > best.s) best = { s: s, q: q, d: d };
      }
    }
    return best ? { oeil: [best.q[0], best.q[1], o.z + 1.5], cap: best.d } : null;
  }

  // ------------------------------------------------------------ le relief d'un revêtement (motifs de logement.js)
  function revetir(M, l, p, o) {
    var Lg = window.Logement, mm = Lg.motifDe(p, "murs"), mp = Lg.motifDe(p, "plafond");
    if (!/^(moulures|soubassement)$/.test(mm.cle) && mp.cle !== "poutres") return;
    var P = new Piece(M, l, p, { P2: o.P2, z: o.z, H: o.H, groupe: o.groupe, meubles: [] }), mat = M.matiere(mm.famille, mm.couleur), c = A.rvb ? A.rvb(mm.couleur) : [0.9, 0.9, 0.86];
    // une baguette à bords en pente, sans son dos : 10 triangles, pour un logement entier (ses murs en portent des centaines)
    function simple(x0, x1, z0, z1, ep) {
      var r = ep * 0.45, a = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], b = [[x0 + r, ep, z0 + r], [x1 - r, ep, z0 + r], [x1 - r, ep, z1 - r], [x0 + r, ep, z1 - r]], p = [], i;
      function t(q, s, u) { p.push.apply(p, q.concat(s, u)); }
      for (i = 0; i < 4; i++) { var j = (i + 1) % 4; t(a[i], b[j], a[j]); t(a[i], b[i], b[j]); }
      t(b[0], b[2], b[1]); t(b[0], b[3], b[2]);
      var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
    }
    function baguette(lot, M4, x0, x1, z0, z1, e, ep) { if (A.finesse < 1) { lot.ajouter(simple(x0, x1, z0, z1, ep), mat, M4); return; } lot.ajouter(mis(A.pave(x1 - x0, ep, z1 - z0, Math.min(0.008, e / 3)), (x0 + x1) / 2, ep / 2, (z0 + z1) / 2), mat, M4); }
    P.murs.forEach(function (m) {
      if (m.ouvert || !/^(moulures|soubassement)$/.test(mm.cle)) return;
      var zc = 0.92, lot = P.lotMur(m), cs = [0, m.L], ton = mele(c, mele(P.S.accent || [0.48, 0.57, 0.40], [0.47, 0.47, 0.44], 0.35), 0.6), sombre = M.matiere("murpeint", ton, { cle: "soubassement" });
      m.ouv.forEach(function (x) { cs.push(clamp(x.t0 - 0.075, 0, m.L), clamp(x.t1 + 0.075, 0, m.L)); }); cs.sort(function (a, b) { return a - b; });
      for (var k = 0; k + 1 < cs.length; k++) {
        var a = cs[k], b = cs[k + 1], mi = (a + b) / 2, ou = m.ouv.filter(function (x) { return mi > x.t0 - 0.075 && mi < x.t1 + 0.075; })[0], h = ou ? Math.min(zc, ou.z0 - 0.04) : zc; if (b - a < 0.03 || h < 0.2) continue;
        var M4 = P.auMur(m, mi, 0, 0), L = b - a;
        if (mm.cle === "soubassement") { lot.ajouter(mis(new T.BoxGeometry(L, 0.003, h), 0, 0.0015, h / 2), sombre, M4); if (!ou || h > zc - 0.01) lot.ajouter(mis(A.pave(L, 0.018, 0.045, 0.004), 0, 0.009, h + 0.0225), M.matiere("laque", ton, { cle: "cimaise" }), M4); continue; }
        if (!ou || h > zc - 0.01) baguette(lot, M4, -L / 2, L / 2, h - 0.035, h + 0.025, 0.03, 0.03);
        var n = Math.max(1, Math.round(L / 0.85)), pw = L / n;
        for (var i = 0; i < n; i++) {
          var x0 = -L / 2 + i * pw + 0.075, x1 = -L / 2 + (i + 1) * pw - 0.075; if (x1 - x0 < 0.12) continue;
          [[0.19, h - 0.1], ou ? null : [zc + 0.13, P.H - 0.2]].forEach(function (q) {
            if (!q || q[1] - q[0] < 0.15) return; var e = 0.034;
            baguette(lot, M4, x0, x1, q[0], q[0] + e, e, 0.02); baguette(lot, M4, x0, x1, q[1] - e, q[1], e, 0.02); baguette(lot, M4, x0, x0 + e, q[0] + e, q[1] - e, e, 0.02); baguette(lot, M4, x1 - e, x1, q[0] + e, q[1] - e, e, 0.02);
          });
        }
      }
      if (mm.cle === "moulures") lot.ajouter(mis(A.pave(m.L, 0.045, 0.06, 0.012), 0, 0.0225, P.H - 0.03), mat, P.auMur(m, m.L / 2, 0, 0));
    });
    // les poutres : en travers de la pièce, tous les 60 cm environ
    if (mp.cle === "poutres") {
      var pts = P.murs.map(function (m) { return m.a; }), lg = P.murs.slice().sort(function (a, b) { return b.L - a.L; })[0], u = lg.u, v = [-u[1], u[0]];
      var s = pts.map(function (q) { return q[0] * u[0] + q[1] * u[1]; }), s0 = Math.min.apply(0, s), s1 = Math.max.apply(0, s), n = Math.max(2, Math.round((s1 - s0) / 0.65)), i, j, chene = M.matiere("noyer", "#8C6A48", { cle: "poutre", fil: Math.abs(v[0]) > Math.abs(v[1]) ? 0 : 1 });
      for (i = 0; i < n; i++) {
        var si = s0 + (i + 0.5) * (s1 - s0) / n, R = [];
        for (j = 0; j < pts.length; j++) { var a = pts[j], b = pts[(j + 1) % pts.length], da = a[0] * u[0] + a[1] * u[1] - si, db = b[0] * u[0] + b[1] * u[1] - si; if ((da > 0) !== (db > 0)) { var k = da / (da - db); R.push((a[0] + (b[0] - a[0]) * k) * v[0] + (a[1] + (b[1] - a[1]) * k) * v[1]); } }
        R.sort(function (a, b) { return a - b; });
        for (j = 0; j + 1 < R.length; j += 2) { var L = R[j + 1] - R[j], g = A.pave(L, 0.1, 0.13, 0.008), cv = (R[j] + R[j + 1]) / 2; P.plaf.ajouter(g, chene, new T.Matrix4().makeRotationZ(Math.atan2(v[1], v[0])).setPosition(u[0] * si + v[0] * cv, u[1] * si + v[1] * cv, P.z + P.H - 0.062)); }
      }
    }
    Object.keys(P.lots).forEach(function (i) { var w = P.visMur[i], gm = new T.Group(); if (w) gm.userData = { groupe: true, plan: w.plan, masque: w.masque, rasant: w.rasant }; P.lots[i].mailles(M, {}, gm); P.g.add(gm); });
    P.plaf.mailles(M, { plafond: true }, P.g);
  }

  // ------------------------------------------------------------ des meubles d'exemple pour une pièce vide
  var outils = {
    coinsDe: function (m, avant) { var r = (m.a || 0) * PI / 180, ux = Math.cos(r), uy = Math.sin(r), vx = -uy, vy = ux, d0 = avant ? m.d / 2 : -m.d / 2, d1 = avant ? m.d / 2 + avant : m.d / 2; return [[-m.w / 2, d0], [m.w / 2, d0], [m.w / 2, d1], [-m.w / 2, d1]].map(function (c) { return [m.x + c[0] * ux + c[1] * vx, m.y + c[0] * uy + c[1] * vy]; }); },
    seCoupent: function (a, b) { return [a, b].every(function (q) { for (var j = 0; j < 4; j++) { var p1 = q[j], p2 = q[(j + 1) % 4], nx = p2[1] - p1[1], ny = p1[0] - p2[0], f = function (c) { return c[0] * nx + c[1] * ny; }, pa = a.map(f), pb = b.map(f); if (Math.max.apply(0, pa) <= Math.min.apply(0, pb) + 0.5 || Math.max.apply(0, pb) <= Math.min.apply(0, pa) + 0.5) return false; } return true; }); }
  };
  var vus = {};
  function exemple(l, p) {
    var C = window.CatalogueMeubles, Lg = window.Logement; if (!C || !window.Amenagement || !/^(sejour|chambre|bureau|cuisine|buanderie|entree)$/.test(p.type)) return [];
    var cle = JSON.stringify([p.type, p.coins, p.ouvertures, p.ouverts, p.equipements, Lg.grosOeuvre(l, p)]); if (vus[cle]) return vus[cle];
    function etage(m) { var c = C.CAT[m.type] || {}; return c.plafond || c.sol ? null : [m.z || 0, (m.z || 0) + m.h]; }
    outils.gene = function (m, q) { if (q === m || q.type === "tapis" || m.type === "tapis" || (C.CAT[q.type] || {}).f === "lumiere") return false; var a = etage(m), b = etage(q); return !(!a || !b || a[1] <= b[0] || b[1] <= a[0]) && outils.seCoupent(outils.coinsDe(m), outils.coinsDe(q)); };
    var q = JSON.parse(JSON.stringify(p)); q.meubles = []; q.gros = Lg.grosOeuvre(l, p);
    try { window.Amenagement(Lg, C.CAT, C.FAM, outils).meubler(q, { repas: p.type === "sejour" ? 4 : 0 }, { mode: "remplacer", graine: 1 }); } catch (e) { q.meubles = []; }
    return (vus[cle] = q.meubles);
  }
  A.Habillage = { tisser: tisser, abatJour: abatJour, poser: poser, revetir: revetir, exemple: exemple, regard: regard, lampes: lampes };
})();
