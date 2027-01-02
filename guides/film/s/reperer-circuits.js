// Film du tutoriel « Repérer les circuits de son tableau ». Langage : docs/films-tutoriels.md.
Film.definir("reperer-circuits", {
  titre: "Repérer les circuits de son tableau",
  lieu: { sorte: "piece", mur: "mur|#EDE8DD" },
  elements: {
    // Le tableau : un coffret, six disjoncteurs sur leur rail, sa porte ouverte à plat sur le mur. On n'ouvre rien d'autre.
    coffret: { f: "boite", en: [-350, 1450], l: 300, h: 280, ep: 30, r: 10, mat: "plastique|#F3F2EE" },
    porte: { f: "boite", en: [-48, 1450], l: 300, h: 280, ep: 5, r: 10, mat: "plastique|#E3E7E9" },
    d1: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-395, 1450, 30] },
    d1_bas: { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], en: [-413, 1450, 30] },
    d2: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-377, 1450, 30] },
    d2_bas: { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], en: [-395, 1450, 30] },
    d3: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-359, 1450, 30] },
    d4: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-341, 1450, 30] },
    d5: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-323, 1450, 30] },
    d6: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-305, 1450, 30] },
    // Les numéros collés sous les manettes, un par disjoncteur.
    n1: { f: "boite", en: [-395, 1391, 30], l: 14, h: 11, ep: 0.6, mat: "papier|#F4D03F" },
    n2: { f: "boite", en: [-377, 1391, 30], l: 14, h: 11, ep: 0.6, mat: "papier|#F4D03F" },
    n3: { f: "boite", en: [-359, 1391, 30], l: 14, h: 11, ep: 0.6, mat: "papier|#F4D03F" },
    n4: { f: "boite", en: [-341, 1391, 30], l: 14, h: 11, ep: 0.6, mat: "papier|#F4D03F" },
    n5: { f: "boite", en: [-323, 1391, 30], l: 14, h: 11, ep: 0.6, mat: "papier|#F4D03F" },
    n6: { f: "boite", en: [-305, 1391, 30], l: 14, h: 11, ep: 0.6, mat: "papier|#F4D03F" },
    // Sous le tableau, de quoi travailler : la planche d'étiquettes, la feuille, la lampe frontale.
    etiquettes: { f: "objet", b: "etiquettes", k: 0, sur: "etabli", en: [-420, 60] },
    feuille: { f: "boite", sur: "etabli", en: [-150, 0], l: 148, h: 210, ep: 0.5, mat: "papier|#FFFFFF" },
    l1: { f: "trait", sur: "etabli", pts: [[-205, 70, 0.7], [-100, 70, 0.7]], l: 2.2, couleur: "#2E2E2E" },
    l2: { f: "trait", sur: "etabli", pts: [[-205, 45, 0.7], [-112, 45, 0.7]], l: 2.2, couleur: "#2E2E2E" },
    l3: { f: "trait", sur: "etabli", pts: [[-205, 20, 0.7], [-96, 20, 0.7]], l: 2.2, couleur: "#2E2E2E" },
    l4: { f: "trait", sur: "etabli", pts: [[-205, -5, 0.7], [-108, -5, 0.7]], l: 2.2, couleur: "#2E2E2E" },
    l5: { f: "trait", sur: "etabli", pts: [[-140, -80, 0.7], [-95, -80, 0.7]], l: 2.2, couleur: "#2E2E2E" },
    frontale: { f: "objet", b: "lampe_frontale", k: 0, sur: "etabli", en: [130, 60] },
    // La même feuille une fois collée dans la porte.
    liste: { f: "boite", en: [-48, 1450, 5], l: 148, h: 210, ep: 0.5, mat: "papier|#FFFFFF" },
    m1: { f: "trait", pts: [[-103, 1520, 5.7], [2, 1520, 5.7]], l: 2.2, couleur: "#2E2E2E" },
    m2: { f: "trait", pts: [[-103, 1495, 5.7], [-10, 1495, 5.7]], l: 2.2, couleur: "#2E2E2E" },
    m3: { f: "trait", pts: [[-103, 1470, 5.7], [6, 1470, 5.7]], l: 2.2, couleur: "#2E2E2E" },
    m4: { f: "trait", pts: [[-103, 1445, 5.7], [-6, 1445, 5.7]], l: 2.2, couleur: "#2E2E2E" },
    m5: { f: "trait", pts: [[-38, 1370, 5.7], [7, 1370, 5.7]], l: 2.2, couleur: "#2E2E2E" },
    // Ce que les circuits alimentent : la lampe du plafond et sa lueur, une prise et la lampe qui sert à la tester, posée sur une caisse.
    plafonnier: { f: "objet", b: "ampoule_douille", sur: "plafond", debout: true, en: [520, -560] },
    halo: { f: "halo", en: [730, 2290, 0.3], d: 924 },
    halo_b: { f: "tour", sur: "plafond", en: [520, -560, 187], profil: [[0.0, 0.0], [9.7, 1.5], [18.5, 6.0], [25.5, 13.0], [30.0, 21.8], [31.5, 31.5], [30.0, 41.2], [25.5, 50.0], [18.5, 57.0], [9.7, 61.5], [0.0, 63.0]], mat: "lampe|#FFF0C4" },
    prise: { f: "objet", b: "prise", k: 0, debout: true, en: [1500, 300, -12] },
    caisse: { f: "boite", sur: "sol", en: [1330, 850], l: 240, h: 270, ep: 292, r: 4, mat: "resineux" },
    lampe: { f: "objet", b: "lampe_chargeur", k: 0, sur: "sol", centre: false, tourne: [0, 0, 135], en: [1369, 912, 292] },
    lueur: { f: "halo", en: [1330, 560, 0.3], d: 1012 }
  },
  etapes: [
    { titre: "Numéroter", gestes: [
      { g: "cadre", vers: [-250, 1440, 60], large: 700 },
      { g: "dit", dit: "N'ouvre pas le tableau : on manœuvre seulement les manettes.", duree: 3.8 },
      { g: "cadre", vers: [-350, 1425, 80], large: 230 },
      { g: "poser", quoi: "n1", de: [90, -120, 160], duree: 1.8, dit: "Colle un numéro sous chaque disjoncteur, de gauche à droite, rangée par rangée." },
      { g: "poser", quoi: "n2", de: [90, -120, 160], duree: 1.8 },
      { g: "poser", quoi: ["n3", "n4", "n5", "n6"], ensemble: true, de: [90, -120, 160], duree: 1.8 },
      { g: "cadre", sur: "etabli", vers: [-150, 0, 0], large: 420, el: 48 },
      { g: "tracer", quoi: "l1", dit: "Fais la même liste sur ta feuille, avec le calibre de chacun." },
      { g: "tracer", quoi: "l2" }
    ] },
    { titre: "Couper un circuit à la fois", gestes: [
      { g: "cadre", vers: [200, 1750, 300], large: 1900 },
      { g: "montrer", quoi: ["halo", "halo_b"], ensemble: true, de: [0, 0, 0], duree: 0.05 },
      { g: "attendre", duree: 1.6 },
      { g: "cadre", vers: ["d3", 0, 0, 80], large: 300 },
      { g: "montrer", quoi: "d1_bas", de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: "d1", alpha: 0, duree: 0.9, dit: "Allume toutes les lumières. Coupe le circuit 1, fais le tour des pièces, cave, garage et extérieur compris." },
      { g: "cadre", vers: [200, 1750, 300], large: 1900 },
      { g: "changer", quoi: ["halo", "halo_b"], ensemble: true, alpha: 0, duree: 0.3 },
      { g: "cadre", vers: [1400, 400, 150], large: 900, az: 30 },
      { g: "dit", dit: "Teste chaque prise avec la lampe ou le chargeur.", duree: 3.2 },
      { g: "cadre", vers: ["d3", 0, 0, 80], large: 300 },
      { g: "poser", quoi: "d1", de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: "d1", alpha: 1, duree: 0.5 },
      { g: "changer", quoi: "d1_bas", alpha: 0, duree: 0.5, dit: "Remets le circuit, passe au suivant." },
      { g: "montrer", quoi: "d2_bas", de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: "d2", alpha: 0, duree: 0.9 },
      { g: "cadre", vers: [1400, 400, 150], large: 900, az: 30 },
      { g: "changer", quoi: "lueur", alpha: 0, duree: 0.3 },
      { g: "attendre", duree: 1.6 }
    ] },
    { titre: "Noter et afficher", gestes: [
      { g: "cadre", sur: "etabli", vers: [-150, 0, 0], large: 420, el: 48 },
      { g: "tracer", quoi: "l3", dit: "Écris pièce et usage pour chaque numéro." },
      { g: "tracer", quoi: "l4", dit: "N'oublie pas chauffe-eau, plaques, four, lave-linge, VMC, chauffage." },
      { g: "tracer", quoi: "l5", dit: "Ajoute la date." },
      { g: "attendre", duree: 0.2 },
      { g: "changer", quoi: ["feuille", "l1", "l2", "l3", "l4", "l5"], pos: [60, 200, 420], alpha: 0, duree: 1.6 },
      { g: "cadre", vers: [-150, 1440, 60], large: 720 },
      { g: "poser", quoi: "liste", de: [-60, -260, 300], duree: 2.2, dit: "Colle la liste dans la porte du tableau et photographie-la." },
      { g: "poser", quoi: ["m1", "m2", "m3", "m4", "m5"], ensemble: true, duree: 0.05 },
      { g: "cadre", vers: [-48, 1450, 40], large: 380 },
      { g: "attendre", duree: 2 }
    ] }
  ]
});
