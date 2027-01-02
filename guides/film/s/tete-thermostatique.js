// Film du tutoriel « Changer une tête thermostatique ». Langage : docs/films-tutoriels.md.
Film.definir("tete-thermostatique", {
  titre: "Changer une tête thermostatique",
  lieu: { sorte: "piece", mur: "mur|#ECE7DC", sol: "parquet|#C8A77E" },
  elements: {
    // Le radiateur à panneau : son corps, ses nervures, sa grille et son tuyau de retour.
    corps: { f: "boite", en: [-500, 450, 40], l: 1000, h: 600, ep: 96, r: 6, mat: "laque|#F3F3EF" },
    nervures: { f: "grille", fait: true, en: [-500, 446, 136], l: 28, h: 560, nu: 29, nv: 1, ep: 5, joint: 5.3, r: 2, mat: "laque|#F7F7F4" },
    grille: { f: "grille", fait: true, sur: "sol", en: [-500, 912, 750], l: 30, h: 64, nu: 27, nv: 1, ep: 1.5, joint: 6, mat: "mat|#A3A39E" },
    retour: { f: "tube", pts: [[-960, 0, 88], [-960, 150, 88]], d: 14, mat: "laiton|#C98A4B" },
    // Le robinet équerre : le tuyau sort du mur, le corps part vers le radiateur, la tête pointe vers la pièce.
    arrivee: { f: "tube", pts: [[34, 190, 0], [34, 190, 68]], d: 14, mat: "laiton|#C98A4B" },
    robinet: { f: "objet", b: "tete_thermostatique", k: 2, tourne: [0, 0, -104], en: [12.1, 190, 66] },
    teton: { f: "tube", pts: [[34, 190, 128], [34, 190, 136]], d: 3.6, mat: "inox|#B9BDC1" },
    // L'ancienne tête et sa bague, en place sur le robinet.
    bague: { f: "objet", b: "tete_thermostatique", k: 1, en: [34, 190, 106] },
    tete: { f: "objet", b: "tete_thermostatique", k: 0, a: 202, en: [34, 190, 114] },
    // La tête neuve et sa bague, couchées par terre, avec la pince multiprise et le chiffon.
    bague_neuve: { f: "objet", b: "tete_thermostatique", k: 1, en: [330, 25, 512] },
    neuve: { f: "objet", b: "tete_thermostatique", k: 0, a: 202, en: [330, 25, 520] },
    pince_sol: { f: "objet", b: "pince_multiprise", sur: "sol", a: 25, en: [560, 470] },
    chiffon: { f: "objet", b: "essuie_tout", k: 1, ech: 0.6, sur: "sol", en: [130, 420] }
  },
  etapes: [
    { titre: "Vérifier la compatibilité", gestes: [
      { g: "cadre", vers: [-250, 330, 250], large: 1700, az: 22, el: 14 },
      { g: "attendre", duree: 2.5 },
      { g: "cadre", vers: [34, 190, 120], large: 300, az: 30, el: 42 },
      { g: "attendre", duree: 4, dit: "Lis la marque sur le robinet." },
      { g: "cadre", vers: [90, 180, 190], large: 460, az: 30, el: 42 },
      { g: "changer", quoi: ["neuve", "bague_neuve"], pos: [-190, 165, -340], duree: 2.6, dit: "Compare filetage et système de fixation avec l'emballage." },
      { g: "attendre", duree: 3 },
      { g: "changer", quoi: ["neuve", "bague_neuve"], pos: [0, 0, 0], duree: 2.4 },
      { g: "dit", dit: "Si ça ne correspond pas, prends l'adaptateur de la marque du robinet.", duree: 4.5 }
    ] },
    { titre: "Retirer l'ancienne", gestes: [
      { g: "cadre", vers: [34, 190, 140], large: 240, az: 30, el: 50 },
      { g: "tourner", quoi: "tete", angle: -57, duree: 2.6, dit: "Ouvre la tête au maximum : ça soulage le ressort." },
      { g: "retirer", quoi: "pince_sol", vers: [-60, -60, 120], duree: 1.2 },
      { g: "tenir", avec: "pince", en: [34, 190, 112], duree: 3, dit: "Tiens le corps du robinet d'une main. Dévisse la bague de la tête, pas l'écrou du corps." },
      { g: "tourner", quoi: "bague", angle: 360, duree: 3 },
      { g: "poser", quoi: "pince_sol", de: [-60, -60, 120], duree: 1.2 },
      { g: "changer", quoi: ["tete", "bague"], depl: [0, 0, 60], duree: 1.6 },
      { g: "changer", quoi: ["tete", "bague"], pos: [-94, -165, 318], duree: 2.4 },
      { g: "cadre", vers: [34, 190, 128], large: 110, az: 20, el: 62 },
      { g: "changer", quoi: "teton", depl: [0, 0, -5], duree: 0.9, dit: "Appuie sur le téton : il doit s'enfoncer et remonter." },
      { g: "changer", quoi: "teton", depl: [0, 0, 5], duree: 0.9 },
      { g: "changer", quoi: "teton", depl: [0, 0, -5], duree: 0.9 },
      { g: "changer", quoi: "teton", depl: [0, 0, 5], duree: 0.9 }
    ] },
    { titre: "Poser la neuve", gestes: [
      { g: "cadre", vers: [330, 30, 560], large: 240, az: 30, el: 50 },
      { g: "tourner", quoi: "neuve", angle: -57, duree: 2.6, dit: "Mets-la sur la position maximale." },
      { g: "cadre", vers: [60, 185, 170], large: 340, az: 30, el: 50 },
      { g: "changer", quoi: ["neuve", "bague_neuve"], pos: [-296, 165, -338], duree: 3, dit: "Présente le repère vers le haut." },
      { g: "attendre", duree: 2.5 },
      { g: "changer", quoi: ["neuve", "bague_neuve"], pos: [-296, 165, -406], duree: 1.6, dit: "Pousse et visse la bague à la main." },
      { g: "tourner", quoi: "bague_neuve", angle: -360, duree: 3.4 },
      { g: "attendre", duree: 1.5 }
    ] },
    { titre: "Régler", gestes: [
      { g: "cadre", vers: [34, 190, 160], large: 220, az: 30, el: 50 },
      { g: "tourner", quoi: "neuve", angle: 57, duree: 3, dit: "Position 3 : environ 20 °C dans une pièce à vivre, sur beaucoup de modèles." },
      { g: "attendre", duree: 1.5 },
      { g: "tourner", quoi: "neuve", angle: 28.5, duree: 2.2, dit: "2 pour une chambre, * pour le hors-gel." },
      { g: "tourner", quoi: "neuve", angle: 57, duree: 2.6 },
      { g: "tourner", quoi: "neuve", angle: -85.5, duree: 3 },
      { g: "cadre", vers: [-250, 330, 250], large: 1700, az: 22, el: 14 },
      { g: "attendre", duree: 4.5, dit: "Laisse la tête à l'air, pas derrière un rideau." }
    ] }
  ]
});
