// Film du tutoriel « Peindre une porte intérieure » : une porte à panneaux, calée ouverte. Le scénario est fabriqué par un petit programme.
(function () {
  var E = {};
  var VIEUX = "laque|#D3B88A", MAT = "mat|#BCA37C", C1 = "laque|#A3B792", C2 = "laque|#86A079", BLANC = "laque|#EFEDE6", RUBAN = "papier|#E9D8A0";
  // La porte ouverte à 35° : son repère part du pied de la paumelle (u vers la serrure, v la hauteur, w vers soi).
  // Le chant côté serrure a son propre repère (u de la face vers le dos de la porte).
  var SUP = {
    porte: { o: [-415, 0, 0], u: [0.819, -0.574, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-35, 8] },
    chant: { o: [264.8, -476.4, 0], u: [0.574, 0.819, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [24, 8] }
  };
  // Les pièces de la face : [u, v, largeur, hauteur, w de leur surface]. Les panneaux sont en retrait de 5 mm.
  var PIECES = { ph: [415, 1479, 610, 898, -5], pb: [415, 539, 610, 662, -5], th: [415, 1983, 610, 110, 0], tm: [415, 950, 610, 160, 0], tb: [415, 108, 610, 200, 0], mg: [55, 1023, 110, 2030, 0], md: [775, 1023, 110, 2030, 0] };
  var CADRE = ["th", "tm", "tb", "mg", "md"];

  // ------------------------------------------------------------ le mur, l'huisserie, la porte
  E.baie = { f: "boite", sur: "mur", en: [0, 1020, 0], l: 830, h: 2040, ep: 2, mat: "mat|#57524A" };
  E.jambage_g = { f: "boite", sur: "mur", en: [-455, 1040, 0], l: 80, h: 2080, ep: 16, mat: BLANC };
  E.jambage_d = { f: "boite", sur: "mur", en: [455, 1040, 0], l: 80, h: 2080, ep: 16, mat: BLANC };
  E.linteau = { f: "boite", sur: "mur", en: [0, 2080, 0], l: 990, h: 80, ep: 16, mat: BLANC };
  E.plinthe_g = { f: "boite", sur: "mur", en: [-1547, 40, 0], l: 2105, h: 80, ep: 12, mat: BLANC };
  E.plinthe_d = { f: "boite", sur: "mur", en: [1547, 40, 0], l: 2105, h: 80, ep: 12, mat: BLANC };
  E.ame = { f: "boite", en: [415, 1023, -40], l: 830, h: 2030, ep: 35, mat: "laque|#C9AE80" };
  CADRE.forEach(function (n) { var p = PIECES[n]; E[n] = { f: "boite", en: [p[0], p[1], -10], l: p[2], h: p[3], ep: 10, mat: VIEUX }; });
  // Les paumelles et leur ruban, la béquille sur sa plaque et ses deux vis
  [300, 1020, 1740].forEach(function (v, i) {
    E["paumelle" + (i + 1)] = { f: "boite", en: [2, v, 0], l: 18, h: 96, ep: 17, r: 7, mat: "acier|#A9ACAF" };
    E["masque" + (i + 1)] = { f: "boite", en: [2, v, 0], l: 23, h: 106, ep: 19, r: 7, mat: RUBAN };
  });
  E.poignee = { f: "objet", b: "poignees", k: 0, en: [702, 980, 0], tourne: [-90, 0, 0] };
  E.vis_h = { f: "vis", en: [770, 1098, 3], d: 6, long: 22 };
  E.vis_b = { f: "vis", en: [770, 862, 3], d: 6, long: 22 };
  // Le gras des mains autour de la poignée, un éclat sur le montant
  E.gras = { f: "zone", rond: true, fait: true, en: [772, 985, 0], l: 86, h: 400, ep: 0.2, mat: "mat|#A98E62" };
  E.propre = { f: "zone", rond: true, en: [772, 985, 0], l: 86, h: 400, ep: 0.25, mat: VIEUX };
  E.eclat = { f: "trou", en: [775, 1380, 0], d: 14, eclat: 13, mat_eclat: "resineux|#C2A074" };
  // Égrené, première couche, seconde couche : une surface par pièce de la porte. Le panneau, couvert à l'outil, a des bords
  // fondus (son pourtour passe sous la moulure) ; la traverse et le montant peints à l'image (p1) aussi, puis la pièce entière prend sa teinte.
  function couche(pre, ep, mat) { Object.keys(PIECES).forEach(function (n) { var p = PIECES[n]; E[pre + n] = { f: "zone", net: n !== "ph", en: [p[0], p[1], p[4]], l: p[2], h: p[3], ep: ep, mat: mat }; }); }
  couche("mat_", 0.3, MAT);
  E.rebouchage = { f: "zone", rond: true, en: [775, 1380, 0], l: 66, h: 74, ep: 0.9, plein: true, mat: "enduit|#FFFFFF" };
  E.sc_rebouchage = { f: "zone", rond: true, en: [775, 1380, 0], l: 80, h: 140, ep: 1.1, mat: "laque|#FFFFFF" };
  E.p1_th = { f: "zone", en: [415, 1983, 0], l: 610, h: 84, ep: 1.2, mat: C1 };
  E.p1_mg = { f: "zone", en: [55, 1023, 0], l: 82, h: 2000, ep: 1.2, mat: C1 };
  couche("c1_", 1.3, C1);
  couche("c2_", 1.6, C2);
  // Les moulures autour des panneaux : d'origine, puis peintes
  function moulures(pre, plus, mat) { ["ph", "pb"].forEach(function (n) {
    var p = PIECES[n], L = 18 + plus, H = 9 + plus, g = p[0] - p[2] / 2 + 9, d = p[0] + p[2] / 2 - 9, b = p[1] - p[3] / 2 + 9, t = p[1] + p[3] / 2 - 9;
    E[pre + n + "t"] = { f: "boite", en: [p[0], t, -5], l: p[2] - 0.6, h: L, ep: H, r: 5, mat: mat };
    E[pre + n + "b"] = { f: "boite", en: [p[0], b, -5], l: p[2] - 0.6, h: L, ep: H, r: 5, mat: mat };
    E[pre + n + "g"] = { f: "boite", en: [g, p[1], -5], l: L, h: p[3] - 34, ep: H, r: 5, mat: mat };
    E[pre + n + "d"] = { f: "boite", en: [d, p[1], -5], l: L, h: p[3] - 34, ep: H, r: 5, mat: mat };
  }); }
  function mou(pre, n) { return ["t", "b", "g", "d"].map(function (c) { return pre + n + c; }); }
  moulures("m0_", 0, "laque|#CBB082"); moulures("m1_", 0.7, C1); moulures("m2_", 1.4, C2);
  // Le cadre une fois peint, jusque dans l'épaisseur de ses bords
  CADRE.forEach(function (n) { var p = PIECES[n];
    E["f1_" + n] = { f: "boite", en: [p[0], p[1], -10], l: p[2] + 0.6, h: p[3] + 0.6, ep: 10.3, mat: C1 };
    E["f2_" + n] = { f: "boite", en: [p[0], p[1], -10], l: p[2] + 1, h: p[3] + 1, ep: 10.6, mat: C2 };
  });
  // Le tour des panneaux, au pinceau
  function tour(p) { var a = p[0] - p[2] / 2 + 9, b = p[0] + p[2] / 2 - 9, c = p[1] - p[3] / 2 + 9, d = p[1] + p[3] / 2 - 9; return [[a, d], [b, d], [b, c], [a, c], [a, d]]; }
  E.tour_ph = { f: "ruban", en: [415, 1479, 4.1], pts: tour(PIECES.ph), l: 24, ep: 0.2, mat: C1 };
  E.chant_c1 = { f: "ruban", sur: "chant", en: [20, 1700, 0], pts: [[20, 2032], [20, 1400]], l: 40, ep: 0.3, mat: C1 };
  E.chant_c1b = { f: "ruban", sur: "chant", en: [20, 700, 0], pts: [[20, 1400], [20, 14]], l: 40, ep: 0.3, mat: C1 };
  E.chant_c2 = { f: "ruban", sur: "chant", en: [20, 1023, 0.4], pts: [[20, 2032], [20, 14]], l: 40, ep: 0.3, mat: C2 };
  // Une coulure dans l'angle du panneau du haut, et sa reprise
  E.passage = { f: "zone", en: [415, 1479, 2], l: 610, h: 800 };   // rien ne s'y dépose : le trajet du chiffon, au-dessus du cadre
  E.coulure = { f: "boite", cache: true, en: [136, 1076, -3.6], l: 12, h: 72, ep: 1.4, r: 5, mat: "laque|#7F9670" };
  E.reprise = { f: "zone", en: [140, 1080, -5], l: 60, h: 110, ep: 1.45, mat: C1 };
  // ------------------------------------------------------------ le sol : bâche, cale, matériel
  E.bache = { f: "boite", sur: "sol", en: [100, 560], l: 2100, h: 880, ep: 3, mat: "plastique|#C9D5DB" };
  E.coin = { f: "objet", b: "cales_bois", k: 0, sur: "sol", en: [150, 566, 3], tourne: [0, 0, 235] };
  E.lessive = { f: "objet", b: "lessive", sur: "sol", en: [520, 860, 3], tourne: [0, 0, 180] };
  E.seau = { f: "objet", b: "seau", sur: "sol", en: [760, 800, 3] };
  E.enduit = { f: "objet", b: "enduit_rebouchage", k: 0, sur: "sol", en: [1040, 800, 3], tourne: [0, 0, 180], ech: 0.8 };
  E.ruban = { f: "objet", b: "ruban", sur: "sol", en: [470, 640, 3] };
  E.abrasif = { f: "boite", sur: "sol", en: [1040, 330, 3], l: 230, h: 280, ep: 1, a: 12, mat: "papier|#B98268" };
  E.sous_couche = { f: "objet", b: "pot_peinture", k: 0, sur: "sol", en: [660, 520, 3] };
  E.laque = { f: "objet", b: "pot_peinture", k: 0, sur: "sol", en: [860, 470, 3] };
  E.laque_dessus = { f: "disque", sur: "sol", en: [860, 470, 82], d: 84, ep: 1, mat: C2 };
  E.bac = { f: "objet", b: "bac_peinture", sur: "sol", en: [620, 230, 3] };
  E.laque_bac = { f: "boite", sur: "sol", en: [512, 230, 17], l: 140, h: 240, ep: 8, mat: C2 };
  E.gants = { f: "objet", b: "gants", sur: "sol", en: [1300, 620], ech: 0.6 };

  var tous = function (pre, sauf) { return Object.keys(PIECES).filter(function (n) { return sauf.indexOf(n) < 0; }).map(function (n) { return pre + n; }); };
  var etapes = [
    { titre: "Démonter et protéger", gestes: [
      { g: "cadre", vers: [740, 980, 0], large: 420, az: 2, el: 10 },
      { g: "devisser", quoi: ["vis_h", "vis_b"], dit: "Démonte poignées et plaques, garde les vis." },
      { g: "attendre", duree: 0.2 },
      { g: "retirer", quoi: "poignee", vers: [-40, -40, 220], duree: 1.6 },
      { g: "cadre", vers: ["paumelle2", 60, 0, 0], large: 380, duree: 1.8 },
      { g: "poser", quoi: "masque2", de: [-30, 0, 120], duree: 2.4, dit: "Masque les paumelles au ruban." },
      { g: "cadre", vers: [415, 850, 0], large: 2000 },
      { g: "poser", quoi: ["masque1", "masque3"], ensemble: true, de: [-30, 0, 120], duree: 1 },
      { g: "poser", quoi: "bache", de: [0, -500, 0], duree: 2, dit: "Bâche au sol, porte calée ouverte." },
      { g: "cadre", sur: "sol", vers: ["coin", 0, 0, 60], large: 700 },
      { g: "poser", quoi: "coin", de: [-90, -130, 0], duree: 1.6 }
    ] },
    { titre: "Lessiver et égrener", gestes: [
      { g: "cadre", vers: [700, 985, 0], large: 640 },
      { g: "essuyer", avec: "eponge", quoi: "propre", depose: true, sens: "v", efface: "gras", dit: "Lessive, rince à l'eau claire, laisse sécher." },
      { g: "cadre", vers: [415, 1530, 0], large: 800 },
      { g: "poncer", avec: "cale", quoi: "mat_ph", depose: true, sens: "v", tours: 1, passes: 2, dit: "Égrène toute la surface, sans appuyer." },
      { g: "poser", quoi: tous("mat_", ["ph"]), ensemble: true, duree: 1.4 },
      { g: "cadre", vers: ["eclat", -110, -40, 0], large: 440 },
      { g: "etaler", quoi: "rebouchage", sens: "u", tours: 2, dit: "Rebouche les éclats, ponce, puis dépoussière avec un chiffon à peine humide." },
      { g: "poncer", avec: "cale", quoi: "rebouchage", sens: "v", passes: 1, tours: 1 },
      { g: "changer", quoi: "eclat", pos: [0, 0, -20], duree: 0.05 },
      { g: "cadre", vers: [415, 1530, 0], large: 800 },
      { g: "essuyer", avec: "chiffon", quoi: "passage", sens: "u", passes: 2 }
    ] },
    { titre: "Sous-couche si besoin", gestes: [
      { g: "cadre", sur: "sol", vers: ["sous_couche", 0, 0, 60], large: 620 },
      { g: "tenir", avec: "pinceau", sur: "sol", en: ["sous_couche", -30, -8, 80], duree: 2.4, garde: true, dit: "Bois neuf, rebouchages, glycéro vers acrylique : sous-couche." },
      { g: "cadre", vers: ["eclat", -110, -40, 0], large: 440 },
      { g: "peindre", avec: "pinceau", quoi: "sc_rebouchage", sens: "v", tours: 2 },
      { g: "attendre", duree: 3, dit: "Respecte le temps de séchage de la notice." },
      { g: "poncer", avec: "cale", quoi: "sc_rebouchage", sens: "v", passes: 1, tours: 1, dit: "Égrène au 240 et dépoussière." },
      { g: "essuyer", avec: "chiffon", quoi: "sc_rebouchage", sens: "u", passes: 1 }
    ] },
    { titre: "Première couche dans l'ordre", gestes: [
      { g: "cadre", vers: [415, 1530, 0], large: 800 },
      { g: "suivre", avec: "pinceau", quoi: "tour_ph", w: 4, dit: "Moulures et panneaux au pinceau, puis rouleau sur les panneaux." },
      { g: "poser", quoi: mou("m1_", "ph"), ensemble: true, de: [0, 0, -0.6], duree: 0.1 },
      { g: "changer", quoi: "tour_ph", pos: [0, 0, -30], duree: 0.05 },
      { g: "peindre", quoi: "c1_ph", sens: "v", passes: 2 },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: [415, 900, 0], large: 1250 },
      { g: "poser", quoi: "c1_pb", duree: 1.4 },
      { g: "poser", quoi: mou("m1_", "pb"), ensemble: true, de: [0, 0, -0.6], duree: 0.1 },
      { g: "cadre", vers: [415, 1880, 0], large: 760 },
      { g: "peindre", quoi: "p1_th", sens: "u", dit: "Traverses, puis montants, puis chants." },
      { g: "poser", quoi: ["c1_th", "c1_tm", "c1_tb"], ensemble: true, duree: 1.2 },
      { g: "cadre", vers: [230, 1350, 0], large: 900 },
      { g: "peindre", quoi: "p1_mg", sens: "v" },
      { g: "poser", quoi: ["c1_mg", "c1_md"], ensemble: true, duree: 1.2 },
      { g: "cadre", sur: "chant", vers: [20, 1760, 0], large: 520 },
      { g: "suivre", avec: "pinceau", quoi: "chant_c1" },
      { g: "poser", quoi: CADRE.map(function (n) { return "f1_" + n; }), ensemble: true, de: [0, 0, -1], duree: 0.1 },
      { g: "poser", quoi: "chant_c1b", duree: 0.5 },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: [200, 1090, 0], large: 520 },
      { g: "montrer", quoi: "coulure", de: [0, 30, 0], duree: 1.2, dit: "Cherche les coulures dans les angles et reprends-les tout de suite." },
      { g: "peindre", avec: "pinceau", quoi: "reprise", sens: "v", efface: "coulure" },
      { g: "changer", quoi: "coulure", pos: [0, 0, -14], duree: 0.2 }
    ] },
    { titre: "Égrener et seconde couche", gestes: [
      { g: "cadre", vers: [415, 1530, 0], large: 800 },
      { g: "poncer", avec: "cale", quoi: "c1_ph", sens: "v", passes: 2, tours: 1, dit: "Égrène au 240 sans appuyer, dépoussière." },
      { g: "essuyer", avec: "chiffon", quoi: "passage", sens: "u", passes: 1 },
      { g: "peindre", quoi: "c2_ph", sens: "v", passes: 2, efface: "reprise", dit: "Seconde couche fine, dans le même ordre." },
      { g: "poser", quoi: "c2_ph", couche: 1, duree: 1 },
      { g: "attendre", duree: 0.2 },
      { g: "poser", quoi: mou("m2_", "ph"), ensemble: true, de: [0, 0, -0.6], duree: 0.1 },
      { g: "cadre", vers: [415, 900, 0], large: 1250 },
      { g: "poser", quoi: tous("c2_", ["ph"]).concat(["chant_c2"]), ensemble: true, couche: 1, duree: 1.6 },
      { g: "poser", quoi: CADRE.map(function (n) { return "f2_" + n; }).concat(mou("m2_", "pb")), ensemble: true, de: [0, 0, -1], duree: 0.1 },
      { g: "cadre", vers: ["paumelle2", 60, 0, 0], large: 380, duree: 1.8 },
      { g: "retirer", quoi: "masque2", vers: [-140, 0, 60], duree: 4.5, dit: "Retire le ruban avant séchage complet, en tirant vers l'extérieur." },
      { g: "retirer", quoi: ["masque1", "masque3"], vers: [-140, 0, 60], duree: 0.4 },
      { g: "cadre", vers: [740, 980, 0], large: 420, az: 2, el: 10 },
      { g: "poser", quoi: "poignee", de: [-40, -40, 220], duree: 1.6 },
      { g: "visser", avec: "tournevis", quoi: ["vis_h", "vis_b"] },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: [415, 950, 0], large: 1900 },
      { g: "attendre", duree: 2 }
    ] }
  ];
  Film.definir("peindre-porte", {
    titre: "Peindre une porte intérieure",
    lieu: { sorte: "piece", sur: "porte", mur: "mur|#DAD8D3", larg: 5200, sans_plinthe: true, supports: SUP },
    elements: E,
    etapes: etapes
  });
})();
