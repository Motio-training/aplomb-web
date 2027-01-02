// Film du tutoriel « Poser un bloc-porte intérieur » : une cloison coupée en deux pièces, l'ancienne porte et son cadre, puis le bloc neuf couché, calé, fixé, moussé, fini. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, etapes = [];
  var BOIS = "resineux|#E0C495", PORTE_N = "chenefil|#D9B98A", VIEUX = "laque|#D9CFB8", VIEUX_P = "laque|#CDBF9F", MUR = "mur|#D5DED8", ACIER = "acier|#B4B8BB", COUPE = "papier|#EDEAE2", MOUSSE = "enduit|#EBD9A0", PAPIER = "papier|#C9A06C", RUBAN = "papier|#3F7FC4";
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function etape(titre, gestes) { etapes.push({ titre: titre, gestes: gestes }); }
  function b(n, sur, u0, u1, v0, v1, w, ep, mat, o) { E[n] = Object.assign({ f: "boite", sur: sur, en: [(u0 + u1) / 2, (v0 + v1) / 2, w], l: u1 - u0, h: v1 - v0, ep: ep, mat: mat }, o || {}); return n; }

  function debout(n) { var e = E[n], l = e.l; e.l = e.h; e.h = l; e.a = 90; return n; }   // le fil du bois dans la hauteur

  // cl : la face de la cloison, devant soi. rd, rg : la feuillure du cadre neuf, à droite (paumelles) et à gauche (serrure). td, tg : la tranche de la cloison dans l'ouverture.
  // co : le bloc couché devant, sa face arrière dessus, les pieds à gauche. bt : le bout des pieds. ch : la tranche de la porte ouverte d'équerre. pl : pour les baguettes d'onglet (u l'épaisseur, v la largeur, w la hauteur).
  var Y = -1400, F = 72, XC = -900, YC = -2350, ZC = 62;
  var SUP = {
    cl: { o: [0, Y, 0], u: [1, 0, 0], v: [0, 0, 1], vue: [-24, 9] },
    rd: { o: [368, Y, 0], u: [0, -1, 0], v: [0, 0, 1], vue: [-66, 8] }, rg: { o: [-368, Y, 0], u: [0, 1, 0], v: [0, 0, 1], vue: [34, 8] },
    td: { o: [402, Y, 0], u: [0, -1, 0], v: [0, 0, 1], vue: [-60, 8] }, tg: { o: [-402, Y, 0], u: [0, 1, 0], v: [0, 0, 1], vue: [38, 8] },
    co: { o: [XC, YC, ZC], u: [0, -1, 0], v: [1, 0, 0], vue: [-26, 34] }, bt: { o: [XC, YC, ZC], u: [0, -1, 0], v: [0, 0, 1], vue: [-62, 24] },
    ch: { o: [339.5, Y - 738.5, 0], u: [1, 0, 0], v: [0, 0, 1], vue: [-30, 8] },
    pl: { o: [0, Y, 0], u: [0, -1, 0], v: [1, 0, 0], vue: [-24, 9] }
  };

  // ------------------------------------------------------------ la cloison : deux plaques, des montants, l'ouverture de 804 sur 2082
  [["a", -13], ["r", -F]].forEach(function (q) { b("pg" + q[0], "cl", -1500, -402, 0, 2500, q[1], 13, MUR); b("pd" + q[0], "cl", 402, 1800, 0, 2500, q[1], 13, MUR); b("ph" + q[0], "cl", -402, 402, 2082, 2500, q[1], 13, MUR); });
  b("mg", "cl", -450, -402, 0, 2500, -59, 46, BOIS); b("md", "cl", 402, 450, 0, 2500, -59, 46, BOIS); b("ml", "cl", -402, 402, 2082, 2130, -59, 46, BOIS); b("me", "cl", -1494, -1446, 0, 2500, -59, 46, BOIS);
  b("plg", "cl", -1500, -441, 0, 80, 0, 12, "laque|#F4F2EC"); b("pld", "cl", 441, 1788, 0, 80, 0, 12, "laque|#F4F2EC");
  b("inter", "cl", -640, -560, 1060, 1140, 0, 8, "plastique|#F3F2EE", { r: 6 }); b("bascule", "cl", -627, -573, 1073, 1127, 8, 4, "plastique|#FBFAF7", { r: 3 });

  // ------------------------------------------------------------ une porte sur ses paumelles (à droite), et son cadre ; tout ce qui tourne a son pivot sur l'axe
  var AXE = [366.5, 7], PAU = [250, 1040, 1830];
  function vantail(p, mat, liste) {
    function k(n) { liste.push(n); }
    k(debout(b(p + "ame", "cl", -365, 365, 8, 2045, -40, 40, mat)));
    PAU.forEach(function (v, i) { E[p + "noeud" + i] = { f: "tube", sur: "cl", en: [AXE[0], v, 0], pts: [[AXE[0], v - 2, AXE[1]], [AXE[0], v + 48, AXE[1]]], d: 13, mat: ACIER }; k(p + "noeud" + i); k(b(p + "lp" + i, "cl", 365, 365.6, v - 48, v + 48, -32, 32, ACIER)); });
  }
  function cadreDe(p, mat, liste) {
    function k(n) { liste.push(n); }
    k(b(p + "jd", "cl", 368, 392, 0, 2048, -F, F, mat)); k(b(p + "bd", "cl", 356, 368, 0, 2036, -F, 30, mat));
    k(b(p + "jgb", "cl", -392, -368, 0, 1040, -F, F, mat)); k(b(p + "bgb", "cl", -368, -356, 0, 1040, -F, 30, mat)); k(b(p + "jgh", "cl", -392, -368, 1040, 2048, -F, F, mat)); k(b(p + "bgh", "cl", -368, -356, 1040, 2036, -F, 30, mat));
    k(b(p + "tr", "cl", -392, 392, 2048, 2072, -F, F, mat)); k(b(p + "bt", "cl", -368, 368, 2036, 2048, -F, 30, mat));
    PAU.forEach(function (v, i) { E[p + "bas" + i] = { f: "tube", sur: "cl", en: [AXE[0], v, 0], pts: [[AXE[0], v - 48, AXE[1]], [AXE[0], v - 4, AXE[1]]], d: 13, mat: ACIER }; k(p + "bas" + i); k(b(p + "lc" + i, "cl", 367.4, 368, v - 48, v + 48, -32, 32, ACIER)); });
  }
  function pivoter(liste) { liste.forEach(function (n) { var e = E[n]; e.pivot = [AXE[0] - e.en[0], 0, AXE[1] - (e.en[2] || 0)]; }); }

  var VP = [], VC = [], NP = [], NC = [];
  vantail("v_", VIEUX_P, VP); cadreDe("v_", VIEUX, VC);
  E.v_poignee = { f: "objet", b: "poignees", k: 4, sur: "cl", en: [-258, 1040, 0], tourne: [-90, 0, 9], ancre: [0.5, 0.5, 0] }; E.v_poignee2 = { f: "objet", b: "poignees", k: 0, sur: "cl", en: [-258, 1040, -40], tourne: [-90, 0, 192], ancre: [0.5, 0.5, 1] }; VP.push("v_poignee", "v_poignee2"); pivoter(VP);
  b("v_bg", "cl", -440, -380, 0, 2060, 0, 14, VIEUX); b("v_bd", "cl", 380, 440, 0, 2060, 0, 14, VIEUX); b("v_bh", "cl", -440, 440, 2060, 2120, 0, 14, VIEUX);

  vantail("n_", PORTE_N, NP); cadreDe("n_", BOIS, NC);
  [-180, 0, 180].forEach(function (u, i) { NP.push(b("n_ra" + i, "cl", u - 1.5, u + 1.5, 8, 2045, 0, 0.3, "mat|#8C6B42"), b("n_rr" + i, "cl", u - 1.5, u + 1.5, 8, 2045, -40.3, 0.3, "mat|#8C6B42")); });
  // l'entretoise du bas, celle du milieu, le ruban du parement
  var ENT = [b("ent0", "cl", -356, 356, 30, 75, -F, 30, "resineux|#C79F6B"), b("ent1", "cl", -356, 356, 985, 1030, -F, 30, "resineux|#C79F6B")];
  var RUB = [b("rub0", "cl", 370, 390, 4, 2068, 0, 0.5, RUBAN), b("rub1", "cl", -390, -370, 4, 2068, 0, 0.5, RUBAN), b("rub2", "cl", -370, 370, 2050, 2068, 0, 0.5, RUBAN)];
  // la serrure dans la tranche, les poignées, ce que l'on voit d'elles porte fermée
  var SER = [b("se_boite", "cl", -364, -300, 955, 1130, -29, 18, "acier|#5A6068"), b("se_tete", "cl", -365.8, -364.4, 930, 1155, -31, 22, "inox|#D3D6D9"), b("se_pene", "cl", -376, -365.8, 1050, 1078, -26, 12, "laiton|#C9A24B", { r: 2 })];
  SER.forEach(function (n) { NP.push(n); E[n].cache = true; });
  E.poi_a = { f: "objet", b: "poignees", k: 4, sur: "cl", en: [-258, 1040, 0], tourne: [-90, 0, 9], ancre: [0.5, 0.5, 0], cache: true }; E.poi_r = { f: "objet", b: "poignees", k: 0, sur: "cl", en: [-258, 1040, -40], tourne: [-90, 0, 192], ancre: [0.5, 0.5, 1], cache: true };
  NP.push("poi_a", "poi_r");
  // le vernis : la face en deux morceaux (la planche de la poignée à part, sa rainure cache le raccord) et la tranche
  var VERNIS = "laque|#B4762F";
  [["ver_f", -178, 365, 8, 2045], ["ver_g", -365, -182, 8, 2045]].forEach(function (q) { E[q[0]] = { f: "zone", sur: "cl", en: [(q[1] + q[2]) / 2, (q[3] + q[4]) / 2, 0.5], l: q[2] - q[1], h: q[4] - q[3], mat: VERNIS, mat2: VERNIS, opacite: 0.42 }; NP.push(q[0]); });
  E.ver_c = { f: "zone", sur: "ch", en: [0, 1026, 0.9], l: 40, h: 2037, mat: VERNIS, mat2: VERNIS, opacite: 0.42 };
  pivoter(NP);
  NC.concat(NP, ENT, RUB).forEach(function (n) { E[n].cache = true; });
  var TIENT = NP.filter(function (n) { return SER.indexOf(n) < 0 && !/^(poi_|ver_)/.test(n); });

  // ------------------------------------------------------------ ce que l'ancien cadre laisse : du plâtre, des clous, des gravats
  [["tg", 1], ["td", -1]].forEach(function (q, j) { [[180, 90], [620, 130], [1130, 70], [1560, 120], [1900, 80]].forEach(function (z, i) { E["pla" + j + i] = { f: "zone", sur: q[0], en: [q[1] * 36, z[0] + j * 110, 0.5], l: 58, h: z[1], ep: 5, rond: true, plein: true, mat: "enduit|#EDE8DC", mat2: "enduit|#EDE8DC", fait: true }; }); });
  E.gravats = { f: "zone", sur: "sol", en: [0, -480, 0.5], l: 860, h: 420, rond: true, opacite: 0.75, mat: "enduit|#E9E4D8", mat2: "enduit|#E9E4D8" };
  [["mk0", "tg", 0, 70], ["mk1", "td", -70, 0]].forEach(function (q) { E[q[0]] = { f: "trait", sur: q[1], pts: [[q[2] + 1, 5, 0.6], [q[3] - 1, 5, 0.6]], l: 3, couleur: "#2B2B2B" }; });

  // ------------------------------------------------------------ le bloc couché, face arrière dessus : le pied trop long, le vernis des bouts, les entretoises, le ruban
  var CO = [], COE = [], COR = [], LONG = 14;
  // w de la face arrière : 0 dessus, -72 dessous
  function co(n, u0, u1, v0, v1, w0, ep, mat, liste, o) { b(n, "co", u0, u1, v0, v1, w0, ep, mat, Object.assign({ cache: true }, o || {})); liste.push(n); }
  co("c_jd", -392, -368, 0, 2048, 0, F, BOIS, CO); co("c_bd", -368, -356, 0, 2036, 42, 30, BOIS, CO); co("c_jg", 368, 392, 0, 2048, 0, F, BOIS, CO); co("c_bg", 356, 368, 0, 2036, 42, 30, BOIS, CO);
  co("c_tr", -392, 392, 2048, 2072, 0, F, BOIS, CO); co("c_bt", -356, 356, 2036, 2048, 42, 30, BOIS, CO); co("c_p", -365, 365, 8, 2045, 0, 40, PORTE_N, CO); debout("c_p");
  [-180, 0, 180].forEach(function (u, i) { co("c_r" + i, u - 1.5, u + 1.5, 8, 2045, 40, 0.3, "mat|#8C6B42", CO); });
  co("c_trop", 368, 392, -LONG, 0, 0, F, BOIS, CO); b("tas0", "co", -430, 430, 260, 320, -ZC, ZC, "resineux|#C79F6B", { cache: true }); b("tas1", "co", -430, 430, 1720, 1780, -ZC, ZC, "resineux|#C79F6B", { cache: true });
  co("c_e0", -356, 356, 30, 75, 42, 30, "resineux|#C79F6B", COE); co("c_e1", -356, 356, 985, 1030, 42, 30, "resineux|#C79F6B", COE);
  [["c_t0", 380], ["c_t1", -380]].forEach(function (q) { E[q[0]] = { f: "ruban", sur: "co", pts: [[q[1], 4, F + 0.3], [q[1], 2068, F + 0.3]], l: 20, ep: 0.5, mat: RUBAN }; COR.push(q[0]); });
  E.c_trait = { f: "trait", sur: "co", pts: [[366, 0, F + 0.4], [394, 0, F + 0.4]], l: 2.4, couleur: "#2B2B2B" };
  [["bo0", 380], ["bo1", -380]].forEach(function (q) { E[q[0]] = { f: "zone", sur: "bt", en: [q[1], 36, 0.6], l: 24, h: 72, opacite: 0.55, mat: "laque|#9A6227", mat2: "laque|#9A6227" }; });
  E.pot = { f: "objet", b: "pot_vernis", sur: "sol", en: [XC - 190, YC + 1000 - 250], cache: true };

  // ------------------------------------------------------------ les cales : une devant, une derrière, face à chaque paumelle ; puis coupées à fleur
  var VK = [1925, 1135, 345], KD = [], KG = [], KF = [];
  VK.forEach(function (v, i) {
    E["kd" + i] = { f: "objet", b: "cales_biaises", k: 0, sur: "cl", en: [393, v, -70], ech: 0.62, tourne: [0, -90, 0], cache: true }; KD.push("kd" + i); E["kg" + i] = { f: "objet", b: "cales_biaises", k: 0, sur: "cl", en: [-402, v, -70], ech: 0.62, tourne: [0, -90, 0], cache: true }; KG.push("kg" + i);
    KF.push(b("fd" + i, "cl", 392, 402, v - 15, v + 15, -F, F, "resineux|#DDBF8E", { cache: true }), b("fg" + i, "cl", -402, -392, v - 15, v + 15, -F, F, "resineux|#DDBF8E", { cache: true }));
    E["td" + i] = { f: "trou", sur: "rd", en: [-20, v], d: 5 }; E["sd" + i] = { f: "vis", sur: "rd", en: [-20, v], d: 9, long: 90, mat: "acier|#C9CDD1" };
    E["tg" + i] = { f: "trou", sur: "rg", en: [20, v], d: 5 }; E["sg" + i] = { f: "vis", sur: "rg", en: [20, v], d: 9, long: 90, mat: "acier|#C9CDD1" };
  });

  // ------------------------------------------------------------ les cartons du jeu, la mousse par points, gonflée, puis coupée à ras
  var CAR = [], P1 = [], P2 = [], GR = [], RAS = [];
  [260, 900, 1700].forEach(function (v, i) { CAR.push(b("ca" + i, "cl", -367.8, -365.2, v - 32, v + 32, -34, 84, PAPIER, { cache: true })); });
  [-200, 200].forEach(function (u, i) { CAR.push(b("cah" + i, "cl", u - 32, u + 32, 2045.2, 2047.8, -34, 84, PAPIER, { cache: true })); });
  var PT = [70, 500, 760, 1330, 1620];
  PT.forEach(function (v, i) {
    [["g", -397, P1], ["d", 397, P2]].forEach(function (q) {
      E["mp" + q[0] + i] = { f: "cordon", sur: "cl", pts: [[q[1], v, -9], [q[1], v + 90, -9]], d: 10, mat: MOUSSE }; q[2].push("mp" + q[0] + i);
      E["mg" + q[0] + i] = { f: "cordon", sur: "cl", pts: [[q[1], v - 55, -2], [q[1] + 1, v + 30, 1], [q[1] - 1, v + 95, 0], [q[1], v + 150, -2]], d: 19, mat: "enduit|#E2C987" }; GR.push("mg" + q[0] + i);
      RAS.push(b("mr" + q[0] + i, "cl", q[1] - 5, q[1] + 5, v - 60, v + 155, -40, 39.5, "enduit|#E9D5A0", { cache: true }));
    });
  });
  E.bombe = { f: "objet", b: "mousse_expansive", sur: "sol", en: [-397, -738, PT[0] + 153], tourne: [0, 0, 90], pivot: [0, 0, 0], cache: true };
  E.spray = { f: "objet", b: "spray_desinfectant", sur: "sol", en: [-397, -560, 120], tourne: [0, 0, 90], cache: true };

  // ------------------------------------------------------------ les baguettes d'onglet, la gâche
  function bag(n, pts) { E[n] = { f: "profile", sur: "pl", en: [6, 0, 0], l: 12, coupe: pts, plein: true, mat: BOIS, cache: true }; return n; }
  var BAG = [bag("bagg", [[-440, 0], [-380, 0], [-380, 2060], [-440, 2120]]), bag("bagd", [[380, 0], [440, 0], [440, 2120], [380, 2060]]), bag("bagh", [[-440, 2120], [-380, 2060], [380, 2060], [440, 2120]])];
  b("gache", "rg", 9, 33, 960, 1130, 0, 1.6, "inox|#D3D6D9", { cache: true, r: 0.8 }); b("gache_t", "rg", 13, 29, 1046, 1082, 1.6, 0.3, "mat|#1D1B18", { cache: true }); b("gache_b", "rg", 13, 29, 990, 1022, 1.6, 0.3, "mat|#1D1B18", { cache: true });
  E.gv0 = { f: "vis", sur: "rg", en: [21, 1108, 1.6], d: 8, long: 25, mat: ACIER }; E.gv1 = { f: "vis", sur: "rg", en: [21, 974, 1.6], d: 8, long: 25, mat: ACIER };
  E.tv0 = { f: "vis", sur: "ch", en: [0, 1142, 0.9], d: 7, long: 25, mat: ACIER }; E.tv1 = { f: "vis", sur: "ch", en: [0, 943, 0.9], d: 7, long: 25, mat: ACIER };

  // ============================================================ 1
  etape("Mesurer et choisir le sens", [
    g("cadre", { sur: "cl", vers: [60, 1080, 0], large: 2600, az: -24, el: 9 }),
    g("changer", { quoi: VP, penche: [0, 95, 0], duree: 1.6 }),
    g("tenir", { avec: "metre", sur: "cl", en: [0, 1900, 2], angle: 0, long: 736, duree: 1.1, dit: "Mesure trois largeurs et deux hauteurs." }), g("tenir", { avec: "metre", sur: "cl", en: [0, 1050, 2], angle: 0, long: 736, duree: 0.9 }), g("tenir", { avec: "metre", sur: "cl", en: [0, 160, 2], angle: 0, long: 736, duree: 0.9 }),
    g("tenir", { avec: "metre", sur: "cl", en: [-330, 1024, 2], angle: 90, long: 2048, duree: 1.1 }), g("tenir", { avec: "metre", sur: "cl", en: [320, 1024, 2], angle: 90, long: 2048, duree: 0.9 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "cl", vers: [380, 1300, -30], large: 620, az: -58, el: 12 }),
    g("tenir", { avec: "metre", sur: "rd", en: [-36, 1420, 14], angle: 0, long: 100, duree: 1.8, dit: "Mesure l'épaisseur de la cloison, plaques comprises." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "cl", vers: [0, 700, 0], large: 1900, az: -24, el: 14 }),
    g("tenir", { avec: "niveau", sur: "cl", en: [-410, 1150, 14], angle: 97, duree: 1.4, dit: "Contrôle l'aplomb de l'ouverture et le niveau du sol entre les deux côtés." }), g("tenir", { avec: "niveau", sur: "sol", en: [0, -430, 1], angle: 97, duree: 1.4 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "cl", vers: [60, 1000, 200], large: 2900, az: -24, el: 14 }),
    g("changer", { quoi: VP, penche: [0, 12, 0], duree: 1.5, dit: "Mime l'ouverture : meuble, radiateur, interrupteur." }), g("changer", { quoi: VP, penche: [0, 100, 0], duree: 1.5 }),
    g("attendre", { duree: 2, dit: "Note « poussant gauche » ou « poussant droit »." })
  ]);

  // ============================================================ 2
  etape("Préparer l'ouverture", [
    g("cadre", { sur: "cl", vers: [0, 1100, 0], large: 2500, az: -24, el: 9 }),
    g("changer", { quoi: VP, depl: [0, 90, 0], duree: 0.8, dit: "Dépose la porte, puis les baguettes au cutter et au pied-de-biche." }), g("changer", { quoi: VP, depl: [500, 90, 700], alpha: 0, duree: 1 }),
    g("couper", { sur: "cl", pts: [[-441, 100, 1], [-441, 2120, 1], [441, 2120, 1], [441, 100, 1]], duree: 3 }), g("attendre", { duree: 0.2 }),
    g("changer", { quoi: "v_bh", depl: [0, 0, 260], alpha: 0, duree: 0.6 }), g("changer", { quoi: ["v_bg", "v_bd"], depl: [0, 0, 260], alpha: 0, duree: 0.7 }),
    g("cadre", { sur: "cl", vers: [-340, 1060, 0], large: 900, az: 54, el: 24 }),
    g("couper", { avec: "scie", sur: "rg", pts: [[-4, 1040, 13], [70, 1040, 1]], duree: 3, dit: "Scie un montant au milieu et tire vers le vide." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "cl", vers: [0, 1060, 0], large: 2300, az: 14, el: 9 }),
    g("changer", { quoi: ["v_jgb", "v_bgb"], depl: [260, 0, 160], alpha: 0, duree: 0.8 }), g("changer", { quoi: ["v_jgh", "v_bgh"], depl: [260, -60, 160], alpha: 0, duree: 0.8 }), g("changer", { quoi: VC.filter(function (n) { return !/_(jg|bg)[bh]$/.test(n); }), depl: [-160, -60, 300], alpha: 0, duree: 0.9 }),
    g("poser", { quoi: "gravats", duree: 0.05 }),
    g("cadre", { sur: "tg", vers: [36, 700, 0], large: 1000, az: 44, el: 10 }),
    g("gratter", { quoi: "pla01", retire: true, duree: 1.6, dit: "Gratte les restes de plâtre et les clous." }), g("gratter", { quoi: "pla00", retire: true, duree: 1.2 }), g("gratter", { quoi: "pla02", retire: true, duree: 1.2 }), g("attendre", { duree: 0.2 }),
    g("changer", { quoi: ["pla03", "pla04", "pla10", "pla11", "pla12", "pla13", "pla14"], alpha: 0, duree: 0.05 }),
    g("cadre", { sur: "cl", vers: [380, 900, -30], large: 1500, az: -44, el: 12 }),
    g("attendre", { duree: 2.4, dit: "Dans une cloison neuve : contrôle les montants renforcés de chaque côté." }),
    g("cadre", { sur: "cl", vers: [0, 200, 100], large: 1500, az: -24, el: 26 }),
    g("balayer", { avec: "balai", quoi: "gravats", retire: true, sens: "v", duree: 2.6, dit: "Balaie et marque le niveau du sol fini." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "cl", vers: [380, 100, 0], large: 420, az: -46, el: 16 }), g("tracer", { quoi: "mk1", duree: 1.2 }), g("attendre", { duree: 0.4 }), g("poser", { quoi: "mk0", duree: 0.05 })
  ]);

  // ============================================================ 3
  etape("Préparer le cadre", [
    g("cadre", { sur: "cl", vers: [60, 1060, 0], large: 2600, az: -24, el: 10 }),
    g("poser", { quoi: NC.concat(TIENT), ensemble: true, de: [-120, 40, 900], duree: 2, dit: "Pose le bloc et cherche le côté le plus haut du sol." }),
    g("cadre", { sur: "cl", vers: [0, 200, 60], large: 1300, az: -24, el: 20 }), g("tenir", { avec: "niveau", sur: "sol", en: [0, -345, 1], angle: 7, duree: 1.6 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "co", vers: [0, 900, 0], large: 2500, az: -24, el: 32 }),
    g("changer", { quoi: NC.concat(TIENT), alpha: 0.01, duree: 0.4 }), g("changer", { quoi: NC.concat(TIENT), pos: [0, -6000, 0], duree: 0.05 }), g("montrer", { quoi: ["tas0", "tas1"], ensemble: true, duree: 0.05 }), g("poser", { quoi: CO, ensemble: true, de: [0, 0, 420], duree: 1.2 }),
    g("cadre", { sur: "co", vers: [370, 60, 40], large: 560, az: -34, el: 34 }),
    g("tracer", { quoi: "c_trait", duree: 1.2, dit: "Trace et coupe le montant trop long." }), g("couper", { avec: "scie", sur: "co", pts: [[398, 0, F + 1], [362, 0, 6]], duree: 3, tombe: "c_trop", vers: [0, -60, 0] }), g("attendre", { duree: 0.2 }), g("changer", { quoi: "c_trait", alpha: 0, duree: 0.05 }),
    g("montrer", { quoi: "pot", duree: 0.05 }), g("cadre", { sur: "bt", vers: [120, 40, 0], large: 900, az: -58, el: 22 }),
    g("balayer", { avec: "pinceau", quoi: "bo0", sens: "v", duree: 1.8, dit: "Passe deux couches de vernis sur les bouts." }), g("balayer", { avec: "pinceau", quoi: "bo1", sens: "v", duree: 1.6 }), g("attendre", { duree: 0.4 }),
    g("cadre", { sur: "co", vers: [0, 620, 60], large: 1800, az: -28, el: 34 }),
    g("poser", { quoi: "c_e0", de: [0, 0, 260], duree: 1.2, dit: "Pose une entretoise en bas et une à mi-hauteur." }), g("poser", { quoi: "c_e1", de: [0, 0, 260], duree: 1.2 }), g("attendre", { duree: 0.6 }),
    g("cadre", { sur: "co", vers: [0, 960, 40], large: 2500, az: -26, el: 36 }),
    g("poser", { quoi: "c_t0", duree: 1.8, dit: "Protège le parement avec du ruban, moins de 24 heures." }), g("poser", { quoi: "c_t1", duree: 1.4 }), g("attendre", { duree: 0.6 })
  ]);

  // ============================================================ 4
  etape("Caler d'aplomb", [
    g("cadre", { sur: "cl", vers: [60, 1060, 0], large: 2600, az: -24, el: 10 }),
    g("changer", { quoi: CO.concat(COE, COR, ["tas0", "tas1", "pot", "bo0", "bo1"]), alpha: 0, duree: 0.4 }),
    g("changer", { quoi: NC.concat(TIENT), pos: [0, 0, 700], duree: 0.05 }), g("changer", { quoi: NC.concat(TIENT), alpha: 1, duree: 0.4 }),
    g("changer", { quoi: NC.concat(TIENT), pos: [0, 0, 0], duree: 1.4, dit: "Place le cadre à fleur des deux faces de la cloison." }), g("poser", { quoi: ENT.concat(RUB), ensemble: true, duree: 0.05 }),
    g("cadre", { sur: "cl", vers: [360, 1840, 0], large: 640, az: -28, el: 12 }),
    g("poser", { quoi: "kd0", de: [0, 0, 170], duree: 1.2, dit: "Cale le montant des paumelles, d'aplomb dans les deux sens." }),
    g("cadre", { sur: "cl", vers: [300, 1000, 0], large: 1900, az: -28, el: 10 }), g("poser", { quoi: "kd1", de: [0, 0, 170], duree: 0.8 }), g("poser", { quoi: "kd2", de: [0, 0, 170], duree: 0.8 }),
    g("tenir", { avec: "niveau", sur: "cl", en: [380, 740, 1], angle: 97, duree: 1.4 }), g("changer", { quoi: NP, penche: [0, 115, 0], duree: 1.2 }), g("tenir", { avec: "niveau", sur: "rd", en: [-20, 640, 1], angle: 97, duree: 1.4 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "cl", vers: [-60, 1700, 0], large: 1500, az: -24, el: 6 }),
    g("tenir", { avec: "niveau", sur: "cl", en: [0, 2060, 1], angle: 7, duree: 1.6, dit: "Mets la traverse de niveau." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "cl", vers: [-100, 1080, 0], large: 2500, az: -20, el: 9 }),
    g("poser", { quoi: KG, ensemble: true, de: [0, 0, 170], duree: 1.2, dit: "Cale l'autre montant." }),
    g("tenir", { avec: "metre", sur: "cl", en: [0, 1026, 3], angle: 70.1, long: 2166, duree: 1.6, dit: "Mesure les deux diagonales." }), g("tenir", { avec: "metre", sur: "cl", en: [0, 1026, 3], angle: 109.9, long: 2166, duree: 1.4 }), g("attendre", { duree: 0.2 }),
    g("changer", { quoi: NP, penche: [0, 0, 0], duree: 1.4, dit: "Ferme la porte et regarde le jeu tout autour." }), g("cadre", { sur: "cl", vers: [-300, 1900, 0], large: 620, az: -14, el: 5 }), g("attendre", { duree: 1.6 })
  ]);

  // ============================================================ 5
  etape("Fixer", [
    g("cadre", { sur: "cl", vers: [330, 1840, -20], large: 760, az: -64, el: 8 }), g("changer", { quoi: NP, penche: [0, 115, 0], duree: 1.2 }),
    g("percer", { quoi: "td0", duree: 1.8, dit: "Perce les avant-trous dans la feuillure ou sous le joint." }),
    g("visser", { quoi: "sd0", duree: 2, dit: "Visse d'abord en haut, côté paumelles." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "cl", vers: [60, 1080, 0], large: 2500, az: -26, el: 9 }),
    g("changer", { quoi: NP, penche: [0, 0, 0], duree: 1.2, dit: "Contrôle l'aplomb et le jeu." }), g("tenir", { avec: "niveau", sur: "cl", en: [380, 1480, 1], angle: 97, duree: 1.4 }), g("attendre", { duree: 0.4 }), g("changer", { quoi: NP, penche: [0, 115, 0], duree: 1 }),
    g("cadre", { sur: "cl", vers: [330, 760, -20], large: 1500, az: -64, el: 8 }),
    g("poser", { quoi: ["td1", "td2", "tg0", "tg1", "tg2"], ensemble: true, duree: 0.05 }), g("visser", { quoi: "sd1", duree: 1.4, dit: "Continue : milieu, bas, puis l'autre montant." }), g("visser", { quoi: "sd2", duree: 1.4 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "cl", vers: [-330, 1300, -20], large: 1500, az: 34, el: 8 }), g("visser", { quoi: "sg0", duree: 1.2 }), g("visser", { quoi: "sg1", duree: 1.2 }), g("visser", { quoi: "sg2", duree: 1.2 }), g("attendre", { duree: 0.2 }),
    g("attendre", { duree: 3, dit: "Dans une maçonnerie : pattes scellées ou chevilles longues, au même endroit." }),
    g("cadre", { sur: "cl", vers: [-390, 1135, 0], large: 460, az: -30, el: 14 }),
    g("couper", { avec: "scie", sur: "cl", pts: [[-404, 1156, 2], [-404, 1116, 2]], duree: 2.4, dit: "Coupe les cales à fleur." }), g("montrer", { quoi: KF, ensemble: true, duree: 0.05 }), g("changer", { quoi: "kg1", depl: [0, -160, 60], alpha: 0, duree: 0.6 }), g("changer", { quoi: ["kg0", "kg2"].concat(KD), alpha: 0, duree: 0.05 }), g("attendre", { duree: 0.6 })
  ]);

  // ============================================================ 6
  var points = []; P1.slice(0, 3).forEach(function (n, i) { points.push(g("poser", { quoi: n, de: [0, 0, 2], duree: 0.5 })); if (i < 2) points.push(g("changer", { quoi: "bombe", pos: [0, 0, PT[i + 1] - PT[0]], duree: 0.8 })); });
  points[0].dit = "Remplis au tiers, par points, de bas en haut.";
  etape("Remplir le jeu", [
    g("cadre", { sur: "cl", vers: [-300, 620, 0], large: 1300, az: -26, el: 10 }), g("changer", { quoi: NP, penche: [0, 0, 0], duree: 1 }),
    g("poser", { quoi: "spray", de: [0, -120, 0], duree: 0.8, dit: "Humidifie légèrement le vide." }), g("changer", { quoi: "spray", pos: [0, 0, 900], duree: 1.8 }), g("changer", { quoi: "spray", alpha: 0, duree: 0.3 }),
    g("cadre", { sur: "cl", vers: [-280, 1620, 0], large: 1200, az: -24, el: 6 }),
    g("poser", { quoi: CAR, ensemble: true, de: [0, 0, 130], duree: 1.6, dit: "Glisse des cartons de 2 à 3 mm entre la porte et le cadre." }), g("attendre", { duree: 1 }),
    g("cadre", { sur: "cl", vers: [-330, 480, 30], large: 1150, az: -34, el: 12 }),
    g("changer", { quoi: "bombe", penche: [-100, 0, 0], duree: 0.05 }), g("poser", { quoi: "bombe", de: [0, -160, 0], duree: 0.8 })
  ].concat(points, [
    g("changer", { quoi: "bombe", depl: [0, -200, 0], alpha: 0, duree: 0.5 }), g("poser", { quoi: P2.concat(P1.slice(3)), ensemble: true, duree: 0.05 }), g("changer", { quoi: RUB, depl: [0, 0, 120], alpha: 0, duree: 0.6 }),
    g("cadre", { sur: "cl", vers: [-380, 640, 0], large: 520, az: -26, el: 10 }),
    g("montrer", { quoi: GR, ensemble: true, duree: 0.05 }), g("changer", { quoi: P1.concat(P2), alpha: 0, duree: 0.05 }), g("attendre", { duree: 2.4, dit: "Attends 24 heures sans ouvrir." }),
    g("cadre", { sur: "cl", vers: [-300, 900, 0], large: 2000, az: -26, el: 10 }),
    g("couper", { sur: "cl", pts: [[-397, 1800, 6], [-397, 20, 6]], duree: 3, dit: "Coupe la mousse à ras." }), g("attendre", { duree: 0.2 }), g("montrer", { quoi: RAS, ensemble: true, duree: 0.05 }), g("changer", { quoi: GR, depl: [0, -120, 60], alpha: 0, duree: 0.5 }),
    g("changer", { quoi: CAR, depl: [0, 0, 140], alpha: 0, duree: 0.6 }),
    g("cadre", { sur: "cl", vers: [40, 900, 0], large: 2300, az: -24, el: 10 }), g("changer", { quoi: NP, penche: [0, 115, 0], duree: 1.2 }),
    g("changer", { quoi: "ent1", depl: [-60, 0, 420], alpha: 0, duree: 1.8, dit: "Retire les entretoises." }), g("changer", { quoi: "ent0", depl: [-60, 60, 420], alpha: 0, duree: 1.8 }), g("attendre", { duree: 0.4 })
  ]));

  // ============================================================ 7
  etape("Habiller et finir", [
    g("cadre", { sur: "cl", vers: [-220, 1880, 0], large: 900, az: -22, el: 7 }), g("changer", { quoi: NP, penche: [0, 0, 0], duree: 1 }),
    g("poser", { quoi: "bagh", de: [160, 0, 0], duree: 1.4, dit: "Pose les baguettes, coupées à 45 degrés en haut." }), g("poser", { quoi: "bagg", de: [160, 0, 0], duree: 1.4 }), g("attendre", { duree: 1 }), g("cadre", { sur: "cl", vers: [0, 1150, 0], large: 2500, az: -22, el: 9 }), g("poser", { quoi: "bagd", de: [160, 0, 0], duree: 1.2 }),
    g("cadre", { sur: "ch", vers: [-60, 1040, 0], large: 760, az: -36, el: 12 }), g("changer", { quoi: NP, penche: [0, 90, 0], duree: 1 }),
    g("poser", { quoi: SER, ensemble: true, de: [0, 0, 170], duree: 1.6, dit: "Monte la serrure et les poignées." }), g("visser", { quoi: "tv0", duree: 1 }), g("visser", { quoi: "tv1", duree: 0.9 }), g("attendre", { duree: 0.2 }),
    g("poser", { quoi: "poi_r", de: [-220, 0, 0], duree: 1 }), g("poser", { quoi: "poi_a", de: [220, 0, 0], duree: 1 }),
    g("cadre", { sur: "cl", vers: [-368, 1040, -20], large: 420, az: 36, el: 10 }),
    g("poser", { quoi: ["gache", "gache_t", "gache_b"], ensemble: true, de: [0, 0, 130], duree: 1.2, dit: "Règle la gâche pour que le pêne entre sans jeu." }), g("visser", { quoi: "gv0", duree: 1 }), g("visser", { quoi: "gv1", duree: 0.9 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "cl", vers: [100, 1060, 200], large: 2500, az: -26, el: 9 }),
    g("balayer", { avec: "brosse_plate", quoi: "ver_c", sens: "v", passes: 1, vit: 300, duree: 2, dit: "Protège toute la porte, chants compris, dans les 48 heures si elle est brute." }), g("attendre", { duree: 0.2 }),
    g("changer", { quoi: ["ver_c", "tv0", "tv1"], alpha: 0, duree: 0.05 }), g("changer", { quoi: NP, penche: [0, 0, 0], duree: 1.2 }),
    g("poser", { quoi: "ver_g", duree: 1 }), g("balayer", { avec: "rouleau", quoi: "ver_f", sens: "v", passes: 3, vit: 420, duree: 3 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "cl", vers: [60, 1100, 0], large: 2900, az: -24, el: 10 }), g("attendre", { duree: 2, dit: "Remets les prises et l'éclairage déposés." })
  ]);

  Film.definir("bloc-porte", {
    titre: "Poser un bloc-porte intérieur",
    lieu: { sorte: "piece", sur: "cl", larg: 3600, prof: 3900, mur: "mur|#E6E0D2", sol: "parquet|#B38455", supports: SUP },
    elements: E,
    etapes: etapes
  });
})();
