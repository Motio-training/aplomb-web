// Film du tutoriel « Entretenir et protéger le bois ». Langage : docs/films-tutoriels.md.
Film.definir("entretenir-bois", {
  titre: "Entretenir et protéger le bois",
  lieu: { sorte: "piece", sur: "etabli", etabli: 750, larg: 5200, mur: "mur|#E9E4D8" },
  elements: {
    // Le meuble : une table en chêne ciré, encrassée au milieu
    plateau: { f: "boite", en: [0, 0, 0], l: 1700, h: 750, ep: 6, r: 2, mat: "chenefil|#9C6C40" },
    crasse: { f: "zone", rond: true, fait: true, en: [-130, -110, 6], l: 640, h: 270, ep: 0.3, opacite: 0.5, mat: "mat|#4A2E1A" },
    mouille: { f: "zone", en: [-130, -110, 6], l: 660, h: 290, ep: 0.5, opacite: 0.35, mat: "laque|#4E2E14" },
    cire_tout: { f: "zone", en: [0, 0, 6], l: 1656, h: 706, ep: 0.6, opacite: 0.35, mat: "mat|#6A3C12", mat2: "laque|#C07A30" },
    cire_z: { f: "zone", en: [-130, -110, 6], l: 660, h: 290, ep: 0.8, opacite: 0.35, mat: "mat|#6A3C12" },
    // Le coin caché : la goutte d'eau, puis l'auréole qu'elle laisse sur une cire
    goutte: { f: "pate", en: [-740, -290, 6], d: 26, ep: 5, mat: "verre|#DCEBF2" },
    aureole: { f: "zone", rond: true, en: [-740, -290, 6], l: 34, h: 30, ep: 0.3, mat: "mat|#DCD0BE" },
    // Les produits doux, au fond de la table
    savon: { f: "objet", b: "savon", en: [-500, 160, 6] },
    cire: { f: "objet", b: "cire", en: [-200, 150, 6], ech: 0.7 },
    huile: { f: "objet", b: "huile_bois", en: [60, 170, 6], ech: 0.85 },
    laine: { f: "objet", b: "laine_acier", en: [260, 170, 6], ech: 0.8 },
    gants: { f: "objet", b: "gants", en: [650, -230, 6], ech: 0.5 },
    // L'objet posé sur le meuble et ses patins
    lampe: { f: "objet", b: "lampe_chargeur", k: 0, en: [600, 130, 6] },
    patin1: { f: "disque", en: [600, 190, 6], d: 28, ep: 3, mat: "tissu|#4C4034" },
    patin2: { f: "disque", en: [548, 100, 6], d: 28, ep: 3, mat: "tissu|#4C4034" },
    patin3: { f: "disque", en: [652, 100, 6], d: 28, ep: 3, mat: "tissu|#4C4034" },
    // Le tampon de laine d'acier au travail
    tampon: { f: "objet", b: "laine_acier", en: [-400, -110, 6], ech: 0.9, tourne: [0, 0, 90] }
  },
  etapes: [
    { titre: "Reconnaître la finition", gestes: [
      { g: "cadre", vers: ["goutte", 50, 40, 0], large: 280, el: 42 },
      { g: "poser", quoi: "goutte", duree: 1.6, dit: "Dépose une goutte d'eau dans un coin caché." },
      { g: "attendre", duree: 3, dit: "Attends une minute, essuie." },
      { g: "essuyer", avec: "chiffon", quoi: "aureole", depose: true, sens: "u", efface: "goutte" },
      { g: "attendre", duree: 0.2 },
      { g: "dit", dit: "Note : film (vernis, peinture) ou bois nourri (cire, huile).", duree: 4 }
    ] },
    { titre: "Nettoyer en douceur", gestes: [
      { g: "cadre", vers: [-150, -10, 10], large: 620, el: 46 },
      { g: "tenir", avec: "eponge", en: ["savon", 0, 0, 62], duree: 2, garde: true, dit: "Éponge bien essorée, un peu de savon doux." },
      { g: "essuyer", avec: "eponge", quoi: "mouille", depose: true, sens: "u", efface: "crasse" },
      { g: "essuyer", avec: "chiffon", quoi: "mouille", retire: true, sens: "u", dit: "Sèche immédiatement avec un chiffon." },
      { g: "attendre", duree: 0.2 },
      { g: "poser", quoi: "tampon", de: [0, 0, 160], duree: 1.4, dit: "Cire encrassée : frotte de la cire neuve à la laine d'acier 0000, dans le sens du fil, et essuie." },
      { g: "changer", quoi: "tampon", pos: [540, 0, 0], duree: 2.4 },
      { g: "changer", quoi: "tampon", pos: [0, 0, 0], duree: 2.4 },
      { g: "changer", quoi: "tampon", pos: [540, 0, 0], duree: 2.4 },
      { g: "retirer", quoi: "tampon", vers: [0, 0, 200], duree: 1.2 },
      { g: "essuyer", avec: "chiffon", quoi: "cire_z", depose: false, sens: "u", passes: 1 }
    ] },
    { titre: "Nourrir ou raviver", gestes: [
      { g: "cadre", vers: [-150, -10, 10], large: 620, el: 46 },
      { g: "tenir", avec: "chiffon", en: ["cire", -20, 0, 40], duree: 2, garde: true },
      { g: "balayer", avec: "chiffon", quoi: "cire_z", sens: "u", dit: "Cire : couche fine, séchage, lustrage énergique au chiffon propre." },
      { g: "poser", quoi: "cire_tout", duree: 1.6 },
      { g: "changer", quoi: "cire_z", alpha: 0, duree: 1.6 },
      { g: "balayer", avec: "chiffon", quoi: "cire_z", depose: false, forme: "cercles", sens: "u" },
      { g: "changer", quoi: "cire_tout", ton: 1, duree: 1.6 },
      { g: "attendre", duree: 0.2 },
      { g: "changer", quoi: "aureole", alpha: 0, duree: 0.2 },
      { g: "cadre", vers: ["huile", 20, 0, 90], large: 420, el: 26 },
      { g: "dit", dit: "Huile : couche fine, attends, essuie tout l'excédent.", duree: 3.6 },
      { g: "dit", dit: "Étale les chiffons huilés à plat dehors.", duree: 3 }
    ] },
    { titre: "Protéger au quotidien", gestes: [
      { g: "cadre", vers: ["lampe", 0, -20, 90], large: 520, el: 32 },
      { g: "changer", quoi: "lampe", pos: [0, 0, 200], duree: 1.8, dit: "Colle des patins feutre sous les objets posés." },
      { g: "poser", quoi: ["patin1", "patin2", "patin3"], ensemble: true, de: [0, 0, 80], duree: 1.4 },
      { g: "changer", quoi: "lampe", pos: [0, 0, 3], duree: 1.8 },
      { g: "cadre", vers: [0, 0, 60], large: 1450 },
      { g: "dit", dit: "Éloigne le meuble du radiateur et du soleil direct.", duree: 3.6 },
      { g: "dit", dit: "Note la date : cire ou huile d'entretien une à deux fois par an.", duree: 4 }
    ] }
  ]
});
