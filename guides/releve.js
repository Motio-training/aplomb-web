/*
 * Relevé d'une pièce sur photos : les calculs (releve.html s'occupe des écrans).
 * Tout se fait dans le téléphone : aucune photo n'est envoyée.
 *
 * Méthode (honnête) :
 *  - Un mur est un rectangle. Sur sa photo, on pointe ses 4 coins (sol gauche, sol droit, plafond droit, plafond gauche).
 *  - La perspective de ces 4 points donne la forme du rectangle (rapport longueur / hauteur) : méthode de Zhang et He
 *    (« Whiteboard scanning and image enhancement », 2007), avec la focale déduite de la perspective, ou lue dans la
 *    photo (EXIF), ou à défaut celle d'un téléphone courant.
 *  - Une photo ne donne pas l'échelle : il faut au moins une cote mesurée (hauteur sous plafond ou longueur d'un mur).
 *  - Portes, fenêtres et équipements pointés sur la photo sont ramenés sur le mur « à plat » (homographie).
 *  - Couleurs : moyenne robuste (on écarte les reflets et les ombres) ; matériaux : indices de couleur et de texture,
 *    proposés puis corrigés par l'utilisateur.
 * Précision attendue : quelques pour cent si la photo est prise face au mur, mur entier visible, coins bien pointés.
 */
