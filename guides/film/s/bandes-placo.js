// Film du tutoriel « Faire les bandes à joint du placo » : une pièce de 3 m, deux joints debout, un joint de bout, un angle rentrant à droite et l'angle sortant d'un coffrage à gauche. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, etapes = [];
  var CARTON = "papier|#D6CCB6", CREUX = "papier|#CBC0A8", FRAIS = "enduit|#ECE7DB", SEC = "enduit|#FBFAF5", BANDE = "papier|#F3ECDC";
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function etape(titre, gestes) { etapes.push({ titre: titre, gestes: gestes }); }
  // cote : la face du coffrage qui regarde à droite (u : de l'avant vers le fond, 0 au mur) ; cv : debout, u vers le haut, v à droite, w vers le fond, depuis l'arête du coffrage.
  var SUP = { cote: { o: [-1100, 0, 0], u: [0, 1, 0], v: [0, 0, 1], vue: [40, 6] }, cv: { o: [-1100, -300, 0], u: [0, 0, 1], v: [1, 0, 0] } };
  function trait(n, sur, a, b, l, c) { E[n] = { f: "trait", sur: sur, pts: [a, b], l: l, couleur: c }; }
  function zone(n, sur, x, z, w, l, h, o) { E[n] = Object.assign({ f: "zone", sur: sur, en: [x, z, w], l: l, h: h, mat: FRAIS, mat2: SEC }, o || {}); return n; }

  // ------------------------------------------------------------ les plaques vissées : coffrage, creux des joints, vis
  E.coffre = { f: "boite", sur: "mur", en: [-1300, 1250, 0], l: 400, h: 2500, ep: 300, mat: CARTON };
  E.gauche = { f: "trait", sur: "mur_g", pts: [[-200, 1], [-200, 2]], l: 1, couleur: "#D6CCB6" };
  [["A", -300], ["B", 900]].forEach(function (j) {
    E["creux" + j[0]] = { f: "boite", sur: "mur", en: [j[1], 1250, 0], l: 104, h: 2500, ep: 0.15, mat: CREUX };
    trait("ligne" + j[0], "mur", [j[1], 2499, 0.3], [j[1], 1, 0.3], 3, "#7E7461"); E["ligne" + j[0]].fait = true;
  });
  trait("ligneC", "mur", [-248, 1500, 0.2], [848, 1500, 0.2], 3, "#7E7461"); E.ligneC.fait = true;
  E.vide = { f: "boite", sur: "mur", en: [900, 1330, 0.1], l: 9, h: 620, ep: 0.4, mat: "mat|#3E3A33" };   // un écart de plus de 5 mm
  E.biseau = { f: "boite", sur: "mur", en: [300, 1500, 0], l: 1096, h: 13, ep: 0.35, mat: "enduit|#F1EDE2", cache: true };
  [[120, 1506, 12], [250, 1494, -9], [390, 1507, 20]].forEach(function (b, i) { E["barbe" + i] = { f: "boite", sur: "mur", en: [b[0], b[1], 0.4], l: 26 - i * 5, h: 7, ep: 1.6, a: b[2], mat: "papier|#A99B80" }; });
  var VIS = [], TETES = [], TETES2 = [];
  [[-1300, 300], [-690, 0], [-313, 0], [-287, 0], [300, 0], [887, 0], [913, 0], [1200, 0]].forEach(function (c, i) {
    for (var z = 90, k = 0; z < 2480; z += 290, k++) {
      var n = "v" + i + "_" + k, w = i === 0 ? 300 : 0; VIS.push(n);
      E[n] = { f: "vis", sur: "mur", en: [c[0], z, w - 1.9], d: 4.5, long: 25, mat: "acier|#33322F" };
      if (n === "v4_4") { E[n].en[2] = 2.6; continue; }   // la tête qui dépasse
      if (i === 2 || i === 3 || i === 5 || i === 6) continue;
      if (n === "v4_3") continue;
      E["t" + n] = { f: "disque", sur: "mur", en: [c[0], z, w + 0.9], d: 36, ep: 0.3, mat: SEC }; TETES.push("t" + n);
      E["u" + n] = { f: "disque", sur: "mur", en: [c[0], z, w + 1.3], d: 52, ep: 0.3, mat: SEC }; TETES2.push("u" + n);
    }
  });
  zone("tete1", "mur", 300, 1250, 0.9, 46, 46, { rond: true }); zone("tete2", "mur", 300, 960, 0.9, 46, 46, { rond: true }); zone("tete3", "mur", 300, 1250, 1.6, 66, 66, { rond: true });

  // ------------------------------------------------------------ préparer l'enduit
  E.auge = { f: "objet", b: "seau", sur: "sol", en: [420, 300] };
  E.verre = { f: "objet", b: "recipient", k: 0, sur: "sol", en: [800, 160], pivot: [-60, 0, 130] };
  E.eau = { f: "jet", sur: "sol", en: [420, 300, 0], pts: [[508, 300, 432], [470, 300, 425], [435, 300, 330], [425, 300, 120]], d: 16 };
  E.fond = { f: "disque", sur: "sol", en: [420, 300, 90], d: 236, ep: 2, mat: "verre|#9CC7DA", cache: true };
  E.sac = { f: "objet", b: "sac_poudre", sur: "sol", en: [1150, 420], tourne: [0, 0, 90] };
  E.sac_v = { f: "objet", b: "sac_poudre", sur: "sol", en: [900, 300, 420], cache: true };
  E.poudre = { f: "jet", sur: "sol", en: [420, 300, 0], pts: [[590, 300, 500], [500, 300, 460], [440, 300, 340], [425, 300, 130]], d: 60, grain: 5, mat: "enduit|#EFEBE0" };
  E.ile = { f: "pate", sur: "sol", en: [420, 300, 92], d: 210, ep: 46, mat: "enduit|#EDE8DC" };
  E.pate = { f: "disque", sur: "sol", en: [420, 300, 150], d: 250, ep: 3, mat: "laque|#ECE7DB", cache: true };
  E.noix = { f: "tour", sur: "sol", en: [420, 300, 153], profil: [[0, 26], [22, 20], [48, 6], [62, 0]], mat: "enduit|#ECE7DB", cache: true };

  // ------------------------------------------------------------ les joints : garnir, bande, recouvrir, puis deux couches de plus en plus larges. h : le haut, filmé ; b : le bas, posé d'un coup.
  function joint(p, x, larg, w) { larg.forEach(function (l, i) { var c = i < 2 ? 1290 : 1690; zone(p + i + "h", "mur", x, (2490 + c) / 2, w[i], l, 2490 - c); zone(p + i + "b", "mur", x, (c + 25) / 2, w[i], l, c + 15); }); }
  joint("a", -300, [100, 128, 210, 310], [0.5, 1.2, 1.6, 2.0]); joint("b", 900, [100, 128, 210, 310], [0.5, 1.2, 1.6, 2.0]);
  E.bandeA = { f: "ruban", sur: "mur", pts: [[-300, 2492, 0.8], [-300, 8, 0.8]], l: 52, ep: 0.3, mat: BANDE }; E.bandeB = { f: "ruban", sur: "mur", pts: [[900, 2492, 0.8], [900, 8, 0.8]], l: 52, ep: 0.3, mat: BANDE };
  zone("c0", "mur", 300, 1500, 0.6, 1100, 100); E.bandeC = { f: "ruban", sur: "mur", pts: [[-272, 1500, 0.9], [872, 1500, 0.9]], l: 52, ep: 0.3, mat: BANDE }; zone("c1", "mur", 300, 1500, 1.3, 1100, 130);
  zone("c2", "mur", 300, 1500, 1.7, 1130, 300); zone("c3", "mur", 80, 1500, 2.1, 710, 520); zone("c3d", "mur", 440, 1500, 2.0, 880, 520);
  zone("reb", "mur", 900, 1330, 0.7, 34, 640, { plein: true });

  // ------------------------------------------------------------ les angles : rentrant à droite (mur et mur de droite), sortant sur le coffrage
  E.pliA = { f: "boite", sur: "sol", en: [-250, 133, 2], l: 520, h: 26, ep: 0.8, mat: BANDE, pivot: [0, -13, 0] }; E.pliB = { f: "boite", sur: "sol", en: [-250, 107, 2], l: 520, h: 26, ep: 0.8, mat: BANDE, pivot: [0, 13, 0] };
  zone("r0m", "mur", 1455, 1250, 0.5, 88, 2490); zone("r0d", "mur_d", -955, 1250, 0.5, 88, 2490);
  E.bandeM = { f: "ruban", sur: "mur", pts: [[1487, 2492, 0.8], [1487, 8, 0.8]], l: 26, ep: 0.3, mat: BANDE }; E.bandeD = { f: "ruban", sur: "mur_d", pts: [[-987, 2492, 0.8], [-987, 8, 0.8]], l: 26, ep: 0.3, mat: BANDE };
  zone("r1m", "mur", 1448, 1250, 1.2, 104, 2490); zone("r1d", "mur_d", -948, 1250, 1.2, 104, 2490); zone("r2m", "mur", 1420, 1250, 1.6, 160, 2490); zone("r2d", "mur_d", -920, 1250, 1.6, 160, 2490);
  zone("s0f", "mur", -1150, 1890, 300.5, 98, 1200); zone("s0fb", "mur", -1150, 660, 300.5, 98, 1310); zone("s0c", "cote", -250, 1250, 0.5, 98, 2490);
  E.corn = { f: "profile", sur: "cv", en: [1250, 0, 0], l: 2480, ep: 0.6, coupe: [[-28, -1.2], [1.2, -1.2], [1.2, 28]], mat: "metalpeint|#C9CED2" };
  zone("s1f", "mur", -1163, 1890, 301.8, 122, 1200); zone("s1fb", "mur", -1163, 660, 301.8, 122, 1310); zone("s1c", "cote", -238, 1250, 1.8, 122, 2490); zone("s2f", "mur", -1190, 1250, 302.2, 176, 2490); zone("s2c", "cote", -210, 1250, 2.2, 176, 2490);
  E.bav1 = { f: "boite", sur: "mur", en: [-228, 1700, 1.4], l: 15, h: 38, ep: 3, r: 1.4, a: 8, mat: SEC, cache: true }; E.bav2 = { f: "boite", sur: "mur", en: [-370, 1610, 1.4], l: 12, h: 30, ep: 3, r: 1.4, a: -12, mat: SEC, cache: true };

  // ------------------------------------------------------------ poncer, éclairer, sous-couche
  E.masque = { f: "objet", b: "masque", sur: "sol", tourne: [0, 0, 150], en: [-150, 250], cache: true }; E.torche = { f: "objet", b: "lampe", sur: "mur", en: [-590, 236, 4], tourne: [0, 0, 73], cache: true }; E.torche2 = { f: "objet", b: "lampe", sur: "mur", en: [-590, 236, 4], tourne: [0, 0, 73], cache: true };
  E.lueur = { f: "halo", sur: "mur", en: [-590, 420, 3.4], d: 1100, couleur: "#FFF3D2", cache: true }; E.lueur2 = { f: "halo", sur: "mur", en: [-590, 420, 3.4], d: 1100, couleur: "#FFF3D2", cache: true };
  E.aspi = { f: "objet", b: "aspirateur_main", sur: "sol", en: [850, 380], cache: true }; E.sc = { f: "objet", b: "pot_peinture", k: 0, sur: "sol", en: [1150, 330], cache: true, ech: 1.4 };
  var BLANC = "mur|#FFFFFF";
  zone("imp1", "mur", -745, 1250, 2.8, 700, 2492, { mat: BLANC, mat2: BLANC, plein: true }); zone("imp2", "mur", 550, 1250, 2.8, 1890, 2492, { mat: BLANC, mat2: BLANC, plein: true }); zone("imp3", "mur_d", 200, 1250, 2.8, 2400, 2492, { mat: BLANC, mat2: BLANC, plein: true });
  zone("imp4", "mur", -1300, 1250, 303, 400, 2492, { mat: BLANC, mat2: BLANC, plein: true }); zone("imp5", "cote", -150, 1250, 3, 300, 2492, { mat: BLANC, mat2: BLANC, plein: true });

  // ============================================================ 1
  etape("Contrôler et reboucher", [
    g("cadre", { sur: "mur", vers: [250, 1250], large: 2900, az: -18, el: 6 }),
    g("cadre", { sur: "mur", vers: [300, 1230], large: 520 }),
    g("suivre", { avec: "couteau", sur: "mur", pts: [[300, 1520, 1], [300, 1262, 3]], dit: "Passe le couteau sur chaque vis et corrige." }),
    g("tourner", { quoi: "v4_4", avec: "tournevis_cruciforme", angle: 90, prise: 1, duree: 1.6 }), g("changer", { quoi: "v4_4", pos: [0, 0, -4.5], duree: 0.4 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "mur", vers: [250, 1490], large: 560 }),
    g("couper", { sur: "mur", pts: [[80, 1504, 1], [440, 1504, 1]], duree: 2, dit: "Coupe les cloques et les barbes." }),
    g("changer", { quoi: ["barbe0", "barbe1", "barbe2"], depl: [0, -160, 40], alpha: 0, duree: 0.6 }),
    g("couper", { sur: "mur", pts: [[40, 1494, 1], [560, 1494, 1]], incl: 24, duree: 2.4, dit: "Biseaute les bords coupés sur toute la longueur." }),
    g("attendre", { duree: 0.2 }), g("poser", { quoi: "biseau", duree: 0.6 }),
    g("cadre", { sur: "mur", vers: [900, 1330], large: 760 }),
    g("etaler", { quoi: "reb", sens: "v", passes: 1, dit: "Rebouche les écarts de plus de 5 mm et laisse durcir." }),
    g("attendre", { duree: 0.2 }), g("changer", { quoi: "reb", ton: 1, duree: 1.4 }),
    g("cadre", { sur: "mur", vers: [-300, 1500], large: 900 }),
    g("suivre", { avec: "brosse_plate", sur: "mur", pts: [[-300, 1880, 0.6], [-300, 1140, 0.6]], dit: "Dépoussière les joints." })
  ]);

  // ============================================================ 2
  etape("Préparer l'enduit", [
    g("cadre", { sur: "sol", vers: [560, 300, 230], large: 1100, az: -20, el: 24 }),
    g("changer", { quoi: "verre", pos: [-242, 140, 300], duree: 1.4, dit: "Verse l'eau dans un seau propre." }), g("changer", { quoi: "verre", penche: [0, -105, 0], duree: 0.9 }),
    g("couler", { quoi: "eau", duree: 2.4 }), g("montrer", { quoi: "fond", de: [0, 0, 0], duree: 0.05 }),
    g("changer", { quoi: "verre", penche: [0, 0, 0], duree: 0.6 }), g("changer", { quoi: "verre", pos: [0, 0, 0], duree: 1 }),
    g("changer", { quoi: "sac", alpha: 0, duree: 0.3 }), g("poser", { quoi: "sac_v", de: [250, 120, -300], duree: 1 }),
    g("couler", { quoi: "poudre", nappe: "ile", duree: 4, dit: "Ajoute la poudre en pluie, au dosage du sac." }), g("retirer", { quoi: "sac_v", vers: [300, 100, 0], duree: 0.8 }),
    g("cadre", { sur: "sol", vers: [420, 300, 260], large: 800, az: -20, el: 38 }),
    g("attendre", { duree: 2, dit: "Laisse reposer 2 à 3 minutes, puis mélange." }),
    g("tenir", { avec: "malaxeur", sur: "sol", en: [420, 300, 110], duree: 3 }),
    g("montrer", { quoi: "pate", de: [0, 0, 0], duree: 0.05 }), g("changer", { quoi: ["ile", "fond"], alpha: 0, duree: 0.05 }),
    g("attendre", { duree: 1.6, dit: "Attends 5 minutes et redonne un tour." }),
    g("tenir", { avec: "malaxeur", sur: "sol", en: [440, 300, 120], duree: 2 }), g("attendre", { duree: 0.2 }),
    g("montrer", { quoi: "noix", de: [0, 0, 0], duree: 0.3 }),
    g("tenir", { avec: "couteau", sur: "sol", en: [410, 290, 178], incl: 62, duree: 2.6, dit: "Ne rajoute jamais d'eau à une pâte qui commence à durcir." })
  ]);

  // ============================================================ 3
  etape("Poser les bandes", [
    g("cadre", { sur: "mur", vers: [-280, 1880], large: 1250 }),
    g("etaler", { quoi: "a0h", sens: "v", passes: 1, dit: "Garnis le creux sur toute la hauteur." }), g("attendre", { duree: 0.2 }), g("poser", { quoi: "a0b", duree: 0.2 }),
    g("poser", { quoi: "bandeA", duree: 2.6, dit: "Centre la bande sur le joint et plaque-la du haut vers le bas." }),
    g("cadre", { sur: "mur", vers: [-280, 1950], large: 850 }),
    g("suivre", { avec: "couteau", sur: "mur", pts: [[-300, 2300, 1.2], [-300, 1560, 1.2]], lent: true, dit: "Serre au couteau, sans chasser tout l'enduit." }),
    g("cadre", { sur: "mur", vers: [-280, 1880], large: 1250 }),
    g("etaler", { quoi: "a1h", sens: "v", passes: 1, dit: "Recouvre aussitôt avec l'enduit qui déborde." }), g("attendre", { duree: 0.2 }), g("poser", { quoi: "a1b", duree: 0.2 }),
    g("cadre", { sur: "mur", vers: [-60, 1490], large: 760 }),
    g("poser", { quoi: "c0", duree: 0.8 }), g("poser", { quoi: "bandeC", duree: 2, dit: "Arrête une bande contre l'autre, sans les superposer." }), g("attendre", { duree: 0.8 }), g("poser", { quoi: "c1", duree: 1 }),
    g("cadre", { sur: "mur", vers: [300, 1130], large: 620 }),
    g("etaler", { quoi: "tete1", sens: "v", passes: 1, dit: "Couvre les têtes de vis d'une fine touche." }), g("etaler", { quoi: "tete2", sens: "v", passes: 1 }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "mur", vers: [250, 1250], large: 2900, az: -18, el: 6 }),
    g("poser", { quoi: ["b0h", "b0b", "bandeB"], ensemble: true, duree: 0.8 }), g("poser", { quoi: ["b1h", "b1b"], ensemble: true, duree: 0.8 }), g("montrer", { quoi: TETES, ensemble: true, de: [0, 0, 0], duree: 0.4 })
  ]);

  // ============================================================ 4
  etape("Faire les angles", [
    g("cadre", { sur: "sol", vers: [-250, 120, 20], large: 640, az: -24, el: 34 }),
    g("poser", { quoi: ["pliA", "pliB"], ensemble: true, de: [0, -80, 160], duree: 0.8 }),
    g("changer", { quoi: ["pliA"], penche: [58, 0, 0], duree: 1.4, dit: "Plie la bande papier et marque bien le pli." }),
    g("suivre", { avec: "couteau", sur: "sol", pts: [[-470, 118, 4], [-50, 118, 4]], duree: 1.6 }), g("attendre", { duree: 0.2 }), g("changer", { quoi: ["pliA", "pliB"], depl: [0, 100, 300], alpha: 0, duree: 0.6 }),
    g("cadre", { sur: "mur", vers: [1440, 1650], large: 950, az: -26, el: 6 }),
    g("poser", { quoi: ["r0m", "r0d"], ensemble: true, duree: 1.2, dit: "Garnis les deux faces de l'angle rentrant et pose la bande." }), g("poser", { quoi: ["bandeM", "bandeD"], ensemble: true, duree: 2 }),
    g("suivre", { avec: "couteau", sur: "mur", pts: [[1448, 1980, 1.2], [1448, 1330, 1.2]], lent: true, dit: "Serre un côté, puis l'autre." }),
    g("suivre", { avec: "couteau", sur: "mur_d", pts: [[-948, 1980, 1.2], [-948, 1330, 1.2]], lent: true }), g("attendre", { duree: 0.2 }), g("poser", { quoi: ["r1m", "r1d"], ensemble: true, duree: 0.8 }),
    g("cadre", { sur: "mur", vers: [-1080, 1700, 300], large: 1300, az: 38, el: 6 }),
    g("etaler", { quoi: "s0f", sens: "v", passes: 1, dit: "Angle sortant : pose la bande armée ou la cornière dans l'enduit." }), g("attendre", { duree: 0.2 }), g("poser", { quoi: ["s0fb", "s0c"], ensemble: true, duree: 0.6 }),
    g("poser", { quoi: "corn", de: [0, 160, -160], duree: 1.4 }),
    g("tenir", { avec: "niveau", sur: "mur", en: [-1122, 1700, 302.4], angle: 97, duree: 2.2, dit: "Contrôle au niveau et corrige tout de suite." }), g("attendre", { duree: 0.2 }),
    g("etaler", { quoi: "s1f", sens: "v", passes: 1 }), g("attendre", { duree: 0.2 }), g("poser", { quoi: ["s1fb", "s1c"], ensemble: true, duree: 0.8 })
  ]);

  // ============================================================ 5
  var FRAICHES = ["a0h", "a0b", "a1h", "a1b", "b0h", "b0b", "b1h", "b1b", "c0", "c1", "r0m", "r0d", "r1m", "r1d", "s0f", "s0fb", "s0c", "s1f", "s1fb", "s1c", "tete1", "tete2"];
  etape("Laisser prendre", [
    g("cadre", { sur: "mur", vers: [150, 1250], large: 3000, az: -16, el: 6 }),
    g("attendre", { duree: 3, dit: "Attends 24 heures après la pose des bandes." }),
    g("changer", { quoi: FRAICHES, ton: 1, duree: 4, dit: "Aère sans courant d'air." }),
    g("montrer", { quoi: ["bav1", "bav2"], ensemble: true, de: [0, 0, 0], duree: 0.05 }),
    g("cadre", { sur: "mur", vers: [-290, 1660], large: 480 }),
    g("gratter", { avec: "couteau", quoi: "bav1", efface: "bav1", passes: 1, sens: "v", dit: "Gratte les bavures au couteau, sans poncer la bande." }), g("gratter", { avec: "couteau", quoi: "bav2", efface: "bav2", passes: 1, sens: "v" })
  ]);

  // ============================================================ 6
  etape("Couvrir, puis finir large", [
    g("cadre", { sur: "mur", vers: [-280, 2050], large: 980 }),
    g("etaler", { quoi: "a2h", sens: "v", passes: 1, dit: "Couvre chaque bande en débordant de 3 à 5 cm." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "mur", vers: [150, 1250], large: 3000, az: -16, el: 6 }),
    g("poser", { quoi: ["a2b", "b2h", "b2b", "c2"], ensemble: true, duree: 1 }),
    g("changer", { quoi: ["a2h", "a2b", "b2h", "b2b", "c2"], ton: 1, duree: 2.4, dit: "Attends environ 8 heures, gratte les crêtes." }),
    g("cadre", { sur: "mur", vers: [-280, 2050], large: 980 }),
    g("suivre", { avec: "couteau", sur: "mur", pts: [[-220, 2330, 1.8], [-220, 1950, 1.8]] }),
    g("etaler", { quoi: "a3h", sens: "v", passes: 2, dit: "Repasse une couche fine, plus large." }), g("attendre", { duree: 0.2 }), g("poser", { quoi: "a3b", duree: 0.2 }),
    g("cadre", { sur: "mur", vers: [300, 1240], large: 560 }), g("etaler", { quoi: "tete3", sens: "v", passes: 1, dit: "Donne une deuxième touche aux têtes de vis." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "mur", vers: [120, 1470], large: 1300 }),
    g("etaler", { quoi: "c3", sens: "u", passes: 1, dit: "Va jusqu'à 40 à 60 cm sur les joints de bout." }), g("attendre", { duree: 0.2 }),
    g("poser", { quoi: ["c3d", "b3h", "b3b", "r2m", "r2d", "s2f", "s2c"], ensemble: true, duree: 1 }), g("montrer", { quoi: TETES2, ensemble: true, de: [0, 0, 0], duree: 0.4 }),
    g("changer", { quoi: ["a3h", "a3b", "b3h", "b3b", "c3", "c3d", "r2m", "r2d", "s2f", "s2c", "tete3"], ton: 1, duree: 1.6 }),
    g("cadre", { sur: "mur", vers: [-60, 1100], large: 2300, el: 4 }),
    g("tenir", { avec: "regle", sur: "mur", en: [-60, 1000, 2.4], angle: -28.7, duree: 2.4, dit: "Une règle posée en travers du joint ne balance pas." })
  ]);

  // ============================================================ 7
  etape("Poncer et bloquer", [
    g("cadre", { sur: "sol", vers: [-150, 250, 60], large: 620, el: 26 }),
    g("poser", { quoi: "masque", de: [0, -100, 160], duree: 1, dit: "Mets le masque et pose la lampe au ras du mur." }), g("attendre", { duree: 1 }), g("changer", { quoi: "masque", depl: [0, -100, 300], alpha: 0, duree: 0.6 }),
    g("cadre", { sur: "mur", vers: [-380, 640], large: 1250, el: 10 }),
    g("poser", { quoi: "torche", de: [0, 0, 260], duree: 1 }), g("montrer", { quoi: "lueur", de: [0, 0, 0], duree: 0.4 }),
    g("suivre", { avec: "cale", sur: "mur", pts: [[-430, 1120, 2.4], [-430, 330, 2.4]], dit: "Ponce au grain 120 les arêtes, puis au 180." }),
    g("suivre", { avec: "cale", sur: "mur", pts: [[-170, 1120, 2.4], [-170, 330, 2.4]] }),
    g("suivre", { avec: "cale", sur: "mur", pts: [[-300, 1120, 2.4], [-300, 330, 2.4]], dit: "Arrête dès que c'est lisse, sans toucher la bande." }), g("attendre", { duree: 0.2 }),
    g("changer", { quoi: ["torche", "lueur"], alpha: 0, duree: 0.5 }),
    g("cadre", { sur: "mur", vers: [150, 900], large: 2400 }),
    g("poser", { quoi: "aspi", de: [0, -300, 0], duree: 1 }), g("changer", { quoi: "aspi", depl: [-900, 0, 0], duree: 2.6, dit: "Aspire le mur." }), g("retirer", { quoi: "aspi", vers: [-300, -400, 0], duree: 0.6 }),
    g("poser", { quoi: "sc", de: [0, -200, 200], duree: 0.8 }),
    g("cadre", { sur: "mur", vers: [-500, 1250], large: 2600 }),
    g("peindre", { quoi: "imp1", sens: "v", passes: 3, dit: "Passe la sous-couche partout et contrôle encore à la lampe." }), g("attendre", { duree: 0.2 }),
    g("cadre", { sur: "mur", vers: [150, 1250], large: 3000, az: -16, el: 6 }),
    g("poser", { quoi: ["imp2", "imp3", "imp4", "imp5"], ensemble: true, duree: 1.4 }), g("poser", { quoi: "torche2", de: [0, 0, 260], duree: 0.8 }), g("montrer", { quoi: "lueur2", de: [0, 0, 0], duree: 0.4 }), g("attendre", { duree: 2 })
  ]);

  Film.definir("bandes-placo", {
    titre: "Faire les bandes à joint du placo",
    lieu: { sorte: "piece", sur: "mur", larg: 3000, prof: 3600, h: 2500, plafond: true, sans_plinthe: true, mur: CARTON, plafond_mat: "mat|#F0ECE3", sol: "enduit|#B4AFA6", supports: SUP },
    elements: E,
    etapes: etapes
  });
})();
