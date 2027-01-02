// Le film du montage d'un projet de l'atelier : quelle pièce arrive, d'où, et ce qui la tient (tourillons, vis, pointes…).
// Rien n'est inventé : l'ordre suit les étapes de la notice (R.etapes) et les fixations sont celles des perçages
// (fabrication.js, R.fixations), ou les contacts entre pièces pour les tables, bacs et abris, avec leur quincaillerie.
// Avant le montage, le film montre la préparation : le débit d'après le plan de découpe (R.plans), les chants, puis les
// perçages des plans de fabrication (q.trous) ; après, le ponçage et la finition quand la notice en parle.
// Ce fichier ne dessine rien : il rend des gestes datés, que 3d/moteur/studio3d.js pose dans la scène à l'instant demandé.
// L'image ne dépend que de l'instant : on peut donc avancer, reculer et ralentir.
"use strict";
(function () {
  function plus(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function fois(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function ps(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norme(a) { return Math.hypot(a[0], a[1], a[2]); }
  function unit(a) { var l = norme(a) || 1; return fois(a, 1 / l); }
  function droite(q) { return [q.u, q.v, q.w].every(function (v) { return v.filter(function (c) { return Math.abs(c) > 0.999; }).length === 1; }); }

  // Le contact entre deux pièces d'équerre : l'axe, le sens de i vers j, le rectangle commun ; null si elles ne se touchent pas.
  function contact(bi, bj) {
    var best = null;
    for (var a = 0; a < 3; a++) {
      var b = (a + 1) % 3, c = (a + 2) % 3;
      var lb = Math.min(bi[1][b], bj[1][b]) - Math.max(bi[0][b], bj[0][b]), lc = Math.min(bi[1][c], bj[1][c]) - Math.max(bi[0][c], bj[0][c]);
      if (lb < 8 || lc < 8) continue;
      var s = Math.abs(bi[1][a] - bj[0][a]) < 2.6 ? 1 : Math.abs(bj[1][a] - bi[0][a]) < 2.6 ? -1 : 0; if (!s) continue;
      if (best && best.aire >= lb * lc) continue;
      var p = [0, 0, 0]; p[a] = s > 0 ? bi[1][a] : bi[0][a]; p[b] = Math.max(bi[0][b], bj[0][b]) + lb / 2; p[c] = Math.max(bi[0][c], bj[0][c]) + lc / 2;
      best = { a: a, s: s, p: p, long: lb >= lc ? b : c, l: Math.max(lb, lc), court: Math.min(lb, lc), aire: lb * lc };
    }
    return best;
  }
  function axe(a, s) { var v = [0, 0, 0]; v[a] = s; return v; }
  // n points répartis sur la longueur du contact.
  function repartis(k, n) {
    var r = [], bord = Math.min(30, k.l / 4);
    for (var i = 0; i < n; i++) { var p = k.p.slice(); p[k.long] += n === 1 ? 0 : -k.l / 2 + bord + (k.l - 2 * bord) * i / (n - 1); r.push(p); }
    return r;
  }
  function nomme(R, re) { var l = (R.achats || []).filter(function (a) { return re.test(a.nom); })[0]; return l ? l.nom : ""; }

  // Les fixations d'un projet sans plan de perçage (table, bac, abri…) ou d'un tiroir, là où deux pièces se touchent.
  function deContact(R, pr, i, j, B) {
    var A = window.Atelier, qi = R.pieces[i], qj = R.pieces[j], l = [];
    if (!droite(qi) || !droite(qj)) return l;
    var mi = A.MAT[qi.mat], mj = A.MAT[qj.mat];
    if ([mi.type, mj.type].some(function (t) { return t !== "panneau" && t !== "barre"; }) || qi.mat === "beton" || qj.mat === "beton") return l;
    var k = contact(B[i], B[j]); if (!k) return l;
    function est(re) { return re.test(qi.nom) ? i : re.test(qj.nom) ? j : -1; }
    // de : la pièce traversée ; la vis part de sa face libre et entre dans l'autre.
    function vis(de, n, d, long) {
      var s = de === i ? k.s : -k.s, ep = B[de][1][k.a] - B[de][0][k.a];
      if (ep > long - 10) { equerre(de, 1); return; }
      repartis(k, n).forEach(function (p) { p[k.a] -= s * ep; l.push({ sorte: "vis", p: p, n: axe(k.a, s), d: d, long: long, a: de, b: de === i ? j : i }); });
    }
    function equerre(de, n) {   // dans l'angle, contre la face libre de la pièce qui bute
      var s = de === i ? k.s : -k.s, c = k.long === (k.a + 1) % 3 ? (k.a + 2) % 3 : (k.a + 1) % 3, milieu = (R.dims[c] || 0) / 2, cote = k.p[c] > milieu ? -1 : 1;
      repartis(k, n).forEach(function (p) { p[c] += cote * k.court / 2; l.push({ sorte: "equerre", p: p, n: axe(k.a, s), u: axe(c, cote), v: axe(k.a, -s), long: 40, a: de === i ? j : i, b: de }); });
    }
    if (pr.gen === "table") {
      var pied = est(/^Pied/), plat = est(/^Plateau/), tab = est(/^Tablette/), dbl = est(/doublure/);
      if (pied >= 0 && est(/^(Traverse|Lisse)/) >= 0 && dbl < 0) {
        var r = pied === i ? j : i, s = r === i ? k.s : -k.s;
        repartis(k, 2).forEach(function (p) { l.push({ sorte: "tourillon", p: p, n: axe(k.a, s), d: 8, long: 40, a: pied, b: r }); });
      } else if (dbl >= 0 && est(/^Traverse longue$/) >= 0) vis(dbl, Math.max(2, Math.ceil(k.l / 200)), 4, 40);
      else if (plat >= 0 && /^Plateau/.test(qi.nom) && /^Plateau/.test(qj.nom)) {
        var bas = B[i][0][2] < B[j][0][2] ? i : j;
        for (var y = -1; y <= 1; y++) repartis(k, Math.ceil(k.l / 300)).forEach(function (p) { p[1] += y * (k.court / 2 - 60); p[2] = B[bas][0][2]; l.push({ sorte: "vis", p: p, n: [0, 0, 1], d: 4, long: 30, a: bas, b: bas === i ? j : i }); });
      } else if (plat >= 0 && est(/^Traverse/) >= 0 && dbl < 0) {
        var t = plat === i ? j : i; equerre(t, /longue/.test(R.pieces[t].nom) ? (R.dims[0] > 1200 ? 4 : 3) : 1);
      } else if (tab >= 0 && est(/^Lisse/) >= 0) vis(tab === i ? j : i, 4, 4, 60);
      return l;
    }
    if (pr.gen === "bac") { var pl = est(/^Planche/); if (pl >= 0 && est(/^Pied/) >= 0) vis(pl, k.court > 60 || k.l > 100 ? 2 : 1, 5, 50); return l; }
    var fac = est(/^Façade de tiroir/), fd = est(/^Fond de tiroir/);
    if (fd >= 0) { if (k.a === 2) repartis(k, Math.max(2, Math.ceil(k.l / 120))).forEach(function (p) { p[2] = B[fd][0][2]; l.push({ sorte: "pointe", p: p, n: [0, 0, 1], d: 2, long: 20, a: fd, b: fd === i ? j : i }); }); return l; }
    if (fac >= 0) { if (est(/^Avant de tiroir/) >= 0) vis(fac === i ? j : i, 2, 4, 30); return l; }
    if (/tiroir/.test(qi.nom) || /tiroir/.test(qj.nom)) { var c2 = est(/^Côté de tiroir/); if (c2 >= 0 && /tiroir/.test(qi.nom) && /tiroir/.test(qj.nom)) vis(c2, 2, 4, 40); return l; }
    // Dehors : la pièce la moins épaisse est traversée, deux vis par appui.
    var ei = B[i][1][k.a] - B[i][0][k.a], ej = B[j][1][k.a] - B[j][0][k.a], de = ei <= ej ? i : j, e = Math.min(ei, ej);
    if (e > 60 || k.l > 700 && k.court < 30) { if (e > 60) equerre(de, 1); return l; }
    vis(de, k.l < 40 ? 1 : k.l > 600 ? Math.min(6, Math.ceil(k.l / 300)) : 2, e < 20 ? 4 : 5, e < 20 ? 30 : e > 24 ? 70 : 50);
    return l;
  }

  // ------------------------------------------------------------ avant le montage : ce qu'il y a à couper et à percer
  // Les panneaux et les barres du plan de découpe, avec leurs traits de scie. Cotes en millimètres, origine au coin du bois.
  // Les bandes d'abord, de bout en bout, puis chaque pièce dans sa bande : l'ordre d'une vraie découpe.
  var TRAIT = 4;
  function debits(R) {
    var l = [];
    (R.plans || []).forEach(function (pl) {
      var M = pl.M;
      if (pl.feuilles) {
        var vues = {};
        pl.feuilles.forEach(function (F) {
          var cle = JSON.stringify([F.L, F.l].concat(F.pieces.map(function (p) { return [p.x, p.y, p.w, p.h, p.rep]; })));
          if (vues[cle]) { vues[cle].fois++; return; }
          var mx = F.mx, my = F.my, SL = F.L - 2 * mx, Sl = F.l - 2 * my, coupes = [];
          (F.bandes || []).forEach(function (B) { var y = B.y + B.h + TRAIT / 2; if (y < Sl - 1) coupes.push({ a: [0, y + my], b: [F.L, y + my] }); });
          (F.bandes || []).forEach(function (B) {
            F.pieces.filter(function (p) { return p.y === B.y; }).forEach(function (p) {
              var x = p.x + p.w + TRAIT / 2; if (x < SL - 1) coupes.push({ a: [x + mx, B.y + my], b: [x + mx, B.y + B.h + my] });
              if (p.h < B.h - 1) coupes.push({ a: [p.x + mx, p.y + p.h + TRAIT / 2 + my], b: [p.x + p.w + mx, p.y + p.h + TRAIT / 2 + my] });
            });
          });
          l.push(vues[cle] = { mat: pl.mat, nom: M.court, achat: M.nom, panneau: true, ep: M.ep, large: F.L, haut: F.l, fois: 1, stock: [{ x: 0, y: 0, w: F.L, h: F.l }],
            pieces: F.pieces.map(function (p) { return { x: p.x + mx, y: p.y + my, w: p.w, h: p.h, rep: p.rep }; }), coupes: coupes });
        });
      } else if (pl.barres) {
        var w = Math.max(M.sec[0], M.sec[1]), e = Math.min(M.sec[0], M.sec[1]), ecart = 45, sortes = [], par = {};
        pl.barres.forEach(function (b) {   // les barres coupées pareil : une seule à l'image
          var cle = b.L + ":" + b.coupes.map(function (c) { return c.l + c.rep; }).join(",");
          if (par[cle]) par[cle].fois++; else sortes.push(par[cle] = { b: b, fois: 1 });
        });
        for (var k = 0; k < sortes.length; k += 3) {   // trois barres côte à côte au plus
          var lot = sortes.slice(k, k + 3), d = { mat: pl.mat, nom: M.court, achat: M.nom, sec: M.sec, ep: e, large: 0, haut: lot.length * (w + ecart) - ecart, stock: [], pieces: [], coupes: [], barres: lot.length, fois: 1 };
          lot.forEach(function (o, r) {
            var b = o.b, y = r * (w + ecart), x = 0; d.stock.push({ x: 0, y: y, w: b.L, h: w, fois: o.fois }); d.large = Math.max(d.large, b.L);
            b.coupes.forEach(function (c) { d.pieces.push({ x: x, y: y, w: c.l, h: w, rep: c.rep, fois: o.fois }); x += c.l; if (x < b.L - 1) d.coupes.push({ a: [x + 2, y], b: [x + 2, y + w] }); x += 4; });   // 4 mm : le trait de scie (A.TRAIT_SCIE)
          });
          l.push(d);
        }
      }
    });
    return l;
  }
  // Les perçages d'une pièce, là où ils sont dans le meuble monté : le point d'entrée, le sens du foret, le diamètre, la profondeur.
  function percages(q) {
    var pl = q.plaque; if (!pl || !q.trous) return [];
    function M(s, t, r) { return plus(pl.o, plus(fois(pl.u, s), plus(fois(pl.v, t), fois(pl.w, r)))); }
    var cx = 0, cy = 0; pl.pts.forEach(function (z) { cx += z[0] / pl.pts.length; cy += z[1] / pl.pts.length; });
    return q.trous.map(function (t) {
      var o = { d: t.d, prof: typeof t.prof === "number" ? t.prof : t.prof === "trav" ? pl.ep : 12, nom: t.nom, face: t.face, long: t.long || 0 };
      if (t.face === "A") { o.p = M(t.s, t.t, 0); o.n = pl.w.slice(); }
      else if (t.face === "B") { o.p = M(t.s, t.t, pl.ep); o.n = fois(pl.w, -1); }
      else {
        var a = pl.pts[t.arete], b = pl.pts[(t.arete + 1) % pl.pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
        var x = a[0] + ux * t.s, y = a[1] + uy * t.s, nx = -uy, ny = ux;
        if ((cx - x) * nx + (cy - y) * ny < 0) { nx = -nx; ny = -ny; }   // le foret entre vers le cœur de la pièce
        o.p = M(x, y, t.t); o.n = plus(fois(pl.u, nx), fois(pl.v, ny));
      }
      return o;
    });
  }
  // La pièce posée à plat sur l'établi : la face la plus percée dessus, la longueur dans le sens de l'établi.
  function aPlat(q, trous) {
    var pl = q.plaque, nA = trous.filter(function (t) { return t.face === "A"; }).length, nB = trous.filter(function (t) { return t.face === "B"; }).length;
    var xs = pl.pts.map(function (z) { return z[0]; }), ys = pl.pts.map(function (z) { return z[1]; });
    var du = Math.max.apply(null, xs) - Math.min.apply(null, xs), dv = Math.max.apply(null, ys) - Math.min.apply(null, ys);
    var haut = nA >= nB ? fois(pl.w, -1) : pl.w.slice(), ax = du >= dv ? pl.u.slice() : pl.v.slice();
    var ay = [haut[1] * ax[2] - haut[2] * ax[1], haut[2] * ax[0] - haut[0] * ax[2], haut[0] * ax[1] - haut[1] * ax[0]];
    return { axes: [ax, ay, haut], dim: [Math.max(du, dv), Math.min(du, dv)], ep: pl.ep };
  }

  // À quelle profondeur un point (mm) est dans une pièce (0 : dehors). d : décalage de la pièce ; b : sa boîte, si on l'a.
  function dedans(q, P, d, b) {
    var x = P[0] - d[0], y = P[1] - d[1], z = P[2] - d[2];
    if (b && (x < b[0][0] || x > b[1][0] || y < b[0][1] || y > b[1][1] || z < b[0][2] || z > b[1][2])) return 0;
    x -= q.o[0]; y -= q.o[1]; z -= q.o[2]; var w = x * q.w[0] + y * q.w[1] + z * q.w[2]; if (w <= 0 || w >= q.ep) return 0;
    var u = x * q.u[0] + y * q.u[1] + z * q.u[2], v = x * q.v[0] + y * q.v[1] + z * q.v[2], m = Math.min(w, q.ep - w), la = false, l = q.pts;
    if (l.length === 4 && (l[0][1] === l[1][1] && l[1][0] === l[2][0] && l[2][1] === l[3][1] && l[3][0] === l[0][0])) return Math.max(0, Math.min(m, Math.abs(l[2][0] - l[0][0]) / 2 - Math.abs(u - (l[0][0] + l[2][0]) / 2), Math.abs(l[2][1] - l[0][1]) / 2 - Math.abs(v - (l[0][1] + l[2][1]) / 2)));   // un rectangle : le cas courant
    for (var i = 0, j = l.length - 1; i < l.length; j = i++) {
      var a = l[i], c = l[j], ex = c[0] - a[0], ey = c[1] - a[1], k = Math.max(0, Math.min(1, ((u - a[0]) * ex + (v - a[1]) * ey) / (ex * ex + ey * ey || 1)));
      if ((a[1] > v) !== (c[1] > v) && u < (c[0] - a[0]) * (v - a[1]) / (c[1] - a[1]) + a[0]) la = !la;
      var du = u - a[0] - ex * k, dv = v - a[1] - ey * k; m = Math.min(m, Math.sqrt(du * du + dv * dv));
    }
    return la ? m : 0;
  }

  // ---- Un outil ne traverse ni le sol ni le meuble (demande de Nico du 02/01/2027) : son manche se tourne du côté libre.
  // PLACE : des points de la surface de chaque outil (mm), dans le repère où studio3d.js le tient, relevés par outils/films/atelier.mjs.
  // La perceuse : x vers l'arrière, z vers son dessus (la mèche n'y est pas : elle entre dans le bois). Le marteau et le maillet :
  // x à l'opposé du bois, y le long du manche.
  var OUTILS = { vis: "perceuse_visseuse", equerre: "perceuse_visseuse", tige: "perceuse_visseuse", pointe: "marteau", tourillon: "maillet", lamelle: "maillet" };
  var RECUL = 75, CALE = 45, TOLERE = 3, GLISSE = { marteau: 13, maillet: 38 };   // GLISSE : de combien la tête peut frapper hors de son milieu
  var PLACE = {
    perceuse_visseuse: [79,-21,-172,20,-11,2,29,-13,14,82,16,-177,19,1,9,20,0,13,90,33,-172,20,11,2,29,13,14,98,-30,-178,143,-37,-154,163,-19,36,180,-8,-182,144,-9,41,176,30,-178,143,37,-148,163,19,36,182,-33,-173,234,-23,0,234,-17,21,192,15,-178,242,1,12,234,2,28,182,33,-173,234,23,5,234,17,21,108,-8,-58,190,-3,-86,98,30,2,161,22,-31,85,-29,-5,108,-4,-119,143,-27,-13,143,17,-85,191,-18,-27,166,-2,-128,71,0,29,156,-19,-58,62,9,-18,126,8,-182,192,14,3,195,-29,11,124,8,-24,108,-19,27,222,5,-28,135,29,11,154,-19,-96,83,18,-138,181,31,-136,95,-33,-139,195,-20,-141,134,-2,-146,115,31,-126,110,17,33,200,-3,36,183,6,-53,111,-26,-28,102,-2,-157,175,19,-104,137,16,-53,52,-20,-8,139,-30,-123,135,-3,11,144,22,-118,149,-24,-182,165,-2,-11,68,24,10,163,13,-155,92,3,-24,179,-26,-116,194,16,-27,195,5,-125,133,-9,-74,122,35,-171,119,-30,3,172,19,-76,170,30,-4,170,-30,-4,133,-1,-104,132,-14,-44,149,24,-182,205,24,25,164,-22,-31,108,2,10,211,28,-11,145,-28,14,161,-13,-157,37,0,-20,123,-20,-182,85,-9,-135,68,-22,15,100,36,-147,216,-21,-20,213,0,11,172,-19,-78,180,29,20,122,29,-10,170,-2,18,43,21,-5,156,0,-41,196,20,-154,114,-30,-124,47,1,24,183,-2,-153,145,21,-10,146,2,-170,241,-1,-11,73,-12,-24,158,0,-72,175,-6,-104,81,23,-15,161,19,-55,108,-11,-10,205,0,-13,108,8,-42,159,-31,-138,210,-21,28,85,18,25,136,11,33,92,-4,-182,186,-11,-6,181,-36,-151,177,-15,-48,122,-35,-146,105,20,-22,143,-8,-24,158,28,14,104,-24,-158,77,8,-157,90,-25,18,163,36,-155,77,-24,-151,159,31,-132,185,-18,31,104,10,-139,153,7,-103,131,-18,28,94,-1,32,126,-36,-168,171,-27,17,129,-11,-8,213,-30,0,122,35,-147,185,12,34,122,16,-113,196,-20,-162,120,-3,36,139,20,-33,231,20,-16,48,-20,13],
    maillet: [5,-29,-32,2,-38,-4,5,-29,26,4,-1,-43,-2,27,-4,4,0,36,50,269,6,46,270,22,48,266,38,41,-33,-32,15,-44,-4,22,-32,26,71,1,-46,59,260,45,63,270,2,62,274,16,62,269,41,137,-27,-30,137,-37,-4,137,-26,24,136,1,-43,142,-27,-2,136,1,36,72,270,6,76,271,22,74,267,38,83,133,1,74,54,19,45,196,10,72,-2,40,128,44,-4,82,-42,3,56,91,-10,43,38,-23,71,165,35,80,222,27,35,32,24,87,38,-25,58,112,27,48,156,0,103,27,31,97,-29,-34,79,180,0,57,231,-2,67,19,10,104,-17,36,46,229,32,81,87,15,103,13,-44,36,10,-44,140,15,6,36,-3,40,78,67,-11,52,124,-6,61,-30,28,129,31,-33,64,196,38,13,29,-32,45,-43,5,51,141,26,70,-38,-24,0,-2,-3,6,27,25,113,-38,13,77,209,1,52,65,4,130,31,27,102,43,6,65,22,-18,79,106,-7,27,41,0,47,173,24,79,244,8,113,-40,-14,141,-4,-17,79,140,27,67,43,-4,59,21,34,55,86,18,75,156,-8],
    marteau: [-8,-15,-8,-8,-15,13,-8,-13,-10,-8,-13,15,41,272,-9,37,272,0,41,272,9,70,-35,-11,69,-39,-7,70,-35,16,57,253,-16,57,253,16,56,273,-15,71,275,0,56,273,15,138,-17,-5,137,-18,-4,138,-17,1,138,-16,-5,138,-15,0,138,-16,1,71,274,-9,75,274,0,71,274,9,67,109,9,39,178,-3,48,37,-8,78,209,2,36,-2,14,73,151,-3,44,75,8,36,221,0,72,5,0,42,135,3,103,-16,10,36,-28,-10,66,179,13,69,58,2,79,239,0,55,203,-15,19,2,-9,52,203,15,55,23,14,64,87,-6,43,102,0,63,175,-13,21,-23,13,48,11,-8,35,246,2,52,156,13,62,228,-16,62,228,15,63,127,-8,10,6,14,95,-28,-10,55,-15,16,48,155,-10,46,52,10,79,-10,15,70,35,0,58,-10,-9,63,135,12,77,188,-3,-5,8,-1,114,-18,-8,17,-20,-10,51,61,-8,38,200,-2,50,-36,12,55,92,13,89,-29,15,83,-13,-11,45,237,-13,40,24,3,51,118,12,62,75,11,48,185,13,59,3,14,44,233,12,60,109,-8]
  };
  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function droit(v, n) { return unit(plus(v, fois(n, -ps(v, n)))); }   // v ramené d'équerre à n
  // Le dessus naturel d'un outil qui travaille dans le sens n ; rep : ce qui est « derrière » et « en haut » quand l'ouvrage est couché ou retourné.
  function dessus(n, rep) { var y = rep ? rep[0] : [0, 1, 0], z = rep ? rep[1] : [0, 0, 1]; return droit(Math.abs(ps(n, z)) > 0.8 ? y : z, n); }
  // Dans un angle serré, la perceuse recule derrière un embout long (RALLONGE, mm), que studio3d.js dessine.
  var RALLONGE = 90;
  // Les façons de tenir l'outil, de la plus naturelle à la moins : tourné autour du clou, puis penché (perceuse) ou décalé (marteau).
  var FACONS = (function () {
    var r = { roule: [], penche: [], glisse: [] };
    for (var k = 0; k < 12; k++) { var a = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 30; r.roule.push([a, 0, 0]); }
    [1, 2, 3].forEach(function (i) { for (var c = 0; c < 4; c++) r.roule.forEach(function (x) { r.penche.push([x[0], i * 10, c * 90]); r.glisse.push([x[0], i / 3, c * 90]); }); });
    function prix(x, k) { return Math.abs(x[0]) / 30 + x[1] * k; }
    r.long = [0, 6, 12, 18, 24, 30].reduce(function (l, p) { for (var c = 0; c < (p ? 4 : 1); c++) r.roule.forEach(function (x) { l.push([x[0], p, c * 90, RALLONGE]); }); return l; }, []);
    r.penche = r.roule.concat(r.penche).sort(function (a, b) { return prix(a, 0.15) - prix(b, 0.15); }).concat(r.long); r.glisse = r.roule.concat(r.glisse).sort(function (a, b) { return prix(a, 1.5) - prix(b, 1.5); });
    return r;
  })();
  function tourne(v, n, deg) { var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return plus(fois(v, c), fois(croix(n, v), s)); }   // v d'équerre à n
  // La tenue d'une façon : { haut : le dessus de l'outil, n : son axe, d : son décalage en mm }.
  function tenueDe(id, n, x, rep) {
    var h0 = dessus(n, rep), h = tourne(h0, n, x[0]), dir = tourne(h0, n, x[2]);
    if (id !== "perceuse_visseuse") return { haut: h, n: n, d: fois(dir, x[1] * GLISSE[id]) };
    if (!x[1]) return { haut: h, n: n, d: [0, 0, 0], long: x[3] || 0 };
    var a = x[1] * Math.PI / 180, m = unit(plus(fois(n, Math.cos(a)), fois(dir, -Math.sin(a)))); return { haut: droit(h, m), n: m, d: [0, 0, 0], long: x[3] || 0 };   // penchée : l'arrière de la perceuse part vers « dir »
  }
  // Le pire enfoncement de l'outil, la pointe en p (k : le bras levé, de 0 à 1).
  function enfonce(id, p, te, k, trop, creux) {
    var l = PLACE[id], pire = 0, F = fois(te.n, -1), M, L, o = plus(p, te.d);
    if (id === "perceuse_visseuse") { L = te.haut; M = croix(L, F); o = plus(o, fois(F, te.long || 0)); }
    else {
      M = fois(te.haut, -1); L = croix(F, M); var a = 0.55 * k, c = Math.cos(a), s = Math.sin(a), f2 = plus(fois(F, c), fois(M, s)), m2 = plus(fois(M, c), fois(F, -s));
      o = plus(o, plus(fois(M, 260 * (1 - c)), fois(F, 260 * s + 0.5))); F = f2; M = m2;
    }
    for (var i = 0; i < l.length; i += 3) {
      var x = l[i], y = l[i + 1], z = l[i + 2], m = creux([o[0] + F[0] * x + M[0] * y + L[0] * z, o[1] + F[1] * x + M[1] * y + L[1] * z, o[2] + F[2] * x + M[2] * y + L[2] * z]); if (m > pire) { pire = m; if (pire > trop) return pire; }
    }
    return pire;
  }
  function tenue(id, n, points, creux, avant, aplomb, rep) {
    var perce = id === "perceuse_visseuse", l = (aplomb ? FACONS.roule : perce ? FACONS.penche : FACONS.glisse).slice(), best = null; if (avant) l.unshift(avant);
    for (var i = 0; i < l.length; i++) {
      var te = tenueDe(id, n, l[i], rep), pire = 0, trop = best ? best.mm : 1e9; te.facon = l[i].slice();
      for (var j = 0; j < points.length && pire < trop; j++) pire = Math.max(pire, enfonce(id, points[j], te, perce ? 0 : 1, trop, creux));
      if (!perce && pire < trop) pire = Math.max(pire, enfonce(id, points[0], te, 0, trop, creux));
      if (pire < trop) { best = te; te.mm = pire; if (pire <= TOLERE || !i && avant && pire <= (avant.mm || 0) + 0.5) break; }
    }
    return best;
  }
  // Où en est chaque pièce à l'instant t : là ou pas, et son décalage en mm (le même calcul que filmA dans studio3d.js).
  function etatA(f, t, n) {
    var vu = [], dec = []; for (var i = 0; i < n; i++) dec.push([0, 0, 0]);
    f.gestes.forEach(function (g) {
      if (g.sorte === "piece" && t >= g.t0) { vu[g.i] = true; dec[g.i] = plus(dec[g.i], fois(g.de, 1 - doux((t - g.t0) / (g.t1 - g.t0)))); }
      else if (g.sorte === "bloc" && t < g.t1) { var k = 1 - doux((t - g.t0) / (g.t1 - g.t0)); g.pieces.forEach(function (i) { dec[i] = plus(dec[i], fois(g.de, k)); }); }
    });
    return { vu: vu, dec: dec };
  }
  // Un ouvrage se retourne pour visser par-dessous (le geste « retourner ») : sa pose à l'instant t, ou null. Il pivote autour de
  // l'axe x passant par c = [y, z], sans entrer dans le sol : angle, et la hauteur de son milieu.
  function retourne(f, t) {
    var g = null; f.gestes.forEach(function (x) { if (x.sorte === "retourner" && t >= x.t0) g = x; }); if (!g || g.vers < 0 && t >= g.t1) return null;
    var k = doux((t - g.t0) / (g.t1 - g.t0)), a = Math.PI * (g.vers > 0 ? k : 1 - k); return { angle: a, c: g.c, z: g.bas + g.demi[0] * Math.abs(Math.sin(a)) + g.demi[1] * Math.abs(Math.cos(a)), haut: g.haut };
  }
  function doux(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function tenir(f, R, B) {
    var bas = Math.min.apply(null, B.map(function (b) { return b[0][2]; })), avant = {}, der = null, etablis = f.gestes.filter(function (x) { return x.sorte === "etabli"; });
    var court = { gestes: f.gestes.filter(function (x) { return /^(piece|bloc|retourner)$/.test(x.sorte); }) };   // ce qui fait bouger les pièces
    // Quand le geste défile, l'outil glisse du clou précédent à celui-ci (g.vient), s'il est proche et si rien n'est sur le chemin.
    function suit(g, id, p, n, h, creux, cle) {
      var d = der, l = d && norme(plus(d.p, fois(g.p, -1))); der = { p: g.p, cle: cle, facon: String(g.tenue.facon) };
      if (!g.vite || !d || d.cle !== cle || d.facon !== der.facon || l > 420) return;
      for (var k = 0.25; k < 1; k += 0.25) if (enfonce(id, plus(plus(p, fois(plus(d.p, fois(g.p, -1)), k)), fois(n, -h)), g.tenue, 0.5, 1e9, creux) > TOLERE) return;
      g.vient = d.p;
    }
    function pres(p, e, t) {   // ce qui est à portée de l'outil : le sol et les pièces déjà là
      var l = []; R.pieces.forEach(function (q, i) { if (e.vu[i] && [0, 1, 2].every(function (a) { return B[i][0][a] + e.dec[i][a] < p[a] + 480 && B[i][1][a] + e.dec[i][a] > p[a] - 480; })) l.push(i); });
      var tour = retourne(court, t), N = l.length, b = new Float64Array(N * 6);
      l.forEach(function (i, k) { for (var a = 0; a < 3; a++) { b[k * 6 + a] = B[i][0][a] + e.dec[i][a]; b[k * 6 + 3 + a] = B[i][1][a] + e.dec[i][a]; } });
      return function (P) {
        var x = P[0], y = P[1], z = P[2], m = tour ? z - tour.haut : bas - z;
        for (var k = 0, o = 0; k < N; k++, o += 6) { if (x < b[o] || x > b[o + 3] || y < b[o + 1] || y > b[o + 4] || z < b[o + 2] || z > b[o + 5]) continue; var d = dedans(R.pieces[l[k]], P, e.dec[l[k]]); if (d > m) m = d; }
        return m;
      };
    }
    f.gestes.forEach(function (g) {
      if (g.sorte === "fix" && g.outil && OUTILS[g.type]) {
        var id = OUTILS[g.type], e = etatA(court, g.t0, R.pieces.length), s = g.hote === g.a || g.hote < 0 ? 1 : -1, d = g.hote >= 0 ? e.dec[g.hote] : [0, 0, 0], p = plus(g.p, d);
        if (g.type === "equerre") {
          g.tenues = [[g.u, g.v], [g.v, g.u]].map(function (x, k) { var q = plus(p, plus(fois(x[0], g.long * 0.62), fois(x[1], 4))), n = fois(x[1], -1), te = tenue(id, n, [q, plus(q, fois(n, -RECUL * 0.4))], pres(q, e, g.t0), avant["e" + k]); avant["e" + k] = te.facon; return te; });
          return;
        }
        var n = fois(g.n, s), h = (g.long || 20) * (g.type === "tourillon" || g.type === "lamelle" ? 0.55 : 0.9), q = g.type === "tourillon" || g.type === "lamelle" || g.type === "tige" ? plus(p, fois(n, -g.long / 2)) : p, cle = g.type + n.map(function (v) { return Math.round(v); });
        var ici = pres(q, e, g.t0), rep = retourne(court, g.t0) ? [[0, -1, 0], [0, 0, -1]] : null; g.recul = g.vite ? 12 : RECUL; g.tenue = tenue(id, n, [q, plus(q, fois(n, -h)), plus(q, fois(n, -h - g.recul))], ici, avant[cle], false, rep);
        g.tenue.facon.mm = g.tenue.mm; if (g.tenue.mm > TOLERE && !g.vite) { var serre = tenue(id, n, [q, plus(q, fois(n, -h)), plus(q, fois(n, -h - 12))], ici, avant[cle], false, rep); if (serre.mm < g.tenue.mm) { g.tenue = serre; g.recul = 12; } }   // peu de place : un geste court avant[cle] = g.tenue.facon;
        // Pas la place d'un maillet : la cheville s'enfonce à la main. Une pointe coincée dans un angle, au milieu d'une suite qui défile, se plante sans montrer le marteau.
        if (/^(tourillon|lamelle)$/.test(g.type) && g.tenue.mm > 1.5 || g.type === "pointe" && g.vite && g.tenue.mm > TOLERE + 1) g.alamain = true;
        suit(g, id, q, n, h, ici, cle + g.hote);
      } else if (g.sorte === "trou") {
        var po = etablis.filter(function (x) { return x.i === g.i && g.t0 >= x.t0 - 1e-6 && g.t1 <= x.t1 + 1e-6; })[0], b = B[g.i], c = [0, 1, 2].map(function (a) { return (b[0][a] + b[1][a]) / 2; }); if (!po) return;
        var creux = function (P) {   // la pièce couchée, sur le plateau des tréteaux (et ses cales)
          var r = plus(P, fois(c, -1)), x = ps(r, po.axes[0]), y = ps(r, po.axes[1]), z = ps(r, po.axes[2]) + po.ep / 2 + (po.cale || 0), m = z < 0 && z > -18 && Math.abs(x) < 850 && Math.abs(y) < 410 ? Math.min(-z, 850 - Math.abs(x), 410 - Math.abs(y)) : 0;
          return Math.max(m, dedans(R.pieces[g.i], P, [0, 0, 0], b));
        };
        var ct = "trou" + g.i + g.n.map(function (v) { return Math.round(v); }); g.tenue = tenue("perceuse_visseuse", g.n, [g.p, plus(g.p, fois(g.n, Math.min(g.prof, 22))), plus(g.p, fois(g.n, -RECUL))], creux, avant[ct], true, [po.axes[1], po.axes[2]]); avant[ct] = g.tenue.facon; suit(g, "perceuse_visseuse", g.p, g.n, 12, creux, ct);
      }
    });
    return f;
  }

  // RALENTI : un geste technique (tracer, scier, percer, visser, cheviller, plaquer un chant, poser une coulisse) se
  // voit deux fois plus lentement que le reste du film. Poncer, passer la finition, amener une pièce gardent l'allure
  // du film. LIRE : signes lus par seconde, une phrase étire son moment s'il le faut.
  // ACCEL : un geste qui se répète (les pointes du fond, les vis, les perçages, les traits de scie) se voit VUS fois à l'allure
  // normale, puis défile ACCEL fois plus vite (demande de Nico du 02/01/2027) ; le premier de chaque pièce se voit toujours.
  var ARRIVE = 1.1, VITE = 0.6, RALENTI = 2, LIRE = 16, ACCEL = 5, VUS = 3;
  // Le film entier : { duree, scenes: [{ n, titre, texte, astuce, t0, t1, pieces, fixes, outils }], gestes, cadres, textes }.
  function film(R, pr) {
    var A = window.Atelier, B = R.pieces.map(function (q) { return A.boiteEnglobante([q]); }), T = 0;
    var gestes = [], cadres = [], textes = [], scenes = [], pose = {}, vuNom = {}, vuFix = {};
    var meuble = R.gen === "meuble" || R.gen === "dessin", X = Math.max(R.dims[0], R.dims[1] || 0, R.dims[2]), recul = Math.max(180, Math.min(520, X * 0.3));
    var parPiece = {}, deja = {};
    var rang = function (q) { var i = q ? R.pieces.indexOf(q) : -1; return i < 0 ? null : i; };
    (R.fixations || []).map(function (f) { return Object.assign({}, f, { a: rang(f.a), b: rang(f.b) }); }).forEach(function (f, k) { f.k = k; [f.a, f.b].forEach(function (i) { if (i != null) (parPiece[i] = parPiece[i] || []).push(f); }); });
    var ralentis = [], rapides = [];
    function rapide(a, b) { var d = rapides[rapides.length - 1]; if (d && a - d[1] < 0.3) d[1] = b; else rapides.push([a, b]); }
    function ralenti(a, b) { ralentis.push([a, b, RALENTI]); }
    // Ce qui défile va de proche en proche : la main n'a pas à sauter d'un bout à l'autre du meuble.
    function proche(l) {
      if (l.length <= VUS) return l; var r = [l[0]], reste = l.slice(1);
      while (reste.length) { var d = r[r.length - 1], k = 0, m = 1e9; reste.forEach(function (f, i) { var v = f.sorte === d.sorte ? 0 : 1e6; v += norme(plus(f.p, fois(d.p, -1))) + (ps(f.n || [0, 0, 0], d.n || [0, 0, 0]) < 0.9 ? 900 : 0); if (v < m) { m = v; k = i; } }); r.push(reste.splice(k, 1)[0]); }
      return r;
    }
    function dire(t0, t1, texte) { textes.push({ t0: t0, t1: t1, texte: texte }); }
    function cadre(t, is, o) { cadres.push(Object.assign({ t: t, pieces: is.slice() }, tourne ? { tourne: true } : {}, o || {})); }
    // Visser ou cheviller par-dessous, trop près du sol pour la main et l'outil : l'ouvrage se retourne, puis revient.
    var tourne = false, hausse = 0, solBas = Math.min.apply(null, B.map(function (b) { return b[0][2]; }));
    function parDessous(l, i) { return l.some(function (f) { var hote = AVANT[f.sorte] ? (f.a === i ? f.b : f.a) : f.a; return OUTIL[f.sorte] && f.sorte !== "equerre" && f.sorte !== "excentrique" && f.n[2] * (hote == null || hote === f.a ? 1 : -1) > 0.8 && f.p[2] + hausse - solBas < 340; }); }
    function retourner(oui) {
      if (oui === tourne) return; var la = presents(), m = function (a, k, h) { return Math[h ? "max" : "min"].apply(null, la.map(function (i) { return B[i][h][k]; })); };
      if (oui) { cadre(T, la); T += 0.3; }
      var y0 = m(0, 1, 0), y1 = m(0, 1, 1), z1 = m(0, 2, 1); tourne = oui; cadre(T, la, { dure: 1.2 });
      gestes.push({ sorte: "retourner", vers: oui ? 1 : -1, t0: T, t1: T + 1.2, bas: solBas, haut: z1, c: [(y0 + y1) / 2, (solBas + z1) / 2], demi: [(y1 - y0) / 2, (z1 - solBas) / 2] });
      dire(T, T + 1.2, oui ? "Retourne l'ensemble" : "Remets l'ensemble à l'endroit"); T += 1.4;
    }
    function nomDe(i) { var q = R.pieces[i]; return q.nom + (q.rep ? " (" + q.rep + ")" : ""); }
    function minus(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
    function presents() { return Object.keys(pose).map(Number); }
    // Les fixations entre la pièce i et celles déjà en place.
    function liens(i) {
      var l;
      if (parPiece[i] && meuble && !/tiroir/i.test(R.pieces[i].nom)) l = parPiece[i].filter(function (f) { return !deja[f.k] && (f.sorte === "taquet" || (f.a === i ? pose[f.b] : pose[f.a])); });
      else if (meuble && !/tiroir/i.test(R.pieces[i].nom)) l = [];
      else { l = []; presents().forEach(function (j) { if (j !== i) l = l.concat(deContact(R, pr, i, j, B)); }); }
      l.forEach(function (f) { if (f.k != null) deja[f.k] = true; });
      return l;
    }
    // D'où vient la pièce : dans l'axe de ses tourillons s'ils sont tous du même côté, sinon le sens du démontage.
    function sens(i, l) {
      var q = R.pieces[i], d = null, bon = true;
      l.forEach(function (f) {
        if (f.sorte !== "tourillon" && f.sorte !== "lamelle" && f.sorte !== "tige") return;
        var v = f.a === i ? f.n : fois(f.n, -1); if (d && ps(d, v) < 0.9) bon = false; d = d || v;
      });
      if (d && bon) return d;
      if (d) return [0, -1, 0];
      if (q.entre) return q.entre;
      var ex = q.ex || [0, 0, 1]; return norme(ex) > 1 ? unit(ex) : [0, 0, 1];
    }
    var OUTIL = { vis: "Perceuse-visseuse", equerre: "Perceuse-visseuse", pointe: "Marteau", tourillon: "Maillet", lamelle: "Maillet", tige: "Perceuse-visseuse", excentrique: "Tournevis", taquet: "" };
    var MOTS = { vis: ["vis", "vis"], equerre: ["équerre", "équerres"], pointe: ["pointe", "pointes"], tourillon: ["tourillon collé", "tourillons collés"], lamelle: ["lamelle collée", "lamelles collées"], tige: ["tige", "tiges"], excentrique: ["excentrique", "excentriques"], taquet: ["taquet", "taquets"] };
    function compte(l) {
      var c = {}; l.forEach(function (f) { c[f.sorte] = (c[f.sorte] || 0) + 1; });
      return Object.keys(c).map(function (s) { return c[s] + " " + MOTS[s][c[s] > 1 ? 1 : 0]; }).join(", ");
    }
    var AVANT = { tourillon: 1, lamelle: 1, tige: 1, taquet: 1 };   // posés avant que la pièce arrive
    // Pose une série de fixations ; la première de sa sorte se voit de près, outil en main, les autres vont vite.
    function fixer(l, i, sc, dec) {   // dec : la pièce est encore à l'écart (un tiroir monté hors du meuble), le gros plan la suit
      if (!l.length) return; l = proche(l);
      l.forEach(function (f) {
        var cle = f.sorte + f.d + (f.sorte === "vis" ? "x" + f.long : ""); sc.fixes[cle] = sc.fixes[cle] || { sorte: f.sorte, d: f.d, long: f.long, n: 0 }; sc.fixes[cle].n++;
        if (OUTIL[f.sorte]) sc.outils[OUTIL[f.sorte]] = true;
      });
      var nouveau = !vuFix[l[0].sorte], t0 = T, pas = 0.42, recule = false; vuFix[l[0].sorte] = true;
      var f0 = l[0], h0 = AVANT[f0.sorte] ? (f0.a === i ? f0.b : f0.a) : f0.a;
      if (nouveau) cadre(T, [i], { pres: dec ? [f0.p[0] + dec[0], f0.p[1] + dec[1], f0.p[2] + dec[2]] : f0.p, coin: f0.sorte === "equerre" && f0.u && f0.v && [0, 1, 2].map(function (a) { return f0.u[a] + f0.v[a]; }), vers: AVANT[f0.sorte] && h0 !== f0.a && f0.sorte !== "taquet" ? fois(f0.n, -1) : f0.n, dedans: f0.dedans || /taquet|equerre|excentrique/.test(f0.sorte) && f0.sorte });
      l.forEach(function (f, k) {
        var n = sc.faits[f.sorte] = (sc.faits[f.sorte] || 0) + 1, lent = nouveau && k < 2, vite = !lent && k > 0 && n > VUS, d = lent ? 1.5 : vite ? 0.5 / ACCEL : 0.5;
        var hote = AVANT[f.sorte] ? (f.a === i ? f.b : f.a) : f.a;
        // Après le gros plan, la suite défile : la vue recule, du même côté, pour la suivre tout entière.
        if (vite && nouveau && !recule && l.length - k > 3) { recule = true; cadre(T - 0.1, presents().concat(presents().indexOf(i) < 0 && !AVANT[f.sorte] ? i : []), { dure: 0.5, face: AVANT[f0.sorte] && h0 !== f0.a ? fois(f0.n, -1) : f0.n, tiroir: dec }); }
        gestes.push(Object.assign({}, f, { sorte: "fix", type: f.sorte, t0: T, t1: T + d, hote: hote == null ? -1 : hote, mobile: i, outil: f.sorte, vite: vite }));
        if (lent) ralenti(T, T + d); if (vite) rapide(T, T + d);
        T += lent ? d + 0.15 : vite ? d : pas;
      });
      T += 0.4; dire(t0, T, compte(l).replace(/^\d+ /, function (x) { return x; }));
      sc.actions++;
    }
    // Ce qui se fixe par-dessus et par les côtés d'abord, puis, l'ouvrage retourné, ce qui se fixe par-dessous.
    function cheviller(l, i, sc) {
      var bas = l.filter(function (f) { return parDessous([f], i); }), haut = l.filter(function (f) { return bas.indexOf(f) < 0; });
      if (haut.length) fixer(haut, i, sc); if (bas.length) { retourner(true); fixer(bas, i, sc); }
    }
    function arriver(i, sc, o) {
      o = o || {};
      var q = R.pieces[i], l = o.sans ? [] : liens(i), avant = l.filter(function (f) { return AVANT[f.sorte]; }), apres = l.filter(function (f) { return !AVANT[f.sorte]; });
      var base = q.nom.replace(/ (gauche|droit|avant|arrière)$/, ""), neuf = !vuNom[base] || meuble && sc.n < 3, t0 = T; vuNom[base] = true;
      cheviller(avant, i, sc);
      var v = o.de || sens(i, l), d = neuf ? ARRIVE : VITE, dist = Math.min(recul, 90 + Math.max.apply(null, [0, 1, 2].map(function (a) { return (B[i][1][a] - B[i][0][a]) * Math.abs(v[a]); })) * 0.6);
      cadre(neuf ? T : T + d, presents().concat(i));
      gestes.push({ sorte: "piece", i: i, t0: T, t1: T + d, de: fois(v, Math.max(140, dist)) });
      if (neuf) dire(t0 === T ? T : T, T + d + 0.3, nomDe(i));
      T += d + (neuf ? 0.3 : 0.06); pose[i] = true; sc.pieces.push(i);
      cheviller(apres, i, sc); retourner(false);
    }
    // Un ensemble monté à côté, puis glissé en place d'un bloc (second cadre d'une table, tiroir).
    function ensemble(is, de, sc, suite, texte) {
      var t0 = T, autres = pose; pose = {}; hausse = de[2] || 0;
      is.forEach(function (i) { arriver(i, sc); });
      if (suite) suite();
      hausse = 0;
      var liste = presents(), avant = []; pose = autres;
      liste.forEach(function (i) { presents().forEach(function (j) { if (!meuble) avant = avant.concat(deContact(R, pr, i, j, B)); }); });
      avant = avant.filter(function (f) { return AVANT[f.sorte]; });
      // Ces tourillons se plantent dans les pièces déjà en place : l'hôte est celle qui ne bouge pas.
      avant.forEach(function (f) { if (liste.indexOf(f.b) >= 0) { var x = f.a; f.a = f.b; f.b = x; f.n = fois(f.n, -1); } });
      if (avant.length) fixer(avant.map(function (f) { return Object.assign(f, { bloc: true }); }), avant[0].a, sc);
      cadre(T, liste.concat(presents()));
      var haut = de[2] && de[1] ? 0.6 : 0; if (haut) { gestes.push({ sorte: "bloc", pieces: liste, debut: t0, t0: T, t1: T + haut, de: [0, 0, de[2]] }); de = [de[0], de[1], 0]; }   // il descend à sa hauteur, puis il entre
      if (haut) dire(T, T + haut + 1.6, texte);
      T += haut; gestes.push({ sorte: "bloc", pieces: liste, debut: t0, t0: T, t1: T + 1.4, de: de });
      if (!haut) dire(T, T + 1.6, texte); T += 1.7;
      liste.forEach(function (i) { pose[i] = true; });
    }
    function scene(n, et) {
      var sc = { n: n, titre: et ? et.titre : "", texte: et ? et.texte : "", astuce: et && et.astuce || "", t0: T, k0: cadres.length, pieces: [], fixes: {}, outils: {}, faits: {}, actions: 0 };
      scenes.push(sc); T += 0.25; return sc;
    }
    // Le cadrage d'une étape montre tout ce qui sera monté à la fin de l'étape : l'image ne saute pas à chaque pièce.
    function fermer(sc) {
      cadre(T, presents()); T += 0.9; sc.t1 = T;
      if (!sc.k0) cadres.unshift({ t: 0, pieces: presents() });
      cadres.slice(sc.k0).forEach(function (c) { if (!c.pres && !c.face) { c.pieces = presents(); if (meuble && sc.n === 3) c.dos = true; } });
    }

    // ---- La préparation, sur l'établi : découper, plaquer les chants, percer.
    function pluriel(n, un, des) { return n + " " + (n > 1 ? des : un); }
    function decouper() {
      var D = debits(R); if (!D.length) return;
      var A = window.Atelier, np = 0, panneaux = D.filter(function (d) { return d.panneau; }), barres = D.filter(function (d) { return !d.panneau; });
      D.forEach(function (d) { d.pieces.forEach(function (q) { np += (q.fois || 1) * d.fois; }); });
      // Ce qu'il faut sortir : les lignes de la liste d'achats qui portent ces matériaux.
      var sortir = [], vusM = {};
      D.forEach(function (d) { if (vusM[d.achat]) return; vusM[d.achat] = true; (R.achats || []).filter(function (a) { return a.nom === d.achat; }).forEach(function (a) { sortir.push(a.qte + " × " + a.nom + (a.note && a.nom.indexOf(a.note) < 0 ? " (" + a.note + ")" : "")); }); });
      var sc = scene(0, { titre: "Tracer et découper", texte: (sortir.length ? "Sors de la liste d'achats : " + sortir.join(" ; ") + ". " : "") + pluriel(np, "pièce", "pièces") + " à couper. Reporte chaque cote au crayon et à l'équerre en suivant le plan de découpe. Coupe d'abord les bandes sur toute la longueur, puis chaque pièce dans sa bande. La lame mange 3 à 4 mm : garde le trait du côté de la chute.", astuce: "Écris la lettre de chaque pièce sur sa tranche." });
      sc.outils[panneaux.length ? "Scie circulaire" : "Scie"] = true; sc.outils["Crayon et équerre"] = true;
      var lentes = 2;
      D.forEach(function (d) {
        var t0 = T, g = { sorte: "debit", mat: d.mat, ep: d.ep, large: d.large, haut: d.haut, stock: d.stock, pieces: d.pieces, t0: T };
        cadre(T, [], { etabli: [d.large, d.haut] }); T += 0.8;
        // Le matériau brut, tel qu'il sort du magasin, avec ses cotes.
        var m = 70, quoi = d.achat + (d.panneau ? ", " + A.fmt(d.large / 10) + " × " + A.fmt(d.haut / 10) + " cm" : "");
        g.cotes = d.panneau ? [{ a: [0, -m], b: [d.large, -m], texte: A.cm(d.large) }, { a: [-m, 0], b: [-m, d.haut], texte: A.cm(d.haut) }, { p: [d.large, 0], texte: "épaisseur " + d.ep + " mm" }]
          : d.stock.filter(function (st, k) { return !k || st.w !== d.stock[k - 1].w; }).map(function (st) { return { a: [0, st.y - m], b: [st.w, st.y - m], texte: A.cm(st.w) }; }).concat([{ p: [0, d.haut], texte: d.sec[0] + " × " + d.sec[1] + " mm" }]);
        var combien = d.panneau ? (d.fois > 1 ? d.fois + " panneaux coupés pareil. " : "") : (function () { var n = d.stock.reduce(function (t, st) { return t + (st.fois || 1); }, 0); return n > d.stock.length ? n + " barres, dont " + d.stock.length + " découpes différentes. " : ""; })();
        ralenti(T, T + 2.5); dire(T, T + 2.4, quoi); T += 2.5; g.tCotes = T;   // le temps de lire le nom et les cotes du brut
        dire(T, T + 1.5, combien + "Reporte les cotes du plan de découpe : " + pluriel(d.pieces.length, "pièce", "pièces")); g.tTraits = T; T += 1.6; g.tCoupe = T; if (lentes > 0) ralenti(g.tTraits, g.tCoupe);
        g.coupes = d.coupes.map(function (c, kc) {
          var n = sc.faits.coupe = (sc.faits.coupe || 0) + 1, lent = lentes > 0, vite = !lent && kc > 0 && n > VUS, dur = lent ? 1.9 : vite ? 1.9 / ACCEL : Math.max(0.5, Math.min(1.2, Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]) / 2000)); if (lent) lentes--;
          if (lent) { cadre(T, [], { etabli: [d.large, d.haut], pt: c.a }); T += 0.6; cadre(T, [], { etabli: [d.large, d.haut], pt: c.b, dure: dur }); }   // la caméra suit la scie
          var x = { a: c.a, b: c.b, t0: T, t1: T + dur, lent: lent, vite: vite }; if (lent) ralenti(T, T + dur); if (vite) rapide(T, T + dur); T += dur + (lent ? 0.35 : vite ? 0.05 : 0.15);
          if (lent) cadre(T, [], { etabli: [d.large, d.haut] });
          return x;
        });
        dire(g.tCoupe, T, d.nom + " : " + pluriel(d.coupes.length, "trait de scie", "traits de scie") + ", les bandes d'abord");
        cadre(T, [], { etabli: [d.large, d.haut] }); g.fin = T; dire(T, T + 2, "Chaque pièce reçoit sa lettre : " + d.pieces.map(function (q) { return q.rep; }).filter(function (r, k, l) { return r && l.indexOf(r) === k; }).join(", ")); T += 2.1; g.t1 = T; gestes.push(g);
      });
      sc.t1 = T;
    }
    function plaquer() {
      var ch = (R.achats || []).filter(function (a) { return /^Chant .*thermocollant/.test(a.nom); })[0]; if (!ch) return;
      var is = R.pieces.map(function (q, i) { return i; }).filter(function (i) { return R.pieces[i].chant > 0 && R.pieces[i].plaque; });
      if (!is.length) is = R.pieces.map(function (q, i) { return i; }).filter(function (i) { return R.pieces[i].chant > 0 && droite(R.pieces[i]); });
      if (!is.length) return;
      var sc = scene(0, { titre: "Plaquer les chants visibles", texte: "Pose la bande thermocollante sur chaque chant qui restera visible (" + ch.note + "). Passe le fer chaud dessus, laisse refroidir, puis arase ce qui dépasse et casse l'arête au papier de verre fin.", astuce: "Coupe la bande 2 cm plus longue que le chant : tu arases les bouts une fois la colle froide." });
      sc.outils["Fer à repasser"] = true; sc.outils["Cutter"] = true;
      var vus = {}, n = 0;
      is.forEach(function (i) {
        var q = R.pieces[i], cle = q.rep || q.nom; if (vus[cle]) return; vus[cle] = true; n++;
        var pose = q.plaque ? aPlat(q, []) : null; if (!pose) { var b = B[i], d = [0, 1, 2].map(function (a) { return b[1][a] - b[0][a]; }), fin = d.indexOf(Math.min.apply(null, d)), lg = d.indexOf(Math.max.apply(null, d)), h = axe(fin, 1), ax = axe(lg, 1); pose = { axes: [ax, [h[1] * ax[2] - h[2] * ax[1], h[2] * ax[0] - h[0] * ax[2], h[0] * ax[1] - h[1] * ax[0]], h], dim: [d[lg], d[3 - fin - lg]], ep: d[fin] }; }
        var t0 = T; cadre(T, [], { etabli: [pose.dim[0], pose.dim[1]], pt: [pose.dim[0] * 0.22, 0], r: 0.36, el: 0.46 }); T += 0.9;
        cadre(T, [], { etabli: [pose.dim[0], pose.dim[1]], pt: [pose.dim[0] * 0.78, 0], r: 0.36, el: 0.46, dure: 1.8 });   // la caméra longe le chant
        if (n === 1) ralenti(T, T + 1.8);
        gestes.push({ sorte: "chant", i: i, t0: T, t1: T + 1.8 }); T += 2.3;
        gestes.push(Object.assign({ sorte: "etabli", i: i, t0: t0, t1: T }, pose)); sc.pieces.push(i);
        dire(t0, T, "Chant de la pièce " + nomDe(i));
      });
      sc.t1 = T;
    }
    function percer() {
      var par = {};
      R.pieces.forEach(function (q, i) { var l = percages(q); if (!l.length) return; var cle = q.rep || q.nom; if (!par[cle] || par[cle].l.length < l.length) par[cle] = { i: i, l: l, n: (par[cle] ? par[cle].n : 0) + 1 }; else par[cle].n++; });
      var choix = Object.keys(par).map(function (k) { return par[k]; }).sort(function (a, b) { return b.l.length - a.l.length; }); if (!choix.length) return;
      var total = 0, noms = {}; R.pieces.forEach(function (q) { percages(q).forEach(function (t) { total++; var n = t.nom.replace(/ \(.*\)$/, "").replace(/ :.*$/, ""); noms[n] = (noms[n] || 0) + 1; }); });
      var sc = scene(0, { titre: "Tracer et percer", texte: pluriel(total, "perçage", "perçages") + " à faire avant le montage : " + Object.keys(noms).map(function (n) { return noms[n] + " × " + minus(n); }).join(", ") + ". Trace chaque centre au crayon et à l'équerre d'après les plans de perçage, marque-le d'un coup de pointe, puis perce bien d'aplomb.", astuce: "Un morceau de ruban adhésif enroulé sur le foret, à la bonne profondeur : tu t'arrêtes quand il touche le bois." });
      sc.outils["Perceuse-visseuse"] = true; sc.outils["Crayon et équerre"] = true;
      var lents = 2;
      choix.forEach(function (c) {
        var q = R.pieces[c.i], pose = aPlat(q, c.l), h = pose.axes[2], t0 = T;
        // Ce qui se perce dans cette position : la face du dessus et les chants ; l'autre face, pièce retournée, hors champ.
        var l = c.l.filter(function (t) { return ps(t.n, h) < 0.5; }).sort(function (a, b) { return ps(a.p, pose.axes[0]) - ps(b.p, pose.axes[0]) || ps(a.p, pose.axes[1]) - ps(b.p, pose.axes[1]); });
        if (!l.length) return;
        cadre(T, [], { etabli: [pose.dim[0], pose.dim[1]] }); T += 1;
        var pas = 0.45;
        l.forEach(function (t, k) {
          var n = sc.faits.trou = (sc.faits.trou || 0) + 1, lent = lents > 0, vite = !lent && k > 0 && n > VUS, d = lent ? 1.5 : vite ? pas / ACCEL : pas * 0.85; if (lent) { lents--; cadre(T, [], { pres: t.p, vers: t.n, sur: c.i }); }
          gestes.push({ sorte: "trou", i: c.i, p: t.p, n: t.n, d: t.d, prof: t.prof, long: t.long, t0: T, t1: T + d, outil: true, vite: vite }); if (lent) ralenti(T, T + d); if (vite) rapide(T, T + d);
          T += lent ? d + 0.35 : vite ? d : pas; if (lent && !lents) cadre(T, [], { etabli: [pose.dim[0], pose.dim[1]] });
        });
        T += 0.7; gestes.push(Object.assign({ sorte: "etabli", i: c.i, t0: t0, t1: T, cale: l.some(function (t) { return Math.abs(ps(t.n, h)) < 0.5; }) ? CALE : 0 }, pose)); sc.pieces.push(c.i);
        dire(t0, T, nomDe(c.i) + " : " + pluriel(l.length, "perçage", "perçages") + (c.l.length > l.length ? ", puis l'autre face" : "") + (c.n > 1 ? " (" + c.n + " pièces pareilles)" : ""));
      });
      sc.t1 = T;
    }
    if (R.plans && R.plans.length) { decouper(); plaquer(); percer(); }
    if (scenes.length) gestes.push({ sorte: "etabliLa", t0: 0, t1: T });   // les tréteaux restent jusqu'au début du montage
    var prepa = scenes.length;

    // ---- Après le montage : poncer, puis passer la finition, quand la notice le demande.
    function finir(sc, et) {
      var la = presents().filter(function (i) { var m = R.pieces[i].mat, t = window.Atelier.MAT[m]; return t && (t.type === "barre" || t.type === "panneau") && !/^(mela|hdf|cp3)/.test(m); });   // le bois brut : ni mélaminé, ni fond
      if (!la.length) return false;
      var haut = Math.max.apply(null, la.map(function (i) { return B[i][1][2]; })), dessus = la.filter(function (i) { return B[i][1][2] > haut - 30 && B[i][1][0] - B[i][0][0] > 150 && B[i][1][1] - B[i][0][1] > 60; });
      var bx = null; dessus.forEach(function (i) { var b = B[i]; bx = bx ? [[Math.min(bx[0][0], b[0][0]), Math.min(bx[0][1], b[0][1])], [Math.max(bx[1][0], b[1][0]), Math.max(bx[1][1], b[1][1])]] : [[b[0][0], b[0][1]], [b[1][0], b[1][1]]]; });
      cadre(T, presents());
      if (bx) { gestes.push({ sorte: "poncer", b: bx, z: haut, t0: T, t1: T + 3.2 }); dire(T, T + 3.4, "Ponçage : grain 120, puis 180, dans le sens du fil"); sc.outils["Ponceuse"] = true; T += 3.5; }
      var ordre = la.slice().sort(function (a, b) { return B[b][1][2] - B[a][1][2] || B[a][0][0] - B[b][0][0]; });
      gestes.push({ sorte: "finition", tenues: [], ordre: ordre, t0: T, t1: T + Math.min(6, 1.2 + ordre.length * 0.45) }); dire(T, T + Math.min(6, 1.2 + ordre.length * 0.45) + 0.4, "Finition : deux couches, un léger ponçage entre les deux");
      sc.outils["Pinceau"] = true; T += Math.min(6, 1.2 + ordre.length * 0.45) + 0.6;
      return true;
    }
    function parleDeFinir(et) { return /ponc|protég|finition|lasure|vernis|huile|peins|peindre/i.test(et.titre + " " + (et.texte || "")); }

    // Les deux coulisses d'un tiroir, d'après ses côtés et le jeu laissé dans le meuble (13 mm pour des coulisses à billes).
    // Chacune a deux parties : celle du meuble (vissée sur la paroi) et celle du tiroir (vissée sur son côté).
    function coulisses(l) {
      var cs = l.filter(function (i) { return /^Côté de tiroir/.test(R.pieces[i].nom); }).sort(function (a, b) { return B[a][0][0] - B[b][0][0]; });
      if (cs.length !== 2) return null;
      var r = [];
      cs.forEach(function (i, k) {
        var b = B[i], s = k ? 1 : -1, bord = k ? b[1][0] : b[0][0], ym = (b[0][1] + b[1][1]) / 2, zm = (b[0][2] + b[1][2]) / 2, caisse = -1, jeu = 0;
        R.pieces.forEach(function (q, j) {   // la paroi du meuble en face de ce côté
          if (!pose[j] || /tiroir/i.test(q.nom)) return; var c = B[j];
          if (c[0][1] > ym || c[1][1] < ym || c[0][2] > zm || c[1][2] < zm) return;
          var e = k ? c[0][0] - bord : bord - c[1][0]; if (e >= 8 && e <= 30 && (caisse < 0 || e < jeu)) { caisse = j; jeu = e; }
        });
        if (caisse < 0) return;
        var face = bord + s * jeu, ya = b[0][1], yb = b[1][1], L = yb - ya, h = Math.min(45, b[1][2] - b[0][2] - 10), ys = [0.12, 0.5, 0.88].map(function (f) { return ya + L * f; });
        function bx(x0, x1, hz) { return [[Math.min(x0, x1), ya, zm - hz / 2], [Math.max(x0, x1), yb, zm + hz / 2]]; }
        r.push({ cote: i, caisse: caisse, vers: [s, 0, 0], milieu: [face, ya + L * 0.12, zm], trait: [[face - s * 0.6, ya, zm], [face - s * 0.6, yb, zm]],
          dansMeuble: bx(face, face - s * jeu * 0.62, h), surTiroir: bx(bord, bord + s * jeu * 0.6, h * 0.76),
          visMeuble: ys.map(function (y) { return { sorte: "vis", p: [face - s * 2, y, zm], n: [s, 0, 0], d: 4, long: 16, a: caisse, dedans: "coulisse" }; }),
          visTiroir: ys.map(function (y) { return { sorte: "vis", p: [bord + s * 2, y, zm], n: [-s, 0, 0], d: 4, long: 16, a: i }; }) });
      });
      return r.length === 2 ? r : null;
    }

    var vues = {};
    R.etapes.forEach(function (et) {
      if (et.sansImage) return;   // un relevé, un tracé : rien à montrer sur l'établi
      var is = R.pieces.map(function (q, i) { return i; }).filter(function (i) { return R.pieces[i].etape === et.n; }), sc = scene(et.n, et);
      function garde(re) { return is.filter(function (i) { return re.test(R.pieces[i].nom); }); }
      // De gauche à droite, une étagère avant la séparation qui la ferme ; un côté ferme toujours en dernier.
      // L'aile d'un L que des séparations coupent se monte du fond vers l'avant, une fois le reste en place ; un côté ferme toujours en dernier.
      function versAvant(l) {
        if (!R.pieces.some(function (q) { return /^Séparation de l'aile/.test(q.nom); })) return l; function bout(i) { var q = R.pieces[i]; return q.aile && (/^(Séparation de l'aile|Bout)/.test(q.nom) || /~/.test(q.cle || "") || q.y); } function cote(i) { return /^Côté/.test(R.pieces[i].nom); }
        return l.filter(function (i) { return !bout(i) && !cote(i); }).concat(l.filter(bout).sort(function (a, b) { return B[b][0][1] + B[b][1][1] - B[a][0][1] - B[a][1][1]; }), l.filter(cote));
      }
      function deGauche(l) { function k(i) { return /^Côté/.test(R.pieces[i].nom) ? 1e6 : B[i][0][0]; } return l.slice().sort(function (a, b) { return k(a) - k(b) || B[a][0][2] - B[b][0][2]; }); }
      // Un L en deux planches : la première, son renfort vissé dessous, puis la seconde, posée dessus.
      function raccorde(l) {
        l.slice().forEach(function (i) { var q = R.pieces[i], k; if (!q.visse) return; l.splice(l.indexOf(i), 1); for (k = 0; k < l.length && R.pieces[l[k]].cle !== q.visse;) k++; l.splice(k + 1, 0, i); });   // le tasseau, juste après son étagère
        l.slice().forEach(function (i) {
          var r = R.pieces[i].raccord; if (!r) return; var deux = r.de.map(function (c) { return l.filter(function (k) { return R.pieces[k].cle === c; })[0]; }).filter(function (k) { return k != null; }).sort(function (a, b) { return l.indexOf(a) - l.indexOf(b); });
          l.splice(l.indexOf(i), 1); l.splice(deux.length ? l.indexOf(deux[0]) + 1 : l.length, 0, i);
        }); return l;
      }
      function parZ(l) { return l.sort(function (a, b) { return B[a][0][2] - B[b][0][2] || a - b; }); }
      if (pr.gen === "table" && et.n === 1) {
        var mil = R.dims[0] / 2, g = function (re, cote) { return garde(re).filter(function (i) { var x = (B[i][0][0] + B[i][1][0]) / 2; return cote ? x > mil : x <= mil; }); };
        if (!vues[1]) {   // les deux cadres : pied, traverse courte, pied
          vues[1] = "cadres"; var pg = g(/^Pied/, 0), c0 = g(/^Traverse courte/, 0);
          [pg[0]].concat(c0, pg.slice(1)).forEach(function (i) { if (i != null) arriver(i, sc); });
        } else {   // les longues entrent dans le premier cadre, le second ferme
          garde(/^Traverse longue$/).concat(garde(/^Lisse/), garde(/doublure/)).forEach(function (i) { arriver(i, sc); });
          var pd = g(/^Pied/, 1), c1 = g(/^Traverse courte/, 1);
          ensemble([pd[0]].concat(c1, pd.slice(1)), [recul, 0, 0], sc, null, "Le second cadre ferme la structure");
        }
      } else if (vues[et.n]) {   // une étape sans pièce nouvelle : la finition, l'installation
        sc.pieces = []; if (!(parleDeFinir(et) && finir(sc, et))) { dire(T, T + 2.4, et.titre); cadre(T, presents()); T += 2; }
      } else if (meuble && et.n === 1) {
        var cotes = garde(/^Côté (gauche|droit)/), reste = is.filter(function (i) { return cotes.indexOf(i) < 0; });
        var droit = R.assemblage && /tourillons|lamelles|demontable/.test(R.assemblage.cle);
        var renf = garde(/^Renfort d'étagère/), pl = garde(/^Plinthe/), dessus = garde(/^Dessus/), milieu = reste.filter(function (i) { return renf.indexOf(i) < 0 && pl.indexOf(i) < 0 && dessus.indexOf(i) < 0; });
        var seps = milieu.filter(function (i) { return /^Séparation/.test(R.pieces[i].nom); }), etag = parZ(milieu.filter(function (i) { return seps.indexOf(i) < 0; }));
        // Un intérieur croisé (séparations d'un seul tenant) : de gauche à droite, puis le dessous et le dessus, les bouts et les côtés.
        var inter = R.ordre === "x" && droit ? deGauche(milieu.filter(function (i) { return /^(Séparation|Étagère)/.test(R.pieces[i].nom); })) : [], s0 = inter.filter(function (i) { return /^Sép/.test(R.pieces[i].nom); });
        var bouts = s0.length ? inter.filter(function (i) { return !/^Sép/.test(R.pieces[i].nom) && (B[i][1][0] < B[s0[0]][0][0] + 5 || B[i][0][0] > B[s0[s0.length - 1]][1][0] - 5); }) : [];
        var ordre = inter.length ? inter.filter(function (i) { return bouts.indexOf(i) < 0; }).concat(reste.filter(function (i) { return inter.indexOf(i) < 0 && !/^Renfort/.test(R.pieces[i].nom); }), bouts, cotes) : R.gen === "dessin" ? is : droit && seps.length ? etag.slice(0, 1).concat(pl, seps, etag.slice(1), dessus, cotes) : cotes.slice(0, 1).concat(etag, seps, pl, dessus, cotes.slice(1));
        // L'aile d'un L ouverte vers l'intérieur : ses étagères entrent par le côté avant que le bout de l'aile les ferme ; le dessous et le
        // dessus s'emboîtent ensuite sur l'ensemble. Une aile sans étagère reçoit son bout entre le dessous et le dessus.
        var bouA = R.gen === "dessin" && droit ? garde(/^Bout de l'aile/) : [];
        if (bouA.length) {
          var dansA = versAvant(deGauche(is.filter(function (i) { return /^(Séparation|Étagère)/.test(R.pieces[i].nom); }))), etA = dansA.some(function (i) { return /^Ét/.test(R.pieces[i].nom); }), bas = garde(/^Dessous/);
          var tenus = bouA.filter(function (i) { return etA && dansA.some(function (j) { return R.pieces[j].aile === R.pieces[i].aile; }); });
          ordre = (etA ? dansA.concat(tenus, bas) : bas.concat(dansA)).concat(bouA.filter(function (i) { return tenus.indexOf(i) < 0; }));
          ordre = ordre.concat(is.filter(function (i) { return ordre.indexOf(i) < 0 && cotes.indexOf(i) < 0 && renf.indexOf(i) < 0; }), cotes);
        }
        // La plinthe d'abord, le dessous posé dessus : ses tourillons s'enfoncent par le haut, sans rien retourner.
        ordre = raccorde(ordre.slice());
        var socle = [[], []]; pl.forEach(function (i) { (parPiece[i] || []).forEach(function (f) { var j = f.a === i ? f.b : f.a; if (AVANT[f.sorte] && Math.abs(f.n[2]) > 0.8 && j != null && is.indexOf(j) >= 0 && B[j][0][2] > B[i][0][2]) { if (socle[0].indexOf(i) < 0) socle[0].push(i); if (socle[1].indexOf(j) < 0) socle[1].push(j); } }); });
        socle = socle[0].concat(socle[1]); ordre = socle.concat(ordre.filter(function (i) { return socle.indexOf(i) < 0; }));
        ordre.concat(is.filter(function (i) { return ordre.indexOf(i) < 0 && renf.indexOf(i) < 0; })).forEach(function (i) {
          arriver(i, sc);
          renf.forEach(function (r) { if (R.pieces[r].avec && R.pieces[r].avec === (R.pieces[i].uid || R.pieces[i].cle)) arriver(r, sc, { de: R.pieces[r].entre || [0, 0, -1] }); });
        });
        renf.forEach(function (r) { if (!pose[r]) arriver(r, sc, { de: R.pieces[r].entre || [0, 0, -1] }); });
      } else if (meuble && et.n === 3) {
        is.forEach(function (i) {
          arriver(i, sc);
          var b = B[i], l = [], y = b[1][1], w = b[1][0] - b[0][0], h = b[1][2] - b[0][2], m = 8, nx = Math.max(2, Math.ceil(w / 120)), nz = Math.max(2, Math.ceil(h / 120));
          if (!/^Fond/.test(R.pieces[i].nom) || R.gen === "dessin" && R.pieces[i].pts.length !== 4) return;
          for (var a = 0; a <= nx; a++) [b[0][2] + m, b[1][2] - m].forEach(function (z) { l.push({ sorte: "pointe", p: [b[0][0] + m + (w - 2 * m) * a / nx, y, z], n: [0, -1, 0], d: 2, long: 20, a: i }); });
          for (var c = 1; c < nz; c++) [b[0][0] + m, b[1][0] - m].forEach(function (x) { l.push({ sorte: "pointe", p: [x, y, b[0][2] + m + (h - 2 * m) * c / nz], n: [0, -1, 0], d: 2, long: 20, a: i }); });
          fixer(l, i, sc);
        });
      } else if (meuble && et.n === 4) {
        var par = {}; is.forEach(function (i) { var k = R.pieces[i].groupe || "x"; (par[k] = par[k] || []).push(i); });
        // Les coulisses : d'abord toutes celles du meuble, tracées de niveau et vissées ; puis, tiroir par tiroir, celles du caisson.
        var cles = Object.keys(par), cl = {}, premiere = true;
        cles.forEach(function (k) { cl[k] = coulisses(par[k]); });
        cles.forEach(function (k) {
          if (!cl[k]) return;
          cl[k].forEach(function (c) {
            var t0 = T; if (premiere) { cadre(T, [c.caisse], { pres: c.milieu, vers: c.vers, dedans: "coulisse", r: 0.5 }); ralenti(T, T + 2.9); }
            gestes.push({ sorte: "trait", a: c.trait[0], b: c.trait[1], n: c.vers, hote: c.caisse, t0: T, t1: T + (premiere ? 1.1 : 0.5), fin: T + (premiere ? 2.6 : 1.4) }); T += premiere ? 1.4 : 0.6;
            gestes.push({ sorte: "rail", b: c.dansMeuble, hote: c.caisse, vers: -c.vers[0], de: [-c.vers[0] * 70, -160, 0], t0: T, t1: T + (premiere ? 1.2 : 0.6) }); T += premiere ? 1.5 : 0.7;
            dire(t0, T, premiere ? "Un trait de niveau, puis la coulisse du meuble, au ras de la façade" : "Coulisse du meuble, à la même hauteur que celle d'en face");
            if (premiere) vuFix.vis = false;   // la première se visse sous nos yeux
            fixer(c.visMeuble, c.caisse, sc); premiere = false;
          });
        });
        if (premiere === false) { sc.outils["Niveau à bulle"] = true; sc.outils["Crayon et équerre"] = true; cadre(T, presents()); T += 0.5; }
        var premierTiroir = true;
        cles.forEach(function (k) {
          var l = par[k], corps = l.filter(function (i) { return !/^(Façade|Poignée)/.test(R.pieces[i].nom); }), dev = l.filter(function (i) { return corps.indexOf(i) < 0; });
          var ord = corps.filter(function (i) { return /^Côté/.test(R.pieces[i].nom); });
          ord = ord.slice(0, 1).concat(corps.filter(function (i) { return /^(Avant|Arrière)/.test(R.pieces[i].nom); }), ord.slice(1), corps.filter(function (i) { return /^Fond/.test(R.pieces[i].nom); }));
          var ecart = [0, -Math.max(420, R.dims[1] * 1.3), Math.max(0, 430 - Math.min.apply(null, corps.map(function (i) { return B[i][0][2]; })) + solBas)];   // assez haut pour clouer son fond par-dessous
          ensemble(ord, ecart, sc, cl[k] && function () {
            cl[k].forEach(function (c) {
              var t0 = T;
              if (premierTiroir) ralenti(T, T + 1.3);
              gestes.push({ sorte: "rail", b: c.surTiroir, hote: c.cote, vers: c.vers[0], de: [c.vers[0] * 90, 0, 0], t0: T, t1: T + (premierTiroir ? 1.1 : 0.6) }); T += premierTiroir ? 1.3 : 0.7;
              dire(t0, T + 0.6, premierTiroir ? "La partie mobile de la coulisse, sur le côté du tiroir" : "Coulisse du tiroir");
              if (premierTiroir) vuFix.vis = false;
              fixer(c.visTiroir, c.cote, sc, ecart); premierTiroir = false;
            });
          }, "Le tiroir entre sur ses coulisses");
          dev.forEach(function (i) { arriver(i, sc, { de: [0, -1, 0] }); });
        });
        if (cles.some(function (k) { return cl[k]; })) {
          cadre(T, presents()); gestes.push({ sorte: "tiroirs", t0: T, t1: T + 3 }); dire(T, T + 3, "Chaque tiroir coulisse sans frotter, les façades restent alignées"); T += 3.2;
        }
      } else if (meuble && et.n === 5) {
        var ch = (R.ops || []).filter(function (o) { return /Embase/.test(o.nom); }), l5 = [];
        // Une embase tient par deux vis, à 32 mm l'une de l'autre : une seule pièce, posée entre les deux.
        ch.forEach(function (o) { var d = l5[l5.length - 1], e = d && Math.hypot(o.p[0] - d.q[0], o.p[1] - d.q[1], o.p[2] - d.q[2]); if (d && !d.plein && Math.abs(e - 32) < 1) { d.p = d.p.map(function (x, a) { return (x + o.p[a]) / 2; }); d.plein = true; } else l5.push({ sorte: "charniere", p: o.p, q: o.p, n: o.n }); });
        l5 = l5.map(function (x) { return { sorte: "charniere", p: x.p, n: x.n }; });
        l5.forEach(function (f) { gestes.push(Object.assign({}, f, { sorte: "fix", type: "charniere", t0: T, t1: T + 0.5, hote: -1, mobile: -1 })); });
        if (l5.length) { ralenti(T, T + 1); dire(T, T + 1, "Embases des charnières"); sc.outils["Perceuse-visseuse"] = true; T += 1; }
        garde(/^(Porte|Abattant)/).concat(garde(/^Poignée/), is.filter(function (i) { return !/^(Porte|Abattant|Poignée)/.test(R.pieces[i].nom); })).forEach(function (i) { arriver(i, sc, { de: [0, -1, 0], sans: true }); });
        cadre(T, presents()); gestes.push({ sorte: "portes", t0: T, t1: T + 2.6 }); dire(T, T + 2.6, "Les portes s'ouvrent et se ferment librement"); T += 2.7;
      } else if (is.length) {
        // Les étagères se posent portes ouvertes.
        var portes = meuble && et.n === 6 && R.pieces.some(function (q, i) { return pose[i] && q.ouvre; }), debut = T; if (portes) T += 0.9;
        parZ(is); if (R.ordre === "x" && et.n === 2) is = deGauche(is); if (et.n === 2) is = raccorde(versAvant(is).slice());
        if (pr.gen === "bac") is = is.sort(function (a, b) { return /^Pied/.test(R.pieces[b].nom) - /^Pied/.test(R.pieces[a].nom) || B[a][0][2] - B[b][0][2]; });
        if (pr.gen === "abri" || pr.gen === "poulailler" || pr.gen === "carport") is.sort(function (a, b) { return a - b; });
        is.forEach(function (i) { arriver(i, sc); });
        if (portes) { T += 0.8; gestes.push({ sorte: "portes", t0: debut, t1: T }); }
      } else if (meuble && et.n === 7) {
        cadre(T, presents()); ralenti(T, T + 1); gestes.push({ sorte: "objet", id: "niveau", p: [R.dims[0] / 2, R.dims[1] / 2, R.dims[2]], t0: T, t1: T + 1 });
        sc.outils["Niveau à bulle"] = true; dire(T, T + 2.6, et.titre); T += 2.2;
        if (/anti-basculement/.test(et.texte)) {
          var fx = [{ sorte: "equerre", p: [R.dims[0] / 2, R.dims[1], R.dims[2]], n: [0, 1, 0], u: [0, 0, 1], v: [0, -1, 0], long: 60, a: null }];
          cadre(T, presents(), { pres: fx[0].p, vers: [0, 1, 0] }); ralenti(T, T + 1.2); gestes.push(Object.assign({}, fx[0], { sorte: "fix", type: "equerre", t0: T, t1: T + 1.2, hote: -1, mobile: -1 }));
          sc.fixes.mur = { sorte: "equerre", n: 1, mur: true }; dire(T, T + 2.2, "Fixation anti-basculement, vissée au mur"); T += 2.4;
        }
      } else if (!(parleDeFinir(et) && finir(sc, et))) { dire(T, T + 2.4, et.titre); cadre(T, presents()); T += 2; }
      vues[et.n] = vues[et.n] || true;
      fermer(sc);
    });
    // Une pièce d'une étape sans texte n'est jamais oubliée : elle est là depuis le début.
    R.pieces.forEach(function (q, i) { if (!gestes.some(function (g) { return g.sorte === "piece" && g.i === i; })) gestes.push({ sorte: "piece", i: i, t0: -1, t1: 0, de: [0, 0, 0] }); });
    // Le dernier plan : l'ouvrage fini, à sa place, dans son univers (le film quitte l'atelier).
    var fini = T; cadre(T, presents(), { final: true, dure: 1.4 }); dire(T + 0.4, T + 3.4, meuble ? "Le meuble fini, à sa place" : "L'ouvrage terminé, à sa place"); T += 3.6; if (scenes.length) scenes[scenes.length - 1].t1 = T;
    return tenir(rythmer({ duree: T, fini: fini, scenes: scenes, gestes: gestes, cadres: cadres, textes: textes, boites: B, prepa: prepa }, ralentis, rapides), R, B);
  }
  // Le rythme du film : il va à son allure, sauf sur les gestes techniques (lents : [début, fin, facteur]) et sous une
  // phrase qui n'aurait pas le temps d'être lue. Chaque date du film passe par la même table, rien d'autre ne change.
  var DATES = ["t", "t0", "t1", "fin", "debut", "tCotes", "tTraits", "tCoupe"];
  function rythmer(f, lents, vites) {
    var iv = lents.slice();
    // Une phrase trop brève reste d'abord jusqu'à la suivante (ou la fin de son étape) ; si cela ne suffit pas, son
    // moment ralentit (6 fois au plus : l'image est alors presque arrêtée, on lit).
    var parDate = f.textes.slice().sort(function (a, b) { return a.t0 - b.t0; });
    parDate.forEach(function (x, i) {
      var lu = Math.max(2, String(x.texte || "").length / LIRE), sc = f.scenes.filter(function (q) { return x.t0 >= q.t0 - 1e-6 && x.t0 < q.t1; })[0], bout = sc ? sc.t1 : f.duree;
      for (var j = i + 1; j < parDate.length; j++) if (parDate[j].t0 > x.t0 + 1e-6) { bout = Math.min(bout, parDate[j].t0); break; }
      if (x.t1 - x.t0 < lu && bout > x.t1) x.t1 = Math.min(bout, x.t0 + lu);
      var d = x.t1 - x.t0; if (d > 0 && d < lu - 1e-6) iv.push([x.t0, x.t1, Math.min(6, lu / d)]);
    });
    var bornes = [0, f.duree]; iv.forEach(function (x) { bornes.push(Math.max(0, x[0]), Math.min(f.duree, x[1])); });
    bornes = bornes.sort(function (a, b) { return a - b; }).filter(function (x, i, l) { return !i || x - l[i - 1] > 1e-9; });
    var J = [0], F = [];
    for (var i = 1; i < bornes.length; i++) {
      var m = (bornes[i - 1] + bornes[i]) / 2, k = 1; iv.forEach(function (x) { if (m > x[0] && m < x[1]) k = Math.max(k, x[2]); });
      F.push(k); J.push(J[i - 1] + (bornes[i] - bornes[i - 1]) * k);
    }
    function quand(t) {
      var n = bornes.length - 1; if (t <= 0) return t; if (t >= bornes[n]) return J[n] + (t - bornes[n]);
      for (var i = 1; i <= n; i++) if (t <= bornes[i]) return J[i - 1] + (t - bornes[i - 1]) * F[i - 1];
      return J[n];
    }
    function un(o) { if (typeof o.dure === "number" && typeof o.t === "number") o.dure = quand(o.t + o.dure) - quand(o.t); DATES.forEach(function (c) { if (typeof o[c] === "number") o[c] = quand(o[c]); }); }
    f.scenes.forEach(un); f.textes.forEach(un); f.cadres.forEach(un);
    f.gestes.forEach(function (g) { un(g); if (g.coupes) g.coupes.forEach(un); });
    f.tourne = f.duree; f.duree = quand(f.duree); f.fini = quand(f.fini); f.k = 1; f.ralentis = lents.map(function (x) { return [quand(x[0]), quand(x[1])]; }); f.rapides = vites.map(function (x) { return [quand(x[0]), quand(x[1])]; });
    return f;
  }
  function sceneA(f, t) { for (var i = f.scenes.length - 1; i > 0; i--) if (t >= f.scenes[i].t0 - 1e-6) return i; return 0; }
  function texteA(f, t) { var r = ""; f.textes.forEach(function (x) { if (t >= x.t0 && t < x.t1) r = x.texte; }); return r; }

  function rapideA(f, t) { return (f.rapides || []).some(function (x) { return t >= x[0] && t < x[1] && x[1] - x[0] > 0.3; }); }

  window.Montage = { film: film, rapideA: rapideA, etatA: etatA, retourne: retourne, dedans: dedans, contact: contact, sceneA: sceneA, texteA: texteA, debits: debits, percages: percages };
})();
