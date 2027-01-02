// Film du tutoriel « Reboucher un trou dans un mur ». Langage : docs/films-tutoriels.md.
Film.definir("reboucher-trou", {
  titre: "Reboucher un trou dans un mur",
  lieu: { sorte: "piece", mur: "mur|#E9E3D6" },
  elements: {
    trou: { f: "trou", en: [0, 1250], d: 9, eclat: 4, mat_eclat: "enduit|#CFC8B8" },
    cheville: { f: "cheville", en: [0, 1250], d: 8, long: 34, mat: "plastique|#B5503C" },
    pot: { f: "objet", b: "enduit_rebouchage", sur: "sol", en: [430, 760] },
    seau: { f: "objet", b: "seau", sur: "sol", en: [820, 700] },
    abrasif: { f: "objet", b: "abrasif", k: 0, sur: "sol", en: [-420, 760], ech: 0.6 },
    lunettes: { f: "objet", b: "lunettes", sur: "sol", en: [-820, 740] },
    enduit: { f: "zone", rond: true, en: [0, 1250], l: 80, h: 66, ep: 0.9, plein: true, mat: "enduit|#CFCBC2", mat2: "enduit|#F4F2EC" },
    retouche: { f: "zone", rond: true, en: [0, 1250], l: 170, h: 140, ep: 0.25, plein: true, mat: "mur|#F2EFE8" }
  },
  etapes: [
    { titre: "Préparer le trou", gestes: [
      { g: "cadre", vers: "trou", large: 520 },
      { g: "retirer", quoi: "cheville", avec: "pince", vers: [0, 0, 150], duree: 2.4, dit: "Retire la cheville à la pince, en tirant bien droit." },
      { g: "couper", avec: "cutter", sur: "mur", pts: [[14, 1250], [10, 1260], [0, 1264], [-10, 1260], [-14, 1250], [-10, 1240], [0, 1236], [10, 1240], [14, 1250]], duree: 4, dit: "Coupe au cutter la collerette de peinture soulevée autour du trou." },
      { g: "gratter", avec: "couteau", quoi: "enduit", depose: false, passes: 2, dit: "Gratte avec l'angle du couteau tout ce qui s'effrite." },
      { g: "essuyer", avec: "eponge", quoi: "retouche", passes: 1, dit: "Souffle la poussière, puis passe l'éponge à peine humide." }
    ] },
    { titre: "Reboucher", gestes: [
      { g: "cadre", vers: ["pot", 180, -40, 120], large: 900, el: 34 },
      { g: "dit", dit: "Prépare un peu d'enduit.", duree: 3 },
      { g: "cadre", vers: ["seau", 0, 0, 200], large: 700, el: 40 },
      { g: "tenir", avec: "couteau", en: ["seau", 0, 0, 240], duree: 5, dit: "En poudre : verse la poudre dans l'eau, puis mélange." },
      { g: "attendre", duree: 3, dit: "Vise une pâte épaisse, sans grumeaux." },
      { g: "cadre", vers: "trou", large: 480 },
      { g: "dit", dit: "Prends une noisette sur le bord de la lame.", duree: 3 },
      { g: "etaler", avec: "couteau", quoi: "enduit", sens: "u", dit: "Pousse-la au fond du trou, en passant en travers." },
      { g: "etaler", avec: "couteau", quoi: "enduit", depose: false, sens: "v", incl: 14, dit: "Repasse dans l'autre sens, lame presque à plat, pour racler l'excédent." },
      { g: "attendre", duree: 4.5, dit: "Trou profond : remplis en deux fois, après séchage de la première passe." }
    ] },
    { titre: "Laisser sécher", gestes: [
      { g: "cadre", vers: "trou", large: 420 },
      { g: "attendre", duree: 4.5, dit: "Laisse sécher le temps indiqué sur l'emballage." },
      { g: "changer", quoi: "enduit", ton: 1, duree: 4.5, dit: "L'enduit est sec quand sa teinte est claire partout, jusqu'au centre." },
      { g: "attendre", duree: 5, dit: "S'il s'est creusé en séchant, repasse une fine couche et attends de nouveau." }
    ] },
    { titre: "Poncer", gestes: [
      { g: "cadre", vers: ["abrasif", -200, 0, 60], large: 1100, el: 38 },
      { g: "tenir", avec: "cale", en: ["abrasif", 0, 0, 40], duree: 4.5, dit: "Enroule l'abrasif autour de la cale." },
      { g: "cadre", vers: "trou", large: 520 },
      { g: "poncer", avec: "cale", quoi: "enduit", forme: "cercles", tours: 3, dit: "Ponce en petits cercles, sans appuyer. Vérifie avec la paume." },
      { g: "essuyer", avec: "chiffon", quoi: "retouche", passes: 1, dit: "Dépoussière." },
      { g: "peindre", avec: "pinceau", quoi: "retouche", sens: "v", dit: "Passe une touche de sous-couche avant la peinture." }
    ] }
  ]
});
