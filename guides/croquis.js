/*
 * Du croquis à main levée au plan (maison.html, « Générer le plan »). Inspiré du meuble dessiné au doigt de
 * l'atelier (atelier.js : simplifier, redresser), mais pour un logement entier :
 *
 *  1. chaque trait de mur est simplifié (Ramer-Douglas-Peucker) ;
 *  2. le dessin peut être penché : on trouve son orientation dominante et on travaille dans ce repère ;
 *  3. un côté presque droit (moins de 10° d'écart) est redressé ; un biais franc (plus de 18°) est gardé, c'est un
 *     angle voulu ; entre les deux, on redresse et on le dit (question « garder l'angle ? ») ;
 *  4. les petits biais d'un coin arrondi au doigt disparaissent ; les murs presque alignés le deviennent (les
 *     murs déjà en place et ceux du niveau du dessous servent de repères) ;
 *  5. chaque bout libre est raccordé : à un autre bout, à un mur proche (en T), ou prolongé jusqu'au mur qu'il
 *     visait ; un trou trop grand pour être un oubli devient une question ;
 *  6. le graphe des murs est construit (maison.js) : croisements, murs partagés, pièces = espaces fermés ;
 *     les bouts qui dépassent d'un croisement sont coupés ;
 *  7. portes, fenêtres, baies, passages vont sur le mur le plus proche, largeur dessinée ramenée à une taille
 *     courante ; escaliers, trémies, poteaux et gaines prennent la boîte de leur trait ;
 *  8. une cote tapée donne l'échelle (la première) puis la vraie longueur des pièces (les suivantes).
 *
 * Le résultat garde son origine (src : « croquis ») ; sans cote, il est marqué approximatif.
 * Unités : centimètres du plan (la grille de dessin fait 1 m). Rien n'est envoyé : tout se calcule ici.
 */
