// Film du tutoriel « Construire une étagère en bois » : quatre montants de 45 × 45 × 1200, quatre tablettes de 800 × 250 × 27 (plus de 18 mm : la portée fait 80 cm). Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, SAPIN = "resineux|#D9B98A", PANNEAU = "chenefil|#D8BC8E", ACIER = "acier|#A9ADB1", VIS = "laiton|#C9A64B";
  var T = 27, H = [74, 438, 802, 1166];       // l'épaisseur des tablettes, la hauteur de leur milieu
  var XM = 1450, VB = 747;                    // l'étagère : son milieu en u ; son pied sur le sol quand elle est couchée, le haut vers soi
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }

  // ------------------------------------------------------------ sur l'établi : le dessin, les montants à couper, le matériel
  E.feuille = { f: "boite", sur: "etabli", en: [-560, 110], l: 297, h: 420, ep: 0.6, mat: "papier|#F7F5EE" };
  function trait(n, pts) { E[n] = { f: "trait", sur: "etabli", pts: pts.map(function (p) { return [p[0] - 560, p[1] + 110, 0.8]; }), l: 1.8 }; }
  trait("plan", [[-90, -100], [50, -100], [50, 89], [-90, 89], [-90, -100]]);
  trait("plan_t1", [[-90, -88], [50, -88]]);
  trait("plan_t2", [[-90, -31], [50, -31]]);
  trait("plan_t3", [[-90, 26], [50, 26]]);
  trait("liste1", [[80, 80], [128, 80]]); trait("liste2", [[80, 62], [120, 62]]); trait("liste3", [[80, 44], [125, 44]]);
  E.lunettes = { f: "objet", b: "lunettes", sur: "etabli", en: [-690, -210] };
  E.grain80 = { f: "boite", sur: "etabli", en: [640, 200], l: 230, h: 280, ep: 1, a: 8, mat: "mat|#7B4632" };
  E.grain120 = { f: "boite", sur: "etabli", en: [600, 190, 1], l: 230, h: 280, ep: 1, a: -10, mat: "mat|#9A6A4C" };
  // les quatre tasseaux, deux sur deux au bord de l'établi : la longueur gardée et la chute qui dépasse du bout
  var montants = [], chutes = [];
  [[-327.5, 0], [-282.5, 0], [-327.5, 45], [-282.5, 45]].forEach(function (c, i) {
    E["m" + i] = { f: "boite", sur: "etabli", en: [250, c[0], c[1]], l: 1200, h: 45, ep: 45, mat: SAPIN }; montants.push("m" + i);
    E["chute" + i] = { f: "boite", sur: "sol", en: [900, 520 + c[0], 900 + c[1]], l: 100, h: 45, ep: 45, mat: SAPIN }; chutes.push("chute" + i);
  });
  // (ce qui touche le bout de l'établi se place depuis le sol : v = 520 + celui de l'établi, w = 900 + le sien)
  E.trait_dessus = { f: "trait", sur: "sol", pts: [[850, 170, 990.2], [850, 260, 990.2]], l: 1.8 };
  E.trait_face = { f: "trait", pts: [[850, 990, 830.2], [850, 900, 830.2]], l: 1.8 };
  // l'équerre à plat, son talon contre la face avant des tasseaux
  E.eq1 = { f: "objet", b: "equerre_menuisier", sur: "etabli", en: [781, -250, 93], tourne: [90, 90, 12.4], ancre: [0.5, 0.5, 0.5] };
  E.eq2 = { f: "objet", b: "equerre_menuisier", sur: "etabli", en: [19, -252, 52], tourne: [90, 90, 12.4], ancre: [0.5, 0.5, 0.5] };
  [80, 520].forEach(function (u, i) { E["serre" + (i + 1)] = { f: "objet", b: "serre_joint", k: 1, sur: "etabli", en: [u, -330, 14], tourne: [0, 180, -30.3], ech: 0.75 }; });
  // les repères des tablettes, tracés sur les quatre montants posés côte à côte
  var reperes = [];
  H.forEach(function (h, i) { E["repere" + i] = { f: "trait", sur: "sol", pts: [[h - 350, 170, 945.2], [h - 350, 350, 945.2]], l: 1.8 }; reperes.push("repere" + i); });
  // la tablette que l'on ponce : le bois brut s'éclaircit sous la cale
  E.brute = { f: "zone", sur: "etabli", en: [0, 40, T + 0.2], l: 800, h: 250, ep: 0.2, net: true, mat: "chenefil|#B8946A", fait: true };

  // ------------------------------------------------------------ au sol : les panneaux achetés
  var pile = [];
  for (var i = 0; i < 3; i++) { E["pile" + i] = { f: "boite", sur: "sol", en: [-1450, 420, i * T], l: 800, h: 250, ep: T, mat: PANNEAU }; pile.push("pile" + i); }
  E.tablette = { f: "boite", sur: "etabli", en: [0, 40], l: 800, h: 250, ep: T, mat: PANNEAU };
  E.fond_sol = { f: "boite", sur: "sol", en: [-1450, -400, 0], l: 890, h: 1200, ep: 3, mat: "mat|#DCD2BE" };
  E.vis_boite = { f: "objet", b: "vis_bois", sur: "sol", en: [820, -640] };
  E.forets = { f: "objet", b: "forets_bois", sur: "sol", en: [780, -480] };
  E.fraisoir = { f: "objet", b: "fraisoir", sur: "sol", en: [880, -540] };

  // ------------------------------------------------------------ l'étagère couchée face au sol, puis relevée d'une pièce, dos au mur
  var couche = [], tablettes = [], debout = [];
  function piece(n, e) { E[n] = e; e.pivot = [XM - e.en[0], VB - e.en[1], -(e.en[2] || 0)]; debout.push(n); }
  [[-422.5, 0], [422.5, 0], [-422.5, 205], [422.5, 205]].forEach(function (c, i) { piece("b_m" + i, { f: "boite", sur: "sol", en: [XM + c[0], VB - 600, c[1]], l: 45, h: 1200, ep: 45, mat: SAPIN, fil: true }); });
  H.forEach(function (h, i) { piece("b_t" + i, { f: "boite", sur: "sol", en: [XM, VB - h, 0], l: 800, h: T, ep: 250, mat: PANNEAU }); tablettes.push("b_t" + i); });
  piece("fond", { f: "boite", sur: "sol", en: [XM, VB - 600, 250], l: 890, h: 1200, ep: 3, mat: "mat|#DCD2BE" });
  // la liaison montrée : la tablette du haut, sur le montant arrière gauche (avant-trous, fraisures, vis)
  var UJ = 1000 - VB, autres = [], vis_fond = [];
  [216, 239].forEach(function (w, j) {
    E["avant" + j] = { f: "trou", sur: "joue", en: [UJ + H[3], w, 0.3], d: 3 };
    E["fraise" + j] = { f: "trou", sur: "joue", en: [UJ + H[3], w, 0.4], d: 8 };
    E["vis" + j] = { f: "vis", sur: "joue", en: [UJ + H[3], w, 0.5], d: 4.5, long: 80, mat: VIS };
    [0, 1, 2].forEach(function (i) { E["vis" + i + "_" + j] = { f: "vis", sur: "joue", en: [UJ + H[i], w, 0.5], d: 4.5, long: 80, mat: VIS }; autres.push("vis" + i + "_" + j); });
  });
  [11, 34].forEach(function (w, j) { H.forEach(function (h, i) { E["visb" + i + "_" + j] = { f: "vis", sur: "joue", en: [UJ + h, w, 0.5], d: 4.5, long: 80, mat: VIS }; autres.push("visb" + i + "_" + j); }); });
  [1180, 790, 400, 20].forEach(function (h, i) { [-422.5, 422.5].forEach(function (du, j) { E["vf" + i + j] = { f: "vis", sur: "sol", en: [XM + du, VB - h, 253.3], d: 5, long: 20, mat: VIS }; vis_fond.push("vf" + i + j); }); });
  // l'équerre dans l'angle de la tablette et du montant
  E.eq3 = { f: "objet", b: "equerre_menuisier", sur: "sol", en: [XM - 331, VB - H[3] + T / 2 + 143, 250.5], tourne: [-90, -90, 12.4], ancre: [0.5, 0.5, 0.5] };
  // l'équerre anti-bascule sous la tablette du haut : une aile sous la tablette, l'autre contre le fond, vissée dans le mur
  E.anti_bascule = { f: "objet", b: "equerres_fixation", k: 1, sur: "sol", en: [XM, 997, H[3] - T / 2], tourne: [0, 180, 0], ancre: [0.5, 1, 1] };
  E.trou_mur = { f: "trou", en: [XM, H[3] - T / 2 - 30, 5.5], d: 6 };
  E.cheville = { f: "cheville", en: [XM, H[3] - T / 2 - 30, 5.5], d: 6, long: 30 };
  E.vis_mur = { f: "vis", en: [XM, H[3] - T / 2 - 30, 7], d: 4.5, long: 35, mat: ACIER };
  E.vis_haut = { f: "vis", sur: "plafond", en: [XM, -970, 2500 - H[3] + T / 2 + 3], d: 4.5, long: 15, mat: ACIER };

  var etapes = [
    { titre: "Dessiner", gestes: [
      g("cadre", { sur: "etabli", vers: [-540, 100, 0], large: 520, el: 54 }),
      g("tracer", { quoi: "plan", duree: 4.5, dit: "Note largeur, profondeur, hauteur." }),
      g("tracer", { quoi: "plan_t1", dit: "Choisis l'écart des tablettes d'après ce que tu ranges, épaisseur des tablettes comprise." }),
      g("tracer", { quoi: "plan_t2" }),
      g("tracer", { quoi: "plan_t3" }),
      g("tracer", { quoi: "liste1", dit: "Dresse la liste des coupes." }),
      g("tracer", { quoi: "liste2" }),
      g("tracer", { quoi: "liste3" })
    ] },
    { titre: "Couper", gestes: [
      g("cadre", { sur: "etabli", vers: [790, -290, 70], large: 520, el: 38 }),
      g("poser", { quoi: "eq1", de: [0, -160, 60], dit: "Trace à l'équerre, sur deux faces." }),
      g("tracer", { quoi: "trait_dessus" }),
      g("retirer", { quoi: "eq1", vers: [-120, -160, 80], duree: 1 }),
      g("tracer", { quoi: "trait_face" }),
      g("attendre", { duree: 0.2 }),
      g("cadre", { sur: "etabli", vers: [480, -300, 60], large: 1000, el: 34 }),
      g("poser", { quoi: ["serre1", "serre2"], ensemble: true, de: [0, 0, 200], dit: "Serre ensemble les pièces de même longueur et coupe-les d'un coup." }),
      g("cadre", { sur: "etabli", vers: [830, -300, 50], large: 760, az: 46, el: 26 }),
      g("couper", { avec: "scie", sur: "etabli", pts: [[853, -362, 96], [853, -250, 2]], duree: 6, dit: "Scie du côté chute du trait. Laisse la scie travailler, sans appuyer." }),
      g("changer", { quoi: chutes, depl: [40, 0, -500], alpha: 0, duree: 0.8 }),
      g("attendre", { duree: 0.2 }),
      g("retirer", { quoi: ["serre1", "serre2"], vers: [0, 0, 200], duree: 0.8 })
    ] },
    { titre: "Poncer", gestes: [
      g("cadre", { sur: "etabli", vers: [0, 20, 20], large: 950, el: 46 }),
      g("poncer", { avec: "cale", quoi: "brute", retire: true, sens: "u", tours: 1, dit: "Ponce dans le sens du fil, grain 80 puis 120." }),
      g("cadre", { sur: "etabli", vers: [0, -60, 20], large: 800, el: 40 }),
      g("suivre", { avec: "cale", sur: "etabli", pts: [[-370, -87, T + 2], [370, -87, T + 2]], incl: 38, duree: 5, dit: "Casse toutes les arêtes." })
    ] },
    { titre: "Pré-percer et visser", gestes: [
      g("cadre", { sur: "etabli", vers: [90, -240, 45], large: 900, el: 46 }),
      g("changer", { quoi: ["trait_dessus", "trait_face"], alpha: 0, duree: 0.05 }),
      g("changer", { quoi: ["m2", "m3"], depl: [0, 90, -45], duree: 1.6 }),
      g("cadre", { sur: "etabli", vers: [70, -260, 45], large: 560, el: 48 }),
      g("poser", { quoi: "eq2", de: [0, -160, 60] }),
      g("tracer", { quoi: "repere1", dit: "Trace la place des tablettes sur les quatre montants en même temps." }),
      g("retirer", { quoi: "eq2", vers: [-120, -160, 80], duree: 1 }),
      g("attendre", { duree: 0.2 }),
      g("poser", { quoi: ["repere0", "repere2", "repere3"], ensemble: true, duree: 0.6 }),
      g("cadre", { sur: "sol", vers: [XM, 130, 130], large: 1500, az: -30, el: 40 }),
      g("changer", { quoi: montants.concat(reperes), alpha: 0, duree: 0.1 }),
      g("poser", { quoi: ["b_m0", "b_m1"], ensemble: true, de: [0, 0, 200], duree: 1.2 }),
      g("poser", { quoi: tablettes, ensemble: true, de: [0, 0, 250], duree: 1.2 }),
      g("poser", { quoi: ["b_m2", "b_m3"], ensemble: true, de: [0, 0, 200], duree: 1.2 }),
      g("cadre", { sur: "joue", vers: [UJ + H[3], 180, 60], large: 520, az: -48, el: 20 }),
      g("percer", { quoi: ["avant0", "avant1"], avec: "perceuse", prof: 70, duree: 2.2, dit: "Pré-perce à environ les deux tiers du diamètre de la vis, puis fraise." }),
      g("percer", { quoi: ["fraise0", "fraise1"], avec: "perceuse", prof: 4, duree: 1 }),
      g("visser", { quoi: ["vis0", "vis1"], avec: "perceuse", dit: "Deux vis par liaison, contrôle à l'équerre à chaque tablette." }),
      g("attendre", { duree: 0.2 }),
      g("cadre", { sur: "sol", vers: [XM - 260, VB - H[3] + 120, 250], large: 700, az: -30, el: 50 }),
      g("poser", { quoi: "eq3", de: [0, 0, 160], duree: 1.8 }),
      g("montrer", { quoi: autres, ensemble: true, duree: 0.4 }),
      g("attendre", { duree: 1.6 }),
      g("retirer", { quoi: "eq3", vers: [0, 0, 200], duree: 0.8 })
    ] },
    { titre: "Contreventer et fixer", gestes: [
      g("cadre", { sur: "sol", vers: [XM, 130, 180], large: 1500, az: -28, el: 44 }),
      g("poser", { quoi: "fond", de: [-200, -200, 400], duree: 2, dit: "Visse un fond ou une diagonale à l'arrière." }),
      g("cadre", { sur: "sol", vers: [XM - 330, -350, 280], large: 560, az: -28, el: 42 }),
      g("visser", { quoi: "vf00", avec: "perceuse" }),
      g("attendre", { duree: 0.2 }),
      g("cadre", { sur: "sol", vers: [XM, 60, 250], large: 1400, az: -28, el: 46 }),
      g("montrer", { quoi: vis_fond.slice(1), ensemble: true }),
      g("cadre", { sur: "sol", vers: [XM, 450, 540], large: 1900, az: -16, el: 18 }),
      g("changer", { quoi: vis_fond.concat(autres, ["vis0", "vis1", "avant0", "avant1", "fraise0", "fraise1"]), alpha: 0, duree: 0.1 }),
      g("changer", { quoi: debout, penche: [-90, 0, 0], duree: 3.4 }),
      g("cadre", { vers: [XM + 20, 1080, 120], large: 480, az: -36, el: -4 }),
      g("poser", { quoi: "anti_bascule", de: [0, -200, -60], dit: "Fixe le haut au mur." }),
      g("percer", { quoi: "trou_mur", avec: "perceuse", prof: 34 }),
      g("attendre", { duree: 0.2 }),
      g("poser", { quoi: "cheville", de: [0, 0, 90], duree: 1.8 }),
      g("visser", { quoi: "vis_mur", avec: "perceuse" }),
      g("visser", { quoi: "vis_haut", avec: "tournevis_cruciforme" }),
      g("attendre", { duree: 0.2 }),
      g("cadre", { vers: [XM, 640, 150], large: 1550, az: 5, el: 10 }),
      g("attendre", { duree: 1.6 })
    ] }
  ];

  Film.definir("etagere-bois", {
    titre: "Construire une étagère en bois",
    lieu: { sorte: "piece", larg: 4400, mur: "mur|#DDE1DA", sol: "chene|#B98A58", sans_plinthe: true,
      // le côté gauche de l'étagère couchée : u vers soi depuis le mur, v la hauteur
      supports: { joue: { o: [1005, 0, 0], u: [0, -1, 0], v: [0, 0, 1], w: [-1, 0, 0], main: [0.34, -0.94], vue: [-50, 18] } } },
    elements: E,
    etapes: etapes
  });
})();
