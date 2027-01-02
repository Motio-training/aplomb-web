// Film du tutoriel « Couper l'eau et vidanger ». Langage : docs/films-tutoriels.md.
Film.definir("couper-eau", {
  titre: "Couper l'eau et vidanger",
  lieu: { sorte: "piece", mur: "mur|#E6E9E6", sol: "carrelage|#C9C4BA" },
  elements: {
    // L'arrivée d'eau : un tuyau de cuivre le long du mur, le robinet général dessus, un robinet de puisage au point bas.
    arrivee: { f: "tube", pts: [[-1500, 440, 24], [-985, 440, 24], [-985, 366, 24]], d: 16, mat: "laiton|#C98A4B" },
    distribution: { f: "tube", pts: [[-1130, 440, 24], [-1130, 200, 24], [226, 200, 24]], d: 16, mat: "laiton|#C98A4B" },
    general: { f: "objet", b: "robinet_arret", en: [-1265, 440] },
    bas_corps: { f: "objet", b: "robinet_machine", k: 0, centre: false, en: [-980, 320] },
    bas_manette: { f: "objet", b: "robinet_machine", k: 1, centre: false, en: [-980, 320] },
    // Le tableau : un disjoncteur sur sa platine.
    platine: { f: "boite", en: [-1265, 1560], l: 300, h: 240, ep: 14, r: 6, mat: "laque|#F1F0EC" },
    disjoncteur: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-1265, 1515, 14] },
    // L'évier et son robinet d'arrêt, les WC et le leur, la douche.
    meuble: { f: "objet", b: "meuble_vasque", sur: "sol", tourne: [0, 0, 12.3], en: [-307, 756, 316] },
    mitigeur: { f: "objet", b: "mitigeur", k: 5, sur: "sol", tourne: [0, 0, -45], en: [-317, 888, 880] },
    arret_evier: { f: "objet", b: "robinet_equerre", debout: true, en: [-350, 178] },
    flexible_evier: { f: "tube", pts: [[-350, 222, 25], [-350, 330, 60]], d: 12, mat: "inox|#C9CDD1" },
    wc: { f: "objet", b: "pack_wc", sur: "sol", en: [600, 662] },
    arret_wc: { f: "objet", b: "robinet_equerre", debout: true, en: [250, 178] },
    flexible_wc: { f: "tube", pts: [[250, 222, 25], [250, 560, 60], [392, 650, 130]], d: 12, mat: "inox|#C9CDD1" },
    douche: { f: "objet", b: "colonne_douche", k: 0, debout: true, en: [1250, 950] },
    seau: { f: "objet", b: "seau", sur: "sol", en: [-990, 790] },
    serpilliere: { f: "objet", b: "serpilliere", sur: "sol", en: [-760, 540], ech: 0.7 }
  },
  etapes: [
    { titre: "Repérer l'arrivée", gestes: [
      { g: "cadre", vers: [0, 950], large: 3000 },
      { g: "dit", dit: "Cherche le compteur : cave, placard, gaine technique, regard extérieur.", duree: 4.5 },
      { g: "cadre", vers: [-1265, 440, 30], large: 460 },
      { g: "dit", dit: "Le robinet général se trouve près du compteur.", duree: 4 },
      { g: "cadre", vers: [-350, 200, 30], large: 300 },
      { g: "dit", dit: "Repère aussi les petits robinets d'arrêt sous l'évier.", duree: 4 },
      { g: "cadre", vers: [330, 420, 80], large: 760 },
      { g: "dit", dit: "Et derrière les WC : chacun coupe un seul appareil.", duree: 4 },
      { g: "cadre", vers: [0, 950], large: 3000 },
      { g: "dit", dit: "Montre-les à toutes les personnes du logement.", duree: 4 }
    ] },
    { titre: "Fermer", gestes: [
      { g: "cadre", vers: [-350, 960, 200], large: 620 },
      { g: "dit", dit: "Laisse couler un robinet de la cuisine.", duree: 4 },
      { g: "cadre", vers: [-1265, 440, 30], large: 460 },
      { g: "tourner", quoi: "general", angle: 40, duree: 2.6, dit: "Tourne la manette en travers du tuyau, ou le volant dans le sens des aiguilles d'une montre." },
      { g: "tourner", quoi: "general", angle: -20, duree: 1.6, dit: "Sans forcer : petits allers-retours si elle résiste." },
      { g: "tourner", quoi: "general", angle: 40, duree: 2.2 },
      { g: "tourner", quoi: "general", angle: -15, duree: 1.4 },
      { g: "tourner", quoi: "general", angle: 45, duree: 2.6, dit: "La manette est en travers du tuyau : l'arrivée est fermée." },
      { g: "cadre", vers: [-350, 960, 200], large: 620 },
      { g: "dit", dit: "Le robinet de la cuisine ne coule plus.", duree: 4 }
    ] },
    { titre: "Vidanger", gestes: [
      { g: "cadre", vers: [-1265, 1560, 30], large: 520 },
      { g: "dit", dit: "Coupe d'abord le chauffe-eau : électrique, à son disjoncteur au tableau.", duree: 4.5 },
      { g: "dit", dit: "À gaz, sur l'appareil, comme l'indique sa notice.", duree: 3.5 },
      { g: "cadre", vers: [-985, 250, 120], large: 640 },
      { g: "poser", quoi: "seau", de: [0, -320, 0], duree: 2 },
      { g: "poser", quoi: "serpilliere", de: [0, -200, 0], duree: 1.6 },
      { g: "tourner", quoi: "bas_manette", angle: 90, duree: 3, dit: "Ouvre le robinet le plus bas du logement." },
      { g: "cadre", vers: [-350, 960, 200], large: 620 },
      { g: "dit", dit: "Ouvre ensuite un robinet en hauteur.", duree: 4 },
      { g: "cadre", vers: [1250, 1450, 120], large: 1300 },
      { g: "dit", dit: "Et la douche.", duree: 3.5 },
      { g: "cadre", vers: [600, 450, 330], large: 1000 },
      { g: "dit", dit: "Tire la chasse des WC.", duree: 4 },
      { g: "cadre", vers: [-985, 250, 120], large: 640 },
      { g: "attendre", duree: 4, dit: "Le chauffe-eau est coupé, et plus rien ne coule aux robinets ouverts." }
    ] },
    { titre: "Vérifier et rouvrir", gestes: [
      { g: "cadre", vers: [-985, 250, 120], large: 640 },
      { g: "dit", dit: "Plus rien ne coule : tu peux démonter.", duree: 4 },
      { g: "tourner", quoi: "bas_manette", angle: -90, duree: 3, dit: "Pour rouvrir, ferme les robinets sauf un." },
      { g: "cadre", vers: [-1265, 440, 30], large: 460 },
      { g: "tourner", quoi: "general", angle: -90, duree: 7, dit: "Puis ouvre doucement l'arrivée." },
      { g: "cadre", vers: [-350, 960, 200], large: 620 },
      { g: "dit", dit: "Laisse couler le robinet ouvert jusqu'à ce que l'eau sorte claire et sans air.", duree: 5 },
      { g: "cadre", vers: [-1265, 1560, 30], large: 520 },
      { g: "dit", dit: "Rallume le chauffe-eau en dernier, quand un robinet d'eau chaude coule plein, sans air.", duree: 5 },
      { g: "cadre", vers: [-1150, 330, 30], large: 760 },
      { g: "attendre", duree: 4.5, dit: "Contrôle le travail pendant quelques minutes." }
    ] }
  ]
});
