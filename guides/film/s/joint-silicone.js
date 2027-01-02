// Film du tutoriel « Refaire un joint silicone ». Langage : docs/films-tutoriels.md.
Film.definir("joint-silicone", {
  titre: "Refaire un joint silicone",
  lieu: { sorte: "piece", mur: "mur|#E6EAEA", sol: "carrelage|#B9B4AA", sans_plinthe: true },
  elements: {
    // La faïence au-dessus de la baignoire (2 mm devant le mur).
    faience: { f: "grille", en: [-150, 964], l: 250, h: 200, nu: 7, nv: 4, ep: 2, joint: 2, mat: "ceramique|#D5E3E8", fait: true },
    // La baignoire, contre le mur : rebord à 560 mm, 1500 × 700.
    b_dos: { f: "boite", en: [-150, 280, 0], l: 1500, h: 560, ep: 80, r: 5, mat: "laque|#F3F2EE" },
    b_face: { f: "boite", en: [-150, 280, 620], l: 1500, h: 560, ep: 80, r: 5, mat: "laque|#F3F2EE" },
    b_gauche: { f: "boite", en: [-860, 280, 80], l: 80, h: 560, ep: 540, r: 5, mat: "laque|#F3F2EE" },
    b_droite: { f: "boite", en: [560, 280, 80], l: 80, h: 560, ep: 540, r: 5, mat: "laque|#F3F2EE" },
    b_fond: { f: "boite", en: [-150, 125, 80], l: 1340, h: 30, ep: 540, mat: "laque|#F3F2EE" },
    eau: { f: "boite", en: [-150, 150, 82], l: 1338, h: 6, ep: 536, mat: "verre|#BFE3EE" },
    // L'ancien joint, ses points noirs, le film qui reste dessous.
    restes: { f: "boite", en: [-150, 564, 2], l: 1340, h: 7, ep: 0.8, mat: "laque|#B9B19A" },
    ancien: { f: "cordon", pts: [[-820, 564, 2], [520, 564, 2]], d: 12, mat: "laque|#9A927A", fait: true },
    t1: { f: "disque", en: [60, 576, 2], d: 9, ep: 0.3, mat: "mat|#2B2A26" },
    t2: { f: "disque", en: [95, 581, 2], d: 6, ep: 0.3, mat: "mat|#2B2A26" },
    t3: { f: "disque", en: [130, 575, 2], d: 11, ep: 0.3, mat: "mat|#2B2A26" },
    t4: { f: "disque", en: [175, 578, 2], d: 7, ep: 0.3, mat: "mat|#2B2A26" },
    t5: { f: "disque", en: [215, 574, 2], d: 10, ep: 0.3, mat: "mat|#2B2A26" },
    t6: { f: "disque", en: [250, 580, 2], d: 6, ep: 0.3, mat: "mat|#2B2A26" },
    t7: { f: "disque", en: [290, 575, 2], d: 9, ep: 0.3, mat: "mat|#2B2A26" },
    // Les surfaces que l'on gratte et que l'on essuie : le rebord contre le mur, le bas de la faïence.
    rebord: { f: "zone", sur: "sol", en: [-150, 945, 560], l: 1340, h: 100 },
    bas_mur: { f: "zone", en: [-150, 630, 2], l: 1340, h: 120 },
    // Les produits, posés au sol à droite de la baignoire.
    gants: { f: "objet", b: "gants_etanches", k: 0, sur: "sol", en: [1060, 560] },
    lunettes: { f: "objet", b: "lunettes", sur: "sol", en: [1330, 800] },
    antimoisissure: { f: "objet", b: "traitement_antimoisissure", sur: "sol", en: [790, 880] },
    alcool: { f: "objet", b: "alcool", k: 0, sur: "sol", en: [950, 890] },
    vaisselle: { f: "objet", b: "liquide_vaisselle", k: 0, sur: "sol", en: [1100, 890] },
    essuie_tout: { f: "objet", b: "essuie_tout", k: 0, sur: "sol", en: [1330, 330] },
    chiffons: { f: "objet", b: "chiffon", sur: "sol", en: [1150, -60] },
    rouleau_ruban: { f: "objet", b: "ruban", sur: "sol", en: [770, 640] },
    cartouche: { f: "objet", b: "silicone", k: 1, sur: "sol", en: [720, 240] },
    canule: { f: "objet", b: "silicone", k: 2, sur: "sol", en: [840, 240] },
    // Les rubans et le joint neuf.
    ruban_mur: { f: "ruban", en: [0, 0, 2], pts: [[-820, 579.5, 2.4], [520, 579.5, 2.4]], l: 25, ep: 0.3, mat: "papier|#E9D8A0" },
    ruban_bain: { f: "ruban", sur: "sol", en: [0, 0, 560], pts: [[-820, 979.5, 560.4], [520, 979.5, 560.4]], l: 25, ep: 0.3, mat: "papier|#E9D8A0" },
    silicone: { f: "cordon", pts: [[-820, 564, 2], [520, 564, 2]], d: 9, mat: "laque|#FFFFFF", mat2: "laque|#F6F6F2" }
  },
  etapes: [
    { titre: "Retirer l'ancien", gestes: [
      { g: "cadre", sur: "sol", vers: [-150, 1000, 540], large: 1200, az: -12, el: 32 },
      { g: "couper", avec: "cutter", sur: "sol", pts: [[-820, 997, 571], [520, 997, 571]], duree: 9, dit: "Incise le joint contre le mur, sur toute sa longueur." },
      { g: "couper", avec: "cutter", sur: "sol", pts: [[520, 989, 561], [-820, 989, 561]], duree: 9, dit: "Incise-le aussi contre la baignoire, sans rayer l'émail." },
      { g: "attendre", duree: 0.4 },
      { g: "retirer", quoi: "ancien", vers: [260, 40, 320], duree: 3.2, dit: "Tire le cordon." },
      { g: "gratter", avec: "grattoir", quoi: "rebord", sens: "u", passes: 1, incl: 10, efface: "restes", vit: 90, dit: "Gratte les restes à la lame tenue à plat ; un dissolvant à silicone aide." }
    ] },
    { titre: "Nettoyer et sécher", gestes: [
      { g: "cadre", sur: "sol", vers: [1060, 620, 60], large: 1150, az: -12, el: 40 },
      { g: "dit", dit: "Taches noires : mets des gants étanches et des lunettes, ouvre la fenêtre.", duree: 4.5 },
      { g: "changer", quoi: "antimoisissure", pos: [0, 0, 640], duree: 1.4 },
      { g: "cadre", sur: "sol", vers: [260, 1000, 600], large: 620, az: -12, el: 26, duree: 0.2 },
      { g: "changer", quoi: "antimoisissure", pos: [-330, 75, 560], duree: 2.6, dit: "Applique le produit antimoisissure pour joints. Utilise-le seul." },
      { g: "dit", dit: "Jamais avec de la javel, du vinaigre, un détartrant ou un autre produit.", duree: 4.5 },
      { g: "attendre", duree: 3, dit: "Laisse agir le temps écrit sur le flacon." },
      { g: "changer", quoi: ["t1", "t2", "t3", "t4", "t5", "t6", "t7"], alpha: 0, duree: 4.5 },
      { g: "changer", quoi: "antimoisissure", pos: [0, 0, 640], duree: 2 },
      { g: "changer", quoi: "antimoisissure", pos: [0, 0, 0], duree: 1.2 },
      { g: "cadre", sur: "sol", vers: [-150, 1000, 540], large: 1200, az: -12, el: 32 },
      { g: "essuyer", avec: "eponge", quoi: "bas_mur", sens: "u", passes: 1, dit: "Rince à grande eau et éponge." },
      { g: "essuyer", avec: "chiffon", quoi: "rebord", sens: "u", passes: 1, dit: "Sèche." },
      { g: "attendre", duree: 0.2 },
      { g: "changer", quoi: "alcool", pos: [0, 0, 640], duree: 1.2 },
      { g: "changer", quoi: "alcool", pos: [-490, 65, 560], duree: 2.4, dit: "Une fois la surface rincée et sèche, passe l'alcool ménager." },
      { g: "essuyer", avec: "chiffon", quoi: "rebord", sens: "u", passes: 1 },
      { g: "attendre", duree: 0.2 },
      { g: "changer", quoi: "alcool", pos: [0, 0, 640], duree: 2 },
      { g: "changer", quoi: "alcool", pos: [0, 0, 0], duree: 1.2 },
      { g: "changer", quoi: "essuie_tout", pos: [0, 0, 640], duree: 1.2 },
      { g: "changer", quoi: "essuie_tout", pos: [-1030, 330, 562], duree: 2.6 },
      { g: "attendre", duree: 4, dit: "Sèche à fond ; au besoin, laisse sécher une nuit." },
      { g: "changer", quoi: "essuie_tout", pos: [0, 0, 640], duree: 2 },
      { g: "changer", quoi: "essuie_tout", pos: [0, 0, 0], duree: 1.2 }
    ] },
    { titre: "Masquer", gestes: [
      { g: "cadre", sur: "sol", vers: [-150, 650, 420], large: 1900, az: -12, el: 38 },
      { g: "montrer", quoi: "eau", de: [0, 0, 0] },
      { g: "changer", quoi: "eau", pos: [0, 330, 0], duree: 7, dit: "Pour une baignoire en acrylique, remplis-la d'eau." },
      { g: "cadre", sur: "sol", vers: [770, 640, 20], large: 420, az: -12, el: 40 },
      { g: "dit", dit: "Prends le ruban de masquage.", duree: 2.6 },
      { g: "cadre", sur: "sol", vers: [-150, 1000, 540], large: 1200, az: -12, el: 32 },
      { g: "suivre", avec: "couteau", quoi: "ruban_mur", incl: 72, duree: 9, dit: "Colle un ruban sur le mur, à environ 5 mm de l'angle." },
      { g: "suivre", avec: "couteau", quoi: "ruban_bain", duree: 9, dit: "Colle l'autre sur la baignoire, à égale distance de l'angle." }
    ] },
    { titre: "Appliquer et lisser", gestes: [
      { g: "cadre", sur: "sol", vers: [780, 240, 110], large: 460, az: -12, el: 28 },
      { g: "couper", avec: "cutter", sur: "sol", pts: [[708, 240, 202], [732, 240, 202]], duree: 2.4, dit: "Coupe le bout de la cartouche." },
      { g: "couper", avec: "cutter", sur: "sol", pts: [[830, 240, 62], [850, 240, 78]], duree: 2.4, dit: "Coupe l'embout en biais." },
      { g: "retirer", quoi: ["canule", "cartouche"], vers: [0, 0, 260], duree: 1.6 },
      { g: "cadre", sur: "sol", vers: [-150, 1000, 540], large: 1200, az: -12, el: 32 },
      { g: "cordon", quoi: "silicone", duree: 16, dit: "Pousse le silicone d'un mouvement continu, sans t'arrêter au milieu d'un côté." },
      { g: "attendre", duree: 0.8 },
      { g: "changer", quoi: "vaisselle", pos: [0, 0, 640], duree: 1.2 },
      { g: "changer", quoi: "vaisselle", pos: [-640, 65, 560], duree: 2.2 },
      { g: "cadre", sur: "sol", vers: [150, 1000, 570], large: 760, az: -12, el: 30 },
      { g: "changer", quoi: "silicone", ton: 0.5, duree: 5, dit: "Lisse une seule fois au doigt mouillé d'eau savonneuse." },
      { g: "cadre", sur: "sol", vers: [-150, 1000, 540], large: 1200, az: -12, el: 32 },
      { g: "retirer", quoi: ["ruban_mur", "ruban_bain"], vers: [200, 0, 260], duree: 2.6, dit: "Retire les rubans tout de suite, avant que la peau se forme." },
      { g: "changer", quoi: "vaisselle", pos: [0, 0, 640], duree: 2 },
      { g: "changer", quoi: "vaisselle", pos: [0, 0, 0], duree: 1.2 }
    ] },
    { titre: "Laisser polymériser", gestes: [
      { g: "cadre", sur: "sol", vers: [-150, 1000, 540], large: 1200, az: -12, el: 32 },
      { g: "attendre", duree: 4.5, dit: "Ne touche pas et ne mouille pas pendant le temps indiqué sur la cartouche, souvent 24 h." },
      { g: "changer", quoi: "silicone", ton: 1, duree: 4 },
      { g: "cadre", sur: "sol", vers: [-150, 650, 420], large: 1900, az: -12, el: 38 },
      { g: "changer", quoi: "eau", pos: [0, 0, 0], duree: 7, dit: "Vide ensuite la baignoire." },
      { g: "changer", quoi: "eau", alpha: 0, duree: 1 }
    ] }
  ]
});
