// La photo de l'icône reportée sur le modèle 3D (fiches biblio/photo/<id>.js, fabriquées par 3d/calage/).
//
// Une fiche contient la prise de vue de l'icône (angle, distance, focale), les petits réglages de forme qui posent le
// modèle exactement sur elle, et l'image elle-même. Les surfaces que l'appareil photo voyait reçoivent la photo ; les
// autres (dos, dessous) gardent les matières de biblio.js, à la teinte mesurée sur la photo.
// Le modèle d'origine (biblio/<id>.js) n'est pas touché : les schémas qui l'emploient ne changent pas.
"use strict";
var BiblioPhoto = (function () {
  var A = window.Aplomb3D, T = window.THREE;
  function lire(id) { return A.charger("../biblio/photo/" + id); }

  // Studio photo : fond clair et neutre, grands panneaux blancs et bandes sombres. Les métaux y prennent leurs
  // dégradés d'acier (sol blanc et ligne d'horizon sombre pour les faces verticales) au lieu du bleu du ciel des vues de la maison.
  function studio(V) {
    var s = new T.Scene(), pm = new T.PMREMGenerator(V.rendu);
    var fond = new T.Mesh(new T.SphereGeometry(40, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false,
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec3 d; void main(){ vec3 n = normalize(d); float z = n.z; float v = z > 0.0 ? mix(1.15, 0.75, z) : mix(1.0, 1.4, smoothstep(0.1, 0.75, -z)) * (1.0 + 0.30 * sin(atan(n.y, n.x) * 4.0 + n.z * 5.0)); v *= 1.0 - 0.62 * smoothstep(0.13, 0.03, abs(z + 0.02)); gl_FragColor = vec4(vec3(v, v * 0.995, v * 0.985), 1.0); }" }));
    s.add(fond);
    function panneau(x, y, z, l, h, v) {
      var m = new T.Mesh(new T.PlaneGeometry(l, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v * 0.98), side: T.DoubleSide }));
      m.position.set(x, y, z); m.up.set(0, 0, 1); m.lookAt(0, 0, 0); s.add(m);
    }
    // La vue part du côté (-, -) : un dessus plat reflète le côté (+, +), qui doit rester clair et dégradé.
    panneau(-14, 6, 24, 18, 14, 4); panneau(-24, -14, 10, 10, 16, 3);
    panneau(30, -4, 7, 9, 14, 0.15); panneau(-6, 30, 7, 9, 14, 0.2); panneau(-2, -30, 6, 6, 14, 0.25);
    // bandes verticales claires et moins claires : le dégradé d'une lame en acier brossé
    [[0.42, 0.9], [0.62, 2.5], [0.80, 1.3], [0.98, 2.7], [1.18, 0.8]].forEach(function (b) {
      panneau(24 * Math.cos(b[0]), 24 * Math.sin(b[0]), 20, 4.6, 34, b[1]);
    });
    V.scene.environment = pm.fromScene(s, 0.03).texture; V.redessiner();
  }

  // Le moteur est réglé pour une pièce de maison : à quelques centimètres, l'ombre se déchire et le cadrage reste loin.
  // Chaque objet est donc montré à la même taille (1,2 m de long) ; rien ne change à l'oeil, sauf que tout est net.
  function normer(o) {
    o.updateMatrixWorld(true);
    var b = new T.Box3().setFromObject(o), t = b.getSize(new T.Vector3()), ech = 1.2 / Math.max(t.x, t.y, t.z, 1e-4);
    o.scale.multiplyScalar(ech); o.updateMatrixWorld(true); Biblio.echelle.value = 1 / ech; Biblio.studio.value = 0.9;
    b.setFromObject(o); var c = b.getCenter(new T.Vector3());
    o.position.x -= c.x; o.position.y -= c.y; o.position.z -= b.min.z; o.updateMatrixWorld(true);
    return ech;
  }
  function lumiere(V, bb) {
    var t = bb.getSize(new T.Vector3());
    V.lumiere({ soleil: [-0.4, -0.55, 2.1], soleilI: 1.7, soleilC: [1.0, 0.98, 0.95], soleilAngle: 0.14, flou: [5, 14], cielI: 0.9, env: 0.72, rebond: 0.2,
                sol: [0.85, 0.85, 0.84], zone: bb.clone().expandByScalar(Math.max(t.x, t.y, t.z)) });
    studio(V);
  }
  function mailles(o) { var l = []; o.traverse(function (m) { if (m.isMesh) l.push(m); }); return l; }
  function repere(c) {
    var ca = Math.cos(c[0]), sa = Math.sin(c[0]), ce = Math.cos(c[1]), se = Math.sin(c[1]), v = [ce * ca, ce * sa, se];
    return { v: v, dr: [-sa, ca, 0], ht: [-se * ca, -se * sa, ce], f: 0.5 / Math.tan(c[6] / 2), oeil: [c[3] + c[2] * v[0], c[4] + c[2] * v[1], c[5] + c[2] * v[2]] };
  }
  // Évaser, allonger, bomber : un polynôme de degré 3 dans le repère de l'objet (a : axes 9, milieu 3, demi-taille, 3 x 20 coefficients).
  var EXP = []; for (var t = 0; t < 4; t++) for (var i = t; i >= 0; i--) for (var j = t - i; j >= 0; j--) EXP.push([i, j, t - i - j]);
  function plier(a, p) {
    var x = p.x - a[9], y = p.y - a[10], z = p.z - a[11], s = a[12], q = [], c, m, d = [0, 0, 0];
    for (c = 0; c < 3; c++) { var v = (x * a[c] + y * a[3 + c] + z * a[6 + c]) / s; q.push([1, v, v * v, v * v * v]); }
    for (m = 0; m < 20; m++) { var b = q[0][EXP[m][0]] * q[1][EXP[m][1]] * q[2][EXP[m][2]]; for (c = 0; c < 3; c++) d[c] += b * a[13 + 20 * c + m]; }
    p.x += s * (a[0] * d[0] + a[1] * d[1] + a[2] * d[2]); p.y += s * (a[3] * d[0] + a[4] * d[1] + a[5] * d[2]); p.z += s * (a[6] * d[0] + a[7] * d[1] + a[8] * d[2]);
  }
  // Fiche « libre » : la forme calée sur la photo ne sert qu'à l'ouverture ; dès qu'on tourne, l'objet reprend sa vraie forme (attribut phP : la
  // forme calée, où se lit la photo ; position : la vraie). Fiche « mir » : le dos d'un objet symétrique reprend la photo de sa face (attribut phS).
  // Pose les sommets comme sur la photo : forme et place de chaque objet, puis glissement doux dans le plan de l'image.
  // vrai : l'objet garde partout sa forme et sa place d'origine (objet posé dans un schéma) ; la forme calée ne sert qu'à lire la photo.
  function epouser(o, F, vrai) {
    var L = mailles(o), total = L.reduce(function (s, m) { return s + m.geometry.attributes.position.count; }, 0);
    if (total !== F.n) { if (window.console) console.warn("Photo ignorée : le modèle a changé, relancer 3d/calage"); return false; }
    var r = repere(F.cam), c = F.cam, G = F.grille, n = G.n, oc = A.octets(G.v), g = new Int16Array(oc.buffer, oc.byteOffset, n * n * 2), pas = (n - 1) / (1 + 2 * G.marge);
    var M = F.objets.m.map(function (a) { return new T.Matrix4().set(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], 0, 0, 0, 1); });
    var MB = F.libre && new T.Matrix4().set(F.base[0], F.base[1], F.base[2], F.base[3], F.base[4], F.base[5], F.base[6], F.base[7], F.base[8], F.base[9], F.base[10], F.base[11], 0, 0, 0, 1), MBn = F.libre && new T.Matrix3().getNormalMatrix(MB);
    var Mn = M.map(function (m) { return new T.Matrix3().getNormalMatrix(m); }), rle = F.objets.rle, pl = F.plats || [], ip = 0, rp = pl.length ? pl[0] : 1e9, ir = 0, reste = rle[0], p = new T.Vector3(), q = new T.Vector3(), h = Math.hypot(r.v[0], r.v[1]), vh = [r.v[0] / h, r.v[1] / h], cale = [], bornes = [];
    L.forEach(function (m) {
      var a = m.geometry, P = a.attributes.position, N = a.attributes.normal, k = P.count, np = new Float32Array(k * 3), nr = F.libre && new Float32Array(k * 3), nj = F.mir && new Uint16Array(k), ote = null, nn = N && new Float32Array(k * 3);
      var W = m.matrixWorld, Wi = W.clone().invert(), W3 = new T.Matrix3().getNormalMatrix(W), Wt = new T.Matrix3().setFromMatrix4(W).transpose();
      for (var i = 0; i < k; i++) {
        while (!reste) { ir += 2; reste = rle[ir]; } reste--; var j = rle[ir + 1];
        while (!rp) { ip++; rp = ip < pl.length ? pl[ip] : 1e9; } rp--; if (ip % 2) { if (!ote) ote = new Uint8Array(k); ote[i] = 1; }   // inscription en relief : la photo la porte
        p.fromBufferAttribute(P, i).applyMatrix4(W); if (nr) { q.copy(p).applyMatrix4(MB).applyMatrix4(Wi); nr[i * 3] = q.x; nr[i * 3 + 1] = q.y; nr[i * 3 + 2] = q.z; } if (F.plis && F.plis[j]) plier(F.plis[j], p); p.applyMatrix4(M[j]);
        var x = p.x - c[3], y = p.y - c[4], z = p.z - c[5], w = c[2] - (x * r.v[0] + y * r.v[1] + z * r.v[2]);
        var u = ((0.5 + r.f * (x * r.dr[0] + y * r.dr[1]) / w) + G.marge) * pas, v = ((0.5 - r.f * (x * r.ht[0] + y * r.ht[1] + z * r.ht[2]) / w) + G.marge) * pas;
        u = Math.min(Math.max(u, 0), n - 1.001); v = Math.min(Math.max(v, 0), n - 1.001);
        var iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv, e = (iv * n + iu) * 2, d = [0, 0];
        for (var s = 0; s < 2; s++) d[s] = ((g[e + s] * (1 - fu) + g[e + 2 + s] * fu) * (1 - fv) + (g[e + 2 * n + s] * (1 - fu) + g[e + 2 * n + 2 + s] * fu) * fv) * G.k * w / r.f;
        p.x += r.dr[0] * d[0] - r.ht[0] * d[1]; p.y += r.dr[1] * d[0] - r.ht[1] * d[1]; p.z -= r.ht[2] * d[1];
        if (nj) { nj[i] = j; var s0 = p.x * vh[0] + p.y * vh[1], bo = bornes[j] || (bornes[j] = [1e9, -1e9]); if (s0 < bo[0]) bo[0] = s0; if (s0 > bo[1]) bo[1] = s0; }
        p.applyMatrix4(Wi); np[i * 3] = p.x; np[i * 3 + 1] = p.y; np[i * 3 + 2] = p.z;
        if (nn) { q.fromBufferAttribute(N, i).applyMatrix3(W3).applyMatrix3(MBn || Mn[j]).applyMatrix3(Wt).normalize(); nn[i * 3] = q.x; nn[i * 3 + 1] = q.y; nn[i * 3 + 2] = q.z; }
      }
      var b = new T.BufferGeometry(); for (var nom in a.attributes) b.setAttribute(nom, a.attributes[nom]);
      if (ote && a.index) { var gi = []; for (var f = 0; f < a.index.count; f += 3) if (!ote[a.index.getX(f)]) gi.push(a.index.getX(f), a.index.getX(f + 1), a.index.getX(f + 2)); b.setIndex(gi); } else b.setIndex(a.index);
      b.setAttribute("position", vrai ? P : new T.BufferAttribute(nr || np, 3)); b.setAttribute("phP", new T.BufferAttribute(np, 3)); if (nj) cale.push([b, np, nj, W, Wi]); if (nn && !vrai) b.setAttribute("normal", new T.BufferAttribute(nn, 3));
      m.geometry = b;
    });
    cale.forEach(function (l) {   // chaque sommet et son symétrique, de l'autre côté du milieu de son objet
      var ns = new Float32Array(l[1].length);
      for (var i = 0; i < l[2].length; i++) {
        var j = l[2][i]; p.set(l[1][i * 3], l[1][i * 3 + 1], l[1][i * 3 + 2]).applyMatrix4(l[3]);
        if (F.mir.o && F.mir.o.indexOf(j) < 0) p.set(0, 0, 1e4); else { var e = bornes[j][0] + bornes[j][1] - 2 * (p.x * vh[0] + p.y * vh[1]); p.x += e * vh[0]; p.y += e * vh[1]; }
        p.applyMatrix4(l[4]); ns[i * 3] = p.x; ns[i * 3 + 1] = p.y; ns[i * 3 + 2] = p.z;
      }
      l[0].setAttribute("phS", new T.BufferAttribute(ns, 3));
    });
    return true;
  }

  // ---------------------------------------------------------------- la photo dans les matières
  var DEB = "#ifdef PH_LIBRE\n#define PH_MI mix(1.0, 0.8, metalnessFactor)\n#define PH_FACE(x) max(x, 0.0)\n#else\n#define PH_FACE(x) abs(x)\n#define PH_MI mix(0.85, 0.6, metalnessFactor)\n#endif\nuniform mat4 phI; uniform mat4 phM; uniform vec3 phO; uniform vec3 phV; uniform sampler2D phT; uniform sampler2D phZ; uniform vec3 phG; uniform float phN; uniform float phR; varying vec3 vPhP;\n#ifdef PH_MIR\nvarying vec3 vPhS; uniform sampler2D phT2; uniform vec2 phVh; uniform float phTo;\n#endif\n" +
    // inverse de la courbe d'image du moteur (NeutralToneMapping) : la photo doit ressortir telle quelle
    "vec3 phInv(vec3 c) { float np = max(c.r, max(c.g, c.b)); if (np >= 0.76) { np = min(np, 0.93); float p = 0.0576 / (1.0 - np) - 0.24 + 0.76, g = 1.0 - 1.0 / (0.15 * (p - np) + 1.0); c = max((min(c, vec3(np)) - np * g) / (1.0 - g), 0.0) * p / np; }\n" +
    " float m = min(c.r, min(c.g, c.b)); return c + (m < 0.04 ? 0.4 * sqrt(max(m, 0.0)) - m : 0.04); }\n" +
    // ph1 : vu par l'appareil ou non ; ph2 : la même chose adoucie, pour que la limite de la photo ne se lise pas en tournant
    // la surface est prolongée selon sa pente (g) jusqu'au point lu : un relief d'un millimètre (lettres d'une étiquette) cache bien ce qu'il a derrière lui
    "float phE(vec2 u, vec2 d, float z, vec2 g) { vec2 c = (floor((u + d) * phN) + 0.5) / phN; return z + dot(g, c - u) - texture2D(phZ, c).r; }\n" +
    "float ph1(vec2 u, float z, float b, vec2 g) { float t = 1.0 / phN, e = phE(u, vec2(0.0), z, g); e = min(e, min(min(phE(u, vec2(t, 0.0), z, g), phE(u, vec2(-t, 0.0), z, g)), min(phE(u, vec2(0.0, t), z, g), phE(u, vec2(0.0, -t), z, g)))); return 1.0 - smoothstep(b, b * 2.0, e); }\n" +
    "float ph2(vec2 u, float z, float b, vec2 g) { float s = 0.0; for (int i = 0; i < 16; i++) { float r = 22.0 * sqrt((float(i) + 0.5) / 16.0) / phN, a = float(i) * 2.39996; s += step(phE(u, r * vec2(cos(a), sin(a)), z, g), b * 3.0 + 0.012); } return smoothstep(0.35, 1.0, s / 16.0); }\n";
  var FIN = "{ mat3 phIr = mat3(normalize(phI[0].xyz), normalize(phI[1].xyz), normalize(phI[2].xyz)); vec3 phW = (phI * vec4(vRbPos, 1.0)).xyz;\n vec4 ph = phM * vec4(vPhP, 1.0); vec2 pu = ph.xy / ph.w * 0.5 + 0.5; vec3 pv = normalize(phO - phW), pw = normalize((phI * vec4(cameraPosition, 1.0)).xyz - phW);\n" +
    " float al = smoothstep(0.90, 0.985, dot(pv, pw)), fa = PH_FACE(dot(normal, normalize((viewMatrix * vec4(pv * phIr, 0.0)).xyz)));\n" +
    " vec2 ax = dFdx(pu), ay = dFdy(pu); float zx = dFdx(ph.w), zy = dFdy(ph.w), de = ax.x * ay.y - ax.y * ay.x; vec2 pg = abs(de) > 1e-12 ? vec2(zx * ay.y - zy * ax.y, zy * ax.x - zx * ay.x) / de : vec2(0.0); pg *= min(1.0, 12.0 / max(length(pg), 1e-6));\n" +
    " float pb = phR + 0.25 * length(pg) / phN, vu = (pu.x > 0.0 && pu.x < 1.0 && pu.y > 0.0 && pu.y < 1.0) ? ph1(pu, ph.w, pb, pg) : 0.0; if (vu > 0.0 && al < 1.0) vu *= mix(ph2(pu, ph.w, pb, pg), 1.0, al);\n float k = vu * max(smoothstep(0.10, 0.38, fa), al);\n" +
    " vec4 pt = texture2D(phT, pu); vec3 pc = phInv(pt.rgb);\n";
  // dos d'un objet symétrique : la photo de sa face, lue au point symétrique (seulement s'il y a bien une surface tournée vers l'appareil à cet endroit)
  var DOS = "\n#ifdef PH_MIR\n { vec4 qh = phM * vec4(vPhS, 1.0); vec2 qu = qh.xy / qh.w * 0.5 + 0.5; vec3 nw = normalize(phIr * (vec4(normal, 0.0) * viewMatrix).xyz); nw.xy -= 2.0 * dot(nw.xy, phVh) * phVh; float qk = (qu.x > 0.0 && qu.x < 1.0 && qu.y > 0.0 && qu.y < 1.0) ? smoothstep(0.08, 0.35, dot(nw, normalize(phO - vPhS))) * (1.0 - smoothstep(phTo, phTo * 1.6, abs(qh.w - texture2D(phZ, qu).r))) : 0.0; gl_FragColor.rgb = mix(gl_FragColor.rgb, phInv(texture2D(phT2, qu).rgb), qk); }\n#endif\n";
  // côtés que la photo ne montre pas : jamais plus sombres qu'un demi-jour, comme sous un éclairage de studio (les métaux gardent leurs reflets)
  var OPAQUE = FIN + " vec3 pf = gl_FragColor.rgb * phG;\n#ifdef STANDARD\n const vec3 PL = vec3(0.2126, 0.7152, 0.0722); float pl = max(dot(pf, PL), 0.0005), tl = dot(phG, PL), pr = pl / max(dot(diffuseColor.rgb * phG, PL) / min(tl, 1.0), 0.0005), pm = PH_MI; pf *= pr < pm ? (pm - (pm - pr) * 0.3) / max(pr, 0.02) : 1.0;\n#endif\n gl_FragColor.rgb = pf;" + DOS + " gl_FragColor.rgb = mix(gl_FragColor.rgb, pc, k); }", VERRE = FIN + " float fr = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 3.0); gl_FragColor.rgb *= 1.0 - 0.6 * fr; gl_FragColor.a = max(gl_FragColor.a, 0.6 * fr);\n gl_FragColor.rgb = mix(gl_FragColor.rgb * phG, pc, k); gl_FragColor.a = mix(gl_FragColor.a * (1.0 - 0.9 * al), pt.a, k); }";

  function profondeur(V, L, cam, taille) {   // distance de chaque point de l'image à l'appareil photo
    var gl = V.rendu.getContext(), pleine = !!gl.getExtension("EXT_color_buffer_float");
    var c = new T.WebGLRenderTarget(taille, taille, { type: pleine ? T.FloatType : T.HalfFloatType, magFilter: T.NearestFilter, minFilter: T.NearestFilter });
    var s = new T.Scene(), mz = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: "varying float z; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); z = gl_Position.w; }", fragmentShader: "varying float z; void main(){ gl_FragColor = vec4(z, 0.0, 0.0, 1.0); }", toneMapped: false });
    L.forEach(function (m) { var g = new T.BufferGeometry(); g.setAttribute("position", m.geometry.attributes.phP); g.setIndex(m.geometry.index); var x = new T.Mesh(g, mz); x.matrixAutoUpdate = false; x.matrix.copy(m.matrixWorld); x.frustumCulled = false; s.add(x); });
    var R = V.rendu, cc = R.getClearColor(new T.Color()).clone(), ca = R.getClearAlpha(), cp = R.clippingPlanes; R.clippingPlanes = [];
    R.setRenderTarget(c); R.setClearColor(new T.Color(1000, 1000, 1000), 1); R.clear(); R.render(s, cam); R.setRenderTarget(null); R.setClearColor(cc, ca); R.clippingPlanes = cp;
    return c.texture;
  }
  // scene : { value: Matrix4 } du monde vers le repère de la photo, pour un objet posé dans un schéma (3d/schema.html) ; à remplir quand il est à sa place.
  function brancher(V, o, F, scene) {
    var phI = scene || { value: new T.Matrix4() };
    o.updateMatrixWorld(true);
    var r = repere(F.cam), cam = new T.PerspectiveCamera(F.cam[6] * 180 / Math.PI, 1, F.cam[2] / 50, F.cam[2] * 4 + 20), L = mailles(o), TAILLE = 1024;
    cam.up.set(0, 0, 1); cam.position.fromArray(r.oeil); cam.lookAt(F.cam[3], F.cam[4], F.cam[5]); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    var clair = L.filter(function (m) { return !m.material.transparent; }), z1 = profondeur(V, clair, cam, TAILLE), z2 = clair.length < L.length ? profondeur(V, L, cam, TAILLE) : z1;
    var M = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), t = new T.Texture(); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = false;
    var h = Math.hypot(r.v[0], r.v[1]), t2 = t, bb = new T.Box3().setFromObject(o).getCenter(new T.Vector3());
    if (F.mir && F.mir.img) { var i2 = new Image(); t2 = new T.Texture(); t2.colorSpace = T.SRGBColorSpace; t2.anisotropy = 4; i2.onload = function () { t2.image = i2; t2.needsUpdate = true; V.redessiner(); }; i2.src = F.mir.img; }
    var SOM = "#include <common>\nattribute vec3 phP; varying vec3 vPhP; uniform mat4 phI; uniform vec3 phO; uniform vec3 phC;\n#ifdef PH_MIR\nattribute vec3 phS; varying vec3 vPhS;\n#endif",
      POS = "#include <begin_vertex>\nvPhP = (phI * modelMatrix * vec4(phP, 1.0)).xyz;\n#ifdef PH_MIR\nvPhS = (phI * modelMatrix * vec4(phS, 1.0)).xyz;\n#endif\n#if defined(PH_LIBRE) && !defined(PH_SCENE)\ntransformed = mix(transformed, phP, smoothstep(0.90, 0.995, dot(normalize(phO - phC), normalize(cameraPosition - phC))));\n#endif";
    return new Promise(function (ok) {
      var im = new Image();
      im.onerror = function () { ok(false); };
      im.onload = function () {
        t.image = im; t.needsUpdate = true; var faites = [];
        L.forEach(function (x) {
          var m = x.material; if (faites.indexOf(m) >= 0) return; faites.push(m);
          var avant = m.onBeforeCompile, cle = m.customProgramCacheKey(), g = (F.teintes || {})[F.noms[L.indexOf(x)]] || [1, 1, 1];
          var u = { phI: phI, phM: { value: M }, phO: { value: new T.Vector3().fromArray(r.oeil) }, phT: { value: t }, phZ: { value: m.transparent ? z2 : z1 }, phG: { value: new T.Vector3().fromArray(g) }, phN: { value: TAILLE }, phR: { value: F.libre ? 0.009 : m.transparent ? 0.0015 : 0.0012 }, phC: { value: bb }, phT2: { value: t2 }, phVh: { value: new T.Vector2(r.v[0] / h, r.v[1] / h) }, phTo: { value: (F.mir || {}).tol || 0.06 } };
          m.defines = m.defines || {}; if (F.libre) m.defines.PH_LIBRE = 1; if (F.mir) m.defines.PH_MIR = 1; if (scene) m.defines.PH_SCENE = 1;
          m.onBeforeCompile = function (sh, rr) {
            avant.call(this, sh, rr); if (sh.fragmentShader.indexOf("vRbPos") < 0) return;
            for (var k in u) sh.uniforms[k] = u[k];
            sh.vertexShader = sh.vertexShader.replace("#include <common>", SOM).replace("#include <begin_vertex>", POS);
            sh.fragmentShader = sh.fragmentShader.replace("void main() {", DEB + "void main() {").replace("#include <opaque_fragment>", "#include <opaque_fragment>\n" + (this.transparent ? VERRE : OPAQUE));
          };
          m.customProgramCacheKey = function () { return cle + "|photo" + (this.transparent ? "v" : "") + (scene ? "s" : ""); };
          m.needsUpdate = true;
        });
        // reflets peints sur le modèle par petits carreaux de transparence (bouteilles) : la photo les remplace, le reste devient uni
        var clairs = L.filter(function (x) { return x.material.transparent; }), pet = clairs.filter(function (x, i) { return clairs.findIndex(function (y) { return y.material === x.material; }) === i; });
        if (pet.length > 3) {
          var som = 0, op = 0, co = new T.Color(0, 0, 0);
          pet.forEach(function (x) { var n = x.geometry.index ? x.geometry.index.count : 1; som += n; op += x.material.opacity * n; co.add(x.material.color.clone().multiplyScalar(n)); });
          pet.forEach(function (x) { x.material.opacity = Math.min(0.3, Math.max(0.14, op / som)); x.material.color.copy(co).multiplyScalar(1 / som); });
        }
        // verre, plastique clair : une seule épaisseur à la fois (la plus proche), sinon les parois s'additionnent et noircissent
        L.forEach(function (x) {
          if (!x.material.transparent) return;
          var m = new T.MeshBasicMaterial({ colorWrite: false, transparent: true, side: T.FrontSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 4 }); if (F.libre) m.onBeforeCompile = function (sh) { sh.uniforms.phI = phI; sh.uniforms.phO = { value: new T.Vector3().fromArray(r.oeil) }; sh.uniforms.phC = { value: bb }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#define PH_LIBRE\n" + (scene ? "#define PH_SCENE\n" : "") + SOM).replace("#include <begin_vertex>", POS); }; var y = new T.Mesh(x.geometry, m);
          y.renderOrder = 5; x.renderOrder = 6; y.castShadow = y.receiveShadow = false; y.userData = { matiere: m }; x.material.side = T.FrontSide; x.material.depthWrite = true; x.material.roughness = Math.max(x.material.roughness, 0.16); x.receiveShadow = false; x.add(y);
        });
        V.redessiner(); ok(true);
      };
      im.src = F.img;
    });
  }
  // La prise de vue de l'icône, dans une fenêtre de largeur l et de hauteur h (l'icône entière y tient). On tourne autour
  // du point visé : il est pris à la profondeur du milieu de l'objet (boîte bb), l'image reste la même.
  function vue(F, l, h, bb) {
    var c = F.cam, r = repere(c), m = bb.getCenter(new T.Vector3()).toArray(), d = Math.max(0.3, (r.oeil[0] - m[0]) * r.v[0] + (r.oeil[1] - m[1]) * r.v[1] + (r.oeil[2] - m[2]) * r.v[2]);
    return { az: c[0], el: c[1], d: d, cible: [0, 1, 2].map(function (i) { return r.oeil[i] - d * r.v[i]; }), fov: l > h ? 2 * Math.atan(Math.tan(c[6] / 2) * l / h) : c[6] };
  }
  return { lire: lire, normer: normer, lumiere: lumiere, mailles: mailles, epouser: epouser, brancher: brancher, vue: vue };
})();