"use strict";
(function () {
  var M = function () { return window.Maison; };
  var OUTILS_MUR = { exterieur: 1, porteur: 1, cloison: 1, limite: 1, muret: 1 };
  var OUTILS_OUV = { porte: 1, fenetre: 1, baie: 1, passage: 1, "porte-fenetre": 1 };
  var OUTILS_ELT = { escalier: 1, tremie: 1, poteau: 1, gaine: 1 };
  var DEG = Math.PI / 180;

  function rdp(pts, tol) {
    if (pts.length < 3) return pts.slice();
    var a = pts[0], b = pts[pts.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), dmax = 0, k = 0;
    for (var i = 1; i < pts.length - 1; i++) {
      var d = L ? Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L : Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]);
      if (d > dmax) { dmax = d; k = i; }
    }
    if (dmax <= tol) return [a, b];
    return rdp(pts.slice(0, k + 1), tol).slice(0, -1).concat(rdp(pts.slice(k), tol));
  }
  function rot(p, c, s) { return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; }
  function inter(p1, d1, p2, d2) {
    var den = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(den) < 1e-9) return null;
    var t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den;
    return [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
  }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function projSeg(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0;
    return { t: t, q: [a[0] + dx * Math.max(0, Math.min(1, t)), a[1] + dy * Math.max(0, Math.min(1, t))], d: Math.hypot(p[0] - a[0] - dx * Math.max(0, Math.min(1, t)), p[1] - a[1] - dy * Math.max(0, Math.min(1, t))) };
  }
  function mediane(v) { if (!v.length) return 1; var s = v.slice().sort(function (a, b) { return a - b; }); return s[Math.floor(s.length / 2)]; }

  // L'orientation dominante d'un ensemble de segments (angle modulo 90°, pondéré par la longueur).
  function orientation(segs) {
    // histogramme des angles modulo 90° (pas de 1°, lissé), pondéré par la longueur ; puis moyenne fine autour du pic
    var h = new Array(90).fill(0), tot = 0;
    segs.forEach(function (s) {
      var a = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]) / DEG, L = dist(s.a, s.b), m = ((a % 90) + 90) % 90;
      for (var k = -2; k <= 2; k++) h[((Math.round(m) + k) % 90 + 90) % 90] += L * (3 - Math.abs(k));
      tot += L;
    });
    if (!tot) return 0;
    var pic = 0; h.forEach(function (v, i) { if (v > h[pic]) pic = i; });
    var sx = 0, sy = 0;
    segs.forEach(function (s) {
      var a = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]) / DEG, L = dist(s.a, s.b), m = ((a % 90) + 90) % 90, d = m - pic;
      if (d > 45) d -= 90; if (d < -45) d += 90;
      if (Math.abs(d) <= 5) { sx += Math.cos(4 * m * DEG) * L; sy += Math.sin(4 * m * DEG) * L; }
    });
    var t = Math.atan2(sy, sx) / 4;
    if (t > Math.PI / 4) t -= Math.PI / 2;
    return Math.abs(t) < 3 * DEG ? 0 : t;
  }
  // Sorte d'un côté dans le repère : H (horizontal), V (vertical), D (biais), avec l'écart à l'équerre (degrés).
  function sorte(a, b) {
    var ang = Math.atan2(b[1] - a[1], b[0] - a[0]) / DEG, m = ((ang % 180) + 180) % 180;   // 0..180
    var eH = Math.min(m, 180 - m), eV = Math.abs(m - 90);
    if (eH <= eV) return { s: eH < 10 ? "H" : "D", ecart: eH, ang: ang };
    return { s: eV < 10 ? "V" : "D", ecart: eV, ang: ang };
  }

  /*
   * traits : [{ outil, pts: [[x, y]…] (cm), e: cm par pixel au moment du dessin, valeur: cm (cote) }]
   * o.ancres : segments fixes déjà en place [{ a: [x, y], b: [x, y] }] (murs du niveau, et ceux du dessous pour l'alignement)
 * o.garder : milieux [x, y] de murs en biais à garder tels quels (réponse « c'était voulu »)
   * Rend { segments: [{ a, b, sorte }], ouvertures: [{ type, pts }], elements: [...], cotes: [...], questions: [...], tol, theta }
   */
  function interpreter(traits, o) {
    o = o || {};
    var tousE = traits.map(function (t) { return t.e || 1; }), e = mediane(tousE);
    var tol = Math.max(12, Math.min(60, 18 * e));
    var questions = [];
    // 1. simplification des traits de murs, en chaînes
    var chaines = [];
    traits.forEach(function (t, it) {
      if (!OUTILS_MUR[t.outil] || !t.pts || t.pts.length < 2) return;
      var te = t.e || e, s = rdp(t.pts, Math.max(3, 9 * te));
      var ferme = s.length >= 4 && dist(s[0], s[s.length - 1]) < 1.6 * tol;   // tol suit le zoom : environ 30 px à l'écran
      if (ferme) { s = s.slice(0, -1); }
      if (s.length < 2) return;
      if (longueurChaine(s) < tol * 1.2) return;   // un point, une rature
      chaines.push({ pts: s, ferme: ferme, sorte: t.outil, trait: it });
    });
    var tousSegs = [];
    chaines.forEach(function (c) { for (var i = 0; i + 1 < c.pts.length + (c.ferme ? 1 : 0); i++) tousSegs.push({ a: c.pts[i], b: c.pts[(i + 1) % c.pts.length] }); });
    (o.ancres || []).forEach(function (s) { tousSegs.push({ a: s.a, b: s.b }); });
    // 2. le repère du dessin
    var theta = o.theta != null ? o.theta : orientation(tousSegs), c0 = Math.cos(-theta), s0 = Math.sin(-theta), c1 = Math.cos(theta), s1 = Math.sin(theta);
    var dansRepere = function (p) { return rot(p, c0, s0); }, horsRepere = function (p) { return rot(p, c1, s1); };
    chaines.forEach(function (c) { c.pts = c.pts.map(dansRepere); });
    var ancres = (o.ancres || []).map(function (s) { return { a: dansRepere(s.a), b: dansRepere(s.b), fixe: true }; });
    var garder = (o.garder || []).map(dansRepere);
    // 3-4. côtés redressés ; petits biais de coin retirés ; côtés de même sens fusionnés
    var cotes = [];
    chaines.forEach(function (c) {
      var n = c.pts.length, bords = [];
      for (var i = 0; i + 1 < n + (c.ferme ? 1 : 0); i++) { var a = c.pts[i], b = c.pts[(i + 1) % n], so = sorte(a, b); bords.push({ a: a, b: b, s: so.s, ecart: so.ecart, ang: so.ang }); }
      // fusion des voisins de même sens
      var f = [];
      bords.forEach(function (b) {
        var d = f[f.length - 1];
        if (d && d.s === b.s && (b.s !== "D" || Math.abs(angDiff(d.ang, b.ang)) < 12)) { d.b = b.b; return; }
        f.push(b);
      });
      if (c.ferme && f.length > 1) { var p = f[0], q = f[f.length - 1]; if (p.s === q.s && (p.s !== "D" || Math.abs(angDiff(p.ang, q.ang)) < 12)) { q.b = p.b; f.shift(); } }
      // un ou plusieurs petits biais entre deux côtés droits viennent d'un coin arrondi au doigt : retirés
      var avant = f.length, seuil = Math.max(1.4 * tol, 0.1 * longueurChaine(c.pts)), nf = f.length, retirer = {};
      for (var i0 = 0; i0 < nf; i0++) {
        if (f[i0].s === "D" || f[(i0 + 1) % nf].s !== "D") continue;
        if (!c.ferme && i0 === nf - 1) continue;
        // une suite de biais après le côté droit i0
        var j = (i0 + 1) % nf, run = [], Lr = 0;
        while (f[j].s === "D" && run.length < nf) { run.push(j); Lr += dist(f[j].a, f[j].b); if (!c.ferme && j === nf - 1) { j = -1; break; } j = (j + 1) % nf; }
        if (j < 0 || f[j].s === "D" || f[j].s === f[i0].s) continue;
        if (Lr < seuil) run.forEach(function (k) { retirer[k] = true; });
      }
      f = f.filter(function (b, i) { return !retirer[i]; });
      // biais à moins de 18° de l'équerre : redressé, mais on demande
      f.forEach(function (b) {
        b.L = dist(b.a, b.b);
        if (b.s === "D") {
          var so = sorte(b.a, b.b);
          var mb = [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2];
          var voulu = garder.some(function (g) { return dist(g, mb) < Math.max(2 * tol, 0.25 * b.L); });   // réponse « garder l'angle »
          if (so.ecart < 18 && b.L > 2 * tol && !voulu) {
            var vers = (Math.abs(((so.ang % 180) + 180) % 180 - 90) < 45) ? "V" : "H";
            b.s = vers; b.redresse = Math.round(so.ecart);
          } else if (Math.abs(so.ecart - 45) < 4) {   // presque 45° : 45° juste
            var a45 = Math.round(so.ang / 45) * 45 * DEG, m = [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2], h = b.L / 2;
            b.a = [m[0] - Math.cos(a45) * h, m[1] - Math.sin(a45) * h]; b.b = [m[0] + Math.cos(a45) * h, m[1] + Math.sin(a45) * h];
          }
        }
      });
      var cc = { ferme: c.ferme && f.length >= 3, bords: f, sorte: c.sorte, retires: avant - f.length };
      cotes.push(cc);
    });
    // valeur de chaque droite H (y) ou V (x)
    var droites = [];
    cotes.forEach(function (c) { c.bords.forEach(function (b) { if (b.s === "H") { b.v = (b.a[1] + b.b[1]) / 2; droites.push(b); } else if (b.s === "V") { b.v = (b.a[0] + b.b[0]) / 2; droites.push(b); } }); });
    // alignement : les droites presque confondues prennent la même valeur ; une ancre impose la sienne
    ["H", "V"].forEach(function (s) {
      var l = droites.filter(function (b) { return b.s === s; }).map(function (b) { return { b: b, v: b.v, w: dist(b.a, b.b) }; });
      ancres.forEach(function (an) {
        var so = sorte(an.a, an.b); if (so.s !== s) return;
        l.push({ v: s === "H" ? (an.a[1] + an.b[1]) / 2 : (an.a[0] + an.b[0]) / 2, w: 1e6, fixe: true });
      });
      l.sort(function (a, b) { return a.v - b.v; });
      var groupes = [];
      l.forEach(function (x) { var g = groupes[groupes.length - 1]; if (g && x.v - g[g.length - 1].v < 0.7 * tol) g.push(x); else groupes.push([x]); });
      groupes.forEach(function (g) {
        var fixe = g.filter(function (x) { return x.fixe; })[0], sw = 0, sv = 0;
        g.forEach(function (x) { sw += x.w; sv += x.v * x.w; });
        var v = fixe ? fixe.v : sv / sw;
        g.forEach(function (x) { if (x.b) x.b.v = v; });
      });
    });
    // sommets refaits : intersection des droites voisines
    var segs = [];
    function ligne(b) { return b.s === "H" ? { p: [0, b.v], d: [1, 0] } : b.s === "V" ? { p: [b.v, 0], d: [0, 1] } : { p: b.a, d: [b.b[0] - b.a[0], b.b[1] - b.a[1]] }; }
    function surLigne(p, li) { var dx = li.d[0], dy = li.d[1], L2 = dx * dx + dy * dy, t = ((p[0] - li.p[0]) * dx + (p[1] - li.p[1]) * dy) / L2; return [li.p[0] + dx * t, li.p[1] + dy * t]; }
    cotes.forEach(function (c) {
      var f = c.bords, n = f.length; if (!n) return;
      var L = f.map(ligne), som = [];
      for (var i = 0; i < n; i++) {
        if (!c.ferme && i === 0) { som.push(surLigne(f[0].a, L[0])); continue; }
        var q = inter(L[(i - 1 + n) % n].p, L[(i - 1 + n) % n].d, L[i].p, L[i].d);
        som.push(q || surLigne(f[i].a, L[i]));
      }
      if (!c.ferme) som.push(surLigne(f[n - 1].b, L[n - 1]));
      var nb = c.ferme ? n : n;
      for (i = 0; i < nb; i++) {
        var a = som[i], b = som[(i + 1) % som.length];
        if (!c.ferme && i === n) break;
        if (dist(a, b) < 0.5 * tol) continue;
        segs.push({ a: a, b: b, sorte: c.sorte, ligne: L[i], s: f[i].s, debut: !c.ferme && i === 0, fin: !c.ferme && i === n - 1, redresse: f[i].redresse });
      }
    });
    // 5. bouts libres : raccordés
    var cibles = function () { return segs.concat(ancres.map(function (a) { return { a: a.a, b: a.b, ligne: { p: a.a, d: [a.b[0] - a.a[0], a.b[1] - a.a[1]] }, fixe: true }; })); };
    segs.forEach(function (s) {
      [["a", s.debut], ["b", s.fin]].forEach(function (x) {
        if (!x[1]) return;
        var P = s[x[0]], autre = x[0] === "a" ? s.b : s.a, dir = [P[0] - autre[0], P[1] - autre[1]], Ld = Math.hypot(dir[0], dir[1]) || 1; dir = [dir[0] / Ld, dir[1] / Ld];
        var best = null;
        cibles().forEach(function (w) {
          if (w === s) return;
          // a) un autre bout ou sommet tout près
          [w.a, w.b].forEach(function (Q) {
            var d = dist(P, Q); if (d < tol && (!best || d < best.d - 0.01 || best.k !== "bout")) {
              var I = inter(s.ligne.p, s.ligne.d, w.ligne.p, w.ligne.d), cible = I && dist(I, P) < 1.6 * tol ? I : Q;
              if (!best || best.k !== "bout" || d < best.d) best = { k: "bout", d: d, q: cible };
            }
          });
          if (best && best.k === "bout") return;
          // b) un mur tout près (raccord en T) : on prolonge ou on raccourcit jusqu'à sa ligne
          var pr = projSeg(P, w.a, w.b);
          if (pr.d < tol && pr.t > -0.05 && pr.t < 1.05) {
            var I2 = inter(s.ligne.p, s.ligne.d, w.ligne.p, w.ligne.d);
            if (I2 && dist(I2, P) < 1.6 * tol && (!best || pr.d < best.d)) best = { k: "t", d: pr.d, q: I2 };
          }
        });
        if (!best) {   // c) prolonger dans le sens du trait jusqu'au mur visé
          var vise = null;
          cibles().forEach(function (w) {
            if (w === s) return;
            var I3 = inter(P, dir, w.a, [w.b[0] - w.a[0], w.b[1] - w.a[1]]); if (!I3) return;
            var t = (I3[0] - P[0]) * dir[0] + (I3[1] - P[1]) * dir[1], pr2 = projSeg(I3, w.a, w.b);
            if (t > 0 && pr2.d < tol && (!vise || t < vise.t)) vise = { t: t, q: I3 };   // le mur visé peut lui aussi s'arrêter un peu court
          });
          if (vise && vise.t < 1.2 * tol) best = { k: "prolonge", d: vise.t, q: vise.q };
          else if (vise && vise.t < 6 * tol) questions.push({ id: "fermer-" + segs.indexOf(s) + x[0], type: "fermer", texte: "Ce mur s'arrête à " + Math.round(vise.t) + " cm d'un autre. Les raccorder ?", a: horsRepere(P), b: horsRepere(vise.q), sorte: s.sorte });
        }
        if (best) { s[x[0]] = best.q; if (x[0] === "a") s.debut = false; else s.fin = false; }
      });
    });
    // un trait de mur redressé : on demande s'il fallait garder l'angle
    segs.forEach(function (s, i) {
      if (s.redresse) questions.push({ id: "angle-" + i, type: "angle", texte: "Un mur penchait de " + s.redresse + "° : je l'ai mis d'équerre. C'était voulu ?", ecart: s.redresse, mid: horsRepere([(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]) });
    });
    // retour au repère du plan
    var sortie = segs.filter(function (s) { return dist(s.a, s.b) > 0.5 * tol; }).map(function (s) { return { a: horsRepere(s.a), b: horsRepere(s.b), sorte: s.sorte }; });
    // 7. ouvertures, éléments, cotes (tels quels : posés après la construction des murs)
    var ouvertures = [], elements = [], cotesTapees = [];
    traits.forEach(function (t) {
      if (!t.pts || !t.pts.length) return;
      if (OUTILS_OUV[t.outil]) ouvertures.push({ type: t.outil === "porte-fenetre" ? "porte-fenetre" : t.outil, pts: t.pts, e: t.e || e });
      else if (OUTILS_ELT[t.outil]) elements.push(boiteElement(t, theta, tol));
      else if (t.outil === "cote" && t.valeur > 10 && t.pts.length >= 2) cotesTapees.push({ a: t.pts[0], b: t.pts[t.pts.length - 1], valeur: t.valeur });
    });
    return { segments: sortie, ouvertures: ouvertures, elements: elements, cotes: cotesTapees, questions: questions, tol: tol, theta: theta };
  }
  function longueurChaine(s) { var L = 0; for (var i = 0; i + 1 < s.length; i++) L += dist(s[i], s[i + 1]); return L; }
  function angDiff(a, b) { var d = ((a - b) % 180 + 180) % 180; return d > 90 ? d - 180 : d; }

  // La boîte d'un escalier, d'une trémie, d'un poteau ou d'une gaine, dans le repère du dessin.
  function boiteElement(t, theta, tol) {
    var T = window.Maison.TYPES_ELEMENT[t.outil], c0 = Math.cos(-theta), s0 = Math.sin(-theta);
    var pts = t.pts.map(function (p) { return rot(p, c0, s0); });
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, W = x1 - x0, H = y1 - y0;
    var c = rot([cx, cy], Math.cos(theta), Math.sin(theta));
    var long = W >= H, w, d, a = theta / DEG;
    if (t.outil === "poteau" || t.outil === "gaine") {
      w = Math.max(T.w, Math.round(W / 5) * 5); d = Math.max(T.d, Math.round(H / 5) * 5);
      if (W < tol) w = T.w; if (H < tol) d = T.d;
      return { type: t.outil, x: c[0], y: c[1], w: w, d: d, a: Math.round(a), src: "croquis" };
    }
    // escalier, trémie : la longueur est le grand côté ; la montée va du début du trait vers sa fin
    var Lg = Math.max(W, H), lg = Math.min(W, H);
    d = Math.max(150, Math.round(Lg / 5) * 5); w = lg < 50 ? T.w : Math.max(60, Math.round(lg / 5) * 5);
    var p0 = pts[0], p1 = pts[pts.length - 1], monte = long ? (p1[0] >= p0[0] ? 1 : -1) : (p1[1] >= p0[1] ? 1 : -1);
    // repère de l'élément : largeur le long de x local, longueur le long de y local (montée vers +y si monte = 1)
    var ang = long ? (monte > 0 ? -90 : 90) : (monte > 0 ? 0 : 180);
    return { type: t.outil, x: c[0], y: c[1], w: w, d: d, a: Math.round(((a + ang) % 360 + 360) % 360), src: "croquis" };
  }

  // Taille courante la plus proche, pour une ouverture dessinée.
  function tailleCourante(type, larg) {
    var T = window.Maison.TYPES_OUVERTURE[type];
    if (!(larg > 0)) return T.larg;
    if (type === "porte") { var std = [63, 73, 83, 93]; return std.reduce(function (b, x) { return Math.abs(x - larg) < Math.abs(b - larg) ? x : b; }, 83); }
    var v = Math.round(larg / 10) * 10;
    return Math.max(T.min, Math.min(T.max, v));
  }

  /*
   * Pose le résultat dans le niveau n du logement l. Les murs existants restent (ils ont servi d'ancres) ; les
   * nouveaux s'y raccordent. Rend { murs, ouvertures, elements, questions, approx }.
   */
  function appliquer(l, n, res, o) {
    o = o || {};
    var Mo = M(), B = l.bati, avant = Mo.mursDe(B, n).length, idsAvant = {};
    Mo.mursDe(B, n).forEach(function (m) { idsAvant[m.id] = 1; });
    var tolN = Math.min(8, res.tol * 0.25);
    res.segments.forEach(function (s) {
      var a = Mo.noeudEn(B, n, s.a[0], s.a[1], tolN), b = Mo.noeudEn(B, n, s.b[0], s.b[1], tolN);
      if (a.id !== b.id) Mo.ajouterMur(B, n, a, b, { sorte: s.sorte, src: "croquis" });
    });
    Mo.normaliser(B, n);
    // les bouts qui dépassent d'un croisement (trait trop long) : coupés, sauf s'ils sont vraiment longs
    for (var k = 0; k < 6; k++) {
      var deg = {}, ms = Mo.mursDe(B, n), retire = false;
      ms.forEach(function (m) { deg[m.a] = (deg[m.a] || 0) + 1; deg[m.b] = (deg[m.b] || 0) + 1; });
      ms.forEach(function (m) {
        if (idsAvant[m.id] || retire) return;
        var L = Mo.longueurMur(B, m), libreA = deg[m.a] === 1, libreB = deg[m.b] === 1;
        if ((libreA !== libreB) && L < 1.3 * res.tol) { Mo.supprimerMur(B, m.id); retire = true; }
        else if (libreA && libreB && L < 2 * res.tol) { Mo.supprimerMur(B, m.id); retire = true; }
      });
      if (!retire) break;
      Mo.normaliser(B, n);
    }
    // ouvertures : sur le mur le plus proche du trait
    var nbOuv = 0, perdues = 0;
    res.ouvertures.forEach(function (op) {
      var best = null;
      Mo.mursDe(B, n).forEach(function (m) {
        if (m.sorte === "limite") return;
        var g = Mo.geo(B, m), sd = 0, ts = [];
        op.pts.forEach(function (p) {
          var t = (p[0] - g.a.x) * g.ux + (p[1] - g.a.y) * g.uy, dd = Math.abs((p[0] - g.a.x) * g.nx + (p[1] - g.a.y) * g.ny);
          var hors = t < 0 ? -t : t > g.L ? t - g.L : 0;
          sd += Math.hypot(dd, hors); ts.push(t);
        });
        sd /= op.pts.length;
        if (sd < 2 * res.tol && (!best || sd < best.d)) best = { d: sd, m: m, g: g, ts: ts };
      });
      if (!best) { perdues++; return; }
      var T = Mo.TYPES_OUVERTURE[op.type], t0 = Math.min.apply(null, best.ts), t1 = Math.max.apply(null, best.ts);
      var dess = t1 - t0, larg = dess < 0.6 * res.tol ? T.larg : tailleCourante(op.type, dess);
      larg = Math.min(larg, best.g.L - 10);
      var c = (Math.max(0, t0) + Math.min(best.g.L, t1)) / 2, pos = Math.max(0, Math.min(best.g.L - larg, c - larg / 2));
      // côté où la porte s'ouvre : celui où le trait penche (un arc dessiné dans la pièce), sinon décidé plus bas
      var off = 0; op.pts.forEach(function (p) { off += (p[0] - best.g.a.x) * best.g.nx + (p[1] - best.g.a.y) * best.g.ny; }); off /= op.pts.length;
      // une ouverture déjà là au même endroit : on la remplace (croquis refait)
      B.ouvertures = B.ouvertures.filter(function (x) { return !(x.mur === best.m.id && Math.min(x.pos + x.larg, pos + larg) - Math.max(x.pos, pos) > Math.min(x.larg, larg) * 0.5); });
      B.ouvertures.push({ id: Mo.id("o"), mur: best.m.id, type: op.type, pos: Math.round(pos), larg: larg, haut: T.haut, allege: T.allege, cote: Math.abs(off) > 0.3 * res.tol ? (off > 0 ? 1 : -1) : 0, charniere: 0, src: "croquis", conf: dess < 0.6 * res.tol ? "estime" : null });
      nbOuv++;
    });
    // éléments
    var dessus = Mo.niveauAuDessus(B, n);
    res.elements.forEach(function (e) { e.id = Mo.id("e"); e.n = n; if (e.type === "escalier" && dessus) e.vers = dessus.id; B.elements.push(e); });
    // l'échelle de ce croquis : celle de tout le plan, ou celle de ce seul niveau quand le reste a déjà ses vraies cotes
    var E = avant ? Mo.echelleDe(B, n) : Mo.echelleDuCroquis(B, n);
    if (!avant && (!res.cotes.length || E !== B.echelle) && o.approx !== false) E.approx = true;
    Mo.deriver(l);
    // côté des portes non décidé : vers la pièce (si l'autre côté est dehors), sinon vers la plus petite pièce
    B.ouvertures.forEach(function (x) {
      if (x.cote) return;
      var m = Mo.mur(B, x.mur), g = Mo.geo(B, m); if (!g) { x.cote = 1; return; }
      var mid = g.a.x + g.ux * (x.pos + x.larg / 2), midy = g.a.y + g.uy * (x.pos + x.larg / 2), cote = 1, best = null;
      [1, -1].forEach(function (s) {
        var px = mid + g.nx * s * 40, py = midy + g.ny * s * 40;
        l.pieces.forEach(function (p) { if (p.derive && p.n === n && window.Logement.dedans(p, px, py)) { var S = window.Logement.surfaceSol(p); if (!best || (x.type === "porte" ? S < best.S : S > best.S)) { best = { S: S, s: s }; } } });
      });
      x.cote = best ? best.s : cote;
    });
    Mo.deriver(l);
    // cotes : la première donne l'échelle, les suivantes la longueur intérieure d'une pièce
    var cotesFaites = 0, laissees = [];
    res.cotes.forEach(function (ct) {
      var mid = [(ct.a[0] + ct.b[0]) / 2, (ct.a[1] + ct.b[1]) / 2], L = dist(ct.a, ct.b);
      if (!avant && L > 10 && Mo.metALEchelle(E, ct.valeur / L)) {
        Mo.mettreAEchelle(l, ct.valeur / L, Mo.seulALEchelle(B, n) ? n : null);
        E.refs = 1; E.approx = true; cotesFaites++;
        Mo.deriver(l);
        return;
      }
      var r = appliquerCote(l, n, ct);
      if (r.ok) cotesFaites++;
      else if (r.conflits) laissees.push("La cote de " + Math.round(ct.valeur) + " cm de ton croquis changerait " + r.conflits.map(function (c) { return "le mur " + c.lettre + " de « " + c.piece + " » (" + c.avant + " cm)"; }).join(" et ") + ", que tu as donné aussi : je ne l'ai pas appliquée. Remesure, puis tape la bonne valeur sur le plan.");
    });
    if (cotesFaites && !avant) E.refs = E.refs || 1;
    // questions sur la forme : petits espaces
    var qs = res.questions.slice();
    laissees.forEach(function (t, i) { qs.push({ id: "cote-" + i, type: "info", texte: t }); });
    l.pieces.forEach(function (p) {
      if (!p.derive || p.n !== n) return;
      var S = window.Logement.surfaceSol(p);
      if (S < 1.2) qs.push({ id: "petit-" + p.id, type: "petit", piece: p.id, texte: "Un petit espace de " + window.Logement.fmt(S, 1) + " m² : qu'est-ce que c'est ?" });
    });
    if (perdues) qs.push({ id: "perdues", type: "info", texte: perdues + (perdues > 1 ? " ouvertures dessinées loin de tout mur : pose-les" : " ouverture dessinée loin de tout mur : pose-la") + " à la main (touche un mur, puis « + Porte » ou « + Fenêtre »)." });
    Mo.journal(B, "Plan généré depuis le croquis (" + (Mo.mursDe(B, n).length - avant) + " murs, " + nbOuv + " ouvertures)");
    return { murs: Mo.mursDe(B, n).length - avant, ouvertures: nbOuv, elements: res.elements.length, questions: qs, approx: !!E.approx };
  }
  // Une cote tapée sur le plan : la pièce où elle est tracée prend cette longueur intérieure, dans ce sens.
  // Une cote qui en contredit une autre n'est pas appliquée : même réponse que Maison.coterMur.
  function appliquerCote(l, n, ct) {
    var Mo = M(), L = window.Logement, mid = [(ct.a[0] + ct.b[0]) / 2, (ct.a[1] + ct.b[1]) / 2];
    var dx = ct.b[0] - ct.a[0], dy = ct.b[1] - ct.a[1], Lc = Math.hypot(dx, dy) || 1; dx /= Lc; dy /= Lc;
    var p = l.pieces.filter(function (q) { return q.derive && q.n === n && L.dedans(q, mid[0], mid[1]); })[0];
    var best = null;
    if (p) L.murs(p).forEach(function (mu, i) {
      if (Math.abs(mu.ux * dx + mu.uy * dy) < 0.95 || !p.murIds[i] || !p.murIds[i].length) return;
      var d = Math.abs((mid[0] - mu.a.x) * mu.nx + (mid[1] - mu.a.y) * mu.ny);   // à longueur égale, le mur près duquel elle est tracée
      if (!best || mu.long > best.mu.long + 1 || (mu.long > best.mu.long - 1 && d < best.d)) best = { mu: mu, i: i, d: d };
    });
    if (!best) {   // tracée sur un mur, hors des pièces : longueur d'axe du mur le plus proche et parallèle
      var w = null;
      Mo.mursDe(l.bati, n).forEach(function (m) {
        var g = Mo.geo(l.bati, m); if (Math.abs(g.ux * dx + g.uy * dy) < 0.95) return;
        var d = Math.abs((mid[0] - g.a.x) * g.nx + (mid[1] - g.a.y) * g.ny); if (!w || d < w.d) w = { d: d, m: m };
      });
      if (!w) return { ok: false };
      return Mo.coterMur(l, w.m.id, ct.valeur);
    }
    if (p.murIds[best.i].length === 1) return Mo.coterCote(l, p.id, best.i, ct.valeur, { origine: "saisie" });
    var m = Mo.mur(l.bati, p.murIds[best.i][0]); if (!m) return { ok: false };
    // l'écart à rattraper est celui de la longueur intérieure ; on étire depuis le mur
    return Mo.coterMur(l, m.id, Mo.geo(l.bati, m).L + (ct.valeur - best.mu.long));
  }

  window.Croquis = { interpreter: interpreter, appliquer: appliquer, appliquerCote: appliquerCote, rdp: rdp, orientation: orientation, tailleCourante: tailleCourante };
})();
