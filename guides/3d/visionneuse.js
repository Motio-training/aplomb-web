// Visionneuse 3D des guides et de l'atelier : un doigt pour tourner, deux pour zoomer et déplacer.
// Sans bibliothèque ni réseau. Le modèle vient de 3d/ (Blender) ou de la page (atelier, logement) :
// triangles groupés par étape et par matière.
//
// Pourquoi garder ce moteur plutôt qu'une bibliothèque (three.js, Babylon) : il tient en 30 Ko, marche hors ligne
// dans la WebView, dessine seulement quand l'image change (batterie), et ses matières sont calculées dans le shader
// (bois, zinc, plâtre, tissu...) sans textures à charger ni à mettre à l'échelle. Ce qui manquait à son rendu
// (ombres douces, ombres de contact, lumière de fenêtre, verre, niveaux de qualité, portes animées) est ajouté ici.
"use strict";

function Visionneuse(toile, modele, reglage) {
  reglage = reglage || modele.camera;
  var gl = toile.getContext("webgl", { antialias: true, preserveDrawingBuffer: false }) || toile.getContext("experimental-webgl");
  if (!gl) { return null; }

  // ------------------------------------------------------------ niveaux de qualité
  // 0 Économie : téléphones modestes ; 1 Normale ; 2 Belle. Choix gardé dans le téléphone, sinon deviné, puis
  // baissé tout seul si l'image n'est pas fluide pendant qu'on tourne.
  var NIVEAUX = [
    { nom: "Économie", dpr: 1.25, carte: 1024, taps: 4, contact: 0, poursuite: 0.6 },
    { nom: "Normale", dpr: 2, carte: 2048, taps: 10, contact: 1, poursuite: 0.7 },
    { nom: "Belle", dpr: 3, carte: 2048, taps: 16, contact: 1, poursuite: 0.85 }
  ];
  var choisi = null; try { choisi = localStorage.getItem("aplomb-3d-qualite"); } catch (e) { }
  var maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 1024;
  var niveau = choisi != null ? +choisi
    : (maxTex < 4096 || (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency || 4) <= 4) ? 0
    : (navigator.hardwareConcurrency || 4) >= 8 && (navigator.deviceMemory || 4) >= 6 ? 2 : 1;
  niveau = Math.max(0, Math.min(2, niveau || 0));
  var Q = NIVEAUX[niveau];

  // ------------------------------------------------------------ shaders
  // Lumière naturelle : une lumière principale (soleil, ou fenêtre) qui porte des ombres douces, une lumière
  // de fenêtre étendue sans ombre qui modèle les volumes, un ciel et un sol qui éclairent le reste, des reflets
  // selon la matière (métal ou non, mat ou brillant), les ombres de contact au sol et au mur, puis une exposition
  // à la manière d'un appareil photo (ACES).
  var derivees = !!gl.getExtension("OES_standard_derivatives");
  function entete() {
    return (derivees ? "#extension GL_OES_standard_derivatives : enable\n#define DERIVEES 1\n" : "") +
      "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n" +
      "#define TAPS " + Q.taps + "\n#define CONTACT " + Q.contact + "\n";
  }
  var vs = "attribute vec3 p; attribute vec3 n; attribute float a; attribute vec3 l; uniform mat4 m; uniform mat4 mo;" +
    "varying vec3 vn; varying vec3 vp; varying float va; varying vec3 vl;" +
    "void main(){ vec4 w = mo * vec4(p, 1.0); vn = (mo * vec4(n, 0.0)).xyz; vp = w.xyz; va = a; vl = l; gl_Position = m * w; }";
  // Les matières, dessinées ici à partir de la position (pas d'image à charger) :
  // 1 galva moleté, 2 galva lisse, 3-5 bois (fil y, x, z), 6 carton, 7 plâtre coupé, 8 enduit, 9 grain léger,
  // 10 le sol sous un objet seul : couleur de la page, ne garde que l'ombre, et se fond dans la page au loin,
  // 11 pelouse, 12 mur peint, 13 tissage (tapis), 14 céramique, 15 vue par la fenêtre (lumineuse),
  // 16 feuillage (laisse passer la lumière), 17 terre cuite, 18 tissu, 19 béton ciré.
  var corps =
    "varying vec3 vn; varying vec3 vp; varying float va; varying vec3 vl;" +
    "uniform vec3 c; uniform vec4 mat; uniform vec3 oeil;" +
    "uniform mat4 lum; uniform sampler2D ombre; uniform vec3 sl; uniform float flou; uniform float avecOmbre; uniform vec3 solc;" +
    "uniform vec3 soleilC; uniform vec3 cielH; uniform vec3 cielB; uniform float expo;" +
    "uniform vec3 fenP; uniform vec3 fenN; uniform vec3 fenC; uniform float fenA;" +
    "uniform mat4 solM; uniform sampler2D solT; uniform float solOn; uniform float solZ;" +
    "uniform mat4 murM; uniform sampler2D murT; uniform float murOn; uniform float murY;" +
    "uniform vec4 brume; uniform vec3 brumeC; uniform float alpha; uniform float coupe;" +
    "float h1(vec3 q){ q = fract(q * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }" +
    "float h2(vec2 q){ vec3 r = fract(vec3(q.xyx) * 0.1031); r += dot(r, r.yzx + 33.33); return fract((r.x + r.y) * r.z); }" +
    "float bruit(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);" +
    " return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y)," +
    "  mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }" +
    "float fbm(vec3 x){ float s = 0.0, k = 0.5; for (int i = 0; i < 4; i++){ s += k * bruit(x); x = x * 2.03 + 1.7; k *= 0.5; } return s; }" +
    "vec2 cellule(vec2 x){ vec2 i = floor(x), f = fract(x); float d = 9.0, id = 0.0;" +
    " for (int u = -1; u <= 1; u++) for (int v = -1; v <= 1; v++){ vec2 g = vec2(float(u), float(v));" +
    "  vec2 r = g + vec2(h2(i + g), h2(i + g + 19.7)) - f; float e = dot(r, r); if (e < d){ d = e; id = h2(i + g + 7.3); } }" +
    " return vec2(sqrt(d), id); }" +
    // fin(f) : 1 si un motif de f périodes par mètre est net à l'écran, 0 s'il scintillerait (trop petit) : on l'efface.
    "float pied(float loin){\n#ifdef DERIVEES\n return length(fwidth(vp));\n#else\n return loin * 0.0016;\n#endif\n}" +
    "float fin(float f, float px){ return 1.0 - smoothstep(0.18, 0.5, f * px); }" +
    "float prof(sampler2D t, vec2 uv){ return dot(texture2D(t, uv), vec4(1.0, 1.0/255.0, 1.0/65025.0, 1.0/16581375.0)); }" +
    // Angle tournant d'un pixel à l'autre : les échantillons des ombres ne font pas de motif régulier.
    "float tour(){ return 6.2831 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))); }" +
    // Ombre douce : disque de Vogel tourné pour chaque pixel (TAPS échantillons).
    "float ombrage(vec3 q, float r0){ vec4 l = lum * vec4(q, 1.0); vec3 s = l.xyz / l.w * 0.5 + 0.5;" +
    " if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0) return 1.0;" +
    " float o = 0.0;" +
    " for (int i = 0; i < TAPS; i++){ float t = (float(i) + 0.5) / float(TAPS); float an = float(i) * 2.39996 + r0;" +
    "  vec2 d = vec2(cos(an), sin(an)) * sqrt(t) * flou;" +
    "  o += step(s.z - 0.0009, prof(ombre, s.xy + d)); }" +
    " return o / float(TAPS); }" +
    // Ombre de contact : la carte vue de dessous (sol) ou depuis le mur dit à quelle distance est l'objet le plus proche.
    "float contact(sampler2D t, mat4 M, vec3 q, float hauteur, float r0){ float o = 0.0;" +
    " vec2 sc = vec2(length(vec3(M[0][0], M[1][0], M[2][0])), length(vec3(M[0][1], M[1][1], M[2][1]))); vec4 s0 = M * vec4(q, 1.0);" +
    " for (int i = 0; i < 10; i++){ float k = (float(i) + 0.5) / 10.0; float an = float(i) * 2.39996 + r0;" +
    "  vec2 d = vec2(cos(an), sin(an)) * sqrt(k) * 0.24; vec2 uv = (s0.xy + d * sc) * 0.5 + 0.5;" +
    "  float h = prof(t, uv); float pres = step(h, 0.985) * step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);" +
    "  o += pres * (1.0 - smoothstep(0.0, 0.32, max(h - hauteur, 0.0))) * (1.0 - 0.5 * sqrt(k)); }" +
    " return max(0.2, 1.0 - 0.13 * o); }" +
    "vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }" +
    "vec3 ciel(vec3 d){ return mix(cielB, cielH, smoothstep(-0.6, 0.6, d.z)); }" +
    "void main(){ if (vp.z > coupe) discard; vec3 n = normalize(vn); vec3 v = normalize(oeil - vp); if (dot(n, v) < 0.0) n = -n;" +
    " vec3 base = pow(c, vec3(2.2)); float metal = mat.x, rugo = mat.y; int t = int(mat.z + 0.5); float r0 = tour();" +
    " if (t == 10){ float so = avecOmbre > 0.5 ? ombrage(vp + vec3(0.0, 0.0, 0.002), r0) : 1.0;" +
    "  float co = 1.0;\n#if CONTACT\n if (solOn > 0.5) co = contact(solT, solM, vp, 0.0, r0);\n#endif\n" +
    "  float bord = smoothstep(0.35, 1.0, length(vp.xy - solc.xy) / solc.z);" +
    "  gl_FragColor = vec4(vec3(1.0, 0.976, 0.925) * mix((0.64 + 0.36 * so) * co, 1.0, bord), 1.0); return; }" +
    " float loin = length(oeil - vp); float px = pied(loin);" +
    // Vue par la fenêtre : ciel clair, cime d'arbres floue, lumineuse (pas éclairée par la pièce).
    " if (t == 15){ float hz = vp.z - solc.z; float arbre = smoothstep(0.42, 0.58, fbm(vec3(vp.xy * 1.6, hz * 1.6)) + 0.35 - hz * 0.22);" +
    "  vec3 ci = mix(vec3(0.86, 0.91, 0.95), vec3(0.62, 0.75, 0.90), smoothstep(0.5, 3.5, hz));" +
    "  vec3 fe = mix(vec3(0.30, 0.42, 0.22), vec3(0.52, 0.64, 0.34), fbm(vec3(vp.xy * 7.0, hz * 7.0)));" +
    "  gl_FragColor = vec4(mix(ci, fe, arbre * 0.85), 1.0); return; }" +
    // repère de la face : deux axes dans le plan de la face, selon l'axe dominant de la normale
    " vec3 an = abs(n); vec3 ta = an.x > an.y && an.x > an.z ? vec3(0,1,0) : vec3(1,0,0);" +
    " vec3 tb = an.z > an.x && an.z > an.y ? vec3(0,1,0) : vec3(0,0,1);" +
    " vec2 uv = vec2(dot(vp, ta), dot(vp, tb));" +
    " if (t == 22){ uv = uv.yx; t = 20; }" +   // parquet posé dans l'autre sens
    " float trans = 0.0;" +
    " if (t == 1 || t == 2){" +
    "  vec2 ce = cellule(uv * 190.0); float k = (ce.y - 0.5) * (0.35 + 0.65 * fin(190.0, px));" +                       // fleurage du zinc
    "  base *= 1.0 + 0.16 * k; rugo = clamp(rugo + 0.22 * k + 0.1 * (fbm(vp * 30.0) - 0.5), 0.08, 1.0);" +
    "  if (t == 1){ float w = 3927.0; float s1 = (uv.x + uv.y) * w, s2 = (uv.x - uv.y) * w;" +   // moletage en losanges (1,6 mm)
    "   float f = fin(625.0, px) * 0.4;" +
    "   vec2 g = vec2(cos(s1) * sin(s2) + sin(s1) * cos(s2), cos(s1) * sin(s2) - sin(s1) * cos(s2)) * f;" +
    "   n = normalize(n + ta * g.x + tb * g.y); }" +
    " } else if (t >= 3 && t <= 5){" +                                                  // bois : cernes autour du cœur, fil ondulé
    "  vec3 q = vl; vec2 tr = t == 3 ? q.xz : t == 4 ? q.yz : q.xy; float le = t == 3 ? q.y : t == 4 ? q.x : q.z;" +
    "  float r = length(tr) + 0.012 * fbm(vec3(tr * 25.0, le * 2.0));" +
    "  float cerne = fract(r * 38.0 + 0.9 * fbm(vec3(tr * 8.0, le * 0.8)));" +
    "  float tardif = pow(cerne, 6.0) * fin(38.0, px) + 0.12 * (1.0 - fin(38.0, px)); float fil = (bruit(vec3(tr * 500.0, le * 6.0)) - 0.5) * fin(500.0, px);" +
    "  vec3 clair = base, fonce = base * vec3(0.55, 0.47, 0.40);" +
    "  base = mix(clair, fonce, clamp(0.08 + tardif * 0.7 + fil * 0.14 + 0.16 * (fbm(vec3(tr * 30.0, le * 4.0)) - 0.5), 0.0, 1.0));" +
    "  rugo = mix(rugo, rugo + 0.15, tardif);" +
    "  n = normalize(n + (ta * fil + tb * (tardif - 0.2) * 0.5) * 0.05);" +             // relief du fil, sous la lumière rasante
    " } else if (t == 6){" +                                                            // carton : marbrure et fibres
    "  base *= 1.0 - 0.07 * fbm(vp * 9.0) - 0.05 * (bruit(vp * 900.0) - 0.5) * fin(900.0, px);" +
    " } else if (t == 7){" +                                                            // plâtre coupé : poreux
    "  vec2 ce = cellule(uv * 1400.0); base *= 1.0 - 0.08 * fin(1400.0, px) * (1.0 - smoothstep(0.0, 0.5, ce.x));" +
    " } else if (t == 8){" +                                                            // enduit lissé : traînées du couteau
    "  float tr = fbm(vec3(uv.x * 180.0, uv.y * 12.0, 0.0)); base *= 0.93 + 0.08 * tr;" +
    "  n = normalize(n + (ta * (bruit(vec3(uv * 300.0, 1.0)) - 0.5) + tb * (tr - 0.5)) * 0.06 * fin(300.0, px));" +
    " } else if (t == 9){ base *= 1.0 + 0.1 * (bruit(vp * 400.0) - 0.5) * fin(400.0, px) + 0.08 * (fbm(vp * 6.0) - 0.5); }" +
    // 11 pelouse : grandes taches plus claires ou plus jaunes, touffes, brins (effacés de loin).
    " else if (t == 11){ float g1 = fbm(vp * 0.45), g2 = fbm(vp * 2.6 + 3.1);" +
    "  base = mix(base, base * vec3(1.25, 1.12, 0.7), smoothstep(0.45, 0.75, g1) * 0.55) * (0.72 + 0.45 * g2);" +
    "  base *= 1.0 + 0.22 * (bruit(vp * 160.0) - 0.5) * fin(160.0, px) + 0.12 * (bruit(vp * 600.0) - 0.5) * fin(600.0, px); }" +
    // 12 mur peint au rouleau : peau d'orange très fine, nuages à peine visibles.
    " else if (t == 12){ base *= 0.975 + 0.035 * fbm(vp * 3.0);" +
    "  n = normalize(n + (ta * (bruit(vec3(uv * 700.0, 2.0)) - 0.5) + tb * (bruit(vec3(uv * 700.0, 9.0)) - 0.5)) * 0.07 * fin(700.0, px)); }" +
    // 13 tissage : chaîne et trame, chinage, rugueux.
    " else if (t == 13){ float w1 = sin(uv.x * 1500.0) * sin(uv.y * 1500.0) * fin(240.0, px), w2 = fbm(vp * 25.0);" +
    "  base *= 0.9 + 0.12 * w1 + 0.16 * (w2 - 0.5); rugo = 1.0;" +
    "  n = normalize(n + (ta * cos(uv.x * 1500.0) + tb * cos(uv.y * 1500.0)) * 0.12 * fin(240.0, px)); }" +
    " else if (t == 14){ base *= 0.98 + 0.03 * fbm(vp * 20.0); }" +                     // céramique émaillée
    " else if (t == 16){ float f1 = fbm(vp * 9.0); base *= 0.7 + 0.55 * f1; trans = 0.45;" + // feuillage
    "  n = normalize(n + (ta * (f1 - 0.5) + tb * (bruit(vp * 40.0) - 0.5)) * 0.5); }" +
    " else if (t == 17){ base *= 0.9 + 0.14 * fbm(vp * 30.0) + 0.05 * (bruit(vp * 600.0) - 0.5) * fin(600.0, px); }" + // terre cuite
    " else if (t == 18){ float w1 = sin(uv.x * 2600.0 + 3.0 * bruit(vp * 80.0)) * fin(420.0, px);" +  // tissu
    "  base *= 0.93 + 0.06 * w1 + 0.08 * (fbm(vp * 12.0) - 0.5); rugo = 1.0; }" +
    " else if (t == 19){ base *= 0.92 + 0.1 * fbm(vp * 2.5) + 0.04 * (bruit(vp * 300.0) - 0.5) * fin(300.0, px); }" + // béton ciré
    // 20 parquet posé : lames de 18 × 120 cm décalées, teinte propre à chaque lame, fil du bois, joints fins.
    " else if (t == 20){ float rg = floor(uv.y / 0.18), dx = bruit(vec3(rg * 1.7, 3.3, 0.5)) * 1.2, col = floor((uv.x + dx) / 1.2);" +
    "  float h1 = bruit(vec3(rg * 1.7, col * 2.3, 7.1)); vec2 f = vec2(fract((uv.x + dx) / 1.2), fract(uv.y / 0.18));" +
    "  float jt = max(1.0 - smoothstep(0.0, 0.012, min(f.y, 1.0 - f.y)), 1.0 - smoothstep(0.0, 0.0018, min(f.x, 1.0 - f.x))) * fin(120.0, px);" +
    "  base *= (0.8 + 0.34 * h1) * (0.9 + 0.2 * fbm(vec3((uv.x + dx) * 3.0, uv.y * 55.0, rg + col)));" +
    "  base *= 1.0 + 0.08 * (bruit(vec3(uv.x * 200.0, uv.y * 900.0, rg)) - 0.5) * fin(500.0, px);" +
    "  base *= 1.0 - 0.6 * jt; rugo = clamp(rugo + 0.12 * (h1 - 0.5) + 0.3 * jt, 0.1, 1.0); }" +
    // 23 brique : rangs de 7,5 cm, briques de 23 cm décalées d'un demi, teinte propre à chaque brique, joints de mortier clairs.
    " else if (t == 23){ float rg = floor(uv.y / 0.075), dx = mod(rg, 2.0) * 0.115, col = floor((uv.x + dx) / 0.23);" +
    "  vec2 f = vec2(fract((uv.x + dx) / 0.23) * 0.23, fract(uv.y / 0.075) * 0.075); float h1 = bruit(vec3(rg * 1.3, col * 2.1, 4.7));" +
    "  float jt = 1.0 - smoothstep(0.004, 0.009, min(min(f.x, 0.23 - f.x), min(f.y, 0.075 - f.y)));" +
    "  base *= (0.82 + 0.3 * h1) * (0.9 + 0.2 * fbm(vp * 30.0)); base = mix(base, vec3(0.62, 0.6, 0.55), jt * 0.85); rugo = 0.95; }" +
    // 24 pierre : moellons irréguliers (rangs de hauteur variable), joints creux.
    " else if (t == 24){ float rg = floor(uv.y / 0.2); float oy = fract(uv.y / 0.2); float lg = 0.28 + 0.18 * bruit(vec3(rg, 1.7, 2.3));" +
    "  float dx = bruit(vec3(rg * 2.9, 0.3, 1.1)), col = floor(uv.x / lg + dx); float ox = fract(uv.x / lg + dx);" +
    "  float h1 = bruit(vec3(rg * 1.9, col * 3.1, 8.3)); float bord = min(min(ox * lg, (1.0 - ox) * lg), min(oy, 1.0 - oy) * 0.2) + 0.012 * (fbm(vp * 25.0) - 0.5);" +
    "  float jt = 1.0 - smoothstep(0.006, 0.016, bord);" +
    "  base *= (0.78 + 0.38 * h1) * (0.85 + 0.3 * fbm(vp * 9.0)); base = mix(base, base * 0.55, jt); rugo = 1.0; }" +
    // 21 carrelage 60 × 60 : nuances d'un carreau à l'autre, joints gris clair.
    " else if (t == 21){ vec2 f = fract(uv / 0.6); float lj = 0.005 + px / 0.6; float jt = (1.0 - smoothstep(0.0, lj, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)))) * clamp(0.009 / lj, 0.3, 1.0);" +
    "  float h1 = bruit(vec3(floor(uv / 0.6) * 1.37, 2.0)); base *= 0.95 + 0.07 * h1 + 0.05 * (fbm(vp * 7.0) - 0.5);" +
    "  base = mix(base, base * 0.72 + vec3(0.06), jt); rugo = mix(rugo, 0.95, jt); }" +
    " float ao = (0.25 + 0.75 * va);" +
    " float co = 1.0;\n#if CONTACT\n" +
    "  if (solOn > 0.5 && n.z > 0.3 && vp.z - solZ < 0.08) co *= mix(1.0, contact(solT, solM, vp, vp.z - solZ, r0), n.z);" +
    "  if (murOn > 0.5 && n.y < -0.3 && murY - vp.y < 0.08) co *= mix(1.0, contact(murT, murM, vp, murY - vp.y, r0), -n.y);\n#endif\n" +
    " ao *= co;" +
    " float ndl = max(dot(n, sl), 0.0);" +
    " vec3 ng = normalize(vn) * sign(dot(vn, v));" +
    " float sh = ((ndl > 0.0 || trans > 0.0) && avecOmbre > 0.5) ? ombrage(vp + ng * 0.004, r0) : 1.0;" +
    " vec3 soleil = soleilC * ndl * sh * mix(1.0, ao, 0.4);" +
    " vec3 ambiant = ciel(n) * (0.62 + 0.18 * n.z * n.z) * ao;" +
    " vec3 rebond = cielB * 0.35 * max(dot(n, -sl), 0.0) * ao;" +
    // Lumière de la fenêtre, étendue : éclaire en douceur ce qui la regarde, de moins en moins loin d'elle.
    " vec3 Lw = fenP - vp; float d2 = max(dot(Lw, Lw), 0.01); Lw *= inversesqrt(d2);" +
    " vec3 fen = fenC * (fenA / (fenA + d2)) * max(dot(n, Lw), 0.0) * max(dot(fenN, -Lw), 0.0) * ao;" +
    " vec3 diffus = base * (1.0 - metal * 0.75) * (soleil + ambiant + rebond + fen);" +
    " if (trans > 0.0) diffus += base * trans * soleilC * max(dot(-n, sl), 0.0) * sh;" +   // lumière à travers la feuille
    " vec3 F = mix(vec3(0.04), base, metal); float fr = pow(1.0 - max(dot(n, v), 0.0), 5.0); F += (1.0 - F) * fr * (1.0 - rugo) * 0.6;" +
    " vec3 h = normalize(sl + v);" +
    " float brillance = mix(120.0, 6.0, rugo); float sp = pow(max(dot(n, h), 0.0), brillance) * (brillance + 8.0) / 25.0;" +
    " vec3 hf = normalize(Lw + v); float spf = pow(max(dot(n, hf), 0.0), brillance) * (brillance + 8.0) / 25.0;" +
    " vec3 reflet = F * (soleil * sp * (1.0 - rugo * 0.7) + fen * spf * (1.0 - rugo * 0.8) + ciel(reflect(-v, n)) * ao * mix(0.8, 0.25, rugo) * (0.3 + metal * 0.7));" +
    " vec3 col = aces((diffus + reflet) * expo);" +
    " vec3 rgb = pow(col, vec3(1.0 / 2.2));" +
    " rgb = mix(rgb, brumeC, smoothstep(brume.x, brume.y, loin) * brume.z);" +
    " float al = alpha < 0.99 ? mix(alpha, 0.9, fr) : 1.0;" +
    " gl_FragColor = vec4(rgb, al); }";
  var vsO = "attribute vec3 p; uniform mat4 lum; uniform mat4 mo; void main(){ gl_Position = lum * mo * vec4(p, 1.0); }";
  var fsO = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n" +
    "void main(){ vec4 e = fract(vec4(1.0, 255.0, 65025.0, 16581375.0) * gl_FragCoord.z);" +
    " e -= e.yzww * vec4(1.0/255.0, 1.0/255.0, 1.0/255.0, 0.0); gl_FragColor = e; }";
  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && window.console) console.warn(gl.getShaderInfoLog(s));
    return s;
  }
  function programme(v, f) {
    var p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, v));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, f));
    gl.bindAttribLocation(p, 0, "p");
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  }
  var NOMS_U = ["coupe", "m", "mo", "c", "mat", "oeil", "lum", "ombre", "sl", "flou", "avecOmbre", "solc", "soleilC", "cielH", "cielB", "expo",
    "fenP", "fenN", "fenC", "fenA", "solM", "solT", "solOn", "solZ", "murM", "murT", "murOn", "murY", "brume", "brumeC", "alpha"];
  var prog, u, aA, aL, aP, aN;
  function compiler() {
    var p = programme(vs, entete() + corps);
    if (!p && Q.taps > 4) { Q = NIVEAUX[0]; p = programme(vs, entete() + corps); }   // carte trop juste : version légère
    if (!p) return false;
    if (prog) gl.deleteProgram(prog);
    prog = p; gl.useProgram(prog);
    aA = gl.getAttribLocation(prog, "a"); aL = gl.getAttribLocation(prog, "l"); aP = gl.getAttribLocation(prog, "p"); aN = gl.getAttribLocation(prog, "n");
    u = {}; NOMS_U.forEach(function (k) { u[k] = gl.getUniformLocation(prog, k); });
    return true;
  }
  if (!compiler()) return null;
  var progO = programme(vsO, fsO);
  var aPO = progO ? gl.getAttribLocation(progO, "p") : 0, uLumO = progO ? gl.getUniformLocation(progO, "lum") : null, uMoO = progO ? gl.getUniformLocation(progO, "mo") : null;
  gl.enableVertexAttribArray(aP);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  var ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  // ------------------------------------------------------------ données
  function octets(b64) {
    var s = atob(b64), t = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) t[i] = s.charCodeAt(i);
    return t.buffer;
  }
  var mini = [1e9, 1e9, 1e9], maxi = [-1e9, -1e9, -1e9];
  var groupes = modele.groupes.map(function (g) {
    // g.f : modèle fabriqué dans la page (atelier, logement), déjà en mètres.
    var pos = g.f ? null : new Int16Array(octets(g.pos)), nor = g.n || new Int8Array(octets(g.nor));
    var f = g.f || new Float32Array(pos.length), gm = [1e9, 1e9, 1e9], gM = [-1e9, -1e9, -1e9];
    for (var i = 0; i < f.length; i++) {
      if (!g.f) f[i] = pos[i] / 4000;   // quarts de mm -> mètres
      var k = i % 3; if (f[i] < gm[k]) gm[k] = f[i]; if (f[i] > gM[k]) gM[k] = f[i];
      if (!g.decor) { if (f[i] < mini[k]) mini[k] = f[i]; if (f[i] > maxi[k]) maxi[k] = f[i]; }
    }
    var bp = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW);
    var bn = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bn); gl.bufferData(gl.ARRAY_BUFFER, nor, gl.STATIC_DRAW);
    var ao = g.ao ? new Uint8Array(octets(g.ao)) : null;
    var ba = null; if (ao) { ba = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ba); gl.bufferData(gl.ARRAY_BUFFER, ao, gl.STATIC_DRAW); }
    var bl = bp;   // sans coordonnées propres (tout sauf le bois), la matière suit la position
    if (g.lf) {   // coordonnées propres fabriquées dans la page (fil du bois des projets sur mesure)
      bl = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bl); gl.bufferData(gl.ARRAY_BUFFER, g.lf, gl.STATIC_DRAW);
    } else if (g.loc) {
      var lc = new Int16Array(octets(g.loc)), fl = new Float32Array(lc.length);
      for (var j = 0; j < lc.length; j++) fl[j] = lc[j] / 4000;
      bl = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bl); gl.bufferData(gl.ARRAY_BUFFER, fl, gl.STATIC_DRAW);
    }
    var m = modele.matieres[g.matiere];
    var bi = null, n = f.length / 3;
    if (g.idx) {   // sommets partagés : on dessine par indices
      var idx = new Uint16Array(octets(g.idx));
      bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      n = idx.length;
    }
    return { etape: g.etape, fin: g.fin, piece: g.piece, decor: g.decor, plan: g.plan, plans: g.plans, ombre: g.ombre, cache: g.cache, objet: g.objet, fond: g.fond,
             ouvre: g.ouvre, glisse: g.glisse, mo: ID, boite: [gm, gM],
             base: m.slice(0, 3), couleur: m.slice(0, 3), aspect: [m.length > 3 ? m[3] : 0, m.length > 4 ? m[4] : 0.6, m.length > 5 ? m[5] : 0, 0],
             alpha: m.length > 6 ? m[6] : 1, bp: bp, bn: bn, ba: ba, bl: bl, bi: bi, n: n };
  });
  function tracer(g) {
    if (g.bi) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.bi); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); }
    else gl.drawArrays(gl.TRIANGLES, 0, g.n);
  }
  // Un objet seul (catalogue) : posé sur un sol couleur de page qui reçoit son ombre.
  var solc = [0, 0, 1];
  if (modele.sol) {
    var sc = [(mini[0] + maxi[0]) / 2, (mini[1] + maxi[1]) / 2], sr = Math.hypot(maxi[0] - mini[0], maxi[1] - mini[1]) * 2.2 + 0.05, sz = mini[2];
    solc = [sc[0], sc[1], sr];
    var coins = new Float32Array([sc[0] - sr, sc[1] - sr, sz, sc[0] + sr, sc[1] - sr, sz, sc[0] + sr, sc[1] + sr, sz,
                                  sc[0] - sr, sc[1] - sr, sz, sc[0] + sr, sc[1] + sr, sz, sc[0] - sr, sc[1] + sr, sz]);
    var sp = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sp); gl.bufferData(gl.ARRAY_BUFFER, coins, gl.STATIC_DRAW);
    var sn = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sn); gl.bufferData(gl.ARRAY_BUFFER, new Int8Array([0, 0, 127, 0, 0, 127, 0, 0, 127, 0, 0, 127, 0, 0, 127, 0, 0, 127]), gl.STATIC_DRAW);
    groupes.push({ etape: 0, sol: true, fond: true, couleur: [1, 1, 1], aspect: [0, 1, 10, 0], alpha: 1, mo: ID, bp: sp, bn: sn, ba: null, bl: sp, bi: null, n: 6 });
  }

  // ------------------------------------------------------------ l'ambiance (change avec le décor)
  // soleil : d'où vient la lumière principale ; ciel/sol : couleurs de l'éclairage d'ambiance ; fenetre : lumière
  // étendue d'une fenêtre (centre, normale vers la pièce, taille) ; zone : ce que la carte des ombres doit couvrir ;
  // contact : hauteur du sol et du mur du fond pour les ombres de contact ; brume : lointain qui se fond dans le ciel.
  var A = {};
  function ambiance(r) {
    r = r || {};
    var v = r.soleil || modele.soleil || (modele.sol ? [-1.0, -0.45, 1.25] : [0.42, -0.58, -0.70]), l = Math.hypot(v[0], v[1], v[2]);
    A.sl = [v[0] / l, v[1] / l, v[2] / l];
    A.soleilC = r.soleilC || [1.55, 1.44, 1.27];
    A.cielH = r.cielH || [0.62, 0.68, 0.78]; A.cielB = r.cielB || [0.46, 0.40, 0.33];
    A.expo = r.expo || 0.95;
    var fe = r.fenetre;
    A.fenP = fe ? fe.p : [0, 0, 100]; A.fenN = fe ? fe.n : [0, 0, -1]; A.fenC = fe ? fe.c : [0, 0, 0]; A.fenA = fe ? fe.a : 1;
    A.zone = r.zone || null;
    A.solZ = r.solZ != null ? r.solZ : (modele.sol ? mini[2] : null);
    A.murY = r.murY != null ? r.murY : null;
    A.brume = r.brume || [1e4, 1e5, 0]; A.brumeC = r.brumeC || [1, 1, 1];
    A.fond = r.fond || modele.fond || [1, 0.976, 0.925];
    A.degrade = r.degrade || null;
    toile.style.background = A.degrade ? "linear-gradient(" + A.degrade.join(",") + ")" : "";
  }
  var decorCourant = modele.decor || null, objets = true, coupeZ = 1e4;
  ambiance(modele.ambiance || (modele.decors || []).filter(function (d) { return d.nom === decorCourant; })[0] || modele);

  // ------------------------------------------------------------ les cartes (ombres, contact au sol et au mur)
  function cible(taille) {
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, taille, taille, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var rb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, taille, taille);
    var fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return ok ? { tex: tex, fb: fb, rb: rb, taille: taille } : null;
  }
  var cOmbre = null, cSol = null, cMur = null, matLum = null, matSol = null, matMur = null, cartesAFaire = true, flouUV = 0.001;
  function preparerCartes() {
    [cOmbre, cSol, cMur].forEach(function (c) { if (c) { gl.deleteTexture(c.tex); gl.deleteFramebuffer(c.fb); gl.deleteRenderbuffer(c.rb); } });
    cOmbre = progO ? cible(Math.min(Q.carte, maxTex)) : null;
    cSol = progO && Q.contact ? cible(512) : null;
    cMur = progO && Q.contact ? cible(512) : null;
    cartesAFaire = true;
  }
  preparerCartes();
  function visible(g, pourOmbre) {
    if (g.etape > etape || etape > g.fin) return false;   // fin : dernière étape où le groupe se montre (vue éclatée à part)
    if (g.decor && g.decor !== decorCourant) return false;
    if (g.objet && !objets) return false;
    if (!pourOmbre && g.cache) return false;
    if (g.boite && g.boite[0][2] > coupeZ - 0.01) return false;   // le sol d'un objet seul n'a pas de boîte : il reste   // coupe : ce qui est tout entier au-dessus disparaît (ombres comprises)
    return true;
  }
  function passe(c, M, filtre) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.fb);
    gl.viewport(0, 0, c.taille, c.taille);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uLumO, false, new Float32Array(M));
    groupes.forEach(function (g) {
      if (!visible(g, true) || !filtre(g)) return;
      gl.uniformMatrix4fv(uMoO, false, g.mo);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.bp); gl.vertexAttribPointer(aPO, 3, gl.FLOAT, false, 0, 0);
      tracer(g);
    });
  }
  function ortho(sx, sy, prof) { return [1 / sx, 0, 0, 0, 0, 1 / sy, 0, 0, 0, 0, -2 / prof, 0, 0, 0, -1, 1]; }
  function calculerCartes() {
    cartesAFaire = false;
    if (!progO || !cOmbre) return;
    gl.useProgram(progO);
    gl.disableVertexAttribArray(aN); if (aA >= 0) gl.disableVertexAttribArray(aA); if (aL >= 0) gl.disableVertexAttribArray(aL);
    // Ombres portées : la zone du décor (pièce entière) ou le meuble avec de la marge.
    var centre, r;
    if (A.zone) { centre = [0, 1, 2].map(function (k) { return (A.zone[0][k] + A.zone[1][k]) / 2; }); r = Math.hypot(A.zone[1][0] - A.zone[0][0], A.zone[1][1] - A.zone[0][1], A.zone[1][2] - A.zone[0][2]) / 2; }
    else {
      centre = [0, 1, 2].map(function (k) { return (mini[k] + maxi[k]) / 2; });
      r = Math.hypot(maxi[0] - mini[0], maxi[1] - mini[1], maxi[2] - mini[2]) / 2 * (modele.sol ? 1.8 : modele.marge || 1) + (modele.sol ? 0.01 : 0.05);
    }
    var SL = A.sl, o = [centre[0] + SL[0] * r * 2, centre[1] + SL[1] * r * 2, centre[2] + SL[2] * r * 2];
    var haut = Math.abs(SL[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1];
    matLum = mult([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -1 / r, 0, 0, 0, -2, 1], regard(o, centre, haut));   // profondeur de r à 3r -> -1..1
    flouUV = (modele.sol ? 0.006 : A.zone ? 0.018 : 0.012) / (2 * r);   // pénombre de 6 mm à 2 cm selon la scène
    passe(cOmbre, matLum, function (g) { return !g.sol && g.ombre !== false; });
    // Contact : ce qui touche le sol (vu de dessous) et le mur du fond (vu depuis le mur), autour du meuble.
    var mx = (mini[0] + maxi[0]) / 2, my = (mini[1] + maxi[1]) / 2, ex = (maxi[0] - mini[0]) / 2 + 0.6, ey = (maxi[1] - mini[1]) / 2 + 0.6;
    matSol = matMur = null;
    if (cSol && A.solZ != null) {
      matSol = mult(ortho(ex, ey, 1), regard([mx, my, A.solZ - 0.003], [mx, my, A.solZ + 1], [0, 1, 0]));
      passe(cSol, matSol, function (g) { return !g.fond && !g.sol && g.ombre !== false; });
    }
    if (cMur && A.murY != null) {
      var mz = (mini[2] + maxi[2]) / 2, ez = (maxi[2] - mini[2]) / 2 + 0.6;
      matMur = mult(ortho(ex, ez, 1), regard([mx, A.murY + 0.003, mz], [mx, A.murY - 1, mz], [0, 0, 1]));
      passe(cMur, matMur, function (g) { return !g.fond && !g.sol && g.ombre !== false; });
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(prog);
  }

  // ------------------------------------------------------------ caméra en orbite
  var depart = { az: reglage.az, el: reglage.el, d: reglage.d, cible: reglage.cible.slice(), fov: reglage.fov || 0 };
  var cam = JSON.parse(JSON.stringify(depart));
  var etape = reglage.etape || 4;

  function perspective(fov, ratio, pres, loin) {
    var f = 1 / Math.tan(fov / 2), nf = 1 / (pres - loin);
    return [f / ratio, 0, 0, 0, 0, f, 0, 0, 0, 0, (loin + pres) * nf, -1, 0, 0, 2 * loin * pres * nf, 0];
  }
  function moins(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function vect(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norme(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function scal(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function regard(oeil, cible, haut) {
    var z = norme(moins(oeil, cible)), x = norme(vect(haut, z)), y = vect(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -scal(x, oeil), -scal(y, oeil), -scal(z, oeil), 1];
  }
  function mult(a, b) {
    var r = new Array(16);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
      r[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
    }
    return r;
  }
  function oeil() {
    var ca = Math.cos(cam.az), sa = Math.sin(cam.az), ce = Math.cos(cam.el), se = Math.sin(cam.el);
    return [cam.cible[0] + cam.d * ce * ca, cam.cible[1] + cam.d * ce * sa, cam.cible[2] + cam.d * se];
  }
  // Rotation d'angle t autour de l'axe a passant par o (charnière d'une porte), en matrice 4 × 4.
  function pivot(o, a, t) {
    var c = Math.cos(t), s = Math.sin(t), k = 1 - c, x = a[0], y = a[1], z = a[2];
    var R = [c + x * x * k, y * x * k + z * s, z * x * k - y * s, 0, x * y * k - z * s, c + y * y * k, z * y * k + x * s, 0,
             x * z * k + y * s, y * z * k - x * s, c + z * z * k, 0, 0, 0, 0, 1];
    var T = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, o[0], o[1], o[2], 1], Ti = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -o[0], -o[1], -o[2], 1];
    return new Float32Array(mult(T, mult(R, Ti)));
  }

  // ------------------------------------------------------------ dessin
  var attente = false, vueCourante = null, quandToucher = null, appui = null, enMouvement = false, finMouvement = null;
  var temps = [], baisseFaite = false;
  function dessiner() {
    attente = false;
    var t0 = performance.now();
    var w = toile.clientWidth, h = toile.clientHeight;
    // Pendant qu'on tourne, l'image est un peu moins fine : elle suit le doigt ; elle redevient nette au lâcher.
    var k = Math.min(window.devicePixelRatio || 1, Q.dpr) * (enMouvement ? Q.poursuite : 1);
    if (toile.width !== Math.round(w * k) || toile.height !== Math.round(h * k)) {
      toile.width = Math.round(w * k); toile.height = Math.round(h * k);
    }
    if (cartesAFaire) calculerCartes();
    gl.enableVertexAttribArray(aN);
    gl.viewport(0, 0, toile.width, toile.height);
    if (A.degrade) gl.clearColor(0, 0, 0, 0); else gl.clearColor(A.fond[0], A.fond[1], A.fond[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var o = oeil();
    // Champ vertical élargi en portrait, pour que la largeur tienne toujours dans l'écran.
    // cam.fov : champ horizontal de l'image du guide (la largeur de l'écran montre la même chose).
    var fov = cam.fov ? 2 * Math.atan(Math.tan(cam.fov / 2) * h / w)
      : w < h ? 2 * Math.atan(Math.tan(0.375) * h / w * 0.8) : 0.75;
    vueCourante = { o: o, fov: fov, w: w, h: h };
    var m = mult(perspective(fov, w / h, Math.max(cam.d / 200, cam.pres || 0.0005), cam.d * 6 + 40), regard(o, cam.cible, [0, 0, 1]));
    gl.uniformMatrix4fv(u.m, false, new Float32Array(m));
    gl.uniform3fv(u.oeil, o);
    gl.uniform3fv(u.sl, A.sl); gl.uniform3fv(u.soleilC, A.soleilC); gl.uniform3fv(u.cielH, A.cielH); gl.uniform3fv(u.cielB, A.cielB);
    gl.uniform1f(u.expo, A.expo); gl.uniform1f(u.coupe, coupeZ);
    gl.uniform3fv(u.fenP, A.fenP); gl.uniform3fv(u.fenN, A.fenN); gl.uniform3fv(u.fenC, A.fenC); gl.uniform1f(u.fenA, A.fenA);
    gl.uniform4fv(u.brume, [A.brume[0], A.brume[1], A.brume[2], 0]); gl.uniform3fv(u.brumeC, A.brumeC);
    gl.uniform1f(u.avecOmbre, cOmbre ? 1 : 0);
    gl.uniform1f(u.flou, flouUV);
    gl.uniform3fv(u.solc, modele.sol ? solc : [0, 0, A.solZ || 0]);
    if (cOmbre) {
      gl.uniformMatrix4fv(u.lum, false, new Float32Array(matLum));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cOmbre.tex); gl.uniform1i(u.ombre, 0);
    }
    gl.uniform1f(u.solOn, matSol ? 1 : 0); gl.uniform1f(u.solZ, A.solZ || 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, matSol ? cSol.tex : null); gl.uniform1i(u.solT, 1);
    if (matSol) gl.uniformMatrix4fv(u.solM, false, new Float32Array(matSol));
    gl.uniform1f(u.murOn, matMur ? 1 : 0); gl.uniform1f(u.murY, A.murY || 0);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, matMur ? cMur.tex : null); gl.uniform1i(u.murT, 2);
    if (matMur) gl.uniformMatrix4fv(u.murM, false, new Float32Array(matMur));
    gl.activeTexture(gl.TEXTURE0);
    function un(g) {
      gl.uniformMatrix4fv(u.mo, false, g.mo);
      gl.uniform3fv(u.c, g.couleur);
      gl.uniform4fv(u.mat, g.aspect);
      gl.uniform1f(u.alpha, g.alpha);
      if (aA >= 0) {
        if (g.ba) { gl.enableVertexAttribArray(aA); gl.bindBuffer(gl.ARRAY_BUFFER, g.ba); gl.vertexAttribPointer(aA, 1, gl.UNSIGNED_BYTE, true, 0, 0); }
        else { gl.disableVertexAttribArray(aA); gl.vertexAttrib1f(aA, 1); }
      }
      if (aL >= 0) { gl.enableVertexAttribArray(aL); gl.bindBuffer(gl.ARRAY_BUFFER, g.bl); gl.vertexAttribPointer(aL, 3, gl.FLOAT, false, 0, 0); }
      gl.bindBuffer(gl.ARRAY_BUFFER, g.bp); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.bn); gl.vertexAttribPointer(aN, 3, gl.BYTE, true, 0, 0);
      tracer(g);
    }
    var transparents = [];
    groupes.forEach(function (g) {
      if (!visible(g, false)) return;
      // Un mur du décor disparaît quand on passe derrière lui : on voit toujours le meuble.
      if (g.plan && g.plan[0] * o[0] + g.plan[1] * o[1] + g.plan[2] * o[2] + g.plan[3] < 0) return;
      if (g.plans && g.plans.some(function (p) { return p[0] * o[0] + p[1] * o[1] + p[2] * o[2] + p[3] < 0; })) return;
      if (g.alpha < 0.99) { transparents.push(g); return; }
      un(g);
    });
    if (transparents.length) {   // le verre, après le reste : on voit au travers
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      transparents.forEach(un);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    // Fluidité : si les images mettent trop de temps pendant qu'on tourne, on passe tout seul au niveau en dessous.
    if (enMouvement && choisi == null && !baisseFaite) {
      gl.finish(); temps.push(performance.now() - t0);
      if (temps.length >= 12) {
        var moy = temps.slice(-12).reduce(function (s, x) { return s + x; }, 0) / 12;
        if (moy > 45 && niveau > 0) { baisseFaite = true; qualite(niveau - 1, true); }
        temps = temps.slice(-12);
      }
    }
  }
  function redessiner() { if (!attente) { attente = true; requestAnimationFrame(dessiner); } }
  function bouger() {
    enMouvement = true;
    clearTimeout(finMouvement);
    finMouvement = setTimeout(function () { enMouvement = false; redessiner(); }, 140);
  }
  function qualite(n, auto) {
    niveau = Math.max(0, Math.min(2, n)); Q = NIVEAUX[niveau];
    if (!auto) { choisi = String(niveau); try { localStorage.setItem("aplomb-3d-qualite", choisi); } catch (e) { } }
    compiler(); preparerCartes(); redessiner();
    if (quandQualite) quandQualite(niveau);
  }
  var quandQualite = null;

  // ------------------------------------------------------------ portes qui s'ouvrent
  var ouverture = 0, anim = null;
  var portes = groupes.filter(function (g) { return g.ouvre || g.glisse; });
  function poserPortes(t) {
    ouverture = t;
    var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;   // départ et arrivée en douceur
    portes.forEach(function (g) {
      if (g.ouvre) g.mo = e > 0 ? pivot(g.ouvre.o, g.ouvre.a, g.ouvre.ang * e) : ID;
      else g.mo = e > 0 ? new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, (g.glisse.dx || 0) * e, (g.glisse.dy || 0) * e, 0, 1]) : ID;
    });
  }
  function animerPortes(vers, fini) {
    cancelAnimationFrame(anim);
    var debut = performance.now(), de = ouverture, duree = 900 * Math.abs(vers - de) + 1;
    function pas(t) {
      var x = Math.min(1, (t - debut) / duree);
      poserPortes(de + (vers - de) * x);
      cartesAFaire = Q.contact || x >= 1;   // en Économie, les ombres suivent seulement à l'arrivée
      dessiner();
      if (x < 1) anim = requestAnimationFrame(pas); else if (fini) fini();
    }
    anim = requestAnimationFrame(pas);
  }

  // ------------------------------------------------------------ gestes
  var doigts = {}, avant = null, dernierTap = 0;
  function etat() {
    var ids = Object.keys(doigts);
    if (ids.length === 1) { var a = doigts[ids[0]]; return { n: 1, x: a.x, y: a.y }; }
    var p = doigts[ids[0]], q = doigts[ids[1]];
    return { n: 2, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, e: Math.hypot(p.x - q.x, p.y - q.y) };
  }
  function glisser(dx, dy) {   // déplace la cible dans le plan de l'écran
    var o = oeil(), z = norme(moins(o, cam.cible)), x = norme(vect([0, 0, 1], z)), y = vect(z, x);
    var k = cam.d * 0.0016;
    for (var i = 0; i < 3; i++) cam.cible[i] += (-dx * x[i] + dy * y[i]) * k;
  }
  toile.addEventListener("pointerdown", function (e) {
    toile.setPointerCapture(e.pointerId);
    doigts[e.pointerId] = { x: e.clientX, y: e.clientY };
    avant = etat();
    appui = avant.n === 1 ? { x: e.clientX, y: e.clientY, t: Date.now() } : null;
    var t = Date.now();
    if (avant.n === 1 && t - dernierTap < 300) { cam = JSON.parse(JSON.stringify(depart)); redessiner(); }
    dernierTap = t;
  });
  toile.addEventListener("pointermove", function (e) {
    if (!doigts[e.pointerId]) return;
    doigts[e.pointerId] = { x: e.clientX, y: e.clientY };
    var maint = etat();
    if (avant && maint.n === avant.n) {
      if (maint.n === 1) {
        cam.az -= (maint.x - avant.x) * 0.008;
        cam.el = Math.max(-1.5, Math.min(1.5, cam.el + (maint.y - avant.y) * 0.008));
      } else {
        cam.d = Math.max(depart.d * 0.1, Math.min(30, cam.d * avant.e / Math.max(maint.e, 1)));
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
  // Le rayon qui part de l'œil et passe sous le doigt (x, y en pixels de la page dans le canevas).
  function rayon(x, y) {
    var v = vueCourante; if (!v) return null;
    var z = norme(moins(v.o, cam.cible)), ax = norme(vect([0, 0, 1], z)), ay = vect(z, ax);
    var t = Math.tan(v.fov / 2), nx = (x / v.w * 2 - 1) * t * v.w / v.h, ny = (1 - y / v.h * 2) * t;
    return { o: v.o, d: norme([-z[0] + ax[0] * nx + ay[0] * ny, -z[1] + ax[1] * nx + ay[1] * ny, -z[2] + ax[2] * nx + ay[2] * ny]) };
  }
  toile.addEventListener("pointerup", lever);
  toile.addEventListener("pointercancel", lever);
  toile.addEventListener("wheel", function (e) {
    e.preventDefault();
    cam.d = Math.max(depart.d * 0.1, Math.min(30, cam.d * Math.exp(e.deltaY * 0.001)));
    bouger(); redessiner();
  }, { passive: false });
  window.addEventListener("resize", redessiner);
  // La WebView peut perdre le contexte (appli en arrière-plan) : on recharge la page au retour.
  toile.addEventListener("webglcontextlost", function (e) { e.preventDefault(); });
  toile.addEventListener("webglcontextrestored", function () { location.reload(); });

  redessiner();
  return {
    etape: function (n) { etape = n; cartesAFaire = true; redessiner(); },
    // Toucher une pièce : fn(rayon) ; surligner(i) colore la pièce i (groupes marqués « piece »), -1 pour aucune.
    toucher: function (fn) { quandToucher = fn; },
    // Change de décor : r = { soleil, fond, ciel, fenetre, zone... } (la lumière suit le décor).
    decor: function (nom, r) { decorCourant = nom; ambiance(r); cartesAFaire = true; redessiner(); },
    // Les objets du décor (plantes, tableau, livres...) : on peut les enlever pour ne voir que le meuble.
    objets: function (oui) { objets = !!oui; cartesAFaire = true; redessiner(); },
    aDesObjets: function () { return groupes.some(function (g) { return g.objet && (!g.decor || g.decor === decorCourant); }); },
    // Portes : les ouvrir ou les fermer en douceur.
    aDesPortes: function () { return portes.length > 0; },
    portes: function (ouvrir, fini) { if (portes.length) animerPortes(ouvrir ? 1 : 0, fini); },
    qualite: function (n) { if (n == null) return niveau; qualite(n); },
    niveaux: function () { return NIVEAUX.map(function (q) { return q.nom; }); },
    quandQualite: function (fn) { quandQualite = fn; },
    surligner: function (i) {
      groupes.forEach(function (g) {
        if (!g.base) return;
        g.couleur = g.piece === i ? [g.base[0] * 0.45 + 0.55, g.base[1] * 0.45 + 0.79 * 0.55, g.base[2] * 0.45 + 0.24 * 0.55] : g.base;
      });
      redessiner();
    },
    vue: function (az, el) { cam.az = az; cam.el = el; redessiner(); },
    // Coupe : on ne dessine rien au-dessus de la hauteur z (mètres) ; null pour tout revoir.
    coupe: function (z) { coupeZ = z == null ? 1e4 : z; cartesAFaire = true; redessiner(); },
    // Visite : avancer (ou reculer) dans la direction du regard, à hauteur constante.
    avancer: function (m) { var ca = Math.cos(cam.az), sa = Math.sin(cam.az); cam.cible[0] -= ca * m; cam.cible[1] -= sa * m; redessiner(); },
    camera: function () { return JSON.parse(JSON.stringify(cam)); },
    // Une photo de la scène telle qu'elle est (aperçu d'un projet) : JPEG de w × h, cadrée comme l'écran.
    photo: function (w, h) {
      enMouvement = false; dessiner();
      var c = document.createElement("canvas"); c.width = w; c.height = h;
      var x = c.getContext("2d"), sw = toile.width, sh = toile.height, r = Math.max(w / sw, h / sh);
      if (A.degrade) {   // le ciel est dessiné par la page : on le repeint sous l'image
        var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, A.degrade[1]); gr.addColorStop(1, A.degrade[A.degrade.length - 1]);
        x.fillStyle = gr; x.fillRect(0, 0, w, h);
      }
      x.drawImage(toile, (w - sw * r) / 2, (h - sh * r) / 2, sw * r, sh * r);
      return c.toDataURL("image/jpeg", 0.8);
    },
    recentrer: function () { cam = JSON.parse(JSON.stringify(depart)); redessiner(); },
    // Ouvre une vue du guide sous son angle exact ; « touche deux fois » y ramène.
    aller: function (v) {
      depart = { az: v.az, el: v.el, d: v.d, cible: v.cible.slice(), fov: v.fov || 0, pres: v.pres || 0 };
      cam = JSON.parse(JSON.stringify(depart));
      if (v.etape) { etape = v.etape; cartesAFaire = true; }
      redessiner();
    }
  };
}
