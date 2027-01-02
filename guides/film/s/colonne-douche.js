// Film du tutoriel « Remplacer une colonne de douche ». Langage : docs/films-tutoriels.md.
(function () {
  // M : la hauteur des deux arrivées ; W : l'axe du mitigeur devant le mur ; A : l'avancée du bras ; HB : la fixation haute.
  var M = 1100, W = 65, A = 450, HB = 1950, HT = 2120, CH = "inox|#D6DADE", VI = "inox|#B7B0A0", E = {};
  // Un écrou à six pans : trois barres croisées.
  function ecrou(n, sur, u, v, w, plat, mat) {
    [0, 60, 120].forEach(function (a, i) { E[n + i] = { f: "boite", sur: sur, en: [u, v, w], l: plat, h: plat * 0.577, ep: 16, r: 0.6, a: a, mat: mat }; });
    return [n + 0, n + 1, n + 2];
  }
  // Un raccord excentré de la bibliothèque, son gros filetage dans le mur.
  function excentre(n, u) { E[n] = { f: "objet", b: "excentriques", k: 0, tourne: [0, -90, 12], ancre: [0.5, 0.5, 0], en: [u, M, -24] }; return n; }
  function rosace(n, u) { E[n] = { f: "objet", b: "excentriques", k: 3, en: [u, M, 0.6] }; return n; }

  // La douche : le mur carrelé, le receveur et sa bonde, les deux arrivées dans le mur.
  E.faience = { f: "grille", en: [0, 1210.5, -8.6], l: 300, h: 300, joint: 3, nu: 5, nv: 8, ep: 9, mat: "ceramique|#BED0CF", fait: true };
  E.receveur = { f: "boite", sur: "sol", en: [0, 549], l: 900, h: 900, ep: 45, r: 12, mat: "ceramique|#F6F6F3" };
  E.bonde = { f: "tour", sur: "sol", en: [0, 549, 45], profil: [[45, 0], [45, 2], [40, 4], [0, 4.5]], mat: CH };
  [["g", -75], ["d", 75]].forEach(function (c) {
    E["arr_" + c[0]] = { f: "tour", en: [c[1], M, 0.4], profil: [[12, 0], [17.5, 0], [17.5, 2.4], [16, 3], [12.5, 3], [12, 0.4]], mat: "laiton|#C9A24B" };
    E["fond_" + c[0]] = { f: "disque", en: [c[1], M, 0.5], d: 24.5, ep: 0.5, mat: "mat|#1F1A15" };
    E["tartre_" + c[0]] = { f: "tour", en: [c[1], M, 0.4], profil: [[13, 1], [17, 3.2], [19.5, 2.6], [21, 0.3]], mat: "enduit|#D9D2C0" };
  });
  // L'ancien mitigeur : un corps, deux croisillons, deux écrous, deux rosaces.
  var VR = [rosace("vr_g", -75), rosace("vr_d", 75)], VX = [excentre("vx_g", -75), excentre("vx_d", 75)];
  var VE = [ecrou("ve_g", "mur", -75, M, 26, 30, VI), ecrou("ve_d", "mur", 75, M, 26, 30, VI)];
  function long(n, plan, u0, u1, v, w, d, mat) { E[n] = { f: "tube", sur: plan, en: [(u0 + u1) / 2, v, 0], pts: [[u0, v, w], [u1, v, w]], d: d, mat: mat }; return n; }
  long("v_corps", "mur", -92, 92, M, W, 40, VI); long("v_b1", "mur", -97, 97, M, W, 32, VI); long("v_b2", "mur", -118, 118, M, W, 18, VI);
  E.v_bec = { f: "tube", en: [0, M - 30, 0], pts: [[0, M - 16, W], [0, M - 44, W]], d: 21, mat: VI };
  var CROIX = [];
  [["g", -118], ["d", 118]].forEach(function (c) {
    E["vc_" + c[0] + 0] = { f: "boite", en: [c[1], M, W - 7], l: 14, h: 60, ep: 14, r: 5, mat: VI, pivot: [0, 0, 7] };
    E["vc_" + c[0] + 1] = { f: "boite", en: [c[1], M, W - 30], l: 14, h: 14, ep: 60, r: 5, mat: VI, pivot: [0, 0, 30] };
    CROIX.push("vc_" + c[0] + 0, "vc_" + c[0] + 1); long("vh_" + c[0], "mur", c[1] - 12, c[1] + 12, M, W, 24, VI);
  });
  var ANCIEN = ["v_corps", "v_b1", "v_b2", "v_bec", "vh_g", "vh_d"].concat(CROIX, VE[0], VE[1]);
  // Les raccords excentrés neufs, leur ruban, leurs rosaces.
  var X = [excentre("x_g", -75), excentre("x_d", 75)], RO = [rosace("ro_g", -75), rosace("ro_d", 75)];
  function film(n, u, r) { var l = [], k; for (k = 0; k <= 10; k++) l.push([r + (k % 2 ? 0.9 : 0), 1 + k * 1.9]); E[n] = { f: "tour", en: [u, M, -24], mat: "plastique|#FBFBF9", profil: l }; return n; }
  film("ptfe1", -75, 16.4); film("ptfe2", -75, 17); film("ptfe3", 75, 17);
  E.rouleau = { f: "objet", b: "ruban_ptfe", centre: false, a: -35, en: [-71, M + 41, -20], pivot: [-4, -41, 0] };
  E.brin = { f: "boite", en: [-91.6, M + 20, -20], l: 0.5, h: 42, ep: 12, mat: "plastique|#FFFFFF", pivot: [16.6, -20, 0] };
  // Le mitigeur neuf, au mur puis couché sur la console (deux fois le même dessin, écrous vers le mur ou vers le haut).
  function mitigeur(p, plan, u, v, w, ecW) {
    var l = [long(p + "corps", plan, u - 96, u + 96, v, w, 45, CH), long(p + "ame", plan, u - 144, u + 144, v, w, 38, CH)];
    [["m_g", -1], ["m_d", 1]].forEach(function (c) { l.push(long(p + c[0], plan, u + c[1] * 99, u + c[1] * 142, v, w, 45, CH), long(p + c[0] + "b", plan, u + c[1] * 99, u + c[1] * 145, v, w, 42, CH)); });
    return l.concat(ecrou(p + "e_g", plan, u - 75, v, ecW, 30, CH), ecrou(p + "e_d", plan, u + 75, v, ecW, 30, CH));
  }
  var MI = mitigeur("n_", "mur", 0, M, W, 26);
  E.n_butee = { f: "tour", en: [120, M, W + 21], pivot: [0, 0, -21], mat: "plastique|#B8322A", profil: [[5.5, 0], [5.5, 4], [4, 6], [0, 6.4]] };
  E.n_sortie = { f: "tube", en: [0, M - 30, 0], pts: [[0, M - 20, W], [0, M - 36, W]], d: 20, mat: CH };
  E.n_haut = { f: "tube", en: [0, M + 30, 0], pts: [[0, M + 19, W], [0, M + 34, W]], d: 27, mat: CH };
  MI.push("n_butee", "n_sortie", "n_haut");
  var XC = 960, YC = 800, ZC = 878, MT = mitigeur("t_", "sol", XC, YC, ZC + 22.6, ZC + 43);
  // Les joints à filtre : un anneau noir et sa petite grille.
  [["jo_g", XC - 75], ["jo_d", XC + 75]].forEach(function (c) {
    E["t_" + c[0]] = { f: "disque", sur: "sol", en: [c[1], YC, ZC + 59], d: 24, ep: 0.4, mat: "mat|#5B5F63" }; MT.push("t_" + c[0]);
    E[c[0]] = { f: "tour", sur: "sol", en: [c[1], YC, ZC + 59.4], profil: [[6, 0], [11.4, 0], [11.4, 2.4], [6, 2.4], [6, 0]], mat: "mat|#1D1E20" };
    E[c[0] + "f"] = { f: "disque", sur: "sol", en: [c[1], YC, ZC + 60], d: 13, ep: 0.8, mat: "inox|#C3C8CB" };
  });
  // La barre, son bras, la bague du haut ; la platine vissée, la vis, la rosace et son bras ; la pomme.
  function quart(v0, w0, r, a, b) { var l = []; for (var k = 0; k <= 7; k++) { var t = (a + (b - a) * k / 7) * Math.PI / 180; l.push([0, v0 + r * Math.sin(t), w0 + r * Math.cos(t)]); } return l; }
  E.barre = { f: "tube", en: [0, 1600, 0], d: 22, mat: CH, pts: [[0, M + 34, W]].concat(quart(HT - 60, W + 60, 60, 180, 90), quart(HT - 60, A - 60, 60, 90, 0), [[0, HT - 85, A]]) };
  E.bague = { f: "tube", en: [0, HB, 0], pts: [[0, HB - 14, W], [0, HB + 14, W]], d: 32, mat: CH };
  E.bras = { f: "tour", en: [0, HB, 0], mat: CH, profil: [[27, 0.6], [27, 5], [24, 8], [10, 10], [9, 14], [9, 52]] };
  E.platine = { f: "tour", en: [0, HB, 0], mat: "inox|#BFC4C8", profil: [[4, 0.6], [15, 0.6], [15, 4], [4, 4]] };
  E.vis = { f: "vis", en: [0, HB, 4.2], d: 5, long: 45, mat: "inox|#D9DCDE" };
  E.cheville = { f: "cheville", en: [0, HB, 0.5], d: 8, long: 40, mat: "plastique|#9AA0A4" };
  E.trou = { f: "trou", en: [0, HB, 0.5], d: 8 };
  E.croix1 = { f: "trait", pts: [[-16, HB, 0.8], [16, HB, 0.8]], l: 1.6, couleur: "#2E3440" };
  E.croix2 = { f: "trait", pts: [[0, HB - 16, 0.8], [0, HB + 16, 0.8]], l: 1.6, couleur: "#2E3440" };
  E.masque = { f: "ruban", pts: [[-55, HB, 1], [55, HB, 1]], l: 50, ep: 0.3, mat: "papier|#E3CF96" };
  E.point = { f: "cordon", pts: [[-0.6, HB, 1], [0.6, HB, 1]], d: 9, mat: "plastique|#F7F7F4" };
  E.pomme = { f: "objet", b: "colonne_douche", k: 1, sur: "sol", tourne: [5.5, -5.3, 0], ancre: [0.5, 0.5, 1], en: [0, 1000 - A, HT - 82] };
  // La douchette sur son coulisseau, et le flexible de la bibliothèque.
  E.coul = { f: "tube", en: [0, 1457, 0], pts: [[0, 1439, W], [0, 1475, W]], d: 34, mat: CH };
  E.coul_b = { f: "tube", en: [0, 1457, 0], pts: [[0, 1457, W], [0, 1457, 112]], d: 19, mat: CH };
  E.d_bague = { f: "tour", sur: "manche", en: [0, 0, 0], mat: CH, profil: [[12, -14], [16, -13], [17, 13], [12, 14]] };
  E.d_manche = { f: "tour", sur: "manche", en: [0, 0, 0], mat: CH, profil: [[8, -20], [10, -18], [11.5, 10], [13, 80], [13.5, 125], [0, 150]] };
  E.d_tete = { f: "tour", sur: "tete", en: [0, 0, 0], mat: CH, profil: [[0, -15], [18, -14.5], [34, -8], [42, 0], [42.5, 6], [40, 9], [37, 9.4]] };
  E.d_face = { f: "tour", sur: "tete", en: [0, 0, 0], mat: "plastique|#6A6D72", profil: [[37.4, 8.6], [36, 9.4], [0, 10]] };
  E.flex = { f: "objet", b: "colonne_douche", k: 0, garde: "^inox", centre: false, sur: "sol", tourne: [0, 0, -21.1], en: [-37.9, 1000 - W - 153.7, M - 34 - 235] };
  var DOUCHETTE = ["d_manche", "d_tete", "d_face", "flex"];
  for (var i = 0; i < 18; i++) { var r = i < 6 ? 13 : 27, t = (i < 6 ? i * 60 : (i - 6) * 30 + 15) * Math.PI / 180; E["pic" + i] = { f: "disque", sur: "tete", en: [r * Math.cos(t), r * Math.sin(t), 9.6], d: 4.4, ep: 1.6, mat: "plastique|#A9ADB1" }; DOUCHETTE.push("pic" + i); }
  // Couper l'eau : la vanne générale, à gauche de la douche.
  E.montee = { f: "tube", en: [-900, 500, 0], pts: [[-900, 0, 36], [-900, 1000, 36]], d: 16, mat: "laiton|#C98A4B" };
  E.vanne = { f: "objet", b: "robinet_machine", k: 0, centre: false, tourne: [0, 0, 150], en: [-900, 1033] };
  E.vanne_m = { f: "objet", b: "robinet_machine", k: 1, centre: false, tourne: [0, 0, 100], en: [-900, 1033] };
  // Ce qui coule.
  E.vide = { f: "jet", en: [0, 1000, 0], d: 14, pts: [[0, M - 44, W], [0, M - 250, W + 3], [0, 70, W + 14]] };
  E.purge = { f: "jet", en: [0, 1000, 0], d: 14, pts: [[0, M - 36, W], [0, M - 250, W + 3], [0, 50, W + 14]] };
  E.rince = { f: "jet", en: [0, 1500, 0], d: 22, pts: [[0, HT - 85, A], [0, 1500, A + 2], [0, 50, A + 4]] };
  [-22, -7, 8, 23].forEach(function (u, k) { E["pluie" + k] = { f: "jet", en: [u, 1500, 0], d: 6, pts: [[u, 1610 + (k % 2) * 14, 170], [u * 1.1, 1545 + (k % 2) * 14, 250], [u * 1.3, 1330, 350], [u * 1.5, 50, 455]] }; });
  // La couverture au fond du receveur, la brosse et le chiffon, les clés, les papiers.
  E.couv = { f: "objet", b: "serpilliere", ech: 1.15, sur: "sol", en: [0, 640, 45] };
  E.brosse = { f: "objet", b: "brosse", sur: "sol", tourne: [180, 0, 0], a: -62, ancre: [0.3, 0.5, 0], en: [-75, 996, M + 6] };
  E.cle_g = { f: "objet", b: "cle_molette", ancre: [0.5, 0.903, 0.5], a: 160, en: [-75, M, 34] };
  E.cle_d = { f: "objet", b: "cle_molette", ancre: [0.5, 0.903, 0.5], a: 160, en: [75, M, 34] };
  E.cle_x = { f: "objet", b: "cle_molette", ancre: [0.5, 0.903, 0.5], a: 20, en: [-75, M, 14] };
  E.sec_g = { f: "boite", en: [-75, M - 38, 5], l: 74, h: 52, ep: 1.2, mat: "papier|#FFFFFF" };
  E.sec_d = { f: "boite", en: [75, M - 38, 5], l: 74, h: 52, ep: 1.2, mat: "papier|#FFFFFF" };
  // Le silicone autour des rosaces, ouvert en bas.
  function arc(u) { var l = []; for (var k = 0; k <= 22; k++) { var t = (215 - 250 * k / 22) * Math.PI / 180; l.push([u + 35 * Math.cos(t), M + 35 * Math.sin(t), 1.5]); } return l; }
  E.sil_g = { f: "cordon", pts: arc(-75), d: 5, mat: "plastique|#F7F7F4" };
  E.sil_d = { f: "cordon", pts: arc(75), d: 5, mat: "plastique|#F7F7F4" };
  E.thermo = { f: "objet", b: "thermometre_cuisine", centre: false, tourne: [0, 0, -9], en: [118, 1352, 350], cache: true };
  // La console et ce que l'on a acheté ; la colonne neuve attend contre le mur.
  var C = 1150;
  E.console_g = { f: "boite", en: [C - 436, 425], l: 28, h: 850, ep: 330, mat: "chene|#C9A77A" };
  E.console_d = { f: "boite", en: [C + 436, 425], l: 28, h: 850, ep: 330, mat: "chene|#C9A77A" };
  E.console = { f: "boite", en: [C, 864], l: 900, h: 28, ep: 340, r: 2, mat: "chene|#C9A77A" };
  E.neuve = { f: "objet", b: "colonne_douche", sur: "sol", tourne: [0, 0, 16], ancre: [0.5, 1, 0], en: [590, 999] };
  function surC(n, e) { e.f = e.f || "objet"; e.sur = "sol"; e.en = [e.en[0], e.en[1], ZC]; E[n] = e; }
  surC("exc_t", { b: "excentriques", en: [800, 720] });
  surC("ptfe_t", { b: "ruban_ptfe", en: [900, 700] });
  surC("joints_t", { b: "joints", en: [1100, 715] });
  surC("chev_t", { b: "chevilles", ech: 0.8, en: [1230, 740] });
  surC("sili_t", { b: "silicone", k: 0, en: [1500, 900] });
  surC("chif_t", { b: "chiffon", ech: 0.6, en: [1350, 880] });
  surC("lun_t", { b: "lunettes", en: [1450, 740] });
  // La notice : le schéma d'une colonne, sans un mot.
  var N0 = [1000, 862], NOTICE = ["notice"];
  E.notice = { f: "boite", sur: "sol", en: [N0[0], N0[1], ZC], l: 170, h: 230, ep: 0.8, mat: "papier|#FFFFFF" };
  [[[-34, -62], [34, -62], 5], [[-10, -62], [-10, 78], 2.4], [[-10, 78], [34, 78], 2.4], [[34, 78], [34, 66], 2.4], [[10, 64], [58, 64], 4], [[-22, 48], [-10, 48], 2.4], [[-62, -62], [-62, 100], 1], [[-68, -62], [-56, -62], 1], [[-68, 100], [-56, 100], 1], [[-24, -84], [24, -84], 1], [[-24, -90], [-24, -78], 1], [[24, -90], [24, -78], 1]].forEach(function (c, i) {
    E["nt" + i] = { f: "tube", sur: "sol", en: [N0[0], N0[1], 0], pts: [[N0[0] + c[0][0], N0[1] + c[0][1], ZC + 0.9], [N0[0] + c[1][0], N0[1] + c[1][1], ZC + 0.9]], d: c[2], mat: "mat|#3A3F48" }; NOTICE.push("nt" + i);
  });

  var P = { g: "attendre", duree: 0.2 };
  Film.definir("colonne-douche", {
    titre: "Remplacer une colonne de douche",
    lieu: { sorte: "piece", mur: "mur|#D3D7D5", sol: "carrelage|#C9C4BA", sans_plinthe: true, supports: {
      manche: { o: [0, -112, 1457], u: [1, 0, 0], v: [0, 0.9613, 0.2756], vue: [-20, 10] },
      tete: { o: [0, -157.5, 1615.6], u: [1, 0, 0], v: [0, -0.2756, 0.9613], vue: [-20, 10] }
    } },
    elements: E,
    etapes: [
      { titre: "Mesurer et vérifier", gestes: [
        { g: "cadre", vers: [250, 1120, 200], large: 2400, el: 14, duree: 0.1 },
        { g: "attendre", duree: 1.6 },
        { g: "cadre", vers: [0, M + 20, 60], large: 420, az: -16, el: 22 },
        { g: "controler", avec: "metre", en: [0, M + 26, 66], long: 150, angle: 0, duree: 2.4, dit: "Mesure l'écartement entre les axes de l'ancien mitigeur." },
        P,
        { g: "cadre", vers: [0, 1760, 60], large: 1500, az: -20, el: 6 },
        { g: "controler", avec: "metre", en: [0, 1800, 8], long: 1390, angle: 90, duree: 2.4, dit: "Mesure du mitigeur au plafond." },
        P,
        { g: "cadre", sur: "sol", vers: [900, 850, ZC + 20], large: 620, az: -12, el: 42 },
        { g: "attendre", duree: 4, dit: "Compare avec le schéma de la notice." },
        { g: "cadre", vers: [0, 2060, 30], large: 760, az: -22, el: -4 },
        { g: "suivre", avec: "detecteur", sur: "mur", pts: [[-130, HB, 0.5], [120, HB, 0.5], [0, HB + 70, 0.5]], duree: 4, dit: "Passe le détecteur là où ira la fixation haute." },
        P,
        { g: "cadre", vers: [-250, 1500, 60], large: 1900, az: -10, el: 8 },
        { g: "attendre", duree: 1 }
      ] },
      { titre: "Couper l'eau et déposer", gestes: [
        { g: "cadre", vers: [-900, 1025, 40], large: 330, az: 4 },
        { g: "tourner", quoi: "vanne_m", angle: 90, duree: 2.4, dit: "Ferme l'eau et ouvre le mitigeur pour vider." },
        { g: "cadre", vers: [0, 960, 60], large: 620, az: -24, el: 14 },
        { g: "changer", quoi: CROIX, penche: [80, 0, 0], duree: 1.2, lent: true },
        { g: "couler", quoi: "vide", duree: 2.6 },
        { g: "cadre", vers: [0, 600, 200], large: 1500, az: -20, el: 26 },
        { g: "poser", quoi: "couv", de: [0, -300, 260], duree: 1.6, dit: "Protège le receveur avec une couverture pliée." },
        { g: "cadre", vers: [0, M + 40, 40], large: 440, az: -24, el: 34 },
        { g: "poser", quoi: "cle_g", de: [-90, 160, 120], duree: 1.2, dit: "Dévisse les deux écrous en alternant." },
        { g: "tourner", quoi: "cle_g", angle: 50, duree: 1.8 },
        { g: "retirer", quoi: "cle_g", vers: [-60, 200, 120], duree: 0.8 },
        { g: "poser", quoi: "cle_d", de: [60, 200, 120], duree: 1 },
        { g: "tourner", quoi: "cle_d", angle: 50, duree: 1.8 },
        { g: "retirer", quoi: "cle_d", vers: [90, 160, 120], duree: 0.8 },
        { g: "cadre", vers: [0, M, 60], large: 620, az: -24, el: 20 },
        { g: "changer", quoi: ANCIEN, pos: [60, -160, 420], alpha: 0, duree: 1.8 },
        { g: "changer", quoi: VR, pos: [0, -100, 200], alpha: 0, duree: 1 },
        { g: "poser", quoi: "cle_x", de: [-120, -100, 120], duree: 1, dit: "Dévisse les raccords excentrés du mur." },
        { g: "tourner", quoi: "cle_x", angle: 60, duree: 1.6 },
        { g: "retirer", quoi: "cle_x", vers: [-120, -120, 120], duree: 0.8 },
        { g: "changer", quoi: VX, pos: [0, 0, 160], alpha: 0, duree: 1.4 },
        { g: "cadre", vers: [-30, M, 20], large: 280, az: -28, el: 14 },
        { g: "poser", quoi: "brosse", de: [-120, -160, 80], duree: 1.2, dit: "Nettoie les filetages dans le mur, sans pousser le tartre dedans." },
        { g: "changer", quoi: "brosse", pos: [10, 0, -10], duree: 0.6 },
        { g: "changer", quoi: "brosse", pos: [-6, 0, 6], duree: 0.6 },
        { g: "retirer", quoi: "tartre_g", vers: [0, -40, 20], duree: 0.5 },
        { g: "changer", quoi: "brosse", pos: [150, 0, 0], duree: 0.8 },
        { g: "changer", quoi: "brosse", pos: [160, 0, -10], duree: 0.6 },
        { g: "retirer", quoi: "tartre_d", vers: [0, -40, 20], duree: 0.5 },
        { g: "retirer", quoi: "brosse", vers: [260, -160, 80], duree: 1 }
      ] },
      { titre: "Poser les raccords excentrés", gestes: [
        { g: "cadre", vers: [-75, M + 14, 110], large: 260, az: -44, el: 14 },
        { g: "poser", quoi: "x_g", de: [-60, -120, 200], jusqu: [0, 0, 110], duree: 1.4 },
        { g: "poser", quoi: ["rouleau", "brin"], ensemble: true, de: [-90, 60, 190], jusqu: [0, 0, 110], duree: 1.2, dit: "Enroule le ruban dans le sens du vissage, sur la partie qui entre dans le mur." },
        { g: "changer", quoi: ["rouleau", "brin"], penche: [0, 0, -720], duree: 2.6, lent: true },
        { g: "poser", quoi: "ptfe1", de: [0, 0, 110], jusqu: [0, 0, 110], duree: 0.02 },
        { g: "changer", quoi: ["rouleau", "brin"], penche: [0, 0, -2160], pos: [0, 0, 118], duree: 2.4 },
        { g: "poser", quoi: "ptfe2", de: [0, 0, 110], jusqu: [0, 0, 110], duree: 0.02 },
        { g: "changer", quoi: ["brin", "rouleau"], pos: [-90, 60, 200], alpha: 0, duree: 1 },
        { g: "cadre", vers: [-20, M, 50], large: 360, az: -36, el: 20 },
        { g: "poser", quoi: ["x_g", "ptfe1", "ptfe2"], ensemble: true, de: [0, 0, 110], duree: 1.6, dit: "Visse à la main, puis serre à la clé sans dépasser." },
        { g: "poser", quoi: ["x_d", "ptfe3"], ensemble: true, de: [0, 0, 130], duree: 1.4 },
        { g: "poser", quoi: "cle_x", de: [-120, -100, 120], duree: 1 },
        { g: "tourner", quoi: "cle_x", angle: -60, duree: 1.8 },
        { g: "retirer", quoi: "cle_x", vers: [-120, -120, 120], duree: 0.8 },
        { g: "cadre", vers: [0, M + 10, 40], large: 460, az: -14, el: 30 },
        { g: "controler", avec: "metre", en: [0, M - 24, 42], long: 150, angle: 0, duree: 2, dit: "Règle l'écartement à 150 mm et le niveau." },
        { g: "controler", avec: "niveau", en: [0, M + 42, 30], angle: 7, duree: 2 },
        P,
        { g: "cadre", vers: [0, M, 20], large: 360, az: -8, el: 62 },
        { g: "attendre", duree: 2, dit: "Vérifie que les deux raccords dépassent de la même longueur." },
        { g: "cadre", vers: [0, M, 20], large: 380, az: -26, el: 18 },
        { g: "poser", quoi: RO, ensemble: true, de: [0, 0, 110], duree: 1.4, dit: "Visse les rosaces." },
        { g: "attendre", duree: 0.8 }
      ] },
      { titre: "Raccorder et éprouver", gestes: [
        { g: "cadre", vers: [XC, 905, 200], large: 460, az: -14, el: 46 },
        { g: "changer", quoi: NOTICE.concat(["exc_t", "neuve"]), pos: [0, 0, 0], alpha: 0, duree: 0.05 },
        { g: "poser", quoi: MT, ensemble: true, de: [0, -160, 160], duree: 1.2 },
        { g: "poser", quoi: ["jo_g", "jo_gf"], ensemble: true, de: [-50, -60, 90], duree: 1.2, dit: "Pose un joint neuf dans chaque écrou et visse à la main." },
        { g: "poser", quoi: ["jo_d", "jo_df"], ensemble: true, de: [-50, -60, 90], duree: 1.2 },
        { g: "attendre", duree: 0.5 },
        { g: "changer", quoi: MT.concat(["jo_g", "jo_gf", "jo_d", "jo_df"]), pos: [-200, 0, 140], alpha: 0, duree: 1.2 },
        { g: "cadre", vers: [0, M + 20, 50], large: 460, az: -24, el: 32 },
        { g: "poser", quoi: MI, ensemble: true, de: [60, -20, 200], duree: 1.6, dit: "Vérifie : chaud à gauche, froid à droite." },
        { g: "poser", quoi: "cle_g", de: [-90, 160, 120], duree: 1.2, dit: "Serre d'un quart de tour, en alternant." },
        { g: "tourner", quoi: "cle_g", angle: -90, duree: 2 },
        { g: "retirer", quoi: "cle_g", vers: [-60, 200, 120], duree: 0.8 },
        { g: "poser", quoi: "cle_d", de: [60, 200, 120], duree: 1 },
        { g: "tourner", quoi: "cle_d", angle: -90, duree: 2 },
        { g: "retirer", quoi: "cle_d", vers: [90, 160, 120], duree: 0.8 },
        { g: "retirer", quoi: "couv", vers: [0, -300, 200], duree: 0.4 },
        { g: "cadre", vers: [-900, 1025, 40], large: 330, az: 4 },
        { g: "tourner", quoi: "vanne_m", angle: -90, duree: 2.4, dit: "Ouvre l'eau, purge l'air, puis referme le mitigeur." },
        { g: "cadre", vers: [0, 900, 100], large: 900, az: -24, el: 14 },
        { g: "couler", quoi: "purge", duree: 3 },
        { g: "cadre", vers: [-20, M - 10, 30], large: 380, az: -30, el: -14 },
        { g: "poser", quoi: "sec_g", de: [-80, -60, 30], duree: 1.4, dit: "Passe un papier sec derrière chaque rosace, tout de suite puis après dix minutes." },
        { g: "poser", quoi: "sec_d", de: [80, -60, 30], duree: 1.4 },
        { g: "attendre", duree: 1.6 },
        { g: "changer", quoi: ["sec_g", "sec_d"], pos: [0, -120, 60], alpha: 0, duree: 1 }
      ] },
      { titre: "Fixer la barre", gestes: [
        { g: "cadre", vers: [0, 1600, 100], large: 1300, az: -26, el: 6 },
        { g: "poser", quoi: "barre", de: [0, 300, 0], duree: 1.8, dit: "Emboîte la barre et règle-la d'aplomb." },
        { g: "cadre", vers: [0, 1560, 60], large: 700, az: -26, el: 8 },
        { g: "controler", avec: "niveau", en: [0, 1560, W + 12], angle: 97, duree: 1.4 },
        P,
        { g: "cadre", vers: [0, HB, 20], large: 300, az: -34, el: 8 },
        { g: "tracer", quoi: "croix1", duree: 0.9, dit: "Trace le trou, colle un ruban dessus." },
        { g: "tracer", quoi: "croix2", duree: 0.7 },
        P,
        { g: "retirer", quoi: "barre", vers: [0, 320, 60], duree: 1.2 },
        { g: "changer", quoi: "masque", part: 1, duree: 1 },
        { g: "suivre", avec: "detecteur", sur: "mur", pts: [[-60, HB, 1.4], [50, HB, 1.4]], duree: 1.4, dit: "Contrôle au détecteur." },
        P,
        { g: "percer", quoi: "trou", avec: "perceuse", prof: 45, duree: 2, dit: "Perce le carreau sans percussion, à petite vitesse, foret mouillé." },
        P,
        { g: "retirer", quoi: "masque", vers: [-60, -60, 60], duree: 0.8 },
        { g: "cordon", quoi: "point", duree: 0.8, dit: "Remplis le trou de silicone, enfonce la cheville et visse le support." },
        P,
        { g: "enfoncer", quoi: "cheville", avec: "marteau", coups: 2 },
        { g: "poser", quoi: "platine", de: [40, -60, 60], duree: 1 },
        { g: "visser", quoi: "vis", avec: "tournevis", duree: 1 },
        P,
        { g: "cadre", vers: [0, 1640, 120], large: 1200, az: -26, el: 6 },
        { g: "poser", quoi: ["barre", "bague", "bras"], ensemble: true, de: [0, 260, 0], duree: 1.8 },
        { g: "attendre", duree: 1 }
      ] },
      { titre: "Finir et régler", gestes: [
        { g: "cadre", vers: [80, 1090, 250], large: 1900, az: -28, el: 8 },
        { g: "couler", quoi: "rince", duree: 5, dit: "Fais couler deux minutes sans la pomme, pour chasser les grains." },
        { g: "cadre", vers: [0, 1800, 260], large: 1100, az: -30, el: 2 },
        { g: "poser", quoi: "pomme", de: [0, -200, -260], duree: 1.6, dit: "Monte la pomme et la douchette avec leurs joints." },
        { g: "poser", quoi: ["coul", "coul_b", "d_bague"].concat(DOUCHETTE), ensemble: true, de: [260, 0, 0], duree: 1.6 },
        { g: "cadre", vers: [100, M + 10, 80], large: 300, az: -14, el: 16 },
        { g: "changer", quoi: "n_butee", penche: [-50, 0, 0], duree: 1.6, lent: true, dit: "Vérifie la température à 38 °C et la butée de sécurité." },
        { g: "cadre", vers: [70, 1400, 300], large: 520, az: -26, el: 14 },
        { g: "poser", quoi: "thermo", de: [200, -60, 60], duree: 1.2 },
        { g: "couler", quoi: ["pluie0", "pluie1", "pluie2", "pluie3"], duree: 5 },
        { g: "retirer", quoi: "thermo", vers: [240, -60, 60], duree: 1 },
        { g: "cadre", vers: [0, M + 8, 10], large: 330, az: -20, el: 36 },
        { g: "cordon", quoi: "sil_g", duree: 2.6, dit: "Pose le silicone autour des rosaces, sauf en bas." },
        { g: "cordon", quoi: "sil_d", duree: 2.6 },
        P,
        { g: "cadre", vers: [100, 1350, 200], large: 2000, az: -24, el: 8 },
        { g: "attendre", duree: 3, dit: "Attends 24 h avant la première douche." }
      ] }
    ]
  });
})();
