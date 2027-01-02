// Film du tutoriel « Faire l'étanchéité sous carrelage » : un coin douche en plaques hydrofuges, ses bandes, ses manchettes, deux couches croisées, puis les carreaux. Le scénario est fabriqué par un petit programme. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, G = 100, D = 1300, B = 62, HT = 2050, LM = D - G, HM = HT - B, UM = (G + D) / 2, VM = (B + HT) / 2;   // la zone de douche : bord gauche, l'angle, le dessus du receveur, le haut
  var R1 = "laque|#6FA3BE", R2 = "laque|#2E6C94", TISSU = "tissu|#EDEBE4", ENDUIT = "enduit|#D8D6CC", BLANC = "ceramique|#EFEDE6", SILI = "laque|#F6F5F1";
  function el(n, e) { E[n] = e; return n; }
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function zone(n, sur, u, v, w, l, h, o) { return el(n, Object.assign({ f: "zone", sur: sur, en: [u, v, w], l: l, h: h, ep: 0.4 }, o)); }

  // ------------------------------------------------------------ le receveur, ses bords, sa bonde ; les deux arrivées d'eau
  el("receveur", { f: "boite", sur: "sol", en: [800, 600, 0], l: 1000, h: 800, ep: 42, r: 4, mat: "gres|#E9E6DF" });
  [[800, 980, 1000, 40], [800, 220, 1000, 40], [320, 600, 40, 720], [1280, 600, 40, 720]].forEach(function (c, i) { el("bord" + i, { f: "boite", sur: "sol", en: [c[0], c[1], 0], l: c[2], h: c[3], ep: 60, r: 6, mat: "gres|#E9E6DF" }); });
  el("bonde", { f: "disque", sur: "sol", en: [800, 600, 42], d: 116, ep: 3, mat: "inox|#C9CCCE" });
  [640, 790].forEach(function (u, i) { el("tuyau" + i, { f: "tube", sur: "mur", en: [u, 1100, 0], pts: [[u, 1100, 0], [u, 1100, 62]], d: 22, mat: "cuivre|#B9693A" }); el("nez" + i, { f: "disque", sur: "mur", en: [u, 1100, 62], d: 17, ep: 0.5, mat: "mat|#2B211B" }); });

  // ------------------------------------------------------------ les plaques : leur joint, les trous, les gouttes à gratter
  el("joint_p", { f: "boite", sur: "mur", en: [430, 1250, 0], l: 3, h: 2496, ep: 0.4, mat: "mat|#4E5A4C" });
  var TROUS = [[260, 1560], [560, 1420], [1010, 1500], [960, 820]].map(function (q, i) { return el("trou" + i, { f: "trou", la: true, sur: "mur", en: q, d: 11, eclat: 3 }); });
  var GOUTTES = [[300, 860, 34], [880, 1660, 28], [620, 640, 38], [1100, 1180, 30]].map(function (q, i) { return el("goutte" + i, { f: "pate", fait: true, sur: "mur", en: [q[0], q[1], 0], d: q[2], ep: 10, mat: "enduit|#EFEBDF" }); });
  zone("enduit_j", "mur", 430, VM, 0.4, 120, HM, { mat: ENDUIT, plein: true });
  TROUS.forEach(function (n, i) { zone("bouche" + i, "mur", E[n].en[0], E[n].en[1], 0.4, 54, 46, { rond: true, plein: true, mat: ENDUIT }); });
  zone("poussiere", "sol", -300, 300, 0.3, 1100, 900, { fait: true, opacite: 0.4, mat: "mat|#E6E1D4" });
  zone("prim_m", "mur", UM, VM, 0.8, LM, HM, { opacite: 0.34, mat: "laque|#F2EFE4" }); zone("prim_d", "mur_d", -500, VM, 0.8, 1000, HM, { opacite: 0.34, mat: "laque|#F2EFE4" });
  el("masque", { f: "ruban", sur: "sol", en: [800, 965, 60.4], pts: [[322, 964, 60.4], [1262, 964, 60.4], [1262, 222, 60.4]], l: 30, ep: 0.4, mat: "papier|#D9B441" });

  // ------------------------------------------------------------ le tracé : la hauteur, les côtés, la remontée au pied des murs
  el("tr_m", { f: "trait", sur: "mur", pts: [[G, 100, 1.4], [G, HT, 1.4], [D, HT, 1.4]], l: 3.4, couleur: "#33302C" });
  el("tr_d", { f: "trait", sur: "mur_d", pts: [[-1000, HT, 1.4], [0, HT, 1.4], [0, 100, 1.4]], l: 3.4, couleur: "#33302C" });
  el("tr_s", { f: "trait", sur: "mur", pts: [[-1300, 100, 1.4], [G, 100, 1.4]], l: 3.4, couleur: "#33302C" });
  [640, 790].forEach(function (u, i) { var pts = []; for (var j = 0; j <= 18; j++) pts.push([u + 62 * Math.cos(j * Math.PI / 9), 1100 + 62 * Math.sin(j * Math.PI / 9), 1.4]); el("rond" + i, { f: "trait", sur: "mur", pts: pts, l: 3, couleur: "#33302C" }); });

  // ------------------------------------------------------------ les bandes d'angle, en deux longueurs qui se chevauchent, celles du receveur, les manchettes
  zone("a1m", "mur", D - 66, VM, 1.4, 132, HM, { mat: R1 }); zone("a1d", "mur_d", -1000 + 66, VM, 1.4, 132, HM, { mat: R1 });
  function bande(n, sur, u, v, l, h, w) { return el(n, { f: "boite", sur: sur, en: [u, v, w], l: l, h: h, ep: 0.7, mat: TISSU }); }
  var B1 = [bande("b1m", "mur", D - 31, 1550, 60, 1000, 2), bande("b1d", "mur_d", -969, 1550, 60, 1000, 2)], B2 = [bande("b2m", "mur", D - 31, 582, 60, 1036, 2.8), bande("b2d", "mur_d", -969, 582, 60, 1036, 2.8)];
  zone("a2m", "mur", D - 66, VM, 3.8, 132, HM, { mat: R1 }); zone("a2d", "mur_d", -1000 + 66, VM, 3.8, 132, HM, { mat: R1 });
  zone("p1m", "mur", 735, B + 60, 1.4, 990, 118, { mat: R1 }); zone("p1d", "mur_d", -535, B + 60, 1.4, 800, 118, { mat: R1 });
  var B3 = [bande("b3m", "mur", 735, B + 34, 990, 60, 2), bande("b3d", "mur_d", -535, B + 34, 800, 60, 2)];
  zone("p2m", "mur", 735, B + 60, 3.6, 990, 118, { mat: R1 }); zone("p2d", "mur_d", -535, B + 60, 3.6, 800, 118, { mat: R1 });
  zone("man_r", "mur", 715, 1100, 1.4, 330, 190, { mat: R1 });
  var MAN = [640, 790].map(function (u, i) { return el("manch" + i, { f: "boite", sur: "mur", en: [u, 1100, 1.9], l: 142, h: 142, ep: 0.8, mat: TISSU }); });
  var MANR = [640, 790].map(function (u, i) { return el("manch_r" + i, { f: "disque", sur: "mur", en: [u, 1100, 2.7], d: 58, ep: 1.6, mat: "caoutchouc|#4E86B4" }); });
  zone("man_r2", "mur", 715, 1100, 3.6, 330, 190, { mat: R1 });

  // ------------------------------------------------------------ les deux couches, et les manques que la lampe révèle
  zone("c1m", "mur", UM, VM, 4.4, LM, HM, { mat: R1 }); zone("c1d", "mur_d", -500, VM, 4.4, 1000, HM, { mat: R1 });
  zone("c1r", "mur", -600, 50, 1.4, 1400, 98, { mat: R1 }); zone("c1s", "sol", -501, 600, 0.6, 1596, 800, { mat: R1 }); zone("c1t", "sol", 0, -200, 0.6, 2598, 796, { mat: R1 });
  zone("c2m", "mur", UM, VM, 5.2, LM, HM, { mat: R2 }); zone("c2d", "mur_d", -500, VM, 5.2, 1000, HM, { mat: R2 });
  zone("c2r", "mur", -600, 50, 2.2, 1400, 98, { mat: R2 }); zone("c2s", "sol", -501, 600, 1.4, 1596, 800, { mat: R2 }); zone("c2t", "sol", 0, -200, 1.4, 2598, 796, { mat: R2 });
  var MANQUES = [[520, 1290, 20], [566, 1262, 13], [470, 1230, 15], [540, 1200, 10]].map(function (q, i) { return zone("manque" + i, "mur", q[0], q[1], 6, q[2], q[2] * 0.8, { rond: true, mat: "laque|#A9C6D4" }); });
  zone("reprise", "mur", 520, 1245, 6.6, 190, 180, { mat: R2 });

  // ------------------------------------------------------------ le pot sur sa balance, la lampe, l'aspirateur
  el("balance", { f: "objet", b: "balance_cuisine", sur: "sol", en: [-420, -860, 0] });
  el("pot", { f: "objet", b: "pot_etancheite", k: 0, ech: 0.62, sur: "sol", en: [-420, -860, 46] });
  el("aspi", { f: "objet", b: "aspirateur_main", sur: "sol", en: [-820, 300, 0] });
  el("bobine", { f: "objet", b: "bande_etanche", ech: 0.8, sur: "sol", en: [-60, -160, 0] });
  el("manches", { f: "objet", b: "manchette", sur: "sol", en: [-80, -400, 0] });
  el("lampe", { f: "objet", b: "lampe", sur: "sol", en: [230, 700, 1.8], tourne: [0, 0, 60], cache: true });
  el("lueur", { f: "halo", sur: "mur", en: [430, 1060, 7.4], d: 1300, couleur: "#FFF1CC", cache: true });

  // ------------------------------------------------------------ les carreaux : colle peignée, six carreaux un à un, le reste, le mortier, le silicone dans les angles
  zone("colle", "mur", 548.5, B + 334, 6.6, 900, 664, { mat: "enduit|#C9C6BD", plein: true });
  el("car1", { f: "grille", sur: "mur", en: [548.5, B + 334, 7.4], l: 297, h: 328, nu: 3, nv: 2, joint: 3, ep: 8, r: 1, mat: BLANC });
  el("car1b", { f: "grille", sur: "mur", en: [1148.5, B + 334, 7.4], l: 297, h: 328, nu: 1, nv: 2, joint: 3, ep: 8, r: 1, mat: BLANC });
  el("car2", { f: "grille", sur: "mur", en: [548.5, B + 4 + 331 * 4, 7.4], l: 297, h: 328, nu: 3, nv: 4, joint: 3, ep: 8, r: 1, mat: BLANC });
  el("car2b", { f: "grille", sur: "mur", en: [1148.5, B + 4 + 331 * 4, 7.4], l: 297, h: 328, nu: 1, nv: 4, joint: 3, ep: 8, r: 1, mat: BLANC });
  el("car3", { f: "grille", sur: "mur_d", en: [-489, B + 4 + 331 * 3, 7.4], l: 328, h: 328, nu: 3, nv: 6, joint: 3, ep: 8, r: 1, mat: BLANC });
  el("jm", { f: "boite", sur: "mur", en: [698.5, B + 4 + 331 * 3, 7.4], l: 1195, h: 1982, ep: 6.6, mat: "enduit|#A9A69E", cache: true });
  el("jd", { f: "boite", sur: "mur_d", en: [-489, B + 4 + 331 * 3, 7.4], l: 990, h: 1982, ep: 6.6, mat: "enduit|#A9A69E", cache: true });
  zone("voile", "mur", 698, B + 734, 15.6, 1180, 1100, { opacite: 0.5, mat: "enduit|#B9B6AD" });
  el("sil1", { f: "cordon", sur: "mur", en: [D - 9, 0, 0], pts: [[D - 9, HT - 10, 11], [D - 9, B + 6, 11]], d: 11, mat: SILI });
  el("sil2", { f: "cordon", sur: "mur", en: [0, B + 3, 0], pts: [[D - 12, B + 3, 11], [306, B + 3, 11]], d: 10, mat: SILI });
  el("sil3", { f: "cordon", sur: "mur_d", en: [0, B + 3, 0], pts: [[-988, B + 3, 11], [-204, B + 3, 11]], d: 10, mat: SILI });
  el("perce", { f: "trou", sur: "mur", en: [970, 1660, 15.6], d: 9 });
  el("garni", { f: "pate", sur: "mur", en: [970, 1660, 15.4], d: 16, ep: 4, mat: SILI });
  el("chev", { f: "cheville", sur: "mur", en: [970, 1660, 15.6], d: 8, long: 38 });

  var TOUT = { sur: "mur", vers: [560, 1120, 0], large: 2700, az: -22, el: 8 };
  function peser(dit) { return [g("cadre", { sur: "sol", vers: ["pot", 0, 0, 60], large: 620, az: -20, el: 24 }), g("changer", { quoi: "pot", pos: [0, 0, 130], duree: 0.8 }), g("changer", { quoi: "pot", pos: [0, 0, 0], duree: 0.9, dit: dit }), g("attendre", { duree: 1.6 })]; }
  Film.definir("etancheite-carrelage", {
    titre: "Faire l'étanchéité sous carrelage",
    lieu: { sorte: "piece", sur: "mur", mur: "mur|#B7C6B0", sol: "beton|#A9A59C", larg: 2600, prof: 2600, sans_plinthe: true },
    elements: E,
    etapes: [
      { titre: "Décider où étancher", gestes: [
        g("cadre", TOUT), g("attendre", { duree: 2.4 }),
        g("controler", { avec: "metre", en: [240, 1060], long: 1980, angle: 90, duree: 3 }),
        g("tracer", { quoi: "tr_m", vit: 420, dit: "Trace la hauteur dans la douche, au-dessus de la pomme si tu peux." }),
        g("tracer", { quoi: "tr_d", vit: 420, dit: "Ajoute 20 cm de chaque côté du receveur." }),
        g("cadre", { sur: "mur", vers: [-420, 200, 0], large: 1700, az: -14, el: 16 }),
        g("tracer", { quoi: "tr_s", vit: 420, dit: "Trace la remontée de 10 cm tout autour du sol." }),
        g("cadre", { sur: "mur", vers: [715, 1100, 0], large: 640, az: -20, el: 6 }),
        g("tracer", { quoi: "rond0", duree: 2, dit: "Entoure chaque tuyau et chaque angle : il leur faudra une pièce." }), g("tracer", { quoi: "rond1", duree: 2 }),
        g("attendre", { duree: 1 })
      ] },
      { titre: "Préparer le support", gestes: [
        g("cadre", { sur: "mur", vers: [680, 1140, 0], large: 1700, az: -20, el: 6 }),
        g("retirer", { quoi: GOUTTES, avec: "grattoir", vers: [0, -160, 60], duree: 0.9, dit: "Gratte les gouttes de colle, de plâtre et d'enduit." }),
        g("etaler", { avec: "couteau", quoi: "enduit_j", couche: 1, sens: "v", larg: 120, vit: 420, dit: "Rebouche les trous et les joints, sans surépaisseur." }),
        g("etaler", { avec: "couteau", quoi: "bouche0", couche: 1 }), g("etaler", { avec: "couteau", quoi: "bouche1", couche: 1 }), g("etaler", { avec: "couteau", quoi: "bouche2", couche: 1 }), g("etaler", { avec: "couteau", quoi: "bouche3", couche: 1 }),
        g("attendre", { duree: 0.4 }),
        g("cadre", { sur: "sol", vers: [-560, 320, 120], large: 1500, az: -18, el: 24 }), g("changer", { quoi: "poussiere", alpha: 0, duree: 4, dit: "Aspire murs et sol." }), g("retirer", { quoi: "aspi", vers: [-300, -200, 160], duree: 0.9 }),
        g("cadre", TOUT),
        g("peindre", { avec: "rouleau", quoi: "prim_m", couche: 1, sens: "v", passes: 3, vit: 760, dit: "Passe le primaire sur les supports qui boivent, selon la notice." }), g("montrer", { quoi: "prim_d" }),
        g("cadre", { sur: "sol", vers: [900, 760, 60], large: 1250, az: -24, el: 34 }),
        g("changer", { quoi: "masque", part: 1, duree: 3.4, dit: "Masque le bord du receveur." }), g("attendre", { duree: 1 })
      ] },
      { titre: "Poser bandes et manchettes", gestes: [
        g("cadre", { sur: "sol", vers: [-190, -240, 60], large: 900, az: -18, el: 28 }), g("attendre", { duree: 2 }),
        g("cadre", { sur: "mur", vers: [1160, 1180, 0], large: 1700, az: -24, el: 4 }),
        g("peindre", { avec: "pinceau", quoi: "a1m", couche: 1, sens: "v", larg: 132, vit: 520, dit: "Étale au pinceau une bande de résine de 12 à 15 cm dans l'angle." }), g("montrer", { quoi: "a1d" }),
        g("poser", { quoi: B1, ensemble: true, de: [0, 60, 160], duree: 1.6, dit: "Pose la bande, plie-la au fond et serre à la spatule." }),
        g("suivre", { avec: "couteau_angle", sur: "mur", pts: [[D - 34, 1980, 3], [D - 34, 1080, 3]], duree: 3 }),
        g("poser", { quoi: B2, ensemble: true, de: [0, -60, 160], duree: 1.4, dit: "Fais se chevaucher deux bandes sur 5 cm." }),
        g("suivre", { avec: "couteau_angle", sur: "mur", pts: [[D - 34, 1060, 3.8], [D - 34, 110, 3.8]], duree: 3 }),
        g("peindre", { avec: "pinceau", quoi: "a2m", couche: 1, sens: "v", larg: 132, vit: 640, dit: "Recouvre-la tout de suite." }), g("montrer", { quoi: "a2d" }),
        g("cadre", { sur: "mur", vers: [760, 180, 0], large: 1350, az: -24, el: 16 }),
        g("peindre", { avec: "pinceau", quoi: "p1m", couche: 1, sens: "u", larg: 118, vit: 520, dit: "Raccorde le bord du receveur avec la bande prévue." }), g("montrer", { quoi: "p1d" }),
        g("poser", { quoi: B3, ensemble: true, de: [0, 60, 160], duree: 1.4 }),
        g("peindre", { avec: "pinceau", quoi: "p2m", couche: 1, sens: "u", larg: 118, vit: 640 }), g("montrer", { quoi: "p2d" }), g("retirer", { quoi: ["bobine", "manches"], ensemble: true, vers: [-200, -300, 160], duree: 0.6 }),
        g("cadre", { sur: "mur", vers: [715, 1100, 0], large: 520, az: -26, el: 8 }),
        g("peindre", { avec: "pinceau", quoi: "man_r", couche: 1, sens: "u", larg: 60, vit: 300 }),
        g("attendre", { duree: 0.2 }),
        g("poser", { quoi: [MAN[0], MANR[0]], ensemble: true, de: [0, 0, 210], duree: 1.8, dit: "Enfile une manchette sur chaque sortie d'eau et noie-la de la même façon." }), g("poser", { quoi: [MAN[1], MANR[1]], ensemble: true, de: [0, 0, 210], duree: 1.8 }),
        g("peindre", { avec: "pinceau", quoi: "man_r2", couche: 1, sens: "u", larg: 60, vit: 340 }), g("attendre", { duree: 1 })
      ] },
      { titre: "Passer la première couche", gestes: peser("Mélange le produit et pèse le pot.").concat([
        g("cadre", TOUT),
        g("peindre", { avec: "rouleau", quoi: "c1m", couche: 1, sens: "v", passes: 4, vit: 620, dit: "Charge bien le rouleau et tire de haut en bas." }),
        g("peindre", { avec: "rouleau", quoi: "c1d", couche: 1, sens: "v", passes: 2, vit: 620, dit: "Va jusqu'au trait, et par-dessus les bandes." }),
        g("cadre", { sur: "sol", vers: [-300, 420, 60], large: 2000, az: -18, el: 30 }),
        g("montrer", { quoi: "c1r" }), g("peindre", { avec: "rouleau", quoi: "c1s", couche: 1, sens: "u", passes: 2, vit: 620 }), g("montrer", { quoi: "c1t" }), g("attendre", { duree: 1 })
      ], peser("Pèse encore et compare avec le calcul."), [g("cadre", TOUT), g("attendre", { duree: 3, dit: "Laisse sécher jusqu'à ce que rien ne colle au doigt." })]) },
      { titre: "Croiser la deuxième", gestes: [
        g("cadre", TOUT),
        g("peindre", { avec: "rouleau", quoi: "c2m", couche: 1, sens: "u", passes: 4, vit: 620, descend: true, dit: "Passe la deuxième perpendiculairement." }),
        g("peindre", { avec: "rouleau", quoi: "c2d", couche: 1, sens: "u", passes: 2, vit: 620, descend: true }), g("montrer", { quoi: ["c2r", "c2s", "c2t"] }),
        g("montrer", { quoi: MANQUES }),
        g("cadre", { sur: "mur", vers: [500, 900, 0], large: 1300, az: -20, el: 6 }),
        g("poser", { quoi: "lampe", duree: 1 }), g("montrer", { quoi: "lueur" }), g("attendre", { duree: 2, dit: "Cherche les manques à la lampe et reprends-les." }),
        g("peindre", { avec: "pinceau", quoi: "reprise", couche: 1, sens: "u", larg: 60, vit: 260 }), g("attendre", { duree: 0.4 })
      ].concat(peser("Pèse une dernière fois."), [g("cadre", TOUT), g("changer", { quoi: ["lueur"], alpha: 0, duree: 0.5 }), g("retirer", { quoi: "lampe", duree: 0.6 }), g("attendre", { duree: 3, dit: "Attends 12 heures au moins avant de coller." })]) },
      { titre: "Carreler sans percer", gestes: [
        g("cadre", { sur: "mur", vers: [720, 520, 0], large: 1500, az: -20, el: 10 }), g("retirer", { quoi: "masque", vers: [0, -200, 160], duree: 1 }),
        g("etaler", { avec: "spatule_crantee", quoi: "colle", couche: 1, sens: "u", vit: 420, dit: "Colle les carreaux sans gratter la membrane avec la spatule." }),
        g("poser", { quoi: "car1", chacun: 0.9, de: [0, 0, 160] }), g("poser", { quoi: "car1b", chacun: 0.5, de: [0, 0, 160] }),
        g("cadre", TOUT), g("poser", { quoi: ["car2", "car2b", "car3"], chacun: 0.22, de: [0, 0, 160] }),
        g("cadre", { sur: "mur", vers: [760, 800, 0], large: 1500, az: -20, el: 6 }),
        g("etaler", { avec: "raclette", quoi: "voile", couche: 1, sens: "u", passes: 3, vit: 520, dit: "Fais les joints 24 heures après." }), g("montrer", { quoi: ["jm", "jd"] }),
        g("essuyer", { avec: "eponge", quoi: "voile", retire: true, sens: "u", passes: 3, vit: 520 }), g("attendre", { duree: 0.2 }),
        g("cadre", { sur: "mur", vers: [1170, 420, 0], large: 900, az: -26, el: 10 }), g("attendre", { duree: 2, dit: "Laisse vides les angles et le tour du receveur." }),
        g("cordon", { quoi: "sil1", vit: 260, dit: "Remplis-les de silicone sanitaire." }), g("cordon", { quoi: "sil2", vit: 200 }), g("cordon", { quoi: "sil3", vit: 200 }),
        g("cadre", { sur: "mur", vers: [970, 1650, 0], large: 420, az: -24, el: 4 }),
        g("percer", { quoi: "perce", avec: "perceuse", prof: 40 }),
        g("tenir", { avec: "pistolet", en: [970, 1660, 16], duree: 2, dit: "Garnis de silicone tout trou percé ensuite." }), g("montrer", { quoi: "garni" }), g("enfoncer", { quoi: "chev", coups: 3 }),
        g("cadre", TOUT), g("attendre", { duree: 2.6 })
      ] }
    ]
  });
})();
