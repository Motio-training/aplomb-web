// Film du tutoriel « Poser un sol vinyle clipsé ». Langage : docs/films-tutoriels.md. La pièce fait 2,11 m sur 1,38 m ; des lames
// de 1220 × 180 × 5, huit rangées, la première et la dernière recoupées à 144. Le plan se calcule ici, les gestes suivent.
(function () {
  var TONS = ["chene|#B59A78", "chene|#AB8F6D", "chene|#BDA383"], G = -1050, HAUT = 994, BANC = [-300, -760, 120];
  // Les rangées : d'où part chaque lame (depuis le mur de gauche) et sa longueur. Petits joints décalés d'au moins 34 cm.
  var A = [1220, 880], B = [340, 1220, 540], C = [680, 1220, 200], D = [1020, 1080], RANGS = [A, B, C, D, B, C, D, B], E = {}, R = [];
  RANGS.forEach(function (r, i) {
    var h = i === 0 || i === 7 ? 144 : 180, v = i === 0 ? HAUT - 72 : HAUT - 144 - 180 * (i - 1) - h / 2, u = G; R[i] = [];
    r.forEach(function (l, j) {
      var n = "r" + (i + 1) + "abc"[j]; E[n] = { f: "boite", sur: "sol", en: [u + l / 2, v, 0], l: l - 0.6, h: h - 0.6, ep: 5, r: 0.6, mat: TONS[(i * 2 + j) % 3], pivot: [0, h / 2, 0], cache: true };
      u += l; R[i].push(n);
    });
  });
  function vers(n, u, v, w) { var e = E[n].en; return [u - e[0], v - e[1], (w || 0) - (e[2] || 0)]; }   // de sa place à un autre endroit
  // Une lame qui se clipse : présentée en biais, poussée dans la rainure, rabattue.
  function clip(n, dit) {
    return [{ g: "changer", quoi: n, penche: [-17, 0, 0], duree: 0.01 }, { g: "poser", quoi: n, de: [0, -90, 200], jusqu: [0, -10, 6], duree: 1.6, dit: dit }, { g: "changer", quoi: n, pos: [0, 0, 4], duree: 0.6 }, { g: "changer", quoi: n, pos: [0, 0, 0], penche: [0, 0, 0], duree: 0.8 }];
  }
  function rond(u, v, a, b) { var p = [], i; for (i = 0; i <= 28; i++) p.push([Math.round(u + a * Math.cos(i / 28 * 6.2832)), Math.round(v + b * Math.sin(i / 28 * 6.2832)), 0.4]); return p; }
  var SURB = [-300, -760], uT = 985 + SURB[0] - E.r3c.en[0], vT = 580 + SURB[1] - E.r3c.en[1];
  function ajouter(o) { Object.keys(o).forEach(function (k) { E[k] = o[k]; }); }
  ajouter({
    // Les murs : le fond et la droite entiers, la gauche et le devant coupés bas pour voir le sol. La porte est devant, à gauche.
    mur_droit: { f: "boite", en: [1296, 1250, 0], l: 480, h: 2500, ep: 1380, mat: "mur|#D8DAD3" },
    mur_gauche: { f: "boite", sur: "sol", en: [-1096, 310, 0], l: 80, h: 1380, ep: 150, mat: "mur|#D8DAD3" },
    mur_avant_d: { f: "boite", sur: "sol", en: [513, -430, 0], l: 1086, h: 100, ep: 150, mat: "mur|#D8DAD3" },
    mur_avant_g: { f: "boite", sur: "sol", en: [-993, -430, 0], l: 286, h: 100, ep: 150, mat: "mur|#D8DAD3" },
    montant_g: { f: "boite", sur: "sol", en: [-820, -430, 6], l: 60, h: 112, ep: 430, r: 3, mat: "resineux|#D9B98A" },
    montant_d: { f: "boite", sur: "sol", en: [-60, -430, 6], l: 60, h: 112, ep: 430, r: 3, mat: "resineux|#D9B98A" },
    pied_g: { f: "boite", sur: "sol", en: [-820, -430, 0], l: 60, h: 112, ep: 6, mat: "resineux|#D9B98A" },
    pied_d: { f: "boite", sur: "sol", en: [-60, -430, 0], l: 60, h: 112, ep: 6, mat: "resineux|#D9B98A" },
    tuyau: { f: "tube", sur: "sol", en: [985, 580, 0], pts: [[985, 580, 0], [985, 580, 320]], d: 16, mat: "laiton|#C98A4B" },
    vieille_plinthe: { f: "boite", en: [0, 40, 0], l: 2110, h: 80, ep: 14, r: 3, mat: "resineux|#8C6A48" },
    // Les paquets fermés, à plat
    paquet1: { f: "boite", sur: "sol", en: [-80, 640, 0], l: 1240, h: 196, ep: 52, r: 2, mat: "papier|#C9A46E", cache: true },
    paquet2: { f: "boite", sur: "sol", en: [-80, 400, 0], l: 1240, h: 196, ep: 52, r: 2, mat: "papier|#C9A46E", cache: true },
    paquet3: { f: "boite", sur: "sol", en: [-80, 160, 0], l: 1240, h: 196, ep: 52, r: 2, mat: "papier|#C9A46E", cache: true },
    photo1: { f: "boite", sur: "sol", en: [310, 640, 52], l: 300, h: 150, ep: 0.6, mat: TONS[0], cache: true },
    photo2: { f: "boite", sur: "sol", en: [310, 400, 52], l: 300, h: 150, ep: 0.6, mat: TONS[0], cache: true },
    photo3: { f: "boite", sur: "sol", en: [310, 160, 52], l: 300, h: 150, ep: 0.6, mat: TONS[0], cache: true },
    // L'ancien carrelage : un creux, un joint vide, un éclat, de la poussière
    carreaux: { f: "grille", sur: "sol", en: [0, -350, -8.6], l: 296, h: 296, joint: 4, nu: 12, nv: 9, ep: 9, mat: "gres|#D8D1C2", fait: true },
    rond_creux: { f: "trait", sur: "sol", en: [420, 560, 0.4], pts: rond(420, 560, 150, 110), l: 5 },
    joint_creux: { f: "boite", sur: "sol", en: [-450, 400, 0], l: 892, h: 10, ep: 0.5, mat: "beton|#3E3A35" },
    eclat: { f: "pate", sur: "sol", en: [-560, 180, 0.2], d: 46, mat: "beton|#55514B", fait: true },
    enduit_joint: { f: "zone", sur: "sol", en: [-450, 400, 0.6], l: 900, h: 60, ep: 0.4, mat: "enduit|#B7B2A6", plein: true },
    enduit_eclat: { f: "zone", sur: "sol", en: [-560, 180, 0.6], l: 90, h: 80, ep: 0.4, mat: "enduit|#B7B2A6", plein: true },
    poussiere: { f: "zone", sur: "sol", en: [-430, 300, 1.2], l: 900, h: 420, mat: "mat|#EDEAE2", opacite: 0.4, fait: true, cache: true },
    // Le plan de pose, au crayon
    ligne1: { f: "trait", sur: "sol", en: [0, 850, 0.4], pts: [[-1050, 850, 0.4], [1050, 850, 0.4]], l: 4 },
    ligne8: { f: "trait", sur: "sol", en: [0, -230, 0.4], pts: [[-1050, -230, 0.4], [1050, -230, 0.4]], l: 4 },
    // Le poste de coupe, dans le couloir
    chevron_g: { f: "boite", sur: "sol", en: [-760, -760, 0], l: 70, h: 260, ep: 120, mat: "resineux" },
    chevron_d: { f: "boite", sur: "sol", en: [-40, -760, 0], l: 70, h: 260, ep: 120, mat: "resineux" },
    src1: { f: "boite", sur: "sol", en: [BANC[0], -742, 120], l: 1220, h: 144, ep: 5, r: 0.6, mat: E.r1a.mat, cache: true },
    languette: { f: "boite", sur: "sol", en: [BANC[0], -832, 120], l: 1220, h: 36, ep: 5, r: 0.6, mat: E.r1a.mat, cache: true },
    src2: { f: "boite", sur: "sol", en: [BANC[0] - 170, -760, 120], l: 880, h: 180, ep: 5, r: 0.4, mat: E.r1b.mat, cache: true },
    chute2: { f: "boite", sur: "sol", en: [140, -760, 120], l: 340, h: 180, ep: 5, r: 0.4, mat: E.r1b.mat, pivot: [-170, 0, 0], cache: true },
    trait2: { f: "trait", sur: "sol", en: [-30, -760, 125.3], pts: [[-30, -670, 125.3], [-30, -850, 125.3]], l: 2 },
    // Les cales de dilatation
    cale_f1: { f: "objet", b: "cales_parquet", k: 0, sur: "sol", tourne: [90, 0, 0], en: [-900, 997, 0], cache: true },
    cale_f2: { f: "objet", b: "cales_parquet", k: 1, sur: "sol", tourne: [90, 0, 0], en: [-500, 997, 0], cache: true },
    cale_f3: { f: "objet", b: "cales_parquet", k: 2, sur: "sol", tourne: [90, 0, 0], en: [-100, 997, 0], cache: true },
    cale_f4: { f: "objet", b: "cales_parquet", k: 3, sur: "sol", tourne: [90, 0, 0], en: [300, 997, 0], cache: true },
    cale_f5: { f: "objet", b: "cales_parquet", k: 1, sur: "sol", tourne: [90, 0, 0], en: [700, 997, 0], cache: true },
    cale_g1: { f: "objet", b: "cales_parquet", k: 4, sur: "sol", tourne: [90, 0, 90], en: [-1053, 910, 0], cache: true },
    cale_d1: { f: "objet", b: "cales_parquet", k: 5, sur: "sol", tourne: [90, 0, 90], en: [1053, 910, 0], cache: true },
    fil: { f: "boite", sur: "sol", en: [0, 846, 6], l: 2100, h: 3, ep: 2, mat: "laque|#2E6FD0" },
    chute_frappe: { f: "boite", sur: "sol", en: [533, 760, 0], l: 44, h: 150, ep: 5, r: 0.6, mat: TONS[1], cache: true },
    // La lame du tuyau : son trou, la fente jusqu'au bord, le petit morceau
    trou3: { f: "trou", sur: "sol", en: [985, 580, 5.1], d: 36, cache: true },
    fente3: { f: "boite", sur: "sol", en: [1017, 580, 5], l: 64, h: 36, ep: 0.3, mat: "beton|#8F8A7F", cache: true },
    morceau3: { f: "boite", sur: "sol", en: [1023, 580, 5.4], l: 52, h: 35, ep: 0.5, r: 0.2, mat: E.r3c.mat, cache: true },
    banc3: { f: "boite", sur: "sol", en: [SURB[0], SURB[1], 120], l: 200, h: 180, ep: 5, r: 0.6, mat: E.r3c.mat, cache: true },
    banc3_trou: { f: "trou", sur: "sol", en: [uT, vT, 125.1], d: 36, cache: true },
    banc3_fente: { f: "boite", sur: "sol", en: [uT + 32, vT, 125], l: 64, h: 36, ep: 0.3, mat: "beton|#5F5B54", cache: true },
    banc3_bout: { f: "boite", sur: "sol", en: [uT + 38, vT, 125], l: 52, h: 35, ep: 0.4, r: 0.2, mat: E.r3c.mat, cache: true },
    chevron_m: { f: "boite", sur: "sol", en: [SURB[0], SURB[1], 0], l: 70, h: 260, ep: 120, mat: "resineux" },
    rosace: { f: "tour", sur: "sol", en: [985, 580, 5], profil: [[8.6, 0], [8.6, 11], [13, 11.5], [20, 9], [27, 4.5], [30, 0]], mat: "chrome", cache: true },
    chute_guide: { f: "boite", sur: "sol", en: [-60, -540, 0], l: 260, h: 105, ep: 5, r: 0.6, mat: TONS[2], cache: true },
    // La dernière rangée, recoupée
    src8: { f: "boite", sur: "sol", en: [BANC[0], -742, 120], l: 1220, h: 144, ep: 5, r: 0.6, mat: E.r8b.mat, cache: true },
    bande8: { f: "boite", sur: "sol", en: [BANC[0], -832, 120], l: 1220, h: 36, ep: 5, r: 0.6, mat: E.r8b.mat, cache: true },
    // Les plinthes et la barre de seuil
    pl_fond: { f: "boite", en: [0, 47, 0], l: 2110, h: 80, ep: 13, r: 2, mat: "laque|#F4F2EC", cache: true },
    pl_droite: { f: "boite", sur: "sol", en: [1049.5, 310, 7], l: 13, h: 1380, ep: 80, r: 2, mat: "laque|#F4F2EC", cache: true },
    pl_gauche: { f: "boite", sur: "sol", en: [-1049.5, 310, 7], l: 13, h: 1380, ep: 80, r: 2, mat: "laque|#F4F2EC", cache: true },
    pl_avant: { f: "boite", sur: "sol", en: [513, -373.5, 7], l: 1086, h: 13, ep: 80, r: 2, mat: "laque|#F4F2EC", cache: true },
    seuil: { f: "objet", b: "barre_seuil", sur: "sol", tourne: [0, 0, -23.7], ech: 1.04, en: [-440, -400, 5], cache: true },
    vs1: { f: "vis", sur: "sol", en: [-690, -407, 10], d: 4, long: 25 },
    vs2: { f: "vis", sur: "sol", en: [-190, -407, 10], d: 4, long: 25 },
    // Dans le couloir, à droite
    rouleau_sc: { f: "objet", b: "sous_couche", sur: "sol", en: [1330, -1000] },
    aspirateur: { f: "objet", b: "aspirateur_main", sur: "sol", ech: 0.9, en: [960, -760] }
  });
  var PAQ = ["paquet1", "photo1", "paquet2", "photo2", "paquet3", "photo3"], CALES = ["cale_f1", "cale_f2", "cale_f3", "cale_f4", "cale_f5", "cale_g1"], T3 = ["r3c", "trou3", "fente3"];
  Film.definir("sol-vinyle-clipse", {
    titre: "Poser un sol vinyle clipsé",
    lieu: { sorte: "piece", sur: "mur", mur: "mur|#E2E3DC", sol: "beton|#6E6A62", sans_plinthe: true, prof: 2700,
      supports: { bout: { o: [0, -1000, 0], u: [0, 1, 0], v: [0, 0, 1] }, devant: { o: [0, -1486, 0], u: [1, 0, 0], v: [0, 0, 1] } } },
    elements: E,
    etapes: [
      { titre: "Acclimater les lames", gestes: [
        { g: "cadre", sur: "sol", vers: [0, 150, 0], large: 3000 },
        { g: "attendre", duree: 0.8 },
        { g: "poser", quoi: PAQ.slice(0, 2), ensemble: true, de: [300, -1300, 320], duree: 2.2, dit: "Pose les paquets à plat au milieu de la pièce, sans les empiler haut." },
        { g: "poser", quoi: PAQ.slice(2, 4), ensemble: true, de: [300, -1100, 320], duree: 1.8 },
        { g: "poser", quoi: PAQ.slice(4), ensemble: true, de: [300, -900, 320], duree: 1.6 },
        { g: "cadre", sur: "sol", vers: [60, 380, 40], large: 1400 },
        { g: "attendre", duree: 3, dit: "Règle le chauffage à la température où tu vis, entre 18 et 25 °C." },
        { g: "attendre", duree: 3, dit: "Compare les numéros de lot : ils doivent être identiques." }
      ] },
      { titre: "Contrôler et nettoyer le sol", gestes: [
        { g: "cadre", sur: "sol", vers: [0, 250, 0], large: 2700 },
        { g: "retirer", quoi: PAQ, ensemble: true, vers: [300, -1200, 320], duree: 1.4 },
        { g: "cadre", sur: "sol", vers: [0, 420, 0], large: 2300 },
        { g: "retirer", quoi: "vieille_plinthe", vers: [0, 60, 260], duree: 1.4, dit: "Dépose les anciennes plinthes et rabote le bas des portes si besoin." },
        { g: "controler", avec: "regle", sur: "sol", en: [0, 420, 0], angle: 24, duree: 2.4, dit: "Fais tourner la règle de 2 m et entoure au crayon les creux de plus de 3 mm." },
        { g: "controler", avec: "regle", sur: "sol", en: [60, 440, 0], angle: -20, duree: 2 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", sur: "sol", vers: [420, 540, 0], large: 900 },
        { g: "tracer", quoi: "rond_creux", duree: 3 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", sur: "sol", vers: [-430, 320, 0], large: 1000 },
        { g: "etaler", quoi: "enduit_joint", avec: "couteau", sens: "u", passes: 1, larg: 70, dit: "Remplis les joints creux et les éclats à l'enduit de sol, puis ponce les bavures." },
        { g: "etaler", quoi: "enduit_eclat", avec: "couteau", sens: "u", passes: 1, larg: 90 },
        { g: "poncer", quoi: "enduit_joint", passes: 1, tours: 1, sens: "u" },
        { g: "montrer", quoi: "poussiere", de: [0, 0, 0], duree: 0.05 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", sur: "sol", vers: [-250, 150, 100], large: 1900 },
        { g: "changer", quoi: "aspirateur", pos: [-700, 660, 0], duree: 1.8, dit: "Aspire deux fois, puis passe la main à plat." },
        { g: "changer", quoi: "aspirateur", pos: [-1300, 1020, 0], duree: 1.4 },
        { g: "retirer", quoi: "poussiere", vers: [0, 0, 1], duree: 0.05 },
        { g: "changer", quoi: "aspirateur", pos: [0, 0, 0], duree: 1.6 }
      ] },
      { titre: "Préparer le plan de pose", gestes: [
        { g: "cadre", sur: "sol", vers: [0, 300, 0], large: 2300 },
        { g: "controler", avec: "metre", sur: "sol", en: [-700, 310, 0], angle: -90, long: 1360, duree: 2.6, dit: "Mesure la largeur en trois endroits et garde la plus petite." },
        { g: "controler", avec: "metre", sur: "sol", en: [0, 310, 0], angle: -90, long: 1360, duree: 1.6 },
        { g: "controler", avec: "metre", sur: "sol", en: [700, 310, 0], angle: -90, long: 1360, duree: 1.6 },
        { g: "attendre", duree: 0.2 },
        { g: "tracer", quoi: "ligne1", duree: 3, dit: "Retire deux fois le jeu du bord, puis divise par la largeur d'une lame. Si le reste est petit, recoupe la première rangée." },
        { g: "tracer", quoi: "ligne8", duree: 3 },
        { g: "attendre", duree: 0.2 },
        { g: "poser", quoi: ["r4a", "r5b", "r6b"], de: [0, -900, 300], duree: 1.2, dit: "Ouvre trois paquets et mélange les lames, pour ne pas aligner deux motifs pareils." },
        { g: "attendre", duree: 1.6 },
        { g: "retirer", quoi: ["r4a", "r5b", "r6b"], ensemble: true, vers: [0, -900, 300], duree: 1 }
      ] },
      { titre: "Poser la première rangée", gestes: [
        { g: "cadre", sur: "sol", vers: [-250, -760, 120], large: 1500 },
        { g: "poser", quoi: ["src1", "languette"], ensemble: true, de: [0, 0, 220], duree: 1 },
        { g: "couper", avec: "cutter", sur: "sol", pts: [[-900, -814, 126], [300, -814, 126]], duree: 4, dit: "Coupe la languette du côté du mur, si la notice le demande." },
        { g: "retirer", quoi: "languette", vers: [0, -60, -60], duree: 0.7 },
        { g: "retirer", quoi: "src1", vers: [0, 200, 320], duree: 0.8 },
        { g: "cadre", sur: "sol", vers: [-150, 800, 0], large: 2000 },
        { g: "poser", quoi: "r1a", de: [0, -500, 300], duree: 1.6 },
        { g: "poser", quoi: CALES, ensemble: true, chacun: 0.25, de: [0, -40, 140], duree: 1.2, dit: "Pose les cales de 6 mm tous les 40 cm, et à chaque bout." },
        { g: "cadre", sur: "sol", vers: [-100, -760, 120], large: 1300 },
        { g: "poser", quoi: ["src2", "chute2"], ensemble: true, de: [0, 0, 220], duree: 1 },
        { g: "controler", avec: "equerre", sur: "sol", en: [-30, -760, 125], duree: 1.6, dit: "Pour couper : mesure, trace à l'équerre, entaille au cutter, plie, finis le dessous." },
        { g: "tracer", quoi: "trait2", duree: 1.4 },
        { g: "couper", avec: "cutter", sur: "sol", pts: [[-30, -668, 125], [-30, -852, 125]], duree: 2.6 },
        { g: "attendre", duree: 0.2 },
        { g: "changer", quoi: "chute2", penche: [0, 19, 0], duree: 1.2 },
        { g: "attendre", duree: 0.5 },
        { g: "retirer", quoi: "trait2", vers: [0, 0, 0.1], duree: 0.05 },
        { g: "changer", quoi: "chute2", pos: [150, 0, -40], duree: 0.8, dit: "Garde la chute si elle mesure plus de 30 cm : elle commence la rangée suivante." },
        { g: "retirer", quoi: "src2", vers: [0, 200, 320], duree: 0.9 },
        { g: "cadre", sur: "sol", vers: [200, 800, 0], large: 2000 },
        { g: "poser", quoi: "r1b", de: [0, -500, 300], jusqu: [14, 0, 0], duree: 1.6, dit: "Clipse les lames bout à bout, en vérifiant l'alignement avec une règle ou un cordeau." },
        { g: "changer", quoi: "r1b", pos: [0, 0, 0], duree: 0.5 },
        { g: "poser", quoi: "cale_d1", de: [0, -40, 140], duree: 0.7 },
        { g: "controler", avec: "cordeau", sur: "sol", en: [-1000, 838, 6], duree: 2.6, voyant: "fil" },
        { g: "attendre", duree: 0.2 }
      ] },
      { titre: "Clipser les rangées", gestes: [
        { g: "retirer", quoi: "chute2", vers: [0, 200, 320], duree: 0.6 },
        { g: "cadre", sur: "sol", vers: [-500, 760, 0], large: 1300 }
      ].concat(clip("r2a", "Commence par la chute de la rangée précédente, 30 cm au moins."), clip("r2b", "Présente la lame en biais, pousse, rabats."), [
        { g: "cadre", sur: "sol", vers: [470, 740, 0], large: 760 },
        { g: "poser", quoi: "chute_frappe", de: [60, 0, 120], duree: 0.8, dit: "Ferme le petit côté sans taper sur le clip : une chute de lame reçoit le coup à sa place." },
        { g: "frapper", avec: "maillet", sur: "bout", en: [760, 9, 556], coups: 3 },
        { g: "attendre", duree: 0.2 },
        { g: "retirer", quoi: "chute_frappe", vers: [60, 0, 160], duree: 0.6 },
        { g: "cadre", sur: "sol", vers: [0, 640, 0], large: 2200 }
      ], clip("r2c"), clip("r3a", "Décale les petits joints d'au moins 30 cm d'une rangée à l'autre. Garde les cales jusqu'à la fin."), clip("r3b"), [
        { g: "attendre", duree: 1.6, dit: "Passe l'ongle sur chaque joint avant de continuer." }
      ]) },
      { titre: "Contourner tuyaux et portes", gestes: [
        { g: "cadre", sur: "sol", vers: [900, 560, 60], large: 700 },
        { g: "controler", avec: "metre", sur: "sol", en: [917, 640, 5], angle: 0, long: 136, duree: 2.6, dit: "Mesure le centre du tuyau depuis le mur et depuis la dernière lame posée." },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", sur: "sol", vers: [SURB[0], SURB[1], 120], large: 620 },
        { g: "poser", quoi: "banc3", de: [0, 0, 180], duree: 0.8 },
        { g: "percer", en: [[uT, vT, 125]], sur: "sol", prof: 8, duree: 2.2, dit: "Perce un trou de la taille du tuyau plus 2 cm." },
        { g: "montrer", quoi: "banc3_trou", duree: 0.05 },
        { g: "attendre", duree: 0.2 },
        { g: "couper", avec: "cutter", sur: "sol", pts: [[uT, vT + 18, 125.4], [SURB[0] + 100, vT + 18, 125.4]], duree: 1.8, dit: "Coupe du trou jusqu'au bord, pose la lame, puis recolle le petit morceau sans le coller au sol." },
        { g: "couper", avec: "cutter", sur: "sol", pts: [[uT, vT - 18, 125.4], [SURB[0] + 100, vT - 18, 125.4]], duree: 1.8 },
        { g: "attendre", duree: 0.2 },
        { g: "montrer", quoi: ["banc3_fente", "banc3_bout"], ensemble: true, duree: 0.05 },
        { g: "retirer", quoi: "banc3_bout", vers: [70, -40, 30], duree: 0.9 },
        { g: "retirer", quoi: ["banc3", "banc3_trou", "banc3_fente"], ensemble: true, vers: [0, 0, 200], duree: 0.8 },
        { g: "cadre", sur: "sol", vers: [930, 560, 40], large: 620 },
        { g: "poser", quoi: T3, ensemble: true, de: [-220, 0, 150], jusqu: [-130, 0, 14], duree: 0.9 },
        { g: "changer", quoi: T3, pos: [0, 0, 14], duree: 1 },
        { g: "changer", quoi: T3, pos: [0, 0, 0], duree: 0.5 },
        { g: "poser", quoi: "morceau3", de: [30, -10, 120], duree: 1 },
        { g: "poser", quoi: "rosace", de: [0, 0, 180], duree: 1 },
        { g: "cadre", sur: "sol", vers: [0, 200, 0], large: 2300 },
        { g: "poser", quoi: [].concat(R[3], R[4], R[5], R[6]), ensemble: true, chacun: 0.35, de: [0, -120, 220], duree: 1.2 },
        { g: "retirer", quoi: ["chevron_g", "chevron_m", "chevron_d"], ensemble: true, vers: [0, -300, 260], duree: 0.8 },
        { g: "cadre", sur: "sol", vers: [-60, -470, 60], large: 620 },
        { g: "poser", quoi: "chute_guide", de: [0, -160, 120], duree: 0.9, dit: "Scie le pied des huisseries en bois, une chute servant de guide." },
        { g: "couper", avec: "scie_dos", sur: "devant", pts: [[-92, 6.5], [-28, 6.5]], duree: 3.4 },
        { g: "attendre", duree: 0.2 },
        { g: "retirer", quoi: "chute_guide", vers: [0, -160, 120], duree: 0.6 },
        { g: "retirer", quoi: ["pied_d", "pied_g"], ensemble: true, vers: [0, -120, 30], duree: 0.9, dit: "Arrête le sol au milieu de chaque passage de porte, avec son vide." },
        { g: "attendre", duree: 0.8 }
      ] },
      { titre: "Finir les bords", gestes: [
        { g: "cadre", sur: "sol", vers: [150, -240, 0], large: 1500 },
        { g: "controler", avec: "metre", sur: "sol", en: [200, -300, 5], angle: -90, long: 140, duree: 1.8, dit: "Mesure la largeur restante tous les 50 cm, retire le jeu, coupe." },
        { g: "controler", avec: "metre", sur: "sol", en: [700, -300, 5], angle: -90, long: 140, duree: 1.2 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", sur: "sol", vers: [-250, -760, 120], large: 1500 },
        { g: "poser", quoi: ["chevron_g", "chevron_m", "chevron_d"], ensemble: true, de: [0, -300, 260], duree: 0.7 },
        { g: "poser", quoi: ["src8", "bande8"], ensemble: true, de: [0, 0, 220], duree: 0.9 },
        { g: "couper", avec: "cutter", sur: "sol", pts: [[-900, -814, 126], [300, -814, 126]], duree: 3 },
        { g: "retirer", quoi: "bande8", vers: [0, -60, -60], duree: 0.6 },
        { g: "retirer", quoi: "src8", vers: [0, 200, 320], duree: 0.7 },
        { g: "cadre", sur: "sol", vers: [0, 200, 0], large: 2300 },
        { g: "poser", quoi: R[7], ensemble: true, chacun: 0.5, de: [0, 60, 220], duree: 1.4, dit: "Clipse la dernière rangée en tirant avec une chute ou un tire-lame. Retire toutes les cales." },
        { g: "retirer", quoi: CALES.concat("cale_d1"), ensemble: true, vers: [0, -40, 160], duree: 1 },
        { g: "poser", quoi: ["pl_fond", "pl_droite", "pl_gauche", "pl_avant"], ensemble: true, chacun: 0.5, de: [0, 0, 200], duree: 1.4, dit: "Fixe les plinthes au mur, à peine au-dessus du sol." },
        { g: "cadre", sur: "sol", vers: [-440, -420, 0], large: 1100 },
        { g: "poser", quoi: "seuil", de: [0, -120, 160], duree: 1.2, dit: "Visse la barre de seuil au sol, dans le vide entre les deux revêtements." },
        { g: "visser", quoi: ["vs1", "vs2"], avec: "visseuse", duree: 1.8 },
        { g: "attendre", duree: 0.2 },
        { g: "cadre", sur: "sol", vers: [0, 150, 0], large: 3000 },
        { g: "attendre", duree: 1.6 }
      ] }
    ]
  });
})();
