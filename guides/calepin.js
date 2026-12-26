// Plafond suspendu : le calepinage d'une pièce saisie dans « Mon plan ». Utilisé par « Chez toi » (plan des plaques)
// et par la vue 3D (3d/plafond-piece.js) : les deux montrent exactement la même pose.
"use strict";
(function () {
  var L = window.Logement;
  if (!L) return;

  var PAS = 50;                 // entraxe des fourrures (cm)
  var LONG = 250, LARG = 120;   // plaque BA13
  var TYPES = ["sejour", "chambre", "bureau", "entree", "cuisine", "sdb"];

  // La pièce du plafond : celle choisie dans le guide, sinon la première qui s'y prête (même règle que « Chez toi »).
  function piece(l) {
    var choix = (l.choix && l.choix["plafond-suspendu"]) || {};
    return l.pieces.filter(function (q) { return q.id === choix.piece; })[0] ||
      TYPES.map(function (t) { return l.pieces.filter(function (q) { return q.type === t; })[0]; }).filter(Boolean)[0] ||
      l.pieces.filter(function (q) { return q.type !== "exterieur"; })[0] || null;
  }

  // Découpe du contour de la pièce par le rectangle d'une plaque (Sutherland-Hodgman).
  function decouper(poly, x0, y0, x1, y1) {
    [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]].forEach(function (c) {
      var k = c[0], lim = c[1], s = c[2], r = [];
      for (var i = 0; i < poly.length; i++) {
        var a = poly[i], b = poly[(i + 1) % poly.length], da = (a[k] - lim) * s, db = (b[k] - lim) * s;
        if (da >= 0) r.push(a);
        if ((da >= 0) !== (db >= 0)) { var t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      }
      poly = r;
    });
    return poly;
  }
  function aire(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }

  // Combien de plaques entières faut-il pour tailler tous les morceaux ? Les chutes resservent, sans tourner les
  // morceaux (les bords amincis doivent rester dans le même sens).
  function plaquesNecessaires(morceaux) {
    var libres = [], n = 0;
    morceaux.slice().sort(function (a, b) { return b.larg * b.long - a.larg * a.long; }).forEach(function (m) {
      var choix = -1;
      libres.forEach(function (f, i) {
        if (f[0] + 0.5 >= m.larg && f[1] + 0.5 >= m.long && (choix < 0 || f[0] * f[1] < libres[choix][0] * libres[choix][1])) choix = i;
      });
      var f = choix < 0 ? (n++, [LARG, LONG]) : libres.splice(choix, 1)[0];
      if (f[0] - m.larg > 10) libres.push([f[0] - m.larg, f[1]]);
      if (f[1] - m.long > 10) libres.push([m.larg, f[1] - m.long]);
    });
    return n;
  }

  // La règle du tutoriel : la première suspente à 60 cm au plus du mur, 1,20 m au plus entre deux, la dernière à 60 cm au
  // plus du mur, et une à 20 cm au plus de chaque raccord. Toujours sous une vraie solive : sans solive, on n'invente rien.
  var BORD = 60, ENTRE = 120, PRES = 20, BARRE = 300, BOUT = 60;

  // Les raccords d'une ligne de plus de 3 m : barres entières, en commençant une ligne sur deux par le petit bout (raccords
  // en alternance) ; le raccord recule jusqu'à une solive pour pouvoir y mettre sa suspente. Pas de bout de moins de 60 cm.
  function raccorder(f, croisees, inverse) {
    var r = [], pos = f.u0, reste = f.u1 - f.u0 - BARRE * (Math.ceil((f.u1 - f.u0) / BARRE - 1e-9) - 1);
    while (f.u1 - pos > BARRE + 0.01) {
      var b = inverse && !r.length ? Math.max(BOUT, reste) : BARRE, fin = f.u1 - pos - b;
      if (fin > 0.01 && fin < BOUT) b -= BOUT - fin;
      var u = pos + b;
      if (croisees && !croisees.some(function (x) { return Math.abs(x - u) <= PRES + 1e-6; })) {
        var avant = croisees.filter(function (x) { return x + PRES < u && x + PRES > pos + 30; }).pop();
        if (avant != null) u = avant + PRES;
      }
      r.push(u); pos = u;
    }
    return r;
  }

  // Repère de calcul : u le long des fourrures, v en travers. Les plaques ont leur longueur en v.
  // inconnu : le plafond n'est pas décrit (ni solives, ni béton) ; impossibles : les lignes sans aucune solive au-dessus ;
  // ecarts : les lignes où les solives sont trop écartées pour la règle.
  function calculer(p) {
    var inconnu = p.solives == null, sol = inconnu || p.solives < 0 ? null : p.solives, a0 = L.angleMur(p, 0);
    var angle = sol === 0 ? a0 + 90 : a0;           // fourrures perpendiculaires aux solives
    var t = angle * Math.PI / 180, ux = Math.cos(t), uy = Math.sin(t), vx = -uy, vy = ux;
    var poly = p.coins.map(function (c) { return [c.x * ux + c.y * uy, c.x * vx + c.y * vy]; });
    var us = poly.map(function (q) { return q[0]; }), vs = poly.map(function (q) { return q[1]; });
    var u0 = Math.min.apply(null, us), u1 = Math.max.apply(null, us), v0 = Math.min.apply(null, vs), v1 = Math.max.apply(null, vs);

    var fourrures = [];
    L.lignes(p, angle, PAS, PAS).lignes.forEach(function (li) { li.seg.forEach(function (s) { if (s[1] - s[0] > 1) fourrures.push({ v: li.v, u0: s[0], u1: s[1] }); }); });

    var solives = [];
    if (sol != null) L.lignes(p, angle + 90, p.entraxeSolives, p.entraxeSolives / 3).lignes.forEach(function (li) {
      li.seg.forEach(function (s) {
        // Dans le repère tourné de 90°, « v » de la solive est -u d'ici, et son « u » est notre v.
        solives.push({ u: -li.v, v0: s[0], v1: s[1] });
      });
    });
    solives.sort(function (a, b) { return a.u - b.u; });

    // Suspentes : sur les solives (une sur deux ou trois, 1,20 m au plus) ; dans le béton, tous les 1,20 m.
    var suspentes = [], impossibles = [], ecarts = [], lignes = [];
    fourrures.forEach(function (f) { if (lignes.indexOf(f.v) < 0) lignes.push(f.v); });
    fourrures.forEach(function (f) {
      var lg = f.u1 - f.u0, points = [], croisees = null, alterne = lignes.indexOf(f.v) % 2 === 1;
      if (inconnu) { f.raccords = raccorder(f, null, alterne); return; }
      if (sol != null) {
        croisees = solives.filter(function (s) { return s.u > f.u0 + 3 && s.u < f.u1 - 3 && f.v >= s.v0 && f.v <= s.v1; }).map(function (s) { return s.u; });
        f.raccords = raccorder(f, croisees, alterne);
        if (!croisees.length) { impossibles.push(f); return; }
        var dernier = f.u0;
        croisees.forEach(function (u, i) {
          var suivant = i + 1 < croisees.length ? croisees[i + 1] : f.u1;
          if (!points.length ? (suivant - f.u0 > 60 || i === croisees.length - 1) : (suivant - dernier > 120 || (i === croisees.length - 1 && f.u1 - dernier > 60))) { points.push(u); dernier = u; }
        });
      } else {
        f.raccords = raccorder(f, null, alterne);
        var n = Math.ceil(lg / 120 - 1e-9) + 1; for (var k = 0; k < n; k++) points.push(f.u0 + 5 + (lg - 10) * (n === 1 ? 0.5 : k / (n - 1)));
      }
      // Une suspente près de chaque raccord, s'il n'y en a pas déjà une.
      f.raccords.forEach(function (r) {
        function pres(x) { return Math.abs(x - r) <= PRES + 1e-6; }
        if (points.some(pres)) return;
        var libre = croisees ? croisees.filter(pres).sort(function (a, b) { return Math.abs(a - r) - Math.abs(b - r); })[0] : r + 10;
        if (libre != null) points.push(libre); else if (ecarts.indexOf(f) < 0) ecarts.push(f);
      });
      points.sort(function (a, b) { return a - b; });
      if (croisees && (points[0] - f.u0 > BORD + 0.5 || f.u1 - points[points.length - 1] > BORD + 0.5 || points.some(function (x, i) { return i && x - points[i - 1] > ENTRE + 0.5; })) && ecarts.indexOf(f) < 0) ecarts.push(f);
      points.forEach(function (u) { suspentes.push({ u: u, v: f.v }); });
    });

    // Plaques : colonnes de 1,20 m, joints d'about décalés d'une colonne à l'autre, toujours sous une fourrure.
    // Si la dernière colonne devait faire moins de 30 cm, on commence par une demi-plaque.
    var reste = (u1 - u0) % LARG, depart = reste > 0.5 && reste < 30 && u1 - u0 > LARG ? 60 : LARG;
    var morceaux = [], colonne = 0, precedent = null;
    for (var u = u0; u < u1 - 0.5; colonne++) {
      var larg = Math.min(colonne === 0 ? depart : LARG, u1 - u);
      // Premier morceau de la colonne : joint décalé d'au moins 50 cm de la colonne voisine, sans finir par une languette.
      var v = v0, premier = [LONG, 150, 100, 200, 50].filter(function (d) {
        var fin = v1 - v0 - d; if (fin > 0) fin = fin % LONG;
        return (precedent == null || Math.abs(d - precedent) >= 50) && (fin <= 0.5 || fin >= 40);
      })[0] || (colonne % 2 ? 150 : LONG);
      precedent = premier;
      while (v < v1 - 0.5) {
        var long = Math.min(v === v0 ? premier : LONG, v1 - v);
        var forme = decouper(poly, u, v, u + larg, v + long);
        if (forme.length >= 3 && aire(forme) > 100) {
          var mu = forme.map(function (q) { return q[0]; }), mv = forme.map(function (q) { return q[1]; });
          var bu = Math.min.apply(null, mu), bv = Math.min.apply(null, mv);
          var dim = { larg: Math.max.apply(null, mu) - bu, long: Math.max.apply(null, mv) - bv };
          morceaux.push({ n: morceaux.length + 1, forme: forme, u: bu, v: bv, larg: dim.larg, long: dim.long,
            entiere: aire(forme) >= (LARG - 1) * (LONG - 1), biais: aire(forme) < dim.larg * dim.long - 100 });
        }
        v += long;
      }
      u += larg;
    }

    // Vis de 25 mm (tous les 30 cm sur chaque fourrure, morceau par morceau) et longueur des joints entre plaques (m).
    var vis = 0, joints = {};
    morceaux.forEach(function (m) {
      fourrures.forEach(function (f) {
        if (f.v < m.v - 0.1 || f.v > m.v + m.long + 0.1) return;
        var a = Math.max(f.u0, m.u), b = Math.min(f.u1, m.u + m.larg);
        if (b - a > 3) vis += Math.ceil((b - a - 3) / 30) + 1;
      });
      m.forme.forEach(function (a, i) {
        var b = m.forme[(i + 1) % m.forme.length];
        var cle = [a, b].map(function (q) { return Math.round(q[0]) + "," + Math.round(q[1]); }).sort().join("|");
        joints[cle] = Math.hypot(b[0] - a[0], b[1] - a[1]) / 100;
      });
    });
    var bande = Object.keys(joints).reduce(function (s, c) { return s + joints[c]; }, 0);

    return { vis: vis, bande: bande, piece: p, angle: angle, sol: sol, poly: poly, u0: u0, u1: u1, v0: v0, v1: v1, ux: ux, uy: uy, vx: vx, vy: vy,
      fourrures: fourrures, solives: solives, suspentes: suspentes, inconnu: inconnu, impossibles: impossibles, ecarts: ecarts,
      raccords: fourrures.reduce(function (s, f) { return s + f.raccords.length; }, 0), morceaux: morceaux, plaques: plaquesNecessaires(morceaux) };
  }

  // Le plan de calepinage (vu comme le plan de la pièce) et la liste des découpes.
  function dessin(c) {
    function xy(q) { return [q[0] * c.ux + q[1] * c.vx, q[0] * c.uy + q[1] * c.vy]; }
    var coins = c.piece.coins, xs = coins.map(function (q) { return q.x; }), ys = coins.map(function (q) { return q.y; });
    var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys), W = Math.max.apply(null, xs) - x0, H = Math.max.apply(null, ys) - y0;
    var k = Math.min(324 / W, 360 / H), mg = 8;
    function P(q) { var r = xy(q); return [(mg + (r[0] - x0) * k).toFixed(1), (mg + (r[1] - y0) * k).toFixed(1)]; }
    var s = ['<svg viewBox="0 0 ' + (W * k + 2 * mg).toFixed(0) + " " + (H * k + 2 * mg).toFixed(0) + '" role="img" aria-label="Plan de pose des plaques" style="max-width:100%;background:#fff;border-radius:8px">'];
    c.morceaux.forEach(function (m) {
      s.push('<polygon points="' + m.forme.map(function (q) { return P(q).join(","); }).join(" ") + '" fill="' + (m.entiere ? "#EFEDE6" : "#FFE7A8") + '" stroke="#222420" stroke-width="1.4"/>');
    });
    c.fourrures.forEach(function (f) {
      var a = P([f.u0, f.v]), b = P([f.u1, f.v]);
      s.push('<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="#5B8FD6" stroke-width="1" stroke-dasharray="4 4"/>');
    });
    c.morceaux.forEach(function (m) {
      var cu = 0, cv = 0; m.forme.forEach(function (q) { cu += q[0] / m.forme.length; cv += q[1] / m.forme.length; });
      var o = P([cu, cv]);
      s.push('<circle cx="' + o[0] + '" cy="' + o[1] + '" r="9" fill="#222420"/><text x="' + o[0] + '" y="' + (+o[1] + 3.6) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">' + m.n + "</text>");
    });
    s.push("</svg>");
    var entieres = c.morceaux.filter(function (m) { return m.entiere; }).map(function (m) { return m.n; });
    var coupes = c.morceaux.filter(function (m) { return !m.entiere; }).map(function (m) {
      return "<li><b>" + m.n + "</b> : " + Math.round(m.larg) + " × " + Math.round(m.long) + " cm" + (m.biais ? " (avec une entaille ou un biais à reporter)" : "") + "</li>";
    });
    var etroites = c.morceaux.filter(function (m) { return !m.entiere && Math.min(m.larg, m.long) < 20; }).map(function (m) { return m.n; });
    return '<p class="ct-sous"><b>Calepinage des plaques</b> : pose dans l\'ordre des numéros. Longueur de la plaque en travers des fourrures (pointillés bleus), joints décalés.</p>' +
      '<div class="ct-plan">' + s.join("") + "</div>" +
      (entieres.length ? '<p class="ct-sous">Plaques entières (2,50 × 1,20 m) : ' + entieres.join(", ") + ".</p>" : "") +
      (coupes.length ? '<p class="ct-sous">À découper (largeur × longueur, retire 5 mm pour le jeu au mur) :</p><ul class="ct-notes">' + coupes.join("") + "</ul>" : "") +
      (etroites.length ? '<p class="ct-sous">' + (etroites.length > 1 ? "Morceaux étroits" : "Morceau étroit") + " : " + etroites.join(", ") + ". Tu peux décaler le départ de la pose pour " + (etroites.length > 1 ? "les élargir" : "l'élargir") + ".</p>" : "");
  }

  // Le contour d'une pièce rentré de « e » vers l'intérieur (jeu au mur d'un parquet, d'un carrelage) : chaque côté
  // glisse parallèlement à lui-même, les nouveaux coins sont à la rencontre de deux côtés voisins.
  function retrait(poly, e) {
    var s = 0, n = poly.length;
    for (var i = 0; i < n; i++) { var a = poly[i], b = poly[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; }
    var k = s > 0 ? 1 : -1;
    function cote(i) {
      var a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      var nx = -dy / l * k, ny = dx / l * k;
      return { p: [a[0] + nx * e, a[1] + ny * e], d: [dx / l, dy / l], n: [nx, ny] };
    }
    return poly.map(function (q, i) {
      var c1 = cote((i + n - 1) % n), c2 = cote(i), den = c1.d[0] * c2.d[1] - c1.d[1] * c2.d[0];
      if (Math.abs(den) < 1e-6) return [q[0] + c2.n[0] * e, q[1] + c2.n[1] * e];
      var t = ((c2.p[0] - c1.p[0]) * c2.d[1] - (c2.p[1] - c1.p[1]) * c2.d[0]) / den;
      return [c1.p[0] + c1.d[0] * t, c1.p[1] + c1.d[1] * t];
    });
  }

  window.Calepin = { piece: piece, calculer: calculer, dessin: dessin, LONG: LONG, LARG: LARG, decouper: decouper, aire: aire, retrait: retrait };
})();
