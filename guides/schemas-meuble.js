// Les schémas 2D cotés d'un projet de l'atelier, pour son guide complet (guide-meuble.js) : le meuble de face, de côté et de dessus,
// le tracé de chaque panneau (où arrivent les autres), la coupe de l'assemblage choisi et celle d'une charnière.
// Tout vient de la géométrie du projet (Atelier.calculer) : rien n'est écrit d'avance. Cotes en centimètres, comme le mètre ruban.
"use strict";
(function () {
  var A = window.Atelier, E = A.echapper, ENCRE = "#222420", COTE = "#5E6058", NEUF = "#FFD873", CHOIX = "#F3E3B5", BOIS = "#EFE9DC";
  function ps(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cm(x) { return A.fmt(x / 10); }
  function r1(x) { return Math.round(x * 10) / 10; }
  function type(q) { return A.MAT[q.mat].type; }
  function boite(q) { return A.boiteEnglobante([q]); }

  // ------------------------------------------------------------ les vues du meuble
  // droite, haut : les deux axes de la feuille ; vers : vers celui qui regarde.
  var VUES = {
    face: { nom: "de face", droite: [1, 0, 0], haut: [0, 0, 1], vers: [0, -1, 0] },
    cote: { nom: "de côté", droite: [0, -1, 0], haut: [0, 0, 1], vers: [-1, 0, 0] },
    dessus: { nom: "de dessus", droite: [1, 0, 0], haut: [0, 1, 0], vers: [0, 0, 1] }
  };
  function texte(x, y, t, fs, o) {
    o = o || {};
    return '<text x="' + r1(x) + '" y="' + r1(y) + '" font-size="' + r1(fs) + '" text-anchor="' + (o.ancre || "middle") + '" fill="' + (o.couleur || ENCRE) + '"' + (o.gras ? ' font-weight="700"' : "") +
      (o.tourne ? ' transform="rotate(-90 ' + r1(x) + " " + r1(y) + ')"' : "") + (o.cerne ? ' stroke="#fff" stroke-width="' + r1(fs * 0.22) + '" stroke-linejoin="round" paint-order="stroke"' : "") + ">" + E(t) + "</text>";
  }
  function ligne(x1, y1, x2, y2, e, c, tirets) { return '<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) + '" stroke="' + (c || ENCRE) + '" stroke-width="' + r1(e) + '"' + (tirets ? ' stroke-dasharray="' + tirets + '"' : "") + "/>"; }
  // Une cote : deux traits de rappel, une ligne, des bouts en biais comme sur un plan, et le chiffre. Horizontale si y1 = y2.
  function cote(x1, y1, x2, y2, t, fs, o) {
    var k = fs * 0.35, e = fs * 0.07, h = ligne(x1, y1, x2, y2, e, COTE);
    [[x1, y1], [x2, y2]].forEach(function (p) { h += ligne(p[0] - k, p[1] + k, p[0] + k, p[1] - k, e * 1.6, COTE); });
    var debout = Math.abs(x2 - x1) < Math.abs(y2 - y1), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return h + (debout ? texte(mx - fs * 0.35, my, t, fs, { tourne: true, cerne: true, gras: o && o.gras }) : texte(mx, my - fs * 0.35, t, fs, { cerne: true, gras: o && o.gras }));
  }
  function svg(x0, y0, l, h, dedans, titre) {
    return '<svg role="img" aria-label="' + E(titre) + '" viewBox="' + [x0, y0, l, h].map(r1).join(" ") + '" xmlns="http://www.w3.org/2000/svg">' + dedans + "</svg>";
  }

  // Les cases vides vues de face, mesurées entre les panneaux : [{ x0, x1, z0, z1 }]. Une case bordée par un panneau en biais n'a pas de cote.
  function cases(R) {
    var P = R.pieces.filter(function (q) { return type(q) === "panneau" && q.etape <= 2 && !/^(Fond|Plinthe|Façade|Porte)/.test(q.nom); }), B = P.map(boite);
    function uniq(l) { l.sort(function (a, b) { return a - b; }); return l.filter(function (x, i) { return !i || x - l[i - 1] > 0.8; }); }
    if (!P.length) return [];
    var xs = uniq([].concat.apply([], B.map(function (b) { return [b[0][0], b[1][0]]; }))), zs = uniq([].concat.apply([], B.map(function (b) { return [b[0][2], b[1][2]]; }))), nx = xs.length - 1, nz = zs.length - 1, par = [], plein = [];
    function biais(q, b) { return [0, 2].some(function (k) { return [q.u, q.v, q.w].some(function (v) { return Math.abs(v[k]) > 0.02 && Math.abs(v[k]) < 0.999 && Math.abs(v[k === 0 ? 2 : 0]) > 0.02; }); }) || q.face && q.face.length === 4 && Math.abs((b[1][0] - b[0][0]) * (b[1][2] - b[0][2]) - Math.abs(aire(q.face))) > 60; }
    // penches : en biais vus de dessus (un côté qui suit un mur) ; couche : en biais vus de face (un avant qui monte en pente).
    function pente(q) { return [q.u, q.v, q.w].some(function (v) { return Math.abs(v[0]) > 0.02 && Math.abs(v[2]) > 0.02; }); }
    var couche = P.map(pente), penches = P.map(function (q, i) { return !couche[i] && biais(q, B[i]); });
    for (var k = 0; k < nx * nz; k++) par.push(k);
    function chef(i) { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }
    for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++) {
      var mx = (xs[i] + xs[i + 1]) / 2, mz = (zs[j] + zs[j + 1]) / 2;
      plein[i * nz + j] = B.some(function (b) { return mx > b[0][0] && mx < b[1][0] && mz > b[0][2] && mz < b[1][2]; });
    }
    for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) { k = i * nz + j; if (plein[k]) continue;
      if (i + 1 < nx && !plein[k + nz]) par[chef(k)] = chef(k + nz);
      if (j + 1 < nz && !plein[k + 1]) par[chef(k)] = chef(k + 1);
    }
    var g = {};
    for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) { k = i * nz + j; if (plein[k]) continue; var c = chef(k), b = g[c] || (g[c] = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, a: 0, bord: false });
      b.x0 = Math.min(b.x0, xs[i]); b.x1 = Math.max(b.x1, xs[i + 1]); b.z0 = Math.min(b.z0, zs[j]); b.z1 = Math.max(b.z1, zs[j + 1]); b.a += (xs[i + 1] - xs[i]) * (zs[j + 1] - zs[j]);
      if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) b.bord = true;
    }
    return Object.keys(g).map(function (k) { return g[k]; }).filter(function (c) {
      if (c.bord || Math.abs(c.a - (c.x1 - c.x0) * (c.z1 - c.z0)) >= 50 || c.x1 - c.x0 < 30 || c.z1 - c.z0 < 30) return false;
      function touche(b) { return b[0][0] < c.x1 + 3 && b[1][0] > c.x0 - 3 && b[0][2] < c.z1 + 3 && b[1][2] > c.z0 - 3; }
      // Une étagère au bout en biais reste plate : seule la hauteur de la case est sûre. Un panneau qui penche n'en laisse aucune.
      var l = B.filter(function (b, n) { return penches[n] && touche(b); }); c.biais = l.length > 0;
      return !l.some(function (b) { return b[1][2] - b[0][2] < 60; }) && !B.some(function (b, n) { return couche[n] && touche(b); });
    });
  }
  function aire(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }

  // Une vue du meuble. o : { vue, etape (pièces jusqu'à cette étape, les siennes en jaune), cases, lettres, garder (filtre), titre }
  function vue(R, o) {
    var V = VUES[o.vue || "face"], pc = R.pieces.filter(function (q) { return (o.etape == null || q.etape <= o.etape) && (!o.garder || o.garder(q)); }); if (!pc.length) return "";
    function neuf(q) { return o.neuf ? o.neuf(q) : o.etape != null && q.etape === o.etape; }
    var F = [], x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, c0 = 1e9, c1 = -1e9, d0 = 1e9, d1 = -1e9;
    pc.forEach(function (q) {
      var mm = A.maille(q), prof = -1e9;
      mm.B.concat(mm.T).forEach(function (p) { var x = ps(p, V.droite), y = -ps(p, V.haut); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (type(q) !== "quinc") { c0 = Math.min(c0, x); c1 = Math.max(c1, x); d0 = Math.min(d0, y); d1 = Math.max(d1, y); } });
      // Une seule forme par face tournée vers nous : ses triangles dessinés ensemble, sans traits entre eux.
      mm.faces.forEach(function (f) {
        if (ps(f.n, V.vers) < 0.02) return; prof = -1e9;
        var d = f.tris.map(function (t) { return "M" + t.map(function (p) { prof = Math.max(prof, ps(p, V.vers)); return r1(ps(p, V.droite)) + " " + r1(-ps(p, V.haut)); }).join("L") + "Z"; }).join("");
        F.push({ d: d, prof: prof, bord: contour(f.tris, V), q: q });
      });
    });
    F.sort(function (a, b) { return a.prof - b.prof; });
    var L = x1 - x0, H = y1 - y0, tout = Math.max(L, H * 0.9, 300), fs = tout * 0.036, e = tout * 0.0026, mg = fs * 3.1, h = "";
    F.forEach(function (f) { var c = type(f.q) === "quinc" ? "#8E9089" : neuf(f.q) ? NEUF : o.etape != null ? "#F7F4EC" : BOIS; h += '<path d="' + f.d + '" fill="' + c + '"/><path d="' + f.bord + '" fill="none" stroke="' + ENCRE + '" stroke-width="' + r1(e) + '" stroke-linejoin="round"/>'; });
    // Les lettres, au milieu de la plus grande face visible de chaque pièce. La même lettre n'est écrite qu'une fois.
    var vues = {};
    if (o.lettres) F.slice().reverse().forEach(function (f) { var q = f.q; if (!q.rep || vues[q.rep] || o.etape != null && !neuf(q)) return; var b = boite(q), cx = (ps(b[0], V.droite) + ps(b[1], V.droite)) / 2, cy = -(ps(b[0], V.haut) + ps(b[1], V.haut)) / 2; vues[q.rep] = 1;
      h += '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(fs * 0.72) + '" fill="' + ENCRE + '"/>' + texte(cx, cy + fs * 0.3, q.rep, q.rep.length > 1 ? fs * 0.68 : fs * 0.84, { couleur: "#fff", gras: true }); });
    // Les dimensions libres, écrites dans chaque case : ce qu'on vérifie au mètre une fois la case montée.
    if (o.cases) cases(R).forEach(function (c) {
      var l = c.x1 - c.x0, ht = c.z1 - c.z0, t = c.biais ? "haut. " + cm(ht) : cm(l) + " × " + cm(ht), t1 = Math.min(fs * 0.95, l / (t.length * 0.56), ht * 0.5), cx = (c.x0 + c.x1) / 2, cy = -(c.z0 + c.z1) / 2;
      if (!c.biais && t1 < fs * 0.72 && ht > fs * 2.4) { var t2 = Math.min(fs * 0.95, l / (Math.max(cm(l).length, cm(ht).length + 2) * 0.56)); if (t2 >= fs * 0.5) h += texte(cx, cy - t2 * 0.15, cm(l), t2, { cerne: true }) + texte(cx, cy + t2 * 0.95, "× " + cm(ht), t2, { cerne: true }); }
      else if (t1 >= fs * 0.5) h += texte(cx, cy + t1 * 0.33, t, t1, { cerne: true });
    });
    var yb = y1 + fs * 1.7, xg = x0 - fs * 1.1;
    if (c0 > c1) { c0 = x0; c1 = x1; d0 = y0; d1 = y1; }   // l'ensemble sans les poignées : ce sont les cotes du meuble
    h += ligne(c0, y1 + fs * 0.3, c0, yb + fs * 0.5, e * 0.7, COTE) + ligne(c1, y1 + fs * 0.3, c1, yb + fs * 0.5, e * 0.7, COTE) + cote(c0, yb, c1, yb, cm(c1 - c0) + " cm", fs, { gras: true });
    h += ligne(x0 - fs * 0.3, d0, xg - fs * 0.5, d0, e * 0.7, COTE) + ligne(x0 - fs * 0.3, d1, xg - fs * 0.5, d1, e * 0.7, COTE) + cote(xg, d1, xg, d0, cm(d1 - d0) + " cm", fs, { gras: true });
    return svg(x0 - mg, y0 - fs * 0.8, L + mg + fs * 0.9, H + fs * 3.3, h, o.titre || "Le meuble vu " + V.nom + ", avec ses cotes");
  }
  // Le tour d'une face découpée en triangles : les côtés qui n'appartiennent qu'à un seul triangle.
  function contour(tris, V) {
    var n = {};
    function cle(p) { return r1(ps(p, V.droite)) + " " + r1(-ps(p, V.haut)); }
    tris.forEach(function (t) { for (var i = 0; i < 3; i++) { var a = cle(t[i]), b = cle(t[(i + 1) % 3]), k = a < b ? a + "|" + b : b + "|" + a; n[k] = (n[k] || 0) + 1; } });
    return Object.keys(n).filter(function (k) { return n[k] === 1; }).map(function (k) { return "M" + k.replace("|", "L"); }).join("");
  }

  // ------------------------------------------------------------ le tracé d'un panneau
  // Ce qui arrive sur les deux grandes faces d'une pièce : [{ q, face ("A" : dessous, "B" : dessus), pts (dans le repère de la pièce) }].
  function arrivees(R, q) {
    var l = [], x = q.pts.map(function (p) { return p[0]; }), y = q.pts.map(function (p) { return p[1]; }), bx = [Math.min.apply(null, x), Math.max.apply(null, x)], by = [Math.min.apply(null, y), Math.max.apply(null, y)];
    R.pieces.forEach(function (o) {
      if (o === q || type(o) !== "panneau" || o.etape > 2 || /^Fond/.test(o.nom)) return;
      var mm = A.maille(o), P = mm.B.concat(mm.T).map(function (p) { var d = [p[0] - q.o[0], p[1] - q.o[1], p[2] - q.o[2]]; return [ps(d, q.u), ps(d, q.v), ps(d, q.w)]; });
      var w0 = 1e9, w1 = -1e9; P.forEach(function (p) { w0 = Math.min(w0, p[2]); w1 = Math.max(w1, p[2]); });
      var f = w0 > q.ep - 2.6 && w0 < q.ep + 2.6 ? "B" : w1 > -2.6 && w1 < 2.6 ? "A" : ""; if (!f) return;
      if (w1 - w0 < 25) return;   // posée à plat contre elle (renfort, doublure) : rien à tracer
      var T = P.filter(function (p) { return f === "B" ? p[2] < q.ep + 2.6 : p[2] > -2.6; }); if (T.length < 3) return;
      var s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9; T.forEach(function (p) { s0 = Math.min(s0, p[0]); s1 = Math.max(s1, p[0]); t0 = Math.min(t0, p[1]); t1 = Math.max(t1, p[1]); });
      if (Math.min(s1, bx[1]) - Math.max(s0, bx[0]) < 8 || Math.min(t1, by[1]) - Math.max(t0, by[0]) < 8) return;
      l.push({ q: o, face: f, s0: s0, s1: s1, t0: t0, t1: t1, pts: T });
    });
    return l;
  }
  // Le sens dans lequel on regarde la pièce posée sur l'établi : le bas du meuble (ou la gauche) à gauche de la feuille, l'avant en bas.
  function repere(q) {
    function fort(v) { return Math.abs(v[2]) > 0.9 ? 2 : Math.abs(v[0]) > 0.9 ? 0 : Math.abs(v[1]) > 0.9 ? 1 : Math.abs(v[0]) > Math.abs(v[1]) ? 0 : 1; }
    var au = fort(q.u), av = fort(q.v);
    // l : l'axe de la longueur sur la feuille, p : la profondeur (l'avant en bas).
    return au === 1 ? { l: 1, p: 0, sl: q.v[av] > 0 ? 1 : -1, sp: q.u[1] > 0 ? 1 : -1, axe: av } : { l: 0, p: 1, sl: q.u[au] > 0 ? 1 : -1, sp: q.v[1] > 0 ? 1 : av === 1 ? -1 : 1, axe: au };
  }
  // Le schéma : la pièce à plat, et la place de chaque panneau qui y arrive, mesurée depuis le même bout.
  function trace(R, q, face, lot) {
    var K = repere(q), M = q.pts.map(function (p) { return [p[K.l] * K.sl, -p[K.p] * K.sp]; }), xs = M.map(function (p) { return p[0]; }), ys = M.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), L = x1 - x0, H = y1 - y0, fs = Math.max(L * 0.036, H * 0.05, 11), e = fs * 0.07, h = "";
    h += '<polygon points="' + M.map(function (p) { return r1(p[0]) + "," + r1(p[1]); }).join(" ") + '" fill="' + BOIS + '" stroke="' + ENCRE + '" stroke-width="' + r1(e * 1.4) + '"/>';
    var l = lot.map(function (a) { var s = [a[K.l ? "t0" : "s0"] * K.sl, a[K.l ? "t1" : "s1"] * K.sl].sort(function (m, n) { return m - n; }), p = [-a[K.l ? "s0" : "t0"] * K.sp, -a[K.l ? "s1" : "t1"] * K.sp].sort(function (m, n) { return m - n; }); return { q: a.q, x0: Math.max(s[0], x0), x1: Math.min(s[1], x1), y0: Math.max(p[0], y0), y1: Math.min(p[1], y1) }; }).sort(function (a, b) { return a.x0 - b.x0 || a.y0 - b.y0; });
    var rang = 0, dernier = -1e9, cotes = [];
    l.forEach(function (a) {
      var large = a.x1 - a.x0, long = large > (a.y1 - a.y0);
      h += '<rect x="' + r1(a.x0) + '" y="' + r1(a.y0) + '" width="' + r1(large) + '" height="' + r1(a.y1 - a.y0) + '" fill="' + NEUF + '" stroke="' + ENCRE + '" stroke-width="' + r1(e) + '"/>';
      var cx = long ? (a.x0 + a.x1) / 2 : a.x0 - fs * 0.85 < x0 + fs * 0.2 ? a.x1 + fs * 0.85 : a.x0 - fs * 0.85, cy = long ? a.y0 - fs * 0.85 < y0 ? a.y1 + fs * 0.9 : a.y0 - fs * 0.85 : (a.y0 + a.y1) / 2;
      if (a.q.rep) h += '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(fs * 0.66) + '" fill="' + ENCRE + '"/>' + texte(cx, cy + fs * 0.28, a.q.rep, a.q.rep.length > 1 ? fs * 0.62 : fs * 0.78, { couleur: "#fff", gras: true });
      if (!long) { var d = a.x0 - x0; if (d > 1.5 && !cotes.some(function (c) { return Math.abs(c.d - d) < 0.6; })) cotes.push({ d: d, x: a.x0 }); }
      else { var d2 = y1 - a.y1; if (d2 > 1.5) h += cote(a.x0 + fs * 1.5, y1, a.x0 + fs * 1.5, a.y1, cm(d2), fs * 0.9); }
    });
    // Les cotes partent toutes du même bout : une erreur ne s'ajoute pas d'un trait à l'autre. Sur plusieurs lignes si elles se touchent.
    var lignes = [];
    cotes.forEach(function (c) { var t = cm(c.d), larg = t.length * fs * 0.58, n = 0; while (lignes[n] != null && c.x - larg / 2 < lignes[n]) n++; lignes[n] = c.x + larg / 2 + fs * 0.35; c.n = n; c.t = t; rang = Math.max(rang, n); });
    cotes.forEach(function (c) { var y = y1 + fs * (1.5 + c.n * 1.25); h += ligne(c.x, y1, c.x, y - fs * 0.85, e, COTE) + texte(c.x, y, c.t, fs, { gras: true }); });
    h += '<circle cx="' + r1(x0) + '" cy="' + r1(y1) + '" r="' + r1(fs * 0.34) + '" fill="#E8A400"/>';
    var bas = cotes.length ? y1 + fs * (2.9 + rang * 1.25) : y1 + fs * 1.5;
    h += cote(x0, bas + fs * 0.4, x1, bas + fs * 0.4, cm(L), fs) + cote(x1 + fs * 1.1, y1, x1 + fs * 1.1, y0, cm(H), fs);
    var bout = K.axe === 2 ? "BAS" : "GAUCHE";
    h += texte(x0 - fs * 0.5, (y0 + y1) / 2, bout, fs * 0.72, { tourne: true, couleur: "#8A6A10", gras: true }) + texte((x0 + x1) / 2, y0 - fs * 0.45, "ARRIÈRE", fs * 0.72, { couleur: "#8A6A10", gras: true });
    return svg(x0 - fs * 1.6, y0 - fs * 1.5, L + fs * 3.2, bas + fs * 1.1 - y0 + fs * 1.5, h, q.nom + " " + (q.rep || "") + " : l'emplacement des autres pièces");
  }
  function nomFace(R, q, f) {
    var n = f === "A" ? [-q.w[0], -q.w[1], -q.w[2]] : q.w;
    if (Math.abs(n[2]) > 0.7) return n[2] > 0 ? "face du dessus" : "face du dessous";
    if (Math.abs(n[0]) > 0.7) return "face de " + (n[0] > 0 ? "droite" : "gauche");
    return n[1] > 0 ? "face arrière" : "face avant";
  }
  // Tous les tracés du meuble, une figure par pièce et par face ; les pièces de même lettre tracées pareil ne sont montrées qu'une fois.
  function traces(R) {
    var l = [], vus = {};
    R.pieces.forEach(function (q) {
      if (type(q) !== "panneau" || q.etape > 2 || /^(Fond|Plinthe|Renfort)/.test(q.nom)) return;
      var a = arrivees(R, q);
      ["A", "B"].forEach(function (f) {
        var lot = a.filter(function (x) { return x.face === f; }); if (!lot.length) return;
        var s = trace(R, q, f, lot), cle = (q.rep || q.nom) + nomFace(R, q, f) + s; if (vus[cle]) { vus[cle].qte++; return; }
        l.push(vus[cle] = { q: q, rep: q.rep, nom: q.nom, face: nomFace(R, q, f), svg: s, qte: 1, lettres: lot.map(function (x) { return x.q.rep; }).filter(function (x, i, t) { return x && t.indexOf(x) === i; }) });
      });
    });
    return l;
  }

  // ------------------------------------------------------------ les coupes de détail (dessinées à l'échelle, cotes en millimètres)
  function planche(x, y, l, h, c) { return '<rect x="' + x + '" y="' + y + '" width="' + l + '" height="' + h + '" fill="' + (c || BOIS) + '" stroke="' + ENCRE + '" stroke-width="1"/>'; }
  // Une petite cote en millimètres, le chiffre à côté si la place manque.
  function mm(x1, y1, x2, y2, t, dx, dy) {
    var h = ligne(x1, y1, x2, y2, 0.7, COTE), k = 1.6; [[x1, y1], [x2, y2]].forEach(function (p) { h += ligne(p[0] - k, p[1] + k, p[0] + k, p[1] - k, 1, COTE); });
    return h + texte((x1 + x2) / 2 + (dx || 0), (y1 + y2) / 2 + (dy == null ? -2.5 : dy), t, 6.4, { ancre: dx > 0 ? "start" : dx < 0 ? "end" : "middle" });
  }
  // La coupe de l'assemblage : à gauche la pièce qui reçoit (debout), à droite celle qui vient buter contre elle.
  function joint(tech, ep) {
    var e = ep || 18, X = 40, yB = 46, l = 92, H = 110, h = "", t = "";
    if (["tourillons", "lamelles", "demontable", "vis", "poches", "equerres"].indexOf(tech) < 0) return "";
    h += planche(X, 6, e, H - 12) + planche(X + e, yB, l, e, NEUF);
    var m = yB + e / 2, xj = X + e;
    if (tech === "tourillons") {
      h += '<rect x="' + (xj - 12) + '" y="' + (m - 4) + '" width="42" height="8" fill="#fff" stroke="' + COTE + '" stroke-width=".6"/><rect x="' + (xj - 11) + '" y="' + (m - 3.7) + '" width="40" height="7.4" rx="1.2" fill="#C98F4A" stroke="' + ENCRE + '" stroke-width=".8"/>';
      h += mm(xj - 12, yB - 7, xj, yB - 7, "12", -10, 2) + mm(xj, yB + e + 9, xj + 30, yB + e + 9, "30") + ligne(xj - 12, yB - 9, xj - 12, m, 0.4, COTE, "1.5 1.5") + ligne(xj + 30, m, xj + 30, yB + e + 11, 0.4, COTE, "1.5 1.5");
      t = "Coupe d'un tourillon Ø 8 × 40 mm : 12 mm dans la face, 30 mm dans le chant, au milieu de l'épaisseur. Les 2 mm en trop laissent la place à la colle.";
    } else if (tech === "vis") {
      h += '<polygon points="' + [[X, m - 4.2], [X + 4, m - 2], [xj, m - 2], [xj, m + 2], [X + 4, m + 2], [X, m + 4.2]].map(function (p) { return p.join(","); }).join(" ") + '" fill="#9DA0A6" stroke="' + ENCRE + '" stroke-width=".8"/><rect x="' + xj + '" y="' + (m - 1.5) + '" width="31" height="3" fill="#9DA0A6" stroke="' + ENCRE + '" stroke-width=".8"/>';
      h += mm(X, yB - 7, xj, yB - 7, "Ø 4,5 de part en part", 15, 2) + mm(xj, yB + e + 9, xj + 35, yB + e + 9, "avant-trou Ø 3", 22, 2) + mm(xj + l + 5, yB, xj + l + 5, m, A.fmt(e / 2), 4, 2);
      t = "Coupe d'une vis 4 × 50 mm : elle passe librement dans la première pièce, sa tête est noyée dans la fraisure, et elle mord au milieu du chant de l'autre.";
    } else if (tech === "lamelles") {
      h += '<rect x="' + (xj - 12.3) + '" y="' + (m - 2) + '" width="24.6" height="4" fill="#C98F4A" stroke="' + ENCRE + '" stroke-width=".8"/>';
      h += mm(xj - 12.3, yB - 7, xj, yB - 7, "12,3", -8, 2) + mm(xj, yB + e + 9, xj + 12.3, yB + e + 9, "12,3", 10, 2) + mm(xj + l + 5, yB, xj + l + 5, m, A.fmt(e / 2), 4, 2);
      t = "Coupe d'une lamelle n° 20 : la moitié dans la face, la moitié dans le chant, la rainure au milieu de l'épaisseur.";
    } else if (tech === "poches") {
      h += '<polygon points="' + [[xj + 46, yB + e], [xj + 36, yB + e], [xj + 12, m + 1.4], [xj + 13, m - 1.8]].map(function (p) { return p.join(","); }).join(" ") + '" fill="#fff" stroke="' + ENCRE + '" stroke-width=".8"/>' + ligne(xj + 26, m + 4.4, xj - 13, m - 5.4, 3, "#7C7F85") + ligne(xj + 26, m + 4.4, xj + 23, m + 3.6, 6, "#7C7F85");
      h += texte(xj + 40, yB + e + 12, "la poche, sur la face cachée", 6.4);
      t = "Coupe d'une vis biaise : la poche se perce avec le gabarit sur la face cachée, et la vis traverse en biais pour mordre dans la pièce voisine.";
    } else if (tech === "equerres") {
      h += '<path d="M' + xj + " " + (yB + e) + "h40v2.5h-37.5v37.5h-2.5z" + '" fill="#9DA0A6" stroke="' + ENCRE + '" stroke-width=".8"/>' + ligne(xj + 30, yB + e + 4, xj + 30, yB + e - 13, 3, "#6E7177") + ligne(xj + 4, yB + e + 30, xj - 12, yB + e + 30, 3, "#6E7177");
      t = "Coupe d'une équerre : vissée dans l'angle intérieur, avec des vis plus courtes que l'épaisseur du panneau.";
    } else {
      h += '<rect x="' + xj + '" y="' + (m - 4) + '" width="34" height="8" fill="#fff" stroke="' + COTE + '" stroke-width=".6"/><rect x="' + (xj - 11) + '" y="' + (m - 2.5) + '" width="38" height="5" fill="#9DA0A6" stroke="' + ENCRE + '" stroke-width=".8"/><rect x="' + (xj + 26.5) + '" y="' + yB + '" width="15" height="12.5" fill="#B9BCC2" stroke="' + ENCRE + '" stroke-width=".8"/>';
      h += mm(xj, yB - 7, xj + 34, yB - 7, "34", 0) + mm(xj - 11, yB + e + 9, xj, yB + e + 9, "11", -7, 2) + texte(xj + 62, yB + 9, "Ø 15", 6.4);
      t = "Coupe d'un excentrique : la tige vissée dans la face entre dans le chant, et l'excentrique Ø 15 mm la tire d'un demi-tour.";
    }
    h += mm(X, 2.5, X + e, 2.5, A.fmt(e), 13, 2);
    return '<figure class="coupe">' + svg(0, -4, 176, H + 2, h, t) + "<figcaption>" + E(t) + "</figcaption></figure>";
  }
  // La cuvette d'une charnière invisible, vue au dos de la porte, et sa coupe.
  function cuvette(ep) {
    var e = ep || 18, h = planche(14, 8, 62, 92, NEUF), t = "La cuvette Ø 35 mm au dos de la porte : son centre à 22,5 mm du bord, 13 mm de profondeur. À droite, la porte en coupe : il doit rester " + A.fmt(e - 13) + " mm de bois devant.";
    h += '<circle cx="36.5" cy="54" r="17.5" fill="#fff" stroke="' + ENCRE + '" stroke-width="1"/>' + ligne(33, 54, 40, 54, 0.8, COTE) + ligne(36.5, 50.5, 36.5, 57.5, 0.8, COTE) + mm(14, 26, 36.5, 26, "22,5") + ligne(36.5, 26, 36.5, 50, 0.4, COTE, "1.5 1.5") + texte(62, 79, "Ø 35", 6.4);
    h += planche(108, 8, e, 92, NEUF) + '<rect x="' + (108 + e - 13) + '" y="36.5" width="13" height="35" fill="#fff" stroke="' + ENCRE + '" stroke-width="1"/>' + mm(108 + e - 13, 30, 108 + e, 30, "13", 9, 2) + mm(108, 106, 108 + e, 106, A.fmt(e), 13, 2);
    return '<figure class="coupe">' + svg(6, 0, 150, 112, h, t) + "<figcaption>" + E(t) + "</figcaption></figure>";
  }
  // Une coulisse à billes, le tiroir vu de face dans sa case : 13 mm de chaque côté.
  function coulisse(ep) {
    var e = ep || 18, t = "Un tiroir vu de face dans sa case : la coulisse occupe 13 mm de chaque côté. C'est le jeu compté dans la liste des pièces.", h = planche(10, 6, e, 84) + planche(148, 6, e, 84), g = 10 + e + 13, d = 148 - 13;
    h += planche(g, 24, e, 50, NEUF) + planche(d - e, 24, e, 50, NEUF) + planche(g + e, 27, d - g - 2 * e, 44, "#F7F4EC") + planche(g, 74, d - g, 3, "#D9CBB0");
    [[10 + e, 1], [148, -1]].forEach(function (c) { var x = c[1] > 0 ? c[0] : c[0] - 13; h += '<rect x="' + (x + 0.5) + '" y="40" width="5.6" height="18" fill="#B9BCC2" stroke="' + ENCRE + '" stroke-width=".8"/><rect x="' + (x + 6.9) + '" y="40" width="5.6" height="18" fill="#9DA0A6" stroke="' + ENCRE + '" stroke-width=".8"/>'; });
    h += mm(10 + e, 17, g, 17, "13", 0) + mm(d, 17, 148, 17, "13", 0);
    return '<figure class="coupe">' + svg(4, 0, 168, 96, h, t) + "<figcaption>" + E(t) + "</figcaption></figure>";
  }
  window.SchemasMeuble = { vue: vue, cases: cases, traces: traces, arrivees: arrivees, joint: joint, cuvette: cuvette, coulisse: coulisse, boite: boite };
})();
