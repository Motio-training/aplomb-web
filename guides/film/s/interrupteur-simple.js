// Film du tutoriel « Changer un interrupteur simple ». Langage : docs/films-tutoriels.md.
Film.definir("interrupteur-simple", {
  titre: "Changer un interrupteur simple",
  lieu: { sorte: "piece", mur: "mur|#EDE8DD" },
  elements: {
    // Le tableau : un coffret, six disjoncteurs sur leur rail, la liste des circuits ; dessous, de quoi bloquer la manette.
    coffret: { f: "boite", en: [-880, 1450], l: 400, h: 280, ep: 30, r: 10, mat: "plastique|#F3F2EE" },
    d1: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-965, 1450, 30] },
    d2: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-947, 1450, 30] },
    d3: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-929, 1450, 30] },
    disj: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-911, 1450, 30] },
    disj_bas: { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], en: [-929, 1450, 30] },
    d5: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-893, 1450, 30] },
    d6: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-875, 1450, 30] },
    liste: { f: "objet", b: "etiquettes", k: 0, tourne: [0, 0, 20], en: [-770, 1450, 30] },
    tablette: { f: "boite", en: [-710, 1180], l: 460, h: 22, ep: 200, r: 3, mat: "chene" },
    bloqueur: { f: "objet", b: "cadenas", k: 0, debout: true, ech: 0.6, en: [-800, 1208, 70] },
    cadenas: { f: "objet", b: "cadenas", k: 1, debout: true, ech: 0.6, en: [-730, 1218, 80] },
    etiquette: { f: "objet", b: "etiquettes", k: 1, debout: true, ech: 0.6, en: [-600, 1223, 60] },
    // La source d'essai : une prise sous tension, et la lampe d'essai branchée dessus.
    prise: { f: "objet", b: "prise", k: 0, debout: true, en: [0, 300, -12] },
    lampe: { f: "objet", b: "lampe_essai", sur: "sol", en: [170, 860] },
    temoin1: { f: "disque", en: [7, 257, 154], d: 12, ep: 1, mat: "laque|#FF3B1F" },
    temoin2: { f: "disque", en: [7, 257, 154], d: 12, ep: 1, mat: "laque|#FF3B1F" },
    // La lampe du plafond et sa lueur sur le mur quand elle est allumée.
    plafonnier: { f: "objet", b: "ampoule_douille", sur: "plafond", debout: true, en: [620, -560] },
    halo: { f: "halo", en: [830, 2290, 0.3], d: 924 },
    halo_b: { f: "tour", sur: "plafond", en: [620, -560, 187], profil: [[0.0, 0.0], [9.7, 1.5], [18.5, 6.0], [25.5, 13.0], [30.0, 21.8], [31.5, 31.5], [30.0, 41.2], [25.5, 50.0], [18.5, 57.0], [9.7, 61.5], [0.0, 63.0]], mat: "lampe|#FFF0C4" },
    // L'interrupteur à remplacer : sa boîte, son mécanisme en place, sa façade ; puis le mécanisme sorti, dos vers soi, et ses fils.
    collerette: { f: "disque", en: [900, 1100], d: 65, ep: 1.2, mat: "plastique|#2F6FD0" },
    boite: { f: "trou", en: [900, 1100, 1.4], d: 62 },
    meca_v: { f: "objet", b: "va_et_vient", k: 0, tourne: [-98, 0, 180], ech: 0.86, en: [899, 1098, -20] },
    ancienne: { f: "objet", b: "interrupteur", k: 0, tourne: [-79, 0, 60], en: [900, 1100, -3] },
    vieux: { f: "objet", b: "interrupteur", k: 1, tourne: [-86, 0, 60], en: [900, 1100, -105] },
    a_ph: { f: "tube", en: [900, 1100, -150], pts: [[890, 1088, -60], [890, 1086, 0], [887, 1052, 22], [884, 1040, 60], [887, 1052, 96], [891, 1096, 101], [891, 1110, 94], [891, 1110, 76]], d: 3.2, mat: "plastique|#C62A22" },
    a_re: { f: "tube", en: [900, 1100, -150], pts: [[910, 1088, -60], [910, 1086, 0], [912, 1052, 22], [911, 1038, 60], [908, 1050, 99], [904, 1096, 104], [904, 1110, 95], [904, 1110, 76]], d: 3.2, mat: "plastique|#7A4BA0" },
    terre: { f: "tube", en: [900, 1100, -150], pts: [[905, 1120, -60], [905, 1120, 0], [908, 1140, 30], [912, 1152, 60], [922, 1152, 60], [922, 1140, 30], [918, 1120, 0], [918, 1120, -60]], d: 3.2, mat: "plastique|#3F9A3A" },
    // Le même, écarté sur la gauche pour laisser la place au neuf : les fils passent de l'un à l'autre, un par un.
    vieux2: { f: "objet", b: "interrupteur", k: 1, tourne: [-86, 0, 60], en: [805, 1100, -105] },
    b_ph: { f: "tube", en: [805, 1100, -150], pts: [[890, 1088, -60], [890, 1086, 0], [880, 1050, 24], [836, 1034, 62], [800, 1044, 94], [796, 1094, 101], [796, 1110, 94], [796, 1110, 76]], d: 3.2, mat: "plastique|#C62A22" },
    b_re: { f: "tube", en: [805, 1100, -150], pts: [[910, 1088, -60], [910, 1086, 0], [902, 1044, 24], [856, 1024, 64], [816, 1040, 98], [809, 1094, 104], [809, 1110, 95], [809, 1110, 76]], d: 3.2, mat: "plastique|#7A4BA0" },
    // L'interrupteur neuf, posé sur une caisse à côté ; puis devant la boîte, dos vers soi, avec les deux fils sur ses bornes.
    caisse: { f: "boite", sur: "sol", en: [1280, 850], l: 320, h: 300, ep: 250, r: 4, mat: "resineux" },
    neuf_pose: { f: "objet", b: "interrupteur", k: 0, sur: "sol", en: [1240, 850, 250] },
    neuf: { f: "objet", b: "interrupteur", k: 1, tourne: [-86, 0, 60], en: [900, 1100, -105] },
    c_ph: { f: "tube", en: [900, 1100, -150], pts: [[890, 1088, -60], [890, 1086, 0], [887, 1052, 22], [884, 1040, 60], [887, 1052, 96], [891, 1096, 101], [891, 1110, 94], [891, 1110, 76]], d: 3.2, mat: "plastique|#C62A22" },
    c_re: { f: "tube", en: [900, 1100, -150], pts: [[910, 1088, -60], [910, 1086, 0], [912, 1052, 22], [911, 1038, 60], [908, 1050, 99], [904, 1096, 104], [904, 1110, 95], [904, 1110, 76]], d: 3.2, mat: "plastique|#7A4BA0" },
    // Le neuf fixé dans la boîte, vu de face, puis sa façade.
    meca: { f: "objet", b: "va_et_vient", k: 0, tourne: [-98, 0, 180], ech: 0.86, en: [899, 1098, -20] },
    neuve: { f: "objet", b: "interrupteur", k: 0, tourne: [-79, 0, 60], en: [900, 1100, -3] }
  },
  etapes: [
    { titre: "Couper et vérifier", gestes: [
      { g: "changer", quoi: ["c_ph", "c_re"], alpha: 0.02, duree: 0.01 },
      { g: "cadre", vers: ["prise", 70, -40, 60], large: 620 },
      { g: "controler", avec: "vat", en: ["prise", -9, 0, 42], duree: 3.6, voyant: "temoin1", dit: "Contrôle le VAT : son état, puis un essai sur une prise où une lampe s'allume." },
      { g: "cadre", vers: ["disj", 0, 0, 80], large: 260 },
      { g: "montrer", quoi: "disj_bas", de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: "disj", alpha: 0, duree: 0.9, dit: "Au tableau, coupe le disjoncteur du circuit d'éclairage." },
      { g: "cadre", vers: [-800, 1330, 80], large: 560 },
      { g: "changer", quoi: "bloqueur", pos: [-111, 228, 30], duree: 2.6, dit: "Bloque la manette avec un bloqueur et un cadenas dont tu gardes la clé, puis mets l'étiquette." },
      { g: "changer", quoi: "cadenas", pos: [-166, 178, 30], duree: 2.6 },
      { g: "changer", quoi: "etiquette", pos: [-300, 110, 50], duree: 2.8 },
      { g: "cadre", vers: [900, 1100, 40], large: 340 },
      { g: "montrer", quoi: "meca_v", de: [0, 0, 0], duree: 0.05 },
      { g: "retirer", quoi: "ancienne", vers: [-150, -120, 170], duree: 1.8 },
      { g: "controler", avec: "vat", en: [891, 1108, 8], duree: 3.4, garde: true, dit: "Sur la boîte où tu vas travailler, mesure entre tous les fils présents, deux à deux, et entre chacun et la terre." },
      { g: "controler", avec: "vat", en: [909, 1108, 8], duree: 2.4 },
      { g: "cadre", vers: ["prise", 70, -40, 60], large: 620 },
      { g: "controler", avec: "vat", en: ["prise", -9, 0, 42], duree: 3.6, voyant: "temoin2", dit: "Recontrôle le VAT tout de suite, sur la même source ou comme sa notice le prévoit." },
      { g: "dit", dit: "Une tension, une mesure impossible ou un doute : arrête-toi.", duree: 4 }
    ] },
    { titre: "Démonter", gestes: [
      { g: "cadre", vers: [900, 1100, 50], large: 320 },
      { g: "changer", quoi: ["vieux", "a_ph", "a_re", "terre"], pos: [0, 0, 40], duree: 0.01 },
      { g: "tenir", avec: "tournevis_isole", en: [872, 1100, 8], duree: 2, garde: true, dit: "Desserre le mécanisme et sors-le." },
      { g: "tenir", avec: "tournevis_isole", en: [928, 1100, 8], duree: 2 },
      { g: "changer", quoi: "meca_v", pos: [0, 0, 40], alpha: 0, duree: 0.3 },
      { g: "changer", quoi: ["vieux", "a_ph", "a_re", "terre"], pos: [0, 0, 150], duree: 2 },
      { g: "cadre", vers: [898, 1100, 80], large: 170 },
      { g: "dit", dit: "Photographie le branchement.", duree: 3 }
    ] },
    { titre: "Transférer", gestes: [
      { g: "cadre", vers: ["caisse", -40, -30, 290], large: 560 },
      { g: "changer", quoi: ["vieux", "a_ph", "a_re"], pos: [0, 0, 0], duree: 0.01 },
      { g: "changer", quoi: ["vieux2", "b_ph", "b_re", "c_ph", "c_re"], pos: [0, 0, 150], duree: 0.01 },
      { g: "retirer", quoi: "neuf_pose", vers: [-180, 0, 140], duree: 1.8 },
      { g: "cadre", vers: [852, 1085, 80], large: 300 },
      { g: "poser", quoi: "neuf", jusqu: [0, 0, 150], de: [170, -30, 150], duree: 2.4 },
      { g: "tenir", avec: "tournevis_isole", en: [796, 1112, 78], duree: 1.6, garde: true, dit: "Déplace un fil à la fois." },
      { g: "changer", quoi: "b_ph", alpha: 0, duree: 0.7 },
      { g: "changer", quoi: "c_ph", alpha: 1, duree: 0.7 },
      { g: "tenir", avec: "tournevis_isole", en: [809, 1112, 78], duree: 1.6, garde: true, dit: "Borne automatique : appuie sur le poussoir pour libérer l'ancien fil ; enfonce le neuf jusqu'au fond." },
      { g: "changer", quoi: "b_re", alpha: 0, duree: 0.7 },
      { g: "changer", quoi: "c_re", alpha: 1, duree: 0.7 },
      { g: "attendre", duree: 0.2 },
      { g: "changer", quoi: "vieux2", pos: [-230, -170, 400], alpha: 0, duree: 2 },
      { g: "cadre", vers: [898, 1100, 80], large: 170 },
      { g: "dit", dit: "Contrôle chaque borne : fil enfoncé jusqu'au fond, aucun cuivre visible.", duree: 4.6 }
    ] },
    { titre: "Remonter", gestes: [
      { g: "cadre", vers: [900, 1110, 50], large: 420 },
      { g: "changer", quoi: ["neuf", "c_ph", "c_re", "terre"], pos: [0, 0, 40], duree: 2.4, dit: "Range les fils sans les pincer." },
      { g: "poser", quoi: "meca", de: [0, 0, 14], duree: 0.5 },
      { g: "changer", quoi: ["neuf", "c_ph", "c_re", "terre"], pos: [0, 0, 0], duree: 0.01 },
      { g: "controler", avec: "niveau", en: [900, 1166, 4], duree: 3, dit: "Pose le niveau avant de serrer à fond, puis pose la façade." },
      { g: "tenir", avec: "tournevis_isole", en: [872, 1100, 8], duree: 1.8, garde: true },
      { g: "tenir", avec: "tournevis_isole", en: [928, 1100, 8], duree: 1.8 },
      { g: "poser", quoi: "neuve", de: [0, 0, 90], duree: 2 },
      { g: "changer", quoi: "meca", alpha: 0, duree: 0.01 }
    ] },
    { titre: "Refermer et remettre le courant", gestes: [
      { g: "cadre", vers: [900, 1100, 40], large: 380 },
      { g: "dit", dit: "Remets tous les capots, façades et caches.", duree: 3 },
      { g: "cadre", vers: [-800, 1330, 80], large: 560 },
      { g: "changer", quoi: "etiquette", pos: [0, 0, 0], duree: 2.6, dit: "Retire toi-même ton cadenas et ton étiquette, puis réenclenche." },
      { g: "changer", quoi: "cadenas", pos: [0, 0, 0], duree: 2.6 },
      { g: "changer", quoi: "bloqueur", pos: [0, 0, 0], duree: 2.6 },
      { g: "poser", quoi: "disj", de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: "disj", alpha: 1, duree: 0.6 },
      { g: "changer", quoi: "disj_bas", alpha: 0, duree: 0.6 },
      { g: "cadre", vers: [760, 1700, 200], large: 1500 },
      { g: "changer", quoi: "neuve", pos: [0, 0, -3], duree: 0.4, dit: "Essaie : la lumière répond franchement, et la touche n'accroche pas." },
      { g: "montrer", quoi: ["halo", "halo_b"], ensemble: true, de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: "neuve", pos: [0, 0, 0], duree: 0.4 },
      { g: "dit", dit: "La protection saute, ça grésille, ça chauffe ou ça sent le chaud : coupe, laisse coupé, et ne réarme pas en boucle.", duree: 6.6 }
    ] }
  ]
});
