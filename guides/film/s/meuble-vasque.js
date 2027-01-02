// Film du tutoriel « Poser un meuble vasque » : l'ancien lavabo, le mur carrelé percé, le meuble suspendu et ses tiroirs, la vasque équipée à l'envers, puis le raccordement. Le scénario est fabriqué par un petit programme. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, ZM = 316, ZR = 880, ZV = 575, ZE = 500, UT = 1400, UB = UT - 70, VT = 250, ZT = 774, BIAIS = 12.3;   // le dessous du meuble, le dessus de la vasque, les vannes, l'évacuation ; la table, la vasque retournée dessus ; le modèle est tourné de 12,3°
  var CER = "^(ceramique|chrome|plastique)", BOIS = "chene", INOX = "inox|#C9CDD1", PVC = "plastique|#EFEEEA", SILI = "laque|#F6F5F1";
  function el(n, e) { E[n] = e; return n; }
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function b(n, sur, u, v, w, l, h, ep, mat, plus) { return el(n, Object.assign({ f: "boite", sur: sur, en: [u, v, w], l: l, h: h, ep: ep, mat: mat }, plus || {})); }
  function tube(n, pts, d, mat, plus) { return el(n, Object.assign({ f: "tube", sur: "sol", pts: pts, d: d, mat: mat }, plus || {})); }

  // ------------------------------------------------------------ le mur carrelé, les trois sorties
  el("carreaux", { f: "grille", sur: "mur", en: [0, 650, 0], l: 197, h: 197, nu: 15, nv: 6, ep: 7, joint: 3, mat: "ceramique|#E9EDEA", fait: true });
  b("joints_mur", "mur", 0, 650, 0, 2998, 1198, 5, "enduit|#B9BCB8");
  [-75, 75].forEach(function (u, i) { el("vanne" + i, { f: "objet", b: "robinet_equerre", debout: true, sur: "mur", en: [u, ZV - 14, 7] }); });
  tube("evac", [[4, 1000, ZE], [4, 936, ZE]], 40, PVC); el("rosace", { f: "disque", sur: "mur", en: [4, ZE, 7], d: 62, ep: 4, mat: "chrome|#D9DCDF" });
  el("bouchon", { f: "objet", b: "essuie_tout", k: 1, ech: 0.24, sur: "sol", en: [4, 916, ZE - 30], cache: true });

  // ------------------------------------------------------------ l'ancien lavabo : la vasque accrochée au mur, son robinet, son siphon, ses flexibles, son joint
  var ANC = [el("a_vasque", { f: "objet", b: "meuble_vasque", garde: CER, centre: false, ech: 0.7, sur: "sol", tourne: [0, 0, BIAIS], en: [0, 822, 853 - 393] }), el("a_mit", { f: "objet", b: "mitigeur", k: 5, ech: 0.85, sur: "sol", tourne: [0, 0, -45], en: [-7, 907, 852] })];
  ANC.push(tube("a_descente", [[3, 821, 812], [3, 821, 588]], 34, "chrome|#D9DCDF"));
  el("a_siphon", { f: "objet", b: "siphon_lavabo", sur: "sol", tourne: [0, 0, 90], en: [4, 866, ZE - 90] });
  var AF = [-75, 75].map(function (u, i) { return tube("a_flex" + i, [[u, 966, ZV + 22], [u * 0.9, 958, ZV + 90], [u * 0.2 - 7, 947, 836]], 12, INOX); });
  el("a_joint", { f: "cordon", sur: "mur", pts: [[-284, 855, 9], [284, 855, 9]], d: 8, mat: "laque|#D9D3BE", fait: true });
  el("jet_a", { f: "jet", sur: "sol", en: [-7, 862, 0], pts: [[-7, 862, 925], [-7, 861, 870], [-7, 859, 816]], d: 11 });
  el("bassine", { f: "objet", b: "bassine", sur: "sol", en: [0, 760, 0], cache: true });
  var ANCT = [[-200, 700], [200, 700]].map(function (q, i) { return el("at" + i, { f: "trou", la: true, sur: "mur", en: [q[0], q[1], 7], d: 11, eclat: 2 }); }), REB = [[-200, 700], [200, 700]].map(function (q, i) { return el("reb" + i, { f: "zone", sur: "mur", en: [q[0], q[1], 9], l: 26, h: 24, rond: true, plein: true, mat: "enduit|#F1F0EA" }); });

  // ------------------------------------------------------------ les repères : l'axe, le dessus de la vasque, les croix ; les trous, les chevilles, les vis
  el("axe", { f: "trait", sur: "mur", pts: [[0, 1220, 8], [0, 1010, 8]], l: 2, couleur: "#3A3733" }); el("axe2", { f: "trait", sur: "mur", pts: [[0, 1010, 8], [0, 610, 8]], l: 2, couleur: "#3A3733" }); el("dessus", { f: "trait", sur: "mur", pts: [[-452, ZR, 8], [452, ZR, 8]], l: 2, couleur: "#3A3733" });
  var FIX = [[-330, 800], [330, 800], [-330, 372], [330, 372]];
  var TR = FIX.map(function (q, i) { return el("t" + i, { f: "trou", sur: "mur", en: [q[0], q[1], 7], d: 11 }); }), CH = FIX.map(function (q, i) { return el("ch" + i, { f: "cheville", sur: "mur", en: [q[0], q[1], 9], d: 10, long: 60 }); });
  var SG = FIX.map(function (q, i) { return el("sg" + i, { f: "pate", sur: "mur", en: [q[0], q[1], 7], d: 14, ep: 1.6, mat: SILI }); });
  var VI = FIX.map(function (q, i) { return el("vi" + i, { f: "vis", sur: "mur", en: [q[0], q[1], 24], d: 8, long: 80, mat: "acier|#B9BDC0" }); });

  // ------------------------------------------------------------ le meuble : la caisse ouverte devant, ses deux traverses de fixation ; ses tiroirs, au sol puis en place
  var CA = [b("cg", "sol", -432, 735, ZM, 16, 515, 537, BOIS, { r: 1 }), b("cd", "sol", 432, 735, ZM, 16, 515, 537, BOIS, { r: 1 }), b("cb", "sol", 0, 735, ZM, 848, 515, 16, BOIS), b("ch", "sol", 0, 985, 756, 848, 16, 88, BOIS), b("cbt", "sol", 0, 985, ZM + 16, 848, 16, 84, BOIS)];
  function tiroir(p, du, dv, dz, z, haut) {   // la façade et sa gorge, les côtés, le fond et l'arrière ; celui du haut est découpé en U pour le siphon
    var P = "laque|#EFEDE6", n = [b(p + "f", "sol", du, 467 + dv, z + dz, 880, 18, 264, BOIS)];
    n.push(b(p + "o", "sol", du, 461 + dv, z + dz + 246, 880, 8, 18, "mat|#6E5231"));
    [-408, 408].forEach(function (u, i) { n.push(b(p + "c" + i, "sol", u + du, 676 + dv, z + dz + 30, 12, 400, 130, P)); });
    if (haut) {
      n.push(b(p + "b", "sol", du, 548 + dv, z + dz + 30, 804, 144, 8, P), b(p + "t", "sol", du, 614 + dv, z + dz + 30, 250, 12, 130, P));
      [-263, 263].forEach(function (u, i) { n.push(b(p + "b" + i, "sol", u + du, 748 + dv, z + dz + 30, 278, 256, 8, P), b(p + "a" + i, "sol", u + du, 870 + dv, z + dz + 30, 278, 12, 130, P), b(p + "u" + i, "sol", (u < 0 ? -130 : 130) + du, 742 + dv, z + dz + 30, 12, 256, 130, P)); });
    } else n.push(b(p + "b", "sol", du, 676 + dv, z + dz + 30, 804, 400, 8, P), b(p + "a", "sol", du, 870 + dv, z + dz + 30, 804, 12, 130, P));
    return n;
  }
  var T1 = tiroir("h", 0, 0, 0, 588, true), T2 = tiroir("s", 0, 0, 0, 320, false), S1 = tiroir("x", -1000, -80, -326, 588, true), S2 = tiroir("y", -1000, -80, -320, 320, false);

  // ------------------------------------------------------------ la table et sa couverture ; la vasque à l'envers, son mitigeur, ses fixations, ses flexibles, sa bonde
  el("tret0", { f: "objet", b: "treteaux", k: 0, sur: "sol", en: [UT - 360, 470, 0] }); el("tret1", { f: "objet", b: "treteaux", k: 0, sur: "sol", en: [UT + 360, 470, 0] });
  b("plateau", "sol", UT, 460, 736, 1240, 620, 22, "contreplaque", { r: 2 }); b("couverture", "sol", UT, 455, 758, 1080, 600, 15, "tissu|#7C8C97", { r: 6 });
  var VU = [el("u_vasque", { f: "objet", b: "meuble_vasque", garde: CER, tourne: [180, 0, BIAIS], ech: 1.1, sur: "sol", en: [UB, VT, ZT - 3] }), b("u_cuve", "sol", UB + 4, VT + 35, ZT + 24, 582, 322, 26, "ceramique|#E9EAE9", { r: 11 }), b("u_fond", "sol", UB + 4, VT + 35, ZT + 48, 470, 214, 20, "ceramique|#E9EAE9", { r: 9 })];
  var UR = UB - 11, VR = VT - 198, OFF = [UT + 505 - UR, 300 - VR, 175];   // le trou du robinet ; le robinet attend tête en bas, sur la table
  var MU = [el("u_mit", { f: "objet", b: "mitigeur", k: 5, sur: "sol", tourne: [180, 0, -45], ancre: [0.5, 0.5, 1], en: [UR, VR + 48, ZT - 6], metal: 0.82 })];
  el("u_joint", { f: "objet", b: "mitigeur", k: 1, sur: "sol", en: [UR, VR, ZT - 6] });
  var FU = [-1, 1].map(function (s, i) { return tube("u_flex" + i, [[UR + s * 10, VR, ZT - 8], [UR + s * 12, VR, ZT + 120], [UR + s * 26, VR + 10, ZT + 210], [UR + s * 66, VR + 34, ZT + 248], [UR + s * 108, VR + 60, ZT + 214], [UR + s * 122, VR + 70, ZT + 160]], 12, INOX); });
  var FB = [-1, 1].map(function (s, i) { return tube("u_ecf" + i, [[UR + s * 10, VR, ZT - 6], [UR + s * 10, VR, ZT + 14]], 15, "laiton|#C9A25E"); });
  el("u_bride", { f: "objet", b: "mitigeur", k: 3, sur: "sol", en: [UR, VR, ZT + 28] }); tube("u_ecrou", [[UR, VR + 17, ZT + 33], [UR, VR + 17, ZT + 45]], 15, "laiton|#B08D3E");
  tube("u_tige", [[UR, VR + 17, ZT + 4], [UR, VR + 17, ZT + 84]], 8, "inox|#B9BDC1");
  var BU = [tube("u_bonde", [[UB + 4, VT + 2, ZT + 60], [UB + 4, VT + 2, ZT + 160]], 38, "chrome|#D9DCDF")], BE = tube("u_ecb", [[UB + 4, VT + 2, ZT + 69], [UB + 4, VT + 2, ZT + 84]], 62, "laiton|#C9A25E");
  var RO = MU.concat(FU, FB, ["u_joint"]);

  // ------------------------------------------------------------ la vasque en place, son mitigeur, son siphon, ses flexibles, l'eau, les cordons
  var VQ = [el("vasque", { f: "objet", b: "meuble_vasque", garde: CER, centre: false, ech: 1.1, tourne: [0, 0, BIAIS], sur: "sol", en: [0, 724, ZR - 617] }), el("mit", { f: "objet", b: "mitigeur", k: 5, sur: "sol", tourne: [0, 0, -45], en: [-11, 874, ZR - 1] })];
  tube("descente", [[4, 722, 816], [4, 722, 588]], 34, "chrome|#D9DCDF"); el("siphon", { f: "objet", b: "siphon_lavabo", sur: "sol", tourne: [0, 0, 90], en: [4, 767, ZE - 90] }); tube("rallonge", [[4, 838, ZE], [4, 945, ZE]], 33, PVC);
  var FX = [-1, 1].map(function (s, i) { return tube("flex" + i, [[s * 75, 966, ZV + 22], [s * 72, 955, ZV + 110], [s * 12 - 11, 922, 866]], 12, INOX); });
  b("papier", "sol", -75, 930, ZV + 14, 60, 90, 0.6, "papier|#FBFAF5", { cache: true });
  el("papier2", { f: "objet", b: "essuie_tout", k: 1, ech: 0.34, sur: "sol", en: [4, 742, ZE - 60], cache: true });
  el("jet", { f: "jet", sur: "sol", en: [-11, 820, 0], pts: [[-11, 820, ZR + 86], [-11, 819, ZR + 10], [-11, 816, ZR - 60]], d: 13 });
  b("eau", "sol", 4, 689, ZR - 63, 560, 310, 3, "verre|#9CCBDD", { cache: true, r: 1 });
  el("cs0", { f: "cordon", sur: "sol", pts: [[-432, 490, ZM + 538], [-432, 975, ZM + 538]], d: 9, mat: SILI }); el("cs1", { f: "cordon", sur: "sol", pts: [[432, 490, ZM + 538], [432, 975, ZM + 538]], d: 9, mat: SILI }); el("cs2", { f: "cordon", sur: "sol", pts: [[-415, 985, 845], [415, 985, 845]], d: 9, mat: SILI });
  el("jm", { f: "cordon", sur: "mur", pts: [[-446, ZR + 2, 10], [446, ZR + 2, 10]], d: 9, mat: SILI });

  var FACE = { sur: "mur", vers: [0, 640, 200], large: 1900, az: -20, el: 10 }, DESSOUS = { sur: "sol", vers: [0, 830, 640], large: 860, az: -24, el: 4 }, TABLE = { sur: "sol", vers: [UT, 250, ZT + 70], large: 1350, az: -22, el: 26 };
  Film.definir("meuble-vasque", {
    titre: "Poser un meuble vasque",
    lieu: { sorte: "piece", sur: "mur", mur: "mur|#D3DAD6", sol: "carrelage|#BDB9AF", larg: 4400 },
    elements: E,
    etapes: [
      { titre: "Relever et choisir", gestes: [
        g("cadre", FACE), g("attendre", { duree: 2 }),
        g("tracer", { quoi: "axe", duree: 2, dit: "Trace l'axe du futur meuble sur le mur." }),
        g("cadre", { sur: "mur", vers: [0, 420, 60], large: 1100, az: -30, el: 6 }),
        g("controler", { avec: "metre", sur: "mur", en: [-75, 290, 8], angle: 90, long: 540, duree: 2.2, dit: "Mesure les trois sorties depuis le sol et depuis l'axe." }), g("controler", { avec: "metre", sur: "mur", en: [130, ZE, 8], angle: 180, long: 130, duree: 1.6 }),
        g("cadre", { sur: "mur", vers: [-420, 900, 60], large: 1100, az: -24, el: 8 }), g("frapper", { avec: "maillet", sur: "mur", en: [[-560, 1000, 7], [-430, 860, 7], [-560, 720, 7]], coups: 2, dit: "Tape le mur et note ce qu'il est." })
      ] },
      { titre: "Déposer l'ancien lavabo", gestes: [
        g("cadre", { sur: "mur", vers: [0, 640, 120], large: 640, az: -26, el: 4 }), g("couler", { quoi: "jet_a", duree: 2.4, dit: "Ferme les deux vannes et ouvre le robinet." }),
        g("poser", { quoi: "bassine", de: [0, -400, 0], duree: 1.2 }), g("retirer", { quoi: "a_siphon", vers: [0, -120, -260], duree: 1.6, dit: "Dévisse le siphon au-dessus de la bassine." }),
        g("tenir", { avec: "cle_molette", sur: "mur", en: [-75, ZV + 24, 36], angle: 30, duree: 1.6, dit: "Dévisse les deux flexibles." }), g("retirer", { quoi: AF, vers: [0, -120, -100], duree: 0.8 }),
        g("cadre", { sur: "mur", vers: [0, 820, 120], large: 1000, az: -22, el: 24 }), g("couper", { sur: "mur", pts: [[-284, 855, 10], [284, 855, 10]], duree: 2, dit: "Coupe le joint au mur et dépose la vasque à deux." }), g("changer", { quoi: "a_joint", alpha: 0, duree: 0.1 }),
        g("cadre", FACE), g("changer", { quoi: ANC, pos: [0, -700, 60], duree: 1.8 }), g("changer", { quoi: ANC, alpha: 0, duree: 0.2 }), g("retirer", { quoi: "bassine", vers: [0, -500, 0], duree: 0.6 }),
        g("cadre", { sur: "mur", vers: [0, 620, 60], large: 760, az: -24, el: 8 }), g("poser", { quoi: "bouchon", de: [0, -200, 60], duree: 1.2, dit: "Bouche l'évacuation avec un chiffon qui dépasse." }),
        g("etaler", { avec: "couteau", quoi: "reb0", couche: 1, dit: "Rebouche les anciens trous." }), g("etaler", { avec: "couteau", quoi: "reb1", couche: 1 }), g("changer", { quoi: ANCT, alpha: 0, duree: 0.02 })
      ] },
      { titre: "Tracer et percer", gestes: [
        g("cadre", { sur: "mur", vers: [0, 700, 0], large: 1300, az: -20, el: 6 }),
        g("tracer", { quoi: "axe2", duree: 1.4 }), g("tenir", { avec: "niveau", sur: "mur", en: [-140, ZR + 2, 7], angle: 0, duree: 1.4 }), g("tracer", { quoi: "dessus", duree: 2, dit: "Trace le dessus de la vasque, de niveau." }),
        g("suivre", { avec: "detecteur", sur: "mur", pts: [[-430, 800, 7], [-230, 800, 7]], duree: 1.6, dit: "Passe le détecteur dans un carré de 20 cm autour." }), g("suivre", { avec: "detecteur", sur: "mur", pts: [[230, 800, 7], [430, 800, 7]], duree: 1.6 }),
        g("percer", { quoi: TR, avec: "perceuse", prof: 70, duree: 1.5, dit: "Perce le carreau sans percussion, puis le mur." }),
        g("cadre", { sur: "mur", vers: [-330, 800, 0], large: 420, az: -24, el: 6 }), g("tenir", { avec: "pistolet", sur: "mur", en: [-330, 800, 8], duree: 1.2, dit: "Dépoussière, mets une goutte de silicone et la cheville." }), g("montrer", { quoi: SG }),
        g("enfoncer", { quoi: CH, coups: 3 })
      ] },
      { titre: "Fixer le meuble", gestes: [
        g("cadre", { sur: "sol", vers: [-440, 500, 300], large: 1950, az: -16, el: 14 }), g("poser", { quoi: S2, ensemble: true, de: [0, -260, 0], duree: 1 }), g("poser", { quoi: S1, ensemble: true, de: [0, -260, 0], duree: 1 }), g("attendre", { duree: 2, dit: "Sors les tiroirs et les portes." }),
        g("poser", { quoi: CA, ensemble: true, de: [0, -420, 60], duree: 2.4, dit: "Présente le meuble à deux et accroche-le." }),
        g("cadre", { sur: "mur", vers: [0, 640, 300], large: 1250, az: -20, el: 14 }), g("tenir", { avec: "niveau", sur: "mur", en: [0, 846, 34], angle: 0, duree: 2, dit: "Règle le niveau en largeur et en profondeur." }),
        g("visser", { quoi: VI, duree: 1.3, dit: "Serre les vis du haut, puis pose celles du bas." }), g("attendre", { duree: 1.6, dit: "Appuie des deux mains sur le bord avant." })
      ] },
      { titre: "Équiper la vasque", gestes: [
        g("poser", { quoi: MU, ensemble: true, de: [0, 0, 0], duree: 0.02 }), g("changer", { quoi: MU, pos: OFF, duree: 0.02 }),
        g("cadre", TABLE), g("poser", { quoi: VU, ensemble: true, de: [0, 0, 260], duree: 1.6, dit: "Pose la vasque à l'envers sur une couverture." }),
        g("cadre", { sur: "sol", vers: [UT + 440, 260, ZT + 150], large: 640, az: -22, el: 16 }), g("poser", { quoi: FB.concat(FU), ensemble: true, de: [0, 0, 0], duree: 0.02 }), g("changer", { quoi: FB.concat(FU), pos: [OFF[0], OFF[1], OFF[2] + 140], duree: 0.02 }), g("changer", { quoi: FB.concat(FU), pos: OFF, duree: 1.3, dit: "Visse les flexibles à la main sur le mitigeur, puis un quart de tour." }),
        g("tenir", { avec: "cle_plate", sur: "sol", en: [UR + OFF[0] + 10, VR + OFF[1], ZT + 178], angle: 40, duree: 1.2 }), g("poser", { quoi: "u_joint", de: [0, 0, 0], duree: 0.02 }), g("changer", { quoi: "u_joint", pos: [OFF[0], OFF[1], OFF[2] + 90], duree: 0.02 }), g("changer", { quoi: "u_joint", pos: OFF, duree: 0.8, dit: "Pose le mitigeur, joint dessous, et serre l'écrou." }),
        g("cadre", { sur: "sol", vers: [UT + 60, 130, ZT + 60], large: 1050, az: -22, el: 16 }), g("changer", { quoi: RO, pos: [OFF[0], -230, 120], duree: 1 }), g("changer", { quoi: RO, pos: [0, -230, -260], duree: 1.2 }), g("changer", { quoi: RO, pos: [0, 0, -270], duree: 0.8 }), g("changer", { quoi: RO, pos: [0, 0, 0], duree: 1 }),
        g("cadre", { sur: "sol", vers: [UR + 60, VR + 60, ZT + 60], large: 560, az: -20, el: 24 }), g("poser", { quoi: ["u_tige", "u_bride"], ensemble: true, de: [0, 0, 120], duree: 0.9 }), g("poser", { quoi: "u_ecrou", de: [0, 0, 90], duree: 0.9 }), g("tenir", { avec: "cle_plate", sur: "sol", en: [UR, VR + 17, ZT + 39], angle: 40, duree: 1.2, garde: true }), g("tenir", { avec: "cle_plate", sur: "sol", en: [UR, VR + 17, ZT + 39], angle: 80, duree: 0.8 }),
        g("cadre", TABLE), g("poser", { quoi: BU, de: [0, 0, 160], duree: 1.1, dit: "Monte la bonde avec ses joints, dans l'ordre de la notice." }), g("poser", { quoi: BE, de: [0, 0, 160], duree: 0.9 }), g("attendre", { duree: 1.4, dit: "Aligne le bec avec la bonde avant de bloquer." })
      ] },
      { titre: "Raccorder", gestes: [
        g("cadre", FACE), g("changer", { quoi: VU.concat(RO, BU, BE, ["u_tige", "u_bride", "u_ecrou"]), pos: [0, 0, 260], duree: 0.9 }), g("changer", { quoi: VU.concat(RO, BU, BE, ["u_tige", "u_bride", "u_ecrou"]), alpha: 0, duree: 0.2 }), g("retirer", { quoi: "bouchon", vers: [0, -260, 0], duree: 0.4 }),
        g("poser", { quoi: VQ, ensemble: true, de: [0, -160, 260], duree: 2, dit: "Pose la vasque sans la coller." }),
        g("cadre", DESSOUS), g("poser", { quoi: ["descente", "siphon"], ensemble: true, de: [0, -300, 0], duree: 1.6, dit: "Assemble le siphon et enfonce-le dans le tube du mur." }), g("poser", { quoi: "rallonge", de: [0, -60, 0], duree: 0.9 }),
        g("attendre", { duree: 1.4, dit: "Contrôle la pente." }), g("poser", { quoi: FX, ensemble: true, de: [0, -160, 0], duree: 1.2, dit: "Branche les flexibles : chaud à gauche." }), g("tenir", { avec: "cle_molette", sur: "mur", en: [-75, ZV + 24, 36], angle: 30, duree: 1.4 }), g("tenir", { avec: "cle_molette", sur: "mur", en: [75, ZV + 24, 36], angle: 30, duree: 1.2 }),
        g("cadre", { sur: "sol", vers: [-200, 420, 560], large: 1900, az: -24, el: 20 }), g("changer", { quoi: S1, pos: [0, 0, 160], duree: 0.8, dit: "Remets les tiroirs et ouvre-les en grand." }), g("changer", { quoi: S1, alpha: 0, duree: 0.2 }), g("poser", { quoi: T1, ensemble: true, de: [0, -520, 0], duree: 1.3 }), g("changer", { quoi: S2, pos: [0, 0, 160], duree: 0.8 }), g("changer", { quoi: S2, alpha: 0, duree: 0.2 }), g("poser", { quoi: T2, ensemble: true, de: [0, -520, 0], duree: 1.3 }),
        g("changer", { quoi: T1, pos: [0, -400, 0], duree: 1.3 }), g("attendre", { duree: 1.2 }), g("changer", { quoi: T1, pos: [0, 0, 0], duree: 1.2 })
      ] },
      { titre: "Éprouver et coller", gestes: [
        g("cadre", { sur: "mur", vers: [-60, 600, 40], large: 460, az: -14, el: -4 }), g("changer", { quoi: T1.concat(T2), pos: [0, 0, 0], alpha: 0.12, duree: 0.8 }), g("poser", { quoi: "papier", de: [0, -200, 0], duree: 1.2, dit: "Ouvre les vannes et contrôle les flexibles au papier." }), g("attendre", { duree: 1.4 }), g("retirer", { quoi: "papier", vers: [0, -200, 0], duree: 0.7 }),
        g("changer", { quoi: T1.concat(T2), pos: [0, 0, 0], alpha: 1, duree: 0.6 }),
        g("cadre", { sur: "sol", vers: [0, 690, ZR], large: 1050, az: -20, el: 30 }), g("montrer", { quoi: "eau" }), g("couler", { quoi: "jet", duree: 2.4, dit: "Bouche la bonde, remplis, puis vide d'un coup." }), g("changer", { quoi: "eau", pos: [0, 0, 44], duree: 2 }), g("changer", { quoi: "eau", pos: [0, 0, -30], duree: 1.6 }), g("changer", { quoi: "eau", alpha: 0, duree: 0.2 }),
        g("changer", { quoi: T1.concat(T2), alpha: 0.12, duree: 0.6 }), g("cadre", { sur: "mur", vers: [-20, 520, 160], large: 520, az: -16, el: -2 }), g("poser", { quoi: "papier2", de: [0, -220, 0], duree: 1, dit: "Essuie et contrôle chaque écrou du siphon." }), g("changer", { quoi: "papier2", pos: [0, 0, 90], duree: 1 }), g("retirer", { quoi: "papier2", vers: [0, -220, 0], duree: 0.6 }), g("changer", { quoi: T1.concat(T2), pos: [0, 0, 0], alpha: 1, duree: 0.6 }),
        g("cadre", { sur: "sol", vers: [0, 700, ZR - 40], large: 1250, az: -26, el: 24 }), g("changer", { quoi: VQ, pos: [0, -40, 190], duree: 1.4, dit: "Soulève la vasque, pose trois cordons de silicone et remets-la." }),
        g("cordon", { quoi: "cs0", duree: 1.4 }), g("cordon", { quoi: "cs1", duree: 1.4 }), g("cordon", { quoi: "cs2", duree: 1.6 }), g("changer", { quoi: VQ, pos: [0, 0, 0], duree: 1.4 }),
        g("cordon", { quoi: "jm", duree: 2.6, dit: "Fais le joint contre le mur et lisse-le." }),
        g("cadre", FACE), g("attendre", { duree: 3, dit: "N'utilise pas la vasque pendant 24 heures." })
      ] }
    ]
  });
})();
