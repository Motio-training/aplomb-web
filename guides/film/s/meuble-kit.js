// Film du tutoriel « Monter un meuble en kit et le fixer » : une bibliothèque de 80 × 200 × 30 cm. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, BOIS = "chenefil|#D8BC8E", KRAFT = "papier|#B58E5C", ACIER = "acier|#A9ADB1";
  var Z = 5;                                 // l'épaisseur du carton de travail
  var TRAV = [691, 30, -630, -1291];        // bas, deux tablettes, haut : leur place le long du meuble couché, le bas vers le mur
  // Le meuble est monté sur le flanc, basculé face contre le carton pour clouer le fond, puis relevé dos au mur :
  // les deux mouvements tournent autour du même coin, donné à chaque pièce par son « pivot ».
  var COIN = [-400, 700, Z];
  function pivote(n) { var p = E[n].en; E[n].pivot = [COIN[0] - p[0], COIN[1] - p[1], COIN[2] - (p[2] || 0)]; }
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }

  // ------------------------------------------------------------ le colis, les bols, le matériel
  E.colis = { f: "boite", sur: "sol", en: [0, 660], l: 560, h: 600, ep: 150, r: 6, mat: KRAFT };
  E.adhesif = { f: "boite", sur: "sol", en: [0, 660, 150], l: 50, h: 600, ep: 0.5, mat: "plastique|#8E6B3E" };
  E.kit = { f: "objet", b: "meuble_kit", sur: "sol", en: [0, 150], cache: true };
  E.bol1 = { f: "objet", b: "bassine", sur: "sol", en: [760, -620], ech: 0.4 };
  E.bol2 = { f: "objet", b: "bassine", sur: "sol", en: [980, -620], ech: 0.4 };
  E.tourillons = { f: "objet", b: "tourillons", sur: "sol", en: [760, -620, 8] };
  E.visserie = { f: "objet", b: "vis_bois", sur: "sol", en: [980, -620, 8] };
  E.colle = { f: "objet", b: "colle_bois", sur: "sol", en: [-1000, -760] };
  E.cale1 = { f: "objet", b: "cales_bois", k: 0, sur: "sol", en: [-1300, -620], tourne: [0, 0, -112] };
  E.cale2 = { f: "objet", b: "cales_bois", k: 1, sur: "sol", en: [-1380, -480], tourne: [0, 0, -112] };

  // ------------------------------------------------------------ le montage à plat, sur le carton
  E.carton = { f: "boite", sur: "sol", en: [-150, -250], l: 1300, h: 2260, ep: Z, mat: KRAFT };
  E.cote_a = { f: "boite", sur: "sol", en: [-550, -300, Z], l: 300, h: 2000, ep: 18, mat: BOIS, fil: true };
  E.cote_b = { f: "boite", sur: "sol", en: [-550, -300, Z + 782], l: 300, h: 2000, ep: 18, mat: BOIS, fil: true };
  var trous = [], tourillons = [], traverses = [], vis = [];
  TRAV.forEach(function (v, i) {
    E["trav" + i] = { f: "boite", sur: "sol", en: [-550, v, Z + 18], l: 300, h: 18, ep: 764, mat: BOIS }; traverses.push("trav" + i);
    [-90, 90].forEach(function (du, j) {
      var n = i + "" + j;
      E["trou" + n] = { f: "trou", sur: "sol", en: [-550 + du, v, Z + 18.2], d: 8, cache: true }; trous.push("trou" + n);
      E["tou" + n] = { f: "cheville", sur: "sol", en: [-550 + du, v, Z + 38], d: 8, long: 32, mat: "resineux|#DDBF8F" }; tourillons.push("tou" + n);
      E["vis" + n] = { f: "vis", sur: "sol", en: [-550 + du, v, Z + 800], d: 7, long: 50, mat: ACIER }; vis.push("vis" + n);
    });
  });
  E.goutte = { f: "pate", sur: "sol", en: [-640, -1291, Z + 18.3], d: 16, ep: 2, mat: "laque|#F6F1DF" };
  // le fond, rangé debout derrière le meuble sur le flanc : il suit les mêmes bascules que lui
  E.fond = { f: "boite", sur: "sol", en: [-701.5, -300, Z + 2], l: 3, h: 1996, ep: 796, mat: "mat|#E6DECD", cache: true };
  var caisson = ["cote_a", "cote_b"].concat(traverses, vis); caisson.concat("fond").forEach(pivote);

  // ------------------------------------------------------------ le caisson face contre le carton, d'abord de travers : on l'équerre
  var S = 35, ANG = Math.atan(S / 764), DEG = ANG * 180 / Math.PI, biais = [], T2 = [];
  E.b_g = { f: "boite", sur: "sol", en: [-391, -300, Z], l: 18, h: 2000, ep: 300, mat: BOIS, fil: true }; biais.push("b_g");
  E.b_d = { f: "boite", sur: "sol", en: [391, -300 + S, Z], l: 18, h: 2000, ep: 300, mat: BOIS, fil: true }; biais.push("b_d");
  TRAV.forEach(function (v, i) {
    E["b_t" + i] = { f: "boite", sur: "sol", en: [-382 + 382 * Math.cos(ANG), v + S / 2, Z], l: 764, h: 18, ep: 300, a: DEG, mat: BOIS, pivot: [-382 * Math.cos(ANG), -S / 2, 0] };
    biais.push("b_t" + i); T2.push("b_t" + i);
  });
  // le ruban du mètre, d'un coin à l'autre
  E.diag1 = { f: "boite", sur: "sol", en: [0, -300, Z + 300.3], l: 2131, h: 19, ep: 0.6, a: -68.5, mat: "metalpeint|#E9C21A" };
  E.diag2 = { f: "boite", sur: "sol", en: [0, -300, Z + 300.3], l: 2131, h: 19, ep: 0.6, a: 68.5, mat: "metalpeint|#E9C21A" };
  var coins = [], pointes = [];
  function pointe(n, u, v, coin) { E[n] = { f: "cheville", sur: "sol", en: [u, v, Z + 303.4], d: 5, long: 20, mat: "acier|#6F757A" }; (coin ? coins : pointes).push(n); }
  for (var i = 13; i >= 0; i--) [391, -391].forEach(function (u, j) { pointe("p" + i + "_" + j, u, 691 - i * 152.46, i === 0 || i === 13); });
  for (i = 1; i <= 4; i++) [691, -1291].forEach(function (v, j) { pointe("q" + i + "_" + j, -391 + i * 156.4, v, false); });

  // ------------------------------------------------------------ le meuble debout contre le mur : l'ancrage
  // l'équerre sous le dessus du meuble : une aile sous le panneau, l'autre contre le fond, vissée dans le mur
  E.anti_bascule = { f: "objet", b: "equerres_fixation", k: 1, sur: "sol", en: [0, 997, 1982], tourne: [0, 180, 0], ancre: [0.5, 1, 1] };
  E.trou_mur = { f: "trou", en: [0, 1952, 5.5], d: 6 };
  E.cheville = { f: "cheville", en: [0, 1952, 5.5], d: 6, long: 30 };
  E.vis_mur = { f: "vis", en: [0, 1952, 7], d: 4.5, long: 35, mat: ACIER };
  E.vis_haut = { f: "vis", sur: "plafond", en: [0, -970, 521], d: 4.5, long: 15, mat: ACIER };
  E.bidon1 = { f: "objet", b: "primaire", sur: "sol", en: [-180, 860, 18] };
  E.bidon2 = { f: "objet", b: "primaire", sur: "sol", en: [90, 860, 18] };

  var etapes = [
    { titre: "Inventorier", gestes: [
      g("cadre", { sur: "sol", vers: [30, 640, 120], large: 760, el: 44 }),
      g("couper", { avec: "cutter", sur: "sol", pts: [[0, 380, 151], [0, 940, 151]], duree: 4, dit: "Ouvre les cartons sans lame profonde." }),
      g("attendre", { duree: 0.2 }),
      g("montrer", { quoi: "kit", de: [0, 0, 0], duree: 0.05 }),
      g("retirer", { quoi: ["colis", "adhesif"], vers: [0, 0, 0], duree: 0.05 }),
      g("cadre", { sur: "sol", vers: [-60, -250, 60], large: 1250, el: 46 }),
      g("dit", { dit: "Compte les pièces avec la liste de la notice.", duree: 3 }),
      g("cadre", { sur: "sol", vers: [860, -620, 30], large: 520, el: 46 }),
      g("poser", { quoi: "tourillons", de: [-160, 40, 160], dit: "Trie la quincaillerie dans des bols." }),
      g("poser", { quoi: "visserie", de: [-160, 40, 160] }),
      g("attendre", { duree: 1.6 })
    ] },
    { titre: "Assembler à plat", gestes: [
      g("cadre", { sur: "sol", vers: [-300, -330, 60], large: 2100, el: 42 }),
      g("changer", { quoi: "kit", alpha: 0, duree: 0.5 }),
      g("poser", { quoi: "carton", de: [0, -200, 60], dit: "Travaille sur le carton." }),
      g("poser", { quoi: ["cote_a"].concat(trous), ensemble: true, de: [0, -220, 260] }),
      g("cadre", { sur: "sol", vers: [-590, -1240, 60], large: 480, el: 38 }),
      // le flacon se penche, son bec au bord du trou
      g("changer", { quoi: "colle", pos: [233, -531, Z + 18 + 158], penche: [0, 140, 0], duree: 1.8, dit: "Vérifie le sens de chaque panneau avant de coller un tourillon." }),
      g("poser", { quoi: "goutte", duree: 1.2 }),
      g("changer", { quoi: "colle", pos: [0, 0, 0], penche: [0, 0, 0], duree: 1.6 }),
      g("enfoncer", { quoi: "tou30", avec: "maillet", coups: 2 }),
      g("enfoncer", { quoi: "tou31", avec: "maillet", coups: 2 }),
      g("attendre", { duree: 0.2 }),
      g("cadre", { sur: "sol", vers: [-500, -300, 330], large: 2100, az: -42, el: 30 }),
      g("montrer", { quoi: tourillons.slice(0, 6), ensemble: true }),
      g("poser", { quoi: traverses, ensemble: true, de: [0, 0, 260] }),
      g("poser", { quoi: "cote_b", de: [0, 0, 300] }),
      g("cadre", { sur: "sol", vers: [-550, -1200, 780], large: 640, az: -42, el: 30 }),
      g("visser", { quoi: ["vis30", "vis31"], avec: "perceuse", dit: "Visse au couple le plus faible, sans serrer à fond." }),
      g("attendre", { duree: 0.2 }),
      g("montrer", { quoi: vis.slice(0, 6), ensemble: true })
    ] },
    { titre: "Équerrer et poser le fond", gestes: [
      g("cadre", { sur: "sol", vers: [-150, -300, 250], large: 2100, el: 40 }),
      g("changer", { quoi: tourillons.concat(trous, "goutte"), alpha: 0, duree: 0.1 }),
      g("changer", { quoi: caisson, penche: [0, 90, 0], duree: 3 }),
      g("changer", { quoi: "fond", penche: [0, 90, 0], duree: 0.05 }),
      g("poser", { quoi: biais, ensemble: true, de: [0, 0, 0], duree: 0.1 }),
      g("changer", { quoi: caisson, alpha: 0.01, duree: 0.3 }),
      g("cadre", { sur: "sol", vers: [0, -300, 250], large: 1900, el: 50 }),
      g("controler", { avec: "metre", sur: "sol", en: [321, -1114, Z + 301], angle: -68.5, voyant: "diag1", duree: 2.8, dit: "Mesure les deux diagonales." }),
      g("controler", { avec: "metre", sur: "sol", en: [-321, -1114, Z + 301], angle: -111.5, voyant: "diag2", duree: 2.8 }),
      g("cadre", { sur: "sol", vers: [200, -1100, 280], large: 950, el: 52 }),
      g("changer", { quoi: "b_d", depl: [0, -S, 0], duree: 1.6, dit: "Pousse un angle jusqu'à égalité." }),
      g("changer", { quoi: T2, penche: [0, 0, -DEG], duree: 1.2 }),
      g("cadre", { sur: "sol", vers: [0, -380, 300], large: 1900, el: 46 }),
      g("poser", { quoi: "fond", de: [0, -200, 300] }),
      g("cadre", { sur: "sol", vers: [260, -1160, 330], large: 560, el: 40 }),
      g("enfoncer", { quoi: coins[0], avec: "marteau", coups: 3, dit: "Fixe le fond aux quatre coins, puis tous les 15 cm." }),
      g("attendre", { duree: 0.2 }),
      g("cadre", { sur: "sol", vers: [60, -750, 300], large: 1250, el: 50 }),
      g("montrer", { quoi: coins.slice(1), ensemble: true }),
      g("montrer", { quoi: pointes, ensemble: true }),
      g("attendre", { duree: 1.4 })
    ] },
    { titre: "Redresser et caler", gestes: [
      g("cadre", { sur: "sol", vers: [0, 300, 760], large: 2500, el: 16 }),
      g("changer", { quoi: caisson, alpha: 1, duree: 0.1 }),
      g("changer", { quoi: biais.concat(coins, pointes), alpha: 0, duree: 0.1 }),
      g("changer", { quoi: caisson.concat("fond"), penche: [-90, 90, 0], duree: 3.6, dit: "Relève-le à deux, sans le tirer par le haut." }),
      g("changer", { quoi: "carton", pos: [0, -500, 0], alpha: 0, duree: 0.8 }),
      g("changer", { quoi: caisson.concat("fond"), pos: [0, 0, -Z], duree: 0.4 }),
      g("cadre", { vers: [-250, 1050, 300], large: 1000, el: 10 }),
      g("controler", { avec: "niveau", en: [-391, 1050, 300], angle: 97, duree: 2.6, dit: "Contrôle l'aplomb sur deux faces, cale les pieds." }),
      g("cadre", { sur: "flanc", vers: [150, 1050, 0], large: 1000 }),
      g("controler", { avec: "niveau", sur: "flanc", en: [150, 1050, 0], angle: 97, duree: 2.6 }),
      g("cadre", { sur: "sol", vers: [-300, 640, 0], large: 700, az: -40, el: 24 }),
      g("changer", { quoi: "cale1", pos: [909, 1180, 0], duree: 1.4 }),
      g("changer", { quoi: "cale1", depl: [0, 82, 0], duree: 1.4 }),
      g("cadre", { sur: "sol", vers: [50, 640, 0], large: 1200, el: 28 }),
      g("changer", { quoi: "cale2", pos: [1771, 1040, 0], duree: 1.4 }),
      g("changer", { quoi: "cale2", depl: [0, 82, 0], duree: 1.4 })
    ] },
    { titre: "Ancrer", gestes: [
      g("cadre", { vers: [0, 2040, 100], large: 1000, el: 14 }),
      g("suivre", { avec: "detecteur", pts: [[-300, 2080, 0], [300, 2080, 0]], duree: 5, dit: "Repère câbles et tuyaux." }),
      g("attendre", { duree: 0.2 }),
      g("cadre", { vers: [20, 1900, 120], large: 480, az: -36, el: -4 }),
      g("poser", { quoi: "anti_bascule", de: [0, -200, -60], dit: "Fixe l'équerre en haut, avec une cheville adaptée au mur." }),
      g("percer", { quoi: "trou_mur", avec: "perceuse", prof: 34 }),
      g("attendre", { duree: 0.2 }),
      g("poser", { quoi: "cheville", de: [0, 0, 90], duree: 1.8 }),
      g("visser", { quoi: "vis_mur", avec: "perceuse" }),
      g("visser", { quoi: "vis_haut", avec: "tournevis_cruciforme" }),
      g("attendre", { duree: 0.2 }),
      g("cadre", { vers: [0, 320, 150], large: 1300, el: 10 }),
      g("poser", { quoi: ["bidon1", "bidon2"], de: [0, -420, 0], dit: "Range les objets lourds en bas." })
    ] }
  ];

  Film.definir("meuble-kit", {
    titre: "Monter un meuble en kit et le fixer",
    lieu: { sorte: "piece", mur: "mur|#DDE1DA", sans_plinthe: true,
      // le flanc gauche du meuble debout : u vers soi depuis le mur, v la hauteur
      supports: { flanc: { o: [-400, 0, 0], u: [0, -1, 0], v: [0, 0, 1], w: [-1, 0, 0], main: [0.34, -0.94], vue: [-62, 8] } } },
    elements: E,
    etapes: etapes
  });
})();
