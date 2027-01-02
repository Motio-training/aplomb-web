// Film du tutoriel « Changer une poignée de porte » : une porte peinte calée ouverte (plaques, rosaces, serrure) et une porte en planches (loquet). Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, YC = -1100, HC = 1040, HK = HC - 70, HL = 1050;   // le nu de la cloison ; la hauteur du carré, du trou de clé, de la clenche
  var BLANC = "laque|#F1EEE6", VERT = "laque|#B4C6BC", TRACE = "laque|#CBD5CD", INOX = "inox|#C6C6C1", ACIER = "acier|#B4B8BB", NOIR = "mat|#1B1917", LAITON = "laiton|#C9A24A";
  var PLANCHE = "resineux|#B98C5C", POTEAU = "resineux|#8E6A45", VIEUX_FER = "metalpeint|#6A5142", FER = "metalpeint|#26262A";
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }

  // La cloison (cl) ; la porte peinte ouverte à 90° : sa face vue de droite (face), sa face vue de gauche (dos), son chant ;
  // le dessous des deux béquilles (la vis de blocage) ; la porte en planches ouverte : sa face extérieure et son chant.
  // Sur face et dos, u = 0 est l'axe du carré.
  var SUP = {
    cl: { o: [0, YC, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-20, 6] },
    face: { o: [-375, YC - 777, 0], u: [0, 1, 0], v: [0, 0, 1], main: [-0.34, -0.94], vue: [52, 6] },
    dos: { o: [-415, YC - 777, 0], u: [0, -1, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-52, 6] },
    chant: { o: [-395, YC - 830, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [24, 6] },
    sous_f: { o: [-352, YC - 777, HC - 11], u: [1, 0, 0], v: [0, -1, 0], main: [0.7, 0.7], vue: [50, -16] },
    sous_d: { o: [-438, YC - 777, HC - 11], u: [-1, 0, 0], v: [0, 1, 0], main: [0.7, -0.7], vue: [-50, -16] },
    face_l: { o: [1094, YC - 660, 0], u: [0, 1, 0], v: [0, 0, 1], main: [-0.34, -0.94], vue: [52, 6] },
    chant_l: { o: [1077, YC - 780, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [24, 6] }
  };
  // Le pivot d'un élément de la porte peinte : sa charnière, vue depuis lui.
  function charniere(sur, en) { var h = sur === "face" ? [777, -40] : sur === "dos" ? [-777, 0] : [-20, -830]; return [h[0] - en[0], 0, h[1] - (en[2] || 0)]; }
  var PORTE = [], PORTE_L = [];
  function p(n, e, libre) { E[n] = e; if (!libre) { e.pivot = charniere(e.sur, e.en); PORTE.push(n); } return n; }
  function l(n, e, libre) { e.sur = "cl"; E[n] = e; if (!libre) { e.pivot = [1060 - e.en[0], 0, -(e.en[2] || 0)]; PORTE_L.push(n); } return n; }

  // ------------------------------------------------------------ la cloison et les deux huisseries
  var MUR = "mur|#E6E1D4";
  E.cloison_g = { f: "boite", sur: "cl", en: [-1575, 1250, -72], l: 2250, h: 2500, ep: 72, mat: MUR };
  E.cloison_m = { f: "boite", sur: "cl", en: [715, 1250, -72], l: 530, h: 2500, ep: 72, mat: MUR };
  E.cloison_d = { f: "boite", sur: "cl", en: [2310, 1250, -72], l: 780, h: 2500, ep: 72, mat: MUR };
  E.cloison_h = { f: "boite", sur: "cl", en: [0, 2280, -72], l: 900, h: 440, ep: 72, mat: MUR };
  E.cloison_hl = { f: "boite", sur: "cl", en: [1450, 2280, -72], l: 940, h: 440, ep: 72, mat: MUR };
  E.montant_g = { f: "boite", sur: "cl", en: [-450, 1055, -72], l: 70, h: 2110, ep: 86, r: 3, mat: BLANC };
  E.montant_d = { f: "boite", sur: "cl", en: [450, 1055, -72], l: 70, h: 2110, ep: 86, r: 3, mat: BLANC };
  E.linteau = { f: "boite", sur: "cl", en: [0, 2076, -72], l: 830, h: 68, ep: 86, r: 3, mat: BLANC };
  E.poteau_g = { f: "boite", sur: "cl", en: [1019, 1030, -72], l: 80, h: 2060, ep: 74, r: 4, mat: POTEAU };
  E.poteau_d = { f: "boite", sur: "cl", en: [1882, 1030, -72], l: 80, h: 2060, ep: 74, r: 4, mat: POTEAU };
  E.traverse_l = { f: "boite", sur: "cl", en: [1450, 2022, -72], l: 782, h: 76, ep: 74, r: 4, mat: POTEAU };
  [280, 1020, 1760].forEach(function (v, i) { E["paumelle" + i] = { f: "boite", sur: "cl", en: [-417, v, 6], l: 15, h: 96, ep: 15, r: 7, mat: ACIER }; });

  // ------------------------------------------------------------ la porte peinte : son âme, son cadre, ses moulures
  p("ame", { f: "boite", sur: "face", en: [362, 1023, -35], l: 826, h: 2026, ep: 30, mat: VERT });
  [["mg", 722, 1023, 110, 2030], ["md", 2, 1023, 110, 2030], ["th", 362, 1983, 610, 110], ["tm", 362, 1010, 610, 170], ["tb", 362, 108, 610, 200]].forEach(function (q) { p(q[0], { f: "boite", sur: "face", en: [q[1], q[2], -40], l: q[3], h: q[4], ep: 40, mat: VERT }); });
  [["h", 1095, 1928], ["b", 208, 925]].forEach(function (q) {
    [["face", 1], ["dos", -1]].forEach(function (s) {
      var c = s[1] * 362, m = (q[1] + q[2]) / 2, h = q[2] - q[1], o = { f: "boite", sur: s[0], ep: 9, r: 4, mat: VERT };
      p("m_" + q[0] + s[0] + "t", Object.assign({}, o, { en: [c, q[2] - 9, -5], l: 610, h: 18 })); p("m_" + q[0] + s[0] + "b", Object.assign({}, o, { en: [c, q[1] + 9, -5], l: 610, h: 18 }));
      p("m_" + q[0] + s[0] + "g", Object.assign({}, o, { en: [c - 296, m, -5], l: 18, h: h - 34 })); p("m_" + q[0] + s[0] + "d", Object.assign({}, o, { en: [c + 296, m, -5], l: 18, h: h - 34 }));
    });
  });
  // Ce que cachent la plaque et la serrure : la trace, les perçages, la feuillure du chant
  ["face", "dos"].forEach(function (s) {
    var n = s[0];
    p("tr1" + n, { f: "boite", sur: s, en: [0, HC - 35, 0], l: 45, h: 182, ep: 0.2, mat: TRACE }); p("tr2" + n, { f: "disque", sur: s, en: [0, HC + 56, 0], d: 45, ep: 0.2, mat: TRACE }); p("tr3" + n, { f: "disque", sur: s, en: [0, HC - 126, 0], d: 45, ep: 0.2, mat: TRACE });
    p("tv1" + n, { f: "disque", sur: s, en: [0, HC + 63, 0.1], d: 6, ep: 0.2, mat: NOIR }); p("tv2" + n, { f: "disque", sur: s, en: [0, HC - 133, 0.1], d: 6, ep: 0.2, mat: NOIR });
    p("percage" + n, { f: "disque", sur: s, en: [0, HC, 0.1], d: 21, ep: 0.2, mat: NOIR }); p("fouillot" + n, { f: "disque", sur: s, en: [0, HC, 0.2], d: 16, ep: 0.2, mat: LAITON }); p("logement" + n, { f: "boite", sur: s, en: [0, HC, 0.3], l: 7.4, h: 7.4, ep: 0.2, mat: NOIR });
    p("cle_rond" + n, { f: "disque", sur: s, en: [0, HK, 0.2], d: 11, ep: 0.2, mat: NOIR }); p("cle_fente" + n, { f: "boite", sur: s, en: [0, HK - 9, 0.2], l: 5.5, h: 16, ep: 0.2, mat: NOIR });
  });
  p("feuillure", { f: "boite", sur: "chant", en: [0, HC - 37, 0], l: 22.4, h: 214, ep: 0.2, mat: "resineux|#D0AC7C" }); p("feuillure_h", { f: "disque", sur: "chant", en: [0, HC + 70, 0], d: 22.4, ep: 0.2, mat: "resineux|#D0AC7C" }); p("feuillure_b", { f: "disque", sur: "chant", en: [0, HC - 144, 0], d: 22.4, ep: 0.2, mat: "resineux|#D0AC7C" });
  p("mortaise", { f: "boite", sur: "chant", en: [0, HC - 37, 0.1], l: 17, h: 172, ep: 0.2, mat: NOIR });
  // La têtière et ses pênes, tels qu'on les voit dans la porte
  var TETIERE = [
    p("tet", { f: "boite", sur: "chant", en: [0, HC - 37, 0.2], l: 21, h: 214, ep: 2.4, mat: INOX }), p("tet_h", { f: "disque", sur: "chant", en: [0, HC + 70, 0.2], d: 21, ep: 2.4, mat: INOX }), p("tet_b", { f: "disque", sur: "chant", en: [0, HC - 144, 0.2], d: 21, ep: 2.4, mat: INOX }),
    p("dormant", { f: "boite", sur: "face", en: [-46, HC - 72, -25.5], l: 22, h: 26, ep: 11, mat: LAITON })
  ];
  p("pene", { f: "boite", sur: "face", en: [-53, HC, -25.5], l: 22, h: 20, ep: 11, r: 3, mat: LAITON }, true); E.pene.pivot = [0, -26, 0];   // il s'efface quand la béquille descend
  p("pene_p", { f: "boite", sur: "face", en: [-53, HC, -25.5], l: 22, h: 20, ep: 11, r: 3, mat: LAITON });
  var VIS_TET = [p("vt1", { f: "vis", sur: "chant", en: [0, HC + 66, 2.8], d: 5, long: 26, mat: ACIER }), p("vt2", { f: "vis", sur: "chant", en: [0, HC - 140, 2.8], d: 5, long: 26, mat: ACIER })];
  // La serrure entière (sa gâche, d'un seul tenant avec elle, reste cachée dans l'épaisseur de la porte)
  ["serrure_v", "serrure_n"].forEach(function (n) { E[n] = { f: "objet", b: "serrure_larder", sur: "chant", en: [0, HC, 0.8], tourne: [0, 90, 21], ancre: [0.5, 0.657, 0.933] }; });
  E.serrure_n.cache = true;

  // ------------------------------------------------------------ les poignées : plaques, rosaces, béquilles, carré, vis de blocage
  function plaque(pre, s) {
    var o = { sur: s, ep: 6.5, mat: INOX }, n = pre + s[0];
    return [
      p(n + "1", Object.assign({ f: "boite", en: [0, HC - 35, 0.4], l: 45, h: 182 }, o)), p(n + "2", Object.assign({ f: "disque", en: [0, HC + 56, 0.4], d: 45 }, o)), p(n + "3", Object.assign({ f: "disque", en: [0, HC - 126, 0.4], d: 45 }, o)),
      p(n + "4", { f: "tour", sur: s, en: [0, HC, 6.9], profil: [[15.5, 0], [15.5, 3.5], [14, 5], [9, 5]], mat: INOX }),
      p(n + "5", { f: "disque", sur: s, en: [0, HK, 6.9], d: 11, ep: 0.2, mat: NOIR }), p(n + "6", { f: "boite", sur: s, en: [0, HK - 9, 6.9], l: 5.5, h: 16, ep: 0.2, mat: NOIR })
    ];
  }
  function vis(pre, s, w) { return [p(pre + s[0] + "h", { f: "vis", sur: s, en: [0, HC + 63, w], d: 5.5, long: 30, mat: INOX }), p(pre + s[0] + "b", { f: "vis", sur: s, en: [0, HC - 133, w], d: 5.5, long: 30, mat: INOX })]; }
  function bequille(n, s) { return p(n, { f: "objet", b: "carre", k: 1, sur: s, en: [0, HC, 8], tourne: [90, 0, 12], ech: 0.8, ancre: [0.094, 0.5, 0], a: s === "dos" ? 180 : 0 }); }
  var P_F = plaque("pv", "face"), P_D = plaque("pv", "dos"), V_F = vis("vv", "face", 7), V_D = vis("vv", "dos", 7);
  var N_F = plaque("pn", "face"), N_D = plaque("pn", "dos"), W_F = vis("vn", "face", 7), W_D = vis("vn", "dos", 7);
  ["bv_f", "bn_f", "br_f", "bp_f"].forEach(function (n) { bequille(n, "face"); }); ["bv_d", "bn_d", "br_d", "bp_d"].forEach(function (n) { bequille(n, "dos"); });
  p("tige", { f: "boite", sur: "face", en: [0, HC, -76], l: 7, h: 7, ep: 112, mat: ACIER }, true); E.tige.pivot = [0, 0, 0];
  // La clé Allen, son petit bout dans la vis : on la voit tourner sous la béquille (l'outil cle_allen montre tout le jeu de clés)
  [["allen_f1", "sous_f", 180], ["allen_f2", "sous_f", 180], ["allen_d1", "sous_d", 170], ["allen_d2", "sous_d", 170]].forEach(function (q) { E[q[0]] = { f: "objet", b: "carre", k: 0, sur: q[1], en: [0, 0, -9], tourne: [90, 0, 153.4], ancre: [0.95, 0.5, 0], a: q[2], ech: 1.3 }; });
  function allen(n, sens, dit) { return [g("poser", { quoi: n, de: [0, 0, 80], duree: 1.2, dit: dit }), g("tourner", { quoi: n, angle: 80 * sens, duree: 1.8 }), g("retirer", { quoi: n, vers: [0, 0, 90], duree: 0.8 })]; }
  var ROND = [[25.5, 0], [25.5, 6], [24, 7.6], [11, 7.6]];
  function rosace(n, s, cle) {
    var r = [p(n, { f: "tour", sur: s, en: [0, cle ? HK : HC, 0.4], profil: cle ? [[25.5, 0], [25.5, 6], [24, 7.6], [0, 7.6]] : ROND, mat: INOX })];
    if (cle) r.push(p(n + "o", { f: "disque", sur: s, en: [0, HK + 2, 8], d: 10, ep: 0.2, mat: NOIR }), p(n + "u", { f: "boite", sur: s, en: [0, HK - 6, 8], l: 5, h: 15, ep: 0.2, mat: NOIR }));
    return r;
  }
  var R_F = rosace("ra_f", "face").concat(rosace("rac_f", "face", true)), R_D = rosace("ra_d", "dos").concat(rosace("rac_d", "dos", true));   // des rosaces déjà en place
  var C_F = rosace("rb_f", "face"), CC_F = rosace("rbc_f", "face", true), C_D = rosace("rb_d", "dos").concat(rosace("rbc_d", "dos", true));   // les neuves
  rosace("essai", "face");
  // Les platines des rosaces neuves, leurs trous tracés, percés, vissés
  var MARQUES = [], AVANT = [], VIS_R = [];
  [["pl_p", HC], ["pl_c", HK]].forEach(function (q, j) {
    p(q[0], { f: "tour", sur: "face", en: [0, q[1], 0.4], profil: [[24.5, 0], [24.5, 2.4], [10.5, 2.4], [10.5, 0]], mat: "acier|#8D9296" });
    [-17.5, 17.5].forEach(function (d, i) {
      p("mq" + j + i, { f: "trait", sur: "face", en: [0, q[1] + d, 3], pts: [[-3.5, q[1] + d, 0], [3.5, q[1] + d, 0], [0, q[1] + d, 0], [0, q[1] + d + 3.5, 0], [0, q[1] + d - 3.5, 0]], l: 1.2 }); MARQUES.push("mq" + j + i);
      if (!j) p("at" + j + i, { f: "trou", sur: "face", en: [0, q[1] + d, 2.9], d: 3.4 }), AVANT.push("at" + j + i);
      p("vr" + j + i, { f: "vis", sur: "face", en: [0, q[1] + d, 2.9], d: 4, long: 18, mat: LAITON }); VIS_R.push("vr" + j + i);
    });
  });

  // ------------------------------------------------------------ les cotes que l'on lit : un trait entre deux points
  function cote(n, sur, a, b, w) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), x = -dy / L * 5, y = dx / L * 5;
    function q(c, s) { return [c[0] + s * x, c[1] + s * y, w]; }
    E[n] = { f: "tube", sur: sur, en: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], pts: [q(a, 1), q(a, -1), q(a, 0), q(b, 0), q(b, 1), q(b, -1)], d: 2, mat: "mat|#E4572E" };
  }
  cote("c_carre", "face", [-3.5, HC + 10], [3.5, HC + 10], 36); E.c_carre.d = 1.2;
  cote("c_porte", "chant", [-20, HC + 160], [20, HC + 160], 3);
  cote("c_vis", "face", [0, HC - 133], [0, HC + 63], 14); cote("c_entraxe", "face", [0, HK], [0, HC], 22);
  cote("c_haut", "face", [27, HC - 148.5], [27, HC + 78.5], 9); cote("c_large", "face", [-22.5, HC - 156], [22.5, HC - 156], 9);
  cote("c_entraxe2", "face", [0, HK], [0, HC], 3); cote("c_axe", "face", [-53, HC], [0, HC], 3);
  cote("c_tetiere", "chant", [15, HC - 154.5], [15, HC + 80.5], 3);

  // ------------------------------------------------------------ la porte en planches et son loquet
  for (var i = 0; i < 6; i++) l("pl" + i, { f: "boite", en: [1060 + 65 + 130 * i, 1000, -34], l: 127.5, h: 1960, ep: 34, mat: PLANCHE });
  [330, 1660].forEach(function (v, k) { l("barre" + k, { f: "boite", en: [1450, v, 0], l: 720, h: 110, ep: 20, r: 1.5, mat: PLANCHE }); l("penture" + k, { f: "boite", en: [1310, v, 20], l: 500, h: 42, ep: 4, r: 1.5, mat: FER }); l("bout" + k, { f: "disque", en: [1560, v, 20], d: 60, ep: 4, mat: FER }); l("gond" + k, { f: "tube", en: [1056, v, 0], pts: [[1056, v - 32, 16], [1056, v + 32, 16]], d: 20, mat: FER }); });
  l("fond_l", { f: "boite", en: [1450, 1000, -30], l: 776, h: 1956, ep: 24, mat: "resineux|#5A4028" });
  l("passage", { f: "boite", en: [1720, HL - 12, -34.3], l: 19, h: 30, ep: 34.6, mat: NOIR });
  function clenche(n, mat, libre) { l(n, { f: "boite", en: [1756, HL, 6], l: 232, h: 20, ep: 5, r: 2, mat: mat }, libre); if (libre) E[n].pivot = [-106, 0, 0]; return n; }
  function cramponnet(pre, mat) {
    return [l(pre + "1", { f: "boite", en: [1800, HL - 16, 0], l: 20, h: 5, ep: 16, mat: mat }), l(pre + "2", { f: "boite", en: [1800, HL + 38, 0], l: 20, h: 5, ep: 16, mat: mat }), l(pre + "3", { f: "boite", en: [1800, HL + 11, 13], l: 20, h: 59, ep: 4, r: 1.5, mat: mat }),
      l(pre + "4", { f: "boite", en: [1800, HL - 30, 0], l: 20, h: 28, ep: 3, r: 1.2, mat: mat }), l(pre + "5", { f: "boite", en: [1800, HL + 52, 0], l: 20, h: 28, ep: 3, r: 1.2, mat: mat })];
  }
  function mentonnet(pre, mat) {
    function m(n, e) { e.f = "boite"; e.sur = "cl"; e.mat = mat; e.r = 1.5; E[n] = e; return n; }
    return [m(pre + "1", { en: [1864, HL - 25, 2], l: 26, h: 100, ep: 3 }), m(pre + "2", { en: [1864, HL - 14, 3], l: 26, h: 7, ep: 21 }), m(pre + "3", { en: [1864, HL - 5, 19], l: 26, h: 25, ep: 5 })];
  }
  function exterieur(pre, mat) {
    return [l(pre + "1", { f: "boite", en: [1720, HL - 8, -39], l: 46, h: 104, ep: 5, r: 2, mat: mat }), l(pre + "2", { f: "boite", en: [1720, HL - 218, -39], l: 40, h: 62, ep: 5, r: 2, mat: mat }),
      l(pre + "3", { f: "tube", en: [1720, HL - 120, 0], pts: [[1720, HL - 44, -39], [1720, HL - 48, -64], [1720, HL - 74, -80], [1720, HL - 166, -80], [1720, HL - 194, -64], [1720, HL - 202, -39]], d: 17, mat: mat }),
      l(pre + "4", { f: "boite", en: [1720, HL - 13.5, -80], l: 30, h: 7, ep: 42, r: 3, mat: mat }), l(pre + "5", { f: "boite", en: [1720, HL - 14, -34], l: 14, h: 5, ep: 50, r: 1, mat: mat })];
  }
  clenche("cla", VIEUX_FER, true); clenche("cla_p", VIEUX_FER); clenche("cln", FER, true); clenche("cln_p", FER);
  var CR_A = cramponnet("cra", VIEUX_FER), CR_N = cramponnet("crn", FER), ME_A = mentonnet("mea", VIEUX_FER), ME_N = mentonnet("men", FER), EX_A = exterieur("exa", VIEUX_FER), EX_N = exterieur("exn", FER);
  ["a", "n"].forEach(function (k) {
    var m = k === "a" ? "acier|#8A7768" : "acier|#55575C";
    l("pivot_" + k, { f: "vis", en: [1650, HL, 11.4], d: 8, long: 30, mat: m });
    l("vc1" + k, { f: "vis", en: [1800, HL - 35, 3.4], d: 4.5, long: 22, mat: m }); l("vc2" + k, { f: "vis", en: [1800, HL + 57, 3.4], d: 4.5, long: 22, mat: m });
    E["vm1" + k] = { f: "vis", sur: "cl", en: [1864, HL - 38, 5.4], d: 4.5, long: 24, mat: m }; E["vm2" + k] = { f: "vis", sur: "cl", en: [1864, HL - 62, 5.4], d: 4.5, long: 24, mat: m };
    E["ve1" + k] = { f: "vis", sur: "face_l", en: [0, HL + 32, 5.4], d: 4.5, long: 24, mat: m }; E["ve2" + k] = { f: "vis", sur: "face_l", en: [0, HL - 238, 5.4], d: 4.5, long: 24, mat: m };
  });
  l("trait_cl", { f: "trait", en: [1756, HL, 0.6], pts: [[1640, HL - 11, 0], [1838, HL - 11, 0]], l: 1.6 });
  l("avant_cl", { f: "trou", en: [1650, HL, 0.6], d: 4 });
  E.trait_me = { f: "trait", sur: "cl", en: [1864, HL, 2.6], pts: [[1846, HL - 10, 0], [1890, HL - 10, 0]], l: 1.6 };
  cote("c_clenche", "cl", [1650, HL + 16], [1872, HL + 16], 13); cote("c_porte_l", "chant_l", [-17, HL + 150], [17, HL + 150], 3);

  // ------------------------------------------------------------ au sol : la cale, ce que l'on compare, le pot des vis
  E.cale = { f: "objet", b: "cales_bois", k: 0, sur: "sol", en: [-395, YC - 830 + 1000 - 22, 0], tourne: [0, 0, -90] };
  E.carton = { f: "boite", sur: "sol", en: [90, -720, 0], l: 800, h: 420, ep: 3, a: 4, mat: "mat|#C9A878" };
  E.cas1 = { f: "objet", b: "poignees", k: 4, sur: "sol", en: [-170, -720, 3], tourne: [-90, 0, 9] };
  E.cas2 = { f: "objet", b: "poignee_rosaces", sur: "sol", en: [90, -640, 3] };
  E.cas3 = { f: "objet", b: "bouton_porte", sur: "sol", en: [80, -830, 3] };
  E.cas4 = { f: "objet", b: "loquet_pouce", sur: "sol", en: [340, -720, 3] };
  E.pot = { f: "objet", b: "bassine", sur: "sol", en: [610, -760, 0], ech: 0.4 };
  E.vis_pot = { f: "objet", b: "vis_bois", sur: "sol", en: [610, -760, 14], ech: 0.9 };
  // La clé : son anneau, sa tige, son panneton
  var anneau = []; for (var a = 0; a <= 12; a++) anneau.push([0, HK + 13 * Math.sin(a * Math.PI / 6), 60 - 13 * Math.cos(a * Math.PI / 6)]);
  p("cle", { f: "tube", sur: "face", en: [0, HK + 1, 0], pts: [[0, HK, -14], [0, HK, 47]].concat(anneau), d: 4.6, mat: "acier|#A08A55" }, true);

  var OUVERT_L = [0, -90, 0], FACE_P = ["bv_f", "tige"];
  function appuyer(b, dit) { return [g("changer", { quoi: b, penche: [0, 0, b.indexOf("_d") > 0 ? 30 : -30], duree: 0.9, dit: dit }), g("changer", { quoi: b, penche: [0, 0, 0], duree: 0.7 })]; }
  function plus(l, x) { return l.concat(x); }

  var etapes = [
    { titre: "Caler la porte et reconnaître ton cas", gestes: [
      g("cadre", { sur: "chant", vers: [60, 230, 0], large: 900, az: 30, el: 16 }),
      g("poser", { quoi: "cale", de: [0, -200, 60], duree: 2, dit: "Cale la porte ouverte, une cale sous le bas de la porte." }),
      g("cadre", { sur: "sol", vers: [90, -730, 0], large: 1050, az: 10, el: 48 }),
      g("poser", { quoi: ["carton"], de: [0, -300, 100], duree: 0.8 }),
      g("poser", { quoi: ["cas1", "cas2", "cas3", "cas4"], de: [0, -60, 160], duree: 0.9, dit: "Compare ta porte au dessin du haut et choisis ton cas." }),
      g("cadre", { sur: "face", vers: [40, HC - 30, 0], large: 520 }),
      g("dit", { dit: "Photographie les deux faces et le chant de la porte.", duree: 1.2 }),
      g("cadre", { sur: "chant", vers: [0, HC - 40, 0], large: 420, az: 4 }),
      g("dit", { duree: 1 }),
      g("cadre", { sur: "dos", vers: [-40, HC - 30, 0], large: 520 }),
      g("dit", { duree: 1.4 })
    ] },
    { titre: "Mesurer le carré et la porte", gestes: [
      g("cadre", { sur: "face", vers: [10, HC - 22, 30], large: 270, az: 44, el: -12 }),
      allen("allen_f1", 1, "Desserre la vis de blocage sous une poignée, tire la poignée."),
      g("retirer", { quoi: "bv_f", vers: [0, -40, 170], duree: 1.8 }),
      g("cadre", { sur: "face", vers: [0, HC, 20], large: 200, az: 40, el: 12 }),
      g("controler", { avec: "metre", sur: "face", en: [184, HC + 24, 22], angle: 0, voyant: "c_carre", duree: 2.6, dit: "Mesure le côté du carré." }),
      g("cadre", { sur: "chant", vers: [30, HC + 150, 0], large: 330, az: 16, el: 8 }),
      g("controler", { avec: "metre", sur: "chant", en: [168, HC + 142, 1], angle: 0, voyant: "c_porte", duree: 2.6, dit: "Mesure l'épaisseur de la porte sur le chant." }),
      g("cadre", { sur: "face", vers: [20, HC - 20, 30], large: 420 }),
      g("poser", { quoi: "bv_f", de: [0, 0, 150], duree: 1.6, dit: "Remets la poignée en attendant les pièces neuves." })
    ] },
    { titre: "Mesurer les plaques", gestes: [
      g("cadre", { sur: "face", vers: [0, HC - 30, 0], large: 440, az: 56 }),
      g("controler", { avec: "metre", sur: "face", en: [-37, HC + 55, 1], angle: 90, voyant: "c_vis", duree: 2.6, dit: "Mesure l'entraxe des vis de fixation, de centre à centre." }),
      g("cadre", { sur: "face", vers: [0, HC - 40, 0], large: 300, az: 58 }),
      g("controler", { avec: "metre", sur: "face", en: [-37, HK + 188, 1], angle: 90, voyant: "c_entraxe", duree: 2.6, dit: "Mesure du centre du carré au centre du trou de clé." }),
      g("cadre", { sur: "face", vers: [0, HK - 4, 6], large: 130, az: 62, el: 2 }),
      g("dit", { dit: "Note la forme du trou.", duree: 1.6 }),
      g("cadre", { sur: "face", vers: [10, HC - 50, 0], large: 420, az: 56 }),
      g("controler", { avec: "metre", sur: "face", en: [-37, HC + 39, 1], angle: 90, voyant: "c_haut", duree: 2.2, dit: "Mesure la hauteur et la largeur de l'ancienne plaque." }),
      g("controler", { avec: "metre", sur: "face", en: [165, HC - 172, 1], angle: 0, voyant: "c_large", duree: 2.2 })
    ] },
    { titre: "Mesurer pour des rosaces", gestes: [
      g("cadre", { sur: "face", vers: [0, HC - 30, 0], large: 400, az: 56 }),
      g("changer", { quoi: P_F.concat(V_F, ["bv_f", "tige"]), pos: [0, 0, 150], duree: 1.4 }),
      g("retirer", { quoi: P_F.concat(V_F, ["bv_f", "tige"]), vers: [0, 0, 0], duree: 0.02 }),
      g("controler", { avec: "metre", sur: "face", en: [-37, HK + 188, 1], angle: 90, voyant: "c_entraxe2", duree: 2.8, dit: "Mesure du centre du carré au centre du trou de clé." }),
      g("cadre", { sur: "face", vers: [0, HK - 2, 0], large: 140, az: 62, el: 2 }),
      g("dit", { dit: "Note la forme du trou de clé.", duree: 1.6 }),
      g("cadre", { sur: "face", vers: [0, HC - 35, 0], large: 340, az: 60 }),
      g("poser", { quoi: "essai", de: [0, 0, 110], duree: 1.6, dit: "Si une plaque était là, regarde la trace qu'elle laisse." }),
      g("attendre", { duree: 1.6 }),
      g("retirer", { quoi: "essai", vers: [0, 0, 130], duree: 1 })
    ] },
    { titre: "Mesurer la serrure", gestes: [
      g("cadre", { sur: "face", vers: [0, HC - 20, 0], large: 280, az: 50 }),
      g("controler", { avec: "metre", sur: "face", en: [135, HC + 24, 1], angle: 0, voyant: "c_axe", duree: 2.8, dit: "Mesure l'axe : du chant de la porte au centre du carré." }),
      g("controler", { avec: "metre", sur: "face", en: [24, HK + 188, 1], angle: 90, voyant: "c_entraxe2", duree: 2.8, dit: "Mesure l'entraxe : du centre du carré au centre du trou de clé." }),
      g("cadre", { sur: "chant", vers: [0, HC - 36, 0], large: 360, az: 14 }),
      g("controler", { avec: "metre", sur: "chant", en: [-28, HC + 34, 1], angle: 90, voyant: "c_tetiere", duree: 2.6, dit: "Mesure la têtière, et regarde si ses bouts sont ronds ou carrés." }),
      g("cadre", { sur: "chant", vers: [0, HC - 20, 0], large: 200, az: 40, el: 10 }),
      g("dit", { dit: "Note la fonction de la serrure et le côté où la porte s'ouvre.", duree: 2 })
    ] },
    { titre: "Reconnaître et mesurer le loquet", gestes: [
      g("cadre", { sur: "cl", vers: [1690, HL, 0], large: 300, az: -14 }),
      g("dit", { dit: "Repère le pivot, la clenche, le mentonnet et le cramponnet.", duree: 1 }),
      g("cadre", { sur: "cl", vers: [1820, HL, 0], large: 300, az: -14 }),
      g("changer", { quoi: "cla", penche: [0, 0, 8], duree: 1 }),
      g("changer", { quoi: "cla", penche: [0, 0, 0], duree: 0.8 }),
      g("cadre", { sur: "cl", vers: [1770, HL, 0], large: 420, az: -10 }),
      g("controler", { avec: "metre", sur: "cl", en: [1838, HL + 34, 1], angle: 0, voyant: "c_clenche", duree: 2.8, dit: "Mesure la longueur de la clenche, du pivot au bout." }),
      g("montrer", { quoi: "cla_p", de: [0, 0, 0], duree: 0.02 }), g("retirer", { quoi: "cla", vers: [0, 0, 0], duree: 0.02 }),
      g("cadre", { sur: "chant_l", vers: [20, HL + 90, 0], large: 420, az: 34 }),
      g("changer", { quoi: PORTE_L, penche: OUVERT_L, duree: 2 }),
      g("controler", { avec: "metre", sur: "chant_l", en: [171, HL + 132, 1], angle: 0, voyant: "c_porte_l", duree: 2.4, dit: "Mesure l'épaisseur de la porte." }),
      g("cadre", { sur: "face_l", vers: [0, HL - 60, 0], large: 420, az: 48, el: 14 }),
      g("dit", { dit: "Regarde si le passage du poucier, à travers la porte, est en bon état.", duree: 1.8 })
    ] },
    { titre: "Déposer l'ancienne poignée", gestes: [
      g("poser", { quoi: P_F.concat(V_F, ["bv_f", "tige"]), ensemble: true, de: [0, 0, 0], duree: 0.02 }),
      g("cadre", { sur: "face", vers: [10, HC - 22, 30], large: 270, az: 44, el: -12 }),
      allen("allen_f2", 1, "Desserre les vis de blocage sous les poignées."),
      g("cadre", { sur: "face", vers: [0, HC - 30, 20], large: 420 }),
      g("devisser", { quoi: V_F, avec: "tournevis_cruciforme", dit: "Retire les vis des plaques, ou déclipse le cache des rosaces." }),
      g("attendre", { duree: 0.2 }),
      g("changer", { quoi: P_F.concat(["bv_f"]), pos: [0, -30, 190], duree: 1.8, dit: "Tire les deux poignées et sors le carré." }),
      g("retirer", { quoi: P_F.concat(["bv_f"]), vers: [0, 0, 0], duree: 0.02 }),
      g("retirer", { quoi: "tige", vers: [0, 0, 170], duree: 1.4 }),
      g("retirer", { quoi: P_D.concat(V_D, ["bv_d"]), vers: [0, 0, 0], duree: 0.02 }),
      g("cadre", { sur: "sol", vers: [560, -750, 30], large: 520, az: 10, el: 42 }),
      g("poser", { quoi: "vis_pot", de: [0, -40, 170], duree: 1.4, dit: "Range les vis dans un pot." })
    ] },
    { titre: "Changer la serrure", gestes: [
      g("cadre", { sur: "chant", vers: [20, HC - 36, 0], large: 400, az: 30 }),
      g("devisser", { quoi: VIS_TET, avec: "tournevis_cruciforme", dit: "Retire les vis de la têtière." }),
      g("attendre", { duree: 0.2 }),
      g("montrer", { quoi: "serrure_v", de: [0, 0, 0], duree: 0.02 }),
      g("retirer", { quoi: TETIERE.concat(["pene"]), vers: [0, 0, 0], duree: 0.02 }),
      g("changer", { quoi: "serrure_v", pos: [0, 0, 100], duree: 2.8, dit: "Sors la serrure en tirant par la têtière." }),
      g("cadre", { sur: "chant", vers: [10, HC - 30, 90], large: 270, az: 44, el: 10 }),
      g("dit", { dit: "Vérifie le sens du biseau du pêne ; retourne-le si la notice le prévoit.", duree: 1.8 }),
      g("changer", { quoi: "serrure_v", alpha: 0, duree: 0.7 }),
      g("cadre", { sur: "chant", vers: [20, HC - 36, 20], large: 400, az: 34 }),
      g("poser", { quoi: "serrure_n", de: [0, 0, 100], duree: 3, dit: "Glisse la serrure neuve, têtière bien à plat dans sa feuillure, et visse." }),
      g("poser", { quoi: TETIERE.concat(["pene"]), ensemble: true, de: [0, 0, 0], duree: 0.02 }), g("retirer", { quoi: "serrure_n", vers: [0, 0, 0], duree: 0.02 }),
      g("visser", { quoi: VIS_TET, avec: "tournevis_cruciforme" }),
      g("attendre", { duree: 0.2 }),
      g("cadre", { sur: "face", vers: [-30, HC, 0], large: 230, az: 40, el: 8 }),
      g("poser", { quoi: "tige", de: [0, 0, 120], duree: 1.4, dit: "Mets le carré : le pêne doit rentrer quand tu le tournes." }),
      g("changer", { quoi: ["tige", "pene"], penche: [0, 0, -34], duree: 1.2 }),
      g("changer", { quoi: ["tige", "pene"], penche: [0, 0, 0], duree: 1 })
    ] },
    { titre: "Remplacer le loquet", gestes: [
      g("changer", { quoi: PORTE_L, penche: [0, 0, 0], duree: 0.05 }),
      g("cadre", { sur: "cl", vers: [1740, HL, 10], large: 420, az: -20 }),
      g("devisser", { quoi: ["vc1a", "vc2a", "pivot_a"], avec: "tournevis_cruciforme", dit: "Dévisse le cramponnet, puis la clenche et son pivot." }),
      g("attendre", { duree: 0.2 }),
      g("changer", { quoi: CR_A, depl: [0, 0, 110], duree: 0.9 }), g("retirer", { quoi: CR_A, vers: [0, 0, 0], duree: 0.02 }),
      g("retirer", { quoi: "cla_p", vers: [0, -40, 160], duree: 1.2 }),
      g("changer", { quoi: PORTE_L, penche: OUVERT_L, duree: 1.6 }),
      g("cadre", { sur: "face_l", vers: [10, HL - 90, 20], large: 460, az: 50, el: 8 }),
      g("retirer", { quoi: ME_A.concat(["vm1a", "vm2a"]), vers: [0, 0, 0], duree: 0.02 }),
      g("changer", { quoi: EX_A, depl: [0, 0, -130], duree: 1.8, dit: "Retire le poucier et la poignée de tirage." }),
      g("retirer", { quoi: EX_A, vers: [0, 0, 0], duree: 0.02 }),
      g("poser", { quoi: EX_N, ensemble: true, de: [0, 0, -140], duree: 2, dit: "Passe le poucier neuf dans le passage existant, visse la poignée de tirage." }),
      g("visser", { quoi: "ve1n", avec: "tournevis_cruciforme" }), g("poser", { quoi: "ve2n", de: [0, 0, 0], duree: 0.02 }),
      g("attendre", { duree: 0.2 }),
      g("retirer", { quoi: ["ve1n", "ve2n"], vers: [0, 0, 0], duree: 0.02 }),
      g("changer", { quoi: PORTE_L, penche: [0, 0, 0], duree: 1.6 }),
      g("cadre", { sur: "cl", vers: [1740, HL, 10], large: 400, az: -20 }),
      g("tracer", { quoi: "trait_cl", dit: "Présente la clenche, trace sa position bien horizontale, fais des avant-trous Ø 2 mm et visse le pivot." }),
      g("percer", { quoi: "avant_cl", avec: "perceuse", prof: 20, duree: 1.8 }),
      g("attendre", { duree: 0.2 }),
      g("poser", { quoi: "cln", de: [0, 0, 120], duree: 1.4 }),
      g("visser", { quoi: "pivot_n", avec: "tournevis_cruciforme" })
    ] },
    { titre: "Régler le mentonnet", gestes: [
      g("cadre", { sur: "cl", vers: [1830, HL, 10], large: 340, az: -18 }),
      g("tracer", { quoi: "trait_me", duree: 2, dit: "Ferme la porte et trace sur le cadre la hauteur de la clenche." }),
      g("attendre", { duree: 0.2 }),
      g("changer", { quoi: "cln", penche: [0, 0, 9], duree: 0.8 }),
      g("poser", { quoi: ME_N, ensemble: true, de: [0, 0, 110], duree: 1.6 }),
      g("visser", { quoi: "vm1n", avec: "tournevis_cruciforme", dit: "Fixe le mentonnet avec une seule vis." }),
      g("attendre", { duree: 0.2 }),
      g("changer", { quoi: "cln", penche: [0, 0, 0], duree: 0.8, dit: "Essaie plusieurs fois ; ajuste, puis mets les autres vis." }),
      g("changer", { quoi: "cln", penche: [0, 0, 9], duree: 0.8 }), g("changer", { quoi: "cln", penche: [0, 0, 0], duree: 0.8 }),
      g("visser", { quoi: "vm2n", avec: "tournevis_cruciforme" }),
      g("attendre", { duree: 0.2 }),
      g("poser", { quoi: CR_N, ensemble: true, de: [0, 0, 110], duree: 1.6, dit: "Pose le cramponnet au-dessus de la clenche." }),
      g("visser", { quoi: ["vc1n", "vc2n"], avec: "tournevis_cruciforme" })
    ] },
    { titre: "Poser la poignée ou le bouton", gestes: [
      g("poser", { quoi: R_F.concat(R_D), ensemble: true, de: [0, 0, 0], duree: 0.02 }), g("retirer", { quoi: "tige", vers: [0, 0, 0], duree: 0.02 }),
      g("cadre", { sur: "face", vers: [20, HC - 20, 20], large: 380, az: 48 }),
      g("poser", { quoi: "tige", de: [0, 0, 160], duree: 1.8, dit: "Engage le carré dans la serrure." }),
      g("poser", { quoi: "br_f", de: [0, 0, 160], duree: 1.8, dit: "Enfonce une poignée de chaque côté." }),
      g("cadre", { sur: "dos", vers: [-20, HC - 20, 20], large: 380, az: -48 }),
      g("poser", { quoi: "br_d", de: [0, 0, 160], duree: 1.8 }),
      g("cadre", { sur: "dos", vers: [-10, HC - 26, 30], large: 270, az: -44, el: -12 }),
      allen("allen_d1", -1, "Serre la vis de blocage sur un plat du carré.")
    ] },
    { titre: "Poser les plaques et les poignées", gestes: [
      g("cadre", { sur: "face", vers: [10, HC - 30, 20], large: 430, az: 50 }),
      g("changer", { quoi: R_F.concat(["br_f", "tige"]), pos: [0, 0, 170], duree: 1.2 }), g("retirer", { quoi: R_F.concat(R_D, ["br_f", "br_d", "tige"]), vers: [0, 0, 0], duree: 0.02 }),
      g("poser", { quoi: "tige", de: [0, 0, 170], duree: 1.4, dit: "Engage le carré dans la serrure." }),
      g("poser", { quoi: N_F.concat(["bn_f"]), ensemble: true, de: [0, 0, 170], duree: 1.8, dit: "Présente les deux plaques, verticales, à plat contre la porte." }),
      g("visser", { quoi: W_F[0], avec: "tournevis_cruciforme", dit: "Visse alternativement, en abaissant la poignée entre chaque vis." }),
      g("attendre", { duree: 0.2 }),
      g("tourner", { quoi: "bn_f", angle: -30, duree: 0.8 }), g("tourner", { quoi: "bn_f", angle: 30, duree: 0.7 }),
      g("visser", { quoi: W_F[1], avec: "tournevis_cruciforme" }),
      g("attendre", { duree: 0.2 }),
      g("cadre", { sur: "face", vers: [10, HC - 26, 30], large: 270, az: 44, el: -12 }),
      allen("allen_f1", -1, "Serre les vis de blocage des poignées.")
    ] },
    { titre: "Remonter les poignées", gestes: [
      g("cadre", { sur: "dos", vers: [-10, HC - 30, 20], large: 430, az: -50 }),
      g("poser", { quoi: N_D.concat(["bn_d"]), ensemble: true, de: [0, 0, 170], duree: 2, dit: "Remets le carré et les poignées." }),
      g("visser", { quoi: W_D[0], avec: "tournevis_cruciforme", dit: "Visse alternativement, poignée abaissée entre chaque vis." }),
      g("attendre", { duree: 0.2 }),
      g("tourner", { quoi: "bn_d", angle: 30, duree: 0.8 }), g("tourner", { quoi: "bn_d", angle: -30, duree: 0.7 }),
      g("visser", { quoi: W_D[1], avec: "tournevis_cruciforme" }),
      g("attendre", { duree: 0.2 }),
      g("cadre", { sur: "dos", vers: [-10, HC - 26, 30], large: 270, az: -44, el: -12 }),
      allen("allen_d2", -1, "Serre les vis de blocage.")
    ] },
    { titre: "Poser les rosaces", gestes: [
      g("cadre", { sur: "face", vers: [0, HC - 20, 10], large: 330, az: 54 }),
      g("retirer", { quoi: W_F.concat(W_D, N_D, ["bn_d"]), vers: [0, 0, 0], duree: 0.02 }),
      g("changer", { quoi: N_F.concat(["bn_f"]), pos: [0, 0, 170], duree: 1 }), g("retirer", { quoi: N_F.concat(["bn_f"]), vers: [0, 0, 0], duree: 0.02 }),
      g("poser", { quoi: "pl_p", de: [0, 0, 130], duree: 1.6, dit: "Engage le carré, enfile la rosace de poignée, centre-la." }),
      g("cadre", { sur: "face", vers: [0, HC - 10, 5], large: 210, az: 58 }),
      g("tracer", { quoi: MARQUES[0], duree: 1.2, dit: "Trace ses trous, perce les avant-trous, visse." }), g("tracer", { quoi: MARQUES[1], duree: 1.2 }),
      g("percer", { quoi: AVANT, avec: "perceuse", prof: 16, duree: 1.4 }),
      g("visser", { quoi: VIS_R.slice(0, 2), avec: "tournevis_cruciforme" }),
      g("attendre", { duree: 0.2 }),
      g("cadre", { sur: "face", vers: [0, HC - 40, 10], large: 300, az: 54 }),
      g("poser", { quoi: "pl_c", de: [0, 0, 130], duree: 1.4, dit: "Centre la rosace de clé sur le trou de la serrure, trace, perce, visse." }),
      g("poser", { quoi: MARQUES.slice(2), ensemble: true, duree: 0.4 }), g("poser", { quoi: VIS_R.slice(2), ensemble: true, de: [0, 0, 60], duree: 1.2 }),
      g("poser", { quoi: C_F.concat(CC_F), ensemble: true, de: [0, 0, 110], duree: 1.6, dit: "Clipse ou visse les caches, puis les poignées et leurs vis de blocage." }),
      g("poser", { quoi: "bp_f", de: [0, 0, 150], duree: 1.6 }),
      g("poser", { quoi: C_D.concat(["bp_d"]), ensemble: true, de: [0, 0, 0], duree: 0.02 }),
      g("cadre", { sur: "face", vers: [10, HC - 26, 30], large: 270, az: 44, el: -12 }),
      allen("allen_f2", -1)
    ] },
    { titre: "Tester avant de fermer", gestes: [
      g("cadre", { sur: "face", vers: [-20, HC - 20, 20], large: 380, az: 36, el: 8 }),
      g("changer", { quoi: ["br_f"], pos: [0, 0, 0], duree: 0.02 })
    ] }
  ];
  // La dernière étape : la béquille et le pêne ensemble, la clé et son pêne, puis la porte que l'on ferme et que l'on ouvre.
  E.be_f = Object.assign({}, E.bp_f, { pivot: [0, 0, 0] }); E.be_d = Object.assign({}, E.bp_d, { pivot: [0, 0, 0] });
  var RIGIDE = PORTE.filter(function (n) { return ["bv_f", "bv_d", "bn_f", "bn_d", "br_f", "br_d", "serrure_v", "essai"].indexOf(n) < 0 && P_F.concat(P_D, V_F, V_D, N_F, N_D, W_F, W_D, R_F, R_D, MARQUES).indexOf(n) < 0; });
  function essai(dit) { return [g("changer", { quoi: ["be_f", "pene"], penche: [0, 0, -32], duree: 0.8, dit: dit }), g("changer", { quoi: ["be_f", "pene"], penche: [0, 0, 0], duree: 0.7 })]; }
  etapes[14].gestes = [
    g("cadre", { sur: "face", vers: [-20, HC - 20, 20], large: 380, az: 36, el: 8 }),
    g("montrer", { quoi: ["be_f", "be_d"], ensemble: true, de: [0, 0, 0], duree: 0.02 }), g("retirer", { quoi: ["bp_f", "bp_d"], vers: [0, 0, 0], duree: 0.02 })
  ].concat(essai("Porte ouverte, actionne dix fois de chaque côté."), essai(), essai(), [
    g("cadre", { sur: "dos", vers: [-10, HC - 20, 20], large: 380, az: -46 }),
    g("changer", { quoi: "be_d", penche: [0, 0, 32], duree: 0.8 }), g("changer", { quoi: "be_d", penche: [0, 0, 0], duree: 0.7 }),
    g("cadre", { sur: "face", vers: [-20, HK + 10, 20], large: 300, az: 38, el: 8 }),
    g("poser", { quoi: "cle", de: [0, 0, 100], duree: 1.4, dit: "Essaie la clé ou la condamnation, porte ouverte." }),
    g("tourner", { quoi: "cle", angle: -180, duree: 1.2 }), g("changer", { quoi: "dormant", pos: [-15, 0, 0], duree: 0.7 }),
    g("changer", { quoi: "dormant", pos: [0, 0, 0], duree: 0.7 }), g("tourner", { quoi: "cle", angle: 180, duree: 1 }),
    g("retirer", { quoi: "cle", vers: [0, 0, 110], duree: 1 }),
    g("cadre", { sur: "chant", vers: [40, 60, 0], large: 620, az: 30, el: 20 }),
    g("retirer", { quoi: "cale", vers: [0, -260, 0], duree: 1.2, dit: "Retire la cale, ferme doucement, puis ouvre des deux côtés." }),
    g("montrer", { quoi: ["bp_f", "bp_d", "pene_p"], ensemble: true, de: [0, 0, 0], duree: 0.02 }), g("retirer", { quoi: ["be_f", "be_d", "pene", "tige", "carton", "cas1", "cas2", "cas3", "cas4", "pot", "vis_pot"], vers: [0, 0, 0], duree: 0.02 }),
    g("cadre", { sur: "cl", vers: [120, 1000, 200], large: 1700, az: -8, el: 6 }),
    g("changer", { quoi: RIGIDE, penche: [0, 90, 0], duree: 2.6 }),
    g("cadre", { sur: "cl", vers: [300, HC - 20, 20], large: 620, az: -22, el: 6 }),
    g("tourner", { quoi: "bp_d", angle: 30, duree: 0.9 }),
    g("changer", { quoi: RIGIDE, penche: [0, 48, 0], duree: 1.8 }),
    g("tourner", { quoi: "bp_d", angle: -30, duree: 0.7 }),
    g("attendre", { duree: 1 })
  ]);
  etapes.forEach(function (e) { e.gestes = [].concat.apply([], e.gestes); });   // allen() rend trois gestes
  // Les premiers états : seules les vieilles pièces sont là.
  N_F.concat(N_D, W_F, W_D, R_F, R_D, C_F, CC_F, C_D, CR_N, ME_N, EX_N, AVANT, VIS_R, ["allen_f1", "allen_f2", "allen_d1", "allen_d2", "bn_f", "bn_d", "br_f", "br_d", "bp_f", "bp_d", "be_f", "be_d", "essai", "pene_p", "cla_p", "cln", "cln_p", "pivot_n", "vc1n", "vc2n", "vm1n", "vm2n", "ve1n", "ve2n", "pl_p", "pl_c", "cle", "serrure_v", "vis_pot", "ve1a", "ve2a"]).forEach(function (n) { E[n].cache = true; });

  Film.definir("poignee-porte", {
    titre: "Changer une poignée de porte",
    lieu: { sorte: "piece", sur: "face", larg: 5400, prof: 4400, mur: "mur|#DAD5C8", sol: "parquet|#B9986F", sans_plinthe: true, supports: SUP },
    elements: E,
    etapes: etapes
  });
})();
