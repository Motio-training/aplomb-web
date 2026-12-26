// La fabrication d'un meuble de l'atelier : techniques d'assemblage, perçages calculés sur la vraie géométrie,
// et plan de perçage de chaque pièce (SVG). S'appuie sur atelier.js (Atelier) ; appelé par Atelier.calculer.
//
// Principe : chaque perçage est d'abord un point du meuble (en mm) et la direction de la mèche. On cherche ensuite
// la pièce qui le reçoit et on le ramène sur sa face ou son chant : les cotes viennent de la géométrie, jamais d'un barème.
"use strict";
(function () {
  function sous(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function plus(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function fois(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function ps(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function pv(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function unit(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function fmt(x) { return String(Math.round(x * 10) / 10).replace(".", ","); }
  function E(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ------------------------------------------------------------ les techniques
  // outils : ce qu'il faut dans la caisse (noms de la caisse à outils de l'appli).
  var TECHNIQUES = {
    vis: {
      nom: "Vis à bois", court: "Vis", niveau: 1, invisible: false, demontable: false, solidite: 2,
      outils: ["Perceuse-visseuse", "Forets à bois", "Fraisoir"],
      avantages: "Le plus simple et le plus rapide. Avec de la colle, c'est solide, et une erreur se rattrape en dévissant.",
      limites: "Les têtes de vis se voient sur les côtés : on les cache avec des cache-vis ou de l'enduit. Dans l'aggloméré, une vis trop serrée foire.",
      convient: function (c) { return c.ep >= 15; }
    },
    tourillons: {
      nom: "Tourillons collés", court: "Tourillons", niveau: 2, invisible: true, demontable: false, solidite: 3,
      outils: ["Perceuse-visseuse", "Forets à bois", "Gabarit de tourillonnage"],
      avantages: "Rien ne se voit, et les pièces se placent toutes seules au montage. Collé, c'est l'assemblage des meubles qui durent.",
      limites: "Demande de la précision : un trou décalé de 1 mm décale la pièce. Une fois collé, ça ne se démonte plus.",
      convient: function (c) { return c.ep >= 15; }
    },
    lamelles: {
      nom: "Lamelles (type Lamello)", court: "Lamelles", niveau: 2, invisible: true, demontable: false, solidite: 3,
      outils: ["Lamelleuse"],
      avantages: "Invisible et rapide : la machine fait les deux rainures au même réglage, les pièces s'alignent d'elles-mêmes. La lamelle gonfle avec la colle et serre l'assemblage.",
      limites: "Il faut une lamelleuse. Dans l'aggloméré mélaminé, la tenue est moins bonne que dans le bois massif, le contreplaqué ou le MDF.",
      convient: function (c) { return c.ep >= 12; }
    },
    poches: {
      nom: "Vis biaises (trous de poche)", court: "Vis biaises", niveau: 1, invisible: true, demontable: true, solidite: 2,
      outils: ["Perceuse-visseuse", "Gabarit de perçage pour vis biaises"],
      avantages: "Aucun trou sur la face extérieure : les vis entrent en biais depuis la face cachée. Rapide, solide, et sans serre-joint compliqué.",
      limites: "Les poches se voient sur la face où on les perce : on les met dessous ou derrière. Moins bonne tenue dans l'aggloméré.",
      convient: function (c) { return c.ep >= 15; }
    },
    equerres: {
      nom: "Équerres métalliques", court: "Équerres", niveau: 0, invisible: false, demontable: true, solidite: 1,
      outils: ["Perceuse-visseuse"],
      avantages: "Aucun réglage, seulement une perceuse : le plus facile pour un premier meuble. Se démonte.",
      limites: "Les équerres se voient à l'intérieur, et le meuble est moins rigide : à réserver aux petits meubles et aux étagères peu chargées.",
      convient: function (c) { return true; }
    },
    demontable: {
      nom: "Excentriques et tourillons (démontable)", court: "Démontable", niveau: 3, invisible: true, demontable: true, solidite: 2,
      outils: ["Perceuse-visseuse", "Forets à bois", "Mèche Forstner Ø 15 mm", "Gabarit de tourillonnage"],
      avantages: "Le système des meubles en kit : le meuble se démonte et se remonte autant de fois que tu veux, pour un déménagement par exemple.",
      limites: "Le plus précis à percer : trois perçages par connecteur, à la bonne profondeur. Suis le plan au millimètre.",
      convient: function (c) { return c.ep >= 16; }
    }
  };
  var ORDRE = ["vis", "tourillons", "lamelles", "poches", "equerres", "demontable"];

  // Ce que la caisse à outils contient (null si on ne le sait pas : page ouverte hors de l'appli).
  function outilsDispo() {
    try {
      var p = window.AplombAtelier && window.AplombAtelier.outils ? window.AplombAtelier : (window.parent !== window && window.parent.AplombAtelier && window.parent.AplombAtelier.outils ? window.parent.AplombAtelier : null);
      if (p) return JSON.parse(p.outils());
    } catch (e) { }
    return null;
  }
  // Classe les techniques pour ce meuble : faisable avec la caisse, adaptée au panneau, au but choisi.
  function conseiller(pr, R) {
    var A = window.Atelier, M = A.MAT[pr.params.mat] || A.MAT.mela18, ep = M.ep || 18, agglo = /mela/.test(pr.params.mat || "mela18");
    var massif = /pin|chene|noyer/.test(pr.params.mat || ""), dispo = outilsDispo(), but = pr.params.but || "solide";
    var grand = R && R.dims ? R.dims[2] > 1200 || R.dims[0] > 1200 : false;
    return ORDRE.map(function (k) {
      var T = TECHNIQUES[k], manque = dispo ? T.outils.filter(function (o) { return dispo.indexOf(o) < 0; }) : [];
      var score = T.solidite * 2 - T.niveau;
      if (!T.convient({ ep: ep })) score -= 20;
      if (but === "invisible" && T.invisible) score += 4;
      if (but === "invisible" && !T.invisible) score -= 3;
      if (but === "demontable" && T.demontable) score += 5;
      if (but === "simple") score += 3 - T.niveau * 2;
      if (but === "solide") score += T.solidite * 2;
      if (agglo && (k === "lamelles" || k === "poches")) score -= 2;
      if (agglo && k === "demontable") score += 1;
      if (massif && (k === "tourillons" || k === "lamelles")) score += 2;
      if (grand && k === "equerres") score -= 4;
      if (manque.length) score -= 6 + manque.length;
      return { cle: k, T: T, manque: manque, score: score, inconnu: !dispo, possible: T.convient({ ep: ep }) };
    }).sort(function (a, b) { return b.score - a.score; });
  }
  function choisie(pr, R) {
    var c = pr.params.assemblage;
    if (c && TECHNIQUES[c]) return c;
    return conseiller(pr, R)[0].cle;
  }

  // ------------------------------------------------------------ géométrie des pièces
  function local(q, P) { var d = sous(P, q.o); return [ps(d, q.u), ps(d, q.v), ps(d, q.w)]; }
  function monde(q, s, t, r) { return plus(q.o, plus(fois(q.u, s), plus(fois(q.v, t), fois(q.w, r)))); }
  function dansPoly(pts, x, y, tol) {
    var c = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var a = pts[i], b = pts[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    if (c) return true;
    if (!tol) return false;
    for (i = 0, j = pts.length - 1; i < pts.length; j = i++) if (distSeg([x, y], pts[j], pts[i]) <= tol) return true;
    return false;
  }
  function distSeg(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  function bornes(pts) {
    var b = [1e9, 1e9, -1e9, -1e9];
    pts.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); });
    return b;
  }
  function estPanneau(q) { var M = window.Atelier.MAT[q.mat]; return M && (M.type === "panneau" || M.type === "barre"); }

  // Chaque pièce ramenée à une plaque : w traverse l'épaisseur, (u, v) est la grande face. Les générateurs posent parfois
  // le profil de face et tirent la profondeur (meuble dessiné) : le profil a alors l'épaisseur du panneau, on le retourne.
  function plaque(q) {
    var M = window.Atelier.MAT[q.mat], b = bornes(q.pts), h = b[3] - b[1], w0 = b[2] - b[0];
    var pl = { src: q, nom: q.nom, mat: q.mat, rep: q.rep, o: q.o, u: q.u, v: q.v, w: q.w, ep: q.ep, pts: q.pts, trous: [] };
    if (M && M.ep && q.ep > M.ep + 1) {
      if (Math.abs(h - M.ep) < 1.5 && w0 > h) {
        pl.o = plus(q.o, fois(q.v, b[1])); pl.u = q.u; pl.v = q.w; pl.w = q.v; pl.ep = h;
        // Aux bouts coupés en biais, la plaque prend la longueur au milieu de l'épaisseur.
        var mi = milieuX(q.pts, b[1] + h / 2, b);
        pl.pts = [[mi[0], 0], [mi[1], 0], [mi[1], q.ep], [mi[0], q.ep]];
      } else if (Math.abs(w0 - M.ep) < 1.5 && h > w0) {
        pl.o = plus(q.o, fois(q.u, b[0])); pl.u = q.v; pl.v = q.w; pl.w = q.u; pl.ep = w0;
        var mj = milieuY(q.pts, b[0] + w0 / 2, b);
        pl.pts = [[mj[0], 0], [mj[1], 0], [mj[1], q.ep], [mj[0], q.ep]];
      }
    }
    return pl;
  }
  function milieuX(pts, y, b) {   // étendue en x du profil à la hauteur y
    var xs = [];
    pts.forEach(function (a, i) { var c = pts[(i + 1) % pts.length]; if ((a[1] - y) * (c[1] - y) <= 0 && a[1] !== c[1]) xs.push(a[0] + (c[0] - a[0]) * (y - a[1]) / (c[1] - a[1])); });
    return xs.length >= 2 ? [Math.min.apply(null, xs), Math.max.apply(null, xs)] : [b[0], b[2]];
  }
  function milieuY(pts, x, b) {
    var ys = [];
    pts.forEach(function (a, i) { var c = pts[(i + 1) % pts.length]; if ((a[0] - x) * (c[0] - x) <= 0 && a[0] !== c[0]) ys.push(a[1] + (c[1] - a[1]) * (x - a[0]) / (c[0] - a[0])); });
    return ys.length >= 2 ? [Math.min.apply(null, ys), Math.max.apply(null, ys)] : [b[1], b[3]];
  }
  // Normale sortante de l'arête i du profil, dans le plan (u, v) puis dans le meuble.
  function normale2(pts, i) {
    var a = pts[i], c = pts[(i + 1) % pts.length], ex = c[0] - a[0], ey = c[1] - a[1], l = Math.hypot(ex, ey) || 1, n = [ey / l, -ex / l];
    var g = [0, 0]; pts.forEach(function (p) { g[0] += p[0] / pts.length; g[1] += p[1] / pts.length; });
    if (n[0] * ((a[0] + c[0]) / 2 - g[0]) + n[1] * ((a[1] + c[1]) / 2 - g[1]) < 0) n = [-n[0], -n[1]];
    return n;
  }
  function normaleArete(Q, i) { var n = normale2(Q.pts, i); return unit(plus(fois(Q.u, n[0]), fois(Q.v, n[1]))); }

  // Ramène un perçage sur la pièce qui le reçoit : face A (côté r = 0), face B (r = ep) ou chant (arête i).
  function poser(R, op) {
    // Le point peut tomber un peu devant la surface (cases repérées au centimètre) : on avance jusqu'à 4 mm.
    for (var pas = 0.6; pas < 5; pas += 1.1) if (poser1(R, op, plus(op.p, fois(op.n, pas)))) return true;
    return false;
  }
  function poser1(R, op, P) {
    for (var i = 0; i < R.plaques.length; i++) {
      var q = R.plaques[i];
      if (!estPanneau(q) || q.ep < 6) continue;
      var l = local(q, P);
      if (l[2] < -0.2 || l[2] > q.ep + 0.2 || !dansPoly(q.pts, l[0], l[1], 0.3)) continue;
      var nw = ps(op.n, q.w), t = { d: op.d, prof: op.prof, nom: op.nom, quoi: op.quoi, long: op.long, larg: op.larg };
      if (op.long) { var dl = op.dir || [1, 0, 0]; t.du = ps(dl, q.u); t.dv = ps(dl, q.v); }
      var l0 = local(q, op.p);
      if (nw > 0.7) { t.face = "A"; t.s = l0[0]; t.t = l0[1]; }
      else if (nw < -0.7) { t.face = "B"; t.s = l0[0]; t.t = l0[1]; }
      else {
        // Chant : l'arête du profil la plus proche ; position le long d'elle, et dans l'épaisseur.
        var best = 1e9, k = 0;
        for (var a = 0; a < q.pts.length; a++) { var dd = distSeg([l0[0], l0[1]], q.pts[a], q.pts[(a + 1) % q.pts.length]); if (dd < best) { best = dd; k = a; } }
        var A0 = q.pts[k], B0 = q.pts[(k + 1) % q.pts.length], L = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]);
        t.face = "chant"; t.arete = k; t.s = ((l0[0] - A0[0]) * (B0[0] - A0[0]) + (l0[1] - A0[1]) * (B0[1] - A0[1])) / L; t.t = l0[2]; t.longArete = L;
      }
      (q.trous = q.trous || []).push(t);
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------ les assemblages : qui bute contre qui
  // Un chant de la pièce B posé contre une grande face de la pièce A. Rend le segment de contact (milieu de l'épaisseur de B).
  function joints(R) {
    var liste = [], pieces = R.plaques.filter(function (q) {
      // Ni les portes, ni le fond (cloué), ni les étagères réglables (posées sur taquets), ni les tiroirs (vissés à part).
      return estPanneau(q) && q.ep >= 12 && !/Porte|Abattant|Façade|Poignée|Fond|réglable|iroir/.test(q.nom) && window.Atelier.MAT[q.mat].type === "panneau";
    });
    pieces.forEach(function (B) {
      var n = B.pts.length;
      for (var i = 0; i < n; i++) {
        var a = B.pts[i], b = B.pts[(i + 1) % n];
        var Pa = monde(B, a[0], a[1], B.ep / 2), Pb = monde(B, b[0], b[1], B.ep / 2);
        var nE = normaleArete(B, i);   // normale sortante du chant
        pieces.forEach(function (A) {
          if (A === B) return;
          var c = ps(nE, A.w);
          if (Math.abs(c) < 0.98) return;
          var la = local(A, Pa), lb = local(A, Pb), r = c > 0 ? 0 : A.ep;   // le chant touche la face A (r = 0) si sa normale va dans le sens de w
          if (Math.abs(la[2] - r) > 0.8 || Math.abs(lb[2] - r) > 0.8) return;
          // Partie du segment qui tombe sur la pièce A.
          var N = 40, dedans = [];
          for (var k = 0; k <= N; k++) { var f = k / N; dedans.push(dansPoly(A.pts, la[0] + (lb[0] - la[0]) * f, la[1] + (lb[1] - la[1]) * f, 0.5)); }
          var f0 = -1, f1 = -1; dedans.forEach(function (d, k) { if (d) { if (f0 < 0) f0 = k; f1 = k; } });
          if (f0 < 0) return;
          var P0 = plus(Pa, fois(sous(Pb, Pa), f0 / N)), P1 = plus(Pa, fois(sous(Pb, Pa), f1 / N)), L = Math.hypot(P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]);
          if (L < 40) return;
          liste.push({ A: A, B: B, P0: P0, P1: P1, L: L, nE: nE, dir: unit(sous(P1, P0)) });
        });
      }
    });
    return liste;
  }
  // La face cachée de B (pour les poches et les excentriques) : plutôt dessous, sinon vers l'arrière, sinon vers l'intérieur du meuble.
  function faceCachee(B, centre) {
    var w = B.w;
    if (Math.abs(w[2]) > 0.7) return w[2] > 0 ? fois(w, -1) : w;             // panneau horizontal : la face du dessous
    if (Math.abs(w[1]) > 0.7) return w[1] > 0 ? w : fois(w, -1);             // panneau de face : la face arrière
    var m = monde(B, 0, 0, B.ep / 2), versCentre = sous(centre, m);
    return ps(w, versCentre) > 0 ? w : fois(w, -1);
  }
  function positions(L, marge, ecart) {
    if (L < 2 * marge + 20) return [L / 2];
    var n = Math.max(2, Math.ceil((L - 2 * marge) / ecart) + 1), r = [];
    for (var i = 0; i < n; i++) r.push(marge + i * (L - 2 * marge) / (n - 1));
    return r;
  }

  // Perçages et quincaillerie d'une technique, pour tous les assemblages du meuble.
  function assembler(R, tech) {
    var A = window.Atelier, ops = [], q = {}, centre = [R.dims[0] / 2, (R.dims[1] || 300) / 2, R.dims[2] / 2], liste = joints(R);
    function qte(nom, n, note) { var k = q[nom] || (q[nom] = { qte: 0, note: note }); k.qte += n; }
    liste.forEach(function (j) {
      var eA = j.A.ep, eB = j.B.ep, cache = faceCachee(j.B, centre);
      function C(t) { return plus(j.P0, fois(j.dir, t)); }
      if (tech === "vis") {
        positions(j.L, 50, 150).forEach(function (t) {
          ops.push({ p: plus(C(t), fois(j.nE, eA)), n: fois(j.nE, -1), d: 4.5, prof: "trav", nom: "Vis : passage Ø 4,5 + fraisure", quoi: "vis" });
          ops.push({ p: C(t), n: fois(j.nE, -1), d: 3, prof: 35, nom: "Vis : avant-trou Ø 3 dans le chant", quoi: "vis" });
          qte("Vis à bois 4 × 50 mm, tête fraisée", 1);
        });
      } else if (tech === "tourillons") {
        positions(j.L, 40, 128).forEach(function (t) {
          ops.push({ p: C(t), n: j.nE, d: 8, prof: Math.min(12, eA - 5), nom: "Tourillon Ø 8 (face)", quoi: "tourillon" });
          ops.push({ p: C(t), n: fois(j.nE, -1), d: 8, prof: 20, nom: "Tourillon Ø 8 (chant)", quoi: "tourillon" });
          qte("Tourillons cannelés Ø 8 × 30 mm", 1, "le trou fait 32 mm en tout : 2 mm pour la colle");
        });
      } else if (tech === "lamelles") {
        var num = eB >= 16 ? "20" : eB >= 12 ? "10" : "0";
        positions(j.L, 60, 160).forEach(function (t) {
          ops.push({ p: C(t), n: j.nE, d: 4, prof: num === "20" ? 12.3 : num === "10" ? 10.3 : 8, long: num === "20" ? 62 : num === "10" ? 56 : 50, dir: j.dir, nom: "Rainure de lamelle n° " + num + " (face)", quoi: "lamelle" });
          ops.push({ p: C(t), n: fois(j.nE, -1), d: 4, prof: num === "20" ? 12.3 : num === "10" ? 10.3 : 8, long: num === "20" ? 62 : num === "10" ? 56 : 50, dir: j.dir, nom: "Rainure de lamelle n° " + num + " (chant)", quoi: "lamelle" });
          qte("Lamelles d'assemblage n° " + num, 1);
        });
      } else if (tech === "poches") {
        positions(j.L, 50, 150).forEach(function (t) {
          // La poche commence à environ 40 mm du chant, sur la face cachée, et la vis ressort au milieu du chant.
          var P = plus(plus(C(t), fois(cache, eB / 2)), fois(j.nE, -40));
          ops.push({ p: P, n: fois(cache, -1), d: 9.5, prof: "gabarit", long: 40, dir: j.nE, nom: "Poche de vis biaise (gabarit réglé sur " + eB + " mm)", quoi: "poche" });
          qte("Vis pour vis biaises 32 mm (filetage gros pour panneaux)", 1);
        });
      } else if (tech === "equerres") {
        positions(j.L, 40, 300).forEach(function (t) {
          // L'équerre se pose dans l'angle intérieur, côté meuble.
          var m0 = monde(j.B, 0, 0, eB / 2), dedans = ps(j.B.w, sous(centre, m0)) > 0 ? j.B.w : fois(j.B.w, -1);
          cache = dedans;
          var coin = plus(C(t), fois(cache, eB / 2));
          ops.push({ p: plus(coin, fois(cache, 10)), n: j.nE, d: 2, prof: 10, nom: "Équerre : avant-trou Ø 2", quoi: "equerre" });
          ops.push({ p: plus(coin, fois(j.nE, -10)), n: fois(cache, -1), d: 2, prof: 10, nom: "Équerre : avant-trou Ø 2", quoi: "equerre" });
          qte("Équerres d'assemblage 30 × 30 mm", 1);
          qte("Vis 3,5 × 16 mm (pour les équerres)", 2);
        });
      } else if (tech === "demontable") {
        var pc = positions(j.L, 50, j.L > 700 ? (j.L - 100) / 2 : 1e9);
        pc.forEach(function (t, k) {
          var cam = plus(plus(C(t), fois(cache, eB / 2)), fois(j.nE, -34));
          ops.push({ p: cam, n: fois(cache, -1), d: 15, prof: 12.5, nom: "Excentrique : logement Ø 15", quoi: "excentrique" });
          ops.push({ p: C(t), n: fois(j.nE, -1), d: 8, prof: 34, nom: "Excentrique : passage de tige Ø 8 dans le chant", quoi: "excentrique" });
          ops.push({ p: C(t), n: j.nE, d: 5, prof: 11, nom: "Excentrique : tige à visser Ø 5", quoi: "excentrique" });
          qte("Excentriques Ø 15 avec tige à visser (système 34 mm)", 1, "vérifie les cotes de la notice de ton modèle");
          if (k + 1 < pc.length || pc.length === 1) {
            var tm = pc.length === 1 ? Math.min(j.L - 30, t + 60) : (t + pc[k + 1]) / 2;
            ops.push({ p: C(tm), n: j.nE, d: 8, prof: Math.min(12, eA - 5), nom: "Tourillon Ø 8 (face)", quoi: "tourillon" });
            ops.push({ p: C(tm), n: fois(j.nE, -1), d: 8, prof: 20, nom: "Tourillon Ø 8 (chant)", quoi: "tourillon" });
            qte("Tourillons cannelés Ø 8 × 30 mm (sans colle, pour l'alignement)", 1);
          }
        });
      }
    });
    return { ops: ops, quinc: q, joints: liste.length };
  }

  // Les trous de taquets des étagères réglables : rangées tous les 32 mm, à 37 mm de l'avant et de l'arrière.
  function taquets(R) {
    var ops = [];
    R.plaques.forEach(function (et) {
      if (!/Étagère réglable/.test(et.nom)) return;
      // Le contour de l'étagère dans le plan du meuble (x, y), et sa hauteur.
      var monde2 = et.pts.map(function (p) { return monde(et, p[0], p[1], 0); });
      var z = Math.min.apply(null, et.pts.map(function (p) { return Math.min(monde(et, p[0], p[1], 0)[2], monde(et, p[0], p[1], et.ep)[2]); }));
      var yx = monde2.map(function (p) { return [p[1], p[0]]; });
      var xs = monde2.map(function (p) { return p[0]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
      [[x0, -1], [x1, 1]].forEach(function (bout) {
        var c = coupeX(yx, bout[0] - bout[1] * 1.5); if (!c) return;
        var ys = c[1] - c[0] > 120 ? [c[0] + 37, c[1] - 37] : [(c[0] + c[1]) / 2];
        [-1, 0, 1].forEach(function (rang) {
          var zz = z + rang * 32 - 2;   // le taquet est sous l'étagère ; trois hauteurs pour pouvoir la régler
          ys.forEach(function (yy) { ops.push({ p: [bout[0] + bout[1], yy, zz], n: [bout[1], 0, 0], d: 5, prof: 12, nom: "Taquet Ø 5", quoi: "taquet" }); });
        });
      });
    });
    return ops;
  }
  function coupeX(pts, z) {   // [min, max] de la première coordonnée là où la seconde vaut z
    var r = [];
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= z && b[1] > z) || (b[1] <= z && a[1] > z)) r.push(a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
    }
    return r.length < 2 ? null : [Math.min.apply(null, r), Math.max.apply(null, r)];
  }

  // ------------------------------------------------------------ appliqué au calcul du projet
  function appliquer(R, pr) {
    if (pr.gen !== "meuble" && pr.gen !== "dessin") return;
    R.plaques = R.pieces.map(plaque);
    R.pieces.forEach(function (q) { delete q.trous; });
    var tech = choisie(pr, R), T = TECHNIQUES[tech], a = assembler(R, tech);
    R.assemblage = { cle: tech, T: T, joints: a.joints };
    var tous = (R.ops || []).concat(a.ops, taquets(R)), perdus = 0;
    R.perdusListe = [];
    tous.forEach(function (op) { if (!poser(R, op)) { perdus++; R.perdusListe.push(op); } });
    R.perdus = perdus;
    R.plaques.forEach(function (pl) {
      if (!pl.trous.length) return;
      pl.src.trous = pl.trous;
      Object.defineProperty(pl.src, "plaque", { value: pl, enumerable: false, configurable: true });   // pas dans les copies JSON
    });
    // Les vis comptées par le générateur sont remplacées par celles des assemblages réels ; les tiroirs gardent les leurs.
    R.quinc = R.quinc.filter(function (x) { return !/^Vis à bois 4 × 50/.test(x.nom) && (tech === "vis" || !/^Cache-vis/.test(x.nom)); });
    var nt = R.pieces.filter(function (q) { return /Côté de tiroir/.test(q.nom); }).length;
    if (nt) R.quinc.unshift({ nom: "Vis à bois 4 × 40 mm (caissons de tiroir)", qte: nt * 4 });
    var cv = R.quinc.filter(function (x) { return /^Cache-vis/.test(x.nom); })[0];
    if (cv && a.quinc["Vis à bois 4 × 50 mm, tête fraisée"]) cv.qte = a.quinc["Vis à bois 4 × 50 mm, tête fraisée"].qte;
    Object.keys(a.quinc).forEach(function (k) { R.quinc.unshift({ nom: k, qte: a.quinc[k].qte, note: a.quinc[k].note }); });
    T.outils.forEach(function (o) { if (R.outils.indexOf(o) < 0) R.outils.splice(4, 0, o); });
    var e = R.etapes.filter(function (x) { return x.n === 1 && /Assembler/.test(x.titre); })[0];
    if (e) {
      var txt = {
        vis: "Pose un côté à plat. Encolle les chants qui viennent contre lui, place les pièces et visse à travers le côté : chaque vis a son trou de passage Ø 4,5 et sa fraisure sur le plan de la pièce, et son avant-trou Ø 3 dans le chant d'en face. Ferme avec l'autre côté.",
        tourillons: "Perce tous les trous avant d'encoller : ceux des faces avec le gabarit posé sur le trait, ceux des chants avec le gabarit centré sur l'épaisseur. Mets une butée sur la mèche (12 mm dans les faces, 20 mm dans les chants). Monte d'abord à sec pour vérifier, puis encolle les trous et les tourillons, assemble et serre.",
        lamelles: "Trace un repère au crayon à chaque position du plan, sur les deux pièces, quand elles sont posées l'une contre l'autre. Rainure les faces, puis les chants, au même réglage. Encolle les rainures, place les lamelles, assemble et serre tout de suite : la lamelle gonfle.",
        poches: "Règle le gabarit et la bague de la mèche sur l'épaisseur du panneau. Perce les poches sur la face cachée de chaque pièce, aux positions du plan. Serre la pièce contre sa voisine avec un serre-joint pour qu'elle ne glisse pas, encolle et visse.",
        equerres: "Place chaque pièce, tiens-la avec un serre-joint, présente l'équerre dans le coin intérieur et fais les avant-trous Ø 2 aux positions du plan. Visse les équerres. Vérifie l'équerrage avant de serrer à fond.",
        demontable: "Perce d'abord, au millimètre : les logements Ø 15 sur la face cachée, les passages Ø 8 dans les chants, les trous Ø 5 des tiges dans les faces. Visse les tiges, place les tourillons à sec, présente la pièce, glisse l'excentrique et tourne-le d'un demi-tour pour serrer."
      };
      e.texte = txt[tech] + " Le plan de perçage de chaque pièce donne toutes les positions.";
      e.astuce = tech === "vis" ? "Vise le milieu de l'épaisseur du panneau : trace un trait au milieu avant de percer." : "Écris le repère de chaque pièce sur son chant avant de percer : les plans s'y réfèrent.";
    }
    // Les séparations et étagères fixes s'assemblent avec la même technique que le caisson.
    var s2 = R.etapes.filter(function (x) { return x.n === 2 && /séparations/.test(x.titre); })[0];
    if (s2) {
      var pose = {
        vis: "Pré-perce, encolle, visse à travers le côté ou le dessous, aux positions du plan.",
        tourillons: "Perce les trous des tourillons aux positions du plan, monte à blanc, puis encolle et serre.",
        lamelles: "Rainure les deux pièces au même réglage, aux repères du plan. Encolle les rainures, place les lamelles et serre.",
        poches: "Perce les poches sur la face cachée de la séparation, encolle, serre-la contre sa voisine et visse en biais.",
        equerres: "Tiens la pièce avec un serre-joint, puis visse une équerre de chaque côté, aux positions du plan.",
        demontable: "Perce les logements et les passages du plan, visse les tiges, place la pièce et serre les excentriques."
      };
      s2.texte = "Trace leur emplacement à l'équerre, sur les côtés et le dessous. " + pose[tech] + " Commence par le bas et monte.";
    }
  }

  // ------------------------------------------------------------ le plan de perçage d'une pièce
  // Nom de chaque chant d'après sa direction dans le meuble : avant, arrière, haut, bas, gauche, droite.
  function nomDirection(n) {
    var ax = [[0, -1, 0, "avant"], [0, 1, 0, "arrière"], [0, 0, 1, "haut"], [0, 0, -1, "bas"], [-1, 0, 0, "gauche"], [1, 0, 0, "droite"]], best = -2, nom = "";
    ax.forEach(function (a) { var c = n[0] * a[0] + n[1] * a[1] + n[2] * a[2]; if (c > best) { best = c; nom = a[3]; } });
    return best > 0.7 ? nom : "";
  }
  function nomFace(q, cote, centre) {
    var n = cote === "A" ? fois(q.w, -1) : q.w, d = nomDirection(n);
    if (d === "haut") return "face du dessus";
    if (d === "bas") return "face du dessous";
    if (d === "avant") return "face avant";
    if (d === "arrière") return "face arrière";
    var m = monde(q, 0, 0, q.ep / 2);
    return ps(n, sous(centre, m)) > 0 ? "face intérieure" : "face extérieure";
  }
  // Rend les vues d'une pièce : une par face percée, et la liste des chants percés.
  function plan(q0, R) {
    var q = q0.plaque || q0, trous = q.trous || []; if (!trous.length) return "";
    var centre = [R.dims[0] / 2, (R.dims[1] || 300) / 2, R.dims[2] / 2], b = bornes(q.pts), Lw = b[2] - b[0], Lh = b[3] - b[1];
    // Nom des arêtes du profil (pour dire « depuis le chant avant »).
    var noms = q.pts.map(function (a, i) { return nomDirection(normaleArete(q, i)); });
    // Côté gauche et bas de la vue : les arêtes extrêmes de la boîte.
    function areteVers(dx, dy, miroir) {
      var best = -2, nom = "";
      q.pts.forEach(function (a, i) {
        var n2 = normale2(q.pts, i), nx = n2[0], ny = n2[1];
        if (miroir) nx = -nx;
        var v = nx * dx + ny * dy; if (v > best) { best = v; nom = noms[i]; }
      });
      return nom;
    }
    var h = "", vues = ["B", "A"].filter(function (f) { return trous.some(function (t) { return t.face === f; }); });
    vues.forEach(function (f) {
      var miroir = f === "A";   // la face A se regarde depuis l'autre côté : la vue est retournée
      var W = 300, k = W / Math.max(Lw, Lh * 1.2), Wd = Lw * k, Hd = Lh * k, pad = 30;
      var X = function (s) { return pad + (miroir ? (b[2] - s) : (s - b[0])) * k; }, Y = function (t) { return pad + (b[3] - t) * k; };
      var liste = trous.filter(function (t) { return t.face === f; });
      var gauche = areteVers(-1, 0, miroir) || "gauche", bas = areteVers(0, -1, miroir) || "bas";
      h += '<figure class="plan-percage"><figcaption><b>' + E(nomFace(q, f, centre)) + '</b> · cotes depuis le chant ' + E(gauche) + ' (←) et le chant ' + E(bas) + ' (↓)</figcaption>';
      h += '<svg viewBox="0 0 ' + (Wd + 2 * pad) + ' ' + (Hd + 2 * pad) + '" xmlns="http://www.w3.org/2000/svg">';
      h += '<polygon points="' + q.pts.map(function (p) { return X(p[0]) + "," + Y(p[1]); }).join(" ") + '" fill="#F7F3EA" stroke="#16182B" stroke-width="1.2"/>';
      // Noms des chants, au milieu de chaque arête.
      q.pts.forEach(function (a, i) {
        var c = q.pts[(i + 1) % q.pts.length]; if (!noms[i]) return;
        var mx = (X(a[0]) + X(c[0])) / 2, my = (Y(a[1]) + Y(c[1])) / 2, cx = pad + Wd / 2, cy = pad + Hd / 2;
        var dx = mx - cx, dy = my - cy, l = Math.hypot(dx, dy) || 1;
        var tx = mx + dx / l * 14, ty = my + dy / l * 14 + 3, debout = Math.abs(X(c[0]) - X(a[0])) < Math.abs(Y(c[1]) - Y(a[1]));
        h += '<text x="' + tx + '" y="' + ty + '"' + (debout ? ' transform="rotate(-90 ' + tx + ' ' + (ty - 3) + ')"' : "") + ' font-size="9" font-weight="700" fill="#8A6A10" text-anchor="middle">' + E(noms[i].toUpperCase()) + '</text>';
      });
      liste.forEach(function (t, i) {
        var x = X(t.s), y = Y(t.t), r = Math.max(2.2, t.d / 2 * k);
        if (t.long) {
          var du = (miroir ? -t.du : t.du) || 0, dv = t.dv || 0, l2 = t.long / 2 * k;
          if (t.quoi === "poche") h += '<line x1="' + x + '" y1="' + y + '" x2="' + (x + du * l2 * 2) + '" y2="' + (y - dv * l2 * 2) + '" stroke="#C0392B" stroke-width="' + Math.max(3, 9.5 * k) + '" stroke-linecap="round" opacity=".75"/>';
          else h += '<line x1="' + (x - du * l2) + '" y1="' + (y + dv * l2) + '" x2="' + (x + du * l2) + '" y2="' + (y - dv * l2) + '" stroke="#2E6DB4" stroke-width="' + Math.max(2.5, 4 * k) + '" stroke-linecap="round"/>';
        } else h += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (t.prof === "trav" ? "#16182B" : "#fff") + '" stroke="#16182B" stroke-width="1"/>';
        h += '<text x="' + (x + r + 2) + '" y="' + (y - r - 1) + '" font-size="8.5" font-weight="700" fill="#16182B">' + (i + 1) + '</text>';
      });
      // Repère du coin d'origine.
      h += '<circle cx="' + pad + '" cy="' + (pad + Hd) + '" r="3.5" fill="#E8A400"/>';
      h += '</svg>';
      h += '<table class="trous"><tr><th>n°</th><th>←</th><th>↓</th><th>Ø</th><th>prof.</th><th></th></tr>' + liste.map(function (t, i) {
        var dg = miroir ? b[2] - t.s : t.s - b[0], db = t.t - b[1];
        return '<tr><td>' + (i + 1) + '</td><td>' + fmt(dg) + '</td><td>' + fmt(db) + '</td><td>' + fmt(t.d) + '</td><td>' + (t.prof === "trav" ? "traversant" : t.prof === "gabarit" ? "gabarit" : fmt(t.prof)) + '</td><td>' + E(t.nom) + '</td></tr>';
      }).join("") + '</table></figure>';
    });
    var ch = trous.filter(function (t) { return t.face === "chant"; });
    if (ch.length) {
      var parArete = {};
      ch.forEach(function (t) { (parArete[t.arete] = parArete[t.arete] || []).push(t); });
      h += '<div class="chants-perces">';
      Object.keys(parArete).forEach(function (a) {
        var l = parArete[a], i = +a, A0 = q.pts[i], B0 = q.pts[(i + 1) % q.pts.length];
        // On mesure depuis le bout de l'arête qui touche le chant « bas » ou « avant » si possible.
        var nA = noms[(i + q.pts.length - 1) % q.pts.length], nB = noms[(i + 1) % q.pts.length];
        var depuisB = /bas|avant|gauche/.test(nB) && !/bas|avant|gauche/.test(nA);
        var ref = depuisB ? nB : nA;
        h += '<p><b>Chant ' + E(noms[i] || "") + '</b> (' + fmt(l[0].longArete) + ' mm) : ' + l.map(function (t) {
          var pos = depuisB ? t.longArete - t.s : t.s;
          return fmt(pos) + ' mm du chant ' + E(ref || "voisin") + ', Ø ' + fmt(t.d) + (t.long ? " (rainure " + fmt(t.long) + " mm)" : "") + ', prof. ' + fmt(t.prof) + (Math.abs(t.t - q.ep / 2) > 0.6 ? ", à " + fmt(t.t) + " mm d'une face" : " au milieu de l'épaisseur");
        }).join(" ; ") + '</p>';
      });
      h += '</div>';
    }
    return h;
  }
  // Les plans de toutes les pièces percées, regroupés par repère (les pièces identiques percées pareil ne sont montrées qu'une fois).
  function plans(R) {
    var vus = {}, h = "";
    R.pieces.forEach(function (q) {
      if (!q.trous || !q.trous.length) return;
      var sig = q.rep + "|" + q.trous.map(function (t) { return t.face + Math.round(t.s) + "," + Math.round(t.t) + t.d; }).sort().join(";");
      if (vus[sig]) { vus[sig].n++; return; }
      vus[sig] = { q: q, n: 1 };
    });
    Object.keys(vus).forEach(function (k) {
      var v = vus[k], q = v.q, c = window.Atelier.cotes(q);
      h += '<details class="piece-plan"><summary><span class="pastille">' + E(q.rep || "?") + '</span> ' + E(q.nom) + (v.n > 1 ? " × " + v.n : "") +
        ' <small>' + fmt(c[0] / 10) + ' × ' + fmt(c[1] / 10) + ' cm · ' + q.trous.length + ' perçage' + (q.trous.length > 1 ? "s" : "") + '</small></summary>' + plan(q, R) + '</details>';
    });
    return h;
  }

  window.Fabrication = { TECHNIQUES: TECHNIQUES, ORDRE: ORDRE, conseiller: conseiller, choisie: choisie, appliquer: appliquer, plans: plans, plan: plan, outilsDispo: outilsDispo };
})();
