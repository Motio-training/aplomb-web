// Film du tutoriel « Huiler un plan de travail ». Langage : docs/films-tutoriels.md.
Film.definir("huiler-plan", {
  titre: "Huiler un plan de travail",
  lieu: { sorte: "piece", sur: "etabli", mur: "mur|#D6CFC2", supports: {
    // Le chant de devant du plan, et le chant du fond de la découpe d'évier (tournés vers soi)
    chant: { o: [0, -750, 940], u: [1, 0, 0], v: [0, 0, 1], main: [0.5, 0.87] },
    decoupe: { o: [0, -330, 940], u: [1, 0, 0], v: [0, 0, 1], main: [0.5, 0.87] }
  } },
  elements: {
    // Le plan en bois brut, sur deux tasseaux, avec sa découpe d'évier
    cale1: { f: "boite", en: [-600, 0], l: 50, h: 560, ep: 40, mat: "resineux|#D9BE92" },
    cale2: { f: "boite", en: [370, 0], l: 50, h: 560, ep: 40, mat: "resineux|#D9BE92" },
    gauche: { f: "boite", en: [-420, 0, 40], l: 640, h: 540, ep: 38, mat: "chenefil|#C9A878" },
    droite: { f: "boite", en: [360, 0, 40], l: 120, h: 540, ep: 38, mat: "chenefil|#C9A878" },
    devant: { f: "boite", en: [100, -210, 40], l: 400, h: 120, ep: 38, mat: "chenefil|#C9A878" },
    fond: { f: "boite", en: [100, 210, 40], l: 400, h: 120, ep: 38, mat: "chenefil|#C9A878" },
    // Première couche : le bois fonce ; l'huile en trop brille dessus
    h_chant: { f: "zone", sur: "chant", en: [-160, 19], l: 1150, h: 34, ep: 0.6, opacite: 0.5, mat: "laque|#8E5A20" },
    h_decoupe: { f: "zone", sur: "decoupe", en: [100, 19], l: 392, h: 34, ep: 0.6, opacite: 0.5, mat: "laque|#8E5A20" },
    h_gauche: { f: "zone", en: [-420, 0, 78], l: 624, h: 524, ep: 0.5, opacite: 0.5, mat: "laque|#8E5A20" },
    h_devant: { f: "zone", en: [160, -210, 78], l: 496, h: 104, ep: 0.8, opacite: 0.5, mat: "laque|#8E5A20" },
    h_fond: { f: "zone", en: [160, 210, 78], l: 496, h: 104, ep: 0.8, opacite: 0.5, mat: "laque|#8E5A20" },
    h_droite: { f: "zone", en: [360, 0, 78], l: 104, h: 286, ep: 1.1, opacite: 0.5, mat: "laque|#8E5A20" },
    e_gauche: { f: "zone", en: [-420, 0, 78], l: 610, h: 510, ep: 1.6, opacite: 0.4, mat: "ceramique|#5E3410" },
    e_devant: { f: "zone", en: [160, -210, 78], l: 496, h: 96, ep: 1.9, opacite: 0.4, mat: "ceramique|#5E3410" },
    e_fond: { f: "zone", en: [160, 210, 78], l: 496, h: 96, ep: 1.9, opacite: 0.4, mat: "ceramique|#5E3410" },
    e_droite: { f: "zone", en: [360, 0, 78], l: 96, h: 286, ep: 2, opacite: 0.4, mat: "ceramique|#5E3410" },
    // Entre les couches : la poudre d'égrenage, puis la couche suivante, plus profonde
    poudre: { f: "zone", en: [-420, 0, 78], l: 600, h: 500, ep: 2.2, opacite: 0.35, mat: "mat|#F0E4CC" },
    c2: { f: "zone", en: [-420, 0, 78], l: 624, h: 524, ep: 2.6, opacite: 0.35, mat: "laque|#7A4816" },
    c2_devant: { f: "zone", en: [160, -210, 78], l: 496, h: 104, ep: 2.8, opacite: 0.35, mat: "laque|#7A4816" },
    c2_fond: { f: "zone", en: [160, 210, 78], l: 496, h: 104, ep: 2.8, opacite: 0.35, mat: "laque|#7A4816" },
    c2_droite: { f: "zone", en: [360, 0, 78], l: 104, h: 286, ep: 3, opacite: 0.35, mat: "laque|#7A4816" },
    e2: { f: "zone", en: [-420, 0, 78], l: 610, h: 510, ep: 3.4, opacite: 0.4, mat: "ceramique|#5A3210" },
    e2_devant: { f: "zone", en: [160, -210, 78], l: 496, h: 96, ep: 3.6, opacite: 0.4, mat: "ceramique|#5A3210" },
    e2_fond: { f: "zone", en: [160, 210, 78], l: 496, h: 96, ep: 3.6, opacite: 0.4, mat: "ceramique|#5A3210" },
    e2_droite: { f: "zone", en: [360, 0, 78], l: 96, h: 286, ep: 3.7, opacite: 0.4, mat: "ceramique|#5A3210" },
    // Le bois saturé : les gouttes d'eau perlent
    goutte1: { f: "pate", en: [-470, -60, 81], d: 26, ep: 8, mat: "ceramique|#A9793F" },
    goutte2: { f: "pate", en: [-425, -25, 81], d: 18, ep: 6, mat: "ceramique|#A9793F" },
    goutte3: { f: "pate", en: [-380, -80, 81], d: 22, ep: 7, mat: "ceramique|#A9793F" },
    // Entretien : le bois mouillé par l'éponge, puis la couche fine
    mouille: { f: "zone", en: [-420, 0, 78], l: 610, h: 510, ep: 3.8, opacite: 0.4, mat: "ceramique|#4E3218" },
    fine: { f: "zone", en: [-420, 0, 78], l: 610, h: 510, ep: 4.2, opacite: 0.4, mat: "ceramique|#5A3210" },
    // Le matériel, à droite
    huile: { f: "objet", b: "huile_bois", en: [695, 220], tourne: [0, 0, -90] },
    feuille1: { f: "boite", en: [640, -75], l: 230, h: 115, ep: 1, a: 98, mat: "enduit|#6F6A66" },
    feuille2: { f: "boite", en: [647, -67, 1], l: 230, h: 115, ep: 1, a: 85, mat: "enduit|#7A7570" },
    gants: { f: "objet", b: "gants", en: [640, -255], ech: 0.7 },
    // Au sol : le seau d'eau pour les chiffons, et son couvercle
    seau: { f: "objet", b: "seau", sur: "sol", en: [220, -120] },
    eau: { f: "disque", sur: "sol", en: [220, -120, 170], d: 262, ep: 1, mat: "ceramique|#8FA6AC" },
    couvercle: { f: "disque", sur: "sol", en: [540, -60], d: 316, ep: 14, mat: "plastique|#2A2C2E" }
  },
  etapes: [
    { titre: "Huiler toutes les faces", gestes: [
      { g: "cadre", vers: [0, 0, 40], large: 1500, el: 48 },
      { g: "cadre", vers: [-150, -40, 60], large: 960, el: 54 },
      { g: "peindre", avec: "chiffon", quoi: "h_gauche", couche: 1, sens: "u", dit: "Huile au chiffon, généreusement, dans le sens du fil." },
      { g: "peindre", avec: "chiffon", quoi: "h_devant", couche: 1, sens: "u" },
      { g: "peindre", avec: "chiffon", quoi: "h_droite", couche: 1, sens: "v" },
      { g: "peindre", avec: "chiffon", quoi: "h_fond", couche: 1, sens: "u" },
      { g: "peindre", avec: "chiffon", quoi: "h_decoupe", couche: 1, sens: "u", dit: "Dessus, dessous, chants, découpes." },
      { g: "cadre", vers: [-150, -240, 40], large: 900, el: 24 },
      { g: "attendre", duree: 0.1 },
      { g: "peindre", avec: "chiffon", quoi: "h_chant", couche: 1, sens: "u" },
      { g: "cadre", vers: [-150, -40, 60], large: 960, el: 54 },
      { g: "montrer", quoi: ["e_gauche", "e_devant", "e_fond", "e_droite"], duree: 1 },
      { g: "attendre", duree: 4, dit: "Laisse pénétrer 15 à 20 minutes." }
    ] },
    { titre: "Essuyer l'excédent", gestes: [
      { g: "cadre", vers: [-150, -40, 60], large: 960, el: 54 },
      { g: "essuyer", avec: "chiffon", quoi: "e_gauche", retire: true, sens: "u", dit: "Essuie tout l'excédent avec un chiffon propre." },
      { g: "essuyer", avec: "chiffon", quoi: "e_devant", retire: true, sens: "u" },
      { g: "essuyer", avec: "chiffon", quoi: "e_droite", retire: true, sens: "v" },
      { g: "essuyer", avec: "chiffon", quoi: "e_fond", retire: true, sens: "u" },
      { g: "cadre", vers: [220, -170, 60], sur: "sol", large: 860, el: 46 },
      { g: "tenir", avec: "chiffon", sur: "sol", en: [-150, -300], duree: 3, dit: "Étale les chiffons à plat dehors, ou plonge-les dans le seau d'eau fermé." },
      { g: "tenir", avec: "chiffon", sur: "sol", en: [220, -120, 200], duree: 2.5, vite: 2 },
      { g: "attendre", duree: 0.2 },
      { g: "changer", quoi: "couvercle", pos: [-320, -60, 330], duree: 1.4 },
      { g: "changer", quoi: "couvercle", pos: [-320, -60, 258], duree: 0.8 }
    ] },
    { titre: "Recommencer", gestes: [
      { g: "cadre", vers: [-250, -40, 60], large: 880, el: 54 },
      { g: "poncer", avec: "cale", quoi: "poudre", depose: true, couche: 1, tours: 1, sens: "u", vit: 280, dit: "Égrène au 240, dépoussière." },
      { g: "essuyer", avec: "chiffon", quoi: "poudre", retire: true, sens: "u", vit: 280 },
      { g: "peindre", avec: "chiffon", quoi: "c2", couche: 1, sens: "u", dit: "Nouvelle couche, attente, essuyage." },
      { g: "peindre", avec: "chiffon", quoi: "c2_devant", couche: 1, sens: "u" },
      { g: "peindre", avec: "chiffon", quoi: "c2_droite", couche: 1, sens: "v" },
      { g: "peindre", avec: "chiffon", quoi: "c2_fond", couche: 1, sens: "u" },
      { g: "montrer", quoi: ["e2", "e2_devant", "e2_fond", "e2_droite"], duree: 1 },
      { g: "attendre", duree: 1 },
      { g: "essuyer", avec: "chiffon", quoi: "e2", retire: true, sens: "u" },
      { g: "essuyer", avec: "chiffon", quoi: "e2_devant", retire: true, sens: "u" },
      { g: "essuyer", avec: "chiffon", quoi: "e2_droite", retire: true, sens: "v" },
      { g: "essuyer", avec: "chiffon", quoi: "e2_fond", retire: true, sens: "u" },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: [-425, -55, 80], large: 300, el: 38 },
      { g: "montrer", quoi: ["goutte1", "goutte2", "goutte3"], duree: 0.8, dit: "Recommence jusqu'à ce que le bois ne boive plus." },
      { g: "attendre", duree: 3 },
      { g: "changer", quoi: ["goutte1", "goutte2", "goutte3"], alpha: 0, duree: 0.4 }
    ] },
    { titre: "Laisser durcir et entretenir", gestes: [
      { g: "cadre", vers: [-150, 0, 60], large: 1050, el: 46 },
      { g: "attendre", duree: 5, dit: "Laisse durcir le temps indiqué." },
      { g: "cadre", vers: [-280, -40, 60], large: 860, el: 54 },
      { g: "balayer", avec: "eponge", quoi: "mouille", couche: 1, sens: "u", vit: 180, dit: "Entretien : nettoie, laisse sécher, couche fine, essuie." },
      { g: "changer", quoi: "mouille", alpha: 0, duree: 2 },
      { g: "peindre", avec: "chiffon", quoi: "fine", couche: 1, sens: "u" },
      { g: "essuyer", avec: "chiffon", quoi: "fine", retire: true, sens: "u" },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: [-100, 0, 40], large: 1200, el: 42 },
      { g: "attendre", duree: 3 }
    ] }
  ]
});
