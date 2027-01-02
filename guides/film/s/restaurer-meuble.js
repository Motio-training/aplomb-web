// Film du tutoriel « Restaurer un meuble ancien » : une petite table à pieds tournés, retournée pour voir dessous, traitée, nettoyée, recollée, cirée. Le scénario est fabriqué par un petit programme. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, VC = -120, HT = 700, EP = 24, L = 700, P = 440, PU = 290, PV = 160;   // la place de la table, sa hauteur, son plateau, l'axe de ses pieds
  var VIEUX = "chenefil|#7C5232", BRUT = "chenefil|#B98E5E", TENON = "chenefil|#CDA878", LAITON = "laiton|#B08A46";
  function el(n, e) { E[n] = e; return n; }
  var SUP = {
    dessus: { o: [0, VC - 1000, HT], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-22, 44] },     // le plateau, table debout
    dessous: { o: [0, VC - 1000, EP], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-22, 52] },    // l'envers du plateau, table retournée
    joue: { o: [0, VC - PV - 1000 - 12, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.4, 0.91], vue: [-26, 26] }  // la traverse tournée vers soi, table retournée
  };
  // Une pièce de la table : toutes pivotent ensemble autour du milieu (la table se retourne)
  var TABLE = [], CADRE = [];
  function p(n, e, cadre) { e.sur = "sol"; e.pivot = [0 - e.en[0], VC - e.en[1], HT / 2 - (e.en[2] || 0)]; TABLE.push(n); if (cadre) CADRE.push(n); return el(n, e); }

  // ------------------------------------------------------------ la table : plateau, ceinture, tiroir, quatre pieds tournés
  p("plateau", { f: "boite", en: [0, VC, HT - EP], l: L, h: P, ep: EP, r: 7, mat: VIEUX });
  p("moulure", { f: "boite", en: [0, VC, HT - EP - 9], l: L - 34, h: P - 34, ep: 9, r: 3, mat: VIEUX });
  p("fond", { f: "boite", en: [0, VC, HT - EP - 9.4], l: 2 * PU - 60, h: 2 * PV - 30, ep: 9, r: 0, mat: BRUT });   // le bois brut, sous le plateau
  [-1, 1].forEach(function (s) {
    var n = s < 0 ? "a" : "r";
    p("trav_" + n, { f: "boite", en: [0, VC + s * PV, 546], l: 2 * PU - 50, h: 24, ep: 121, r: 2, mat: VIEUX });
    p("ten_" + n, { f: "boite", en: [-PU + 10, VC + s * PV, 566], l: 32, h: 11, ep: 80, r: 0, mat: TENON });
  });
  p("tiroir", { f: "boite", en: [0, VC - PV - 11, 566], l: 380, h: 6, ep: 84, r: 3, mat: VIEUX });
  p("bouton", { f: "tube", en: [0, VC - PV - 14, 608], pts: [[0, VC - PV - 14, 0], [0, VC - PV - 30, 0]], d: 13, mat: LAITON });
  p("bouton2", { f: "tube", en: [0, VC - PV - 30, 608], pts: [[0, VC - PV - 30, 0], [0, VC - PV - 38, 0]], d: 27, mat: LAITON });
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (s, i) {
    var u = s[0] * PU, v = VC + s[1] * PV, g = s[0] < 0;
    p("bloc" + i, { f: "boite", en: [u, v, 530], l: 50, h: 50, ep: 137, r: 3, mat: VIEUX }, g);
    p("pied" + i, { f: "tour", en: [u, v, 0], mat: VIEUX, profil: [[0, 0], [13, 0], [17, 8], [17, 30], [12, 38], [12, 44], [19, 56], [21, 70], [16, 84], [13, 92], [15, 150], [19, 300], [21, 400], [17, 440], [13, 452], [22, 464], [24, 478], [22, 492], [14, 500], [14, 508], [23, 518], [24, 531], [0, 531]] }, g);
    if (g) p("mort" + i, { f: "boite", en: [u + 25.2, v, 564], l: 0.6, h: 13, ep: 84, r: 0, mat: "mat|#2E1D10" }, true);
  });
  [-1, 1].forEach(function (s, i) { p("cote" + i, { f: "boite", en: [s * PU, VC, 546], l: 24, h: 2 * PV - 50, ep: 121, r: 2, mat: VIEUX }, s < 0); });
  function tourner(sens) {   // retourner la table : on la lève, elle bascule, on la repose sur la couverture
    var a = sens ? 0 : 180, b = sens ? 180 : 0;
    return [g("changer", { quoi: TABLE, pos: [0, 0, 90], penche: [(a + b) / 2, 0, 0], duree: 2 }), g("changer", { quoi: TABLE, pos: [0, 0, 0], penche: [b, 0, 0], duree: 2 })];
  }

  // ------------------------------------------------------------ l'envers : les trous des insectes, la sciure fraîche, le produit
  var TROUS = [[-150, 70], [-128, 52], [-120, 84], [-96, 66], [-160, 40], [-104, 34], [-76, 88], [-134, 100]].map(function (q, i) { return el("ver" + i, { f: "trou", sur: "dessous", en: [q[0], q[1], 9.8], d: 6 + i % 3, cache: true }); });
  el("sciure0", { f: "pate", fait: true, sur: "sol", en: [-120, VC - 40, 6], d: 54, ep: 9, bosse: 0.3, mat: "sable|#E8CF9E" });
  el("sciure1", { f: "pate", fait: true, sur: "sol", en: [-60, VC + 10, 6], d: 34, ep: 6, bosse: 0.3, mat: "sable|#E8CF9E" });
  el("traite", { f: "zone", sur: "dessous", en: [0, 0, 9.6], l: 2 * PU - 66, h: 2 * PV - 40, ep: 0.5, opacite: 0.45, mat: "laque|#5E3A1A" });
  el("couverture", { f: "boite", sur: "sol", en: [0, VC - 10, 0], l: 1150, h: 860, ep: 5, r: 2, a: -2, mat: "tissu|#8C98A0" });

  // ------------------------------------------------------------ le plateau : la crasse, la térébenthine, les éclats, la cire
  function colle(n, u, v, w, o) { return p(n, Object.assign({ f: "zone", fait: true, en: [u, VC + v, HT + w] }, o)); }   // posé sur le plateau : se retourne avec la table
  function zone(n, w, o) { return el(n, Object.assign({ f: "zone", sur: "dessus", en: [0, 0, w], l: L - 10, h: P - 10, ep: 0.4 }, o)); }
  colle("crasse", 0, 0, 0.2, { l: L - 10, h: P - 10, ep: 0.4, opacite: 0.62, mat: "mat|#33271C" });
  zone("mouille", 0.7, { opacite: 0.3, mat: "laque|#5A3417" });
  el("goutte", { f: "pate", sur: "dessus", en: [215, -120, 0.8], d: 26, ep: 7, mat: "ceramique|#6E4526" });
  el("blanc", { f: "zone", rond: true, sur: "dessus", en: [215, -120, 0.8], l: 40, h: 38, ep: 0.3, opacite: 0.5, mat: "mat|#D9D2C4" });
  [[-262, -196, 40, 20], [-228, -203, 26, 11]].forEach(function (q, i) {
    colle("ebord" + i, q[0], q[1], 0.3, { rond: true, l: q[2] + 10, h: q[3] + 7, ep: 0.4, mat: "mat|#4A2C16" });
    colle("eclat" + i, q[0], q[1], 0.5, { rond: true, l: q[2], h: q[3], ep: 0.5, mat: "chenefil|#DDBE8E" });
  });
  el("bouche", { f: "zone", rond: true, plein: true, sur: "dessus", en: [-248, -198, 0.9], l: 84, h: 30, ep: 0.9, mat: "laque|#A2693A" });
  el("baton", { f: "boite", sur: "dessus", en: [-248, -198, 1.6], l: 17, h: 74, ep: 12, r: 4, a: -24, mat: "laque|#A56C3C", cache: true });
  zone("cire", 1.6, { opacite: 0.42, mat: "mat|#C99A55" });
  zone("lustre", 2.1, { opacite: 0.34, mat: "ceramique|#8A4E22" });

  // ------------------------------------------------------------ l'assemblage : la vieille colle, la colle neuve, la sangle
  el("vieille", { f: "zone", sur: "joue", en: [-PU + 10, HT - 606, -5.9], l: 31, h: 80, ep: 1, mat: "mat|#5B3B1C" });
  el("neuve", { f: "cordon", sur: "joue", en: [-PU + 6, 95, -5], pts: [[-PU + 16, 60, -5], [-PU + 2, 68, -5], [-PU + 16, 80, -5], [-PU + 2, 92, -5], [-PU + 16, 104, -5], [-PU + 2, 116, -5], [-PU + 14, 128, -5]], d: 6, mat: "laque|#F4F1E6" });
  el("bave", { f: "tube", cache: true, sur: "joue", en: [-PU + 26, 0, 0], pts: [[-PU + 25.5, 58, 1], [-PU + 26.5, 74, 1], [-PU + 25.5, 92, 1], [-PU + 26.5, 118, 1]], d: 5, mat: "laque|#F4F1E6" });
  el("bave_z", { f: "zone", sur: "joue", en: [-PU + 30, 92, 0.6], l: 60, h: 100, ep: 0.3, opacite: 0.2, mat: "mat|#EFE8D8" });
  var SG = "mat|#B4551A", zs = 72;
  var SANGLE = [el("sg0", { f: "boite", sur: "sol", en: [0, VC - PV - 26, zs], l: 2 * PU + 56, h: 2.4, ep: 27, mat: SG, cache: true }), el("sg1", { f: "boite", sur: "sol", en: [0, VC + PV + 26, zs], l: 2 * PU + 56, h: 2.4, ep: 27, mat: SG, cache: true }),
    el("sg2", { f: "boite", sur: "sol", en: [-PU - 26.6, VC, zs], l: 2.4, h: 2 * PV + 54, ep: 27, mat: SG, cache: true }), el("sg3", { f: "boite", sur: "sol", en: [PU + 26.6, VC, zs], l: 2.4, h: 2 * PV + 54, ep: 27, mat: SG, cache: true }),
    el("cliquet", { f: "objet", b: "sangle_serrage", garde: "^(acier|caoutchouc)", sur: "joue", en: [60, 74, 16], cache: true })];
  el("cale", { f: "boite", sur: "sol", en: [-PU + 60, VC - PV + 60, 60], l: 70, h: 45, ep: 45, r: 3, a: 0, mat: "pin|#E2C48E", cache: true });

  // ------------------------------------------------------------ les produits, par terre à droite
  el("insecticide", { f: "objet", b: "bidon_traitement", sur: "sol", en: [760, 200, 0] });
  el("terebenthine", { f: "objet", b: "bidon_solvant", sur: "sol", en: [900, 260, 0], tourne: [0, 0, 180] });
  el("colle", { f: "objet", b: "colle_bois", sur: "sol", en: [760, 20, 0] });
  el("boite_cire", { f: "objet", b: "cire", sur: "sol", en: [900, -190, 0] });
  el("batons", { f: "objet", b: "cire_batons", sur: "sol", en: [720, -330, 0] });
  el("baladeuse", { f: "objet", b: "lampe", sur: "sol", en: [-760, -200, 0], tourne: [0, 0, 60] });

  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  var DEBOUT = { sur: "sol", vers: [40, VC, 380], large: 1500, az: -24, el: 20 }, RETOURNE = { sur: "sol", vers: [0, VC, 260], large: 1350, az: -24, el: 34 };
  Film.definir("restaurer-meuble", {
    titre: "Restaurer un meuble ancien",
    lieu: { sorte: "piece", sur: "sol", mur: "mur|#D9D4C6", sol: "plancher|#9A8468", larg: 5200, prof: 3400, supports: SUP },
    elements: E,
    etapes: [
      { titre: "Faire le diagnostic", gestes: [
        g("cadre", DEBOUT), g("attendre", { duree: 2.4 }),
        g("cadre", { vers: [-90, VC - 30, 60], large: 640, az: -20, el: 16 }), g("attendre", { duree: 2.4, dit: "Cherche trous et sciure fraîche." }),
        g("cadre", RETOURNE), g("changer", { quoi: ["sciure0", "sciure1"], alpha: 0, duree: 0.8 })
      ].concat(tourner(true), [
        g("montrer", { quoi: TROUS }), g("attendre", { duree: 0.6, dit: "Retourne le meuble, inspecte le dessous et l'arrière." }),
        g("cadre", { sur: "dessous", vers: [-110, 60, 0], large: 420, az: -18, el: 58 }), g("attendre", { duree: 3.4 }),
        g("cadre", { vers: [-200, VC - 60, 200], large: 900, az: -28, el: 30 }),
        g("changer", { quoi: CADRE, pos: [-16, 0, 0], duree: 1.2, dit: "Teste chaque assemblage à la main." }), g("changer", { quoi: CADRE, pos: [0, 0, 0], duree: 1 }),
        g("changer", { quoi: CADRE, pos: [-16, 0, 0], duree: 1 }), g("changer", { quoi: CADRE, pos: [0, 0, 0], duree: 1 }),
        g("montrer", { quoi: TROUS }), g("attendre", { duree: 0.6 })
      ]) },
      { titre: "Traiter les insectes", gestes: [
        g("cadre", { vers: ["insecticide", 0, 0, 80], large: 620, az: -20, el: 22 }), g("attendre", { duree: 2.2 }),
        g("cadre", { sur: "dessous", vers: [-110, 60, 20], large: 520, az: -22, el: 50 }),
        g("tenir", { avec: "seringue", sur: "dessous", en: [-150, 70, 8], duree: 2.4, dit: "Injecte dans les trous, de proche en proche." }),
        g("tenir", { avec: "seringue", sur: "dessous", en: [-128, 52, 8], duree: 1.6 }), g("tenir", { avec: "seringue", sur: "dessous", en: [-96, 66, 8], duree: 1.6 }), g("tenir", { avec: "seringue", sur: "dessous", en: [-76, 88, 8], duree: 1.6 }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { sur: "dessous", vers: [0, 0, 60], large: 900, az: -22, el: 52 }),
        g("peindre", { avec: "brosse_plate", quoi: "traite", couche: 1, sens: "u", dit: "Badigeonne les parties brutes." }),
        g("cadre", RETOURNE), g("attendre", { duree: 3.6, dit: "Laisse agir le temps de la notice, pièce aérée." }),
        g("changer", { quoi: ["traite"].concat(TROUS), alpha: 0, duree: 0.8 })
      ].concat(tourner(false)) },
      { titre: "Nettoyer en douceur", gestes: [
        g("cadre", { sur: "dessus", vers: [0, 0, 0], large: 980, az: -22, el: 42 }),
        g("poser", { quoi: "goutte", duree: 1.2 }), g("attendre", { duree: 0.8 }), g("retirer", { quoi: "goutte", duree: 0.4 }),
        g("balayer", { avec: "laine", quoi: "crasse", retire: true, sens: "u", vit: 260, dit: "Petite zone, laine 000 et térébenthine, dans le sens du fil." }),
        g("montrer", { quoi: "mouille" }),
        g("essuyer", { avec: "chiffon", quoi: "mouille", retire: true, sens: "u", vit: 300, dit: "Essuie aussitôt. Change souvent de chiffon." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: ["terebenthine", -40, -60, 60], large: 760, az: -20, el: 26 }), g("attendre", { duree: 2.4, dit: "Étale les chiffons à plat dehors." })
      ] },
      { titre: "Recoller ce qui joue", gestes: [
        g("cadre", RETOURNE)
      ].concat(tourner(true), [
        g("cadre", { vers: [-220, VC - 80, 110], large: 760, az: -30, el: 32 }),
        g("poser", { quoi: "cale", de: [120, 0, 160], duree: 1.2, dit: "Démonte l'assemblage au maillet, avec une cale." }),
        g("frapper", { avec: "maillet", sur: "sol", en: [-PU + 60, VC - PV + 60, 105], coups: 3 }),
        g("changer", { quoi: CADRE, pos: [-120, 0, 0], duree: 2 }), g("attendre", { duree: 0.2 }), g("retirer", { quoi: "cale", vers: [120, 0, 200], duree: 0.7 }), g("montrer", { quoi: "vieille" }),
        g("cadre", { sur: "joue", vers: [-PU - 20, 90, 0], large: 330, az: -20, el: 22 }),
        g("gratter", { avec: "grattoir", quoi: "vieille", retire: true, sens: "v", tours: 2, dit: "Gratte l'ancienne colle." }),
        g("attendre", { duree: 0.2 }),
        g("cordon", { avec: "pinceau", quoi: "neuve", duree: 3, dit: "Recolle, serre à la sangle, vérifie l'équerre." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [-120, VC - 80, 110], large: 860, az: -28, el: 32 }),
        g("changer", { quoi: CADRE, pos: [0, 0, 0], duree: 2.4 }), g("retirer", { quoi: "neuve", duree: 0.2 }), g("montrer", { quoi: ["bave", "bave_z"] }),
        g("poser", { quoi: SANGLE, ensemble: true, de: [0, 0, 160], duree: 1.8 }), g("attendre", { duree: 1.6 }),
        g("controler", { avec: "equerre", sur: "dessous", en: [PU - 140, -PV + 60, 10], duree: 3 }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { sur: "joue", vers: [-PU + 40, 96, 0], large: 420, az: -24, el: 20 }),
        g("essuyer", { avec: "chiffon", quoi: "bave_z", retire: true, sens: "v", efface: "bave", dit: "Essuie la colle qui ressort." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", RETOURNE), g("attendre", { duree: 2.6 }), g("retirer", { quoi: SANGLE, ensemble: true, vers: [0, 0, 200], duree: 1 })
      ], tourner(false)) },
      { titre: "Reboucher et cirer", gestes: [
        g("cadre", { vers: ["batons", 60, 70, 20], large: 720, az: -20, el: 34 }), g("attendre", { duree: 2 }),
        g("cadre", { sur: "dessus", vers: [-240, -170, 0], large: 330, az: -20, el: 44 }), g("attendre", { duree: 1 }),
        g("poser", { quoi: "baton", duree: 1, dit: "Éclats : cire dure un ton plus clair." }), g("changer", { quoi: "baton", pos: [26, 3, 0], duree: 0.8 }), g("montrer", { quoi: "bouche" }), g("changer", { quoi: "baton", pos: [-20, -2, 0], duree: 0.8 }), g("retirer", { quoi: "baton", duree: 0.6 }),
        g("cadre", { sur: "dessus", vers: [0, 0, 0], large: 980, az: -22, el: 42 }),
        g("etaler", { avec: "chiffon", quoi: "cire", couche: 1, sens: "u", vit: 260, dit: "Cire d'abeille en couche fine." }),
        g("attendre", { duree: 2.6, dit: "Séchage, puis lustrage énergique." }),
        g("balayer", { avec: "chiffon", quoi: "lustre", couche: 1, forme: "cercles", sens: "u", vit: 320, efface: "cire" }),
        g("attendre", { duree: 0.2 }),
        g("cadre", DEBOUT), g("attendre", { duree: 3.4, dit: "Recommence une semaine plus tard." })
      ] }
    ]
  });
})();
