// Film du tutoriel « Calfeutrer portes et fenêtres » : une fenêtre à un vantail (boulette, vieux joint, joint neuf), puis une porte d'entrée et son bas de porte. Le scénario est fabriqué par un petit programme. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, X0 = 0, D = 200, O = -1500;   // le décalage du logement ; l'épaisseur du mur devant le fond ; la place de la fenêtre
  var MUR = "mur|#C6CECD", PVC = "laque|#F4F3EF", BLANC = "plastique|#F3F1EA", NOIR = "mat|#1D1B18", JOINT = "caoutchouc|#26282A", USE = "caoutchouc|#77726A", COLLE = "mat|#8F7C4E", ROUGE = "mat|#E03A22", BOIS = "resineux|#CDB083";
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function el(n, e) { E[n] = e; return n; }
  // Le fond et le sol (mu, so) ; le mur côté pièce (fa) ; la tablette (tab), et ce qui s'y tient sur la tranche (tr) ; le banc de sciage (ban)
  var SUP = {
    mu: { o: [X0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-18, 6] },
    so: { o: [X0, -1000, 0], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-20, 30] },
    fa: { o: [X0, -D, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-20, 8] },
    tab: { o: [X0, -1000, 950], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-18, 34] },
    tr: { o: [X0, -1000, 950], u: [0, 1, 0], v: [0, 0, 1], main: [0.3, -0.954], vue: [-18, 34] },
    ban: { o: [X0, -1000, 720], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-18, 34] }
  };

  // ------------------------------------------------------------ le mur, ses deux ouvertures, la plinthe
  var F = [O + 250, O + 1150, 950, 2100], P = [560, 1450, 0, 2085];
  [[-3400, F[0], 0, 2500], [F[0], F[1], 0, F[2]], [F[0], F[1], F[3], 2500], [F[1], P[0], 0, 2500], [P[0], P[1], P[3], 2500], [P[1], 3400, 0, 2500]].forEach(function (c, i) {
    el("mur" + i, { f: "boite", sur: "mu", en: [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 0], l: c[1] - c[0], h: c[3] - c[2], ep: D, mat: MUR });
  });
  [[-3400, 500], [1510, 3400]].forEach(function (c, i) { el("plinthe" + i, { f: "boite", sur: "fa", en: [(c[0] + c[1]) / 2, 40, 0], l: c[1] - c[0], h: 80, ep: 12, r: 2, mat: PVC }); });

  // ------------------------------------------------------------ la fenêtre
  function b(n, u0, u1, v0, v1, w, ep, mat, plus) { return el(n, Object.assign({ f: "boite", sur: "mu", en: [O + (u0 + u1) / 2, (v0 + v1) / 2, w], l: u1 - u0, h: v1 - v0, ep: ep, mat: mat }, plus || {})); }
  function cadre4(p, c, w, ep, lg, mat) { return [b(p + "g", c[0], c[0] + lg, c[2], c[3], w, ep, mat), b(p + "d", c[1] - lg, c[1], c[2], c[3], w, ep, mat), b(p + "b", c[0] + lg, c[1] - lg, c[2], c[2] + lg, w, ep, mat), b(p + "h", c[0] + lg, c[1] - lg, c[3] - lg, c[3], w, ep, mat)]; }
  b("jour", 250, 1150, 950, 2100, 0, 6, "mat|#D3E4EE");
  b("dog", 250, 312, 950, 2100, 30, 70, PVC); b("dod", 1088, 1150, 950, 2100, 30, 70, PVC); b("dob", 312, 1088, 950, 1000, 30, 70, PVC); b("doh", 312, 1088, 1990, 2100, 30, 70, PVC);
  b("bug", 312, 350, 1000, 1990, 30, 16, PVC); b("bud", 1050, 1088, 1000, 1990, 30, 16, PVC); b("bub", 350, 1050, 1000, 1038, 30, 16, PVC); b("buh", 350, 1050, 1952, 1990, 30, 16, PVC);
  b("tablette", 170, 1230, 922, 950, 95, 230, PVC, { r: 4 });
  // Le joint usé en morceaux, la colle qui reste dessous, le neuf d'un seul tenant par côté
  var JU = [], JN = [], CJ = [[323, 1011], [323, 1979], [1077, 1979], [1077, 1011], [323, 1011]];
  for (var c = 0; c < 4; c++) {
    var a = CJ[c], z = CJ[c + 1], L = Math.hypot(z[0] - a[0], z[1] - a[1]), nb = Math.round(L / 230);
    for (var i = 0; i < nb; i++) {
      var p = [0, 0.34, 0.67, 1].map(function (k, q) { var s = (i + k) / nb, e = q % 3 ? (q % 2 ? 2 : -2) : 0; return [O + a[0] + (z[0] - a[0]) * s + (c % 2 ? 0 : e), a[1] + (z[1] - a[1]) * s + (c % 2 ? e : 0), 46]; });
      JU.push(el("ju" + c + "_" + i, { f: "cordon", fait: true, sur: "mu", pts: p, d: 8, mat: USE }));
    }
    JN.push(el("jn" + c, { f: "cordon", sur: "mu", pts: [[O + a[0], a[1], 46], [O + z[0], z[1], 46]], d: 9.5, mat: JOINT }));
  }
  el("colle", { f: "zone", fait: true, sur: "mu", en: [O + 326, 1495, 46.4], l: 20, h: 970, opacite: 0.75, mat: COLLE });
  el("gras", { f: "zone", sur: "mu", en: [O + 331, 1495, 46.6], l: 38, h: 960, opacite: 0.3, mat: "verre|#FFFFFF" });
  var VAN = [], AX = O + 1080, AW = 122;
  function piv(n) { var e = E[n]; e.pivot = [AX - e.en[0], 0, AW - (e.en[2] || 0)]; VAN.push(n); return n; }
  cadre4("va", [318, 1082, 1006, 1984], 54, 64, 74, PVC).forEach(piv);
  piv(b("vitre", 392, 1008, 1080, 1910, 76, 10, "verre|#DDEAEF"));
  piv(b("po1", 339, 371, 1454, 1526, 118, 11, BLANC, { r: 5 }));
  el("po2", { f: "objet", b: "carre", k: 1, sur: "mu", en: [O + 355, 1490, 128], tourne: [90, 0, 12], ech: 0.8, ancre: [0.094, 0.5, 0], a: -90 }); piv("po2");
  [1100, 1890].forEach(function (v, i) { el("gond" + i, { f: "tube", sur: "mu", pts: [[O + 1086, v - 38, AW], [O + 1086, v + 38, AW]], en: [O + 1086, v, 0], d: 15, mat: BLANC }); });
  var UE = 700, VE = 2046, WE = 100;
  b("ea_fond", UE - 200, UE + 200, VE - 22, VE + 22, WE, 6, PVC, { r: 2 }); b("ea_noir", UE - 186, UE + 186, VE - 13, VE + 15, WE + 6, 1, NOIR);
  b("ea_haut", UE - 196, UE + 196, VE + 14, VE + 22, WE + 6, 24, PVC, { r: 3 }); b("ea_bas", UE - 196, UE + 196, VE - 22, VE - 12, WE + 6, 24, PVC, { r: 3 });
  b("ea_g", UE - 196, UE - 186, VE - 22, VE + 22, WE + 6, 24, PVC, { r: 3 }); b("ea_d", UE + 186, UE + 196, VE - 22, VE + 22, WE + 6, 24, PVC, { r: 3 });
  el("ea_lames", { f: "grille", sur: "mu", en: [O + UE, VE + 1, WE + 7], l: 4.5, h: 27, nu: 27, nv: 1, ep: 20, joint: 9, mat: PVC, fait: true });

  // ------------------------------------------------------------ sur la tablette : la pâte à modeler, le joint adhésif, le chiffon ; la boulette, ronde puis écrasée
  el("pate", { f: "objet", b: "pate_a_modeler", sur: "tab", en: [O + 760, 790] });
  el("adhesif", { f: "objet", b: "joint_adhesif", sur: "tab", en: [O + 990, 780], cache: true });
  function rond(r, h) { var l = [[0, 0]]; for (var k = 1; k < 12; k++) { var t = Math.PI * (k / 12); l.push([r * Math.pow(Math.sin(t), h < r ? 0.45 : 1), h / 2 * (1 - Math.cos(t))]); } l.push([0, h]); return l; }
  var UBO = O + 560, VBO = 1025;
  el("boule", { f: "tour", sur: "mu", en: [UBO, VBO, 45.6], profil: rond(8, 16), mat: ROUGE });
  el("ecrasee", { f: "tour", sur: "mu", cache: true, en: [UBO, VBO, 45.8], profil: rond(12, 6.5), mat: ROUGE });
  el("mesuree", { f: "tour", sur: "tr", cache: true, en: [724, 12, O + 376], profil: rond(12, 6.5), mat: ROUGE });

  // ------------------------------------------------------------ l'alcool ménager (étiquette vierge), sur un tabouret à gauche de la fenêtre
  el("assise", { f: "boite", sur: "so", en: [O + 20, 560, 470], l: 300, h: 300, ep: 26, r: 8, mat: "chene" });
  [[-118, -118], [118, -118], [-118, 118], [118, 118]].forEach(function (q, i) { el("pied" + i, { f: "boite", sur: "so", en: [O + 20 + q[0], 560 + q[1], 0], l: 30, h: 30, ep: 470, r: 3, mat: "chene" }); });
  var ALC = [];
  function al(n, e) { e.sur = "so"; e.en = [O + 20, 560, 496]; ALC.push(el("al_" + n, e)); }
  al("corps", { f: "tour", profil: [[0, 0], [36, 0], [39, 4], [39, 150], [34, 176], [18, 196], [15, 204], [0, 204]], mat: "verre|#DCEBF2" });
  al("dedans", { f: "tour", profil: [[0, 3], [37, 3], [37, 128], [0, 128]], mat: "verre|#CFE4EE" });
  al("etiquette", { f: "tour", profil: [[39.4, 34], [39.8, 34], [39.8, 122], [39.4, 122]], mat: "papier|#F2F4F4" });
  al("filet", { f: "tour", profil: [[40, 44], [40.2, 44], [40.2, 56], [40, 56]], mat: "papier|#2F78B7" });
  al("bouchon", { f: "tour", profil: [[0, 200], [17, 200], [17, 222], [15, 224], [0, 224]], mat: "plastique|#2F78B7" });
  el("chiffons", { f: "objet", b: "chiffon", sur: "so", en: [O - 40, 640, 496], ech: 0.55 });

  // ------------------------------------------------------------ la porte d'entrée : l'encadrement, le vantail, le jour dessous
  function m(n, u0, u1, v0, v1, w, ep, mat, plus) { return el(n, Object.assign({ f: "boite", sur: "fa", en: [(u0 + u1) / 2, (v0 + v1) / 2, w], l: u1 - u0, h: v1 - v0, ep: ep, mat: mat }, plus || {})); }
  m("hug", 560, 588, 0, 2085, -110, 110, PVC); m("hud", 1422, 1450, 0, 2085, -110, 110, PVC); m("huh", 588, 1422, 2056, 2085, -110, 110, PVC);
  m("chg", 500, 566, 0, 2091, 0, 16, PVC, { r: 3 }); m("chd", 1444, 1510, 0, 2091, 0, 16, PVC, { r: 3 }); m("chh", 500, 1510, 2091, 2157, 0, 16, PVC, { r: 3 });
  el("porte", { f: "objet", b: "porte_panneaux_losange", debout: true, sur: "fa", en: [1005, 1034, -44] });
  m("fond_jour", 588, 1422, 0, 30, -100, 4, "lampe|#F2F7FA");
  el("seuil", { f: "boite", sur: "so", en: [1005, 905, 0], l: 832, h: 190, ep: 3, mat: "pierre|#B9B3A6" });

  // ------------------------------------------------------------ le banc de sciage et le bas de porte
  var UX = 2150;
  el("plateau", { f: "boite", sur: "so", en: [UX, 480, 688], l: 1180, h: 380, ep: 32, r: 3, mat: BOIS });
  [[-540, -150], [540, -150], [-540, 150], [540, 150]].forEach(function (q, i) { el("jambe" + i, { f: "boite", sur: "so", en: [UX + q[0], 480 + q[1], 0], l: 60, h: 60, ep: 688, r: 3, mat: BOIS }); });
  el("traverse", { f: "boite", sur: "so", en: [UX, 480, 180], l: 1020, h: 60, ep: 30, r: 3, mat: BOIS });
  el("bp_tout", { f: "objet", b: "bas_de_porte", long: 950, sur: "ban", en: [UX, 470, 0] });
  el("bp_long", { f: "objet", b: "bas_de_porte", long: 826, sur: "ban", en: [UX - 62, 470, 0], cache: true });
  el("bp_bout", { f: "objet", b: "bas_de_porte", long: 122, sur: "ban", en: [UX + 414, 470, 0], cache: true });
  el("bp", { f: "objet", b: "bas_de_porte", long: 826, debout: true, sur: "fa", en: [1005, 38, -4], cache: true });
  el("vis_pose", { f: "objet", b: "vis_inox", sur: "ban", en: [UX - 430, 340, 0] });
  var VI = [-370, -228, 0, 228, 370].map(function (u, i) { return el("vi" + i, { f: "vis", sur: "fa", en: [1005 + u, 62.5, 3], d: 6, long: 24 }); });

  function fenetre(a2, d2) { return g("changer", { quoi: VAN, penche: [0, a2, 0], duree: d2 }); }

  Film.definir("calfeutrer", {
    titre: "Calfeutrer portes et fenêtres",
    lieu: { sorte: "piece", sur: "fa", larg: 6800, prof: 2800, plafond: true, sans_plinthe: true, sol: "parquet|#B98F63", mur: MUR, supports: SUP },
    elements: E,
    etapes: [
      { titre: "Trouver les fuites", gestes: [
        g("cadre", { vers: [O + 700, 1400, 60], large: 1700, el: 6 }),
        g("attendre", { duree: 3, dit: "Un jour de vent, passe la main le long des joints." }),
        fenetre(84, 2),
        g("cadre", { sur: "mu", vers: [UBO + 40, 1010, 90], large: 420, az: -16, el: 20 }),
        g("poser", { quoi: "boule", de: [30, -20, 180], duree: 1.8, dit: "Pose une boulette de pâte à modeler dans la feuillure, puis ferme." }),
        g("attendre", { duree: 1.6 }),
        g("cadre", { vers: [O + 700, 1400, 60], large: 1500, el: 6 }),
        fenetre(0, 2),
        g("attendre", { duree: 1 }),
        g("montrer", { quoi: "ecrasee", de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "boule", alpha: 0, duree: 0.05 }),
        fenetre(84, 2),
        g("cadre", { sur: "mu", vers: [UBO + 40, 1010, 90], large: 420, az: -16, el: 24 }),
        g("attendre", { duree: 2 }),
        g("retirer", { quoi: "ecrasee", vers: [-60, 40, 160], duree: 1 }),
        g("cadre", { sur: "tab", vers: [O + 470, 740, 20], large: 330, el: 30 }),
        g("poser", { quoi: "mesuree", de: [-60, 60, 30], duree: 0.9 }),
        g("tenir", { avec: "metre", sur: "tab", en: [O + 560, 740, 2], duree: 3, dit: "Mesure la boulette écrasée." }),
        g("attendre", { duree: 0.6 })
      ] },
      { titre: "Nettoyer", gestes: [
        g("cadre", { sur: "mu", vers: [O + 440, 1560, 60], large: 700, az: -16, el: 4 }),
        g("retirer", { quoi: JU.slice(1, 3), vers: [-60, -120, 260], duree: 1.2, dit: "Retire l'ancien joint et ses restes de colle." }),
        g("changer", { quoi: JU.slice(0, 1).concat(JU.slice(3)), pos: [0, -80, 160], alpha: 0, duree: 1.4 }),
        g("gratter", { avec: "grattoir", quoi: "colle", retire: true, sens: "v", larg: 60 }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [O + 200, 1080, 140], large: 1100, el: 12 }),
        g("changer", { quoi: ALC, pos: [150, 100, 300], duree: 1.4, dit: "Dégraisse à l'alcool ménager et laisse sécher." }),
        g("changer", { quoi: ALC, pos: [0, 0, 0], duree: 1.4 }),
        g("cadre", { sur: "mu", vers: [O + 440, 1560, 60], large: 700, az: -16, el: 4 }),
        g("essuyer", { avec: "chiffon", quoi: "gras", sens: "v", passes: 1 }),
        g("attendre", { duree: 2.4 })
      ] },
      { titre: "Coller le joint", gestes: [
        g("cadre", { sur: "mu", vers: [O + 440, 1780, 60], large: 560, az: -16, el: 0 }),
        g("montrer", { quoi: "adhesif", de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: JN[0], part: 1, duree: 6, dit: "Colle sans étirer, en appuyant au fur et à mesure." }),
        g("couper", { avec: "cutter", sur: "mu", pts: [[O + 350, 1986, 52], [O + 308, 1986, 52]], duree: 2.4, dit: "Coupe à angle droit, un côté à la fois." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { sur: "mu", vers: [O + 660, 1500, 60], large: 1300, az: -16, el: 6 }),
        g("changer", { quoi: JN[1], part: 1, duree: 2.4 }),
        g("changer", { quoi: JN[2], part: 1, duree: 2.4 }),
        g("changer", { quoi: JN[3], part: 1, duree: 2.4 }),
        fenetre(0, 2.4),
        g("attendre", { duree: 3, dit: "Ferme la fenêtre et vérifie." })
      ] },
      { titre: "Fixer le bas de porte", gestes: [
        g("cadre", { vers: [1040, 900, 60], large: 2300, el: 6 }),
        g("attendre", { duree: 3, dit: "Porte entre deux pièces : pas de bas de porte, laisse passer l'air de la ventilation." }),
        g("cadre", { vers: [1020, 200, 40], large: 1050, el: 6 }),
        g("tenir", { avec: "metre", en: [1005, 240, 4], long: 830, angle: 0, duree: 2.4, dit: "Recoupe à la largeur de la porte." }),
        g("cadre", { sur: "ban", vers: [UX + 300, 460, 40], large: 640, el: 30 }),
        g("tracer", { sur: "ban", pts: [[UX + 351, 432, 74], [UX + 351, 500, 74]], duree: 1.2 }),
        g("couper", { avec: "scie_metaux", sur: "ban", pts: [[UX + 351, 470, 74], [UX + 351, 472, 4]], angle: 90, duree: 4 }),
        g("attendre", { duree: 0.2 }),
        g("montrer", { quoi: ["bp_long", "bp_bout"], ensemble: true, de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "bp_tout", alpha: 0, duree: 0.05 }),
        g("changer", { quoi: "bp_bout", pos: [70, -30, 0], duree: 1 }),
        g("retirer", { quoi: "bp_long", vers: [-260, -160, 160], duree: 1.4 }),
        g("cadre", { vers: [1020, 110, 40], large: 1000, el: 7 }),
        g("poser", { quoi: "bp", de: [120, 60, 300], duree: 2, dit: "Positionne-le porte fermée, les poils au ras du sol." }),
        g("cadre", { vers: [860, 70, 60], large: 640, az: -46, el: 14 }),
        g("visser", { quoi: VI, avec: "visseuse", duree: 1.6, dit: "Visse ou colle." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [1020, 300, 40], large: 1200, el: 7 }),
        g("attendre", { duree: 2.4 })
      ] }
    ]
  });
})();
