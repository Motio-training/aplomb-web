// Film du tutoriel « Fixer un meuble haut ou une télé » : deux meubles hauts voisins de 80 cm, leur rail, un mur plein. Le scénario est fabriqué par un petit programme. Langage : docs/films-tutoriels.md.
(function () {
  var E = {}, LM = 800, HM = 700, PM = 320, B = 1420, HR = B + HM - 62;   // le meuble (l, h, p), son dessous au mur, le bas du rail
  var BLANC = "laque|#EFEDE6", FOND = "laque|#E3E0D7", CHANT = "laque|#F6F4EE", TRAIT = "#4A4843";
  function el(n, e) { E[n] = e; return n; }
  function g(nom, o) { return Object.assign({ g: nom }, o || {}); }

  // ------------------------------------------------------------ un meuble haut : la caisse, son dos en retrait, une tablette, la porte, ses deux crochets de réglage, sa vaisselle
  function meuble(p, sur, u, v, w, o) {   // u, v : le milieu du bas de sa face arrière ; w : l'écart au mur
    var n = [], x = Object.assign({}, o), C = { cache: x.cache };
    function b(k, e) { n.push(el(p + k, Object.assign({ sur: sur }, C, e))); }
    b("g", { f: "boite", en: [u - LM / 2 + 9, v + HM / 2, w], l: 18, h: HM, ep: PM, r: 1, mat: BLANC }); b("d", { f: "boite", en: [u + LM / 2 - 9, v + HM / 2, w], l: 18, h: HM, ep: PM, r: 1, mat: BLANC });
    b("b", { f: "boite", en: [u, v + 9, w], l: LM - 36, h: 18, ep: PM, mat: BLANC }); b("h", { f: "boite", en: [u, v + HM - 9, w], l: LM - 36, h: 18, ep: PM, mat: BLANC });
    b("f", { f: "boite", en: [u, v + HM / 2 - 40, w + 26], l: LM - 36, h: HM - 116, ep: 5, mat: FOND }); b("t", { f: "boite", en: [u, v + 345, w + 31], l: LM - 37, h: 18, ep: PM - 50, mat: BLANC });
    [-1, 1].forEach(function (s, i) { b("c" + i, { f: "objet", b: "rail_suspension", k: 1, tourne: [-90, 0, -90], ancre: [0.5, 1, 0], en: [u + s * (LM / 2 - 34), v + HM - 20, w - 4] }); });
    return n;
  }
  function assiettes(p, sur, liste) {   // des piles d'assiettes : un profil tourné autour de la verticale, posé sur la tablette
    return liste.map(function (q, i) {
      var pr = [], nb = q[3], R = q[4]; pr.push([0.1, 0]); for (var j = 0; j < nb; j++) { pr.push([R * 0.55, j * 9 + 0.5]); pr.push([R, j * 9 + 12]); pr.push([R - 1.5, j * 9 + 14.5]); if (j < nb - 1) pr.push([R * 0.66, j * 9 + 10.5]); } pr.push([R * 0.55, nb * 9 - 3]); pr.push([0.1, nb * 9 - 4]);
      return el(p + "as" + i, { f: "tour", sur: sur, en: [q[0], q[1], q[2]], profil: pr, mat: "ceramique|" + (i % 2 ? "#F3F1EA" : "#8FA9B4") });
    });
  }

  // ------------------------------------------------------------ étape 1 : le meuble debout au sol, sur la balance
  el("balance", { f: "objet", b: "balance_cuisine", ech: 1.7, sur: "sol", en: [-760, 330, 0] });
  // Au sol, u et le profond se lisent dans le repère du mur : le meuble est décrit comme contre un mur imaginaire à 500 du vrai.
  var PESE = meuble("p", "mur", -760, 78, 510);
  var PLATS = assiettes("p", "sol", [[-960, 340, 96, 8, 118], [-590, 340, 96, 5, 118], [-940, 340, 432, 6, 92], [-600, 340, 432, 7, 92]]);
  el("porte_p", { f: "boite", sur: "sol", en: [-150, 900, 0], l: LM - 4, h: 18, ep: HM - 4, r: 2, mat: CHANT });

  // ------------------------------------------------------------ étape 2 : le mur plein, un câble trouvé, le trou d'essai et sa poussière
  el("cable", { f: "trait", sur: "mur", pts: [[960, 300, 0.8], [960, 2350, 0.8]], l: 2.6, couleur: "#B4472E" });
  el("prise", { f: "objet", b: "prise", k: 0, debout: true, sur: "mur", en: [960, 300, 0] });
  el("essai", { f: "trou", sur: "mur", en: [-300, 1700], d: 5 });
  el("poudre", { f: "pate", sur: "mur", en: [-300, 1684, 0.2], d: 15, ep: 0.8, mat: "enduit|#B25F3F" });

  // ------------------------------------------------------------ étape 3 : la table de chantier et les fixations
  el("tret0", { f: "objet", b: "treteaux", k: 0, sur: "sol", en: [-560, -420, 0], tourne: [0, 0, 0] }); el("tret1", { f: "objet", b: "treteaux", k: 0, sur: "sol", en: [260, -420, 0] });
  el("plateau", { f: "boite", sur: "sol", en: [-150, -420, 736], l: 1500, h: 620, ep: 22, r: 2, mat: "contreplaque" });
  var ZT = 758, BRIQ = [];
  el("plein", { f: "boite", sur: "sol", en: [-640, -330, ZT], l: 210, h: 100, ep: 62, r: 3, mat: "mat|#A65B41" });
  el("plein_r", { f: "boite", sur: "sol", en: [-640, -330, ZT + 62], l: 210, h: 100, ep: 62, r: 3, mat: "mat|#A65B41" });
  el("chev_t", { f: "objet", b: "chevilles", k: 2, sur: "sol", en: [-690, -500, ZT], ech: 0.8 }); el("vis_t", { f: "objet", b: "chevilles", k: 0, sur: "sol", en: [-610, -500, ZT], ech: 0.9 });
  // la brique creuse : son tour et ses cloisons
  [[-230, -275, 260, 12, 0], [-230, -385, 260, 12, 0], [-354, -330, 12, 98, 0], [-106, -330, 12, 98, 0], [-271, -330, 8, 98, 0], [-189, -330, 8, 98, 0], [-230, -330, 236, 7, 0]].forEach(function (c, i) { BRIQ.push(el("creuse" + i, { f: "boite", sur: "sol", en: [c[0], c[1], ZT], l: c[2], h: c[3], ep: 150, mat: "mat|#B4674A" })); });
  el("tamis", { f: "tube", sur: "sol", pts: [[-300, -500, ZT + 9], [-190, -500, ZT + 9]], d: 16, mat: "grille|#8C9094" });
  el("tige", { f: "vis", sur: "sol", en: [-120, -500, ZT + 5], d: 8, long: 100, mat: "acier|#B9BDC0", cache: true });
  el("resine", { f: "objet", b: "pistolet_cartouche", sur: "sol", en: [-160, -610, ZT], ech: 0.8 });
  // la plaque sur montants : l'expansion et la traverse
  el("traverse", { f: "boite", sur: "sol", en: [310, -330, ZT], l: 460, h: 95, ep: 27, r: 2, mat: "resineux" });
  [150, 470].forEach(function (u, i) { [-354, -306].forEach(function (v, j) { el("vt" + i + j, { f: "vis", sur: "sol", en: [u, v, ZT + 27], d: 5.5, long: 60, mat: "acier|#C8B06A" }); }); });
  el("expans", { f: "objet", b: "chevilles", k: 7, sur: "sol", en: [200, -520, ZT] });

  el("scotch", { f: "ruban", sur: "sol", pts: [[-20, -640, ZT + 0.6], [60, -640, ZT + 0.6]], l: 19, ep: 0.4, mat: "papier|#D9B441", fait: true });
  var TABLE = ["tret0", "tret1", "plateau", "plein", "plein_r", "chev_t", "vis_t", "tamis", "resine", "traverse", "expans", "scotch"].concat(BRIQ);

  // ------------------------------------------------------------ étapes 4 et 5 : la ligne, les croix, les trous, les chevilles, le rail
  el("ligne", { f: "trait", sur: "mur", pts: [[-806, HR + 22, 0.8], [806, HR + 22, 0.8]], l: 2, couleur: TRAIT });
  var AX = [-600, -200, 200, 600], CROIX = AX.map(function (u, i) { return el("croix" + i, { f: "trait", sur: "mur", pts: [[u, HR - 12, 0.8], [u, HR + 56, 0.8]], l: 2, couleur: TRAIT }); });
  var TROUS = AX.map(function (u, i) { return el("t" + i, { f: "trou", sur: "mur", en: [u, HR + 22], d: 10 }); }), CH = AX.map(function (u, i) { return el("ch" + i, { f: "cheville", sur: "mur", en: [u, HR + 22, 0], d: 10, long: 60 }); });
  var RAILS = [-600, -300, 0, 300, 600].map(function (u, i) { return el("rail" + i, { f: "objet", b: "rail_suspension", k: 0, debout: true, sur: "mur", en: [u, HR + 20, 0.6] }); });
  var VIS = AX.map(function (u, i) { return el("v" + i, { f: "vis", sur: "mur", en: [u, HR + 18, 3], d: 6, long: 70, mat: "acier|#B9BDC0" }); });

  // ------------------------------------------------------------ étape 6 : les deux meubles au mur, leurs portes, les équerres du bas, le serre-joint, les vis d'assemblage
  var M1 = meuble("m", "mur", -LM / 2 - 0.5, B, 6), M2 = meuble("n", "mur", LM / 2 + 0.5, B, 6);
  el("porte_m", { f: "boite", sur: "mur", en: [-LM / 2 - 0.5, B + HM / 2, 8 + PM], l: LM - 4, h: HM - 4, ep: 18, r: 2, mat: CHANT }); el("porte_n", { f: "boite", sur: "mur", en: [LM / 2 + 0.5, B + HM / 2, 8 + PM], l: LM - 4, h: HM - 4, ep: 18, r: 2, mat: CHANT });
  el("po_m", { f: "boite", sur: "mur", en: [-52, B + 90, 26 + PM], l: 12, h: 128, ep: 22, r: 5, mat: "inox|#B9BDC0" }); el("po_n", { f: "boite", sur: "mur", en: [52, B + 90, 26 + PM], l: 12, h: 128, ep: 22, r: 5, mat: "inox|#B9BDC0" });
  [-400, 400].forEach(function (u, i) {
    el("eq" + i, { f: "boite", sur: "mur", en: [u, B - 22, 0.5], l: 40, h: 44, ep: 2.5, r: 1, mat: "acier|#B9BDC0" }); el("er" + i, { f: "boite", sur: "mur", en: [u, B - 1.3, 0.5], l: 40, h: 2.5, ep: 46, r: 1, mat: "acier|#B9BDC0" });
    el("ve" + i, { f: "vis", sur: "mur", en: [u, B - 28, 3], d: 6, long: 50, mat: "acier|#B9BDC0" });
  });
  el("serre", { f: "objet", b: "serre_joint", k: 0, sur: "mur", tourne: [180, 0, 60], ancre: [0, 0.5, 0], en: [-72, B + 500, PM - 62] });
  var FACE = { sur: "mur", vers: [0, 1560, 0], large: 2700, az: -18, el: 4 };

  Film.definir("meuble-haut-tele", {
    titre: "Fixer un meuble haut ou une télé",
    lieu: { sorte: "piece", sur: "mur", mur: "mur|#CBD3CB", sol: "parquet|#B98E5F", supports: { cote: { o: [-360, 0, 0], u: [0, -1, 0], v: [0, 0, 1], main: [0.5, -0.86], vue: [40, 8] } } },
    elements: E,
    etapes: [
      { titre: "Calculer le poids", gestes: [
        g("cadre", { sur: "sol", vers: [-650, 360, 330], large: 2000, az: -28, el: 14 }), g("attendre", { duree: 1.4 }),
        g("poser", { quoi: PESE, ensemble: true, de: [0, 260, 0], duree: 2.2, dit: "Relève le poids à vide du meuble ou de la télé." }), g("attendre", { duree: 1.6 }),
        g("poser", { quoi: PLATS, de: [0, -260, 60], duree: 0.8, dit: "Ajoute le contenu et le poids du support." }), g("attendre", { duree: 1.4 }),
        g("tenir", { avec: "metre", sur: "cote", en: [500, 78 + HM - 140, 0], long: 320, angle: 0, duree: 2.6, dit: "Mesure la profondeur : au-delà de 20 cm, compte l'effet de levier." })
      ] },
      { titre: "Reconnaître le mur", gestes: [
        g("cadre", FACE),
        g("suivre", { avec: "detecteur", sur: "mur", pts: [[-700, 1700, 0], [1060, 1700, 0]], duree: 5, dit: "Passe le détecteur et trace les montants, les câbles et les tuyaux." }),
        g("tracer", { quoi: "cable", duree: 2.4 }),
        g("cadre", { sur: "mur", vers: [-300, 1690, 0], large: 420, az: -26, el: 6 }),
        g("percer", { quoi: "essai", avec: "perceuse_percussion", prof: 60, duree: 2.6, dit: "Perce un trou d'essai de 4 mm derrière le futur meuble." }), g("montrer", { quoi: "poudre" }),
        g("attendre", { duree: 2.4, dit: "Regarde la poussière et mesure l'épaisseur avant le vide." })
      ] },
      { titre: "Choisir la fixation", gestes: [
        g("cadre", { sur: "sol", vers: [-300, -420, 700], large: 1900, az: -20, el: 22 }), g("poser", { quoi: TABLE, ensemble: true, de: [0, -900, 0], duree: 1.2 }),
        g("cadre", { sur: "sol", vers: [-650, -400, ZT + 40], large: 620, az: -20, el: 30 }), g("attendre", { duree: 3, dit: "Béton, brique pleine : cheville nylon longue, vis de 6 mm au moins." }),
        g("cadre", { sur: "sol", vers: [-230, -430, ZT + 50], large: 700, az: -20, el: 32 }), g("attendre", { duree: 3, dit: "Brique creuse, parpaing : scellement chimique avec tamis." }),
        g("cadre", { sur: "sol", vers: [300, -400, ZT + 30], large: 700, az: -20, el: 32 }), g("visser", { quoi: ["vt00", "vt01", "vt10", "vt11"], duree: 0.9, dit: "Plaques sur montants : traverse en bois vissée dans au moins deux montants, deux vis par montant." }), g("attendre", { duree: 1 }),
        g("cadre", FACE), g("retirer", { quoi: TABLE.concat(["vt00", "vt01", "vt10", "vt11"]), ensemble: true, vers: [0, -900, 0], duree: 1 })
      ] },
      { titre: "Tracer et percer", gestes: [
        g("cadre", { sur: "mur", vers: [0, HR, 0], large: 2000, az: -18, el: 2 }),
        g("tenir", { avec: "niveau", sur: "mur", en: [-300, HR + 22, 0], angle: 0, duree: 1.4 }), g("tracer", { quoi: "ligne", duree: 2.4, dit: "Trace la ligne de niveau et l'axe des trous." }), g("tracer", { quoi: "croix0", duree: 0.5 }), g("tracer", { quoi: "croix1", duree: 0.5 }), g("tracer", { quoi: "croix2", duree: 0.5 }), g("tracer", { quoi: "croix3", duree: 0.5 }),
        g("suivre", { avec: "detecteur", sur: "mur", pts: [[-680, HR + 22, 0], [680, HR + 22, 0]], duree: 3, dit: "Refais passer le détecteur sur chaque croix." }),
        g("cadre", { sur: "mur", vers: [-200, HR, 0], large: 1250, az: -24, el: 4 }),
        g("percer", { quoi: TROUS, avec: "perceuse_percussion", prof: 65, duree: 1.7, dit: "Perce droit, puis aspire la poussière du trou." }),
        g("enfoncer", { quoi: CH, coups: 3, dit: "Enfonce la cheville : elle doit entrer au marteau, sans flotter." })
      ] },
      { titre: "Fixer le rail ou le support", gestes: [
        g("cadre", { sur: "mur", vers: [0, HR, 0], large: 2000, az: -18, el: 6 }),
        g("poser", { quoi: RAILS, ensemble: true, de: [0, -30, 200], duree: 1.6 }),
        g("visser", { quoi: VIS[1], duree: 1.8, dit: "Pose une vis au centre, sans serrer." }),
        g("tenir", { avec: "niveau", sur: "mur", en: [0, HR + 48, 0], angle: 0, duree: 2, dit: "Mets le rail de niveau et pose les autres vis." }),
        g("visser", { quoi: [VIS[2], VIS[0], VIS[3]], duree: 1.1 }),
        g("cadre", { sur: "mur", vers: [-450, HR + 20, 0], large: 620, az: -34, el: 14 }), g("attendre", { duree: 2.4, dit: "Tire vers le bas puis vers toi, à deux mains : rien ne doit bouger." })
      ] },
      { titre: "Accrocher et verrouiller", gestes: [
        g("cadre", FACE), g("poser", { quoi: M1, ensemble: true, de: [0, 40, 420], duree: 3, dit: "Levez à deux et engagez les deux crochets." }),
        g("cadre", { sur: "mur", vers: [-800, HR + 30, 60], large: 300, az: -70, el: 4 }), g("changer", { quoi: ["mg"], alpha: 0.18, duree: 0.7 }), g("attendre", { duree: 2.6, dit: "Vérifiez de côté qu'ils sont bien descendus dans le rail." }), g("changer", { quoi: ["mg"], alpha: 1, duree: 0.6 }),
        g("cadre", FACE), g("poser", { quoi: M2, ensemble: true, de: [0, 40, 420], duree: 2.4 }),
        g("tenir", { avec: "niveau", sur: "mur", en: [0, B + HM + 2, PM], angle: 0, duree: 2, dit: "Règle le niveau dans les deux sens." }),
        g("cadre", { sur: "mur", vers: [30, B + 470, PM], large: 560, az: -24, el: 10 }),
        g("poser", { quoi: "serre", de: [0, 0, 240], duree: 1.2, dit: "Relie deux meubles voisins avec leurs vis d'assemblage, serre-joint en place." }), g("attendre", { duree: 1.6 }), g("retirer", { quoi: "serre", vers: [0, 0, 240], duree: 0.8 }),
        g("cadre", { sur: "mur", vers: [0, B - 10, 100], large: 1350, az: -18, el: -16 }),
        g("poser", { quoi: ["eq0", "er0", "eq1", "er1"], ensemble: true, de: [0, -120, 60], duree: 1.2, dit: "Verrouille : vis de sécurité de la télé, ou équerre basse du meuble." }), g("visser", { quoi: ["ve0", "ve1"], duree: 1.2 }),
        g("cadre", FACE), g("poser", { quoi: ["porte_m", "po_m"], ensemble: true, de: [0, 0, 260], duree: 1.2 }), g("poser", { quoi: ["porte_n", "po_n"], ensemble: true, de: [0, 0, 260], duree: 1.2 }), g("attendre", { duree: 2.6 })
      ] }
    ]
  });
})();
