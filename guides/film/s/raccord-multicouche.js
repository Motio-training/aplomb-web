// Film du tutoriel « Raccorder du multicouche ou du PER ». Langage : docs/films-tutoriels.md.
(function () {
  // La ligne sur le mur, à 26 mm de lui : le cuivre qui monte (U0), le raccord de reprise, le tube courbé (R 90), le té,
  // à droite le robinet de machine, en bas le robinet d'arrêt. Les raccords à sertir sont ceux de la bibliothèque.
  var U0 = -400, H = 1450, W = 26, R = 90, TE = -100, BLANC = "plastique|#F4F3EE", E = {}, i;
  function arc(cu, cv, r, a, b, n, w) { var l = []; for (var k = 0; k <= n; k++) { var t = (a + (b - a) * k / n) * Math.PI / 180; l.push([cu + r * Math.cos(t), cv + r * Math.sin(t), w]); } return l; }
  E.cuivre = { f: "tube", en: [U0, 600, 0], pts: [[U0, 0, W], [U0, 1180, W]], d: 16, mat: "laiton|#C98A4B" };
  E.collier0 = { f: "objet", b: "colliers_tube", k: 0, tourne: [0, 0, 12], en: [U0, 1070] };
  E.bouchon = { f: "objet", b: "bouchon_laiton", tourne: [-90, 0, 0], en: [U0, 1182, W - 12.5] };
  // Le raccord de reprise : écrou, olive, mamelon, deuxième écrou sur le premier raccord à sertir.
  E.rep_n1 = { f: "objet", b: "raccord_compression", k: 2, tourne: [0, 0, -86.7], en: [U0, 1174, W - 16.3] };
  E.rep_ol = { f: "objet", b: "raccord_compression", k: 1, tourne: [0, 0, -86.7], en: [U0, 1174, W - 10.7] };
  E.rep_m = { f: "objet", b: "raccord_compression", k: 0, tourne: [0, 0, -86.7], en: [U0, 1187, W - 14.2] };
  E.rep_pt = { f: "tube", en: [U0, 1197, 0], pts: [[U0, 1191.5, W], [U0, 1203, W]], d: 24.4, mat: "plastique|#FBFBF9" };
  E.rep_n2 = { f: "objet", b: "raccord_compression", k: 2, tourne: [0, 0, -86.7], en: [U0, 1197, W - 16.3] };
  E.r1 = { f: "objet", b: "raccord_sertir", k: 1, tourne: [0, 0, 78.7], en: [U0, 1221.5, W - 14.2] };
  // Le tube A, courbé ; le té ; le tube B et le robinet de machine ; le tube C et le robinet d'arrêt.
  E.tubeA = { f: "tube", en: [U0, 1360, 0], d: 16, mat: BLANC, pts: [[U0, 1243, W]].concat(arc(U0 + R, H - R, R, 180, 90, 9, W), [[TE - 15, H, W]]) };
  E.te = { f: "objet", b: "raccord_sertir", k: 0, tourne: [90, 0, 50], en: [TE, H - 12.3, W - 12.3] };
  E.tubeB = { f: "tube", en: [40, H, 0], d: 16, mat: BLANC, pts: [[TE + 15, H, W], [172, H, W]] };
  E.r2 = { f: "objet", b: "raccord_sertir", k: 1, tourne: [0, 0, -11.3], en: [194.5, H, W - 14.2] };
  E.ecrou2 = { f: "objet", b: "raccord_compression", k: 2, tourne: [0, 0, 3.3], en: [221.5, H, W - 16.3] };
  E.rm = { f: "objet", b: "robinet_machine", k: 0, sur: "table1", centre: false, tourne: [0, 0, 62], en: [0, 0] };
  E.rm_m = { f: "objet", b: "robinet_machine", k: 1, sur: "table1", centre: false, tourne: [0, 0, 10], en: [0, 0] };
  E.tubeC = { f: "tube", en: [TE, 1380, 0], d: 16, mat: BLANC, pts: [[TE, H - 15, W], [TE, 1318, W]] };
  E.r3 = { f: "objet", b: "raccord_sertir", k: 1, tourne: [0, 0, 78.7], en: [TE, 1295.5, W - 14.2] };
  E.ra = { f: "objet", b: "robinet_arret", centre: false, tourne: [0, 0, -99.5], en: [TE - 5, 1213.4, W - 17] };
  E.ra_b = { f: "objet", b: "bouchon_laiton", ech: 1.25, tourne: [-90, 0, 0], en: [TE, 1206, W - 15.6] };
  // Les empreintes de la sertisseuse : deux gorges sur chaque douille.
  function bague(n, u, v, du, dv, d) {
    [-3.4, 3.4].forEach(function (k, j) { var a = [u + du * (k - 1.2), v + dv * (k - 1.2), W], b = [u + du * (k + 1.2), v + dv * (k + 1.2), W]; E[n + j] = { f: "tube", cache: true, en: [u, v, 0], pts: [a, b], d: d || 24.4, mat: "inox|#8E9396" }; });
    return [n + 0, n + 1];
  }
  var S1 = bague("s1", U0, 1257.5, 0, 1, 27), S2 = bague("s2", TE - 24, H, 1, 0), S3 = bague("s3", TE + 24, H, 1, 0), S4 = bague("s4", TE, H - 27, 0, 1), S5 = bague("s5", 158.5, H, 1, 0, 27), S6 = bague("s6", TE, 1331.5, 0, 1, 27);
  // Les croix au feutre, sur le corps de chaque raccord, puis la barre.
  var CR = [["c1", U0, 1221.5], ["c2", TE, H], ["c3", 194.5, H], ["c4", TE, 1295.5]];
  CR.forEach(function (c) {
    var u = c[1], v = c[2], w = W + 13, n = "#1B1B1D";
    E[c[0] + "a"] = { f: "trait", pts: [[u - 6, v + 6, w], [u + 6, v - 6, w]], l: 2, couleur: n };
    E[c[0] + "b"] = { f: "trait", pts: [[u - 6, v - 6, w], [u + 6, v + 6, w]], l: 2, couleur: n };
    E[c[0] + "z"] = { f: "trait", pts: [[u - 9, v, w + 0.4], [u + 9, v, w + 0.4]], l: 2.4, couleur: n };
  });
  E.feutre = { f: "objet", b: "feutre", k: 0, tourne: [0, -60, -20], ancre: [0.02, 0.5, 0], en: [U0 - 6, 1227.5, W + 13.5] };
  // La sertisseuse, deux fois : mors autour d'un tube vertical, autour d'un tube horizontal.
  E.sert_v = { f: "objet", b: "sertisseuse", k: 0, centre: false, tourne: [0, -90, 10.8], en: [U0 + 261, 1257.5 + 56.6, W + 141.9] };
  E.sert_h = { f: "objet", b: "sertisseuse", k: 0, centre: false, tourne: [-90, 0, -79.2], en: [TE - 24 + 56.6, H - 261, W + 141.9] };
  // Les colliers, les papiers secs, la baladeuse.
  E.col1 = { f: "objet", b: "colliers_tube", k: 0, tourne: [0, 0, 102], en: [-225, H] };
  E.col2 = { f: "objet", b: "colliers_tube", k: 0, tourne: [0, 0, 102], en: [50, H] };
  E.pap1 = { f: "boite", en: [U0 + 2, 1225, W + 16], l: 70, h: 90, ep: 1.2, mat: "papier|#FFFFFF" };
  E.pap2 = { f: "boite", en: [TE, 1440, W + 16], l: 110, h: 70, ep: 1.2, mat: "papier|#FFFFFF" };
  E.lampe = { f: "objet", b: "lampe", ech: 0.8, sur: "etabli", en: [640, 265] };
  E.lampe2 = { f: "objet", b: "lampe", ech: 0.62, tourne: [0, 200, 25], en: [U0 + 170, 1290, 90] };
  E.halo = { f: "halo", en: [U0 + 40, 1250, 1], d: 420, couleur: "#FFF6DA" };
  // Couper l'eau : la vanne générale à gauche, un mitigeur ouvert à droite.
  E.montee = { f: "tube", en: [-1150, 500, 0], pts: [[-1150, 0, 36], [-1150, 1000, 36]], d: 16, mat: "laiton|#C98A4B" };
  E.vanne = { f: "objet", b: "robinet_machine", k: 0, centre: false, tourne: [0, 0, 150], en: [-1150, 1033] };
  E.vanne_m = { f: "objet", b: "robinet_machine", k: 1, centre: false, tourne: [0, 0, 100], en: [-1150, 1033] };
  E.vasque = { f: "objet", b: "meuble_vasque", sur: "sol", en: [1330, 675, 316] };
  E.mitigeur = { f: "objet", b: "mitigeur", k: 5, sur: "sol", tourne: [0, 0, -45], en: [1363, 820, 880] };
  E.filet = { f: "jet", sur: "sol", en: [1363, 740, 0], d: 11, pts: [[1363, 742, 951], [1363, 738, 925], [1363, 736, 800]] };
  E.goutte = { f: "jet", en: [U0, 1180, 0], d: 9, pts: [[U0, 1184, 30], [U0, 1188, 70], [U0, 1140, 150], [U0, 930, 205]] };
  E.purge = { f: "jet", en: [276, 1400, 0], d: 13, pts: [[276, 1420, 42], [282, 1404, 58], [288, 1330, 120], [292, 1180, 178], [294, 930, 205]] };
  // Sur l'établi : le matériel et les outils, derrière et sur les côtés.
  var T = { sur: "etabli" };
  function table(n, e) { e.sur = "etabli"; E[n] = e; }
  table("couronne", { f: "objet", b: "tube_multicouche", en: [-660, 60] });
  table("raccords", { f: "objet", b: "raccord_sertir", en: [-460, -50] });
  table("reprise", { f: "objet", b: "raccord_compression", en: [-510, -215] });
  table("ra_t", { f: "objet", b: "robinet_arret", en: [-450, 85] });
  table("rm_t", { f: "objet", b: "robinet_machine", en: [-385, -200] });
  table("col_t", { f: "objet", b: "colliers_tube", en: [-650, -140] });
  table("ptfe_t", { f: "objet", b: "ruban_ptfe", en: [-640, -245] });
  table("mors_t", { f: "objet", b: "sertisseuse", k: 1, en: [650, 60] });
  table("cles_t", { f: "objet", b: "cles_plates", en: [640, -190] });
  table("lun_t", { f: "objet", b: "lunettes", en: [440, -40] });
  table("bassine", { f: "objet", b: "bassine", ech: 0.62, en: [U0, 246] });
  table("serp", { f: "objet", b: "serpilliere", ech: 0.4, en: [-160, 210] });
  table("seau", { f: "objet", b: "seau", en: [296, 205] });
  // Le dessin : une feuille, le trajet, les ronds autour des raccords.
  var P0 = [90, -130];
  table("feuille", { f: "boite", en: P0, l: 300, h: 212, ep: 0.8, mat: "papier|#FFFFFF" });
  var D = function (l) { return l.map(function (p) { return [P0[0] + p[0], P0[1] + p[1], 1.2]; }); };
  table("d1", { f: "trait", l: 2.2, couleur: "#3A3F48", pts: D([[-110, -85], [-110, 30], [-107, 42], [-98, 51], [-86, 54], [100, 54]]) });
  table("d2", { f: "trait", l: 2.2, couleur: "#3A3F48", pts: D([[0, 54], [0, -50]]) });
  [["r1", -110, -30], ["r2", 0, 54], ["r3", 100, 54], ["r4", 0, -50]].forEach(function (c) { table("d" + c[0], { f: "trait", l: 2.2, couleur: "#A33A2C", pts: D(arc(c[1], c[2], 13, 60, 420, 18, 0)) }); });
  table("bout", { f: "tube", pts: [[-120, -250, 9], [-10, -262, 9]], en: [-65, -256, 0], d: 16, mat: BLANC });
  table("bout_a", { f: "tube", pts: [[-10.4, -262, 9], [-9.4, -262.1, 9]], en: [-10, -262, 0], d: 13, mat: "acier|#C9CDD0" });
  // Le tube droit, sur deux tasseaux, sa chute, puis courbé en trois temps.
  var V0 = -130, Z = 53, L1 = 195, ARC = R * Math.PI / 2, G = -300, F = G + L1 + ARC + 117;
  table("tas1", { f: "boite", en: [-240, V0], l: 45, h: 200, ep: 45, r: 2, mat: "resineux|#D8B98A" });
  table("tas2", { f: "boite", en: [40, V0], l: 45, h: 200, ep: 45, r: 2, mat: "resineux|#D8B98A" });
  table("droit", { f: "tube", en: [0, V0, 0], pts: [[G, V0, Z], [F, V0, Z]], d: 16, mat: BLANC });
  table("chute", { f: "tube", en: [F + 60, V0, 0], pts: [[F, V0, Z], [F + 130, V0, Z]], d: 16, mat: BLANC });
  table("repere", { f: "tube", en: [F, V0, 0], pts: [[F - 0.8, V0, Z], [F + 0.8, V0, Z]], d: 16.5, mat: "mat|#1B1B1D" });
  table("bout1", { f: "tube", en: [F, V0, 0], pts: [[F, V0, Z], [F + 0.4, V0, Z]], d: 13.4, mat: "acier|#B9BEC2" });
  table("bout2", { f: "tube", en: [F, V0, 0], pts: [[F, V0, Z], [F + 0.7, V0, Z]], d: 11.6, mat: "mat|#26272A" });
  table("coupe", { f: "objet", b: "pince_coupe_tube", centre: false, tourne: [90, -90, 0], en: [F + 12, V0 - 85, Z - 2], pivot: [-12, 85, 2] });
  table("calib", { f: "objet", b: "calibreur", centre: false, tourne: [0, 0, 63], en: [F - 18 + 88.5, V0 - 2.3, Z - 17], pivot: [0, 2.3, 17] });

  function plie(deg) {
    var r = ARC / (deg * Math.PI / 180), a = G + L1, l = [[G, V0, Z]].concat(arc(a, V0 + r, r, -90, -90 + deg, 8, Z)), f = l[l.length - 1], t = deg * Math.PI / 180;
    return l.concat([[f[0] + 117 * Math.cos(t), f[1] + 117 * Math.sin(t), Z]]);
  }
  [30, 60, 90].forEach(function (d) { table("pli" + d, { f: "tube", cache: true, en: [0, V0, 0], pts: plie(d), d: 16, mat: BLANC }); });
  var BF = plie(90)[plie(90).length - 1];
  table("ressort", { f: "objet", b: "ressort_cintrer", ech: 0.6, tourne: [0, 0, -13], en: [F - 80, V0, Z - 6] });
  table("ressort2", { f: "objet", b: "ressort_cintrer", ech: 0.6, cache: true, tourne: [0, 0, 77], en: [BF[0], BF[1] - 80, Z - 6] });
  table("feutre2", { f: "objet", b: "feutre", k: 0, tourne: [0, -50, 70], ancre: [0.5, 0.02, 0], en: [F, V0, Z + 8] });
  E.cle = { f: "objet", b: "cle_molette", sur: "sol", ech: 0.8, ancre: [0.5, 0.903, 0.5], a: -65, en: [U0, 1000 - W, 1174] };
  // Le pied à coulisse sur le cuivre.
  E.pied = { f: "objet", b: "pied_coulisse", ech: 1.12, sur: "sol", ancre: [0.1, 0.23, 0.2], a: -25, en: [U0, 1000 - W, 1125] };

  var LIGNE = ["tubeB", "r2", "ecrou2", "rm", "rm_m", "tubeC", "r3", "ra", "ra_b"];
  Film.definir("raccord-multicouche", {
    titre: "Raccorder du multicouche ou du PER",
    lieu: { sorte: "piece", mur: "mur|#DFE3E2", sol: "carrelage|#C9C4BA", supports: { table1: { o: [257.4, -20.9, 1414], u: [1, 0, 0], v: [0, 1, 0], vue: [-20, 30] } } },
    elements: E,
    etapes: [
      { titre: "Lire le tube et dessiner", gestes: [
        { g: "cadre", vers: [-150, 1130, 200], large: 1500, el: 22, duree: 0.1 },
        { g: "attendre", duree: 1.6 },
        { g: "cadre", vers: [U0 + 30, 1130, 40], large: 330, az: -14, el: 18 },
        { g: "poser", quoi: "pied", de: [60, -160, 40], duree: 1.6, dit: "Note matière, diamètre et épaisseur du tube existant." },
        { g: "attendre", duree: 1.6 },
        { g: "retirer", quoi: "pied", vers: [60, -160, 40], duree: 1 },
        { g: "cadre", sur: "etabli", vers: [80, -120], large: 520, az: -10, el: 58 },
        { g: "tracer", quoi: "d1", duree: 3, dit: "Dessine le trajet et remplace les coudes par des courbes là où il y a la place." },
        { g: "tracer", quoi: "d2", duree: 1 },
        { g: "tracer", quoi: "dr1", duree: 1.6, dit: "Entoure les raccords et prévois un accès pour chacun." },
        { g: "montrer", quoi: ["dr2", "dr3", "dr4"], ensemble: true, duree: 0.2 },
        { g: "attendre", duree: 0.4 },
        { g: "cadre", sur: "etabli", vers: [-330, -110], large: 720, az: -16, el: 46 },
        { g: "poser", quoi: ["bout", "bout_a"], ensemble: true, de: [60, -120, 120], duree: 1.4, dit: "Fais valider la liste au comptoir, avec un bout de tube en main." },
        { g: "attendre", duree: 1.6 }
      ] },
      { titre: "Couper l'eau et vider", gestes: [
        { g: "cadre", vers: [-1150, 1025, 40], large: 330, az: 4 },
        { g: "tourner", quoi: "vanne_m", angle: 90, duree: 2.4, dit: "Ferme l'eau." },
        { g: "cadre", vers: [1363, 880, 220], large: 560, el: 24 },
        { g: "couler", quoi: "filet", duree: 5, dit: "Ouvre un robinet en haut et en bas, puis attends que l'écoulement s'arrête." },
        { g: "cadre", vers: [-330, 1080, 180], large: 760, el: 24 },
        { g: "retirer", quoi: ["feuille", "d1", "d2", "dr1", "dr2", "dr3", "dr4"], ensemble: true, vers: [0, 0, 0], duree: 0.1 },
        { g: "poser", quoi: "bassine", de: [120, -260, 160], duree: 1.6, dit: "Pose la bassine et la serpillière sous le point de reprise." },
        { g: "poser", quoi: "serp", de: [120, -200, 120], duree: 1.2 },
        { g: "retirer", quoi: "bouchon", vers: [40, 60, 160], duree: 1.2 },
        { g: "couler", quoi: "goutte", duree: 2.4 },
        { g: "attendre", duree: 1 }
      ] },
      { titre: "Couper, calibrer, courber", gestes: [
        { g: "cadre", sur: "etabli", vers: [0, V0, 40], large: 760, az: -14, el: 36 },
        { g: "poser", quoi: ["tas1", "tas2", "droit", "chute"], ensemble: true, de: [-200, -80, 160], duree: 1.4 },
        { g: "controler", avec: "metre", sur: "etabli", en: [(G + F) / 2, V0 - 30, Z - 8], angle: 0, long: F - G, duree: 2.4, dit: "Marque la longueur, emboîtement compris." },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", sur: "etabli", vers: [F, V0 - 20, 50], large: 330, az: -24, el: 34 },
        { g: "poser", quoi: "feutre2", de: [40, -60, 80], duree: 0.8 },
        { g: "montrer", quoi: "repere", de: [0, 0, 0], duree: 0.1 },
        { g: "retirer", quoi: "feutre2", vers: [40, -60, 80], duree: 0.6 },
        { g: "poser", quoi: "coupe", de: [0, -140, 40], duree: 1.2, dit: "Coupe d'équerre, en tournant la pince." },
        { g: "changer", quoi: "coupe", penche: [-34, 0, 0], duree: 1.2, lent: true },
        { g: "changer", quoi: "coupe", penche: [0, 0, 0], duree: 1.2, lent: true },
        { g: "retirer", quoi: "repere", vers: [0, 0, 0], duree: 0.05 },
        { g: "montrer", quoi: ["bout1", "bout2"], ensemble: true, de: [0, 0, 0], duree: 0.05 },
        { g: "retirer", quoi: "chute", vers: [120, -40, -30], duree: 1 },
        { g: "retirer", quoi: "coupe", vers: [0, -140, 40], duree: 0.8 },
        { g: "poser", quoi: "calib", de: [120, 0, 0], duree: 1.2, dit: "Calibre et chanfreine sur tout le tour, puis retire les copeaux." },
        { g: "changer", quoi: "calib", penche: [28, 0, 0], duree: 0.9, lent: true },
        { g: "changer", quoi: "calib", penche: [-28, 0, 0], duree: 1.1, lent: true },
        { g: "changer", quoi: "calib", penche: [0, 0, 0], duree: 0.8, lent: true },
        { g: "retirer", quoi: "calib", vers: [140, 0, 0], duree: 0.8 },
        { g: "cadre", sur: "etabli", vers: [0, V0 + 60, 40], large: 640, az: -14, el: 50 },
        { g: "retirer", quoi: "tas2", vers: [0, -160, 0], duree: 0.4 },
        { g: "poser", quoi: "pli30", de: [0, 0, 0], jusqu: [0, 0, -3000], duree: 0.02 },
        { g: "poser", quoi: "pli60", de: [0, 0, 0], jusqu: [0, 0, -6000], duree: 0.02 },
        { g: "poser", quoi: "pli90", de: [0, 0, 0], jusqu: [0, 0, -9000], duree: 0.02 },
        { g: "retirer", quoi: ["bout1", "bout2"], ensemble: true, vers: [0, 0, 0], duree: 0.05 },
        { g: "poser", quoi: "ressort", de: [170, 0, 0], duree: 1.6, dit: "Courbe le tube avec le ressort, à plus de 8 cm de rayon." },
        { g: "retirer", quoi: "ressort", vers: [0, 0, 0], duree: 0.05 },
        // le tube se courbe : quatre états qui se relaient à la même place, du même saut
        { g: "changer", quoi: ["droit", "pli30", "pli60", "pli90"], depl: [0, 0, 3000], duree: 0.02 },
        { g: "attendre", duree: 0.6 },
        { g: "changer", quoi: ["droit", "pli30", "pli60", "pli90"], depl: [0, 0, 3000], duree: 0.02 },
        { g: "attendre", duree: 0.6 },
        { g: "changer", quoi: ["droit", "pli30", "pli60", "pli90"], depl: [0, 0, 3000], duree: 0.02 },
        { g: "attendre", duree: 0.4 },
        { g: "poser", quoi: "ressort2", de: [0, 0, 0], jusqu: [0, 50, 0], duree: 0.02 },
        { g: "retirer", quoi: "ressort2", vers: [0, 330, 0], duree: 1.6 },
        { g: "attendre", duree: 1 }
      ] },
      { titre: "Emboîter et regarder", gestes: [
        { g: "cadre", vers: [U0 + 20, 1200, 40], large: 330, az: -22, el: 16 },
        { g: "retirer", quoi: ["pli90", "tas1", "reprise"], ensemble: true, vers: [0, 0, 200], duree: 0.3 },
        { g: "poser", quoi: ["rep_n1", "rep_ol", "rep_m", "rep_pt"], ensemble: true, de: [0, 110, 30], duree: 1.4 },
        { g: "poser", quoi: "cle", de: [40, -140, 0], duree: 1 },
        { g: "tourner", quoi: "cle", angle: 60, duree: 1.6 },
        { g: "retirer", quoi: "cle", vers: [40, -140, 0], duree: 0.8 },
        { g: "poser", quoi: ["rep_n2", "r1"], ensemble: true, de: [0, 110, 30], duree: 1.6, dit: "Vérifie que les joints du raccord sont là et propres." },
        { g: "cadre", vers: [U0 + 90, 1330, 40], large: 480, az: -18, el: 12 },
        { g: "poser", quoi: "tubeA", de: [0, 130, 20], duree: 2, dit: "Pousse le tube droit jusqu'en butée." },
        { g: "poser", quoi: "te", de: [140, 0, 0], duree: 1.4 },
        { g: "cadre", vers: [U0 + 60, 1255, 40], large: 300, az: 22, el: 10 },
        { g: "poser", quoi: "lampe2", de: [120, -60, 120], duree: 1.4, dit: "Regarde chaque fenêtre à la lampe." },
        { g: "montrer", quoi: "halo", de: [0, 0, 0], duree: 0.1 },
        { g: "attendre", duree: 2 },
        { g: "retirer", quoi: "halo", vers: [0, 0, 0], duree: 0.1 },
        { g: "retirer", quoi: "lampe2", vers: [120, -60, 120], duree: 1 },
        { g: "cadre", vers: [-80, 1330, 40], large: 860, az: -10, el: 8 },
        { g: "retirer", quoi: ["raccords", "ra_t", "rm_t"], ensemble: true, vers: [0, 0, 200], duree: 0.1 },
        { g: "poser", quoi: LIGNE, ensemble: true, de: [160, 0, 60], duree: 2, dit: "Présente toute la ligne, sans tension." },
        { g: "cadre", vers: [U0 + 20, 1228, 40], large: 200, az: -16, el: 10 },
        { g: "poser", quoi: "feutre", de: [60, 20, 90], duree: 1, dit: "Trace une croix au feutre sur chaque raccord." },
        { g: "changer", quoi: "feutre", pos: [12, -12, 0], duree: 0.6 },
        { g: "montrer", quoi: "c1a", duree: 0.1 },
        { g: "changer", quoi: "feutre", pos: [0, -12, 8], duree: 0.4 },
        { g: "changer", quoi: "feutre", pos: [12, 0, 0], duree: 0.6 },
        { g: "montrer", quoi: "c1b", duree: 0.1 },
        { g: "retirer", quoi: "feutre", vers: [60, 20, 90], duree: 0.8 },
        { g: "montrer", quoi: ["c2a", "c2b", "c3a", "c3b", "c4a", "c4b"], ensemble: true, duree: 0.1 }
      ] },
      { titre: "Sertir une seule fois", gestes: [
        { g: "cadre", vers: [U0 + 20, 1245, 40], large: 200, az: 20, el: 10, duree: 0.4 },
        { g: "attendre", duree: 2, dit: "Contrôle encore la fenêtre juste avant." },
        { g: "cadre", vers: [U0 + 90, 1270, 90], large: 560, az: -30, el: 16 },
        { g: "poser", quoi: "sert_v", de: [0, 0, 260], duree: 1.8, dit: "Pose les mors d'équerre, à la place indiquée, et appuie jusqu'à la fin du cycle." },
        { g: "attendre", duree: 2.6 },
        { g: "montrer", quoi: S1, ensemble: true, de: [0, 0, 0], duree: 0.1 },
        { g: "retirer", quoi: "sert_v", vers: [0, 0, 260], duree: 1.4 },
        { g: "cadre", vers: [U0 + 10, 1240, 40], large: 170, az: -14, el: 10 },
        { g: "attendre", duree: 1.6, dit: "Regarde l'empreinte : régulière, tout autour." },
        { g: "poser", quoi: "feutre", de: [60, 20, 90], jusqu: [-3, -6, 0], duree: 1, dit: "Barre la croix au feutre." },
        { g: "changer", quoi: "feutre", pos: [15, -6, 0], duree: 0.8 },
        { g: "montrer", quoi: "c1z", duree: 0.1 },
        { g: "retirer", quoi: "feutre", vers: [60, 20, 90], duree: 0.8 },
        { g: "cadre", vers: [30, 1380, 90], large: 820, az: -24, el: 12 },
        { g: "poser", quoi: "sert_h", de: [0, 0, 260], duree: 1.2 },
        { g: "montrer", quoi: S2, ensemble: true, de: [0, 0, 0], duree: 0.1 },
        { g: "changer", quoi: "sert_h", pos: [0, 0, 120], duree: 0.6 },
        { g: "changer", quoi: "sert_h", pos: [48, 0, 0], duree: 0.8 },
        { g: "montrer", quoi: S3.concat(S4), ensemble: true, de: [0, 0, 0], duree: 0.1 },
        { g: "changer", quoi: "sert_h", pos: [48, 0, 120], duree: 0.6 },
        { g: "changer", quoi: "sert_h", pos: [182.5, 0, 0], duree: 0.8 },
        { g: "montrer", quoi: S5.concat(S6), ensemble: true, de: [0, 0, 0], duree: 0.1 },
        { g: "retirer", quoi: "sert_h", vers: [0, 0, 260], duree: 0.8 },
        { g: "montrer", quoi: ["c2z", "c3z", "c4z"], ensemble: true, duree: 0.1 },
        { g: "attendre", duree: 1.4 }
      ] },
      { titre: "Éprouver avant de fermer", gestes: [
        { g: "cadre", vers: [250, 1430, 40], large: 300, az: -8, el: 28 },
        { g: "tourner", quoi: "rm_m", angle: -90, duree: 2, dit: "Ferme les robinets." },
        { g: "cadre", vers: [-1150, 1025, 40], large: 330, az: 4 },
        { g: "tourner", quoi: "vanne_m", angle: -90, duree: 2.4, dit: "Ouvre l'eau lentement." },
        { g: "cadre", vers: [270, 1230, 150], large: 720, az: -14, el: 18 },
        { g: "poser", quoi: "seau", de: [100, -260, 160], duree: 1.2, dit: "Purge l'air au point le plus loin." },
        { g: "tourner", quoi: "rm_m", angle: 90, duree: 1.4 },
        { g: "couler", quoi: "purge", duree: 2.6 },
        { g: "tourner", quoi: "rm_m", angle: -90, duree: 1 },
        { g: "cadre", vers: [-240, 1350, 40], large: 560, az: -14, el: 12 },
        { g: "poser", quoi: "pap1", de: [-60, -40, 120], duree: 1.2, dit: "Passe un papier sec autour de chaque raccord." },
        { g: "changer", quoi: "pap1", pos: [0, 40, 0], duree: 0.8 },
        { g: "retirer", quoi: "pap1", vers: [-60, -40, 120], duree: 0.8 },
        { g: "poser", quoi: "pap2", de: [-60, -40, 120], duree: 1 },
        { g: "retirer", quoi: "pap2", vers: [-60, -40, 120], duree: 0.8 },
        { g: "retirer", quoi: "col_t", vers: [0, 0, 200], duree: 0.1 },
        { g: "poser", quoi: "col1", de: [60, 0, 0], duree: 1.2, dit: "Fixe les colliers, sans serrer le tube." },
        { g: "poser", quoi: "col2", de: [60, 0, 0], duree: 1 },
        { g: "cadre", vers: [-80, 1290, 60], large: 1000, az: -8, el: 10 },
        { g: "attendre", duree: 1.6, dit: "Recommence le contrôle après une heure, puis le lendemain." },
        { g: "controler", avec: "metre", en: [-90, 1530, 2], angle: 0, long: 640, duree: 2.6, dit: "Photographie le trajet avec un mètre avant de refermer." },
        { g: "attendre", duree: 1 }
      ] }
    ]
  });
})();
