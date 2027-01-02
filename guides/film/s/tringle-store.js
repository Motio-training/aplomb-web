// Film du tutoriel « Poser une tringle ou un store » : une fenêtre de 1,40 m (la tringle, de 1,80 m) et une petite, plus haute (le store). Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, D = 250, H = 2170, B = 900, S = 800;   // l'épaisseur du mur devant le fond ; la hauteur des supports, le bout de la barre, l'axe des supports
  var MUR = "mur|#E3DDCF", PVC = "laque|#F4F3EF", INOX = "inox|#C6C6C1", NICKEL = "acier|#B4AEA4", BLANC = "plastique|#EFEDE6";
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  // Le mur côté pièce (fa) ; le dessous du tableau de la grande fenêtre (sous) ; sa tablette (tab) ; la joue droite de la petite fenêtre (joue)
  var SUP = {
    fa: { o: [0, -D, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-18, 6] },
    sous: { o: [0, -D, 2050], u: [1, 0, 0], v: [0, -1, 0], main: [0.34, 0.94], vue: [-14, -26] },
    tab: { o: [0, -D, 966], u: [1, 0, 0], v: [0, 1, 0], main: [0.34, -0.94], vue: [-14, 34] },
    joue: { o: [1850, -D, 0], u: [0, -1, 0], v: [0, 0, 1], main: [0.5, -0.86], vue: [-46, 4] }
  };

  // ------------------------------------------------------------ le mur, ses deux ouvertures, le jour derrière
  [[-2400, -700, 0, 2500], [-700, 700, 0, 950], [-700, 700, 2050, 2500], [700, 1150, 0, 2500], [1150, 1850, 0, 1440], [1150, 1850, 1950, 2500], [1850, 2400, 0, 2500]].forEach(function (c, i) {
    E["mur" + i] = { f: "boite", sur: "mur", en: [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 0], l: c[1] - c[0], h: c[3] - c[2], ep: D, mat: MUR };
  });
  E.jour1 = { f: "boite", sur: "mur", en: [0, 1500, 0], l: 1440, h: 1140, ep: 6, mat: "mat|#D3E4EE" };
  E.jour2 = { f: "boite", sur: "mur", en: [1500, 1695, 0], l: 740, h: 550, ep: 6, mat: "mat|#D3E4EE" };
  E.trappe = { f: "boite", sur: "sous", en: [0, -64, 0], l: 860, h: 96, ep: 5, r: 2, mat: PVC }; [-405, 405].forEach(function (u, i) { E["vt" + i] = { f: "vis", sur: "sous", en: [u, -64, 5.2], d: 5, long: 16, mat: "acier|#A9ACAE" }; });
  E.tablette = { f: "boite", sur: "mur", en: [0, 950, 95], l: 1490, h: 32, ep: 195, r: 4, mat: "laque|#EEEBE3" };
  E.plinthe = { f: "boite", sur: "fa", en: [0, 40, 0], l: 4800, h: 80, ep: 12, mat: "laque|#F4F2EC" };

  // ------------------------------------------------------------ une fenêtre : dormant, vantaux vitrés, poignée, paumelles
  function cadre4(pre, c, w, ep, lg, piv) {   // quatre profilés autour de [u0, u1, v0, v1]
    var l = [["g", (c[0] + lg / 2), (c[2] + c[3]) / 2, lg, c[3] - c[2]], ["d", (c[1] - lg / 2), (c[2] + c[3]) / 2, lg, c[3] - c[2]], ["b", (c[0] + c[1]) / 2, c[2] + lg / 2, c[1] - c[0] - 2 * lg, lg], ["h", (c[0] + c[1]) / 2, c[3] - lg / 2, c[1] - c[0] - 2 * lg, lg]];
    return l.map(function (q) { return el(pre + q[0], { f: "boite", en: [q[1], q[2], w], l: q[3], h: q[4], ep: ep, mat: PVC }, piv); });
  }
  function el(n, e, piv) { e.sur = "mur"; if (piv) e.pivot = [piv - e.en[0], 0, 118 - (e.en[2] || 0)]; E[n] = e; return n; }
  function vantail(pre, c, piv, poignee) {   // piv : l'axe des paumelles ; poignee : l'axe de la poignée
    var l = cadre4(pre, c, 50, 68, 72, piv);
    l.push(el(pre + "v", { f: "boite", en: [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 78], l: c[1] - c[0] - 136, h: c[3] - c[2] - 136, ep: 10, mat: "verre|#DDEAEF" }, piv));
    if (poignee) {
      var v = (c[2] + c[3]) / 2 - 20;
      l.push(el(pre + "p1", { f: "boite", en: [poignee, v, 118], l: 32, h: 72, ep: 11, r: 5, mat: BLANC }, piv));
      l.push(el(pre + "p2", { f: "objet", b: "carre", k: 1, en: [poignee, v, 128], tourne: [90, 0, 12], ech: 0.8, ancre: [0.094, 0.5, 0], a: -90 }, piv));
    }
    return l;
  }
  function paumelles(pre, u, l) { l.forEach(function (v, i) { E[pre + i] = { f: "tube", sur: "mur", en: [u, v, 0], pts: [[u, v - 38, 121], [u, v + 38, 121]], d: 15, mat: BLANC }; }); }
  cadre4("do", [-700, 700, 966, 2050], 30, 70, 52); cadre4("dp", [1150, 1850, 1440, 1950], 30, 70, 52);
  var VG = vantail("vg", [-656, -1, 1010, 2006], -656), VD = vantail("vd", [1, 656, 1010, 2006], 656, 36);
  vantail("vp", [1194, 1806, 1484, 1906], 0, 1230);
  paumelles("pa", -660, [1140, 1870]); paumelles("pb", 660, [1140, 1870]); paumelles("pc", 1810, [1560, 1830]);

  // ------------------------------------------------------------ les cotes et les traits
  function cote(n, sur, a, b, w) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), x = -dy / L * 9, y = dx / L * 9;
    function q(c, s) { return [c[0] + s * x, c[1] + s * y, w]; }
    E[n] = { f: "tube", sur: sur, en: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], pts: [q(a, 1), q(a, -1), q(a, 0), q(b, 0), q(b, 1), q(b, -1)], d: 3, mat: "mat|#E4572E" };
  }
  cote("c_h", "fa", [-696, 2050], [-696, H], 3); cote("c_c", "fa", [-700, H], [-B, H], 3); cote("c_10", "fa", [-B, H], [-S, H], 3); cote("c_fond", "sous", [330, -118], [330, 0], 8); cote("c_2", "fa", [S, H + 44], [S + 20, H + 44], 3);
  E.t_h = { f: "trait", sur: "fa", pts: [[-750, H, 0.4], [-660, H, 0.4]], l: 2 };
  E.t_c = { f: "trait", sur: "fa", pts: [[-B, H + 22, 0.4], [-B, H - 22, 0.4]], l: 2 };
  E.croix = { f: "trait", sur: "fa", pts: [[-S - 14, H, 0.4], [-S + 14, H, 0.4], [-S, H, 0.4], [-S, H + 14, 0.4], [-S, H - 14, 0.4]], l: 2 };
  E.ligne_g = { f: "trait", sur: "fa", pts: [[-S, H, 0.4], [0, H, 0.4]], l: 2 };
  E.ligne_d = { f: "trait", sur: "fa", pts: [[0, H, 0.4], [S, H, 0.4]], l: 2 };
  E.cable = { f: "tube", sur: "fa", en: [330, 2270, 0], pts: [[330, 2060, 2], [330, 2490, 2]], d: 7, mat: "mat|#E4572E" };

  // ------------------------------------------------------------ les supports, leurs trous, chevilles et vis
  function support(n, u) { E[n] = { f: "objet", b: "tringle", k: 1, sur: "fa", en: [u, H, 0], tourne: [-90, 0, -18], metal: 0.45 }; }
  support("sg", -S); support("sd", S);
  var TR = [], CH = [], VI = [], MA = [];
  [["g", -S], ["d", S]].forEach(function (q) { [20.5, -20.5].forEach(function (d, i) {
    var k = q[0] + i, v = H + d;
    E["ma" + k] = { f: "trait", sur: "fa", pts: [[q[1] - 5, v, 0.6], [q[1] + 5, v, 0.6], [q[1], v, 0.6], [q[1], v + 5, 0.6], [q[1], v - 5, 0.6]], l: 1.8 }; MA.push("ma" + k);
    E["tr" + k] = { f: "trou", sur: "fa", en: [q[1], v, 0.5], d: 8 }; TR.push("tr" + k);
    E["ch" + k] = { f: "cheville", sur: "fa", en: [q[1], v, 0.6], d: 8, long: 40 }; CH.push("ch" + k);
    E["vi" + k] = { f: "vis", sur: "fa", en: [q[1], v, 7.5], d: 5.5, long: 45, mat: INOX }; VI.push("vi" + k);
  }); });
  E.essai = { f: "trou", sur: "fa", en: [-S, H, 0.5], d: 4 };
  // Un fer dans le linteau : le premier trou, à reboucher
  E.rate = { f: "trou", sur: "fa", en: [S + 20, H + 20.5, 0.5], d: 8 }; E.fer = { f: "disque", sur: "fa", en: [S + 20, H + 20.5, 0.8], d: 6, ep: 0.2, mat: "acier|#8E9499" };
  E.bouche = { f: "zone", rond: true, plein: true, sur: "fa", en: [S + 22, H + 20.5, 0.9], l: 34, h: 40, ep: 1, mat: "enduit|#F4F0E6" };
  E.reglet = { f: "boite", sur: "fa", en: [0, H + 23, 24], l: 1720, h: 18, ep: 40, r: 1.5, mat: "acier|#C4C8CB" };

  // ------------------------------------------------------------ la barre, les anneaux, les vis de blocage
  E.barre = { f: "objet", b: "tringle", k: 0, sur: "fa", en: [0, H, 44], long: 2 * B, tourne: [-90, 0, 0], ancre: [0.5, 0.5, 0.5], metal: 0.45 };
  var AN = [];
  [-855, -650, -510, -370, -230, -90, 50, 190, 330, 470, 610, 855].forEach(function (u, i) {
    var pts = []; for (var a = 0; a <= 20; a++) pts.push([u, H - 12 + 21 * Math.cos(a * Math.PI / 10), 44 + 21 * Math.sin(a * Math.PI / 10)]);
    E["an" + i] = { f: "tube", sur: "fa", en: [u, H - 12, 0], pts: pts, d: 4.5, mat: NICKEL }; AN.push("an" + i);
  });
  ["g", "d"].forEach(function (k, i) { E["bl" + k] = { f: "vis", sur: "fa", en: [i ? S : -S, H + 1, 62], d: 4, long: 12, mat: "acier|#55585C" }; });

  // ------------------------------------------------------------ le foret et son repère, l'aspirateur, l'escabeau
  E.foret = { f: "objet", b: "forets", k: 0, sur: "tab", en: [-200, 62, 0], ech: 1 };
  E.repere = { f: "tube", sur: "tab", en: [-165, 70, 0], pts: [[-172, 68.6, 6], [-158, 72, 6]], d: 11.5, mat: "papier|#3F7FBF" };
  E.asp = { f: "objet", b: "aspirateur_main", sur: "sol", en: [-1170, 420, 0] };
  E.tuyau = { f: "tube", sur: "fa", en: [-920, 1300, 0], pts: [[-1080, 420, 300], [-1020, 700, 330], [-960, 1200, 320], [-880, 1800, 230], [-820, 2060, 90], [-804, 2118, 32]], d: 34, mat: "plastique|#33363A" };
  E.embout = { f: "tube", sur: "fa", en: [-810, 2095, 0], pts: [[-824, 2050, 100], [-802, 2126, 24]], d: 42, mat: "plastique|#8D9296" };
  E.escabeau = { f: "objet", b: "escabeau_scan", sur: "sol", en: [-1650, 330, 0], tourne: [0, 0, 20] };

  // ------------------------------------------------------------ le store de la petite fenêtre
  E.store = { f: "objet", b: "store_enrouleur", sur: "fa", en: [1500, 1946, -131], tourne: [-90, 0, 16.5], ancre: [0.5, 1, 0], etire: { axe: [0, -1, 0], de: 0.3, a: 0.85 }, cache: true };
  E.guide = { f: "boite", sur: "joue", en: [-60, 1535, 0], l: 24, h: 44, ep: 20, r: 6, mat: BLANC };
  E.vis_guide = { f: "vis", sur: "joue", en: [-60, 1547, 20], d: 4, long: 20, mat: INOX };

  AN.forEach(function (n) { E[n].cache = true; });
  var RAMASSE = ["barre"].concat(AN);
  Film.definir("tringle-store", {
    titre: "Poser une tringle ou un store",
    lieu: { sorte: "piece", sur: "fa", larg: 4800, prof: 4000, mur: MUR, sol: "parquet|#B98F62", sans_plinthe: true, plafond: true, plafond_mat: "mat|#FFFFFF", supports: SUP },
    elements: E,
    etapes: [
      { titre: "Choisir la place", gestes: [
        g("cadre", { vers: [0, 1560, 0], large: 2500, az: -16, el: 6 }),
        g("changer", { quoi: VG, penche: [0, -92, 0], duree: 2, dit: "Ouvre la fenêtre en grand et regarde la place qu'elle prend." }),
        g("changer", { quoi: VD, penche: [0, 92, 0], duree: 2 }),
        g("cadre", { vers: [-660, 2160, 0], large: 640, az: -18, el: 4 }),
        g("controler", { avec: "metre", en: [-740, 2238, 0], angle: 90, voyant: "c_h", duree: 2.4, dit: "Trace la hauteur des supports, 10 à 15 cm au-dessus du tableau." }),
        g("tracer", { quoi: "t_h" }),
        g("cadre", { vers: [-870, 2170, 0], large: 640, az: -14, el: 4 }),
        g("controler", { avec: "metre", en: [-905, 2205, 0], angle: 180, voyant: "c_c", duree: 2.4, dit: "Reporte 15 à 20 cm de chaque côté." }),
        g("tracer", { quoi: "t_c" }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [1500, 1690, 0], large: 980, az: -10, el: 4 }),
        g("controler", { avec: "metre", en: [1500, 1905, -120], long: 690, angle: 0, duree: 1.2, dit: "Pour un store : mesure la largeur en haut, au milieu et en bas. Note la plus petite." }),
        g("cadre", { vers: [1500, 1685, 0], large: 975, az: -10, el: 4, duree: 0.1 }),
        g("controler", { avec: "metre", en: [1500, 1695, -120], long: 690, angle: 0, duree: 1.2 }),
        g("cadre", { vers: [1500, 1680, 0], large: 970, az: -10, el: 4, duree: 0.1 }),
        g("controler", { avec: "metre", en: [1500, 1480, -120], long: 690, angle: 0, duree: 1.2 })
      ] },
      { titre: "Savoir où tu perces", gestes: [
        g("cadre", { vers: [-130, 2160, 0], large: 860, az: -14, el: 2 }),
        g("changer", { quoi: VG, penche: [0, 0, 0], duree: 0.02 }), g("changer", { quoi: VD, penche: [0, 0, 0], duree: 0.02 }),
        g("frapper", { avec: "maillet", en: [[-440, H], [-140, H], [140, H]], coups: 1, dit: "Tape sur toute la longueur." }),
        g("suivre", { avec: "detecteur", pts: [[-470, H], [240, H]], angle: 112, duree: 4, dit: "Passe le détecteur : câble du volet, ferraillage du linteau." }),
        g("cadre", { vers: [330, 2190, 0], large: 760, az: -14, el: 2 }),
        g("controler", { avec: "detecteur", en: [330, H], angle: 112, voyant: "cable", duree: 1.6 }),
        g("cadre", { sur: "sous", vers: [330, -50, 0], large: 520, az: -14, el: -44 }),
        g("controler", { avec: "metre", sur: "sous", en: [300, 70, 5], angle: 90, voyant: "c_fond", duree: 2.2, dit: "Cherche la trappe d'un coffre et regarde sa profondeur." }),
        g("cadre", { vers: [-S, 2160, 40], large: 620, az: -30, el: 2 }),
        g("percer", { quoi: "essai", avec: "perceuse_percussion", prof: 30, duree: 2, dit: "Perce un trou d'essai de 4 mm, là où le support le cachera." })
      ] },
      { titre: "Tracer de niveau", gestes: [
        g("cadre", { vers: [-S, 2160, 0], large: 420, az: -16, el: 2 }),
        g("tracer", { quoi: "croix", dit: "Marque le premier support." }),
        g("cadre", { vers: [-400, 2160, 0], large: 1000, az: -14, el: 2 }),
        g("controler", { avec: "niveau", en: [-560, H + 15, 0], angle: 7.6, duree: 2, dit: "Trace la ligne de niveau jusqu'à l'autre bout." }),
        g("tracer", { quoi: "ligne_g" }),
        g("cadre", { vers: [410, 2160, 0], large: 1000, az: -14, el: 2 }),
        g("tracer", { quoi: "ligne_d" }),
        g("cadre", { vers: [-750, 2170, 0], large: 560, az: -14, el: 2 }),
        g("controler", { avec: "metre", en: [-712, 2212, 0], angle: 0, voyant: "c_10", duree: 2.2, dit: "Place les supports à 10 cm des extrémités, et un au centre au-delà de 1,80 m." }),
        g("cadre", { vers: [-S, 2165, 0], large: 340, az: -26, el: 2 }),
        g("poser", { quoi: "sg", de: [0, 0, 150], duree: 1.6, dit: "Pose chaque support et pointe ses trous." }),
        g("tracer", { quoi: MA[0] }), g("tracer", { quoi: MA[1] }),
        g("attendre", { duree: 0.2 }),
        g("poser", { quoi: "sd", de: [0, 0, 150], duree: 0.8 }), g("poser", { quoi: MA.slice(2), ensemble: true, duree: 0.2 }),
        g("cadre", { vers: [0, 1640, 0], large: 2200, az: -12, el: 5 }),
        g("dit", { dit: "Recule et regarde.", duree: 1.6 })
      ] },
      { titre: "Percer et cheviller", gestes: [
        g("cadre", { sur: "tab", vers: [-200, 62, 10], large: 300, az: -16, el: 40 }),
        g("retirer", { quoi: ["sg", "sd"], vers: [0, 0, 0], duree: 0.02 }),
        g("poser", { quoi: "foret", de: [0, 0, 90], duree: 1.2 }),
        g("poser", { quoi: "repere", de: [0, 0, 60], duree: 1.4, dit: "Marque la profondeur sur le foret avec un ruban." }),
        g("attendre", { duree: 0.8 }),
        g("cadre", { vers: [-S + 20, 2130, 60], large: 620, az: -34, el: 2 }),
        g("retirer", { quoi: ["foret", "repere"], vers: [0, 0, 0], duree: 0.02 }),
        g("poser", { quoi: ["tuyau", "embout"], ensemble: true, de: [0, -260, 160], duree: 1.6 }),
        g("percer", { quoi: TR.slice(0, 2), avec: "perforateur", prof: 42, duree: 2.2, dit: "Perce droit, en tenant l'aspirateur sous le trou." }),
        g("attendre", { duree: 0.2 }),
        g("changer", { quoi: ["tuyau", "embout"], pos: [0, 34, -6], duree: 1, dit: "Dépoussière et enfonce la cheville." }),
        g("retirer", { quoi: ["tuyau", "embout"], ensemble: true, vers: [0, -300, 200], duree: 0.6 }),
        g("cadre", { vers: [-S, 2165, 0], large: 420, az: -30, el: 2 }),
        g("enfoncer", { quoi: CH.slice(0, 2), avec: "marteau", coups: 2 }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [S, 2170, 0], large: 460, az: -14, el: 2 }),
        g("percer", { quoi: "rate", avec: "perforateur", prof: 12, duree: 1.2 }), g("montrer", { quoi: "fer" }),
        g("attendre", { duree: 0.2 }),
        g("controler", { avec: "metre", en: [S + 188, H + 62, 0], angle: 0, voyant: "c_2", duree: 1.6, dit: "Si tu touches un fer, décale d'au moins 2 cm et rebouche le premier trou." }),
        g("percer", { quoi: TR.slice(2), avec: "perforateur", prof: 42, duree: 1.4 }),
        g("attendre", { duree: 0.2 }),
        g("etaler", { quoi: "bouche", avec: "couteau", passes: 1 }),
        g("poser", { quoi: CH.slice(2), ensemble: true, de: [0, 0, 60], duree: 0.8 })
      ] },
      { titre: "Poser la tringle ou le store", gestes: [
        g("cadre", { vers: [-S, 2165, 20], large: 420, az: -30, el: 2 }),
        g("poser", { quoi: "sg", de: [0, 0, 150], duree: 1.2 }),
        g("visser", { quoi: VI.slice(0, 2), avec: "tournevis_cruciforme", dit: "Visse les supports et contrôle le niveau." }),
        g("attendre", { duree: 0.2 }),
        g("poser", { quoi: ["sd", VI[2], VI[3]], ensemble: true, de: [0, 0, 60], duree: 0.6 }),
        g("cadre", { vers: [0, 2160, 40], large: 1800, az: -12, el: 3 }),
        g("poser", { quoi: "reglet", de: [0, 30, 160], duree: 1 }),
        g("controler", { avec: "niveau", en: [0, H + 46, 20], angle: 7.6, duree: 2 }),
        g("cadre", { vers: [-400, 2180, 100], large: 960, az: -10, el: 3 }),
        g("retirer", { quoi: "reglet", vers: [0, 40, 260], duree: 0.8 }),
        g("poser", { quoi: "barre", de: [0, 0, 700], jusqu: [0, 70, 260], duree: 1.4 }),
        g("poser", { quoi: AN, ensemble: true, de: [-2 * B, 70, 260], jusqu: [-2 * B, 70, 260], duree: 0.02 }),
        g("changer", { quoi: AN, pos: [0, 70, 260], duree: 5, dit: "Enfile les anneaux, en laissant un anneau à l'extérieur de chaque support du bout." }),
        g("changer", { quoi: RAMASSE, pos: [0, 45, 0], duree: 1.6, dit: "Pose la tringle et serre les petites vis de blocage." }),
        g("changer", { quoi: RAMASSE, pos: [0, 0, 0], duree: 0.8 }),
        g("cadre", { vers: [-S, 2165, 40], large: 420, az: -30, el: 2 }),
        g("visser", { quoi: "blg", avec: "tournevis_petit" }), g("poser", { quoi: "bld", de: [0, 0, 0], duree: 0.02 }),
        g("attendre", { duree: 0.2 }),
        g("lever", { quoi: "store", de: -260, duree: 0.02 }),
        g("cadre", { vers: [1500, 1690, 0], large: 1000, az: -14, el: 3 }),
        g("poser", { quoi: "store", de: [0, -40, 330], duree: 1.8, dit: "Pour un store : clipse-le, déroule-le et vérifie qu'il ne frotte pas." }),
        g("lever", { quoi: "store", de: 260, duree: 2.6 }),
        g("cadre", { sur: "joue", vers: [-60, 1580, 20], large: 420, az: -46, el: 3 }),
        g("poser", { quoi: "guide", de: [0, 0, 120], duree: 1 }),
        g("visser", { quoi: "vis_guide", avec: "tournevis_cruciforme", dit: "Fixe la chaînette tendue, à 1,50 m du sol au moins." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [400, 1640, 0], large: 2600, az: -12, el: 2 }),
        g("attendre", { duree: 1.2 })
      ] }
    ]
  });
})();
