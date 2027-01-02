// Le logement de l'utilisateur : pièces, murs, ouvertures, arrivées d'eau, conduites…
// Partagé par l'éditeur (logement.html), les guides (chez-toi.js) et la vue 3D (3d/logement.html).
// Tout reste sur le téléphone : l'application garde le texte (pont AplombLogement), sinon le navigateur (localStorage).
// Unités : centimètres. Plan : x vers la droite, y vers le bas. Le mur i va du coin i au coin i + 1.
"use strict";
(function () {
  var CLE = "aplomb-logement";
  // Le carnet photo d'une pièce (aplomb-photos-<id>) : dans la page, et en fichier à côté des photos pour suivre le compte.
  // Le fichier fait foi : il peut venir d'un autre appareil.
  var CARNET = "aplomb-photos-", carnetsRepris = false;
  function cleCarnet(id) { return CARNET + id + ESPACE; }
  function fichiers() {
    try { for (var w = window, k = 0; k < 4; k++) { if (w.AplombPhotos) return w.AplombPhotos; if (!w.parent || w.parent === w) break; w = w.parent; } } catch (e) { }
    return null;
  }
  function lireCarnet(id) {
    var P = fichiers(), t = "";
    // Une fois les anciens carnets repris, seul le fichier compte : un carnet supprimé par la synchronisation ne revient pas de la page.
    try { if (P && P.texte) { t = P.texte("carnet-" + id); if (carnetsRepris) return t || null; } } catch (e) { }
    return t || localStorage.getItem(cleCarnet(id));
  }
  // Le fichier d'abord : la mémoire de la page est petite, et pleine elle faisait perdre la mesure. Si rien n'a pu être
  // écrit, une erreur le dit, et le carnet d'avant est toujours là.
  function garderCarnet(id, texte) {
    var P = fichiers(), garde = false;
    if (P && P.garderTexte) { garde = P.garderTexte("carnet-" + id, texte) !== false; if (!garde) throw new Error("place"); }
    try { localStorage.setItem(cleCarnet(id), texte); }
    catch (e) { if (!garde) throw e; try { localStorage.removeItem(cleCarnet(id)); } catch (x) { } }
  }
  // Les carnets d'avant la 0.97 n'avaient pas de fichier : on le leur donne, une seule fois par projet. Seulement le premier
  // compte du téléphone (les autres ont toujours eu les fichiers), et seulement les pièces de son plan : la mémoire de la
  // page est commune à tous les comptes, un carnet d'un autre ne doit pas passer dans son dossier.
  function reprendreCarnets() {
    var Pf = fichiers(), fait = "aplomb-carnets-repris"; if (!Pf || !Pf.texte || !Pf.garderTexte) return;
    if (ESPACE) { carnetsRepris = true; return; }
    try {
      if (!localStorage.getItem(cleProjet(fait))) {
        var plan = lireTexte(), tout = true;
        Object.keys(localStorage).forEach(function (c) {
          var id = c.slice(CARNET.length); if (c.indexOf(CARNET) !== 0 || plan.indexOf('"' + id + '"') < 0 || Pf.texte("carnet-" + id)) return;
          if (Pf.garderTexte("carnet-" + id, localStorage.getItem(c)) === false) tout = false;
        });
        if (!tout) return;   // plus de place : on réessaiera, et d'ici là la copie de la page se lit encore
        localStorage.setItem(cleProjet(fait), "1");
      }
      carnetsRepris = true;
    } catch (e) { }
  }

  var TYPES_PIECE = [
    ["sejour", "Séjour"], ["chambre", "Chambre"], ["cuisine", "Cuisine"], ["sdb", "Salle de bain"], ["wc", "WC"],
    ["entree", "Entrée, couloir"], ["bureau", "Bureau"], ["buanderie", "Buanderie, cellier"], ["garage", "Garage"],
    ["exterieur", "Extérieur (terrasse, jardin)"]
  ];
  var MURS = [["plein", "Mur plein (béton, brique, pierre)"], ["placo", "Cloison en placo"], ["carreau", "Carreaux de plâtre"], ["bois", "Bois"], ["inconnu", "Je ne sais pas"]];

  // Équipements : nom, couleur, sigle, hauteur par défaut (cm), taille (cm) pour ceux qu'on dessine en rectangle.
  var EQUIPEMENTS = {
    "eau-froide": { nom: "Arrivée d'eau froide", famille: "eau", c: "#2F6FD6", s: "EF", z: 50 },
    "eau-chaude": { nom: "Arrivée d'eau chaude", famille: "eau", c: "#D64545", s: "EC", z: 50 },
    "evacuation": { nom: "Évacuation", famille: "eau", c: "#6B6E7E", s: "Év", z: 40 },
    "vanne": { nom: "Robinet d'arrêt", famille: "eau", c: "#1E4A8C", s: "V", z: 40 },
    "compteur-eau": { nom: "Compteur d'eau et vanne générale", famille: "eau", c: "#123366", s: "C", z: 40 },
    "chauffe-eau": { nom: "Chauffe-eau", famille: "eau", c: "#8A93A6", s: "CE", z: 0, w: 60, d: 60 },
    "evier": { nom: "Évier", famille: "sanitaire", c: "#9AA3B5", s: "", z: 0, w: 120, d: 60 },
    "lavabo": { nom: "Lavabo", famille: "sanitaire", c: "#9AA3B5", s: "", z: 0, w: 60, d: 45 },
    "douche": { nom: "Douche", famille: "sanitaire", c: "#9AA3B5", s: "", z: 0, w: 90, d: 90 },
    "baignoire": { nom: "Baignoire", famille: "sanitaire", c: "#9AA3B5", s: "", z: 0, w: 170, d: 70 },
    "wc": { nom: "WC", famille: "sanitaire", c: "#9AA3B5", s: "", z: 0, w: 38, d: 65 },
    "lave-linge": { nom: "Lave-linge", famille: "sanitaire", c: "#9AA3B5", s: "LL", z: 0, w: 60, d: 60 },
    "plan-travail": { nom: "Plan de travail", famille: "sanitaire", c: "#C9A26B", s: "", z: 0, w: 200, d: 60 },
    "tableau": { nom: "Tableau électrique", famille: "elec", c: "#E0A400", s: "T", z: 140 },
    "prise": { nom: "Prise", famille: "elec", c: "#C98A00", s: "P", z: 30 },
    "interrupteur": { nom: "Interrupteur", famille: "elec", c: "#C98A00", s: "I", z: 110 },
    "point-lumineux": { nom: "Point lumineux (plafond)", famille: "elec", c: "#C98A00", s: "L", z: 250 },
    "radiateur": { nom: "Radiateur", famille: "chauffage", c: "#B0563A", s: "R", z: 15, w: 80, d: 10 },
    "chaudiere": { nom: "Chaudière", famille: "chauffage", c: "#7A3B28", s: "Ch", z: 120, w: 45, d: 35 },
    "bouche-vmc": { nom: "Bouche de VMC", famille: "chauffage", c: "#5A8A6A", s: "VMC", z: 230 }
  };
  var CONDUITES = {
    "eau-froide": { nom: "Eau froide", c: "#2F6FD6" },
    "eau-chaude": { nom: "Eau chaude", c: "#D64545" },
    "evacuation": { nom: "Évacuation", c: "#6B6E7E" },
    "chauffage": { nom: "Chauffage", c: "#B0563A" },
    "electricite": { nom: "Câble électrique", c: "#E0A400" },
    "gaz": { nom: "Gaz", c: "#2E9C5A" }
  };
  var OUVERTURES = {
    "porte": { nom: "Porte", larg: 83, haut: 204, allege: 0 },
    "fenetre": { nom: "Fenêtre", larg: 100, haut: 125, allege: 95 },
    "porte-fenetre": { nom: "Porte-fenêtre", larg: 140, haut: 215, allege: 0 },
    "passage": { nom: "Passage sans porte", larg: 90, haut: 204, allege: 0 }
  };

  // Les sols : revêtement choisi (ou déduit de l'usage de la pièce), et sa couleur par défaut.
  var COULEURS_SOL = { parquet: "#C49A6C", carrelage: "#DBD6CC", beton: "#A19E96", moquette: "#9E978A", lino: "#C9BCA6", herbe: "#6B8C47", dalles: "#B9B3A8" };
  function solDe(p) {
    if (p.sol && COULEURS_SOL[p.sol]) return p.sol;
    return p.type === "exterieur" ? "herbe" : p.type === "garage" ? "beton" : /cuisine|sdb|wc|buanderie|entree/.test(p.type) ? "carrelage" : "parquet";
  }
  // Les revêtements de la vue 3D. La valeur de calcul (p.sol, p.matiereMurs) sert aux quantités et aux tutoriels ; le motif
  // (p.motifSol, p.motifMurs, p.motifPlafond) n'en change que l'apparence. Le premier motif d'une valeur est celui par défaut.
  // [clé, nom, valeur de calcul, matière du moteur 3D, couleur d'origine, se pose dans un sens]
  var MOTIFS = {
    sol: [
      ["lames", "Larges lames", "parquet", "lames", "#B49068", 1], ["chevron", "Point de Hongrie", "parquet", "chevron", "#B8906A", 1], ["baton", "Bâtons rompus", "parquet", "baton", "#B08A60", 1], ["ancien", "Plancher ancien", "parquet", "plancher", "#8A6242", 1],
      ["gres", "Grès aspect pierre", "carrelage", "gres60", "#CFC8BC"], ["sable", "Grès sable", "carrelage", "gressatine", "#C4B09A"], ["marbre", "Marbre", "carrelage", "marbre", "#E2DED7"], ["damier", "Damier noir et blanc", "carrelage", "damier", "#8F8C87"], ["ciment", "Carreaux de ciment", "carrelage", "ciment", "#BFC2BB"], ["tomette", "Tomettes", "carrelage", "tomette", "#AD6E50"], ["terrazzo", "Granito", "carrelage", "terrazzo", "#D3CCC1"],
      ["cire", "Béton ciré", "beton", "cire", "#A6A299"],
      ["boucle", "Moquette bouclée", "moquette", "boucle", "#A89F90"], ["jonc", "Jonc de mer", "moquette", "jonc", "#AB9670"],
      ["vinyle", "Vinyle aspect chêne", "lino", "lames", "#C2A684", 1], ["vinyle-uni", "Vinyle uni", "lino", "mat", "#C9BCA6"],
      ["gazon", "Gazon", "herbe", "herbe", "#68814A"], ["dalles", "Dalles", "dalles", "dalles", "#B9B3A8"]
    ],
    murs: [
      ["lisse", "Peinture", "peinture", "murpeint", "#EDE8DE"], ["soubassement", "Deux tons, soubassement", "peinture", "murpeint", "#E6E1D5"], ["moulures", "Moulures", "peinture", "murpeint", "#E3DED3"], ["chaux", "Badigeon à la chaux", "peinture", "chaux", "#DCD3C4"],
      ["enduit", "Enduit taloché", "enduit", "enduit", "#E4DCCD"],
      ["lin", "Papier toile de lin", "papier", "lin", "#CFC6B6"], ["rayures", "Papier à rayures", "papier", "rayures", "#CFC7B7"], ["eventails", "Papier éventails", "papier", "eventails", "#8E9C97"], ["feuillage", "Papier feuillage", "papier", "feuillage", "#C3C8B6"],
      ["pierre", "Pierre", "pierre", "pierre", "#B8AA94"],
      ["brique", "Brique rouge", "brique", "briques", "#9A5A48"], ["brique-blanche", "Brique peinte en blanc", "brique", "briqueblanche", "#DFDAD0"],
      ["tasseaux", "Tasseaux de chêne", "bois", "tasseaux", "#8F6B47"], ["lambris", "Lambris peint", "bois", "planches", "#DEDAD0"],
      ["metro", "Carreaux métro", "faience", "metro", "#EDEAE3"], ["zellige", "Zelliges", "faience", "zellige", "#D9DCD2"], ["grands", "Grands carreaux", "faience", "faience", "#EDEBE6"]
    ],
    plafond: [
      ["lisse", "Lisse", "", "murpeint", "#F2F0EB"], ["gouttelette", "Gouttelette", "", "gouttelette", "#F0EEE8"], ["poutres", "Poutres apparentes", "", "murpeint", "#F2F0EB"], ["lambris", "Lambris", "", "planches", "#EFECE4"], ["dalles", "Dalles de faux plafond", "", "dalles60", "#F0EEE9"]
    ]
  };
  // Les ambiances de la vue 3D : un style de meubles et de décoration, et les revêtements qui vont avec. « sec » : séjour,
  // chambre, bureau, entrée ; « eau » : cuisine, salle de bain, WC, buanderie. [motif, couleur ou null (celle du motif)]
  var AMBIANCES = [
    { cle: "clair", nom: "Clair et bois", style: "scandinave", sec: { sol: ["lames", null], murs: ["lisse", "#EFEADF"] }, eau: { sol: ["gres", null], murs: ["lisse", "#EFEADF"] }, plafond: ["lisse", null] },
    { cle: "hausse", nom: "Parisien", style: "contemporain", sec: { sol: ["chevron", "#B08A62"], murs: ["moulures", "#E9E5DB"] }, eau: { sol: ["damier", null], murs: ["moulures", "#E9E5DB"] }, plafond: ["lisse", null] },
    { cle: "atelier", nom: "Atelier", style: "industriel", sec: { sol: ["ancien", "#7D5A3E"], murs: ["brique", null] }, eau: { sol: ["cire", "#8F8C86"], murs: ["brique-blanche", null] }, plafond: ["poutres", null] },
    { cle: "campagne", nom: "Campagne", style: "campagne", sec: { sol: ["tomette", null], murs: ["chaux", "#E8DECB"] }, eau: { sol: ["tomette", null], murs: ["chaux", "#E8DECB"] }, plafond: ["poutres", null] },
    { cle: "nature", nom: "Nature", style: "nature", sec: { sol: ["baton", null], murs: ["soubassement", "#E9E6DA"] }, eau: { sol: ["ciment", null], murs: ["soubassement", "#E9E6DA"] }, plafond: ["lisse", null] },
    { cle: "jardin", nom: "Jardin d'hiver", style: "nature", sec: { sol: ["lames", "#A98258"], murs: ["feuillage", "#BFC7B2"] }, eau: { sol: ["marbre", null], murs: ["zellige", null] }, plafond: ["lisse", null] },
    { cle: "epure", nom: "Épuré", style: "minimaliste", sec: { sol: ["cire", "#B9B4AA"], murs: ["lisse", "#F1EFE9"] }, eau: { sol: ["terrazzo", null], murs: ["grands", null] }, plafond: ["lisse", null] },
    { cle: "chalet", nom: "Chalet", style: "rustique", sec: { sol: ["ancien", "#96704B"], murs: ["tasseaux", "#A37A50"] }, eau: { sol: ["sable", null], murs: ["pierre", null] }, plafond: ["lambris", "#C9A57A"] }
  ];
  // Le réglage complet d'une ambiance pour une pièce (le même format que les réglages de la vue 3D, voir REGLAGES).
  function ambiancePour(p, cle) {
    var A = AMBIANCES.filter(function (a) { return a.cle === cle; })[0]; if (!A || p.type === "exterieur" || p.type === "garage") return null;
    var z = /cuisine|sdb|wc|buanderie/.test(p.type) ? A.eau : A.sec;
    function m(ou, k) { return MOTIFS[ou].filter(function (x) { return x[0] === k; })[0]; }
    var s = m("sol", z.sol[0]), w = m("murs", z.murs[0]);
    return { style: A.style, sol: s[2], motifSol: s[0], couleurSol: z.sol[1], matiereMurs: w[2], motifMurs: w[0], couleurMurs: z.murs[1] || w[4], motifPlafond: A.plafond[0], couleurPlafond: A.plafond[1] };
  }
  // Le motif d'une pièce : { cle, nom, famille, couleur, sens } pour « sol », « murs » ou « plafond ».
  function motifDe(p, ou) {
    var v = ou === "sol" ? solDe(p) : ou === "murs" ? p.matiereMurs || "peinture" : "", k = ou === "sol" ? p.motifSol : ou === "murs" ? p.motifMurs : p.motifPlafond;
    var L = MOTIFS[ou].filter(function (m) { return m[2] === v; }), m = L.filter(function (x) { return x[0] === k; })[0] || L[0] || MOTIFS[ou][0];
    var c = ou === "sol" ? p.couleurSol : ou === "murs" ? p.couleurMurs : p.couleurPlafond;
    // un papier, une brique… gardés d'avant les motifs avec la couleur de peinture par défaut : leur vraie couleur
    return { cle: m[0], nom: m[1], valeur: m[2], famille: m[3], origine: m[4], couleur: c || m[4], sens: !!m[5] };
  }
  // L'escalier, la trémie, les poteaux et les gaines que le plan du logement pose dans cette pièce (cm, repère de la pièce) :
  // on ne meuble pas par-dessus. Devant la première marche, 60 cm restent libres.
  function grosOeuvre(l, p) {
    if (!l.bati || !p.n) return [];
    return l.bati.elements.filter(function (e) { return e.n === p.n && dedans(p, e.x - p.x, e.y - p.y); }).map(function (e) {
      var T = (window.Maison && window.Maison.TYPES_ELEMENT[e.type]) || { w: 40, d: 40, nom: "Élément" }, a = (e.a || 0) * Math.PI / 180, plus = e.type === "escalier" ? 60 : 0, w = e.w || T.w, d = (e.d || T.d) + plus;
      return { type: e.type, nom: T.nom || "Élément", x: e.x - p.x + Math.sin(a) * plus / 2, y: e.y - p.y - Math.cos(a) * plus / 2, w: w, d: d, a: e.a || 0 };
    });
  }
  // Les motifs à proposer, [clé, nom] : dehors, seulement ce qui s'y pose ; dedans, pas de gazon.
  function listeMotifs(ou, dehors) {
    return MOTIFS[ou].filter(function (m) { var d = /^(herbe|dalles)$/.test(m[2]); return ou !== "sol" || (dehors ? d || m[2] === "beton" : !d); }).map(function (m) { return [m[0], m[1]]; });
  }
  // Le réglage d'un motif choisi (au format de reglerPiece). Un sol arrive avec sa couleur ; d'une peinture à l'autre, celle des murs reste.
  function reglageMotif(p, ou, cle) {
    var m = MOTIFS[ou].filter(function (x) { return x[0] === cle; })[0]; if (!m) return null;
    if (ou === "sol") return { sol: m[2], motifSol: cle, couleurSol: null };
    if (ou === "plafond") return { motifPlafond: cle, couleurPlafond: null };
    var r = { matiereMurs: m[2], motifMurs: cle }; if (m[2] !== "peinture" || (p.matiereMurs || "peinture") !== "peinture") r.couleurMurs = null;
    return r;
  }
  // Hauteur du sol d'une pièce (m) : étage × 2,80 m, combles au-dessus du dernier étage, plus sa différence de niveau.
  function niveauZ(l, p) {
    if (p.z0 != null) return p.z0 / 100 + (p.decalage || 0) / 100;   // logement assemblé (maison.js) : altitude du niveau
    var e = p.etage || 0;
    if (e === 9) { e = 0; l.pieces.forEach(function (q) { if (q.etage !== 9) e = Math.max(e, (q.etage || 0) + 1); }); }
    return e * 2.8 + (p.decalage || 0) / 100;
  }

  // ------------------------------------------------------------ lecture, écriture
  // Le projet de cette page (appli). Ce qu'elle garde de côté (scan en attente, versions, brouillon) est rangé sous son
  // nom ; le premier projet garde les noms d'avant.
  var PROJET = "";
  try { if (window.AplombLogement && window.AplombLogement.projet) PROJET = String(window.AplombLogement.projet()); } catch (e) { }
  // Un autre compte sur le même téléphone a ses propres mémoires de page (Tiroirs.kt).
  var ESPACE = "";
  try { if (window.AplombLogement && window.AplombLogement.espace) ESPACE = String(window.AplombLogement.espace() || ""); } catch (e) { }
  function cleProjet(c) { return (PROJET && PROJET !== "p1" ? c + "-" + PROJET : c) + ESPACE; }
  // La sauvegarde de l'appli (Sauvegarde.kt) emporte et remplace les mémoires de page du compte ouvert, jamais celles des autres
  // comptes du téléphone. Elles y sont sans la marque du compte : elles se remettent aussi sous un autre.
  function memoiresDe(o, espace) {
    var r = {};
    Object.keys(o).forEach(function (c) {
      if (espace ? c.slice(-espace.length) === espace : !/-[0-9a-f]{8}$/.test(c)) r[espace ? c.slice(0, -espace.length) : c] = o[c];
    });
    return r;
  }
  function emporterMemoires(espace) { return JSON.stringify(memoiresDe(localStorage, espace)); }
  function remettreMemoires(texte, espace) {
    var o = JSON.parse(texte), neuves = memoiresDe(o, espace);
    if (!Object.keys(neuves).length) neuves = memoiresDe(o, "");
    Object.keys(memoiresDe(localStorage, espace)).forEach(function (c) { localStorage.removeItem(c + espace); });
    Object.keys(neuves).forEach(function (c) { localStorage.setItem(c + espace, neuves[c]); });
    return "ok";
  }
  function lireTexte() {
    try { if (window.AplombLogement) return window.AplombLogement.lire(); } catch (e) { /* page hors de l'appli */ }
    try { return localStorage.getItem(CLE) || ""; } catch (e) { return ""; }
  }
  reprendreCarnets();
  // Vrai quand c'est écrit. L'appli attend que ce soit sur le téléphone avant de répondre.
  function ecrireTexte(s) {
    if (window.AplombLogement && window.AplombLogement.ecrireSur) { try { return window.AplombLogement.ecrireSur(PROJET, s) !== false; } catch (e) { return false; } }
    try { if (window.AplombLogement) { if (PROJET) window.AplombLogement.ecrireDans(PROJET, s); else window.AplombLogement.ecrire(s); return true; } } catch (e) { /* hors de l'appli */ }
    try { localStorage.setItem(CLE, s); return true; } catch (e) { return false; /* stockage plein ou interdit */ }
  }
  // Sur le site, les versions mises de côté sont dans la mémoire du navigateur (web/src/compte.js les montre et les reprend).
  function mettreDeCote(cle, nom, texte, pont) {
    try {
      if (pont && pont.mettreDeCote) return pont.mettreDeCote(texte) !== false;
      var C = "aplomb-mis-de-cote", v = JSON.parse(localStorage.getItem(C) || "[]");
      if (v.some(function (x) { return x.cle === cle && x.texte === texte; })) return true;
      v.unshift({ id: Date.now().toString(36), cle: cle, nom: nom, raison: "Aplomb n'a pas pu la lire", illisible: true, quand: Date.now(), texte: texte });
      localStorage.setItem(C, JSON.stringify(v)); return true;
    } catch (e) { return false; }
  }
  // Un bandeau en bas de la page, pour ce qui ne doit pas passer inaperçu. Vide : il s'en va.
  function bandeau(texte) {
    if (!document.body) return;
    var b = document.getElementById("bandeauAplomb");
    if (!texte) { if (b && b.remove) b.remove(); return; }
    if (!b) {
      b = document.createElement("div"); b.id = "bandeauAplomb"; b.setAttribute("role", "alert");
      b.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:99;padding:12px 14px;border-radius:12px;background:var(--surface,#fff);color:var(--texte,#222420);border:2px solid #A33A22;font-size:15px;line-height:1.4;display:flex;gap:12px;align-items:center";
      b.appendChild(document.createElement("span")).style.flex = "1";
      var f = b.appendChild(document.createElement("button")); f.type = "button"; f.textContent = "Fermer"; f.style.minHeight = "44px"; f.addEventListener("click", function () { b.remove(); });
      document.body.appendChild(b);
    }
    b.firstChild.textContent = texte;
  }
  // Un plan que la page ne sait pas lire : l'original est mis de côté, et tant qu'il ne l'est pas, rien n'est écrit par-dessus.
  var ILLISIBLE = "";
  // Un plan peut venir d'une sauvegarde ou d'un autre appareil. Ses noms sont échappés à l'affichage ; ses identifiants et
  // ses cotes vont tels quels dans la page : sans < > ni guillemet, rien ne peut en sortir pour y glisser du code.
  var LIBRES = { nom: 1, niveauNom: 1, quoi: 1, note: 1, notes: 1, texte: 1, remarque: 1, detail: 1 };
  function sansCode(cle, v) { return typeof v === "string" && !LIBRES[cle] && /[<>"]/.test(v) ? v.replace(/[<>"]/g, "") : v; }
  function charger() {
    var t = lireTexte(), l = null;
    if (t) { try { l = JSON.parse(t, sansCode); } catch (e) { l = null; } }
    ILLISIBLE = "";
    if (!l || !Array.isArray(l.pieces)) {
      if (t && t.trim() && t.trim() !== "null") {
        if (!mettreDeCote("plan", "Plan de ton logement", t, window.AplombLogement)) ILLISIBLE = t;
        bandeau("Ton plan n'a pas pu être lu. L'original est gardé : tu peux essayer de le reprendre dans " + (window.AplombLogement ? "« Confidentialité et données »." : "« Mon compte »."));
      }
      l = { v: 1, pieces: [], choix: {} };
    }
    if (!l.choix) l.choix = {};
    l.pieces.forEach(completer);
    // logement assemblé (murs partagés, niveaux) : ce qu'une autre page a changé remonte sur les murs
    if (l.bati && window.Maison) window.Maison.synchroniser(l);
    return l;
  }
  function enregistrer(l) {
    if (l.bati && window.Maison) { try { window.Maison.remonter(l); } catch (e) { /* le plan reste tel quel */ } }
    var ok = (!ILLISIBLE || mettreDeCote("plan", "Plan de ton logement", ILLISIBLE, window.AplombLogement)) && ecrireTexte(JSON.stringify(l));
    if (ok) { ILLISIBLE = ""; if (rate) bandeau(""); }
    else bandeau("Pas enregistré : il n'y a plus assez de place. Libère de la place, puis refais une modification avant de quitter cette page.");
    rate = !ok;
    return ok;
  }
  var rate = false;   // le dernier enregistrement a échoué : le prochain qui réussit retire le bandeau
  function completer(p) {
    p.ouvertures = p.ouvertures || [];
    p.equipements = p.equipements || [];
    p.conduites = p.conduites || [];
    p.murs = p.murs || {};
    p.x = p.x || 0; p.y = p.y || 0; p.etage = p.etage || 0;
    if (!p.hauteur) p.hauteur = p.type === "exterieur" ? 0 : 250;
    // p.solives absent : plafond jamais décrit. On ne suppose rien, les guides demandent (« Je ne sais pas » dans les cotes).
    if (!p.entraxeSolives) p.entraxeSolives = 60;
    return p;
  }

  // Ce qu'on sait du plafond : "inconnu", "depart" (la valeur qu'Aplomb mettait d'office, jamais confirmée),
  // "solives" ou "beton". direPlafond note un choix fait par l'utilisateur.
  function plafond(p) {
    if (p.solives == null) return "inconnu";
    if (p.solives < 0) return "beton";
    return p.solives === 90 && p.entraxeSolives === 60 && !p.solivesDites ? "depart" : "solives";
  }
  function direPlafond(p, v) { if (v === "" || v == null) delete p.solives; else p.solives = +v; p.solivesDites = p.solives != null; }
  var PLAFONDS = [["", "Je ne sais pas encore"], [90, "Solives perpendiculaires au mur A"], [0, "Solives parallèles au mur A"], [-1, "Plafond béton, pas de solives"]];

  var compteur = 0;
  function id(prefixe) { compteur++; return prefixe + Date.now().toString(36) + compteur; }

  function nomDuType(t) { for (var i = 0; i < TYPES_PIECE.length; i++) if (TYPES_PIECE[i][0] === t) return TYPES_PIECE[i][1]; return "Pièce"; }

  function nouvellePiece(l, type, forme) {
    type = type || "sejour";
    var p = completer({ id: id("p"), nom: nomDuType(type).split(" (")[0].split(",")[0], type: type });
    var W = type === "wc" ? 90 : type === "sdb" ? 250 : type === "entree" ? 120 : type === "exterieur" ? 500 : 400;
    var H = type === "wc" ? 150 : type === "sdb" ? 200 : type === "entree" ? 400 : type === "exterieur" ? 300 : 300;
    p.coins = forme === "L"
      ? [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: Math.round(H * 0.5) }, { x: Math.round(W * 0.55), y: Math.round(H * 0.5) }, { x: Math.round(W * 0.55), y: H }, { x: 0, y: H }]
      : [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }];
    if (type !== "exterieur") p.ouvertures.push({ id: id("o"), mur: p.coins.length - 1, type: "porte", pos: 20, larg: 83, haut: 204, allege: 0 });
    // Placée à droite des autres pièces du même étage.
    var droite = 0;
    l.pieces.forEach(function (q) { if (q.etage === p.etage) { var b = bornes(q); droite = Math.max(droite, q.x + b.x1 + 10); } });
    p.x = droite;
    l.pieces.push(p);
    return p;
  }

  // ------------------------------------------------------------ géométrie
  function aire(coins) {
    var s = 0;
    for (var i = 0; i < coins.length; i++) { var a = coins[i], b = coins[(i + 1) % coins.length]; s += a.x * b.y - b.x * a.y; }
    return s / 2;
  }
  function sens(p) { return aire(p.coins) >= 0 ? 1 : -1; }   // 1 : sens des aiguilles d'une montre à l'écran
  function lettre(i) { return String.fromCharCode(65 + (i % 26)) + (i >= 26 ? Math.floor(i / 26) : ""); }
  function murs(p) {
    var n = p.coins.length, s = sens(p), r = [];
    for (var i = 0; i < n; i++) {
      var a = p.coins[i], b = p.coins[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      r.push({ i: i, lettre: lettre(i), a: a, b: b, long: L, ux: dx / L, uy: dy / L,
               nx: -dy / L * s, ny: dx / L * s,   // normale vers l'intérieur
               ouvert: !!(p.ouverts && p.ouverts[i]) && p.type !== "exterieur",   // côté ouvert sur une autre pièce : il n'y a pas de mur (au jardin, c'est un bord comme un autre)
               nature: p.murs[i] || "inconnu" });
    }
    return r;
  }
  // m² ; un logement assemblé peut avoir des trous (un bloc posé dans une pièce : gaine, placard isolé)
  function surfaceSol(p) { var s = Math.abs(aire(p.coins)); (p.trous || []).forEach(function (t) { s -= Math.abs(aire(t)); }); return Math.max(0, s) / 10000; }
  function perimetre(p) { return murs(p).reduce(function (s, m) { return s + m.long; }, 0) / 100; }   // m
  function perimetreMurs(p) { return murs(p).reduce(function (s, m) { return s + (m.ouvert ? 0 : m.long); }, 0) / 100; }   // m, sans les côtés ouverts
  function ouverturesDuMur(p, i) { return p.ouvertures.filter(function (o) { return o.mur === i; }); }
  function surfaceMur(p, i, sansOuvertures) {   // m²
    var m = murs(p)[i], s = m.long * p.hauteur;
    if (m.ouvert) return 0;
    if (!sansOuvertures) ouverturesDuMur(p, i).forEach(function (o) {   // jamais plus que le mur : ni plus large, ni au-dessus du plafond
      s -= Math.min(o.larg, m.long) * Math.max(0, Math.min(o.haut, p.hauteur - (o.allege || 0)));
    });
    return Math.max(0, s) / 10000;
  }
  function surfaceMurs(p, liste) {
    liste = liste || murs(p).map(function (m) { return m.i; });
    return liste.reduce(function (s, i) { return s + surfaceMur(p, i); }, 0);
  }
  function bornes(p) {
    var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    p.coins.forEach(function (c) { b.x0 = Math.min(b.x0, c.x); b.y0 = Math.min(b.y0, c.y); b.x1 = Math.max(b.x1, c.x); b.y1 = Math.max(b.y1, c.y); });
    return b;
  }
  // Angles vus de l'intérieur : rentrants (les quatre coins d'un rectangle) ou sortants (le coin qui avance d'une pièce en L).
  function angles(p) {
    var n = p.coins.length, s = sens(p), r = { rentrants: 0, sortants: 0 };
    for (var i = 0; i < n; i++) {
      var a = p.coins[(i + n - 1) % n], b = p.coins[i], c = p.coins[(i + 1) % n];
      var x = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      if (Math.abs(x) < 1e-6) continue;
      if (x * s > 0) r.rentrants++; else r.sortants++;
    }
    return r;
  }
  // Coupes parallèles à une direction (angle en degrés), espacées de « pas » cm, décalées de « depart » :
  // longueur de chaque ligne à l'intérieur de la pièce. Sert aux fourrures, aux rangées de lames…
  function lignes(p, angle, pas, depart) {
    var t = angle * Math.PI / 180, ux = Math.cos(t), uy = Math.sin(t), vx = -uy, vy = ux;
    var pts = p.coins.map(function (c) { return { u: c.x * ux + c.y * uy, v: c.x * vx + c.y * vy }; });
    var v0 = Math.min.apply(null, pts.map(function (q) { return q.v; })), v1 = Math.max.apply(null, pts.map(function (q) { return q.v; }));
    var r = [];
    for (var v = v0 + (depart == null ? pas : depart); v < v1 - 0.01; v += pas) {
      var xs = [];
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a.v <= v && b.v > v) || (b.v <= v && a.v > v)) xs.push(a.u + (v - a.v) / (b.v - a.v) * (b.u - a.u));
      }
      xs.sort(function (m, n) { return m - n; });
      var L = 0, seg = [];
      for (var k = 0; k + 1 < xs.length; k += 2) { L += xs[k + 1] - xs[k]; seg.push([xs[k], xs[k + 1]]); }
      r.push({ v: v, long: L, seg: seg, ux: ux, uy: uy, vx: vx, vy: vy });
    }
    return { lignes: r, largeur: v1 - v0, v0: v0 };
  }
  function angleMur(p, i) { var m = murs(p)[i]; return Math.atan2(m.uy, m.ux) * 180 / Math.PI; }
  function plusLongMur(p) { return murs(p).reduce(function (a, m) { return m.ouvert === a.ouvert ? (m.long > a.long ? m : a) : a.ouvert ? m : a; }).i; }   // un vrai mur d'abord
  // Où est un point par rapport aux murs : le mur le plus proche, la distance depuis son coin de départ.
  function surQuelMur(p, x, y) {
    var meilleur = null;
    murs(p).forEach(function (m) {
      var t = Math.max(0, Math.min(m.long, (x - m.a.x) * m.ux + (y - m.a.y) * m.uy));
      var px = m.a.x + m.ux * t, py = m.a.y + m.uy * t, d = Math.hypot(x - px, y - py);
      if (!meilleur || d < meilleur.d) meilleur = { mur: m, t: t, d: d, px: px, py: py };
    });
    return meilleur;
  }
  function dansPoly(c, x, y) {
    var ok = false;
    for (var i = 0, j = c.length - 1; i < c.length; j = i++) {
      if ((c[i].y > y) !== (c[j].y > y) && x < (c[j].x - c[i].x) * (y - c[i].y) / (c[j].y - c[i].y) + c[i].x) ok = !ok;
    }
    return ok;
  }
  function dedans(p, x, y) {
    if (!dansPoly(p.coins, x, y)) return false;
    return !(p.trous || []).some(function (t) { return dansPoly(t, x, y); });
  }
  // Changer la longueur d'un mur. La pièce doit rester fermée : un autre mur compense. On choisit d'abord un mur dont la
  // cote n'a pas été donnée (ni mesurée ni tapée), parallèle à celui qu'on change : il prend la différence et tout le
  // reste garde sa longueur. Si toutes les cotes utiles ont été données, le mur qui compense est signalé (réponse
  // { conflit: { mur, avant, apres } }) au lieu d'être changé en silence. Les murs entre les deux glissent sans changer.
  function changerLongueur(p, i, nouvelle) {
    var ms = murs(p), n = ms.length, m = ms[i], delta = nouvelle - m.long;
    if (Math.abs(delta) < 0.01) return {};
    var donnee = function (k) { var o = p.cotes && p.cotes.murs && p.cotes.murs[k]; return o === "saisie" || o === "mesuree"; };
    var meilleur = null;
    // Deux façons de fermer : les coins après le mur glissent jusqu'au mur j (vers l'avant), ou les coins avant lui (vers l'arrière).
    [1, -1].forEach(function (sensC) {
      for (var pas = 1; pas < n; pas++) {
        var j = ((i + sensC * pas) % n + n) % n, mj = ms[j], par = m.ux * mj.ux + m.uy * mj.uy;
        if (Math.abs(par) < 0.02) continue;   // perpendiculaire : ne peut pas compenser
        var apres = mj.long - delta * par;
        if (apres < 5) continue;
        var score = (donnee(j) ? 100 : 0) + (Math.abs(par) > 0.995 ? 0 : 10) + pas;
        if (!meilleur || score < meilleur.score) meilleur = { j: j, sens: sensC, pas: pas, score: score, par: par, apres: apres };
      }
    });
    if (!meilleur) return { refuse: true };
    // Les coins qui glissent : vers l'avant, i+1 … j ; vers l'arrière, j+1 … i. Ils bougent de delta dans le sens du mur
    // (vers l'avant) ou de -delta (vers l'arrière).
    var bouge = {}, d = meilleur.sens > 0 ? delta : -delta, k;
    if (meilleur.sens > 0) for (k = 1; k <= meilleur.pas; k++) bouge[(i + k) % n] = true;
    else for (k = 0; k < meilleur.pas; k++) bouge[((i - k) % n + n) % n] = true;
    var dx = m.ux * d, dy = m.uy * d;
    var avant = ms.map(function (x) { return { a: { x: x.a.x, y: x.a.y }, ux: x.ux, uy: x.uy }; });
    // Les murs entièrement emportés (leurs deux coins bougent) : ce qui est posé dessus suit.
    var emportes = {}; ms.forEach(function (x) { if (bouge[x.i] && bouge[(x.i + 1) % n]) emportes[x.i] = true; });
    var suivre = function (q) { var s = surQuelMur(p, q.x, q.y); if (s && emportes[s.mur.i]) { q.x += dx; q.y += dy; } };
    p.equipements.forEach(suivre);
    p.conduites.forEach(function (cd) { cd.pts.forEach(suivre); });
    Object.keys(bouge).forEach(function (c) { var q = p.coins[c]; q.x = Math.round((q.x + dx) * 10) / 10; q.y = Math.round((q.y + dy) * 10) / 10; });
    // Une porte ou une fenêtre garde sa place réelle sur un mur dont le coin de départ a bougé.
    p.ouvertures.forEach(function (o) {
      var a = avant[o.mur]; if (!a || !bouge[o.mur] || emportes[o.mur]) return;
      o.pos = Math.max(0, o.pos - (dx * a.ux + dy * a.uy));
    });
    recalerOuvertures(p);
    if (donnee(meilleur.j)) return { conflit: { mur: meilleur.j, lettre: lettre(meilleur.j), avant: ms[meilleur.j].long, apres: murs(p)[meilleur.j].long } };
    return { mur: meilleur.j };
  }
  // Un mur raccourci : ses portes et fenêtres reculent pour rester dedans. Leur largeur, elle, ne change jamais toute seule.
  function recalerOuvertures(p) {
    var ms = murs(p);
    p.ouvertures.forEach(function (o) { var m = ms[o.mur]; if (m && o.pos + o.larg > m.long) o.pos = Math.max(0, Math.round((m.long - o.larg) * 10) / 10); });
  }
  // Ce qui est noté par numéro de mur suit quand les numéros changent. ou(j) : les nouveaux numéros du mur j.
  function renumeroter(o, ou) {
    if (!o) return o;
    var r = Array.isArray(o) ? [] : {}; Object.keys(o).forEach(function (k) { ou(+k).forEach(function (j) { r[j] = o[k]; }); }); return r;
  }
  function renumeroterMurs(p, ou, cotes) {
    ["murs", "ouverts", "epMurs"].forEach(function (k) { if (p[k]) p[k] = renumeroter(p[k], ou); });
    if (p.cotes && p.cotes.murs) p.cotes.murs = renumeroter(p.cotes.murs, cotes);
  }
  // Couper un mur en deux : un coin de plus au milieu (pour faire un décroché, une alcôve, un pan coupé). Une porte ou une
  // fenêtre au milieu : le coin se met à son bord le plus proche, elle reste entière et à sa place.
  function couperMur(p, i) {
    var m = murs(p)[i], n = p.coins.length, milieu = m.long / 2, t = milieu, d = 1e9, os = ouverturesDuMur(p, i);
    [milieu].concat(os.map(function (o) { return o.pos; }), os.map(function (o) { return o.pos + o.larg; })).forEach(function (x) {
      if (x < 5 || x > m.long - 5 || os.some(function (o) { return x > o.pos + 0.5 && x < o.pos + o.larg - 0.5; })) return;
      if (Math.abs(x - milieu) < d) { d = Math.abs(x - milieu); t = x; }
    });
    p.coins.splice(i + 1, 0, { x: Math.round(m.a.x + m.ux * t), y: Math.round(m.a.y + m.uy * t) });
    p.ouvertures.forEach(function (o) {
      if (o.mur > i) o.mur++;
      else if (o.mur === i && o.pos + o.larg / 2 > t) { o.mur = i + 1; o.pos = Math.max(0, o.pos - t); }
    });
    // la cote donnée était celle du mur entier : aucun des deux morceaux ne la garde
    renumeroterMurs(p, function (j) { return j < i ? [j] : j > i ? [j + 1] : [i, i + 1]; }, function (j) { return j < i ? [j] : j > i ? [j + 1] : []; });
    recalerOuvertures(p);
    return n + 1;
  }
  function supprimerCoin(p, k) {
    if (p.coins.length <= 3) return false;
    var n = p.coins.length;
    p.coins.splice(k, 1);
    // Les murs k - 1 et k fusionnent : les ouvertures du mur k sont retirées, les suivantes décalées.
    p.ouvertures = p.ouvertures.filter(function (o) { return o.mur !== k % n; });
    p.ouvertures.forEach(function (o) { if (o.mur > k) o.mur--; if (o.mur >= p.coins.length) o.mur = 0; });
    var suite = function (j) { return j === k ? [] : [j > k ? j - 1 : j]; };
    renumeroterMurs(p, suite, function (j) { return j === (k + n - 1) % n ? [] : suite(j); });   // le mur d'avant a changé de longueur
    recalerOuvertures(p);
    return true;
  }
  function fmt(n, dec) {
    dec = dec == null ? 1 : dec;
    var s = (Math.round(n * Math.pow(10, dec)) / Math.pow(10, dec)).toFixed(dec);
    if (dec > 0) s = s.replace(/\.?0+$/, "");
    return s.replace(".", ",");
  }
  function m(cm) { return fmt(cm / 100, 2) + " m"; }
  function echapper(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // Le robinet d'arrêt le plus proche dans la pièce, sinon la vanne générale du logement.
  function vanneProche(l, p, x, y) {
    var meilleur = null;
    p.equipements.forEach(function (e) {
      if (e.type !== "vanne") return;
      var d = Math.hypot(e.x - x, e.y - y);
      if (!meilleur || d < meilleur.d) meilleur = { e: e, piece: p, d: d };
    });
    if (meilleur) return meilleur;
    l.pieces.forEach(function (q) { q.equipements.forEach(function (e) { if (e.type === "compteur-eau") meilleur = meilleur || { e: e, piece: q, general: true }; }); });
    return meilleur;
  }
  // Où est un équipement, en mots : « mur B, à 1,20 m du coin, à 50 cm du sol ».
  function situer(p, e) {
    var s = surQuelMur(p, e.x, e.y), t = [];
    if (s && s.d < 40) t.push("mur " + s.mur.lettre + ", à " + m(s.t) + " du coin " + s.mur.lettre);
    else if (s) t.push("à " + m(s.d) + " du mur " + s.mur.lettre);
    if (e.z != null && EQUIPEMENTS[e.type] && !EQUIPEMENTS[e.type].w) t.push(e.z >= p.hauteur - 5 ? "au plafond" : "à " + fmt(e.z, 0) + " cm du sol");
    return t.join(", ");
  }

  // ------------------------------------------------------------ le plan en SVG
  // options : largeur (px), murs [indices à surligner], familles [types d'équipements à montrer] (tous par défaut),
  //           calques [{type:"lignes", lignes, couleur, tirets}], cotes (vrai par défaut), choix (repères interactifs).
  // Un plan lu à voix haute (TalkBack) : la pièce, sa taille, ses murs, ses ouvertures, ses équipements (U20).
  function decrire(p, suite) {
    var n = {}, t = "Plan : " + p.nom + ", " + fmt(surfaceSol(p), 1) + " m², " + murs(p).length + " murs. ";
    p.ouvertures.forEach(function (o) { var x = (OUVERTURES[o.type] || {}).nom || "ouverture"; n[x.toLowerCase()] = (n[x.toLowerCase()] || 0) + 1; });
    p.equipements.forEach(function (e) { var x = (EQUIPEMENTS[e.type] || {}).nom || e.type; n[x.toLowerCase()] = (n[x.toLowerCase()] || 0) + 1; });
    var liste = Object.keys(n).map(function (x) { return n[x] > 1 ? x + " × " + n[x] : x; });
    return t + (liste.length ? "Dessus : " + liste.join(", ") + ". " : "") + (suite || "");
  }
  function plan(p, o) {
    o = o || {};
    var b = bornes(p), marge = 46, W = b.x1 - b.x0, H = b.y1 - b.y0;
    var larg = o.largeur || 340, k = (larg - 2 * marge) / Math.max(W, 1);
    if (H * k > (o.hautMax || 420) - 2 * marge) k = ((o.hautMax || 420) - 2 * marge) / Math.max(H, 1);
    var haut = H * k + 2 * marge, decalX = (larg - W * k) / 2;
    function X(x) { return decalX + (x - b.x0) * k; }
    function Y(y) { return marge + (y - b.y0) * k; }
    var s = [], ms = murs(p), surl = o.murs || [];
    var poly = p.coins.map(function (c) { return X(c.x).toFixed(1) + "," + Y(c.y).toFixed(1); }).join(" ");
    s.push('<polygon points="' + poly + '" fill="' + (p.type === "exterieur" ? "#EAF3DF" : "#FAF8F3") + '"/>');
    (o.calques || []).forEach(function (c) {
      if (c.type === "lignes") c.lignes.lignes.forEach(function (li) {
        li.seg.forEach(function (sg) {
          var x1 = li.ux * sg[0] + li.vx * li.v, y1 = li.uy * sg[0] + li.vy * li.v, x2 = li.ux * sg[1] + li.vx * li.v, y2 = li.uy * sg[1] + li.vy * li.v;
          s.push('<line x1="' + X(x1).toFixed(1) + '" y1="' + Y(y1).toFixed(1) + '" x2="' + X(x2).toFixed(1) + '" y2="' + Y(y2).toFixed(1) + '" stroke="' + c.couleur + '" stroke-width="' + (c.epaisseur || 2) + '"' + (c.tirets ? ' stroke-dasharray="' + c.tirets + '"' : "") + "/>");
        });
      });
      if (c.type === "svg") s.push(c.f(X, Y, k));
    });
    // Conduites, sous les murs (souvent encastrées).
    p.conduites.forEach(function (cd) {
      if (o.familles && o.familles.indexOf("conduite") < 0 && o.familles.indexOf("conduite-" + cd.type) < 0) return;
      var t = CONDUITES[cd.type] || CONDUITES["eau-froide"];
      var pts = cd.pts.map(function (q) { return X(q.x).toFixed(1) + "," + Y(q.y).toFixed(1); }).join(" ");
      s.push('<polyline points="' + pts + '" fill="none" stroke="' + t.c + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"' + (cd.encastree === false ? "" : ' stroke-dasharray="7 4"') + ' data-conduite="' + cd.id + '"/>');
    });
    // Murs.
    ms.forEach(function (mu) {
      var ep = 7, x1 = X(mu.a.x), y1 = Y(mu.a.y), x2 = X(mu.b.x), y2 = Y(mu.b.y);
      var ox = -mu.nx * ep / 2, oy = -mu.ny * ep / 2;   // l'épaisseur vers l'extérieur
      var coul = surl.indexOf(mu.i) >= 0 ? "#F2A900" : (p.type === "exterieur" ? "#6E8B4E" : "#16182B");
      if (p.ouverts && p.ouverts[mu.i]) {   // côté ouvert sur un autre espace (cuisine ouverte) : pas de mur
        s.push('<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + (surl.indexOf(mu.i) >= 0 ? "#F2A900" : "#8A8C84") + '" stroke-width="1.5" stroke-dasharray="6 5" data-mur="' + mu.i + '"/>');
        if (o.choix) s.push('<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="transparent" stroke-width="26" data-mur="' + mu.i + '"/>');
        return;
      }
      s.push('<line x1="' + (x1 + ox).toFixed(1) + '" y1="' + (y1 + oy).toFixed(1) + '" x2="' + (x2 + ox).toFixed(1) + '" y2="' + (y2 + oy).toFixed(1) + '" stroke="' + coul + '" stroke-width="' + ep + '" stroke-linecap="square" data-mur="' + mu.i + '"/>');
      if (o.choix) s.push('<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="transparent" stroke-width="26" data-mur="' + mu.i + '"/>');
      // Ouvertures.
      ouverturesDuMur(p, mu.i).forEach(function (op) {
        var t0 = Math.max(0, Math.min(mu.long, op.pos)), t1 = Math.max(0, Math.min(mu.long, op.pos + op.larg));
        var ax = X(mu.a.x + mu.ux * t0) + ox, ay = Y(mu.a.y + mu.uy * t0) + oy, bx = X(mu.a.x + mu.ux * t1) + ox, by = Y(mu.a.y + mu.uy * t1) + oy;
        s.push('<line x1="' + ax.toFixed(1) + '" y1="' + ay.toFixed(1) + '" x2="' + bx.toFixed(1) + '" y2="' + by.toFixed(1) + '" stroke="#fff" stroke-width="' + (ep + 1) + '" data-ouverture="' + op.id + '"/>');
        if (op.emprunt) {   // la porte d'à côté : ici, on ne voit que le percement (son battant est dans l'autre pièce)
          if (o.choix) s.push('<line x1="' + ax.toFixed(1) + '" y1="' + ay.toFixed(1) + '" x2="' + bx.toFixed(1) + '" y2="' + by.toFixed(1) + '" stroke="transparent" stroke-width="22" data-ouverture="' + op.id + '"/>');
          return;
        }
        if (op.charniere === "fin") { var tx0 = ax, ty0 = ay; ax = bx; ay = by; bx = tx0; by = ty0; }   // charnière à l'autre bout
        if (op.type === "fenetre" || op.type === "porte-fenetre") {
          s.push('<line x1="' + ax.toFixed(1) + '" y1="' + ay.toFixed(1) + '" x2="' + bx.toFixed(1) + '" y2="' + by.toFixed(1) + '" stroke="#5B8FD6" stroke-width="2.5" data-ouverture="' + op.id + '"/>');
          s.push('<line x1="' + (ax + ox * 0.8).toFixed(1) + '" y1="' + (ay + oy * 0.8).toFixed(1) + '" x2="' + (bx + ox * 0.8).toFixed(1) + '" y2="' + (by + oy * 0.8).toFixed(1) + '" stroke="#5B8FD6" stroke-width="1.5"/>');
        }
        if (op.type === "porte" || op.type === "porte-fenetre") {   // le battant ouvre vers l'intérieur
          var r = op.larg * k * (op.type === "porte-fenetre" ? 0.5 : 1);
          var hx = ax + mu.nx * r, hy = ay + mu.ny * r;
          s.push('<line x1="' + ax.toFixed(1) + '" y1="' + ay.toFixed(1) + '" x2="' + hx.toFixed(1) + '" y2="' + hy.toFixed(1) + '" stroke="#474A5C" stroke-width="1.5"/>');
          var su = op.charniere === "fin" ? -1 : 1, cx2 = ax + mu.ux * r * su, cy2 = ay + mu.uy * r * su;
          s.push('<path d="M' + hx.toFixed(1) + "," + hy.toFixed(1) + " A" + r.toFixed(1) + "," + r.toFixed(1) + " 0 0 " + ((sens(p) > 0) === (su > 0) ? 0 : 1) + " " + cx2.toFixed(1) + "," + cy2.toFixed(1) + '" fill="none" stroke="#474A5C" stroke-width="1" stroke-dasharray="3 3"/>');
        }
        if (o.choix) s.push('<line x1="' + ax.toFixed(1) + '" y1="' + ay.toFixed(1) + '" x2="' + bx.toFixed(1) + '" y2="' + by.toFixed(1) + '" stroke="transparent" stroke-width="22" data-ouverture="' + op.id + '"/>');
      });
      // Lettre et cote.
      var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dl = o.cotes === false ? 14 : 33;
      var lx = mx - mu.nx * dl, ly = my - mu.ny * dl;
      if (o.cotes !== false) {   // la cote suit le mur, lisible de gauche à droite
        var ang = Math.atan2(mu.uy, mu.ux) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang <= -90) ang += 180;
        var tx = mx - mu.nx * 17, ty = my - mu.ny * 17;
        s.push('<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" dy="4" font-size="11.5" text-anchor="middle" fill="#474A5C" transform="rotate(' + ang.toFixed(1) + " " + tx.toFixed(1) + " " + ty.toFixed(1) + ')">' + m(mu.long) + "</text>");
      }
      s.push('<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="9" fill="' + (surl.indexOf(mu.i) >= 0 ? "#F2A900" : "#16182B") + '"' + (o.choix ? ' data-mur="' + mu.i + '"' : "") + "/>");
      s.push('<text x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" font-size="11" font-weight="700" text-anchor="middle" fill="#fff" pointer-events="none">' + mu.lettre + "</text>");
    });
    // Équipements.
    p.equipements.forEach(function (e) {
      var t = EQUIPEMENTS[e.type]; if (!t) return;
      if (o.familles && o.familles.indexOf(t.famille) < 0 && o.familles.indexOf(e.type) < 0) return;
      var cx = X(e.x), cy = Y(e.y), sel = o.selection === e.id;
      if (t.w) {
        var w = (e.w || t.w) * k, d = (e.d || t.d) * k;
        s.push('<g transform="translate(' + cx.toFixed(1) + "," + cy.toFixed(1) + ") rotate(" + (e.a || 0).toFixed(1) + ')" data-equipement="' + e.id + '">' +
          '<rect x="' + (-w / 2).toFixed(1) + '" y="' + (-d / 2).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + d.toFixed(1) + '" rx="3" fill="' + (t.famille === "sanitaire" ? "#fff" : t.c) + '" stroke="' + (sel ? "#F2A900" : t.famille === "sanitaire" ? "#6B6E7E" : "#16182B") + '" stroke-width="' + (sel ? 3 : 1.5) + '"/>' +
          (e.type === "wc" ? '<ellipse cx="0" cy="' + (d * 0.12).toFixed(1) + '" rx="' + (w * 0.36).toFixed(1) + '" ry="' + (d * 0.3).toFixed(1) + '" fill="none" stroke="#6B6E7E"/>' : "") +
          (e.type === "lavabo" || e.type === "evier" || e.type === "baignoire" ? '<rect x="' + (-w * 0.38).toFixed(1) + '" y="' + (-d * 0.3).toFixed(1) + '" width="' + (w * 0.76).toFixed(1) + '" height="' + (d * 0.6).toFixed(1) + '" rx="6" fill="none" stroke="#6B6E7E"/>' : "") +
          (e.type === "douche" ? '<line x1="' + (-w / 2).toFixed(1) + '" y1="' + (-d / 2).toFixed(1) + '" x2="' + (w / 2).toFixed(1) + '" y2="' + (d / 2).toFixed(1) + '" stroke="#9AA3B5"/><line x1="' + (w / 2).toFixed(1) + '" y1="' + (-d / 2).toFixed(1) + '" x2="' + (-w / 2).toFixed(1) + '" y2="' + (d / 2).toFixed(1) + '" stroke="#9AA3B5"/>' : "") +
          (t.s ? '<text x="0" y="4" font-size="10" font-weight="700" text-anchor="middle" fill="' + (t.famille === "sanitaire" ? "#474A5C" : "#fff") + '" transform="rotate(' + (-(e.a || 0)).toFixed(1) + ')">' + t.s + "</text>" : "") + "</g>");
        if (o.choix) s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="16" fill="transparent" data-equipement="' + e.id + '"/>');
      } else {
        var r = t.s.length > 2 ? 12 : 10;
        s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r + '" fill="' + t.c + '" stroke="' + (sel ? "#F2A900" : "#fff") + '" stroke-width="' + (sel ? 3.5 : 2) + '" data-equipement="' + e.id + '"/>');
        s.push('<text x="' + cx.toFixed(1) + '" y="' + (cy + 3.5).toFixed(1) + '" font-size="' + (t.s.length > 2 ? 8 : 10) + '" font-weight="700" text-anchor="middle" fill="#fff" pointer-events="none">' + t.s + "</text>");
        if (o.choix) s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="18" fill="transparent" data-equipement="' + e.id + '"/>');
      }
    });
    if (o.coins) p.coins.forEach(function (c, i) {
      s.push('<circle cx="' + X(c.x).toFixed(1) + '" cy="' + Y(c.y).toFixed(1) + '" r="' + (o.selCoin === i ? 9 : 7) + '" fill="' + (o.selCoin === i ? "#F2A900" : "#fff") + '" stroke="#16182B" stroke-width="2" data-coin="' + i + '"/>');
      s.push('<circle cx="' + X(c.x).toFixed(1) + '" cy="' + Y(c.y).toFixed(1) + '" r="20" fill="transparent" data-coin="' + i + '"/>');
    });
    if (o.extra) s.push(o.extra(X, Y, k));
    var svg = '<svg class="plan-logement" role="img" aria-label="' + echapper(decrire(p, o.description)) + '" viewBox="0 0 ' + larg + " " + haut.toFixed(0) + '" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Manrope, system-ui, sans-serif">' + s.join("") + "</svg>";
    return { svg: svg, k: k, X: X, Y: Y, inv: function (sx, sy) { return { x: (sx - decalX) / k + b.x0, y: (sy - marge) / k + b.y0 }; }, largeur: larg, hauteur: haut };
  }

  // Le plan de toute la maison (un étage) : chaque pièce à sa place.
  function planMaison(l, etage, o) {
    o = o || {};
    var ps = l.pieces.filter(function (p) { return p.etage === etage; });
    var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    ps.forEach(function (p) { var q = bornes(p); b.x0 = Math.min(b.x0, p.x + q.x0); b.y0 = Math.min(b.y0, p.y + q.y0); b.x1 = Math.max(b.x1, p.x + q.x1); b.y1 = Math.max(b.y1, p.y + q.y1); });
    if (!ps.length) b = { x0: 0, y0: 0, x1: 400, y1: 300 };
    var marge = 24, larg = o.largeur || 340, W = b.x1 - b.x0, H = b.y1 - b.y0, k = (larg - 2 * marge) / Math.max(W, 1);
    if (H * k > 460 - 2 * marge) k = (460 - 2 * marge) / Math.max(H, 1);
    var haut = H * k + 2 * marge, dx = (larg - W * k) / 2;
    function X(x) { return dx + (x - b.x0) * k; }
    function Y(y) { return marge + (y - b.y0) * k; }
    var s = [];
    ps.forEach(function (p) {
      var sel = o.selection === p.id;
      var poly = p.coins.map(function (c) { return X(p.x + c.x).toFixed(1) + "," + Y(p.y + c.y).toFixed(1); }).join(" ");
      s.push('<polygon points="' + poly + '" fill="' + (p.type === "exterieur" ? "#EAF3DF" : sel ? "#FFF1C7" : "#FAF8F3") + '" stroke="' + (sel ? "#F2A900" : "#16182B") + '" stroke-width="' + (sel ? 4 : 3) + '" stroke-linejoin="round" data-piece="' + p.id + '"/>');
      p.equipements.forEach(function (e) {
        var t = EQUIPEMENTS[e.type]; if (!t) return;
        s.push('<circle cx="' + X(p.x + e.x).toFixed(1) + '" cy="' + Y(p.y + e.y).toFixed(1) + '" r="3" fill="' + t.c + '" pointer-events="none"/>');
      });
      var q = bornes(p), cx = X(p.x + (q.x0 + q.x1) / 2), cy = Y(p.y + (q.y0 + q.y1) / 2);
      s.push('<text x="' + cx.toFixed(1) + '" y="' + (cy - 2).toFixed(1) + '" font-size="12" font-weight="700" text-anchor="middle" fill="#16182B" pointer-events="none">' + echapper(p.nom) + "</text>");
      s.push('<text x="' + cx.toFixed(1) + '" y="' + (cy + 12).toFixed(1) + '" font-size="10.5" text-anchor="middle" fill="#474A5C" pointer-events="none">' + fmt(surfaceSol(p), 1) + " m²</text>");
    });
    var svg = '<svg class="plan-logement" role="img" aria-label="' + echapper("Plan d'ensemble : " + (ps.map(function (p) { return p.nom; }).join(", ") || "aucune pièce")) + '" viewBox="0 0 ' + larg + " " + haut.toFixed(0) + '" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Manrope, system-ui, sans-serif">' + s.join("") + "</svg>";
    return { svg: svg, k: k, inv: function (sx, sy) { return { x: (sx - dx) / k + b.x0, y: (sy - marge) / k + b.y0 }; } };
  }

  // ------------------------------------------------------------ la 3D (pour 3d/visionneuse.js)
  // Repère : mètres, x à droite, y vers le haut du plan (y du plan inversé), z vers le haut.
  function modele3D(l, quoi) {
    var groupes = {}, matieres = [], indexMat = {};
    function matiere(cle, c, metal, rugo, t, alpha) {
      if (indexMat[cle] == null) { indexMat[cle] = matieres.length; matieres.push([c[0], c[1], c[2], metal || 0, rugo == null ? 0.7 : rugo, t || 0, alpha == null ? 1 : alpha]); groupes[cle] = { p: [], n: [] }; }
      return groupes[cle];
    }
    function hex(h) { return [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255]; }
    function tri(g, a, b, c) {
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1;
      g.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      for (var i = 0; i < 3; i++) g.n.push(Math.round(nx / L * 127), Math.round(ny / L * 127), Math.round(nz / L * 127));
    }
    function quad(g, a, b, c, d) { tri(g, a, b, c); tri(g, a, c, d); }
    // Un pavé orienté : origine o, axes u (longueur), v (épaisseur), hauteur h.
    function pave(g, o, u, v, h) {
      var P = function (a, b, c) { return [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + h * c]; };
      var c = [P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0), P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)];
      quad(g, c[0], c[3], c[2], c[1]); quad(g, c[4], c[5], c[6], c[7]);
      quad(g, c[0], c[1], c[5], c[4]); quad(g, c[1], c[2], c[6], c[5]); quad(g, c[2], c[3], c[7], c[6]); quad(g, c[3], c[0], c[4], c[7]);
    }
    function cylindre(g, cx, cy, z0, r, h, n) {
      n = n || 14;
      for (var i = 0; i < n; i++) {
        var a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI;
        var p1 = [cx + r * Math.cos(a), cy + r * Math.sin(a)], p2 = [cx + r * Math.cos(b), cy + r * Math.sin(b)];
        quad(g, [p1[0], p1[1], z0], [p2[0], p2[1], z0], [p2[0], p2[1], z0 + h], [p1[0], p1[1], z0 + h]);
        tri(g, [cx, cy, z0 + h], [p1[0], p1[1], z0 + h], [p2[0], p2[1], z0 + h]);
        tri(g, [cx, cy, z0], [p2[0], p2[1], z0], [p1[0], p1[1], z0]);
      }
    }
    // Un tube entre deux points 3D (section carrée, assez fin pour se lire comme un tuyau).
    function tube(g, a, b, r) {
      var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]); if (L < 1e-4) return;
      d = [d[0] / L, d[1] / L, d[2] / L];
      var h = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
      var e1 = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]], l1 = Math.hypot(e1[0], e1[1], e1[2]); e1 = [e1[0] / l1, e1[1] / l1, e1[2] / l1];
      var e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]];
      var n = 8, anneau = function (c) { var r2 = []; for (var i = 0; i < n; i++) { var t = i / n * 2 * Math.PI, cs = Math.cos(t) * r, sn = Math.sin(t) * r; r2.push([c[0] + e1[0] * cs + e2[0] * sn, c[1] + e1[1] * cs + e2[1] * sn, c[2] + e1[2] * cs + e2[2] * sn]); } return r2; };
      var A = anneau(a), B = anneau(b);
      for (var i = 0; i < n; i++) quad(g, A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]);
    }
    // Triangulation d'un polygone simple (oreilles), pour les sols.
    function trianguler(pts) {
      var idx = pts.map(function (_, i) { return i; }), r = [], s = 0;
      for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; }
      var orient = s > 0 ? 1 : -1, garde = 0;
      while (idx.length > 3 && garde++ < 500) {
        var trouve = false;
        for (var k = 0; k < idx.length; k++) {
          var i0 = idx[(k + idx.length - 1) % idx.length], i1 = idx[k], i2 = idx[(k + 1) % idx.length];
          var A = pts[i0], B = pts[i1], C = pts[i2];
          var cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
          if (cr * orient <= 1e-9) continue;
          var vide = true;
          for (var j = 0; j < idx.length && vide; j++) {
            var q = idx[j]; if (q === i0 || q === i1 || q === i2) continue;
            var P = pts[q];
            var d1 = (B[0] - A[0]) * (P[1] - A[1]) - (B[1] - A[1]) * (P[0] - A[0]);
            var d2 = (C[0] - B[0]) * (P[1] - B[1]) - (C[1] - B[1]) * (P[0] - B[0]);
            var d3 = (A[0] - C[0]) * (P[1] - C[1]) - (A[1] - C[1]) * (P[0] - C[0]);
            if (d1 * orient >= 0 && d2 * orient >= 0 && d3 * orient >= 0) vide = false;
          }
          if (!vide) continue;
          r.push([i0, i1, i2]); idx.splice(k, 1); trouve = true; break;
        }
        if (!trouve) break;
      }
      if (idx.length === 3) r.push(idx.slice());
      return r;
    }

    var parEtage = /^etage:/.test(quoi || "") ? +quoi.slice(6) : null;
    var pieces = quoi === "maison" ? l.pieces : parEtage != null ? l.pieces.filter(function (p) { return (p.etage || 0) === parEtage; }) : l.pieces.filter(function (p) { return p.id === quoi; });
    if (!pieces.length && l.pieces.length) pieces = [l.pieces[0]];
    var seule = pieces.length === 1 && quoi !== "maison" && parEtage == null;
    // Un groupe par matière, ou par mur (chaque mur se cache quand la caméra passe derrière lui : vue en maison de poupée).
    var grp = {};
    function groupe(cleMat, cleG, extra) {
      var g0 = matiere(cleMat[0], cleMat[1], cleMat[2], cleMat[3], cleMat[4], cleMat[5]);
      if (!cleG) return g0;
      if (!grp[cleG]) { grp[cleG] = { p: [], n: [], mat: cleMat[0] }; for (var k in extra) grp[cleG][k] = extra[k]; }
      return grp[cleG];
    }
    var TYPE_SOL = { parquet: [0.45, 20], carrelage: [0.3, 21], beton: [0.55, 19], moquette: [1, 13], lino: [0.4, 9], herbe: [0.95, 11], dalles: [0.6, 21] };
    function matSol(p) {
      var t = solDe(p), c = p.couleurSol || COULEURS_SOL[t], k = TYPE_SOL[t], ty = k[1];
      // Lames du parquet : dans le sens relevé (parallèles ou perpendiculaires au mur A).
      if (t === "parquet" && p.sensSol) { var mA = murs(p)[0], leLongDeX = Math.abs(mA.ux) >= Math.abs(mA.uy); if ((p.sensSol === "parallele") !== leLongDeX) ty = 22; }
      return ["sol-" + t + "-" + c + "-" + ty, hex(c), 0, k[0], ty];
    }
    // Revêtement des murs : peinture, enduit, papier peint, pierre, brique, lambris.
    var TYPE_MUR = { peinture: [0.85, 12], enduit: [0.9, 7], papier: [0.8, 13], pierre: [0.92, 24], brique: [0.88, 23], bois: [0.6, 3] };
    function matMur(p, plein) {
      var c = p.couleurMurs || (plein ? "#E6DED1" : "#EDE8DE"), t = TYPE_MUR[p.matiereMurs] || TYPE_MUR.peinture;
      return ["mur-" + c + "-" + t[1], hex(c), 0, t[0], t[1]];
    }
    var VITRE = ["vitre", [0.82, 0.9, 0.94], 0, 0.04, 0, 0.18], CADRE = ["cadre", [0.96, 0.96, 0.95], 0, 0.4, 0];
    var PORTE = ["porte", [0.93, 0.92, 0.89], 0, 0.35, 9], INOX = ["poignee", [0.8, 0.8, 0.82], 1, 0.26, 0];
    var EP = 0.1, fenetres = [], zone = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]], centres = [];
    // Les portes d'une pièce voisine dont le mur touche celui-ci (même ligne, sens opposé, à moins de 15 cm) : on perce aussi ce mur.
    function empruntees(p, mu) {
      var r = [], ax = p.x + mu.a.x, ay = p.y + mu.a.y;
      l.pieces.forEach(function (q) {
        if (q === p || (q.etage || 0) !== (p.etage || 0) || q.type === "exterieur") return;
        murs(q).forEach(function (mq) {
          if (mq.ux * mu.ux + mq.uy * mu.uy > -0.98) return;
          var bx = q.x + mq.a.x, by = q.y + mq.a.y;
          if (Math.abs((bx - ax) * mu.nx + (by - ay) * mu.ny) > 15) return;
          ouverturesDuMur(q, mq.i).forEach(function (o) {
            if (o.type === "fenetre") return;
            var t1 = (bx + mq.ux * o.pos - ax) * mu.ux + (by + mq.uy * o.pos - ay) * mu.uy, t2 = (bx + mq.ux * (o.pos + o.larg) - ax) * mu.ux + (by + mq.uy * (o.pos + o.larg) - ay) * mu.uy;
            var a = Math.max(0, Math.min(t1, t2)), b = Math.min(mu.long, Math.max(t1, t2));
            if (b - a > 20) r.push({ id: "v" + o.id, type: o.type, pos: a, larg: b - a, haut: o.haut, allege: o.allege || 0, emprunt: true });
          });
        });
      });
      return r;
    }
    function etendre(P) { for (var k = 0; k < 3; k++) { zone[0][k] = Math.min(zone[0][k], P[k]); zone[1][k] = Math.max(zone[1][k], P[k]); } }
    pieces.forEach(function (p) {
      var hz = niveauZ(l, p), H = (p.hauteur || 0) / 100;
      var P2 = function (x, y) { return [(p.x + x) / 100, -(p.y + y) / 100]; };
      var pts = p.coins.map(function (c) { return P2(c.x, c.y); });
      pts.forEach(function (q) { etendre([q[0], q[1], hz]); etendre([q[0], q[1], hz + H]); });
      var ms0 = matSol(p), gs = groupe(ms0, ms0[0], { fond: true });
      trianguler(pts).forEach(function (t) {
        var a = pts[t[0]], b = pts[t[1]], c = pts[t[2]];
        var cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (cr > 0) tri(gs, [a[0], a[1], hz], [b[0], b[1], hz], [c[0], c[1], hz]); else tri(gs, [a[0], a[1], hz], [c[0], c[1], hz], [b[0], b[1], hz]);
      });
      if (p.type === "exterieur" || !H) return;
      var aFenetre = p.ouvertures.some(function (op) { return op.type === "fenetre" || op.type === "porte-fenetre"; });
      // Le plafond se voit de l'intérieur (visite), jamais d'au-dessus ; il ne fait pas d'ombre (la vue d'ensemble reste éclairée).
      var gv = groupe(["plafondv-" + (p.couleurPlafond || ""), p.couleurPlafond ? hex(p.couleurPlafond) : [0.95, 0.94, 0.92], 0, 0.9, 7], "plafondv-" + p.id, { fond: true, ombre: false, plans: [[0, 0, -1, hz + H - 0.01]] });
      trianguler(pts).forEach(function (t) { var a = pts[t[0]], b = pts[t[1]], c = pts[t[2]]; tri(gv, [a[0], a[1], hz + H], [b[0], b[1], hz + H], [c[0], c[1], hz + H]); });
      centres.push({ nom: p.nom, z: hz, H: H, c: [pts.reduce(function (s, q) { return s + q[0]; }, 0) / pts.length, pts.reduce(function (s, q) { return s + q[1]; }, 0) / pts.length], etage: p.etage || 0 });
      if (seule && aFenetre) {   // plafond invisible : la lumière du soleil n'entre que par les fenêtres
        var gp = groupe(["plafond", [1, 1, 1], 0, 1, 0], "plafond", { cache: true });
        trianguler(pts).forEach(function (t) { var a = pts[t[0]], b = pts[t[1]], c = pts[t[2]]; tri(gp, [a[0], a[1], hz + H - 0.002], [b[0], b[1], hz + H - 0.002], [c[0], c[1], hz + H - 0.002]); });
      }
      murs(p).forEach(function (mu) {
        var o = P2(mu.a.x, mu.a.y), u = [mu.ux, -mu.uy], v = [-mu.nx * EP, mu.ny * EP], ni = [mu.nx, -mu.ny];   // épaisseur vers l'extérieur ; ni : vers la pièce
        var plan = [ni[0], ni[1], 0, -(ni[0] * o[0] + ni[1] * o[1]) + 0.02];
        var g = groupe(matMur(p, mu.nature === "plein"), "mur-" + p.id + "-" + mu.i, { fond: true, plan: plan });
        var morceau = function (t0, t1, z0, z1) {
          if (t1 - t0 < 0.5 || z1 - z0 < 0.5) return;
          pave(g, [o[0] + u[0] * t0 / 100, o[1] + u[1] * t0 / 100, hz + z0 / 100], [u[0] * (t1 - t0) / 100, u[1] * (t1 - t0) / 100], v, (z1 - z0) / 100);
        };
        var ops = ouverturesDuMur(p, mu.i).concat(empruntees(p, mu)).sort(function (a, b) { return a.pos - b.pos; }), t = 0, Hc = p.hauteur;
        ops.forEach(function (op) {
          var t0 = Math.max(t, Math.min(mu.long, op.pos)), t1 = Math.min(mu.long, op.pos + op.larg);
          if (t1 <= t0) return;
          morceau(t, t0, 0, Hc);
          var bas = op.allege || 0, haut = Math.min(Hc, bas + op.haut);
          morceau(t0, t1, 0, bas); morceau(t0, t1, haut, Hc);
          var oo = [o[0] + u[0] * t0 / 100, o[1] + u[1] * t0 / 100], L = (t1 - t0) / 100, zb = hz + bas / 100, zh = hz + haut / 100;
          var V = function (k) { return [v[0] * k, v[1] * k]; };
          if (op.emprunt) { t = t1; return; }   // la porte de la pièce voisine traverse aussi ce mur
          if (op.type === "fenetre" || op.type === "porte-fenetre") {
            var gc = groupe(CADRE, "cadre-" + p.id + "-" + mu.i, { plan: plan }), gv = groupe(VITRE, "vitre-" + p.id + "-" + mu.i, { plan: plan, ombre: false });
            var e = 0.06, A = [oo[0] + V(0.35)[0], oo[1] + V(0.35)[1]];
            pave(gv, [oo[0] + V(0.48)[0], oo[1] + V(0.48)[1], zb + e], [u[0] * L, u[1] * L], V(0.04), zh - zb - 2 * e);
            pave(gc, [A[0], A[1], zb], [u[0] * L, u[1] * L], V(0.3), e);
            pave(gc, [A[0], A[1], zh - e], [u[0] * L, u[1] * L], V(0.3), e);
            pave(gc, [A[0], A[1], zb], [u[0] * e, u[1] * e], V(0.3), zh - zb);
            pave(gc, [A[0] + u[0] * (L - e), A[1] + u[1] * (L - e), zb], [u[0] * e, u[1] * e], V(0.3), zh - zb);
            if (L > 0.9) pave(gc, [A[0] + u[0] * (L / 2 - e / 2), A[1] + u[1] * (L / 2 - e / 2), zb], [u[0] * e, u[1] * e], V(0.3), zh - zb);
            if (bas > 0) pave(gc, [oo[0] - V(0.25)[0], oo[1] - V(0.25)[1], zb - 0.03], [u[0] * L, u[1] * L], V(0.6), 0.03);   // appui intérieur
            fenetres.push({ p: [oo[0] + u[0] * L / 2, oo[1] + u[1] * L / 2, (zb + zh) / 2], n: [ni[0], ni[1], 0], a: L * (zh - zb), u: u, piece: p.id });
          } else if (op.type === "porte") {   // le battant, fermé ; « Ouvrir les portes » le fait tourner vers la pièce
            var cz = u[0] * ni[1] - u[1] * ni[0];
            var gpo = groupe(PORTE, "porte-" + p.id + "-" + op.id, { plan: plan, ouvre: { o: [oo[0], oo[1], zb], a: [0, 0, 1], ang: (cz > 0 ? 1 : -1) * 1.45 } });
            pave(gpo, [oo[0] + V(0.05)[0], oo[1] + V(0.05)[1], zb], [u[0] * L, u[1] * L], V(0.4), zh - zb - 0.005);
            var gpi = groupe(INOX, "poignee-" + p.id + "-" + op.id, { plan: plan, ouvre: { o: [oo[0], oo[1], zb], a: [0, 0, 1], ang: (cz > 0 ? 1 : -1) * 1.45 } });
            var ph = [oo[0] + u[0] * (L - 0.07), oo[1] + u[1] * (L - 0.07)];
            pave(gpi, [ph[0] - V(0.5)[0] - u[0] * 0.01, ph[1] - V(0.5)[1] - u[1] * 0.01, zb + 1.02], [u[0] * 0.02, u[1] * 0.02], V(1.6), 0.02);
            pave(gpi, [ph[0] - V(0.5)[0] - u[0] * 0.12, ph[1] - V(0.5)[1] - u[1] * 0.12, zb + 1.02], [u[0] * 0.13, u[1] * 0.13], V(0.25), 0.02);
          }
          t = t1;
        });
        morceau(t, mu.long, 0, Hc);
      });
      var style = p.style || l.style || "scandinave";
      // Un meuble de la bibliothèque (3d/mobilier.js) posé dans la pièce : x en largeur, y vers l'avant (dos au mur).
      function poser(type, w, d, h, x, y, a, z0, o) {
        if (!window.Mobilier || !window.Mobilier.connu(type)) return false;
        o = o || {}; o.style = style;
        var r = window.Mobilier.construire(type, w, d, h, o); if (!r) return false;
        var ca = Math.cos(a), sa = Math.sin(a), c0 = P2(x, y), U = [ca, -sa], Fv = [-sa, -ca];
        Object.keys(r.parts).forEach(function (cle) {
          var M = r.matieres[cle]; if (!M) return;
          // Les objets de décor se coupent ; ce qui est à ras du sol (tapis, receveur) ne fait pas d'ombre de contact ; le verre laisse passer le soleil.
          var ras = /^(tapis|tapisbord|ceramsol)$/.test(cle), verre = M[6] != null && M[6] < 1;
          var cleG = cle.charAt(0) === "~" ? "objet-" + style + "-" + cle : ras ? "ras-" + style + "-" + cle : verre ? "verre-" + style + "-" + cle : null;
          var g = groupe(["mob-" + style + "-" + cle, [M[0], M[1], M[2]], M[3], M[4], M[5], M[6]], cleG, cle.charAt(0) === "~" ? { objet: true } : ras ? { fond: true } : verre ? { ombre: false } : null);
          var P = r.parts[cle].p, N = r.parts[cle].n;
          for (var i = 0; i < P.length; i += 3) {
            g.p.push(c0[0] + U[0] * P[i] + Fv[0] * P[i + 1], c0[1] + U[1] * P[i] + Fv[1] * P[i + 1], z0 + P[i + 2]);
            var nx = U[0] * N[i] + Fv[0] * N[i + 1], ny = U[1] * N[i] + Fv[1] * N[i + 1];
            g.n.push(Math.round(nx * 127), Math.round(ny * 127), Math.round(N[i + 2] * 127));
          }
        });
        return true;
      }
      // Équipements : les sanitaires et le chauffage en vrai ; les prises, arrivées et vannes restent des repères de couleur.
      var HAUTEURS = { evier: 90, baignoire: 55, "lave-linge": 85, "plan-travail": 90, "chauffe-eau": 140, radiateur: 60, chaudiere: 75 };
      p.equipements.forEach(function (e) {
        var ty = EQUIPEMENTS[e.type]; if (!ty) return;
        var c = hex(ty.c), q = P2(e.x, e.y), z = hz + (e.z != null ? e.z : ty.z) / 100;
        if (ty.w && poser(e.type, e.w || ty.w, e.d || ty.d, HAUTEURS[e.type] || 80, e.x, e.y, (e.a || 0) * Math.PI / 180, hz)) return;
        if (ty.w) {
          var a = (e.a || 0) * Math.PI / 180, w = (e.w || ty.w) / 100, d = (e.d || ty.d) / 100;
          var u2 = [Math.cos(a), -Math.sin(a)], v2 = [Math.sin(a), Math.cos(a)];
          var haut = { evier: 0.9, lavabo: 0.85, douche: 0.06, baignoire: 0.55, wc: 0.42, "lave-linge": 0.85, "plan-travail": 0.9, "chauffe-eau": 1.4, radiateur: 0.6, chaudiere: 0.75 }[e.type] || 0.5;
          var col = ty.famille === "sanitaire" ? [0.96, 0.96, 0.97] : c;
          var g = matiere("eq-" + e.type, e.type === "plan-travail" ? [0.79, 0.64, 0.42] : col, 0, 0.35, 0);
          var z0 = e.type === "radiateur" ? hz + 0.15 : e.type === "chaudiere" ? hz + 0.9 : e.type === "lavabo" ? hz + 0.65 : hz;
          pave(g, [q[0] - u2[0] * w / 2 - v2[0] * d / 2, q[1] - u2[1] * w / 2 - v2[1] * d / 2, z0], [u2[0] * w, u2[1] * w], [v2[0] * d, v2[1] * d], e.type === "lavabo" ? 0.2 : haut);
        } else if (ty.famille === "eau") {
          cylindre(matiere("eq-" + e.type, c, 0.6, 0.35, 0), q[0], q[1], z - 0.04, 0.025, 0.08);
        } else {
          pave(matiere("eq-" + e.type, c, 0, 0.5, 0), [q[0] - 0.04, q[1] - 0.04, z - 0.04], [0.08, 0], [0, 0.08], 0.08);
        }
      });
      // Conduites : un tube par tronçon, à leur hauteur.
      p.conduites.forEach(function (cd) {
        var t = CONDUITES[cd.type] || CONDUITES["eau-froide"], g = matiere("cd-" + cd.type, hex(t.c), cd.type === "electricite" ? 0 : 0.5, 0.4, 0);
        for (var i = 0; i + 1 < cd.pts.length; i++) {
          var A = cd.pts[i], B = cd.pts[i + 1], a = P2(A.x, A.y), b = P2(B.x, B.y);
          var za = hz + (A.z != null ? A.z : cd.z || 0) / 100, zb = hz + (B.z != null ? B.z : cd.z || 0) / 100;
          tube(g, [a[0], a[1], za], [b[0], b[1], zb], cd.type === "evacuation" ? 0.025 : 0.012);
        }
      });
      // Meubles, rangements et lumières (agencement.html). Un meuble sur mesure est construit pièce par pièce (atelier.js).
      (p.meubles || []).forEach(function (mb) {
        var a = (mb.a || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
        var plan3 = function (x, y) { return P2(x, y); };
        var z0 = mb.plafond ? hz + H + (mb.z || 0) / 100 : hz + (mb.z || 0) / 100;
        var pr = mb.projet && window.Atelier ? window.Atelier.charger().projets[mb.projet] : null;
        if (pr) {
          var R = null; try { R = window.Atelier.calculer(pr); } catch (e) { }
          if (R) {
            var cx = R.dims[0] / 2, cy = 0, ymax = -1e9, ymin = 1e9;
            R.pieces.forEach(function (q) { window.Atelier.maille(q).B.forEach(function (P) { ymax = Math.max(ymax, P[1]); ymin = Math.min(ymin, P[1]); }); });
            cy = (ymin + ymax) / 2;
            R.pieces.forEach(function (q) {
              var M = window.Atelier.MAT[q.mat]; if (!M || M.type === "beton") return;
              var g = matiere("am-" + q.mat, hex(M.c), M.metal || 0, M.metal ? 0.4 : 0.55, M.metal ? 0 : 9);
              if (q.forme) {   // une poignée, dans sa vraie forme
                var V = window.Atelier.enVraie(q).p, enFaces = { tris: [] };
                for (var iv = 0; iv < V.length; iv += 9) enFaces.tris.push([V.slice(iv, iv + 3), V.slice(iv + 3, iv + 6), V.slice(iv + 6, iv + 9)]);
              }
              (enFaces ? [enFaces] : window.Atelier.maille(q).faces).forEach(function (f) {
                f.tris.forEach(function (t) {
                  var pts = t.map(function (P) {
                    var lx = (P[0] - cx) / 10, ly = (P[1] - cy) / 10;   // cm ; y local : de l'avant vers l'arrière
                    var px = mb.x + ca * lx + sa * ly, py = mb.y + sa * lx - ca * ly, q2 = plan3(px, py);
                    return [q2[0], q2[1], z0 + P[2] / 1000];
                  });
                  tri(g, pts[0], pts[1], pts[2]);
                });
              });
            });
            return;
          }
        }
        if (poser(mb.type, mb.w, mb.d, mb.h, mb.x, mb.y, a, z0, mb.type === "suspension" ? { cordon: Math.max(0.05, -(mb.z || 0) / 100 - mb.h / 100) } : null)) return;
        var w = mb.w / 100, d = mb.d / 100, c0 = plan3(mb.x, mb.y);
        var u3 = [ca, -sa], f3 = [-sa, -ca];   // largeur, et l'avant du meuble, en 3D
        var g2 = matiere("mb-" + (mb.c || "x"), hex(mb.c || "#D9C2A0"), 0, mb.lm ? 0.3 : 0.7, 0);
        pave(g2, [c0[0] - u3[0] * w / 2 - f3[0] * d / 2, c0[1] - u3[1] * w / 2 - f3[1] * d / 2, z0], [u3[0] * w, u3[1] * w], [f3[0] * d, f3[1] * d], Math.max(0.01, mb.h / 100));
      });
    });
    var gr = [], mini = [1e9, 1e9, 1e9], maxi = [-1e9, -1e9, -1e9];
    function sortir(g, idx, extra) {
      if (!g.p.length) return;
      for (var i = 0; i < g.p.length; i++) { var k = i % 3; if (g.p[i] < mini[k]) mini[k] = g.p[i]; if (g.p[i] > maxi[k]) maxi[k] = g.p[i]; }
      var o = { f: new Float32Array(g.p), n: new Int8Array(g.n), etape: 1, matiere: idx };
      for (var k2 in extra) o[k2] = extra[k2];
      gr.push(o);
    }
    Object.keys(groupes).forEach(function (cle) { sortir(groupes[cle], indexMat[cle], {}); });
    Object.keys(grp).forEach(function (cle) {
      var g = grp[cle], ex = {};
      ["fond", "cache", "objet", "plan", "plans", "ombre", "ouvre"].forEach(function (k) { if (g[k] != null) ex[k] = g[k]; });
      sortir(g, indexMat[g.mat], ex);
    });
    if (!gr.length) return null;
    var cible = [(mini[0] + maxi[0]) / 2, (mini[1] + maxi[1]) / 2, seule ? Math.min(1.0, (mini[2] + maxi[2]) / 2) : (mini[2] + maxi[2]) / 3];
    var diag = Math.hypot(maxi[0] - mini[0], maxi[1] - mini[1], maxi[2] - mini[2]);
    // La lumière : le soleil entre par la plus grande fenêtre de la pièce ; pour la maison, il vient d'en haut.
    var amb = { soleilC: [2.2, 2.08, 1.8], cielH: [0.68, 0.68, 0.66], cielB: [0.56, 0.49, 0.40], expo: 1.0, fond: [0.96, 0.953, 0.933],
      zone: [[zone[0][0] - 0.3, zone[0][1] - 0.3, zone[0][2]], [zone[1][0] + 0.3, zone[1][1] + 0.3, zone[1][2] + 0.1]] };
    var fe = seule ? fenetres.sort(function (a, b) { return b.a - a.a; })[0] : null;
    if (fe) {
      amb.soleil = [-fe.n[0] * 0.8 + fe.u[0] * 0.35, -fe.n[1] * 0.8 + fe.u[1] * 0.35, 0.72];
      amb.fenetre = { p: fe.p, n: fe.n, a: fe.a * 1.4, c: [2.5, 2.42, 2.25] };
    } else { amb.soleil = [0.5, -0.75, 1.3]; amb.soleilC = [1.8, 1.72, 1.55]; }
    if (seule) amb.solZ = niveauZ(l, pieces[0]);
    else if (pieces.some(function (p) { return !p.etage; })) amb.solZ = 0;
    // Les niveaux présents (pour la coupe) et les pièces (pour la visite à hauteur d'yeux).
    var niv = {}; centres.forEach(function (c) { var k = c.etage; if (!niv[k] || c.z < niv[k].z) niv[k] = { etage: k, z: c.z, H: Math.max(c.H, niv[k] ? niv[k].H : 0) }; });
    return { matieres: matieres, groupes: gr, ambiance: amb, soleil: amb.soleil, pieces: centres,
      niveaux: Object.keys(niv).map(function (k) { return niv[k]; }).sort(function (a, b) { return a.z - b.z; }),
      camera: seule ? { cible: cible, az: -2.15, el: 0.62, d: diag * 1.05 + 0.8, etape: 4 } : { cible: cible, az: -2.1, el: 0.95, d: diag * 1.6 + 1, etape: 4 } };
  }

  // Une photo rangée par l'appli (espace privé, pont Android), sinon dans la session du navigateur : data URL ou "".
  // Sert aux textures tirées du scan d'une pièce (scan.js), lues par la 3D.
  var photosLues = {};
  // Le pont vers les photos de l'appli : le nôtre, sinon celui d'une page qui nous contient (3D ouverte par-dessus).
  function pontPhotos() {
    try { for (var w = window, k = 0; k < 4; k++) { if (w.AplombPhotos) return w.AplombPhotos; if (!w.parent || w.parent === w) break; w = w.parent; } } catch (e) { }
    return null;
  }
  // Un réglage venu de la vue 3D : quelques champs de la pièce, vérifiés un par un (null : on retire le champ).
  var REGLAGES = {
    couleurMurs: /^#[0-9a-f]{6}$/i, couleurSol: /^#[0-9a-f]{6}$/i, couleurPlafond: /^#[0-9a-f]{6}$/i,
    matiereMurs: /^[a-z-]{1,24}$/, sol: /^[a-z-]{1,24}$/, sensSol: /^(parallele|perpendiculaire)$/,
    motifSol: /^[a-z-]{1,24}$/, motifMurs: /^[a-z-]{1,24}$/, motifPlafond: /^[a-z-]{1,24}$/, style: /^[a-z]{1,24}$/
  };
  function reglerPiece(p, r) {
    if (!p || !r || typeof r !== "object") return false;
    var fait = false;
    Object.keys(REGLAGES).forEach(function (k) {
      if (!(k in r)) return;
      if (r[k] == null || r[k] === "") { delete p[k]; fait = true; }
      else if (typeof r[k] === "string" && REGLAGES[k].test(r[k])) { p[k] = r[k]; fait = true; }
    });
    if ("etat" in r) {   // l'état des lieux d'un scan (etat.js)
      if (r.etat == null) { delete p.etat; fait = true; }
      else if (typeof r.etat === "object" && r.etat.v === 1 && r.etat.murs && Array.isArray(r.etat.coins)) { p.etat = JSON.parse(JSON.stringify(r.etat)); fait = true; }
    }
    return fait;
  }
  // La vue 3D ouverte par-dessus une page, dans un cadre, ne peut pas toucher cette page : dans l'appli, deux pages
  // locales sont étrangères l'une à l'autre (toute lecture de window.parent est refusée). Elle envoie donc ses demandes
  // par message, et la page qui tient le plan les écoute ici. cadre() : le cadre ouvert, ou rien.
  // o.regler(idPiece, reglage, suite) : ranger un réglage (suite : il fait partie du même geste que le précédent, « Annuler » les reprend ensemble) ; o.meubler(idPiece, auto) : aller meubler la pièce.
  function ecouter3d(cadre, o) {
    window.addEventListener("message", function (ev) {
      var c = cadre(), d = ev.data;
      if (!c || !d || typeof d !== "object" || ev.source !== c.contentWindow || typeof d.piece !== "string") return;
      if (d.aplomb === "regler" && o.regler) o.regler(d.piece, d.reglage, d.suite === true);
      if (d.aplomb === "meubler" && o.meubler) o.meubler(d.piece, !!d.auto);
    });
  }
  function pageMeubler(id, auto) { return "agencement.html?piece=" + encodeURIComponent(id) + (auto ? "&auto=1" : ""); }
  function photo(nom) {
    if (!nom) return "";
    if (photosLues[nom]) return photosLues[nom];
    var d = "";
    try {
      var P = pontPhotos();
      if (P) d = P.lire(nom);
      else d = (JSON.parse(sessionStorage.getItem("aplomb-photos-session") || "{}"))[nom] || "";
    } catch (e) { d = ""; }
    if (d) photosLues[nom] = d;
    return d;
  }
  window.Logement = { emporterMemoires: emporterMemoires, remettreMemoires: remettreMemoires, cleProjet: cleProjet, projet: function () { return PROJET; }, lireCarnet: lireCarnet, garderCarnet: garderCarnet,
    photo: photo, pontPhotos: pontPhotos, reglerPiece: reglerPiece, ecouter3d: ecouter3d, pageMeubler: pageMeubler,
    TYPES_PIECE: TYPES_PIECE, MURS: MURS, EQUIPEMENTS: EQUIPEMENTS, CONDUITES: CONDUITES, OUVERTURES: OUVERTURES,
    charger: charger, enregistrer: enregistrer, nouvellePiece: nouvellePiece, completer: completer, plafond: plafond, direPlafond: direPlafond, PLAFONDS: PLAFONDS, id: id, nomDuType: nomDuType,
    murs: murs, decrire: decrire, aire: aire, surfaceSol: surfaceSol, perimetre: perimetre, perimetreMurs: perimetreMurs, surfaceMur: surfaceMur, surfaceMurs: surfaceMurs,
    ouverturesDuMur: ouverturesDuMur, bornes: bornes, angles: angles, lignes: lignes, angleMur: angleMur, plusLongMur: plusLongMur,
    surQuelMur: surQuelMur, dedans: dedans, changerLongueur: changerLongueur, couperMur: couperMur, supprimerCoin: supprimerCoin,
    vanneProche: vanneProche, situer: situer, plan: plan, planMaison: planMaison, modele3D: modele3D,
    fmt: fmt, m: m, lettre: lettre, echapper: echapper, solDe: solDe, COULEURS_SOL: COULEURS_SOL, MOTIFS: MOTIFS, motifDe: motifDe, AMBIANCES: AMBIANCES, ambiancePour: ambiancePour, grosOeuvre: grosOeuvre, listeMotifs: listeMotifs, reglageMotif: reglageMotif, niveauZ: niveauZ
  };
})();
