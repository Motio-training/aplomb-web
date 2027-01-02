// Film du tutoriel « Changer un cylindre de serrure » : la porte ouverte à 70° montre sa tranche et sa face, la clé tourne, le cylindre sort et entre. Le scénario est fabriqué par un petit programme.
(function () {
  var E = {}, CADRE = "laque|#EFEBE1", COULEUR = "laque|#5F7D78", INOX = "inox|#C6C8C9", ACIER = "acier|#A9ACAF", VIS = "acier|#DDE2E5", LAITON = "laiton|#C9A24A", NOIR = "mat|#1B1917", CLEF = "acier|#B8AFA3", BOIS = "chenefil|#B98A58";
  // La serrure : UC l'axe du cylindre depuis les gonds, VC sa hauteur, VV la hauteur de la longue vis.
  var UC = 758, VC = 974, VV = 956, OUVERTE = 70;
  // porte, chant_f : la face et la tranche de la porte fermée (elles tournent avec elle). face_o, chant_o : les mêmes, porte ouverte à 70°, là où l'on travaille.
  // cle_o : le plan de la clé, à plat devant le cylindre (u sort de la porte). feuillure : le montant en face de la tranche. dessus : la petite console.
  var SUP = {
    porte: { o: [-415, -46, 0], u: [1, 0, 0], v: [0, 0, 1], vue: [-22, 8], min: [-200, -20], max: [1000, 2300] },
    chant_f: { o: [415, -46, 0], u: [0, 1, 0], v: [0, 0, 1], vue: [40, 8], min: [-60, -20], max: [120, 2300] },
    face_o: { o: [-408.8, -53.1, 0], u: [0.34202, -0.93969, 0], v: [0, 0, 1], main: [-0.34, -0.94], vue: [-42, 10], min: [-200, -20], max: [1000, 2300] },
    chant_o: { o: [-124.9, -833.1, 0], u: [0.93969, 0.34202, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [2, 8], min: [-300, -20], max: [400, 2300] },
    cle_o: { o: [-408.8 + 0.34202 * UC, -53.1 - 0.93969 * UC, VC], u: [-0.93969, -0.34202, 0], v: [0.34202, -0.93969, 0], vue: [-42, 10], min: [-60, -60], max: [300, 60] },
    feuillure: { o: [421, 0, 0], u: [0, -1, 0], v: [0, 0, 1], vue: [-40, 8], min: [-20, -20], max: [80, 2300] },
    dessus: { o: [770, -160, 800], u: [1, 0, 0], v: [0, 1, 0], vue: [-14, 30], min: [-210, -140], max: [210, 140] }
  };
  function b(n, sur, en, l, h, ep, mat, r) { E[n] = { f: "boite", sur: sur, en: en, l: l, h: h, ep: ep, mat: mat }; if (r) E[n].r = r; return n; }

  // ------------------------------------------------------------ le mur, l'huisserie, la gâche
  b("baie", "mur", [0, 1021, 0], 842, 2042, 15, "mat|#4E4A44");
  b("jambage_g", "mur", [-461, 1023, 0], 80, 2046, 46, CADRE); b("jambage_d", "mur", [461, 1023, 0], 80, 2046, 46, CADRE);
  b("linteau", "mur", [0, 2086.5, 0], 1002, 81, 46, CADRE);
  b("plinthe_g", "mur", [-1850, 40, 0], 2698, 80, 12, CADRE); b("plinthe_d", "mur", [1850, 40, 0], 2698, 80, 12, CADRE);
  b("gache", "feuillure", [25, 1005, 0], 24, 170, 1.6, INOX);
  [1090, 920].forEach(function (v, i) { E["gache_bout" + i] = { f: "disque", sur: "feuillure", en: [25, v, 0], d: 24, ep: 1.6, mat: INOX }; });
  b("gache_h", "feuillure", [25, 1042, 1.6], 14, 30, 0.3, NOIR, 2); b("gache_b", "feuillure", [25, 995, 1.6], 14, 40, 0.3, NOIR, 2);

  // ------------------------------------------------------------ la porte : tout ce qui tourne avec elle
  var PORTE = [];
  function p(n, u, v, l, h, w, ep, mat, r) { b(n, "porte", [u, v, w], l, h, ep, mat || COULEUR, r); PORTE.push(n); }
  function c(n, u, v, l, h, w, ep, mat, r) { b(n, "chant_f", [u, v, w], l, h, ep, mat, r); PORTE.push(n); }
  p("ame", 415, 1025, 830, 2030, -34, 26);
  [["f", -8], ["d", -42]].forEach(function (s) {   // le cadre et les moulures, sur les deux faces
    var k = s[0], w = s[1], wm = k === "f" ? -8 : -39;
    p("mg" + k, 55, 1025, 110, 2030, w, 8); p("md" + k, 770, 1025, 120, 2030, w, 8);
    p("th" + k, 410, 1980, 600, 120, w, 8); p("tm" + k, 410, 1000, 600, 160, w, 8); p("tb" + k, 410, 110, 600, 200, w, 8);
    [[1080, 1920], [210, 920]].forEach(function (q, i) {
      var m = "mo" + k + i, vm = (q[0] + q[1]) / 2, hm = q[1] - q[0] - 32;
      p(m + "h", 410, q[1] - 8, 600, 16, wm, 5, COULEUR, 4); p(m + "b", 410, q[0] + 8, 600, 16, wm, 5, COULEUR, 4);
      p(m + "g", 118, vm, 16, hm, wm, 5, COULEUR, 4); p(m + "d", 702, vm, 16, hm, wm, 5, COULEUR, 4);
    });
  });
  // Le trou du cylindre, noir derrière les plaques ; les deux béquilles sur plaque (posées un peu de biais dans le modèle : « tourne » les remet d'aplomb)
  p("trou_f", UC, VC - 8, 30, 48, 0, 0.3, NOIR); p("trou_d", UC, VC - 8, 30, 48, -42.3, 0.3, NOIR);
  E.poignee_f = { f: "objet", b: "poignees", k: 0, sur: "porte", en: [705.5, 1020, -2], tourne: [-90, 0, 12] };
  E.poignee_d = { f: "objet", b: "poignees", k: 4, sur: "porte", en: [705.5, 1020, -40], tourne: [-90, 0, 189], ancre: [0.5, 0.5, 1] };
  PORTE.push("poignee_f", "poignee_d");
  // La têtière, ses deux vis, le pêne demi-tour et le pêne dormant (rentré)
  c("tetiere", 21, 1000, 22, 216, 0, 2.6, INOX);
  [1108, 892].forEach(function (v, i) { E["tet_bout" + i] = { f: "disque", sur: "chant_f", en: [21, v, 0], d: 22, ep: 2.6, mat: INOX }; PORTE.push("tet_bout" + i); });
  E.tv_h = { f: "vis", sur: "chant_f", en: [21, 1106, 2.6], d: 4.6, long: 26, mat: VIS }; E.tv_b = { f: "vis", sur: "chant_f", en: [21, 894, 2.6], d: 4.6, long: 26, mat: VIS };
  c("pene", 21, 1042, 11, 22, 0, 14, LAITON, 3); c("dormant", 21, 995, 11, 32, -30, 33, LAITON, 1);
  E.vis_f = { f: "vis", sur: "chant_f", en: [21, VV, 2.6], d: 7, long: 62, mat: VIS };
  PORTE.push("tv_h", "tv_b", "vis_f");
  // Le cylindre en place : l'objet retourné, sa clé dehors ; de l'intérieur on voit son nez, au ras de la plaque
  function cylindre(n, sur, dedans, w, cache) {   // dedans : la clé est du côté de l'intérieur
    E[n] = { f: "objet", b: "cylindre_europeen", k: 0, sur: sur, en: [UC + (dedans ? 1.5 : -1.5), VC - 24.5, w], tourne: [-90, 0, dedans ? 90 : -90], ancre: [0.5, 0, dedans ? 0 : 1] };
    E[n].pivot = [dedans ? -1.5 : 1.5, 24.5, 0]; if (cache) E[n].cache = true; return n;
  }
  PORTE.push(cylindre("cyl_f", "porte", false, 9));
  // Les paumelles
  [250, 1020, 1790].forEach(function (v, i) {
    p("lame" + i, 22, v, 40, 112, 0, 2.5, ACIER, 5); b("lame_c" + i, "porte", [-27, v, 0], 40, 112, 2.5, ACIER, 5);
    E["noeud" + i] = { f: "tube", sur: "porte", en: [-2, v, 0], pts: [[-2, v - 56, 8], [-2, v + 56, 8]], d: 16, mat: ACIER };
    [[-36, 38], [-23, 0], [-36, -38], [32, 38], [19, 0], [32, -38]].forEach(function (d, k) { var n = "pv" + i + k; E[n] = { f: "vis", sur: "porte", en: [d[0], v + d[1], 2.5], d: 8, long: 28, mat: VIS }; if (k > 2) PORTE.push(n); });
  });
  // Le cylindre neuf, une fois la porte refermée : il tourne avec elle
  PORTE.push(cylindre("neuf_f", "porte", true, -53, true));
  PORTE.forEach(function (n) { var e = E[n]; e.pivot = e.sur === "porte" ? [-2 - e.en[0], 0, 8 - (e.en[2] || 0)] : [-8 - e.en[0], 0, -832 - (e.en[2] || 0)]; });

  // ------------------------------------------------------------ ce que l'on prend en main, porte ouverte
  cylindre("ancien", "face_o", true, -53, true); cylindre("neuf", "face_o", true, -53, true);
  cylindre("dehors", "face_o", false, 11, true);      // la clé du côté extérieur
  cylindre("ferme", "porte", true, -53, true);        // la clé, porte fermée
  E.vis_o = { f: "vis", sur: "chant_o", en: [21, VV, 2.6], d: 7, long: 62, mat: VIS, cache: true };
  E.vis_n = { f: "vis", sur: "chant_o", en: [21, VV, 2.6], d: 7, long: 62, mat: VIS, cache: true };
  b("cle_tete", "cle_o", [31, 0, -1.4], 19, 23, 2.8, CLEF, 8); b("cle_lame", "cle_o", [8, 0, -1.2], 34, 8, 2.4, CLEF, 1); E.cle_trou = { f: "disque", sur: "cle_o", en: [35, 0, 1.4], d: 6, ep: 0.2, mat: NOIR };
  var CLE = ["cle_tete", "cle_lame", "cle_trou"]; CLE.forEach(function (n) { E[n].cache = true; E[n].pivot = [0, 0, -E[n].en[2]]; });
  // Les deux cotes, du centre de la vis à chaque extrémité du cylindre
  function cote(n, u0, u1, v) { E[n] = { f: "tube", sur: "chant_o", en: [(u0 + u1) / 2, v, 0], pts: [[u0, v + 5, 6], [u0, v - 5, 6], [u0, v, 6], [u1, v, 6], [u1, v + 5, 6], [u1, v - 5, 6]], d: 2, mat: "mat|#E4572E", cache: true }; }
  cote("c_b", -9, 21, 938); cote("c_a", 21, 51, 938);

  // ------------------------------------------------------------ la console et le matériel
  b("plateau", "dessus", [0, 0, -26], 420, 280, 26, BOIS, 4); b("ceinture", "dessus", [0, -120, -106], 360, 18, 80, BOIS);
  [[-185, -115], [185, -115], [-185, 115], [185, 115]].forEach(function (q, i) { b("pied" + i, "dessus", [q[0], q[1], -800], 34, 34, 774, BOIS, 3); });
  E.neuf_pose = { f: "objet", b: "cylindre_europeen", k: 0, sur: "dessus", en: [40, -40], tourne: [0, 0, 14] };
  E.ancien_pose = { f: "objet", b: "cylindre_europeen", k: 0, sur: "dessus", en: [-80, 10], tourne: [0, 0, -10], cache: true };
  E.vis_posee = { f: "objet", b: "cylindre_europeen", k: 1, sur: "dessus", en: [-70, -60], tourne: [0, 0, 20], cache: true };

  // ------------------------------------------------------------ les gestes
  function porte(angle, duree, dit) { var g = { g: "changer", quoi: PORTE, penche: [0, -angle, 0], duree: duree }; if (dit) g.dit = dit; return g; }
  function voir(n) { return { g: "montrer", quoi: n, ensemble: true, de: [0, 0, 0], duree: 0.02 }; }
  function oter(n) { return { g: "retirer", quoi: n, vers: [0, 0, 0], duree: 0.02 }; }
  // La clé tourne : l'objet entier pivote, son corps en retrait derrière la plaque ; le nez que l'on voit est celui de l'autre cylindre, immobile.
  function cle(n, angle, duree, dit) { var g = { g: "changer", quoi: n, pos: [0, 0, n === "dehors" ? 3 : -3], penche: [0, 0, angle], duree: duree }; if (dit) g.dit = dit; return g; }
  function pene(sorti) { return { g: "changer", quoi: "dormant", pos: sorti ? [-20.7, 0, 7.5] : [0, 0, 0], duree: 0.5 }; }   // le long de la porte ouverte
  var TV = "tournevis_cruciforme";
  Film.definir("cylindre-serrure", {
    titre: "Changer un cylindre de serrure",
    lieu: { sorte: "piece", larg: 6400, mur: "mur|#E2DACB", sol: "parquet", supports: SUP },
    elements: E,
    etapes: [
      { titre: "Mesurer", gestes: [
        { g: "cadre", vers: [120, 900, 150], large: 1400, az: -20, el: 10 },
        porte(OUVERTE, 2, "Ouvre la porte."),
        oter("vis_f"), voir("vis_o"),
        { g: "cadre", sur: "chant_o", vers: [16, 960, 0], large: 170, az: -14, el: 8 },
        { g: "controler", avec: "metre", sur: "chant_o", en: [181, 918, 3], angle: 0, voyant: "c_b", duree: 3.4, dit: "Mesure du centre de la vis à chaque extrémité du cylindre." },
        { g: "attendre", duree: 0.3 },
        { g: "cadre", sur: "chant_o", vers: [24, 958, 0], large: 165, az: -14, el: 8 },
        { g: "controler", avec: "metre", sur: "chant_o", en: [211, 918, 3], angle: 0, voyant: "c_a", duree: 3.8, dit: "Note A côté extérieur et B côté intérieur." }
      ] },
      { titre: "Dévisser", gestes: [
        { g: "cadre", sur: "chant_o", vers: [30, 960, 30], large: 170, az: -12, el: 10 },
        { g: "devisser", quoi: "vis_o", avec: TV, duree: 4, dit: "Sur la tranche de la porte, retire la longue vis face au cylindre." },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", vers: [735, 805, 185], large: 180, az: -14, el: 32 },
        { g: "poser", quoi: "vis_posee", de: [-40, -40, 110], duree: 1.6, dit: "Pose-la à part." },
        { g: "attendre", duree: 1.4 }
      ] },
      { titre: "Sortir l'ancien", gestes: [
        { g: "cadre", sur: "face_o", vers: [768, 972, 20], large: 130, az: -42, el: 14 },
        { g: "changer", quoi: CLE, penche: [-13, 0, 0], duree: 0.02 },
        { g: "poser", quoi: CLE, ensemble: true, de: [90, 0, 0], duree: 2, dit: "Insère la clé et tourne très légèrement, environ 10 à 15 degrés." },
        voir("ancien"), cle("ancien", -13, 0.02), oter(CLE),
        cle("ancien", 0, 3),
        { g: "attendre", duree: 0.6 },
        { g: "cadre", sur: "face_o", vers: [768, 968, 50], large: 170, az: -38, el: 16 },
        oter("cyl_f"),
        { g: "changer", quoi: "ancien", pos: [0, 0, 115], duree: 5, dit: "Quand la came s'aligne avec le corps, pousse depuis l'autre côté et tire le cylindre." },
        { g: "attendre", duree: 2 },
        { g: "retirer", quoi: "ancien", vers: [-60, -20, 160], duree: 0.8 },
        { g: "cadre", vers: [735, 805, 185], large: 180, az: -14, el: 32 },
        { g: "poser", quoi: "ancien_pose", de: [-60, -20, 120], duree: 1.4 },
        { g: "attendre", duree: 0.8 }
      ] },
      { titre: "Poser le neuf", gestes: [
        { g: "cadre", vers: [785, 815, 190], large: 170, az: -12, el: 30 },
        { g: "retirer", quoi: "neuf_pose", vers: [-60, -40, 150], duree: 1.6, dit: "Même manœuvre avec la nouvelle clé, côté A dehors." },
        { g: "cadre", sur: "face_o", vers: [768, 968, 50], large: 170, az: -38, el: 16 },
        { g: "poser", quoi: "neuf", de: [-20, 0, 190], jusqu: [0, 0, 115], duree: 1.6 },
        { g: "changer", quoi: "neuf", pos: [0, 0, -3], duree: 4.4 },
        voir("cyl_f"),
        cle("neuf", -13, 1.6), { g: "attendre", duree: 0.8 },
        { g: "cadre", sur: "chant_o", vers: [30, 960, 30], large: 170, az: -14, el: 10 }, oter("vis_posee"),
        { g: "visser", quoi: "vis_n", avec: TV, duree: 4, dit: "Engage la vis : elle doit entrer sans résistance. Revisse sans forcer." },
        { g: "attendre", duree: 0.6 }
      ] },
      { titre: "Tester", gestes: [
        { g: "cadre", sur: "face_o", vers: [796, 985, 0], large: 270, az: -26, el: 10 },
        cle("neuf", -120, 1, "Porte ouverte, verrouille et déverrouille plusieurs fois des deux côtés."), pene(true), cle("neuf", -180, 0.6),
        cle("neuf", -120, 0.6), pene(false), cle("neuf", 0, 1),
        { g: "cadre", sur: "face_o", vers: [796, 985, -40], large: 270, az: 64, el: 10 },
        voir("dehors"), oter("cyl_f"), { g: "changer", quoi: "neuf", pos: [0, 0, 1], duree: 0.02 },
        cle("dehors", 120, 1, "Essaie chaque clé."), pene(true), cle("dehors", 180, 0.6),
        cle("dehors", 120, 0.6), pene(false), cle("dehors", 0, 1),
        { g: "cadre", vers: [100, 940, 100], large: 1300, az: -18, el: 9 },
        voir("cyl_f"), voir("neuf_f"), oter(["dehors", "neuf"]), oter("vis_n"), voir("vis_f"),
        porte(0, 2.2, "Puis porte fermée, quelqu'un à l'intérieur."),
        voir("ferme"), cle("ferme", 0, 0.02), oter("neuf_f"),
        { g: "cadre", vers: [335, 975, 60], large: 170, az: -26, el: 10 },
        { g: "attendre", duree: 0.4 }, cle("ferme", -180, 3), { g: "attendre", duree: 1.6 }
      ] }
    ]
  });
})();
