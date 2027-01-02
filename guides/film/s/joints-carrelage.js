// Film du tutoriel « Refaire des joints de carrelage ». Langage : docs/films-tutoriels.md.
Film.definir("joints-carrelage", {
  titre: "Refaire des joints de carrelage",
  lieu: { sorte: "piece", mur: "mur|#E4DED2", sol: "carrelage|#B9B4AA" },
  elements: {
    // La faïence : 4 × 3 carreaux de 20 cm, joints de 4 mm. Derrière, l'ancien mortier se voit dans les joints.
    fond: { f: "boite", en: [0, 1150, 0], l: 816, h: 612, ep: 5, mat: "enduit|#8A8679" },
    vieux_v1: { f: "boite", en: [-204, 1150, 5], l: 4, h: 612, ep: 2.1, mat: "enduit|#A49D8A" },
    vieux_v2: { f: "boite", en: [0, 1150, 5], l: 4, h: 612, ep: 2.1, mat: "enduit|#A49D8A" },
    vieux_v3: { f: "boite", en: [204, 1150, 5], l: 4, h: 612, ep: 2.1, mat: "enduit|#A49D8A" },
    vieux_h1: { f: "boite", en: [0, 1252, 5], l: 816, h: 4, ep: 2.1, mat: "enduit|#A49D8A" },
    vieux_h2: { f: "boite", en: [0, 1048, 5], l: 816, h: 4, ep: 2.1, mat: "enduit|#A49D8A" },
    carreaux: { f: "grille", en: [0, 1150], l: 200, h: 200, nu: 4, nv: 3, ep: 7, joint: 4, mat: "ceramique|#EEF1F0", fait: true },
    surface: { f: "zone", en: [0, 1150, 7.6], l: 816, h: 612 },
    // Les rainures vidées : elles apparaissent derrière le grattoir.
    vide_v1: { f: "ruban", en: [0, 0, 7], pts: [[-204, 1456, 7], [-204, 844, 7]], l: 4.6, ep: 0.05, mat: "mat|#2F2C28" },
    vide_v2: { f: "ruban", en: [0, 0, 7], pts: [[0, 1456, 7], [0, 844, 7]], l: 4.6, ep: 0.05, mat: "mat|#2F2C28" },
    vide_v3: { f: "ruban", en: [0, 0, 7], pts: [[204, 1456, 7], [204, 844, 7]], l: 4.6, ep: 0.05, mat: "mat|#2F2C28" },
    vide_h1: { f: "ruban", en: [0, 0, 7], pts: [[-408, 1252, 7], [408, 1252, 7]], l: 4.6, ep: 0.05, mat: "mat|#2F2C28" },
    vide_h2: { f: "ruban", en: [0, 0, 7], pts: [[-408, 1048, 7], [408, 1048, 7]], l: 4.6, ep: 0.05, mat: "mat|#2F2C28" },
    // Les morceaux restés aux croisements, puis la poussière au fond des rainures.
    m1: { f: "disque", en: [-204, 1252, 7.3], d: 13, ep: 1.6, mat: "enduit|#9C9584" },
    m2: { f: "disque", en: [0, 1252, 7.3], d: 12, ep: 1.6, mat: "enduit|#9C9584" },
    m3: { f: "disque", en: [204, 1048, 7.3], d: 13, ep: 1.6, mat: "enduit|#9C9584" },
    m4: { f: "disque", en: [0, 1048, 7.3], d: 12, ep: 1.6, mat: "enduit|#9C9584" },
    p1: { f: "disque", en: [-300, 1048, 7.3], d: 12, ep: 0.8, mat: "enduit|#CDC6B2" },
    p2: { f: "disque", en: [-110, 1048, 7.3], d: 10, ep: 0.8, mat: "enduit|#CDC6B2" },
    p3: { f: "disque", en: [120, 1048, 7.3], d: 12, ep: 0.8, mat: "enduit|#CDC6B2" },
    p4: { f: "disque", en: [310, 1048, 7.3], d: 10, ep: 0.8, mat: "enduit|#CDC6B2" },
    p5: { f: "disque", en: [-250, 1252, 7.3], d: 12, ep: 0.8, mat: "enduit|#CDC6B2" },
    p6: { f: "disque", en: [70, 1252, 7.3], d: 10, ep: 0.8, mat: "enduit|#CDC6B2" },
    p7: { f: "disque", en: [280, 1252, 7.3], d: 12, ep: 0.8, mat: "enduit|#CDC6B2" },
    // Le mortier étalé sur les carreaux (moitié haute, moitié basse), puis les joints neufs.
    film_h: { f: "zone", en: [0, 1303, 7.3], l: 816, h: 306, ep: 0.3, sens: "u", mat: "enduit|#B4B3AD", mat2: "enduit|#EEF1F0" },
    film_b: { f: "zone", en: [0, 997, 7.3], l: 816, h: 306, ep: 0.3, sens: "u", mat: "enduit|#B4B3AD", mat2: "enduit|#EEF1F0" },
    jn_v1: { f: "boite", en: [-204, 1150, 7.65], l: 5, h: 612, ep: 0.2, mat: "enduit|#B4B3AD" },
    jn_v2: { f: "boite", en: [0, 1150, 7.65], l: 5, h: 612, ep: 0.2, mat: "enduit|#B4B3AD" },
    jn_v3: { f: "boite", en: [204, 1150, 7.65], l: 5, h: 612, ep: 0.2, mat: "enduit|#B4B3AD" },
    jn_h1: { f: "boite", en: [0, 1252, 7.65], l: 816, h: 5, ep: 0.2, mat: "enduit|#B4B3AD" },
    jn_h2: { f: "boite", en: [0, 1048, 7.65], l: 816, h: 5, ep: 0.2, mat: "enduit|#B4B3AD" },
    // Au sol, sous la faïence : l'aspirateur, les deux seaux, le sac de mortier, les protections, les chiffons.
    aspirateur: { f: "objet", b: "aspirateur_main", sur: "sol", en: [-800, 640] },
    seau_eau: { f: "objet", b: "deux_seaux", k: 1, sur: "sol", en: [-250, 720] },
    seau: { f: "objet", b: "seau", sur: "sol", en: [300, 700] },
    mortier: { f: "disque", sur: "sol", en: [300, 700, 150], d: 262, ep: 3, mat: "enduit|#B4B3AD" },
    sac: { f: "objet", b: "mortier_joint", sur: "sol", en: [680, 760] },
    gants: { f: "objet", b: "gants", sur: "sol", en: [1080, 420] },
    lunettes: { f: "objet", b: "lunettes", sur: "sol", en: [1030, 760] },
    masque: { f: "objet", b: "masque", sur: "sol", en: [1280, 720] },
    chiffons: { f: "objet", b: "chiffon", sur: "sol", en: [560, 260] }
  },
  etapes: [
    { titre: "Gratter", gestes: [
      { g: "cadre", vers: [150, 700], large: 2500 },
      { g: "dit", dit: "Des joints friables ou tachés se remplacent sans toucher aux carreaux.", duree: 3.6 },
      { g: "cadre", vers: [0, 1150], large: 900 },
      { g: "suivre", avec: "grattoir_triangulaire", quoi: "vide_v1", duree: 6, dit: "Suis chaque joint au grattoir sans appuyer sur l'émail." },
      { g: "suivre", avec: "grattoir_triangulaire", quoi: "vide_v2", duree: 6 },
      { g: "suivre", avec: "grattoir_triangulaire", quoi: "vide_v3", duree: 6, dit: "Descends d'au moins la moitié de l'épaisseur du carreau." },
      { g: "suivre", avec: "grattoir_triangulaire", quoi: "vide_h1", duree: 8 },
      { g: "montrer", quoi: ["p5", "p6", "p7"], de: [0, 3, 0], duree: 0.3 },
      { g: "suivre", avec: "grattoir_triangulaire", quoi: "vide_h2", duree: 8 },
      { g: "montrer", quoi: ["p1", "p2", "p3", "p4"], de: [0, 3, 0], duree: 0.3 },
      { g: "retirer", quoi: ["m1", "m2", "m4", "m3"], avec: "cutter", vers: [20, -40, 60], duree: 1.2, dit: "Retire les morceaux aux croisements." }
    ] },
    { titre: "Aspirer et humidifier", gestes: [
      { g: "cadre", vers: [-300, 760], large: 1900 },
      { g: "dit", dit: "Aspire toutes les rainures.", duree: 3 },
      { g: "cadre", vers: [0, 1150], large: 900 },
      { g: "changer", quoi: ["p1", "p2", "p3", "p4", "p5", "p6", "p7"], alpha: 0, duree: 4, dit: "Aspire toutes les rainures." },
      { g: "cadre", sur: "sol", vers: [-250, 720, 150], large: 800, el: 30 },
      { g: "tenir", avec: "eponge", sur: "sol", en: [-250, 720, 235], duree: 2.4 },
      { g: "cadre", vers: [0, 1150], large: 900 },
      { g: "essuyer", avec: "eponge", quoi: "surface", sens: "u", passes: 4, dit: "Passe l'éponge à peine humide." }
    ] },
    { titre: "Garnir", gestes: [
      { g: "cadre", sur: "sol", vers: [480, 700, 150], large: 900, el: 34 },
      { g: "montrer", quoi: "mortier", de: [0, 0, 0] },
      { g: "tenir", avec: "truelle", sur: "sol", en: [300, 700, 153], duree: 5, dit: "Gâche le mortier selon le sac, en pâte lisse, et laisse-le reposer quelques minutes." },
      { g: "attendre", duree: 3.4, dit: "Prépare seulement ce que tu poses en une vingtaine de minutes." },
      { g: "cadre", vers: [0, 1150], large: 900 },
      { g: "suivre", avec: "raclette", quoi: "film_h", pts: [[-370, 1190, 7.6], [-144, 1416, 7.6], [28, 1416, 7.6], [-198, 1190, 7.6], [-26, 1190, 7.6], [200, 1416, 7.6], [372, 1416, 7.6], [146, 1190, 7.6]], duree: 11, dit: "Étale en diagonale avec la raclette tenue à 45°, en appuyant pour faire entrer le mortier." },
      { g: "suivre", avec: "raclette", quoi: "film_b", pts: [[-370, 884, 7.6], [-144, 1110, 7.6], [28, 1110, 7.6], [-198, 884, 7.6], [-26, 884, 7.6], [200, 1110, 7.6], [372, 1110, 7.6], [146, 884, 7.6]], duree: 11 },
      { g: "montrer", quoi: ["jn_v1", "jn_v2", "jn_v3", "jn_h1", "jn_h2"], de: [0, 0, 0], duree: 0.05 },
      { g: "suivre", avec: "raclette", quoi: "film_h", part: false, ton: [0, 0.7], pts: [[-370, 1190, 7.9], [-144, 1416, 7.9], [28, 1416, 7.9], [-198, 1190, 7.9], [-26, 1190, 7.9], [200, 1416, 7.9], [372, 1416, 7.9], [146, 1190, 7.9]], duree: 10, dit: "Racle l'excédent, raclette presque à la verticale, toujours en diagonale." },
      { g: "suivre", avec: "raclette", quoi: "film_b", part: false, ton: [0, 0.7], pts: [[-370, 884, 7.9], [-144, 1110, 7.9], [28, 1110, 7.9], [-198, 884, 7.9], [-26, 884, 7.9], [200, 1110, 7.9], [372, 1110, 7.9], [146, 884, 7.9]], duree: 10 }
    ] },
    { titre: "Nettoyer", gestes: [
      { g: "cadre", vers: [0, 1150], large: 900 },
      { g: "attendre", duree: 4.5, dit: "Attends que le joint mate : 10 à 30 minutes selon le mortier et la pièce." },
      { g: "suivre", avec: "eponge", quoi: "film_h", part: false, ton: [0.7, 0.93], pts: [[-370, 1190, 7.9], [-144, 1416, 7.9], [28, 1416, 7.9], [-198, 1190, 7.9], [-26, 1190, 7.9], [200, 1416, 7.9], [372, 1416, 7.9], [146, 1190, 7.9]], duree: 11, dit: "Passe l'éponge bien essorée, en diagonale, sans appuyer." },
      { g: "cadre", sur: "sol", vers: [-250, 720, 150], large: 800, el: 30 },
      { g: "tenir", avec: "eponge", sur: "sol", en: [-250, 720, 235], duree: 3, dit: "Retourne-la à chaque passage et rince-la souvent." },
      { g: "cadre", vers: [0, 1150], large: 900 },
      { g: "suivre", avec: "eponge", quoi: "film_b", part: false, ton: [0.7, 0.93], pts: [[-370, 884, 7.9], [-144, 1110, 7.9], [28, 1110, 7.9], [-198, 884, 7.9], [-26, 884, 7.9], [200, 1110, 7.9], [372, 1110, 7.9], [146, 884, 7.9]], duree: 11 }
    ] },
    { titre: "Finir", gestes: [
      { g: "cadre", vers: [0, 1150], large: 900 },
      { g: "essuyer", avec: "chiffon", quoi: "film_h", sens: "u", passes: 1, efface: "film_h", dit: "Le lendemain, essuie le voile au chiffon sec." },
      { g: "essuyer", avec: "chiffon", quoi: "film_b", sens: "u", passes: 1, efface: "film_b" },
      { g: "attendre", duree: 4.5, dit: "Attends le délai du sac avant de mouiller la zone." }
    ] }
  ]
});
