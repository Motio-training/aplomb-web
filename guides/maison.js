/*
 * Le logement complet (« Mon plan ») : un seul modèle, d'où sortent le plan 2D, la 3D, les guides et l'aménagement.
 *
 * Avant (v1), chaque pièce était un polygone isolé ; deux pièces voisines avaient chacune « leur » mur. Maintenant (v2) :
 *  - l.bati décrit le bâtiment : niveaux, nœuds et murs partagés (l'axe du mur, son épaisseur), ouvertures posées
 *    sur un mur, éléments (escaliers, trémies, poteaux, gaines). Chaque objet a un identifiant stable.
 *  - Les pièces ne se dessinent plus : ce sont les espaces fermés par les murs, retrouvés à chaque changement.
 *    Leur fiche (nom, usage, sols, couleurs, équipements, meubles, conduites, relevés…) est gardée dans l.pieces,
 *    rattachée à son espace par une « graine » (un point de la pièce). Leur contour (coins) est recalculé : c'est la
 *    surface intérieure, murs déduits. Les pages qui lisaient l.pieces (guides « Chez toi », 3D, agencement) marchent
 *    donc sans changement : une pièce a toujours ses coins, ses murs et ses ouvertures.
 *  - Coordonnées : centimètres, un seul repère pour tous les niveaux (x à droite, y vers le bas), comme logement.js.
 *    Dans une pièce dérivée, x = y = 0 : coins, équipements, meubles et conduites sont dans le repère de la maison.
 *
 * Ce que le système sait n'a pas la même valeur : chaque donnée garde son origine (src : croquis, saisie, photo,
 * migration, auto) et le caractère porteur d'un mur n'est jamais déduit : inconnu, déclaré par l'utilisateur, ou
 * confirmé par un professionnel. Les hypothèses du système sont des messages (coherence), jamais des données.
 *
 * L'état réel du logement est l.bati ; un futur projet de rénovation sera une copie à part (l.projets), pour qu'une
 * simulation ne remplace jamais l'existant.
 */
