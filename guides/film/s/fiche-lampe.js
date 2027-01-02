// Film du tutoriel « Remplacer la fiche d'une lampe ». Langage : docs/films-tutoriels.md.
Film.definir("fiche-lampe", {
  titre: "Remplacer la fiche d'une lampe",
  lieu: { sorte: "piece", mur: "mur|#EDE8DD" },
  elements: {
    // La prise au-dessus de l'établi, et la poubelle à côté.
    prise: { f: "objet", b: "prise", k: 0, debout: true, en: [500, 1150, -12] },
    poubelle: { f: "objet", b: "poubelle_chantier", sur: "sol", en: [1100, 520] },
    // Le câble de la lampe, qui arrive du sol par le bout de l'établi, et son ancienne fiche : son corps, ses deux broches.
    gaine: { f: "tube", sur: "etabli", en: [40, 100], pts: [[-1500, 60, -896], [-930, 60, -896], [-880, 60, -700], [-868, 60, -40], [-850, 60, 5], [-800, 60, 3.5], [-300, 80, 3.5], [-100, 100, 3.5], [40, 100, 3.5]], d: 7, mat: "plastique|#2B2B2B" },
    gaine_bout: { f: "tube", sur: "etabli", en: [42, 100], pts: [[40, 100, 3.5], [70, 100, 3.5]], d: 7, mat: "plastique|#2B2B2B" },
    v_bout: { f: "tube", sur: "etabli", en: [70, 100], pts: [[70, 100, 3.5], [82, 100, 9], [92, 100, 19]], d: 7, mat: "plastique|#2B2B2B" },
    v_fiche: { f: "tube", sur: "etabli", en: [110, 100], pts: [[92, 100, 19], [128, 100, 19]], d: 38, mat: "plastique|#D9D4C4" },
    v_b1: { f: "tube", sur: "etabli", en: [128, 90.5], pts: [[128, 90.5, 19], [147, 90.5, 19]], d: 4.8, mat: "laiton|#C9B37A" },
    v_b2: { f: "tube", sur: "etabli", en: [128, 109.5], pts: [[128, 109.5, 19], [147, 109.5, 19]], d: 4.8, mat: "laiton|#C9B37A" },
    // Sous la gaine : les trois fils, leur isolant à dénuder, le cuivre, les embouts.
    ph_s: { f: "tube", sur: "etabli", en: [60, 98.3], pts: [[38, 98.3, 2.6], [60, 98.3, 2.6]], d: 2.4, mat: "plastique|#7B4A2B" },
    n_s: { f: "tube", sur: "etabli", en: [60, 101.7], pts: [[38, 101.7, 2.6], [60, 101.7, 2.6]], d: 2.4, mat: "plastique|#2F6FD0" },
    t_s: { f: "tube", sur: "etabli", en: [60, 100], pts: [[38, 100, 4.9], [60, 100, 4.9]], d: 2.4, mat: "plastique|#8DB92E" },
    ph_cu: { f: "tube", sur: "etabli", en: [60, 98.3], pts: [[59.5, 98.3, 2.6], [70, 98.3, 2.6]], d: 1.3, mat: "laiton|#C98445" },
    n_cu: { f: "tube", sur: "etabli", en: [60, 101.7], pts: [[59.5, 101.7, 2.6], [70, 101.7, 2.6]], d: 1.3, mat: "laiton|#C98445" },
    t_cu: { f: "tube", sur: "etabli", en: [60, 100], pts: [[59.5, 100, 4.9], [70, 100, 4.9]], d: 1.3, mat: "laiton|#C98445" },
    ph_iso: { f: "tube", sur: "etabli", en: [60, 98.3], pts: [[60, 98.3, 2.6], [70, 98.3, 2.6]], d: 2.4, mat: "plastique|#7B4A2B" },
    n_iso: { f: "tube", sur: "etabli", en: [60, 101.7], pts: [[60, 101.7, 2.6], [70, 101.7, 2.6]], d: 2.4, mat: "plastique|#2F6FD0" },
    t_iso: { f: "tube", sur: "etabli", en: [60, 100], pts: [[60, 100, 4.9], [70, 100, 4.9]], d: 2.4, mat: "plastique|#8DB92E" },
    emb_ph: { f: "tube", sur: "etabli", en: [64, 98.3], pts: [[57.5, 98.3, 2.6], [70.5, 98.3, 2.6]], d: 2.9, mat: "acier" },
    emb_n: { f: "tube", sur: "etabli", en: [64, 101.7], pts: [[57.5, 101.7, 2.6], [70.5, 101.7, 2.6]], d: 2.9, mat: "acier" },
    emb_t: { f: "tube", sur: "etabli", en: [64, 100], pts: [[57.5, 100, 4.9], [70.5, 100, 4.9]], d: 2.9, mat: "acier" },
    // Le matériel : la fiche neuve fermée par son capot, les embouts, la pince à sertir.
    fiche: { f: "objet", b: "fiche", k: 0, sur: "etabli", tourne: [0, 0, 149], en: [230, -120] },
    capot: { f: "objet", b: "fiche", k: 1, sur: "etabli", tourne: [0, 0, 149], en: [222, -120, 17] },
    embouts: { f: "objet", b: "embouts_cablage", sur: "etabli", en: [170, 215] },
    sertir: { f: "objet", b: "pince_sertir_embouts", sur: "etabli", tourne: [0, 0, 180], en: [370, 60] },
    // Chaque fil sur sa borne, dans la fiche.
    ph_f: { f: "tube", sur: "etabli", en: [74, 88.5], cache: true, pts: [[38, 98.3, 2.6], [50, 96, 6], [62, 90, 10], [74, 88.5, 10]], d: 2.4, mat: "plastique|#7B4A2B" },
    n_f: { f: "tube", sur: "etabli", en: [74, 111.5], cache: true, pts: [[38, 101.7, 2.6], [50, 104, 6], [62, 110, 10], [74, 111.5, 10]], d: 2.4, mat: "plastique|#2F6FD0" },
    t_f: { f: "tube", sur: "etabli", en: [67, 100], cache: true, pts: [[38, 100, 4.9], [48, 100, 8], [58, 100, 11], [67, 100, 10]], d: 2.4, mat: "plastique|#8DB92E" },
    // La fiche refermée, présentée devant la prise avec son câble, puis branchée.
    fiche2: { f: "objet", b: "fiche", k: 0, sur: "etabli", tourne: [0, 0, 239], en: [500, 322, 231], cache: true },
    capot2: { f: "objet", b: "fiche", k: 1, sur: "etabli", tourne: [0, 0, 239], en: [500, 314, 248], cache: true },
    cable2: { f: "tube", sur: "etabli", en: [500, 277], cache: true, pts: [[500, 277, 250], [500, 215, 235], [492, 165, 110], [450, 150, 12], [300, 140, 3.5], [-100, 100, 3.5], [-800, 60, 3.5], [-850, 60, 5], [-868, 60, -40], [-880, 60, -700], [-930, 60, -896], [-1500, 60, -896]], d: 7, mat: "plastique|#2B2B2B" }
  },
  etapes: [
    { titre: "Couper l'ancienne", gestes: [
      { g: "cadre", vers: [300, 1040, 300], large: 900 },
      { g: "dit", dit: "Vérifie que la fiche est débranchée.", duree: 4.4 },
      { g: "cadre", sur: "etabli", vers: [90, 100, 10], large: 260 },
      { g: "tenir", avec: "pince_coupante", sur: "etabli", en: [70, 100, 5], duree: 2.6, dit: "Sectionne le câble juste avant l'ancienne fiche." },
      { g: "attendre", duree: 0.2 },
      { g: "changer", quoi: ["v_bout", "v_fiche", "v_b1", "v_b2"], pos: [16, -12, 0], duree: 0.9 },
      { g: "cadre", sur: "etabli", vers: [640, 40, -200], large: 1500 },
      { g: "changer", quoi: ["v_bout", "v_fiche", "v_b1", "v_b2"], pos: [820, -60, 70], duree: 2.4, dit: "Jette-la pour qu'elle ne resserve pas." },
      { g: "changer", quoi: ["v_bout", "v_fiche", "v_b1", "v_b2"], pos: [990, -100, -449], alpha: 0, duree: 1.4 }
    ] },
    { titre: "Préparer le câble", gestes: [
      { g: "cadre", sur: "etabli", vers: [56, 98, 8], large: 190 },
      { g: "tenir", avec: "cutter", sur: "etabli", en: [40, 100, 7], duree: 3, dit: "Retire environ 3 cm de gaine : fais le tour au cutter sans appuyer à fond, puis plie pour la rompre." },
      { g: "retirer", quoi: "gaine_bout", vers: [50, 0, 0], duree: 2.2 },
      { g: "cadre", sur: "etabli", vers: [56, 99, 6], large: 110 },
      { g: "retirer", quoi: "ph_iso", avec: "pince_denuder", prise: 4, vers: [24, 0, 0], duree: 1.8, dit: "Regarde chaque isolant : aucune coupure. Dénude chaque fil sur 1 cm." },
      { g: "retirer", quoi: "n_iso", avec: "pince_denuder", prise: 4, vers: [24, 0, 0], duree: 1.8 },
      { g: "retirer", quoi: "t_iso", avec: "pince_denuder", prise: 6, vers: [24, 0, 0], duree: 1.8 },
      { g: "attendre", duree: 0.2 },
      { g: "poser", quoi: ["emb_ph", "emb_n", "emb_t"], de: [100, 105, 14], duree: 1.5, dit: "Torsade les brins, ou sertis un embout ; ne les étame pas." },
      { g: "cadre", sur: "etabli", vers: [150, 95, 10], large: 400 },
      { g: "changer", quoi: "sertir", pos: [-210, 40, 4], duree: 2.4 },
      { g: "attendre", duree: 1.4 },
      { g: "changer", quoi: "sertir", pos: [0, 0, 0], duree: 2.2 }
    ] },
    { titre: "Brancher", gestes: [
      { g: "cadre", sur: "etabli", vers: [250, -120, 20], large: 380 },
      { g: "tenir", avec: "tournevis_isole", sur: "etabli", en: [222, -120, 40], duree: 2.4, dit: "Ouvre la fiche et passe le câble dans le serre-câble." },
      { g: "retirer", quoi: "capot", vers: [70, -20, 90], duree: 1.6 },
      { g: "cadre", sur: "etabli", vers: [130, 10, 15], large: 460 },
      { g: "changer", quoi: "fiche", pos: [-150, 220, -2], duree: 3 },
      { g: "cadre", sur: "etabli", vers: [72, 100, 12], large: 170 },
      { g: "poser", quoi: "ph_f", de: [0, 0, 0], duree: 0.4, dit: "Serre chaque fil sur sa borne ; vert et jaune sur la terre." },
      { g: "changer", quoi: ["ph_s", "ph_cu", "emb_ph"], alpha: 0, duree: 0.3 },
      { g: "tenir", avec: "tournevis_isole", sur: "etabli", en: [74, 88.5, 18], duree: 2 },
      { g: "poser", quoi: "n_f", de: [0, 0, 0], duree: 0.4 },
      { g: "changer", quoi: ["n_s", "n_cu", "emb_n"], alpha: 0, duree: 0.3 },
      { g: "tenir", avec: "tournevis_isole", sur: "etabli", en: [74, 111.5, 18], duree: 2 },
      { g: "poser", quoi: "t_f", de: [0, 0, 0], duree: 0.4 },
      { g: "changer", quoi: ["t_s", "t_cu", "emb_t"], alpha: 0, duree: 0.3 },
      { g: "tenir", avec: "tournevis_isole", sur: "etabli", en: [67, 100, 18], duree: 2 },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", sur: "etabli", vers: [70, 100, 12], large: 120 },
      { g: "dit", dit: "Vérifie qu'aucun brin ne dépasse.", duree: 4.4 }
    ] },
    { titre: "Fermer", gestes: [
      { g: "cadre", sur: "etabli", vers: [70, 100, 12], large: 190 },
      { g: "tenir", avec: "tournevis_isole", sur: "etabli", en: [44, 100, 20], duree: 2.8, dit: "Serre le serre-câble sur la gaine, pas sur les fils." },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", sur: "etabli", vers: [74, 100, 20], large: 260 },
      { g: "poser", quoi: "capot", jusqu: [-150, 220, -2], de: [40, -10, 70], duree: 2.4, dit: "Revisse le capot." },
      { g: "tenir", avec: "tournevis_isole", sur: "etabli", en: [72, 100, 37], duree: 2.6 },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: [470, 1110, 200], large: 560 },
      { g: "changer", quoi: ["gaine", "fiche", "capot", "ph_f", "n_f", "t_f"], alpha: 0, duree: 0.3 },
      { g: "poser", quoi: ["fiche2", "capot2", "cable2"], ensemble: true, de: [0, -120, 0], duree: 3.6, dit: "Tire sur le câble, puis branche." },
      { g: "attendre", duree: 1.6 }
    ] }
  ]
});
