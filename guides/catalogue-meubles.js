/*
 * Le catalogue des meubles et lumières (cm ; lm pour les lumières), partagé par l'agencement (agencement.html,
 * amenagement.js) et l'affinage par photos (photos.html). Chaque objet : nom, famille f, largeur w, profondeur d,
 * hauteur h, hauteur au sol z, place à laisser devant (devant), modèle sur mesure (sm).
 */
"use strict";
(function () {
  // Chaque objet : nom, famille, w (largeur), d (profondeur), h (hauteur), z (hauteur au sol), devant (place à laisser devant), sm (modèle sur mesure).
  var FAM = {
    cuisine: { nom: "Cuisine", c: "#D9C2A0" }, salon: { nom: "Salon", c: "#B9C7DD" }, chambre: { nom: "Chambre", c: "#D7C3DE" },
    atelier: { nom: "Atelier", c: "#C9D3B1" }, rangement: { nom: "Rangements", c: "#E6D6B8" }, lumiere: { nom: "Lumières", c: "#FFC93C" }, mesure: { nom: "Mes meubles sur mesure", c: "#F2D58A" }
  };
  var CAT = {
    bas60: { nom: "Meuble bas 60", f: "cuisine", w: 60, d: 60, h: 90, devant: 100 },
    bas120: { nom: "Meuble bas 120", f: "cuisine", w: 120, d: 60, h: 90, devant: 100 },
    haut60: { nom: "Meuble haut 60", f: "cuisine", w: 60, d: 35, h: 70, z: 145, mural: true },
    colonne: { nom: "Colonne four", f: "cuisine", w: 60, d: 60, h: 215, devant: 100 },
    frigo: { nom: "Réfrigérateur", f: "cuisine", w: 60, d: 65, h: 185, devant: 100 },
    lv: { nom: "Lave-vaisselle", f: "cuisine", w: 60, d: 60, h: 85, devant: 100 },
    plaque: { nom: "Plaque de cuisson", f: "cuisine", w: 60, d: 52, h: 3, z: 88 },
    hotte: { nom: "Hotte", f: "cuisine", w: 60, d: 50, h: 40, z: 155, mural: true },
    ilot: { nom: "Îlot", f: "cuisine", w: 120, d: 90, h: 90, devant: 100 },
    table4: { nom: "Table 4 personnes", f: "cuisine", w: 120, d: 80, h: 75, devant: 70 },
    chaise: { nom: "Chaise", f: "cuisine", w: 45, d: 50, h: 90 },
    canape: { nom: "Canapé 3 places", f: "salon", w: 210, d: 90, h: 85 },
    fauteuil: { nom: "Fauteuil", f: "salon", w: 80, d: 85, h: 80 },
    tablebasse: { nom: "Table basse", f: "salon", w: 110, d: 60, h: 42, sm: "table-basse" },
    meubletv: { nom: "Meuble TV", f: "salon", w: 160, d: 42, h: 55, sm: "meuble-bas" },
    biblio: { nom: "Bibliothèque", f: "salon", w: 80, d: 30, h: 200, devant: 70, sm: "bibliotheque" },
    tapis: { nom: "Tapis", f: "salon", w: 200, d: 140, h: 1, sol: true },
    lit140: { nom: "Lit 140 × 190", f: "chambre", w: 150, d: 205, h: 50 },
    lit90: { nom: "Lit 90 × 190", f: "chambre", w: 100, d: 205, h: 50 },
    armoire: { nom: "Armoire", f: "chambre", w: 120, d: 60, h: 220, devant: 80 },
    commode: { nom: "Commode", f: "chambre", w: 100, d: 50, h: 85, devant: 70 },
    chevet: { nom: "Table de chevet", f: "chambre", w: 45, d: 40, h: 50 },
    bureau: { nom: "Bureau", f: "chambre", w: 120, d: 60, h: 74, devant: 80, sm: "bureau" },
    etabli: { nom: "Établi", f: "atelier", w: 150, d: 70, h: 90, devant: 90, sm: "etabli" },
    rayonnage: { nom: "Rayonnage", f: "atelier", w: 100, d: 40, h: 180, devant: 80 },
    servante: { nom: "Servante à outils", f: "atelier", w: 70, d: 45, h: 95, devant: 60 },
    panneau: { nom: "Panneau à outils", f: "atelier", w: 120, d: 3, h: 80, z: 110, mural: true },
    etagerem: { nom: "Étagère murale", f: "atelier", w: 100, d: 22, h: 60, z: 140, mural: true, sm: "etagere-murale" },
    placard: { nom: "Placard 2 portes", f: "rangement", w: 100, d: 60, h: 240, devant: 80 },
    dressing: { nom: "Dressing ouvert", f: "rangement", w: 200, d: 55, h: 220, devant: 80 },
    chaussures: { nom: "Meuble à chaussures", f: "rangement", w: 80, d: 30, h: 100, devant: 60 },
    echelle: { nom: "Étagère échelle", f: "rangement", w: 70, d: 42, h: 180, sm: "etagere-echelle" },
    plafonnier: { nom: "Plafonnier", f: "lumiere", w: 40, d: 40, h: 8, z: -8, lm: 1500, plafond: true },
    suspension: { nom: "Suspension", f: "lumiere", w: 35, d: 35, h: 25, z: -80, lm: 800, plafond: true },
    spot: { nom: "Spot encastré", f: "lumiere", w: 9, d: 9, h: 2, z: -2, lm: 400, plafond: true },
    reglette: { nom: "Réglette LED 120 cm", f: "lumiere", w: 120, d: 8, h: 5, z: -5, lm: 3000, plafond: true },
    applique: { nom: "Applique murale", f: "lumiere", w: 20, d: 12, h: 20, z: 180, lm: 500, mural: true },
    ruban: { nom: "Ruban LED sous meuble (1 m)", f: "lumiere", w: 100, d: 2, h: 1, z: 144, lm: 500, mural: true, plan: true },
    lampadaire: { nom: "Lampadaire", f: "lumiere", w: 35, d: 35, h: 170, lm: 1200 }
  };
  window.CatalogueMeubles = { FAM: FAM, CAT: CAT };
})();