"use strict";
(function () {
  function Lg() { return window.Logement; }

  // ------------------------------------------------------------ catalogues
  var SORTES = {
    exterieur: { nom: "Mur extérieur", court: "Extérieur", ep: 30 },
    porteur: { nom: "Mur porteur intérieur", court: "Porteur", ep: 20 },
    cloison: { nom: "Cloison", court: "Cloison", ep: 7 },
    limite: { nom: "Limite sans mur (espace ouvert)", court: "Sans mur", ep: 0 },
    muret: { nom: "Muret, demi-cloison", court: "Muret", ep: 10 }
  };
  // Le caractère porteur : jamais deviné.
  var PORTEUR = {
    inconnu: "Je ne sais pas",
    declare: "Porteur, d'après moi",
    confirme: "Porteur, confirmé par un pro",
    non: "Non porteur, confirmé"
  };
  var TYPES_OUVERTURE = {
    porte: { nom: "Porte", larg: 83, haut: 204, allege: 0, min: 60, max: 100 },
    fenetre: { nom: "Fenêtre", larg: 100, haut: 125, allege: 95, min: 40, max: 240 },
    "porte-fenetre": { nom: "Porte-fenêtre", larg: 140, haut: 215, allege: 0, min: 70, max: 200 },
    baie: { nom: "Baie vitrée", larg: 240, haut: 215, allege: 0, min: 150, max: 500 },
    passage: { nom: "Ouverture sans porte", larg: 90, haut: 204, allege: 0, min: 50, max: 600 }
  };
  var TYPES_ELEMENT = {
    escalier: { nom: "Escalier", w: 90, d: 300 },
    tremie: { nom: "Trémie (vide dans le plancher)", w: 100, d: 300 },
    poteau: { nom: "Poteau", w: 25, d: 25 },
    gaine: { nom: "Gaine technique", w: 40, d: 40 }
  };
  var SORTES_NIVEAU = {
    rdc: "Rez-de-chaussée", etage: "Étage", "sous-sol": "Sous-sol", cave: "Cave", combles: "Combles", mezzanine: "Mezzanine"
  };
  // Usages d'une pièce : [clé, nom, type de base]. Le type de base (p.type) est celui que les guides connaissent
  // déjà (chez-toi.js, aménagement) ; l'usage fin (p.usage) précise.
  var USAGES = [
    ["sejour", "Séjour", "sejour"], ["salon", "Salon", "sejour"], ["salle-manger", "Salle à manger", "sejour"], ["cuisine", "Cuisine", "cuisine"],
    ["chambre", "Chambre", "chambre"], ["sdb", "Salle de bain", "sdb"], ["salle-eau", "Salle d'eau", "sdb"], ["wc", "WC", "wc"],
    ["bureau", "Bureau", "bureau"], ["entree", "Entrée", "entree"], ["couloir", "Couloir, dégagement", "entree"], ["buanderie", "Buanderie", "buanderie"],
    ["cellier", "Cellier", "buanderie"], ["dressing", "Dressing", "autre"], ["placard", "Placard", "autre"], ["garage", "Garage", "garage"],
    ["atelier", "Atelier", "garage"], ["cave", "Cave", "garage"], ["combles", "Combles", "autre"], ["escalier", "Cage d'escalier", "entree"],
    ["exterieur", "Extérieur (terrasse, jardin)", "exterieur"], ["autre", "Pièce personnalisée", "autre"]
  ];
  function usageDe(p) { return p.usage || p.type || "autre"; }
  function nomUsage(u) { for (var i = 0; i < USAGES.length; i++) if (USAGES[i][0] === u) return USAGES[i][1]; return Lg() ? Lg().nomDuType(u) : "Pièce"; }
  // Donner un usage : le type de base suit ; le nom aussi, tant que la personne ne l'a pas choisi.
  function choisirUsage(l, p, u) {
    var x = USAGES.filter(function (k) { return k[0] === u; })[0] || ["autre", "Pièce", "autre"];
    var ancien = p.usage || p.type;
    if (ancien === x[0] && p.usage && !p.aNommer) return;   // même usage : on ne renomme pas
    p.usage = x[0]; p.type = x[2];
    if (p.aNommer || !p.nom || p.nom === nomUsage(ancien).split(" (")[0] || /^(Pièce|Chambre|Salle de bain|Salle d'eau|WC|Bureau|Placard|Dressing) \d+$/.test(p.nom)) {
      var nom = x[0] === "autre" ? "Pièce" : x[1].split(" (")[0], meme = l.pieces.filter(function (q) { return q !== p && q.derive && (q.nom === nom || q.nom.indexOf(nom + " ") === 0); }).length;
      p.nom = meme ? nom + " " + (meme + 1) : nom; delete p.aNommer;
    }
  }
  var TYPES_LOGEMENT = [["maison", "Maison"], ["appartement", "Appartement"], ["dependance", "Dépendance, annexe"], ["autre", "Autre"]];

  var compteur = 0;
  function nid(pre) { compteur++; return pre + Date.now().toString(36) + (compteur).toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function r1(v) { return Math.round(v * 10) / 10; }

  // ------------------------------------------------------------ le bâtiment
  function nouveauBati(o) {
    o = o || {};
    var B = { v: 1, nom: o.nom || "Mon logement", type: o.type || "maison", niveaux: [], noeuds: [], murs: [], ouvertures: [], elements: [],
      echelle: { approx: false, refs: 0 }, journal: [], ignores: [], orphelines: [], etat: "actuel" };
    return B;
  }
  function ajouterNiveau(B, o) {
    o = o || {};
    var ordres = B.niveaux.map(function (n) { return n.ordre; });
    var ordre = o.ordre != null ? o.ordre : ordres.length ? Math.max.apply(null, ordres) + 1 : 0;
    var sorte = o.sorte || (ordre === 0 ? "rdc" : ordre < 0 ? "sous-sol" : "etage");
    var n = { id: o.id || nid("n"), nom: o.nom || nomNiveau(ordre, sorte), ordre: ordre, sorte: sorte, hsp: o.hsp || (sorte === "combles" ? 230 : sorte === "cave" || sorte === "sous-sol" ? 220 : 250), plancher: o.plancher != null ? o.plancher : 20 };
    if (o.hspDefaut !== false && !o.hsp) n.hspDefaut = true;
    // un autre niveau a déjà cet ordre : au-dessus du sol on pousse vers le haut, en dessous vers le bas (le rez-de-chaussée garde le 0)
    if (ordres.indexOf(ordre) >= 0) B.niveaux.forEach(function (x) { if (ordre < 0 ? x.ordre <= ordre : x.ordre >= ordre) changerOrdre(x, x.ordre + (ordre < 0 ? -1 : 1)); });
    B.niveaux.push(n);
    return n;
  }
  // Le nom et la sorte donnés d'office suivent la place du niveau ; un nom choisi par la personne reste.
  function changerOrdre(n, ordre) {
    var auto = n.nom === nomNiveau(n.ordre, n.sorte), sorte = function (o) { return o === 0 ? "rdc" : o < 0 ? "sous-sol" : "etage"; };
    if (auto && n.sorte === sorte(n.ordre)) n.sorte = sorte(ordre);
    n.ordre = ordre; if (auto) n.nom = nomNiveau(ordre, n.sorte);
  }
  function nomNiveau(ordre, sorte) {
    if (sorte && sorte !== "rdc" && sorte !== "etage" && !(sorte === "sous-sol" && ordre < 0)) return SORTES_NIVEAU[sorte];
    if (ordre === 0) return "Rez-de-chaussée";
    if (ordre < 0) return ordre === -1 ? "Sous-sol" : "Sous-sol " + (-ordre);
    return ordre === 1 ? "1er étage" : ordre + "e étage";
  }
  function niveaux(B) { return B.niveaux.slice().sort(function (a, b) { return a.ordre - b.ordre; }); }
  function niveau(B, id) { for (var i = 0; i < B.niveaux.length; i++) if (B.niveaux[i].id === id) return B.niveaux[i]; return null; }
  // Hauteur du sol fini de chaque niveau (cm) : le rez-de-chaussée (ou le plus bas au-dessus du sol) est à 0 ;
  // au-dessus, on ajoute la hauteur sous plafond du niveau et l'épaisseur du plancher suivant.
  function altitudes(B) {
    var ns = niveaux(B), z = {}, i0 = 0, best = 1e9;
    ns.forEach(function (n, i) { var s = n.ordre >= 0 ? n.ordre : 100 - n.ordre; if (s < best) { best = s; i0 = i; } });
    if (!ns.length) return z;
    z[ns[i0].id] = 0;
    for (var i = i0 + 1; i < ns.length; i++) z[ns[i].id] = z[ns[i - 1].id] + ns[i - 1].hsp + ns[i].plancher;
    for (var j = i0 - 1; j >= 0; j--) z[ns[j].id] = z[ns[j + 1].id] - ns[j + 1].plancher - ns[j].hsp;
    return z;
  }
  function niveauAuDessus(B, id) { var ns = niveaux(B); for (var i = 0; i < ns.length; i++) if (ns[i].id === id) return ns[i + 1] || null; return null; }
  function niveauDessous(B, id) { var ns = niveaux(B); for (var i = 0; i < ns.length; i++) if (ns[i].id === id) return ns[i - 1] || null; return null; }

  // ------------------------------------------------------------ nœuds et murs
  function noeud(B, id) { for (var i = 0; i < B.noeuds.length; i++) if (B.noeuds[i].id === id) return B.noeuds[i]; return null; }
  function mur(B, id) { for (var i = 0; i < B.murs.length; i++) if (B.murs[i].id === id) return B.murs[i]; return null; }
  function ouverture(B, id) { for (var i = 0; i < B.ouvertures.length; i++) if (B.ouvertures[i].id === id) return B.ouvertures[i]; return null; }
  function element(B, id) { for (var i = 0; i < B.elements.length; i++) if (B.elements[i].id === id) return B.elements[i]; return null; }
  function mursDe(B, n) { return B.murs.filter(function (m) { return m.n === n; }); }
  function noeudsDe(B, n) { return B.noeuds.filter(function (q) { return q.n === n; }); }
  // Le nœud le plus proche à moins de tol, sinon un nouveau.
  function noeudEn(B, n, x, y, tol) {
    var best = null, d = tol == null ? 1.5 : tol;
    B.noeuds.forEach(function (q) { if (q.n !== n) return; var e = Math.hypot(q.x - x, q.y - y); if (e <= d) { d = e; best = q; } });
    if (best) return best;
    best = { id: nid("q"), n: n, x: r1(x), y: r1(y) }; B.noeuds.push(best);
    return best;
  }
  function geo(B, m) {
    var a = noeud(B, m.a), b = noeud(B, m.b); if (!a || !b) return null;
    var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1e-9;
    return { a: a, b: b, L: L, ux: dx / L, uy: dy / L, nx: -dy / L, ny: dx / L };   // n : à gauche de a→b (repère du calcul)
  }
  function epDe(m) { if (m.sorte === "limite") return 0; return m.ep != null ? m.ep : SORTES[m.sorte] ? SORTES[m.sorte].ep : 10; }
  function ajouterMur(B, n, a, b, o) {
    o = o || {};
    if (a.id === b.id) return null;
    var m = { id: o.id || nid("m"), n: n, a: a.id, b: b.id, sorte: o.sorte || "cloison", src: o.src || "saisie" };
    if (o.ep != null) m.ep = o.ep;
    m.porteur = o.porteur || (m.sorte === "porteur" ? "declare" : "inconnu");
    if (o.nature) m.nature = o.nature;
    if (o.epInconnue) m.epInconnue = true;
    B.murs.push(m);
    return m;
  }
  // Rang de « force » d'un mur, quand deux murs superposés fusionnent.
  var FORCE = { exterieur: 5, porteur: 4, cloison: 3, muret: 2, limite: 1 };

  function supprimerMur(B, id) {
    B.murs = B.murs.filter(function (m) { return m.id !== id; });
    B.ouvertures = B.ouvertures.filter(function (o) { return o.mur !== id; });
  }

  // Remise en ordre d'un niveau après une modification : nœuds confondus fusionnés, murs coupés là où ils se croisent
  // ou là où un nœud les touche, murs en double fusionnés (le plus « fort » reste), nœuds isolés retirés. Les
  // ouvertures suivent le morceau de mur qui les porte. Rien d'autre ne bouge.
  function normaliser(B, n) {
    // Une passe ne règle qu'un croisement : il en faut autant que de murs qui se touchent (six pièces : une quinzaine).
    for (var passe = 0, passes = 30 + 6 * mursDe(B, n).length; passe < passes; passe++) {
      var change = false;
      // 1. nœuds confondus (moins de 1,5 cm)
      var ns = noeudsDe(B, n), rempl = {};
      for (var i = 0; i < ns.length; i++) {
        if (rempl[ns[i].id]) continue;
        for (var j = i + 1; j < ns.length; j++) {
          if (rempl[ns[j].id]) continue;
          if (Math.hypot(ns[i].x - ns[j].x, ns[i].y - ns[j].y) < 1.5) { rempl[ns[j].id] = ns[i].id; change = true; }
        }
      }
      if (Object.keys(rempl).length) {
        B.murs.forEach(function (m) { if (rempl[m.a]) m.a = rempl[m.a]; if (rempl[m.b]) m.b = rempl[m.b]; });
        B.noeuds = B.noeuds.filter(function (q) { return !rempl[q.id]; });
      }
      // 2. murs de longueur nulle
      var nuls = mursDe(B, n).filter(function (m) { return m.a === m.b; });
      nuls.forEach(function (m) { supprimerMur(B, m.id); change = true; });
      // 3. murs parallèles presque confondus (moins de 2,5 cm d'écart, qui se recouvrent) : alignés sur le plus long
      var ms = mursDe(B, n);
      for (i = 0; i < ms.length; i++) for (j = i + 1; j < ms.length; j++) {
        var g1 = geo(B, ms[i]), g2 = geo(B, ms[j]); if (!g1 || !g2) continue;
        if (Math.abs(g1.ux * g2.uy - g1.uy * g2.ux) > 0.01) continue;
        var d = Math.abs((g2.a.x - g1.a.x) * g1.nx + (g2.a.y - g1.a.y) * g1.ny);
        if (d < 0.3 || d > 2.5) continue;
        var t0 = (g2.a.x - g1.a.x) * g1.ux + (g2.a.y - g1.a.y) * g1.uy, t1 = (g2.b.x - g1.a.x) * g1.ux + (g2.b.y - g1.a.y) * g1.uy;
        if (Math.min(Math.max(t0, t1), g1.L) - Math.max(Math.min(t0, t1), 0) < 2) continue;
        var court = g1.L >= g2.L ? g2 : g1, long = g1.L >= g2.L ? g1 : g2;
        [court.a, court.b].forEach(function (q) {
          var t = (q.x - long.a.x) * long.ux + (q.y - long.a.y) * long.uy;
          q.x = r1(long.a.x + long.ux * t); q.y = r1(long.a.y + long.uy * t);
        });
        change = true;
      }
      // 4. un nœud posé sur un mur (hors de ses bouts) le coupe en deux
      ms = mursDe(B, n); ns = noeudsDe(B, n);
      for (i = 0; i < ms.length && !change; i++) {
        var g = geo(B, ms[i]); if (!g) continue;
        for (j = 0; j < ns.length; j++) {
          var q = ns[j]; if (q.id === ms[i].a || q.id === ms[i].b) continue;
          var t = (q.x - g.a.x) * g.ux + (q.y - g.a.y) * g.uy;
          if (t < 1 || t > g.L - 1) continue;
          if (Math.abs((q.x - g.a.x) * g.nx + (q.y - g.a.y) * g.ny) > 1.5) continue;
          couper(B, ms[i], q, t); change = true; break;
        }
      }
      if (change) continue;
      // 5. deux murs qui se croisent : un nœud au croisement
      ms = mursDe(B, n);
      for (i = 0; i < ms.length && !change; i++) for (j = i + 1; j < ms.length && !change; j++) {
        var A = geo(B, ms[i]), C = geo(B, ms[j]); if (!A || !C) continue;
        if (ms[i].a === ms[j].a || ms[i].a === ms[j].b || ms[i].b === ms[j].a || ms[i].b === ms[j].b) continue;
        var den = A.ux * C.uy - A.uy * C.ux; if (Math.abs(den) < 1e-6) continue;
        var wx = C.a.x - A.a.x, wy = C.a.y - A.a.y;
        var ta = (wx * C.uy - wy * C.ux) / den, tc = (wx * A.uy - wy * A.ux) / den;
        if (ta > 1 && ta < A.L - 1 && tc > 1 && tc < C.L - 1) {
          var nq = { id: nid("q"), n: n, x: r1(A.a.x + A.ux * ta), y: r1(A.a.y + A.uy * ta) };
          B.noeuds.push(nq); change = true;
        }
      }
      if (change) continue;
      // 6. murs en double (mêmes bouts)
      ms = mursDe(B, n);
      var vu = {};
      ms.forEach(function (m) {
        var k = m.a < m.b ? m.a + "|" + m.b : m.b + "|" + m.a;
        if (!vu[k]) { vu[k] = m; return; }
        var garde = vu[k], f1 = FORCE[garde.sorte] || 0, f2 = FORCE[m.sorte] || 0;
        if (f2 > f1) { garde.sorte = m.sorte; if (m.ep != null) garde.ep = m.ep; }
        else if (m.ep != null && (garde.ep == null || m.ep > garde.ep) && f2 === f1) garde.ep = m.ep;
        if (m.porteur === "confirme" || (m.porteur === "declare" && garde.porteur !== "confirme")) garde.porteur = m.porteur;
        if (m.nature && !garde.nature) garde.nature = m.nature;
        mesures(m).forEach(function (x) { poserMesure(garde, x.cote && garde.a !== m.a ? { v: x.v, int: x.int, cote: -x.cote, origine: x.origine } : x); });
        // ses ouvertures passent sur le mur gardé (dans son sens)
        var meme = garde.a === m.a;
        B.ouvertures.forEach(function (o) {
          if (o.mur !== m.id) return;
          o.mur = garde.id;
          if (!meme) { var L = longueurMur(B, garde); o.pos = Math.max(0, L - o.pos - o.larg); o.cote = -(o.cote || 1); o.charniere = o.charniere ? 0 : 1; }
        });
        B.murs.splice(B.murs.indexOf(m), 1); change = true;
      });
      if (change) continue;
      // 7. deux murs alignés qui se suivent, de même nature, sans autre mur à leur jonction : un seul mur
      //    (sauf si l'utilisateur a coupé ce mur exprès : nœud « garde »)
      ms = mursDe(B, n);
      var deg = {}; ms.forEach(function (m) { (deg[m.a] = deg[m.a] || []).push(m); (deg[m.b] = deg[m.b] || []).push(m); });
      Object.keys(deg).some(function (k) {
        var l2 = deg[k], q = noeud(B, k); if (l2.length !== 2 || !q || q.garde) return false;
        var w1 = l2[0], w2 = l2[1], g1 = geo(B, w1), g2 = geo(B, w2); if (!g1 || !g2 || w1 === w2) return false;
        if (Math.abs(g1.ux * g2.uy - g1.uy * g2.ux) > 1e-3) return false;
        if (w1.sorte !== w2.sorte || epDe(w1) !== epDe(w2) || (w1.porteur || "") !== (w2.porteur || "") || (w1.nature || "") !== (w2.nature || "") || !!w1.epInconnue !== !!w2.epInconnue) return false;
        if (w1.a === k) inverser(B, w1);
        if (w2.b === k) inverser(B, w2);
        var L1 = longueurMur(B, w1);
        B.ouvertures.forEach(function (o) { if (o.mur === w2.id) { o.mur = w1.id; o.pos = r1(o.pos + L1); } });
        w1.b = w2.b; oublierMesures(w1);
        B.murs.splice(B.murs.indexOf(w2), 1);
        B.noeuds.splice(B.noeuds.indexOf(q), 1);   // sinon il recouperait aussitôt le mur
        change = true; return true;
      });
      if (!change) break;
    }
    // 8. nœuds isolés
    var servis = {}; B.murs.forEach(function (m) { servis[m.a] = 1; servis[m.b] = 1; });
    B.noeuds = B.noeuds.filter(function (q) { return q.n !== n || servis[q.id]; });
    // 8. ouvertures sorties de leur mur : ramenées dedans
    B.ouvertures = B.ouvertures.filter(function (o) { return mur(B, o.mur); });
    B.ouvertures.forEach(function (o) {
      var L = longueurMur(B, mur(B, o.mur));
      if (o.larg > L) o.larg = Math.max(20, Math.round(L - 2));
      o.pos = Math.max(0, Math.min(L - o.larg, o.pos));
    });
  }
  function longueurMur(B, m) { var g = geo(B, m); return g ? g.L : 0; }
  // Retourner le sens d'un mur (a ↔ b) sans rien changer à ce qu'il porte.
  function inverser(B, m) {
    var L = longueurMur(B, m), t = m.a; m.a = m.b; m.b = t;
    B.ouvertures.forEach(function (o) { if (o.mur !== m.id) return; o.pos = r1(Math.max(0, L - o.pos - o.larg)); o.cote = -(o.cote || 1); o.charniere = o.charniere ? 0 : 1; });
    mesures(m).forEach(function (x) { if (x.cote) x.cote = -x.cote; });
  }
  // Coupe un mur au nœud q (à la distance t de son départ) ; les ouvertures vont sur le morceau qui les porte.
  function couper(B, m, q, t) {
    var m2 = clone(m); m2.id = nid("m"); m2.a = q.id; m.b = q.id;
    oublierMesures(m); oublierMesures(m2);
    B.murs.push(m2);
    B.ouvertures.forEach(function (o) {
      if (o.mur !== m.id) return;
      var c = o.pos + o.larg / 2;
      if (c > t) { o.mur = m2.id; o.pos = Math.max(0, o.pos - t); }
      else o.pos = Math.min(o.pos, Math.max(0, t - o.larg));
    });
    return m2;
  }
  // Points d'ancrage : un nœud gardé posé sur un mur, pour le plier ou le déformer.
  function ancrer(B, m, x, y) {
    var g = geo(B, m); if (!g) return null;
    var t = (x - g.a.x) * g.ux + (y - g.a.y) * g.uy;
    if (t < 5 || t > g.L - 5) return null;   // trop près d'un bout : le bout sert déjà de point
    var q = { id: nid("q"), n: m.n, x: r1(g.a.x + g.ux * t), y: r1(g.a.y + g.uy * t), garde: true };
    B.noeuds.push(q);
    couper(B, m, q, t);
    return q;
  }
  function mursAuNoeud(B, id) { return B.murs.filter(function (m) { return m.a === id || m.b === id; }); }
  // Détacher le bout d'un mur : il reçoit son propre nœud, au même endroit ; les autres murs restent sur l'ancien.
  function detacher(B, mId, qId) {
    var m = mur(B, mId), q = noeud(B, qId); if (!m || !q || (m.a !== qId && m.b !== qId)) return null;
    if (mursAuNoeud(B, qId).length < 2) return q;   // rien d'autre n'y tient
    var nq = { id: nid("q"), n: q.n, x: q.x, y: q.y };
    B.noeuds.push(nq);
    if (m.a === qId) m.a = nq.id; else m.b = nq.id;
    return nq;
  }
  // Retirer un point d'ancrage entre deux murs : il revient sur la droite de leurs autres bouts, puis les deux murs
  // n'en font plus qu'un s'ils sont de même nature (normaliser).
  function retirerAncrage(l, qId) {
    var B = l.bati, q = noeud(B, qId); if (!q) return false;
    var ms = mursAuNoeud(B, qId); if (ms.length !== 2) return false;
    var o1 = noeud(B, ms[0].a === qId ? ms[0].b : ms[0].a), o2 = noeud(B, ms[1].a === qId ? ms[1].b : ms[1].a); if (!o1 || !o2) return false;
    var dx = o2.x - o1.x, dy = o2.y - o1.y, L = Math.hypot(dx, dy) || 1, t = ((q.x - o1.x) * dx + (q.y - o1.y) * dy) / L;
    t = Math.max(1, Math.min(L - 1, t));
    deplacerNoeud(l, qId, o1.x + dx / L * t, o1.y + dy / L * t);
    delete q.garde;
    normaliser(B, q.n);
    return true;
  }
  function couperAuMilieu(B, m) {
    var g = geo(B, m); if (!g) return null;
    var q = { id: nid("q"), n: m.n, x: r1(g.a.x + g.ux * g.L / 2), y: r1(g.a.y + g.uy * g.L / 2), garde: true };
    B.noeuds.push(q);
    couper(B, m, q, g.L / 2);
    return q;
  }

  // ------------------------------------------------------------ les espaces fermés (les pièces)
  // On parcourt les murs comme un graphe plan : chaque mur a deux côtés ; à chaque nœud on tourne toujours du même
  // côté. Chaque tour fermé est un espace ; ceux d'aire positive sont les pièces, les autres sont le contour extérieur.
  function faces(B, n) {
    var ms = mursDe(B, n).filter(function (m) { return m.sorte !== "muret"; }), sortants = {}, nds = {};
    ms.forEach(function (m) {
      var g = geo(B, m); if (!g || g.L < 0.5) return;
      nds[g.a.id] = g.a; nds[g.b.id] = g.b;
      (sortants[g.a.id] = sortants[g.a.id] || []).push({ de: g.a.id, vers: g.b.id, m: m, sens: 1, ang: Math.atan2(g.b.y - g.a.y, g.b.x - g.a.x) });
      (sortants[g.b.id] = sortants[g.b.id] || []).push({ de: g.b.id, vers: g.a.id, m: m, sens: -1, ang: Math.atan2(g.a.y - g.b.y, g.a.x - g.b.x) });
    });
    Object.keys(sortants).forEach(function (k) { sortants[k].sort(function (a, b) { return a.ang - b.ang; }); });
    var vu = [], r = [];
    function cle(h) { return h.m.id + (h.sens > 0 ? "+" : "-"); }
    var marques = {};
    Object.keys(sortants).forEach(function (k) {
      sortants[k].forEach(function (h0) {
        if (marques[cle(h0)]) return;
        var tour = [], h = h0, garde = 0;
        while (h && !marques[cle(h)] && garde++ < 5000) {
          marques[cle(h)] = true; tour.push(h);
          var l = sortants[h.vers], idx = -1;
          for (var i = 0; i < l.length; i++) if (l[i].m === h.m && l[i].vers === h.de) { idx = i; break; }
          h = l[(idx - 1 + l.length) % l.length];
        }
        var pts = tour.map(function (x) { return nds[x.de]; }), s = 0;
        for (var i2 = 0; i2 < pts.length; i2++) { var a = pts[i2], b = pts[(i2 + 1) % pts.length]; s += a.x * b.y - b.x * a.y; }
        r.push({ tour: tour, pts: pts, aire: s / 2 });
      });
    });
    vu = r;
    // les côtés de chaque mur : dans quel tour ?
    var cote = {};
    vu.forEach(function (f, i) { f.tour.forEach(function (h) { cote[cle(h)] = i; }); });
    vu.forEach(function (f) {
      f.tour.forEach(function (h) { h.autre = cote[h.m.id + (h.sens > 0 ? "-" : "+")]; h.face = f; });
    });
    return { toutes: vu, cote: cote };
  }

  // Le contour intérieur d'une pièce : chaque mur recule de sa demi-épaisseur (d'une épaisseur entière quand il n'y a
  // pas de pièce de l'autre côté : c'est un mur de façade ou qui donne sur un vide). Les murs alignés qui se suivent
  // forment un seul côté de la pièce.
  function contourInterieur(B, f, estPiece) {
    var s = f.aire > 0 ? 1 : -1, tour = f.tour.slice();
    // retirer les allers-retours (murs qui s'arrêtent dans la pièce)
    var libres = [];
    var change = true;
    while (change && tour.length > 2) {
      change = false;
      for (var i = 0; i < tour.length; i++) {
        var h = tour[i], k = tour[(i + 1) % tour.length];
        if (h.m === k.m) { libres.push(h.m); tour.splice(i, 1); tour.splice(i < tour.length ? i : 0, 1); change = true; break; }
      }
    }
    if (tour.length < 3) return null;
    // groupes de murs alignés de même retrait
    var cotes = tour.map(function (h) {
      var g = geo(B, h.m), dx = g.ux * h.sens, dy = g.uy * h.sens, ep = epDe(h.m);
      var autrePiece = h.autre != null && estPiece(h.autre);
      var retrait = h.m.sorte === "limite" ? 0 : autrePiece ? ep / 2 : ep / 2;   // l'axe est au milieu du mur
      var epCote = h.m.sorte === "limite" ? 0 : autrePiece ? ep / 2 : ep;        // ce que cette pièce construit en 3D
      var p0 = h.sens > 0 ? g.a : g.b;
      return { h: h, ux: dx, uy: dy, nx: -dy * s, ny: dx * s, o: retrait, ep: epCote, p: p0, murs: [h.m.id], ouvert: h.m.sorte === "limite", m: h.m };
    });
    var grp = [];
    cotes.forEach(function (c) {
      var d = grp[grp.length - 1];
      if (d && Math.abs(d.ux * c.uy - d.uy * c.ux) < 1e-4 && d.ux * c.ux + d.uy * c.uy > 0 && Math.abs(d.o - c.o) < 0.5 && Math.abs(d.ep - c.ep) < 0.5 && d.ouvert === c.ouvert) { d.murs.push(c.m.id); return; }
      grp.push(c);
    });
    if (grp.length > 1) {
      var a = grp[grp.length - 1], b = grp[0];
      if (Math.abs(a.ux * b.uy - a.uy * b.ux) < 1e-4 && a.ux * b.ux + a.uy * b.uy > 0 && Math.abs(a.o - b.o) < 0.5 && Math.abs(a.ep - b.ep) < 0.5 && a.ouvert === b.ouvert) {
        a.murs = a.murs.concat(b.murs); grp.shift(); grp[grp.length - 1] = a;
        // le départ du groupe fusionné est celui de a : rien à changer
      }
    }
    if (grp.length < 3) return null;
    var coins = [], cotesP = [];
    for (i = 0; i < grp.length; i++) {
      var c1 = grp[(i - 1 + grp.length) % grp.length], c2 = grp[i], P = c2.p;
      var A1 = [P.x + c1.nx * c1.o, P.y + c1.ny * c1.o], A2 = [P.x + c2.nx * c2.o, P.y + c2.ny * c2.o];
      var den = c1.ux * c2.uy - c1.uy * c2.ux;
      if (Math.abs(den) < 1e-4) {
        if (Math.abs(c1.o - c2.o) < 0.5) { coins.push({ x: A2[0], y: A2[1], de: i }); }
        else { coins.push({ x: A1[0], y: A1[1], de: -1 }); coins.push({ x: A2[0], y: A2[1], de: i }); }
        continue;
      }
      var t = ((A2[0] - A1[0]) * c2.uy - (A2[1] - A1[1]) * c2.ux) / den, X = A1[0] + c1.ux * t, Y = A1[1] + c1.uy * t;
      if (Math.hypot(X - P.x, Y - P.y) > 6 * Math.max(c1.o, c2.o, 5)) { coins.push({ x: A1[0], y: A1[1], de: -1 }); coins.push({ x: A2[0], y: A2[1], de: i }); }
      else coins.push({ x: X, y: Y, de: i });
    }
    // côté j de la pièce : du coin j au coin j+1 ; il porte le groupe g du coin j (ou un petit retour sans mur)
    var murs = coins.map(function (cn) { return cn.de >= 0 ? grp[cn.de] : null; });
    return { coins: coins.map(function (q) { return { x: r1(q.x), y: r1(q.y) }; }), cotes: murs, libres: libres };
  }

  function dedansPts(pts, x, y) {
    var ok = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      if ((pts[i].y > y) !== (pts[j].y > y) && x < (pts[j].x - pts[i].x) * (y - pts[i].y) / (pts[j].y - pts[i].y) + pts[i].x) ok = !ok;
    }
    return ok;
  }
  function aireP(pts) { var s = 0; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; s += a.x * b.y - b.x * a.y; } return s / 2; }
  function perimetreP(pts) { return pts.reduce(function (s, a, i) { var b = pts[(i + 1) % pts.length]; return s + Math.hypot(b.x - a.x, b.y - a.y); }, 0); }
  // Un point bien à l'intérieur d'un polygone (pour la graine) : le milieu de la plus large traversée horizontale.
  function pointInterieur(pts) {
    var cx = 0, cy = 0; pts.forEach(function (q) { cx += q.x; cy += q.y; }); cx /= pts.length; cy /= pts.length;
    var y0 = Math.min.apply(null, pts.map(function (q) { return q.y; })), y1 = Math.max.apply(null, pts.map(function (q) { return q.y; }));
    var best = null;
    for (var k = 1; k < 12; k++) {
      var y = y0 + (y1 - y0) * k / 12, xs = [];
      for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) xs.push(a.x + (y - a.y) / (b.y - a.y) * (b.x - a.x)); }
      xs.sort(function (a, b) { return a - b; });
      for (var j = 0; j + 1 < xs.length; j += 2) {
        var w = xs[j + 1] - xs[j], h = Math.min(y - y0, y1 - y) * 2, sc = Math.min(w, h * 1.5);
        if (!best || sc > best.s) best = { s: sc, x: (xs[j] + xs[j + 1]) / 2, y: y };
      }
    }
    if (dedansPts(pts, cx, cy) && best && best.s < 1e9) {
      // le centre de gravité s'il est bien dedans (loin des bords), sinon la plus large traversée
      var dmin = 1e9;
      for (var i2 = 0; i2 < pts.length; i2++) { var p = pts[i2], q = pts[(i2 + 1) % pts.length]; dmin = Math.min(dmin, distSeg(cx, cy, p, q)); }
      if (dmin * 2 >= best.s * 0.6) return { x: r1(cx), y: r1(cy) };
    }
    return best ? { x: r1(best.x), y: r1(best.y) } : { x: r1(cx), y: r1(cy) };
  }
  function distBord(pts, q) { var d = 1e9; for (var i = 0; i < pts.length; i++) d = Math.min(d, distSeg(q.x, q.y, pts[i], pts[(i + 1) % pts.length])); return d; }
  function distSeg(x, y, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? ((x - a.x) * dx + (y - a.y) * dy) / l : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
  }

  // ------------------------------------------------------------ des murs aux pièces (l.pieces)
  var LEG = { baie: "porte-fenetre" };
  function deriver(l) {
    var B = l.bati; if (!B) return l;
    var L = Lg(), alt = altitudes(B);
    var libres = l.pieces.filter(function (p) { return !p.derive; });
    var actives = l.pieces.filter(function (p) { return p.derive; });
    var orph = (B.orphelines || []).filter(function (p) { return p && p.graine; });
    var prises = [], nouvelles = [];
    var ns = niveaux(B);
    ns.forEach(function (N, iN) {
      if (N.echelle && !mursDe(B, N.id).some(function (m) { return m.src === "croquis"; })) delete N.echelle;   // vidé ou scanné depuis : ce n'est plus un croquis
      var F = faces(B, N.id), pieces = F.toutes.filter(function (f) { return f.aire > 500; });   // au moins 0,05 m²
      var estPiece = function (i) { return F.toutes[i] && F.toutes[i].aire > 500; };
      // trous : un contour extérieur (aire négative) logé dans une pièce d'un autre bloc
      var dehors = F.toutes.filter(function (f) { return f.aire < -500; });
      pieces.forEach(function (f) {
        var cands = actives.concat(orph).filter(function (p) { return p.n === N.id && prises.indexOf(p) < 0 && p.graine && dedansPts(f.pts, p.graine.x, p.graine.y); });
        cands.sort(function (a, b) { return (b.derive && actives.indexOf(b) >= 0 ? 1 : 0) - (a.derive && actives.indexOf(a) >= 0 ? 1 : 0) || (b.aireNette || 0) - (a.aireNette || 0); });
        var p = cands[0], absorbees = cands.slice(1), C = contourInterieur(B, f, estPiece);
        if (!p && C && 2 * Math.abs(aireP(C.coins)) < 20 * perimetreP(C.coins)) return;   // moins de 20 cm de large : l'épaisseur d'un mur double, pas une pièce
        if (!p) { p = L.completer({ id: nid("p"), nom: "", type: "autre", derive: true, n: N.id, aNommer: true, src: "auto" }); }
        prises.push(p);
        absorbees.forEach(function (q) {
          prises.push(q);
          if (actives.indexOf(q) >= 0) {   // deux pièces devenues une (un mur retiré) : tout ce qu'elle contenait passe dans celle qui reste
            ["equipements", "meubles", "conduites"].forEach(function (k) { p[k] = (p[k] || []).concat(q[k] || []); q[k] = []; });
            p.fusion = (p.fusion || []).concat([q.nom]);
            q.absorbee = p.id;
          }
        });
        if (!C) return;
        p.derive = true; p.n = N.id; p.x = 0; p.y = 0;
        p.coins = C.coins; p.etage = N.ordre; p.z0 = alt[N.id] || 0; p.niveauNom = N.nom;
        var haut = niveauAuDessus(B, N.id);
        p.hauteur = p.hsp || N.hsp;
        if (p.type === "exterieur") p.hauteur = 0;   // dehors : ni plafond ni murs à construire
        else if (p.doubleHauteur && haut) p.hauteur = (p.hsp || N.hsp) + haut.plancher + haut.hsp;
        p.murIds = C.cotes.map(function (g) { return g ? g.murs.slice() : []; });
        p.epMurs = C.cotes.map(function (g) { return g ? r1(g.ep) : 0; });
        p.epTotaux = C.cotes.map(function (g) { return g && !g.ouvert ? r1(epDe(g.m)) : 0; });   // le mur entier (cadres de porte, appuis)
        p.ouverts = {}; C.cotes.forEach(function (g, i) { if (g && g.ouvert) p.ouverts[i] = true; });
        p.murs = {}; C.cotes.forEach(function (g, i) {
          if (!g) return;
          var m = g.m; p.murs[i] = m.nature || (m.sorte === "porteur" ? "plein" : "inconnu");
        });
        p.sortes = C.cotes.map(function (g) { return g ? g.m.sorte : "retour"; });
        p.porteurs = C.cotes.map(function (g) { return g ? g.m.porteur || "inconnu" : "non"; });
        // cotes mesurées ou tapées : gardées par mur
        p.cotes = p.cotes || { murs: {} }; p.cotes.murs = {};
        C.cotes.forEach(function (g, i) {
          if (!g || g.murs.length !== 1) return;
          var c0 = C.coins[i], c1 = C.coins[(i + 1) % C.coins.length], x = mesureDuCote(B, g.m, g.h.sens > 0 ? 1 : -1, Math.hypot(c1.x - c0.x, c1.y - c0.y));
          if (x && x.juste) p.cotes.murs[i] = x.origine === "photo" ? "estimee" : x.origine === "mesuree" ? "mesuree" : "saisie";
          else if (x && x.origine !== "photo") p.cotes.murs[i] = "ajustee";   // mesurée, mais le mur a changé depuis
        });
        p.mursLibres = C.libres.map(function (m) { var g = geo(B, m); return { id: m.id, a: { x: g.a.x, y: g.a.y }, b: { x: g.b.x, y: g.b.y }, ep: epDe(m), h: m.h || null }; });
        // murets de ce niveau dont le milieu est dans la pièce
        mursDe(B, N.id).forEach(function (m) {
          if (m.sorte !== "muret") return; var g = geo(B, m); if (!g) return;
          if (dedansPts(f.pts, (g.a.x + g.b.x) / 2, (g.a.y + g.b.y) / 2)) p.mursLibres.push({ id: m.id, a: { x: g.a.x, y: g.a.y }, b: { x: g.b.x, y: g.b.y }, ep: epDe(m), h: m.h || 110, muret: true });
        });
        // trous : un autre bloc posé dedans
        p.trous = dehors.filter(function (d) { return d.pts.length && d.pts.every(function (q) { return dedansPts(f.pts, q.x, q.y); }); }).map(function (d) { return d.pts.map(function (q) { return { x: q.x, y: q.y }; }); });
        // ouvertures : chaque ouverture d'un mur de la pièce, de son côté
        p.ouvertures = [];
        C.cotes.forEach(function (g, i) {
          if (!g) return;
          var c0 = C.coins[i], c1 = C.coins[(i + 1) % C.coins.length], ex = c1.x - c0.x, ey = c1.y - c0.y, Le = Math.hypot(ex, ey) || 1;
          g.murs.forEach(function (idm) {
            var m = mur(B, idm), gm = geo(B, m), sensPiece = 0;
            f.tour.forEach(function (h) { if (h.m.id === idm) sensPiece = h.sens; });
            B.ouvertures.forEach(function (o) {
              if (o.mur !== idm) return;
              var S = [gm.a.x + gm.ux * o.pos, gm.a.y + gm.uy * o.pos], E = [gm.a.x + gm.ux * (o.pos + o.larg), gm.a.y + gm.uy * (o.pos + o.larg)];
              var pS = ((S[0] - c0.x) * ex + (S[1] - c0.y) * ey) / Le, pE = ((E[0] - c0.x) * ex + (E[1] - c0.y) * ey) / Le;
              var debut = Math.min(pS, pE), fin = Math.max(pS, pE);
              var cotePiece = sensPiece > 0 ? 1 : -1;   // la pièce est à gauche du tour : côté +n si le tour suit a→b
              if (f.aire < 0) cotePiece = -cotePiece;
              var proprio = proprietaire(B, o, m, F, f, sensPiece);
              var q = { id: proprio ? o.id : o.id + "~", structure: o.id, mur: i, type: LEG[o.type] || o.type, pos: r1(Math.max(0, debut)), larg: r1(Math.min(Le, fin) - Math.max(0, debut)), haut: o.haut, allege: o.allege || 0 };
              if (o.type === "baie") q.baie = true;
              if (!proprio) q.emprunt = true;
              // charnière : au début ou à la fin du côté de la pièce
              var charA = !o.charniere;   // charnière côté a du mur
              var aDebut = (pS <= pE) === charA;
              if (!aDebut) q.charniere = "fin";
              if (o.src) q.src = o.src; if (o.conf) q.conf = o.conf;
              if (q.larg > 5) p.ouvertures.push(q);
            });
          });
        });
        // la graine reste où elle est tant qu'elle est bien dans la pièce (une pièce garde son identité quand on la
        // modifie ou qu'on la fusionne puis la recoupe) ; sinon on en prend une nouvelle
        if (!(p.graine && dedansPts(p.coins, p.graine.x, p.graine.y) && distBord(p.coins, p.graine) > 15)) p.graine = pointInterieur(p.coins);
        p.aireNette = Math.abs(aireP(p.coins)) - p.trous.reduce(function (s, t) { return s + Math.abs(aireP(t)); }, 0);
        delete p.absorbee;
        nouvelles.push(p);
      });
    });
    // une terrasse contre la maison : le mur, ses portes et ses fenêtres sont à la pièce de l'intérieur, en entier
    nouvelles.forEach(function (d) {
      if (d.type !== "exterieur") return;
      [].concat.apply([], d.murIds).forEach(function (id) {
        nouvelles.forEach(function (p) {
          if (p === d || p.type === "exterieur") return;
          p.murIds.forEach(function (ids, i) { if (ids.indexOf(id) >= 0) p.epMurs[i] = p.epTotaux[i]; });
          p.ouvertures.forEach(function (o) {
            var chez = o.emprunt && d.ouvertures.filter(function (x) { return x.id === o.structure; })[0]; if (!chez) return;
            chez.id += "~"; chez.emprunt = true; o.id = o.structure; delete o.emprunt;
          });
        });
      });
    });
    // pièces qui ne sont plus fermées : gardées à part, avec tout leur contenu (rien n'est perdu)
    var restantes = actives.concat(orph).filter(function (p) { return prises.indexOf(p) < 0 || (p.absorbee && nouvelles.indexOf(p) < 0); });
    B.orphelines = restantes.filter(function (p) { return (p.nom && !p.aNommer) || (p.equipements || []).length || (p.meubles || []).length; }).map(function (p) { p.orpheline = true; return p; });
    nouvelles.forEach(function (p) { delete p.orpheline; });
    // ce qui est posé dans une pièce mais se trouve maintenant dans une autre (cloison déplacée) : rangé dans la bonne
    ranger(nouvelles);
    nouvelles.forEach(function (p, i) { if (!p.nom) { p.nom = "Pièce " + (i + 1); p.aNommer = true; } });
    l.pieces = nouvelles.concat(libres);
    l.v = 2;
    return l;
  }
  // Qui « possède » l'ouverture (le côté où la porte s'ouvre, l'intérieur pour une fenêtre) ? L'autre côté la voit
  // comme un percement (emprunt), sans battant ni vitrage en double.
  function proprietaire(B, o, m, F, f, sensPiece) {
    var autre = null;
    f.tour.forEach(function (h) { if (h.m.id === m.id) autre = h.autre; });
    var autreEstPiece = autre != null && F.toutes[autre] && F.toutes[autre].aire > 500;
    if (!autreEstPiece) return true;
    // de quel côté du mur est cette pièce ? sensPiece > 0 : la pièce suit a→b ; elle est à gauche (n) si son aire est positive
    var cotePiece = (sensPiece > 0 ? 1 : -1) * (f.aire > 0 ? 1 : -1);
    return (o.cote || 1) === cotePiece;
  }
  function ranger(ps) {
    function chez(x, y, n) { for (var i = 0; i < ps.length; i++) if (ps[i].n === n && L0().dedans(ps[i], x, y)) return ps[i]; return null; }
    function L0() { return Lg(); }
    // un objet pile sur un mur (une prise, un interrupteur) : à la pièce dont le bord est le plus près (moins de 40 cm)
    function auBord(x, y, p) {
      var best = null;
      ps.forEach(function (q) {
        if (q.n !== p.n || !q.coins || q.coins.length < 3) return;
        var d = 1e9; q.coins.forEach(function (c, i) { var c2 = q.coins[(i + 1) % q.coins.length]; d = Math.min(d, distSeg(x, y, c, c2)); });
        if (d < 40 && (!best || d < best.d - 0.01)) best = { d: d, q: q };
      });
      return best && best.q;
    }
    ps.forEach(function (p) {
      ["equipements", "meubles"].forEach(function (k) {
        (p[k] || []).slice().forEach(function (e) {
          if (L0().dedans(p, e.x, e.y)) return;
          var q = chez(e.x, e.y, p.n) || auBord(e.x, e.y, p);
          if (q && q !== p) { p[k].splice(p[k].indexOf(e), 1); (q[k] = q[k] || []).push(e); }
        });
      });
    });
  }

  // Une page (agencement, ancien éditeur, relevé) a changé les ouvertures d'une pièce : on les reporte sur les murs.
  function remonter(l) {
    var B = l.bati; if (!B) return;
    var vus = {}, proprios = {};
    l.pieces.forEach(function (p) {
      if (!p.derive || !p.murIds) return;
      p.ouvertures.forEach(function (o) {
        if (o.emprunt) { vus[o.structure || o.id.replace(/~$/, "")] = true; return; }
        var sid = o.structure || o.id, s = ouverture(B, sid);
        var ids = p.murIds[o.mur] || [];
        var c0 = p.coins[o.mur], c1 = p.coins[(o.mur + 1) % p.coins.length]; if (!c0 || !c1) return;
        var ex = c1.x - c0.x, ey = c1.y - c0.y, Le = Math.hypot(ex, ey) || 1; ex /= Le; ey /= Le;
        var S = [c0.x + ex * o.pos, c0.y + ey * o.pos], E = [c0.x + ex * (o.pos + o.larg), c0.y + ey * (o.pos + o.larg)], M = [(S[0] + E[0]) / 2, (S[1] + E[1]) / 2];
        var cible = null, best = 1e9;
        ids.forEach(function (idm) {
          var m = mur(B, idm), g = m && geo(B, m); if (!g) return;
          var t = (M[0] - g.a.x) * g.ux + (M[1] - g.a.y) * g.uy, d = t < 0 ? -t : t > g.L ? t - g.L : 0;
          if (d < best) { best = d; cible = { m: m, g: g }; }
        });
        if (!cible) return;
        var g = cible.g, tS = (S[0] - g.a.x) * g.ux + (S[1] - g.a.y) * g.uy, tE = (E[0] - g.a.x) * g.ux + (E[1] - g.a.y) * g.uy;
        var pos = Math.max(0, Math.min(tS, tE)), larg = Math.abs(tE - tS);
        var cote = (ex * g.ux + ey * g.uy > 0 ? 1 : -1) * (aireP(p.coins) > 0 ? 1 : -1);
        var typ = o.baie ? "baie" : o.type;
        vus[sid] = true; proprios[sid] = p.id;
        if (!s) {
          B.ouvertures.push({ id: sid, mur: cible.m.id, type: typ, pos: r1(pos), larg: r1(larg), haut: o.haut, allege: o.allege || 0, cote: cote, charniere: 0, src: o.src || "saisie" });
          return;
        }
        // la pièce ne montre que ce qui est entre ses faces : tant qu'elle rend ce bout-là, le mur garde l'ouverture entière
        var q0 = (g.a.x + g.ux * s.pos - c0.x) * ex + (g.a.y + g.uy * s.pos - c0.y) * ey, q1 = q0 + (g.ux * ex + g.uy * ey) * s.larg;
        var vu0 = Math.max(0, Math.min(q0, q1)), vu1 = Math.min(Le, Math.max(q0, q1));
        var intacte = s.mur === cible.m.id && Math.abs(vu0 - o.pos) <= 0.6 && Math.abs(vu1 - vu0 - o.larg) <= 0.6;
        if (!intacte && (s.mur !== cible.m.id || Math.abs(s.pos - pos) > 0.6 || Math.abs(s.larg - larg) > 0.6)) { s.mur = cible.m.id; s.pos = r1(pos); s.larg = r1(larg); }
        if (s.haut !== o.haut) s.haut = o.haut;
        if ((s.allege || 0) !== (o.allege || 0)) s.allege = o.allege || 0;
        if ((LEG[s.type] || s.type) !== o.type || (s.type === "baie") !== !!o.baie) s.type = typ;
      });
    });
    // une ouverture retirée par une page (elle était dans la pièce qui la possède, elle n'y est plus)
    var avant = B.ouvertures.length;
    B.ouvertures = B.ouvertures.filter(function (o) { return vus[o.id] || !mur(B, o.mur) || !piecesAvecMur(l, o.mur).length; });
    return avant !== B.ouvertures.length;
  }
  // La place d'une ouverture sur un mur : entre les faces intérieures des murs voisins, pas jusqu'à leur axe.
  function placeSurMur(l, m) {
    var g = geo(l.bati, m), r = { min: 0, max: g.L };
    l.pieces.forEach(function (p) {
      if (p.derive) (p.murIds || []).forEach(function (ids, i) {
        if (ids.indexOf(m.id) < 0 || !p.coins[i]) return;
        var t = [p.coins[i], p.coins[(i + 1) % p.coins.length]].map(function (c) { return (c.x - g.a.x) * g.ux + (c.y - g.a.y) * g.uy; });
        r.min = Math.max(r.min, r1(Math.min(t[0], t[1]))); r.max = Math.min(r.max, r1(Math.max(t[0], t[1])));
      });
    });
    return r;
  }
  function piecesAvecMur(l, id) { return l.pieces.filter(function (p) { return p.derive && p.murIds && p.murIds.some(function (x) { return x.indexOf(id) >= 0; }); }); }

  // ------------------------------------------------------------ migration v1 → v2
  // Les pièces dessinées une à une deviennent un logement : deux bords de pièces face à face, à moins de 40 cm,
  // sont le même mur (son épaisseur est l'écart) ; les bords collés (écart nul) aussi, épaisseur à renseigner.
  // Les surfaces intérieures ne changent pas. Une pièce qu'on ne sait pas assembler reste telle quelle (« libre »).
  function decaler(p, dx, dy) {
    if (!dx && !dy) return;
    p.coins.forEach(function (c) { c.x += dx; c.y += dy; });
    (p.equipements || []).forEach(function (e) { e.x += dx; e.y += dy; });
    (p.meubles || []).forEach(function (m) { m.x += dx; m.y += dy; });
    (p.conduites || []).forEach(function (c) { c.pts.forEach(function (q) { q.x += dx; q.y += dy; }); });
  }
  // Les ouvertures d'une pièce dessinée seule, posées sur les murs du bâtiment (p.n, p.graine déjà donnés).
  function poserOuvertures(B, p) {
    (p.ouvertures || []).forEach(function (o) {
      var a = p.coins[o.mur], b = p.coins[(o.mur + 1) % p.coins.length]; if (!a || !b) return;
      var dx = b.x - a.x, dy = b.y - a.y, Lb = Math.hypot(dx, dy) || 1; dx /= Lb; dy /= Lb;
      var S = [a.x + dx * o.pos, a.y + dy * o.pos], E = [a.x + dx * (o.pos + o.larg), a.y + dy * (o.pos + o.larg)], M = [(S[0] + E[0]) / 2, (S[1] + E[1]) / 2];
      var cible = null, best = 1e9;
      mursDe(B, p.n).forEach(function (m) {
        var g = geo(B, m); if (!g || Math.abs(g.ux * dy - g.uy * dx) > 0.02) return;
        var t = (M[0] - g.a.x) * g.ux + (M[1] - g.a.y) * g.uy; if (t < -2 || t > g.L + 2) return;
        var d = Math.abs((M[0] - g.a.x) * g.nx + (M[1] - g.a.y) * g.ny);
        if (d < best && d < epDe(m) / 2 + 25) { best = d; cible = g; cible.m = m; }
      });
      if (!cible) return;
      var tS = (S[0] - cible.a.x) * cible.ux + (S[1] - cible.a.y) * cible.uy, tE = (E[0] - cible.a.x) * cible.ux + (E[1] - cible.a.y) * cible.uy;
      var pos = Math.max(0, Math.min(tS, tE)), larg = Math.abs(tE - tS);
      // la pièce est-elle à gauche (n) du mur ?
      var cote = (p.graine.x - cible.a.x) * cible.nx + (p.graine.y - cible.a.y) * cible.ny > 0 ? 1 : -1;
      var dejà = B.ouvertures.filter(function (x) { return x.mur === cible.m.id && x.type === o.type && Math.min(x.pos + x.larg, pos + larg) - Math.max(x.pos, pos) > Math.min(x.larg, larg) * 0.5; })[0];
      if (dejà) return;
      B.ouvertures.push({ id: o.id, mur: cible.m.id, type: o.type, pos: r1(pos), larg: r1(larg), haut: o.haut, allege: o.allege || 0, cote: cote, charniere: (tS <= tE) ? 0 : 1, src: "migration" });
    });
  }
  // Ce qu'on savait de la longueur d'un côté (mesurée, tapée, sur photo) passe sur son mur.
  function garderLaCote(p, i, m, g, long) {
    var o = p.cotes && p.cotes.murs && p.cotes.murs[i], origine = { mesuree: "mesuree", saisie: "saisie", estimee: "photo" }[o];
    if (m && origine) poserMesure(m, { v: r1(g.L), int: r1(long), cote: aireP(p.coins) > 0 ? 1 : -1, origine: origine });
  }
  // Une pièce créée seule (Agencer, relevé en photos, ancien éditeur) alors que la maison est déjà assemblée : elle
  // reçoit ses murs, à côté du reste. Rien de ce qui existe ne bouge ; ses cotes intérieures et son contenu restent.
  function joindre(l, p) {
    var B = l.bati, avant = JSON.stringify(p), etat = JSON.stringify(B), autres = l.pieces.length, k = l.pieces.indexOf(p);
    var N = B.niveaux.filter(function (n) { return p.etage === 9 ? n.sorte === "combles" : n.ordre === (p.etage || 0); })[0] ||
      ajouterNiveau(B, p.etage === 9 ? { sorte: "combles", hsp: p.hauteur } : { ordre: p.etage || 0, hsp: p.hauteur });
    var b = Lg().bornes(p), nds = noeudsDe(B, N.id), dx = p.x || 0, dy = p.y || 0;
    if (nds.length) {   // un mètre à droite du plan : la place exacte, c'est la personne qui la connaît
      dx = Math.max.apply(null, nds.map(function (q) { return q.x; })) + 100 - b.x0;
      dy = Math.min.apply(null, nds.map(function (q) { return q.y; })) - b.y0;
    }
    decaler(p, r1(dx), r1(dy)); p.x = 0; p.y = 0;
    p.derive = true; p.n = N.id; p.graine = pointInterieur(p.coins); p.src = p.src || "saisie"; if (nds.length) p.aPart = true;
    if (p.hauteur && p.hauteur !== N.hsp) p.hsp = p.hauteur;
    var murs = p.coins.map(function (a, i) {
      var c = p.coins[(i + 1) % p.coins.length], q1 = noeudEn(B, N.id, a.x, a.y, 0.1), q2 = noeudEn(B, N.id, c.x, c.y, 0.1), nature = p.murs && p.murs[i];
      return ajouterMur(B, N.id, q1, q2, { sorte: "exterieur", src: p.src, ep: 0, epInconnue: true, nature: nature && nature !== "inconnu" ? nature : null });
    });
    normaliser(B, N.id);
    murs.forEach(function (m, i) { var g = m && mur(B, m.id) && geo(B, m); if (g) garderLaCote(p, i, m, g, longCote(p, i)); });
    poserOuvertures(B, p);
    deriver(l);
    if (l.pieces.indexOf(p) >= 0 && l.pieces.length === autres) return true;
    // une forme qui se croise n'a pas d'espace fermé : la pièce et la maison restent comme avant
    l.bati = JSON.parse(etat); l.pieces = l.pieces.filter(function (q) { return q !== p; });
    Object.keys(p).forEach(function (c) { delete p[c]; }); Object.assign(p, JSON.parse(avant)); l.pieces.splice(k, 0, p); deriver(l);
    return false;
  }
  // Refaire la forme d'une pièce (nouveau relevé) : ses murs s'en vont, elle redevient seule, puis joindreLibres la remet.
  // Impossible si elle partage un mur : ses voisines changeraient avec elle.
  function detacherPiece(l, p) {
    var ids = [].concat.apply([], p.murIds || []);
    if (!p.derive || ids.some(function (id) { return piecesAvecMur(l, id).length > 1; })) return false;
    ids.forEach(function (id) { supprimerMur(l.bati, id); }); normaliser(l.bati, p.n);
    ["derive", "n", "graine", "murIds", "aPart", "ouverts", "hsp"].forEach(function (c) { delete p[c]; });
    return true;
  }
  // Les murs des pièces `ps` d'un niveau, dessinées une à une (seulement celles que `choisir` retient : les autres ont déjà les leurs).
  function poserLesMurs(B, N, ps, choisir) {
    var aPoser = choisir || function () { return true; };
    var bords = [];
    ps.forEach(function (p) {
      var s = aireP(p.coins) > 0 ? 1 : -1;
      p.coins.forEach(function (a, i) {
        var b = p.coins[(i + 1) % p.coins.length], dx = b.x - a.x, dy = b.y - a.y, Lb = Math.hypot(dx, dy); if (Lb < 1) return;
        bords.push({ p: p, i: i, a: a, b: b, ux: dx / Lb, uy: dy / Lb, L: Lb, ox: dy / Lb * s, oy: -dx / Lb * s });   // o : vers l'extérieur
      });
    });
    bords.forEach(function (e1) {
      var best = null;
      bords.forEach(function (e2) {
        if (e2.p === e1.p || e1.ux * e2.ux + e1.uy * e2.uy > -0.995) return;
        var d = (e2.a.x - e1.a.x) * e1.ox + (e2.a.y - e1.a.y) * e1.oy;
        if (d < -1 || d > 40) return;
        var t0 = (e2.a.x - e1.a.x) * e1.ux + (e2.a.y - e1.a.y) * e1.uy, t1 = (e2.b.x - e1.a.x) * e1.ux + (e2.b.y - e1.a.y) * e1.uy;
        var rec = Math.min(e1.L, Math.max(t0, t1)) - Math.max(0, Math.min(t0, t1));
        if (rec < 10) return;
        d = Math.max(0, d);   // la voisine la plus proche décide : jamais un mur posé dans une pièce
        if (!best || d < best.d - 0.5 || (d < best.d + 0.5 && rec > best.rec)) best = { rec: rec, d: d };
      });
      e1.ecart = best ? best.d : null; e1.dec = best ? best.d / 2 : 0;
    });
    // les coins : là où les axes des deux murs se coupent (sans quoi deux pièces écartées ne se fermeraient pas)
    ps.filter(aPoser).forEach(function (p) {
      var bp = bords.filter(function (e1) { return e1.p === p; });
      bp.forEach(function (e1, k) {
        var av = bp[(k + bp.length - 1) % bp.length], cr = av.ux * e1.uy - av.uy * e1.ux, x = e1.a.x + e1.ox * e1.dec, y = e1.a.y + e1.oy * e1.dec;
        var x0 = e1.a.x + av.ox * av.dec, y0 = e1.a.y + av.oy * av.dec;
        if (Math.abs(cr) > 0.05) { var t = ((x - x0) * e1.uy - (y - y0) * e1.ux) / cr; x = x0 = x0 + av.ux * t; y = y0 = y0 + av.uy * t; }
        e1.A = { x: x, y: y }; av.B = { x: x0, y: y0 };
      });
      // un mur droit dont un bout seulement touche une voisine : un petit retour relie les deux axes
      bp.forEach(function (e1, k) {
        var av = bp[(k + bp.length - 1) % bp.length]; if (Math.hypot(av.B.x - e1.A.x, av.B.y - e1.A.y) < 0.3) return;
        ajouterMur(B, N.id, noeudEn(B, N.id, av.B.x, av.B.y, 0.2), noeudEn(B, N.id, e1.A.x, e1.A.y, 0.2), { sorte: "exterieur", src: "migration", ep: 0, epInconnue: true });
      });
    });
    bords.filter(function (e1) { return aPoser(e1.p); }).forEach(function (e1) {
      var a = noeudEn(B, N.id, e1.A.x, e1.A.y, 2), b = noeudEn(B, N.id, e1.B.x, e1.B.y, 2);
      var nature = e1.p.murs && e1.p.murs[e1.i];
      var m = ajouterMur(B, N.id, a, b, { sorte: e1.ecart != null ? "cloison" : "exterieur", src: "migration", ep: e1.ecart != null && e1.ecart > 0.5 ? r1(e1.ecart) : 0, epInconnue: !(e1.ecart > 0.5), nature: nature && nature !== "inconnu" ? nature : null });
      if (m && !m.nature) delete m.nature;
      if (m) garderLaCote(e1.p, e1.i, m, geo(B, m), e1.L);
    });
    normaliser(B, N.id);
    ps.filter(aPoser).forEach(function (p) {
      p.derive = true; p.n = N.id; p.graine = pointInterieur(p.coins); p.src = p.src || "migration";
      if (p.hauteur && p.hauteur !== N.hsp) p.hsp = p.hauteur;
    });
  }
  // Un mur sans pièce de l'autre côté est une façade ; entre deux pièces, une cloison.
  function facades(B, N) {
    var F = faces(B, N.id);
    mursDe(B, N.id).forEach(function (m) {
      if (m.src !== "migration") return;
      var c1 = F.cote[m.id + "+"], c2 = F.cote[m.id + "-"];
      var p1 = c1 != null && F.toutes[c1].aire > 500, p2 = c2 != null && F.toutes[c2].aire > 500;
      if (p1 && p2 && m.sorte === "exterieur") m.sorte = "cloison";
      if (!(p1 && p2) && m.sorte === "cloison" && !(m.ep > 0)) m.sorte = "exterieur";
    });
  }
  function seule(p) { return !p.derive && p.type !== "exterieur" && p.coins && p.coins.length >= 3 && Math.abs(aireP(p.coins)) > 500; }
  // Jusqu'à la 1.23, assembler un ancien plan ratait quand deux pièces étaient écartées de 5 cm ou plus : elles restaient seules,
  // avec des murs qui ne se rejoignaient pas. On remplace ces murs, chaque pièce à sa place. Rien d'autre ne bouge, sinon on ne garde rien.
  function reassembler(l) {
    var L = Lg(), faites = 0;
    l.bati.niveaux.map(function (N) { return N.id; }).forEach(function (n) {
      var B = l.bati, N = B.niveaux.filter(function (x) { return x.id === n; })[0];
      var libres = l.pieces.filter(function (p) { return seule(p) && (p.etage === 9 ? N.sorte === "combles" : N.ordre === (p.etage || 0)); });
      var restes = mursDe(B, n).filter(function (m) {
        var g = geo(B, m); if (!g || m.src !== "migration" || piecesAvecMur(l, m.id).length) return false;
        return libres.some(function (p) {
          return p.coins.some(function (a, i) {
            var b = p.coins[(i + 1) % p.coins.length], ta = (a.x - g.a.x) * g.ux + (a.y - g.a.y) * g.uy, tb = (b.x - g.a.x) * g.ux + (b.y - g.a.y) * g.uy;
            var da = Math.abs((a.x - g.a.x) * g.nx + (a.y - g.a.y) * g.ny), db = Math.abs((b.x - g.a.x) * g.nx + (b.y - g.a.y) * g.ny);
            return da < 22 && db < 22 && Math.min(g.L, Math.max(ta, tb)) - Math.max(0, Math.min(ta, tb)) > g.L * 0.6;
          });
        });
      }).map(function (m) { return m.id; });
      if (!restes.length) return;
      function dire() { return l.pieces.filter(function (p) { return p.derive && libres.indexOf(p) < 0; }).map(function (p) { return p.id + Math.round(L.surfaceSol(p) * 10); }).sort().join(); }
      var avant = JSON.stringify([B, l.pieces]), nb = l.pieces.length, autres = dire();
      restes.forEach(function (id) { supprimerMur(B, id); });
      poserLesMurs(B, N, l.pieces.filter(function (p) { return p.derive && p.n === n; }).concat(libres), function (p) { return libres.indexOf(p) >= 0; });
      libres.forEach(function (p) { poserOuvertures(B, p); });
      facades(B, N); deriver(l);
      if (l.pieces.length === nb && dire() === autres && libres.every(function (p) { return l.pieces.indexOf(p) >= 0; })) { faites += libres.length; journal(B, "Pièces assemblées à leur place"); return; }
      avant = JSON.parse(avant); l.bati = avant[0]; l.pieces = avant[1];   // elles iront à côté du plan, sans leurs anciens murs
      restes.forEach(function (id) { supprimerMur(l.bati, id); }); normaliser(l.bati, n); deriver(l);
    });
    return faites;
  }
  function joindreLibres(l) {
    if (!l || !l.bati) return 0;
    var faites = reassembler(l);
    return faites + l.pieces.filter(seule)
      .filter(function (p) { var ok = joindre(l, p); if (ok) journal(l.bati, "« " + p.nom + " » ajoutée au plan"); return ok; }).length;
  }
  function migrer(l) {
    if (l.bati || !l.pieces.length) return { ok: false };
    var L = Lg(), B = nouveauBati({ nom: "Mon logement" });
    var etages = {};
    l.pieces.forEach(function (p) { if (p.type !== "exterieur") etages[p.etage || 0] = Math.max(etages[p.etage || 0] || 0, p.hauteur || 250); });
    var cles = Object.keys(etages).map(Number).filter(function (e) { return e !== 9; }).sort(function (a, b) { return a - b; });
    var parEtage = {};
    cles.forEach(function (e) { parEtage[e] = ajouterNiveau(B, { ordre: e, hsp: etages[e], hspDefaut: false }); });
    if (etages[9] != null) parEtage[9] = ajouterNiveau(B, { ordre: (cles.length ? cles[cles.length - 1] : 0) + 1, sorte: "combles", hsp: etages[9] });
    if (!B.niveaux.length) ajouterNiveau(B, { ordre: 0 });
    // contenu dans le repère de la maison
    l.pieces.forEach(function (p) { decaler(p, p.x || 0, p.y || 0); p.x = 0; p.y = 0; });
    var aMigrer = l.pieces.filter(function (p) { return p.type !== "exterieur" && p.coins && p.coins.length >= 3 && Math.abs(aireP(p.coins)) > 500; });
    // les bords, avec leur normale vers l'extérieur de la pièce
    cles.concat(etages[9] != null ? [9] : []).forEach(function (e) {
      poserLesMurs(B, parEtage[e], aMigrer.filter(function (p) { return (p.etage || 0) === e; }));
    });
    // ouvertures : sur le mur commun, du côté de la pièce d'origine ; une porte saisie dans les deux pièces n'en fait qu'une
    aMigrer.forEach(function (p) { poserOuvertures(B, p); });
    // l'extérieur : un mur sans pièce de l'autre côté est un mur de façade ; les autres restent des cloisons
    l.bati = B;
    l.v = 2;
    var avant = aMigrer.slice();
    deriver(l);
    // une pièce qui n'a pas trouvé son espace (forme qui se croise…) redevient libre, intacte
    avant.forEach(function (p) {
      if (l.pieces.indexOf(p) >= 0) return;
      p.derive = false; delete p.n; delete p.graine; delete p.orpheline;
      l.pieces.push(p);
    });
    B.orphelines = [];
    B.niveaux.forEach(function (N) { facades(B, N); });
    deriver(l);
    journal(B, "Pièces assemblées en un logement (ancien plan gardé dans l'historique)");
    return { ok: true, libres: l.pieces.filter(function (p) { return !p.derive && p.type !== "exterieur"; }).length };
  }

  // ------------------------------------------------------------ modifications de la géométrie
  // Ce qui est posé près d'un mur ou au-delà d'une ligne suit le mouvement : équipements, meubles, conduites, éléments.
  function contenus(l, n) {
    var r = [];
    l.pieces.forEach(function (p) {
      if (p.n !== n) return;
      (p.equipements || []).forEach(function (e) { r.push({ o: e, x: e.x, y: e.y, k: "e", prof: 0 }); });
      (p.meubles || []).forEach(function (m) { r.push({ o: m, x: m.x, y: m.y, k: "m", prof: (m.d || 0) / 2 }); });
      (p.conduites || []).forEach(function (c) { c.pts.forEach(function (q) { r.push({ o: q, x: q.x, y: q.y, k: "c", prof: 0 }); }); });
    });
    return r;
  }
  // Déplacer un mur parallèlement à lui-même de d (cm, vers sa gauche n). Ses deux nœuds bougent ; les murs qui y
  // arrivent s'allongent ou raccourcissent. Ce qui est collé au mur le suit.
  // Les ouvertures sont rangées par leur distance au bout a de leur mur. Quand des nœuds bougent, une porte doit
  // rester où elle est dans la maison (ou suivre son mur s'il se déplace) : on note leur milieu avant, on les remet après.
  function noterOuvertures(B, n) {
    return B.ouvertures.map(function (o) {
      var m = mur(B, o.mur), g = m && m.n === n && geo(B, m); if (!g) return null;
      var t = o.pos + o.larg / 2;
      return { o: o, x: g.a.x + g.ux * t, y: g.a.y + g.uy * t };
    }).filter(Boolean);
  }
  function reposerOuvertures(B, notes, f) {
    notes.forEach(function (c) {
      var m = mur(B, c.o.mur), g = m && geo(B, m); if (!g) return;
      var p = f ? f(c) : c, t = (p.x - g.a.x) * g.ux + (p.y - g.a.y) * g.uy;
      c.o.larg = Math.min(c.o.larg, Math.max(10, g.L - 2));
      c.o.pos = r1(Math.max(0, Math.min(g.L - c.o.larg, t - c.o.larg / 2)));
    });
  }
  function deplacerMur(l, id, d) {
    var B = l.bati, m = mur(B, id), g = geo(B, m); if (!g) return false;
    var dx = g.nx * d, dy = g.ny * d, ep = epDe(m);
    contenus(l, m.n).forEach(function (c) {
      var t = (c.x - g.a.x) * g.ux + (c.y - g.a.y) * g.uy, e = Math.abs((c.x - g.a.x) * g.nx + (c.y - g.a.y) * g.ny);
      if (t < -5 || t > g.L + 5) return;
      if (e <= ep / 2 + (c.k === "m" ? c.prof + 12 : 30)) { c.o.x = r1(c.o.x + dx); c.o.y = r1(c.o.y + dy); }
    });
    var notes = noterOuvertures(B, m.n);
    [g.a, g.b].forEach(function (q) { q.x = r1(q.x + dx); q.y = r1(q.y + dy); });
    reposerOuvertures(B, notes, function (c) { return c.o.mur === id ? { x: c.x + dx, y: c.y + dy } : c; });
    normaliser(B, m.n);
    return true;
  }
  // Les murs dans le prolongement exact d'un mur (même droite, reliés bout à bout, même sorte) : ce que l'on voit
  // comme « une » cloison, même coupée par un croisement.
  function ligneDe(B, id) {
    var m0 = mur(B, id), g0 = geo(B, m0); if (!g0) return [];
    var res = [m0], vus = {}; vus[m0.id] = 1;
    for (var k = 0; k < res.length; k++) {
      var m = res[k];
      [m.a, m.b].forEach(function (q) {
        mursDe(B, m.n).forEach(function (w) {
          if (vus[w.id] || (w.a !== q && w.b !== q) || w.sorte !== m0.sorte) return;
          var g = geo(B, w); if (!g || Math.abs(g.ux * g0.uy - g.uy * g0.ux) > 0.01) return;
          if (Math.abs((g.a.x - g0.a.x) * g0.nx + (g.a.y - g0.a.y) * g0.ny) > 1) return;
          vus[w.id] = 1; res.push(w);
        });
      });
    }
    return res;
  }
  // Déplacer toute la ligne d'un mur (voir ligneDe) parallèlement à elle-même.
  function deplacerLigne(l, id, d) {
    var B = l.bati, ms = ligneDe(B, id); if (!ms.length) return false;
    var g0 = geo(B, ms[0]), dx = g0.nx * d, dy = g0.ny * d, nds = {}, ep = epDe(ms[0]);
    var deja = [];
    ms.forEach(function (m) {
      var g = geo(B, m);
      contenus(l, m.n).forEach(function (c) {
        if (deja.indexOf(c.o) >= 0) return;
        var t = (c.x - g.a.x) * g.ux + (c.y - g.a.y) * g.uy, e = Math.abs((c.x - g.a.x) * g.nx + (c.y - g.a.y) * g.ny);
        if (t < -5 || t > g.L + 5) return;
        if (e <= ep / 2 + (c.k === "m" ? c.prof + 12 : 30)) { c.o.x = r1(c.o.x + dx); c.o.y = r1(c.o.y + dy); deja.push(c.o); }
      });
      nds[m.a] = 1; nds[m.b] = 1;
    });
    var notes = noterOuvertures(B, ms[0].n), ids = ms.map(function (m) { return m.id; });
    Object.keys(nds).forEach(function (k) { var q = noeud(B, k); q.x = r1(q.x + dx); q.y = r1(q.y + dy); });
    reposerOuvertures(B, notes, function (c) { return ids.indexOf(c.o.mur) >= 0 ? { x: c.x + dx, y: c.y + dy } : c; });
    normaliser(B, ms[0].n);
    return true;
  }
  function deplacerNoeud(l, id, x, y) {
    var B = l.bati, q = noeud(B, id); if (!q) return false;
    var notes = noterOuvertures(B, q.n);
    q.x = r1(x); q.y = r1(y);
    reposerOuvertures(B, notes);
    return true;
  }
  // Étirer le niveau le long d'une direction : tout ce qui est au-delà de la ligne de coupe avance de delta. C'est
  // ainsi qu'une cote change sans casser les angles : les murs qui traversent la coupe s'allongent, tous les autres
  // gardent leur longueur. sens : 1 = on pousse ce qui est après le bout b du mur, -1 = avant le bout a.
  function etirer(l, n, origine, ux, uy, delta, autresNiveaux) {
    var B = l.bati, ids = [n].concat(autresNiveaux || []);
    origine = { x: origine.x, y: origine.y };   // l'origine est souvent un nœud qui va bouger : on garde sa place de départ
    ids.forEach(function (nn) {
      var notes = noterOuvertures(B, nn);
      noeudsDe(B, nn).forEach(function (q) { if ((q.x - origine.x) * ux + (q.y - origine.y) * uy > -0.5) { q.x = r1(q.x + ux * delta); q.y = r1(q.y + uy * delta); } });
      // une ouverture au-delà de la coupe avance avec elle ; les autres restent où elles sont
      reposerOuvertures(B, notes, function (c) { return (c.x - origine.x) * ux + (c.y - origine.y) * uy > 0 ? { x: c.x + ux * delta, y: c.y + uy * delta } : c; });
      B.elements.forEach(function (e) { if (e.n === nn && (e.x - origine.x) * ux + (e.y - origine.y) * uy > 0) { e.x = r1(e.x + ux * delta); e.y = r1(e.y + uy * delta); } });
      contenus(l, nn).forEach(function (c) { if ((c.x - origine.x) * ux + (c.y - origine.y) * uy > 0) { c.o.x = r1(c.o.x + ux * delta); c.o.y = r1(c.o.y + uy * delta); } });
      normaliser(B, nn);
    });
  }
  // --- les cotes données : d'où elles viennent, et si elles valent encore
  // Un mur garde la cote donnée de chaque côté (m.mesure, m.mesure2) : v = longueur d'axe en axe, int = la longueur
  // intérieure tapée, cote = 1 ou -1 (le côté d'où elle est prise ; 0 : d'axe en axe, ou un plan enregistré avant cette règle),
  // origine = mesuree (au mètre), saisie (croquis), photo. Un mur qui bouge ensuite garde sa mesure : elle est « à revoir ».
  function mesures(m) { return [m.mesure, m.mesure2].filter(Boolean); }
  function oublierMesures(m) { delete m.mesure; delete m.mesure2; }
  function poserMesure(m, x) {
    var autre = mesures(m).filter(function (y) { return y.cote && x.cote && y.cote !== x.cote; })[0];
    oublierMesures(m); m.mesure = x; if (autre) m.mesure2 = autre;
  }
  function mesureDuCote(B, m, sens, long) {
    var g = geo(B, m), r = null; if (!g) return null;
    mesures(m).forEach(function (x) {
      if (x.cote && x.cote !== sens) return;
      var juste = x.cote && x.int != null ? Math.abs(x.int - long) < 1 : Math.abs(x.v - g.L) < 1 || (!x.cote && Math.abs(x.v - long) < 1);
      if (!r || juste) r = { origine: x.origine, dit: x.int, juste: juste };
    });
    return r;
  }
  // De quel côté du mur est la pièce, pour son côté i (comme dans deriver).
  function sensCote(B, p, i) {
    var g = geo(B, mur(B, p.murIds[i][0])), a = p.coins[i], b = p.coins[(i + 1) % p.coins.length];
    return ((b.x - a.x) * g.ux + (b.y - a.y) * g.uy > 0 ? 1 : -1) * (aireP(p.coins) > 0 ? 1 : -1);
  }
  function longCote(p, i) { var a = p.coins[i], b = p.coins[(i + 1) % p.coins.length]; return Math.hypot(b.x - a.x, b.y - a.y); }
  // Chaque côté de pièce fait d'un seul mur : { "mur:sens" : { piece, i, v, sure } } ; sure = mesurée ou tapée, et toujours juste.
  function longueursDesCotes(l) {
    var r = {};
    l.pieces.forEach(function (p) {
      if (p.derive && p.murIds) p.murIds.forEach(function (ids, i) {
        if (ids.length !== 1 || !p.coins[i]) return;
        r[ids[0] + ":" + sensCote(l.bati, p, i)] = { piece: p.nom, pid: p.id, i: i, v: longCote(p, i), sure: /^(mesuree|saisie)$/.test(p.cotes && p.cotes.murs[i] || "") };
      });
    });
    return r;
  }
  // Les cotes sûres qu'une modification change (celle qu'on tape mise à part).
  function cotesContredites(avant, l, id, cote) {
    var apres = longueursDesCotes(l);
    return Object.keys(avant).filter(function (k) {
      var x = avant[k], y = apres[k], ici = k.split(":")[0] === id && (!cote || +k.split(":")[1] === cote);
      return x.sure && y && !ici && Math.abs(x.v - y.v) >= 1;
    }).map(function (k) { var x = avant[k]; return { piece: x.piece, pid: x.pid, lettre: Lg().lettre(x.i), avant: Math.round(x.v), apres: Math.round(apres[k].v) }; });
  }
  // D'où vient la longueur d'un côté, pour la montrer : { nom, sur, quoi }. Rien n'est dit « mesuré » s'il ne l'est pas.
  function origineCote(l, p, i) {
    var o = p.cotes && p.cotes.murs && p.cotes.murs[i], ids = (p.murIds || [])[i] || [], m = ids.length ? mur(l.bati, ids[0]) : null, x;
    if (o === "mesuree") return { nom: "mesurée", sur: true };
    if (o === "saisie") return { nom: "tapée", sur: true };
    if (o === "estimee") return { nom: "≈ photo" };
    if (o === "ajustee") { x = mesureDuCote(l.bati, m, sensCote(l.bati, p, i), longCote(p, i)); return { nom: "à revoir", quoi: x && x.dit != null ? "tu avais donné " + Math.round(x.dit) + " cm" : "le mur a changé depuis ta mesure" }; }
    if (m && m.src === "scan") return { nom: "≈ scan" };
    if (echelleDe(l.bati, p.n).approx) return { nom: "≈ croquis" };
    // les autres côtés sont donnés : celui-ci est ce qui reste pour refermer la pièce
    return p.cotes && p.cotes.murs && Object.keys(p.cotes.murs).length ? { nom: "déduite" } : null;
  }

  // Donner sa vraie longueur à un mur (longueur d'axe en axe ; pour la longueur intérieure d'une pièce : coterCote).
  // Une cote déjà donnée ne change jamais en silence : sans o.forcer, rien ne bouge et les conflits sont rendus.
  // Rend { ok, touchees: [noms des pièces qui changent], conflits: [{ piece, lettre, avant, apres }] }.
  function coterMur(l, id, valeur, o) {
    o = o || {};
    var B = l.bati, m = mur(B, id), g = geo(B, m); if (!g || !(valeur > 10)) return { ok: false };
    var actuelle = o.actuelle != null ? o.actuelle : g.L, delta = valeur - actuelle, x = { v: r1(valeur), cote: o.cote || 0, origine: o.origine || "saisie" };
    if (o.int != null) x.int = r1(o.int);
    if (Math.abs(delta) < 0.5) { poserMesure(m, x); deriver(l); return { ok: true, touchees: [] }; }
    // quel bout pousser ? celui qui ne contredit aucune cote donnée, puis celui qui déplace le moins de nœuds (on peut l'imposer)
    var compte = function (orig, ux, uy) { return noeudsDe(B, m.n).filter(function (q) { return (q.x - orig.x) * ux + (q.y - orig.y) * uy > -0.5; }).length; };
    var nb = compte(g.b, g.ux, g.uy), na = compte(g.a, -g.ux, -g.uy);
    var sens = o.sens ? [o.sens > 0 ? 1 : -1] : nb <= na ? [1, -1] : [-1, 1];
    function pousser(ou, s) { var h = geo(ou.bati, mur(ou.bati, id)); etirer(ou, m.n, s > 0 ? h.b : h.a, h.ux * s, h.uy * s, delta, o.autres); }
    var avantCotes = longueursDesCotes(l), choix = { s: sens[0], conflits: [] };
    if (Object.keys(avantCotes).some(function (k) { return avantCotes[k].sure; })) {
      sens.map(function (s) { var c = clone(l); pousser(c, s); deriver(c); return { s: s, conflits: cotesContredites(avantCotes, c, id, x.cote) }; })
        .forEach(function (e, k) { if (!k || e.conflits.length < choix.conflits.length) choix = e; });
      if (choix.conflits.length && !o.forcer) return { ok: false, conflits: choix.conflits };
    }
    var avant = surfaces(l);
    pousser(l, choix.s);
    m = mur(B, id); if (m) poserMesure(m, x);
    deriver(l);
    var apres = surfaces(l), touchees = [];
    Object.keys(apres).forEach(function (k) { if (avant[k] != null && Math.abs(avant[k].s - apres[k].s) > 0.02) touchees.push(apres[k].nom); });
    return { ok: true, touchees: touchees };
  }
  // Donner la longueur intérieure du côté i d'une pièce, comme on la mesure. Même réponse que coterMur, avec en plus
  // biais : vrai si les deux cotes peuvent être justes (pièce pas tout à fait d'équerre) ; o.biais : l'appliquer ainsi.
  function coterCote(l, pid, i, v, o) {
    o = o || {};
    var B = l.bati, p = l.pieces.filter(function (q) { return q.id === pid; })[0], ids = p && p.murIds && p.murIds[i];
    if (!ids || ids.length !== 1 || !(v > 10)) return { ok: false };
    var id = ids[0], s = sensCote(B, p, i), long = longCote(p, i), opts = { cote: s, int: v, origine: o.origine || "mesuree", forcer: o.forcer };
    if (o.biais) return biaiser(l, pid, id, s, v, opts.origine);
    var r = coterMur(l, id, geo(B, mur(B, id)).L + v - long, opts);
    if (r.conflits) r.biais = Math.abs(v - long) <= 20 && biaiser(clone(l), pid, id, s, v, opts.origine).ok;
    // un mur voisin de travers : la longueur intérieure ne suit pas tout à fait l'axe, on rattrape
    for (var k = 0; r.ok && k < 3; k++) {
      var c = coteDe(l, pid, id, s); if (!c || Math.abs(c.v - v) < 0.3) break;
      coterMur(l, id, geo(B, mur(B, id)).L + v - c.v, { cote: s, int: v, origine: opts.origine, forcer: true });
    }
    return r;
  }
  function coteDe(l, pid, id, s) { var x = longueursDesCotes(l)[id + ":" + s]; return x && x.pid === pid ? x : null; }
  // Deux cotes justes qui ne se referment pas d'équerre : un seul coin avance, le mur voisin prend un léger biais.
  function biaiser(l, pid, id, s, v, origine) {
    var m = mur(l.bati, id), avant = longueursDesCotes(l), nb = l.pieces.length;
    function tenter(ou, bout) {
      for (var k = 0; k < 5; k++) {
        var c = coteDe(ou, pid, id, s), w = mur(ou.bati, id), g = geo(ou.bati, w); if (!c || !g) return false;
        var d = v - c.v; if (Math.abs(d) < 0.2) break;
        deplacerNoeud(ou, w[bout], g[bout].x + (bout === "b" ? 1 : -1) * g.ux * d, g[bout].y + (bout === "b" ? 1 : -1) * g.uy * d);
        deriver(ou);
      }
      w = mur(ou.bati, id); poserMesure(w, { v: r1(geo(ou.bati, w).L), int: r1(v), cote: s, origine: origine }); deriver(ou);
      c = coteDe(ou, pid, id, s);
      return !!c && Math.abs(c.v - v) < 1 && ou.pieces.length === nb && !cotesContredites(avant, ou, id, s).length;
    }
    var bout = ["b", "a"].sort(function (x, y) { return mursAuNoeud(l.bati, m[x]).length - mursAuNoeud(l.bati, m[y]).length; }).filter(function (b) { return tenter(clone(l), b); })[0];
    return bout ? { ok: tenter(l, bout), touchees: [] } : { ok: false };
  }
  function surfaces(l) { var r = {}; l.pieces.forEach(function (p) { if (p.derive) r[p.id] = { s: Lg().surfaceSol(p), nom: p.nom }; }); return r; }
  // L'échelle d'un niveau { approx, refs } : celle de tout le plan, ou la sienne s'il a été dessiné après, à côté d'un plan déjà juste.
  function echelleDe(B, n) { var N = niveau(B, n); return (N && N.echelle) || B.echelle || (B.echelle = { approx: false, refs: 0 }); }
  // Le premier croquis d'un niveau : sa mise à l'échelle ne doit pas toucher un autre niveau déjà mesuré.
  // cale : dessiné sur les murs d'un autre niveau (le calque).
  function echelleDuCroquis(B, n) {
    var N = niveau(B, n), autres = B.murs.filter(function (m) { return m.n !== n; }); delete N.echelle;
    if (autres.length && !echelleDe(B, n).approx) {
      var cales = noeudsDe(B, n).filter(function (q) { return autres.some(function (m) { var g = geo(B, m); return g && distSeg(q.x, q.y, g.a, g.b) < 1; }); });
      N.echelle = { approx: false, refs: 0, cale: cales.length > 1 };
    }
    return echelleDe(B, n);
  }
  // Cette première mesure (k : vraie longueur / longueur dessinée) met-elle le dessin à l'échelle ? Pas s'il est calé sur le
  // niveau d'à côté et que la mesure le confirme : seul le mur mesuré bouge, les façades restent l'une sur l'autre.
  function metALEchelle(E, k) { return !E.refs && !(E.cale && Math.abs(k - 1) < 0.15); }
  // … et faut-il ne mettre que ce niveau à l'échelle ? (il a la sienne, ou un autre niveau est déjà mesuré)
  function seulALEchelle(B, n) { return !!(niveau(B, n) || {}).echelle || B.murs.some(function (m) { return m.n !== n && (m.mesure || m.src === "scan"); }); }
  // Mettre tout un plan, ou le niveau n, à l'échelle (croquis sans cotes : la première mesure donne l'échelle).
  function mettreAEchelle(l, k, n) {
    var B = l.bati, ids = n ? [n] : B.niveaux.map(function (x) { return x.id; });
    // autour du coin haut-gauche du plan : les coordonnées restent lisibles (le dessin part de 0)
    var cx = 1e9, cy = 1e9, nb = 0;
    B.noeuds.forEach(function (q) { if (ids.indexOf(q.n) >= 0) { cx = Math.min(cx, q.x); cy = Math.min(cy, q.y); nb++; } });
    if (!nb) return;
    var f = function (o) { o.x = r1(cx + (o.x - cx) * k); o.y = r1(cy + (o.y - cy) * k); };
    B.noeuds.forEach(function (q) { if (ids.indexOf(q.n) >= 0) f(q); });
    B.elements.forEach(function (e) { if (ids.indexOf(e.n) >= 0) { f(e); if (e.type === "escalier" || e.type === "tremie") { e.d = r1(e.d * k); if (e.src === "croquis") e.w = r1(e.w * k); } } });
    B.ouvertures.forEach(function (o) { var m = mur(B, o.mur); if (m && ids.indexOf(m.n) >= 0) o.pos = r1(o.pos * k); });
    l.pieces.forEach(function (p) {
      if (!p.derive || ids.indexOf(p.n) < 0) return;
      (p.equipements || []).forEach(f); (p.meubles || []).forEach(f); (p.conduites || []).forEach(function (c) { c.pts.forEach(f); });
      if (p.graine) f(p.graine);
    });
    ids.forEach(function (x) { normaliser(B, x); });
  }

  // ------------------------------------------------------------ niveaux : dupliquer, reprendre, supprimer
  // quoi : { exterieurs, porteurs, cloisons (true ou liste d'ids), escaliers, ouvertures, pieces } ; dessus : nouveau niveau au-dessus (sinon dessous)
  function nouveauNiveauDepuis(l, srcId, quoi, o) {
    var B = l.bati, src = niveau(B, srcId); o = o || {};
    var ordre = o.dessous ? src.ordre - 1 : src.ordre + 1;
    // glissé entre deux niveaux : c'est celui qui est le plus loin du sol qui se décale, jamais le rez-de-chaussée
    if ((o.dessous ? src.ordre > 0 : src.ordre < 0) && B.niveaux.some(function (x) { return x.ordre === ordre; })) ordre = src.ordre;
    var N = ajouterNiveau(B, { ordre: ordre, sorte: o.sorte, nom: o.nom, hsp: src.hsp, plancher: src.plancher });
    if (!quoi) return N;
    var corr = {};
    function garder(m) {
      if (m.sorte === "exterieur") return !!quoi.exterieurs;
      if (m.sorte === "porteur" || m.porteur === "declare" || m.porteur === "confirme") return !!quoi.porteurs;
      if (Array.isArray(quoi.cloisons)) return quoi.cloisons.indexOf(m.id) >= 0;
      return !!quoi.cloisons;
    }
    mursDe(B, srcId).forEach(function (m) {
      if (!garder(m)) return;
      var a = noeud(B, m.a), b = noeud(B, m.b);
      var na = corr[a.id] || (corr[a.id] = { id: nid("q"), n: N.id, x: a.x, y: a.y }), nb = corr[b.id] || (corr[b.id] = { id: nid("q"), n: N.id, x: b.x, y: b.y });
      var m2 = clone(m); m2.id = nid("m"); m2.n = N.id; m2.a = na.id; m2.b = nb.id; m2.src = "reprise";
      // un mur porteur en dessous ne prouve pas qu'il l'est au-dessus : le statut repart à « inconnu »
      if (m2.porteur !== "non") m2.porteur = "inconnu";
      oublierMesures(m2);
      B.murs.push(m2); corr[m.id] = m2.id;
      if (quoi.ouvertures) B.ouvertures.forEach(function (x) {
        if (x.mur !== m.id) return;
        if (quoi.ouvertures === "fenetres" && !/fenetre|baie/.test(x.type)) return;
        var y = clone(x); y.id = nid("o"); y.mur = m2.id; y.src = "reprise"; B.ouvertures.push(y);
      });
    });
    Object.keys(corr).forEach(function (k) { if (corr[k].n) B.noeuds.push(corr[k]); });
    if (quoi.escaliers) {
      B.elements.filter(function (e) { return e.n === srcId; }).forEach(function (e) {
        if (e.type === "escalier" && !o.dessous) {   // l'escalier monte au nouveau niveau : sa trémie y est percée
          if (!e.vers) e.vers = N.id;
          B.elements.push({ id: nid("e"), n: N.id, type: "tremie", x: e.x, y: e.y, w: e.w + 10, d: e.d, a: e.a || 0, src: "reprise", escalier: e.id });
        } else if (e.type === "poteau" || e.type === "gaine") {
          var y = clone(e); y.id = nid("e"); y.n = N.id; y.src = "reprise"; B.elements.push(y);
        }
      });
    }
    if (quoi.pieces) {   // reprendre aussi les noms et usages des pièces (sans leur contenu)
      l.pieces.forEach(function (p) {
        if (p.n !== srcId || !p.derive) return;
        l.pieces.push(Lg().completer({ id: nid("p"), nom: p.nom, type: p.type, usage: p.usage, usages: p.usages, derive: true, n: N.id, graine: { x: p.graine.x, y: p.graine.y }, src: "reprise" }));
      });
    }
    normaliser(B, N.id);
    return N;
  }
  function supprimerNiveau(l, id) {
    var B = l.bati;
    B.murs.filter(function (m) { return m.n === id; }).forEach(function (m) { supprimerMur(B, m.id); });
    B.noeuds = B.noeuds.filter(function (q) { return q.n !== id; });
    B.elements = B.elements.filter(function (e) { return e.n !== id; });
    B.elements.forEach(function (e) { if (e.vers === id) delete e.vers; });
    B.niveaux = B.niveaux.filter(function (n) { return n.id !== id; });
    l.pieces = l.pieces.filter(function (p) { return !(p.derive && p.n === id); });
    B.orphelines = (B.orphelines || []).filter(function (p) { return p.n !== id; });
    // ordres resserrés : le rez-de-chaussée garde 0
    var ns = niveaux(B), i0 = -1;
    ns.forEach(function (n, i) { if (n.ordre === 0) i0 = i; });
    if (i0 < 0) { i0 = 0; ns.forEach(function (n, i) { if (n.ordre >= 0 && i0 === 0 && ns[0].ordre < 0) i0 = i; }); }
    ns.forEach(function (n, i) { if (n.ordre !== i - i0) changerOrdre(n, i - i0); });
  }
  function deplacerNiveau(B, id, sens) {
    var ns = niveaux(B), i = -1; ns.forEach(function (n, k) { if (n.id === id) i = k; });
    var j = i + sens; if (i < 0 || j < 0 || j >= ns.length) return false;
    var t = ns[i].ordre, u = ns[j].ordre; changerOrdre(ns[i], u); changerOrdre(ns[j], t);
    return true;
  }

  // ------------------------------------------------------------ cohérence : signaler sans bloquer
  // Chaque message : { id (stable, pour « ne plus me le dire »), n (niveau), niveau: "info" | "attention", texte,
  // cible: { mur | piece | element }, action: { lib, code } }. Les actions sont appliquées par appliquerAction().
  function coherence(l) {
    var B = l.bati, r = [], L = Lg(); if (!B) return r;
    var ns = niveaux(B);
    function dire(o) { if ((B.ignores || []).indexOf(o.id) < 0) r.push(o); }
    if (B.echelle && B.echelle.approx) dire({ id: "echelle", niveau: "info", texte: "Les dimensions viennent de ton croquis : elles sont approximatives. Donne une ou deux vraies mesures (touche un mur, puis « Sa vraie longueur ») et tout le plan se met à l'échelle." });
    ns.forEach(function (N) {
      if (N.echelle && N.echelle.approx) dire({ id: "echelle-" + N.id, n: N.id, niveau: "info", texte: N.nom + " : ses dimensions viennent de ton croquis, elles sont approximatives. Donne une ou deux vraies mesures (touche un mur, puis « Sa vraie longueur »)." });
      var ms = mursDe(B, N.id), F = faces(B, N.id);
      if (!ms.length) return;
      if (N.hspDefaut) dire({ id: "hsp-" + N.id, n: N.id, niveau: "info", texte: N.nom + " : hauteur sous plafond supposée de " + L.fmt(N.hsp / 100, 2) + " m. Mesure-la quand tu peux (du sol au plafond).", action: { lib: "Mesurer", code: "niveau:" + N.id } });
      // murs qui s'arrêtent dans le vide
      var deg = {}; ms.forEach(function (m) { deg[m.a] = (deg[m.a] || 0) + 1; deg[m.b] = (deg[m.b] || 0) + 1; });
      ms.forEach(function (m) {
        if (m.sorte === "muret" || m.sorte === "limite") return;
        if (deg[m.a] === 1 || deg[m.b] === 1) {
          var both = deg[m.a] === 1 && deg[m.b] === 1;
          dire({ id: "libre-" + m.id, n: N.id, niveau: "info", cible: { mur: m.id }, texte: (both ? "Un mur isolé" : "Un mur s'arrête dans le vide") + " (" + N.nom.toLowerCase() + ") : c'est voulu (mur qui avance dans une pièce) ou il manque un bout ?", action: { lib: "Le prolonger", code: "prolonger:" + m.id } });
        }
      });
      // pièces
      l.pieces.forEach(function (p) {
        if (!p.derive || p.n !== N.id) return;
        var s = L.surfaceSol(p);
        if (s < 1) dire({ id: "petite-" + p.id, n: N.id, niveau: "info", cible: { piece: p.id }, texte: "« " + p.nom + " » ne fait que " + L.fmt(s, 1) + " m² : un placard, une gaine, ou deux murs trop proches ?" });
        var porte = p.ouvertures.some(function (o) { return o.type !== "fenetre"; }) || Object.keys(p.ouverts || {}).length;
        if (!porte && s >= 1 && p.type !== "exterieur") dire({ id: "porte-" + p.id, n: N.id, niveau: "attention", cible: { piece: p.id }, texte: "« " + p.nom + " » n'a ni porte ni passage. Ajoute-les : l'aménagement en a besoin pour savoir par où l'on entre." });
        if (p.aPart && !p.murIds.some(function (ids) { return ids.some(function (id) { return piecesAvecMur(l, id).length > 1; }); })) dire({ id: "apart-" + p.id, n: N.id, niveau: "info", cible: { piece: p.id }, texte: "« " + p.nom + " » a été créée à part : elle est posée à côté du plan. Ses cotes sont bonnes ; pour qu'elle touche ses voisines, redessine-la à sa place." });
        if (p.aNommer && s >= 1) dire({ id: "nom-" + p.id, n: N.id, niveau: "info", cible: { piece: p.id }, texte: "Une pièce sans nom (" + L.fmt(s, 1) + " m²) : touche-la pour lui dire ce qu'elle est." });
      });
      // escaliers et trémies
      var dessus = niveauAuDessus(B, N.id), dessous = niveauDessous(B, N.id);
      B.elements.filter(function (e) { return e.n === N.id && e.type === "escalier"; }).forEach(function (e) {
        var vers = e.vers ? niveau(B, e.vers) : dessus;
        if (!vers) { dire({ id: "esc-" + e.id, n: N.id, niveau: "info", cible: { element: e.id }, texte: "Cet escalier monte vers un niveau qui n'est pas encore dessiné." , action: { lib: "Ajouter le niveau", code: "niveau-dessus:" + N.id } }); return; }
        var tr = B.elements.filter(function (t) { return t.n === vers.id && t.type === "tremie" && Math.hypot(t.x - e.x, t.y - e.y) < Math.max(e.d, e.w); });
        if (!tr.length) dire({ id: "tremie-" + e.id, n: N.id, niveau: "attention", cible: { element: e.id }, texte: "L'escalier arrive " + (vers.nom === "Combles" ? "aux combles" : "au " + vers.nom.toLowerCase()) + " sans trémie : il faut un vide dans le plancher au-dessus.", action: { lib: "Percer la trémie", code: "tremie:" + e.id } });
      });
      B.elements.filter(function (e) { return e.n === N.id && e.type === "tremie"; }).forEach(function (t) {
        var esc = dessous && B.elements.some(function (e) { return e.n === dessous.id && e.type === "escalier" && Math.hypot(t.x - e.x, t.y - e.y) < Math.max(t.d, t.w); });
        if (!esc) dire({ id: "vide-" + t.id, n: N.id, niveau: "info", cible: { element: t.id }, texte: "Un vide dans le plancher sans escalier dessous : une double hauteur, une mezzanine ? C'est noté comme tel." });
      });
      // porteurs déclarés sans appui dessous ; façades presque alignées
      if (dessous) {
        var md = mursDe(B, dessous.id);
        ms.forEach(function (m) {
          var g = geo(B, m); if (!g) return;
          var appui = md.filter(function (w) {
            var gw = geo(B, w); if (!gw || Math.abs(gw.ux * g.uy - gw.uy * g.ux) > 0.02) return false;
            var d = Math.abs((gw.a.x - g.a.x) * g.nx + (gw.a.y - g.a.y) * g.ny); if (d > 25) return false;
            var t0 = (gw.a.x - g.a.x) * g.ux + (gw.a.y - g.a.y) * g.uy, t1 = (gw.b.x - g.a.x) * g.ux + (gw.b.y - g.a.y) * g.uy;
            return Math.min(g.L, Math.max(t0, t1)) - Math.max(0, Math.min(t0, t1)) > g.L * 0.3;
          });
          if ((m.porteur === "declare" || m.porteur === "confirme" || m.sorte === "porteur") && !appui.length)
            dire({ id: "appui-" + m.id, n: N.id, niveau: "attention", cible: { mur: m.id }, texte: "Ce mur porteur (" + N.nom.toLowerCase() + ") ne repose sur aucun mur du niveau du dessous. C'est possible (poutre, plancher béton), mais à faire vérifier par un professionnel avant tout travaux." });
          if (m.sorte === "exterieur") {
            var proche = md.filter(function (w) {
              if (w.sorte !== "exterieur") return false; var gw = geo(B, w); if (!gw || Math.abs(gw.ux * g.uy - gw.uy * g.ux) > 0.02) return false;
              var d = Math.abs((gw.a.x - g.a.x) * g.nx + (gw.a.y - g.a.y) * g.ny);
              var t0 = (gw.a.x - g.a.x) * g.ux + (gw.a.y - g.a.y) * g.uy, t1 = (gw.b.x - g.a.x) * g.ux + (gw.b.y - g.a.y) * g.uy;
              return d > 2 && d < 25 && Math.min(g.L, Math.max(t0, t1)) - Math.max(0, Math.min(t0, t1)) > g.L * 0.5;
            })[0];
            if (proche) {
              var gp = geo(B, proche), d2 = (gp.a.x - g.a.x) * g.nx + (gp.a.y - g.a.y) * g.ny;
              dire({ id: "aligne-" + m.id, n: N.id, niveau: "info", cible: { mur: m.id }, texte: "Cette façade est décalée de " + Math.round(Math.abs(d2)) + " cm par rapport à celle du dessous. Voulu (débord, isolation), ou à aligner ?", action: { lib: "Aligner", code: "aligner:" + m.id + ":" + r1(d2) } });
            }
          }
        });
      }
      // un mur sur un porteur déclaré du dessous : hypothèse affichée, jamais enregistrée
      if (dessus) {
        mursDe(B, dessus.id).forEach(function (w) {
          if (w.porteur !== "inconnu") return;
          var gw = geo(B, w); if (!gw) return;
          var sur = ms.some(function (m) {
            if (!(m.porteur === "declare" || m.porteur === "confirme")) return false;
            var g = geo(B, m); if (Math.abs(gw.ux * g.uy - gw.uy * g.ux) > 0.02) return false;
            return Math.abs((gw.a.x - g.a.x) * g.nx + (gw.a.y - g.a.y) * g.ny) < 15;
          });
          if (sur) dire({ id: "hyp-" + w.id, n: dessus.id, niveau: "info", cible: { mur: w.id }, texte: "Hypothèse : ce mur (" + dessus.nom.toLowerCase() + ") est au-dessus d'un mur porteur. Ça ne prouve pas qu'il porte : demande à un pro avant de l'ouvrir." });
        });
      }
    });
    if ((B.orphelines || []).some(function (p) { return p.nom && !p.aNommer; })) dire({ id: "orph", niveau: "info", texte: "Des pièces ne sont plus fermées (" + B.orphelines.filter(function (p) { return p.nom && !p.aNommer; }).map(function (p) { return p.nom; }).join(", ") + ") : referme leurs murs et elles reviennent avec tout leur contenu.", action: { lib: "Oublier ces pièces", code: "oublier" } });
    return r;
  }
  function appliquerAction(l, code) {
    var B = l.bati, x = code.split(":");
    if (x[0] === "tremie") {
      var e = element(B, x[1]); if (!e) return false;
      var vers = e.vers ? niveau(B, e.vers) : niveauAuDessus(B, e.n); if (!vers) return false;
      B.elements.push({ id: nid("e"), n: vers.id, type: "tremie", x: e.x, y: e.y, w: e.w + 10, d: e.d, a: e.a || 0, src: "auto", escalier: e.id });
      journal(B, "Trémie percée au-dessus de l'escalier");
      return true;
    }
    // Seulement à la demande (maison.html fait confirmer) : les pièces qui ne sont plus fermées ne partent jamais d'elles-mêmes.
    if (x[0] === "oublier") { B.orphelines = []; journal(B, "Pièces ouvertes oubliées"); return true; }
    if (x[0] === "aligner") { deplacerMur(l, x[1], +x[2]); journal(B, "Façade alignée sur celle du dessous"); return true; }
    if (x[0] === "prolonger") {
      var m = mur(B, x[1]), g = geo(B, m); if (!g) return false;
      var deg = {}; mursDe(B, m.n).forEach(function (w) { deg[w.a] = (deg[w.a] || 0) + 1; deg[w.b] = (deg[w.b] || 0) + 1; });
      var bout = deg[m.b] === 1 ? g.b : g.a, ux = bout === g.b ? g.ux : -g.ux, uy = bout === g.b ? g.uy : -g.uy;
      // jusqu'au premier mur rencontré (à moins de 3 m)
      var best = null;
      mursDe(B, m.n).forEach(function (w) {
        if (w.id === m.id) return; var gw = geo(B, w);
        var den = ux * gw.uy - uy * gw.ux; if (Math.abs(den) < 1e-6) return;
        var wx = gw.a.x - bout.x, wy = gw.a.y - bout.y, t = (wx * gw.uy - wy * gw.ux) / den, s = (wx * uy - wy * ux) / den;
        if (t > 0.5 && t < 300 && s > -1 && s < gw.L + 1 && (!best || t < best)) best = t;
      });
      if (!best) return false;
      bout.x = r1(bout.x + ux * best); bout.y = r1(bout.y + uy * best);
      normaliser(B, m.n);
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------ journal et versions
  function journal(B, quoi) { B.journal = B.journal || []; B.journal.push({ t: Date.now(), quoi: quoi }); if (B.journal.length > 120) B.journal.splice(0, B.journal.length - 120); }
  var CLE_VERSIONS = window.Logement && window.Logement.cleProjet ? window.Logement.cleProjet("aplomb-maison-versions") : "aplomb-maison-versions";
  function versions() { try { var v = JSON.parse(localStorage.getItem(CLE_VERSIONS) || "[]"); return Array.isArray(v) ? v.filter(Boolean) : []; } catch (e) { return []; } }
  // Garde une copie du logement (au plus 15, les plus anciennes partent ; une version « avant migration » reste).
  // Rend false si elle n'a pas pu être gardée (plus de place) : à dire avant de supprimer quoi que ce soit.
  function garderVersion(l, quoi) {
    var v = versions(), neuve = { t: Date.now(), quoi: quoi, data: JSON.stringify({ v: l.v, bati: l.bati, pieces: l.pieces, choix: l.choix, style: l.style }) };
    v.push(neuve);
    var fixes = v.filter(function (x) { return x.fixe; }), autres = v.filter(function (x) { return !x.fixe; });
    while (autres.length + fixes.length > 15 && autres.length > 1) autres.shift();
    v = fixes.concat(autres).sort(function (a, b) { return a.t - b.t; });
    for (var essai = 0; essai < 8; essai++) {
      try { localStorage.setItem(CLE_VERSIONS, JSON.stringify(v)); return true; }
      catch (e) { var i = -1; v.forEach(function (x, k) { if (i < 0 && !x.fixe) i = k; }); if (i < 0 || v[i] === neuve) return false; v.splice(i, 1); }
    }
    return false;
  }
  function garderAncien(texte) {
    var v = versions(); if (v.some(function (x) { return x.fixe; })) return true;
    v.unshift({ t: Date.now(), quoi: "Ancien plan (pièces séparées), avant l'assemblage", data: texte, fixe: true });
    try { localStorage.setItem(CLE_VERSIONS, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function restaurer(i) { var v = versions()[i]; if (!v) return null; try { return JSON.parse(v.data); } catch (e) { return null; } }

  // ------------------------------------------------------------ chiffres
  function bilan(l) {
    var B = l.bati, L = Lg(), r = { surface: 0, pieces: 0, niveaux: B ? B.niveaux.length : 0, emprise: null };
    l.pieces.forEach(function (p) { if (p.type !== "exterieur") { r.surface += L.surfaceSol(p); r.pieces++; } });
    if (B) {
      var xs = [], ys = [];
      B.noeuds.forEach(function (q) { xs.push(q.x); ys.push(q.y); });
      if (xs.length) {
        var ep = 0; B.murs.forEach(function (m) { if (m.sorte === "exterieur") ep = Math.max(ep, epDe(m)); });
        r.emprise = { w: Math.max.apply(null, xs) - Math.min.apply(null, xs) + ep, d: Math.max.apply(null, ys) - Math.min.apply(null, ys) + ep };
      }
    }
    return r;
  }
  function volume(p) { return Lg().surfaceSol(p) * (p.hauteur || 0) / 100; }

  // Chargement : les modifications faites par d'autres pages remontent sur les murs, puis les pièces sont refaites.
  function synchroniser(l) { if (!l || !l.bati) return l; try { remonter(l); deriver(l); window.Maison.jointes = joindreLibres(l); } catch (e) { if (window.console) console.error(e); } return l; }

  window.Maison = {
    SORTES: SORTES, PORTEUR: PORTEUR, TYPES_OUVERTURE: TYPES_OUVERTURE, TYPES_ELEMENT: TYPES_ELEMENT, SORTES_NIVEAU: SORTES_NIVEAU, TYPES_LOGEMENT: TYPES_LOGEMENT, USAGES: USAGES, usageDe: usageDe, nomUsage: nomUsage, choisirUsage: choisirUsage,
    id: nid, ancrer: ancrer, detacher: detacher, retirerAncrage: retirerAncrage, mursAuNoeud: mursAuNoeud, nouveauBati: nouveauBati, ajouterNiveau: ajouterNiveau, nomNiveau: nomNiveau, niveaux: niveaux, niveau: niveau, altitudes: altitudes,
    niveauAuDessus: niveauAuDessus, niveauDessous: niveauDessous,
    noeud: noeud, mur: mur, ouverture: ouverture, element: element, mursDe: mursDe, noeudsDe: noeudsDe, noeudEn: noeudEn, geo: geo, epDe: epDe,
    ajouterMur: ajouterMur, supprimerMur: supprimerMur, normaliser: normaliser, couper: couper, couperAuMilieu: couperAuMilieu, longueurMur: longueurMur,
    faces: faces, contourInterieur: contourInterieur, deriver: deriver, remonter: remonter, synchroniser: synchroniser, migrer: migrer, joindreLibres: joindreLibres, detacherPiece: detacherPiece, jointes: 0,
    deplacerMur: deplacerMur, deplacerLigne: deplacerLigne, ligneDe: ligneDe, deplacerNoeud: deplacerNoeud, etirer: etirer, coterMur: coterMur, coterCote: coterCote, origineCote: origineCote, mettreAEchelle: mettreAEchelle, echelleDe: echelleDe, echelleDuCroquis: echelleDuCroquis, metALEchelle: metALEchelle, seulALEchelle: seulALEchelle,
    nouveauNiveauDepuis: nouveauNiveauDepuis, supprimerNiveau: supprimerNiveau, deplacerNiveau: deplacerNiveau,
    coherence: coherence, appliquerAction: appliquerAction, journal: journal, versions: versions, garderVersion: garderVersion, garderAncien: garderAncien, restaurer: restaurer,
    bilan: bilan, volume: volume, pointInterieur: pointInterieur, dedansPts: dedansPts, aireP: aireP, distSeg: distSeg, piecesAvecMur: piecesAvecMur, placeSurMur: placeSurMur
  };
})();
