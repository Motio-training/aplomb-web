// Film du tutoriel « Humidité et moisissures : trouver la cause » : la tache, la fenêtre, l'armoire et la porte sur un même mur, la salle d'eau à droite ; l'enquête, les essais, puis le nettoyage. Le scénario est fabriqué par un petit programme. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, BL = "plastique|#F4F2EC", PVC = "laque|#F4F3EF", CU = "laiton|#B9774A", PAP = "papier|#FBFAF5", CRAIE = "enduit|#F4F3EE", EAU = "verre|#A9D4E6", BOIS = "chene";
  function el(n, e) { E[n] = e; return n; }
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function b(n, sur, u, v, w, l, h, ep, mat, plus) { return el(n, Object.assign({ f: "boite", sur: sur, en: [u, v, w], l: l, h: h, ep: ep, mat: mat }, plus || {})); }
  function o(n, sur, id, en, plus) { return el(n, Object.assign({ f: "objet", b: id, sur: sur, en: en }, plus || {})); }
  function tube(n, sur, pts, d, mat, plus) { return el(n, Object.assign({ f: "tube", sur: sur, pts: pts, d: d, mat: mat }, plus || {})); }
  var gr = 7; function al(a, z) { gr = (gr * 16807) % 2147483647; return a + (z - a) * (gr / 2147483647); }

  // ------------------------------------------------------------ la tache : un voile gris vert, des points serrés au centre ; trois couronnes, du bord au centre
  var UT = 150, VT = 1340, PTS = [[], [], []], VOILE = [];
  [[430, 370, 0.2], [290, 250, 0.26], [150, 130, 0.3]].forEach(function (c, i) { VOILE.push(el("voile" + i, { f: "zone", rond: true, fait: true, sur: "mur", en: [UT + 8 * i, VT - 6 * i, 0.4 + i * 0.3], l: c[0], h: c[1], ep: 0.15, mat: "mur|#5B6350", opacite: c[2] })); });
  for (var i = 0; i < 96; i++) {
    var a = al(0, 6.283), r = Math.pow(al(0, 1), 0.75), k = r > 0.68 ? 0 : r > 0.36 ? 1 : 2;
    PTS[k].push(el("pt" + i, { f: "disque", sur: "mur", en: [UT + Math.cos(a) * r * 205, VT + Math.sin(a) * r * 175, 1.2], d: al(5, 12) + (1 - r) * al(4, 22), ep: 0.4, mat: "mat|" + ["#3F473B", "#4A5144", "#333B33"][i % 3] }));
  }
  el("savonne", { f: "zone", rond: true, sur: "mur", en: [UT, VT, 1.8], l: 470, h: 410, ep: 0.2, mat: "mur|#9C917B", opacite: 0.34 }); el("rince", { f: "zone", rond: true, sur: "mur", en: [UT, VT, 1.9], l: 500, h: 440, ep: 0.2, mat: "mur|#9C917B", opacite: 0.26 });

  // ------------------------------------------------------------ la fenêtre : le ciel, le dormant, le vantail qui pivote, l'entrée d'air au-dessus
  var F = [760, 1500, 950, 2040], VAN = [], AX = F[1] - 36, AW = 74;
  function m(n, u0, u1, v0, v1, w, ep, mat, plus) { return b(n, "mur", (u0 + u1) / 2, (v0 + v1) / 2, w, u1 - u0, v1 - v0, ep, mat, plus); }
  m("ciel", F[0], F[1], F[2], F[3], 0, 4, "mat|#CFE2EE");
  m("dg", F[0] - 30, F[0] + 30, F[2] - 30, F[3] + 30, 0, 50, PVC, { r: 3 }); m("dd", F[1] - 30, F[1] + 30, F[2] - 30, F[3] + 30, 0, 50, PVC, { r: 3 }); m("db", F[0] + 30, F[1] - 30, F[2] - 30, F[2] + 30, 0, 50, PVC); m("dh", F[0] + 30, F[1] - 30, F[3] - 30, F[3] + 90, 0, 50, PVC);
  m("tab", F[0] - 60, F[1] + 60, F[2] - 58, F[2] - 30, 0, 130, PVC, { r: 4 });
  function piv(n) { var e = E[n]; e.pivot = [AX - e.en[0], 0, AW - e.en[2]]; VAN.push(n); return n; }
  [m("vg", F[0] + 18, F[0] + 82, F[2] + 18, F[3] - 18, 26, 48, PVC), m("vd", F[1] - 82, F[1] - 18, F[2] + 18, F[3] - 18, 26, 48, PVC), m("vb", F[0] + 82, F[1] - 82, F[2] + 18, F[2] + 82, 26, 48, PVC), m("vh", F[0] + 82, F[1] - 82, F[3] - 82, F[3] - 18, 26, 48, PVC), m("vv", F[0] + 82, F[1] - 82, F[2] + 82, F[3] - 82, 44, 8, "verre|#DDEAEF"), m("vp", F[0] + 40, F[0] + 60, 1440, 1560, 74, 34, BL, { r: 6 })].forEach(piv);
  m("ea", 930, 1330, F[3] + 34, F[3] + 82, 50, 22, PVC, { r: 4 }); m("ean", 942, 1318, F[3] + 46, F[3] + 70, 72, 1, "mat|#1D1B18"); el("eal", { f: "grille", sur: "mur", en: [1130, F[3] + 58, 72.4], l: 5, h: 24, nu: 26, nv: 1, ep: 8, joint: 9, mat: PVC, fait: true });
  function fenetre(ang, d, dit) { return g("changer", { quoi: VAN, penche: [0, ang, 0], duree: d, dit: dit }); }

  // ------------------------------------------------------------ la porte et le jour dessous ; l'armoire et les points noirs qu'elle cachait
  m("po", -3040, -2210, 12, 2040, 0, 38, PVC, { r: 2 }); [[-2920, -2330, 1130, 1900], [-2920, -2330, 180, 980]].forEach(function (q, i) { m("pan" + i, q[0], q[1], q[2], q[3], 38, 5, PVC, { r: 3 }); });
  m("cg", -3110, -3040, 0, 2110, 0, 46, PVC); m("cd", -2210, -2140, 0, 2110, 0, 46, PVC); m("cht", -3040, -2210, 2040, 2110, 0, 46, PVC); b("jour", "sol", -2625, 962, 0.6, 826, 40, 0.6, "mat|#211D19"); tube("poig", "mur", [[-2290, 1040, 40], [-2290, 1040, 84], [-2400, 1040, 84]], 17, "inox|#C9CDD1");
  var ARM = [b("ar", "sol", -1500, 735, 0, 960, 520, 1950, BOIS, { r: 3 })];
  [-1, 1].forEach(function (s, i) { ARM.push(b("arp" + i, "sol", -1500 + s * 237, 466, 90, 470, 20, 1830, BOIS, { r: 2 }), tube("arb" + i, "sol", [[-1500 + s * 30, 448, 950], [-1500 + s * 30, 448, 1090]], 12, "acier|#8F9295")); });
  var DER = []; for (i = 0; i < 44; i++) DER.push(el("dr" + i, { f: "disque", sur: "mur", en: [-1500 + al(-400, 400), 180 + Math.pow(al(0, 1), 1.6) * 900, 0.6], d: al(8, 30), ep: 0.4, mat: "mat|" + ["#4A5144", "#5B6350"][i % 2] }));

  // ------------------------------------------------------------ la table au milieu de la pièce : l'hygromètre, les quatre dessins, les protections
  var TU = -350, TV = 150, TZ = 742;
  b("tab_p", "sol", TU, TV, TZ - 28, 1300, 620, 28, BOIS, { r: 4 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q, i) { b("tab_j" + i, "sol", TU + q[0] * 590, TV + q[1] * 250, 0, 50, 50, TZ - 28, BOIS, { r: 3 }); });
  o("hygro", "sol", "hygrometre", [TU - 520, TV - 120, TZ], { tourne: [0, 0, 20] });
  var CARTES = [0, 1, 2, 3].map(function (i) {
    var u = TU - 330 + i * 300, v = TV + 60, l = [], z = TZ + 1, w = z + 1.6;
    function c(n, e) { e.sur = "sol"; l.push(el("k" + i + n, e)); return n; }
    c("p", { f: "boite", en: [u, v, z], l: 260, h: 350, ep: 1.4, mat: PAP });
    c("m", { f: "boite", en: [u, v + 20, w], l: 220, h: 260, ep: 0.6, mat: "mur|#E3D9C4" }); c("s", { f: "boite", en: [u, v - 122, w], l: 220, h: 22, ep: 0.8, mat: BOIS });
    if (i === 0) { c("a", { f: "boite", en: [u, v - 72, w + 0.6], l: 219, h: 78, ep: 0.5, mat: "mur|#A4906C" }); c("b", { f: "tube", pts: [-105, -70, -35, 0, 35, 70, 105].map(function (x, j) { return [u + x, v - 34 + (j % 2 ? 5 : -3), w + 1.4]; }), d: 8, mat: CRAIE }); for (var j = 0; j < 9; j++) c("s" + j, { f: "disque", en: [u - 95 + j * 24, v - 50 + (j * 7) % 11, w + 1.1], d: 5 + (j * 5) % 6, ep: 0.6, mat: CRAIE }); }
    if (i === 1) { c("a", { f: "disque", en: [u + 34, v + 62, w + 0.6], d: 138, ep: 0.4, mat: "mur|#BCA984" }); c("a2", { f: "disque", en: [u + 26, v + 70, w + 1], d: 96, ep: 0.4, mat: "mur|#A08A62" }); for (j = 0; j < 12; j++) c("s" + j, { f: "boite", en: [u - 100 + (j * 37) % 200, v + 132 - (j * 53) % 215, w + 1.6], l: 3, h: 24, a: -18, ep: 0.5, mat: "mat|#4F8FB4" }); c("c", { f: "tube", pts: [[u + 60, v + 146, w + 1.6], [u + 48, v + 112, w + 1.6], [u + 66, v + 84, w + 1.6], [u + 50, v + 52, w + 1.6]], d: 3, mat: "mat|#4A4038" }); }
    if (i === 2) { c("a", { f: "disque", en: [u, v + 34, w + 0.6], d: 132, ep: 0.5, mat: "mur|#A98B5C" }); c("b", { f: "disque", en: [u, v + 34, w + 1.1], d: 118, ep: 0.5, mat: "mur|#D2C09C" }); c("c", { f: "tube", pts: [[u - 108, v + 34, w + 5], [u + 108, v + 34, w + 5]], d: 9, mat: CU }); c("d", { f: "disque", en: [u, v + 12, w + 2], d: 10, ep: 1, mat: "mat|#4F9CC4" }); c("e", { f: "disque", en: [u + 3, v - 14, w + 2], d: 8, ep: 1, mat: "mat|#4F9CC4" }); }
    if (i === 3) for (j = 0; j < 34; j++) { var x = Math.pow(al(0, 1), 1.7) * 120, y = Math.pow(al(0, 1), 1.7) * 120; c("s" + j, { f: "disque", en: [u - 105 + x, v + 145 - y, w + 0.8], d: al(4, 12), ep: 0.4, mat: "mat|#3A4238" }); }
    return l;
  });
  var EPI = [o("masque", "sol", "masque", [TU + 60, TV - 170, TZ], { cache: true }), o("gants", "sol", "gants_etanches", [TU + 330, TV - 140, TZ], { k: 0, ech: 0.7, cache: true }), o("lunettes", "sol", "lunettes", [TU - 180, TV - 170, TZ], { cache: true })];

  // ------------------------------------------------------------ l'essai du film : le carré, ses quatre bandes, les gouttes sur la face côté pièce
  var UF = -330, VF = 1350, BD = [[-166, -170, -166, 170], [166, -170, 166, 170], [-180, 164, 180, 164], [-180, -164, 180, -164]], GO = [];
  b("film", "mur", UF, VF, 1, 330, 330, 0.8, "laque|#F3F7F8", { cache: true });
  BD = BD.map(function (q, i) { return el("bd" + i, { f: "ruban", sur: "mur", pts: [[UF + q[0], VF + q[1], 2.2], [UF + q[2], VF + q[3], 2.2]], l: 38, ep: 0.5, mat: "papier|#D9C48C" }); });
  for (i = 0; i < 46; i++) GO.push(el("go" + i, { f: "tour", sur: "mur", en: [UF + al(-135, 135), VF + al(-135, 135), 1.8], profil: (function (q) { return [[0, q * 0.42], [q * 0.5, q * 0.36], [q * 0.85, q * 0.18], [q, 0]]; })(al(3, 7.5)), mat: "verre|#BFDDEA", cache: true }));

  // ------------------------------------------------------------ la salle d'eau : le lavabo, son siphon, sa bouche d'extraction ; le compteur et son robinet
  var UL = 2250, CP = 2950, VC = 640, ZE = 500;
  b("faience", "mur", 2560, 550, 0, 1300, 1100, 6, "ceramique|#DDE6E6"); el("carreaux", { f: "grille", sur: "mur", en: [2560, 550, 6], l: 197, h: 197, nu: 6, nv: 5, ep: 3, joint: 3, mat: "ceramique|#EEF2F0", fait: true });
  o("vasque", "sol", "meuble_vasque", [UL, 748, 880 - 561], { garde: "^(ceramique|chrome|plastique)", centre: false, tourne: [0, 0, 12.3] }); o("mit", "sol", "mitigeur", [UL - 10, 880, 879], { k: 5, tourne: [0, 0, -45] });
  [-1, 1].forEach(function (s, i) { b("cons" + i, "sol", UL + s * 330, 850, 760, 30, 290, 94, "laque|#E9E9E6", { r: 4 }); });
  tube("desc", "sol", [[UL + 4, 746, 818], [UL + 4, 746, 588]], 34, "chrome|#D9DCDF"); o("siph", "sol", "siphon_lavabo", [UL + 4, 791, ZE - 90], { tourne: [0, 0, 90] }); tube("evac", "sol", [[UL + 4, 860, ZE], [UL + 4, 992, ZE]], 34, "plastique|#EFEEEA");
  b("eau", "sol", UL + 4, 716, 822, 500, 280, 3, EAU, { cache: true, r: 1 }); el("jet", { f: "jet", sur: "sol", en: [UL - 10, 832, 0], pts: [[UL - 10, 832, 964], [UL - 10, 831, 890], [UL - 10, 829, 826]], d: 12 });
  o("lampe", "sol", "lampe", [UL - 250, 560, 0], { tourne: [0, 0, 60], cache: true }); b("papier", "sol", UL + 4, 770, ZE - 100, 110, 110, 0.8, PAP, { cache: true, a: 12 });
  el("vm1", { f: "tour", sur: "mur", en: [UL, 2180, 0], mat: BL, profil: [[62, 0], [84, 0], [85.5, 3], [84, 8], [74, 12], [62, 15], [57, 15], [53, 11], [52, 0]] }); el("vm2", { f: "tour", sur: "mur", en: [UL, 2180, 0], mat: BL, profil: [[0, 31], [16, 31], [30, 28], [40, 23], [44, 17], [40, 13], [20, 11], [7, 10], [7, 0]] }); el("vm3", { f: "disque", sur: "mur", en: [UL, 2180, 0.4], d: 106, ep: 1, mat: "mat|#26231F" });
  [30, 150, 270].forEach(function (a, i) { b("vmr" + i, "mur", UL + 30 * Math.cos(a * Math.PI / 180), 2180 + 30 * Math.sin(a * Math.PI / 180), 1, 46, 5, 6, BL, { a: a }); });
  b("feuille", "mur", UL + 8, 2150, 32, 150, 210, 0.8, PAP, { cache: true, a: 4 });
  tube("alim", "mur", [[CP - 330, 240, 40], [CP - 330, VC, 40], [CP + 330, VC, 40], [CP + 330, 240, 40]], 22, CU); o("arret", "mur", "robinet_arret", [CP - 190, VC - 14, 14]);
  el("c1", { f: "tour", sur: "mur", en: [CP + 60, VC, 14], mat: "laiton|#B08D3E", profil: [[0, 0], [44, 0], [50, 6], [50, 40], [58, 48], [58, 62], [52, 66], [0, 66]] }); el("c2", { f: "disque", sur: "mur", en: [CP + 60, VC, 80], d: 98, ep: 2, mat: "laque|#F7F7F4" });
  [-1, 1].forEach(function (s, i) { tube("cr" + i, "mur", [[CP + 60 + s * 44, VC, 40], [CP + 60 + s * 86, VC, 40]], 34, "laiton|#B08D3E"); });
  [0, 1, 2, 3, 4].forEach(function (k) { b("cc" + k, "mur", CP + 32 + k * 14, VC + 18, 82, 12, 17, 1, k > 2 ? "laque|#B3261E" : "laque|#22252A", { r: 0.4 }); });
  b("aig", "mur", CP + 60, VC - 20, 83, 3, 22, 1, "laque|#B3261E", { pivot: [0, -9, 0] }); el("aigc", { f: "disque", sur: "mur", en: [CP + 60, VC - 29, 82], d: 34, ep: 0.8, mat: "laque|#E4E6E4" });

  // ------------------------------------------------------------ le nettoyage : deux seaux, le savon, l'éponge propre, le chiffon, le sac
  var NET = [o("seau1", "sol", "seau", [-150, 640, 0], { cache: true }), o("seau2", "sol", "seau", [470, 640, 0], { cache: true }), el("eau1", { f: "disque", sur: "sol", en: [-150, 640, 178], d: 252, ep: 2, mat: "verre|#DDE9E2", cache: true }), el("eau2", { f: "disque", sur: "sol", en: [470, 640, 178], d: 252, ep: 2, mat: EAU, cache: true }), o("savon", "sol", "savon", [140, 560, 0], { cache: true })];
  o("sac", "sol", "sac_poubelle", [930, 470, 0], { cache: true }); var JETE = [o("epj", "sol", "eponge", [690, 330, 0], { cache: true }), o("chj", "sol", "essuie_tout", [560, 480, 0], { k: 1, ech: 0.5, cache: true })];

  var LARGE = { sur: "mur", vers: [150, 1050, 200], large: 3300, az: -16, el: 10 }, TACHE = { sur: "mur", vers: [UT, VT, 0], large: 900, az: -18, el: 4 }, CART = { sur: "sol", vers: [TU + 120, TV + 40, TZ], large: 1250, az: -14, el: 56 }, FEN = { sur: "mur", vers: [900, 1450, 160], large: 1900, az: -22, el: 8 };
  function carte(i, dit) { return [g("changer", { quoi: CARTES[i], pos: [0, -30, 90], duree: 0.9, dit: dit }), g("attendre", { duree: 1.6 }), g("changer", { quoi: CARTES[i], pos: [0, 0, 0], duree: 0.7 })]; }
  function frotter(k, r1, r2) { var p = [], t; for (t = 0; t <= 28; t++) { var q = r1 + (r2 - r1) * t / 28; p.push([UT + Math.cos(t * 0.72 + k) * q, VT + Math.sin(t * 0.72 + k) * q * 0.85, 2]); } return p; }
  Film.definir("humidite-moisissures", {
    titre: "Humidité et moisissures : trouver la cause",
    lieu: { sorte: "piece", sur: "mur", mur: "mur|#DED6C6", sol: "parquet|#B98F5E", larg: 6700, prof: 3000 },
    elements: E,
    etapes: [
      { titre: "Lire la tache", gestes: [
        g("cadre", LARGE), g("attendre", { duree: 2.4 }),
        g("cadre", TACHE), g("controler", { avec: "metre", sur: "mur", en: [UT - 250, VT - 215, 2], angle: 0, long: 480, duree: 3, dit: "Photographie chaque tache, avec un mètre à côté." }),
        g("cadre", { sur: "mur", vers: [500, 1250, 100], large: 2300, az: -20, el: 6 }), g("attendre", { duree: 3, dit: "Note sa place : mur extérieur ou intérieur, bas, milieu ou plafond, près de l'eau ou d'une fenêtre." }), g("attendre", { duree: 2.4, dit: "Regarde de l'autre côté du mur." }),
        g("cadre", Object.assign({}, TACHE, { large: 620 })), g("attendre", { duree: 2.4, dit: "Touche le mur du dos de la main : froid et sec, ou vraiment mouillé." }),
        g("cadre", CART), g("poser", { quoi: CARTES[0].concat(CARTES[1], CARTES[2], CARTES[3]), ensemble: true, de: [0, -300, 60], duree: 1.4, dit: "Compare avec les quatre dessins et écris ta première idée." }), g("attendre", { duree: 3 })
      ] },
      { titre: "Mesurer l'air", gestes: [
        g("cadre", { sur: "sol", vers: [TU + 100, 300, TZ + 250], large: 2600, az: -18, el: 14 }), g("poser", { quoi: "hygro", de: [0, -200, 160], duree: 1.6, dit: "Pose l'hygromètre au milieu de la pièce, loin du radiateur et de la fenêtre." }),
        g("cadre", { sur: "sol", vers: [TU - 520, TV - 120, TZ + 26], large: 260, az: -6, el: 12 }), g("attendre", { duree: 3, dit: "Relève matin et soir, dans deux pièces." }), g("attendre", { duree: 2.6, dit: "Note aussi ce qui s'est passé : douche, lessive, pluie, fenêtre ouverte." }),
        g("cadre", FEN), fenetre(78, 2.4, "Ouvre en grand dix minutes et regarde de combien le chiffre descend."), g("attendre", { duree: 2.4 }), fenetre(0, 1.8)
      ] },
      { titre: "Faire l'essai du film", gestes: [
        g("changer", { quoi: "film", alpha: 0.3, duree: 0.02 }),
        g("cadre", { sur: "mur", vers: [-120, 1350, 0], large: 1150, az: -20, el: 4 }), g("attendre", { duree: 1.8, dit: "Choisis un endroit propre, juste à côté de la tache." }), g("poser", { quoi: "film", de: [0, -60, 200], duree: 1.6, dit: "Scotche le carré de film sur ses quatre bords, sans ouverture." }),
        g("cadre", { sur: "mur", vers: [UF, VF, 0], large: 600, az: -24, el: 6 })].concat(BD.map(function (n) { return g("changer", { quoi: n, part: 1, duree: 0.9 }); }), [
        g("attendre", { duree: 3, dit: "Attends deux jours, chauffage normal." }), g("poser", { quoi: GO, ensemble: true, de: [0, 0, 0], duree: 0.05 }),
        g("cadre", { sur: "mur", vers: [UF, VF, 0], large: 360, az: -38, el: 10 }), g("attendre", { duree: 2.6, dit: "Regarde d'abord la face côté pièce." }), g("changer", { quoi: ["film"].concat(BD, GO), pos: [0, -40, 180], duree: 1.6, dit: "Puis décolle et regarde l'autre." }), g("attendre", { duree: 1.6 }), g("changer", { quoi: ["film"].concat(BD, GO), pos: [0, -260, 420], duree: 1.2 }), g("changer", { quoi: ["film"].concat(BD, GO), alpha: 0, duree: 0.2 })
      ]) },
      { titre: "Chercher une fuite", gestes: [
        g("cadre", { sur: "mur", vers: [CP - 60, VC, 60], large: 700, az: -18, el: 6 }), g("attendre", { duree: 3, dit: "Le soir, ferme tous les robinets et les machines, et note le compteur, petit cadran compris." }),
        g("cadre", { sur: "mur", vers: [CP + 60, VC, 80], large: 200, az: -10, el: 4 }), g("attendre", { duree: 2.6, dit: "Le matin, relis-le avant d'ouvrir l'eau." }),
        g("cadre", { sur: "sol", vers: [UL, 700, 760], large: 1300, az: -22, el: 16 }), g("poser", { quoi: "lampe", de: [-200, -300, 100], duree: 1.2 }), g("montrer", { quoi: "eau" }), g("couler", { quoi: "jet", duree: 2.6, dit: "Remplis puis vide évier, lavabo et douche, une lampe braquée sur les tuyaux." }), g("changer", { quoi: "eau", pos: [0, 0, 34], duree: 1.6 }), g("changer", { quoi: "eau", pos: [0, 0, -16], duree: 1.4 }), g("changer", { quoi: "eau", alpha: 0, duree: 0.2 }),
        g("cadre", { sur: "sol", vers: [UL + 10, 780, ZE], large: 560, az: -26, el: 12 }), g("poser", { quoi: "papier", de: [0, -260, -40], duree: 1.2, dit: "Passe un papier sec sous chaque raccord : il se tache avant que l'œil voie la goutte." }), g("changer", { quoi: "papier", pos: [0, 80, 60], duree: 1.2 }), g("attendre", { duree: 1.2 }), g("retirer", { quoi: "papier", vers: [0, -260, 0], duree: 0.8 }),
        g("cadre", FEN), g("attendre", { duree: 3, dit: "Regarde le toit et les gouttières depuis le sol, un jour de pluie." }),
        g("cadre", { sur: "mur", vers: [CP - 120, VC, 60], large: 460, az: -20, el: 8 }), g("changer", { quoi: "aig", penche: [0, 0, -150], duree: 2 }), g("tourner", { quoi: "arret", angle: 90, duree: 2.2, dit: "Si le compteur a bougé, coupe l'eau au robinet d'arrêt." })
      ] },
      { titre: "Vérifier l'air qui circule", gestes: [
        g("cadre", { sur: "mur", vers: [UL, 2140, 0], large: 620, az: -24, el: -6 }), g("poser", { quoi: "feuille", de: [0, -120, 260], duree: 1.8, dit: "Tiens une feuille devant chaque bouche : elle doit rester collée." }), g("attendre", { duree: 2.4 }), g("retirer", { quoi: "feuille", vers: [0, -120, 260], duree: 0.8 }),
        g("cadre", { sur: "mur", vers: [1130, F[3] + 20, 60], large: 720, az: -26, el: -4 }), g("attendre", { duree: 3, dit: "Regarde les entrées d'air des fenêtres : ni bouchées, ni peintes, ni recouvertes d'un rideau." }),
        g("cadre", { sur: "mur", vers: [-2500, 60, 60], large: 520, az: -20, el: 10 }), g("controler", { avec: "metre", sur: "mur", en: [-2480, 2, 48], angle: 90, long: 90, duree: 2.4, dit: "Vérifie qu'un doigt passe sous les portes." }),
        g("cadre", { sur: "sol", vers: [-1150, 760, 850], large: 2300, az: 44, el: 16 }), g("changer", { quoi: ARM, pos: [0, -620, 0], duree: 2.6, dit: "Décolle les gros meubles des murs extérieurs : 3 cm au moins." }), g("attendre", { duree: 2 }), g("changer", { quoi: ARM, pos: [0, -110, 0], duree: 1.6 })
      ] },
      { titre: "Conclure", gestes: [g("cadre", CART)].concat(carte(0, "Bande basse, bord blanc poudreux, mur mouillé au toucher : l'eau monte du sol."), carte(1, "Tache sur un mur extérieur, plus forte après la pluie : infiltration."), carte(2, "Auréole nette, loin des coins froids, ou compteur qui tourne : fuite."), carte(3, "Points noirs dans les angles, autour des fenêtres, derrière les meubles : condensation."), [
        g("cadre", TACHE), g("attendre", { duree: 2.4, dit: "Traite la cause avant de nettoyer, sinon tu recommenceras." })]) },
      { titre: "Nettoyer sans risque", gestes: [
        g("cadre", FEN), fenetre(78, 1.8, "Ferme la porte de la pièce, ouvre la fenêtre, équipe-toi."),
        g("cadre", { sur: "sol", vers: [TU + 70, TV - 160, TZ + 20], large: 900, az: -14, el: 38 }), g("changer", { quoi: CARTES[0].concat(CARTES[1], CARTES[2], CARTES[3]), alpha: 0, duree: 0.3 }), g("poser", { quoi: EPI, ensemble: true, de: [0, -240, 80], duree: 1.4 }), g("attendre", { duree: 1.6 }),
        g("poser", { quoi: NET, ensemble: true, de: [0, 0, 0], duree: 0.05 }), g("cadre", { sur: "mur", vers: [UT, 900, 200], large: 1700, az: -16, el: 10 }), g("attendre", { duree: 1.4 }),
        g("cadre", TACHE), g("essuyer", { avec: "eponge", quoi: "savonne", depose: true, sens: "u", passes: 1, dit: "Humidifie la tache avec l'éponge savonneuse, sans gratter à sec." }),
        g("suivre", { avec: "eponge", sur: "mur", pts: frotter(0, 215, 160), duree: 2.6, dit: "Frotte du bord propre vers le centre, en retournant l'éponge." }), g("changer", { quoi: PTS[0].concat(VOILE[0]), alpha: 0, duree: 0.8 }), g("suivre", { avec: "eponge", sur: "mur", pts: frotter(1, 150, 85), duree: 2.2 }), g("changer", { quoi: PTS[1].concat(VOILE[1]), alpha: 0, duree: 0.8 }), g("suivre", { avec: "eponge", sur: "mur", pts: frotter(2, 75, 10), duree: 1.8 }), g("changer", { quoi: PTS[2].concat(VOILE[2]), alpha: 0, duree: 0.8 }),
        g("essuyer", { avec: "eponge", quoi: "rince", depose: true, sens: "u", passes: 1, dit: "Rince avec la deuxième éponge et l'eau claire, puis essuie." }), g("essuyer", { avec: "chiffon", quoi: "rince", sens: "v", passes: 1, dit: "Sèche la surface tout de suite : chiffon, puis fenêtre ouverte." }), g("changer", { quoi: ["rince", "savonne"], alpha: 0, duree: 1.2 }),
        g("cadre", { sur: "sol", vers: [640, 470, 160], large: 1250, az: -10, el: 26 }), g("montrer", { quoi: "sac" }), g("poser", { quoi: JETE, ensemble: true, de: [0, 60, 200], duree: 0.9 }), g("changer", { quoi: JETE, pos: [260, 60, 300], duree: 1.2, dit: "Ferme éponges et chiffons dans le sac." }), g("changer", { quoi: JETE, pos: [290, 60, 150], alpha: 0, duree: 0.6 })
      ] },
      { titre: "Surveiller", gestes: [
        g("changer", { quoi: NET.concat(["sac"]), alpha: 0, duree: 0.02 }),
        g("cadre", FEN), g("attendre", { duree: 3, dit: "Aère au moins dix minutes par jour, même en hiver, et pendant la douche et la cuisine." }), fenetre(0, 1.8),
        g("cadre", { sur: "sol", vers: [TU - 520, TV - 120, TZ + 26], large: 300, az: -6, el: 12 }), g("attendre", { duree: 2.6, dit: "Garde une chaleur régulière." }),
        g("cadre", TACHE), g("controler", { avec: "metre", sur: "mur", en: [UT - 250, VT - 215, 2], angle: 0, long: 480, duree: 3, dit: "Reprends la photo chaque semaine, du même endroit." }), g("cadre", LARGE), g("attendre", { duree: 2 })
      ] }
    ]
  });
})();
