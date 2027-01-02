// Film du tutoriel « Repeindre des volets en bois » : un volet à lames décroché de ses gonds, repeint à plat sur des tréteaux, raccroché. Le scénario est fabriqué par un petit programme.
(function () {
  var E = {}, D = 160, X = 1500, Y = -1500, Z = 737;   // l'épaisseur du mur devant le fond ; la place des tréteaux, leur dessus
  var VIEUX = "mat|#9FA894", PONCE = "mat|#B3B9A6", C1 = "laque|#7F9FB0", C2 = "laque|#4F7D94", FER = "acier|#6B625A", ANTI = "metalpeint|#3E4448", MUR = "enduit|#E6DCC8";
  var SUP = {
    face: { o: [0, -D, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [26, 10] },
    plat: { o: [X, Y, Z], u: [1, 0, 0], v: [0, 1, 0], main: [0.6, -0.8], vue: [-24, 44] },                 // le dessus des tréteaux : le bas du volet à gauche, ses ferrures au fond
    chant: { o: [X, Y - 280, Z], u: [1, 0, 0], v: [0, 0, 1], main: [0.99, 0.12], vue: [-24, 26] },          // le chant du volet, vers soi
    bas: { o: [X - 545, Y, Z], u: [0, -1, 0], v: [0, 0, 1], main: [0.99, 0.12], vue: [-44, 26] }            // le bas du volet
  };
  function noms(pre, l) { return l.map(function (n) { return pre + n; }); }
  var LAMES = ["l0", "l1", "l2", "l3", "l4"], FERS = ["f0", "f1", "o0", "o1"], DOS = ["b0", "b1", "e"], TOUT = LAMES.concat(FERS, DOS);
  // Le volet au mur, fermé : cinq lames, deux pentures et leur œil dehors, deux barres et une écharpe dedans. Il pivote sur ses gonds.
  function volet(pre, bois, fer, cache) {
    function p(n, e) { e.sur = "face"; e.pivot = [-296 - e.en[0], 0, 22 - e.en[2]]; if (cache) e.cache = true; E[pre + n] = e; }
    LAMES.forEach(function (n, i) { p(n, { f: "boite", en: [-224 + 112 * i, 1275, 8], l: 110.6, h: 1090, ep: 27, r: 2, mat: bois }); });
    [880, 1670].forEach(function (v, i) {
      p("f" + i, { f: "boite", en: [-90, v, 35], l: 380, h: 36, ep: 4, r: 2, mat: fer });
      p("o" + i, { f: "tube", en: [-296, v, 0], pts: [[-296, v - 18, 22], [-296, v + 18, 22]], d: 24, mat: fer });
      p("b" + i, { f: "boite", en: [0, v, -19], l: 480, h: 90, ep: 27, r: 2, mat: bois });
    });
    p("e", { f: "boite", en: [0, 1275, -18.5], l: 760, h: 80, ep: 26, r: 2, a: 60, mat: bois });
  }
  // Le même, à plat : u le long du volet (le bas à gauche), v vers le mur, w vers le haut
  function aPlat(pre, bois, fer, g) {   // g : un rien plus gros, par-dessus celui d'avant
    g = g || 0; function p(n, e) { e.l += e.pts ? 0 : g; e.h += e.pts ? 0 : g; if (e.pts) e.d += g; else { e.ep += g * 0.6; if (g) e.en[2] += 0.2; } e.sur = "plat"; e.pivot = [0, -e.en[1], 27 - e.en[2]]; E[pre + n] = e; }
    LAMES.forEach(function (n, i) { p(n, { f: "boite", en: [0, 224 - 112 * i, 27], l: 1090, h: 110.6, ep: 27, r: 2, mat: bois }); });
    [-395, 395].forEach(function (u, i) {
      p("f" + i, { f: "boite", en: [u, 90, 54], l: 36, h: 380, ep: 4, r: 2, mat: fer });
      p("o" + i, { f: "tube", en: [u, 296, 0], pts: [[u - 18, 296, 41], [u + 18, 296, 41]], d: 24, mat: fer });
      p("b" + i, { f: "boite", en: [u, 0, 0], l: 90, h: 480, ep: 27, r: 2, mat: bois });
    });
    p("e", { f: "boite", en: [0, 0, 0.5], l: 760, h: 80, ep: 26, r: 2, a: -30, mat: bois });
  }

  // ------------------------------------------------------------ la façade et sa fenêtre
  [[-4700, -260, 0, 2900], [260, 4700, 0, 2900], [-260, 260, 0, 750], [-260, 260, 1800, 2900]].forEach(function (c, i) {
    E["mur" + i] = { f: "boite", sur: "mur", en: [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 0], l: c[1] - c[0], h: c[3] - c[2], ep: D, mat: MUR };
  });
  E.appui = { f: "boite", sur: "mur", en: [0, 700, 0], l: 640, h: 44, ep: D + 34, r: 4, mat: "laque|#C9C3B6" };
  E.vitre = { f: "boite", sur: "mur", en: [0, 1275, 0], l: 520, h: 1050, ep: 12, mat: "verre|#9DB9C4" };
  E.dorm_g = { f: "boite", sur: "mur", en: [-235, 1275, 12], l: 50, h: 1050, ep: 40, r: 3, mat: "laque|#F1EEE6" };
  E.dorm_d = { f: "boite", sur: "mur", en: [235, 1275, 12], l: 50, h: 1050, ep: 40, r: 3, mat: "laque|#F1EEE6" };
  E.dorm_b = { f: "boite", sur: "mur", en: [0, 780, 12], l: 420, h: 60, ep: 40, r: 3, mat: "laque|#F1EEE6" };
  E.dorm_h = { f: "boite", sur: "mur", en: [0, 1775, 12], l: 420, h: 50, ep: 40, r: 3, mat: "laque|#F1EEE6" };
  E.dorm_m = { f: "boite", sur: "mur", en: [0, 1275, 12], l: 420, h: 34, ep: 36, r: 3, mat: "laque|#F1EEE6" };
  [880, 1670].forEach(function (v, i) {   // les gonds : la patte scellée et sa broche
    E["gond" + i] = { f: "boite", sur: "face", en: [-296, v - 26, 0], l: 16, h: 14, ep: 30, r: 2, mat: FER };
    E["broche" + i] = { f: "tube", sur: "face", en: [-296, v, 0], pts: [[-296, v - 24, 22], [-296, v + 26, 22]], d: 12, mat: FER };
  });
  E.arret_p = { f: "disque", sur: "face", en: [-700, 700, 0], d: 18, ep: 42, mat: FER };
  E.arret = { f: "boite", sur: "face", en: [-700, 700, 42], l: 92, h: 16, ep: 6, r: 3, mat: ANTI };
  volet("v_", VIEUX, FER, false); volet("n_", C2, ANTI, true);
  // ------------------------------------------------------------ l'atelier dehors : les tréteaux, le volet à plat
  E.tr0 = { f: "objet", b: "treteaux", k: 0, sur: "sol", en: [X - 395, 1000 + Y], tourne: [0, 0, -9.5] };
  E.tr1 = { f: "objet", b: "treteaux", k: 1, sur: "sol", en: [X + 395, 1000 + Y], tourne: [0, 0, -5.5] };
  aPlat("p_", VIEUX, FER);

  // Le dessus du volet (w 54) : égrené, puis les endroits abîmés (bois grisé, écailles, bois poncé, traitement, sous-couche)
  function surLames(pre, mat, w, ep) { LAMES.forEach(function (n, i) { E[pre + n] = { f: "zone", net: true, en: [0, 224 - 112 * i, w], l: 1090, h: 111.4, ep: ep, mat: mat }; }); }
  surLames("mp_", PONCE, 54, 0.2);
  var AB = { A: [-400, -140, 230, 170], B: [-60, 70, 190, 90] };
  function abimes(pre, plus, x) { Object.keys(AB).forEach(function (n) { var a = AB[n]; E[pre + n] = Object.assign({ f: "zone", rond: true, en: [a[0], a[1], 54], l: a[2] + plus, h: a[3] + plus }, x); }); }
  abimes("nu", 0, { fait: true, ep: 0.4, mat: "chenefil|#857E70" });
  abimes("ec", 10, { fait: true, ep: 0.8, mat: "mat|#D5DACB" });
  E.crA = { f: "fissure", en: [-400, -140, 55], pts: [[-500, -160], [-470, -120], [-440, -165], [-405, -118], [-375, -170], [-340, -125], [-310, -150]], l: 2.6 };
  E.crB = { f: "fissure", en: [-60, 70, 55], pts: [[-140, 62], [-110, 88], [-80, 58], [-50, 86], [-20, 60], [15, 80]], l: 2.6 };
  abimes("cl", 26, { ep: 1, mat: "chenefil|#B8996B" });
  abimes("tr", 14, { ep: 1.2, opacite: 0.65, mat: "laque|#5E3F1C" });
  abimes("sc", 34, { ep: 1.4, mat: "mat|#F4F1EA" });
  E.passage = { f: "zone", en: [-230, -40, 54], l: 560, h: 300 };   // rien ne s'y dépose : le trajet du chiffon
  // Les ferrures : brossées, puis l'antirouille
  E.fer_net = { f: "zone", en: [-395, 90, 58], l: 30, h: 360, ep: 0.4, mat: "acier|#A3A5A6" };
  E.fer_anti = { f: "zone", en: [-395, 90, 58], l: 30, h: 360, ep: 0.8, plein: true, mat: ANTI };
  // Le chant et le bas, puis la face, première couche
  E.ch_mat = { f: "zone", sur: "chant", en: [-90, 40.5, 0], l: 400, h: 21, ep: 0.4, mat: "chenefil|#B8996B" };
  E.bas_mat = { f: "zone", sur: "bas", en: [60, 40.5, 0], l: 340, h: 21, ep: 0.4, mat: "chenefil|#B8996B" };
  E.ch_c1 = { f: "zone", sur: "chant", en: [-90, 40.5, 0], l: 460, h: 21, ep: 0.8, plein: true, mat: C1 };
  E.bas_c1 = { f: "zone", sur: "bas", en: [60, 40.5, 0], l: 420, h: 21, ep: 0.8, plein: true, mat: C1 };
  E.pas1 = { f: "zone", en: [-60, -224, 54], l: 460, h: 96, ep: 1.8, mat: C1 };
  surLames("c1_", C1, 54, 2.1);
  var DESSUS = noms("mp_", LAMES).concat(["nuA", "nuB", "clA", "clB", "scA", "scB", "fer_net", "fer_anti", "ch_mat", "bas_mat", "ch_c1", "bas_c1", "pas1"], noms("c1_", LAMES));
  // Le volet une fois la face peinte (les lames, sauf leur dos), les ferrures protégées ; puis le dos peint, une couche, deux couches
  aPlat("g_", C1, ANTI, 0.6);
  function dos(pre, mat, g) {   // retourné : les barres et l'écharpe sont dessus
    [-395, 395].forEach(function (u, i) { E[pre + "b" + i] = { f: "boite", en: [u, 0, 31], l: 90 + g, h: 480 + g, ep: 27 + g / 2, r: 2, mat: mat }; });
    E[pre + "e"] = { f: "boite", en: [0, 0, 31], l: 760 + g, h: 80 + g, ep: 26.5 + g / 2, r: 2, a: 30, mat: mat };
  }
  dos("x_", C1, 0.8); dos("y_", C2, 1.6);
  DOS.forEach(function (n) { delete E["g_" + n]; });
  LAMES.forEach(function (n) { E["g_" + n].en[2] = 28; E["g_" + n].ep = 26.6; E["g_" + n].pivot[2] = -1; });
  surLames("d1_", C1, 31, 0.6);
  E.d_mat = { f: "zone", en: [100, -224, 31], l: 220, h: 90, ep: 0.9, mat: "mat|#88A8B8" };
  E.pas2 = { f: "zone", en: [110, -224, 31], l: 420, h: 92, ep: 1.3, mat: C2 };
  surLames("d2_", C2, 31, 1.6);
  // ------------------------------------------------------------ le matériel, au sol, à gauche des tréteaux
  function sol(n, b, u, v, x) { E[n] = Object.assign({ f: "objet", b: b, sur: "sol", en: [X + u, v] }, x || {}); }
  sol("traitement", "bidon_traitement", -960, 420); sol("pot_sc", "pot_peinture", -1110, 470, { k: 0 }); sol("pot_c", "pot_peinture", -1040, 320, { k: 0 }); sol("pot_a", "pot_peinture", -1190, 340, { k: 0 });
  E.pot_c_d = { f: "disque", sur: "sol", en: [X - 1040, 320, 79], d: 84, ep: 1, mat: C2 };
  E.pot_a_d = { f: "disque", sur: "sol", en: [X - 1190, 340, 79], d: 84, ep: 1, mat: ANTI };
  sol("masque", "masque", -900, 620, { tourne: [0, 0, 180] }); sol("lunettes", "lunettes", -1080, 640); sol("gants", "gants", -1260, 560, { ech: 0.6 });
  E.abrasif = { f: "boite", sur: "sol", en: [X - 830, 330], l: 230, h: 280, ep: 1, a: 12, mat: "papier|#B98268" };
  E.abrasif2 = { f: "boite", sur: "sol", en: [X - 800, 350, 1], l: 230, h: 280, ep: 1, a: 22, mat: "papier|#8E5038" };

  function net(l) { return { g: "poser", quoi: l, ensemble: true, de: [0, 0, -0.4], duree: 0.1 }; }          // la pièce entière, épaisseurs comprises
  function fondu(l) { return { g: "poser", quoi: l, ensemble: true, duree: 0.8, couche: 1 }; }                 // ses faces prennent la teinte
  function loin(l) { return { g: "changer", quoi: l, pos: [0, 0, -5000], duree: 0.05 }; }
  var FAITS = ["nuA", "nuB", "ecA", "ecB", "crA", "crB"], DEUX = noms("p_", LAMES.concat(DOS)).concat(noms("g_", LAMES.concat(FERS)));
  var etapes = [
    { titre: "Décrocher et installer", gestes: [
      { g: "cadre", sur: "face", vers: [-160, 1240, 0], large: 1050 },
      loin(FAITS),
      { g: "dit", dit: "Volet à l'étage, ou trop haut pour garder les deux pieds au sol : arrête-toi, fais-le déposer par un menuisier.", duree: 5 },
      { g: "changer", quoi: noms("v_", TOUT), penche: [0, -90, 0], duree: 3.4, dit: "Personne dessous, essaie son poids à deux. Ouvre le volet à 90°, soulève-le à deux pour le sortir des gonds." },
      { g: "changer", quoi: noms("v_", TOUT), pos: [0, 60, 0], duree: 2.4 },
      { g: "changer", quoi: noms("v_", TOUT), pos: [1500, 0, 900], duree: 2.8 },
      loin(noms("v_", TOUT)),
      { g: "cadre", sur: "plat", vers: [-150, 0, -160], large: 1250, el: 30 },
      { g: "poser", quoi: noms("p_", TOUT), ensemble: true, de: [0, -100, 500], duree: 3, dit: "Pose-le à plat sur des tréteaux, à l'ombre." },
      { g: "changer", quoi: FAITS, pos: [0, 0, 0], duree: 0.05 },
      { g: "attendre", duree: 2 }
    ] },
    { titre: "Gratter et poncer", gestes: [
      { g: "cadre", vers: [-250, -40, 54], large: 560 },
      { g: "gratter", avec: "grattoir", quoi: "ecA", retire: true, efface: "crA", sens: "u", dit: "Gratte les écailles." },
      { g: "gratter", avec: "grattoir", quoi: "ecB", retire: true, efface: "crB", sens: "u" },
      { g: "poncer", avec: "ponceuse", quoi: "clA", depose: true, sens: "u", tours: 1, dit: "Ponce : 80 sur l'abîmé, 120 pour raccorder, 180 sur le sain." },
      { g: "poncer", avec: "ponceuse", quoi: "clB", depose: true, sens: "u", tours: 1 },
      fondu(noms("mp_", LAMES)),
      { g: "cadre", sur: "bas", vers: [40, 30, 0], large: 440 },
      { g: "poncer", avec: "cale", quoi: "bas_mat", depose: true, sens: "u", tours: 1, dit: "Insiste sur le bas et les chants. Dépoussière." },
      { g: "cadre", sur: "chant", vers: [-120, 30, 0], large: 440 },
      { g: "poncer", avec: "cale", quoi: "ch_mat", depose: true, sens: "u", tours: 1 },
      { g: "cadre", vers: [-230, -40, 54], large: 580 },
      { g: "essuyer", avec: "chiffon", quoi: "passage", sens: "u", passes: 2 }
    ] },
    { titre: "Traiter et sous-coucher le bois nu", gestes: [
      { g: "cadre", sur: "sol", vers: [X - 1060, 430, 60], large: 480, el: 34 },
      { g: "attendre", duree: 2.6 },
      { g: "cadre", vers: [-330, -110, 54], large: 420 },
      { g: "peindre", avec: "pinceau", quoi: "trA", sens: "u", passes: 2, dit: "Traitement du bois sur les zones nues, séchage." },
      { g: "changer", quoi: "trA", alpha: 0, duree: 2 },
      { g: "peindre", avec: "pinceau", quoi: "scA", sens: "u", passes: 2, dit: "Sous-couche sur le bois nu." },
      { g: "poser", quoi: "scB", duree: 0.6 },
      { g: "cadre", vers: [-395, 90, 58], large: 400, el: 50 },
      { g: "balayer", avec: "brosse", quoi: "fer_net", sens: "v", incl: 45, dit: "Brosse les ferrures et passe l'antirouille." },
      { g: "peindre", avec: "pinceau", quoi: "fer_anti", sens: "v" },
      { g: "attendre", duree: 0.2 },
      net(noms("g_", FERS))
    ] },
    { titre: "Peindre deux couches", gestes: [
      { g: "cadre", sur: "chant", vers: [-120, 30, 0], large: 400 },
      { g: "peindre", avec: "pinceau", quoi: "ch_c1", sens: "u", dit: "Chants et bas d'abord. Faces dans le sens des lames, couche fine." },
      { g: "cadre", sur: "bas", vers: [40, 30, 0], large: 400 },
      { g: "peindre", avec: "pinceau", quoi: "bas_c1", sens: "u" },
      { g: "cadre", vers: [-90, -120, 54], large: 520 },
      { g: "peindre", avec: "pinceau", quoi: "pas1", sens: "u", passes: 1 },
      { g: "attendre", duree: 0.2 },
      fondu(noms("c1_", LAMES)), net(noms("g_", LAMES)), loin(DESSUS), loin(noms("p_", FERS)),
      { g: "cadre", vers: [0, 0, 60], large: 1000, el: 32 },
      { g: "changer", quoi: DEUX, pos: [0, 0, 330], duree: 1.8, dit: "Retourne le volet une fois sec." },
      { g: "changer", quoi: DEUX, penche: [180, 0, 0], duree: 2.8 },
      { g: "changer", quoi: DEUX, pos: [0, 0, 4], duree: 1.8 },
      { g: "cadre", vers: [70, -110, 31], large: 520 },
      fondu(noms("d1_", LAMES)), net(noms("x_", DOS)),
      { g: "poncer", avec: "cale", quoi: "d_mat", depose: true, sens: "u", tours: 1, dit: "Égrène au 240, seconde couche." },
      { g: "peindre", avec: "pinceau", quoi: "pas2", sens: "u", passes: 1 },
      { g: "attendre", duree: 0.2 },
      fondu(noms("d2_", LAMES)), net(noms("y_", DOS))
    ] },
    { titre: "Raccrocher", gestes: [
      { g: "cadre", vers: [0, 0, 0], large: 900, el: 34 },
      { g: "attendre", duree: 2.4, dit: "Attends le séchage complet." },
      { g: "changer", quoi: noms("n_", TOUT), penche: [0, -90, 0], duree: 0.05 },
      { g: "cadre", sur: "face", vers: [-240, 1240, 0], large: 1050 },
      { g: "poser", quoi: noms("n_", TOUT), ensemble: true, de: [500, 0, 500], jusqu: [0, 60, 0], duree: 3, dit: "Raccroche à deux, les pieds au sol. À l'étage : menuisier." },
      { g: "changer", quoi: noms("n_", TOUT), pos: [0, 0, 0], duree: 2 },
      { g: "changer", quoi: noms("n_", TOUT), penche: [0, 0, 0], duree: 3, dit: "Vérifie la fermeture et les arrêts." },
      { g: "attendre", duree: 0.8 },
      { g: "changer", quoi: noms("n_", TOUT), penche: [0, -180, 0], duree: 3.6 },
      { g: "cadre", sur: "face", vers: [-640, 760, 30], large: 420 },
      { g: "tourner", quoi: "arret", angle: 90, duree: 1.8 },
      { g: "cadre", sur: "face", vers: [-300, 1200, 0], large: 1250 },
      { g: "attendre", duree: 2.4 }
    ] }
  ];
  Film.definir("repeindre-volets", {
    titre: "Repeindre des volets en bois",
    lieu: { sorte: "dehors", sur: "plat", mur: MUR, sol: "beton|#A39E92", larg: 8000, supports: SUP },
    elements: E,
    etapes: etapes
  });
})();
