// Film du tutoriel « Changer un flexible de douche ». Langage : docs/films-tutoriels.md.
Film.definir("flexible-douche", {
  titre: "Changer un flexible de douche",
  lieu: { sorte: "piece", mur: "mur|#E6E9E6", sol: "carrelage|#C9C4BA" },
  elements: {
    // La douche : son receveur et sa colonne (le flexible en place fait partie de la colonne).
    receveur: { f: "boite", sur: "sol", en: [250, 550], l: 900, h: 900, ep: 45, r: 12, mat: "ceramique|#F6F6F3" },
    douche: { f: "objet", b: "colonne_douche", k: 0, debout: true, en: [250, 1450] },
    // Une console à côté de la douche, pour poser le matériel.
    console_g: { f: "boite", en: [-996, 425], l: 28, h: 850, ep: 330, mat: "chene|#C9A77A" },
    console_d: { f: "boite", en: [-124, 425], l: 28, h: 850, ep: 330, mat: "chene|#C9A77A" },
    console: { f: "boite", en: [-560, 864], l: 900, h: 28, ep: 340, r: 2, mat: "chene|#C9A77A" },
    neuf: { f: "objet", b: "flexible_douche", k: 0, centre: false, sur: "sol", en: [-400, 825, 878] },
    joints: { f: "objet", b: "joints", sur: "sol", en: [-680, 735, 878] },
    essuie: { f: "objet", b: "essuie_tout", k: 0, ech: 0.5, sur: "sol", en: [-850, 910, 878] },
    vinaigre: { f: "objet", b: "vinaigre", sur: "sol", en: [-950, 740, 878] },
    chiffon: { f: "objet", b: "essuie_tout", k: 1, ech: 0.5, sur: "sol", en: [-820, 720, 878] },
    // L'ancien flexible une fois dévissé, les vieux joints restés au fond, les joints neufs, la feuille d'essuie-tout.
    ancien: { f: "objet", b: "flexible_douche", k: 0, sur: "sol", en: [-560, 400, 0] },
    vieux_r: { f: "objet", b: "flexible_douche", k: 1, ech: 0.8, cache: true, sur: "sol", en: [247, 911, 1146] },
    vieux_p: { f: "objet", b: "flexible_douche", k: 2, ech: 0.8, cache: true, sur: "sol", en: [254, 869, 1512] },
    nj_a: { f: "objet", b: "flexible_douche", k: 1, tourne: [90, 0, 0], sur: "sol", en: [-536, 748, 888] },
    nj_b: { f: "objet", b: "flexible_douche", k: 2, tourne: [90, 0, 0], sur: "sol", en: [-424, 693, 888] },
    feuille: { f: "boite", sur: "sol", en: [247, 868, 1128], l: 120, h: 70, ep: 2, mat: "papier|#FFFFFF" }
  },
  etapes: [
    { titre: "Dévisser", gestes: [
      { g: "cadre", vers: [-150, 1150, 150], large: 2300 },
      { g: "dit", dit: "Le robinet de la douche fermé suffit : pas besoin de couper l'eau du logement.", duree: 4.5 },
      { g: "cadre", vers: [254, 1540, 131], large: 400 },
      { g: "dit", dit: "Dévisse le pommeau, à la main d'abord.", duree: 4.5 },
      { g: "cadre", vers: [247, 1150, 89], large: 420 },
      { g: "dit", dit: "Dévisse côté robinet.", duree: 4 },
      { g: "changer", quoi: "chiffon", pos: [1067, 191, 259], duree: 2.8, dit: "Avec la clé, entoure l'écrou d'un chiffon : il ne marque pas le chrome." },
      { g: "tenir", avec: "cle_molette", sur: "sol", en: [247, 911, 1150], angle: -115, duree: 1.6, garde: true },
      { g: "tenir", avec: "cle_molette", sur: "sol", en: [247, 911, 1150], angle: -60, duree: 0.7, garde: true },
      { g: "tenir", avec: "cle_molette", sur: "sol", en: [247, 911, 1150], angle: -115, duree: 0.7, garde: true },
      { g: "tenir", avec: "cle_molette", sur: "sol", en: [247, 911, 1150], angle: -60, duree: 0.9 },
      { g: "changer", quoi: "chiffon", pos: [0, 0, 0], duree: 2.4 },
      { g: "cadre", vers: [-150, 700, 300], large: 1900 },
      { g: "poser", quoi: "ancien", de: [807, 420, 1040], duree: 3.2 },
      { g: "cadre", vers: [247, 1146, 89], large: 240 },
      { g: "poser", quoi: "vieux_r", de: [0, 0, 0], duree: 0.3 },
      { g: "retirer", quoi: "vieux_r", vers: [-30, -90, -50], duree: 2.6, dit: "Retire les vieux joints restés au fond." },
      { g: "cadre", vers: [254, 1512, 131], large: 240 },
      { g: "poser", quoi: "vieux_p", de: [0, 0, 0], duree: 0.3 },
      { g: "retirer", quoi: "vieux_p", vers: [-30, -90, -50], duree: 2.6 },
      { g: "cadre", vers: [-860, 960, 200], large: 520, el: 30 },
      { g: "dit", dit: "Détartre les filetages au vinaigre si besoin.", duree: 4 },
      { g: "cadre", vers: [247, 1150, 89], large: 380 },
      { g: "changer", quoi: "chiffon", pos: [1067, 171, 272], duree: 2.8 },
      { g: "changer", quoi: "chiffon", pos: [1079, 165, 272], duree: 0.7 },
      { g: "changer", quoi: "chiffon", pos: [1055, 177, 272], duree: 0.7 },
      { g: "changer", quoi: "chiffon", pos: [1079, 165, 272], duree: 0.7 },
      { g: "changer", quoi: "chiffon", pos: [0, 0, 0], duree: 2.4 },
      { g: "attendre", duree: 3.5, dit: "Les deux filetages sont propres, sans ancien joint au fond." }
    ] },
    { titre: "Poser les joints", gestes: [
      { g: "cadre", vers: [-560, 930, 200], large: 1000, el: 32 },
      { g: "dit", dit: "Un joint plat neuf à chaque bout : c'est lui qui fait l'étanchéité, pas le serrage.", duree: 4.5 },
      { g: "cadre", vers: [-480, 905, 290], large: 210, el: 22 },
      { g: "poser", quoi: "nj_a", de: [-120, -60, 30], duree: 2.8, dit: "Place un joint dans chaque écrou." },
      { g: "poser", quoi: "nj_b", de: [-220, -20, 30], duree: 2.8 },
      { g: "dit", dit: "Vérifie qu'il est bien à plat.", duree: 4 },
      { g: "dit", dit: "Un joint par écrou, jamais deux.", duree: 3.5 },
      { g: "cadre", vers: [-420, 910, 175], large: 520, el: 36 },
      { g: "dit", dit: "Lis l'emballage : un bout conique ne prend pas de joint.", duree: 4.5 },
      { g: "dit", dit: "Pas de téflon : avec un joint plat, il ne sert à rien.", duree: 4 }
    ] },
    { titre: "Visser", gestes: [
      { g: "cadre", vers: [-80, 1080, 150], large: 1500 },
      { g: "changer", quoi: ["neuf", "nj_a", "nj_b"], pos: [520, 60, 240], alpha: 0, duree: 4 },
      { g: "cadre", vers: [247, 1150, 89], large: 400 },
      { g: "dit", dit: "Visse d'abord à la main, sans croiser le filetage.", duree: 4.5 },
      { g: "dit", dit: "Le filetage force dès le premier tour : il est croisé. Dévisse, réaligne et recommence à la main.", duree: 5.5 },
      { g: "cadre", vers: [254, 1540, 131], large: 400 },
      { g: "dit", dit: "Visse à la main jusqu'au contact.", duree: 4 },
      { g: "cadre", vers: [250, 1330, 110], large: 760 },
      { g: "dit", dit: "Ajoute au plus un quart de tour.", duree: 4 },
      { g: "dit", dit: "Serrer davantage écrase le joint, et un joint écrasé fuit.", duree: 4.5 }
    ] },
    { titre: "Tester", gestes: [
      { g: "cadre", vers: [250, 1450, 100], large: 1350 },
      { g: "dit", dit: "Ouvre l'eau une minute, en bougeant le pommeau.", duree: 4 },
      { g: "attendre", duree: 4 },
      { g: "cadre", vers: [247, 1140, 110], large: 380 },
      { g: "poser", quoi: "feuille", de: [-160, -200, -90], duree: 2.6, dit: "Passe un essuie-tout sous chaque raccord." },
      { g: "attendre", duree: 3 },
      { g: "cadre", vers: [254, 1510, 140], large: 380 },
      { g: "changer", quoi: "feuille", pos: [7, -42, 368], duree: 3 },
      { g: "attendre", duree: 3.5, dit: "Le papier reste sec." },
      { g: "changer", quoi: "feuille", pos: [-153, -242, 278], alpha: 0, duree: 2.2 },
      { g: "cadre", vers: [250, 1450, 100], large: 1350 },
      { g: "attendre", duree: 4.5, dit: "Regarde de nouveau le lendemain." }
    ] }
  ]
});
