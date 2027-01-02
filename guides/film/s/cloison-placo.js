// Film du tutoriel « Monter une cloison en placo » : une pièce de 3,60 m de large, porte de 80 cm au milieu. Les étapes 1 à 5 se regardent de devant, les étapes 6 à 8 de l'autre côté. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, etapes = [], Y = -7500;   // la cloison est à 7,5 m du mur du fond : la caméra a la place de passer derrière
  var ACIER = "metalpeint|#B4BABF", PLAQUE = "papier|#E9E4D6", ENDUIT = "enduit|#F6F3EA", SEC = "enduit|#FBF9F3", NOIR = "acier|#2C2C2C", BANDE = "mat|#55575A", BLEU = "#2D5DB0", VERT = "#35C55A";
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function etape(titre, gestes) { etapes.push({ titre: titre, gestes: gestes }); }
  // pl : le sol, haut : le plafond, av et ar : les deux côtés de la cloison (son axe est à 0), vert : debout (u vers le haut),
  // md et mg : les murs de droite et de gauche, dec : une plaque découpée (coupe en [x, hauteur]), vd et vg : ce qui regarde à droite ou à gauche.
  var SUP = {
    pl: { o: [0, Y, 0], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-21, 36] },
    haut: { o: [0, Y, 2500], u: [1, 0, 0], v: [0, -1, 0], main: [0.3, 0.954], vue: [-22, -24] },
    av: { o: [0, Y, 0], u: [1, 0, 0], v: [0, 0, 1], vue: [-24, 8] },
    ar: { o: [0, Y, 0], u: [-1, 0, 0], v: [0, 0, 1], vue: [156, 8] },
    vert: { o: [0, Y, 0], u: [0, 0, 1], v: [1, 0, 0] },
    vd: { o: [0, Y, 0], u: [0, 1, 0], v: [0, 0, 1], main: [-0.5, -0.86] }, vg: { o: [0, Y, 0], u: [0, -1, 0], v: [0, 0, 1], main: [0.5, -0.86] },
    dec: { o: [0, Y, 0], u: [0, -1, 0], v: [1, 0, 0] }
  };
  function trait(n, sur, a, b, l, c) { E[n] = { f: "trait", sur: sur, pts: [a, b], l: l || 5, couleur: c }; }

  // ------------------------------------------------------------ le tracé
  trait("pt1", "pl", [1470, 24], [1530, 24], 4); trait("pt2", "pl", [-1530, 24], [-1470, 24], 4);
  E.fil = { f: "tube", sur: "pl", pts: [[-1790, 24, 3], [1790, 24, 3]], en: [0, 24, 0], d: 2, mat: "tissu|" + BLEU };
  trait("b1", "pl", [-1800, 24], [1800, 24], 4, BLEU); trait("b2", "pl", [-1800, -24], [1800, -24], 4, BLEU);
  trait("h1", "haut", [-1800, 24], [1800, 24], 4, BLEU); trait("h2", "haut", [-1800, -24], [1800, -24], 4, BLEU);
  trait("d1", "vg", [24, 0, -1799], [24, 2500, -1799], 3, BLEU); trait("d2", "vg", [-24, 0, -1799], [-24, 2500, -1799], 3, BLEU);
  E.gauche = { f: "trait", sur: "mur_g", pts: [[Y + 1024, 0], [Y + 1024, 2500]], l: 3, couleur: BLEU };
  trait("po1", "pl", [-400, -110], [-400, 110], 4); trait("po2", "pl", [400, -110], [400, 110], 4);
  E.laser = { f: "objet", b: "laser", k: 1, sur: "pl", en: [900, 0] };
  trait("lh", "haut", [-1800, 0, 0.6], [1800, 0, 0.6], 8, VERT); trait("ld", "vg", [0, 0, -1798.4], [0, 2500, -1798.4], 8, VERT);
  [1200, 600, 0, -600, -1200].forEach(function (x, i) { trait("ms" + i, "pl", [x, -60], [x, 60], 5); trait("mh" + i, "plafond", [x, -Y - 1060], [x, -Y - 940], 5); });

  // ------------------------------------------------------------ les rails, posés sur leur bande résiliente
  var U = [[-24, 28], [-24, 0], [24, 0], [24, 28]];
  function rail(n, sur, en, l) { E[n] = { f: "profile", sur: sur, en: en, l: l, ep: 0.9, coupe: U, mat: ACIER }; }
  rail("cr_a", "pl", [-200, -900, 0], 1400); rail("cr_b", "pl", [700, -900, 0], 396);
  E.rlx = { f: "objet", b: "bande_resiliente", sur: "pl", en: [640, -1150], tourne: [0, 0, 180] };
  E.dos = { f: "profile", sur: "pl", en: [-200, -900, 28], l: 1400, ep: 0.9, coupe: [[24, -28], [24, 0], [-24, 0], [-24, -28]], mat: ACIER };
  E.colle = { f: "ruban", sur: "pl", pts: [[500, -900, 28.4], [-900, -900, 28.4]], l: 46, ep: 3, mat: BANDE };
  E.br_d = { f: "boite", sur: "pl", en: [1100, 0], l: 1400, h: 48, ep: 3, mat: BANDE }; E.br_g = { f: "boite", sur: "pl", en: [-1100, 0], l: 1400, h: 48, ep: 3, mat: BANDE };
  E.br_h = { f: "boite", sur: "haut", en: [0, 0], l: 3600, h: 48, ep: 3, mat: BANDE };
  rail("rs_d", "pl", [1100, 0, 3], 1400); rail("rs_g", "pl", [-1100, 0, 3], 1400); rail("rh", "haut", [0, 0, 3], 3600);
  var FS = [470, 900, 1330, 1730], FH = [-1730, -1150, -575, 0, 575, 1150, 1730], REST = [];
  FS.forEach(function (x, i) { [1, -1].forEach(function (s) { fix("s" + (s > 0 ? "d" : "g") + i, "pl", s * x); }); }); FH.forEach(function (x, i) { fix("h" + i, "haut", x); });
  function fix(n, sur, x) {
    if (n === "sd0" || n === "h4") E["t" + n] = { f: "trou", sur: sur, en: [x, 0, 4.2], d: 8 };
    E["c" + n] = { f: "cheville", sur: sur, en: [x, 0, 4.6], d: 9, long: n === "sd0" || n === "h4" ? 40 : 8, mat: "plastique|#6E7276" };
    if (n !== "sd0" && n !== "h4") REST.push("c" + n);
  }
  E.plomb_f = { f: "tube", sur: "av", pts: [[-600, 2466, 25], [-600, 95, 25]], en: [-600, 0, 0], d: 2, mat: "tissu|#D8B23A" };
  E.plomb = { f: "tour", sur: "pl", en: [-600, -25, 34], profil: [[0, 0], [4, 10], [13, 34], [13, 52], [5, 60], [0, 62]], mat: "laiton|#C9A24B" };

  // ------------------------------------------------------------ les montants : un C, ouvert à gauche ou à droite
  var CG = [[-17.5, -17], [-17.5, -23], [17.5, -23], [17.5, 23], [-17.5, 23], [-17.5, 17]], CD = [[17.5, 17], [17.5, 23], [-17.5, 23], [-17.5, -23], [17.5, -23], [17.5, -17]];
  function montant(n, x, c, z0, z1, o) { E[n] = Object.assign({ f: "profile", sur: "vert", en: [(z0 + z1) / 2, x, 0], l: z1 - z0, ep: 0.9, coupe: c, mat: ACIER }, o || {}); }
  montant("m0", 1779.5, CG, 5, 2492); montant("mf", -1779.5, CD, 5, 2492);
  montant("m1", 1200, CG, 5, 2492, { cache: true }); montant("m2", 600, CG, 5, 2492); montant("m3", -600, CG, 5, 2492); montant("m4", -1200, CG, 5, 2492);
  montant("pd", 417.5, CD, 5, 2492); montant("pg", -417.5, CG, 5, 2492); montant("mb", 0, CG, 2103, 2492);
  E.dm0 = { f: "boite", sur: "vg", en: [0, 1250, -1800], l: 48, h: 2480, ep: 3, mat: BANDE };
  // Les trous de passage, à la même hauteur dans tous les montants.
  var TROUS = {};
  [["m1", 1217.5, 1], ["m2", 617.5, 1], ["m3", -582.5, 1], ["m4", -1182.5, 1]].forEach(function (m) { TROUS[m[0]] = []; [450, 1050, 1650].forEach(function (z, i) {
    var a = "o" + m[0] + i; E[a] = { f: "disque", sur: "vd", en: [0, z, m[1] + 0.2], d: 32, ep: 0.4, mat: "mat|#26282A" }; E[a + "b"] = { f: "disque", sur: "vg", en: [0, z, -m[1] + 1.2], d: 32, ep: 0.4, mat: "mat|#26282A" }; TROUS[m[0]].push(a, a + "b");
  }); });
  // Le premier montant se cheville au mur de droite ; les autres se vissent aux rails.
  [300, 850, 1400, 1950, 2350].forEach(function (z, i) { if (i === 1) E["tm" + i] = { f: "trou", sur: "vg", en: [0, z, -1796], d: 8 }; E["cm" + i] = { f: "cheville", sur: "vg", en: [0, z, -1795.6], d: 9, long: i === 1 ? 40 : 8, mat: "plastique|#6E7276" }; });
  var VM = [];
  [["m1", 1200], ["m2", 600], ["m3", -600], ["m4", -1200], ["pd", 417], ["pg", -417]].forEach(function (m) { [[16, "b"], [2484, "h"]].forEach(function (z) { var n = "v" + m[0] + z[1]; E[n] = { f: "vis", sur: "av", en: [m[1], z[0], 24.4], d: 5, long: 13, mat: "acier|#C9CDD1" }; if (n !== "vm1b" && m[0][0] === "m") VM.push(n); }); });

  // ------------------------------------------------------------ la porte : le linteau plié dans un rail
  function lin(n, x, l, o) { E[n] = Object.assign({ f: "profile", sur: "pl", en: [x, -800, 0], l: l, ep: 0.9, coupe: U, mat: ACIER, cache: true }, o || {}); }
  lin("lc", 0, 796); lin("ld_", 473, 150, { pivot: [-75, 0, 0] }); lin("lg_", -473, 150, { pivot: [75, 0, 0] });
  E.vl1 = { f: "vis", sur: "vg", en: [0, 2190, -397], d: 5, long: 13, mat: "acier|#C9CDD1" }; E.vl2 = { f: "vis", sur: "vd", en: [0, 2190, -397], d: 5, long: 13, mat: "acier|#C9CDD1" };

  // ------------------------------------------------------------ les plaques
  // Une plaque pleine ou découpée : son contour en [x, hauteur], 12,5 mm d'épaisseur, devant (1) ou derrière (-1).
  function plaque(n, pts, cote) { E[n] = { f: "profile", plein: true, sur: "dec", en: [cote * 30.25, 0, 0], l: 12.5, coupe: pts, mat: PLAQUE }; }
  function rect(a, b) { return [[a, 10], [b, 10], [b, 2499], [a, 2499]]; }
  plaque("p1", rect(601, 1798), 1); plaque("p3", rect(-1798, -601), 1);
  plaque("p2", [[-599, 10], [-400, 10], [-400, 2101], [400, 2101], [400, 10], [599, 10], [599, 2499], [-599, 2499]], 1);
  plaque("q1", rect(1201, 1798), -1); plaque("q4", rect(-1798, -1201), -1);
  plaque("q2", [[400, 10], [1199, 10], [1199, 2499], [1, 2499], [1, 2101], [400, 2101]], -1);
  plaque("q3", [[-1199, 10], [-400, 10], [-400, 2101], [-1, 2101], [-1, 2499], [-1199, 2499]], -1);
  // À plat au sol : la plaque que l'on coupe, son trait, sa chute.
  E.sol_a = { la: true, f: "boite", sur: "pl", en: [-245, -1650, 52], l: 2490, h: 1200, ep: 12.5, mat: PLAQUE }; E.sol_b = { la: true, f: "boite", sur: "pl", en: [1055, -1650, 52], l: 109, h: 1200, ep: 12.5, mat: PLAQUE, pivot: [-55, 0, 0] };
  var PILE = [0, 1, 2, 3].map(function (i) { E["pile" + i] = { f: "boite", sur: "pl", en: [-280 + [0, 14, -9, 5][i], -1650 + [6, -8, 4, 0][i], i * 13], l: 2420, h: 1200, ep: 12.5, mat: i % 2 ? PLAQUE : "papier|#D9D2C0" }; return "pile" + i; });
  E.rgl = { f: "objet", b: "regle_scan", sur: "pl", en: [940, -1650, 64.5], tourne: [90, 0, 0] };
  E.cal1 = { f: "boite", sur: "pl", en: [1650, -34], l: 60, h: 45, ep: 10, mat: "resineux|#C99E62" }; E.cal2 = { f: "boite", sur: "pl", en: [760, -34], l: 60, h: 45, ep: 10, mat: "resineux|#C99E62" };
  // Les vis : une ligne par montant, tous les 30 cm.
  function lignes(p, sur, xs, z0) { var l = []; xs.forEach(function (x, i) { for (var z = z0[i] || 60, k = 0; z < 2490; z += 303.5, k++) { var n = "w" + p + "_" + i + "_" + k; E[n] = { f: "vis", sur: sur, en: [sur === "ar" ? -x : x, z, 34.6], d: 4, long: 25, mat: NOIR }; l.push(n); } }); return l; }
  var V1 = lignes("p1", "av", [1780, 1200, 612], []), V2 = lignes("p2", "av", [588, 417, -417, -588, 0], [0, 0, 0, 0, 2170]), V3 = lignes("p3", "av", [-612, -1200, -1780], []);
  var W1 = lignes("q1", "ar", [1780, 1212], []), W2 = lignes("q2", "ar", [1188, 600, 417, 12], [0, 0, 0, 2170]), W3 = lignes("q3", "ar", [-12, -417, -600, -1188], [2170]), W4 = lignes("q4", "ar", [-1212, -1780], []);

  // ------------------------------------------------------------ l'intérieur, vu de l'autre côté (u = -x)
  E.gaine = { f: "tube", sur: "vert", en: [0, 0, 0], d: 20, mat: "plastique|#3F6FA8", pts: [[2470, -1500, 4], [700, -1500, 4], [540, -1480, 3], [465, -1400, 0], [450, -1300, 0], [450, -960, 0], [430, -910, 6], [380, -890, 10], [320, -885, 22]] };
  E.renfort = { f: "boite", sur: "ar", en: [-900, 1500, -4], l: 562, h: 180, ep: 26, mat: "resineux|#D2B080" };
  [[-1165, 1540], [-1165, 1460], [-635, 1540], [-635, 1460]].forEach(function (p, i) { E["vr" + i] = { f: "vis", sur: "ar", en: [p[0], p[1], 22.5], d: 6, long: 45, mat: "laiton|#D9B45C" }; });
  var ISO = [];
  function laine(n, x, l, z0, z1) { E[n] = { f: "boite", sur: "ar", en: [-x, (z0 + z1) / 2, -23], l: l, h: z1 - z0, ep: 42, r: 8, mat: "tissu|#F7E08C" }; ISO.push(n); }
  laine("i1", 1490, 542, 12, 2488); laine("i2a", 900, 562, 12, 1408); laine("i2b", 900, 562, 1592, 2488); laine("i3", -908, 548, 12, 2488); laine("i4", -1490, 542, 12, 2488);
  laine("i5", 510, 146, 12, 2488); laine("i6", -510, 146, 12, 2488); laine("i7", 205, 370, 2135, 2488); laine("i8", -205, 370, 2135, 2488);
  E.pan = { f: "objet", b: "laine_panneaux", sur: "pl", en: [-700, 1300], tourne: [0, 0, 90] };
  E.tb = { f: "trou", sur: "ar", en: [885, 300, 38.6], d: 68 }; E.boite = { f: "objet", b: "boite_encastrement", sur: "ar", en: [885, 300, 40], tourne: [180, 0, 0], ancre: [0.5, 0.5, 1] };

  // ------------------------------------------------------------ les joints, le pied, l'impression
  var J = [["j1", -1200, 10], ["j2", 0, 2101], ["j3", 1200, 10]];
  J.forEach(function (j) {
    [110, 190, 290].forEach(function (la, p) { E[j[0] + "_" + p] = { f: "zone", sur: "ar", en: [j[1], (j[2] + 2499) / 2, 36.8 + p * 0.3], l: la, h: 2499 - j[2], mat: ENDUIT, mat2: SEC }; });
    E[j[0] + "_b"] = { f: "ruban", sur: "ar", pts: [[j[1], 2497, 36.9], [j[1], j[2] + 2, 36.9]], l: 52, ep: 0.3, mat: "papier|#F4EFE2" };
  });
  E.j3_0.en = [1200, 745, 36.8]; E.j3_0.h = 1470; E.j3_h = { f: "zone", sur: "ar", en: [1200, 1989, 36.8], l: 110, h: 1020, mat: ENDUIT, mat2: SEC };   // la première couche du joint filmé : le haut au couteau, le reste d'un coup
  E.bande = { f: "objet", b: "bande", sur: "pl", en: [-1250, 700], cache: true }; E.pot = { f: "objet", b: "enduit_joint", k: 0, sur: "pl", en: [-1500, 620], tourne: [0, 0, 180], cache: true };
  var TETES = []; W1.concat(W2, W3, W4).forEach(function (n) { if (/_1$/.test(n) && n === "wq2_0_1") return; var e = E[n]; E["r" + n] = { f: "disque", sur: "ar", en: [e.en[0], e.en[1], 36.9], d: 34, ep: 0.5, mat: SEC }; TETES.push("r" + n); });
  E.pied_g = { f: "cordon", sur: "ar", pts: [[-1795, 5, 32], [-402, 5, 32]], d: 11, mat: "laque|#F4F4F0" }; E.pied_d = { f: "cordon", sur: "ar", pts: [[402, 5, 32], [1795, 5, 32]], d: 11, mat: "laque|#F4F4F0" };
  E.imp_g = { f: "zone", sur: "ar", en: [-1520, 1254, 38.2], l: 556, h: 2489, mat: "mur|#FFFFFF" }; E.imp_m = { f: "zone", sur: "ar", en: [-821, 1254, 38.2], l: 842, h: 2489, mat: "mur|#FFFFFF" }; E.imp_d = { f: "zone", sur: "ar", en: [1099, 1254, 38.2], l: 1398, h: 2489, mat: "mur|#FFFFFF" }; E.imp_h = { f: "zone", sur: "ar", en: [0, 2300, 38.2], l: 800, h: 398, mat: "mur|#FFFFFF" };

  // ============================================================ 1
  etape("Tracer au sol et au plafond", [
    g("cadre", { sur: "pl", vers: [100, -300, 600], large: 2900, el: 20 }),
    g("cadre", { sur: "pl", vers: [1420, 230], large: 950 }),
    g("tenir", { avec: "metre", sur: "pl", en: [1500, 924], angle: -90, long: 1800, duree: 1.6, dit: "Mesure depuis le mur parallèle la même distance aux deux bouts, et marque deux points." }),
    g("tracer", { quoi: "pt1", duree: 1.2 }),
    g("cadre", { sur: "pl", vers: [-1420, 230], large: 950 }),
    g("tenir", { avec: "metre", sur: "pl", en: [-1500, 924], angle: -90, long: 1800, duree: 1.6 }),
    g("tracer", { quoi: "pt2", duree: 1.2 }),
    g("tenir", { avec: "cordeau", sur: "pl", en: [-1560, 24], duree: 0.6, garde: true }),
    g("cadre", { sur: "pl", vers: [-700, 60], large: 1250, el: 30 }),
    g("montrer", { quoi: "fil", de: [0, 0, 20], duree: 0.8, dit: "Claque un trait au cordeau entre les deux, puis un second à 48 mm." }),
    g("changer", { quoi: "fil", depl: [0, 0, 60], duree: 1.2 }), g("changer", { quoi: "fil", depl: [0, 0, -60], duree: 0.12 }),
    g("poser", { quoi: "b1", duree: 0.1 }), g("retirer", { quoi: "fil", vers: [0, 0, 40], duree: 0.6 }),
    g("poser", { quoi: "b2", duree: 0.5 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "pl", vers: [80, 30], large: 1000 }),
    g("tracer", { quoi: "po1", duree: 1.2, dit: "Marque la porte : 80 cm de vide ici, ou la cote exacte donnée par la notice." }), g("tracer", { quoi: "po2", duree: 1.2 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "av", vers: [800, 1300], large: 2500, el: -8 }),
    g("poser", { quoi: "laser", de: [0, -300, 100], duree: 1.2 }),
    g("poser", { quoi: ["lh", "ld"], ensemble: true, duree: 1, dit: "Reporte les traits au plafond et sur les murs, au laser ou au fil à plomb." }),
    g("poser", { quoi: ["h1", "h2", "d1", "d2", "gauche"], ensemble: true, duree: 1.2 }),
    g("retirer", { quoi: ["lh", "ld"], vers: [0, 0, 0], duree: 0.1 }), g("retirer", { quoi: "laser", vers: [0, -400, 100], duree: 0.8 }),
    g("cadre", { sur: "pl", vers: [1000, 40], large: 980, el: 32 }),
    g("tracer", { quoi: "ms0", duree: 1, dit: "Marque l'emplacement des montants tous les 60 cm, en comptant depuis le mur de départ." }), g("tracer", { quoi: "ms1", duree: 1 }),
    g("poser", { quoi: ["ms2", "ms3", "ms4", "mh0", "mh1", "mh2", "mh3", "mh4"], ensemble: true, duree: 0.6 }),
    g("suivre", { avec: "detecteur", sur: "pl", pts: [[1450, 0], [850, 0]], vit: 300, dit: "Passe le détecteur le long de tous les traits." })
  ]);

  // ============================================================ 2
  etape("Fixer les rails", [
    g("cadre", { sur: "pl", vers: [470, -870], large: 560 }),
    g("poser", { quoi: ["cr_a", "cr_b"], ensemble: true, de: [0, -200, 150], duree: 1.2 }),
    g("couper", { avec: "cisaille", sur: "pl", pts: [[501, -930, 20], [501, -920, 14]], duree: 1.8, dit: "Coupe les rails à la cisaille, une aile après l'autre, puis l'âme." }),
    g("couper", { avec: "cisaille", sur: "pl", pts: [[501, -880, 20], [501, -870, 14]], duree: 1.6 }),
    g("couper", { avec: "cisaille", sur: "pl", pts: [[501, -922, 2], [501, -878, 2]], duree: 2 }),
    g("attendre", { duree: 0.2 }), g("retirer", { quoi: "cr_b", vers: [300, 0, 60], duree: 0.9 }),
    g("retirer", { quoi: "cr_a", vers: [0, 0, 120], duree: 0.5 }), g("poser", { quoi: ["dos", "rlx"], ensemble: true, de: [0, 0, 120], duree: 0.8 }),
    g("poser", { quoi: "colle", duree: 3, dit: "Colle la bande résiliente sous le rail du sol, sous celui du plafond et au dos des montants de départ." }),
    g("changer", { quoi: ["dos", "colle", "rlx"], depl: [0, 200, 200], alpha: 0, duree: 0.8 }),
    g("cadre", { sur: "pl", vers: [500, 0], large: 1700, el: 30 }),
    g("poser", { quoi: ["br_d", "rs_d", "br_g", "rs_g"], ensemble: true, de: [0, -200, 300], duree: 1.8, dit: "Pose le rail du sol entre les deux traits, en laissant libre le passage de la porte." }),
    g("cadre", { sur: "pl", vers: [520, 0, 70], large: 480, el: 30 }),
    g("dit", { dit: "Perce à travers le rail et fixe : une cheville à moins de 10 cm de chaque bout, puis une tous les 60 cm au plus.", duree: 1 }),
    g("percer", { avec: "perforateur", quoi: "tsd0", prof: 45, duree: 2 }),
    g("enfoncer", { quoi: "csd0", avec: "marteau", coups: 3 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "av", vers: [560, 2350], large: 1150, el: -14 }),
    g("poser", { quoi: ["br_h", "rh"], ensemble: true, de: [0, 200, 300], duree: 1.6, dit: "Fixe le rail du plafond de la même façon." }),
    g("percer", { avec: "perforateur", quoi: "th4", prof: 45, duree: 1.8 }), g("attendre", { duree: 0.2 }),
    g("montrer", { quoi: REST.concat("ch4"), ensemble: true, duree: 0.6 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "av", vers: [-600, 1230], large: 2500, el: 4 }),
    g("montrer", { quoi: ["plomb_f", "plomb"], ensemble: true, de: [0, 0, 60], duree: 1.2, dit: "Contrôle encore l'aplomb des deux rails avant de continuer." }),
    g("cadre", { sur: "av", vers: [-600, 90], large: 420, el: 18 }), g("attendre", { duree: 2.4 }),
    g("retirer", { quoi: ["plomb_f", "plomb"], vers: [0, 0, 100], duree: 0.4 })
  ]);

  // ============================================================ 3
  etape("Monter l'ossature", [
    g("cadre", { sur: "av", vers: [1000, 1250], large: 2450, el: 4 }),
    g("tenir", { avec: "metre", sur: "av", en: [1500, 1250, 30], angle: 90, long: 2490, duree: 1.4, dit: "Mesure la hauteur à chaque montant et coupe à cette hauteur moins 1 cm." }),
    g("poser", { quoi: ["dm0", "m0"], ensemble: true, de: [0, 0, 300], duree: 1.6 }),
    g("cadre", { sur: "av", vers: [1740, 850], large: 560, az: -44 }),
    g("dit", { dit: "Fixe le premier montant contre le mur, bande résiliente au dos, chevilles tous les 60 cm au plus.", duree: 1 }),
    g("percer", { avec: "perforateur", quoi: "tm1", prof: 45, duree: 1.8 }), g("enfoncer", { quoi: "cm1", avec: "marteau", coups: 2 }),
    g("montrer", { quoi: ["cm0", "cm2", "cm3", "cm4"], ensemble: true, duree: 0.4 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "av", vers: [1100, 1250], large: 2450, el: 4 }),
    g("changer", { quoi: "m1", penche: [80, 0, 0], duree: 0.05 }),
    g("poser", { quoi: "m1", de: [0, 0, -420], duree: 1.6 }),
    g("changer", { quoi: "m1", penche: [0, 0, 0], duree: 1.8, dit: "Place les autres tous les 60 cm d'axe en axe, ouvertures du même côté, trous de passage à la même hauteur." }),
    g("cadre", { sur: "av", vers: [0, 1250], large: 3100, el: 5 }),
    g("poser", { quoi: ["m2", "m3", "m4", "mf"], de: [0, 0, -420], duree: 1.2 }),
    g("montrer", { quoi: TROUS.m1.concat(TROUS.m2, TROUS.m3, TROUS.m4), ensemble: true, de: [0, 0, 0], duree: 0.1 }),
    g("cadre", { sur: "av", vers: [1200, 1000], large: 700 }),
    g("tenir", { avec: "niveau", sur: "av", en: [1200, 1000, 24], angle: 98, duree: 2, dit: "Contrôle l'aplomb au niveau." }),
    g("cadre", { sur: "av", vers: [1200, 70], large: 380, el: 14 }),
    g("visser", { quoi: "vm1b", duree: 2, dit: "Puis tiens chaque montant avec une vis métal en haut et en bas." }), g("attendre", { duree: 0.2 }),
    g("montrer", { quoi: VM, ensemble: true, duree: 0.3 })
  ]);

  // ============================================================ 4
  etape("Encadrer la porte", [
    g("cadre", { sur: "av", vers: [0, 1250], large: 2600, el: 5 }),
    g("poser", { quoi: ["pd", "pg"], de: [0, 0, -420], duree: 1.6, dit: "Pose un montant entier de chaque côté du vide, dos tourné vers la porte, vissé dans les rails en haut et en bas." }),
    g("montrer", { quoi: ["vpdb", "vpdh", "vpgb", "vpgh"], ensemble: true, duree: 0.4 }),
    g("cadre", { sur: "pl", vers: [250, -780], large: 720 }),
    g("poser", { quoi: ["lc", "ld_", "lg_"], ensemble: true, de: [0, -200, 200], duree: 1.2, dit: "Coupe un rail à la largeur du vide plus 30 cm, entaille les ailes à 15 cm de chaque bout et plie." }),
    g("couper", { avec: "cisaille", sur: "pl", pts: [[398, -830, 22], [398, -822, 2]], duree: 1.8 }), g("attendre", { duree: 0.2 }),
    g("changer", { quoi: "ld_", penche: [0, -90, 0], duree: 1.2 }), g("changer", { quoi: "lg_", penche: [0, 90, 0], duree: 1.2 }),
    g("cadre", { sur: "av", vers: [0, 1500], large: 2400, el: 2 }),
    g("changer", { quoi: ["lc", "ld_", "lg_"], pos: [0, 800, 2101], duree: 2.2, dit: "Visse ce linteau de niveau entre les deux montants, à la hauteur donnée par la notice." }),
    g("cadre", { sur: "av", vers: [140, 2170], large: 900, el: 6 }),
    g("tenir", { avec: "niveau", sur: "pl", en: [0, -12, 2129.5], angle: 0, duree: 1.8 }),
    g("visser", { quoi: "vl1", duree: 1.8 }), g("attendre", { duree: 0.2 }), g("montrer", { quoi: "vl2", duree: 0.3 }),
    g("poser", { quoi: "mb", de: [0, 0, -300], duree: 1.6, dit: "Ajoute un bout de montant au milieu, du linteau au plafond, sur le repère des 60 cm." }),
    g("cadre", { sur: "av", vers: [0, 1150], large: 2300, el: 4 }),
    g("tenir", { avec: "metre", sur: "av", en: [0, 1054, 26], angle: 69.2, long: 2240, duree: 1.6, dit: "Les deux diagonales du vide sont égales à 2 mm près, et les montants sont d'aplomb." }),
    g("tenir", { avec: "metre", sur: "av", en: [0, 1054, 26], angle: 110.8, long: 2240, duree: 1.6 })
  ]);

  // ============================================================ 5
  etape("Visser la première face", [
    g("cadre", { sur: "pl", vers: [900, -1650, 60], large: 1050 }),
    g("poser", { quoi: "rgl", de: [0, -200, 200], duree: 1 }),
    g("couper", { sur: "pl", pts: [[1000.5, -1060, 65], [1000.5, -2240, 65]], duree: 3.4, dit: "Coupe les plaques à la hauteur moins 1 cm : cutter d'un côté, on casse, cutter dans le pli." }),
    g("attendre", { duree: 0.2 }), g("retirer", { quoi: "rgl", vers: [-300, 0, 200], duree: 0.6 }),
    g("changer", { quoi: "sol_b", penche: [0, 26, 0], duree: 0.8 }), g("retirer", { quoi: "sol_b", vers: [200, 0, 0], duree: 0.8 }),
    g("cadre", { sur: "av", vers: [1000, 1250], large: 2500, el: 4 }),
    g("retirer", { quoi: ["sol_a"].concat(PILE), vers: [0, 300, 400], duree: 0.3 }),
    g("poser", { quoi: ["cal1", "cal2"], ensemble: true, de: [0, -160, 60], duree: 0.8 }),
    g("poser", { quoi: "p1", de: [500, 0, 0], duree: 1.8, dit: "Pars du mur avec une plaque entière, plaquée contre le plafond." }),
    g("cadre", { sur: "av", vers: [1200, 1220], large: 720 }),
    g("visser", { quoi: ["wp1_1_4", "wp1_1_3"], duree: 2, dit: "Visse tous les 30 cm sur chaque montant, à 1 cm au moins des bords." }), g("attendre", { duree: 0.2 }),
    g("montrer", { quoi: V1.filter(function (n) { return n !== "wp1_1_4" && n !== "wp1_1_3"; }), ensemble: true, duree: 0.5 }),
    g("cadre", { sur: "av", vers: [200, 1250], large: 2700, el: 4 }),
    g("poser", { quoi: "p2", de: [500, 0, 0], duree: 1.8, dit: "Autour de la porte, découpe la plaque d'un seul morceau, en U ou en L : aucun joint au coin de la porte." }),
    g("montrer", { quoi: V2, ensemble: true, duree: 0.5 }),
    g("cadre", { sur: "av", vers: [480, 2050], large: 900, el: -4 }),
    g("dit", { dit: "Garde au moins 20 cm entre le bord de la porte et le premier joint qui monte du sol au plafond.", duree: 4 }),
    g("cadre", { sur: "av", vers: [0, 1250], large: 3100, el: 5 }),
    g("poser", { quoi: "p3", de: [500, 0, 0], duree: 1.4 }), g("montrer", { quoi: V3, ensemble: true, duree: 0.5 }),
    g("retirer", { quoi: ["cal1", "cal2"], vers: [0, -200, 0], duree: 0.4 }), g("retirer", { quoi: "cm1", vers: [0, 0, 0], duree: 0.05 })
  ]);

  // ============================================================ 6 : on passe de l'autre côté, la cloison y est encore ouverte
  etape("Garnir l'intérieur", [
    g("cadre", { sur: "ar", vers: [0, 1250], large: 3000 }),
    g("dit", { dit: "C'est le moment où la cloison est ouverte, et il ne reviendra pas.", duree: 3 }),
    g("cadre", { sur: "ar", vers: [1200, 650], large: 1250 }),
    g("poser", { quoi: "gaine", de: [0, 0, 260], duree: 2, dit: "Passe les gaines électriques dans les trous des montants, sans arête vive ; aucun câble hors d'une gaine." }),
    g("cadre", { sur: "ar", vers: [-950, 1500], large: 800 }),
    g("poser", { quoi: "renfort", de: [0, 0, 260], duree: 1.6, dit: "Visse les renforts en bois entre les montants : meuble haut, télé, lavabo, barre d'appui." }),
    g("visser", { quoi: ["vr0", "vr1"], duree: 1.8 }), g("attendre", { duree: 0.2 }), g("montrer", { quoi: ["vr2", "vr3"], ensemble: true, duree: 0.3 }),
    g("cadre", { sur: "ar", vers: [0, 1250], large: 3000 }),
    g("poser", { quoi: ISO, de: [0, 0, 320], duree: 1.2, dit: "Glisse la laine entre les montants, sans la tasser ni laisser de vide, gaines au bas de la laine." }),
    g("cadre", { sur: "ar", vers: [-900, 850], large: 1650 }),
    g("tenir", { avec: "metre", sur: "ar", en: [-900, 705, 24], angle: 90, long: 1410, duree: 1.6, dit: "Mesure depuis le sol et depuis le mur la position de chaque renfort et de chaque gaine, et prends une photo." })
  ]);

  // ============================================================ 7
  etape("Fermer la deuxième face", [
    g("cadre", { sur: "ar", vers: [-900, 1250], large: 2500, az: 192, el: 4 }),
    g("poser", { quoi: "q1", de: [0, 0, 400], duree: 1.6, dit: "Pars du même mur que la première face, avec une bande de 60 cm." }),
    g("montrer", { quoi: W1, ensemble: true, duree: 0.4 }),
    g("cadre", { sur: "ar", vers: [0, 1250], large: 3000, el: 4 }),
    g("poser", { quoi: "q2", de: [-500, 0, 0], duree: 1.6 }), g("montrer", { quoi: W2, ensemble: true, duree: 0.4 }),
    g("poser", { quoi: "q3", de: [-500, 0, 0], duree: 1.6, dit: "Au-dessus de la porte, place le joint au milieu du linteau, sur le bout de montant." }),
    g("cadre", { sur: "ar", vers: [885, 330], large: 560, el: 12 }),
    g("dit", { dit: "Perce au fur et à mesure les trous des boîtes, avant de visser la plaque, en reportant les cotes.", duree: 1 }),
    g("percer", { quoi: "tb", prof: 18, duree: 2.2 }),
    g("attendre", { duree: 0.2 }), g("poser", { quoi: "boite", de: [0, 0, 160], duree: 1.2 }),
    g("cadre", { sur: "ar", vers: [600, 1300], large: 720 }),
    g("visser", { quoi: ["wq3_2_4", "wq3_2_5"], duree: 1.8, dit: "Visse tous les 30 cm, du milieu vers les bords." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "ar", vers: [0, 1250], large: 3000, el: 5 }),
    g("montrer", { quoi: W3.filter(function (n) { return n !== "wq3_2_4" && n !== "wq3_2_5"; }), ensemble: true, duree: 0.4 }),
    g("poser", { quoi: "q4", de: [-500, 0, 0], duree: 1.4 }), g("montrer", { quoi: W4, ensemble: true, duree: 0.4 })
  ]);

  // ============================================================ 8
  etape("Traiter les joints et le pied", [
    g("cadre", { sur: "ar", vers: [600, 700], large: 1700 }),
    g("poser", { quoi: ["pot", "bande"], ensemble: true, de: [0, 300, 200], duree: 1, dit: "Rebouche les trous de vis et les accrocs, puis pose les bandes sur tous les raccords et dans les angles." }),
    g("cadre", { sur: "ar", vers: [1150, 1950], large: 950, el: 2 }),
    g("etaler", { quoi: "j3_h", sens: "v", passes: 1 }), g("poser", { quoi: "j3_0", duree: 0.2 }),
    g("attendre", { duree: 0.2 }), g("poser", { quoi: "j3_b", duree: 0.8 }),
    g("suivre", { avec: "couteau", sur: "ar", pts: [[1200, 2470, 37.4], [1200, 1560, 37.4]], lent: true }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "ar", vers: [0, 1250], large: 3000, el: 5 }),
    g("poser", { quoi: ["j1_0", "j2_0", "j1_b", "j2_b"], ensemble: true, duree: 1 }), g("montrer", { quoi: TETES, ensemble: true, de: [0, 0, 0.1], duree: 0.4 }),
    g("poser", { quoi: ["j1_1", "j2_1", "j3_1"], ensemble: true, duree: 1.4, dit: "Suis le guide « Faire les bandes à joint du placo » pour les trois passes et le ponçage." }), g("poser", { quoi: ["j1_2", "j2_2", "j3_2"], ensemble: true, duree: 1.4 }),
    g("cadre", { sur: "ar", vers: [-1000, 90], large: 700, el: 16 }),
    g("cordon", { quoi: "pied_g", duree: 6, dit: "Ferme le vide du bas au mastic acrylique." }), g("attendre", { duree: 0.2 }), g("poser", { quoi: "pied_d", duree: 0.3 }),
    g("cadre", { sur: "ar", vers: [-900, 1250], large: 2400, el: 4 }),
    g("peindre", { quoi: "imp_g", avec: "rouleau", sens: "v", passes: 2, dit: "Passe une impression sur toute la surface avant la peinture ou le papier peint." }),
    g("cadre", { sur: "ar", vers: [0, 1250], large: 3000, el: 5 }),
    g("poser", { quoi: ["imp_m", "imp_h", "imp_d"], ensemble: true, duree: 1.4 }), g("attendre", { duree: 1.6 })
  ]);

  Film.definir("cloison-placo", {
    titre: "Monter une cloison en placo",
    lieu: { sorte: "piece", sur: "av", h: 2500, larg: 3600, prof: 11500, sans_plinthe: true, plafond_mat: "mat|#F0ECE3", sol: "enduit|#B4AFA6", mur: "mur|#E3DDCF", supports: SUP },
    elements: E, etapes: etapes
  });
})();
