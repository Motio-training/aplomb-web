// Film du tutoriel « Détartrer un mousseur ». Langage : docs/films-tutoriels.md.
Film.definir("detartrer-mousseur", {
  titre: "Détartrer un mousseur",
  lieu: { sorte: "piece", mur: "mur|#E6E9E6", sol: "carrelage|#C9C4BA" },
  elements: {
    meuble: { f: "objet", b: "meuble_vasque", sur: "sol", tourne: [0, 0, 12.3], en: [43, 756, 316] },
    mitigeur: { f: "objet", b: "mitigeur_sans_mousseur", centre: false, sur: "sol", en: [33, 936, 877] },
    bouchon: { f: "disque", sur: "sol", en: [47, 754, 790], d: 46, ep: 8, mat: "plastique|#2A2A2A" },
    seau: { f: "objet", b: "seau", sur: "sol", en: [-640, 560] },
    // Le mousseur : la bague au bout du bec, puis le joint et le diffuseur qui en sortent.
    bague: { f: "objet", b: "mousseur", k: 0, sur: "sol", tourne: [61, 0, 0], en: [33, 835, 949] },
    jet: { f: "jet", sur: "sol", en: [33, 828, 0], pts: [[33, 830, 950], [33, 828, 900], [33, 826, 822]], d: 13 },
    joint: { f: "objet", b: "mousseur", k: 2, sur: "sol", en: [382, 760, 883] },
    diffuseur: { f: "objet", b: "mousseur", k: 1, sur: "sol", en: [382, 690, 883] },
    torchon: { f: "boite", sur: "sol", en: [382, 720, 880], l: 122, h: 330, ep: 3, r: 2, mat: "tissu|#D8D2C2" },
    chiffon: { f: "objet", b: "essuie_tout", k: 1, ech: 0.5, sur: "sol", en: [-290, 590, 880] },
    vinaigre: { f: "objet", b: "vinaigre", sur: "sol", en: [-310, 940, 880] },
    verre: { f: "objet", b: "recipient", k: 0, sur: "sol", en: [-292, 760, 880] },
    aiguille: { f: "objet", b: "aiguille", sur: "sol", en: [382, 600, 883] }
  },
  etapes: [
    { titre: "Dévisser", gestes: [
      { g: "cadre", vers: [43, 800, 246], large: 1000, el: 30 },
      { g: "poser", quoi: "bouchon", de: [0, -40, 160], duree: 2.2, dit: "Bouche la bonde pour ne rien perdre." },
      { g: "cadre", vers: [33, 948, 150], large: 170, el: -6 },
      { g: "dit", dit: "Regarde le mousseur par en dessous.", duree: 4 },
      { g: "changer", quoi: "chiffon", pos: [323, 245, 58], duree: 2.4, dit: "S'il résiste, pince multiprise avec un chiffon." },
      { g: "tenir", avec: "pince", en: [33, 958, 166], angle: -50, incl: 35, duree: 3 },
      { g: "changer", quoi: "chiffon", pos: [0, 0, 0], duree: 2 },
      { g: "tourner", quoi: "bague", angle: -360, duree: 3, dit: "Tourne-le dans le sens inverse des aiguilles d'une montre." },
      { g: "changer", quoi: "bague", pos: [0, -14, -26], duree: 2.4 },
      { g: "dit", dit: "Certains mousseurs encastrés se dévissent avec une petite clé fournie avec le robinet.", duree: 4.5 }
    ] },
    { titre: "Démonter", gestes: [
      { g: "cadre", vers: [200, 960, 182], large: 520, el: 30 },
      { g: "poser", quoi: "torchon", de: [0, -200, 80], duree: 1.8 },
      { g: "changer", quoi: "bague", pos: [349, -5, -66], penche: [29, 0, 0], duree: 3 },
      { g: "cadre", vers: [382, 950, 260], large: 260, el: 40 },
      { g: "poser", quoi: "joint", de: [0, 70, 12], duree: 2.4, dit: "Sors de la bague le joint." },
      { g: "poser", quoi: "diffuseur", de: [0, 140, 10], duree: 2.6, dit: "Puis le diffuseur avec sa grille." },
      { g: "dit", dit: "Pose-les dans l'ordre.", duree: 4 }
    ] },
    { titre: "Tremper", gestes: [
      { g: "cadre", vers: [43, 950, 230], large: 900, el: 34 },
      { g: "poser", quoi: "verre", de: [-60, -200, 120], duree: 2 },
      { g: "poser", quoi: "vinaigre", de: [-80, -200, 120], duree: 2, dit: "Du vinaigre blanc, tiède si possible." },
      { g: "changer", quoi: "bague", pos: [-325, -62, -52], duree: 2.6, dit: "Immerge toutes les pièces dans le vinaigre blanc." },
      { g: "changer", quoi: "diffuseur", pos: [-664, 65, 5], duree: 2.6 },
      { g: "changer", quoi: "joint", pos: [-684, -30, 5], duree: 2.6 },
      { g: "cadre", vers: [-292, 950, 240], large: 300, el: 34 },
      { g: "attendre", duree: 4, dit: "Laisse tremper : le calcaire se dissout avec le temps, pas avec la force." },
      { g: "changer", quoi: "joint", pos: [0, 0, 0], duree: 3, dit: "N'y laisse pas le joint plus que nécessaire." },
      { g: "attendre", duree: 4, dit: "Le dépôt blanc a disparu des grilles." }
    ] },
    { titre: "Brosser et remonter", gestes: [
      { g: "cadre", vers: [43, 950, 230], large: 900, el: 34 },
      { g: "changer", quoi: "bague", pos: [349, -5, -66], duree: 1.4 },
      { g: "changer", quoi: "diffuseur", pos: [0, 0, 0], duree: 1.2 },
      { g: "cadre", vers: [382, 950, 260], large: 300, el: 40 },
      { g: "suivre", avec: "brosse_dure", sur: "sol", pts: [[382, 835, 904], [382, 685, 904], [386, 830, 904], [378, 690, 904], [382, 830, 904]], duree: 4, dit: "Brosse et rince." },
      { g: "attendre", duree: 0.2 },
      { g: "changer", quoi: "aiguille", pos: [0, 90, 20], duree: 2.4, dit: "Débouche les trous restants avec une aiguille." },
      { g: "changer", quoi: "aiguille", pos: [0, 0, 0], duree: 1.8 },
      { g: "changer", quoi: "joint", pos: [0, 70, 12], duree: 2.2, dit: "Remonte dans l'ordre, joint compris." },
      { g: "changer", quoi: "joint", alpha: 0, duree: 0.3 },
      { g: "changer", quoi: "diffuseur", pos: [0, 140, 10], duree: 2.4 },
      { g: "changer", quoi: "diffuseur", alpha: 0, duree: 0.3 },
      { g: "cadre", vers: [200, 960, 182], large: 520, el: 30 },
      { g: "changer", quoi: "bague", pos: [0, -14, -26], penche: [0, 0, 0], duree: 3 },
      { g: "cadre", vers: [33, 948, 150], large: 170, el: -6 },
      { g: "changer", quoi: "bague", pos: [0, 0, 0], duree: 3, dit: "Revisse à la main." },
      { g: "cadre", vers: [33, 960, 82], large: 520 },
      { g: "couler", quoi: "jet", duree: 4, dit: "Fais couler : le jet est droit et régulier, et le filetage ne goutte pas." }
    ] }
  ]
});
