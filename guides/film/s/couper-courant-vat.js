// Film du tutoriel « Couper le courant et vérifier avec un VAT ». Langage : docs/films-tutoriels.md.
Film.definir("couper-courant-vat", {
  titre: "Couper le courant et vérifier avec un VAT",
  lieu: { sorte: "piece", mur: "mur|#EDE8DD" },
  elements: {
    // Le tableau : un coffret, six disjoncteurs sur leur rail, la liste des circuits collée à côté.
    coffret: { f: "boite", en: [-880, 1450], l: 400, h: 280, ep: 30, r: 10, mat: "plastique|#F3F2EE" },
    d1: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-965, 1450, 30] },
    d2: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-947, 1450, 30] },
    d3: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-929, 1450, 30] },
    disj: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-911, 1450, 30] },
    disj_bas: { f: "objet", b: "disjoncteur_modulaire", tourne: [-90, 180, 0], en: [-929, 1450, 30] },
    d5: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-893, 1450, 30] },
    d6: { f: "objet", b: "disjoncteur_modulaire", debout: true, en: [-875, 1450, 30] },
    liste: { f: "objet", b: "etiquettes", k: 0, tourne: [0, 0, 20], en: [-770, 1450, 30] },
    // La tablette sous le tableau : ce qu'il faut avoir sous la main.
    tablette: { f: "boite", en: [-750, 1180], l: 1000, h: 22, ep: 200, r: 3, mat: "chene" },
    frontale: { f: "objet", b: "lampe_frontale", k: 0, debout: true, en: [-1130, 1219, 30] },
    lunettes: { f: "objet", b: "lunettes", debout: true, en: [-950, 1216, 5] },
    bloqueur: { f: "objet", b: "cadenas", k: 0, debout: true, ech: 0.6, en: [-800, 1208, 70] },
    cadenas: { f: "objet", b: "cadenas", k: 1, debout: true, ech: 0.6, en: [-730, 1218, 80] },
    cle: { f: "objet", b: "etiquettes", k: 2, debout: true, en: [-675, 1193, 110] },
    etiquette: { f: "objet", b: "etiquettes", k: 1, debout: true, ech: 0.6, en: [-600, 1223, 60] },
    gants: { f: "objet", b: "gants_isolants", debout: true, en: [-430, 1379, 30] },
    // La source d'essai : une prise sous tension, et la lampe d'essai.
    prise: { f: "objet", b: "prise", k: 0, debout: true, en: [0, 300, -12] },
    lampe: { f: "objet", b: "lampe_essai", sur: "sol", en: [170, 860] },
    temoin1: { f: "disque", en: [6, 577, 244], d: 12, ep: 1, mat: "laque|#FF3B1F" },
    temoin2: { f: "disque", en: [7, 257, 154], d: 12, ep: 1, mat: "laque|#FF3B1F" },
    temoin3: { f: "disque", en: [7, 257, 154], d: 12, ep: 1, mat: "laque|#FF3B1F" },
    // Le point de travail : une boîte ouverte et ses trois fils.
    collerette: { f: "disque", en: [900, 300], d: 72, ep: 1.2, mat: "plastique|#2F6FD0" },
    boite: { f: "trou", en: [900, 300, 1.4], d: 62 },
    phase: { f: "tube", en: [900, 300], pts: [[892, 312, 0], [886, 330, 40], [878, 352, 68]], d: 4, mat: "plastique|#C62A22" },
    phase_cu: { f: "tube", en: [900, 300], pts: [[878, 352, 68], [875, 360, 78]], d: 2, mat: "laiton|#C8803A" },
    neutre: { f: "tube", en: [900, 300], pts: [[905, 290, 0], [915, 272, 40], [928, 252, 68]], d: 4, mat: "plastique|#2459B8" },
    neutre_cu: { f: "tube", en: [900, 300], pts: [[928, 252, 68], [932, 245, 78]], d: 2, mat: "laiton|#C8803A" },
    terre: { f: "tube", en: [900, 300], pts: [[912, 306, 0], [935, 312, 40], [960, 318, 68]], d: 4, mat: "plastique|#3F9A3A" },
    terre_cu: { f: "tube", en: [900, 300], pts: [[960, 318, 68], [969, 320, 78]], d: 2, mat: "laiton|#C8803A" },
    facade: { f: "objet", b: "prise", k: 0, debout: true, en: [900, 300, -12] }
  },
  etapes: [
    { titre: "Connaître ton installation", gestes: [
      { g: "cadre", vers: [-760, 1380, 60], large: 1150 },
      { g: "dit", dit: "Avant de couper quoi que ce soit, demande-toi d'où peut venir le courant.", duree: 3.8 },
      { g: "cadre", vers: [-850, 1450, 60], large: 430 },
      { g: "dit", dit: "Repère le disjoncteur du circuit sur la liste de ton tableau.", duree: 4 },
      { g: "cadre", vers: ["disj", 0, 0, 80], large: 230 },
      { g: "dit", dit: "C'est lui qui alimente ce que tu vas toucher.", duree: 3.2 },
      { g: "cadre", vers: [-200, 1250, 0], large: 2600 },
      { g: "dit", dit: "Cherche les autres sources : panneaux solaires, batterie, onduleur, groupe, second tableau.", duree: 5.5 },
      { g: "dit", dit: "Tableau à fusibles anciens, abîmé, ou installation que tu ne comprends pas : n'ouvre rien, appelle un électricien.", duree: 6.5 }
    ] },
    { titre: "Contrôler ton VAT", gestes: [
      { g: "cadre", vers: [40, 420, 60], large: 760 },
      { g: "tenir", avec: "vat", en: [-10, 620, 120], duree: 4.2, garde: true, dit: "Regarde le cordon, les pointes, les capuchons et le boîtier : rien d'abîmé." },
      { g: "tenir", avec: "vat", en: [-10, 620, 120], duree: 3.6, voyant: "temoin1", dit: "Fais les contrôles de la notice : piles, autotest." },
      { g: "poser", quoi: "lampe", de: [120, -200, 260], duree: 2.2, dit: "Branche une lampe sur une prise : elle s'allume." },
      { g: "cadre", vers: ["prise", 40, 0, 60], large: 460 },
      { g: "controler", avec: "vat", en: ["prise", -9, 0, 42], duree: 5, voyant: "temoin2", dit: "Tiens les pointes derrière les gardes, applique-les dans la prise : le VAT doit indiquer la tension." },
      { g: "dit", dit: "Si tu vas couper le général : prévois le contrôle d'après, vérificateur de VAT ou méthode de la notice.", duree: 6 },
      { g: "dit", dit: "Sans solution, ne coupe pas le général pour travailler.", duree: 3.6 }
    ] },
    { titre: "Couper", gestes: [
      { g: "cadre", vers: ["disj", 0, 0, 80], large: 260 },
      { g: "dit", dit: "Abaisse la manette du disjoncteur du circuit.", duree: 2.6 },
      { g: "montrer", quoi: "disj_bas", de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: "disj", alpha: 0, duree: 0.9, dit: "La manette est en bas : seule la mesure dira s'il reste une tension." },
      { g: "cadre", vers: ["frontale", 150, 120, 60], large: 620 },
      { g: "dit", dit: "Tableau non repéré, ou doute : coupe le disjoncteur général ; allume d'abord ta lampe frontale.", duree: 5.8 }
    ] },
    { titre: "Bloquer la manette", gestes: [
      { g: "cadre", vers: [-800, 1330, 80], large: 560 },
      { g: "dit", dit: "Choisis un bloqueur qui s'adapte à la manette de ce disjoncteur.", duree: 4 },
      { g: "changer", quoi: "bloqueur", pos: [-111, 228, 30], duree: 2.6, dit: "Pose-le : il ne doit pas pouvoir être retiré sans le cadenas." },
      { g: "changer", quoi: "cadenas", pos: [-166, 178, 30], duree: 2.6, dit: "Ferme le cadenas." },
      { g: "retirer", quoi: "cle", vers: [260, -200, 320], duree: 2.4, dit: "Garde la clé sur toi." },
      { g: "changer", quoi: "etiquette", pos: [-300, 110, 50], duree: 2.8, dit: "Accroche l'étiquette « Travaux en cours, ne pas remettre », avec ton prénom et la date." },
      { g: "cadre", vers: ["disj", 0, -40, 80], large: 330 },
      { g: "dit", dit: "Préviens les personnes présentes. Le cadenas reste en place jusqu'à la fin du travail.", duree: 5.4 }
    ] },
    { titre: "Vérifier l'absence de tension sur place", gestes: [
      { g: "cadre", vers: ["boite", 0, 0, 50], large: 330 },
      { g: "dit", dit: "Repère tous les fils du point de travail, même ceux que tu ne toucheras pas.", duree: 4.6 },
      { g: "controler", avec: "vat", en: [875, 360, 79], duree: 4.6, garde: true, dit: "Mesure entre chaque paire de fils actifs : phase et neutre, et les phases entre elles s'il y en a plusieurs." },
      { g: "controler", avec: "vat", en: [969, 320, 79], duree: 3.6, garde: true, dit: "Puis entre chaque fil actif et la terre." },
      { g: "controler", avec: "vat", en: [932, 245, 79], duree: 5, dit: "Pendant la mesure : pointes tenues derrière les gardes, aucun doigt sur le métal, aucun autre fil touché." },
      { g: "dit", dit: "Un fil inconnu : mesure-le contre chacun des autres.", duree: 3.6 },
      { g: "dit", dit: "Une indication, même faible, ou une mesure impossible : arrête-toi.", duree: 4.2 }
    ] },
    { titre: "Recontrôler le VAT", gestes: [
      { g: "cadre", vers: ["prise", 40, 0, 60], large: 460 },
      { g: "controler", avec: "vat", en: ["prise", -9, 0, 42], duree: 5, voyant: "temoin3", dit: "Retourne sur la même source : le VAT doit de nouveau indiquer la tension." },
      { g: "dit", dit: "Il n'indique plus rien : remplace-le, puis recommence toutes les mesures.", duree: 4.4 },
      { g: "dit", dit: "Aucun moyen de le recontrôler : ne travaille pas.", duree: 3.4 }
    ] },
    { titre: "Travailler, sans relâcher", gestes: [
      { g: "cadre", vers: ["disj", 0, -40, 80], large: 330 },
      { g: "dit", dit: "Le cadenas reste posé jusqu'à la fin.", duree: 3 },
      { g: "cadre", vers: ["boite", 0, 0, 50], large: 330 },
      { g: "controler", avec: "vat", en: [875, 360, 79], duree: 3.8, dit: "Tu t'es éloigné : refais la vérification en revenant." },
      { g: "dit", dit: "Ne touche que les fils du point vérifié.", duree: 3 },
      { g: "dit", dit: "Le moindre doute : arrête, et recommence la vérification.", duree: 3.8 }
    ] },
    { titre: "Refermer et remettre le courant", gestes: [
      { g: "cadre", vers: ["boite", 0, 0, 50], large: 330 },
      { g: "dit", dit: "Vérifie que le travail est fini : chaque fil serré, aucun cuivre visible hors des bornes.", duree: 5.2 },
      { g: "changer", quoi: ["phase", "phase_cu", "neutre", "neutre_cu", "terre", "terre_cu"], pos: [0, 0, -95], duree: 2.2 },
      { g: "poser", quoi: "facade", de: [0, 0, 200], duree: 2.4, dit: "Remets tous les capots, façades et caches. Aucun conducteur ne doit rester accessible." },
      { g: "dit", dit: "Range les outils, et vérifie que personne d'autre ne travaille sur ce circuit.", duree: 4.6 },
      { g: "cadre", vers: [-800, 1330, 80], large: 560 },
      { g: "poser", quoi: "cle", de: [260, -200, 320], duree: 2 },
      { g: "changer", quoi: "etiquette", pos: [0, 0, 0], duree: 2.6, dit: "Retire toi-même ton cadenas et ton étiquette." },
      { g: "changer", quoi: "cadenas", pos: [0, 0, 0], duree: 2.6 },
      { g: "changer", quoi: "bloqueur", pos: [0, 0, 0], duree: 2.6 },
      { g: "cadre", vers: ["disj", 0, 0, 80], large: 260 },
      { g: "poser", quoi: "disj", de: [0, 0, 0], duree: 0.05 },
      { g: "changer", quoi: "disj", alpha: 1, duree: 0.6 },
      { g: "changer", quoi: "disj_bas", alpha: 0, duree: 0.6, dit: "Puis réenclenche." },
      { g: "cadre", vers: ["facade", 0, 0, 40], large: 420 },
      { g: "dit", dit: "Essaie l'appareil : il doit fonctionner normalement.", duree: 3.6 },
      { g: "dit", dit: "La protection saute, ça grésille, ça chauffe ou ça sent le chaud : coupe, laisse coupé, et ne réarme pas en boucle.", duree: 6.6 },
      { g: "dit", dit: "Recommence toute la mise en sécurité avant de rouvrir, ou appelle un électricien.", duree: 4.8 }
    ] }
  ]
});
