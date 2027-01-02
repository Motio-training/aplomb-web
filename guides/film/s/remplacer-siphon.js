// Film du tutoriel « Remplacer un siphon ». Langage : docs/films-tutoriels.md.
Film.definir("remplacer-siphon", {
  titre: "Remplacer un siphon",
  lieu: { sorte: "piece", mur: "mur|#E9E6DC", sol: "carrelage|#C9C4BA" },
  elements: {
    // Le meuble sous évier, ouvert, et l'évier à poser en inox : un bac, un égouttoir.
    joue_g: { f: "boite", sur: "sol", en: [-441, 710], l: 18, h: 620, ep: 870, mat: "laque|#F1EFE9" },
    joue_d: { f: "boite", sur: "sol", en: [441, 710], l: 18, h: 620, ep: 870, mat: "laque|#F1EFE9" },
    fond: { f: "boite", sur: "sol", en: [0, 700, 100], l: 864, h: 600, ep: 18, mat: "laque|#F1EFE9" },
    plinthe_m: { f: "boite", sur: "sol", en: [0, 449], l: 864, h: 18, ep: 100, mat: "laque|#F1EFE9" },
    bord_av: { f: "boite", sur: "sol", en: [0, 420, 870], l: 900, h: 40, ep: 30, r: 3, mat: "inox|#C9CDD1" },
    bord_ar: { f: "boite", sur: "sol", en: [0, 950, 870], l: 900, h: 100, ep: 30, r: 3, mat: "inox|#C9CDD1" },
    bord_g: { f: "boite", sur: "sol", en: [-430, 670, 870], l: 40, h: 460, ep: 30, mat: "inox|#C9CDD1" },
    egouttoir: { f: "boite", sur: "sol", en: [190, 670, 870], l: 520, h: 460, ep: 30, mat: "inox|#C9CDD1" },
    c_fond: { f: "boite", sur: "sol", en: [-240, 670, 718], l: 344, h: 464, ep: 2, mat: "inox|#BFC4C8" },
    c_g: { f: "boite", sur: "sol", en: [-411, 670, 718], l: 2, h: 464, ep: 152, mat: "inox|#BFC4C8" },
    c_d: { f: "boite", sur: "sol", en: [-69, 670, 718], l: 2, h: 464, ep: 152, mat: "inox|#BFC4C8" },
    c_av: { f: "boite", sur: "sol", en: [-240, 439, 718], l: 344, h: 2, ep: 152, mat: "inox|#BFC4C8" },
    c_ar: { f: "boite", sur: "sol", en: [-240, 901, 718], l: 344, h: 2, ep: 152, mat: "inox|#BFC4C8" },
    bonde: { f: "disque", sur: "sol", en: [-240, 670, 720], d: 70, ep: 2, mat: "inox|#8E9499" },
    mitigeur: { f: "objet", b: "mitigeur", k: 5, sur: "sol", tourne: [0, 0, -45], en: [-240, 950, 900] },
    // Le meuble voisin et son plan de travail : c'est là que l'on coupe.
    caisson: { f: "boite", sur: "sol", en: [750, 710], l: 600, h: 580, ep: 860, mat: "laque|#F1EFE9" },
    plan: { f: "boite", sur: "sol", en: [750, 700, 860], l: 600, h: 600, ep: 40, r: 3, mat: "chene|#C9A77A" },
    // L'évacuation : la descente de la bonde, l'ancien siphon et son tube, le tuyau du mur.
    descente: { f: "tube", sur: "sol", pts: [[-240, 670, 718], [-240, 670, 640]], d: 40, mat: "plastique|#F2F2EE" },
    ancien: { f: "objet", b: "siphon_lavabo", sur: "sol", tourne: [0, 0, 90], en: [-240, 710, 462] },
    ancien_tube: { f: "tube", sur: "sol", pts: [[-240, 790, 552], [-240, 965, 552]], d: 34, mat: "plastique|#DDD8C6" },
    tuyau_mur: { f: "tube", sur: "sol", pts: [[-240, 940, 552], [-240, 1000, 549]], d: 46, mat: "plastique|#BDBDB8" },
    // Sur l'égouttoir : les gants, les lunettes, le chiffon, l'essuie-tout. Au sol : le seau.
    gants: { f: "objet", b: "gants_etanches", ech: 0.6, sur: "sol", en: [330, 560, 900] },
    lunettes: { f: "objet", b: "lunettes", sur: "sol", en: [340, 800, 900] },
    chiffon: { f: "objet", b: "essuie_tout", k: 1, ech: 0.4, sur: "sol", en: [100, 800, 900] },
    essuie: { f: "objet", b: "essuie_tout", k: 0, ech: 0.5, sur: "sol", en: [110, 590, 900] },
    seau: { f: "objet", b: "seau", sur: "sol", en: [-800, 250] },
    // Sur le plan : le siphon neuf, son tube (trop long) rangé dans la boîte à onglets, le papier abrasif, le ruban.
    neuf: { f: "objet", b: "siphon_lavabo", sur: "sol", tourne: [0, 0, 90], en: [600, 620, 900] },
    tube_garde: { f: "tube", sur: "sol", pts: [[900, 620, 936], [900, 820, 936]], d: 36, mat: "plastique|#F2F2EE" },
    tube_chute: { f: "tube", sur: "sol", pts: [[900, 520, 936], [900, 620, 936]], d: 36, mat: "plastique|#F2F2EE" },
    marque: { f: "tube", cache: true, sur: "sol", pts: [[900, 619, 936], [900, 621, 936]], d: 37.5, mat: "plastique|#1E1E1E" },
    onglets: { f: "objet", b: "boite_onglet", sur: "sol", tourne: [0, 0, 90], en: [900, 620, 900] },
    abrasif: { f: "objet", b: "abrasif", k: 0, ech: 0.3, sur: "sol", en: [570, 880, 900] },
    ruban: { f: "objet", b: "ruban", sur: "sol", en: [760, 900, 900] },
    abr_ext: { f: "boite", sur: "sol", en: [800, 592, 937], l: 64, h: 44, ep: 1.5, mat: "papier|#8A4B3A" },
    abr_int: { f: "boite", en: [800, 918, 432], l: 26, h: 26, ep: 1.5, mat: "papier|#8A4B3A" },
    // La bague et le joint conique du tube recoupé.
    bague: { f: "tube", sur: "sol", pts: [[600, 824, 990], [600, 846, 990]], d: 54, mat: "plastique|#F2F2EE" },
    joint: { f: "objet", b: "joints_siphon", k: 1, ech: 0.85, tourne: [-90, 0, 0], sur: "sol", en: [600, 856, 965] },
    // L'essai : le bouchon, l'eau dans la cuve, la feuille d'essuie-tout.
    bouchon: { f: "disque", sur: "sol", en: [-240, 670, 722], d: 62, ep: 8, mat: "plastique|#2A2A2A" },
    eau: { f: "boite", sur: "sol", en: [-240, 670, 721], l: 338, h: 458, ep: 75, mat: "verre|#9FBFC6" },
    feuille: { f: "boite", sur: "sol", en: [-240, 615, 598], l: 90, h: 60, ep: 2, mat: "papier|#FFFFFF" }
  },
  etapes: [
    { titre: "Démonter l'ancien", gestes: [
      { g: "cadre", vers: [250, 650, 400], large: 2500 },
      { g: "cadre", vers: [250, 920, 330], large: 620, el: 45 },
      { g: "poser", quoi: ["gants", "lunettes"], ensemble: true, de: [120, -200, 160], duree: 2.2, dit: "Un déboucheur a été versé, ou tu ne sais pas : ne démonte rien, appelle un plombier. Gants, lunettes, et un seau sous le siphon." },
      { g: "cadre", vers: [-350, 420, 450], large: 1300, el: 10 },
      { g: "changer", quoi: "seau", pos: [560, 0, 0], duree: 2.6 },
      { g: "changer", quoi: "seau", pos: [560, 420, 118], duree: 3 },
      { g: "cadre", vers: [-240, 560, 330], large: 460, az: 20, el: 8 },
      { g: "tenir", avec: "pince", en: [-240, 622, 358], angle: -70, duree: 1.6, garde: true, dit: "Dévisse les bagues à la main ; à la pince seulement si elles sont bloquées." },
      { g: "tenir", avec: "pince", en: [-240, 622, 358], angle: -110, duree: 1 },
      { g: "cadre", vers: [-420, 420, 450], large: 1300, el: 14 },
      { g: "changer", quoi: ["ancien", "ancien_tube"], pos: [0, -430, -70], duree: 3.5 },
      { g: "changer", quoi: ["ancien", "ancien_tube"], pos: [-510, -460, -460], duree: 3.2 },
      { g: "changer", quoi: "chiffon", pos: [0, -450, -300], duree: 2.6, dit: "Bouche le tuyau du mur avec un chiffon : sinon, les odeurs remontent." },
      { g: "cadre", vers: [-240, 560, 200], large: 460, az: 20, el: 10 },
      { g: "changer", quoi: "chiffon", pos: [-340, 125, -358], duree: 3 }
    ] },
    { titre: "Présenter à blanc", gestes: [
      { g: "cadre", vers: [150, 520, 450], large: 1900, el: 14 },
      { g: "changer", quoi: "neuf", pos: [0, -420, 0], duree: 2.6, dit: "Monte le siphon neuf sans serrer, entre la bonde et le tuyau du mur." },
      { g: "changer", quoi: "neuf", pos: [-840, 90, -438], duree: 3.6 },
      { g: "changer", quoi: ["tube_garde", "tube_chute", "marque"], pos: [0, -900, 0], duree: 2.8 },
      { g: "cadre", vers: [-220, 560, 260], large: 520, az: 22, el: 14 },
      { g: "changer", quoi: ["tube_garde", "tube_chute", "marque"], pos: [-1075, 155, -384], duree: 3.6, dit: "Vérifie que chaque tube entre d'au moins 2 à 3 cm dans son raccord." },
      { g: "tenir", avec: "crayon", sur: "sol", en: [-175, 775, 571], voyant: "marque", eteint: false, duree: 3, dit: "Marque au feutre l'endroit à recouper, en gardant une pente vers le mur. Démonte avant de couper." },
      { g: "cadre", vers: [150, 520, 450], large: 1900, el: 14 },
      { g: "changer", quoi: ["tube_garde", "tube_chute", "marque", "neuf"], depl: [0, -900, 0], duree: 2.8 },
      { g: "changer", quoi: ["tube_garde", "tube_chute", "marque", "neuf"], pos: [0, -900, 0], duree: 3.2 },
      { g: "changer", quoi: ["tube_garde", "tube_chute", "marque", "neuf"], pos: [0, 0, 0], duree: 2.8 }
    ] },
    { titre: "Couper", gestes: [
      { g: "cadre", vers: [860, 970, 380], large: 640, az: -32, el: 36 },
      { g: "couper", avec: "scie_metaux", sur: "sol", pts: [[975, 620, 972], [845, 620, 921]], duree: 6, tombe: "tube_chute", vers: [0, -160, 0], dit: "Guide la scie avec une boîte à onglets, ou un tour de ruban adhésif autour du tube. Scie d'équerre, sans forcer." },
      { g: "attendre", duree: 0.2 },
      { g: "changer", quoi: "marque", alpha: 0, duree: 0.3 },
      { g: "changer", quoi: "tube_garde", pos: [0, 0, 80], duree: 1.6 },
      { g: "changer", quoi: "tube_garde", pos: [-100, -50, -18], duree: 2 },
      { g: "cadre", vers: [800, 930, 400], large: 360, az: -32, el: 30 },
      { g: "poser", quoi: "abr_ext", de: [-200, 150, 30], duree: 2.4, dit: "Ébarbe l'intérieur et l'extérieur au papier abrasif." },
      { g: "changer", quoi: "abr_ext", pos: [14, 0, 0], duree: 0.6 },
      { g: "changer", quoi: "abr_ext", pos: [-14, 0, 0], duree: 0.6 },
      { g: "retirer", quoi: "abr_ext", vers: [-200, 150, 30], duree: 1.8 },
      { g: "poser", quoi: "abr_int", de: [-200, 0, 80], duree: 2.4 },
      { g: "changer", quoi: "abr_int", pos: [5, 5, 0], duree: 0.5 },
      { g: "changer", quoi: "abr_int", pos: [-5, -5, 0], duree: 0.5 },
      { g: "retirer", quoi: "abr_int", vers: [-200, 0, 80], duree: 1.8 }
    ] },
    { titre: "Assembler", gestes: [
      { g: "cadre", vers: [610, 995, 210], large: 430, el: 30 },
      { g: "changer", quoi: "tube_garde", pos: [-300, 55, 54], duree: 2.4 },
      { g: "poser", quoi: "bague", de: [0, 120, 0], duree: 3, dit: "Enfile d'abord la bague sur le tube, puis le joint, pointe du cône vers le raccord." },
      { g: "poser", quoi: "joint", de: [0, 110, 0], duree: 3 },
      { g: "cadre", vers: [150, 520, 450], large: 1900, el: 14 },
      { g: "retirer", quoi: "chiffon", vers: [0, -300, 0], duree: 2 },
      { g: "changer", quoi: ["neuf", "tube_garde", "bague", "joint"], depl: [0, -500, 0], duree: 2.8 },
      { g: "changer", quoi: ["neuf", "tube_garde", "bague", "joint"], depl: [-840, 0, -438], duree: 3.6 },
      { g: "changer", quoi: ["neuf", "tube_garde", "bague", "joint"], depl: [0, 560, 0], duree: 3 },
      { g: "cadre", vers: [-240, 570, 240], large: 500, az: 22, el: 12 },
      { g: "changer", quoi: ["neuf", "tube_garde", "bague", "joint"], depl: [0, 30, 0], duree: 3, dit: "Emboîte à fond." },
      { g: "changer", quoi: "bague", depl: [0, 14, 0], duree: 2.6, dit: "Serre à la main, sans outil, jusqu'à sentir une résistance franche." }
    ] },
    { titre: "Tester", gestes: [
      { g: "cadre", vers: [-240, 850, 330], large: 760, el: 46 },
      { g: "poser", quoi: "bouchon", de: [0, -40, 160], duree: 2.2 },
      { g: "poser", quoi: "eau", de: [0, 0, -76], duree: 5, dit: "Remplis la cuve à moitié." },
      { g: "retirer", quoi: "bouchon", vers: [0, -40, 160], duree: 1.4, dit: "Ôte le bouchon d'un coup et regarde le siphon pendant la vidange." },
      { g: "retirer", quoi: "eau", vers: [0, 0, -76], duree: 2.6 },
      { g: "cadre", vers: [-240, 570, 260], large: 500, az: 20, el: 8 },
      { g: "poser", quoi: "feuille", de: [-40, -200, -60], duree: 2.6, dit: "Passe une feuille d'essuie-tout sous chaque bague et chaque raccord." },
      { g: "changer", quoi: "feuille", pos: [0, 145, -67], duree: 3 },
      { g: "changer", quoi: "feuille", pos: [0, 310, -74], duree: 3 },
      { g: "changer", quoi: "feuille", pos: [-40, 110, -134], alpha: 0, duree: 2.2 }
    ] }
  ]
});
