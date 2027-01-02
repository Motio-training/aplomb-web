// Film du tutoriel « Décoller du papier peint ». Langage : docs/films-tutoriels.md. Sept lés de 514 mm : un film vinyle rayé
// (« f ») collé sur son papier (« p ») ; dessous, le plâtre et un voile de colle.
(function () {
  var L = 3600 / 7, U = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return Math.round((i + 0.5) * L - 1800); }), RAIES = ["#8FA98F", "#DDE3CF"], DOS = "#F2EDDF", PAP = "#EADFC8", EAU = "#DDD3BC";
  // Le tuyau souple : une courbe qui passe par ses points.
  function courbe(p) {
    var r = [], i, j; for (i = 0; i < p.length - 1; i++) for (j = 0; j < 6; j++) {
      var a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], t = j / 6;
      r.push([0, 1, 2].map(function (k) { return Math.round(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); }));
    }
    r.push(p[p.length - 1]); return r;
  }
  var E = {
    // Au mur
    colle1: { f: "zone", en: [-1280, 640, 0.2], l: 1000, h: 1000, mat: "laque|#BFA873", opacite: 0.34, fait: true, net: true },
    colle2: { f: "zone", en: [510, 640, 0.2], l: 2580, h: 1000, mat: "laque|#BFA873", opacite: 0.34, fait: true, net: true },
    colle3: { f: "zone", en: [0, 1815, 0.2], l: 3580, h: 1350, mat: "laque|#BFA873", opacite: 0.34, fait: true, net: true },
    griffe: { f: "zone", en: [U[2], 1250, 1.8], l: L, h: 900, mat: "laque|#5E7A60", opacite: 0.16 },
    inter: { f: "objet", b: "interrupteur", k: 0, tourne: [-79, 0, 60], en: [1190, 1100, -3] },
    masque: { f: "ruban", en: [1190, 1100, 15], pts: [[1190, 1148, 15], [1190, 1052, 15]], l: 96, ep: 0.4, mat: "papier|#E9D8A0" },
    essai: { f: "zone", en: [U[1], 250, 2.4], l: 210, h: 297, mat: "mat|#8C7E5E", opacite: 0.45 },
    essai_nu: { f: "zone", en: [U[1], 250, 2.8], l: 200, h: 285, mat: "enduit|#D3C7B2", net: true },
    eau1: { f: "zone", en: [U[2], 1865, 1.6], l: 3 * L, h: 1250, mat: "mat|#8C7E5E", opacite: 0.42 },
    eau2: { f: "zone", en: [U[2], 656, 1.6], l: 3 * L, h: 1132, mat: "mat|#8C7E5E", opacite: 0.42 },
    // Au sol
    drap: { f: "boite", sur: "sol", en: [0, 420, 0], l: 3560, h: 1140, ep: 3, mat: "plastique|#C9D5DB" },
    drap_haut: { f: "boite", en: [0, 40, 12], l: 3560, h: 76, ep: 1, mat: "plastique|#C9D5DB", cache: true },
    ruban_bas: { f: "ruban", en: [0, 74, 13.4], pts: [[-1770, 74, 13.4], [1770, 74, 13.4]], l: 40, ep: 0.4, mat: "papier|#E9D8A0" },
    bache: { f: "objet", b: "bache", sur: "sol", ech: 0.5, en: [-300, 100, 0] },
    rouleau_ruban: { f: "objet", b: "ruban", sur: "sol", en: [1000, 560, 3] },
    pulve: { f: "objet", b: "pulverisateur", sur: "sol", en: [700, 640, 3], tourne: [0, 0, 180] },
    vaisselle: { f: "objet", b: "liquide_vaisselle", k: 0, sur: "sol", en: [960, 420, 3] },
    seau: { f: "objet", b: "seau", sur: "sol", en: [1240, 640, 3] },
    seau2: { f: "objet", b: "seau", sur: "sol", en: [1560, 480, 3] },
    sac: { f: "objet", b: "sac_dechets", sur: "sol", ech: 0.75, en: [1480, 160, 3] },
    baladeuse: { f: "objet", b: "lampe", sur: "sol", en: [-1560, 300, 3] },
    cuve: { f: "objet", b: "cuve_vapeur", sur: "sol", en: [330, 560, 3], cache: true },
    plateau: { f: "objet", b: "plateau_vapeur", en: [U[3], 1250, 2], tourne: [0, 0, 180], cache: true },
    tuyau: { f: "tube", en: [0, 0, 0], pts: courbe([[U[3] - 156, 1248, 48], [U[3] - 270, 1170, 80], [U[3] - 320, 900, 180], [U[3] - 240, 480, 330], [-60, 200, 420], [60, 118, 440], [148, 100, 440]]), d: 28, mat: "plastique|#1D1E20", cache: true },
    // Les accrocs du plâtre
    acc1: { f: "trou", en: [-900, 1500, 0.4], d: 16, eclat: 16 }, acc2: { f: "trou", en: [-620, 1180, 0.4], d: 12, eclat: 22 },
    bord: { f: "boite", en: [-770, 1365, 0], l: 90, h: 38, ep: 0.5, a: 12, mat: "papier|#CDB890" },
    enduit1: { f: "zone", en: [-900, 1500, 0.6], l: 170, h: 150, ep: 0.8, mat: "enduit|#E4E0D6", mat2: "enduit|#F6F4EF" },
    enduit2: { f: "zone", en: [-620, 1180, 0.6], l: 190, h: 160, ep: 0.8, mat: "enduit|#E4E0D6", mat2: "enduit|#F6F4EF" }
  };
  U.forEach(function (u, i) {
    E["p" + i] = { f: "pelure", en: [u, 1290, 0.6], l: L, h: 2400, sens: "bas", raies: [PAP], dos: "#D8CBAE", mouille: EAU };
    E["f" + i] = { f: "pelure", en: [u, i === 1 ? 1540 : 1290, 1.2], l: L, h: i === 1 ? 1900 : 2400, raies: RAIES, pas: L / 10, dos: DOS };
  });
  E.f1bas = { f: "pelure", en: [U[1], 340, 1.2], l: L, h: 500, raies: RAIES, pas: L / 10, dos: DOS, rabat: true };
  // Le lé du milieu se décolle à la spatule, en trois bandes
  delete E.p2; [-1, 0, 1].forEach(function (k, j) { E["p2" + "abc"[j]] = { f: "pelure", en: [U[2] + k * L / 3, 1290, 0.6], l: L / 3, h: 2400, sens: "bas", raies: [PAP], dos: "#D8CBAE", mouille: EAU }; });
  var PAPIERS = ["p0", "p1", "p2a", "p2b", "p2c", "p3", "p4", "p5", "p6"];
  Film.definir("decoller-papier-peint", {
    titre: "Décoller du papier peint",
    lieu: { sorte: "piece", mur: "enduit|#D3C7B2" },
    elements: E,
    etapes: [
      { titre: "Faire l'essai du coin", gestes: [
        { g: "cadre", vers: [-500, 1100, 0], large: 2900 },
        { g: "attendre", duree: 1 },
        { g: "cadre", vers: [U[1], 420, 0], large: 1150 },
        { g: "decoller", quoi: "f1bas", duree: 3.6, vers: [260, -200, 420], dit: "Soulève un coin en bas d'un lé, derrière une porte. Tire doucement, à plat vers le haut." },
        { g: "essuyer", quoi: "essai", depose: true, duree: 3, dit: "Mouille une surface grande comme une feuille, attends dix minutes et gratte." },
        { g: "attendre", duree: 1 },
        { g: "gratter", quoi: "essai_nu", avec: "couteau", depose: true, sens: "v", duree: 4, dit: "Regarde ce qu'il y a dessous : plâtre, enduit, carton, peinture." },
        { g: "attendre", duree: 1 }
      ] },
      { titre: "Protéger la pièce", gestes: [
        { g: "cadre", vers: [0, 500, 300], large: 2700 },
        { g: "retirer", quoi: "bache", vers: [0, 0, 260], duree: 0.8, dit: "Coupe le courant de la pièce au tableau et bloque la manette." },
        { g: "poser", quoi: "drap", de: [0, -600, 60], duree: 2.2 },
        { g: "poser", quoi: "drap_haut", de: [0, 0, 60], duree: 0.9 },
        { g: "changer", quoi: "ruban_bas", part: 1, duree: 3, dit: "Bâche le sol, ruban sur la plinthe." },
        { g: "cadre", vers: [1190, 1100, 0], large: 620 },
        { g: "changer", quoi: "masque", part: 1, duree: 2.4, dit: "Masque les caches au ruban, sans rien dévisser." },
        { g: "cadre", vers: [-700, 420, 300], large: 2000 },
        { g: "poser", quoi: "baladeuse", de: [0, -200, 200], duree: 1, dit: "Éclaire-toi avec une lampe sur batterie. Ouvre une fenêtre." },
        { g: "attendre", duree: 1.6 }
      ] },
      { titre: "Retirer le dessus", gestes: [
        { g: "cadre", vers: [-600, 1250, 0], large: 2700 },
        { g: "decoller", quoi: "f1", duree: 4, dit: "Décolle le bas de chaque lé et tire à plat contre le mur." },
        { g: "decoller", quoi: "f0", duree: 3 },
        { g: "cadre", vers: [U[2], 1250, 0], large: 1300 },
        { g: "balayer", quoi: "griffe", avec: "griffes", forme: "cercles", dit: "Si le film résiste, roule les griffes en cercles, sans appuyer." },
        { g: "attendre", duree: 0.3 },
        { g: "cadre", vers: [-300, 1250, 0], large: 2900 },
        { g: "retirer", quoi: "griffe", vers: [0, 0, 0.1], duree: 0.05 },
        { g: "decoller", quoi: "f2", duree: 4 },
        { g: "decoller", quoi: ["f3", "f4", "f5", "f6"], ensemble: true, duree: 4, dit: "Ramasse au fur et à mesure." },
        { g: "attendre", duree: 1 }
      ] },
      { titre: "Mouiller et attendre", gestes: [
        { g: "cadre", vers: [820, 260, 380], large: 1100 },
        { g: "attendre", duree: 1.4 },
        { g: "cadre", vers: [-450, 1850, 0], large: 1900 },
        { g: "balayer", quoi: "eau1", avec: "lance", sens: "u", descend: true, dit: "Pulvérise de haut en bas, sur trois ou quatre lés. Attends dix minutes, puis recommence." },
        { g: "cadre", vers: [-400, 1290, 0], large: 2700 },
        { g: "balayer", quoi: "eau2", avec: "lance", sens: "u", descend: true, passes: 2 },
        { g: "changer", quoi: PAPIERS, ton: 1, duree: 2.4 },
        { g: "retirer", quoi: ["eau1", "eau2"], ensemble: true, vers: [0, 0, 0.1], duree: 0.05 },
        { g: "attendre", duree: 3, dit: "Garde les lés suivants mouillés pendant que tu grattes." }
      ] },
      { titre: "Décoller à plat", gestes: [
        { g: "cadre", vers: [U[2], 1500, 0], large: 1900 },
        { g: "decoller", quoi: "p2a", avec: "couteau", duree: 7, dit: "Glisse la spatule sous le papier, lame à plat. Pousse en longues bandes, sans creuser." },
        { g: "decoller", quoi: ["p2b", "p2c"], avec: "couteau", duree: 6 },
        { g: "attendre", duree: 0.3 },
        { g: "cadre", vers: [100, 850, 200], large: 2100 },
        { g: "poser", quoi: "cuve", de: [0, -200, 200], duree: 1 },
        { g: "poser", quoi: ["plateau", "tuyau"], ensemble: true, de: [0, 0, 160], duree: 1.8, dit: "Avec la vapeur : 20 à 30 secondes par place, jamais plus, et jamais sur une plaque de plâtre." },
        { g: "attendre", duree: 3 },
        { g: "retirer", quoi: ["plateau", "tuyau", "cuve"], ensemble: true, vers: [0, 0, 260], duree: 1 },
        { g: "cadre", vers: [0, 1200, 0], large: 3300 },
        { g: "decoller", quoi: ["p3", "p1", "p4", "p0", "p5", "p6"], ensemble: true, duree: 5 },
        { g: "retirer", quoi: ["essai", "essai_nu"], ensemble: true, vers: [0, 0, 0.1], duree: 0.05 },
        { g: "poser", quoi: "sac", de: [0, -200, 200], duree: 1.2, dit: "Mets le papier au sac avant qu'il ne sèche au sol." },
        { g: "attendre", duree: 1 }
      ] },
      { titre: "Laver la colle", gestes: [
        { g: "cadre", vers: [-1150, 700, 0], large: 1500 },
        { g: "balayer", quoi: "colle1", avec: "eponge", retire: true, sens: "u", larg: 250, dit: "Lave par carrés d'un mètre, de bas en haut. Rince aussitôt à l'eau claire." },
        { g: "attendre", duree: 0.3 },
        { g: "essuyer", quoi: "enduit2", avec: "chiffon", passes: 2, larg: 90, dit: "Essuie avec un chiffon sec sur une plaque de plâtre." },
        { g: "attendre", duree: 0.3 },
        { g: "cadre", vers: [-100, 1200, 0], large: 3300 },
        { g: "balayer", quoi: "colle2", avec: "eponge", retire: true, sens: "u", larg: 250, passes: 1 },
        { g: "balayer", quoi: "colle3", avec: "eponge", retire: true, sens: "u", larg: 300, passes: 1 },
        { g: "attendre", duree: 3, dit: "Laisse sécher deux jours, fenêtre entrouverte." }
      ] },
      { titre: "Réparer les accrocs", gestes: [
        { g: "cadre", vers: [-765, 1350, 0], large: 760 },
        { g: "couper", sur: "mur", pts: [[-830, 1375, 2], [-715, 1400, 2]], duree: 2.4, dit: "Coupe net les bords qui se soulèvent." },
        { g: "retirer", quoi: "bord", vers: [40, -120, 120], duree: 0.9 },
        { g: "etaler", quoi: "enduit1", avec: "couteau", sens: "u", dit: "Rebouche les trous et les griffures." },
        { g: "etaler", quoi: "enduit2", avec: "couteau", sens: "u" },
        { g: "attendre", duree: 1 },
        { g: "changer", quoi: ["enduit1", "enduit2"], ton: 1, duree: 1.6 },
        { g: "poncer", quoi: "enduit1", forme: "cercles", tours: 1, dit: "Ponce une fois sec, masque sur le nez." },
        { g: "poncer", quoi: "enduit2", forme: "cercles", tours: 1 },
        { g: "attendre", duree: 0.3 },
        { g: "cadre", vers: [1190, 1100, 0], large: 620 },
        { g: "changer", quoi: "masque", pos: [90, -60, 200], alpha: 0, duree: 1.4, dit: "Retire le ruban des caches, puis remets le courant une fois le mur sec." },
        { g: "attendre", duree: 1.4 }
      ] }
    ]
  });
})();
