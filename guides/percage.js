// Le plan de perçage, planche par planche : la planche en grand, un trait par chaque trou, et les distances rangées sur les bords.
// Toutes les distances partent du même coin (le point jaune). Elles s'écartent d'elles-mêmes : deux chiffres ne se touchent jamais.
(function () {
  "use strict";
  var F = window.Fabrication, G = F.geometrie, fmt = G.fmt;
  function E(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var TAILLE = 10.5, PAS = 14.5, COUDE = 17, ENCRE = "#16182B", LIGNE = "#8FA6BC";
  var LE_CHANT = { avant: "chant avant", "arrière": "chant arrière", haut: "chant du haut", bas: "chant du bas", gauche: "chant de gauche", droite: "chant de droite" };
  function large(t, fs) { return String(t).length * (fs || TAILLE) * 0.62; }
  function n1(x) { return (Math.round(x * 10) / 10).toString(); }

  // Des repères p (croissants) écartés d'au moins « pas », au plus près de leur vraie place, entre lo et hi quand ils y tiennent.
  function ecarter(p, pas, lo, hi) {
    var n = p.length, tout = (n - 1) * pas, blocs = [], q = [];
    if (hi - lo < tout) { var m = (lo + hi) / 2; lo = m - tout / 2; hi = m + tout / 2; }
    p.forEach(function (v, i) {
      blocs.push([v - i * pas, 1]);
      while (blocs.length > 1 && blocs[blocs.length - 2][0] > blocs[blocs.length - 1][0]) { var b = blocs.pop(), a = blocs.pop(); blocs.push([(a[0] * a[1] + b[0] * b[1]) / (a[1] + b[1]), a[1] + b[1]]); }
    });
    blocs.forEach(function (b) { for (var k = 0; k < b[1]; k++) q.push(Math.max(lo, Math.min(hi - tout, b[0])) + q.length * pas); });
    return q;
  }

  // ------------------------------------------------------------ les sortes de trous : un signe chacune, pour ne rien écrire sur la planche
  var VIDES = ["rond", "carre", "losange", "triangle", "croix"], PLEINS = ["rond", "carre", "losange", "triangle"];
  function sortes(trous) {
    var l = [], vides = 0, pleins = 0;
    trous.forEach(function (t) {
      var c = [t.nom, t.d, t.prof, t.long || 0].join("|"), s = l.filter(function (x) { return x.cle === c; })[0];
      if (!s) {
        s = { cle: c, n: 0, t: t }; l.push(s);
        if (t.long) s.barre = t.quoi === "poche" ? "#C0392B" : "#2E6DB4";
        else if (t.prof === "trav") { s.plein = true; s.signe = PLEINS[pleins++ % PLEINS.length]; }
        else s.signe = VIDES[vides++ % VIDES.length];
      }
      s.n++; t.sorte = s;
    });
    return l;
  }
  function signe(s, x, y, r) {
    var deb = 'fill="' + (s.plein ? ENCRE : "#fff") + '" stroke="' + ENCRE + '" stroke-width="1.3"';
    if (s.signe === "carre") return '<rect x="' + n1(x - r * 0.9) + '" y="' + n1(y - r * 0.9) + '" width="' + n1(r * 1.8) + '" height="' + n1(r * 1.8) + '" ' + deb + "/>";
    if (s.signe === "losange") return '<path d="M' + n1(x) + " " + n1(y - r * 1.25) + "L" + n1(x + r * 1.25) + " " + n1(y) + "L" + n1(x) + " " + n1(y + r * 1.25) + "L" + n1(x - r * 1.25) + " " + n1(y) + 'Z" ' + deb + "/>";
    if (s.signe === "triangle") return '<path d="M' + n1(x) + " " + n1(y - r * 1.2) + "L" + n1(x + r * 1.15) + " " + n1(y + r * 0.85) + "L" + n1(x - r * 1.15) + " " + n1(y + r * 0.85) + 'Z" ' + deb + "/>";
    if (s.signe === "croix") return '<path d="M' + n1(x - r) + " " + n1(y - r) + "L" + n1(x + r) + " " + n1(y + r) + "M" + n1(x - r) + " " + n1(y + r) + "L" + n1(x + r) + " " + n1(y - r) + '" fill="none" stroke="' + ENCRE + '" stroke-width="1.6"/>';
    return '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '" ' + deb + "/>";
  }
  function barre(s, x, y, dx, dy, l, k) { return '<line x1="' + n1(x - dx * l) + '" y1="' + n1(y - dy * l) + '" x2="' + n1(x + dx * l) + '" y2="' + n1(y + dy * l) + '" stroke="' + s.barre + '" stroke-width="' + n1(Math.max(3, s.t.d * k)) + '" stroke-linecap="round"/>' + '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="1.5" fill="#fff"/>'; }
  function legende(l) {
    return '<ul class="legende-trous">' + l.map(function (s) {
      var t = s.t, nom = t.nom.replace(/ \((face|chant)\)$/, "").replace(/ dans le chant$/, "").replace(/(Ø|n°|sur) (?=[\d])/g, "$1\u00a0").replace(/(\d) mm/g, "$1\u00a0mm");
      return '<li><svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true">' + (s.barre ? '<line x1="3" y1="9" x2="15" y2="9" stroke="' + s.barre + '" stroke-width="4" stroke-linecap="round"/>' : signe(s, 9, 9, 5)) + "</svg><span><b>" + s.n + " ×</b> " + E(nom) +
        (/Ø/.test(nom) || t.long ? "" : ", Ø\u00a0" + fmt(t.d) + "\u00a0mm") + (t.prof === "trav" ? /travers/.test(nom) ? "" : ", de part en part" : t.prof === "gabarit" ? "" : ", profondeur\u00a0" + fmt(t.prof) + "\u00a0mm") + "</span></li>";
    }).join("") + "</ul>" + (l.some(function (s) { return s.t.quoi === "lamelle"; }) ? '<p class="note">Pour une rainure, la distance donne son milieu.</p>' : l.some(function (s) { return s.t.quoi === "poche"; }) ? '<p class="note">Pour une poche, la distance donne le bout le plus loin du chant.</p>' : "");
  }
  // Les distances différentes, dans l'ordre, chacune avec ses trous.
  function lignes(trous, dist) {
    var par = {}; trous.forEach(function (t) { var d = dist(t), c = fmt(d); (par[c] = par[c] || { mot: c, d: d, trous: [] }).trous.push(t); });
    return Object.keys(par).map(function (c) { return par[c]; }).sort(function (a, b) { return a.d - b.d; });
  }

  // ------------------------------------------------------------ une face de la planche
  function preparer(q) {
    var b = G.bornes(q.pts);
    return { b: b, l: b[2] - b[0], h: b[3] - b[1], noms: q.pts.map(function (a, i) { return G.nomDirection(G.normaleArete(q, i)); }) };
  }
  function face(q, f, centre, P, dit) {
    var miroir = f === "A", b = P.b, l = P.l, h = P.h;   // la face A se regarde depuis l'autre côté : la vue est retournée
    var trous = q.trous.filter(function (t) { return t.face === f; }).map(function (t) { return Object.assign({}, t); }); if (!trous.length) return "";
    // La planche vue de face, le haut en haut ; puis tournée d'un quart ou d'un demi-tour (jamais retournée).
    function plat(s, t) { return [miroir ? b[2] - s : s - b[0], b[3] - t]; }
    function tourner(p, r) { return r === 1 ? [h - p[1], p[0]] : r === 2 ? [l - p[0], h - p[1]] : r === 3 ? [p[1], l - p[0]] : p; }
    function sens(v, r) { return r === 1 ? [-v[1], v[0]] : r === 2 ? [-v[0], -v[1]] : r === 3 ? [v[1], -v[0]] : v; }
    var arr = q.pts.map(function (p) { return plat(p[0], p[1]); }), nor = q.pts.map(function (p, i) { var n = G.normale2(q.pts, i); return [miroir ? -n[0] : n[0], -n[1]]; });
    function etude(r) {
      var W = r % 2 ? h : l, H = r % 2 ? l : h, pts = arr.map(function (p) { return tourner(p, r); }), ns = nor.map(function (n) { return sens(n, r); });
      // Le nom de chaque côté du dessin, et les bords qui le longent vraiment.
      function cote(dx, dy) {
        var nom = "", v = -2, touche = false;
        pts.forEach(function (a, i) {
          var c = pts[(i + 1) % pts.length], s = ns[i][0] * dx + ns[i][1] * dy, bord = dx ? (dx > 0 ? W : 0) : (dy > 0 ? H : 0), k = dx ? 0 : 1, la = Math.abs(a[k] - bord) < 0.6 && Math.abs(c[k] - bord) < 0.6;
          if (la && !touche) { touche = true; v = -2; }
          if ((la || !touche) && s > v) { v = s; nom = P.noms[i]; }
        });
        return { nom: nom, touche: touche };
      }
      var C = { g: cote(-1, 0), d: cote(1, 0), h: cote(0, -1), b: cote(0, 1) }, coin = null;
      [["g", "b"], ["g", "h"], ["d", "b"], ["d", "h"]].forEach(function (c, rang) {
        var x = c[0] === "g" ? 0 : W, y = c[1] === "h" ? 0 : H, sommet = pts.some(function (p) { return Math.abs(p[0] - x) < 0.6 && Math.abs(p[1] - y) < 0.6; });
        var note = (sommet && C[c[0]].touche && C[c[1]].touche ? 100 : 0) + [C[c[0]].nom, C[c[1]].nom].reduce(function (s, n) { return s + (n === "avant" || n === "bas" ? 20 : n === "gauche" ? 10 : 0); }, 0) - rang;
        if (!coin || note > coin.note) coin = { x: c[0], y: c[1], note: note };
      });
      return { r: r, W: W, H: H, pts: pts, C: C, coin: coin, k: Math.min(0.9, 236 / W, 500 / H) };
    }
    var vues = [0, 1, 2, 3].map(etude), pose = vues.filter(function (x) { return x.C.h.nom === "haut"; })[0] || vues[0], droit = pose.k, v = vues.map(function (x) {
      // Debout si elle y gagne en taille ; puis le haut du meuble en haut, et le coin de départ en bas à gauche.
      return { x: x, note: (x.k > droit * 1.35 ? 100 : (x.r - pose.r) % 2 ? -100 : 0) + (x.C.h.nom === "haut" ? 30 : x.C.b.nom === "haut" ? -30 : 0) + (x.coin.x === "g" ? 4 : 0) + (x.coin.y === "b" ? 5 : 0) - x.r * 0.1 };
    }).sort(function (a, c) { return c.note - a.note; })[0].x;
    var k = v.k, aG = v.coin.x === "g", aB = v.coin.y === "b";
    trous.forEach(function (t) { var p = tourner(plat(t.s, t.t), v.r); t.x = p[0]; t.y = p[1]; if (t.long) { var d = sens([(miroir ? -1 : 1) * (t.du || 0), -(t.dv || 0)], v.r), n = Math.hypot(d[0], d[1]) || 1; t.dx = d[0] / n; t.dy = d[1] / n; } });
    var ly = lignes(trous, function (t) { return aB ? v.H - t.y : t.y; }), lx = lignes(trous, function (t) { return aG ? t.x : v.W - t.x; });
    // Assez haut pour que les distances tiennent le long de la planche.
    k = Math.max(k, Math.min(0.9, 236 / v.W, ((ly.length - 1) * PAS - 16) / v.H));
    var W = v.W * k, H = v.H * k, lt = Math.max.apply(null, ly.concat(lx).map(function (x) { return large(x.mot); })), h = "", boites = [[0, 0, W, H]];
    function X(x) { return x * k; }
    function texte(x, y, t, o) {   // (x, y) : le milieu du mot
      var w = large(t, o.fs), d = o.debout, e = o.fs || TAILLE; boites.push(d ? [x - e * 0.6, y - w / 2, x + e * 0.6, y + w / 2] : [x - w / 2, y - e * 0.6, x + w / 2, y + e * 0.6]);
      return '<text' + (d ? ' transform="translate(' + n1(x + e * 0.35) + " " + n1(y) + ') rotate(-90)"' : ' x="' + n1(x) + '" y="' + n1(y + e * 0.35) + '"') + ' text-anchor="middle" font-size="' + e + '" font-weight="' + (o.gras || 600) + '" fill="' + (o.c || ENCRE) + '">' + E(t) + "</text>";
    }
    h += '<polygon points="' + v.pts.map(function (p) { return n1(X(p[0])) + "," + n1(X(p[1])); }).join(" ") + '" fill="#F3E9D0" stroke="' + ENCRE + '" stroke-width="1.3"/>';
    // Le quadrillage : chaque trait part du bord où la distance est notée et va jusqu'au dernier trou qu'il touche.
    var x0 = aG ? 0 : W, y0 = aB ? H : 0, sx = aG ? -1 : 1, sy = aB ? 1 : -1;
    var qy = ecarter(ly.map(function (o) { return aB ? -X(v.H - o.d) : X(o.d); }), PAS, aB ? -H - 8 : -8, aB ? 8 : H + 8).map(function (y) { return aB ? -y : y; });
    ly.forEach(function (o, i) {
      var y = X(aB ? v.H - o.d : o.d), fin = o.trous.reduce(function (m, t) { return aG ? Math.max(m, t.x) : Math.min(m, t.x); }, aG ? 0 : v.W);
      h += '<path d="M' + n1(X(fin)) + " " + n1(y) + "H" + n1(x0 + sx * 4) + "L" + n1(x0 + sx * (COUDE - 3)) + " " + n1(qy[i]) + "h" + n1(sx * 3) + '" fill="none" stroke="' + LIGNE + '" stroke-width=".8"/>';
    });
    var qx = ecarter(lx.map(function (o) { return aG ? X(o.d) : -X(v.W - o.d); }), PAS, aG ? -8 : -W - 8, aG ? W + 8 : 8).map(function (x) { return aG ? x : -x; });
    lx.forEach(function (o, i) {
      var x = X(aG ? o.d : v.W - o.d), fin = o.trous.reduce(function (m, t) { return aB ? Math.min(m, t.y) : Math.max(m, t.y); }, aB ? v.H : 0);
      h += '<path d="M' + n1(x) + " " + n1(X(fin)) + "V" + n1(y0 + sy * 4) + "L" + n1(qx[i]) + " " + n1(y0 + sy * (COUDE - 3)) + "v" + n1(sy * 3) + '" fill="none" stroke="' + LIGNE + '" stroke-width=".8"/>';
    });
    var ls = sortes(trous);
    trous.forEach(function (t) { if (!t.long && t.d / 2 * k > 5) h += '<circle cx="' + n1(X(t.x)) + '" cy="' + n1(X(t.y)) + '" r="' + n1(t.d / 2 * k) + '" fill="#fff" fill-opacity=".7" stroke="' + ENCRE + '" stroke-width="1"/>'; });
    trous.forEach(function (t) {
      if (t.long && t.quoi === "poche") h += '<line x1="' + n1(X(t.x)) + '" y1="' + n1(X(t.y)) + '" x2="' + n1(X(t.x + t.dx * t.long)) + '" y2="' + n1(X(t.y + t.dy * t.long)) + '" stroke="' + t.sorte.barre + '" stroke-width="' + n1(Math.max(3, t.d * k)) + '" stroke-linecap="round"/><circle cx="' + n1(X(t.x)) + '" cy="' + n1(X(t.y)) + '" r="1.5" fill="#fff"/>';
      else if (t.long) h += barre(t.sorte, X(t.x), X(t.y), t.dx, t.dy, t.long / 2 * k, k);
      else h += signe(t.sorte, X(t.x), X(t.y), 3.1);
    });
    ly.forEach(function (o, i) { var w = large(o.mot); h += texte(x0 + sx * (COUDE + 2 + w / 2), qy[i], o.mot, {}); });
    lx.forEach(function (o, i) { var w = large(o.mot); h += texte(qx[i], y0 + sy * (COUDE + 2 + w / 2), o.mot, { debout: true }); });
    // Les chants : du côté des distances, leur nom ; en face, leur nom et la longueur de la planche.
    var or = { c: "#7A5C08", gras: 700, fs: 10 }, debout = { c: "#7A5C08", gras: 700, fs: 10, debout: true };
    var lo = COUDE + 2 + lt + 10, bh = Math.max.apply(null, boites.map(function (z) { return z[3]; })), hh = Math.min.apply(null, boites.map(function (z) { return z[1]; }));
    function nom(c) { var s = v.C[c].nom; return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Bord"; }
    h += texte(aG ? -lo : W + lo, H / 2, nom(aG ? "g" : "d"), debout) + texte(aG ? W + 12 : -12, H / 2, nom(aG ? "d" : "g") + " · " + fmt(v.H) + " mm", debout);
    h += texte(W / 2, aB ? Math.max(bh + 9, H + lo) : Math.min(hh - 9, -lo), nom(aB ? "b" : "h"), or) + texte(W / 2, aB ? Math.min(hh - 9, -12) : Math.max(bh + 9, H + 12), nom(aB ? "h" : "b") + " · " + fmt(v.W) + " mm", or);
    h += '<circle cx="' + x0 + '" cy="' + n1(y0) + '" r="4.5" fill="#FFC93C" stroke="' + ENCRE + '" stroke-width="1.2"/>';
    var z = boites.reduce(function (m, c) { return [Math.min(m[0], c[0]), Math.min(m[1], c[1]), Math.max(m[2], c[2]), Math.max(m[3], c[3])]; }, [0, 0, 0, 0]), lw = z[2] - z[0] + 8, lh = z[3] - z[1] + 8;
    var titre = G.nomFace(q, f, centre), biais = v.coin.note < 90, duC = function (c) { return LE_CHANT[v.C[c].nom] || "bord"; };
    ly.forEach(function (o) { o.trous.forEach(function (t) { t.dy0 = o.mot; }); }); lx.forEach(function (o) { o.trous.forEach(function (t) { t.dx0 = o.mot; }); });
    trous.slice().sort(function (a, c) { return (aB ? c.y - a.y : a.y - c.y) || (aG ? a.x - c.x : c.x - a.x); }).forEach(function (t) { dit.push({ t: t, ou: titre + " : " + t.dy0 + " mm du " + duC(v.coin.y) + ", " + t.dx0 + " mm du " + duC(v.coin.x) }); });
    return '<figure class="plan-percage"><figcaption><b>' + E(titre.charAt(0).toUpperCase() + titre.slice(1)) + "</b></figcaption>" +
      '<svg role="img" aria-label="Plan de perçage, ' + E(titre) + '" viewBox="' + n1(z[0] - 4) + " " + n1(z[1] - 4) + " " + n1(lw) + " " + n1(lh) + '" width="' + Math.round(lw) + '" xmlns="http://www.w3.org/2000/svg">' + h + "</svg>" + legende(ls) +
      (biais ? '<p class="note">Mesure sur le rectangle de départ, avant de couper les bords en biais : le coin du point n\'existe plus après.</p>' : "") + "</figure>";
  }

  // ------------------------------------------------------------ les chants percés : une bande par chant, vue de face
  function chants(q, P, centre, dit) {
    var par = {}, n = q.pts.length, h = "", groupes = [];
    q.trous.forEach(function (t) { if (t.face === "chant") (par[t.arete] = par[t.arete] || []).push(Object.assign({}, t)); });
    Object.keys(par).forEach(function (a) {
      var l = par[a], i = +a, pa = P.noms[(i + n - 1) % n], pb = P.noms[(i + 1) % n], fort = function (x) { return x === "avant" || x === "bas" ? 2 : x === "gauche" ? 1 : 0; };
      var dB = fort(pb) > fort(pa), L = l[0].longArete, de = dB ? pb : pa, vers = dB ? pa : pb;
      l.forEach(function (t) { t.pos = dB ? L - t.s : t.s; });
      l.sort(function (x, y) { return x.pos - y.pos; });
      l.forEach(function (t) { dit.push({ t: t, ou: (LE_CHANT[P.noms[i]] || "bord en biais") + " : " + fmt(t.pos) + " mm du " + (LE_CHANT[de] || "bout") }); });
      var cle = de + Math.round(L) + l.map(function (t) { return fmt(t.pos) + t.nom + fmt(t.t); }).join(";"), g = groupes.filter(function (x) { return x.cle === cle; })[0];
      if (g) g.noms.push(P.noms[i]); else groupes.push({ cle: cle, noms: [P.noms[i]], l: l, L: L, de: de, vers: vers });
    });
    groupes.forEach(function (g) {
      var ls = sortes(g.l), li = lignes(g.l, function (t) { return t.pos; }), k = Math.min(1, 290 / g.L), EP = 24, W = g.L * k, s = "";
      if (W < 130) { k = 130 / g.L; W = 130; }
      var q1 = ecarter(li.map(function (o) { return o.d * k; }), PAS, -4, W + 4), lt = Math.max.apply(null, li.map(function (o) { return large(o.mot); })), gx = Math.min(0, q1[0]) - 8, dx = Math.max(W, q1[q1.length - 1]) + 8;
      var mg = large(g.de, 10), md = large(g.vers, 10); if (mg + md + 12 > W) dx = Math.max(dx, mg + md + 20);
      s += '<rect x="0" y="0" width="' + n1(W) + '" height="' + EP + '" fill="#F3E9D0" stroke="' + ENCRE + '" stroke-width="1.3"/>';
      li.forEach(function (o, i) { var x = o.d * k; s += '<path d="M' + n1(x) + " 0V" + (EP + 4) + "L" + n1(q1[i]) + " " + (EP + COUDE - 3) + 'v3" fill="none" stroke="' + LIGNE + '" stroke-width=".8"/>'; });
      g.l.forEach(function (t) { var x = t.pos * k, y = EP - t.t / q.ep * EP; s += t.long ? barre(t.sorte, x, y, 1, 0, t.long / 2 * k, k) : signe(t.sorte, x, y, 3.4); });
      li.forEach(function (o, i) { var w = large(o.mot); s += '<text transform="translate(' + n1(q1[i] + TAILLE * 0.35) + " " + n1(EP + COUDE + 2 + w / 2) + ') rotate(-90)" text-anchor="middle" font-size="' + TAILLE + '" font-weight="600" fill="' + ENCRE + '">' + E(o.mot) + "</text>"; });
      s += '<text x="0" y="-9" font-size="10" font-weight="700" fill="#7A5C08">' + E(g.de) + '</text><text x="' + n1(Math.max(W, mg + md + 12)) + '" y="-9" text-anchor="end" font-size="10" font-weight="700" fill="#7A5C08">' + E(g.vers) + "</text>";
      s += '<circle cx="0" cy="' + EP + '" r="4.5" fill="#FFC93C" stroke="' + ENCRE + '" stroke-width="1.2"/>';
      var noms = g.noms.map(function (x) { return LE_CHANT[x] || "bord en biais"; }), titre = noms.map(function (x, i) { return i ? x.replace(/^chant /, "") : x; }).join(" et ").replace(/^chant(?=.* et )/, "chants"), ecarte = g.l.some(function (t) { return Math.abs(t.t - q.ep / 2) > 0.6; });
      h += '<figure class="plan-percage chant-perce"><figcaption><b>' + E(titre.charAt(0).toUpperCase() + titre.slice(1)) + "</b> · " + fmt(g.L) + " mm de long</figcaption>" +
        '<svg role="img" aria-label="' + E(titre) + ', les trous" viewBox="' + n1(gx) + " -20 " + n1(dx - gx) + " " + n1(EP + COUDE + lt + 28) + '" width="' + Math.round(dx - gx) + '" xmlns="http://www.w3.org/2000/svg">' + s + "</svg>" + legende(ls) +
        '<p class="note">' + (ecarte ? "Dans l'épaisseur, à " + fmt(g.l[0].t) + " mm de la " + E(G.nomFace(q, "A", centre)) + "." : "Au milieu de l'épaisseur, à " + fmt(q.ep / 2) + " mm de chaque face.") + "</p></figure>";
    });
    return h;
  }

  function liste(l) {
    return '<details class="liste-trous"><summary>La liste des trous (' + l.length + ')</summary><table class="trous"><tr><th>Trou</th><th>Où</th><th>Ø</th><th>Prof.</th></tr>' + l.map(function (x) {
      var t = x.t, ou = x.ou.charAt(0).toUpperCase() + x.ou.slice(1);
      return "<tr><td>" + E(t.nom.replace(/ \((face|chant)\)$/, "").replace(/ dans le chant$/, "")) + "</td><td>" + E(ou) + "</td><td>" + fmt(t.d) + "</td><td>" + (t.prof === "trav" ? "traversant" : t.prof === "gabarit" ? "gabarit" : fmt(t.prof)) + "</td></tr>";
    }).join("") + "</table></details>";
  }

  // Les plans d'une pièce : une vue par face percée, puis ses chants.
  function plan(q0, R) {
    var q = q0.plaque || q0; if (!q.trous || !q.trous.length) return "";
    var centre = [R.dims[0] / 2, (R.dims[1] || 300) / 2, R.dims[2] / 2], P = preparer(q), dit = [];
    return face(q, "B", centre, P, dit) + face(q, "A", centre, P, dit) + chants(q, P, centre, dit) + liste(dit);
  }
  // Les pièces percées, chacune une fois : les jumelles percées pareil sont comptées ensemble.
  function pieces(R) {
    var vus = {}, l = [];
    R.pieces.forEach(function (q) {
      if (!q.trous || !q.trous.length) return;
      var sig = q.rep + "|" + q.trous.map(function (t) { return t.face + Math.round(t.s) + "," + Math.round(t.t) + t.d; }).sort().join(";");
      if (vus[sig]) { vus[sig].n++; return; }
      l.push(vus[sig] = { q: q, n: 1 });
    });
    return l.sort(function (a, b) { return String(a.q.rep).localeCompare(String(b.q.rep), "fr", { numeric: true }); });
  }
  function dimensions(q) { var c = window.Atelier.cotes(q); return fmt(c[0] / 10) + " × " + fmt(c[1] / 10) + " cm"; }
  function plans(R, ouvert) {
    return pieces(R).map(function (v) {
      var q = v.q, n = q.trous.length;
      return '<details class="piece-plan"' + (ouvert ? " open" : "") + '><summary><span class="pastille">' + E(q.rep || "?") + "</span> " + E(q.nom) + (v.n > 1 ? " × " + v.n : "") + " <small>" + dimensions(q) + " · " + n + " perçage" + (n > 1 ? "s" : "") + "</small></summary>" + plan(q, R) + "</details>";
    }).join("");
  }

  window.Percage = { plan: plan, plans: plans, pieces: pieces, dimensions: dimensions, ecarter: ecarter };
})();
