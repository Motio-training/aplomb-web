// La scène de l'atelier : le meuble pièce par pièce, qu'on écarte, qu'on charge et qu'on monte, dans le moteur réaliste.
// Aplomb3D.Studio.ouvrir(toile) rend S, ou null sans WebGL. Les gestes (cotes à tirer, onglets) sont dans studio.js.
// Une pièce = un groupe. Sa place dépend de l'éclaté, des portes et de l'instant du film (montage.js) : place() recalcule tout.
"use strict";
(function (A) {
  var T = window.THREE, O = A.Projet;
  function adoucir(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function v3(p) { return new T.Vector3(p[0] / 1000, p[1] / 1000, p[2] / 1000); }

  // ------------------------------------------------------------ la quincaillerie, en vraie grandeur (l'axe est +z, vers le bois)
  var formes = {};
  function tour(pts, n) { return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), n || 20).rotateX(Math.PI / 2); }
  function filet(r, z0, z1, pas) {   // le filetage : un ruban triangulaire enroulé
    var tours = (z1 - z0) / pas, n = Math.ceil(tours * 14), p = [], ix = [];
    for (var i = 0; i <= n; i++) {
      var a = i / 14 * 2 * Math.PI, z = z0 + (z1 - z0) * i / n, k = Math.min(1, (z1 - z) / (pas * 3)), c = Math.cos(a), s = Math.sin(a), ri = r * 0.66 * Math.max(0.25, k), re = r * Math.max(0.3, k);
      p.push(c * ri, s * ri, z - pas * 0.3, c * re, s * re, z, c * ri, s * ri, z + pas * 0.3);
      if (i) { var q = i * 3, o = q - 3; ix.push(o, q, o + 1, q, q + 1, o + 1, o + 1, q + 1, o + 2, q + 1, q + 2, o + 2); }
    }
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function fondre(l) {
    l = l.map(function (g) { g = g.index ? g.toNonIndexed() : g; Object.keys(g.attributes).forEach(function (k) { if (k !== "position" && k !== "normal") g.deleteAttribute(k); }); return g; });
    return l.length > 1 ? T.BufferGeometryUtils.mergeGeometries(l) : l[0];
  }
  function forme(sorte, d, long) {
    var cle = sorte + "|" + d + "|" + long; if (formes[cle]) return formes[cle];
    var m = 0.001, r = (d || 4) / 2 * m, L = (long || 30) * m, g;
    if (sorte === "vis") {
      var R = r * 2, l = [tour([[0, 0], [R, 0], [R, 0.0005], [r * 0.8, R * 0.95], [r * 0.7, R * 1.1], [r * 0.7, L - r * 4], [0, L]], 24), filet(r, L * 0.35, L - r, 0.0021)];
      g = [[fondre(l), "acier", "#C9B27A"]];
      // l'empreinte étoile : six petits lobes sombres dans la tête
      var em = [new T.CircleGeometry(R * 0.34, 12)]; for (var e = 0; e < 6; e++) em.push(new T.CircleGeometry(R * 0.17, 8).translate(Math.cos(e * 1.047) * R * 0.36, Math.sin(e * 1.047) * R * 0.36, 0));
      g.push([fondre(em).rotateX(Math.PI).translate(0, 0, -0.00015), "mat", "#2A2723"]);
    } else if (sorte === "tourillon") {   // hêtre cannelé, bouts chanfreinés, centré
      var pr = new T.CylinderGeometry(r, r, L, 48, 6).rotateX(Math.PI / 2), P = pr.attributes.position;
      for (var i = 0; i < P.count; i++) {
        var x = P.getX(i), y = P.getY(i), z = P.getZ(i), h = Math.hypot(x, y); if (h < 1e-6) continue;
        var bout = Math.abs(z) > L * 0.49, k = (bout ? 0.8 : 1) * (1 - 0.07 * Math.pow(Math.abs(Math.sin(Math.atan2(y, x) * 8)), 3)); P.setXYZ(i, x * k, y * k, z);
      }
      pr.computeVertexNormals(); g = [[fondre([pr]), "chene", "#D9B07C"]];
    } else if (sorte === "lamelle") {
      var w = (d || 56) / 2 * m, sh = new T.Shape(); sh.moveTo(-w, 0); sh.quadraticCurveTo(-w * 0.55, L / 2, 0, L / 2); sh.quadraticCurveTo(w * 0.55, L / 2, w, 0); sh.quadraticCurveTo(w * 0.55, -L / 2, 0, -L / 2); sh.quadraticCurveTo(-w * 0.55, -L / 2, -w, 0);
      g = [[fondre([new T.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.002).rotateX(Math.PI / 2)]), "chene", "#DDBB8C"]];
    } else if (sorte === "pointe") g = [[tour([[0, -0.0006], [r * 2.3, -0.0006], [r * 2.3, 0], [r, 0.0004], [r, L - r * 3], [0, L]], 14), "acier", "#B9BCC0"]];
    else if (sorte === "taquet") {   // goupille Ø 5 et sa palette sous l'étagère
      g = [[fondre([tour([[0, 0.0115], [r * 0.8, 0.0115], [r, 0.0105], [r, 0], [r * 1.7, 0], [r * 1.7, -0.0012], [r, -0.0012], [r, -0.009], [0, -0.009]], 20), A.pave(0.012, 0.0022, 0.011, 0.0006).translate(0, r, -0.0065)]), "acier", "#B9BCC0"]];
    } else if (sorte === "tige") g = [[fondre([tour([[0, -L / 2], [r, -L / 2], [r, -L / 2 + 0.003], [r * 0.6, -L / 2 + 0.004], [r * 0.6, -L / 2 + 0.007], [r, -L / 2 + 0.008], [r, L / 2 - 0.013], [r * 0.75, L / 2 - 0.013], [r * 0.6, L / 2], [0, L / 2]], 20), filet(r * 0.95, L / 2 - 0.013, L / 2, 0.0021)]), "acier", "#C4C7CB"]];
    else if (sorte === "excentrique") g = [[tour([[0, -0.0004], [r, -0.0004], [r, L], [0, L]], 28), "acier", "#A9ADB2"], [fondre([A.pave(r * 1.2, r * 0.22, 0.0004, 0).translate(0, 0, -0.0006), A.pave(r * 0.22, r * 1.2, 0.0004, 0).translate(0, 0, -0.0006)]), "mat", "#3A3C3F"]];
    else if (sorte === "charniere") {   // l'embase en croix, ses deux vis et le bras clipsé dessus ; x va vers le fond du meuble, y en hauteur
      var tete = function (x, y, z, R) { return tour([[0, z - 0.0014], [R * 0.7, z - 0.0012], [R, z], [0, z]], 18).translate(x, y, 0); };
      var fente = function (x, y, z, R) { return [new T.BoxGeometry(R * 1.3, R * 0.3, 0.0004).translate(x, y, z - 0.0015), new T.BoxGeometry(R * 0.3, R * 1.3, 0.0004).translate(x, y, z - 0.0015)]; };
      g = [[fondre([A.pave(0.017, 0.054, 0.0016, 0.0006).translate(0, 0, -0.0008), A.pave(0.044, 0.0165, 0.006, 0.0015).translate(0.003, 0, -0.0045), A.pave(0.062, 0.0125, 0.008, 0.0022).translate(-0.01, 0, -0.0115),
        tete(0, 0.019, -0.0016, 0.0042), tete(0, -0.019, -0.0016, 0.0042), tete(-0.012, 0, -0.0155, 0.0034), tete(0.012, 0, -0.0155, 0.0034)]), "acier", "#C3C6CA"],
        [fondre(fente(0, 0.019, -0.0016, 0.0042).concat(fente(0, -0.019, -0.0016, 0.0042), fente(-0.012, 0, -0.0155, 0.0034), fente(0.012, 0, -0.0155, 0.0034))), "mat", "#2A2723"]];
    } else if (sorte === "cuvette") {   // dans la porte : la platine, ses deux vis et le boîtier rond ; x va vers le chant de la porte
      var vt = function (y) { return tour([[0, -0.0026], [0.0028, -0.0024], [0.004, -0.0012], [0, -0.0012]], 18).translate(-0.0095, y, 0); };
      g = [[fondre([A.pave(0.0145, 0.062, 0.0012, 0.0005).translate(-0.0108, 0, -0.0006), tour([[0, -0.0011], [0.0172, -0.0011], [0.018, -0.0004], [0.018, 0]], 40), vt(0.0245), vt(-0.0245)]), "acier", "#C3C6CA"],
        [fondre([new T.CircleGeometry(0.0112, 8, Math.PI / 8).rotateX(Math.PI).translate(0.0045, 0, -0.00135), new T.BoxGeometry(0.0052, 0.0012, 0.0004).translate(-0.0095, 0.0245, -0.0027), new T.BoxGeometry(0.0012, 0.0052, 0.0004).translate(-0.0095, 0.0245, -0.0027),
          new T.BoxGeometry(0.0052, 0.0012, 0.0004).translate(-0.0095, -0.0245, -0.0027), new T.BoxGeometry(0.0012, 0.0052, 0.0004).translate(-0.0095, -0.0245, -0.0027)]), "mat", "#33322F"]];
    } else if (sorte === "verin" || sorte === "tigeverin") {   // le compas à gaz d'une porte relevante : son corps, puis sa tige ; z va d'une rotule à l'autre
      var rt = sorte === "verin" ? 0.0075 : 0.003;
      g = [[tour(sorte === "verin" ? [[0, 0.016], [0.0045, 0.016], [0.0075, 0.019], [0.0075, L - 0.002], [0.0062, L], [0, L]] : [[0, 0.014], [rt, 0.014], [rt, L], [0, L]], 28), "acier", sorte === "verin" ? "#8E9297" : "#D9DCDF"],
        [fondre([new T.SphereGeometry(0.0075, 20, 14), tour([[0, 0.004], [0.0052, 0.004], [0.0045, 0.018], [0, 0.018]], 20)]), "mat", "#2B2B2D"]];
    } else if (sorte === "patteverin") {   // sa platine : deux vis et la rotule au bout de son col ; z va vers le panneau
      var vp = function (y) { return tour([[0, -0.0032], [0.0026, -0.0029], [0.0038, -0.0016], [0, -0.0016]], 18).translate(0, y, 0); };
      g = [[fondre([A.pave(0.0165, 0.042, 0.0016, 0.0006).translate(0, 0, -0.0008), new T.CylinderGeometry(0.003, 0.004, 0.0095, 18).rotateX(Math.PI / 2).translate(0, 0, -0.0062), vp(0.0145), vp(-0.0145)]), "acier", "#C3C6CA"]];
    } else if (sorte === "biellette") g = [[fondre([A.pave(0.0028, 0.0022, 1, 0.0008).translate(0, 0.0045, 0.5), A.pave(0.0028, 0.0022, 1, 0.0008).translate(0, -0.0045, 0.5), A.pave(0.0022, 0.008, 1, 0.0008).translate(0, 0, 0.5)]), "acier", "#AEB2B6"]];
    else {   // équerre : deux ailes percées, u le long de +x, v le long de +y ; elle part de l'angle
      var ep = 0.0018, la = L * 0.55, aile = new T.Shape(); aile.moveTo(0, -la / 2); aile.lineTo(L - 0.004, -la / 2); aile.quadraticCurveTo(L, -la / 2, L, -la / 2 + 0.004); aile.lineTo(L, la / 2 - 0.004); aile.quadraticCurveTo(L, la / 2, L - 0.004, la / 2); aile.lineTo(0, la / 2);
      var tr = new T.Path(); tr.absarc(L * 0.62, 0, 0.0022, 0, Math.PI * 2, true); aile.holes.push(tr);
      var a1 = new T.ExtrudeGeometry(aile, { depth: ep, bevelEnabled: false, curveSegments: 12 }), a2 = a1.clone();
      a1.rotateX(-Math.PI / 2);                       // dans le plan x,z ; épaisseur vers +y
      a2.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0)));   // dans le plan y,z ; épaisseur vers +x
      var tete = tour([[0, -0.0022], [0.0022, -0.002], [0.0038, 0], [0, 0]], 16);
      g = [[fondre([a1, a2, tete.clone().rotateX(Math.PI / 2).translate(L * 0.62, ep, 0), tete.clone().rotateY(-Math.PI / 2).translate(ep, L * 0.62, 0)]), "acier", "#B4B7BB"]];
    }
    g.forEach(function (x) { if (!x[0].attributes.uv) x[0] = A.deplier(x[0]); });
    return (formes[cle] = g);
  }

  function ouvrir(toile) {
    if (!T || !A.creer || !O) return null;
    var M = A.creer(toile, {}); if (!M) return null;
    var At = window.Atelier, R = null, P = [], S = {}, gPieces = new T.Group(), gFix = new T.Group(), gCharge = new T.Group(), gDecor = null, sol = null, boite = new T.Box3();
    var eclat = 0, ouvert = 0, animPortes = 0, choisi = -1, isole = -1, decorNom = null, decorCle = "", modDecor = null, objets = true, film = null, instant = 0, cams = null, etats = {}, plis = {}, champ = null, manuel = false, outils = {};
    M.racine.add(gPieces, gFix, gCharge);
    var aretes = O.traits(M);
    var teintes = {};
    function teinte(m, coul, k) {
      var cle = m.uuid + coul + k; if (teintes[cle] && teintes[cle].version === m.version) return teintes[cle];
      var c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.color.lerp(new T.Color(coul), k); c.emissive = new T.Color(coul); c.emissiveIntensity = k * 0.35; return (teintes[cle] = c);
    }

    // Le bois une fois protégé : un peu plus chaud, un peu plus foncé, plus satiné.
    var vernies = {}, finis = {}, finisVus = "";
    function vernie(m) {
      var v = vernies[m.uuid]; if (v && v.version === m.version) return v;
      v = m.clone(); v.onBeforeCompile = m.onBeforeCompile; v.color.multiply(new T.Color(0.9, 0.8, 0.66)); if (v.roughness != null) v.roughness = Math.max(0.28, v.roughness * 0.55);
      return (vernies[m.uuid] = v);
    }

    // ---------------------------------------------------------- les pièces
    function vider(g) { g.traverse(function (o) { if (o.isMesh && o.geometry && !o.userData.partage) o.geometry.dispose(); }); g.clear(); }
    S.modele = function (Rn) {
      R = Rn; film = null; plis = {}; etats = {}; descendu = {}; champ = null; if (S.essayer) S.essayer(null); vider(gCharge); vider(gPieces); P = R.pieces.map(function (q) { var b = At.boiteEnglobante([q]); return { q: q, mailles: [], boite: new T.Box3(v3(b[0]), v3(b[1])) }; });
      var mo = At.modele3D(R, { nu: true }), max = 1; R.pieces.forEach(function (q) { max = Math.max(max, q.etape); });
      boite = new T.Box3(); AZ = (R.ailes || []).length && !R.ailes.some(function (a) { return a.droite; }) ? 2.18 - Math.PI : -2.18;   // un L se montre du côté où il s'ouvre
      mo.groupes.forEach(function (g) {
        var p = P[g.piece], m = mo.matieres[g.matiere], fam = p.q.forme && m[0] > 0.5 ? "inox" : O.famille(m), i = g.piece;
        var s = Math.sin(i * 12.9898) * 43758.5453, G = O.geometrie(g, [(s - Math.floor(s)) * 1.7, ((s * 1.37) - Math.floor(s * 1.37)) * 1.3]);
        var maille = M.maille(G, M.matiere(fam, O.couleur(m, fam), fam === "verre" ? { alpha: Math.max(0.12, m[6]) } : null), { etape: 0, fin: 100, piece: i, ombre: fam !== "verre" });
        if (!p.g) {
          p.g = new T.Group(); p.pivot = new T.Group(); p.g.add(p.pivot); gPieces.add(p.g);
          p.tot = (max - (p.q.etape || 1)) / Math.max(1, max - 1) * 0.45;   // l'éclaté commence par ce qui s'est monté en dernier
          if (g.ouvre) { p.ouvre = g.ouvre; p.pivot.position.fromArray(g.ouvre.o); } else if (g.glisse) p.glisse = g.glisse;
        }
        if (p.ouvre) G.translate(-p.ouvre.o[0], -p.ouvre.o[1], -p.ouvre.o[2]);
        p.pivot.add(maille); p.mailles.push(maille); if (fam !== "verre" && !p.q.forme) aretes.sur(maille); boite.union(p.boite);
      });
      poserCharnieres();
      if (choisi >= P.length) choisi = -1; if (isole >= P.length) isole = -1;
      if (!decorNom) poserSol(); else parer();
      colorer(); place();
    };
    // Les charnières invisibles, portes ouvertes : l'embase et son bras sur le montant, la cuvette dans la porte, et les biellettes qui les relient.
    // Leurs places viennent des perçages (R.ops) : ce qu'on voit est ce qu'on perce.
    var charnieres = [], verins = [];
    function poserCharnieres() {
      charnieres = []; verins = []; var emb = [], l = R.ops || [];
      l.forEach(function (o) { if (/^Embase/.test(o.nom)) emb.push(o); });
      function poserForme(sorte, parent, ou, x, z, long) {
        var o = new T.Group(); forme(sorte, null, long).forEach(function (f) { o.add(M.maille(f[0], M.matiere(f[1], f[2]), { etape: 0, fin: 100, partage: true })); });
        if (x) { x = x.clone().addScaledVector(z, -x.dot(z)).normalize(); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, new T.Vector3().crossVectors(z, x), z)); }
        o.position.copy(ou); parent.add(o); return o;
      }
      l.forEach(function (c) {
        if (!/^Cuvette de charni/.test(c.nom)) return;
        var pc = v3(c.p), i = -1, deux;
        P.forEach(function (p, k) { if (p.ouvre && p.g && /^Porte/.test(p.q.nom) && p.boite.clone().expandByScalar(0.002).containsPoint(pc)) i = k; });
        if (i < 0) return;
        // k : l'axe de la charnière, debout (2) ou couché le long d'une porte relevante (0).
        var k = Math.abs((P[i].ouvre.a || [0, 0, 1])[0]) > 0.7 ? 0 : 2, kAutre = 2 - k;
        deux = emb.filter(function (o) { return Math.abs(Math.abs(o.p[k] - c.p[k]) - 16) < 1 && Math.hypot(o.p[kAutre] - c.p[kAutre], o.p[1] - c.p[1]) < 90; }).slice(0, 2); if (deux.length < 2) return;
        var n = new T.Vector3().fromArray(c.n).normalize(), ne = new T.Vector3().fromArray(deux[0].n).normalize(), pe = v3(deux[0].p).add(v3(deux[1].p)).multiplyScalar(0.5), axe = new T.Vector3().fromArray(P[i].ouvre.o), bord = axe.clone().sub(pc); bord.setComponent(k, 0);
        var fond = n.clone().multiplyScalar(-1), h = { porte: i, axe: new T.Vector3().setComponent(k, 1), bout: pe.clone().addScaledVector(ne, -0.0115).addScaledVector(fond.clone().addScaledVector(ne, -fond.dot(ne)).normalize(), -0.039), creux: pc.clone().addScaledVector(bord.normalize(), 0.004).addScaledVector(n, 0.003).sub(axe) };
        h.coude = h.creux.clone().addScaledVector(bord, 0.0135).addScaledVector(n, -0.0135);   // les biellettes sortent de la cuvette avant de contourner le chant de la porte
        h.fixe = poserForme("charniere", gPieces, pe, fond, ne); h.cuvette = poserForme("cuvette", P[i].pivot, pc.clone().sub(axe), bord, n); h.liens = [poserForme("biellette", gPieces, h.bout), poserForme("biellette", gPieces, h.bout)];
        charnieres.push(h);
      });
      // Les compas à gaz d'une porte relevante : 245 mm ouvert, 165 fermé, plus courts sur une petite porte. Mêmes points que sur une notice.
      P.forEach(function (p, i) {
        if (!p.q.compas || !p.ouvre || !p.g) return;
        var o = p.ouvre.o, e = p.q.ep / 1000, f = Math.min(1, ((p.boite.max.z - p.boite.min.z) - 0.04) / 0.25); if (f < 0.35) return;
        p.q.compas.forEach(function (c) {
          var x = c[0] / 1000, r = 0.011, xr = x + c[1] * r, ya = o[1] + e, A0 = new T.Vector3(xr, ya + 0.037, o[2] - 0.237 * f), B0 = new T.Vector3(xr - o[0], e + r, -0.074 * f), lg = Math.round(150 * f);
          verins.push({ porte: i, a: A0, b: B0, pattes: [poserForme("patteverin", gPieces, new T.Vector3(x, A0.y, A0.z), new T.Vector3(0, 1, 0), new T.Vector3(-c[1], 0, 0)), poserForme("patteverin", p.pivot, new T.Vector3(B0.x, e, B0.z), new T.Vector3(1, 0, 0), new T.Vector3(0, -1, 0))],
            corps: poserForme("verin", gPieces, A0, null, null, lg), tige: poserForme("tigeverin", gPieces, A0, null, null, lg) });
        });
      });
    }
    function suivreCharnieres() {
      var a = new T.Vector3(), b = new T.Vector3(), z = new T.Vector3();
      function visible(p) { return p.mailles[0] && p.mailles[0].userData.etape < 1000; }
      function enPlace(p) { return visible(p) && isole < 0 && eclat < 0.01 && p.g.position.length() < 0.001 && !Object.keys(plis).length; }
      verins.forEach(function (h) {
        var p = P[h.porte], tient = enPlace(p); montrer(h.pattes[1], visible(p)); [h.pattes[0], h.corps, h.tige].forEach(function (o) { montrer(o, tient); }); if (!tient) return;
        b.copy(h.b).applyQuaternion(p.pivot.quaternion).add(p.pivot.position); z.copy(b).sub(h.a).normalize();
        h.corps.position.copy(h.a); h.corps.quaternion.setFromUnitVectors(axeZ, z); h.tige.position.copy(b); h.tige.quaternion.setFromUnitVectors(axeZ, z.negate());
      });
      charnieres.forEach(function (h) {
        var p = P[h.porte], haut = h.axe, vue = visible(p), tient = enPlace(p);
        montrer(h.cuvette, vue); [h.fixe].concat(h.liens).forEach(function (o) { montrer(o, tient); }); if (!tient) return;
        a.copy(h.bout);
        [h.coude, h.creux].forEach(function (x, i) {
          var o = h.liens[i]; b.copy(x).applyQuaternion(p.pivot.quaternion).add(p.pivot.position); z.copy(b).sub(a); var l = z.length(); z.divideScalar(l || 1);
          o.position.copy(a); o.scale.set(1, 1, Math.max(0.001, l)); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(haut, z), haut, z)); a.copy(b);
        });
      });
    }
    function decale(i, e) {
      var p = P[i], k = adoucir((e - p.tot) / (1 - 0.45)), ex = p.q.ex || [0, 0, 0];
      return [ex[0] * k / 1000, ex[1] * k / 1000, ex[2] * k / 1000];
    }
    var axeZ = new T.Vector3(0, 0, 1), tq = new T.Quaternion();
    function place() {
      if (!R) return;
      var etat = film ? filmA(instant) : null, o = adoucir(film ? etat.portes : ouvert), oT = film ? etat.tiroirs : o;
      P.forEach(function (p, i) {
        if (!p.g) return;
        var d = film ? etat.dec[i] : decale(i, eclat), cache = film ? !etat.vu[i] : isole >= 0 && isole !== i && !(P[isole].q.groupe && P[isole].q.groupe === p.q.groupe && false);
        if (isole === i && !film) d = [0, 0, 0];
        var pe = film && etat.poses[i];   // sur l'établi du film : couchée, le temps d'un perçage ou d'un chant
        if (pe) { p.g.quaternion.copy(pe.q); p.g.position.copy(pe.tr); p.g.position.z += pe.dz; cache = false; }
        else { p.g.quaternion.identity(); p.g.position.set(d[0], d[1], d[2] - (film ? 0 : descendu[i] || 0)); }
        if (p.ouvre) { if (p.ouvre.a) p.pivot.quaternion.setFromAxisAngle(new T.Vector3().fromArray(p.ouvre.a), p.ouvre.ang * o); else p.pivot.quaternion.setFromAxisAngle(axeZ, p.ouvre.ang * o); }
        else if (p.glisse) p.pivot.position.set((p.glisse.dx || 0) * oT, (p.glisse.dy || 0) * oT, 0);
        p.mailles.forEach(function (m) { m.userData.etape = cache ? 1000 : 0; });
      });
      suivreCharnieres();
      // Le sol du studio descend avec la pièce la plus basse de l'éclaté : rien ne passe au travers.
      if (sol && !film) { var bas = 0; P.forEach(function (p, i) { if (p.g) bas = Math.min(bas, p.boite.min.z + p.g.position.z - boite.min.z); }); sol.position.z = bas; }
      retourner();
      if (film) { poserLieu(DEHORS.indexOf(R.gen) >= 0 || instant >= film.fini ? "projet" : "atelier"); placerFix(etat); placerEtabli(etat); placerQuinc(etat); }
      var sf = film ? etat.finis.join() : ""; if (sf !== finisVus) { finisVus = sf; finis = {}; if (film) etat.finis.forEach(function (i) { finis[i] = true; }); colorer(); }
      // Ce qui est posé sur le meuble (décor) ne reste que sur un meuble fini.
      M.etape(film ? (instant >= film.fini ? 99 : 50) : eclat > 0.01 || isole >= 0 || Object.keys(plis).length ? 98 : 99);
    }
    S.place = place;
    function colorer() {
      P.forEach(function (p, i) {
        p.mailles.forEach(function (m) {
          var u = m.userData; if (!u.base) u.base = u.matiere;
          u.matiere = i === choisi ? teinte(u.base, "#FFB000", 0.5) : etats[i] ? teinte(u.base, etats[i], 0.42) : finis[i] && !eclaire ? vernie(u.base) : u.base;
        });
      });
    }
    S.choisir = function (i) { choisi = i; colorer(); M.redessiner(); };
    S.isoler = function (i) { isole = i; place(); if (i >= 0) S.cadrer({ boite: P[i].boite.clone().expandByScalar(0.03) }); else S.cadrer(); };
    S.isole = function () { return isole; };
    S.eclate = function (e) {
      eclat = e; place();
      // Éclaté, le meuble prend plus de place : les ombres couvrent alors tout ce qu'il occupe, sinon elles sont coupées net.
      var large = e > 0.01; if (sol && large !== !!sol.userData.large) { sol.userData.large = large; var b = boiteVue(large ? 1 : 0); M.lumiere({ zone: [[b.min.x - 1.2, b.min.y - 1.2, b.min.z - 0.02], [b.max.x + 1.2, b.max.y + 1.2, b.max.z + 0.6]] }); }
    };
    S.ouvre = function (oui) {
      cancelAnimationFrame(animPortes); var de = ouvert, vers = oui ? 1 : 0, t0 = performance.now();
      (function pas() { var x = Math.min(1, (performance.now() - t0) / 800); ouvert = de + (vers - de) * x; place(); if (x < 1) animPortes = requestAnimationFrame(pas); })();
    };
    S.aDesPortes = function () { return P.some(function (p) { return p.ouvre || p.glisse; }); };

    // ---------------------------------------------------------- décor et lumière
    function poserSol() {
      if (sol) { M.racine.remove(sol); vider(sol); sol.geometry.dispose(); }
      var b = boite.isEmpty() ? new T.Box3(new T.Vector3(), new T.Vector3(1, 1, 1)) : boite, z = R && R.gen === "carport" ? 0 : b.min.z;
      var g = new T.PlaneGeometry(40, 40); g.translate((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, z - 0.0005);
      sol = M.maille(g, ombreSol, { ombre: false, etape: 0, fin: 100 }); M.racine.add(sol);
      // Un quadrillage discret (10 cm, trait plus marqué tous les 50 cm) : il pose le meuble et donne l'échelle.
      var c = b.getCenter(new T.Vector3()), diag = b.min.distanceTo(b.max), q = matGrille.uniforms, gr = M.maille(g, matGrille, { ombre: false, recoit: false }); gr.userData = Object.create(sol.userData); gr.userData.matiere = matGrille; gr.renderOrder = 1; sol.add(gr);
      q.centre.value.set(c.x, c.y); q.rayon.value = Math.max(0.9, diag * 1.25); q.pas.value = diag > 3.4 ? 0.5 : 0.1;
      M.decor(null); aretes.force(1);
      // La lumière est déjà celle du studio (une pièce qu'on tire, un meuble qui change) : seules les ombres se recadrent.
      if (lumStudio) { M.lumiere({ ton: "studio", zone: [[b.min.x - 1.2, b.min.y - 1.2, b.min.z - 0.02], [b.max.x + 1.2, b.max.y + 1.2, b.max.z + 0.6]] }); return; }
      O.eclairer(M, toile, {}, null, b); lumStudio = true;
      // Un studio photo, réglé sur le plus difficile, un meuble blanc : le soleil vient d'en haut, un peu de la droite. Le
      // dessus, l'avant et le côté n'ont donc jamais le même ton, et les cases s'assombrissent vers le fond.
      M.lumiere({ ton: "studio", soleil: [0.38, -0.8, 1.15], soleilI: 1.9, soleilC: [1, 0.955, 0.89], cielI: 1.3, cielC: [0.95, 0.97, 1], env: 0.34, rebond: 0.3, sol: [0.6, 0.59, 0.56], expo: 0.93, soleilAngle: 0.1 });
    }
    var lumStudio = false, ombreSol = new T.ShadowMaterial({ opacity: 0.35, depthWrite: false });
    var matGrille = new T.ShaderMaterial({
      uniforms: { centre: { value: new T.Vector2() }, rayon: { value: 2 }, pas: { value: 0.1 } }, transparent: true, depthWrite: false,
      vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec2 p; uniform vec2 centre; uniform float rayon; uniform float pas;" +
        "float trait(float e){ vec2 q = (p - centre) / e, f = fwidth(q), d = abs(fract(q - 0.5) - 0.5) / f; return (1.0 - min(min(d.x, d.y), 1.0)) * (1.0 - smoothstep(0.12, 0.45, max(f.x, f.y))); }" +
        "void main(){ float a = max(trait(pas) * 0.16, trait(pas * 5.0) * 0.34) * smoothstep(rayon, rayon * 0.3, distance(p, centre)); if (a < 0.004) discard; gl_FragColor = vec4(vec3(0.03), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"
    });

    // ---------------------------------------------------------- le lieu du film
    // La fabrication se passe dans un atelier (sol de béton, murs, établi, bois en attente) ; un ouvrage de jardin se
    // monte dehors, sur place. Le dernier plan montre toujours l'ouvrage fini dans son univers.
    var gAtelier = null, atelierCle = "", lieu = "", DEHORS = ["bac", "abri", "poulailler", "carport"];
    var LUM_ATELIER = { soleil: [-1, -0.42, 1.12], soleilI: 2.25, soleilC: [1, 0.93, 0.82], cielI: 0.82, cielC: [0.93, 0.95, 1], env: 0.36, rebond: 0.55, sol: [0.5, 0.48, 0.45], flou: [1.6, 5], expo: 1, soleilAngle: 0.035 };
    function monterAtelier() {
      var b = boite.isEmpty() ? new T.Box3(new T.Vector3(), new T.Vector3(1, 1, 1)) : boite, cle = [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map(function (v) { return v.toFixed(2); }).join();
      if (gAtelier && cle === atelierCle) return;
      if (gAtelier) { vider(gAtelier); M.racine.remove(gAtelier); }
      gAtelier = new T.Group(); atelierCle = cle; M.racine.add(gAtelier);
      var cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, z0 = b.min.z, hx = Math.max(3.1, (b.max.x - b.min.x) / 2 + 2.3), hy = Math.max(2.9, (b.max.y - b.min.y) / 2 + 2.3), Hm = Math.max(6, b.max.z - b.min.z + 3.5);
      var mur = M.matiere("mur", "#CBD2CC"), beton = M.matiere("mur", "#ACA89F"), blanc = M.matiere("laque", "#D8D4CB"), bois = M.matiere("resineux", "#D2B182"), pin = M.matiere("resineux", "#C4A06A"), sombre = M.matiere("resineux", "#8A6A48"), acier = M.matiere("acier", "#8E949A");
      function pose(g, mat, x, y, z, o) { var m = M.maille(g, mat, Object.assign({ etape: 1000, fin: 1000 }, o || {})); m.position.set(x, y, z); gAtelier.add(m); return m; }
      function boiteA(w, d, h, mat, x, y, z, o) { return pose(A.deplier(new T.BoxGeometry(w, d, h)), mat, x, y, z + h / 2, o); }
      // Le sol : une dalle de béton, plus grande que la pièce.
      var gs = new T.PlaneGeometry(hx * 2 + 0.4, hy * 2 + 0.4); pose(gs, beton, cx, cy, z0 - 0.0005, { ombre: false });
      // Quatre murs : celui qui passe devant la caméra s'efface (drapeau « plan »), avec ce qui s'y appuie.
      var MURS = [
        { n: [0, -1], o: [cx, cy + hy], L: hx * 2 },   // nord
        { n: [-1, 0], o: [cx + hx, cy], L: hy * 2 },   // est
        { n: [0, 1], o: [cx, cy - hy], L: hx * 2 },    // sud
        { n: [1, 0], o: [cx - hx, cy], L: hy * 2 }     // ouest
      ];
      MURS.forEach(function (w) {
        w.plan = [w.n[0], w.n[1], 0, -(w.n[0] * w.o[0] + w.n[1] * w.o[1])]; w.t = [-w.n[1], w.n[0]];
        var long = Math.abs(w.n[0]) > 0.5;   // mur le long de y
        boiteA(long ? 0.1 : w.L + 0.2, long ? w.L + 0.2 : 0.1, Hm, mur, w.o[0] - w.n[0] * 0.05, w.o[1] - w.n[1] * 0.05, z0, { plan: w.plan, ombre: false });
        boiteA(long ? 0.014 : w.L, long ? w.L : 0.014, 0.09, blanc, w.o[0] + w.n[0] * 0.007, w.o[1] + w.n[1] * 0.007, z0, { plan: w.plan, ombre: false });
      });
      // u : le long du mur, v : vers l'intérieur de la pièce. Tout ce qui tient à un mur disparaît avec lui.
      function contre(w, u, v, z, du, dv, h, mat, o) {
        var long = Math.abs(w.n[0]) > 0.5;
        return boiteA(long ? dv : du, long ? du : dv, h, mat, w.o[0] + w.t[0] * u + w.n[0] * (v + dv / 2), w.o[1] + w.t[1] * u + w.n[1] * (v + dv / 2), z0 + z, Object.assign({ plan: w.plan }, o || {}));
      }
      var N = MURS[0], E = MURS[1], O2 = MURS[3];
      // L'établi du fond : plateau épais, quatre pieds, une tablette basse, un dosseret.
      var ue = hx * 0.12;
      contre(N, ue, 0.03, 0.86, 1.7, 0.62, 0.05, bois);
      [[-0.78, 0.06], [0.78, 0.06], [-0.78, 0.55], [0.78, 0.55]].forEach(function (q) { contre(N, ue + q[0], q[1], 0, 0.07, 0.07, 0.86, pin); });
      contre(N, ue, 0.08, 0.22, 1.56, 0.5, 0.022, pin); contre(N, ue, 0.06, 0.74, 1.5, 0.022, 0.1, pin); contre(N, ue, 0.55, 0.74, 1.5, 0.022, 0.1, pin);
      contre(N, ue, 0, 0.91, 1.7, 0.02, 0.16, bois);
      // Au-dessus : une tablette sur deux consoles, des pots et une caisse.
      contre(N, ue, 0, 1.52, 1.5, 0.24, 0.026, bois); [-0.6, 0.6].forEach(function (u) { contre(N, ue + u, 0, 1.3, 0.03, 0.2, 0.22, pin); });
      function pot(u, v, r, h, teinte) {
        var g = new T.CylinderGeometry(r, r, h, 24).rotateX(Math.PI / 2), c = new T.CylinderGeometry(r * 1.04, r * 1.04, h * 0.07, 24).rotateX(Math.PI / 2);
        pose(g, M.matiere("laque", teinte), N.o[0] + N.t[0] * (ue + u), N.o[1] + N.n[1] * v, z0 + 1.546 + h / 2, { plan: N.plan });
        pose(c, acier, N.o[0] + N.t[0] * (ue + u), N.o[1] + N.n[1] * v, z0 + 1.546 + h * 1.02, { plan: N.plan });
      }
      pot(-0.52, 0.12, 0.085, 0.19, "#E9E6DF"); pot(-0.3, 0.11, 0.07, 0.15, "#3F5E7A"); pot(-0.12, 0.13, 0.055, 0.11, "#B7702E");
      contre(N, ue + 0.38, 0.03, 1.546, 0.42, 0.19, 0.17, sombre);
      // Sur l'établi : quelques chutes empilées.
      contre(N, ue - 0.45, 0.14, 0.91, 0.5, 0.16, 0.02, pin); contre(N, ue - 0.42, 0.16, 0.93, 0.42, 0.14, 0.018, bois); contre(N, ue + 0.5, 0.2, 0.91, 0.3, 0.3, 0.018, M.matiere("laque", "#EDEBE5"));
      // Le bois en attente, debout contre le mur de droite : des planches et un panneau, légèrement inclinés.
      function debout(w, u, ep, large, haut, mat, pente) {
        var long = Math.abs(w.n[0]) > 0.5, g = A.deplier(new T.BoxGeometry(long ? ep : large, long ? large : ep, haut)); g.translate(0, 0, haut / 2);
        var m = pose(g, mat, w.o[0] + w.t[0] * u + w.n[0] * (ep / 2 + Math.sin(pente) * haut + 0.01), w.o[1] + w.t[1] * u + w.n[1] * (ep / 2 + Math.sin(pente) * haut + 0.01), z0, { plan: w.plan });
        if (long) m.rotation.y = w.n[0] * pente; else m.rotation.x = -w.n[1] * pente;   // le haut de la planche s'appuie au mur
        return m;
      }
      var ub = -hy * 0.5;
      debout(E, ub - 0.75, 0.018, 1.22, 2.44, M.matiere("laque", "#EFEDE7"), 0.07);
      [[0.05, 0.2, 2.4, pin, 0.09], [0.29, 0.15, 2.1, bois, 0.1], [0.47, 0.2, 2.4, sombre, 0.085], [0.7, 0.12, 1.8, pin, 0.11], [0.86, 0.15, 2.3, bois, 0.095]].forEach(function (q) { debout(E, ub + q[0], 0.022, q[1], q[2], q[3], q[4]); });
      // Un rayonnage bas sur le mur de gauche (visible quand la caméra passe de l'autre côté).
      var SO = { ombre: false };   // ce mur est souvent effacé : ses meubles ne doivent pas laisser d'ombre sans objet
      contre(O2, 0.4, 0, 0, 1.2, 0.4, 0.03, pin, SO); contre(O2, 0.4, 0, 0.45, 1.2, 0.4, 0.025, pin, SO); contre(O2, 0.4, 0, 0.9, 1.2, 0.4, 0.025, pin, SO);
      [-0.59, 0.59].forEach(function (u) { contre(O2, 0.4 + u, 0, 0, 0.025, 0.4, 0.925, pin, SO); });
      contre(O2, 0.15, 0.04, 0.475, 0.4, 0.3, 0.22, sombre, SO); contre(O2, 0.7, 0.05, 0.03, 0.45, 0.28, 0.25, M.matiere("laque", "#56624F"), SO);
    }
    function poserLieu(nom) {
      if (nom === lieu) return; lieu = nom; cams = null;
      if (nom === "projet") S.decor("auto");
      else {
        S.decor(null);   // le sol du studio et sa lumière
        if (nom === "atelier") { monterAtelier(); if (sol) voir(sol, false); M.lumiere({ ton: "neutre" }); M.lumiere(LUM_ATELIER); lumStudio = false; aretes.force(0.5); }
      }
      if (gAtelier) gAtelier.children.forEach(function (m) { m.userData.etape = nom === "atelier" ? 0 : 1000; });
      M.redessiner();
    }
    // Dans son décor, le projet prend sa finition (planches peintes, tôle ondulée, grillage sombre…) ; il la rend en sortant.
    var eclaire = null;
    function parer() {
      P.forEach(function (p) {
        if (p.parure) { p.parure.forEach(function (m) { p.pivot.remove(m); m.geometry.dispose(); }); p.mailles = p.mailles.filter(function (m) { return p.parure.indexOf(m) < 0; }); p.parure = null; }
        p.mailles.forEach(function (m) { var u = m.userData; if (!u.brut) { u.brut = u.base || u.matiere; u.porte = m.castShadow; } u.base = u.brut; u.cache = false; m.castShadow = u.porte; });
        if (eclaire && p.g) A.Decor.parer(M, eclaire, p);
      });
    }
    // nom : le décor voulu, "auto" pour celui du projet, ou null (le meuble seul). Refait seulement si le meuble a changé.
    S.decor = function (nom) {
      var cle = nom ? JSON.stringify([R.gen, R.dims, R.params && R.params.pose]) : "";
      if (nom && (cle !== decorCle || !gDecor)) {
        if (gDecor) { vider(gDecor); M.racine.remove(gDecor); }
        gDecor = new T.Group(); M.racine.add(gDecor); decorCle = cle;
        modDecor = At.modele3D(R, { decors: true, vide: true });
        // L'univers du projet (univers.js) : la coquille de l'atelier, meublée pour ce meuble-là.
        var photo = A.Decor && A.Univers;   // le décor calculé dans Blender (decor.js) ; à défaut, l'ancienne coquille
        gDecor.userData.r = O.construire(M, modDecor, gDecor, photo ? A.Decor.options(modDecor, modDecor.decor) : A.Univers ? A.Univers.options(modDecor, modDecor.decor) : null);
        if (photo) { var info = gDecor.userData.info = A.Decor.poser(M, modDecor, gDecor, modDecor.decor); gDecor.userData.cadre = info && info.cadre; }
        else if (A.Univers) gDecor.userData.cadre = A.Univers.poser(M, modDecor, gDecor, modDecor.decor);
      }
      decorNom = nom === "auto" ? modDecor.decor : nom;
      if (sol) sol.visible = !decorNom;
      if (decorNom) { if (sol) { M.racine.remove(sol); sol = null; } M.decor(decorNom); if (gDecor.userData.info) { A.Decor.eclairer(M, toile, gDecor.userData.info, boite); aretes.force(0); }
        else { M.lumiere({ ton: "neutre" }); O.eclairer(M, toile, modDecor, gDecor.userData.r.decors[decorNom], boite); aretes.force(0.4); }   // dans une pièce, les arêtes se font discrètes
        lumStudio = false;
      } else { if (eclaire) A.Decor.quitter(M, eclaire); poserSol(); }
      eclaire = decorNom && gDecor.userData.info || null; parer(); colorer();
      M.objets(objets);
    };
    S.decorActuel = function () { return decorNom; };
    S.objets = function (oui) { objets = oui; M.objets(oui); };

    // ---------------------------------------------------------- la caméra
    function boiteVue(e) {
      var b = new T.Box3(); P.forEach(function (p, i) { if (!p.g) return; var d = decale(i, e == null ? eclat : e); b.union(p.boite.clone().translate(new T.Vector3(d[0], d[1], d[2]))); });
      // Avec le décor : le meuble dans son univers, ce qui l'entoure de près compris.
      if (decorNom && gDecor && gDecor.userData.cadre && isole < 0 && !film && (e == null ? eclat : e) < 0.01) b.union(gDecor.userData.cadre);
      return b;
    }
    var AZ = -2.18, EL = 0.3;
    // La vue de photographe du décor (decor.js) : champ large, œil bas ; nul quand le projet n'est pas dans son décor.
    function vuePhoto() { var i = decorNom && gDecor && gDecor.userData.info; return i && isole < 0 && eclat < 0.01 && !film ? A.Decor.vue(M, toile, i) : null; }
    S.cadrer = function (o) {
      o = o || {}; manuel = false; var ph = vuePhoto(); if (ph && !o.boite) { if (o.doux === false) M.aller(ph); else voler(ph); return; }
      var c = M.camera(), v = M.cadrer(o.boite || boiteVue(), o.az != null ? o.az : c.az, o.el != null ? o.el : c.el, o.marges || S.marges);
      if (o.doux === false) M.aller(v); else voler(v);
    };
    S.marges = { haut: 0.1, bas: 0.12, cote: 0.1 };
    S.debut = function () { S.cadrer({ az: AZ, el: EL, doux: false }); };
    var vol = 0;
    function entre(a, b, k) {
      var da = b.az - a.az; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      var fa = a.fv || M.FOV, fb = b.fv || M.FOV, f = fa + (fb - fa) * k, ta = a.d * Math.tan(fa / 2), tb = b.d * Math.tan(fb / 2);   // la taille à l'image change régulièrement, même quand le champ s'ouvre
      return { az: a.az + da * k, el: a.el + (b.el - a.el) * k, d: ta * Math.pow(tb / ta, k) / Math.tan(f / 2), fv: (a.fv || b.fv) && Math.abs(f - M.FOV) > 1e-4 ? f : 0, cible: [0, 1, 2].map(function (i) { return a.cible[i] + (b.cible[i] - a.cible[i]) * k; }) };
    }
    function voler(v) {
      cancelAnimationFrame(vol); var a = M.camera(), t0 = performance.now();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { M.aller(v); return; }
      (function pas() { var k = Math.min(1, (performance.now() - t0) / 420); M.aller(entre(a, v, adoucir(k))); if (k < 1) vol = requestAnimationFrame(pas); })();
    }
    var bas = 0;
    toile.addEventListener("pointerdown", function () { bas++; cancelAnimationFrame(vol); });
    toile.addEventListener("pointermove", function (e) { if (e.buttons || e.pointerType === "touch") manuel = true; });
    toile.addEventListener("wheel", function () { manuel = true; }, { passive: true });
    S.manuel = function (x) { if (x != null) manuel = x; return manuel; };

    // ---------------------------------------------------------- toucher, projeter
    var lanceur = new T.Raycaster();
    S.toucher = function (fn) {
      M.toucher(function (ray) {
        if (!ray) return fn(-1);
        lanceur.set(new T.Vector3().fromArray(ray.o), new T.Vector3().fromArray(ray.d));
        var r = lanceur.intersectObjects(gPieces.children, true).filter(function (x) { return x.object.visible && x.object.userData.piece != null; })[0];
        fn(r ? r.object.userData.piece : -1);
      });
    };
    S.projeter = function (p) { var v = v3(p).project(M.camera3), w = toile.clientWidth, h = toile.clientHeight; return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, vu: v.z < 1 }; };
    S.apres = function (fn) { M.apres = fn; };
    S.M = M; S.aretes = aretes;
    S.voler = voler;
    // Le milieu d'une pièce à l'écran, là où elle est en ce moment (éclaté compris) : le repère d'une note.
    S.centre = function (i) { var p = P[i]; if (!p || !p.g) return null; var c = p.boite.getCenter(new T.Vector3()).add(p.g.position); return S.projeter([c.x * 1000, c.y * 1000, c.z * 1000]); };
    // Un point de l'écran ramené dans la scène, sur le plan qui fait face à la caméra et passe par ce qu'elle regarde
    // (millimètres) : un trait de stylo reste ainsi accroché au meuble quand l'image change de taille.
    // par : un point (millimètres) par où passe ce plan, à la place de ce que la caméra regarde.
    S.deprojeter = function (x, y, par) {
      var w = toile.clientWidth, h = toile.clientHeight, c = M.camera3, o = c.position.clone(), d = new T.Vector3(x / w * 2 - 1, 1 - y / h * 2, 0.5).unproject(c).sub(o).normalize();
      var n = c.getWorldDirection(new T.Vector3()), k = (par ? v3(par) : new T.Vector3().fromArray(M.camera().cible)).sub(o).dot(n) / (d.dot(n) || 1e-6), p = o.add(d.multiplyScalar(k));
      return [Math.round(p.x * 1000), Math.round(p.y * 1000), Math.round(p.z * 1000)];
    };

    // La pièce sous un point de l'écran : { i, p : le point touché, en millimètres } ou null.
    S.sous = function (x, y) {
      lanceur.setFromCamera(new T.Vector2(x / toile.clientWidth * 2 - 1, 1 - y / toile.clientHeight * 2), M.camera3);
      var r = lanceur.intersectObjects(gPieces.children, true).filter(function (k) { return k.object.visible && k.object.userData.piece != null; })[0];
      return r ? { i: r.object.userData.piece, p: [r.point.x * 1000, r.point.y * 1000, r.point.z * 1000] } : null;
    };
    // De combien une pièce est écartée de sa place en ce moment (vue éclatée), en millimètres.
    S.decale = function (i) { var p = P[i], g = p && p.g && p.g.position; return g ? [g.x * 1000, g.y * 1000, g.z * 1000] : [0, 0, 0]; };

    // ---------------------------------------------------------- essayer un objet dans le meuble
    // o.d : ses cotes une fois tourné ; o.pos : son coin bas (millimètres) ; o.sorte : sa forme ; o.t et o.sens : les triangles
    // d'un fichier 3D et le sens choisi ; o.ok : faux s'il ne rentre pas (rouge) ; o.piece : le tiroir qui le porte.
    var essai = null;
    S.essayer = function (o) {
      if (essai) { if (essai.parent) essai.parent.remove(essai); essai.traverse(function (x) { if (x.isMesh) x.geometry.dispose(); }); essai = null; }
      if (!o) { M.redessiner(); return; }
      // L'objet est construit debout, à ses cotes d'origine (w, d, h), puis tourné dans le sens choisi : s dit quel axe
      // d'origine devient la largeur, la profondeur et la hauteur. Un quart de tour, jamais un reflet de miroir.
      var s = o.sens || [0, 1, 2], c0 = [0, 0, 0]; s.forEach(function (a, i) { c0[a] = o.d[i] / 1000; });
      var w = c0[0], d = c0[1], h = c0[2], g = new T.Group(), gi = new T.Group(), rouge = o.ok ? null : "#C8402C";
      function m(geo, fam, c, dx, dy, dz) { if (dx || dy || dz) geo.translate(dx || 0, dy || 0, dz || 0); var x = M.maille(geo.attributes.uv ? geo : A.deplier(geo), M.matiere(fam, rouge || c), { etape: 0, fin: 100 }); gi.add(x); return x; }
      var rr = Math.min(0.006, w / 8, d / 8, h / 8);
      if (o.t) {
        var k = (o.k || 1) / 1000, b = o.boite, n = o.t.length / 3, pos = new Float32Array(n * 3), mi = [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, b[0][2]];
        for (var i = 0; i < n * 3; i++) pos[i] = (o.t[i] - mi[i % 3]) * k;
        var gf = new T.BufferGeometry(); gf.setAttribute("position", new T.BufferAttribute(pos, 3)); gf.computeVertexNormals(); m(gf, "plastique", "#8FA3B8");
      } else if (o.sorte === "carton") {
        m(A.pave(w, d, h, 0.004), "papier", "#B8926A", 0, 0, h / 2); m(new T.BoxGeometry(w + 0.0008, 0.05, 0.0008), "papier", "#D9C7A2", 0, 0, h + 0.0002);
        [-1, 1].forEach(function (c) { m(new T.BoxGeometry(0.0008, 0.05, Math.min(0.09, h * 0.4)), "papier", "#D9C7A2", c * (w / 2 + 0.0002), 0, h - Math.min(0.09, h * 0.4) / 2); });
        m(new T.BoxGeometry(w * 0.96, 0.0016, 0.0012), "papier", "#7A5E3E", 0, 0, h + 0.0008);
      } else if (o.sorte === "classeur") {   // le dos, avec son étiquette et son œillet, regarde vers l'avant
        m(A.pave(w, d, h, 0.003), "papier", "#2F4A5C", 0, 0, h / 2); m(new T.BoxGeometry(w * 0.64, 0.0008, h * 0.2), "papier", "#EFE7D5", 0, -d / 2, h * 0.66);
        m(tour([[0.007, -0.0006], [0.011, -0.0006], [0.011, 0.0006], [0.007, 0.0006]], 28).rotateX(Math.PI / 2), "acier", "#B9BCC0", 0, -d / 2, h * 0.3);
        m(new T.BoxGeometry(w * 0.84, d * 0.97, h * 0.955), "papier", "#EFE7D5", 0, d * 0.02, h / 2);
      } else if (o.sorte === "livre") {
        m(A.pave(w, d, h, 0.0025, 2), "papier", "#7A3B2E", 0, 0, h / 2); m(new T.BoxGeometry(Math.max(0.002, w - 0.005), d - 0.003, 0.0012), "papier", "#EFE7D5", 0, 0.002, h);
        [0.16, 0.82].forEach(function (c) { m(new T.BoxGeometry(w + 0.0004, 0.002, 0.004), "laque", "#D9B45A", 0, -d / 2, h * c); });
      } else if (o.sorte === "bouteille") {
        var r = Math.min(w, d) / 2;
        m(tour([[0, 0], [r * 0.92, 0], [r, 0.004], [r, h * 0.6], [r * 0.36, h * 0.78], [r * 0.36, h * 0.965], [r * 0.42, h * 0.97], [r * 0.42, h], [0, h]], 36), "laque", "#2F4A3A");
        m(tour([[r * 0.37, h * 0.9], [r * 0.44, h * 0.9], [r * 0.44, h + 0.0006], [0, h + 0.0006]], 28), "laque", "#C4A24A");
      } else if (o.sorte === "bac") {
        m(A.pave(w - 0.012, d - 0.012, h - 0.02, 0.012), "plastique", "#DDE3E6", 0, 0, (h - 0.02) / 2); m(A.pave(w, d, 0.02, 0.006), "plastique", "#3F6E8C", 0, 0, h - 0.01);
        [-1, 1].forEach(function (c) { m(A.pave(0.012, Math.min(0.09, d * 0.4), 0.02, 0.004), "plastique", "#3F6E8C", c * (w / 2 - 0.003), 0, h - 0.028); });
      } else if (o.sorte === "panier") {
        m(new T.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2 * 0.82, 1, 4, 6).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(w - 0.012, d - 0.012, h - 0.02), "papier", "#C9A46E", 0, 0, (h - 0.02) / 2);
        m(A.pave(w, d, 0.022, 0.008), "papier", "#A8824F", 0, 0, h - 0.011);
      } else if (o.sorte === "microondes") {
        m(A.pave(w, d, h, 0.008), "laque", "#D8D9DA", 0, 0, h / 2); m(A.pave(w * 0.68, 0.004, h * 0.78, 0.002), "laque", "#23262B", -w * 0.13, -d / 2, h / 2);
        m(A.pave(w * 0.2, 0.004, h * 0.78, 0.002), "laque", "#3A3D43", w * 0.36, -d / 2, h / 2); m(tour([[0, 0], [0.016, 0], [0.014, 0.012], [0, 0.012]], 28).rotateX(Math.PI / 2), "acier", "#B9BCC0", w * 0.36, -d / 2 - 0.002, h * 0.3);
      } else if (o.sorte === "tele") {
        var ep = Math.min(0.045, d * 0.3); m(A.pave(w, ep, h * 0.93, 0.004), "laque", "#1D1F24", 0, 0, h * 0.07 + h * 0.465); m(A.pave(w * 0.975, 0.0012, h * 0.9, 0), "laque", "#0B0C0F", 0, -ep / 2, h * 0.07 + h * 0.47);
        m(A.pave(w * 0.34, d * 0.9, 0.008, 0.003), "laque", "#2B2E33", 0, 0, 0.004); m(A.pave(w * 0.07, ep, h * 0.08, 0.002), "laque", "#2B2E33", 0, 0, h * 0.04);
      } else {   // un gabarit : le volume de l'objet, à ses cotes, avec un filet clair sur le dessus
        m(A.pave(w, d, h, rr), "laque", "#4C8C7A", 0, 0, h / 2); m(A.pave(Math.max(0.004, w - 0.024), Math.max(0.004, d - 0.024), 0.0012, 0), "laque", "#BFE0D4", 0, 0, h + 0.0002);
      }
      var impair = (s[0] === 1 && s[1] === 0) || (s[0] === 0 && s[1] === 2) || (s[0] === 2 && s[1] === 1), e = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      s.forEach(function (a, i) { e[i * 3 + a] = i === 0 && impair ? -1 : 1; });
      var tourne = new T.Group(); tourne.applyMatrix4(new T.Matrix4().set(e[0], e[1], e[2], 0, e[3], e[4], e[5], 0, e[6], e[7], e[8], 0, 0, 0, 0, 1));
      gi.position.z = -h / 2; tourne.add(gi); g.add(tourne);
      // o.tourne : rangé par le côté, dans l'aile d'un L. L'objet fait un quart de tour : sa largeur suit y, son dos regarde l'intérieur.
      var ox = o.pos[0] + o.d[o.tourne ? 1 : 0] / 2, oy = o.pos[1] + o.d[o.tourne ? 0 : 1] / 2; if (o.tourne) g.rotation.z = -o.tourne * Math.PI / 2;
      g.position.set(ox / 1000, oy / 1000, (o.pos[2] + o.d[2] / 2) / 1000 + 0.0006 - (champ && o.piece != null ? champ(o.piece, ox, oy) / 1000 : 0));
      var hote = o.piece != null && P[o.piece] && P[o.piece].glisse ? P[o.piece].pivot : M.racine; hote.add(g); essai = g; M.redessiner();
    };

    // ---------------------------------------------------------- tester : plier et charger
    // Un panneau n'a que ses coins : on le recoupe en tranches avant de le courber.
    function trancher(g, axe, x0, x1, n) {
      var p = g.attributes.position.array, nn = g.attributes.normal.array, u = g.attributes.uv.array, tris = [], i, k;
      for (i = 0; i < p.length / 9; i++) { var t = []; for (k = 0; k < 3; k++) { var a = (i * 3 + k); t.push([p[a * 3], p[a * 3 + 1], p[a * 3 + 2], nn[a * 3], nn[a * 3 + 1], nn[a * 3 + 2], u[a * 2], u[a * 2 + 1]]); } tris.push(t); }
      for (k = 0; k <= n; k++) {
        var x = x0 + (x1 - x0) * k / n, sortie = [];
        tris.forEach(function (t) {
          var av = [], ap = [];
          for (var j = 0; j < 3; j++) {
            var A1 = t[j], B1 = t[(j + 1) % 3], da = A1[axe] - x, db = B1[axe] - x;
            if (da <= 1e-7) av.push(A1); if (da >= -1e-7) ap.push(A1);
            if (da > 1e-7 && db < -1e-7 || da < -1e-7 && db > 1e-7) { var f = da / (da - db), q = A1.map(function (v, z) { return v + (B1[z] - v) * f; }); av.push(q); ap.push(q); }
          }
          [av, ap].forEach(function (l) { for (var j = 1; j + 1 < l.length; j++) { var w = [l[0], l[j], l[j + 1]]; if (w.some(function (v) { return Math.abs(v[axe] - x) > 1e-6; })) sortie.push(w); } });
        });
        tris = sortie;
      }
      var P2 = [], N2 = [], U2 = []; tris.forEach(function (t) { t.forEach(function (v) { P2.push(v[0], v[1], v[2]); N2.push(v[3], v[4], v[5]); U2.push(v[6], v[7]); }); });
      var r = new T.BufferGeometry(); r.setAttribute("position", new T.Float32BufferAttribute(P2, 3)); r.setAttribute("normal", new T.Float32BufferAttribute(N2, 3)); r.setAttribute("uv", new T.Float32BufferAttribute(U2, 2));
      return r;
    }
    function fleche(from, vers, long, coul) {
      var g = new T.Group(), r = long * 0.045, m = M.matiere("laque", coul || "#E8A400"), cone = r * 4.6;
      var f = M.maille(fondre([new T.CylinderGeometry(r, r, long - cone, 24).rotateX(Math.PI / 2).translate(0, 0, (long - cone) / 2), new T.ConeGeometry(r * 2.5, cone, 32).rotateX(Math.PI / 2).translate(0, 0, long - cone / 2)]), m, { etape: 0, fin: 100 });
      if (!f.geometry.attributes.uv) f.geometry = A.deplier(f.geometry);
      g.add(f); g.position.copy(from); g.quaternion.setFromUnitVectors(axeZ, vers.clone().normalize()); return g;
    }
    var LIVRES = ["#7A3B2E", "#2F4A5C", "#8A7B52", "#3F5B45", "#B7A98B", "#5A3A4A", "#C4A24A", "#39424E", "#9C5B3C", "#D8CFBC"];
    function hasard(n) { var g = n * 7919 + 17; return function () { g = (g * 16807) % 2147483647; return (g - 1) / 2147483646; }; }
    // Une copie d'un objet de la bibliothèque. clone() passe userData par du texte : les matières qui s'y trouvent n'en reviennent pas, on les redonne.
    function copier(ob) { var p = ob.clone(), de = []; ob.traverse(function (o) { de.push(o); }); var i = 0; p.traverse(function (o) { o.userData = Object.assign({}, de[i++].userData, o.isMesh ? { partage: true } : null); }); return p; }
    // Les livres, la vaisselle ou les objets posés sur un élément, à la mesure des kilos. Chaque chose se pose dans sa niche (el.zones,
    // mecanique.js), là où le calcul la compte, et descend avec la planche : desc(piece, x, y), en millimètres à l'image.
    function garnir(el, type, kg, desc) {
      var h = hasard(el.piece + 3), b = el.bornes, z = el.dessus, g = new T.Group(); gCharge.add(g);
      var Z = (el.zones || [{ x0: b[0][0] + 15, x1: b[1][0] - 15, y: function () { return [b[0][1], b[1][1]]; } }]).filter(function (o) { return !el.charge || !el.charge.centre || !el.zones || o.seule; }), long = Z.reduce(function (t, o) { return t + o.x1 - o.x0; }, 0);
      function zPli(x, y) { return desc(el.piece, x, y) / 1000; }
      function poser(obj, x, y, dz) { obj.position.set(x / 1000, y / 1000, (z + (dz || 0)) / 1000 - zPli(x, y)); g.add(obj); }
      function m(geo, fam, coul) { return M.maille(geo, M.matiere(fam, coul), { etape: 0, fin: 100 }); }
      var lot = type === "livres" ? new A.Lot() : null;
      Z.forEach(function (o) {
        // o.tourne : l'aile d'un L, ouverte sur son côté. Sa longueur se compte en y, sa profondeur en x ; les dos regardent l'intérieur.
        var tr = o.tourne || 0; function la(t, d) { return tr ? [tr * d, t] : [t, d]; }
        var x0 = o.x0 + 10, x1 = o.x1 - 10, d0 = o.y((x0 + x1) / 2); if (!d0 || x1 - x0 < 50) return;
        // La hauteur libre, une fois la planche du dessus pliée elle aussi.
        var libre = 420; R.pieces.forEach(function (q, i) { if (i === el.piece) return; var c = At.boiteEnglobante([q]), e0 = la(x0, d0[0]), e1 = la(x1, d0[1]), xa = Math.min(e0[0], e1[0]), xb = Math.max(e0[0], e1[0]), ya = Math.min(e0[1], e1[1]), yb = Math.max(e0[1], e1[1]); if (c[0][2] > z + 30 && c[0][2] - z < libre + 60 && c[1][0] > xa + (tr ? 30 : 0) && c[0][0] < xb - (tr ? 30 : 0) && c[1][1] > ya + 30 && c[0][1] < yb - 30) [0, 0.25, 0.5, 0.75, 1].forEach(function (f) { var w = la(x0 + (x1 - x0) * f, (d0[0] + d0[1]) / 2), x = w[0], y = w[1]; libre = Math.min(libre, c[0][2] - z - Math.max(0, desc(i, x, y) - desc(el.piece, x, y))); }); });
        if (type === "livres") {
          var fin = x0 + (x1 - x0) * Math.min(1, kg / (30 * long / 1000)), x = x0, hm = Math.min(265, libre - 25); if (hm < 60) return;
          while (x < fin) {
            var ep = 18 + h() * 30, ht = hm * (0.72 + 0.28 * h()), c = LIVRES[Math.floor(h() * LIVRES.length)], xb = x + ep / 2, d = o.y(xb), k0 = h(), k1 = h(); if (x + ep > x1) break; x += ep + 0.8; if (!d) continue;
            var pf = Math.min(180, d[1] - d[0] - 30) * (0.82 + 0.18 * k0), yb = d[0] + 12 + pf / 2 + k1 * 6, mm = function (y, zz) { var w = la(xb, y), c = la(xb, yb), q = new T.Matrix4().makeTranslation(w[0] / 1000, w[1] / 1000, (z + zz) / 1000 - zPli(c[0], c[1])); return tr ? q.multiply(new T.Matrix4().makeRotationZ(-tr * Math.PI / 2)) : q; };
            lot.ajouter(A.pave(ep / 1000, pf / 1000, ht / 1000, 0.0025, 2), M.matiere("papier", c), mm(yb, ht / 2));
            lot.ajouter(new T.BoxGeometry((ep - 5) / 1000, (pf - 3) / 1000, 0.0012), M.matiere("papier", "#EFE7D5"), mm(yb, ht));
            [0.18, 0.8].forEach(function (k) { if (h() < 0.65) lot.ajouter(new T.BoxGeometry((ep + 0.4) / 1000, 0.002, 0.004), M.matiere("laque", "#D9B45A"), mm(yb - pf / 2, ht * k)); });
          }
        } else if (type === "vaisselle" || type === "repas") {
          var ra = Math.min(125, (d0[1] - d0[0]) / 2 - 20, (x1 - x0) / 2), part = kg * (o.x1 - o.x0) / long, n = Math.max(1, Math.min(Math.floor((x1 - x0) / (ra * 2 + 25)), Math.ceil(part / 5))), pile = type === "repas" ? 2 : Math.max(2, Math.min(14, Math.floor((libre - 40) / 9), Math.round(part / n / 0.55))); if (ra < 40 || libre < 60) return;
          var as = A.deplier(tour([[0, 0], [ra * 0.55, 0], [ra * 0.6, 2], [ra * 0.98, 16], [ra, 18], [ra * 0.97, 18.5], [ra * 0.58, 5], [0, 4.5]].map(function (p) { return [p[0] / 1000, p[1] / 1000]; }), 48));
          for (var i = 0; i < n; i++) { var xa = x0 + (x1 - x0) * (i + 0.5) / n, da = o.y(xa); if (da) for (var j = 0; j < pile; j++) poser(m(as, "ceramique", i % 3 === 1 ? "#A9B7AE" : "#F1EDE4"), la(xa, (da[0] + da[1]) / 2)[0], la(xa, (da[0] + da[1]) / 2)[1], j * 7.5); }
        } else if (type === "objets") {
          var nb = Math.max(1, Math.min(4, Math.round((x1 - x0) / 260))), hv = Math.min(230, libre - 30); if (hv < 50) return;
          for (var v = 0; v < nb; v++) {
            var xv = x0 + (x1 - x0) * (v + 0.5) / nb, dv = o.y(xv); if (!dv) continue;
            var k = hv / 1000 * (0.65 + 0.35 * h()), r = Math.min(0.055, (dv[1] - dv[0]) / 2600), pr = v % 2 ? [[0, 0], [r * 0.7, 0], [r * 1.05, k * 0.25], [r, k * 0.55], [r * 0.45, k * 0.8], [r * 0.5, k], [r * 0.42, k], [r * 0.36, k * 0.8], [0, k * 0.6]] : [[0, 0], [r * 1.05, 0], [r * 1.1, 0.006], [r * 1.15, k * 0.55], [r * 1.05, k * 0.55], [r, 0.02], [0, 0.02]];
            var courbe = new T.SplineCurve(pr.map(function (p) { return new T.Vector2(p[0], p[1]); })).getPoints(40).map(function (p) { return [Math.max(0, p.x), Math.max(0, p.y)]; });
            poser(m(A.deplier(tour(v % 2 ? courbe : pr, 40)), v % 2 ? "ceramique" : "gres", ["#C9B79C", "#6F7F78", "#B96F4E", "#E6E0D3"][v]), la(xv, (dv[0] + dv[1]) / 2)[0], la(xv, (dv[0] + dv[1]) / 2)[1]);
          }
        } else {
          var wm = la((x0 + x1) / 2, (d0[0] + d0[1]) / 2), xm = wm[0], ym = wm[1], id = type === "bureau" ? "ordinateur_portable" : type === "lourd" ? "sac" : null;
          if (id && libre > 160) objet(id).then(function (ob) { if (!ob || !g.parent) return; var p = copier(ob); var bb = new T.Box3().setFromObject(p), l = bb.max.x - bb.min.x, e = Math.min(1, (x1 - x0) / 1000 / l, (d0[1] - d0[0]) / 1000 / (bb.max.y - bb.min.y), (libre - 20) / 1000 / (bb.max.z - bb.min.z)); p.scale.setScalar(e); p.rotation.z = -tr * Math.PI / 2; poser(p, xm, ym); M.redessiner(); });
          var lf = Math.min(0.34, Math.max(0.14, (x1 - x0) / 4000)); if (!id || libre <= 160) { var f = fleche(new T.Vector3(xm / 1000, ym / 1000, z / 1000 - zPli(xm, ym) + Math.min(lf, libre / 1000 * 0.9) + 0.004), new T.Vector3(0, 0, -1), Math.min(lf, libre / 1000 * 0.9)); g.add(f); }
        }
      });
      if (lot) lot.mailles(M, { etape: 0, fin: 100 }, g);
    }
    // Un meuble entier : chaque pièce suit le champ calculé (an.bouge). Une planche se courbe, un montant descend avec ce qui le porte,
    // une porte avec ses montants : ce qui se touche bouge ensemble, rien ne se traverse.
    function affaisser(an, facteur) {
      P.forEach(function (p, i) {
        var c = an.bouge(i); if (!c || !p.g) return;
        if (p.ouvre || p.glisse || p.q.forme || /^Poign/.test(p.q.nom)) { descendu[i] = c.f((p.boite.min.x + p.boite.max.x) * 500, p.boite.min.y * 1000) * facteur / 1000; plis[i] = true; return; }
        var lx = p.boite.max.x - p.boite.min.x, ly = p.boite.max.y - p.boite.min.y;
        p.mailles.forEach(function (m) {
          var g0 = m.userData.droit || (m.userData.droit = m.geometry), g = g0.clone();
          if (c.plaque || c.bande) g = trancher(g0, 0, p.boite.min.x, p.boite.max.x, Math.min(44, Math.ceil(lx / 0.05)));
          if (c.plaque) { var h = trancher(g, 1, p.boite.min.y, p.boite.max.y, Math.min(8, Math.ceil(ly / 0.09))); g.dispose(); g = h; }
          var z = g.attributes.position; for (var k = 0; k < z.count; k++) z.setZ(k, z.getZ(k) - c.f(z.getX(k) * 1000, z.getY(k) * 1000, z.getZ(k) * 1000) * facteur / 1000);
          m.geometry = g; aretes.refaire(m);
        });
        plis[i] = true;
      });
    }
    var descendu = {};
    // analyse : Mecanique.analyser ; facteur : de combien la courbe est grossie pour se voir ; couleurs par état.
    S.tester = function (an, facteur, couleurs, montrer) {
      S.finTest(true); if (!an) { M.redessiner(); return; }
      if (an.bouge) {
        affaisser(an, facteur); var desc = function (i, x, y) { var c = an.bouge(i); return c ? c.f(x, y, 1e6) * facteur : 0; }; champ = desc;
        an.elements.forEach(function (el) { if (el.tombe) etats[el.piece] = couleurs.trop; if (!el.res) return; [el.piece].concat((el.plaque.renforts || []).map(function (q) { return q.piece; })).forEach(function (i) { etats[i] = couleurs[el.res.etat]; }); });
        if (montrer) an.meuble.S.plaques.forEach(function (s) { var el = s.el; if (!el || !el.charge || !el.zones.length || !el.sol && !el.res) return; garnir(el, el.charge.nom === "Objets" ? "objets" : an.type, el.sol ? el.charge.kg || el.charge.lin * 99 : el.res.kg, desc); });
        colorer(); place(); return;
      }
      an.elements.forEach(function (el) {
        if (!el.res) return;
        var axe = el.travers ? 1 : 0, a = el.travers ? el.bornes[0][1] : el.x0, b = el.travers ? el.bornes[1][1] : el.x1, amp = el.res.fin * facteur / 1000, centre = el.charge && el.charge.centre, sensY = el.terre;
        var liste = [el.piece].concat(el.avec || []);
        if (el.renfort) R.pieces.forEach(function (q, i) { if (!/^Renfort/.test(q.nom)) return; var c = At.boiteEnglobante([q]); if (Math.abs(c[1][2] - el.bornes[0][2]) < 1 && c[0][0] < b && c[1][0] > a) liste.push(i); });
        if (sensY) { liste = []; R.pieces.forEach(function (q, i) { if (q.nom === "Planche de long côté" || el.ajoure && false) liste.push(i); }); }
        liste.forEach(function (i) {
          etats[i] = etats[i] === couleurs.trop ? etats[i] : couleurs[el.res.etat];
          var p = P[i]; if (!p || !p.g) return;
          p.mailles.forEach(function (m) {
            var g0 = m.userData.droit || (m.userData.droit = m.geometry), g = trancher(plis[i] ? m.geometry : g0, axe, a / 1000, b / 1000, 22), z = g.attributes.position;
            // La planche d'un bac se bombe vers l'extérieur, d'autant moins qu'elle est haute : la terre pousse plus en bas.
            var dehors = sensY ? (p.boite.min.y < R.dims[1] / 2000 ? -1 : 1) * Math.max(0.15, 1 - (p.boite.min.z * 1000) / R.dims[2]) : 0;
            for (var k = 0; k < z.count; k++) { var f = Mecanique.forme(((axe ? z.getY(k) : z.getX(k)) * 1000 - a) / (b - a), centre) * amp; if (sensY) z.setY(k, z.getY(k) + f * dehors); else z.setZ(k, z.getZ(k) - f); }
            if (m.geometry !== g0) m.geometry.dispose(); m.geometry = g; aretes.refaire(m);
          });
          plis[i] = true;
        });
        if (!montrer || el.terre) return;
        if (el.travers && !el.charge.centre || el.travers && an.elements.length > 1) return;   // une seule charge dessinée par plateau
        garnir(el, el.basse || el.charge === Mecanique.CHARGES.objets ? "objets" : an.type, el.res.kg, function (i, x) { return axe || liste.indexOf(i) < 0 ? 0 : Mecanique.forme((x - a) / (b - a), centre) * amp * 1000; });
      });
      colorer(); place();
    };
    S.finTest = function (garde) {
      Object.keys(plis).forEach(function (i) { if (P[i]) P[i].mailles.forEach(function (m) { if (m.userData.droit && m.geometry !== m.userData.droit) { m.geometry.dispose(); m.geometry = m.userData.droit; aretes.refaire(m); } }); });
      plis = {}; etats = {}; descendu = {}; champ = null; vider(gCharge); if (!garde) { colorer(); place(); }
    };
    // La force qui ferait basculer le meuble : une flèche vers soi, en haut.
    S.tirer = function (b) {
      if (!b) return; var L = Math.min(0.45, Math.max(0.22, R.dims[2] / 5000));
      gCharge.add(fleche(new T.Vector3((R.dims[0] - 9) / 1000, boite.min.y - 0.01, b.h / 1000 + boite.min.z), new T.Vector3(0, -1, 0), L)); M.redessiner();
    };

    // ---------------------------------------------------------- le film du montage
    // Les outils électriques de la bibliothèque sont posés avec leur câble enroulé à côté : en main, on le retire.
    var SANS_CABLE = { scie_circulaire: function (v) { return v.y < 0.03; }, ponceuse: function (v) { return v.x < -0.08 && v.y < -0.02; } };
    function rogner(o, garder) {
      o.updateMatrixWorld(true); var inv = new T.Matrix4().copy(o.matrixWorld).invert(), v = new T.Vector3(), mat = new T.Matrix4();
      o.traverse(function (m) {
        if (!m.isMesh) return;
        var g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), P = g.attributes.position, n = P.count / 3, ok = [];
        mat.multiplyMatrices(inv, m.matrixWorld);
        for (var t = 0; t < n; t++) { v.set(P.getX(t * 3) + P.getX(t * 3 + 1) + P.getX(t * 3 + 2), P.getY(t * 3) + P.getY(t * 3 + 1) + P.getY(t * 3 + 2), P.getZ(t * 3) + P.getZ(t * 3 + 1) + P.getZ(t * 3 + 2)).multiplyScalar(1 / 3).applyMatrix4(mat); if (garder(v)) ok.push(t); }
        if (ok.length === n) return;
        Object.keys(g.attributes).forEach(function (k) {
          var a = g.attributes[k], s = a.itemSize, src = a.array, dst = new src.constructor(ok.length * 3 * s);
          ok.forEach(function (t, j) { for (var c = 0; c < 3 * s; c++) dst[j * 3 * s + c] = src[t * 3 * s + c]; });
          g.setAttribute(k, new T.BufferAttribute(dst, s, a.normalized));
        });
        g.clearGroups(); m.geometry = g;
      });
    }
    function objet(id) { if (!outils[id]) outils[id] = window.Biblio ? Biblio.charger(M, id).then(function (x) { if (x) { if (SANS_CABLE[id]) rogner(x.objet, SANS_CABLE[id]); x.objet.traverse(function (o) { if (o.isMesh) { o.userData.partage = true; } }); } return x && x.objet; }, function () { return null; }) : Promise.resolve(null); return outils[id]; }
    // Les outils de l'établi ne se chargent que si le film s'en sert (scie, ponceuse, pinceau, tréteaux).
    var OUTILS_ETABLI = { debit: "scie_circulaire", poncer: "ponceuse", finition: "pinceau", etabliLa: "treteaux" };
    S.preparerOutils = function () {
      var l = ["perceuse_visseuse", "marteau", "maillet", "niveau"];
      if (film) film.gestes.forEach(function (g) { var id = OUTILS_ETABLI[g.sorte]; if (id && l.indexOf(id) < 0) l.push(id); });
      l.forEach(function (id) {
        objet(id).then(function (o) {
          if (!o || mains[id]) return; var g = new T.Group(); g.add(o); mains[id] = g; montrer(g, false); gFix.add(g);
          if (film) place();
        });
      });
    };
    // Une photo attend que les outils du film soient là (le téléphone met plusieurs secondes à les lire), au plus tard après « delai » ms.
    S.outilsPrets = function (fn, delai) {
      var fait = false; function fini() { if (!fait) { fait = true; fn(); } }
      setTimeout(fini, delai || 20000); Promise.all(Object.keys(outils).map(function (k) { return outils[k]; })).then(function () { setTimeout(fini, 0); }, fini);
    };
    var mains = {}, noir = new T.MeshBasicMaterial({ color: 0x1d1712 });
    function montrer(o, oui) { o.traverse(function (m) { if (m.isMesh) m.userData.etape = oui ? 0 : 1000; }); }
    var RECUL = 0.075;
    S.film = function (f) {
      film = null; embout = null; vider(gFix); mains = {}; Object.keys(outils).forEach(function (k) { outils[k].then(function (o) { if (o && film) S.preparerOutils(); }); });
      if (!f) { degager(); cams = null; if (lieu) poserLieu(""); place(); return; }
      isole = -1; choisi = -1; colorer(); film = f; cams = null;
      f.gestes.forEach(function (g) {
        if (g.sorte !== "fix") return;
        var o = new T.Group(); g.o = o;
        forme(g.type, g.type === "lamelle" ? g.large : g.d, g.long).forEach(function (x) { var m = M.maille(x[0], M.matiere(x[1], x[2]), { etape: 1000, fin: 1000, partage: true, ombre: g.outil != null }); o.add(m); });
        if (g.type === "equerre") o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().fromArray(g.u), new T.Vector3().fromArray(g.v), new T.Vector3().fromArray(g.u).cross(new T.Vector3().fromArray(g.v))));
        else if (g.dir || g.type === "taquet" || g.type === "charniere") {   // la lamelle suit le joint ; la palette du taquet est dessous l'étagère
          var z = new T.Vector3().fromArray(g.n), x = g.dir ? new T.Vector3().fromArray(g.dir) : new T.Vector3(0, 1, 0); if (Math.abs(x.dot(z)) > 0.5) x.set(0, 0, 1); x.addScaledVector(z, -x.dot(z)).normalize();
          if (g.type === "taquet") x.set(0, z.x > 0 ? -1 : 1, 0);
          o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, new T.Vector3().crossVectors(z, x), z));
        } else o.quaternion.setFromUnitVectors(axeZ, new T.Vector3().fromArray(g.n));
        o.userData.q = o.quaternion.clone(); gFix.add(o);
        // Les trous déjà percés, sur les deux faces qui vont se toucher : cachés d'eux-mêmes une fois le joint fermé.
        if (g.type === "tourillon" && g.a != null && g.b != null) {
          var c = [g.p[0] + g.n[0] * (g.long === 30 ? 4 : 0), g.p[1] + g.n[1] * (g.long === 30 ? 4 : 0), g.p[2] + g.n[2] * (g.long === 30 ? 4 : 0)];
          g.trous = [[g.a, -1], [g.b, 1]].map(function (x) {
            var t = M.maille(new T.CircleGeometry(g.d / 2000 + 0.0002, 20), noir, { etape: 1000, fin: 1000, ombre: false, recoit: false }), n = new T.Vector3().fromArray(g.n).multiplyScalar(x[1]);
            t.quaternion.setFromUnitVectors(axeZ, n); t.userData.ici = v3(c).addScaledVector(n, 0.0003); t.userData.hote = x[0]; gFix.add(t); return t;
          });
        }
      });
      monterEtabli(f); monterQuinc(f);
      S.preparerOutils(); S.instant(0, true);
    };

    // ---------------------------------------------------------- l'établi du film : découper, plaquer, percer, poncer, finir
    // Deux tréteaux et un martyr, à la place du meuble : les gestes de montage.js y sont posés (millimètres depuis le coin du bois).
    var HT = 0.736, MARTYR = 0.018, etabliO = new T.Vector3(), gEtabli = null, gris = new T.MeshBasicMaterial({ color: 0x4a443c }), unite = null;
    function matiereDe(mat) {
      for (var i = 0; i < P.length; i++) if (P[i].q.mat === mat && P[i].mailles[0]) { var u = P[i].mailles[0].userData; return u.base || u.matiere; }
      return M.matiere("resineux", "#D8C29A");
    }
    function dalle(w, h, e, mat, o) { var m = M.maille(A.deplier(new T.BoxGeometry(w, h, e)), mat, Object.assign({ etape: 1000, fin: 1000 }, o || {})); return m; }
    function barreUnite(large, haut, mat) {   // une barre de 1 m le long de x, depuis l'origine : sa longueur se règle à l'échelle
      if (!unite) unite = new T.BoxGeometry(1, 1, 1).translate(0.5, 0, 0);
      var m = M.maille(unite, mat, { etape: 1000, fin: 1000, partage: true, ombre: false, recoit: false }); m.scale.set(0.0001, large, haut); return m;
    }
    function monterEtabli(f) {
      gEtabli = null; if (!f.gestes.some(function (g) { return g.sorte === "etabliLa"; })) return;
      etabliO.set((boite.min.x + boite.max.x) / 2, (boite.min.y + boite.max.y) / 2, boite.min.z + HT + MARTYR);
      gEtabli = new T.Group(); gFix.add(gEtabli);
      var martyr = dalle(1.7, 0.82, MARTYR, M.matiere("resineux", "#CDB58C")); martyr.position.set(etabliO.x, etabliO.y, etabliO.z - MARTYR / 2); martyr.userData.martyr = true; gEtabli.add(martyr);
      f.gestes.forEach(function (g) {
        if (g.sorte === "debit") {
          var o = new T.Group(), mat = matiereDe(g.mat), e = g.ep / 1000, X0 = -g.large / 2000, Y0 = -g.haut / 2000; g.o = o; o.position.copy(etabliO); gEtabli.add(o);
          var chute = teinte(mat, "#3A2E22", 0.12);
          g.brutes = g.stock.map(function (s) { var m = dalle(s.w / 1000, s.h / 1000, e, mat); m.position.set(X0 + (s.x + s.w / 2) / 1000, Y0 + (s.y + s.h / 2) / 1000, e / 2); o.add(m); return m; });
          g.dalles = g.stock.map(function (s) { var m = dalle(s.w / 1000, s.h / 1000, e - 0.0006, chute); m.position.set(X0 + (s.x + s.w / 2) / 1000, Y0 + (s.y + s.h / 2) / 1000, e / 2 - 0.0003); o.add(m); return m; });
          g.morceaux = g.pieces.map(function (q) { var m = dalle(q.w / 1000, q.h / 1000, e, mat); m.userData.ici = new T.Vector3(X0 + (q.x + q.w / 2) / 1000, Y0 + (q.y + q.h / 2) / 1000, e / 2); m.position.copy(m.userData.ici); o.add(m); return m; });
          g.coupes.forEach(function (c) {
            var ax = X0 + c.a[0] / 1000, ay = Y0 + c.a[1] / 1000, bx = X0 + c.b[0] / 1000, by = Y0 + c.b[1] / 1000, L = Math.hypot(bx - ax, by - ay), an = Math.atan2(by - ay, bx - ax);
            c.L = L; c.A = new T.Vector3(ax, ay, e); c.dir = new T.Vector3((bx - ax) / L, (by - ay) / L, 0);
            c.crayon = barreUnite(0.0016, 0.0006, gris); c.crayon.position.set(ax, ay, e + 0.0004); c.crayon.rotation.z = an; o.add(c.crayon);
            c.fente = barreUnite(0.004, e + 0.0012, noir); c.fente.position.set(ax, ay, e / 2 + 0.0004); c.fente.rotation.z = an; o.add(c.fente);
          });
        } else if (g.sorte === "etabli") {
          var c0 = v3(g.c || [0, 0, 0]), bq = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().fromArray(g.axes[0]), new T.Vector3().fromArray(g.axes[1]), new T.Vector3().fromArray(g.axes[2])));
          var bi = P[g.i].boite.getCenter(new T.Vector3());
          g.q = bq.invert(); g.tr = new T.Vector3(etabliO.x, etabliO.y, etabliO.z + (g.ep / 2 + (g.cale || 0)) / 1000).sub(bi.applyQuaternion(g.q));
          // Un chant se perce la pièce posée sur deux cales : la perceuse ne touche pas le plateau.
          if (g.cale) g.cales = [-1, 1].map(function (s) { var m = dalle(0.045, Math.min(0.78, g.dim[1] / 1000 * 0.8 + 0.04), g.cale / 1000, M.matiere("resineux", "#C9A676")); m.position.set(etabliO.x + s * Math.max(0.02, g.dim[0] / 2000 * 0.55), etabliO.y, etabliO.z + g.cale / 2000); gEtabli.add(m); return m; });
        }
      });
      // Les trous et les chants suivent la pose de leur pièce sur l'établi.
      f.gestes.forEach(function (g) {
        if (g.sorte !== "trou" && g.sorte !== "chant") return;
        var pose = f.gestes.filter(function (x) { return x.sorte === "etabli" && x.i === g.i && g.t0 >= x.t0 - 1e-6 && g.t1 <= x.t1 + 1e-6; })[0]; if (!pose) return;
        g.pose = pose;
        if (g.sorte === "trou") {
          g.P = v3(g.p).applyQuaternion(pose.q).add(pose.tr); g.N = new T.Vector3().fromArray(g.n).applyQuaternion(pose.q).normalize();
          var fente = g.long > 12, t = M.maille(fente ? new T.PlaneGeometry(g.long / 1000, g.d / 1000) : new T.CircleGeometry(g.d / 2000 + 0.0002, 20), noir, { etape: 1000, fin: 1000, ombre: false, recoit: false });
          t.quaternion.setFromUnitVectors(axeZ, g.N.clone().negate()); t.position.copy(g.P).addScaledVector(g.N, -0.0004); g.trou = t; gEtabli.add(t);
        } else {
          var mat = P[g.i].mailles[0] ? (P[g.i].mailles[0].userData.base || P[g.i].mailles[0].userData.matiere) : M.matiere("resineux", "#D8C29A");
          // Le chant brut du panneau (l'aggloméré à nu), puis la bande qui le recouvre d'un bout à l'autre.
          g.brut = barreUnite(0.0008, pose.ep / 1000 - 0.0012, M.matiere("mat", "#B49A72")); g.brut.scale.x = pose.dim[0] / 1000;
          g.brut.position.set(etabliO.x - pose.dim[0] / 2000, etabliO.y - pose.dim[1] / 2000 - 0.0004, etabliO.z + pose.ep / 2000); gEtabli.add(g.brut);
          g.bande = barreUnite(0.0014, pose.ep / 1000 + 0.004, mat);
          g.bande.position.set(etabliO.x - pose.dim[0] / 2000, etabliO.y - pose.dim[1] / 2000 - 0.0009, etabliO.z + pose.ep / 2000); gEtabli.add(g.bande);
        }
      });
    }
    // L'ouvrage retourné pour visser par-dessous (montage.js, « retourner ») : les pièces, leurs fixations et l'outil tournent ensemble.
    var TOUR = new T.Matrix4();
    function tourA(t) {
      var r = film && Montage.retourne(film, t); TOUR.identity(); if (!r) return TOUR;
      return TOUR.makeRotationX(r.angle).premultiply(new T.Matrix4().makeTranslation(0, r.c[0] / 1000, r.z / 1000)).multiply(new T.Matrix4().makeTranslation(0, -r.c[0] / 1000, -r.c[1] / 1000));
    }
    function retourner() { tourA(instant); [gPieces, gFix].forEach(function (g) { TOUR.decompose(g.position, g.quaternion, g.scale); }); }
    function voir(m, oui) { m.userData.etape = oui ? 0 : 1000; m.userData.fin = 1000; }
    // La scie posée sur le bois : sa semelle à plat, sa lame dans le trait, le nez vers l'avant de la coupe.
    var SCIE = { lame: [-0.0546, -0.156], semelle: 0.048, avant: Math.atan2(-0.941, 0.339) };
    function scier(p, dir) {
      var g = mains.scie_circulaire; if (!g) return; montrer(g, true);
      var an = Math.atan2(dir.y, dir.x) - SCIE.avant; g.rotation.set(0, 0, an);
      var c = Math.cos(an), s = Math.sin(an), lx = SCIE.lame[0], ly = SCIE.lame[1];
      g.children[0].position.set(0, 0, 0); g.position.set(p.x - (lx * c - ly * s), p.y - (lx * s + ly * c), p.z - SCIE.semelle);
    }
    var PONCE = [-0.159, -0.089], PINCEAU = { pointe: [-0.1336, -0.0354, 0.019], axe: 0.267 };
    // Le pinceau sur une face (nrm) d'une pièce, dans le sens de sa longueur (lg), le manche penché vers « vers » ; s : où il en est, de -1 à 1.
    function peindre(pi, f, s) {
      var tip = f.vers.clone().multiplyScalar(-Math.cos(0.75)).addScaledVector(f.nrm, -Math.sin(0.75)).normalize(), xx = tip.clone().negate(), zz = f.nrm.clone().addScaledVector(xx, -f.nrm.dot(xx)).normalize(), yy = new T.Vector3().crossVectors(zz, xx);
      pi.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(xx, yy, zz)).multiply(tq.setFromAxisAngle(axeZ, -PINCEAU.axe)); pi.children[0].position.set(0, 0, 0);
      pi.position.copy(f.c).addScaledVector(f.lg, f.demi * s).sub(tmp.fromArray(PINCEAU.pointe).applyQuaternion(pi.quaternion));
    }
    // Quelle face peindre, le manche de quel côté : d'abord le dessus d'une pièce couchée ou la face tournée vers celui qui regarde.
    function essuyer(pi, i, bo, ta) {
      var V = function (a, b, c) { return new T.Vector3(a, b, c); }, choix = [], best = null, l = [], v = V(), c = bo.getCenter(V()), B = R.pieces.map(function (q) { return At.boiteEnglobante([q]); }), sol = boite.min.z * 1000;
      pi.traverse(function (m) { if (!m.isMesh) return; var p = m.geometry.attributes.position, pas = Math.max(1, Math.floor(p.count / 160)); for (var k = 0; k < p.count; k += pas) l.push([m, k]); });
      [V(0, 0, 1), V(0, -1, 0), V(-1, 0, 0), V(1, 0, 0), V(0, 1, 0)].forEach(function (n, k) {
        var ep = Math.abs(n.dot(ta)), plat = n.z ? ta.z <= Math.min(ta.x, ta.y) + 1e-6 || ta.z < 0.05 : n.y ? ta.y <= ta.x : ta.x <= ta.y, axes = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)].filter(function (a) { return !n.dot(a); }), lg = axes.sort(function (a, b) { return b.dot(ta) - a.dot(ta); })[0];
        [lg, axes[1]].forEach(function (a, m) { [1, -1].forEach(function (s) { choix.push({ prix: (plat ? 0 : 10) + k + m * 0.5 + (s * (a.z || -a.y || -a.x) > 0 ? 0 : 0.25), nrm: n, lg: lg, vers: a.clone().multiplyScalar(s), demi: Math.max(0, lg.dot(ta) / 2 - 0.07), c: c.clone().addScaledVector(n, ep / 2) }); }); });
      });
      choix.sort(function (a, b) { return a.prix - b.prix; }).some(function (f) {
        var pire = 0; [-1, 0, 1].forEach(function (s) {
          peindre(pi, f, s); pi.updateMatrix(); pi.children[0].updateMatrixWorld(true); var inv = new T.Matrix4().copy(pi.matrixWorld).invert();
          l.forEach(function (x) { v.fromBufferAttribute(x[0].geometry.attributes.position, x[1]).applyMatrix4(x[0].matrixWorld).applyMatrix4(inv).applyMatrix4(pi.matrix).multiplyScalar(1000); var d = sol - v.z; R.pieces.forEach(function (q, j) { d = Math.max(d, Montage.dedans(q, [v.x, v.y, v.z], [0, 0, 0], B[j])); }); pire = Math.max(pire, d); });
        });
        if (!best || pire < best.pire) { best = f; f.pire = pire; } return pire < 6;
      });
      return best;
    }
    function placerEtabli(e) {
      var t = e.t, la = false;
      film.gestes.forEach(function (g) {
        if (g.sorte === "etabliLa") la = t >= g.t0 && t < g.t1;
        else if (g.sorte === "etabli" && g.cales) g.cales.forEach(function (m) { voir(m, t >= g.t0 && t < g.t1); });
        else if (g.sorte === "debit" && g.o) {
          var K = film.k || 1, vu = t >= g.t0 && t < g.t1, dz = 0.3 * (1 - adoucir((t - g.t0) / (0.6 * K))), ec = adoucir((t - g.fin) / (0.8 * K)) * 0.09, coupe = t < g.fin, brut = t < g.tTraits;
          g.o.position.set(etabliO.x, etabliO.y, etabliO.z + dz);
          g.brutes.forEach(function (m) { voir(m, vu && brut); });
          g.dalles.forEach(function (m) { voir(m, vu && coupe && !brut); });
          g.morceaux.forEach(function (m) { voir(m, vu && !brut); m.position.set(m.userData.ici.x * (1 + ec), m.userData.ici.y * (1 + ec * 2.2), m.userData.ici.z); });
          g.coupes.forEach(function (c, k) {
            var av = Math.max(0, Math.min(1, (t - c.t0) / (c.t1 - c.t0))), trace = t >= g.tTraits + (g.tCoupe - g.tTraits) * 0.85 * k / g.coupes.length;
            voir(c.crayon, vu && coupe && trace && av < 1); c.crayon.scale.x = c.L;
            voir(c.fente, vu && coupe && av > 0); c.fente.scale.x = Math.max(0.0001, c.L * av);
            if (vu && t >= c.t0 - 0.12 * K && t < c.t1 + 0.06 * K) scier(c.A.clone().addScaledVector(c.dir, c.L * av).add(g.o.position), c.dir);
          });
        } else if (g.sorte === "trou" && g.trou) {
          var ici = e.poses[g.i] && t >= g.pose.t0 && t < g.pose.t1, x = (t - g.t0) / (g.t1 - g.t0);
          voir(g.trou, ici && x > 0.55);
          if (ici && g.outil && x >= -0.15 && x < 1.1) {   // approche, plongée, retrait
            var k = x < 0.35 ? -(g.vite ? 0.015 : RECUL) * (1 - adoucir(Math.max(0, x) / 0.35)) : x < 0.75 ? Math.min(g.prof, 22) / 1000 * adoucir((x - 0.35) / 0.4) : Math.min(g.prof, 22) / 1000 * (1 - adoucir((x - 0.75) / 0.25)) - (g.vite ? 0.015 : RECUL * 0.5) * adoucir((x - 0.75) / 0.25);
            tenir("perceuse_visseuse", g.P.clone().add(glisse(g, x / 0.35, g.pose.q)).addScaledVector(g.N, k), g.N, 0, g.tenue, g.pose.q);
          }
        } else if (g.sorte === "chant" && g.bande) {
          var av2 = adoucir((t - g.t0) / (g.t1 - g.t0)), vu2 = !!e.poses[g.i] && t >= g.t0 && t < g.pose.t1;
          voir(g.brut, !!e.poses[g.i] && t >= g.pose.t0 && t < g.pose.t1); voir(g.bande, vu2); g.bande.scale.x = Math.max(0.0001, g.pose.dim[0] / 1000 * av2); g.bande.scale.z = g.pose.ep / 1000 + (t < g.t1 + 0.25 ? 0.004 : 0.0002);
        } else if (g.sorte === "poncer" && t >= g.t0 && t < g.t1) {
          var po = mains.ponceuse; if (!po) return; montrer(po, true);
          var av3 = (t - g.t0) / (g.t1 - g.t0), passes = 3, r = Math.min(passes - 1e-6, av3 * passes), n = Math.floor(r), f = r - n, mg = 0.07;
          var x0 = g.b[0][0] / 1000 + mg, x1 = g.b[1][0] / 1000 - mg, y0 = g.b[0][1] / 1000 + mg, y1 = g.b[1][1] / 1000 - mg; if (x1 < x0) x0 = x1 = (x0 + x1) / 2; if (y1 < y0) y0 = y1 = (y0 + y1) / 2;
          var px = n % 2 ? x1 + (x0 - x1) * adoucir(f) : x0 + (x1 - x0) * adoucir(f), py = y0 + (y1 - y0) * (passes > 1 ? n / (passes - 1) : 0.5);
          po.rotation.set(0, 0, 0); po.children[0].position.set(0, 0, 0); po.position.set(px - PONCE[0], py - PONCE[1], g.z / 1000);
        } else if (g.sorte === "finition" && t >= g.t0 && t < g.t1) {
          var pi = mains.pinceau; if (!pi) return; montrer(pi, true);
          var nf = g.ordre.length, kf = (t - g.t0) / (g.t1 - g.t0) * nf, ki = Math.min(nf - 1, Math.floor(kf)), ff = kf - ki, bo = P[g.ordre[ki]].boite, ta = bo.getSize(tmp);
          // Le manche penche toujours du même côté, celui où il ne touche ni le sol ni une autre pièce (essuyer).
          var s2 = Math.sin(ff * Math.PI * 2 - Math.PI / 2), fa = g.tenues[ki] || (g.tenues[ki] = essuyer(pi, g.ordre[ki], bo, ta));
          peindre(pi, fa, s2);
        }
      });
      if (gEtabli) gEtabli.children.forEach(function (m) { if (m.userData.martyr) voir(m, la); });
      if (mains.treteaux) { montrer(mains.treteaux, la); mains.treteaux.position.set(etabliO.x, etabliO.y, boite.min.z); mains.treteaux.rotation.set(0, 0, 0); }
    }
    function filmA(t) {
      var vu = {}, dec = P.map(function () { return [0, 0, 0]; }), portes = 0, tiroirs = 0, poses = {}, finis = [];
      film.gestes.forEach(function (g) {
        if (g.sorte === "etabli") { if (t >= g.t0 && t < g.t1 && g.q) poses[g.i] = { q: g.q, tr: g.tr, dz: 0.22 * (1 - adoucir((t - g.t0) / (0.5 * (film.k || 1)))) }; }
        else if (g.sorte === "finition") { var nf = g.ordre.length, kf = (t - g.t0) / (g.t1 - g.t0); g.ordre.forEach(function (i, k) { if (kf >= (k + 0.8) / nf) finis.push(i); }); }
        else if (g.sorte === "piece") { if (t >= g.t0) { vu[g.i] = true; var k = 1 - adoucir((t - g.t0) / (g.t1 - g.t0)); for (var a = 0; a < 3; a++) dec[g.i][a] += g.de[a] / 1000 * k; } }
        else if (g.sorte === "bloc" && t < g.t1) { var kb = 1 - adoucir((t - g.t0) / (g.t1 - g.t0)); g.pieces.forEach(function (i) { for (var a = 0; a < 3; a++) dec[i][a] += g.de[a] / 1000 * kb; }); }
        else if (g.sorte === "portes" && t > g.t0 && t < g.t1) { portes = Math.min(1, (t - g.t0) / (0.9 * (film.k || 1)), (g.t1 - t) / (0.9 * (film.k || 1))); }
        else if (g.sorte === "tiroirs" && t > g.t0 && t < g.t1) { var xt = (t - g.t0) / (g.t1 - g.t0); tiroirs = Math.min(1, xt / 0.35, (1 - xt) / 0.35); }
      });
      (film.sans || []).forEach(function (i) { delete vu[i]; });   // des pièces enlevées pour voir dedans (guide-meuble.js)
      return { vu: vu, dec: dec, portes: portes, tiroirs: adoucir(tiroirs), t: t, poses: poses, finis: finis };
    }
    var OUTIL = { vis: "perceuse_visseuse", equerre: "perceuse_visseuse", tige: "perceuse_visseuse", pointe: "marteau", tourillon: "maillet", lamelle: "maillet" };
    // Tient l'outil : la pointe de la visseuse dans la tête, la tête du marteau sur la pointe (frappe comprise).
    // te : la façon de le tenir choisie par montage.js pour qu'il ne traverse ni le sol ni une pièce (tenir) ; q : la pose de
    // la pièce sur l'établi, s'il y en a une.
    function tenir(id, p, n, frappe, te, q) {
      var g = mains[id]; if (!g) return; montrer(g, true);
      var haut = te ? new T.Vector3().fromArray(te.haut) : Math.abs(n.z) > 0.8 ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1), x, z, y;
      if (te) { n = new T.Vector3().fromArray(te.n); if (q) { haut.applyQuaternion(q); n.applyQuaternion(q); } p = p.clone().add(v3(te.d)); }
      if (id === "perceuse_visseuse") {   // sa mèche est au bout de -x, à 18,2 cm de haut
        x = n.clone().negate(); z = haut.clone().addScaledVector(x, -haut.dot(x)).normalize(); y = new T.Vector3().crossVectors(z, x);
        g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); g.children[0].position.set(0.121, 0, -0.182);
        g.position.copy(p); var lg = te && te.long || 0; if (lg) g.position.addScaledVector(x, lg / 1000);
        if (!embout) { embout = M.maille(new T.CylinderGeometry(0.0032, 0.0032, 1, 12).rotateX(Math.PI / 2).translate(0, 0, 0.5), M.matiere("acier", "#B9BEC3"), { etape: 1000, fin: 1000, ombre: false }); }
        if (embout.parent !== gFix) gFix.add(embout); voir(embout, !!lg); embout.position.copy(p); embout.quaternion.setFromUnitVectors(axeZ, x); embout.scale.z = Math.max(0.001, (lg + 22) / 1000);
      } else frapper(g, id, p, n, haut, frappe);
    }
    // Le manche vient vers celui qui regarde. Le coup tourne autour de la main, au bout du manche, et retombe sur la tête.
    // q : l'outil couché de la bibliothèque amené dans ce repère (x à l'opposé du bois, y le long du manche) ; p : sa face de frappe.
    var FRAPPE = { marteau: { q: new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI), p: [0.065, 0.118, 0.016] },
      maillet: { q: new T.Quaternion().setFromAxisAngle(new T.Vector3(Math.SQRT1_2, Math.SQRT1_2, 0), Math.PI), p: [0.07, 0.115, 0.045] } };
    function frapper(g, id, p, n, haut, k) {
      var face = n.clone().negate(), man = haut.clone().negate().addScaledVector(face, haut.dot(face)).normalize(), lat = new T.Vector3().crossVectors(face, man), a = 0.55 * k, bras = 0.26;
      g.children[0].quaternion.copy(FRAPPE[id].q); g.children[0].position.fromArray(FRAPPE[id].p);
      g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(face, man, lat)).premultiply(tq.setFromAxisAngle(lat, a));
      g.position.copy(p).addScaledVector(man, bras * (1 - Math.cos(a))).addScaledVector(face, bras * Math.sin(a) + 0.0005);
    }
    // Ce qui est vissé sur un tiroir le suit quand il s'ouvre.
    function glisser(p, i, e) { var gl = i >= 0 && P[i] && P[i].glisse; if (gl && e.tiroirs) { p.x += (gl.dx || 0) * e.tiroirs; p.y += (gl.dy || 0) * e.tiroirs; } return p; }
    // Les coulisses (deux profilés en U) et les traits de crayon.
    function monterQuinc(f) {
      var acier = M.matiere("acier", "#C9CDD1");
      f.gestes.forEach(function (g) {
        if (g.sorte === "rail") {
          var o = new T.Group(), b = g.b, x0 = b[0][0] / 1000, x1 = b[1][0] / 1000, y0 = b[0][1] / 1000, y1 = b[1][1] / 1000, z0 = b[0][2] / 1000, z1 = b[1][2] / 1000, ep = 0.0016;
          function bo(dx, dz, cx, cz) { var m = M.maille(A.deplier(new T.BoxGeometry(dx, y1 - y0, dz)), acier, { etape: 1000, fin: 1000 }); m.position.set(cx, (y0 + y1) / 2, cz); o.add(m); }
          bo(ep, z1 - z0, g.vers > 0 ? x0 + ep / 2 : x1 - ep / 2, (z0 + z1) / 2);                       // l'âme, contre le bois
          bo(x1 - x0, ep, (x0 + x1) / 2, z0 + ep / 2); bo(x1 - x0, ep, (x0 + x1) / 2, z1 - ep / 2);        // les deux ailes
          bo((x1 - x0) * 0.35, ep, g.vers > 0 ? x1 - (x1 - x0) * 0.175 : x0 + (x1 - x0) * 0.175, (z0 + z1) / 2);   // le chemin des billes
          g.o = o; gFix.add(o);
        } else if (g.sorte === "trait") {
          var a = v3(g.a), d = v3(g.b).sub(a), L = d.length(), X = d.clone().normalize(), Y = new T.Vector3().fromArray(g.n || [0, 0, 1]).normalize(), m = barreUnite(0.0008, 0.0022, gris);
          m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, new T.Vector3().crossVectors(X, Y))); m.userData.ici = a; m.userData.L = L; g.o = m; gFix.add(m);
        }
      });
    }
    function placerQuinc(e) {
      var t = e.t;
      film.gestes.forEach(function (g) {
        if (g.sorte === "rail" && g.o) {
          var vu = t >= g.t0 && (g.hote < 0 || e.vu[g.hote]); montrer(g.o, vu); if (!vu) return;
          var k = 1 - adoucir((t - g.t0) / (g.t1 - g.t0)), d = g.hote >= 0 ? e.dec[g.hote] : [0, 0, 0];
          g.o.position.set(d[0] + g.de[0] / 1000 * k, d[1] + g.de[1] / 1000 * k, d[2] + g.de[2] / 1000 * k); glisser(g.o.position, g.hote, e);
        } else if (g.sorte === "trait" && g.o) {
          var la = t >= g.t0 && t < (g.fin || g.t1); voir(g.o, la); if (!la) return;
          g.o.scale.x = Math.max(0.0001, g.o.userData.L * adoucir((t - g.t0) / (g.t1 - g.t0)));
          var d2 = g.hote >= 0 ? e.dec[g.hote] : [0, 0, 0]; g.o.position.copy(g.o.userData.ici).add(tmp.fromArray(d2));
        }
      });
    }
    // Quand le geste défile (montage.js, ACCEL), l'outil glisse du précédent (g.vient) à celui-ci : ce qui lui reste à faire.
    function glisse(g, x, q) {
      var v = new T.Vector3(); if (!g.vient || x >= 1) return v;
      v.copy(v3(g.vient)).sub(v3(g.p)).multiplyScalar(1 - adoucir(x)); return q ? v.applyQuaternion(q) : v;
    }
    var embout = null;
    function placerFix(e) {
      var t = e.t, actif = null; if (embout) voir(embout, false);
      Object.keys(mains).forEach(function (k) { montrer(mains[k], false); });
      film.gestes.forEach(function (g) {
        if (g.trous) g.trous.forEach(function (tr) {
          var i = tr.userData.hote, vu = e.vu[i] && t < g.fini; if (g.fini == null) g.fini = finDuJoint(g);
          tr.userData.etape = vu ? 0 : 1000; tr.userData.fin = 1000; if (vu) tr.position.copy(tr.userData.ici).add(tmp.fromArray(e.dec[i]));
        });
        if (g.sorte === "objet") { var ob = mains[g.id]; if (ob && t >= g.t0) { montrer(ob, true); ob.position.set(g.p[0] / 1000, g.p[1] / 1000, g.p[2] / 1000 + 0.18 * (1 - adoucir((t - g.t0) / (g.t1 - g.t0)))); ob.quaternion.identity(); } return; }
        if (g.sorte !== "fix") return;
        var vu = t >= g.t0 && (g.hote < 0 || e.vu[g.hote]); g.o.children.forEach(function (m) { m.userData.etape = vu ? 0 : 1000; }); if (!vu) return;
        var x = Math.max(0, Math.min(1, (t - g.t0) / (g.t1 - g.t0))), n = tmpN.fromArray(g.n), s = g.hote === g.a || g.hote < 0 || g.type === "taquet" ? 1 : -1, d = g.hote >= 0 ? e.dec[g.hote] : [0, 0, 0], p = v3(g.p).add(tmp.fromArray(d)); glisser(p, g.hote, e);
        if (g.type === "equerre") { var k0 = 1 - adoucir(x / 0.45); p.addScaledVector(tmpU.fromArray(g.u), RECUL * k0).addScaledVector(tmpU.fromArray(g.v), RECUL * k0); }
        else {
          // Approche rapide, puis la vis tourne et descend ; le tourillon et la pointe s'enfoncent par coups.
          var ap = g.vite ? 0.45 : g.outil ? 0.3 : 0.5, h = (g.long || 20) / 1000 * (g.type === "tourillon" || g.type === "lamelle" ? 0.55 : 0.9), av;
          if (x < ap) av = h + (g.recul != null ? g.recul / 1000 : RECUL) * (1 - adoucir(x / ap)); else { var y = (x - ap) / (1 - ap); if (g.vite) y = adoucir(y / 0.8); else if (OUTIL[g.type] !== "perceuse_visseuse" && g.outil) { var c = Math.floor(y * 3), f = y * 3 - c; y = Math.min(1, (c + adoucir((f - 0.75) / 0.25)) / 3); } av = h * (1 - y); }
          p.addScaledVector(n, -av * s);
          if (g.type === "vis" || g.type === "tige") g.o.quaternion.copy(g.o.userData.q).multiply(tq.setFromAxisAngle(axeZ, av * 1500));
        }
        g.o.position.copy(p);
        if (g.alamain) actif = null; else if (g.outil && t < g.t1 + 0.12 && OUTIL[g.type]) actif = { g: g, x: x, p: p, n: n.clone().multiplyScalar(s) };
      });
      if (!actif) return;
      var id = OUTIL[actif.g.type], q = actif.p.clone();
      if (actif.g.type === "equerre") { if (actif.x < 0.5) return; var ve = new T.Vector3().fromArray(actif.g.u), vv = new T.Vector3().fromArray(actif.g.v), pr = actif.x < 0.75; q.addScaledVector(pr ? ve : vv, actif.g.long * 0.62 / 1000).addScaledVector(pr ? vv : ve, 0.004); tenir(id, q, (pr ? vv : ve).clone().negate(), 0, actif.g.tenues && actif.g.tenues[pr ? 0 : 1]); return; }
      q.add(glisse(actif.g, actif.x / 0.45));
      if (actif.g.type === "tourillon" || actif.g.type === "lamelle" || actif.g.type === "tige") q.addScaledVector(actif.n, -actif.g.long / 2000);
      var y2 = (actif.x - 0.3) / 0.7, fr = 0; if (actif.g.vite) fr = 0.55 * (actif.x < 0.45 ? adoucir(actif.x / 0.45) : 1 - adoucir((actif.x - 0.45) / 0.4)); else if (id !== "perceuse_visseuse") { if (actif.x < 0.15) return; var f2 = y2 * 3 - Math.floor(y2 * 3); fr = y2 < 0 ? 1 : y2 >= 1 ? 0.35 : f2 < 0.75 ? Math.sin(f2 / 0.75 * Math.PI / 2) : 1 - adoucir((f2 - 0.75) / 0.25); }
      tenir(id, q, actif.n, fr, actif.g.tenue);
    }
    // Quand la pièce mobile a fini d'arriver, le joint est fermé : les trous ne se voient plus.
    function finDuJoint(g) { var r = 0; film.gestes.forEach(function (x) { if (x.sorte === "piece" && (x.i === g.a || x.i === g.b)) r = Math.max(r, x.t1); if (x.sorte === "bloc" && (x.pieces.indexOf(g.a) >= 0) !== (x.pieces.indexOf(g.b) >= 0)) r = Math.max(r, x.t1); }); return r; }
    var tmp = new T.Vector3(), tmpN = new T.Vector3(), tmpU = new T.Vector3();
    // Parmi des points de vue [az, el], du meilleur au moins bon, le premier qu'aucune pièce ne bouche entre la caméra et le point.
    function degage(p, l, d) {
      var la = new T.Vector3(), bt = new T.Box3();
      return l.filter(function (v) {
        var dir = new T.Vector3(Math.cos(v[1]) * Math.cos(v[0]), Math.cos(v[1]) * Math.sin(v[0]), Math.sin(v[1])), rayon = new T.Ray(p.clone().addScaledVector(dir, 0.05), dir);
        return !P.some(function (q) { if (!q || q.boite.isEmpty()) return false; bt.copy(q.boite).expandByScalar(0.03); return !bt.containsPoint(rayon.origin) && !!rayon.intersectBox(bt, la) && la.distanceTo(p) < d; });
      })[0] || l[0];
    }
    // D'où regarder une fixation qui s'enfonce dans le sens v : du côté de la main, de trois quarts.
    function duCote(v, az) { return v[0] > 0.5 ? -2.75 : v[0] < -0.5 ? -0.4 : v[1] < -0.5 ? 1.95 : v[1] > 0.5 ? -1.95 : az; }
    function regard(c) {
      if (c.final) {   // l'ouvrage fini et ce qui l'entoure de près, dans son univers
        var iv = decorNom && gDecor && gDecor.userData.info; if (iv) return A.Decor.vue(M, toile, iv);
        var bf = boite.clone(); if (decorNom && gDecor && gDecor.userData.cadre) bf.union(gDecor.userData.cadre);
        return M.cadrer(bf, AZ, EL, { haut: 0.14, bas: 0.16, cote: 0.03 });
      }
      if (c.etabli && c.pt) {   // un point du bois posé sur l'établi : la scie, le fer, de près
        var ce = new T.Vector3(etabliO.x + (c.pt[0] - c.etabli[0] / 2) / 1000, etabliO.y + (c.pt[1] - c.etabli[1] / 2) / 1000, etabliO.z), ry = c.r || 0.42;
        return M.cadrer(new T.Box3(ce.clone().addScalar(-ry), ce.clone().addScalar(ry)), AZ, c.el || 0.55, { haut: 0.05, bas: 0.05, cote: 0.05 });
      }
      if (c.etabli) {   // l'établi entier, vu d'assez haut pour lire les traits
        var w = Math.max(1.0, c.etabli[0] / 1000) / 2 + 0.12, h = Math.max(0.5, c.etabli[1] / 1000) / 2 + 0.12;
        return M.cadrer(new T.Box3(new T.Vector3(etabliO.x - w, etabliO.y - h, etabliO.z - 0.25), new T.Vector3(etabliO.x + w, etabliO.y + h, etabliO.z + 0.3)), AZ, 0.62, S.marges);
      }
      if (c.pres && c.sur != null) {   // un perçage sur la pièce couchée : de près, de trois quarts
        var ge = film.gestes.filter(function (x) { return x.sorte === "etabli" && x.i === c.sur && c.t >= x.t0 - 1e-6 && c.t < x.t1; })[0], pp = v3(c.pres);
        if (ge && ge.q) { pp.applyQuaternion(ge.q).add(ge.tr); if (c.vers) pp.addScaledVector(tmp.fromArray(c.vers).applyQuaternion(ge.q), -0.08); }   // la perceuse reste dans l'image
        return M.cadrer(new T.Box3(pp.clone().addScalar(-0.23), pp.clone().addScalar(0.23)), AZ, 0.5, { haut: 0.05, bas: 0.05, cote: 0.05 });
      }
      if (c.tourne) tourA(c.ici != null ? c.ici : c.t + 1.3); else TOUR.identity();   // l'ouvrage est retourné (ou le sera dans un instant)
      if (c.pres) {
        var v = c.vers || [0, 1, 0]; if (c.tourne) v = [v[0], -v[1], -v[2]]; var az = AZ, el = 0.32, r = c.r || 0.26;
        // L'équerre se regarde depuis le creux de son angle ; sous un plateau, du côté du milieu et de plus bas : de l'autre, le pied la cache.
        if (c.coin) {
          var mi = boite.getCenter(new T.Vector3()).sub(v3(c.pres)), dessous = c.coin[2] < -0.3; az = AZ; el = dessous ? -0.4 : 0.35;
          if (Math.abs(c.coin[0]) + Math.abs(c.coin[1]) >= 0.3) az = Math.atan2(c.coin[1], c.coin[0]) + 0.5;
          if (dessous && Math.abs(c.coin[0]) < 0.3) { var cote = mi.x * c.coin[1] > 0 ? 1 : 0, vue = degage(v3(c.pres), [[az - cote, -0.62], [az - cote, -0.45], [az - cote, -0.3], [az - cote, -0.2], [az - 1 + cote, -0.45], [az - 1 + cote, -0.3]], 4 * r); az = vue[0]; el = vue[1]; }
        }
        else if (c.dedans && Math.abs(v[2]) < 0.8) { az = v[0] > 0.5 ? -1.95 : v[0] < -0.5 ? -1.2 : c.dedans === "excentrique" ? (v[1] < -0.5 ? 2.2 : -1.57) : v[1] > 0.5 ? 2.2 : -1.57; el = 0.22; }
        else if (Math.abs(v[2]) > 0.8) el = v[2] > 0.5 ? -0.5 : 0.75; else az = duCote(v, az);
        var p = v3(c.pres).applyMatrix4(TOUR); return M.cadrer(new T.Box3(p.clone().addScalar(-r / 2), p.clone().addScalar(r / 2)), az, el, { haut: 0.05, bas: 0.05, cote: 0.05 });
      }
      var b = new T.Box3(); (c.pieces || []).forEach(function (i) { if (P[i]) b.union(P[i].boite); });
      (c.aussi || []).forEach(function (x) { if (P[x[0]]) b.union(P[x[0]].boite.clone().translate(v3(x[1]))); });   // une pièce qui arrive : [son numéro, son décalage en mm]
      if (c.tiroir) b.translate(v3(c.tiroir));
      if (b.isEmpty()) b = boite.clone(); if (c.face) { var fv = c.tourne ? [c.face[0], -c.face[1], -c.face[2]] : c.face; c = Object.assign({}, c, { az: duCote(fv, AZ), el: fv[2] < -0.8 ? 0.55 : fv[2] > 0.8 ? 0.05 : 0.3 }); } if (c.tourne) b.applyMatrix4(TOUR);
      b.expandByScalar(Math.max(0.05, b.getSize(new T.Vector3()).length() * 0.07)); return M.cadrer(b, c.az != null ? c.az : c.dos ? 2.25 : AZ, c.el != null ? c.el : c.dos ? 0.32 : EL, c.marges || S.marges);
    }
    // Un objet du décor (brouette, sac, fauteuil) entre la caméra et ce qu'elle regarde s'efface, le temps du geste : on filmait dedans.
    function degager() {
      if (!gDecor) return; var c = film && M.camera(); if (c && c.d > 2) c = null;   // de loin, il donne l'échelle
      var cible = c && new T.Vector3().fromArray(c.cible), dir = c && new T.Vector3(Math.cos(c.el) * Math.cos(c.az), Math.cos(c.el) * Math.sin(c.az), Math.sin(c.el)), rayon = c && new T.Ray(cible, dir), la = new T.Vector3();
      gDecor.children.forEach(function (g) {
        var u = g.userData; if (!u.groupe || !u.objet) return;
        var gene = false;
        if (c) { if (!u.place) { u.place = new T.Box3().setFromObject(g).expandByScalar(0.06); } gene = !u.place.isEmpty() && !u.place.containsPoint(cible) && !!rayon.intersectBox(u.place, la) && la.distanceTo(cible) < c.d; }
        u.etape = gene ? 1000 : 0;
      });
    }
    // L'instant t du film ; suivre : la caméra suit, sauf si l'utilisateur l'a prise en main.
    S.instant = function (t, suivre) {
      if (!film) return; instant = t; place();
      if (!suivre || manuel) return degager();
      var taille = toile.clientWidth + "x" + toile.clientHeight; if (!cams || cams.taille !== taille) { cams = film.cadres.map(regard); cams.taille = taille; }
      var k = 0; film.cadres.forEach(function (c, i) { if (c.t <= t) k = i; });
      var fin = film.cadres[k + 1] ? film.cadres[k + 1].t - film.cadres[k].t : 9, x = k ? adoucir((t - film.cadres[k].t) / Math.min(film.cadres[k].dure || 0.9 * (film.k || 1), Math.max(0.05, fin))) : 1;
      cancelAnimationFrame(vol); M.aller(k ? entre(cams[k - 1], cams[k], x) : cams[0]); degager();
    };
    // Une vue choisie sur l'instant en cours, sans suivre les cadres du film : les images du guide complet (guide-meuble.js).
    S.viser = function (c) { if (film) { if (Montage.retourne(film, instant)) c = Object.assign({}, c, { tourne: true, ici: instant }); cancelAnimationFrame(vol); M.aller(regard(c)); degager(); } };
    // Ce qui s'écrit par-dessus l'image du film, en points de l'écran : les cotes du matériau brut ({ a, c, texte }),
    // puis la lettre de chaque pièce coupée ({ p, texte, pastille }). La page les dessine (studio.js).
    function ecran(v) { v.project(M.camera3); return { x: (v.x + 1) / 2 * toile.clientWidth, y: (1 - v.y) / 2 * toile.clientHeight, devant: v.z < 1 }; }
    S.etiquettes = function () {
      var l = []; if (!film) return l; var t = instant;
      film.gestes.forEach(function (g) {
        if (g.sorte !== "debit" || !g.o || t < g.t0 || t >= g.t1) return;
        var O = g.o.position, X0 = -g.large / 2000, Y0 = -g.haut / 2000, e = g.ep / 1000;
        function pt(q) { return ecran(new T.Vector3(O.x + X0 + q[0] / 1000, O.y + Y0 + q[1] / 1000, O.z + e)); }
        if (t >= g.t0 + 0.5 * (film.k || 1) && t < g.tCotes) g.cotes.forEach(function (c) { l.push(c.p ? { p: pt(c.p), texte: c.texte } : { a: pt(c.a), c: pt(c.b), texte: c.texte }); });
        else if (t >= g.fin + 0.5 * (film.k || 1)) g.morceaux.forEach(function (m, k) { if (g.pieces[k].rep) l.push({ p: ecran(new T.Vector3(O.x + m.position.x, O.y + m.position.y, O.z + e)), texte: g.pieces[k].rep, pastille: true }); });
      });
      return l;
    };
    S.taille = function () { cams = null; M.redessiner(); };
    S.photo = function (w, h) { return M.photo(w, h, "#F5F3EE"); };
    // La couverture du projet : le meuble entier et fermé dans son décor, pris avec la scène déjà ouverte (une deuxième
    // scène 3D, le temps d'une photo, bloquait le téléphone virtuel et double la mémoire). Rien ne bouge à l'écran :
    // tout est remis en place avant l'image suivante. fin(adresse de l'image, vide si elle n'a pas pu se faire).
    S.apercu = function (w, h, fin) {
      var nom = decorNom; S.decor("auto"); if (!nom) S.decor(null);   // le décor se charge sans se montrer
      M.charge(function () { var url = ""; try { url = couverture(w, h); } catch (e) { console.error("aperçu", e); } fin(url); }, 7000);
    };
    function couverture(w, h) {
      var avant = [film, eclat, ouvert, choisi, isole, etats, plis, decorNom], cam = JSON.parse(JSON.stringify(M.camera())), courbes = [];
      try {
        Object.keys(plis).forEach(function (i) { if (P[i]) P[i].mailles.forEach(function (m) { if (m.userData.droit && m.geometry !== m.userData.droit) { courbes.push([m, m.geometry]); m.geometry = m.userData.droit; } }); });
        film = null; eclat = ouvert = 0; choisi = isole = -1; etats = {}; plis = {}; gCharge.visible = gFix.visible = false;
        colorer(); place(); S.decor("auto");
        var b = boiteVue(0), W = toile.clientWidth, H = toile.clientHeight, k = Math.min(1, W * h / w / H), c = Math.min(1, H * w / h / W), bord = (1 - k) / 2;   // la photo est prise au milieu de l'écran
        b.min.x -= 0.32; b.max.x += 0.32; b.min.y -= 0.32; b.max.y += 0.32; b.max.z += 0.3;
        if (gDecor.userData.info) M.aller(A.Decor.vue(M, toile, gDecor.userData.info, k)); else M.aller(M.cadrer(b, -2.05, 0.42, { haut: bord + 0.12 * k, bas: bord + 0.1 * k, cote: (1 - c) / 2 + 0.04 * c }));
        var d = gDecor.userData.r.decors[decorNom];
        return M.photo(w, h, d && d.degrade ? d.degrade : "#F5F3EE");
      } finally {
        film = avant[0]; eclat = avant[1]; ouvert = avant[2]; choisi = avant[3]; isole = avant[4]; etats = avant[5]; plis = avant[6];
        courbes.forEach(function (x) { x[0].geometry = x[1]; }); gCharge.visible = gFix.visible = true;
        S.decor(avant[7]); colorer(); place(); M.aller(cam); M.redessiner();
      }
    }
    S.mains = function () { return mains; }; S.etatFilm = function (t) { return filmA(t); }; S.racine = function () { return gPieces; };   // pour les contrôles (outils/films/atelier.html)
    S.image = function () { M.finir && M.finir(); return toile; };
    return S;
  }
  A.Studio = { ouvrir: ouvrir };
})(window.Aplomb3D);
