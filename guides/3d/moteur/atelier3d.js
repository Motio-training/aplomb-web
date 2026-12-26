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
    if (t === 4) return clair(m) < 0.4 ? "noyer" : "chene";
    return { 12: "mur", 13: "boucle", 14: "ceramique", 16: "feuille", 17: "gres", 11: "herbe", 8: "beton", 18: "papier", 2: "acier" }[t] || (m[4] <= 0.45 ? "laque" : "mat");
  }
  // Géométrie d'un groupe : positions (m), normales, et un dépliage qui suit le repère propre de la pièce (lf) :
  // u le long de sa plus grande dimension (le fil du bois), v en travers. dec : décalage pour que deux pièces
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
      var iu = 0, iv = 1;
      if (nx >= ny && nx >= nz) { iu = 1; iv = 2; } else if (ny >= nz) { iu = 0; iv = 2; }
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
    var x = cv.getContext("2d"), g = 11;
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
  var PLANTE = ["#b86a45", "#3e2e22", "#3f6b33", "#5d7c3a"];   // pot, terre, feuille, tige de l'ancien décor

  // Pose dans la scène M les pièces d'un modèle d'atelier. Rend { boite du meuble fini, lumières par décor }.
  function construire(M, modele, parent) {
    parent = parent || M.racine;
    var mats = modele.matieres, decors = {}, pieceDecor = (modele.decors || []).filter(function (d) { return d.nom === "piece"; })[0];
    (modele.decors || []).forEach(function (d) { decors[d.nom] = d; });
    var vraiePlante = pieceDecor && A.Meubles && A.Modeles && A.Modeles.connu && A.Modeles.connu("plante");
    var bm = new T.Box3(), portes = {};
    modele.groupes.forEach(function (g, ig) {
      var m = mats[g.matiere], t = m[5] || 0, c = hex(m), dansPiece = g.decor === "piece";
      // Le parquet lame par lame et la plante en volumes simples de l'ancien décor : remplacés plus bas.
      if (dansPiece && g.fond && t === 4) return;
      if (dansPiece && vraiePlante && g.objet && g.etape === 0 && PLANTE.indexOf(c.toLowerCase()) >= 0) return;
      var fam = famille(m), mat;
      if (t === 15) {   // ce qu'on voit par la fenêtre : une image claire, qui n'ombre rien
        mat = A.Logement && A.Logement.dehors ? A.Logement.dehors() : new T.MeshBasicMaterial({ color: new T.Color(1.7, 1.8, 1.9) });
      } else if (fam === "herbe") mat = pelouse(c);
      else mat = M.matiere(fam, c, fam === "verre" ? { alpha: Math.max(0.12, m[6]) } : null);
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
    if (pieceDecor && pieceDecor.zone) {
      var z = pieceDecor.zone, x0 = z[0][0] + 0.3, x1 = z[1][0] - 0.3, y0 = z[0][1] + 0.3, y1 = z[1][1] - 0.2, zs = pieceDecor.solZ || 0;
      var sol = new T.PlaneGeometry(x1 - x0, y1 - y0); sol.translate((x0 + x1) / 2, (y0 + y1) / 2, zs);
      parent.add(M.maille(A.deplier(sol), M.matiere("parquet", "#BF9868", { tourne: true }), { decor: "piece", etape: 0, fin: 100, ombre: false }));
      if (vraiePlante) {
        var pl = A.Meubles.construire(M, "plante", 70, 70, 135, { style: "scandinave" });
        if (pl) { pl.position.set(x1 - 0.42, y1 - 0.42, zs); pl.userData = { groupe: true, decor: "piece", objet: true, etape: 0, fin: 100 }; parent.add(pl); }
      }
    }
    return { boite: bm, decors: decors };
  }

  // La lumière d'un décor : dans la pièce (le soleil entre par la fenêtre), dehors (plein ciel), ou objet seul.
  function eclairer(M, toile, modele, d, bm) {
    var zone = d && d.zone ? d.zone : [[bm.min.x - 1.2, bm.min.y - 1.2, bm.min.z - 0.02], [bm.max.x + 1.2, bm.max.y + 1.2, bm.max.z + 0.6]];
    if (d && d.nom === "jardin") M.lumiere({ soleil: d.soleil, zone: zone, soleilI: 3.2, soleilC: [1.0, 0.93, 0.82], cielI: 1.5, env: 0.6, rebond: 0.5, sol: [0.2, 0.28, 0.1] });
    else if (d) M.lumiere({ soleil: d.soleil, zone: zone, soleilI: 3.4, soleilC: [1.0, 0.9, 0.76], cielI: 1.0, env: 0.42, rebond: 0.9, sol: [0.52, 0.33, 0.16] });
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
    var M = A.creer(toile, {}); if (!M) return null;
    var r = construire(M, modele), decor = modele.decor || null;
    if (modele.sol) {   // un objet seul : un sol invisible qui ne montre que son ombre
      var s = new T.PlaneGeometry(30, 30); s.translate((r.boite.min.x + r.boite.max.x) / 2, (r.boite.min.y + r.boite.max.y) / 2, r.boite.min.z);
      M.racine.add(M.maille(s, new T.ShadowMaterial({ opacity: 0.32 }), { ombre: false, etape: 0, fin: 100 }));
    }
    var cam = reglage || modele.camera;
    M.decor(decor); eclairer(M, toile, modele, r.decors[decor], r.boite);
    M.etape(cam.etape || 99);
    // Le meuble au milieu de l'écran, avec un peu de pièce autour (plan serré pour les miniatures des projets).
    var serre = cam === modele.proche || !!modele.sol, bv = r.boite.clone(), mg = serre ? 0.12 : 0.32;
    if (reglage || bv.isEmpty()) M.aller(vue(toile, cam));
    else {
      bv.min.x -= mg; bv.max.x += mg; bv.min.y -= mg; bv.max.y += mg; bv.max.z += serre ? 0.1 : 0.3;
      M.aller(M.cadrer(bv, cam.az, cam.el, serre ? { haut: 0.08, bas: 0.08, cote: 0.05 } : { haut: 0.17, bas: 0.12, cote: 0.04 }));
    }
    var changerDecor = M.decor;
    M.decor = function (nom) { decor = nom; changerDecor(nom); eclairer(M, toile, modele, r.decors[nom], r.boite); };
    var photo = M.photo;
    M.photo = function (w, h) { var d = r.decors[decor]; return photo(w, h, d && d.degrade ? d.degrade : null); };
    var aller = M.aller;
    M.aller = function (v) { aller(vue(toile, v)); if (v.etape) M.etape(v.etape); };
    return M;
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

  A.Projet = { ouvrir: ouvrir, construire: construire };
})(window.Aplomb3D);
