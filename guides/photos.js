/*
 * Affiner une pièce avec des photos (photos.html) : les calculs, sans écran. Tout se fait dans le téléphone.
 *
 * Ce que la page fait, honnêtement :
 *  - Une photo ne donne pas des mètres. Ce qui la met à l'échelle, c'est le plan de la maison : le mur photographié a
 *    déjà une longueur (croquis, cote tapée ou mesurée) et la pièce une hauteur sous plafond. L'utilisateur pointe les
 *    4 coins du mur sur la photo : la perspective redressée (releve.js) place sur ce mur, en centimètres, ce qu'il
 *    pointe ensuite (portes, fenêtres, radiateur, prises, meubles…). La forme du mur sur la photo (longueur / hauteur)
 *    donne aussi une estimation de sa longueur, comparée à celle du plan.
 *  - Aucun objet n'est « deviné » : seul ce que l'utilisateur pointe, ou ce qu'il garde parmi ce que Claude a repéré
 *    (essai facultatif, avec sa clé : la photo part alors chez Anthropic), compte. Rien n'est inventé derrière les
 *    murs (réseaux, gaines).
 *  - Plusieurs photos du même mur ou du même objet sont fusionnées (moyenne) ; quand elles ne sont pas d'accord, la
 *    proposition est marquée incertaine et dit pourquoi.
 *  - Rien n'est modifié sans accord : l'analyse rend des propositions (avant → après), que l'utilisateur coche ou non.
 *    Ce qu'il a lui-même mesuré ou saisi garde la priorité (proposition décochée, avec une note).
 *  - Chaque donnée proposée dit d'où elle vient : observée (pointée sur une photo nette, mur redressé), estimée
 *    (déduite d'une échelle supposée, couleur sous un éclairage inconnu) ou incertaine (photos en désaccord, mur vu
 *    trop de biais, objet pointé sans les coins du mur).
 * Unités : centimètres, repère de la maison (pièces dérivées de maison.js : x = y = 0).
 */