(function () {
  // ------------------------------------------------------------ algèbre
  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function scal(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  // Résout A x = b (Gauss, pivot partiel).
  function resoudre(A, b) {
    var n = b.length, M = A.map(function (r, i) { return r.concat([b[i]]); });
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      var t = M[c]; M[c] = M[p]; M[p] = t;
      if (Math.abs(M[c][c]) < 1e-12) return null;
      for (var r2 = c + 1; r2 < n; r2++) { var f = M[r2][c] / M[c][c]; for (var k = c; k <= n; k++) M[r2][k] -= f * M[c][k]; }
    }
    var x = new Array(n);
    for (var i = n - 1; i >= 0; i--) { var s = M[i][n]; for (var j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
    return x;
  }
  // Homographie qui envoie les 4 points src sur les 4 points dst.
  function homographie(src, dst) {
    var A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var x = src[i][0], y = src[i][1], u = dst[i][0], v = dst[i][1];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    var h = resoudre(A, b); if (!h) return null;
    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  }
  function appliquer(H, p) { var w = H[6] * p[0] + H[7] * p[1] + H[8]; return [(H[0] * p[0] + H[1] * p[1] + H[2]) / w, (H[3] * p[0] + H[4] * p[1] + H[5]) / w]; }

  /*
   * Forme du mur : rapport longueur / hauteur, d'après ses 4 coins sur la photo.
   * coins : [sol gauche, sol droit, plafond droit, plafond gauche] en pixels ; W, H : taille de l'image ; f0 : focale connue (px) ou 0.
   */
  function forme(coins, W, H, f0) {
    var c = [W / 2, H / 2], m = function (q) { return [q[0] - c[0], c[1] - q[1], 1]; };
    var m1 = m(coins[0]), m2 = m(coins[1]), m4 = m(coins[2]), m3 = m(coins[3]);
    var k2 = scal(croix(m1, m4), m3) / scal(croix(m2, m4), m3), k3 = scal(croix(m1, m4), m2) / scal(croix(m3, m4), m2);
    var n2 = [k2 * m2[0] - m1[0], k2 * m2[1] - m1[1], k2 * m2[2] - m1[2]], n3 = [k3 * m3[0] - m1[0], k3 * m3[1] - m1[1], k3 * m3[2] - m1[2]];
    var defaut = f0 || 0.72 * Math.max(W, H), f = defaut, source = f0 ? "photo" : "téléphone courant";
    var dz = n2[2] * n3[2];
    if (Math.abs(dz) > 1e-9) {
      var f2 = -(n2[0] * n3[0] + n2[1] * n3[1]) / dz;
      // La perspective donne la focale si le mur est vu assez de biais dans les deux sens.
      if (f2 > 0 && Math.sqrt(f2) > 0.35 * Math.max(W, H) && Math.sqrt(f2) < 3 * Math.max(W, H) && !f0) { f = Math.sqrt(f2); source = "perspective"; }
    }
    var r = Math.sqrt((n2[0] * n2[0] + n2[1] * n2[1]) / (f * f) + n2[2] * n2[2]) / Math.sqrt((n3[0] * n3[0] + n3[1] * n3[1]) / (f * f) + n3[2] * n3[2]);
    // Biais du mur (degrés) : au-delà de 45°, la mesure devient fragile.
    var biais = Math.atan2(Math.abs(n2[2]) * f, Math.hypot(n2[0], n2[1])) * 180 / Math.PI;
    return { ratio: r, focale: f, source: source, biais: biais };
  }
  // Point de la photo -> position sur le mur à plat (cm : x depuis le coin gauche, z depuis le sol).
  function versMur(coins, L, Hc) {
    var H = homographie(coins, [[0, 0], [L, 0], [L, Hc], [0, Hc]]);
    return function (p) { return appliquer(H, p); };
  }
  function versPhoto(coins, L, Hc) {
    var H = homographie([[0, 0], [L, 0], [L, Hc], [0, Hc]], coins);
    return function (p) { return appliquer(H, p); };
  }

  // ------------------------------------------------------------ focale lue dans la photo (EXIF : focale équivalente 24 × 36)
  function focale35(buf) {
    try {
      var d = new DataView(buf), o = 2;
      if (d.getUint16(0) !== 0xFFD8) return 0;
      while (o < d.byteLength - 4) {
        var mk = d.getUint16(o), len = d.getUint16(o + 2);
        if (mk === 0xFFE1 && d.getUint32(o + 4) === 0x45786966) {
          var t = o + 10, le = d.getUint16(t) === 0x4949;
          var u16 = function (p) { return d.getUint16(p, le); }, u32 = function (p) { return d.getUint32(p, le); };
          var lire = function (ifd, tag) {
            var n = u16(t + ifd);
            for (var i = 0; i < n; i++) { var e = t + ifd + 2 + i * 12; if (u16(e) === tag) return { type: u16(e + 2), val: u16(e + 2) === 3 ? u16(e + 8) : u32(e + 8) }; }
            return null;
          };
          var ex = lire(u32(t + 4), 0x8769); if (!ex) return 0;
          var f = lire(ex.val, 0xA405); return f ? f.val : 0;
        }
        o += 2 + len;
      }
    } catch (e) { }
    return 0;
  }

  // ------------------------------------------------------------ couleurs et matières
  function rgbVersHsl(r, g, b) {
    var M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, h = 0, s = 0;
    if (M !== m) {
      var d = M - m; s = l > 0.5 ? d / (2 - M - m) : d / (M + m);
      h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
    }
    return [h, s, l];
  }
  function hex(c) { return "#" + c.map(function (v) { var x = Math.max(0, Math.min(255, Math.round(v * 255))).toString(16); return x.length < 2 ? "0" + x : x; }).join(""); }
  // Couleur propre d'une surface : on retire les pixels les plus clairs (reflets, soleil) et les plus sombres (ombres).
  function couleurRobuste(px) {
    if (!px.length) return null;
    var l = px.map(function (p) { return [0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2], p]; }).sort(function (a, b) { return a[0] - b[0]; });
    var a = Math.floor(l.length * 0.3), b = Math.ceil(l.length * 0.9), s = [0, 0, 0], n = 0;
    for (var i = a; i < b; i++) { var p = l[i][1]; s[0] += Math.pow(p[0], 2.2); s[1] += Math.pow(p[1], 2.2); s[2] += Math.pow(p[2], 2.2); n++; }
    return n ? [Math.pow(s[0] / n, 1 / 2.2), Math.pow(s[1] / n, 1 / 2.2), Math.pow(s[2] / n, 1 / 2.2)] : null;
  }
  // Mesures de texture sur une grille de luminance (g : tableau w × h).
  function texture(g, w, h) {
    var ex = 0, ey = 0, sxx = 0, syy = 0, sxy = 0, moy = 0, n = 0;
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
      var gx = g[y * w + x + 1] - g[y * w + x - 1], gy = g[(y + 1) * w + x] - g[(y - 1) * w + x];
      ex += Math.abs(gx); ey += Math.abs(gy); sxx += gx * gx; syy += gy * gy; sxy += gx * gy; moy += g[y * w + x]; n++;
    }
    moy /= Math.max(n, 1);
    var tr = sxx + syy, det = sxx * syy - sxy * sxy, l1 = tr / 2 + Math.sqrt(Math.max(0, tr * tr / 4 - det)), l2 = tr - l1;
    return {
      energie: (ex + ey) / Math.max(n, 1) / Math.max(moy, 0.05),          // relief du motif, indépendant de l'éclairage
      aniso: tr > 0 ? (l1 - l2) / tr : 0,                                    // 0 : pareil dans tous les sens ; 1 : rayures
      // sens des rayures : gradients surtout verticaux -> lignes horizontales sur la photo
      lignesHorizontales: ey > ex * 1.25, lignesVerticales: ex > ey * 1.25
    };
  }
  function stats(px) {
    var hs = px.map(function (p) { return rgbVersHsl(p[0], p[1], p[2]); });
    var s = 0, l = 0, cx = 0, cy = 0, vl = 0;
    hs.forEach(function (q) { s += q[1]; l += q[2]; cx += Math.cos(q[0] * Math.PI / 180) * q[1]; cy += Math.sin(q[0] * Math.PI / 180) * q[1]; });
    var n = Math.max(hs.length, 1); s /= n; l /= n;
    hs.forEach(function (q) { vl += (q[2] - l) * (q[2] - l); });
    var teinte = (Math.atan2(cy, cx) * 180 / Math.PI + 360) % 360;
    return { teinte: teinte, sat: s, lum: l, ecartLum: Math.sqrt(vl / n) };
  }
  var MURS = { peinture: "Peinture", papier: "Papier peint", enduit: "Enduit", pierre: "Pierre", brique: "Brique", bois: "Bois (lambris)" };
  var SOLS = { parquet: "Parquet", carrelage: "Carrelage", beton: "Béton ciré, chape", moquette: "Moquette", lino: "Sol vinyle, lino" };
  function devinerMur(st, tx) {
    var chaud = st.teinte < 40 || st.teinte > 345;
    if (chaud && st.sat > 0.28 && tx.energie > 0.35 && tx.lignesHorizontales) return ["brique", "probable"];
    if (st.teinte >= 18 && st.teinte <= 50 && st.sat > 0.25 && tx.aniso > 0.35) return ["bois", "probable"];
    if (tx.energie > 0.45 && st.sat < 0.3) return ["pierre", "possible"];
    if (tx.energie > 0.22 && st.ecartLum > 0.06) return ["papier", "possible"];
    if (tx.energie > 0.12) return ["enduit", "possible"];
    return ["peinture", "probable"];
  }
  function devinerSol(st, tx) {
    if (st.teinte >= 15 && st.teinte <= 50 && st.sat > 0.2 && tx.aniso > 0.18) return ["parquet", "probable"];
    if (tx.energie > 0.18 && tx.aniso < 0.3) return ["carrelage", "possible"];
    if (st.sat < 0.12 && tx.energie < 0.18) return ["beton", "possible"];
    if (tx.energie < 0.08) return [st.sat > 0.15 ? "moquette" : "lino", "possible"];
    return [st.teinte >= 15 && st.teinte <= 50 && st.sat > 0.2 ? "parquet" : "carrelage", "possible"];
  }

  /*
   * Analyse un mur photographié. img : HTMLImageElement ou canvas ; mur : { coins, elements } (pixels de l'image).
   * Rend { couleurMur, matiereMur, couleurSol, matiereSol, sensSol ("parallele"|"perpendiculaire"), couleurPlafond }.
   */
  function analyser(img, mur) {
    var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, k = Math.min(1, 640 / Math.max(W, H));
    var c = document.createElement("canvas"); c.width = Math.round(W * k); c.height = Math.round(H * k);
    var x = c.getContext("2d"); x.drawImage(img, 0, 0, c.width, c.height);
    var d = x.getImageData(0, 0, c.width, c.height).data;
    function px(X, Y) { X = Math.round(X * k); Y = Math.round(Y * k); if (X < 0 || Y < 0 || X >= c.width || Y >= c.height) return null; var i = (Y * c.width + X) * 4; return [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255]; }
    var r = {}, coins = mur.coins, toPhoto = versPhoto(coins, 1, 1), toMur = versMur(coins, 1, 1);
    // Le mur : grille dans le rectangle redressé, hors des ouvertures et des équipements.
    var trous = (mur.elements || []).filter(function (e) { return e.pts.length === 4; }).map(function (e) {
      var q = e.pts.map(toMur); return [Math.min.apply(null, q.map(function (a) { return a[0]; })) - 0.02, Math.max.apply(null, q.map(function (a) { return a[0]; })) + 0.02, Math.min.apply(null, q.map(function (a) { return a[1]; })) - 0.02, Math.max.apply(null, q.map(function (a) { return a[1]; })) + 0.02];
    });
    var pm = [], G = 48, g = new Float32Array(G * G);
    for (var j = 0; j < G; j++) for (var i = 0; i < G; i++) {
      var u = 0.06 + 0.88 * i / (G - 1), v = 0.12 + 0.76 * j / (G - 1), q = toPhoto([u, v]), p = px(q[0], q[1]);
      g[j * G + i] = p ? 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2] : 0;
      if (p && !trous.some(function (t) { return u > t[0] && u < t[1] && v > t[2] && v < t[3]; })) pm.push(p);
    }
    var cm = couleurRobuste(pm);
    if (cm) { r.couleurMur = hex(cm); var gm = devinerMur(stats(pm), texture(g, G, G)); r.matiereMur = gm[0]; r.sureteMur = gm[1]; }
    // Le sol : la bande de photo sous le pied du mur.
    var bas = Math.max(coins[0][1], coins[1][1]), ps = [], hS = Math.floor((H - bas) * 0.9);
    if (hS > H * 0.06) {
      var gw = 64, gh = 32, gs = new Float32Array(gw * gh), x0 = Math.min(coins[0][0], coins[1][0]), x1 = Math.max(coins[0][0], coins[1][0]);
      for (var jj = 0; jj < gh; jj++) for (var ii = 0; ii < gw; ii++) {
        var X = x0 + (x1 - x0) * (0.1 + 0.8 * ii / (gw - 1)), Y = bas + 8 + (hS - 8) * jj / (gh - 1), ps1 = px(X, Y);
        gs[jj * gw + ii] = ps1 ? 0.2126 * ps1[0] + 0.7152 * ps1[1] + 0.0722 * ps1[2] : 0;
        if (ps1) ps.push(ps1);
      }
      var cs = couleurRobuste(ps);
      if (cs) {
        var ts = texture(gs, gw, gh), gsol = devinerSol(stats(ps), ts);
        r.couleurSol = hex(cs); r.matiereSol = gsol[0]; r.sureteSol = gsol[1];
        // Lames vues en perspective : lignes horizontales sur la photo -> lames parallèles au mur.
        if (ts.aniso > 0.15) r.sensSol = ts.lignesHorizontales ? "parallele" : ts.lignesVerticales ? "perpendiculaire" : null;
      }
    }
    // Le plafond : au-dessus du haut du mur.
    var haut = Math.min(coins[2][1], coins[3][1]), pp = [];
    if (haut > H * 0.06) {
      for (var a = 0; a < 20; a++) for (var b = 0; b < 8; b++) { var p2 = px(coins[3][0] + (coins[2][0] - coins[3][0]) * (0.1 + 0.8 * a / 19), haut * (0.15 + 0.7 * b / 7)); if (p2) pp.push(p2); }
      var cp = couleurRobuste(pp); if (cp) r.couleurPlafond = hex(cp);
    }
    return r;
  }

  /*
   * Les longueurs des murs. murs : [{ ratio, mesure (cm ou null) }] ; hauteur : { v, mesuree } ; forme : "rect" | "L".
   * Rend { hauteur: {v, origine}, longueurs: [{v, origine}], coins: [{x,y}], ecarts: [texte], erreur }.
   */
  function dimensions(murs, hauteur, formeP) {
    var Hc = hauteur && hauteur.mesuree && hauteur.v > 150 ? hauteur.v : 0, origH = Hc ? "mesuree" : "estimee";
    if (!Hc) {   // l'échelle vient d'un mur mesuré qui a sa photo
      var ref = murs.filter(function (m) { return m.mesure > 30 && m.ratio; })[0];
      if (!ref) return { erreur: "Il faut au moins une cote mesurée au mètre : la hauteur sous plafond, ou la longueur d'un mur photographié." };
      Hc = ref.mesure / ref.ratio;
    }
    var Ls = murs.map(function (m) {
      if (m.mesure > 30) return { v: m.mesure, origine: "mesuree" };
      if (m.ratio) return { v: Hc * m.ratio, origine: "estimee" };
      return null;
    });
    var ecarts = [];
    function moyenne(a, b, nom) {   // deux valeurs de la même longueur : la mesurée l'emporte, sinon la moyenne
      if (!a && !b) return null; if (!a) return { v: b.v, origine: b.origine }; if (!b) return { v: a.v, origine: a.origine };
      var e = Math.abs(a.v - b.v) / Math.max(a.v, b.v);
      if (a.origine === "mesuree" && b.origine !== "mesuree") return { v: a.v, origine: "mesuree" };
      if (b.origine === "mesuree" && a.origine !== "mesuree") return { v: b.v, origine: "mesuree" };
      ecarts.push(nom + " : " + Math.round(a.v) + " et " + Math.round(b.v) + " cm (écart " + Math.round(e * 100) + " %)" + (e > 0.06 ? ", vérifie au mètre" : ""));
      return { v: (a.v + b.v) / 2, origine: a.origine === "mesuree" ? "mesuree" : "estimee" };
    }
    function somme(a, b) { return a && b ? { v: a.v + b.v, origine: a.origine === "mesuree" && b.origine === "mesuree" ? "mesuree" : "estimee" } : null; }
    var coins, longueurs;
    if (formeP === "L") {
      var X = moyenne(Ls[0], somme(Ls[2], Ls[4]), "Murs A et C + E"), Y = moyenne(Ls[5], somme(Ls[1], Ls[3]), "Murs F et B + D");
      if (!X || !Y) return { erreur: "Il manque des murs pour fermer la pièce en L : photographie ou mesure au moins A, B, C et F." };
      var c = Ls[2] && Ls[4] ? Ls[2].v / (Ls[2].v + Ls[4].v) * X.v : Ls[2] ? Ls[2].v : X.v - Ls[4].v;
      var b = Ls[1] && Ls[3] ? Ls[1].v / (Ls[1].v + Ls[3].v) * Y.v : Ls[1] ? Ls[1].v : Y.v - Ls[3].v;
      if (!(c > 20 && c < X.v - 20 && b > 20 && b < Y.v - 20)) return { erreur: "Les longueurs ne forment pas une pièce en L : vérifie l'ordre des murs et les coins pointés." };
      coins = [[0, 0], [X.v, 0], [X.v, b], [X.v - c, b], [X.v - c, Y.v], [0, Y.v]];
      longueurs = [X, Ls[1] || { v: b, origine: "estimee" }, Ls[2] || { v: c, origine: "estimee" }, Ls[3] || { v: Y.v - b, origine: "estimee" }, Ls[4] || { v: X.v - c, origine: "estimee" }, Y];
    } else {
      var A = moyenne(Ls[0], Ls[2], "Murs A et C"), B = moyenne(Ls[1], Ls[3], "Murs B et D");
      if (!A || !B) return { erreur: "Il manque des murs : photographie ou mesure au moins deux murs voisins (A et B, par exemple)." };
      coins = [[0, 0], [A.v, 0], [A.v, B.v], [0, B.v]];
      longueurs = [A, B, A, B];
    }
    return {
      hauteur: { v: Math.round(Hc), origine: origH },
      longueurs: longueurs.map(function (x) { return { v: Math.round(x.v), origine: x.origine }; }),
      coins: coins.map(function (q) { return { x: Math.round(q[0]), y: Math.round(q[1]) }; }),
      ecarts: ecarts
    };
  }

  window.Releve = { forme: forme, versMur: versMur, versPhoto: versPhoto, homographie: homographie, appliquer: appliquer, focale35: focale35,
    analyser: analyser, dimensions: dimensions, couleurRobuste: couleurRobuste, MURS: MURS, SOLS: SOLS, hex: hex };
})();
