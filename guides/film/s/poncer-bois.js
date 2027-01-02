// Film du tutoriel « Préparer et poncer le bois ». Langage : docs/films-tutoriels.md.
Film.definir("poncer-bois", {
  titre: "Préparer et poncer le bois",
  lieu: { sorte: "piece", sur: "etabli", mur: "mur|#E7E2D6", larg: 5200 },
  elements: {
    // La planche à préparer, à plat sur l'établi, le fil dans la longueur ; sa vieille finition, usée aux bords, et une rayure en travers
    planche: { f: "boite", en: [-100, -60], l: 760, h: 270, ep: 28, r: 2, mat: "chenefil|#CDA877" },
    vernis: { f: "zone", fait: true, en: [-100, -60, 28], l: 724, h: 234, ep: 0.3, opacite: 0.6, mat: "laque|#7E4312" },
    rayure: { f: "trait", fait: true, en: [-260, -20, 28.4], pts: [[-350, 30], [-280, -10], [-230, -30], [-170, -80]], l: 3, couleur: "#3E2712" },
    arete: { f: "zone", en: [-100, -183, 28], l: 760, h: 24, ep: 0.6, mat: "chenefil|#E2C597" },
    // Les traits de crayon, puis le bois poncé qui les efface sous la ponceuse
    crayon1: { f: "trait", en: [-100, -60, 28.6], pts: [[-430, -150], [-300, 30], [-170, -150], [-40, 30], [90, -150], [230, 30]], l: 3, couleur: "#4E4A46" },
    ponce1: { f: "zone", en: [-100, -60, 28], l: 716, h: 226, ep: 1.3, mat: "chenefil|#D2AE7E" },
    crayon2: { f: "trait", en: [-100, -60, 29.6], pts: [[-430, 30], [-300, -150], [-170, 30], [-40, -150], [90, 30], [230, -150]], l: 3, couleur: "#4E4A46" },
    ponce2: { f: "zone", en: [-100, -60, 28], l: 716, h: 226, ep: 2.4, mat: "chenefil|#D7B486" },
    poussiere: { f: "zone", en: [-100, -60, 28], l: 716, h: 226, ep: 2.8, mat: "mat|#E3CFA6" },
    humide: { f: "zone", en: [-100, -60, 28], l: 716, h: 226, ep: 3.2, opacite: 0.45, mat: "mat|#6E4A20" },
    // Le matériel, à portée de main
    lampe: { f: "objet", b: "lampe", en: [-330, 170], ech: 0.8 },
    // Quatre feuilles d'abrasif, du grain 80 (le plus sombre, dessus) au grain 240
    grain240: { f: "boite", en: [610, -110, 0], l: 140, h: 230, ep: 1, a: -7, mat: "papier|#B98268" },
    grain180: { f: "boite", en: [540, -110, 1], l: 140, h: 230, ep: 1, a: -3, mat: "papier|#A66A52" },
    grain120: { f: "boite", en: [470, -110, 2], l: 140, h: 230, ep: 1, a: 2, mat: "papier|#91533F" },
    grain80: { f: "boite", en: [400, -110, 3], l: 140, h: 230, ep: 1, a: 6, mat: "papier|#7B3F30" },
    masque: { f: "objet", b: "masque", en: [450, 200], tourne: [0, 0, 180] },
    lunettes: { f: "objet", b: "lunettes", en: [630, 130] },
    aspirateur: { f: "objet", b: "aspirateur_main", sur: "sol", en: [-1180, 330] }
  },
  etapes: [
    { titre: "Regarder le bois et choisir le départ", gestes: [
      { g: "changer", quoi: "poussiere", alpha: 0.45, duree: 0.1 },
      { g: "cadre", vers: [-60, 20, 30], large: 860, el: 46 },
      { g: "poser", quoi: "lampe", de: [0, 0, 220], duree: 1.8, dit: "Éclaire en lumière rasante et repère les défauts." },
      { g: "changer", quoi: "lampe", pos: [460, 0, 0], duree: 4 },
      { g: "cadre", vers: ["rayure", 40, 0, 0], large: 460, el: 46 },
      { g: "attendre", duree: 3 },
      { g: "cadre", vers: ["grain120", 30, 0, 10], large: 560, el: 50 },
      { g: "dit", dit: "Choisis le grain de départ : 80, 120 ou 180-240.", duree: 3.4 },
      { g: "changer", quoi: "grain80", pos: [-20, 70, 0], duree: 1.6 }
    ] },
    { titre: "Poncer au premier grain", gestes: [
      { g: "cadre", vers: [-80, -50, 40], large: 700, el: 48 },
      { g: "poncer", avec: "ponceuse", quoi: "vernis", retire: true, sens: "u", tours: 1, efface: "rayure", dit: "Ponce dans le sens du fil, sans appuyer. Garde la ponceuse en mouvement, à plat." },
      { g: "cadre", vers: [-60, -160, 30], large: 620, el: 44 },
      { g: "poncer", avec: "cale", quoi: "arete", depose: false, sens: "u", passes: 1, tours: 1, dit: "Finis angles et moulures à la main." }
    ] },
    { titre: "Monter les grains", gestes: [
      { g: "cadre", vers: [-110, -40, 60], large: 560, el: 26 },
      { g: "tracer", quoi: "crayon1", dit: "Trace quelques traits de crayon légers." },
      { g: "cadre", vers: [-80, -50, 60], large: 660, el: 30 },
      { g: "poncer", avec: "ponceuse", quoi: "ponce1", depose: true, sens: "u", tours: 1, efface: "crayon1", dit: "Ponce au grain suivant jusqu'à les effacer." },
      { g: "tracer", quoi: "crayon2" },
      { g: "poncer", avec: "ponceuse", quoi: "ponce2", depose: true, sens: "u", tours: 1, efface: "crayon2", dit: "Recommence avec le grain d'après." },
      { g: "poser", quoi: "poussiere", duree: 1.2 }
    ] },
    { titre: "Dépoussiérer à fond", gestes: [
      { g: "cadre", sur: "sol", vers: ["aspirateur", 120, 0, 260], large: 1000, el: 30 },
      { g: "dit", dit: "Aspire la surface, les angles et le sol autour.", duree: 3.4 },
      { g: "cadre", vers: [-80, -50, 40], large: 700, el: 48 },
      { g: "essuyer", avec: "chiffon", quoi: "poussiere", retire: true, sens: "u", passes: 2, dit: "Passe un chiffon microfibre à peine humide." },
      { g: "essuyer", avec: "eponge", quoi: "humide", depose: true, sens: "u", passes: 2, dit: "Avant un produit à l'eau : humidifie, laisse sécher." },
      { g: "changer", quoi: "humide", alpha: 0, duree: 2.4 },
      { g: "poncer", avec: "cale", quoi: "humide", sens: "u", passes: 2, tours: 1, dit: "Puis égrène au grain 240." }
    ] }
  ]
});
