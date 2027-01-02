// Film du tutoriel « Poser un détecteur de fumée ». Langage : docs/films-tutoriels.md.
Film.definir("detecteur-fumee", {
  titre: "Poser un détecteur de fumée",
  lieu: { sorte: "piece", sur: "plafond", mur: "mur|#EDE8DD" },
  elements: {
    // Sur l'établi, ce qu'on a acheté et ce qui sert : le détecteur et son embase, chevilles et vis, le support aimanté,
    // le sac, la pile, le feutre, les lunettes.
    det_table: { f: "objet", b: "detecteur_fumee", k: 0, sur: "etabli", en: [-620, 60] },
    embase_table: { f: "objet", b: "detecteur_fumee", k: 1, sur: "etabli", en: [-470, 60] },
    chev_a: { f: "objet", b: "chevilles", k: 4, sur: "etabli", en: [-385, 120] },
    chev_b: { f: "objet", b: "chevilles", k: 5, sur: "etabli", en: [-350, 120] },
    vis_a: { f: "objet", b: "chevilles", k: 0, sur: "etabli", en: [-390, 30] },
    vis_b: { f: "objet", b: "chevilles", k: 1, sur: "etabli", en: [-340, 30] },
    aimant_a: { f: "objet", b: "pastille_aimant", k: 0, sur: "etabli", en: [-265, 80] },
    aimant_b: { f: "objet", b: "pastille_aimant", k: 1, sur: "etabli", en: [-175, 80] },
    sac: { f: "objet", b: "sac_poubelle", ech: 0.6, sur: "etabli", en: [90, 90] },
    lunettes: { f: "objet", b: "lunettes", sur: "etabli", en: [-610, -180] },
    feutre: { f: "objet", b: "feutre", k: 0, sur: "etabli", en: [-380, -230] },
    pile: { f: "objet", b: "piles", k: 0, sur: "etabli", en: [-60, -230] },
    // Le détecteur retourné, le temps de mettre la pile.
    det_dos: { f: "objet", b: "detecteur_fumee", k: 0, sur: "etabli", tourne: [180, 0, 0], en: [-200, -110] },
    // Au plafond : le luminaire, l'emplacement choisi au milieu, l'escabeau dessous.
    luminaire: { f: "objet", b: "ampoule_douille", debout: true, en: [-600, 300] },
    escabeau: { f: "objet", b: "escabeau_scan", sur: "sol", en: [520, -450] },
    embase_p: { f: "objet", b: "detecteur_fumee", k: 1, en: [0, 300] },
    mq1: { f: "trait", pts: [[-47, 300, 0.4], [-33, 300, 0.4]], l: 2.2, couleur: "#2E2E2E" },
    mq2: { f: "trait", pts: [[33, 300, 0.4], [47, 300, 0.4]], l: 2.2, couleur: "#2E2E2E" },
    t1: { f: "trou", en: [-40, 300], d: 6, prof: 32 },
    t2: { f: "trou", en: [40, 300], d: 6, prof: 32 },
    c1: { f: "cheville", en: [-40, 300], d: 6, long: 30 },
    c2: { f: "cheville", en: [40, 300], d: 6, long: 30 },
    embase: { f: "objet", b: "detecteur_fumee", k: 1, en: [0, 300] },
    v1: { f: "vis", en: [-40, 300, 3], d: 4, long: 30 },
    v2: { f: "vis", en: [40, 300, 3], d: 4, long: 30 },
    det: { f: "objet", b: "detecteur_fumee", k: 0, en: [0, 300, 6] },
    led: { f: "disque", en: [0, 322, 46.4], d: 6, ep: 0.6, mat: "laque|#FF3B1F" }
  },
  etapes: [
    { titre: "Choisir l'emplacement", gestes: [
      { g: "cadre", sur: "etabli", vers: [-330, -40, 20], large: 900 },
      { g: "attendre", duree: 2.4 },
      { g: "cadre", vers: [-200, 300, 0], large: 1700 },
      { g: "tenir", avec: "metre", en: [-300, 300], long: 560, duree: 3, dit: "Choisis le milieu du plafond, à plus de 10 cm des murs et du luminaire." },
      { g: "cadre", vers: [0, 300, 0], large: 2600 },
      { g: "dit", dit: "Éloigne-toi de la cuisine, de la salle de bains et d'une bouche de ventilation.", duree: 5.2 }
    ] },
    { titre: "Repérer et percer", gestes: [
      { g: "cadre", vers: [0, 300, 30], large: 380 },
      { g: "poser", quoi: "embase_p", de: [0, 60, 300], duree: 1.8, dit: "Présente l'embase et marque les deux trous." },
      { g: "tracer", quoi: "mq1" },
      { g: "tracer", quoi: "mq2" },
      { g: "attendre", duree: 0.2 },
      { g: "retirer", quoi: "embase_p", vers: [0, 60, 300], duree: 1.4 },
      { g: "controler", avec: "detecteur", en: [0, 300], duree: 2.8, dit: "Passe le détecteur de matériaux sur les marques." },
      { g: "cadre", sur: "etabli", vers: [-270, 60, 40], large: 1000 },
      { g: "changer", quoi: "det_table", pos: [710, 30, 60], alpha: 0, duree: 2.4, dit: "Mets le détecteur dans un sac, loin du perçage." },
      { g: "cadre", vers: [0, 300, 30], large: 380 },
      { g: "changer", quoi: ["embase_table", "chev_a", "chev_b", "vis_a", "vis_b"], alpha: 0, duree: 0.01 },
      { g: "percer", quoi: ["t1", "t2"], avec: "perceuse", prof: 32, dit: "Perce au diamètre de la notice, puis enfonce les chevilles." },
      { g: "poser", quoi: "c1", de: [0, 30, 110], duree: 1.4 },
      { g: "poser", quoi: "c2", de: [0, 30, 110], duree: 1.4 },
      { g: "poser", quoi: "embase", de: [0, 60, 300], duree: 1.6 },
      { g: "visser", quoi: ["v1", "v2"], avec: "tournevis_cruciforme", dit: "Visse l'embase sans la déformer." }
    ] },
    { titre: "Mettre la pile et fermer", gestes: [
      { g: "cadre", sur: "etabli", vers: [-200, -130, 30], large: 520 },
      { g: "poser", quoi: "det_dos", de: [290, 200, 120], duree: 1.8 },
      { g: "changer", quoi: "pile", pos: [-140, 120, 60], duree: 1.4, dit: "Tire la languette ou installe la pile dans le bon sens." },
      { g: "changer", quoi: "pile", pos: [-140, 120, 14], duree: 0.8 },
      { g: "changer", quoi: "pile", alpha: 0, duree: 0.2 },
      { g: "changer", quoi: "feutre", pos: [328, 120, 10], duree: 1.6, dit: "Écris la date de pose au feutre, sur la tranche." },
      { g: "changer", quoi: "feutre", pos: [328, 132, 10], duree: 0.9 },
      { g: "changer", quoi: "feutre", pos: [0, 0, 0], duree: 1.4 },
      { g: "changer", quoi: "det_dos", pos: [80, 260, 520], alpha: 0, duree: 1.8 },
      { g: "cadre", vers: [0, 300, 40], large: 380 },
      { g: "poser", quoi: "det", de: [0, 80, 320], duree: 2.2, dit: "Présente le détecteur sur l'embase et tourne jusqu'au clic." },
      { g: "tourner", quoi: "det", angle: 35, duree: 1.4 }
    ] },
    { titre: "Tester et organiser", gestes: [
      { g: "cadre", vers: [0, 300, 40], large: 300 },
      { g: "montrer", quoi: "led", de: [0, 0, 0], duree: 0.05, dit: "Préviens tout le monde, puis appuie sur le bouton de test." },
      { g: "attendre", duree: 1.2 },
      { g: "changer", quoi: "led", alpha: 0, duree: 0.3 },
      { g: "attendre", duree: 1.2 },
      { g: "cadre", vers: [0, 300, 200], large: 2600 },
      { g: "dit", dit: "Vérifie qu'on l'entend depuis chaque lit, porte fermée.", duree: 4.2 },
      { g: "dit", dit: "Crée un rappel mensuel dans l'appli.", duree: 3 }
    ] }
  ]
});
