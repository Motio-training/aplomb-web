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
      return estPanneau(q) && q.ep >= 12 && !/Porte|Abattant|Façade|Poignée|Fond|réglable|iroir|Renfort/.test(q.nom) && window.Atelier.MAT[q.mat].type === "panneau";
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
  function positionsDe(L, marge, ecart) {
    if (L < 2 * marge + 20) return [L / 2];
    var n = Math.max(2, Math.ceil((L - 2 * marge) / ecart) + 1), r = [];
    for (var i = 0; i < n; i++) r.push(marge + i * (L - 2 * marge) / (n - 1));
    return r;
  }

  // Deux pièces face à face de part et d'autre d'un même panneau (deux étagères à la même hauteur, séparées par une
  // séparation) : leurs perçages tomberaient l'un dans l'autre. La première est celle de gauche, ou celle du bas ; la seconde
  // porte j.croix = la première.
  function croiser(liste) {
    function rangJ(j) { return j.nE[0] + j.nE[1] + j.nE[2] > 0 ? 0 : 1; }
    liste.sort(function (a, b) { return rangJ(a) - rangJ(b); });
    liste.forEach(function (j, n) {
      if (!rangJ(j)) return;
      for (var i = 0; i < n; i++) {
        var o = liste[i]; if (o.A !== j.A || ps(o.nE, j.nE) > -0.9 || Math.abs(ps(o.dir, j.dir)) < 0.9) continue;
        var d = sous(j.P0, o.P0), t = ps(d, o.dir), ecart = sous(sous(d, fois(o.dir, t)), fois(j.nE, ps(d, j.nE))); if (Math.hypot(ecart[0], ecart[1], ecart[2]) > 16) continue;
        var t1 = ps(sous(j.P1, o.P0), o.dir); if (Math.min(o.L, Math.max(t, t1)) - Math.max(0, Math.min(t, t1)) < 20) continue;
        j.croix = o; o.face = true; return;
      }
    });
    return liste;
  }
  // Perçages et quincaillerie d'une technique, pour tous les assemblages du meuble.
  function assembler(R, tech) {
    var A = window.Atelier, ops = [], fix = [], q = {}, centre = [R.dims[0] / 2, (R.dims[1] || 300) / 2, R.dims[2] / 2], liste = croiser(joints(R)), technique = tech;
    function qte(nom, n, note) { var k = q[nom] || (q[nom] = { qte: 0, note: note }); k.qte += n; }
    liste.forEach(function (j) {
      var eA = j.A.ep, eB = j.B.ep, cache = faceCachee(j.B, centre);
      function C(t) { return plus(j.P0, fois(j.dir, t)); }
      // La seconde de deux pièces face à face ne peut plus être vissée à travers le panneau, la première est derrière : elle
      // se colle sur des tourillons. Et aucun de ses perçages ne tombe en face de ceux de la première.
      var tech = j.croix && technique === "vis" ? "tourillons" : technique, mini = tech === "lamelles" ? 70 : 24;
      var pris = !j.croix ? [] : j.croix.ts.map(function (t) { return ps(sous(plus(j.croix.P0, fois(j.croix.dir, t)), j.P0), j.dir); });
      function gene(t, l) { return Math.min.apply(null, l.map(function (x) { return Math.abs(x - t); }).concat(1e9)); }
      // La place la plus proche qui ne tombe pas en face d'un perçage de la première.
      function ecarter(t, L, bord) {
        if (gene(t, pris) < mini) for (var d = 4; d <= 120; d += 4) for (var s = 1; s >= -1; s -= 2) { var x = t + (t > L / 2 ? -s : s) * d; if (x >= bord && x <= L - bord && gene(x, pris) >= mini && gene(x, j.ts) >= 20) { j.ts.push(x); return x; } }
        j.ts.push(t); return t;
      }
      function positions(L, marge, ecart) {
        j.ts = [];
        // Une rainure de lamelle fait 62 mm : les deux rangées alternent, l'une dans les intervalles de l'autre.
        if (tech === "lamelles" && L >= 150) {
          if (j.face) { var n = Math.max(2, Math.floor((L - 2 * marge) / ecart) + 1); if (L < 290) return j.ts = [35]; return j.ts = Array.apply(null, Array(n)).map(function (x, i) { return marge + i * (L - 2 * marge) / (n - 1); }); }
          if (j.croix) { var l = pris.slice().sort(function (a, b) { return a - b; }), r = []; for (var i = 0; i + 1 < l.length; i++) if (l[i + 1] - l[i] >= 2 * mini - 8) r.push((l[i] + l[i + 1]) / 2); r = r.concat([35, L - 35].filter(function (t) { return gene(t, l) >= mini - 4; })).filter(function (t) { return t >= 34 && t <= L - 34; }); if (r.length) return j.ts = r; }
        }
        return positionsDe(L, marge, ecart).map(function (t) { return ecarter(t, L, Math.min(marge, 30)); });
      }
      // Pour le montage animé : ce qui tient B contre A, où (p) et dans quel sens cela entre (n, de B vers A sauf la vis, qui vient de l'extérieur).
      function fixer(sorte, o) { o.sorte = sorte; o.a = j.A.src; o.b = j.B.src; o.dir = j.dir; fix.push(o); }
      if (tech === "vis") {
        positions(j.L, 50, 150).forEach(function (t) {
          ops.push({ p: plus(C(t), fois(j.nE, eA)), n: fois(j.nE, -1), d: 4.5, prof: "trav", nom: "Vis : passage Ø 4,5 + fraisure", quoi: "vis" });
          ops.push({ p: C(t), n: fois(j.nE, -1), d: 3, prof: 35, nom: "Vis : avant-trou Ø 3 dans le chant", quoi: "vis" });
          qte("Vis à bois 4 × 50 mm, tête fraisée", 1);
          fixer("vis", { p: plus(C(t), fois(j.nE, eA)), n: fois(j.nE, -1), d: 4, long: 50 });
        });
      } else if (tech === "tourillons") {
        positions(j.L, 40, 128).forEach(function (t) {
          var pf = Math.min(12, eA - 5);   // tourillon de 40 mm, la longueur du rayon : ce qui n'entre pas dans la face va dans le chant
          ops.push({ p: C(t), n: j.nE, d: 8, prof: pf, nom: "Tourillon Ø 8 (face)", quoi: "tourillon" });
          ops.push({ p: C(t), n: fois(j.nE, -1), d: 8, prof: 42 - pf, nom: "Tourillon Ø 8 (chant)", quoi: "tourillon" });
          qte("Tourillons hêtre Ø 8 × 40 mm", 1, "le trou fait 42 mm en tout : 2 mm pour la colle");
          fixer("tourillon", { p: plus(C(t), fois(j.nE, pf - 21)), n: j.nE, d: 8, long: 40 });
        });
      } else if (tech === "lamelles") {
        var num = eB >= 16 ? "20" : eB >= 12 ? "10" : "0";
        positions(j.L, 60, 160).forEach(function (t) {
          ops.push({ p: C(t), n: j.nE, d: 4, prof: num === "20" ? 12.3 : num === "10" ? 10.3 : 8, long: num === "20" ? 62 : num === "10" ? 56 : 50, dir: j.dir, nom: "Rainure de lamelle n° " + num + " (face)", quoi: "lamelle" });
          ops.push({ p: C(t), n: fois(j.nE, -1), d: 4, prof: num === "20" ? 12.3 : num === "10" ? 10.3 : 8, long: num === "20" ? 62 : num === "10" ? 56 : 50, dir: j.dir, nom: "Rainure de lamelle n° " + num + " (chant)", quoi: "lamelle" });
          qte("Lamelles d'assemblage n° " + num, 1);
          fixer("lamelle", { p: C(t), n: j.nE, d: 4, long: 23, large: num === "20" ? 56 : 50 });
        });
      } else if (tech === "poches") {
        positions(j.L, 50, 150).forEach(function (t) {
          // La poche commence à environ 40 mm du chant, sur la face cachée, et la vis ressort au milieu du chant.
          var P = plus(plus(C(t), fois(cache, eB / 2)), fois(j.nE, -40));
          ops.push({ p: P, n: fois(cache, -1), d: 9.5, prof: "gabarit", long: 40, dir: j.nE, nom: "Poche de vis biaise (gabarit réglé sur " + eB + " mm)", quoi: "poche" });
          qte("Vis pour vis biaises 32 mm (filetage gros pour panneaux)", 1);
          fixer("vis", { p: P, n: unit(sous(plus(C(t), fois(j.nE, 12)), P)), d: 4, long: 32, biaise: true });
        });
      } else if (tech === "equerres") {
        positions(j.L, 40, 300).forEach(function (t) {
          // L'équerre se pose dans l'angle intérieur, côté meuble.
          var m0 = monde(j.B, 0, 0, eB / 2), dedans = ps(j.B.w, sous(centre, m0)) > 0 ? j.B.w : fois(j.B.w, -1);
          // Près d'un renfoncement du mur, l'équerre se pose du côté où la pièce existe.
          var la = local(j.A, plus(plus(C(t), fois(dedans, eB / 2 + 10)), fois(j.nE, 1))); if (!dansPoly(j.A.pts, la[0], la[1], 0)) dedans = fois(dedans, -1);
          cache = dedans;
          var coin = plus(C(t), fois(cache, eB / 2));
          ops.push({ p: plus(coin, fois(cache, 10)), n: j.nE, d: 2, prof: 10, nom: "Équerre : avant-trou Ø 2", quoi: "equerre" });
          ops.push({ p: plus(coin, fois(j.nE, -10)), n: fois(cache, -1), d: 2, prof: 10, nom: "Équerre : avant-trou Ø 2", quoi: "equerre" });
          qte("Équerres d'assemblage 30 × 30 mm", 1);
          fixer("equerre", { p: coin, n: j.nE, u: cache, v: fois(j.nE, -1), long: 30 });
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
          fixer("tige", { p: plus(C(t), fois(j.nE, -12)), n: j.nE, d: 6, long: 44 });
          fixer("excentrique", { p: cam, n: fois(cache, -1), d: 15, long: 12 });
          if (k + 1 < pc.length || pc.length === 1) {
            var tm = pc.length === 1 ? Math.min(j.L - 30, t + 60) : (t + pc[k + 1]) / 2; tm = ecarter(tm, j.L, 20);
            var pm = Math.min(12, eA - 5);
            ops.push({ p: C(tm), n: j.nE, d: 8, prof: pm, nom: "Tourillon Ø 8 (face)", quoi: "tourillon" });
            ops.push({ p: C(tm), n: fois(j.nE, -1), d: 8, prof: 42 - pm, nom: "Tourillon Ø 8 (chant)", quoi: "tourillon" });
            qte("Tourillons hêtre Ø 8 × 40 mm (sans colle, pour l'alignement)", 1);
            fixer("tourillon", { p: plus(C(tm), fois(j.nE, pm - 21)), n: j.nE, d: 8, long: 40 });
          }
        });
      }
    });
    // Le renfort à plat sous le raccord de deux planches (un L trop grand pour un panneau) : deux rangées de vis courtes de chaque côté.
    R.pieces.forEach(function (r) {
      var w = r.raccord; if (!w) return; var b = A.boiteEnglobante([r]), k = w.axe, n = [0, 0, w.sens], deux = w.de.map(function (c) { return R.pieces.filter(function (x) { return x.cle === c; })[0]; });
      [b[0][1 - k], b[1][1 - k]].forEach(function (bord, cote) {
        var h = Math.abs(bord - w.t), s = cote ? 1 : -1; if (!deux[cote]) return;
        (h >= 80 ? [25, h - 20] : [h / 2]).forEach(function (d) { positionsDe(b[1][k] - b[0][k], 40, 160).forEach(function (t) {
          var p = [0, 0, w.sens > 0 ? b[0][2] : b[1][2]], dir = [0, 0, 0]; p[k] = b[0][k] + t; p[1 - k] = w.t + s * d; dir[k] = 1;
          ops.push({ p: p, n: n, d: 4.5, prof: "trav", nom: "Vis : passage Ø 4,5 + fraisure", quoi: "vis" });
          ops.push({ p: plus(p, fois(n, r.ep)), n: n, d: 3, prof: 10, nom: "Vis courte : avant-trou Ø 3", quoi: "vis" });
          qte("Vis à bois 4 × 30 mm (renfort du raccord)", 1); fix.push({ sorte: "vis", a: r, b: deux[cote], dir: dir, p: p, n: n, d: 4, long: 30 });
        }); });
      });
    });
    // Le tasseau sous l'étagère du coin : collé, et vissé par-dessous tous les 20 cm.
    R.pieces.forEach(function (r) {
      var et = r.visse && R.pieces.filter(function (x) { return x.cle === r.visse; })[0]; if (!et) return; var b = A.boiteEnglobante([r]), n = [0, 0, 1];
      positionsDe(b[1][0] - b[0][0], 50, 200).forEach(function (t) {
        var p = [b[0][0] + t, (b[0][1] + b[1][1]) / 2, b[0][2]];
        ops.push({ p: p, n: n, d: 4.5, prof: "trav", nom: "Vis : passage Ø 4,5 + fraisure", quoi: "vis" });
        ops.push({ p: plus(p, fois(n, r.ep)), n: n, d: 3, prof: 10, nom: "Vis courte : avant-trou Ø 3", quoi: "vis" });
        qte("Vis à bois 4 × 40 mm (renfort d'étagère)", 1); fix.push({ sorte: "vis", a: r, b: et, dir: [1, 0, 0], p: p, n: n, d: 4, long: 40 });
      });
    });
    return { ops: ops, quinc: q, joints: liste.length, fixations: fix, liste: liste, croix: liste.filter(function (j) { return j.croix; }) };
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
          ys.forEach(function (yy) { ops.push({ p: [bout[0] + bout[1], yy, zz], n: [bout[1], 0, 0], d: 5, prof: 12, nom: "Taquet Ø 5", quoi: "taquet", rang: rang, etagere: et.src }); });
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
    // Avec des vis et des étagères face à face, le meuble se monte de gauche à droite (ou de bas en haut) : un côté ferme en dernier.
    // Les étagères coupées par une séparation de l'aile d'un L se suivent du fond vers l'avant : elles ne changent pas cet ordre.
    var suite = a.croix.filter(function (j) { return Math.abs(j.nE[1]) < 0.9; }), croix = suite.length ? Math.abs(suite[0].nE[0]) > 0.9 ? "x" : "z" : "", profonde = suite.length < a.croix.length, fermer = [];
    if (croix) {
      Object.defineProperty(R, "ordre", { value: croix, enumerable: false, configurable: true });
      if (tech === "vis") {
        var nomF = croix === "x" ? "Côté droit" : "Dessus";
        a.liste.forEach(function (j) { var q = j.A.src; if (q.nom === nomF && /^(Étagère|Séparation)/.test(j.B.nom) && fermer.indexOf(q) < 0) fermer.push(q); });
        fermer.forEach(function (q) { q.etape = 2; });
        // La séparation du coin d'un L se pose à son tour, de gauche à droite : déjà en place, elle fermerait le passage de l'étagère d'à côté.
        // Un dessous ou un dessus en deux parties : celle qui s'y colle sur des tourillons vient après elle.
        if (croix === "x" && R.gen === "dessin") R.pieces.forEach(function (q) { if (q.nom !== "Séparation" || q.etape !== 1) return; q.etape = 2; a.liste.forEach(function (j) { if (j.croix && j.A.src === q && j.B.src.etape === 1) j.B.src.etape = 2; }); });
        ["Gabarit de tourillonnage", "Serre-joints"].forEach(function (o) { if (R.outils.indexOf(o) < 0) R.outils.splice(4, 0, o); });
      }
    }
    var tq = taquets(R), tous = (R.ops || []).concat(a.ops, tq), perdus = 0;
    // Hors des copies JSON : le montage animé (montage.js) s'en sert.
    Object.defineProperty(R, "fixations", { value: a.fixations.concat(tq.filter(function (o) { return o.rang === 0; }).map(function (o) { return { sorte: "taquet", p: o.p, n: o.n, d: 5, long: 24, b: o.etagere }; })), enumerable: false, configurable: true });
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
        tourillons: "Perce tous les trous avant d'encoller : ceux des faces avec le gabarit posé sur le trait, ceux des chants avec le gabarit centré sur l'épaisseur. Mets une butée sur la mèche (12 mm dans les faces, 30 mm dans les chants). Monte d'abord à sec pour vérifier, puis encolle les trous et les tourillons, assemble et serre.",
        lamelles: "Trace un repère au crayon à chaque position du plan, sur les deux pièces, quand elles sont posées l'une contre l'autre. Rainure les faces, puis les chants, au même réglage. Encolle les rainures, place les lamelles, assemble et serre tout de suite : la lamelle gonfle.",
        poches: "Règle le gabarit et la bague de la mèche sur l'épaisseur du panneau. Perce les poches sur la face cachée de chaque pièce, aux positions du plan. Serre la pièce contre sa voisine avec un serre-joint pour qu'elle ne glisse pas, encolle et visse.",
        equerres: "Place chaque pièce, tiens-la avec un serre-joint, présente l'équerre dans le coin intérieur et fais les avant-trous Ø 2 aux positions du plan. Visse les équerres. Vérifie l'équerrage avant de serrer à fond.",
        demontable: "Perce d'abord, au millimètre : les logements Ø 15 sur la face cachée, les passages Ø 8 dans les chants, les trous Ø 5 des tiges dans les faces. Visse les tiges, place les tourillons à sec, présente la pièce, glisse l'excentrique et tourne-le d'un demi-tour pour serrer."
      };
      e.texte = txt[tech] + " Le plan de perçage de chaque pièce donne toutes les positions.";
      e.astuce = tech === "vis" ? "Vise le milieu de l'épaisseur du panneau : trace un trait au milieu avant de percer." : "Écris le repère de chaque pièce sur son chant avant de percer : les plans s'y réfèrent.";
    }
    // Tourillons, lamelles, tiges : la pièce entre droit dans sa voisine. Une étagère fixe ne peut plus se glisser entre deux
    // côtés déjà posés : elle se monte avec le caisson, et un côté (ou les deux, s'il y a des séparations) ferme en dernier.
    var droit = tech === "tourillons" || tech === "lamelles" || tech === "demontable", dedans = R.pieces.some(function (q) { return q.etape === 2 && !/^Renfort/.test(q.nom); });
    var bouts = R.pieces.filter(function (q) { return /^Bout de l'aile/.test(q.nom); }), nSep = R.pieces.filter(function (q) { return /^Séparation/.test(q.nom); }).length, sep = nSep > 1 ? "les séparations" : "la séparation";
    var tenu = R.pieces.some(function (q) { return q.aile && /^Étagère/.test(q.nom); }), cloison = R.pieces.some(function (q) { return /^Séparation de l'aile/.test(q.nom); }), boutA = bouts.length > 1 ? "les bouts des ailes" : "le bout de l'aile";
    if (e && bouts.length && !(droit && dedans)) e.texte += droit ? " Pose " + (nSep ? sep + " et " : "") + boutA + " sur le dessous, puis le dessus. Les deux côtés ferment le meuble en dernier."
      : bouts[0].etape === 2 ? "" : " " + (bouts.length > 1 ? "Les bouts des ailes se placent" : "Le bout de l'aile se place") + " entre le dessous et le dessus, contre le côté" + (tenu ? " : ses étagères s'appuieront dessus." : ".");
    if (e && droit && dedans) {
      var colle = R.pieces.some(function (q) { return q.etape === 2 && /^Renfort d'étagère/.test(q.nom) && !q.visse; });
      R.pieces.forEach(function (q) { if (q.etape === 2) q.etape = 1; });
      R.etapes = R.etapes.filter(function (x) { return x.n !== 2; });
      e.texte = (colle ? "Colle d'abord le renfort sous le bord avant de chaque étagère et serre-le une heure aux serre-joints. " : "") + e.texte + (R.gen === "meuble" && !R.pieces.some(function (q) { return /^Séparation/.test(q.nom); }) ? " Pose un côté à plat, emboîte dedans toutes les pièces horizontales, puis ferme avec l'autre côté."
        : bouts.length ? (!tenu && !R.pieces.some(function (q) { return /^Étagère/.test(q.nom); }) ? " Pose " + sep + " sur le dessous. " : " Monte d'abord l'intérieur, à plat au sol : " + (nSep ? sep + " et les étagères" : "les étagères") + ", de gauche à droite" + (cloison ? ", et du fond vers l'avant dans " + (bouts.length > 1 ? "les ailes" : "l'aile") + ". " : ". ")) + (tenu ? "Emboîte " + boutA + " sur " + (bouts.length > 1 ? "leurs" : "ses") + " étagères, puis ajoute le dessous et le dessus." : "Ajoute le dessous, " + boutA + ", puis le dessus.") + " Les deux côtés ferment le meuble en dernier."
        : croix === "x" ? " Monte d'abord l'intérieur, à plat au sol : les séparations et les étagères qui sont entre elles, de gauche à droite. Ajoute le dessous et le dessus, puis les étagères des deux bouts. Les deux côtés ferment le meuble en dernier."
        : " Monte d'abord l'intérieur : le dessous, les séparations et les étagères fixes, puis le dessus. Les deux côtés ferment le meuble en dernier.");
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
      s2.texte = (R.pieces.some(function (q) { return q.etape === 2 && /^Renfort d'étagère/.test(q.nom) && !q.visse; }) ? "Colle d'abord le renfort sous le bord avant de chaque étagère et serre-le une heure aux serre-joints. " : "") + "Trace leur emplacement à l'équerre, sur les côtés et le dessous. " + pose[tech] + " Commence par le bas et monte.";
      if (croix && tech === "vis") s2.texte = s2.texte.replace(/ Commence par le bas et monte\.$/, "") + (croix === "x" ?
        " Monte de gauche à droite : l'étagère, puis la séparation, vissée au travers dans l'étagère, et ainsi de suite. Le bout gauche de l'étagère suivante se colle sur des tourillons : les vis de la précédente occupent déjà la séparation." :
        " Monte de bas en haut : la pièce du bas est vissée à travers l'étagère. Celle du dessus se colle sur des tourillons : les vis de la première occupent déjà l'étagère.") + (fermer.length ? " Ferme avec " + (croix === "x" ? "le côté droit." : "le dessus.") : "");
    }
    if (s2 && (tenu || cloison)) {
      // L'aile se monte du fond vers l'avant : l'étagère, sa séparation, le bout d'étagère de devant, puis le panneau qui ferme l'aile.
      var suiteA = !cloison ? "" : (bouts.length > 1 ? " Dans chaque aile, va du fond vers l'avant : " : " Dans l'aile, va du fond vers l'avant : ") + (tenu ? "l'étagère, puis sa séparation, puis la partie de devant" : "la séparation d'abord") + (bouts.length > 1 ? ". Les bouts des ailes se posent" : ". Le bout de l'aile se pose") + " en dernier, entre le dessous et le dessus." + (profonde && tech === "vis" ? " La partie de devant se colle sur des tourillons contre la séparation : les vis de l'autre occupent déjà la place." : "");
      if (tech === "vis" && profonde) ["Gabarit de tourillonnage", "Serre-joints"].forEach(function (o) { if (R.outils.indexOf(o) < 0) R.outils.splice(4, 0, o); });
      s2.texte = croix === "x" && tech === "vis" ? s2.texte.replace(/( Ferme avec .*)?$/, (suiteA + (tenu ? " Les étagères de l'aile se vissent aussi à travers le bout de l'aile." : "")).replace(/\$/g, "$$$$") + "$1")
        : s2.texte + (tenu && !cloison ? " Les étagères de l'aile entrent par l'arrière, avant le fond, et tiennent aussi sur le bout de l'aile." : suiteA + (tenu ? " Les étagères tiennent aussi sur le bout de l'aile." : ""));
    }
    // Un L en deux planches : le renfort d'abord, sous la partie du fond, puis l'aile posée dessus.
    [[e, 1], [s2, 2]].forEach(function (x) {
      var r = R.pieces.filter(function (q) { return q.raccord && q.etape === x[1]; }); if (!x[0] || !r.length) return;
      x[0].texte += " " + (x[1] === 2 ? "L'étagère en L est" : r.length > 1 && R.pieces.some(function (q) { return q.tout && q.etape === x[1] && /^Étagère/.test(q.nom); }) ? "Chaque planche en L est" : "Le dessus en L est") + " en deux parties : visse le renfort à plat sous la première, la moitié dépassant au raccord, pose la seconde dessus et visse-la par-dessous avec les vis de 30 mm." + (x[1] === 1 && R.pieces.some(function (q) { return q.tout && /^Dessous/.test(q.nom) && q.avec.length < 2; }) ? " Le dessous se pose au sol, ses deux parties bord à bord : il n'a pas besoin de renfort." : "");
    });
    R.pieces.filter(function (q) { return q.visse; }).slice(0, 1).forEach(function (q) { var x = q.etape === 2 && s2 || e; if (x) x.texte = x.texte.replace(/( Ferme avec .*)?$/, function (f) { return (R.pieces.some(function (o) { return o.visse && !o.mural; }) ? " Sous l'étagère du coin, colle le tasseau près du bord, d'un appui à l'autre, avec la colle de fixation." : "") + (R.pieces.some(function (o) { return o.mural; }) ? " Sous l'étagère de l'aile qui va jusqu'au mur, colle un tasseau contre le bord du fond." : "") + " Visse-le par-dessous avec les vis de 40 mm." + f; }); });
    if (e && fermer.length) e.texte = e.texte.replace(/ ?Ferme avec l'autre côté\./, "") + (croix === "x" ? " Garde le côté droit pour la fin : il ferme le meuble une fois l'intérieur monté." : " Garde le dessus pour la fin : il ferme le meuble une fois l'intérieur monté.");
  }

  // ------------------------------------------------------------ le nom des chants et des faces (le plan de perçage est dans percage.js)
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
  window.Fabrication = { TECHNIQUES: TECHNIQUES, ORDRE: ORDRE, conseiller: conseiller, choisie: choisie, appliquer: appliquer, outilsDispo: outilsDispo,
    geometrie: { bornes: bornes, normale2: normale2, normaleArete: normaleArete, nomDirection: nomDirection, nomFace: nomFace, fmt: fmt } };
})();
