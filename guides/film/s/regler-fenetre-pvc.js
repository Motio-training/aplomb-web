// Film du tutoriel « Régler une fenêtre PVC » : une fenêtre oscillo-battante à un vantail, charnières à droite, vue de l'intérieur. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, D = 250, BAS = -5;   // l'épaisseur du mur devant le fond ; le vantail est descendu de 5 mm au début
  var AX = 386, AY = 122, OUV = AY + AX + 382;   // l'axe des charnières (u, w) ; la profondeur de la tranche du vantail, une fois ouvert d'équerre
  var MUR = "mur|#DCE0DA", PVC = "laque|#F4F3EF", BLANC = "plastique|#EFEDE6", ACIER = "acier|#A9AEB2", NOIR = "caoutchouc|#2B2D2F", CREUX = "mat|#17181A", ORANGE = "mat|#E4572E", FEUILLE = "papier|#F4E3A0";
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  // rain : le fond de la rainure ; tab : la tablette ; bo : le bord gauche du vantail fermé ; tr : ce même bord, vantail ouvert d'équerre ;
  // ext : la face du vantail ouvert, côté gauche ; vh : le dessus de la charnière basse ; vb : le dessus de son capuchon ; pl : sa platine (le crayon vient d'en haut)
  var SUP = {
    fa: { o: [0, -D, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-18, 6] },
    rain: { o: [0, 0, 966], u: [1, 0, 0], v: [0, 1, 0], main: [0.34, -0.94], vue: [-14, 46] },
    tab: { o: [0, 0, 960], u: [1, 0, 0], v: [0, 1, 0], main: [0.34, -0.94], vue: [-14, 40] },
    bo: { o: [-382, 0, 0], u: [0, -1, 0], v: [0, 0, 1], main: [0.5, -0.86], vue: [-24, 6] },
    tr: { o: [0, -OUV, 0], u: [1, 0, 0], v: [0, 0, 1], main: [-0.34, -0.94], vue: [-16, 6] },
    ext: { o: [314, 0, 0], u: [0, -1, 0], v: [0, 0, 1], main: [0.5, -0.86], vue: [-52, 10] },
    vh: { o: [0, 0, 1078], u: [1, 0, 0], v: [0, 1, 0], main: [0.34, -0.94], vue: [-24, 28] },
    vb: { o: [0, 0, 1092], u: [1, 0, 0], v: [0, 1, 0], main: [0.34, -0.94], vue: [-24, 28] },
    pl: { o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.12, 0.99], vue: [-20, 22] }
  };

  // ------------------------------------------------------------ le mur et son ouverture, le jour derrière, la tablette, le radiateur
  [[-2000, -450, 0, 2500], [-450, 450, 0, 900], [-450, 450, 2050, 2500], [450, 2000, 0, 2500]].forEach(function (c, i) {
    E["mur" + i] = { f: "boite", sur: "mur", en: [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 0], l: c[1] - c[0], h: c[3] - c[2], ep: D, mat: MUR };
  });
  E.jour = { f: "boite", sur: "mur", en: [0, 1475, 0], l: 920, h: 1180, ep: 6, mat: "mat|#D3E4EE" };
  E.tablette = { f: "boite", sur: "mur", en: [0, 944, 95], l: 980, h: 32, ep: 200, r: 4, mat: "laque|#EEEBE3" };
  E.plinthe = { f: "boite", sur: "fa", en: [0, 40, 0], l: 4000, h: 80, ep: 12, mat: "laque|#F4F2EC" };

  // ------------------------------------------------------------ le dormant : montants, traverse basse creusée d'une rainure, butée et joint
  function b(n, u0, u1, v0, v1, w, ep, mat, plus) { E[n] = Object.assign({ f: "boite", sur: "mur", en: [(u0 + u1) / 2, (v0 + v1) / 2, w], l: u1 - u0, h: v1 - v0, ep: ep, mat: mat }, plus || {}); return n; }
  function cadre4(pre, c, w, ep, lg, mat) { return [b(pre + "g", c[0], c[0] + lg, c[2], c[3], w, ep, mat), b(pre + "d", c[1] - lg, c[1], c[2], c[3], w, ep, mat), b(pre + "b", c[0] + lg, c[1] - lg, c[2], c[2] + lg, w, ep, mat), b(pre + "h", c[0] + lg, c[1] - lg, c[3] - lg, c[3], w, ep, mat)]; }
  b("dog", -450, -388, 916, 2050, 30, 70, PVC); b("dod", 388, 450, 916, 2050, 30, 70, PVC); b("doh", -388, 388, 1988, 2050, 30, 70, PVC);
  b("dob", -388, 388, 916, 966, 30, 70, PVC); b("levre", -388, 388, 966, 978, 90, 10, PVC); b("butb", -388, 388, 966, 1000, 30, 16, PVC);
  b("butg", -388, -350, 1000, 1988, 30, 16, PVC); b("butd", 350, 388, 1000, 1988, 30, 16, PVC); b("buth", -350, 350, 1950, 1988, 30, 16, PVC);
  cadre4("jo", [-388, 388, 978, 1988], 46, 3, 24, NOIR);
  [-190, 190].forEach(function (u, i) {
    E["fe" + i] = { f: "boite", sur: "rain", en: [u, -68, 0], l: 34, h: 8, ep: 0.5, mat: CREUX };
    E["bou" + i] = { f: "tour", sur: "rain", en: [u, -68, 0.4], profil: [[25, 0], [23, 3], [15, 7], [6, 8.5], [0, 9]], mat: "terre|#5E4C39" };
  });
  E.sale = { f: "zone", fait: true, sur: "rain", en: [0, -68, 0.6], l: 760, h: 42, mat: "terre|#75634D", opacite: 0.85, ep: 0.6 };

  // ------------------------------------------------------------ le vantail : tout ce qui pivote autour des charnières
  var V = [], T = [];
  function piv(n) { var e = E[n]; e.pivot = e.sur === "bo" ? [AY - e.en[0], 0, -(AX + 382) - (e.en[2] || 0)] : [AX - e.en[0], 0, AY - (e.en[2] || 0)]; V.push(n); return n; }
  cadre4("va", [-382, 382, 984, 1982], 50, 68, 72, PVC).forEach(piv);
  piv(b("vit", -312, 312, 1054, 1912, 72, 10, "verre|#DDEAEF"));
  cadre4("pc", [-310, 310, 1056, 1910], 82, 5, 7, NOIR).forEach(piv);
  piv(b("po1", -362, -330, 1444, 1516, 118, 11, BLANC, { r: 5 }));
  E.po2 = { f: "objet", b: "carre", k: 1, sur: "mur", en: [-346, 1480, 128], tourne: [90, 0, 12], ech: 0.8, ancre: [0.094, 0.5, 0], a: -90 }; piv("po2");
  E.fer = { f: "boite", sur: "bo", en: [84, 1480, 0], l: 20, h: 880, ep: 2.2, mat: ACIER }; piv("fer");
  E.brille = { f: "boite", sur: "bo", en: [89, 1268, 2.2], l: 5, h: 66, ep: 0.3, mat: "mat|#FFFFFF" }; piv("brille");
  E.brille2 = { f: "boite", sur: "bo", en: [81, 1282, 2.2], l: 2.5, h: 40, ep: 0.3, mat: "mat|#FFFFFF" }; piv("brille2");
  // Un galet : un cylindre décentré, un creux pour la clé, un trait gravé. Il tourne autour de l'axe de la vis (en).
  var G = [1380, 1560];
  function galet(pre, sur, u, v, regle) {   // regle : le trait déjà tourné vers la pièce
    function au(d, w) { return regle ? [u + d, v, w] : [u, v + d, w]; }
    E[pre + "c"] = { f: "tube", sur: sur, en: [u, v, 0], pts: [au(1.6, 2), au(1.6, 11)], d: 21, mat: "acier|#C9CDD0" };
    E[pre + "x"] = { f: "tube", sur: sur, en: [u, v, 0], pts: [[u, v, 8], [u, v, 11.4]], d: 6, mat: CREUX };
    E[pre + "m"] = { f: "tube", sur: sur, en: [u, v, 0], pts: [au(5, 11.1), au(11, 11.1)], d: 2.2, mat: CREUX };
    return [pre + "c", pre + "x", pre + "m"];
  }
  var GB = [], GD = [], GT = [[], []];
  G.forEach(function (v, i) { GB = GB.concat(galet("gb" + i, "bo", 84, v).map(piv)); GD = GD.concat(galet("gd" + i, "bo", 84, v, true).map(piv)); GD.forEach(function (n) { E[n].cache = true; }); GT[i] = galet("gt" + i, "tr", 348, v); GT[i].forEach(function (n) { E[n].cache = true; }); });
  piv(b("aile", 340, 380, 1000, 1056, 118, 6, "acier|#BFC4C7", { r: 2 }));
  // Le même vantail, pour basculer : il pivote autour de son bas
  V.forEach(function (n) { if (E[n].sur !== "mur") return; var e = Object.assign({}, E[n], { en: E[n].en.slice() }); e.pivot = [0, 988 - e.en[1], 62 - (e.en[2] || 0)]; e.cache = true; E["t_" + n] = e; T.push("t_" + n); });
  // Au début, le vantail est descendu : tout ce qui le compose est plus bas de BAS
  V.forEach(function (n) { var e = E[n]; e.en[1] += BAS; if (e.pts) e.pts = e.pts.map(function (p) { return [p[0], p[1] + BAS, p[2]]; }); });

  // ------------------------------------------------------------ les charnières ; celle du bas a son capuchon et ses deux vis
  function gond(n, v0, v1, mat, d) { E[n] = { f: "tube", sur: "mur", en: [AX + 4, (v0 + v1) / 2, 0], pts: [[AX + 4, v0, AY], [AX + 4, v1, AY]], d: d, mat: mat }; }
  gond("gondh", 1880, 1956, BLANC, 15); gond("gondb", 1000, 1077, ACIER, 15);
  b("platine", 402, 440, 992, 1086, 100, 12, "acier|#BFC4C7", { r: 3 });
  b("capuchon", 376, 446, 986, 1091, 99, 38, BLANC, { r: 9 });
  E.vh1 = { f: "disque", sur: "vh", en: [AX + 4, -AY, -1], d: 12, ep: 2.4, mat: "acier|#8C9296" }; E.vh2 = { f: "disque", sur: "vh", en: [AX + 4, -AY, 1.2], d: 5, ep: 0.4, mat: CREUX };
  E.vc1 = { f: "disque", sur: "mur", en: [421, 1026, 112], d: 13, ep: 2.4, mat: "acier|#8C9296" }; E.vc2 = { f: "disque", sur: "mur", en: [421, 1026, 114.2], d: 5, ep: 0.4, mat: CREUX };
  E.tc1 = { f: "trait", sur: "pl", pts: [[404, 1077, 112.4], [418, 1077, 112.4]], l: 2 }; E.tc2 = { f: "trait", sur: "pl", pts: [[421, 1036, 112.4], [421, 1050, 112.4]], l: 2 };
  function cle(n, sur, en, a) { E[n] = { f: "objet", b: "carre", k: 0, sur: sur, en: en, tourne: [90, 0, 153.4], ancre: [0.95, 0.5, 0], a: a, ech: 1.3 }; }
  cle("ch1", "vh", [AX + 4, -AY, -1], 0); cle("ch2", "vh", [AX + 4, -AY, -1], 0); cle("cg0", "tr", [348, G[0], 8], 0); cle("cg1", "tr", [348, G[1], 8], 0);

  // ------------------------------------------------------------ la notice : un dessin de la charnière, deux flèches, aucune écriture
  var NO = [], NU = 150, NV = -205;
  E.no = { f: "boite", sur: "tab", en: [NU, NV, 0], l: 190, h: 135, ep: 0.8, mat: "papier|#FFFFFF" }; NO.push("no");
  function ligne(n, pts, d, mat) { E[n] = { f: "tube", sur: "tab", en: [NU, NV, 0], pts: pts.map(function (p) { return [NU + p[0], NV + p[1], 1]; }), d: d, mat: mat }; NO.push(n); }
  ligne("no1", [[-6, -50], [40, -50], [40, 42], [-6, 42], [-6, -50]], 1.6, "mat|#4A4E52"); ligne("no2", [[-26, -50], [-10, -50], [-10, 34], [-26, 34], [-26, -50]], 1.6, "mat|#4A4E52");
  ligne("no3", [[-26, -44], [-74, -44], [-74, 6], [-26, 6]], 1.6, "mat|#4A4E52"); ligne("no4", [[10, -20], [17, -13], [24, -20], [17, -27], [10, -20]], 1.6, "mat|#4A4E52");
  ligne("no5", [[-18, 60], [-18, 40]], 3, ORANGE); ligne("no6", [[-25, 47], [-18, 39], [-11, 47]], 3, ORANGE); ligne("no7", [[66, -20], [28, -20]], 3, ORANGE); ligne("no8", [[36, -13], [28, -20], [36, -27]], 3, ORANGE);
  E.note = { f: "trait", sur: "tab", pts: [[NU - 84, NV + 54, 1.2], [NU - 78, NV + 58, 1.2], [NU - 72, NV + 53, 1.2], [NU - 66, NV + 58, 1.2], [NU - 58, NV + 54, 1.2], [NU - 50, NV + 57, 1.2], [NU - 40, NV + 54, 1.2]], l: 1.6 };
  E.note2 = { f: "trait", sur: "tab", pts: [[NU - 84, NV + 42, 1.2], [NU - 76, NV + 45, 1.2], [NU - 68, NV + 41, 1.2], [NU - 58, NV + 45, 1.2], [NU - 48, NV + 42, 1.2]], l: 1.6 };

  // ------------------------------------------------------------ les feuilles de papier, coincées dans la fermeture
  [["pa1", 1300], ["pa2", 1600], ["pa3", 1380], ["pa4", 1500]].forEach(function (q) { E[q[0]] = { f: "boite", sur: "bo", en: [160, q[1], 4.4], l: 210, h: 148, ep: 0.4, mat: FEUILLE }; });
  E.pah = { f: "boite", sur: "tab", en: [0, -160, 1984.6 - 960], l: 148, h: 210, ep: 0.4, mat: FEUILLE };
  E.pab = { f: "boite", sur: "tab", en: [0, -160, 980.4 - 960], l: 148, h: 210, ep: 0.4, mat: FEUILLE };
  E.pad = { f: "boite", sur: "bo", en: [170, 1560, -767], l: 210, h: 148, ep: 0.4, mat: FEUILLE };

  // ------------------------------------------------------------ l'huile, le savon, la bassine, le chiffon, la cale
  E.hu0 = { f: "objet", b: "huile_ferrures", sur: "tr", en: [348, G[0] + 8, 15], tourne: [140, 0, 0], ancre: [0.5, 0, 0] }; E.hu1 = Object.assign({}, E.hu0, { en: [348, G[1] + 8, 15] });
  E.huc = { f: "objet", b: "huile_ferrures", sur: "vb", en: [AX + 4, -AY, 5], tourne: [-150, 0, 0], ancre: [0.5, 1, 0] };
  var GOUTTE = [[5, 0], [4.6, 1.6], [3, 3], [0, 3.6]];
  E.go0 = { f: "tour", sur: "tr", en: [348, G[0] + 9, 11], profil: GOUTTE, mat: "laque|#D79A22" }; E.go1 = { f: "tour", sur: "tr", en: [348, G[1] + 9, 11], profil: GOUTTE, mat: "laque|#D79A22" };
  E.goc = { f: "tour", sur: "vb", en: [AX + 4, -AY, -1], profil: GOUTTE, mat: "laque|#D79A22" };
  E.gras = { f: "zone", rond: true, sur: "mur", en: [371, 1070, 118.4], l: 8, h: 40, mat: "laque|#B9770E", opacite: 0.9, ep: 0.4 };
  E.bas_ = { f: "objet", b: "bassine", sur: "tab", en: [-270, -196, 0], ech: 0.42 }; E.savon = { f: "objet", b: "savon", sur: "tab", en: [-130, -200, 0], ech: 0.8, tourne: [0, 0, 20] };
  E.mousse = { f: "zone", sur: "ext", en: [510, 1020, 0.5], l: 640, h: 70, mat: "mat|#D6E6EA", opacite: 0.75, ep: 0.6 };
  E.coin = { f: "objet", b: "cales_bois", k: 0, sur: "tab", en: [330, -250, 0], tourne: [0, 0, 201] };
  E.frotte = { f: "tube", sur: "mur", en: [-330, 981, 0], pts: [[-380, 979, 119], [-250, 979, 119]], d: 5, mat: ORANGE };

  ["pa1", "pa2", "pa3", "pa4", "pah", "pab", "pad", "frotte"].concat(NO).forEach(function (n) { E[n].cache = true; });
  // La poignée se couche avant d'ouvrir, se rabaisse une fois fermé
  var couchee = false;
  function ouvre(a, plus) {
    var l = [g("changer", Object.assign({ quoi: V, penche: [0, a, 0] }, plus || {}))], vite = (plus || {}).duree < 0.1;
    if (a && !couchee) { l.unshift(g("tourner", { quoi: "po2", angle: 90, duree: vite ? 0.02 : 0.5 })); couchee = true; } else if (!a && couchee) { l.push(g("tourner", { quoi: "po2", angle: -90, duree: 0.5 })); couchee = false; }
    return l;
  }
  function cache(l) { return g("retirer", { quoi: l, ensemble: true, vers: [0, 0, 0], duree: 0.02 }); }
  function remets(l, a) { return g("poser", { quoi: l, ensemble: true, de: a || [0, 0, 0], jusqu: a || [0, 0, 0], duree: 0.02 }); }
  // La feuille que l'on tire : elle vient de 5 mm et résiste
  function resiste(n, dit) { return [g("changer", { quoi: n, pos: [7, 0, 0], duree: 0.8, dit: dit }), g("changer", { quoi: n, pos: [2, 0, 0], duree: 0.5 }), g("changer", { quoi: n, pos: [7, 0, 0], duree: 0.8 })]; }

  var etapes = [
    { titre: "Trouver ce qui ne va pas", gestes: [
      g("cadre", { vers: [0, 1450, 0], large: 1360, az: -16, el: 5 }),
      ouvre(42, { duree: 1.6 }), g("attendre", { duree: 0.4 }),
      ouvre(0, { duree: 4.5, dit: "Ferme doucement et repère l'endroit exact du frottement." }),
      g("cadre", { vers: [-270, 1030, 100], large: 320, az: -14, el: -2 }),
      g("poser", { quoi: "frotte", de: [0, 0, 30], duree: 1 }), g("attendre", { duree: 1.6 }),
      g("cadre", { vers: [-270, 1940, 100], large: 340, az: -14, el: 4 }),
      g("dit", { dit: "Regarde le jeu entre le vantail et le cadre, en haut, en bas et sur les côtés.", duree: 3 }),
      cache(["frotte"]),
      g("cadre", { vers: [-230, 1330, 160], large: 640, az: -24, el: 6 }),
      ouvre(28, { duree: 1.2 }), g("poser", { quoi: "pa1", de: [240, 0, 0], duree: 1.2, dit: "Coince une feuille de papier tous les 30 cm, ferme et tire." }), ouvre(0, { duree: 1.2 }),
      g("attendre", { duree: 0.6 }), g("changer", { quoi: "pa1", pos: [330, 0, 0], duree: 3.4 }), cache(["pa1"]),
      g("cadre", { vers: [-230, 1600, 160], large: 640, az: -24, el: 4 }),
      ouvre(28, { duree: 0.8 }), g("poser", { quoi: "pa2", de: [240, 0, 0], duree: 0.9 }), ouvre(0, { duree: 0.8 }), g("attendre", { duree: 0.4 }), g("changer", { quoi: "pa2", pos: [330, 0, 0], duree: 3 }), cache(["pa2"]),
      g("cadre", { sur: "tr", vers: [250, 1330, 0], large: 640, az: -20, el: 5 }),
      ouvre(90, { duree: 1.6 }),
      g("cadre", { sur: "tr", vers: [340, 1300, 0], large: 260, az: -18, el: 5 }),
      g("dit", { dit: "Cherche des traces brillantes sur les ferrures : c'est là que ça force.", duree: 3 })
    ] },
    { titre: "Nettoyer et huiler", gestes: [
      g("cadre", { sur: "rain", vers: [-150, -80, 0], large: 520, az: -10, el: 44 }),
      g("balayer", { avec: "pinceau", quoi: "sale", retire: true, sens: "u", passes: 1, larg: 44, dit: "Nettoie la rainure au pinceau." }),
      g("cadre", { sur: "rain", vers: [-180, -76, 0], large: 280, az: -8, el: 46 }),
      g("suivre", { avec: "pinceau", sur: "rain", pts: [[-215, -68, 2], [-165, -68, 2], [-210, -68, 2]], duree: 1.6, dit: "Débouche les fentes d'évacuation d'eau du bas du cadre." }),
      cache(["bou0", "bou1"]), g("attendre", { duree: 1.6 }),
      g("cadre", { sur: "ext", vers: [440, 1080, 0], large: 680, az: -50, el: 12 }),
      g("poser", { quoi: ["bas_", "savon"], ensemble: true, de: [0, -120, 120], duree: 0.8 }),
      g("essuyer", { avec: "eponge", quoi: "mousse", depose: true, sens: "u", passes: 1, larg: 110, dit: "Lave les profilés et les joints au savon neutre, puis sèche." }),
      g("balayer", { avec: "chiffon", quoi: "mousse", retire: true, sens: "u", passes: 1, larg: 160 }), g("attendre", { duree: 0.2 }),
      cache(["bas_", "savon"]),
      g("cadre", { sur: "tr", vers: [348, 1470, 0], large: 420, az: -20, el: 6 }),
      g("poser", { quoi: "hu0", de: [0, 40, 120], duree: 1.2, dit: "Mets une goutte d'huile sur chaque galet, chaque point de verrouillage et chaque charnière." }), g("poser", { quoi: "go0", de: [0, 2, 4], duree: 0.6 }), g("retirer", { quoi: "hu0", vers: [0, 40, 120], duree: 0.6 }),
      g("poser", { quoi: "hu1", de: [0, 40, 120], duree: 1 }), g("poser", { quoi: "go1", de: [0, 2, 4], duree: 0.6 }), g("retirer", { quoi: "hu1", vers: [0, 40, 120], duree: 0.6 }),
      cache(["go0", "go1"]),
      g("cadre", { vers: [60, 1400, 100], large: 1150, az: -20, el: 6 }),
      ouvre(0, { duree: 1.6 }),
      g("cadre", { vers: [325, 1090, 120], large: 340, az: -22, el: 14 }),
      g("poser", { quoi: "huc", de: [0, -60, 110], duree: 1.2 }), g("poser", { quoi: "goc", de: [0, 0, 4], duree: 0.6 }), g("montrer", { quoi: "gras" }), g("retirer", { quoi: "huc", vers: [0, -60, 110], duree: 0.6 }),
      g("cadre", { vers: [-300, 1480, 120], large: 460, az: -16, el: 6 }),
      g("tourner", { quoi: "po2", angle: 90, duree: 1.4, dit: "Manœuvre la poignée une dizaine de fois." }), g("tourner", { quoi: "po2", angle: -90, duree: 1.2 }), g("tourner", { quoi: "po2", angle: 90, duree: 1.2 }), g("tourner", { quoi: "po2", angle: -90, duree: 1.2 }), g("tourner", { quoi: "po2", angle: 90, duree: 1.2 }), g("tourner", { quoi: "po2", angle: -90, duree: 1.2 }),
      g("cadre", { vers: [310, 1060, 120], large: 380, az: -22, el: 12 }),
      cache(["goc"]), g("balayer", { avec: "chiffon", quoi: "gras", retire: true, passes: 1, larg: 160, dit: "Essuie ce qui dépasse." }), g("attendre", { duree: 0.2 })
    ] },
    { titre: "Relever le vantail", gestes: [
      g("cadre", { vers: [335, 1055, 120], large: 300, az: -24, el: 16 }),
      g("retirer", { quoi: "capuchon", vers: [0, 0, 170], duree: 1.6, dit: "Retire le capuchon de la charnière basse, en tirant droit." }),
      g("attendre", { duree: 0.6 }),
      g("cadre", { sur: "tab", vers: [NU, NV, 0], large: 330, az: -10, el: 50 }),
      g("poser", { quoi: NO, ensemble: true, de: [0, -60, 80], duree: 1, dit: "Trouve dans la notice la vis de hauteur et la vis de côté." }), g("attendre", { duree: 2 }),
      g("cadre", { vers: [350, 1060, 120], large: 250, az: -20, el: 22 }),
      g("tracer", { quoi: "tc1", dit: "Marque leur position au crayon." }), g("tracer", { quoi: "tc2" }), g("attendre", { duree: 0.2 }),
      g("cadre", { vers: [345, 1062, 120], large: 210, az: -24, el: 30 }),
      g("poser", { quoi: "ch1", de: [0, 0, 60], duree: 1, dit: "Tourne la vis de hauteur d'un quart de tour, puis referme et regarde le jeu." }),
      g("changer", { quoi: ["ch1", "vh2"], penche: [0, 0, 90], duree: 3 }), g("retirer", { quoi: "ch1", vers: [0, 0, 60], duree: 0.6 }),
      g("changer", { quoi: V, pos: [0, -BAS / 2, 0], duree: 0.6 }),
      g("cadre", { vers: [-130, 1150, 100], large: 620, az: -16, el: 8 }),
      ouvre(24, { duree: 1 }), ouvre(0, { duree: 1.6 }), g("attendre", { duree: 0.8 }),
      g("cadre", { vers: [345, 1062, 120], large: 210, az: -24, el: 30 }),
      g("poser", { quoi: "ch2", de: [0, 0, 60], duree: 0.8, dit: "Recommence si besoin, un tour complet au maximum." }), g("changer", { quoi: "ch2", penche: [0, 0, 90], duree: 2 }), g("retirer", { quoi: "ch2", vers: [0, 0, 60], duree: 0.6 }), g("changer", { quoi: V, pos: [0, -BAS, 0], duree: 0.6 }),
      g("cadre", { vers: [-270, 1030, 100], large: 320, az: -14, el: -2 }), g("attendre", { duree: 2 }),
      g("cadre", { vers: [335, 1055, 120], large: 320, az: -24, el: 14 }),
      g("poser", { quoi: "capuchon", de: [0, 0, 170], duree: 1.4, dit: "Remets le capuchon." })
    ] },
    { titre: "Régler la pression", gestes: [
      g("cadre", { vers: [110, 1330, 250], large: 1150, az: -22, el: 10 }), cache(NO),
      ouvre(90, { duree: 1.8, dit: "Ouvre et cale le vantail." }),
      g("cadre", { sur: "tab", vers: [300, -260, 20], large: 460, az: -26, el: 18 }),
      g("poser", { quoi: "coin", de: [-190, 0, 0], duree: 1.4 }), g("attendre", { duree: 0.4 }),
      g("cadre", { sur: "tr", vers: [348, G[0], 0], large: 170, az: -12, el: 5 }),
      remets(GT[0].concat(GT[1])), cache(GB),
      g("dit", { dit: "Repère la position du galet : un point ou un trait gravé.", duree: 2.6 }),
      g("poser", { quoi: "cg0", de: [0, 0, 70], duree: 1.2, dit: "Tourne-le d'un quart de tour vers l'intérieur de la pièce." }),
      g("changer", { quoi: ["cg0"].concat(GT[0]), penche: [0, 0, -90], duree: 4 }), g("retirer", { quoi: "cg0", vers: [0, 0, 70], duree: 0.8 }), g("attendre", { duree: 1.6 }),
      g("cadre", { sur: "tr", vers: [348, 1490, 0], large: 340, az: -14, el: 5 }),
      g("poser", { quoi: "cg1", de: [0, 0, 70], duree: 1, dit: "Fais pareil sur son voisin." }), g("changer", { quoi: ["cg1"].concat(GT[1]), penche: [0, 0, -90], duree: 2.4 }), g("retirer", { quoi: "cg1", vers: [0, 0, 70], duree: 0.6 }), g("attendre", { duree: 0.8 }),
      remets(GD, [0, -BAS, 0]), cache(GT[0].concat(GT[1])),
      g("cadre", { vers: [-230, 1410, 160], large: 640, az: -24, el: 6 }), cache(["coin"]),
      ouvre(28, { duree: 1.2 }), g("poser", { quoi: "pa3", de: [240, 0, 0], duree: 1.2, dit: "Ferme et refais l'essai du papier." }), ouvre(0, { duree: 1.2 }),
      resiste("pa3", "Arrête dès que la feuille résiste."), g("attendre", { duree: 0.6 })
    ] },
    { titre: "Contrôler tout le tour", gestes: [
      g("cadre", { vers: [40, 1450, 120], large: 1330, az: -20, el: 6 }), cache(["pa3"]),
      ouvre(80, { duree: 1.8, dit: "Ferme, ouvre et bascule dix fois." }), ouvre(0, { duree: 1.6 }), ouvre(80, { duree: 1.6 }), ouvre(0, { duree: 1.6 }),
      remets(T), cache(V),
      g("cadre", { vers: [40, 1470, 120], large: 1300, az: -34, el: 8 }), g("tourner", { quoi: "t_po2", angle: 180, duree: 0.8 }),
      g("changer", { quoi: T, penche: [11, 0, 0], duree: 3 }), g("attendre", { duree: 0.8 }), g("changer", { quoi: T, penche: [0, 0, 0], duree: 2.4 }),
      g("cadre", { vers: [40, 1470, 120], large: 1290, az: -35, el: 8, duree: 0.1 }),
      g("changer", { quoi: T, penche: [11, 0, 0], duree: 2.4 }), g("changer", { quoi: T, penche: [0, 0, 0], duree: 2.4 }), g("tourner", { quoi: "t_po2", angle: -180, duree: 0.8 }),
      remets(V.filter(function (n) { return GB.indexOf(n) < 0; }), [0, -BAS, 0]), cache(T),
      g("cadre", { vers: [0, 1450, 120], large: 1300, az: -14, el: 8 }),
      ouvre(45, { duree: 1.6 }), g("dit", { dit: "Lâche le vantail à moitié ouvert : il doit rester en place.", duree: 3.4 }), ouvre(0, { duree: 1.4 }),
      g("cadre", { vers: [0, 1480, 120], large: 1180, az: -22, el: 3 }),
      g("poser", { quoi: ["pa4", "pah", "pad", "pab"], chacun: 0.5, de: [0, 0, 0], dit: "Refais l'essai du papier sur les quatre côtés." }),
      g("cadre", { vers: [0, 1480, 120], large: 1170, az: -22, el: 3, duree: 0.1 }),
      g("changer", { quoi: ["pa4", "pad"], pos: [12, 0, 0], duree: 1.6 }), g("changer", { quoi: ["pah", "pab"], pos: [0, -12, 0], duree: 1.6 }), g("attendre", { duree: 1 }),
      cache(["pa4", "pah", "pad", "pab"]),
      g("cadre", { sur: "tab", vers: [NU, NV, 0], large: 330, az: -10, el: 50 }), remets(NO),
      g("tracer", { quoi: "note", dit: "Note la date et ce que tu as tourné." }), g("tracer", { quoi: "note2" }), g("attendre", { duree: 0.2 }),
      g("cadre", { vers: [0, 1450, 0], large: 1400, az: -16, el: 5 }), g("attendre", { duree: 1.4 })
    ] }
  ];
  etapes.forEach(function (e) { e.gestes = [].concat.apply([], e.gestes); });   // resiste() rend trois gestes
  Film.definir("regler-fenetre-pvc", {
    titre: "Régler une fenêtre PVC",
    lieu: { sorte: "piece", sur: "fa", larg: 4000, prof: 4000, mur: MUR, sol: "parquet|#B98F62", sans_plinthe: true, plafond: true, plafond_mat: "mat|#FFFFFF", supports: SUP },
    elements: E,
    etapes: etapes
  });
})();
