// Film du tutoriel « Changer la cartouche d'un mitigeur » : la manette, la bague, l'écrou puis la cartouche sortent un à un et s'alignent sur le torchon. Langage : docs/films-tutoriels.md.
(function () {
  var U = 33, V = 936, Z = 877, H = Z + 135, UT = 382;   // l'axe du robinet, le plan de la vasque, le haut du corps ouvert ; le torchon
  function o(b, en, plus) { return Object.assign({ f: "objet", b: b, sur: "sol", en: en }, plus || {}); }
  function axe(b, z, plus) { return o(b, [U, V, z], Object.assign({ centre: false }, plus || {})); }
  function vers(v, z0) { return [UT - U, v - V, Z + 4 - z0]; }   // de sa place sur le robinet à sa place sur le torchon
  var ZC = H - 44, A = [U, V, H + 5];   // la cartouche dans le corps, son écrou
  function cle(angle, duree, plus) { return Object.assign({ g: "tenir", avec: "cle_molette", sur: "sol", en: A, angle: angle, duree: duree }, plus || {}); }
  var VUE = { g: "cadre", vers: [120, 960, 170], large: 640, el: 30 }, TETE = { g: "cadre", vers: [U + 10, 1000, 67], large: 300, el: 26 };
  Film.definir("cartouche-mitigeur", {
    titre: "Changer la cartouche d'un mitigeur",
    lieu: { sorte: "piece", mur: "mur|#E6E9E6", sol: "carrelage|#C9C4BA" },
    elements: {
      // L'arrivée d'eau et son robinet, à gauche du meuble ; le lavabo et son mitigeur en morceaux.
      arrivee: { f: "tube", pts: [[-1500, 440, 24], [-365, 440, 24]], d: 16, mat: "laiton|#C98A4B" }, general: { f: "objet", b: "robinet_arret", en: [-1000, 440] },
      meuble: o("meuble_vasque", [43, 756, 316], { tourne: [0, 0, 12.3] }),
      corps: axe("mitigeur_corps", Z), ecrou: axe("mitigeur_ecrou", H), bague: axe("mitigeur_bague", H), manette: axe("mitigeur_manette", H + 10),
      ancienne: o("cartouche_mitigeur", [U, V, ZC], { k: 0 }), neuve: o("cartouche_mitigeur", [U, V, ZC], { k: 0, cache: true }), neuve_couchee: o("cartouche_mitigeur", [UT, 562, 883], { k: 1 }),
      mousseur: o("mousseur", [U, V - 101, 949], { k: 0, tourne: [61, 0, 0] }),
      bouchon: { f: "disque", sur: "sol", en: [47, 754, 790], d: 46, ep: 8, mat: "plastique|#2A2A2A" },
      vidange: { f: "jet", sur: "sol", en: [U, V - 105, 0], pts: [[U, V - 105, 952], [U, V - 106, 900], [U, V - 108, 822]], d: 9 }, jet: { f: "jet", sur: "sol", en: [U, V - 103, 0], pts: [[U, V - 103, 962], [U, V - 105, 900], [U, V - 107, 822]], d: 15 },
      vinaigre: o("vinaigre", [-312, 950, 880]), degrippant: o("bombe_degrippant", [-300, 856, 880]), chiffon: o("essuie_tout", [-290, 640, 880], { k: 1, ech: 0.5 }),
      cle: { f: "objet", b: "cle_torx", en: [U - 66, H + 22, 66] }, torchon: { f: "boite", sur: "sol", en: [UT, 710, 878], l: 122, h: 366, ep: 3, r: 2, mat: "tissu|#D8D2C2" }
    },
    etapes: [
      { titre: "Couper l'eau et vidanger", gestes: [
        { g: "cadre", vers: [-560, 700, 150], large: 1500 }, { g: "dit", dit: "Un mitigeur qui goutte au bec, même fermé, a presque toujours une cartouche usée.", duree: 4 },
        { g: "cadre", vers: [-1000, 440, 30], large: 460 }, { g: "tourner", quoi: "general", angle: 90, duree: 4, dit: "Ferme le robinet général, ou le robinet d'arrêt de l'appareil." },
        { g: "cadre", vers: [U, 960, 82], large: 520 }, { g: "couler", quoi: "vidange", duree: 4, dit: "Ouvre le robinet le plus bas, puis un robinet haut." }, { g: "attendre", duree: 3, dit: "Attends que plus rien ne coule." },
        { g: "cadre", vers: [43, 800, 246], large: 560, el: 50 }, { g: "poser", quoi: "bouchon", de: [0, -40, 160], duree: 2.2, dit: "Bouche la bonde : les petites pièces de la manette tombent toujours là." }
      ] },
      { titre: "Démonter la manette", gestes: [
        VUE, { g: "poser", quoi: "torchon", de: [0, -200, 80], duree: 1.8, dit: "Pose un torchon : tu y aligneras les pièces dans l'ordre où elles sortent." },
        { g: "cadre", vers: [20, H + 10, 67], large: 230, az: -50, el: 12 }, { g: "dit", dit: "La vis de la manette est cachée sous une pastille rouge et bleue.", duree: 4 },
        { g: "tenir", avec: "cutter", en: [5, H + 22, 67], angle: 200, incl: 12, duree: 3.4, dit: "Retire la pastille avec une lame fine protégée par un chiffon." },
        { g: "poser", quoi: "cle", de: [-90, 0, 0], duree: 2.2, dit: "Desserre la vis Allen." }, { g: "attendre", duree: 2.4 }, { g: "retirer", quoi: "cle", vers: [-140, 0, 0], duree: 1.8 },
        TETE, { g: "changer", quoi: "manette", pos: [0, 0, 80], duree: 1.8, dit: "Tire la manette, puis dévisse la bague décorative à la main." }, VUE, { g: "changer", quoi: "manette", pos: vers(858, H + 10), duree: 1.8 },
        TETE, { g: "tourner", quoi: "bague", angle: -200, duree: 1.4 }, { g: "changer", quoi: "bague", pos: [0, 0, 60], duree: 1.2 }, VUE, { g: "changer", quoi: "bague", pos: vers(728, H), duree: 1.6 },
        TETE, { g: "dit", dit: "L'écrou de la cartouche est maintenant visible.", duree: 3.5 }
      ] },
      { titre: "Sortir la cartouche", gestes: [
        { g: "cadre", vers: [U, 1000, 67], large: 380, el: 30 }, { g: "changer", quoi: "chiffon", pos: [U + 290, V - 640, 92], duree: 2.4, dit: "Entoure l'écrou d'un chiffon." },
        cle(-70, 1.6, { garde: true, dit: "Dévisse, en tenant le corps du robinet." }), cle(-15, 0.6, { garde: true }), cle(-70, 0.6, { garde: true }), cle(-15, 0.8), { g: "tourner", quoi: "ecrou", angle: -300, duree: 1.4 }, { g: "changer", quoi: "ecrou", pos: [0, 0, 70], duree: 1.2 },
        VUE, { g: "changer", quoi: "ecrou", pos: vers(676, H), duree: 1.6 }, { g: "changer", quoi: "chiffon", pos: [0, 0, 0], duree: 1.6 },
        { g: "cadre", vers: [-180, 980, 160], large: 640, el: 24 }, { g: "dit", dit: "S'il résiste : un peu de vinaigre chaud ou de dégrippant.", duree: 4 }, { g: "attendre", duree: 3.5, dit: "Et quelques minutes d'attente." },
        TETE, { g: "dit", dit: "Photographie l'orientation de la cartouche.", duree: 3.6 }, { g: "changer", quoi: "ancienne", pos: [0, 0, 80], duree: 2.6, dit: "Tire-la droit." }, VUE, { g: "changer", quoi: "ancienne", pos: vers(622, ZC), duree: 2.2, dit: "Pose-la sur le torchon." }
      ] },
      { titre: "Poser la neuve", gestes: [
        { g: "cadre", vers: [UT, 940, 390], large: 300, el: 38 }, { g: "poser", quoi: "neuve_couchee", de: [60, -160, 120], duree: 2.2, dit: "Compare la neuve à l'ancienne : diamètre, hauteur, ergots." },
        TETE, { g: "changer", quoi: "chiffon", pos: [U + 290, V - 640, 138], duree: 2.2, dit: "Nettoie le fond du corps : calcaire et débris." }, { g: "changer", quoi: "chiffon", pos: [U + 302, V - 645, 138], duree: 0.7 }, { g: "changer", quoi: "chiffon", pos: [U + 280, V - 635, 138], duree: 0.7 }, { g: "changer", quoi: "chiffon", pos: [U + 302, V - 645, 138], duree: 0.7 }, { g: "changer", quoi: "chiffon", pos: [0, 0, 0], duree: 1.8 },
        { g: "cadre", vers: [UT, 930, 430], large: 200, el: 24 }, { g: "dit", dit: "Vérifie que les joints sont en place sous la cartouche.", duree: 4 },
        VUE, { g: "retirer", quoi: "neuve_couchee", vers: [0, 0, 60], duree: 0.8 }, { g: "poser", quoi: "neuve", de: [120, -120, 130], duree: 1.6 }, TETE, { g: "tourner", quoi: "neuve", angle: 30, duree: 1.4, dit: "Engage les ergots dans leurs trous, cartouche bien droite." },
        { g: "changer", quoi: "ecrou", pos: [0, 0, 70], duree: 1.6 }, { g: "changer", quoi: "ecrou", pos: [0, 0, 0], duree: 1.2 }, { g: "tourner", quoi: "ecrou", angle: 300, duree: 1.4 },
        cle(-15, 1.6, { garde: true, dit: "Serre l'écrou fermement, sans excès." }), cle(-70, 0.6, { garde: true }), cle(-15, 0.6, { garde: true }), cle(-70, 0.8)
      ] },
      { titre: "Remettre l'eau", gestes: [
        { g: "cadre", vers: [120, 965, 130], large: 400, el: 26 }, { g: "changer", quoi: "mousseur", pos: [0, -14, -26], duree: 1.8, dit: "Dévisse le mousseur." }, { g: "changer", quoi: "mousseur", pos: [UT - U, 805 - V + 101, 883 - 949], penche: [29, 0, 0], duree: 1.8 },
        { g: "cadre", vers: [-1000, 440, 30], large: 460 }, { g: "tourner", quoi: "general", angle: -90, duree: 7, dit: "Manette fermée, ouvre doucement l'arrivée." },
        { g: "cadre", vers: [U, 950, 110], large: 480, el: 18 }, { g: "couler", quoi: "jet", duree: 4.5, dit: "Fais couler chaud, froid, plein débit." },
        { g: "cadre", vers: [120, 965, 130], large: 400, el: 26 }, { g: "changer", quoi: "mousseur", pos: [0, -14, -26], penche: [0, 0, 0], duree: 1.8, dit: "Puis revisse le mousseur." }, { g: "changer", quoi: "mousseur", pos: [0, 0, 0], duree: 1.6 },
        VUE, { g: "changer", quoi: "bague", pos: [0, 0, 60], duree: 1.6, dit: "Remonte la bague et la manette." }, { g: "changer", quoi: "bague", pos: [0, 0, 0], duree: 1 }, { g: "changer", quoi: "manette", pos: [0, 0, 80], duree: 1.6 }, { g: "changer", quoi: "manette", pos: [0, 0, 0], duree: 1 },
        TETE, { g: "attendre", duree: 4.5, dit: "Puis surveille 10 minutes : aucune goutte au bec ni au pied de la manette." }
      ] }
    ]
  });
})();
