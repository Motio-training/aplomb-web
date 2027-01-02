// La vue 3D « à tes cotes » des guides liés à une pièce (peinture, papier peint, parquet, plinthes, crédence, carrelage).
// La pièce est celle saisie dans « Mon plan » (ou une pièce d'exemple), construite par le moteur de la visite
// (moteur/piece.js) ; ce que le guide pose dessus vient des fonctions de pose de chez-toi.js : les mêmes nombres, à la
// même place que dans le guide. On recalcule le nombre et la place des éléments, on n'étire jamais un modèle.
// Repère : mètres, x à droite, y vers le haut du plan (y du plan inversé), z vers le haut.
"use strict";
var Cotes = (function () {
  var T = THREE, A = Aplomb3D, Lg = window.Logement;

  // ------------------------------------------------------------ les pièces d'exemple (rien de saisi)
  // Celles des guides : 4 × 3 m avec une porte et une fenêtre ; une cuisine avec 2,50 m de plan de travail ; une salle
  // de bains de 2,50 × 2 m.
  // Dehors, les exemples des guides : une allée de 5 × 1 m ; 9 m de clôture au fond d'un jardin de 9 × 6 m.
  var TYPES = { "credence-faience": "cuisine", "joints-carrelage": "sdb", "parquet-flottant": "chambre", "papier-peint": "chambre",
    "dalles-sable": "exterieur", "cloture-panneaux": "exterieur", "ruban-led": "cuisine" };
  function exemple(slug) {
    var l = { v: 1, pieces: [], choix: {} }, type = TYPES[slug] || "sejour", p = Lg.nouvellePiece(l, type);
    p.nom = "Pièce d'exemple";
    if (type === "exterieur") {
      var W = slug === "dalles-sable" ? 500 : 900, H = slug === "dalles-sable" ? 100 : 600;
      p.coins = [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }];
      p.nom = slug === "dalles-sable" ? "Allée d'exemple" : "Jardin d'exemple";
      if (slug === "cloture-panneaux") l.choix[slug] = { piece: p.id, murs: [0] };
      return l;
    }
    if (type === "sdb") p.ouvertures.push({ id: Lg.id("o"), mur: 1, type: "fenetre", pos: 70, larg: 60, haut: 75, allege: 130 });
    else p.ouvertures.push({ id: Lg.id("o"), mur: 1, type: "fenetre", pos: 90, larg: 120, haut: 125, allege: 95 });
    if (type === "cuisine") p.equipements.push({ id: Lg.id("e"), type: "plan-travail", x: 200, y: 30, w: slug === "ruban-led" ? 200 : 250, d: 60, a: 0 });   // ruban : 2 m, l'exemple du guide
    return l;
  }

  // ------------------------------------------------------------ dessins d'appoint (textures fabriquées ici)
  // Papier peint intissé imprimé : un semis de feuillages doux sur fond crème, un motif par lé de 53 cm (le dessin
  // tombe juste sur chaque lé : pas de raccord à décaler, comme dans le calcul du guide). Plat et mat (audit n°4).
  function papier() {
    var c = document.createElement("canvas"); c.width = c.height = 512;
    var x = c.getContext("2d"), s = 11;
    function h() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    x.fillStyle = "#ECE6D8"; x.fillRect(0, 0, 512, 512);
    function brin(px, py, a, e) {
      for (var dx = -512; dx <= 512; dx += 512) for (var dy = -512; dy <= 512; dy += 512) {
        x.save(); x.translate(px + dx, py + dy); x.rotate(a); x.scale(e, e);
        x.strokeStyle = "rgba(104,124,96,0.8)"; x.lineWidth = 2.4; x.beginPath(); x.moveTo(0, 34); x.quadraticCurveTo(6, 0, 0, -34); x.stroke();
        for (var k = 0; k < 5; k++) {
          var y = 26 - k * 13, sg = k % 2 ? 1 : -1;
          x.fillStyle = k % 2 ? "rgba(132,152,120,0.78)" : "rgba(112,134,104,0.75)";
          x.beginPath(); x.ellipse(sg * 9, y, 9, 4, sg * 0.6, 0, 6.2832); x.fill();
        }
        x.fillStyle = "rgba(196,168,104,0.5)"; x.beginPath(); x.arc(0, -38, 3, 0, 6.2832); x.fill();
        x.restore();
      }
    }
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) brin(i * 128 + (j % 2) * 64 + 32, j * 128 + 64, (h() - 0.5) * 0.9, 0.9 + h() * 0.25);
    for (var k = 0; k < 9000; k++) { x.fillStyle = "rgba(110,95,70," + (h() * 0.05) + ")"; x.fillRect(h() * 512, h() * 512, 1 + h() * 2, 1); }   // le grain de l'intissé
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
    return t;
  }
  // Bâche de protection en polyéthylène : plis et froissures (dessinés au hasard, toujours pareil), un peu translucide.
  var FROISSE = null;
  function froisse() {
    if (FROISSE) return FROISSE;
    var c = document.createElement("canvas"); c.width = c.height = 512;
    var x = c.getContext("2d"), s = 29;
    function h() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    x.fillStyle = "#D2DCE2"; x.fillRect(0, 0, 512, 512);
    for (var k = 0; k < 110; k++) {
      var px = h() * 512, py = h() * 512, r = 30 + h() * 90, a = h() * 6.28, cl = h() > 0.5;
      for (var dx = -512; dx <= 512; dx += 512) for (var dy = -512; dy <= 512; dy += 512) {
        x.fillStyle = cl ? "rgba(255,255,255," + (0.05 + h() * 0.1) + ")" : "rgba(80,100,118," + (0.03 + h() * 0.06) + ")";
        x.beginPath(); x.moveTo(px + dx, py + dy);
        x.lineTo(px + dx + Math.cos(a) * r, py + dy + Math.sin(a) * r); x.lineTo(px + dx + Math.cos(a + 0.9) * r * 0.7, py + dy + Math.sin(a + 0.9) * r * 0.7); x.fill();
      }
    }
    for (k = 0; k < 70; k++) {   // les plis, de longs traits clairs, surtout dans deux directions (la bâche a été dépliée)
      var x0 = h() * 512, y0 = h() * 512, a2 = (h() < 0.7 ? (h() < 0.5 ? 0.15 : 1.65) + (h() - 0.5) * 0.5 : h() * 6.28), l = 80 + h() * 220;
      x.strokeStyle = "rgba(255,255,255," + (0.3 + h() * 0.3) + ")"; x.lineWidth = 1.5 + h() * 2.5;
      x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + Math.cos(a2) * l, y0 + Math.sin(a2) * l); x.stroke();
    }
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 1.3, 1 / 1.3); t.anisotropy = 4;
    var m = new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2.5, roughness: 0.34, metalness: 0, transparent: true, opacity: 0.68, envMapIntensity: 0.7 });
    m.userData.uv = true;
    return (FROISSE = m);
  }
  // Les sols du dehors : gazon (brins), terre, gravier, sable (grains), dessinés au hasard mais toujours pareil.
  // tuile : ce que couvre l'image, en mètres (les plaques gardent leurs coordonnées en mètres).
  var GRAINS = {};
  function grains(cle, fond, couleurs, n, t0, t1, forme, tuile) {
    if (GRAINS[cle]) return GRAINS[cle];
    var c = document.createElement("canvas"); c.width = c.height = 512;
    var x = c.getContext("2d"), s = 17;
    for (var i = 0; i < cle.length; i++) s = (s * 31 + cle.charCodeAt(i)) % 2147483647;
    function h() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    x.fillStyle = fond; x.fillRect(0, 0, 512, 512);
    if (forme === "brin") for (var q = 0; q < 70; q++) {   // de grandes taches plus claires ou plus sombres : la pelouse n'est jamais égale
      var tx = h() * 512, ty = h() * 512, tr = 60 + h() * 140, gg;
      for (var ex = -512; ex <= 512; ex += 512) for (var ey = -512; ey <= 512; ey += 512) {
        gg = x.createRadialGradient(tx + ex, ty + ey, 0, tx + ex, ty + ey, tr);
        gg.addColorStop(0, h() > 0.5 ? "rgba(150,160,80,0.07)" : "rgba(30,50,18,0.08)"); gg.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = gg; x.fillRect(tx + ex - tr, ty + ey - tr, tr * 2, tr * 2);
      }
    }
    for (var k = 0; k < n; k++) {
      var px = h() * 512, py = h() * 512, r = t0 + h() * (t1 - t0), col = couleurs[Math.floor(h() * couleurs.length)];
      for (var dx = -512; dx <= 512; dx += 512) for (var dy = -512; dy <= 512; dy += 512) {   // raccord sans couture
        if (px + dx < -12 || px + dx > 524 || py + dy < -12 || py + dy > 524) continue;
        if (forme === "brin") {
          var a = (h() - 0.5) * 1.1, l = r * 1.6;
          x.strokeStyle = col; x.lineWidth = 1 + (r > 5 ? 1 : 0);
          x.beginPath(); x.moveTo(px + dx, py + dy); x.lineTo(px + dx + Math.sin(a) * l, py + dy - Math.cos(a) * l); x.stroke();
        } else {
          var e = 0.6 + h() * 0.4, o = h() * 3.14;
          x.fillStyle = "rgba(0,0,0,0.25)"; x.beginPath(); x.ellipse(px + dx + r * 0.2, py + dy + r * 0.25, r, r * e, o, 0, 6.2832); x.fill();
          x.fillStyle = col; x.beginPath(); x.ellipse(px + dx, py + dy, r, r * e, o, 0, 6.2832); x.fill();
          if (r > 2) { x.fillStyle = "rgba(255,255,255,0.16)"; x.beginPath(); x.ellipse(px + dx - r * 0.3, py + dy - r * 0.3, r * 0.45, r * 0.3 * e, o, 0, 6.2832); x.fill(); }
        }
      }
    }
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / tuile, 1 / tuile); t.anisotropy = 4;
    var m = new T.MeshStandardMaterial({ map: t, roughness: 1, metalness: 0, envMapIntensity: 0.25 });
    if (forme === "brin") { m.bumpMap = t; m.bumpScale = 3; }   // le relief des brins : la pelouse n'est pas une moquette
    m.userData.uv = true;
    return (GRAINS[cle] = m);
  }
  // Un numéro dans une pastille (l'ordre de pose), comme sur les plans du guide.
  function pastille(n) {
    var c = document.createElement("canvas"); c.width = c.height = 128;
    var x = c.getContext("2d");
    x.beginPath(); x.arc(64, 64, 58, 0, 6.2832); x.fillStyle = "#222420"; x.fill();
    x.lineWidth = 6; x.strokeStyle = "#FFC93C"; x.stroke();
    x.fillStyle = "#FFFFFF"; x.font = "700 " + (String(n).length > 2 ? 50 : 64) + "px system-ui, Roboto, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(String(n), 64, 68);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    var m = new T.MeshBasicMaterial({ map: t, alphaTest: 0.5 });
    m.userData.uv = true;
    return m;
  }

  // ------------------------------------------------------------ la scène
  // V : le moteur (Aplomb3D.creer) ; l : le logement ; d : ChezToi.detail(slug, l) (pièce, murs, calcul du guide).
  function construire(V, slug, l, d) {
    var p = d.p, r = d.r, pose = r.pose || {}, P = ChezToi.pose;
    var sol = /parquet|carrelage/.test(slug), aPlinthes = !/parquet|plinthes/.test(slug);
    // La pièce telle qu'elle est avant les travaux : dalle nue sous un parquet ou un carrelage, plafond un peu jauni.
    var lc = JSON.parse(JSON.stringify(l)), pc = lc.pieces.filter(function (q) { return q.id === p.id; })[0];
    if (slug === "parquet-flottant") pc.sol = "beton";
    if (slug === "joints-carrelage") { pc.sol = "beton"; }
    if (slug === "peindre-plafond") pc.couleurPlafond = "#DEDACE";   // l'ancien blanc, à peine terni (audit n°4 : pas beige)
    var info = A.Logement.construire(V, lc, p.id, { sansPlinthes: !aPlinthes, geste: true });
    if (!info) return null;
    var hz = Lg.niveauZ(lc, pc), H = p.hauteur / 100, ms = Lg.murs(p);
    function P2(x, y) { return [(p.x + x) / 100, -(p.y + y) / 100]; }

    // --- groupes (visibilité) et lots (une maille par matière et par étape)
    var groupes = {}, lots = {};
    function groupe(cle) {
      if (groupes[cle]) return groupes[cle];
      var g = new T.Group(), m = /^mur(\d+)$/.exec(cle);
      if (m) V.racine.traverse(function (x) {   // ce qui est posé sur un mur se cache avec lui
        var u = x.userData; if (u && u.groupe && u.cote === +m[1] && u.piece === p.id) g.userData = { groupe: true, plan: u.plan, masque: u.masque, rasant: u.rasant };
      });
      if (cle === "plafond") g.userData = { groupe: true, plans: [[0, 0, -1, hz + H - 0.01]] };
      V.racine.add(g); groupes[cle] = g;
      return g;
    }
    function lot(cle, e0, e1, drap) {
      var k = cle + "|" + e0 + "|" + e1 + "|" + JSON.stringify(drap || {});
      return (lots[k] = lots[k] || { cle: cle, e0: e0, e1: e1, drap: drap || {}, lot: new A.Lot() }).lot;
    }
    function finir() {
      Object.keys(lots).forEach(function (k) {
        var x = lots[k], dr = { etape: x.e0, fin: x.e1 };
        for (var c in x.drap) dr[c] = x.drap[c];
        x.lot.mailles(V, dr, groupe(x.cle));
      });
      V.redessiner();
    }
    var PLAT = { ombre: false };   // ce qui est plat (peinture, papier, ruban) ne porte pas d'ombre

    // --- le repère d'un mur : x le long du mur, y vers le haut, z en épaisseur (comme piece.js)
    var reperes = {};
    function repere(i) {
      if (reperes[i]) return reperes[i];
      var mu = ms[i], o = P2(mu.a.x, mu.a.y), u = [mu.ux, -mu.uy], ni = [mu.nx, -mu.ny], Zl = [u[1], -u[0]];
      var dedans = Zl[0] * ni[0] + Zl[1] * ni[1] > 0 ? 1 : -1;
      var MM = new T.Matrix4().makeBasis(new T.Vector3(u[0], u[1], 0), new T.Vector3(0, 0, 1), new T.Vector3(Zl[0], Zl[1], 0)).setPosition(o[0], o[1], hz);
      return (reperes[i] = { mu: mu, o: o, u: u, ni: ni, dedans: dedans, MM: MM, L: mu.long / 100, ops: P.ouvertures(p, i) });
    }
    // Une boîte posée contre le mur (zi : distance vers la pièce) ; un aplat (zi) ; mètres.
    function boite(lt, R, mat, x0, x1, y0, y1, zi0, zi1, rayon) {
      if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4) return;
      var g = A.pave(x1 - x0, y1 - y0, Math.abs(zi1 - zi0), rayon || 0);
      g.translate((x0 + x1) / 2, (y0 + y1) / 2, (zi0 + zi1) / 2 * R.dedans);
      lt.ajouter(g, mat, R.MM);
    }
    function aplat(lt, R, mat, x0, x1, y0, y1, zi, uv) {
      if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4) return;
      var z = zi * R.dedans, q = [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]];
      if (R.dedans < 0) q = [q[0], q[2], q[1], q[3], q[5], q[4]];
      var pos = [], nor = [], tex = [];
      q.forEach(function (s) { pos.push(s[0], s[1], z); nor.push(0, 0, R.dedans); if (uv) tex.push.apply(tex, uv(s[0], s[1])); });
      var g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute("normal", new T.BufferAttribute(new Float32Array(nor), 3));
      if (uv) g.setAttribute("uv", new T.BufferAttribute(new Float32Array(tex), 2));
      lt.ajouter(g, mat, R.MM);
    }
    // Le rectangle d'un mur moins ses ouvertures (cm -> m).
    function libres(R, t0, t1, z0, z1) {
      return P.libres(t0 * 100, t1 * 100, z0 * 100, z1 * 100, R.ops).map(function (q) { return [q.t0 / 100, q.t1 / 100, q.z0 / 100, q.z1 / 100]; });
    }
    // Une plaque horizontale au contour donné (points du plan, cm), d'épaisseur ep à partir de z0 ; trous facultatifs.
    function plaque(lt, mat, pts, z0, ep, trous) {
      var s = new T.Shape(pts.map(function (q) { var m = P2(q[0], q[1]); return new T.Vector2(m[0], m[1]); }));
      (trous || []).forEach(function (tr) { var h = new T.Path(tr.map(function (q) { var m = P2(q[0], q[1]); return new T.Vector2(m[0], m[1]); })); s.holes.push(h); });
      var g = new T.ExtrudeGeometry(s, { depth: ep, bevelEnabled: false, curveSegments: 1 });
      g.translate(0, 0, z0);
      lt.ajouter(g, mat);
    }
    // Un pavé posé à plat, d'axe « ang » (radians, dans la scène), centré sur le point du plan c (cm).
    function pavePlat(lt, mat, c, lg, la, z0, ep, ang, rayon) {
      var g = A.pave(lg, la, ep, rayon || 0), m = P2(c[0], c[1]);
      g.rotateZ(ang); g.translate(m[0], m[1], z0 + ep / 2);
      lt.ajouter(g, mat);
    }
    var coins = p.coins.map(function (c) { return [c.x, c.y]; });

    // --- les matières
    var RUBAN = V.matiere("papier", "#E3CD8E", { cle: "ruban" }), BACHE = froisse();
    var CRAYON = V.matiere("mat", "#4E4C47", { cle: "crayon" });

    // Ruban de masquage : en haut du mur (sous le plafond), sur le dessus des plinthes, autour des ouvertures.
    function ruban(i, e0, e1, plafond) {
      var R = repere(i), lt = lot("mur" + i, e0, e1, PLAT), lr = 0.025, haut = plafond ? 0 : 1;
      if (haut) boite(lt, R, RUBAN, 0, R.L, H - lr, H - 0.0005, 0.0012, 0.0016);
      if (aPlinthes) {   // sur le dessus des plinthes (8 cm, 13 mm d'épaisseur), entre les portes
        var t = 0, portes = R.ops.filter(function (o) { return o.porte && o.bas < 1; }).map(function (o) { return [o.t0 / 100, o.t1 / 100]; });
        portes.concat([[R.L, R.L]]).forEach(function (o) { if (o[0] - t > 0.1) boite(lt, R, RUBAN, t + 0.003, o[0] - 0.065, 0.062, 0.0815, 0.0005, 0.0138, 0.0008); t = o[1] + 0.065; });
      }
      R.ops.forEach(function (o) {
        var a = o.t0 / 100, b = o.t1 / 100, zb = o.bas / 100, zh = o.haut / 100;
        boite(lt, R, RUBAN, a - lr, a, zb > 0.01 ? zb - lr : 0.08, zh + lr, 0.0012, 0.0016);
        boite(lt, R, RUBAN, b, b + lr, zb > 0.01 ? zb - lr : 0.08, zh + lr, 0.0012, 0.0016);
        boite(lt, R, RUBAN, a - lr, b + lr, zh, Math.min(H - 0.001, zh + lr), 0.0013, 0.0017);
        if (zb > 0.01) boite(lt, R, RUBAN, a - lr, b + lr, zb - lr, zb, 0.0013, 0.0017);
      });
    }
    // Bâche au sol : une bande de 60 cm le long d'un mur, ou tout le sol.
    // La bâche dépliée sur tout le sol : une vraie surface, avec des plis en relief, des cloques et un bourrelet au pied des murs (audit n°9).
    function bacheFroissee(lt, poly, z) {
      var P = poly.map(function (q) { return P2(q[0], q[1]); }), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      P.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
      function dedans(x, y) { var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
      function proche(x, y) {   // le point du bord le plus proche, et sa distance
        var best = null, bd = 1e9;
        for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)), px = a[0] + dx * t, py = a[1] + dy * t, d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = [px, py]; } }
        return [best, bd];
      }
      var sd = 41; function hb() { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }
      var plis = [];
      for (var k = 0; k < 34; k++) {   // des plis longs (la bâche dépliée), dans deux directions surtout, et quelques cloques
        var lg = hb() < 0.75, an = lg ? (hb() < 0.5 ? 0.1 : 1.62) + (hb() - 0.5) * 0.4 : hb() * 6.3;
        plis.push({ x: x0 + hb() * (x1 - x0), y: y0 + hb() * (y1 - y0), c: Math.cos(an), s: Math.sin(an), h: lg ? 0.011 + hb() * 0.02 : 0.014 + hb() * 0.016, w: lg ? 0.02 + hb() * 0.035 : 0.06 + hb() * 0.07, L: lg ? 0.5 + hb() * 1.4 : 0.08 + hb() * 0.1 });
      }
      function hauteur(x, y, dbord) {
        var zz = 0;
        plis.forEach(function (p) { var dx = x - p.x, dy = y - p.y, u = dx * p.c + dy * p.s, v = -dx * p.s + dy * p.c; zz += p.h * Math.exp(-v * v / (p.w * p.w)) * Math.exp(-u * u / (p.L * p.L)); });
        zz += 0.03 * Math.exp(-dbord / 0.035) * (0.55 + 0.45 * Math.sin(x * 23 + y * 17));   // le bourrelet contre la plinthe
        return zz;
      }
      var pas = 0.03, nx = Math.ceil((x1 - x0) / pas), ny = Math.ceil((y1 - y0) / pas), V3 = [], uv = [], pos = [], idx = [];
      for (var j = 0; j <= ny; j++) for (var i = 0; i <= nx; i++) {
        var x = Math.min(x1, x0 + i * pas), y = Math.min(y1, y0 + j * pas), dIn = dedans(x, y), pr = proche(x, y);
        if (!dIn) { x = pr[0][0]; y = pr[0][1]; }
        var hz2 = hauteur(x, y, dIn ? pr[1] : 0);
        pos.push(x, y, z + hz2); uv.push(x / 1.3, y / 1.3); V3.push(dIn || pr[1] < pas * 1.5);
      }
      for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) {
        var p0 = j * (nx + 1) + i, p1 = p0 + 1, p2 = p0 + nx + 2, p3 = p0 + nx + 1;
        if (!(V3[p0] && V3[p1] && V3[p2] && V3[p3])) continue;
        idx.push(p0, p1, p2, p0, p2, p3);
      }
      var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      var nz = g.attributes.normal; for (var q = 0; q < nz.count; q++) if (nz.getZ(q) < 0) nz.setXYZ(q, -nz.getX(q), -nz.getY(q), -nz.getZ(q));
      var M = BACHE.clone(); M.side = T.DoubleSide; M.userData.uv = true; M.bumpScale = 1.2; M.roughness = 1; M.envMapIntensity = 1.35;
      (function () {   // la rugosité suit les plis : les crêtes tendues brillent, le plat reste satiné (audit n°10)
        var W = 512, H = Math.max(64, Math.round(512 * (y1 - y0) / Math.max(0.1, x1 - x0))), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
        var cx = cv.getContext("2d"), im = cx.createImageData(W, H), e = 0.01;
        for (var r = 0; r < H; r++) for (var c = 0; c < W; c++) {
          var x = x0 + (c + 0.5) / W * (x1 - x0), y = y1 - (r + 0.5) / H * (y1 - y0);
          var gx = (hauteur(x + e, y, 1) - hauteur(x - e, y, 1)) / (2 * e), gy = (hauteur(x, y + e, 1) - hauteur(x, y - e, 1)) / (2 * e), pente = Math.min(1, Math.hypot(gx, gy) * 2.2);
          var v = Math.round(255 * (0.5 - 0.42 * pente)), o = (r * W + c) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255;
        }
        cx.putImageData(im, 0, 0);
        var t = new T.CanvasTexture(cv); t.repeat.set(1.3 / (x1 - x0), 1.3 / (y1 - y0)); t.offset.set(-x0 / (x1 - x0), -y0 / (y1 - y0)); M.roughnessMap = t;
      })();
      lt.ajouter(g.toNonIndexed(), M);
      var MR = BACHE.clone(); MR.side = T.DoubleSide; MR.transparent = true; MR.opacity = 0.5; MR.depthWrite = false; MR.opacity = 0.62; MR.roughness = 0.14; MR.envMapIntensity = 1.4; MR.userData.uv = true;
      var MR2 = BACHE.clone(); MR2.roughness = 0.08; MR2.envMapIntensity = 1.6; MR2.color = new T.Color("#F2F2EE"); MR2.map = null;
      P.forEach(function (q, k) {   // dans chaque angle, le surplus replié sur lui-même : deux épaisseurs, moins transparentes (audit n°10)
        var a = P[(k + P.length - 1) % P.length], b = P[(k + 1) % P.length], la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]);
        if (la < 0.5 || lb < 0.5) return;
        var ua = [(a[0] - q[0]) / la, (a[1] - q[1]) / la], ub = [(b[0] - q[0]) / lb, (b[1] - q[1]) / lb], s1 = 0.45 + hb() * 0.3, s2 = 0.4 + hb() * 0.3;
        var A = [q[0] + ua[0] * 0.02 + ub[0] * 0.02, q[1] + ua[1] * 0.02 + ub[1] * 0.02], B = [q[0] + ua[0] * s1, q[1] + ua[1] * s1], C = [q[0] + ub[0] * s2, q[1] + ub[1] * s2];
        var gT = new T.BufferGeometry(), pp = [], uu = [], N2 = 8;
        function pt(i, j) {   // un point du triangle A-B-C, un peu bombé, qui retombe sur le pli B-C
          var a2 = i / N2, b2 = j / N2, x = A[0] + (B[0] - A[0]) * a2 + (C[0] - A[0]) * b2, y = A[1] + (B[1] - A[1]) * a2 + (C[1] - A[1]) * b2, w2 = 1 - a2 - b2;
          var zz = z + hauteur(x, y, 0.2) + 0.003 + 0.018 * Math.sin(Math.PI * Math.min(1, (a2 + b2))) * (0.6 + 0.4 * w2) + 0.008 * Math.sin(x * 31 + y * 23) * w2;
          pp.push(x, y, zz); uu.push(x / 1.3, y / 1.3);
        }
        for (var i = 0; i < N2; i++) for (var j = 0; j < N2 - i; j++) {
          pt(i, j); pt(i + 1, j); pt(i, j + 1);
          if (i + j < N2 - 1) { pt(i + 1, j); pt(i + 1, j + 1); pt(i, j + 1); }
        }
        gT.setAttribute("position", new T.Float32BufferAttribute(pp, 3)); gT.setAttribute("uv", new T.Float32BufferAttribute(uu, 2)); gT.computeVertexNormals();
        var nn = gT.attributes.normal; for (var q2 = 0; q2 < nn.count; q2++) if (nn.getZ(q2) < 0) nn.setXYZ(q2, -nn.getX(q2), -nn.getY(q2), -nn.getZ(q2));
        lt.ajouter(gT, MR);
        var dx = C[0] - B[0], dy = C[1] - B[1], lc = Math.hypot(dx, dy), gc = new T.CylinderGeometry(0.004, 0.004, lc * 0.96, 8, 1);   // l'arête du repli, roulée et brillante
        gc.rotateZ(Math.PI / 2); gc.rotateZ(Math.atan2(dy, dx)); gc.translate((B[0] + C[0]) / 2, (B[1] + C[1]) / 2, z + hauteur((B[0] + C[0]) / 2, (B[1] + C[1]) / 2, 0.2) + 0.006);
        lt.ajouter(gc, MR2);
      });
    }
    function bache(e0, e1, i) {
      var lt = lot("sol", e0, e1, PLAT);
      if (i == null) {
        bacheFroissee(lot("sol", e0, e1), Calepin.retrait(coins, 2), hz + 0.0015);
        ms.forEach(function (mu) {   // des bouts de ruban de masquage tiennent la bâche au pied des murs, tous les 80 cm environ (audit n°5)
          var L = Math.hypot(mu.b.x - mu.a.x, mu.b.y - mu.a.y), n = Math.max(1, Math.round(L / 80));
          for (var j = 0; j < n; j++) {
            var t = (j + 0.5) / n * L + ((j * 37) % 11 - 5);
            pavePlat(lt, RUBAN, [mu.a.x + mu.ux * t + mu.nx * 3.5, mu.a.y + mu.uy * t + mu.ny * 3.5], 0.05, 0.1, hz + 0.0022, 0.0004, Math.atan2(-mu.uy, mu.ux) + ((j * 13) % 7 - 3) * 0.03, 0.001);
          }
        });
        return;
      }
      var mu = ms[i], k = 60, e = 2;
      var pts = [[mu.a.x + mu.ux * e + mu.nx * e, mu.a.y + mu.uy * e + mu.ny * e], [mu.b.x - mu.ux * e + mu.nx * e, mu.b.y - mu.uy * e + mu.ny * e],
        [mu.b.x - mu.ux * e + mu.nx * k, mu.b.y - mu.uy * e + mu.ny * k], [mu.a.x + mu.ux * e + mu.nx * k, mu.a.y + mu.uy * e + mu.ny * k]];
      plaque(lt, BACHE, pts, hz + 0.0015 + (i % 4) * 0.0004, 0.0005);
    }
    // Couche de peinture sur un mur (au-dessus des plinthes), ses ouvertures réservées.
    function couche(i, mat, e0, e1, zi, bas, haut) {
      var R = repere(i), lt = lot("mur" + i, e0, e1, PLAT), z0 = aPlinthes ? 0.08 : 0;
      libres(R, 0, R.L, Math.max(z0, bas || 0), haut || H).forEach(function (q) { aplat(lt, R, mat, q[0], q[1], q[2], q[3], zi); });
    }
    // Rechampi : une bande de 6 cm au pinceau dans les angles, sous le plafond, sur les plinthes, autour des ouvertures.
    function rechampi(i, mat, e0, e1) {
      var R = repere(i), b = 0.06, z0 = aPlinthes ? 0.08 : 0, bandes = [[0, R.L, H - b, H], [0, R.L, z0, z0 + b], [0, b, z0, H], [R.L - b, R.L, z0, H]];
      R.ops.forEach(function (o) {
        var a = o.t0 / 100, c = o.t1 / 100, zb = o.bas / 100, zh = o.haut / 100;
        bandes.push([a - b, a, Math.max(z0, zb - b), zh + b], [c, c + b, Math.max(z0, zb - b), zh + b], [a - b, c + b, zh, zh + b]);
        if (zb > 0.01) bandes.push([a - b, c + b, zb - b, zb]);
      });
      var lt = lot("mur" + i, e0, e1, PLAT);
      bandes.forEach(function (q, k) {
        libres(R, Math.max(0, q[0]), Math.min(R.L, q[1]), Math.max(z0, q[2]), Math.min(H, q[3])).forEach(function (s) { aplat(lt, R, mat, s[0], s[1], s[2], s[3], 0.0009 + k * 0.00002); });
      });
    }

    var etapes = [], depart = 1, vueMurs = null, vues = null, ptsVue = null, coinPres = null, murPres = null, lePres = null;

    // --- le matériel posé au pied du mur (audit n°4 : « la scène est vide ») : pièces placées dans le repère du mur,
    // inclinées autour de l'axe du mur (rx, radians).
    function piece(lt, R, mat, g, cx, cy, czi, rx) {
      g = g.index ? g.toNonIndexed() : g;
      if (rx) g.rotateX(rx * R.dedans);
      g.translate(cx, cy, czi * R.dedans); lt.ajouter(g, mat, R.MM);
    }
    function cyl(r, l, axe, n) {   // un cylindre d'axe x, y (debout) ou z
      var g = new T.CylinderGeometry(r, r, l, n || 24);
      if (axe === "x") g.rotateZ(Math.PI / 2); else if (axe === "z") g.rotateX(Math.PI / 2);
      return g;
    }
    // Une place libre le long du mur (pas devant une porte ni une porte-fenêtre), de largeur w : t du début, ou null.
    function placeLibre(R, w) {
      for (var t = 0.25; t + w < R.L - 0.15; t += 0.05) {
        if (!R.ops.some(function (o) { return o.bas < 60 && o.t0 / 100 < t + w + 0.1 && o.t1 / 100 > t - 0.1; })) return t;
      }
      return null;
    }
    function tubeEntre(lt, mat, p0, p1, r, n) {   // un cylindre d'un point à l'autre (coordonnées de la scène, m)
      var a = new T.Vector3().fromArray(p0), b = new T.Vector3().fromArray(p1), dv = b.clone().sub(a), L = dv.length();
      var g = new T.CylinderGeometry(r, r, L, n || 12); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dv.normalize()));
      g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); lt.ajouter(g.toNonIndexed(), mat);
    }
    var OUTILS = null;
    function outils() {
      return OUTILS || (OUTILS = {
        alu: V.matiere("laque", "#C9CDD0", { cle: "escabeau" }), patin: V.matiere("plastique", "#262624", { cle: "patins" }),
        marche: V.matiere("laque", "#BFC3C6", { cle: "marches" }), bac: V.matiere("plastique", "#3A3F44", { cle: "bacpeinture" }),
        grille: V.matiere("acier", "#8E9294", { cle: "grille" }), manche: V.matiere("plastique", "#E3B23C", { cle: "manche" }),
        tige: V.matiere("acier", "#B3B6B8", { cle: "tige" }), pot: V.matiere("laque", "#DCDDDE", { cle: "pot" }),
        etiquette: V.matiere("plastique", "#F3F1EA", { cle: "etiquette" })
      });
    }
    // Escabeau alu 3 marches + plateau, posé face au mur à t (début), les marches côté pièce.
    function escabeau(lt, R, t) {
      var O = outils(), cx = t + 0.25, top = 1.22, zf = 0.98, zb = 0.4, zt = 0.66;
      var af = Math.atan2(zf - zt, top), lf = Math.hypot(zf - zt, top), ab = Math.atan2(zt - zb, top), lb = Math.hypot(zt - zb, top);
      [-0.2, 0.2].forEach(function (dx) {
        piece(lt, R, O.alu, A.pave(0.028, lf, 0.055, 0.004), cx + dx, top / 2, (zf + zt) / 2, -af);   // montants avant
        piece(lt, R, O.alu, A.pave(0.025, lb, 0.03, 0.006), cx + dx * 0.95, top / 2, (zb + zt) / 2, ab);   // pieds arrière
        piece(lt, R, O.patin, A.pave(0.034, 0.03, 0.065, 0.006), cx + dx, 0.015, zf - 0.005, -af);
        piece(lt, R, O.patin, A.pave(0.031, 0.03, 0.04, 0.006), cx + dx * 0.95, 0.015, zb + 0.003, ab);
      });
      [0.27, 0.52, 0.77].forEach(function (y) {   // les marches, à plat
        var z = zf - (zf - zt) * y / top;
        piece(lt, R, O.marche, A.pave(0.4, 0.022, 0.085, 0.003), cx, y, z - 0.012);
      });
      var zp = zf - (zf - zt) * 1.0 / top;
      piece(lt, R, O.marche, A.pave(0.4, 0.025, 0.26, 0.004), cx, 1.0, zp - 0.11);   // le plateau
      piece(lt, R, O.alu, A.pave(0.44, 0.03, 0.03, 0.008), cx, top, zt + 0.01);   // la barre du garde-corps
      piece(lt, R, O.patin, A.pave(0.44, 0.012, 0.035, 0.004), cx, top + 0.016, zt + 0.01);   // sa poignée
      [-0.19, 0.19].forEach(function (dx) { piece(lt, R, O.patin, A.pave(0.012, 0.012, zf - zb - 0.24, 0.003), cx + dx, 0.38, (zf + zb) / 2 - 0.02); });   // les sangles d'écartement
    }
    // Bac à peinture (avec sa grille), rouleau posé dessus, pot ouvert.
    function postePeinture(lt, R, t, peinture) {
      var O = outils(), x0 = t, z0 = 0.1, L = 0.27, P = 0.36, h = 0.075, e = 0.004;
      piece(lt, R, O.bac, A.pave(L, 0.004, P, 0.002), x0 + L / 2, 0.002, z0 + P / 2);   // le fond
      [[x0 + e / 2, x0 + L - e / 2]].forEach(function () {
        piece(lt, R, O.bac, A.pave(e, h, P, 0.0015), x0 + e / 2, h / 2, z0 + P / 2);
        piece(lt, R, O.bac, A.pave(e, h, P, 0.0015), x0 + L - e / 2, h / 2, z0 + P / 2);
        piece(lt, R, O.bac, A.pave(L, h, e, 0.0015), x0 + L / 2, h / 2, z0 + e / 2);
        piece(lt, R, O.bac, A.pave(L, h, e, 0.0015), x0 + L / 2, h / 2, z0 + P - e / 2);
      });
      piece(lt, R, O.bac, A.pave(L + 0.016, 0.004, P + 0.016, 0.002), x0 + L / 2, h, z0 + P / 2, 0);   // le rebord (dessiné plein, vu de haut il se confond)
      piece(lt, R, peinture, A.pave(L - 2 * e, 0.032, 0.15, 0.001), x0 + L / 2, 0.02, z0 + e + 0.075);   // le réservoir de peinture
      var ar = Math.atan2(h - 0.03, P - 0.16), lr = Math.hypot(h - 0.03, P - 0.16);
      piece(lt, R, O.bac, A.pave(L - 2 * e, 0.004, lr, 0.001), x0 + L / 2, 0.03 + (h - 0.03) / 2, z0 + 0.15 + (P - 0.15) / 2, -ar);   // la pente
      piece(lt, R, peinture, A.pave(L - 2 * e - 0.02, 0.0015, lr * 0.55, 0.0005), x0 + L / 2, 0.036 + (h - 0.03) * 0.27, z0 + 0.15 + (P - 0.15) * 0.27, -ar);   // la pente essorée
      for (var k = 0; k < 9; k++) piece(lt, R, O.grille, A.pave(L - 0.03, 0.003, 0.0025, 0), x0 + L / 2, 0.04 + (h - 0.03) * (0.12 + k * 0.1) + 0.003, z0 + 0.16 + (P - 0.16) * (0.12 + k * 0.1), -ar);
      // le rouleau de 180 mm, posé sur la grille ; son manche ressort du bac
      var yr = 0.04 + (h - 0.03) * 0.75 + 0.03, zr = z0 + 0.16 + (P - 0.16) * 0.75;
      piece(lt, R, peinture, cyl(0.024, 0.18, "x"), x0 + L / 2, yr, zr);
      piece(lt, R, O.tige, cyl(0.003, 0.03, "x", 8), x0 + L / 2 + 0.1, yr, zr);
      piece(lt, R, O.tige, cyl(0.003, 0.11, "z", 8), x0 + L / 2 + 0.115, yr + 0.005, zr + 0.055, -0.12);
      piece(lt, R, O.manche, cyl(0.013, 0.13, "z", 16), x0 + L / 2 + 0.115, yr + 0.02, zr + 0.17, -0.12);
      // le pot de 2,5 L, ouvert, son couvercle posé à côté
      var xp = x0 + L + 0.16, zp = z0 + 0.12;
      piece(lt, R, O.pot, cyl(0.085, 0.165, "y", 32), xp, 0.0825, zp);
      piece(lt, R, O.etiquette, cyl(0.0855, 0.1, "y", 32), xp, 0.075, zp);
      piece(lt, R, peinture, cyl(0.079, 0.004, "y", 32), xp, 0.15, zp);
      piece(lt, R, O.pot, cyl(0.088, 0.008, "y", 32), xp + 0.1, 0.004, zp + 0.16);
    }

    // Préparer : pot d'enduit ouvert, couteau à enduire posé dessus, cale à poncer.
    function postePrepa(lt, R, t) {
      var O = outils(), BLANC = V.matiere("plastique", "#F1F0EC", { cle: "potenduit" }), PATE = V.matiere("enduit", "#F6F5F0", { cle: "pateenduit" });
      var LAME = V.matiere("laque", "#C3C6C8", { cle: "lame" }), MANCHE = V.matiere("plastique", "#2E2E2C", { cle: "manchecouteau" });
      var LIEGE = V.matiere("mat", "#B79A72", { cle: "cale" }), ABRASIF = V.matiere("mat", "#A8432F", { cle: "abrasif" });
      var xp = t + 0.14, zp = 0.2;
      // le pot : seau plastique à bord roulé, bande d'étiquette générique, anse métal à poignée (audit n°8)
      var gpot = new T.CylinderGeometry(0.1, 0.092, 0.17, 40, 1, true); var MPOT = BLANC.clone(); MPOT.side = T.DoubleSide;
      piece(lt, R, MPOT, gpot, xp, 0.085, zp);
      piece(lt, R, BLANC, cyl(0.092, 0.004, "y", 32), xp, 0.002, zp);
      var rim = new T.TorusGeometry(0.1015, 0.004, 8, 48); rim.rotateX(Math.PI / 2); piece(lt, R, BLANC, rim, xp, 0.168, zp);
      [0.04, 0.13].forEach(function (y) { var nv = new T.TorusGeometry(0.0985 - (0.17 - y) * 0.047 + 0.0012, 0.0016, 6, 48); nv.rotateX(Math.PI / 2); piece(lt, R, BLANC, nv, xp, y, zp); });
      var cet = document.createElement("canvas"); cet.width = 512; cet.height = 64; var xet = cet.getContext("2d");
      xet.fillStyle = "#2F5E8C"; xet.fillRect(0, 0, 512, 64); xet.fillStyle = "#F2F0EA"; xet.fillRect(0, 44, 512, 6);
      for (var ke = 0; ke < 3; ke++) { xet.fillRect(40 + ke * 170, 14, 70, 12); xet.fillRect(40 + ke * 170, 30, 46, 6); xet.fillStyle = "#E7B23A"; xet.fillRect(120 + ke * 170, 12, 22, 22); xet.fillStyle = "#F2F0EA"; }
      var tet = new T.CanvasTexture(cet); tet.colorSpace = T.SRGBColorSpace; var ETI = new T.MeshStandardMaterial({ map: tet, roughness: 0.6, metalness: 0 }); ETI.userData.uv = true;
      piece(lt, R, ETI, new T.CylinderGeometry(0.0985, 0.0955, 0.065, 40, 1, true), xp, 0.09, zp);
      var anse = new T.TorusGeometry(0.104, 0.0022, 6, 40, Math.PI); anse.rotateZ(Math.PI); anse.rotateY(0.5); piece(lt, R, V.matiere("acier", "#A4A8AA", { cle: "ansepot" }), anse, xp, 0.15, zp);
      // la pâte : une surface creusée par le couteau, des bourrelets ; des restes sur le bord
      var gpa = new T.CircleGeometry(0.094, 48); var ppa = gpa.attributes.position;
      for (var iv = 0; iv < ppa.count; iv++) { var vx = ppa.getX(iv), vy = ppa.getY(iv), rv = Math.hypot(vx, vy); ppa.setZ(iv, 0.006 * Math.sin(vx * 60 + vy * 25) * Math.min(1, rv / 0.03) * (1 - Math.pow(rv / 0.094, 4)) - 0.008 * Math.exp(-Math.pow((vx + 0.02) / 0.03, 2))); }
      gpa.computeVertexNormals(); gpa.rotateX(-Math.PI / 2); piece(lt, R, PATE, gpa, xp, 0.145, zp);
      [[0.6, 0.012], [2.1, 0.009], [4.0, 0.011]].forEach(function (b) { var gr = new T.SphereGeometry(b[1], 10, 6); gr.scale(1.6, 0.5, 1); piece(lt, R, PATE, gr, xp + Math.cos(b[0]) * 0.1, 0.171, zp + Math.sin(b[0]) * 0.1); });
      piece(lt, R, BLANC, cyl(0.104, 0.012, "y", 32), xp + 0.16, 0.006, zp + 0.12);   // le couvercle
      var gcv = new T.TorusGeometry(0.104, 0.005, 8, 40); gcv.rotateX(Math.PI / 2); piece(lt, R, BLANC, gcv, xp + 0.16, 0.012, zp + 0.12);
      // le couteau à enduire : lame inox trapézoïdale, virole, manche bi-matière
      var sh = new T.Shape(); sh.moveTo(-0.05, -0.045); sh.lineTo(0.05, -0.04); sh.lineTo(0.05, 0.04); sh.lineTo(-0.05, 0.045); sh.lineTo(-0.05, -0.045);
      var gl2 = new T.ExtrudeGeometry(sh, { depth: 0.0008, bevelEnabled: false }); gl2.rotateX(-Math.PI / 2); piece(lt, R, LAME, gl2, xp - 0.02, 0.172, zp, 0);
      piece(lt, R, LAME, A.pave(0.02, 0.008, 0.026, 0.002), xp + 0.038, 0.176, zp, 0);   // la virole
      var gm2 = new T.CylinderGeometry(0.011, 0.0135, 0.1, 16); gm2.rotateZ(Math.PI / 2); gm2.scale(1, 0.75, 1); piece(lt, R, MANCHE, gm2, xp + 0.098, 0.18, zp, 0);
      var gb2 = new T.SphereGeometry(0.0135, 12, 8); gb2.scale(0.6, 0.75, 1); piece(lt, R, MANCHE, gb2, xp + 0.148, 0.18, zp, 0);
      piece(lt, R, PATE, A.pave(0.04, 0.003, 0.034, 0.0015), xp - 0.048, 0.1745, zp + 0.008, 0);   // un reste d'enduit sur la lame
      piece(lt, R, LIEGE, A.pave(0.21, 0.035, 0.105, 0.004), t + 0.42, 0.0175 + 0.004, 0.16);   // la cale à poncer et son abrasif
      piece(lt, R, ABRASIF, A.pave(0.212, 0.004, 0.107, 0.001), t + 0.42, 0.002, 0.16);
    }

    // Une tache d'enduit aux bords irréguliers (découpée par une image : plusieurs disques mêlés), blanche ou poncée.
    var TACHES = {};
    function tache(cle, couleur) {
      if (TACHES[cle + couleur]) return TACHES[cle + couleur];
      var c = document.createElement("canvas"); c.width = c.height = 128; var x = c.getContext("2d"), s = 3 + cle.length * 7;
      function h() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
      x.fillStyle = "#000"; x.fillRect(0, 0, 128, 128); x.fillStyle = "#fff";
      for (var k = 0; k < 9; k++) { x.beginPath(); x.ellipse(40 + h() * 48, 40 + h() * 48, 14 + h() * 22, 10 + h() * 18, h() * 3, 0, 6.2832); x.fill(); }
      // bords estompés (l'enduit s'amincit sous le couteau) et passes de couteau dans un sens (audit n°9)
      var c2 = document.createElement("canvas"); c2.width = c2.height = 128; var x2 = c2.getContext("2d");
      x2.fillStyle = "#000"; x2.fillRect(0, 0, 128, 128); x2.filter = cle === "halo" ? "blur(5px)" : "blur(1.6px)"; x2.drawImage(c, 0, 0); x2.filter = "none";
      if (cle !== "halo") {
        var an = h() * 0.6 - 0.3; x2.globalCompositeOperation = "multiply";
        x2.filter = "blur(1.5px)"; for (var k2 = 0; k2 < 9; k2++) { var o = -20 + k2 * 18 + h() * 10; var gv = 205 + h() * 40 | 0; x2.strokeStyle = "rgb(" + gv + "," + gv + "," + gv + ")"; x2.lineWidth = 3 + h() * 6; x2.beginPath(); x2.moveTo(-10, o); x2.lineTo(140, o + Math.tan(an) * 150); x2.stroke(); }
        x2.globalCompositeOperation = "source-over"; x2.filter = "none";
      }
      var t = new T.CanvasTexture(c2);
      var m = new T.MeshStandardMaterial({ color: couleur, roughness: 0.95, metalness: 0, alphaMap: t, bumpMap: t, bumpScale: cle === "halo" ? 0.4 : 1.6, transparent: cle !== "halo", alphaTest: cle === "halo" ? 0.4 : 0.03, depthWrite: cle === "halo" });   // le halo, opaque, passe avant l'enduit
      m.userData.uv = true;
      return (TACHES[cle + couleur] = m);
    }
    function reprise(lt, R, x, y, w, hh) {   // halo poncé, puis l'enduit
      var uv = function (a, b) { return function (u, v) { return [(u - a[0]) / (a[1] - a[0]), (v - b[0]) / (b[1] - b[0])]; }; };
      aplat(lt, R, tache("halo", "#F2F1EC"), x - 0.04, x + w + 0.04, y - 0.035, y + hh + 0.035, 0.0002, uv([x - 0.04, x + w + 0.04], [y - 0.035, y + hh + 0.035]));
      aplat(lt, R, tache("enduit" + (Math.round(w * 100) % 3), ["#FBFAF6", "#F3F1EA", "#EDEBE3"][Math.round(hh * 100) % 3]), x, x + w, y, y + hh, 0.0004, uv([x, x + w], [y, y + hh]));
    }

    // Rebouchages d'enduit poncés (et deux trous de cheville pas encore rebouchés) : ce que la préparation fait sur un mur.
    function rebouchages(i, e0, e1) {
      var R = repere(i), lt = lot("mur" + i, e0, e1, PLAT), s = 7 + i * 13, ENDUIT = V.matiere("enduit", "#FBFAF6", { cle: "rebouche" }), HALO = V.matiere("mur", "#F3F2ED", { cle: "ponce" });
      var TROU = V.matiere("mat", "#6B6760", { cle: "troucheville" });
      function h() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
      for (var k = 0; k < Math.round(R.L * 2.2); k++) {
        var x = 0.2 + h() * (R.L - 0.4), y = 0.4 + h() * 1.7, w = 0.04 + h() * 0.1, hh = 0.03 + h() * 0.07;
        if (R.ops.some(function (o) { return x + w > o.t0 / 100 - 0.05 && x < o.t1 / 100 + 0.05 && y + hh > o.bas / 100 - 0.05 && y < o.haut / 100 + 0.05; })) continue;
        if (k % 5 === 4) boite(lt, R, TROU, x, x + 0.007, y, y + 0.007, 0, 0.0003);
        else reprise(lt, R, x, y, w, hh);
      }
    }

    // ============================================================ peinture des murs, préparation
    if (slug === "peindre-mur" || slug === "preparer-mur") {
      var neuve = slug === "peindre-mur" ? "#B7C4B0" : "#F5F4F0";
      var M1 = V.matiere("mur", slug === "peindre-mur" ? "#C9D1C1" : "#F1F0EC", { cle: "couche1" }), M2 = V.matiere("mur", neuve, { cle: "couche2" });
      if (slug === "peindre-mur") bache(1, 4);   // tout le sol protégé (contre-audit)
      d.murs.forEach(function (i) {
        if (slug !== "peindre-mur") bache(1, 3, i); ruban(i, 1, 3);
        rechampi(i, M2, 2, 2);
        if (slug === "peindre-mur") { couche(i, M1, 3, 3, 0.0005); couche(i, M2, 4, 9, 0.0005); }
        else couche(i, M2, 3, 9, 0.0005);
      });
      var nvx = 0, nvy = 0; d.murs.forEach(function (i) { var R = repere(i); nvx += R.ni[0] * R.L; nvy += R.ni[1] * R.L; });
      var avx = Math.cos(Math.atan2(nvy, nvx) + 0.45), avy = Math.sin(Math.atan2(nvy, nvx) + 0.45);   // le mur du fond de la vue de départ
      var m0 = d.murs.slice().sort(function (a, b) { var A1 = repere(a), B1 = repere(b); return (A1.ni[0] * avx + A1.ni[1] * avy) - (B1.ni[0] * avx + B1.ni[1] * avy); })[0], R0 = repere(m0), tp = placeLibre(R0, 1.1), PEINT = V.matiere("mur", slug === "peindre-mur" ? neuve : "#F5F4F0", { cle: "peintureoutils" });
      if (tp != null) {
        escabeau(lot("sol", 1, 9), R0, tp + 0.58);
        if (slug === "peindre-mur") postePeinture(lot("sol", 1, 9), R0, tp, PEINT);
        else {
          // un pan de mur sans fenêtre ni porte, de préférence un autre mur que celui du matériel (l'escabeau masquerait)
          var Rm = null, tm = null;
          d.murs.slice().sort(function (a, b) { return (a === m0) - (b === m0); }).forEach(function (i) {
            if (Rm) return; var R = repere(i);
            for (var ts = 0.6; ts < R.L - 0.6; ts += 0.05) if (!R.ops.some(function (o) { return o.t0 / 100 < ts + 0.6 && o.t1 / 100 > ts - 0.6; })) { Rm = R; tm = ts + Math.min(0.4, (R.L - 1.2 - ts) / 2); murPres = { R: R, t: tm, i: i }; return; }
          });
          if (!murPres) murPres = { R: R0, t: R0.L / 2, i: m0 };
          var R1 = murPres.R, lp = lot("mur" + murPres.i, 1, 2, PLAT), tt = murPres.t, EN = V.matiere("enduit", "#FBFAF6", { cle: "rebouche" }), HA = V.matiere("mur", "#F3F2ED", { cle: "ponce" }), TR = V.matiere("mat", "#6B6760", { cle: "troucheville" });
          postePrepa(lot("sol", 1, 9), R1, tt - 0.45);   // le matériel au pied de ce mur, dans le cadre
          [[tt - 0.38, 0.62, 0.11, 0.08], [tt + 0.18, 0.5, 0.16, 0.1], [tt - 0.05, 0.36, 0.07, 0.05], [tt + 0.42, 0.7, 0.05, 0.04], [tt - 0.6, 0.42, 0.2, 0.06]].forEach(function (q) { reprise(lp, R1, q[0], q[1], q[2], q[3]); });
          [[tt - 0.12, 0.62], [tt + 0.3, 0.6]].forEach(function (q) { reprise(lp, R1, q[0] + 0.004, q[1] + 0.004, 0.012, 0.012); boite(lp, R1, TR, q[0], q[0] + 0.009, q[1], q[1] + 0.009, 0, 0.0006); });   // le trou et l'éclat de plâtre autour
        }
      }
      if (slug === "preparer-mur") d.murs.forEach(function (i) { rebouchages(i, 1, 2); });
      etapes = slug === "peindre-mur" ? [[1, "S'installer"], [2, "Dégager les angles"], [3, "1re couche"], [4, "2e couche"]]
        : [[1, "Protéger"], [2, "Dégager les angles"], [3, "Sous-couche"]];
      depart = 2; vueMurs = d.murs;
    }

    // ============================================================ plafond
    if (slug === "peindre-plafond") {
      var C1 = V.matiere("plafond", "#ECE9E2", { cle: "plafond1" }), C2 = V.matiere("plafond", "#FBFBF8", { cle: "plafond2" });
      C2.roughness = 0.62; C2.envMapIntensity = 0.5;   // la peinture fraîche luit un peu : on la distingue du support sec (audit n°4)
      bache(1, 3);
      ms.forEach(function (mu) { var R = repere(mu.i); boite(lot("mur" + mu.i, 1, 3, PLAT), R, RUBAN, 0, R.L, H - 0.025, H - 0.0005, 0.0012, 0.0016); });
      var tour = Calepin.retrait(coins, 12), sj = 13, irr = [];   // une bande de 10 à 14 cm : on la voit d'en bas (audit n°10)
      function hj() { sj = (sj * 16807) % 2147483647; return (sj - 1) / 2147483646; }
      tour.forEach(function (q, k) {   // le bord intérieur de la bande au pinceau : irrégulier, à 1 ou 2 cm près
        var q2 = tour[(k + 1) % tour.length], L = Math.hypot(q2[0] - q[0], q2[1] - q[1]), n = Math.max(2, Math.round(L / 6));
        var nx = -(q2[1] - q[1]) / L, ny = (q2[0] - q[0]) / L;
        n = Math.max(4, Math.round(L / 2.5));   // des festons de pinceau tous les 2 à 3 cm, et des coups plus longs
        for (var j = 0; j < n; j++) { var t = j / n, o = 1.2 * Math.sin(j * 0.45 + k) + 0.8 * Math.sin(j * 1.7 + k * 3) + (hj() - 0.5) * 0.8 + (hj() < 0.12 ? -1.2 - hj() * 2 : 0); irr.push([q[0] + (q2[0] - q[0]) * t + nx * o, q[1] + (q2[1] - q[1]) * t + ny * o]); }
      });
      var MOUILLE = C2.clone(); MOUILLE.color = new T.Color("#FFFFFF"); MOUILLE.roughness = 0.16; MOUILLE.envMapIntensity = 1.45; MOUILLE.map = null; MOUILLE.bumpMap = null;   // la bande encore humide : satinée, elle accroche la lumière (audit n°9)
      plaque(lot("plafond", 2, 2, PLAT), MOUILLE, coins, hz + H - 0.0016, 0.0004, [irr]);
      (function () {   // le bourrelet de la reprise : un fin cordon plus épais au bord de la bande fraîche, qui accroche la lumière
        var BR = MOUILLE.clone(); BR.roughness = 0.1; BR.color = new T.Color("#FFFFFF");
        for (var i = 0; i < irr.length; i++) { var a = P2(irr[i][0], irr[i][1]), b = P2(irr[(i + 1) % irr.length][0], irr[(i + 1) % irr.length][1]); tubeEntre(lot("plafond", 2, 2, PLAT), BR, [a[0], a[1], hz + H - 0.0018], [b[0], b[1], hz + H - 0.0018], 0.0011, 5); }
      })();
      // le rouleau sur perche, appuyé dans l'angle que l'on regarde
      var cxp = 0, cyp = 0; coins.forEach(function (q) { var m = P2(q[0], q[1]); cxp += m[0] / coins.length; cyp += m[1] / coins.length; });
      var dvx = Math.cos(-2.2 + Math.PI), dvy = Math.sin(-2.2 + Math.PI), cb = null, sb = -1e9;
      coins.forEach(function (q) { var m = P2(q[0], q[1]), sc = (m[0] - cxp) * dvx + (m[1] - cyp) * dvy; if (sc > sb) { sb = sc; cb = m; } });
      var wx3 = cxp - cb[0], wy3 = cyp - cb[1], wl3 = Math.hypot(wx3, wy3); wx3 /= wl3; wy3 /= wl3;
      var bas = [cb[0] + wx3 * 2.1 + wy3 * 0.45, cb[1] + wy3 * 2.1 - wx3 * 0.45, hz + 0.01], haut = [cb[0] + wx3 * 1.65 + wy3 * 0.3, cb[1] + wy3 * 1.65 - wx3 * 0.3, hz + H - 0.11];
      var PERCHE = V.matiere("laque", "#C9CDD0", { cle: "perche" }), MANCH = V.matiere("plastique", "#2B2B29", { cle: "manche2" }), MAN = V.matiere("boucle", "#FCFCFA", { cle: "manchonplafond" }), EMB = V.matiere("plastique", "#D9D6CE", { cle: "emboutrouleau" });
      tubeEntre(lot("sol", 2, 4), PERCHE, bas, haut, 0.013);
      tubeEntre(lot("sol", 2, 4), MANCH, bas, [bas[0] + (haut[0] - bas[0]) * 0.12, bas[1] + (haut[1] - bas[1]) * 0.12, bas[2] + (haut[2] - bas[2]) * 0.12], 0.016);
      var px3 = -wy3, py3 = wx3;   // l'axe du manchon : en travers de la diagonale
      var zr = haut[2] + 0.075, pr = function (o, dz) { return [haut[0] + px3 * o, haut[1] + py3 * o, (dz == null ? zr : haut[2] + dz)]; };
      (function () {   // manchon de 180 mm, poils de 12 mm : surface fibreuse irrégulière, bords arrondis (audit n°8)
        var gmn = new T.CylinderGeometry(0.032, 0.032, 0.172, 56, 24, false), pm = gmn.attributes.position, sd = 13;
        function hm() { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }
        var bruit = []; for (var kb = 0; kb < 57 * 25; kb++) bruit.push(hm());
        for (var iv = 0; iv < pm.count; iv++) {
          var x = pm.getX(iv), y = pm.getY(iv), z = pm.getZ(iv), rv = Math.hypot(x, z); if (rv < 0.02) continue;
          var av = Math.atan2(z, x), iu = Math.round((av + Math.PI) / (2 * Math.PI) * 56) % 56, jv = Math.round((y + 0.086) / 0.172 * 24);
          var fr = (0.0305 + 0.0028 * bruit[jv * 57 + iu] + 0.0008 * Math.sin(av * 9 + y * 80)) / rv, bord = Math.min(1, (0.086 - Math.abs(y)) / 0.008);
          fr *= 0.82 + 0.18 * Math.sqrt(Math.max(0, bord));
          pm.setX(iv, x * fr); pm.setZ(iv, z * fr);
        }
        gmn.computeVertexNormals();
        MAN.roughness = 0.55; MAN.envMapIntensity = 0.9;   // chargé de peinture fraîche : plus blanc, un peu luisant
        var a0 = new T.Vector3().fromArray(pr(-0.086)), a1 = new T.Vector3().fromArray(pr(0.086)), dir = a1.clone().sub(a0);
        gmn.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize()));
        var mid = a0.clone().add(a1).multiplyScalar(0.5); gmn.translate(mid.x, mid.y, mid.z);
        lot("sol", 2, 4).ajouter(gmn.toNonIndexed(), MAN);
      })();
      tubeEntre(lot("sol", 2, 4), EMB, pr(-0.093), pr(-0.089), 0.024, 20); tubeEntre(lot("sol", 2, 4), EMB, pr(0.089), pr(0.093), 0.024, 20);
      tubeEntre(lot("sol", 2, 4), MANCH, haut, pr(0, 0.035), 0.012);     // la poignée vissée au bout de la perche
      var FIL = V.matiere("inox", "#C8CCD0", { cle: "monturerouleau" });   // la monture en fil d'acier zingué, coudée, qui passe SOUS le manchon (avant elle le traversait, audit n°10)
      tubeEntre(lot("sol", 2, 4), FIL, pr(0, 0.035), pr(0.02, 0.03), 0.0032);
      tubeEntre(lot("sol", 2, 4), FIL, pr(0.02, 0.03), pr(0.118, 0.03), 0.0032);
      tubeEntre(lot("sol", 2, 4), FIL, pr(0.118, 0.03), pr(0.118), 0.0032);
      tubeEntre(lot("sol", 2, 4), FIL, pr(0.118), pr(0.093), 0.0032);
      tubeEntre(lot("sol", 2, 4), FIL, pr(-0.093), pr(-0.1), 0.0032); tubeEntre(lot("sol", 2, 4), EMB, pr(-0.1), pr(-0.104), 0.006, 12);   // l'axe qui ressort, et son embout
      plaque(lot("plafond", 3, 3, PLAT), C1, coins, hz + H - 0.0016, 0.0004);
      plaque(lot("plafond", 4, 9, PLAT), C2, coins, hz + H - 0.0016, 0.0004);
      etapes = [[1, "Protéger"], [2, "Dégager le tour"], [3, "Rouler"], [4, "2e couche"]];
      depart = 2;
    }

    // ============================================================ papier peint
    if (slug === "papier-peint" && pose.parMur) {
      var tex = papier(), MP = new T.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0, envMapIntensity: 0.3 });
      MP.userData.uv = true;
      // la fibre de l'intissé : un grain fin en relief, répété tous les 13 cm (audit n°5)
      var cf = document.createElement("canvas"); cf.width = cf.height = 256; var xf = cf.getContext("2d"), sf = 3;
      function hf() { sf = (sf * 16807) % 2147483647; return (sf - 1) / 2147483646; }
      xf.fillStyle = "#808080"; xf.fillRect(0, 0, 256, 256);
      for (var kf = 0; kf < 900; kf++) { var v8 = Math.round(100 + hf() * 60); xf.strokeStyle = "rgba(" + v8 + "," + v8 + "," + v8 + ",0.5)"; xf.lineWidth = 0.6 + hf(); xf.beginPath(); var fx = hf() * 256, fy = hf() * 256, fa = hf() * 6.3, fl = 3 + hf() * 9; xf.moveTo(fx, fy); xf.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl); xf.stroke(); }
      var tf = new T.CanvasTexture(cf); tf.wrapS = tf.wrapT = T.RepeatWrapping; tf.repeat.set(4, 4);
      MP.bumpMap = tf; MP.bumpScale = 2.5;
      var MP2 = MP.clone(); MP2.color = new T.Color("#F8F6F2"); MP2.userData.uv = true;
      var moitie = Math.ceil(pose.n / 2), z0 = aPlinthes ? 0.08 : 0;
      pose.parMur.forEach(function (pm) {
        var R = repere(pm.i), g = groupe("mur" + pm.i), ap = pm.aplomb / 100;
        if (ap > 0 && ap < R.L) boite(lot("mur" + pm.i, 1, 1, PLAT), R, CRAYON, ap - 0.0008, ap + 0.0008, z0 + 0.02, H - 0.02, 0.0002, 0.0004);
        pm.les.forEach(function (le) {
          var a = le.t0 / 100, b = le.t1 / 100, e0 = le.n <= moitie ? 2 : 3;
          if (le.n === moitie && b < R.L - 0.3) {
            lePres = { R: R, t: b };   // le bord du dernier lé posé : la vue rapprochée
            boite(lot("mur" + pm.i, 2, 2, PLAT), R, V.matiere("mat", "#C2BCB1", { cle: "bordle" }), b - 0.0004, b + 0.0016, z0, H, 0.0002, 0.0005);   // l'épaisseur du papier : une ombre fine le long du bord libre
          }
          // le lé, coupé autour des ouvertures ; un fil de 0,4 mm entre deux lés bord à bord
          var enCours = le.n === moitie && b < R.L - 0.3, hC = 0.55;   // le lé qu'on maroufle : son pied pas encore plaqué (audit n°8)
          libres(R, Math.max(0, a) + 0.0004, Math.min(R.L, b) - 0.0004, z0, H).forEach(function (q) {
            var uvf = function (x, y) { return [(x - a) / 0.53, y / 0.53]; };
            if (!enCours) { aplat(lot("mur" + pm.i, e0, 9, PLAT), R, le.n % 2 ? MP : MP2, q[0], q[1], q[2], q[3], 0.0006, uvf); return; }
            aplat(lot("mur" + pm.i, 3, 9, PLAT), R, le.n % 2 ? MP : MP2, q[0], q[1], q[2], q[3], 0.0006, uvf);
            if (q[3] <= z0 + hC + 0.01) return;
            aplat(lot("mur" + pm.i, 2, 2, PLAT), R, le.n % 2 ? MP : MP2, q[0], q[1], Math.max(q[2], z0 + hC), q[3], 0.0006, uvf);
            if (q[2] > z0 + 0.01) return;
            var nu = 10, nv = 16, pos = [], uv = [], idx = [];
            for (var jv = 0; jv <= nv; jv++) for (var iu = 0; iu <= nu; iu++) {
              var x = q[0] + (q[1] - q[0]) * iu / nu, v = jv / nv, w = 1 - v, tw = (x - q[0]) / (q[1] - q[0]);
              var dep = 0.0006 + (0.03 + 0.24 * Math.pow(tw, 1.4)) * Math.pow(w, 1.7), y = z0 + hC * (1 - w * (0.9 - 0.12 * tw));   // il s'écarte du mur en bas, plus au coin libre
              pos.push(x, y, dep * R.dedans); var t2 = uvf(x, y); uv.push(t2[0], t2[1]);
            }
            for (var jv = 0; jv < nv; jv++) for (var iu = 0; iu < nu; iu++) { var p0 = jv * (nu + 1) + iu; idx.push(p0, p0 + 1, p0 + nu + 2, p0, p0 + nu + 2, p0 + nu + 1); }
            var gC = new T.BufferGeometry(); gC.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gC.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); gC.setIndex(idx); gC.computeVertexNormals();
            var MC = (le.n % 2 ? MP : MP2).clone(); MC.side = T.FrontSide; MC.userData.uv = true;
            var MB = new T.MeshStandardMaterial({ color: "#EFECE4", roughness: 0.95, metalness: 0, bumpMap: tf, bumpScale: 3, side: T.BackSide }); MB.userData.uv = true;   // l'envers de l'intissé, blanc et fibreux (audit n°9)
            lot("mur" + pm.i, 2, 2).ajouter(gC.toNonIndexed(), MC, R.MM); lot("mur" + pm.i, 2, 2).ajouter(gC.clone().toNonIndexed(), MB, R.MM);
          });
          // son numéro, en haut du lé
          var c = (Math.max(0, a) + Math.min(R.L, b)) / 2, s = 0.13;
          if (Math.min(R.L, b) - Math.max(0, a) < 0.1) return;
          var gl = new A.Lot();
          aplat(gl, R, null, c - s / 2, c + s / 2, H - 0.2, H - 0.2 + s, 0.0012, function (x, y) { return [(x - c + s / 2) / s, (y - H + 0.2) / s]; });
          var geo = gl.parts.get(null)[0], m = V.maille(geo, pastille(le.n), { ombre: false, etape: e0, fin: 9 });
          g.add(m);
        });
      });
      // le poste du tapissier, au pied du mur du fond : rouleaux, seau de colle et sa brosse, brosse à maroufler
      var nvx2 = 0, nvy2 = 0; d.murs.forEach(function (i) { var R = repere(i); nvx2 += R.ni[0] * R.L; nvy2 += R.ni[1] * R.L; });
      var av2 = Math.atan2(nvy2, nvx2) + 0.45, mf = d.murs.slice().sort(function (a, b) { var A1 = repere(a), B1 = repere(b); return (A1.ni[0] * Math.cos(av2) + A1.ni[1] * Math.sin(av2)) - (B1.ni[0] * Math.cos(av2) + B1.ni[1] * Math.sin(av2)); })[0];
      var Rf = repere(mf), tf = placeLibre(Rf, 1.0);
      if (tf != null) {
        var lt2 = lot("sol", 1, 2), RL = new T.MeshStandardMaterial({ map: papier(), roughness: 0.88, metalness: 0 }); RL.userData.uv = true;
        var COLLE = V.matiere("enduit", "#EDEBE4", { cle: "colle" }), SEAUc = V.matiere("plastique", "#E9E7E1", { cle: "seaucolle" });
        var BOISb = V.matiere("chene", "#C69C6A", { cle: "brosse" }), POILS = V.matiere("mat", "#3B3631", { cle: "poils" });
        piece(lt2, Rf, RL, cyl(0.05, 0.53, "x", 32), tf + 0.3, 0.05, 0.35);   // deux rouleaux couchés
        piece(lt2, Rf, RL, cyl(0.05, 0.53, "x", 32), tf + 0.32, 0.05, 0.46);
        piece(lt2, Rf, V.matiere("plastique", "#F3F1EA", { cle: "bout" }), cyl(0.051, 0.002, "x", 32), tf + 0.035, 0.05, 0.35);
        piece(lt2, Rf, SEAUc, cyl(0.13, 0.24, "y", 32), tf + 0.8, 0.12, 0.25);   // le seau de colle
        piece(lt2, Rf, COLLE, cyl(0.122, 0.004, "y", 32), tf + 0.8, 0.2, 0.25);
        piece(lt2, Rf, BOISb, A.pave(0.04, 0.2, 0.03, 0.006), tf + 0.8, 0.3, 0.25, 0.25);   // la brosse à encoller, dans le seau
        piece(lt2, Rf, BOISb, A.pave(0.28, 0.025, 0.05, 0.006), tf + 1.0, 0.03, 0.6);   // la brosse à maroufler
        piece(lt2, Rf, POILS, A.pave(0.27, 0.018, 0.045, 0.003), tf + 1.0, 0.009, 0.6);
      }
      etapes = [[1, "Tracer l'aplomb"], [2, "Premiers lés"], [3, "Tous les lés"]];
      depart = 2; vueMurs = d.murs;
    }

    // ============================================================ plinthes (guide des plinthes, fin du parquet)
    function plinthes(e0, e1, zSol, joints) {
      if (!pose.plinthes && !P.plinthes) return;
      var pl = slug === "poser-plinthes" ? pose : P.plinthes(p), h = pl.plinthe.haut / 100, ep = pl.plinthe.ep, BL = V.matiere("laque", "#F1EFEA", { cle: "plinthe" });
      var MAS = V.matiere("plastique", "#FBFAF7", { cle: "mastic" }), lt = lot("sol", e0, e1), lm = lot("sol", joints || 99, e1, PLAT);
      pl.morceaux.forEach(function (m) {
        var mu = ms[m.mur], j = 0.03;   // 0,3 mm de chaque bout : le trait de la coupe se voit
        var q = m.pied.map(function (s, k) { var sg = k === 0 || k === 3 ? 1 : -1; return [s.x + mu.ux * j * sg, s.y + mu.uy * j * sg]; });
        plaque(lt, BL, q, hz + zSol, h);
        if (joints) plaque(lm, MAS, [q[0], q[1], [q[1][0] + mu.nx * 0.3, q[1][1] + mu.ny * 0.3], [q[0][0] + mu.nx * 0.3, q[0][1] + mu.ny * 0.3]], hz + zSol + h, 0.002);
      });
    }
    if (slug === "poser-plinthes" && pose.morceaux) {
      plinthes(2, 9, 0.001, 3);
      // au coin regardé de près, pendant la pose : une longueur en attente et la boîte à onglets
      var vz2 = info.vue(), qx = Math.cos(vz2.az || 0), qy = -Math.sin(vz2.az || 0), mx = 0, my = 0, bc = null, bsc = 1e9;
      coins.forEach(function (q) { mx += q[0] / coins.length; my += q[1] / coins.length; });
      coins.forEach(function (q) { var sc = (q[0] - mx) * qx + (q[1] - my) * qy; if (sc < bsc) { bsc = sc; bc = q; } });
      coinPres = bc;
      var ux2 = mx - bc[0], uy2 = my - bc[1], ul = Math.hypot(ux2, uy2) || 1; ux2 /= ul; uy2 /= ul;
      var ici2 = function (av, lat) { return [bc[0] + ux2 * av - uy2 * lat, bc[1] + uy2 * av + ux2 * lat]; }, aw2 = Math.atan2(-uy2, ux2);
      var BLp = V.matiere("laque", "#F1EFEA", { cle: "plinthe" }), BOITE = V.matiere("plastique", "#9E3B2A", { cle: "boiteonglet" });
      // le long des deux murs du coin : la longueur en attente contre l'un, la boîte à onglets près de l'autre
      var ib = coins.indexOf(bc), cA = coins[(ib + 1) % coins.length], cB = coins[(ib + coins.length - 1) % coins.length];
      var dA = [cA[0] - bc[0], cA[1] - bc[1]], dB = [cB[0] - bc[0], cB[1] - bc[1]], lA = Math.hypot(dA[0], dA[1]), lB = Math.hypot(dB[0], dB[1]);
      dA = [dA[0] / lA, dA[1] / lA]; dB = [dB[0] / lB, dB[1] / lB];
      var en = function (a, b) { return [bc[0] + dA[0] * a + dB[0] * b, bc[1] + dA[1] * a + dB[1] * b]; };
      plaque(lot("sol", 2, 2), BLp, [en(32, 8), en(150, 8), en(150, 15), en(25, 15)], hz + 0.001, 0.012);   // coupée d'onglet à 45° au bout
      plaque(lot("sol", 2, 2), V.matiere("mat", "#A88B64", { cle: "mdfbrut" }), [en(24.86, 14.86), en(31.86, 7.86), en(32, 8), en(25, 15)], hz + 0.001, 0.0118);   // la tranche brute du MDF, fraîchement sciée (audit n°8)
      var FENTE = V.matiere("mat", "#2A1712", { cle: "fente" }), ang45 = function (u, v) { return Math.atan2(-(dA[1] * u + dB[1] * v), dA[0] * u + dB[0] * v); };
      var BX = 40, BY = 37;   // la boîte à onglets, bien dans le cadre de la vue de près
      var angB = Math.atan2(-dB[1], dB[0]);
      if (window.Biblio) {   // la boîte à onglets détaillée de la bibliothèque (Blender) : nervures, fentes, moulage (audit n°6)
        Biblio.charger(V, "boite_onglet").then(function (x) {
          if (!x) return;
          var o = x.objet, bb = new T.Box3().setFromObject(o), tl = bb.getSize(new T.Vector3()), cc = bb.getCenter(new T.Vector3());
          var g = new T.Group(); o.position.set(-cc.x, -cc.y, -bb.min.z); g.add(o);
          var pc = P2.apply(null, en(BX, BY)); g.position.set(pc[0], pc[1], hz + 0.001);
          g.rotation.z = angB + (tl.y > tl.x ? Math.PI / 2 : 0);   // son long côté le long du mur B, à côté du bout de la plinthe (le plan a y inversé)
          g.userData = { groupe: true, etape: 2, fin: 2 };
          V.ajouter(g);
        });
      } else {
        [[4.4, 0, 1, 0], [-4.4, 0, 1, 0], [4.4, 4.4, 1, 1], [-4.4, -4.4, 1, 1], [4.4, -4.4, 1, -1], [-4.4, 4.4, 1, -1]].forEach(function (q) {
          pavePlat(lot("sol", 2, 2), FENTE, en(BX + q[0], BY + q[1]), q[3] ? 0.02 : 0.0145, 0.003, hz + 0.03, 0.0425, ang45(q[2], q[3]));
        });
        pavePlat(lot("sol", 2, 2), BOITE, en(BX, BY), 0.3, 0.1, hz + 0.001, 0.012, angB, 0.002);
        [-4.4, 4.4].forEach(function (o) { pavePlat(lot("sol", 2, 2), BOITE, en(BX + o, BY), 0.3, 0.012, hz + 0.013, 0.06, angB, 0.002); });
      }
      etapes = [[1, "Le tour à habiller"], [2, "Coupes et pose"], [3, "Joints"]];
      depart = 2;
    }

    // ============================================================ parquet flottant
    if (slug === "parquet-flottant" && pose.lames) {
      var FILM = V.matiere("plastique", "#C9D3D8", { cle: "film" }), MOUSSE = V.matiere("mat", "#93A79B", { cle: "mousse" });
      plaque(lot("sol", 1, 9, PLAT), FILM, coins, hz + 0.0002, 0.0003);
      plaque(lot("sol", 1, 9, PLAT), MOUSSE, Calepin.retrait(coins, 1), hz + 0.0005, 0.0025);
      var fil = Math.abs(pose.ux) >= Math.abs(pose.uy) ? 0 : 1, phi = Math.atan2(-pose.uy, pose.ux);
      var TEINTES = ["#C49A6C", "#BE9466", "#C9A073", "#BB9163", "#C69D6F", "#C09769"].map(function (c, k) { return V.matiere("chenefil", c, { fil: fil, cle: "lame" + k }); });
      function xy(q) { return [q[0] * pose.ux + q[1] * pose.vx, q[0] * pose.uy + q[1] * pose.vy]; }
      pose.lames.forEach(function (la, k) {
        var mat = TEINTES[(k * 7 + la.rang * 5 + (k >> 2)) % 6], e0 = la.rang === 0 ? 2 : 3, lt = lot("sol", e0, 9, PLAT);
        var us = la.forme.map(function (q) { return q[0]; }), vs = la.forme.map(function (q) { return q[1]; });
        var a = Math.min.apply(null, us), b = Math.max.apply(null, us), c = Math.min.apply(null, vs), e = Math.max.apply(null, vs);
        if (Math.abs(Calepin.aire(la.forme) - (b - a) * (e - c)) < 2) pavePlat(lt, mat, xy([(a + b) / 2, (c + e) / 2]), (b - a - 0.12) / 100, (e - c - 0.12) / 100, hz + 0.003, 0.008, phi, 0.0024);   // chanfreins en V : les joints se lisent
        else plaque(lt, mat, la.forme.map(xy), hz + 0.003, 0.008);
      });
      plaque(lot("sol", 3, 9, PLAT), V.matiere("mat", "#2E261E", { cle: "fondjoint" }), Calepin.retrait(coins, 1.2), hz + 0.0034, 0.003);   // l'ombre au fond des joints entre lames (audit n°6 : raccords lisibles)
      // cales de 1 cm contre les murs, tous les 60 cm environ (rangées posées, plinthes pas encore là)
      var CALE = V.matiere("plastique", "#C8553D", { cle: "cale" });
      ms.forEach(function (mu) {
        var n = Math.max(1, Math.round(mu.long / 60)), ops = P.ouvertures(p, mu.i);
        for (var k = 0; k < n; k++) {
          var t = mu.long * (k + 0.5) / n;
          if (ops.some(function (o) { return o.porte && t > o.t0 - 5 && t < o.t1 + 5; })) continue;
          pavePlat(lot("sol", 2, 3), CALE, [mu.a.x + mu.ux * t + mu.nx * 0.5, mu.a.y + mu.uy * t + mu.ny * 0.5], 0.04, 0.0095, hz + 0.003, 0.02, Math.atan2(-mu.uy, mu.ux), 0.001);
        }
      });
      plinthes(4, 9, 0.012);
      etapes = [[1, "Sous-couche"], [2, "Première rangée"], [3, "Toutes les rangées"], [4, "Plinthes"]];
      depart = 3;
    }

    // ============================================================ crédence en faïence
    if (slug === "credence-faience" && pose.carreaux) {
      var R = repere(pose.mur), g0 = "mur" + pose.mur, F = pose.carreau, t0 = pose.t0 / 100, t1 = pose.t1 / 100;
      var FA = ["#F2F0EA", "#EEECE5", "#F4F2ED", "#F0EEE8", "#F3F1EB"].map(function (c, k) {   // émail satiné : pas de reflet bombé carreau par carreau (audit n°4)
        var m = V.matiere("laque", c, { cle: "faience" + k });
        m.roughness = [0.1, 0.19, 0.13, 0.24, 0.16][k]; m.envMapIntensity = [1.15, 0.85, 1.05, 0.75, 0.95][k];   // l'émail varie d'un carreau à l'autre : les reflets aussi (audit n°9)
        return m;
      });
      var FB = V.matiere("laque", "#F5F3EE", { cle: "faiencebord" }); FB.roughness = 0.05; FB.envMapIntensity = 1.7;
      var COLLE = V.matiere("mat", "#BDB8AE", { cle: "colle" }), JOINT = V.matiere("mat", "#C4BFB4", { cle: "jointmur" });
      // tracé : le milieu, le niveau de départ, le tasseau
      boite(lot(g0, 1, 1, PLAT), R, CRAYON, (t0 + t1) / 2 - 0.0008, (t0 + t1) / 2 + 0.0008, F.bas / 100, F.haut / 100, 0.0002, 0.0004);
      boite(lot(g0, 1, 1, PLAT), R, CRAYON, t0, t1, F.haut / 100 - 0.0008, F.haut / 100 + 0.0008, 0.0002, 0.0004);
      boite(lot(g0, 1, 1), R, V.matiere("chene", "#C9A26B", { cle: "tasseau" }), t0 + 0.01, t1 - 0.01, F.bas / 100 + 0.002, F.bas / 100 + 0.029, 0, 0.018, 0.001);
      libres(R, t0, t1, F.bas / 100, F.haut / 100).forEach(function (q) {
        aplat(lot(g0, 2, 2, PLAT), R, COLLE, q[0], q[1], q[2], q[3], 0.003);
        aplat(lot(g0, 3, 9, PLAT), R, JOINT, q[0], q[1], q[2], q[3], 0.0088);   // le joint ciment en retrait de 2 mm : il se lit en creux (audit n°10)
      });
      pose.carreaux.forEach(function (c, k) {
        aplat(lot(g0, 2, 9, PLAT), R, FA[(k * 7 + (k >> 2) * 3) % 5], c.t0 / 100 + 0.0012, c.t1 / 100 - 0.0012, c.z0 / 100 + 0.0012, c.z1 / 100 - 0.0012, 0.0108);   // la face émaillée (un pavé se teintait en coussin, audit n°4)
        boite(lot(g0, 2, 9), R, FB, c.t0 / 100, c.t1 / 100, c.z0 / 100, c.z1 / 100, 0.004, 0.0106, 0.0021);   // le bord arrondi de l'émail, plus brillant que la face : il file la lumière (audit n°8 et n°10)
      });
      (function () {   // le reflet flou de la fenêtre sur quelques carreaux : il s'arrête aux joints, chaque carreau le renvoie un peu différemment (audit n°10)
        var cv = document.createElement("canvas"); cv.width = 256; cv.height = 192; var cx = cv.getContext("2d");
        cx.fillStyle = "#000"; cx.fillRect(0, 0, 256, 192); cx.filter = "blur(14px)";
        var gr = cx.createLinearGradient(0, 30, 0, 170); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0.35)");
        cx.fillStyle = gr; cx.fillRect(40, 28, 82, 140); cx.fillRect(134, 28, 82, 140);   // deux vantaux, le meneau entre eux
        cx.fillStyle = "rgba(0,0,0,0.8)"; cx.fillRect(40, 92, 176, 7);   // la traverse
        var tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
        var MREF = new T.MeshBasicMaterial({ map: tx, color: "#FFFFFF", transparent: true, opacity: 0.11, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
        MREF.userData.uv = true; MREF.userData.sansOmbre = true;
        var rw = 0.7, rh = 0.46, rx0 = t0 + (t1 - t0) * 0.58, ry0 = F.bas / 100 + 0.12;
        pose.carreaux.forEach(function (c, k) {
          var a = Math.max(rx0, c.t0 / 100 + 0.0025), b = Math.min(rx0 + rw, c.t1 / 100 - 0.0025), e = Math.max(ry0, c.z0 / 100 + 0.0025), f2 = Math.min(ry0 + rh, c.z1 / 100 - 0.0025);
          if (b - a < 0.005 || f2 - e < 0.005) return;
          var dv = ((k * 13) % 7 - 3) * 0.006;   // chaque carreau n'est pas tout à fait plan : le reflet se décale un peu
          aplat(lot(g0, 2, 9), R, MREF, a, b, e, f2, 0.01085, function (x, y) { return [(x - rx0) / rw + dv, (y - ry0) / rh - dv * 0.6]; });
        });
      })();
      (function () {   // le joint silicone entre la faïence et le plan de travail : un congé concave, satiné (audit n°10)
        var dw = 0.0108, sh = new T.Shape(), lg = t1 - t0 - 0.004;
        sh.moveTo(dw - 0.0004, -0.0002); sh.lineTo(dw + 0.009, -0.0002); sh.quadraticCurveTo(dw + 0.0016, 0.0016, dw - 0.0004, 0.009); sh.lineTo(dw - 0.0004, -0.0002);
        var g = new T.ExtrudeGeometry(sh, { depth: lg, bevelEnabled: false, curveSegments: 8 });   // profil (profondeur, hauteur), extrudé le long du mur
        var M4 = new T.Matrix4().makeBasis(new T.Vector3(0, 0, R.dedans), new T.Vector3(0, 1, 0), new T.Vector3(1, 0, 0));
        if (M4.determinant() < 0) { g.scale(1, 1, -1); g.translate(0, 0, lg); }
        g.applyMatrix4(M4); g.translate(t0 + 0.002, F.bas / 100, 0);
        var SIL = new T.MeshStandardMaterial({ color: "#FBFBF9", roughness: 0.26, metalness: 0, envMapIntensity: 1.2, side: T.DoubleSide }); SIL.userData.uv = true;
        lot(g0, 3, 9).ajouter(g, SIL, R.MM);
      })();
      // le plan de travail et les meubles bas s'ils ne sont pas dans la pièce ; les meubles hauts au-dessus de la crédence
      var style = p.style || l.style || "scandinave";
      function meuble(type, tc, larg, prof, haut, z) {
        var gm = A.Meubles && A.Meubles.construire(V, type, larg * 100, prof * 100, haut * 100, { style: style }); if (!gm) return;   // cm
        var ni = R.ni, c = [R.o[0] + R.u[0] * tc + ni[0] * prof / 2, R.o[1] + R.u[1] * tc + ni[1] * prof / 2];
        gm.matrixAutoUpdate = false;
        gm.matrix.makeBasis(new T.Vector3(ni[1], -ni[0], 0), new T.Vector3(ni[0], ni[1], 0), new T.Vector3(0, 0, 1)).setPosition(c[0], c[1], hz + z);
        gm.matrixWorldNeedsUpdate = true;
        groupe("meubles").add(gm);
      }
      if (!pose.plan) meuble("plan-travail", (t0 + t1) / 2, t1 - t0, 0.6, 0.9, 0);
      var hh = Math.min(0.7, H - F.haut / 100 - 0.02), nh = Math.max(1, Math.round((t1 - t0) / 0.6)), wh = (t1 - t0) / nh;
      if (hh > 0.3) for (var k = 0; k < nh; k++) {
        var a = t0 + k * wh, b = a + wh;
        if (R.ops.some(function (o) { return o.t0 / 100 < b && o.t1 / 100 > a && o.haut / 100 > F.haut / 100 && o.bas / 100 < F.haut / 100 + hh; })) continue;
        meuble("haut60", (a + b) / 2, wh - 0.003, 0.35, hh, F.haut / 100);
      }
      etapes = [[1, "Tracer"], [2, "Poser"], [3, "Jointer"]];
      depart = 3; vueMurs = [pose.mur];
    }

    // ============================================================ carrelage au sol, joints
    if (slug === "joints-carrelage" && pose.carreaux) {
      var GR = ["#DDD8CF", "#E3DFD7", "#D8D3C9"].map(function (c, k) { return V.matiere("gres", c, { cle: "carreau" + k }); });
      var FOND = V.matiere("mat", "#6E6A63", { cle: "fondjoint" }), MORTIER = V.matiere("mat", "#9C978E", { cle: "mortier" });
      plaque(lot("sol", 1, 9, PLAT), FOND, coins, hz + 0.0002, 0.003);
      plaque(lot("sol", 3, 9, PLAT), MORTIER, Calepin.retrait(coins, 0.3), hz + 0.0032, 0.0045);
      var ang = Math.atan2(-pose.uy, pose.ux);
      function xy2(q) { return [q[0] * pose.ux + q[1] * pose.vx, q[0] * pose.uy + q[1] * pose.vy]; }
      pose.carreaux.forEach(function (c, k) {
        var mat = GR[(k * 7 + (k >> 2)) % 3], lt = lot("sol", 1, 9, PLAT);
        var us = c.forme.map(function (q) { return q[0]; }), vs = c.forme.map(function (q) { return q[1]; });
        var a = Math.min.apply(null, us), b = Math.max.apply(null, us), e = Math.min.apply(null, vs), f = Math.max.apply(null, vs);
        if (Math.abs(Calepin.aire(c.forme) - (b - a) * (f - e)) < 1) pavePlat(lt, mat, xy2([(a + b) / 2, (e + f) / 2]), (b - a) / 100, (f - e) / 100, hz + 0.0002, 0.0088, ang, 0.0007);
        else plaque(lt, mat, c.forme.map(xy2), hz + 0.0002, 0.0088);
      });
      // le coin regardé de près (le même calcul que la vue « De près ») : on y pose les outils de l'étape
      var vz = info.vue(), dpx = Math.cos(vz.az || 0), dpy = -Math.sin(vz.az || 0), ccx = 0, ccy = 0, best = null, bs = 1e9;
      coins.forEach(function (q) { ccx += q[0] / coins.length; ccy += q[1] / coins.length; });
      coins.forEach(function (q) { var sc = (q[0] - ccx) * dpx + (q[1] - ccy) * dpy; if (sc < bs) { bs = sc; best = q; } });
      coinPres = best;
      var wx = ccx - best[0], wy = ccy - best[1], wl = Math.hypot(wx, wy) || 1; wx /= wl; wy /= wl;
      function ici(av, lat) { return [best[0] + wx * av - wy * lat, best[1] + wy * av + wx * lat]; }
      var aw = Math.atan2(-wy, wx);
      var zone = Calepin.decouper(Calepin.retrait(coins, 0.3), best[0] - 80, best[1] - 80, best[0] + 80, best[1] + 80);   // garnir : seuls les joints du coin sont déjà pleins
      if (zone.length >= 3) plaque(lot("sol", 2, 2, PLAT), MORTIER, zone, hz + 0.0032, 0.0045);
      // garnir : le voile de mortier encore sur les carreaux, la taloche caoutchouc, le seau de mortier
      var cv = document.createElement("canvas"); cv.width = cv.height = 256; var cx2 = cv.getContext("2d"), sv = 5;
      function hv() { sv = (sv * 16807) % 2147483647; return (sv - 1) / 2147483646; }
      cx2.fillStyle = "#DDD8CF"; cx2.fillRect(0, 0, 256, 256);
      for (var q2 = 0; q2 < 34; q2++) {   // les passes de la taloche en diagonale : des traînées de laitance aux bords nets d'un côté (audit n°5)
        var gx = hv() * 300 - 22, gy = hv() * 300 - 22, lg2 = 50 + hv() * 90, an2 = 0.78 + (hv() - 0.5) * 0.35, w2 = 10 + hv() * 18;
        cx2.save(); cx2.translate(gx, gy); cx2.rotate(an2);
        var gl2 = cx2.createLinearGradient(0, -w2 / 2, 0, w2 / 2);
        gl2.addColorStop(0, "rgba(140,135,126,0.13)"); gl2.addColorStop(0.15, "rgba(150,145,136,0.06)"); gl2.addColorStop(1, "rgba(150,145,136,0)");
        cx2.fillStyle = gl2; cx2.beginPath(); cx2.moveTo(0, -w2 / 2); cx2.quadraticCurveTo(lg2 / 2, -w2 / 2 - 4, lg2, -w2 / 2); cx2.lineTo(lg2, w2 / 2); cx2.lineTo(0, w2 / 2); cx2.fill();
        cx2.restore();
      }
      for (q2 = 0; q2 < 14; q2++) {   // de petits amas de mortier, collés le long des joints (aux bords de l'image)
        var bx2 = hv() < 0.5 ? hv() * 7 : 249 + hv() * 7, by2 = hv() * 256, br2 = 1.2 + hv() * 2.2;
        cx2.fillStyle = "rgba(160,155,146," + (0.2 + hv() * 0.2) + ")"; cx2.beginPath(); cx2.ellipse(bx2, by2, br2, br2 * (0.5 + hv() * 0.5), hv() * 3, 0, 6.3); cx2.fill();
      }
      var tv = new T.CanvasTexture(cv); tv.colorSpace = T.SRGBColorSpace;
      var VOILE = new T.MeshStandardMaterial({ map: tv, roughness: 0.92, metalness: 0 }); VOILE.userData.uv = true;
      pose.carreaux.forEach(function (c, kc) {   // le voile sur les carreaux près du coin ; les joints, pleins, restent nets
        var us = c.forme.map(function (q) { return q[0]; }), vs = c.forme.map(function (q) { return q[1]; });
        var a = Math.min.apply(null, us), b = Math.max.apply(null, us), e = Math.min.apply(null, vs), f = Math.max.apply(null, vs);
        var m = xy2([(a + b) / 2, (e + f) / 2]);
        if (Math.hypot(m[0] - best[0], m[1] - best[1]) < 120 && Math.abs(Calepin.aire(c.forme) - (b - a) * (f - e)) < 1)
          pavePlat(lot("sol", 2, 2, PLAT), VOILE, m, (b - a) / 100 - 0.001, (f - e) / 100 - 0.001, hz + 0.009, 0.0004, ang + (kc % 2) * Math.PI, 0.0006);
      });
      var TAL = V.matiere("plastique", "#B8402C", { cle: "taloche" }), SEMELLE = V.matiere("laque", "#B9BCBE", { cle: "semelle" }), POIG = V.matiere("plastique", "#2B2B29", { cle: "poignee" });
      pavePlat(lot("sol", 2, 2), TAL, ici(48, 12), 0.24, 0.1, hz + 0.009, 0.012, aw + 0.3, 0.004);
      pavePlat(lot("sol", 2, 2), SEMELLE, ici(48, 12), 0.24, 0.1, hz + 0.021, 0.004, aw + 0.3, 0.001);
      (function () {   // la poignée : une anse cintrée en caoutchouc, sur deux platines vissées (comme une vraie taloche à joint)
        var q = ici(48, 12), m = P2(q[0], q[1]), an = -(aw + 0.3), M4 = new T.Matrix4().makeRotationZ(an).setPosition(m[0], m[1], hz + 0.025);
        var c = new T.CatmullRomCurve3([[-0.066, 0], [-0.064, 0.02], [-0.052, 0.041], [-0.026, 0.05], [0.026, 0.05], [0.052, 0.041], [0.064, 0.02], [0.066, 0]].map(function (v) { return new T.Vector3(v[0], 0, v[1]); }));
        var g = new T.TubeGeometry(c, 60, 0.0125, 18, false); g.scale(1, 1.12, 1); lot("sol", 2, 2).ajouter(g.toNonIndexed(), POIG, M4);
        [-1, 1].forEach(function (k) {
          var b = A.pave(0.036, 0.04, 0.005, 0.0022); b.translate(k * 0.066, 0, 0.0025); lot("sol", 2, 2).ajouter(b, POIG, M4);
          [-1, 1].forEach(function (l) { var v = new T.CylinderGeometry(0.0036, 0.0036, 0.002, 16); v.rotateX(Math.PI / 2); v.translate(k * 0.076, l * 0.0145, 0.0055); lot("sol", 2, 2).ajouter(v.toNonIndexed(), SEMELLE, M4); });
        });
      })();
      // un objet détaillé de la bibliothèque (Blender) posé au sol pendant les étapes e0 à e1 ; s'il manque, l'objet calculé ici
      function vrai(id, e0, e1, c, ang, z, secours, teinte) {
        if (!window.Biblio) return secours();
        Biblio.charger(V, id).then(function (x) {
          if (!x) return secours();
          var o = x.objet, bb = new T.Box3().setFromObject(o), cc = bb.getCenter(new T.Vector3()), g = new T.Group(), m = P2(c[0], c[1]);
          o.position.set(-cc.x, -cc.y, -bb.min.z); g.add(o); g.position.set(m[0], m[1], z); g.rotation.z = ang; g.userData = { groupe: true, etape: e0, fin: e1 }; if (teinte) o.traverse(function (n) {   // un plastique noir reste lisible dans la pièce, moins éclairée que le studio
            if (!n.isMesh || !n.material.color || n.material.metalness > 0.5) return; n.material = n.material.clone(); n.material.vertexColors = false; n.material.color.set(teinte); n.material.envMapIntensity = 1; n.material.needsUpdate = true; n.userData.matiere = n.material; });
          V.ajouter(g);
        });
      }
      function seau(e0, e1, c, fond, h) {   // h : la hauteur (28 cm le seau, 12 cm l'auge à mortier, plus large)
        h = h || 0.28; var rr = h < 0.2 ? 0.15 : 0.15;
        var m = P2(c[0], c[1]), SEAU = V.matiere("plastique", "#4A535C", { cle: "seau" });
        var g = new T.CylinderGeometry(rr, rr - 0.02, h, 32, 1, true); g.rotateX(Math.PI / 2); g.translate(m[0], m[1], hz + 0.0092 + h / 2);
        var mt = SEAU.clone(); mt.side = T.DoubleSide; lot("sol", e0, e1).ajouter(g.toNonIndexed(), mt);
        var lev = new T.TorusGeometry(rr + 0.002, 0.0055, 8, 48); lev.translate(m[0], m[1], hz + 0.0092 + h); lot("sol", e0, e1).ajouter(lev.toNonIndexed(), SEAU);   // le bord roulé
        [0.35, 0.6].forEach(function (f0) { var rg = new T.TorusGeometry(rr - 0.02 * (1 - f0) + 0.0015, 0.0022, 6, 48); rg.translate(m[0], m[1], hz + 0.0092 + h * f0); lot("sol", e0, e1).ajouter(rg.toNonIndexed(), SEAU); });   // les nervures de renfort
        var b = new T.CylinderGeometry(rr - 0.02, rr - 0.02, 0.004, 32); b.rotateX(Math.PI / 2); b.translate(m[0], m[1], hz + 0.011); lot("sol", e0, e1).ajouter(b.toNonIndexed(), SEAU);
        var rf = rr - 0.02 * 0.3 - 0.001;
        if (fond.userData && fond.userData.malaxe) {   // le mortier gâché : sillons du malaxage, grain humide, bourrelet contre la paroi (audit n°8)
          var f = new T.RingGeometry(0.002, rf, 96, 24), pf = f.attributes.position;
          for (var iv = 0; iv < pf.count; iv++) {
            var vx = pf.getX(iv), vy = pf.getY(iv), rv = Math.hypot(vx, vy), av = Math.atan2(vy, vx);
            var dz = 0.009 * Math.pow(Math.abs(Math.sin(av * 2 + rv * 55)), 0.6) * Math.min(1, rv / 0.04) + 0.003 * Math.sin(av * 7 - rv * 30) + 0.008 * Math.pow(rv / rf, 6);
            pf.setZ(iv, dz);
          }
          f.computeVertexNormals(); f.translate(m[0], m[1], hz + h * 0.7); lot("sol", e0, e1).ajouter(f.toNonIndexed(), fond);
          var trace = new T.CylinderGeometry(rr - 0.002, rf + 0.0005, h * 0.12, 48, 1, true); trace.rotateX(Math.PI / 2); trace.translate(m[0], m[1], hz + h * 0.76);
          var mtr = fond.clone(); mtr.side = T.DoubleSide; mtr.transparent = true; mtr.opacity = 0.55; lot("sol", e0, e1).ajouter(trace.toNonIndexed(), mtr);   // les traces de mortier sur la paroi
        } else {
          var f = new T.CylinderGeometry(rf, rf, 0.004, 32); f.rotateX(Math.PI / 2); f.translate(m[0], m[1], hz + h * 0.7); lot("sol", e0, e1).ajouter(f.toNonIndexed(), fond);
        }
        if (h >= 0.2) { var a = new T.TorusGeometry(rr, 0.004, 6, 32, Math.PI); a.rotateX(Math.PI / 2); a.rotateZ(0.6); a.translate(m[0], m[1], hz + h + 0.01); lot("sol", e0, e1).ajouter(a.toNonIndexed(), V.matiere("acier", "#9FA3A5", { cle: "anse" })); }
      }
      var cgr = document.createElement("canvas"); cgr.width = cgr.height = 128; var xgr = cgr.getContext("2d"), sgr = 21;   // le grain du mortier humide
      function hgr() { sgr = (sgr * 16807) % 2147483647; return (sgr - 1) / 2147483646; }
      xgr.fillStyle = "#8C877D"; xgr.fillRect(0, 0, 128, 128);
      for (var kgr = 0; kgr < 900; kgr++) { var vg = 110 + hgr() * 60 | 0; xgr.fillStyle = "rgba(" + vg + "," + (vg - 4) + "," + (vg - 12) + "," + (0.25 + hgr() * 0.4) + ")"; xgr.fillRect(hgr() * 128, hgr() * 128, 1 + hgr() * 1.5, 1 + hgr() * 1.5); }
      var tgr = new T.CanvasTexture(cgr); tgr.wrapS = tgr.wrapT = T.RepeatWrapping; tgr.repeat.set(4, 4); tgr.colorSpace = T.SRGBColorSpace;
      var MALAXE = new T.MeshStandardMaterial({ map: tgr, bumpMap: tgr, bumpScale: 1.2, roughness: 0.5, metalness: 0, envMapIntensity: 0.55 }); MALAXE.userData.malaxe = true; MALAXE.userData.uv = true;
      seau(2, 2, ici(66, -23), MALAXE, 0.12);   // l'auge de mortier joint
      (function () {   // les dépôts de mortier au sol, près de la taloche : contours déchirés, petits grains, traînées en arc (audit n°9)
        var q = ici(48, 12), pm = P2(q[0], q[1]), ca = Math.cos(aw + 0.3), sa = Math.sin(aw + 0.3), sd = 77;
        function hd() { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }
        var MD = MALAXE.clone(); MD.userData.uv = true; MD.userData.malaxe = false; MD.color = new T.Color("#B7B3AA"); MD.map = null; MD.bumpScale = 0.8;
        function pos(u, v) { return [pm[0] + ca * u - sa * v, pm[1] - sa * u - ca * v]; }
        function amas(u, v, r, ep) {
          var g = new T.CircleGeometry(r, 22), pp = g.attributes.position, ph = hd() * 6;
          for (var iv = 1; iv < pp.count; iv++) { var x = pp.getX(iv), y = pp.getY(iv), a = Math.atan2(y, x), f = 0.78 + 0.14 * Math.sin(a * 3 + ph) + 0.07 * Math.sin(a * 7 + ph * 2) + hd() * 0.1; pp.setX(iv, x * f); pp.setY(iv, y * f * 0.7); }
          pp.setZ(0, ep); g.computeVertexNormals(); g.rotateZ(hd() * 6); var c = pos(u, v); g.translate(c[0], c[1], hz + 0.0098);
          lot("sol", 2, 2).ajouter(g.toNonIndexed(), MD);
          for (var k = 0; k < 4; k++) { var a2 = hd() * 6.3, d2 = r * (1.1 + hd() * 0.9), gg = new T.SphereGeometry(0.0015 + hd() * 0.0018, 6, 4); gg.scale(1, 1, 0.5); var c2 = pos(u + Math.cos(a2) * d2, v + Math.sin(a2) * d2); gg.translate(c2[0], c2[1], hz + 0.0098); lot("sol", 2, 2).ajouter(gg.toNonIndexed(), MD); }
        }
        amas(-0.2, -0.07, 0.03, 0.003); amas(0.17, -0.08, 0.022, 0.0025); amas(0.22, 0.08, 0.014, 0.0015);
        [[0.0, 0.11, 0.13, 0.9], [0.05, -0.12, 0.16, 0.7]].forEach(function (t) {   // les traînées de la taloche, en arc sur les carreaux
          var g = new T.RingGeometry(t[2] - 0.012, t[2] + 0.012, 24, 2, 0, t[3]), pp = g.attributes.position;
          for (var iv = 0; iv < pp.count; iv++) { var x = pp.getX(iv), y = pp.getY(iv), a = Math.atan2(y, x), fin = Math.sin(Math.max(0, Math.min(1, a / t[3])) * Math.PI); var rr = Math.hypot(x, y), mid = t[2] + (rr - t[2]) * (0.3 + 0.7 * fin); pp.setX(iv, Math.cos(a) * mid); pp.setY(iv, Math.sin(a) * mid); }
          var c = pos(t[0], t[1]); g.rotateZ(aw + hd() * 3); g.translate(c[0], c[1], hz + 0.0096);
          var MT = MD.clone(); MT.transparent = true; MT.opacity = 0.5; MT.depthWrite = false; lot("sol", 2, 2).ajouter(g.toNonIndexed(), MT);
        });
      })();
      // fini : l'éponge et le seau d'eau trouble du nettoyage
      var EAU = new T.MeshStandardMaterial({ color: "#9C9A8E", roughness: 0.15, transparent: true, opacity: 0.85 });
      vrai("seau", 3, 9, ici(66, -23), aw + 0.5, hz + 0.0092, function () { seau(3, 9, ici(66, -23), EAU); }, "#5A5F64");
      if (window.Biblio) { var me = P2.apply(null, ici(66, -23)), ge = new T.CircleGeometry(0.124, 48); ge.translate(me[0], me[1], hz + 0.0092 + 0.165); lot("sol", 3, 9).ajouter(ge.toNonIndexed(), EAU); }
      var cpo = document.createElement("canvas"); cpo.width = cpo.height = 128; var xpo = cpo.getContext("2d"), spo = 9;   // les pores de l'éponge
      function hpo() { spo = (spo * 16807) % 2147483647; return (spo - 1) / 2147483646; }
      xpo.fillStyle = "#E5C24A"; xpo.fillRect(0, 0, 128, 128);
      for (var kpo = 0; kpo < 260; kpo++) { xpo.fillStyle = "rgba(150,110,20," + (0.25 + hpo() * 0.35) + ")"; xpo.beginPath(); xpo.arc(hpo() * 128, hpo() * 128, 0.8 + hpo() * 2.2, 0, 6.3); xpo.fill(); }
      var tpo = new T.CanvasTexture(cpo); tpo.wrapS = tpo.wrapT = T.RepeatWrapping; tpo.repeat.set(13, 13); tpo.colorSpace = T.SRGBColorSpace;
      var EPO = new T.MeshStandardMaterial({ map: tpo, bumpMap: tpo, bumpScale: 1.5, roughness: 1, metalness: 0, envMapIntensity: 0.2 });
      vrai("eponge", 3, 9, ici(50, 12), aw - 0.4, hz + 0.009, function () { pavePlat(lot("sol", 3, 9), EPO, ici(50, 12), 0.17, 0.12, hz + 0.009, 0.05, aw - 0.4, 0.012); });
      vrai("eponge", 2, 2, ici(27, 13), aw + 0.9, hz + 0.009, function () { pavePlat(lot("sol", 2, 2), EPO, ici(27, 13), 0.17, 0.12, hz + 0.009, 0.05, aw + 0.9, 0.012); });   // l'éponge de carreleur, prête
      etapes = [[1, "Joints grattés"], [2, "Garnir"], [3, "Fini"]];
      depart = 2;
    }

    // ============================================================ ruban LED 12 V
    if (slug === "ruban-led" && pose.segments) {
      var PCB = V.matiere("plastique", "#F4F2EC", { cle: "pcb" }), ETEINTE = V.matiere("plastique", "#E0BC4E", { cle: "led0" });
      var ALLUMEE = V.matiere("lampe", "#FFF3D6", { cle: "led1", lueur: 2.4 }), NOIR = V.matiere("plastique", "#1E1F1D", { cle: "alim" });
      var PROFIL = V.matiere("acier", "#C9CCCE", { cle: "profilalu" }), OPALE = V.matiere("plastique", "#EEECE6", { cle: "opale" });
      var OPALE_ON = V.matiere("lampe", "#FFF1D9", { cle: "opale1", lueur: 2.4 }), ALIM = V.matiere("plastique", "#2A2B29", { cle: "alim12" });
      var PRISE = V.matiere("plastique", "#F7F6F2", { cle: "prise" });
      var METRE = V.matiere("plastique", "#F2C230", { cle: "metre" }), styleR = p.style || l.style || "scandinave";
      // le halo de lumière : un dégradé chaud, ajouté à ce qui est dessous (il n'éclaire que là où le ruban éclaire)
      function halo(sens) {
        var c = document.createElement("canvas"); c.width = 16; c.height = 256;
        var x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, "rgba(255,226,170,0.32)"); g.addColorStop(0.35, "rgba(255,214,150,0.12)"); g.addColorStop(1, "rgba(255,205,140,0)");
        x.fillStyle = g; x.fillRect(0, 0, 16, 256);
        var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (sens) { t.center.set(0.5, 0.5); t.rotation = Math.PI; }
        var m = new T.MeshBasicMaterial({ map: t, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide });
        m.userData.uv = true;
        return m;
      }
      var HALO_MUR = halo(false), HALO_PLAN = halo(false); HALO_PLAN.opacity = 0.45;
      var cadre = [], cadreSous = [];
      pose.segments.forEach(function (sg) {
        var R = repere(sg.mur), a = sg.t0 / 100, b = sg.t1 / 100, z = sg.z / 100, k = sg.off / 100, g0 = "mur" + sg.mur;
        // le ruban : bande de 8 mm, une LED tous les 1,67 cm (60 au mètre), éteintes puis allumées
        var y0, y1, zi0, zi1;
        if (sg.sous) { y0 = z - 0.003; y1 = z - 0.0018; zi0 = k - 0.004; zi1 = k + 0.004; } else { y0 = z - 0.004; y1 = z + 0.004; zi0 = 0.0004; zi1 = 0.0016; }
        boite(lot(g0, 2, 9), R, PCB, a, b, y0, y1, zi0, zi1);
        if (sg.sous) {   // le profilé alu de 17 mm vissé sous les meubles (le ruban collé au fond), puis son diffuseur opalin clipsé
          boite(lot(g0, 2, 9), R, PROFIL, a - 0.004, b + 0.004, z - 0.0018, z, k - 0.0085, k + 0.0085, 0.0004);
          [[k - 0.0085, k - 0.0073], [k + 0.0073, k + 0.0085]].forEach(function (w) { boite(lot(g0, 2, 9), R, PROFIL, a - 0.004, b + 0.004, z - 0.0085, z, w[0], w[1], 0.0003); });
          boite(lot(g0, 3, 3), R, OPALE, a - 0.004, b + 0.004, z - 0.0082, z - 0.0072, k - 0.0074, k + 0.0074, 0.0003);
          boite(lot(g0, 4, 9), R, OPALE_ON, a - 0.004, b + 0.004, z - 0.0082, z - 0.0072, k - 0.0074, k + 0.0074, 0.0003);
          [a - 0.004, b + 0.002].forEach(function (t2) { boite(lot(g0, 2, 9), R, PCB, t2, t2 + 0.002, z - 0.0085, z, k - 0.0085, k + 0.0085); });   // les embouts
        }
        for (var t = a + 0.008; t < b - 0.004; t += 1 / 60) {
          var ly0 = sg.sous ? y0 - 0.0014 : y0 + 0.0015, ly1 = sg.sous ? y0 : y1 - 0.0015, lz0 = sg.sous ? zi0 + 0.0015 : zi1, lz1 = sg.sous ? zi1 - 0.0015 : zi1 + 0.0014;
          boite(lot(g0, 2, 3), R, ETEINTE, t - 0.0025, t + 0.0025, ly0, ly1, lz0, lz1);
          if (!sg.sous) boite(lot(g0, 4, 9), R, ALLUMEE, t - 0.0025, t + 0.0025, ly0, ly1, lz0, lz1);
        }
        // mesurer : le mètre ruban déroulé sous les meubles (ou le long du mur)
        boite(lot(g0, 1, 1, PLAT), R, METRE, a, b, sg.sous ? y0 - 0.001 : y0, sg.sous ? y0 : y1, sg.sous ? k - 0.0095 : 0.0004, sg.sous ? k + 0.0095 : 0.0015);
        // raccorder : l'alimentation 12 V et ses câbles
        if (sg.sous) {   // vissée sous le meuble haut, contre le mur ; branchée sur une prise de la crédence ; câble 12 V jusqu'au profilé
          var xp = a + 0.1;
          boite(lot(g0, 3, 9), R, ALIM, a + 0.03, a + 0.17, z - 0.032, z, 0.012, 0.052, 0.003);
          boite(lot(g0, 3, 9), R, NOIR, a + 0.004, a + 0.0085, z - 0.006, z - 0.002, 0.03, k - 0.008, 0.0015);
          boite(lot(g0, 3, 9), R, NOIR, a + 0.004, a + 0.03, z - 0.006, z - 0.002, 0.028, 0.033, 0.0015);
          boite(lot(g0, 1, 9), R, PRISE, xp - 0.04, xp + 0.04, 1.06, 1.14, 0, 0.011, 0.004);
          boite(lot(g0, 1, 9), R, V.matiere("plastique", "#D9D7D0", { cle: "alveoles" }), xp - 0.019, xp + 0.019, 1.081, 1.119, 0.009, 0.0115, 0.01);
          boite(lot(g0, 3, 9), R, NOIR, xp + 0.025, xp + 0.03, 1.1, z - 0.032, 0.004, 0.009, 0.0015);
        } else {   // au pied du mur, câble jusqu'au ruban
          var ya = 0.3, xa = a + 0.12;
          boite(lot(g0, 3, 9), R, ALIM, xa - 0.06, xa + 0.06, ya, ya + 0.035, 0.03, 0.075, 0.004);
          boite(lot(g0, 3, 9), R, NOIR, a + 0.002, a + 0.007, ya + 0.02, y0, 0.004, 0.009, 0.002);
          boite(lot(g0, 3, 9), R, NOIR, a + 0.002, xa - 0.06, ya + 0.016, ya + 0.021, 0.04, 0.045, 0.002);
        }
        // la lumière : un halo sur la crédence et sur le plan de travail (sous les meubles), sur le mur sinon
        if (sg.sous) {
          aplat(lot(g0, 4, 9, PLAT), R, HALO_MUR, a, b, 0.905, z - 0.004, 0.0125, function (x, y) { return [0.5, (y - 0.905) / (z - 0.905)]; });
          var gp = new T.PlaneGeometry(b - a, 0.6), cx = (a + b) / 2;
          var uvs = gp.attributes.uv; for (var q = 0; q < uvs.count; q++) uvs.setXY(q, 0.5, 1 - uvs.getY(q));   // plus clair contre le mur
          gp.translate(cx, 0.3, 0);
          var MP2 = new T.Matrix4().makeBasis(new T.Vector3(R.u[0], R.u[1], 0), new T.Vector3(R.ni[0], R.ni[1], 0), new T.Vector3(0, 0, 1)).setPosition(R.o[0], R.o[1], hz + 0.9035);
          lot("meubles", 4, 9, PLAT).ajouter(gp, HALO_PLAN, MP2);
          // les meubles hauts au-dessus du plan de travail (s'ils ne sont pas déjà dans la pièce)
          var hh = Math.min(0.7, H - z - 0.02), nh = Math.max(1, Math.round((b - a) / 0.6)), wh = (b - a + 0.04) / nh;
          if (hh > 0.3) for (var j = 0; j < nh; j++) {
            var gm = A.Meubles && A.Meubles.construire(V, "haut60", (wh - 0.003) * 100, 35, hh * 100, { style: styleR }); if (!gm) break;
            var tc = a - 0.02 + (j + 0.5) * wh, ni = R.ni, c = [R.o[0] + R.u[0] * tc + ni[0] * 0.175, R.o[1] + R.u[1] * tc + ni[1] * 0.175];
            gm.matrixAutoUpdate = false;
            gm.matrix.makeBasis(new T.Vector3(ni[1], -ni[0], 0), new T.Vector3(ni[0], ni[1], 0), new T.Vector3(0, 0, 1)).setPosition(c[0], c[1], hz + z);
            gm.matrixWorldNeedsUpdate = true;
            groupe("meubles").add(gm);
          }
          [a, b].forEach(function (t2) { [z - 0.12, z + 0.02].forEach(function (zz) { [0.05, 0.4].forEach(function (kk) { cadreSous.push([R.o[0] + R.u[0] * t2 + R.ni[0] * kk, R.o[1] + R.u[1] * t2 + R.ni[1] * kk, hz + zz]); }); }); });
          [a - 0.3, b + 0.3].forEach(function (t2) { [0.6, 2.2].forEach(function (zz) { [0, 0.8].forEach(function (kk) { cadre.push([R.o[0] + R.u[0] * t2 + R.ni[0] * kk, R.o[1] + R.u[1] * t2 + R.ni[1] * kk, hz + zz]); }); }); });
        } else {
          aplat(lot(g0, 4, 9, PLAT), R, HALO_MUR, a, b, Math.max(0.1, z - 0.9), z - 0.005, 0.0006, function (x, y) { return [0.5, 1 - (z - y) / 0.9]; });
          [a, b].forEach(function (t2) { [0, H].forEach(function (zz) { cadre.push([R.o[0] + R.u[0] * t2, R.o[1] + R.u[1] * t2, hz + zz]); }); });
        }
      });
      etapes = [[1, "Mesurer"], [2, "Coller"], [3, "Raccorder"], [4, "Allumer"]];
      depart = 4; vueMurs = pose.segments.map(function (sg) { return sg.mur; }); ptsVue = cadre.length ? cadre : null;
    }

    // ============================================================ dehors : dalles sur sable, clôture
    var dehors = slug === "dalles-sable" || slug === "cloture-panneaux";
    if (dehors) {
      // la pelouse de la zone saisie est remplacée par la nôtre (texturée, percée là où l'on creuse)
      var gz = V.racine.getObjectByName("piece-" + p.id);
      if (gz) gz.parent.remove(gz);   // (le cacher ne suffit pas : le moteur réaffiche ce qu'il a construit)
      var GAZON = V.matiere("gazon", "#566F38", { cle: "gazonphoto" });   // photo d'une vraie pelouse (Poly Haven, CC0)
      var TERRE = grains("terre", "#5B4330", ["#47331F", "#6E5440", "#7A6048", "#3A2A1B"], 6000, 1, 4, "rond", 0.6);
      TERRE.side = T.DoubleSide;   // les parois du trou : faces vues de l'intérieur de l'anneau
    }
    if (slug === "dalles-sable" && pose.carreaux) {
      var E = Calepin.retrait(coins, -10);   // l'emprise : 10 cm plus large que l'allée
      var GRAV = grains("gravier", "#8E8A82", ["#A8A49C", "#77736C", "#B9B4AA", "#6A665F", "#9C968B"], 14000, 3, 8, "rond", 0.5);
      var SAB = grains("sable", "#A8916B", ["#97805B", "#BBA47D", "#8A7350", "#C6B08A"], 22000, 1, 2.6, "rond", 0.3);
      var SEC = grains("sablesec", "#C7B693", ["#B8A580", "#D6C7A6", "#A99672"], 22000, 1, 2.4, "rond", 0.3);
      var GEO = V.matiere("tissu", "#E4E3DE", { cle: "geotextile" });
      plaque(lot("sol", 1, 9), GAZON, Calepin.retrait(coins, -260), hz - 0.012, 0.012, [E]);
      plaque(lot("sol", 1, 9), TERRE, Calepin.retrait(E, -4), hz - 0.235, 0.223, [E]);   // les parois du décaissé
      plaque(lot("sol", 1, 9), TERRE, E, hz - 0.235, 0.035);                            // le fond, tassé, à -20 cm
      // le repère (u, v) de la pose : u le long du côté le plus long ; une couche à moitié étalée = l'étape en cours
      var uv = function (q) { return [q[0] * pose.ux + q[1] * pose.uy, q[0] * pose.vx + q[1] * pose.vy]; };
      var xyD = function (q) { return [q[0] * pose.ux + q[1] * pose.vx, q[0] * pose.uy + q[1] * pose.vy]; };
      var Euv = E.map(uv), us0 = Math.min.apply(null, Euv.map(function (q) { return q[0]; })), us1 = Math.max.apply(null, Euv.map(function (q) { return q[0]; }));
      var vs0 = Math.min.apply(null, Euv.map(function (q) { return q[1]; })), vs1 = Math.max.apply(null, Euv.map(function (q) { return q[1]; }));
      var umi = us0 + (us1 - us0) * 0.6;
      function moitie(a, b) { var f = Calepin.decouper(Euv, a, vs0 - 1, b, vs1 + 1); return f.length >= 3 ? f.map(xyD) : null; }
      var m1 = moitie(us0 - 1, umi), m2 = moitie(umi, us1 + 1);
      plaque(lot("sol", 2, 9, PLAT), GEO, E, hz - 0.2, 0.0015);
      if (m1) plaque(lot("sol", 2, 9), GRAV, m1, hz - 0.1985, 0.1);
      if (m2) plaque(lot("sol", 3, 9), GRAV, m2, hz - 0.1985, 0.1);
      if (m1) plaque(lot("sol", 3, 9), SAB, m1, hz - 0.0985, 0.0535);
      if (m2) plaque(lot("sol", 4, 9), SAB, m2, hz - 0.0985, 0.0535);
      // tirer le sable : deux tubes posés sur le gravier, la règle appuyée dessus
      var TUBE = V.matiere("acier", "#9EA3A6", { cle: "tube" }), ALU = V.matiere("acier", "#C9CDD0", { cle: "regle" }), phiD = Math.atan2(-pose.uy, pose.ux);
      [vs0 + 18, vs1 - 18].forEach(function (v) {
        if (vs1 - vs0 < 40) return;
        var gt = new T.CylinderGeometry(0.0135, 0.0135, (us1 - us0 - 10) / 100, 16), c = P2.apply(null, xyD([(us0 + us1) / 2, v]));
        gt.rotateZ(Math.PI / 2); gt.rotateZ(phiD); gt.translate(c[0], c[1], hz - 0.0985 + 0.0135);
        lot("sol", 3, 3).ajouter(gt, TUBE);
      });
      pavePlat(lot("sol", 3, 3), ALU, xyD([umi + 3, (vs0 + vs1) / 2]), 0.025, (vs1 - vs0 + 30) / 100, hz - 0.045, 0.1, phiD, 0.002);
      // les dalles : 50 × 50 × 4 cm, joints de 5 mm, le dessus au ras de la pelouse
      var DA = ["#9C958A", "#948D81", "#A39C90", "#988F82"].map(function (c, k) { return V.matiere("beton", c, { cle: "dalle" + k }); });
      pose.carreaux.forEach(function (c, k) {
        var mat = DA[(k * 7 + (k >> 2)) % 4], lt = lot("sol", 4, 9);
        var us = c.forme.map(function (q) { return q[0]; }), vs = c.forme.map(function (q) { return q[1]; });
        var a = Math.min.apply(null, us), b = Math.max.apply(null, us), e = Math.min.apply(null, vs), f = Math.max.apply(null, vs);
        if (Math.abs(Calepin.aire(c.forme) - (b - a) * (f - e)) < 1) pavePlat(lt, mat, xyD([(a + b) / 2, (e + f) / 2]), (b - a) / 100, (f - e) / 100, hz - 0.045, 0.04, phiD, 0.004);
        else plaque(lt, mat, c.forme.map(xyD), hz - 0.045, 0.04);
      });
      var BORD = V.matiere("mat", "#9D9B96", { cle: "bordure" });   // la retenue latérale : bordure béton grise de 10 cm, 1 cm au-dessus de la pelouse
      plaque(lot("sol", 2, 9), BORD, E, hz - 0.1, 0.103, [coins]);   // au ras de la pelouse (3 mm au-dessus)
      var JB = V.matiere("mat", "#6E6C67", { cle: "jointbordure" }), gx0 = 0, gy0 = 0;
      coins.forEach(function (q) { gx0 += q[0] / coins.length; gy0 += q[1] / coins.length; });
      coins.forEach(function (q, k) {   // la bordure en éléments de 1 m, joints de 5 mm
        var q2 = coins[(k + 1) % coins.length], L = Math.hypot(q2[0] - q[0], q2[1] - q[1]); if (L < 60) return;
        var ux = (q2[0] - q[0]) / L, uy = (q2[1] - q[1]) / L, nx = -uy, ny = ux;
        if (nx * (q[0] + q2[0] - 2 * gx0) + ny * (q[1] + q2[1] - 2 * gy0) < 0) { nx = -nx; ny = -ny; }
        for (var t = 100; t < L - 30; t += 100) pavePlat(lot("sol", 2, 9), JB, [q[0] + ux * t + nx * 5, q[1] + uy * t + ny * 5], 0.005, 0.101, hz + 0.0025, 0.0012, Math.atan2(-uy, ux));
      });
      plaque(lot("sol", 5, 9, PLAT), SEC, coins, hz - 0.045, 0.037);    // le sable sec balayé dans les joints
      (function () {   // des touffes d'herbe qui débordent sur la bordure : brins coniques de 2 à 5 cm, plus épais qu'un fil pour rester nets (audit n°9)
        var gx = 0, gy = 0; E.forEach(function (q) { var m = P2(q[0], q[1]); gx += m[0] / E.length; gy += m[1] / E.length; });
        var VERTS = ["#6B9A3A", "#5A8A31", "#7DA845"].map(function (c, k) { var m = new T.MeshStandardMaterial({ color: c, roughness: 0.95, metalness: 0, envMapIntensity: 0.25 }); m.userData.uv = true; return m; });
        var sd = 91; function hh() { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }
        var lt = lot("sol", 1, 9);
        E.forEach(function (q, k) {
          var a = P2(q[0], q[1]), b = P2(E[(k + 1) % E.length][0], E[(k + 1) % E.length][1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) return;
          var ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = -uy, ny = ux, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
          if (nx * (mx - gx) + ny * (my - gy) < 0) { nx = -nx; ny = -ny; }   // vers la pelouse
          for (var t = 0.02; t < L - 0.02; t += 0.02 + hh() * 0.05) {
            if (hh() < 0.3) continue;   // par endroits, rien : la tondeuse est passée
            var nb = 2 + (hh() * 5 | 0), o = 0.002 + hh() * 0.03;
            for (var j = 0; j < nb; j++) {
              var hgt = 0.015 + Math.pow(hh(), 1.5) * 0.05, g = new T.ConeGeometry(0.0018 + hh() * 0.0014, hgt, 3); g.translate(0, hgt / 2, 0); g.rotateX(Math.PI / 2);
              var pen = 0.15 + hh() * 0.75, dir = Math.atan2(-ny, -nx) + (hh() - 0.5) * 3.2;   // penchés vers la bordure, plus ou moins
              g.rotateY(pen); g.rotateZ(dir);
              g.translate(a[0] + ux * (t + (hh() - 0.5) * 0.01) + nx * o, a[1] + uy * (t + (hh() - 0.5) * 0.01) + ny * o, hz - 0.003);
              lt.ajouter(g.toNonIndexed(), VERTS[j % 3]);
            }
          }
        });
      })();
      // le cordeau et ses piquets, tant qu'on prépare
      var PIQ = V.matiere("chene", "#A8865C", { cle: "piquet" }), FIL = V.matiere("mat", "#E2702A", { cle: "cordeau" });
      E.forEach(function (q, k) {
        var q2 = E[(k + 1) % E.length], a = P2(q[0], q[1]), b = P2(q2[0], q2[1]), lg = Math.hypot(b[0] - a[0], b[1] - a[1]);
        pavePlat(lot("sol", 1, 3), PIQ, q, 0.03, 0.03, hz - 0.2, 0.55, 0, 0.003);
        var gf = A.pave(lg, 0.0025, 0.0025); gf.rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])); gf.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, hz + 0.1);
        lot("sol", 1, 3).ajouter(gf, FIL);
      });
      etapes = [[1, "Décaisser"], [2, "Fonder"], [3, "Tirer le sable"], [4, "Poser"], [5, "Jointer"]];
      depart = 4;
    }
    if (slug === "cloture-panneaux" && pose.poteaux) {
      var K = pose.clot, ep = K.poteau / 100, Hp = (K.haut + 2 * K.sol) / 100;
      plaque(lot("sol", 1, 9), GAZON, Calepin.retrait(coins, -260), hz - 0.012, 0.012);
      var TEINTES = ["#A08F63", "#968659", "#AC9B6E", "#9A8A5F", "#A69568"], BOISF = {};
      function boisFil(ax) { return BOISF[ax] || (BOISF[ax] = TEINTES.map(function (c, k) { return V.matiere("chenefil", c, { cle: "lamepin" + k, fil: ax }); })); }   // le fil suit la lame : en travers, la photo dessinait des bandes « en tube » (audit n°10)
      var BOIS = boisFil(0), OMBREJ = V.matiere("mat", "#2C271E", { cle: "ombrejour" });
      var VEINE = (function () {   // un veinage de pin dessiné, fil en long ; chaque lame en prend un morceau différent (audit n°10 : variation indépendante par lame)
        var cv = document.createElement("canvas"); cv.width = 128; cv.height = 2048; var cx = cv.getContext("2d"), sd = 4242;
        function hv() { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }
        cx.fillStyle = "#F4ECDC"; cx.fillRect(0, 0, 128, 2048);
        for (var i = 0; i < 46; i++) {
          var x0 = hv() * 128, am = 2 + hv() * 7, fr = 0.002 + hv() * 0.006, ph = hv() * 6, lw = 0.6 + hv() * 2.4;
          cx.strokeStyle = "rgba(" + (120 + hv() * 40 | 0) + "," + (92 + hv() * 30 | 0) + "," + (55 + hv() * 20 | 0) + "," + (0.18 + hv() * 0.35) + ")"; cx.lineWidth = lw; cx.beginPath();
          for (var y = 0; y <= 2048; y += 16) { var x = x0 + am * Math.sin(y * fr + ph) + 1.5 * Math.sin(y * 0.031 + i); if (y === 0) cx.moveTo(x, y); else cx.lineTo(x, y); }
          cx.stroke();
        }
        for (var i2 = 0; i2 < 3000; i2++) { cx.fillStyle = "rgba(90,70,40," + (hv() * 0.08) + ")"; cx.fillRect(hv() * 128, hv() * 2048, 1, 2 + hv() * 10); }
        return cv;
      })();
      var LAMES = ["#B3A06F", "#A59362", "#BCA97A", "#A99766", "#B6A473"].map(function (c, k) {
        var t = new T.CanvasTexture(VEINE); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
        t.repeat.set(1 / 0.115, 1 / 2.2); t.offset.set(k * 0.37, k * 0.29);
        var b2 = new T.CanvasTexture(VEINE); b2.wrapS = b2.wrapT = T.RepeatWrapping; b2.repeat.copy(t.repeat); b2.offset.copy(t.offset);
        var m = new T.MeshStandardMaterial({ color: c, map: t, bumpMap: b2, bumpScale: 0.6, roughness: 0.86, metalness: 0, envMapIntensity: 0.35 });
        m.userData.uv = true; return m;
      });   // un fil continu par lame : la photo de pin dessinait des lames dans les lames (audit n°9)   // pin traité autoclave classe 4 : brun-vert (audit n°4)
      var POTEAU = ["#A39266", "#9A8A5E"].map(function (c, k) { return V.matiere("chenefil", c, { cle: "poteau" + k, tourne: true }); });   // le poteau : un fil continu, en long (la photo de pin montre des lames, audit n°9)
      var BETON = V.matiere("beton", "#ABA79E", { cle: "scellement" }), CHAP = V.matiere("metalpeint", "#3C3E3B", { cle: "chapeau" });
      var NOEUD = V.matiere("chene", "#6E5634", { cle: "noeud" }), VIS = V.matiere("acier", "#8E9294", { cle: "vis" });
      var GALVA = V.matiere("acier", "#B8BCBE", { cle: "equerre" }), ETAI = V.matiere("chene", "#B39069", { cle: "etai" });
      var TAS = V.matiere("enduit", "#5B4330", { cle: "deblai" }), TROU = V.matiere("mat", "#2C2119", { cle: "trou" }), MARQUE = V.matiere("mat", "#F3F1EA", { cle: "marque" });
      var FILc = V.matiere("mat", "#E2702A", { cle: "cordeau" }), PIQc = V.matiere("chene", "#A8865C", { cle: "piquet" });
      var normale = {};   // la normale (vers le jardin) de chaque poteau, pour les étais et les déblais
      pose.panneaux.forEach(function (pn) { [pn.a, pn.b].forEach(function (k) { normale[k] = normale[k] || [pn.nx, -pn.ny]; }); });
      ptsVue = [];
      pose.poteaux.forEach(function (po, k) {
        var c = P2(po.x, po.y), e0 = k === 0 ? 3 : 4, nn = normale[k] || [0, 1];
        ptsVue.push([c[0], c[1], hz], [c[0], c[1], hz + Hp], [c[0] + nn[0] * 1.6, c[1] + nn[1] * 1.6, hz]);   // et l'herbe devant
        // implanter : une marque à la bombe ; creuser : le trou de 30 × 30 et le tas de terre à côté
        var gm = new T.CylinderGeometry(0.05, 0.05, 0.002, 20); gm.rotateX(Math.PI / 2); gm.translate(c[0], c[1], hz + 0.001);
        lot("sol", 1, 1, PLAT).ajouter(gm, MARQUE);
        var gt = A.pave(0.3, 0.3, 0.004); gt.rotateZ(Math.atan2(nn[1], nn[0])); gt.translate(c[0], c[1], hz + 0.0015); lot("sol", 2, e0 - 1, PLAT).ajouter(gt, TROU);
        var gh = new T.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); gh.rotateX(Math.PI / 2); gh.scale(1.1, 0.8, 0.45);
        gh.translate(c[0] + nn[0] * 0.45, c[1] + nn[1] * 0.45, hz); lot("sol", 2, 4).ajouter(gh, TAS);
        // le poteau, son chapeau, le béton bombé au pied
        var gp = A.pave(ep, ep, Hp + 0.03, 0.004); gp.translate(c[0], c[1], hz + (Hp - 0.03) / 2); lot("sol", e0, 9).ajouter(gp, POTEAU[k % 2]);
        var gc = A.pave(ep + 0.012, ep + 0.012, 0.014, 0.003); gc.translate(c[0], c[1], hz + Hp + 0.007); lot("sol", e0, 9).ajouter(gc, CHAP);
        var gb = new T.CylinderGeometry(0.12, 0.155, 0.035, 28); gb.rotateX(Math.PI / 2); gb.translate(c[0], c[1], hz + 0.012); lot("sol", e0, 9).ajouter(gb, BETON);
        function terre(cx, cy, r0, hm, e) {   // la terre remuée : une galette irrégulière, plus foncée que la pelouse (audit n°8)
          var gr = new T.CircleGeometry(r0, 40), pr = gr.attributes.position, sd = (k + 1) * 7.3;
          for (var iv = 1; iv < pr.count; iv++) {
            var av = Math.atan2(pr.getY(iv), pr.getX(iv)), fr = 1 + 0.18 * Math.sin(av * 3 + sd) + 0.1 * Math.sin(av * 7 + sd * 2);
            pr.setX(iv, pr.getX(iv) * fr); pr.setY(iv, pr.getY(iv) * fr);
          }
          var g3 = new T.SphereGeometry(1, 40, 6, 0, Math.PI * 2, 0, Math.PI / 2); g3.rotateX(Math.PI / 2);
          var p3 = g3.attributes.position;
          for (var iv = 0; iv < p3.count; iv++) { var av = Math.atan2(p3.getY(iv), p3.getX(iv)), fr = r0 * (1 + 0.18 * Math.sin(av * 3 + sd) + 0.1 * Math.sin(av * 7 + sd * 2)); p3.setX(iv, p3.getX(iv) * fr); p3.setY(iv, p3.getY(iv) * fr); p3.setZ(iv, p3.getZ(iv) * hm); }
          g3.computeVertexNormals(); g3.translate(cx, cy, hz - hm * 0.35); lot("sol", e, 9).ajouter(g3, TAS);
        }
        terre(c[0], c[1], 0.27, 0.05, e0);
        // les étais : une planche vers le jardin (et une de côté pour le premier poteau), jusqu'à la prise
        var dirs = [nn];
        if (k === 0 && pose.panneaux.length) { var pb = pose.poteaux[pose.panneaux[0].b], cb = P2(pb.x, pb.y), lu = Math.hypot(cb[0] - c[0], cb[1] - c[1]) || 1; dirs.push([(c[0] - cb[0]) / lu, (c[1] - cb[1]) / lu]); }
        dirs.forEach(function (dv) {
          var dx = 0.85, dz = 1.15, lg = Math.hypot(dx, dz), ge = A.pave(lg, 0.08, 0.022, 0.003);
          ge.rotateY(-Math.atan2(dz, dx)); ge.rotateZ(Math.atan2(-dv[1], -dv[0]));
          ge.translate(c[0] + dv[0] * (ep / 2 + 0.011 + dx / 2), c[1] + dv[1] * (ep / 2 + 0.011 + dx / 2), hz + dz / 2 + 0.03);
          lot("sol", e0, 5).ajouter(ge, ETAI);
          pavePlat(lot("sol", e0, 5), PIQc, [po.x + dv[0] * (ep * 50 + 95), po.y - dv[1] * (ep * 50 + 95)], 0.035, 0.035, hz - 0.1, 0.32, 0, 0.003);
          var pq = P2(po.x + dv[0] * (ep * 50 + 95), po.y - dv[1] * (ep * 50 + 95)); terre(pq[0], pq[1], 0.07, 0.02, e0);   // le piquet enfoncé à la masse
        });
      });
      // les panneaux : cadre de 45 mm, lames horizontales emboîtées, à 5 cm du sol ; deux équerres de chaque côté
      pose.panneaux.forEach(function (pn, k) {
        var a = P2(pose.poteaux[pn.a].x, pose.poteaux[pn.a].y), b = P2(pose.poteaux[pn.b].x, pose.poteaux[pn.b].y);
        var lu = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / lu, (b[1] - a[1]) / lu], w = lu - ep - 0.01;
        if (w < 0.1) return;
        var MM = new T.Matrix4().makeBasis(new T.Vector3(u[0], u[1], 0), new T.Vector3(-u[1], u[0], 0), new T.Vector3(0, 0, 1))
          .setPosition(a[0] + u[0] * (ep / 2 + 0.005), a[1] + u[1] * (ep / 2 + 0.005), hz);
        var BL = boisFil(Math.abs(u[0]) >= Math.abs(u[1]) ? 0 : 1), lt = lot("sol", 4, 9), cad = BL[(k + 1) % 3], z0 = K.sol / 100, z1 = z0 + K.haut / 100, f = 0.045;
        function bt(mat, x0, x1, y0, y1, za, zb, r) { var g = A.pave(x1 - x0, y1 - y0, zb - za, r || 0.002); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (za + zb) / 2); lt.ajouter(g, mat, MM); }
        var cadV = boisFil(2)[(k + 1) % 3]; bt(cadV, 0, f, -f / 2, f / 2, z0, z1); bt(cadV, w - f, w, -f / 2, f / 2, z0, z1);
        bt(cad, f, w - f, -f / 2, f / 2, z0, z0 + f); bt(cad, f, w - f, -f / 2, f / 2, z1 - f, z1);
        var nb = Math.round((z1 - z0 - 2 * f) / 0.115), hl = (z1 - z0 - 2 * f) / nb;
        function lame(mat, x0, x1, za, zb, ep, r) {   // une lame sciée : faces planes, chants adoucis (profil extrudé ; A.pave courbait toute la face, d'où l'effet « tube », audit n°10)
          var hh = (zb - za) / 2, he = ep / 2, sh = new T.Shape();
          sh.moveTo(-hh + r, -he); sh.lineTo(hh - r, -he); sh.quadraticCurveTo(hh, -he, hh, -he + r); sh.lineTo(hh, he - r); sh.quadraticCurveTo(hh, he, hh - r, he);
          sh.lineTo(-hh + r, he); sh.quadraticCurveTo(-hh, he, -hh, he - r); sh.lineTo(-hh, -he + r); sh.quadraticCurveTo(-hh, -he, -hh + r, -he);
          var g = new T.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false, curveSegments: 3 });
          g.rotateY(Math.PI / 2); g.translate(x0, 0, (za + zb) / 2); lt.ajouter(g, mat, MM);
        }
        bt(OMBREJ, f, w - f, -0.002, 0.002, z0 + f, z1 - f, 0.0001);   // l'âme sombre derrière les jours : on voit l'ombre entre deux lames, pas le ciel
        for (var j = 0; j < nb; j++) lame(LAMES[(k * 3 + j * 2 + (j >> 1)) % 5], f, w - f, z0 + f + j * hl + 0.002, z0 + f + (j + 1) * hl - 0.002, 0.016 + ((j * 7 + k) % 3) * 0.0008, 0.0015);
        var sn = 97 + k * 31; function hn() { sn = (sn * 16807) % 2147483647; return (sn - 1) / 2147483646; }
        for (var q3 = 0; q3 < 9; q3++) {   // quelques nœuds du pin, sur les deux faces
          var r3 = 0.006 + hn() * 0.01, zj = z0 + f + Math.floor(hn() * nb) * hl + hl / 2 + (hn() - 0.5) * hl * 0.4, xj = f + 0.05 + hn() * (w - 2 * f - 0.1), sd = hn() < 0.5 ? 1 : -1;
          var gk = new T.CylinderGeometry(r3, r3, 0.001, 14); gk.scale(1.5, 1, 1); gk.translate(xj, sd * 0.0084, zj); lt.ajouter(gk, NOEUD, MM);
        }
        [0.35, z1 - 0.35].forEach(function (z) {
          [0.014, 0.036, w - 0.014, w - 0.036].forEach(function (x) { var gv = new T.CylinderGeometry(0.0042, 0.0042, 0.002, 10); gv.translate(x, f / 2 + 0.004, z); lt.ajouter(gv, VIS, MM); });
          [1, -1].forEach(function (sg) {   // les pattes galvanisées, des deux côtés : vissées dans le poteau et dans le cadre (audit n°10)
            var y0 = sg > 0 ? f / 2 : -f / 2 - 0.003, y1 = y0 + 0.003;
            bt(GALVA, -ep / 2 - 0.005, 0.06, y0, y1, z - 0.025, z + 0.025, 0.0008); bt(GALVA, w - 0.06, w + ep / 2 + 0.005, y0, y1, z - 0.025, z + 0.025, 0.0008);
            [-ep / 2 + 0.012, 0.03, 0.05, w - 0.05, w - 0.03, w + ep / 2 - 0.012].forEach(function (x) { var gv = new T.CylinderGeometry(0.0045, 0.0045, 0.003, 12); gv.translate(x, sg * (f / 2 + 0.0045), z + (x < w / 2 ? 0.008 : -0.008)); lt.ajouter(gv, VIS, MM); });
          }); });
      });
      // le cordeau tendu sur chaque côté, entre deux piquets au-delà des poteaux d'about
      var cotes = {};
      pose.panneaux.forEach(function (pn) { (cotes[pn.mur] = cotes[pn.mur] || []).push(pn); });
      Object.keys(cotes).forEach(function (i) {
        var l1 = cotes[i], pa = pose.poteaux[l1[0].a], pb = pose.poteaux[l1[l1.length - 1].b];
        var dx = pb.x - pa.x, dy = pb.y - pa.y, lc = Math.hypot(dx, dy) || 1, ux = dx / lc, uy = dy / lc;
        var o = 5, nx = l1[0].nx, ny = l1[0].ny;   // sur la limite : 5 cm derrière l'axe des poteaux, contre leur face
        var A1 = [pa.x - ux * 40 - nx * o, pa.y - uy * 40 - ny * o], B1 = [pb.x + ux * 40 - nx * o, pb.y + uy * 40 - ny * o], a = P2(A1[0], A1[1]), b = P2(B1[0], B1[1]);
        [A1, B1].forEach(function (q) { pavePlat(lot("sol", 1, 4), PIQc, q, 0.03, 0.03, hz - 0.1, 0.5, 0, 0.003); });
        var gf = A.pave(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.0025, 0.0025); gf.rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0]));
        gf.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, hz + 0.25); lot("sol", 1, 4).ajouter(gf, FILc);
      });
      etapes = [[1, "Implanter"], [2, "Creuser"], [3, "Premier poteau"], [4, "Panneau par panneau"], [5, "Laisser prendre"], [6, "Fini"]];
      depart = 4; vueMurs = d.murs;
    }

    if (!dehors && V.lumiere) V.lumiere(/credence|ruban/.test(slug) ? { soleilI: 1.6, soleilAngle: 0.2, expo: 0.9 } : { soleilI: 2.0, soleilAngle: 0.2 });   // audit n°4 : taches de soleil plus douces ; n°6 : la cuisine moins surexposée
    finir();

    // ------------------------------------------------------------ les vues
    // marges : le texte en haut, les boutons des étapes et des vues en bas
    var contour = info.contour, MARGES = { haut: 0.3, bas: 0.34, cote: 0.04 };
    function ensemble() {
      var v = info.vue(), r = V.cadrer(contour, v.az, v.el, MARGES);
      if (/^(peindre-mur|preparer-mur)$/.test(slug)) r.d *= slug === "peindre-mur" ? 0.68 : 0.84;
      if (slug === "dalles-sable") { r.d *= 0.55; r.el = Math.max(0.35, (r.el || 0.6) - 0.15); }   // l'allée de près : bordure, joints, herbe qui déborde (audit n°9)   // peindre : la bâche et les outils se lisent de plus près (audit n°9)   // la pièce plus grande dans le cadre : le chantier se lit mieux (audit n°5)
      return r;
    }
    function vueDepart() {
      if (slug === "peindre-plafond") {
        var cx = 0, cy = 0; coins.forEach(function (q) { var m = P2(q[0], q[1]); cx += m[0] / coins.length; cy += m[1] / coins.length; });
        return { cible: [cx, cy, hz + 1.45], az: -2.2, el: -0.62, d: 0.05, pres: 0.05, fov: 1.35 };
      }
      if (vueMurs && vueMurs.length) {   // face aux murs concernés, depuis la pièce
        var nx = 0, ny = 0; vueMurs.forEach(function (i) { var R = repere(i); nx += R.ni[0] * R.L; ny += R.ni[1] * R.L; });
        if (Math.hypot(nx, ny) > 0.3) {
          if (slug === "credence-faience") {
            var R = repere(vueMurs[0]), pts = [];
            [pose.t0 / 100 - 0.4, pose.t1 / 100 + 0.4].forEach(function (t) { [0.6, 2.2].forEach(function (z) { [0, 0.7].forEach(function (k) { pts.push([R.o[0] + R.u[0] * t + R.ni[0] * k, R.o[1] + R.u[1] * t + R.ni[1] * k, hz + z]); }); }); });
            return V.cadrer(pts, Math.atan2(ny, nx) + 0.3, 0.22, MARGES);
          }
          var rv = V.cadrer(ptsVue || contour, Math.atan2(ny, nx) + (ptsVue ? 0.35 : 0.45), ptsVue ? 0.26 : 0.42, MARGES);
          if (slug === "cloture-panneaux") { rv.d *= 0.6; rv.el = Math.max(0.12, (rv.el || 0.26) - 0.08); }   // plus près : les lames, leurs jours et le pied des poteaux se lisent (audit n°9)
          return rv;
        }
      }
      return ensemble();
    }
    if (slug === "ruban-led" && cadreSous && cadreSous.length) {   // le ruban est sous les meubles : on le regarde d'en dessous
      var vr = vueDepart();
      vues = [["depart", "Vue 3D", vueDepart], ["sous", "Sous les meubles", function () {   // debout devant le plan de travail, l'œil à 1,15 m, on lève les yeux
        var sg = pose.segments.filter(function (x) { return x.sous; })[0], R = repere(sg.mur), t = (sg.t0 + sg.t1) / 200;
        var c = [R.o[0] + R.u[0] * t + R.ni[0] * 0.8, R.o[1] + R.u[1] * t + R.ni[1] * 0.8, hz + 1.2];
        return { cible: c, az: Math.atan2(R.ni[1], R.ni[0]), el: -0.72, d: 0.05, pres: 0.05, fov: 1.3 }; }]];
    } else vues = slug === "peindre-plafond"
      ? [["dessous", "Vu d'en bas", vueDepart], ["ensemble", "Vue d'ensemble", ensemble]]
      : [["depart", "Vue 3D", vueDepart], ["dessus", "Vu d'en haut", function () { return V.cadrer(info.boite, -Math.PI / 2, 1.5, MARGES); }]];
    if (lePres) vues.unshift(["les", "Les lés de près", function () {   // le raccord du motif et la limite avec le mur nu
      var R = lePres.R, t = lePres.t - 0.15, c = [R.o[0] + R.u[0] * t, R.o[1] + R.u[1] * t, hz + 0.42];   // assez bas pour voir le pied du lé en cours
      return { cible: c, az: Math.atan2(R.ni[1], R.ni[0]) - 0.6, el: 0.3, d: 3.0, fov: 0, pres: 0 };
    }]);
    if (murPres) vues.unshift(["mur", "Le mur de près", function () {   // les défauts à reprendre, en lumière un peu rasante
      var R = murPres.R, t = murPres.t, c = [R.o[0] + R.u[0] * t, R.o[1] + R.u[1] * t, hz + 0.42];
      return { cible: c, az: Math.atan2(R.ni[1], R.ni[0]) - 0.3, el: 0.2, d: 3.6, fov: 0, pres: 0 };
    }]);
    if (/plinthes|parquet|joints-carrelage/.test(slug)) vues.splice(0, 0, ["pres", "De près", function () {   // les joints : on ouvre de près (audit n°4)   // l'angle du fond, au ras du sol
      var vd = vueDepart(), cx = 0, cy = 0; coins.forEach(function (q) { var m = P2(q[0], q[1]); cx += m[0] / coins.length; cy += m[1] / coins.length; });
      var dir = [Math.cos(vd.az || 0), Math.sin(vd.az || 0)], best = null, bs = 1e9;
      coins.forEach(function (q) { var m = P2(q[0], q[1]), sc = (m[0] - cx) * dir[0] + (m[1] - cy) * dir[1]; if (sc < bs) { bs = sc; best = m; } });
      if (coinPres) best = P2(coinPres[0], coinPres[1]);   // le coin où les outils sont posés
      var vx = cx - best[0], vy = cy - best[1], lv = Math.hypot(vx, vy) || 1;
      return { cible: [best[0] + vx / lv * 0.25, best[1] + vy / lv * 0.25, hz + 0.06], az: Math.atan2(vy, vx), el: 0.45, d: 1.35, fov: 0, pres: 0 };
    }]);
    if (slug === "credence-faience" && vueMurs && vueMurs.length) vues.unshift(["credence", "La crédence de près", function () {   // les carreaux, les joints et le plan de travail à hauteur d'yeux (audit n°8)
      var R = repere(vueMurs[0]), t = (pose.t0 + pose.t1) / 200 + 0.25, c = [R.o[0] + R.u[0] * t + R.ni[0] * 0.1, R.o[1] + R.u[1] * t + R.ni[1] * 0.1, hz + 1.3];
      return { cible: c, az: Math.atan2(R.ni[1], R.ni[0]) + 0.5, el: 0.1, d: 3.8, fov: 0, pres: 0 };
    }]);
    if (slug === "ruban-led" && cadreSous && cadreSous.length) vues.unshift(["ruban", "Le ruban de près", function () {   // de face, l'œil juste sous les meubles hauts : le profilé, la lumière sur le mur et le plan (audit n°8)
      var sg = pose.segments.filter(function (x) { return x.sous; })[0], R = repere(sg.mur), t = (sg.t0 + sg.t1) / 200 + 0.2;
      var c = [R.o[0] + R.u[0] * t + R.ni[0] * 0.15, R.o[1] + R.u[1] * t + R.ni[1] * 0.15, hz + 1.3];
      return { cible: c, az: Math.atan2(R.ni[1], R.ni[0]) + 0.5, el: -0.03, d: 3.6, fov: 0, pres: 0 };
    }]);
    return { etapes: etapes, depart: depart, vues: vues, info: info };
  }

  return { exemple: exemple, construire: construire };
})();
