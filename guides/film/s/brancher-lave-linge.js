// Film du tutoriel « Brancher un lave-linge ou un lave-vaisselle ». Langage : docs/films-tutoriels.md.
// Pas de lave-linge dans la bibliothèque : la machine est construite ici, pièce par pièce, sur le support « mur ».
(function () {
  var E = {}, U = 315, W = 325;                 // l'axe de la machine en place : entre l'évier et le meuble de droite
  var PU = 435, PW = 625, SOC = 50;             // de sa place jusqu'à l'endroit où l'on travaille dans son dos
  var X0 = U + PU - 270, WC = W + PW;           // là-bas : la face du dos (x) et son milieu (profondeur)
  var BL = "laque|#F2F4F5", GR = "plastique|#C6CBCE", NO = "plastique|#22272A", TU = "plastique|#A9B0B4", TD = "plastique|#8B9499", AC = "acier|#C9CDD1";
  var VIS = [[-190, 600], [190, 560], [-190, 270], [190, 270]], QUATRE = [0, 1, 2, 3];

  // ---------- La machine : une liste de pièces qui bougent toutes ensemble autour du même axe ----------
  function machine(p, neuve, blanc, bandeau) {
    var l = [];
    function met(n, e, du, v, dw) { e.sur = "mur"; e.en = [U + du, v, W + dw]; e.pivot = [-du, -v, -dw]; E[p + n] = e; l.push(p + n); }
    function bte(n, du, v, dw, lo, h, ep, mat, r) { met(n, { f: "boite", l: lo, h: h, ep: ep, r: r || 1, mat: mat }, du, v, dw); }
    function tub(n, pts, d, mat) { met(n, { f: "tube", d: d, mat: mat, pts: pts.map(function (q) { return [U + q[0], q[1], W + q[2]]; }) }, pts[0][0], pts[0][1], 0); E[p + n].en[2] = 0; E[p + n].pivot[2] = W; }
    bte("caisse", 0, 425, -266, 600, 790, 498, blanc, 5);
    bte("facade", 0, 430, 230, 600, 560, 36, blanc, 8);
    bte("plinthe", 0, 90, 230, 596, 116, 28, bandeau, 4);
    bte("trappe", 205, 92, 258, 120, 74, 6, "plastique|#D3D8DA", 5);
    bte("bandeau", 0, 767, 230, 600, 106, 38, bandeau, 6);
    bte("bac", -200, 767, 268, 165, 76, 5, blanc, 5);
    bte("bac_p", -200, 745, 273, 96, 13, 4, GR, 3);
    met("molette", { f: "tour", mat: GR, profil: [[0, 24], [25, 24], [29, 20], [31, 0]] }, 5, 767, 268);
    bte("ecran", 118, 767, 268, 112, 46, 3, "plastique|#1B2125", 3);
    [198, 228, 258].forEach(function (u, i) { met("bt" + i, { f: "disque", d: 17, ep: 5, mat: GR }, u, 767, 268); });
    bte("dessus", 0, 834, -270, 604, 28, 540, blanc, 5);
    met("cercle", { f: "tour", mat: neuve ? "plastique|#B9C0C4" : "plastique|#D9D3C3", profil: [[158, 0], [158, 20], [168, 31], [196, 30], [210, 18], [213, 0]] }, 0, 430, 266);
    met("fond", { f: "disque", d: 322, ep: 3, mat: "inox|#6A7177" }, 0, 430, 266);
    met("vitre", { f: "disque", d: 320, ep: 4, mat: "verre|#8FA3AC" }, 0, 430, 288);
    bte("poignee", 190, 430, 292, 24, 74, 14, GR, 6);
    if (neuve) {
      // Le tambour : trois aubes, une seule pièce qui tourne sur l'axe du hublot.
      var pts = []; [90, 210, 330].forEach(function (a) { var t = a * Math.PI / 180; pts.push([0, 430, 278], [142 * Math.cos(t), 430 + 142 * Math.sin(t), 278]); }); pts.push([0, 430, 278]);
      tub("tambour", pts, 15, "inox|#D3D8DB");
      bte("dos", 0, 440, -271, 560, 720, 5, "acier|#C3C8CB", 1);
      VIS.forEach(function (q, i) { tub("trou" + i, [[q[0], q[1], -270], [q[0], q[1], -272.5]], 27, NO); });
      tub("arrivee", [[-230, 770, -266], [-230, 770, -292]], 24, "laiton|#C9A24F");
      tub("sortie", [[-110, 750, -266], [-110, 750, -290]], 25, TD);
      // Le câble de la machine, lové dans le dos en attendant la fin.
      var c = [[215, 790, -270], [215, 780, -284]]; for (var k = 0; k <= 60; k++) { var b = (90 - k * 13) * Math.PI / 180; c.push([200 + 58 * Math.cos(b), 690 + 60 * Math.sin(b), -284 - (k % 27) * 0.3]); }
      tub("cable", c, 8, NO);
    }
    [[-250, -225, "ag"], [250, -225, "ad"], [-250, 215, "vg"], [250, 215, "vd"]].forEach(function (q) {
      tub("pied_" + q[2], [[q[0], 0, q[1]], [q[0], 13, q[1]]], 46, "plastique|#33383B");
      tub("tige_" + q[2], [[q[0], 13, q[1]], [q[0], 34, q[1]]], 12, "acier|#B9BEC2");
    });
    return l;
  }
  function dansLeDos(n, q, de, a, d, mat) { E[n] = { f: "tube", sur: "mur", en: [U + q[0], q[1], 0], pivot: [-q[0], -q[1], W], pts: [[U + q[0], q[1], W + de], [U + q[0], q[1], W + a]], d: d, mat: mat }; return n; }
  var MA = machine("m_", true, BL, "laque|#E4E8EA"), VI = machine("o_", false, "laque|#EDE7D8", "laque|#DDD5C2");
  // Les vis de transport telles qu'elles arrivent, tenues au dos ; puis les caches fournis, qui suivent la machine.
  var FX = [], CA = [];
  VIS.forEach(function (q, i) {
    FX.push(dansLeDos("fe" + i, q, -270, -281, 38, "plastique|#8E979C"), dansLeDos("ft" + i, q, -280, -287, 19, AC));
    CA.push(dansLeDos("cache" + i, q, -271, -277, 36, "plastique|#EEF0F1")); E["cache" + i].cache = true;
  });

  // ---------- L'évier, son meuble ouvert, le meuble voisin, l'étagère ----------
  function sol(n, u, v, w, l, h, ep, mat, r) { E[n] = { f: "boite", sur: "sol", en: [u, v, w], l: l, h: h, ep: ep, mat: mat, r: r || 1 }; }
  var LQ = "laque|#C9D6D2", IN = "inox|#C9CDD1", CU = "inox|#BFC4C8";
  sol("joue_g", -791, 700, 0, 18, 600, 870, LQ); sol("joue_d", -9, 700, 0, 18, 600, 870, LQ);
  sol("fond", -400, 700, 100, 764, 600, 18, LQ); sol("plinthe_m", -400, 449, 0, 764, 18, 100, LQ);
  sol("bord_av", -400, 420, 870, 800, 40, 30, IN, 3); sol("bord_ar", -400, 950, 870, 800, 100, 30, IN, 3);
  sol("bord_d", -29, 670, 870, 58, 460, 30, IN); sol("egouttoir", -601, 670, 870, 398, 460, 30, IN);
  sol("c_fond", -230, 670, 718, 344, 464, 2, CU); sol("c_g", -401, 670, 718, 2, 464, 152, CU); sol("c_d", -59, 670, 718, 2, 464, 152, CU);
  sol("c_av", -230, 439, 718, 344, 2, 152, CU); sol("c_ar", -230, 901, 718, 344, 2, 152, CU);
  E.bonde = { f: "disque", sur: "sol", en: [-230, 670, 720], d: 70, ep: 2, mat: "inox|#8E9499" };
  E.mitigeur = { f: "objet", b: "mitigeur", k: 5, sur: "sol", tourne: [0, 0, -45], en: [-230, 950, 900] };
  sol("voisin", 830, 710, 0, 400, 580, 860, LQ); sol("plan", 830, 700, 860, 400, 600, 40, "chene|#C9A77A", 3);
  E.etagere = { f: "boite", sur: "mur", en: [U, 1365, 0], l: 640, h: 30, ep: 250, r: 3, mat: "chene|#C9A77A" };
  E.linge = { f: "objet", b: "essuie_tout", k: 1, sur: "sol", en: [230, 880, 1380] };

  // ---------- L'évacuation : le siphon et sa prise machine ----------
  // Un tuyau souple passe par ses points sans angle : la courbe est lissée avant d'être donnée au moteur.
  function souple(p) {
    var r = [], n = p.length; for (var i = 0; i < n - 1; i++) for (var k = 0; k < 6; k++) {
      var a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n - 1, i + 2)], t = k / 6;
      r.push([0, 1, 2].map(function (j) { var m0 = (c[j] - a[j]) * 0.35, m1 = (d[j] - b[j]) * 0.35, x = (2 * t * t * t - 3 * t * t + 1) * b[j] + (t * t * t - 2 * t * t + t) * m0 + (3 * t * t - 2 * t * t * t) * c[j] + (t * t * t - t * t) * m1; return Math.round(x * 10) / 10; }));
    }
    r.push(p[n - 1]); return r;
  }
  function flexible(n, d, mat, pts) { tube(n, d, mat, souple(pts)); E[n].cache = true; }
  function tube(n, d, mat, pts) { E[n] = { f: "tube", sur: "sol", en: [pts[0][0], pts[0][1], 0], pts: pts, d: d, mat: mat }; return n; }
  tube("descente", 40, "plastique|#F2F2EE", [[-230, 670, 718], [-230, 670, 640]]);
  E.siphon = { f: "objet", b: "siphon_lavabo", sur: "sol", tourne: [0, 0, 90], en: [-230, 710, 462] };
  tube("tuyau_mur", 40, "plastique|#D8D8D4", [[-230, 800, 552], [-230, 1000, 547]]);
  tube("nez", 20, "plastique|#F2F2EE", [[-236, 670, 606], [-262, 664, 622], [-306, 655, 642]]);
  [0, 1, 2].forEach(function (k) { tube("cran" + k, 23, "plastique|#E6E6E1", [[-280 - k * 9, 660.3 - k * 1.8, 630.2 + k * 4.1], [-283 - k * 9, 659.7 - k * 1.8, 631.6 + k * 4.1]]); });
  tube("bouchon_s", 29, "plastique|#D9573F", [[-280, 660.3, 630.2], [-311, 654, 644.3]]);

  // ---------- L'eau : la montée en cuivre et le robinet de machine ----------
  tube("montee", 16, "laiton|#C27F55", [[-760, 960, 100], [-760, 960, 466], [-756, 960, 476], [-746, 960, 480], [-726, 960, 480]]);
  E.robinet = { f: "objet", b: "robinet_machine", k: 0, sur: "sol", centre: false, tourne: [0, 0, 60], en: [-690, 960, 444] };
  E.manette = { f: "objet", b: "robinet_machine", k: 1, sur: "sol", centre: false, tourne: [0, 0, 10], en: [-690, 960, 444] };
  var BEC = [-675, 935, 456], DX = [0.304, -0.614, -0.73];
  function surBec(k) { return [BEC[0] + DX[0] * k, BEC[1] + DX[1] * k, BEC[2] + DX[2] * k]; }
  E.rince = { f: "jet", sur: "sol", en: [-675, 935, 0], d: 15, pts: [surBec(-2), surBec(26), [-662, 902, 400], [-656, 890, 190]] };
  E.bassine_e = { f: "objet", b: "bassine", ech: 0.6, sur: "sol", en: [-655, 830, 118] };
  E.nappe = { f: "disque", sur: "sol", en: [-655, 830, 176], d: 196, ep: 2, mat: "verre|#9FBFC6" };
  E.lampe = { f: "objet", b: "lampe", ech: 0.8, sur: "sol", tourne: [0, 0, 6], en: [-330, 500, 118] };

  // Les tuyaux de la machine : la partie sous l'évier, puis au sol (on travaille dans le dos), puis derrière la machine en place.
  flexible("eau_e", 19, TU, [surBec(6), surBec(40), [-650, 880, 380], [-600, 878, 250], [-470, 884, 205], [-200, 886, 205], [-9, 886, 215]]);
  flexible("eau_a", 19, TU, [[-9, 886, 215], [70, 870, 185], [190, 690, 70], [280, 400, 14], [350, 40, 14], [405, -140, 90], [425, -180, 360], [430, -180, 690], [438, -180, 748], [452, -180, 768], [472, -180, 770]]);
  flexible("eau_b", 19, TU, [[-9, 886, 215], [40, 955, 270], [85, 972, 400], [85, 972, 740], [85, 958, 770]]);
  flexible("vid_e", 24, TD, [[-9, 880, 330], [-200, 878, 318], [-400, 870, 300], [-490, 800, 330], [-524, 720, 420], [-528, 695, 560], [-528, 690, 700]]);
  flexible("crosse", 31, "plastique|#EDEFEF", [[-528, 690, 690], [-527, 690, 735], [-516, 690, 764], [-481, 690, 780], [-446, 690, 764], [-435, 690, 735], [-434, 688, 705]]);
  flexible("vid_n", 24, TD, [[-434, 688, 715], [-428, 684, 680], [-396, 675, 660], [-350, 664, 652], [-311, 656, 645]]);
  tube("manchon", 28, TD, [[-322, 658, 648], [-284, 661, 632]]);
  tube("collier", 33, "inox|#D6DADE", [[-303, 655.6, 640.6], [-291, 658, 635.2]]);
  E.collier_v = { f: "vis", sur: "mur", en: [-297, 633, 358], d: 8, long: 12, mat: AC };
  flexible("vid_a", 24, TD, [[-9, 880, 330], [80, 850, 290], [210, 640, 100], [310, 330, 16], [400, 60, 16], [440, -50, 110], [452, -60, 400], [452, -60, 700], [458, -60, 738], [470, -60, 750]]);
  flexible("vid_b", 24, TD, [[-9, 880, 330], [70, 945, 380], [205, 972, 480], [205, 972, 720], [205, 962, 750]]);
  sol("attache", -481, 712, 752, 60, 14, 14, "plastique|#33383B", 3); sol("patte", -481, 722, 756, 26, 14, 114, "plastique|#33383B", 2);

  // Les supports des gestes : la face du dos de la machine tournée, le bec du robinet, la joue du meuble.
  var supports = {
    dos: { o: [X0 - 1, 0, 0], u: [0, -1, 0], v: [0, 0, 1], vue: [-60, 16] },
    bec: { o: [BEC[0], BEC[1] - 1000, BEC[2]], u: [0.896, 0.444, 0], v: [0.324, -0.654, 0.685], vue: [-20, 14] },
    joue: { o: [-18.6, 0, 0], u: [0, -1, 0], v: [0, 0, 1], vue: [-50, 14] }
  };
  E.passe_e = { f: "disque", sur: "joue", en: [114, 215], d: 44, ep: 0.8, mat: NO };
  E.passe_v = { f: "disque", sur: "joue", en: [120, 330], d: 50, ep: 0.8, mat: NO };
  // Les mêmes vis de transport, à dévisser, et leurs entretoises.
  var VT = [], EN = [];
  VIS.forEach(function (q, i) {
    E["entre" + i] = { f: "tour", sur: "dos", en: [WC - q[0], q[1]], mat: "plastique|#8E979C", profil: [[0, 10], [14, 10], [19, 6], [19, 0]] }; EN.push("entre" + i);
    E["vt" + i] = { f: "vis", sur: "dos", en: [WC - q[0], q[1], 10], d: 11, long: 62, mat: AC, cache: true }; VT.push("vt" + i);
  });
  // L'emballage, le socle, le sachet et la notice.
  sol("carton", U + PU + 5, 1000 - WC, SOC + 2, 626, 640, 868, "papier|#B98B5A", 3);
  sol("adhesif", U + PU + 5, 1000 - WC, SOC + 870, 628, 52, 1.2, "papier|#D9BE8C");
  sol("socle", U + PU, 1000 - WC, 0, 600, 660, SOC, "mat|#F6F7F7", 6);
  E.notice = { f: "boite", sur: "sol", en: [900, 590, 900], l: 210, h: 148, ep: 2, a: 14, mat: "papier|#FBFBF8" };
  E.sachet = { f: "boite", sur: "sol", en: [750, 560, 900], l: 130, h: 92, ep: 14, r: 5, a: -10, mat: "verre|#C9D8DD" };
  QUATRE.forEach(function (i) { E["rv" + i] = { f: "tube", sur: "sol", en: [712 + i * 24, 540, 0], pts: [[712 + i * 24, 538 - i * 4, 907], [718 + i * 24, 586 - i * 4, 907]], d: 8, mat: AC }; });
  var SA = ["notice", "sachet", "rv0", "rv1", "rv2", "rv3"];

  // Un écrou en plastique du tuyau : une bague creuse et ses ailettes, qui tournent ensemble.
  function ecrouP(n, u, v, w, profil) {
    var l = [n + "c"]; E[n + "c"] = { f: "tour", sur: "dos", en: [u, v, w], mat: "plastique|#5E6A72", dedans: "plastique|#48525A", profil: profil };
    for (var k = 0; k < 10; k++) { var t = k * Math.PI / 5, x = 17.4 * Math.cos(t), y = 17.4 * Math.sin(t); E[n + k] = { f: "boite", sur: "dos", en: [u + x, v + y, w + 1], pivot: [-x, -y, 0], l: 3.4, h: 4.4, ep: 21, r: 0.8, a: k * 36, mat: "plastique|#5E6A72" }; l.push(n + k); }
    return l;
  }
  // Le raccord vu de près : l'écrou du tuyau, son filtre et son joint, au-dessus de la machine.
  var EV = ecrouP("ev", WC + 60, 960, 30, [[6, 0], [17, 0], [17, 22], [13.5, 22], [13.5, 3]]);
  E.bout_v = { f: "tube", sur: "dos", en: [WC + 60, 960, 0], pts: souple([[WC + 60, 960, 33], [WC + 60, 959, 0], [WC + 60, 950, -50], [WC + 60, 920, -100], [WC + 60, 848, -130]]), d: 19, mat: TU };
  E.tamis = { f: "tour", sur: "dos", en: [WC + 60, 960, 36], mat: "plastique|#D9A63A", profil: [[0, 0], [10, 0], [11, 1.6], [13, 1.6]] };
  E.joint_v = { f: "objet", b: "joints", k: 3, sur: "dos", en: [WC + 60, 960, 42] };
  // L'écrou en métal côté robinet et la pince ; l'écrou en plastique côté machine.
  E.ecrou_r = { f: "objet", b: "raccord_compression", k: 2, ech: 1.05, sur: "bec", tourne: [0, -90, 0], en: [0, 0, -12] };
  E.pince_r = { f: "objet", b: "pince_multiprise", sur: "bec", ancre: [0.44, 0.903, 0.5], a: 200, en: [0, 0, 2] };
  var EM = ecrouP("em", WC + 230, 770, 0, [[6, 24], [17, 24], [17, 2], [13.5, 2], [13.5, 20]]);
  // Le papier sec : une feuille pliée.
  sol("papier_m", 440, -180, 716, 90, 80, 7, "papier|#FFFFFF", 3); sol("papier_r", -648, 870, 372, 110, 80, 7, "papier|#FFFFFF", 3); sol("papier_s", -292, 650, 588, 110, 80, 7, "papier|#FFFFFF", 3);

  // ---------- L'ancienne machine : sa vidange, son tuyau, sa prise ----------
  E.bassine_o = { f: "objet", b: "bassine", ech: 0.42, sur: "sol", en: [U + 205, 1000 - W - 380] };
  E.vidange_o = { f: "jet", sur: "sol", en: [U + 205, 1000 - W - 262, 0], d: 14, pts: [[U + 205, 1000 - W - 258, 88], [U + 205, 1000 - W - 290, 92], [U + 205, 1000 - W - 345, 74], [U + 205, 1000 - W - 366, 22]] };
  tube("eau_o", 19, "plastique|#8D8A80", E.eau_e.pts.slice());
  flexible("vid_o", 24, "plastique|#8D8A80", [[120, 976, 700], [112, 970, 880], [60, 940, 960], [-20, 880, 985], [-90, 800, 970], [-120, 760, 900], [-125, 755, 790]]); E.vid_o.cache = false;
  E.prise_m = { f: "objet", b: "prise", k: 0, debout: true, sur: "mur", en: [520, 1080, -12] };
  function fiche(n, mat) {
    E[n + "_f"] = { f: "tour", sur: "mur", en: [520, 1080, 6], mat: mat, profil: [[0, 0], [18, 0], [18, 20], [16, 26], [12, 38], [7, 44], [0, 45]] };
    E[n + "_c"] = { f: "tube", sur: "mur", en: [520, 1080, 0], d: 8, mat: mat, pts: [[520, 1080, 44], [520, 1076, 62], [520, 1058, 72], [522, 1020, 60], [530, 940, 34], [534, 860, 26], [534, 780, 26]] };
    return [n + "_f", n + "_c"];
  }
  var FO = fiche("fo", "plastique|#8D8A80"), FN = fiche("fn", NO);
  // La poussière sous l'ancienne machine ; la serpillière.
  E.salete = { f: "zone", sur: "sol", en: [U, 690, 0.6], l: 590, h: 560, ep: 0.4, mat: "terre|#8E8272", opacite: 0.5, fait: true };
  E.toile = { f: "objet", b: "serpilliere", ech: 0.62, sur: "sol", en: [-1180, 560], tourne: [0, 0, 8] };
  // Le matériel : le tuyau de vidange et sa crosse, les joints, le seau.
  E.crosse_n = { f: "objet", b: "tuyau_vidange", sur: "sol", en: [900, 850, 900], ech: 0.7 };
  E.joints_n = { f: "objet", b: "joints", sur: "sol", en: [700, 880, 900], ech: 0.8 };
  E.seau_p = { f: "objet", b: "seau", sur: "sol", en: [1260, 740] };
  // Les contre-écrous des pieds avant, une fois la machine en place ; le voyant du programme.
  var CT = [];
  [["cg", U - 250], ["cd", U + 250]].forEach(function (c) { [0, 60, 120].forEach(function (a, i) { E[c[0] + i] = { f: "boite", sur: "sol", en: [c[1], 1000 - W - 215, 14], l: 24, h: 13.8, ep: 7, r: 0.6, a: a, mat: AC }; CT.push(c[0] + i); }); });
  E.voyant = { f: "disque", sur: "mur", en: [U + 100, 767, W + 271], d: 14, ep: 2, mat: "lampe|#7BE08A" };

  var TOUT = MA.concat(CA), PIED = [U + 250, 1000 - W - 215, 18];
  var A_EAU = ["eau_e", "eau_a"], A_VID = ["vid_e", "vid_a", "crosse"];
  Film.definir("brancher-lave-linge", {
    titre: "Brancher un lave-linge ou un lave-vaisselle",
    lieu: { sorte: "piece", larg: 4400, prof: 4200, mur: "mur|#E4E1D8", sol: "carrelage|#C9C4BA", supports: supports },
    elements: E,
    etapes: [
      { titre: "Préparer l'emplacement", gestes: [
        { g: "cadre", sur: "sol", vers: [60, 600, 560], large: 2300, az: -24, el: 14, duree: 0.1 },
        { g: "attendre", duree: 1 },
        { g: "cadre", sur: "sol", vers: [-650, 900, 430], large: 520, az: 18, el: 14 },
        { g: "tourner", quoi: "manette", angle: -90, duree: 1.4, dit: "Ferme le robinet et débranche l'ancienne machine." },
        { g: "cadre", sur: "sol", vers: [420, 800, 900], large: 1100, az: -20, el: 12 },
        { g: "changer", quoi: FO, depl: [120, -120, 160], alpha: 0, duree: 1.4 },
        { g: "cadre", sur: "sol", vers: [480, 340, 130], large: 760, az: -28, el: 20 },
        { g: "poser", quoi: "bassine_o", de: [160, -260, 40], duree: 0.9 },
        { g: "changer", quoi: "o_trappe", depl: [130, 0, 60], alpha: 0, duree: 0.7, dit: "Vide-la par son filtre." },
        { g: "couler", quoi: "vidange_o", duree: 2 },
        { g: "changer", quoi: "bassine_o", depl: [300, -400, 60], alpha: 0, duree: 0.8 },
        { g: "cadre", sur: "sol", vers: [150, 500, 560], large: 2500, az: -24, el: 16 },
        { g: "changer", quoi: ["eau_o", "vid_o"], alpha: 0, duree: 0.6 },
        { g: "changer", quoi: VI, depl: [0, 0, 760], duree: 1.2 },
        { g: "changer", quoi: VI, depl: [900, 0, 300], alpha: 0, duree: 1 },
        { g: "cadre", sur: "sol", vers: [280, 780, 680], large: 1750, az: -16, el: 14 },
        { g: "tenir", avec: "metre", sur: "mur", en: [U, 600, 598], angle: 0, long: 630, duree: 1.2, dit: "Mesure la largeur, la profondeur et la hauteur disponibles." },
        { g: "tenir", avec: "metre", sur: "sol", en: [460, 700, 2], angle: 90, long: 600, duree: 1.2 },
        { g: "tenir", avec: "metre", sur: "mur", en: [470, 675, 3], angle: 90, long: 1350, duree: 1.2 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", sur: "sol", vers: [-430, 860, 480], large: 900, az: -14, el: 10 },
        { g: "poser", quoi: "lampe", de: [0, -300, 60], duree: 0.9, dit: "Vérifie le filetage du robinet et la prise du siphon." },
        { g: "attendre", duree: 0.8 },
        { g: "cadre", sur: "sol", vers: [U, 600, 40], large: 1100, az: -20, el: 34 },
        { g: "essuyer", quoi: "salete", avec: "serpilliere", retire: true, passes: 3, sens: "u", duree: 3, dit: "Nettoie le sol : une machine glisse sur la poussière." },
        { g: "attendre", duree: 0.3 }
      ] },
      { titre: "Libérer la machine", gestes: [
        { g: "cadre", sur: "sol", vers: [400, 300, 480], large: 2250, az: -40, el: 16 },
        { g: "poser", quoi: ["socle", "carton", "adhesif"], ensemble: true, de: [560, -300, 0], duree: 1.3, dit: "Retire l'emballage et le socle de polystyrène, y compris dessous." },
        { g: "poser", quoi: MA.concat(FX), ensemble: true, de: [0, 0, 0], jusqu: [PU, SOC, PW], duree: 0.02 },
        { g: "changer", quoi: MA.concat(FX), penche: [0, 90, 0], duree: 0.02 },
        { g: "changer", quoi: ["carton", "adhesif"], depl: [0, 0, 1000], alpha: 0, duree: 1.4 },
        { g: "changer", quoi: MA.concat(FX), pos: [PU, SOC + 42, PW], penche: [-8, 90, 0], duree: 0.8 },
        { g: "changer", quoi: "socle", depl: [-60, -760, 0], alpha: 0, duree: 1 },
        { g: "changer", quoi: MA.concat(FX), pos: [PU, 0, PW], penche: [0, 90, 0], duree: 0.8 },
        { g: "cadre", sur: "dos", vers: [WC, 440, 0], large: 680, az: -70, el: 14 },
        { g: "changer", quoi: FX, alpha: 0, duree: 0.02 },
        { g: "poser", quoi: VT.concat(EN), ensemble: true, de: [0, 0, 0], duree: 0.02 },
        { g: "devisser", quoi: VT, avec: "cle_plate", duree: 2.2, dit: "Dévisse toutes les vis de transport au dos." },
        { g: "attendre", duree: 0.2 },
        { g: "changer", quoi: EN, depl: [0, -40, 120], alpha: 0, duree: 0.7 },
        { g: "changer", quoi: CA, penche: [0, 90, 0], duree: 0.02 },
        { g: "poser", quoi: CA, de: [-140, 0, 0], jusqu: [PU, 0, PW], duree: 0.7, dit: "Bouche les trous avec les caches fournis." },
        { g: "cadre", sur: "sol", vers: [800, 580, 900], large: 620, az: -20, el: 36 },
        { g: "poser", quoi: SA, ensemble: true, de: [0, -160, 120], duree: 1, dit: "Range les vis dans un sachet, avec la notice." },
        { g: "attendre", duree: 1 }
      ] },
      { titre: "Raccorder l'eau", gestes: [
        { g: "cadre", sur: "sol", vers: [-610, 860, 330], large: 640, az: 18, el: 18 },
        { g: "poser", quoi: "bassine_e", de: [0, -360, 60], duree: 0.8, dit: "Fais couler un litre d'eau dans la bassine pour chasser les grains." },
        { g: "tourner", quoi: "manette", angle: 90, duree: 1 },
        { g: "poser", quoi: "nappe", de: [0, 0, -30], duree: 0.4 },
        { g: "couler", quoi: "rince", duree: 2.2 },
        { g: "tourner", quoi: "manette", angle: -90, duree: 1 },
        { g: "changer", quoi: ["bassine_e", "nappe"], depl: [0, -420, 40], alpha: 0, duree: 0.7 },
        { g: "cadre", sur: "dos", vers: [WC + 60, 955, 20], large: 240, az: -62, el: 18 },
        { g: "poser", quoi: EV.concat(["bout_v"]), ensemble: true, de: [60, 0, 0], duree: 0.8 },
        { g: "poser", quoi: ["tamis", "joint_v"], de: [0, 0, 90], duree: 1.1, dit: "Vérifie le petit filtre et le joint dans chaque écrou." },
        { g: "attendre", duree: 0.8 },
        { g: "changer", quoi: EV.concat(["bout_v", "tamis", "joint_v"]), alpha: 0, duree: 0.5 },
        { g: "cadre", sur: "sol", vers: [-20, 500, 420], large: 1900, az: -30, el: 18 },
        { g: "changer", quoi: A_EAU, alpha: 0.01, duree: 0.02 },
        { g: "poser", quoi: A_EAU, ensemble: true, de: [0, 0, 0], duree: 0.02 },
        { g: "changer", quoi: A_EAU, alpha: 1, duree: 0.8 },
        { g: "cadre", sur: "sol", vers: [-655, 890, 450], large: 320, az: 20, el: 12 },
        { g: "poser", quoi: "ecrou_r", de: [0, 0, 50], duree: 0.7 },
        { g: "tourner", quoi: "ecrou_r", angle: 300, duree: 1.8, dit: "Visse droit, à la main, sans faire tourner le tuyau." },
        { g: "poser", quoi: "pince_r", de: [160, 0, 60], duree: 0.8 },
        { g: "tourner", quoi: "pince_r", angle: 60, duree: 1.4, dit: "Ajoute un quart de tour si l'écrou est en métal." },
        { g: "retirer", quoi: "pince_r", vers: [200, 0, 60], duree: 0.6 },
        { g: "cadre", sur: "dos", vers: [WC + 200, 740, 20], large: 380, az: -50, el: 14 },
        { g: "poser", quoi: EM, ensemble: true, de: [0, 0, 40], duree: 0.7 },
        { g: "changer", quoi: EM, penche: [0, 0, 170], duree: 1.2 },
        { g: "cadre", sur: "sol", vers: [-655, 890, 430], large: 420, az: 20, el: 12 },
        { g: "tourner", quoi: "manette", angle: 90, duree: 1, dit: "Ouvre l'eau et passe un papier sec." },
        { g: "poser", quoi: "papier_r", de: [0, -200, -60], duree: 1.2 },
        { g: "attendre", duree: 0.5 },
        { g: "changer", quoi: "papier_r", pos: [0, -260, -60], alpha: 0.01, duree: 0.6 },
        { g: "cadre", sur: "dos", vers: [WC + 200, 740, 20], large: 420, az: -50, el: 14 },
        { g: "poser", quoi: "papier_m", de: [-160, -80, -40], duree: 1 },
        { g: "attendre", duree: 0.5 },
        { g: "changer", quoi: "papier_m", pos: [-200, -80, -50], alpha: 0, duree: 0.6 },
        { g: "attendre", duree: 0.2 }
      ] },
      { titre: "Raccorder la vidange", gestes: [
        { g: "cadre", sur: "sol", vers: [-290, 670, 600], large: 420, az: -18, el: 8 },
        { g: "changer", quoi: "bouchon_s", depl: [-75, -18, 34], alpha: 0, duree: 1.6, dit: "Retire le bouchon de la prise du siphon." },
        { g: "cadre", sur: "sol", vers: [-20, 500, 460], large: 1950, az: -30, el: 18 },
        { g: "changer", quoi: A_VID, alpha: 0.01, duree: 0.02 },
        { g: "poser", quoi: A_VID, ensemble: true, de: [0, 0, 0], duree: 0.02 },
        { g: "changer", quoi: A_VID, alpha: 1, duree: 0.8 },
        { g: "cadre", sur: "sol", vers: [-340, 670, 650], large: 420, az: -12, el: 6 },
        { g: "poser", quoi: ["vid_n", "manchon", "collier"], ensemble: true, de: [-60, -14, 26], duree: 1.2, dit: "Emboîte le tuyau de vidange et serre son collier." },
        { g: "visser", quoi: "collier_v", avec: "tournevis", duree: 2 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", sur: "sol", vers: [-430, 600, 480], large: 1250, az: -14, el: 8 },
        { g: "poser", quoi: ["patte", "attache"], ensemble: true, de: [0, 60, 0], duree: 0.8, dit: "Accroche la crosse pour que son point haut soit entre 60 et 100 cm." },
        { g: "tenir", avec: "metre", sur: "mur", en: [-590, 398, 602], angle: 90, long: 796, duree: 2 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", sur: "sol", vers: [150, 350, 420], large: 1500, az: -36, el: 22 },
        { g: "attendre", duree: 2, dit: "Vérifie que le tuyau n'est ni plié ni écrasé." }
      ] },
      { titre: "Mettre de niveau", gestes: [
        { g: "cadre", sur: "sol", vers: [260, 350, 480], large: 2500, az: -30, el: 18 },
        { g: "changer", quoi: ["eau_a", "vid_a"].concat(EM), alpha: 0, duree: 0.5 },
        { g: "changer", quoi: TOUT, pos: [0, 0, PW + 90], penche: [0, 0, 0], duree: 1.8, dit: "Glisse la machine en place sans pincer les tuyaux." },
        { g: "poser", quoi: ["eau_b", "vid_b"], ensemble: true, de: [0, 0, 0], duree: 0.02 },
        { g: "changer", quoi: TOUT, pos: [0, 5, 0], penche: [0, 0, 1.1], duree: 1.6 },
        { g: "poser", quoi: CT, ensemble: true, de: [0, 0, 0], duree: 0.02 },
        { g: "cadre", sur: "sol", vers: [U + 210, 400, 50], large: 360, az: 12, el: 24 },
        { g: "tenir", avec: "cle_plate", sur: "sol", en: PIED, angle: -120, duree: 0.9, garde: true, dit: "Règle les pieds." },
        { g: "tenir", avec: "cle_plate", sur: "sol", en: PIED, angle: -60, duree: 0.9 },
        { g: "changer", quoi: TOUT, pos: [0, 0, 0], penche: [0, 0, 0], duree: 0.8 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", sur: "sol", vers: [U, 620, 800], large: 1050, az: -18, el: 24 },
        { g: "tenir", avec: "niveau", sur: "sol", en: [U, 560, 848.5], angle: 7, duree: 1.6, dit: "Contrôle au niveau, en travers puis en long." },
        { g: "cadre", sur: "sol", vers: [U + 20, 640, 810], large: 950, az: -12, el: 28 },
        { g: "tenir", avec: "niveau", sur: "sol", en: [U, 660, 848.5], angle: 97, duree: 1.6, lent: true },
        { g: "attendre", duree: 1.6, dit: "Appuie sur les coins opposés : aucun balancement." },
        { g: "cadre", sur: "sol", vers: [U + 210, 400, 50], large: 360, az: 12, el: 20 },
        { g: "tenir", avec: "cle_plate", sur: "sol", en: PIED, angle: -110, duree: 0.8, garde: true, dit: "Bloque les contre-écrous vers le haut." },
        { g: "changer", quoi: CT, depl: [0, 0, 8], duree: 0.9 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", sur: "sol", vers: [610, 460, 850], large: 420, az: -10, el: 40 },
        { g: "attendre", duree: 1.8, dit: "Laisse 1 à 2 cm d'air de chaque côté." }
      ] },
      { titre: "Faire un cycle à vide", gestes: [
        { g: "cadre", sur: "sol", vers: [470, 880, 1010], large: 640, az: -22, el: 12 },
        { g: "poser", quoi: FN, ensemble: true, de: [60, -60, 170], duree: 1.6, dit: "Branche la prise, sèche et accessible." },
        { g: "attendre", duree: 0.4 },
        { g: "cadre", sur: "sol", vers: [U, 380, 600], large: 900, az: -14, el: 10 },
        { g: "tourner", quoi: "m_molette", angle: 90, duree: 0.8, dit: "Lance un cycle court à vide." },
        { g: "poser", quoi: "voyant", de: [0, 0, 0], duree: 0.05 },
        { g: "tourner", quoi: "m_tambour", angle: 360, duree: 2 },
        { g: "cadre", sur: "sol", vers: [-655, 890, 430], large: 420, az: 20, el: 12 },
        { g: "changer", quoi: "papier_r", pos: [0, 0, 0], alpha: 1, duree: 1, dit: "Contrôle au papier le robinet pendant le remplissage, puis le siphon pendant la vidange." },
        { g: "attendre", duree: 0.6 },
        { g: "changer", quoi: "papier_r", pos: [0, -260, -60], alpha: 0, duree: 0.6 },
        { g: "cadre", sur: "sol", vers: [-290, 670, 600], large: 420, az: -18, el: 8 },
        { g: "poser", quoi: "papier_s", de: [0, -200, -50], duree: 1 },
        { g: "attendre", duree: 0.6 },
        { g: "changer", quoi: "papier_s", pos: [0, -260, -50], alpha: 0, duree: 0.6 },
        { g: "cadre", sur: "sol", vers: [U, 380, 480], large: 1150, az: -14, el: 10 },
        { g: "tourner", quoi: "m_tambour", angle: 1440, duree: 2.4, dit: "Surveille l'essorage." },
        { g: "cadre", sur: "sol", vers: [-650, 900, 430], large: 520, az: 18, el: 14 },
        { g: "tourner", quoi: "manette", angle: -90, duree: 1.4, dit: "Ferme le robinet après le dernier lavage de la journée." },
        { g: "cadre", sur: "sol", vers: [60, 600, 560], large: 2300, az: -24, el: 14 },
        { g: "attendre", duree: 1 }
      ] }
    ]
  });
})();
