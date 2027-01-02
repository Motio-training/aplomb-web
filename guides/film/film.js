// Le film d'un tutoriel : un scénario (des éléments, des étapes, des gestes) devient une suite d'instants.
// Rien n'est filmé : Film.construire(scenario) date chaque geste, Film.etat(film, t) dit où est chaque chose à l'instant t.
// Avancer, reculer ou sauter donne toujours la même image. Ce fichier ne touche ni à la page ni à la 3D (scene.js s'en
// charge) : il se contrôle seul (outils/tests-calculs/film.test.js) et sert aussi à refuser un scénario mal écrit,
// qu'il vienne d'un tutoriel de l'appli ou d'un tutoriel sur mesure. Le langage est décrit dans docs/films-tutoriels.md.
// Cotes en millimètres. Repère du monde : x vers la droite, y vers le fond (on regarde depuis les y négatifs), z vers le haut.
"use strict";
var Film = (function () {
  var depot = {};
  function definir(id, sc) { sc.id = id; depot[id] = sc; }

  // ------------------------------------------------------------ les supports : là où l'on travaille
  // Un point se donne en [u, v] sur son support (u vers la droite, v le long du support), w s'en éloigne.
  // main : vers où part le manche d'un outil tenu contre ce support (vers celui qui regarde).
  // La pièce : 3,6 m de large et 2,6 m de profondeur, sauf si le lieu dit autrement (larg, prof, en mm) ; h : sa hauteur.
  // mur_g et mur_d : les murs de côté (u le long du mur, comme le v du sol à gauche et le v du plafond à droite).
  // lieu.supports : d'autres appuis, donnés dans le repère du monde (o, u, v, w) : la joue d'une solive, un rampant.
  function supports(lieu) {
    var h = (lieu && lieu.h) || 2500, pe = (lieu && lieu.etabli) || 900, dl = ((lieu && lieu.larg) || 3600) / 2, pr = (lieu && lieu.prof) || 2600;
    var S = {
      mur: { o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0], main: [0.34, -0.94], min: [-dl, 0], max: [dl, h] },
      sol: { o: [0, -1000, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1], main: [0.3, -0.954], min: [-dl, 1000 - pr], max: [dl, 1000] },
      plafond: { o: [0, -1000, h], u: [1, 0, 0], v: [0, -1, 0], w: [0, 0, -1], main: [0.3, 0.954], min: [-dl, -1000], max: [dl, pr - 1000] },
      etabli: { o: [0, -480, pe], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1], main: [0.3, -0.954], min: [-800, -350], max: [800, 350] },
      mur_g: { o: [-dl, -1000, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0], main: [-0.34, -0.94], min: [1000 - pr, 0], max: [1000, h] },
      mur_d: { o: [dl, -1000, 0], u: [0, -1, 0], v: [0, 0, 1], w: [-1, 0, 0], main: [0.34, -0.94], min: [-1000, 0], max: [pr - 1000, h] }
    };
    var plus = (lieu && lieu.supports) || {};
    Object.keys(plus).forEach(function (n) {
      var x = plus[n]; if (S[n] || !x || !Array.isArray(x.o) || !Array.isArray(x.u) || !Array.isArray(x.v)) return;
      var w = x.w || [x.u[1] * x.v[2] - x.u[2] * x.v[1], x.u[2] * x.v[0] - x.u[0] * x.v[2], x.u[0] * x.v[1] - x.u[1] * x.v[0]];
      S[n] = { o: x.o, u: x.u, v: x.v, w: w, main: x.main || [0.34, -0.94], min: x.min || [-1e5, -1e5], max: x.max || [1e5, 1e5], vue: x.vue || null };
    });
    return S;
  }
  function monde(S, u, v, w) { w = w || 0; return [S.o[0] + S.u[0] * u + S.v[0] * v + S.w[0] * w, S.o[1] + S.u[1] * u + S.v[1] * v + S.w[1] * w, S.o[2] + S.u[2] * u + S.v[2] * v + S.w[2] * w]; }
  function dir(S, du, dv) { var l = Math.hypot(du, dv) || 1; du /= l; dv /= l; return [S.u[0] * du + S.v[0] * dv, S.u[1] * du + S.v[1] * dv, S.u[2] * du + S.v[2] * dv]; }

  // ------------------------------------------------------------ les outils (modèles de la bibliothèque 3D, guides/3d/biblio)
  // b : le modèle ; k : lequel des objets du modèle quand il en montre plusieurs ; tete : la matière de la partie qui
  // travaille (lame, poils, manchon) : scene.js y trouve le point de travail et le sens du manche ; bord : le point de
  // travail est au bout de la tête (une lame) et non dessous (un manchon) ; patin : l'outil travaille à plat ;
  // droit : repère donné à la main, en mm (p le point de travail, m vers le corps de l'outil, d son dessus) ;
  // bout : « x- », le point de travail est au bout des x négatifs ; incl : angle du manche avec le support, en degrés ;
  // larg : largeur travaillée d'un passage ; vit : vitesse de la main, en mm par seconde ; suit : 1, le manche part
  // dans le sens de la marche (on tire l'outil vers soi), -1 à l'opposé (on le pousse) ; frappe : l'outil cogne (la face
  // qui frappe regarde le support) ; une scie se pose sur ses dents (son modèle est debout) ;
  // masse : le patin se centre sur le corps de l'outil et non sur son câble ; gros : c'est le gros bout qui travaille.
  // Ce qui vit dans la main (scene.js) : garde : les seules mailles du modèle à montrer (un chiffon et non la pile) ;
  // souple : la tête plie de tant de millimètres quand la main change de sens (poils, mousse, tissu) ; roule : la tête
  // tourne sur son axe selon le chemin parcouru (manchon) ; tourne : « tout », l'outil tourne sur lui-même en vissant,
  // ou la longueur du bout qui tourne, en mm depuis la pointe (mandrin et foret) ; va : [course, période], l'outil va
  // et vient le long de son manche pendant qu'il travaille (scie) ; vibre : le patin tremble de tant de mm (ponceuse) ;
  // etire : [de, à], la part de l'outil qui s'allonge, en fractions de sa longueur (le ruban du mètre) ;
  // penche : l'outil s'incline de tant de degrés au plus vers là où va la main.
  // frotte : l'outil frotte, gratte ou brasse sans largeur de passe : son geste ne passe pas au ralenti (voir « allure »).
  var OUTILS = {
    couteau: { b: "couteau", k: 1, tete: "acier", bord: 1, incl: 30, larg: 90, vit: 70, nom: "Couteau à enduire" },
    couteau_large: { b: "couteaux_joint", k: 2, droit: { p: [105, -84, 0], m: [0, 0, 1], d: [0.625, 0.78, 0] }, incl: 28, larg: 250, vit: 80, nom: "Couteau à enduire large" },
    grattoir: { b: "grattoir", tete: "acier", bord: 1, incl: 32, larg: 70, vit: 60, nom: "Grattoir" },
    cale: { b: "cale", k: 1, patin: 1, mou: 5, larg: 100, vit: 130, cercle: 1, nom: "Cale à poncer" },
    eponge: { b: "eponge", patin: 1, larg: 110, vit: 120, souple: 9, cercle: 1, nom: "Éponge" },
    chiffon: { b: "chiffon", garde: "^eponge002", ech: 0.62, patin: 1, larg: 160, vit: 120, souple: 16, cercle: 1, nom: "Chiffon" },
    crayon: { b: "crayon", k: 1, tete: "graphite", bord: 1, incl: 52, vit: 110, nom: "Crayon" },
    cutter: { b: "cutter", tete: "acier", bord: 1, incl: 36, vit: 60, nom: "Cutter" },
    pinceau: { b: "pinceau", tete: "soie", bord: 1, incl: 48, larg: 35, vit: 80, souple: 11, penche: 9, nom: "Pinceau à rechampir" },
    brosse_plate: { b: "brosse_spalter", tete: "soie", bord: 1, incl: 44, larg: 95, vit: 90, souple: 12, penche: 9, nom: "Brosse plate" },
    rouleau: { b: "rouleau", tete: "platre", droit: { p: [-119, 1, 0], m: [0.951, 0.309, 0], d: [0, 0, 1] }, pivot: 39, mou: 8, incl: 22, larg: 175, vit: 190, roule: 1, penche: 5, nom: "Rouleau" },
    spatule_crantee: { b: "spatule_crantee", patin: 1, roulis: 1, incl: 0, larg: 260, vit: 110, nom: "Spatule crantée" },
    taloche: { b: "truelle", k: 1, patin: 1, roulis: 1, larg: 250, vit: 110, nom: "Taloche" },
    truelle: { b: "truelle", k: 0, tete: "acier|inox", bord: 1, incl: 25, larg: 90, vit: 70, nom: "Truelle" },
    lisseuse: { b: "lisseuse", patin: 1, roulis: 1, larg: 270, vit: 110, nom: "Lisseuse" },
    raclette: { b: "raclette", patin: 1, roulis: 1, larg: 230, vit: 110, nom: "Raclette à joint" },
    pistolet: { b: "pistolet_cartouche", bout: "x-", incl: 42, vit: 40, suit: 1, nom: "Pistolet à cartouche" },
    tournevis: { b: "tournevis", k: 0, tete: "acier", bord: 1, incl: 90, tourne: "tout", nom: "Tournevis" },
    tournevis_cruciforme: { b: "tournevis", k: 1, tete: "acier", bord: 1, incl: 90, tourne: "tout", nom: "Tournevis cruciforme" },
    perceuse: { b: "perceuse_visseuse", droit: { p: [-121, 0, 182], m: [1, 0, 0], d: [0, 0, 1] }, incl: 90, tourne: 76, nom: "Perceuse-visseuse" },
    perforateur: { b: "perforateur", bout: "x-", incl: 90, tourne: 148, nom: "Perforateur" },
    visseuse: { b: "perceuse_visseuse", droit: { p: [-121, 0, 182], m: [1, 0, 0], d: [0, 0, 1] }, incl: 90, tourne: 60, nom: "Visseuse" },
    niveau: { b: "niveau", patin: 1, long: 400, nom: "Niveau à bulle" },
    regle: { b: "regle", ech: 0.852, patin: 1, droite: 1, long: 2000, nom: "Règle de 2 m" },
    metre: { b: "metre", patin: 1, long: 380, etire: [0, 0.73], nom: "Mètre ruban" },
    marteau: { b: "marteau", tete: "acier", frappe: 1, incl: 12, nom: "Marteau" },
    maillet: { b: "maillet", tete: "plastique_grain", frappe: 1, incl: 12, nom: "Maillet caoutchouc" },
    pince: { b: "pince_multiprise", tete: "acier", bord: 1, incl: 62, nom: "Pince multiprise" },
    pince_coupante: { b: "pince_coupante", tete: "acier", bord: 1, incl: 55, nom: "Pince coupante" },
    cle_molette: { b: "cle_molette", bout: "long", gros: 1, incl: 8, nom: "Clé à molette" },
    brosse: { b: "brosse", tete: "acier", mou: 5, incl: 14, larg: 120, vit: 130, cercle: 1, nom: "Brosse dure" },
    scie: { b: "scie_egoine", tete: "acier", incl: 24, vit: 30, suit: -1, va: [110, 1.15], nom: "Scie égoïne" },
    vat: { b: "vat_bipolaire", bout: "long", incl: 60, nom: "VAT" },
    couteau_angle: { b: "couteau_angle", tete: "inox", bord: 1, incl: 30, larg: 80, vit: 70, nom: "Couteau d'angle" },
    grattoir_triangulaire: { b: "grattoir_triangulaire", tete: "acier", bord: 1, incl: 34, vit: 50, frotte: 1, nom: "Grattoir triangulaire" },
    brosse_dure: { b: "brosse_dure", patin: 1, mou: 5, larg: 150, vit: 130, cercle: 1, nom: "Brosse dure" },
    balai: { b: "balai_chantier", droit: { p: [-494, -62, 0], m: [1080, 339, 0], d: [0, 0, 1] }, incl: 18, larg: 300, vit: 220, nom: "Balai" },
    rouleau_perche: { b: "rouleau_perche", tete: "platre|tissu|laine", droit: { p: [-599, -146, 7], m: [0.955, 0.298, 0], d: [0, 0, 1] }, pivot: 39, mou: 8, grand: 1, incl: 50, larg: 175, vit: 200, roule: 1, penche: 4, nom: "Rouleau sur perche" },
    rouleau_debulleur: { b: "rouleau_debulleur", droit: { p: [-245, -37, 0], m: [0.921, 0.39, 0], d: [0, 0, 1] }, pivot: 38, incl: 40, larg: 200, vit: 160, nom: "Rouleau débulleur" },
    regle_lissage: { b: "regle_lissage", patin: 1, droite: 1, larg: 500, vit: 100, long: 600, nom: "Règle de lissage" },
    rabot_platre: { b: "rabot_platre", patin: 1, larg: 40, vit: 110, nom: "Rabot à plâtre" },
    rabot: { b: "rabot", patin: 1, larg: 50, vit: 110, nom: "Rabot" },
    ponceuse: { b: "ponceuse", patin: 1, masse: 1, larg: 110, vit: 90, vibre: 0.9, nom: "Ponceuse" },
    scie_sauteuse: { b: "scie_sauteuse", patin: 1, droit: { p: [-108, 14, 26], m: [1, 0, 0], d: [0, 0, 1] }, vit: 28, suit: -1, nom: "Scie sauteuse" },
    scie_circulaire: { b: "scie_circulaire", patin: 1, droit: { p: [-55, -156, 48], m: [-339, 941, 0], d: [0, 0, 1] }, vit: 45, suit: -1, nom: "Scie circulaire" },
    scie_metaux: { b: "scie_metaux", tete: "acier_satine", incl: 10, vit: 22, suit: -1, va: [120, 1.2], nom: "Scie à métaux" },
    scie_dos: { b: "scie_dos", tete: "acier", incl: 10, vit: 26, suit: -1, va: [100, 1.1], nom: "Scie à dos" },
    carrelette: { b: "carrelette", patin: 1, long: 600, nom: "Carrelette" },
    agrafeuse: { b: "agrafeuse", patin: 1, nom: "Agrafeuse" },
    equerre: { b: "equerre_menuisier", patin: 1, droit: { p: [1, 3, 70], m: [0.978, -0.208, 0], d: [-0.208, -0.978, 0] }, long: 300, nom: "Équerre" },
    cordeau: { b: "cordeau", patin: 1, mou: 4, long: 150, nom: "Cordeau à tracer" },
    detecteur: { b: "detecteur", patin: 1, long: 160, vit: 60, nom: "Détecteur" },
    pied_coulisse: { b: "pied_coulisse", patin: 1, long: 230, nom: "Pied à coulisse" },
    decapeur: { b: "decapeur_thermique", bout: "long", incl: 40, vit: 25, frotte: 1, nom: "Décapeur thermique" },
    ciseau_bois: { b: "ciseau_seul", tete: "acier", bord: 1, incl: 30, vit: 40, nom: "Ciseau à bois" },
    pince_denuder: { b: "pince_denuder", tete: "acier", bord: 1, incl: 55, nom: "Pince à dénuder" },
    cisaille: { b: "cisaille_tole", tete: "acier", bord: 1, incl: 30, vit: 30, nom: "Cisaille" },
    coupe_tube: { b: "pince_coupe_tube", bout: "long", incl: 20, nom: "Coupe-tube" },
    massette: { b: "massette", tete: "acier", frappe: 1, incl: 12, nom: "Massette" },
    malaxeur: { b: "malaxeur", bout: "long", gros: 1, incl: 90, frotte: 1, nom: "Malaxeur" },
    perceuse_percussion: { b: "perceuse_percussion", k: 0, droit: { p: [-168, 2, 170], m: [1, 0, 0], d: [0, 0, 1] }, incl: 90, nom: "Perceuse à percussion" },
    tournevis_isole: { b: "tournevis_isoles", k: 0, tete: "acier", bord: 1, incl: 90, tourne: "tout", nom: "Tournevis isolé" },
    tournevis_petit: { b: "tournevis_petit", tete: "acier", bord: 1, incl: 90, tourne: "tout", nom: "Petit tournevis" },
    cle_plate: { b: "cles_plates", k: 0, bout: "long", incl: 8, nom: "Clé plate" },
    cle_allen: { b: "cles_allen", k: 0, bout: "long", incl: 80, nom: "Clé Allen" },
    cle_lavabo: { b: "cle_lavabo", bout: "long", incl: 80, nom: "Clé à lavabo" },
    cle_purge: { b: "cle_purge", bout: "long", incl: 80, nom: "Clé de purge" },
    serpilliere: { b: "serpilliere", ech: 0.7, patin: 1, larg: 300, vit: 200, souple: 18, nom: "Serpillière" },
    ventouse: { b: "ventouse", bout: "long", gros: 1, incl: 90, nom: "Ventouse" },
    dame: { b: "dame", droit: { p: [-1, 2, 0], m: [0, 0, 1], d: [0, 1, 0] }, incl: 90, frotte: 1, nom: "Dame" },
    lance: { b: "lance_pulverisateur", droit: { p: [287, -3, -146], m: [-1, 0, 0], d: [0, 0, 1] }, incl: 35, larg: 240, vit: 260, brume: [177, -3, 8], nom: "Lance de pulvérisateur" },
    griffes: { b: "rouleau_griffes", droit: { p: [-119, -1, 0], m: [0.949, 0.315, 0], d: [0, 0, 1] }, pivot: 23, tete: "^acier.?001", incl: 14, larg: 130, vit: 150, roule: 1, cercle: 1, nom: "Rouleau à griffes" },
    laine: { b: "laine_acier", patin: 1, larg: 110, vit: 120, cercle: 1, nom: "Laine d'acier" },
    seringue: { b: "seringue", droit: { p: [-96, 0, 2], m: [1, 0, 0], d: [0, 0, 1] }, incl: 62, vit: 60, nom: "Seringue" },
    pelle: { b: "pelle", bout: "long", gros: 1, incl: 40, frotte: 1, creuse: 1, nom: "Pelle" }
  };

  // Ce qui, dans un outil, entre dans la matière parce que c'est son rôle : les premiers millimètres depuis sa pointe (un
  // foret, un embout, une lame de cutter, le bord d'un couteau), ou « tete » (la lame d'une scie, les poils d'un pinceau qui
  // plient). Tout le reste ne doit entrer nulle part : volumes.js n'en garde que cela (outils/films/volumes.mjs).
  // Pour un outil qui perce, c'est aussi la longueur libre du foret : il ne descend jamais plus bas que son mandrin.
  var ENTRE = { couteau: 14, couteau_large: 14, grattoir: 14, cutter: 26, pinceau: "tete", brosse_plate: "tete", brosse: "tete", truelle: 14, pistolet: 8, crayon: 4, tournevis: 14, tournevis_cruciforme: 14,
    tournevis_isole: 14, tournevis_petit: 14, perceuse: 19, visseuse: 19, perforateur: 48, perceuse_percussion: 15, scie: "tete", scie_metaux: "tete", scie_dos: "tete", scie_sauteuse: { dessus: 2 }, scie_circulaire: { dessus: 2 },
    pince: 34, pince_coupante: 30, pince_denuder: 30, cle_molette: 30, cle_plate: 24, cle_allen: 24, cle_lavabo: 50, cle_purge: 24, cisaille: 70, coupe_tube: 60, vat: 12, couteau_angle: 14, grattoir_triangulaire: 16,
    ciseau_bois: 45, seringue: 14, malaxeur: 600, balai: { dessus: 30 }, pelle: 210, ventouse: 60, decapeur: 6 };

  // ------------------------------------------------------------ les formes des éléments
  // Chaque forme dit ses réglages obligatoires ; scene.js la dessine. « progressif » : l'élément n'existe que par le
  // geste qui le fait apparaître (un trait de crayon, une passe d'enduit, un cordon de mastic).
  var FORMES = {
    boite: { faut: ["l", "h", "ep"] },                    // une plaque, une planche, une plinthe, un carreau seul : l × h sur le support, ep d'épaisseur
    disque: { faut: ["d", "ep"] },
    halo: { faut: ["d"] },                                // la lueur d'une lampe sur un mur : pleine au milieu, fondue au bord
    profile: { faut: ["l", "coupe"] },                    // un profilé posé le long de u : sa coupe en [v, w] (gouttière, cornière, rail, moulure) ; ep : l'épaisseur de la tôle ; plein : une coupe pleine
    feuilles: { faut: ["l", "h"] },                       // des feuilles mortes en vrac sur l × h : ep, la hauteur du tas ; nb, leur nombre ; taille en mm
    tour: { faut: ["profil"] },                           // une pièce tournée autour de w : profil en [rayon, w] (abat-jour, cache, douille) ; dedans : la matière de l'intérieur
    pelure: { faut: ["l", "h"] },                         // un papier ou un film collé, que le geste « decoller » enroule en le détachant ; sens : « haut » (tiré du bas vers le haut) ou « bas » ; raies : ses teintes, en bandes de « pas » mm ; dos : l'envers ; mouille : la teinte qu'il prend une fois trempé (ton) ; rabat : un coin rabattu à plat au lieu d'un rouleau
    trou: { faut: ["d"] },
    fissure: { faut: ["pts"] },
    pate: { faut: ["d"], progressif: 1 },                 // une touche d'enduit ou de colle, ronde, qui s'étale
    zone: { faut: ["l", "h"], progressif: 1 },            // une surface couverte passe après passe (enduit, peinture, colle, primaire)
    cordon: { faut: ["pts", "d"], progressif: 1 },        // un cordon le long d'un chemin (mastic, colle, joint)
    trait: { faut: ["pts"], progressif: 1 },              // un trait de crayon
    ruban: { faut: ["pts", "l"], progressif: 1 },         // une bande posée le long d'un chemin (ruban de masquage, bande à joint)
    jet: { faut: ["pts", "d"], progressif: 1 },           // ce qui coule d'un bec ou d'un seau, de pts[0] à la fin : eau, mortier, béton ; grain : des grains (sable, terre, gravier). Geste « couler »
    grille: { faut: ["l", "h", "nu", "nv"], progressif: 1 },   // des carreaux, des lames, des dalles : posés un à un
    vis: { faut: ["d", "long"] },
    cheville: { faut: ["d", "long"] },
    tube: { faut: ["pts", "d"] },                         // un tuyau, un câble, une gaine : chemin en [u, v, w]
    objet: { faut: ["b"] }                                // un modèle de la bibliothèque 3D, posé sur le support
  };

  // ------------------------------------------------------------ petits calculs
  function doux(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  // Le geste d'une main : elle part doucement, file au milieu, se pose doucement (profil à secousse minimale).
  function main(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * x * (10 - 15 * x + 6 * x * x); }
  // Une passe d'outil : elle ralentit aux deux bouts sans s'arrêter net.
  function passe(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return 0.42 * x + 0.58 * x * x * (3 - 2 * x); }
  function mel(a, b, k) { if (typeof a === "number") return a + (b - a) * k; return a.map(function (v, i) { return v + (b[i] - v) * k; }); }
  function longueur(pts) { var l = 0; for (var i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], (pts[i][2] || 0) - (pts[i - 1][2] || 0)); return l; }
  // Le point d'un chemin à la fraction k de sa longueur, et le sens de la marche à cet endroit.
  function surChemin(pts, k) {
    var L = longueur(pts), s = Math.max(0, Math.min(1, k)) * L, i, d;
    for (i = 1; i < pts.length; i++) {
      d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], (pts[i][2] || 0) - (pts[i - 1][2] || 0));
      if (s <= d || i === pts.length - 1) { var f = d ? Math.min(1, s / d) : 0; return { p: mel(pts[i - 1].concat(pts[i - 1].length < 3 ? [0] : []), pts[i].concat(pts[i].length < 3 ? [0] : []), f), d: [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]] }; }
      s -= d;
    }
    return { p: pts[0].concat([0]).slice(0, 3), d: [1, 0] };
  }

  // ------------------------------------------------------------ construire le film
  var PIECES_MAX = 400;
  // cadre : le temps que met la vue à glisser d'un cadre au suivant ; vue : ce qu'on attend avant le geste suivant (la
  // main approche pendant que la vue finit de glisser).
  var T = { approche: 1.5, retrait: 1.1, pause: 0.4, pose: 1.6, texte: 2.6, cadre: 1.8, vue: 1.0, debut: 1.2, fin: 1.1 };
  function construire(sc) {
    var S = supports(sc.lieu), par = (sc.lieu && sc.lieu.sur) || "mur";
    var f = { id: sc.id, titre: sc.titre || "", lieu: sc.lieu || {}, supports: S, elements: {}, outils: {}, pistes: {}, traces: {}, textes: [], scenes: [], cadres: [], pas: [], duree: 0, erreurs: [] };
    var t = 0, noms = Object.keys(sc.elements || {});
    function faute(m) { f.erreurs.push(m); }
    noms.forEach(function (n) { var e = JSON.parse(JSON.stringify(sc.elements[n])); e.sur = e.sur || par; if (e.f === "pelure" && !e.pts && e.en) { var dm = (e.sens === "bas" ? 1 : -1) * (e.h || 0) / 2; e.pts = [[e.en[0], e.en[1] + dm, e.en[2] || 0], [e.en[0], e.en[1] - dm, e.en[2] || 0]]; } if (!S[e.sur]) { faute("élément « " + n + " » : support inconnu « " + e.sur + " »"); e.sur = par; }
      // Un tracé (trait, cordon, ruban, tube) sans place donnée est repéré par le milieu de son chemin : c'est là que la vue le cherche.
      if (!e.en && Array.isArray(e.pts) && e.pts.length && e.pts.every(function (q) { return Array.isArray(q) && typeof q[0] === "number" && typeof q[1] === "number"; })) {
        var a = [1e9, 1e9], b = [-1e9, -1e9]; e.pts.forEach(function (q) { for (var i = 0; i < 2; i++) { a[i] = Math.min(a[i], q[i]); b[i] = Math.max(b[i], q[i]); } });
        e.en = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if ((e.f === "trait" || e.f === "ruban") && e.pts[0][2]) e.en.push(e.pts[0][2]);   // tracé à plat, à la hauteur de son premier point
      }
      e.en = e.en || [0, 0]; f.elements[n] = e; });
    // Une clé : à tel instant, telle valeur ; courbe : comment on y arrive depuis la clé d'avant (« doux », « main », « lin »,
    // « saut ») ; bosse : un écart ajouté en chemin, nul aux deux bouts (la main décolle l'outil entre deux points).
    function cle(nom, prop, quand, val, courbe, bosse) { var p = f.pistes[nom] || (f.pistes[nom] = {}), c = [quand, val, courbe || "doux"]; if (bosse) c.push(bosse); (p[prop] || (p[prop] = [])).push(c); if (prises[nom] && (prop === "h" || prop === "haut" || prop === "incl" || prop === "p")) prises[nom].cles.push([prop, c]); return c; }
    // Une prise : l'outil tenu d'une certaine façon, de son arrivée à un point jusqu'au suivant. Le film choisit après coup
    // comment le tenir pour qu'il ne traverse rien (voir « degager »).
    var prises = {}, enCours = null; f.prises = [];
    function ecart(Sx, mm) { return [Sx.w[0] * mm, Sx.w[1] * mm, Sx.w[2] * mm]; }
    function el(n, qui) { var e = f.elements[n]; if (!e) faute(qui + " : élément inconnu « " + n + " »"); return e; }
    // Un point : [u, v], [u, v, w], « nom » (la place d'un élément) ou [« nom », du, dv, dw].
    function point(g, r, qui) {
      var sur = g.sur || par, e;
      if (typeof r === "string") { e = el(r, qui); return e ? { sur: e.sur, p: [e.en[0], e.en[1], e.en[2] || 0] } : { sur: sur, p: [0, 0, 0] }; }
      if (Array.isArray(r) && typeof r[0] === "string") { e = el(r[0], qui); return e ? { sur: e.sur, p: [e.en[0] + (r[1] || 0), e.en[1] + (r[2] || 0), (e.en[2] || 0) + (r[3] || 0)] } : { sur: sur, p: [0, 0, 0] }; }
      if (Array.isArray(r) && typeof r[0] === "number" && typeof r[1] === "number") return { sur: sur, p: [r[0], r[1], r[2] || 0] };
      faute(qui + " : point illisible"); return { sur: sur, p: [0, 0, 0] };
    }
    function outil(n, qui) { if (!OUTILS[n]) { faute(qui + " : outil inconnu « " + n + " »"); return null; } if (!f.outils[n]) { f.outils[n] = OUTILS[n]; cle(n, "vu", 0, 0, "saut"); } return OUTILS[n]; }
    var vus = {}, partis = {}, touches = [];   // touches : les points du monde touchés par l'étape, pour cadrer la vue
    // Ce qui se répète passe en accéléré (voir « allure » plus bas). Un geste qui fait plusieurs fois la même chose
    // (dix vis, six passes de rouleau) dit où commence chaque fois.
    var unites = [], marques = [], trajets = [];   // trajets : l'outil vient ou repart, ce n'est pas le geste
    function fois(quand) { marques.push(quand == null ? t : quand); }
    // Un geste technique se voit au ralenti : tracer, couper, percer, visser, cheviller, frapper, tirer un cordon,
    // lisser un joint, mesurer, contrôler, serrer. Ce qui couvre ou frotte une surface (peindre, poncer, enduire,
    // essuyer, gratter, ébavurer) et ce qui se pose à la main garde l'allure du film. « lent » sur un geste tranche.
    var PRECIS = /^(suivre|lisser|tracer|couper|cordon|percer|visser|devisser|enfoncer|frapper|tenir|controler|tourner)$/;
    function technique(g) {
      if (g.lent != null) return !!g.lent;
      var o = g.avec && OUTILS[g.avec];
      if (o && (o.larg || o.cercle || o.frotte)) return false;
      return PRECIS.test(g.g);
    }
    function touche(sur, p, marge) { touches.push({ p: monde(S[sur], p[0], p[1], p[2] || 0), m: marge || 0 }); }
    function dire(g, t0, t1) { if (g.dit) f.textes.push({ t0: t0, t1: Math.max(t1, t0 + T.texte), texte: String(g.dit) }); }
    // L'outil vient au point, la main vers « main » ; rend l'instant où il y est. Il arrive en arc : il reste décollé
    // du support puis se pose ; déjà en main, il se soulève pour aller d'un endroit à l'autre au lieu de glisser.
    var cumul = {};   // par outil : tours faits (mandrin, tournevis), chemin roulé (manchon)
    function amener(n, sur, p, o) {
      o = o || {}; var d = OUTILS[n], Sx = S[sur], h = o.main || Sx.main, lh = Math.hypot(h[0], h[1]) || 1; h = [h[0] / lh, h[1] / lh]; var incl = o.incl != null ? o.incl : (d.incl || 0), P = monde(Sx, p[0], p[1], p[2] || 0), H = dir(Sx, h[0], h[1]);
      var loin = monde(Sx, p[0] + h[0] * 160, p[1] + h[1] * 160, (p[2] || 0) + 190), deja, leve;
      if (d.grand && (vus[n] && vus[n].sur !== sur || partis[n] && partis[n].d.sur !== sur)) { if (vus[n]) ranger(n); delete partis[n]; }   // une perche ne se retourne pas dans la pièce : elle repart et revient
      deja = vus[n] || rappeler(n);
      if (deja) { cle(n, "p", t, deja.p); cle(n, "h", t, deja.h); cle(n, "incl", t, deja.incl); cle(n, "haut", t, deja.haut); }   // jusque-là, la prise d'avant
      if (prises[n]) prises[n].t1 = t;
      var pr = prises[n] = { n: n, sur: sur, t0: t, t1: 1e9, g: enCours, fige: o.main != null, cles: [], loin: [], N: Sx.w }; f.prises.push(pr);
      var autre = deja && !o.glisse && deja.sur !== sur ? S[deja.sur] : null;   // d'un support à l'autre (du plan au sol) : il se retourne en chemin, loin des deux
      var D0 = o.duree || T.approche + (deja ? Math.min(2, Math.max(0, Math.hypot(P[0] - deja.p[0], P[1] - deja.p[1], P[2] - deja.p[2]) - 700) / 1500) : 0);   // loin : la main met le temps qu'il faut
      cle(n, "n", autre ? t + D0 * (autre.w[2] < -0.5 ? 0.3 : Sx.w[2] < -0.5 ? 0.72 : 0.48) : t, Sx.w, "saut");
      if (!deja) {
        cle(n, "vu", t, 1, "saut"); pr.loin.push([cle(n, "p", t, loin, "saut"), P]); cle(n, "haut", t, Sx.v, "saut"); cle(n, "h", t, H, "saut"); cle(n, "incl", t, incl + (d.patin || incl > 78 ? 0 : 9), "saut"); cle(n, "frappe", t, 0, "saut");   // l'outil revient : il ne tournait pas déjà pendant le geste d'avant
        if (!cumul[n]) { cumul[n] = { tours: 0, roule: [0, 0] }; cle(n, "act", 0, 0, "lin"); cle(n, "tourne", 0, 0, "lin"); cle(n, "roule", 0, [0, 0], "lin"); cle(n, "etire", 0, 0, "lin"); }
        leve = 42;
      } else {
        leve = o.glisse ? 0 : Math.min(60, Math.hypot(P[0] - deja.p[0], P[1] - deja.p[1], P[2] - deja.p[2]) * 0.3);
      }
      trajets.push([t, t + D0]);
      if (autre) {   // il se retire du premier, puis arrive droit sur le second
        cle(n, "p", t + D0 * 0.22, deplacer(deja.p, ecart(autre, 150)), "main"); cle(n, "p", t + D0 * 0.78, deplacer(P, ecart(Sx, 150)), "main"); leve = 0;
      }
      t += D0; pr.ta = t;
      cle(n, "p", t, P, "main", leve > 1 ? ecart(Sx, leve) : null); cle(n, "haut", t, Sx.v, "main"); cle(n, "h", t, H, "main"); cle(n, "incl", t, incl, "main"); vus[n] = { p: P, h: H, incl: incl, haut: Sx.v, sur: sur, uv: p };
      return t;
    }
    function bouger(n, sur, p, duree, o) {
      o = o || {}; var Sx = S[sur], P = monde(Sx, p[0], p[1], p[2] || 0), H = o.main ? dir(Sx, o.main[0], o.main[1]) : vus[n].h, incl = o.incl != null ? o.incl : vus[n].incl;
      t += duree; cle(n, "p", t, P, o.courbe || "doux", o.leve ? ecart(Sx, o.leve) : null); cle(n, "h", t, H, o.courbe || "doux"); cle(n, "incl", t, incl, o.courbe || "doux"); vus[n] = { p: P, h: H, incl: incl, haut: vus[n].haut, sur: sur, uv: p };
    }
    // Un outil rappelé avant d'avoir fini de s'éloigner (deux mesures de suite, les deux diagonales) ne repart pas : il va
    // droit d'un point à l'autre. Sans cela, son retrait l'effacerait en plein milieu du geste suivant.
    function rappeler(n) {
      var q = partis[n]; if (!q || q.fin <= t) return null;
      var pi = f.pistes[n]; [["p", q.p], ["vu", q.vu]].forEach(function (c) { var i = pi[c[0]].indexOf(c[1]); if (i >= 0) pi[c[0]].splice(i, 1); });
      trajets.splice(trajets.indexOf(q.trajet), 1); if (q.prise) q.prise.loin.pop(); delete partis[n]; return q.d;
    }
    function ranger(n) {
      var d = vus[n]; if (!d) return; var Sx = S[d.sur], h = Sx.main, loin = monde(Sx, d.uv[0] + h[0] * 160, d.uv[1] + h[1] * 160, (d.uv[2] || 0) + 190);
      cle(n, "p", t, d.p); cle(n, "act", t, 0, "lin"); trajets.push([t, t + T.retrait]); if (prises[n]) prises[n].t1 = t; t += T.retrait; var cl = cle(n, "p", t, loin, "main", ecart(Sx, 30)); if (prises[n]) prises[n].loin.push([cl, d.p]); cle(n, "vu", t, 0, "saut"); delete vus[n];
      var pi = f.pistes[n]; partis[n] = { d: d, fin: t, p: pi.p[pi.p.length - 1], vu: pi.vu[pi.vu.length - 1], trajet: trajets[trajets.length - 1], prise: prises[n] };
    }
    // L'outil travaille (1) ou non (0) : ce qui bouge en lui (scie qui va et vient, patin qui vibre) suit ce réglage.
    function actif(n, t0, t1) { var m = Math.min(0.35, (t1 - t0) / 3); cle(n, "act", t0, 0, "lin"); cle(n, "act", t0 + m, 1, "lin"); cle(n, "act", t1 - m, 1, "lin"); cle(n, "act", t1, 0, "lin"); }
    function tours(n, t0, t1, nb) { var c = cumul[n]; cle(n, "tourne", t0, c.tours, "lin"); c.tours += nb; cle(n, "tourne", t1, c.tours, "lin"); }
    // L'outil parcourt un chemin d'un seul geste, en petits pas réguliers : il ralentit aux deux bouts (allure). Rend les
    // points du parcours datés : la matière déposée, le trait ou le cordon les suivent, au même instant que l'outil.
    function parcourir(n, sur, pts, duree, o) {
      o = o || {}; var pas = Math.max(2, Math.min(400, Math.ceil(duree / (o.fin || 0.09)))), fn = o.allure || passe, t0 = t, c0 = surChemin(pts, 0), l = [[t, c0.p[0], c0.p[1]]], av = c0.p, c = OUTILS[n].roule ? cumul[n] : null;
      for (var i = 1; i <= pas; i++) {
        var k = fn(i / pas), q = surChemin(pts, k); t = t0 + duree * (i - 1) / pas;
        bouger(n, sur, [q.p[0], q.p[1], (q.p[2] || 0) + (o.w || 0)], duree / pas, { courbe: "lin", main: o.main ? o.main(q) : null });
        if (c) { c.roule = [c.roule[0] + q.p[0] - av[0], c.roule[1] + q.p[1] - av[1]]; cle(n, "roule", t, c.roule, "lin"); }
        l.push([t, q.p[0], q.p[1]]); av = q.p; if (o.chaque) o.chaque(k, q);
      }
      t = t0 + duree; actif(n, t0, t);
      return l;
    }
    function rangerTout() { var t0 = t; Object.keys(vus).forEach(function (n) { t = t0; ranger(n); }); t = t0; }
    function prendre(n, qui) { if (!outil(n, qui)) return false; var autres = Object.keys(vus).filter(function (x) { return x !== n; }); if (autres.length) { var tm = t; autres.forEach(function (x) { t = tm; ranger(x); }); } return true; }
    // Passes d'un outil sur une zone : des bandes côte à côte, la main ne recule pas entre deux.
    function bandes(e, large, sens) {
      var le = sens === "u" ? e.h : e.l, n = Math.max(1, Math.ceil(le / Math.max(20, large * 0.9))); return n;
    }
    function bande(e, i, n, sens, k) {   // le point de la bande i à la fraction k de sa course (aller-retour : une bande sur deux à l'envers)
      var kk = i % 2 ? 1 - k : k, c = (i + 0.5) / n - 0.5;
      return sens === "u" ? [e.en[0] + (kk - 0.5) * e.l, e.en[1] + c * e.h, (e.en[2] || 0)] : [e.en[0] + c * e.l, e.en[1] + (0.5 - kk) * e.h, (e.en[2] || 0)];
    }

    var GESTES = {
      // La vue : sur un point, « large » millimètres de champ. Sans ce geste, chaque étape cadre ce qu'elle touche.
      cadre: function (g, qui) { var c = point(g, g.vers || g.sur_quoi || [0, 0], qui); f.cadres.push({ t: t, cible: monde(S[c.sur], c.p[0], c.p[1], c.p[2]), large: g.large || 600, sur: c.sur, az: g.az, el: g.el, voulu: 1 }); t += g.duree || T.vue; },
      dit: function (g) { var t0 = t; t += g.duree || T.texte; dire(g, t0, t); },
      attendre: function (g) { var t0 = t; rangerTout(); t += g.duree || 3; dire(g, t0, t); },
      // Des éléments arrivent sur le support, l'un après l'autre (ensemble : tous en même temps).
      poser: function (g, qui) {
        var l = [].concat(g.quoi), t0 = t, tfin = t;
        l.forEach(function (n) { if (g.ensemble) t = t0; else fois(); un(n); tfin = Math.max(tfin, t); });
        function un(n) {
          var e = el(n, qui); if (!e) return; var de = g.de || [0, 0, 180];
          if (FORMES[e.f] && e.f === "grille") { var tot = e.nu * e.nv, a = g.de_n || 0, b = g.a_n != null ? g.a_n : tot; cle(n, "part", t, a, "lin"); if (l.length === 1) for (var q = a + 1; q < b; q++) fois(t + (q - a) * (g.chacun || 1.1)); t += (b - a) * (g.chacun || 1.1); cle(n, "part", t, b, "lin"); touche(e.sur, e.en, Math.max(e.l * e.nu, e.h * e.nv) / 2); return; }
          // Une surface (enduit, peinture) que l'on ne montre pas faite à l'outil apparaît en fondu : une ellipse.
          if (e.f === "zone") { var c0 = g.couche || 0, tr = f.traces[n] || (f.traces[n] = []), df = g.duree || 2.4; cle(n, "part", t, c0, "lin"); tr.push({ fondu: [t, t + df], couche: c0, retire: 0 }); t += df; cle(n, "part", t, c0 + 1, "lin"); t += 0.25; touche(e.sur, e.en, Math.max(e.l, e.h) / 2); return; }
          if (FORMES[e.f].progressif) { cle(n, "part", t, e._part || 0, "lin"); t += g.duree || T.pose; cle(n, "part", t, 1, "lin"); e._part = 1; t += 0.25; touche(e.sur, e.en, 80); return; }
          // jusqu : il s'arrête là (un écart depuis sa place), en attendant d'être monté ou poussé plus loin.
          var fin = g.jusqu || [0, 0, 0], d0 = [fin[0] + de[0], fin[1] + de[1], fin[2] + (de[2] || 0)];
          cle(n, "vu", t, 1, "saut"); cle(n, "pos", t, d0); t += g.duree || T.pose; cle(n, "pos", t, fin, "main"); e._pos = fin; t += 0.25; touche(e.sur, e.en, Math.max(e.l || e.d || 60, e.h || 60) / 2);
        }
        t = tfin; dire(g, t0, t);
      },
      montrer: function (g, qui) { GESTES.poser(Object.assign({ de: [0, 0, 60], duree: 0.9 }, g), qui); },
      retirer: function (g, qui) {
        var l = [].concat(g.quoi), t0 = t;
        l.forEach(function (n) {
          var e = el(n, qui); if (!e) return; var vers = g.vers || [0, 0, 220]; fois();
          if (g.avec && prendre(g.avec, qui)) { amener(g.avec, e.sur, [e.en[0], e.en[1], (e.en[2] || 0) + (g.prise || 6)]); t += 0.4; cle(g.avec, "p", t, vus[g.avec].p); }
          var ici = e._pos || [0, 0, 0]; cle(n, "pos", t, ici); var t1 = t + (g.duree || T.pose);
          if (g.avec && vus[g.avec]) { var q = vus[g.avec].uv; t = t1 - (g.duree || T.pose); bouger(g.avec, e.sur, [q[0] + vers[0], q[1] + vers[1], q[2] + vers[2]], g.duree || T.pose); }
          t = t1; cle(n, "pos", t, [ici[0] + vers[0], ici[1] + vers[1], ici[2] + vers[2]], "main"); cle(n, "vu", t, 0, "saut"); e._pos = [0, 0, 0]; touche(e.sur, e.en, 80);
        });
        dire(g, t0, t);
      },
      // L'outil suit un chemin : un trait de crayon, une coupe au cutter, un cordon de mastic, une bande que l'on marouffle.
      suivre: function (g, qui) {
        if (!prendre(g.avec, qui)) return; var e = g.quoi ? el(g.quoi, qui) : null, d = OUTILS[g.avec], t0 = t;
        var sur = e ? e.sur : (g.sur || par), pts = (e && e.pts) || g.pts; if (!pts || pts.length < 2) { faute(qui + " : chemin absent"); return; }
        var L = longueur(pts), duree = g.duree || Math.max(1.8, L / (g.vit || d.vit || 80)), w = g.w != null ? g.w : e && (e.f === "trait" || e.f === "ruban") && !pts[0][2] ? e.en[2] || 0 : 0, de = g.de_part || 0;   // un trait dessiné à une hauteur donnée : le crayon aussi
        function main(c) { return g.angle != null ? [Math.cos(g.angle * Math.PI / 180), Math.sin(g.angle * Math.PI / 180)] : d.suit ? [c.d[0] * d.suit, c.d[1] * d.suit] : null; }
        var c0 = surChemin(pts, 0); amener(g.avec, sur, [c0.p[0], c0.p[1], (c0.p[2] || 0) + w], { main: main(c0), incl: g.incl });
        t += 0.3; cle(g.avec, "p", t, vus[g.avec].p, "lin"); cle(g.avec, "h", t, vus[g.avec].h, "lin"); cle(g.avec, "incl", t, vus[g.avec].incl, "lin");
        var suit = e && g.part !== false;
        if (suit) cle(g.quoi, "part", t, de, "lin");
        if (e && g.ton != null) cle(g.quoi, "ton", t, g.ton[0], "lin");
        // Le trait, le cordon ou la bande avancent avec l'outil, pas à pas : jamais devant lui.
        parcourir(g.avec, sur, pts, duree, { w: w, main: d.suit ? main : null, chaque: function (k, q) { if (suit) cle(g.quoi, "part", t, de + (1 - de) * k, "lin"); touche(sur, q.p, 60); } });
        touche(sur, c0.p, 60);
        if (e && g.ton != null) cle(g.quoi, "ton", t, g.ton[1], "lin");
        if (g.tombe) { var x = el(g.tombe, qui); if (x) { var ix = x._pos || [0, 0, 0], vx = g.vers || [0, -120, 40]; cle(g.tombe, "pos", t, ix); cle(g.tombe, "pos", t + 0.9, [ix[0] + vx[0], ix[1] + vx[1], ix[2] + vx[2]]); cle(g.tombe, "vu", t + 0.9, 0, "saut"); x._pos = [0, 0, 0]; } }
        t += 0.3; dire(g, t0, t);
      },
      // L'outil passe sur une zone : étaler un enduit, peindre, encoller ; ou sans rien déposer : poncer, essuyer.
      // forme : « bandes » (des passes côte à côte, la main revient en arc de l'une à l'autre), « cercles » (de petits
      // cercles qui avancent : poncer un rebouchage, nettoyer, cirer), « croise » (des bandes, puis d'autres en travers).
      // descend : des passes de côté (« u ») qui commencent en haut ; sans cela elles montent.
      // sens : « u » ou « v », le sens des passes (le fil du bois, le sens de la lumière). La matière déposée naît sous
      // l'outil, à sa largeur, là où il passe (f.traces) ; retire : au contraire, l'outil enlève la zone là où il passe.
      balayer: function (g, qui) {
        g.zone = g.zone || g.quoi;
        if (!prendre(g.avec, qui)) return; var e0 = el(g.zone, qui); if (!e0) return; var d = OUTILS[g.avec], t0 = t;
        if (e0.l == null || e0.h == null) { faute(qui + " : « " + g.zone + " » n'a ni largeur ni hauteur"); return; }
        // Une grille se balaie en entier (toutes ses pièces et leurs joints), pas une seule pièce.
        var e = e0.f === "grille" ? { f: "grille", sur: e0.sur, en: e0.en, l: e0.nu * (e0.l + (e0.joint || 0)), h: e0.nv * (e0.h + (e0.joint || 0)) } : e0;
        var forme = g.forme || "bandes"; if (["bandes", "cercles", "croise"].indexOf(forme) < 0) { faute(qui + " : forme inconnue « " + forme + " »"); forme = "bandes"; }
        var sens = g.sens || (e.sur === "mur" ? "v" : "u"), retire = !!g.retire && e.f === "zone", depose = !retire && g.depose !== false && e.f === "zone", matiere = depose || retire, larg = g.larg || d.larg || 100;
        var S0 = S[e.sur].main, couche = g.couche || 0, z = e.en[2] || 0;
        function mainDe(sn) { if (g.angle != null) return [Math.cos(g.angle * Math.PI / 180), Math.sin(g.angle * Math.PI / 180)]; if (d.patin) return S0; var ax = sn === "u" ? [1, 0] : [0, 1]; return (ax[0] * S0[0] + ax[1] * S0[1]) >= 0 ? ax : [-ax[0], -ax[1]]; }
        // Les courses : chacune un chemin, sa durée, la main qui tient l'outil. Quand l'outil dépose ou retire une matière,
        // ses passes se touchent, à sa vraie largeur : on en montre « passes » (toutes, si rien n'est dit), puis le reste de
        // la surface se couvre en fondu, outil rangé. C'est une ellipse, pas un geste accéléré.
        var courses = [], reste = false;
        function enBandes(sn, marque) {
          var course = sn === "u" ? e.l : e.h, une = Math.max(1.4, course / (g.vit || d.vit || 100)), besoin = bandes(e, larg, sn), nb = matiere ? besoin : (g.passes || besoin), vues = matiere && g.passes ? Math.min(g.passes, nb) : nb;
          if (vues < nb) reste = true;
          for (var i = 0; i < vues; i++) { var ib = g.descend && sn === "u" ? nb - 1 - i : i; courses.push({ pts: [bande(e, ib, nb, sn, 0), bande(e, ib, nb, sn, 1)], duree: une, main: mainDe(sn), part: marque ? [i / nb, (i + 1) / nb] : null, fin: 0.09 }); }
        }
        function enCercles(sn) {
          var r = g.rayon || Math.max(22, Math.min(larg * 0.42, Math.min(e.l, e.h) * 0.24)), travers = sn === "u" ? e.h : e.l, course = Math.max(0, (sn === "u" ? e.l : e.h) - 2 * r - larg * 0.3);
          var besoin = Math.max(1, Math.round(travers / (2 * r + larg * 0.7))), nb = matiere ? besoin : (g.passes || besoin), vues = matiere && g.passes ? Math.min(g.passes, nb) : nb;
          var tours = Math.max(2, Math.round(course / (r * 1.5)) + 1), un = Math.max(1.05, 2 * Math.PI * r / ((g.vit || d.vit || 110) * 1.5));
          if (vues < nb) reste = true;
          for (var i = 0; i < vues; i++) {
            var pts = [], pas = tours * 20, c = (i + 0.5) / nb - 0.5;
            for (var j = 0; j <= pas; j++) {
              var k = j / pas, kk = i % 2 ? 1 - k : k, a = k * tours * 2 * Math.PI * (i % 2 ? -1 : 1) + Math.PI / 2, lg = (kk - 0.5) * course;
              pts.push(sn === "u" ? [e.en[0] + lg + r * Math.cos(a), e.en[1] + c * e.h + r * Math.sin(a), z] : [e.en[0] + c * e.l + r * Math.cos(a), e.en[1] - lg + r * Math.sin(a), z]);
            }
            courses.push({ pts: pts, duree: tours * un, main: mainDe(sn), part: [i / nb, (i + 1) / nb], fin: 0.06, rond: 1 });
          }
        }
        for (var r = 0; r < (g.tours || 1); r++) {
          if (forme === "cercles") enCercles(sens); else enBandes(sens, r === 0);
          if (forme === "croise") enBandes(sens === "u" ? "v" : "u", false);
        }
        amener(g.avec, e.sur, courses[0].pts[0], { main: courses[0].main, incl: g.incl });
        if (depose) cle(g.zone, "part", t, couche, "lin");
        if (g.ton) cle(g.zone, "ton", t, g.ton[0], "lin");
        if (g.efface) { var x = el(g.efface, qui); if (x) cle(g.efface, "alpha", t, 1, "lin"); }
        var trace = matiere ? (f.traces[g.zone] || (f.traces[g.zone] = [])) : null, part = 0;
        courses.forEach(function (c, i) {
          fois();
          if (i) { var p0 = vus[g.avec].uv, p1 = c.pts[0], dist = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); bouger(g.avec, e.sur, p1, 0.42 + Math.min(0.7, dist / 900), { courbe: "main", main: c.main, leve: Math.min(26, 6 + dist * 0.05) }); }
          t += 0.06; cle(g.avec, "p", t, vus[g.avec].p, "lin"); cle(g.avec, "h", t, vus[g.avec].h, "lin"); cle(g.avec, "incl", t, vus[g.avec].incl, "lin");
          var marque = depose && c.part && c.part[1] > part + 1e-6, de = part, vers = marque ? c.part[1] : part;
          if (marque) cle(g.zone, "part", t, couche + de, "lin");
          var l = parcourir(g.avec, e.sur, c.pts, c.duree, { fin: c.fin, chaque: marque ? function (k) { cle(g.zone, "part", t, couche + de + (vers - de) * k, "lin"); } : null });
          if (marque) part = vers;
          if (trace) trace.push({ pts: l, larg: larg, couche: couche, retire: retire ? 1 : 0, rond: (d.patin && !d.droite) || c.rond ? 1 : 0, croise: marque || retire ? 0 : 1 });
        });
        if (reste) { ranger(g.avec); cle(g.zone, "part", t, couche + part, "lin"); trace.push({ fondu: [t, t + 2.4], couche: couche, retire: retire ? 1 : 0 }); t += 2.4; }
        if (depose) cle(g.zone, "part", t, couche + 1, "lin");
        if (g.ton) cle(g.zone, "ton", t, g.ton[1], "lin");
        if (retire) cle(g.zone, "vu", t + 0.05, 0, "saut");
        if (g.efface && f.elements[g.efface]) { cle(g.efface, "alpha", t, 0, "lin"); cle(g.efface, "vu", t, 0, "saut"); }
        touche(e.sur, e.en, Math.max(e.l, e.h) / 2 + 40); t += 0.3; dire(g, t0, t);
      },
      // L'outil s'enfonce droit dans le support : percer (le trou apparaît), visser (la vis entre), enfoncer une cheville.
      percer: function (g, qui) {
        if (!prendre(g.avec || "perceuse", qui)) return; var n = g.avec || "perceuse", t0 = t;
        (g.quoi != null ? [].concat(g.quoi) : (Array.isArray(g.en) && typeof g.en[0] === "number" ? [g.en] : [].concat(g.en))).forEach(function (r) {
          var c = point(g, r, qui), prof = Math.min(g.prof || 40, ENTRE[n] > 10 ? ENTRE[n] : 40), e = typeof r === "string" ? f.elements[r] : null; fois();
          amener(n, c.sur, [c.p[0], c.p[1], c.p[2] + 4], { incl: 90 }); t += 0.5; cle(n, "p", t, vus[n].p, "lin"); var tp = t;
          if (e) cle(r, "vu", t, 1, "saut");
          bouger(n, c.sur, [c.p[0], c.p[1], c.p[2] - prof], g.duree || 2.6, { courbe: "lin" });
          bouger(n, c.sur, [c.p[0], c.p[1], c.p[2] + 30], 1.0); tours(n, tp - 0.3, t, (t - tp + 0.3) * 2.2); actif(n, tp - 0.3, t); touche(c.sur, c.p, 90);
        });
        dire(g, t0, t);
      },
      visser: function (g, qui) {
        var n = g.avec || "perceuse"; if (!prendre(n, qui)) return; var t0 = t;
        [].concat(g.quoi).forEach(function (r) {
          var e = el(r, qui); if (!e) return; var long = e.long || 30, hors = g.devisse ? 0 : long, tete = (e.en[2] || 0) + (e.tete || 0); fois();
          cle(r, "vu", t, 1, "saut"); cle(r, "pos", t, [0, 0, hors]); cle(r, "tour", t, 0, "lin");
          amener(n, e.sur, [e.en[0], e.en[1], tete + hors + 1], { incl: 90 }); t += 0.4; cle(n, "p", t, vus[n].p, "lin"); cle(r, "pos", t, [0, 0, hors], "lin"); cle(r, "tour", t, 0, "lin"); var tv = t;
          var fin = g.devisse ? long : 0, duree = g.duree || 2.8;
          bouger(n, e.sur, [e.en[0], e.en[1], tete + fin + 1], duree, { courbe: "lin" }); cle(r, "pos", t, [0, 0, fin], "lin"); cle(r, "tour", t, (g.devisse ? -1 : 1) * 1440, "lin"); tours(n, tv, t, g.devisse ? -4 : 4); actif(n, tv, t);
          if (g.devisse) { cle(r, "vu", t + 0.3, 0, "saut"); }
          bouger(n, e.sur, [e.en[0], e.en[1], tete + fin + 40], 0.9); touche(e.sur, e.en, 90);
        });
        dire(g, t0, t);
      },
      enfoncer: function (g, qui) {
        var n = g.avec || "marteau"; if (!prendre(n, qui)) return; var t0 = t;
        [].concat(g.quoi).forEach(function (r) {
          var e = el(r, qui); if (!e) return; var long = e.long || 30, coups = g.coups || 3; fois();
          cle(r, "vu", t, 1, "saut"); cle(r, "pos", t, [0, 0, long + 60]); t += 0.9; cle(r, "pos", t, [0, 0, long * 0.8]);
          amener(n, e.sur, [e.en[0], e.en[1], (e.en[2] || 0) + long * 0.8 + 2]); cle(n, "frappe", t, 0, "lin");
          for (var i = 1; i <= coups; i++) {
            var z0 = long * 0.8 * (1 - (i - 1) / coups), z1 = long * 0.8 * (1 - i / coups);
            cle(n, "frappe", t + 0.45, 1, "doux"); cle(n, "frappe", t + 0.6, 0, "lin"); cle(r, "pos", t + 0.58, [0, 0, z0], "saut"); cle(r, "pos", t + 0.62, [0, 0, z1], "lin");
            t += 0.6; bouger(n, e.sur, [e.en[0], e.en[1], (e.en[2] || 0) + z1 + 2], 0.05, { courbe: "lin" }); t += 0.25; cle(n, "p", t, vus[n].p, "lin"); cle(n, "frappe", t, 0, "lin");
          }
          touche(e.sur, e.en, 90);
        });
        dire(g, t0, t);
      },
      // L'outil cogne un point, sans rien enfoncer : le maillet sur une lame de parquet, sur un carreau, sur une cale.
      frapper: function (g, qui) {
        var n = g.avec || "maillet"; if (!prendre(n, qui)) return; var t0 = t;
        [].concat(g.en && typeof g.en[0] === "number" ? [g.en] : (g.en || g.quoi)).forEach(function (r) {
          var c = point(g, r, qui), coups = g.coups || 3; fois();
          amener(n, c.sur, [c.p[0], c.p[1], c.p[2] + (g.w || 2)]); cle(n, "frappe", t, 0, "lin");
          for (var i = 0; i < coups; i++) { cle(n, "frappe", t + 0.45, 1, "doux"); cle(n, "frappe", t + 0.6, 0, "lin"); t += 0.85; cle(n, "frappe", t, 0, "lin"); }
          cle(n, "p", t, vus[n].p); touche(c.sur, c.p, 120);
        });
        dire(g, t0, t);
      },
      // L'outil se pose et reste : le niveau sur un trait, le mètre entre deux points, la règle contre le mur, le VAT sur une borne.
      tenir: function (g, qui) {
        if (!prendre(g.avec, qui)) return; var c = point(g, g.en || [0, 0], qui), t0 = t, m = g.angle != null ? [Math.cos(g.angle * Math.PI / 180), Math.sin(g.angle * Math.PI / 180)] : (OUTILS[g.avec].patin ? [1, 0] : null);
        // Le mètre : « en » est le milieu de la longueur mesurée ; le ruban sort jusqu'à cette longueur, dans le sens de « angle »,
        // reste le temps de lire, puis rentre.
        var L0 = OUTILS[g.avec].long || 0, plus = OUTILS[g.avec].etire && g.long > L0 ? g.long - L0 : 0;
        amener(g.avec, c.sur, c.p, { main: m, incl: g.incl });
        if (plus) { cle(g.avec, "etire", t, 0, "lin"); t += 0.4 + plus / 900; cle(g.avec, "etire", t, plus, "main"); }
        t += g.duree || 2.4; cle(g.avec, "p", t, vus[g.avec].p);
        if (plus) { var dr = Math.min(1.6, 0.5 + plus / 2500); cle(g.avec, "etire", t, plus, "lin"); t += dr; cle(g.avec, "etire", t, 0, "main"); cle(g.avec, "p", t, vus[g.avec].p); }
        touche(c.sur, c.p, Math.max(OUTILS[g.avec].long || 200, g.long || 0) / 2);
        if (g.voyant) { var x = el(g.voyant, qui); if (x) { cle(g.voyant, "vu", t0 + T.approche + 0.3, 1, "saut"); if (g.eteint !== false) cle(g.voyant, "vu", t, 0, "saut"); } }
        dire(g, t0, t); if (g.garde !== true) { var tm = t; ranger(g.avec); t = tm + 0.3; }
      },
      // Un élément tourne sur place (robinet, vanne, vis de purge), avec ou sans outil.
      tourner: function (g, qui) {
        var e = el(g.quoi, qui); if (!e) return; var t0 = t;
        if (g.avec && prendre(g.avec, qui)) { amener(g.avec, e.sur, [e.en[0], e.en[1], (e.en[2] || 0) + (g.prise || 10)], { incl: g.incl }); t += 0.3; cle(g.avec, "p", t, vus[g.avec].p); }
        var a0 = e._tour || 0; e._tour = a0 + (g.angle || 90);
        cle(g.quoi, "tour", t, a0); t += g.duree || 2.2; cle(g.quoi, "tour", t, e._tour); if (g.avec && vus[g.avec]) cle(g.avec, "p", t, vus[g.avec].p);
        touche(e.sur, e.en, 120); dire(g, t0, t);
      },
      // Un élément change d'état sans outil : il glisse (disjoncteur), change de teinte (séchage), s'efface (poussière).
      changer: function (g, qui) {
        var t0 = t, duree = g.duree || 1.6;
        [].concat(g.quoi).forEach(function (n) {
          var e = el(n, qui); if (!e) return;
          var vers = g.pos || (g.depl ? [(e._pos || [0, 0, 0])[0] + g.depl[0], (e._pos || [0, 0, 0])[1] + g.depl[1], (e._pos || [0, 0, 0])[2] + (g.depl[2] || 0)] : null);   // depl : de combien, depuis là où il est
          if (vers) { cle(n, "pos", t, e._pos || [0, 0, 0]); cle(n, "pos", t + duree, vers, "main"); e._pos = vers; }
          if (g.ton != null) { cle(n, "ton", t, e._ton || 0); cle(n, "ton", t + duree, g.ton); e._ton = g.ton; }
          if (g.part != null && FORMES[e.f].progressif) { cle(n, "part", t, e._part || 0, "lin"); cle(n, "part", t + duree, g.part, "lin"); e._part = g.part; }   // un trait claqué au cordeau, un faisceau qui s'allume
          if (g.penche) { cle(n, "penche", t, e._penche || [0, 0, 0]); e._penche = [g.penche[0] || 0, g.penche[1] || 0, g.penche[2] || 0]; cle(n, "penche", t + duree, e._penche, "main"); }   // il pivote autour de « pivot » : une porte s'ouvre, un seau se verse
          if (g.alpha != null) { cle(n, "alpha", t, e._alpha == null ? 1 : e._alpha); cle(n, "alpha", t + duree, g.alpha); e._alpha = g.alpha; if (!g.alpha) cle(n, "vu", t + duree, 0, "saut"); }
          touche(e.sur, e.en, 100);
        });
        t += duree; dire(g, t0, t);
      }
    };
    // Un liquide ou des grains coulent pendant « duree » : le jet descend du bec, tient, puis sa queue tombe à son tour.
    GESTES.couler = function (g, qui) {
      var t0 = t, duree = Math.max(1, g.duree || 3), bord = Math.min(0.5, duree / 4), l = [].concat(g.quoi);
      l.forEach(function (n) {
        var e = el(n, qui); if (!e) return; if (e.f !== "jet") { faute(qui + " : « " + n + " » ne coule pas (il faut une forme « jet »)"); return; }
        cle(n, "part", t0, 0, "saut"); cle(n, "part", t0 + bord, 1, "lin"); cle(n, "part", t0 + duree - bord, 1, "lin"); cle(n, "part", t0 + duree, 2, "lin");
        var a = e.pts[0], b = e.pts[e.pts.length - 1]; touche(e.sur, a, 60); touche(e.sur, b, 60);
      });
      // nappe : ce qui grandit là où cela tombe (une « pate » ronde, une « zone » qui paraît en fondu)
      [].concat(g.nappe || []).forEach(function (n) {
        var e = el(n, qui); if (!e) return; var a = t0 + bord, b = t0 + duree;
        // une couche (gravier, béton, terre) qui monte dans sa fosse ou son coffrage : une boîte cachée jusque-là, qui part de sous sa place
        if (e.f === "boite") { cle(n, "vu", a, 1, "saut"); cle(n, "pos", a, [0, 0, -e.ep - 4], "lin"); cle(n, "pos", b, [0, 0, 0], "lin"); e._pos = [0, 0, 0]; return; }
        if (!FORMES[e.f].progressif) return;
        if (e.f === "zone") (f.traces[n] || (f.traces[n] = [])).push({ fondu: [a, b], couche: 0, retire: 0 });
        cle(n, "part", a, e._part || 0, "lin"); cle(n, "part", b, 1, "lin"); e._part = 1;
      });
      t = t0 + duree; dire(g, t0, t);
    };
    // Un objet qui s'allonge (le mât d'un lève-plaque, voir « etire » dans scene.js) monte de « de » millimètres ; ce
    // qu'il porte (porte : un nom ou une liste) monte avec lui, du même mouvement.
    GESTES.lever = function (g, qui) {
      var e = el(g.quoi, qui); if (!e) return; var t0 = t, duree = g.duree || Math.max(2.5, Math.abs(g.de || 0) / 110), a = e._etire || 0, b = a + (g.de || 0), W = S[e.sur].w;
      if (!e.etire) faute(qui + " : « " + g.quoi + " » ne s'allonge pas (il lui faut « etire »)");
      cle(g.quoi, "etire", t, a, "lin"); cle(g.quoi, "etire", t + duree, b, "main"); e._etire = b;
      [].concat(g.porte || []).forEach(function (n) {
        var x = el(n, qui); if (!x) return; var Sx = S[x.sur], d = g.de || 0, dw = [W[0] * d, W[1] * d, W[2] * d], p0 = x._pos || [0, 0, 0];
        var p1 = [p0[0] + dw[0] * Sx.u[0] + dw[1] * Sx.u[1] + dw[2] * Sx.u[2], p0[1] + dw[0] * Sx.v[0] + dw[1] * Sx.v[1] + dw[2] * Sx.v[2], p0[2] + dw[0] * Sx.w[0] + dw[1] * Sx.w[1] + dw[2] * Sx.w[2]];
        cle(n, "pos", t, p0); cle(n, "pos", t + duree, p1, "main"); x._pos = p1;
      });
      t += duree; touche(e.sur, [e.en[0], e.en[1], (e.en[2] || 0) + 1200], 700); dire(g, t0, t);
    };
    // Un papier ou un film se décolle en s'enroulant : à la main, ou poussé par un outil (la spatule glissée dessous).
    // Une fois détaché, le rouleau tombe (vers : [du, dv, dw]) ; garde : il reste là.
    GESTES.decoller = function (g, qui) {
      var l = [].concat(g.quoi), t0 = t, tfin = t;
      l.forEach(function (n) {
        var e = el(n, qui); if (!e) return; if (e.f !== "pelure") { faute(qui + " : « " + n + " » ne se décolle pas (il faut une forme « pelure »)"); return; }
        if (g.ensemble) t = t0; else fois(); var jusqu = g.part != null ? g.part : 1;
        if (g.avec) GESTES.suivre({ quoi: n, avec: g.avec, duree: g.duree, incl: g.incl, angle: g.angle != null ? g.angle : e.sens === "bas" ? 90 : -90 }, qui);
        else { cle(n, "part", t, e._part || 0, "lin"); t += g.duree || Math.max(1.6, e.h / 500); cle(n, "part", t, jusqu, "main"); e._part = jusqu; touche(e.sur, e.en, e.h / 2); }
        if (!g.garde && jusqu === 1) {
          var bout = e.en[1] + (e.sens === "bas" ? -e.h / 2 : e.h / 2), vers = g.vers || [0, 60 - bout, 260];
          cle(n, "pos", t, [0, 0, 0]); cle(n, "pos", t + 0.8, vers, "doux"); cle(n, "vu", t + 0.8, 0, "saut"); if (!g.ensemble) t += 0.3;
        }
        tfin = Math.max(tfin, t);
      });
      t = tfin; dire(g, t0, t);
    };
    // Des noms de métier pour les mêmes gestes : le scénario se lit comme le tutoriel.
    function alias(base, defauts) { return function (g, qui) { GESTES[base](Object.assign({}, defauts, g), qui); }; }
    GESTES.tracer = alias("suivre", { avec: "crayon" });
    GESTES.couper = alias("suivre", { avec: "cutter", part: false });
    GESTES.cordon = alias("suivre", { avec: "pistolet" });
    GESTES.lisser = alias("suivre", { part: false });
    GESTES.etaler = alias("balayer", { avec: "couteau" });
    GESTES.peindre = alias("balayer", { avec: "rouleau" });
    GESTES.poncer = alias("balayer", { avec: "cale", depose: false, tours: 2 });
    GESTES.essuyer = alias("balayer", { avec: "eponge", depose: false });
    GESTES.gratter = alias("balayer", { avec: "grattoir", depose: false });
    GESTES.devisser = alias("visser", { devisse: true, avec: "tournevis" });
    GESTES.controler = alias("tenir", {});

    // Quels éléments attendent leur geste pour apparaître ?
    var apparait = { poser: 1, montrer: 1, visser: 1, enfoncer: 1, percer: 1 }, premier = {};
    (sc.etapes || []).forEach(function (et) { (et.gestes || []).forEach(function (g) { if (g.g === "frapper") return; [].concat(g.quoi || [], g.voyant || []).forEach(function (n) { if (typeof n === "string" && !(n in premier)) premier[n] = g.voyant === n ? "voyant" : g.g; }); }); });
    noms.forEach(function (n) {
      var e = f.elements[n], F = FORMES[e.f];
      if (!F) { faute("élément « " + n + " » : forme inconnue « " + e.f + " »"); return; }
      F.faut.forEach(function (k) { if (e[k] == null) faute("élément « " + n + " » (" + e.f + ") : il manque « " + k + " »"); });
      // Chaque pièce d'une grille est un objet 3D : au-delà, le téléphone se fige (une cote en mm écrite à la place d'un nombre).
      if (e.f === "grille" && !(e.nu * e.nv <= PIECES_MAX)) faute("élément « " + n + " » : grille de plus de " + PIECES_MAX + " pièces");
      var cache = e.cache || premier[n] === "voyant" || (apparait[premier[n]] && !e.la);
      cle(n, "vu", 0, cache && !F.progressif ? 0 : 1, "saut");
      if (e.etire) cle(n, "etire", 0, 0, "lin");
      if (F.progressif) cle(n, "part", 0, e.fait ? (e.f === "grille" ? e.nu * e.nv : e.f === "zone" ? 1e6 : 1) : 0, "lin");
    });

    t = T.debut;
    (sc.etapes || []).forEach(function (et, i) {
      var t0 = t, c0 = f.cadres.length; touches = [];
      if (!et.titre) faute("étape " + (i + 1) + " : sans titre");
      if (!(et.gestes || []).length) faute("étape " + (i + 1) + " : sans geste");
      t += T.cadre * 0.6;
      // La mise en place : les gestes instantanés (0,05 s au plus) qui ouvrent l'étape, avant son premier cadre. Ceux du
      // film se jouent avant la première image (une porte déjà ouverte, un abattant déjà levé) ; ceux des autres étapes ne coûtent pas de temps à la vue.
      var prep = true, net = (et.gestes || []).findIndex(function (g) { return !(g.duree != null && g.duree <= 0.05 && !g.dit); });
      if (net < 1 || et.gestes[net].g !== "cadre") prep = false;
      (et.gestes || []).forEach(function (g, j) {
        var qui = "étape " + (i + 1) + ", geste " + (j + 1) + " (" + g.g + ")";
        if (!GESTES[g.g]) { faute(qui + " : geste inconnu"); return; }
        if (g.dit && String(g.dit).length > 150) faute(qui + " : phrase trop longue (" + String(g.dit).length + " signes, 150 au plus)");
        if (prep && j === net) prep = false;
        if (prep) { var tp = t; if (!i) t = f.depart || 0.001; marques = []; GESTES[g.g](g, qui); if (!i) f.depart = t + 0.001; t = tp; return; }
        var u0 = t; marques = []; enCours = { i: i, j: j, g: g }; GESTES[g.g](g, qui);
        // Deux gestes sont « les mêmes » quand ils font la même chose, au même outil, à la même sorte de chose.
        var x0 = f.elements[[].concat(g.quoi || g.zone || "")[0]], sig = g.g + "|" + (g.avec || "") + "|" + (x0 ? x0.f + (x0.b || "") : ""), deb = marques.length > 1 ? marques : [u0];
        deb.forEach(function (m, k) { unites.push({ t0: k ? m : u0, t1: k + 1 < deb.length ? deb[k + 1] : t, sig: sig, g: g.g, n: i, voulu: g.vite, lent: technique(g) }); });
        f.pas.push([i, j, u0, t, technique(g)]);   // chaque geste et ses instants tournés : pour mesurer où part le temps (outils/films/temps.js)
        t += T.pause;
      });
      var tm = t; Object.keys(vus).forEach(function (n) { t = tm; ranger(n); }); t = tm + (Object.keys(f.outils).length ? T.retrait : 0) + T.fin;
      // Le cadre de l'étape : ce qu'elle a touché, sauf si le scénario a dit où regarder.
      if (!f.cadres.slice(c0).some(function (c) { return c.t <= t0 + T.cadre; })) {
        var b = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]; touches.forEach(function (x) { for (var k = 0; k < 3; k++) { b[0][k] = Math.min(b[0][k], x.p[k] - x.m); b[1][k] = Math.max(b[1][k], x.p[k] + x.m); } });
        if (!touches.length) b = [[-300, -300, 900], [300, 0, 1500]];
        var large = Math.max(b[1][0] - b[0][0], b[1][1] - b[0][1], b[1][2] - b[0][2], 260) * 1.25 + 160;
        f.cadres.push({ t: t0, cible: [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, (b[0][2] + b[1][2]) / 2], large: large, sur: et.sur || par, az: et.az, el: et.el });
      }
      f.scenes.push({ t0: t0, t1: t, titre: et.titre || "", n: i });
    });
    f.cadres.sort(function (a, b) { return a.t - b.t; });
    f.duree = t;
    Object.keys(f.pistes).forEach(function (n) { Object.keys(f.pistes[n]).forEach(function (p) { f.pistes[n][p].sort(function (a, b) { return a[0] - b[0]; }); }); });
    f.textes.sort(function (a, b) { return a.t0 - b.t0; }); f.textes.forEach(function (x, i) { var s = f.textes[i + 1]; if (s && x.t1 > s.t0) x.t1 = s.t0; });
    if (VOLUMES && !(sc && sc.traverse)) { degager(f); finir(f); }
    allure(f, unites, sc, trajets);
    return f;
  }

  // ------------------------------------------------------------ rien ne traverse
  // Demande de Nico (02/01/2027) : « un outil ne doit pas pouvoir traverser un mur ou le meuble à part si c'est son rôle ».
  // volumes.js dit la place que prend chaque outil (des points de sa surface, dans son repère de travail, sans la lame ni le
  // foret : eux entrent, c'est leur rôle). Pour chaque prise, le film regarde si l'outil entre dans un mur, le sol, le plafond,
  // l'établi ou une planche ; si oui, il le tourne autour de son point de travail (le manche part d'un autre côté) ou redresse
  // le manche, le moins possible. La pointe de l'outil ne bouge jamais. Un scénario « traverse: true » s'en passe.
  var VOLUMES = null, MINCE = 60, DERRIERE = 260, TOLERE = 5;
  function volumes(v) { if (v) VOLUMES = v; return VOLUMES; }
  function tolere(d) { return TOLERE + (d.souple || d.mou || 0); }   // un chiffon, une éponge, un manchon de laine se plient contre ce qu'ils touchent
  function tourneAutour(a, N, phi) { var c = Math.cos(phi), s = Math.sin(phi), d = (a[0] * N[0] + a[1] * N[1] + a[2] * N[2]) * (1 - c); return [a[0] * c + (N[1] * a[2] - N[2] * a[1]) * s + N[0] * d, a[1] * c + (N[2] * a[0] - N[0] * a[2]) * s + N[1] * d, a[2] * c + (N[0] * a[1] - N[1] * a[0]) * s + N[2] * d]; }
  function scal(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function unit(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  // Une boîte pleine : son centre, ses trois axes, ses demi-cotes (mm).
  function lieuPlein(f) {
    var l = f.lieu, H = l.h || 2500, L = l.larg || 3600, P = l.prof || 2600, dehors = l.sorte === "dehors", u = {}, X = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], r = [], e = 400;
    Object.keys(f.elements).forEach(function (n) { u[f.elements[n].sur] = 1; }); f.cadres.forEach(function (c) { u[c.sur] = 1; }); f.prises.forEach(function (p) { u[p.sur] = 1; });
    function plein(nom, x0, x1, y0, y1, z0, z1, plus) { r.push(Object.assign({ nom: nom, c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], a: X, h: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2] }, plus || {})); }
    // Dehors, un trou (fosse) : le sol est fait de dalles autour de lui, et il a un fond.
    function terrain(x0, x1, y0, y1, trous) {
      var F = trous[0]; if (!F) { if (x1 - x0 > 1 && y1 - y0 > 1) plein("le sol", x0, x1, y0, y1, -e, 0, { terre: 1, par: [0, 0, 1] }); return; }
      var a = Math.max(x0, F.u[0]), b = Math.min(x1, F.u[1]), c = Math.max(y0, F.v[0] - 1000), d = Math.min(y1, F.v[1] - 1000), reste = trous.slice(1); if (b - a < 1 || d - c < 1) return terrain(x0, x1, y0, y1, reste);
      terrain(x0, a, y0, y1, reste); terrain(b, x1, y0, y1, reste); terrain(a, b, y0, c, reste); terrain(a, b, d, y1, reste); plein("le fond du trou", a, b, c, d, -(F.prof || 200) - e, -(F.prof || 200), { terre: 1, par: [0, 0, 1] });
    }
    if (dehors) { terrain(-4500, 4500, -4700, 2300, [].concat(l.fosse || [])); if ((u.mur || l.mur) && !l.sans_mur) plein("le mur", -L / 2 - 700, L / 2 + 700, 0, e, 0, H + 400, { par: [0, -1, 0] }); }
    else {
      plein("le sol", -L / 2 - e, L / 2 + e, -P - e, e, -e, 0, { par: [0, 0, 1] }); plein("le mur", -L / 2 - e, L / 2 + e, 0, e, 0, H, { par: [0, -1, 0] });
      if (!l.sans_retour) plein("le mur de droite", L / 2, L / 2 + e, -P, e, 0, H, { par: [-1, 0, 0] });
      if (u.mur_g) plein("le mur de gauche", -L / 2 - e, -L / 2, -P, e, 0, H, { par: [1, 0, 0] });
      if (u.plafond || l.plafond) plein("le plafond", -L / 2 - e, L / 2 + e, -P, e, H, H + e, { par: [0, 0, -1] });
    }
    if (u.etabli) { var s = f.supports.etabli.o; plein("l'établi", -850, 850, s[1] - 375, s[1] + 375, s[2] - 40, s[2]); }
    return r;
  }
  // Les gros objets 3D qui comptent comme des pièces pleines : leurs blocs, en mm depuis leur point de pose (x0, x1, y0, y1, z0, z1).
  var PLEINS = {
    meuble_vasque: [[-400, 400, -235, 243, 0, 495]],                                       // la caisse ; la cuve, creuse, reste libre
    pack_wc: [[-200, 205, 140, 335, 405, 780], [-150, 150, -235, 290, 0, 330], [-200, 190, -325, 140, 400, 450]],   // le réservoir, le pied, l'abattant
    porte_panneaux_losange: [[-415, 415, -20, 20, 0, 2040]]
  };
  // Les planches, plaques et carreaux du film à l'instant tt (ce qui est caché ou effacé ne compte pas).
  function planches(f, tt) {
    var r = [];
    Object.keys(f.elements).forEach(function (n) {
      var e = f.elements[n], p = f.pistes[n] || {}, l, h, ep; if (e.traverse) return;
      if (e.f === "objet" && PLEINS[e.b] && !e.garde && !e.etire && (e.k == null)) {
        if ((p.vu ? valeur(p.vu, tt) : 1) <= 0.5 || p.alpha && valeur(p.alpha, tt) < 0.5) return; var dp = p.pos ? valeur(p.pos, tt) : [0, 0, 0], C = monde(f.supports[e.sur], e.en[0] + dp[0], e.en[1] + dp[1], (e.en[2] || 0) + dp[2]);
        PLEINS[e.b].forEach(function (q) { var z = e.debout ? (q[5] - q[4]) / 2 : 0; r.push({ nom: n, c: [C[0] + (q[0] + q[1]) / 2, C[1] + (q[2] + q[3]) / 2, C[2] + (q[4] + q[5]) / 2 - z], a: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], h: [(q[1] - q[0]) / 2, (q[3] - q[2]) / 2, (q[5] - q[4]) / 2] }); }); return;
      }
      if (e.f !== "boite" && e.f !== "grille") return;
      if (e.f === "grille") { if ((valeur(p.part, tt) || 0) < e.nu * e.nv) return; l = e.nu * (e.l + (e.joint || 0)); h = e.nv * (e.h + (e.joint || 0)); ep = e.ep || 8; } else { l = e.l; h = e.h; ep = e.ep; }
      if (ep < 2.6) return;   // un papier, une toile, un film : ce qui compte est dessous
      if ((p.vu ? valeur(p.vu, tt) : 1) <= 0.5 || p.alpha && valeur(p.alpha, tt) < 0.5) return;
      var S = f.supports[e.sur], pos = p.pos ? valeur(p.pos, tt) : [0, 0, 0], pe = p.penche ? valeur(p.penche, tt) : null, a = ((e.a || 0) + (p.tour ? valeur(p.tour, tt) || 0 : 0)) * Math.PI / 180, rd = Math.PI / 180;
      var ax = [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]], c = [0, 0, ep / 2], o = [e.en[0] + pos[0], e.en[1] + pos[1], (e.en[2] || 0) + pos[2]];
      if (pe && (pe[0] || pe[1] || pe[2])) {   // comme scene.js : autour du pivot, angles dans l'ordre x, y, z
        var R = function (v) { v = tourneAutour(v, [0, 0, 1], pe[2] * rd); v = tourneAutour(v, [0, 1, 0], pe[1] * rd); return tourneAutour(v, [1, 0, 0], pe[0] * rd); }, pv = e.pivot || [0, 0, 0], q = R([-pv[0], -pv[1], -(pv[2] || 0)]);
        ax = ax.map(R); c = R(c); o = [o[0] + pv[0] + q[0], o[1] + pv[1] + q[1], o[2] + (pv[2] || 0) + q[2]];
      }
      function M(v) { return [S.u[0] * v[0] + S.v[0] * v[1] + S.w[0] * v[2], S.u[1] * v[0] + S.v[1] * v[1] + S.w[1] * v[2], S.u[2] * v[0] + S.v[2] * v[1] + S.w[2] * v[2]]; }
      r.push({ nom: n, c: monde(S, o[0] + c[0], o[1] + c[1], o[2] + c[2]), a: ax.map(M), h: [l / 2, h / 2, ep / 2], terre: /^terre/.test(e.mat || "") });
    });
    return r;
  }
  // De combien l'outil entre dans un solide (mm), pointe en P, et par où il en sort. Une planche est mince : ce qui se trouve
  // derrière elle, vu du côté où l'outil travaille, l'a traversée si le chemin depuis la pointe passe par elle.
  function enfonce(pts, P, M, D, La, N, solides) {
    var pire = { mm: 0 }, R = pts.rayon; if (!R) { for (var z = R = 0; z < pts.length; z += 3) R = Math.max(R, Math.hypot(pts[z], pts[z + 1], pts[z + 2])); pts.rayon = R; }
    solides.forEach(function (s) {
      var d = [P[0] - s.c[0], P[1] - s.c[1], P[2] - s.c[2]], o = s.a.map(function (x) { return scal(d, x); }), loin = Math.hypot(Math.max(0, Math.abs(o[0]) - s.h[0]), Math.max(0, Math.abs(o[1]) - s.h[1]), Math.max(0, Math.abs(o[2]) - s.h[2])); if (loin > R) return;   // hors de portée
      var m = s.a.map(function (x) { return scal(M, x); }), q = s.a.map(function (x) { return scal(D, x); }), l = s.a.map(function (x) { return scal(La, x); });
      var bas = s.h.map(function (h) { return -h; }), haut = s.h.slice(), k = s.h[0] <= s.h[1] && s.h[0] <= s.h[2] ? 0 : s.h[1] <= s.h[2] ? 1 : 2, mince = s.h[k] * 2 < MINCE;
      if (mince) { var nk = scal(N, s.a[k]), cote = Math.abs(nk) > 0.5 && o[k] * (nk > 0 ? 1 : -1) > -s.h[k] - 50 ? nk : Math.abs(o[k]) >= s.h[k] - 0.5 ? o[k] : nk; if (cote >= 0) bas[k] -= DERRIERE; else haut[k] += DERRIERE; }
      for (var i = 0; i < pts.length; i += 3) {
        var mm = 1e9, x = [0, 0, 0], ax = 0, sens = 1;
        for (var j = 0; j < 3 && mm > pire.mm; j++) {
          x[j] = o[j] + pts[i] * m[j] + pts[i + 1] * q[j] + pts[i + 2] * l[j];
          if (haut[j] - x[j] < mm) { mm = haut[j] - x[j]; ax = j; sens = 1; } if (x[j] - bas[j] < mm) { mm = x[j] - bas[j]; ax = j; sens = -1; }
        }
        if (mm <= pire.mm) continue;
        if (mince && Math.abs(x[k]) > s.h[k] && !passe3(o, x, s.h)) continue;
        pire = { mm: mm, nom: s.nom, s: s, sortie: [s.a[ax][0] * sens * mm, s.a[ax][1] * sens * mm, s.a[ax][2] * sens * mm] };
      }
    });
    return pire;
  }
  // Les six façons de sortir un outil d'un solide, face par face : de combien le décaler pour qu'il n'y ait plus rien dedans.
  function issues(pts, P, M, D, La, N, s) {
    var d = [P[0] - s.c[0], P[1] - s.c[1], P[2] - s.c[2]], o = s.a.map(function (x) { return scal(d, x); }), m = s.a.map(function (x) { return scal(M, x); }), q = s.a.map(function (x) { return scal(D, x); }), l = s.a.map(function (x) { return scal(La, x); });
    var bas = s.h.map(function (h) { return -h; }), haut = s.h.slice(), k = s.h[0] <= s.h[1] && s.h[0] <= s.h[2] ? 0 : s.h[1] <= s.h[2] ? 1 : 2, r = [0, 0, 0, 0, 0, 0], nk;
    if (s.h[k] * 2 < MINCE) { nk = scal(N, s.a[k]); if ((Math.abs(nk) > 0.5 && o[k] * (nk > 0 ? 1 : -1) > -s.h[k] - 50 ? nk : Math.abs(o[k]) >= s.h[k] - 0.5 ? o[k] : nk) >= 0) bas[k] -= DERRIERE; else haut[k] += DERRIERE; }
    for (var i = 0; i < pts.length; i += 3) {
      var x = [0, 0, 0], j, dedans = true;
      for (j = 0; j < 3 && dedans; j++) { x[j] = o[j] + pts[i] * m[j] + pts[i + 1] * q[j] + pts[i + 2] * l[j]; if (x[j] <= bas[j] || x[j] >= haut[j]) dedans = false; }
      if (dedans) for (j = 0; j < 3; j++) { r[j * 2] = Math.max(r[j * 2], haut[j] - x[j]); r[j * 2 + 1] = Math.max(r[j * 2 + 1], x[j] - bas[j]); }
    }
    return r.map(function (v, i) { var a = s.a[i >> 1], g = (i % 2 ? -1 : 1) * v; return [a[0] * g, a[1] * g, a[2] * g]; }).filter(function (y) { return !s.par || scal(y, s.par) > 0; });   // d'un mur, on ne sort que du côté de la pièce
  }
  // Le plus petit décalage qui libère l'outil : essai(v) dit ce qu'il touche encore (mm, et ses issues) une fois décalé de v.
  // plat 2 : il travaille, il glisse le long du support sans se lever ; 1 : il peut se lever ; 0 : il est en chemin.
  function liberer(essai, N, tol, jusqu, plat) {
    var file = [{ v: [0, 0, 0], l: 0, n: 0 }];
    for (var tour = 0; tour < 26 && file.length; tour++) {
      var b = 0, i; for (i = 1; i < file.length; i++) if (file[i].l < file[b].l) b = i;
      var x = file.splice(b, 1)[0], q = essai(x.v); if (q.mm <= tol) return x.v; if (x.n > 3) continue;
      q.issues().forEach(function (y) {
        var k = scal(y, N); if (plat && (k < 0 || plat > 1)) y = [y[0] - N[0] * k, y[1] - N[1] * k, y[2] - N[2] * k]; if (Math.hypot(y[0], y[1], y[2]) < 1) return;
        var v = deplacer(x.v, y), l = Math.hypot(v[0], v[1], v[2]); if (l > jusqu || file.some(function (z) { return Math.hypot(z.v[0] - v[0], z.v[1] - v[1], z.v[2] - v[2]) < 1; })) return; file.push({ v: v, l: l, n: x.n + 1 });
      });
    }
    return null;
  }
  // Le chemin de a à b passe-t-il par la boîte de demi-cotes h ?
  function passe3(a, b, h) {
    var t0 = 0, t1 = 1;
    for (var j = 0; j < 3; j++) {
      var d = b[j] - a[j]; if (Math.abs(d) < 1e-9) { if (Math.abs(a[j]) >= h[j]) return false; continue; }
      var u = (-h[j] - a[j]) / d, v = (h[j] - a[j]) / d; if (u > v) { var w = u; u = v; v = w; } t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return false;
    }
    return true;
  }
  // La pose d'un outil (comme « tenir » dans scene.js) : son manche, son dessus, son côté.
  // Une spatule crantée, une taloche (roulis) s'inclinent autour de leur longueur : un long bord reste posé, l'autre se lève.
  function poseOutil(n, h, haut, incl, N, frappe) {
    var a = (incl + (OUTILS[n].frappe ? frappe * 35.5 : 0)) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), H = unit(h);
    if (OUTILS[n].roulis) { var L = croix(H, N), B = [N[0] * c + L[0] * s, N[1] * c + L[1] * s, N[2] * c + L[2] * s]; return [H, B, croix(H, B)]; }
    var M = unit([H[0] * c + N[0] * s, H[1] * c + N[1] * s, H[2] * c + N[2] * s]), k = scal(N, M), D = [N[0] - M[0] * k, N[1] - M[1] * k, N[2] - M[2] * k];
    if (Math.hypot(D[0], D[1], D[2]) < 0.05) { k = scal(haut, M); D = [haut[0] - M[0] * k, haut[1] - M[1] * k, haut[2] - M[2] * k]; }
    D = unit(D); var R = OUTILS[n].pivot; return [M, D, croix(M, D), R ? [(N[0] - D[0]) * R, (N[1] - D[1]) * R, (N[2] - D[2]) * R] : null];   // un manchon tourne autour de son axe : il reste posé, manche haut ou bas
  }
  // Poser l'outil SUR une planche dont le scénario donne le dessous (un nom désigne la base d'un élément) : la pointe remonte.
  function dessus(P, N, solides) {
    var t = 0;
    for (var tour = 0; tour < 3; tour++) {
      var k = 0; solides.forEach(function (s) {
        if (k || s.h[0] * 2 > 3000 && s.h[1] * 2 > 3000) return; var o = s.a.map(function (x) { return scal([P[0] + N[0] * t - s.c[0], P[1] + N[1] * t - s.c[1], P[2] + N[2] * t - s.c[2]], x); });
        if (o.some(function (v, j) { return Math.abs(v) > s.h[j] - 0.4; })) return;
        var u = 1e9; s.a.forEach(function (x, j) { var n = scal(N, x); if (Math.abs(n) > 1e-6) u = Math.min(u, ((n > 0 ? s.h[j] : -s.h[j]) - o[j]) / n); }); if (u > 0 && u < 130) k = u;
      });
      if (!k) break; t += k;
    }
    return t;
  }
  function deplacer(P, d) { return [P[0] + d[0], P[1] + d[1], P[2] + d[2]]; }
  function degager(f) {
    var lieu = lieuPlein(f), avant = {};
    f.prises.forEach(function (pr) {
      var n = pr.n, pts = VOLUMES[n], d = OUTILS[n], g = pr.g && pr.g.g || {}, p = f.pistes[n], N = pr.N; if (pr.ta == null || !pts) return;
      var t1 = Math.min(pr.t1, f.duree), nb = Math.max(2, Math.min(9, Math.ceil((t1 - pr.ta) / 0.8))), I = [], i, clesP = pr.cles.filter(function (c) { return c[0] === "p"; }).map(function (c) { return c[1]; });
      for (i = 0; i < nb; i++) { var ti = pr.ta + (t1 - pr.ta) * i / (nb - 1); I.push({ t: ti, s: lieu.concat(planches(f, ti)) }); }
      function autour(t) { if (clesP.length <= 12) return lieu.concat(planches(f, t)); var b = I[0]; I.forEach(function (x) { if (Math.abs(x.t - t) < Math.abs(b.t - t)) b = x; }); return b.s; }
      // 1. La pointe sur la pièce et non dedans (sauf ce qui scie ; un trou se perce depuis le dessus, d'un bloc).
      if (ENTRE[n] !== "tete" || d.souple) {
        var bloc = g.g === "percer" ? dessus(clesP[0][1], N, I[0].s) : g.g === "visser" || g.g === "enfoncer" ? 0 : null;
        clesP.forEach(function (c) { var m = bloc != null ? bloc : dessus(c[1], N, autour(c[0])); if (m) c[1] = [c[1][0] + N[0] * m, c[1][1] + N[1] * m, c[1][2] + N[2] * m]; });
      }
      if (d.roulis) clesP.forEach(function (c) {   // inclinée, elle se tient sur son bord le plus bas
        var b = poseOutil(n, valeur(p.h, c[0]), valeur(p.haut, c[0]), valeur(p.incl, c[0]), N, 0), bas = 0, j; for (j = 0; j < pts.length; j += 3) bas = Math.min(bas, pts[j] * scal(b[0], N) + pts[j + 1] * scal(b[1], N) + pts[j + 2] * scal(b[2], N));
        if (bas < -1) c[1] = [c[1][0] - N[0] * bas, c[1][1] - N[1] * bas, c[1][2] - N[2] * bas];
      });
      I.forEach(function (x) { x.P = valeur(p.p, x.t); x.h = valeur(p.h, x.t); x.haut = valeur(p.haut, x.t); x.incl = valeur(p.incl, x.t); });
      // 2. Comment le tenir : d'abord comme prévu, puis un peu décalé (un outil large le long d'un mur), puis tourné.
      var tol = tolere(d), max = d.long ? d.long / 2 + 120 : d.larg ? d.larg * 0.55 + 25 : d.patin ? 90 : d.frappe ? 45 : 0, coups = d.frappe ? [0, 1] : [0];
      function un(P, x, phi, di) {
        var h = phi ? tourneAutour(x.h, N, phi) : x.h, v = phi ? tourneAutour(x.haut, N, phi) : x.haut, r = { mm: 0 };
        coups.forEach(function (fr) {
          var b = poseOutil(n, h, v, x.incl + di, N, fr), P1 = fr ? [P[0] + N[0] * 75 + h[0] * 20, P[1] + N[1] * 75 + h[1] * 20, P[2] + N[2] * 75 + h[2] * 20] : b[3] ? deplacer(P, b[3]) : P, q = enfonce(pts, P1, b[0], b[1], b[2], N, x.s);
          if (q.mm > r.mm) { r = q; r.issues = function () { return issues(pts, P1, b[0], b[1], b[2], N, q.s); }; }
        });
        return r;
      }
      // De combien écarter la pointe, le long du support, pour que l'outil sorte de ce qu'il touche ; null s'il faudrait trop.
      function ecarter(P, x, phi, di, jusqu) { return liberer(function (v) { return un(deplacer(P, v), x, phi, di); }, N, tol, jusqu, 2); }
      function essai(phi, di, glisse) {
        var r = { mm: 0, phi: phi, di: di };
        for (var j = 0; j < I.length; j++) { var q = un(I[j].P, I[j], phi, di); if (q.mm > tol && glisse) { var e = ecarter(I[j].P, I[j], phi, di, max); if (e) { r.ecart = true; continue; } } if (q.mm > r.mm) { r.mm = q.mm; r.nom = q.nom; r.t = I[j].t; } if (r.mm > borne) break; }
        return r;
      }
      // Un long geste passe devant des choses différentes (un rouleau va du plafond au sol) : à chaque instant, le manche se
      // relève d'autant qu'il faut, ou l'outil s'écarte ; rien si ce n'est pas nécessaire.
      function ajuster(P, x, phi, di) {
        var r = un(P, x, phi, di); if (r.mm <= tol) return { mm: 0, plus: 0, e: null };
        var l = d.patin || perp ? [0] : [0, 8, 16, 24, 32, 40, 48, 56, 64]; l = l.filter(function (v) { return x.incl + di + v <= 84; });
        for (var j = 0; j < l.length; j++) { var q = l[j] ? un(P, x, phi, di + l[j]) : r; if (q.mm <= tol) return { mm: 0, plus: l[j], e: null }; var e = max && ecarter(P, x, phi, di + l[j], max); if (e) return { mm: 0, plus: l[j], e: e }; }
        r.plus = 0; return r;
      }
      function suivi(phi, di) { var r = { mm: 0, phi: phi, di: di, suivi: true }; for (var j = 0; j < I.length && r.mm <= borne; j++) { var q = ajuster(I[j].P, I[j], phi, di); if (q.mm > r.mm) { r.mm = q.mm; r.nom = q.nom; r.t = I[j].t; } } return r; }
      var borne = 1e9, base = essai(0, 0), mieux = base, der = avant[n], perp = (d.incl || 0) > 78;
      if (base.mm > tol) {
        borne = mieux.mm; var ordre = [];
        // Dans un même geste, l'outil reste tenu comme au point d'avant tant que cela va : la main ne change pas à chaque clou.
        if (der && der.g === pr.g && (der.phi || der.di)) ordre.push([der.phi, der.di, false], [der.phi, der.di, true]);
        if (max) ordre.push([0, 0, true]);
        var tours = !pr.fige || d.suit === 1 ? [0, 20, -20, 40, -40, 60, -60, 80, -80, 100, -100, 125, -125, 150, -150, 180] : d.patin ? (d.long ? [8, -8, 16, -16, 25, -25, 38, -38, 55, -55, 90] : []) : d.larg ? [0, 180] : [0, 25, -25, 45, -45, 70, -70, 95, -95, 180], leves = d.patin || perp ? [0] : [0, 7, -7, 14, -14, 22, 30, 38, 46], suite = [];
        tours.forEach(function (a) { leves.forEach(function (q) { if (a || q) { suite.push([a * Math.PI / 180, q, false, Math.abs(a) * 0.5 + Math.abs(q)]); if (max) suite.push([a * Math.PI / 180, q, true, Math.abs(a) * 0.5 + Math.abs(q) + 25]); } }); if (!d.patin && !perp) suite.push([a * Math.PI / 180, 0, "suivi", Math.abs(a) * 0.5 + 20]); });
        suite.sort(function (a, b) { return a[3] - b[3]; }); ordre = ordre.concat(suite);
        for (i = 0; i < ordre.length; i++) { var q = ordre[i][2] === "suivi" ? suivi(ordre[i][0], ordre[i][1]) : essai(ordre[i][0], ordre[i][1], ordre[i][2]); if (q.mm < mieux.mm - 0.5 || q.mm <= tol && mieux.mm > tol) { mieux = q; borne = q.mm; } if (q.mm <= tol) break; }
      }
      var phi = mieux.phi, di = mieux.di; avant[n] = { g: pr.g, phi: phi, di: di }; pr.phi = phi; pr.di = di; pr.avant = base; pr.apres = mieux;
      if (phi || di) pr.cles.forEach(function (c) { if (c[0] === "incl") c[1][1] += di; else if (c[0] !== "p" && phi) c[1][1] = tourneAutour(c[1][1], N, phi); });
      // Chaque instant du geste, une fois la prise choisie : ce qui toucherait encore se relève ou s'écarte, sans à-coup.
      var plus = [], rien = true;
      clesP.forEach(function (c) { var x = { h: valeur(p.h, c[0]), haut: valeur(p.haut, c[0]), incl: valeur(p.incl, c[0]), s: autour(c[0]) }, q = ajuster(c[1], x, 0, 0); if (q.e) c[1] = deplacer(c[1], q.e); if (q.plus) rien = false; plus.push([c[0], q.plus]); });
      if (!rien) {
        var hausse = function (t) { var m = 0; if (t < plus[0][0]) return hausse(plus[0][0]); plus.forEach(function (x) { m = Math.max(m, x[1] * (1 - Math.abs(x[0] - t) / 1.1)); }); return m; }, faits = [];
        pr.cles.forEach(function (c) { if (c[0] === "incl" && faits.indexOf(c[1]) < 0) { faits.push(c[1]); c[1][1] = Math.min(86, c[1][1] + hausse(c[1][0])); } });
      }
      // 3. D'où il arrive et où il repart : du même côté que le manche, sans passer dans un mur ni sous le sol.
      pr.loin.forEach(function (c) {
        var L = c[0][1], rg = p.p.indexOf(c[0]), vois = p.p[c[0][0] < pr.ta ? rg + 1 : rg - 1], P = vois ? vois[1] : c[1], k = [L[0] - c[1][0], L[1] - c[1][1], L[2] - c[1][2]]; if (phi) k = tourneAutour(k, N, phi);
        var x = { h: valeur(p.h, c[0][0]), haut: valeur(p.haut, c[0][0]), incl: valeur(p.incl, c[0][0]), s: autour(c[0][0]) }, M = poseOutil(n, x.h, x.haut, x.incl, N, 0)[0];
        // Plusieurs chemins possibles : en biais comme la main, droit devant, dans l'axe du manche, plus court ; le premier libre de bout en bout.
        var bon = null, moins = 1e9; [k, [N[0] * 190, N[1] * 190, N[2] * 190], [M[0] * 190, M[1] * 190, M[2] * 190], [k[0] * 0.5 + N[0] * 200, k[1] * 0.5 + N[1] * 200, k[2] * 0.5 + N[2] * 200], [N[0] * 90, N[1] * 90, N[2] * 90], [M[0] * 90, M[1] * 90, M[2] * 90], [N[0] * 40, N[1] * 40, N[2] * 40]].forEach(function (v) {
          if (moins <= tol) return; var mm = 0; [1, 0.7, 0.45, 0.25, 0.1].forEach(function (r) { if (mm < moins) mm = Math.max(mm, un([P[0] + v[0] * r, P[1] + v[1] * r, P[2] + v[2] * r], x, 0, 0).mm); }); if (mm < moins - 0.5) { moins = mm; bon = v; }
        });
        c[0][1] = deplacer(P, bon || k);
      });
    });
  }
  // L'outil n, tel qu'il est tenu à l'instant t : ce qu'il traverse (e : un déplacement à essayer).
  function touche1(f, n, t, solides, V, e) {
    var p = f.pistes[n], d = OUTILS[n], N = valeur(p.n, t), h = unit(valeur(p.h, t)), P = valeur(p.p, t), fr = p.frappe ? valeur(p.frappe, t) || 0 : 0, b = poseOutil(n, h, valeur(p.haut, t), valeur(p.incl, t), N, fr);
    if (d.frappe) P = [P[0] + N[0] * 75 * fr + h[0] * 20 * fr, P[1] + N[1] * 75 * fr + h[1] * 20 * fr, P[2] + N[2] * 75 * fr + h[2] * 20 * fr];
    if (b[3]) P = deplacer(P, b[3]); if (e) P = deplacer(P, e);
    var q = enfonce(V[n], P, b[0], b[1], b[2], N, d.creuse ? solides.filter(function (s) { return !s.terre; }) : solides);
    q.issues = function () { return issues(V[n], P, b[0], b[1], b[2], N, q.s); }; return q;
  }
  // Dernière passe : chaque outil suivi d'un bout à l'autre, trajets compris. Là où il toucherait encore quelque chose, il
  // s'écarte juste assez, en glissant le long du support tant qu'il travaille, sinon par où il peut ; sans à-coup.
  function finir(f) {
    var lieu = lieuPlein(f), MARGE = 0.35;
    Object.keys(f.pistes).forEach(function (n) {
      var p = f.pistes[n], d = OUTILS[n]; if (!d || !VOLUMES[n] || !p.vu || !p.p) return; var tol = tolere(d) - 1, prevu = p.p.slice(), mieux = null, moins = 1e9, fenetres = [[0, f.duree]], mes = f.prises.filter(function (x) { return x.n === n && x.ta != null; });
      for (var tour = 0; tour < 9 && fenetres.length; tour++) {
        var PAS = tour ? 0.05 : 0.1, groupes = [], g = null, reste = 0, avant = p.p.slice();
        fenetres.forEach(function (w) {
          for (var t = w[0]; t <= w[1]; t += PAS) {
            if (valeur(p.vu, t) <= 0.5) { g = null; continue; }
            var s = lieu.concat(planches(f, t)), q = touche1(f, n, t, s, VOLUMES); if (q.mm <= tol) { g = null; continue; } reste += q.mm * PAS;
            var N = valeur(p.n, t), pose = mes.some(function (x) { return t >= x.ta - 0.02 && t <= x.t1 + 0.02; }), e;
            var la = function (v) { return touche1(f, n, t, s, VOLUMES, v); }; e = pose ? liberer(la, N, tol, 200, 2) || liberer(la, N, tol, 300, 1) : liberer(la, N, tol, 450, 0) || liberer(la, N, tol, 1000, 0);
            var d0 = g && g[g.length - 1][1]; if (e && d0 && Math.hypot(e[0] - d0[0], e[1] - d0[1], e[2] - d0[2]) > 110 && la(d0).mm <= tol) e = d0;   // le même détour qu'à l'instant d'avant
            if (e) { var P0 = valeur(prevu, t), P1 = valeur(p.p, t); if (Math.hypot(P1[0] + e[0] - P0[0], P1[1] + e[1] - P0[1], P1[2] + e[2] - P0[2]) > 1100) e = null; }   // jamais loin de ce qui était prévu
            if (!e) { g = null; continue; } if (!g) { g = []; groupes.push(g); } g.push([t, e]);
          }
          g = null;
        });
        if (reste < moins) { moins = reste; mieux = avant; } fenetres = []; if (tour === 8) break;
        groupes.forEach(function (g) {
          var C = p.p, a = g[0][0] - MARGE, b = g[g.length - 1][0] + MARGE, i = 0, j = C.length - 1, neuve = false, finie = valeur(p.vu, b) <= 0.5;
          while (i + 1 < C.length && C[i + 1][0] <= a) i++; while (j > 0 && C[j - 1][0] >= b) j--;
          for (var k = i + 1; k < C.length && C[k][0] <= g[0][0] + 1e-6; k++) if (C[k][2] === "saut") { i = k; a = C[k][0]; neuve = true; }   // l'outil vient d'apparaître : il part déjà écarté
          for (k = i + 1; k <= j; k++) if (C[k][2] === "saut") { j = k - 1; b = Math.min(b, C[j][0]); break; }
          if (j <= i) return; var t0 = C[i][0], t1 = C[j][0], neuf = [];
          function mis(t) {
            var x = g[0], y = g[g.length - 1], k; if (t <= x[0]) k = !neuve && a < x[0] - 1e-6 ? Math.max(0, (t - a) / (x[0] - a)) : 1; else if (t >= y[0]) { x = y; k = !finie && b > y[0] + 1e-6 ? Math.max(0, (b - t) / (b - y[0])) : 1; } else { for (var q = 1; g[q][0] < t; q++); var u = (t - g[q - 1][0]) / (g[q][0] - g[q - 1][0]); return [0, 1, 2].map(function (c) { return g[q - 1][1][c] * (1 - u) + g[q][1][c] * u; }); }
            k = k * k * (3 - 2 * k); return [x[1][0] * k, x[1][1] * k, x[1][2] * k];
          }
          var nb = Math.max(2, Math.ceil((t1 - t0) / 0.09)), der = C[i];
          for (k = 0; k <= nb; k++) { var t = t0 + (t1 - t0) * k / nb; neuf.push([t, deplacer(valeur(C, t), mis(t)), k ? "lin" : der[2]]); }
          C.splice.apply(C, [i, j - i + 1].concat(neuf)); fenetres.push([Math.max(0, a), Math.min(f.duree, b)]);
        });
      }
      if (tour >= 8 && mieux) p.p = mieux;   // rien de mieux trouvé : on garde le passage qui touche le moins
    });
  }
  // Ce qui traverse, tout au long du film : pour le contrôle (outils/films/traverse.js), pas dans l'appli.
  function traversees(f, pas, volumes) {
    var lieu = lieuPlein(f), r = [], V = volumes || VOLUMES;
    Object.keys(f.pistes).forEach(function (n) {
      var p = f.pistes[n], d = OUTILS[n]; if (!d || !V[n] || !p.vu || !p.p) return; var tol = tolere(d), der = null;
      for (var t = 0, fin = f.tourne || f.duree; t <= fin; t += pas || 0.2) {
        if (valeur(p.vu, t) <= 0.5) { der = null; continue; }
        var q = touche1(f, n, t, lieu.concat(planches(f, t)), V); if (q.mm <= tol) { der = null; continue; }
        if (der && der.dans === q.nom) { der.t1 = t; if (q.mm > der.mm) { der.mm = q.mm; der.t = t; } continue; }
        var ou = f.pas.filter(function (x) { return t >= x[2] - 1e-6 && t <= x[3] + 1e-6; }).pop() || [0, 0]; der = { outil: n, dans: q.nom, mm: q.mm, t: t, t0: t, t1: t, etape: ou[0] + 1, geste: ou[1] + 1 }; r.push(der);
      }
    });
    return r;
  }

  // ------------------------------------------------------------ l'allure : deux fois plus vite, sauf le geste technique
  // Le film est un aperçu des étapes. Son allure standard est le double de celle où il est tourné (STANDARD) : les
  // déplacements, les attentes, ce qui se pose à la main, ce qui couvre ou frotte une surface (peindre, poncer, enduire,
  // essuyer, ébavurer). Un geste technique passe au ralenti, c'est-à-dire à l'allure tournée, celle d'une vraie main :
  // l'action seulement, pas l'outil qui vient ou repart. Quand un geste se répète (la vis suivante, la passe suivante,
  // la plaque suivante, ou une suite de gestes qui recommence à l'identique), les deux premiers se voient à l'allure normale
  // (trois quand ils sont courts, un seul quand il dure plus de 6 s), puis le reste défile cinq fois plus vite (REPETE ; demande de Nico du 02/01/2027). Rien n'est retiré du film : seul le temps qu'on y passe change. Une phrase garde toujours le temps
  // d'être lue. Un geste peut régler son allure : lent: true (ralenti), lent: false (jamais ralenti), vite: 1 (allure
  // tournée d'un bout à l'autre), vite: 4 (quatre fois l'allure tournée). Le scénario entier : posement: true, tout à
  // l'allure tournée.
  var STANDARD = 2, REPETE = 5, PERIODE = 8, LONG = 3.5;
  function allure(f, unites, sc, trajets) {
    var segs = [], parScene = {}, base = sc && sc.posement ? 1 : STANDARD;
    f.base = base;
    unites.forEach(function (u) { u.f = 1; (parScene[u.n] || (parScene[u.n] = [])).push(u); });
    if (!(sc && sc.posement)) Object.keys(parScene).forEach(function (n) {
      var U = parScene[n], rang = U.map(function () { return 0; });
      for (var p = 1; p <= PERIODE; p++) {
        var a = -1;
        for (var j = p; j <= U.length; j++) {
          var pareil = j < U.length && U[j].sig === U[j - p].sig;
          if (pareil && a < 0) a = j;
          if (!pareil && a >= 0) { if (j - a >= p) for (var q = a; q < j; q++) rang[q] = Math.max(rang[q], Math.floor((q - a) / p) + 1); a = -1; }
        }
      }
      U.forEach(function (u, k) {
        var normal = u.lent ? 1 : base, vu = (u.t1 - u.t0) / normal; u.f = rang[k] < (vu < 2.5 ? 3 : vu < 6 ? 2 : 1) ? normal : normal * REPETE;
        if (u.g === "dit" || u.t1 - u.t0 < 0.4) u.f = base;
        if (u.g === "cadre") u.f = Math.max(1, Math.min(u.f, (u.t1 - u.t0) / 0.7));   // la vue a le temps de glisser
        if (u.voulu > 0) u.f = u.voulu;
      });
    });
    // Dans un geste au ralenti, l'outil qui vient ou qui repart garde l'allure du film.
    if (!(sc && sc.posement)) {
      var tr = (trajets || []).slice().sort(function (a, b) { return a[0] - b[0]; }), lies = [];
      tr.forEach(function (x) { var d = lies[lies.length - 1]; if (d && x[0] <= d[1] + 1e-6) d[1] = Math.max(d[1], x[1]); else lies.push([x[0], x[1]]); });
      unites.slice().forEach(function (u) {
        if (u.f >= base - 0.01 || u.voulu > 0 || u.g === "dit" || u.g === "cadre") return;
        var ici = u.t0, fin = u.t1, bouts = [], lente = u.f;
        lies.forEach(function (x) { var a = Math.max(x[0], ici), b = Math.min(x[1], fin); if (b - a < 0.05) return; if (a - ici > 0.02) bouts.push([ici, a, 0]); bouts.push([a, b, 1]); ici = b; });
        if (!bouts.length) return;
        if (fin - ici > 0.02) bouts.push([ici, fin, 0]);
        bouts.forEach(function (m, k) {
          var v = k ? { sig: u.sig, g: u.g, n: u.n, lent: u.lent, f: lente } : u;
          v.t0 = m[0]; v.t1 = m[1]; if (m[2]) { v.f = base; v.trajet = 1; }
          if (k) unites.push(v);
        });
      });
    }
    // Un geste d'un seul tenant qui dure plus de 7 s (un long trait, une longue passe, une longue coupe) : on en voit
    // le début à son allure (3,5 s), puis la suite défile.
    if (!(sc && sc.posement)) unites.slice().forEach(function (u) {
      if (u.voulu > 0 || u.trajet || u.g === "dit" || u.g === "cadre" || (u.t1 - u.t0) / u.f <= LONG * 2) return;
      var m = u.t0 + LONG * u.f; unites.push({ t0: m, t1: u.t1, sig: u.sig, g: u.g, n: u.n, f: Math.min(u.f * REPETE, 10), suite: 1 }); u.t1 = m;
    });
    unites.sort(function (a, b) { return a.t0 - b.t0; });
    // Les pauses entre deux gestes d'une même étape : entre deux répétitions, elles défilent aussi.
    unites.slice().forEach(function (u, k, l) { var s = l[k + 1]; if (s && s.n === u.n && s.t0 > u.t1 + 1e-6) unites.push({ t0: u.t1, t1: s.t0, n: u.n, pause: 1, f: Math.max(base, Math.min(u.f, s.f)) }); });
    f.scenes.forEach(function (q) { unites.push({ t0: q.t1 - T.fin, t1: q.t1, n: q.n, pause: 1, f: base }); });   // le temps mort de fin d'étape, outils rangés
    unites.sort(function (a, b) { return a.t0 - b.t0; });
    // Tout instant du film appartient à une unité : ce qui reste (le début d'une étape, les outils qu'on range à la
    // fin) va à l'allure du film et peut s'allonger sous une phrase.
    var der = 0, bouche = [];
    unites.forEach(function (u) { if (u.t0 > der + 1e-6) bouche.push({ t0: der, t1: u.t0, n: u.n, pause: 1, f: base }); der = Math.max(der, u.t1); });
    if (f.duree > der + 1e-6) bouche.push({ t0: der, t1: f.duree, pause: 1, f: base });
    bouche.forEach(function (u) { unites.push(u); }); unites.sort(function (a, b) { return a.t0 - b.t0; });
    // Une phrase reste le temps d'être lue (16 signes par seconde, 2 s au moins) : elle tient jusqu'à la phrase suivante
    // ou la fin de son étape s'il le faut. Ce qui défile pendant ce temps ralentit juste assez ; si cela ne suffit pas,
    // la pause après le geste s'allonge (rien ne bouge alors : on lit).
    f.textes.forEach(function (x, i) {
      var s = f.textes[i + 1], sc0 = f.scenes.filter(function (q) { return x.t0 >= q.t0 - 1e-6 && x.t0 < q.t1; })[0];
      x.lu = Math.max(2, x.texte.length / 16) + 0.3; x.fin = Math.max(x.t1, Math.min(s ? s.t0 : 1e9, sc0 ? sc0.t1 : f.duree));
      var us = unites.filter(function (u) { return u.t1 > x.t0 + 1e-6 && u.t0 < x.fin - 1e-6; });
      function part(u) { return Math.min(u.t1, x.fin) - Math.max(u.t0, x.t0); }
      function montre() { var w = x.fin - x.t0; us.forEach(function (u) { w += part(u) / u.f - part(u); }); return w; }
      var W = montre();
      if (W < x.lu) { var vif = 0, k; us.forEach(function (u) { if (u.f > 1 && !(u.voulu > 0)) vif += part(u) / u.f; }); k = vif ? vif / (vif + x.lu - W) : 1; us.forEach(function (u) { if (u.f > 1 && !(u.voulu > 0)) u.f = Math.max(1, u.f * k); }); W = montre(); }
      if (W < x.lu - 0.01) { var P = 0, ps = us.filter(function (u) { return u.pause && u.t0 >= x.t0 && u.t1 <= x.fin + 1e-6; }); ps.forEach(function (u) { P += (u.t1 - u.t0) / u.f; }); if (P > 0) ps.forEach(function (u) { u.f = u.f * P / (P + x.lu - W); }); }
    });
    unites.forEach(function (u) { if (Math.abs(u.f - base) > 0.01) segs.push([u.t0, u.t1, u.f]); });
    segs.sort(function (a, b) { return a[0] - b[0]; });
    // La table : à tel instant du film tourné (t) correspond tel instant montré (j).
    var T0 = [0], J = [0], F = [], t = 0, j = 0;
    function point(tt, ff) { if (tt <= t + 1e-9) return; j += (tt - t) / ff; t = tt; T0.push(t); J.push(j); F.push(ff); }
    segs.forEach(function (s) { if (s[1] <= t) return; point(Math.max(t, s[0]), base); point(s[1], s[2]); });
    point(f.duree, base);
    f.allure = { t: T0, j: J, f: F }; f.tourne = f.duree;
    function J_(x) { return joue(f, x); }
    f.scenes.forEach(function (s) { s.t0 = J_(s.t0); s.t1 = J_(s.t1); });
    f.textes.forEach(function (x) { var a = J_(x.t0); x.t1 = Math.min(J_(x.fin), Math.max(J_(x.t1), a + x.lu)); x.t0 = a; delete x.fin; });
    // La vue a fini de glisser quand le cadre suivant arrive.
    f.cadres.forEach(function (c) { var a = J_(c.t); c.glisse = Math.max(0.7, Math.min(1.4, J_(c.t + T.cadre * base) - a)); c.t = a; });
    f.cadres.forEach(function (c, i) { var s = f.cadres[i + 1]; if (s && s.t - c.t < c.glisse) c.glisse = Math.max(0.2, s.t - c.t); });
    f.duree = J_(f.duree);
  }
  function entre(X, Y, x) {
    if (x <= X[0]) return Y[0]; var n = X.length - 1; if (x >= X[n]) return Y[n];
    var lo = 0, hi = n, mi; while (hi - lo > 1) { mi = (lo + hi) >> 1; if (X[mi] <= x) lo = mi; else hi = mi; }
    return Y[lo] + (Y[hi] - Y[lo]) * (x - X[lo]) / (X[hi] - X[lo]);
  }
  // L'instant montré d'un instant tourné, et l'inverse ; l'allure en cours à un instant montré (1 : l'allure tournée,
  // le ralenti ; f.base : l'allure standard du film ; au-delà : une répétition qui défile).
  function joue(f, t) { return f.allure ? entre(f.allure.t, f.allure.j, t) : t; }
  function tourne(f, j) { return f.allure ? entre(f.allure.j, f.allure.t, j) : j; }
  function vite(f, j) { var a = f.allure; if (!a) return 1; for (var i = 1; i < a.j.length; i++) if (j < a.j[i]) return a.f[i - 1]; return 1; }

  // ------------------------------------------------------------ l'état du film à l'instant t
  function valeur(cles, t) {
    if (!cles || !cles.length) return undefined;
    if (t <= cles[0][0]) return cles[0][1];
    var lo = 0, hi = cles.length - 1, mi;
    while (lo < hi) { mi = (lo + hi + 1) >> 1; if (cles[mi][0] <= t) lo = mi; else hi = mi - 1; }
    var a = cles[lo], b = cles[lo + 1]; if (!b) return a[1];
    if (b[2] === "saut" || b[0] <= a[0]) return a[1];
    var k = (t - a[0]) / (b[0] - a[0]), kk = b[2] === "lin" ? k : b[2] === "main" ? main(k) : doux(k), v = mel(a[1], b[1], kk);
    if (b[3]) { var s = 4 * kk * (1 - kk); v = v.map(function (x, i) { return x + b[3][i] * s; }); }
    return v;
  }
  function etat(f, t) {
    // t : l'instant montré (celui de la barre de lecture) ; e.t : l'instant tourné, celui des pistes et des traces.
    t = Math.max(0, Math.min(f.duree, t));
    var tt = Math.max(f.depart || 0, tourne(f, t)), e = { t: tt, joue: t, vite: vite(f, t), el: {}, outils: {}, texte: "", scene: 0, cam: null };
    Object.keys(f.pistes).forEach(function (n) { var p = f.pistes[n], o = {}; Object.keys(p).forEach(function (k) { o[k] = valeur(p[k], tt); }); (f.outils[n] ? e.outils : e.el)[n] = o; });
    f.textes.forEach(function (x) { if (t >= x.t0 && t < x.t1) e.texte = x.texte; });
    for (var i = f.scenes.length - 1; i > 0; i--) if (t >= f.scenes[i].t0 - 1e-6) { e.scene = i; break; }
    // La vue glisse d'un cadre au suivant, en T.cadre secondes.
    var c = f.cadres, a = c[0], b = null;
    for (var j = 0; j < c.length; j++) if (t >= c[j].t) { a = c[j]; b = j ? c[j - 1] : null; }
    if (a) { var k = b ? doux((t - a.t) / (a.glisse || T.cadre)) : 1; e.cam = !b || k >= 1 ? { cible: a.cible, large: a.large, sur: a.sur, az: a.az, el: a.el } : { cible: mel(b.cible, a.cible, k), large: mel(b.large, a.large, k), sur: k < 0.5 ? b.sur : a.sur, az: a.az, el: a.el, de: b, vers: a, k: k }; }
    return e;
  }

  // ------------------------------------------------------------ contrôler un scénario avant de le montrer
  // Rend la liste des défauts (vide : le scénario est bon). titres : les titres des étapes du tutoriel, dans l'ordre.
  function limites(sc) { return sc && sc.ample ? { etape: 480, film: 3000 } : { etape: 240, film: 1500 }; }
  function verifier(sc, titres) {
    var l = [];
    if (!sc || typeof sc !== "object") return ["scénario illisible"];
    if (!Array.isArray(sc.etapes) || !sc.etapes.length) l.push("aucune étape");
    if (sc.lieu && sc.lieu.sorte && ["piece", "dehors", "atelier"].indexOf(sc.lieu.sorte) < 0) l.push("lieu inconnu « " + sc.lieu.sorte + " »");
    var f; try { f = construire(sc); } catch (e) { return l.concat(["le film ne se construit pas : " + (e && e.message)]); }
    l = l.concat(f.erreurs);
    if (titres) { if (titres.length !== (sc.etapes || []).length) l.push("le tutoriel a " + titres.length + " étapes, le film " + (sc.etapes || []).length); else titres.forEach(function (x, i) { if (sc.etapes[i].titre !== x) l.push("étape " + (i + 1) + " : titre « " + sc.etapes[i].titre + " », attendu « " + x + " »"); }); }
    Object.keys(f.elements).forEach(function (n) { var e = f.elements[n], S = f.supports[e.sur]; if (e.en[0] < S.min[0] || e.en[0] > S.max[0] || e.en[1] < S.min[1] || e.en[1] > S.max[1]) l.push("élément « " + n + " » : hors de son support (" + e.sur + ")"); });
    Object.keys(f.pistes).forEach(function (n) { Object.keys(f.pistes[n]).forEach(function (p) { f.pistes[n][p].forEach(function (c) { var v = c[1]; if ([].concat(v).some(function (x) { return typeof x !== "number" || !isFinite(x); })) l.push("« " + n + " » : valeur illisible (" + p + ")"); }); }); });
    // Rien ne s'éternise : 4 minutes par étape, 25 minutes en tout. « ample » : un tutoriel de plusieurs jours, dont une
    // étape vaut une journée de travail (un plafond suspendu), a droit à 7 minutes par étape et 50 minutes en tout.
    var lim = limites(sc);
    f.scenes.forEach(function (s) { if (s.t1 - s.t0 > lim.etape) l.push("étape « " + s.titre + " » : plus de " + Math.round(lim.etape / 60) + " minutes (" + Math.round(s.t1 - s.t0) + " s)"); });
    if (f.duree > lim.film) l.push("film de plus de " + Math.round(lim.film / 60) + " minutes");
    return l;
  }

  // ------------------------------------------------------------ le film d'un tutoriel sur mesure (écrit par l'Artisan IA)
  // L'IA répond dans un format à plat (serveur/fonctions/artisan/consignes.ts, FILM) : tous les champs sont là, vides
  // quand ils ne servent pas. depuisIA en fait un scénario ; assainir retire ce qui ne tient pas debout ; pourTutoriel
  // rend le scénario prêt à jouer, ou null : un tutoriel sur mesure sans film reste un tutoriel complet.
  var GESTES_IA = ["cadre", "dit", "attendre", "poser", "montrer", "retirer", "tracer", "couper", "cordon", "lisser", "etaler", "peindre", "poncer", "essuyer", "gratter", "percer", "visser", "devisser", "enfoncer", "frapper", "controler", "tourner"];
  function nombre(x) { return typeof x === "number" && isFinite(x) ? x : 0; }
  function pointIA(p) { return Array.isArray(p) && p.length >= 2 && p.every(function (x) { return typeof x === "number" && isFinite(x); }) ? p.slice(0, 3) : null; }
  function depuisIA(o) {
    o = o || {};
    var sc = { titre: String(o.titre || ""), lieu: { sorte: o.lieu === "dehors" ? "dehors" : "piece", sur: supports({})[o.sur] ? o.sur : "mur" }, elements: {}, etapes: [] };
    (Array.isArray(o.elements) ? o.elements : []).forEach(function (e) {
      if (!e || !e.nom || typeof e.nom !== "string" || sc.elements[e.nom]) return;
      var x = { f: String(e.f || ""), en: [nombre(e.u), nombre(e.v)].concat(nombre(e.w) ? [nombre(e.w)] : []) };
      if (e.sur) x.sur = String(e.sur);
      ["l", "h", "ep", "d", "long", "nu", "nv", "joint"].forEach(function (k) { if (nombre(e[k]) > 0) x[k] = e[k]; });
      var pts = (Array.isArray(e.pts) ? e.pts : []).map(pointIA).filter(Boolean); if (pts.length >= 2) { x.pts = pts; delete x.en; }   // un tracé se place par ses points
      if (e.matiere) x.mat = String(e.matiere) + (/^#[0-9a-fA-F]{6}$/.test(e.couleur || "") ? "|" + e.couleur : "");
      if (x.f === "objet") { x.b = String(e.objet || ""); if (e.debout) x.debout = true; }
      if (x.f === "zone" && e.rond) x.rond = true;
      if (e.deja) { x.la = true; x.fait = true; }
      sc.elements[e.nom] = x;
    });
    (Array.isArray(o.etapes) ? o.etapes : []).forEach(function (et) {
      // « quoi » peut nommer plusieurs éléments (« trou_1, trou_2 ») : le même geste est refait sur chacun, la phrase dite une fois.
      var gestes = []; (Array.isArray(et && et.gestes) ? et.gestes : []).forEach(function (g) {
        g = g || {}; var noms = String(g.quoi || "").split(",").map(function (n) { return n.trim(); }).filter(Boolean);
        if (noms.length < 2 || g.g === "cadre") gestes.push(noms.length > 1 ? Object.assign({}, g, { quoi: noms[0] }) : g);
        else noms.slice(0, 24).forEach(function (n, i) { gestes.push(Object.assign({}, g, { quoi: n, dit: i ? "" : g.dit })); });
      });
      sc.etapes.push({ titre: String((et && et.titre) || ""), gestes: gestes.map(function (g) {
        var x = { g: String(g.g || "") }, en = pointIA(g.en), pts = (Array.isArray(g.pts) ? g.pts : []).map(pointIA).filter(Boolean);
        if (GESTES_IA.indexOf(x.g) < 0) x.g = "inconnu";
        if (x.g === "cadre") { x.vers = g.quoi || en || [0, 0]; if (nombre(g.large) > 0) x.large = Math.max(200, Math.min(3000, g.large)); }
        else {
          if (g.quoi) x.quoi = String(g.quoi);
          if (en && !(x.g === "controler" && !en[0] && !en[1] && g.quoi)) x.en = en; else if (g.quoi && (x.g === "controler" || x.g === "frapper")) x.en = String(g.quoi);
          if (x.g === "frapper") delete x.quoi;
        }
        if (g.avec) x.avec = String(g.avec);
        if (pts.length >= 2) x.pts = pts;
        if (g.sur) x.sur = String(g.sur);
        if (g.sens === "u" || g.sens === "v") x.sens = g.sens;
        if (nombre(g.angle)) x.angle = g.angle;
        if (nombre(g.duree) > 0) x.duree = Math.max(1, Math.min(30, g.duree));
        if (g.dit) x.dit = String(g.dit).trim();
        // Lisser une surface (et non un cordon) : l'outil repasse dessus sans rien déposer.
        var cible = x.quoi && sc.elements[x.quoi];
        if (x.g === "lisser" && cible && !cible.pts && pts.length < 2) { x.g = "essuyer"; x.avec = x.avec || "lisseuse"; }
        else if (x.g === "lisser" && !x.avec) x.avec = "couteau";
        return x;
      }) });
    });
    return sc;
  }
  // Retire d'un scénario ce que le moteur refuse (geste, outil ou élément inconnu, point illisible), ramène chaque chose
  // sur son support, raccourcit les phrases trop longues. Rend le scénario corrigé ; verifier dit ensuite s'il est bon.
  function assainir(sc, titres) {
    sc = JSON.parse(JSON.stringify(sc || {})); sc.elements = sc.elements || {}; sc.etapes = Array.isArray(sc.etapes) ? sc.etapes : [];
    if (titres && titres.length === sc.etapes.length) sc.etapes.forEach(function (et, i) { et.titre = titres[i]; });
    var S = supports(sc.lieu), par = (sc.lieu && sc.lieu.sur) || "mur";
    Object.keys(sc.elements).forEach(function (n) {
      var e = sc.elements[n], Sx = S[e.sur || par]; if (!Sx || !Array.isArray(e.en)) return;
      e.en[0] = Math.max(Sx.min[0], Math.min(Sx.max[0], nombre(e.en[0]))); e.en[1] = Math.max(Sx.min[1], Math.min(Sx.max[1], nombre(e.en[1])));
    });
    sc.etapes.forEach(function (et) { (et.gestes = Array.isArray(et.gestes) ? et.gestes : []).forEach(function (g) {
      if (!g.dit) return; var d = String(g.dit).replace(/\s+/g, " ").trim();
      if (d.length > 150) { var m = /^.{20,148}?[.!?](?=\s|$)/.exec(d); d = m ? m[0] : ""; }   // la première phrase, si elle tient ; sinon rien
      if (d && !/[.!?…]$/.test(d)) d += ".";
      if (d) g.dit = d; else delete g.dit;
    }); });
    // Une grande surface ne se parcourt pas centimètre par centimètre : quelques passes lentes montrent le geste
    // (six pour ce qui dépose une couche, quatre pour poncer, essuyer ou gratter), sans presser la main.
    var HABITUEL = { etaler: "couteau", peindre: "rouleau", poncer: "cale", essuyer: "eponge", gratter: "grattoir" };
    sc.etapes.forEach(function (et) { et.gestes.forEach(function (g) {
      var e = HABITUEL[g.g] && sc.elements[g.quoi]; if (!e || !(e.l > 0) || !(e.h > 0)) return;
      var d = OUTILS[g.avec || HABITUEL[g.g]] || {}, sens = g.sens || ((e.sur || par) === "mur" ? "v" : "u"), le = (sens === "u" ? e.h : e.l) * (e.f === "grille" ? (sens === "u" ? e.nv : e.nu) || 1 : 1);
      var n = Math.ceil(le / Math.max(20, (d.larg || 100) * 0.9)), plafond = e.f === "zone" && ["etaler", "peindre"].indexOf(g.g) >= 0 ? 6 : 4;
      g.passes = Math.min(n, plafond);
    }); });
    for (var tour = 0; tour < 8; tour++) {
      var f; try { f = construire(JSON.parse(JSON.stringify(sc))); } catch (e) { return sc; }
      var gestes = {}, elements = {}, reste = 0;
      f.erreurs.forEach(function (m) {
        var a = /^étape (\d+), geste (\d+)/.exec(m), b = /^élément « (.+?) »/.exec(m);
        if (a) gestes[a[1] + "/" + a[2]] = 1; else if (b) elements[b[1]] = 1; else if (!/sans geste/.test(m)) reste++;
      });
      if (!Object.keys(gestes).length && !Object.keys(elements).length) break;
      Object.keys(elements).forEach(function (n) { delete sc.elements[n]; });
      sc.etapes.forEach(function (et, i) { et.gestes = et.gestes.filter(function (g, j) {
        if (gestes[(i + 1) + "/" + (j + 1)]) return false;
        return ![].concat(g.quoi || [], typeof g.vers === "string" ? g.vers : [], typeof g.en === "string" ? g.en : []).some(function (n) { return elements[n]; });
      }); });
    }
    sc.etapes.forEach(function (et) { if (!et.gestes.length) et.gestes.push({ g: "attendre", duree: 3 }); });
    // Une étape de plus de quatre minutes : ses surfaces se font en moins de passes (deux au moins), jamais plus vite.
    for (tour = 0; tour < 30; tour++) {
      var film; try { film = construire(JSON.parse(JSON.stringify(sc))); } catch (e) { break; }
      var longues = film.scenes.map(function (x, i) { return x.t1 - x.t0 > 235 ? i : -1; }).filter(function (i) { return i >= 0; }), moins = 0;
      longues.forEach(function (i) {
        var l = sc.etapes[i].gestes.filter(function (g) { return g.passes > 2; }).sort(function (a, b) { return b.passes - a.passes; });
        if (l.length) { var zone = l[0].quoi, n = l[0].passes - 1; sc.etapes.forEach(function (et) { et.gestes.forEach(function (g) { if (g.quoi === zone && g.passes > n) g.passes = n; }); }); moins++; }
      });
      if (!moins) break;
    }
    return sc;
  }
  // Une étape que l'IA n'a pas cadrée elle-même : la vue s'approche de chaque geste fin (percer, visser, cheviller,
  // contrôler) et suit la main d'une fixation à l'autre, puis recule pour un geste large. Sans cela, six trous de 8 mm
  // répartis sur deux mètres de mur se percent vus de loin, et l'on ne voit rien.
  var FINS = ["percer", "visser", "devisser", "enfoncer", "frapper", "controler", "tourner"];
  function cadrerDePres(sc) {
    var par = (sc.lieu && sc.lieu.sur) || "mur";
    function etendue(e) {
      if (!e) return 0;
      if (e.pts) { var a = [1e9, 1e9], b = [-1e9, -1e9]; e.pts.forEach(function (q) { for (var i = 0; i < 2; i++) { a[i] = Math.min(a[i], q[i]); b[i] = Math.max(b[i], q[i]); } }); return Math.max(b[0] - a[0], b[1] - a[1]); }
      return Math.max((e.l || e.d || 0) * (e.nu || 1), (e.h || e.d || 0) * (e.nv || 1), e.long || 0);
    }
    sc.etapes.forEach(function (et) {
      if (et.gestes.some(function (g) { return g.g === "cadre"; })) return;
      var pres = null, sortie = [];
      et.gestes.forEach(function (g) {
        var e = typeof g.quoi === "string" ? sc.elements[g.quoi] : typeof g.en === "string" ? sc.elements[g.en] : null;
        var milieu = e && e.pts ? [(e.pts[0][0] + e.pts[e.pts.length - 1][0]) / 2, (e.pts[0][1] + e.pts[e.pts.length - 1][1]) / 2] : null;   // un tracé n'a pas de place : on vise son milieu
        var p = Array.isArray(g.en) ? g.en : milieu || (e && e.en), sur = g.sur || (e && e.sur) || par, vers = Array.isArray(g.en) ? g.en : milieu || g.quoi || g.en;
        if (!p || vers == null || ["dit", "attendre"].indexOf(g.g) >= 0) { sortie.push(g); return; }
        var grand = etendue(e), fin = FINS.indexOf(g.g) >= 0 && (g.g !== "controler" || grand < 500);
        if (fin) {
          if (!pres || pres.sur !== sur || Math.hypot(p[0] - pres.p[0], p[1] - pres.p[1]) > 300) { sortie.push({ g: "cadre", vers: vers, large: Math.max(650, grand * (grand > 300 ? 2.6 : 1.6)), sur: sur }); pres = { p: p, sur: sur }; }
        } else if (pres) { sortie.push({ g: "cadre", vers: vers, large: Math.max(900, grand * 1.25 + 200), sur: sur }); pres = null; }
        sortie.push(g);
      });
      et.gestes = sortie;
    });
    return sc;
  }

  // brut : la réponse de l'IA ; titres : les titres des étapes du tutoriel ; objets : les objets 3D connus (film/objets.js).
  // Rend le scénario prêt à jouer, ou null
  // (défaut qui reste, ou film trop pauvre : moins de la moitié des étapes montrent un vrai geste).
  function pourTutoriel(brut, titres, titre, objets) {
    var sc; try {
      sc = depuisIA(typeof brut === "string" ? JSON.parse(brut) : brut);
      if (objets) Object.keys(sc.elements).forEach(function (n) { var e = sc.elements[n]; if (e.f === "objet" && objets.indexOf(e.b) < 0) e.f = "objet inconnu"; });   // assainir le retire, avec ses gestes
      sc = cadrerDePres(assainir(sc, titres));
    } catch (e) { return null; }
    if (titre) sc.titre = titre;
    if (verifier(sc, titres).length) return null;
    var vrais = sc.etapes.filter(function (et) { return et.gestes.filter(function (g) { return ["cadre", "dit", "attendre"].indexOf(g.g) < 0; }).length >= 1; }).length;
    return vrais * 2 >= sc.etapes.length ? sc : null;
  }

  return { definir: definir, scenario: function (id) { return depot[id] || null; }, connus: function () { return Object.keys(depot); }, construire: construire, etat: etat, joue: joue, tourne: tourne, verifier: verifier,
    depuisIA: depuisIA, assainir: assainir, pourTutoriel: pourTutoriel, GESTES_IA: GESTES_IA,
    supports: supports, limites: limites, monde: monde, OUTILS: OUTILS, ENTRE: ENTRE, volumes: volumes, poseOutil: poseOutil, lieuPlein: lieuPlein, planches: planches, traversees: traversees, touche1: touche1, FORMES: FORMES, DUREES: T, longueur: longueur, surChemin: surChemin, valeur: valeur };
})();
if (typeof window !== "undefined") window.Film = Film;
if (typeof module !== "undefined") module.exports = Film;
