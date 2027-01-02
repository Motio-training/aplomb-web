// Film du tutoriel « Installer un télérupteur ». Langage : docs/films-tutoriels.md.
Film.definir("telerupteur", {
  titre: "Installer un télérupteur",
  lieu: { sorte: "piece", mur: "mur|#EDE8DD" },
  elements: {
    // Le tableau : le disjoncteur général, celui de l'éclairage, l'ancien télérupteur et ses quatre fils, deux autres
    // disjoncteurs et une place libre sur le rail.
    coffret: { f: "boite", en: [-880, 1450], l: 400, h: 280, ep: 30, r: 10, mat: "plastique|#F3F2EE" },
    gen: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-1000, 1450, 30] },
    gen_bas: { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], en: [-1018, 1450, 30] },
    d_ecl: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-947, 1450, 30] },
    ecl_bas: { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], en: [-965, 1450, 30] },
    tele_old: { f: "objet", b: "telerupteur", debout: true, en: [-929, 1450, 30] },
    tele: { f: "objet", b: "telerupteur", debout: true, en: [-929, 1450, 30] },
    tele2: { f: "objet", b: "telerupteur", debout: true, en: [-911, 1450, 30] },
    d5: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-866, 1450, 30] },
    d6: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-848, 1450, 30] },
    tw1: { f: "tube", en: [-933, 1500, 0], pts: [[-933, 1560, 32], [-933, 1535, 62], [-933, 1492, 64]], d: 3, mat: "plastique|#C62A22" },
    tw2: { f: "tube", en: [-925, 1500, 0], pts: [[-925, 1560, 32], [-925, 1535, 70], [-925, 1492, 72]], d: 3, mat: "plastique|#E8821E" },
    tw3: { f: "tube", en: [-933, 1400, 0], pts: [[-933, 1340, 32], [-933, 1365, 62], [-933, 1408, 64]], d: 3, mat: "plastique|#7A4BA0" },
    tw4: { f: "tube", en: [-925, 1400, 0], pts: [[-925, 1340, 32], [-925, 1365, 70], [-925, 1408, 72]], d: 3, mat: "plastique|#2A62C6" },
    // Les étiquettes des fils, puis celle du télérupteur neuf.
    e1: { f: "boite", en: [-939, 1516, 65], l: 10, h: 6, ep: 1.2, mat: "papier|#F4D03F" },
    e2: { f: "boite", en: [-919, 1516, 73], l: 10, h: 6, ep: 1.2, mat: "papier|#F4D03F" },
    e3: { f: "boite", en: [-939, 1384, 65], l: 10, h: 6, ep: 1.2, mat: "papier|#F4D03F" },
    e4: { f: "boite", en: [-919, 1384, 73], l: 10, h: 6, ep: 1.2, mat: "papier|#F4D03F" },
    etq2: { f: "boite", en: [-911, 1428, 98.6], l: 13, h: 6, ep: 0.8, mat: "papier|#F4D03F" },
    // Les fils du second télérupteur, posé à la place libre.
    uw1: { f: "tube", en: [-915, 1500, 0], pts: [[-915, 1560, 32], [-915, 1535, 62], [-915, 1492, 64]], d: 3, mat: "plastique|#C62A22" },
    uw2: { f: "tube", en: [-907, 1500, 0], pts: [[-907, 1560, 32], [-907, 1535, 70], [-907, 1492, 72]], d: 3, mat: "plastique|#E8821E" },
    uw3: { f: "tube", en: [-915, 1400, 0], pts: [[-915, 1340, 32], [-915, 1365, 62], [-915, 1408, 64]], d: 3, mat: "plastique|#7A4BA0" },
    uw4: { f: "tube", en: [-907, 1400, 0], pts: [[-907, 1340, 32], [-907, 1365, 70], [-907, 1408, 72]], d: 3, mat: "plastique|#2A62C6" },
    // Sous le tableau : de quoi bloquer la manette, la lampe frontale, la planche d'étiquettes.
    tablette: { f: "boite", en: [-650, 1180], l: 620, h: 22, ep: 200, r: 3, mat: "chene" },
    bloqueur: { f: "objet", b: "cadenas", k: 0, debout: true, ech: 0.6, en: [-800, 1208, 70] },
    cadenas: { f: "objet", b: "cadenas", k: 1, debout: true, ech: 0.6, en: [-730, 1218, 80] },
    etiquette: { f: "objet", b: "etiquettes", k: 1, debout: true, ech: 0.6, en: [-600, 1223, 60] },
    frontale: { f: "objet", b: "lampe_frontale", k: 0, debout: true, en: [-480, 1219, 40] },
    planche_etiq: { f: "objet", b: "etiquettes", k: 0, en: [-390, 1240, 0] },
    // La prise et la lampe qui servent à contrôler le VAT.
    prise: { f: "objet", b: "prise", k: 0, debout: true, en: [-300, 300, -12] },
    lampe: { f: "objet", b: "lampe_essai", sur: "sol", en: [-130, 860] },
    temoin1: { f: "disque", en: [-293, 257, 154], d: 12, ep: 2, mat: "laque|#FF3B1F" },
    // Le poussoir existant, sa boîte et ses deux fils.
    coll1: { f: "disque", en: [300, 1100], d: 65, ep: 1.2, mat: "plastique|#2F6FD0" },
    trou1: { f: "trou", en: [300, 1100, 1.4], d: 62 },
    pouss1: { f: "objet", b: "bouton_poussoir", debout: true, en: [300, 1100, -26] },
    pouss1b: { f: "objet", b: "bouton_poussoir", debout: true, en: [300, 1100, -26] },
    p1_ph: { f: "tube", en: [300, 1100, -150], pts: [[292, 1094, -60], [292, 1094, 0], [289, 1090, 60], [287, 1086, 100]], d: 3.2, mat: "plastique|#C62A22" },
    p1_re: { f: "tube", en: [300, 1100, -150], pts: [[308, 1094, -60], [308, 1094, 0], [311, 1090, 60], [313, 1086, 100]], d: 3.2, mat: "plastique|#E8821E" },
    // Le nouveau poussoir : la saignée, la boîte, la gaine, les deux fils tirés, les bornes de connexion.
    gaine_c: { f: "objet", b: "gaine", sur: "sol", en: [560, 740] },
    fils: { f: "objet", b: "fil_couleurs_poussoirs", sur: "sol", en: [1060, 640] },
    saignee: { f: "boite", en: [554, 1100, 0], l: 424, h: 22, ep: 0.6, mat: "enduit|#A9A295" },
    trou2: { f: "trou", en: [800, 1100, 1.4], d: 64 },
    coll2: { f: "disque", en: [800, 1100], d: 67, ep: 1.2, mat: "plastique|#2F6FD0" },
    boite2: { f: "objet", b: "boite_encastrement", debout: true, ech: 0.87, en: [800, 1100, -68] },
    gaine_t: { f: "tube", en: [554, 1100, 0], pts: [[345, 1100, 8], [770, 1100, 8]], d: 16, mat: "plastique|#8D8F92" },
    q_ph: { f: "tube", en: [300, 1100, -150], pts: [[296, 1108, -60], [296, 1108, 0], [294, 1100, 60], [294, 1088, 100]], d: 3.2, mat: "plastique|#C62A22" },
    q_re: { f: "tube", en: [300, 1100, -150], pts: [[304, 1108, -60], [304, 1108, 0], [306, 1100, 60], [306, 1088, 100]], d: 3.2, mat: "plastique|#E8821E" },
    n_ph: { f: "tube", en: [800, 1100, -150], pts: [[794, 1094, -60], [794, 1094, 0], [791, 1090, 60], [790, 1088, 100]], d: 3.2, mat: "plastique|#C62A22" },
    n_re: { f: "tube", en: [800, 1100, -150], pts: [[806, 1094, -60], [806, 1094, 0], [809, 1090, 60], [810, 1088, 100]], d: 3.2, mat: "plastique|#E8821E" },
    borne_a: { f: "objet", b: "bornes_connexion", k: 0, en: [290, 1084, 94] },
    borne_b: { f: "objet", b: "bornes_connexion", k: 0, en: [310, 1084, 94] },
    pouss2: { f: "objet", b: "bouton_poussoir", debout: true, en: [800, 1100, -26] },
    // Une boîte déjà posée, avec son fil rouge et son fil orange : le poussoir d'une installation neuve.
    coll3: { f: "disque", en: [1350, 1100], d: 65, ep: 1.2, mat: "plastique|#2F6FD0" },
    trou3: { f: "trou", en: [1350, 1100, 1.4], d: 62 },
    r_ph: { f: "tube", en: [1350, 1100, -150], pts: [[1344, 1094, -60], [1344, 1094, 0], [1341, 1090, 60], [1340, 1088, 100]], d: 3.2, mat: "plastique|#C62A22" },
    r_re: { f: "tube", en: [1350, 1100, -150], pts: [[1356, 1094, -60], [1356, 1094, 0], [1359, 1090, 60], [1360, 1088, 100]], d: 3.2, mat: "plastique|#E8821E" },
    pouss3: { f: "objet", b: "bouton_poussoir", debout: true, en: [1350, 1100, -26] },
    // Au plafond : les trois fils du point lumineux, le luminaire, sa lueur sur le mur.
    l_re: { f: "tube", sur: "plafond", en: [560, -560, 0], pts: [[554, -560, -10], [553, -560, 50], [550, -562, 90]], d: 3.2, mat: "plastique|#7A4BA0" },
    l_n: { f: "tube", sur: "plafond", en: [560, -560, 0], pts: [[562, -557, -10], [563, -556, 50], [566, -555, 90]], d: 3.2, mat: "plastique|#2A62C6" },
    l_t: { f: "tube", sur: "plafond", en: [560, -560, 0], pts: [[560, -566, -10], [560, -568, 50], [559, -570, 85]], d: 3.2, mat: "plastique|#3E9B4F" },
    lum: { f: "objet", b: "ampoule_douille", sur: "plafond", debout: true, en: [560, -560] },
    halo: { f: "halo", en: [770, 2290, 0.3], d: 924 },
    halo_b: { f: "tour", sur: "plafond", en: [560, -560, 187], profil: [[0.0, 0.0], [9.7, 1.5], [18.5, 6.0], [25.5, 13.0], [30.0, 21.8], [31.5, 31.5], [30.0, 41.2], [25.5, 50.0], [18.5, 57.0], [9.7, 61.5], [0.0, 63.0]], mat: "lampe|#FFF0C4" }
  },
  etapes: [
    { titre: "Couper tout le tableau", gestes: [
      { g: "cadre", vers: ["prise", 70, -40, 60], large: 620 },
      { g: "controler", avec: "vat", en: ["prise", -9, 0, 42], duree: 3.4, voyant: "temoin1", dit: "Contrôle le VAT sur une prise alimentée, juste avant de couper." },
      { g: "cadre", vers: [-840, 1340, 80], large: 660 },
      { g: "montrer", quoi: "gen_bas", de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: "gen", alpha: 0, duree: 0.9, dit: "Allume ta lampe frontale, coupe le disjoncteur général. Bloque-le avec un bloqueur adapté et un cadenas dont tu gardes la clé." },
      { g: "changer", quoi: "bloqueur", pos: [-200, 228, 30], duree: 2.4 },
      { g: "changer", quoi: "cadenas", pos: [-255, 178, 30], duree: 2.4 },
      { g: "changer", quoi: "etiquette", pos: [-389, 110, 50], duree: 2.4 },
      { g: "cadre", vers: [-936, 1465, 80], large: 200 },
      { g: "controler", avec: "vat", en: [-947, 1487, 88], duree: 2.8, garde: true, dit: "Vérifie l'absence de tension sur toutes les bornes où tu vas travailler : disjoncteur d'éclairage et télérupteur." },
      { g: "controler", avec: "vat", en: [-929, 1486, 88], duree: 2.4 }
    ] },
    { titre: "Couper et vérifier", gestes: [
      { g: "cadre", vers: ["d_ecl", 0, 0, 80], large: 240 },
      { g: "montrer", quoi: "ecl_bas", de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: "d_ecl", alpha: 0, duree: 0.9, dit: "Au tableau, coupe le disjoncteur du circuit d'éclairage." },
      { g: "attendre", duree: 1.6 },
      { g: "cadre", vers: [300, 1095, 50], large: 340 },
      { g: "retirer", quoi: "pouss1", vers: [-170, -130, 180], duree: 1.8 },
      { g: "changer", quoi: ["p1_ph", "p1_re"], pos: [0, 0, 150], duree: 1.6 },
      { g: "controler", avec: "vat", en: [287, 1086, 102], duree: 3.2, garde: true, dit: "Sur la boîte du poussoir existant, mesure entre tous les fils présents, deux à deux, et entre chacun et la terre." },
      { g: "controler", avec: "vat", en: [313, 1086, 102], duree: 2.4 },
      { g: "dit", dit: "Une tension, une mesure impossible ou un doute : arrête-toi.", duree: 4 }
    ] },
    { titre: "Repérer et photographier", gestes: [
      { g: "cadre", vers: [-929, 1450, 70], large: 230 },
      { g: "attendre", dit: "Photographie le télérupteur et ses fils.", duree: 4 },
      { g: "cadre", vers: [-929, 1488, 70], large: 170 },
      { g: "poser", quoi: "e1", de: [-50, 30, 60], duree: 2.6, dit: "Étiquette chaque fil avec le nom de sa borne." },
      { g: "poser", quoi: "e2", de: [50, 30, 60], duree: 2.6 },
      { g: "cadre", vers: [-929, 1412, 70], large: 170 },
      { g: "poser", quoi: ["e3", "e4"], ensemble: true, de: [0, -40, 60], duree: 2.8 },
      { g: "attendre", duree: 1.6 }
    ] },
    { titre: "Changer le télérupteur", gestes: [
      { g: "cadre", vers: [-929, 1450, 70], large: 230 },
      { g: "tenir", avec: "tournevis_isole", en: [-933, 1486, 88], duree: 1.8, garde: true, dit: "Desserre les bornes et sors les fils." },
      { g: "tenir", avec: "tournevis_isole", en: [-933, 1414, 88], duree: 1.8 },
      { g: "changer", quoi: ["tw1", "tw2", "e1", "e2"], pos: [0, 24, 0], duree: 1.2 },
      { g: "changer", quoi: ["tw3", "tw4", "e3", "e4"], pos: [0, -24, 0], duree: 1.2 },
      { g: "retirer", quoi: "tele_old", vers: [40, -90, 170], duree: 2, dit: "Tire la languette du bas, bascule le télérupteur et retire-le du rail." },
      { g: "poser", quoi: "tele", de: [40, -90, 170], duree: 2, dit: "Clipse le neuf à la même place. Rebranche un fil à la fois, d'après les étiquettes." },
      { g: "changer", quoi: ["tw1", "tw2", "e1", "e2"], pos: [0, 0, 0], duree: 1.2 },
      { g: "changer", quoi: ["tw3", "tw4", "e3", "e4"], pos: [0, 0, 0], duree: 1.2 },
      { g: "tenir", avec: "tournevis_isole", en: [-933, 1486, 88], duree: 1.8 }
    ] },
    { titre: "Préparer le passage du poussoir", gestes: [
      { g: "cadre", vers: [560, 640, 250], large: 1700 },
      { g: "attendre", duree: 1.6 },
      { g: "cadre", vers: [550, 1095, 40], large: 780 },
      { g: "lisser", avec: "detecteur", pts: [[350, 1100], [760, 1100]], duree: 3.4, dit: "Passe le détecteur sur tout le trajet : câbles, tuyaux, montants." },
      { g: "attendre", duree: 0.2 },
      { g: "montrer", quoi: ["saignee", "trou2"], duree: 0.4 },
      { g: "poser", quoi: "boite2", de: [0, 0, 240], duree: 1.8, dit: "Pose la boîte d'encastrement et la gaine jusqu'à la boîte existante." },
      { g: "montrer", quoi: "coll2", duree: 0.1 },
      { g: "poser", quoi: "gaine_t", de: [0, -60, 160], duree: 2 },
      { g: "changer", quoi: ["q_ph", "q_re", "n_ph", "n_re"], pos: [0, 0, 150], duree: 2.2, dit: "Tire deux fils : un rouge, un orange, en laissant 15 cm de chaque côté." }
    ] },
    { titre: "Raccorder le poussoir en parallèle", gestes: [
      { g: "cadre", vers: [800, 1095, 60], large: 320 },
      { g: "tenir", avec: "pince_denuder", en: [790, 1088, 100], duree: 1.8, garde: true, dit: "Dénude les fils à la longueur indiquée sur le poussoir ou sa notice." },
      { g: "tenir", avec: "pince_denuder", en: [810, 1088, 100], duree: 1.8 },
      { g: "cadre", vers: [300, 1095, 60], large: 320 },
      { g: "poser", quoi: "borne_a", de: [-60, 40, 60], duree: 1.6, dit: "Boîte existante : le rouge avec la phase, l'orange avec le retour." },
      { g: "poser", quoi: "borne_b", de: [60, 40, 60], duree: 1.6 },
      { g: "changer", quoi: ["p1_ph", "p1_re", "q_ph", "q_re", "borne_a", "borne_b"], depl: [0, 0, -150], duree: 1.8 },
      { g: "poser", quoi: "pouss1b", de: [0, 0, 140], duree: 1.6 },
      { g: "cadre", vers: [800, 1095, 60], large: 320 },
      { g: "poser", quoi: "pouss2", de: [90, -40, 120], jusqu: [0, 0, 110], duree: 1.8, dit: "Nouvelle boîte : un fil sur chaque borne du poussoir. Puis remonte les façades." },
      { g: "changer", quoi: ["pouss2", "n_ph", "n_re"], depl: [0, 0, -110], duree: 1.8 }
    ] },
    { titre: "Vérifier le tableau et le circuit", gestes: [
      { g: "cadre", vers: [-947, 1450, 80], large: 200 },
      { g: "dit", dit: "Repère le disjoncteur du circuit et lis son calibre.", duree: 5 },
      { g: "cadre", vers: [-902, 1450, 80], large: 160 },
      { g: "dit", dit: "Vérifie la place libre sur le rail.", duree: 5 }
    ] },
    { titre: "Poser le télérupteur sur le rail", gestes: [
      { g: "cadre", vers: [-911, 1450, 70], large: 220 },
      { g: "poser", quoi: "tele2", de: [30, 40, 160], duree: 2.2, dit: "Accroche le haut du télérupteur au rail, bascule, appuie jusqu'au clic." },
      { g: "poser", quoi: "etq2", de: [40, -30, 80], duree: 2.4, dit: "Étiquette-le avec le nom de la lumière." },
      { g: "attendre", duree: 2 }
    ] },
    { titre: "Câbler le télérupteur", gestes: [
      { g: "cadre", vers: [-911, 1450, 70], large: 230 },
      { g: "poser", quoi: "uw1", de: [0, 40, 0], duree: 1.6, dit: "Phase du disjoncteur → borne 1 du télérupteur." },
      { g: "poser", quoi: "uw2", de: [0, 40, 0], duree: 1.6, dit: "Retour des poussoirs (orange) → A1. A2 → neutre du même disjoncteur." },
      { g: "poser", quoi: "uw4", de: [0, -40, 0], duree: 1.6 },
      { g: "poser", quoi: "uw3", de: [0, -40, 0], duree: 1.6, dit: "Borne 2 → retour lampe (violet)." },
      { g: "tenir", avec: "tournevis_isole", en: [-915, 1414, 88], duree: 1.8 }
    ] },
    { titre: "Câbler les poussoirs", gestes: [
      { g: "cadre", vers: [1350, 1095, 60], large: 340 },
      { g: "changer", quoi: ["r_ph", "r_re"], pos: [0, 0, 150], duree: 1.6, dit: "Dans chaque boîte, un fil rouge et un fil orange. Raccorde-les aux deux bornes du poussoir." },
      { g: "poser", quoi: "pouss3", de: [90, -40, 120], jusqu: [0, 0, 110], duree: 1.8 },
      { g: "attendre", duree: 1 },
      { g: "changer", quoi: ["pouss3", "r_ph", "r_re"], depl: [0, 0, -110], duree: 1.8, dit: "Fixe les poussoirs droits, remonte les façades." }
    ] },
    { titre: "Raccorder le luminaire", gestes: [
      { g: "cadre", sur: "plafond", vers: [560, -560, 90], large: 460 },
      { g: "poser", quoi: "lum", sur: "plafond", de: [0, 60, 240], jusqu: [0, 0, 110], duree: 2, dit: "Retour lampe → L du luminaire. Neutre → N." },
      { g: "attendre", duree: 2.4 },
      { g: "cadre", sur: "plafond", vers: [560, -560, 80], large: 300 },
      { g: "dit", duree: 4, dit: "Luminaire classe I : terre sur sa borne." },
      { g: "changer", quoi: ["lum", "l_re", "l_n", "l_t"], depl: [0, 0, -110], duree: 2.6 }
    ] },
    { titre: "Refermer et remettre le courant", gestes: [
      { g: "cadre", vers: [-840, 1340, 80], large: 660 },
      { g: "dit", dit: "Remets tous les capots, façades et caches.", duree: 2.8 },
      { g: "changer", quoi: "etiquette", pos: [0, 0, 0], duree: 2.2, dit: "Retire toi-même ton cadenas et ton étiquette, puis réenclenche." },
      { g: "changer", quoi: "cadenas", pos: [0, 0, 0], duree: 2.2 },
      { g: "changer", quoi: "bloqueur", pos: [0, 0, 0], duree: 2.2 },
      { g: "poser", quoi: ["gen", "d_ecl"], ensemble: true, de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: ["gen", "d_ecl"], alpha: 1, duree: 0.5 },
      { g: "changer", quoi: ["gen_bas", "ecl_bas"], alpha: 0, duree: 0.5 },
      { g: "cadre", vers: [660, 1700, 200], large: 1500 },
      { g: "changer", quoi: "pouss2", pos: [0, 0, -3], duree: 0.4, dit: "Appuie sur chaque poussoir, un par un : un appui allume, l'appui suivant éteint." },
      { g: "montrer", quoi: ["halo", "halo_b"], ensemble: true, duree: 0.05 },
      { g: "changer", quoi: "pouss2", pos: [0, 0, 0], duree: 0.4 },
      { g: "attendre", duree: 2 },
      { g: "changer", quoi: "pouss2", pos: [0, 0, -3], duree: 0.4 },
      { g: "changer", quoi: ["halo", "halo_b"], ensemble: true, alpha: 0, duree: 0.2 },
      { g: "changer", quoi: "pouss2", pos: [0, 0, 0], duree: 0.4 },
      { g: "attendre", duree: 1.6 }
    ] }
  ]
});