"use strict";
(function () {
  function Lg() { return window.Logement; }
  function Ma() { return window.Maison; }
  function Rl() { return window.Releve; }
  function Cat() { return (window.CatalogueMeubles || { CAT: {}, FAM: {} }); }
  function r1(v) { return Math.round(v * 10) / 10; }

  // ------------------------------------------------------------ ce qu'on peut retrouver
  var QUOI = [
    ["cotes", "Les longueurs des murs", "comparées à ton plan"],
    ["ouvertures", "Portes et fenêtres", "place, largeur, hauteur, allège"],
    ["equipements", "Équipements fixes", "radiateurs, prises, interrupteurs, évier, WC…"],
    ["meubles", "Les meubles", "ceux que tu pointes sur les photos"],
    ["matieres", "Sol et murs", "couleurs et matières, sans les ombres ni les reflets"]
  ];
  var MODES = {
    structure: { nom: "Structure et équipements fixes", aide: "Murs, portes, fenêtres, radiateurs, prises, sanitaires. Le plus utile pour des travaux.", quoi: { cotes: true, ouvertures: true, equipements: true } },
    complet: { nom: "Reconstruction complète", aide: "En plus : les meubles, les couleurs et les matières. Pour voir la pièce telle qu'elle est en 3D.", quoi: { cotes: true, ouvertures: true, equipements: true, meubles: true, matieres: true } },
    perso: { nom: "Je choisis", aide: "Seulement ce que tu coches.", quoi: null }
  };

  // Les objets qu'on pointe sur une photo. forme : rect (on trace un cadre), point (on touche l'endroit).
  // Ouvertures et équipements : les types du plan (maison.js, logement.js) ; meubles : le catalogue de l'agencement.
  var OBJETS = [
    { k: "porte", nom: "Porte", quoi: "ouvertures", forme: "rect" },
    { k: "fenetre", nom: "Fenêtre", quoi: "ouvertures", forme: "rect" },
    { k: "porte-fenetre", nom: "Porte-fenêtre", quoi: "ouvertures", forme: "rect" },
    { k: "baie", nom: "Baie vitrée", quoi: "ouvertures", forme: "rect" },
    { k: "passage", nom: "Passage sans porte", quoi: "ouvertures", forme: "rect" },
    { k: "radiateur", nom: "Radiateur", quoi: "equipements", forme: "rect" },
    { k: "prise", nom: "Prise", quoi: "equipements", forme: "point" },
    { k: "interrupteur", nom: "Interrupteur", quoi: "equipements", forme: "point" },
    { k: "tableau", nom: "Tableau électrique", quoi: "equipements", forme: "point" },
    { k: "bouche-vmc", nom: "Bouche de VMC", quoi: "equipements", forme: "point" },
    { k: "evier", nom: "Évier", quoi: "equipements", forme: "rect" },
    { k: "lavabo", nom: "Lavabo", quoi: "equipements", forme: "rect" },
    { k: "wc", nom: "WC", quoi: "equipements", forme: "rect" },
    { k: "douche", nom: "Douche", quoi: "equipements", forme: "rect" },
    { k: "baignoire", nom: "Baignoire", quoi: "equipements", forme: "rect" },
    { k: "lave-linge", nom: "Lave-linge", quoi: "equipements", forme: "rect" },
    { k: "chauffe-eau", nom: "Chauffe-eau", quoi: "equipements", forme: "rect" },
    { k: "chaudiere", nom: "Chaudière", quoi: "equipements", forme: "rect" }
  ];
  var MEUBLES = ["lit140", "lit90", "canape", "fauteuil", "tablebasse", "meubletv", "biblio", "armoire", "commode", "placard", "dressing", "chevet", "bureau",
    "table4", "bas60", "bas120", "haut60", "frigo", "colonne", "lv", "chaussures", "rayonnage", "etabli"];
  function objets() {
    var C = Cat().CAT;
    return OBJETS.concat(MEUBLES.filter(function (k) { return C[k]; }).map(function (k) { return { k: "meuble:" + k, nom: C[k].nom, quoi: "meubles", forme: "rect", cat: k }; }));
  }
  function objet(k) { return objets().filter(function (o) { return o.k === k; })[0] || null; }
  var FAMILLE_OUV = { porte: "porte", passage: "porte", "porte-fenetre": "baie", baie: "baie", fenetre: "fenetre" };

  // ------------------------------------------------------------ qualité d'une photo (pixels gris, réduits)
  // gris : Float32Array (0..1) de w × h. Netteté : variance du laplacien ; lumière : moyenne ; contraste : écart type.
  function qualite(gris, w, h) {
    var s = 0, s2 = 0, n = w * h;
    for (var i = 0; i < n; i++) { s += gris[i]; s2 += gris[i] * gris[i]; }
    var moy = s / n, et = Math.sqrt(Math.max(0, s2 / n - moy * moy));
    var l = 0, l2 = 0, m = 0;
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
      var k = y * w + x, v = (gris[k - 1] + gris[k + 1] + gris[k - w] + gris[k + w] - 4 * gris[k]) * 255;
      l += v; l2 += v * v; m++;
    }
    var nett = m ? l2 / m - (l / m) * (l / m) : 0;
    return { nettete: Math.round(nett), lumiere: r1(moy * 100) / 100, contraste: r1(et * 100) / 100, empreinte: empreinte(gris, w, h) };
  }
  // Empreinte (dHash 64 bits) : deux photos presque identiques ont presque la même.
  function empreinte(gris, w, h) {
    var bits = "", hex = "";
    for (var j = 0; j < 8; j++) for (var i = 0; i < 8; i++) {
      var a = moyenneZone(gris, w, h, i / 9, j / 8, (i + 1) / 9, (j + 1) / 8), b = moyenneZone(gris, w, h, (i + 1) / 9, j / 8, (i + 2) / 9, (j + 1) / 8);
      bits += a > b ? "1" : "0";
    }
    for (var q = 0; q < 64; q += 4) hex += parseInt(bits.slice(q, q + 4), 2).toString(16);
    return hex;
  }
  function moyenneZone(g, w, h, x0, y0, x1, y1) {
    var X0 = Math.floor(x0 * w), X1 = Math.max(X0 + 1, Math.floor(x1 * w)), Y0 = Math.floor(y0 * h), Y1 = Math.max(Y0 + 1, Math.floor(y1 * h)), s = 0, n = 0;
    for (var y = Y0; y < Math.min(h, Y1); y++) for (var x = X0; x < Math.min(w, X1); x++) { s += g[y * w + x]; n++; }
    return n ? s / n : 0;
  }
  function ecart(a, b) {   // nombre de bits différents entre deux empreintes
    if (!a || !b || a.length !== b.length) return 64;
    var d = 0; for (var i = 0; i < a.length; i++) { var x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { d += x & 1; x >>= 1; } }
    return d;
  }
  // Les défauts d'une photo, en clair. autres : les photos déjà là (pour les doublons).
  function defauts(ph, autres) {
    var q = ph.q || {}, r = [];
    if (q.nettete != null && q.nettete < 25) r.push({ k: "flou", grave: true, texte: "Floue : les coins et les bords seront mal placés. Reprends-la en tenant le téléphone immobile." });
    else if (q.nettete != null && q.nettete < 60) r.push({ k: "flou", texte: "Un peu floue." });
    if (q.lumiere != null && q.lumiere < 0.18) r.push({ k: "sombre", grave: true, texte: "Trop sombre : allume la lumière ou ouvre les volets." });
    else if (q.lumiere != null && q.lumiere > 0.92) r.push({ k: "clair", texte: "Très claire (contre-jour ?) : les couleurs seront fausses." });
    if (q.contraste != null && q.contraste < 0.05) r.push({ k: "terne", texte: "Presque uniforme : on n'y voit pas grand-chose." });
    (autres || []).forEach(function (o, i) {
      if (o.id !== ph.id && q.empreinte && ecart(q.empreinte, o.q && o.q.empreinte) <= 5 && !r.some(function (x) { return x.k === "doublon"; })) r.push({ k: "doublon", texte: "Ressemble beaucoup à la photo " + (i + 1) + " : elle n'apporte sans doute rien de plus." });
    });
    return r;
  }

  // ------------------------------------------------------------ le mur d'une photo
  // Une photo garde son mur par son rang dans la pièce (A, B…). Ce rang change dès que le plan bouge : un mur ajouté, un
  // plan refait par un scan. Elle retient donc aussi lequel c'est : ses identifiants sur le plan, sa place, sa longueur.
  function ancre(p, i) {
    var ms = Lg().murs(p), mu = ms[i]; if (!mu) return null;
    return { ids: (p.murIds && p.murIds[i] || []).slice(), x: r1((mu.a.x + mu.b.x) / 2), y: r1((mu.a.y + mu.b.y) / 2), nx: mu.nx, ny: mu.ny, long: r1(mu.long), tour: r1(ms.reduce(function (s, m) { return s + m.long; }, 0)) };
  }
  // Le rang d'aujourd'hui de ce mur, ou -1 : le même identifiant, sinon la même place à 40 cm près ; tourné pareil, et à
  // peu près aussi long, ou alors toute la pièce a changé d'échelle (un mur coupé en deux n'est plus celui de la photo).
  function retrouver(p, a) {
    var mieux = -1, note = 1e9;
    Lg().murs(p).forEach(function (mu, i) {
      var q = ancre(p, i), k = q.long / a.long, e = k * a.tour / q.tour, dx = q.x - a.x, dy = q.y - a.y, d = Math.hypot(dx, dy);
      if (mu.ouvert || q.nx * a.nx + q.ny * a.ny < 0.9 || (k < 0.7 || k > 1.45) && (e < 0.9 || e > 1.11)) return;
      if (!q.ids.some(function (x) { return a.ids.indexOf(x) >= 0; })) { if (Math.abs(dx * a.nx + dy * a.ny) > 40 || d > 100) return; d += 1e6; }
      if (d < note) { note = d; mieux = i; }
    });
    return mieux;
  }
  // Rend à chaque photo de murs le rang d'aujourd'hui ; un mur qui n'existe plus : « À ranger ». Vrai si quelque chose a changé.
  function rattacher(p, etat) {
    var avant = JSON.stringify(etat.photos.map(function (ph) { return [ph.mur, ph.ancre]; }));
    etat.photos.forEach(function (ph) {
      if (!ph.ancre) { if (ph.mur == null || ph.mur < 0) return; ph.ancre = ancre(p, ph.mur); if (!ph.ancre) ph.mur = null; return; }   // une photo d'avant
      var i = retrouver(p, ph.ancre); ph.mur = i < 0 ? null : i;
      if (i >= 0) ph.ancre = ancre(p, i);
    });
    return JSON.stringify(etat.photos.map(function (ph) { return [ph.mur, ph.ancre]; })) !== avant;
  }

  // ------------------------------------------------------------ un côté de la pièce, vu d'une photo
  // Le coin de départ du côté est-il à gauche quand on regarde ce mur depuis la pièce ?
  function aGauche(mu) { return mu.ux * mu.ny - mu.uy * mu.nx > 0; }
  // Rend { L (cm, estimée d'après la forme), biais, objets: [{ type, t0, t1, z0, z1 }] } ; t le long du côté depuis son
  // coin de départ (repère du plan), z depuis le sol.
  function lireMur(ph, p) {
    var Lg_ = Lg(), mu = Lg_.murs(p)[ph.mur]; if (!mu) return null;
    var Hc = p.hauteur || 250, r = { mu: mu, objets: [], coins: !!(ph.coins && ph.coins.length === 4) };
    var vers = null;
    if (ph.scan) r.coins = r.scan = true;   // scan à 360° (scan.js) : objets déjà placés sur le mur, en cm
    else if (r.coins) {
      var f = Rl().forme(ph.coins, ph.w, ph.h, ph.focale || 0);
      r.ratio = f.ratio; r.biais = f.biais; r.Lest = Hc * f.ratio;
      vers = Rl().versMur(ph.coins, mu.long, Hc);
    }
    var g = aGauche(mu);
    (ph.objets || []).forEach(function (o) {
      if (o.aVoir) return;   // proposé par Claude, pas encore vérifié
      var def = objet(o.type); if (!def || (!o.mur && (!o.pts || !o.pts.length))) return;
      var xs, zs, place = !!vers;
      if (o.mur) { xs = o.mur.map(function (a) { return a[0]; }); zs = o.mur.map(function (a) { return a[1]; }); place = true; }
      else if (vers) {
        var q = o.pts.map(vers); xs = q.map(function (a) { return a[0]; }); zs = q.map(function (a) { return a[1]; });
      } else {   // sans les coins : seulement la place le long du mur, à la louche (la photo est supposée cadrer le mur entier)
        xs = o.pts.map(function (a) { return a[0] / ph.w * mu.long; }); zs = null;
      }
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
      var t0 = g ? x0 : mu.long - x1, t1 = g ? x1 : mu.long - x0;
      r.objets.push({ id: o.id, type: o.type, def: def, t0: Math.max(0, t0), t1: Math.min(mu.long, t1), z0: zs ? Math.max(0, Math.min.apply(null, zs)) : null, z1: zs ? Math.min(Hc, Math.max.apply(null, zs)) : null, photo: ph.id, redresse: place, ia: !!o.ia, incertain: !!o.incertain });
    });
    return r;
  }

  // ------------------------------------------------------------ l'analyse de toutes les photos de la pièce
  // etat : { quoi, photos: [{ id, mur, coins, objets, w, h, q, couleurs }], refus: { cle: true } }
  // Rend { propositions: [...], manques: [texte], alertes: [texte] }.
  function analyser(l, p, etat) {
    var Lg_ = Lg(), M = Ma(), B = l.bati, quoi = etat.quoi || {}, ms = Lg_.murs(p);
    var props = [], manques = [], alertes = [];
    // la mesure en marchant (ARCore) se recale sur le plan d'aujourd'hui : il a pu être corrigé depuis
    if (window.Scan && etat.scan && etat.scan.ar && etat.scan.resultat) etat.scan.resultat.pose = window.Scan.poserAR(p, etat.scan);
    var arSansLecture = !!(etat.scan && etat.scan.ar && etat.scan.resultat && !etat.scan.resultat.lu);
    // le scan à 360° (scan.js), une fois « généré » : des vues par mur, déjà placées
    var vuesScan = window.Scan && etat.scan && etat.scan.resultat ? window.Scan.vues(p, etat.scan) : [];
    var toutes = etat.photos.concat(vuesScan);
    var vues = toutes.filter(function (ph) { return ph.mur != null && ms[ph.mur]; });
    var lus = vues.map(function (ph) { var r = lireMur(ph, p); if (r) r.ph = ph; return r; }).filter(Boolean);
    var parCote = {}; lus.forEach(function (r) { (parCote[r.ph.mur] = parCote[r.ph.mur] || []).push(r); });
    var hspSure = !!(p.hsp || (p.cotes && p.cotes.hauteur === "mesuree"));

    // ce qui manque : des murs sans photo, des photos sans coins
    ms.forEach(function (mu) {
      if (p.ouverts && p.ouverts[mu.i]) return;
      var rs = parCote[mu.i] || [];
      if (!rs.length) { if (!arSansLecture) manques.push("Mur " + mu.lettre + " : pas encore de photo."); }
      else if (!rs.some(function (r) { return r.coins; })) manques.push("Mur " + mu.lettre + " : pointe ses 4 coins sur une photo, sinon rien ne se mesure.");
    });
    if (arSansLecture && etat.scan.photos && etat.scan.photos.length) manques.push("Les photos de la mesure ne sont pas encore regardées : « Générer », sur l'écran de la mesure, y cherche les portes, les fenêtres, les prises et les textures.");
    etat.photos.forEach(function (ph, i) {
      if (ph.mur == null && (ph.objets || []).length) manques.push("Photo " + (i + 1) + " : dis quel mur elle montre, sinon ce que tu y as pointé ne peut pas être placé.");
      defauts(ph, etat.photos).forEach(function (d) { if (d.grave) alertes.push("Photo " + (i + 1) + " : " + d.texte); });
    });

    // --- longueurs des murs
    if (quoi.cotes) ms.forEach(function (mu) {
      var rs = (parCote[mu.i] || []).filter(function (r) { return r.coins && r.Lest > 30 && r.biais < 60; });
      if (!rs.length) return;
      var vals = rs.map(function (r) { return r.Lest; }), moy = vals.reduce(function (s, v) { return s + v; }, 0) / vals.length;
      var dispersion = (Math.max.apply(null, vals) - Math.min.apply(null, vals)) / moy;
      var diff = moy - mu.long, ids = p.murIds && p.murIds[mu.i];
      if (Math.abs(diff) < Math.max(10, mu.long * 0.04)) return;
      var m = ids && ids.length === 1 ? M.mur(B, ids[0]) : null;
      var mesure = m && m.mesure && (m.mesure.origine === "mesuree" || m.mesure.origine === "saisie");
      var voisins = m ? M.piecesAvecMur(l, m.id).filter(function (q) { return q.id !== p.id; }).map(function (q) { return q.nom; }) : [];
      var biais = Math.max.apply(null, rs.map(function (r) { return r.biais; }));
      var conf = dispersion > 0.08 || biais > 40 ? "incertaine" : "estimee";
      var notes = [];
      if (rs.length > 1) notes.push("moyenne de " + rs.length + " photos" + (dispersion > 0.08 ? ", qui ne sont pas d'accord (" + vals.map(function (v) { return Math.round(v); }).join(", ") + " cm)" : ""));
      if (biais > 40) notes.push("mur vu de biais : prends-le plus de face");
      if (!hspSure) notes.push("échelle tirée d'une hauteur sous plafond de " + Math.round(p.hauteur || 250) + " cm non mesurée");
      if (mesure) notes.push("tu l'as " + (m.mesure.origine === "mesuree" ? "mesuré" : "saisi") + " : ta cote reste prioritaire");
      if (voisins.length) notes.push("touche aussi « " + voisins.join(" », « ") + " »");
      if (!m) notes.push("ce côté est fait de plusieurs murs : corrige-le sur le plan");
      props.push({ cle: "cote:" + mu.i + ":" + Math.round(moy / 5), groupe: "geometrie", titre: "Mur " + mu.lettre, avant: Lg_.fmt(mu.long / 100, 2) + " m", apres: "≈ " + Lg_.fmt(moy / 100, 2) + " m",
        conf: conf, note: notes.join(" ; "), coche: !mesure && !!m && conf !== "incertaine", possible: !!m, op: { k: "cote", cote: mu.i, mur: m && m.id, v: Math.round(moy) } });
    });

    // --- objets pointés : regroupés par côté et par sorte, fusionnés
    function grouper(liste, memeSorte) {
      var gs = [];
      liste.forEach(function (o) {
        var g = gs.filter(function (x) { return memeSorte(x.o[0], o) && recouvre(x, o); })[0];
        if (g) { g.o.push(o); g.t0 = Math.min(g.t0, o.t0); g.t1 = Math.max(g.t1, o.t1); }
        else gs.push({ o: [o], t0: o.t0, t1: o.t1 });
      });
      return gs.map(function (g) {
        var n = g.o.length, moy = function (k) { var v = g.o.filter(function (o) { return o[k] != null; }).map(function (o) { return o[k]; }); return v.length ? v.reduce(function (s, x) { return s + x; }, 0) / v.length : null; };
        var etendue = function (k) { var v = g.o.filter(function (o) { return o[k] != null; }).map(function (o) { return o[k]; }); return v.length > 1 ? Math.max.apply(null, v) - Math.min.apply(null, v) : 0; };
        return { type: g.o[0].type, def: g.o[0].def, n: n, t0: moy("t0"), t1: moy("t1"), z0: moy("z0"), z1: moy("z1"), redresse: g.o.every(function (o) { return o.redresse; }),
          desaccord: Math.max(etendue("t0"), etendue("t1"), etendue("z0"), etendue("z1")), photos: g.o.map(function (o) { return o.photo; }),
          ia: g.o.every(function (o) { return o.ia; }), incertain: g.o.every(function (o) { return o.incertain; }) };
      });
    }
    function recouvre(g, o) {
      var a = Math.max(g.t0, o.t0), b = Math.min(g.t1, o.t1), lg = Math.min(g.t1 - g.t0, o.t1 - o.t0);
      if (lg < 5) return Math.abs((g.t0 + g.t1) / 2 - (o.t0 + o.t1) / 2) < 25;   // deux points : à moins de 25 cm
      return b - a > 0.4 * lg;
    }
    function confiance(g) {
      if (!g.redresse) return "incertaine";
      if (g.desaccord > 20) return "incertaine";
      if (g.ia) return g.incertain ? "incertaine" : "estimee";   // repéré par Claude : au mieux estimé
      return "observee";
    }
    function noteVu(g) {
      var t = g.n > 1 ? "vu sur " + g.n + " photos" : "vu sur 1 photo";
      if (g.ia) t = "repéré par Claude, " + t.replace("vu ", "");
      if (g.desaccord > 20) t += ", qui ne sont pas d'accord (" + Math.round(g.desaccord) + " cm d'écart)";
      if (!g.redresse) t += " ; coins du mur non pointés : place approximative";
      return t;
    }
    function pt(mu, t, prof) { return { x: mu.a.x + mu.ux * t + mu.nx * (prof || 0), y: mu.a.y + mu.uy * t + mu.ny * (prof || 0) }; }
    function angleMur(mu) { return Math.round(Math.atan2(-mu.nx, mu.ny) * 180 / Math.PI); }   // le dos contre le mur (amenagement.js)
    var vusParCote = {};

    ms.forEach(function (mu) {
      var rs = parCote[mu.i] || []; if (!rs.length) return;
      var tous = []; rs.forEach(function (r) { tous = tous.concat(r.objets); });
      var redresse = rs.some(function (r) { return r.coins; });

      // ouvertures
      if (quoi.ouvertures) {
        var gs = grouper(tous.filter(function (o) { return o.def.quoi === "ouvertures"; }), function (a, b) { return FAMILLE_OUV[a.type] === FAMILLE_OUV[b.type]; });
        var existantes = Lg_.ouverturesDuMur(p, mu.i), prises = [];
        gs.forEach(function (g) {
          var larg = g.t1 - g.t0, haut = g.z0 != null ? g.z1 - g.z0 : null, allege = g.z0 != null ? (g.type === "fenetre" ? g.z0 : 0) : null;
          if (larg < 30) return;
          var ex = existantes.filter(function (o) { return prises.indexOf(o) < 0 && Math.min(o.pos + o.larg, g.t1) - Math.max(o.pos, g.t0) > 0.4 * Math.min(o.larg, larg); })[0];
          var conf = confiance(g), T = M.TYPES_OUVERTURE[g.type] || M.TYPES_OUVERTURE.porte;
          if (ex) {
            prises.push(ex);
            var so = M.ouverture(B, ex.structure || String(ex.id).replace(/~$/, "")), changes = [];
            if (Math.abs(ex.pos - g.t0) > 8) changes.push("place");
            if (Math.abs(ex.larg - larg) > 6) changes.push("largeur " + Math.round(ex.larg) + " → " + Math.round(larg) + " cm");
            if (haut != null && Math.abs(ex.haut - haut) > 8) changes.push("hauteur " + Math.round(ex.haut) + " → " + Math.round(haut) + " cm");
            if (allege != null && g.type === "fenetre" && Math.abs((ex.allege || 0) - allege) > 8) changes.push("allège " + Math.round(ex.allege || 0) + " → " + Math.round(allege) + " cm");
            var typeChange = FAMILLE_OUV[ex.type === "porte-fenetre" && ex.baie ? "baie" : ex.type] !== FAMILLE_OUV[g.type] && g.type !== ex.type;
            if (!changes.length && !typeChange) return;
            var saisie = so && so.src === "saisie" && so.conf !== "estime";
            props.push({ cle: "ouv:" + ex.id + ":" + Math.round(g.t0 / 5) + ":" + Math.round(larg / 5), groupe: "modif", titre: (Lg_.OUVERTURES[ex.type] || {}).nom + " du mur " + mu.lettre,
              avant: Math.round(ex.larg) + " × " + Math.round(ex.haut) + " cm", apres: Math.round(larg) + (haut != null ? " × " + Math.round(haut) : "") + " cm" + (typeChange ? " (" + T.nom.toLowerCase() + ")" : ""),
              conf: conf, note: changes.join(", ") + " ; " + noteVu(g) + (saisie ? " ; tu l'avais saisie toi-même" : ""), coche: conf !== "incertaine" && !saisie && !!so, possible: !!so,
              op: { k: "ouv-modif", id: so && so.id, cote: mu.i, L: mu.long, t0: g.t0, larg: larg, haut: haut, allege: allege, type: typeChange ? g.type : null } });
          } else {
            props.push({ cle: "ouv+:" + mu.i + ":" + g.type + ":" + Math.round(g.t0 / 10), groupe: "ajout", titre: T.nom + " sur le mur " + mu.lettre,
              avant: "—", apres: Math.round(larg) + (haut != null ? " × " + Math.round(haut) : "") + " cm, à " + Lg_.fmt(g.t0 / 100, 2) + " m du coin",
              conf: conf, note: noteVu(g) + (haut == null ? " ; hauteur par défaut" : ""), coche: conf !== "incertaine", possible: !!(p.murIds && p.murIds[mu.i] && p.murIds[mu.i].length),
              op: { k: "ouv-ajout", cote: mu.i, L: mu.long, t0: g.t0, larg: larg, haut: haut != null ? haut : T.haut, allege: allege != null ? allege : T.allege, type: g.type } });
          }
        });
        // ce qui est sur le plan mais sur aucune photo (redressée) de ce mur : à vérifier, jamais supprimé d'office
        if (redresse) existantes.forEach(function (o) {
          if (prises.indexOf(o) >= 0) return;
          var so = M.ouverture(B, o.structure || String(o.id).replace(/~$/, ""));
          props.push({ cle: "ouv-:" + o.id, groupe: "suppr", titre: (Lg_.OUVERTURES[o.type] || {}).nom + " du mur " + mu.lettre, avant: Math.round(o.larg) + " cm, à " + Lg_.fmt(o.pos / 100, 2) + " m du coin", apres: "supprimée ?",
            conf: "incertaine", note: "sur le plan, mais pointée sur aucune photo de ce mur. Si elle est bien là, pointe-la.", coche: false, possible: !!so, op: { k: "ouv-suppr", id: so && so.id } });
        });
      }

      // équipements
      if (quoi.equipements) {
        var ge = grouper(tous.filter(function (o) { return o.def.quoi === "equipements"; }), function (a, b) { return a.type === b.type; });
        var EQ = Lg_.EQUIPEMENTS, deja = [];
        ge.forEach(function (g) {
          var ty = EQ[g.type]; if (!ty) return;
          var w = ty.w ? Math.max(20, g.t1 - g.t0) : null, tc = (g.t0 + g.t1) / 2, prof = ty.w ? (ty.d || 10) / 2 : 2;   // une prise : 2 cm dans la pièce, pas pile sur l'axe du mur
          var z = ty.w ? (g.type === "radiateur" && g.z0 != null ? g.z0 : 0) : g.z0 != null ? (g.z0 + g.z1) / 2 : ty.z;
          var P = pt(mu, tc, prof);
          var ex = (p.equipements || []).filter(function (e) { return e.type === g.type && deja.indexOf(e) < 0 && Math.hypot(e.x - P.x, e.y - P.y) < Math.max(40, (w || 0) / 2 + 20); })[0];
          var conf = confiance(g);
          if (ex) {
            deja.push(ex);
            var bouge = Math.hypot(ex.x - P.x, ex.y - P.y), dz = ex.z != null && z != null ? Math.abs(ex.z - z) : 0, dw = w && ex.w ? Math.abs(ex.w - w) : 0;
            if (bouge < 12 && dz < 10 && dw < 10) return;
            props.push({ cle: "eq:" + ex.id + ":" + Math.round(P.x / 10) + ":" + Math.round(P.y / 10), groupe: "modif", titre: ty.nom + " (mur " + mu.lettre + ")", avant: "à " + Math.round(bouge) + " cm de là" + (dw ? ", " + Math.round(ex.w) + " cm de large" : ""),
              apres: "place des photos" + (w ? ", " + Math.round(w) + " cm de large" : "") + (z != null && !ty.w ? ", à " + Math.round(z) + " cm du sol" : ""),
              conf: conf, note: noteVu(g) + (ex.src !== "photo" ? " ; placé à la main avant" : ""), coche: conf !== "incertaine" && ex.src === "photo", possible: true,
              op: { k: "eq-modif", id: ex.id, cote: mu.i, L: mu.long, t: tc, prof: prof, x: P.x, y: P.y, z: z, w: w, a: ty.w ? Math.round(Math.atan2(mu.uy, mu.ux) * 180 / Math.PI) : null } });
          } else {
            props.push({ cle: "eq+:" + mu.i + ":" + g.type + ":" + Math.round(tc / 10), groupe: "ajout", titre: ty.nom + " (mur " + mu.lettre + ")", avant: "—",
              apres: "à " + Lg_.fmt(tc / 100, 2) + " m du coin" + (z != null && !ty.w ? ", " + Math.round(z) + " cm du sol" : "") + (w ? ", " + Math.round(w) + " cm de large" : ""),
              conf: conf, note: noteVu(g), coche: conf !== "incertaine", possible: true,
              op: { k: "eq-ajout", type: g.type, cote: mu.i, L: mu.long, t: tc, prof: prof, x: P.x, y: P.y, z: z, w: w, a: ty.w ? Math.round(Math.atan2(mu.uy, mu.ux) * 180 / Math.PI) : null } });
          }
        });
      }

      // meubles : posés contre ce mur, à la place et à la largeur vues ; profondeur du catalogue
      if (quoi.meubles) {
        var C = Cat().CAT, FAM = Cat().FAM, pris = [];
        var gm = grouper(tous.filter(function (o) { return o.def.quoi === "meubles"; }), function (a, b) { return a.type === b.type; });
        gm.forEach(function (g) {
          var c = C[g.def.cat]; if (!c) return;
          var w = Math.max(20, g.t1 - g.t0), h = g.z0 != null && g.z1 - g.z0 > 10 ? g.z1 - g.z0 : c.h, tc = (g.t0 + g.t1) / 2, P = pt(mu, tc, c.d / 2 + 1);
          var ex = (p.meubles || []).filter(function (m) { return m.type === g.def.cat && pris.indexOf(m) < 0 && Math.hypot(m.x - P.x, m.y - P.y) < Math.max(60, w / 2); })[0];
          var conf = confiance(g);
          var m0 = { type: g.def.cat, nom: c.nom, x: Math.round(P.x), y: Math.round(P.y), a: ((angleMur(mu) % 360) + 360) % 360, w: Math.round(w), d: c.d, h: Math.round(h), z: c.z || 0, c: FAM[c.f] ? FAM[c.f].c : "#D8D4CA" };
          if (ex) {
            pris.push(ex);
            if (Math.hypot(ex.x - m0.x, ex.y - m0.y) < 15 && Math.abs(ex.w - m0.w) < 10) return;
            props.push({ cle: "mb:" + ex.id + ":" + Math.round(m0.x / 10) + ":" + Math.round(m0.y / 10), groupe: "modif", titre: c.nom + " (mur " + mu.lettre + ")", avant: Math.round(ex.w) + " cm de large, à sa place actuelle",
              apres: m0.w + " cm de large, à la place des photos", conf: conf, note: noteVu(g) + (ex.auto ? "" : " ; placé ou retouché par toi"), coche: conf !== "incertaine" && !!ex.auto, possible: true, op: { k: "mb-modif", id: ex.id, cote: mu.i, L: mu.long, t: tc, prof: c.d / 2 + 1, m: m0 } });
          } else {
            props.push({ cle: "mb+:" + mu.i + ":" + g.def.cat + ":" + Math.round(tc / 10), groupe: "ajout", titre: c.nom + " (mur " + mu.lettre + ")", avant: "—", apres: m0.w + " × " + m0.d + " cm, contre le mur",
              conf: conf, note: noteVu(g) + " ; profondeur supposée (" + c.d + " cm)", coche: conf !== "incertaine", possible: true, op: { k: "mb-ajout", cote: mu.i, L: mu.long, t: tc, prof: c.d / 2 + 1, m: m0 } });
          }
        });
      }
      vusParCote[mu.i] = true;
    });

    // --- sol et murs : couleurs et matières (moyennes des photos redressées)
    if (quoi.matieres) {
      var cs = toutes.filter(function (ph) { return ph.couleurs; }).map(function (ph) { return ph.couleurs; });
      // matières vues par Claude (si l'utilisateur l'a fait regarder) : préférées à celles devinées sur la texture
      var iaSol = toutes.map(function (ph) { return ph.iaMatieres && ph.iaMatieres.sol; }).filter(Boolean);
      var iaMur = toutes.map(function (ph) { return ph.iaMatieres && ph.iaMatieres.murs; }).filter(Boolean);
      if (cs.length || iaSol.length || iaMur.length) {
        var Rl_ = Rl();
        var champ = function (k) { return cs.map(function (c) { return c[k]; }).filter(Boolean); };
        var plusFrequent = function (v) { var n = {}; v.forEach(function (x) { n[x] = (n[x] || 0) + 1; }); return Object.keys(n).sort(function (a, b) { return n[b] - n[a]; })[0]; };
        var moyHex = function (v) {
          var s = [0, 0, 0]; v.forEach(function (h) { for (var i = 0; i < 3; i++) s[i] += parseInt(h.substr(1 + 2 * i, 2), 16); });
          return "#" + s.map(function (x) { var t = Math.round(x / v.length).toString(16); return t.length < 2 ? "0" + t : t; }).join("").toUpperCase();
        };
        var proche = function (a, b) { if (!a || !b) return false; var d = 0; for (var i = 0; i < 3; i++) d += Math.abs(parseInt(a.substr(1 + 2 * i, 2), 16) - parseInt(b.substr(1 + 2 * i, 2), 16)); return d < 36; };
        var note = "couleur moyenne de " + cs.length + " photo" + (cs.length > 1 ? "s" : "") + ", ombres et reflets écartés ; la lumière de la pièce la change un peu : compare avec un nuancier";
        var cm = champ("couleurMur"), mm = champ("matiereMur"), csol = champ("couleurSol"), msol = champ("matiereSol"), cp = champ("couleurPlafond"), sens = champ("sensSol");
        var noteIa = function (n) { return "reconnu par Claude sur " + n + " photo" + (n > 1 ? "s" : "") + " : vérifie"; };
        var noteMm = "deviné d'après la couleur et la texture : vérifie", noteMs = noteMm;
        if (iaMur.length) { mm = iaMur; noteMm = noteIa(iaMur.length); }
        if (iaSol.length) { msol = iaSol; noteMs = noteIa(iaSol.length); }
        if (cm.length) { var v1 = moyHex(cm); if (!proche(v1, p.couleurMurs)) props.push({ cle: "mat:cm:" + v1, groupe: "matiere", titre: "Couleur des murs", avant: p.couleurMurs || "—", apres: v1, couleur: [p.couleurMurs, v1], conf: "estimee", note: note, coche: true, possible: true, op: { k: "champ", champ: "couleurMurs", v: v1 } }); }
        if (mm.length) { var v2 = plusFrequent(mm); if (v2 !== p.matiereMurs) props.push({ cle: "mat:mm:" + v2, groupe: "matiere", titre: "Revêtement des murs", avant: p.matiereMurs ? Rl_.MURS[p.matiereMurs] || p.matiereMurs : "—", apres: Rl_.MURS[v2] || v2, conf: iaMur.length ? "estimee" : "incertaine", note: noteMm, coche: false, possible: true, op: { k: "champ", champ: "matiereMurs", v: v2 } }); }
        if (csol.length) { var v3 = moyHex(csol); if (!proche(v3, p.couleurSol)) props.push({ cle: "mat:cs:" + v3, groupe: "matiere", titre: "Couleur du sol", avant: p.couleurSol || "—", apres: v3, couleur: [p.couleurSol, v3], conf: "estimee", note: note, coche: true, possible: true, op: { k: "champ", champ: "couleurSol", v: v3 } }); }
        if (msol.length) { var v4 = plusFrequent(msol); if (v4 !== Lg_.solDe(p)) props.push({ cle: "mat:ms:" + v4, groupe: "matiere", titre: "Sol", avant: Rl_.SOLS[Lg_.solDe(p)] || Lg_.solDe(p), apres: Rl_.SOLS[v4] || v4, conf: iaSol.length ? "estimee" : "incertaine", note: noteMs, coche: false, possible: true, op: { k: "champ", champ: "sol", v: v4 } }); }
        if (cp.length) { var v5 = moyHex(cp); if (!proche(v5, p.couleurPlafond)) props.push({ cle: "mat:cp:" + v5, groupe: "matiere", titre: "Couleur du plafond", avant: p.couleurPlafond || "—", apres: v5, couleur: [p.couleurPlafond, v5], conf: "estimee", note: note, coche: true, possible: true, op: { k: "champ", champ: "couleurPlafond", v: v5 } }); }
        if (sens.length && (Lg_.solDe(p) === "parquet" || plusFrequent(msol) === "parquet")) { var v6 = plusFrequent(sens); if (v6 !== p.sensSol) props.push({ cle: "mat:ss:" + v6, groupe: "matiere", titre: "Sens des lames", avant: p.sensSol || "—", apres: v6 === "parallele" ? "le long du mur A" : "en travers du mur A", conf: "incertaine", note: "lu sur les lignes du parquet", coche: false, possible: true, op: { k: "champ", champ: "sensSol", v: v6 } }); }
      } else if (etat.photos.some(function (ph) { return ph.mur != null; })) manques.push("Couleurs et matières : pointe les 4 coins d'au moins un mur pour qu'elles soient lues.");
    }

    // le scan : longueurs mesurées depuis ses coins
    if (vuesScan.length || (etat.scan && etat.scan.resultat)) {
      var ps = window.Scan.propositions(p, etat.scan, quoi, l);
      // une longueur du scan remplace celle d'une photo du même mur (le scan voit les deux coins)
      ps.forEach(function (x) { if (x.op.k === "cote") props = props.filter(function (y) { return !(y.op.k === "cote" && y.op.cote === x.op.cote); }); });
      props = props.concat(ps);
      if (etat.scan.resultat.pose && etat.scan.resultat.pose.erreur) alertes.push((etat.scan.ar ? "Mesure : " : "Scan : ") + etat.scan.resultat.pose.erreur);
      else if (etat.scan.ar) { /* mesure en marchant : ce qui cloche est dit dans « erreur » */ }
      else if (etat.scan.resultat.pose && !etat.scan.resultat.pose.sur) alertes.push("Scan : les coins vus ne tombent pas bien sur le plan (écart de " + Math.round(etat.scan.resultat.pose.ecart * 10) / 10 + "°). Tout ce qui en vient est marqué incertain : vérifie-le.");
    }

    // refusées avant : proposées de nouveau seulement si elles ont changé (la clé contient la valeur)
    props.forEach(function (x) { if (etat.refus && etat.refus[x.cle]) { x.coche = false; x.dejaRefusee = true; } if (!x.possible) x.coche = false; });
    return { propositions: props, manques: manques, alertes: alertes };
  }

  // ------------------------------------------------------------ appliquer les propositions acceptées
  // Seule cette pièce change, sauf une longueur de mur partagé (dit dans la proposition). Une version est gardée avant.
  // Les longueurs d'abord : ce qui a été pointé sur un mur corrigé garde sa place relative sur la photo.
  function appliquer(l, pid, props) {
    var Lg_ = Lg(), M = Ma(), B = l.bati;
    function pieceDe() { return l.pieces.filter(function (q) { return q.id === pid; })[0]; }
    var p = pieceDe();
    if (!p || !B) return { ok: false, erreur: "Pièce introuvable." };
    var choisies = props.filter(function (x) { return x.coche && x.possible; }); if (!choisies.length) return { ok: true, faits: [] };
    M.garderVersion(l, "Avant l'affinage de « " + p.nom + " » par photos");
    var faits = [], laisses = [];
    // 1. les longueurs : la photo donne les proportions du mur, le plan son échelle ; un mur corrigé emmène ce qui est dessus
    choisies.filter(function (x) { return x.op.k === "cote"; }).forEach(function (x) {
      var o = x.op, p2 = pieceDe(); if (!p2 || !o.mur) return;
      var m = M.mur(B, o.mur); if (!m) return;
      if (!(p2.murIds[o.cote] && p2.murIds[o.cote][0] === m.id)) return;
      // une estimation ne change jamais une cote donnée au mètre, même celle d'un autre mur
      var r = M.coterCote(l, pid, o.cote, o.v, { origine: "photo" });
      if (r.ok) faits.push(x.titre);
      else laisses.push(x.titre + (r.conflits ? " : l'appliquer changerait " + r.conflits.map(function (c) { return "le mur " + c.lettre + " de « " + c.piece + " », que tu as donné à " + c.avant + " cm"; }).join(" et ") : ""));
    });
    p = pieceDe(); if (!p) return { ok: false, erreur: "La pièce a disparu en changeant ses murs : rien d'autre n'a été appliqué." };
    var ms = Lg_.murs(p);
    // une position lue le long d'un côté, ramenée à sa longueur actuelle (s'il vient d'être corrigé)
    function k(o) { var mu = ms[o.cote]; return mu && o.L ? mu.long / o.L : 1; }
    function ptCote(i, t, prof) { var mu = ms[i]; return { x: mu.a.x + mu.ux * t + mu.nx * (prof || 0), y: mu.a.y + mu.uy * t + mu.ny * (prof || 0) }; }
    // le mur du plan qui porte ce morceau du côté i de la pièce, et la position sur lui
    function surMur(i, t0, larg) {
      var ids = p.murIds && p.murIds[i]; if (!ids || !ids.length || !ms[i]) return null;
      var A = ptCote(i, t0), Bp = ptCote(i, t0 + larg), best = null;
      ids.forEach(function (id) {
        var m = M.mur(B, id), g = M.geo(B, m); if (!g) return;
        var ta = (A.x - g.a.x) * g.ux + (A.y - g.a.y) * g.uy, tb = (Bp.x - g.a.x) * g.ux + (Bp.y - g.a.y) * g.uy;
        var lo = Math.min(ta, tb), hi = Math.max(ta, tb), dedans = Math.min(hi, g.L) - Math.max(lo, 0);
        if (!best || dedans > best.dedans) best = { m: m, g: g, pos: Math.max(0, Math.min(g.L - (hi - lo), lo)), dedans: dedans };
      });
      return best;
    }
    // 2. le contenu de la pièce
    choisies.filter(function (x) { return x.op.k !== "cote"; }).forEach(function (x) {
      var o = x.op, kk = o.cote != null ? k(o) : 1;
      if (o.k === "ouv-ajout" || o.k === "ouv-modif") {
        var larg = o.larg * kk, s = surMur(o.cote, o.t0 * kk, larg); if (!s) return;
        var mid = { x: s.g.a.x + s.g.ux * (s.pos + larg / 2), y: s.g.a.y + s.g.uy * (s.pos + larg / 2) };
        var cote = Lg_.dedans(p, mid.x + s.g.nx * 20, mid.y + s.g.ny * 20) ? 1 : -1;
        if (o.k === "ouv-ajout") {
          var T = M.TYPES_OUVERTURE[o.type] || M.TYPES_OUVERTURE.porte;
          B.ouvertures.push({ id: M.id("o"), mur: s.m.id, type: o.type, pos: r1(s.pos), larg: r1(larg), haut: r1(o.haut || T.haut), allege: r1(o.allege != null ? o.allege : T.allege), cote: cote, charniere: 0, src: "photo", conf: x.conf === "observee" ? "photo" : "estime" });
        } else {
          var so = M.ouverture(B, o.id); if (!so) return;
          so.mur = s.m.id; so.pos = r1(s.pos); so.larg = r1(larg);
          if (o.haut != null) so.haut = r1(o.haut);
          if (o.allege != null && so.type === "fenetre") so.allege = r1(o.allege);
          if (o.type) so.type = o.type;
          so.src = "photo"; so.conf = x.conf === "observee" ? "photo" : "estime";
        }
      } else if (o.k === "ouv-suppr") {
        B.ouvertures = B.ouvertures.filter(function (y) { return y.id !== o.id; });
      } else if (o.k === "eq-ajout" || o.k === "eq-modif") {
        var P0 = o.cote != null && ms[o.cote] && o.t != null ? ptCote(o.cote, o.t * kk, o.prof) : { x: o.x, y: o.y };
        var e = o.k === "eq-ajout" ? { id: Lg_.id("e"), type: o.type } : (p.equipements || []).filter(function (y) { return y.id === o.id; })[0];
        if (!e) return;
        e.x = Math.round(P0.x); e.y = Math.round(P0.y); e.src = "photo";
        if (o.z != null) e.z = Math.round(o.z); if (o.w) e.w = Math.round(o.w * kk); if (o.a != null) e.a = o.a;
        if (o.k === "eq-ajout") p.equipements = (p.equipements || []).concat([e]);
      } else if (o.k === "mb-ajout" || o.k === "mb-modif") {
        var P1 = o.cote != null && ms[o.cote] && o.t != null ? ptCote(o.cote, o.t * kk, o.prof) : { x: o.m.x, y: o.m.y };
        var mb = o.k === "mb-ajout" ? JSON.parse(JSON.stringify(o.m)) : (p.meubles || []).filter(function (y) { return y.id === o.id; })[0];
        if (!mb) return;
        if (o.k === "mb-ajout") { mb.id = Lg_.id("m"); p.meubles = (p.meubles || []).concat([mb]); }
        else ["a", "h"].forEach(function (c) { mb[c] = o.m[c]; });
        mb.x = Math.round(P1.x); mb.y = Math.round(P1.y); mb.w = Math.round(o.m.w * kk);
        delete mb.auto; mb.src = "photo";   // un vrai meuble : une proposition d'aménagement le garde
      } else if (o.k === "hauteur") {   // la hauteur sous plafond de cette pièce (mesure en marchant)
        p.hsp = o.v; p.hauteur = o.v;
      } else if (o.k === "champ") {
        p[o.champ] = o.v;
        if (o.champ === "sol" && o.v !== "parquet") delete p.sensSol;
      }
      faits.push(x.titre);
    });
    M.deriver(l);
    M.journal(B, "« " + p.nom + " » affinée par photos : " + faits.length + " changement" + (faits.length > 1 ? "s" : ""));
    return { ok: true, faits: faits, laisses: laisses };
  }

  // ------------------------------------------------------------ reconnaissance des objets par Claude (facultative)
  // L'appli Android envoie une photo (pont AplombVision, clé de l'utilisateur) ; ici, sans réseau : la question posée,
  // la forme de la réponse attendue, et la lecture prudente de cette réponse. Ce que Claude propose n'est qu'une
  // proposition : l'objet reste « à vérifier » (aVoir) et ne compte pas tant que l'utilisateur ne l'a pas gardé.
  function typesVision(quoi) {
    return objets().filter(function (o) { return quoi[o.quoi]; });
  }
  function schemaVision(quoi) {
    var Rl_ = Rl(), types = typesVision(quoi).map(function (o) { return o.k; });
    var nb = { type: "number" };
    return {
      type: "object", additionalProperties: false, required: ["objets", "sol", "murs", "remarque"],
      properties: {
        objets: {
          type: "array", items: {
            type: "object", additionalProperties: false, required: ["type", "x0", "y0", "x1", "y1", "confiance", "detail"],
            properties: {
              type: { type: "string", enum: types.length ? types : ["aucun"] }, x0: nb, y0: nb, x1: nb, y1: nb,
              confiance: { type: "string", enum: ["haute", "moyenne", "basse"] }, detail: { type: "string" }
            }
          }
        },
        sol: { type: "string", enum: Object.keys(Rl_.SOLS).concat(["inconnu"]) },
        murs: { type: "string", enum: Object.keys(Rl_.MURS).concat(["inconnu"]) },
        remarque: { type: "string" }
      }
    };
  }
  function consignesVision(p, mu, ph, quoi) {
    var Rl_ = Rl(), types = typesVision(quoi), c = ph.coins || [], f = function (v) { return Math.round(v); };
    var t = [];
    t.push("Cette photo montre un mur d'une pièce (« " + (p.nom || "pièce") + " »). L'image fait " + f(ph.w) + " × " + f(ph.h) + " pixels ; l'origine (0, 0) est en haut à gauche.");
    if (c.length === 4 && !ph.coinsProvisoires) t.push("Le mur étudié (mur " + mu.lettre + ", " + Math.round(mu.long) + " cm de long, " + Math.round(p.hauteur || 250) + " cm de haut) est le quadrilatère dont les coins sont : bas gauche (" + f(c[0][0]) + ", " + f(c[0][1]) + "), bas droite (" + f(c[1][0]) + ", " + f(c[1][1]) + "), haut droite (" + f(c[2][0]) + ", " + f(c[2][1]) + "), haut gauche (" + f(c[3][0]) + ", " + f(c[3][1]) + ").");
    else t.push("Le mur étudié (mur " + mu.lettre + ", " + Math.round(mu.long) + " cm de long) est celui qui est en face, au centre de la photo.");
    if (types.length) {
      t.push("Repère seulement ce qui est sur ce mur ou posé contre lui, parmi ces sortes (clé : nom) :");
      types.forEach(function (o) { t.push("- " + o.k + " : " + o.nom); });
      t.push("Pour chaque objet, donne le cadre qui l'entoure au plus près sur l'image (x0, y0 en haut à gauche ; x1, y1 en bas à droite, en pixels de cette image). Pour une prise, un interrupteur, une bouche de VMC ou un tableau, le cadre de la plaque. Une porte ou une fenêtre : le cadre de l'ouverture avec son encadrement.");
      t.push("Ne devine rien de caché : un objet masqué ou douteux, mets-le seulement si tu le vois en partie, avec une confiance basse, et dis pourquoi dans « detail ». N'invente aucun réseau dans les murs. Ignore les autres murs, le plafond, les reflets et les objets posés en passant (sacs, cartons, vêtements).");
    } else t.push("Ne repère aucun objet (liste vide) : seules les matières comptent.");
    if (quoi.matieres) t.push("Dis aussi la matière du sol (" + Object.keys(Rl_.SOLS).map(function (k) { return k + " = " + Rl_.SOLS[k]; }).join(", ") + ") et celle du revêtement de ce mur (" + Object.keys(Rl_.MURS).map(function (k) { return k + " = " + Rl_.MURS[k]; }).join(", ") + "), ou « inconnu » si tu ne peux pas le voir.");
    else t.push("Pour le sol et les murs, réponds « inconnu ».");
    t.push("« remarque » : une phrase courte en français si la photo pose problème (floue, sombre, mur mal cadré), sinon une chaîne vide.");
    return t.join("\n");
  }
  function dansQuad(q, pt, marge) {
    // agrandi depuis son centre (marge : 0,1 = 10 %), puis test pair-impair
    var cx = 0, cy = 0; q.forEach(function (a) { cx += a[0] / 4; cy += a[1] / 4; });
    var g = q.map(function (a) { return [cx + (a[0] - cx) * (1 + marge), cy + (a[1] - cy) * (1 + marge)]; }), dedans = false;
    for (var i = 0, j = 3; i < 4; j = i++) {
      if ((g[i][1] > pt[1]) !== (g[j][1] > pt[1]) && pt[0] < (g[j][0] - g[i][0]) * (pt[1] - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) dedans = !dedans;
    }
    return dedans;
  }
  function boite(o) { var xs = o.pts.map(function (a) { return a[0]; }), ys = o.pts.map(function (a) { return a[1]; }); return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)]; }
  function recouvre(a, b) {
    var ix = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), iy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    var i = ix * iy, u = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - i;
    return u > 0 ? i / u : 0;
  }
  // texte : la réponse de Claude (JSON). Rend { ok, objets (à ajouter), matieres, ecartes, doublons, remarque } ou { ok: false, erreur }.
  function lireVision(texte, ph, quoi) {
    var r;
    try { r = typeof texte === "string" ? JSON.parse(texte) : texte; } catch (e) { return { ok: false, erreur: "Réponse illisible : rien n'a été ajouté." }; }
    if (!r || !Array.isArray(r.objets)) return { ok: false, erreur: "Réponse incomplète : rien n'a été ajouté." };
    var permis = {}; typesVision(quoi).forEach(function (o) { permis[o.k] = o; });
    var Rl_ = Rl(), quad = ph.coins && ph.coins.length === 4 ? ph.coins : null, diag = Math.hypot(ph.w, ph.h);
    var res = { ok: true, objets: [], matieres: {}, ecartes: 0, doublons: 0, remarque: typeof r.remarque === "string" ? r.remarque.slice(0, 300) : "" };
    var deja = (ph.objets || []).slice();
    r.objets.forEach(function (x, i) {
      var d = x && permis[x.type];
      var nums = d && [x.x0, x.y0, x.x1, x.y1].every(function (v) { return typeof v === "number" && isFinite(v); });
      if (!nums) { res.ecartes++; return; }
      var cl = function (v, m) { return Math.max(0, Math.min(m, v)); };
      var x0 = cl(Math.min(x.x0, x.x1), ph.w), x1 = cl(Math.max(x.x0, x.x1), ph.w), y0 = cl(Math.min(x.y0, x.y1), ph.h), y1 = cl(Math.max(x.y0, x.y1), ph.h);
      var centre = [(x0 + x1) / 2, (y0 + y1) / 2];
      if (quad && !dansQuad(quad, centre, d.quoi === "meubles" ? 0.15 : 0.06)) { res.ecartes++; return; }   // pas sur ce mur
      var o = { id: "ia" + Date.now().toString(36) + i, type: d.k, ia: true, aVoir: true, confiance: ["haute", "moyenne", "basse"].indexOf(x.confiance) >= 0 ? x.confiance : "basse", detail: typeof x.detail === "string" ? x.detail.slice(0, 200) : "" };
      if (d.forme === "point") o.pts = [centre];
      else {
        if (x1 - x0 < 4 || y1 - y0 < 4) { res.ecartes++; return; }
        o.pts = [[x0, y1], [x1, y1], [x1, y0], [x0, y0]];
      }
      // déjà pointé (ou déjà proposé) au même endroit : on ne le double pas
      var b = d.forme === "point" ? null : boite(o);
      var double = deja.some(function (e) {
        if (e.type !== o.type || !e.pts || !e.pts.length) return false;
        if (!b || e.pts.length === 1) { var a = e.pts.length === 1 ? e.pts[0] : [(boite(e)[0] + boite(e)[2]) / 2, (boite(e)[1] + boite(e)[3]) / 2]; return Math.hypot(a[0] - centre[0], a[1] - centre[1]) < 0.04 * diag; }
        return recouvre(boite(e), b) > 0.3;
      });
      if (double) { res.doublons++; return; }
      deja.push(o); res.objets.push(o);
    });
    if (quoi.matieres) {
      if (Rl_.SOLS[r.sol]) res.matieres.sol = r.sol;
      if (Rl_.MURS[r.murs]) res.matieres.murs = r.murs;
    }
    return res;
  }

  window.AffinagePhotos = { QUOI: QUOI, MODES: MODES, OBJETS: OBJETS, objets: objets, objet: objet, qualite: qualite, empreinte: empreinte, ecart: ecart, defauts: defauts,
    aGauche: aGauche, rattacher: rattacher, lireMur: lireMur, analyser: analyser, appliquer: appliquer,
    schemaVision: schemaVision, consignesVision: consignesVision, lireVision: lireVision };
})();
