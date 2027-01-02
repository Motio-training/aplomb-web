// Film du tutoriel « Appliquer un vernis ». Langage : docs/films-tutoriels.md.
Film.definir("appliquer-vernis", {
  titre: "Appliquer un vernis",
  lieu: { sorte: "piece", sur: "etabli", mur: "mur|#CFD3CC" },
  elements: {
    // Le plateau de table en bois nu, sur l'établi
    plateau: { f: "boite", en: [-190, -10], l: 780, h: 480, ep: 28, r: 3, mat: "chenefil|#C9A271" },
    poussiere: { f: "zone", fait: true, en: [-190, -10, 28], l: 740, h: 440, ep: 0.4, opacite: 0.6, mat: "mat|#E6D3B0" },
    // Trois couches fines : l'impression diluée, puis les deux couches de finition ; la poudre d'égrenage entre les couches
    v1: { f: "zone", en: [-190, -10, 28], l: 762, h: 462, ep: 0.8, opacite: 0.42, mat: "ceramique|#9C6420", mat2: "laque|#A87434" },
    poudre1: { f: "zone", en: [-190, -10, 28], l: 740, h: 440, ep: 1.2, opacite: 0.28, mat: "mat|#F4EBD9" },
    v2: { f: "zone", en: [-190, -10, 28], l: 762, h: 462, ep: 1.6, opacite: 0.35, mat: "ceramique|#A06A2C" },
    poudre2: { f: "zone", en: [-190, -10, 28], l: 740, h: 440, ep: 2, opacite: 0.28, mat: "mat|#F4EBD9" },
    v3: { f: "zone", en: [-190, -10, 28], l: 762, h: 462, ep: 2.4, opacite: 0.35, mat: "ceramique|#A06A2C" },
    // Le matériel, à droite du plateau
    pot: { f: "objet", b: "pot_vernis", en: [400, 190] },
    diluant: { f: "objet", b: "bidon_solvant", en: [650, 230], tourne: [0, 0, 180] },
    baguette: { f: "tube", en: [364, 190, 0], pts: [[356, 184, 22], [398, 214, 190]], d: 8, mat: "pin|#D9BC8C", cache: true },
    feuille1: { f: "boite", en: [420, -190], l: 230, h: 115, ep: 1, a: 8, mat: "enduit|#6F6A66" },
    feuille2: { f: "boite", en: [432, -183, 1], l: 230, h: 115, ep: 1, a: -5, mat: "enduit|#7A7570" },
    gants: { f: "objet", b: "gants", en: [660, -130], ech: 0.7 },
    // Au sol : l'aspirateur et la poussière à prendre
    aspirateur: { f: "objet", b: "aspirateur_main", sur: "sol", en: [700, -330] },
    miettes1: { f: "zone", fait: true, rond: true, sur: "sol", en: [-40, -330], l: 330, h: 150, ep: 0.6, opacite: 0.6, mat: "mat|#DCC49A" },
    miettes2: { f: "zone", fait: true, rond: true, sur: "sol", en: [120, -250], l: 260, h: 120, ep: 0.8, opacite: 0.6, mat: "mat|#DCC49A" },
    miettes3: { f: "zone", fait: true, rond: true, sur: "sol", en: [-150, -200], l: 200, h: 90, ep: 1, opacite: 0.6, mat: "mat|#DCC49A" },
    miettes4: { f: "zone", fait: true, rond: true, sur: "sol", en: [250, -360], l: 220, h: 100, ep: 1.2, opacite: 0.6, mat: "mat|#DCC49A" }
  },
  etapes: [
    { titre: "Dépoussiérer à fond", gestes: [
      { g: "cadre", vers: [340, -240, 120], sur: "sol", large: 1250, el: 40 },
      { g: "changer", quoi: "aspirateur", pos: [-330, 40, 0], duree: 2.4, dit: "Aspire bois, plan de travail et sol." },
      { g: "changer", quoi: ["miettes2", "miettes4"], alpha: 0, duree: 0.6 },
      { g: "changer", quoi: "aspirateur", pos: [-620, 30, 0], duree: 2.4 },
      { g: "changer", quoi: ["miettes1", "miettes3"], alpha: 0, duree: 0.6 },
      { g: "cadre", vers: [-150, -10, 30], large: 860, el: 50 },
      { g: "essuyer", avec: "chiffon", quoi: "poussiere", retire: true, sens: "u", dit: "Microfibre à peine humide." },
      { g: "attendre", duree: 4, dit: "Attends 15 minutes que l'air se calme." }
    ] },
    { titre: "Couche d'impression diluée", gestes: [
      { g: "cadre", vers: [450, 200, 60], large: 560, el: 44 },
      { g: "changer", quoi: "diluant", pos: [-130, 10, 0], duree: 1.8, dit: "Dilue selon la notice." },
      { g: "montrer", quoi: "baguette", de: [40, 30, 140], duree: 1.2 },
      { g: "changer", quoi: "baguette", pos: [18, 14, 0], duree: 1 },
      { g: "changer", quoi: "baguette", pos: [-6, 20, 0], duree: 1 },
      { g: "changer", quoi: "baguette", pos: [0, 0, 0], duree: 1 },
      { g: "retirer", quoi: "baguette", vers: [40, 30, 160], duree: 1 },
      { g: "cadre", vers: [-150, -10, 30], large: 860, el: 50 },
      { g: "peindre", avec: "brosse_plate", quoi: "v1", couche: 1, sens: "u", dit: "Applique dans le sens du fil." },
      { g: "balayer", avec: "brosse_plate", quoi: "v1", depose: false, sens: "u", passes: 2, vit: 220, dit: "Lisse d'un passage léger, bout à bout." }
    ] },
    { titre: "Égrener", gestes: [
      { g: "changer", quoi: "v1", ton: 1, duree: 1 },
      { g: "cadre", vers: [-150, -10, 30], large: 800, el: 50 },
      { g: "poncer", avec: "cale", quoi: "poudre1", depose: true, couche: 1, tours: 1, sens: "u", vit: 200, dit: "Égrène au 240, sans appuyer." },
      { g: "essuyer", avec: "chiffon", quoi: "poudre1", retire: true, sens: "u", vit: 200, dit: "Aspire et passe la microfibre." }
    ] },
    { titre: "Deux couches de finition", gestes: [
      { g: "cadre", vers: [-180, -30, 30], large: 700, el: 48, az: -52 },
      { g: "peindre", avec: "brosse_plate", quoi: "v2", couche: 1, forme: "croise", sens: "v", vit: 180, dit: "Croise, puis lisse dans le sens du fil." },
      { g: "cadre", vers: [-150, -10, 30], large: 860, el: 50 },
      { g: "poncer", avec: "cale", quoi: "poudre2", depose: true, couche: 1, tours: 1, sens: "u", vit: 200, dit: "Égrène et dépoussière entre les couches." },
      { g: "essuyer", avec: "chiffon", quoi: "poudre2", retire: true, sens: "u", vit: 200 },
      { g: "peindre", avec: "brosse_plate", quoi: "v3", couche: 1, sens: "u", vit: 160, dit: "Troisième couche de la même façon. Ne reprends pas une zone qui tire." }
    ] },
    { titre: "Laisser durcir", gestes: [
      { g: "cadre", vers: [-190, -30, 30], large: 700, el: 24, az: -34, duree: 3 },
      { g: "attendre", duree: 9, dit: "Rien dessus pendant 48 h." },
      { g: "cadre", vers: [-150, -10, 30], large: 980, el: 44, duree: 3 },
      { g: "attendre", duree: 10, dit: "Pas de nettoyage humide pendant une semaine." }
    ] }
  ]
});
