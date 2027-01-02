// Le film du tutoriel « Poser un plafond suspendu en placo » : une pièce de 4 m × 3 m (12 m²), des solives tous les 50 cm,
// dessous à 2,60 m, plafond fini à 2,50 m. Le scénario est fabriqué par un petit programme. C'est un aperçu des étapes
// (7 à 8 minutes) : chaque geste une fois, la suite en accéléré ou d'un coup.
(function () {
  var E = {}, etapes = [];
  var SOLIVES = [-1500, -1000, -500, 0, 500, 1000, 1500];   // axes des solives, le long de u
  var LIGNES = [-500, 0, 500, 1000, 1500];                   // lignes de fourrures (v du plafond), tous les 50 cm depuis le mur du fond
  var TRAIT = 2512.5, WS = 200, WF = 287.5, WP = 300;        // le trait de niveau ; sous le plafond : dessous des solives, des fourrures, des plaques
  var BOIS = "resineux|#B88E5C", PLAQUE = "papier|#EEE9DB", ENDUIT = "enduit|#F2EFE6", SEC = "enduit|#FAF8F2", ACIER = "acier|#9BA0A4", NOIR = "acier|#2C2C2C";
  // Pour le mètre, ce scénario donne le point où s'accroche le ruban : le moteur, lui, attend le milieu de la mesure.
  function g(nom, o) {
    o = Object.assign({ g: nom }, o || {});
    if (nom === "tenir" && o.avec === "metre" && o.long) { var a = (o.angle || 0) * Math.PI / 180; o.en = [o.en[0] + Math.cos(a) * o.long / 2, o.en[1] + Math.sin(a) * o.long / 2].concat(o.en.length > 2 ? [o.en[2]] : []); }
    return o;
  }
  function etape(titre, gestes) { etapes.push({ titre: titre, gestes: gestes }); }
  function plusieurs(n, f) { var l = []; for (var i = 0; i < n; i++) l = l.concat(f(i)); return l; }

  // La joue droite de chaque solive : on y visse les suspentes. u comme le v du sol, v la hauteur.
  var SUP = {};
  SOLIVES.forEach(function (x, i) { SUP["j" + i] = { o: [x + 31.5, -1000, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0], main: [-0.3, -0.954], vue: [46, -36] }; });

  // ------------------------------------------------------------ la pièce avant les travaux
  SOLIVES.forEach(function (x, i) { E["solive" + i] = { f: "boite", sur: "plafond", en: [x, 500], l: 63, h: 3000, ep: WS, mat: BOIS }; });
  E.cable = { f: "tube", sur: "plafond", pts: [[0, 250, WS], [0, 250, 240], [16, 250, 282]], en: [0, 250, 240], d: 9, mat: "plastique|#E6E3DC" };
  E.dj1 = { f: "objet", b: "disjoncteur_modulaire", sur: "mur_g", en: [-1318, 1500], debout: true };
  E.dj2 = { f: "objet", b: "disjoncteur_modulaire", sur: "mur_g", en: [-1300, 1500], debout: true };
  E.dj3 = { f: "objet", b: "disjoncteur_modulaire", sur: "mur_g", en: [-1282, 1500], debout: true };
  E.bloqueur = { f: "objet", b: "cadenas", k: 0, sur: "mur_g", en: [-1300, 1540, 70], debout: true };
  E.cadenas = { f: "objet", b: "cadenas", k: 1, sur: "mur_g", en: [-1300, 1470, 72], debout: true };
  E.carton = { f: "objet", b: "carton_haut", sur: "sol", en: [1300, 300] };
  E.cartons = { f: "grille", sur: "sol", en: [0, -500], l: 1000, h: 1000, nu: 4, nv: 3, ep: 3, joint: 0, mat: "papier|#B8976B" };
  E.bache = { f: "boite", sur: "sol", en: [0, -500, 3], l: 3960, h: 2960, ep: 1.5, mat: "plastique|#CBD5DA" };
  E.scotch = { f: "ruban", sur: "sol", pts: [[-1960, -1960, 4.8], [1960, -1960, 4.8], [1960, 960, 4.8], [-1960, 960, 4.8], [-1960, -1960, 4.8]], l: 48, ep: 0.3, mat: "papier|#D9BE84" };
  E.tr1 = { f: "objet", b: "treteaux", k: 0, sur: "sol", en: [-800, -1300, 5], tourne: [0, 0, 90] };
  E.tr2 = { f: "objet", b: "treteaux", k: 1, sur: "sol", en: [800, -1300, 5], tourne: [0, 0, 90] };
  E.plateau = { f: "boite", sur: "sol", en: [0, -1300, 741], l: 2600, h: 900, ep: 18, mat: "resineux|#D8BC8C" };
  E.clou1 = { f: "vis", sur: "plafond", en: [-500, 300, WS + 16], d: 3.2, long: 45, mat: ACIER, la: true };
  E.clou2 = { f: "vis", sur: "plafond", en: [-500, 520, WS + 12], d: 3.2, long: 45, mat: ACIER, la: true };
  E.croquis = { f: "objet", b: "crayon_papier", sur: "sol", en: [-700, -1300, 759] };
  var PLAT = 759;   // le dessus du plateau des tréteaux

  // ------------------------------------------------------------ le niveau
  E.hfinie = { f: "trait", sur: "mur", pts: [[-160, 2500], [160, 2500]] };
  E.perche = { f: "objet", b: "perche_laser", sur: "sol", en: [500, -600, 5] };
  E.laser = { f: "objet", b: "laser", k: 1, sur: "sol", en: [500, -690, 2440] };
  E.las_f = { f: "trait", sur: "mur", pts: [[-2000, 2512], [2000, 2512]], l: 3, couleur: "#35C55A" };
  E.las_g = { f: "trait", sur: "mur_g", pts: [[-2000, 2512], [1000, 2512]], l: 3, couleur: "#35C55A" };
  E.las_d = { f: "trait", sur: "mur_d", pts: [[-1000, 2512], [2000, 2512]], l: 3, couleur: "#35C55A" };
  var REP_F = [-1985, -1000, 0, 1000, 1985], REP_G = [985, 0, -1000, -1985], REP_D = [-985, 0, 1000, 1985];
  REP_F.forEach(function (u, i) { E["rep_f" + i] = { f: "trait", sur: "mur", pts: [[u, 2494], [u, 2530]] }; });
  REP_G.forEach(function (u, i) { E["rep_g" + i] = { f: "trait", sur: "mur_g", pts: [[u, 2494], [u, 2530]] }; });
  REP_D.forEach(function (u, i) { E["rep_d" + i] = { f: "trait", sur: "mur_d", pts: [[u, 2494], [u, 2530]] }; });
  E.fil_f = { f: "tube", sur: "mur", pts: [[-1975, 2512, 3], [1975, 2512, 3]], en: [0, 2512, 3], d: 1.8, mat: "tissu|#2D5DB0" };
  E.bleu_f = { f: "trait", sur: "mur", pts: [[-2000, 2512], [2000, 2512]], l: 2.5, couleur: "#2D5DB0" };
  E.bleu_g = { f: "trait", sur: "mur_g", pts: [[-2000, 2512], [1000, 2512]], l: 2.5, couleur: "#2D5DB0" };
  E.bleu_d = { f: "trait", sur: "mur_d", pts: [[-1000, 2512], [2000, 2512]], l: 2.5, couleur: "#2D5DB0" };

  // ------------------------------------------------------------ les rails de rive
  function rail(sur, u, long) { return { f: "objet", b: "rail_r3028", k: 0, sur: sur, en: [u, TRAIT], long: long, ancre: [0.5, 0, 0], metal: 0.3 }; }
  E.rail_f1 = rail("mur", -495, 3000); E.rail_f2 = rail("mur", 1500, 990);
  E.rail_g = rail("mur_g", -515, 2960); E.rail_d = rail("mur_d", 515, 2960);
  E.rail_a1 = { f: "objet", b: "rail_r3028", k: 0, sur: "plafond", en: [-495, 2000, WF], long: 3000, tourne: [90, 0, 0], ancre: [0.5, 1, 1] };
  E.rail_a2 = { f: "objet", b: "rail_r3028", k: 0, sur: "plafond", en: [1500, 2000, WF], long: 990, tourne: [90, 0, 0], ancre: [0.5, 1, 1] };
  E.rc_a = { f: "objet", b: "rail_r3028", k: 0, sur: "sol", en: [-1005, -1300, PLAT], long: 990, metal: 0.3 };
  E.rc_b = { f: "objet", b: "rail_r3028", k: 0, sur: "sol", en: [495, -1300, PLAT], long: 2010, metal: 0.3 };
  var FIX_F = [-1900, -1425, -950, -475, 0, 475, 950, 1100, 1500, 1900], FIX_G = [865, 405, -55, -515, -975, -1435, -1895], FIX_D = FIX_G.map(function (u) { return -u; });
  function fixation(p, sur, u, i) {
    E["t" + p + i] = { f: "trou", sur: sur, en: [u, TRAIT + 10, 1], d: 6 };
    E["c" + p + i] = { f: "cheville", sur: sur, en: [u, TRAIT + 10, 1], d: 6, long: 32, mat: "plastique|#8E9194" };
    E["v" + p + i] = { f: "vis", sur: sur, en: [u, TRAIT + 10, 1.5], d: 4, long: 40, mat: ACIER };
  }
  FIX_F.forEach(function (u, i) { fixation("f", "mur", u, i); }); FIX_G.forEach(function (u, i) { fixation("g", "mur_g", u, i); }); FIX_D.forEach(function (u, i) { fixation("d", "mur_d", u, i); });

  // ------------------------------------------------------------ le tracé des fourrures et des suspentes
  LIGNES.forEach(function (L, k) {
    E["mg" + k] = { f: "trait", sur: "mur_g", pts: [[-L, 2470], [-L, 2510]], l: 3 };
    E["md" + k] = { f: "trait", sur: "mur_d", pts: [[L, 2470], [L, 2510]], l: 3 };
    SOLIVES.forEach(function (x, i) { E["m" + k + "_" + i] = { f: "trait", sur: "plafond", pts: [[x - 30, L, WS + 0.4], [x + 30, L, WS + 0.4]], l: 3 }; });
  });
  E.ficelle = { f: "tube", sur: "plafond", pts: [[-1990, LIGNES[0], WS + 1.2], [1990, LIGNES[0], WS + 1.2]], en: [0, LIGNES[0], WS + 1.2], d: 1.8, mat: "tissu|#F2EEE2" };
  // Les solives qui portent une suspente, ligne par ligne : la première et la dernière à 50 cm des murs, 1 m entre deux,
  // et une de plus près du raccord, qui change de côté d'une ligne à l'autre.
  function portent(k) { return k % 2 ? [0, 1, 2, 4, 6] : [0, 2, 4, 5, 6]; }
  function provisoire(k) { return k % 2 ? 4 : 2; }
  LIGNES.forEach(function (L, k) { portent(k).forEach(function (i) {
    var x = SOLIVES[i], c = [x, L + 60, WS + 0.4];
    E["x" + k + "_" + i + "a"] = { f: "trait", sur: "plafond", pts: [[c[0] - 24, c[1] - 24, c[2]], [c[0] + 24, c[1] + 24, c[2]]], l: 3 };
    E["x" + k + "_" + i + "b"] = { f: "trait", sur: "plafond", pts: [[c[0] - 24, c[1] + 24, c[2]], [c[0] + 24, c[1] - 24, c[2]]], l: 3 };
  }); });

  // ------------------------------------------------------------ l'ossature : fourrures, raccords, suspentes
  var BAS = 6;   // avant le réglage, les fourrures pendent de quelques millimètres
  function fourrure(sur, u, v, w, long) { return { f: "objet", b: "fourrure_f530", k: 0, sur: sur, en: [u, v, w], long: long, tourne: sur === "plafond" ? [180, 0, 0] : null, ancre: sur === "plafond" ? [0.5, 0.5, 1] : null, metal: 0.3 }; }
  LIGNES.forEach(function (L, k) {
    var pair = k % 2 === 0;
    E["fa" + k] = fourrure("plafond", pair ? -490 : 490, L, WF + BAS, 3000);
    E["fb" + k] = fourrure("plafond", pair ? 1500 : -1500, L, WF + BAS, 980);
    E["ec" + k] = { f: "objet", b: "raccord_f530", sur: "plafond", en: [pair ? 1010 : -1010, L, WF + BAS - 1.5], tourne: [180, 0, 0], ancre: [0.5, 0.5, 1], metal: 0.3 };
    portent(k).forEach(function (i) {
      var n = k + "_" + i;
      E["su" + n] = { f: "objet", b: "suspente_plate", sur: "j" + i, en: [-L, 2515], ancre: [0.5, 0, 0], metal: 0.3 };
      E["vs" + n + "a"] = { f: "vis", sur: "j" + i, en: [-L, 2722, 2], d: 4.2, long: 30, mat: ACIER };
      E["vs" + n + "b"] = { f: "vis", sur: "j" + i, en: [-L, 2640, 2], d: 4.2, long: 30, mat: ACIER };
    });
  });
  E.fc_a = fourrure("sol", -1010, -1300, PLAT, 980); E.fc_b = fourrure("sol", 490, -1300, PLAT, 2020);
  E.cord7 = { f: "tube", sur: "plafond", pts: [[-1990, LIGNES[0], WF + 1.9], [1990, LIGNES[0], WF + 1.9]], en: [0, LIGNES[0], WF + 1.9], d: 1.8, mat: "tissu|#2D5DB0" };

  // ------------------------------------------------------------ l'électricité et l'isolant
  E.gaine1 = { f: "tube", sur: "plafond", pts: [[-960, -1000, 110], [-960, 180, 110], [-900, 250, 150], [-760, 250, 190], [-720, 290, 250], [-760, 250, 270]], en: [-900, 0, 0], d: 20, mat: "plastique|#9AA0A6" };
  E.gaine2 = { f: "tube", sur: "plafond", pts: [[540, -1000, 110], [540, 180, 110], [600, 250, 150], [740, 250, 190], [780, 290, 250], [740, 250, 270]], en: [600, 0, 0], d: 20, mat: "plastique|#9AA0A6" };
  E.capot1 = { f: "objet", b: "capot_spot", sur: "plafond", en: [-750, 250, WF - 145], tourne: [180, 0, 0], ancre: [0.5, 0.5, 1] };
  E.capot2 = { f: "objet", b: "capot_spot", sur: "plafond", en: [750, 250, WF - 145], tourne: [180, 0, 0], ancre: [0.5, 0.5, 1] };
  E.renfort = { f: "boite", sur: "plafond", en: [250, 750, WS], l: 580, h: 150, ep: 27, mat: "resineux|#D2B080" };
  [[0, 715], [0, 785], [500, 715], [500, 785]].forEach(function (p, i) { E["vr" + i] = { f: "vis", sur: "plafond", en: [p[0], p[1], WS + 27.5], d: 5, long: 70, mat: ACIER }; });
  var ISO = [];
  for (var bi = 0; bi < 6; bi++) [-250, 1250].forEach(function (v, j) { var n = "iso" + bi + "_" + j; ISO.push(n); E[n] = { f: "boite", sur: "plafond", en: [-1250 + bi * 500, v, 208], l: 430, h: 1480, ep: 60, mat: "tissu|#E4C968", r: 12 }; });

  // ------------------------------------------------------------ les plaques et leurs vis
  // Quatre rangs en travers des fourrures ; les bouts de plaque tombent sur une fourrure, en quinconce d'un rang à l'autre.
  var RANGS = [[-1997, -800], [-800, 400], [400, 1600], [1600, 1997]], COUPES = [1500, 500, 1500, 500], PIECES = [];
  RANGS.forEach(function (r, i) {
    [[-997, COUPES[i]], [COUPES[i], 1997]].forEach(function (v, j) {
      var n = "p" + (i + 1) + (j ? "b" : "a"), u0 = r[0] + (i ? 1.5 : 0), u1 = r[1] - (i < 3 ? 1.5 : 0), v0 = v[0] + (j ? 1.5 : 0), v1 = v[1] - (j ? 0 : 1.5);
      E[n] = { f: "boite", sur: "plafond", en: [(u0 + u1) / 2, (v0 + v1) / 2, WF], l: u1 - u0, h: v1 - v0, ep: 12.5, mat: PLAQUE, ombre: false };
      // Les lignes de vis : le rail du fond, chaque fourrure sous la plaque, le bout de plaque sur sa fourrure, le rail de devant.
      var lignes = [], nu = Math.ceil((u1 - u0 - 30) / 300) + 1, us = [];
      if (!j) lignes.push(-985); LIGNES.forEach(function (L) { if (L > v0 + 60 && L < v1 - 60) lignes.push(L); }); lignes.push(j ? v0 + 11 : v1 - 11); if (j) lignes.push(1985);
      lignes.sort(function (a, b) { return a - b; });
      for (var q = 0; q < nu; q++) us.push(u0 + 15 + q * (u1 - u0 - 30) / (nu - 1));
      var P = { n: n, u: (u0 + u1) / 2, v: (v0 + v1) / 2, lignes: [] };
      lignes.forEach(function (L, a) { var l = []; us.forEach(function (u, b) { var m = "w" + n + "_" + a + "_" + b; E[m] = { f: "vis", sur: "plafond", en: [u, L, WP - 1], d: 3.5, long: 25, mat: NOIR }; l.push({ n: m, u: u, v: L }); }); P.lignes.push(l); });
      PIECES.push(P);
    });
  });
  function piece(n) { return PIECES.filter(function (p) { return p.n === n; })[0]; }
  // Du milieu vers les bords : les lignes du milieu d'abord, et dans chaque ligne la vis du milieu d'abord.
  function duMilieu(l) { var m = (l.length - 1) / 2; return l.slice().sort(function (a, b) { return Math.abs(l.indexOf(a) - m) - Math.abs(l.indexOf(b) - m); }); }
  var LP = [-1398.5, -251.5];   // le lève-plaque attend sous la première plaque
  E.leve = { f: "objet", b: "leve_plaque", sur: "sol", en: [LP[0], LP[1], 5], tourne: [0, 0, 90], etire: { axe: [0, 0, 1], de: 0.64, a: 0.72 } };
  var MONTE = 2800 - WF - 12.5 - 1620;   // ce que le lève-plaque doit monter pour plaquer la plaque sous les fourrures
  E.pile = { f: "boite", sur: "sol", en: [0, -1300, PLAT], l: 2500, h: 1200, ep: 25, mat: PLAQUE };
  E.pc_a = { f: "boite", sur: "sol", en: [1001.5, -1300, PLAT + 25], l: 497, h: 1197, ep: 12.5, mat: PLAQUE };
  E.pc_b = { f: "boite", sur: "sol", en: [-250, -1300, PLAT + 25], l: 2000, h: 1197, ep: 12.5, mat: PLAQUE };
  E.tcoupe = { f: "trait", sur: "sol", pts: [[752, -1898, PLAT + 37.8], [752, -702, PLAT + 37.8]] };
  E.spot1 = { f: "trou", sur: "plafond", en: [-750, 250, WP + 0.2], d: 68 };
  E.spot2 = { f: "trou", sur: "plafond", en: [750, 250, WP + 0.2], d: 68 };

  // ------------------------------------------------------------ les joints
  // Trois joints longs (bords amincis) et quatre joints courts (bouts coupés) ; pour chacun : trois passes et une bande.
  var JOINTS = [{ n: "j1", u: -800 }, { n: "j2", u: 400 }, { n: "j3", u: 1600 }, { n: "k1", v: 1500, u0: -1997, u1: -800 }, { n: "k2", v: 500, u0: -800, u1: 400 }, { n: "k3", v: 1500, u0: 400, u1: 1600 }, { n: "k4", v: 500, u0: 1600, u1: 1997 }];
  JOINTS.forEach(function (J) {
    var long = J.v == null, larg = long ? [100, 180, 270] : [100, 190, 340];
    larg.forEach(function (la, p) {
      E[J.n + "_" + (p + 1)] = long ? { f: "zone", sur: "plafond", en: [J.u, 500, WP + 0.2 + p * 0.3], l: la, h: 2990, mat: ENDUIT, mat2: SEC }
        : { f: "zone", sur: "plafond", en: [(J.u0 + J.u1) / 2, J.v, WP + 0.2 + p * 0.3], l: J.u1 - J.u0 - 4, h: la, mat: ENDUIT, mat2: SEC };
    });
    E[J.n + "_b"] = { f: "ruban", sur: "plafond", pts: long ? [[J.u, -995, WP + 0.35], [J.u, 1995, WP + 0.35]] : [[J.u0 + 2, J.v, WP + 0.35], [J.u1 - 2, J.v, WP + 0.35]], l: 50, ep: 0.25, mat: "papier|#F1ECDF" };
  });
  E.ang_f = { f: "ruban", sur: "plafond", pts: [[-1995, -984, WP + 0.35], [1995, -984, WP + 0.35]], l: 26, ep: 0.25, mat: "papier|#F1ECDF" };
  E.ang_fm = { f: "ruban", sur: "mur", pts: [[-1995, 2487], [1995, 2487]], l: 26, ep: 0.25, mat: "papier|#F1ECDF" };
  E.ang_g = { f: "ruban", sur: "plafond", pts: [[-1984, -995, WP + 0.35], [-1984, 1995, WP + 0.35]], l: 26, ep: 0.25, mat: "papier|#F1ECDF" };
  E.ang_gm = { f: "ruban", sur: "mur_g", pts: [[-1995, 2487], [995, 2487]], l: 26, ep: 0.25, mat: "papier|#F1ECDF" };
  E.ang_d = { f: "ruban", sur: "plafond", pts: [[1984, -995, WP + 0.35], [1984, 1995, WP + 0.35]], l: 26, ep: 0.25, mat: "papier|#F1ECDF" };
  E.ang_dm = { f: "ruban", sur: "mur_d", pts: [[-995, 2487], [1995, 2487]], l: 26, ep: 0.25, mat: "papier|#F1ECDF" };
  // Les têtes de vis rebouchées : au couteau sur une ligne (de vraies touches d'enduit), une pastille sur les autres.
  var DEMO = piece("p2a").lignes[2], PASTILLES = {};
  DEMO.forEach(function (x, i) { E["tv" + i] = { f: "zone", sur: "plafond", en: [x.u, x.v, WP + 0.5], l: 40, h: 40, rond: true, mat: ENDUIT, mat2: SEC }; });
  PIECES.forEach(function (P) { PASTILLES[P.n] = []; P.lignes.forEach(function (l) { if (l === DEMO) return; l.forEach(function (x) { var m = "d" + x.n; E[m] = { f: "disque", sur: "plafond", en: [x.u, x.v, WP + 0.3], d: 38, ep: 0.6, mat: SEC }; PASTILLES[P.n].push(m); }); }); });
  E.seau = { f: "objet", b: "enduit_joint", k: 0, sur: "sol", en: [1450, 450, 5] };
  E.rbande = { f: "objet", b: "bande", sur: "sol", en: [1100, 500, 5] };

  // ------------------------------------------------------------ la finition
  E.aspi = { f: "objet", b: "aspirateur_main", sur: "sol", en: [-1400, 300, 5] };
  E.pots = { f: "objet", b: "impression", sur: "sol", en: [1300, 300, 5] };
  E.bac = { f: "objet", b: "bac_peinture", sur: "sol", en: [800, 200, 5] };
  E.impr = { f: "zone", sur: "plafond", en: [0, 500, WP + 1.6], l: 3994, h: 2994, mat: "mur|#F4F1E8" };
  E.retouche = { f: "zone", sur: "plafond", en: [900, 900, WP + 1.8], l: 130, h: 130, rond: true, mat: ENDUIT, mat2: SEC };
  E.retouche2 = { f: "zone", sur: "plafond", en: [900, 900, WP + 1.9], l: 170, h: 170, rond: true, mat: "mur|#F4F1E8" };
  E.rech_a = { f: "zone", sur: "plafond", en: [-1247, -975, WP + 2.3], l: 1500, h: 44, mat: "mur|#FFFFFF" };
  E.rech_b = { f: "zone", sur: "plafond", en: [750, -975, WP + 2.3], l: 2494, h: 44, mat: "mur|#FFFFFF" };
  E.rech_g = { f: "zone", sur: "plafond", en: [-1975, 500, WP + 2.3], l: 44, h: 2994, mat: "mur|#FFFFFF" };
  E.rech_d = { f: "zone", sur: "plafond", en: [1975, 500, WP + 2.3], l: 44, h: 2994, mat: "mur|#FFFFFF" };
  E.peint = { f: "zone", sur: "plafond", en: [0, 500, WP + 2.1], l: 3994, h: 2994, mat: "mur|#FFFFFF" };

  // Le film est un aperçu des étapes : chaque geste se voit une fois, posément ; ce qui se répète (la fixation suivante,
  // la ligne suivante, la plaque suivante) défile en accéléré ou se pose d'un coup. Le détail est dans le texte du tutoriel.
  function vite(l, v) { return l.map(function (x) { return Object.assign({ vite: v }, x); }); }

  // ============================================================ 1. Préparer la pièce
  etape("Préparer la pièce", [
    g("cadre", { vers: [-1300, 1500], sur: "mur_g", large: 700 }),
    g("poser", { quoi: ["bloqueur", "cadenas"], ensemble: true, de: [0, 0, 160], dit: "Coupe au tableau les circuits de la pièce, bloque les manettes avec un cadenas." }),
    g("cadre", { vers: [0, 250, 260], large: 900 }),
    g("tenir", { avec: "vat", en: [14, 250, 280], duree: 2.6, dit: "Vérifie l'absence de tension avec le VAT avant de toucher un câble." }),
    g("cadre", { vers: [0, -500, 300], sur: "sol", large: 4700 }),
    g("retirer", { quoi: "carton", vers: [600, -2600, 0], duree: 1.8, dit: "Vide la pièce et protège le sol." }),
    g("poser", { quoi: "cartons", chacun: 0.5 }),
    g("poser", { quoi: ["bache", "scotch"], ensemble: true, de: [0, -900, 500], duree: 2 }),
    g("poser", { quoi: ["tr1", "tr2", "plateau"], ensemble: true, de: [0, -900, 0], duree: 1.8 }),
    g("cadre", { vers: [-250, 100, WS], large: 1500 }),
    g("tenir", { avec: "tournevis", en: [0, 100, WS], duree: 2, dit: "Sonde les solives au tournevis : le bois doit résister." })
  ]);

  // ============================================================ 2. Mesurer et choisir la hauteur
  etape("Mesurer et choisir la hauteur", [
    g("cadre", { vers: [0, 1300], sur: "mur", large: 4500 }),
    g("tenir", { avec: "metre", en: [-1990, 1000], sur: "mur", long: 3980, duree: 2, dit: "Mesure chaque mur." }),
    g("cadre", { vers: [0, 1400, 600], sur: "mur", large: 3600 }),
    g("tenir", { avec: "metre", en: [0, 0, 60], sur: "mur", angle: 90, long: 2600, duree: 2, dit: "Sous les solives, mesure la hauteur à plusieurs endroits et note la plus basse." }),
    g("tenir", { avec: "metre", en: [0, 0, 2900], sur: "mur", angle: 90, long: 2600, duree: 2 }),
    g("cadre", { vers: [0, 2480], sur: "mur", large: 1500, az: 24, el: -16 }),
    g("tracer", { quoi: "hfinie", dit: "Décide de la hauteur finie : garde au moins 5 cm sous la solive la plus basse." })
  ]);

  // ============================================================ 3. Tracer le niveau
  etape("Tracer le niveau", [].concat(
    [g("cadre", { vers: [300, -400, 1400], sur: "sol", large: 4300, el: 6 }),
      g("poser", { quoi: ["perche", "laser"], ensemble: true, de: [0, -1200, 0], duree: 2, dit: "Règle le laser à la hauteur du trait : hauteur finie + 12,5 mm." }),
      g("cadre", { vers: [0, 2250], sur: "mur", large: 4500, el: -10 }),
      g("poser", { quoi: ["las_f", "las_g", "las_d"], ensemble: true, duree: 0.8 })],
    REP_F.map(function (u, i) { return g("tracer", { quoi: "rep_f" + i, duree: 0.9, dit: i ? null : "Fais un repère tous les mètres et dans chaque angle." }); }),
    [g("poser", { quoi: REP_G.map(function (u, i) { return "rep_g" + i; }).concat(REP_D.map(function (u, i) { return "rep_d" + i; })), ensemble: true, duree: 0.8 }),
      g("changer", { quoi: ["las_f", "las_g", "las_d"], alpha: 0, duree: 0.8 }),
      g("retirer", { quoi: ["laser", "perche"], vers: [0, -1600, 0], duree: 1.4 }),
      g("tenir", { avec: "cordeau", en: [-1930, 2512], sur: "mur", duree: 0.6, garde: true }),
      g("montrer", { quoi: "fil_f", de: [0, 0, 2], duree: 1, dit: "Relie les repères au cordeau traceur : tends, pince au milieu, lâche." }),
      g("changer", { quoi: "fil_f", depl: [0, 0, 38], duree: 1.2 }),
      g("changer", { quoi: "fil_f", depl: [0, 0, -38], duree: 0.12 }),
      g("poser", { quoi: ["bleu_f", "bleu_g", "bleu_d"], ensemble: true, duree: 0.1 }),
      g("retirer", { quoi: "fil_f", vers: [0, 0, 2], duree: 0.8 }),
      g("attendre", { duree: 1.6 })]
  ));

  // ============================================================ 4. Poser les rails de rive
  function fixer(p, i, d1, d2, d3) {   // percer, cheville, vis
    return [g("percer", { quoi: "t" + p + i, prof: 45, duree: 1.8, dit: d1 }), g("poser", { quoi: "c" + p + i, de: [0, 0, 70], duree: 1.3, dit: d2 }), g("visser", { quoi: "v" + p + i, avec: "perceuse", duree: 2, dit: d3 })];
  }
  function fixees(p, l) { var q = []; l.forEach(function (i) { q.push("t" + p + i, "c" + p + i, "v" + p + i); }); return q; }
  etape("Poser les rails de rive", [].concat(
    [g("cadre", { vers: [-1100, 2420], sur: "mur", large: 2000, el: -12 }),
      g("lisser", { avec: "detecteur", pts: [[-1700, 2525], [-500, 2525]], sur: "mur", vit: 420, dit: "Avant de percer, passe le détecteur : ni câble ni tuyau derrière." }),
      g("cadre", { vers: [0, 2300], sur: "mur", large: 4500, el: -10 }),
      g("poser", { quoi: ["rail_f1", "rail_f2"], ensemble: true, de: [0, -260, 300], duree: 2.2, dit: "Pose le dessous du rail sur le trait, ouverture vers la pièce." }),
      g("cadre", { vers: [-1660, 2500], sur: "mur", large: 900 })],
    fixer("f", 0, "Fixe tous les 50 cm au plus : perce, cheville, visse."),
    fixer("f", 1),
    [g("attendre", { duree: 0.4 }), g("cadre", { vers: [0, 1400, WF], large: 4600 }),
      g("montrer", { quoi: fixees("f", [2, 3, 4, 5, 6, 7, 8, 9]), ensemble: true, duree: 1.2 }),
      g("poser", { quoi: ["rail_g", "rail_d", "rail_a1", "rail_a2"], ensemble: true, de: [0, 0, 300], duree: 2, dit: "Fais le tour de la pièce, rails bout à bout dans les angles." }),
      g("montrer", { quoi: fixees("g", [0, 1, 2, 3, 4, 5, 6]).concat(fixees("d", [0, 1, 2, 3, 4, 5, 6])), ensemble: true, duree: 1.2 })]
  ));

  // ============================================================ 5. Tracer les fourrures et les suspentes
  function croix(k, i, dit) { return [g("tracer", { quoi: "x" + k + "_" + i + "a", duree: 1, dit: dit, vite: 1 }), g("tracer", { quoi: "x" + k + "_" + i + "b", duree: 1, vite: 1 })]; }
  etape("Tracer les fourrures et les suspentes", [].concat(
    [g("cadre", { vers: [-500, 2300], sur: "mur_g", large: 3500, el: -10 }),
      g("tenir", { avec: "metre", en: [985, 2470], sur: "mur_g", angle: 180, long: 2500, duree: 2, dit: "Repère les fourrures tous les 50 cm sur les deux rails opposés." })],
    [0, 1, 2].map(function (k) { return g("tracer", { quoi: "mg" + k, duree: 0.9 }); }),
    [g("poser", { quoi: ["mg3", "mg4"].concat(LIGNES.map(function (L, k) { return "md" + k; })), ensemble: true, duree: 0.8 }),
      g("cadre", { vers: [0, -300, WS], large: 3300 }),
      g("montrer", { quoi: "ficelle", de: [0, 0, 60], duree: 1.4, dit: "Reporte les lignes sous les solives, au cordeau." })],
    [0, 1, 2].map(function (i) { return g("tracer", { quoi: "m0_" + i, duree: 0.9 }); }),
    [g("poser", { quoi: [3, 4, 5, 6].map(function (i) { return "m0_" + i; }), ensemble: true, duree: 0.8 }),
      g("cadre", { vers: [-1500, -470, WS], large: 900 })],
    croix(0, 0, "Marque d'une croix chaque solive qui portera une suspente : 1,20 m au plus entre deux."),
    [g("cadre", { vers: [0, 400, WS], large: 4300 }),
      g("poser", { quoi: [2, 4, 5, 6].reduce(function (l, i) { return l.concat(["x0_" + i + "a", "x0_" + i + "b"]); }, []), ensemble: true, duree: 0.8 }),
      g("retirer", { quoi: "ficelle", vers: [0, 0, 80], duree: 1 })],
    plusieurs(4, function (q) {
      var k = q + 1, l = SOLIVES.map(function (x, i) { return "m" + k + "_" + i; }); portent(k).forEach(function (i) { l.push("x" + k + "_" + i + "a", "x" + k + "_" + i + "b"); });
      return [g("poser", { quoi: l, ensemble: true, duree: 0.7 })];
    }),
    [g("attendre", { duree: 1.2 })]
  ));

  // ============================================================ 6. Couper et poser les fourrures
  function ligneFourrures(k) { var s = k % 2 === 0 ? 1 : -1; return g("poser", { quoi: ["fa" + k, "ec" + k, "fb" + k], ensemble: true, de: [s * 200, 0, 120], duree: 1.6 }); }
  etape("Couper et poser les fourrures", [].concat(
    [g("cadre", { vers: [-400, -1300, PLAT], sur: "sol", large: 2200 }),
      g("poser", { quoi: ["fc_a", "fc_b"], ensemble: true, de: [0, -500, 300], duree: 1.6 }),
      g("couper", { avec: "cisaille", pts: [[-520, -1326, PLAT + 16], [-520, -1316, PLAT + 16]], sur: "sol", duree: 2.4, dit: "Coupe les fourrures à la cisaille : les deux ailes, puis le dos." }),
      g("couper", { avec: "cisaille", pts: [[-520, -1284, PLAT + 16], [-520, -1274, PLAT + 16]], sur: "sol", duree: 2.4 }),
      g("couper", { avec: "cisaille", pts: [[-520, -1322, PLAT + 2], [-520, -1278, PLAT + 2]], sur: "sol", duree: 2.8 }),
      g("attendre", { duree: 0.2 }),
      g("retirer", { quoi: ["fc_a", "fc_b"], vers: [0, 300, 700], duree: 1.4 }),
      g("cadre", { vers: [300, LIGNES[0], WF], large: 3600 }),
      g("poser", { quoi: "fa0", de: [0, 0, 150], duree: 2, dit: "Glisse les bouts dans les rails, ouverture vers le haut." }),
      g("poser", { quoi: "ec0", de: [190, 0, 0], duree: 1.8, dit: "Au-delà de 3 m, réunis deux longueurs avec un raccord." }),
      g("poser", { quoi: "fb0", de: [260, 0, 0], duree: 2 }),
      g("cadre", { vers: [0, 400, WF], large: 4400 })],
    [1, 2, 3, 4].map(ligneFourrures),
    [g("attendre", { duree: 1.2, dit: "Une ligne tous les 50 cm, raccords en alternance." })]
  ));

  // ============================================================ 7. Accrocher et régler de niveau
  function monter(k, dit) { return g("changer", { quoi: ["fa" + k, "fb" + k, "ec" + k], depl: [0, 0, -BAS], duree: 2, dit: dit }); }
  etape("Accrocher et régler de niveau", [].concat(
    [g("cadre", { vers: [0, -300, WF], large: 4400 }),
      g("montrer", { quoi: "cord7", de: [0, 0, 60], duree: 1.6, dit: "Tends un cordeau d'un rail à l'autre, 1 mm sous la fourrure." }),
      g("cadre", { vers: [-LIGNES[0], 2620], sur: "j0", large: 620 }),
      g("poser", { quoi: "su0_0", de: [0, -110, 30], duree: 1.8, dit: "Clipse la suspente sur la fourrure, sous la solive repérée." }),
      monter(0, "Monte la fourrure au ras du cordeau, sans le pousser."),
      g("visser", { quoi: "vs0_0a", duree: 2, dit: "Fixe la suspente à la solive avec 2 vis bien écartées." }),
      g("visser", { quoi: "vs0_0b", duree: 2 }),
      g("attendre", { duree: 0.4 }), g("cadre", { vers: [0, 400, WF], large: 4400 }),
      g("poser", { quoi: [2, 4, 5, 6].reduce(function (l, i) { return l.concat(["su0_" + i, "vs0_" + i + "a", "vs0_" + i + "b"]); }, []), ensemble: true, de: [0, -110, 30], duree: 1.2 })],
    plusieurs(4, function (q) {
      var k = q + 1, l = []; portent(k).forEach(function (i) { l.push("su" + k + "_" + i, "vs" + k + "_" + i + "a", "vs" + k + "_" + i + "b"); });
      return [g("changer", { quoi: "cord7", depl: [0, 500, 0], duree: 1.2 }), g("poser", { quoi: l, ensemble: true, de: [0, -110, 30], duree: 1.1 }), monter(k)];
    }),
    [g("retirer", { quoi: "cord7", vers: [0, 0, 80], duree: 1 }),
      g("tenir", { avec: "regle", en: [0, 500, WF], angle: 90, duree: 2.4, dit: "Contrôle à la règle de 2 m dans les deux sens : moins de 5 mm d'écart." }),
      g("tenir", { avec: "regle", en: [0, 500, WF], angle: 0, duree: 1.6 })]
  ));

  // ============================================================ 8. Électricité et isolant
  etape("Électricité et isolant", [
    g("cadre", { vers: [0, 250, 260], large: 900 }),
    g("tenir", { avec: "vat", en: [14, 250, 280], duree: 2.4, dit: "Courant coupé, manettes bloquées et absence de tension vérifiée au VAT." }),
    g("cadre", { vers: [-100, 0, 180], large: 2600 }),
    g("poser", { quoi: ["gaine1", "gaine2"], ensemble: true, de: [0, 0, 260], duree: 2.2, dit: "Fixe les gaines aux solives et laisse 30 cm de réserve à chaque point lumineux." }),
    g("poser", { quoi: ["capot1", "capot2"], ensemble: true, de: [0, 0, 260], duree: 2, dit: "Spots : un capot de protection s'il y a de l'isolant." }),
    g("poser", { quoi: "renfort", de: [0, 0, 260], duree: 2, dit: "Lustre lourd : pose un renfort fixé aux solives." }),
    g("montrer", { quoi: ["vr0", "vr1", "vr2", "vr3"], ensemble: true, duree: 0.9 }),
    g("cadre", { vers: [0, 400, WF], large: 4400 }),
    g("poser", { quoi: ISO, de: [0, 0, 320], duree: 0.9, dit: "Pose l'isolant si tu en mets un, puis photographie toute l'ossature." }),
    g("attendre", { duree: 1 })
  ]);

  // ============================================================ 9. Poser les plaques
  // Une plaque : le lève-plaque vient dessous, la plaque se pose sur lui, monte, se visse ; le lève-plaque redescend.
  // La première se voit posément, avec ses premières vis ; les suivantes défilent en accéléré (o.vite).
  function plaque(n, o) {
    var P = piece(n), l = [], ordre = duMilieu(P.lignes), toutes = [], aLOutil; o = o || {};
    P.lignes.forEach(function (li) { li.forEach(function (x) { toutes.push(x.n); }); });
    aLOutil = duMilieu(ordre[0]).slice(0, o.outil || 0).map(function (x) { return x.n; });
    l.push(g("cadre", { vers: [P.u, -P.v, 1500], sur: "sol", large: 3900, el: 4 }));
    l.push(g("changer", { quoi: "leve", pos: [P.u - LP[0], -P.v - LP[1], 0], duree: o.roule || 1.8 }));
    l.push(g("poser", { quoi: n, de: [0, 900, 0], jusqu: [0, 0, MONTE], duree: 2, dit: o.dit1 }));
    l.push(g("lever", { quoi: "leve", de: MONTE, porte: n, duree: 3.6 }));
    if (aLOutil.length) {
      l.push(g("cadre", { vers: [P.u, P.v, WP], large: 1900 }));
      aLOutil.forEach(function (x, i) { l.push(g("visser", { quoi: x, avec: "perceuse", duree: 2, dit: i ? null : o.dit2 })); });
      l.push(g("attendre", { duree: 0.4 }));
    }
    l.push(g("montrer", { quoi: toutes.filter(function (x) { return aLOutil.indexOf(x) < 0; }), ensemble: true, duree: 1.2 }));
    if (aLOutil.length) l.push(g("cadre", { vers: [P.u, -P.v, 1500], sur: "sol", large: 3900, el: 4 }));
    l.push(g("lever", { quoi: "leve", de: -MONTE, duree: 2.4 }));
    return o.vite ? vite(l, o.vite) : l;
  }
  etape("Poser les plaques", [].concat(
    [g("cadre", { vers: [0, -700, 900], sur: "sol", large: 4600, el: 10 }),
      g("poser", { quoi: ["pile", "pc_b", "pc_a", "leve"], ensemble: true, de: [0, -900, 300], duree: 2 })],
    plaque("p1a", { outil: 2, roule: 0.4, dit1: "Monte la plaque au lève-plaque, en travers des fourrures.", dit2: "Visse du milieu vers les bords, tous les 30 cm au plus." }),
    [g("cadre", { vers: [600, -1300, PLAT], sur: "sol", large: 2300 }),
      g("poser", { quoi: "tcoupe", duree: 0.8 }),
      g("couper", { pts: [[752, -1898, PLAT + 37.6], [752, -702, PLAT + 37.6]], sur: "sol", dit: "Mesure chaque morceau sur place, puis coupe au cutter." }),
      g("attendre", { duree: 0.2 }),
      g("changer", { quoi: "pc_a", depl: [70, 0, 0], duree: 1 }),
      g("changer", { quoi: "tcoupe", alpha: 0, duree: 0.3 }),
      g("retirer", { quoi: "pc_a", vers: [0, 300, 600], duree: 1.4 })],
    plaque("p1b", { vite: 3 }),
    [g("retirer", { quoi: ["pc_b", "pile", "plateau", "tr1", "tr2"], vers: [0, -1800, 0], duree: 1.2, dit: "Pose les rangs suivants, joints courts en quinconce." })],
    plaque("p2a", { vite: 5 }), plaque("p2b", { vite: 7 }), plaque("p3a", { vite: 7 }), plaque("p3b", { vite: 7 }), plaque("p4a", { vite: 7 }), plaque("p4b", { vite: 7 }),
    [g("retirer", { quoi: "leve", vers: [0, -2600, 0], duree: 2.2 }),
      g("cadre", { vers: [0, 250, WP], large: 2600 }),
      g("percer", { quoi: ["spot1", "spot2"], prof: 16, duree: 2.2, dit: "Perce les spots ensuite, à la scie cloche." }),
      g("attendre", { duree: 0.8 })]
  ));

  // ============================================================ 10. Faire les joints
  var AUTRES = JOINTS.filter(function (J) { return J.n !== "k2"; });
  function ailleurs(p) { return AUTRES.map(function (J) { return J.n + "_" + p; }); }
  var TOUTES_PASTILLES = []; PIECES.forEach(function (P) { TOUTES_PASTILLES = TOUTES_PASTILLES.concat(PASTILLES[P.n]); });
  etape("Faire les joints", [].concat(
    [g("cadre", { vers: [-200, 500, WP], large: 1900 }),
      g("etaler", { quoi: "k2_1", sens: "u", passes: 1, dit: "Passe 1 : garnis le joint d'enduit." }),
      g("suivre", { avec: "couteau", quoi: "k2_b", lent: true, dit: "Pose la bande au centre, serre-la au couteau pour chasser l'air." }),
      g("etaler", { quoi: "tv0", dit: "Rebouche les têtes de vis." })],
    [1, 2].map(function (i) { return g("etaler", { quoi: "tv" + i }); }),
    [g("poser", { quoi: DEMO.slice(3).map(function (x, i) { return "tv" + (i + 3); }), ensemble: true, duree: 0.8 })],
    [g("attendre", { duree: 0.4 }), g("cadre", { vers: [0, 500, WP], large: 4400 }),
      g("poser", { quoi: ailleurs(1).concat(AUTRES.map(function (J) { return J.n + "_b"; }), ["ang_f", "ang_fm", "ang_g", "ang_gm", "ang_d", "ang_dm"]), ensemble: true, duree: 2 }),
      g("poser", { quoi: TOUTES_PASTILLES, ensemble: true, de: [0, 0, 0.1], duree: 1.2 }),
      g("changer", { quoi: JOINTS.map(function (J) { return J.n + "_1"; }).concat(DEMO.map(function (x, i) { return "tv" + i; })), ton: 1, duree: 2.2, dit: "Laisse sécher complètement entre deux passes (souvent 12 à 24 h)." }),
      g("cadre", { vers: [-200, 500, WP], large: 1900 }),
      g("etaler", { avec: "couteau_large", quoi: "k2_2", sens: "u", passes: 1, dit: "Passe 2 plus large, puis passe 3 très fine, encore plus large." }),
      g("etaler", { avec: "couteau_large", quoi: "k2_3", sens: "u", passes: 1, larg: 270 }),
      g("attendre", { duree: 0.4 }), g("cadre", { vers: [0, 500, WP], large: 4400 }),
      g("poser", { quoi: ailleurs(2).concat(ailleurs(3)), ensemble: true, duree: 2 }),
      g("changer", { quoi: JOINTS.map(function (J) { return J.n + "_2"; }).concat(JOINTS.map(function (J) { return J.n + "_3"; })), ton: 1, duree: 1.2 })]
  ));

  // ============================================================ 11. Poncer et peindre
  etape("Poncer et peindre", [
    g("cadre", { vers: [-200, 500, WP], large: 1900 }),
    g("poncer", { quoi: "k2_3", sens: "u", forme: "cercles", tours: 1, passes: 1, dit: "Ponce légèrement les joints sans attaquer le carton. Masque et lunettes." }),
    g("attendre", { duree: 0.4 }),
    g("cadre", { vers: [0, 500, WP], large: 4500 }),
    g("peindre", { avec: "rouleau_perche", quoi: "impr", sens: "v", passes: 2, dit: "Dépoussière, puis passe une impression pour plaques de plâtre." }),
    g("poser", { quoi: ["rech_a", "rech_b", "rech_g", "rech_d"], ensemble: true, duree: 1.6 }),
    g("peindre", { avec: "rouleau_perche", quoi: "peint", sens: "v", passes: 2, dit: "Passe deux couches de peinture mate." }),
    g("peindre", { avec: "rouleau_perche", quoi: "peint", sens: "u", passes: 1, couche: 1, dit: "Finis dans le sens de la lumière de la fenêtre." }),
    g("cadre", { vers: [0, 300, 900], sur: "sol", large: 4700, el: -8 }),
    g("attendre", { duree: 2.4 })
  ]);

  // Ce que le film ne montre plus n'a pas à rester dans la pièce : seuls restent les éléments qu'un geste nomme, et
  // ce qui est là avant les travaux.
  (function () {
    var cites = {}, DEJA = /^(solive\d+|cable|dj\d|carton)$/;
    function note(x) { if (typeof x === "string") cites[x] = 1; else if (Array.isArray(x)) x.forEach(function (y) { if (typeof y === "string") cites[y] = 1; }); }
    etapes.forEach(function (et) { et.gestes.forEach(function (x) { ["quoi", "zone", "porte", "efface", "tombe", "voyant", "vers", "en"].forEach(function (k) { note(x[k]); }); }); });
    Object.keys(E).forEach(function (n) { if (!cites[n] && !DEJA.test(n)) delete E[n]; });
  })();

  Film.definir("plafond-suspendu", {
    titre: "Poser un plafond suspendu en placo",
    lieu: { sorte: "piece", h: 2800, larg: 4000, prof: 3000, sur: "plafond", plafond_mat: "plafond|#DAD3C4", supports: SUP },
    elements: E, etapes: etapes
  });
})();
