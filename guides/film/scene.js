// La 3D d'un film de tutoriel : le lieu (mur, sol, plafond, établi), les éléments du scénario et les outils de la
// bibliothèque, tenus par le bon bout. FilmScene.creer(toile, film) rend { pret, montrer(etat), vue(etat) }.
// film.js dit où est chaque chose à chaque instant ; ici on ne fait que la dessiner. Mètres dans la 3D, millimètres dans le film.
"use strict";
var FilmScene = (function () {
  var A = window.Aplomb3D, T = window.THREE;
  function v3(a) { return new T.Vector3(a[0], a[1], a[2]); }
  function mat2(V, s, o) { var p = String(s || "mat|#cccccc").split("|"); return V.matiere(p[0], p[1] || null, o); }
  function doux(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  // Le moteur décide lui-même de ce qu'il montre, maille par maille (murs vus de dos, étapes) : on passe par son drapeau.
  function voir(m, oui) { if (m.isMesh) { m.userData.etape = oui ? 0 : 1000; m.userData.fin = 1000; } else m.visible = oui; }

  // ------------------------------------------------------------ un seul objet d'un modèle qui en montre plusieurs
  function seul(o, F, k) {
    var rle = F.objets.rle, ir = 0, reste = rle[0];
    BiblioPhoto.mailles(o).forEach(function (m) {
      var a = m.geometry, n = a.attributes.position.count, bon = new Uint8Array(n);
      for (var i = 0; i < n; i++) { while (!reste) { ir += 2; reste = rle[ir]; } reste--; bon[i] = rle[ir + 1] === k ? 1 : 0; }
      var ix = a.index, idx = [], g = new T.BufferGeometry();
      for (var f = 0; f < ix.count; f += 3) if (bon[ix.getX(f)] && bon[ix.getX(f + 1)] && bon[ix.getX(f + 2)]) idx.push(ix.getX(f), ix.getX(f + 1), ix.getX(f + 2));
      for (var nom in a.attributes) g.setAttribute(nom, a.attributes[nom]);
      g.setIndex(idx); m.geometry = g; if (!idx.length) m.visible = false;
    });
  }
  // garde : les seules mailles à montrer, par leur nom (un chiffon et non la pile de trois du modèle).
  function modele(V, b, k, prive, garde, ech) {   // ech : à une autre échelle (un chiffon plié dans la main)
    return Promise.all([Biblio.charger(V, b, prive), k != null && window.BiblioPhoto ? BiblioPhoto.lire(b) : null]).then(function (r) {
      if (!r[0]) return null; var o = r[0].objet;
      if (k != null && r[1] && r[1].objets) seul(o, r[1], k);
      if (garde) { var re = new RegExp(garde), trop = []; o.traverse(function (m) { if (m.isMesh && !re.test(m.name || "")) trop.push(m); }); trop.forEach(function (m) { m.parent.remove(m); }); }
      if (ech) o.scale.multiplyScalar(ech);
      o.updateMatrixWorld(true); return o;
    }, function () { return null; });
  }
  // Les points d'un modèle (mètres), avec la matière de chacun.
  function points(o, tous) {
    var l = [], p = new T.Vector3();
    o.traverse(function (m) {
      if (!m.isMesh || !m.visible) return; var g = m.geometry, ps = g.attributes.position, ix = g.index, vus = {}, nom = m.name || (m.material && m.material.name) || "";
      var n = ix ? ix.count : ps.count, pas = tous ? 1 : Math.max(1, Math.floor(n / 6000));
      for (var f = 0; f < n; f += pas) { var i = ix ? ix.getX(f) : f; if (vus[i]) continue; vus[i] = 1; p.fromBufferAttribute(ps, i).applyMatrix4(m.matrixWorld); l.push([p.x, p.y, p.z, nom]); }
    });
    return l;
  }
  function centre(l) { var c = [0, 0, 0]; l.forEach(function (p) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }); var n = l.length || 1; return [c[0] / n, c[1] / n, c[2] / n]; }
  // Le grand axe d'un nuage de points, vu de dessus.
  function grandAxe(l) {
    var c = centre(l), xx = 0, xy = 0, yy = 0; l.forEach(function (p) { var x = p[0] - c[0], y = p[1] - c[1]; xx += x * x; xy += x * y; yy += y * y; });
    var a = 0.5 * Math.atan2(2 * xy, xx - yy); return [Math.cos(a), Math.sin(a), 0];
  }
  // Le repère de travail d'un outil : p son point de travail, m vers le manche, d son dessus (voir OUTILS dans film.js).
  function repere(o, d) {
    if (d.droit) return { sorte: "droit", p: v3(d.droit.p).multiplyScalar(0.001), m: v3(d.droit.m).normalize(), d: v3(d.droit.d).normalize() };
    var l = points(o), bb = new T.Box3(); l.forEach(function (p) { bb.expandByPoint(new T.Vector3(p[0], p[1], p[2])); });
    var c = centre(l), z = new T.Vector3(0, 0, 1), m, p;
    function bout(ens, axe, sens, eps) {   // le bout d'un ensemble de points dans une direction
      var ext = sens > 0 ? -1e9 : 1e9; ens.forEach(function (q) { var s = q[0] * axe[0] + q[1] * axe[1]; ext = sens > 0 ? Math.max(ext, s) : Math.min(ext, s); });
      return centre(ens.filter(function (q) { return Math.abs(q[0] * axe[0] + q[1] * axe[1] - ext) < eps; }));
    }
    if (d.patin) { var s = bb.getSize(new T.Vector3()); m = s.x >= s.y ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0); return { sorte: "patin", p: d.masse ? new T.Vector3(c[0], c[1], bb.min.z) : new T.Vector3((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, bb.min.z), m: m, d: z, long: Math.max(s.x, s.y) }; }
    if (d.bout === "x-") { p = bout(l, [1, 0], -1, 0.003); return { sorte: "bout x-", p: v3(p), m: new T.Vector3(1, 0, 0), d: z }; }
    if (d.tete) {
      var re = new RegExp(d.tete), tete = l.filter(function (q) { return re.test(q[3]); }), reste = l.filter(function (q) { return !re.test(q[3]); });
      if (tete.length && reste.length) {
        var ct = centre(tete), cr = centre(reste); m = new T.Vector3(cr[0] - ct[0], cr[1] - ct[1], 0);
        if (m.length() < 0.004) { var ga = grandAxe(l); m.set(ga[0], ga[1], 0); } m.normalize();
        if (d.frappe) {   // la face qui frappe : le côté court de la tête ; elle regarde le support
          var f = new T.Vector3().crossVectors(z, m), a = 0, b = 0; tete.forEach(function (q) { var s2 = (q[0] - ct[0]) * f.x + (q[1] - ct[1]) * f.y; a = Math.max(a, s2); b = Math.min(b, s2); });
          var cote = d.frappe === 2 ? (a > -b ? 1 : -1) : (a <= -b ? 1 : -1), e = cote > 0 ? a : -b; f.multiplyScalar(cote);
          return { sorte: "frappe", p: new T.Vector3(ct[0], ct[1], ct[2]).addScaledVector(f, e), m: m, d: f.clone().negate(), frappe: true };
        }
        if (d.bord) { p = bout(tete, [m.x, m.y], -1, 0.0025); return { sorte: "bord de tête", p: v3(p), m: m, d: z }; }
        var zmin = 1e9; tete.forEach(function (q) { zmin = Math.min(zmin, q[2]); }); return { sorte: "sous la tête", p: new T.Vector3(ct[0], ct[1], zmin), m: m, d: z };
      }
    }
    // À défaut : le grand axe de l'outil ; le bout qui travaille est le plus fin (ou le plus gros si « gros »).
    var g = grandAxe(l), la = function (sens) { var q = bout(l, g, sens, 0.02), ens = l.filter(function (x) { return Math.abs((x[0] - q[0]) * g[0] + (x[1] - q[1]) * g[1]) < 0.03; }), w = 0; ens.forEach(function (x) { w = Math.max(w, Math.abs(-(x[0] - q[0]) * g[1] + (x[1] - q[1]) * g[0])); }); return w; };
    var sensB = (la(1) < la(-1)) === !d.gros ? 1 : -1; p = bout(l, g, sensB, 0.003);
    return { sorte: "grand axe" + (d.tete ? " (tête introuvable)" : ""), p: v3(p), m: new T.Vector3(-g[0] * sensB, -g[1] * sensB, 0), d: z };
  }

  // ------------------------------------------------------------ la scène
  function creer(toile, film, o) {
    o = o || {};
    var V = A && A.creer(toile, {}); if (!V) return null;
    var S = film.supports, lieu = film.lieu || {}, monde = new T.Group(), reperes = {}, els = {}, places = {}, outils = {}, attente = [];
    V.ajouter(monde);
    // Une matière à soi (pour s'effacer, changer de teinte, porter un masque) : copiée avant que ses images soient
    // chargées, elle resterait unie. Le jumeau reprend donc les images de sa matière d'origine dès qu'elles arrivent.
    var jumeaux = [], relance = null;
    function jumeau(m) {
      var c = m.clone(); if (m.userData.famille && !(m.userData.jumeau)) { c.userData.jumeau = true; jumeaux.push({ c: c, s: m, c0: m.color.clone(), fin: Date.now() + 12000 }); if (!relance) relance = setInterval(suivreImages, 200); }
      return c;
    }
    function suivreImages() {
      var neuf = false;
      jumeaux = jumeaux.filter(function (j) {
        var c = j.c, s = j.s, change = false;
        ["normalMap", "roughnessMap", "aoMap", "metalnessMap", "map"].forEach(function (k) {
          if (!s[k] || c[k]) return; c[k] = s[k]; change = true;
          if (k === "normalMap") c.normalScale.copy(s.normalScale).multiplyScalar(c.userData.relief != null ? c.userData.relief : 1);
          if (k === "aoMap") c.aoMapIntensity = s.aoMapIntensity;
          if (k === "map") { var t = c.userData.teinte = new T.Color(s.color.r / Math.max(1e-4, j.c0.r), s.color.g / Math.max(1e-4, j.c0.g), s.color.b / Math.max(1e-4, j.c0.b)); c.color.multiply(t); }   // l'image a sa propre teinte moyenne
        });
        if (change) { c.needsUpdate = true; neuf = true; }
        return Date.now() < j.fin && !(c.map && c.normalMap && c.roughnessMap);
      });
      if (!jumeaux.length && relance) { clearInterval(relance); relance = null; }
      if (neuf) V.redessiner();
    }
    function teinter(m, c1, c2, k) { m.color.copy(c1).lerp(c2, k); if (m.userData.teinte) m.color.multiply(m.userData.teinte); }
    function maille(g, m, d) { var x = V.maille(g.attributes.uv ? g : A.deplier(g), m, d || {}); return x; }
    function enMetres(g) { g.deleteAttribute("uv"); return A.deplier(g); }   // une forme ronde : l'image se pose à sa vraie taille au lieu de s'enrouler autour de l'axe
    // Le repère d'un support : x = u, y = v, z = w.
    Object.keys(S).forEach(function (n) {
      var s = S[n], g = new T.Group(); g.matrixAutoUpdate = false;
      g.matrix.makeBasis(v3(s.u), v3(s.v), v3(s.w)).setPosition(s.o[0] / 1000, s.o[1] / 1000, s.o[2] / 1000); g.updateMatrixWorld(true); monde.add(g); reperes[n] = g;
    });
    var utilises = {}; Object.keys(film.elements).forEach(function (n) { utilises[film.elements[n].sur] = 1; }); film.cadres.forEach(function (c) { utilises[c.sur] = 1; });

    // ---------------------------------------------------------- le lieu
    var H = (lieu.h || 2500) / 1000, dehors = lieu.sorte === "dehors", L = (lieu.larg || 3600) / 1000, P = (lieu.prof || 2600) / 1000;
    function plaque(w, d, h, x, y, z, m, dr) { var b = maille(A.pave(w, d, h, 0), m, dr || { ombre: false }); b.position.set(x, y, z); monde.add(b); return b; }
    if (dehors) {
      // fosse : le terrain est creusé (u, v : l'emprise ; prof : la profondeur ; terre : la matière des parois). Un trou de
      // poteau se dit pareil, dans la liste. Ce que l'on enlève est un élément posé dans la fosse (une boîte de gazon, de terre).
      var herbe = mat2(V, lieu.sol || "gazon|#7C9A55"), X0 = -4.5, X1 = 4.5, Y0 = -4.7, Y1 = 2.3, us = [X0, X1], vs = [Y0, Y1], F = [].concat(lieu.fosse || []).map(function (f) { return { x0: f.u[0] / 1000, x1: f.u[1] / 1000, y0: f.v[0] / 1000 - 1, y1: f.v[1] / 1000 - 1, p: (f.prof || 300) / 1000, m: mat2(V, f.terre || lieu.terre || "terre|#7A5A3E") }; });
      F.forEach(function (f) { us.push(f.x0, f.x1); vs.push(f.y0, f.y1); });
      if (!F.length) plaque(9, 7, 0.1, 0, -1.2, -0.05, herbe);
      else {
        us.sort(function (a, b) { return a - b; }); vs.sort(function (a, b) { return a - b; });
        for (var iv = 1; iv < vs.length; iv++) for (var iu = 1, de0 = us[0]; iu < us.length; iu++) {   // des bandes de terrain, coupées là où l'on a creusé
          var my = (vs[iv] + vs[iv - 1]) / 2, creuse = function (x) { return F.some(function (f) { return x > f.x0 && x < f.x1 && my > f.y0 && my < f.y1; }); }, ici = creuse((us[iu] + us[iu - 1]) / 2), apres = iu + 1 < us.length && creuse((us[iu + 1] + us[iu]) / 2);
          if (vs[iv] - vs[iv - 1] < 1e-4) continue; if (ici) { de0 = us[iu]; continue; }
          if (iu + 1 === us.length || apres) { if (us[iu] - de0 > 1e-4) plaque(us[iu] - de0, vs[iv] - vs[iv - 1], 0.1, (us[iu] + de0) / 2, my, -0.05, herbe); de0 = us[iu]; }
        }
        F.forEach(function (f) {
          var l = f.x1 - f.x0, h = f.y1 - f.y0, cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2, e = 0.06, zb = -0.012;   // les parois affleurent sous l'herbe
          plaque(l + 2 * e, h + 2 * e, 0.05, cx, cy, -f.p - 0.025, f.m, {});
          plaque(l + 2 * e, e, f.p + zb, cx, f.y1 + e / 2, (zb - f.p) / 2, f.m); plaque(l + 2 * e, e, f.p + zb, cx, f.y0 - e / 2, (zb - f.p) / 2, f.m);
          plaque(e, h, f.p + zb, f.x0 - e / 2, cy, (zb - f.p) / 2, f.m); plaque(e, h, f.p + zb, f.x1 + e / 2, cy, (zb - f.p) / 2, f.m);
        });
      }
      if ((utilises.mur || lieu.mur) && !lieu.sans_mur) plaque(L + 1.4, 0.24, H + 0.4, 0, 0.12, (H + 0.4) / 2, mat2(V, lieu.mur || "enduit|#E4DCCB"));
      V.lumiere({ soleil: [-0.8, -1, 1.5], soleilI: 2.6, soleilC: [1, 0.96, 0.9], cielI: 1.15, env: 0.4, rebond: 0.5, sol: [0.5, 0.55, 0.42] });
    } else {
      plaque(L, P, 0.1, 0, -P / 2, -0.05, mat2(V, lieu.sol || "parquet|#B38455"), { ombre: false, plan: [0, 0, 1, 0.01] });
      plaque(L, 0.2, H, 0, 0.1, H / 2, mat2(V, lieu.mur || "mur|#EDE8DD"));
      // un mur de retour à droite : l'angle de la pièce donne la profondeur ; il s'efface si l'on passe derrière
      if (!lieu.sans_retour) plaque(0.2, P + 0.2, H, L / 2 + 0.1, -P / 2 + 0.1, H / 2, mat2(V, lieu.mur || "mur|#EDE8DD"), { ombre: false, plan: [-1, 0, 0, L / 2 + 0.1] });
      // un mur de retour à gauche, seulement si l'on y travaille : lui aussi s'efface quand on passe derrière
      if (utilises.mur_g) {   // il tourne le dos à la fenêtre : il rend un peu de la lumière de la pièce, sinon il serait gris
        var mg = mat2(V, lieu.mur || "mur|#EDE8DD").clone(); mg.emissive = mg.color.clone(); mg.emissiveIntensity = 0.34;
        plaque(0.2, P + 0.2, H, -L / 2 - 0.1, -P / 2 + 0.1, H / 2, mg, { ombre: false, plan: [1, 0, 0, L / 2 + 0.1] });
      }
      if (!lieu.sans_plinthe) plaque(L, 0.012, 0.08, 0, -0.006, 0.04, V.matiere("laque", "#F4F2EC"), {});
      // le plafond s'efface quand on regarde la pièce d'au-dessus
      if (utilises.plafond || lieu.plafond) plaque(L, P, 0.1, 0, -P / 2, H + 0.05, mat2(V, lieu.plafond_mat || "mur|#E9E5DC"), { ombre: false, plan: [0, 0, -1, H] });
      // Sous un plafond, la lumière vient du sol qui la renvoie : sans ce rebond le plafond serait gris.
      // Le jour entre par la gauche, bas sur le mur : il rase la surface (le relief d'un enduit, l'épaisseur d'un outil
      // se lisent par leur ombre) ; une fenêtre hors champ éclaire plus fort ce qui est près d'elle, la pièce s'assombrit vers le fond.
      var jour = [{ p: [-2.5, -1.5, Math.min(1.7, H - 0.5)], c: [1, 0.95, 0.86], i: 5.5, portee: 8, baisse: 1.6 }];
      if (utilises.plafond) V.lumiere({ soleil: [-1.15, -0.85, 1.0], soleilI: 2.0, soleilC: [1, 0.94, 0.86], cielI: 0.7, env: 0.3, rebond: 0.95, sol: [0.9, 0.87, 0.82], rebonds: jour, rebondsI: 1 });
      else V.lumiere({ soleil: [-1.15, -0.85, 1.0], soleilI: 2.3, soleilC: [1, 0.94, 0.86], cielI: 0.7, env: 0.27, rebond: 0.42, sol: [0.6, 0.56, 0.5], rebonds: jour, rebondsI: 1 });
    }
    if (utilises.etabli) {   // un établi devant le mur : plateau de hêtre, quatre pieds, une traverse
      var se = S.etabli, zt = se.o[2] / 1000, ye = se.o[1] / 1000, bois = V.matiere("chenefil", "#D2B48C"), pied = V.matiere("resineux", "#C9A878");
      plaque(1.7, 0.75, 0.04, 0, ye, zt - 0.02, bois, {});
      [[-0.78, -0.3], [0.78, -0.3], [-0.78, 0.3], [0.78, 0.3]].forEach(function (c) { plaque(0.07, 0.07, zt - 0.04, c[0], ye + c[1], (zt - 0.04) / 2, pied, {}); });
      plaque(1.5, 0.04, 0.09, 0, ye + 0.3, zt * 0.32, pied, {});
    }

    // ---------------------------------------------------------- les éléments
    function chemin(pts, fait) {   // des segments bout à bout : fait(longueur, angle) rend la maille d'un segment, posée à son origine
      var l = [], s = 0;
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], d = [b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)], len = Math.hypot(d[0], d[1], d[2]); if (len < 0.01) continue;
        var m = fait(len / 1000), g = new T.Group(); g.position.set(a[0] / 1000, a[1] / 1000, (a[2] || 0) / 1000);
        g.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), new T.Vector3(d[0] / len, d[1] / len, d[2] / len)); g.add(m); l.push({ g: g, m: m, s0: s, s1: s + len }); s += len;
      }
      return { segs: l, L: s };
    }
    function barre(w, h, m) { return function (len) { var g = new T.BoxGeometry(1, w, h); g.translate(0.5, 0, h / 2); var x = maille(g, m, { ombre: false }); x.scale.x = len; x.userData.len = len; return x; }; }
    function rond(d, m) { return function (len) { var g = new T.CylinderGeometry(d / 2, d / 2, 1, 14, 1).rotateZ(Math.PI / 2); g.translate(0.5, 0, 0); var x = maille(g, m, {}); x.scale.x = len; x.userData.len = len; return x; }; }
    function avancer(c, part) { var s = part * c.L; c.segs.forEach(function (x) { var k = (s - x.s0) / (x.s1 - x.s0); x.g.visible = k > 0.001; if (k > 0.001) x.m.scale.x = x.m.userData.len * Math.min(1, k); }); }
    var noir = new T.MeshBasicMaterial({ color: 0x17120e });
    var FAIRE = {
      boite: function (e, g) { var m = maille(A.pave(e.l / 1000, e.h / 1000, e.ep / 1000, (e.r || 0) / 1000), mat2(V, e.mat, e.fil ? { tourne: true } : null), e.ombre === false ? { ombre: false } : {}); m.position.z = e.ep / 2000; g.add(m); },
      halo: function (e, g) {
        var P = [0, 0, 0], C = [1, 1, 1, 0.8], I = [], N = 48, k, q, R = [0.35, 0.7, 1], O = [0.5, 0.16, 0];
        for (k = 0; k < 3; k++) for (q = 0; q < N; q++) { P.push(Math.cos(q / N * 2 * Math.PI) * R[k] * e.d / 2000, Math.sin(q / N * 2 * Math.PI) * R[k] * e.d / 2000, 0); C.push(1, 1, 1, O[k]); }
        for (q = 0; q < N; q++) { var s = (q + 1) % N; I.push(0, 1 + q, 1 + s); for (k = 0; k < 2; k++) { var a = 1 + k * N; I.push(a + q, a + N + q, a + N + s, a + q, a + N + s, a + s); } }
        var geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute("color", new T.BufferAttribute(new Float32Array(C), 4)); geo.setIndex(I); geo.computeVertexNormals();
        var m = new T.MeshBasicMaterial({ color: new T.Color(e.couleur || "#FFE08A"), vertexColors: true, transparent: true, depthWrite: false }); m.userData.voile = true;
        var x = V.maille(geo, m, { ombre: false, recoit: false }); x.position.z = 0.001; x.renderOrder = 2; g.add(x);
      },
      // Des feuilles mortes : chacune est pointue, pliée le long de sa nervure et recourbée, jetée au hasard dans l × h × ep.
      feuilles: function (e, g) {
        var P = [], C = [], n = e.nb || 40, ta = (e.taille || 60) / 1000, s = (e.graine || 7) * 9301 % 233280, tons = ["#8A5A2B", "#A9743A", "#6E4A28", "#B98A45", "#7C6A34", "#94602E"].map(function (c) { return new T.Color(c); });
        function r() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
        for (var i = 0; i < n; i++) {
          var L = ta * (0.7 + 0.6 * r()), W = L * (0.24 + 0.1 * r()), arc = L * (0.1 + 0.3 * r()), pli = 0.25 + 0.5 * r(), c = tons[Math.floor(r() * tons.length)], q = new T.Quaternion().setFromEuler(new T.Euler((r() - 0.5) * 1.1, (r() - 0.5) * 1.1, r() * 6.283));
          var o = new T.Vector3((r() - 0.5) * e.l / 1000, (r() - 0.5) * e.h / 1000, 0.006 + r() * (e.ep || 20) / 1000), N = 6;
          function pt(k, cote) { var x = k / N, w = W * Math.pow(Math.sin(Math.PI * Math.min(1, x * 0.94 + 0.03)), 0.8); return new T.Vector3((x - 0.5) * L, cote * w, Math.sin(Math.PI * x) * arc + Math.abs(cote) * w * pli - arc / 2).applyQuaternion(q).add(o); }
          for (var k = 0; k < N; k++) [-1, 1].forEach(function (m) {
            var a = pt(k, 0), b = pt(k + 1, 0), d = pt(k + 1, m), f = pt(k, m);
            (m > 0 ? [a, b, d, a, d, f] : [a, d, b, a, f, d]).forEach(function (v) { P.push(v.x, v.y, v.z); var t = 0.82 + 0.18 * (k % 2); C.push(c.r * t, c.g * t, c.b * t); });
          });
        }
        var geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute("color", new T.BufferAttribute(new Float32Array(C), 3)); geo.computeVertexNormals();
        g.add(maille(geo, new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85, side: T.DoubleSide }), {}));
      },
      // Un papier collé qui s'enroule en se détachant. s : la longueur depuis le bout que l'on tire ; le rouleau grossit à
      // mesure (une spirale lâche), sa face en dedans, son envers en dehors.
      pelure: function (e, g) {
        var L = e.l / 1000, H = e.h / 1000, sig = e.sens === "bas" ? -1 : 1, w0 = (e.ep || 0.4) / 1000, pas = (e.pas || 53) / 1000, raies = [].concat(e.raies || "#C9D3BF").map(function (c) { return new T.Color(c); });
        var nc = Math.max(1, Math.round(L / pas)), nr = Math.min(260, Math.max(12, Math.ceil(e.h / 9))), n = (nr + 1) * nc * 2, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = [], i, j, q;
        for (j = 0; j <= nr; j++) for (i = 0; i < nc; i++) for (q = 0; q < 2; q++) {
          var a = ((j * nc + i) * 2 + q), c = raies[(i + (e.decale || 0)) % raies.length]; P[a * 3] = (i + q) * L / nc - L / 2; C[a * 3] = c.r; C[a * 3 + 1] = c.g; C[a * 3 + 2] = c.b;
          if (j < nr && !q) { var b = a + 1, d = a + nc * 2, f = d + 1; if (sig > 0) I.push(a, b, f, a, f, d); else I.push(a, f, b, a, d, f); }
        }
        var geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setAttribute("normal", new T.BufferAttribute(N, 3)); geo.setAttribute("color", new T.BufferAttribute(C, 3)); geo.setIndex(I);
        var face = new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.92 }), dos = new T.MeshStandardMaterial({ color: new T.Color(e.dos || "#EFE8D6"), roughness: 0.95, side: T.BackSide });
        [face, dos].forEach(function (m) { var x = V.maille(geo, m, {}); x.frustumCulled = false; g.add(x); });
        var r0 = 0.013, k = 0.0036, avant = -1, blanc = new T.Color(0xffffff), eau = new T.Color(e.mouille || "#C2B79E");
        return function (x) {
          face.color.copy(blanc).lerp(eau, x.ton || 0); var p = Math.min(1, x.part || 0); if (p === avant) return; avant = p;
          var D = p * H, R = Math.sqrt(r0 * r0 + D * k / Math.PI), pli = sig * (D - H / 2), rb = 0.02, fin = 0.92 * Math.PI;
          for (var j = 0; j <= nr; j++) {
            var s = j / nr * H, y, w, ny = 0, nw = 1;
            if (s >= D) { y = sig * (s - H / 2); w = w0; }
            else if (e.rabat) { var th = Math.min(fin, (D - s) / rb), reste = Math.max(0, D - s - fin * rb); y = pli - sig * (rb * Math.sin(th) + reste * Math.cos(th)); w = w0 + rb * (1 - Math.cos(th)) + reste * Math.sin(th); ny = sig * Math.sin(th); nw = Math.cos(th); }
            else { var rho = Math.sqrt(r0 * r0 + s * k / Math.PI), an = 2 * Math.PI / k * (R - rho); y = pli - sig * rho * Math.sin(an); w = w0 + R - rho * Math.cos(an); ny = sig * Math.sin(an); nw = Math.cos(an); }
            for (var i = 0; i < nc * 2; i++) { var c = (j * nc * 2 + i) * 3; P[c + 1] = y; P[c + 2] = w; N[c + 1] = ny; N[c + 2] = nw; }
          }
          geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
        };
      },
      // Un profilé : la coupe [v, w] tirée sur « l » le long de u. Une tôle pliée d'épaisseur « ep », ou une coupe pleine
      // (plein, dans le sens inverse des aiguilles d'une montre, u vers soi). Les angles de plus de 35° restent vifs, les autres s'arrondissent.
      profile: function (e, g) {
        var c = e.coupe, n = c.length, ep = e.ep || 1.5, P = [], I = [], x0 = -e.l / 2, x1 = e.l / 2;
        function normale(a, b) { var dv = b[0] - a[0], dw = b[1] - a[1], q = Math.hypot(dv, dw) || 1; return [dw / q, -dv / q]; }
        function peau(l, ferme) {   // une bande d'un bout à l'autre : ses points se partagent tant que l'angle est doux
          var N = l.length, F = ferme ? N : N - 1, prec = -1;
          for (var i = 0; i < F; i++) {
            var a = l[i], b = l[(i + 1) % N], av = i ? normale(l[i - 1], a) : null, no = normale(a, b), i0;
            if (av && prec >= 0 && av[0] * no[0] + av[1] * no[1] > 0.82) i0 = prec; else { i0 = P.length / 3; P.push(x0, a[0], a[1], x1, a[0], a[1]); }
            prec = P.length / 3; P.push(x0, b[0], b[1], x1, b[0], b[1]); I.push(i0, i0 + 1, prec + 1, i0, prec + 1, prec);
          }
        }
        function bouts(l) {   // les deux bouts, triangulés
          var t = T.ShapeUtils.triangulateShape(l.map(function (q) { return new T.Vector2(q[0], q[1]); }), []);
          [x0, x1].forEach(function (x, k) { var b = P.length / 3; l.forEach(function (q) { P.push(x, q[0], q[1]); }); t.forEach(function (f) { if (k) I.push(b + f[0], b + f[1], b + f[2]); else I.push(b + f[0], b + f[2], b + f[1]); }); });
        }
        var tour = c;
        if (e.plein) peau(c, true);
        else {
          var dedans = c.map(function (q, i) { var a = i ? normale(c[i - 1], q) : null, b = i < n - 1 ? normale(q, c[i + 1]) : null, m = a && b ? [a[0] + b[0], a[1] + b[1]] : (a || b), d = Math.hypot(m[0], m[1]) || 1, k = a && b ? Math.max(0.35, (a[0] * m[0] + a[1] * m[1]) / d) : 1; return [q[0] - m[0] / d * ep / k, q[1] - m[1] / d * ep / k]; }).reverse();
          peau(c); peau(dedans); peau([c[n - 1], dedans[0]]); peau([dedans[n - 1], c[0]]); tour = c.concat(dedans);
        }
        bouts(tour);
        var geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(new Float32Array(P.map(function (q) { return q / 1000; })), 3)); geo.setIndex(I); geo.computeVertexNormals();
        var mt = jumeau(mat2(V, e.mat)); mt.side = T.DoubleSide; g.add(maille(A.deplier(geo), mt, {}));
      },
      // Une pièce tournée : le profil [rayon, w] fait le tour de l'axe. dedans : la face intérieure a sa matière (un abat-jour laqué vert, blanc dedans).
      tour: function (e, g) {
        var p = e.profil.slice(); if (p[p.length - 1][1] < p[0][1]) p.reverse();
        function peau(retrait, m, cote, ombre) {
          var geo = new T.LatheGeometry(p.map(function (q) { return new T.Vector2(Math.max(0, q[0] - (q[0] > 1 ? retrait : 0)) / 1000, q[1] / 1000); }), 56).rotateX(Math.PI / 2);
          var mt = jumeau(mat2(V, m)); mt.side = cote; g.add(maille(enMetres(geo), mt, { ombre: ombre }));
        }
        if (e.dedans) { peau(0, e.mat, T.FrontSide, true); peau(1.2, e.dedans, T.BackSide, false); } else peau(0, e.mat, T.DoubleSide, true);
      },
      disque: function (e, g) { var m = maille(enMetres(new T.CylinderGeometry(e.d / 2000, e.d / 2000, e.ep / 1000, 40).rotateX(Math.PI / 2)), mat2(V, e.mat), {}); m.position.z = e.ep / 2000; g.add(m); },
      trou: function (e, g) {
        var m = V.maille(new T.CircleGeometry(e.d / 2000, 24), noir, { ombre: false, recoit: false }); m.position.z = 0.0004; g.add(m);
        if (e.eclat) { var b = maille(new T.RingGeometry(e.d / 2000, e.d / 2000 + e.eclat / 1000, 20, 1), mat2(V, e.mat_eclat || "enduit|#D8D2C4"), { ombre: false }); b.position.z = 0.0003; g.add(b); }
      },
      fissure: function (e, g) { var c = chemin(e.pts.map(function (p) { return [p[0] - e.en[0], p[1] - e.en[1], 0.3]; }), barre((e.l || 1.6) / 1000, 0.0002, noir)); c.segs.forEach(function (x) { g.add(x.g); }); },
      pate: function (e, g) {
        var geo = new T.SphereGeometry(e.d / 2000, e.bosse ? 40 : 28, e.bosse ? 18 : 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
        if (e.bosse) {   // un tas (terre, sable, gravats) n'est pas une coupole : bosses et creux, plus marqués vers le bas
          var q = geo.attributes.position; for (var i = 0; i < q.count; i++) { var X = q.getX(i) / e.d * 2000, Y = q.getY(i) / e.d * 2000, Z = q.getZ(i), an = Math.atan2(Y, X), rr = Math.hypot(X, Y), b = 1 + e.bosse * (Math.sin(an * 3 + 1.1) * 0.5 + Math.sin(an * 7 + 2.3 + rr * 4) * 0.32 + Math.sin(an * 13 + rr * 9) * 0.18) * rr; q.setXYZ(i, q.getX(i) * b, q.getY(i) * b, Z * (1 - rr * rr * 0.18 + e.bosse * 0.4 * Math.sin(X * 9 + 1) * Math.sin(Y * 8 + 2))); }
          geo.computeVertexNormals();
        }
        var m = maille(enMetres(geo), mat2(V, e.mat || "enduit|#F2EFE8"), { ombre: !!e.bosse });
        m.scale.z = (e.ep || 1.6) / (e.d / 2); g.add(m);
        return function (x) { var k = x.part || 0; voir(m, k > 0.01); var r = Math.sqrt(Math.min(1, k)); m.scale.set(r, r, (e.ep || 1.6) / (e.d / 2) * (0.4 + 0.6 * r)); if (x.alpha != null) fondre(g, x.alpha); };
      },
      // Une surface couverte par l'outil : un seul plan, dont un masque dit où la matière est déjà posée. Le masque est
      // peint le long du vrai parcours de l'outil (film.traces), à sa largeur, jusqu'à l'instant montré : la peinture
      // naît sous le manchon ou les poils, jamais devant. Une première couche laisse voir le passage des poils.
      zone: function (e, g, n) {
        var ep = (e.ep || 0.5) / 1000, m0 = jumeau(mat2(V, e.mat || "enduit|#F2EFE8")), lisse = e.relief != null ? e.relief : /^(enduit|mur|plafond)\|/.test(e.mat || "enduit|") ? 0.35 : 1, c1 = m0.color.clone(), c2 = e.mat2 ? mat2(V, e.mat2).color.clone() : c1, l = e.l / 1000, h = e.h / 1000;
        // Les bords d'une matière étalée se fondent dans le support (un enduit tiré à zéro, une peinture qui s'estompe) :
        // la surface est pleine jusqu'à son bord et s'efface sur une marge au-delà (deux surfaces voisines se recouvrent ainsi
        // sans laisser de ligne entre elles). net : un bord franc, le long d'un ruban de masquage.
        var fd = e.net ? 0 : Math.max(0.003, Math.min(0.022, Math.min(l, h) * 0.13)), P = [], C = [], I = [], q, N = e.rond ? 44 : 4;
        // Une surface qui finit au bord d'une planche s'arrête à ce bord : sa marge ne déborde pas dans le vide.
        // aBord : pour chaque côté (−u, +u, −v, +v), la marge permise ; au-delà, la planche voisine ou le même support continue.
        var aBord = [fd, fd, fd, fd];
        if (fd && !e.rond && !e.a) {
          var pose = Object.keys(film.elements).map(function (k) { return film.elements[k]; }).filter(function (b) { return b.f === "boite" && b.sur === e.sur && !b.a && !b.penche && Math.abs((b.en[2] || 0) + b.ep - (e.en[2] || 0)) < 3; });
          var dedans = function (b, u, v) { return Math.abs(u - b.en[0]) <= b.l / 2 && Math.abs(v - b.en[1]) <= b.h / 2; };
          pose.forEach(function (b) {
            if (!dedans(b, e.en[0], e.en[1])) return;
            [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (c, i) {
              var libre = (i < 2 ? b.l / 2 + c[0] * b.en[0] - c[0] * e.en[0] - e.l / 2 : b.h / 2 + c[1] * b.en[1] - c[1] * e.en[1] - e.h / 2) / 1000; if (libre < -0.004 || libre >= fd) return;
              var u = e.en[0] + c[0] * (e.l / 2 + fd * 700), v = e.en[1] + c[1] * (e.h / 2 + fd * 700);
              if (!pose.some(function (o) { return o !== b && dedans(o, u, v); })) aBord[i] = Math.max(0, libre);
            });
          });
        }
        function pt(x, y, a) { P.push(x, y, 0); C.push(1, 1, 1, a); }
        for (q = 0; q < N; q++) {   // un anneau dehors (effacé), un anneau dedans (plein)
          var an = q / N * Math.PI * 2, cx = e.rond ? Math.cos(an) : (q === 0 || q === 3 ? -1 : 1), cy = e.rond ? Math.sin(an) : (q < 2 ? -1 : 1);
          var mx = e.rond ? fd : aBord[cx < 0 ? 0 : 1], my = e.rond ? fd : aBord[cy < 0 ? 2 : 3];
          pt(cx * (l / 2 + mx), cy * (h / 2 + my), fd ? 1 - Math.min(1, Math.max(mx, my) / fd) : 1); pt(cx * l / 2, cy * h / 2, 1);
        }
        pt(0, 0, 1);
        for (q = 0; q < N; q++) { var o0 = q * 2, i0 = q * 2 + 1, o1 = ((q + 1) % N) * 2, i1 = o1 + 1; I.push(o0, o1, i1, o0, i1, i0, i0, i1, N * 2); }
        var geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute("color", new T.BufferAttribute(new Float32Array(C), 4)); geo.setIndex(I); geo.computeVertexNormals();
        var ps = geo.attributes.position, uv = new Float32Array(ps.count * 2), uv1 = new Float32Array(ps.count * 2);
        for (var i = 0; i < ps.count; i++) { uv[i * 2] = ps.getX(i); uv[i * 2 + 1] = ps.getY(i); uv1[i * 2] = ps.getX(i) / l + 0.5; uv1[i * 2 + 1] = ps.getY(i) / h + 0.5; }
        geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); geo.setAttribute("uv1", new T.BufferAttribute(uv1, 2));
        var k = Math.min(1.6, 640 / Math.max(e.l, e.h)), cv = document.createElement("canvas"); cv.width = Math.max(16, Math.ceil(e.l * k)); cv.height = Math.max(16, Math.ceil(e.h * k));
        var x2 = cv.getContext("2d"), tex = new T.CanvasTexture(cv); tex.channel = 1; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter;
        m0.userData.relief = lisse; if (m0.normalMap) m0.normalScale.multiplyScalar(lisse);   // un enduit tiré, une peinture : plus lisse que le mur qui les porte
        m0.alphaMap = tex; m0.transparent = true; m0.depthWrite = false; m0.vertexColors = true;
        var m = V.maille(geo, m0, { ombre: false }); m.position.z = ep; m.renderOrder = 1 + Object.keys(film.elements).indexOf(n); g.add(m);
        var tr = film.traces[n] || [], etat = null, RAIES = [-0.41, -0.27, -0.1, 0.06, 0.21, 0.37], FONDU = e.net ? [[1, 1]] : [[1.36, 0.08], [1.28, 0.2], [1.2, 0.35], [1.12, 0.52], [1.04, 0.7], [0.96, 0.86], [0.87, 1]];
        function X(u) { return (u - e.en[0] + e.l / 2) * k; } function Y(v) { return (e.h / 2 - (v - e.en[1])) * k; }
        function vider(plein) { x2.globalCompositeOperation = "source-over"; x2.fillStyle = plein ? "#fff" : "#000"; x2.fillRect(0, 0, cv.width, cv.height); etat = { i: 0, j: 0, t: -1, plein: plein }; tex.needsUpdate = true; }
        function trait(c, ax, ay, bx, by) {
          var dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy); if (d < 1e-4) return; dx /= d; dy /= d;
          var w = c.larg * k, niveau = c.retire ? 0 : e.plein ? 255 : Math.round(255 * Math.min(1, (c.couche ? 0.95 : 0.76) + (c.croise ? 0.14 : 0)));
          // Le bord d'une passe n'est pas un trait de règle : la matière s'amincit sur les côtés (sept largeurs emboîtées).
          x2.globalCompositeOperation = c.retire ? "darken" : "lighten"; x2.lineCap = c.rond ? "round" : "butt";
          FONDU.forEach(function (fo) {
            var nv = c.retire ? Math.round(255 * (1 - fo[1])) : Math.round(niveau * fo[1]); x2.strokeStyle = "rgb(" + nv + "," + nv + "," + nv + ")"; x2.lineWidth = w * fo[0];
            x2.beginPath(); x2.moveTo(ax - dx * 1.5, ay - dy * 1.5); x2.lineTo(bx, by); x2.stroke();
          });
          if (c.retire) return;
          // le passage des poils : des raies un peu plus couvrantes, dans le sens de la marche
          var fort = Math.min(255, niveau + (c.couche ? 12 : 34)); x2.strokeStyle = "rgb(" + fort + "," + fort + "," + fort + ")"; x2.lineCap = "butt";
          RAIES.forEach(function (r, q) { x2.lineWidth = w * (0.05 + 0.035 * (q % 3)); x2.beginPath(); x2.moveTo(ax - dy * w * r - dx * 1.5, ay + dx * w * r - dy * 1.5); x2.lineTo(bx - dy * w * r, by + dx * w * r); x2.stroke(); });
        }
        function peindre(t, plein) {
          if (!etat || etat.plein !== plein || t < etat.t - 1e-6) vider(plein);
          etat.t = t;
          while (etat.i < tr.length) {
            var c = tr[etat.i], p = c.pts;
            if (c.fondu) {   // le reste de la surface, en fondu : une ellipse, sans outil à l'image
              if (c.fondu[0] >= t) return; var kf = Math.min(1, (t - c.fondu[0]) / (c.fondu[1] - c.fondu[0])), gris = Math.round(255 * (c.retire ? 1 - kf : kf * (e.plein ? 1 : c.couche ? 0.97 : 0.8)));
              x2.globalCompositeOperation = c.retire ? "darken" : "lighten"; x2.fillStyle = "rgb(" + gris + "," + gris + "," + gris + ")"; x2.fillRect(0, 0, cv.width, cv.height); tex.needsUpdate = true;
              if (kf < 1) return; etat.i++; continue;
            }
            while (etat.j < p.length - 1) {
              var a = p[etat.j], b = p[etat.j + 1]; if (a[0] >= t) return;
              var f = Math.min(1, (t - a[0]) / Math.max(1e-6, b[0] - a[0]));
              trait(c, X(a[1]), Y(a[2]), X(a[1] + (b[1] - a[1]) * f), Y(a[2] + (b[2] - a[2]) * f)); tex.needsUpdate = true;
              if (f < 1) return; etat.j++;
            }
            etat.i++; etat.j = 0;
          }
        }
        return function (x, t) {
          var p = x.part || 0; voir(m, p > 0.0005); if (p <= 0.0005) return;
          peindre(t || 0, !!e.fait);
          if (x.ton != null) teinter(m0, c1, c2, x.ton);
          m0.opacity = (x.alpha != null ? x.alpha : 1) * (e.opacite != null ? e.opacite : 1);
        };
      },
      cordon: function (e, g) { var m = jumeau(mat2(V, e.mat || "laque|#F4F4F0")), c1 = m.color.clone(), c2 = e.mat2 ? mat2(V, e.mat2).color.clone() : c1, c = chemin(e.pts.map(function (p) { return [p[0] - e.en[0], p[1] - e.en[1], (p[2] || 0) + e.d * 0.35]; }), rond(e.d / 1000, m)); c.segs.forEach(function (x) { g.add(x.g); }); return function (x) { avancer(c, x.part || 0); if (x.ton != null) m.color.copy(c1).lerp(c2, x.ton); }; },
      trait: function (e, g) { var c = chemin(e.pts.map(function (p) { return [p[0] - e.en[0], p[1] - e.en[1], 0.25]; }), barre((e.l || 1.6) / 1000, 0.00015, new T.MeshBasicMaterial({ color: e.couleur || "#4A4744" }))); c.segs.forEach(function (x) { g.add(x.g); }); return function (x) { avancer(c, x.part || 0); }; },
      ruban: function (e, g) { var c = chemin(e.pts.map(function (p) { return [p[0] - e.en[0], p[1] - e.en[1], 0.2]; }), barre(e.l / 1000, (e.ep || 0.3) / 1000, mat2(V, e.mat || "papier|#E9D8A0"))); c.segs.forEach(function (x) { g.add(x.g); }); return function (x) { avancer(c, x.part || 0); }; },
      grille: function (e, g) {
        var j = e.joint || 0, m = mat2(V, e.mat || "ceramique|#F1EFEA"), l = [], ep = (e.ep || 8) / 1000, geo = A.deplier(A.pave(e.l / 1000, e.h / 1000, ep, (e.r || 0.6) / 1000));
        for (var b = 0; b < e.nv; b++) for (var a = 0; a < e.nu; a++) {
          var t = V.maille(geo, m, {}); t.userData.ici = [(a - (e.nu - 1) / 2) * (e.l + j) / 1000 + (e.decale && b % 2 ? e.decale * e.l / 1000 : 0), (b - (e.nv - 1) / 2) * (e.h + j) / 1000, ep / 2]; g.add(t); l.push(t);
        }
        return function (x) {
          var p = x.part || 0; l.forEach(function (t, i) { var k = Math.max(0, Math.min(1, p - i)); voir(t, k > 0.001); if (k <= 0.001) return; var q = 1 - doux(k), c = t.userData.ici; t.position.set(c[0], c[1] - 0.02 * q, c[2] + 0.14 * q); });
        };
      },
      vis: function (e, g) {
        var acier = mat2(V, e.mat || "acier|#C9CDD1"), d = e.d / 1000, long = e.long / 1000, tourn = new T.Group(); g.add(tourn);
        var tete = maille(new T.CylinderGeometry(d * 0.95, d * 0.5, d * 0.55, 18).rotateX(Math.PI / 2), acier, {}); tete.position.z = d * 0.28; tourn.add(tete);
        var fente = V.maille(new T.BoxGeometry(d * 1.3, d * 0.22, 0.0002), noir, { ombre: false }), f2 = V.maille(new T.BoxGeometry(d * 0.22, d * 1.3, 0.0002), noir, { ombre: false }); fente.position.z = f2.position.z = d * 0.56; tourn.add(fente); tourn.add(f2);
        var fut = maille(new T.CylinderGeometry(d / 2, d * 0.2, long, 10).rotateX(-Math.PI / 2), acier, {}); fut.position.z = -long / 2; tourn.add(fut);
        return function (x) { tourn.rotation.z = (x.tour || 0) * Math.PI / 180; };
      },
      cheville: function (e, g) {
        var m = mat2(V, e.mat || "plastique|#B9B9B4"), d = e.d / 1000, long = e.long / 1000, c = maille(new T.CylinderGeometry(d / 2, d * 0.42, long, 12).rotateX(-Math.PI / 2), m, {}); c.position.z = -long / 2; g.add(c);
        var col = maille(new T.CylinderGeometry(d * 0.72, d * 0.72, 0.0012, 14).rotateX(Math.PI / 2), m, {}); col.position.z = 0.0006; g.add(col);
      },
      tube: function (e, g) {
        var m = mat2(V, e.mat || "plastique|#D9D9D6"), c = chemin(e.pts.map(function (p) { return [p[0] - e.en[0], p[1] - e.en[1], (p[2] || 0)]; }), rond(e.d / 1000, m)); c.segs.forEach(function (x) { g.add(x.g); });
        e.pts.slice(1, -1).forEach(function (p) { var s = maille(new T.SphereGeometry(e.d / 2000, 12, 8), m, {}); s.position.set((p[0] - e.en[0]) / 1000, (p[1] - e.en[1]) / 1000, (p[2] || 0) / 1000); g.add(s); });
      },
      // Ce qui coule : un filet qui descend le long du chemin, ondule et s'amincit en tombant ; grain : des grains qui filent.
      jet: function (e, g) {
        var pts = e.pts.map(function (p) { return new T.Vector3((p[0] - e.en[0]) / 1000, (p[1] - e.en[1]) / 1000, (p[2] || 0) / 1000); }), c = new T.CatmullRomCurve3(pts, false, "centripetal"), R0 = e.d / 2000, geo, m, x3 = new T.Vector3(1, 0, 0), i, q;
        function repere(s) { var P = c.getPointAt(s), t = c.getTangentAt(s), a = Math.abs(t.x) > 0.9 ? new T.Vector3(0, 1, 0) : x3, n1 = new T.Vector3().crossVectors(t, a).normalize(), n2 = new T.Vector3().crossVectors(t, n1); return [P, n1, n2]; }
        var LG = c.getLength(), va = 1.4 / Math.max(0.15, LG);   // ce qui tombe file à environ 1,4 m/s
        if (e.grain) {
          var NG = 200, base = new T.OctahedronGeometry(0.5).toNonIndexed().attributes.position, nb = base.count, P1 = new Float32Array(NG * nb * 3), hz = function (k) { var v = Math.sin(k * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }, G = [];
          for (i = 0; i < NG; i++) G.push([hz(i), hz(i + 200) * Math.PI * 2, Math.sqrt(hz(i + 400)), 0.6 + 0.8 * hz(i + 600)]);
          geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(P1, 3)); geo.setAttribute("uv", new T.BufferAttribute(new Float32Array(NG * nb * 2), 2));
          var N1 = new Float32Array(NG * nb * 3), b0 = new T.OctahedronGeometry(0.5).toNonIndexed(); b0.computeVertexNormals(); for (i = 0; i < NG; i++) N1.set(b0.attributes.normal.array, i * nb * 3); geo.setAttribute("normal", new T.BufferAttribute(N1, 3));
          m = V.maille(geo, mat2(V, e.mat || "sable|#CDB588"), {}); m.frustumCulled = false; g.add(m); var gr = (e.grain === true ? 8 : e.grain) / 1000;
          return function (x, t) {
            var p = x.part || 0, a = Math.max(0, p - 1), b = Math.min(1, p); voir(m, p > 0.002 && p < 1.998); if (!m.visible) return;
            for (i = 0; i < NG; i++) {
              var o = G[i], s = o[0] + (t || 0) * va, r; s -= Math.floor(s); var k = s >= a && s <= b ? gr * o[3] : 0; r = repere(Math.min(1, s * s * 0.35 + s * 0.65)); var w = R0 * o[2] * (0.7 + 0.8 * s), px = r[0].x + (r[1].x * Math.cos(o[1]) + r[2].x * Math.sin(o[1])) * w, py = r[0].y + (r[1].y * Math.cos(o[1]) + r[2].y * Math.sin(o[1])) * w, pz = r[0].z + (r[1].z * Math.cos(o[1]) + r[2].z * Math.sin(o[1])) * w;
              for (q = 0; q < nb; q++) { var h = (i * nb + q) * 3; P1[h] = px + base.getX(q) * k; P1[h + 1] = py + base.getY(q) * k; P1[h + 2] = pz + base.getZ(q) * k; }
            }
            geo.attributes.position.needsUpdate = true;
          };
        }
        var NA = 30, NC = 12, P2 = new Float32Array((NA + 1) * NC * 3), N2 = new Float32Array((NA + 1) * NC * 3), I = [];
        for (i = 0; i < NA; i++) for (q = 0; q < NC; q++) { var A0 = i * NC + q, A1 = i * NC + (q + 1) % NC; I.push(A0, A1, A1 + NC, A0, A1 + NC, A0 + NC); }
        geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(P2, 3)); geo.setAttribute("normal", new T.BufferAttribute(N2, 3)); geo.setAttribute("uv", new T.BufferAttribute(new Float32Array((NA + 1) * NC * 2), 2)); geo.setIndex(I);
        var mt = jumeau(mat2(V, e.mat || "verre|#A9D3E6")); if (!e.mat) { mt.opacity = 0.62; mt.roughness = 0.05; } mt.side = T.DoubleSide; m = V.maille(geo, mt, { ombre: !!e.mat }); m.frustumCulled = false; m.renderOrder = 3; g.add(m);
        return function (x, t) {
          var p = x.part || 0, a = Math.max(0, p - 1), b = Math.min(1, p); voir(m, p > 0.002 && p < 1.998); if (!m.visible) return;
          for (i = 0; i <= NA; i++) {
            var s = a + (b - a) * i / NA, r = repere(s), tt = (t || 0) * va * 6.283, w = R0 * (1 - 0.3 * s) * (1 + 0.1 * Math.sin(s * 19 - tt) + 0.07 * Math.sin(s * 41 - tt * 1.7)) * (i === 0 && a > 0 ? 0.2 : i === NA && b < 1 ? 0.3 : 1) * (s > 0.94 ? 1 + (s - 0.94) * 14 : 1);   // il s'écrase et s'évase en touchant
            for (q = 0; q < NC; q++) {
              var an = q / NC * Math.PI * 2, ww = w * (1 + 0.1 * Math.sin(an * 2 + s * 9 - tt * 0.6)), h = (i * NC + q) * 3, ca = Math.cos(an), sa = Math.sin(an), nx = r[1].x * ca + r[2].x * sa, ny = r[1].y * ca + r[2].y * sa, nz = r[1].z * ca + r[2].z * sa;
              P2[h] = r[0].x + nx * ww; P2[h + 1] = r[0].y + ny * ww; P2[h + 2] = r[0].z + nz * ww; N2[h] = nx; N2[h + 1] = ny; N2[h + 2] = nz;
            }
          }
          geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
        };
      },
      objet: function (e, g, n) {
        attente.push(modele(V, e.b, e.k, "|film-" + n, e.garde).then(function (ob) {
          if (!ob) return; var h = new T.Group();
          // Un profilé mis à longueur (long, en mm) : couché le long de x, puis allongé par son milieu jusqu'à la cote,
          // avant d'être tourné. Le modèle garde sa vraie section (une fourrure, un rail, un tasseau).
          if (e.long) {
            var cou = new T.Group(), lg = new T.Group(); cou.add(ob); lg.add(cou); lg.updateMatrixWorld(true);
            var ga = grandAxe(points(cou, true)); cou.rotation.z = -Math.atan2(ga[1], ga[0]); lg.updateMatrixWorld(true);
            var bl = new T.Box3(); points(cou, true).forEach(function (q) { bl.expandByPoint(new T.Vector3(q[0], q[1], q[2])); });
            etirer(cou, { axe: [1, 0, 0], de: 0.3, a: 0.7 }, lg)(e.long - (bl.max.x - bl.min.x) * 1000); h.add(lg);
          } else h.add(ob);
          if (e.debout) h.rotation.set(S[e.sur].v[2] > 0.9 ? -Math.PI / 2 : e.sur === "plafond" ? Math.PI : 0, 0, 0);   // contre un mur (du fond ou de côté), sous un plafond
          if (e.tourne) h.rotation.set(e.tourne[0] * Math.PI / 180, e.tourne[1] * Math.PI / 180, e.tourne[2] * Math.PI / 180);
          if (e.ech) h.scale.setScalar(e.ech);
          // Sa base au point donné : mesurée sur ce qui reste du modèle (un seul de ses objets, peut-être). ancre : quel
          // point de sa boîte vient au point donné, en fractions [le long de u, de v, de w] ; sans rien dire, le milieu de sa base.
          if (e.centre !== false) {
            h.updateMatrixWorld(true); var bb = new T.Box3(), an = e.ancre || [0.5, 0.5, 0]; points(h, true).forEach(function (q) { bb.expandByPoint(new T.Vector3(q[0], q[1], q[2])); });
            if (!bb.isEmpty()) { h.position.x -= bb.min.x + (bb.max.x - bb.min.x) * an[0]; h.position.y -= bb.min.y + (bb.max.y - bb.min.y) * an[1]; h.position.z -= bb.min.z + (bb.max.z - bb.min.z) * an[2]; }
          }
          // Un métal poli renvoie ce qui l'entoure : vu d'en dessous, sous un plafond, il renvoie le sol et paraît noir.
          var met = e.metal != null ? e.metal : (e.sur === "plafond" ? 0.3 : null);
          if (met != null) h.traverse(function (m) { if (m.isMesh && m.material && m.material.metalness > met) { m.material = m.material.clone(); m.material.metalness = met; m.userData.matiere = m.material; } });
          g.add(h);
          if (e.etire) { h.updateMatrixWorld(true); etireur = etirer(h, e.etire, g); }
        }));
        var etireur = null;
        return e.etire ? function (x) { if (etireur) etireur(x.etire || 0); if (x.alpha != null) fondre(g, x.alpha); } : null;
      }
    };
    function fondre(g, alpha) {   // s'efface : des matières à lui, pour ne pas effacer ses voisins
      if (!g.userData.mats) { g.userData.mats = []; g.traverse(function (m) { if (m.isMesh) { m.material = jumeau(m.material); m.userData.matiere = m.material; g.userData.mats.push(m.material); } }); }
      g.userData.mats.forEach(function (m) { var tr = alpha < 0.995 || !!m.userData.voile; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = alpha; });
    }
    // ---------------------------------------------------------- ce qui bouge dans un modèle
    // Une maille reçoit ses propres points (les modèles sont partagés) : on les lit et on les écrit dans le repère
    // « racine » (celui de l'outil ou de l'objet), quelle que soit la façon dont le modèle range ses mailles.
    function propre(m, racine, normales) {
      var a = m.geometry, g = new T.BufferGeometry(), n = a.attributes.position.count, pos = new Float32Array(n * 3), nor = normales && a.attributes.normal ? new Float32Array(n * 3) : null, v = new T.Vector3();
      for (var nom in a.attributes) g.setAttribute(nom, a.attributes[nom]);
      for (var i = 0; i < n; i++) { v.fromBufferAttribute(a.attributes.position, i); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; if (nor) { v.fromBufferAttribute(a.attributes.normal, i); nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z; } }
      g.setAttribute("position", new T.BufferAttribute(pos, 3)); if (nor) g.setAttribute("normal", new T.BufferAttribute(nor, 3));
      g.setIndex(a.index); m.geometry = g; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e3);
      racine.updateMatrixWorld(true); var vers = new T.Matrix4().copy(racine.matrixWorld).invert().multiply(m.matrixWorld), retour = new T.Matrix4().copy(vers).invert();
      var base = new Float32Array(n * 3); for (i = 0; i < n; i++) { v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(vers); base[i * 3] = v.x; base[i * 3 + 1] = v.y; base[i * 3 + 2] = v.z; }
      return { m: m, g: g, n: n, pos: pos, nor: nor, nor0: nor ? nor.slice() : null, loc: pos.slice(), base: base, vers: vers, retour: retour };
    }
    function mailles(o, re) { var l = []; o.traverse(function (m) { if (m.isMesh && m.visible && (!re || re.test(m.name || ""))) l.push(m); }); return l; }
    // Étirer une part d'un modèle le long d'un axe : { axe: [x, y, z], de, a } en fractions de sa longueur sur cet axe ;
    // ce qui est avant « de » ne bouge pas, ce qui est après « a » se déplace d'un bloc, l'entre-deux s'allonge (un mât
    // télescopique, le ruban d'un mètre). Rend la fonction qui applique un allongement, en millimètres.
    function etirer(o, r, racine) {
      var ax = v3(r.axe || [0, 0, 1]).normalize(), l = mailles(o).map(function (m) { return propre(m, racine); }), s0 = 1e9, s1 = -1e9;
      // Seuls les points dessinés comptent : un modèle dont on ne garde qu'un objet conserve les points des autres.
      l.forEach(function (u) { var ix = u.g.index; u.sert = new Uint8Array(u.n); if (ix) { for (var j = 0; j < ix.count; j++) u.sert[ix.getX(j)] = 1; } else u.sert.fill(1); });
      l.forEach(function (u) { for (var i = 0; i < u.n; i++) { if (!u.sert[i]) continue; var s = u.base[i * 3] * ax.x + u.base[i * 3 + 1] * ax.y + u.base[i * 3 + 2] * ax.z; s0 = Math.min(s0, s); s1 = Math.max(s1, s); } });
      l.forEach(function (u) {
        u.w = new Float32Array(u.n); u.d = new T.Vector3(ax.x, ax.y, ax.z).applyMatrix3(new T.Matrix3().setFromMatrix4(u.retour));
        for (var i = 0; i < u.n; i++) { var f = (u.base[i * 3] * ax.x + u.base[i * 3 + 1] * ax.y + u.base[i * 3 + 2] * ax.z - s0) / Math.max(1e-6, s1 - s0); u.w[i] = f <= r.de ? 0 : f >= r.a ? 1 : (f - r.de) / (r.a - r.de); }
        u.actifs = []; for (i = 0; i < u.n; i++) if (u.w[i] > 0) u.actifs.push(i);
      });
      var avant = null;
      return function (mm) {
        if (mm === avant) return; avant = mm; var q = mm / 1000;
        l.forEach(function (u) { var a = u.actifs, p = u.pos, b = u.loc, w = u.w, d = u.d; for (var j = 0; j < a.length; j++) { var i = a[j], c = i * 3, e = w[i] * q; p[c] = b[c] + d.x * e; p[c + 1] = b[c + 1] + d.y * e; p[c + 2] = b[c + 2] + d.z * e; } u.g.attributes.position.needsUpdate = true; });
      };
    }
    Object.keys(film.elements).forEach(function (n) {
      var e = film.elements[n], g = new T.Group(), dans = new T.Group(); if (!FAIRE[e.f]) return;
      g.position.set(e.en[0] / 1000, e.en[1] / 1000, (e.en[2] || 0) / 1000); dans.rotation.z = (e.a || 0) * Math.PI / 180; g.add(dans); reperes[e.sur].add(g); places[n] = g;
      var maj = FAIRE[e.f](e, dans, n), mats = null;
      // Vu de sous le plancher (un plafond entier à l'image), le sol s'efface, et ce qui est posé dessus avec lui ;
      // de même pour un mur de côté quand on passe derrière.
      var derriere = dehors ? null : e.sur === "sol" ? [0, 0, 1, 0.01] : e.sur === "mur_g" ? [1, 0, 0, L / 2 + 0.1] : e.sur === "mur_d" ? [-1, 0, 0, L / 2 + 0.1] : null;
      els[n] = function (x, t) {
        g.visible = (x.vu == null ? 1 : x.vu) > 0.5; if (!g.visible) return;
        if (derriere) { var oe = V.camera3.position; if (derriere[0] * oe.x + derriere[1] * oe.y + derriere[2] * oe.z + derriere[3] < 0) { g.visible = false; return; } }
        var p = x.pos || [0, 0, 0]; g.position.set((e.en[0] + p[0]) / 1000, (e.en[1] + p[1]) / 1000, ((e.en[2] || 0) + p[2]) / 1000);
        if (x.penche) {   // il pivote autour d'un point à lui (pivot, depuis sa place) : une charnière, le bord d'un seau
          var pv = e.pivot || [0, 0, 0], v0 = new T.Vector3(pv[0], pv[1], pv[2] || 0).multiplyScalar(0.001), rad = Math.PI / 180; g.rotation.set(x.penche[0] * rad, x.penche[1] * rad, x.penche[2] * rad); g.position.add(v0).sub(v0.clone().applyQuaternion(g.quaternion));
        }
        if (x.tour != null && e.f !== "vis") dans.rotation.z = ((e.a || 0) + x.tour) * Math.PI / 180;
        if (maj) maj(x, t);
        else if (x.alpha != null) {   // s'efface : des matières à lui, pour ne pas effacer ses voisins
          if (!mats) { mats = []; dans.traverse(function (m) { if (m.isMesh) { m.material = jumeau(m.material); m.userData.matiere = m.material; mats.push(m.material); } }); }
          mats.forEach(function (m) { var tr = x.alpha < 0.995 || !!m.userData.voile; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = x.alpha; });
        }
      };
    });

    // ---------------------------------------------------------- les outils
    Object.keys(film.outils).forEach(function (n) {
      var d = film.outils[n];
      attente.push(modele(V, d.b, d.k, "|outil-" + n, d.garde, d.ech).then(function (ob) {
        if (!ob) return; var g = new T.Group(); g.add(ob); g.visible = false; monde.add(g);
        var u = outils[n] = { g: g, o: ob, r: repere(ob, d), d: d };
        try { animer(u); } catch (e) { if (window.console) console.error("Film : outil « " + n + " » immobile", e); }
      }));
    });
    // Ce qui vit dans un outil : une tête souple, un manchon qui roule, un mandrin qui tourne, un ruban qui sort.
    function animer(u) {
      var d = u.d, r = u.r, g = u.g, re = d.tete ? new RegExp(d.tete) : null, i;
      if (d.souple) {
        // chaque point plie d'autant plus qu'il est loin de ce qui le tient : le bout des poils, le dessous d'une éponge
        u.mous = mailles(u.o, d.patin ? null : re).map(function (m) { return propre(m, g); }); var s0 = 1e9, s1 = -1e9, ax = d.patin ? r.d : r.m;
        u.mous.forEach(function (x) { for (i = 0; i < x.n; i++) { var s = (x.base[i * 3] - r.p.x) * ax.x + (x.base[i * 3 + 1] - r.p.y) * ax.y + (x.base[i * 3 + 2] - r.p.z) * ax.z; s0 = Math.min(s0, s); s1 = Math.max(s1, s); } });
        u.mous.forEach(function (x) {
          x.w = new Float32Array(x.n); x.ph = new Float32Array(x.n); x.lin = new T.Matrix3().setFromMatrix4(x.retour);
          for (i = 0; i < x.n; i++) { var f = ((x.base[i * 3] - r.p.x) * ax.x + (x.base[i * 3 + 1] - r.p.y) * ax.y + (x.base[i * 3 + 2] - r.p.z) * ax.z - s0) / Math.max(1e-6, s1 - s0); x.w[i] = d.patin ? f : Math.pow(1 - f, 1.6); x.ph[i] = 46 * x.base[i * 3] + 31 * x.base[i * 3 + 1]; }
        });
      }
      if (d.brume) {
        // la brume d'une lance : un cône de la buse au point de travail, plus léger en s'ouvrant, visible quand l'outil travaille
        // (quatre cônes emboîtés, sans bord net) et des gouttelettes qui filent vers le mur
        var bu = v3(d.brume).multiplyScalar(0.001), jet = r.p.clone().sub(bu), Lj = jet.length(), mb0 = new T.MeshBasicMaterial({ color: 0xf2f8fc, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }), gb = new T.Group(); mb0.userData.voile = true;
        [0.3, 0.55, 0.8, 1].forEach(function (f) {
          var rg = new T.CylinderGeometry(d.larg / 2100 * f, 0.004, Lj, 28, 8, true), nb = rg.attributes.position.count, co = new Float32Array(nb * 4);
          for (i = 0; i < nb; i++) { var h = rg.attributes.position.getY(i) / Lj + 0.5; co[i * 4] = co[i * 4 + 1] = co[i * 4 + 2] = 1; co[i * 4 + 3] = (0.34 - 0.12 * f) * Math.pow(1 - h, 0.8); }
          rg.setAttribute("color", new T.BufferAttribute(co, 4)); var c = V.maille(rg, mb0, { ombre: false, recoit: false }); c.renderOrder = 3; gb.add(c);
        });
        var gt = new T.InstancedMesh(new T.SphereGeometry(0.0016, 6, 5), new T.MeshBasicMaterial({ color: 0xffffff }), 46), al = []; gt.frustumCulled = false; gt.userData.matiere = gt.material;
        for (i = 0; i < 46; i++) { var an = i * 2.39996, ra = Math.sqrt((i + 0.5) / 46) * d.larg / 2200; al.push([Math.cos(an) * ra, Math.sin(an) * ra, (i * 0.618) % 1]); }
        gb.add(gt); gb.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), jet.clone().normalize()); gb.position.copy(bu).addScaledVector(jet, 0.5); gb.visible = false; g.add(gb);
        var mo = new T.Matrix4(); u.brume = function (act, t) {
          gb.visible = act > 0.05; if (!gb.visible) return; mb0.opacity = act;
          al.forEach(function (o, k) { var h = (o[2] + t * 2.6) % 1; mo.makeTranslation(o[0] * h, (h - 0.5) * Lj, o[1] * h); gt.setMatrixAt(k, mo); }); gt.instanceMatrix.needsUpdate = true;
        };
      }
      if (d.roule && re) {
        // le manchon : ses mailles passent sous un pivot, placé sur son axe (le grand axe de la tête, vue de dessus)
        var l = points(u.o).filter(function (q) { return re.test(q[3]); }); if (l.length > 8) {
          var a = grandAxe(l), b = [-a[1], a[0]], ext = [[1e9, -1e9], [1e9, -1e9], [1e9, -1e9]];
          l.forEach(function (q) { [q[0] * a[0] + q[1] * a[1], q[0] * b[0] + q[1] * b[1], q[2]].forEach(function (v, k) { ext[k][0] = Math.min(ext[k][0], v); ext[k][1] = Math.max(ext[k][1], v); }); });
          var ca = (ext[0][0] + ext[0][1]) / 2, cb = (ext[1][0] + ext[1][1]) / 2, piv = new T.Group(); piv.position.set(a[0] * ca + b[0] * cb, a[1] * ca + b[1] * cb, (ext[2][0] + ext[2][1]) / 2);
          g.add(piv); g.updateMatrixWorld(true); mailles(u.o, re).forEach(function (m) { piv.attach(m); });
          u.roule = { g: piv, axe: new T.Vector3(a[0], a[1], 0), rayon: Math.max(0.005, (ext[2][1] - ext[2][0]) / 2) };
        }
      }
      if (typeof d.tourne === "number") {
        // le bout qui tourne : tout ce qui est à moins de « tourne » mm de la pointe, près de l'axe
        u.tourne = mailles(u.o).map(function (m) { return propre(m, g, true); }).filter(function (x) {
          x.ids = []; var v = new T.Vector3();
          for (i = 0; i < x.n; i++) { v.set(x.base[i * 3] - r.p.x, x.base[i * 3 + 1] - r.p.y, x.base[i * 3 + 2] - r.p.z); var s = v.dot(r.m); if (s < d.tourne / 1000 && v.addScaledVector(r.m, -s).length() < 0.045) x.ids.push(i); }
          if (!x.ids.length) return false;
          x.lin = new T.Matrix3().setFromMatrix4(x.retour); x.aller = new T.Matrix3().setFromMatrix4(x.vers); return true;
        });
      }
      if (d.etire) u.etire = etirer(u.o, { axe: [r.m.x, r.m.y, r.m.z], de: d.etire[0], a: d.etire[1] }, g);
    }
    var q1 = new T.Quaternion(), q2 = new T.Quaternion(), ma = new T.Matrix4(), mb = new T.Matrix4(), va = new T.Vector3(), vb = new T.Vector3();
    function tenir(n, x, t) {
      var u = outils[n]; if (!u) return; u.g.visible = (x.vu || 0) > 0.5 && !!x.p; if (!u.g.visible) return;
      var N = v3(x.n), Hd = v3(x.h).normalize(), fr = x.frappe || 0, r = u.r, d = u.d, act = x.act || 0;
      var pose = Film.poseOutil(n, x.h, x.haut || [0, 0, 1], x.incl || 0, x.n, fr), M = v3(pose[0]), D = v3(pose[1]);   // la même pose que celle que film.js a vérifiée
      // (m, d, m × d) de l'outil vers (M, D, M × D) du monde
      ma.makeBasis(r.m, r.d, new T.Vector3().crossVectors(r.m, r.d)); mb.makeBasis(M, D, new T.Vector3().crossVectors(M, D));
      q1.setFromRotationMatrix(mb.multiply(ma.invert()));
      // La vitesse de la main, le long du support (mm par seconde) : ce qui est souple traîne, l'outil penche un peu.
      var av = Film.valeur(film.pistes[n].p, (t || 0) - 0.14) || x.p, vit = new T.Vector3((x.p[0] - av[0]) / 0.14, (x.p[1] - av[1]) / 0.14, (x.p[2] - av[2]) / 0.14);
      vit.addScaledVector(N, -vit.dot(N)); var allure = vit.length(), sens = allure > 0.5 ? vit.clone().multiplyScalar(1 / allure) : null;
      if (d.penche && sens) { q2.setFromAxisAngle(va.crossVectors(N, sens).normalize(), d.penche * Math.PI / 180 * Math.min(1, allure / 90)); q1.premultiply(q2); }
      if (d.tourne === "tout" && x.tourne) { q2.setFromAxisAngle(va.copy(r.m).applyQuaternion(q1).normalize(), -x.tourne * 2 * Math.PI); q1.premultiply(q2); }
      u.g.quaternion.copy(q1);
      var P = v3(x.p).multiplyScalar(0.001); if (pose[3]) P.addScaledVector(v3(pose[3]), 0.001); if (r.frappe) P.addScaledVector(N, fr * 0.075).addScaledVector(Hd, fr * 0.02);
      if (d.va && act) P.addScaledVector(Hd, d.va[0] / 2000 * act * Math.sin(2 * Math.PI * (t || 0) / d.va[1]));
      if (d.vibre && act) { var U = va.crossVectors(v3(x.haut || [0, 0, 1]), N); P.addScaledVector(U, d.vibre / 1000 * act * Math.cos(97 * (t || 0))).addScaledVector(v3(x.haut || [0, 0, 1]), d.vibre / 1000 * act * Math.sin(131 * (t || 0))); }
      if (u.brume) u.brume(act, t || 0);
      if (u.etire) { var al = x.etire || 0; u.etire(al); if (al) P.addScaledVector(va.copy(r.m).applyQuaternion(q1), -al / 2000); }   // le bout du ruban ne bouge pas quand on tire : on recule de moitié, « en » reste le milieu
      u.g.position.copy(P).sub(r.p.clone().applyQuaternion(q1));
      if (u.mous) {
        // la tête plie à l'opposé de la marche (poils) ; le dessus d'une éponge ou d'un chiffon devance le dessous, qui frotte
        var pli = d.souple / 1000 * Math.min(1, allure / 70), dirOutil = sens ? sens.clone().applyQuaternion(q2.copy(q1).invert()).multiplyScalar(d.patin ? pli : -pli) : vb.set(0, 0, 0);
        var onde = d.patin ? d.souple / 5000 * Math.min(1, allure / 70) : 0, haut = va.copy(r.d), tt = (t || 0) * 7;
        u.mous.forEach(function (o) {
          var bl = dirOutil.clone().applyMatrix3(o.lin), hl = haut.clone().applyMatrix3(o.lin), p = o.pos, b = o.loc, w = o.w;
          for (var i = 0, c = 0; i < o.n; i++, c += 3) { var e = w[i], z = onde ? onde * e * Math.sin(o.ph[i] - tt) : 0; p[c] = b[c] + bl.x * e + hl.x * z; p[c + 1] = b[c + 1] + bl.y * e + hl.y * z; p[c + 2] = b[c + 2] + bl.z * e + hl.z * z; }
          o.g.attributes.position.needsUpdate = true;
        });
      }
      if (u.roule && x.roule) {
        // rouler sans glisser : l'angle vient du chemin parcouru sur le support, divisé par le rayon du manchon
        var Hs = v3(x.haut || [0, 0, 1]), Us = new T.Vector3().crossVectors(Hs, N), W = Us.multiplyScalar(x.roule[0] / 1000).addScaledVector(Hs, x.roule[1] / 1000);
        var Aw = va.copy(u.roule.axe).applyQuaternion(q1); u.roule.g.quaternion.setFromAxisAngle(u.roule.axe, new T.Vector3().crossVectors(N, W).dot(Aw) / u.roule.rayon);
      }
      if (u.tourne && x.tourne !== u.tourneFait) {
        u.tourneFait = x.tourne; q2.setFromAxisAngle(r.m, -(x.tourne || 0) * 2 * Math.PI);
        u.tourne.forEach(function (o) {
          for (var j = 0; j < o.ids.length; j++) {
            var i = o.ids[j], c = i * 3; va.set(o.base[c] - r.p.x, o.base[c + 1] - r.p.y, o.base[c + 2] - r.p.z).applyQuaternion(q2).add(r.p).applyMatrix4(o.retour); o.pos[c] = va.x; o.pos[c + 1] = va.y; o.pos[c + 2] = va.z;
            if (o.nor) { va.set(o.nor0[c], o.nor0[c + 1], o.nor0[c + 2]).applyMatrix3(o.aller).applyQuaternion(q2).applyMatrix3(o.lin).normalize(); o.nor[c] = va.x; o.nor[c + 1] = va.y; o.nor[c + 2] = va.z; }
          }
          o.g.attributes.position.needsUpdate = true; if (o.nor) o.g.attributes.normal.needsUpdate = true;
        });
      }
    }

    // ---------------------------------------------------------- la vue
    var VUES = { mur: [-Math.PI / 2 - 0.42, 0.14], sol: [-Math.PI / 2 - 0.36, 0.72], plafond: [-Math.PI / 2 - 0.34, -0.5], etabli: [-Math.PI / 2 - 0.34, 0.66],
      mur_g: [-Math.PI / 2 + 0.95, 0.12], mur_d: [-Math.PI / 2 - 0.95, 0.12] };
    function angles(c) { var d = VUES[c.sur] || (S[c.sur] && S[c.sur].vue ? [-Math.PI / 2 + S[c.sur].vue[0] * Math.PI / 180, S[c.sur].vue[1] * Math.PI / 180] : VUES.mur); return [c.az != null ? -Math.PI / 2 + c.az * Math.PI / 180 : d[0], c.el != null ? c.el * Math.PI / 180 : d[1]]; }
    function vue(e) {
      var c = e.cam; if (!c) return null; var a = angles(c);
      if (c.de) { var a0 = angles(c.de), a1 = angles(c.vers); a = [a0[0] + (a1[0] - a0[0]) * c.k, a0[1] + (a1[1] - a0[1]) * c.k]; }
      var r = c.large / 2000, bb = new T.Box3(new T.Vector3(c.cible[0] / 1000 - r, c.cible[1] / 1000 - r * 0.4, c.cible[2] / 1000 - r), new T.Vector3(c.cible[0] / 1000 + r, c.cible[1] / 1000 + r * 0.4, c.cible[2] / 1000 + r));
      return V.cadrer(bb, a[0], a[1], o.marges || { haut: 0.05, bas: 0.05, cote: 0.04 });
    }
    // Les ombres se calculent autour de ce que l'on regarde : de près, elles sont nettes jusqu'au contact (un outil
    // posé contre le mur, une vis, un carreau) ; la zone ne change que par paliers, pour que leur bord ne frémisse pas.
    var zoneOmbres = "";
    function ombres(c) {
      if (!c || !V.ombresSur) return; var r = 0.5 * Math.pow(1.3, Math.ceil(Math.log(Math.max(0.5, c.large / 2000 * 1.5 + 0.3) / 0.5) / Math.log(1.3))), pas = r / 8;
      var x = Math.round(c.cible[0] / 1000 / pas) * pas, y = Math.round(c.cible[1] / 1000 / pas) * pas, z = Math.round(c.cible[2] / 1000 / pas) * pas, cle = [r, x, y, z].join("/");
      if (cle !== zoneOmbres) { zoneOmbres = cle; V.ombresSur([[x - r, y - r, z - r], [x + r, y + r, z + r]]); }
    }
    function montrer(e, sansVue) {
      if (jumeaux.length) suivreImages();
      Object.keys(els).forEach(function (n) { els[n](e.el[n] || {}, e.t); });
      Object.keys(outils).forEach(function (n) { tenir(n, e.outils[n] || {}, e.t); });
      ombres(e.cam);
      if (!sansVue) { var v = vue(e); if (v) V.aller(v); }
      V.redessiner();
    }
    return { V: V, pret: Promise.all(attente).then(function () { return true; }), montrer: montrer, vue: vue, outils: outils, places: places };
  }
  return { creer: creer, repere: repere, modele: modele };
})();
