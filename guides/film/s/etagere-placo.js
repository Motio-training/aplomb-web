// Film du tutoriel « Fixer une étagère sur du placo ». Une tablette de 80 cm, deux consoles à 45 cm. Langage : docs/films-tutoriels.md.
Film.definir("etagere-placo", {
  titre: "Fixer une étagère sur du placo",
  lieu: { sorte: "piece", mur: "mur|#DDE1DA" },
  elements: {
    // Deux montants de l'ossature, à 60 cm l'un de l'autre, repérés d'un trait de crayon ; l'aimant collé sur une vis.
    m1: { f: "trait", pts: [[0, 1400], [0, 1480]], l: 3 },
    m2: { f: "trait", pts: [[600, 1400], [600, 1480]], l: 3 },
    aimant: { f: "objet", b: "pastille_aimant", k: 0, ech: 0.6, en: [600, 1360, 0] },
    ruban_metre: { f: "objet", b: "metre", long: 600, en: [300, 1440, 0] },
    // Le matériel, sur l'établi, devant le mur : la tablette, les deux consoles, les vis, les chevilles métalliques, un foret.
    tablette_ici: { f: "objet", b: "etagere", k: 1, long: 800, sur: "etabli", en: [-395, 60] },
    console_ici_a: { f: "objet", b: "etagere", k: 0, ech: 0.8, sur: "etabli", en: [120, 170] },
    console_ici_b: { f: "objet", b: "etagere", k: 2, ech: 0.8, sur: "etabli", en: [420, 170] },
    vis_ici: { f: "objet", b: "etagere", k: 3, ech: 0.8, sur: "etabli", en: [120, -110] },
    chev_ici_1: { f: "objet", b: "cheville_expansion", k: 0, ech: 0.9, sur: "etabli", en: [300, -100] },
    chev_ici_2: { f: "objet", b: "cheville_expansion", k: 0, ech: 0.9, sur: "etabli", en: [370, -130] },
    foret_ici: { f: "objet", b: "forets_bois", k: 1, sur: "etabli", en: [500, -130] },
    lunettes: { f: "objet", b: "lunettes", sur: "etabli", en: [680, 60] },
    // Le tracé : le repère de hauteur, la ligne de niveau, la place de la seconde console.
    repere: { f: "trait", pts: [[-140, 1300], [-56, 1300]], l: 3 },
    ligne: { f: "trait", pts: [[-150, 1300], [610, 1300]], l: 2.6 },
    croix_b: { f: "trait", pts: [[450, 1270], [450, 1330]], l: 3 },
    // Les consoles au mur : la première sur un montant, la seconde entre deux montants.
    console_a: { f: "objet", b: "etagere", k: 0, ech: 0.8, long: 300, tourne: [-90, 0, -90], ancre: [0.5, 1, 0], en: [0, 1300, 0] },
    console_b: { f: "objet", b: "etagere", k: 2, ech: 0.8, long: 300, tourne: [-90, 0, -90], ancre: [0.5, 1, 0], en: [450, 1300, 0] },
    va1: { f: "vis", en: [0, 1248, 3], d: 5, long: 40, mat: "acier|#C9CDD1" },
    va2: { f: "vis", en: [0, 1190, 3], d: 5, long: 40, mat: "acier|#C9CDD1" },
    tb1: { f: "trou", en: [450, 1248], d: 11 },
    tb2: { f: "trou", en: [450, 1190], d: 11 },
    cb1: { f: "objet", b: "cheville_expansion", k: 0, long: 60, tourne: [0, 90, 0], ancre: [0.5, 0.5, 0.92], en: [450, 1248, 0] },
    cb2: { f: "objet", b: "cheville_expansion", k: 0, long: 60, tourne: [0, 90, 0], ancre: [0.5, 0.5, 0.92], en: [450, 1190, 0] },
    vb1: { f: "vis", en: [450, 1248, 3], d: 5, long: 14, mat: "acier|#C9CDD1" },
    vb2: { f: "vis", en: [450, 1190, 3], d: 5, long: 14, mat: "acier|#C9CDD1" },
    // La tablette posée, puis la charge : deux bidons lourds, près des consoles.
    tablette: { f: "objet", b: "etagere", k: 1, long: 800, debout: true, ancre: [0.5, 0, 0], en: [225, 1300, 0] },
    bidon_a: { f: "objet", b: "bidon_traitement", sur: "sol", en: [10, 880, 1327] },
    bidon_b: { f: "objet", b: "bidon_traitement", sur: "sol", en: [440, 880, 1327] }
  },
  etapes: [
    { titre: "Chercher les montants", gestes: [
      { g: "cadre", vers: [120, 1150, 200], large: 860, el: 20 },
      { g: "cadre", vers: [290, 1330, 0], large: 560, el: 10 },
      { g: "suivre", avec: "detecteur", sur: "mur", pts: [[-70, 1360, 0], [530, 1360, 0]], duree: 7, dit: "Passe le détecteur, ou promène un aimant : il colle sur les vis des plaques." },
      { g: "attendre", duree: 0.2 },
      { g: "poser", quoi: "aimant", de: [-160, -60, 60], duree: 2.6 },
      { g: "tracer", quoi: "m2", dit: "Marque chaque montant au crayon." },
      { g: "tracer", quoi: "m1" },
      { g: "attendre", duree: 0.2 },
      { g: "poser", quoi: "ruban_metre", de: [60, -160, 160], duree: 2, dit: "Ils sont souvent espacés de 60 cm (parfois 40)." },
      { g: "attendre", duree: 1.6 },
      { g: "retirer", quoi: "ruban_metre", vers: [60, -160, 160], duree: 1.4 },
      { g: "retirer", quoi: "aimant", vers: [-60, -120, 160], duree: 1 }
    ] },
    { titre: "Tracer", gestes: [
      { g: "cadre", sur: "etabli", vers: [180, 60, 180], large: 700, el: 30 },
      { g: "retirer", quoi: "console_ici_a", vers: [0, 160, 260], duree: 1.6 },
      { g: "cadre", vers: [60, 1240, 80], large: 440, az: -34, el: 10 },
      { g: "poser", quoi: "console_a", de: [0, -200, 240], duree: 2, dit: "Présente la console, choisis la hauteur." },
      { g: "tracer", quoi: "repere" },
      { g: "attendre", duree: 0.2 },
      { g: "retirer", quoi: "console_a", vers: [0, -200, 260], duree: 1.2 },
      { g: "cadre", vers: [225, 1290, 20], large: 640, el: 10 },
      { g: "controler", avec: "niveau", en: [225, 1284, 1], duree: 2.4, dit: "Trace une ligne de niveau." },
      { g: "tracer", quoi: "ligne" },
      { g: "controler", avec: "metre", en: [225, 1340, 1], duree: 2.4, dit: "Reporte l'écartement des consoles, sur les montants si possible." },
      { g: "tracer", quoi: "croix_b" }
    ] },
    { titre: "Percer et fixer", gestes: [
      { g: "cadre", vers: [40, 1220, 90], large: 400, az: -40, el: 8 },
      { g: "poser", quoi: "console_a", de: [0, -140, 200], dit: "Dans un montant : visse directement, sans cheville." },
      { g: "visser", quoi: ["va1", "va2"], avec: "perceuse" },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: [470, 1220, 80], large: 380, az: -40, el: 8 },
      { g: "percer", quoi: ["tb1", "tb2"], avec: "perceuse", prof: 16, dit: "Entre montants : perce au diamètre indiqué, sans percussion." },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: [460, 1220, 30], large: 200, az: -40, el: 8 },
      { g: "poser", quoi: ["cb1", "cb2"], de: [0, 0, 90], duree: 2, dit: "Glisse la cheville." },
      { g: "changer", quoi: ["console_ici_b", "chev_ici_1", "chev_ici_2", "vis_ici"], alpha: 0, duree: 0.2 },
      { g: "cadre", vers: [470, 1220, 80], large: 380, az: -40, el: 8 },
      { g: "poser", quoi: "console_b", de: [0, -140, 200] },
      { g: "visser", quoi: ["vb1", "vb2"], avec: "perceuse", dit: "Serre jusqu'à sentir la résistance, sans forcer. Au moins deux fixations par console." },
      { g: "attendre", duree: 0.2 }
    ] },
    { titre: "Poser et charger", gestes: [
      { g: "cadre", vers: [200, 1240, 160], large: 860, el: 16 },
      { g: "retirer", quoi: "tablette_ici", vers: [120, 100, 300], duree: 1.2 },
      { g: "poser", quoi: "tablette", de: [0, 120, 300], dit: "Pose la tablette, contrôle le niveau." },
      { g: "controler", avec: "niveau", sur: "sol", en: [225, 880, 1328], duree: 2.6 },
      { g: "cadre", vers: [220, 1320, 140], large: 720, el: 14 },
      { g: "dit", dit: "Tire vers toi : rien ne bouge.", duree: 2.4 },
      { g: "poser", quoi: ["bidon_a", "bidon_b"], de: [0, -200, 220], dit: "Charge à moitié d'abord, les objets lourds près des consoles." },
      { g: "attendre", duree: 2.4, dit: "Surveille les premiers jours." }
    ] }
  ]
});
