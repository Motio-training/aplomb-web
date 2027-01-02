// Film du tutoriel « Plus d'eau chaude : trouver la cause » : les deux robinets, le tableau et son contacteur, le ballon qu'on voit chauffer, son groupe de sécurité. Le scénario est fabriqué par un petit programme. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, UB = -560, ZB = 1040, WB = 300, UF = UB - 90, WF = 340;   // le ballon : son axe, son dessous, son axe devant le mur ; l'arrivée d'eau froide
  var CUIVRE = "cuivre|#B9693A", PVC = "plastique|#EFEEEA", INOX = "inox|#C9CCCE", CER = "ceramique|#FAFAF7";
  function el(n, e) { E[n] = e; return n; }
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function b(n, sur, u, v, w, l, h, ep, mat, plus) { return el(n, Object.assign({ f: "boite", sur: sur, en: [u, v, w], l: l, h: h, ep: ep, mat: mat }, plus || {})); }

  // ------------------------------------------------------------ le ballon : l'enveloppe, le capot du bas, l'étiquette, les pattes ; dedans, l'eau et la résistance
  var VB = 1000 - WB;
  el("cuve", { f: "tour", sur: "sol", en: [UB, VB, ZB], profil: [[258, 66], [265, 74], [265, 1160], [262, 1186], [244, 1214], [206, 1232], [120, 1244], [0.1, 1248]], mat: "laque|#F3F3EF" });
  el("capot", { f: "tour", sur: "sol", en: [UB, VB, ZB], profil: [[0.1, 0], [150, 1], [206, 10], [240, 28], [258, 54], [261, 66], [255, 70], [0.1, 70]], mat: "plastique|#C9CBC8" });
  el("voyant", { f: "disque", sur: "mur", en: [UB + 90, ZB + 38, 553], d: 13, ep: 3, mat: "lampe|#E8622C", cache: true });
  b("etiq", "mur", UB, ZB + 640, 564, 104, 150, 1.4, "papier|#FBFAF6", { r: 3 });
  [["#4FA64A", 40], ["#A9CB4B", 52], ["#F0D43C", 64], ["#EE9A3A", 76], ["#D94A35", 88]].forEach(function (q, i) { b("en" + i, "mur", UB - 46 + q[1] / 2, ZB + 690 - i * 15, 565.6, q[1], 10, 0.6, "laque|" + q[0]); });
  [0, 1, 2].forEach(function (i) { b("li" + i, "mur", UB - 10 - i * 8, ZB + 606 - i * 12, 565.6, 72 - i * 16, 3.4, 0.4, "mat|#8C8F90"); });
  [ZB + 250, ZB + 960].forEach(function (v, i) { b("patte" + i, "mur", UB, v, 0, 460, 54, 44, "laque|#DAD9D4", { r: 3 }); });
  var DEDANS = [el("eau_f", { f: "tour", sur: "sol", en: [UB, VB, ZB + 74], profil: [[0.1, 0], [236, 1], [246, 12], [246, 1080], [230, 1120], [120, 1140], [0.1, 1142]], mat: "laque|#5E9DC4", cache: true })];
  el("eau_c", { f: "tour", sur: "sol", en: [UB, VB, ZB + 74.5], profil: [[0.1, 0], [237, 1], [247, 12], [247, 1081], [231, 1121], [121, 1141], [0.1, 1143]], mat: "laque|#DE7B45", cache: true });
  DEDANS.push(el("resi", { f: "tube", sur: "mur", pts: [[UB - 40, ZB + 70, WB], [UB - 40, ZB + 420, WB], [UB, ZB + 446, WB], [UB + 40, ZB + 420, WB], [UB + 40, ZB + 70, WB]], d: 19, mat: "inox|#A8ACAF", cache: true }));
  el("resi_c", { f: "tube", sur: "mur", pts: [[UB - 40, ZB + 70, WB], [UB - 40, ZB + 420, WB], [UB, ZB + 446, WB], [UB + 40, ZB + 420, WB], [UB + 40, ZB + 70, WB]], d: 20.5, mat: "lampe|#FF6A2C", cache: true });

  // ------------------------------------------------------------ dessous : l'eau chaude part, le groupe de sécurité sur l'eau froide, l'entonnoir et son tuyau
  function tube(n, pts, d, mat) { return el(n, { f: "tube", sur: "mur", pts: pts, d: d, mat: mat }); }
  tube("chaud", [[UB + 90, ZB + 30, WF], [UB + 90, ZB - 62, WF], [UB + 90, ZB - 62, 26], [UB + 210, ZB - 62, 26], [UB + 210, 80, 26]], 16, CUIVRE); tube("diel_c", [[UB + 90, ZB + 10, WF], [UB + 90, ZB - 26, WF]], 27, "laiton|#C9A25E"); tube("bague_c", [[UB + 90, ZB - 30, WF], [UB + 90, ZB - 38, WF]], 23, "plastique|#C93B2E");
  tube("froid", [[UF, ZB + 30, WF], [UF, ZB - 60, WF]], 18, "laiton|#C9A25E"); tube("bague_f", [[UF, ZB - 30, WF], [UF, ZB - 38, WF]], 26, "plastique|#2F6FBF");
  var ZG = ZB - 156;   // le pied du groupe ; son axe vertical est à 16 à gauche et 10 devant l'origine du modèle
  el("groupe", { f: "objet", b: "groupe_securite", garde: "^(laiton|inox|caoutchouc|plastique.?001)", centre: false, tourne: [-90, 0, 32], sur: "mur", en: [UF + 16, ZG, WF - 10] });
  el("manette", { f: "objet", b: "groupe_securite", garde: "^plastique(_[0-9]+)?$", centre: false, tourne: [-90, 0, 32], sur: "mur", en: [UF + 16, ZG, WF - 10], pivot: [-16, 54.7, 40] });
  tube("arrivee", [[UF + 58, ZG + 60, WF - 11], [UF + 104, ZG + 60, WF - 18], [UF + 104, ZG + 60, 26], [UF + 104, 80, 26]], 16, CUIVRE);
  var ZE = ZG - 204;
  el("entonnoir", { f: "objet", b: "entonnoir_siphon", sur: "sol", en: [UF, 1000 - WF, ZE] });
  tube("vidange", [[UF, ZE + 24, WF], [UF, ZE - 180, WF], [UF, ZE - 180, 30], [UF, 90, 30]], 32, PVC);
  el("jet_g", { f: "jet", sur: "mur", en: [UF, ZG, 0], pts: [[UF, ZG + 4, WF], [UF, ZG - 20, WF], [UF, ZE + 110, WF]], d: 13 });
  el("goutte", { f: "jet", sur: "mur", en: [UF, ZG, 0], pts: [[UF, ZG + 2, WF], [UF, ZG - 20, WF], [UF, ZE + 110, WF]], d: 4 });
  el("flaque", { f: "zone", sur: "sol", en: [UB, 640, 0.6], l: 620, h: 420, rond: true, opacite: 0.4, mat: "verre|#A9C4CE", fait: true, cache: true });
  el("lampe", { f: "objet", b: "lampe", sur: "sol", en: [UB + 330, 520, 0], tourne: [0, 0, 150], ech: 0.9 });
  el("seau", { f: "objet", b: "seau", sur: "sol", en: [UB - 400, 700, 0] });

  // ------------------------------------------------------------ le tableau : la rangée, le disjoncteur du chauffe-eau, le contacteur et sa manette bleue ; à côté, le compteur
  var UT = -1500, VT = 1480, D0 = UT - 90;
  b("coffret", "mur", UT, VT, 0, 420, 290, 30, "plastique|#F3F2EE", { r: 10 });
  [0, 18, 36, 72, 90].forEach(function (u, i) { el("d" + i, { f: "objet", b: "disjoncteur_modulaire", debout: true, sur: "mur", en: [D0 + u, VT, 30] }); });
  el("disj_bas", { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], sur: "mur", en: [D0 + 36, VT, 30] });
  el("disj_bas2", { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], sur: "mur", en: [D0 + 36, VT, 30], cache: true });
  el("disj", { f: "objet", b: "disjoncteur_modulaire", debout: true, sur: "mur", en: [D0 + 54, VT, 30], cache: true });
  el("contact", { f: "objet", b: "telerupteur", garde: "^(acier|plastique(.?00[1245])?)(_[0-9]+)?$", debout: true, centre: false, sur: "mur", en: [D0 + 148, VT - 42.5, 70] });
  el("bascule", { f: "objet", b: "telerupteur", garde: "^plastique.?003(_[0-9]+)?$", debout: true, centre: false, sur: "mur", en: [D0 + 148, VT - 42.5, 70] });
  b("compteur", "mur", UT + 420, VT, 0, 150, 220, 62, "plastique|#EDEEE9", { r: 14 }); b("face", "mur", UT + 420, VT + 6, 62, 128, 168, 5, "plastique|#C5D13F", { r: 10 });
  b("ecran", "mur", UT + 420, VT + 46, 67, 88, 40, 1.4, "verre|#B9C7A8", { r: 2 });
  [-22, 22].forEach(function (u, i) { el("bp" + i, { f: "disque", sur: "mur", en: [UT + 420 + u, VT - 18, 67], d: 17, ep: 3, mat: "plastique|#F4F4F0" }); });
  var PUIS = [0, 1, 2, 3, 4, 5].map(function (i) { return b("pu" + i, "mur", UT + 420 - 33 + i * 13, VT + 34 + (4 + i * 4) / 2, 68.6, 9, 4 + i * 4, 0.5, "mat|#2B3329", i > 0 ? { cache: true } : null); });
  el("eclair", { f: "halo", sur: "mur", en: [UT + 420, VT - 52, 69], d: 34, couleur: "#FF5A3C", cache: true });

  // ------------------------------------------------------------ la cuisine : caissons, évier, robinet ; le verre et le thermomètre ; plus loin, le lavabo de la salle de bains
  var UE = 760, VE = 690, ZP = 900;
  b("caisson", "sol", 600, 715, 0, 1100, 560, 862, "laque|#DDE0DB"); b("plateau", "sol", 600, 695, 862, 1116, 610, 38, "chene", { r: 3 });
  [326, 874].forEach(function (u, i) { b("porte" + i, "sol", u, 426, 90, 540, 20, 760, "laque|#E8EAE5", { r: 2 }); el("bouton" + i, { f: "tube", sur: "sol", pts: [[u - 60, 404, 800], [u + 60, 404, 800]], d: 10, mat: INOX }); });
  el("credence", { f: "grille", sur: "mur", en: [600, 1056, 0], l: 157, h: 150, nu: 7, nv: 2, ep: 7, joint: 3, mat: "ceramique|#EEF1EE", fait: true });
  b("ev_fond", "sol", UE, VE, ZP, 440, 420, 14, CER, { r: 4 }); b("ev_g", "sol", UE - 204, VE, ZP, 32, 420, 150, CER, { r: 8 }); b("ev_d", "sol", UE + 204, VE, ZP, 32, 420, 150, CER, { r: 8 }); b("ev_av", "sol", UE, VE - 196, ZP, 440, 28, 150, CER, { r: 8 }); b("ev_ar", "sol", UE, VE + 160, ZP, 440, 100, 150, CER, { r: 8 });
  el("bonde", { f: "tour", sur: "sol", en: [UE, VE - 20, ZP + 14], profil: [[0.1, 1], [16, 1], [22, 3], [30, 2], [31, 0]], mat: INOX });
  el("mit_c", { f: "objet", b: "mitigeur", k: 5, sur: "sol", en: [UE, VE + 112, ZP + 150], tourne: [0, 0, -45], metal: 0.6 });
  el("jet_c", { f: "jet", sur: "sol", en: [UE, VE, 0], pts: [[UE, VE + 34, ZP + 232], [UE, VE + 34, ZP + 160], [UE, VE + 32, ZP + 60], [UE, VE + 30, ZP + 16]], d: 13 });
  var VX = 330;
  el("verre", { f: "tour", sur: "sol", en: [VX, 640, ZP], profil: [[0.1, 0], [29, 0], [31, 2], [37, 118], [35, 118], [29.4, 7], [0.1, 6]], mat: "verre|#DCE9EE" });
  el("verre_eau", { f: "tour", sur: "sol", en: [VX, 640, ZP + 7], profil: [[0.1, 0], [28.6, 0], [33.6, 88], [0.1, 88]], mat: "verre|#A8D2E2", cache: true });
  el("thermo", { f: "objet", b: "thermometre_cuisine", sur: "sol", en: [VX + 14, 640, ZP + 10], tourne: [0, -78, 0], cache: true });
  el("carnet", { f: "objet", b: "crayon_papier", ech: 0.62, sur: "sol", en: [150, 600, ZP], tourne: [0, 0, 12], cache: true });
  var UL = 2060;
  el("meuble", { f: "objet", b: "meuble_vasque", sur: "sol", tourne: [0, 0, 12.3], en: [UL + 10, 756, 316] }); el("mit_l", { f: "objet", b: "mitigeur", k: 5, sur: "sol", tourne: [0, 0, -45], en: [UL, 888, 877], metal: 0.6 });
  el("jet_l", { f: "jet", sur: "sol", en: [UL, 810, 0], pts: [[UL, 810, 954], [UL, 810, 900], [UL, 808, 800]], d: 13 });
  b("miroir", "mur", UL, 1560, 0, 700, 620, 8, "verre|#C9D6DB", { r: 4 });

  function tab(large) { return g("cadre", { sur: "mur", vers: [UT + 10, VT, 60], large: large || 520, az: -16, el: 5 }); }
  var SOUS = { sur: "mur", vers: [UF + 10, ZG - 40, WF], large: 460, az: -22, el: 10 }, BALLON = { sur: "mur", vers: [UB, ZB + 420, WB], large: 2000, az: -18, el: 4 };

  Film.definir("plus-eau-chaude", {
    titre: "Plus d'eau chaude : trouver la cause",
    lieu: { sorte: "piece", sur: "mur", mur: "mur|#DCD9CC", sol: "carrelage|#CFC9BC", larg: 5200 },
    elements: E,
    etapes: [
      { titre: "Vérifier d'où vient le froid", gestes: [
        g("cadre", { sur: "mur", vers: [350, 1150, 0], large: 3600, az: -16, el: 6 }), g("attendre", { duree: 2 }),
        g("cadre", { sur: "sol", vers: [UE - 60, VE, ZP + 110], large: 760, az: -20, el: 24 }), g("couler", { quoi: "jet_c", duree: 3.4, dit: "Ouvre l'eau chaude à l'évier puis dans la salle de bains, une minute." }),
        g("cadre", { sur: "sol", vers: [UL, 760, 900], large: 900, az: -20, el: 22 }), g("couler", { quoi: "jet_l", duree: 3 }),
        g("cadre", { sur: "sol", vers: [VX + 30, 640, ZP + 110], large: 420, az: -20, el: 14 }), g("montrer", { quoi: "verre_eau" }), g("poser", { quoi: "thermo", de: [40, 0, 200], duree: 1.4, dit: "Mesure la température dans un verre." }), g("attendre", { duree: 1.8 }),
        g("cadre", { sur: "sol", vers: [UB, 640, 200], large: 1500, az: -18, el: 18 }), g("attendre", { duree: 2.8, dit: "Regarde sous le ballon s'il y a une flaque." })
      ] },
      { titre: "Regarder le tableau", gestes: [
        tab(), g("attendre", { duree: 2.4, dit: "Repère le disjoncteur du chauffe-eau et le contacteur jour/nuit." }),
        tab(300), g("montrer", { quoi: "disj" }), g("changer", { quoi: "disj_bas", alpha: 0, duree: 0.01 }), g("attendre", { duree: 2.6, dit: "Si le disjoncteur est baissé, relève-le une seule fois." }),
        g("changer", { quoi: "bascule", pos: [0, 0, 0], duree: 1, dit: "Vérifie que le contacteur est sur « auto », pas sur « 0 »." }), g("attendre", { duree: 2 }),
        g("attendre", { duree: 2.4, dit: "N'ouvre pas le tableau et ne retire aucun capot." })
      ] },
      { titre: "Essayer la marche forcée", gestes: [
        tab(300), g("changer", { quoi: "bascule", pos: [0, 9, 0], duree: 1, dit: "Mets le contacteur sur « 1 »." }), g("attendre", { duree: 1 }),
        g("cadre", { sur: "mur", vers: [UT + 420, VT, 60], large: 420, az: -14, el: 5 }), g("attendre", { duree: 1.4, dit: "Regarde au compteur si la puissance monte de 2 000 à 3 000 watts." })
      ].concat(PUIS.slice(1).reduce(function (l, n) { return l.concat([g("montrer", { quoi: n }), g("attendre", { duree: 0.35 })]); }, []), [
        g("montrer", { quoi: "eclair" }), g("attendre", { duree: 1.6 }),
        g("cadre", BALLON), g("montrer", { quoi: DEDANS }), g("changer", { quoi: "eau_f", alpha: 0.5, duree: 0.01 }), g("changer", { quoi: "cuve", alpha: 0.16, duree: 1.2 }), g("montrer", { quoi: ["resi_c", "voyant"] }),
        g("changer", { quoi: "eau_c", alpha: 0.02, duree: 0.01 }), g("montrer", { quoi: "eau_c" }), g("changer", { quoi: "eau_c", alpha: 0.62, duree: 6, dit: "Attends six heures sans tirer d'eau chaude." }), g("attendre", { duree: 1.2 }),
        g("changer", { quoi: "cuve", alpha: 1, duree: 1 }),
        g("cadre", { sur: "sol", vers: [UE - 60, VE, ZP + 110], large: 760, az: -20, el: 24 }), g("couler", { quoi: "jet_c", duree: 3, dit: "Mesure l'eau au robinet, puis remets sur « auto »." }),
        tab(300), g("changer", { quoi: "bascule", pos: [0, 0, 0], duree: 1 }), g("attendre", { duree: 1.4 })
      ]) },
      { titre: "Contrôler le groupe de sécurité", gestes: [
        g("cadre", SOUS), g("attendre", { duree: 2.6, dit: "Vérifie que l'entonnoir est en place et que l'eau s'évacue." }),
        g("changer", { quoi: "manette", penche: [0, 0, 90], duree: 1.2, dit: "Mets-toi de côté et ouvre la manette rouge d'un quart de tour." }),
        g("couler", { quoi: "jet_g", duree: 5, dit: "Laisse couler une dizaine de secondes, puis referme." }),
        g("changer", { quoi: "manette", penche: [0, 0, 0], duree: 1.2 }), g("couler", { quoi: "goutte", duree: 2, dit: "Attends cinq minutes et regarde si ça s'arrête de couler." }), g("attendre", { duree: 2 })
      ] },
      { titre: "Décider de la suite", gestes: [
        g("cadre", { sur: "mur", vers: [UB, ZB + 640, 560], large: 420, az: -14, el: 4 }), g("attendre", { duree: 2.8, dit: "Note la marque, le volume et l'année sur l'étiquette du ballon." }),
        g("cadre", { sur: "sol", vers: [170, 600, ZP], large: 520, az: -18, el: 40 }), g("poser", { quoi: "carnet", duree: 1 }), g("attendre", { duree: 2.4, dit: "Note le résultat des quatre vérifications." }),
        tab(300), g("attendre", { duree: 0.6, dit: "En attendant, coupe le disjoncteur si l'appareil fuit ou sent le chaud." }), g("montrer", { quoi: "disj_bas2" }), g("changer", { quoi: "disj", alpha: 0, duree: 0.01 }), g("attendre", { duree: 2.4 }),
        g("cadre", { sur: "mur", vers: [350, 1150, 0], large: 3600, az: -16, el: 6 }), g("attendre", { duree: 2.4 })
      ] }
    ]
  });
})();
