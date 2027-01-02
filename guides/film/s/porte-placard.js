// Film du tutoriel « Régler les charnières d'une porte de meuble » : un placard bas à deux portes, celle de droite est déréglée. Le scénario est fabriqué par un petit programme.
(function () {
  var E = {}, CORPS = "laque|#EFEDE6", PORTE = "laque|#8FAFA8", INOX = "inox|#C9CDD1", VIS = "acier|#AEB3B7";
  // dos : le dos de la porte de droite, fermée (u depuis ses charnières, v la hauteur, w vers le fond du placard).
  // joue : la joue de droite, vue de l'intérieur (u depuis le mur, v la hauteur, w vers l'intérieur).
  var SUP = {
    dos: { o: [418, -382, 0], u: [-1, 0, 0], v: [0, 0, 1], vue: [-40, 10], min: [-60, -20], max: [900, 1000] },
    joue: { o: [402, 0, 0], u: [0, -1, 0], v: [0, 0, 1], vue: [-52, 12], min: [-20, -20], max: [900, 1000] }
  };
  // ------------------------------------------------------------ la pièce, le placard, la porte de gauche
  E.plinthe = { f: "boite", sur: "mur", en: [0, 40, 0], l: 3580, h: 80, ep: 12, mat: CORPS };
  E.socle = { f: "boite", sur: "mur", en: [0, 10, 14], l: 800, h: 20, ep: 330, mat: "mat|#4A4844" };
  E.fond = { f: "boite", sur: "mur", en: [0, 450, 14], l: 810, h: 860, ep: 6, mat: CORPS };
  E.joue_g = { f: "boite", sur: "mur", en: [-411, 451, 14], l: 18, h: 862, ep: 366, mat: CORPS };
  E.joue_d = { f: "boite", sur: "mur", en: [411, 451, 14], l: 18, h: 862, ep: 366, mat: CORPS };
  E.bas = { f: "boite", sur: "mur", en: [0, 29, 14], l: 804, h: 18, ep: 365, mat: CORPS };
  E.tablette = { f: "boite", sur: "mur", en: [0, 440, 20], l: 803, h: 18, ep: 330, mat: CORPS };
  E.dessus = { f: "boite", sur: "mur", en: [0, 891, 14], l: 840, h: 18, ep: 366, mat: "chenefil|#B98A58" };
  function facade(pre, sur, c, v, w0, s) {   // une porte à cadre : le panneau, puis ses montants et ses traverses
    function b(n, u, dv, l, h, w, ep) { E[pre + n] = { f: "boite", sur: sur, en: [u, v + dv, s > 0 ? w0 + w : w0 - w - ep], l: l, h: h, ep: ep, mat: PORTE }; }
    b("ame", c, 0, 416, 862, 0, 14); b("mg", c - 173, 0, 70, 862, 14, 5); b("md", c + 173, 0, 70, 862, 14, 5);
    b("tb", c, -396, 276, 70, 14, 5); b("th", c, 396, 276, 70, 14, 5);
  }
  facade("g_", "mur", -210, 463, 382, 1);
  E.g_bouton = { f: "tour", sur: "mur", en: [-38, 640, 401], profil: [[9, 0], [6, 5], [6, 11], [13, 16], [16, 21], [14, 25], [8, 27], [0, 27.5]], mat: INOX };
  // ------------------------------------------------------------ la porte de droite, trop basse au départ, et ses charnières
  facade("d_", "dos", 208, 457, 0, -1);
  E.d_bouton = { f: "tour", sur: "dos", en: [380, 634, -19], profil: [[0, -27.5], [8, -27], [14, -25], [16, -21], [13, -16], [6, -11], [6, -5], [9, 0]], mat: INOX };
  var DROITE = ["d_ame", "d_mg", "d_md", "d_tb", "d_th", "d_bouton"], BRAS = [], FIXE = [];
  [["b", 150], ["h", 750]].forEach(function (c) {
    var n = c[0], v = c[1];
    // sur la porte : la platine nickelée et son boîtier rond, deux vis
    E["bo_" + n] = { f: "boite", sur: "dos", en: [24, v, 0], l: 20, h: 70, ep: 1.4, r: 6, mat: INOX };
    E["cu_" + n] = { f: "tour", sur: "dos", en: [24, v, 0], profil: [[19.5, 0], [19.5, 2], [17, 2], [15, 0.9], [0, 0.6]], mat: INOX };
    E["cv1_" + n] = { f: "vis", sur: "dos", en: [24, v + 28, 1.4], d: 6, long: 12, mat: VIS };
    E["cv2_" + n] = { f: "vis", sur: "dos", en: [24, v - 28, 1.4], d: 6, long: 12, mat: VIS };
    DROITE.push("bo_" + n, "cu_" + n, "cv1_" + n, "cv2_" + n);
    // le bras, qui part vers la porte, et sa biellette
    E["bras_" + n] = { f: "boite", sur: "dos", en: [28, v, 7], l: 16, h: 16, ep: 66, r: 2, mat: INOX };
    BRAS.push("bras_" + n);
    [-5, 0, 5].forEach(function (d, i) {
      E["bi" + i + "_" + n] = { f: "tube", sur: "dos", en: [27, v + d, 0], pts: [[27, v + d, 12], [26, v + d, -3], [14, v + d, -11], [4.5, v + d, -15]], d: 5.4, mat: INOX };
      BRAS.push("bi" + i + "_" + n);
    });
    // sur la joue : la platine et ses deux vis (repère 3), les deux vis du bras (repères 1 et 2)
    E["pl_" + n] = { f: "boite", sur: "joue", en: [334, v, 0], l: 20, h: 70, ep: 3, r: 7, mat: INOX };
    E["v3a_" + n] = { f: "vis", sur: "joue", en: [334, v + 25, 3], d: 8, long: 14, mat: VIS };
    E["v3b_" + n] = { f: "vis", sur: "joue", en: [334, v - 25, 3], d: 8, long: 14, mat: VIS };
    E["v1_" + n] = { f: "vis", sur: "joue", en: [364, v, 20], d: 8, long: 12, mat: VIS };
    E["v2_" + n] = { f: "vis", sur: "joue", en: [322, v, 20], d: 8, long: 12, mat: VIS };
    FIXE.push("pl_" + n, "v1_" + n, "v2_" + n);
    [-4, -3, -2, 2, 3, 4].forEach(function (k, i) { E["t" + i + "_" + n] = { f: "trou", sur: "joue", en: [334, v + 32 * k, 0], d: 5 }; });
  });
  // Tout ce qui tourne avec la porte pivote autour du même axe : son bord, à la hauteur de la charnière du bas.
  DROITE.forEach(function (n) { var e = E[n]; e.pivot = [-e.en[0], 150 - e.en[1], -e.en[2]]; });
  // ------------------------------------------------------------ le matériel, sur le placard, et la cale
  E.colle = { f: "objet", b: "colle_bois", sur: "sol", en: [-330, 800, 900] };
  E.tourillons = { f: "objet", b: "tourillons", k: 0, sur: "sol", en: [-210, 730, 900] };
  E.vis_a = { f: "objet", b: "vis_bois", k: 3, sur: "sol", en: [-100, 730, 900] };
  E.vis_b = { f: "objet", b: "vis_bois", k: 3, sur: "sol", en: [-60, 760, 900], tourne: [0, 0, 24] };
  E.cale_ici = { f: "objet", b: "cales_bois", k: 1, sur: "sol", en: [110, 760, 900] };
  E.cale = { f: "objet", b: "cales_bois", k: 1, tourne: [0, 0, 180], sur: "sol", en: [449, 300, 0] };
  // quatre cartes de fidélité empilées : 3 mm, le jour à garder entre deux portes
  ["#2F6F8F", "#D9A441", "#8C3B3B", "#4E7A4E"].forEach(function (c, i) { E["carte" + i] = { f: "boite", sur: "mur", en: [-1.1 + i * 0.76, 760, 372], l: 0.72, h: 54, ep: 86, mat: "plastique|" + c }; });
  var CARTES = ["carte0", "carte1", "carte2", "carte3"];

  function porte(p, tilt, duree, dit) { var g = { g: "changer", quoi: DROITE, penche: [0, p, tilt], duree: duree }; if (dit) g.dit = dit; return g; }
  function vue(vers, large, az, el) { return { g: "cadre", vers: vers, large: large, az: az, el: el }; }
  function vis(quoi, angle, dit, duree) { var g = { g: "tourner", quoi: quoi, avec: "tournevis_cruciforme", prise: 3, angle: angle, duree: duree || 2 }; if (dit) g.dit = dit; return g; }
  function pause(d, dit) { var g = { g: "attendre", duree: d }; if (dit) g.dit = dit; return g; }
  var OUVERTE = [170, 640, 420], PRES = [396, 748, 372];
  Film.definir("porte-placard", {
    titre: "Régler les charnières d'une porte de meuble",
    lieu: { sorte: "piece", mur: "mur|#DDD6C8", sol: "parquet", supports: SUP },
    elements: E,
    etapes: [
      { titre: "Repérer le défaut", gestes: [
        vue([20, 600, 380], 900, -24, 16),
        { g: "changer", quoi: DROITE, pos: [0, -5, -6], penche: [0, 74, 1.1], duree: 2.4 },
        { g: "changer", quoi: BRAS, pos: [0, -5, -6], duree: 0.1 },
        { g: "changer", quoi: FIXE, pos: [0, -5, 0], duree: 0.1 },
        vue([20, 570, 380], 780, -20, 13),
        porte(0, 1.1, 2.6, "Ferme les portes, recule et regarde les jours."), pause(1.6),
        vue([10, 560, 400], 560, -8, 6), pause(5.5, "Plus large en haut qu'en bas : la porte penche."),
        vue([90, 866, 400], 300, -6, 4), pause(6, "Plus basse que sa voisine : c'est la hauteur."),
        vue([20, 880, 390], 230, -14, 56), pause(6, "Trop rentrée, ou trop en avant : c'est la profondeur.")
      ] },
      { titre: "Resserrer et mettre d'aplomb", gestes: [
        vue(OUVERTE, 620, -40, 12), porte(96, 1.1, 2.2),
        vue([394, 748, 362], 150, -54, 14),
        vis("v3a_h", 90, "Resserre les deux vis de chaque embase. Arrête dès que ça résiste.", 2.4), vis("v3b_h", 90), pause(0.2),
        vue([180, 880, 300], 620, -24, 30), porte(0, 1.1, 2.2),
        { g: "tenir", avec: "niveau", sur: "sol", en: [190, 870, 900.5], angle: 7, duree: 2.6, dit: "Pose le niveau sur le dessus : si le meuble penche, cale-le d'abord." }, pause(1)
      ] },
      { titre: "Haut et bas", gestes: [
        vue([250, 420, 420], 720, -40, 14), porte(94, 1.1, 2),
        vue([390, 70, 660], 240, -44, 14),
        { g: "poser", quoi: "cale", de: [-240, 0, 0], duree: 2.4, dit: "Glisse une cale sous la porte pour la soutenir." }, pause(0.6),
        vue([394, 748, 362], 150, -54, 14),
        vis("v3a_h", -360, "Desserre d'un tour les deux vis de l'embase, sans les retirer."), vis("v3b_h", -360), pause(0.2),
        vue([396, 750, 366], 160, -54, 14),
        { g: "changer", quoi: DROITE.concat(BRAS, FIXE), depl: [0, 11, 0], duree: 2.6, dit: "Monte la porte jusqu'à la ligne de ses voisines, puis resserre." },
        { g: "changer", quoi: "cale", depl: [55, 0, 0], duree: 0.1 },
        vis("v3a_h", 360), pause(0.2),
        vue([250, 420, 420], 720, -40, 14),
        { g: "retirer", quoi: "cale", vers: [-300, -60, 0], duree: 1.2 },
        vue([20, 560, 380], 800, -20, 13), porte(0, 1.1, 2.6), pause(1.6)
      ] },
      { titre: "Avant et arrière", gestes: [
        vue([20, 880, 390], 230, -14, 56), pause(2),
        vue(OUVERTE, 620, -40, 12), porte(96, 1.1, 2),
        vue([392, 748, 356], 140, -54, 14),
        vis("v2_h", -180, "Desserre la vis du fond d'un demi-tour.", 2.4), pause(0.2),
        vue([398, 748, 366], 140, -54, 14),
        { g: "changer", quoi: DROITE.concat(BRAS), depl: [0, 0, 6], duree: 2.6, dit: "Avance ou recule la porte à la main, puis resserre." },
        vis("v2_h", 180), pause(0.2),
        vue([60, 800, 390], 420, -20, 40), porte(0, 1.1, 2.4), pause(1.6)
      ] },
      { titre: "Redresser la porte", gestes: [
        vue([60, 640, 400], 560, -20, 8), pause(1.4),
        vue(OUVERTE, 620, -40, 12), porte(96, 1.1, 2.2),
        vue(PRES, 150, -54, 14),
        vis("v1_h", 90, "Sur la charnière du haut, tourne la vis de côté d'un quart de tour.", 2.4), pause(0.2),
        vue([60, 640, 400], 560, -20, 8), porte(0, 0.5, 2.6, "Referme, recule et regarde. Mauvais côté : tourne dans l'autre sens."), pause(1.4),
        porte(96, 0.5, 2),
        vue([396, 148, 372], 150, -54, 14),
        vis("v1_b", -90, "La vis du haut arrive au bout : finis avec celle du bas, dans l'autre sens.", 2.4), pause(0.2),
        vue([40, 620, 400], 560, -14, 8), porte(0, 0, 2.6, "Le jour a la même largeur de haut en bas."), pause(1.6)
      ] },
      { titre: "Aligner avec les voisines", gestes: [
        vue([10, 790, 400], 300, -24, 14), pause(1, "Garde la porte la mieux placée comme modèle."),
        { g: "poser", quoi: CARTES, de: [0, 0, 190], ensemble: true, duree: 2.4, dit: "Entre deux portes, vise 3 mm : l'épaisseur de quatre cartes de fidélité." }, pause(2.4),
        { g: "changer", quoi: CARTES, depl: [0, 0, 170], alpha: 0, duree: 1.4 },
        vue([20, 580, 380], 820, -22, 13),
        porte(80, 0, 2, "Ouvre et ferme chaque porte, puis regarde une dernière fois."), porte(0, 0, 2), pause(2.4)
      ] }
    ]
  });
})();
