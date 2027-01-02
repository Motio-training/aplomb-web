// Film du tutoriel « Protéger du bois extérieur » : une terrasse grisée, lavée, dégrisée puis saturée lame par lame ; une table de jardin huilée. Le scénario est fabriqué par un petit programme. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, U0 = -350, L = 2300, PAS = 145, N = 8, V0 = 400, H = N * PAS - 5, W = 57, UT = 1500, VT = 130, ZT = 450;
  function el(n, e) { E[n] = e; return n; }
  var SUP = {
    // Le bout gauche des lames (u : du fond vers soi), le dessus de la table
    bout: { o: [U0 - L / 2, 0, 0], u: [0, -1, 0], v: [0, 0, 1], main: [0.9, 0.4], vue: [-48, 22] },
    table: { o: [UT, VT - 1000, ZT], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-22, 42] }
  };
  function lame(i) { return V0 + (i - (N - 1) / 2) * PAS; }   // 0 : devant ; N - 1 : au fond, contre la maison

  // ------------------------------------------------------------ la terrasse
  el("dessous", { f: "boite", sur: "sol", en: [U0, V0, 0], l: L - 60, h: H - 40, ep: 30, mat: "mat|#3A3128" });
  el("lames", { f: "grille", fait: true, sur: "sol", en: [U0, V0, 30], l: L, h: PAS - 5, joint: 5, nu: 1, nv: N, ep: 27, r: 3, mat: "chenefil|#BE9560" });
  for (var i = 1; i < N; i++) el("fente" + i, { f: "boite", sur: "sol", en: [U0, lame(i) - PAS / 2, W - 0.2], l: L, h: 5, ep: 4.4, r: 0, mat: "mat|#231D16", ombre: false });
  var film = { f: "zone", sur: "sol", l: L, h: H };
  function voile(n, w, o) { return el(n, Object.assign({}, film, { en: [U0, V0, W + w] }, o)); }
  voile("gris", 0.2, { fait: true, ep: 0.4, opacite: 0.9, mat: "chenefil|#8E8B84" });
  el("gris_f", { f: "boite", sur: "sol", en: [U0, V0 - H / 2 - 0.6, 30], l: L + 2, h: 1.2, ep: 27, r: 0, mat: "chenefil|#8E8B84" });
  el("gris_b", { f: "boite", sur: "sol", en: [U0 - L / 2 - 0.6, V0, 30], l: 1.2, h: H, ep: 27, r: 0, mat: "chenefil|#8E8B84" });
  voile("sale", 0.7, { fait: true, ep: 0.4, opacite: 0.42, mat: "mat|#4F4B3E" });
  voile("mousse", 1.2, { ep: 0.4, opacite: 0.34, mat: "mat|#E9E4D6" });                       // le dégriseur, blanchâtre pendant qu'il agit
  voile("mouille", 1.7, { ep: 0.4, opacite: 0.5, mat: "laque|#3E2A18" });
  // Le saturateur : le bout des lames, deux lames à la brosse, puis le reste ; ce que le bois n'a pas bu ; la seconde couche
  el("s_bout", { f: "zone", sur: "bout", en: [1000 - V0, 43.5], l: H, h: 26, ep: 0.6, opacite: 0.72, mat: "laque|#6B3A16" });
  [N - 1, N - 2].forEach(function (k, j) { el("s" + j, { f: "zone", sur: "sol", en: [U0, lame(k), W + 0.4], l: L, h: PAS - 5, ep: 0.6, opacite: 0.55, mat: "laque|#74421B" }); });
  el("s_reste", { f: "zone", sur: "sol", en: [U0, V0 - PAS, W + 0.4], l: L, h: (N - 2) * PAS - 5, ep: 0.6, opacite: 0.55, mat: "laque|#74421B" });
  el("s_front", { f: "boite", sur: "sol", en: [U0, V0 - H / 2 - 0.7, 30], l: L + 2, h: 1.4, ep: 27.4, r: 0, mat: "chenefil|#8E5A2C", cache: true });
  voile("exces", 1.4, { ep: 0.4, opacite: 0.3, mat: "ceramique|#8A5426" });
  voile("s2", 1.9, { ep: 0.4, opacite: 0.3, mat: "laque|#5E3010" });
  // Les feuilles et la terre à balayer
  el("feuilles", { f: "feuilles", sur: "sol", en: [U0 + 60, V0 + 20, W + 2], l: 1900, h: 900, ep: 16, nb: 90, taille: 62, graine: 7 });
  // Une goutte d'eau : bue par le bois sec, puis des perles sur le bois protégé
  el("goutte", { f: "pate", sur: "sol", en: [-420, lame(1) - 10, W + 0.2], d: 34, ep: 7, mat: "verre|#CFE4EC" });
  el("bue", { f: "zone", rond: true, sur: "sol", en: [-420, lame(1) - 10, W + 0.2], l: 44, h: 40, ep: 0.4, opacite: 0.4, mat: "mat|#5B3E20" });
  var PERLES = [[-470, 14, 22], [-436, -22, 15], [-410, 26, 19], [-372, -8, 24], [-340, 30, 13], [-318, -30, 18], [-286, 8, 21], [-505, -26, 12], [-252, -18, 14], [-228, 24, 17]].map(function (q, i) {
    return el("perle" + i, { f: "pate", sur: "sol", en: [q[0], lame(1) + q[1], W + 2.4], d: q[2] * 1.25, ep: q[2] * 0.42, mat: "ceramique|#95602F" });
  });
  // L'eau : pour laver, puis pour rincer
  el("seau", { f: "objet", b: "seau", sur: "sol", en: [-1720, -130, 0] });
  el("seau2", { f: "objet", b: "seau", sur: "sol", en: [-1330, 560, 540], cache: true });
  el("jet", { f: "jet", sur: "sol", en: [0, 0, 0], d: 115, pts: [[-1120, 560, 385], [-1040, 560, 352], [-965, 560, 230], [-925, 560, W + 6]] });

  // ------------------------------------------------------------ la table de jardin : cinq lames, une ceinture, quatre pieds, une tablette
  var TEK = "chenefil|#A9835A";
  function bois(n, u, v, w, l, h, ep, r) { return el(n, { f: "boite", sur: "sol", en: [UT + u, VT + v, w], l: l, h: h, ep: ep, r: r || 3, mat: TEK }); }
  [[-420, -215], [420, -215], [-420, 215], [420, 215]].forEach(function (p, i) { bois("pied" + i, p[0], p[1], 0, 58, 58, ZT - 26); });
  [-215, 215].forEach(function (v, i) { bois("ceint" + i, 0, v, ZT - 100, 782, 24, 72); bois("bas" + i, 0, v, 112, 782, 24, 50); });
  [-420, 420].forEach(function (u, i) { bois("cote" + i, u, 0, ZT - 100, 24, 372, 72); bois("bat" + i, u, 0, 112, 24, 372, 50); });
  for (i = 0; i < 4; i++) bois("tab" + i, 0, -144 + i * 96, 162, 860, 88, 20);
  for (i = 0; i < 5; i++) el("plateau" + i, { f: "boite", sur: "table", en: [0, (i - 2) * 112, -24], l: 1000, h: 104, ep: 24, r: 4, mat: TEK });
  for (i = 0; i < 4; i++) el("jour" + i, { f: "boite", sur: "table", en: [0, (i - 1.5) * 112, -20], l: 992, h: 8, ep: 22.6, r: 0, mat: "mat|#2A2118", ombre: false });
  function nappe(n, w, o) { return el(n, Object.assign({ f: "zone", sur: "table", en: [0, 0, w], l: 996, h: 548, ep: 0.4 }, o)); }
  nappe("terne", 0.2, { fait: true, opacite: 0.5, mat: "mat|#A79B88" });
  nappe("poudre", 0.7, { opacite: 0.6, mat: "mat|#DCC6A0" });
  nappe("huile1", 1.1, { opacite: 0.55, mat: "laque|#7A4519" });
  nappe("gras", 1.6, { opacite: 0.28, mat: "ceramique|#935A26" });

  // ------------------------------------------------------------ les produits, dans l'herbe devant la terrasse, et la fiche d'entretien
  el("degriseur", { f: "objet", b: "bidon_solvant", sur: "sol", en: [-1220, -400, 0] });
  el("saturateur", { f: "objet", b: "bidon_traitement", sur: "sol", en: [-1040, -430, 0] });
  el("huile", { f: "objet", b: "huile_bois", sur: "table", en: [270, 90, 2.4], cache: true });
  el("fiche", { f: "boite", sur: "table", en: [-140, -60, 2.4], l: 150, h: 210, ep: 0.8, a: -6, mat: "papier|#F4F1E8", cache: true });
  [[70, 86], [36, 60], [8, 92], [-20, 74]].forEach(function (q, i) {   // un griffonnage : la date, le produit, la teinte (rien de lisible)
    var pts = []; for (var j = 0; j <= 14; j++) pts.push([-140 - 48 + j * q[1] / 14, -60 + q[0] + (j % 2 ? 5 : -4) * (0.6 + 0.4 * Math.sin(j * 2.3 + i))]);
    el("note" + i, { f: "trait", sur: "table", en: [-140, -60, 3.6], l: 1.8, couleur: "#35445E", pts: pts });
  });

  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  var LARGE = { sur: "sol", vers: [-300, 340, 60], large: 1950, az: -24, el: 34 };
  Film.definir("proteger-bois-exterieur", {
    titre: "Protéger du bois extérieur",
    lieu: { sorte: "dehors", sur: "sol", mur: "enduit|#E6DDCB", larg: 7600, prof: 4200, supports: SUP },
    elements: E,
    etapes: [
      { titre: "Nettoyer et dégriser", gestes: [
        g("cadre", { vers: [180, 260, 120], large: 2700, az: -24, el: 28 }), g("attendre", { duree: 2 }),
        g("cadre", LARGE),
        g("balayer", { avec: "balai", quoi: "lames", depose: false, sens: "u", passes: 2, larg: 500, vit: 700, efface: "feuilles", dit: "Balaie, lave à la brosse." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [-900, 60, 60], large: 1500, az: -26, el: 38 }),
        g("balayer", { avec: "brosse_dure", quoi: "sale", retire: true, sens: "u", passes: 2, vit: 420 }),
        g("retirer", { quoi: "seau", vers: [-200, -160, 120], duree: 0.8 }),
        g("cadre", { vers: ["degriseur", 90, 0, 120], large: 900, az: -20, el: 24 }), g("attendre", { duree: 2.4, dit: "Bois gris : dégriseur, frottage, rinçage à grande eau." }),
        g("cadre", { vers: [-900, 60, 60], large: 1500, az: -26, el: 38 }),
        g("peindre", { avec: "brosse_plate", quoi: "mousse", couche: 1, sens: "u", passes: 1, vit: 480 }),
        g("balayer", { avec: "brosse_dure", quoi: "mousse", depose: false, sens: "u", passes: 2, vit: 480 }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [-900, 480, 160], large: 1250, az: -26, el: 28 }),
        g("montrer", { quoi: "seau2" }), g("changer", { quoi: "seau2", penche: [0, 100, 0], duree: 1.4 }),
        g("couler", { quoi: "jet", nappe: "mouille", duree: 4.4 }),
        g("cadre", LARGE),
        g("changer", { quoi: ["gris", "gris_f", "gris_b", "mousse"], alpha: 0, duree: 3 }),
        g("retirer", { quoi: "seau2", vers: [-300, 0, 200], duree: 0.9 }),
        g("changer", { quoi: "mouille", alpha: 0, duree: 5, dit: "Laisse sécher deux jours." }),
        g("cadre", { vers: ["goutte", 0, 0, 0], large: 420, az: -22, el: 34 }),
        g("poser", { quoi: "goutte", duree: 1.4 }), g("montrer", { quoi: "bue" }), g("changer", { quoi: "goutte", alpha: 0, duree: 3 }), g("attendre", { duree: 1.4 })
      ] },
      { titre: "Saturer les lames", gestes: [
        g("changer", { quoi: "bue", alpha: 0, duree: 0.1 }), g("cadre", { vers: ["saturateur", 0, 0, 90], large: 700, az: -20, el: 24 }), g("attendre", { duree: 2.2 }),
        g("cadre", { sur: "bout", vers: [1000 - V0, 60, 20], large: 1000, az: -52, el: 26 }),
        g("peindre", { avec: "brosse_plate", quoi: "s_bout", couche: 1, sens: "u", vit: 300, dit: "Bouts de lames d'abord." }),
        g("cadre", { vers: [-350, lame(N - 1) - 60, 60], large: 1600, az: -24, el: 34 }),
        g("peindre", { avec: "brosse_plate", quoi: "s0", couche: 1, sens: "u", larg: 140, vit: 300, dit: "Commence au fond, pour ne pas marcher dessus." }),
        g("peindre", { avec: "brosse_plate", quoi: "s1", couche: 1, sens: "u", larg: 140, vit: 300, dit: "Lame par lame, sur toute la longueur." }),
        g("cadre", LARGE),
        g("peindre", { avec: "brosse_plate", quoi: "s_reste", couche: 1, sens: "u", larg: PAS, vit: 420, passes: 2, descend: true }),
        g("montrer", { quoi: ["exces", "s_front"] }),
        g("cadre", { vers: [-760, 60, 60], large: 1500, az: -26, el: 34 }),
        g("essuyer", { avec: "chiffon", quoi: "exces", retire: true, sens: "u", passes: 2, vit: 420, dit: "Essuie l'excédent après 15 à 20 minutes." }),
        g("cadre", LARGE),
        g("peindre", { avec: "brosse_plate", quoi: "s2", couche: 1, sens: "u", larg: PAS, vit: 480, passes: 2, descend: true, dit: "Seconde couche frais sur frais si besoin." }),
        g("attendre", { duree: 2 })
      ] },
      { titre: "Huiler le mobilier", gestes: [
        g("cadre", { sur: "table", vers: [0, 0, -120], large: 1700, az: -24, el: 24 }), g("attendre", { duree: 1.4 }),
        g("cadre", { sur: "table", vers: [0, 0, 0], large: 1250, az: -22, el: 40 }),
        g("poncer", { avec: "cale", quoi: "terne", retire: true, sens: "u", passes: 2, vit: 340, dit: "Égrène au 120, dépoussière." }),
        g("montrer", { quoi: "poudre" }),
        g("essuyer", { avec: "chiffon", quoi: "poudre", retire: true, sens: "u", vit: 420 }),
        g("attendre", { duree: 0.2 }),
        g("poser", { quoi: "huile", de: [120, 60, 160], duree: 1.2 }), g("attendre", { duree: 1.2 }), g("retirer", { quoi: "huile", vers: [160, 80, 160], duree: 0.8 }),
        g("peindre", { avec: "chiffon", quoi: "huile1", couche: 1, sens: "u", vit: 340, dit: "Huile au chiffon, dans le sens du fil." }),
        g("montrer", { quoi: "gras" }),
        g("essuyer", { avec: "chiffon", quoi: "gras", retire: true, sens: "u", vit: 420, dit: "Essuie l'excédent après 20 minutes." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [900, -480, 0], large: 800, az: -24, el: 34 }),
        g("tenir", { avec: "chiffon", sur: "sol", en: [860, -520, 0], duree: 6, dit: "Chiffons à plat dehors, jamais en boule." })
      ] },
      { titre: "Noter l'entretien", gestes: [
        g("cadre", { sur: "table", vers: [-120, -50, 0], large: 520, az: -20, el: 48 }),
        g("poser", { quoi: "fiche", duree: 1 }),
        g("suivre", { avec: "crayon", quoi: "note0", vit: 60, dit: "Note la date, le produit, la teinte." }),
        g("suivre", { avec: "crayon", quoi: "note1", vit: 60 }), g("suivre", { avec: "crayon", quoi: "note2", vit: 60 }), g("suivre", { avec: "crayon", quoi: "note3", vit: 60 }),
        g("attendre", { duree: 0.6 }),
        g("cadre", { vers: [-370, lame(1), W], large: 460, az: -22, el: 26 }),
        g("poser", { quoi: PERLES, chacun: 0.25, duree: 0.9, dit: "Vérifie chaque printemps si l'eau perle encore." }),
        g("attendre", { duree: 2.4 }),
        g("cadre", { vers: [180, 260, 120], large: 2700, az: -24, el: 28 }), g("attendre", { duree: 2.6 })
      ] }
    ]
  });
})();
