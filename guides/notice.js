// Ce que la notice d'un projet de l'atelier (projet.js, « Construire ») et son guide complet (guide-meuble.js) ont en commun :
// la liste des pièces, leurs formes cotées, les plans de découpe, les outils et les étapes du chantier. R : Atelier.calculer(projet).
"use strict";
(function () {
  var A = window.Atelier, E = A.echapper;
  // Les cotes d'un contour dessiné (points à l'écran, 1 = 1 mm) : la longueur au milieu de chaque bord, l'angle aux coins qui ne sont pas d'équerre.
  // Un chiffre ne se pose jamais sur un autre ni sur un trait : il s'écarte, et un fil le relie alors à son bord. Rend le dessin et la place qu'il prend.
  function cotes(P, fs) {
    var n = P.length, h = "", s = 0, i, l = [], mis = [], z = [1e9, 1e9, -1e9, -1e9];
    for (i = 0; i < n; i++) { var a = P[i], b = P[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; z = [Math.min(z[0], a[0]), Math.min(z[1], a[1]), Math.max(z[2], a[0]), Math.max(z[3], a[1])]; }
    var sg = s >= 0 ? 1 : -1;
    for (i = 0; i < n; i++) {
      a = P[i]; b = P[(i + 1) % n];
      var dx = b[0] - a[0], dy = b[1] - a[1], lg = Math.hypot(dx, dy); if (lg < 1) continue;
      l.push({ p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n: [sg * dy / lg, -sg * dx / lg], d: 0, t: A.fmt(lg / 10, 1), fs: fs * 0.82, c: "#222420", lg: lg });
    }
    for (i = 0; i < n; i++) {
      var ang = A.angleCoin(P, i); if (Math.abs(ang - 90) < 0.05 || Math.abs(ang - 270) < 0.05) continue;
      var p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n];
      var l1 = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) || 1, l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
      var bx = (p0[0] - p1[0]) / l1 + (p2[0] - p1[0]) / l2, by = (p0[1] - p1[1]) / l1 + (p2[1] - p1[1]) / l2, lb = Math.hypot(bx, by);
      if (lb < 1e-6) { bx = -sg * (p2[1] - p1[1]) / l2; by = sg * (p2[0] - p1[0]) / l2; lb = 1; }
      if (ang > 180) { bx = -bx; by = -by; }
      l.push({ p: p1, n: [bx / lb, by / lb], d: 1.9, t: A.fmt(ang, 1) + "°", fs: fs * 0.72, c: "#8A6A10", gras: true, lg: 0 });
    }
    function coupe(r, a, b) {   // le bord [a, b] traverse-t-il le rectangle r ?
      var t0 = 0, t1 = 1, d = [b[0] - a[0], b[1] - a[1]];
      for (var k = 0; k < 2; k++) { if (Math.abs(d[k]) < 1e-9) { if (a[k] < r[k] || a[k] > r[k + 2]) return false; continue; } var u = (r[k] - a[k]) / d[k], v = (r[k + 2] - a[k]) / d[k]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
      return t0 < t1;
    }
    // Les bords longs d'abord, à leur place ; les courts et les angles s'arrangent autour.
    l.sort(function (x, y) { return y.lg - x.lg; }).forEach(function (o) {
      var w = o.t.length * o.fs * 0.6, e = o.fs * 0.95, bon = null, mieux = null, d0 = o.d || (Math.abs(o.n[0]) * w / 2 + Math.abs(o.n[1]) * e / 2) / fs + 0.32;   // juste à côté de son bord, quelle que soit la largeur du mot
      for (var pas = 0; pas < 9 && !bon; pas++) for (var cote = 0; cote < 7 && !bon; cote++) {
        var k = (cote % 2 ? 1 : -1) * Math.ceil(cote / 2) * 0.9, m = d0 + pas * 0.75, x = o.p[0] + (o.n[0] * m - o.n[1] * k) * fs, y = o.p[1] + (o.n[1] * m + o.n[0] * k) * fs, r = [x - w / 2, y - e / 2, x + w / 2, y + e / 2];
        if (mis.some(function (q) { return r[0] < q[2] + fs * 0.3 && r[2] > q[0] - fs * 0.3 && r[1] < q[3] + fs * 0.25 && r[3] > q[1] - fs * 0.25; })) continue;
        var t = { x: x, y: y, r: r, loin: Math.hypot(pas * 0.75, k) > (o.lg ? Math.max(1.3, o.lg / fs / 2) : 1.3) }; mieux = mieux || t;
        if (!P.some(function (p, j) { return coupe(r, p, P[(j + 1) % n]); })) bon = t;
      }
      bon = bon || mieux; if (!bon) return;
      mis.push(bon.r); z = [Math.min(z[0], bon.r[0]), Math.min(z[1], bon.r[1]), Math.max(z[2], bon.r[2]), Math.max(z[3], bon.r[3])];
      if (bon.loin) { var vx = o.p[0] - bon.x, vy = o.p[1] - bon.y, f = Math.min(1, Math.min(w / 2 / (Math.abs(vx) || 1e-6), e / 2 / (Math.abs(vy) || 1e-6))); h += '<line x1="' + o.p[0].toFixed(1) + '" y1="' + o.p[1].toFixed(1) + '" x2="' + (bon.x + vx * f).toFixed(1) + '" y2="' + (bon.y + vy * f).toFixed(1) + '" stroke="#8A8C85" stroke-width="' + (fs * 0.05).toFixed(2) + '"/>'; }
      h += '<text x="' + bon.x.toFixed(1) + '" y="' + (bon.y + o.fs * 0.36).toFixed(1) + '" font-size="' + o.fs.toFixed(1) + '" text-anchor="middle" fill="' + o.c + '"' + (o.gras ? ' font-weight="700"' : "") + ' pointer-events="none">' + o.t + "</text>";
    });
    return { h: h, z: z };
  }
  function cotesContour(P, fs) { return cotes(P, fs).h; }
  // Une pièce qui n'est pas un rectangle, dessinée avec ses cotes (liste de débit).
  function formePiece(g) {
    var q = g.pieces[0], P = q.pts.map(function (z) { return [z[0], -z[1]]; }), xs = P.map(function (z) { return z[0]; }), ys = P.map(function (z) { return z[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), fs = Math.max(x1 - x0, (y1 - y0) * 1.6) * 0.055, c = cotes(P, fs), m = fs * 0.5, z = [c.z[0] - m, c.z[1] - m, c.z[2] + m, c.z[3] + m];
    return '<figure class="forme-piece"><figcaption><span class="pastille">' + g.rep + "</span> " + E(g.noms.join(", ")) + (g.qte > 1 ? " × " + g.qte : "") + '</figcaption>' +
      '<svg role="img" aria-label="' + E(g.noms.join(", ")) + ' : la forme et ses cotes" viewBox="' + [z[0], z[1], z[2] - z[0], z[3] - z[1]].map(function (v) { return v.toFixed(1); }).join(" ") + '" xmlns="http://www.w3.org/2000/svg">' +
      '<polygon points="' + P.map(function (z) { return z[0] + "," + z[1]; }).join(" ") + '" fill="#F3E3B5" stroke="#222420" stroke-width="' + fs * 0.1 + '"/>' + c.h + "</svg></figure>";
  }
  // Les pièces à couper : une ligne par repère, puis la forme cotée de celles qui ne sont pas des rectangles.
  function tableDebit(R) {
    return '<table><tr><th>Rep.</th><th>Pièce</th><th>Qté</th><th>Cotes</th></tr>' +
      R.debit.map(function (g) {
        var M = A.MAT[g.mat], c = g.cotes, dim;
        if (M.type === "barre") dim = A.cm(c[0]) + "<br><small>" + E(M.court) + "</small>";
        else if (M.type === "panneau") dim = A.fmt(c[0] / 10) + " × " + A.fmt(c[1] / 10) + " cm<br><small>" + E(M.court) + "</small>";
        else if (M.type === "grille") dim = A.fmt(c[0] / 10) + " × " + A.fmt(c[1] / 10) + " cm<br><small>" + E(M.court) + "</small>";
        else dim = A.cm(c[0]) + "<br><small>" + E(M.court) + "</small>";
        var notes = [];
        if (g.biais) notes.push(g.angles && (Math.abs(g.angles[0] - 90) > 0.05 || Math.abs(g.angles[1] - 90) > 0.05) ? "bouts coupés à " + A.fmt(g.angles[0], 1) + "° et " + A.fmt(g.angles[1], 1) + "°" : "forme : voir le dessin ci-dessous");
        if (g.chant && M.chant) notes.push("chant sur les bords visibles");
        return '<tr><td><span class="pastille">' + g.rep + "</span></td><td>" + E(g.noms.join(", ")) + (notes.length ? "<br><small>" + notes.join(" ; ") + "</small>" : "") + "</td><td>" + g.qte + "</td><td>" + dim + "</td></tr>";
      }).join("") + "</table>" + (function () {
        var f = R.debit.filter(function (g) { var M = A.MAT[g.mat]; return g.biais && M.type === "panneau" && g.pieces[0].pts.length >= 3; });
        return f.length ? '<h3>Les pièces qui ne sont pas des rectangles</h3><p class="note">Chaque bord en centimètres ; les angles notés sont ceux qui ne sont pas d\'équerre.</p><div class="formes-pieces">' + f.map(formePiece).join("") + "</div>" : "";
      })();
  }
  // Les outils du projet, comparés à la caisse à outils de l'appli (si on la connaît).
  function listeOutils(liste) {
    var dispo = window.Fabrication ? Fabrication.outilsDispo() : null, alt = {};
    try { var p = window.AplombAtelier || (window.parent !== window ? window.parent.AplombAtelier : null); if (p && p.alternatives) alt = JSON.parse(p.alternatives()); } catch (e) { }
    if (!dispo) return '<ul class="points">' + liste.map(function (o) { return "<li>" + E(o) + "</li>"; }).join("") + "</ul>";
    function a(nom) {
      if (dispo.indexOf(nom) >= 0) return true;
      var parts = nom.replace(/\(.*?\)/g, "").split(/\s+ou\s+/).map(function (x) { x = x.trim(); return x.charAt(0).toUpperCase() + x.slice(1); });
      return parts.length > 1 && parts.some(function (x) { return dispo.some(function (d) { return d.toLowerCase() === x.toLowerCase(); }); });
    }
    var manque = liste.filter(function (o) { return !a(o); });
    return '<p class="note">' + (manque.length ? "Il te manque " + manque.length + " outil" + (manque.length > 1 ? "s" : "") + " sur " + liste.length + "." : "Tu as tous les outils.") + ' D\'après ta caisse à outils.</p><ul class="outils-caisse">' + liste.map(function (o) {
      var la = a(o), r = !la && (alt[o] || []).filter(function (x) { return dispo.indexOf(x) >= 0; })[0];
      return '<li class="' + (la ? "la" : "manque") + '"><span>' + E(o) + "</span><small>" + (la ? "Dans ta caisse" : r ? "À trouver, ou ton " + E(r) : "À trouver") + "</small></li>";
    }).join("") + "</ul>";
  }
  function qte(a) {
    var u = a.unite;
    if (!u) return a.qte + " ×";
    if (u === "L" || u === "m²") return A.fmt(a.qte) + " " + u;
    return A.pluriel(a.qte, u, u === "panneau" ? "panneaux" : null);
  }
  // Le nom complet d'un achat, avec son format : c'est lui qui donne son prix (prix.js), et il part tel quel dans le chantier.
  function nomAchat(a) { return a.nom + (a.note ? " (" + a.note + ")" : ""); }
  function prix(R) { return R.achats.map(function (a) { return window.Prix.de(nomAchat(a), qte(a)); }); }
  function montant(R) { var t = window.Prix.total(prix(R)); return (t.vus && t.vus === t.articles ? "" : "environ ") + window.Prix.euros(t.arrondi); }
  // Le point d'un contour le plus loin de ses bords (à peu près) : on y écrit sans rien barrer. Un mot est large : les bords de côté comptent moins.
  function placeLettre(pts) {
    var b = [1e9, 1e9, -1e9, -1e9], bon = pts[0], d0 = -1; pts.forEach(function (p) { b = [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])]; });
    for (var i = 1; i < 16; i++) for (var j = 1; j < 16; j++) {
      var x = b[0] + (b[2] - b[0]) * i / 16, y = b[1] + (b[3] - b[1]) * j / 16, dans = false, d = 1e9;
      for (var k = 0, m = pts.length - 1; k < pts.length; m = k++) {
        var p = pts[k], q = pts[m]; if (p[1] > y !== q[1] > y && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]) dans = !dans;
        var vx = (q[0] - p[0]) / 2, vy = q[1] - p[1], n = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - p[0]) / 2 * vx + (y - p[1]) * vy) / n)); d = Math.min(d, Math.hypot((x - p[0]) / 2 - t * vx, y - p[1] - t * vy));
      }
      if (dans && d > d0) { d0 = d; bon = [x, y]; }
    }
    return bon;
  }
  // Le dessin d'un plan de découpe : panneaux à l'échelle, barres en long.
  function nomPanneau(pl, i) { var f = pl.feuilles[i]; return pl.M.court + " : panneau " + (i + 1) + " sur " + pl.feuilles.length + " (" + A.nomFormat(f).replace(/ /g, "\u00a0") + (f.mot ? ", " + f.mot : "") + (f.possede ? ", déjà chez toi" : "") + ")"; }
  // Un panneau et ses pièces, à l'échelle sc. debout : tourné d'un quart, pour remplir la largeur du téléphone.
  function dessinFeuille(R, pl, f, i, sc, debout) {
    var M = pl.M, id = "hach" + (debout ? "G" : "") + i + pl.mat, W = (debout ? f.l : f.L) * sc, H = (debout ? f.L : f.l) * sc, taillees = false, lettre = debout ? 15 : 12, cote = debout ? 11.5 : 8;
    function pt(x, y) { return debout ? [(f.l - y) * sc, x * sc] : [x * sc, y * sc]; }
    function rect(x, y, w, h, reste) { var a = pt(x, y), b = pt(x + w, y + h), g = Math.min(a[0], b[0]), t = Math.min(a[1], b[1]); return '<rect x="' + g.toFixed(1) + '" y="' + t.toFixed(1) + '" width="' + Math.abs(a[0] - b[0]).toFixed(1) + '" height="' + Math.abs(a[1] - b[1]).toFixed(1) + '" ' + reste + "/>"; }
    var h = '<svg role="img" aria-label="Plan de découpe" viewBox="-2 -2 ' + (debout ? (W + 4).toFixed(1) : 344) + " " + (H + 4).toFixed(1) + '"' + (debout ? ' width="' + Math.round(W + 4) + '"' : "") + ' xmlns="http://www.w3.org/2000/svg"><defs><pattern id="' + id + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#D9D6CC" stroke-width="2"/></pattern></defs>' +
      '<rect x="0" y="0" width="' + W.toFixed(1) + '" height="' + H.toFixed(1) + '" fill="url(#' + id + ')" stroke="#222420" stroke-width="1.2"/>';
    f.pieces.forEach(function (q) {
      var x = q.x + f.mx, y = q.y + f.my, w = (debout ? q.h : q.w) * sc, hh = (debout ? q.w : q.h) * sc, fo = A.formeDansPlan(R, q), ce = fo ? placeLettre(fo) : [q.w / 2, q.h / 2], c = pt(x + ce[0], y + ce[1]);
      // Une forme : le rectangle à scier d'abord, en pointillés, puis son contour à l'intérieur.
      if (fo) { taillees = true; h += rect(x, y, q.w, q.h, 'fill="none" stroke="#222420" stroke-width=".8" stroke-dasharray="3 2"') + '<polygon points="' + fo.map(function (z) { var p = pt(x + z[0], y + z[1]); return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ") + '" fill="' + M.c + '" stroke="#222420" stroke-width="1.1"/>'; }
      else h += rect(x, y, q.w, q.h, 'fill="' + M.c + '" stroke="#222420" stroke-width=".8"');
      // La lettre au large dans la pièce, et ses cotes : couchées, ou dans la hauteur d'une pièce étroite.
      var t = A.fmt(q.w / 10) + " × " + A.fmt(q.h / 10), large = t.length * cote * 0.56 + 6, couche = w > large && hh > lettre + cote + 10, dresse = !couche && debout && hh > large + lettre + 6 && w > cote + 4;
      if (w > 14 && hh > 10) h += '<text x="' + c[0].toFixed(1) + '" y="' + (c[1] + 4 - (dresse ? large / 2 : 0)).toFixed(1) + '" text-anchor="middle" font-size="' + Math.min(lettre, hh * 0.7, w * 0.9) + '" font-weight="700" fill="#222420">' + q.rep + "</text>";
      var bord = Math.min(pt(x, y)[0], pt(x + q.w, y + q.h)[0]);   // la cote ne sort jamais de sa pièce
      if (couche && (!fo || debout || c[1] + cote + 9 < pt(x, y)[1] + hh)) h += '<text x="' + Math.max(bord + large / 2, Math.min(bord + w - large / 2, c[0])).toFixed(1) + '" y="' + (c[1] + cote + 7).toFixed(1) + '" text-anchor="middle" font-size="' + cote + '" fill="#4A4C45">' + t + "</text>";
      else if (dresse) h += '<text transform="translate(' + (c[0] + cote * 0.36).toFixed(1) + " " + (c[1] + 10).toFixed(1) + ') rotate(-90)" text-anchor="middle" font-size="' + cote + '" fill="#4A4C45">' + t + "</text>";
    });
    return { svg: h + "</svg>", taillees: taillees };
  }
  // Les pièces d'un panneau, les pareilles ensemble, avec leur nom.
  function piecesDuPanneau(R, f) {
    var vus = {}, l = [];
    f.pieces.forEach(function (q) { var c = q.rep + "|" + q.w + "|" + q.h; if (vus[c]) { vus[c].n++; return; } var b = String(q.rep).replace(/\d+$/, ""), g = (R.debit || []).filter(function (x) { return x.rep === q.rep; })[0] || (R.debit || []).filter(function (x) { return x.rep === b; })[0]; l.push(vus[c] = { rep: q.rep, nom: g ? g.noms.map(function (n, k) { return k ? n.charAt(0).toLowerCase() + n.slice(1) : n; }).join(" ou ") + (g.rep !== q.rep ? ", partie " + String(q.rep).slice(b.length) : "") : "", w: q.w, h: q.h, n: 1 }); });
    return l;
  }
  function planSvg(R, pl, choix) {
    var M = pl.M, h = "", taillees = false;
    if (pl.feuilles) {
      var Lm = Math.max.apply(null, pl.feuilles.map(function (f) { return f.L; }));
      h += '<div class="decoupe" data-mat="' + pl.mat + '"><h4>' + E(M.court) + "</h4>" + (choix ? choix(pl) : "");
      pl.feuilles.forEach(function (f, i) {
        var d = dessinFeuille(R, pl, f, i, 340 / Lm, false); if (d.taillees) taillees = true;
        h += '<figure class="plan" data-panneau="' + pl.mat + "|" + i + '"><button type="button" class="panneau-plan" aria-label="Agrandir le panneau ' + (i + 1) + '">' + d.svg + "</button><figcaption>" + E(nomPanneau(pl, i)) + "</figcaption></figure>";
      });
      if (taillees) h += '<p class="note">En pointillés, le rectangle à faire scier en magasin. Le trait plein est la forme finale : trace-la et coupe-la chez toi, à la scie sauteuse ou à la scie plongeante.</p>';
      h += "</div>";
    } else if (pl.barres) {
      var max = Math.max.apply(null, pl.barres.map(function (b) { return b.L; })), Wd = 340, sc = Wd / max, hb = 16;
      h += '<figure class="plan"><svg role="img" aria-label="Plan de découpe" viewBox="-2 -2 ' + (Wd + 4) + " " + (pl.barres.length * (hb + 8) + 2) + '" xmlns="http://www.w3.org/2000/svg">';
      pl.barres.forEach(function (b, i) {
        var y = i * (hb + 8), x = 0;
        h += '<rect x="0" y="' + y + '" width="' + b.L * sc + '" height="' + hb + '" fill="#EDEAE2" stroke="#222420" stroke-width=".8"/>';
        b.coupes.forEach(function (c) {
          h += '<rect x="' + x + '" y="' + y + '" width="' + c.l * sc + '" height="' + hb + '" fill="' + M.c + '" stroke="#222420" stroke-width=".8"/>';
          if (c.l * sc > 26) h += '<text x="' + (x + c.l * sc / 2) + '" y="' + (y + 11.5) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#222420">' + c.rep + " " + A.fmt(c.l / 10, 0) + "</text>";
          x += (c.l + A.TRAIT_SCIE) * sc;
        });
      });
      h += "</svg><figcaption>" + E(M.court) + " : " + A.pluriel(pl.barres.length, "barre") + " (en gris : la chute)</figcaption></figure>";
    }
    return h;
  }
  // Les étapes d'un chantier : ce qui passe avant le débit, la préparation, puis le montage. Le guide complet suit les mêmes, dans le même ordre.
  function etapes(R) {
    var etapes = [{ titre: "Préparer les pièces", texte: R.debit.map(function (g) { var M = A.MAT[g.mat]; return g.rep + " : " + g.qte + " × " + g.noms.join(", ") + " (" + (M.type === "barre" ? A.cm(g.cotes[0]) + ", " + M.court : A.fmt(g.cotes[0] / 10) + " × " + A.fmt(g.cotes[1] / 10) + " cm, " + M.court) + ")"; }).join("\n") + (R.chutes.length ? "\nDans tes chutes : " + R.chutes.map(function (t) { return t.g.rep + (t.g.qte > 1 ? " (" + t.q + " sur " + t.g.qte + ")" : "") + " dans " + dimChute(t.r.l, t.r.w) + (t.r.ou ? ", " + t.r.ou : ""); }).join(" ; ") + "." : ""), astuce: "Écris la lettre de chaque pièce sur sa tranche." }];
    R.etapes.forEach(function (e) { etapes.push({ titre: e.titre, texte: e.texte, astuce: e.astuce || "", empreinte: A.empreinte(R, e.n) }); });
    // Le temps de l'atelier, réparti sur les étapes : le chantier affiche le même total (débit : un tiers).
    var total = Math.max(30, Math.round(R.temps / 5) * 5), reste = total;
    // Un meuble : chaque étape pèse ce qu'elle a de pièces, de tiroirs et de portes (les mêmes minutes que R.temps). Ailleurs, à parts égales.
    function poids(e) { if (!R.assemblage) return 1; var t = 30, vus = {}; R.pieces.forEach(function (q) { if (q.etape !== e.n) return; if (!q.groupe) t += /^(Porte|Abattant)/.test(q.nom) ? 28 : A.MAT[q.mat].type === "quinc" ? 0 : 8; else if (!vus[q.groupe]) { vus[q.groupe] = 1; t += 50; } }); return t; }
    var lourd = R.etapes.map(poids), somme = lourd.reduce(function (a, b) { return a + b; }, 0) || 1;
    etapes.forEach(function (e, i) {
      var t = i === etapes.length - 1 ? reste : Math.max(5, Math.round((i === 0 ? total / 3 : total * 2 / 3 * lourd[i - 1] / somme) / 5) * 5);
      t = Math.min(t, reste - 5 * (etapes.length - 1 - i)); reste -= t;
      e.duree = t < 60 ? t + " min" : Math.floor(t / 60) + " h" + (t % 60 ? " " + (t % 60 < 10 ? "0" : "") + (t % 60) : "");
    });
    return (R.avant || []).concat(etapes);   // ce qui passe avant le débit : la validation d'un car-port
  }

  // Le chapitre du guide complet qui montre une étape : par son titre, sinon par ses mots. Les tutoriels « Fabriquer un… » disent
  // « Débiter et plaquer » ou « Charpente » là où le guide dit « Préparer les pièces » ou « Poser les chevrons ». Le premier chapitre qui répond.
  var MOTS = [[/^(regl|debi|coup|trac|plaq|cote)/, /preparer les pieces/], [/^char/, /chevron/], [/^stru/, /cadre|poteaux/], [/^bard/, /dos et cotes/], [/^toit/, /toit|couvrir/], [/^(fini|prot)/, /poncer|en place/], [/^(inst|fixa)/, /installer$|en place|au mur/]];
  function chapitre(l, titre) {
    function plat(t) { return String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
    var t = plat(titre), noms = l.map(function (x) { return plat(x.titre); }), k = noms.indexOf(t); if (k >= 0) return k;
    var trouves = []; t.split(/[^a-z]+/).filter(function (m) { return m.length > 3 && !/^(pose|mont|mett|fair|avec|pour|dans|deux|piec)/.test(m); }).forEach(function (m) {
      var d = m.slice(0, 4), re = (MOTS.filter(function (x) { return x[0].test(m); })[0] || [])[1];
      noms.forEach(function (n, i) { if (re && re.test(n) || n.split(/[^a-z]+/).some(function (x) { return x.slice(0, 4) === d; })) trouves.push(i); });
    });
    return trouves.length ? Math.min.apply(null, trouves) : -1;
  }
  window.Notice = { chapitre: chapitre, cotesContour: cotesContour, piecesDuPanneau: piecesDuPanneau, formePiece: formePiece, tableDebit: tableDebit, listeOutils: listeOutils, qte: qte, nomAchat: nomAchat, prix: prix, montant: montant, nomPanneau: nomPanneau, dessinFeuille: dessinFeuille, planSvg: planSvg, etapes: etapes };
})();
