// Les quantités « à tes cotes » des tutoriels de rénovation : cloison, carrelage au sol, ragréage, sol vinyle, bandes à
// joint, étanchéité, doublage, lissage, papier peint à décoller, dalle extérieure, tringle, détecteurs de fumée.
// Chargé avant chez-toi.js, qui l'appelle une fois (ChezToiRenovation) avec sa table des guides et ses outils.
// Les règles sont celles des guides (guides-src/reno_*.py) : la pièce ou le mur d'exemple redonne leurs chiffres.
"use strict";
window.ChezToiRenovation = function (G, o) {
  var L = o.L, C = window.Calepin, fmt = L.fmt, sup = o.sup, temps = o.temps;
  var INTERIEUR = ["sejour", "chambre", "bureau", "cuisine", "entree", "sdb", "wc", "buanderie"];
  function sacs(kg) { var n = Math.max(1, Math.ceil(kg / 25 - 1e-9)); return n + (n > 1 ? " sacs" : " sac") + " de 25 kg"; }
  function metres(cm) { return (cm / 100).toFixed(2).replace(".", ","); }            // 250 → 2,50
  function tour(p) { return L.perimetre(p) * 100 - o.largeurPortes(p); }   // cm, portes déduites

  // ------------------------------------------------------------ cloison : 72 mm, une porte de 80 cm, plaques de 1,20 m
  // La cloison court le long du mur choisi, à la même longueur ; l'ossature suit la hauteur (tableau du guide).
  G["cloison-placo"] = { types: ["chambre", "sejour", "bureau"], murs: "un",
    murDefaut: function (p) { return [L.murs(p).reduce(function (a, b) { return b.long < a.long ? b : a; }).i]; },
    calcul: function (c) {
      var p = c.p, mu = L.murs(p)[c.murs[0]], lg = mu.long, H = p.hauteur || 250, n = [];
      var pas = H <= 250 ? 60 : H <= 275 ? 40 : 60, double = H > 275, plaques = Math.ceil(2 * lg / 120 - 1e-9);
      var axes = Math.ceil(lg / pas - 1e-9) + 1, montants = (axes - 1 + 2 + 1) * (double ? 2 : 1);
      var rails = Math.ceil((2 * lg + 30) / 300 - 1e-9), laine = Math.max(1, (lg * H - 80 * 204) / 10000);
      var resiliente = (2 * lg - 80 + 2 * H) / 100, chevilles = Math.ceil(lg / 60 - 1e-9) + 1 + Math.ceil((lg - 80) / 60 - 1e-9) + 1 + 2 * (Math.floor(H / 60) + 1);
      var joints = Math.ceil(lg / 120 - 1e-9) - 1 + Math.max(0, Math.ceil((lg - 60) / 120 - 1e-9)), bande = (joints * H - (joints ? 204 : 0) + 4 * H + 2 * lg) / 100;
      var longP = [250, 260, 280, 300].filter(function (x) { return x >= H; })[0];
      n.push("Calculé pour une cloison aussi longue que le mur " + mu.lettre + " (" + L.m(lg) + "), avec une porte de 80 cm. Choisis le mur auquel elle est parallèle.");
      if (H > 305) n.push("<b>Plus de 3,05 m sous plafond :</b> l'ossature de 48 mm ne suffit plus. Demande le tableau du fabricant ou un professionnel ; ne te sers pas de ces quantités.");
      else if (double) n.push("Plafond à " + L.m(H) + " : montants doublés, dos à dos, tous les 60 cm. Ils sont comptés par paires.");
      else if (pas === 40) n.push("Plafond à " + L.m(H) + " : montants resserrés à 40 cm.");
      if (/sdb|wc|buanderie/.test(p.type)) n.push("Pièce d'eau : plaques hydrofuges sur la face humide.");
      return { chiffres: [[L.m(lg), "de cloison"], [plaques + " plaques", "plus 1 en réserve"], [montants + " montants", "réserve comprise"]],
        table: [L.m(lg) + " → " + plaques + " plaques", fmt((2 * lg + 30) / 100, 1) + " m → " + rails + (rails > 1 ? " rails" : " rail"), montants + " montants", fmt(laine, 1) + " m²", plaques * 27 + " vis", fmt(bande, 0) + " m"],
        materiel: { "Plaques de plâtre BA13": plaques + " + 1 en réserve" + (longP ? " (" + metres(longP) + " × 1,20 m)" : ""), "Rails de 48 mm": rails + " de 3 m",
          "Montants de 48 mm": montants + (longP ? " de " + metres(longP) + " m" : ""), "Laine en panneaux de 45 mm": fmt(sup(laine), 0) + " m²", "Bande résiliente": fmt(sup(resiliente), 0) + " m",
          "Vis à plaque de 25 mm": Math.ceil(plaques * 27 / 250 - 1e-9) + " boîte(s) de 250", "Vis métal sur métal": Math.ceil(montants * 4 / 50 - 1e-9) + " boîte(s) de 50", "Chevilles à frapper": chevilles + "",
          "Bande à joint": fmt(sup(bande), 0) + " m", "Enduit à joint": fmt(sup(2 * lg * H / 10000 * 0.5), 0) + " kg" },
        notes: n, plan: { murs: c.murs } };
    } };

  // ------------------------------------------------------------ carrelage : carreaux de 45 cm, joint de 4 mm, 5 mm au bord
  var K = { c: 45, joint: 0.4, jeu: 0.5 };
  // Comme dans le guide : on compare « un carreau au milieu » et « un joint au milieu », on garde les coupes les plus larges.
  function centrer(long) {
    var pas = K.c + K.joint, utile = long - 2 * K.jeu, r = null;
    [true, false].forEach(function (carreau) {
      var k = Math.floor((utile + K.joint) / pas + 1e-9); if ((k % 2 === 1) !== carreau) k--;
      if (k < 0) return;
      var coupe = (utile - k * pas - K.joint) / 2;
      if (!r || coupe > r.coupe) r = { entiers: k, coupe: coupe, carreau: carreau };
    });
    return r;
  }
  function calepiner(p) {
    var i = L.plusLongMur(p), t = L.angleMur(p, i) * Math.PI / 180, ux = Math.cos(t), uy = Math.sin(t), vx = -uy, vy = ux, pas = K.c + K.joint;
    var dedans = C.retrait(p.coins.map(function (q) { return [q.x * ux + q.y * uy, q.x * vx + q.y * vy]; }), K.jeu), r = { poses: [], entiers: 0, coupes: 0 };
    var us = dedans.map(function (q) { return q[0]; }), vs = dedans.map(function (q) { return q[1]; });
    var u0 = Math.min.apply(null, us), u1 = Math.max.apply(null, us), v0 = Math.min.apply(null, vs), v1 = Math.max.apply(null, vs);
    r.x = centrer(u1 - u0 + 2 * K.jeu); r.y = centrer(v1 - v0 + 2 * K.jeu);
    if (!r.x || !r.y) return r;
    var du = u0 + r.x.coupe - K.c, dv = v0 + r.y.coupe - K.c;
    for (var u = du; u < u1; u += pas) for (var v = dv; v < v1; v += pas) {
      var f = C.decouper(dedans, u, v, u + K.c, v + K.c), a = f.length >= 3 ? C.aire(f) : 0;
      if (a < 4) continue;
      var entier = a > K.c * K.c - 2; r[entier ? "entiers" : "coupes"]++;
      r.poses.push({ entier: entier, pts: f.map(function (q) { return [q[0] * ux + q[1] * vx, q[0] * uy + q[1] * vy]; }) });
    }
    return r;
  }
  G["carreler-sol"] = { types: ["cuisine", "sdb", "entree", "wc", "buanderie", "sejour"], calcul: function (c) {
    var p = c.p, S = L.surfaceSol(p), kg = S * 7, cal = C && C.retrait ? calepiner(p) : null, n = [], tp = tour(p) / 100;
    var bords = cal && cal.x && cal.y ? fmt(cal.x.coupe, 0) + " et " + fmt(cal.y.coupe, 0) + " cm" : null;
    if (bords) {
      n.push("Sur le plan : carreaux de 45 cm, " + cal.entiers + " entiers et " + cal.coupes + " à couper (en vert). Dans la longueur, " + (cal.x.carreau ? "un carreau" : "un joint") + " tombe au milieu ; dans la largeur, " + (cal.y.carreau ? "un carreau" : "un joint") + ".");
      if (Math.min(cal.x.coupe, cal.y.coupe) < 10) n.push("Une coupe de bord fait moins de 10 cm : décale le tracé d'un seul côté, ou choisis une autre taille de carreau.");
    }
    if (L.angles(p).sortants) n.push("Pièce non rectangulaire : les bords des décrochés ont leurs propres coupes, visibles sur le plan.");
    if (/sdb|wc|buanderie/.test(p.type)) n.push("Pièce d'eau : l'étanchéité se fait avant le carrelage, au moins autour de la douche et de la baignoire.");
    n.push("Pour une autre taille de carreau, reprends la quantité de colle dans le tableau du guide.");
    return { chiffres: [[fmt(S, 1) + " m²", "au sol"], [fmt(sup(S * 1.1), 0) + " m²", "de carreaux (+10 %)"], [sacs(kg).replace(" de 25 kg", ""), "de colle de 25 kg"]], entete: [[fmt(S, 1) + " m²", "ta pièce"]],
      table: [fmt(S, 1) + " → " + fmt(sup(S * 1.1), 0) + " m²", fmt(S, 1) + " × 7 → " + fmt(kg, 0) + " kg", bords, "≈ " + fmt(sup(S * 0.25), 0) + " kg", fmt(tp, 1) + " m"],
      materiel: { "Carreaux de grès cérame": fmt(sup(S * 1.1), 0) + " m² (+10 %)", "Mortier-colle C2": sacs(kg), "Primaire d'accrochage": fmt(sup(S * 0.15, 0.5), 1) + " L", "Mortier joint": fmt(sup(S * 0.25), 0) + " kg",
        "Croisillons nivelants 4 mm": (cal && cal.poses.length ? Math.ceil(cal.poses.length * 3 / 50) * 50 : Math.ceil(S * 20 / 50) * 50) + "", "Plinthes carrelées et barre de seuil": fmt(sup(tp * 1.05, 0.5), 1) + " m" },
      notes: n, plan: { calques: cal && cal.poses.length ? [{ type: "svg", f: function (X, Y) {
        return cal.poses.map(function (q) { return '<polygon points="' + q.pts.map(function (a) { return X(a[0]).toFixed(1) + "," + Y(a[1]).toFixed(1); }).join(" ") + '" fill="' + (q.entier ? "#EDE9DF" : "#BFE0C8") + '" stroke="#A19C90" stroke-width=".6"/>'; }).join("");
      } }] : [] } };
  } };

  // ------------------------------------------------------------ ragréage : 1,5 kg par m² et par millimètre
  G["ragreage"] = { types: INTERIEUR, calcul: function (c) {
    var p = c.p, S = L.surfaceSol(p), EP = 4, kg = S * EP * 1.5, nb = Math.max(1, Math.ceil(kg / 25 - 1e-9)), P = L.perimetre(p);
    var n = ["Calculé pour 4 mm en moyenne, comme dans l'exemple. Relève tes creux d'abord (étape 1), puis lis la ligne qui te correspond."];
    n.push([2, 3, 4, 5, 6].map(function (e) { return e + " mm : " + sacs(S * e * 1.5).replace(" de 25 kg", ""); }).join(" · ") + ", de 25 kg.");
    if (S > 20) n.push("Plus de 20 m² : la pâte fige en vingt minutes environ. Coule en plusieurs fois, zone par zone, ou prévois une personne de plus au malaxeur.");
    return { chiffres: [[fmt(S, 1) + " m²", "au sol"], [fmt(kg, 0) + " kg", "pour 4 mm"], [nb + "", nb > 1 ? "sacs de 25 kg" : "sac de 25 kg"]], entete: [[fmt(S, 1) + " m²", "ta pièce"]],
      table: [fmt(S, 1) + " × 4 × 1,5 → " + fmt(kg, 0) + " kg", nb + " × 6 → " + nb * 6 + " L", fmt(sup(S * 0.12, 0.5), 1) + " L", fmt(sup(P), 0) + " m"],
      materiel: { "Ragréage autolissant P3": sacs(kg) + " (4 mm en moyenne)", "Primaire d'accrochage": fmt(sup(S * 0.12, 0.5), 1) + " L", "Bande de mousse": fmt(sup(P), 0) + " m" }, notes: n };
  } };

  // ------------------------------------------------------------ sol vinyle : lames de 122 × 18 cm
  G["sol-vinyle-clipse"] = { types: INTERIEUR, calcul: function (c) {
    var p = c.p, S = L.surfaceSol(p), i = L.plusLongMur(p), lg = L.lignes(p, L.angleMur(p, i), 18, 18), n = [], tp = tour(p) / 100;
    var portee = Math.max.apply(null, [L.murs(p)[i].long, lg.largeur]), jeu = portee <= 600 ? 0.6 : portee / 1000;
    var utile = lg.largeur - 2 * jeu, reste = utile % 18, entiere = reste < 0.1, seule = !entiere && reste >= 12, premiere = seule || entiere ? 18 : (reste + 18) / 2;
    n.push("Lames dans le sens du mur " + L.murs(p)[i].lettre + ", le plus long. Vérifie aussi la lumière : on pose de préférence vers la fenêtre.");
    if (entiere) n.push("La largeur tombe juste : première et dernière rangées entières.");
    else if (seule) n.push("La dernière rangée fera " + fmt(reste, 1) + " cm : rien à recouper au départ.");
    else n.push((reste < 5 ? "La dernière rangée ne ferait que " + fmt(reste, 1) + " cm : recoupe" : "Il resterait " + fmt(reste, 1) + " cm pour la dernière rangée. Pour deux bords pareils, recoupe") + " la première à " + fmt(premiere, 1) + " cm.");
    if (portee > 600) n.push("Pièce de plus de 6 m : laisse " + fmt(sup(jeu * 10), 0) + " mm de vide au bord au lieu de 6, sauf si ta notice demande davantage.");
    if (portee > 1000) n.push("<b>Plus de 10 m :</b> la notice peut imposer une barre de séparation au milieu. Vérifie avant d'acheter.");
    if (p.type === "sdb") n.push("Salle de bains : seulement si la notice de la lame l'autorise.");
    return { chiffres: [[fmt(S, 1) + " m²", "au sol"], [fmt(S * 1.1, 1) + " m²", "de lames (+10 %)"], [fmt(tp * 1.05, 1) + " m", "de plinthes"]], entete: [[fmt(S, 1) + " m²", "ta pièce"], [fmt(S * 1.1, 1) + " m²", "de lames"]],
      table: [fmt(S, 1) + " × 1,10 → " + fmt(S * 1.1, 1) + " m²", entiere || seule ? "18 cm, entière" : "(" + fmt(reste, 1) + " + 18) ÷ 2 → " + fmt(premiere, 1) + " cm", fmt(tp, 1) + " → " + fmt(tp * 1.05, 1) + " m", fmt(S * 1.1, 1) + " ÷ m² par carton"],
      materiel: { "Lames vinyle à clipser": fmt(S * 1.1, 1) + " m² (+10 %)", "Cales de 6 mm": Math.ceil(L.perimetre(p) * 100 / 40 / 2 + 2) + "", "Plinthes": fmt(tp * 1.05, 1) + " m",
        "Barre de seuil et ses vis": Math.max(1, p.ouvertures.filter(function (x) { return x.type === "porte" || x.type === "passage"; }).length) + "" },
      notes: n, plan: { calques: [{ type: "lignes", lignes: L.lignes(p, L.angleMur(p, i), 18, entiere ? 18 : premiere + jeu), couleur: "#C9A26B", epaisseur: 1 }] } };
  } };

  // ------------------------------------------------------------ les murs choisis : angles touchés, longueur, noms
  // Un angle entre deux murs choisis compte une fois. rentrant : au fond d'un coin ; sortant : le coin qui avance.
  function coins(p, murs) {
    var ms = L.murs(p), n = ms.length, vus = {}, r = { rentrants: 0, sortants: 0 }, s = 0;
    ms.forEach(function (m) { s += m.a.x * m.b.y - m.b.x * m.a.y; });
    murs.forEach(function (i) { vus[i] = vus[(i + 1) % n] = true; });
    Object.keys(vus).forEach(function (k) {
      var avant = ms[(+k + n - 1) % n], apres = ms[+k], x = avant.ux * apres.uy - avant.uy * apres.ux;
      if (Math.abs(x) < 0.05 || avant.ouvert || apres.ouvert) return;   // dans l'alignement, ou contre un côté ouvert
      if (x * s > 0) r.rentrants++; else r.sortants++;
    });
    return r;
  }
  function longueur(p, murs) { var ms = L.murs(p); return murs.reduce(function (s, i) { return s + ms[i].long; }, 0); }   // cm
  function lettres(p, murs) { var ms = L.murs(p); return (murs.length > 1 ? "murs " : "mur ") + murs.map(function (i) { return ms[i].lettre; }).join(", "); }
  function litres(l) { return fmt(sup(l, 0.5), 1) + " L"; }
  function deA(a, b, unite) { return (a === b ? fmt(a, 0) : fmt(a, 0) + " à " + fmt(b, 0)) + (unite ? " " + unite : ""); }

  // ------------------------------------------------------------ bandes à joint : plaques de 1,20 m, 0,3 à 0,5 kg par m²
  G["bandes-placo"] = { types: INTERIEUR, murs: "plusieurs",
    murDefaut: function (p) { var placo = L.murs(p).filter(function (m) { return m.nature === "placo" && !m.ouvert; }).map(function (m) { return m.i; }); return placo.length ? placo : [L.plusLongMur(p)]; },
    calcul: function (c) {
      var p = c.p, H = p.hauteur || 250, S = L.surfaceMurs(p, c.murs), a = coins(p, c.murs), ms = L.murs(p), n = [];
      // Un joint tous les 1,20 m, un en travers au-dessus de 3 m, le raccord avec le plafond, puis les angles.
      var bande = c.murs.reduce(function (s, i) { return s + Math.max(0, Math.ceil(ms[i].long / 120 - 1e-9) - 1) * H + ms[i].long * (H > 300 ? 2 : 1); }, 0) + a.rentrants * H;
      var m = sup(bande * 1.1 / 100), kg = sup(S * 0.5);
      n.push("Une seule face est comptée : celle de cette pièce. Pour l'autre côté d'une cloison, refais le calcul dans la pièce d'à côté.");
      n.push("Coche seulement les murs en plaques de plâtre. Le plafond n'est pas compté, sauf son raccord avec ces murs.");
      if (a.sortants) n.push((a.sortants > 1 ? a.sortants + " angles sortants" : "Un angle sortant") + " : bande armée ou cornière sur toute la hauteur.");
      if (H > 300) n.push("Plus de 3 m sous plafond : un joint en travers est compté en plus.");
      var mat = { "Bande à joint papier": fmt(m, 0) + " m", "Enduit à joint à prise normale": fmt(kg, 0) + " kg", "Abrasif grain 120 et 180": Math.max(2, Math.ceil(S / 5 - 1e-9)) + " feuilles", "Sous-couche pour plaques": litres(S / 8) };
      if (a.sortants) mat["Bande armée ou cornière"] = fmt(sup(a.sortants * H / 100, 0.5), 1) + " m";
      return { chiffres: [[fmt(S, 1) + " m²", "de plaques (" + lettres(p, c.murs) + ")"], [fmt(m, 0) + " m", "de bande"], [fmt(kg, 0) + " kg", "d'enduit en poudre"]],
        table: [fmt(S, 1) + " m² → " + deA(sup(S * 0.3), kg, "kg"), "≈ " + fmt(m, 0) + " m", fmt(kg, 0) + " kg → " + fmt(kg * 0.42, 1) + " L"], materiel: mat,
        // Les durées du guide sont celles de 20 m² ; elles suivent la surface, avec un minimum.
        durees: { "Contrôler et reboucher": temps(S * 3, 20), "Poser les bandes": temps(S * 6, 30), "Faire les angles": temps(S * 3, 20), "Couvrir, puis finir large": temps(S * 6, 30) + " + 8 h de séchage", "Poncer et bloquer": temps(S * 4.5, 30) },
        notes: n, plan: { murs: c.murs } };
    } };

  // ------------------------------------------------------------ étanchéité : 0,8 kg par m² en deux couches
  // Les murs qui touchent la douche ou la baignoire, sur 2 m de haut et 20 cm de plus de chaque côté, le sol, et sa
  // remontée de 10 cm. Le receveur et la baignoire ne sont pas enduits : leur place est déduite du sol.
  function zoneDouche(p) {
    var r = { appareils: 0, murs: 0, contre: 0, angles: 0, sol: 0, liste: [] };
    p.equipements.forEach(function (e) {
      if (e.type !== "douche" && e.type !== "baignoire") return;
      var t = L.EQUIPEMENTS[e.type], w = (e.w || t.w) / 2, d = (e.d || t.d) / 2, a = (e.a || 0) * Math.PI / 180, touches = 0;
      var pts = [[-w, -d], [w, -d], [w, d], [-w, d]].map(function (q) { return [e.x + q[0] * Math.cos(a) - q[1] * Math.sin(a), e.y + q[0] * Math.sin(a) + q[1] * Math.cos(a)]; });
      r.appareils++; r.sol += 4 * w * d;
      L.murs(p).forEach(function (m) {
        if (m.ouvert) return;
        var ts = pts.map(function (q) { return { t: (q[0] - m.a.x) * m.ux + (q[1] - m.a.y) * m.uy, d: (q[0] - m.a.x) * m.nx + (q[1] - m.a.y) * m.ny }; }).filter(function (q) { return Math.abs(q.d) < 10; });
        if (ts.length < 2) return;   // un côté entier de la douche contre ce mur
        var t0 = Math.max(0, Math.min.apply(null, ts.map(function (q) { return q.t; }))), t1 = Math.min(m.long, Math.max.apply(null, ts.map(function (q) { return q.t; })));
        if (t1 - t0 < 10) return;
        touches++; r.contre += t1 - t0; r.murs += Math.min(m.long, t1 + 20) - Math.max(0, t0 - 20); r.liste.push(m.i);
      });
      r.angles += Math.max(0, touches - 1);
    });
    return r;
  }
  G["etancheite-carrelage"] = { types: ["sdb", "wc", "buanderie"], calcul: function (c) {
    var p = c.p, z = zoneDouche(p), H = Math.min(200, p.hauteur || 250), sol = Math.max(0, L.surfaceSol(p) - z.sol / 10000), bord = Math.max(0, tour(p) - z.contre) / 100, n = [];
    var murs = z.murs * H / 10000, S = sol + bord * 0.1 + murs, kg = sup(S * 0.8), m = sup(bord + z.contre / 100 + z.angles * H / 100);
    if (!z.appareils) n.push("<b>Pas encore de douche ni de baignoire dans « " + L.echapper(p.nom) + " » :</b> seul le sol est compté. Ajoute-les à tes cotes pour avoir les murs.");
    else if (!z.liste.length) n.push("Ta douche ou ta baignoire ne touche aucun mur sur le plan : rapproche-la du mur pour que celui-ci soit compté.");
    else n.push("Murs comptés jusqu'à 2 m de haut, avec 20 cm de plus de chaque côté : " + fmt(murs, 1) + " m². Sol : " + fmt(sol, 1) + " m², sans la place de la douche ou de la baignoire, avec une remontée de 10 cm.");
    n.push("Derrière le lavabo, ajoute la bande que tu traces : elle n'est pas comptée.");
    return { chiffres: [[fmt(S, 1) + " m²", "à étancher"], [fmt(kg, 0) + " kg", "de résine, deux couches"], [fmt(m, 0) + " m", "de bandes"]],
      table: [fmt(S, 1) + " m² → " + fmt(S * 0.8, 1) + " kg", "≈ " + fmt(m, 0) + " m", fmt(S, 1) + " m² → " + fmt(S * 0.4, 1) + " kg"],
      materiel: { "Résine d'étanchéité (SPEC)": fmt(kg, 0) + " kg", "Bandes d'étanchéité": fmt(m, 0) + " m", "Silicone sanitaire": Math.max(1, Math.ceil(m / 12 - 1e-9)) + (m > 12 ? " cartouches" : " cartouche") },
      notes: n, plan: { murs: z.liste, familles: ["eau", "sanitaire"] } };
  } };

  // ------------------------------------------------------------ doublage collé : panneaux de 1,20 m, 2 à 2,5 kg de mortier par m²
  G["doublage-isolant"] = { types: INTERIEUR.concat(["garage"]), murs: "un",
    murDefaut: function (p) { return [L.murs(p).filter(function (m) { return !m.ouvert; }).reduce(function (a, b) { var pa = a.nature === "plein", pb = b.nature === "plein"; return pa !== pb ? (pb ? b : a) : b.long > a.long ? b : a; }).i]; },
    calcul: function (c) {
      var p = c.p, mu = L.murs(p)[c.murs[0]], lg = mu.long, H = p.hauteur || 250, nb = Math.ceil(lg / 120 - 1e-9), A = nb * 1.2 * H / 100, n = [];
      var plots = 4 * Math.max(5, Math.ceil(H / 250 * 7 - 1e-9)), a = coins(p, c.murs), bande = sup(((nb - 1) * H + (a.rentrants + a.sortants) * H + lg) * 1.1 / 100);
      var haut = [250, 260, 270, 280, 300].filter(function (x) { return x >= H; })[0], S = L.surfaceMur(p, mu.i);
      if (mu.nature === "placo" || mu.nature === "carreau") n.push("Le mur " + mu.lettre + " est noté comme une cloison légère. Le doublage isolant va sur un mur extérieur.");
      if (H > 300) n.push("<b>Plus de 3 m de haut :</b> fais appel à un professionnel qualifié ; ne te sers pas de ces quantités.");
      function sur(types) { return p.equipements.filter(function (e) { if (types.indexOf(e.type) < 0) return false; var s = L.surQuelMur(p, e.x, e.y); return s.mur.i === mu.i && s.d < 40; }).length; }
      var prises = sur(["prise", "interrupteur"]), radiateurs = sur(["radiateur"]), devant = [];
      if (prises) devant.push(prises > 1 ? prises + " prises ou interrupteurs" : "une prise ou un interrupteur");
      if (radiateurs) devant.push(radiateurs > 1 ? radiateurs + " radiateurs" : "un radiateur");
      if (devant.length) n.push("Sur ce mur : " + devant.join(" et ") + ". À avancer de 12 à 14 cm avant de coller les panneaux.");
      if (L.ouverturesDuMur(p, mu.i).length) n.push("Portes et fenêtres : les panneaux sont comptés entiers, leurs chutes servent rarement ailleurs.");
      return { chiffres: [[nb + (nb > 1 ? " panneaux" : " panneau"), "de 1,20 m de large"], [metres(H - 1) + " m", "hauteur de coupe"], [nb * plots + " plots", "de mortier"]],
        table: [metres(lg) + " ÷ 1,20 → " + nb + (nb > 1 ? " panneaux" : " panneau"), nb + " × " + plots + " = " + nb * plots, fmt(H, 0) + " − 1 = " + fmt(H - 1, 0) + " cm"],
        materiel: { "Panneaux de doublage": nb + (haut ? " (" + metres(haut) + " × 1,20 m)" : ""), "Mortier adhésif": deA(sup(A * 2, 5), sup(A * 2.5, 5), "kg"), "Bande et enduit à joint": fmt(bande, 0) + " m", "Sous-couche pour plaques": litres(S / 8) },
        notes: n, plan: { murs: [mu.i] } };
    } };

  // ------------------------------------------------------------ lissage : 1 kg par m² et par passe, deux passes
  G["lisser-mur"] = { types: INTERIEUR, murs: "plusieurs", calcul: function (c) {
    var p = c.p, S = L.surfaceMurs(p, c.murs), kg = sup(S * 2), n = ["Portes et fenêtres déduites."];
    if (S > 15) n.push("Plus de 15 m² : fais un mur après l'autre. L'enduit frais ne s'arrête jamais au milieu d'un mur.");
    return { chiffres: [[fmt(S, 1) + " m²", "à lisser (" + lettres(p, c.murs) + ")"], [fmt(kg, 0) + " kg", "d'enduit, deux passes"], [litres(S / 8), "de sous-couche"]], entete: [[fmt(S, 1) + " m²", "tes murs"]],
      table: [fmt(S, 1) + " × 2 → " + fmt(kg, 0) + " kg", "→ " + litres(S / 8), "→ " + temps(30 + S * 24, 40)],
      materiel: { "Enduit de lissage en pâte": fmt(kg, 0) + " kg", "Abrasif grain 120 et 180": Math.max(2, Math.ceil(S * 0.6 - 1e-9)) + " feuilles", "Sous-couche universelle": litres(S / 8) },
      durees: { "Couvrir tout le mur": temps(S * 9, 20), "Croiser la deuxième passe": temps(S * 9, 20), "Poncer à la lumière rasante": temps(S * 6, 20), "Bloquer avec la sous-couche": temps(S * 3, 15) + " + séchage" },
      notes: n, plan: { murs: c.murs } };
  } };

  // ------------------------------------------------------------ papier peint à décoller : 0,5 L d'eau par m² et par passage
  G["decoller-papier-peint"] = { types: ["chambre", "sejour", "bureau", "entree", "cuisine"], murs: "tous", calcul: function (c) {
    var p = c.p, S = L.surfaceMurs(p, c.murs), eau = sup(S), n = ["Portes et fenêtres déduites. Pour deux couches de papier, compte deux fois plus de sacs et de temps."];
    if (c.murs.some(function (i) { return L.murs(p)[i].nature === "placo"; })) n.push("Un de ces murs est en plaques de plâtre : pas de vapeur ni de rouleau à griffes dessus, et le moins d'eau possible.");
    return { chiffres: [[fmt(S, 1) + " m²", "à décoller (" + lettres(p, c.murs) + ")"], [fmt(eau, 0) + " L", "d'eau, deux passages"], [temps(120 + S * 11, 130), "en tout, hors séchage"]],
      table: [fmt(S, 1) + " × 2 × 0,5 → " + fmt(eau, 0) + " L", fmt(S, 1) + " m² → " + temps(120 + S * 11, 130), fmt(S, 1) + " m² → " + fmt(sup(S * 0.5), 0) + " kg"],
      materiel: { "Liquide vaisselle ou décollant": Math.ceil(eau / 5 - 1e-9) + (eau > 5 ? " doses" : " dose"), "Sacs à gravats": deA(Math.ceil(S / 7.5 - 1e-9), Math.ceil(S / 5 - 1e-9), "") },
      durees: { "Retirer le dessus": temps(S * 2, 15), "Mouiller et attendre": temps(S, 20), "Décoller à plat": temps(S * 6, 30), "Laver la colle": temps(S * 2, 15) + " + séchage" },
      notes: n, plan: { murs: c.murs } };
  } };

  // ------------------------------------------------------------ dalle extérieure : 10 cm de béton à 350 kg de ciment par m³
  G["dalle-exterieure"] = { types: ["exterieur"], calcul: function (c) {
    var p = c.p, S = L.surfaceSol(p), P = L.perimetre(p), V = S * 0.1, kg = V * 350, nb = Math.max(1, Math.ceil(kg / 35 - 1e-9)), bords = p.ouverts || {}, n = [];
    var contre = p.type === "exterieur" && Object.keys(bords).length ? L.murs(p).reduce(function (s, m) { return s + (bords[m.i] ? 0 : m.long); }, 0) / 100 : 0;
    if (p.type !== "exterieur") n.push("« " + L.echapper(p.nom) + " » n'est pas marquée « Extérieur ». Ajoute à tes cotes une zone extérieure de la taille de ta dalle.");
    if (S > 10) n.push("<b>Plus de 10 m² :</b> une dalle de cette taille se confie à un maçon. Si ta dalle est plus petite que cette zone, ajoute à tes cotes une zone extérieure de sa taille.");
    n.push("Calculé pour 10 cm d'épaisseur. Pour 12 cm : " + Math.ceil(S * 0.12 * 10 - 1e-9) + " sacs de ciment et " + fmt(sup(S * 0.12 * 2, 0.1), 1) + " t de mélange.");
    if (contre) n.push("Contre la maison : " + fmt(contre, 1) + " m de bande de désolidarisation, et pas de planche de ce côté.");
    var mat = { "Ciment": nb + (nb > 1 ? " sacs" : " sac") + " de 35 kg", "Mélange sable et gravier": fmt(sup(V * 2, 0.1), 1) + " t", "Gravier concassé": fmt(sup(S * 0.165, 0.1), 1) + " m³", "Sable": fmt(sup(S * 0.05, 0.1), 1) + " m³",
      "Treillis soudé et cales": fmt(sup(S), 0) + " m² + " + Math.ceil(S * 2 - 1e-9) + " cales", "Film polyéthylène": fmt(sup(S + P * 0.2), 0) + " m²", "Planches et piquets": fmt(sup(P - contre, 0.5), 1) + " m", "Géotextile": fmt(sup(S + P * 0.2), 0) + " m²" };
    if (contre) mat["Bande de désolidarisation"] = fmt(sup(contre, 0.5), 1) + " m";
    return { chiffres: [[fmt(S, 1) + " m²", "de dalle"], [fmt(V, 2) + " m³", "de béton"], [nb + (nb > 1 ? " sacs" : " sac"), "de ciment de 35 kg"]],
      table: [fmt(S, 1) + " × 0,10 = " + fmt(V, 2) + " m³", fmt(V, 2) + " × 350 = " + fmt(kg, 0) + " kg, " + nb + (nb > 1 ? " sacs" : " sac"), "≈ " + fmt(kg / 2, 0) + " L"], materiel: mat,
      durees: { "Creuser et tasser": temps(S * 40, 60), "Mélanger le béton": temps(S * 20, 40), "Couler et tirer": temps(S * 20, 60) }, notes: n };
  } };

  // ------------------------------------------------------------ tringle : la fenêtre et 20 cm de chaque côté
  G["tringle-store"] = { types: ["chambre", "sejour", "bureau", "cuisine"], calcul: function (c) {
    var p = c.p, ms = L.murs(p), n = [], f = p.ouvertures.filter(function (x) { return x.type === "fenetre" || x.type === "porte-fenetre" || x.type === "baie"; });
    if (!f.length) return { notes: ["Pas encore de fenêtre dans « " + L.echapper(p.nom) + " » : ajoute-la à tes cotes pour avoir la longueur de la tringle."] };
    var l = f.map(function (x) { return x.larg + 40; }), supports = l.reduce(function (s, x) { return s + (x > 180 ? 3 : 2); }, 0);
    f.forEach(function (x) {
      var mu = ms[x.mur], gauche = x.pos, droite = mu.long - x.pos - x.larg, h = (p.hauteur || 250) - (x.allege || 0) - x.haut;
      if (Math.min(gauche, droite) < 20) n.push("Fenêtre du mur " + mu.lettre + " : " + fmt(Math.max(0, Math.min(gauche, droite)), 0) + " cm seulement d'un côté, avant l'angle. Prends une tringle plus courte de ce côté.");
      if (h < 15) n.push("Fenêtre du mur " + mu.lettre + " : " + fmt(Math.max(0, h), 0) + " cm au-dessus du cadre. Regarde plutôt une fixation au plafond.");
      if (x.larg > 300) n.push("Fenêtre du mur " + mu.lettre + " : plus de 3 m de large, demande à un poseur.");
    });
    n.push("Un store se mesure sur la fenêtre elle-même, à trois hauteurs : le plan ne suffit pas.");
    return { chiffres: f.map(function (x, i) { return [metres(l[i]) + " m", "de tringle, mur " + ms[x.mur].lettre]; }),
      table: [f.map(function (x, i) { return fmt(x.larg, 0) + " + 2 × 20 = " + fmt(l[i], 0) + " cm"; }).join(" ; "), l.map(function (x) { return fmt(x, 0) + " × 2 → " + metres(x * 2) + " m"; }).join(" ; ")],
      materiel: { "Tringle et ses supports": f.length + " (" + l.map(function (x) { return metres(x) + " m"; }).join(" ; ") + ")", "Chevilles et vis": supports * 2 + "" },
      notes: n, plan: { murs: f.map(function (x) { return x.mur; }) } };
  } };

  // ------------------------------------------------------------ détecteurs de fumée : un par étage habité
  G["detecteur-fumee"] = { maison: true, calcul: function (c) {
    var etages = {}, noms = { "0": "rez-de-chaussée", "9": "combles" }, n = [];
    c.pieces.forEach(function (p) { if (p.type !== "exterieur" && p.type !== "garage") { var e = p.etage || 0; (etages[e] = etages[e] || []).push(p); } });
    var cles = Object.keys(etages).sort(function (a, b) { return a - b; }), nb = cles.length;
    if (!nb) return { notes: ["Ajoute les pièces de ton logement à tes cotes pour compter les étages."] };
    cles.forEach(function (e) {
      var couloir = etages[e].filter(function (p) { return p.type === "entree"; })[0], ch = etages[e].filter(function (p) { return p.type === "chambre"; }).length;
      var nom = noms[e] || (e < 0 ? "sous-sol" : e === "1" ? "1er étage" : e + "e étage");
      n.push("<b>" + nom.charAt(0).toUpperCase() + nom.slice(1) + "</b> : " + (couloir ? "dans « " + L.echapper(couloir.nom) + " »" : "dans le passage" + (ch ? " qui mène aux chambres" : "")) + ", au plafond, loin de la cuisine et de la salle de bains.");
      if (couloir && Math.max.apply(null, L.murs(couloir).map(function (m) { return m.long; })) > 1000) { nb++; n.push("« " + L.echapper(couloir.nom) + " » fait plus de 10 m de long : un deuxième détecteur y est compté."); }
    });
    return { chiffres: [[nb + "", nb > 1 ? "détecteurs" : "détecteur"], [cles.length + "", cles.length > 1 ? "étages" : "étage"]], table: [nb + ""], materiel: { "Détecteur de fumée": nb + "", "Chevilles et vis": nb * 2 + "" }, notes: n };
  } };
};
