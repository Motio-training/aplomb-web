// Bibliothèque de modèles détaillés du moteur 3D : le mobilier souple (canapé, fauteuil, pouf, coussins) est modelé
// en surfaces bombées et arrondies, à ses cotes ; les plantes sont de vrais modèles glTF (Poly Haven, CC0) rangés
// dans mod/ ; tables, meuble TV, lampadaire, tapis et tableau sont construits pièce par pièce (plateau, piètement,
// façades, abat-jour…), avec leurs matières PBR.
// Repère d'un meuble : mètres, x en largeur (centré), y du dos (−d/2) vers l'avant (+d/2), z vers le haut.
"use strict";
(function () {
  var T = THREE, A = Aplomb3D, Lot = A.Lot, PI = Math.PI;

  function graineur(g) { var s = (Math.abs(Math.round(g || 1)) % 2147483646) + 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lum(c) { return (c[0] + c[1] + c[2]) / 3; }
  function place(g, x, y, z, rx, ry, rz) { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x || 0, y || 0, z || 0); return g; }

  // ------------------------------------------------------------ formes de base
  // Les coupes le long d'un axe : serrées dans l'arrondi des bords, régulières au milieu.
  function coupes(H, r, n, nr) {
    var t = [], i, a = -H + r, b = H - r;
    if (r < 1e-6) { for (i = 0; i <= n; i++) t.push(-H + 2 * H * i / n); return t; }
    for (i = 0; i <= nr; i++) t.push(a - r * Math.tan((nr - i) * PI / (4 * nr)));
    if (b - a > 1e-6) { for (i = 1; i < n; i++) t.push(a + (b - a) * i / n); t.push(b); }
    for (i = 1; i <= nr; i++) t.push(b + r * Math.tan(i * PI / (4 * nr)));
    return t;
  }
  function finir(pos, idx) {
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    var m = T.BufferGeometryUtils.mergeVertices(g, 1e-5); g.dispose();
    m.computeVertexNormals();
    return m;
  }
  // Un volume souple : pavé aux arêtes arrondies (rayon r), dont chaque face peut être bombée
  // (bombe : { haut, bas, avant, arriere, droite, gauche } en mètres), avec de légères irrégularités (bruit).
  function souple(w, d, h, o) {
    o = o || {};
    var X = w / 2, Y = d / 2, Z = h / 2, r = Math.min(o.r != null ? o.r : 0.03, X, Y, Z), nr = o.nr || 3, pas = o.pas || 0.07;
    var B = o.bombe || {}, k = o.galbe || 0.55, br = o.bruit || 0, hs = graineur(o.graine || 7), ph = [], i;
    for (i = 0; i < 8; i++) ph.push(hs() * 6.283);
    function nb(a) { return Math.max(1, Math.round((2 * a - 2 * r) / pas)); }
    var lx = coupes(X, r, nb(X), nr), ly = coupes(Y, r, nb(Y), nr), lz = coupes(Z, r, nb(Z), nr), pos = [], idx = [];
    function forme(x, y, z) {
      var cx = clamp(x, -(X - r), X - r), cy = clamp(y, -(Y - r), Y - r), cz = clamp(z, -(Z - r), Z - r);
      var dx = x - cx, dy = y - cy, dz = z - cz, l = Math.hypot(dx, dy, dz);
      if (l > 1e-9) { x = cx + dx / l * r; y = cy + dy / l * r; z = cz + dz / l * r; }
      var tx = x / X, ty = y / Y, tz = z / Z, gx = Math.max(0, 1 - tx * tx), gy = Math.max(0, 1 - ty * ty), gz = Math.max(0, 1 - tz * tz), ox = 0, oy = 0, oz = 0;
      if (B.haut && tz > 0) oz += B.haut * Math.pow(gx * gy, k) * tz;
      if (B.bas && tz < 0) oz += B.bas * Math.pow(gx * gy, k) * tz;
      if (B.avant && ty > 0) oy += B.avant * Math.pow(gx * gz, k) * ty;
      if (B.arriere && ty < 0) oy += B.arriere * Math.pow(gx * gz, k) * ty;
      if (B.droite && tx > 0) ox += B.droite * Math.pow(gy * gz, k) * tx;
      if (B.gauche && tx < 0) ox += B.gauche * Math.pow(gy * gz, k) * tx;
      if (br) {
        ox += br * Math.sin(y * 17 + ph[0]) * Math.sin(z * 13 + ph[1]);
        oy += br * Math.sin(x * 15 + ph[2]) * Math.sin(z * 12 + ph[3]);
        oz += br * (Math.sin(x * 14 + ph[4]) * Math.sin(y * 16 + ph[5]) + 0.5 * Math.sin(x * 31 + ph[6]) * Math.sin(y * 27 + ph[7]));
      }
      pos.push(x + ox, y + oy, z + oz);
    }
    function face(la, lb, f, inv) {
      var base = pos.length / 3, na = la.length, n2 = lb.length, p, q;
      for (p = 0; p < na; p++) for (q = 0; q < n2; q++) f(la[p], lb[q]);
      for (p = 0; p + 1 < na; p++) for (q = 0; q + 1 < n2; q++) {
        var a = base + p * n2 + q, b = a + n2, c = b + 1, e = a + 1;
        if (inv) idx.push(a, c, b, a, e, c); else idx.push(a, b, c, a, c, e);
      }
    }
    face(lx, ly, function (x, y) { forme(x, y, Z); });
    face(lx, ly, function (x, y) { forme(x, y, -Z); }, true);
    face(ly, lz, function (y, z) { forme(X, y, z); });
    face(ly, lz, function (y, z) { forme(-X, y, z); }, true);
    face(lz, lx, function (z, x) { forme(x, Y, z); });
    face(lz, lx, function (z, x) { forme(x, -Y, z); }, true);
    return finir(pos, idx);
  }
  // Un coussin d'appoint : deux nappes cousues au bord, ventre rebondi, coins en oreilles. À plat, épaisseur selon z.
  function oreiller(w, d, t, o) {
    o = o || {};
    var n = o.n || 16, pos = [], idx = [], hs = graineur(o.graine || 3), p0 = hs() * 6.28, p1 = hs() * 6.28, i, j, s;
    for (s = 0; s < 2; s++) {
      for (i = 0; i <= n; i++) for (j = 0; j <= n; j++) {
        var u = Math.sin((i / n - 0.5) * PI), v = Math.sin((j / n - 0.5) * PI);
        var f = Math.pow((1 - u * u) * (1 - v * v), 0.36) * (1 + 0.07 * Math.sin(u * 3 + p0) * Math.sin(v * 2.6 + p1));
        pos.push(w / 2 * u * (1 - 0.07 * (1 - v * v)), d / 2 * v * (1 - 0.07 * (1 - u * u)), (s ? -1 : 1) * t / 2 * f);
      }
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
        var a = s * (n + 1) * (n + 1) + i * (n + 1) + j, b = a + n + 1, c = b + 1, e = a + 1;
        if (s) idx.push(a, c, b, a, e, c); else idx.push(a, b, c, a, c, e);
      }
    }
    return finir(pos, idx);
  }
  // Une forme tournée (pied, vase, pouf, abat-jour) : profil [[rayon, hauteur], …] de bas en haut, autour de l'axe z.
  function tour(pts, seg) {
    var g = new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(Math.max(p[0], 1e-4), p[1]); }), Math.max(10, Math.round((seg || 36) * (A.finesse || 1))));
    g.rotateX(PI / 2);
    return g;
  }
  // Profil adouci passant par des points (courbe lisse).
  function profil(pts, n) {
    var c = new T.SplineCurve(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }));
    return c.getPoints(Math.max(8, Math.round((n || 28) * (A.finesse || 1)))).map(function (p) { return [p.x, p.y]; });
  }
  // Un pied tourné, effilé vers le bas, qui s'écarte vers l'extérieur (ex, ey : écart au sol).
  function pied(h, r0, r1, ex, ey) {
    var g = new T.CylinderGeometry(r0, r1, h, 14, 1); g.rotateX(PI / 2); g.translate(0, 0, h / 2);
    var P = g.attributes.position;
    for (var i = 0; i < P.count; i++) { var k = 1 - P.getZ(i) / h; P.setXY(i, P.getX(i) + (ex || 0) * k, P.getY(i) + (ey || 0) * k); }
    g.computeVertexNormals();
    return g;
  }

  // ------------------------------------------------------------ le kit d'un meuble : matières du style, lots, hasard
  var DEFAUT = { bois: [0.80, 0.64, 0.45], tissu: [0.74, 0.73, 0.70], tissu2: [0.81, 0.80, 0.77], accent: [0.45, 0.56, 0.52], laque: [0.94, 0.93, 0.90], facade: [0.94, 0.93, 0.90], metal: [0.07, 0.07, 0.07], tapis: [0.90, 0.87, 0.80], tapisbord: [0.62, 0.58, 0.50] };
  function Kit(M, o) {
    this.M = M; this.o = o || {};
    this.S = (window.Mobilier && window.Mobilier.STYLES && window.Mobilier.STYLES[this.o.style]) || DEFAUT;
    this.h = graineur(this.o.graine || 11);
    this.lot = new Lot(); this.deco = new Lot(); this.sol = new Lot(); this.groupe = new T.Group();
  }
  Kit.prototype.bois = function (fil) { var c = this.S.bois; return this.M.matiere(lum(c) > 0.42 ? "chene" : "noyer", c, { fil: fil == null ? 0 : fil }); };
  Kit.prototype.tissu = function (nom, famille) { return this.M.matiere(famille || "tissu", (nom === "tissu" && this.o.couleur) || this.S[nom] || DEFAUT[nom]); };
  Kit.prototype.metal = function () { var c = this.S.metal; return this.S.laiton ? this.M.matiere("laiton", c) : lum(c) > 0.5 ? this.M.matiere("inox", c) : this.M.matiere("metalpeint", c); };
  // Une lampe allumée : un repère dans le meuble, que le moteur transforme en lumière chaude (sans ombre).
  Kit.prototype.lueur = function (x, y, z, c, i, portee) {
    var o = new T.Object3D(); o.position.set(x, y, z); o.userData.lueur = { c: c, i: i, portee: portee }; this.groupe.add(o);
  };
  Kit.prototype.fin = function () {
    this.lot.mailles(this.M, {}, this.groupe);
    this.deco.mailles(this.M, { objet: true }, this.groupe);
    this.sol.mailles(this.M, { ras: true, ombre: false }, this.groupe);
    return this.groupe;
  };
  // Un modèle glTF de la bibliothèque, ajouté au meuble dès qu'il est chargé.
  Kit.prototype.modele = function (nom, drapeaux, regler, matiere) {
    var M = this.M, parent = this.groupe;
    M.modele(nom).then(function (r) {
      if (!r) return;
      var pivot = new T.Group(), o = r.scene.clone(true);
      o.rotation.x = PI / 2;   // glTF : y vers le haut ; ici : z
      pivot.add(o); M.adopter(pivot, drapeaux || {}, matiere);
      if (regler) regler(pivot, o, r);
      parent.add(pivot); M.redessiner();
    });
  };
  // Un meuble de la bibliothèque glTF mis aux cotes demandées. teintes : par nom de matière du modèle (tissu, bois,
  // metal…), { c: couleur, rugo, metal, env } ; « * » vaut pour toutes ; { carte: couleur } garde le dessin de l'image
  // du modèle et ramène sa teinte moyenne à la couleur demandée (un placage sombre devient un chêne clair).
  function couleurLin(c) { return new T.Color().setRGB(c[0], c[1], c[2], T.SRGBColorSpace); }
  function moyenne(tex) {
    if (tex.userData.moyenne) return tex.userData.moyenne;
    var c = document.createElement("canvas"); c.width = c.height = 8;
    var x = c.getContext("2d"), s = [0, 0, 0];
    try {
      x.drawImage(tex.image, 0, 0, 8, 8);
      var px = x.getImageData(0, 0, 8, 8).data;
      for (var i = 0; i < px.length; i += 4) { s[0] += Math.pow(px[i] / 255, 2.2); s[1] += Math.pow(px[i + 1] / 255, 2.2); s[2] += Math.pow(px[i + 2] / 255, 2.2); }
      tex.userData.moyenne = [s[0] / 64, s[1] / 64, s[2] / 64];
    } catch (e) { tex.userData.moyenne = [0.5, 0.5, 0.5]; }
    return tex.userData.moyenne;
  }
  Kit.prototype.gltf = function (nom, w, d, h, teintes, apres, drapeaux) {
    var M = this.M, cache = M.teintes || (M.teintes = {});
    this.modele(nom, drapeaux || {}, function (pivot, o, r) {
      pivot.scale.set(w / r.dims[0], d / r.dims[1], h / r.dims[2]);
      if (apres) apres(pivot, o, r);
    }, function (m) {
      var t = teintes && (teintes[m.name] || teintes["*"]); if (!t) return m;
      var cle = nom + "|" + m.name + "|" + JSON.stringify(t);
      if (cache[cle]) return cache[cle];
      var c = m.clone(); c.name = m.name;
      // Un meuble est un volume fermé : une seule face. (En double face, la carte d'ombres dessine aussi les faces
      // tournées vers la lumière : sur certains appareils, le dessus des coussins se retrouvait dans sa propre ombre.)
      c.side = T.FrontSide; c.shadowSide = null;
      if (t.carte && c.map) {
        var moy = moyenne(c.map), cl = couleurLin(t.carte), k = t.force != null ? t.force : 1;
        c.color.setRGB(1 + (Math.min(3, cl.r / Math.max(moy[0], 0.02)) - 1) * k, 1 + (Math.min(3, cl.g / Math.max(moy[1], 0.02)) - 1) * k, 1 + (Math.min(3, cl.b / Math.max(moy[2], 0.02)) - 1) * k);
      } else if (t.c) { c.map = null; c.color.copy(couleurLin(t.c)); }
      if (t.rugo != null) { c.roughness = t.rugo; c.roughnessMap = null; }
      if (t.metal != null) { c.metalness = t.metal; c.metalnessMap = null; }
      if (t.env != null) { c.envMapIntensity = t.env; c.userData.regle = true; }
      if (t.relief != null && c.normalMap) c.normalScale.set(t.relief, t.relief);
      c.needsUpdate = true; cache[cle] = c;
      return c;
    });
  };
  Kit.prototype.couleur = function (nom) { return (nom === "tissu" && this.o.couleur && A.rvb(this.o.couleur)) || this.S[nom] || DEFAUT[nom]; };

  // ------------------------------------------------------------ petits objets de décor
  function livre(lot, K, x, y, z, l, p, e, rot, couleur) {
    var c = K.M.matiere("papier", couleur), pg = K.M.matiere("papier", "#EDE6D6", { cle: "pages" });
    var m4 = new T.Matrix4().makeRotationZ(rot || 0).setPosition(x, y, z);
    lot.ajouter(place(A.pave(l, p, 0.003, 0.001), 0, 0, 0.0015), c, m4);
    lot.ajouter(place(A.pave(l, p, 0.003, 0.001), 0, 0, e - 0.0015), c, m4);
    lot.ajouter(place(A.pave(0.003, p, e, 0.001), -l / 2 + 0.0015, 0, e / 2), c, m4);
    lot.ajouter(place(new T.BoxGeometry(l - 0.008, p - 0.008, e - 0.005), 0.002, 0, e / 2), pg, m4);
  }
  function vase(lot, K, x, y, z, H, couleur) {
    var R = H * 0.3, p = profil([[R * 0.55, 0], [R * 0.62, H * 0.02], [R, H * 0.36], [R * 0.72, H * 0.66], [R * 0.36, H * 0.86], [R * 0.44, H], [R * 0.36, H - 0.004], [R * 0.3, H * 0.84]], 36);
    var m = K.M.matiere("gres", couleur || "#E9E4D9");
    lot.ajouter(place(tour(p, 40), x, y, z), m);
  }

  // ------------------------------------------------------------ canapé et fauteuil
  // Socle sur pieds de bois, accoudoirs, dossier, coussins d'assise et de dossier bombés, coussins d'appoint.
  function assise(K, w, d, h, o) {
    o = o || {};
    var L = K.lot, tissu = K.tissu("tissu"), tissu2 = K.tissu(K.o.couleur ? "tissu" : "tissu2"), i, g;
    var hp = clamp(h * 0.17, 0.07, 0.15), bras = o.bras || clamp(w * 0.07, 0.11, 0.17), dos = clamp(d * 0.17, 0.11, 0.17);
    var zs = hp + 0.11, hc = clamp(h * 0.2, 0.12, 0.18), za = zs + hc;
    var wi = w - 2 * bras, n = o.places || (wi > 1.75 ? 3 : wi > 1.15 ? 2 : 1), lc = wi / n;
    var hBras = clamp(za + 0.17, 0.42, h - 0.1);
    // socle
    L.ajouter(place(souple(w - 0.02, d - 0.02, zs - hp, { r: 0.025, pas: 0.12 }), 0, 0, (hp + zs) / 2), tissu);
    // accoudoirs
    [-1, 1].forEach(function (s) {
      var b = { haut: 0.008 }; b[s > 0 ? "droite" : "gauche"] = 0.006;
      L.ajouter(place(souple(bras, d, hBras - hp, { r: Math.min(0.05, bras * 0.42), bombe: b, pas: 0.09, nr: 4 }), s * (w - bras) / 2, 0, (hp + hBras) / 2), tissu);
    });
    // dossier
    L.ajouter(place(souple(wi + 0.02, dos, h - 0.06 - hp, { r: Math.min(0.05, dos * 0.4), pas: 0.12, nr: 4 }), 0, -d / 2 + dos / 2, (hp + h - 0.06) / 2), tissu);
    // coussins d'assise
    var ps = d - dos + 0.012;
    for (i = 0; i < n; i++) {
      g = souple(lc - 0.006, ps, hc, { r: 0.04, nr: 4, bombe: { haut: 0.024, avant: 0.012 }, bruit: 0.0025, graine: K.h() * 1e6 });
      L.ajouter(place(g, -wi / 2 + lc * (i + 0.5), -d / 2 + dos + ps / 2 - 0.004, zs + hc / 2), tissu2);
    }
    // coussins de dossier, penchés vers l'arrière
    var hd = h + 0.035 - za, ed = clamp(d * 0.19, 0.13, 0.19), incl = 0.16;
    for (i = 0; i < n; i++) {
      g = souple(lc - 0.008, ed, hd, { r: 0.065, nr: 4, bombe: { avant: 0.035, arriere: 0.008, haut: 0.014 }, bruit: 0.003, graine: K.h() * 1e6 });
      L.ajouter(place(g, -wi / 2 + lc * (i + 0.5), -d / 2 + dos + ed / 2 + hd / 2 * Math.sin(incl) - 0.02, za + hd / 2 * Math.cos(incl) - 0.012, incl), tissu2);
    }
    // pieds de bois, effilés, légèrement écartés
    var bois = K.bois(2), px = w / 2 - 0.085, py = d / 2 - 0.085, xs = [-px, px];
    if (w > 1.9) xs.push(0);
    xs.forEach(function (x) { [-py, py].forEach(function (y) {
      L.ajouter(place(pied(hp + 0.01, 0.024, 0.014, Math.sign(x) * 0.022, Math.sign(y) * 0.022), x, y, 0), bois);
    }); });
    // coussins d'appoint (décor)
    var acc = K.tissu("accent"), nbC = o.coussins != null ? o.coussins : n >= 2 ? 2 : 0;
    for (i = 0; i < nbC; i++) {
      var s = i ? 1 : -1, tc = Math.min(0.46, lc * 0.72), go = oreiller(tc, tc, 0.15, { graine: K.h() * 1e6 });
      go.rotateX(-(PI / 2 - 0.42)); go.rotateZ(s * -0.32);
      go.translate(s * (wi / 2 - tc * 0.56), -d / 2 + dos + ed + 0.1, za + tc * 0.44);
      K.deco.ajouter(go, acc);
    }
  }
  // Les vrais modèles (glTF, CC0) : canapé à coussins (ShareTextures « Sofa 4 »), fauteuil (« Sofa 5 »). Le tissu prend
  // la couleur du style ou celle choisie pour le meuble ; les coussins d'appoint, la couleur d'accent.
  function tissus(K) {
    var t = K.couleur("tissu"), t2 = K.o.couleur ? t : K.couleur("tissu2"), m = K.S.metal;
    return {
      tissu: { c: t, rugo: 0.96, metal: 0, env: 0.5 }, tissu2: { c: t2, rugo: 0.96, metal: 0, env: 0.5 },
      coussin: { c: K.couleur("accent"), rugo: 0.97, metal: 0, env: 0.45 },
      metal: K.S.laiton ? { c: m, rugo: 0.3, metal: 1, env: 1.1 } : { c: m, rugo: 0.42, metal: 0, env: 0.7 },
      bois: { c: K.S.bois, rugo: 0.6, metal: 0, env: 0.5 }
    };
  }
  // Canapé trois places à pieds de bois fins (ShareTextures « 3D Sofa 18 », CC0) : la trame du tissu est gardée et
  // prend la couleur du style ; un canapé étroit (deux places) garde l'ancien modèle.
  function canape(K, w, d, h) {
    if (w < 1.7) { K.gltf("canape", w, d, h, tissus(K)); return; }
    var t = tissus(K);
    K.gltf("canape3", w, d, h, {
      tissu: { carte: t.tissu.c, force: 0.85, rugo: 0.95, metal: 0, env: 0.5, relief: 0.8 },
      tissu2: { c: t.tissu2.c, rugo: 0.95, metal: 0, env: 0.5, relief: 0.5 },   // (unis : les rayures d'origine, teintées, faisaient du bois veiné)
      coussin: { c: [0, 1, 2].map(function (i) { return t.coussin.c[i] * 0.74 + [0.8, 0.76, 0.69][i] * 0.26; }), rugo: 0.96, metal: 0, env: 0.45, relief: 0.5 },
      bois: { carte: K.S.bois, force: 0.7, rugo: 0.55, metal: 0, env: 0.5 }
    });
  }
  function fauteuil(K, w, d, h) { K.gltf("fauteuil", w, d, h, tissus(K)); }
  function chaise(K, w, d, h) { K.gltf("chaise", w, d, h, tissus(K)); }

  // ------------------------------------------------------------ pouf : rond et rebondi, couture au milieu
  function pouf(K, w, d, h) {
    var R = 0.5, pts = [], n = 30, e = 2 / 4.2, i;
    for (i = 0; i <= n; i++) {
      var a = -PI / 2 + PI * i / n, c = Math.cos(a), s = Math.sin(a);
      pts.push([R * Math.pow(Math.abs(c), e) * (1 + 0.035 * Math.cos(a * 2)), 0.5 + 0.5 * Math.sign(s) * Math.pow(Math.abs(s), e)]);
    }
    var g = tour(pts, 44); g.scale(w, d, h);
    K.lot.ajouter(g, K.tissu("tapis", "boucle"));
    var c2 = new T.TorusGeometry(0.502, 0.006, 6, 44); c2.scale(w, d, 1); c2.translate(0, 0, h * 0.5);
    K.lot.ajouter(c2, K.tissu("tapis", "boucle"));
  }

  // ------------------------------------------------------------ table basse : plateau de bois, piètement en tube d'acier
  function tablebasse(K, w, d, h) {
    var L = K.lot, ep = 0.034, bois = K.bois(0), metal = K.metal(), t = 0.02, zp = h - ep;
    L.ajouter(place(souple(w, d, ep, { r: 0.009, pas: 0.25, nr: 3 }), 0, 0, h - ep / 2), bois);
    var x0 = w / 2 - 0.1, y0 = d / 2 - 0.06;
    [-x0, x0].forEach(function (x) {
      [-y0, y0].forEach(function (y) { L.ajouter(place(A.pave(t, t, zp, 0.003), x, y, zp / 2), metal); });
      L.ajouter(place(A.pave(t, 2 * y0, t, 0.003), x, 0, t / 2), metal);
      L.ajouter(place(A.pave(t, 2 * y0, t, 0.003), x, 0, zp - t / 2), metal);
    });
    L.ajouter(place(A.pave(2 * x0, t, t, 0.003), 0, 0, zp - t / 2), metal);
    // décor : deux livres empilés, un vase
    var D = K.deco, s = K.h() > 0.5 ? 1 : -1;
    livre(D, K, s * w * 0.2, d * 0.05, h, 0.27, 0.2, 0.028, 0.18, "#55606B");
    livre(D, K, s * w * 0.2 + 0.01, d * 0.05, h + 0.028, 0.23, 0.165, 0.022, -0.12, "#C9B99A");
    K.modele("vase_a", { objet: true }, function (p, o, r) { p.scale.setScalar(0.2 / r.dims[2]); p.position.set(-s * w * 0.22, -d * 0.08, h); });
  }

  // ------------------------------------------------------------ tapis : laine bouclée, bord épais
  function tapis(K, w, d, h) {
    if (K.o.tisse && !K.o.couleur && A.Habillage) { A.Habillage.tisser(K, w, d); return; }
    K.sol.ajouter(place(souple(w, d, 0.014, { r: 0.007, pas: 0.3, nr: 2 }), 0, 0, 0.007), K.tissu("tapis", "laine"));
  }

  // ------------------------------------------------------------ lampadaire : socle lesté, tige, abat-jour de lin
  function lampadaire(K, w, d, h) {
    var L = K.lot, metal = K.metal(), R = clamp(Math.min(w, d) / 2, 0.12, 0.26), hb = clamp(h * 0.17, 0.2, 0.32), z0 = h - hb;
    L.ajouter(tour(profil([[0, 0], [R * 0.72, 0], [R * 0.74, 0.008], [R * 0.7, 0.02], [0.02, 0.026], [0.012, 0.05]], 20), 40), metal);
    L.ajouter(place(new T.CylinderGeometry(0.0095, 0.0095, z0 + hb * 0.45, 14), 0, 0, (z0 + hb * 0.45) / 2 + 0.02, PI / 2), metal);
    var abat = K.M.matiere("abatjour", "#EFE7D6");
    L.ajouter(tour([[R, z0], [R * 0.8, h]], 44), abat);
    // cerclages et douille
    [[R, z0], [R * 0.8, h]].forEach(function (c) { L.ajouter(place(new T.TorusGeometry(c[0], 0.0028, 6, 44), 0, 0, c[1]), metal); });
    L.ajouter(place(new T.CylinderGeometry(0.018, 0.018, 0.05, 14), 0, 0, z0 + hb * 0.5, PI / 2), metal);
    L.ajouter(place(new T.SphereGeometry(0.034, 16, 12), 0, 0, z0 + hb * 0.5 + 0.055), K.M.matiere("lampe", "#FFE9C4", { lueur: 1.1 }));
    K.lueur(0, 0, z0 + hb * 0.4, [1.0, 0.78, 0.52], 0.42, 3.6);
  }

  // ------------------------------------------------------------ meuble TV : un vrai buffet bas (glTF, Poly Haven « modern
  // wooden cabinet », CC0) ramené à l'essence du style, le téléviseur, deux plantes
  function meubletv(K, w, d, h) {
    var L = K.lot;
    K.gltf("meuble_bas", w, d, h, { "*": { carte: K.S.bois, force: 0.9 } });
    // le téléviseur : dalle fine, écran brillant, pied central
    var tw = Math.min(w - 0.22, 1.24), th = tw * 0.5625, noir = K.M.matiere("metalpeint", "#151515"), zt = h + 0.06, yt = -0.04;
    L.ajouter(place(A.pave(tw, 0.03, th, 0.006), 0, yt, zt + th / 2), noir);
    var ecr = new T.PlaneGeometry(tw - 0.014, th - 0.014); ecr.rotateX(PI / 2); ecr.rotateZ(PI); ecr.translate(0, yt + 0.0155, zt + th / 2);
    L.ajouter(ecr, K.M.matiere("ecran", "#0B0C0E"));
    L.ajouter(place(A.pave(0.09, 0.028, 0.07, 0.004), 0, yt - 0.012, h + 0.035), noir);
    L.ajouter(place(A.pave(0.42, 0.2, 0.008, 0.003), 0, yt, h + 0.004), noir);
    // décor : une plante grasse d'un côté, une petite plante en pot de l'autre
    var cote = K.h() > 0.5 ? 1 : -1;
    K.modele("plante_grasse", { objet: true }, function (p) { p.position.set(cote * (w / 2 - 0.14), 0.02, h); p.rotation.z = K.h() * 6; });
    if (w > 1.2) K.modele("plante_pot", { objet: true }, function (p, o, r) { p.scale.setScalar(0.3 / r.dims[2]); p.position.set(-cote * (w / 2 - 0.13), 0.0, h); p.rotation.z = K.h() * 6; });
  }

  // ------------------------------------------------------------ tableau : cadre de bois, passe-partout, œuvre
  function oeuvre(graine, S, w, h) {
    var c = document.createElement("canvas"), k = 512 / Math.max(w, h); c.width = Math.round(w * k); c.height = Math.round(h * k);
    var x = c.getContext("2d", { willReadFrequently: true }), hs = graineur(graine), W = c.width, H = c.height, i;
    function hex(a) { return "rgb(" + a.map(function (v) { return Math.round(v * 255); }).join(",") + ")"; }
    var sauge = hex(S.accent), sable = "#D8C4A6", terre = "#C48B69", encre = "#4A4944";
    x.fillStyle = "#F0EADC"; x.fillRect(0, 0, W, H);
    var formes = [sable, sauge, terre];
    for (i = 0; i < 3; i++) {   // collines et arches superposées
      var cx = W * (0.25 + hs() * 0.5), r = W * (0.28 + hs() * 0.22), y = H * (0.5 + i * 0.14);
      x.fillStyle = formes[(i + Math.floor(hs() * 3)) % 3]; x.globalAlpha = 0.92;
      x.beginPath(); x.moveTo(cx - r, H * 1.1); x.lineTo(cx - r, y); x.arc(cx, y, r, PI, 0); x.lineTo(cx + r, H * 1.1); x.closePath(); x.fill();
    }
    x.globalAlpha = 1; x.fillStyle = terre; x.beginPath(); x.arc(W * (0.3 + hs() * 0.4), H * (0.2 + hs() * 0.1), W * 0.11, 0, 6.3); x.fill();
    x.strokeStyle = encre; x.lineWidth = Math.max(1.5, W * 0.006); x.beginPath();
    var yl = H * (0.42 + hs() * 0.1); x.moveTo(W * 0.08, yl);
    for (i = 1; i <= 8; i++) x.lineTo(W * (0.08 + 0.84 * i / 8), yl + Math.sin(i * 1.3 + hs() * 2) * H * 0.03);
    x.stroke();
    // grain du papier
    var px = x.getImageData(0, 0, W, H), dd = px.data;
    for (i = 0; i < dd.length; i += 4) { var b = (hs() - 0.5) * 14; dd[i] += b; dd[i + 1] += b; dd[i + 2] += b; }
    x.putImageData(px, 0, 0);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    var m = new T.MeshStandardMaterial({ map: t, roughness: 0.94, envMapIntensity: 0.3 }); m.userData.uv = true;
    return m;
  }
  // Un vrai paysage peint (toile du modèle Poly Haven « fancy_picture_frame_01 », CC0), recadré pour remplir l'ouverture
  // du passe-partout ; en attendant qu'il arrive, l'œuvre dessinée.
  function peinture(K, w, h) {
    var m = oeuvre(K.o.graine || 5, K.S, w, h), M = K.M;
    m.roughness = 0.7; m.envMapIntensity = 0.45;
    A.charger("mod/peinture_paysage").then(function (d) {
      if (!d) return;
      var img = new Image();
      img.onload = function () {
        var c = m.map.image, x = c.getContext("2d"), r = c.width / c.height, ri = img.width / img.height;
        var sw = ri > r ? img.height * r : img.width, sh = ri > r ? img.height : img.width / r;
        x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, c.width, c.height);
        m.map.needsUpdate = true; M.redessiner();
      };
      img.src = d.c;
    });
    return m;
  }
  function tableau(K, w, d, h) {
    var L = K.lot, bois = K.bois(2), bh = K.bois(0), e = 0.022, p = clamp(d, 0.02, 0.035), y0 = -d / 2;
    [-1, 1].forEach(function (s) {
      L.ajouter(place(A.pave(e, p, h, 0.002), s * (w / 2 - e / 2), y0 + p / 2, h / 2), bois);
      L.ajouter(place(A.pave(w - 2 * e, p, e, 0.002), 0, y0 + p / 2, h / 2 + s * (h / 2 - e / 2)), bh);
    });
    L.ajouter(place(new T.BoxGeometry(w - 2 * e, 0.004, h - 2 * e), 0, y0 + p * 0.55, h / 2), K.M.matiere("papier", "#F4F1EA"));
    var marge = Math.min(w, h) * 0.13, ow = w - 2 * e - 2 * marge, oh = h - 2 * e - 2 * marge;
    var g = new T.PlaneGeometry(ow, oh); g.rotateX(PI / 2); g.rotateZ(PI); g.translate(0, y0 + p * 0.55 + 0.0026, h / 2);
    L.ajouter(g, K.o.oeuvre === "dessin" ? oeuvre(K.o.graine || 5, K.S, ow, oh) : peinture(K, ow, oh));
  }

  // ------------------------------------------------------------ lit : cadre de bois, tête tapissée, matelas, couette qui
  // tombe de chaque côté, drap rabattu, oreillers debout, plaid au pied
  function grille(nx, ny, f) {
    var P = [], I = [], i, j;
    for (i = 0; i <= nx; i++) for (j = 0; j <= ny; j++) { var q = f(i / nx, j / ny); P.push(q[0], q[1], q[2]); }
    for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) { var a = i * (ny + 1) + j, b = a + ny + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  // Une étoffe posée sur un plan de demi-largeur X, de y0 à y1, qui tombe de « chute » sur les côtés (et au pied).
  function etoffe(K, X, y0, y1, z, chute, pied0, ep) {
    var f = [K.h() * 6, K.h() * 6, K.h() * 6, K.h() * 6], r = 0.05, S = X + chute, Yt = y1 - y0 + (pied0 ? chute : 0), nx = Math.max(24, Math.round(2 * S / 0.045)), ny = Math.max(6, Math.round(Yt / 0.05));
    return grille(nx, ny, function (u, v) {
      var s = (u * 2 - 1) * S, t = y0 + v * Yt, ox = Math.max(0, Math.abs(s) - X), oy = pied0 ? Math.max(0, t - y1) : 0, o = Math.hypot(ox, oy), sg = s < 0 ? -1 : 1, dx = o ? ox / o : 0, dy = o ? oy / o : 0;
      var a = Math.min(o / r, PI / 2), h = r * Math.sin(a), b = r * (1 - Math.cos(a)) + Math.max(0, o - r * PI / 2);   // l'arrondi du bord, puis la chute
      var fr = clamp(b / 0.2, 0, 1), pl = 0.012 * fr * (Math.sin((ox ? t : s) * 26 + f[0]) + 0.5 * Math.sin((ox ? t : s) * 47 + f[1]));
      var x = sg * Math.min(Math.abs(s), X) + sg * dx * (h + ep + pl + 0.02 * fr), y = Math.min(t, pied0 ? y1 : t) + dy * (h + ep + pl + 0.02 * fr);
      var plat = clamp(1 - o / 0.05, 0, 1), on = 0.008 * Math.sin(s * 5 + f[2]) * Math.sin(t * 6 + f[3]) + 0.0045 * Math.sin(s * 13 + t * 7 + f[0]) + 0.003 * Math.sin(t * 21 - s * 9 + f[1]);
      return [-x, y, z + ep - b + on * plat + 0.022 * plat * Math.sqrt(Math.max(0, 1 - (s / X) * (s / X)))];
    });
  }
  function lit(K, w, d, h) {
    var L = K.lot, D = K.deco, bois = K.bois(0), bt = K.bois(2), y0 = -d / 2, y1 = d / 2, i, blanc = K.M.matiere("rideau", "#F0ECE3"), housse = K.M.matiere("rideau", K.S.couverture ? [0.55 * K.S.couverture[0] + 0.41, 0.55 * K.S.couverture[1] + 0.4, 0.55 * K.S.couverture[2] + 0.37] : "#DCD6CA"), tete = K.tissu("tissu");
    // le cadre et ses pieds
    [-1, 1].forEach(function (s) { L.ajouter(place(A.pave(0.03, d - 0.1, 0.16, 0.004), s * (w / 2 - 0.015), 0.04, 0.22), K.bois(1)); [y0 + 0.2, y1 - 0.12].forEach(function (y) { L.ajouter(place(pied(0.15, 0.026, 0.016, s * 0.02, 0), s * (w / 2 - 0.07), y, 0), bt); }); });
    L.ajouter(place(A.pave(w, 0.03, 0.16, 0.004), 0, y1 - 0.015, 0.22), bois); L.ajouter(place(A.pave(w - 0.06, d - 0.1, 0.02, 0.002), 0, 0, 0.25), bois);
    // la tête de lit : des boudins verticaux, tendus de tissu
    var n = Math.max(5, Math.round(w / 0.17)), lb = (w + 0.04) / n;
    for (i = 0; i < n; i++) L.ajouter(place(souple(lb - 0.003, 0.085, 0.92, { r: 0.034, nr: 4, pas: 0.12, bombe: { avant: 0.006 } }), -(w + 0.04) / 2 + lb * (i + 0.5), y0 + 0.043, 0.62), tete);
    // matelas, couette, drap rabattu
    var zm = h + 0.0, X = w / 2 - 0.05;
    L.ajouter(place(souple(w - 0.05, d - 0.13, zm - 0.26, { r: 0.05, nr: 4, pas: 0.2, bombe: { haut: 0.006 } }), 0, 0.035, (zm + 0.26) / 2), blanc);
    L.ajouter(etoffe(K, X, y0 + 0.62, y1 - 0.06, zm + 0.01, Math.min(0.3, zm - 0.2), true, 0.03), housse);
    L.ajouter(etoffe(K, X + 0.004, y0 + 0.54, y0 + 0.84, zm + 0.016, Math.min(0.28, zm - 0.22), false, 0.038), blanc);
    // oreillers : deux à plat contre la tête, deux debout devant, un coussin d'accent
    var k = w > 1.2 ? 2 : 1, lo = Math.min(0.66, (w - 0.1) / k), g;
    for (i = 0; i < k; i++) {
      var x = k > 1 ? (i ? 1 : -1) * (w / 4 - 0.005) : 0;
      g = oreiller(lo, 0.46, 0.17, { graine: K.h() * 1e6 }); g.rotateX(PI / 2 - 0.42); g.translate(x, y0 + 0.2, zm + 0.22); L.ajouter(g, housse);
      g = oreiller(lo * 0.94, 0.42, 0.16, { graine: K.h() * 1e6 }); g.rotateX(PI / 2 - 0.62); g.rotateZ((i ? -1 : 1) * 0.03); g.translate(x, y0 + 0.35, zm + 0.185); L.ajouter(g, blanc);
    }
    g = oreiller(k > 1 ? 0.58 : 0.44, 0.32, 0.14, { graine: K.h() * 1e6 }); g.rotateX(PI / 2 - 0.72); g.translate(0.02, y0 + 0.52, zm + 0.16); D.ajouter(g, K.M.matiere("tissu", K.couleur("accent")));
    // le plaid, au pied
    D.ajouter(etoffe(K, X + 0.03, y1 - 0.62, y1 - 0.24, zm + 0.03, Math.min(0.24, zm - 0.26), false, 0.045), K.M.matiere("rideau", K.couleur("accent"), { cle: "plaid" }));
  }

  // ------------------------------------------------------------ plafonnier : un cerclage, un dôme de verre dépoli
  function plafonnier(K, w, d, h) {
    var R = Math.min(w, d) / 2 * 0.86;
    K.lot.ajouter(tour([[R, h - 0.03], [R + 0.006, h - 0.028], [R + 0.006, h], [0.001, h]], 52), K.metal());
    K.lot.ajouter(tour(profil([[0.001, 0.0], [R * 0.45, 0.004], [R * 0.82, 0.022], [R * 0.98, h * 0.55], [R * 0.985, h - 0.028]], 24), 52), K.M.matiere("lampe", "#F4EEE2", { lueur: 0.3, cle: "opale" }));
  }
  function suspension(K, w, d, h) { A.Habillage.abatJour(K.M, K.S, K.o.style, K.lot, new T.Matrix4(), w / 2 * 1.3, 0, h + (K.o.cordon || 0.55)); }

  // ------------------------------------------------------------ plantes : modèles glTF (Poly Haven, CC0)
  function plante(K, w, d, h) {
    var grand = h >= 1.15, nat = grand ? 1.34 : 0.84, larg = grand ? 0.6 : 0.72;
    var k = Math.min(h / nat, Math.max(w, d) / larg * 1.2);
    K.modele(grand ? "arbuste" : "plante_pot", {}, function (p) {
      p.scale.setScalar(k); p.rotation.z = K.h() * 6.28;
      if (grand) p.traverse(function (x) {   // le grand arbuste : cache-pot de grès clair (le relief du pot est gardé)
        if (!x.isMesh || !/_pot(_\d+)?$/.test(x.name)) return;
        if (!x.material.userData.clair) { x.material = x.material.clone(); x.material.userData.clair = true; x.material.map = null; x.material.color.set("#E4E0D6"); x.userData.matiere = x.material; }
      });
    });
    if (!grand) K.lot.ajouter(place(new T.CircleGeometry(0.2 * k, 24), 0, 0, 0.306 * k), K.M.matiere("mat", "#3A2C21", { cle: "terre" }));
  }

  var F = { canape: canape, fauteuil: fauteuil, chaise: chaise, pouf: pouf, tablebasse: tablebasse, tapis: tapis, lampadaire: lampadaire, meubletv: meubletv, tableau: tableau, plante: plante };
  var NEUFS = { lit140: lit, lit90: lit, plafonnier: plafonnier, suspension: suspension };   // pour la maquette d'un logement (o.tisse)
  A.Modeles = {
    Kit: Kit,
    connu: function (t) { return !!F[t]; },
    types: function () { return Object.keys(F); },
    construire: function (M, type, wcm, dcm, hcm, o) {
      var f = F[type] || (o && o.tisse && A.Habillage && NEUFS[type]); if (!f) return null;
      var K = new Kit(M, o || {});
      f(K, wcm / 100, dcm / 100, hcm / 100);
      return K.fin();
    },
    souple: souple, oreiller: oreiller, tour: tour, profil: profil, pied: pied
  };
})();
