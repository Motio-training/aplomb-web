// Film du tutoriel « Réduire le bruit entre deux pièces » : la cloison et sa porte vues d'un côté, puis, à droite, la même cloison vue de l'autre pièce. Le scénario est fabriqué par un petit programme. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, k, t;
  var MA = "mur|#CDD3C9", MB = "mur|#D6C3A6", BOISERIE = "laque|#F2F0EA", BLANC = "plastique|#F3F1EA", NOIR = "mat|#1D1B18", MASTIC = "mat|#F1EDE2", CUIVRE = "laiton|#B9774A", JOINT = "caoutchouc|#2B2A2A", ALU = "acier|#D2D6D8", RUBAN = "papier|#E3C98A";
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function el(n, e) { E[n] = e; return n; }
  // La cloison dans son épaisseur (mu), sa face de notre côté (fa), le sol (so ; la cloison à v = 1000), l'établi (ban), la façade de la radio (rf)
  var SUP = {
    mu: { o: [0, -800, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-18, 6] },
    fa: { o: [0, -900, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-20, 8] },
    so: { o: [0, -1900, 0], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-20, 30] },
    ban: { o: [0, -1900, 720], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-18, 34] },
    fd: { o: [3700, -1900, 0], u: [0, -1, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-60, 6] },
    rf: { o: [430, -470, 582], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-14, 10] }
  };
  function b(n, sur, u, v, w, l, h, ep, mat, plus) { return el(n, Object.assign({ f: "boite", sur: sur, en: [u, v, w], l: l, h: h, ep: ep, mat: mat }, plus || {})); }
  function r(n, sur, u0, u1, v0, v1, w, ep, mat, plus) { return b(n, sur, (u0 + u1) / 2, (v0 + v1) / 2, w, u1 - u0, v1 - v0, ep, mat, plus); }

  // ------------------------------------------------------------ la cloison, le mur de refend entre les deux vues, les plinthes
  r("m0", "mu", -3700, -2265, 0, 2500, 0, 100, "mur|#6E8583"); r("m1", "mu", -2265, 0, 0, 2500, 0, 100, MA); r("m2", "mu", 870, 1975, 0, 2500, 0, 100, MA); r("m3", "mu", 0, 870, 2075, 2500, 0, 100, MA); r("m4", "mu", 1975, 3700, 0, 2500, 0, 100, MB);
  b("refend", "so", 1975, 780, 0, 70, 440, 2500, "enduit|#EDE8DC");
  b("refend0", "so", -2300, 780, 0, 70, 440, 2500, "enduit|#EDE8DC"); r("plinthe_d", "fd", -1000, 2700, 0, 80, 0, 12, BOISERIE, { r: 2 });
  [[-2265, -62], [932, 1940], [2010, 3700]].forEach(function (c, i) { r("plinthe" + i, "fa", c[0], c[1], 0, 80, 0, 12, BOISERIE, { r: 2 }); });

  // ------------------------------------------------------------ l'encadrement et la porte, ses gonds à droite
  r("hug", "mu", 0, 36, 0, 2075, -2, 104, BOISERIE); r("hud", "mu", 834, 870, 0, 2075, -2, 104, BOISERIE); r("huh", "mu", 36, 834, 2044, 2075, -2, 104, BOISERIE);
  r("bag", "mu", 36, 50, 0, 2044, 0, 54, BOISERIE); r("bad", "mu", 820, 834, 0, 2044, 0, 54, BOISERIE); r("bah", "mu", 50, 820, 2030, 2044, 0, 54, BOISERIE);
  r("chg", "fa", -60, 6, 0, 2069, 0, 14, BOISERIE, { r: 4 }); r("chd", "fa", 864, 930, 0, 2069, 0, 14, BOISERIE, { r: 4 }); r("chh", "fa", -60, 930, 2069, 2135, 0, 14, BOISERIE, { r: 4 });
  var POR = [], AX = 834, AW = 108;
  function piv(n) { var e = E[n]; e.pivot = [AX - e.en[0], 0, AW - (e.en[2] || 0)]; POR.push(n); return n; }
  piv(r("vantail", "mu", 39, 831, 15, 2041, 58, 40, BOISERIE, { r: 2 }));
  [[1080, 1890], [190, 900]].forEach(function (p, i) {
    [98, 53].forEach(function (w, j) {
      var q = "mou" + i + j;
      piv(r(q + "g", "mu", 150, 166, p[0], p[1], w, 5, BOISERIE, { r: 2 })); piv(r(q + "d", "mu", 704, 720, p[0], p[1], w, 5, BOISERIE, { r: 2 }));
      piv(r(q + "b", "mu", 166, 704, p[0], p[0] + 16, w, 5, BOISERIE, { r: 2 })); piv(r(q + "h", "mu", 166, 704, p[1] - 16, p[1], w, 5, BOISERIE, { r: 2 }));
    });
  });
  el("poignee", { f: "objet", b: "poignees", k: 4, sur: "mu", en: [98, 1010, 98], tourne: [-90, 0, 189], ancre: [0.5, 0.5, 0] }); piv("poignee");
  el("poignee2", { f: "objet", b: "poignees", k: 0, sur: "mu", en: [98, 1010, 58], tourne: [-90, 0, 12], ancre: [0.5, 0.5, 1] }); piv("poignee2");
  [260, 1040, 1820].forEach(function (v, i) { el("gond" + i, { f: "tube", sur: "mu", pts: [[836, v - 42, 106], [836, v + 42, 106]], en: [836, v, 0], d: 15, mat: "acier|#BFC3C5" }); });
  el("clarte", { f: "halo", sur: "so", cache: true, en: [430, 1230, 1], d: 900, couleur: "#FFE4AE" });
  // Le jour qui passe : dessous et du côté de la serrure ; le joint neuf, un côté à la fois ; ce que le chiffon dégraisse
  b("jour_b", "mu", 435, 7.5, 62, 790, 14, 20, "lampe|#FFE1A0", { cache: true }); b("jour_g", "mu", 37.4, 1030, 84, 2.6, 2020, 8, "lampe|#FFE1A0", { cache: true });
  el("jour_sol", { f: "halo", sur: "so", cache: true, en: [435, 930, 1], d: 620, couleur: "#FFE4AE" });
  var JP = [el("jo0", { f: "cordon", sur: "mu", pts: [[43, 14, 55], [43, 2037, 55]], d: 9, mat: JOINT }), el("jo1", { f: "cordon", sur: "mu", pts: [[43, 2037, 55], [827, 2037, 55]], d: 9, mat: JOINT }), el("jo2", { f: "cordon", sur: "mu", pts: [[827, 2037, 55], [827, 14, 55]], d: 9, mat: JOINT })];
  el("gras", { f: "zone", sur: "mu", en: [44, 1500, 55], l: 40, h: 420, opacite: 0.2, mat: "verre|#FFFFFF" });
  el("adhesif", { f: "objet", b: "joint_adhesif", sur: "so", en: [-330, 760] });

  // ------------------------------------------------------------ l'autre pièce, derrière : une petite table, la radio, la baladeuse
  b("t_plateau", "so", 430, 1500, 560, 520, 340, 22, "chene", { r: 4 });
  [[-230, -140], [230, -140], [-230, 140], [230, 140]].forEach(function (q, i) { b("t_pied" + i, "so", 430 + q[0], 1500 + q[1], 0, 34, 34, 560, "chene", { r: 3 }); });
  var RAD = [];
  function ra(n, e) { e.sur = "rf"; e.cache = true; if (!e.en) e.en = [0, 0, 0]; RAD.push(el("ra_" + n, e)); }
  ra("caisse", { f: "boite", en: [0, 88, -110], l: 300, h: 176, ep: 110, r: 14, mat: "noyer" }); ra("facade", { f: "boite", en: [0, 88, 0], l: 272, h: 148, ep: 3, r: 3, mat: "plastique|#EFE6D2" });
  ra("hp", { f: "disque", en: [-66, 88, 3], d: 112, ep: 1, mat: NOIR }); ra("cercle", { f: "tour", en: [-66, 88, 3], profil: [[56, 0], [56, 4], [61, 4], [62, 0]], mat: "laiton|#C9A24E" });
  [-42, -28, -14, 0, 14, 28, 42].forEach(function (d, i) { ra("lame" + i, { f: "boite", en: [-66, 88 + d, 4], l: 2 * Math.sqrt(55 * 55 - d * d), h: 4, ep: 2, mat: "laiton|#C9A24E" }); });
  ra("cadran", { f: "boite", en: [68, 118, 3], l: 104, h: 38, ep: 1.4, r: 0.6, mat: "lampe|#F5DFA6" }); ra("aiguille", { f: "boite", en: [82, 118, 4.6], l: 2.4, h: 32, ep: 0.6, mat: "mat|#C23B22" });
  [40, 96].forEach(function (u, i) { ra("bouton" + i, { f: "tour", en: [u, 60, 3], profil: [[0, 16], [13, 16], [15, 13], [16, 0]], mat: "noyer" }); });
  ra("anse", { f: "tube", pts: [[-90, 172, -55], [-84, 204, -55], [84, 204, -55], [90, 172, -55]], en: [0, 172, 0], d: 11, mat: "mat|#4A3323" }); ra("antenne", { f: "tube", pts: [[128, 172, -92], [176, 400, -92]], en: [128, 172, 0], d: 4, mat: ALU });
  el("baladeuse", { f: "objet", b: "lampe", sur: "so", en: [330, 1180], cache: true });
  var RUB = [["rub0", -28, 420, 14.4, 7], ["rub1", -1010, 128, 0.4, -6], ["rub2", -205, 262, 0.4, 5]].map(function (q) { return b(q[0], "fa", q[1], q[2], q[3], 62, 24, 0.4, RUBAN, { a: q[4], cache: true }); });

  // ------------------------------------------------------------ l'établi et le bas de porte automatique : le profilé, sa lèvre qui descend, son bouton
  var UB = 1480;
  b("etabli", "so", UB, 560, 688, 900, 360, 32, "resineux|#CDB083", { r: 3 });
  var ETA = ["etabli"]; [[-410, -140], [410, -140], [-410, 140], [410, 140]].forEach(function (q, i) { ETA.push(b("e_pied" + i, "so", UB + q[0], 560 + q[1], 0, 56, 56, 688, "resineux|#CDB083", { r: 3 })); });
  var NUE = POR.slice(), AUT = [], CHU = [];
  function auto(p, sur, u, v, w, l, L, cache) { L.push(b(p + "corps", sur, u, v, w, l, 34, 17, ALU, { r: 2, cache: cache })); L.push(b(p + "rainure", sur, u, v + 5, w + 17, l - 2, 2.2, 0.4, "mat|#7E8487", { cache: cache })); L.push(b(p + "levre", sur, u, v - 11, w + 4, l - 6, 14, 8, "caoutchouc|#1B1C1D", { cache: cache })); }
  auto("al_", "ban", UB - 65, 520, 0, 770, AUT, false); auto("ac_", "ban", UB + 370, 520, 0, 98, CHU, false);
  var AP = []; auto("ap_", "mu", 435, 36, 98, 784, AP, true); AP.forEach(piv);
  el("ap_bouton", { f: "tour", sur: "mu", cache: true, en: [806, 40, 115], profil: [[0, 0], [7, 0], [7, 5], [5.5, 6.5], [0, 6.5]], mat: "laiton|#C9A24E" }); piv("ap_bouton"); AP.push("ap_bouton");
  var VP3 = [90, 435, 760].map(function (u, i) { return piv(el("va" + i, { f: "vis", sur: "mu", en: [u, 46, 115], d: 5, long: 20 })); });
  el("vis_pose", { f: "objet", b: "vis_inox", sur: "ban", en: [UB - 330, 640] });

  // ------------------------------------------------------------ les fentes : la plinthe, le cadre de la porte, deux tuyaux d'eau ; le fond de joint et le mastic
  r("fente_p", "fa", -2265, -62, 81, 92, 0.2, 0.5, NOIR); r("fente_c", "fa", -66, -59, 80, 2090, 0.2, 0.5, NOIR);
  el("poussiere", { f: "zone", fait: true, sur: "fa", en: [-900, 88, 1.2], l: 880, h: 20, opacite: 0.75, mat: "mat|#A79F92" });
  el("fondj", { f: "cordon", sur: "fa", pts: [[-1330, 86.5, -1], [-470, 86.5, -1]], d: 9, mat: "mat|#8F9498" });
  el("mastic_p", { f: "cordon", sur: "fa", pts: [[-1330, 87, 2], [-470, 87, 2]], d: 10.5, mat: MASTIC });
  el("lisse_p", { f: "profile", sur: "fa", cache: true, en: [-1163.5, 81, 0.6], l: 2203, coupe: [[-0.5, 0], [-0.5, 7.5], [2, 4.6], [5, 2.4], [9, 1], [12.5, 0]], plein: true, mat: MASTIC });
  el("mastic_c", { f: "cordon", sur: "fa", pts: [[-64, 82, 3], [-64, 800, 3]], d: 10, mat: MASTIC }); el("mastic_c2", { f: "cordon", sur: "fa", pts: [[-64, 800, 3], [-64, 2090, 3]], d: 10, mat: MASTIC });
  var VT = 190, ANN = [];
  [-235, -165].forEach(function (u, i) {
    el("trou" + i, { f: "trou", sur: "fa", en: [u, VT, 0.3], d: 34 });
    el("tuyau" + i, { f: "tube", sur: "fa", en: [u, VT, 0], pts: [[u, VT, -40], [u, VT, 34], [u, VT - 5, 42], [u, VT - 15, 46], [u, 0, 46]], d: 18, mat: CUIVRE });
    var p = []; for (k = 0; k <= 24; k++) { t = -Math.PI / 2 + k * 2 * Math.PI / 24; p.push([u + 13.5 * Math.cos(t), VT + 13.5 * Math.sin(t), 2]); }
    ANN.push(el("anneau" + i, { f: "cordon", sur: "fa", pts: p, d: 9, mat: MASTIC }));
  });
  el("fond_joint", { f: "objet", b: "fond_joint", sur: "so", en: [-620, 640] });

  // ------------------------------------------------------------ le tableau, de quoi bloquer les deux manettes, la source d'essai
  var OT = -560, SP = -1400;
  b("coffret", "fa", OT - 880, 1450, 0, 400, 280, 30, "plastique|#F3F2EE", { r: 10 });
  [-965, -929, -911, -875].forEach(function (u, i) { el("d" + i, { f: "objet", b: "disjoncteur_modulaire", debout: true, sur: "fa", en: [OT + u, 1450, 30] }); });
  [["disj1", -947], ["disj2", -893]].forEach(function (q) {
    el(q[0], { f: "objet", b: "disjoncteur_modulaire", debout: true, sur: "fa", en: [OT + q[1], 1450, 30] });
    el(q[0] + "_bas", { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], sur: "fa", en: [OT + q[1] - 18, 1450, 30], cache: true });
  });
  b("planchette", "fa", OT - 710, 1180, 0, 460, 22, 200, "chene", { r: 3 });
  el("bloq1", { f: "objet", b: "cadenas", k: 0, debout: true, ech: 0.6, sur: "fa", en: [OT - 860, 1208, 70] }); el("bloq2", { f: "objet", b: "cadenas", k: 0, debout: true, ech: 0.6, sur: "fa", en: [OT - 800, 1208, 70] });
  el("cad1", { f: "objet", b: "cadenas", k: 1, debout: true, ech: 0.6, sur: "fa", en: [OT - 740, 1218, 80] }); el("cad2", { f: "objet", b: "cadenas", k: 1, debout: true, ech: 0.6, sur: "fa", en: [OT - 690, 1218, 80] });
  el("cle", { f: "objet", b: "etiquettes", k: 2, debout: true, sur: "fa", en: [OT - 640, 1193, 110] });
  // L'étiquette de consignation, à nous : rouge et blanche, sans un mot
  var ETI = [], EUU = OT - 560, EVV = 1226;
  function et(n, e) { e.sur = "fa"; e.en = [EUU + e.en[0], EVV + e.en[1], 60 + e.en[2]]; ETI.push(el("et_" + n, e)); }
  et("fond", { f: "boite", en: [0, 0, 0], l: 46, h: 70, ep: 1, r: 4, mat: "plastique|#C8261C" }); et("blanc", { f: "boite", en: [0, -9, 1], l: 36, h: 40, ep: 0.4, mat: "plastique|#F6F4EE" });
  et("oeillet", { f: "tour", en: [0, 26, 1], profil: [[3, 0], [3, 1], [6, 1], [6, 0]], mat: "laiton|#C9A24E" }); et("sens", { f: "boite", en: [0, -9, 1.4], l: 24, h: 5, ep: 0.3, mat: "plastique|#C8261C" });
  el("essai", { f: "objet", b: "lampe_essai", sur: "so", en: [SP + 170, 660] });
  el("source", { f: "objet", b: "prise", k: 0, debout: true, sur: "fa", en: [SP, 300, -12] });
  ["temoin1", "temoin2"].forEach(function (n) { el(n, { f: "disque", sur: "fa", en: [SP + 7, 257, 154], d: 12, ep: 1, mat: "laque|#FF3B1F" }); });

  // ------------------------------------------------------------ une prise : la plaque, et derrière elle le mécanisme, la boîte, le vide autour ; une lampe à brancher
  function prise(p, U) {
    var V = 300, L = [], c = [];
    function m(n, e) { e.sur = "fa"; return el(p + n, e); }
    m("vide", { f: "disque", en: [U, V, 0.2], d: 76, ep: 0.4, mat: NOIR }); m("collerette", { f: "tour", en: [U, V, 0.4], profil: [[29.5, 0], [29.5, 1.6], [33.8, 1.6], [33.8, 0]], mat: "plastique|#2F6FD0" });
    m("creux", { f: "disque", en: [U, V, 0.6], d: 59, ep: 0.3, mat: "mat|#15233D" }); m("etrier", { f: "boite", en: [U, V, 2], l: 64, h: 15, ep: 1.4, r: 1, mat: "acier|#C3C7C9" });
    [-27, 27].forEach(function (u, i) { m("ve" + i, { f: "vis", en: [U + u, V, 3.4], d: 4.4, long: 4 }); });
    m("meca", { f: "boite", en: [U, V, 1], l: 42, h: 42, ep: 7, r: 3, mat: BLANC }); m("puits", { f: "tour", en: [U, V, 8], profil: [[20.5, 0], [20.5, 1.4], [19, 1.4], [18.6, 0.3], [0, 0.3]], mat: "plastique|#E4E1D8" });
    [-9.5, 9.5].forEach(function (u, i) { m("al" + i, { f: "disque", en: [U + u, V, 8.4], d: 5, ep: 0.2, mat: NOIR }); });
    m("broche", { f: "tube", en: [U, V, 0], pts: [[U, V + 11, 8], [U, V + 11, 19]], d: 4.8, mat: "laiton|#D3A35A" });
    m("plaque", { f: "objet", b: "prise", k: 0, debout: true, en: [U, V, -12] });
    for (k = 0; k <= 28; k++) { t = -Math.PI / 2 + k * 2 * Math.PI / 28; c.push([U + 35.8 * Math.cos(t), V + 35.8 * Math.sin(t), 1]); }
    m("tour_boite", { f: "cordon", pts: c, d: 5, mat: MASTIC });
    var UL = U + 230, VL = 800;
    function la(n, e) { e.sur = "so"; e.en = [UL, VL, 0]; e.cache = true; L.push(el(p + "la_" + n, e)); }
    la("pied", { f: "tour", profil: [[0, 0], [72, 0], [74, 3], [72, 14], [66, 18], [10, 21], [0, 21]], mat: "metalpeint|#2C2B2A" });
    la("tige", { f: "tour", profil: [[0, 18], [6, 18], [6, 250], [0, 250]], mat: "metalpeint|#2C2B2A" });
    la("eteint", { f: "tour", profil: [[106, 176], [70, 330], [68, 330], [104, 176]], mat: "tissu|#C9BC9F" });
    la("cable", { f: "tube", pts: [[UL - 60, VL - 20, 8], [UL - 110, VL - 40, 4], [UL - 170, VL - 10, 4], [UL - 210, VL + 70, 4], [UL - 226, VL + 144, 30]], d: 6, mat: "caoutchouc|#1E1E1F" });
    el(p + "allume", { f: "tour", sur: "so", cache: true, en: [UL, VL, 0], profil: [[106.6, 175.6], [70.6, 330.6], [67.4, 330.6], [103.4, 175.6]], mat: "lampe|#F1CF93", dedans: "lampe|#FFF0C4" });
    m("lueur", { f: "halo", cache: true, en: [UL + 30, 300, 1], d: 600, couleur: "#FFF1D2" });
    m("fiche", { f: "tour", cache: true, en: [U, V, 12], profil: [[0, 0], [18, 0], [18.5, 10], [17, 22], [9, 32], [4, 36], [0, 36]], mat: "caoutchouc|#1E1E1F" });
    m("cordon", { f: "tube", cache: true, en: [U, V, 0], pts: [[U, V, 46], [U + 1, V - 16, 62], [U + 3, V - 120, 60], [U + 4, 30, 56]], d: 6, mat: "caoutchouc|#1E1E1F" });
    return { u: U, plaque: p + "plaque", lampe: L, fil: [p + "fiche", p + "cordon"], lum: [p + "allume", p + "lueur"], eteint: p + "la_eteint", mastic: p + "tour_boite" };
  }
  var PA = prise("pa_", -700), PB = prise("pb_", 2800);

  // ------------------------------------------------------------ pour absorber : le tapis, la fenêtre et ses rideaux, la bibliothèque pleine et ses équerres
  var UTA = -1260, VTA = 60, PLAT = [];
  el("tapis", { f: "objet", b: "tapis", sur: "so", en: [UTA, VTA], tourne: [0, 0, -90], cache: true });
  [[1800, 1300, 8, "#4A79AB"], [1650, 1150, 8.6, "#F2E6C4"], [1590, 1090, 9.2, "#CC5A3A"], [1500, 1000, 9.8, "#F2E6C4"], [1440, 940, 10.4, "#4A79AB"]].forEach(function (q, i) { PLAT.push(b("pl" + i, "so", UTA + 354, VTA, 0, q[0], q[1], q[2], "tissu|" + q[3], { cache: true, r: 1 })); });
  [-70, 778].forEach(function (d, j) { [[300, "#F2E6C4"], [220, "#CC5A3A"], [130, "#F2E6C4"], [76, "#4A79AB"]].forEach(function (q, i) { PLAT.push(b("lo" + j + i, "so", UTA + d, VTA, 0, q[0], q[0], 11 + i * 0.6, "tissu|" + q[1], { a: 45, cache: true, r: 1 })); }); });
  var UF = -150;
  r("f_jour", "fd", UF - 420, UF + 420, 900, 2050, 0, 4, "mat|#CFE2EE"); [[-460, -400, 860, 2090], [400, 460, 860, 2090], [-400, 400, 860, 920], [-400, 400, 2030, 2090], [-24, 24, 920, 2030]].forEach(function (c, i) { r("f_c" + i, "fd", UF + c[0], UF + c[1], c[2], c[3], 0, 34, BOISERIE, { r: 3 }); });
  el("rideau", { f: "objet", b: "rideau_epais", sur: "so", en: [3560, 150], tourne: [0, 0, -64], ech: 0.95, cache: true });
  var BIB = [], UK = 1420, HK = 1850;
  function bi(n, u0, u1, v0, v1, w, ep, mat, plus) { BIB.push(r("bi_" + n, "fa", UK + u0, UK + u1, v0, v1, w, ep, mat, Object.assign({ cache: true }, plus || {}))); }
  bi("fond", -420, 420, 0, HK, 13, 8, "chene"); bi("g", -430, -408, 0, HK, 13, 280, "chene"); bi("d", 408, 430, 0, HK, 13, 280, "chene");
  var ETG = [70, 430, 790, 1140, 1490, HK - 22]; ETG.forEach(function (v, i) { bi("e" + i, -408, 408, v, v + 22, 13, 280, "chene"); }); bi("socle", -408, 408, 0, 70, 250, 18, "chene");
  var COU = ["#7A2E2A", "#2F4A63", "#C9B48A", "#3F5B46", "#D9D2C2", "#8C5A2F", "#1F2A36", "#A8573A", "#5C6B73", "#B99A3F", "#4B2F45", "#E3DCCB"], al = 7;
  function hz() { al = (al * 73 + 41) % 997; return al / 997; }
  for (var s = 0; s < 5; s++) { var u = -402, n = 0; while (u < 372) { var l = 20 + hz() * 30, h = 210 + hz() * 85; bi("l" + s + "_" + n++, u, u + l - 1.2, ETG[s] + 22, ETG[s] + 22 + h, 26, 165 + hz() * 55, "papier|" + COU[Math.floor(hz() * COU.length)], { r: 1.5 }); u += l; } }
  var EQU = [], VK = [];
  [-280, 280].forEach(function (d, i) { EQU.push(b("eq_v" + i, "fa", UK + d, HK + 34, 0, 30, 68, 3, ALU, { cache: true, r: 1 })); EQU.push(b("eq_h" + i, "fa", UK + d, HK + 1.5, 3, 30, 3, 66, ALU, { cache: true, r: 1 })); VK.push(el("vk" + i, { f: "vis", sur: "fa", en: [UK + d, HK + 46, 3], d: 6, long: 40 })); });

  // ------------------------------------------------------------ la bouche de VMC et la feuille de l'essai
  var UV = -2950, VV = 2200;
  el("v_trou", { f: "trou", sur: "fa", en: [UV, VV, 0.2], d: 124 });
  [30, 150, 270].forEach(function (d, i) { b("v_r" + i, "fa", UV + 30 * Math.cos(d * Math.PI / 180), VV + 30 * Math.sin(d * Math.PI / 180), 1, 46, 5, 6, BLANC, { a: d }); });
  el("v_col", { f: "tour", sur: "fa", en: [UV, VV, 0], mat: "plastique|#97958D", profil: [[62, 0], [84, 0], [85.5, 3], [84, 8], [74, 12], [62, 15], [57, 15], [53, 11], [52, 0]] });
  el("v_cen", { f: "tour", sur: "fa", en: [UV, VV, 0], mat: "plastique|#97958D", profil: [[0, 31], [16, 31], [30, 28], [40, 23], [44, 17], [40, 13], [20, 11], [7, 10], [7, 0]] });
  b("feuille", "fa", UV, VV - 96, 32, 210, 297, 0.6, "papier|#A3A19A", { pivot: [0, 146, 0], cache: true });

  function porte(a, d, plus) { return g("changer", Object.assign({ quoi: (plus || {}).avec_bas ? POR : NUE, penche: [0, a, 0], duree: d }, plus || {})); }
  var BAS = { avec_bas: true };

  Film.definir("bruit-deux-pieces", {
    titre: "Réduire le bruit entre deux pièces",
    lieu: { sorte: "piece", sur: "fa", larg: 7400, prof: 4600, plafond: true, sans_plinthe: true, sol: "parquet|#B88D60", mur: MB, supports: SUP },
    elements: E,
    etapes: [
      { titre: "Trouver d'où vient le bruit", gestes: [
        g("cadre", { vers: [150, 1100, 60], large: 2200, el: 6 }),
        porte(86, 2.4),
        g("cadre", { vers: [430, 700, 0], large: 1300, az: -12, el: 12 }),
        g("poser", { quoi: RAD, ensemble: true, de: [0, 90, 700], duree: 2.2, dit: "Mets la radio dans l'autre pièce, porte fermée." }),
        g("poser", { quoi: "baladeuse", de: [0, -500, 260], duree: 1.6 }),
        g("montrer", { quoi: "clarte", de: [0, 0, 0], duree: 0.6 }),
        g("cadre", { vers: [300, 900, 0], large: 1700, az: -14, el: 6 }),
        porte(0, 2.4),
        g("montrer", { quoi: ["jour_b", "jour_g", "jour_sol"], ensemble: true, de: [0, 0, 0], duree: 0.05 }),
        g("cadre", { vers: [330, 300, 20], large: 900, el: 10 }),
        g("attendre", { duree: 4, dit: "Lampe d'un côté, noir de l'autre : regarde où passe le jour." }),
        g("cadre", { vers: [-520, 440, 20], large: 1200, el: 6 }),
        g("attendre", { duree: 4, dit: "Écoute de près : porte, cadre, plinthes, prises, passages de tuyaux." }),
        g("poser", { quoi: RUB, de: [40, -60, 160], duree: 1.6, dit: "Note les trois endroits les plus bruyants." }),
        g("attendre", { duree: 1.6 })
      ] },
      { titre: "Rendre la porte étanche", gestes: [
        g("cadre", { vers: [400, 1000, 60], large: 1900, el: 4 }),
        g("changer", { quoi: ["jour_b", "jour_g", "jour_sol"], alpha: 0, duree: 0.3 }),
        porte(86, 2),
        g("cadre", { sur: "mu", vers: [70, 1500, 55], large: 380, az: 16, el: 4 }),
        g("essuyer", { avec: "chiffon", quoi: "gras", sens: "v", passes: 1, dit: "Dégraisse le cadre, puis colle le joint sans l'étirer." }),
        g("attendre", { duree: 0.2 }),
        g("changer", { quoi: "jo0", part: 1, duree: 3.2 }),
        g("cadre", { sur: "mu", vers: [430, 1500, 60], large: 1300, az: -8, el: 2 }),
        g("changer", { quoi: "jo1", part: 1, duree: 1.4 }),
        g("changer", { quoi: "jo2", part: 1, duree: 1.4 }),
        porte(0, 2.4, { dit: "Ferme : la porte doit s'appuyer sur le joint sans forcer." }),
        g("cadre", { vers: [430, 230, 30], large: 980, el: 5 }),
        g("attendre", { duree: 4, dit: "Pièce avec une VMC, une grille ou un appareil à combustion : garde 1 à 2 cm sous la porte." }),
        g("tenir", { avec: "metre", sur: "mu", en: [435, 200, 100], long: 792, angle: 0, duree: 2.4 }),
        g("cadre", { sur: "ban", vers: [UB + 260, 520, 20], large: 560, el: 30 }),
        g("couper", { avec: "scie_metaux", sur: "ban", pts: [[UB + 320.5, 520, 18], [UB + 320.5, 522, 1]], angle: 90, duree: 2.2, dit: "Air qui passe ailleurs : recoupe le bas de porte automatique, visse-le, règle sa descente." }),
        g("attendre", { duree: 0.2 }),
        g("changer", { quoi: CHU, pos: [70, -40, 0], duree: 1 }),
        g("changer", { quoi: AUT, pos: [-260, -160, 160], alpha: 0, duree: 1 }),
        g("cadre", { vers: [430, 230, 30], large: 980, el: 5 }),
        g("poser", { quoi: AP, ensemble: true, de: [60, 60, 260], duree: 1.8 }),
        g("cadre", { vers: [330, 60, 40], large: 640, az: -46, el: 14 }),
        g("visser", { quoi: VP3, avec: "visseuse", duree: 1.2 }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [620, 90, 30], large: 460, el: 5 }),
        g("changer", { quoi: "ap_levre", pos: [0, -14, 0], duree: 2 }),
        g("attendre", { duree: 1 })
      ] },
      { titre: "Boucher les passages", gestes: [
        g("cadre", { vers: [-900, 150, 10], large: 620, el: 14 }),
        g("changer", { quoi: ["adhesif"].concat(ETA, CHU, ["vis_pose"]), alpha: 0, duree: 0.05 }),
        g("retirer", { quoi: "rub1", vers: [40, -60, 160], duree: 0.8 }),
        g("essuyer", { avec: "chiffon", quoi: "poussiere", retire: true, sens: "u", larg: 90, dit: "Dépoussière les fentes." }),
        g("attendre", { duree: 0.2 }),
        g("changer", { quoi: "fondj", part: 1, duree: 2.6, dit: "Fente trop profonde : d'abord un fond de joint en mousse, puis le mastic par-dessus." }),
        g("cordon", { quoi: "mastic_p", avec: "pistolet" }),
        g("attendre", { duree: 0.2 }),
        g("montrer", { quoi: "lisse_p", de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "fondj", part: 0, duree: 0.05 }),
        g("changer", { quoi: "mastic_p", alpha: 0, duree: 1.4, dit: "Lisse au doigt mouillé et laisse sécher." }),
        g("attendre", { duree: 1.6 }),
        g("cadre", { vers: [-60, 440, 20], large: 820, el: 5 }),
        g("retirer", { quoi: "rub0", vers: [40, -60, 160], duree: 0.8 }),
        g("cordon", { quoi: "mastic_c", avec: "pistolet", dit: "Mastic autour du cadre de porte, des deux côtés." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [-200, VT + 10, 20], large: 400, el: 14 }),
        g("changer", { quoi: "mastic_c2", part: 1, duree: 0.05 }),
        g("retirer", { quoi: "rub2", vers: [40, -60, 160], duree: 0.8 }),
        g("cordon", { quoi: "anneau0", avec: "pistolet", dit: "Mastic le long des plinthes et autour des tuyaux d'eau." }),
        g("cordon", { quoi: "anneau1", avec: "pistolet" }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [-420, 440, 20], large: 1200, el: 6 }),
        g("attendre", { duree: 1.4 })
      ] },
      { titre: "Couper et vérifier", gestes: [
        g("cadre", { vers: [SP + 40, 420, 60], large: 760 }),
        g("changer", { quoi: "fond_joint", alpha: 0, duree: 0.05 }),
        g("poser", { quoi: "essai", de: [120, -200, 260], duree: 1.6 }),
        g("cadre", { vers: ["source", 40, 12, 60], large: 460 }),
        g("controler", { avec: "vat", en: ["source", -9, 0, 42], duree: 3.6, voyant: "temoin1", dit: "Contrôle le VAT : son état, puis un essai sur une source sous tension dont tu es sûr." }),
        g("cadre", { vers: ["disj1", 27, 0, 80], large: 300 }),
        g("attendre", { duree: 1.6, dit: "Au tableau, coupe les circuits des deux pièces. La manette baissée ne prouve rien : seule la mesure le dira." }),
        g("montrer", { quoi: "disj1_bas", de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "disj1", alpha: 0, duree: 0.9 }),
        g("montrer", { quoi: "disj2_bas", de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "disj2", alpha: 0, duree: 0.9 }),
        g("attendre", { duree: 1.4 }),
        g("cadre", { vers: [OT - 780, 1330, 80], large: 600 }),
        g("changer", { quoi: "bloq1", pos: [-87, 228, 30], duree: 1.6, dit: "Bloque la manette avec un bloqueur et un cadenas dont tu gardes la clé, puis mets l'étiquette." }),
        g("changer", { quoi: "bloq2", pos: [-93, 228, 30], duree: 1.6 }),
        g("changer", { quoi: "cad1", pos: [-192, 178, 30], duree: 1.6 }),
        g("changer", { quoi: "cad2", pos: [-188, 178, 30], duree: 1.6 }),
        g("retirer", { quoi: "cle", vers: [260, -200, 320], duree: 1.8 }),
        g("changer", { quoi: ETI, pos: [-318, 108, 58], duree: 1.8 }),
        g("attendre", { duree: 1.6 }),
        g("cadre", { vers: [PA.plaque, 20, 12, 60], large: 380 }),
        g("controler", { avec: "vat", en: [PA.plaque, -9, 0, 42], duree: 3, garde: true, dit: "Dans les deux pièces, mesure entre tous les fils présents, deux à deux, et entre chacun et la terre." }),
        g("controler", { avec: "vat", en: [PA.plaque, 9, 0, 42], duree: 2.4, garde: true }),
        g("controler", { avec: "vat", en: [PA.plaque, 0, 11, 50], duree: 2.4 }),
        g("cadre", { vers: [PB.plaque, 20, 12, 60], large: 380 }),
        g("controler", { avec: "vat", en: [PB.plaque, -9, 0, 42], duree: 2.4, garde: true }),
        g("controler", { avec: "vat", en: [PB.plaque, 9, 0, 42], duree: 2.4, garde: true }),
        g("controler", { avec: "vat", en: [PB.plaque, 0, 11, 50], duree: 2.4 }),
        g("cadre", { vers: ["source", 40, 12, 60], large: 460 }),
        g("controler", { avec: "vat", en: ["source", -9, 0, 42], duree: 3.8, voyant: "temoin2", dit: "Recontrôle le VAT tout de suite. Une tension, une mesure impossible ou un doute : arrête-toi." }),
        g("attendre", { duree: 1.4 })
      ] },
      { titre: "Traiter les prises dos à dos", gestes: [
        g("cadre", { vers: [PA.u + 10, 300, 20], large: 300 }),
        g("changer", { quoi: "essai", alpha: 0, duree: 0.05 }),
        g("tenir", { avec: "tournevis_isole", en: [PA.plaque, 0, 0, 32], duree: 2, dit: "Retire les deux plaques, sans débrancher un fil." }),
        g("changer", { quoi: PA.plaque, pos: [0, 0, 60], duree: 0.8 }),
        g("changer", { quoi: PA.plaque, pos: [150, -190, 200], alpha: 0.01, duree: 1.4 }),
        g("cadre", { vers: [PA.u + 6, 300, 10], large: 210 }),
        g("attendre", { duree: 1 }),
        g("cordon", { quoi: PA.mastic, avec: "pistolet", dit: "Mets un cordon de mastic autour de chaque boîte. Jamais dedans : ni mastic, ni mousse." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [PB.u + 10, 300, 20], large: 300 }),
        g("tenir", { avec: "tournevis_isole", en: [PB.plaque, 0, 0, 32], duree: 1.6 }),
        g("changer", { quoi: PB.plaque, pos: [0, 0, 60], duree: 0.8 }),
        g("changer", { quoi: PB.plaque, pos: [150, -190, 200], alpha: 0.01, duree: 1.4 }),
        g("cadre", { vers: [PB.u + 6, 300, 10], large: 210 }),
        g("cordon", { quoi: PB.mastic, avec: "pistolet" }),
        g("attendre", { duree: 2.4, dit: "Laisse sécher, puis remets les plaques." }),
        g("changer", { quoi: PB.plaque, pos: [0, 0, 60], alpha: 1, duree: 1.2 }),
        g("changer", { quoi: PB.plaque, pos: [0, 0, 0], duree: 0.9 }),
        g("attendre", { duree: 0.6 }),
        g("cadre", { vers: [PA.u + 10, 300, 20], large: 300 }),
        g("changer", { quoi: PA.plaque, pos: [0, 0, 60], alpha: 1, duree: 1.2 }),
        g("changer", { quoi: PA.plaque, pos: [0, 0, 0], duree: 0.9 }),
        g("attendre", { duree: 0.8 })
      ] },
      { titre: "Refermer et remettre le courant", gestes: [
        g("cadre", { vers: [PA.plaque, 10, 0, 40], large: 360 }),
        g("attendre", { duree: 3.4, dit: "Remets tous les capots, façades et caches. Aucun conducteur ne doit rester accessible." }),
        g("cadre", { vers: [OT - 780, 1330, 80], large: 600 }),
        g("poser", { quoi: "cle", de: [260, -200, 320], duree: 1.6 }),
        g("changer", { quoi: ETI, pos: [0, 0, 0], duree: 1.8, dit: "Retire toi-même ton cadenas et ton étiquette, puis réenclenche." }),
        g("changer", { quoi: "cad2", pos: [0, 0, 0], duree: 1.4 }),
        g("changer", { quoi: "cad1", pos: [0, 0, 0], duree: 1.4 }),
        g("changer", { quoi: "bloq2", pos: [0, 0, 0], duree: 1.4 }),
        g("changer", { quoi: "bloq1", pos: [0, 0, 0], duree: 1.4 }),
        g("cadre", { vers: ["disj1", 27, 0, 80], large: 300 }),
        g("poser", { quoi: ["disj1", "disj2"], ensemble: true, de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "disj1", alpha: 1, duree: 0.5 }),
        g("changer", { quoi: "disj1_bas", alpha: 0, duree: 0.5 }),
        g("changer", { quoi: "disj2", alpha: 1, duree: 0.5 }),
        g("changer", { quoi: "disj2_bas", alpha: 0, duree: 0.5 }),
        g("attendre", { duree: 0.8 }),
        g("cadre", { vers: [PA.u + 110, 210, 80], large: 720, el: 10 }),
        g("poser", { quoi: PA.lampe, ensemble: true, de: [200, -260, 120], duree: 1.6, dit: "Branche une lampe sur chaque prise : elle s'allume." }),
        g("poser", { quoi: PA.fil, ensemble: true, de: [0, 0, 90], duree: 1.2 }),
        g("montrer", { quoi: PA.lum, ensemble: true, de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: PA.eteint, alpha: 0, duree: 0.05 }),
        g("attendre", { duree: 1.6 }),
        g("cadre", { vers: [PB.u + 110, 210, 80], large: 720, el: 10 }),
        g("poser", { quoi: PB.lampe, ensemble: true, de: [200, -260, 120], duree: 1.6 }),
        g("poser", { quoi: PB.fil, ensemble: true, de: [0, 0, 90], duree: 1.2 }),
        g("montrer", { quoi: PB.lum, ensemble: true, de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: PB.eteint, alpha: 0, duree: 0.05 }),
        g("attendre", { duree: 3, dit: "La protection saute, ça grésille, ça chauffe ou ça sent le chaud : coupe, laisse coupé, et ne réarme pas en boucle." }),
        g("changer", { quoi: PA.lampe.concat(PA.fil, PA.lum), alpha: 0, duree: 0.05 })
      ] },
      { titre: "Absorber dans la pièce", gestes: [
        g("cadre", { vers: [-600, 700, 60], large: 2300, el: 14 }),
        g("poser", { quoi: "tapis", de: [0, -300, 260], duree: 1.8, dit: "Pose un tapis et des rideaux épais." }),
        g("attendre", { duree: 0.8 }),
        g("cadre", { sur: "fd", vers: [UF, 1200, 60], large: 2300 }),
        g("montrer", { quoi: PLAT, ensemble: true, de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "tapis", alpha: 0, duree: 0.05 }),
        g("poser", { quoi: "rideau", de: [-500, 0, 160], duree: 1.8 }),
        g("attendre", { duree: 0.8 }),
        g("cadre", { vers: [1150, 950, 60], large: 2300, el: 8 }),
        g("poser", { quoi: BIB, ensemble: true, de: [0, 0, 600], duree: 2.2, dit: "Mets une bibliothèque pleine contre la cloison, fixée au mur." }),
        g("cadre", { vers: [UK, HK + 20, 60], large: 820, el: 16 }),
        g("poser", { quoi: EQU, ensemble: true, de: [0, 120, 160], duree: 1.2 }),
        g("visser", { quoi: VK, avec: "tournevis_cruciforme", duree: 1.6 }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [430, 950, 60], large: 2000, el: 8 }),
        porte(50, 1.6, BAS),
        porte(0, 2, { avec_bas: true, dit: "Refais le test de la radio, au même volume." }),
        g("attendre", { duree: 1.6 }),
        g("cadre", { vers: [UV, VV - 70, 30], large: 560, el: -4 }),
        g("poser", { quoi: "feuille", de: [160, -220, 260], jusqu: [0, 0, 40], duree: 1.8, dit: "Porte fermée, une feuille tient encore contre les bouches de VMC." }),
        g("changer", { quoi: "feuille", pos: [0, 0, 0], duree: 0.5 }),
        g("changer", { quoi: "feuille", penche: [-4, 0, 0], duree: 0.9 }),
        g("changer", { quoi: "feuille", penche: [0, 0, 0], duree: 0.9 }),
        g("attendre", { duree: 1.6 })
      ] }
    ]
  });
})();
