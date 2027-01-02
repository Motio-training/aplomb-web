// Film du tutoriel « Souder proprement ». Langage : docs/films-tutoriels.md.
Film.definir("souder", {
  titre: "Souder proprement",
  lieu: { sorte: "atelier", sur: "etabli", mur: "mur|#EDE8DD", supports: {
    fer: { o: [136, -430.5, 936], u: [0.7564, 0.6542, 0], v: [-0.5702, 0.6593, 0.4901], w: [0.3206, -0.3707, 0.8717] }
  } },
  elements: {
    // Le support du fer, sa petite éponge ; le fer posé dans son ressort, câble derrière l'établi.
    support: { f: "objet", b: "fer_souder", k: 1, en: [150, 30] },
    f_panne: { f: "tour", sur: "fer", en: [0, 0, 0], profil: [[0, 0], [0.45, 0.1], [0.6, 0.6], [3.3, 17], [4, 17.4], [4, 65]], mat: "acier|#C4C1BA" },
    f_oxyde: { f: "tour", sur: "fer", en: [0, 0, 0], profil: [[0, -0.05], [0.55, 0.05], [0.72, 0.6], [2.6, 12], [2.4, 12.2]], mat: "mat|#2B2622" },
    f_bague: { f: "tour", sur: "fer", en: [0, 0, 0], profil: [[4, 64], [6.8, 64.5], [7, 66], [7, 71], [6, 72], [6, 74], [10, 75], [10.5, 82]], mat: "acier|#9A9A98" },
    f_col: { f: "tour", sur: "fer", en: [0, 0, 0], profil: [[6, 73], [9.5, 73.6], [11, 82], [11, 84]], mat: "plastique|#232426" },
    f_anneau: { f: "tour", sur: "fer", en: [0, 0, 0], profil: [[11, 82], [13.8, 82.4], [14.4, 84], [14.4, 91], [13.4, 92.4], [12, 92.5]], mat: "plastique|#1E6FD0" },
    f_manche: { f: "tour", sur: "fer", en: [0, 0, 0], profil: [[13, 92], [13, 98], [11.6, 106], [10.8, 118], [11.6, 136], [12.6, 156], [12.6, 171]], mat: "plastique|#232426" },
    f_arriere: { f: "tour", sur: "fer", en: [0, 0, 0], profil: [[12.6, 170], [13, 170.6], [13, 193], [11.6, 197.6], [6, 198]], mat: "plastique|#1E6FD0" },
    f_passe: { f: "tour", sur: "fer", en: [0, 0, 0], profil: [[6, 197.6], [6.2, 204], [5.4, 205], [5.8, 210], [5, 211], [5.4, 216], [4.6, 217], [5, 222], [4.2, 223], [4.6, 228], [3.6, 234], [0, 234]], mat: "plastique|#232426" },
    f_cable: { f: "tube", sur: "fer", en: [0, 0, 0], d: 5, mat: "plastique|#1C1C1D", pts: [[0, 0, 230], [-2, 0.2, 247.6], [0, 0, 262], [14.3, -0.5, 268.9], [32.7, -2.6, 267.6], [42.6, -5.8, 260.9], [52.6, -10.5, 249.4], [62.7, -16.2, 234.6], [72.6, -22.1, 217.8], [82.1, -27.6, 200.2], [91.1, -32.1, 183.3], [99.4, -36, 166.4], [107.2, -40, 148], [114.7, -43.7, 128.8], [121.9, -46.8, 109.2], [128.9, -49, 90.1], [135.9, -50, 71.9], [143, -49.3, 55.3], [150.6, -46.9, 38.3], [157.9, -43.1, 22.1], [165.3, -37.9, 7], [172.9, -31.2, -6.9], [181.2, -23, -19.2], [190.3, -12.5, -29.7], [199.7, 0.2, -38.4], [209.7, 14, -45.9], [220.1, 28, -52.8], [231, 41.2, -59.9], [243.7, 55.1, -67], [257.9, 70, -73.5], [272.1, 84.1, -79.9], [284.7, 95.6, -86.3], [294, 102.6, -93.2], [300.4, 105, -100.9], [304.7, 103.3, -110.9], [306.8, 99.5, -121.5], [308, 93.1, -135.2], [308.4, 84.5, -151.4], [308.4, 74.5, -169.2], [308, 63.7, -188.1], [307.5, 52.6, -207.1], [307.2, 42, -225.7], [307.3, 32.4, -243.1]] },
    f_etame: { f: "tour", sur: "fer", en: [0, 0, 0], profil: [[0, -0.08], [0.62, 0], [0.95, 0.7], [1.5, 3], [1.75, 5], [1.72, 6.6], [1.4, 7.2]], mat: "inox|#F3F5F7", cache: true },
    // La bobine d'étain, la tresse à dessouder, les lunettes ; la plaque d'essai, pastilles dessus, sur deux cales.
    bobine: { f: "objet", b: "etain", tourne: [-90, 0, 0], en: [-125, 25] },
    tresse: { f: "objet", b: "tresse_dessouder", en: [-20, 75] },
    lunettes: { f: "objet", b: "lunettes", en: [-190, 170] },
    cale1: { f: "boite", en: [-29, -60], l: 9, h: 52, ep: 16, r: 0.15, mat: "resineux" },
    cale2: { f: "boite", en: [29, -60], l: 9, h: 52, ep: 16, r: 0.15, mat: "resineux" },
    plaque: { f: "objet", b: "plaque_essai", k: 1, tourne: [0, 0, -44.4], en: [0, -60, 16] },
    // La résistance d'essai, sous la plaque : ses pattes montent dans deux trous, puis plient à la surface.
    r_corps: { f: "tube", en: [0.05, -60.75, 0], cache: true, pts: [[-2.7, -60.75, 14.4], [2.7, -60.75, 14.4]], d: 2.1, mat: "ceramique|#E3C79A" },
    r_b1: { f: "tube", en: [0.05, -60.75, 0], cache: true, pts: [[-3.1, -60.75, 14.4], [-1.9, -60.75, 14.4]], d: 2.6, mat: "ceramique|#E3C79A" },
    r_b2: { f: "tube", en: [0.05, -60.75, 0], cache: true, pts: [[1.9, -60.75, 14.4], [3.1, -60.75, 14.4]], d: 2.6, mat: "ceramique|#E3C79A" },
    r_a1: { f: "tube", en: [0.05, -60.75, 0], cache: true, pts: [[-2.7, -60.75, 14.4], [-2.2, -60.75, 14.4]], d: 2.7, mat: "mat|#5B3420" },
    r_a2: { f: "tube", en: [0.05, -60.75, 0], cache: true, pts: [[-1.2, -60.75, 14.4], [-0.7, -60.75, 14.4]], d: 2.2, mat: "mat|#1A1A1A" },
    r_a3: { f: "tube", en: [0.05, -60.75, 0], cache: true, pts: [[0, -60.75, 14.4], [0.5, -60.75, 14.4]], d: 2.2, mat: "mat|#C4231B" },
    r_a4: { f: "tube", en: [0.05, -60.75, 0], cache: true, pts: [[2.2, -60.75, 14.4], [2.7, -60.75, 14.4]], d: 2.7, mat: "laiton|#C9A13B" },
    r_pa: { f: "tube", en: [-5.15, -60.75, 0], cache: true, d: 0.65, mat: "acier|#D5D6D8", pts: [[-3, -60.75, 14.4], [-4.5, -60.75, 14.4], [-5, -60.75, 14.8], [-5.15, -60.75, 15.4], [-5.15, -60.75, 18.4]] },
    r_pb: { f: "tube", en: [5.25, -60.75, 0], cache: true, d: 0.65, mat: "acier|#D5D6D8", pts: [[3, -60.75, 14.4], [4.6, -60.75, 14.4], [5.1, -60.75, 14.8], [5.25, -60.75, 15.4], [5.25, -60.75, 18.4]] },
    p_a: { f: "tube", en: [-5.15, -60.75, 0], cache: true, d: 0.65, mat: "acier|#D5D6D8", pivot: [0, 0, 18.4], pts: [[-5.15, -60.75, 18], [-5.15, -60.75, 20.7]] },
    p_ah: { f: "tube", en: [-5.15, -60.75, 0], cache: true, d: 0.65, mat: "acier|#D5D6D8", pivot: [0, 0, 18.4], pts: [[-5.15, -60.75, 20.7], [-5.15, -60.75, 27.9]] },
    p_b: { f: "tube", en: [5.25, -60.75, 0], cache: true, d: 0.65, mat: "acier|#D5D6D8", pivot: [0, 0, 18.4], pts: [[5.25, -60.75, 18], [5.25, -60.75, 20.7]] },
    p_bh: { f: "tube", en: [5.25, -60.75, 0], cache: true, d: 0.65, mat: "acier|#D5D6D8", pivot: [0, 0, 18.4], pts: [[5.25, -60.75, 20.7], [5.25, -60.75, 27.9]] },
    // Le fil d'étain tenu à la main, sur la panne puis sur la pièce chaude ; la soudure, un petit cône autour de la patte.
    fil_panne: { f: "tube", en: [69.4, -39.9, 0], cache: true, d: 0.9, mat: "acier|#E2E4E6", pts: [[69.4, -39.9, 62.5], [60.05, -39.28, 68.73], [50.71, -38.65, 74.96], [41.62, -38.04, 81.4], [32.02, -37.41, 87.42], [23.92, -36.9, 91.46], [15.26, -36.38, 95.05], [6.58, -35.91, 97.38], [-5.38, -35.39, 97.49], [-17.37, -34.92, 96.35]] },
    fil: { f: "tube", en: [4.7, -60.65, 0], cache: true, d: 0.9, mat: "acier|#E2E4E6", pts: [[4.7, -60.65, 18.75], [-1.88, -59.55, 24.41], [-8.46, -58.46, 30.08], [-14.79, -57.37, 35.95], [-21.61, -56.26, 41.41], [-27.48, -55.37, 44.96], [-33.87, -54.46, 48.08], [-40.4, -53.63, 50], [-46.82, -52.99, 50.11], [-53.37, -52.43, 49.09], [-59.93, -51.88, 48.07]] },
    cone_b: { f: "tour", en: [5.25, -60.75, 18.349999999999998], cache: true, profil: [[1.02, 0], [1, 0.12], [0.8, 0.42], [0.6, 0.85], [0.46, 1.35], [0.4, 1.85], [0, 1.95]], mat: "inox|#F3F5F7" },
    cone_a: { f: "tour", en: [-5.15, -60.75, 18.349999999999998], cache: true, profil: [[1.02, 0], [1, 0.12], [0.8, 0.42], [0.6, 0.85], [0.46, 1.35], [0.4, 1.85], [0, 1.95]], mat: "inox|#F3F5F7" },
    rang00: { f: "tour", en: [-5.15, -70.91, 18.349999999999998], cache: true, profil: [[1.02, 0], [1, 0.12], [0.8, 0.42], [0.6, 0.85], [0.46, 1.35], [0.4, 1.85], [0.33, 1.9], [0.33, 2.5], [0, 2.5]], mat: "inox|#F3F5F7" },
    rang01: { f: "tour", en: [5.25, -70.91, 18.349999999999998], cache: true, profil: [[1.02, 0], [1, 0.12], [0.8, 0.42], [0.6, 0.85], [0.46, 1.35], [0.4, 1.85], [0.33, 1.9], [0.33, 2.5], [0, 2.5]], mat: "inox|#F3F5F7" },
    rang10: { f: "tour", en: [-5.15, -65.83, 18.349999999999998], cache: true, profil: [[1.02, 0], [1, 0.12], [0.8, 0.42], [0.6, 0.85], [0.46, 1.35], [0.4, 1.85], [0.33, 1.9], [0.33, 2.5], [0, 2.5]], mat: "inox|#F3F5F7" },
    rang11: { f: "tour", en: [5.25, -65.83, 18.349999999999998], cache: true, profil: [[1.02, 0], [1, 0.12], [0.8, 0.42], [0.6, 0.85], [0.46, 1.35], [0.4, 1.85], [0.33, 1.9], [0.33, 2.5], [0, 2.5]], mat: "inox|#F3F5F7" },
    rang20: { f: "tour", en: [-5.15, -55.67, 18.349999999999998], cache: true, profil: [[1.02, 0], [1, 0.12], [0.8, 0.42], [0.6, 0.85], [0.46, 1.35], [0.4, 1.85], [0.33, 1.9], [0.33, 2.5], [0, 2.5]], mat: "inox|#F3F5F7" },
    rang21: { f: "tour", en: [5.25, -55.67, 18.349999999999998], cache: true, profil: [[1.02, 0], [1, 0.12], [0.8, 0.42], [0.6, 0.85], [0.46, 1.35], [0.4, 1.85], [0.33, 1.9], [0.33, 2.5], [0, 2.5]], mat: "inox|#F3F5F7" },
    rang30: { f: "tour", en: [-5.15, -50.59, 18.349999999999998], cache: true, profil: [[1.02, 0], [1, 0.12], [0.8, 0.42], [0.6, 0.85], [0.46, 1.35], [0.4, 1.85], [0.33, 1.9], [0.33, 2.5], [0, 2.5]], mat: "inox|#F3F5F7" },
    rang31: { f: "tour", en: [5.25, -50.59, 18.349999999999998], cache: true, profil: [[1.02, 0], [1, 0.12], [0.8, 0.42], [0.6, 0.85], [0.46, 1.35], [0.4, 1.85], [0.33, 1.9], [0.33, 2.5], [0, 2.5]], mat: "inox|#F3F5F7" }
  },
  etapes: [
    { titre: "Préparer", gestes: [
      { g: "cadre", vers: [30, 10, 95], large: 470 },
      { g: "attendre", duree: 3.5, dit: "Chauffe le fer, environ 320 à 350 °C." },
      { g: "cadre", vers: [120, 30, 45], large: 200 },
      { g: "changer", quoi: ["f_panne", "f_oxyde", "f_bague", "f_col", "f_anneau", "f_manche", "f_arriere", "f_passe", "f_cable", "f_etame"], pos: [0, 0, 110], penche: [0, 0, 0], duree: 1.4 },
      { g: "changer", quoi: ["f_panne", "f_oxyde", "f_bague", "f_col", "f_anneau", "f_manche", "f_arriere", "f_passe", "f_cable", "f_etame"], pos: [-26.08, 18.18, 6.53], penche: [19.06, -5.05, 0.85], duree: 1.6 },
      { g: "cadre", vers: [114, 22, 34], large: 110 },
      { g: "changer", quoi: ["f_panne", "f_oxyde", "f_bague", "f_col", "f_anneau", "f_manche", "f_arriere", "f_passe", "f_cable", "f_etame"], pos: [-26.08, 5.43, -16.13], penche: [19.06, -5.05, 0.85], duree: 0.8, dit: "Essuie la panne sur l'éponge humide, sans la tremper." },
      { g: "changer", quoi: ["f_panne", "f_oxyde", "f_bague", "f_col", "f_anneau", "f_manche", "f_arriere", "f_passe", "f_cable", "f_etame"], pos: [-45.71, -14.35, -5.01], penche: [19.06, -5.05, 0.85], duree: 1.3, lent: true },
      { g: "changer", quoi: "f_oxyde", alpha: 0, duree: 0.8 },
      { g: "changer", quoi: ["f_panne", "f_oxyde", "f_bague", "f_col", "f_anneau", "f_manche", "f_arriere", "f_passe", "f_cable", "f_etame"], pos: [-27.39, 4.11, -15.39], penche: [19.06, -5.05, 0.85], duree: 1.3 },
      { g: "changer", quoi: ["f_panne", "f_oxyde", "f_bague", "f_col", "f_anneau", "f_manche", "f_arriere", "f_passe", "f_cable", "f_etame"], pos: [-44.4, -13.03, -5.75], penche: [19.06, -5.05, 0.85], duree: 1.3 },
      { g: "cadre", vers: [70, -40, 66], large: 64 },
      { g: "changer", quoi: ["f_panne", "f_oxyde", "f_bague", "f_col", "f_anneau", "f_manche", "f_arriere", "f_passe", "f_cable", "f_etame"], pos: [-108.47, -8.63, 34.68], penche: [20.38, 12.59, -2.27], duree: 1.8 },
      { g: "poser", quoi: "fil_panne", de: [-20, 0, 10], duree: 1.4, dit: "Dépose un peu d'étain : elle doit briller." },
      { g: "poser", quoi: "f_etame", de: [0, 0, 0], jusqu: [-108.47, -8.63, 34.68], duree: 0.05 },
      { g: "changer", quoi: "fil_panne", pos: [3, 0, -2.4], duree: 1.2, lent: true },
      { g: "changer", quoi: "fil_panne", pos: [-60, 0, 34], duree: 1.2 },
      { g: "attendre", duree: 1.6 }
    ] },
    { titre: "Chauffer", gestes: [
      { g: "cadre", vers: [0, -60, 12], large: 66, el: 13 },
      { g: "changer", quoi: ["f_panne", "f_oxyde", "f_bague", "f_col", "f_anneau", "f_manche", "f_arriere", "f_passe", "f_cable", "f_etame"], pos: [-135.45, -167.3, 190.44], penche: [23.86, 14.74, -3.13], duree: 0.1 },
      { g: "poser", quoi: ["r_corps", "r_b1", "r_b2", "r_a1", "r_a2", "r_a3", "r_a4", "r_pa", "r_pb", "p_a", "p_ah", "p_b", "p_bh"], ensemble: true, de: [-46, -60, 0], jusqu: [0, 0, -12], duree: 1.8, dit: "Passe la patte dans le trou et coude-la légèrement." },
      { g: "changer", quoi: ["r_corps", "r_b1", "r_b2", "r_a1", "r_a2", "r_a3", "r_a4", "r_pa", "r_pb", "p_a", "p_ah", "p_b", "p_bh"], pos: [0, 0, 0], duree: 1.6, lent: true },
      { g: "cadre", vers: [0, -60.75, 21.4], large: 30, el: 24 },
      { g: "changer", quoi: ["p_b", "p_bh"], penche: [-20, 0, 0], duree: 1, lent: true },
      { g: "changer", quoi: ["p_a", "p_ah"], penche: [20, 0, 0], duree: 1 },
      { g: "cadre", vers: [4.25, -60.75, 20.4], large: 26, az: -14, el: 30 },
      { g: "changer", quoi: ["f_panne", "f_oxyde", "f_bague", "f_col", "f_anneau", "f_manche", "f_arriere", "f_passe", "f_cable", "f_etame"], pos: [-160.5, -23.02, 19.44], penche: [23.86, 14.74, -3.13], duree: 1.2 },
      { g: "changer", quoi: ["f_panne", "f_oxyde", "f_bague", "f_col", "f_anneau", "f_manche", "f_arriere", "f_passe", "f_cable", "f_etame"], pos: [-170.68, -7.37, -15.93], penche: [23.86, 14.74, -3.13], duree: 1.6, lent: true, dit: "Touche la pastille et la patte en même temps." },
      { g: "attendre", duree: 4, dit: "Compte une à deux secondes, sans appuyer." }
    ] },
    { titre: "Apporter l'étain", gestes: [
      { g: "cadre", vers: [4.25, -60.75, 20.4], large: 24, az: -14, el: 30 },
      { g: "poser", quoi: "fil", de: [-24, 4, 21], duree: 2, dit: "Approche l'étain sur la pièce chaude, à l'opposé du fer." },
      { g: "cadre", vers: [4.25, -60.75, 20.4], large: 15, az: -14, el: 30 },
      { g: "attendre", duree: 1.2 },
      { g: "poser", quoi: "cone_b", de: [0, 0, -2], duree: 3, dit: "Juste assez pour former un petit cône." },
      { g: "attendre", duree: 9 }
    ] },
    { titre: "Retirer", gestes: [
      { g: "cadre", vers: [4.25, -60.75, 20.4], large: 20, az: -14, el: 30 },
      { g: "changer", quoi: "fil", pos: [-36, 6, 31], duree: 1.4, dit: "Retire l'étain, puis le fer." },
      { g: "changer", quoi: ["f_panne", "f_oxyde", "f_bague", "f_col", "f_anneau", "f_manche", "f_arriere", "f_passe", "f_cable", "f_etame"], pos: [-158.98, -25.37, 24.75], penche: [23.86, 14.74, -3.13], duree: 1.4 },
      { g: "attendre", duree: 4, dit: "Ne bouge rien pendant deux secondes." },
      { g: "cadre", vers: [4.25, -60.75, 20.4], large: 52, az: -14, el: 30 },
      { g: "tenir", avec: "pince_coupante", en: [5.25, -59.95, 20.799999999999997], duree: 1.6, garde: true, dit: "Coupe la patte qui dépasse." },
      { g: "changer", quoi: "p_bh", pos: [-14, -14, 10], alpha: 0, duree: 0.7 },
      { g: "attendre", duree: 0.4 },
      { g: "cadre", vers: [4.25, -60.75, 20.4], large: 13, az: -14, el: 30 },
      { g: "attendre", duree: 2 },
      { g: "cadre", vers: [0, -60, 18.4], large: 38, el: 36 },
      { g: "changer", quoi: "p_ah", alpha: 0, duree: 0.2 },
      { g: "poser", quoi: ["cone_a", "rang00", "rang01", "rang10", "rang11", "rang20", "rang21", "rang30", "rang31"], ensemble: true, de: [0, 0, -2.6], duree: 1.6 },
      { g: "attendre", duree: 3 }
    ] }
  ]
});
