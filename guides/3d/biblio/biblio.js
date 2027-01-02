// Bibliothèque 3D d'Aplomb (cahier du 19/12/2026) : les matières partagées et le chargement des modèles de biblio/.
//
// Chaque modèle (biblio/<id>.js, fabriqué par 3d/biblio/ dans Blender) ne contient que sa forme ; ses pièces portent
// une matière nommée « famille|#couleur ». Ici, chaque famille devient une matière PBR de l'appli, partagée par tous
// les modèles : une matière améliorée ici profite à toute la bibliothèque. Les textures (fleurage du galvanisé,
// brossage de l'alu, grain des plastiques, fibres du carton…) sont dessinées dans le téléphone : rien à télécharger,
// pas de licence à suivre, quelques Ko.
//
// Le bois, le béton, le plâtre peint, les tissus reprennent les matières du moteur (Aplomb3D, textures Poly Haven).
"use strict";
var Biblio = (function () {
  var A = window.Aplomb3D, T = window.THREE;

  // ------------------------------------------------------------ textures dessinées (une fois, partagées)
  var caches = {};
  function bruit(n) {   // bruit de valeur lissé, répétable, n × n
    var g = [], i, j; for (i = 0; i < 64 * 64; i++) g.push(Math.random());
    return function (x, y) {
      x = x / n * 64; y = y / n * 64;
      var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
      function v(a, b) { return g[((a % 64 + 64) % 64) * 64 + ((b % 64 + 64) % 64)]; }
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      return (v(x0, y0) * (1 - fx) + v(x0 + 1, y0) * fx) * (1 - fy) + (v(x0, y0 + 1) * (1 - fx) + v(x0 + 1, y0 + 1) * fx) * fy;
    };
  }
  function toile(nom, n, dessin, couleur) {
    var cle = nom + (couleur ? "c" : "");
    if (caches[cle]) return caches[cle];
    var c = document.createElement("canvas"); c.width = c.height = n;
    var x = c.getContext("2d"), im = x.createImageData(n, n);
    dessin(im.data, n);
    x.putImageData(im, 0, 0);
    var t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = couleur ? T.SRGBColorSpace : T.NoColorSpace;
    t.anisotropy = 4;
    return (caches[cle] = t);
  }
  // relief -> carte de normales (dérivées d'une hauteur h(x, y) en 0..1)
  function normales(h, n, force) {
    return function (d) {
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        var dx = (h((x + 1) % n, y) - h((x + n - 1) % n, y)) * force, dy = (h(x, (y + 1) % n) - h(x, (y + n - 1) % n)) * force;
        var l = Math.sqrt(dx * dx + dy * dy + 1), k = (y * n + x) * 4;
        d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
      }
    };
  }
  function gris(h, n, a, b) {   // valeur h -> gris entre a et b (rugosité, couleur)
    return function (d) {
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        var v = (a + (b - a) * h(x, y)) * 255, k = (y * n + x) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
      }
    };
  }
  // fleurage du galvanisé : grands cristaux en mosaïque, chacun d'un reflet un peu différent
  var galvaH = (function () {
    var n = 256, pts = [], i; for (i = 0; i < 70; i++) pts.push([Math.random() * n, Math.random() * n, Math.random()]);
    var memo = new Float32Array(n * n);
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var best = 1e9, v = 0;
      pts.forEach(function (p) {
        var dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy);
        var d = dx * dx + dy * dy; if (d < best) { best = d; v = p[2]; }
      });
      memo[y * n + x] = v;
    }
    return function (x, y) { return memo[(y % n) * n + (x % n)]; };
  })();
  var brosse = (function () { var r = []; for (var i = 0; i < 512; i++) r.push(Math.random()); return function (x, y) { return (r[y % 512] * 0.7 + r[(y * 7 + (x >> 6)) % 512] * 0.3); }; })();
  var grain = bruit(6), grainFin = bruit(3), fibres = bruit(24);
  function tex(nom) {
    switch (nom) {
      case "galva-r": return toile(nom, 256, gris(galvaH, 256, 0.25, 0.55));
      case "galva-n": return toile(nom, 256, normales(function (x, y) { return galvaH(x, y) * 0.6 + grainFin(x, y) * 0.4; }, 256, 1.2));
      case "brosse-r": return toile(nom, 512, gris(brosse, 512, 0.22, 0.42));
      case "brosse-n": return toile(nom, 512, normales(brosse, 512, 0.9));
      case "grain-n": return toile(nom, 256, normales(grain, 256, 2.2));
      case "grainfin-n": return toile(nom, 256, normales(grainFin, 256, 1.4));
      case "grain-r": return toile(nom, 256, gris(grain, 256, 0.6, 0.85));
      case "moletage-n": return toile(nom, 256, normales(function (x, y) { return (Math.sin(x / 256 * Math.PI * 64) * Math.sin(y / 256 * Math.PI * 64) + 1) / 2; }, 256, 1.6));
      case "carton-n": return toile(nom, 256, normales(function (x, y) { return fibres(x, y) * 0.6 + grainFin(x, y) * 0.4; }, 256, 0.8));
      case "carton-c": return toile(nom, 256, function (d, n) {
        for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var v = 0.93 + (fibres(x, y) - 0.5) * 0.05, k = (y * n + x) * 4; d[k] = v * 255; d[k + 1] = v * 0.985 * 255; d[k + 2] = v * 0.94 * 255; d[k + 3] = 255; }
      }, true);
    }
  }

  // ------------------------------------------------------------ familles de matières
  // r : rugosité ; m : métal ; env : force des reflets ; n / rt / ct : textures (relief, rugosité, couleur) ; e : échelle
  // (répétitions par mètre) ; mot : matière du moteur Aplomb3D à reprendre.
  var FAMILLES = {
    acier_galva: { r: 0.38, m: 1, env: 1.1, n: "galva-n", rt: "galva-r", e: 9, nk: 0.35 },
    acier: { r: 0.32, m: 1, env: 1.0, n: "grainfin-n", e: 30, nk: 0.15 },
    acier_noir: { r: 0.45, m: 0.9, env: 0.8, n: "grainfin-n", e: 30, nk: 0.2 },
    chrome: { r: 0.07, m: 1, env: 1.4 },
    inox: { r: 0.22, m: 1, env: 1.2, n: "brosse-n", rt: "brosse-r", e: 16, nk: 0.12 },
    alu_brosse: { r: 0.3, m: 1, env: 1.1, n: "brosse-n", rt: "brosse-r", e: 16, nk: 0.18 },
    laiton: { r: 0.28, m: 1, env: 1.1, n: "grainfin-n", e: 30, nk: 0.1 },
    cuivre: { r: 0.3, m: 1, env: 1.1, n: "grainfin-n", e: 30, nk: 0.1 },
    caoutchouc: { r: 0.85, m: 0, env: 0.35, n: "grain-n", e: 60, nk: 0.6 },
    caoutchouc_strie: { r: 0.8, m: 0, env: 0.35, n: "moletage-n", e: 40, nk: 0.8 },
    plastique: { r: 0.45, m: 0, env: 0.6, n: "grainfin-n", e: 50, nk: 0.15 },
    plastique_grain: { r: 0.68, m: 0, env: 0.45, n: "grain-n", rt: "grain-r", e: 80, nk: 0.35 },
    metal_peint: { r: 0.4, m: 0.15, env: 0.7, n: "grainfin-n", e: 40, nk: 0.12 },
    carton_placo: { r: 0.92, m: 0, env: 0.25, n: "carton-n", ct: "carton-c", e: 3, nk: 0.5 },
    platre: { r: 0.97, m: 0, env: 0.2, n: "grain-n", e: 30, nk: 0.3 },
    verre: { mot: "verre" }, ceramique: { mot: "ceramique" }, chene: { mot: "chene" }, noyer: { mot: "noyer" },
    // de petits objets : le dessin des matières de la maison y serait dix fois trop gros
    bois: { mot: "chenefil", taille: 0.2 }, beton: { mot: "beton", taille: 0.3 }, tissu: { r: 0.96, m: 0, env: 0.25, voile: 0.15 }, gros_tissage: { r: 0.96, m: 0, env: 0.25, voile: 0.1 },
    bache: { r: 0.42, m: 0, env: 0.6 }, kraft: { r: 0.88, m: 0, env: 0.3, n: "carton-n", e: 7, nk: 0.4 },
    fonte: { r: 0.62, m: 0.35, env: 0.6 }, acier_forge: { r: 0.4, m: 1, env: 1.0 }, acier_satine: { r: 0.34, m: 1, env: 1.05 },
    papier: { r: 0.9, m: 0, env: 0.3, n: "carton-n", e: 7, nk: 0.55 }
  };
  // Rien de réel n'est parfaitement uni : la teinte et le poli varient un peu d'un endroit à l'autre (traces de doigts,
  // manutention, moulage). t : variation de teinte ; p : variation de rugosité ; g : grain de surface (petits points).
  var VIE = {
    acier_galva: [0.07, 0.08, 0.02], acier: [0.03, 0.05, 0.02], acier_noir: [0.16, 0.14, 0.08], chrome: [0.02, 0.02, 0], inox: [0.02, 0.04, 0.02],
    alu_brosse: [0.02, 0.05, 0.02], laiton: [0.07, 0.10, 0.02], cuivre: [0.10, 0.12, 0.03], caoutchouc: [0.22, 0.12, 0.16], caoutchouc_strie: [0.22, 0.12, 0.16],
    plastique: [0.02, 0.10, 0.02], plastique_grain: [0.04, 0.10, 0.05], metal_peint: [0.07, 0.16, 0.05], carton_placo: [0.06, 0.04, 0.05],
    platre: [0.07, 0.03, 0.10], papier: [0.05, 0.05, 0.05],
    tissu: [0.05, 0.02, 0.05], gros_tissage: [0.10, 0.02, 0.10], bache: [0.04, 0.10, 0.02], kraft: [0.08, 0.05, 0.07], fonte: [0.10, 0.10, 0.05],
    acier_forge: [0.05, 0.08, 0.03], acier_satine: [0.03, 0.06, 0.02]
  };
  // Micro-relief calculé dans la matière (rien à modéliser ni à télécharger) : [sorte, mailles par mètre, force, ombre des creux].
  // Sortes : 1 bosselé (fonte, acier forgé, laiton moulé) ; 2 boucles de tissu ; 3 papier kraft froissé ; 4 toile tissée plastifiée ;
  // 5 gros tissage de coton (serpillière) : fils croisés, d'épaisseur irrégulière.
  var RELIEF = {
    acier: [1, 700, 0.05, 0], acier_noir: [1, 800, 0.14, 0], acier_forge: [1, 750, 0.07, 0.04], acier_satine: [1, 900, 0.05, 0], laiton: [1, 700, 0.06, 0.03],
    acier_galva: [1, 260, 0.06, 0], fonte: [1, 420, 0.42, 0.18], caoutchouc: [1, 900, 0.18, 0.05], platre: [1, 700, 0.35, 0.10],
    tissu: [2, 520, 0.9, 0.34], kraft: [3, 22, 0.3, 0.14], bache: [4, 330, 0.30, 0.12], gros_tissage: [5, 230, 0.75, 0.55]
  };
  var echelle = { value: 1 };   // objet montré agrandi (objet.html) : le dessin des matières garde sa vraie taille
  var studio = { value: 0 };    // proximité des panneaux du studio (0 : à l'infini)
  var BRUIT = "uniform vec3 vieK; uniform float vieE; uniform float vieS;\nfloat vieH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }\n" +
    "float vieN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);\n" +
    " return mix(mix(mix(vieH(i), vieH(i + vec3(1,0,0)), f.x), mix(vieH(i + vec3(0,1,0)), vieH(i + vec3(1,1,0)), f.x), f.y),\n" +
    "  mix(mix(vieH(i + vec3(0,0,1)), vieH(i + vec3(1,0,1)), f.x), mix(vieH(i + vec3(0,1,1)), vieH(i + vec3(1,1,1)), f.x), f.y), f.z); }\n";
  var HAUTEUR = [null,
    "float relH(vec3 p) { return vieN(p) * 0.65 + vieN(p * 2.7 + 4.1) * 0.35; }",
    "float relH(vec3 p) { float a = vieN(p * vec3(1.0, 1.0, 1.0)), b = vieN(p * 1.9 + 9.7); return (1.0 - abs(a * 2.0 - 1.0)) * 0.6 + b * 0.4; }",
    "float relH(vec3 p) { vec3 q = p + vieN(p * 0.6) * 1.4; float a = 1.0 - abs(vieN(q) * 2.0 - 1.0), b = 1.0 - abs(vieN(q * 2.3 + 5.3) * 2.0 - 1.0); return a * a * a * 0.7 + b * b * b * 0.3; }",
    "float relH(vec3 p) { vec2 a = abs(sin(p.xy * 3.14159)); return max(a.x, a.y) * 0.75 + 0.25 * a.x * a.y; }",
    "float relH(vec3 p) { vec2 q = p.xy + (vec2(vieN(p * 0.4), vieN(p * 0.4 + 5.0)) - 0.5) * 1.3, c = floor(q), f = cos((fract(q) - 0.5) * 3.14159); float k = mod(c.x + c.y, 2.0), t = k < 0.5 ? f.y * (0.7 + 0.3 * f.x) : f.x * (0.7 + 0.3 * f.y); return t * (0.55 + 0.45 * vieH(vec3(k < 0.5 ? c.y : c.x, k, 3.0))) + vieN(p * 3.7) * 0.25; }"];
  function vivante(m, k, rel, contraste) {
    var ur = rel && { value: new T.Vector3(rel[1], rel[2], rel[3]) }, u = { value: new T.Vector3(k[0], k[1], k[2]) };
    m.onBeforeCompile = function (sh) {
      T.Material.prototype.onBeforeCompile.call(this, sh);
      if (sh.fragmentShader.indexOf("vRbPos") < 0) return;
      sh.uniforms.vieK = u; sh.uniforms.vieE = echelle; sh.uniforms.vieS = studio;
      // Panneaux du studio proches de l'objet : le reflet change d'un bout à l'autre d'une face plane (dégradé d'une vraie photo).
      var env = T.ShaderChunk.envmap_physical_pars_fragment.replace(/(reflectVec = (?:inverseTransformDirection|transformDirectionByInverseViewMatrix)\([^;]*;)/, "$1\nreflectVec = normalize(reflectVec + (vRbPos - vec3(0.0, 0.0, 0.3)) * vieS);");
      if (env === T.ShaderChunk.envmap_physical_pars_fragment && window.console) console.warn("Biblio : reflet du studio non branché");
      sh.fragmentShader = sh.fragmentShader.replace("#include <envmap_physical_pars_fragment>", env);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + BRUIT).replace("void main() {", "void main() {\nvec3 vieP = vRbPos * vieE + 7.3; float vieA = vieN(vieP * 42.0) * 0.6 + vieN(vieP * 131.0) * 0.4 - 0.5, vieB = vieN(vieP * 23.0 + 3.1) * 0.5 + vieN(vieP * 310.0) * 0.5 - 0.5;\n" +
        "float vieF = max(2600.0, 900.0 / vieE), vieG = (vieH(floor(vieP * vieF)) - 0.5) * (1.0 - smoothstep(0.25, 0.9, length(fwidth(vieP * vieF))));")
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= 1.0 + vieA * vieK.x * 2.0 + vieG * vieK.z * 2.0;")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + vieB * vieK.y * 2.0, 0.04, 1.0);");
      // chrome poli (contraste > 0,6 ; les autres métaux gardent leur clarté moyenne) : la photo montre des noirs francs entre les reflets blancs du studio ; la courbe creuse les demi-teintes
      if (contraste) sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "{ float chL = dot(outgoingLight, vec3(0.333)); outgoingLight *= " + (contraste > 0.6 ? "mix(1.0, smoothstep(0.08, 0.85, chL) * 1.12, " + contraste.toFixed(2) + ")" : "clamp(pow(max(chL, 0.001) / 0.30, " + contraste.toFixed(2) + "), 0.6, 1.12)") + "; }\n#include <opaque_fragment>");
      if (!rel) return;
      // la pente du relief incline la normale ; trop fin pour l'écran, il s'efface au lieu de scintiller
      sh.uniforms.relK = ur;
      sh.fragmentShader = sh.fragmentShader.replace("void main() {", "uniform vec3 relK;\n" + HAUTEUR[rel[0]] + "\nvoid main() {\nvec3 relP = (vRbPos * vieE + 7.3) * " + (rel[0] < 3 ? "max(relK.x, 110.0 / vieE)" : "relK.x") + ";  float relF = 1.0 - smoothstep(0.35, 1.3, length(fwidth(relP))), rel0 = relF > 0.0 ? relH(relP) : 0.5;")
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= 1.0 + (rel0 - 0.55) * 2.0 * relK.z * relF;")
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nif (relF > 0.0) { vec3 relG = vec3(relH(relP + vec3(0.3, 0.0, 0.0)), relH(relP + vec3(0.0, 0.3, 0.0)), relH(relP + vec3(0.0, 0.0, 0.3))) - rel0;\n" +
          " relG = (viewMatrix * vec4(relG / 0.3, 0.0)).xyz; normal = normalize(normal - (relG - dot(relG, normal) * normal) * relK.y * relF" + (rel[0] === 1 ? " * clamp(sqrt(vieE * 5.0), 0.25, 1.0)" : "") + "); }");
    };
    m.customProgramCacheKey = function () { return "aplomb-vivante" + (rel ? rel[0] : "") + (contraste || ""); };
  }
  var faites = {};
  // creux : la maille porte l'ombre de ses creux dans la couleur de ses sommets (3d/biblio/commun.py, occlusion)
  // prive : des matières à part pour cet objet. Dans un schéma, chacun porte sa propre photo (biblio/photo.js la branche sur la matière).
  function matiere(V, nom, secours, creux, prive) {
    prive = prive || ""; if (!creux) return matiereSeule(V, nom, secours, prive);
    var cle = nom + "|creux" + prive; if (faites[cle]) return faites[cle];
    var p = (nom || "").split("|"), F = FAMILLES[p[0]], m;
    // une matière du moteur charge ses images après coup : une copie les manquerait, on en demande une à part
    if (F && F.mot) m = V.matiere(F.mot, /^#[0-9a-f]{6}$/i.test(p[1] || "") ? p[1] : null, { echelle: F.taille, cle: "creux" + prive });
    else {
      var s = matiereSeule(V, nom, secours, prive), ud = s.userData;
      s.userData = {}; m = s.clone(); s.userData = ud; m.userData = ud;
      if (s.hasOwnProperty("onBeforeCompile")) { m.onBeforeCompile = s.onBeforeCompile; m.customProgramCacheKey = s.customProgramCacheKey; }
    }
    m.vertexColors = true;
    return (faites[cle] = m);
  }
  function matiereSeule(V, nom, secours, prive) {
    var cle = nom + (prive || ""); if (faites[cle]) return faites[cle];
    var p = (nom || "").split("|"), F = FAMILLES[p[0]], c = p[1] && /^#[0-9a-f]{6}$/i.test(p[1]) ? p[1] : null;
    if (!F) {
      if (prive) secours = secours.clone();   // matière propre à un modèle : ses réglages restent ceux du modèle, seule la vie de surface est ajoutée
      if (secours.isMeshStandardMaterial && !secours.transparent && secours.opacity === 1 && secours.metalness > 0.5) vivante(secours, VIE.acier, RELIEF.acier_satine, secours.color.r + secours.color.g + secours.color.b > 0.6 ? 0.45 : 0);
      return (faites[cle] = secours);
    }
    if (F.mot) return (faites[cle] = V.matiere(F.mot, c, F.taille || prive ? { echelle: F.taille, cle: prive || undefined } : null));
    var m = new T.MeshPhysicalMaterial({ roughness: F.r, metalness: F.m });
    if (c) m.color.setStyle(c);   // couleur comme à l'écran : three la passe en lumière linéaire
    m.envMapIntensity = F.env;
    function rep(t) { var u = t.clone(); u.needsUpdate = true; u.repeat.set(F.e, F.e); return u; }
    if (F.n) { m.normalMap = rep(tex(F.n)); m.normalScale.set(F.nk, F.nk); }
    if (F.rt) m.roughnessMap = rep(tex(F.rt));
    if (F.ct) m.map = rep(tex(F.ct));
    if (F.m) { m.specularIntensity = 1; }
    if (p[0] === "plastique" || p[0] === "metal_peint") { m.clearcoat = 0.15; m.clearcoatRoughness = 0.4; }
    if (F.voile) { m.sheen = F.voile; m.sheenRoughness = 0.8; m.sheenColor = m.color.clone().lerp(new T.Color(1, 1, 1), 0.5); }
    if (VIE[p[0]]) vivante(m, VIE[p[0]], RELIEF[p[0]], { chrome: 0.75, inox: 0.45, acier: 0.45, alu_brosse: 0.35, acier_satine: 0.45, acier_forge: 0.35, laiton: 0.35, cuivre: 0.35 }[p[0]] || 0);
    m.userData.regle = true;   // adopter() ne retouche pas la force des reflets
    return (faites[cle] = m);
  }

  // ------------------------------------------------------------ modèles
  // Un modèle de la bibliothèque -> promesse de { objet (groupe Z en haut, en mètres, posé sur z = 0), fiche }.
  // Le fichier est lu une fois ; chaque appel rend une copie neuve, adoptée par la vue V (ombres, matières partagées).
  // Ne pas cloner un objet déjà adopté : le clone recopierait userData.matiere en JSON.
  var lus = {};
  function charger(V, id, prive) {
    if (!lus[id]) lus[id] = A.charger("../biblio/" + id).then(function (d) {
      if (!d || !T.GLTFLoader) return null;
      return new Promise(function (ok) {
        new T.GLTFLoader().parse(A.octets(d.glb).buffer, "", function (g) { ok({ scene: A.normales(g.scene), fiche: d }); }, function () { ok(null); });
      });
    });
    return lus[id].then(function (x) {
      if (!x) return null;
      var o = new T.Group(), s = x.scene.clone(); s.rotation.x = Math.PI / 2; o.add(s);   // glTF a y en haut ; Aplomb, z
      V.adopter(o, {}, function (m, x) { return matiere(V, m.name, m, !!x.geometry.attributes.color, prive); });
      o.updateMatrixWorld(true);
      return { objet: o, fiche: x.fiche };
    });
  }
  return { charger: charger, matiere: matiere, FAMILLES: FAMILLES, echelle: echelle, studio: studio };
})();
