// Film du tutoriel « Traiter une fissure ». Langage : docs/films-tutoriels.md.
Film.definir("traiter-fissure", {
  titre: "Traiter une fissure",
  lieu: { sorte: "piece", mur: "mur|#EFEBE2" },
  elements: {
    // Le mur : une fissure fine, presque verticale, un morceau qui sonne creux, et la porte voisine
    fissure: { f: "fissure", en: [-495, 1500], pts: [[-520, 1950], [-505, 1850], [-490, 1700], [-500, 1500], [-490, 1320], [-490, 1150], [-470, 1050]], l: 1.2 },
    fond_creux: { f: "zone", rond: true, fait: true, en: [-466, 1320], l: 46, h: 74, ep: 0.45, mat: "enduit|#B9AE9B" },
    ecaille: { f: "zone", rond: true, fait: true, en: [-466, 1320], l: 50, h: 80, ep: 0.9, mat: "mur|#F4F0E8" },
    porte: { f: "objet", b: "porte_panneaux_losange", sur: "sol", en: [1385, 978] },
    // Le matériel, posé au pied du mur
    bande_rouleau: { f: "objet", b: "bande_fissure", sur: "sol", en: [-1060, -350] },
    rebouchage: { f: "objet", b: "enduit_rebouchage", k: 0, sur: "sol", en: [-780, -380] },
    lissage: { f: "objet", b: "enduit_lissage", k: 1, sur: "sol", en: [-420, -380] },
    abrasif: { f: "objet", b: "abrasif", k: 0, ech: 0.6, sur: "sol", en: [-420, -760] },
    sous_couche: { f: "objet", b: "sous_couche_pot", k: 0, sur: "sol", en: [-80, -360] },
    pot_peinture: { f: "objet", b: "pot_peinture", k: 0, sur: "sol", en: [180, -360] },
    bac: { f: "objet", b: "bac_peinture", sur: "sol", en: [560, -420] },
    masque: { f: "objet", b: "masque", sur: "sol", en: [-1000, -780] },
    lunettes: { f: "objet", b: "lunettes", sur: "sol", en: [-740, -800] },
    lampe: { f: "objet", b: "lampe", sur: "sol", en: [-1350, -800] },
    // Surveiller : une croix de chaque côté, la note à côté, un trait au bout
    croix_g_h: { f: "trait", pts: [[-533, 1500], [-517, 1500]] },
    croix_g_v: { f: "trait", pts: [[-525, 1508], [-525, 1492]] },
    croix_d_h: { f: "trait", pts: [[-483, 1500], [-467, 1500]] },
    croix_d_v: { f: "trait", pts: [[-475, 1508], [-475, 1492]] },
    note1: { f: "trait", pts: [[-440, 1512], [-428, 1519], [-416, 1512], [-404, 1519], [-392, 1512]] },
    bout: { f: "trait", pts: [[-486, 1044], [-454, 1044]] },
    // Ouvrir : la saignée en V, la peinture grattée sur la largeur de la bande
    saignee: { f: "ruban", en: [-495, 1500, 0.5], pts: [[-520, 1950], [-505, 1850], [-490, 1700], [-500, 1500], [-490, 1320], [-490, 1150], [-470, 1050]], l: 5, ep: 0.2, mat: "enduit|#8F8676" },
    decape: { f: "zone", en: [-495, 1500], l: 110, h: 1000, ep: 0.4, mat: "enduit|#DDD5C5" },
    // Remplir : l'enduit dans la fente, le lit d'enduit, la bande
    remplissage: { f: "ruban", en: [-495, 1500, 0.8], pts: [[-520, 1950], [-505, 1850], [-490, 1700], [-500, 1500], [-490, 1320], [-490, 1150], [-470, 1050]], l: 9, ep: 0.2, mat: "enduit|#F1EEE7" },
    lit: { f: "zone", en: [-495, 1500], l: 110, h: 1000, ep: 1, mat: "enduit|#CFCBC2", mat2: "enduit|#F1EEE7" },
    bande: { f: "boite", en: [-495, 1500, 1], l: 80, h: 1000, ep: 0.5, mat: "papier|#E3D7B8" },
    // Recouvrir : deux couches de plus en plus larges, les arêtes à gratter
    couche1: { f: "zone", en: [-495, 1500], l: 180, h: 1100, ep: 2, mat: "enduit|#CFCBC2", mat2: "enduit|#F1EEE7" },
    arete_g: { f: "boite", cache: true, en: [-585, 1500, 2], l: 5, h: 1090, ep: 0.5, r: 2, mat: "enduit|#D8D4CA" },
    arete_d: { f: "boite", cache: true, en: [-405, 1500, 2], l: 5, h: 1090, ep: 0.5, r: 2, mat: "enduit|#D8D4CA" },
    couche2: { f: "zone", en: [-495, 1500], l: 280, h: 1200, ep: 2.6, mat: "enduit|#D3CFC6", mat2: "enduit|#F4F2EC" },
    lampe_mur: { f: "objet", b: "lampe", debout: true, en: [-900, 1480, 2] },
    // Peindre : la sous-couche sur l'enduit, puis le mur entier, deux fois
    impression: { f: "zone", en: [-495, 1500], l: 420, h: 1340, ep: 3, mat: "mur|#E4E1DA", mat2: "mur|#F7F5F0" },
    p1: { f: "zone", en: [-415, 1290], l: 2770, h: 2420, ep: 3.4, mat: "mur|#E6E2D8", mat2: "mur|#F1EEE6" },
    p2: { f: "zone", en: [-415, 1290], l: 2770, h: 2420, ep: 3.8, mat: "mur|#E9E5DB", mat2: "mur|#F3F0E8" }
  },
  etapes: [
    { titre: "Lire la fissure", gestes: [
      { g: "cadre", vers: [-300, 900], large: 3300 },
      { g: "attendre", duree: 1.2 },
      // Les becs du pied à coulisse sont à 81 mm à gauche et 45 mm sous son milieu : ce sont eux qui encadrent la fissure.
      { g: "cadre", vers: [-460, 1510], large: 940 },
      { g: "controler", avec: "pied_coulisse", en: [-424, 1892], duree: 2.6, dit: "Mesure la largeur à trois endroits." },
      { g: "controler", avec: "pied_coulisse", en: [-419, 1545], duree: 2.6, dit: "Pour comparer : une feuille de papier fait 0,1 mm, une carte bancaire 0,8 mm." },
      { g: "controler", avec: "pied_coulisse", en: [-407, 1190], duree: 2.6 },
      { g: "cadre", vers: [900, 1050], large: 2600 },
      { g: "dit", dit: "Essaie les portes et les fenêtres voisines.", duree: 3 },
      { g: "cadre", vers: [-460, 1500], large: 900 },
      { g: "controler", avec: "metre", en: [-400, 1500], angle: 90, duree: 3, dit: "Prends une photo avec un mètre posé à côté." }
    ] },
    { titre: "La surveiller", gestes: [
      { g: "cadre", vers: [-470, 1500], large: 380 },
      { g: "tracer", quoi: "croix_g_h", dit: "Trace une croix de chaque côté, à 2 ou 3 cm." },
      { g: "tracer", quoi: "croix_g_v" },
      { g: "tracer", quoi: "croix_d_h" },
      { g: "tracer", quoi: "croix_d_v" },
      { g: "controler", avec: "pied_coulisse", en: [-419, 1545], duree: 3, dit: "Mesure l'écart au dixième, note-le à côté avec la date." },
      { g: "tracer", quoi: "note1" },
      { g: "cadre", vers: [-470, 1060], large: 420 },
      { g: "tracer", quoi: "bout", dit: "Trace un trait au bout de la fissure." },
      { g: "cadre", vers: [-470, 1400], large: 1100 },
      { g: "attendre", duree: 3.4, dit: "Recommence chaque mois, pendant trois mois au moins." }
    ] },
    { titre: "Ouvrir et dépoussiérer", gestes: [
      { g: "cadre", vers: [-500, 1500], large: 1300 },
      { g: "lisser", avec: "detecteur", sur: "mur", pts: [[-620, 1800], [-620, 1300]], duree: 3.4, dit: "Passe le détecteur, puis mets le masque et les lunettes." },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: ["masque", 130, 0, 60], large: 800 },
      { g: "retirer", quoi: ["masque", "lunettes"], ensemble: true, vers: [0, 0, 320], duree: 1.4 },
      { g: "cadre", vers: [-500, 1650], large: 800 },
      { g: "suivre", avec: "grattoir", quoi: "saignee", dit: "Tire le grattoir le long de la fissure pour l'ouvrir en V, sur 3 à 5 mm." },
      { g: "cadre", vers: "ecaille", large: 420 },
      { g: "gratter", avec: "grattoir", quoi: "ecaille", efface: "ecaille", sens: "v", passes: 2, dit: "Retire tout ce qui sonne creux autour." },
      { g: "cadre", vers: [-500, 1500], large: 1300 },
      { g: "balayer", avec: "grattoir", quoi: "decape", sens: "v", passes: 1, dit: "Gratte la peinture sur la largeur de la bande." },
      { g: "changer", quoi: ["croix_g_h", "croix_g_v", "croix_d_h", "croix_d_v", "note1", "bout"], alpha: 0, duree: 0.4 },
      { g: "essuyer", avec: "pinceau", quoi: "decape", sens: "v", passes: 1, dit: "Dépoussière au pinceau, puis à l'éponge à peine humide." },
      { g: "essuyer", avec: "eponge", quoi: "decape", sens: "v", passes: 1 }
    ] },
    { titre: "Remplir et poser la bande", gestes: [
      { g: "cadre", vers: ["rebouchage", 0, 0, 120], large: 700 },
      { g: "tenir", avec: "couteau", en: ["rebouchage", 0, 0, 205], duree: 1.6, garde: true },
      { g: "cadre", vers: [-500, 1650], large: 800 },
      { g: "suivre", avec: "couteau", quoi: "remplissage", dit: "Pousse l'enduit dans la fente, couteau en travers." },
      { g: "cadre", vers: [-500, 1500], large: 1300 },
      { g: "etaler", avec: "couteau", quoi: "lit", sens: "v", passes: 2, dit: "Étale 1 mm d'enduit sur la largeur de la bande." },
      { g: "cadre", vers: ["bande_rouleau", 0, 0, 50], large: 620 },
      { g: "retirer", quoi: "bande_rouleau", vers: [0, 0, 280], duree: 1.4 },
      { g: "cadre", vers: [-500, 1500], large: 1300 },
      { g: "poser", quoi: "bande", de: [0, 0, 170], duree: 2.4, dit: "Pose la bande à cheval, 5 cm plus longue à chaque bout." },
      { g: "lisser", avec: "couteau", sur: "mur", pts: [[-495, 1500, 1.5], [-495, 1985, 1.5]], lent: true, duree: 4, dit: "Serre du centre vers les bords, sans la déplacer." },
      { g: "lisser", avec: "couteau", sur: "mur", pts: [[-495, 1500, 1.5], [-495, 1015, 1.5]], lent: true, duree: 4 },
      { g: "attendre", duree: 0.2 },
      { g: "changer", quoi: "lit", ton: 1, duree: 3 }
    ] },
    { titre: "Recouvrir et fondre", gestes: [
      { g: "cadre", vers: ["lissage", 0, 0, 120], large: 700 },
      { g: "tenir", avec: "couteau", en: ["lissage", 0, 0, 168], duree: 1.6, garde: true },
      { g: "cadre", vers: [-500, 1500], large: 1400 },
      { g: "etaler", avec: "couteau", quoi: "couche1", sens: "v", passes: 1, dit: "Passe une première couche qui déborde de 5 cm de chaque côté." },
      { g: "changer", quoi: "couche1", ton: 1, duree: 3 },
      { g: "poser", quoi: ["arete_g", "arete_d"], ensemble: true, de: [0, 0, 0], duree: 0.05 },
      { g: "gratter", avec: "couteau", quoi: "arete_g", efface: "arete_g", sens: "v", dit: "Laisse sécher, gratte les arêtes." },
      { g: "changer", quoi: "arete_d", alpha: 0, duree: 0.8 },
      { g: "cadre", vers: [-500, 1500], large: 1500 },
      { g: "etaler", avec: "couteau", quoi: "couche2", sens: "v", passes: 2, dit: "Passe la deuxième, qui déborde de 10 cm." },
      { g: "changer", quoi: "couche2", ton: 1, duree: 3 },
      { g: "cadre", vers: [-600, 1500], large: 1500 },
      { g: "retirer", quoi: "lampe", vers: [0, 300, 500], duree: 0.6 },
      { g: "poser", quoi: "lampe_mur", de: [-60, -200, 240], duree: 2 },
      { g: "poncer", avec: "cale", quoi: "couche2", sens: "v", passes: 2, tours: 1, dit: "Laisse sécher, puis ponce au grain 180, à la lampe rasante." },
      { g: "attendre", duree: 0.2 },
      { g: "retirer", quoi: "lampe_mur", vers: [-60, -200, 240], duree: 1.4 },
      { g: "poser", quoi: "lampe", de: [0, 300, 500], duree: 0.6 }
    ] },
    { titre: "Peindre", gestes: [
      { g: "cadre", vers: ["bac", -300, 0, 100], large: 1300 },
      { g: "tenir", avec: "rouleau", en: ["bac", 60, 0, 60], duree: 1.6, garde: true },
      { g: "cadre", vers: [-500, 1500], large: 1700 },
      { g: "peindre", avec: "rouleau", quoi: "impression", sens: "v", passes: 2, dit: "Passe une sous-couche sur l'enduit, un peu au-delà. Laisse sécher." },
      { g: "changer", quoi: "impression", ton: 1, duree: 3 },
      { g: "cadre", vers: [-300, 1250], large: 3400 },
      { g: "peindre", avec: "rouleau", quoi: "p1", sens: "v", passes: 3, dit: "Peins le mur entier en deux couches." },
      { g: "changer", quoi: "p1", ton: 1, duree: 2.4 },
      { g: "peindre", avec: "rouleau", quoi: "p2", sens: "v", passes: 2 },
      { g: "changer", quoi: "p2", ton: 1, duree: 2.4, dit: "Garde la date : tu regarderas l'endroit l'hiver suivant." }
    ] }
  ]
});
