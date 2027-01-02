// Moteur 3D d'Aplomb (pièces, maison, atelier) : three.js, matières PBR, lumière d'environnement, soleil et ciel
// avec ombres, image affinée par accumulation dès que la vue ne bouge plus.
//
// Pourquoi ce moteur remplace la visionneuse maison (visionneuse.js, gardée pour les schémas des tutoriels) :
// elle n'avait ni textures, ni cartes de relief, ni éclairage par l'environnement, ni modèles glTF. Tout cela existe
// dans three.js (licence MIT), qui tient dans un seul script, sans réseau.
//
// Repère : mètres, x à droite, y vers le fond, z vers le haut (comme logement.js et atelier.js).
"use strict";
var Aplomb3D = (function () {
  var T = THREE;
  T.Object3D.DEFAULT_UP.set(0, 0, 1);
  var ici = ((document.currentScript && document.currentScript.src) || "").replace(/[^\/]*$/, "");

  // ------------------------------------------------------------ ressources (textures, modèles)
  // Chaque ressource est un petit script qui appelle Aplomb3D.definir(nom, données) : il se charge par <script>,
  // ce qui marche aussi dans l'appli (page ouverte en file://, où fetch et XMLHttpRequest sont refusés).
  var depot = {}, enCours = {};
  function definir(nom, d) { depot[nom] = d; }
  // Dans l'appli, le modèle est compressé à la fabrication (app/build.gradle.kts, compacterModeles) : « glbz » au lieu
  // de « glb ». On le déplie une fois ; la suite le lit comme avant (octets accepte les deux).
  function deplie(d) {
    if (!d || !d.glbz) return Promise.resolve(d || null);
    var flux = new Blob([octets(d.glbz)]).stream().pipeThrough(new DecompressionStream("deflate"));
    return new Response(flux).arrayBuffer().then(function (b) { d.glb = new Uint8Array(b); delete d.glbz; return d; });
  }
  function charger(nom) {
    if (depot[nom] && !depot[nom].glbz) return Promise.resolve(depot[nom]);
    // Un réseau qui flanche (le site, sur un téléphone) : deux nouveaux essais avant de renoncer, sinon l'objet manque ou
    // s'affiche avec tout son lot. Un renoncement ne se retient pas : la prochaine demande réessaie.
    if (!enCours[nom]) enCours[nom] = new Promise(function (ok) {
      (function essayer(n) {
        var s = document.createElement("script"); s.src = ici + nom + ".js";
        s.onload = function () { deplie(depot[nom]).then(ok, function (e) { console.error("modèle illisible", nom, e); ok(null); }); };
        s.onerror = function () { s.remove(); if (n < 2 && location.protocol !== "file:") setTimeout(function () { essayer(n + 1); }, 250 * (n + 1)); else { delete enCours[nom]; ok(null); } };
        document.head.appendChild(s);
      })(0);
    });
    return enCours[nom];
  }
  // Géométrie compactée : chaque maille est rangée à une échelle différente par axe, mais ses normales sont celles de
  // l'objet réel. Sans cette correction, three.js les redresse vers l'axe le plus mince : chanfreins et gorges s'effacent.
  function normales(scene) {
    var fait = [];
    scene.traverse(function (o) {
      if (!o.isMesh || !o.geometry.attributes.normal || !o.geometry.attributes.position.normalized || fait.indexOf(o.geometry) >= 0) return;
      var e = o.scale, m = Math.max(e.x, e.y, e.z);
      if (Math.min(e.x, e.y, e.z) > m * 0.999) return;
      var N = o.geometry.attributes.normal, n = N.count, B = new Int16Array(n * 3), i, x, y, z, l;
      for (i = 0; i < n; i++) {
        x = N.getX(i) * e.x; y = N.getY(i) * e.y; z = N.getZ(i) * e.z; l = 32767 / (Math.hypot(x, y, z) || 1);
        B[i * 3] = x * l; B[i * 3 + 1] = y * l; B[i * 3 + 2] = z * l;
      }
      o.geometry.setAttribute("normal", new T.BufferAttribute(B, 3, true)); fait.push(o.geometry);
    });
    return scene;
  }
  function octets(b64) {
    if (typeof b64 !== "string") return b64;   // déjà déplié (charger)
    var s = atob(b64), t = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) t[i] = s.charCodeAt(i);
    return t;
  }

  // ------------------------------------------------------------ niveaux de qualité
  // Fluide : une image directe, textures réduites, ombres simples. Belle : textures 1k, image affinée en 24 passes
  // (ombres douces du soleil, ciel qui s'occulte dans les angles et sous les meubles). Ultra : pleine résolution,
  // ombres plus fines, 64 passes.
  var NIVEAUX = [
    { nom: "Fluide", dpr: 1.3, soleil: 1024, ciel: 512, passes: 1, tex: 512, aniso: 2, poursuite: 0.9, lisse: true },
    { nom: "Belle", dpr: 2, soleil: 2048, ciel: 1024, passes: 24, tex: 1024, aniso: 4, poursuite: 0.85, lisse: true },
    { nom: "Ultra", dpr: 3, soleil: 4096, ciel: 2048, passes: 64, tex: 1024, aniso: 8, poursuite: 0.8, lisse: true }
  ];

  // Suite à faible discordance (R2) : des points bien répartis dans le carré, pour les tirages de l'accumulation.
  function r2(n, d) { var a = 0.7548776662466927, b = 0.5698402909980532; return [(0.5 + a * n + d * 0.37) % 1, (0.5 + b * n + d * 0.61) % 1]; }

  // ------------------------------------------------------------ matières
  // Une matière = une famille (parquet, mur peint, tissu…) + une couleur. Les cartes viennent de tex/<nom>.js :
  // c couleur, n relief, r occlusion / rugosité / métal ; taille : ce que couvre l'image, en mètres.
  // carte : la couleur vient de l'image (ramenée à la teinte demandée) ; sinon la teinte seule, l'image donne le relief.
  var FAMILLES = {
    parquet: { tex: "laminate_floor_02", carte: true, rugo: 0.82, relief: 0.45, env: 0.4, echelle: 1.5 },   // lames de 19 cm
    plancher: { tex: "wood_floor", carte: true, rugo: 0.9, relief: 0.8, env: 0.5 },
    carrelage: { tex: "interior_tiles", carte: true, rugo: 0.75, relief: 0.8, env: 0.7, echelle: 0.45 },   // des carreaux de 60 cm, posés en diagonale
    dalles: { tex: "concrete_tiles_02", carte: true, rugo: 1, relief: 1, env: 0.4 },
    beton: { tex: "brushed_concrete", carte: true, rugo: 0.95, relief: 0.6, env: 0.45 },
    brique: { tex: "red_brick_03", carte: true, rugo: 1, relief: 1.2, env: 0.3 },
    pierre: { tex: "stone_brick_wall_001", carte: true, rugo: 1, relief: 1.3, env: 0.3 },
    mur: { tex: "plastered_wall", rugo: 0.96, relief: 0.35, env: 0.35, echelle: 0.8 },
    murlisse: { rugo: 0.95, env: 0.3 },   // peinture mate bien tirée (pièces en photo)
    crepi: { tex: "plastered_wall", rugo: 1, relief: 0.32, env: 0.25, echelle: 0.55 },       // enduit de façade gratté
    enduit: { tex: "plastered_wall", rugo: 1, relief: 0.9, env: 0.3, echelle: 1.2 },
    chene: { tex: "oak_veneer_01", carte: true, rugo: 0.85, relief: 0.5, env: 0.5, echelle: 0.55 },
    chenefil: { tex: "oak_veneer_05", carte: true, rugo: 1, relief: 0.45, env: 0.32, echelle: 0.6 },   // chêne à fil droit (lames de parquet)
    pinclair: { tex: "deco_pin", carte: true, rugo: 1, relief: 1, env: 0.35 },          // les matières « deco_ » : calculées dans Blender (3d/decors/cuire.py)
    pintraite: { tex: "deco_pintraite", carte: true, rugo: 1, relief: 1, env: 0.3 },
    lattes: { tex: "deco_lattes", carte: true, rugo: 1, relief: 1.1, env: 0.2 },
    planches: { tex: "deco_planches", carte: true, rugo: 1, relief: 1, env: 0.4 },      // un habillage de planches peintes, joints verticaux
    gressatine: { tex: "deco_carrelage", carte: true, rugo: 0.72, relief: 0.8, env: 1.5 },     // grès satiné, carreaux de 40 cm
    paillasson: { tex: "deco_paillasson", carte: true, rugo: 0.95, relief: 1.2, env: 0.15 },
    toile: { tex: "deco_toile", carte: true, rugo: 0.95, relief: 0.7, env: 0.25, voile: 0.4 },
    resineux: { tex: "oak_veneer_05", carte: true, rugo: 0.8, relief: 0.4, env: 0.32, echelle: 0.6 },    // sapin, pin, contreplaqué : fil droit et discret
    pin: { tex: "coated_pine_02", carte: true, rugo: 0.85, relief: 0.5, env: 0.3 },                      // pin à nœuds (clôtures, bois d'extérieur)
    gazon: { tex: "leafy_grass", carte: true, rugo: 1, relief: 1.3, env: 0.2 },
    terre: { tex: "terre_calculee", carte: true, rugo: 1, relief: 1.1, env: 0.18 },                      // les trois matières de fouille : calculées (outils/films/matieres_sol.py)
    gravier: { tex: "gravier_calcule", carte: true, rugo: 1, relief: 1.1, env: 0.25 },
    sable: { tex: "sable_calcule", carte: true, rugo: 1, relief: 0.6, env: 0.25 },
    // « hab_ » : les revêtements de la vue 3D du logement, chaque lame et chaque carreau différent (3d/decors/habitat.py)
    lames: { tex: "hab_lames", carte: true, rugo: 1, relief: 1, env: 0.4 },
    chevron: { tex: "hab_chevron", carte: true, rugo: 1, relief: 1, env: 0.4 },
    baton: { tex: "hab_baton", carte: true, rugo: 1, relief: 1, env: 0.4 },
    gres60: { tex: "hab_gres", carte: true, rugo: 1, relief: 0.8, env: 0.6 },
    marbre: { tex: "hab_marbre", carte: true, rugo: 1, relief: 0.7, env: 0.8 },
    damier: { tex: "hab_damier", carte: true, rugo: 1, relief: 0.7, env: 0.8 },
    tomette: { tex: "hab_tomette", carte: true, rugo: 1, relief: 1, env: 0.4 },
    ciment: { tex: "hab_ciment", carte: true, rugo: 1, relief: 0.8, env: 0.4 },
    terrazzo: { tex: "hab_terrazzo", carte: true, rugo: 1, env: 0.7 },
    jonc: { tex: "hab_jonc", carte: true, rugo: 1, relief: 1.2, env: 0.2 },
    murpeint: { tex: "hab_rouleau", rugo: 0.93, relief: 0.8, env: 0.3 },       // peinture passée au rouleau
    cire: { tex: "hab_chaux", carte: true, rugo: 0.55, relief: 0.35, env: 0.6, echelle: 1.3 },   // béton ciré : des nuages, presque lisse
    chaux: { tex: "hab_chaux", carte: true, rugo: 1, relief: 1, env: 0.25 },
    metro: { tex: "hab_metro", carte: true, rugo: 1, relief: 1, env: 1 },
    zellige: { tex: "hab_zellige", carte: true, rugo: 1, relief: 1, env: 1 },
    faience: { tex: "hab_faience", carte: true, rugo: 1, relief: 0.9, env: 1 },
    briques: { tex: "hab_brique", carte: true, rugo: 1, relief: 1, env: 0.25 },
    briqueblanche: { tex: "hab_briqueblanche", carte: true, rugo: 1, relief: 1, env: 0.3 },
    lin: { tex: "hab_lin", carte: true, rugo: 1, relief: 1, env: 0.25 },
    rayures: { tex: "hab_rayures", carte: true, rugo: 1, relief: 1, env: 0.3 },
    eventails: { tex: "hab_eventails", carte: true, rugo: 1, relief: 1, env: 0.3 },
    feuillage: { tex: "hab_feuillage", carte: true, rugo: 0.9, relief: 1, env: 0.25 },
    tasseaux: { tex: "hab_tasseaux", carte: true, rugo: 1, relief: 1.2, env: 0.3, ao: 1 },
    gouttelette: { tex: "hab_gouttelette", rugo: 0.95, relief: 1, env: 0.25 },
    dalles60: { tex: "hab_dalles60", carte: true, rugo: 1, relief: 1, env: 0.25 },
    miroir: { rugo: 0.03, metal: 1, env: 1 },
    rideau: { tex: "hab_lin", carte: true, rugo: 1, relief: 0.5, env: 0.25, voile: 0.4, double: true, echelle: 0.45 },   // étoffes tombantes : rideaux, stores, serviettes
    osier: { tex: "hab_jonc", carte: true, rugo: 1, relief: 1.3, env: 0.2, double: true, echelle: 0.35 },   // paille et osier tressés
    abatmetal: { rugo: 0.45, env: 0.6, double: true },
    plafond: { tex: "ceiling_interior", rugo: 0.95, relief: 0.35, env: 0.3, echelle: 0.7 },
    noyer: { tex: "walnut_veneer", carte: true, rugo: 0.8, relief: 0.5, env: 0.5, echelle: 0.55 },
    tissu: { tex: "rough_linen", rugo: 1, relief: 1.0, env: 0.25, voile: 0.6, echelle: 1.6 },
    boucle: { tex: "curly_teddy_natural", rugo: 1, relief: 1.6, env: 0.2, voile: 0.35, echelle: 2.2 },
    laine: { tex: "curly_teddy_natural", rugo: 1, relief: 0.8, env: 0.4, ao: 0.35, echelle: 2.2 },   // tapis : à plat, il reste clair
    cuir: { tex: "leather_white", rugo: 0.75, relief: 0.8, env: 0.5 },
    laque: { rugo: 0.32, env: 0.8 },          // peint satiné : menuiseries, plinthes, portes
    mat: { rugo: 0.8, env: 0.4 },
    ceramique: { rugo: 0.12, env: 1.0, vernis: 1 },
    plastique: { rugo: 0.45, env: 0.6 },
    acier: { rugo: 0.38, metal: 1, env: 1.0 },
    inox: { rugo: 0.22, metal: 1, env: 1.2 },
    laiton: { rugo: 0.3, metal: 1, env: 1.1 },
    verre: { rugo: 0.03, env: 1.6, verre: 0.16 },
    ecran: { rugo: 0.08, env: 1.2 },
    feuille: { rugo: 0.6, env: 0.4, double: true },
    lampe: { rugo: 0.9, lueur: 1 },
    abatjour: { tex: "rough_linen", rugo: 1, relief: 0.7, env: 0.3, lueur: 0.22, double: true, echelle: 1.2 },
    papier: { rugo: 0.95, env: 0.25 },
    metalpeint: { rugo: 0.42, env: 0.7 },      // acier laqué (époxy)
    gres: { rugo: 0.55, env: 0.5 },            // céramique mate
    herbe: { tex: "leafy_grass", carte: true, rugo: 1, relief: 1.2, env: 0.2 }   // photo de pelouse (Poly Haven, CC0)
  };
  function lin(c) { return new T.Color().setRGB(c[0], c[1], c[2], T.SRGBColorSpace); }
  function rvb(h) {
    if (Array.isArray(h)) return h;
    return [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255];
  }

  // ------------------------------------------------------------ géométrie
  // Des triangles en vrac (positions, normales) -> une géométrie avec des coordonnées de texture en mètres :
  // chaque triangle est projeté selon la face du cube qu'il regarde. fil : l'axe (0, 1, 2) que suit le fil du bois.
  function geometrie(p, n, fil) {
    var nb = p.length / 3, uv = new Float32Array(nb * 2), nf = new Float32Array(p.length);
    for (var t = 0; t < nb; t += 3) {
      var i = t * 3, ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      var nx = Math.abs(ay * bz - az * by), ny = Math.abs(az * bx - ax * bz), nz = Math.abs(ax * by - ay * bx);
      var k = nx >= ny && nx >= nz ? 0 : ny >= nz ? 1 : 2, a = (k + 1) % 3, b = (k + 2) % 3;
      if (fil != null ? b === fil : k === 1) { var s = a; a = b; b = s; }   // le fil du bois (ou l'horizontale des murs) le long de u
      for (var j = 0; j < 3; j++) { uv[(t + j) * 2] = p[i + j * 3 + a]; uv[(t + j) * 2 + 1] = p[i + j * 3 + b]; }
    }
    for (var q = 0; q < p.length; q += 3) {
      var l = Math.hypot(n[q], n[q + 1], n[q + 2]) || 1;
      nf[q] = n[q] / l; nf[q + 1] = n[q + 1] / l; nf[q + 2] = n[q + 2] / l;
    }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(p instanceof Float32Array ? p : new Float32Array(p), 3));
    g.setAttribute("normal", new T.BufferAttribute(nf, 3));
    g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    return g;
  }

  // Un pavé aux arêtes adoucies (chanfrein arrondi r) : c'est l'arête qui accroche la lumière et fait « vrai ».
  function pave(w, d, h, r, seg) {
    r = Math.min(r || 0, w / 2, d / 2, h / 2);
    if (r < 1e-5) { var b = new T.BoxGeometry(w, d, h).toNonIndexed(); return b; }
    seg = seg || (Aplomb3D.finesse < 1 ? 1 : 2);   // (plusieurs pièces à l'écran : des arrondis plus simples, personne ne les voit de si loin)
    var g = new T.BoxGeometry(w, d, h, seg + 2, seg + 2, seg + 2).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal;
    var hx = w / 2 - r, hy = d / 2 - r, hz = h / 2 - r;
    // Chaque sommet est ramené sur un pavé plus petit, puis repoussé de r : les coins et arêtes s'arrondissent.
    // Le deuxième rang de sommets tombe là où l'arrondi finit : au-delà, la face est vraiment plate (sinon elle paraît bombée).
    for (var i = 0; i < P.count; i++) {
      var x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      var gx = w / (seg + 2), gy = d / (seg + 2), gz = h / (seg + 2);
      var fx = Math.abs(x) > w / 2 - gx * 0.75 ? Math.sign(x) * w / 2 : Math.abs(x) > w / 2 - gx * 1.5 ? Math.sign(x) * (w / 2 - r) : x;
      var fy = Math.abs(y) > d / 2 - gy * 0.75 ? Math.sign(y) * d / 2 : Math.abs(y) > d / 2 - gy * 1.5 ? Math.sign(y) * (d / 2 - r) : y;
      var fz = Math.abs(z) > h / 2 - gz * 0.75 ? Math.sign(z) * h / 2 : Math.abs(z) > h / 2 - gz * 1.5 ? Math.sign(z) * (h / 2 - r) : z;
      var cx = Math.max(-hx, Math.min(hx, fx)), cy = Math.max(-hy, Math.min(hy, fy)), cz = Math.max(-hz, Math.min(hz, fz));
      var dx = fx - cx, dy = fy - cy, dz = fz - cz, l = Math.hypot(dx, dy, dz);
      if (l > 1e-9) { P.setXYZ(i, cx + dx / l * r, cy + dy / l * r, cz + dz / l * r); N.setXYZ(i, dx / l, dy / l, dz / l); }
      else P.setXYZ(i, fx, fy, fz);
    }
    return g;
  }
  // Coordonnées de texture en mètres pour une géométrie quelconque (par triangle), après l'avoir placée.
  function deplier(g, fil) {
    if (g.index) g = g.toNonIndexed();
    var p = g.attributes.position.array, r = geometrie(p, g.attributes.normal.array, fil);
    g.setAttribute("uv", r.attributes.uv);
    return g;
  }

  // Un lot : des géométries placées, regroupées par matière (un seul objet à dessiner par matière).
  function Lot() { this.parts = new Map(); }
  Lot.prototype.ajouter = function (g, mat, M4) {
    if (g.index) { var gi = g; g = g.toNonIndexed(); gi.dispose(); }
    if (M4) g.applyMatrix4(M4);
    var l = this.parts.get(mat); if (!l) { l = []; this.parts.set(mat, l); }
    l.push(g);
    return this;
  };
  Lot.prototype.mailles = function (M, drapeaux, parent) {
    var r = [];
    this.parts.forEach(function (gs, mat) {
      var garde = mat.userData.uv;   // cette matière a son propre dépliage (image posée telle quelle)
      gs.forEach(function (x) { for (var k in x.attributes) if (k !== "position" && k !== "normal" && !(garde && k === "uv")) x.deleteAttribute(k); });
      var g = gs.length > 1 ? T.BufferGeometryUtils.mergeGeometries(gs) : gs[0];
      gs.forEach(function (x) { if (x !== g) x.dispose(); });
      if (!garde) g = deplier(g, mat.userData.fil);
      var d = {}; for (var k in drapeaux) d[k] = drapeaux[k];
      if (mat.userData.sansOmbre) d.ombre = false;
      var m = M.maille(g, mat, d); r.push(m); if (parent) parent.add(m);
    });
    return r;
  };

  // ------------------------------------------------------------ la lumière qui rebondit (précalculée, rebonds.js)
  // Toutes les matières éclairées lisent, au point qu'elles dessinent, la lumière précalculée qui y arrive : trois
  // textures 3D (harmoniques sphériques d'ordre 1) qui remplissent la pièce. Tant qu'il n'y a rien (k = 0), rien ne change.
  // Les reflets de la pièce : une image de toute la pièce (sonde cubique) prise une fois depuis son milieu, que les
  // matières reflètent en tenant compte des murs (projection sur la boîte de la pièce) : le parquet reflète les fenêtres
  // là où elles sont. rsK = 0 : le reflet du ciel de studio d'avant.
  var RS = { env: { value: null }, min: { value: new T.Vector3() }, max: { value: new T.Vector3() }, pos: { value: new T.Vector3() }, k: { value: 0 },
    m: { value: 0 } };   // m (« metaux ») : ce qu'un métal renvoie de la pièce, même si L.env est presque nul (sans cela, une poignée en inox y est noire)
  // Le pochoir du soleil : l'ombre des feuillages, peinte une fois vue depuis le soleil, retirée de sa lumière sur tout ce
  // qu'il éclaire (sol, murs, projet). u, v : où chercher dans l'image le point (x, y, z, 1) ; k = 0 : pas de pochoir.
  var GO = { t: { value: new T.Texture() }, u: { value: new T.Vector4() }, v: { value: new T.Vector4() }, k: { value: 0 } };
  var RB = { a: { value: null }, b: { value: null }, c: { value: null }, o: { value: new T.Vector3() }, t: { value: new T.Vector3(1, 1, 1) }, d: { value: new T.Vector3() }, k: { value: 0 } };
  // Un logement entier : chaque pièce a sa lumière et ses reflets (un « lieu »), calculés pour elle seule ; rien ne fuit à
  // travers les murs. Les matières d'une pièce sont des copies qui lisent le lieu de cette pièce (propriété « lieu »).
  // P : 1 pour une pièce ; S : part du soleil reçue ; V : part de la lumière d'ambiance gardée.
  var HORS = { P: { value: 0 }, S: { value: 1 }, V: { value: 1 } }, vide3d;
  function faireLieu(id) {
    return { id: id, mats: new Map(), cible: null, p: null, P: { value: 1 }, S: { value: 1 }, V: { value: 0 },
      RB: { a: { value: vide3d() }, b: { value: vide3d() }, c: { value: vide3d() }, o: { value: new T.Vector3() }, t: { value: new T.Vector3(1, 1, 1) }, d: { value: new T.Vector3() }, k: { value: 0 } },
      RS: { env: { value: null }, min: { value: new T.Vector3() }, max: { value: new T.Vector3() }, pos: { value: new T.Vector3() }, k: { value: 0 }, m: { value: 1 } } };
  }
  (function () {
    function vide() { var t = new T.Data3DTexture(new Uint16Array(4), 1, 1, 1); t.type = T.HalfFloatType; t.needsUpdate = true; return t; }
    vide3d = vide; RB.a.value = vide(); RB.b.value = vide(); RB.c.value = vide();
    var VERT = "#include <common>\nvarying vec3 vRbPos;", POS = "#include <project_vertex>\n#ifdef USE_INSTANCING\nvRbPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvRbPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif";
    var FRAG = "#include <common>\nvarying vec3 vRbPos; uniform highp sampler3D rbA; uniform highp sampler3D rbB; uniform highp sampler3D rbC; uniform vec3 rbO; uniform vec3 rbT; uniform vec3 rbD; uniform float rbK; uniform float rbP; uniform float rbS; uniform float rbV;\n" +
      "uniform samplerCube rsEnv; uniform vec3 rsMin; uniform vec3 rsMax; uniform vec3 rsPos; uniform float rsK; uniform float rsM;\n" +
      "uniform sampler2D goT; uniform vec4 goU; uniform vec4 goV; uniform float goK; uniform float coK;\nfloat goMasque(vec3 p) { return goK > 0.0 ? mix(1.0, texture2D(goT, vec2(dot(goU, vec4(p, 1.0)), dot(goV, vec4(p, 1.0)))).r, goK) : 1.0; }\n" +
      "vec3 rebondsE(vec3 p, vec3 n) { p += n * 0.12; if (rbP > 0.5 || (rsK > 0.0 && goK > 0.0)) p = clamp(p, rsMin + 0.07, rsMax - 0.07);   /* dans l'épaisseur d'un mur percé : la lumière du bord de la pièce */\n vec3 q = (p - rbO) * rbT + rbD; vec4 a = texture(rbA, q), b = texture(rbB, q), c = texture(rbC, q);\n" +
      " vec3 e = a.rgb + vec3(a.a, b.r, b.g) * n.x + vec3(b.b, b.a, c.r) * n.y + c.gba * n.z;\n" +
      // à contre-jour (le mur autour d'une fenêtre), les trois couleurs s'annulent mal : on garde la teinte moyenne du lieu
      " if (rbP > 0.5) { float la = a.r + a.g + a.b + 1e-5, le = e.r + e.g + e.b, k = le / la; e = mix(a.rgb * max(k, 0.22), e, smoothstep(0.3, 0.85, k)); }\n" +
      " return max(e, goK > 0.0 || rbP > 0.5 ? a.rgb * 0.22 : vec3(0.0)) * rbK; }";
    var LUM = "#include <lights_fragment_maps>\n#if defined( RE_IndirectDiffuse )\nif (rbK > 0.0) irradiance += rebondsE(vRbPos, normalize(inverseTransformDirection(normal, viewMatrix)));\n#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )\niblIrradiance *= rbV;\n#endif\n#endif\n" +
      "#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular ) && defined( ENVMAP_TYPE_PMREM )\n" +
      "if (rsK > 0.0 || rbP > 0.5) { vec3 rv = reflect(-geometryViewDir, geometryNormal); rv = normalize(mix(rv, geometryNormal, pow4(material.roughness)));\n" +
      " rv = transformDirectionByInverseViewMatrix(rv, viewMatrix);\n" +
      // pas encore d'image de la pièce à refléter : la lumière qui arrive de ce côté, sans détail
      " if (rsK <= 0.0) radiance += rebondsE(vRbPos, rv) * 0.3183 - iblRadiance; else {\n" +
      " vec3 ga = (rsMax - vRbPos) / rv, gb = (rsMin - vRbPos) / rv, gf = max(ga, gb);\n" +
      " vec3 dir = vRbPos + rv * max(min(min(gf.x, gf.y), gf.z), 0.0) - rsPos;\n" +
      " vec3 sr = textureLod(rsEnv, envMapRotation * dir, roughnessToMip(material.roughness)).rgb * (rbP > 0.5 ? 1.0 : mix(envMapIntensity, max(envMapIntensity, rsM), metalnessFactor));\n" +
      " radiance += (sr - iblRadiance) * rsK; } }\n#endif";
    // (le soleil est la première des lumières directionnelles : voir « lumières »)
    var DIR = T.ShaderChunk.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight );\n#if UNROLLED_LOOP_INDEX == 0\ndirectLight.color *= goMasque(vRbPos) * rbS;\nif (rbP > 0.5) directLight.color *= smoothstep(0.04, 0.34, dot(geometryNormal, directLight.direction));   /* soleil rasant : la carte d'ombres y dessinait des rayures (coussins, rideaux) */\n#endif");
    T.Material.prototype.onBeforeCompile = function (sh) {
      if (sh.fragmentShader.indexOf("#include <lights_fragment_maps>") < 0 || sh.vertexShader.indexOf("#include <project_vertex>") < 0) return;
      var li = this.lieu || HORS, b = li.RB || RB, r = li.RS || RS;
      sh.uniforms.rbA = b.a; sh.uniforms.rbB = b.b; sh.uniforms.rbC = b.c; sh.uniforms.rbO = b.o; sh.uniforms.rbT = b.t; sh.uniforms.rbD = b.d; sh.uniforms.rbK = b.k;
      sh.uniforms.rsEnv = r.env; sh.uniforms.rsMin = r.min; sh.uniforms.rsMax = r.max; sh.uniforms.rsPos = r.pos; sh.uniforms.rsK = r.k; sh.uniforms.rsM = r.m;
      sh.uniforms.rbP = li.P; sh.uniforms.rbS = li.S; sh.uniforms.rbV = li.V;
      sh.uniforms.goT = GO.t; sh.uniforms.goU = GO.u; sh.uniforms.goV = GO.v; sh.uniforms.goK = GO.k; sh.uniforms.coK = { value: this.userData.coupe ? this.userData.plein ? 2 : 1 : 0 };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", VERT).replace("#include <project_vertex>", POS);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", FRAG).replace("#include <lights_fragment_begin>", DIR).replace("#include <lights_fragment_maps>", LUM)
        // la coupe : l'intérieur d'un mur ou d'un meuble tranché se voit plein, d'un gris uni (le dos des faces), pas creux
        .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n#if NUM_CLIPPING_PLANES > 0\nif (coK > 1.5 || (coK > 0.5 && !gl_FrontFacing)) gl_FragColor = vec4(vec3(0.17, 0.165, 0.155), 1.0);\n#endif");
    };
  })();
  // Le tirage « photo » des décors : AgX, avec le contraste poussé du rendu Blender (1,4 dehors, 1,2 dedans) ; l'image de
  // l'appli et celle de Blender se développent donc pareil. Dedans, l'exposition arrive augmentée de 100 : c'est le signal.
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", (function () {
    var c = T.ShaderChunk.tonemapping_pars_fragment, i = c.indexOf("vec3 AgXToneMapping("), f = c.slice(i, c.indexOf("return color;", i)) + "return color;\n}";
    return f.replace("AgXToneMapping", "CustomToneMapping").replace("color *= toneMappingExposure;", "float doux = step(50.0, toneMappingExposure); color *= (toneMappingExposure - 100.0 * doux);")
      .replace("color = clamp( color, 0.0, 1.0 );", "color = (color - 0.66) * mix(1.4, 1.2, doux) + 0.66; float gris = dot(color, vec3(0.2627, 0.678, 0.0593)); color = clamp(mix(vec3(gris), color, 1.04), 0.0, 1.0);");
  })());
  // Le studio de l'atelier : le tirage neutre retire 0,04 à chaque couleur. Sur du blanc on ne voit rien ; un bleu ardoise virait au bleu
  // marine et un gris foncé au noir. Ici il ne retire rien aux couleurs foncées : la façade a la teinte de la pastille.
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CineonToneMapping\( vec3 color \) \{[^}]*\}/, function () {
    var c = T.ShaderChunk.tonemapping_pars_fragment, i = c.indexOf("vec3 NeutralToneMapping("), f = c.slice(i, c.indexOf("return mix( color, vec3( newPeak ), g );", i)) + "return mix( color, vec3( newPeak ), g );\n}";
    return f.replace("NeutralToneMapping", "CineonToneMapping").replace("color -= offset;", "color -= offset * smoothstep( 0.3, 0.6, x );");
  });
  function demi(f) { var r = new Uint16Array(f.length); for (var i = 0; i < f.length; i++) r[i] = T.DataUtils.toHalfFloat(f[i]); return r; }

  // ------------------------------------------------------------ le moteur
  function creer(toile, options) {
    options = options || {};
    var rendu;
    try { rendu = new T.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: "high-performance" }); }
    catch (e) { return null; }
    var gl = rendu.getContext();
    var demiFlottant = rendu.capabilities.isWebGL2 && !!(gl.getExtension("EXT_color_buffer_half_float") || gl.getExtension("EXT_color_buffer_float"));
    rendu.outputColorSpace = T.SRGBColorSpace;
    rendu.toneMapping = T.ACESFilmicToneMapping;
    rendu.toneMappingExposure = 1;
    rendu.shadowMap.enabled = true;
    rendu.shadowMap.type = T.PCFShadowMap;
    rendu.setClearColor(0x000000, 0);
    // Étalonnage final (un peu de contraste et de couleur), appliqué par le navigateur à l'image, directe ou affinée.
    var ETALON = "contrast(1.1) saturate(1.05)", etalon = ETALON;   // etalon : le réglage en cours (« none » pour des photos montrées telles quelles)
    toile.style.filter = etalon;

    var choisi = null; try { choisi = localStorage.getItem("aplomb-3d-qualite2"); } catch (e) { }
    var coeurs = navigator.hardwareConcurrency || 4, memoire = navigator.deviceMemory || 4, texMax = rendu.capabilities.maxTextureSize;
    var niveau = choisi != null ? +choisi : (!demiFlottant || texMax < 4096 || memoire <= 3 || coeurs <= 4) ? 0 : (coeurs >= 8 && memoire >= 8 && texMax >= 8192) ? 2 : 1;
    niveau = Math.max(0, Math.min(2, niveau || 0));
    if (!demiFlottant) niveau = 0;
    var Q = NIVEAUX[niveau];

    var scene = new T.Scene(), racine = new T.Group();
    scene.add(racine);
    var camera = new T.PerspectiveCamera(30, 1, 0.05, 200);
    camera.up.set(0, 0, 1);

    // ---------------------------------------------------------- environnement (éclairage par l'image)
    // Un ciel doux, un horizon clair, un sol chaud qui renvoie la lumière, de grands panneaux lumineux pour les reflets
    // (comme un studio) : rendu une fois dans une carte HDR filtrée par rugosité (PMREM).
    var pmrem = new T.PMREMGenerator(rendu), envCible = null, envCle = "";
    function environnement(sol, soleil) {
      var cle = sol.join() + "|" + soleil.join(); if (cle === envCle) return; envCle = cle;   // la refaire bloque l'image : seulement si la lumière a changé
      var s = new T.Scene();
      var ciel = new T.Mesh(new T.SphereGeometry(40, 48, 24), new T.ShaderMaterial({
        side: T.BackSide, depthWrite: false,
        uniforms: { sol: { value: new T.Vector3(sol[0], sol[1], sol[2]) }, sl: { value: new T.Vector3(soleil[0], soleil[1], soleil[2]).normalize() } },
        vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "varying vec3 d; uniform vec3 sol; uniform vec3 sl;" +
          "void main(){ vec3 n = normalize(d);" +
          // un horizon très clair : c'est lui qui éclaire les murs et les côtés des meubles (pièce ouverte, murs blancs autour)
          " vec3 haut = mix(vec3(2.3, 2.24, 2.12), vec3(0.74, 0.83, 0.98), pow(clamp(n.z, 0.0, 1.0), 0.5));" +
          // vers le bas : la lumière renvoyée par le sol et le bas des murs (elle éclaire le plafond et le dessous des meubles)
          " vec3 bas = mix(vec3(1.7, 1.6, 1.45), mix(sol, vec3(1.0), 0.5) * 1.25, smoothstep(0.0, -0.4, n.z));" +
          " vec3 c = n.z > 0.0 ? haut : bas;" +
          " c += vec3(1.0, 0.9, 0.75) * 2.2 * pow(max(dot(n, sl), 0.0), 28.0);" +   // halo du soleil
          " gl_FragColor = vec4(c, 1.0); }"
      }));
      s.add(ciel);
      // Panneaux lumineux : au zénith et sur deux côtés, pour de beaux reflets sur ce qui brille.
      var blanc = new T.MeshBasicMaterial({ color: new T.Color(7, 6.8, 6.4), side: T.DoubleSide });
      [[0, 0, 30, 16, 16, 0], [-26, 8, 14, 14, 9, 1], [10, -27, 12, 16, 8, 2]].forEach(function (b) {
        var m = new T.Mesh(new T.PlaneGeometry(b[3], b[4]), blanc);
        m.position.set(b[0], b[1], b[2]); m.lookAt(0, 0, 0); s.add(m);
      });
      var cible = pmrem.fromScene(s, 0.035);
      if (envCible) envCible.dispose();
      envCible = cible;
      scene.environment = cible.texture;
      ciel.geometry.dispose(); ciel.material.dispose(); blanc.dispose();
    }

    // ---------------------------------------------------------- lumières
    // Le soleil (ombres nettes de près, douces de loin grâce aux tirages), le ciel (une lumière qui se déplace sur
    // la voûte à chaque passe : en moyenne, elle s'occulte dans les angles et sous les meubles), l'environnement
    // (reflets et lumière renvoyée).
    var soleil = new T.DirectionalLight(0xffffff, 1), ciel = new T.DirectionalLight(0xffffff, 1);
    var rebond = new T.HemisphereLight(0x000000, 0x806040, 0.25); rebond.position.set(0, 0, 1); scene.add(rebond);   // la lumière que le sol renvoie vers le haut
    [soleil, ciel].forEach(function (l) {
      l.castShadow = true; l.shadow.autoUpdate = false; scene.add(l); scene.add(l.target);
    });
    // Lumières d'appoint, sans ombre : le jour qui entre par les fenêtres (il éclaire le sol, le mur d'en face et les
    // murs de côté, pas celui des fenêtres), la lumière que les taches de soleil renvoient du sol vers les murs et les meubles (placée sous le sol :
    // elle n'éclaire que ce qui regarde vers le bas ou de côté, fort près du sol, faible en haut), les lampes allumées.
    var appoint = [0, 1].map(function () { var l = new T.DirectionalLight(0xffffff, 0); scene.add(l); scene.add(l.target); l.visible = false; return l; });
    var lueurs = [];
    for (var li = 0; li < 4; li++) { var pl = new T.PointLight(0xffffff, 0, 6, 2); pl.visible = false; scene.add(pl); lueurs.push(pl); }
    var L = {
      soleil: [0.5, -0.75, 1.3], soleilC: [1.0, 0.9, 0.76], soleilI: 3.4, soleilAngle: 0.035,
      cielC: [0.94, 0.96, 1.0], cielI: 1.0, env: 0.42, sol: [0.6, 0.48, 0.36], expo: 1.0, rebond: 0.9, ton: "neutre",
      fenetre: null, fenetreC: [1.0, 0.97, 0.92], fenetreI: 0.6, rebonds: [], rebondsI: 1.6, lampesI: 1,
      zone: new T.Box3(new T.Vector3(-3, -3, 0), new T.Vector3(3, 3, 2.6))
    };
    function appoints() {
      var c = L.zone.getCenter(tmp).clone(), n = 0, i;
      // le jour des fenêtres s'étale dans la pièce : deux lumières en éventail, de part et d'autre de l'axe de la fenêtre
      var f = L.fenetre && L.fenetreI > 0 ? L.fenetre : null;
      appoint.forEach(function (l, k) {
        l.visible = !!f; if (!f) return;
        var e = k ? -0.75 : 0.75;
        l.color.setRGB(L.fenetreC[0], L.fenetreC[1], L.fenetreC[2]); l.intensity = L.fenetreI;
        l.position.copy(c).add(new T.Vector3(f[0] - f[1] * e, f[1] + f[0] * e, f[2]).normalize().multiplyScalar(12));
        l.target.position.copy(c); l.target.updateMatrixWorld();
      });
      // niveau Fluide : pas de lumières ponctuelles (chacune coûte sur chaque point de l'image) ; la lumière renvoyée par
      // le sol est alors rendue, en plus simple, par la lumière d'ambiance venue du bas
      rebond.intensity = L.rebond + (niveau === 0 && L.rebonds && L.rebonds.length ? 0.2 * L.rebondsI : 0);
      var liste = [];
      if (niveau > 0) {
        (L.rebonds || []).slice(0, 2).forEach(function (r) { liste.push({ p: r.p, c: r.c, i: r.i * L.rebondsI, portee: r.portee || 7, baisse: 2 }); });
        racine.traverse(function (x) {
          var u = x.userData.lueur; if (!u || liste.length >= 4) return;
          var par = x, ok = true; while (par && par !== racine) { if (par.visible === false || (par.userData && absent(par.userData))) ok = false; par = par.parent; }
          if (!ok) return;
          x.updateWorldMatrix(true, false); var w = x.getWorldPosition(new T.Vector3());
          liste.push({ p: [w.x, w.y, w.z], c: u.c, i: u.i * L.lampesI, portee: u.portee || 3.5, baisse: u.baisse || 1.3 });
        });
      }
      for (i = 0; i < lueurs.length; i++) {
        var l = lueurs[i], d = liste[i];
        if (l.visible !== !!d) { l.visible = !!d; n++; }
        if (!d) continue;
        l.position.set(d.p[0], d.p[1], d.p[2]); l.color.setRGB(d.c[0], d.c[1], d.c[2]); l.intensity = d.i; l.distance = d.portee; l.decay = d.baisse;
      }
    }
    function lumiere(r) {
      r = r || {};
      for (var k in r) if (k !== "zone") L[k] = r[k];
      if (r.rebondsK != null && RB.k.value > 0) RB.k.value = r.rebondsK;
      if (r.reflets != null && RS.k.value > 0) RS.k.value = r.reflets;
      if (r.metaux != null) RS.m.value = r.metaux;
      if (r.zone) L.zone = r.zone.isBox3 ? r.zone : new T.Box3(new T.Vector3().fromArray(r.zone[0]), new T.Vector3().fromArray(r.zone[1]));
      soleil.color.setRGB(L.soleilC[0], L.soleilC[1], L.soleilC[2]);
      ciel.color.setRGB(L.cielC[0], L.cielC[1], L.cielC[2]);
      scene.environmentIntensity = L.env;
      rendu.toneMappingExposure = L.expo;
      // « sans » : les couleurs sortent telles quelles (vue « En l'état » : des photos, déjà exposées par l'appareil)
      rendu.toneMapping = { aces: T.ACESFilmicToneMapping, agx: T.AgXToneMapping, neutre: T.NeutralToneMapping, sans: T.NoToneMapping, photo: T.CustomToneMapping, studio: T.CineonToneMapping }[L.ton] || T.NeutralToneMapping;
      if (r.etalon != null) { etalon = r.etalon ? ETALON : "none"; toile.style.filter = etalon; }
      rebond.color.setRGB(0, 0, 0); rebond.groundColor.setRGB(0.5 + L.sol[0] * 0.5, 0.5 + L.sol[1] * 0.5, 0.5 + L.sol[2] * 0.5); rebond.intensity = L.rebond;
      if (!r.zone || Object.keys(r).length > 1) { matEcran.needsUpdate = true; Object.keys(matieres).forEach(function (k) { matieres[k].needsUpdate = true; }); }   // une zone d'ombres seule ne change aucune matière
      environnement(L.sol, L.soleil);
      appoints();
      ombresSales = true; redessiner();
    }
    var aide = new T.Object3D(), tmp = new T.Vector3(), coins = [];
    for (var ci = 0; ci < 8; ci++) coins.push(new T.Vector3());
    // Oriente une lumière et ajuste sa carte d'ombres à la zone à couvrir.
    function viser(l, dir) {
      var Z = L.zone, c = Z.getCenter(tmp).clone(), R = Z.min.distanceTo(Z.max) / 2 + 0.5, d = new T.Vector3(dir[0], dir[1], dir[2]).normalize();
      if (Math.abs(d.z) > 0.999) d.set(0.03, 0.02, 1).normalize();
      l.position.copy(c).addScaledVector(d, R * 2);
      l.target.position.copy(c);
      l.updateMatrixWorld(); l.target.updateMatrixWorld();
      aide.position.copy(l.position); aide.up.set(0, 0, 1); aide.lookAt(c); aide.updateMatrixWorld();
      var inv = new T.Matrix4().copy(aide.matrixWorld).invert(), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (var i = 0; i < 8; i++) {
        coins[i].set(i & 1 ? Z.max.x : Z.min.x, i & 2 ? Z.max.y : Z.min.y, i & 4 ? Z.max.z : Z.min.z).applyMatrix4(inv);
        x0 = Math.min(x0, coins[i].x); x1 = Math.max(x1, coins[i].x); y0 = Math.min(y0, coins[i].y); y1 = Math.max(y1, coins[i].y);
        z0 = Math.min(z0, coins[i].z); z1 = Math.max(z1, coins[i].z);
      }
      // aide regarde vers +z local (Object3D) alors qu'une caméra regarde vers -z : x est inversé entre les deux.
      var cam = l.shadow.camera;
      cam.left = -x1 - 0.05; cam.right = -x0 + 0.05; cam.bottom = y0 - 0.05; cam.top = y1 + 0.05;
      cam.near = Math.max(0.01, z0 - 0.3); cam.far = z1 + 0.3;
      cam.updateProjectionMatrix();
    }
    var finesse = 1;
    function reglerOmbres() {
      var s = Math.min(Q.soleil, texMax), c = Math.min(Q.ciel, texMax);
      [[soleil, s], [ciel, c]].forEach(function (x) {
        if (x[0].shadow.mapSize.x !== x[1]) {
          x[0].shadow.mapSize.set(x[1], x[1]);
          if (x[0].shadow.map) { x[0].shadow.map.dispose(); x[0].shadow.map = null; }
        }
      });
      // finesse : 1 pour une pièce entière ; plus petit quand les ombres ne couvrent qu'un coin de mur (film d'un geste) :
      // l'ombre touche alors l'objet qui la porte, au millimètre.
      soleil.shadow.bias = -0.00035; soleil.shadow.normalBias = 0.012 * finesse;
      ciel.shadow.bias = -0.0006; ciel.shadow.normalBias = 0.02 * finesse;
    }
    reglerOmbres();

    // ---------------------------------------------------------- matières (cache par famille et couleur)
    var enAttente = 0;   // images et modèles encore en chargement
    var matieres = {}, textures = {}, fantome = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: T.DoubleSide });
    function texture(nom, carte, srgb) {
      var cle = nom + "/" + carte;
      if (textures[cle]) return textures[cle];
      var t = new T.Texture(); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(Q.aniso, rendu.capabilities.getMaxAnisotropy());
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      enAttente++;
      t.userData.prete = charger("tex/" + nom).then(function (d) {
        if (!d || !d[carte]) return null;
        return new Promise(function (ok) {
          var im = new Image();
          im.onload = function () {
            var src = im;
            if (Q.tex < im.width) {   // niveau Fluide : image réduite, quatre fois moins de mémoire
              src = document.createElement("canvas"); src.width = src.height = Q.tex;
              src.getContext("2d").drawImage(im, 0, 0, Q.tex, Q.tex);
            }
            t.image = src; t.needsUpdate = true;
            if (carte === "c") {   // teinte moyenne de l'image, pour la ramener à la couleur demandée
              var c = document.createElement("canvas"); c.width = c.height = 8;
              var x = c.getContext("2d"); x.drawImage(im, 0, 0, 8, 8);
              var px = x.getImageData(0, 0, 8, 8).data, s = [0, 0, 0];
              for (var i = 0; i < px.length; i += 4) { s[0] += Math.pow(px[i] / 255, 2.2); s[1] += Math.pow(px[i + 1] / 255, 2.2); s[2] += Math.pow(px[i + 2] / 255, 2.2); }
              t.userData.moyenne = [s[0] / 64, s[1] / 64, s[2] / 64];
            }
            ok(d);
          };
          im.onerror = function () { ok(null); };
          im.src = d[carte];
        });
      });
      t.userData.prete.then(function () { enAttente--; }, function () { enAttente--; });
      textures[cle] = t;
      return t;
    }
    // Une texture à son échelle (et tournée d'un quart de tour si demandé) : une copie qui partage la même image.
    var reglees = {};
    function reglee(nom, carte, srgb, echelle, tourne) {
      var cle = nom + "/" + carte + "/" + echelle + "/" + (tourne ? 1 : 0);
      if (!reglees[cle]) {
        var t0 = texture(nom, carte, srgb);
        reglees[cle] = t0.userData.prete.then(function (d) {
          if (!d) return null;
          var t = t0.clone(); t.userData = { moyenne: t0.userData.moyenne };
          t.repeat.set(1 / (d.taille[0] * echelle), 1 / (d.taille[1] * echelle));
          if (d.miroir) t.wrapS = t.wrapT = T.MirroredRepeatWrapping;   // un bois ne se raccorde pas à lui-même : il repart en miroir, sans trait
          if (tourne) t.rotation = Math.PI / 2;
          t.needsUpdate = true;
          return t;
        });
      }
      return reglees[cle];
    }
    // matiere("parquet", "#B38455") ; o : { tourne: true (texture tournée d'un quart de tour), echelle: 0.2 (dessin plus fin, pour un petit objet), cle: … }
    function matiere(famille, couleur, o) {
      o = o || {};
      var F = FAMILLES[famille] || FAMILLES.mat, c = couleur ? rvb(couleur) : null;
      var cle = famille + "|" + (c ? c.map(function (v) { return Math.round(v * 255); }).join(",") : "") + "|" + (o.tourne ? "t" : "") + (o.alpha != null ? "a" + o.alpha : "") + (o.fil != null ? "f" + o.fil : "") + (o.lueur != null ? "l" + o.lueur : "") + (o.echelle ? "e" + o.echelle : "") + (o.cle || "") + (o.photo ? "|ph:" + o.photo.nom : "");
      if (matieres[cle]) return matieres[cle];
      var physique = F.voile || F.vernis || F.verre;
      var m = physique ? new T.MeshPhysicalMaterial() : new T.MeshStandardMaterial();
      m.roughness = F.rugo != null ? F.rugo : 0.7; m.metalness = F.metal || 0;
      m.envMapIntensity = F.env != null ? F.env : 0.5;
      if (c) m.color.copy(lin(c));
      if (F.voile) { m.sheen = F.voile; m.sheenRoughness = 0.7; m.sheenColor.copy(c ? lin(c) : new T.Color(1, 1, 1)).lerp(new T.Color(1, 1, 1), 0.6); }
      if (F.vernis) { m.clearcoat = F.vernis; m.clearcoatRoughness = 0.06; }
      if (F.verre) { m.transparent = true; m.opacity = o.alpha != null ? o.alpha : F.verre; m.depthWrite = false; m.side = T.DoubleSide; }
      if (o.alpha != null && !F.verre) { m.transparent = true; m.opacity = o.alpha; m.depthWrite = false; }
      if (F.double) m.side = T.DoubleSide;
      if (F.lueur) { m.emissive.copy(c ? lin(c) : new T.Color(1, 0.93, 0.8)); m.emissiveIntensity = o.lueur != null ? o.lueur : 1.6 * F.lueur; }
      if (F.tex) {
        reglee(F.tex, "n", false, o.echelle || F.echelle || 1, o.tourne).then(function (t) {
          if (!t) return;
          m.normalMap = t; m.normalScale.set(F.relief != null ? F.relief : 1, F.relief != null ? F.relief : 1);
          m.needsUpdate = true; redessiner();
        });
        reglee(F.tex, "r", false, o.echelle || F.echelle || 1, o.tourne).then(function (t) {
          if (!t) return;
          m.roughnessMap = t; m.aoMap = t; m.aoMapIntensity = F.ao != null ? F.ao : 0.9;
          if (F.metal) m.metalnessMap = t;
          m.needsUpdate = true; redessiner();
        });
        if (F.carte && !o.photo) reglee(F.tex, "c", true, o.echelle || F.echelle || 1, o.tourne).then(function (t) {
          if (!t) return;
          m.map = t;
          if (c) {   // l'image garde son dessin, sa teinte moyenne devient la couleur demandée
            var moy = t.userData.moyenne, cl = lin(c);
            m.color.setRGB(Math.min(3, cl.r / Math.max(moy[0], 0.02)), Math.min(3, cl.g / Math.max(moy[1], 0.02)), Math.min(3, cl.b / Math.max(moy[2], 0.02)));
          } else m.color.setRGB(1, 1, 1);
          m.needsUpdate = true; redessiner();
        });
      }
      // une photo (texture tirée du scan d'une pièce) : posée telle quelle, sa taille en mètres, répétée en miroir
      // (les bords se raccordent) ; le relief et la rugosité de la famille restent
      if (o.photo && o.photo.data) {
        var tp = new T.Texture(); tp.colorSpace = T.SRGBColorSpace; tp.wrapS = tp.wrapT = T.MirroredRepeatWrapping;
        tp.anisotropy = Math.min(Q.aniso, rendu.capabilities.getMaxAnisotropy());
        tp.repeat.set(1 / Math.max(0.1, o.photo.taille), 1 / Math.max(0.1, o.photo.taille));
        if (o.tourne) tp.rotation = Math.PI / 2;
        var ip = new Image(); enAttente++;
        ip.onload = function () { tp.image = ip; tp.needsUpdate = true; m.map = tp; m.color.setRGB(1, 1, 1); m.needsUpdate = true; enAttente--; redessiner(); };
        ip.onerror = function () { enAttente--; };
        ip.src = o.photo.data;
        if (!c) m.color.setRGB(0.85, 0.85, 0.85);
      }
      m.userData.famille = famille; if (o.fil != null) m.userData.fil = o.fil;
      matieres[cle] = m;
      return m;
    }

    // Une photo montrée telle quelle (vue « En l'état » : un mur, le sol, le plafond reconstruits à partir du scan) :
    // ni lumière ni ombre de la scène, l'image garde ses couleurs et se pose une seule fois, avec ses propres
    // coordonnées (0 à 1). Sans image (surface jamais photographiée) : la couleur donnée, à plat.
    var photos = {};
    function photo(nom, data, couleur) {
      var cle = nom || "c:" + couleur;
      if (photos[cle]) return photos[cle];
      var m = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
      m.userData.uv = true; m.userData.sansOmbre = true; m.userData.photo = true;
      m.color.copy(lin(rvb(couleur || "#D8D2C6")));
      if (data) {
        var tp = new T.Texture(); tp.colorSpace = T.SRGBColorSpace; tp.wrapS = tp.wrapT = T.ClampToEdgeWrapping;
        tp.anisotropy = Math.min(8, rendu.capabilities.getMaxAnisotropy());
        var ip = new Image(); enAttente++;
        ip.onload = function () { tp.image = ip; tp.needsUpdate = true; m.map = tp; m.color.setRGB(1, 1, 1); m.needsUpdate = true; enAttente--; ombresSales = true; redessiner(); };
        ip.onerror = function () { enAttente--; };
        ip.src = data;
      }
      photos[cle] = m;
      return m;
    }

    // ---------------------------------------------------------- objets de la scène
    // maille(géométrie, matière, drapeaux) : ombre (porte une ombre, vrai par défaut), recoit, et les drapeaux de
    // la scène : plan / plans (se cache quand la caméra passe derrière), objet (décor qu'on enlève), cache (ne se voit
    // jamais mais arrête le soleil : le plafond), ras (au ras du sol : ne compte pas dans le cadrage).
    // Carte d'ombres : le soleil est arrêté par tout (murs cachés et plafond compris : il n'entre que par les fenêtres),
    // le ciel seulement par ce qu'on voit (la maquette est ouverte vers le haut). Une matière de profondeur commune
    // écarte donc, pour la lumière du ciel, les objets cachés.
    var profondeur = new T.ShaderMaterial({
      uniforms: { saute: { value: 0 } },
      vertexShader: "uniform float saute; void main(){ gl_Position = saute > 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "void main(){ gl_FragColor = vec4(1.0); }"
    });
    function avantOmbre(r, objet, cam, camOmbre) {
      profondeur.uniforms.saute.value = camOmbre === ciel.shadow.camera && (objet.userData.vu === false || objet.userData.soleilSeul) ? 1 : 0;
      profondeur.uniformsNeedUpdate = true;
    }
    function maille(g, m, d) {
      d = d || {};
      var o = new T.Mesh(g, m);
      o.castShadow = d.ombre !== false; o.receiveShadow = d.recoit !== false;
      o.userData = d; o.userData.matiere = m;
      o.customDepthMaterial = profondeur; o.onBeforeShadow = avantOmbre;
      return o;
    }
    // Un modèle glTF de la bibliothèque (mod/<nom>.js : un GLB en base64, ses images en data URL) -> une promesse
    // de { scene, d }. Les images passent par des balises <img> (data URL) : cela marche aussi en file://.
    var modeles = {};
    function modele(nom) {
      if (!modeles[nom]) { enAttente++; modeles[nom] = charger("mod/" + nom).then(function (d) {
        if (!d || !T.GLTFLoader) return null;
        return new Promise(function (ok) {
          var gest = new T.LoadingManager();
          gest.setURLModifier(function (u) { var n = decodeURIComponent(u.replace(/^.*\//, "")); return (d.images && d.images[n]) || u; });
          var ch = new T.GLTFLoader(gest), bitmap = window.createImageBitmap;
          try { window.createImageBitmap = undefined; } catch (e) { }
          try { ch.parse(octets(d.glb).buffer, "", function (g) {
            // ses cotes d'origine (largeur, profondeur, hauteur), pour le mettre à la taille demandée
            var bt = new T.Box3().setFromObject(g.scene), tl = bt.getSize(new T.Vector3());
            normales(g.scene); ok({ scene: g.scene, d: d, dims: [tl.x, tl.z, tl.y] });
          }, function () { ok(null); }); }
          catch (e) { ok(null); }
          try { window.createImageBitmap = bitmap; } catch (e) { }
        });
      }); modeles[nom].then(function () { setTimeout(function () { enAttente--; redessiner(); }, 60); }); }
      return modeles[nom];
    }
    // Fait entrer dans la scène un objet venu d'ailleurs (modèle glTF) : ombres, drapeaux, matières réglées.
    function adopter(objet, drapeaux, regler) {
      objet.traverse(function (x) {
        if (!x.isMesh) return;
        var d = {}; for (var k in drapeaux) d[k] = drapeaux[k];
        var m = x.material;
        if (regler) m = regler(m, x) || m;
        if (m.envMapIntensity != null && !m.userData.regle) { m.envMapIntensity = 0.5; m.userData.regle = true; }
        if (m.map) m.map.anisotropy = Math.min(Q.aniso, rendu.capabilities.getMaxAnisotropy());
        x.material = m; x.castShadow = d.ombre !== false; x.receiveShadow = d.recoit !== false;
        x.userData = d; x.userData.matiere = m;
        x.customDepthMaterial = profondeur; x.onBeforeShadow = avantOmbre;
      });
      return objet;
    }
    function vider() {
      racine.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
      racine.clear(); portes = []; ombresSales = true;
      calculRb++; oublierLieux();   // un calcul encore en route pour l'ancienne pièce s'arrête là
      RB.k.value = 0; RS.k.value = 0; sonde.sale = false; sonde.p = null;   // la lumière précalculée et les reflets de l'ancienne pièce
    }

    // ---------------------------------------------------------- caméra en orbite
    var depart = { az: -2.15, el: 0.62, d: 8, cible: [0, 0, 1], fov: 0, pres: 0 };
    var cam = JSON.parse(JSON.stringify(depart));
    function oeil() {
      var ca = Math.cos(cam.az), sa = Math.sin(cam.az), ce = Math.cos(cam.el), se = Math.sin(cam.el);
      return [cam.cible[0] + cam.d * ce * ca, cam.cible[1] + cam.d * ce * sa, cam.cible[2] + cam.d * se];
    }
    var FOV_BASE = 0.52;   // champ vertical (radians) des vues d'ensemble : assez serré pour ne pas déformer
    function poserCamera() {
      var w = toile.clientWidth || 1, h = toile.clientHeight || 1, o = oeil();
      var fov = cam.fv ? cam.fv : cam.fov ? 2 * Math.atan(Math.tan(cam.fov / 2) * h / w) : FOV_BASE;
      camera.fov = Math.min(150, fov * 180 / Math.PI); camera.aspect = w / h;
      camera.near = Math.max(cam.d / 100, cam.pres || 0.02); camera.far = cam.d * 6 + 60;
      camera.position.set(o[0], o[1], o[2]); camera.up.set(0, 0, 1);
      camera.lookAt(cam.cible[0], cam.cible[1], cam.cible[2]);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    }
    // Cadre une boîte : la distance et la cible qui la font tenir dans l'écran, avec les marges demandées
    // (fractions de l'écran : haut, bas, côtés), sous l'angle (az, el).
    function cadrer(boite, az, el, marges) {
      marges = marges || M.marges || { haut: 0.06, bas: 0.2, cote: 0.05 };   // M.marges : celles de la page, quand ses boutons prennent plus de place
      var w = toile.clientWidth || 360, h = toile.clientHeight || 640, ty = Math.tan(FOV_BASE / 2), tx = ty * w / h;
      var ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
      var v = [ce * ca, ce * sa, se], dr = [-sa, ca, 0], ht = [-se * ca, -se * sa, ce];   // vers l'œil, droite, haut de l'écran
      var pts = [], c, i;   // une boîte, ou la liste des points à faire tenir dans l'écran
      if (Array.isArray(boite)) { pts = boite; boite = new T.Box3(); pts.forEach(function (p) { boite.expandByPoint(tmp.set(p[0], p[1], p[2])); }); }
      else for (i = 0; i < 8; i++) pts.push([i & 1 ? boite.max.x : boite.min.x, i & 2 ? boite.max.y : boite.min.y, i & 4 ? boite.max.z : boite.min.z]);
      c = boite.getCenter(new T.Vector3()).toArray();
      var d = 1, gx = 1 - 2 * marges.cote, y1 = 1 - 2 * marges.haut, y0 = -(1 - 2 * marges.bas);
      for (var tour = 0; tour < 6; tour++) {
        var besoin = 0, X0 = 1e9, X1 = -1e9, Y0 = 1e9, Y1 = -1e9;
        var loc = pts.map(function (p) {
          var o = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
          return [o[0] * dr[0] + o[1] * dr[1], o[0] * ht[0] + o[1] * ht[1] + o[2] * ht[2], o[0] * v[0] + o[1] * v[1] + o[2] * v[2]];
        });
        loc.forEach(function (q) { besoin = Math.max(besoin, q[2] + Math.abs(q[0]) / (tx * gx), q[2] + (q[1] > 0 ? q[1] / (ty * y1) : -q[1] / (ty * -y0))); });
        d = besoin;
        loc.forEach(function (q) {
          var pf = Math.max(0.1, d - q[2]); X0 = Math.min(X0, q[0] / pf / tx); X1 = Math.max(X1, q[0] / pf / tx); Y0 = Math.min(Y0, q[1] / pf / ty); Y1 = Math.max(Y1, q[1] / pf / ty);
        });
        // recentre : le milieu de ce qu'on voit va au milieu de la zone libre de l'écran
        var mx = (X0 + X1) / 2, my = (Y0 + Y1) / 2 - (y0 + y1) / 2, k = d * 0.9;
        for (var j = 0; j < 3; j++) c[j] += dr[j] * mx * tx * k + ht[j] * my * ty * k;
      }
      return { az: az, el: el, d: d, cible: c, fov: 0, pres: 0 };
    }

    // ---------------------------------------------------------- visibilité (maison de poupée, décor, coupe)
    var objets = true, coupeZ = null, planCoupe = new T.Plane(new T.Vector3(0, 0, -1), 0), signature = "";
    var etapeN = 99, decorN = null;   // projets sur mesure : étape de montage affichée, décor choisi
    function absent(u) {
      return (u.etape != null && (etapeN < u.etape || etapeN > u.fin)) || (u.decor != null && u.decor !== decorN) || (u.objet && !objets);
    }
    var murs = [], tMurs = 0;
    // Fait avancer la descente (ou la remontée) des murs ; vrai tant qu'un mur bouge encore.
    function animerMurs() {
      var t = performance.now(), dt = Math.min(0.05, (t - tMurs) / 1000); tMurs = t;
      var encore = false;
      murs.forEach(function (g) {
        var u = g.userData;
        if (u.anim !== u.cibleAnim) { u.anim = u.cibleAnim > u.anim ? Math.min(1, u.anim + dt / 0.35) : Math.max(0, u.anim - dt / 0.35); encore = encore || u.anim !== u.cibleAnim; }
        var e = u.anim * u.anim * (3 - 2 * u.anim), k = u.bas + (1 - u.bas) * e;
        if (g.scale.z !== k) { g.scale.z = k; g.position.z = u.mur * (1 - k); g.updateMatrixWorld(true); }
      });
      return encore;
    }
    function majVisibilite() {
      var o = camera.position, sig = ""; murs = [];
      racine.traverse(function (x) {
        if (!x.isMesh && !x.userData.groupe) return;
        var u = x.userData, vu = true, abs = absent(u);
        if (u.plan && u.plan[0] * o.x + u.plan[1] * o.y + u.plan[2] * o.z + u.plan[3] < 0) vu = false;
        if (u.plans && u.plans.some(function (p) { return p[0] * o.x + p[1] * o.y + p[2] * o.z + p[3] < 0; })) vu = false;
        if (vu && u.masque && cache(u.masque, o)) vu = false;
        if (vu && u.rasant) {   // un mur vu presque de profil ne montre rien et cache ce qui est posé contre lui
          var rx = o.x - u.rasant[0], ry = o.y - u.rasant[1], rz = o.z - u.rasant[2], rl = Math.hypot(rx, ry, rz) || 1;
          if ((rx * u.plan[0] + ry * u.plan[1]) / rl < 0.16 && rz / rl < 0.92) vu = false;
        }
        if (lieux && u.groupe && u.plan && vuDessous()) vu = true;   // en visite, aucun mur ne s'efface : on est dans la maison
        if (u.cache) vu = false;
        if (u.plafond) vu = !!vuDessous();   // luminaires de plafond : seulement quand on voit le plafond
        if (x.userData.groupe && u.mur != null && !abs) {
          // un mur qui gêne la vue ne disparaît pas : il descend en douceur jusqu'à un muret (u.bas : sa part de hauteur)
          u.cibleAnim = vu ? 1 : 0; if (u.anim == null || (lieux && vuDessous())) u.anim = u.cibleAnim;   // en visite : tout de suite
          murs.push(x); x.userData.vu = true; x.userData.absent = false; return;
        }
        if (x.userData.groupe) { x.userData.vu = vu; x.userData.absent = abs; return; }
        var par = x.parent; while (par && par !== racine) { if (par.userData.groupe) { if (par.userData.vu === false) vu = false; if (par.userData.absent) abs = true; } par = par.parent; }
        if (abs) { x.visible = false; sig += "-" + x.id + ","; return; }   // pas dans cette vue : ni image ni ombre
        x.visible = true;
        x.userData.vu = vu;
        x.material = vu ? habille(x, u.matiere) : fantome;
        if (!vu) sig += x.id + ",";
      });
      if (sig !== signature) { signature = sig; ombresSales = true; }
    }
    function vuDessous() { return cam.d < 0.5; }
    // ---------------------------------------------------------- les lieux : une lumière et des reflets par pièce
    var lieux = null, DEHORS = { id: "dehors", mats: new Map(), P: { value: 0 }, S: { value: 1 }, V: { value: 1 } };
    function oublierLieux() {
      DEHORS.mats.forEach(function (c) { c.dispose(); }); DEHORS.mats.clear();
      if (lieux) Object.keys(lieux).forEach(function (k) {
        var l = lieux[k]; l.mats.forEach(function (c) { c.dispose(); }); ["a", "b", "c"].forEach(function (q) { l.RB[q].value.dispose(); }); if (l.cible) l.cible.dispose();
      });
      lieux = null;
    }
    // La matière d'un objet, dans la pièce où il est : une copie qui lit la lumière de cette pièce. La copie suit sa
    // matière d'origine (images arrivées entre-temps, réglages). userData.dehors : façade, dessus des murs.
    function habille(x, m) {
      if (!lieux) return m;
      if (x.lieuNom === undefined) { var q = x; while (q && q !== racine && !(q.userData && q.userData.lieu)) q = q.parent; x.lieuNom = q && q !== racine ? q.userData.lieu : "dehors"; }
      var l = lieux[x.lieuNom] || DEHORS;
      if (Array.isArray(m)) { if (!x.lieuMats) x.lieuMats = []; for (var i = 0; i < m.length; i++) x.lieuMats[i] = copieDe(m[i], l); return x.lieuMats; }
      return copieDe(m, l);
    }
    function copieDe(m, l) {
      if (!m.isMeshStandardMaterial) return m;
      if (m.userData.dehors) l = DEHORS;
      var c = l.mats.get(m);
      if (c && c.suit === m.version) return c;
      if (!c) { c = m.clone(); c.lieu = l; l.mats.set(m, c); if (Object.prototype.hasOwnProperty.call(m, "onBeforeCompile")) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; } }
      else c.copy(m);
      c.suit = m.version; c.needsUpdate = true;
      return c;
    }
    // Calcule la lumière qui rebondit dans chaque pièce, l'une après l'autre. liste : [{ id, desc (rebonds.js), cible : la
    // clarté moyenne voulue (l'œil s'adapte à chaque pièce, comme un photographe règle sa pose) }] ; o : { soleil, ambiance } pour
    // ce qui est dehors. Faux si l'appareil ne sait pas.
    // Le calcul prend quelques secondes (bien plus sur un téléphone lent) : en attendant, la pièce n'est jamais noire. Elle
    // garde la lumière de la fois d'avant si elle n'a pas bougé (une ambiance, des meubles, l'éclaté), sinon une lumière égale.
    var grilles = {};   // par pièce : { cle, r, k, z }
    function formeLieu(d) { return JSON.stringify([d.pts, d.H]); }
    function lumiereDAttente(rb, g, desc, c) {
      if (g && g.cle === formeLieu(desc)) return poserGrille(rb, Object.assign({}, g.r, { o: [g.r.o[0], g.r.o[1], g.r.o[2] + desc.z - g.z] }), g.k);
      var rien = new Float32Array(4);   // la teinte : celle des pièces calculées, en moyenne
      poserGrille(rb, { n: [1, 1, 1], o: [0, 0, 0], pas: [1, 1, 1], a: new Float32Array([c * 1.07, c, c * 0.8, 0]), b: rien, c: rien }, 1);
    }
    function precalculLieux(liste, o) {
      oublierLieux(); RB.k.value = 0; RS.k.value = 0; sonde.p = null; sonde.sale = false;
      if (!liste || !window.Aplomb3D.Rebonds || !rendu.capabilities.isWebGL2) return false;
      var n = enLumiere = ++calculRb, t0 = performance.now(), total = 0; o = o || {}; lieux = {}; enAttente++;
      DEHORS.S.value = o.soleil != null ? o.soleil : 1; DEHORS.V.value = o.ambiance != null ? o.ambiance : 1;
      liste.forEach(function (d) { var l = lieux[d.id] = faireLieu(d.id); l.p = boiteSonde(d.desc, l.RS); l.pts = d.desc.pts; l.z = d.desc.z; l.H = d.desc.H; lumiereDAttente(l.RB, grilles[d.id], d.desc, d.cible || 0.86); });
      var avant = grilles; grilles = {}; liste.forEach(function (d) { if (avant[d.id]) grilles[d.id] = avant[d.id]; });
      (function suivante(i) {
        if (n !== calculRb) { enAttente--; return; }
        if (i >= liste.length) { enAttente--; enLumiere = -1; M.infoLieux = { pieces: liste.length, calcul: total, ms: Math.round(performance.now() - t0), clartes: liste.map(function (d) { return +lieux[d.id].clarte.toFixed(2); }) }; ombresSales = true; redessiner(); return; }
        window.Aplomb3D.Rebonds.calculer(liste[i].desc, function (r) {
          if (n !== calculRb) { enAttente--; return; }
          var l = lieux[liste[i].id], s = 0, nb = r.a.length / 4; total += r.calcul;
          for (var q = 0; q < nb; q++) s += r.a[q * 4] * 0.3 + r.a[q * 4 + 1] * 0.6 + r.a[q * 4 + 2] * 0.1;
          l.clarte = s / nb;
          var k = liste[i].cible ? Math.max(0.5, Math.min(6, liste[i].cible / Math.max(l.clarte, 1e-3))) : 1;
          poserGrille(l.RB, r, k); grilles[l.id] = { cle: formeLieu(liste[i].desc), r: r, k: k, z: l.z };
          suivante(i + 1);
        });
      })(0);
      return true;
    }
    function lieuDeLOeil() {
      var o = camera.position, r = null;
      Object.keys(lieux).forEach(function (k) { var l = lieux[k]; if (o.z > l.z && o.z < l.z + l.H && dansContour(l.pts, o.x, o.y)) r = l; });
      return r;
    }
    // Ce mur cache-t-il, depuis l'œil, un point du sol de la pièce situé derrière lui ? (pièces en L)
    function cache(m, o) {
      var ax = m.a[0], ay = m.a[1], ux = m.b[0] - ax, uy = m.b[1] - ay;
      for (var i = 0; i < m.pts.length; i++) {
        var p = m.pts[i], dx = o.x - p[0], dy = o.y - p[1], den = dx * uy - dy * ux;
        if (Math.abs(den) < 1e-9) continue;
        var t = ((ax - p[0]) * uy - (ay - p[1]) * ux) / den, s = ((ax - p[0]) * dy - (ay - p[1]) * dx) / den;
        if (t > 0 && t < 1 && s > 0.02 && s < 0.98 && m.z + 0.3 + t * (o.z - m.z - 0.3) < m.z + m.h) return true;
      }
      return false;
    }   // visite : l'œil est dans la pièce

    // ---------------------------------------------------------- portes animées
    var portes = [], ouverture = 0, anim = null;
    function poserPortes(t) {
      ouverture = t;
      var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      portes.forEach(function (g) {
        if (g.userData.ouvre && g.userData.ouvre.a) g.quaternion.setFromAxisAngle(tmp.fromArray(g.userData.ouvre.a), g.userData.ouvre.ang * e);
        else if (g.userData.ouvre) g.rotation.z = g.userData.ouvre.ang * e;
        else if (g.userData.glisse) g.position.set(g.userData.base[0] + (g.userData.glisse.dx || 0) * e, g.userData.base[1] + (g.userData.glisse.dy || 0) * e, g.userData.base[2]);
      });
      ombresSales = true;
    }
    function animerPortes(vers, fini) {
      cancelAnimationFrame(anim);
      var debut = performance.now(), de = ouverture, duree = 900 * Math.abs(vers - de) + 1;
      function pas(t) {
        var x = Math.min(1, (t - debut) / duree);
        poserPortes(de + (vers - de) * x); bouger(); dessiner();
        if (x < 1) anim = requestAnimationFrame(pas); else if (fini) fini();
      }
      anim = requestAnimationFrame(pas);
    }

    // ---------------------------------------------------------- rendu
    var attente = false, enMouvement = false, finMouvement = null, ombresSales = true, passe = 0, accu = null, image = null, suite = null;
    var ecran = new T.Scene(), camEcran = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var matAccu = new T.ShaderMaterial({
      uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, toneMapped: false,
      blending: T.CustomBlending, blendSrc: T.ConstantAlphaFactor, blendDst: T.OneMinusConstantAlphaFactor, blendEquation: T.AddEquation,
      vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: "varying vec2 u; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, u); }"
    });
    var matEcran = new T.ShaderMaterial({
      uniforms: { t: { value: null }, td: { value: null }, w: { value: 1 } }, depthTest: false, depthWrite: false, transparent: true,
      vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      // td : l'image directe telle qu'affichée (déjà prête pour l'écran) ; w : part de l'image affinée
      fragmentShader: "varying vec2 u; uniform sampler2D t; uniform sampler2D td; uniform float w; void main(){ vec4 c = texture2D(t, u); gl_FragColor = vec4(c.a > 0.001 ? c.rgb / c.a : vec3(0.0), c.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\nif (w < 0.999) { vec4 p = mix(texture2D(td, u), vec4(gl_FragColor.rgb * gl_FragColor.a, gl_FragColor.a), w); gl_FragColor = vec4(p.a > 0.001 ? p.rgb / p.a : vec3(0.0), p.a); }\n}"
    });
    var directe = null;   // copie de l'image directe affichée, pour le fondu vers l'image affinée
    function garderDirecte(W, H) {
      if (!directe || directe.image.width !== W || directe.image.height !== H) { if (directe) directe.dispose(); directe = new T.FramebufferTexture(W, H); }
      rendu.copyFramebufferToTexture(directe);
    }
    var carre = new T.Mesh(new T.PlaneGeometry(2, 2), matAccu); carre.frustumCulled = false; ecran.add(carre);

    function taille() {
      var w = toile.clientWidth || 1, h = toile.clientHeight || 1;
      var k = Math.min(window.devicePixelRatio || 1, Q.dpr) * (enMouvement ? Q.poursuite * allege : 1);
      var W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
      if (toile.width !== W || toile.height !== H) rendu.setSize(W, H, false);
      return [W, H];
    }
    function cibles(W, H) {
      if (image && image.width === W && image.height === H) return;
      if (image) { image.dispose(); accu.dispose(); }
      image = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: true, samples: 0 });
      accu = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: false });
    }
    // Les deux cartes d'ombres : on oriente les lumières, three.js les recalcule au rendu qui suit.
    function ombres(dirSoleil, dirCiel, rayonS, rayonC) {
      viser(soleil, dirSoleil); soleil.shadow.radius = rayonS; soleil.shadow.needsUpdate = true;
      viser(ciel, dirCiel); ciel.shadow.radius = rayonC; ciel.shadow.needsUpdate = true;
    }
    var mesures = { direct: [], passe: [] }, azCiel = 99, stats = { triangles: 0, appels: 0 };
    // Fluidité : pendant qu'on tourne, on mesure le temps entre deux images. Trop lent (moins de 28 images/s) : on
    // dessine moins de points, puis, si le niveau n'a pas été choisi à la main, on descend d'un niveau.
    var allege = 1, allegeVise = 1, descendre = false, dernier = 0, dtMoy = 0, nMvt = 0, premiere = null, dessinees = 0, naissance = performance.now();
    // Le réglage choisi pendant un geste s'applique au début du suivant : en plein mouvement, la netteté sauterait
    // (sauf si c'est vraiment trop lent : moins de 14 images/s).
    function appliquerAllege() {
      if (descendre) { descendre = false; allege = allegeVise = 1; nMvt = 0; qualite(niveau - 1, true); }
      else allege = allegeVise;
    }
    function cadence(t) {
      var dt = t - dernier; dernier = t;
      if (!enMouvement || dt > 400) { nMvt = 0; return; }
      dtMoy = nMvt ? dtMoy * 0.8 + dt * 0.2 : dt;
      if (++nMvt % 10) return;
      if (dtMoy > 36) {
        if (allegeVise > 0.5) allegeVise = Math.max(0.5, allegeVise * 0.82);
        else if (dtMoy > 55 && niveau > 0 && choisi == null) descendre = true;
      } else if (dtMoy < 16 && allegeVise < 1) allegeVise = Math.min(1, allegeVise * 1.1);
      if (dtMoy > 70) appliquerAllege();
    }
    function dessiner() {
      attente = false;
      cancelAnimationFrame(suite); passe = 0;
      var t0 = performance.now(); cadence(t0);
      var WH = taille();
      if (sonde.sale && enAttente <= 0) capturerSonde();
      poserCamera(); majVisibilite();
      if (lieux && enAttente <= 0 && Q.passes > 1) {   // les reflets d'une pièce : quand on y entre, ou tout de suite si elle est seule
        var noms = Object.keys(lieux), li = noms.length === 1 ? lieux[noms[0]] : vuDessous() ? lieuDeLOeil() : null;
        if (li && !li.cible && li.p) { capturerLieu(li); majVisibilite(); }
      }
      if (animerMurs()) { bouger(); redessiner(); }
      rendu.clippingPlanes = coupeZ != null ? [planCoupe] : [];
      // Image directe : le ciel est résumé par une grande lumière douce, haute (65°), placée du côté de l'œil : elle
      // éclaire le sol et les murs comme la moyenne des passes de l'image affinée (0,62 et 0,21 × cielI).
      soleil.intensity = L.soleilI; ciel.intensity = L.cielI * 0.69;
      // Elle suit l'œil par petits pas (3,4°) : par grands bonds, la lumière sautait pendant qu'on tourne.
      var azL = cam.az + 0.45;
      if (ombresSales || Math.abs(azL - azCiel) > (enMouvement ? 0.06 : 0.02)) {
        var neuf = ombresSales;
        azCiel = azL;
        viser(ciel, [Math.cos(azL) * 0.43, Math.sin(azL) * 0.43, 0.9]); ciel.shadow.radius = Q.ciel >= 1024 ? 7 : 4; ciel.shadow.needsUpdate = true;
        if (neuf) { viser(soleil, L.soleil); soleil.shadow.radius = 2.2; soleil.shadow.needsUpdate = true; }
        ombresSales = false;
      }
      rendu.setRenderTarget(null);
      rendu.render(scene, camera);
      stats.triangles = rendu.info.render.triangles; stats.appels = rendu.info.render.calls;
      if (M.apres) M.apres();   // l'atelier replace ses poignées de cotes par-dessus l'image
      if (!enMouvement && Q.passes > 1 && demiFlottant) garderDirecte(WH[0], WH[1]);
      if (mesurer) { gl.finish(); mesures.direct.push(performance.now() - t0); if (mesures.direct.length > 60) mesures.direct.shift(); }
      // tant que la lumière se calcule, l'image affinée serait à refaire : on laisse la place au calcul, qui finit par redessiner
      if (!enMouvement && Q.passes > 1 && demiFlottant && enLumiere !== calculRb) suite = requestAnimationFrame(function () { cibles(WH[0], WH[1]); affiner(); });
      if (++dessinees >= 2 && premiere && (enAttente <= 0 || performance.now() - naissance > 6000)) { var f1 = premiere; premiere = null; f1(); }
    }
    // Une passe d'accumulation : la caméra bouge d'une fraction de pixel (lissage), le soleil d'une fraction de son
    // disque (pénombre), le ciel prend une autre direction (occlusion) ; la moyenne des passes est l'image finale.
    function affiner() {
      var t0 = performance.now(), W = image.width, H = image.height, n = passe;
      var j = r2(n, 0), s = r2(n, 1), c = r2(n, 2);
      camera.setViewOffset(W, H, j[0] - 0.5, j[1] - 0.5, W, H);
      // soleil : un point du disque
      var d = new T.Vector3(L.soleil[0], L.soleil[1], L.soleil[2]).normalize(), u = new T.Vector3(0, 0, 1).cross(d).normalize(), v = new T.Vector3().crossVectors(d, u);
      var ra = Math.sqrt(s[0]) * Math.tan(L.soleilAngle), an = s[1] * 2 * Math.PI;
      d.addScaledVector(u, Math.cos(an) * ra).addScaledVector(v, Math.sin(an) * ra).normalize();
      // ciel : un point de la voûte, de 15° au-dessus de l'horizon jusqu'au zénith, réparti selon l'angle solide.
      // En moyenne des passes : le ciel s'occulte dans les angles, sous les meubles et derrière eux.
      var z = 0.25 + 0.75 * c[0], rr = Math.sqrt(1 - z * z), ac = c[1] * 2 * Math.PI;
      ombres([d.x, d.y, d.z], [rr * Math.cos(ac), rr * Math.sin(ac), z], L.flou ? L.flou[0] : 1.2, L.flou ? L.flou[1] : 1.6);   // flou : objet seul sur fond blanc, où les 24 ombres du ciel se distingueraient
      ciel.intensity = L.cielI;
      rendu.setRenderTarget(image); rendu.setClearColor(0x000000, 0); rendu.clear();
      rendu.render(scene, camera);
      camera.clearViewOffset();
      // moyenne courante
      carre.material = matAccu; matAccu.uniforms.t.value = image.texture; matAccu.blendAlpha = 1 / (n + 1);
      var ac0 = rendu.autoClear; rendu.autoClear = false;
      rendu.setRenderTarget(accu); rendu.render(ecran, camEcran);
      // affichage : rien pendant les premières passes (chacune n'a qu'une direction de ciel : la lumière sauterait),
      // puis l'image affinée remplace l'image directe en fondu, enfin une passe sur quatre (sans papilloter)
      var w = Math.min(1, (n + 1 - FONDU[0]) / FONDU[1]);
      if (n + 1 >= FONDU[0] && (w < 1 || n % 4 === 3 || n === Q.passes - 1)) {
        carre.material = matEcran; matEcran.uniforms.t.value = accu.texture;
        matEcran.uniforms.td.value = directe; matEcran.uniforms.w.value = directe ? Math.max(0, w) * Math.max(0, w) * (3 - 2 * Math.max(0, w)) : 1;
        rendu.setRenderTarget(null); rendu.autoClear = true; rendu.render(ecran, camEcran);
      }
      rendu.autoClear = ac0; rendu.setRenderTarget(null);
      ombresSales = true;   // les cartes d'ombres ne sont plus celles de l'image directe
      if (mesurer) { gl.finish(); mesures.passe.push(performance.now() - t0); if (mesures.passe.length > 200) mesures.passe.shift(); }
      passe = n + 1;
      if (passe < Q.passes) suite = requestAnimationFrame(affiner);
      else if (quandPret) { var f = quandPret; quandPret = null; f(); }
    }
    var quandPret = null, mesurer = !!options.mesurer, FONDU = [6, 12];   // le fondu commence à la 6e passe et dure 12 passes
    function redessiner() { if (!attente) { attente = true; requestAnimationFrame(dessiner); } }
    function bouger() {
      if (!enMouvement) appliquerAllege();
      enMouvement = true;
      clearTimeout(finMouvement);
      finMouvement = setTimeout(function () { enMouvement = false; redessiner(); }, 160);
    }
    var quandQualite = null;
    function qualite(n, auto) {
      niveau = Math.max(0, Math.min(2, n)); if (!demiFlottant) niveau = 0;
      Q = NIVEAUX[niveau];
      if (!auto) { choisi = String(niveau); try { localStorage.setItem("aplomb-3d-qualite2", choisi); } catch (e) { } }
      reglerOmbres(); appoints(); ombresSales = true;
      Object.keys(textures).forEach(function (k) { textures[k].anisotropy = Math.min(Q.aniso, rendu.capabilities.getMaxAnisotropy()); textures[k].needsUpdate = !!textures[k].image; });
      redessiner();
      if (quandQualite) quandQualite(niveau);
    }

    // ---------------------------------------------------------- gestes : un doigt tourne, deux doigts zooment et déplacent
    var doigts = {}, avant = null, dernierTap = 0, appui = null, quandToucher = null;
    function etat() {
      var ids = Object.keys(doigts);
      if (ids.length === 1) { var a = doigts[ids[0]]; return { n: 1, x: a.x, y: a.y }; }
      var p = doigts[ids[0]], q = doigts[ids[1]];
      return { n: 2, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, e: Math.hypot(p.x - q.x, p.y - q.y) };
    }
    function glisser(dx, dy) {
      var ca = Math.cos(cam.az), sa = Math.sin(cam.az), se = Math.sin(cam.el), ce = Math.cos(cam.el);
      var dr = [-sa, ca, 0], ht = [-se * ca, -se * sa, ce], k = cam.d * 2 * Math.tan((cam.fv || FOV_BASE) / 2) / (toile.clientHeight || 600);
      for (var i = 0; i < 3; i++) cam.cible[i] += (-dx * dr[i] + dy * ht[i]) * k;
    }
    toile.addEventListener("pointerdown", function (e) {
      toile.setPointerCapture(e.pointerId);
      doigts[e.pointerId] = { x: e.clientX, y: e.clientY };
      avant = etat();
      appui = avant.n === 1 ? { x: e.clientX, y: e.clientY, t: Date.now() } : null;
      var t = Date.now();
      if (avant.n === 1 && t - dernierTap < 300) { cam = JSON.parse(JSON.stringify(depart)); bouger(); redessiner(); }
      dernierTap = t;
    });
    toile.addEventListener("pointermove", function (e) {
      if (!doigts[e.pointerId]) return;
      doigts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var maint = etat();
      if (avant && maint.n === avant.n) {
        if (maint.n === 1) {
          var sens = cam.d < 0.5 ? -0.5 : 1;   // en visite, on tourne la tête : sens inverse, plus lent
          cam.az -= (maint.x - avant.x) * 0.008 * sens;
          cam.el = Math.max(options.auSol && cam.d >= 0.5 ? 0.03 : -1.5, Math.min(1.5, cam.el + (maint.y - avant.y) * 0.008 * sens));
        } else {
          if (cam.d >= 0.5) cam.d = Math.max(depart.d * 0.08, Math.min(depart.d * 4, cam.d * avant.e / Math.max(maint.e, 1)));
          glisser(maint.x - avant.x, maint.y - avant.y);
        }
        bouger(); redessiner();
      }
      avant = maint;
    });
    function lever(e) {
      if (appui && quandToucher && e.type === "pointerup" && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) < 8 && Date.now() - appui.t < 450) {
        var r = toile.getBoundingClientRect();
        quandToucher(rayon(e.clientX - r.left, e.clientY - r.top));
      }
      appui = null;
      delete doigts[e.pointerId]; avant = Object.keys(doigts).length ? etat() : null;
    }
    var lanceur = new T.Raycaster();
    function rayon(x, y) {
      poserCamera();
      lanceur.setFromCamera(new T.Vector2(x / toile.clientWidth * 2 - 1, 1 - y / toile.clientHeight * 2), camera);
      var d = lanceur.ray.direction, o = lanceur.ray.origin;
      return { o: [o.x, o.y, o.z], d: [d.x, d.y, d.z], touche: function () { var r = lanceur.intersectObjects(racine.children, true).filter(function (i) { return i.object.userData.vu !== false && i.object.visible; }); return r[0] || null; } };
    }
    toile.addEventListener("pointerup", lever);
    toile.addEventListener("pointercancel", lever);
    toile.addEventListener("wheel", function (e) {
      e.preventDefault();
      if (cam.d >= 0.5) cam.d = Math.max(depart.d * 0.08, Math.min(depart.d * 4, cam.d * Math.exp(e.deltaY * 0.001)));
      bouger(); redessiner();
    }, { passive: false });
    window.addEventListener("resize", redessiner);
    toile.addEventListener("webglcontextlost", function (e) { e.preventDefault(); });
    toile.addEventListener("webglcontextrestored", function () { location.reload(); });

    // Lance le calcul de la lumière qui rebondit pour une pièce (voir rebonds.js) ; la première image l'attend.
    // Renvoie faux si l'appareil ne sait pas (pas de WebGL 2) : la pièce garde alors l'éclairage d'appoint.
    // La sonde des reflets : prise quand la lumière précalculée et tous les modèles sont là, murs entiers et visibles.
    var sonde = { rt: null, cam: null, cible: null, sale: false, p: null };
    function capturerSonde() {
      sonde.sale = false;
      if (!sonde.p) return;
      var k = RS.k.value; RS.k.value = 0;
      var c = capturer(sonde.p);
      if (sonde.cible) sonde.cible.dispose();
      sonde.cible = c; RS.env.value = c.texture; RS.pos.value.copy(sonde.p);
      RS.k.value = L.reflets != null ? L.reflets : 1;
      M.infoSonde = { p: sonde.p.toArray(), min: RS.min.value.toArray(), max: RS.max.value.toArray(), k: RS.k.value };
    }
    function capturerLieu(l) {
      l.cible = capturer(l.p); l.RS.env.value = l.cible.texture; l.RS.pos.value.copy(l.p); l.RS.k.value = 1; ombresSales = true;
    }
    function capturer(p) {
      if (!sonde.rt) { sonde.rt = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType }); sonde.cam = new T.CubeCamera(0.05, 80, sonde.rt); scene.add(sonde.cam); }
      var remis = [], hauts = [];
      racine.traverse(function (x) {
        var u = x.userData;
        if (x.isMesh && x.material === fantome && u.matiere && !u.cache) { remis.push(x); x.material = habille(x, u.matiere); }
        if (u.groupe && u.mur != null && x.scale.z !== 1) { hauts.push([x, x.scale.z, x.position.z]); x.scale.z = 1; x.position.z = 0; x.updateMatrixWorld(true); }
      });
      sonde.cam.position.copy(p); sonde.cam.updateMatrixWorld(true);
      sonde.cam.update(rendu, scene);
      remis.forEach(function (x) { x.material = fantome; });
      hauts.forEach(function (h) { h[0].scale.z = h[1]; h[0].position.z = h[2]; h[0].updateMatrixWorld(true); });
      rendu.setRenderTarget(null);
      return pmrem.fromCubemap(sonde.rt.texture);
    }
    function dansContour(pts, x, y) {
      var r = false;
      for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        var a = pts[i], b = pts[j];
        if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r;
      }
      return r;
    }
    // La boîte de la pièce (pour les reflets) et le point d'où on la photographie : au milieu, à 1,3 m, dans la pièce.
    function boiteSonde(d, rs) {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; rs = rs || RS;
      d.pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
      rs.min.value.set(x0, y0, d.z); rs.max.value.set(x1, y1, d.z + d.H);
      var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, best = null, bd = 1e9;
      for (var i = 1; i < 20; i++) for (var j = 1; j < 20; j++) {
        var x = x0 + (x1 - x0) * i / 20, y = y0 + (y1 - y0) * j / 20;
        if (!dansContour(d.pts, x, y)) continue;
        var e = Math.hypot(x - cx, y - cy); if (e < bd) { bd = e; best = [x, y]; }
      }
      return best && new T.Vector3(best[0], best[1], d.z + Math.min(1.3, d.H * 0.5));
    }
    function poserGrille(rb, r, k) {
      ["a", "b", "c"].forEach(function (q) {
        var t = new T.Data3DTexture(demi(r[q]), r.n[0], r.n[1], r.n[2]);
        t.type = T.HalfFloatType; t.format = T.RGBAFormat; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
        if (rb[q].value) rb[q].value.dispose(); rb[q].value = t;
      });
      rb.o.value.fromArray(r.o);
      rb.t.value.set(1 / (r.pas[0] * r.n[0]), 1 / (r.pas[1] * r.n[1]), 1 / (r.pas[2] * r.n[2]));
      rb.d.value.set(0.5 / r.n[0], 0.5 / r.n[1], 0.5 / r.n[2]);
      rb.k.value = k;
    }
    var calculRb = 0, enLumiere = -1;   // enLumiere : le numéro du calcul de lumière en cours
    var grilleSeule = null;   // la dernière pièce seule calculée : enlever puis remettre le décor ne la repasse pas par l'attente
    function precalcul(desc) {
      calculRb++; oublierLieux(); RB.k.value = 0; RS.k.value = 0; sonde.p = desc ? boiteSonde(desc) : null; sonde.sale = false;
      if (!desc || !window.Aplomb3D.Rebonds || !rendu.capabilities.isWebGL2) return false;
      var n = enLumiere = ++calculRb; enAttente++; M.dernierCalcul = desc; lumiereDAttente(RB, grilleSeule, desc, 0.85);
      window.Aplomb3D.Rebonds.calculer(desc, function (r) {
        if (n !== calculRb) { enAttente--; return; }
        poserGrille(RB, r, L.rebondsK != null ? L.rebondsK : 1); grilleSeule = { cle: formeLieu(desc), r: r, k: RB.k.value, z: desc.z };
        M.infoRebonds = { carreaux: r.carreaux, ms: r.ms, calcul: r.calcul, grille: r.n };
        sonde.sale = true;
        enAttente--; enLumiere = -1; ombresSales = true; redessiner();
      });
      return true;
    }
    // Le pochoir du soleil (voir GO) : { image (canevas ou image), u: [4], v: [4], k } ; rien : on l'enlève.
    function pochoir(o) {
      GO.k.value = o ? (o.k != null ? o.k : 1) : 0;
      if (o && o.image) {
        var t = new T.Texture(o.image); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.needsUpdate = true;
        if (GO.t.value) GO.t.value.dispose(); GO.t.value = t; GO.u.value.fromArray(o.u); GO.v.value.fromArray(o.v);
      }
      redessiner();
    }
    var M = {
      T: T, scene: scene, racine: racine, rendu: rendu, camera: camera, precalcul: precalcul, precalculLieux: precalculLieux,
      matiere: matiere, matierePhoto: photo, pochoir: pochoir, FOV: FOV_BASE, maille: maille, vider: vider, lumiere: lumiere, cadrer: cadrer, modele: modele, adopter: adopter,
      ajouter: function (o) { racine.add(o); ombresSales = true; redessiner(); return o; },
      appoints: function () { appoints(); redessiner(); },
      // Les ombres ne se calculent que dans cette boîte ([[x, y, z], [x, y, z]], en mètres) : petite, elles sont fines.
      ombresSur: function (z) { L.zone = new T.Box3(new T.Vector3().fromArray(z[0]), new T.Vector3().fromArray(z[1])); finesse = Math.max(0.05, Math.min(1, L.zone.min.distanceTo(L.zone.max) / 9)); reglerOmbres(); ombresSales = true; redessiner(); },
      porte: function (g) { g.userData.base = g.position.toArray(); portes.push(g); },
      redessiner: function () { ombresSales = true; redessiner(); },
      // --- la même interface que l'ancienne visionneuse (les pages n'ont pas à changer leur logique)
      etape: function (n) { etapeN = n; ombresSales = true; redessiner(); },
      toucher: function (fn) { quandToucher = fn; },
      decor: function (nom) { decorN = nom; ombresSales = true; redessiner(); },
      objets: function (oui) { objets = !!oui; appoints(); ombresSales = true; redessiner(); },
      aDesObjets: function () { var r = false; racine.traverse(function (x) { if (x.userData.objet && (x.userData.decor == null || x.userData.decor === decorN)) r = true; }); return r; },
      aDesPortes: function () { return portes.length > 0; },
      portes: function (ouvrir, fini) { if (portes.length) animerPortes(ouvrir ? 1 : 0, fini); },
      qualite: function (n) { if (n == null) return niveau; qualite(n); },
      niveaux: function () { return NIVEAUX.map(function (q) { return q.nom; }); },
      quandQualite: function (fn) { quandQualite = fn; },
      // Colore la pièce i d'un projet (mailles marquées « piece ») ; -1 : aucune.
      surligner: function (i) {
        racine.traverse(function (x) {
          var u = x.userData; if (!x.isMesh || u.piece == null) return;
          if (!u.base) u.base = u.matiere;
          if (u.piece !== i) { u.matiere = u.base; return; }
          var b = u.base, c = b.clone();
          c.color.lerp(new T.Color(1, 0.6, 0.06), 0.5); c.emissive = new T.Color(1, 0.62, 0.1); c.emissiveIntensity = 0.22;
          u.matiere = c;
        });
        redessiner();
      },
      // Quand les images et les modèles sont chargés (au plus tard après « delai » ms) : pour une photo complète.
      charge: function (fn, delai) {
        var t0 = Date.now();
        (function voir() { var D = window.Aplomb3D && window.Aplomb3D.Decor; if ((enAttente + (D ? D.attente() : 0) <= 0 && dessinees >= 2) || Date.now() - t0 > (delai || 4000)) fn(); else setTimeout(voir, 80); })();
      },
      vue: function (az, el) { cam.az = az; cam.el = el; redessiner(); },
      coupe: function (z) {
        if ((z != null) !== (coupeZ != null) || z != null) racine.traverse(function (o) {   // tranchées, les matières montrent leur dos (il bouche la coupe)
          if (o.material) [].concat(o.material).forEach(function (m) {
            if (!m.isMeshStandardMaterial || m.transparent) return;
            if (z != null && m.side === T.FrontSide) { m.side = T.DoubleSide; m.userData.coupe = true; if (m.shadowSide == null) { m.shadowSide = T.BackSide; m.userData.coupeOmbre = true; } m.needsUpdate = true; }
            else if (z == null && m.userData.coupe) { m.side = T.FrontSide; m.userData.coupe = false; if (m.userData.coupeOmbre) { m.shadowSide = null; m.userData.coupeOmbre = false; } m.needsUpdate = true; }
          });
        });
        coupeZ = z; if (z != null) planCoupe.constant = z; ombresSales = true; redessiner(); },
      avancer: function (m) { var ca = Math.cos(cam.az), sa = Math.sin(cam.az); cam.cible[0] -= ca * m; cam.cible[1] -= sa * m; bouger(); redessiner(); },
      // avancer de « av » et se décaler sur le côté de « cote » (vers la droite si positif), en mètres
      deplacer: function (av, cote) { var ca = Math.cos(cam.az), sa = Math.sin(cam.az); cam.cible[0] += -ca * av - sa * cote; cam.cible[1] += -sa * av + ca * cote; bouger(); redessiner(); },
      camera2: function () { return JSON.parse(JSON.stringify(cam)); },
      recentrer: function () { cam = JSON.parse(JSON.stringify(depart)); redessiner(); },
      aller: function (v) {
        depart = { az: v.az, el: v.el, d: v.d, cible: v.cible.slice(), fov: v.fov || 0, fv: v.fv || 0, pres: v.pres || 0 };   // fv : champ vertical voulu (vues photo des décors)
        cam = JSON.parse(JSON.stringify(depart));
        redessiner();
      },
      // L'image affinée tout de suite, toutes passes comprises (planches de contrôle).
      finir: function () {
        enMouvement = false; dessiner(); cancelAnimationFrame(suite);
        if (Q.passes < 2 || !demiFlottant) return;
        cibles(toile.width, toile.height);
        for (var k = 0; k < Q.passes; k++) { passe = k; affiner(); cancelAnimationFrame(suite); }
      },
      // Une photo de la scène telle qu'elle est (aperçu d'un projet) : JPEG de w × h, cadrée comme l'écran.
      photo: function (w, h, fond) {
        enMouvement = false; dessiner(); cancelAnimationFrame(suite);
        if (Q.passes > 1 && demiFlottant) {   // quelques passes d'un coup : ombres douces et bords lisses sur la photo
          cibles(toile.width, toile.height);
          for (var np = Math.min(Q.passes, 12), ip = 0; ip < np; ip++) { passe = ip; affiner(); cancelAnimationFrame(suite); }
          carre.material = matEcran; matEcran.uniforms.t.value = accu.texture; matEcran.uniforms.w.value = 1;
          rendu.setRenderTarget(null); rendu.render(ecran, camEcran);
          passe = 0; redessiner();
        }
        var c = document.createElement("canvas"); c.width = w; c.height = h;
        var x = c.getContext("2d"), sw = toile.width, sh = toile.height, r = Math.max(w / sw, h / sh);
        if (Array.isArray(fond)) {   // un ciel en dégradé (décor du jardin), dessiné par la page sous l'image
          var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, fond[1]); gr.addColorStop(1, fond[fond.length - 1]); x.fillStyle = gr;
        } else x.fillStyle = fond || "#F5F3EE";
        x.fillRect(0, 0, w, h);
        x.filter = etalon;
        x.drawImage(toile, (w - sw * r) / 2, (h - sh * r) / 2, sw * r, sh * r);
        return c.toDataURL("image/jpeg", 0.85);
      },
      // Quand l'image est entièrement affinée (pour une capture ou une mesure).
      pret: function (fn) { quandPret = fn; redessiner(); },
      // Quand la scène est à l'écran pour la première fois (les matières sont compilées) : pour retirer « Je prépare… ».
      premiere: function (fn) {
        if (dessinees >= 2 && enAttente <= 0) return fn();
        premiere = fn; redessiner();
        setTimeout(function () { if (premiere) { var f = premiere; premiere = null; f(); } }, 6500);
      },
      etat: function () {
        var moy = function (t) { return t.length ? t.reduce(function (s, x) { return s + x; }, 0) / t.length : 0; };
        return { niveau: NIVEAUX[niveau].nom, passe: passe, passes: Q.passes, pixels: [toile.width, toile.height], triangles: stats.triangles,
          appels: stats.appels, textures: rendu.info.memory.textures, geometries: rendu.info.memory.geometries,
          msDirect: +moy(mesures.direct).toFixed(1), msPasse: +moy(mesures.passe).toFixed(1), demiFlottant: demiFlottant };
      },
      mesurer: function (oui) { mesurer = !!oui; mesures = { direct: [], passe: [] }; },
      // Banc de mesure : fait tourner la vue pendant n images, comme un doigt, et rend le nombre d'images par seconde
      // réellement affichées et le temps de calcul d'une image (carte graphique comprise).
      banc: function (n, fini) {
        var avant = mesurer, i = 0, t0 = 0, az0 = cam.az, temps = [];
        mesurer = true; mesures = { direct: [], passe: [] };
        function pas(t) {
          if (i === 0) t0 = t; else temps.push(t);
          cam.az = az0 + Math.sin(i / n * Math.PI * 2) * 0.5;
          bouger(); dessiner();
          if (++i <= n) requestAnimationFrame(pas);
          else {
            cam.az = az0; mesurer = avant;
            var d = mesures.direct.slice(5), moy = d.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, d.length);
            fini({ niveau: NIVEAUX[niveau].nom, images: temps.length, ips: +(temps.length / ((temps[temps.length - 1] - t0) / 1000)).toFixed(1), msImage: +moy.toFixed(1),
              pixels: [toile.width, toile.height], allege: +allege.toFixed(2), triangles: stats.triangles, appels: stats.appels });
            redessiner();
          }
        }
        requestAnimationFrame(pas);
      }
    };
    M.camera = function () { return JSON.parse(JSON.stringify(cam)); };
    M.camera3 = camera;
    lumiere({});
    return M;
  }

  return { creer: creer, definir: definir, charger: charger, octets: octets, normales: normales, geometrie: geometrie, pave: pave, deplier: deplier, rvb: rvb, Lot: Lot, FAMILLES: FAMILLES, NIVEAUX: NIVEAUX };
})();
