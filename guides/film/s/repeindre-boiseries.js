// Film du tutoriel « Repeindre des boiseries » : une fenêtre en bois, l'encadrement d'une porte et une plinthe. Le scénario est fabriqué par un petit programme.
(function () {
  var E = {}, D = 110;   // l'épaisseur du mur devant le fond : la fenêtre et la porte sont en retrait
  var VIEUX = "laque|#D6BF92", MAT = "mat|#C2AB80", BOIS = "resineux|#B98C58", C1 = "laque|#9FB3BC", C2 = "laque|#7C98A5", MUR = "mur|#DDD9CF";
  var SUP = {
    lat: { o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.998, 0.06], vue: [-20, 8] },                 // le même plan que le mur, l'outil tenu en travers (le long d'une traverse)
    verre: { o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.02, 0.9998], vue: [-20, 8] },               // encore ce plan, l'outil tenu debout devant la vitre (le manche en haut : la lame reste au-dessus de la traverse)
    face: { o: [0, -D, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-20, 8] },               // le mur, côté pièce
    dedans: { o: [914, -D - 14, 0], u: [0, 1, 0], v: [0, 0, 1], main: [-0.5, -0.87], vue: [42, 8] },       // l'intérieur de l'encadrement (u : du bord vers le fond)
    chant: { o: [830, -D, 0], u: [0, -1, 0], v: [0, 0, 1], main: [0.5, -0.87], vue: [-52, 8] }             // le chant de l'encadrement, côté mur
  };
  // Une pièce de bois : [u0, u1, v0, v1, w0, w1] ; d'origine, puis après chaque couche
  function bois(n, sur, c) {
    [["", 0, VIEUX], ["f1_", 0.3, C1], ["f2_", 0.6, C2]].forEach(function (k) {
      E[k[0] + n] = { f: "boite", sur: sur, en: [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, c[4]], l: c[1] - c[0] + 2 * k[1], h: c[3] - c[2] + 2 * k[1], ep: c[5] - c[4] + k[1], mat: k[2] };
    });
  }
  function noms(pre, l) { return l.map(function (n) { return pre + n; }); }

  // ------------------------------------------------------------ le mur et ses deux ouvertures
  [[-2600, -400, 0, 2500], [-400, 400, 0, 850], [-400, 400, 1850, 2500], [400, 900, 0, 2500], [900, 1700, 2060, 2500], [1700, 2600, 0, 2500]].forEach(function (c, i) {
    E["mur" + i] = { f: "boite", sur: "mur", en: [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 0], l: c[1] - c[0], h: c[3] - c[2], ep: D, mat: MUR };
  });
  E.porte = { f: "boite", sur: "mur", en: [1307, 1023, 0], l: 786, h: 2046, ep: 30, mat: "laque|#EFEBE0" };
  // ------------------------------------------------------------ la fenêtre : dormant, ouvrant, petit bois, deux vitres
  E.jour = { f: "boite", sur: "mur", en: [0, 1350, 0], l: 700, h: 900, ep: 8, mat: "mat|#E9F1F3" };
  E.vitre_b = { f: "boite", sur: "mur", en: [0, 1157, 44], l: 570, h: 365, ep: 6, mat: "verre|#E4F1F4" };
  E.vitre_h = { f: "boite", sur: "mur", en: [0, 1543, 44], l: 570, h: 365, ep: 6, mat: "verre|#E4F1F4" };
  var F = { tb: [-280, 280, 900, 980, 20, 80], th: [-280, 280, 1720, 1800, 20, 80], pb: [-280, 280, 1335, 1365, 20, 78], mg: [-350, -280, 900, 1800, 20, 80], md: [280, 350, 900, 1800, 20, 80],
    dg: [-400, -350, 850, 1850, 0, 62], dd: [350, 400, 850, 1850, 0, 62], db: [-350, 350, 850, 900, 0, 62], dh: [-350, 350, 1800, 1850, 0, 62] }, FEN = Object.keys(F);
  FEN.forEach(function (n) { bois(n, "mur", F[n]); });
  // Le mastic autour des vitres : celui du bas de la vitre basse est fendu et se refait
  function tourVitre(v0, v1, r) { return { b: [[-280 + r, v0 + r], [280 - r, v0 + r]], g: [[-280 + r, v0 + r], [-280 + r, v1 - r]], h: [[-280 + r, v1 - r], [280 - r, v1 - r]], d: [[280 - r, v0 + r], [280 - r, v1 - r]] }; }
  function cordons(pre, d, mat, fait) { [["b", 980, 1335], ["h", 1365, 1720]].forEach(function (q) {
    var t = tourVitre(q[1], q[2], 6); Object.keys(t).forEach(function (c) { E[pre + q[0] + c] = { f: "cordon", sur: "mur", pts: t[c].map(function (p) { return [p[0], p[1], 50]; }), d: d, mat: mat, fait: !!fait }; });
  }); }
  cordons("mas_", 13, VIEUX, true);
  var VITRE = []; ["b", "h"].forEach(function (q) { ["b", "g", "h", "d"].forEach(function (c) { VITRE.push(q + c); }); });
  E.mas_bb = { f: "boite", sur: "verre", en: [0, 986, 50], l: 556, h: 13, ep: 8, r: 3, mat: "mat|#A89468" };
  [-215, -120, -30, 70, 150, 230].forEach(function (u, i) { E["fente" + i] = { f: "fissure", sur: "lat", en: [u, 986, 58], pts: [[u, 979], [u + 5, 986], [u - 2, 993]], l: 2.5 }; });
  var FENTES = [0, 1, 2, 3, 4, 5].map(function (i) { return "fente" + i; });
  // le mastic neuf : la lame (100 mm) s'arrête avant les montants, les deux bouts se font à part
  [["neuf_bb", 222, -222], ["neuf_d", 274, 221], ["neuf_g", -221, -274]].forEach(function (q) { E[q[0]] = { f: "cordon", sur: "verre", pts: [[q[1], 986, 50], [q[2], 986, 50]], d: 13, mat: "mat|#D8C08C", mat2: "mat|#C6B083" }; });
  cordons("m1_", 13.6, C1); cordons("m2_", 14.2, C2); E.m1_bb.sur = "lat";
  // ------------------------------------------------------------ l'encadrement de la porte et la plinthe
  bois("ch_int", "mur", [900, 914, 0, 2060, 0, D + 14]);
  bois("ch_face", "face", [830, 900, 0, 2130, 0, 14]);
  bois("ch_haut", "face", [900, 1700, 2060, 2130, 0, 14]);
  bois("ch_droit", "face", [1700, 1770, 0, 2130, 0, 14]);
  E.poignee = { f: "objet", b: "poignees", k: 0, sur: "mur", en: [1640, 1000, 30], tourne: [-90, 0, 0] };
  bois("plinthe", "face", [-2600, 830, 0, 100, 0, 14]);
  // La traverse basse de la fenêtre : le gras, les écailles sur le bois nu, l'égrenage
  E.nu = { f: "zone", rond: true, fait: true, sur: "mur", en: [-120, 938, 80], l: 200, h: 50, ep: 0.2, mat: BOIS };
  E.mat_tb = { f: "zone", sur: "lat", en: [0, 940, 80], l: 556, h: 60, ep: 0.3, mat: MAT };
  E.ecailles = { f: "zone", rond: true, fait: true, sur: "mur", en: [-120, 938, 80], l: 220, h: 58, ep: 0.8, mat: "mat|#EFE4C4" };
  E.craq = { f: "fissure", sur: "mur", en: [-120, 938, 81], pts: [[-215, 930], [-190, 948], [-160, 934], [-135, 952], [-105, 930], [-80, 947], [-50, 931], [-25, 942]], l: 2.5 };
  E.gras = { f: "zone", rond: true, fait: true, sur: "mur", en: [150, 940, 80], l: 220, h: 56, ep: 0.4, mat: "mat|#A58F62" };
  // Les faces en fondu : ce qui se peint hors de l'image prend sa teinte sans à-coup
  function faces(pre, mat, ep) {
    FEN.forEach(function (n) { var c = F[n]; E[pre + n] = { f: "zone", net: true, sur: "mur", en: [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, c[5]], l: c[1] - c[0], h: c[3] - c[2], ep: ep, mat: mat }; });
    E[pre + "ch_face"] = { f: "zone", net: true, sur: "face", en: [865, 1065, 14], l: 70, h: 2130, ep: ep, mat: mat };
    E[pre + "ch_haut"] = { f: "zone", net: true, sur: "face", en: [1300, 2095, 14], l: 800, h: 70, ep: ep, mat: mat };
    E[pre + "ch_int"] = { f: "zone", net: true, sur: "dedans", en: [47, 1030, 0], l: 94, h: 2060, ep: ep, mat: mat };
    E[pre + "pl"] = { f: "zone", net: true, sur: "face", en: [-885, 50, 14], l: 3430, h: 100, ep: ep, mat: mat };
  }
  faces("a0_", MAT, 0.4);
  // Ce que le pinceau couvre à l'image (bords fondus), avant que la pièce entière ne prenne sa teinte
  function passe(n, sur, u0, u1, v0, v1, w, mat) { E[n] = { f: "zone", sur: sur, en: [(u0 + u1) / 2, (v0 + v1) / 2, w], l: u1 - u0, h: v1 - v0, ep: 0.9, mat: mat }; }
  passe("p_tb", "mur", -276, 276, 912, 968, 80, C1); passe("p_mg", "mur", -342, -288, 1080, 1460, 80, C1); passe("p_dg", "mur", -392, -358, 1080, 1460, 62, C1);
  passe("p_int", "dedans", 10, 86, 1130, 1570, 0, C1); passe("p_face", "face", 839, 891, 1130, 1570, 14, C1);
  E.p_chant = { f: "ruban", sur: "chant", en: [7, 1350, 0], pts: [[7, 1570], [7, 1130]], l: 14, ep: 0.2, mat: C1 };
  faces("a1_", C1, 1.1);
  E.mat2_tb = { f: "zone", sur: "lat", en: [0, 940, 80], l: 556, h: 60, ep: 1.3, mat: "mat|#A9BAC1" };
  passe("s_tb", "mur", -276, 276, 912, 968, 80.6, C2);
  passe("s_pl", "face", -110, 420, 14, 86, 14.6, C2);
  faces("a2_", C2, 1.9);
  // ------------------------------------------------------------ le masquage : bas du mur, sol, vitres (à 1 mm du bois)
  var RUBAN = "papier|#E9D8A0";
  E.r_mur = { f: "ruban", sur: "face", en: [150, 115, 0], pts: [[-250, 115], [550, 115]], l: 28, ep: 0.4, mat: RUBAN };
  E.r_mur2 = { f: "ruban", sur: "face", en: [-1400, 115, 0], pts: [[-250, 115], [-2550, 115]], l: 28, ep: 0.4, mat: RUBAN };
  E.r_mur3 = { f: "ruban", sur: "face", en: [690, 115, 0], pts: [[550, 115], [830, 115]], l: 28, ep: 0.4, mat: RUBAN };
  E.r_sol = { f: "ruban", sur: "sol", en: [150, 859, 0], pts: [[-250, 859], [550, 859]], l: 32, ep: 0.4, mat: RUBAN };
  E.r_sol2 = { f: "ruban", sur: "sol", en: [-1400, 859, 0], pts: [[-250, 859], [-2550, 859]], l: 32, ep: 0.4, mat: RUBAN };
  E.r_sol3 = { f: "ruban", sur: "sol", en: [690, 859, 0], pts: [[550, 859], [830, 859]], l: 32, ep: 0.4, mat: RUBAN };
  [["b", 980, 1335], ["h", 1365, 1720]].forEach(function (q) {
    var t = tourVitre(q[1], q[2], 27); ["b", "h"].forEach(function (c) { t[c][0][0] -= 14; t[c][1][0] += 14; }); Object.keys(t).forEach(function (c) { E["rv_" + q[0] + c] = { f: "ruban", sur: "mur", pts: t[c], l: 28, ep: 0.4, mat: RUBAN, en: [(t[c][0][0] + t[c][1][0]) / 2, (t[c][0][1] + t[c][1][1]) / 2, 50] }; });
  });
  E.trace = { f: "zone", rond: true, sur: "mur", en: [-228, 1090, 50], l: 26, h: 44, ep: 0.6, mat: C2 };
  // ------------------------------------------------------------ le matériel, au sol
  E.seau = { f: "objet", b: "seau", sur: "sol", en: [-820, 620] };
  E.lessive = { f: "objet", b: "lessive", sur: "sol", en: [-1050, 700], tourne: [0, 0, 180] };
  E.mastic = { f: "objet", b: "mastic_vitrage", sur: "sol", en: [-430, 560] };
  E.ruban = { f: "objet", b: "ruban", sur: "sol", en: [-150, 640] };
  E.laque = { f: "objet", b: "pot_peinture", k: 0, sur: "sol", en: [-560, 700] };
  E.laque_dessus = { f: "disque", sur: "sol", en: [-560, 700, 79], d: 84, ep: 1, mat: C2 };
  E.abrasif = { f: "boite", sur: "sol", en: [-800, 330], l: 230, h: 280, ep: 1, a: 12, mat: "papier|#B98268" };
  E.gants = { f: "objet", b: "gants", sur: "sol", en: [-1100, 420], ech: 0.6 };

  var RV = noms("rv_", VITRE), ENC = ["ch_int", "ch_face", "ch_haut"], AENC = ["ch_droit"].concat(ENC);
  function net(l) { return { g: "poser", quoi: l, ensemble: true, de: [0, 0, -0.6], duree: 0.1 }; }          // la pièce entière, épaisseurs comprises
  function fondu(l) { return { g: "poser", quoi: l, ensemble: true, duree: 0.8, couche: 1 }; }                 // ses faces prennent la teinte
  var etapes = [
    { titre: "Préparer les boiseries", gestes: [
      { g: "cadre", vers: [20, 1010, 80], large: 520 },
      { g: "essuyer", avec: "eponge", quoi: "gras", retire: true, sens: "u", tours: 2, dit: "Lessive, rince, laisse sécher." },
      { g: "gratter", avec: "grattoir", quoi: "ecailles", retire: true, efface: "craq", sens: "u", dit: "Gratte les écailles, égrène tout." },
      { g: "poncer", avec: "cale", quoi: "mat_tb", depose: true, sens: "u", tours: 1 },
      fondu(noms("a0_", FEN)),
      { g: "cadre", vers: [50, 1020, 60], large: 420 },
      { g: "changer", quoi: FENTES, pos: [0, -20, -80], duree: 0.05 },
      { g: "retirer", quoi: "mas_bb", avec: "couteau", vers: [-40, 30, 170], duree: 1.4, dit: "Fenêtre : refais le mastic fendu, laisse-le faire sa peau." },
      { g: "poser", quoi: "neuf_d", duree: 0.3 },
      { g: "suivre", avec: "couteau", quoi: "neuf_bb", lent: true },
      { g: "poser", quoi: "neuf_g", duree: 0.3 },
      { g: "cadre", vers: [20, 1010, 80], large: 520 },
      { g: "essuyer", avec: "chiffon", quoi: "mat_tb", sens: "u", tours: 1 },
      { g: "attendre", duree: 0.2 },
      fondu(["a0_ch_face", "a0_ch_haut", "a0_ch_int", "a0_pl"])
    ] },
    { titre: "Masquer", gestes: [
      { g: "cadre", sur: "face", vers: [80, 40, 0], large: 620, el: 24 },
      { g: "poser", quoi: "r_sol", duree: 4, dit: "Plinthes : ruban sur le sol et en bas du mur." },
      { g: "poser", quoi: "r_mur", duree: 5 },
      { g: "poser", quoi: ["r_sol2", "r_mur2", "r_sol3", "r_mur3"], ensemble: true, duree: 1.4 },
      { g: "cadre", vers: [0, 1140, 60], large: 520 },
      { g: "poser", quoi: "rv_bb", duree: 4, dit: "Fenêtre : ruban sur la vitre à 1 mm du bois." },
      { g: "poser", quoi: ["rv_bg", "rv_bd"], ensemble: true, duree: 3 },
      { g: "poser", quoi: ["rv_bh", "rv_hb", "rv_hg", "rv_hh", "rv_hd"], ensemble: true, duree: 3 },
      { g: "cadre", vers: [-190, 1030, 50], large: 240 },
      { g: "attendre", duree: 4, dit: "Lisse le ruban à l'ongle." }
    ] },
    { titre: "Peindre dans l'ordre", gestes: [
      { g: "cadre", sur: "dedans", vers: [40, 1350, 0], large: 330 },
      { g: "peindre", avec: "pinceau", quoi: "p_int", sens: "v", passes: 1, dit: "Pinceau peu chargé, dans le sens du bois. Encadrement : intérieur, face, chant." },
      { g: "cadre", sur: "face", vers: [850, 1350, 14], large: 330, az: -24 },
      { g: "peindre", avec: "pinceau", quoi: "p_face", sens: "v", passes: 1 },
      { g: "suivre", avec: "pinceau", quoi: "p_chant", lent: false },
      { g: "cadre", vers: [-60, 1060, 60], large: 440 },
      fondu(["a1_ch_int", "a1_ch_face", "a1_ch_haut", "a1_pl"]), net(noms("f1_", AENC.concat(["plinthe"]))),
      { g: "suivre", avec: "pinceau", quoi: "m1_bb", lent: false, dit: "Fenêtre : près de la vitre, traverses, montants, dormant." },
      { g: "poser", quoi: noms("m1_", VITRE.filter(function (n) { return n !== "bb"; })), ensemble: true, duree: 1 },
      { g: "peindre", avec: "pinceau", quoi: "p_tb", sens: "u", passes: 1 },
      fondu(["a1_tb", "a1_th", "a1_pb"]),
      { g: "cadre", vers: [-230, 1270, 60], large: 360 },
      { g: "peindre", avec: "pinceau", quoi: "p_mg", sens: "v", passes: 1 },
      { g: "peindre", avec: "pinceau", quoi: "p_dg", sens: "v" },
      { g: "attendre", duree: 0.2 },
      fondu(noms("a1_", FEN.slice(3))), net(noms("f1_", FEN)),
      { g: "cadre", vers: [0, 1150, 60], large: 520 },
      { g: "retirer", quoi: ["rv_bh", "rv_bg", "rv_bb", "rv_bd"], vers: [-120, 90, 160], duree: 2, dit: "Retire le ruban avant séchage complet." },
      { g: "retirer", quoi: ["rv_hb", "rv_hg", "rv_hh", "rv_hd"], vers: [-60, 60, 160], duree: 0.3 }
    ] },
    { titre: "Seconde couche", gestes: [
      { g: "cadre", vers: [20, 1010, 80], large: 520 },
      { g: "poncer", avec: "cale", quoi: "mat2_tb", depose: true, sens: "u", tours: 1, dit: "Égrène au 240, dépoussière." },
      { g: "essuyer", avec: "chiffon", quoi: "mat2_tb", sens: "u", tours: 1 },
      { g: "poser", quoi: noms("m2_", VITRE), ensemble: true, duree: 1 },
      { g: "peindre", avec: "pinceau", quoi: "s_tb", sens: "u", passes: 1, dit: "Seconde couche dans le même ordre." },
      { g: "poser", quoi: "trace", duree: 0.1 },
      fondu(noms("a2_", FEN)), net(noms("f2_", FEN)),
      { g: "cadre", sur: "face", vers: [150, 60, 14], large: 420, el: 16 },
      { g: "peindre", avec: "pinceau", quoi: "s_pl", sens: "u", passes: 1 },
      fondu(["a2_pl"]),
      { g: "retirer", quoi: ["r_mur", "r_sol"], vers: [-120, 40, 120], duree: 1.2 },
      { g: "cadre", vers: [-190, 1080, 50], large: 300 },
      fondu(["a2_ch_int", "a2_ch_face", "a2_ch_haut"]), net(noms("f2_", AENC.concat(["plinthe"]))),
      { g: "changer", quoi: ["r_mur2", "r_mur3", "r_sol2", "r_sol3"], pos: [0, 0, -40], duree: 0.05 },
      { g: "gratter", avec: "cutter", quoi: "trace", retire: true, sens: "v", larg: 26, lent: true, dit: "Gratte les éventuelles traces sur la vitre au cutter, une fois sec." },
      { g: "attendre", duree: 0.2 },
      { g: "cadre", vers: [560, 1080, 60], large: 1750, az: -14 },
      { g: "attendre", duree: 3 }
    ] }
  ];
  Film.definir("repeindre-boiseries", {
    titre: "Repeindre des boiseries",
    lieu: { sorte: "piece", sur: "mur", mur: MUR, larg: 5200, sans_plinthe: true, supports: SUP },
    elements: E,
    etapes: etapes
  });
})();
