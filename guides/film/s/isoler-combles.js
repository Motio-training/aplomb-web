// Film du tutoriel « Isoler des combles perdus » : le dessus d'un plafond, solives tous les 60 cm, la pente du toit à droite, la trappe devant à gauche. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, etapes = [];
  var BOIS = "resineux|#C79F6B", VIEUX = "resineux|#A98458", LAINE = "tissu|#F1BC3A", KRAFT = "papier|#A67C4C", TOLE = "metalpeint|#C9CED2", NOIR = "mat|#17150F";
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function etape(titre, gestes) { etapes.push({ titre: titre, gestes: gestes }); }
  function b(n, u0, u1, v0, v1, w, ep, mat, o) { E[n] = Object.assign({ f: "boite", sur: "sol", en: [(u0 + u1) / 2, (v0 + v1) / 2, w], l: u1 - u0, h: v1 - v0, ep: ep, mat: mat }, o || {}); return n; }
  function trait(n, sur, a, c, l, coul) { E[n] = { f: "trait", sur: sur, pts: [a, c], l: l, couleur: coul }; return n; }
  // toit : le dessous de la pente, u vers le spectateur, v vers le faîtage. av : le bord de la laine, vu de face. pot : la face du poteau.
  var SUP = { toit: { o: [2100, 0, 200], u: [0, -1, 0], v: [-0.819, 0, 0.574], vue: [-62, 8] }, av: { o: [0, -3676, 0], u: [1, 0, 0], v: [0, 0, 1], vue: [-20, 14] }, pot: { o: [-960, -1300, 0], u: [1, 0, 0], v: [0, 0, 1], vue: [-20, 10] } };

  // ------------------------------------------------------------ la charpente : solives de 63 x 180, un poteau, la pente et ses chevrons
  var H = 180, SOL = [960, 360, -240, -840, -1440, -2040, -2640], BAIES = [660, 60, -540, -1140, -1740, -2340], D = 268;
  SOL.forEach(function (v, i) { b("solive" + i, -2100, 2100, v - 31, v + 31, 0, H, BOIS); });
  b("poteau", -1020, -900, -300, -180, 0, 2300, VIEUX);
  E.volige = { f: "boite", sur: "toit", en: [1850, 1830, -20], l: 3700, h: 3660, ep: 20, mat: "plancher|#B38E62", ombre: false };
  for (var c = 0; c < 6; c++) E["chevron" + c] = { f: "boite", sur: "toit", en: [300 + c * 620, 1830, 0], l: 70, h: 3660, ep: 90, mat: BOIS, ombre: false };
  E.jour = { f: "boite", sur: "toit", en: [1230, 1130, 1], l: 300, h: 18, ep: 3, mat: "lampe|#F4FAFF" };
  E.aureole = { f: "zone", sur: "sol", en: [1500, -540, 0.6], l: 520, h: 380, rond: true, mat: "mur|#8C7248", mat2: "mur|#8C7248", opacite: 0.5, fait: true };
  E.aureole2 = { f: "zone", sur: "toit", en: [1230, 640, 0.6], l: 300, h: 520, rond: true, mat: "mur|#5F4A2E", mat2: "mur|#5F4A2E", opacite: 0.45, fait: true };

  // ------------------------------------------------------------ ce qui est déjà là : spots, conduit, câble et boîte, caisson de VMC
  var SPOTS = [[-450, 60], [750, 60]];
  SPOTS.forEach(function (s, i) {
    E["spot" + i] = { f: "tour", sur: "sol", en: [s[0], s[1], 0], profil: [[0, 84], [16, 84], [26, 78], [36, 46], [40, 4], [46, 0]], mat: "metalpeint|#8F959A" };
    E["fspot" + i] = { f: "tube", sur: "sol", en: [s[0], s[1], 0], pts: [[s[0], s[1], 78], [s[0] + 10, s[1] + 20, 120], [s[0] + 40, s[1] + 130, 110], [s[0] + 60, s[1] + 262, 186], [s[0] + 60, 366, 186]], d: 9, mat: "plastique|#ECECE8" };
    E["capot" + i] = { f: "objet", b: "capot_spot", sur: "sol", en: [s[0], s[1]], cache: true };
  });
  E.cable = { f: "tube", sur: "sol", en: [0, 366, 0], pts: [[-1980, 372, 187], [-1150, 372, 187], [-380, 368, 187], [820, 372, 187], [1900, 372, 187]], d: 11, mat: "plastique|#ECECE8" };
  b("derive", -1120, -1010, 316, 426, H, 46, "plastique|#EDEDE8", { r: 5 }); b("couvercle", -1114, -1016, 322, 420, H + 46, 5, "plastique|#F7F7F3", { r: 2 });
  E.conduit = { f: "tour", sur: "sol", en: [750, 660, 0], profil: [[92, 1160], [92, 0], [0, 0]], mat: "inox" }; E.bague = { f: "tour", sur: "sol", en: [750, 660, 560], profil: [[92, 34], [97, 30], [97, 4], [92, 0]], mat: "inox" };
  b("caisson", -2000, -1560, 330, 860, H, 250, TOLE, { r: 6 });
  E.piquage = { f: "tour", sur: "sol", en: [-1780, 600, H + 250], profil: [[62, 60], [62, 0]], mat: TOLE };
  E.gvmc = { f: "tube", sur: "sol", en: [-1780, 600, 0], pts: [[-1780, 600, 480], [-1780, 600, 640], [-1600, 700, 800], [-1300, 860, 860], [-1240, 960, 900]], d: 125, mat: "metalpeint|#B9BEC2" };

  // ------------------------------------------------------------ la trappe : sa rehausse, le trou, le haut de l'échelle, le couvercle posé à côté puis remis
  var TU = -1450, TV = -1740, TH = 385;
  b("trapn", TU - 262, TU + 262, TV - 262, TV + 262, 0.5, 1, NOIR);
  b("ca", TU - 280, TU + 280, TV + 246, TV + 268, 0, TH, BOIS); b("cb", TU - 280, TU + 280, TV - 268, TV - 246, 0, TH, BOIS); b("cc", TU - 280, TU - 258, TV - 246, TV + 246, 0, TH, BOIS); b("cd", TU + 258, TU + 280, TV - 246, TV + 246, 0, TH, BOIS);
  // le haut de l'échelle, seul visible : deux montants et deux barreaux
  b("ec0", TU - 200, TU - 176, TV + 150, TV + 210, 1, 330, "metalpeint|#C4C9CD", { r: 3 }); b("ec1", TU + 176, TU + 200, TV + 150, TV + 210, 1, 330, "metalpeint|#C4C9CD", { r: 3 });
  b("ec2", TU - 176, TU + 176, TV + 165, TV + 195, 60, 28, "metalpeint|#C4C9CD", { r: 5 }); b("ec3", TU - 176, TU + 176, TV + 165, TV + 195, 290, 28, "metalpeint|#C4C9CD", { r: 5 });
  b("couv", TU - 300, TU + 300, TV - 290, TV + 290, TH + 2, 20, "resineux|#E3CBA0", { cache: true, pivot: [0, 290, 0] });
  E.rapp = { f: "objet", b: "isolant_trappe", sur: "sol", en: [TU, TV, TH + 22], cache: true };
  E.panneau = { f: "objet", b: "isolant_trappe", sur: "sol", en: [TU, TV, TH + 22], ech: 0.82, cache: true, pivot: [0, 290, -20] };
  var WT = TH + 22 + 104;
  [["l0", TU - 271, TV - 332, TU - 271, TV + 332], ["l1", TU + 271, TV - 332, TU + 271, TV + 332], ["l2", TU - 332, TV - 271, TU + 332, TV - 271], ["l3", TU - 332, TV + 271, TU + 332, TV + 271]].forEach(function (q) { trait(q[0], "sol", [q[1], q[2], WT], [q[3], q[4], WT], 3, "#2B2B2B"); });
  b("r0", TU - 330, TU - 273, TV - 330, TV + 330, TH + 22, 100, LAINE, { cache: true }); b("r1", TU + 273, TU + 330, TV - 330, TV + 330, TH + 22, 100, LAINE, { cache: true }); b("r2", TU - 272, TU + 272, TV - 330, TV - 273, TH + 22, 100, LAINE, { cache: true }); b("r3", TU - 272, TU + 272, TV + 273, TV + 330, TH + 22, 100, LAINE, { cache: true });
  E.colle = { f: "cordon", sur: "sol", pts: [[TU - 220, TV - 210, TH + 26], [TU + 220, TV - 210, TH + 26], [TU + 220, TV - 70, TH + 26], [TU - 220, TV - 70, TH + 26], [TU - 220, TV + 70, TH + 26], [TU + 220, TV + 70, TH + 26], [TU + 220, TV + 210, TH + 26], [TU - 220, TV + 210, TH + 26]], d: 12, mat: "laque|#EFE9DA" };
  E.joint = { f: "ruban", sur: "sol", pts: [[TU - 269, TV - 257, TH], [TU + 269, TV - 257, TH], [TU + 269, TV + 257, TH], [TU - 269, TV + 257, TH], [TU - 269, TV - 257, TH]], l: 14, ep: 7, mat: "mat|#1E1E1E" };

  // ------------------------------------------------------------ le chemin : deux planches en travers des solives ; les rouleaux emballés au fond ; la lampe
  b("pl0", -340, -130, -2660, 940, H, 27, "resineux|#E3CBA0", { r: 2 }); b("pl1", -120, 90, -2660, 940, H, 27, "resineux|#E3CBA0", { r: 2 });
  E.rl0 = { f: "objet", b: "rouleau_isolant", sur: "sol", en: [1180, 390, H], cache: true, tourne: [0, 0, 90] }; E.rl1 = { f: "objet", b: "rouleau_isolant", sur: "sol", en: [1180, -830, H], cache: true, tourne: [0, 0, 90] };
  E.torche = { f: "objet", b: "lampe", sur: "sol", en: [900, -840, H] }; E.lueur = { f: "halo", sur: "toit", en: [1230, 860, 1], d: 1150, couleur: "#FFF3D2" };

  // ------------------------------------------------------------ première couche : par baie, en laissant l'écart autour des spots, du conduit et de la trappe ; un liseré de kraft dessous
  var L1 = [], nb = 0;
  function nappe(u0, u1, v0, v1, w, ep, liste, kraft) { var n = "la" + (nb++); b(n, u0, u1, v0, v1, w + (kraft ? 4 : 0), ep - (kraft ? 4 : 0), LAINE, { cache: true, r: 14 }); liste.push(n); if (kraft) { b(n + "k", u0, u1, v0, v1, w, 4, KRAFT, { cache: true }); liste.push(n + "k"); } }
  function troue(u0, u1, v0, v1, trous, w, ep, liste, kraft) {   // un lé découpé autour de trous [u0, u1, v0, v1]
    var v = v0; trous.sort(function (a, z) { return a[2] - z[2]; });
    trous.forEach(function (t) { if (t[2] > v + 1) nappe(u0, u1, v, t[2], w, ep, liste, kraft); var a = Math.max(v, t[2]), z = Math.min(v1, t[3]); if (t[0] > u0 + 1) nappe(u0, t[0], a, z, w, ep, liste, kraft); if (t[1] < u1 - 1) nappe(t[1], u1, a, z, w, ep, liste, kraft); v = z; });
    if (v < v1 - 1) nappe(u0, u1, v, v1, w, ep, liste, kraft);
  }
  // la baie filmée : huit longueurs de 50 cm que le rouleau laisse derrière lui
  var BANDE = [], U0 = -2096, PAS = 511;
  for (var i = 0; i < 8; i++) { var l = []; nappe(U0 + i * PAS, U0 + (i + 1) * PAS + 1, -540 - D, -540 + D, 0, H, l, true); BANDE.push(l); }
  E.derouleur = { f: "objet", b: "laine_rouleau", sur: "sol", en: [U0 + 300, -540, 20], ech: 0.71, tourne: [0, 0, -90], cache: true };
  [[-2096, -620], [-280, 580], [920, 1990]].forEach(function (q) { nappe(q[0], q[1], 60 - D, 60 + D, 0, H, L1, true); });
  [[-620, -280], [580, 920]].forEach(function (q) { nappe(q[0], q[1], 60 - D, 60 - 140, 0, H, L1, true); nappe(q[0], q[1], 60 + 140, 60 + D, 0, H, L1, true); });
  [[-2096, 525], [975, 1990]].forEach(function (q) { nappe(q[0], q[1], 660 - D, 660 + D, 0, H, L1, true); });
  nappe(-2096, 1990, -1140 - D, -1140 + D, 0, H, L1, true); nappe(-2096, TU - 281, TV - D, TV + D, 0, H, L1, true); nappe(TU + 281, 1990, TV - D, TV + D, 0, H, L1, true); nappe(-2096, 1990, -2340 - D, -2340 + D, 0, H, L1, true);

  // ------------------------------------------------------------ la coupe, sur une planche large posée devant
  b("etal", 260, 1760, -2640, -2020, H, 22, "resineux|#E3CBA0", { r: 2, cache: true });
  var ET = H + 22;
  b("ck", 340, 1640, -2632, -2032, ET, 4, KRAFT, { cache: true }); b("cl", 340, 1640, -2580, -2032, ET + 4, 150, LAINE, { r: 14, cache: true }); b("cx", 340, 1640, -2632, -2581, ET + 4, 150, LAINE, { r: 14, cache: true });
  E.appui = { f: "objet", b: "regle", sur: "sol", en: [1000, -2520, ET + 118], tourne: [0, 0, -28.7], cache: true };

  // ------------------------------------------------------------ deuxième couche, en travers : des lés de 60 cm, du fond vers la trappe
  var VF = 990, VD = -2674, LES = [], CR = [];
  var TROUS = [[530, 970, 440, 880], [600, 900, -90, 210], [-600, -300, -90, 210], [-1035, -885, -315, -165], [-1200, -930, 230, 512], [TU - 281, TU + 281, TV - 269, TV + 269], [-2096, -1545, 315, 875]];
  [[450, 1050], [-150, 450], [-750, -150], [-1350, -750], [-1950, -1350], [-2096, -1950]].forEach(function (q) { var l = [], t = TROUS.filter(function (z) { return z[0] < q[1] && z[1] > q[0]; }).map(function (z) { return [Math.max(z[0], q[0]), Math.min(z[1], q[1]), z[2], z[3]]; }); troue(q[0], q[1] - 3, VD, VF, t, H, H, l, false); LES.push(l); });
  for (i = 0; i < 7; i++) { l = []; nappe(1050, 1647, VF - (i + 1) * 523.5 - 1, VF - i * 523.5, H, H, l, false); CR.push(l[0]); }
  E.derouleur2 = { f: "objet", b: "laine_rouleau", sur: "sol", en: [1350, VF - 260, H + 20], ech: 0.79, tourne: [0, 0, 180], cache: true };
  E.niv = { f: "ruban", sur: "pot", pts: [[-60, 640, 1.5], [60, 640, 1.5]], l: 5, ep: 0.4, mat: "mat|#2B2B2B" };

  // ============================================================ 1
  etape("Inspecter les combles", [
    g("cadre", { sur: "sol", vers: [0, -900, 200], large: 3000, az: -28, el: 24 }),
    g("attendre", { duree: 1.2 }),
    g("cadre", { sur: "toit", vers: [1230, 800, 0], large: 1600, az: -58, el: 9 }),
    g("montrer", { quoi: "lueur", de: [0, 0, 0], duree: 0.4 }), g("attendre", { duree: 2.4, dit: "Cherche les traces d'eau et le jour entre les tuiles." }),
    g("cadre", { sur: "sol", vers: [1100, -640, 120], large: 1300, az: -40, el: 24 }),
    g("changer", { quoi: "lueur", alpha: 0, duree: 0.3 }), g("changer", { quoi: "torche", pos: [250, 0, 0], duree: 1.4, dit: "Cherche les nuisibles et le bois qui s'effrite." }),
    g("cadre", { sur: "sol", vers: [150, 250, 150], large: 1900, az: -30, el: 26 }),
    g("changer", { quoi: "torche", pos: [-700, 600, 0], duree: 1.6, dit: "Repère les câbles, les boîtes électriques, les spots, le conduit de fumée et les gaines de VMC." }),
    g("cadre", { sur: "sol", vers: [-1450, 420, 300], large: 1700, az: -20, el: 22 }), g("changer", { quoi: "torche", pos: [-1700, 600, 0], duree: 1.2 }),
    g("attendre", { duree: 1.8, dit: "Une fuite de toiture se répare avant d'isoler." })
  ]);

  // ============================================================ 2
  etape("Préparer un chemin", [
    g("changer", { quoi: ["jour", "aureole", "aureole2", "torche"], alpha: 0, duree: 0.05 }),
    g("cadre", { sur: "sol", vers: [-150, -900, 180], large: 2700, az: -28, el: 26 }),
    g("poser", { quoi: "pl0", de: [0, -500, 500], duree: 1.8, dit: "Pose les planches en travers des solives." }), g("poser", { quoi: "pl1", de: [0, -500, 500], duree: 1.4 }),
    g("cadre", { sur: "sol", vers: [-120, -2250, 180], large: 1200, az: -30, el: 28 }),
    g("attendre", { duree: 2.8, dit: "Appuie chaque planche sur trois solives au moins, sans bout qui dépasse." }),
    g("cadre", { sur: "sol", vers: [-200, -500, 250], large: 2600, az: -28, el: 26 }),
    g("poser", { quoi: "rl0", de: [-1000, -1900, 300], duree: 2.2, dit: "Monte les rouleaux encore emballés, à deux." }), g("poser", { quoi: "rl1", de: [-1000, -900, 300], duree: 1.6 }),
    g("attendre", { duree: 2.2, dit: "Commence par le fond : tu reviens vers la trappe." })
  ]);

  // ============================================================ 3
  etape("Protéger ce qui chauffe", [
    g("cadre", { sur: "sol", vers: [-450, 60, 90], large: 900, az: -24, el: 30 }),
    g("attendre", { duree: 2, dit: "Éteins les spots et coupe leur disjoncteur : tu poses la main à côté." }),
    g("poser", { quoi: "capot0", de: [0, -160, 360], duree: 1.8, dit: "Pose un capot sur chaque spot encastré, sans toucher aux fils." }), g("attendre", { duree: 0.8 }),
    g("cadre", { sur: "sol", vers: [750, 300, 140], large: 1400, az: -36, el: 24 }),
    g("poser", { quoi: "capot1", de: [0, -160, 360], duree: 1 }),
    g("cadre", { sur: "sol", vers: [750, 640, 160], large: 1000, az: -30, el: 28 }),
    g("poser", { quoi: "ecart", de: [0, 0, 480], duree: 1.8, dit: "Pose l'écart au feu autour du conduit, à la distance de sa plaque ou de sa notice." }),
    g("attendre", { duree: 2.6, dit: "Tu ne trouves pas cette distance : demande à un fumiste avant d'isoler autour." }),
    g("cadre", { sur: "sol", vers: [-1300, 400, 260], large: 1700, az: -20, el: 26 }),
    g("attendre", { duree: 3.4, dit: "Laisse les boîtes électriques accessibles et repérées. N'enterre pas le caisson de la VMC." })
  ]);
  E.ecart = { f: "objet", b: "collerette_conduit", sur: "sol", en: [750, 660, 0], cache: true };

  // ============================================================ 4
  var derouler = []; BANDE.forEach(function (l, i) { derouler.push(g("poser", { quoi: l, ensemble: true, de: [0, 0, 6], duree: 0.35 })); if (i < 7) derouler.push(g("changer", { quoi: "derouleur", pos: [(i + 1) * PAS, 0, 0], duree: 0.8 })); });
  derouler[0].dit = "Déroule entre les solives, pare-vapeur vers la pièce chauffée.";
  etape("Première couche entre les solives", [
    g("cadre", { sur: "sol", vers: [-900, -540, 100], large: 1200, az: -24, el: 32 }),
    g("montrer", { quoi: ["etal", "ck", "cl", "cx"], ensemble: true, de: [0, 0, 0], duree: 0.05 }), g("changer", { quoi: "rl1", alpha: 0, duree: 0.05 }),
    g("tenir", { avec: "metre", sur: "sol", en: [-900, -540, H + 1], angle: 90, long: 537, duree: 1.4, dit: "Mesure l'écart entre les solives." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "sol", vers: [950, -2360, 300], large: 1500, az: -30, el: 30 }),
    g("poser", { quoi: "appui", de: [0, 0, 260], duree: 1, dit: "Coupe 1 à 2 cm plus large, en écrasant la laine sous la règle." }),
    g("couper", { sur: "sol", pts: [[1640, -2580, ET + 154], [340, -2580, ET + 154]], duree: 3.4 }), g("attendre", { duree: 0.2 }), g("changer", { quoi: "cx", depl: [0, -240, -40], alpha: 0, duree: 0.8 }),
    g("changer", { quoi: "appui", alpha: 0, duree: 0.3 }),
    g("cadre", { sur: "sol", vers: [-700, -560, 120], large: 2500, az: -26, el: 28 }),
    g("poser", { quoi: "derouleur", de: [0, -300, 400], duree: 1 })
  ].concat(derouler, [
    g("cadre", { sur: "sol", vers: [1780, -540, 190], large: 950, az: -54, el: 13 }),
    g("changer", { quoi: "derouleur", depl: [-300, -200, 500], alpha: 0, duree: 0.8, dit: "Au bord du toit, arrête-toi avant de toucher la sous-toiture : l'air doit pouvoir circuler." }), g("attendre", { duree: 1.6 }),
    g("changer", { quoi: ["etal", "ck", "cl"], alpha: 0, duree: 0.05 }),
    g("cadre", { sur: "sol", vers: [-100, -800, 150], large: 2900, az: -26, el: 27 }),
    g("poser", { quoi: L1, ensemble: true, de: [0, 0, 260], duree: 1.6, dit: "Serre les bouts l'un contre l'autre." }), g("attendre", { duree: 1.2 })
  ]));

  // ============================================================ 5
  var croiser = []; CR.forEach(function (n, i) { croiser.push(g("poser", { quoi: n, de: [0, 0, 6], duree: 0.35 })); if (i < 6) croiser.push(g("changer", { quoi: "derouleur2", pos: [0, -(i + 1) * 523.5, 0], duree: 0.8 })); });
  croiser[0].dit = "Déroule en travers des solives, sans pare-vapeur.";
  etape("Deuxième couche croisée", [
    g("changer", { quoi: "rl0", alpha: 0, duree: 0.05 }),
    g("cadre", { sur: "sol", vers: [900, -700, 260], large: 2700, az: -42, el: 20 }),
    g("poser", { quoi: "derouleur2", de: [0, 0, 400], duree: 1 })
  ].concat(croiser, [
    g("changer", { quoi: "derouleur2", depl: [-200, -300, 400], alpha: 0, duree: 0.6 }),
    g("poser", { quoi: LES[0], ensemble: true, de: [-60, 0, 300], duree: 1.4, dit: "Serre les lés bord à bord." }),
    g("cadre", { sur: "sol", vers: [650, 200, 330], large: 1500, az: -34, el: 26 }),
    g("attendre", { duree: 2.4, dit: "Garde les écarts autour des spots et du conduit." }),
    g("cadre", { sur: "sol", vers: [-350, -800, 260], large: 2900, az: -26, el: 27 }),
    g("poser", { quoi: LES[1].slice(), ensemble: true, de: [-60, 0, 300], duree: 1, dit: "Recule vers la trappe en retirant les planches." }),
    g("retirer", { quoi: ["pl1", "pl0"], vers: [-300, -500, 500], duree: 1 }), g("poser", { quoi: LES[2], ensemble: true, de: [-60, 0, 300], duree: 1 }),
    g("poser", { quoi: LES[3].concat(LES[4], LES[5]), ensemble: true, de: [-60, 0, 300], duree: 1 }),
    g("cadre", { sur: "av", vers: [300, 220, 0], large: 1300 }),
    g("tenir", { avec: "metre", sur: "av", en: [300, 182, 2], angle: 90, long: 362, duree: 1.6, dit: "Additionne les R des deux couches : 7 m²·K/W au moins." })
  ]));

  // ============================================================ 6
  etape("Isoler la trappe", [
    g("montrer", { quoi: "couv", de: [0, 0, 0], duree: 0.05 }),
    g("cadre", { sur: "sol", vers: [TU + 230, TV, TH], large: 1450, az: -24, el: 34 }),
    g("poser", { quoi: "rapp", de: [0, -200, 300], duree: 1.2 }), g("tracer", { quoi: "l2", duree: 1.2, dit: "Coupe le panneau un peu plus petit que la trappe." }), g("poser", { quoi: ["l0", "l1", "l3"], ensemble: true, duree: 0.4 }),
    g("couper", { sur: "sol", pts: [[TU + 332, TV - 271, WT], [TU - 332, TV - 271, WT]], duree: 2 }), g("couper", { sur: "sol", pts: [[TU + 271, TV - 332, WT], [TU + 271, TV + 332, WT]], duree: 1.6 }), g("attendre", { duree: 0.2 }),
    g("montrer", { quoi: ["panneau", "r0", "r1", "r2", "r3"], ensemble: true, de: [0, 0, 0], duree: 0.05 }), g("changer", { quoi: ["rapp", "l0", "l1", "l2", "l3"], alpha: 0, duree: 0.05 }),
    g("changer", { quoi: ["r0", "r1", "r2", "r3"], depl: [0, -360, 60], alpha: 0, duree: 0.8 }),
    g("changer", { quoi: "panneau", pos: [380, 0, 260], duree: 0.7 }), g("changer", { quoi: "panneau", pos: [760, 0, -45], duree: 0.7 }),
    g("cordon", { quoi: "colle", duree: 3.4, dit: "Colle-le sur le dessus." }), g("attendre", { duree: 0.2 }),
    g("changer", { quoi: "panneau", pos: [300, 0, 260], duree: 0.7 }), g("changer", { quoi: "panneau", pos: [0, 0, 0], duree: 0.8 }), g("changer", { quoi: "colle", alpha: 0, duree: 0.05 }),
    g("changer", { quoi: ["couv", "panneau"], penche: [-78, 0, 0], duree: 1.8 }),
    g("poser", { quoi: "joint", duree: 3.4, dit: "Colle le joint sur le cadre, là où la trappe appuie." }),
    g("changer", { quoi: ["couv", "panneau"], penche: [0, 0, 0], duree: 1.4, dit: "Ferme et rouvre pour essayer." }), g("changer", { quoi: ["couv", "panneau"], penche: [-60, 0, 0], duree: 1.2 }), g("changer", { quoi: ["couv", "panneau"], penche: [0, 0, 0], duree: 1.2 }),
    g("cadre", { sur: "pot", vers: [-20, 600, 0], large: 700 }),
    g("suivre", { avec: "crayon", quoi: "niv", duree: 1.8, dit: "Note l'épaisseur et la date sur un poteau visible depuis la trappe." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "sol", vers: [-300, -900, 300], large: 3000, az: -26, el: 27 }), g("attendre", { duree: 1.6 })
  ]);

  Film.definir("isoler-combles", {
    titre: "Isoler des combles perdus",
    lieu: { sorte: "piece", sur: "sol", larg: 4200, prof: 3700, h: 2300, sans_plinthe: true, sans_retour: true, mur: "enduit|#B9B0A0", sol: "enduit|#D3CBBB", supports: SUP },
    elements: E,
    etapes: etapes
  });
})();
