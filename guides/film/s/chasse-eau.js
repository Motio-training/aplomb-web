// Film du tutoriel « Réparer une chasse d'eau qui coule ». Langage : docs/films-tutoriels.md.
Film.definir("chasse-eau", {
  titre: "Réparer une chasse d'eau qui coule",
  lieu: { sorte: "piece", sur: "sol", mur: "mur|#E6E9E6", sol: "carrelage|#C9C4BA" },
  elements: {
    // Les WC. Le modèle ne s'ouvre pas : le réservoir est refait autour du sien (quatre parois, un couvercle, un bouton),
    // l'abattant est relevé contre lui, et la cuvette montre son eau.
    wc: { f: "objet", b: "pack_wc", en: [0, 662] },
    paroi_av: { f: "boite", en: [9, 773, 398], l: 452, h: 14, ep: 517, r: 5, mat: "ceramique|#F4F4F1" },
    paroi_ar: { f: "boite", en: [9, 993, 398], l: 452, h: 14, ep: 517, r: 5, mat: "ceramique|#F4F4F1" },
    paroi_g: { f: "boite", en: [-210, 883, 398], l: 14, h: 208, ep: 517, r: 5, mat: "ceramique|#F4F4F1" },
    paroi_d: { f: "boite", en: [228, 883, 398], l: 14, h: 208, ep: 517, r: 5, mat: "ceramique|#F4F4F1" },
    couvercle: { f: "boite", en: [9, 881, 915], l: 470, h: 242, ep: 28, r: 9, mat: "ceramique|#F4F4F1" },
    bouton: { f: "disque", la: true, en: [27, 887, 943], d: 54, ep: 10, mat: "inox|#D9DCDE" },
    abattant: { f: "disque", sur: "mur", en: [-18, 636, 236], d: 362, ep: 16, mat: "plastique|#F3F3F0" },
    cuvette: { f: "zone", rond: true, net: true, fait: true, en: [-18, 548, 452], l: 250, h: 320, mat: "ceramique|#DDDDD6" },
    eau_cuvette: { f: "zone", rond: true, net: true, fait: true, en: [-18, 540, 453], l: 130, h: 172, mat: "laque|#8FA6AB", mat2: "laque|#3F7FC4" },
    // Dans le réservoir : le fond et son siège, le mécanisme (colonne, trop-plein, joint), le robinet flotteur, l'eau.
    siege: { f: "disque", en: [27, 887, 788], d: 104, ep: 12, mat: "ceramique|#DADAD4" },
    bonde: { f: "disque", en: [27, 887, 800], d: 60, ep: 1, mat: "mat|#2E2E2C" },
    calcaire: { f: "zone", rond: true, fait: true, en: [27, 887, 801], l: 112, h: 112, mat: "enduit|#F7F5EC" },
    vieux_joint: { f: "objet", b: "joint_soupape", ech: 0.7, en: [27, 887, 801] },
    joint_neuf: { f: "objet", b: "joint_soupape", ech: 0.7, en: [27, 887, 801] },
    colonne: { f: "disque", en: [27, 887, 803], d: 70, ep: 60, mat: "plastique|#ECECE7" },
    col: { f: "disque", en: [27, 887, 863], d: 40, ep: 26, mat: "plastique|#ECECE7" },
    trop_plein: { f: "tube", en: [27, 887, 0], pts: [[84, 880, 803], [84, 880, 840]], d: 24, mat: "plastique|#ECECE7" },
    flotteur: { f: "objet", b: "flotteur", k: 0, ech: 0.75, en: [-134, 892, 736] },
    vis_reglage: { f: "vis", en: [-97, 880, 921], d: 7, long: 6, mat: "plastique|#F2F2EE" },
    eau: { f: "zone", net: true, fait: true, en: [9, 883, 838], l: 422, h: 206, mat: "laque|#93AAAF", mat2: "laque|#3F7FC4" },
    // L'arrivée d'eau : un tuyau qui monte du sol, le robinet d'arrêt, le flexible jusqu'au flotteur.
    arrivee: { f: "tube", sur: "mur", en: [-330, 420, 0], pts: [[-330, 0, 24], [-330, 852, 24]], d: 14, mat: "laiton|#C98A4B" },
    corps: { f: "objet", b: "robinet_machine", k: 0, centre: false, a: 90, sur: "mur", en: [-330, 880] },
    manette: { f: "objet", b: "robinet_machine", k: 1, centre: false, a: 90, sur: "mur", en: [-330, 880] },
    flexible: { f: "tube", sur: "mur", en: [-250, 880, 0], pts: [[-292, 870, 28], [-250, 874, 60], [-216, 886, 96]], d: 12, mat: "inox|#C9CDD1" },
    // Le matériel, par terre à droite.
    neuf: { f: "objet", b: "flotteur", k: 0, en: [470, 760] },
    cle: { f: "objet", b: "cle_molette", en: [640, 700] },
    joint_etal: { f: "objet", b: "joint_soupape", ech: 0.7, en: [520, 560] },
    vinaigre: { f: "objet", b: "vinaigre", en: [680, 880] },
    colorant: { f: "objet", b: "colorant_alimentaire", en: [400, 560] }
  },
  etapes: [
    { titre: "Ouvrir le réservoir", gestes: [
      { g: "cadre", vers: [80, 640, 480], large: 1350, el: 36 },
      { g: "dit", dit: "Une chasse d'eau qui coule en continu peut gaspiller des centaines de litres par jour.", duree: 4 },
      { g: "cadre", vers: [20, 890, 930], large: 640, el: 46 },
      { g: "retirer", quoi: "bouton", vers: [0, 0, 80], duree: 2.6, dit: "Dévisse le bouton poussoir." },
      { g: "changer", quoi: "couvercle", pos: [0, 0, 150], duree: 1.8, dit: "Retire le couvercle et pose-le à plat, à l'abri." },
      { g: "cadre", vers: [-250, 600, 380], large: 1450, el: 42 },
      { g: "changer", quoi: "couvercle", pos: [-569, -446, -915], duree: 2.6 },
      { g: "cadre", vers: [9, 888, 860], large: 640, el: 60 },
      { g: "attendre", duree: 3, dit: "L'intérieur du réservoir est visible." }
    ] },
    { titre: "Diagnostiquer", gestes: [
      { g: "cadre", vers: [60, 890, 860], large: 440, el: 60 },
      { g: "dit", dit: "Regarde si l'eau passe par le trop-plein : c'est le flotteur.", duree: 4 },
      { g: "cadre", vers: [80, 860, 880], large: 800, el: 54 },
      { g: "changer", quoi: "colorant", pos: [-320, 320, 950], duree: 2.4, dit: "Sinon, mets quelques gouttes de colorant dans le réservoir." },
      { g: "changer", quoi: "eau", ton: 0.6, duree: 2.4 },
      { g: "changer", quoi: "colorant", pos: [0, 0, 0], duree: 2 },
      { g: "cadre", vers: [-18, 548, 452], large: 700, el: 52 },
      { g: "changer", quoi: "eau_cuvette", ton: 0.6, duree: 4, dit: "Attends 15 minutes sans tirer : s'il apparaît dans la cuvette, c'est le joint." }
    ] },
    { titre: "Régler le flotteur", gestes: [
      { g: "cadre", vers: [-110, 885, 890], large: 400, el: 52 },
      { g: "visser", quoi: "vis_reglage", avec: "tournevis", duree: 3, dit: "Tourne la vis ou déplace la tige du flotteur." },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: [20, 892, 860], large: 560, el: 58 },
      { g: "changer", quoi: "eau", pos: [0, 0, -19], duree: 3.2, dit: "Vise environ 2 cm sous le haut du trop-plein, ou le repère gravé." },
      { g: "cadre", vers: [540, 720, 120], large: 620, el: 40 },
      { g: "dit", dit: "S'il ne ferme plus, remplace-le : arrivée sur le côté ou par le bas, comme l'ancien.", duree: 5 }
    ] },
    { titre: "Changer le joint", gestes: [
      { g: "cadre", sur: "mur", vers: [-320, 880, 40], large: 420 },
      { g: "tourner", quoi: "manette", angle: 90, duree: 2.4, dit: "Eau fermée, vide le réservoir." },
      { g: "cadre", vers: [20, 892, 850], large: 600, el: 60 },
      { g: "changer", quoi: "eau", pos: [0, 0, -48], alpha: 0.01, duree: 2.6 },
      { g: "tourner", quoi: "trop_plein", angle: -90, duree: 2.2, dit: "Déclipse le mécanisme (souvent un quart de tour)." },
      { g: "changer", quoi: ["colonne", "col", "trop_plein", "vieux_joint"], pos: [0, 0, 170], duree: 1.6 },
      { g: "cadre", vers: [200, 560, 300], large: 1250, el: 44 },
      { g: "changer", quoi: ["colonne", "col", "trop_plein", "vieux_joint"], pos: [303, -557, -801], duree: 2.4 },
      { g: "cadre", vers: [380, 400, 40], large: 560, el: 46 },
      { g: "retirer", quoi: "vieux_joint", vers: [-150, -80, 30], duree: 1.8 },
      { g: "retirer", quoi: "joint_etal", vers: [-190, -230, 0], duree: 2, dit: "Remplace le joint par celui de la même marque." },
      { g: "poser", quoi: "joint_neuf", de: [0, 0, 0], jusqu: [303, -557, -801], duree: 0.05 },
      { g: "cadre", vers: [27, 887, 800], large: 420, el: 62 },
      { g: "essuyer", avec: "eponge", quoi: "calcaire", retire: true, forme: "cercles", dit: "Nettoie le siège à l'éponge douce ; s'il est entartré, vinaigre puis rinçage." },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: [200, 620, 400], large: 1250, el: 46 },
      { g: "changer", quoi: ["colonne", "col", "trop_plein", "joint_neuf"], pos: [0, 0, 170], duree: 2.4 },
      { g: "cadre", vers: [20, 892, 850], large: 600, el: 60 },
      { g: "changer", quoi: ["colonne", "col", "trop_plein", "joint_neuf"], pos: [0, 0, 0], duree: 1.6 },
      { g: "tourner", quoi: "trop_plein", angle: 90, duree: 2.2, dit: "Reclipse." }
    ] },
    { titre: "Tester", gestes: [
      { g: "cadre", sur: "mur", vers: [-320, 880, 40], large: 420 },
      { g: "tourner", quoi: "manette", angle: -90, duree: 2.4, dit: "Rouvre l'eau, laisse remplir." },
      { g: "cadre", vers: [20, 892, 850], large: 600, el: 60 },
      { g: "changer", quoi: "eau", pos: [0, 0, -19], alpha: 1, ton: 0, duree: 3.4 },
      { g: "cadre", vers: [-200, 700, 600], large: 1400, el: 42 },
      { g: "changer", quoi: "couvercle", pos: [0, 0, 150], duree: 2.4 },
      { g: "changer", quoi: "couvercle", pos: [0, 0, 0], duree: 1.2 },
      { g: "cadre", vers: [20, 890, 930], large: 640, el: 46 },
      { g: "poser", quoi: "bouton", de: [0, 0, 80], duree: 1.8, dit: "Tire la chasse deux fois, en essayant les deux volumes." },
      { g: "cadre", vers: [-18, 548, 452], large: 700, el: 52 },
      { g: "changer", quoi: "eau_cuvette", ton: 0, duree: 2 },
      { g: "attendre", duree: 3, dit: "Attends 15 minutes et observe la cuvette." },
      { g: "cadre", vers: [80, 640, 480], large: 1350, el: 36 },
      { g: "attendre", duree: 4, dit: "Relève le compteur, n'utilise aucune eau pendant une heure, relis-le." }
    ] }
  ]
});
