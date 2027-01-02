// Film du tutoriel « Réparer une porte qui frotte » : la porte s'ouvre sur ses paumelles, se dégonde, se rabote couchée sur la tranche. Le scénario est fabriqué par un petit programme.
(function () {
  var E = {}, BLANC = "laque|#EFEDE6", CADRE = "chenefil|#A87C4E", COULEUR = "laque|#A9BCC2", ACIER = "acier|#A9ACAF", VIS = "acier|#C3C8CC", NU = "resineux|#DDBF8E";
  // porte : la porte fermée, vue de face (u depuis les paumelles, v la hauteur, w vers soi).
  // couchee : la même porte posée sur la tranche côté paumelles, le chant à raboter vers le haut (son haut est à gauche).
  // chant_c, chant_d : ce chant, une fois la porte couchée (le rabot poussé vers la droite, puis vers la gauche). chant_o, dessus_o : le chant et le dessus de la porte ouverte à 70°.
  // axe : l'axe de la paumelle du bas, vu de dessus.
  var SUP = {
    porte: { o: [-415, -46, 0], u: [1, 0, 0], v: [0, 0, 1], vue: [-22, 8], min: [-200, -20], max: [1000, 2300] },
    couchee: { o: [1020, -650, 45], u: [0, 0, 1], v: [-1, 0, 0], vue: [-24, 16], min: [-60, -60], max: [900, 2100] },
    chant_c: { o: [0, -650, 875], u: [0, 1, 0], v: [-1, 0, 0], main: [0, 1], vue: [-30, 26], min: [-60, -1100], max: [100, 1100] },
    chant_d: { o: [0, -650, 875], u: [0, 1, 0], v: [-1, 0, 0], main: [0, -1], vue: [-30, 26], min: [-60, -1100], max: [100, 1100] },
    chant_o: { o: [-124.9, -833.1, 0], u: [0.9397, 0.342, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [2, 8], min: [-60, -20], max: [120, 2300] },
    dessus_o: { o: [-85.4, -818.7, 2040], u: [-0.342, 0.9397, 0], v: [-0.9397, -0.342, 0], vue: [10, 40], min: [-60, -60], max: [900, 120] },
    axe: { o: [-417, -54, 249], u: [1, 0, 0], v: [0, 1, 0], vue: [-34, 14], min: [-300, -300], max: [300, 300] }
  };
  function b(n, sur, en, l, h, ep, mat, r) { E[n] = { f: "boite", sur: sur, en: en, l: l, h: h, ep: ep, mat: mat }; if (r) E[n].r = r; }

  // ------------------------------------------------------------ le mur, l'huisserie
  b("baie", "mur", [0, 1021, 0], 842, 2042, 15, "mat|#4E4A44");
  b("jambage_g", "mur", [-461, 1023, 0], 80, 2046, 46, CADRE); b("jambage_d", "mur", [461, 1023, 0], 80, 2046, 46, CADRE);
  b("linteau", "mur", [0, 2086.5, 0], 1002, 81, 46, CADRE);
  b("joint_g", "mur", [-420.7, 1022, 2], 0.8, 2044, 41, "mat|#2E2A26"); b("joint_d", "mur", [420.7, 1022, 2], 0.8, 2044, 41, "mat|#2E2A26");
  b("plinthe_g", "mur", [-1850, 40, 0], 2698, 80, 12, BLANC); b("plinthe_d", "mur", [1850, 40, 0], 2698, 80, 12, BLANC);

  // ------------------------------------------------------------ la porte, deux fois : sur ses gonds, puis couchée
  var PORTE = [], COUCHEE = [];
  function vantail(pre, sur, liste) {
    function p(n, u, v, l, h, w, ep, mat, r) { b(pre + n, sur, [u, v, w], l, h, ep, mat || COULEUR, r); liste.push(pre + n); }
    p("ame", 415, 1025, 830, 2030, -42, 34);
    p("mg", 55, 1025, 110, 2030, -8, 8); p("md", 775, 1025, 110, 2030, -8, 8);
    p("th", 415, 1980, 610, 120, -8, 8); p("tm", 415, 1000, 610, 160, -8, 8); p("tb", 415, 110, 610, 200, -8, 8);
    [[1080, 1920], [210, 920]].forEach(function (q, i) {   // les moulures autour des deux panneaux
      p("mo" + i + "h", 415, q[1] - 8, 610, 16, -8, 5, COULEUR, 4); p("mo" + i + "b", 415, q[0] + 8, 610, 16, -8, 5, COULEUR, 4);
      p("mo" + i + "g", 118, (q[0] + q[1]) / 2, 16, q[1] - q[0] - 32, -8, 5, COULEUR, 4); p("mo" + i + "d", 712, (q[0] + q[1]) / 2, 16, q[1] - q[0] - 32, -8, 5, COULEUR, 4);
    });
    p("tetiere", 829.6, 1020, 0.8, 200, -32, 22, "inox|#C9CDD1");
    E[pre + "poignee"] = { f: "objet", b: "poignees", k: 0, sur: sur, en: [705, 1020, -1], tourne: [-90, 0, 12] }; liste.push(pre + "poignee");
    if (sur === "couchee") p("crayon", 816, 1820, 3, 420, 0, 0.3, "mat|#2A2926");
    else { E.p_crayon = { f: "trait", sur: sur, en: [816, 1820, 0.3], pts: [[816, 1610], [816, 2030]], l: 3 }; liste.push("p_crayon"); }
    // les paumelles, côté porte : la lame, ses trois vis, la moitié haute du nœud
    [250, 1020, 1790].forEach(function (v, i) {
      p("lame" + i, 22, v, 40, 112, 0, 2.5, ACIER, 5);
      [[32, 38], [19, 0], [32, -38]].forEach(function (d, k) { E[pre + "pv" + i + k] = { f: "vis", sur: sur, en: [d[0], v + d[1], 2.5], d: 8, long: 28, mat: VIS }; liste.push(pre + "pv" + i + k); });
      E[pre + "noeud" + i] = { f: "tube", sur: sur, en: [-2, v + 28, 0], pts: [[-2, v + 1, 8], [-2, v + 56, 8]], d: 16, mat: ACIER }; liste.push(pre + "noeud" + i);
    });
  }
  vantail("p_", "porte", PORTE); vantail("c_", "couchee", COUCHEE);
  // Côté cadre : la lame, ses vis, la moitié basse du nœud et l'axe
  [250, 1020, 1790].forEach(function (v, i) {
    b("lame_c" + i, "porte", [-27, v, 0], 40, 112, 2.5, ACIER, 5);
    [[-36, 38], [-23, 0], [-36, -38]].forEach(function (d, k) { E["cv" + i + k] = { f: "vis", sur: "porte", en: [d[0], v + d[1], 2.5], d: 8, long: 28, mat: VIS }; });
    E["noeud_c" + i] = { f: "tube", sur: "porte", en: [-2, v - 28, 0], pts: [[-2, v - 56, 8], [-2, v - 1, 8]], d: 16, mat: ACIER };
    E["axe" + i] = { f: "tube", sur: "porte", en: [-2, v + 15, 0], pts: [[-2, v - 6, 8], [-2, v + 36, 8]], d: 9, mat: "acier|#C9CDD1" };
  });
  // Le bois mis à nu par le rabot, une fois la porte remontée (de part et d'autre de la serrure)
  b("nu_h", "porte", [830.1, 1580, -41.6], 0.8, 896, 41.2, NU); b("nu_b", "porte", [830.1, 455, -41.6], 0.8, 880, 41.2, NU);
  E.nu_h.cache = E.nu_b.cache = true;
  PORTE.push("nu_h", "nu_b");
  // La marque de la craie sur le bord de la porte
  var MARQUE = [[1966, 9, 74], [1905, 6, 34], [1838, 10, 88], [1770, 5, 30], [1716, 8, 56], [1660, 4, 24]].map(function (m, i) {
    b("marque" + i, "porte", [829.4 - m[1] / 2, m[0], 0], m[1], m[2], 0.4, "enduit|#FBFAF5", 2); E["marque" + i].cache = true; return "marque" + i; });
  PORTE = PORTE.concat(MARQUE);
  // Le trou usé de la paumelle du bas, sa cheville et sa vis : ils tournent avec la porte
  E.trou_use = { f: "trou", sur: "porte", en: [19, 250, 2.5], d: 9, cache: true };
  E.cheville_bois = { f: "cheville", sur: "porte", en: [19, 250, 2], d: 6.5, long: 34, mat: "resineux|#D9B47E", cache: true };
  E.vis_remise = { f: "vis", sur: "porte", en: [19, 250, 2.8], d: 9, long: 28, mat: VIS, cache: true };
  PORTE.push("trou_use", "cheville_bois", "vis_remise");
  // Tout pivote autour de l'axe des paumelles ; le bord du bas sert de repère à l'affaissement.
  PORTE.forEach(function (n) { var e = E[n]; e.pivot = [-2 - e.en[0], 250 - e.en[1], 8 - (e.en[2] || 0)]; });

  // ------------------------------------------------------------ ce que l'on prend en main
  b("carte", "mur", [418, 1080, 24], 0.9, 54, 86, "plastique|#D8542F");
  E.craie = { f: "tour", sur: "mur", en: [428, 1960, 46], profil: [[0, 0], [4, 0], [5, 2], [5.6, 78], [4.6, 80], [0, 80]], mat: "enduit|#FBFAF5" };
  E.craie_cadre = { f: "zone", sur: "mur", en: [428, 1800, 46], l: 11, h: 340, ep: 0.3, mat: "enduit|#FBFAF5" };
  E.avant_trou = { f: "trou", sur: "porte", en: [-23, 250, 2.5], d: 5 };
  E.vis_longue = { f: "vis", sur: "porte", en: [-23, 250, 2.5], d: 8, long: 62, mat: "laiton|#C9A24A" };
  E.colle_main = { f: "objet", b: "colle_bois", sur: "porte", en: [19, 250, 6], tourne: [180, 0, 0] };
  E.rondelle = { f: "tour", sur: "axe", en: [0, 0, 0], profil: [[5, 0], [8.6, 0], [8.6, 2], [5, 2], [5, 0]], mat: "laiton|#D0A540", dedans: "laiton|#D0A540" };
  E.cale_porte = { f: "objet", b: "cales_bois", k: 1, tourne: [0, 0, 180], sur: "sol", en: [-160, 262, 0] };

  // ------------------------------------------------------------ le matériel, au sol, du côté des paumelles
  E.colle = { f: "objet", b: "colle_bois", sur: "sol", en: [-900, 820] };
  E.chevilles = { f: "objet", b: "tourillons", k: 0, sur: "sol", en: [-770, 720] };
  E.vis_longues = { f: "objet", b: "vis_bois", k: 2, sur: "sol", en: [-640, 700] };
  E.rondelles = { f: "objet", b: "rondelle_paumelle", sur: "sol", en: [-560, 780] };
  E.craies = { f: "objet", b: "craie", sur: "sol", en: [-680, 800] };
  E.cales = { f: "objet", b: "cales_bois", k: 0, sur: "sol", en: [-760, 600], tourne: [0, 0, 12] };
  E.papier = { f: "objet", b: "cale", k: 0, sur: "sol", en: [-1060, 660], tourne: [0, 0, 20] };
  E.peinture = { f: "objet", b: "pot_peinture", k: 0, sur: "sol", en: [-1120, 830] };
  E.lunettes = { f: "objet", b: "lunettes", sur: "sol", en: [-930, 560] };
  E.masque = { f: "objet", b: "casque_masque", k: 0, sur: "sol", en: [-1230, 620] };

  // ------------------------------------------------------------ l'établi de fortune : deux tasseaux et leurs cales
  [-700, 700].forEach(function (x, i) {
    b("tasseau" + i, "sol", [x, 371, 0], 70, 460, 45, "resineux");
    E["coin_a" + i] = { f: "objet", b: "cales_bois", k: 0, sur: "sol", en: [x, 262, 45], tourne: [0, 0, 90] };
    E["coin_b" + i] = { f: "objet", b: "cales_bois", k: 0, sur: "sol", en: [x, 482, 45], tourne: [0, 0, -90] };
  });
  var APPUI = ["tasseau0", "tasseau1", "coin_a0", "coin_a1", "coin_b0", "coin_b1"];
  APPUI.forEach(function (n) { E[n].cache = true; });
  E.copeau = { f: "ruban", sur: "chant_c", en: [21, 560, 0], pts: [[21, 1019], [21, 90]], l: 41.4, ep: 0.7, mat: NU };
  E.copeau2 = { f: "ruban", sur: "chant_d", en: [21, -560, 0], pts: [[21, -1010], [21, -170]], l: 41.4, ep: 0.7, mat: NU };
  E.passe = { f: "ruban", sur: "chant_d", en: [21, 800, 0.75], pts: [[21, 560], [21, 1019]], l: 41.4, ep: 0.4, mat: "resineux|#E6CC9E" };
  E.ponce = { f: "ruban", sur: "chant_o", en: [21, 1700, 0.9], pts: [[21, 1300], [21, 2036]], l: 41, ep: 0.3, mat: "resineux|#E6CC9E" };
  E.peint = { f: "ruban", sur: "chant_o", en: [21, 1650, 1.3], pts: [[21, 2036], [21, 1134]], l: 42.4, ep: 0.5, mat: COULEUR };
  E.peint_b = { f: "ruban", sur: "chant_o", en: [21, 455, 1.3], pts: [[21, 899], [21, 10]], l: 42.4, ep: 0.5, mat: COULEUR };
  E.dessus_nu = { f: "boite", sur: "dessus_o", en: [414, 21, 2.2], l: 828, h: 41, ep: 0.4, mat: NU, cache: true };
  E.dessus_peint = { f: "ruban", sur: "dessus_o", en: [400, 21, 2.8], pts: [[1, 21], [827, 21]], l: 42.4, ep: 0.4, mat: COULEUR };

  function porte(ouvre, tilt, duree, dit) { var g = { g: "changer", quoi: PORTE, penche: [0, -ouvre, tilt], duree: duree }; if (dit) g.dit = dit; return g; }
  var T = -0.17, SERRE = "tournevis_cruciforme";
  Film.definir("raboter-porte", {
    titre: "Réparer une porte qui frotte",
    lieu: { sorte: "piece", larg: 6400, mur: "mur|#DCD2C1", sol: "parquet", supports: SUP },
    elements: E,
    etapes: [
      { titre: "Repérer", gestes: [
        { g: "cadre", vers: [-210, 830, 150], large: 1500, az: -20, el: 13 },
        porte(48, T, 1.8),
        { g: "cadre", vers: [-100, 960, 100], large: 1500, az: -14, el: 9 },
        porte(0, T, 2.4, "Ferme doucement, regarde le jour tout autour."),
        { g: "cadre", vers: [390, 1200, 60], large: 300, az: -22, el: 6 },
        { g: "poser", quoi: "carte", de: [0, 0, 120], duree: 1.2 },
        { g: "changer", quoi: "carte", pos: [0, 200, 0], duree: 2, dit: "Glisse une carte tout autour, trace au crayon là où elle coince." },
        { g: "cadre", vers: [390, 1640, 60], large: 300, az: -22, el: 6 },
        { g: "changer", quoi: "carte", pos: [0, 500, 0], duree: 3.4 },
        { g: "attendre", duree: 1 },
        { g: "retirer", quoi: "carte", vers: [0, 0, 140], duree: 1 },
        { g: "cadre", vers: [380, 1810, 40], large: 340, az: -20, el: 4 },
        { g: "tracer", quoi: "p_crayon" },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", vers: [410, 1830, 50], large: 300, az: -24, el: 4 },
        { g: "poser", quoi: "craie", de: [30, -20, 120], duree: 1.2, dit: "Si c'est flou, frotte de la craie sur le cadre : elle marque la porte là où ça touche." },
        { g: "changer", quoi: "craie", pos: [0, -320, 0], duree: 2 },
        { g: "poser", quoi: "craie_cadre", duree: 0.5 },
        { g: "changer", quoi: "craie", pos: [0, 0, 0], duree: 2 },
        { g: "retirer", quoi: "craie", vers: [40, -30, 140], duree: 0.8 },
        { g: "montrer", quoi: MARQUE, ensemble: true, duree: 0.1 },
        porte(14, T, 1.6),
        { g: "attendre", duree: 2 }
      ] },
      { titre: "Vérifier les gonds", gestes: [
        { g: "cadre", vers: [-430, 262, 60], large: 250, az: -24, el: 12 },
        porte(0, T, 0.6),
        { g: "tourner", quoi: "cv00", avec: SERRE, prise: 4, angle: 150, duree: 1.8, dit: "Resserre toutes les vis de paumelles, côté cadre et côté porte." },
        { g: "tourner", quoi: "p_pv00", avec: SERRE, prise: 4, angle: 150, duree: 1.8 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", vers: [-436, 250, 60], large: 210, az: -28, el: 12 },
        { g: "devisser", quoi: "cv01", avec: SERRE, duree: 1.4, dit: "Une vis tourne dans le vide : mets-en une plus longue, avec un avant-trou." },
        { g: "percer", quoi: "avant_trou", prof: 40, duree: 1.3, lent: false },
        { g: "visser", quoi: "vis_longue", avec: SERRE, duree: 2.4, lent: false },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", vers: [-398, 256, 60], large: 210, az: -30, el: 12 },
        { g: "devisser", quoi: "p_pv01", avec: SERRE, duree: 1.4, lent: false },
        { g: "montrer", quoi: "trou_use" },
        { g: "attendre", duree: 0.2 },
        { g: "poser", quoi: "colle_main", de: [40, -30, 170], duree: 1.6, dit: "Trou trop usé : cheville en bois collée, puis revisse une fois la colle sèche." },
        { g: "attendre", duree: 1 },
        { g: "retirer", quoi: "colle_main", vers: [60, -40, 200], duree: 1.2 },
        { g: "poser", quoi: "cheville_bois", de: [0, 0, 90], duree: 1.8 },
        { g: "attendre", duree: 1.4 },
        { g: "visser", quoi: "vis_remise", avec: SERRE, duree: 2, lent: false },
        { g: "changer", quoi: "trou_use", alpha: 0, duree: 0.1 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", vers: [-60, 930, 100], large: 1450, az: -20, el: 9 },
        porte(40, T, 1.4),
        { g: "cadre", vers: [-50, 940, 100], large: 1450, az: -19, el: 9 },
        porte(0, T, 1.8, "Essaie. La porte ferme bien : c'est fini, arrête-toi là.")
      ] },
      { titre: "Remonter la porte d'une rondelle", gestes: [
        { g: "cadre", vers: [120, 160, 60], large: 640, az: -16, el: 12 },
        { g: "attendre", duree: 2.6, dit: "Elle ne frotte pas en bas : passe à l'étape suivante." },
        { g: "cadre", vers: [-150, 420, 300], large: 1000, az: -14, el: 14 },
        porte(75, T, 2.2),
        { g: "cadre", vers: [-190, 90, 720], large: 330, az: -34, el: 14 },
        { g: "poser", quoi: "cale_porte", de: [-240, 0, 0], duree: 2, dit: "Ouvre la porte, glisse une cale sous le bas pour la soulever." },
        { g: "changer", quoi: PORTE, depl: [0, 12, 0], duree: 1.4 },
        { g: "attendre", duree: 1 },
        { g: "cadre", vers: [-424, 290, 70], large: 230, az: -34, el: 16 },
        { g: "changer", quoi: PORTE, depl: [0, 78, 0], duree: 2.4, dit: "À deux, sors-la des gonds." },
        { g: "poser", quoi: "rondelle", de: [-90, -70, 48], jusqu: [0, 0, 48], duree: 1.6, dit: "Enfile une rondelle sur chaque axe, puis remets la porte." },
        { g: "changer", quoi: "rondelle", pos: [0, 0, 0], duree: 1.4 },
        { g: "attendre", duree: 0.6 },
        { g: "cadre", vers: [-422, 284, 70], large: 230, az: -34, el: 16 },
        { g: "changer", quoi: PORTE, pos: [0, 2, 0], duree: 2.2 },
        { g: "retirer", quoi: "cale_porte", vers: [-300, -60, 0], duree: 0.6 },
        { g: "attendre", duree: 0.8 },
        { g: "cadre", vers: [-60, 900, 100], large: 1450, az: -20, el: 9 },
        porte(0, T, 2.4, "Essaie. Elle ferme bien : c'est fini.")
      ] },
      { titre: "Dégonder et raboter", gestes: [
        { g: "cadre", vers: [-40, 860, 300], large: 1500, az: -22, el: 12 },
        porte(70, T, 1.6),
        { g: "changer", quoi: PORTE, pos: [0, 120, 160], duree: 1.8, dit: "À deux, soulève la porte et pose-la sur la tranche, calée, le chant à raboter vers le haut." },
        { g: "cadre", vers: [-30, 780, 400], large: 1500, az: -22, el: 14 },
        { g: "changer", quoi: PORTE, pos: [3200, 120, 300], duree: 1.8 },
        { g: "changer", quoi: PORTE, pos: [9000, 0, 0], duree: 0.05 },
        { g: "montrer", quoi: APPUI, ensemble: true, duree: 0.1 },
        { g: "poser", quoi: COUCHEE, ensemble: true, de: [160, -2600, 0], duree: 2.4 },
        { g: "attendre", duree: 1 },
        { g: "cadre", vers: [-740, 850, 630], large: 400, az: -30, el: 24 },
        { g: "suivre", avec: "rabot", quoi: "copeau", dit: "Lame très peu sortie. Rabote des coins vers le milieu." },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", vers: [680, 850, 630], large: 420, az: -24, el: 24 },
        { g: "suivre", avec: "rabot", quoi: "copeau2" },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", vers: [-800, 850, 630], large: 380, az: -30, el: 24 },
        { g: "suivre", avec: "rabot", quoi: "passe", dit: "Si le rabot broute, change de sens : tu vas contre le fil." },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", vers: [-80, 620, 620], large: 1500, az: -26, el: 18 },
        { g: "attendre", duree: 1.2 }
      ] },
      { titre: "Essayer", gestes: [
        { g: "cadre", vers: [-40, 900, 250], large: 1550, az: -20, el: 11 },
        { g: "changer", quoi: COUCHEE.concat(["copeau", "copeau2", "passe"]), pos: [0, -3400, 0], duree: 1.8 },
        { g: "changer", quoi: COUCHEE.concat(["copeau", "copeau2", "passe"]), pos: [0, -9000, 0], duree: 0.05 },
        { g: "changer", quoi: APPUI.concat(MARQUE, ["craie_cadre", "p_crayon"]), alpha: 0, duree: 0.1 },
        { g: "poser", quoi: ["nu_h", "nu_b"], ensemble: true, de: [9000, 0, 0], jusqu: [9000, 0, 0], duree: 0.05 },
        { g: "changer", quoi: PORTE, pos: [3200, 120, 300], penche: [0, -70, 0], duree: 0.05 },
        { g: "cadre", vers: [-40, 900, 250], large: 1550, az: -19, el: 11 },
        { g: "changer", quoi: PORTE, pos: [0, 120, 160], duree: 1.8, dit: "Remonte la porte." },
        { g: "cadre", vers: [-40, 910, 240], large: 1500, az: -19, el: 11 },
        { g: "changer", quoi: PORTE, pos: [0, 2, 0], duree: 1.6 },
        { g: "cadre", vers: [-30, 960, 150], large: 1450, az: -18, el: 9 },
        porte(0, 0, 2.2),
        { g: "cadre", vers: [390, 1820, 60], large: 300, az: -22, el: 5 },
        { g: "poser", quoi: "carte", de: [0, 660, 130], jusqu: [0, 860, 0], duree: 1.2, dit: "Vérifie le jeu : 2 à 3 mm réguliers." },
        { g: "changer", quoi: "carte", pos: [0, 560, 0], duree: 2.6 },
        { g: "cadre", vers: [390, 1500, 60], large: 300, az: -22, el: 5 },
        { g: "changer", quoi: "carte", pos: [0, 300, 0], duree: 2.6, dit: "Recommence par petites passes si besoin." },
        { g: "retirer", quoi: "carte", vers: [0, 0, 140], duree: 1 },
        { g: "attendre", duree: 1 }
      ] },
      { titre: "Protéger", gestes: [
        { g: "cadre", vers: [-60, 1000, 200], large: 1500, az: -14, el: 10 },
        porte(70, 0, 1.8),
        { g: "cadre", sur: "chant_o", vers: [21, 1760, 0], large: 400, az: -6, el: 6 },
        { g: "suivre", avec: "cale", quoi: "ponce", dit: "Ponce le chant et casse l'arête." },
        { g: "attendre", duree: 0.2 },
        { g: "montrer", quoi: "dessus_nu" },
        { g: "cadre", sur: "chant_o", vers: [21, 1780, 0], large: 380, az: -8, el: 6 },
        { g: "suivre", avec: "pinceau", quoi: "peint", dit: "Peins ou lasure tout le bois mis à nu, dessus et dessous compris." },
        { g: "cadre", sur: "dessus_o", vers: [160, 21, 0], large: 400, az: 4, el: 34 },
        { g: "suivre", avec: "pinceau", quoi: "dessus_peint" },
        { g: "attendre", duree: 0.2 },
        { g: "poser", quoi: "peint_b", duree: 0.6 },
        { g: "cadre", vers: [-100, 1000, 300], large: 1500, az: -16, el: 10 },
        { g: "attendre", duree: 2.4, dit: "Laisse sécher avant de refermer." }
      ] }
    ]
  });
})();
