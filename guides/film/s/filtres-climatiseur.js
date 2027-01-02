// Film du tutoriel « Nettoyer les filtres d'un climatiseur » : l'unité murale et ses deux filtres, l'évier pour laver, puis dehors le tuyau d'évacuation. Le scénario est fabriqué par un petit programme. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, UX = -700, V0 = 2070, YS = -173;   // le milieu de l'unité, son dessous ; le milieu de sa bouche de soufflage
  var MUR = "mur|#C4CFD0", PVC = "laque|#F4F4F1", GRIS = "plastique|#C9CCCB", NOIR = "mat|#17191B", MAILLE = "mat|#39424A", POUSSIERE = "mat|#A39C90", INOX = "inox|#C9CCCE";
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function el(n, e) { E[n] = e; return n; }
  // Le mur (fa), le sol (so ; le mur à v = 1000), le plan de travail (plan), l'unité (un), la face inclinée de son soufflage (bas)
  var SUP = {
    fa: { o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-20, 8] },
    so: { o: [0, -1000, 0], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-20, 30] },
    plan: { o: [0, -1000, 900], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-18, 32] },
    un: { o: [UX, 0, V0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-20, 4] },
    bas: { o: [UX, YS, V0 + 27.5], u: [1, 0, 0], v: [0, -0.6416, 0.7671], main: [0.34, -0.94], vue: [-20, -8] },
    vo: { o: [UX, YS + 14.9, V0 + 3.4], u: [1, 0, 0], v: [0, -1, 0], main: [0.34, -0.94], vue: [-20, -8] }   // le volet ouvert, à plat devant la bouche
  };
  function b(n, sur, u, v, w, l, h, ep, mat, plus) { return el(n, Object.assign({ f: "boite", sur: sur, en: [u, v, w], l: l, h: h, ep: ep, mat: mat }, plus || {})); }

  // ------------------------------------------------------------ l'unité murale : le châssis, les ailettes, le bas et son volet, le capot
  b("chassis", "un", 0, 146, 0, 860, 284, 70, PVC);
  [-430, 430].forEach(function (u, i) { el("flanc" + i, { f: "profile", sur: "un", en: [u, 0, 0], l: 20, plein: true, coupe: [[0, 0], [0, 150], [55, 196], [240, 204], [278, 192], [294, 168], [294, 0]], mat: PVC }); });
  b("dessus", "un", 0, 289, 60, 840, 10, 110, PVC);
  b("fond_noir", "un", 0, 184, 70, 838, 200, 3, NOIR);
  el("ailettes", { f: "grille", sur: "un", en: [0, 184, 73], l: 1.8, h: 196, nu: 119, nv: 1, ep: 14, joint: 5.2, mat: "acier|#C4CACE", fait: true });
  b("rail_c", "un", 0, 184, 73, 14, 204, 34, PVC, { r: 2 }); b("rail_b", "un", 0, 80, 70, 838, 12, 44, PVC, { r: 2 }); b("rail_h", "un", 0, 281, 70, 838, 8, 34, PVC, { r: 2 });
  el("bloc_bas", { f: "profile", sur: "un", en: [0, 0, 0], l: 840, plein: true, coupe: [[0, 60], [0, 150], [55, 196], [76, 197], [76, 70]], mat: PVC });
  b("soufflage", "bas", 0, 0, 0, 770, 54, 0.8, NOIR);
  el("deflecteurs", { f: "grille", sur: "bas", en: [0, 0, 0.8], l: 3, h: 46, nu: 25, nv: 1, ep: 2.5, joint: 27, mat: "plastique|#53595D", fait: true });
  b("volet", "bas", 0, 0, 4, 772, 56, 5, PVC, { r: 2, pivot: [0, -28, 0], cache: true });
  b("volet_o", "vo", 0, 28, 0, 772, 56, 5, PVC, { r: 2 });
  el("capot", { f: "profile", sur: "un", en: [0, 0, 0], l: 878, ep: 5, coupe: [[66, 203], [70, 211], [180, 216], [240, 213], [276, 202], [298, 172]], mat: PVC, pivot: [0, 292, 172] });
  el("led", { f: "disque", sur: "un", en: [382, 65, 196.6], d: 7, ep: 1, mat: "lampe|#59D77A" });

  // ------------------------------------------------------------ un filtre : le cadre, la maille, la languette, la poussière ; debout dans l'unité, ou à plat
  function filtre(p, sur, u, v, w, cache, sale) {
    var T = [], D = [], M = [], L = 402, H = 194;   // le cadre, la poussière, la maille (elle paraît et disparaît par sa part)
    function m(n, e, l) { e.sur = sur; if (cache && !l) e.cache = true; e.pivot = [u - e.en[0], v - e.en[1], w - e.en[2]]; (l || T).push(el(p + n, e)); }
    function t(n, du, dv, l, h, ep, mat) { m(n, { f: "boite", en: [u + du, v + dv, w], l: l, h: h, ep: ep, mat: mat || GRIS, r: 1 }); }
    t("g", -L / 2 + 5, 0, 10, H, 5); t("d", L / 2 - 5, 0, 10, H, 5); t("b", 0, -H / 2 + 5, L - 20, 10, 5); t("h", 0, H / 2 - 5, L - 20, 10, 5);
    t("m1", -L / 6, 0, 5, H - 20, 4); t("m2", L / 6, 0, 5, H - 20, 4); t("m3", 0, 0, L - 20, 5, 4);
    t("lang", 0, -H / 2 - 5, 46, 14, 7, "plastique|#4E89B8");
    m("voile", { f: "boite", en: [u, v, w + 1.4], l: L - 18, h: H - 18, ep: 0.3, mat: "verre|#5E6B74" });
    m("fv", { f: "grille", en: [u, v, w + 1.2], l: 1.1, h: H - 18, nu: 48, nv: 1, ep: 1.1, joint: 6.9, r: 0.2, mat: MAILLE, fait: !cache }, M);
    m("fh", { f: "grille", en: [u, v, w + 1.2], l: L - 18, h: 1.1, nu: 1, nv: 22, ep: 1.1, joint: 6.9, r: 0.2, mat: MAILLE, fait: !cache }, M);
    if (sale) {
      m("pou", { f: "zone", en: [u, v, w + 5], l: L - 34, h: H - 34, ep: 0.6, opacite: 0.82, mat: POUSSIERE, fait: !cache }, D);
      [[-150, 40, 26], [-96, -52, 34], [-60, 30, 22], [-10, -30, 30], [40, 48, 28], [92, -20, 36], [140, 44, 24], [156, -56, 26], [-164, -46, 20], [10, 62, 20]].forEach(function (q, i) { m("p" + i, { f: "pate", en: [u + q[0], v + q[1], w + 5], d: q[2], ep: 3, bosse: 0.16, mat: "mat|#8E877B", fait: !cache }, D); });
    }
    return { cadre: T, maille: M, sale: D, tout: T.concat(M), ens: T.concat(M, D) };
  }
  var F0 = filtre("fa_", "un", -211, 184, 92, false, true), F1 = filtre("fb_", "un", 211, 184, 92, false, true);
  var FS = filtre("fs_", "so", 242, 190, 4, true, true), FT = filtre("ft_", "plan", 400, 750, 6, true, false);

  // ------------------------------------------------------------ le tableau, l'escabeau, l'aspirateur, le linge
  var OT = -1640;
  b("coffret", "fa", OT, 1450, 0, 400, 280, 30, "plastique|#F3F2EE", { r: 10 });
  [-85, -67, -49, -13, 5].forEach(function (u, i) { el("d" + i, { f: "objet", b: "disjoncteur_modulaire", debout: true, sur: "fa", en: [OT + u, 1450, 30] }); });
  el("disj", { f: "objet", b: "disjoncteur_modulaire", debout: true, sur: "fa", en: [OT - 31, 1450, 30] });
  el("disj_bas", { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], sur: "fa", en: [OT - 49, 1450, 30], cache: true });
  el("escabeau", { f: "objet", b: "escabeau_scan", sur: "so", en: [UX, 470], cache: true });
  el("aspi", { f: "objet", b: "aspirateur_main", sur: "so", en: [-100, 390], cache: true });
  b("linge_sol", "so", 242, 190, 0, 560, 330, 4, "tissu|#E6E1D3", { cache: true, r: 2 });

  // ------------------------------------------------------------ le plan de travail : caissons, évier à poser, mitigeur, seau, serviette
  b("caisson", "so", 800, 715, 0, 1330, 560, 862, "laque|#DDE0DB"); b("plateau", "so", 800, 695, 862, 1346, 610, 38, "chene", { r: 3 });
  [357, 800, 1243].forEach(function (u, i) { b("porte" + i, "so", u, 426, 90, 436, 20, 760, "laque|#E8EAE5", { r: 2 }); el("bouton" + i, { f: "tube", sur: "so", en: [u, 400, 0], pts: [[u - 60, 404, 800], [u + 60, 404, 800]], d: 10, mat: INOX }); });
  el("credence", { f: "grille", sur: "fa", en: [800, 1056, 0], l: 189, h: 150, nu: 7, nv: 2, ep: 7, joint: 3, mat: "ceramique|#EEF1EE", fait: true });
  var UE = 1215, VE = 690, CER = "ceramique|#FAFAF7";
  b("ev_fond", "plan", UE, VE, 0, 440, 420, 14, CER, { r: 4 }); b("ev_g", "plan", UE - 204, VE, 0, 32, 420, 150, CER, { r: 8 }); b("ev_d", "plan", UE + 204, VE, 0, 32, 420, 150, CER, { r: 8 });
  b("ev_av", "plan", UE, VE - 196, 0, 440, 28, 150, CER, { r: 8 }); b("ev_ar", "plan", UE, VE + 160, 0, 440, 100, 150, CER, { r: 8 });
  el("bonde", { f: "tour", sur: "plan", en: [UE, VE - 20, 14], profil: [[0, 1], [16, 1], [22, 3], [30, 2], [31, 0]], mat: INOX });
  el("mitigeur", { f: "objet", b: "mitigeur", k: 5, sur: "plan", en: [UE, VE + 112, 150], tourne: [0, 0, -45], metal: 0.6 });
  var US = 830, VS = 660;
  el("seau", { f: "objet", b: "seau", sur: "plan", en: [US, VS] });
  el("eau", { f: "disque", sur: "plan", en: [US, VS, 168], d: 252, ep: 3, mat: "verre|#9CCBDD" });
  var MOUSSE = [[-70, 30, 74], [-40, 80, 66], [14, 92, 60], [58, 66, 64], [90, 14, 58], [84, -44, 62], [36, -86, 66], [-24, -92, 58], [-78, -52, 66], [-98, -8, 46], [-52, -2, 40], [48, 34, 36], [2, 56, 44], [50, -50, 34]].map(function (q, i) { return el("mo" + i, { f: "pate", sur: "plan", en: [US + q[0], VS + q[1], 170], d: q[2], ep: 15, bosse: 0.12, mat: "mat|#F6F9F8" }); });
  el("vaisselle", { f: "objet", b: "liquide_vaisselle", k: 0, sur: "plan", en: [US + 40, VS + 230], pivot: [0, 0, 200] });
  el("filet", { f: "jet", sur: "plan", en: [US, VS, 0], pts: [[US + 34, VS + 10, 372], [US + 22, VS + 10, 366], [US + 10, VS + 10, 300], [US + 6, VS + 10, 172]], d: 9, mat: "laque|#59B92E" });
  el("jet_eau", { f: "jet", sur: "plan", en: [UE, VE, 0], pts: [[UE, VE + 34, 232], [UE, VE + 34, 160], [UE, VE + 32, 60], [UE, VE + 30, 16]], d: 13 });
  b("serviette", "plan", 400, 642, 0, 480, 440, 5, "tissu|#7FA6B8", { r: 2, cache: true });
  el("chiffons", { f: "objet", b: "chiffon", sur: "plan", en: [230, 930], ech: 0.5 });
  el("passe_f", { f: "zone", sur: "plan", en: [UE, 640, 156], l: 340, h: 150 });
  el("passe_u", { f: "zone", sur: "un", en: [-120, 182, 218], l: 560, h: 150 });
  el("passe_b", { f: "zone", sur: "bas", en: [-100, 0, 10], l: 620, h: 50 });
  var GOU = [[-130, 40], [-70, -50], [-20, 60], [60, -20], [110, 50], [150, -60], [-160, -20], [20, -70]].map(function (q, i) { return el("go" + i, { f: "pate", sur: "plan", en: [400 + q[0], 540 + q[1], 12], d: 15, ep: 4, bosse: 0.3, mat: "verre|#FFFFFF" }); });

  // ------------------------------------------------------------ au mur : la télécommande dans son support, la feuille du suivi
  var UT = 600, VT = 1420;
  b("t_socle", "fa", UT, VT - 34, 0, 62, 90, 24, GRIS, { r: 6 });
  b("t_corps", "fa", UT, VT, 6, 52, 158, 20, PVC, { r: 9 });
  b("t_ecran", "fa", UT, VT + 42, 26, 40, 46, 0.6, "mat|#6E7B78", { r: 0.2 });
  b("t_allume", "fa", UT, VT + 42, 26.7, 38, 44, 0.5, "lampe|#CDEBDF");
  el("t_marche", { f: "disque", sur: "fa", en: [UT, VT + 2, 25], d: 17, ep: 3.4, mat: "plastique|#E4572E" });
  el("t_touches", { f: "grille", sur: "fa", en: [UT, VT - 34, 25.6], l: 10, h: 7, nu: 3, nv: 3, ep: 2, joint: 5, mat: "plastique|#AEB6B8", fait: true });
  b("suivi", "fa", UT + 220, VT + 10, 0, 150, 210, 0.6, "papier|#FCFBF7");
  [[-60, 92], [60, 92]].forEach(function (q, i) { el("punaise" + i, { f: "disque", sur: "fa", en: [UT + 220 + q[0], VT + 10 + q[1], 0.6], d: 12, ep: 5, mat: "plastique|#D8432F" }); });
  // un griffonnage : la date du nettoyage (rien de lisible)
  var ug = UT + 162, vg = VT + 50;
  el("date", { f: "trait", sur: "fa", pts: [[ug, vg, 1], [ug + 8, vg + 13, 1], [ug + 14, vg - 2, 1], [ug + 24, vg + 10, 1], [ug + 30, vg - 3, 1], [ug + 42, vg + 9, 1], [ug + 50, vg, 1], [ug + 64, vg + 11, 1], [ug + 72, vg - 2, 1], [ug + 86, vg + 8, 1], [ug + 96, vg + 1, 1]], l: 2, mat: "mat|#33383F" });

  // ------------------------------------------------------------ la goulotte, le mur de la façade, puis dehors : l'unité extérieure et le tuyau d'évacuation
  b("plinthe", "fa", -950, 40, 0, 4900, 80, 12, PVC, { r: 2 });
  b("goulotte", "fa", (UX + 440 + 1500) / 2, V0 + 40, 0, 1500 - UX - 440, 76, 60, PVC, { r: 5 });
  b("facade", "so", 1600, 690, 0, 200, 620, 2500, "enduit|#D9CEB8");
  b("dehors", "fa", 2560, 1250, 0, 1720, 2500, 8, "enduit|#D9CEB8");
  b("graviers", "so", 2560, 200, 0, 1720, 1600, 14, "gravier|#B3ABA0");
  var UD = 1960;
  b("goul_d", "fa", UD, 1640, 8, 80, 1700, 60, PVC, { r: 5 });
  el("evac", { f: "tube", sur: "fa", en: [UD, 780, 0], pts: [[UD - 16, 800, 38], [UD - 16, 420, 38], [UD - 16, 300, 44], [UD - 4, 236, 66]], d: 20, mat: "plastique|#E9EAE6" });
  [[14, 26], [30, 40]].forEach(function (q, i) { el("liaison" + i, { f: "tube", sur: "fa", en: [UD, 780, 0], pts: [[UD + q[0], 800, 38], [UD + q[0], 470 - q[1], 40], [UD + 70 + q[0], 330 - q[1], 90], [2170, 300 - q[1], 200]], d: 22, mat: "mat|#2B2D2E" }); });
  el("collier", { f: "boite", sur: "fa", en: [UD - 16, 470, 8], l: 34, h: 16, ep: 44, r: 3, mat: "plastique|#C9CCCB" });
  // l'unité extérieure, sur ses deux cales
  [2230, 2690].forEach(function (u, i) { b("cale" + i, "so", u, 740, 14, 90, 330, 70, "beton|#A9A69E", { r: 3 }); });
  b("ext", "so", 2460, 740, 84, 780, 290, 560, "metalpeint|#E9E8E2", { r: 8 });
  SUP.ex = { o: [2380, -405, 364], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-14, 8] };
  el("ex_trou", { f: "disque", sur: "ex", en: [0, 0, 0], d: 430, ep: 1, mat: NOIR });
  [0, 60, 120].forEach(function (a, i) { b("ex_pale" + i, "ex", 0, 0, 1, 380, 84, 3, "plastique|#4A5054", { a: a, r: 1.4 }); });
  el("ex_moyeu", { f: "tour", sur: "ex", en: [0, 0, 4], profil: [[0, 14], [34, 12], [46, 4], [48, 0]], mat: "plastique|#33383B" });
  [70, 120, 170, 214].forEach(function (r, i) { var p = []; for (var k = 0; k <= 32; k++) p.push([r * Math.cos(k * Math.PI / 16), r * Math.sin(k * Math.PI / 16), 22]); el("ex_c" + i, { f: "tube", sur: "ex", en: [0, 0, 0], pts: p, d: 5, mat: "metalpeint|#D9D8D2" }); });
  [0, 45, 90, 135].forEach(function (a, i) { b("ex_r" + i, "ex", 0, 0, 18, 432, 5, 5, "metalpeint|#D9D8D2", { a: a, r: 1 }); });
  b("ex_joue", "ex", 300, 0, 0, 120, 480, 6, "metalpeint|#DEDDD6", { r: 3 });
  el("goutte", { f: "jet", sur: "fa", en: [UD, 100, 0], pts: [[UD - 2, 230, 70], [UD, 180, 74], [UD, 100, 76], [UD, 16, 76]], d: 9 });
  el("flaque", { f: "zone", sur: "so", en: [UD, 920, 14.6], l: 150, h: 110, ep: 0.6, rond: true, opacite: 0.5, mat: "verre|#7E8C92" });

  // La maille, la poussière : là ou plus là, d'un coup
  function part(quoi, p, d) { return g("changer", { quoi: quoi, part: p, duree: d || 0.05 }); }
  function capot(a, d, plus) { return g("changer", Object.assign({ quoi: "capot", penche: [a, 0, 0], duree: d }, plus || {})); }

  Film.definir("filtres-climatiseur", {
    titre: "Nettoyer les filtres d'un climatiseur",
    lieu: { sorte: "piece", sur: "fa", larg: 6800, prof: 4200, plafond: true, sans_plinthe: true, sol: "parquet|#C09A70", mur: MUR, supports: SUP },
    elements: E,
    etapes: [
      { titre: "Couper et ouvrir", gestes: [
        g("cadre", { vers: [UX + 260, 1700, 60], large: 2300, el: 2 }),
        part(F0.maille.concat(F1.maille), 60),
        g("attendre", { duree: 2 }),
        g("cadre", { vers: [UT + 10, VT, 30], large: 300 }),
        g("changer", { quoi: "t_marche", pos: [0, 0, -2], duree: 0.5, dit: "Arrête le climatiseur à la télécommande." }),
        g("changer", { quoi: ["t_allume", "led"], alpha: 0.01, duree: 0.2 }),
        g("changer", { quoi: "t_marche", pos: [0, 0, 0], duree: 0.4 }),
        g("attendre", { duree: 1.6 }),
        g("montrer", { quoi: "volet", de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "volet", penche: [50, 0, 0], duree: 0.05 }), g("changer", { quoi: "volet_o", alpha: 0, duree: 0.05 }),
        g("cadre", { sur: "un", vers: [60, 90, 120], large: 900, el: -6 }),
        g("changer", { quoi: "volet", penche: [0, 0, 0], duree: 2 }),
        g("cadre", { vers: ["disj", 0, 0, 80], large: 260 }),
        g("attendre", { duree: 1.6, dit: "Coupe son disjoncteur au tableau." }),
        g("montrer", { quoi: "disj_bas", de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "disj", alpha: 0, duree: 0.9 }),
        g("attendre", { duree: 1.2 }),
        g("cadre", { vers: [UX + 40, 1500, 200], large: 2300, el: 4 }),
        g("poser", { quoi: "escabeau", de: [300, -400, 0], duree: 1.6 }),
        g("cadre", { sur: "un", vers: [0, 160, 160], large: 1300, el: 2 }),
        capot(-76, 3, { dit: "Soulève le capot avant des deux mains, jusqu'au cran." }),
        g("attendre", { duree: 1.6 })
      ] },
      { titre: "Sortir les filtres", gestes: [
        g("cadre", { sur: "un", vers: [-40, 150, 120], large: 960, el: 0 }),
        g("attendre", { duree: 3.4, dit: "Prends une photo des filtres en place." }),
        g("cadre", { sur: "un", vers: [-180, 110, 120], large: 640, el: 0 }),
        g("changer", { quoi: F0.ens, pos: [0, 6, 16], duree: 0.9, dit: "Décroche chaque filtre, puis tire-le vers le bas, sans le plier." }),
        g("changer", { quoi: F0.ens, pos: [0, 0, 116], duree: 1 }),
        g("changer", { quoi: F0.ens, pos: [0, -170, 130], duree: 2 }),
        g("changer", { quoi: F0.ens, pos: [0, -190, 260], penche: [-82, 0, 0], duree: 1.8, dit: "Sors-le à plat : la poussière tombe facilement." }),
        g("attendre", { duree: 1.4 }),
        g("changer", { quoi: F0.ens, pos: [-760, -380, 420], duree: 1.6 }),
        part(F0.maille, 0), g("changer", { quoi: F0.ens, pos: [0, 0, -260], penche: [0, 0, 0], alpha: 0.01, duree: 0.05 }),
        g("cadre", { sur: "un", vers: [80, 110, 120], large: 820, el: 0 }),
        g("changer", { quoi: F1.ens, pos: [0, 4, 116], duree: 1 }),
        g("changer", { quoi: F1.ens, pos: [0, -170, 130], duree: 1.6 }),
        g("changer", { quoi: F1.ens, pos: [0, -190, 260], penche: [-82, 0, 0], duree: 1.6 }),
        g("changer", { quoi: F1.ens, pos: [860, -380, 420], duree: 1.6 }),
        part(F1.maille, 0), g("changer", { quoi: F1.ens, pos: [0, 0, -260], penche: [0, 0, 0], alpha: 0.01, duree: 0.05 }),
        g("montrer", { quoi: ["linge_sol", "aspi"].concat(FS.cadre), ensemble: true, de: [0, 0, 0], duree: 0.05 }),
        part(FS.maille, 60), part(FS.sale, 1),
        g("attendre", { duree: 1 })
      ] },
      { titre: "Nettoyer", gestes: [
        g("cadre", { sur: "so", vers: [130, 250, 120], large: 1000, el: 36 }),
        g("attendre", { duree: 1 }),
        g("changer", { quoi: "aspi", pos: [36, 0, 0], duree: 1.2, dit: "Aspire la poussière, du côté où elle s'est déposée." }),
        g("changer", { quoi: FS.sale, alpha: 0.01, duree: 2.6 }),
        g("changer", { quoi: "aspi", pos: [-60, 0, 0], duree: 1.2 }),
        g("attendre", { duree: 1 }),
        g("cadre", { sur: "plan", vers: [US + 40, VS + 20, 190], large: 760 }),
        g("changer", { quoi: "vaisselle", pos: [28, -220, 190], duree: 1.2 }),
        g("changer", { quoi: "vaisselle", penche: [0, -112, 0], duree: 0.9 }),
        g("couler", { quoi: "filet", duree: 2.2, nappe: MOUSSE }),
        g("changer", { quoi: "vaisselle", penche: [0, 0, 0], pos: [0, 0, 0], duree: 1.4 }),
        g("cadre", { sur: "plan", vers: [UE, 660, 130], large: 760 }),
        g("changer", { quoi: FS.tout, pos: [UE - 242, 450, 1048], duree: 0.05 }),
        g("attendre", { duree: 0.6, dit: "Lave à l'eau tiède savonneuse, sans frotter fort." }),
        g("essuyer", { avec: "eponge", quoi: "passe_f", forme: "cercles", passes: 1, depose: false }),
        g("attendre", { duree: 0.2 }),
        g("couler", { quoi: "jet_eau", duree: 3.4, dit: "Rince, puis secoue doucement." }),
        g("cadre", { sur: "un", vers: [-60, 150, 160], large: 1000, el: 0 }),
        capot(0, 1.6),
        g("essuyer", { avec: "chiffon", quoi: "passe_u", sens: "h", passes: 1, depose: false, dit: "Passe un chiffon sec sur le capot et sur la grille. N'asperge jamais l'appareil." }),
        g("essuyer", { avec: "chiffon", quoi: "passe_b", sens: "h", passes: 1, depose: false }),
        g("montrer", { quoi: ["serviette"].concat(FT.cadre), ensemble: true, de: [0, 0, 0], duree: 0.05 }),
        part(FT.maille, 60), part(GOU, 1),
        g("changer", { quoi: FS.tout, pos: [158, 350, 904], duree: 0.05 }),
        g("attendre", { duree: 0.4 })
      ] },
      { titre: "Sécher et remonter", gestes: [
        g("cadre", { sur: "plan", vers: [430, 650, 30], large: 780, el: 40 }),
        g("attendre", { duree: 1.6, dit: "Laisse sécher à l'ombre, à plat." }),
        part(GOU, 0, 3),
        g("attendre", { duree: 2.4, dit: "Touche la maille des deux côtés : elle doit être sèche." }),
        g("cadre", { sur: "un", vers: [-20, 130, 130], large: 960, el: 0 }),
        g("changer", { quoi: FS.cadre.concat(FT.cadre), alpha: 0, duree: 0.05 }), part(FS.maille.concat(FT.maille), 0),
        capot(-76, 2),
        g("changer", { quoi: F0.tout, pos: [-860, -260, 260], penche: [0, 0, 0], alpha: 1, duree: 0.05 }),
        part(F0.maille, 60),
        g("changer", { quoi: F0.tout, pos: [0, -170, 130], duree: 1.8, dit: "Glisse chaque filtre dans ses rails, dans le même sens." }),
        g("changer", { quoi: F0.tout, pos: [0, 4, 116], duree: 1.6 }),
        g("changer", { quoi: F0.tout, pos: [0, 0, 0], duree: 1 }),
        g("changer", { quoi: F1.tout, pos: [860, -260, 260], penche: [0, 0, 0], alpha: 1, duree: 0.05 }),
        part(F1.maille, 60),
        g("changer", { quoi: F1.tout, pos: [0, -170, 130], duree: 1.8 }),
        g("changer", { quoi: F1.tout, pos: [0, 4, 116], duree: 1.4 }),
        g("changer", { quoi: F1.tout, pos: [0, 0, 0], duree: 0.8 }),
        capot(0, 2.4, { dit: "Referme le capot jusqu'au clic, des deux côtés." }),
        g("attendre", { duree: 1.8 })
      ] },
      { titre: "Vérifier l'évacuation", gestes: [
        g("cadre", { vers: ["disj", 0, 0, 80], large: 260 }),
        g("poser", { quoi: "disj", de: [0, 0, 0], duree: 0.05, dit: "Remets le disjoncteur, puis lance le froid." }),
        g("changer", { quoi: "disj", alpha: 1, duree: 0.6 }),
        g("changer", { quoi: "disj_bas", alpha: 0, duree: 0.6 }),
        g("attendre", { duree: 0.8 }),
        g("cadre", { vers: [UT + 10, VT, 30], large: 300 }),
        g("changer", { quoi: "t_marche", pos: [0, 0, -2], duree: 0.5 }),
        g("changer", { quoi: ["t_allume", "led"], alpha: 1, duree: 0.2 }),
        g("changer", { quoi: "t_marche", pos: [0, 0, 0], duree: 0.4 }),
        g("attendre", { duree: 0.8 }),
        g("cadre", { sur: "un", vers: [40, 60, 140], large: 760, el: -20 }),
        g("changer", { quoi: "volet", penche: [50, 0, 0], duree: 2, dit: "Écoute : pas de claquement, pas de frottement." }),
        g("attendre", { duree: 3, dit: "Au bout de dix minutes, regarde sous l'unité et au bout du tuyau d'évacuation." }),
        g("cadre", { vers: [2150, 420, 160], large: 1300, az: 6, el: 8 }),
        g("changer", { quoi: ["escabeau", "aspi", "linge_sol", "serviette"], alpha: 0, duree: 0.05 }),
        g("attendre", { duree: 1 }),
        g("cadre", { vers: [2010, 200, 110], large: 560, az: 2, el: 10 }),
        g("couler", { quoi: "goutte", duree: 3.4, nappe: "flaque" }),
        g("couler", { quoi: "goutte", duree: 2.4 }),
        g("cadre", { vers: [700, 1300, 60], large: 2200, el: 4 }),
        g("cadre", { vers: [UT + 215, VT + 30, 10], large: 280 }),
        g("suivre", { quoi: "date", avec: "crayon", dit: "Note la date du nettoyage." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [UX + 260, 1700, 60], large: 2300, el: 2 }),
        g("attendre", { duree: 1.6 })
      ] }
    ]
  });
})();
