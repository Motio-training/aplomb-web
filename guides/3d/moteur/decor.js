// Le décor « photo » d'un projet sur mesure : le jardin et la pièce où il vit, d'après des scènes calculées dans Blender
// (3d/decors : jardin.py, entree.py). Ce qui coûte cher est calculé une fois et livré avec l'appli : feuilles et branches
// avec la lumière que chacune reçoit, herbe, bois, ciel et lisière. Le reste est vivant : cotes, portes, ombres, vue.
// A.Decor.poser(M, modele, parent, nom) monte la coquille et la meuble ; eclairer règle la lumière ; vue place l'œil ;
// parure rend la finition d'une pièce du projet dans son décor (planches peintes du poulailler, tôle ondulée…).
// Repère : mètres, z vers le haut ; l'avant du projet regarde vers les y négatifs.
"use strict";
(function (A) {
  var T = window.THREE, PI = Math.PI, V3 = T.Vector3, D = {};
  function graine(g) { var s = g * 9301 + 49297; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function rad(d) { return d * PI / 180; }

  // ------------------------------------------------------------ la lumière, commune à tout ce qui est fabriqué ici
  // Les mêmes valeurs que dans Blender : soleil (W/m²), ciel et lumière renvoyée par le sol.
  var JARDIN = { dir: new V3(Math.cos(rad(37)) * Math.cos(rad(-50)), Math.cos(rad(37)) * Math.sin(rad(-50)), Math.sin(rad(37))), soleil: [8.5, 7.3, 5.6], ciel: [0.62, 0.95, 1.65], bas: [0.5, 0.6, 0.16], expo: 1.165 };
  var PIECE = { dir: new V3(0.85, -0.40, 0.44).normalize(), soleil: [27, 23.5, 18.4], ciel: [1.3, 1.25, 1.15], bas: [0.8, 0.7, 0.55], expo: 1.8 };
  var U = { dir: { value: JARDIN.dir.clone() }, soleil: { value: new V3() }, ciel: { value: new V3() }, bas: { value: new V3() } };

  // ------------------------------------------------------------ nombres serrés -> géométries
  function oct(b) { return A.octets(b); }
  function etendus(b, n, k, lo, e) { var q = new Uint16Array(oct(b).buffer), r = new Float32Array(n * k); for (var i = 0; i < n * k; i++) r[i] = lo[i % k] + q[i] / 65535 * e[i % k]; return r; }
  function signes(b) { var o = oct(b); return new Int8Array(o.buffer); }
  // Un feuillage : une carte par feuille, à sa place, dans son sens ; ses normales s'ouvrent de part et d'autre de la
  // nervure, comme une vraie feuille pliée. li : sa teinte, le soleil et le ciel qui l'atteignent.
  function feuillage(f, cotes) {
    var n = f.n, P = etendus(f.p, n, 3, f.lo, f.e), X = signes(f.x), Z = signes(f.z), K = oct(f.k), L = cotes[0], l = cotes[1];
    var pos = new Float32Array(n * 12), nor = new Int8Array(n * 16), uv = new Uint8Array(n * 8), li = new Uint8Array(n * 16), ix = new Uint32Array(n * 6), c = [[-0.04, -0.47, 1, 0], [-0.04, 0.47, 0, 0], [1.26, 0.47, 0, 1], [1.26, -0.47, 1, 1]];
    for (var i = 0; i < n; i++) {
      var a = i * 3, s = K[i * 4] / 255 * 3, x = [X[a] / 127, X[a + 1] / 127, X[a + 2] / 127], z = [Z[a] / 127, Z[a + 1] / 127, Z[a + 2] / 127];
      var y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      for (var k = 0; k < 4; k++) {
        var u = c[k][0] * L * s, v = c[k][1] * l * s, o = (i * 4 + k), pli = c[k][1] > 0 ? 0.42 : -0.42, arc = k > 1 ? 0.3 : -0.15;
        for (var j = 0; j < 3; j++) { pos[o * 3 + j] = P[a + j] + x[j] * u + y[j] * v; nor[o * 4 + j] = Math.max(-127, Math.min(127, (z[j] + y[j] * pli + x[j] * arc) * 105)); }
        uv[o * 2] = c[k][2] * 255; uv[o * 2 + 1] = c[k][3] * 255;
        li[o * 4] = K[i * 4 + 1]; li[o * 4 + 1] = K[i * 4 + 2]; li[o * 4 + 2] = K[i * 4 + 3]; li[o * 4 + 3] = 255;
      }
      ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 4, true)); g.setAttribute("uv", new T.BufferAttribute(uv, 2, true)); g.setAttribute("li", new T.BufferAttribute(li, 4, true)); g.setIndex(new T.BufferAttribute(ix, 1));
    g.computeBoundingSphere(); return g;
  }
  function branchage(b) {
    var n = b.n, no = signes(b.no), l = oct(b.l), N = new Int8Array(n * 4), li = new Uint8Array(n * 4), g = new T.BufferGeometry();
    for (var i = 0; i < n; i++) { N[i * 4] = no[i * 3]; N[i * 4 + 1] = no[i * 3 + 1]; N[i * 4 + 2] = no[i * 3 + 2]; li[i * 4] = 128; li[i * 4 + 1] = l[i * 2]; li[i * 4 + 2] = l[i * 2 + 1]; }
    g.setAttribute("position", new T.BufferAttribute(etendus(b.p, n, 3, b.lo, b.e), 3)); g.setAttribute("normal", new T.BufferAttribute(N, 4, true)); g.setAttribute("uv", new T.BufferAttribute(etendus(b.u, n, 2, b.ulo, b.ue), 2)); g.setAttribute("li", new T.BufferAttribute(li, 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(oct(b.t).buffer), 1));
    g.computeBoundingSphere(); return g;
  }

  // ------------------------------------------------------------ matières faites ici
  function image(M, src, o) {
    o = o || {}; var t = new T.Texture(), im = new Image(); if (o.srgb !== false) t.colorSpace = T.SRGBColorSpace; t.anisotropy = o.aniso || 4; if (o.repete) t.wrapS = t.wrapT = T.RepeatWrapping;
    attente++; im.onload = function () { attente--; t.image = im; t.needsUpdate = true; M.redessiner(); }; im.onerror = function () { attente--; }; im.src = src; return t;
  }
  var SORTIE = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";
  // Le végétal : soleil et ciel déjà comptés feuille par feuille (li) ; ici la lumière renvoyée, celle qui traverse, le reflet.
  function matVegetal(t, o) {
    return new T.ShaderMaterial({
      uniforms: { t: { value: t }, dirS: U.dir, sol: U.soleil, ciel: U.ciel, bas: U.bas, clair: { value: new V3().fromArray(o.clair || [1.3, 1.22, 1.15]) }, fonce: { value: new V3().fromArray(o.fonce || [0.62, 0.74, 0.62]) }, passe: { value: o.passe || 0 }, luisant: { value: o.luisant || 0 } },
      side: o.passe ? T.DoubleSide : T.FrontSide,
      vertexShader: "attribute vec4 li; varying vec2 vU; varying vec3 vN, vP; varying vec4 vL; varying vec3 vO; void main(){ vU = uv; vO = position; vL = li; vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }",
      fragmentShader: "varying vec2 vU; varying vec3 vN, vP, vO; varying vec4 vL; uniform sampler2D t; uniform vec3 dirS, sol, ciel, bas, clair, fonce; uniform float passe, luisant;" +
        "void main(){ " + (o.passe ? "vec4 c = texture2D(t, vU); if (c.a < 0.45) discard;" :   // l'écorce, prise par les trois côtés : ni couture ni étirement
          "vec3 w = pow(abs(normalize(vN)), vec3(4.0)); w /= w.x + w.y + w.z; vec2 e = vec2(1.0, 0.5); vec4 c = texture2D(t, vO.yz * e) * w.x + texture2D(t, vO.xz * e + 0.37) * w.y + texture2D(t, vO.yx * e) * w.z;") +
        " vec3 alb = c.rgb * mix(fonce, clair, vL.x), V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;" +
        " float nl = dot(N, dirS), f = max(nl, 0.0), d = max(-nl, 0.0);" +
        " vec3 E = sol * (vL.y * f + 0.10 * vL.z) + mix(bas, ciel, N.z * 0.5 + 0.5) * (0.12 + vL.z * 1.5);" +
        " vec3 r = alb * (1.0 - passe) * E + alb * vec3(1.25, 1.3, 0.55) * passe * (sol * vL.y * d + ciel * vL.z * 0.5);" +
        " vec3 H = normalize(dirS + V); r += luisant * (sol * vL.y * pow(max(dot(N, H), 0.0), 26.0) * step(0.0, nl) + ciel * vL.z * (0.35 + 1.4 * pow(1.0 - max(dot(N, V), 0.0), 4.0)));" +
        " gl_FragColor = vec4(r * 0.3183, 1.0);" + SORTIE + "}"
    });
  }
  function enrichir(m, cle, fn) { m.onBeforeCompile = function (sh) { T.Material.prototype.onBeforeCompile.call(this, sh); fn(sh); }; m.customProgramCacheKey = function () { return cle; }; return m; }

  // ------------------------------------------------------------ poser dans la scène
  function Scene(M, parent, nom) { this.M = M; this.parent = parent; this.nom = nom; }
  Scene.prototype.maille = function (g, m, d) { var u = { decor: this.nom, etape: 0, fin: 100 }; for (var k in (d || {})) u[k] = d[k]; var o = this.M.maille(g, m, u); if (!u.touche) o.raycast = function () { }; this.parent.add(o); return o; };
  Scene.prototype.vivant = function () { return !!this.parent.parent; };

  // ------------------------------------------------------------ arbres et buissons
  var verts = {};
  // Ce qui est encore en route : une photo (couverture du projet, guide) attend que le décor soit entier.
  var attente = 0;
  function suivi(p) { attente++; function fin() { attente--; } p.then(fin, fin); return p; }
  D.attente = function () { return attente; };
  function charge(nom) { return suivi(A.charger("decor/" + nom)); }
  function essence(M, nom) {   // géométries et matières d'une plante, fabriquées une fois
    if (!verts[nom]) verts[nom] = Promise.all([charge(nom), nom === "buissons" ? charge("arbre") : null, nom === "plante" ? charge("arbre") : null]).then(function (r) {
      var d = r[0], a = r[1] || r[2] || d; if (!d || !a) { delete verts[nom]; return null; }
      var liste = (d.liste || [d]).map(function (x) { return { f: feuillage(x.feuilles, d.feuille), b: branchage(x.bois) }; });
      return { liste: liste, feuille: d.feuilleImage || a.feuilleImage, ecorce: a.ecorce, ombre: d.ombre, d: d };
    });
    return verts[nom].then(function (e) {
      if (!e) return null; var cle = "veg-" + nom; M.vegetal = M.vegetal || {};
      if (!M.vegetal[cle]) {
        var tf = image(M, e.feuille), te = image(M, e.ecorce, { repete: true });
        M.vegetal[cle] = { f: matVegetal(tf, nom === "plante" ? { passe: 0.25, luisant: 0.03, clair: [0.86, 0.9, 0.72], fonce: [0.5, 0.6, 0.45] } : nom === "buissons" ? { passe: 0.32, luisant: 0.006, clair: [0.86, 0.92, 0.66], fonce: [0.42, 0.56, 0.36] } : { passe: 0.36, luisant: 0.016, clair: [1.2, 1.16, 0.85], fonce: [0.56, 0.68, 0.45] }), e: matVegetal(te, { clair: [0.84, 0.79, 0.70], fonce: [0.84, 0.79, 0.70] }) };
      }
      return { liste: e.liste, m: M.vegetal[cle], d: e.d };
    });
  }
  // qui : « arbre », « buissons », « plante » ; k : échelle (nombre ou [x, y, z]) ; la lumière est celle du soleil du jardin : on ne tourne pas la plante.
  Scene.prototype.plante = function (qui, i, x, y, z, k, drap) {
    var moi = this, g = new T.Group(), u = { groupe: true, decor: this.nom, etape: 0, fin: 100 }; for (var q in (drap || {})) u[q] = drap[q]; g.userData = u; g.position.set(x, y, z); if (Array.isArray(k)) g.scale.fromArray(k); else g.scale.setScalar(k); this.parent.add(g);
    essence(this.M, qui).then(function (e) {
      if (!e || !moi.vivant()) return; var v = e.liste[i % e.liste.length];
      [[v.f, e.m.f], [v.b, e.m.e]].forEach(function (p) { var m = moi.M.maille(p[0], p[1], { ombre: false, recoit: false, partage: true }); m.raycast = function () { }; g.add(m); });
      moi.M.redessiner();
    });
    return g;
  };

  // ------------------------------------------------------------ la pelouse
  // Une image de vrais brins, cuite dans Blender, jamais répétée à l'œil : chaque alvéole d'une trame en nid d'abeille la
  // prend à un autre endroit et la tourne au hasard, et les alvéoles se fondent l'une dans l'autre (aucun raccord, aucun
  // quadrillage). Par-dessus, de grandes nappes plus jaunes ou plus sombres, calculées elles aussi sans motif.
  var BRUIT = "float hb1(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }" +
    "float hbN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hb1(i), hb1(i + vec2(1.0, 0.0)), f.x), mix(hb1(i + vec2(0.0, 1.0)), hb1(i + vec2(1.0, 1.0)), f.x), f.y); }" +
    "float hbF(vec2 p){ return hbN(p) * 0.5 + hbN(mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 7.1) * 0.3 + hbN(mat2(0.6, 0.8, -0.8, 0.6) * p * 4.1 + 3.7) * 0.2; }" +
    "vec3 hbNappe(vec2 p){ /* les grandes nappes */ float a = smoothstep(0.34, 0.68, hbF(p * 0.55)), b = smoothstep(0.5, 0.72, hbF(p * 1.7 + 31.0)), c = smoothstep(0.35, 0.7, hbF(p * 0.13 + 11.0)); return mix(vec3(0.92, 0.95, 0.95), vec3(1.22, 1.10, 1.05), a * 0.6) * mix(vec3(1.0), vec3(0.74, 0.82, 0.80), b * 0.4) * mix(vec3(0.95), vec3(1.08, 1.04, 1.0), c); }";
  var HERBE = { t: { value: null }, cote: { value: 1.6 }, plafond: { value: 0.5 }, moy: { value: new V3(0.08, 0.107, 0.022) }, pre: { value: new V3(0.5, 0.6, 0.15) }, centre: { value: new V3() }, sombre: { value: new T.Texture() }, cadre: { value: new T.Vector4(0, 0, 1, 1) }, teinte: { value: new V3(0.84, 1.02, 0.80) } };
  function matPelouse(M, d) {
    HERBE.t.value = image(M, d.image, { srgb: false, repete: true, aniso: 8 }); HERBE.plafond.value = d.plafond; HERBE.moy.value.fromArray(d.moyenne);
    var m = new T.MeshLambertMaterial({ transparent: true });   // mate : pas de voile blanc sur l'herbe
    return enrichir(m, "pelouse", function (sh) {
      ["t", "cote", "plafond", "moy", "pre", "centre", "sombre", "cadre", "teinte"].forEach(function (k) { sh.uniforms["hb_" + k] = HERBE[k]; });
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D hb_t, hb_sombre; uniform float hb_cote, hb_plafond; uniform vec3 hb_moy, hb_pre, hb_centre, hb_teinte; uniform vec4 hb_cadre;\n" + BRUIT +
        "vec3 hbPrise(vec2 p, vec2 c, vec2 dx, vec2 dy){ float h = hb1(c), a = h * 6.2832, s = sin(a), k = cos(a); mat2 r = mat2(k, s, -s, k); return textureGrad(hb_t, r * p + vec2(hb1(c + 17.3), hb1(c + 41.9)), r * dx, r * dy).rgb; }" +
        "vec3 hbBrins(vec2 p){ vec2 q = mat2(1.0, 0.0, -0.57735, 1.1547) * p * 1.35, b = floor(q); vec3 t = vec3(fract(q), 0.0); t.z = 1.0 - t.x - t.y; float s = step(0.0, -t.z), s2 = 2.0 * s - 1.0; vec3 w = vec3(-t.z * s2, s - t.y * s2, s - t.x * s2);" +
        " vec2 u = p / hb_cote, dx = dFdx(u) * 0.7, dy = dFdy(u) * 0.7; vec3 A = hbPrise(u, b + vec2(s), dx, dy), B = hbPrise(u, b + vec2(s, 1.0 - s), dx, dy), C = hbPrise(u, b + vec2(1.0 - s, s), dx, dy);" +
        " vec3 l = vec3(0.3, 0.6, 0.1); w = pow(w, vec3(5.0)) * (0.35 + vec3(dot(A, l), dot(B, l), dot(C, l))); w /= w.x + w.y + w.z; return A * w.x + B * w.y + C * w.z; }")
        .replace("#include <map_fragment>", "float hbD = distance(vRbPos, cameraPosition); vec3 hbT = pow(hbBrins(vRbPos.yx * 0.23 + 3.7), vec3(2.2)) * hb_plafond; float hbR = dot(hbT, vec3(0.3, 0.6, 0.1)) / dot(hb_moy, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = pow(hbBrins(vRbPos.xy), vec3(2.2)) * hb_plafond * hb_teinte * hbNappe(vRbPos.xy) * mix(1.0, hbR, 0.45);" +
          " vec2 hbS = (vRbPos.xy - hb_cadre.xy) / hb_cadre.zw; if (hbS.x > 0.0 && hbS.y > 0.0 && hbS.x < 1.0 && hbS.y < 1.0) diffuseColor.rgb *= texture2D(hb_sombre, hbS).r;" +
          " diffuseColor.a = 1.0 - smoothstep(34.0, 62.0, hbD);")
        .replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, hb_pre * mix(vec3(1.0), hbNappe(vRbPos.xy), 0.55), smoothstep(13.0, 40.0, hbD) * 0.9);\n#include <opaque_fragment>");
    });
  }
  // Des brins debout, plantés par petits rangs au hasard : au premier plan, au pied des poteaux et de la clôture.
  function brinsDebout(S, d, zone, interdits, n) {
    var M = S.M, w = d.brin[0], h = d.brin[1], g = new T.PlaneGeometry(w, h); g.rotateX(PI / 2); g.translate(0, 0, h / 2 - 0.006);
    var N = g.attributes.normal; for (var i = 0; i < N.count; i++) N.setXYZ(i, 0, 0, 1);
    var t = image(M, d.brins, { srgb: false }), m = new T.MeshLambertMaterial({ alphaTest: 0.3, side: T.DoubleSide });
    enrichir(m, "brins", function (sh) {
      sh.uniforms.hb_t = { value: t }; sh.uniforms.hb_plafond = HERBE.plafond; sh.uniforms.hb_teinte = HERBE.teinte; sh.uniforms.hb_sombre = HERBE.sombre; sh.uniforms.hb_cadre = HERBE.cadre;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float rang; varying vec2 vBr; varying float vHt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBr = vec2(uv.x, (uv.y + rang) * 0.25); vHt = uv.y; transformed.z *= 1.0 - smoothstep(1.2, 2.6, distance((modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, cameraPosition));");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vBr; varying float vHt; uniform sampler2D hb_t, hb_sombre; uniform float hb_plafond; uniform vec3 hb_teinte; uniform vec4 hb_cadre;\n" + BRUIT)
        .replace("#include <map_fragment>", "vec4 hbC = texture2D(hb_t, vBr); diffuseColor = vec4(pow(hbC.rgb, vec3(2.2)) * hb_plafond * hb_teinte * hbNappe(vRbPos.xy) * mix(0.32, 0.62, vHt), hbC.a); vec2 hbS = clamp((vRbPos.xy - hb_cadre.xy) / hb_cadre.zw, 0.0, 1.0); diffuseColor.rgb *= texture2D(hb_sombre, hbS).r;")
        .replace("#include <normal_fragment_begin>", "vec3 normal = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz); vec3 nonPerturbedNormal = normal;");
    });
    var I = new T.InstancedMesh(g, m, n), r = graine(21), o = new T.Object3D(), rg = new Float32Array(n), k = 0, e = 0;
    while (k < n && e++ < n * 4) {
      var x = zone[0] + r() * (zone[2] - zone[0]), y = zone[1] + r() * (zone[3] - zone[1]);
      if (interdits.some(function (q) { return x > q[0] && x < q[2] && y > q[1] && y < q[3]; })) continue;
      o.position.set(x, y, 0); o.rotation.set((r() - 0.5) * 0.5, 0, r() * 2 * PI); var s = 0.26 + r() * 0.16; o.scale.set(s, 1, 0.42 + r() * 0.34); o.updateMatrix(); I.setMatrixAt(k, o.matrix); rg[k++] = Math.floor(r() * 4);
    }
    I.count = k; g.setAttribute("rang", new T.InstancedBufferAttribute(rg, 1));
    var ref = S.maille(g, m, { ombre: false }); S.parent.remove(ref); I.userData = ref.userData; I.castShadow = false; I.receiveShadow = true; I.raycast = function () { }; I.customDepthMaterial = ref.customDepthMaterial; I.onBeforeShadow = ref.onBeforeShadow; I.frustumCulled = false; S.parent.add(I); return I;
  }

  // ------------------------------------------------------------ l'horizon : ciel, nuages, lisière, prairie
  var PRE = [0.25, 0.31, 0.27];   // la prairie du panorama, ramenée à la clarté de la pelouse
  function horizon(S) {
    var M = S.M;
    charge("horizon").then(function (d) {
      if (!d || !S.vivant()) return; HERBE.pre.value.fromArray(d.pre).multiply(new V3().fromArray(PRE));
      var bas = rad(d.bas), haut = rad(d.haut), lg = image(M, d.gauche, { srgb: false }), rg = image(M, d.droite, { srgb: false }), g = new T.SphereGeometry(1, 48, 24);
      [lg, rg].forEach(function (t) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; });
      var m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { a: { value: lg }, b: { value: rg }, lat: { value: new T.Vector2(bas, haut) }, pl: { value: d.plafond } },
        vertexShader: "varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }",
        fragmentShader: "varying vec3 d; uniform sampler2D a, b; uniform vec2 lat; uniform float pl; void main(){ vec3 n = normalize(d); float u = 0.5 + atan(n.x, n.y) / 6.2831853, v = clamp((asin(n.z) - lat.x) / (lat.y - lat.x), 0.002, 0.998);" +
          " vec3 c = u < 0.5 ? texture2D(a, vec2(clamp(u * 2.0, 0.0002, 0.9998), v)).rgb : texture2D(b, vec2(clamp(u * 2.0 - 1.0, 0.0002, 0.9998), v)).rgb; c = pow(c, vec3(2.2)) * pl; float bois = 1.0 - smoothstep(0.3, 0.75, c.g); float pre = (1.0 - bois) * step(n.z, 0.012); c *= mix(mix(vec3(1.0), vec3(1.0, 0.86, 0.60), bois), vec3(" + PRE.join(", ") + "), pre);" +
          // la lisière : un peu d'air, et des sous-bois qui ne tombent pas au noir
          " c = mix(c, vec3(0.24, 0.30, 0.28), 0.10 * bois); c = mix(c, vec3(0.075, 0.105, 0.045), 0.55 * bois * (1.0 - smoothstep(0.004, 0.045, n.z))); gl_FragColor = vec4(c, 1.0);" + SORTIE + "}" });
      var o = S.maille(g, m, { ombre: false, recoit: false }); o.frustumCulled = false; o.renderOrder = -100;
      // Trois arbres isolés dans la prairie, avec leur ombre au sol ; chacun se tourne vers l'œil.
      var ta = image(M, d.arbres, { srgb: false }), c = HERBE.centre.value;
      [[72.3, 88, 0], [41.5, 76, 1], [118, 70, 2], [-20, 80, 0], [-75, 74, 1], [165, 86, 2], [-140, 78, 0]].forEach(function (q, i) {
        var H = d.hauteurs[q[2]], p = new T.PlaneGeometry(H, H), a = rad(q[0]); p.rotateX(PI / 2); p.translate(0, 0, H / 2 - 0.15);
        var ma = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: { value: ta }, k: { value: q[2] }, pl: { value: d.plafond } }, transparent: true, depthWrite: false,
          vertexShader: "varying vec2 u; uniform float k; void main(){ u = vec2((uv.x + k) / 3.0, uv.y); vec4 c = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 v = normalize(cameraPosition.xy - c.xy); vec3 p = c.xyz + vec3(-v.y, v.x, 0.0) * position.x + vec3(0.0, 0.0, position.z); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }",
          fragmentShader: "varying vec2 u; uniform sampler2D t; uniform float pl; void main(){ vec4 c = texture2D(t, u); gl_FragColor = vec4(mix(pow(c.rgb, vec3(2.2)) * pl, vec3(0.42, 0.50, 0.5), 0.03) * vec3(1.0, 0.88, 0.62), c.a);" + SORTIE + "}" });
        var b = S.maille(p, ma, { ombre: false, recoit: false }); b.position.set(c.x + Math.cos(a) * q[1], c.y + Math.sin(a) * q[1], 0); b.renderOrder = -40; b.frustumCulled = false;
        var so = new T.PlaneGeometry(H * 1.1, H * 0.55); so.translate(-H * 0.28, H * 0.3, 0.02); var ob = S.maille(so, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 u; void main(){ gl_FragColor = vec4(0.02, 0.045, 0.01, 0.62 * smoothstep(1.0, 0.45, length(u))); }" }), { ombre: false, recoit: false });
        ob.position.copy(b.position); ob.renderOrder = -41;
      });
      M.redessiner();
    });
  }

  // ------------------------------------------------------------ la palissade
  // Des lattes à tête ronde, toutes un peu différentes, patinées par le temps ; deux lisses derrière.
  function palissade(S, x0, x1, y, plan) {
    var r = graine(5), P = [], N = [], UV = [], M = S.M, x = x0, m = 8;
    function tri(a, b, c, n, u) { [[a, 0], [c, 2], [b, 1]].forEach(function (z) { var q = z[0], i = z[1]; P.push(q[0], q[1], q[2]); N.push(n[i][0], n[i][1], n[i][2]); UV.push(u[i][0], u[i][1]); }); }
    while (x < x1) {
      var l = 0.150 + r() * 0.018, h = 1.36 + (r() - 0.5) * 0.02, e = 0.019, cx = x + l / 2, t = (r() - 0.5) * 0.010, yy = y + (r() - 0.5) * 0.004, k = Math.floor(r() * 10), sens = r() < 0.5 ? 1 : -1, pr = [[l / 2, 0]];
      for (var i = 0; i <= m; i++) { var a = PI * i / m; pr.push([l / 2 * Math.cos(a), h - l / 2 + l / 2 * Math.sin(a)]); } pr.push([-l / 2, 0]);
      var pt = pr.map(function (q) { return [cx + q[0] + q[1] * t, yy, q[1]]; }), uv = pr.map(function (q) { return [(k + 0.5) * 0.1 + q[0] * 0.58 * sens, 0.02 + q[1]]; }), n = pr.length;
      // la face, bombée d'un cheveu vers ses bords : l'arête accroche la lumière
      for (i = 0; i < n / 2 - 1; i++) { var j = n - 1 - i, A0 = [0.55, -0.835, 0], B0 = [-0.55, -0.835, 0]; tri(pt[i], pt[j], pt[j - 1], [A0, B0, B0], [uv[i], uv[j], uv[j - 1]]); if (i + 1 < j - 1) tri(pt[i], pt[j - 1], pt[i + 1], [A0, B0, A0], [uv[i], uv[j - 1], uv[i + 1]]); }
      // les chants
      for (i = 0; i + 1 < n; i++) { var p = pt[i], q = pt[i + 1], dx = q[0] - p[0], dz = q[2] - p[2], L = Math.hypot(dx, dz) || 1, nn = [dz / L, 0, -dx / L], p2 = [p[0], p[1] + e, p[2]], q2 = [q[0], q[1] + e, q[2]], w = [uv[i], uv[i + 1]]; tri(p, q, q2, [nn, nn, nn], [w[0], w[1], w[1]]); tri(p, q2, p2, [nn, nn, nn], [w[0], w[1], w[0]]); }
      x += l + Math.max(0.006, 0.009 + (r() - 0.5) * 0.006);
    }
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute("uv", new T.BufferAttribute(new Float32Array(UV), 2));
    var mat = M.matiere("lattes", "#826849", { cle: "palissade" }); mat.side = T.DoubleSide;
    S.maille(g, mat, { ombre: false, plan: plan });
    [0.32, 1.02].forEach(function (z) { var b = A.deplier(new T.BoxGeometry(x1 - x0, 0.034, 0.07)); b.translate((x0 + x1) / 2, y + 0.038, z + 0.035); S.maille(b, mat, { ombre: false, plan: plan }); });
  }

  // ------------------------------------------------------------ ombres de feuillage
  // Une seule image, vue depuis le soleil : l'arbre du jardin, et devant, l'ombre claire d'arbres hors champ.
  function versSoleil(dir) { var h = new V3(0, 0, 1).cross(dir).normalize(); return { h: h, v: new V3().crossVectors(dir, h) }; }
  function chargerImage(src) { return suivi(new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; })); }
  // taches : [{ image, cote, p: [x, y, z] (son centre), d: [à droite, en haut] (décalage vu du soleil, en mètres), tourne, k }]
  // baies : les ouvertures ([[x, y, z] × 4]) par où le soleil entre, et seulement par là : aucun filet de lumière aux angles.
  function pochoir(S, dir, centre, cote, taches, force, baies) {
    var b = versSoleil(dir), px = 1024, cv = document.createElement("canvas"); cv.width = cv.height = px; var x = cv.getContext("2d"); x.fillStyle = baies ? "#000" : "#fff"; x.fillRect(0, 0, px, px); x.fillStyle = "#fff";
    (baies || []).forEach(function (f) { x.beginPath(); f.forEach(function (p, i) { var q = new V3().fromArray(p).sub(centre), u = (q.dot(b.h) / cote + 0.5) * px, v = (0.5 - q.dot(b.v) / cote) * px; if (i) x.lineTo(u, v); else x.moveTo(u, v); }); x.closePath(); x.fill(); });
    x.globalCompositeOperation = "multiply";
    taches.forEach(function (t) { if (!t.image) return; var q = new V3().fromArray(t.p).sub(centre), D2 = t.d || [0, 0], u = ((q.dot(b.h) + D2[0]) / cote + 0.5) * px, v = (0.5 - (q.dot(b.v) + D2[1]) / cote) * px, c = t.cote / cote * px; x.save(); x.translate(u, v); x.rotate(t.tourne || 0); if (t.miroir) x.scale(-1, 1); x.globalAlpha = t.k || 1; x.drawImage(t.image, -c / 2, -c / 2, c, c); x.restore(); });
    x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.strokeStyle = baies ? "#000" : "#fff"; x.lineWidth = 3; x.strokeRect(0, 0, px, px);
    function ligne(a) { return [a.x / cote, a.y / cote, a.z / cote, 0.5 - a.dot(centre) / cote]; }
    S.M.pochoir({ image: cv, u: ligne(b.h), v: ligne(b.v), k: force == null ? 1 : force });
  }
  // L'ombre douce au pied des choses : ce que le ciel ne voit pas. taches : [x, y, rayon x, rayon y, force]
  function pieds(M, x0, y0, l, taches) {
    var px = 512, cv = document.createElement("canvas"); cv.width = cv.height = px; var c = cv.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, px, px); c.globalCompositeOperation = "multiply";
    taches.forEach(function (t) { var u = (t[0] - x0) / l * px, v = (1 - (t[1] - y0) / l) * px, a = t[2] / l * px, b = t[3] / l * px; c.save(); c.translate(u, v); c.scale(1, b / a); var g = c.createRadialGradient(0, 0, 0, 0, 0, a), s = Math.round(255 * (1 - t[4])); g.addColorStop(0, "rgb(" + [s, s, s] + ")"); g.addColorStop(0.55, "rgb(" + [0, 0, 0].map(function () { return Math.round(s + (255 - s) * 0.45); }) + ")"); g.addColorStop(1, "#fff"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, a, 0, 7); c.fill(); c.restore(); });
    var t = new T.CanvasTexture(cv); HERBE.sombre.value = t; HERBE.cadre.value.set(x0, y0, l, l);
  }

  // ------------------------------------------------------------ le jardin
  function jardin(S, d, b, P) {
    var M = S.M, U_ = d.univers, yc = d.cloture, mur = U_ === "maison" || U_ === "allee", cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; HERBE.centre.value.set(cx, cy, 0);
    var info = { nom: "jardin", centre: [cx, cy], boite: b, taches: [], pieds: [], interdits: [] };
    horizon(S);
    charge("herbe").then(function (h) {
      if (!h || !S.vivant()) return; var g = new T.CircleGeometry(66, 64); g.translate(cx, cy, 0); var m = M.pelouse || (M.pelouse = matPelouse(M, h)), o = S.maille(g, m, { ombre: false, touche: false }); o.renderOrder = -50;
      brinsDebout(S, h, [cx - 8.5, cy - 9, cx + 9.5, mur ? yc - 0.05 : yc + 0.1], info.interdits, M.qualite() === 0 ? 5000 : 15000); M.redessiner();
    });
    if (U_ === "allee") info.interdits.push([b.x0 - 0.4, b.y0 - 2.5, b.x1 + 0.4, b.y1 + 0.4]);
    if (!mur) palissade(S, b.x0 - 12, b.x1 + 15, yc, [0, -1, 0, yc]);
    // L'arbre : à droite du projet, devant la clôture ; il s'efface quand l'œil passe de son côté.
    var ax = b.x1 + 1.36, ay = mur ? yc + 5.5 : yc - 0.69, n = [cx - ax, cy - ay], l = Math.hypot(n[0], n[1]); if (mur) { ax = b.x1 + 3.6; }
    if (!mur || U_ === "maison") S.plante("arbre", 0, ax, ay, 0, 1, { plan: mur ? [0, -1, 0, yc] : [n[0] / l, n[1] / l, 0, -(n[0] * ax + n[1] * ay) / l - 0.6] });
    if (!mur) info.arbre = [ax, ay];
    info.pieds.push([ax, ay, 0.55, 0.55, 0.55]);
    info.buisson = function (x, y, k, i, kz) { var h = k * (kz || 1); S.plante("buissons", i || 0, x, y, 0, [k, k, h], { plan: [0, -1, 0, yc] }); info.pieds.push([x, y, 0.62 * k, 0.55 * k, 0.72]); };
    return info;
  }
  function ombresJardin(S, info) {   // une fois tout posé : l'ombre des feuillages et celle au pied des choses
    var b = info.boite, cx = info.centre[0], cy = info.centre[1];
    pieds(S.M, cx - 12, cy - 12, 24, info.pieds);
    return charge("arbre").then(function (a) {
      if (!a || !S.vivant()) return; return Promise.all([chargerImage(a.ombre.image), chargerImage(a.ombre.clair)]).then(function (im) {
        if (!S.vivant()) return; var o = a.ombre, t = [], y = b.y0;
        if (info.arbre) t.push({ image: im[0], cote: o.cote, p: [info.arbre[0], info.arbre[1], o.centre] });
        // les houppiers clairs, hors champ à droite : ils mouchettent la pelouse devant le projet
        [[b.x0 + 2.7, y - 10.3, 0.4, 0], [b.x1 + 4.7, y - 9.4, 2.1, 1], [b.x1 + 11, y - 0.6, 4.0, 0], [b.x0 - 0.5, y - 12.5, 5.2, 1]].forEach(function (q) { t.push({ image: im[1], cote: o.cote * 1.05, p: [q[0], q[1], o.centre + 0.3], tourne: q[2], miroir: q[3], k: 0.92 }); });
        info.pochoir = function () { pochoir(S, JARDIN.dir, new V3(cx - 0.5, cy - 3, 0), 31, t, 0.94); }; if (info.actif) info.pochoir();
      });
    });
  }
  // La branche floue du premier plan : posée devant l'œil de la vue de départ, elle s'efface dès qu'on s'en éloigne.
  D.branche = function (S, info, v) {
    v = { az: v.az, el: v.el, d: v.d, fv: v.fv, aspect: v.aspect, cible: v.cible.slice() };
    charge("branche").then(function (d) {
      if (!d || !S.vivant()) return; if (info.branche) S.parent.remove(info.branche);
      var ce = Math.cos(v.el), e = new V3(v.cible[0] + v.d * ce * Math.cos(v.az), v.cible[1] + v.d * ce * Math.sin(v.az), v.cible[2] + v.d * Math.sin(v.el)), w = new V3().fromArray(v.cible).sub(e).normalize(), dr = new V3().crossVectors(w, new V3(0, 0, 1)).normalize(), ht = new V3().crossVectors(dr, w);
      var di = 2.9, H = Math.tan(v.fv / 2) * di, L = H * v.aspect, k = Math.min(1, 0.573 / v.aspect), lg = L * k, ha = 2 * H * 0.28, g = new T.PlaneGeometry(1, 1), p = g.attributes.position, c = e.clone().addScaledVector(w, di).addScaledVector(dr, -L + lg / 2).addScaledVector(ht, H - ha / 2);
      for (var i = 0; i < 4; i++) { var q = c.clone().addScaledVector(dr, p.getX(i) * lg).addScaledVector(ht, p.getY(i) * ha); p.setXYZ(i, q.x, q.y, q.z); }
      var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, uniforms: { t: { value: image(S.M, d.image, { srgb: false }) }, o: { value: e }, pl: { value: d.plafond } },
        vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "varying vec2 u; uniform sampler2D t; uniform vec3 o; uniform float pl; void main(){ vec4 c = texture2D(t, u); float a = c.a * (1.0 - smoothstep(0.25, 1.3, distance(cameraPosition, o))); if (a < 0.004) discard; gl_FragColor = vec4(pow(c.rgb, vec3(2.2)) * pl * vec3(0.62, 0.68, 0.5), a);" + SORTIE + "}" });
      info.branche = S.maille(g, m, { ombre: false, recoit: false }); info.branche.renderOrder = 50; S.M.redessiner();
    });
  };

  // ------------------------------------------------------------ la pièce
  var TEINTES = { entree: "#AE9C8A", salon: "#B9B2A4", tele: "#A9B0A6", canape: "#BDB0A0", lecture: "#A9AFB2", salonbas: "#B8B0A2", sejour: "#B7B0A2", bureau: "#ACB2A9", atelier: "#B5AEA3" };
  function piece(S, d, b) {
    var M = S.M, s = d.salle, x1 = s.x1, y1 = s.y1, z = s.z, info = { nom: "piece", univers: d.univers, boite: b, salle: s, centre: [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2] };
    var H = s.H = Math.max(2.5, b.z1 - z + 0.42), v = info.vue0 = D.cadre(info, 0.573, 1), oe = v.oeil;
    var x0 = s.x0 = Math.min(x1 - 6.2, oe[0] - 0.55), y0 = s.y0 = Math.min(y1 - 6.27, oe[1] - 0.95), e = 0.24;
    var brique = d.mur === "brique", mur = brique ? M.matiere("brique", "#A07261") : M.matiere("murlisse", TEINTES[d.univers] || "#B7B0A2"), blanc = M.matiere("laque", "#F1EFEA"), plaf = M.matiere("murlisse", "#F0E9E3"), jour = [y1 - 1.87, y1 - 0.43, z + 0.88, z + 2.14], porte = [y1 - 4.32, y1 - 3.12, z + 0.10, z + 2.10];
    if (b.z1 - z > 1.5) jour[2] = z + 0.88;
    // (les murs montent un peu dans le plafond : pas de filet de lumière à la jonction)
    function bloc(mat, x, y, zz, l, p, h, plan, o) { if (Math.abs(zz + h - z - H) < 1e-6 && mat === mur) h += 0.05; var g = A.deplier(new T.BoxGeometry(l, p, h)); g.translate(x + l / 2, y + p / 2, zz + h / 2); var u = { soleilSeul: true, plan: plan }; for (var k in (o || {})) u[k] = o[k]; return S.maille(g, mat, u); }
    function ligne(mat, x, y, zz, l, p, h, plan, r) { var g = A.deplier(A.pave(l, p, h, r == null ? 0.004 : r)); g.translate(x + l / 2, y + p / 2, zz + h / 2); return S.maille(g, mat, { soleilSeul: true, plan: plan }); }
    var fond = [0, -1, 0, y1], droit = [-1, 0, 0, x1], gauche = [1, 0, 0, -x0], avant = [0, 1, 0, -y0], dessus = [0, 0, -1, z + H];
    bloc(mur, x0 - 0.1, y1, z, x1 - x0 + 0.1 + e, 0.12, H, fond); bloc(mur, x0 - 0.12, y0, z, 0.12, y1 - y0, H, gauche); bloc(mur, x0 - 0.1, y0 - 0.12, z, x1 - x0 + 0.1 + e, 0.12, H, avant); bloc(plaf, x0 - 0.3, y0 - 0.3, z + H, x1 - x0 + 0.9, y1 - y0 + 0.6, 0.12, null, { plans: [dessus, fond, droit] });
    var y = y0; [porte, jour].forEach(function (f) { bloc(mur, x1, y, z, e, f[0] - y, H, droit); bloc(mur, x1, f[0], z, e, f[1] - f[0], f[2] - z, droit); bloc(mur, x1, f[0], f[3], e, f[1] - f[0], z + H - f[3], droit); y = f[1]; }); bloc(mur, x1, y, z, e, y1 - y, H, droit);
    // plinthes
    ligne(blanc, x0, y1 - 0.014, z, x1 - x0, 0.014, 0.085, fond); ligne(blanc, x1 - 0.014, porte[1], z, 0.014, y1 - porte[1], 0.085, droit); ligne(blanc, x1 - 0.014, y0, z, 0.014, porte[0] - y0, 0.085, droit); ligne(blanc, x0, y0, z, 0.014, y1 - y0, 0.085, gauche);
    // fenêtre et porte vitrée : dormant au fond du tableau, deux ouvrants, vitres, tablette, poignée
    var X = x1 + 0.14, lot = new A.Lot(), vitres = new A.Lot(), alu = M.matiere("acier", "#D8D8D6"), verre = M.matiere("verre", "#DDE8E6", { alpha: 0.06 });
    function bois(x, y, zz, l, p, h, r, m) { var g = A.pave(l, p, h, r == null ? 0.004 : r); g.translate(x + l / 2, y + p / 2, zz + h / 2); lot.ajouter(g, m || blanc); }
    function cadre(a, c, zb, zh, xx, ep, l) { bois(xx, a, zb, ep, l, zh - zb); bois(xx, c - l, zb, ep, l, zh - zb); bois(xx, a + l, zb, ep, c - a - 2 * l, l); bois(xx, a + l, zh - l, ep, c - a - 2 * l, l); }
    [jour, porte].forEach(function (f, i) {
      var a = f[0], c = f[1], zb = f[2], zh = f[3], m = (a + c) / 2, q = 0.055; cadre(a, c, zb, zh, X, 0.07, q);
      [[a + q - 0.012, m + 0.002], [m - 0.002, c - q + 0.012]].forEach(function (o) { cadre(o[0], o[1], zb + q - 0.012, zh - q + 0.012, X - 0.018, 0.068, 0.062); var g = new T.BoxGeometry(0.004, o[1] - o[0] - 0.11, zh - zb - 2 * q - 0.09); g.translate(X + 0.014, (o[0] + o[1]) / 2, (zb + zh) / 2); vitres.ajouter(g, verre); });
      bois(X - 0.026, m - 0.028, zb + q, 0.012, 0.056, zh - zb - 2 * q, 0.003);
      if (!i) { bois(x1 - 0.045, a - 0.05, zb - 0.032, 0.195, c - a + 0.1, 0.032, 0.006); bois(X - 0.06, m - 0.011, (zb + zh) / 2 - 0.05, 0.014, 0.022, 0.125, 0.006, alu); bois(X - 0.04, m - 0.014, (zb + zh) / 2 + 0.035, 0.016, 0.028, 0.062, 0.005, alu); }
    });
    lot.mailles(M, { decor: S.nom, etape: 0, fin: 100, plan: droit, soleilSeul: true }, S.parent); vitres.mailles(M, { decor: S.nom, etape: 0, fin: 100, plan: droit, ombre: false }, S.parent);
    // le sol
    var carreaux = d.sol === "carrelage", ms = carreaux ? M.matiere("gressatine", "#C4B09A", { cle: "sol-photo" }) : d.sol === "beton" ? M.matiere("beton", "#8F8B84", { cle: "sol-photo" }) : M.matiere("parquet", "#AD8C66", { tourne: true, cle: "sol-photo" }), gs = new T.PlaneGeometry(x1 + e - x0, y1 - y0);
    gs.translate((x0 + x1 + e) / 2, (y0 + y1) / 2, z); gs = A.deplier(gs); if (carreaux) { var u = gs.attributes.uv, p = gs.attributes.position; for (var i = 0; i < u.count; i++) u.setXY(i, p.getX(i) + 0.13, p.getY(i) + 0.06); }
    S.maille(gs, ms, { ombre: false });
    // ce qu'on voit par la fenêtre : la haie et les arbres, un peu flous
    charge("piece").then(function (q) {
      if (!q || !S.vivant()) return; var w = new V3(1, 0.45, -0.06).normalize(), dr = new V3().crossVectors(w, new V3(0, 0, 1)).normalize(), ht = new V3().crossVectors(dr, w), di = 7, L = di * 18 / 17, c = new V3(x1 + 0.1, y1 - 0.67, z + 1.5).addScaledVector(w, di);
      // L'image est loin derrière, mais elle n'est dessinée que dans les ouvertures : on suit le regard à travers la vitre.
      var tx = image(M, q.fenetre, { srgb: false }); tx.wrapS = tx.wrapT = T.MirroredRepeatWrapping;
      var m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: { value: tx }, pl: { value: q.plafond }, c: { value: c }, w: { value: w }, dr: { value: dr }, ht: { value: ht }, L: { value: 2 * L } }, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "varying vec3 p; uniform sampler2D t; uniform float pl, L; uniform vec3 c, w, dr, ht; void main(){ vec3 rd = normalize(p - cameraPosition), q = cameraPosition + rd * dot(c - cameraPosition, w) / max(dot(rd, w), 0.12) - c; vec2 u = vec2(dot(q, dr) / L, dot(q, ht) / (L * 0.625)) + 0.5; u.y = clamp(u.y, 0.01, 0.99);" +
          " vec3 k = pow(texture2D(t, u, 1.0).rgb, vec3(2.2)) * pl * 0.62; gl_FragColor = vec4(mix(k, vec3(1.35, 1.4, 1.35), 0.07), 1.0);" + SORTIE + "}" });
      [jour, porte].forEach(function (f) { var g = new T.PlaneGeometry(f[1] - f[0] + 0.02, f[3] - f[2] + 0.02); g.rotateX(PI / 2); g.rotateZ(PI / 2); g.translate(x1 + e - 0.004, (f[0] + f[1]) / 2, (f[2] + f[3]) / 2); S.maille(g, m, { ombre: false, recoit: false, soleilSeul: true, plans: [droit, dessus] }); });
      Promise.all([chargerImage(q.ombre.image), chargerImage(q.ombre.autre)]).then(function (im) {
        if (!S.vivant()) return; var c1 = [x1, y1 - 1.15, z + 1.5], c2 = [x1, y1 - 3.72, z + 1.1];
        info.pochoir = function () { pochoir(S, PIECE.dir, new V3(x1, y1 - 2.4, z + 1.3), 8, [{ image: im[0], cote: 7.4, p: c1, d: [1.15, -1.55], k: 0.95 }, { image: im[1], cote: 7.5, p: c2, d: [0.1, -1.0], k: 0.85 }], 0.97, [jour, porte].map(function (f) { var a = [x1 + e, f[0] - 0.012, f[2] - 0.012], b = [x1 + e, f[1] + 0.012, f[3] + 0.012]; return [a, [a[0], b[1], a[2]], b, [a[0], a[1], b[2]]]; })); }; if (info.actif) info.pochoir();
      }); M.redessiner();
    });
    // la lumière qui rebondit (rebonds.js) : le jour des deux ouvertures et la tache de soleil éclairent toute la pièce
    var lin = function (h) { var c = new T.Color(h); return [c.r, c.g, c.b]; };
    function ouvre(f) { return { a: [x1, f[0] + 0.1, f[2] + 0.08], u: [0, 1], l: f[1] - f[0] - 0.2, h: f[3] - f[2] - 0.16, n: [-1, 0] }; }
    info.calcul = { pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z: z, H: H, albedo: { sol: carreaux ? [0.44, 0.36, 0.28] : d.sol === "beton" ? [0.40, 0.38, 0.35] : [0.47, 0.35, 0.22], mur: brique ? [0.38, 0.24, 0.18] : lin(TEINTES[d.univers] || "#B7B0A2"), plafond: [0.82, 0.8, 0.77] },
      fenetres: [ouvre(jour), ouvre(porte)], boites: [[b.x0, b.y0, b.z0, b.x1, b.y1, b.z1]], soleil: { d: PIECE.dir.toArray(), E: PIECE.soleil.map(function (v) { return v * 0.55; }) }, ciel: [7.5, 7.6, 7.4], dehors: [3.6, 4.0, 2.6] };
    meubler(S, info);
    return info;
  }
  // Ce qui habille la pièce : miroir, coussin, paillasson, plante dans son pot blanc.
  function meubler(S, info) {
    var M = S.M, s = info.salle, fond = [0, -1, 0, s.y1];
    info.miroir = function (x, mur, z, r) {
      var c = new T.TorusGeometry(r + 0.012, 0.013, 14, 90); c.scale(1, 1, 1.15); c.rotateX(PI / 2); c.translate(x, mur - 0.016, z);
      S.maille(A.deplier(c), M.matiere("pinclair", "#96683B"), { objet: true, plan: fond });
      // la glace montre vraiment la pièce : une photo à 360° prise à sa place, une fois tout en place
      var g = new T.CircleGeometry(r + 0.003, 72); g.rotateX(PI / 2); g.translate(x, mur - 0.014, z);
      var e = info.vue0.oeil, rx = x - e[0], ry = mur - e[1], rz = z - e[2], t = (mur - s.y0) / ry, fx = Math.max(s.x0 + 0.9, Math.min(s.x1 - 0.9, x + rx * t + 0.35)), fz = Math.max(s.z + 1.5, Math.min(s.z + 1.75, z + rz * t)), av = [0, 1, 0, -s.y0], ou = { ombre: false, plan: av };
      charge("piece").then(function (q) {
        if (!q || !S.vivant()) return; var v = new T.PlaneGeometry(1.1, 1.3); v.rotateX(-PI / 2); v.translate(fx, s.y0 + 0.006, fz);
        var ti = image(M, q.fenetre, { srgb: false }); S.maille(v, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: { value: ti }, pl: { value: q.plafond } }, vertexShader: "varying vec2 u; void main(){ u = vec2(0.25 + uv.x * 0.34, 0.9 - uv.y * 0.64); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 u; uniform sampler2D t; uniform float pl; void main(){ gl_FragColor = vec4(mix(pow(texture2D(t, u, 2.0).rgb, vec3(2.2)) * pl * 0.7, vec3(1.5), 0.15), 1.0);" + SORTIE + "}" }), { ombre: false, recoit: false, plan: av });
        [[0, 0.66, 1.24, 0.07], [0, -0.66, 1.24, 0.07], [-0.585, 0, 0.07, 1.39], [0.585, 0, 0.07, 1.39], [0, 0, 0.06, 1.3]].forEach(function (c) { var g = A.pave(c[2], 0.05, c[3], 0.004); g.translate(fx + c[0], s.y0 + 0.025, fz + c[1]); S.maille(A.deplier(g), M.matiere("laque", "#F1EFEA"), ou); });
      });
      var cible = new T.WebGLCubeRenderTarget(512, { type: T.HalfFloatType, generateMipmaps: false }), cc = new T.CubeCamera(0.05, 60, cible); cc.position.set(x, mur - 0.05, z);
      var m = S.maille(g, new T.MeshBasicMaterial({ color: new T.Color(0.9, 0.915, 0.91), envMap: cible.texture }), { ombre: false, objet: true, plan: fond });
      info.glace = function () { if (!S.vivant()) return; var vu = m.visible, n = M.rendu.toneMapping; m.visible = false; M.rendu.toneMapping = T.NoToneMapping; cc.update(M.rendu, M.scene); M.rendu.toneMapping = n; m.visible = vu; };
      info.cible = cible;
    };
    info.coussin = function (x, y, z, w, couleur, rot) {
      charge("piece").then(function (q) {
        if (!q || !S.vivant()) return; var c = q.coussin, no = signes(c.no), N = new Int8Array(c.n * 4), g = new T.BufferGeometry(); for (var i = 0; i < c.n; i++) { N[i * 4] = no[i * 3]; N[i * 4 + 1] = no[i * 3 + 1]; N[i * 4 + 2] = no[i * 3 + 2]; }
        g.setAttribute("position", new T.BufferAttribute(etendus(c.p, c.n, 3, c.lo, c.e), 3)); g.setAttribute("normal", new T.BufferAttribute(N, 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(oct(c.t).buffer), 1));
        var P = g.attributes.position, uv = new Float32Array(c.n * 2); for (i = 0; i < c.n; i++) { uv[i * 2] = P.getX(i); uv[i * 2 + 1] = P.getY(i); } g.setAttribute("uv", new T.BufferAttribute(uv, 2));
        g.rotateZ(rot || 0); g.translate(x, y, z + 0.0005); S.maille(g, M.matiere("toile", "#869A80"), { objet: true, etape: 99 }); M.redessiner();
      });
    };
    info.paillasson = function (x, y, z) { var g = A.deplier(A.pave(1.25, 0.72, 0.012, 0.005)); g.rotateZ(-0.02); g.translate(x, y, z + 0.0065); S.maille(g, M.matiere("paillasson", null), { objet: true }); };
    info.garnir = function (P, s, b, univers) {
      if (univers === "atelier") return; var x = s.x1 - 0.48, y = s.y1 - 0.43, z = s.z, dr = { plan: fond };
      if (x - 0.25 < b.x1 && b.z0 - z < 1.2) return;   // le meuble va jusque-là : pas de place pour elle
      var pr = [[0, 0], [0.135, 0], [0.140, 0.004], [0.150, 0.05], [0.196, 0.36], [0.200, 0.372], [0.212, 0.376], [0.217, 0.388], [0.219, 0.432], [0.214, 0.444], [0.204, 0.446], [0.197, 0.440], [0.194, 0.425], [0.186, 0.38]].map(function (p) { return new T.Vector2(p[0], p[1]); });
      var g = new T.LatheGeometry(pr, 64); g.rotateX(PI / 2); g.translate(x, y, z); S.maille(A.deplier(g), M.matiere("ceramique", "#ECE8E0"), { objet: true });
      var t = new T.CircleGeometry(0.195, 40), p = t.attributes.position; for (var i = 1; i < p.count; i++) p.setZ(i, 0.006 * Math.sin(i * 2.3)); t.translate(x, y, z + 0.41); S.maille(A.deplier(t), M.matiere("enduit", "#3A2D22"), { ombre: false, objet: true });
      S.plante("plante", 0, x, y, z, 1, { objet: true });
    };
  }

  // ------------------------------------------------------------ l'œil
  // La vue de photographe de chaque décor : l'œil bas, un champ large, l'horizon ou le plafond dans l'image. Le projet
  // tient à sa place dans le cadre, quelles que soient ses cotes.
  var VUES = { jardin: { az: 0.999 + PI, el: 0.243, fv: 1.032, large: 0.76, haut: 0.46, milieu: -0.2, dmin: 5.2 }, piece: { az: 0.936 + PI, el: 0.245, fv: 1.0, large: 0.30, haut: 0.43, milieu: -0.07, dmin: 4.9 } };
  D.cadre = function (info, aspect, sansMur) {
    var V = VUES[info.nom], petit = info.univers && info.univers !== "entree" && info.nom === "piece", LX = (petit ? 0.39 : V.large) + (info.nom === "piece" ? Math.min(0.24, Math.max(0, info.boite.x1 - info.boite.x0 - 1.4) * 0.17) : 0), LY = petit ? 0.45 : V.haut, b = info.boite, fv = aspect > 1 ? V.fv * 0.8 : V.fv, el = V.el, cx = info.centre[0], cy = info.centre[1], tv = Math.tan(fv / 2), th = tv * aspect, sol = info.salle ? info.salle.z : 0, r;
    for (var d = V.dmin; d < 60; d *= 1.02) {
      for (var zt = b.z0, tour = 0; tour < 14; tour++) {
        r = mesure(d, zt); zt += (V.milieu - r.cy) * -tv * d * 0.9;
      }
      if (info.salle) { var H = info.salle.H, zo = zt + d * Math.sin(el) - sol; if (zo > H - 0.42) { el = Math.max(0.04, Math.asin(Math.max(0.04, Math.min(0.9, (H - 0.42 - (zt - sol)) / d)))); r = mesure(d, zt); } }
      if (r.lx <= LX && r.ly <= LY) break;
    }
    function mesure(d, zt) {
      var ca = Math.cos(V.az), sa = Math.sin(V.az), ce = Math.cos(el), se = Math.sin(el), o = [cx + d * ce * ca, cy + d * ce * sa, zt + d * se], X0 = 9, X1 = -9, Y0 = 9, Y1 = -9;
      for (var i = 0; i < 8; i++) {
        var p = [(i & 1 ? b.x1 : b.x0) - o[0], (i & 2 ? b.y1 : b.y0) - o[1], (i & 4 ? b.z1 : b.z0) - o[2]], f = -(p[0] * ce * ca + p[1] * ce * sa + p[2] * se), x = (-p[0] * sa + p[1] * ca) / Math.max(0.1, f) / th, y = (-p[0] * se * ca - p[1] * se * sa + p[2] * ce) / Math.max(0.1, f) / tv;
        X0 = Math.min(X0, x); X1 = Math.max(X1, x); Y0 = Math.min(Y0, y); Y1 = Math.max(Y1, y);
      }
      return { cy: (Y0 + Y1) / 2, ly: (Y1 - Y0) / 2, lx: Math.max(-X0, X1), o: o };
    }
    return { az: V.az, el: el, d: d, cible: [cx, cy, zt], fv: fv, oeil: r.o, aspect: aspect };
  };
  // part : la photo ne garde que cette part de la hauteur de l'écran, au milieu (couverture du projet).
  D.vue = function (M, toile, info, part) {
    var v = D.cadre(info, (toile.clientWidth || 360) / (toile.clientHeight || 640) / (part || 1));
    if (part) v.fv = 2 * Math.atan(Math.tan(v.fv / 2) / part); else if (info.nom === "jardin") D.branche(info.scene, info, v);
    return v;
  };

  // ------------------------------------------------------------ la lumière d'un décor
  D.eclairer = function (M, toile, info, b) {
    var Q = info.nom === "jardin" ? JARDIN : PIECE; toile.style.background = ""; info.actif = true;
    U.dir.value.copy(Q.dir); U.soleil.value.fromArray(Q.soleil); U.ciel.value.fromArray(Q.ciel); U.bas.value.fromArray(Q.bas);
    if (info.pochoir) info.pochoir(); else M.pochoir(null);
    if (info.nom === "jardin") {   // les ombres couvrent le projet et l'endroit où son ombre tombe
      var h = b.max.z / Math.tan(rad(37)), m = info.maison ? 3.4 : 0, z = [[b.min.x - 1.3 - h * 0.66 - m * 0.4, b.min.y - 0.9, -0.03], [b.max.x + 0.5 + m, b.max.y + 0.6 + h * 0.78, Math.max(b.max.z, m ? 3.2 : 1.4) + 0.1]];
      M.precalcul(null); M.lumiere({ soleil: Q.dir.toArray(), zone: z, soleilI: 8.5, soleilC: [1, 0.86, 0.66], cielI: 1.15, cielC: [0.52, 0.74, 1.15], env: 0.22, rebond: 0.3, sol: [0.10, 0.16, 0.04], expo: Q.expo, soleilAngle: 0.009, ton: "photo", etalon: false, fenetreI: 0, rebonds: [] });
    } else {
      var s = info.salle, ok = M.precalcul(JSON.parse(JSON.stringify(info.calcul)));
      M.lumiere({ soleil: Q.dir.toArray(), zone: [[s.x0 - 0.15, s.y0 - 0.15, s.z - 0.03], [s.x1 + 0.3, s.y1 + 0.15, s.z + s.H + 0.14]], soleilI: 27, soleilC: [1, 0.87, 0.68], cielI: ok ? 0.55 : 1.9, cielC: [1, 0.97, 0.92], env: ok ? 0.05 : 0.5, rebond: ok ? 0.05 : 0.6, rebondsK: Math.max(1, Math.min(2.1, Math.sqrt((s.x1 - s.x0) * (s.y1 - s.y0) / 38))), reflets: 1, metaux: 1, sol: [0.5, 0.42, 0.33], expo: Q.expo + 100, soleilAngle: 0.014, ton: "photo", etalon: false, fenetreI: 0, rebonds: [] });
      if (info.glace) M.charge(function () { if (info.actif) { info.glace(); M.redessiner(); } }, 9000);
    }
  };
  // La finition d'une pièce du projet dans son décor : p = { q, mailles, boite, pivot } (studio3d.js). On change u.base,
  // que « colorer » lit ; une forme en plus (tôle ondulée, toile du grillage) se range dans p.parure.
  function monde(m, p, ax) {   // un dépliage à l'échelle du monde : joints verticaux, continus d'un panneau à l'autre
    var g = m.geometry; if (!m.userData.fil) m.userData.fil = g.attributes.uv; var P = g.attributes.position, N = g.attributes.normal, o = p.pivot.position, uv = new Float32Array(P.count * 2);
    for (var i = 0; i < P.count; i++) { uv[i * 2] = Math.abs(N.getX(i)) > 0.6 ? P.getY(i) + o.y : P.getX(i) + o.x; uv[i * 2 + 1] = P.getZ(i) + o.z; }
    g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  }
  function parure(M, p, g, mat) { var m = M.maille(g, mat, { etape: 0, fin: 100, piece: p.mailles[0].userData.piece }); m.userData.brut = m.userData.base = mat; p.pivot.add(m); p.mailles.push(m); (p.parure = p.parure || []).push(m); return m; }
  function toileGrille(M) {   // la maille du grillage, fil sombre ; de loin elle devient un voile sombre, comme sur une photo
    if (M.toileGrille) return M.toileGrille; var n = 256, k = 4, c = document.createElement("canvas"); c.width = c.height = n; var x = c.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, n, n); x.fillStyle = "#fff"; for (var i = 0; i < k; i++) { x.fillRect(i * n / k, 0, 9, n); x.fillRect(0, i * n / k, n, 9); }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / 0.15, 1 / 0.15); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    return (M.toileGrille = new T.MeshStandardMaterial({ color: new T.Color(0.022, 0.024, 0.022), roughness: 0.5, metalness: 0.2, alphaMap: t, transparent: true, depthWrite: false, side: T.DoubleSide, envMapIntensity: 0.4 }));
  }
  D.parer = function (M, info, p) {
    var mat = p.q.mat || "", nom = p.q.nom || "", b = p.boite, dehors = info.nom === "jardin", o = p.pivot.position;
    function tous(m) { p.mailles.forEach(function (x) { x.userData.base = m; }); }
    if (/^(sap|pl22|pin18|lit38)/.test(mat)) tous(M.matiere("pinclair", dehors ? "#CFA873" : ["#C69A62", "#CCA26C", "#C0935A"][(p.q.repere || p.q.etape || 0) % 3 || 0]));
    else if (/^(cl4|ch63|bast|pot1)/.test(mat)) tous(M.matiere("pintraite", ["#A9835A", "#B08A60", "#A07A52", "#AC8458"][Math.abs(Math.round((b.min.x * 7 + b.min.y * 13 + b.min.z * 5) * 10)) % 4]));
    else if (mat === "osb12" && info.univers === "enclos" && !/nid|Toit/.test(nom)) { p.mailles.forEach(function (x) { monde(x, p); }); tous(M.matiere("planches", "#DDA62B")); }
    else if (mat === "ondu") {
      var s = b.getSize(new V3()), nx = Math.round(s.x / 0.095 * 12), ny = 8, V = [], U = [], I = [], P = p.mailles[0].geometry.attributes.position, hau = [[], []];
      for (var i = 0; i < P.count; i++) { var y = P.getY(i) + o.y; if (y < b.min.y + 0.02) hau[0].push(P.getZ(i) + o.z); else if (y > b.max.y - 0.02) hau[1].push(P.getZ(i) + o.z); }
      if (!hau[0].length || !hau[1].length) return;
      var z0 = Math.max.apply(null, hau[0]), z1 = Math.max.apply(null, hau[1]);
      for (var j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) { var xx = b.min.x + s.x * i / nx, t = j / ny; V.push(xx - o.x, b.min.y + s.y * t - o.y, z0 + (z1 - z0) * t - 0.004 + 0.0065 * Math.sin(xx * 2 * PI / 0.095) - o.z); U.push(xx, s.y * t); }
      for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var k = j * (nx + 1) + i; I.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); }
      var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(V, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
      var r = M.matiere("enduit", info.univers === "enclos" ? "#6E2A20" : "#5C3226", { cle: "tole" }); r.side = T.DoubleSide; p.mailles.forEach(function (x) { x.userData.cache = true; x.castShadow = false; }); parure(M, p, g, r);
    } else if (p.q.grille) {
      tous(M.matiere("metalpeint", "#2C2E2D")); var d = b.getSize(new V3()), e = Math.min(d.x, d.y, d.z), c = b.getCenter(new V3()), f;
      if (e === d.x) { f = new T.PlaneGeometry(d.y, d.z); f.rotateX(PI / 2); f.rotateZ(PI / 2); } else if (e === d.y) { f = new T.PlaneGeometry(d.x, d.z); f.rotateX(PI / 2); } else f = new T.PlaneGeometry(d.x, d.y);
      f.translate(c.x - o.x, c.y - o.y, c.z - o.z); f = A.deplier(f); p.mailles.forEach(function (x) { x.userData.cache = true; }); parure(M, p, f, toileGrille(M)).castShadow = false;
    }
  };
  // Retour à l'atelier : la lumière de studio reprend la main.
  D.quitter = function (M, info) { if (info) info.actif = false; M.pochoir(null); M.precalcul(null); M.lumiere({ ton: "neutre", etalon: true, fenetreI: 0.6, rebondsK: 1, metaux: 0 }); };

  // ------------------------------------------------------------ tout poser
  function boite(m) { return { x0: m[0][0], y0: m[0][1], z0: m[0][2], x1: m[1][0], y1: m[1][1], z1: m[1][2] }; }
  D.poser = function (M, modele, parent, nom) {
    var d = (modele.decors || []).filter(function (q) { return q.nom === nom; })[0]; if (!d) return null;
    var S = new Scene(M, parent, nom), b = boite(d.meuble), info;
    info = nom === "jardin" ? jardin(S, d, b) : piece(S, d, b); info.scene = S; info.univers = d.univers;
    info.cadre = A.Univers.poser(M, modele, parent, nom, { scene: S, info: info, boite: b });
    if (nom === "jardin") ombresJardin(S, info);
    return info;
  };
  // Ce que la coquille de l'atelier (atelier.js) garde quand ce décor-ci la remplace : l'allée pavée du car-port, et c'est tout.
  D.options = function (modele, nom) {
    return { nue: true, garder: function (g) { return g.decor === nom && !!g.fond && nom === "jardin" && (modele.matieres[g.matiere][5] === 8); } };
  };
  D.Scene = Scene; D.feuillage = feuillage; D.branchage = branchage; D.charge = charge; D.image = image; D.etendus = etendus; D.signes = signes; D.oct = oct;
  A.Decor = D;
})(window.Aplomb3D);
