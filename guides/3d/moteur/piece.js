// Le logement dans le moteur 3D : sols, murs épais percés, plinthes, fenêtres (dormant, ouvrants, vitrage, appui,
// poignée), portes (huisserie, battant qui s'ouvre, béquille), plafond, équipements, conduites et meubles.
// Tout part des cotes saisies (logement.js) : rien n'est décoré aux dépens de la géométrie réelle.
// Repère : mètres, x à droite, y vers le haut du plan (y du plan inversé), z vers le haut.
"use strict";
(function () {
  var T = THREE, A = Aplomb3D;
  var EP_PLAN = 0.1;   // épaisseur des murs, vers l'extérieur de la pièce (comme sur le plan)

  var Lot = A.Lot, SOLEIL = [27, 23.5, 18.4], JOUR_VOISIN = [1.5, 1.42, 1.25];

  // Ce qu'on voit par la fenêtre, en profondeur : le ciel, une ligne d'arbres à 35 m, des arbres à 9 m, une haie à
  // 5 m, la pelouse. Chaque plan est une image (fabriquée ici) posée à sa distance derrière la vitre : le shader
  // suit le regard jusqu'à chaque plan, donc les plans proches glissent devant les lointains quand on bouge (parallaxe).
  // Le dessin se répète le long du mur et reste le même d'une fenêtre à l'autre du même mur, comme un vrai jardin.
  var vueDehors = null, VUE_L = 2.6, VUE_H = 2.6;   // (anciennes coordonnées de texture, gardées sur la géométrie)
  // flou (px) : calculé ici, sur les points de l'image finie, et la toile reste en mémoire (willReadFrequently).
  // Un filtre « blur » de la toile, ou des milliers de touches confiées à la carte graphique, figeaient la page
  // quelques secondes après le dessin sur certains téléphones (vu sur le téléphone virtuel, Android 17).
  function flouter(x, N, H, r) {
    var im = x.getImageData(0, 0, N, H), d = im.data, n = r < 1 ? 1 : Math.round(r), tours = r < 1 ? 1 : 2;
    var poids = [], k, i, j, c, somme = 0;
    for (k = -n; k <= n; k++) { poids.push(r < 1 ? (k ? r * r / 2 : 1 - r * r) : 1); somme += poids[poids.length - 1]; }
    var a = new Float32Array(d.length), b = new Float32Array(d.length);
    for (i = 0; i < d.length; i += 4) { var al = d[i + 3] / 255; a[i] = d[i] * al; a[i + 1] = d[i + 1] * al; a[i + 2] = d[i + 2] * al; a[i + 3] = d[i + 3]; }
    for (var t = 0; t < tours; t++) {
      for (j = 0; j < H; j++) for (i = 0; i < N; i++) {   // en largeur : l'image se raccorde à gauche et à droite
        var o = (j * N + i) * 4, s0 = 0, s1 = 0, s2 = 0, s3 = 0;
        for (k = -n; k <= n; k++) { var p = (j * N + (i + k + N) % N) * 4, w = poids[k + n]; s0 += a[p] * w; s1 += a[p + 1] * w; s2 += a[p + 2] * w; s3 += a[p + 3] * w; }
        b[o] = s0 / somme; b[o + 1] = s1 / somme; b[o + 2] = s2 / somme; b[o + 3] = s3 / somme;
      }
      for (j = 0; j < H; j++) for (i = 0; i < N; i++) {   // en hauteur : les bords se prolongent
        var o2 = (j * N + i) * 4, u0 = 0, u1 = 0, u2 = 0, u3 = 0;
        for (k = -n; k <= n; k++) { var q = (Math.max(0, Math.min(H - 1, j + k)) * N + i) * 4, w2 = poids[k + n]; u0 += b[q] * w2; u1 += b[q + 1] * w2; u2 += b[q + 2] * w2; u3 += b[q + 3] * w2; }
        a[o2] = u0 / somme; a[o2 + 1] = u1 / somme; a[o2 + 2] = u2 / somme; a[o2 + 3] = u3 / somme;
      }
    }
    for (i = 0; i < d.length; i += 4) { c = a[i + 3] / 255; d[i] = c ? a[i] / c : 0; d[i + 1] = c ? a[i + 1] / c : 0; d[i + 2] = c ? a[i + 2] / c : 0; d[i + 3] = a[i + 3]; }
    x.putImageData(im, 0, 0);
  }
  function couche(N, H, flou, dessin) {
    var c = document.createElement("canvas"); c.width = N; c.height = H;
    var x = c.getContext("2d", { willReadFrequently: true }), s = 7 + N + H;
    function h() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    function rond(px, py, rx, ry, coul) {   // dessiné trois fois : l'image se raccorde à gauche et à droite
      x.fillStyle = coul;
      for (var k = -1; k <= 1; k++) { x.beginPath(); x.ellipse(px + k * N, py, rx, ry, 0, 0, 6.3); x.fill(); }
    }
    dessin(x, h, rond, N, H);
    if (flou) flouter(x, N, H, flou);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4;
    return t;
  }
  function arbre(x, h, rond, N, cx, cy, R, bas, sombre) {   // un tronc, des branches, le feuillage par petites touches
    x.strokeStyle = sombre ? "#5E4C3E" : "#6B5646"; x.lineCap = "round";
    for (var k = -1; k <= 1; k++) {
      x.lineWidth = R * 0.08; x.beginPath(); x.moveTo(cx + k * N, bas); x.lineTo(cx + k * N + 3, cy + R * 0.2); x.stroke();
      x.lineWidth = R * 0.035;
      [[-0.5, -0.1], [0.45, -0.2], [0.1, -0.55]].forEach(function (b) { x.beginPath(); x.moveTo(cx + k * N + 2, cy + R * 0.45); x.lineTo(cx + k * N + b[0] * R, cy + b[1] * R); x.stroke(); });
    }
    for (var i = 0; i < 620; i++) {
      var an = h() * 6.283, rr = Math.sqrt(h()) * R, px = cx + Math.cos(an) * rr * 1.08, py = cy + Math.sin(an) * rr * 0.86;
      var jour = 0.5 - (Math.cos(an) * 0.45 + Math.sin(an) * 0.75) * rr / R * 0.5 + (h() - 0.5) * 0.5;   // le soleil vient du haut, à gauche
      jour = Math.max(0, Math.min(1, jour)) * (sombre ? 0.8 : 1);
      rond(px, py, R * (0.035 + h() * 0.06), R * (0.025 + h() * 0.04), "rgba(" + Math.round(52 + jour * 112) + "," + Math.round(86 + jour * 104) + "," + Math.round(40 + jour * 52) + "," + (0.75 + h() * 0.25) + ")");
    }
  }
  function dehors() {
    if (vueDehors) return vueDehors;
    // à 35 m : une ligne d'arbres voilée par l'air (30 m de large, 14 m de haut)
    var loin = couche(512, 256, 3, function (x, h, rond, N, H) {
      for (var i = 0; i < 70; i++) rond(h() * N, H * (0.62 + h() * 0.2), 14 + h() * 22, 12 + h() * 20, "rgba(" + Math.round(150 + h() * 25) + "," + Math.round(176 + h() * 22) + "," + Math.round(142 + h() * 20) + ",0.9)");
      x.fillStyle = "rgba(160,184,146,0.95)"; x.fillRect(0, H * 0.78, N, H * 0.22);
    });
    // à 9 m : trois arbres (9 m de large, 8 m de haut)
    var arbres = couche(512, 512, 0.6, function (x, h, rond, N, H) {
      arbre(x, h, rond, N, 80, 200, 120, H, true); arbre(x, h, rond, N, 270, 170, 140, H, false); arbre(x, h, rond, N, 440, 215, 108, H, true);
    });
    // à 5 m : une haie basse (4 m de large, 1,1 m de haut)
    var haie = couche(512, 128, 0.8, function (x, h, rond, N, H) {
      for (var i = 0; i < 420; i++) { var j = h(), y = H * (0.25 + h() * 0.75); rond(h() * N, y, 6 + h() * 9, 5 + h() * 7, "rgba(" + Math.round(50 + j * 85) + "," + Math.round(90 + j * 85) + "," + Math.round(42 + j * 42) + ",0.95)"); }
    });
    vueDehors = new T.ShaderMaterial({
      uniforms: { loin: { value: loin }, arbres: { value: arbres }, haie: { value: haie }, zSol: { value: -0.25 } },
      // la coupe (un niveau à la fois) tranche aussi la vue par la fenêtre
      clipping: true,
      vertexShader: "#include <clipping_planes_pars_vertex>\nvarying vec3 vP; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}",
      fragmentShader: [
        "#include <clipping_planes_pars_fragment>",
        "uniform sampler2D loin; uniform sampler2D arbres; uniform sampler2D haie; uniform float zSol; varying vec3 vP; varying vec3 vN;",
        // un plan vertical à la distance D derrière la vitre, W de large et Ht de haut par motif, posé sur le sol
        "vec4 plan(sampler2D t, vec3 v, float dn, vec3 Tg, float D, float W, float Ht, float dec) {",
        "  vec3 h = vP + v * (D / dn); float z = (h.z - zSol) / Ht; if (z > 1.0 || z < 0.0) return vec4(0.0);",
        "  return texture2D(t, vec2(dot(h, Tg) / W + dec, z)); }",
        "void main(){",
        "  #include <clipping_planes_fragment>",
        "  vec3 N = normalize(vN), v = vP - cameraPosition; float dn = max(dot(v, -N), 1e-3); vec3 d = normalize(v);",
        "  vec3 Tg = normalize(cross(vec3(0.0, 0.0, 1.0), N));",
        // le ciel, puis la pelouse (de plus en plus claire au loin)
        "  vec3 c = mix(vec3(0.95, 0.96, 0.93), vec3(0.6, 0.74, 0.9), smoothstep(0.0, 0.6, d.z));",
        "  if (d.z < 0.0) { float far = clamp((zSol - cameraPosition.z) / d.z / 40.0, 0.0, 1.0); c = mix(vec3(0.42, 0.55, 0.27), vec3(0.62, 0.72, 0.5), far); }",
        "  vec4 a = plan(loin, v, dn, Tg, 35.0, 30.0, 14.0, 0.0); c = mix(c, a.rgb, a.a);",
        "  a = plan(arbres, v, dn, Tg, 9.0, 9.0, 8.0, 0.37); c = mix(c, a.rgb, a.a);",
        "  a = plan(haie, v, dn, Tg, 5.0, 4.0, 1.1, 0.71); c = mix(c, a.rgb, a.a);",
        "  gl_FragColor = vec4(c * 1.75, 1.0);",
        "  #include <tonemapping_fragment>",
        "  #include <colorspace_fragment>",
        "}"].join("\n")
    });
    vueDehors.userData.sansOmbre = true; vueDehors.userData.uv = true;
    return vueDehors;
  }

  // Le jardin des décors (decor/piece.js : une image calculée, haie et arbres), vu à travers la vitre : elle est posée
  // 7 m derrière le mur et suit le regard. uv de la vitre : x, le décalage de ce mur (pas deux fois le même arbre) ;
  // y, l'altitude du sol de la pièce.
  function jardin(M) {
    if (M.vueJardin) return M.vueJardin;
    var t = new T.Texture(); t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.anisotropy = 4;
    var m = new T.ShaderMaterial({
      uniforms: { t: { value: t }, pl: { value: 0 } }, clipping: true,
      vertexShader: "#include <clipping_planes_pars_vertex>\nvarying vec3 vP; varying vec3 vN; varying vec2 vU; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}",
      fragmentShader: [
        "#include <clipping_planes_pars_fragment>", "uniform sampler2D t; uniform float pl; varying vec3 vP; varying vec3 vN; varying vec2 vU;",
        "void main(){", "  #include <clipping_planes_fragment>",
        "  vec3 N = normalize(vN), rd = normalize(vP - cameraPosition), Tg = normalize(cross(vec3(0.0, 0.0, 1.0), N));",
        "  vec3 q = vP + rd * (7.0 / max(dot(rd, -N), 0.2)); vec2 u = vec2(dot(q, Tg) / 14.8 + vU.x, clamp((q.z - vU.y - 1.1) / 9.25 + 0.5, 0.01, 0.99));",
        "  vec3 k = pow(texture2D(t, u, 1.0).rgb, vec3(2.2)) * pl * 0.62; gl_FragColor = vec4(mix(k, vec3(1.35, 1.4, 1.35), 0.08), 1.0);",
        "  #include <tonemapping_fragment>", "  #include <colorspace_fragment>", "}"].join("\n")
    });
    m.userData.sansOmbre = true; m.userData.uv = true;
    A.charger("decor/piece").then(function (d) {
      if (!d) return;
      var im = new Image(); im.onload = function () { t.image = im; t.needsUpdate = true; m.uniforms.pl.value = d.plafond; M.redessiner(); }; im.src = d.fenetre;
    });
    return (M.vueJardin = m);
  }

  // L'ombre de contact d'un meuble : le sol est plus sombre sous lui et tout autour, là où il cache le jour. Une plaque
  // posée au ras du sol, noire, de moins en moins opaque vers ses bords (l'image du dégradé est fabriquée ici).
  var matContact = {};
  // L'ombre douce de la maquette sur la table : la forme de ses pièces (un logement en L a une ombre en L), floutée.
  // Une seule toile, redessinée à chaque construction. contours : [[x, y]…] (m) ; b : la boîte qui les entoure.
  function ombreSol(M, contours, b, force) {
    var marge = 1.6, N = 256, S = matContact.sol; if (!S) { S = matContact.sol = { c: document.createElement("canvas") }; S.c.width = S.c.height = N; S.t = new T.CanvasTexture(S.c); S.m = new T.MeshBasicMaterial({ color: 0x1a120a, map: S.t, transparent: true, depthWrite: false }); S.m.userData.sansOmbre = true; S.m.userData.uv = true; }
    var w = b.max.x - b.min.x + 2 * marge, h = b.max.y - b.min.y + 2 * marge, kx = N / w, ky = N / h, x = S.c.getContext("2d");
    x.clearRect(0, 0, N, N); x.filter = "blur(" + Math.round(0.42 * Math.min(kx, ky)) + "px)"; x.lineJoin = "round"; x.fillStyle = x.strokeStyle = "#000"; x.beginPath();
    contours.forEach(function (c) { c.forEach(function (q, i) { var X = (q[0] - b.min.x + marge) * kx, Y = (b.max.y + marge - q[1]) * ky; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.closePath(); });
    x.lineWidth = 0.55 * Math.min(kx, ky); x.fill(); x.stroke(); x.filter = "none"; S.t.needsUpdate = true; S.m.opacity = force;
    var m = new T.Mesh(new T.PlaneGeometry(w, h), S.m); m.position.set((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, 0); m.userData = { matiere: S.m, ras: true }; m.renderOrder = -1; return m;
  }
  function contact(M, w, d, force) {
    var cle = String(force);
    if (!matContact.tex) {
      var N = 64, c = document.createElement("canvas"); c.width = c.height = N;
      var x = c.getContext("2d"), im = x.createImageData(N, N), r = 0.3, bord = 0.78;
      for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
        var u = Math.abs((i + 0.5) / N * 2 - 1), v = Math.abs((j + 0.5) / N * 2 - 1);
        var qx = Math.max(u - (bord - r), 0), qy = Math.max(v - (bord - r), 0), dist = Math.sqrt(qx * qx + qy * qy) - r;   // distance au bord du meuble
        var a = Math.max(0, Math.min(1, (0.22 - dist) / 0.47)); a = a * a * (3 - 2 * a);
        im.data[(j * N + i) * 4 + 3] = Math.round(a * 255);
      }
      x.putImageData(im, 0, 0);
      matContact.tex = new T.CanvasTexture(c);
    }
    if (!matContact[cle]) {
      var m = new T.MeshBasicMaterial({ color: 0x1a120a, map: matContact.tex, transparent: true, opacity: force, depthWrite: false });
      m.userData.sansOmbre = true; m.userData.uv = true; matContact[cle] = m;
    }
    var g = new T.PlaneGeometry(w / 0.78, d / 0.78); g.translate(0, 0, 0.017);
    return M.maille(g, matContact[cle], { ombre: false, recoit: false, ras: true });
  }

  // o : { eclate: écart (m) ajouté entre les niveaux, sansMeubles: true, sansDeco: true, geste: true (vue « à tes cotes »
  // d'un tutoriel : l'éclairage et les matières d'un schéma, sans motif ni décoration) }
  // Les meubles et la décoration d'une pièce, réunis par matière : un seul objet à dessiner au lieu de dix. Ce qui s'ouvre, ce qui
  // s'efface avec un mur et ce qui est transparent reste à part ; les modèles de la bibliothèque arrivent plus tard, entiers.
  var FONDUS = { matiere: 1, zmin: 1, objet: 1, plafond: 1, ras: 1, ombre: 1, recoit: 1, cache: 1 };   // (cache : ce qui ne fait que de l'ombre)
  // Posé en miroir : ses triangles tournent à l'envers (le moteur le corrige pour un objet, pas dans un lot).
  function retourner(g) {
    if (g.index) { var q = g.index.array, k, t; for (k = 0; k < q.length; k += 3) { t = q[k]; q[k] = q[k + 1]; q[k + 1] = t; } return g; }
    Object.keys(g.attributes).forEach(function (n) { var a = g.attributes[n], r = a.array, s = a.itemSize, i, j, t; for (i = 0; i < r.length; i += 3 * s) for (j = 0; j < s; j++) { t = r[i + j]; r[i + j] = r[i + s + j]; r[i + s + j] = t; } });
    return g;
  }
  function fondre(M, gp) {
    var tas = {}; gp.updateMatrixWorld(true);
    var inv = new T.Matrix4().copy(gp.matrixWorld).invert();
    (function aller(x) {
      var u = x.userData || {};
      if (x !== gp && !x.isMesh && (u.groupe || u.plan || u.element || u.ouvre || u.glisse || u.base)) return;
      x.children.forEach(aller);
      if (!x.isMesh || x.isInstancedMesh || x.children.length || Array.isArray(x.material)) return;
      var m = x.material, g = x.geometry;
      if (!m.isMeshStandardMaterial || m.transparent || m.transmission || !u.matiere || u.matiere !== m || !Object.keys(u).every(function (k) { return FONDUS[k] || u[k] == null; })) return;
      var noms = Object.keys(g.attributes).sort(); if (!g.attributes.position || !g.attributes.normal || g.morphAttributes.position || noms.some(function (k) { return g.attributes[k].isInterleavedBufferAttribute; })) return;
      var cle = [m.uuid, x.castShadow, x.receiveShadow, x.renderOrder, !!u.objet, !!u.plafond, !!u.ras, !!u.cache, !!g.index, noms.map(function (k) { return k + g.attributes[k].itemSize + g.attributes[k].array.constructor.name; }).join()].join("|");
      (tas[cle] = tas[cle] || []).push(x);
    })(gp);
    Object.keys(tas).forEach(function (k) {
      var l = tas[k]; if (l.length < 2) return;
      var gs = l.map(function (x) { var g = x.geometry.clone(), m4 = new T.Matrix4().multiplyMatrices(inv, x.matrixWorld); g.applyMatrix4(m4); return m4.determinant() < 0 ? retourner(g) : g; }), g = T.BufferGeometryUtils.mergeGeometries(gs);
      gs.forEach(function (q) { q.dispose(); }); if (!g) return;
      var d = {}, u = l[0].userData; Object.keys(u).forEach(function (q) { d[q] = u[q]; }); d.zmin = Math.min.apply(0, l.map(function (x) { return x.userData.zmin == null ? 1e9 : x.userData.zmin; })); if (d.zmin > 1e8) delete d.zmin;
      d.ombre = l[0].castShadow; d.recoit = l[0].receiveShadow;
      gp.add(M.maille(g, u.matiere, d)).children[gp.children.length - 1].renderOrder = l[0].renderOrder;
      l.forEach(function (x) { x.parent.remove(x); x.geometry.dispose(); });
    });
  }

  function construire(M, l, quoi, o) {
    var Lg = window.Logement; o = o || {};
    var parEtage = /^etage:/.test(quoi || "") ? +quoi.slice(6) : null;
    var parNiveau = /^niveau:/.test(quoi || "") ? quoi.slice(7) : null;   // logement assemblé : un niveau (maison.js)
    var pieces = quoi === "maison" ? l.pieces : parNiveau ? l.pieces.filter(function (p) { return p.n === parNiveau; }) : parEtage != null ? l.pieces.filter(function (p) { return (p.etage || 0) === parEtage; }) : l.pieces.filter(function (p) { return p.id === quoi; });
    if (!pieces.length && l.pieces.length) pieces = [l.pieces[0]];
    if (!pieces.length) return null;
    var seule = pieces.length === 1 && quoi !== "maison" && parEtage == null && !parNiveau;
    // logement assemblé : niveaux (ordre, altitude), éléments (escaliers, trémies, poteaux, gaines)
    var B = l.bati || null, ordres = {}, rang = {};
    if (B) B.niveaux.slice().sort(function (a, b) { return a.ordre - b.ordre; }).forEach(function (n, i) { ordres[n.id] = n; rang[n.id] = i; });
    function zDe(p) { return Lg.niveauZ(l, p) + (o.eclate && p.n != null && rang[p.n] != null ? rang[p.n] * o.eclate : 0); }
    // une pièce regardée seule : des murs de 16 cm, coupés net comme sur une maquette d'architecte ; plusieurs pièces :
    // l'épaisseur du plan, car chaque pièce apporte déjà son côté de la cloison
    var EP = seule ? 0.16 : EP_PLAN, sansPlinthes = !!o.sansPlinthes;   // sans plinthes : vue « à tes cotes » d'un sol ou des plinthes
    // épaisseur d'un côté de pièce (m) : celle du plan assemblé (moitié d'une cloison partagée, mur extérieur entier) ;
    // 0 pour un côté ouvert (espace ouvert, sans mur)
    function epCote(p, i) {
      if (!p.derive || !p.epMurs) return EP;
      if (p.ouverts && p.ouverts[i]) return 0;
      var e = p.epMurs[i];
      // épaisseur pas encore connue (pièce reprise d'un ancien plan) : on montre quand même un mur, mince
      if (!(e > 0)) { if (p.sortes && p.sortes[i] === "limite") return 0; var v = p.sortes && p.sortes[i] === "exterieur" ? 0.2 : 0.035; return seule ? Math.max(EP, v) : v; }
      return seule ? Math.max(EP, e / 100) : Math.max(0.01, e / 100);
    }
    function epTotal(p, i) { return p.derive && p.epTotaux && p.epTotaux[i] > 0 && !seule ? p.epTotaux[i] / 100 : epCote(p, i); }
    // vue « En l'état » : les pièces scannées, telles que photographiées (sinon, rien à montrer : vue « Conception »)
    if (o.etat && pieces.some(aUnEtat)) return construireEtat(M, Lg, pieces.filter(aUnEtat), zDe, seule);
    M.vider();

    var BLANC = M.matiere("laque", "#F1EFEA"), TRANCHE = M.matiere("mat", "#EFECE6"), VITRE = M.matiere("verre", "#DCE9EC");
    VITRE.userData.sansOmbre = true;
    var INOX = M.matiere("inox", "#C9CACD"), SEUIL = M.matiere("acier", "#B9B6AE"), DALLE = M.matiere("mat", "#D9D5CC");
    var zone = new T.Box3(), fenetres = [], centres = [], solMoyen = [0, 0, 0], nbSols = 0, contour = [];
    var lin = function (c) { var v = A.rvb(c); return [Math.pow(v[0], 2.2), Math.pow(v[1], 2.2), Math.pow(v[2], 2.2)]; };
    var calcul = null, calculs = [];   // de quoi calculer la lumière qui rebondit dans chaque pièce (rebonds.js)
    var exemples = [], beau = !o.geste;   // le rendu « photo » d'une pièce ou d'un logement
    A.finesse = beau && pieces.length > 2 ? 0.6 : 1;
    if (beau) { TRANCHE = M.matiere("mat", "#D9D4CA", { cle: "tranche" }); DALLE = M.matiere("mat", "#C9C3B8", { cle: "assise" }); TRANCHE.userData.dehors = DALLE.userData.dehors = true; BLANC = M.matiere("laque", "#E9E6DF", { cle: "menuiserie" }); }

    function matSol(p) {
      if (beau) {
        var mo = Lg.motifDe(p, "sol"), m0 = Lg.murs(p)[0], lx = Math.abs(m0.ux) >= Math.abs(m0.uy);
        return M.matiere(mo.famille, mo.couleur, { tourne: mo.sens && (p.sensSol ? (p.sensSol === "parallele") === lx : true) });
      }
      var t = Lg.solDe(p), c = p.couleurSol || Lg.COULEURS_SOL[t], tourne = false;
      // les lames : le long du mur A (« parallele ») ou en travers ; sans choix, dans la longueur du plan
      if (t === "parquet" || t === "lino") { var mA = Lg.murs(p)[0], leLongDeX = Math.abs(mA.ux) >= Math.abs(mA.uy); tourne = p.sensSol ? (p.sensSol === "parallele") === leLongDeX : true; }
      var f = { parquet: "parquet", carrelage: "carrelage", beton: "beton", moquette: "boucle", lino: "plastique", herbe: "herbe", dalles: "dalles" }[t] || "parquet";
      var rv = A.rvb(c); solMoyen[0] += rv[0]; solMoyen[1] += rv[1]; solMoyen[2] += rv[2]; nbSols++;
      // (les carrés de photo répétés des versions 0.85 à 0.90, p.textures, ne sont plus posés : la vue « Conception »
      // montre les réglages choisis, la vue « En l'état » les surfaces entières reconstruites, p.etat)
      return M.matiere(f, c, { tourne: tourne });
    }
    function matMur(p, i) {
      if (beau) { var mo = Lg.motifDe(p, "murs"); return M.matiere(mo.famille, mo.couleur); }
      var f = { peinture: "mur", enduit: "enduit", papier: "mur", pierre: "pierre", brique: "brique", bois: "chene" }[p.matiereMurs] || "mur";
      return M.matiere(f, p.couleurMurs || "#EDE8DE");
    }

    pieces.forEach(function (p) {
      var hz = zDe(p), H = (p.hauteur || 0) / 100, ext = p.type === "exterieur" || !H;
      var P2 = function (x, y) { return [(p.x + x) / 100, -(p.y + y) / 100]; };
      var pts = p.coins.map(function (c) { return P2(c.x, c.y); });
      pts.forEach(function (q) { zone.expandByPoint(new T.Vector3(q[0], q[1], hz)); zone.expandByPoint(new T.Vector3(q[0], q[1], hz + H)); });
      pts.forEach(function (q) { contour.push([q[0], q[1], hz]); if (H) contour.push([q[0], q[1], hz + H]); });
      var gp = new T.Group(); gp.name = "piece-" + p.id; gp.userData.piece = p.id; M.racine.add(gp);
      if (beau && !ext) gp.userData.lieu = p.id;
      calcul = null;

      // --- le sol : une dalle de 6 cm, le revêtement dessus (coordonnées de texture en mètres), la tranche claire
      var forme = new T.Shape(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }));
      // trous : un bloc posé dans la pièce (p.trous), une trémie dans ce plancher (sol) ou dans celui du dessus (plafond)
      var formePlafond = new T.Shape(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }));
      function chemin(qs) { var t = new T.Path(); qs.forEach(function (q, i) { if (i) t.lineTo(q[0], q[1]); else t.moveTo(q[0], q[1]); }); t.closePath(); return t; }
      (p.trous || []).forEach(function (tr) { var qs = tr.map(function (c) { return P2(c.x, c.y); }); forme.holes.push(chemin(qs)); formePlafond.holes.push(chemin(qs)); });
      if (B && p.n) {
        var dessus = null; B.niveaux.forEach(function (n) { if (ordres[p.n] && n.ordre > ordres[p.n].ordre && (!dessus || n.ordre < dessus.ordre)) dessus = n; });
        B.elements.forEach(function (e) {
          if (e.type !== "tremie" || !(e.n === p.n || (dessus && e.n === dessus.id)) || !Lg.dedans(p, e.x - p.x, e.y - p.y)) return;
          // le trou reste dans la pièce : un escalier posé contre le mur a souvent sa trémie qui mord dessus
          var qs = dansQuad(pts, coinsElement(e).map(function (c) { return P2(c[0] - p.x, c[1] - p.y); })); if (qs.length < 3) return;
          (e.n === p.n ? forme : formePlafond).holes.push(chemin(qs));
        });
      }
      var gs = new T.ExtrudeGeometry(forme, { depth: 0.06, bevelEnabled: false, curveSegments: 1 });
      gs.translate(0, 0, hz - 0.06);
      // le dessus garde ses coordonnées (x, y) en mètres ; le dessous et la tranche prennent la matière de dalle
      var sol = new T.Mesh(gs, [matSol(p), ext ? matSol(p) : DALLE]);
      sol.castShadow = !ext; sol.receiveShadow = true; sol.userData = { matiere: sol.material, ras: true, zmin: hz - 0.06 };
      // faces : groupe 0 = les deux grandes faces, groupe 1 = la tranche ; on sépare le dessous (vers le bas)
      gp.add(sol);
      if (ext) return;

      // la dalle porteuse : elle dépasse sous les murs. Là où un mur est caché, on voit son assise claire, puis la tranche.
      var mrs = Lg.murs(p);
      if (mrs.length === pts.length) {
        var ed = (p.etage || 0) > 0 ? 0.06 : 0.12, np = pts.length;
        var large = pts.map(function (q, i) {
          var i1 = (i + np - 1) % np, m1 = mrs[i1], m2 = mrs[i], e1 = epCote(p, i1), e2 = epCote(p, i);
          if (Math.abs(e1 - e2) < 1e-4) { var k = Math.max(0.3, 1 + m1.nx * m2.nx + m1.ny * m2.ny); return new T.Vector2(q[0] - (m1.nx + m2.nx) * e1 / k, q[1] + (m1.ny + m2.ny) * e1 / k); }
          // épaisseurs différentes : intersection des deux bords décalés
          var a1 = [pts[i1][0] - m1.nx * e1, pts[i1][1] + m1.ny * e1], d1 = [m1.ux, -m1.uy], a2 = [q[0] - m2.nx * e2, q[1] + m2.ny * e2], d2 = [m2.ux, -m2.uy];
          var den = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(den) < 1e-6) return new T.Vector2(a2[0], a2[1]);
          var t = ((a2[0] - a1[0]) * d2[1] - (a2[1] - a1[1]) * d2[0]) / den, X = a1[0] + d1[0] * t, Y = a1[1] + d1[1] * t;
          if (Math.hypot(X - q[0], Y - q[1]) > 3 * Math.max(e1, e2) + 0.01) return new T.Vector2(a2[0], a2[1]);
          return new T.Vector2(X, Y);
        });
        var fd = new T.Shape(large); fd.holes = forme.holes.slice();   // la dalle est percée comme le sol (trémie, bloc posé dedans)
        var gd = new T.ExtrudeGeometry(fd, { depth: ed, bevelEnabled: false, curveSegments: 1 });
        gd.translate(0, 0, hz - 0.004 - ed);
        var dalle = new T.Mesh(gd, [TRANCHE, DALLE]);
        dalle.castShadow = false; dalle.receiveShadow = true; dalle.userData = { matiere: dalle.material, ras: true, zmin: hz - 0.004 - ed };
        gp.add(dalle);
      }

      var cx = pts.reduce(function (s, q) { return s + q[0]; }, 0) / pts.length, cy = pts.reduce(function (s, q) { return s + q[1]; }, 0) / pts.length;
      centres.push({ aire: Math.abs(aireDe(pts)), nom: p.nom, id: p.id, z: hz, H: H, c: [cx, cy], etage: p.etage || 0, n: p.n || null, niveau: p.niveauNom || null });

      // --- le plafond : vu seulement de dessous (visite) ; sa copie invisible arrête le soleil (il n'entre que par les fenêtres)
      // le contour repoussé de e dans les murs
      var elargi = function (e) {
        var mus = Lg.murs(p), nm = mus.length, s = new T.Shape(pts.map(function (q, i) {
          var a = mus[(i + nm - 1) % nm], b = mus[i], k = e / Math.max(0.35, 1 + a.nx * b.nx + a.ny * b.ny); return new T.Vector2(q[0] - (a.nx + b.nx) * k, q[1] + (a.ny + b.ny) * k);
        })); s.holes = formePlafond.holes; return s;
      };
      var gpl = new T.ShapeGeometry(beau ? elargi(0.02) : formePlafond); gpl.translate(0, 0, hz + H - (beau ? 0.003 : 0));   // (il entre de 2 cm dans les murs : pas de jour au joint)
      // tournée vers le bas
      var idx = gpl.index.array; for (var q0 = 0; q0 < idx.length; q0 += 3) { var s0 = idx[q0 + 1]; idx[q0 + 1] = idx[q0 + 2]; idx[q0 + 2] = s0; }
      gpl.computeVertexNormals();
      var aFenetre = p.ouvertures.some(function (op) { return op.type === "fenetre" || op.type === "porte-fenetre"; });
      if (beau) {
        var adouci = function (c, part) { var v = lin(c), g = (v[0] + v[1] + v[2]) / 3; return v.map(function (x) { return (x * part + g * (1 - part)) * 0.88; }); };
        calcul = { pts: pts, z: hz, H: H, fenetres: [], boites: [], lampes: [], pas: seule ? 0.4 : 0.45, vox: seule ? 0.35 : 0.42, marge: 0.16,
          albedo: { sol: adouci(Lg.motifDe(p, "sol").couleur, 0.6), mur: adouci(Lg.motifDe(p, "murs").couleur, 0.85), plafond: adouci(Lg.motifDe(p, "plafond").couleur, 0.9) } };
        calculs.push({ id: p.id, desc: calcul, aire: Math.abs(aireDe(pts)), lampes: A.Habillage ? A.Habillage.lampes(pts, meublesDe(p).filter(function (b) { return b.plafond && /^(plafonnier|suspension)/.test(b.type); }).map(function (b) { return P2(b.x, b.y); })) : [] });
      } else
      if (seule && aFenetre) {
        var cs = lin(p.couleurSol || Lg.COULEURS_SOL[Lg.solDe(p)]);
        // le sol renvoie sa couleur, adoucie (le dessin des lames la mélange) : sinon tout tourne à l'orange
        var mc = (cs[0] + cs[1] + cs[2]) / 3;
        calcul = { pts: pts, z: hz, H: H, fenetres: [], boites: [],
          albedo: { sol: cs.map(function (v) { return (v * 0.5 + mc * 0.5) * 0.85; }), mur: lin(p.couleurMurs || "#EDE8DE"), plafond: lin(p.couleurPlafond || "#F2F0EB") } };
      }
      var mpl = Lg.motifDe && Lg.motifDe(p, "plafond"), matPlafond = beau ? M.matiere(mpl.famille, mpl.couleur, { cle: "plafond" }) : M.matiere("mur", p.couleurPlafond || "#F2F0EB", { cle: "plafond" });
      // pièce éclairée par ses fenêtres : le plafond reçoit le jour renvoyé par le sol et les murs (clarté propre, légère)
      if (!beau) { matPlafond.emissive.copy(matPlafond.color); matPlafond.emissiveIntensity = seule && aFenetre ? 0.3 : 0; if (calcul) calcul.plafond = matPlafond; }
      gp.add(M.maille(gpl, matPlafond, { ombre: false, plans: [[0, 0, -1, hz + H - 0.01]], zmin: hz + H }));
      if (beau || (seule && aFenetre)) {   // (logement entier compris : chaque pièce est éclairée par ses fenêtres, comme en vrai)
        var gb = new T.ShapeGeometry(beau ? elargi(0.2) : formePlafond); gb.translate(0, 0, hz + H + (beau ? 0.05 : 0.002));   // le couvercle déborde sur les murs : sinon un fil de soleil passe entre le mur et lui
        gp.add(M.maille(gb, TRANCHE, { cache: true, recoit: false, zmin: hz + H }));
      }

      // --- les murs
      var ms = Lg.murs(p), MUR = matMur(p), n = ms.length, visMur = {};
      ms.forEach(function (mu, im) {
        var o = P2(mu.a.x, mu.a.y), u = [mu.ux, -mu.uy], ni = [mu.nx, -mu.ny], Lm = mu.long / 100;
        var Zl = [u[1], -u[0]], dedans = Zl[0] * ni[0] + Zl[1] * ni[1] > 0 ? 1 : -1;   // l'axe z du mur regarde-t-il la pièce ?
        // repère du mur : x le long du mur, y vers le haut, z en épaisseur
        var MM = new T.Matrix4().makeBasis(new T.Vector3(u[0], u[1], 0), new T.Vector3(0, 0, 1), new T.Vector3(Zl[0], Zl[1], 0)).setPosition(o[0], o[1], hz);
        var plan = [ni[0], ni[1], 0, -(ni[0] * o[0] + ni[1] * o[1]) + 0.02];
        // pièce en L : ce mur, vu de l'intérieur, peut cacher le reste de la pièce (les points du sol qui sont derrière lui)
        var derriere = [];
        pts.forEach(function (q, iq) {
          var q2 = pts[(iq + 1) % pts.length];
          [q, [(q[0] + q2[0]) / 2, (q[1] + q2[1]) / 2]].forEach(function (s) { if ((s[0] - o[0]) * ni[0] + (s[1] - o[1]) * ni[1] < -0.3) derriere.push(s); });
        });
        var masque = derriere.length ? { a: o, b: [o[0] + u[0] * Lm, o[1] + u[1] * Lm], pts: derriere, z: hz, h: H } : null;
        var rasant = [o[0] + u[0] * Lm / 2, o[1] + u[1] * Lm / 2, hz + H / 2];
        visMur[mu.i] = { plan: plan, masque: masque, rasant: rasant };
        var EPm = epCote(p, mu.i), EPt = epTotal(p, mu.i);
        if (!(EPm > 0)) return;   // côté ouvert : pas de mur
        var gm = new T.Group(); gm.userData = { groupe: true, plan: plan, masque: masque, rasant: rasant, cote: mu.i, piece: p.id }; gp.add(gm);
        var lot = new Lot(), drap = { zmin: hz };
        // une boîte dans le repère du mur ; zi : distance vers l'intérieur de la pièce (négative : dans le mur)
        function boite(mat, x0, x1, y0, y1, zi0, zi1, r, cible) {
          var g = A.pave(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(zi1 - zi0), r || 0);
          g.translate((x0 + x1) / 2, (y0 + y1) / 2, (zi0 + zi1) / 2 * dedans);
          (cible || lot).ajouter(g, mat, cible ? cible.matrice : MM);
        }
        // les angles sortants : le mur est prolongé pour fermer le coin
        var prec = ms[(im + n - 1) % n], suiv = ms[(im + 1) % n];
        var e0 = (-prec.ux * mu.nx - prec.uy * mu.ny) > 0.05 ? epCote(p, prec.i) : 0, e1 = (suiv.ux * mu.nx + suiv.uy * mu.ny) > 0.05 ? epCote(p, suiv.i) : 0;
        if (beau) { if (e0) e0 -= 0.003; if (e1) e1 -= 0.003; }   // un cheveu en retrait : le bout d'un mur et la façade de l'autre ne se disputent plus le coin

        var ops = Lg.ouverturesDuMur(p, mu.i).concat(p.derive ? [] : empruntees(l, p, mu)).map(function (op) {
          var t0 = Math.max(0, Math.min(mu.long, op.pos)) / 100, t1 = Math.min(mu.long, op.pos + op.larg) / 100;
          var bas = (op.allege || 0) / 100, haut = Math.min(H - 0.04, bas + op.haut / 100);
          return { op: op, t0: t0, t1: t1, bas: bas, haut: haut };
        }).filter(function (x) { return x.t1 - x.t0 > 0.05 && x.haut - x.bas > 0.05; }).sort(function (a, b) { return a.t0 - b.t0; });
        // deux ouvertures qui se chevauchent : on garde la première
        var der = -1; ops = ops.filter(function (x) { if (x.t0 < der - 1e-4) return false; der = x.t1; return true; });

        // le contour du mur : le bas contourne les portes ; les fenêtres sont des trous
        var c = new T.Shape(); c.moveTo(-e0, 0);
        ops.forEach(function (x) { if (x.bas < 0.005) { c.lineTo(x.t0, 0); c.lineTo(x.t0, x.haut); c.lineTo(x.t1, x.haut); c.lineTo(x.t1, 0); } });
        c.lineTo(Lm + e1, 0); c.lineTo(Lm + e1, H); c.lineTo(-e0, H); c.closePath();
        ops.forEach(function (x) {
          if (x.bas < 0.005) return;
          var t = new T.Path(); t.moveTo(x.t0, x.bas); t.lineTo(x.t0, x.haut); t.lineTo(x.t1, x.haut); t.lineTo(x.t1, x.bas); t.closePath(); c.holes.push(t);
        });
        var gw = new T.ExtrudeGeometry(c, { depth: EPm, bevelEnabled: false, curveSegments: 1 }).toNonIndexed();
        if (dedans > 0) gw.translate(0, 0, -EPm);
        // on trie les faces : côté pièce (peinture), côté extérieur, chants (dessus du mur, tableaux des ouvertures)
        var pos = gw.attributes.position.array, nor = gw.attributes.normal.array, tri = { i: [[], []], e: [[], []], c: [[], []], r: [[], []] };
        for (var f = 0; f < pos.length; f += 9) {
          var k = nor[f + 2] * dedans > 0.5 ? "i" : nor[f + 2] * dedans < -0.5 ? "e" : beau && !(nor[f + 1] > 0.5 && pos[f + 1] > H - 0.01) && !(e0 && pos[f] < 0) && !(e1 && pos[f] > Lm) ? "r" : "c";   // (r : les tableaux des ouvertures, peints comme le mur)
          for (var j = 0; j < 9; j++) { tri[k][0].push(pos[f + j]); tri[k][1].push(nor[f + j]); }
        }
        gw.dispose();
        [["i", matMur(p, mu.i)], ["e", TRANCHE], ["c", TRANCHE], ["r", matMur(p, mu.i)]].forEach(function (x) {
          if (!tri[x[0]][0].length) return;
          var g = new T.BufferGeometry();
          g.setAttribute("position", new T.BufferAttribute(new Float32Array(tri[x[0]][0]), 3));
          g.setAttribute("normal", new T.BufferAttribute(new Float32Array(tri[x[0]][1]), 3));
          lot.ajouter(g, x[1], MM);
        });

        // les plinthes : entre les portes, 8 cm de haut, 13 mm d'épaisseur, arête adoucie
        var t = -0.0;
        ops.filter(function (x) { return x.bas < 0.005; }).concat([{ t0: Lm, t1: Lm, fin: true }]).forEach(function (x) {
          var a = t, b = x.t0 - (x.fin ? 0 : 0.062);
          if (b - a > 0.04 && !sansPlinthes) boite(BLANC, a, b, 0, 0.08, 0, 0.013, 0.004);
          t = x.t1 + 0.062;
        });

        ops.forEach(function (x) {
          var op = x.op, L = x.t1 - x.t0, zb = x.bas, zh = x.haut;
          if (op.emprunt) {   // la porte de la pièce voisine traverse aussi ce mur
            if (calcul && beau) calcul.fenetres.push({ a: [o[0] + u[0] * x.t0, o[1] + u[1] * x.t0, hz + zb], u: u, l: L, h: zh - zb, n: ni, L: JOUR_VOISIN });
            if (seule) {   // la voisine n'est pas montrée : un écran invisible, pour que le soleil n'entre pas par sa porte
              var gc = new T.BoxGeometry(L + 0.04, zh - zb + 0.02, 0.02); gc.translate((x.t0 + x.t1) / 2, (zb + zh) / 2, -(EPt + 0.02) * dedans); gc.applyMatrix4(MM);
              gm.add(M.maille(gc, TRANCHE, { cache: true, recoit: false, zmin: hz }));
            }
            return;
          }
          if (op.type === "fenetre" || op.type === "porte-fenetre") {
            var e = 0.045, f2 = 0.052;
            // dormant
            boite(BLANC, x.t0, x.t0 + e, zb, zh, -0.078, -0.016, 0.004); boite(BLANC, x.t1 - e, x.t1, zb, zh, -0.078, -0.016, 0.004);
            boite(BLANC, x.t0 + e, x.t1 - e, zh - e, zh, -0.078, -0.016, 0.004); boite(BLANC, x.t0 + e, x.t1 - e, zb, zb + e, -0.078, -0.016, 0.004);
            // ouvrants : un ou deux vantaux, chacun avec son cadre, son vitrage et un petit bois
            var nv = L > 0.75 ? 2 : 1, xa = x.t0 + e - 0.004, xb = x.t1 - e + 0.004, ya = zb + e - 0.004, yb = zh - e + 0.004;
            for (var v = 0; v < nv; v++) {
              var a = xa + (xb - xa) * v / nv, b = xa + (xb - xa) * (v + 1) / nv;
              boite(BLANC, a, a + f2, ya, yb, -0.066, -0.006, 0.005); boite(BLANC, b - f2, b, ya, yb, -0.066, -0.006, 0.005);
              boite(BLANC, a + f2, b - f2, yb - f2, yb, -0.066, -0.006, 0.005); boite(BLANC, a + f2, b - f2, ya, ya + f2, -0.066, -0.006, 0.005);
              boite(VITRE, a + f2 - 0.004, b - f2 + 0.004, ya + f2 - 0.004, yb - f2 + 0.004, -0.04, -0.034);
              if (yb - ya > 0.9) { var ym = ya + (yb - ya) * 0.64; boite(BLANC, a + f2, b - f2, ym - 0.011, ym + 0.011, -0.05, -0.022, 0.003); }
            }
            // poignée : platine et béquille, au milieu (deux vantaux) ou côté ouvrant
            var xp = nv === 2 ? (xa + xb) / 2 : xb - f2 / 2, yp = ya + (yb - ya) * (op.type === "fenetre" ? 0.5 : 0.48);
            boite(INOX, xp - 0.014, xp + 0.014, yp - 0.07, yp + 0.07, -0.006, 0.002, 0.002);
            boite(INOX, xp - 0.009, xp + 0.009, yp - 0.005, yp + 0.02, 0.002, 0.03, 0.004);
            boite(INOX, xp - 0.009, xp + 0.009, yp - 0.11, yp + 0.02, 0.03, 0.045, 0.006);
            // appuis : tablette intérieure sous la fenêtre, appui extérieur en pierre
            if (zb > 0.2) boite(BLANC, x.t0 - 0.04, x.t1 + 0.04, zb - 0.032, zb, -0.016, 0.045, 0.006);
            boite(DALLE, x.t0 - 0.03, x.t1 + 0.03, zb - (zb > 0.2 ? 0.04 : 0.0), zb + 0.012, -EPt - 0.04, -0.078, 0.004);
            // la vue : juste derrière le vitrage
            var gv = new T.PlaneGeometry(L - 2 * e, zh - zb - 2 * e), uvv = gv.attributes.uv;
            for (var iu = 0; iu < uvv.count; iu++) uvv.setXY(iu, (x.t0 + e + uvv.getX(iu) * (L - 2 * e) + im * 0.9) / VUE_L, Math.min(0.98, (zb + e + uvv.getY(iu) * (zh - zb - 2 * e) + 0.1) / VUE_H));
            gv.translate((x.t0 + x.t1) / 2, (zb + zh) / 2, -0.084 * dedans);
            if (dedans < 0) gv.rotateY(Math.PI), gv.translate(x.t0 + x.t1, 0, -2 * 0.084 * dedans);
            if (beau) for (iu = 0; iu < uvv.count; iu++) uvv.setXY(iu, im * 0.37 + (p.x + p.y) * 0.0011, hz);
            lot.ajouter(gv, beau ? jardin(M) : dehors(), MM);
            if (calcul) calcul.fenetres.push({ a: [o[0] + u[0] * x.t0, o[1] + u[1] * x.t0, hz + zb], u: u, l: L, h: zh - zb, n: ni });
            fenetres.push({ p: [o[0] + u[0] * (x.t0 + L / 2), o[1] + u[1] * (x.t0 + L / 2), hz + (zb + zh) / 2], n: [ni[0], ni[1], 0], a: L * (zh - zb), u: u, piece: p.id, z: hz, pts: pts });
          } else if (op.type === "passage") {
            if (calcul && beau) calcul.fenetres.push({ a: [o[0] + u[0] * x.t0, o[1] + u[1] * x.t0, hz + zb], u: u, l: L, h: zh - zb, n: ni, L: JOUR_VOISIN });
            if (beau && zb < 0.005) boite(SEUIL, x.t0, x.t1, 0, 0.004, -EPt, 0);
          } else if (op.type === "porte") {
            // huisserie : montants et traverse dans l'épaisseur du mur, chambranle côté pièce
            var h2 = 0.035;
            boite(BLANC, x.t0, x.t0 + h2, 0, zh, -EPt - 0.004, 0.004, 0.003); boite(BLANC, x.t1 - h2, x.t1, 0, zh, -EPt - 0.004, 0.004, 0.003);
            boite(BLANC, x.t0, x.t1, zh - h2, zh, -EPt - 0.004, 0.004, 0.003);
            boite(BLANC, x.t0 - 0.058, x.t0 + 0.006, 0, zh + 0.058, 0, 0.014, 0.005); boite(BLANC, x.t1 - 0.006, x.t1 + 0.058, 0, zh + 0.058, 0, 0.014, 0.005);
            boite(BLANC, x.t0 - 0.058, x.t1 + 0.058, zh - 0.006, zh + 0.058, 0, 0.014, 0.005);
            boite(SEUIL, x.t0 + h2, x.t1 - h2, 0, 0.004, -EPt, 0);
            // le battant : il pivote autour de ses paumelles, vers la pièce
            var fin = op.charniere === "fin";   // charnière au bout du côté (plan assemblé)
            var ax = fin ? x.t1 - h2 - 0.002 : x.t0 + h2 + 0.002, cz = u[0] * ni[1] - u[1] * ni[0];
            var pivot = new T.Vector3(ax, 0, -0.004 * dedans).applyMatrix4(MM);
            var gb2 = new T.Group(); gb2.position.copy(pivot); gb2.userData = { ouvre: { ang: (cz > 0 ? 1 : -1) * (fin ? -1 : 1) * 1.45 } }; gm.add(gb2); M.porte(gb2);
            var lb = new Lot(); lb.matrice = new T.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z).multiply(MM);
            var PORTE = M.matiere("laque", "#EFEDE7", { cle: "porte" });
            boite(PORTE, fin ? x.t0 + h2 + 0.002 : ax, fin ? ax : x.t1 - h2 - 0.002, 0.008, zh - h2 - 0.002, -0.044, -0.004, 0.003, lb);
            // béquille des deux côtés : rosace, col, levier
            var xq = fin ? x.t0 + h2 + 0.07 : x.t1 - h2 - 0.07, yq = 1.02;
            [[-0.004, 0.006, 0.05, 0.062], [-0.044, -0.054, -0.098, -0.11]].forEach(function (z) {
              boite(INOX, xq - 0.026, xq + 0.026, yq - 0.026, yq + 0.026, z[0], z[1], 0.004, lb);
              boite(INOX, xq - 0.009, xq + 0.009, yq - 0.009, yq + 0.009, z[1], z[2], 0.004, lb);
              if (fin) boite(INOX, xq - 0.011, xq + 0.115, yq - 0.01, yq + 0.01, z[2], z[3], 0.005, lb);
              else boite(INOX, xq - 0.115, xq + 0.011, yq - 0.01, yq + 0.01, z[2], z[3], 0.005, lb);
            });
            // paumelles
            [0.2, zh - 0.25].forEach(function (yy) { boite(INOX, fin ? ax - 0.004 : ax - 0.012, fin ? ax + 0.012 : ax + 0.004, yy - 0.04, yy + 0.04, -0.004, 0.006, 0.002, lb); });
            lb.mailles(M, drap, gb2);
          }
        });
        // le mur peut descendre jusqu'à un muret de 30 cm quand il gêne la vue ; sa copie invisible, elle, reste entière :
        // elle arrête toujours le soleil (il n'entre que par les fenêtres)
        lot.mailles(M, drap, gm).forEach(function (m) {
          if (m.castShadow) gp.add(M.maille(m.geometry, TRANCHE, { cache: true, recoit: false, zmin: hz }));   // cadres compris : le dessin de la fenêtre au sol
        });
        gm.userData.mur = hz; gm.userData.bas = Math.min(1, 0.3 / Math.max(0.3, H));
      });

      // --- équipements : sanitaires et chauffage en vrai ; prises, interrupteurs, arrivées et vannes posés sur leur mur
      p.equipements.forEach(function (e) { equipement(M, Lg, p, e, hz, H, P2, gp, ms, l, visMur); });
      // --- conduites : un tube par tronçon, à leur hauteur
      p.conduites.forEach(function (cd) {
        var t = Lg.CONDUITES[cd.type] || Lg.CONDUITES["eau-froide"], mat = M.matiere(cd.type === "electricite" ? "plastique" : "acier", t.c, { cle: "conduite" });
        for (var i = 0; i + 1 < cd.pts.length; i++) {
          var Aa = cd.pts[i], B = cd.pts[i + 1], a = P2(Aa.x, Aa.y), b = P2(B.x, B.y);
          var za = hz + (Aa.z != null ? Aa.z : cd.z || 0) / 100, zb = hz + (B.z != null ? B.z : cd.z || 0) / 100;
          var va = new T.Vector3(a[0], a[1], za), vb = new T.Vector3(b[0], b[1], zb), Lt = va.distanceTo(vb); if (Lt < 1e-4) continue;
          var gt = new T.CylinderGeometry(cd.type === "evacuation" ? 0.025 : 0.012, cd.type === "evacuation" ? 0.025 : 0.012, Lt, 12);
          var mt = M.maille(gt, mat, { zmin: Math.min(za, zb) });
          mt.position.copy(va).add(vb).multiplyScalar(0.5); mt.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vb.sub(va).normalize()); gp.add(mt);
        }
      });
      // --- meubles, rangements et lumières
      var style = p.style || l.style || "scandinave";
      meublesDe(p).forEach(function (mb) {
        var z0 = mb.plafond ? hz + H + (mb.z || 0) / 100 : hz + (mb.z || 0) / 100, c0 = P2(mb.x, mb.y), a = (mb.a || 0) * Math.PI / 180;
        var g = null;
        var pr = mb.projet && window.Atelier ? window.Atelier.charger().projets[mb.projet] : null;
        if (pr && A.Meubles.surMesure) g = A.Meubles.surMesure(M, pr);
        if (!g) g = A.Meubles.construire(M, mb.type, mb.w, mb.d, mb.h, { style: style, cordon: mb.type === "suspension" ? Math.max(0.05, -(mb.z || 0) / 100 - mb.h / 100) : null, couleur: couleurPropre(mb.c), graine: Math.round(mb.x * 7 + mb.y * 13), tisse: beau, plan: mb.type === "lv" && beau && voisinPlan(p, mb) });
        if (!g) return;
        poser(g, c0, a, z0);
        if (!mb.plafond && !(mb.z > 0) && mb.h >= 12 && !/^(tapis|tableau|miroir|rideau|suspension|plafonnier|applique)/.test(mb.type)) {
          g.add(contact(M, mb.w / 100, mb.d / 100, /table|chaise|bureau|tabouret|lampadaire|plante/.test(mb.type) ? 0.16 : 0.3));
        }
        g.traverse(function (x) { if (x.isMesh) { x.userData.zmin = z0; if (mb.plafond) x.userData.plafond = true; } });
        gp.add(g);
        // pour la lumière qui rebondit : les meubles massifs arrêtent le jour (une boîte) ; d'une table, seul le plateau
        if (calcul && !mb.plafond && !/^(tapis|tableau|miroir|rideau|suspension|plafonnier|applique|lampadaire|plante|chaise|tabouret|lampe)/.test(mb.type)) {
          var hw = (Math.abs(Math.cos(a)) * mb.w + Math.abs(Math.sin(a)) * mb.d) / 200, hd = (Math.abs(Math.sin(a)) * mb.w + Math.abs(Math.cos(a)) * mb.d) / 200;
          var zt = z0 + mb.h / 100, zb2 = /table|bureau/.test(mb.type) ? zt - 0.05 : z0 + 0.04;
          calcul.boites.push([c0[0] - hw * 0.9, c0[1] - hd * 0.9, zb2, c0[0] + hw * 0.9, c0[1] + hd * 0.9, zt * 0.97 + zb2 * 0.03]);
        }
      });
    });

    // --- ce qui habille les pièces : rideaux, cadres, plantes, tapis, vaisselle… (habillage.js), jamais rangé dans le plan
    if (beau && A.Habillage) pieces.forEach(function (p) {
      if (p.type === "exterieur" || !p.hauteur) return;
      var q = { P2: P2de(p), z: zDe(p), H: p.hauteur / 100, groupe: M.racine.children.filter(function (g) { return g.userData.piece === p.id; })[0], meubles: meublesDe(p),
        dehors: function (m, x) { return !donneSur(p, m, (x.t0 + x.t1) / 2); } };
      A.Habillage.revetir(M, l, p, q);
      if (!o.sansMeubles && !o.sansDeco) A.Habillage.poser(M, l, p, q);
      var rg = A.Habillage.regard(M, l, p, q), ce = rg && centres.filter(function (c) { return c.id === p.id; })[0]; if (ce) { ce.oeil = rg.oeil; ce.cap = rg.cap; }
    });

    // --- logement assemblé : escaliers, poteaux, gaines (les trémies sont des trous dans les planchers)
    if (B && window.Maison) {
      var alt = window.Maison.altitudes(B), vus = {};
      pieces.forEach(function (p) { if (p.n) vus[p.n] = true; });
      var BOIS = M.matiere("chene", "#B8875A"), BETON = M.matiere("beton", "#C9C4BA"), GAINE = M.matiere("mat", "#DAD6CD");
      B.elements.forEach(function (e) {
        if (!vus[e.n] || e.type === "tremie" && !beau) return;
        if (seule && !Lg.dedans(pieces[0], e.x - pieces[0].x, e.y - pieces[0].y)) return;   // une pièce seule : pas l'escalier d'à côté
        var N = ordres[e.n]; if (!N) return;
        var z0 = (alt[e.n] || 0) / 100 + (o.eclate && rang[e.n] != null ? rang[e.n] * o.eclate : 0), a = -(e.a || 0) * Math.PI / 180;
        var T0 = window.Maison.TYPES_ELEMENT[e.type] || { w: 40, d: 40 }, w = (e.w || T0.w) / 100, d = (e.d || T0.d) / 100;
        var c = [e.x / 100, -e.y / 100], ge = new T.Group(); ge.name = "elt-" + e.id; ge.userData.element = e.id; M.racine.add(ge);
        // un pavé dans le repère de l'élément (x en largeur, y le long de la montée), posé à sa place
        function pave(mat, lx, ly, sx, sy, za, zb) {
          var g = A.pave(sx, sy, zb - za, 0.004); g.translate(lx, -ly, (za + zb) / 2 - z0);
          g.rotateZ(a); g.translate(c[0], c[1], z0);
          ge.add(M.maille(g, mat, { zmin: za }));
        }
        if (beau && (e.type === "escalier" || e.type === "tremie")) { escalierVrai(e, N, ge, c, a, w, d, z0); return; }
        if (e.type === "escalier") {
          var vers = e.vers && ordres[e.vers] ? e.vers : null;
          if (!vers) B.niveaux.forEach(function (n) { if (n.ordre > N.ordre && (!vers || n.ordre < ordres[vers].ordre)) vers = n.id; });
          var monte = vers && alt[vers] != null ? (alt[vers] - (alt[e.n] || 0)) / 100 + (o.eclate && rang[vers] != null ? (rang[vers] - rang[e.n]) * o.eclate : 0) : (N.hsp + 20) / 100;
          var nb = Math.max(3, Math.round(monte / 0.18)), hm = monte / nb, g0 = d / nb;
          for (var k = 0; k < nb; k++) {
            var ly = -d / 2 + g0 * (k + 0.5);
            pave(BOIS, 0, ly, w, g0 + 0.03, z0 + hm * k + hm - 0.04, z0 + hm * (k + 1));   // la marche
            pave(BETON, 0, ly, w * 0.94, g0, z0 + Math.max(0, hm * k - 0.12), z0 + hm * k + hm - 0.04);   // la paillasse sous la marche
          }
        } else if (e.type === "poteau") pave(BETON, 0, 0, w, d, z0, z0 + N.hsp / 100);
        else if (e.type === "gaine") pave(GAINE, 0, 0, w, d, z0, z0 + N.hsp / 100);
      });
    }

    // Un vrai escalier : marches en chêne, contremarches et limons peints, rampe et barreaux en acier noir du côté ouvert ;
    // à l'étage, le même garde-corps autour de la trémie, sauf là où l'on arrive.
    function escalierVrai(e, N, ge, c, a, w, d, z0) {
      var chez = function (n, x, y) { return pieces.filter(function (p) { return p.n === n && Lg.dedans(p, x - p.x, y - p.y); })[0]; };
      var piece = chez(e.n, e.x, e.y); if (piece) ge.userData.lieu = piece.id;
      // (lx, ly) dans le repère de l'élément → (x, y) du plan, en cm
      function plan(lx, ly) { var q = (e.a || 0) * Math.PI / 180; return [e.x + (lx * Math.cos(q) - ly * Math.sin(q)) * 100, e.y + (lx * Math.sin(q) + ly * Math.cos(q)) * 100]; }
      function ouvert(lx, ly) { var q = plan(lx, ly); return !!chez(e.n, q[0], q[1]); }
      var lot = new Lot(), R = new T.Matrix4().makeRotationZ(a).setPosition(c[0], c[1], z0);
      var fil = Math.abs(Math.cos(a)) > 0.7 ? 0 : 1, MARCHE = M.matiere("chene", "#B49068", { cle: "marche", fil: fil }), PEINT = M.matiere("laque", "#E9E6DF", { cle: "limon" }), NOIR = M.matiere("acier", "#2B2A28", { cle: "rampe" });
      function bloc(mat, lx, ly, za, sx, sy, sz, ar) { var g = A.pave(sx, sy, sz, ar || 0); g.translate(lx, -ly, za + sz / 2); lot.ajouter(g, mat, R); }
      function barre(mat, p, q, r) {   // une barre ronde entre deux points (lx, ly, z)
        var v = new T.Vector3(q[0] - p[0], p[1] - q[1], q[2] - p[2]), L = v.length(), g = new T.CylinderGeometry(r, r, L, 12, 1);
        g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())); g.translate((p[0] + q[0]) / 2, -(p[1] + q[1]) / 2, (p[2] + q[2]) / 2); lot.ajouter(g, mat, R);
      }
      if (e.type === "tremie") {
        // le côté où l'on arrive : le haut de l'escalier d'en dessous
        var esc = null; B.elements.forEach(function (x) { if (x.type === "escalier" && x.n !== e.n && Math.hypot(x.x - e.x, x.y - e.y) < Math.max(x.d, x.w) && (!esc || x.id === e.escalier)) esc = x; });
        if (!esc) return;
        var qe = (esc.a || 0) * Math.PI / 180, haut = [esc.x - Math.sin(qe) * (esc.d / 2 + 15), esc.y + Math.cos(qe) * (esc.d / 2 + 15)];
        var cotes = [[[-w / 2, -d / 2], [w / 2, -d / 2], [0, -1]], [[w / 2, -d / 2], [w / 2, d / 2], [1, 0]], [[w / 2, d / 2], [-w / 2, d / 2], [0, 1]], [[-w / 2, d / 2], [-w / 2, -d / 2], [-1, 0]]];
        cotes.forEach(function (k) { var q = plan((k[0][0] + k[1][0]) / 2 + k[2][0] * 0.15, (k[0][1] + k[1][1]) / 2 + k[2][1] * 0.15); k.loin = Math.hypot(q[0] - haut[0], q[1] - haut[1]); });
        var arrivee = cotes.slice().sort(function (x, y) { return x.loin - y.loin; })[0];
        cotes.forEach(function (k) {
          if (k === arrivee || !ouvert((k[0][0] + k[1][0]) / 2 + k[2][0] * 0.2, (k[0][1] + k[1][1]) / 2 + k[2][1] * 0.2)) return;
          var dec = 0.035, A0 = [k[0][0] + k[2][0] * dec, k[0][1] + k[2][1] * dec], A1 = [k[1][0] + k[2][0] * dec, k[1][1] + k[2][1] * dec], L = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]), nb = Math.max(2, Math.ceil(L / 0.11));
          for (var i = 0; i <= nb; i++) { var t = i / nb, x = A0[0] + (A1[0] - A0[0]) * t, y = A0[1] + (A1[1] - A0[1]) * t; barre(NOIR, [x, y, 0], [x, y, 0.93], i === 0 || i === nb ? 0.014 : 0.006); }
          barre(NOIR, [A0[0], A0[1], 0.08], [A1[0], A1[1], 0.08], 0.008); barre(MARCHE, [A0[0], A0[1], 0.95], [A1[0], A1[1], 0.95], 0.022);
        });
        if (lot.parts.size) lot.mailles(M, { zmin: z0 }, ge);
        return;
      }
      var vers = e.vers && ordres[e.vers] ? e.vers : null;
      if (!vers) B.niveaux.forEach(function (n) { if (n.ordre > N.ordre && (!vers || n.ordre < ordres[vers].ordre)) vers = n.id; });
      var monte = vers && alt[vers] != null ? (alt[vers] - (alt[e.n] || 0)) / 100 + (o.eclate && rang[vers] != null ? (rang[vers] - rang[e.n]) * o.eclate : 0) : (N.hsp + 20) / 100;
      var nb = Math.max(3, Math.round(monte / 0.18)), hm = monte / nb, g0 = d / nb, k;
      for (k = 0; k < nb; k++) {
        bloc(MARCHE, 0, -d / 2 + g0 * (k + 0.5) - 0.012, hm * (k + 1) - 0.036, w - 0.05, g0 + 0.03, 0.036, 0.006);
        bloc(PEINT, 0, -d / 2 + g0 * k + 0.02, hm * k, w - 0.06, 0.018, hm - 0.036);
      }
      // les limons : une planche rampante de chaque côté
      function nez(ly) { return hm * ((ly + d / 2) / g0 + 1); }
      var yh = -d / 2 + g0 * (nb - 1 - 0.05 / hm), yb = -d / 2 + g0 * (0.34 / hm - 1), f = new T.Shape();
      [[-d / 2 - 0.02, 0], [-d / 2 - 0.02, hm + 0.03], [yh, monte], [d / 2, monte], [d / 2, Math.min(monte - 0.24, nez(d / 2) - 0.34)], [Math.max(yb, -d / 2 + 0.02), 0]].forEach(function (q, i) { if (i) f.lineTo(-q[0], q[1]); else f.moveTo(-q[0], q[1]); });
      [-w / 2, w / 2 - 0.032].forEach(function (x) {
        var g = new T.ExtrudeGeometry(f, { depth: 0.032, bevelEnabled: false }); g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0)).setPosition(x, 0, 0)); lot.ajouter(g, PEINT, R);
      });
      // la rampe, du côté qui n'est pas contre un mur
      [-1, 1].forEach(function (s) {
        if (!ouvert(s * (w / 2 + 0.18), 0)) return;
        var x = s * (w / 2 - 0.016), y0 = -d / 2 + 0.03, y1 = -d / 2 + g0 * (nb - 1);
        for (var i = 0; i < nb * 2 - 1; i++) { var y = y0 + (y1 - y0) * i / (nb * 2 - 2), z = nez(y); barre(NOIR, [x, y, Math.min(monte, z) - 0.02], [x, y, z + 0.83], i === 0 ? 0.016 : 0.006); }
        barre(MARCHE, [x, y0 - 0.06, nez(y0 - 0.06) + 0.85], [x, y1 + 0.03, nez(y1 + 0.03) + 0.85], 0.022);
      });
      lot.mailles(M, { zmin: z0 }, ge);
    }

    // La lumière d'un vrai logement, réglée comme une photo d'intérieur (les mêmes valeurs que le décor « pièce » de
    // l'atelier) : le soleil n'entre que par les fenêtres, chaque pièce a sa lumière renvoyée, calculée pour elle.
    function eclairer() {
      var d = null, best = -1;
      if (fe) d = [-fe.n[0] * 0.8 + fe.u[0] * 0.38, -fe.n[1] * 0.8 + fe.u[1] * 0.38];
      else for (var k = 0; k < 24; k++) {   // le soleil se place là où il entre dans le plus de pièces
        var a = k * Math.PI / 12 + 0.19, v = [Math.cos(a), Math.sin(a)], s = 0;
        fenetres.forEach(function (f) { s += Math.sqrt(f.a) * Math.sqrt(Math.max(0, -(v[0] * f.n[0] + v[1] * f.n[1]) - 0.2)); });
        if (s > best + 1e-6) { best = s; d = v; }
      }
      var n = Math.hypot(d[0], d[1]) || 1, sl = new T.Vector3(d[0] / n, d[1] / n, seule ? 0.66 : 0.8).normalize().toArray();
      calculs.forEach(function (c) {
        var jour = c.desc.fenetres.reduce(function (s, f) { return s + (f.L ? 0 : f.l * f.h); }, 0);
        c.desc.soleil = { d: sl, E: SOLEIL.map(function (v) { return v * 0.55; }) }; c.desc.ciel = [7.5, 7.6, 7.4]; c.desc.dehors = [3.6, 4.0, 2.6];
        c.cible = 0.86;
        // une pièce sans vraie fenêtre : ses lampes sont allumées
        if (jour < c.aire * 0.05) c.lampes.forEach(function (m) { c.desc.lampes.push({ x: m[0], y: m[1], L: [34, 30.5, 25.5] }); });
      });
      if (!calculs.length || !M.precalculLieux || !M.precalculLieux(calculs, { soleil: 0.3, ambiance: 7 })) return false;
      lum = { zone: zone, soleil: sl, soleilC: [1, 0.87, 0.68], soleilI: 27, cielI: 0.55, cielC: [1, 0.97, 0.92], env: 0.05, rebond: 0.05, sol: [0.5, 0.42, 0.33], expo: 101.8, soleilAngle: 0.014,
        ton: "photo", etalon: false, fenetre: null, fenetreI: 0, rebonds: [], lampesI: 0 };
      return true;
    }
    // Les meubles d'une pièce ; une pièce vide en montre d'exemple, jamais rangés dans le plan (info.exemples les dit)
    function meublesDe(p) {
      if (o.sansMeubles) return []; if ((p.meubles || []).length || !beau || o.sansDeco || !A.Habillage) return p.meubles || [];
      var ex = A.Habillage.exemple(l, p); if (ex.length && exemples.indexOf(p.id) < 0) exemples.push(p.id); return ex;
    }
    // La couleur d'un meuble, si elle a été choisie : celle de sa famille (le plan de l'agencement) n'en est pas une.
    function couleurPropre(c) { var F = window.CatalogueMeubles && window.CatalogueMeubles.FAM; return F && Object.keys(F).some(function (k) { return F[k].c === c; }) ? null : c; }
    // Un lave-vaisselle à côté d'un meuble bas passe sous le même plan de travail.
    function voisinPlan(p, mb) { return meublesDe(p).concat(p.equipements).some(function (q) { return /^(bas60|bas120|evier|plan-travail)$/.test(q.type) && Math.hypot(q.x - mb.x, q.y - mb.y) < (mb.w + (q.w || 120)) / 2 + 6; }); }
    // La porte donne-t-elle sur une autre pièce dessinée (juste derrière le mur) ?
    function donneSur(p, m, t) {
      var q = [m.a[0] + m.u[0] * t - m.n[0] * 0.5, m.a[1] + m.u[1] * t - m.n[1] * 0.5];
      return l.pieces.some(function (r) { return r !== p && (r.n || "") === (p.n || "") && r.type !== "exterieur" && Lg.dedans(r, q[0] * 100 - r.x, -q[1] * 100 - r.y); });
    }
    function P2de(p) { return function (x, y) { return [(p.x + x) / 100, -(p.y + y) / 100]; }; }
    function aireDe(pts) { var a = 0; for (var i = 0; i < pts.length; i++) { var q = pts[i], w = pts[(i + 1) % pts.length]; a += q[0] * w[1] - w[0] * q[1]; } return a / 2; }
    function dedans(pts, x, y) {   // le point est-il dans le contour de la pièce ?
      var r = false;
      for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        if ((pts[i][1] > y) !== (pts[j][1] > y) && x < (pts[j][0] - pts[i][0]) * (y - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) r = !r;
      }
      return r;
    }
    function poser(g, c0, a, z0) {
      var ca = Math.cos(a), sa = Math.sin(a);
      // x du meuble : sa largeur ; y : de son dos vers son avant (repère du plan, retourné : c'est un miroir)
      g.matrixAutoUpdate = false;
      g.matrix.makeBasis(new T.Vector3(ca, -sa, 0), new T.Vector3(-sa, -ca, 0), new T.Vector3(0, 0, 1)).setPosition(c0[0], c0[1], z0);
      g.matrixWorldNeedsUpdate = true;
    }

    // la maquette est posée sur la table : une ombre douce l'y ancre
    if (beau && !o.eclate) { var oz = ombreSol(M, pieces.map(function (p) { return p.coins.map(function (q) { return P2de(p)(q.x, q.y); }); }), zone, 0.4); oz.position.z = zone.min.z - 0.183; oz.userData.pied = true; M.racine.add(oz); }

    // --- la lumière : le soleil entre par la plus grande fenêtre de la pièce ; pour la maison, il vient d'en haut
    var boiteVue = zone.clone();
    zone.min.x -= 0.4; zone.min.y -= 0.4; zone.max.x += 0.4; zone.max.y += 0.4; zone.max.z += 0.15; zone.min.z -= 0.16;
    var sm = nbSols ? [solMoyen[0] / nbSols, solMoyen[1] / nbSols, solMoyen[2] / nbSols] : [0.6, 0.5, 0.4];
    var lum = { zone: zone, sol: [Math.pow(sm[0], 2.2), Math.pow(sm[1], 2.2), Math.pow(sm[2], 2.2)] };
    var fe = seule ? fenetres.sort(function (a, b) { return b.a - a.a; })[0] : null;
    if (beau && eclairer()) {
      // (lumière posée par eclairer : chaque pièce a la sienne)
    } else if (fe) {
      lum.soleil = [-fe.n[0] * 0.8 + fe.u[0] * 0.35, -fe.n[1] * 0.8 + fe.u[1] * 0.35, 0.78];
      lum.fenetre = [-fe.n[0], -fe.n[1], 0.55];
      // intérieur : moins de ciel par le dessus ouvert de la maquette, davantage de jour venu des fenêtres
      lum.env = 0.18; lum.cielI = 0.78; lum.cielC = [0.97, 0.96, 0.93]; lum.fenetreI = 0.9; lum.fenetreC = [1.0, 0.95, 0.88];
      lum.rebond = 0.4; lum.rebondsI = 3.0; lum.soleilI = 6.5; lum.soleilAngle = 0.014; lum.expo = 1.1;
      // la lumière renvoyée par chaque tache de soleil : là où le rayon passé par le milieu de la fenêtre touche le sol
      var sl = new T.Vector3().fromArray(lum.soleil).normalize(), teinte = [0.45 + lum.sol[0] * 0.9, 0.42 + lum.sol[1] * 0.9, 0.38 + lum.sol[2] * 0.9];
      lum.rebonds = fenetres.slice(0, 2).map(function (f) {
        var t = (f.p[2] - f.z) / sl.z, hx = f.p[0] - sl.x * t, hy = f.p[1] - sl.y * t;
        return dedans(f.pts, hx, hy) ? { p: [hx, hy, f.z - 0.55], c: teinte, i: Math.min(1.6, f.a) } : null;
      }).filter(Boolean);
      // la lumière qui rebondit, calculée (rebonds.js) : elle remplace les lumières d'appoint et la clarté du plafond
      if (calcul && M.precalcul) {
        calcul.soleil = { d: sl.toArray(), E: [lum.soleilI * 1.0, lum.soleilI * 0.9, lum.soleilI * 0.76] };
        calcul.ciel = [2.5, 2.8, 3.4]; calcul.dehors = [0.9, 1.0, 0.85];   // luminances du ciel et du jardin vus par les fenêtres
        var plafond = calcul.plafond; delete calcul.plafond;
        if (M.precalcul(calcul)) {
          // réglé d'après l'image cible (sol, murs, canapé à quelques niveaux près ; voir docs/moteur-3d.md)
          lum.fenetreI = 0.35; lum.rebonds = []; lum.rebond = 0.08; lum.rebondsK = 1.4; lum.expo = 1.3;
          plafond.emissiveIntensity = 0.1;   // une pointe de clarté propre : le plafond reste plus sombre que les murs, sans tourner au gris
        }
      }
    } else {
      lum.soleil = [0.5, -0.75, 1.3]; lum.fenetre = null; lum.rebonds = [];
      lum.env = 0.42; lum.cielI = 1.0; lum.cielC = [0.94, 0.96, 1.0]; lum.rebond = 0.9; lum.soleilI = 3.4; lum.soleilAngle = 0.035; lum.expo = 1.0;
    }
    if (!lum.ton) { lum.ton = "neutre"; lum.etalon = true; lum.soleilC = [1.0, 0.9, 0.76]; }   // (une autre vue les a peut-être changés)
    M.lumiere(lum);
    if (beau) M.racine.children.forEach(function (g) { if (g.userData.piece) fondre(M, g); });
    A.finesse = 1;

    var niv = {}; centres.forEach(function (c) { var k = c.n || c.etage; if (!niv[k] || c.z < niv[k].z) niv[k] = { etage: c.etage, n: c.n, nom: c.niveau, z: c.z, H: Math.max(c.H, niv[k] ? niv[k].H : 0) }; });
    var info = { pieces: centres, boite: boiteVue, seule: seule, exemples: exemples,
      niveaux: Object.keys(niv).map(function (k) { return niv[k]; }).sort(function (a, b) { return a.z - b.z; }) };
    // la vue de départ : toute la pièce, sans déformation, avec de la marge pour les boutons du bas
    info.contour = contour;
    // (une pièce seule : vue d'un peu plus haut, le mur de la plus grande fenêtre au fond à gauche, le jour vient vers nous)
    var azDepart = seule ? (fe ? Math.atan2(fe.n[1], fe.n[0]) - 0.93 : -2.5) : -2.1;
    info.vue = function (az, el) { return M.cadrer(contour, az != null ? az : azDepart, el != null ? el : seule ? 0.72 : 0.95); };
    M.aller(info.vue());
    return info;
  }

  // ------------------------------------------------------------ la vue « En l'état »
  // Une pièce a-t-elle un état des lieux (etat.js : ses murs, son sol, son plafond reconstruits d'après un scan) ?
  function aUnEtat(p) {
    var E = p.etat;
    return !!(E && E.coins && E.coins.length >= 3 && E.hauteur > 100 && E.murs && Object.keys(E.murs).length);
  }
  // La pièce telle qu'elle a été photographiée : sa forme MESURÉE le jour du scan (elle peut différer du plan, corrigé
  // depuis ou jamais), chaque mur, le sol et le plafond portant son image entière, posée une seule fois, sans lumière
  // ni ombre de la scène (la photo a déjà la sienne). Ni meubles, ni portes en volume, ni plinthes : rien d'inventé.
  // Chaque face ne se voit que de l'intérieur : de dehors, on regarde dans la pièce à travers le mur le plus proche.
  // Un mur de l'état des lieux, avec son relief (0.93) : G le coin de gauche vu de la pièce, D celui de droite (m), L la
  // longueur (m), H la hauteur (m), c un point de la pièce ; zones : { x0, x1, z0, z1 (cm), d : cm vers la pièce }.
  // Le mur est découpé selon les bords des zones ; chaque morceau est posé à son décalage, et des retours (côtés)
  // relient deux morceaux voisins décalés différemment. trous (0.94) : { x0, x1, z1 (cm) }, les portes et les passages :
  // le mur y est percé, avec ses tableaux (l'épaisseur du mur). L'image du mur couvre les faces, comme vue de face ; les
  // retours prennent la couleur du bord.
  var TABLEAU = 14;
  function murEnRelief(G, D, L, hz, H, c, R, trous) {
    trous = trous || [];
    var e = [(D[0] - G[0]) / L, (D[1] - G[1]) / L], nI = [-e[1], e[0]];
    if ((c[0] - G[0]) * nI[0] + (c[1] - G[1]) * nI[1] < 0) nI = [e[1], -e[0]];   // vers la pièce
    var zones = (R && R.zones) || [], Lc = L * 100, Hc = H * 100;
    var xs = [0, Lc], zs = [0, Hc];
    zones.forEach(function (Z) { xs.push(Math.max(0, Math.min(Lc, Z.x0)), Math.max(0, Math.min(Lc, Z.x1))); zs.push(Math.max(0, Math.min(Hc, Z.z0)), Math.max(0, Math.min(Hc, Z.z1))); });
    trous.forEach(function (Z) { xs.push(Math.max(0, Z.x0), Math.min(Lc, Z.x1)); zs.push(Math.min(Hc, Z.z1)); });
    function uniq(a) { a.sort(function (p, q) { return p - q; }); return a.filter(function (v, k) { return k === 0 || v - a[k - 1] > 0.5; }); }
    xs = uniq(xs); zs = uniq(zs);
    var nx = xs.length - 1, nz = zs.length - 1, niv = [];
    for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
      var xm = (xs[i] + xs[i + 1]) / 2, zm = (zs[j] + zs[j + 1]) / 2, d = 0;
      zones.forEach(function (Z) { if (xm > Z.x0 && xm < Z.x1 && zm > Z.z0 && zm < Z.z1 && Math.abs(Z.d) > Math.abs(d)) d = Z.d; });
      if (trous.some(function (Z) { return xm > Z.x0 && xm < Z.x1 && zm < Z.z1; })) d = null;   // percé
      niv.push(d);
    }
    var pos = [], uv = [], idx = [];
    function sommet(x, z, d) { pos.push(G[0] + e[0] * x / 100 + nI[0] * d / 100, G[1] + e[1] * x / 100 + nI[1] * d / 100, hz + z / 100); uv.push(x / Lc, z / Hc); return pos.length / 3 - 1; }
    // un quadrilatère dont la face regarde n (repère 3D)
    function quad(a, b, cc, dd, n) {
      var P = function (k) { return [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]]; }, A = P(a), B = P(b), C = P(cc);
      var u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      var cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0) idx.push(a, b, cc, a, cc, dd); else idx.push(a, cc, b, a, dd, cc);
    }
    var face = [nI[0], nI[1], 0];
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) {
      var d0 = niv[j * nx + i]; if (d0 == null) continue;
      quad(sommet(xs[i], zs[j], d0), sommet(xs[i + 1], zs[j], d0), sommet(xs[i + 1], zs[j + 1], d0), sommet(xs[i], zs[j + 1], d0), face);
      // retour avec la voisine de droite : il regarde vers le morceau le plus en retrait
      if (i + 1 < nx) {
        var d1 = niv[j * nx + i + 1];
        if (d1 != null && Math.abs(d1 - d0) > 0.3) { var x = xs[i + 1]; quad(sommet(x, zs[j], d0), sommet(x, zs[j], d1), sommet(x, zs[j + 1], d1), sommet(x, zs[j + 1], d0), d0 > d1 ? [e[0], e[1], 0] : [-e[0], -e[1], 0]); }
      }
      if (j + 1 < nz) {
        var d2 = niv[(j + 1) * nx + i];
        if (d2 != null && Math.abs(d2 - d0) > 0.3) { var z = zs[j + 1]; quad(sommet(xs[i], z, d0), sommet(xs[i + 1], z, d0), sommet(xs[i + 1], z, d2), sommet(xs[i], z, d2), d0 > d2 ? [0, 0, 1] : [0, 0, -1]); }
      }
      // le dessus et le dessous d'un morceau qui avance, au plafond et au sol ne se voient pas : rien à faire
    }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    g.userData.plan = [nI[0], nI[1], 0, -(nI[0] * G[0] + nI[1] * G[1])];   // de dehors, tout le mur disparaît, retours compris
    // les tableaux des portes (côtés et dessous du linteau, dans l'épaisseur du mur) : une géométrie à part, d'une seule couleur
    if (trous.length) {
      pos = []; uv = []; idx = [];
      trous.forEach(function (Z) {
        var a = Math.max(0, Z.x0), b = Math.min(Lc, Z.x1), h = Math.min(Hc, Z.z1);
        quad(sommet(a, 0, 0), sommet(a, 0, -TABLEAU), sommet(a, h, -TABLEAU), sommet(a, h, 0), [e[0], e[1], 0]);
        quad(sommet(b, 0, 0), sommet(b, 0, -TABLEAU), sommet(b, h, -TABLEAU), sommet(b, h, 0), [-e[0], -e[1], 0]);
        quad(sommet(a, h, 0), sommet(b, h, 0), sommet(b, h, -TABLEAU), sommet(a, h, -TABLEAU), [0, 0, -1]);
        quad(sommet(a, 0, 0), sommet(b, 0, 0), sommet(b, 0, -TABLEAU), sommet(a, 0, -TABLEAU), [0, 0, 1]);   // le seuil
      });
      var gt = new T.BufferGeometry();
      gt.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gt.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); gt.setIndex(idx); gt.computeVertexNormals();
      g.userData.tableaux = gt;
    }
    return g;
  }
  // Un objet mesuré (cubes de 5 cm, couleurs lues sur les photos) : seules les faces qui donnent sur le vide sont faites,
  // un peu plus sombres sur les côtés et dessous, pour qu'on lise le volume.
  function objetEnCubes(ob, P2, hz) {
    if (!ob || !ob.v || !ob.v.length) return null;
    var nx = ob.d[0], ny = ob.d[1], nz = ob.d[2], pas = ob.pas || 5, ens = {}, pos = [], col = [], idx = [];
    ob.v.forEach(function (v) { ens[v] = 1; });
    function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    var FACES = [[1, 0, 0, 0.85], [-1, 0, 0, 0.85], [0, 1, 0, 0.8], [0, -1, 0, 0.8], [0, 0, 1, 1], [0, 0, -1, 0.6]];
    ob.v.forEach(function (v, k) {
      var i = v % nx, j = Math.floor(v / nx) % ny, kz = Math.floor(v / (nx * ny));
      var hex = ob.c ? ob.c.substr(k * 6, 6) : "9a948a", rgb = [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)].map(lin);
      FACES.forEach(function (F) {
        var a = i + F[0], b = j + F[1], c = kz + F[2];
        if (a >= 0 && b >= 0 && c >= 0 && a < nx && b < ny && c < nz && ens[a + nx * (b + ny * c)]) return;
        // les 4 coins de la face (cm, repère du plan), puis vers la 3D (x, −y, z)
        var x0 = ob.o[0] + i * pas, y0 = ob.o[1] + j * pas, z0 = ob.o[2] + kz * pas, q = [];
        var coins = F[0] ? [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (t) { return [F[0] > 0 ? 1 : 0, t[0], t[1]]; })
          : F[1] ? [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (t) { return [t[0], F[1] > 0 ? 1 : 0, t[1]]; })
          : [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (t) { return [t[0], t[1], F[2] > 0 ? 1 : 0]; });
        var base = pos.length / 3;
        coins.forEach(function (t) { var p = P2(x0 + t[0] * pas, y0 + t[1] * pas); pos.push(p[0], p[1], hz + (z0 + t[2] * pas) / 100); col.push(rgb[0] * F[3], rgb[1] * F[3], rgb[2] * F[3]); });
        // la face doit regarder F (repère du plan) : en 3D, y est retourné
        var n3 = [F[0], -F[1], F[2]], A = [pos[base * 3], pos[base * 3 + 1], pos[base * 3 + 2]], B = [pos[base * 3 + 3], pos[base * 3 + 4], pos[base * 3 + 5]], C = [pos[base * 3 + 6], pos[base * 3 + 7], pos[base * 3 + 8]];
        var u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
        var cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        if (cr[0] * n3[0] + cr[1] * n3[1] + cr[2] * n3[2] >= 0) idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      });
    });
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  var cubesMat = null;
  function matiereCubes() {
    if (!cubesMat) { cubesMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); cubesMat.userData.sansOmbre = true; cubesMat.userData.photo = true; }
    return cubesMat;
  }

  function assombrir(c) { return "#" + [1, 3, 5].map(function (k) { return ("0" + Math.round(parseInt(c.substr(k, 2), 16) * 0.86).toString(16)).slice(-2); }).join(""); }
  function construireEtat(M, Lg, pieces, zDe, seule) {
    M.vider();
    var zone = new T.Box3(), contour = [], centres = [];
    pieces.forEach(function (p) {
      var E = p.etat, hz = zDe(p), H = E.hauteur / 100, n = E.coins.length, sens = E.sens < 0 ? -1 : 1;
      var P2 = function (x, y) { return [(p.x + x) / 100, -(p.y + y) / 100]; };
      var pts = E.coins.map(function (c) { return P2(c[0], c[1]); });
      pts.forEach(function (q) { zone.expandByPoint(new T.Vector3(q[0], q[1], hz)); zone.expandByPoint(new T.Vector3(q[0], q[1], hz + H)); contour.push([q[0], q[1], hz], [q[0], q[1], hz + H]); });
      var gp = new T.Group(); gp.name = "etat-" + p.id; gp.userData.piece = p.id; M.racine.add(gp);
      function matiere(x, repli) { var d = x && x.nom && Lg.photo ? Lg.photo(x.nom) : null; return M.matierePhoto(d ? x.nom : null, d, (x && x.couleur) || repli); }
      var teinte = "#D8D2C6"; Object.keys(E.murs).some(function (i) { if (E.murs[i].couleur) { teinte = E.murs[i].couleur; return true; } return false; });
      var centre3 = [pts.reduce(function (t, q) { return t + q[0]; }, 0) / n, pts.reduce(function (t, q) { return t + q[1]; }, 0) / n];
      // les murs : un rectangle par côté, l'image de gauche à droite comme on la voit de la pièce
      for (var i = 0; i < n; i++) {
        var x = E.murs[i]; if (!x) continue;   // côté ouvert
        var a = pts[i], b = pts[(i + 1) % n], d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]); if (L < 0.05) continue;
        var gm = murEnRelief(sens > 0 ? a : b, sens > 0 ? b : a, L, hz, H, centre3, x.relief, x.trous), pm = gm.userData.plan;
        gp.add(M.maille(gm, matiere(x, teinte), { ombre: false, recoit: false, cote: i, zmin: hz, plan: pm }));
        if (gm.userData.tableaux) gp.add(M.maille(gm.userData.tableaux, matiere({ couleur: assombrir(x.couleur || teinte) }, teinte), { ombre: false, recoit: false, zmin: hz, plan: pm }));
      }
      // le sol et le plafond : le contour mesuré ; l'image couvre le rectangle qui l'entoure (x, y, dx, dy en cm)
      function plat(x, z, versLeBas, repli) {
        var g = new T.ShapeGeometry(new T.Shape(pts.map(function (q) { return new T.Vector2(q[0], q[1]); })));
        var pos = g.attributes.position, uv = [], k, bx = x && x.dx ? x : null;
        for (k = 0; k < pos.count; k++) {
          var px = pos.getX(k) * 100 - p.x, py = -pos.getY(k) * 100 - p.y;
          uv.push(bx ? (px - bx.x) / bx.dx : 0, bx ? 1 - (py - bx.y) / bx.dy : 0);
        }
        g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
        g.translate(0, 0, z);
        if (versLeBas) { var idx = g.index.array; for (k = 0; k < idx.length; k += 3) { var s0 = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = s0; } }
        g.computeVertexNormals();
        gp.add(M.maille(g, matiere(x, repli), { ombre: false, recoit: false, ras: !versLeBas, zmin: z }));
      }
      plat(E.sol, hz, false, (E.sol && E.sol.couleur) || "#A89F92");
      (E.objets || []).forEach(function (ob) {
        // les objets reconnus : leur modèle 3D, à leur place et à leur taille mesurées (objets-scan.js)
        if (!ob.type) return;
        if (ob.type === "autre") return;   // reconnu mais sans modèle 3D : il reste sur la photo plutôt qu'en masse informe
        if (ob.src === "mesure") return;   // un nom deviné n'est jamais posé : il attend d'être confirmé dans la liste
        if (window.ObjetsScan) try { var go = window.ObjetsScan.construire(M, ob, P2, hz); go.userData.groupe = true; go.userData.objet = true; go.userData.objetId = ob.id; gp.add(go); } catch (e) { if (window.console) console.warn("objet", ob.type, e); }
      });
      // un état d'avant la 0.94 : ses volumes de cubes
      (E.objets || []).forEach(function (ob) { if (ob.type) return; var g2 = objetEnCubes(ob, P2, hz); if (g2) gp.add(M.maille(g2, matiereCubes(), { ombre: false, recoit: false, objet: true, zmin: hz })); });
      plat(E.plafond, hz + H, true, (E.plafond && E.plafond.couleur) || "#E6E2DA");
      var cx = pts.reduce(function (s, q) { return s + q[0]; }, 0) / n, cy = pts.reduce(function (s, q) { return s + q[1]; }, 0) / n;
      var c = { nom: p.nom, id: p.id, z: hz, H: H, c: [cx, cy], etage: p.etage || 0, n: p.n || null, niveau: p.niveauNom || null, date: E.date, poly: pts };
      // d'où les photos ont été prises, et vers où regardait la première : la vue la plus juste
      if (E.oeil) { var o2 = P2(E.oeil[0], E.oeil[1]); c.oeil = [o2[0], o2[1], hz + Math.max(1, Math.min(H - 0.2, E.oeil[2] / 100))]; if (E.cap) c.cap = [E.cap[0], -E.cap[1]]; }
      centres.push(c);
    });
    var boiteVue = zone.clone();
    zone.min.x -= 0.4; zone.min.y -= 0.4; zone.max.x += 0.4; zone.max.y += 0.4; zone.max.z += 0.15; zone.min.z -= 0.16;
    M.lumiere({ zone: zone, soleil: [0.5, -0.75, 1.3], fenetre: null, rebonds: [], ton: "sans", etalon: false, expo: 1 });
    var niv = {}; centres.forEach(function (c) { var k = c.n || c.etage; if (!niv[k] || c.z < niv[k].z) niv[k] = { etage: c.etage, n: c.n, nom: c.niveau, z: c.z, H: Math.max(c.H, niv[k] ? niv[k].H : 0) }; });
    var info = { pieces: centres, boite: boiteVue, seule: seule, etat: true, contour: contour,
      niveaux: Object.keys(niv).map(function (k) { return niv[k]; }).sort(function (a, b) { return a.z - b.z; }) };
    info.vue = function (az, el) { return M.cadrer(contour, az != null ? az : -2.3, el != null ? el : seule ? 0.72 : 0.95); };
    M.aller(info.vue());
    return info;
  }

  // La part d'un contour (m) comprise dans un quadrilatère convexe, rentrée de 4 mm (un trou ne doit pas toucher le bord).
  function dansQuad(pts, quad) {
    var aire = 0, r = pts.slice(); quad.forEach(function (a, i) { var b = quad[(i + 1) % 4]; aire += a[0] * b[1] - b[0] * a[1]; });
    quad.forEach(function (a, i) {
      var b = quad[(i + 1) % 4], s = aire > 0 ? 1 : -1, d = function (q) { return ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) * s; }, n = [];
      r.forEach(function (q, j) {
        var t = r[(j + 1) % r.length], dq = d(q), dt = d(t);
        if (dq >= 0) n.push(q);
        if (dq * dt < 0) n.push([q[0] + (t[0] - q[0]) * dq / (dq - dt), q[1] + (t[1] - q[1]) * dq / (dq - dt)]);
      });
      r = n;
    });
    if (r.length < 3) return [];
    var cx = 0, cy = 0; r.forEach(function (q) { cx += q[0] / r.length; cy += q[1] / r.length; });
    return r.map(function (q) { var x = cx - q[0], y = cy - q[1], l = Math.hypot(x, y) || 1; return [q[0] + x / l * 0.006, q[1] + y / l * 0.006]; });
  }

  // Les quatre coins d'un élément du plan assemblé (cm, repère du plan) : centre, largeur w, longueur d, angle a (degrés).
  function coinsElement(e) {
    var T0 = (window.Maison && window.Maison.TYPES_ELEMENT[e.type]) || { w: 40, d: 40 }, w = (e.w || T0.w) / 2, d = (e.d || T0.d) / 2, a = (e.a || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return [[-w, -d], [w, -d], [w, d], [-w, d]].map(function (q) { return [e.x + q[0] * c - q[1] * s, e.y + q[0] * s + q[1] * c]; });
  }

  // Les portes d'une pièce voisine dont le mur touche celui-ci (même ligne, sens opposé, à moins de 15 cm) : on perce aussi ce mur.
  function empruntees(l, p, mu) {
    var Lg = window.Logement, r = [], ax = p.x + mu.a.x, ay = p.y + mu.a.y;
    l.pieces.forEach(function (q) {
      if (q === p || (q.etage || 0) !== (p.etage || 0) || q.type === "exterieur") return;
      Lg.murs(q).forEach(function (mq) {
        if (mq.ux * mu.ux + mq.uy * mu.uy > -0.98) return;
        var bx = q.x + mq.a.x, by = q.y + mq.a.y;
        if (Math.abs((bx - ax) * mu.nx + (by - ay) * mu.ny) > 15) return;
        Lg.ouverturesDuMur(q, mq.i).forEach(function (o) {
          if (o.type === "fenetre") return;
          var t1 = (bx + mq.ux * o.pos - ax) * mu.ux + (by + mq.uy * o.pos - ay) * mu.uy, t2 = (bx + mq.ux * (o.pos + o.larg) - ax) * mu.ux + (by + mq.uy * (o.pos + o.larg) - ay) * mu.uy;
          var a = Math.max(0, Math.min(t1, t2)), b = Math.min(mu.long, Math.max(t1, t2));
          if (b - a > 20) r.push({ id: "v" + o.id, type: o.type, pos: a, larg: b - a, haut: o.haut, allege: o.allege || 0, emprunt: true });
        });
      });
    });
    return r;
  }

  // Un équipement : posé sur le mur le plus proche (prise, interrupteur, arrivée d'eau, tableau…) ou au sol (sanitaires).
  function equipement(M, Lg, p, e, hz, H, P2, gp, ms, l, visMur) {
    var ty = Lg.EQUIPEMENTS[e.type]; if (!ty) return;
    var HAUTEURS = { evier: 90, lavabo: 85, douche: 200, baignoire: 55, wc: 78, "lave-linge": 85, "plan-travail": 90, "chauffe-eau": 140, radiateur: 60, chaudiere: 75 };
    if (ty.w) {
      var g = A.Meubles.construire(M, e.type, e.w || ty.w, e.d || ty.d, HAUTEURS[e.type] || 80, { style: p.style || l.style || "scandinave" });
      if (g) {
        var a = (e.a || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), c0 = P2(e.x, e.y);
        g.matrixAutoUpdate = false;
        g.matrix.makeBasis(new T.Vector3(ca, -sa, 0), new T.Vector3(-sa, -ca, 0), new T.Vector3(0, 0, 1)).setPosition(c0[0], c0[1], hz);
        g.traverse(function (x) { if (x.isMesh) x.userData.zmin = hz; });
        gp.add(g);
      }
      return;
    }
    // le mur le plus proche
    var best = null;
    ms.forEach(function (mu) {
      var t = (e.x - mu.a.x) * mu.ux + (e.y - mu.a.y) * mu.uy, d = (e.x - mu.a.x) * mu.nx + (e.y - mu.a.y) * mu.ny;
      if (t < -5 || t > mu.long + 5) return;
      if (!best || Math.abs(d) < Math.abs(best.d)) best = { mu: mu, t: Math.max(4, Math.min(mu.long - 4, t)), d: d };
    });
    var z = (e.z != null ? e.z : ty.z) / 100, auPlafond = e.type === "point-lumineux" || (e.type === "bouche-vmc" && z > H - 0.3);
    var g2 = new T.Group(), lot = new Lot(), couleur = M.matiere("plastique", ty.c, { cle: "repere" }), blanc = M.matiere("plastique", "#F4F3F0");
    function b(mat, w, h, d, x, y, zz, r) { var gg = A.pave(w, h, d, r || 0.002); gg.translate(x || 0, y || 0, (zz || 0) + d / 2); lot.ajouter(gg, mat); }
    function cyl(mat, r, d, x, y, zz) { var gg = new T.CylinderGeometry(r, r, d, 20); gg.rotateX(Math.PI / 2); gg.translate(x || 0, y || 0, (zz || 0) + d / 2); lot.ajouter(gg, mat); }
    // repère local : x le long du mur, y vers le haut, z vers la pièce
    if (e.type === "prise") { b(blanc, 0.082, 0.082, 0.009, 0, 0, 0, 0.004); cyl(M.matiere("plastique", "#E6E4DF"), 0.019, 0.004, 0, 0, 0.0075); cyl(M.matiere("mat", "#3A3A3A"), 0.0024, 0.002, -0.0095, 0, 0.011); cyl(M.matiere("mat", "#3A3A3A"), 0.0024, 0.002, 0.0095, 0, 0.011); }
    else if (e.type === "interrupteur") { b(blanc, 0.082, 0.082, 0.009, 0, 0, 0, 0.004); b(M.matiere("plastique", "#FBFAF8"), 0.05, 0.05, 0.006, 0, 0, 0.008, 0.002); }
    else if (e.type === "tableau") { b(blanc, 0.27, 0.36, 0.09, 0, 0, 0, 0.008); b(M.matiere("plastique", "#C9CCD0", { alpha: 0.75, cle: "volet" }), 0.22, 0.12, 0.004, 0, 0.04, 0.09, 0.002); b(couleur, 0.03, 0.012, 0.003, 0.1, -0.15, 0.09); }
    else if (e.type === "eau-froide" || e.type === "eau-chaude") { cyl(M.matiere("inox", "#D0D2D4"), 0.011, 0.035, 0, 0, 0); cyl(M.matiere("inox", "#D0D2D4"), 0.024, 0.004, 0, 0, 0); cyl(couleur, 0.014, 0.012, 0, 0, 0.035); }
    else if (e.type === "evacuation") { cyl(M.matiere("plastique", "#8B8E96"), 0.022, 0.04, 0, 0, 0); cyl(M.matiere("mat", "#2A2A2A"), 0.018, 0.001, 0, 0, 0.04); }
    else if (e.type === "vanne" || e.type === "compteur-eau") { cyl(M.matiere("laiton", "#C8A75A"), 0.014, 0.05, 0, 0, 0); b(M.matiere("laiton", "#C8A75A"), 0.06, 0.03, 0.03, 0, 0, 0.03, 0.006); b(couleur, 0.07, 0.012, 0.012, 0, 0.026, 0.04, 0.003);
      if (e.type === "compteur-eau") cyl(M.matiere("plastique", "#2B4C7E"), 0.04, 0.045, 0.08, 0, 0.02); }
    else if (e.type === "bouche-vmc") { cyl(blanc, 0.07, 0.012, 0, 0, 0); cyl(M.matiere("plastique", "#E8E6E1"), 0.045, 0.01, 0, 0, 0.012); }
    else if (e.type === "point-lumineux") { cyl(blanc, 0.05, 0.02, 0, 0, 0); cyl(M.matiere("lampe", "#FFF4DC"), 0.03, 0.05, 0, 0, 0.02); }
    else b(couleur, 0.06, 0.06, 0.03);
    var q = P2(e.x, e.y);
    if (auPlafond) {
      g2.matrix.makeBasis(new T.Vector3(1, 0, 0), new T.Vector3(0, -1, 0), new T.Vector3(0, 0, -1)).setPosition(q[0], q[1], hz + H - 0.001);
    } else if (best && Math.abs(best.d) < 40) {
      var mu = best.mu, o = P2(mu.a.x + mu.ux * best.t, mu.a.y + mu.uy * best.t), u = [mu.ux, -mu.uy], ni = [mu.nx, -mu.ny];
      // repère direct : x = u si (u, haut, ni) est direct, sinon -u
      var sx = (u[1] * 0 - 0 * 1) * ni[0] + (0 * 0 - u[0] * 1) * -ni[1];   // (u × haut) · ni
      var ux = (u[1] * ni[0] - u[0] * ni[1]) > 0 ? 1 : -1;
      g2.matrix.makeBasis(new T.Vector3(u[0] * ux, u[1] * ux, 0), new T.Vector3(0, 0, 1), new T.Vector3(ni[0], ni[1], 0)).setPosition(o[0] + ni[0] * 0.0005, o[1] + ni[1] * 0.0005, hz + z);
      g2.userData = { groupe: true, plan: visMur[mu.i].plan, masque: visMur[mu.i].masque, rasant: visMur[mu.i].rasant };
    } else {
      g2.matrix.makeBasis(new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)).setPosition(q[0], q[1], hz + Math.max(0, z - 0.03));
    }
    g2.matrixAutoUpdate = false; g2.matrixWorldNeedsUpdate = true;
    lot.mailles(M, auPlafond ? { plafond: true, zmin: hz + H } : { zmin: hz + z }, g2);
    gp.add(g2);
  }

  A.Logement = { construire: construire, Lot: Lot, dehors: dehors, aUnEtat: aUnEtat };
})();
