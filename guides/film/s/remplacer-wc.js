// Film du tutoriel « Remplacer un WC ». Langage : docs/films-tutoriels.md.
(function () {
  // Le modèle de WC est d'un seul bloc : son réservoir est aplati (etire) au niveau de la cuvette, et un réservoir à part
  // (quatre parois, fond, couvercle, bouton, mécanisme) se dépose et se pose. V1, V2 : l'ancien et le neuf, depuis le devant.
  var V1 = 575, V2 = 660, CERA = "ceramique|#D6D7D9", T1 = 845, T2 = 883, E = {};
  function pied(V, m, de, a) {   // le tour du pied au sol, du fond à gauche au fond à droite, à m millimètres du pied
    var g = [[-58, 296], [-84, 280], [-98, 225], [-103, 60], [-100, -20], [-89, -85], [-66, -143], [-34, -178], [0, -187]], l = [];
    g.forEach(function (p) { l.push([p[0] * (1 + m / 100), V + p[1] + (p[1] < 0 ? m * p[1] / 187 : 0), 3]); });
    l = l.concat(l.slice(0, -1).reverse().map(function (p) { return [-p[0], p[1], 3]; }));   // 17 points : 0 au fond à gauche, 8 devant, 16 au fond à droite
    return de == null ? l : de < a ? l.slice(de, a + 1) : l.slice(a, de + 1).reverse();
  }
  function reservoir(p, v, h) {
    E[p + "fond"] = { f: "boite", en: [0, v, 402], l: 350, h: h - 6, ep: 12, mat: CERA };
    E[p + "av"] = { f: "boite", en: [0, v - h / 2 + 7, 402], l: 356, h: 14, ep: 355, r: 6, mat: CERA };
    E[p + "ar"] = { f: "boite", en: [0, v + h / 2 - 7, 402], l: 356, h: 14, ep: 355, r: 6, mat: CERA };
    E[p + "g"] = { f: "boite", en: [-171, v, 402], l: 14, h: h, ep: 355, r: 6, mat: CERA };
    E[p + "d"] = { f: "boite", en: [171, v, 402], l: 14, h: h, ep: 355, r: 6, mat: CERA };
    E[p + "fl"] = { f: "objet", b: "flotteur", k: 0, ech: 0.75, en: [-116, v, 414] };
    E[p + "col"] = { f: "tour", en: [24, v, 414], mat: "plastique|#EDEDE8", profil: [[46, 0], [46, 44], [31, 54], [31, 150], [25, 156], [25, 205], [9, 210], [9, 330], [0, 331]] };
    E[p + "couv"] = { f: "boite", en: [0, v - 2, 757], l: 380, h: h + 18, ep: 32, r: 13, mat: CERA };
    E[p + "bout"] = { f: "tour", en: [0, v, 789], mat: "inox|#DADDE0", profil: [[23, 0], [23, 5], [19, 8], [0, 9]] };
    return ["fond", "av", "ar", "g", "d", "fl", "col", "couv", "bout"].map(function (x) { return p + x; });
  }
  function cuvette(p, V) {
    E[p + "bol"] = { f: "objet", b: "pack_wc", tourne: [0, 0, 7.5], en: [-5, V], etire: { axe: [0, 0, 1], de: 0.501, a: 1 } };
    [["og", -112], ["od", 112]].forEach(function (o) { E[p + o[0]] = { f: "tour", en: [o[1], V + 50, 0], mat: CERA, profil: [[25, 0], [25, 10], [20, 15], [0, 15]] }; });
    E[p + "trou"] = { f: "zone", rond: true, net: true, fait: true, en: [0, V - 112, 402], l: 262, h: 330, mat: "ceramique|#83888A" };
    E[p + "pl1"] = { f: "zone", rond: true, net: true, fait: true, en: [0, V - 100, 401], l: 368, h: 456, mat: CERA };
    E[p + "pl2"] = { f: "boite", en: [0, V + 108, 399.6], l: 344, h: 216, ep: 1.6, mat: CERA };
    E[p + "pl3"] = { f: "zone", rond: true, net: true, fait: true, en: [0, V + 165, 401.4], l: 318, h: 296, mat: CERA };
    E[p + "eau"] = { f: "zone", rond: true, net: true, fait: true, en: [0, V - 100, 403], l: 150, h: 196, mat: "laque|#8FA6AB" };
    E[p + "sortie"] = { f: "disque", en: [24, V + 223, 401.3], d: 62, ep: 0.8, mat: "mat|#2A2B2D" };
    return ["bol", "og", "od", "pl2", "sortie", "pl1", "pl3", "trou", "eau"].map(function (x) { return p + x; });
  }
  function pivote(l, u, v) { l.forEach(function (n) { E[n].pivot = [u - E[n].en[0], v - E[n].en[1], 0]; }); }

  var BOL1 = cuvette("a_", V1), RES1 = reservoir("ra_", T1, 280), BOL2 = cuvette("n_", V2), RES2 = reservoir("rn_", T2, 210);
  E.a_abat = { f: "objet", b: "pack_wc", tourne: [0, 0, 7.5], en: [-5, V1], etire: { axe: [0, 0, 1], de: 0.5665, a: 1 } };   // l'abattant fermé, jusqu'à ce qu'on l'ouvre
  E.a_lid = { f: "disque", cache: true, sur: "mur", en: [0, 592, 300], d: 366, ep: 16, mat: "plastique|#F3F3F0" };
  pivote(BOL1, 0, V1 + 200); BOL1.push("a_lid");
  ["n_trou", "n_eau", "n_pl1", "n_pl3"].forEach(function (n) { E[n].fait = false; });
  BOL2.forEach(function (n) { if (E[n].f !== "zone") E[n].cache = true; });
  E.a_eauh = { f: "zone", net: true, fait: true, en: [0, T1, 640], l: 326, h: 250, mat: "laque|#8FA6AB" };
  E.a_eaub = { f: "zone", net: true, fait: true, en: [0, T1, 446], l: 326, h: 250, mat: "laque|#8FA6AB" };
  E.n_niv = { f: "zone", net: true, en: [0, T2, 440], l: 326, h: 180, mat: "laque|#8FA6AB" };
  E.n_abat = { f: "objet", b: "pack_wc", cache: true, tourne: [0, 0, 7.5], en: [-5, V2], etire: { axe: [0, 0, 1], de: 0.5665, a: 1 } };
  // Le mur : l'évacuation et l'ancienne pipe, la pipe neuve, le tampon ; à gauche le robinet d'arrêt et son flexible.
  E.bride = { f: "tour", sur: "mur", en: [0, 190, 0], mat: "plastique|#A3A6A8", dedans: "plastique|#6E7072", profil: [[57, 0], [57, 13], [51, 14], [51, 0]] };
  E.noir = { f: "disque", sur: "mur", en: [0, 190, 0.6], d: 101, ep: 0.8, mat: "mat|#1E1D1B" };
  E.pipe1 = { f: "tour", sur: "mur", en: [0, 190, 0], mat: "plastique|#B9B7AE", dedans: "mat|#2B2A27", profil: [[49, 3], [49, 60], [57, 62], [57, 135], [57, 135], [52, 135], [52, 135], [52, 64], [44, 62], [44, 4]] };
  E.crasse = { f: "zone", sur: "mur", rond: true, net: true, fait: true, en: [0, 190, 11], l: 101, h: 101, mat: "mat|#6B5E4A" };
  E.tampon = { f: "objet", b: "sac_poubelle", ech: 0.29, sur: "mur", en: [0, 190, 96] };
  E.pipe2 = { f: "objet", b: "pipe_wc", sur: "mur", centre: false, tourne: [0, 90, 0], en: [-57, 160, 118] };
  E.rosace = { f: "tour", sur: "mur", en: [-331, 235, 0], profil: [[27, 0], [27, 2], [19, 8], [9, 10]], mat: "inox|#D5D9DC" };
  E.tuyau = { f: "tour", sur: "mur", en: [-331, 235, 0], profil: [[8, 0], [8, 9], [11, 10], [12.8, 12], [12.8, 33.5]], mat: "laiton|#C98A4B" };
  E.ecrou = { f: "objet", sur: "mur", b: "raccord_compression", k: 0, centre: false, tourne: [0, 90, 0], en: [-345.2, 231.7, 15] };
  E.robinet = { f: "objet", sur: "mur", b: "robinet_equerre", centre: false, tourne: [-90, 0, -90], en: [-343.5, 223, 67.5] };
  E.manchon = { f: "tour", sur: "mur", en: [-331, 235, 0], mat: "inox|#CFD3D6", profil: [[12, 41], [13.6, 42.2], [13.6, 58], [12.6, 60], [10.5, 60.5]] };
  E.moyeu = { f: "tour", sur: "joue", en: [80, 235, 0], mat: "inox|#CFD3D6", profil: [[10, -4], [10, 6], [8, 8], [0, 8]] };
  E.levier = { f: "boite", sur: "joue", en: [80, 253, 1], l: 12, h: 50, ep: 5, r: 2, mat: "inox|#CFD3D6", pivot: [0, -18, 0] };
  E.entree1 = { f: "tube", sur: "mur", pts: [[-194, 432, 71], [-172, 432, 71]], d: 27, mat: "plastique|#F2F2EE" };
  E.entree2 = { f: "tube", sur: "mur", pts: [[-194, 432, 71], [-172, 432, 71]], d: 27, mat: "plastique|#F2F2EE" };
  E.flex1 = { f: "objet", sur: "mur", b: "flexibles", k: 0, centre: false, tourne: [0, 0, 66.5], en: [-292, 371.3, 62.7] };
  E.flex2 = { f: "objet", sur: "mur", b: "flexibles", k: 0, centre: false, tourne: [0, 0, 66.5], en: [-292, 371.3, 62.7] };
  // Au sol : les vis, le vieux silicone, les tracés, les trous, les chevilles, le cordon neuf.
  [["g", -112], ["d", 112]].forEach(function (c) {
    E["vis1" + c[0]] = { f: "objet", b: "bouchon_laiton", ech: 0.75, tourne: [180, 0, 0], en: [c[1], V1 + 50, 14] };
    E["croix" + c[0]] = { f: "trait", pts: [[c[1] - 12, V2 + 50], [c[1] + 12, V2 + 50]], l: 2, couleur: "#3A3F48" };
    E["croiv" + c[0]] = { f: "trait", pts: [[c[1], V2 + 38], [c[1], V2 + 62]], l: 2, couleur: "#3A3F48" };
    E["trou" + c[0]] = { f: "trou", en: [c[1], V2 + 50], d: 11, eclat: 1 };
    E["chev" + c[0]] = { f: "cheville", en: [c[1], V2 + 50], d: 10, long: 45, mat: "plastique|#9A9FA3" };
    E["bague" + c[0]] = { f: "tour", en: [c[1], V2 + 50, 15], mat: "plastique|#F5F5F2", profil: [[12, 0], [12, 3], [6, 5], [0, 5]] };
    E["vis2" + c[0]] = { f: "objet", b: "bouchon_laiton", ech: 0.75, tourne: [180, 0, 0], en: [c[1], V2 + 50, 18] };
    E["ec1" + c[0]] = { f: "objet", b: "bouchon_laiton", ech: 1.1, en: [c[1] * 1.44, T1 - 45, 384] };
    E["ec2" + c[0]] = { f: "objet", b: "bouchon_laiton", ech: 1.1, en: [c[1] * 1.44, T2 + 2, 384] };

  });
  E.sil1 = { f: "cordon", fait: true, pts: pied(V1, 4), d: 9, mat: "plastique|#CFC7B2" };
  E.contour = { f: "trait", pts: pied(V2, 5, 12, 2), l: 2.4, couleur: "#3A3F48" };
  E.contour2 = { f: "trait", pts: pied(V2, 5, 12, 14), l: 2.4, couleur: "#3A3F48" };
  E.sil2 = { f: "cordon", pts: pied(V2, 4, 12, 1), d: 11, mat: "plastique|#FBFBF9" };
  E.sil3 = { f: "cordon", pts: pied(V2, 4, 12, 15), d: 9, mat: "plastique|#FBFBF9" };
  E.cale = { f: "objet", b: "cales_parquet", k: 0, ech: 0.6, en: [-92, V2 - 120] };
  E.gros_joint = { f: "tour", en: [24, T2, 400], mat: "plastique|#26272A", profil: [[30, 0], [44, 0], [44, 20], [40, 24], [30, 24], [30, 0]] };
  // Le matériel et les outils, posés à droite.
  E.serp = { f: "objet", b: "serpilliere", ech: 0.62, en: [-470, 600] };
  E.bassine = { f: "objet", b: "bassine", ech: 0.62, en: [-345, 860] };
  E.seau = { f: "objet", b: "seau", la: true, en: [470, 640], pivot: [-150, 0, 270] };
  E.verse = { f: "jet", en: [0, 480, 0], d: 44, mat: "laque|#A9CBD6", pts: [[104, 480, 655], [44, 480, 590], [4, 480, 405]] };
  E.pipe_sol = { f: "objet", b: "pipe_wc", en: [520, 230] };
  E.silic_sol = { f: "objet", b: "silicone", k: 0, en: [1040, 170] };
  E.flex_sol = { f: "objet", b: "flexibles", k: 0, en: [720, 90] };
  E.chev_sol = { f: "objet", b: "chevilles", k: 0, en: [900, 170] };
  E.savon = { f: "objet", b: "liquide_vaisselle", k: 0, en: [900, 330] };
  E.gant_g = { f: "objet", b: "gants_jetables", k: 0, en: [560, -70] };
  E.gant_d = { f: "objet", b: "gants_jetables", k: 1, en: [720, -100] };
  E.spray = { f: "objet", b: "spray_desinfectant", en: [780, 330] };
  E.sac = { f: "objet", b: "sac_dechets", en: [1440, 780] };
  E.aspi = { f: "objet", b: "aspirateur_main", ech: 0.8, en: [285, 560] };
  E.ep_eau = { f: "objet", b: "eponge", ech: 0.6, tourne: [0, 0, 90], en: [118, T1 - 70, 440] };
  E.papier = { f: "boite", sur: "mur", en: [-290, 262, 94], l: 70, h: 46, ep: 1.5, mat: "papier|#FFFFFF" };

  // Les outils tenus par leurs mors.
  E.cle_f = { f: "objet", b: "cle_molette", ancre: [0.5, 0.903, 0.5], a: -15, en: [-331, 922, 263] };
  E.cle_1 = { f: "objet", b: "cle_molette", ancre: [0.5, 0.903, 0.5], a: -35, en: [-161, T1 - 45, 382] };
  E.cle_2 = { f: "objet", b: "cle_molette", ancre: [0.5, 0.903, 0.5], a: -100, en: [-161, T2 + 2, 382] };
  E.cle_v1 = { f: "objet", b: "cle_molette", ancre: [0.5, 0.903, 0.5], a: -110, en: [-112, V1 + 50, 21] };
  E.cle_v2 = { f: "objet", b: "cle_molette", ancre: [0.5, 0.903, 0.5], a: -40, en: [-112, V2 + 50, 25] };

  var STB = [830, 60, 0], STR = [1180, -450, -402];   // le WC neuf, au départ : la cuvette et le réservoir côte à côte
  Film.definir("remplacer-wc", {
    titre: "Remplacer un WC",
    lieu: { sorte: "piece", sur: "sol", mur: "mur|#DCE3DE", sol: "carrelage|#C9C4BA", supports: { joue: { o: [-363, 0, 0], u: [0, -1, 0], v: [0, 0, 1], vue: [-60, 12] } } },
    elements: E,
    etapes: [
      { titre: "Mesurer avant d'acheter", gestes: [
        { g: "lever", quoi: "a_abat", de: -346.4, duree: 0.02 },
        { g: "lever", quoi: "a_bol", de: -398.7, duree: 0.02 },
        { g: "lever", quoi: "n_bol", de: -398.7, duree: 0.02 },
        { g: "lever", quoi: "n_abat", de: -346.4, duree: 0.02 },
        { g: "poser", quoi: BOL2.slice(0, 5), ensemble: true, de: [0, 0, 0], jusqu: STB, duree: 0.02 },
        { g: "changer", quoi: BOL2.slice(5, 8), pos: STB, duree: 0.02 },
        { g: "poser", quoi: ["n_pl1", "n_pl3", "n_trou"], ensemble: true, duree: 0.02 },
        { g: "poser", quoi: RES2, ensemble: true, de: [0, 0, 0], jusqu: STR, duree: 0.02 },
        { g: "cadre", vers: [330, 560, 330], large: 2000, el: 24 },
        { g: "attendre", duree: 2.6 },
        { g: "cadre", sur: "mur", vers: [-60, 175, 110], large: 520, az: -66, el: 14 },
        { g: "controler", avec: "metre", sur: "mur", en: [-85, 95, 70], angle: 90, long: 190, duree: 3, dit: "Mesure la hauteur du sol fini au centre du tuyau d'évacuation." },
        { g: "attendre", duree: 0.1 },
        { g: "controler", avec: "metre", en: [-78, 936, 205], angle: 90, long: 130, duree: 3, dit: "Mesure la distance entre le mur et la sortie de la cuvette." },
        { g: "cadre", vers: [20, 250, 150], large: 1250, el: 38 },
        { g: "controler", avec: "metre", en: [0, 20, 5], angle: 90, long: 720, duree: 2.4, dit: "Mesure la largeur disponible et la place devant." }
      ] },
      { titre: "Couper l'eau et vider", gestes: [
        { g: "cadre", sur: "mur", vers: [-331, 260, 70], large: 330, az: -62, el: 14 },
        { g: "changer", quoi: "levier", penche: [0, 0, 90], duree: 2, dit: "Ferme le robinet d'arrêt du WC et tire la chasse." },
        { g: "cadre", vers: [0, T1, 760], large: 760, el: 42 },
        { g: "changer", quoi: "ra_bout", pos: [0, 0, -7], duree: 0.6 },
        { g: "changer", quoi: "a_eauh", alpha: 0, duree: 1 },
        { g: "changer", quoi: "ra_bout", pos: [0, 0, 0], duree: 0.4 },
        { g: "changer", quoi: ["ra_couv", "ra_bout"], pos: [-420, -120, 260], duree: 1.6 },
        { g: "changer", quoi: ["ra_couv", "ra_bout"], alpha: 0, duree: 0.2 },
        { g: "cadre", vers: [0, T1, 640], large: 700, el: 62 },
        { g: "poser", quoi: "ep_eau", de: [0, 0, 420], duree: 1.4, dit: "Éponge ce qui reste dans le réservoir." },
        { g: "changer", quoi: "a_eaub", alpha: 0.5, duree: 0.1 },
        { g: "changer", quoi: "ep_eau", pos: [0, 130, 0], duree: 1.4 },
        { g: "changer", quoi: "a_eaub", alpha: 0, duree: 0.6 },
        { g: "changer", quoi: "ep_eau", pos: [0, 0, 0], duree: 1.4 },
        { g: "retirer", quoi: "ep_eau", vers: [0, 70, 420], duree: 1.2 },
        { g: "cadre", vers: [120, 480, 420], large: 1150, el: 40 },
        { g: "montrer", quoi: "a_lid", de: [0, 0, 0], duree: 0.02 },
        { g: "changer", quoi: "a_abat", alpha: 0, duree: 0.8 },
        { g: "changer", quoi: "seau", pos: [-210, -160, 400], duree: 1.8, dit: "Verse un seau d'eau d'un coup dans la cuvette, puis finis à l'éponge." },
        { g: "changer", quoi: "seau", penche: [0, -96, 0], duree: 1 },
        { g: "couler", quoi: "verse", duree: 2.6 },
        { g: "changer", quoi: "seau", penche: [0, 0, 0], duree: 0.8 },
        { g: "changer", quoi: "seau", pos: [0, 0, 0], duree: 1.4 },
        { g: "essuyer", quoi: "a_eau", retire: true, forme: "cercles", duree: 2 },
        { g: "attendre", duree: 0.2 },
        { g: "changer", quoi: "spray", pos: [-560, -110, 420], duree: 1.4, dit: "Désinfecte la cuvette et le sol autour, et laisse agir." },
        { g: "changer", quoi: "spray", pos: [-520, -180, 330], duree: 1 },
        { g: "changer", quoi: "spray", pos: [0, 0, 0], duree: 1.2 },
        { g: "cadre", vers: [-200, 860, 270], large: 620, el: 30 },
        { g: "poser", quoi: ["serp", "bassine"], ensemble: true, de: [-260, -300, 100], duree: 1.4 },
        { g: "poser", quoi: "cle_f", de: [60, -200, 50], duree: 1.4, dit: "Dévisse le flexible, bassine dessous." },
        { g: "tourner", quoi: "cle_f", angle: 60, duree: 2.2 },
        { g: "retirer", quoi: "cle_f", vers: [80, -220, 80], duree: 1 },
        { g: "retirer", quoi: "flex1", vers: [-80, 60, 260], duree: 1.6 }
      ] },
      { titre: "Déposer l'ancien WC", gestes: [
        { g: "cadre", vers: [-150, T1 - 60, 400], large: 480, az: -52, el: -14 },
        { g: "poser", quoi: "cle_1", de: [-120, -160, -30], duree: 1.4, dit: "Dévisse les deux écrous sous le réservoir et soulève-le." },
        { g: "tourner", quoi: "cle_1", angle: -55, duree: 2.2 },
        { g: "retirer", quoi: "cle_1", vers: [-120, -160, -30], duree: 1 },
        { g: "retirer", quoi: "ec1g", vers: [0, -60, -120], duree: 0.8 },
        { g: "retirer", quoi: "ec1d", vers: [0, 0, -100], duree: 0.1 },
        { g: "cadre", vers: [-60, 640, 420], large: 1500, el: 30 },
        { g: "changer", quoi: RES1.slice(0, 7).concat("entree1"), depl: [0, 0, 190], duree: 1.6 },
        { g: "changer", quoi: RES1.slice(0, 7).concat("entree1"), depl: [-520, -300, 20], alpha: 0, duree: 1.2 },
        { g: "cadre", vers: [-40, V1 - 40, 60], large: 620, az: -30, el: 34 },
        { g: "couper", pts: pied(V1, 7, 2, 11), avec: "cutter", duree: 4, dit: "Coupe le silicone au pied de la cuvette." },
        { g: "attendre", duree: 0.2 },
        { g: "changer", quoi: "sil1", alpha: 0, duree: 0.4 },
        { g: "retirer", quoi: "vis1d", vers: [0, 0, 0], duree: 0.05 },
        { g: "poser", quoi: "cle_v1", de: [-120, -120, 60], duree: 1.2, dit: "Dévisse les fixations au sol." },
        { g: "tourner", quoi: "cle_v1", angle: 70, duree: 2 },
        { g: "retirer", quoi: "cle_v1", vers: [-120, -120, 60], duree: 0.8 },
        { g: "retirer", quoi: "vis1g", vers: [-60, -60, 90], duree: 0.8 },
        { g: "cadre", vers: [-40, 480, 220], large: 1400, el: 34 },
        { g: "changer", quoi: BOL1, penche: [0, 0, 9], duree: 1, dit: "Fais pivoter doucement la cuvette, puis tire-la vers toi." },
        { g: "changer", quoi: BOL1, penche: [0, 0, -7], duree: 1 },
        { g: "changer", quoi: BOL1, penche: [0, 0, 0], pos: [0, -430, 0], duree: 2 },
        { g: "changer", quoi: BOL1, depl: [-500, -300, 120], alpha: 0, duree: 1.2 },
        { g: "cadre", sur: "mur", vers: [0, 190, 90], large: 480, az: -34, el: 14 },
        { g: "poser", quoi: "tampon", de: [-60, 40, 200], duree: 1.8, dit: "Bouche le tuyau avec un chiffon emballé, assez gros pour ne pas glisser dedans." }
      ] },
      { titre: "Nettoyer et présenter", gestes: [
        { g: "cadre", sur: "mur", vers: [0, 190, 80], large: 440, az: -34, el: 14 },
        { g: "retirer", quoi: "tampon", vers: [-60, 40, 220], duree: 0.8 },
        { g: "retirer", quoi: "pipe1", vers: [-40, -20, 260], duree: 1.6, dit: "Retire l'ancienne pipe, nettoie l'intérieur du tuyau sur 5 cm." },
        { g: "essuyer", quoi: "crasse", avec: "chiffon", forme: "cercles", retire: true, duree: 2.4 },
        { g: "attendre", duree: 0.2 },
        { g: "retirer", quoi: "pipe_sol", vers: [-200, 200, 200], duree: 0.3 },
        { g: "poser", quoi: "pipe2", de: [0, 0, 240], duree: 2, dit: "Emboîte la pipe neuve à blanc, puis avance la cuvette dedans." },
        { g: "cadre", vers: [260, 480, 240], large: 1650, el: 32 },
        { g: "changer", quoi: BOL2.slice(0, 8), pos: [0, -420, 0], duree: 2 },
        { g: "changer", quoi: BOL2.slice(0, 8), pos: [0, 0, 0], duree: 2 },
        { g: "cadre", vers: [0, V2 - 60, 390], large: 760, el: 36 },
        { g: "controler", avec: "niveau", en: [0, V2 - 110, 402], angle: 0, duree: 2, garde: true, dit: "Pose le niveau en travers et en long, cale si besoin." },
        { g: "controler", avec: "niveau", en: [0, V2 - 60, 402], angle: 90, duree: 2 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", vers: [-40, V2 - 40, 40], large: 640, az: -30, el: 36 },
        { g: "poser", quoi: "cale", de: [-90, -60, 0], duree: 1.2 },
        { g: "tracer", quoi: "contour", duree: 4, dit: "Trace le contour du pied et le centre des trous." },
        { g: "montrer", quoi: ["contour2", "croixg", "croivg", "croixd", "croivd"], ensemble: true, duree: 0.1 },
        { g: "attendre", duree: 0.8 }
      ] },
      { titre: "Percer et fixer", gestes: [
        { g: "cadre", vers: [120, 480, 240], large: 1500, el: 36 },
        { g: "retirer", quoi: "cale", vers: [-60, -40, 0], duree: 0.4 },
        { g: "changer", quoi: BOL2.slice(0, 8), pos: [0, -420, 0], duree: 1.4, dit: "Retire la cuvette et vérifie qu'aucun tuyau ne passe sous les repères." },
        { g: "changer", quoi: BOL2.slice(0, 8), pos: STB, duree: 1.4 },
        { g: "cadre", vers: [0, V2 + 40, 60], large: 620, el: 36 },
        { g: "percer", quoi: ["troug", "troud"], avec: "perceuse", prof: 55, duree: 2.4, dit: "Perce le carrelage sans percussion, puis le béton, au diamètre de la notice." },
        { g: "attendre", duree: 0.2 },
        { g: "poser", quoi: "aspi", de: [260, -200, 80], duree: 1.2, dit: "Aspire les trous et enfonce les chevilles." },
        { g: "retirer", quoi: "chev_sol", vers: [-200, 200, 100], duree: 0.3 },
        { g: "enfoncer", quoi: ["chevg", "chevd"], coups: 2 },
        { g: "attendre", duree: 0.2 },
        { g: "retirer", quoi: "aspi", vers: [260, -200, 80], duree: 0.8 },
        { g: "changer", quoi: "savon", pos: [-815, 360, 170], duree: 1.2, dit: "Mouille ou savonne le joint de la pipe." },
        { g: "attendre", duree: 1 },
        { g: "changer", quoi: "savon", pos: [0, 0, 0], duree: 1.2 },
        { g: "cadre", vers: [200, 520, 240], large: 1500, el: 34 },
        { g: "changer", quoi: BOL2.slice(0, 8), pos: [0, -420, 0], duree: 1.6 },
        { g: "changer", quoi: BOL2.slice(0, 8), pos: [0, 0, 0], duree: 1.8, dit: "Avance la cuvette jusqu'au fond de la pipe et pose les vis avec leurs bagues." },
        { g: "cadre", vers: [-70, V2 + 20, 60], large: 480, az: -40, el: 30 },
        { g: "poser", quoi: ["bagueg", "bagued"], ensemble: true, de: [-40, -40, 80], duree: 1 },
        { g: "poser", quoi: ["vis2g", "vis2d"], ensemble: true, de: [-40, -40, 80], duree: 1 },
        { g: "poser", quoi: "cle_v2", de: [-120, -120, 60], duree: 1.2, dit: "Serre en alternant, à la main puis d'un quart de tour." },
        { g: "tourner", quoi: "cle_v2", angle: -90, duree: 2.4 },
        { g: "retirer", quoi: "cle_v2", vers: [-120, -120, 60], duree: 0.8 }
      ] },
      { titre: "Monter le réservoir", gestes: [
        { g: "cadre", vers: [60, T2 - 40, 430], large: 760, el: 40 },
        { g: "poser", quoi: "gros_joint", de: [-120, -160, 160], duree: 1.8, dit: "Pose le gros joint bien centré." },
        { g: "cadre", vers: [260, 640, 420], large: 1700, el: 30 },
        { g: "changer", quoi: RES2, pos: [0, 0, 260], duree: 2.2, dit: "Descends le réservoir avec ses vis et leurs rondelles de caoutchouc." },
        { g: "changer", quoi: RES2, pos: [0, 0, 0], duree: 2 },
        { g: "cadre", vers: [-150, T2 - 20, 400], large: 480, az: -52, el: -14 },
        { g: "montrer", quoi: ["ec2g", "ec2d"], ensemble: true, de: [0, 0, -40], duree: 0.8 },
        { g: "poser", quoi: "cle_2", de: [-120, -160, -30], duree: 1.4, dit: "Serre les deux écrous en alternant, à la main d'abord." },
        { g: "tourner", quoi: "cle_2", angle: 60, duree: 2.2 },
        { g: "retirer", quoi: "cle_2", vers: [-120, -160, -30], duree: 1 },
        { g: "cadre", vers: [-240, 900, 320], large: 460, el: 24 },
        { g: "retirer", quoi: "flex_sol", vers: [-200, 200, 200], duree: 0.2 },
        { g: "poser", quoi: ["flex2", "entree2"], ensemble: true, de: [-80, 60, 200], duree: 1.6 },
        { g: "poser", quoi: "cle_f", de: [60, -200, 50], duree: 1.4, dit: "Raccorde le flexible avec son joint neuf, à la main puis un quart de tour." },
        { g: "tourner", quoi: "cle_f", angle: -90, duree: 2.2 },
        { g: "retirer", quoi: "cle_f", vers: [80, -220, 80], duree: 1 }
      ] },
      { titre: "Mettre en eau et finir", gestes: [
        { g: "cadre", sur: "mur", vers: [-331, 260, 70], large: 330, az: -62, el: 14 },
        { g: "changer", quoi: "levier", penche: [0, 0, 0], duree: 2, dit: "Ouvre l'arrivée et règle la hauteur d'eau au repère du mécanisme." },
        { g: "cadre", vers: [0, T2, 640], large: 760, el: 56 },
        { g: "changer", quoi: ["rn_couv", "rn_bout"], pos: [0, -330, 60], duree: 1.2 },
        { g: "changer", quoi: ["rn_couv", "rn_bout"], pos: [0, -330, -353], duree: 1.2 },
        { g: "poser", quoi: "n_niv", duree: 0.4 },
        { g: "changer", quoi: "n_niv", pos: [0, 0, 200], duree: 2.4 },
        { g: "changer", quoi: ["rn_couv", "rn_bout"], pos: [0, -330, 60], duree: 1.2 },
        { g: "changer", quoi: ["rn_couv", "rn_bout"], pos: [0, 0, 0], duree: 1.2 },
        { g: "cadre", vers: [0, V2 + 20, 540], large: 960, el: 42 },
        { g: "changer", quoi: "rn_bout", pos: [0, 0, -7], duree: 0.6, dit: "Tire dix fois la chasse, avec du papier au fond." },
        { g: "poser", quoi: "n_eau", duree: 1.2 },
        { g: "changer", quoi: "rn_bout", pos: [0, 0, 0], duree: 0.4 },
        { g: "cadre", sur: "mur", vers: [-300, 270, 70], large: 330, az: -30, el: 16 },
        { g: "poser", quoi: "papier", de: [-80, -60, 120], duree: 1.6, dit: "Contrôle chaque raccord au papier sec." },
        { g: "retirer", quoi: "papier", vers: [-80, -60, 120], duree: 1 },
        { g: "cadre", vers: [0, V2 - 40, 420], large: 1000, el: 36 },
        { g: "changer", quoi: "n_abat", alpha: 0.01, duree: 0.02 },
        { g: "montrer", quoi: "n_abat", de: [0, 0, 0], duree: 0.02 },
        { g: "changer", quoi: "n_abat", alpha: 1, duree: 1.4, dit: "Monte l'abattant." },
        { g: "cadre", vers: [-40, V2 - 40, 50], large: 640, az: -30, el: 32 },
        { g: "montrer", quoi: "sil3", duree: 0.1 },
        { g: "cordon", quoi: "sil2", duree: 6, dit: "Après une heure sans goutte, pose un cordon de silicone au pied, sauf sur 2 cm à l'arrière." },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", vers: [0, 640, 380], large: 1500, el: 28 },
        { g: "attendre", duree: 2 }
      ] }
    ]
  });
})();
