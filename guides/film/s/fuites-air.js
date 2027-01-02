// Film du tutoriel « Traquer les fuites d'air » : le mur extérieur d'un séjour (tableau, prises, plinthe, fenêtre), puis la cuisine à droite (tuyau d'eau, bouche de VMC). Le scénario est fabriqué par un petit programme. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, X0 = 300, D = 200;   // le décalage du logement dans la pièce ; l'épaisseur du mur devant le fond
  var MUR = "mur|#D8DAD0", CUIS = "mur|#C9D3CE", PVC = "laque|#F4F3EF", BLANC = "plastique|#F3F1EA", NOIR = "mat|#1D1B18", JOINT = "caoutchouc|#26282A", USE = "caoutchouc|#77726A", MASTIC = "laque|#F7F6F1", MOUSSE = "mat|#E8CE92", CUIVRE = "laiton|#B9774A", PAPIER = "papier|#EAD9A2", POUSS = "mat|#8B857A";
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function el(n, e) { E[n] = e; return n; }
  // Le fond et le sol, décalés (mu, so) ; le mur côté pièce (fa)
  var SUP = {
    mu: { o: [X0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-20, 6] },
    so: { o: [X0, -1000, 0], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-20, 30] },
    fa: { o: [X0, -D, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-20, 8] }
  };

  // ------------------------------------------------------------ les murs, la cloison de la cuisine, la plinthe et sa fente
  var F = [250, 1150, 950, 2100];   // l'ouverture de la fenêtre
  [[-3600, F[0], 0, 2500], [F[0], F[1], 0, F[2]], [F[0], F[1], F[3], 2500], [F[1], 1480, 0, 2500], [1480, 3400, 0, 2500]].forEach(function (c, i) {
    el("mur" + i, { f: "boite", sur: "mu", en: [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 0], l: c[1] - c[0], h: c[3] - c[2], ep: D, mat: i === 4 ? CUIS : MUR });
  });
  el("cloison", { f: "boite", sur: "so", en: [1516, 500, 0], l: 72, h: 600, ep: 2500, mat: MUR, ombre: false });
  el("plinthe", { f: "boite", sur: "fa", en: [-1060, 40, 0], l: 5080, h: 80, ep: 12, r: 2, mat: PVC });
  el("plinthe2", { f: "boite", sur: "fa", en: [2476, 40, 0], l: 1848, h: 80, ep: 12, r: 2, mat: PVC });
  el("fente", { f: "boite", sur: "fa", en: [-60, 82, 0], l: 760, h: 5, ep: 0.8, mat: NOIR });
  el("poussiere", { f: "zone", fait: true, sur: "fa", en: [-60, 89, 1], l: 760, h: 20, opacite: 0.5, mat: POUSS });

  // ------------------------------------------------------------ la fenêtre : dormant, butée et joint, vantail qui pivote, entrée d'air sur la traverse haute
  function b(n, u0, u1, v0, v1, w, ep, mat, plus) { return el(n, Object.assign({ f: "boite", sur: "mu", en: [(u0 + u1) / 2, (v0 + v1) / 2, w], l: u1 - u0, h: v1 - v0, ep: ep, mat: mat }, plus || {})); }
  function cadre4(p, c, w, ep, lg, mat) { return [b(p + "g", c[0], c[0] + lg, c[2], c[3], w, ep, mat), b(p + "d", c[1] - lg, c[1], c[2], c[3], w, ep, mat), b(p + "b", c[0] + lg, c[1] - lg, c[2], c[2] + lg, w, ep, mat), b(p + "h", c[0] + lg, c[1] - lg, c[3] - lg, c[3], w, ep, mat)]; }
  b("jour", F[0], F[1], F[2], F[3], 0, 6, "mat|#D3E4EE");
  b("dog", 250, 312, 950, 2100, 30, 70, PVC); b("dod", 1088, 1150, 950, 2100, 30, 70, PVC); b("dob", 312, 1088, 950, 1000, 30, 70, PVC); b("doh", 312, 1088, 1990, 2100, 30, 70, PVC);
  b("bug", 312, 350, 1000, 1990, 30, 16, PVC); b("bud", 1050, 1088, 1000, 1990, 30, 16, PVC); b("bub", 350, 1050, 1000, 1034, 30, 16, PVC); b("buh", 350, 1050, 1956, 1990, 30, 16, PVC);
  b("tablette", 210, 1190, 922, 950, 95, 200, PVC, { r: 4 });
  // Le joint usé, en morceaux ; le neuf, d'un seul tenant par côté
  var JU = [], JN = [], CJ = [[331, 1017], [331, 1973], [1069, 1973], [1069, 1017], [331, 1017]];
  for (var c = 0; c < 4; c++) {
    var a = CJ[c], z = CJ[c + 1], L = Math.hypot(z[0] - a[0], z[1] - a[1]), nb = Math.round(L / 240);
    for (var i = 0; i < nb; i++) {
      var p = [0, 0.34, 0.67, 1].map(function (k, q) { var s = (i + k) / nb, e = q % 3 ? (q % 2 ? 2.5 : -2) : 0; return [a[0] + (z[0] - a[0]) * s + (c % 2 ? 0 : e), a[1] + (z[1] - a[1]) * s + (c % 2 ? e : 0), 46]; });
      JU.push(el("ju" + c + "_" + i, { f: "cordon", fait: true, sur: "mu", pts: p, d: 8, mat: USE }));
    }
    JN.push(el("jn" + c, { f: "cordon", sur: "mu", pts: [[a[0], a[1], 46], [z[0], z[1], 46]], d: 9.5, mat: JOINT }));
  }
  el("feuillure", { f: "zone", fait: true, sur: "mu", en: [331, 1495, 46.4], l: 36, h: 960, opacite: 0.55, mat: POUSS });
  var VAN = [], AX = 1080, AW = 122;
  function piv(n) { var e = E[n]; e.pivot = [AX - e.en[0], 0, AW - (e.en[2] || 0)]; VAN.push(n); return n; }
  cadre4("va", [318, 1082, 1006, 1984], 52, 66, 74, PVC).forEach(piv);
  piv(b("vitre", 392, 1008, 1080, 1910, 76, 10, "verre|#DDEAEF"));
  piv(b("po1", 339, 371, 1454, 1526, 118, 11, BLANC, { r: 5 }));
  el("po2", { f: "objet", b: "carre", k: 1, sur: "mu", en: [355, 1490, 128], tourne: [90, 0, 12], ech: 0.8, ancre: [0.094, 0.5, 0], a: -90 }); piv("po2");
  [1100, 1890].forEach(function (v, i) { el("gond" + i, { f: "tube", sur: "mu", pts: [[1086, v - 38, AW], [1086, v + 38, AW]], en: [1086, v, 0], d: 15, mat: BLANC }); });
  var UE = 700, VE = 2046, WE = 100;
  b("ea_fond", UE - 200, UE + 200, VE - 22, VE + 22, WE, 6, PVC, { r: 2 }); b("ea_noir", UE - 186, UE + 186, VE - 13, VE + 15, WE + 6, 1, NOIR);
  b("ea_haut", UE - 196, UE + 196, VE + 14, VE + 22, WE + 6, 24, PVC, { r: 3 }); b("ea_bas", UE - 196, UE + 196, VE - 22, VE - 12, WE + 6, 24, PVC, { r: 3 });
  b("ea_g", UE - 196, UE - 186, VE - 22, VE + 22, WE + 6, 24, PVC, { r: 3 }); b("ea_d", UE + 186, UE + 196, VE - 22, VE + 22, WE + 6, 24, PVC, { r: 3 });
  el("ea_lames", { f: "grille", sur: "mu", en: [UE, VE + 1, WE + 7], l: 4.5, h: 27, nu: 27, nv: 1, ep: 20, joint: 9, mat: PVC, fait: true });

  // ------------------------------------------------------------ le bâton d'encens : sa coupelle, le bâton, et deux fumées (droite ; couchée par une fuite)
  var EU = 200, EV = 712, EH = 1130, ENC = [], FD = [], FC = [];   // sa première place : devant le bas de la fenêtre
  function en(n, e) { e.sur = "so"; e.en = [EU, EV, e.f === "tour" ? EH : 0]; if (e.f === "tube") e.pivot = [0, 0, EH + 100]; if (e.pts) e.pts = e.pts.map(function (q) { return [EU + q[0], EV + q[1], EH + q[2]]; }); ENC.push(el(n, e)); return n; }
  en("coupelle", { f: "tour", mat: "ceramique|#31476B", profil: [[0, 0], [22, 0], [40, 6], [52, 18], [50, 19], [38, 9], [20, 5], [0, 5]] });
  en("tige", { f: "tube", pts: [[0, 0, 4], [-3, 0, 60]], d: 2.6, mat: "resineux|#D6B98A" });
  en("baton", { f: "tube", pts: [[-3, 0, 50], [-12, 0, 196]], d: 6.5, mat: "terre|#5B3A28" });
  en("braise", { f: "tube", pts: [[-12, 0, 196], [-12.6, 0, 204]], d: 6.8, mat: "lampe|#FF7A35" });
  [[[-13, 0, 206], [-20, 4, 250], [-6, -4, 300], [-22, 3, 350], [-8, 0, 420]], [[-13, 0, 206], [-6, -4, 246], [-20, 4, 292], [-4, 0, 344], [-20, 0, 396]], [[-13, 0, 206], [-14, 3, 256], [-11, -3, 310], [-15, 2, 380], [-12, 0, 440]]].forEach(function (q, i) { FD.push(en("fd" + i, { f: "jet", pts: q, d: 11 - i, mat: "verre|#FFFFFF" })); });
  [[[-13, 0, 206], [-8, -10, 232], [30, -34, 252], [84, -58, 256], [140, -86, 268], [196, -108, 262]], [[-13, 0, 206], [-6, -4, 226], [24, -26, 238], [78, -46, 236], [128, -78, 250], [176, -92, 240]], [[-13, 0, 206], [-7, -6, 230], [28, -30, 244], [82, -52, 246], [136, -82, 256], [210, -112, 250]]].forEach(function (q, i) { FC.push(en("fc" + i, { f: "jet", pts: q, d: 11 - i, mat: "verre|#FFFFFF" })); });
  var BAT = ["tige", "baton", "braise"];
  // Les bouts de ruban qui marquent les fuites, le rouleau
  function bout(n, sur, u, v, w, a2) { return el(n, { f: "boite", sur: sur, en: [u, v, w], l: 62, h: 24, ep: 0.5, a: a2, mat: PAPIER }); }
  bout("m1", "mu", 280, 1420, 100.4, 76); bout("m2", "fa", -60, 116, 0.6, 8); bout("m3", "fa", -430, 368, 0.6, -6); bout("m4", "fa", 1800, 500, 0.6, 5);
  el("rouleau", { f: "objet", b: "ruban", sur: "mu", en: [980, 950, 210], tourne: [-90, 0, 0] });
  el("seau", { f: "objet", b: "seau", sur: "so", en: [1310, 560] });
  el("eau", { f: "disque", sur: "so", en: [1310, 560, 168], d: 252, ep: 3, mat: "verre|#9CCBDD" });

  // ------------------------------------------------------------ ce qui sert à étancher
  el("adhesif", { f: "objet", b: "joint_adhesif", sur: "so", en: [500, 640, 950] });
  el("mastic", { f: "cordon", sur: "fa", pts: [[-442, 84, 2], [322, 84, 2]], d: 8.5, mat: MASTIC });
  el("lisse", { f: "profile", sur: "fa", cache: true, en: [-60, 80, 0.8], l: 766, coupe: [[-0.5, 0], [-0.5, 6.5], [1.2, 4.2], [2.8, 2.4], [6, 0.8], [8, 0]], plein: true, mat: MASTIC });
  var UT = 1800, VT = 420;
  el("trou", { f: "trou", sur: "fa", en: [UT, VT, 0.3], d: 78, eclat: 7 });
  el("tuyau", { f: "tube", sur: "fa", en: [UT, VT, 0], pts: [[UT, VT, -60], [UT, VT, 52], [UT, VT - 6, 62], [UT, VT - 18, 66], [UT, 0, 66]], d: 22, mat: CUIVRE });
  el("collier", { f: "tour", sur: "fa", en: [UT, 200, 50], profil: [[0, 0], [9, 0], [9, 5], [0, 5]], mat: "acier|#B8BCBE" }); el("patte", { f: "tube", sur: "fa", en: [UT, 200, 0], pts: [[UT, 200, 0], [UT, 200, 54]], d: 7, mat: "acier|#B8BCBE" });
  el("bague", { f: "tube", sur: "fa", en: [UT, 200, 0], pts: [[UT, 192, 66], [UT, 208, 66]], d: 27, mat: "acier|#B8BCBE" });
  el("bombe", { f: "objet", b: "mousse_expansive", sur: "so", en: [2280, 560], tourne: [0, 0, 90] });
  el("gants", { f: "objet", b: "gants_jetables", k: 0, sur: "so", en: [2060, 520] });
  el("lunettes", { f: "objet", b: "lunettes", sur: "so", en: [2110, 330] });
  el("mfilet", { f: "jet", sur: "fa", en: [UT, VT, 0], pts: [[UT - 24, VT + 12, 26], [UT - 25, VT + 12, 14], [UT - 25, VT + 11, 1]], d: 9, mat: MOUSSE });
  var M1 = [], M2 = [], GON = [[24, 1.1, 0.8], [28, 0.95, 1.05], [23, 1.25, 0.7], [29, 1.05, 0.95], [25, 1.15, 0.75], [30, 0.9, 1.1], [22, 1.3, 0.85], [28, 1, 0.7], [26, 1.15, 1]];
  for (var k = 0; k < 9; k++) {
    var t = (k + 0.3) * 2 * Math.PI / 9;
    M1.push(el("ma" + k, { f: "pate", sur: "fa", en: [UT + 27 * Math.cos(t), VT + 27 * Math.sin(t), 0.4], d: 19 + (k % 3) * 2, ep: 3, bosse: 0.15, mat: MOUSSE }));
    M2.push(el("mb" + k, { f: "tour", sur: "fa", en: [UT + GON[k][0] * Math.cos(t), VT + GON[k][0] * Math.sin(t), -36], profil: [[0, 32], [9, 30], [16, 23], [19, 13], [17, 3], [14, 0], [0, 0]].map(function (q) { return [q[0] * GON[k][1], q[1] * GON[k][2]]; }), mat: MOUSSE }));
  }
  el("ras", { f: "tour", sur: "fa", cache: true, en: [UT, VT, 0.4], profil: [[11, 0], [11, 1.2], [42, 1.2], [43, 0]], mat: "mat|#EFDDB0" });
  [[-30, 8, 5], [24, 16, 4], [-14, -28, 6], [30, -14, 4], [6, 33, 5], [-34, -14, 4], [16, -32, 5], [-20, 26, 4]].forEach(function (q, i) { el("bul" + i, { f: "disque", sur: "fa", cache: true, en: [UT + q[0], VT + q[1], 1.6], d: q[2], ep: 0.2, mat: "mat|#C9A968" }); });
  var RAS = ["ras"]; for (k = 0; k < 8; k++) RAS.push("bul" + k);

  // ------------------------------------------------------------ le tableau, de quoi bloquer la manette, la source d'essai
  var OT = -720, SP = -1100;
  el("coffret", { f: "boite", sur: "fa", en: [OT - 880, 1450], l: 400, h: 280, ep: 30, r: 10, mat: "plastique|#F3F2EE" });
  [-965, -947, -929, -893, -875].forEach(function (u, i) { el("d" + i, { f: "objet", b: "disjoncteur_modulaire", debout: true, sur: "fa", en: [OT + u, 1450, 30] }); });
  el("disj", { f: "objet", b: "disjoncteur_modulaire", debout: true, sur: "fa", en: [OT - 911, 1450, 30] });
  el("disj_bas", { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], sur: "fa", en: [OT - 929, 1450, 30] });
  el("liste", { f: "objet", b: "etiquettes", k: 0, tourne: [0, 0, 20], sur: "fa", en: [OT - 770, 1450, 30] });
  el("planchette", { f: "boite", sur: "fa", en: [OT - 710, 1180], l: 460, h: 22, ep: 200, r: 3, mat: "chene" });
  el("bloqueur", { f: "objet", b: "cadenas", k: 0, debout: true, ech: 0.6, sur: "fa", en: [OT - 800, 1208, 70] });
  el("cadenas", { f: "objet", b: "cadenas", k: 1, debout: true, ech: 0.6, sur: "fa", en: [OT - 730, 1218, 80] });
  el("cle", { f: "objet", b: "etiquettes", k: 2, debout: true, sur: "fa", en: [OT - 675, 1193, 110] });
  // L'étiquette de consignation, à nous : rouge et blanche, sans un mot
  var ETI = [], EUU = OT - 600, EVV = 1226;
  function et(n, e) { e.sur = "fa"; e.en = [EUU + e.en[0], EVV + e.en[1], 60 + e.en[2]]; ETI.push(el("et_" + n, e)); }
  et("fond", { f: "boite", en: [0, 0, 0], l: 46, h: 70, ep: 1, r: 4, mat: "plastique|#C8261C" }); et("blanc", { f: "boite", en: [0, -9, 1], l: 36, h: 40, ep: 0.4, mat: "plastique|#F6F4EE" });
  et("oeillet", { f: "tour", en: [0, 26, 1], profil: [[3, 0], [3, 1], [6, 1], [6, 0]], mat: "laiton|#C9A24E" }); et("sens", { f: "boite", en: [0, -9, 1.4], l: 24, h: 5, ep: 0.3, mat: "plastique|#C8261C" });
  el("prise", { f: "objet", b: "prise", k: 0, debout: true, sur: "fa", en: [SP, 300, -12] });
  el("lampe", { f: "objet", b: "lampe_essai", sur: "so", en: [SP + 170, 660] });
  ["temoin1", "temoin2"].forEach(function (n) { el(n, { f: "disque", sur: "fa", en: [SP + 7, 257, 154], d: 12, ep: 1, mat: "laque|#FF3B1F" }); });

  // ------------------------------------------------------------ la prise du mur extérieur : la plaque, et derrière elle le mécanisme, la boîte, le vide autour
  var UP = -430, VP = 300;
  el("vide", { f: "disque", sur: "fa", en: [UP, VP, 0.2], d: 76, ep: 0.4, mat: NOIR });
  el("collerette", { f: "tour", sur: "fa", en: [UP, VP, 0.4], profil: [[29.5, 0], [29.5, 1.6], [33.8, 1.6], [33.8, 0]], mat: "plastique|#2F6FD0" });
  el("creux", { f: "disque", sur: "fa", en: [UP, VP, 0.6], d: 59, ep: 0.3, mat: "mat|#15233D" });
  el("etrier", { f: "boite", sur: "fa", en: [UP, VP, 2], l: 64, h: 15, ep: 1.4, r: 1, mat: "acier|#C3C7C9" });
  [-27, 27].forEach(function (u, i) { el("ve" + i, { f: "vis", sur: "fa", en: [UP + u, VP, 3.4], d: 4.4, long: 4 }); });
  el("meca", { f: "boite", sur: "fa", en: [UP, VP, 1], l: 42, h: 42, ep: 7, r: 3, mat: BLANC });
  el("puits", { f: "tour", sur: "fa", en: [UP, VP, 8], profil: [[20.5, 0], [20.5, 1.4], [19, 1.4], [18.6, 0.3], [0, 0.3]], mat: "plastique|#E4E1D8" });
  [-9.5, 9.5].forEach(function (u, i) { el("al" + i, { f: "disque", sur: "fa", en: [UP + u, VP, 8.4], d: 5, ep: 0.2, mat: NOIR }); });
  el("broche", { f: "tube", sur: "fa", en: [UP, VP, 0], pts: [[UP, VP + 11, 8], [UP, VP + 11, 19]], d: 4.8, mat: "laiton|#D3A35A" });
  el("plaque", { f: "objet", b: "prise", k: 0, debout: true, sur: "fa", en: [UP, VP, -12] });
  var ROND = []; for (k = 0; k <= 28; k++) { t = -Math.PI / 2 + k * 2 * Math.PI / 28; ROND.push([UP + 35.8 * Math.cos(t), VP + 35.8 * Math.sin(t), 1]); }
  el("tour_boite", { f: "cordon", sur: "fa", pts: ROND, d: 5, mat: MASTIC });

  // La lampe que l'on branche à la fin : un pied, une tige, un abat-jour (éteint, puis allumé), son câble et sa fiche
  var UL = UP + 240, VL = 640, LAMPE = [];
  function la(n, e) { e.sur = "so"; e.en = [UL, VL, 0]; e.cache = true; LAMPE.push(el("la_" + n, e)); }
  la("pied", { f: "tour", profil: [[0, 0], [72, 0], [74, 3], [72, 14], [66, 18], [10, 21], [0, 21]], mat: "metalpeint|#2C2B2A" });
  la("tige", { f: "tour", profil: [[0, 18], [6, 18], [6, 250], [0, 250]], mat: "metalpeint|#2C2B2A" });
  la("eteint", { f: "tour", profil: [[106, 176], [70, 330], [68, 330], [104, 176]], mat: "tissu|#C9BC9F" });
  la("cable", { f: "tube", pts: [[UL - 60, VL - 20, 8], [UL - 110, VL - 40, 4], [UL - 170, VL - 10, 4], [UL - 215, VL + 60, 4], [UL - 236, VL + 104, 30]], d: 6, mat: "caoutchouc|#1E1E1F" });
  el("la_allume", { f: "tour", sur: "so", en: [UL, VL, 0], profil: [[106.6, 175.6], [70.6, 330.6], [67.4, 330.6], [103.4, 175.6]], mat: "lampe|#F1CF93", dedans: "lampe|#FFF0C4" });
  el("lueur", { f: "halo", sur: "fa", cache: true, en: [UL + 30, 300, 1], d: 640, couleur: "#FFF1D2" });
  el("fiche", { f: "tour", sur: "fa", cache: true, en: [UP, VP, 12], profil: [[0, 0], [18, 0], [18.5, 10], [17, 22], [9, 32], [4, 36], [0, 36]], mat: "caoutchouc|#1E1E1F" });
  el("cordon", { f: "tube", sur: "fa", cache: true, en: [UP, VP, 0], pts: [[UP, VP, 46], [UP + 1, VP - 16, 62], [UP + 3, VP - 120, 60], [UP + 4, 30, 56]], d: 6, mat: "caoutchouc|#1E1E1F" });

  // ------------------------------------------------------------ la bouche de VMC de la cuisine, la feuille de papier, l'escabeau
  var UB = 2350, VB = 2230;
  el("btrou", { f: "trou", sur: "fa", en: [UB, VB, 0.2], d: 124 });
  [30, 150, 270].forEach(function (d, i) { el("br" + i, { f: "boite", sur: "fa", en: [UB + 30 * Math.cos(d * Math.PI / 180), VB + 30 * Math.sin(d * Math.PI / 180), 1], l: 46, h: 5, ep: 6, a: d, mat: BLANC }); });
  el("bcol", { f: "tour", sur: "fa", en: [UB, VB, 0], mat: BLANC, profil: [[62, 0], [84, 0], [85.5, 3], [84, 8], [74, 12], [62, 15], [57, 15], [53, 11], [52, 0]] });
  el("bcen", { f: "tour", sur: "fa", en: [UB, VB, 0], mat: BLANC, profil: [[0, 31], [16, 31], [30, 28], [40, 23], [44, 17], [40, 13], [20, 11], [7, 10], [7, 0]] });
  el("feuille", { f: "boite", sur: "fa", en: [UB, VB - 96, 32], l: 210, h: 297, ep: 0.6, mat: "papier|#FCFBF7", pivot: [0, 146, 0] });
  el("escabeau", { f: "objet", b: "escabeau_scan", sur: "so", en: [UB, 320] });

  // Où l'encens s'arrête, depuis sa première place (u, v du sol, hauteur)
  function va(u, h, plus) { return g("changer", Object.assign({ quoi: ENC, pos: [u - EU, 0, h - EH] }, plus || {})); }
  function couchee() { return g("changer", { quoi: FC, part: 1, duree: 0.8 }); }
  function droite() { return g("changer", { quoi: FD, part: 1, duree: 1 }); }
  var OFF_D = g("changer", { quoi: FD, part: 0, duree: 0.4 }), OFF_C = g("changer", { quoi: FC, part: 0, duree: 0.4 });
  function fenetre(a2, d2) { return g("changer", { quoi: VAN, penche: [0, a2, 0], duree: d2 }); }

  Film.definir("fuites-air", {
    titre: "Traquer les fuites d'air",
    lieu: { sorte: "piece", sur: "fa", larg: 7000, prof: 2800, plafond: true, sans_plinthe: true, sol: "parquet|#C4A27A", mur: MUR, supports: SUP },
    elements: E,
    etapes: [
      { titre: "Chercher les fuites", gestes: [
        g("cadre", { vers: [450, 1250, 60], large: 2000, el: 6 }),
        droite(),
        g("attendre", { duree: 2.4, dit: "Ferme les fenêtres et laisse la VMC en marche." }),
        g("cadre", { vers: [320, 1360, 60], large: 700 }),
        va(210, 1220, { duree: 2, dit: "Promène l'encens le long des fenêtres, plinthes, prises et passages de tuyaux." }),
        OFF_D, couchee(),
        g("attendre", { duree: 1.6 }),
        g("poser", { quoi: "m1", de: [-60, -40, 160], duree: 1.4, dit: "Marque chaque fuite avec un bout de ruban." }),
        g("attendre", { duree: 2.4 }),
        g("cadre", { vers: [-40, 190, 60], large: 640, el: 12 }),
        va(-90, 20, { duree: 2 }),
        g("attendre", { duree: 1.2 }),
        g("poser", { quoi: "m2", de: [60, 60, 160], duree: 1.2 }),
        g("cadre", { vers: [-400, 300, 60], large: 640, el: 10 }),
        va(-500, 90, { duree: 1.6 }),
        g("attendre", { duree: 1.2 }),
        g("poser", { quoi: "m3", de: [60, 60, 160], duree: 1.2 }),
        g("cadre", { vers: [1840, 460, 60], large: 700, az: -4, el: 10 }),
        va(1735, 230, { duree: 1.6 }),
        g("attendre", { duree: 1 }),
        g("poser", { quoi: "m4", de: [60, 60, 160], duree: 1.2 }),
        g("cadre", { vers: [1240, 260, 260], large: 900, el: 26 }),
        g("changer", { quoi: ENC, pos: [1040 - EU, 520 - EV, -EH], duree: 1.6, dit: "Éteins l'encens dans l'eau avant de continuer." }),
        OFF_C,
        g("changer", { quoi: BAT, pos: [1310 - EU, 560 - EV, 330 - EH], penche: [0, 160, 0], duree: 1.6 }),
        g("changer", { quoi: BAT, pos: [1310 - EU, 560 - EV, 152 - EH], duree: 1.2 }),
        g("attendre", { duree: 1.8 })
      ] },
      { titre: "Joints de fenêtres et portes", gestes: [
        g("cadre", { vers: [640, 1500, 60], large: 1500, el: 4 }),
        fenetre(84, 2),
        g("cadre", { sur: "mu", vers: [470, 1700, 60], large: 700, az: -16, el: 0 }),
        g("retirer", { quoi: JU.slice(2, 4), vers: [-60, -120, 260], duree: 1.2, dit: "Retire le joint usé et nettoie la feuillure." }),
        g("changer", { quoi: JU.slice(0, 2).concat(JU.slice(4)), pos: [0, -80, 160], alpha: 0, duree: 1.4 }),
        g("essuyer", { avec: "chiffon", quoi: "feuillure", retire: true, sens: "v", larg: 90 }),
        g("attendre", { duree: 0.2 }),
        g("changer", { quoi: JN[0], part: 1, duree: 5, dit: "Colle le neuf sans l'étirer." }),
        g("couper", { avec: "cutter", sur: "mu", pts: [[354, 1979, 52], [314, 1979, 52]], duree: 1.8 }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { sur: "mu", vers: [640, 1500, 60], large: 1300, az: -16, el: 4 }),
        g("changer", { quoi: JN[1], part: 1, duree: 2 }),
        g("changer", { quoi: JN[2], part: 1, duree: 2 }),
        g("changer", { quoi: JN[3], part: 1, duree: 2 }),
        fenetre(0, 2.4),
        g("attendre", { duree: 2, dit: "Ferme : la fenêtre ne doit pas forcer." }),
        g("cadre", { sur: "mu", vers: [UE, VE - 40, 100], large: 640, az: -16, el: -4 }),
        g("attendre", { duree: 3, dit: "Laisse libre la grille en haut de la fenêtre." })
      ] },
      { titre: "Plinthes et passages de tuyaux", gestes: [
        g("cadre", { vers: [-60, 96, 10], large: 620, el: 22 }),
        g("essuyer", { avec: "chiffon", quoi: "poussiere", retire: true, sens: "u", larg: 90, dit: "Dépoussière la fente." }),
        g("cordon", { quoi: "mastic", avec: "pistolet", dit: "Fente fine : un cordon de mastic, lissé au doigt mouillé." }),
        g("attendre", { duree: 0.2 }),
        g("montrer", { quoi: "lisse", de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "mastic", alpha: 0, duree: 1.2 }),
        g("attendre", { duree: 1.2 }),
        g("cadre", { vers: [700, 1400, 60], large: 1700, el: 4 }),
        fenetre(70, 1.8),
        g("cadre", { vers: [1960, 330, 200], large: 1000, el: 16 }),
        g("attendre", { duree: 1.8, dit: "Trou autour d'un tuyau d'eau : fenêtre ouverte, mousse au tiers du trou." }),
        g("cadre", { vers: [UT, VT, 20], large: 380, el: 10 }),
        g("changer", { quoi: "bombe", pos: [UT - 24 - 2280, 676 - 560, 93], duree: 2 }),
        g("couler", { quoi: "mfilet", nappe: M1, duree: 3 }),
        g("changer", { quoi: "bombe", pos: [0, 0, 0], duree: 1.4 }),
        g("changer", { quoi: M2, pos: [0, 0, 34], duree: 4, dit: "Laisse durcir, puis coupe la mousse à ras." }),
        g("attendre", { duree: 1 }),
        g("couper", { avec: "cutter", sur: "fa", pts: [[UT - 46, VT + 34, 3], [UT - 34, VT - 8, 3], [UT - 10, VT - 44, 3]], duree: 2.4 }),
        g("couper", { avec: "cutter", sur: "fa", pts: [[UT + 12, VT + 46, 3], [UT + 40, VT + 14, 3], [UT + 34, VT - 34, 3]], duree: 2.4 }),
        g("attendre", { duree: 0.2 }),
        g("montrer", { quoi: RAS, ensemble: true, de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: M2.concat(M1), pos: [0, -90, 90], alpha: 0, duree: 1.4 }),
        g("attendre", { duree: 3, dit: "Conduit de fumée ou tuyau de gaz : n'y touche pas." })
      ] },
      { titre: "Couper et vérifier", gestes: [
        g("cadre", { vers: [SP + 40, 420, 60], large: 760 }),
        g("poser", { quoi: "lampe", de: [120, -200, 260], duree: 1.6 }),
        g("cadre", { vers: ["prise", 40, 12, 60], large: 460 }),
        g("controler", { avec: "vat", en: ["prise", -9, 0, 42], duree: 3.6, voyant: "temoin1", dit: "Contrôle le VAT sur une source sous tension dont tu es sûr." }),
        g("cadre", { vers: ["disj", 0, 0, 80], large: 260 }),
        g("attendre", { duree: 1.6, dit: "Au tableau, coupe le disjoncteur de la prise." }),
        g("montrer", { quoi: "disj_bas", de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "disj", alpha: 0, duree: 0.9 }),
        g("cadre", { vers: [OT - 800, 1330, 80], large: 560 }),
        g("changer", { quoi: "bloqueur", pos: [-111, 228, 30], duree: 2.4, dit: "Bloque la manette avec un bloqueur et un cadenas dont tu gardes la clé, puis mets l'étiquette." }),
        g("changer", { quoi: "cadenas", pos: [-166, 178, 30], duree: 2.4 }),
        g("retirer", { quoi: "cle", vers: [260, -200, 320], duree: 2 }),
        g("changer", { quoi: ETI, pos: [-290, 90, 50], duree: 2.4 }),
        g("cadre", { vers: ["plaque", 20, 12, 60], large: 380 }),
        g("controler", { avec: "vat", en: ["plaque", -9, 0, 42], duree: 3.2, garde: true, dit: "Mesure entre tous les fils présents, deux à deux, et entre chacun et la terre." }),
        g("controler", { avec: "vat", en: ["plaque", 9, 0, 42], duree: 2.6, garde: true }),
        g("controler", { avec: "vat", en: ["plaque", 0, 11, 50], duree: 2.6 }),
        g("cadre", { vers: ["prise", 40, 12, 60], large: 460 }),
        g("controler", { avec: "vat", en: ["prise", -9, 0, 42], duree: 3.8, voyant: "temoin2", dit: "Recontrôle le VAT tout de suite. Une tension, une mesure impossible ou un doute : arrête-toi." }),
        g("attendre", { duree: 1.6 })
      ] },
      { titre: "Prises sur murs extérieurs", gestes: [
        g("cadre", { vers: [UP + 10, VP, 20], large: 300 }),
        g("tenir", { avec: "tournevis_isole", en: ["plaque", 0, 0, 32], duree: 2, dit: "Retire la plaque de la prise, sans débrancher un fil." }),
        g("changer", { quoi: "plaque", pos: [0, 0, 60], duree: 0.8 }),
        g("changer", { quoi: "plaque", pos: [150, -190, 200], alpha: 0.01, duree: 1.4 }),
        g("cadre", { vers: [UP + 6, VP, 10], large: 210 }),
        g("attendre", { duree: 1.4 }),
        g("cordon", { quoi: "tour_boite", avec: "pistolet", dit: "Mets un cordon de mastic autour de la boîte, entre elle et le mur. Jamais dedans." }),
        g("attendre", { duree: 2.6, dit: "Laisse sécher, puis remets la plaque." }),
        g("changer", { quoi: "plaque", pos: [0, 0, 60], alpha: 1, duree: 1.4 }),
        g("changer", { quoi: "plaque", pos: [0, 0, 0], duree: 1 }),
        g("attendre", { duree: 1.4 })
      ] },
      { titre: "Refermer et remettre le courant", gestes: [
        g("cadre", { vers: ["plaque", 10, 0, 40], large: 360 }),
        g("changer", { quoi: "m3", pos: [60, 60, 160], alpha: 0, duree: 1.4 }),
        g("attendre", { duree: 3.4, dit: "Remets tous les capots, façades et caches. Aucun conducteur ne doit rester accessible." }),
        g("cadre", { vers: [OT - 800, 1330, 80], large: 560 }),
        g("poser", { quoi: "cle", de: [260, -200, 320], duree: 1.8 }),
        g("changer", { quoi: ETI, pos: [0, 0, 0], duree: 2.2, dit: "Retire toi-même ton cadenas et ton étiquette, puis réenclenche." }),
        g("changer", { quoi: "cadenas", pos: [0, 0, 0], duree: 2.2 }),
        g("changer", { quoi: "bloqueur", pos: [0, 0, 0], duree: 2.2 }),
        g("cadre", { vers: ["disj", 0, 0, 80], large: 260 }),
        g("poser", { quoi: "disj", de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "disj", alpha: 1, duree: 0.6 }),
        g("changer", { quoi: "disj_bas", alpha: 0, duree: 0.6 }),
        g("attendre", { duree: 0.8 }),
        g("cadre", { vers: [UP + 120, 210, 80], large: 720, el: 10 }),
        g("poser", { quoi: LAMPE, ensemble: true, de: [200, -260, 120], duree: 1.6, dit: "Branche une lampe : elle s'allume." }),
        g("poser", { quoi: ["fiche", "cordon"], ensemble: true, de: [0, 0, 90], duree: 1.2 }),
        g("montrer", { quoi: ["la_allume", "lueur"], ensemble: true, de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "la_eteint", alpha: 0, duree: 0.05 }),
        g("attendre", { duree: 2, dit: "La protection saute, ça grésille ou ça sent le chaud : coupe, laisse coupé, et ne réarme pas en boucle." })
      ] },
      { titre: "Contrôler la ventilation", gestes: [
        g("cadre", { vers: [500, 1000, 60], large: 2100, el: 6 }),
        fenetre(0, 2),
        g("changer", { quoi: ENC, pos: [60 - EU, 0, 20 - EH], penche: [0, 0, 0], duree: 0.01 }),
        g("changer", { quoi: FD, part: 1, duree: 0.6 }),
        g("cadre", { vers: [150, 190, 60], large: 700, el: 12 }),
        va(230, 20, { duree: 3, dit: "Laisse sécher mastic et mousse et aère, puis refais le tour avec l'encens." }),
        g("attendre", { duree: 4 }),
        g("cadre", { vers: [2150, 1700, 100], large: 1700, el: 2 }),
        g("poser", { quoi: "escabeau", de: [300, -400, 0], duree: 1.4 }),
        g("cadre", { vers: [UB, VB - 70, 30], large: 560, el: -4 }),
        g("poser", { quoi: "feuille", de: [160, -220, 260], jusqu: [0, 0, 40], duree: 1.8, dit: "Pose une feuille contre chaque bouche de VMC : elle doit tenir." }),
        g("changer", { quoi: "feuille", pos: [0, 0, 0], duree: 0.5 }),
        g("changer", { quoi: "feuille", penche: [-4, 0, 0], duree: 0.9 }),
        g("changer", { quoi: "feuille", penche: [0, 0, 0], duree: 0.9 }),
        g("cadre", { sur: "mu", vers: [UE, VE - 40, 100], large: 640, az: -16, el: -4 }),
        g("attendre", { duree: 3.4, dit: "Regarde chaque grille et chaque entrée d'air : libre et propre." })
      ] }
    ]
  });
})();
