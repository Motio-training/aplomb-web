// Film du tutoriel « Appliquer une lasure ». Langage : docs/films-tutoriels.md.
Film.definir("lasurer-bois", {
  titre: "Appliquer une lasure",
  lieu: { sorte: "dehors", sur: "etabli", sol: "beton|#8F8C84", supports: {
    // Le chant de la lame de devant (face tournée vers soi) et son bout gauche
    chant: { o: [0, -790, 900], u: [1, 0, 0], v: [0, 0, 1], main: [0.5, 0.87] },
    bout: { o: [-510, -480, 900], u: [0, -1, 0], v: [0, 0, 1], main: [0.5, 0.87] }
  } },
  elements: {
    // Trois lames sur l'établi, une par cas : bois neuf (au fond), lasure ternie (au milieu), bois grisé (devant)
    lame_a: { f: "boite", en: [-200, 215], l: 620, h: 190, ep: 27, mat: "chenefil|#94794F" },
    lame_b: { f: "boite", en: [-200, 0], l: 620, h: 190, ep: 27, mat: "chenefil|#6A4E34" },
    lame_c: { f: "boite", en: [-200, -215], l: 620, h: 190, ep: 27, mat: "chenefil|#77736A" },
    gras: { f: "zone", en: [-200, 215, 27], l: 600, h: 172, ep: 0.8, mat: "chenefil|#6E5532" },
    a_ponce: { f: "zone", en: [-200, 215, 27], l: 606, h: 176, ep: 1.2, mat: "chenefil|#A98D63" },
    // La lame ternie : la mousse en petites taches, la penture et ses deux vis
    mo1: { f: "zone", fait: true, rond: true, en: [-455, 34, 27], l: 58, h: 40, ep: 0.5, mat: "herbe|#56613A" },
    mo2: { f: "zone", fait: true, rond: true, en: [-425, 18, 27], l: 64, h: 36, ep: 0.6, mat: "herbe|#5F6A40" },
    mo3: { f: "zone", fait: true, rond: true, en: [-398, 40, 27], l: 46, h: 30, ep: 0.6, mat: "herbe|#56613A" },
    mo4: { f: "zone", fait: true, rond: true, en: [-388, 2, 27], l: 40, h: 24, ep: 0.7, mat: "herbe|#5F6A40" },
    mo5: { f: "zone", fait: true, rond: true, en: [-335, -46, 27], l: 60, h: 30, ep: 0.7, mat: "herbe|#56613A" },
    mo6: { f: "zone", fait: true, rond: true, en: [-306, -38, 27], l: 38, h: 22, ep: 0.8, mat: "herbe|#5F6A40" },
    mo7: { f: "zone", fait: true, rond: true, en: [-240, 44, 27], l: 46, h: 28, ep: 0.8, mat: "herbe|#56613A" },
    mo8: { f: "zone", fait: true, rond: true, en: [-214, 30, 27], l: 34, h: 22, ep: 0.9, mat: "herbe|#5F6A40" },
    penture: { f: "boite", en: [10, 0, 27], l: 180, h: 34, ep: 3, r: 3, mat: "metalpeint|#2D2D2D" },
    vis1: { f: "vis", en: [-45, 0, 30], d: 7, long: 20, mat: "acier|#6A6A6A" },
    vis2: { f: "vis", en: [65, 0, 30], d: 7, long: 20, mat: "acier|#6A6A6A" },
    b_brosse: { f: "zone", en: [-200, 0, 27], l: 606, h: 176, ep: 1, mat: "chenefil|#6A4E34" },
    b_propre: { f: "zone", en: [-200, 0, 27], l: 606, h: 176, ep: 1.3, mat: "chenefil|#5E3A1C", mat2: "chenefil|#7C5230" },
    b_mat: { f: "zone", en: [-200, 0, 27], l: 606, h: 176, ep: 1.6, mat: "chenefil|#8E6440" },
    // La lame grisée : des plaques d'ancienne lasure, le gris, puis le bois clair
    ec1: { f: "zone", fait: true, rond: true, en: [-452, -186, 27], l: 74, h: 44, ep: 0.50, mat: "laque|#4A2C15" },
    ec2: { f: "zone", fait: true, rond: true, en: [-412, -200, 27], l: 82, h: 38, ep: 0.55, mat: "laque|#4A2C15" },
    ec3: { f: "zone", fait: true, rond: true, en: [-372, -190, 27], l: 50, h: 26, ep: 0.60, mat: "laque|#4A2C15" },
    ec4: { f: "zone", fait: true, rond: true, en: [-270, -250, 27], l: 70, h: 40, ep: 0.65, mat: "laque|#4A2C15" },
    ec5: { f: "zone", fait: true, rond: true, en: [-226, -240, 27], l: 76, h: 30, ep: 0.70, mat: "laque|#4A2C15" },
    ec6: { f: "zone", fait: true, rond: true, en: [-70, -190, 27], l: 66, h: 36, ep: 0.75, mat: "laque|#4A2C15" },
    ec7: { f: "zone", fait: true, rond: true, en: [-28, -206, 27], l: 60, h: 40, ep: 0.80, mat: "laque|#4A2C15" },
    ec8: { f: "zone", fait: true, rond: true, en: [0, -190, 27], l: 36, h: 24, ep: 0.85, mat: "laque|#4A2C15" },
    c_gratte: { f: "zone", en: [-200, -215, 27], l: 606, h: 176, ep: 1, mat: "chenefil|#77736A" },
    c_gris: { f: "zone", en: [-200, -215, 27], l: 606, h: 176, ep: 1.3, mat: "chenefil|#4E4A40", mat2: "chenefil|#857860" },
    c_clair: { f: "zone", en: [-200, -215, 27], l: 606, h: 176, ep: 1.6, mat: "chenefil|#A2855A" },
    // La lasure : le bout et le chant de la lame de devant, puis les trois faces, en deux couches
    l1_bout: { f: "zone", sur: "bout", en: [215, 13.5], l: 188, h: 26, ep: 0.6, opacite: 0.6, mat: "laque|#54290B" },
    l1_chant: { f: "zone", sur: "chant", en: [-200, 13.5], l: 618, h: 26, ep: 0.6, opacite: 0.6, mat: "laque|#54290B" },
    l1_c: { f: "zone", en: [-200, -215, 27], l: 608, h: 180, ep: 2.1, opacite: 0.6, mat: "laque|#54290B", mat2: "laque|#5E3416" },
    l1_b: { f: "zone", en: [-200, 0, 27], l: 608, h: 180, ep: 2.1, opacite: 0.6, mat: "laque|#54290B", mat2: "laque|#5E3416" },
    l1_a: { f: "zone", en: [-200, 215, 27], l: 608, h: 180, ep: 2.1, opacite: 0.6, mat: "laque|#54290B", mat2: "laque|#5E3416" },
    l2_c: { f: "zone", en: [-200, -215, 27], l: 608, h: 180, ep: 2.6, opacite: 0.45, mat: "laque|#3E1E08" },
    l2_b: { f: "zone", en: [-200, 0, 27], l: 608, h: 180, ep: 2.6, opacite: 0.45, mat: "laque|#3E1E08" },
    l2_a: { f: "zone", en: [-200, 215, 27], l: 608, h: 180, ep: 2.6, opacite: 0.45, mat: "laque|#3E1E08" },
    // Le matériel, à droite des lames
    pot: { f: "objet", b: "pot_vernis", en: [280, 230] },
    degraissant: { f: "objet", b: "bidon_solvant", en: [480, 260], tourne: [0, 0, 180] },
    degriseur: { f: "objet", b: "bidon_traitement", en: [640, 240] },
    feuille1: { f: "boite", en: [280, -225], l: 230, h: 115, ep: 1, a: 8, mat: "enduit|#7E3E2C" },
    feuille2: { f: "boite", en: [292, -218, 1], l: 230, h: 115, ep: 1, a: -5, mat: "enduit|#884833" },
    feuille3: { f: "boite", en: [286, -222, 2], l: 230, h: 115, ep: 1, a: 1, mat: "enduit|#7E3E2C" },
    lunettes: { f: "objet", b: "lunettes", en: [430, 20] },
    gants: { f: "objet", b: "gants", en: [610, -190], ech: 0.7 }
  },
  etapes: [
    { titre: "Poncer le bois neuf", gestes: [
      { g: "cadre", vers: [40, 0, 30], large: 1200, el: 58 },
      { g: "cadre", vers: [-170, 200, 30], large: 700, el: 52 },
      { g: "essuyer", avec: "chiffon", quoi: "gras", depose: true, couche: 1, sens: "u", dit: "Bois exotique : dégraisse à l'acétone, au chiffon, puis laisse sécher." },
      { g: "changer", quoi: "gras", alpha: 0, duree: 1.8 },
      { g: "poncer", avec: "cale", quoi: "a_ponce", depose: true, couche: 1, tours: 1, sens: "u", dit: "Ponce au 120, dans le sens du fil, sans appuyer." },
      { g: "essuyer", avec: "chiffon", quoi: "a_ponce", sens: "u", passes: 1, dit: "Dépoussière au chiffon à peine humide." }
    ] },
    { titre: "Nettoyer l'ancienne lasure", gestes: [
      { g: "cadre", vers: [10, 0, 30], large: 420, el: 50 },
      { g: "devisser", quoi: ["vis1", "vis2"], avec: "tournevis_cruciforme", dit: "Démonte la quincaillerie." },
      { g: "attendre", duree: 0.2 },
      { g: "retirer", quoi: "penture", vers: [80, -60, 200], duree: 1.4 },
      { g: "cadre", vers: [-180, 0, 30], large: 700, el: 52 },
      { g: "balayer", avec: "brosse_dure", quoi: "b_brosse", depose: true, couche: 1, sens: "u", dit: "Brosse la mousse, lave à la lessive douce, rince." },
      { g: "essuyer", avec: "eponge", quoi: "b_propre", depose: true, couche: 1, sens: "u" },
      { g: "attendre", duree: 0.2 },
      { g: "changer", quoi: "b_propre", ton: 1, duree: 2.6, dit: "Laisse sécher à fond. Égrène au 180, dans le sens du fil, puis dépoussière." },
      { g: "poncer", avec: "cale", quoi: "b_mat", depose: true, couche: 1, sens: "u", tours: 1 },
      { g: "essuyer", avec: "chiffon", quoi: "b_mat", sens: "u", passes: 1 }
    ] },
    { titre: "Retrouver un bois sain", gestes: [
      { g: "cadre", vers: [-180, -200, 30], large: 700, el: 52 },
      { g: "gratter", avec: "grattoir", quoi: "c_gratte", depose: true, couche: 1, sens: "u", vit: 110, dit: "Démonte la quincaillerie, brosse la mousse, gratte les écailles." },
      { g: "balayer", avec: "brosse_dure", quoi: "c_gris", depose: true, couche: 1, sens: "u", dit: "Dégriseur, temps d'action, rinçage. Puis plusieurs jours de séchage." },
      { g: "attendre", duree: 0.2 },
      { g: "changer", quoi: "c_gris", ton: 1, duree: 2.6 },
      { g: "poncer", avec: "ponceuse", quoi: "c_clair", depose: true, couche: 1, tours: 1, sens: "u", dit: "Ponce dans le sens du fil, 80 puis 120, jusqu'au bois clair. Dépoussière." },
      { g: "essuyer", avec: "chiffon", quoi: "c_clair", sens: "u", passes: 1 }
    ] },
    { titre: "Première couche", gestes: [
      { g: "cadre", vers: ["pot", -20, -20, 60], large: 480, el: 48 },
      { g: "tenir", avec: "pinceau", en: ["pot", -40, 0, 74], duree: 2.4, garde: true, dit: "Remue le pot sans secouer, travaille à l'ombre." },
      { g: "cadre", vers: [-470, -230, 20], large: 440, az: -48, el: 40 },
      { g: "peindre", avec: "pinceau", quoi: "l1_bout", couche: 1, sens: "u", dit: "Bouts et chants d'abord, face cachée comprise." },
      { g: "cadre", vers: [-230, -290, 20], large: 620, az: -22, el: 42 },
      { g: "peindre", avec: "pinceau", quoi: "l1_chant", couche: 1, sens: "u" },
      { g: "cadre", vers: [-180, -120, 30], large: 760, el: 50 },
      { g: "peindre", avec: "brosse_plate", quoi: "l1_c", couche: 1, sens: "u", dit: "Une lame à la fois, sur toute la longueur, dans le sens du fil." },
      { g: "peindre", avec: "brosse_plate", quoi: "l1_b", couche: 1, sens: "u" },
      { g: "peindre", avec: "brosse_plate", quoi: "l1_a", couche: 1, sens: "u" },
      { g: "essuyer", avec: "chiffon", quoi: "l1_a", sens: "u", passes: 1, dit: "Tire le produit, essuie le surplus au chiffon." }
    ] },
    { titre: "Couches suivantes", gestes: [
      { g: "cadre", vers: [-180, -20, 30], large: 760, el: 52 },
      { g: "changer", quoi: ["l1_a", "l1_b", "l1_c"], ton: 1, duree: 2.4, dit: "Respecte le temps de séchage du pot. Égrène au 240 si le bois est rêche, dépoussière." },
      { g: "poncer", avec: "cale", quoi: "l1_c", sens: "u", passes: 2, tours: 1 },
      { g: "peindre", avec: "brosse_plate", quoi: "l2_c", couche: 1, sens: "u", dit: "Deuxième couche, même méthode." },
      { g: "peindre", avec: "brosse_plate", quoi: "l2_b", couche: 1, sens: "u" },
      { g: "peindre", avec: "brosse_plate", quoi: "l2_a", couche: 1, sens: "u" },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: [-1080, -220, 0], sur: "sol", large: 760, el: 48 },
      { g: "tenir", avec: "chiffon", sur: "sol", en: [-1080, -220, 1], duree: 2.6, dit: "Chiffons à plat dehors, jamais en boule." },
      { g: "cadre", vers: [-180, -20, 30], large: 860, el: 50 },
      { g: "attendre", duree: 3, dit: "Dehors : troisième couche au sud et en bas." }
    ] }
  ]
});
