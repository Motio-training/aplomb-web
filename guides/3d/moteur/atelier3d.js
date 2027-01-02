// Les projets sur mesure (atelier.js) dans le nouveau moteur.
// Atelier.modele3D(R) décrit toujours le meuble pièce par pièce (triangles, étapes de montage, portes, décors) ;
// ici on en fait une scène du moteur : bois à son fil, métal, verre, parquet à l'échelle, plante, lumière du décor.
// Aplomb3D.Projet.ouvrir(toile, modele) rend la même interface que l'ancienne visionneuse (étapes, décor, portes,
// objets, qualité, pièce touchée, photo) : la page 3d/atelier.html n'a pas changé de logique.
"use strict";
(function (A) {
  var T = window.THREE;
  function hex(m) { return "#" + [0, 1, 2].map(function (i) { return ("0" + Math.round(Math.max(0, Math.min(1, m[i])) * 255).toString(16)).slice(-2); }).join(""); }
  function clair(m) { return 0.3 * m[0] + 0.59 * m[1] + 0.11 * m[2]; }
  // [r, v, b, métal, rugosité, type, alpha] de l'ancien modèle -> famille de matière du moteur
  function famille(m) {
    var t = m[5] || 0;
    if (m.length > 6 && m[6] < 0.999) return "verre";
    if (m[3] > 0.5) return clair(m) < 0.45 ? "metalpeint" : "acier";
    if (t === 4) return clair(m) < 0.4 ? "noyer" : clair(m) > 0.7 || m[1] > m[2] * 1.45 && m[0] < m[1] * 1.6 ? "resineux" : "chene";   // sapin, pin (même traité, verdâtre), contreplaqué : fil droit
    return { 12: "mur", 13: "boucle", 14: "ceramique", 16: "feuille", 17: "gres", 11: "herbe", 8: "beton", 18: "papier", 2: "acier" }[t] || (m[4] <= 0.45 ? "laque" : "mat");
  }
  // La couleur d'une pièce du meuble en 3D : les bois de l'atelier sont pensés pour les plans (à plat, sans lumière) ;
  // sous le soleil chaud de la scène ils viraient au jaune vif. On les ramène vers leur gris : un bois plus naturel.
  function couleur(m, fam) {
    if (fam !== "resineux" && fam !== "chene") return hex(m);
    var l = clair(m), k = fam === "resineux" ? 0.3 : 0.16;
    return hex([m[0] + (l - m[0]) * k, m[1] + (l - m[1]) * k, m[2] + (l - m[2]) * k]);
  }
  // Géométrie d'un groupe : positions (m), normales, et un dépliage qui suit le repère propre de la pièce (lf) :
  // v le long de sa plus grande dimension (le fil du bois est vertical dans les images), u en travers. dec : décalage pour que deux pièces
  // voisines ne montrent pas le même morceau de bois.
  function geometrie(g, dec) {
    var p = g.f, n = g.n, l = g.lf || g.f, nb = p.length / 3, nf = new Float32Array(p.length), uv = new Float32Array(nb * 2);
    for (var i = 0; i < p.length; i += 3) {
      var k = Math.hypot(n[i], n[i + 1], n[i + 2]);
      if (k > 1) { nf[i] = n[i] / k; nf[i + 1] = n[i + 1] / k; nf[i + 2] = n[i + 2] / k; continue; }
      // normale absente (pôle d'une boule) : celle du triangle
      var q = i - (i / 3 % 3) * 3, e1 = [p[q + 3] - p[q], p[q + 4] - p[q + 1], p[q + 5] - p[q + 2]], e2 = [p[q + 6] - p[q], p[q + 7] - p[q + 1], p[q + 8] - p[q + 2]];
      var fx = e1[1] * e2[2] - e1[2] * e2[1], fy = e1[2] * e2[0] - e1[0] * e2[2], fz = e1[0] * e2[1] - e1[1] * e2[0], fl = Math.hypot(fx, fy, fz) || 1;
      nf[i] = fx / fl; nf[i + 1] = fy / fl; nf[i + 2] = fz / fl;
    }
    for (var t = 0; t + 2 < nb; t += 3) {
      var a = t * 3, b = a + 3, c = a + 6;
      var ux = l[b] - l[a], uy = l[b + 1] - l[a + 1], uz = l[b + 2] - l[a + 2], vx = l[c] - l[a], vy = l[c + 1] - l[a + 1], vz = l[c + 2] - l[a + 2];
      var nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx);
      var iu = 1, iv = 0;
      if (nx >= ny && nx >= nz) { iu = 1; iv = 2; } else if (ny >= nz) { iu = 2; iv = 0; }
      for (var j = 0; j < 3; j++) { uv[(t + j) * 2] = l[a + j * 3 + iu] + dec[0]; uv[(t + j) * 2 + 1] = l[a + j * 3 + iv] + dec[1]; }
    }
    var G = new T.BufferGeometry();
    G.setAttribute("position", new T.BufferAttribute(p, 3));
    G.setAttribute("normal", new T.BufferAttribute(nf, 3));
    G.setAttribute("uv", new T.BufferAttribute(uv, 2));
    return G;
  }
  function boite(gs) {
    var b = new T.Box3();
    gs.forEach(function (g) { for (var i = 0; i < g.f.length; i += 3) b.expandByPoint(new T.Vector3(g.f[i], g.f[i + 1], g.f[i + 2])); });
    return b;
  }
  // La pelouse : une image fabriquée ici (brins clairs et sombres), répétée tous les 2,5 m.
  var pelouses = {};
  function pelouse(c) {
    if (pelouses[c]) return pelouses[c];
    var cv = document.createElement("canvas"); cv.width = cv.height = 256;
    var x = cv.getContext("2d", { willReadFrequently: true }), g = 11;
    function h() { g = (g * 16807) % 2147483647; return (g - 1) / 2147483646; }
    x.fillStyle = c; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 5200; i++) {
      var px = h() * 256, py = h() * 256, l = 3 + h() * 6, a = (h() - 0.5) * 1.2, v = h();
      x.strokeStyle = v < 0.45 ? "rgba(20,45,10," + (0.1 + h() * 0.22) + ")" : v < 0.9 ? "rgba(190,215,120," + (0.08 + h() * 0.2) + ")" : "rgba(225,215,150,0.2)";
      x.lineWidth = 1 + h();
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.sin(a) * l, py - Math.cos(a) * l); x.stroke();
    }
    var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 2.5, 1 / 2.5); t.anisotropy = 4;
    return (pelouses[c] = new T.MeshStandardMaterial({ map: t, roughness: 1, envMapIntensity: 0.2 }));
  }
  // Le fondu du sol : plein au fond et à droite (les murs), transparent vers l'avant et la gauche.
  var carteFondu = null;
  function fondu() {
    if (carteFondu) return carteFondu;
    var cv = document.createElement("canvas"); cv.width = cv.height = 64;
    var x = cv.getContext("2d"), im = x.createImageData(64, 64);
    function lisse(v) { v = Math.max(0, Math.min(1, v / 0.3)); return v * v * (3 - 2 * v); }
    for (var j = 0; j < 64; j++) for (var i = 0; i < 64; i++) {
      var a = Math.round(255 * lisse(i / 63) * lisse(1 - j / 63)), o = (j * 64 + i) * 4;
      im.data[o] = im.data[o + 1] = im.data[o + 2] = a; im.data[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    carteFondu = new T.CanvasTexture(cv); carteFondu.channel = 1;
    return carteFondu;
  }
  var PLANTE = ["#b86a45", "#3e2e22", "#3f6b33", "#5d7c3a"];   // pot, terre, feuille, tige de l'ancien décor

  // Pose dans la scène M les pièces d'un modèle d'atelier. Rend { boite du meuble fini, lumières par décor }.
  // opts (l'univers du projet, univers.js) : garder(groupe) dit ce qu'on garde de l'ancien décor ; sol, mur, gazon,
  // cloture : les matières de la coquille ; plante : la grande plante de l'angle.
  function construire(M, modele, parent, opts) {
    parent = parent || M.racine; opts = opts || {};
    var mats = modele.matieres, decors = {}, pieceDecor = (modele.decors || []).filter(function (d) { return d.nom === "piece"; })[0];
    (modele.decors || []).forEach(function (d) { decors[d.nom] = d; });
    var vraiePlante = pieceDecor && A.Meubles && A.Modeles && A.Modeles.connu && A.Modeles.connu("plante");
    var bm = new T.Box3(), portes = {};
    modele.groupes.forEach(function (g, ig) {
      var m = mats[g.matiere], t = m[5] || 0, c = hex(m), dansPiece = g.decor === "piece";
      // Le parquet lame par lame et la plante en volumes simples de l'ancien décor : remplacés plus bas.
      if (dansPiece && g.fond && t === 4) return;
      if (dansPiece && vraiePlante && g.objet && g.etape === 0 && PLANTE.indexOf(c.toLowerCase()) >= 0) return;
      if (opts.garder && g.decor && !opts.garder(g)) return;
      var fam = famille(m), mat;
      if (t === 15) {   // ce qu'on voit par la fenêtre : une image claire, qui n'ombre rien
        mat = A.Logement && A.Logement.dehors ? A.Logement.dehors() : new T.MeshBasicMaterial({ color: new T.Color(1.7, 1.8, 1.9) });
      } else if (fam === "herbe") mat = opts.gazon ? M.matiere("gazon", opts.gazon) : pelouse(c);
      else if (dansPiece && fam === "mur" && opts.mur) mat = M.matiere(opts.mur[0], opts.mur[1]);
      else if (g.decor === "jardin" && g.plan && opts.cloture && t === 4) mat = M.matiere(opts.cloture, "#8A6B4A", { tourne: true });
      else if (opts.nue && fam === "beton") mat = M.matiere("beton", "#A39C90");
      else mat = M.matiere(fam, g.decor ? c : couleur(m, fam), fam === "verre" ? { alpha: Math.max(0.12, m[6]) } : null);
      var s = Math.sin((typeof g.piece === "number" ? g.piece : ig) * 12.9898) * 43758.5453, dec = [(s - Math.floor(s)) * 1.7, ((s * 1.37) - Math.floor(s * 1.37)) * 1.3];
      var G = geometrie(g, typeof g.piece === "number" ? dec : [0, 0]);
      if (t === 15) {   // l'image de dehors posée telle quelle sur le panneau
        G.computeBoundingBox(); var bb = G.boundingBox, P = G.attributes.position, U = G.attributes.uv;
        for (var i = 0; i < P.count; i++) U.setXY(i, (P.getY(i) - bb.min.y) / Math.max(1e-6, bb.max.y - bb.min.y), (P.getZ(i) - bb.min.z) / Math.max(1e-6, bb.max.z - bb.min.z));
      }
      var d = { etape: g.etape, fin: g.fin, ombre: g.ombre !== false && t !== 15 && fam !== "verre" };
      if (typeof g.piece === "number") d.piece = g.piece;
      if (g.decor) d.decor = g.decor;
      if (g.plan) d.plan = g.plan;
      if (g.plans) d.plans = g.plans;
      if (g.cache) d.cache = true;
      if (g.objet) d.objet = true;
      var maille = M.maille(G, mat, d);
      if (!g.decor && g.fin === 99) { G.computeBoundingBox(); bm.union(G.boundingBox); }
      if (g.ouvre || g.glisse) {   // une porte ou un tiroir : un groupe posé sur sa charnière
        var cle = JSON.stringify([g.ouvre, g.glisse]), gp = portes[cle];
        if (!gp) {
          gp = portes[cle] = new T.Group();
          if (g.ouvre) { gp.position.fromArray(g.ouvre.o); gp.userData.ouvre = { a: g.ouvre.a, ang: g.ouvre.ang }; }
          else gp.userData.glisse = g.glisse;
          parent.add(gp); M.porte(gp);
        }
        if (g.ouvre) G.translate(-g.ouvre.o[0], -g.ouvre.o[1], -g.ouvre.o[2]);
        gp.add(maille);
      } else parent.add(maille);
    });
    // Décor « dans une pièce » : un vrai parquet à l'échelle, et une plante de la bibliothèque dans l'angle.
    if (pieceDecor && pieceDecor.zone && !opts.nue) {   // (nue : decor.js apporte sa propre pièce)
      var z = pieceDecor.zone, x0 = z[0][0] + 0.3, x1 = z[1][0] - 0.3, y0 = z[0][1] + 0.3, y1 = z[1][1] - 0.2, zs = pieceDecor.solZ || 0;
      var sol = new T.PlaneGeometry(x1 - x0, y1 - y0); sol.translate((x0 + x1) / 2, (y0 + y1) / 2, zs);
      var fs = opts.sol === "carrelage" ? ["carrelage", "#D9CDBB"] : opts.sol === "beton" ? ["beton", "#9A9690"] : ["parquet", "#BF9868"];
      var ms = M.matiere(fs[0], fs[1], { tourne: fs[0] === "parquet", cle: opts.fondu ? "sol-fondu" : undefined });
      sol = A.deplier(sol);
      if (opts.fondu) {   // vue large : devant et à gauche, le sol s'efface dans le fond de la page au lieu de finir net
        var ps = sol.attributes.position, u1 = new Float32Array(ps.count * 2);
        for (var k = 0; k < ps.count; k++) { u1[k * 2] = (ps.getX(k) - x0) / (x1 - x0); u1[k * 2 + 1] = (ps.getY(k) - y0) / (y1 - y0); }
        sol.setAttribute("uv1", new T.BufferAttribute(u1, 2));
        ms.alphaMap = fondu(); ms.transparent = true; ms.needsUpdate = true;
      }
      parent.add(M.maille(sol, ms, { decor: "piece", etape: 0, fin: 100, ombre: false }));
      if (vraiePlante && opts.plante !== false) {
        var pl = A.Meubles.construire(M, "plante", 70, 70, 135, { style: "scandinave" });
        if (pl) { pl.position.set(x1 - 0.42, y1 - 0.42, zs); pl.userData = { groupe: true, decor: "piece", objet: true, etape: 0, fin: 100 }; parent.add(pl); }
      }
    }
    return { boite: bm, decors: decors };
  }

  // Dans une pièce : l'essentiel vient du ciel (lumière qui porte des ombres : les creux d'un meuble s'assombrissent),
  // peu de la lumière d'ambiance, qui éclaire tout pareil et aplatit les volumes. [ciel, reflets, ambiance]
  var CIEL_PIECE = [1.75, 0.3, 0.38];
  // La lumière d'un décor : dans la pièce (le soleil entre par la fenêtre), dehors (plein ciel), ou objet seul.
  function eclairer(M, toile, modele, d, bm) {
    var zone = d && d.zone ? d.zone : [[bm.min.x - 1.2, bm.min.y - 1.2, bm.min.z - 0.02], [bm.max.x + 1.2, bm.max.y + 1.2, bm.max.z + 0.6]];
    if (d && d.nom === "jardin") M.lumiere({ soleil: d.soleil, zone: zone, soleilI: 2.7, soleilC: [1.0, 0.94, 0.84], cielI: 1.55, env: 0.5, rebond: 0.45, sol: [0.2, 0.26, 0.12], expo: 1, soleilAngle: 0.035 });
    else if (d) M.lumiere({ soleil: d.soleil, zone: zone, soleilI: 3.0, soleilC: [1.0, 0.92, 0.8], cielI: CIEL_PIECE[0], env: CIEL_PIECE[1], rebond: CIEL_PIECE[2], sol: [0.52, 0.4, 0.28], expo: 1, soleilAngle: 0.035 });
    else M.lumiere({ soleil: modele.soleil || [-0.6, -0.9, 1.3], zone: zone, soleilI: 2.6, soleilC: [1.0, 0.95, 0.88], cielI: 1.3, env: 0.5, rebond: 0.7, sol: [0.85, 0.82, 0.78] });
    toile.style.background = d && d.degrade ? "linear-gradient(" + d.degrade.join(",") + ")" : "";
  }

  // La vue de l'ancien modèle (distance pensée pour l'ancien champ de vision) dans le champ du moteur, plus serré.
  function vue(toile, c) {
    var w = toile.clientWidth || 360, h = toile.clientHeight || 640, k = w < h ? 0.3149 / (0.266 * w / h) : 0.3936 / 0.266;
    return { cible: c.cible.slice(), az: c.az, el: c.el, d: c.d * k, fov: 0, pres: 0 };
  }

  function ouvrir(toile, modele, reglage) {
    if (!T || !A.creer) return null;
    var M = A.creer(toile, { auSol: true }); if (!M) return null;
    // Le décor photo (decor.js, univers.js) quand la page les a chargés ; modele.projet : le projet calculé (A.calculer).
    var photo = A.Decor && A.Univers && modele.projet && (modele.decors || []).length ? {} : null, courant = null;
    var r = construire(M, modele, null, photo ? A.Decor.options(modele, "jardin") : null), decor = modele.decor || null;
    function entrer(nom) {
      if (courant) { courant.actif = false; courant = null; }
      var d = photo && (modele.decors || []).filter(function (x) { return x.nom === nom; })[0];
      if (d && !(nom in photo)) { var g = new T.Group(); M.racine.add(g); photo[nom] = A.Decor.poser(M, modele, g, nom); }
      courant = d && photo[nom] || null;
      if (photo) finitions();
      if (courant) return A.Decor.eclairer(M, toile, courant, r.boite);
      if (photo) A.Decor.quitter(M);
      eclairer(M, toile, modele, r.decors[nom], r.boite);
    }
    // Chaque pièce prend la finition du décor (bois, planches peintes, tôle ondulée, grillage fin).
    var pieces = null;
    function finitions() {
      if (!pieces) {
        pieces = []; M.racine.traverse(function (m) { if (m.isMesh && typeof m.userData.piece === "number") pieces.push(m); });
        pieces = pieces.map(function (m) { var pv = m.parent.userData.ouvre || m.parent.userData.glisse ? m.parent : { position: new T.Vector3(), add: function (x) { m.parent.add(x); }, remove: function (x) { m.parent.remove(x); } }; m.geometry.computeBoundingBox(); return { q: modele.projet.pieces[m.userData.piece], mailles: [m], pivot: pv, boite: m.geometry.boundingBox.clone().translate(pv.position), brut: m.userData.matiere, porte: m.castShadow }; });
      }
      pieces.forEach(function (p) {
        var m = p.mailles[0], u = m.userData; (p.parure || []).forEach(function (x) { p.pivot.remove(x); x.geometry.dispose(); }); p.parure = null; p.mailles = [m];
        u.base = p.brut; u.cache = false; m.castShadow = p.porte;
        if (courant) A.Decor.parer(M, courant, p);
        p.mailles.forEach(function (x) { x.userData.matiere = x.userData.base; x.userData.etape = u.etape; x.userData.fin = u.fin; });
      });
    }
    if (modele.sol) {   // un objet seul : un sol invisible qui ne montre que son ombre
      var s = new T.PlaneGeometry(30, 30); s.translate((r.boite.min.x + r.boite.max.x) / 2, (r.boite.min.y + r.boite.max.y) / 2, r.boite.min.z);
      M.racine.add(M.maille(s, new T.ShadowMaterial({ opacity: 0.32 }), { ombre: false, etape: 0, fin: 100 }));
    }
    var cam = reglage || modele.camera;
    M.decor(decor); M.etape(cam.etape || 99); entrer(decor);
    // Le meuble au milieu de l'écran, avec un peu de pièce autour (plan serré pour les miniatures des projets).
    var serre = cam === modele.proche || !!modele.sol, bv = r.boite.clone(), mg = serre ? 0.12 : 0.32;
    if (courant) M.aller(A.Decor.vue(M, toile, courant, modele.miniature ? 1 : 0));
    else if (reglage || bv.isEmpty()) M.aller(vue(toile, cam));
    else {
      bv.min.x -= mg; bv.max.x += mg; bv.min.y -= mg; bv.max.y += mg; bv.max.z += serre ? 0.1 : 0.3;
      M.aller(M.cadrer(bv, cam.az, cam.el, serre ? { haut: 0.08, bas: 0.08, cote: 0.05 } : { haut: 0.17, bas: 0.12, cote: 0.04 }));
    }
    var changerDecor = M.decor;
    M.decor = function (nom) { decor = nom; changerDecor(nom); entrer(nom); if (courant) aller(A.Decor.vue(M, toile, courant)); };
    var photo = M.photo;
    M.photo = function (w, h) { var d = r.decors[decor]; return photo(w, h, d && d.degrade ? d.degrade : null); };
    var aller = M.aller;
    M.aller = function (v) { aller(vue(toile, v)); if (v.etape) M.etape(v.etape); };
    return M;
  }

  // ------------------------------------------------------------ les arêtes
  // Un trait fin sur chaque arête, comme sur un plan : sans lui, un meuble blanc est une tache claire où l'on ne
  // distingue ni les étagères ni les séparations. Chaque segment est un ruban que la carte graphique tourne vers l'œil :
  // son épaisseur est en points d'écran, la même de près et de loin.
  function ruban(G) {
    var E = new T.EdgesGeometry(G, 28), p = E.attributes.position, n = p.count / 2, P = new Float32Array(n * 12), Q = new Float32Array(n * 12), C = new Float32Array(n * 4), ix = [];
    for (var i = 0; i < n; i++) {
      for (var k = 0; k < 4; k++) {
        var a = i * 2 + (k > 1 ? 1 : 0), b = i * 2 + (k > 1 ? 0 : 1), o = (i * 4 + k) * 3;
        P[o] = p.getX(a); P[o + 1] = p.getY(a); P[o + 2] = p.getZ(a); Q[o] = p.getX(b); Q[o + 1] = p.getY(b); Q[o + 2] = p.getZ(b);
        C[i * 4 + k] = k === 0 || k === 3 ? 1 : -1;
      }
      ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    }
    E.dispose(); var g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("autre", new T.BufferAttribute(Q, 3)); g.setAttribute("bord", new T.BufferAttribute(C, 1)); g.setIndex(ix);
    return g;
  }
  // Rend { sur(maille) : trace ses arêtes, refaire(maille) : après une déformation, force(k) : 0 à 1 }.
  function traits(M) {
    var u = { taille: { value: new T.Vector2(1, 1) }, large: { value: 1 }, force: { value: 1 } }, encres = {};
    function encre(claire) {
      if (encres[claire]) return encres[claire];
      var c = claire ? "vec3(0.36, 0.35, 0.33)" : "vec3(0.018, 0.017, 0.015)";
      return (encres[claire] = new T.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide,
        // Le trait avance d'un cheveu vers l'œil (4 dix-millièmes de la distance) : il se pose sur la face sans la percer.
        vertexShader: "attribute vec3 autre; attribute float bord; uniform vec2 taille; uniform float large;" +
          "void main(){ vec4 a = modelViewMatrix * vec4(position, 1.0), b = modelViewMatrix * vec4(autre, 1.0); a.xyz *= 0.9996; b.xyz *= 0.9996;" +
          " if (b.z > -0.01 && a.z < -0.02) b = mix(a, b, (a.z + 0.01) / (a.z - b.z));" +
          " vec4 p = projectionMatrix * a, q = projectionMatrix * b; vec2 d = (q.xy / q.w - p.xy / p.w) * taille; float l = length(d); d = l > 0.0001 ? d / l : vec2(1.0, 0.0);" +
          " p.xy += (vec2(-d.y, d.x) * bord - d * 0.6) * large / taille * p.w; gl_Position = p; }",
        fragmentShader: "uniform float force; void main(){ gl_FragColor = vec4(" + c + ", force);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"
      }));
    }
    var toile = M.rendu.domElement, vue = new T.Vector2();
    function mesurer(r, scene, camera, g, mat) {   // l'épaisseur suit la taille du meuble à l'écran : fine de loin, un peu plus grasse de près
      vue.set(toile.width, toile.height); var pt = toile.width / Math.max(1, toile.clientWidth), ep = 18 * toile.clientHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * M.camera().d * 1000);
      var l = Math.max(0.62, Math.min(1.35, ep * 0.2)) * pt; if (vue.equals(u.taille.value) && Math.abs(l - u.large.value) < 0.01) return;
      u.taille.value.copy(vue); u.large.value = l; mat.uniformsNeedUpdate = true;
    }
    function sur(m) {
      var c = m.userData.matiere && m.userData.matiere.color, noir = c && !m.userData.matiere.map && 0.3 * c.r + 0.59 * c.g + 0.11 * c.b < 0.05;
      var t = new T.Mesh(ruban(m.geometry), encre(noir ? 1 : 0)); t.userData = Object.create(m.userData); t.userData.matiere = t.material; t.userData.piece = null; t.userData.trait = true;
      t.castShadow = t.receiveShadow = false; t.raycast = function () { }; t.frustumCulled = false; t.onBeforeRender = mesurer; m.add(t); m.userData.arete = t; return t;
    }
    return { sur: sur, refaire: function (m) { var t = m.userData.arete; if (t) { t.geometry.dispose(); t.geometry = ruban(m.geometry); } }, force: function (k) { u.force.value = k; for (var e in encres) encres[e].uniformsNeedUpdate = true; } };
  }

  // Un projet sur mesure posé dans une pièce du logement (piece.js) : le meuble fini, à ses vraies cotes.
  // Repère rendu : x sa largeur (centrée), y de son dos vers son avant, z depuis le sol — comme les meubles du catalogue.
  if (A.Meubles) A.Meubles.surMesure = function (M, pr) {
    try {
      var At = window.Atelier, mo = At.modele3D(At.calculer(pr), {}), g = new T.Group(), gi = new T.Group();
      var r = construire(M, mo, gi), b = r.boite;
      if (b.isEmpty()) return null;
      gi.scale.set(1, -1, 1);   // l'avant du projet est vers les y négatifs
      gi.position.set(-(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, -b.min.z);
      g.add(gi);
      return g;
    } catch (e) { return null; }
  };

  A.Projet = { CIEL_PIECE: CIEL_PIECE, couleur: couleur, ouvrir: ouvrir, construire: construire, geometrie: geometrie, famille: famille, hex: hex, eclairer: eclairer, traits: traits };
})(window.Aplomb3D);
