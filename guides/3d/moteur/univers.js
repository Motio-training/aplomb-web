// L'univers d'un projet sur mesure : l'endroit où il vit, meublé pour lui.
// Atelier.modele3D(R, { decors: true }) donne la coquille (murs, fenêtre, sol, clôture) et le nom de l'univers
// (salon, entrée, atelier, potager…) ; ici on la meuble avec les modèles de l'appli : mobilier (meubles.js), outils
// et matériaux de la bibliothèque 3D (biblio/), végétation fabriquée sur place (feuillages en petites cartes).
// Aplomb3D.Univers.options(d) : ce que la coquille doit garder ; Aplomb3D.Univers.poser(M, modele, parent) : le reste.
// Repère : mètres, z vers le haut ; l'avant du meuble regarde vers les y négatifs, le mur du fond est derrière lui.
"use strict";
(function (A) {
  var T = window.THREE, PI = Math.PI;
  function graineur(g) { var s = g * 9301 + 49297; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  var STYLE = { style: "scandinave" };

  // ------------------------------------------------------------ poser des choses dans le décor
  // photo : le décor calculé dans Blender (decor.js) quand il est là ; il fournit alors la végétation, le miroir, le coussin.
  function Pose(M, parent, nom, photo) { this.M = M; this.parent = parent; this.nom = nom; this.photo = photo || null; this.cadre = new T.Box3(); }
  // Ce qui entoure le meuble de près compte dans le cadrage de la vue (pas le tapis, ni les arbres du fond).
  Pose.prototype.voir = function (x, y, z, r, h) { this.cadre.expandByPoint(new T.Vector3(x - r, y - r, z)); this.cadre.expandByPoint(new T.Vector3(x + r, y + r, z + h)); };
  Pose.prototype.drapeaux = function () { return { groupe: true, decor: this.nom, objet: true, etape: 0, fin: 100 }; };
  Pose.prototype.groupe = function (x, y, z, rot) {
    var g = new T.Group(); g.position.set(x, y, z); g.rotation.z = rot || 0; g.userData = this.drapeaux(); this.parent.add(g); return g;
  };
  // Un meuble du catalogue (cotes en cm) ; rot : 0 = il regarde vers le fond, PI = vers nous.
  Pose.prototype.meuble = function (type, w, d, h, x, y, z, rot, o) {
    if (!A.Meubles) return null;
    var m = A.Meubles.construire(this.M, type, w, d, h, o || STYLE); if (!m) return null;
    var g = this.groupe(x, y, z, rot); g.add(m);
    if (type !== "tapis" && type !== "lampadaire" && type !== "tableau") this.voir(x, y, z, Math.min(w, d) / 200, h / 100);
    return g;
  };
  // Un outil ou un matériau de la bibliothèque 3D. o : rot (autour de z), incline [axe x, axe y] (radians), k (échelle).
  Pose.prototype.objet = function (id, x, y, z, o) {
    if (!window.Biblio) return;
    o = o || {}; var moi = this;
    this.voir(x, y, z, 0.3, 0.4);
    window.Biblio.charger(this.M, id).then(function (r) {
      if (!r || !moi.parent.parent) return;
      var g = moi.groupe(x, y, z, o.rot), p = new T.Group();
      if (o.incline) { p.rotation.x = o.incline[0] || 0; p.rotation.y = o.incline[1] || 0; }
      if (o.k) p.scale.setScalar(o.k);
      if (o.leve) p.position.z = o.leve;
      p.add(r.objet); g.add(p); moi.M.redessiner();
    }, function () { });
  };
  Pose.prototype.maille = function (geo, mat, d) {
    var u = { decor: this.nom, objet: true, etape: 0, fin: 100 }; for (var k in (d || {})) u[k] = d[k];
    if (!geo.attributes.uv) geo = A.deplier(geo);
    var m = this.M.maille(geo, mat, u); this.parent.add(m); return m;
  };
  // Ce qui est pendu au mur du fond disparaît avec lui quand on passe derrière.
  Pose.prototype.mural = function (mur) { return this.photo ? { plan: [0, -1, 0, mur] } : {}; };
  Pose.prototype.pave = function (w, d, h, x, y, z, mat, r, drap) { var g = A.pave(w, d, h, r == null ? 0.004 : r); g.translate(x, y, z + h / 2); return this.maille(g, mat, drap); };
  // Un modèle glTF de mod/ (plante, vase) à la hauteur voulue.
  Pose.prototype.modele = function (nom, x, y, z, haut, rot) {
    var moi = this;
    this.M.modele(nom).then(function (r) {
      if (!r || !moi.parent.parent) return;
      var g = moi.groupe(x, y, z, rot), o = r.scene.clone(true); o.rotation.x = PI / 2;
      var p = new T.Group(); p.add(o); p.scale.setScalar(haut / r.dims[2]); moi.M.adopter(p, {}); g.add(p); moi.M.redessiner();
    });
  };

  // ------------------------------------------------------------ la végétation : des feuillages en petites cartes
  // Une image de quatre bouquets de feuilles (fond transparent) ; chaque carte en montre un. Des centaines de cartes
  // posées sur un volume, tournées dans tous les sens et éclairées comme une boule : un buisson, une haie, un arbre.
  var feuillages = {};
  function feuillage(teinte) {
    if (feuillages[teinte]) return feuillages[teinte];
    var c = document.createElement("canvas"); c.width = c.height = 256;
    var x = c.getContext("2d", { willReadFrequently: true }), h = graineur(teinte === "salade" ? 5 : teinte === "sombre" ? 9 : 3);
    var P = { vert: [[62, 104, 44], [80, 128, 52], [104, 148, 64], [52, 92, 40]], sombre: [[40, 78, 38], [54, 96, 46], [70, 112, 54], [34, 66, 34]], salade: [[112, 168, 72], [138, 188, 88], [96, 150, 62], [160, 200, 104]] }[teinte] || [[62, 104, 44]];
    for (var q = 0; q < 4; q++) {
      var ox = (q % 2) * 128 + 64, oy = (q >> 1) * 128 + 64, n = teinte === "salade" ? 7 : 9;
      for (var i = 0; i < n; i++) {
        var an = h() * 6.283, d = teinte === "salade" ? 6 + h() * 14 : 10 + h() * 30, L = teinte === "salade" ? 34 + h() * 16 : 24 + h() * 18, l = L * (teinte === "salade" ? 0.62 : 0.4 + h() * 0.14);
        var col = P[Math.floor(h() * P.length)], k = 0.82 + h() * 0.36;
        x.save(); x.translate(ox + Math.cos(an) * d * 0.6, oy + Math.sin(an) * d * 0.6); x.rotate(an + (h() - 0.5) * 0.8);
        x.fillStyle = "rgb(" + Math.round(col[0] * k) + "," + Math.round(col[1] * k) + "," + Math.round(col[2] * k) + ")";
        x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.5, -l, L, 0); x.quadraticCurveTo(L * 0.5, l, 0, 0); x.fill();
        x.strokeStyle = "rgba(255,255,220,0.2)"; x.lineWidth = 1; x.beginPath(); x.moveTo(1, 0); x.lineTo(L - 2, 0); x.stroke();
        x.restore();
      }
    }
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    var m = new T.MeshStandardMaterial({ map: t, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.78, envMapIntensity: 0.3 });
    m.userData.uv = true;
    return (feuillages[teinte] = m);
  }
  // n cartes de côté `taille` posées par la fonction point(h) -> { p: [x, y, z], n: [nx, ny, nz] (vers l'extérieur) }.
  function cartes(n, taille, graine, point) {
    var h = graineur(graine), pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), uv = new Float32Array(n * 8), idx = [];
    var a = new T.Vector3(), b = new T.Vector3(), nn = new T.Vector3(), r = new T.Vector3();
    for (var i = 0; i < n; i++) {
      var q = point(h), s = taille * (0.75 + h() * 0.6) / 2;
      nn.set(q.n[0], q.n[1], q.n[2]).normalize();
      r.set(h() - 0.5, h() - 0.5, h() - 0.5).multiplyScalar(1.5).add(nn).normalize();   // la carte regarde à peu près dehors
      a.set(h() - 0.5, h() - 0.5, h() - 0.5).cross(r).normalize(); b.crossVectors(r, a);
      var tu = (Math.floor(h() * 2)) * 0.5, tv = (Math.floor(h() * 2)) * 0.5;
      [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(function (c, k) {
        var o = i * 12 + k * 3;
        pos[o] = q.p[0] + (a.x * c[0] + b.x * c[1]) * s; pos[o + 1] = q.p[1] + (a.y * c[0] + b.y * c[1]) * s; pos[o + 2] = q.p[2] + (a.z * c[0] + b.z * c[1]) * s;
        nor[o] = nn.x; nor[o + 1] = nn.y; nor[o + 2] = nn.z + 0.25;   // un peu vers le haut : le dessus prend le ciel
        uv[i * 8 + k * 2] = tu + c[2] * 0.5; uv[i * 8 + k * 2 + 1] = tv + c[3] * 0.5;
      });
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    g.setIndex(idx); g.normalizeNormals();
    return g;
  }
  // Une masse arrondie et bosselée : le cœur sombre d'un buisson (on ne voit pas à travers).
  function coeur(c, r, graine) {
    var g = new T.IcosahedronGeometry(1, 3), P = g.attributes.position, h = graineur(graine), f = [h() * 6, h() * 6, h() * 6];
    for (var i = 0; i < P.count; i++) {
      var x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.1 * Math.sin(x * 4 + f[0]) * Math.sin(y * 5 + f[1]) + 0.07 * Math.sin(z * 7 + f[2]);
      P.setXYZ(i, c[0] + x * k * r[0], c[1] + y * k * r[1], c[2] + z * k * r[2]);
    }
    g.computeVertexNormals();
    return g;
  }
  function surBoule(c, r) {
    return function (h) {
      var z = h() * 1.7 - 0.7, an = h() * 6.283, rr = Math.sqrt(Math.max(0, 1 - z * z)), k = 0.86 + h() * 0.2, n = [rr * Math.cos(an), rr * Math.sin(an), z];
      return { p: [c[0] + n[0] * r[0] * k, c[1] + n[1] * r[1] * k, c[2] + n[2] * r[2] * k], n: n };
    };
  }
  Pose.prototype.buisson = function (x, y, r, haut, graine, teinte) {
    if (this.photo) return this.photo.info.buisson(x, y, r / 0.5, graine, haut / 0.96 / (r / 0.5));
    var c = [x, y, haut * 0.52], R = [r, r * 0.9, haut * 0.52], sombre = this.M.matiere("feuille", teinte === "sombre" ? "#22381F" : "#2A4522");
    this.maille(coeur(c, [R[0] * 0.8, R[1] * 0.8, R[2] * 0.82], graine), sombre);
    this.maille(cartes(Math.round(340 * r * haut / 0.5), 0.2, graine, surBoule(c, R)), feuillage(teinte || "vert"), { ombre: false });
  };
  // Une haie taillée, de (x0, y0) à (x1, y1), au sol.
  Pose.prototype.haie = function (x0, y0, x1, y1, haut, ep, graine) {
    if (this.photo) {   // des buissons serrés, tous un peu différents
      var l = Math.hypot(x1 - x0, y1 - y0), n = Math.round(l / 0.62), hz = graineur(graine);
      for (var i = 0; i <= n; i++) this.photo.info.buisson(x0 + (x1 - x0) * i / n + (hz() - 0.5) * 0.1, y0 + (y1 - y0) * i / n + (hz() - 0.5) * 0.1, 1.05 + hz() * 0.2, i, haut / 1.05 * (0.92 + hz() * 0.14));
      return;
    }
    var L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, vx = -uy, vy = ux, g = A.pave(L, ep * 0.9, haut * 0.96, 0.12);
    g.rotateZ(Math.atan2(uy, ux)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, haut * 0.48);
    this.maille(g, this.M.matiere("feuille", "#26401F"));
    this.maille(cartes(Math.round(L * (haut * 2 + ep) * 95), 0.17, graine, function (h) {
      var s = h() * L, f = h(), t, z, n;
      if (f < 0.3) { t = (h() - 0.5) * ep; z = haut; n = [0, 0, 1]; }
      else { var c = f < 0.65 ? -1 : 1; t = c * ep / 2; z = h() * haut; n = [vx * c, vy * c, 0.2]; }
      var bosse = 0.03 * Math.sin(s * 5) + 0.02 * Math.sin(s * 13 + z * 9);
      return { p: [x0 + ux * s + vx * (t + n[0] * 0 + bosse * (n[2] > 0.5 ? 0 : (t > 0 ? 1 : -1))), y0 + uy * s + vy * (t + bosse * (n[2] > 0.5 ? 0 : (t > 0 ? 1 : -1))), z + (n[2] > 0.5 ? bosse : 0)], n: n };
    }), feuillage("sombre"), { ombre: false });
  };
  // Un arbre : tronc effilé, trois branches, des bouquets de feuillage.
  Pose.prototype.arbre = function (x, y, H, graine) {
    if (this.photo) return;   // le décor a déjà son arbre
    var h = graineur(graine), ecorce = this.M.matiere("noyer", "#5D4B3B"), sombre = this.M.matiere("feuille", "#243C20"), moi = this;
    var tronc = new T.CylinderGeometry(0.075 * H / 4, 0.13 * H / 4, H * 0.55, 10, 1); tronc.rotateX(PI / 2); tronc.translate(x, y, H * 0.275);
    this.maille(tronc, ecorce);
    [[0, 0, 0.78, 0.34], [-0.2, 0.06, 0.62, 0.25], [0.2, -0.05, 0.66, 0.26], [0.03, 0.13, 0.93, 0.22]].forEach(function (b, i) {
      var c = [x + b[0] * H, y + b[1] * H, b[2] * H], r = b[3] * H * (0.9 + h() * 0.2), R = [r, r * 0.92, r * 0.8];
      moi.maille(coeur(c, [R[0] * 0.78, R[1] * 0.78, R[2] * 0.78], graine + i), sombre);
      moi.maille(cartes(Math.round(260 * r * r), 0.3, graine + i * 7, surBoule(c, R)), feuillage(i % 2 ? "vert" : "sombre"), { ombre: false });
    });
  };
  // Des rangs de jeunes salades dans un bac : de petites rosettes de feuilles claires.
  Pose.prototype.plants = function (x0, y0, x1, y1, z, graine) {
    var h = graineur(graine), pas = 0.24, moi = this, lx = x1 - x0, ly = y1 - y0, nx = Math.max(1, Math.floor(lx / pas)), ny = Math.max(1, Math.floor(ly / pas)), pts = [];
    for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) if (h() > 0.12) pts.push([x0 + (i + 0.5) * lx / nx + (h() - 0.5) * 0.03, y0 + (j + 0.5) * ly / ny + (h() - 0.5) * 0.03, 0.05 + h() * 0.035]);
    if (!pts.length) return;
    var k = 0;
    this.maille(cartes(pts.length * 9, 0.1, graine, function (hh) {
      var p = pts[Math.floor(k++ / 9) % pts.length], an = hh() * 6.283, el = 0.35 + hh() * 0.9, r = p[2] * (0.5 + hh() * 0.6);
      var n = [Math.cos(an) * Math.cos(el), Math.sin(an) * Math.cos(el), Math.sin(el)];
      return { p: [p[0] + n[0] * r, p[1] + n[1] * r, z + 0.012 + n[2] * r * 0.8], n: [n[0] * 0.5, n[1] * 0.5, 1] };
    }), feuillage("salade"), { ombre: false });
  };
  // La terre d'un bac ou le compost : une surface un peu bosselée.
  Pose.prototype.terre = function (x0, y0, x1, y1, z, couleur, bosse) {
    var g = new T.PlaneGeometry(x1 - x0, y1 - y0, 28, 18), P = g.attributes.position, h = graineur(4);
    for (var i = 0; i < P.count; i++) { var bx = P.getX(i), by = P.getY(i); P.setZ(i, (bosse || 0.012) * (Math.sin(bx * 9 + 1) * Math.sin(by * 11) + (h() - 0.5) * 0.9)); }
    g.computeVertexNormals(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
    this.maille(g, this.M.matiere("enduit", couleur || "#4B3A2B"), { ombre: false });
  };

  // ------------------------------------------------------------ petits ouvrages
  // Un tableau au mur du fond (y = le mur), centré en x, son milieu à la hauteur z.
  Pose.prototype.tableau = function (x, mur, z, w, h, graine) {
    var g = this.meuble("tableau", w * 100, 3, h * 100, x, mur - 0.016, z - h / 2, PI, { style: "scandinave", graine: graine || 5 });
    if (g && this.photo) g.userData.plan = [0, -1, 0, mur];
    return g;
  };
  // Le téléviseur posé sur le meuble : dalle fine, écran brillant, pied.
  Pose.prototype.tele = function (x, y, z, w) {
    var M = this.M, noir = M.matiere("metalpeint", "#151515"), th = w * 0.5625;
    this.pave(w, 0.03, th, x, y, z + 0.06, noir, 0.006, { meuble: true });
    var e = new T.PlaneGeometry(w - 0.014, th - 0.014); e.rotateX(PI / 2); e.translate(x, y - 0.0155, z + 0.06 + th / 2);
    this.maille(e, M.matiere("ecran", "#0B0C0E"), { ombre: false });
    this.pave(0.09, 0.028, 0.07, x, y + 0.012, z, noir, 0.004);
    this.pave(0.42, 0.2, 0.008, x, y, z, noir, 0.003);
  };
  // Une rangée de patères sur une planchette, au mur du fond.
  Pose.prototype.pateres = function (x, mur, z, w) {
    var M = this.M, bois = this.photo ? M.matiere("pinclair", "#96683B", { tourne: true }) : M.matiere("chene", "#B98B5E"), laiton = M.matiere("metalpeint", "#22201E"), n = Math.max(3, Math.round(w / 0.2));
    this.pave(w, 0.02, 0.1, x, mur - 0.01, z - 0.05, bois, 0.004, this.mural(mur));
    for (var i = 0; i < n; i++) {
      var px = x - w / 2 + (i + 0.5) * w / n;
      var t = new T.CylinderGeometry(0.008, 0.008, 0.07, 12); t.translate(px, mur - 0.055, z);
      this.maille(t, laiton, this.mural(mur));
      var b = new T.SphereGeometry(0.016, 14, 10); b.translate(px, mur - 0.092, z); this.maille(b, laiton, this.mural(mur));
    }
  };
  // Un miroir rond au mur du fond.
  Pose.prototype.miroir = function (x, mur, z, r) {
    if (this.photo) return this.photo.info.miroir(x, mur, z, r);
    var M = this.M, c = new T.TorusGeometry(r, 0.014, 10, 56); c.rotateX(PI / 2); c.translate(x, mur - 0.016, z);
    this.maille(c, M.matiere("chene", "#B98B5E"));
    var d = new T.CircleGeometry(r, 56); d.rotateX(PI / 2); d.translate(x, mur - 0.012, z);
    this.maille(d, M.matiere("inox", "#DDE3E6"), { ombre: false });
  };
  // Un coussin posé à plat.
  Pose.prototype.coussin = function (x, y, z, w, couleur, rot) {
    if (this.photo) return this.photo.info.coussin(x, y, z, w, couleur, rot);
    if (!A.Modeles || !A.Modeles.oreiller) return;
    var g = A.Modeles.oreiller(w, w, w * 0.3, { graine: 4 }); g.rotateZ(rot || 0); g.translate(x, y, z + w * 0.13);
    this.maille(g, this.M.matiere("tissu", couleur || "#B8C2B0"));
  };
  // Un mur de maison derrière le projet : enduit clair, soubassement de pierre, une fenêtre à volets.
  Pose.prototype.maison = function (x0, x1, y, fenetreX) {
    var M = this.M, ph = !!this.photo, H = ph ? 2.95 : 3.6, enduit = ph ? M.matiere("crepi", "#CFC4AE") : M.matiere("enduit", "#D6CDB9"), pierre = M.matiere("beton", "#9D9A93"), blanc = M.matiere("laque", "#F2F0EA"), volet = M.matiere("resineux", "#7F97A0");
    var d = { objet: false, fond: true };
    this.pave(x1 - x0, 0.3, H, (x0 + x1) / 2, y + 0.15, 0, enduit, 0, d);
    this.pave(x1 - x0, 0.03, 0.55, (x0 + x1) / 2, y - 0.015, 0, pierre, 0, d);
    if (ph) {   // le bas du toit : planche de rive, gouttière de zinc, rangs de tuiles qui montent
      var L = x1 - x0, cx = (x0 + x1) / 2, zinc = M.matiere("acier", "#8E9396"), rive = M.matiere("laque", "#DAD3C4"), tuile = M.matiere("enduit", "#7A4431", { cle: "tuile" }), moi = this;
      this.photo.info.maison = true;
      var so = new T.PlaneGeometry(L, 3.06); so.rotateX(0.5); so.translate(cx, y - 0.56 + 1.53 * Math.cos(0.5) + 0.01, H + 0.095 + 1.53 * Math.sin(0.5)); this.maille(so, M.matiere("laque", "#3A2118"), d).material.side = T.DoubleSide;   // le dessous du toit : pas de jour entre les tuiles
      this.pave(L, 0.5, 0.02, cx, y - 0.25, H - 0.03, rive, 0, d); this.pave(L, 0.025, 0.16, cx, y - 0.5, H - 0.06, rive, 0.003, d);
      var go = new T.CylinderGeometry(0.062, 0.062, L, 18, 1, true, PI / 2, PI); go.rotateZ(PI / 2); go.rotateX(PI); go.translate(cx, y - 0.575, H + 0.055); var gz = this.maille(go, zinc, d); gz.material.side = T.DoubleSide; gz.userData.matiere.side = T.DoubleSide;
      var pas = 0.21, nx = Math.ceil(L / pas), V = [], U = [], I = [], a = 0.5, c0 = Math.cos(a), s0 = Math.sin(a), m = 6;
      for (var r = 0; r < 9; r++) for (var q = 0; q <= nx * m; q++) for (var e = 0; e < 2; e++) {   // chaque rang recouvre le précédent de quelques centimètres
        var xx = x0 + q * pas / m, lo = r * 0.33 + e * 0.37, onde = 0.028 * Math.abs(Math.sin(PI * q / m)) + (e ? 0 : 0.02); V.push(xx, y - 0.56 + lo * c0 - onde * s0, H + 0.1 + lo * s0 + onde * c0); U.push(xx, lo);
      }
      for (r = 0; r < 9; r++) for (q = 0; q < nx * m; q++) { var k = (r * (nx * m + 1) + q) * 2; I.push(k, k + 2, k + 3, k, k + 3, k + 1); }
      var gt = new T.BufferGeometry(); gt.setAttribute("position", new T.Float32BufferAttribute(V, 3)); gt.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); gt.setIndex(I); gt.computeVertexNormals(); tuile.side = T.DoubleSide; this.maille(gt, tuile, d);
    }
    if (fenetreX != null) {
      var w = 1.0, h = 1.25, z = 1.0;
      this.pave(w + 0.16, 0.05, 0.05, fenetreX, y - 0.03, z - 0.05, pierre, 0.004, d);
      this.pave(w, 0.02, h, fenetreX, y - 0.004, z, M.matiere("ecran", "#27323A"), 0, { objet: false, fond: true, ombre: false });
      [[-w / 2 + 0.03, 0.06, h], [w / 2 - 0.03, 0.06, h], [0, 0.05, h]].forEach(function (c) { this.pave(c[1], 0.035, c[2], fenetreX + c[0], y - 0.03, z, blanc, 0.003, d); }, this);
      [[z], [z + h - 0.06], [z + h * 0.5]].forEach(function (c) { this.pave(w, 0.035, 0.06, fenetreX, y - 0.03, c[0], blanc, 0.003, d); }, this);
      [-1, 1].forEach(function (s) {
        for (var i = 0; i < 4; i++) this.pave(0.118, 0.028, h + 0.04, fenetreX + s * (w / 2 + 0.07 + i * 0.122), y - 0.02, z - 0.02, volet, 0.003, d);
        [0.2, h - 0.25].forEach(function (zz) { this.pave(0.46, 0.02, 0.07, fenetreX + s * (w / 2 + 0.255), y - 0.045, z + zz, volet, 0.003, d); }, this);
      }, this);
    }
  };

  // ------------------------------------------------------------ les univers d'intérieur
  // s : la pièce { x0, x1 (mur de la fenêtre), y0 (devant), y1 (mur du fond), z (sol), H } ; b : le meuble { x0…z1 }.
  var DEDANS = {
    // Bibliothèque : le coin lecture du salon.
    salon: function (P, s, b) {
      var fx = b.x0 - 1.05;
      P.meuble("fauteuil", 82, 86, 84, fx, s.y1 - 0.78, s.z, PI + 0.5);
      P.meuble("lampadaire", 40, 40, 158, fx - 0.78, s.y1 - 0.36, s.z, 0);
      P.meuble("tapis", 210, 150, 2, (b.x0 + b.x1) / 2 - 0.55, b.y0 - 1.15, s.z, 0);
      P.tableau(fx - 0.15, s.y1, s.z + 1.5, 0.62, 0.8, 7);
    },
    // Meuble bas : le coin télé.
    tele: function (P, s, b) {
      var w = b.x1 - b.x0, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      if (w >= 0.9) P.tele(cx, cy + 0.05, b.z1, Math.min(w - 0.3, 1.2));
      P.modele("plante_grasse", b.x1 - 0.13, cy, b.z1, 0.2, 1.3);
      P.meuble("fauteuil", 82, 86, 84, b.x0 - 1.15, s.y1 - 1.05, s.z, PI + 0.75);
      P.meuble("lampadaire", 40, 40, 158, b.x0 - 0.5, s.y1 - 0.34, s.z, 0);
      P.meuble("tapis", 230, 160, 2, cx - 0.35, b.y0 - 1.25, s.z, 0);
      P.tableau(b.x0 - 1.3, s.y1, s.z + 1.5, 0.7, 0.55, 9);
    },
    // Étagère murale : au-dessus du canapé.
    canape: function (P, s, b) {
      var cx = (b.x0 + b.x1) / 2, w = Math.max(1.9, Math.min(2.3, b.x1 - b.x0 + 0.7));
      P.meuble("canape", w * 100, 92, 80, cx, s.y1 - 0.5, s.z, PI);
      P.meuble("lampadaire", 40, 40, 158, cx - w / 2 - 0.45, s.y1 - 0.36, s.z, 0);
      P.meuble("tapis", 240, 160, 2, cx, s.y1 - 1.85, s.z, 0);
      P.meuble("tablebasse", 100, 55, 38, cx, s.y1 - 1.75, s.z, 0);
    },
    // Étagère échelle : un coin de chambre ou de bureau.
    lecture: function (P, s, b) {
      var fx = b.x0 - 1.1;
      P.meuble("fauteuil", 82, 86, 84, fx, s.y1 - 0.8, s.z, PI + 0.55);
      P.meuble("pouf", 48, 48, 38, fx + 0.5, s.y1 - 1.65, s.z, 0);
      P.meuble("tapis", 200, 140, 2, fx + 0.45, s.y1 - 1.35, s.z, 0);
      P.tableau(fx, s.y1, s.z + 1.5, 0.6, 0.75, 11);
    },
    // Table basse : devant le canapé.
    salonbas: function (P, s, b) {
      var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, w = Math.max(1.9, Math.min(2.3, b.x1 - b.x0 + 0.9));
      P.meuble("canape", w * 100, 92, 80, cx, s.y1 - 0.5, s.z, PI);
      P.meuble("tapis", (b.x1 - b.x0 + 1.3) * 100, (b.y1 - b.y0 + 1.5) * 100, 2, cx, cy + 0.1, s.z, 0);
      P.meuble("fauteuil", 82, 86, 84, b.x0 - 1.2, cy - 0.15, s.z, -PI / 2 - 0.25);
      P.meuble("lampadaire", 40, 40, 158, cx - w / 2 - 0.45, s.y1 - 0.36, s.z, 0);
      P.tableau(cx, s.y1, s.z + 1.55, 1.0, 0.7, 13);
    },
    // Un meuble dessiné librement : le séjour, sans rien devant lui.
    sejour: function (P, s, b) {
      P.meuble("tapis", (b.x1 - b.x0 + 1.0) * 100, (b.y1 - b.y0 + 1.1) * 100, 2, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, s.z, 0);
      P.meuble("lampadaire", 40, 40, 158, b.x0 - 0.9, s.y1 - 0.36, s.z, 0);
      P.tableau(b.x0 - 0.95, s.y1, s.z + 1.5, 0.62, 0.8, 5);
    },
    // Bureau : la chaise, l'ordinateur, de quoi travailler.
    bureau: function (P, s, b) {
      var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, w = b.x1 - b.x0;
      P.meuble("chaise", 46, 52, 86, cx - 0.05, b.y0 - 0.12, s.z, 0.22);
      P.objet("ordinateur_portable", cx, cy + 0.03, b.z1, { rot: 0 });
      P.modele("plante_grasse", b.x1 - 0.16, cy + 0.08, b.z1, 0.2, 0.7);
      if (w > 1.0) P.objet("crayon_papier", cx - 0.42, cy - 0.05, b.z1, { rot: 0.5 });
      P.meuble("tapis", 180, 130, 2, cx, b.y0 - 0.25, s.z, 0);
      P.tableau(cx - 0.3, s.y1, s.z + 1.5, 0.52, 0.66, 7);
      P.tableau(cx + 0.38, s.y1, s.z + 1.42, 0.4, 0.5, 15);
    },
    // Banc : l'entrée de la maison.
    entree: function (P, s, b) {
      var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, w = b.x1 - b.x0;
      P.pateres(cx, s.y1, s.z + 1.62, Math.max(0.6, Math.min(1.1, w * 0.8)));
      P.miroir(b.x0 - 0.75, s.y1, s.z + 1.45, 0.3);
      P.coussin(b.x0 + 0.24, cy, b.z1, 0.36, "#B8C2B0", 0.15);
      P.objet("bottes", b.x1 + 0.3, s.y1 - 0.22, s.z, { rot: 0.2 });
      if (P.photo) P.photo.info.paillasson(cx + 0.2, b.y0 - 0.66, s.z);
      else P.meuble("tapis", 150, 80, 2, cx, b.y0 - 0.62, s.z, 0, { style: "industriel" });
    },
    // Établi : l'atelier, ses outils au mur et sous la main.
    atelier: function (P, s, b) {
      var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, w = b.x1 - b.x0;
      var pa = P.meuble("panneau", Math.max(80, Math.min(160, w * 100 - 10)), 6, 75, cx, s.y1 - 0.03, b.z1 + 0.28, PI);
      if (pa && P.photo) pa.userData.plan = [0, -1, 0, s.y1];
      P.meuble("rayonnage", 100, 40, 185, b.x0 - 1.25, s.y1 - 0.22, s.z, PI);
      P.objet("perceuse_visseuse", cx - w * 0.28, cy + 0.02, b.z1, { rot: 0.5 });
      P.objet("rabot", cx + w * 0.05, cy - 0.06, b.z1, { rot: -0.3 });
      P.objet("serre_joint", cx + w * 0.3, cy + 0.05, b.z1, { rot: 1.2 });
      P.objet("metre", cx - w * 0.08, cy + 0.12, b.z1, { rot: 2 });
      P.objet("treteaux", b.x0 - 1.2, b.y0 - 1.3, s.z, { rot: 0.35 });
      P.objet("planches", b.x0 - 1.2, b.y0 - 1.3, s.z + 0.74, { rot: 0.35 });
      P.objet("seau", b.x1 + 0.45, b.y0 - 0.1, s.z, { rot: 1 });
      P.objet("escabeau", b.x1 + 0.85, s.y1 - 0.5, s.z, { rot: PI / 2 });
    }
  };

  // ------------------------------------------------------------ les univers du jardin
  // j : { fond (y de la clôture ou du mur) } ; b : le projet.
  function verdure(P, j, b, graine) {   // des buissons le long de la clôture, un arbre derrière elle
    if (P.photo) {   // les deux qui encadrent le projet, puis quelques-uns au hasard, plus loin
      var g = graineur(graine), i = 0; P.photo.info.buisson(b.x0 - 0.23, j.fond - 0.55, 0.95, 0); P.photo.info.buisson(b.x1 + 6.2, j.fond - 0.55, 1, 1);
      [b.x0 - 3.4, b.x0 - 6.6, b.x1 + 9.8, b.x1 + 13].forEach(function (x) { P.photo.info.buisson(x + g(), j.fond - 0.6 - g() * 0.15, 0.85 + g() * 0.35, i++, 0.9 + g() * 0.25); });
      return;
    }
    var h = graineur(graine), x = b.x0 - 4.2;
    while (x < b.x1 + 4) {
      var r = 0.45 + h() * 0.3, haut = 0.8 + h() * 0.55;
      if (x + r < b.x0 - 0.5 || x - r > b.x1 + 0.5) P.buisson(x, j.fond - r * 0.95, r, haut, Math.round(h() * 90) + 3, h() > 0.5 ? "sombre" : "vert");
      x += r * 2 + 0.5 + h() * 1.3;
    }
    P.arbre(b.x0 - 2.6, j.fond + 1.6, 4.6, graine + 2);
    P.arbre(b.x1 + 3.2, j.fond + 2.4, 5.4, graine + 9);
  }
  var DEHORS = {
    jardin: function (P, j, b) { verdure(P, j, b, 5); },
    // Bac potager : la terre, les jeunes plants, la brouette et la bêche.
    potager: function (P, j, b) {
      verdure(P, j, b, 5);
      var e = 0.03, z = b.z1 - 0.06;
      P.terre(b.x0 + e, b.y0 + e, b.x1 - e, b.y1 - e, z, "#4B3A2B", 0.012);
      P.plants(b.x0 + 0.1, b.y0 + 0.1, b.x1 - 0.1, b.y1 - 0.1, z, 7);
      if (P.photo) P.objet("brouette", b.x0 - 0.95, b.y1 + 0.85, 0, { rot: 0.5 }); else P.objet("brouette", b.x0 - 1.45, b.y0 - 0.35, 0, { rot: 0.6 });
      P.objet("sac_terre", b.x1 + 0.5, b.y1 - 0.1, 0, { rot: -0.3 });
      P.objet("beche", b.x1 + 0.28, b.y0 + 0.2, 0.02, { rot: PI / 2 + 0.2 });
      P.objet("seau", b.x1 + 0.55, b.y0 - 0.45, 0, { rot: 0.8 });
    },
    // Composteur : le fond du jardin, la haie, de quoi le remplir.
    fondjardin: function (P, j, b) {
      P.haie(b.x0 - 5, j.fond - 0.35, b.x1 + 5, j.fond - 0.35, 1.5, 0.6, 3);
      P.arbre(b.x0 - 2.4, j.fond + 1.6, 5, 4);
      P.terre(b.x0 + 0.04, b.y0 + 0.04, b.x1 - 0.04, b.y1 - 0.04, b.z0 + (b.z1 - b.z0) * 0.6, "#3F3226", 0.03);
      if (P.photo) P.objet("brouette", b.x0 - 1.0, b.y1 + 0.55, 0, { rot: 0.5 }); else P.objet("brouette", b.x0 - 1.4, b.y0 - 0.5, 0, { rot: 0.5 });
      P.objet("pelle", b.x1 + 0.35, b.y0 + 0.1, 0.01, { rot: PI / 2 - 0.2 });
      P.objet("sac_dechets", b.x1 + 0.6, b.y1 - 0.15, 0, { rot: 0.4 });
    },
    // Poulailler : le coin des poules, eau et grain à portée.
    enclos: function (P, j, b) {
      verdure(P, j, b, 8);
      P.objet("bassine", b.x0 - 0.41, b.y0 - 0.2, 0, {});
      P.objet("seau", b.x0 - 0.74, b.y0 + 0.3, 0, { rot: 0.7 });
      if (!P.photo) P.objet("sac", b.x1 + 0.55, b.y1 - 0.2, 0, { rot: -0.4 });
    },
    // Abri à bûches : adossé à la maison.
    maison: function (P, j, b) {
      P.maison(b.x0 - 7, b.x1 + 7, j.fond, P.photo ? b.x1 + 1.55 : b.x0 - 1.7);
      P.buisson(b.x1 + (P.photo ? 3.1 : 1.5), j.fond - 0.6, 0.55, 1.0, 5, "sombre");
      P.buisson(b.x0 - 3.6, j.fond - 0.65, 0.6, 1.15, 12, "vert");
      if (P.photo) P.objet("brouette", b.x1 + 1.5, j.fond - 1.0, 0, { rot: 2.0 }); else P.objet("brouette", b.x1 + 1.25, b.y0 - 0.5, 0, { rot: 2.6 });
    },
    // Car-port : contre la maison, la haie sur le côté.
    allee: function (P, j, b) {
      P.maison(b.x0 - 7, b.x1 + 7, j.fond, null);
      P.haie(b.x1 + 1.3, j.fond - 0.3, b.x1 + 1.3, b.y0 - 3, 1.6, 0.7, 6);
      P.buisson(b.x0 - 1.6, j.fond - 0.7, 0.6, 1.1, 9, "vert");
    }
  };

  // ------------------------------------------------------------ branchement
  // Ce que la coquille de l'atelier garde, et ses matières, pour ce modèle (voir atelier3d.js, construire).
  function options(modele, nom) {
    var D = {}; (modele.decors || []).forEach(function (d) { D[d.nom] = d; });
    var p = D.piece || {}, j = D.jardin || {};
    var sansPose = { tele: 1, bureau: 1, entree: 1, atelier: 1 }[p.univers];   // rien de l'ancien décor sur ces meubles
    return {
      sol: p.sol || "parquet", plante: p.univers !== "atelier", fondu: true, mur: p.mur === "brique" ? ["brique", "#A65F4A"] : p.teinte ? ["mur", p.teinte] : null, gazon: "#5B7339", cloture: "pin",
      garder: function (g) {
        if (nom && g.decor !== nom) return false;   // l'autre décor ne se montre pas ici : inutile de le fabriquer
        if (g.decor === "piece") return !g.objet || (g.etape === 99 && !sansPose);   // le tapis, le tableau, la plante : remplacés
        if (g.decor === "jardin") return !g.objet && !((j.univers === "maison" || j.univers === "allee") && g.plan);   // massifs et arbre remplacés ; pas de clôture devant la maison
        return true;
      }
    };
  }
  function boite(m) { return { x0: m[0][0], y0: m[0][1], z0: m[0][2], x1: m[1][0], y1: m[1][1], z1: m[1][2] }; }
  // Rend la boîte à cadrer : le meuble et ce qui l'entoure de près (au plus 1,1 m de chaque côté).
  function poser(M, modele, parent, nom, photo) {
    var cadre = null;
    (modele.decors || []).forEach(function (d) {
      if (!d.meuble || (nom && d.nom !== nom)) return;
      var P = new Pose(M, parent, d.nom, photo), b = boite(d.meuble);
      try {
        if (d.nom === "piece" && d.salle) { (DEDANS[d.univers] || DEDANS.sejour)(P, d.salle, b); if (photo) photo.info.garnir(P, d.salle, b, d.univers); }
        else if (d.nom === "jardin") (DEHORS[d.univers] || DEHORS.jardin)(P, { fond: d.cloture }, b);
      } catch (e) { if (window.console) console.error("univers", d.univers, e); }
      var m = new T.Box3(new T.Vector3(b.x0, b.y0, b.z0), new T.Vector3(b.x1, b.y1, b.z1)), large = m.clone().expandByScalar(1.1);
      if (d.salle) { large.max.y = d.salle.y1; large.min.z = d.salle.z; m.min.z = d.salle.z; } else { large.min.z = 0; m.min.z = Math.min(m.min.z, 0); }
      if (!P.cadre.isEmpty()) m.union(P.cadre.intersect(large));
      cadre = m;
    });
    return cadre;
  }
  A.Univers = { options: options, poser: poser, Pose: Pose };
})(window.Aplomb3D);
