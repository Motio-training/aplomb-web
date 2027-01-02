// Film du tutoriel « Purger un radiateur ». Langage : docs/films-tutoriels.md.
Film.definir("purger-radiateur", {
  titre: "Purger un radiateur",
  // flanc : le côté gauche du radiateur, là où se trouve le purgeur (u vers la pièce, v la hauteur).
  lieu: { sorte: "piece", mur: "mur|#ECE7DC", sol: "parquet|#C8A77E", supports: { flanc: { o: [-1000, 0, 0], u: [0, -1, 0], v: [0, 0, 1], vue: [-60, 12] } } },
  elements: {
    // Le radiateur à panneau : son corps, ses nervures, sa grille, ses deux tuyaux et son robinet.
    corps: { f: "boite", en: [-500, 450, 40], l: 1000, h: 600, ep: 96, r: 6, mat: "laque|#F3F3EF" },
    nervures: { f: "grille", fait: true, en: [-500, 446, 136], l: 28, h: 560, nu: 29, nv: 1, ep: 5, joint: 5.3, r: 2, mat: "laque|#F7F7F4" },
    grille: { f: "grille", fait: true, sur: "sol", en: [-500, 912, 750], l: 30, h: 64, nu: 27, nv: 1, ep: 1.5, joint: 6, mat: "mat|#A3A39E" },
    tuyau_g: { f: "tube", pts: [[-960, 0, 88], [-960, 150, 88]], d: 14, mat: "laiton|#C98A4B" },
    tuyau_d: { f: "tube", pts: [[44, 0, 88], [44, 176, 88]], d: 14, mat: "laiton|#C98A4B" },
    robinet: { f: "objet", b: "tete_thermostatique", k: 2, tourne: [-90, 0, -90], en: [22, 200, 71] },
    tete: { f: "objet", b: "tete_thermostatique", k: 0, debout: true, en: [44, 260, 63] },
    // Le purgeur et sa vis, en haut du flanc ; la clé qui s'y engage ; le filet d'eau.
    purgeur: { f: "disque", sur: "flanc", en: [88, 712], d: 26, ep: 9, mat: "inox|#C9CDD1" },
    vis_purge: { f: "boite", sur: "flanc", en: [88, 712, 9], l: 7, h: 7, ep: 6, mat: "laiton|#C9A24B" },
    cle: { f: "objet", b: "cle_purge", sur: "flanc", tourne: [90, 0, 0], en: [88, 712, 10] },
    jet: { f: "tube", sur: "sol", en: [-1014, 912, 0], pts: [[-1014, 912, 700], [-1014, 912, 655]], d: 3, mat: "laque|#9CCBE4" },
    // Posés sur le radiateur : la clé de purge, le tournevis, le chiffon. Par terre : le seau.
    cle_dessus: { f: "objet", b: "cle_purge", sur: "sol", en: [-820, 912, 752] },
    tournevis: { f: "objet", b: "tournevis", k: 0, sur: "sol", en: [-420, 912, 752] },
    chiffon: { f: "objet", b: "essuie_tout", k: 1, ech: 0.5, sur: "sol", en: [-640, 912, 752] },
    seau: { f: "objet", b: "seau", sur: "sol", en: [-1180, 850] },
    // La chaudière murale : son bandeau, le bouton de marche, le voyant, le manomètre et sa zone verte.
    chaudiere: { f: "boite", en: [950, 1500, 0], l: 440, h: 700, ep: 300, r: 12, mat: "laque|#F4F4F1" },
    bandeau: { f: "boite", en: [950, 1215, 300], l: 400, h: 96, ep: 5, r: 3, mat: "plastique|#D4D5D2" },
    socle: { f: "disque", en: [1060, 1215, 305], d: 42, ep: 5, mat: "plastique|#B9B9B4" },
    bouton: { f: "boite", en: [1060, 1215, 310], l: 36, h: 10, ep: 9, r: 3, a: 90, mat: "mat|#2F2F2F" },
    douille: { f: "disque", en: [975, 1215, 305], d: 16, ep: 2, mat: "mat|#4A4A48" },
    voyant: { f: "disque", en: [975, 1215, 306], d: 12, ep: 3, mat: "laque|#35D06C" },
    lunette: { f: "disque", en: [860, 1215, 305], d: 76, ep: 3, mat: "mat|#3A3A3A" },
    cadran: { f: "disque", en: [860, 1215, 305], d: 66, ep: 4.5, mat: "laque|#FBFBF8" },
    zone_verte: { f: "trait", fait: true, l: 5, couleur: "#3BA55D", pts: [[837.8, 1224.2, 310], [839.3, 1227.2, 310], [841.3, 1230, 310], [843.7, 1232.6, 310], [846.7, 1235, 310]] },
    aiguille: { f: "tube", en: [860, 1215, 312], pts: [[860, 1215, 0], [884, 1215, 0]], d: 2.4, a: 150.75, mat: "mat|#C0392B" },
    axe: { f: "disque", en: [860, 1215, 310], d: 8, ep: 4, mat: "mat|#2F2F2F" },
    depart: { f: "tube", pts: [[890, 1150, 70], [890, 0, 70]], d: 16, mat: "laiton|#C98A4B" },
    retour: { f: "tube", pts: [[1000, 1150, 70], [1000, 0, 70]], d: 16, mat: "laiton|#C98A4B" },
    // Le robinet de remplissage, sous la chaudière, sur l'arrivée d'eau froide.
    eau_froide: { f: "tube", pts: [[1800, 1060, 28], [1142, 1060, 28]], d: 14, mat: "laiton|#C98A4B" },
    liaison: { f: "tube", pts: [[1120, 1096, 28], [1120, 1150, 28]], d: 14, mat: "laiton|#C98A4B" },
    rempl_corps: { f: "objet", b: "robinet_machine", k: 0, centre: false, a: 180, en: [1110, 1060] },
    rempl_manette: { f: "objet", b: "robinet_machine", k: 1, centre: false, a: 180, en: [1110, 1060] }
  },
  etapes: [
    { titre: "Arrêter le chauffage", gestes: [
      { g: "cadre", vers: [100, 950, 100], large: 2700 },
      { g: "dit", dit: "Un radiateur froid en haut et chaud en bas, ou qui gargouille, contient de l'air.", duree: 4 },
      { g: "cadre", vers: [960, 1215, 300], large: 480 },
      { g: "tourner", quoi: "bouton", angle: -90, duree: 2, dit: "Arrête la chaudière et le circulateur." },
      { g: "changer", quoi: "voyant", alpha: 0.01, duree: 0.8 },
      { g: "cadre", vers: [-500, 480, 100], large: 1500 },
      { g: "attendre", duree: 4, dit: "Attends au moins 30 minutes que les radiateurs soient tièdes." }
    ] },
    { titre: "Ouvrir le purgeur", gestes: [
      { g: "cadre", vers: [-800, 430, 150], large: 1350, az: -42, el: 16 },
      { g: "poser", quoi: "seau", de: [-150, -350, 0], duree: 1.8, dit: "Place le récipient et un chiffon sous le purgeur." },
      { g: "changer", quoi: "chiffon", pos: [-380, 10, -112], duree: 2.2 },
      { g: "retirer", quoi: "cle_dessus", vers: [-120, -60, 100], duree: 1.4 },
      { g: "cadre", sur: "flanc", vers: [88, 690, 40], large: 320, az: -62, el: 12 },
      { g: "poser", quoi: "cle", de: [30, 0, 110], duree: 1.8 },
      { g: "tourner", quoi: "cle", angle: 90, duree: 2.8, dit: "Tourne d'un quart de tour, sens inverse des aiguilles d'une montre." },
      { g: "attendre", duree: 7, dit: "Tu entends l'air siffler." }
    ] },
    { titre: "Refermer", gestes: [
      { g: "cadre", sur: "flanc", vers: [88, 680, 40], large: 340, az: -62, el: 12 },
      { g: "montrer", quoi: "jet", de: [0, 0, 0], duree: 0.6, dit: "Attends un jet continu, sans bulles." },
      { g: "attendre", duree: 9 },
      { g: "tourner", quoi: "cle", angle: -90, duree: 2.8, dit: "Referme sans forcer." },
      { g: "retirer", quoi: "jet", vers: [0, 0, 0], duree: 0.3 },
      { g: "tourner", quoi: "aiguille", angle: 27, duree: 0.2 },
      { g: "retirer", quoi: "cle", vers: [30, 0, 110], duree: 1.6 },
      { g: "cadre", vers: [-800, 430, 150], large: 1350, az: -42, el: 16 },
      { g: "changer", quoi: "chiffon", pos: [0, 0, 0], duree: 2 },
      { g: "poser", quoi: "cle_dessus", de: [-120, -60, 100], duree: 1.4 }
    ] },
    { titre: "Contrôler la pression", gestes: [
      { g: "cadre", vers: [860, 1215, 306], large: 260 },
      { g: "attendre", duree: 3.5, dit: "Lis la pression à froid." },
      { g: "cadre", vers: [1010, 1140, 150], large: 560 },
      { g: "tourner", quoi: "rempl_manette", angle: 90, duree: 2.6, dit: "Si elle est basse, ouvre doucement le robinet de remplissage, les yeux sur l'aiguille, jusqu'à la zone indiquée." },
      { g: "cadre", vers: [860, 1215, 306], large: 260 },
      { g: "tourner", quoi: "aiguille", angle: -40.5, duree: 4 },
      { g: "cadre", vers: [1010, 1140, 150], large: 560 },
      { g: "tourner", quoi: "rempl_manette", angle: -90, duree: 2.6, dit: "Referme-le complètement ; s'il y en a deux, les deux." },
      { g: "tourner", quoi: "bouton", angle: 90, duree: 2, dit: "Relance le chauffage." },
      { g: "changer", quoi: "voyant", alpha: 1, duree: 0.8 }
    ] }
  ]
});
