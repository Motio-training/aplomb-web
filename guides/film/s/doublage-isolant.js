// Film du tutoriel « Poser un doublage isolant » : un mur de 3,60 m avec une fenêtre et une prise, panneaux de 13 + 80 mm sur plots de mortier (face finie à 108 mm du mur). Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, etapes = [];
  var ISO = "tissu|#F4F3EE", PLACO = "papier|#D9D3C4", MORTIER = "enduit|#E6E0D0", FRAIS = "enduit|#ECE7DB", SEC = "enduit|#FBFAF5", BANDE = "papier|#F3ECDC", PVC = "plastique|#F4F4F1", BOIS = "resineux", MOUSSE = "enduit|#EBD9A0", BLANC = "mur|#FFFFFF";
  var F = 108;   // la face finie
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function etape(titre, gestes) { etapes.push({ titre: titre, gestes: gestes }); }
  function trait(n, sur, a, b, l, c) { E[n] = { f: "trait", sur: sur, pts: [a, b], l: l, couleur: c }; return n; }
  function zone(n, sur, x, z, w, l, h, o) { E[n] = Object.assign({ f: "zone", sur: sur, en: [x, z, w], l: l, h: h, mat: FRAIS, mat2: SEC }, o || {}); return n; }
  function b(n, u0, u1, v0, v1, w, ep, mat, o) { E[n] = Object.assign({ f: "boite", sur: "mur", en: [(u0 + u1) / 2, (v0 + v1) / 2, w], l: u1 - u0, h: v1 - v0, ep: ep, mat: mat }, o || {}); return n; }

  // ------------------------------------------------------------ la fenêtre, posée en applique : le dormant sort de 95 mm
  b("jour", 660, 1440, 1010, 2040, 0, 40, "verre|#CFE2EC");
  b("dog", 604, 660, 950, 2100, 0, 95, PVC); b("dod", 1440, 1496, 950, 2100, 0, 95, PVC); b("dob", 660, 1440, 950, 1006, 0, 95, PVC); b("doh", 660, 1440, 2044, 2100, 0, 95, PVC);
  b("ovg", 660, 722, 1006, 2044, 30, 48, PVC, { r: 5 }); b("ovd", 1378, 1440, 1006, 2044, 30, 48, PVC, { r: 5 }); b("ovb", 722, 1378, 1006, 1072, 30, 48, PVC, { r: 5 }); b("ovh", 722, 1378, 1978, 2044, 30, 48, PVC, { r: 5 }); b("ovm", 1016, 1084, 1072, 1978, 30, 48, PVC, { r: 5 });

  // ------------------------------------------------------------ le mur nu : une plinthe, une vieille peinture qui cloque, la prise, un carton rangé devant
  b("vplinthe", -1800, 600, 0, 90, 0, 14, "mat|#A8977A"); b("vplinthe2", 600, 1800, 0, 90, 0, 14, "mat|#A8977A");
  E.carton = { f: "objet", b: "carton_haut", sur: "sol", en: [150, 790] };
  E.vprise = { f: "objet", b: "prise", k: 0, debout: true, sur: "mur", en: [-1200, 300, -12] };
  E.trouv = { f: "trou", sur: "mur", en: [-1200, 300, 0.4], d: 62 };
  zone("vieille", "mur", 90, 1500, 0.6, 640, 560, { rond: true, mat: "mur|#D8C7A4", mat2: "mur|#D8C7A4", plein: true, fait: true });
  zone("poudre", "mur", -1000, 1350, 0.5, 520, 420, { rond: true, mat: "enduit|#F1EDE4", mat2: "enduit|#F1EDE4", opacite: 0.75, fait: true });
  zone("prim", "mur", -900, 1350, 0.8, 1100, 760, { mat: "laque|#EAF0EE", mat2: "laque|#EAF0EE", opacite: 0.3 });
  E.bidon = { f: "objet", b: "pot_peinture", k: 0, sur: "sol", en: [-250, 640], ech: 1.5, cache: true };

  // ------------------------------------------------------------ le tableau, sur le mur de droite
  E.coffret = { f: "boite", sur: "mur_d", en: [700, 1450], l: 400, h: 280, ep: 30, r: 10, mat: "plastique|#F3F2EE" };
  [-85, -67, -49, -13, 5].forEach(function (d, i) { E["d" + i] = { f: "objet", b: "disjoncteur_modulaire", debout: true, sur: "mur_d", en: [700 + d, 1450, 30] }; });
  E.disj = { f: "objet", b: "disjoncteur_modulaire", debout: true, sur: "mur_d", en: [669, 1450, 30] };
  E.disj_bas = { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], sur: "mur_d", en: [651, 1450, 30] };
  E.bloqueur = { f: "objet", b: "cadenas", k: 0, debout: true, ech: 0.6, sur: "mur_d", en: [669, 1436, 60], cache: true };
  E.cadenas = { f: "objet", b: "cadenas", k: 1, debout: true, ech: 0.6, sur: "mur_d", en: [684, 1396, 70], cache: true };

  // ------------------------------------------------------------ les traits de la face finie, la gaine allongée
  trait("ts", "sol", [-1795, 1000 - F, 0.6], [1795, 1000 - F, 0.6], 5, "#2D5FB5"); trait("tp", "plafond", [-1795, F - 1000, 0.6], [1795, F - 1000, 0.6], 5, "#2D5FB5"); trait("td", "mur_d", [F - 1000, 1, 0.6], [F - 1000, 2499, 0.6], 5, "#2D5FB5");
  E.gaine = { f: "tube", sur: "mur", en: [-1200, 300, 0], pts: [[-1200, 300, -30], [-1200, 300, 60], [-1196, 296, 128]], d: 20, mat: "plastique|#8A8F94", cache: true };
  [["#C62A22", -5, 3], ["#2E62B8", 5, 3], ["#3F9A3A", 0, -6]].forEach(function (c, i) { E["fil" + i] = { f: "tube", sur: "mur", en: [-1200, 300, 0], pts: [[-1200 + c[1], 300 + c[2], 90], [-1197 + c[1], 296 + c[2], 130], [-1192 + c[1] * 3, 290 + c[2] * 2, 172]], d: 3.2, mat: "plastique|" + c[0], cache: true }; });
  var GAINE = ["gaine", "fil0", "fil1", "fil2"];

  // ------------------------------------------------------------ le panneau à terre, sur trois tasseaux : 2600 brut, coupé à 2490, le pied à droite
  var PV = -1300, T0 = 60;
  [-1000, 0, 1000].forEach(function (u, i) { E["tas" + i] = { f: "boite", sur: "sol", en: [u, PV, 0], l: 60, h: 1300, ep: T0, r: 3, mat: BOIS }; });
  function couche(n, u0, u1) {   // un panneau couché, face plâtre au-dessus ; il se retourne autour de son grand axe
    E[n + "i"] = { f: "boite", sur: "sol", en: [(u0 + u1) / 2, PV, T0], l: u1 - u0, h: 1200, ep: 80, mat: ISO, pivot: [0, 0, 46.5] };
    E[n + "b"] = { f: "boite", sur: "sol", en: [(u0 + u1) / 2, PV, T0 + 80], l: u1 - u0, h: 1200, ep: 13, mat: PLACO, pivot: [0, 0, -33.5] };
  }
  couche("co", -1245, 1245); couche("ch", 1247, 1355);
  var DESSUS = T0 + 93.4;
  trait("tcoupe", "sol", [1246, PV - 600, DESSUS], [1246, PV + 600, DESSUS], 2.4, "#4A4A4A");
  var ROND = []; for (var k = 0; k <= 24; k++) { var t = k / 24 * 2 * Math.PI; ROND.push([955 + 34 * Math.cos(t), PV + 34 * Math.sin(t), DESSUS]); }
  E.tprise = { f: "trait", sur: "sol", pts: ROND, l: 2.2, couleur: "#4A4A4A" };
  E.trouc = { f: "trou", sur: "sol", en: [955, PV, DESSUS], d: 66 };
  E.trouc2 = { f: "trou", sur: "sol", en: [955, PV, DESSUS], d: 66, cache: true };
  trait("num1", "sol", [-90, PV - 60, DESSUS], [-90, PV + 60, DESSUS], 6, "#4A4A4A");
  b("seci", -1800, -600, 10, 2500, 0, 80, ISO, { cache: true }); b("secb", -1800, -600, 10, 2500, 80, 13, PLACO, { cache: true });
  E.seccol = { f: "trou", sur: "mur", en: [-1200, 300, 93.4], d: 66, cache: true };

  // ------------------------------------------------------------ la gâchée, à droite devant la fenêtre
  E.sac = { f: "objet", b: "mortier_adhesif", sur: "sol", en: [1430, 520], tourne: [0, 0, 80] };
  E.sac_v = { f: "objet", b: "mortier_adhesif", sur: "sol", en: [1080, 300, 420], cache: true };
  E.auge = { f: "objet", b: "seau", sur: "sol", en: [620, 300] };
  E.verre = { f: "objet", b: "recipient", k: 0, sur: "sol", en: [1000, 160], pivot: [-60, 0, 130] };
  E.eau = { f: "jet", sur: "sol", en: [620, 300, 0], pts: [[708, 300, 432], [670, 300, 425], [635, 300, 330], [625, 300, 120]], d: 16 };
  E.fond = { f: "disque", sur: "sol", en: [620, 300, 90], d: 236, ep: 2, mat: "verre|#9CC7DA", cache: true };
  E.chute = { f: "jet", sur: "sol", en: [620, 300, 0], pts: [[790, 300, 500], [700, 300, 460], [640, 300, 340], [625, 300, 130]], d: 60, grain: 5, mat: "enduit|#EFEBE0" };
  E.ile = { f: "pate", sur: "sol", en: [620, 300, 92], d: 210, ep: 46, mat: "enduit|#EDE8DC" };
  E.colle = { f: "disque", sur: "sol", en: [620, 300, 160], d: 252, ep: 3, mat: MORTIER, cache: true };

  // ------------------------------------------------------------ les plots sur le dos du panneau : 4 rangées de 7, un cordon en tête (à gauche)
  var DEMI = [[0, 44], [22, 41], [42, 31], [56, 14], [62, 0]], PL = [], LIGNES = [-450, -150, 150, 450];
  LIGNES.forEach(function (v, j) { for (var i = 0; i < 7; i++) { var n = "p" + j + "_" + i; E[n] = { f: "tour", sur: "sol", en: [-1095 + i * 365, PV + v, DESSUS - 0.4], profil: DEMI, mat: MORTIER }; PL.push(n); } });
  E.cort = { f: "cordon", sur: "sol", pts: [[-1215, PV - 585, DESSUS + 8], [-1215, PV + 585, DESSUS + 8]], d: 40, mat: MORTIER };

  // ------------------------------------------------------------ le mur doublé : cales, panneau 1 qui bascule avec ses plots, les autres
  [-1650, -750, -450, 450, 700, 1350, 1560, 1740].forEach(function (x, i) { E["cale" + i] = { f: "boite", sur: "sol", en: [x, 940, 0], l: 70, h: 150, ep: 10, r: 1, mat: BOIS }; });
  var CALES = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return "cale" + i; });
  function dresse(n, u0, u1, v0, v1) { b(n + "i", u0, u1, v0, v1, 15, 80, ISO); b(n + "b", u0, u1, v0, v1, 95, 13, PLACO); }
  dresse("a", -1799, -601, 10, 2499); dresse("b", -599, 600, 10, 2499); dresse("c", 602, 1498, 10, 938); dresse("d", 602, 1498, 2104, 2499); dresse("e", 1500, 1799, 10, 2499);
  var P1 = ["ai", "ab"], DOS = [[62, 0], [56, -14], [42, -31], [22, -41], [0, -44]];
  LIGNES.forEach(function (x, j) { for (var i = 0; i < 7; i++) { var n = "q" + j + "_" + i; E[n] = { f: "tour", sur: "mur", en: [-1200 + x, 160 + i * 365, 15.4], profil: DOS, mat: MORTIER, cache: true }; P1.push(n); } });
  E.qt = { f: "boite", sur: "mur", en: [-1200, 2470, -15], l: 1170, h: 40, ep: 30, r: 12, mat: MORTIER, cache: true }; P1.push("qt");
  E.trou1 = { f: "trou", sur: "mur", en: [-1200, 300, F + 0.4], d: 66, cache: true }; P1.push("trou1");
  E.ai.cache = E.ab.cache = true;
  P1.forEach(function (n) { var e = E[n]; e.pivot = [0, 10 - e.en[1], F - e.en[2]]; });
  E.rg = { f: "objet", b: "regle_scan", sur: "sol", en: [-1000, 1000 - F - 11, 60], cache: true };

  // ------------------------------------------------------------ mousse et mastic
  // La bombe se tient tête en bas : penchée de 100°, le bout de son tube touche le jour sous le panneau. La seconde, debout, vise le jour sous la fenêtre.
  E.bombe = { f: "objet", b: "mousse_expansive", sur: "sol", en: [-1770, 566, 170], cache: true, tourne: [0, 0, 90], pivot: [0, 0, 0] };
  E.bombe2 = { f: "objet", b: "mousse_expansive", sur: "sol", en: [620, 790, 602], cache: true, tourne: [0, 0, 90] };
  [[-1790, -1500], [-1500, -1200], [-1200, -900], [-900, -600], [-600, 1790]].forEach(function (c, i) { E["mou" + i] = { f: "cordon", sur: "mur", pts: [[c[0], 5, F - 8], [c[1], 5, F - 8]], d: 14, mat: MOUSSE }; });
  E.mouf = { f: "cordon", sur: "mur", pts: [[606, 944, 97], [1494, 944, 97]], d: 13, mat: MOUSSE };
  E.masf = { f: "cordon", sur: "mur", pts: [[602, 946, F - 3], [602, 2102, F - 3], [1498, 2102, F - 3], [1498, 946, F - 3], [602, 946, F - 3]], d: 9, mat: "laque|#FFFFFF" };
  E.bgaine = { f: "tour", sur: "mur", en: [-1196, 296, 122], profil: [[0, 8], [7, 7], [11, 3], [12, 0]], mat: "laque|#FFFFFF", cache: true };

  // ------------------------------------------------------------ finir : bandes, sous-couche, plinthes, prise
  zone("e0", "mur", -600, 1950, F + 0.5, 110, 1080); zone("e0b", "mur", -600, 720, F + 0.5, 110, 1380);
  E.bj = { f: "ruban", sur: "mur", pts: [[-600, 2490, F + 0.9], [-600, 14, F + 0.9]], l: 52, ep: 0.3, mat: BANDE };
  zone("e1", "mur", -600, 1950, F + 1.3, 230, 1080); zone("e1b", "mur", -600, 720, F + 1.3, 230, 1380);
  zone("j1", "mur", 601, 474, F + 1.3, 200, 920); zone("j2", "mur", 601, 2300, F + 1.3, 200, 385); zone("j3", "mur", 1499, 474, F + 1.3, 200, 920); zone("j4", "mur", 1499, 2300, F + 1.3, 200, 385);
  zone("j5", "mur", 1745, 1255, F + 1.3, 104, 2480); zone("j6", "mur_d", F - 1000 + 54, 1255, 1, 104, 2480);
  [["s1", -1800, 600, 10, 2500], ["s2", 600, 1500, 10, 938], ["s3", 600, 1500, 2104, 2500], ["s4", 1500, 1800, 10, 2500]].forEach(function (c) { zone(c[0], "mur", (c[1] + c[2]) / 2, (c[3] + c[4]) / 2, F + 2, c[2] - c[1], c[4] - c[3], { mat: BLANC, mat2: BLANC, plein: true }); });
  E.sc = { f: "objet", b: "pot_peinture", k: 0, sur: "sol", en: [1400, 330], cache: true, ech: 1.4 };
  b("pli1", -1798, 1798, 6, 86, F + 2, 14, "laque|#F7F6F2", { r: 3, cache: true });
  E.collerette = { f: "disque", sur: "mur", en: [-1200, 300, F + 2.2], d: 70, ep: 1.2, mat: "plastique|#2F6FD0", cache: true }; E.trou2 = { f: "trou", sur: "mur", en: [-1200, 300, F + 3.6], d: 61, cache: true };
  E.nprise = { f: "objet", b: "prise", k: 0, debout: true, sur: "mur", en: [-1200, 300, F - 9], cache: true };

  // ============================================================ 1
  etape("Juger le mur", [
    g("cadre", { sur: "mur", vers: [-100, 1200], large: 3300, az: -18, el: 6 }),
    g("changer", { quoi: "carton", depl: [1050, -900, 0], duree: 2, dit: "Cherche les taches et le salpêtre, meubles écartés." }),
    g("cadre", { sur: "mur", vers: [-600, 1250], large: 2300 }),
    g("tenir", { avec: "regle", sur: "mur", en: [-700, 1250, 1], angle: 61.3, duree: 1.6, dit: "Passe la règle de 2 m en hauteur, en largeur et en croix." }),
    g("tenir", { avec: "regle", sur: "mur", en: [-700, 1250, 1], angle: -28.7, duree: 1.2 }), g("tenir", { avec: "regle", sur: "mur", en: [-700, 1250, 1], angle: 16.3, duree: 1.2 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "mur", vers: [-1000, 1350], large: 900 }),
    g("balayer", { avec: "brosse_dure", quoi: "poudre", retire: true, sens: "u", passes: 3, dit: "Frotte le mur : s'il poudre, brosse et passe le primaire." }), g("attendre", { duree: 0.2 }),
    g("montrer", { quoi: "bidon", de: [0, 0, 0], duree: 0.05 }),
    g("cadre", { sur: "mur", vers: [-900, 1330], large: 1350 }),
    g("peindre", { quoi: "prim", sens: "v", passes: 4 })
  ]);

  // ============================================================ 2
  etape("Préparer mur et réseaux", [
    g("changer", { quoi: ["bidon", "carton"], alpha: 0, duree: 0.05 }),
    g("cadre", { sur: "mur_d", vers: [690, 1450, 60], large: 420 }),
    g("montrer", { quoi: "disj_bas", de: [0, 0, 0], duree: 0.05 }), g("changer", { quoi: "disj", alpha: 0, duree: 0.8, dit: "Coupe le circuit du mur au tableau, bloque la manette et vérifie au VAT." }),
    g("poser", { quoi: "bloqueur", de: [120, -60, 160], duree: 1 }), g("poser", { quoi: "cadenas", de: [120, -80, 160], duree: 1 }),
    g("cadre", { sur: "mur", vers: [-1160, 320, 60], large: 520 }),
    g("controler", { avec: "vat", sur: "mur", en: [-1209, 300, 42], duree: 2.4 }), g("attendre", { duree: 0.2 }),
    g("retirer", { quoi: "vprise", vers: [120, -120, 260], duree: 0.8 }),
    g("poser", { quoi: GAINE, ensemble: true, de: [0, 0, -120], duree: 1.2, dit: "Fais allonger les gaines et poser les boîtes prévues." }),
    g("cadre", { sur: "mur", vers: [-700, 300], large: 1700, el: 14 }),
    g("retirer", { quoi: "vplinthe", vers: [0, 60, 500], duree: 1, dit: "Dépose plinthes, papier peint et peinture qui ne tient pas." }), g("changer", { quoi: "vplinthe2", alpha: 0, duree: 0.05 }),
    g("cadre", { sur: "mur", vers: [60, 1470], large: 1000 }),
    g("balayer", { avec: "grattoir", quoi: "vieille", retire: true, sens: "v", passes: 3, vit: 160 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "sol", vers: [-1000, 800], large: 1500, el: 30 }),
    g("tenir", { avec: "cordeau", sur: "sol", en: [-1600, 1000 - F + 40], duree: 0.8, garde: true, dit: "Trace la face finie au sol, au plafond et sur les murs de côté." }), g("poser", { quoi: "ts", duree: 0.8 }),
    g("cadre", { sur: "mur", vers: [900, 1500], large: 2700, az: -30, el: -4 }), g("poser", { quoi: ["tp", "td"], ensemble: true, duree: 1 }),
    g("cadre", { sur: "mur", vers: [-600, 1250], large: 2700 }),
    g("tenir", { avec: "metre", sur: "mur", en: [-600, 1250, 2], angle: 90, long: 2490, duree: 1.2, dit: "Mesure la hauteur tous les 60 cm." })
  ]);

  // ============================================================ 3
  etape("Couper les panneaux", [
    g("cadre", { sur: "sol", vers: [100, PV, 100], large: 2700, el: 32 }),
    g("tenir", { avec: "metre", sur: "sol", en: [0, PV - 420, DESSUS], angle: 0, long: 2490, duree: 1, dit: "Reporte la hauteur moins 1 cm." }),
    g("cadre", { sur: "sol", vers: [1150, PV, 100], large: 1500, el: 34 }),
    g("tracer", { quoi: "tcoupe", duree: 1.6 }),
    g("couper", { avec: "scie", sur: "sol", pts: [[1246, PV + 600, DESSUS], [1246, PV - 600, DESSUS]], duree: 4.4, dit: "Scie, la face plâtre au-dessus." }),
    g("changer", { quoi: ["chi", "chb"], depl: [260, -60, -60], alpha: 0, duree: 0.8 }), g("changer", { quoi: "tcoupe", alpha: 0, duree: 0.05 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "sol", vers: [970, PV, 100], large: 520, el: 38 }),
    g("tracer", { quoi: "tprise", duree: 1.6, dit: "Trace et découpe les prises, plaque et isolant." }),
    g("couper", { sur: "sol", pts: ROND, duree: 2.6 }), g("montrer", { quoi: "trouc", de: [0, 0, 0], duree: 0.1 }), g("changer", { quoi: "tprise", alpha: 0, duree: 0.05 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "mur", vers: [-900, 1000], large: 3000, az: -22, el: 12 }),
    g("changer", { quoi: ["coi", "cob", "trouc"], alpha: 0.01, duree: 0.3 }), g("poser", { quoi: ["seci", "secb", "seccol"], ensemble: true, de: [300, -150, 700], duree: 1.4, dit: "Présente chaque panneau à sec." }),
    g("attendre", { duree: 0.8 }), g("changer", { quoi: ["seci", "secb", "seccol"], depl: [300, -150, 700], alpha: 0, duree: 1 }), g("changer", { quoi: ["coi", "cob"], alpha: 1, duree: 0.3 }), g("changer", { quoi: "trouc", alpha: 0, duree: 0.05 }),
    g("changer", { quoi: ["coi", "cob"], penche: [180, 0, 0], depl: [0, 0, 0], duree: 1.6 }), g("montrer", { quoi: "trouc2", de: [0, 0, 0], duree: 0.05 }),
    g("cadre", { sur: "sol", vers: [-60, PV, 100], large: 700, el: 38 }),
    g("tracer", { quoi: "num1", duree: 1, dit: "Numérote-les, dans l'ordre de pose." })
  ]);

  // ============================================================ 4
  etape("Poser les plots", [
    g("cadre", { sur: "sol", vers: [780, 300, 230], large: 1100, az: -20, el: 24 }),
    g("changer", { quoi: "verre", pos: [-242, 140, 300], duree: 1.2, dit: "Gâche un demi-sac par fournée, selon le dosage." }), g("changer", { quoi: "verre", penche: [0, -105, 0], duree: 0.8 }),
    g("couler", { quoi: "eau", duree: 2 }), g("montrer", { quoi: "fond", de: [0, 0, 0], duree: 0.05 }), g("changer", { quoi: "verre", penche: [0, 0, 0], duree: 0.5 }), g("changer", { quoi: "verre", pos: [0, 0, 0], duree: 0.8 }),
    g("changer", { quoi: "sac", alpha: 0, duree: 0.3 }), g("poser", { quoi: "sac_v", de: [250, 120, -300], duree: 1 }), g("couler", { quoi: "chute", nappe: "ile", duree: 3 }), g("retirer", { quoi: "sac_v", vers: [300, 100, 0], duree: 0.8 }),
    g("tenir", { avec: "malaxeur", sur: "sol", en: [620, 300, 110], duree: 2.4, dit: "Ne rajoute plus d'eau quand le mortier commence à prendre." }), g("montrer", { quoi: "colle", de: [0, 0, 0], duree: 0.05 }), g("changer", { quoi: ["ile", "fond"], alpha: 0, duree: 0.05 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "sol", vers: [-850, PV - 100, 130], large: 1300, el: 32 }),
    g("tenir", { avec: "truelle", sur: "sol", en: [-1095, PV - 450, DESSUS + 30], duree: 1, garde: true, dit: "Panneau couché plâtre dessous, sur des tasseaux propres : pose quatre rangées de sept plots." }), g("montrer", { quoi: "p0_0", de: [0, 0, 10], duree: 0.3 }),
    g("tenir", { avec: "truelle", sur: "sol", en: [-730, PV - 450, DESSUS + 30], duree: 1, garde: true }), g("montrer", { quoi: "p0_1", de: [0, 0, 10], duree: 0.3 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "sol", vers: [-100, PV, 130], large: 2800, el: 36 }),
    g("poser", { quoi: PL.slice(2), de: [0, 0, 60], duree: 0.5 }),
    g("cadre", { sur: "sol", vers: [-950, PV, 130], large: 1500, el: 34 }),
    g("suivre", { avec: "truelle", quoi: "cort", duree: 3, dit: "Tire un cordon continu en tête et autour des ouvertures." })
  ]);

  // ============================================================ 5
  etape("Lever et régler", [
    g("changer", { quoi: ["coi", "cob", "trouc2", "num1", "cort", "tas0", "tas1", "tas2"].concat(PL), alpha: 0, duree: 0.05 }),
    g("changer", { quoi: P1, penche: [15, 0, 0], duree: 0.05 }),
    g("cadre", { sur: "sol", vers: [-1300, 900, 0], large: 1300, el: 20 }),
    g("poser", { quoi: CALES, ensemble: true, de: [0, -120, 60], duree: 0.9, dit: "Pose les cales de 1 cm au sol." }),
    g("cadre", { sur: "mur", vers: [-1700, 1230, 420], large: 2800, az: -88, el: 3 }),
    g("poser", { quoi: P1, ensemble: true, de: [0, -10, 500], jusqu: [0, 0, 6], duree: 1.6, dit: "Présente, lève en butée sous le plafond, puis rabats." }), g("attendre", { duree: 0.6 }),
    g("changer", { quoi: P1, penche: [0, 0, 0], duree: 2.6 }),
    g("attendre", { duree: 0.5 }), g("cadre", { sur: "mur", vers: [-1050, 1150, F], large: 2300, az: -30, el: 6 }),
    g("poser", { quoi: "rg", de: [0, -300, 0], jusqu: [0, -6, 0], duree: 1 }),
    g("frapper", { avec: "maillet", sur: "mur", en: [[-1000, 1650, F + 28], [-1000, 1050, F + 28]], coups: 3, dit: "Tape sur la règle jusqu'à la ligne tracée." }),
    g("changer", { quoi: P1, pos: [0, 0, 0], duree: 0.3 }), g("attendre", { duree: 0.2 }), g("retirer", { quoi: "rg", vers: [0, -400, 0], duree: 0.7 }),
    g("cadre", { sur: "mur", vers: [-900, 1450, F], large: 1000 }),
    g("tenir", { avec: "niveau", sur: "mur", en: [-900, 1450, F + 0.6], angle: 97, duree: 1.8, dit: "Contrôle l'aplomb, puis l'alignement avec le voisin." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "mur", vers: [-300, 1200, F], large: 2700, az: -20 }),
    g("poser", { quoi: ["bi", "bb"], ensemble: true, de: [120, 0, 420], duree: 1.4 }),
    g("tenir", { avec: "regle", sur: "mur", en: [-600, 1250, F + 0.6], angle: -28.7, duree: 1.6 }), g("attendre", { duree: 0.2 }),
    g("poser", { quoi: ["ci", "cb", "di", "db", "ei", "eb"], ensemble: true, de: [0, 0, 400], duree: 1.2, dit: "Serre les bords l'un contre l'autre, sans mortier entre les isolants." }),
    g("attendre", { duree: 1.6, dit: "Laisse prendre jusqu'au lendemain." })
  ]);

  // ============================================================ 6
  etape("Fermer l'air", [
    g("changer", { quoi: ["auge", "colle", "verre"], alpha: 0, duree: 0.05 }),
    g("cadre", { sur: "sol", vers: [-1300, 860, 60], large: 1500, el: 16 }),
    g("changer", { quoi: CALES, depl: [0, -260, 20], alpha: 0, duree: 1, dit: "Retire les cales du bas." }),
    g("cadre", { sur: "sol", vers: [-1380, 870, 60], large: 1050, el: 14 }),
    g("changer", { quoi: "bombe", penche: [-100, 0, 0], duree: 0.05 }), g("poser", { quoi: "bombe", de: [0, -160, 200], duree: 1, dit: "Remplis de mousse les 1 cm sous les panneaux." }),
    g("changer", { quoi: "bombe", pos: [280, 0, 0], duree: 1 }), g("poser", { quoi: "mou0", duree: 0.6 }), g("changer", { quoi: "bombe", pos: [580, 0, 0], duree: 1 }), g("poser", { quoi: "mou1", duree: 0.6 }),
    g("changer", { quoi: "bombe", pos: [880, 0, 0], duree: 1 }), g("poser", { quoi: "mou2", duree: 0.6 }), g("changer", { quoi: "bombe", depl: [200, -200, 200], alpha: 0, duree: 0.6 }), g("poser", { quoi: ["mou3", "mou4"], ensemble: true, duree: 0.4 }),
    g("cadre", { sur: "mur", vers: [950, 900, 90], large: 1150, el: 20 }),
    g("poser", { quoi: "bombe2", de: [0, -160, 60], duree: 0.8, dit: "Bouche les vides entre isolants." }), g("changer", { quoi: "bombe2", pos: [440, 0, 0], duree: 1 }), g("poser", { quoi: "mouf", duree: 1.2 }), g("changer", { quoi: "bombe2", depl: [200, -200, 100], alpha: 0, duree: 0.6 }),
    g("cadre", { sur: "mur", vers: [1000, 1500, 90], large: 1700 }),
    g("cordon", { quoi: "masf", duree: 5, dit: "Passe le mastic autour des fenêtres et des coffres de volet." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "mur", vers: [-1190, 300, F], large: 420 }),
    g("tenir", { avec: "pistolet", sur: "mur", en: [-1190, 300, 132], duree: 1.6, dit: "Bouche aussi le bout des gaines électriques." }), g("montrer", { quoi: "bgaine", de: [0, 0, 0], duree: 0.3 }), g("attendre", { duree: 1 })
  ]);

  // ============================================================ 7
  etape("Finir", [
        g("cadre", { sur: "mur", vers: [-600, 1900, F], large: 1250 }),
    g("etaler", { quoi: "e0", sens: "v", passes: 1, dit: "Fais les bandes et les angles." }), g("attendre", { duree: 0.2 }), g("poser", { quoi: "e0b", duree: 0.2 }), g("poser", { quoi: "bj", duree: 1.6 }), g("etaler", { quoi: "e1", sens: "v", passes: 1 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "mur", vers: [200, 1250, F], large: 3000, az: -16 }), g("poser", { quoi: ["e1b", "j1", "j2", "j3", "j4", "j5", "j6"], ensemble: true, duree: 0.8 }), g("changer", { quoi: ["e0", "e0b", "e1", "e1b", "j1", "j2", "j3", "j4", "j5", "j6"], ton: 1, duree: 1.2 }),
    g("poser", { quoi: "sc", de: [0, -200, 200], duree: 0.6 }),
    g("cadre", { sur: "mur", vers: [-700, 1250, F], large: 2400 }),
    g("peindre", { quoi: "s1", sens: "v", passes: 3, dit: "Passe la sous-couche sur toute la surface." }), g("attendre", { duree: 0.2 }), g("poser", { quoi: ["s2", "s3", "s4"], ensemble: true, duree: 0.6 }),
    g("cadre", { sur: "mur", vers: [-1000, 250, F], large: 1300, el: 12 }),
    g("poser", { quoi: "pli1", de: [0, 0, 300], duree: 1.2, dit: "Pose les plinthes et remonte les prises, circuit coupé et vérifié." }), g("poser", { quoi: ["collerette", "trou2"], ensemble: true, de: [0, 0, 0], duree: 0.05 }),
    g("cadre", { sur: "mur", vers: [-1170, 310, F], large: 480 }),
    g("controler", { avec: "vat", sur: "mur", en: [-1209, 292, F + 60], duree: 1.8 }), g("attendre", { duree: 0.2 }),
    g("changer", { quoi: GAINE.concat(["bgaine"]), pos: [0, 0, -160], duree: 0.6 }), g("poser", { quoi: "nprise", de: [40, -30, 180], duree: 1.2 }),
    g("cadre", { sur: "mur", vers: [0, 1200, F], large: 3300, az: -18, el: 6 }), g("attendre", { duree: 2.4, dit: "Accroche léger dans la plaque, lourd dans le mur." })
  ]);

  Film.definir("doublage-isolant", {
    titre: "Poser un doublage isolant",
    lieu: { sorte: "piece", sur: "mur", larg: 3600, prof: 4400, h: 2500, sans_plinthe: true, mur: "enduit|#CFC8BA", plafond_mat: "mat|#F0ECE3", sol: "enduit|#B4AFA6" },
    elements: E,
    etapes: etapes
  });
})();
