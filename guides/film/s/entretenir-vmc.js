// Film du tutoriel « Entretenir sa VMC » : la bouche de la cuisine, celle de la salle de bains, la fenêtre du séjour. Le scénario est fabriqué par un petit programme. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, X0 = 1300, D = 200, UB = -1900, VB = 2230, PL = 900;   // le décalage du logement dans la pièce (la lumière vient de la gauche) ; l'épaisseur du mur devant le fond ; la place de la bouche ; la hauteur du plan de travail
  var MUR = "mur|#E6E0D2", VERT = "mur|#C3CEC6", PVC = "laque|#F4F3EF", BLANC = "plastique|#F3F1EA", GRAS = "plastique|#B7AD93", POUSSIERE = "mat|#8B857A", PAPIER = "papier|#EAD9A2", NOIR = "mat|#211E1A", INOX = "inox|#C6C6C1";
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }
  function el(n, e) { E[n] = e; return n; }
  // Le fond et le sol, décalés (mu, so) ; le mur côté pièce (fa) ; le plan de travail (plan)
  var SUP = {
    mu: { o: [X0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-20, 4] },
    so: { o: [X0, -1000, 0], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-20, 30] },
    fa: { o: [X0, -D, 0], u: [1, 0, 0], v: [0, 0, 1], main: [0.34, -0.94], vue: [-20, -4] },
    plan: { o: [X0, -1000, PL], u: [1, 0, 0], v: [0, 1, 0], main: [0.3, -0.954], vue: [-20, 40] }
  };

  // ------------------------------------------------------------ les murs : la cuisine à gauche, le séjour à droite, une cloison entre les deux
  [[-5800, 436, 0, 2500], [436, 1150, 0, 2500], [1150, 2150, 0, 1000], [1150, 2150, 2150, 2500], [2150, 3200, 0, 2500]].forEach(function (c, i) {
    el("mur" + i, { f: "boite", sur: "mu", en: [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, 0], l: c[1] - c[0], h: c[3] - c[2], ep: D, mat: i ? MUR : VERT });
  });
  el("cloison", { f: "boite", sur: "so", en: [436, 200, 0], l: 72, h: 1200, ep: 2500, mat: MUR, ombre: false });
  el("plinthe", { f: "boite", sur: "fa", en: [1836, 40, 0], l: 2728, h: 80, ep: 12, mat: PVC });

  // ------------------------------------------------------------ le tableau : la VMC a son disjoncteur
  el("coffret", { f: "boite", sur: "fa", en: [-2780, 1500], l: 400, h: 280, ep: 30, r: 10, mat: "plastique|#F3F2EE" });
  [-2865, -2847, -2829, -2793, -2775].forEach(function (u, i) { el("d" + i, { f: "objet", b: "disjoncteur_modulaire", debout: true, sur: "fa", en: [u, 1500, 30] }); });
  el("disj", { f: "objet", b: "disjoncteur_modulaire", debout: true, sur: "fa", en: [-2811, 1500, 30] });
  el("disj_bas", { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], sur: "fa", en: [-2829, 1500, 30], cache: true });
  el("liste", { f: "objet", b: "etiquettes", k: 0, tourne: [0, 0, 20], sur: "fa", en: [-2670, 1500, 30] });

  // ------------------------------------------------------------ une bouche ronde : collerette, trois rayons, cône central, son étiquette
  function bouche(p, sur, u, v, o) {
    var l = [];
    function b(n, e) { e.sur = sur; if (o.w) { e.en[2] = (e.en[2] || 0) + o.w; if (e.pts) e.pts.forEach(function (q) { q[2] += o.w; }); } e.pivot = [u - e.en[0], v - e.en[1], (o.w || 0) - (e.en[2] || 0)]; l.push(el(p + n, e)); return p + n; }
    function coque(n, r, mat) {
      b("col" + n, { f: "tour", en: [u, v, 0], mat: mat, profil: [[62 + r, 0], [84 + r, 0], [85.5 + r, 3], [84 + r, 8 + r], [74, 12 + r], [62, 15 + r], [57, 15 + r], [53 - r, 11], [52 - r, 0]] });
      b("cen" + n, { f: "tour", en: [u, v, 0], mat: mat, profil: [[0, 31 + r], [16, 31 + r], [30, 28 + r], [40, 23 + r], [44 + r, 17], [40, 13], [20, 11], [7, 10], [7, 0]] });
    }
    [30, 150, 270].forEach(function (a, i) { b("r" + i, { f: "boite", en: [u + 30 * Math.cos(a * Math.PI / 180), v + 30 * Math.sin(a * Math.PI / 180), 1], l: 46, h: 5, ep: 6, a: a, mat: o.sale === 1 ? GRAS : BLANC }); });
    if (o.sale !== 1) coque("", 0, BLANC);
    var S0 = l.length;
    if (o.sale) {
      coque("s", o.sale === 1 ? 0 : 0.5, GRAS);
      [[-58, 38, 6], [-66, 30, 4], [-70, 12, 5], [20, 68, 7], [29, 66, 4], [48, 50, 5], [66, -22, 6], [62, -32, 4], [-34, 62, 5], [-44, 55, 3], [57, 28, 4], [-62, -24, 5], [8, 74, 4]].forEach(function (q, i) { b("p" + i, { f: "pate", fait: true, en: [u + q[0], v + q[1], 12], d: q[2] * 1.6, ep: 5, bosse: 0.16, mat: POUSSIERE }); });
      [[14, 12, 6], [20, 5, 4], [-18, -6, 5], [-6, 20, 4], [3, -14, 4], [-20, 8, 3]].forEach(function (q, i) { b("q" + i, { f: "pate", fait: true, en: [u + q[0], v + q[1], 29.5], d: q[2] * 1.5, ep: 3.4, bosse: 0.16, mat: POUSSIERE }); });
    }
    var S1 = l.length;
    b("etq", { f: "boite", en: [u, v - 72, 13], l: 56, h: 20, ep: 0.4, mat: PAPIER });
    // un griffonnage : le nom de la pièce, puis la position de la partie centrale (rien de lisible)
    b("nom", { f: "trait", fait: !!o.ecrit, en: [u - 8, v - 69, 13.5], l: 1.2, pts: [[-28, -71], [-26, -66], [-23, -71], [-21, -66], [-19, -70], [-15, -67], [-12, -70], [-9, -67], [-6, -70], [-2, -67], [1, -70], [5, -68], [10, -69]].map(function (q) { return [u + q[0], v + q[1], 13.5]; }) });
    b("rep", { f: "trait", fait: !!o.ecrit, en: [u + 2, v - 77, 13.5], l: 1.2, pts: [[-26, -77], [-6, -77], [-6, -74.5], [-6, -79.5], [-6, -77], [20, -77]].map(function (q) { return [u + q[0], v + q[1], 13.5]; }) });
    return { tout: l, sale: l.slice(S0, S1), corps: l.slice(0, S1), etq: l.slice(S1) };
  }
  var BW = bouche("w", "fa", UB, VB, { sale: 1 });                                        // au mur, sale
  var BP = bouche("s", "plan", -560, 400, { sale: 2, ecrit: true, w: -300 });          // à laver ; rangée dans le caisson jusqu'à son tour
  var BC = bouche("c", "fa", UB, VB, { ecrit: true, w: -120 });                        // remontée, propre ; rangée dans l'épaisseur du mur
  // L'entrée de la gaine derrière elle
  el("trou", { f: "trou", sur: "fa", en: [UB, VB, 0.2], d: 124 });
  el("manchette", { f: "tour", sur: "fa", en: [UB, VB, 0], mat: "acier|#A9ADB0", profil: [[58, 0.4], [58, 1.6], [64, 1.8], [64, 0.4]] });
  var POUS = [[-42, -36, 13], [-34, -43, 14], [-24, -48, 15], [-12, -51, 16], [0, -52, 17], [12, -51, 15], [23, -47, 16], [34, -41, 13], [43, -33, 11], [-50, -24, 9], [-54, -10, 7], [51, -20, 8], [54, 4, 6], [-16, -40, 10], [6, -41, 11], [26, -36, 9], [-30, -32, 8]].map(function (q, i) { return el("pg" + i, { f: "pate", fait: true, sur: "fa", en: [UB + q[0], VB + q[1], 0.6], d: q[2] * 1.15, ep: 7, bosse: 0.18, mat: POUSSIERE }); });
  el("escabeau", { f: "objet", b: "escabeau_scan", sur: "so", en: [UB, 320] });
  el("aspi", { f: "objet", b: "aspirateur_main", sur: "so", en: [UB + 560, 230] });
  // La feuille de papier de l'essai
  el("feuille", { f: "boite", sur: "fa", en: [UB, VB - 96, 32], l: 210, h: 297, ep: 0.6, mat: "papier|#FCFBF7", pivot: [0, 90, 0] });

  // ------------------------------------------------------------ le plan de travail, la crédence, ce qu'il faut pour laver
  el("caisson", { f: "boite", sur: "so", en: [-430, 515, 0], l: 1640, h: 560, ep: PL - 38, mat: "laque|#DDE0DB" });
  el("plateau", { f: "boite", sur: "so", en: [-430, 495, PL - 38], l: 1656, h: 610, ep: 38, r: 3, mat: "chene" });
  [-980, -430, 120].forEach(function (u, i) { el("porte" + i, { f: "boite", sur: "so", en: [u, 226, 90], l: 540, h: 20, ep: 760, r: 2, mat: "laque|#E8EAE5" }); el("bouton" + i, { f: "tube", sur: "so", en: [u, 200, 0], pts: [[u - 60, 204, 800], [u + 60, 204, 800]], d: 10, mat: INOX }); });
  el("credence", { f: "grille", sur: "fa", en: [-430, 1132, 0], l: 200, h: 150, nu: 8, nv: 3, ep: 7, joint: 3, mat: "ceramique|#EEF1EE", fait: true });
  el("seau", { f: "objet", b: "seau", sur: "plan", en: [-900, 470] });
  el("eau", { f: "disque", sur: "plan", en: [-900, 470, 168], d: 252, ep: 3, mat: "verre|#9CCBDD" });
  var MOUSSE = [[-70, 30, 74], [-40, 80, 66], [14, 92, 60], [58, 66, 64], [90, 14, 58], [84, -44, 62], [36, -86, 66], [-24, -92, 58], [-78, -52, 66], [-98, -8, 46], [-52, -2, 40], [48, 34, 36], [2, 56, 44], [50, -50, 34]].map(function (q, i) { return el("mo" + i, { f: "pate", sur: "plan", en: [-900 + q[0], 470 + q[1], 170], d: q[2], ep: 15, bosse: 0.12, mat: "mat|#F6F9F8" }); });
  el("vaisselle", { f: "objet", b: "liquide_vaisselle", k: 0, sur: "plan", en: [-680, 660], pivot: [0, 0, 200] });
  el("filet", { f: "jet", sur: "plan", en: [-860, 480, 0], pts: [[-826, 480, 372], [-838, 480, 366], [-850, 480, 300], [-854, 480, 172]], d: 9, mat: "laque|#59B92E" });
  el("chiffons", { f: "objet", b: "chiffon", sur: "plan", en: [-240, 600], ech: 0.7 });
  // Là où passent l'éponge et le chiffon (surfaces de passage, rien ne s'y dépose)
  el("passe", { f: "zone", sur: "plan", en: [-560, 400, 32], l: 170, h: 170 });
  // La seconde bouche, hygroréglable, de la salle de bains : jamais dans l'eau
  var BH = [], UH = -160, VH = 400;
  function h(n, e) { e.sur = "plan"; e.en[2] -= 300; BH.push(el("h" + n, e)); }
  h("fond", { f: "boite", en: [UH, VH, 0], l: 190, h: 170, ep: 12, r: 5, mat: BLANC });
  h("cadre_h", { f: "boite", en: [UH, VH + 57, 12], l: 150, h: 20, ep: 20, r: 4, mat: BLANC }); h("cadre_b", { f: "boite", en: [UH, VH - 57, 12], l: 150, h: 20, ep: 20, r: 4, mat: BLANC });
  h("cadre_g", { f: "boite", en: [UH - 65, VH, 12], l: 20, h: 96, ep: 20, r: 4, mat: BLANC }); h("cadre_d", { f: "boite", en: [UH + 65, VH, 12], l: 20, h: 96, ep: 20, r: 4, mat: BLANC });
  h("noir", { f: "boite", en: [UH, VH, 12], l: 112, h: 96, ep: 1, mat: NOIR });
  [-38, -23, -8, 7, 22, 37].forEach(function (v, i) { h("lame" + i, { f: "boite", en: [UH, VH + v, 13], l: 112, h: 8, ep: 15, r: 2, mat: BLANC }); });
  h("etq", { f: "boite", en: [UH, VH - 57, 32], l: 60, h: 17, ep: 0.4, mat: PAPIER });
  el("hnom", { f: "trait", fait: true, sur: "plan", en: [UH, VH - 56, 32.4 - 300], l: 1.2, pts: [[-22, -58], [-19, -53], [-16, -58], [-12, -54], [-9, -57], [-5, -54], [-1, -57], [3, -54], [8, -57], [12, -55], [20, -56]].map(function (q) { return [UH + q[0], VH + q[1], 32.4 - 300]; }) }); BH.push("hnom");
  el("h_sale", { f: "zone", fait: true, sur: "plan", en: [UH, VH, 32.6 - 300], l: 150, h: 134, opacite: 0.5, mat: POUSSIERE }); BH.push("h_sale");

  // ------------------------------------------------------------ la fenêtre du séjour et son entrée d'air
  function cadre4(pre, c, w, ep, lg) {
    [["g", c[0] + lg / 2, (c[2] + c[3]) / 2, lg, c[3] - c[2]], ["d", c[1] - lg / 2, (c[2] + c[3]) / 2, lg, c[3] - c[2]], ["b", (c[0] + c[1]) / 2, c[2] + lg / 2, c[1] - c[0] - 2 * lg, lg], ["h", (c[0] + c[1]) / 2, c[3] - lg / 2, c[1] - c[0] - 2 * lg, lg]]
      .forEach(function (q) { el(pre + q[0], { f: "boite", sur: "mu", en: [q[1], q[2], w], l: q[3], h: q[4], ep: ep, mat: PVC }); });
  }
  el("jour", { f: "boite", sur: "mu", en: [1650, 1575, 0], l: 1000, h: 1150, ep: 6, mat: "mat|#D3E4EE" });
  cadre4("do", [1150, 2150, 1000, 2150], 30, 70, 50); cadre4("va", [1194, 2106, 1044, 2106], 50, 68, 78);
  el("vitre", { f: "boite", sur: "mu", en: [1650, 1575, 78], l: 768, h: 918, ep: 10, mat: "verre|#DDEAEF" });
  el("poi1", { f: "boite", sur: "mu", en: [1233, 1540, 118], l: 32, h: 72, ep: 11, r: 5, mat: BLANC });
  el("poi2", { f: "objet", b: "carre", k: 1, sur: "mu", en: [1233, 1540, 128], tourne: [90, 0, 12], ech: 0.8, ancre: [0.094, 0.5, 0], a: -90 });
  el("appui", { f: "boite", sur: "mu", en: [1650, 988, 60], l: 1060, h: 28, ep: 180, r: 4, mat: PVC });
  var UE = 1650, VE = 2067, WE = 118;   // l'entrée d'air, sur la traverse haute
  el("ea_fond", { f: "boite", sur: "mu", en: [UE, VE, WE], l: 400, h: 44, ep: 6, r: 2, mat: PVC });
  el("ea_noir", { f: "boite", sur: "mu", en: [UE, VE + 1, WE + 6], l: 372, h: 28, ep: 1, mat: NOIR });
  el("ea_haut", { f: "boite", sur: "mu", en: [UE, VE + 18, WE + 6], l: 392, h: 8, ep: 24, r: 3, mat: PVC }); el("ea_bas", { f: "boite", sur: "mu", en: [UE, VE - 17, WE + 6], l: 392, h: 10, ep: 24, r: 3, mat: PVC });
  el("ea_g", { f: "boite", sur: "mu", en: [UE - 191, VE, WE + 6], l: 10, h: 44, ep: 24, r: 3, mat: PVC }); el("ea_d", { f: "boite", sur: "mu", en: [UE + 191, VE, WE + 6], l: 10, h: 44, ep: 24, r: 3, mat: PVC });
  el("ea_lames", { f: "grille", sur: "mu", en: [UE, VE + 1, WE + 7], l: 4.5, h: 27, nu: 27, nv: 1, ep: 20, joint: 9, mat: PVC, fait: true });
  el("ea_sale", { f: "zone", fait: true, sur: "mu", en: [UE, VE, WE + 30.4], l: 386, h: 42, opacite: 0.72, mat: POUSSIERE });
  var FL = [[-150, 14, 16], [-96, -4, 13], [-40, 9, 18], [12, -8, 14], [66, 10, 15], [118, -2, 18], [162, 8, 12]].map(function (q, i) { return el("fl" + i, { f: "pate", fait: true, sur: "mu", en: [UE + q[0], VE + q[1], WE + 28], d: q[2], ep: 6, bosse: 0.16, mat: POUSSIERE }); });
  el("aspi2", { f: "objet", b: "aspirateur_main", sur: "so", en: [2280, 420], cache: true });
  el("escabeau2", { f: "objet", b: "escabeau_scan", sur: "so", en: [1500, 320], cache: true });

  Film.definir("entretenir-vmc", {
    titre: "Entretenir sa VMC",
    lieu: { sorte: "piece", sur: "fa", larg: 9000, prof: 3200, plafond: true, sans_plinthe: true, sol: "carrelage|#B9B4AA", mur: MUR, supports: SUP },
    elements: E,
    etapes: [
      { titre: "Retirer les bouches", gestes: [
        g("cadre", { vers: [-2300, 1500, 100], large: 2300, el: 4 }),
        g("poser", { quoi: "escabeau", de: [300, -400, 0], duree: 1.6 }),
        g("cadre", { vers: [-2790, 1490, 60], large: 420, el: 8 }),
        g("attendre", { duree: 1.6, dit: "Coupe le disjoncteur de la VMC." }),
        g("montrer", { quoi: "disj_bas", de: [0, 0, 0], duree: 0.05 }),
        g("changer", { quoi: "disj", alpha: 0, duree: 0.7 }),
        g("attendre", { duree: 1 }),
        g("cadre", { vers: [UB, VB - 14, 20], large: 300 }),
        g("poser", { quoi: "wetq", de: [40, -60, 160], duree: 1.4, dit: "Numérote chaque bouche avec le nom de la pièce." }),
        g("tracer", { quoi: "wnom", duree: 2.6 }),
        g("tracer", { quoi: "wrep", duree: 2.2, dit: "Note la position de la partie centrale : elle règle le débit." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { vers: [UB, VB - 20, 40], large: 420 }),
        g("changer", { quoi: BW.tout, penche: [0, 0, 55], pos: [0, 0, 26], duree: 3.4, dit: "Tire en tournant doucement." }),
        g("changer", { quoi: BW.tout, pos: [180, -460, 330], duree: 2 }),
        g("changer", { quoi: BW.tout, pos: [0, 0, -120], duree: 0.01 }),
        g("attendre", { duree: 1.4 })
      ] },
      { titre: "Laver", gestes: [
        g("cadre", { sur: "plan", vers: [-700, 440, 90], large: 860 }),
        g("changer", { quoi: BP.tout, pos: [-160, -160, 560], duree: 0.01 }),
        g("changer", { quoi: BP.tout, pos: [0, 0, 300], duree: 1.2 }),
        g("changer", { quoi: "vaisselle", pos: [-52, -180, 190], duree: 1.2 }),
        g("changer", { quoi: "vaisselle", penche: [0, -112, 0], duree: 0.9 }),
        g("couler", { quoi: "filet", duree: 2.4, nappe: MOUSSE }),
        g("changer", { quoi: "vaisselle", penche: [0, 0, 0], pos: [0, 0, 0], duree: 1.4 }),
        g("changer", { quoi: BP.tout, pos: [-160, 50, 630], duree: 1.2, dit: "Trempe dans l'eau chaude savonneuse et frotte." }),
        g("cadre", { sur: "plan", vers: [-820, 450, 170], large: 560, el: 52 }),
        g("changer", { quoi: BP.tout, pos: [-340, 70, 428], duree: 1.8 }),
        g("attendre", { duree: 1.8 }),
        g("changer", { quoi: BP.tout, pos: [-300, 40, 630], duree: 1.2 }),
        g("cadre", { sur: "plan", vers: [-560, 410, 40], large: 480 }),
        g("changer", { quoi: BP.tout, pos: [0, 0, 300], duree: 1.2 }),
        g("essuyer", { avec: "eponge", quoi: "passe", forme: "cercles", passes: 1 }),
        g("changer", { quoi: BP.sale, alpha: 0.02, duree: 1.4 }),
        g("attendre", { duree: 0.6 }),
        g("changer", { quoi: "chiffons", alpha: 0, duree: 0.2 }),
        g("essuyer", { avec: "chiffon", quoi: "passe", forme: "cercles", passes: 1, dit: "Sèche complètement." }),
        g("attendre", { duree: 0.2 }),
        g("cadre", { sur: "plan", vers: [UH, VH + 10, 30], large: 460 }),
        g("changer", { quoi: BH, pos: [160, -160, 500], duree: 0.01 }),
        g("changer", { quoi: BH, pos: [0, 0, 300], duree: 1.2 }),
        g("attendre", { duree: 0.6, dit: "Bouche hygroréglable ou électrique : chiffon à peine humide, jamais de trempage." }),
        g("essuyer", { avec: "chiffon", quoi: "h_sale", retire: true, sens: "u" }),
        g("attendre", { duree: 2.6 }),
        g("cadre", { vers: [UB + 200, 1250, 300], large: 2200, el: 4 }),
        g("attendre", { duree: 3, dit: "Aspire l'entrée de gaine sans rien enfoncer." }),
        g("cadre", { vers: [UB, VB, 10], large: 300 }),
        g("changer", { quoi: POUS, pos: [40, -60, 90], alpha: 0, duree: 2.6 }),
        g("attendre", { duree: 1.4 })
      ] },
      { titre: "Nettoyer les entrées d'air", gestes: [
        g("cadre", { vers: [1650, 1500, -60], large: 1900, el: 4 }),
        g("poser", { quoi: ["escabeau2", "aspi2"], ensemble: true, de: [300, -400, 0], duree: 1.4, dit: "Repère les grilles en haut des fenêtres des pièces de vie." }),
        g("attendre", { duree: 2.6 }),
        g("cadre", { sur: "mu", vers: [UE, VE - 20, WE + 20], large: 460, az: -18, el: -4 }),
        g("attendre", { duree: 0.8, dit: "Aspire et essuie." }),
        g("changer", { quoi: FL, pos: [50, -80, 110], alpha: 0, duree: 2.4 }),
        g("essuyer", { avec: "chiffon", quoi: "ea_sale", retire: true, sens: "u" }),
        g("attendre", { duree: 4, dit: "Ne les bouche jamais." }),
        g("cadre", { sur: "fa", vers: [UE - 150, 1450], large: 3000, az: -8, el: -3 }), g("attendre", { duree: 2 })   // on recule avant de changer de pièce : sinon la vue traverse la cloison
      ] },
      { titre: "Remonter et tester", gestes: [
        g("cadre", { vers: [UB, VB - 14, 20], large: 400 }),
        g("changer", { quoi: BC.tout, penche: [0, 0, 55], pos: [160, -420, 420], duree: 0.01 }),
        g("changer", { quoi: BC.tout, pos: [0, 0, 144], duree: 1.8, dit: "Remets chaque bouche à sa place, avec son réglage." }),
        g("changer", { quoi: BC.tout, penche: [0, 0, 0], pos: [0, 0, 120], duree: 2.4 }),
        g("attendre", { duree: 1 }),
        g("cadre", { vers: [-2790, 1490, 60], large: 420, el: 8 }),
        g("poser", { quoi: "disj", de: [0, 0, 0], duree: 0.05 }),
        g("attendre", { duree: 0.8, dit: "Rétablis le courant." }),
        g("changer", { quoi: "disj", alpha: 1, duree: 0.6 }),
        g("changer", { quoi: "disj_bas", alpha: 0, duree: 0.4 }),
        g("attendre", { duree: 1.6 }),
        g("cadre", { vers: [UB, VB - 70, 30], large: 520 }),
        g("poser", { quoi: "feuille", de: [160, -220, 260], jusqu: [0, 0, 40], duree: 1.8, dit: "Présente une feuille : elle doit tenir." }),
        g("changer", { quoi: "feuille", pos: [0, 0, 0], duree: 0.5 }),
        g("changer", { quoi: "feuille", penche: [-4, 0, 0], duree: 0.9 }),
        g("changer", { quoi: "feuille", penche: [0, 0, 0], duree: 0.9 }),
        g("attendre", { duree: 1.6 }),
        g("cadre", { vers: [-1900, 1600, 100], large: 1900, el: 2 }),
        g("attendre", { duree: 2.4 })
      ] }
    ]
  });
})();
