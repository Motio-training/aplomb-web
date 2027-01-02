// Film du tutoriel « Comprendre pourquoi un disjoncteur saute ». Langage : docs/films-tutoriels.md.
Film.definir("disjoncteur-saute", {
  titre: "Comprendre pourquoi un disjoncteur saute",
  lieu: { sorte: "piece", mur: "mur|#EDE8DD" },
  elements: {
    // Le tableau : un coffret, six disjoncteurs sur leur rail, la liste des circuits. Une manette est tombée.
    coffret: { f: "boite", en: [-1180, 1450], l: 400, h: 280, ep: 30, r: 10, mat: "plastique|#F3F2EE" },
    d1: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-1265, 1450, 30] },
    d2: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-1247, 1450, 30] },
    d3: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-1229, 1450, 30] },
    disj: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-1211, 1450, 30] },
    disj_bas: { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], en: [-1229, 1450, 30] },
    d5: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-1193, 1450, 30] },
    d6: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-1175, 1450, 30] },
    liste: { f: "objet", b: "etiquettes", k: 0, tourne: [0, 0, 20], en: [-1070, 1450, 30] },
    // Sous le tableau, un meuble : le papier et le crayon, et les deux lignes qu'on y note.
    console: { f: "boite", sur: "sol", en: [-1180, 810], l: 480, h: 380, ep: 750, r: 4, mat: "chene" },
    papier: { f: "objet", b: "crayon_papier", sur: "sol", en: [-1180, 800, 750] },
    note1: { f: "trait", sur: "sol", en: [-1180, 885, 751.2], pts: [[-1245, 885, 751.6], [-1125, 885, 751.6]], l: 1.8 },
    note2: { f: "trait", sur: "sol", en: [-1180, 855, 751.2], pts: [[-1245, 855, 751.6], [-1150, 855, 751.6]], l: 1.8 },
    // Les trois prises du circuit, l'interrupteur, et les appareils : un aspirateur, un ordinateur sur son meuble, une décolleuse.
    prise1: { f: "objet", b: "prise", k: 0, debout: true, en: [-760, 300, -12] },
    prise2: { f: "objet", b: "prise", k: 0, debout: true, en: [60, 300, -12] },
    prise3: { f: "objet", b: "prise", k: 0, debout: true, en: [800, 300, -12] },
    inter: { f: "objet", b: "interrupteur", k: 0, tourne: [-90, 0, 60], en: [-420, 1100] },
    aspirateur: { f: "objet", b: "aspirateur_main", sur: "sol", en: [-400, 560] },
    meuble: { f: "boite", sur: "sol", en: [400, 760], l: 440, h: 420, ep: 450, r: 4, mat: "chene" },
    ordinateur: { f: "objet", b: "ordinateur_portable", sur: "sol", en: [400, 760, 450] },
    decolleuse: { f: "objet", b: "decolleuse", sur: "sol", en: [1180, 560] },
    // Chaque appareil : sa fiche dans la prise et son cordon (a), et la fiche débranchée posée au sol (b).
    fa1: { f: "tube", sur: "sol", en: [-760, 954], pts: [[-760, 954, 300], [-760, 992, 300]], d: 38, mat: "plastique|#F2F1EC" },
    ca1: { f: "tube", sur: "sol", en: [-760, 954], pts: [[-760, 957, 288], [-760, 945, 180], [-752, 918, 30], [-700, 880, 6], [-560, 740, 6], [-400, 600, 6]], d: 7, mat: "plastique|#2B2B2B" },
    fb1: { f: "tube", sur: "sol", en: [-815, 895], cache: true, pts: [[-830, 905, 19], [-800, 885, 19]], d: 38, mat: "plastique|#F2F1EC" },
    cb1: { f: "tube", sur: "sol", en: [-815, 895], cache: true, pts: [[-800, 885, 10], [-740, 850, 6], [-560, 740, 6], [-400, 600, 6]], d: 7, mat: "plastique|#2B2B2B" },
    fa2: { f: "tube", sur: "sol", en: [60, 954], pts: [[60, 954, 300], [60, 992, 300]], d: 38, mat: "plastique|#F2F1EC" },
    ca2: { f: "tube", sur: "sol", en: [60, 954], pts: [[60, 957, 288], [60, 945, 180], [68, 918, 30], [110, 885, 6], [200, 840, 6], [330, 790, 6], [330, 770, 200]], d: 7, mat: "plastique|#2B2B2B" },
    fb2: { f: "tube", sur: "sol", en: [5, 895], cache: true, pts: [[-10, 905, 19], [20, 885, 19]], d: 38, mat: "plastique|#F2F1EC" },
    cb2: { f: "tube", sur: "sol", en: [5, 895], cache: true, pts: [[20, 885, 10], [80, 860, 6], [200, 840, 6], [330, 790, 6], [330, 770, 200]], d: 7, mat: "plastique|#2B2B2B" },
    fa3: { f: "tube", sur: "sol", en: [800, 954], pts: [[800, 954, 300], [800, 992, 300]], d: 38, mat: "plastique|#F2F1EC" },
    ca3: { f: "tube", sur: "sol", en: [800, 954], pts: [[800, 957, 288], [800, 945, 180], [808, 918, 30], [860, 880, 6], [1020, 740, 6], [1180, 600, 6]], d: 7, mat: "plastique|#2B2B2B" },
    fb3: { f: "tube", sur: "sol", en: [745, 895], cache: true, pts: [[730, 905, 19], [760, 885, 19]], d: 38, mat: "plastique|#F2F1EC" },
    cb3: { f: "tube", sur: "sol", en: [745, 895], cache: true, pts: [[760, 885, 10], [820, 850, 6], [1020, 740, 6], [1180, 600, 6]], d: 7, mat: "plastique|#2B2B2B" }
  },
  etapes: [
    { titre: "Identifier ce qui est tombé", gestes: [
      { g: "cadre", vers: [-100, 800, 400], large: 2700 },
      { g: "cadre", vers: ["disj_bas", 20, 0, 80], large: 300 },
      { g: "dit", dit: "Regarde quelle manette est en bas.", duree: 4.6 },
      { g: "cadre", sur: "sol", vers: [-1180, 830, 760], large: 480 },
      { g: "tracer", quoi: "note1", avec: "crayon", duree: 2.8, dit: "Note l'heure et les appareils qui marchaient." },
      { g: "tracer", quoi: "note2", avec: "crayon", duree: 2.6 }
    ] },
    { titre: "Tout débrancher", gestes: [
      { g: "cadre", vers: [-640, 300, 300], large: 760 },
      { g: "changer", quoi: ["fa1", "ca1"], pos: [0, -60, 0], duree: 1.8, dit: "Débranche les appareils du circuit, sans oublier ceux qui sont cachés : frigo, congélateur, hotte, box, volets." },
      { g: "poser", quoi: ["fb1", "cb1"], ensemble: true, de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: ["fa1", "ca1"], alpha: 0, duree: 0.3 },
      { g: "cadre", vers: [520, 330, 300], large: 1500 },
      { g: "changer", quoi: ["fa2", "ca2", "fa3", "ca3"], pos: [0, -60, 0], duree: 1.8 },
      { g: "poser", quoi: ["fb2", "cb2", "fb3", "cb3"], ensemble: true, de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: ["fa2", "ca2", "fa3", "ca3"], alpha: 0, duree: 0.3 },
      { g: "cadre", vers: ["inter", 0, 0, 40], large: 340 },
      { g: "dit", dit: "Éteins les lumières de ce circuit.", duree: 3 }
    ] },
    { titre: "Réenclencher une fois", gestes: [
      { g: "cadre", vers: ["disj_bas", 20, 0, 80], large: 300 },
      { g: "attendre", duree: 2.4 },
      { g: "poser", quoi: "disj", de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: "disj_bas", alpha: 0, duree: 0.3, dit: "Relève la manette d'un geste franc." },
      { g: "attendre", duree: 2.6 },
      { g: "dit", dit: "Si elle retombe, laisse-la en bas et appelle un électricien.", duree: 5.4 }
    ] },
    { titre: "Rebrancher un par un", gestes: [
      { g: "cadre", vers: [240, 320, 300], large: 900 },
      { g: "changer", quoi: ["fa2", "ca2"], alpha: 1, duree: 0.05 },
      { g: "changer", quoi: ["fb2", "cb2"], alpha: 0, duree: 0.3 },
      { g: "poser", quoi: ["fa2", "ca2"], ensemble: true, de: [0, -60, 0], duree: 1.8, dit: "Rebranche un appareil et fais-le fonctionner quelques minutes." },
      { g: "attendre", duree: 2.4 },
      { g: "cadre", vers: [-600, 300, 300], large: 900 },
      { g: "changer", quoi: ["fa1", "ca1"], alpha: 1, duree: 0.05 },
      { g: "changer", quoi: ["fb1", "cb1"], alpha: 0, duree: 0.3 },
      { g: "poser", quoi: ["fa1", "ca1"], ensemble: true, de: [0, -60, 0], duree: 1.8, dit: "Passe au suivant." },
      { g: "attendre", duree: 1.6 },
      { g: "cadre", vers: [1000, 300, 300], large: 900 },
      { g: "changer", quoi: ["fa3", "ca3"], alpha: 1, duree: 0.05 },
      { g: "changer", quoi: ["fb3", "cb3"], alpha: 0, duree: 0.3 },
      { g: "poser", quoi: ["fa3", "ca3"], ensemble: true, de: [0, -60, 0], duree: 1.8 },
      { g: "cadre", vers: ["disj_bas", 20, 0, 80], large: 300 },
      { g: "changer", quoi: "disj_bas", alpha: 1, duree: 0.05 },
      { g: "poser", quoi: "disj_bas", de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: "disj", alpha: 0, duree: 0.3 },
      { g: "attendre", duree: 2 },
      { g: "cadre", vers: [1000, 300, 300], large: 900 },
      { g: "changer", quoi: ["fa3", "ca3"], pos: [0, -60, 0], duree: 1.8, dit: "Celui qui fait sauter reste débranché et part en réparation." },
      { g: "changer", quoi: ["fb3", "cb3"], alpha: 1, duree: 0.05 },
      { g: "poser", quoi: ["fb3", "cb3"], ensemble: true, de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: ["fa3", "ca3"], alpha: 0, duree: 0.3 },
      { g: "changer", quoi: ["decolleuse", "fb3", "cb3"], pos: [0, -700, 0], alpha: 0, duree: 3.2 }
    ] }
  ]
});
