// « Chez toi » : le guide se recalcule avec le logement saisi (logement.html) : plan de la pièce, quantités,
// colonne « Chez toi » du tableau « Adapter à ton cas », quantités des cartes du matériel, avertissements avant de percer.
"use strict";
(function () {
  var L = window.Logement;
  if (!L) return;
  var slug = window.CHEZTOI_SLUG || (location.pathname.split("/").pop() || "").replace(/\.html$/, "");
  var fmt = L.fmt, m = L.m;

  // ------------------------------------------------------------ outils de calcul
  // « 1 prise », « 3 prises » : l'accord se fait ici, jamais « prise(s) ».
  function motAccorde(n, un, plusieurs) { return n > 1 ? plusieurs || un + "s" : un; }
  function accord(n, un, plusieurs) { return n + " " + motAccorde(n, un, plusieurs); }
  function sup(x, pas) { pas = pas || 1; return Math.ceil(x / pas - 1e-9) * pas; }
  function litres(l) { return l <= 0 ? "0 L" : fmt(sup(l, 0.5), 1) + " L"; }
  // Les pots du commerce : la combinaison la plus juste en 10, 5, 2,5 et 1 L.
  function pots(l) {
    var t = [10, 5, 2.5, 1], meilleur = null;
    for (var a = 0; a <= 4; a++) for (var b = 0; b <= 2; b++) for (var c = 0; c <= 2; c++) for (var d = 0; d <= 2; d++) {
      var v = a * 10 + b * 5 + c * 2.5 + d;
      if (v + 1e-9 < l) continue;
      var n = a + b + c + d, cle = v + n;   // un pot de plus « coûte » comme un litre de plus
      if (n && (!meilleur || cle < meilleur.cle)) meilleur = { cle: cle, q: [a, b, c, d] };
    }
    if (!meilleur) return litres(l);
    return meilleur.q.map(function (n, i) { return n ? n + " × " + fmt(t[i], 1) + " L" : ""; }).filter(Boolean).join(" + ");
  }
  function longueurPlinthes(p) { return Math.max(0, L.perimetreMurs(p) * 100 - largeurPortes(p)); }   // cm : ni les portes, ni les côtés ouverts
  function largeurPortes(p) { return p.ouvertures.filter(function (o) { return o.type !== "fenetre" && !(p.ouverts && p.ouverts[o.mur]); }).reduce(function (s, o) { return s + o.larg; }, 0); }
  function equip(p, types) { return p.equipements.filter(function (e) { return types.indexOf(e.type) >= 0; }); }
  function tous(l, types) { var r = []; l.pieces.forEach(function (p) { equip(p, types).forEach(function (e) { r.push({ p: p, e: e }); }); }); return r; }
  function nomMurs(p, liste) { var ms = L.murs(p); return liste.map(function (i) { return ms[i].lettre; }).join(", "); }
  function longueurMurs(p, liste) { var ms = L.murs(p); return liste.reduce(function (s, i) { return s + ms[i].long; }, 0); }
  function ouOu(l, types, libelle) {
    var r = tous(l, types);
    if (!r.length) return null;
    return r.map(function (x) { return "<b>" + L.echapper(x.p.nom) + "</b> : " + L.situer(x.p, x.e); }).join(" ; ");
  }
  var ZONE_ELEC = 20;   // bandes où passent les câbles : autour des appareils, sous le plafond, le long des angles

  // La pièce q (même étage) est-elle derrière le mur mu de la pièce p ? L'épaisseur entre les deux faces, sinon null.
  function derriere(p, mu, epMur, q) {
    var dx = (q.x || 0) - (p.x || 0), dy = (q.y || 0) - (p.y || 0), ep = null, max = Math.max(50, epMur + 5);
    L.murs(q).forEach(function (m2) {
      if (mu.nx * m2.nx + mu.ny * m2.ny > -0.95) return;   // les deux faces se tournent le dos
      function place(c) { var x = c.x + dx - mu.a.x, y = c.y + dy - mu.a.y; return { t: x * mu.ux + y * mu.uy, d: x * mu.nx + y * mu.ny }; }
      var a = place(m2.a), b = place(m2.b), d = -(a.d + b.d) / 2;
      if (d < -1 || d > max || Math.min(mu.long, Math.max(a.t, b.t)) - Math.max(0, Math.min(a.t, b.t)) < 10) return;
      if (ep == null || d < ep) ep = Math.max(0, d);
    });
    return ep;
  }
  // Ce qui passe dans un mur : conduites qui le longent ou le traversent, câbles au-dessus et sous les appareils.
  // Avec le logement l, aussi ce qui est noté de l'autre côté (autre : la pièce d'à côté) : une cloison n'a pas deux vies.
  function dansLeMur(p, i, l) {
    var mu = L.murs(p)[i], r = [], app = [], epMur = (p.epTotaux && p.epTotaux[i]) || (p.epMurs && p.epMurs[i]) || 0;
    function regarder(q) {
      var autre = q !== p ? q : null, ep = autre ? derriere(p, mu, epMur, q) : 0;
      var dx = autre ? (q.x || 0) - (p.x || 0) : 0, dy = autre ? (q.y || 0) - (p.y || 0) : 0;
      function surMur(c) {   // t : le long du mur ; d : devant (positif, dans la pièce) ou derrière
        var x = c.x + dx - mu.a.x, y = c.y + dy - mu.a.y;
        return { t: x * mu.ux + y * mu.uy, d: x * mu.nx + y * mu.ny };
      }
      var dMin = -20 - (ep || 0), dMax = 20;
      q.conduites.forEach(function (c) {
        for (var k = 0; k + 1 < c.pts.length; k++) {
          var a = surMur(c.pts[k]), b = surMur(c.pts[k + 1]), s0 = 0, s1 = 1;
          // Le bout du tracé qui passe dans l'épaisseur du mur (et 20 cm de chaque côté).
          [[a.d, b.d, dMin, dMax], [a.t, b.t, -10, mu.long + 10]].forEach(function (z) {
            var v = z[1] - z[0];
            if (Math.abs(v) < 1e-9) { if (z[0] <= z[2] || z[0] >= z[3]) s1 = -1; return; }
            var u0 = (z[2] - z[0]) / v, u1 = (z[3] - z[0]) / v;
            s0 = Math.max(s0, Math.min(u0, u1)); s1 = Math.min(s1, Math.max(u0, u1));
          });
          if (s1 < s0) continue;
          var t0 = a.t + (b.t - a.t) * s0, t1 = a.t + (b.t - a.t) * s1, perce = Math.min(a.d, b.d) < -1 && Math.max(a.d, b.d) > 1 && Math.abs(t1 - t0) < 40;
          if (perce) { t0 = t1 = a.t + (b.t - a.t) * a.d / (a.d - b.d); if (t0 < -10 || t0 > mu.long + 10) continue; }
          r.push({ conduite: c, t0: Math.max(0, Math.min(t0, t1)), t1: Math.min(mu.long, Math.max(t0, t1)), z0: c.z, z1: c.z, autre: autre, traverse: perce });
        }
      });
      if (autre && ep == null) return;
      q.equipements.forEach(function (e) {
        var t = L.EQUIPEMENTS[e.type]; if (!t) return;
        var s = surMur(e), d = autre ? -s.d - ep : Math.abs(s.d);
        // Un appareil posé contre le mur a son milieu à la moitié de sa profondeur (un lavabo à 22 cm, une douche à 45).
        if (d < -20 || d >= 20 + (t.w ? (e.d || t.d || 0) / 2 : 0) || s.t <= -10 || s.t >= mu.long + 10) return;
        app.push({ e: e, t: s.t, type: t, autre: autre });
      });
    }
    regarder(p);
    if (l) l.pieces.forEach(function (q) { if (q !== p && q.id !== p.id && (q.etage || 0) === (p.etage || 0)) regarder(q); });
    return { mur: mu, conduites: r, appareils: app };
  }
  // Le mur vu de face (élévation) : ouvertures, appareils, conduites, et les bandes où il ne faut pas percer.
  function elevation(p, i, largeur, l) {
    var dm = dansLeMur(p, i, l), mu = dm.mur, H = p.hauteur || 250, marge = 26, larg = largeur || 340;
    var k = (larg - 2 * marge) / mu.long; if (H * k > 220) k = 220 / H;
    var W = mu.long * k, haut = H * k + 2 * marge, x0 = (larg - W) / 2;
    function X(t) { return x0 + t * k; }
    function Y(z) { return marge + (H - z) * k; }
    var s = ['<rect x="' + X(0) + '" y="' + Y(H) + '" width="' + W + '" height="' + H * k + '" fill="#FAF8F3" stroke="#16182B" stroke-width="2"/>'];
    // Bandes de câbles : 20 cm sous le plafond et le long des deux angles (usage NF C 15-100).
    var zone = function (x, y, w, h) { return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(0, w).toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '" fill="url(#hachures)" opacity=".75"/>'; };
    s.push('<defs><pattern id="hachures" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#E0A400" stroke-width="2.4"/></pattern></defs>');
    s.push(zone(X(0), Y(H), W, ZONE_ELEC * k), zone(X(0), Y(H), ZONE_ELEC * k, H * k), zone(X(mu.long - ZONE_ELEC), Y(H), ZONE_ELEC * k, H * k));
    L.ouverturesDuMur(p, i).forEach(function (o) {
      var bas = o.allege || 0, h = Math.min(o.haut, H - bas);
      s.push('<rect x="' + X(o.pos).toFixed(1) + '" y="' + Y(bas + h).toFixed(1) + '" width="' + (o.larg * k).toFixed(1) + '" height="' + (h * k).toFixed(1) + '" fill="' + (o.type === "fenetre" || o.type === "porte-fenetre" ? "#DCE9F7" : "#EFE6D8") + '" stroke="#474A5C"/>');
    });
    dm.appareils.forEach(function (a) {
      var t = a.type, z = a.e.z != null ? a.e.z : t.z;
      if (t.famille === "elec" && a.e.type !== "point-lumineux") s.push(zone(X(a.t - ZONE_ELEC / 2), Y(H), ZONE_ELEC * k, (H - z) * k), zone(X(a.t - ZONE_ELEC / 2), Y(z), ZONE_ELEC * k, z * k));
      if (t.w) {
        var hh = { evier: 90, lavabo: 85, baignoire: 55, wc: 42, "lave-linge": 85, "plan-travail": 90, "chauffe-eau": 140, radiateur: 60, chaudiere: 75, douche: 6 }[a.e.type] || 50;
        var z0 = a.e.type === "radiateur" ? 15 : a.e.type === "chaudiere" ? 90 : a.e.type === "lavabo" ? 65 : 0;
        if (a.e.type === "lavabo") hh = 20;
        var w = (a.e.w || t.w);
        s.push('<rect x="' + X(a.t - w / 2).toFixed(1) + '" y="' + Y(z0 + hh).toFixed(1) + '" width="' + (w * k).toFixed(1) + '" height="' + (hh * k).toFixed(1) + '" fill="' + (a.autre ? "none" : "#fff") + '" stroke="#6B6E7E" rx="2"' + (a.autre ? ' stroke-dasharray="4 3"' : "") + "/>");   // en pointillés : derrière le mur
      } else {
        s.push('<circle cx="' + X(a.t).toFixed(1) + '" cy="' + Y(z).toFixed(1) + '" r="7" fill="' + t.c + '" stroke="#fff" stroke-width="1.5"/><text x="' + X(a.t).toFixed(1) + '" y="' + (Y(z) + 3).toFixed(1) + '" font-size="7.5" font-weight="700" text-anchor="middle" fill="#fff">' + t.s + "</text>");
      }
    });
    dm.conduites.forEach(function (c) {
      var t = L.CONDUITES[c.conduite.type], z = c.z0;
      if (c.t1 - c.t0 < 1) s.push('<circle cx="' + X(c.t0).toFixed(1) + '" cy="' + Y(z).toFixed(1) + '" r="5" fill="none" stroke="' + t.c + '" stroke-width="3"/>');
      else s.push('<line x1="' + X(c.t0).toFixed(1) + '" y1="' + Y(z).toFixed(1) + '" x2="' + X(c.t1).toFixed(1) + '" y2="' + Y(z).toFixed(1) + '" stroke="' + t.c + '" stroke-width="4" stroke-linecap="round"/>');
    });
    s.push('<text x="' + X(0) + '" y="' + (Y(0) + 15) + '" font-size="11" fill="#474A5C">coin ' + mu.lettre + '</text><text x="' + (X(mu.long)) + '" y="' + (Y(0) + 15) + '" font-size="11" fill="#474A5C" text-anchor="end">' + m(mu.long) + "</text>");
    s.push('<text x="' + (larg / 2) + '" y="15" font-size="12" font-weight="700" text-anchor="middle" fill="#16182B">Le mur ' + mu.lettre + " vu de face</text>");
    return '<svg class="plan-logement" role="img" aria-label="Le mur ' + mu.lettre + ' vu de face : ' + (Math.round(mu.long) / 100).toFixed(2).replace(".", ",") + ' m de long. Les bandes hachurées montrent où il ne faut pas percer." viewBox="0 0 ' + larg + " " + haut.toFixed(0) + '" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Manrope, system-ui, sans-serif">' + s.join("") + "</svg>";
  }
  // Les avertissements avant de percer un mur.
  function avantDePercer(p, i, l) {
    var dm = dansLeMur(p, i, l), mu = dm.mur, n = [];
    function cote(x) { return x.autre ? ", derrière le mur, côté " + L.echapper(x.autre.nom) : ""; }
    dm.conduites.forEach(function (c) {
      var t = L.CONDUITES[c.conduite.type], ou = c.z0 <= 0 ? "dans le sol, au pied du mur" : c.z0 >= p.hauteur ? "au plafond, le long du mur" : "à " + fmt(c.z0, 0) + " cm du sol";
      var long = c.t1 - c.t0 < 1 ? "à " + m(c.t0) + " du coin " + mu.lettre : "de " + m(c.t0) + " à " + m(c.t1) + " du coin " + mu.lettre;
      if (c.traverse) long = "qui traverse le mur " + long;
      n.push('<span class="ct-danger"><i class=pic-danger></i></span> Conduite <b>' + t.nom.toLowerCase() + "</b> " + long + ", " + ou + cote(c) + " : ne perce pas à moins de 10 cm.");
    });
    var elec = dm.appareils.filter(function (a) { return a.type.famille === "elec" && a.e.type !== "point-lumineux"; });
    if (elec.length) n.push("Câbles probables à la verticale de " + elec.map(function (a) { return (a.type.nom.toLowerCase()) + " (" + m(a.t) + " du coin " + mu.lettre + cote(a) + ")"; }).join(", ") + " : évite une bande de 20 cm au-dessus et au-dessous.");
    var eau = dm.appareils.filter(function (a) { return a.type.famille === "eau"; });
    if (eau.length) n.push("Arrivées d'eau sur ce mur : " + eau.map(function (a) { return a.type.nom.toLowerCase() + " à " + m(a.t) + " du coin " + mu.lettre + cote(a); }).join(" ; ") + ". Les tuyaux peuvent monter ou descendre à leur aplomb.");
    var sanit = dm.appareils.filter(function (a) { return a.type.famille === "sanitaire" && a.e.type !== "plan-travail"; });
    if (sanit.length) n.push("Contre ce mur : " + sanit.map(function (a) { return a.type.nom.toLowerCase() + " à " + m(a.t) + " du coin " + mu.lettre + cote(a); }).join(" ; ") + ". Ses tuyaux peuvent passer dans le mur, même s'ils ne sont pas notés.");
    n.push("Les bandes hachurées (20 cm sous le plafond et le long des angles) sont les passages habituels des câbles. <b>Une zone sans hachures n'est pas garantie</b> : ce dessin montre seulement ce que tu as noté dans ton plan, des deux côtés du mur. Passe toujours le détecteur avant de percer.");
    return n;
  }
  function natureConseil(p, i, slugPlein, slugPlaco) {
    var mu = L.murs(p)[i];
    if (mu.nature === "placo") return "Le mur " + mu.lettre + " est en <b>placo</b> : chevilles à expansion (Molly) ou à bascule, pas de cheville plastique simple." + (slugPlaco && slug !== slugPlaco ? ' Voir <a href="' + slugPlaco + '.html">Fixer une étagère sur du placo</a>.' : "");
    if (mu.nature === "plein") return "Le mur " + mu.lettre + " est <b>plein</b> : forêt béton à percussion et cheville nylon adaptée." + (slugPlein && slug !== slugPlein ? ' Voir <a href="' + slugPlein + '.html">Fixer une charge sur un mur plein</a>.' : "");
    if (mu.nature === "carreau") return "Le mur " + mu.lettre + " est en <b>carreaux de plâtre</b> : perce sans percussion, chevilles spéciales plâtre ou à expansion.";
    if (mu.nature === "bois") return "Le mur " + mu.lettre + " est en <b>bois</b> : vis à bois directement, avant-trou conseillé.";
    return "Nature du mur " + mu.lettre + " inconnue : sonde-le (tape dessus, perce un petit trou d'essai) et note-la dans tes cotes.";
  }

  // ------------------------------------------------------------ la pose, élément par élément
  // Les mêmes fonctions donnent les quantités du guide et la place de chaque lé, lame, plinthe ou carreau dans la
  // vue 3D à tes cotes (3d/cotes.js) : on recalcule le nombre et la place des éléments, on n'étire jamais un modèle.
  // Centimètres ; « t » : distance le long d'un mur depuis son coin de départ ; « z » : hauteur depuis le sol.
  var LE = 53, LE_ANGLE = 3;                                    // largeur d'un lé ; il déborde de 3 cm dans l'angle
  var LAME = { long: 128, larg: 19, jeu: 1 };                   // lame de stratifié courante, jeu au mur
  var PLINTHE = { long: 240, haut: 10, ep: 1.2 };
  var FAIENCE = { l: 20, h: 10, joint: 0.2, bas: 90, haut: 150 };   // carreaux de 10 × 20 posés à plat (exemple du guide)
  var CARREAU_SOL = { c: 30, joint: 0.3, jeu: 0.5 };
  var DALLE_JARDIN = { c: 50, joint: 0.5, jeu: 0 };              // dalles de 50 × 50 sur sable, joints de 5 mm
  var C = window.Calepin;

  // Les ouvertures d'un mur : t0, t1, bas, haut (porte : tout ce qui descend au sol et n'est pas une fenêtre).
  function ouvertures(p, i) {
    var mu = L.murs(p)[i];
    return L.ouverturesDuMur(p, i).map(function (o) {
      var t0 = Math.max(0, Math.min(mu.long, o.pos)), t1 = Math.min(mu.long, o.pos + o.larg), bas = o.allege || 0;
      return { o: o, t0: t0, t1: t1, bas: bas, haut: Math.min(p.hauteur - 4, bas + o.haut), porte: o.type !== "fenetre" };
    }).filter(function (x) { return x.t1 - x.t0 > 5 && x.haut - x.bas > 5; }).sort(function (a, b) { return a.t0 - b.t0; });
  }
  // Le rectangle [t0, t1] × [z0, z1] d'un mur, moins ses ouvertures : la liste des rectangles qui restent.
  function libres(t0, t1, z0, z1, ops) {
    var xs = [t0, t1];
    ops.forEach(function (o) { [o.t0, o.t1].forEach(function (x) { if (x > t0 && x < t1) xs.push(x); }); });
    xs.sort(function (a, b) { return a - b; });
    var r = [];
    for (var k = 0; k + 1 < xs.length; k++) {
      var a = xs[k], b = xs[k + 1]; if (b - a < 0.05) continue;
      var m = (a + b) / 2, z = z0;
      ops.filter(function (o) { return o.t0 < m && o.t1 > m && o.haut > z0 && o.bas < z1; }).sort(function (x, y) { return x.bas - y.bas; }).forEach(function (o) {
        if (o.bas > z + 0.05) r.push({ t0: a, t1: b, z0: z, z1: Math.min(o.bas, z1) });
        z = Math.max(z, o.haut);
      });
      if (z1 > z + 0.05) r.push({ t0: a, t1: b, z0: z, z1: z1 });
    }
    return r;
  }
  // Papier peint : sur chaque mur choisi, autant de lés que la longueur ÷ 0,53 (arrondi au-dessus). Le premier part
  // d'un aplomb tracé à 50 cm de l'angle (le lé déborde de 3 cm dans l'angle) ; les lés sont numérotés dans l'ordre de pose.
  function poseLes(p, murs) {
    var ms = L.murs(p), n = 0, parMur = [];
    murs.forEach(function (i) {
      var mu = ms[i], k = Math.ceil(mu.long / LE - 1e-9), depart = Math.max(-LE_ANGLE, mu.long - k * LE), les = [];
      for (var j = 0; j < k; j++) les.push({ n: ++n, t0: depart + j * LE, t1: depart + (j + 1) * LE });
      parMur.push({ i: i, les: les, aplomb: depart + LE });
    });
    return { n: n, parMur: parMur, largeur: LE, hauteur: p.hauteur + 10 };
  }
  // Parquet flottant : rangées de 19 cm le long du mur le plus long, la première contre ce mur. Si la dernière devait
  // faire moins de 5 cm, la première et la dernière sont recoupées à la même largeur. Dans chaque rangée, la chute de
  // la précédente (30 cm au moins) sert de départ, joints décalés d'au moins 30 cm ; 1 cm de jeu tout autour.
  // Repère (u, v) : u le long des lames, v en travers ; forme : le contour de chaque lame posée (cm).
  function poseParquet(p) {
    var i = L.plusLongMur(p), ang = L.angleMur(p, i), lg = L.lignes(p, ang, LAME.larg, LAME.larg), larg = lg.largeur;
    var rangs = Math.ceil(larg / LAME.larg - 1e-9), reste = larg - (rangs - 1) * LAME.larg;
    var r = { mur: i, angle: ang, rangs: rangs, reste: reste, largeur: larg, lame: LAME, lames: [], neuves: 0 };
    if (!C || !C.retrait) return r;
    var t = ang * Math.PI / 180, ux = Math.cos(t), uy = Math.sin(t), vx = -uy, vy = ux;
    r.ux = ux; r.uy = uy; r.vx = vx; r.vy = vy;
    var poly = p.coins.map(function (c) { return [c.x * ux + c.y * uy, c.x * vx + c.y * vy]; });
    var dedans = C.retrait(poly, LAME.jeu), v0 = lg.v0, v1 = v0 + larg;
    var mu = L.murs(p)[i], vm = mu.a.x * vx + mu.a.y * vy, sens = Math.abs(vm - v1) < Math.abs(vm - v0) ? -1 : 1;
    var premiere = reste < 5 && rangs > 1 ? (LAME.larg + reste) / 2 : LAME.larg, bords = [0];
    for (var k = 0; k < rangs; k++) bords.push(k === rangs - 1 ? larg : k === 0 ? premiere : bords[k] + LAME.larg);
    r.premiere = premiere; r.derniere = larg - bords[rangs - 1];
    function balayage(v) {   // les morceaux de la ligne v à l'intérieur du contour rentré
      var xs = [];
      for (var a = 0; a < dedans.length; a++) {
        var A = dedans[a], B = dedans[(a + 1) % dedans.length];
        if ((A[1] <= v && B[1] > v) || (B[1] <= v && A[1] > v)) xs.push(A[0] + (v - A[1]) / (B[1] - A[1]) * (B[0] - A[0]));
      }
      return xs.sort(function (m, n) { return m - n; });
    }
    var chute = 0, decalPrec = null;
    for (k = 0; k < rangs; k++) {
      var va = sens > 0 ? v0 + bords[k] : v1 - bords[k + 1], vb = va + bords[k + 1] - bords[k];
      var xs = [].concat(balayage(va + 0.3), balayage((va + vb) / 2), balayage(vb - 0.3));
      if (xs.length < 2) continue;
      var ua = Math.min.apply(null, xs), ub = Math.max.apply(null, xs), Lr = ub - ua;
      // le départ : la chute de la rangée d'avant si elle fait 30 cm, sinon une lame entière ou recoupée
      var choix = (chute >= 30 ? [chute] : []).concat([LAME.long, 96, 64, 40]), s = null;
      for (var c = 0; c < choix.length && s == null; c++) {
        var d = choix[c], dec = ((ua + d) % LAME.long + LAME.long) % LAME.long, fin = (Lr - d) % LAME.long;
        var ecart = decalPrec == null ? 99 : Math.min(Math.abs(dec - decalPrec), LAME.long - Math.abs(dec - decalPrec));
        if (ecart >= 30 && (Lr <= d || fin < 0.5 || fin >= 20)) s = d;
      }
      if (s == null) s = choix[0];
      var depuisChute = chute >= 30 && s === chute;
      decalPrec = ((ua + s) % LAME.long + LAME.long) % LAME.long;
      var u = ua, premier = true, dernierLong = 0;
      while (u < ub - 0.3) {
        var long = premier ? s : LAME.long, u1 = Math.min(u + long, ub);
        var forme = C.decouper(dedans, u, va, u1, vb);
        if (forme.length >= 3 && C.aire(forme) > 15) {
          var neuve = !(premier && depuisChute);
          if (neuve) r.neuves++;
          r.lames.push({ forme: forme, rang: k, u0: u, u1: u1, v0: va, v1: vb, neuve: neuve,
            entiere: u1 - u > LAME.long - 0.5 && vb - va > LAME.larg - 0.5 && C.aire(forme) > (u1 - u) * (vb - va) - 5 });
        }
        dernierLong = u1 - u; premier = false; u = u1;
      }
      chute = dernierLong < LAME.long - 0.5 ? LAME.long - dernierLong : 0;
    }
    return r;
  }
  // Plinthes : le long de chaque mur, interrompues aux portes ; barres de 2,40 m au plus ; coupes d'onglet aux angles
  // (le dos le plus long dans un angle rentrant, la face dans un angle sortant). pied : le contour au sol de chaque morceau.
  function posePlinthes(p) {
    var ms = L.murs(p), n = ms.length, e = PLINTHE.ep, morceaux = [], a = L.angles(p);
    function decale(mu) { return { x: mu.a.x + mu.nx * e, y: mu.a.y + mu.ny * e }; }
    function rencontre(m1, m2) {   // le coin des faces avant de deux plinthes voisines (m1 finit où m2 commence)
      var p1 = decale(m1), p2 = decale(m2), den = m1.ux * m2.uy - m1.uy * m2.ux;
      if (Math.abs(den) < 1e-6) return { x: m2.a.x + m2.nx * e, y: m2.a.y + m2.ny * e };
      var t = ((p2.x - p1.x) * m2.uy - (p2.y - p1.y) * m2.ux) / den;
      return { x: p1.x + m1.ux * t, y: p1.y + m1.uy * t };
    }
    ms.forEach(function (mu) {
      if (mu.ouvert) return;
      var portes = ouvertures(p, mu.i).filter(function (o) { return o.porte && o.bas < 1; }), t = 0, troncons = [];
      portes.forEach(function (o) { if (o.t0 - t > 2) troncons.push([t, o.t0, t === 0, false]); t = Math.max(t, o.t1); });
      if (mu.long - t > 2) troncons.push([t, mu.long, t === 0, true]);
      var prec = ms[(mu.i + n - 1) % n], suiv = ms[(mu.i + 1) % n];
      troncons.forEach(function (tr) {
        tr[2] = tr[2] && !prec.ouvert; tr[3] = tr[3] && !suiv.ouvert;   // à côté d'une ouverture, la plinthe s'arrête droit
        var nb = Math.ceil((tr[1] - tr[0]) / PLINTHE.long - 1e-9);
        for (var k = 0; k < nb; k++) {
          var t0 = tr[0] + k * PLINTHE.long, t1 = Math.min(tr[1], t0 + PLINTHE.long);
          var A = { x: mu.a.x + mu.ux * t0, y: mu.a.y + mu.uy * t0 }, B = { x: mu.a.x + mu.ux * t1, y: mu.a.y + mu.uy * t1 };
          var Af = k === 0 && tr[2] ? rencontre(prec, mu) : { x: A.x + mu.nx * e, y: A.y + mu.ny * e };
          var Bf = k === nb - 1 && tr[3] ? rencontre(mu, suiv) : { x: B.x + mu.nx * e, y: B.y + mu.ny * e };
          morceaux.push({ mur: mu.i, t0: t0, t1: t1, onglet: [k === 0 && tr[2], k === nb - 1 && tr[3]], pied: [A, B, Bf, Af] });
        }
      });
    });
    return { morceaux: morceaux, plinthe: PLINTHE, rentrants: a.rentrants, sortants: a.sortants };
  }
  // Crédence : sur le mur choisi, du plan de travail (90 cm) aux meubles hauts (150 cm), sur la longueur du plan de
  // travail s'il est noté, sinon tout le mur. Carreaux de 10 × 20 cm à joints de 2 mm, en coupe de pierre, calepinés
  // depuis le milieu pour avoir deux coupes égales aux bouts ; première rangée entière sur le tasseau.
  function poseCredence(p, i) {
    var mu = L.murs(p)[i], plan = equip(p, ["plan-travail"]).filter(function (e) { var s = L.surQuelMur(p, e.x, e.y); return s && s.mur.i === i; })[0];
    var long = plan ? (plan.w || 200) : mu.long, t0 = 0, t1 = mu.long;
    if (plan) { var s = L.surQuelMur(p, plan.x, plan.y); t0 = Math.max(0, s.t - long / 2); t1 = Math.min(mu.long, t0 + long); t0 = Math.max(0, t1 - long); }
    var F = FAIENCE, pas = F.l + F.joint, ops = ouvertures(p, i), carreaux = [], milieu = (t0 + t1) / 2;
    // prises et interrupteurs dans la crédence : le carreau est découpé autour de la boîte (8,5 cm)
    var boites = dansLeMur(p, i).appareils.filter(function (a) { var z = a.e.z != null ? a.e.z : a.type.z; return a.type.famille === "elec" && z > F.bas && z < F.haut; })
      .map(function (a) { var z = a.e.z != null ? a.e.z : a.type.z; return { t0: a.t - 4.25, t1: a.t + 4.25, bas: z - 4.25, haut: z + 4.25, boite: true }; });
    ops = ops.concat(boites);
    for (var z = F.bas, rg = 0; z < F.haut - 0.3; z += F.h + F.joint, rg++) {
      var z1 = Math.min(z + F.h, F.haut), dec = rg % 2 ? pas / 2 : 0;
      // milieu sur un joint (rangées paires) : coupes égales aux deux bouts
      var u = milieu - dec - Math.ceil((milieu - dec - t0) / pas) * pas;
      for (; u < t1 - 0.3; u += pas) {
        var a = Math.max(u, t0), b = Math.min(u + F.l, t1);
        if (b - a < 0.3) continue;
        libres(a, b, z, z1, ops).forEach(function (q) {
          carreaux.push({ t0: q.t0, t1: q.t1, z0: q.z0, z1: q.z1, entier: q.t1 - q.t0 > F.l - 0.05 && q.z1 - q.z0 > F.h - 0.05 });
        });
      }
    }
    return { mur: i, plan: plan || null, long: long, t0: t0, t1: t1, z0: F.bas, z1: F.haut, carreau: F, carreaux: carreaux, boites: boites };
  }
  // Carrelage au sol : carreaux de 30 × 30 cm en grille, alignés sur le mur le plus long et centrés dans la pièce
  // (coupes égales sur les bords), joints de 3 mm, 5 mm de jeu le long des murs.
  // K : le format (dalles de jardin 50 × 50 : même pose en grille, joints de sable de 5 mm, sans jeu au bord).
  function poseCarrelage(p, K) {
    K = K || CARREAU_SOL;
    var i = L.plusLongMur(p), ang = L.angleMur(p, i), t = ang * Math.PI / 180, ux = Math.cos(t), uy = Math.sin(t), vx = -uy, vy = ux;
    var r = { mur: i, angle: ang, ux: ux, uy: uy, vx: vx, vy: vy, carreau: K, carreaux: [] };
    if (!C || !C.retrait) return r;
    var pas = K.c + K.joint;
    var poly = p.coins.map(function (c) { return [c.x * ux + c.y * uy, c.x * vx + c.y * vy]; }), dedans = C.retrait(poly, K.jeu);
    var us = dedans.map(function (q) { return q[0]; }), vs = dedans.map(function (q) { return q[1]; });
    var u0 = Math.min.apply(null, us), u1 = Math.max.apply(null, us), w0 = Math.min.apply(null, vs), w1 = Math.max.apply(null, vs);
    var du = u0 + (((u1 - u0) % pas) + pas) / 2 % pas - pas, dv = w0 + (((w1 - w0) % pas) + pas) / 2 % pas - pas;
    for (var u = du; u < u1; u += pas) for (var v = dv; v < w1; v += pas) {
      var forme = C.decouper(dedans, u, v, u + K.c, v + K.c);
      if (forme.length >= 3 && C.aire(forme) > 4) r.carreaux.push({ forme: forme, entier: C.aire(forme) > K.c * K.c - 2 });
    }
    return r;
  }
  // Ruban LED : sous les meubles hauts, au-dessus de chaque plan de travail posé contre un mur (à 30 cm du mur, vers
  // l'avant des meubles de 35 cm) ; sans plan de travail, en haut des murs choisis, 12 cm sous le plafond.
  function poseRuban(p, murs) {
    var plans = equip(p, ["plan-travail"]), ms = L.murs(p), seg = [];
    if (plans.length) plans.forEach(function (e) {
      var s = L.surQuelMur(p, e.x, e.y); if (!s) return;
      var w = e.w || 200, lg = ms[s.mur.i].long, t0 = Math.max(0, s.t - w / 2), t1 = Math.min(lg, t0 + w); t0 = Math.max(0, t1 - w);
      seg.push({ mur: s.mur.i, t0: t0 + 2, t1: t1 - 2, z: 150, off: 30, sous: true });
    });
    else murs.forEach(function (i) { seg.push({ mur: i, t0: 5, t1: ms[i].long - 5, z: (p.hauteur || 250) - 12, off: 0, sous: false }); });
    return { segments: seg };
  }
  // Clôture : sur les côtés choisis, la ligne des poteaux à 5 cm à l'intérieur de la limite (côté chez toi). Poteaux de
  // 9 cm, panneaux de 1,80 m : un poteau tous les 1,89 m depuis le début du côté, le dernier panneau recoupé. Deux
  // côtés qui se suivent partagent le poteau d'angle. poteaux : { x, y } (cm) ; panneaux : de a à b (centres des poteaux).
  var CLOTURE = { panneau: 180, haut: 180, sol: 5, poteau: 9, retrait: 5 };
  function poseCloture(p, murs) {
    var K = CLOTURE, pas = K.panneau + K.poteau, n = p.coins.length, ms = L.murs(p);
    var r = { poteaux: [], panneaux: [], clot: K, angles: 0 };
    if (!C || !C.retrait || !murs.length) return r;
    var Q = C.retrait(p.coins.map(function (c) { return [c.x, c.y]; }), K.retrait), vus = {};
    function poteau(x, y, mur) {
      var cle = Math.round(x) + "," + Math.round(y);
      if (vus[cle] != null) { r.angles++; return vus[cle]; }
      r.poteaux.push({ x: x, y: y, mur: mur, ordre: r.poteaux.length });
      return (vus[cle] = r.poteaux.length - 1);
    }
    murs.slice().sort(function (a, b) { return a - b; }).forEach(function (i) {
      var A = Q[i], B = Q[(i + 1) % n], dx = B[0] - A[0], dy = B[1] - A[1], Lg = Math.hypot(dx, dy);
      if (Lg < 20) return;
      var ux = dx / Lg, uy = dy / Lg, nb = Math.ceil(Lg / pas - 1e-9), prec = poteau(A[0], A[1], i);
      for (var k = 1; k <= nb; k++) {
        var t = Math.min(Lg, k * pas), q = poteau(A[0] + ux * t, A[1] + uy * t, i);
        r.panneaux.push({ a: prec, b: q, mur: i, nx: ms[i].nx, ny: ms[i].ny, larg: t - (k - 1) * pas - K.poteau, coupe: t - (k - 1) * pas < pas - 0.5 });
        prec = q;
      }
    });
    return r;
  }

  // ------------------------------------------------------------ les guides
  // types : pièces proposées d'abord. murs : "tous" (plusieurs murs à cocher, tous par défaut), "plusieurs" (un seul coché au départ), "un".
  // maison : le guide porte sur tout le logement. calcul(ctx) -> { chiffres, notes, table, materiel, plan, elevation }.
  var PEINTURE = ["sejour", "chambre", "bureau", "entree", "cuisine"];
  // Durée d'une étape selon la surface (audit du 19/12, B11) : minutes arrondies à 5, au moins `min`.
  function temps(minutes, min) { return enHeures(Math.max(min || 10, Math.ceil(minutes / 5) * 5)); }
  function enHeures(m) { return m < 60 ? m + " min" : m % 60 ? Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") : m / 60 + " h"; }
  var G = {};

  G["peindre-mur"] = { types: PEINTURE, murs: "tous", calcul: function (c) {
    var S = L.surfaceMurs(c.p, c.murs), Lp = S * 2 / 10;
    return { chiffres: [[fmt(S, 1) + " m²", "à peindre (murs " + nomMurs(c.p, c.murs) + ")"], [litres(Lp), "de peinture, 2 couches"], [pots(Lp), "en pots"]],
      table: [fmt(S, 1) + " m²", litres(Lp) + " (" + pots(Lp) + ")"],
      materiel: { "Peinture acrylique": litres(Lp) + " pour " + fmt(S, 1) + " m² en 2 couches" },
      // Repères d'un particulier : 15 m² de mur roulés à l'heure par couche, 2 min de rechampi par m².
      durees: { "Dégager les angles": temps(S * 2, 15), "Rouler la première couche": temps(S * 4, 20) + " + séchage", "Deuxième couche": temps(S * 4, 20) },
      notes: ["Portes et fenêtres déduites. Rendement pris à 10 m² par litre : lis celui de ton pot.", "Temps comptés pour un particulier (environ 15 m² roulés à l'heure par couche), sans le séchage entre les couches : souvent 4 à 6 h, lis le pot."], plan: { murs: c.murs } };
  } };
  G["peindre-plafond"] = { types: PEINTURE, calcul: function (c) {
    var S = L.surfaceSol(c.p), Lp = S * 2 / 10, lum = equip(c.p, ["point-lumineux"]);
    var n = ["Rendement pris à 10 m² par litre : lis celui de ton pot.", "Temps comptés pour un particulier (environ 10 m² de plafond roulés à l'heure par couche), sans le séchage entre les couches."];
    if (lum.length) n.push(accord(lum.length, "point lumineux", "points lumineux") + " au plafond : coupe le circuit, dépose le luminaire et protège les fils.");
    return { chiffres: [[fmt(S, 1) + " m²", "de plafond"], [litres(Lp), "2 couches"], [pots(Lp), "en pots"]],
      table: [fmt(S, 1) + " × 2 ÷ 10 = " + litres(Lp)], materiel: { "Peinture plafond mate": litres(Lp) + " pour " + fmt(S, 1) + " m² en 2 couches" },
      durees: { "Dégager le tour": temps(Math.sqrt(S) * 4 * 1.5, 15), "Rouler": temps(S * 6, 20) + " + séchage", "Deuxième couche": temps(S * 6, 20) },
      notes: n, plan: { familles: ["point-lumineux"] } };
  } };
  G["preparer-mur"] = { types: PEINTURE, murs: "tous", calcul: function (c) {
    var S = L.surfaceMurs(c.p, c.murs), sc = S / 10, n = [];
    c.murs.forEach(function (i) { var mu = L.murs(c.p)[i]; if (mu.nature === "placo") n.push("Mur " + mu.lettre + " en placo : éponge à peine humide, le carton n'aime pas l'eau."); });
    return { chiffres: [[fmt(S, 1) + " m²", "à préparer"], [litres(sc), "de sous-couche"], ["1 L", "de lessive"]],
      table: [fmt(S, 1) + " m² : " + litres(sc), "1 L"], materiel: { "Sous-couche": litres(sc) + " pour " + fmt(S, 1) + " m²" }, notes: n, plan: { murs: c.murs } };
  } };
  G["papier-peint"] = { types: ["chambre", "sejour", "bureau", "entree"], murs: "plusieurs", calcul: function (c) {
    var h = c.p.hauteur, lpr = Math.max(1, Math.floor(1005 / (h + 10))), pose = poseLes(c.p, c.murs), les = pose.n;
    var rouleaux = Math.ceil(les / lpr - 1e-9);
    return { chiffres: [[les + " lés", "de " + fmt((h + 10) / 100, 2) + " m"], [lpr + " lés", "par rouleau"], [rouleaux + " rouleaux", "+ 1 de réserve"]],
      table: ["10,05 ÷ " + fmt((h + 10) / 100, 2) + " = " + lpr, fmt(longueurMurs(c.p, c.murs) / 100, 2) + " ÷ 0,53 = " + les, les + " ÷ " + lpr + " = " + rouleaux],
      materiel: { "Papier peint intissé": rouleaux + " rouleaux (" + lpr + " lés chacun) + 1 de réserve" },
      notes: ["Calcul sans raccord. Avec un motif à raccord, ajoute la hauteur du raccord à chaque lé : moins de lés par rouleau.", "Les fenêtres ne font presque pas gagner de lé : on les compte comme du mur."],
      plan: { murs: c.murs }, pose: pose };
  } };
  G["credence-faience"] = { types: ["cuisine"], murs: "un", murDefaut: function (p) {
    var e = equip(p, ["plan-travail", "evier"])[0]; if (e) { var s = L.surQuelMur(p, e.x, e.y); if (s) return [s.mur.i]; } return [L.plusLongMur(p)];
  }, calcul: function (c) {
    var i = c.murs[0], mu = L.murs(c.p)[i], pose = poseCredence(c.p, i), plan = pose.plan;
    var long = pose.long, S = long * 60 / 10000, S2 = S * 1.1, colle = S * 2.5, n = [];
    n.push("Hauteur prise à 60 cm, entre le plan de travail (90 cm) et les meubles hauts (150 cm)." + (plan ? " Longueur : celle du plan de travail." : " Longueur : tout le mur " + mu.lettre + "."));
    var prises = dansLeMur(c.p, i).appareils.filter(function (a) { var z = a.e.z != null ? a.e.z : a.type.z; return a.type.famille === "elec" && z > 85 && z < 155; });
    if (prises.length) n.push(accord(prises.length, "prise ou interrupteur", "prises ou interrupteurs") + " dans la crédence : coupe le courant, dévisse les plaques, prévois les découpes.");
    return { chiffres: [[m(long) + " × 0,60", "de crédence"], [fmt(S2, 1) + " m²", "de faïence (+10 %)"], [fmt(sup(colle, 1), 0) + " kg", "de colle"]],
      table: [fmt(S, 2) + " → " + fmt(S2, 1) + " m²", "≈ " + fmt(sup(colle, 1), 0) + " kg"],
      materiel: { "Faïence murale": fmt(S2, 1) + " m² (10 % de plus)", "Colle à carrelage (pâte prête)": fmt(sup(colle, 1), 0) + " kg", "Tasseau droit": m(long), "Mortier joint": fmt(Math.max(1, sup(S * 0.8, 0.5)), 1) + " kg" },
      notes: n, plan: { murs: [i] }, elevation: i, pose: pose };
  } };
  G["parquet-flottant"] = { types: ["sejour", "chambre", "bureau"], calcul: function (c) {
    var p = c.p, S = L.surfaceSol(p), pose = poseParquet(p), i = pose.mur, lg = L.lignes(p, pose.angle, LAME.larg, LAME.larg), larg = pose.largeur;
    var rangs = pose.rangs, reste = pose.reste, n = [];
    n.push("Lames dans le sens du mur " + L.murs(p)[i].lettre + ", le plus long (vérifie aussi le sens de la lumière : on pose de préférence vers la fenêtre).");
    if (reste < 5) n.push("La dernière rangée ne ferait que " + fmt(reste, 1) + " cm : recoupe la première à " + fmt((19 + reste) / 2, 1) + " cm pour avoir deux rangées égales.");
    else n.push("Dernière rangée : " + fmt(reste, 1) + " cm de large (moins le jeu de 1 cm).");
    var plinthes = longueurPlinthes(p) / 100;
    return { chiffres: [[fmt(S, 1) + " m²", "au sol"], [fmt(S * 1.1, 1) + " m²", "de lames (+10 %)"], [rangs + " rangées", "de 19 cm"]],
      table: [fmt(S, 1) + " → " + fmt(S * 1.1, 1) + " m²", fmt(larg, 0) + " ÷ 19 = " + rangs],
      materiel: { "Lames de stratifié": fmt(S * 1.1, 1) + " m² (+10 %)", "Sous-couche": fmt(sup(S, 1), 0) + " m²", "Film pare-vapeur (sur béton)": fmt(sup(S * 1.15, 1), 0) + " m²", "Plinthes et barre de seuil": fmt(sup(plinthes * 1.1, 0.5), 1) + " m" },
      notes: n, plan: { calques: [{ type: "lignes", lignes: lg, couleur: "#C9A26B", epaisseur: 1 }] }, pose: pose };
  } };
  G["poser-plinthes"] = { types: PEINTURE, calcul: function (c) {
    var p = c.p, P = longueurPlinthes(p), P2 = P * 1.1, n = Math.ceil(P2 / 240 - 1e-9), a = L.angles(p);
    var portes = p.ouvertures.filter(function (o) { return o.type !== "fenetre"; }).length;
    return { chiffres: [[fmt(P / 100, 1) + " m", "de plinthes"], [n + " × 2,40 m", "avec 10 % de chutes"], [a.rentrants + " + " + a.sortants, "angles rentrants + sortants"]],
      table: [fmt(P / 100, 1) + " m → " + fmt(P2 / 100, 1) + " m → " + n + " longueurs"],
      materiel: { "Plinthes": n + " longueurs de 2,40 m", "Colle de fixation": accord(Math.max(1, Math.ceil(P / 800)), "cartouche"), "Mastic acrylique": accord(Math.max(1, Math.ceil(P / 1500)), "cartouche") },
      notes: [accord(a.rentrants, "angle rentrant", "angles rentrants") + " (coupe d'onglet ou contre-profil) et " + accord(a.sortants, "angle sortant", "angles sortants") + " (onglet à 45°)." + (portes ? " " + accord(portes, "porte déduite", "portes déduites") + " : les plinthes s'arrêtent au chambranle." : "")], pose: posePlinthes(p) };
  } };
  G["joints-carrelage"] = { types: ["sdb", "cuisine", "wc"], calcul: function (c) {
    var S = c.p.type === "sdb" || c.p.type === "wc" ? L.surfaceSol(c.p) : L.surfaceSol(c.p);
    return { chiffres: [[fmt(S, 1) + " m²", "de sol carrelé"], [fmt(S * 0.3, 1) + " à " + fmt(S, 1) + " kg", "de mortier joint"]],
      table: [fmt(S, 1) + " m² : " + fmt(sup(S * 0.3, 0.5), 1) + " à " + fmt(sup(S, 0.5), 1) + " kg"],
      materiel: { "Mortier joint": fmt(sup(S * 0.3, 0.5), 1) + " à " + fmt(sup(S, 0.5), 1) + " kg" },
      notes: ["Calcul pour le sol de la pièce. Pour une faïence murale, compte la surface carrelée des murs : le tableau du sac donne la dose selon la taille des carreaux."], pose: poseCarrelage(c.p) };
  } };
  // Les cotes notées pendant le chantier (Mesures.kt) : une pièce rectangulaire en remplace le dessin, et le calcul est le
  // même que pour une pièce du plan. longueur et largeur en m ; solive et finie en cm ; sens : celui des solives.
  function cote(v) { var x = parseFloat(String(v == null ? "" : v).replace(",", ".")); return x > 0 ? x : null; }
  var COTES_PLAFOND = {
    piece: function (p, c) {
      var a = cote(c.longueur), b = cote(c.largeur);
      if (!a || !b || a > 40 || b > 40 || a < 0.5 || b < 0.5) return null;
      a = Math.round(a * 100); b = Math.round(b * 100);
      var solives = p && p.solives < 0 ? -1 : undefined;   // plafond béton noté dans le plan
      if (solives == null && (c.sens === "longueur" || c.sens === "largeur")) solives = c.sens === "longueur" ? 0 : 90;
      return { id: p ? p.id : "", nom: p ? p.nom + " (cotes du chantier)" : "tes cotes", type: p ? p.type : "sejour", x: 0, y: 0, etage: 0, hauteur: p ? p.hauteur : 250, murs: {},
        coins: [{ x: 0, y: 0 }, { x: a, y: 0 }, { x: a, y: b }, { x: 0, y: b }], ouvertures: [], equipements: [], conduites: [],
        solives: solives, solivesDites: true, entraxeSolives: (p && p.solives >= 0 && p.entraxeSolives) || 60 };
    },
    alertes: function (c) {
      var r = [], sol = cote(c.solive), h = cote(c.finie), a = cote(c.longueur), b = cote(c.largeur);
      if (sol && h && sol - h < 5) r.push("La hauteur finie doit rester à 5 cm au moins sous la solive la plus basse (ici " + fmt(sol - h, 1) + " cm). Choisis plus bas.");
      if (a > 40 || b > 40) r.push("La longueur et la largeur se notent en mètres (par exemple 4,20).");
      return r;
    },
    plenum: function (c) { var sol = cote(c.solive), h = cote(c.finie); return sol && h && sol - h - 3 > 0 ? sol - h - 3 : null; },
    // Ce que les cotes donnent, étape par étape. x : les nombres du calcul, null s'il manque la longueur ou la largeur.
    phrases: function (c, x) {
      var r = {}, sol = cote(c.solive), h = cote(c.finie), pl = COTES_PLAFOND.plenum(c), cm = function (v) { return fmt(v, 2) + " cm"; };
      if (pl) r["Mesurer et choisir la hauteur"] = ["Plénum : " + cm(sol) + " − " + cm(h) + " − 3 cm = " + cm(pl) + ". C'est la longueur de suspente à acheter."];
      if (sol && h) r["Tracer le niveau"] = ["Avec ta hauteur finie de " + cm(h) + ", le trait se trace à " + cm(h + 1.25) + " du sol (hauteur finie + 12,5 mm)."];
      if (!x) return r;
      r["Poser les rails de rive"] = ["Pourtour de " + m(x.P) + " : " + x.rails + ", et environ " + x.cheville + " fixations (tous les 50 cm, la première à 10 cm au plus de chaque bout)."];
      var lignes = x.lignes.length + " ligne" + (x.lignes.length > 1 ? "s" : "") + " de fourrures, tous les 50 cm" + (x.egales ? ", de " + m(x.lignes[0].long) + " chacune" : " (" + m(x.total) + " en tout)");
      r["Tracer les fourrures et les suspentes"] = [lignes + ". " + (x.bloque ? "Suspentes " + x.bloque.replace(/ ?\?$/, "") + " : le sens des solives, ou un plafond en béton, se dit à l'étape des mesures." : "Compte " + x.susp + " suspentes : la première à 60 cm au plus du mur, 1,20 m au plus entre deux, et une à 20 cm au plus de chaque raccord.")];
      r["Couper et poser les fourrures"] = [(x.racc ? "Des lignes font plus de 3 m : " + x.racc + " raccord" + (x.racc > 1 ? "s" : "") + " en tout, en alternance d'une ligne à l'autre. " : "Une seule barre de 3 m suffit par ligne. ") + "Au total, " + x.barres + "."];
      r["Poser les plaques"] = ["Surface de " + fmt(x.S, 1) + " m² : " + x.plaques + " plaques de 1,20 × 2,50 m, plus 1 de secours."];
      return r;
    }
  };
  G["plafond-suspendu"] = { types: PEINTURE.concat(["sdb"]), cotes: COTES_PLAFOND, avant: "Le matériel à acheter", calcul: function (c) {
    // Une seule formule, celle du calepinage (calepin.js) : suspentes sous les vraies solives et près de chaque raccord.
    var p = c.p, S = L.surfaceSol(p), P = L.perimetreMurs(p) * 100, cal = C.calculer(p), sol = cal.sol, n = [];
    var angFour = cal.angle, four = L.lignes(p, angFour, 50, 50), totalF = 0, susp = cal.suspentes.length, racc = cal.raccords;
    four.lignes.forEach(function (li) { li.seg.forEach(function (sg) { totalF += sg[1] - sg[0]; }); });
    var barresF = Math.ceil(totalF * 1.1 / 300 - 1e-9), rails = Math.ceil(P / 300 - 1e-9) + 1, plaques = cal.plaques;
    // Sans solive au-dessus d'une ligne, on ne donne pas un nombre de suspentes : la pose est impossible ainsi.
    var beton = sol == null && !cal.inconnu, nImp = cal.impossibles.length, bloque = cal.inconnu ? "à compter : solives ou béton ?" : nImp ? "impossible ainsi : " + nImp + " ligne" + (nImp > 1 ? "s" : "") + " sans solive" : "";
    var calques = [];
    if (sol != null) calques.push({ type: "lignes", lignes: L.lignes(p, angFour + 90, p.entraxeSolives, p.entraxeSolives / 3), couleur: "#A0702F", tirets: "6 5", epaisseur: 2 });
    calques.push({ type: "lignes", lignes: four, couleur: "#5B8FD6", epaisseur: 2.5 });
    n.push("Sur le plan : fourrures en bleu tous les 50 cm, " + (cal.inconnu ? "leur sens dépend de ton plafond." : sol != null ? "solives en pointillés marron (à repérer au détecteur : l'écart réel peut varier)." : "plafond béton (suspentes pour béton, chevilles métalliques)."));
    if (cal.inconnu) n.push("<b>De quoi est fait ton plafond ?</b> Solives en bois ou béton : Aplomb ne le sait pas encore. Note-le dans tes cotes, avec le sens et l'écart des solives ; en attendant, il ne compte pas les suspentes.");
    if (L.plafond(p) === "depart") n.push("Solives prises perpendiculaires au mur A, tous les 60 cm : c'est la valeur de départ d'Aplomb, pas une mesure. Vérifie et confirme dans tes cotes.");
    if (nImp) n.push('<span class="ct-danger"><i class=pic-danger></i></span> <b>Impossible ainsi :</b> ' + nImp + " ligne" + (nImp > 1 ? "s" : "") + " de fourrures ne passe" + (nImp > 1 ? "nt" : "") + " sous aucune solive : rien où accrocher les suspentes. Aplomb n'invente pas de point de fixation. Repère les solives et note leur sens et leur écart dans tes cotes ; si rien ne change, demande à un plaquiste.");
    if (cal.ecarts.length) n.push('<span class="ct-danger"><i class=pic-danger></i></span> <b>Solives trop écartées :</b> sur ' + cal.ecarts.length + " ligne(s), la règle du tutoriel ne peut pas être tenue (60 cm au plus du mur, 1,20 m au plus entre deux suspentes, une près de chaque raccord). Fais valider la pose par un plaquiste avant d'acheter.");
    var longues = four.lignes.filter(function (li) { return li.long > 1000; });
    if (longues.length) n.push("<b>Plus de 10 m de long :</b> il faut des joints de fractionnement, demande à un pro.");
    var ouverts = L.murs(p).filter(function (mu) { return mu.ouvert; });
    if (ouverts.length) n.push("Côté " + ouverts.map(function (mu) { return mu.lettre; }).join(", ") + " ouvert : pas de mur où visser le rail de rive. Ce bord demande une finition à part, à voir avec un plaquiste ; il n'est pas compté ici.");
    if (L.angles(p).sortants) n.push("Pièce non rectangulaire : chaque ligne de fourrure a sa propre longueur (calculée ici ligne par ligne).");
    var lum = equip(p, ["point-lumineux"]); if (lum.length) n.push(accord(lum.length, "point lumineux", "points lumineux") + " : prévois la gaine et la boîte DCL avant de fermer.");
    var cdP = p.conduites.filter(function (cd) { return cd.z >= p.hauteur - 5; });
    if (cdP.length) n.push('<span class="ct-danger"><i class=pic-danger></i></span> ' + accord(cdP.length, "conduite") + " au plafond (" + cdP.map(function (cd) { return L.CONDUITES[cd.type].nom.toLowerCase(); }).join(", ") + ") : " + (cdP.length > 1 ? "repère-les" : "repère-la") + " avant de visser les suspentes.");
    var vis25 = Math.ceil(S * 25 / 500 - 1e-9), cheville = Math.ceil(P / 50 * 1.2), enduit = S * 0.8;
    var nRaccords = racc + 1, nVis = cal.vis, nVis35 = susp * 2, bande = cal.bande + P / 100;
    function barres(x) { return x + (x > 1 ? " barres de 3 m" : " barre de 3 m"); }
    var liste = [
      ["Fourrures F530", barres(barresF)], ["Rails de rive", barres(rails)], ["Suspentes pour bois", bloque || susp + " suspentes"], ["Raccords F530", String(nRaccords)],
      ["Vis TTPC 25 et 35", nVis + " vis de 25 mm" + (bloque || beton ? "" : " et " + nVis35 + " de 35 mm")], ["Chevilles", cheville + " (selon ton mur)"],
      ["Plaques BA13", (plaques + 1) + " plaques (dont 1 de secours)"], ["Bande à joint", Math.ceil(bande) + " m"], ["Enduit à joint", fmt(sup(enduit, 1), 0) + " kg"],
      ["Impression et peinture mate", litres(S / 10) + " d'impression et " + litres(S * 2 / 10) + " de peinture"]];
    // Le 3e nom : l'article que celui-ci remplace dans un chantier déjà créé (bois et béton n'ont pas les mêmes suspentes).
    if (cal.inconnu) liste[2][0] = "Suspentes"; else liste[2] = beton ? ["Suspentes pour béton", liste[2][1] + ", avec leurs chevilles métalliques", "Suspentes pour bois"] : ["Suspentes pour bois", liste[2][1], "Suspentes pour béton"];
    var plenum = c.cotes ? COTES_PLAFOND.plenum(c.cotes) : null;
    if (plenum && !bloque) liste[2][1] += ", longueur " + fmt(plenum, 1) + " cm";
    function art(i, q) { return [liste[i][0], q == null ? liste[i][1] : q]; }
    var etapes = {
      "Poser les rails de rive": [art(1), art(5, cheville + " fixations (chevilles ou vis selon le mur)")],
      "Couper et poser les fourrures": [art(0), art(3)],
      "Accrocher et régler de niveau": bloque || beton ? [art(2)] : [art(2), art(4, nVis35 + " vis de 35 mm")],
      "Poser les plaques": [art(6), art(4, "environ " + nVis + " vis de 25 mm")],
      "Faire les joints": [art(7), art(8)],
      "Poncer et peindre": [art(9)]
    };
    var entete = [[fmt(S, 1) + " m²", "ta pièce"], [String(plaques), "plaques + 1 de secours"], [bloque ? "?" : String(susp), "suspentes"],
      [sup(S * 200 / 12, 10) + " à " + sup(S * 300 / 12, 10) + " €", "matériaux et location, estimation"]];
    var longs = four.lignes.map(function (li) { return li.long; });
    var phrases = COTES_PLAFOND.phrases(c.cotes || {}, { P: P, S: S, rails: barres(rails), cheville: cheville, lignes: four.lignes, total: totalF, egales: longs.length > 0 && Math.max.apply(null, longs) - Math.min.apply(null, longs) < 1,
      bloque: bloque, susp: susp, racc: racc, barres: barres(barresF), plaques: plaques });
    return { liste: liste, etapes: etapes, phrases: phrases, entete: entete, calepin: cal, noms: beton ? { "Suspente pour support bois": "Suspente pour béton, avec sa cheville métallique" } : null,
      chiffres: [[fmt(S, 1) + " m²", "de plafond"], [barresF + " barres", "de fourrure, 3 m"], [plaques + " + 1", "plaques BA13"]],
      table: [four.lignes.length + " lignes, " + fmt(totalF / 100, 1) + " m → " + barresF + " barres", fmt(P / 100, 1) + " m → " + rails + " barres", bloque || String(susp), plaques + " + 1", String(racc), fmt(sup(enduit, 1), 0) + " kg"],
      materiel: { "Fourrure F530, 3 m": barresF + " barres", "Rail de rive F530, 3 m": rails + " barres", "Suspente pour support bois": bloque || susp + (susp > 50 ? " (" + Math.ceil(susp / 50) + " boîtes de 50)" : " (1 boîte de 50)"),
        "Raccord F530": String(nRaccords), "Cheville pour placo creux": String(cheville), "Plaque BA13 2,50 × 1,20 m": (plaques + 1) + " (dont 1 de secours)",
        "Vis TTPC 25 mm": vis25 > 1 ? vis25 + " boîtes de 500" : "1 boîte de 500", "Enduit à joint prêt à l'emploi": fmt(sup(enduit, 1), 0) + " kg",
        "Impression plaques + peinture mate": litres(S / 10) + " + " + litres(S * 2 / 10) },
      notes: n, plan: { calques: calques, familles: ["point-lumineux", "conduite"] },
      supplement: C.dessin(cal) + '<p class="ct-sous">Les boutons « 3D » du guide montrent maintenant le plafond de ta pièce' + (cal.inconnu ? ", dessiné sous une dalle et sans suspentes tant que tu n\'as pas dit de quoi il est fait" : "") + '.</p><div class="ct-actions"><button type="button" class="ct-bouton" data-3d="plafond.html#vue3" data-titre="Le plafond de ' + L.echapper(p.nom) + '">Voir mon plafond en 3D</button></div>',
      texteMateriel: "Pour ta pièce, " + L.echapper(p.nom) + " (" + fmt(S, 1) + " m²)." };
  } };
  G["calfeutrer"] = { maison: true, calcul: function (c) {
    var fen = 0, portes = 0, joint = 0;
    c.pieces.forEach(function (p) {
      p.ouvertures.forEach(function (o) {
        if (o.type === "fenetre" || o.type === "porte-fenetre") { fen++; joint += 2 * (o.larg + o.haut); }
        else if (o.type === "porte") portes++;
      });
    });
    var rouleaux = Math.ceil(joint * 1.1 / 600 - 1e-9);
    return { chiffres: [[String(fen), motAccorde(fen, "fenêtre ou porte-fenêtre", "fenêtres et portes-fenêtres")], [fmt(joint / 100, 1) + " m", "de joint (tour des ouvrants)"], [accord(rouleaux, "rouleau", "rouleaux"), "de 6 m"]],
      materiel: { "Joint adhésif": accord(rouleaux, "rouleau", "rouleaux") + " de 6 m pour " + (fen > 1 ? "tes " + fen + " ouvrants" : "ton ouvrant") },
      notes: ["Ne calfeutre jamais les entrées d'air des fenêtres ni le bas des portes des pièces humides : l'air de la VMC passe par là.", accord(portes, "porte intérieure", "portes intérieures") + " : pas de bas de porte sur celles des cuisine, salle de bain et WC."] };
  } };
  G["purger-radiateur"] = { maison: true, calcul: function (c) {
    var r = tous(c.l, ["radiateur"]), ch = tous(c.l, ["chaudiere"])[0];
    if (!r.length) return { notes: ["Ajoute tes radiateurs dans tes cotes (pièce par pièce) : le guide te donnera l'ordre de purge."] };
    r.sort(function (a, b) {
      if (a.p.etage !== b.p.etage) return a.p.etage - b.p.etage;
      if (!ch) return 0;
      var da = Math.hypot(a.p.x + a.e.x - ch.p.x - ch.e.x, a.p.y + a.e.y - ch.p.y - ch.e.y), db = Math.hypot(b.p.x + b.e.x - ch.p.x - ch.e.x, b.p.y + b.e.y - ch.p.y - ch.e.y);
      return da - db;
    });
    return { chiffres: [[String(r.length), motAccorde(r.length, "radiateur")], [ch ? L.echapper(ch.p.nom) : "?", "chaudière"]],
      notes: ["Ordre de purge : de l'étage le plus bas au plus haut" + (ch ? ", du plus proche au plus loin de la chaudière" : "") + " :<ol class=\"ct-ordre\">" + r.map(function (x) { return "<li>" + L.echapper(x.p.nom) + " · " + L.situer(x.p, x.e) + "</li>"; }).join("") + "</ol>"] };
  } };
  G["tete-thermostatique"] = { maison: true, calcul: function (c) {
    var r = tous(c.l, ["radiateur"]);
    var parPiece = {}; r.forEach(function (x) { parPiece[x.p.nom] = (parPiece[x.p.nom] || 0) + 1; });
    return { chiffres: [[String(r.length), motAccorde(r.length, "radiateur")]], materiel: r.length ? { "Tête thermostatique compatible": "1 par radiateur (" + r.length + " chez toi)" } : null,
      notes: r.length ? ["Par pièce : " + Object.keys(parPiece).map(function (k) { return L.echapper(k) + " " + parPiece[k]; }).join(", ") + ". Dans la pièce du thermostat d'ambiance, laisse le radiateur sans tête (ou toujours ouverte)."] : ["Ajoute tes radiateurs dans tes cotes."] };
  } };
  G["entretenir-vmc"] = { maison: true, calcul: function (c) {
    var bouches = tous(c.l, ["bouche-vmc"]), humides = c.l.pieces.filter(function (p) { return ["cuisine", "sdb", "wc", "buanderie"].indexOf(p.type) >= 0; });
    var seches = c.l.pieces.filter(function (p) { return ["sejour", "chambre", "bureau"].indexOf(p.type) >= 0; }), fen = 0;
    seches.forEach(function (p) { fen += p.ouvertures.filter(function (o) { return o.type === "fenetre" || o.type === "porte-fenetre"; }).length; });
    var n = [];
    if (bouches.length) n.push("Tes bouches d'extraction : " + bouches.map(function (x) { return L.echapper(x.p.nom); }).join(", ") + ".");
    else if (humides.length) n.push("Les bouches d'extraction sont dans les pièces humides : " + humides.map(function (p) { return L.echapper(p.nom); }).join(", ") + ". Ajoute-les dans tes cotes pour les retrouver.");
    if (fen) n.push(accord(fen, "fenêtre") + " dans les pièces sèches : nettoie aussi " + (fen > 1 ? "leurs entrées" : "son entrée") + " d'air (en haut du cadre).");
    return { chiffres: [[String(bouches.length || humides.length), motAccorde(bouches.length || humides.length, "bouche") + " à nettoyer"], [String(fen), motAccorde(fen, "entrée") + " d'air"]], notes: n };
  } };
  G["couper-eau"] = { maison: true, calcul: function (c) {
    var v = tous(c.l, ["compteur-eau"])[0], r = tous(c.l, ["vanne"]), n = [];
    if (v) n.push("<b>Ta vanne générale</b> : " + L.echapper(v.p.nom) + ", " + L.situer(v.p, v.e) + ".");
    else n.push("Tu n'as pas encore placé ta vanne générale (compteur d'eau). Trouve-la et ajoute-la à tes cotes : en cas de fuite, tu sauras où aller.");
    if (r.length) n.push("Robinets d'arrêt : " + r.map(function (x) { return L.echapper(x.p.nom) + " (" + L.situer(x.p, x.e) + ")"; }).join(" ; ") + ".");
    var bas = tous(c.l, ["eau-froide", "eau-chaude", "vanne"]).sort(function (a, b) { return a.p.etage - b.p.etage || (a.e.z || 0) - (b.e.z || 0); })[0];
    if (bas) n.push("Pour vidanger, ouvre d'abord un robinet du haut, puis celui du point le plus bas : " + L.echapper(bas.p.nom) + ".");
    return { chiffres: [[v ? L.echapper(v.p.nom) : "?", "vanne générale"], [String(r.length), motAccorde(r.length, "robinet") + " d'arrêt"]], notes: n, piece: v && v.p, plan: { familles: ["eau", "conduite"] } };
  } };
  var DE = { evier: "de l'évier", lavabo: "du lavabo", douche: "de la douche", baignoire: "de la baignoire", wc: "des WC" };
  function plomberie(cibles, titre) {
    return function (c) {
      var p = c.p, app = equip(p, cibles), n = [];
      if (!app.length) n.push("Pas encore de " + titre + " dans « " + L.echapper(p.nom) + " » : ajoute-le à tes cotes pour savoir où couper l'eau.");
      app.forEach(function (e) {
        var v = L.vanneProche(c.l, p, e.x, e.y);
        if (v && !v.general) n.push("Pour couper l'eau " + DE[e.type] + " : le robinet d'arrêt " + L.situer(p, v.e) + ".");
        else if (v) n.push("Pas de robinet d'arrêt noté près " + DE[e.type] + " : coupe à la vanne générale (" + L.echapper(v.piece.nom) + ").");
        else n.push("Aucun robinet d'arrêt ni vanne générale noté : cherche-les et ajoute-les à tes cotes avant de commencer.");
      });
      var arr = equip(p, ["eau-froide", "eau-chaude", "evacuation"]);
      if (arr.length) n.push("Dans cette pièce : " + arr.map(function (e) { return L.EQUIPEMENTS[e.type].nom.toLowerCase() + " (" + L.situer(p, e) + ")"; }).join(" ; ") + ".");
      var evac = p.conduites.filter(function (cd) { return cd.type === "evacuation"; });
      if (evac.length) {
        var lg = 0; evac.forEach(function (cd) { for (var k = 0; k + 1 < cd.pts.length; k++) lg += Math.hypot(cd.pts[k + 1].x - cd.pts[k].x, cd.pts[k + 1].y - cd.pts[k].y); });
        n.push("Ton évacuation fait environ " + m(lg) + " dans la pièce" + (slug.indexOf("deboucher") === 0 ? " : prends un furet d'au moins " + fmt(sup(lg / 100 + 2, 1), 0) + " m." : "."));
      }
      return { notes: n, plan: { familles: ["eau", "sanitaire", "conduite-eau-froide", "conduite-eau-chaude", "conduite-evacuation"] } };
    };
  }
  G["remplacer-siphon"] = { types: ["cuisine", "sdb"], calcul: plomberie(["evier", "lavabo"], "évier ou lavabo") };
  G["mitigeur-lavabo"] = { types: ["sdb"], calcul: plomberie(["lavabo"], "lavabo") };
  G["cartouche-mitigeur"] = { types: ["sdb", "cuisine"], calcul: plomberie(["lavabo", "evier", "douche", "baignoire"], "lavabo ou évier") };
  G["detartrer-mousseur"] = { types: ["cuisine", "sdb"], calcul: plomberie(["evier", "lavabo"], "évier ou lavabo") };
  G["flexible-douche"] = { types: ["sdb"], calcul: plomberie(["douche", "baignoire"], "douche ou baignoire") };
  G["deboucher-evier"] = { types: ["cuisine"], calcul: plomberie(["evier"], "évier") };
  G["deboucher-wc"] = { types: ["wc", "sdb"], calcul: plomberie(["wc"], "WC") };
  G["chasse-eau"] = { types: ["wc", "sdb"], calcul: plomberie(["wc"], "WC") };

  function tableauElec(c) { var t = tous(c.l, ["tableau"])[0]; return t ? "<b>Ton tableau électrique</b> : " + L.echapper(t.p.nom) + ", " + L.situer(t.p, t.e) + "." : "Ajoute ton tableau électrique à tes cotes : tu sauras où couper."; }
  function elec(cibles, nom) {
    return function (c) {
      var n = [tableauElec(c)], app = equip(c.p, cibles);
      if (app.length) n.push(accord(app.length, nom) + " dans « " + L.echapper(c.p.nom) + " » : " + app.map(function (e) { return L.situer(c.p, e); }).join(" ; ") + ".");
      return { chiffres: [[String(app.length), motAccorde(app.length, nom)]], notes: n, plan: { familles: ["elec", "conduite-electricite"] } };
    };
  }
  G["remplacer-prise"] = { types: PEINTURE, calcul: elec(["prise"], "prise") };
  G["interrupteur-simple"] = { types: PEINTURE, calcul: elec(["interrupteur"], "interrupteur") };
  G["va-et-vient"] = { types: ["entree", "chambre", "sejour"], calcul: elec(["interrupteur"], "interrupteur") };
  G["couper-courant-vat"] = { maison: true, calcul: function (c) { return { notes: [tableauElec(c)] }; } };
  G["disjoncteur-saute"] = { maison: true, calcul: function (c) { return { notes: [tableauElec(c)] }; } };
  G["reperer-circuits"] = { maison: true, calcul: function (c) {
    var lignes = c.l.pieces.filter(function (p) { return p.type !== "exterieur"; }).map(function (p) {
      return "<tr><td>" + L.echapper(p.nom) + "</td><td>" + equip(p, ["prise"]).length + "</td><td>" + equip(p, ["interrupteur", "point-lumineux"]).length + "</td><td></td></tr>";
    }).join("");
    return { notes: [tableauElec(c), "Ta fiche de repérage, à recopier : note le numéro du disjoncteur qui coupe chaque pièce.<table><thead><tr><th>Pièce</th><th>Prises</th><th>Éclairage</th><th>Disjoncteur</th></tr></thead><tbody>" + lignes + "</tbody></table>"],
      materiel: { "Étiquettes": "1 par disjoncteur (" + c.l.pieces.length + " pièces à repérer)" } };
  } };
  G["luminaire-dcl"] = { types: ["chambre", "sejour", "entree", "bureau"], calcul: function (c) {
    var p = c.p, lum = equip(p, ["point-lumineux"]), n = [tableauElec(c)];
    if (lum.length) n.push("Point lumineux : " + lum.map(function (e) { return L.situer(p, e); }).join(" ; ") + ".");
    if (p.solives == null) n.push("Ton plafond n'est pas décrit : solives en bois ou béton ? La fixation n'est pas la même. Regarde, puis note-le dans tes cotes.");
    else if (p.solives >= 0) n.push("Plafond sous solives (écart " + p.entraxeSolives + " cm) : pour une suspension lourde, visse dans une solive ou une traverse.");
    else n.push("Plafond béton : cheville métallique ou crochet adapté au poids.");
    return { notes: n, plan: { familles: ["elec", "conduite-electricite"] } };
  } };

  // Percer et fixer : le mur choisi, vu de face, et ce qui passe dedans.
  function fixer(c) {
    var i = c.murs[0];
    return { notes: [natureConseil(c.p, i, "charge-mur-plein", "etagere-placo")].concat(avantDePercer(c.p, i, c.l)), plan: { murs: [i] }, elevation: i };
  }
  ["charge-mur-plein", "etagere-placo", "etagere-bois", "meuble-kit", "trou-placo", "reboucher-trou", "porte-placard", "meuble-haut-tele"].forEach(function (s) { G[s] = { types: PEINTURE.concat(["garage", "buanderie"]), murs: "un", calcul: fixer }; });

  G["dalles-sable"] = { types: ["exterieur"], calcul: function (c) {
    var S = L.surfaceSol(c.p), dalles = Math.ceil(S / 0.25 * 1.1 - 1e-9), P = L.perimetre(c.p);
    var pose = poseCarrelage(c.p, DALLE_JARDIN), coupees = pose.carreaux.filter(function (x) { return !x.entier; }).length;
    return { chiffres: [[fmt(S, 1) + " m²", "à daller"], [dalles + " dalles", "50 × 50 (+10 %)"], [fmt(S * 0.1, 2) + " m³", "de gravier"]],
      table: [fmt(S, 1) + " ÷ 0,25 = " + Math.ceil(S / 0.25 - 1e-9) + ", soit " + dalles, fmt(S * 0.1, 2) + " m³", fmt(S * 0.05, 2) + " m³"],
      materiel: { "Dalles": dalles + " dalles de 50 × 50", "Sable": fmt(S * 0.05, 2) + " m³", "Gravier": fmt(S * 0.1, 2) + " m³", "Géotextile": fmt(sup(S + P * 0.2, 1), 0) + " m²" },
      notes: (c.p.type === "exterieur" ? [] : ["Cette zone n'est pas marquée « Extérieur » : ajoute ton jardin ou ta terrasse dans tes cotes (usage « Extérieur »)."])
        .concat(pose.carreaux.length ? [pose.carreaux.length + " emplacements de dalle, dont " + coupees + " à recouper sur les bords (pose centrée : coupes égales des deux côtés)."] : []), pose: pose };
  } };
  G["cloture-panneaux"] = { types: ["exterieur"], murs: "tous", calcul: function (c) {
    var Lc = longueurMurs(c.p, c.murs), pose = poseCloture(c.p, c.murs);
    var pan = pose.panneaux.length || Math.ceil(Lc / 180 - 1e-9), poteaux = pose.poteaux.length || pan + 1, coupes = pose.panneaux.filter(function (x) { return x.coupe; }).length;
    var n = [];
    if (c.p.type !== "exterieur") n.push("Cette zone n'est pas marquée « Extérieur » : ajoute ton jardin dans tes cotes (usage « Extérieur »).");
    if (pose.angles) n.push(accord(pose.angles, "angle") + " : les deux côtés partagent le même poteau, compté une fois.");
    if (coupes) n.push(coupes + " panneau(x) à recouper en bout de côté (poteaux tous les 1,89 m : 1,80 m de panneau + 9 cm de poteau).");
    return { chiffres: [[m(Lc), "de clôture (côtés " + nomMurs(c.p, c.murs) + ")"], [pan + " panneaux", "de 1,80 m"], [poteaux + " poteaux", ""]],
      table: [fmt(Lc / 100, 2) + " ÷ 1,80 ≈ " + pan, String(poteaux), poteaux + " à " + 2 * poteaux + " sacs"],
      materiel: { "Poteaux": String(poteaux), "Panneaux": String(pan), "Béton prêt à gâcher": poteaux + " à " + 2 * poteaux + " sacs" },
      notes: n, plan: { murs: c.murs }, pose: pose };
  } };
  G["ruban-led"] = { types: ["cuisine", "sejour", "chambre"], murs: "plusieurs", calcul: function (c) {
    var plans = equip(c.p, ["plan-travail"]), Lr = plans.length ? plans.reduce(function (s, e) { return s + (e.w || 200); }, 0) : longueurMurs(c.p, c.murs);
    var W = Lr / 100 * 9.6, alim = W * 1.2, A = alim / 12, alimW = [12, 24, 36, 48, 60, 72, 100, 150].filter(function (x) { return x >= alim; })[0] || Math.ceil(alim);
    return { chiffres: [[m(Lr), plans.length ? "sous les meubles hauts, au-dessus du plan de travail" : "le long des murs " + nomMurs(c.p, c.murs)], [fmt(W, 1) + " W", "à 9,6 W/m"], [alimW + " W", "d'alimentation"]],
      table: [fmt(Lr / 100, 2) + " × 9,6 = " + fmt(W, 1) + " W", fmt(alim, 0) + " W : prendre " + alimW + " W ou plus", fmt(alimW, 0) + " ÷ 12 = " + fmt(alimW / 12, 1) + " A"],
      materiel: { "Ruban LED 12 V": m(Lr) }, notes: Lr > 500 ? ["Plus de 5 m : alimente le ruban par les deux bouts, sinon la fin éclaire moins."] : [], plan: { murs: plans.length ? [] : c.murs },
      pose: poseRuban(c.p, c.murs) };
  } };

  // La pièce (et les murs) sur lesquels le guide calcule : ceux choisis, sinon les plus probables.
  function contexte(cfg, l, choix) {
    var pieces = l.pieces, p = null;
    if (!cfg.maison) {
      p = pieces.filter(function (q) { return q.id === choix.piece; })[0] ||
        (cfg.types && cfg.types.map(function (t) { return pieces.filter(function (q) { return q.type === t; })[0]; }).filter(Boolean)[0]) || pieces[0];
    }
    var ms = p ? L.murs(p) : [], murs = null;
    if (p && cfg.murs) {
      murs = (choix.piece === p.id && choix.murs ? choix.murs : null);
      if (murs) murs = murs.filter(function (i) { return i < ms.length && !ms[i].ouvert; });   // un côté ouvert n'est pas un mur
      if (!murs || !murs.length) murs = cfg.murDefaut ? cfg.murDefaut(p) : cfg.murs === "tous" ? ms.filter(p.type === "exterieur" && Object.keys(p.ouverts || {}).length ? function (x) { return p.ouverts[x.i]; } : function (x) { return !x.ouvert; }).map(function (x) { return x.i; }) : [L.plusLongMur(p)];
      if (murs.length === 1 && ms[murs[0]].ouvert) murs = [L.plusLongMur(p)];
    }
    return { p: p, ms: ms, murs: murs };
  }

  if (window.ChezToiRenovation) window.ChezToiRenovation(G, { L: L, sup: sup, largeurPortes: largeurPortes, temps: temps });   // chez-toi-renovation.js

  // Dépannages : la taille de la pièce ne change rien aux quantités. Sans plan, on n'invite pas à dessiner ses cotes
  // (audit du 19/12, B14) ; avec un plan, le guide dit quand même où couper l'eau ou le courant.
  ["remplacer-siphon", "mitigeur-lavabo", "cartouche-mitigeur", "detartrer-mousseur", "flexible-douche", "deboucher-evier", "deboucher-wc", "chasse-eau",
    "remplacer-prise", "interrupteur-simple", "va-et-vient", "couper-courant-vat", "disjoncteur-saute", "reperer-circuits",
    "purger-radiateur", "tete-thermostatique", "entretenir-vmc", "couper-eau"].forEach(function (k) { if (G[k]) G[k].depannage = true; });

  // Le même calcul, sans affichage : le tutoriel, le chantier et les étapes de l'appli s'en servent (calcul.html, site).
  // o (facultatif) : ce qu'un chantier garde pour lui. murs : { pièce : [numéros] ou "tous" } ; cotes : ses mesures (plafond).
  function calculer(s, piece, o) {
    var cfg = G[s];
    if (!cfg) return null;
    o = o || {};
    var l = L.charger(), cotes = cfg.cotes && o.cotes ? o.cotes : null, vide = { maison: !!cfg.maison, depannage: !!cfg.depannage, piece: "", nom: "", surface: 0,
      pieces: cfg.maison ? [] : l.pieces.map(function (q) { return [q.id, q.nom]; }), chiffres: [], liste: [], etapes: {}, durees: {} };
    if (piece && piece.indexOf(",") >= 0 && !cfg.maison) return ensemble(s, cfg, l, piece.split(","), o, vide);
    var trouvee = l.pieces.filter(function (q) { return q.id === piece; })[0], mesuree = cotes ? cfg.cotes.piece(trouvee, cotes) : null;
    if (!mesuree) {
      // Rien à calculer : pas de plan, ou la pièce du chantier n'est plus dans le plan (on ne la remplace pas par une autre).
      if (!l.pieces.length) vide.sansPiece = true; else if (piece && !trouvee && !cfg.maison) vide.pieceDisparue = true;
      if (vide.sansPiece || vide.pieceDisparue) { if (cotes) { vide.phrases = cfg.cotes.phrases(cotes, null); vide.alertes = cfg.cotes.alertes(cotes); } return vide; }
    }
    // Un chantier garde sa pièce : elle passe avant le dernier choix fait dans le guide.
    var choix = l.choix[s] || {};
    if (piece && choix.piece !== piece) choix = { piece: piece };
    var x = mesuree ? { p: mesuree, ms: L.murs(mesuree), murs: null } : contexte(cfg, l, choix), gardes = x.p && o.murs && o.murs[x.p.id];
    if (gardes) x = contexte(cfg, l, { piece: x.p.id, murs: gardes === "tous" ? x.ms.map(function (mu) { return mu.i; }) : gardes });
    var r = cfg.calcul({ l: l, p: x.p, pieces: l.pieces, murs: x.murs || [], cotes: cotes }) || {};
    var p = x.p || r.piece || null, avecMurs = !!(cfg.murs && x.p && !mesuree);
    var liste = r.liste || Object.keys(r.materiel || {}).map(function (n) { return [n, r.materiel[n]]; }), murs = {};
    if (avecMurs) murs[x.p.id] = x.murs;
    return { piece: p && !cfg.maison ? p.id : "", nom: cfg.maison ? "tout ton logement" : p.nom, surface: p && !cfg.maison ? L.surfaceSol(p) : 0,
      pieces: vide.pieces, chiffres: r.chiffres || [], liste: liste, etapes: r.etapes || {}, durees: r.durees || {},
      murs: murs, choixMurs: !avecMurs ? "" : cfg.murs === "un" ? "un" : "plusieurs",
      mursPossibles: avecMurs ? x.ms.filter(function (mu) { return !mu.ouvert; }).map(function (mu) { return [x.p.id, mu.i, mu.lettre, m(mu.long)]; }) : [],
      mesuree: !!mesuree, phrases: r.phrases || {}, alertes: cotes ? cfg.cotes.alertes(cotes) : [] };
  }
  // Plusieurs pièces (un étage, tout le logement) : le calcul de chacune, puis les totaux. Une phrase s'additionne nombre
  // par nombre quand les pièces disent la même chose (« 108 vis de 25 mm et 50 de 35 mm ») : les quantités s'ajoutent, les
  // tailles (25 mm, 2,40 m, 50 × 50) restent. Des phrases différentes sont données pièce par pièce, sans rien inventer.
  function nombre(x) { return parseFloat(x.replace(",", ".")); }
  function ecrire(t) { t = Math.round(t * 100) / 100; return fmt(t, t % 1 ? 1 : 0); }
  function sansPluriel(u) { return u.replace(/[sx](?![a-zà-ÿ])/g, ""); }
  function morceler(v) {   // { quantites, forme : la phrase où chaque quantité est un « # » }
    var n = [], forme = String(v).replace(/\d+(?:,\d+)?/g, function (x, i, t) {
      var avant = t.slice(0, i), apres = t.slice(i + x.length);
      if (/(^|[^a-zà-ÿ])(de|en) $/.test(avant) || /× $/.test(avant) || /^ %/.test(apres)) return x;
      n.push(nombre(x)); return "#";
    });
    return { n: n, forme: forme };
  }
  function reunir(valeurs, noms, quoi) {
    var parPiece = function () { return valeurs.map(function (v, i) { return v + " (" + noms[i] + ")"; }).join(" ; "); };
    // un rapport (« 6 lés par rouleau ») n'est pas un total
    if (/^par |chacun|^d'alimentation/.test(quoi || "")) return valeurs.every(function (v) { return v === valeurs[0]; }) ? valeurs[0] : parPiece();
    if (valeurs.length > 1 && valeurs.every(function (v) { return / \([^)]*chacune?\)/.test(v); })) valeurs = valeurs.map(function (v) { return v.replace(/ \([^)]*chacune?\)/, ""); });
    var lus = valeurs.map(morceler);
    if (!lus.every(function (x) { return x.n.length && sansPluriel(x.forme) === sansPluriel(lus[0].forme); })) return parPiece();
    var forme = lus.reduce(function (a, x) { return x.forme.length > a.length ? x.forme : a; }, ""), k = 0;
    var totaux = lus[0].n.map(function (x, i) { return lus.reduce(function (s, y) { return s + y.n[i]; }, 0); });
    var boite = /# bo[iî]tes? de (\d+)\)/.exec(forme); if (boite) totaux[1] = Math.ceil(totaux[0] / +boite[1]);   // une boîte entamée sert à la pièce d'après
    return forme.replace(/#( [a-zà-ÿ]+(?![a-zà-ÿ(]))?/g, function (t, mot) {
      var n = totaux[k++]; mot = mot || "";
      if (n >= 2 && mot.length > 3 && !/[sxz]$/.test(mot) && !/^ (dont|pour|par|avec)$/.test(mot)) mot += /(au|eu)$/.test(mot) ? "x" : "s";
      return ecrire(n) + mot;
    });
  }
  // Ce qui manque quand on a déjà « acquis » et qu'il faut « voulu » : "" si ce qu'on a suffit, null si les deux ne se
  // comparent pas. La même règle que Quantites.kt (appli) ; ici pour le site. Les deux passent les mêmes essais.
  function lireQuantite(q) {
    var t = String(q).replace(/ ?\([^)]*\)/g, "").replace(/ (pour|en) \d(?:,\d|[^;,+])*/g, "").trim(), a = [], n = [];
    t.replace(/\d+(?:,\d+)?/g, function (x, i) {
      var avant = t.slice(0, i), apres = t.slice(i + x.length);
      if (!/(^|[^a-zà-ÿ])(de|longueur) $/.test(avant) && !/× $/.test(avant) && !/^ %/.test(apres) && !/^ à \d/.test(apres)) { a.push([i, i + x.length]); n.push(nombre(x)); }
      return x;
    });
    var forme = t; a.slice().reverse().forEach(function (p) { forme = forme.slice(0, p[0]) + "#" + forme.slice(p[1]); });
    return { n: n, forme: sansPluriel(forme.replace(/\d+(,\d+)? à #/g, "#")),
      suites: a.map(function (p, i) { return t.slice(p[1], a[i + 1] ? a[i + 1][0] : t.length).replace(/( et| \+| ;|,)? ?$/, ""); }) };
  }
  function manque(acquis, voulu) {
    var a = lireQuantite(acquis), v = lireQuantite(voulu), sansUnite = a.n.length === 1 && v.n.length === 1 && (a.forme === "#" || v.forme === "#");
    if (!v.n.length || a.n.length !== v.n.length || !(sansUnite || a.forme === v.forme)) return acquis === voulu ? "" : null;
    return v.n.map(function (x, i) {
      var d = Math.round((x - a.n[i]) * 10) / 10;
      return x > a.n[i] + 1e-6 ? String(d).replace(".", ",") + (d < 2 ? v.suites[i].replace(/^( (?!vis)[a-zà-ÿ]{3,})[sx](?![a-zà-ÿ])/, "$1") : v.suites[i]) : "";
    }).filter(Boolean).join(" et ");
  }
  function enMinutes(d) { var x = /^(?:(\d+) h(?: (\d+))?|(\d+) min)(.*)$/.exec(d); return x ? { n: x[3] ? +x[3] : +x[1] * 60 + (+x[2] || 0), suite: x[4] } : null; }
  function ensemble(s, cfg, l, ids, o, vide) {
    var presentes = ids.filter(function (id) { return l.pieces.some(function (p) { return p.id === id; }); });
    if (!l.pieces.length) { vide.sansPiece = true; return vide; }
    if (!presentes.length) { vide.pieceDisparue = true; return vide; }
    var rs = presentes.map(function (id) { return calculer(s, id, { murs: o.murs }); }), manquantes = ids.length - presentes.length;
    if (rs.length === 1) { rs[0].manquantes = manquantes; return rs[0]; }
    // listes : une par pièce ; rend [nom, total] dans l'ordre d'arrivée (cle, val : les colonnes du nom et de la valeur).
    function fusion(listes, cle, val, quoi) {
      var ordre = [], t = {};
      listes.forEach(function (liste, i) { (liste || []).forEach(function (x) { var k = quoi ? x[cle].replace(/ \((murs?|côtés?) [^)]*\)/, "") : x[cle]; if (!t[k]) { t[k] = { v: [], n: [], x: x }; ordre.push(k); } t[k].v.push(x[val]); t[k].n.push(rs[i].nom); }); });
      return ordre.map(function (k) {
        // les pots se choisissent sur le total des litres, pas pièce par pièce
        if (quoi && k === "en pots") return [k, pots(rs.reduce(function (a, r) { return a + nombre(r.chiffres[1][0]); }, 0))];
        return [k, reunir(t[k].v, t[k].n, quoi ? k : "")].concat(t[k].x.slice(2));
      });
    }
    // Du bois ici, du béton là : une seule ligne de suspentes, qui dit ce qu'il faut pour chacun.
    function suspentes(liste) {
      var sus = liste.filter(function (x) { return /^Suspentes/.test(x[0]); });
      if (sus.length < 2) return liste;
      var une = ["Suspentes", sus.map(function (x) { return (x[0].replace(/^Suspentes ?/, "") || "à préciser") + " : " + x[1]; }).join(" ; ")];
      return liste.map(function (x) { return x === sus[0] ? une : x; }).filter(function (x) { return sus.indexOf(x) < 1; });
    }
    var etapes = {}, durees = {}, murs = {};
    rs.forEach(function (r) {
      Object.keys(r.etapes).forEach(function (t) { etapes[t] = etapes[t] || suspentes(fusion(rs.map(function (q) { return q.etapes[t]; }), 0, 1)); });
      Object.keys(r.durees).forEach(function (t) {
        if (durees[t]) return;
        var d = rs.map(function (q) { return q.durees[t] && enMinutes(q.durees[t]); }).filter(Boolean);
        durees[t] = enHeures(d.reduce(function (a, x) { return a + x.n; }, 0)) + d.reduce(function (a, x) { return x.suite.length > a.length ? x.suite : a; }, "");
      });
      Object.keys(r.murs).forEach(function (i) { murs[i] = r.murs[i]; });
    });
    return { piece: presentes.join(","), nom: rs.map(function (r) { return r.nom; }).join(", "), surface: rs.reduce(function (a, r) { return a + r.surface; }, 0), manquantes: manquantes,
      pieces: rs[0].pieces, chiffres: fusion(rs.map(function (r) { return r.chiffres; }), 1, 0, true).map(function (x) { return [x[1], x[0]]; }), liste: suspentes(fusion(rs.map(function (r) { return r.liste; }), 0, 1)), etapes: etapes, durees: durees,
      murs: murs, choixMurs: rs[0].choixMurs, mursPossibles: [].concat.apply([], rs.map(function (r) { return r.mursPossibles; })), phrases: {}, alertes: [] };
  }

  // Le calcul complet d'un guide pour la vue 3D à tes cotes : la pièce, les murs choisis, ce que le guide affiche
  // (chiffres) et la pose. l : le logement (le tien, ou une pièce d'exemple) ; null sans pièce.
  function detail(s, l) {
    var cfg = G[s];
    if (!cfg || cfg.maison) return null;
    l = l || L.charger();
    if (!l.pieces.length) return null;
    var x = contexte(cfg, l, l.choix[s] || {});
    if (!x.p) return null;
    var r = cfg.calcul({ l: l, p: x.p, pieces: l.pieces, murs: x.murs || [] }) || {};
    return { p: x.p, murs: x.murs || [], r: r, cfg: cfg };
  }
  // Les guides qui ont leur vue 3D à tes cotes (3d/cotes.html).
  var COTES3D = ["peindre-mur", "preparer-mur", "peindre-plafond", "papier-peint", "parquet-flottant", "poser-plinthes", "credence-faience", "joints-carrelage",
    "dalles-sable", "cloture-panneaux", "ruban-led"];
  window.ChezToi = { calculer: calculer, manque: manque, detail: detail, COTES3D: COTES3D,
    pose: { ouvertures: ouvertures, libres: libres, les: poseLes, parquet: poseParquet, plinthes: posePlinthes, credence: poseCredence, carrelage: poseCarrelage, cloture: poseCloture } };
  if (window.CHEZTOI_SEUL) return;

  var cfg = G[slug];
  if (!cfg) return;

  // ------------------------------------------------------------ affichage
  var bloc = document.createElement("section");
  bloc.className = "chez-toi";
  var ancre = null;
  document.querySelectorAll("h2").forEach(function (h) { if (!ancre && cfg.avant && h.textContent.indexOf(cfg.avant) === 0) ancre = h; });
  if (!ancre) ancre = document.querySelector("h2");
  if (!ancre) return;
  ancre.parentNode.insertBefore(bloc, ancre);
  // Ce que le guide disait au départ, pour revenir à l'exemple si le logement est vidé.
  var depart = { cartes: {}, colonne: null, caches: [] };
  document.querySelectorAll(".materiel > div").forEach(function (d) {
    var b = d.querySelector("section > b"), i = d.querySelector("section > i");
    if (b) depart.cartes[b.textContent.trim()] = { el: d, b: b, nom: b.innerHTML, i: i, texte: i ? i.innerHTML : "" };
  });
  var tableAdapter = null;
  document.querySelectorAll("h2").forEach(function (h) {
    if (/^Adapter à/.test(h.textContent)) { var t = h.nextElementSibling; while (t && t.tagName !== "TABLE" && t.tagName !== "H2") t = t.nextElementSibling; if (t && t.tagName === "TABLE") tableAdapter = t; }
  });
  var texteMat = null;
  document.querySelectorAll("h2").forEach(function (h) { if (/^Le matériel à acheter/.test(h.textContent) && h.nextElementSibling && h.nextElementSibling.tagName === "P") texteMat = { el: h.nextElementSibling, texte: h.nextElementSibling.innerHTML }; });

  function lien(params) { return "logement.html?retour=" + encodeURIComponent(slug + ".html#chez-toi") + (params || ""); }

  // Le guide s'ouvre en version générale : ni pièce, ni invitation à saisir ses cotes. L'appli le règle avec sa roue crantée
  // (Reglage.kt) ; sur le site, la roue est dans la page et le choix reste dans le navigateur.
  var REGLES = "aplomb-tutos-regles", roue = null;
  function guidesRegles() { try { return JSON.parse(localStorage.getItem(REGLES)) || []; } catch (e) { return []; } }
  // Le site qui affiche ce guide (web/src/app.js) : le chantier en cours décide, comme dans l'appli.
  function site() { try { return window.parent !== window && window.parent.AplombReglage || null; } catch (e) { return null; } }
  function regle() {
    if (window.AplombLogement) return !AplombLogement.regle || AplombLogement.regle() !== false;
    return site() ? site().lire(slug) : guidesRegles().indexOf(slug) >= 0;
  }
  function regler(oui) {
    if (site()) site().ecrire(slug, oui);
    var liste = guidesRegles().filter(function (s) { return s !== slug; }); if (oui) liste.push(slug);
    try { localStorage.setItem(REGLES, JSON.stringify(liste)); } catch (e) { }
    afficher();
    if (oui) bloc.scrollIntoView({ block: "start" });
  }
  function poserRoue() {
    if (window.AplombLogement || !document.querySelector("header")) return;
    if (!roue) {
      roue = document.createElement("button"); roue.type = "button"; roue.className = "ct-roue"; roue.innerHTML = "<i class=pic-roue></i>";
      roue.addEventListener("click", function () { regler(!regle()); });
      document.querySelector("header").appendChild(roue);
    }
    var oui = regle();
    roue.setAttribute("aria-pressed", oui ? "true" : "false");
    roue.setAttribute("aria-label", oui ? "Revenir au guide général" : "Régler ce guide à mon chantier");
  }

  function afficher() {
    var l = L.charger(), choix = l.choix[slug] || {};
    var pieces = l.pieces;
    bloc.id = "chez-toi";
    remettre(); poserRoue();
    bloc.style.display = regle() ? "" : "none";
    if (!regle()) { bloc.innerHTML = ""; return; }
    if (!pieces.length) {
      // Dépannage : rien à recalculer ; une seule ligne, discrète, pour qui veut savoir où couper.
      if (cfg.depannage) { bloc.innerHTML = '<p>Si tu dessines ton logement, ce guide te dira où couper l\'eau ou le courant. <a href="' + lien(cfg.types ? "&type=" + cfg.types.join(",") : "") + '">Mon plan</a></p>'; return; }
      bloc.innerHTML = '<b class="ct-titre">Adapte ce guide à chez toi</b><p>Dessine ' + (cfg.maison ? "ton logement" : "ta pièce") + " une fois (murs, portes, arrivées d'eau, prises…) : ce guide refait ses calculs, son plan et ses quantités avec tes cotes.</p>" +
        '<a class="ct-bouton" href="' + lien(cfg.types ? "&type=" + cfg.types.join(",") : "") + '">Entrer mes cotes</a>' +
        (COTES3D.indexOf(slug) >= 0 ? ' <button type="button" class="ct-bouton leger" data-3d="cotes.html?guide=' + slug + '" data-titre="L\'exemple en 3D">Voir l\'exemple en 3D</button>' : "");
      return;
    }
    var x = contexte(cfg, l, choix), p = x.p, ms = x.ms, mursChoisis = x.murs;
    var ctx = { l: l, p: p, pieces: l.pieces, murs: mursChoisis || [] }, r = cfg.calcul(ctx) || {};
    if (r.piece && cfg.maison) p = r.piece;
    var h = '<div class="ct-tete"><b class="ct-titre">Chez toi</b>';
    if (!cfg.maison) {
      h += '<select aria-label="Pièce">' + pieces.map(function (q) { return '<option value="' + q.id + '"' + (q === p ? " selected" : "") + ">" + L.echapper(q.nom) + "</option>"; }).join("") + "</select>";
    } else h += '<span class="ct-sous">tout ton logement</span>';
    h += "</div>";
    if (p && cfg.murs) {
      h += '<div class="ct-murs"><span>' + (cfg.murs === "un" ? "Le mur :" : "Les murs :") + "</span>" + ms.map(function (mu) {
        if (mu.ouvert) return "";
        return '<button type="button" data-mur="' + mu.i + '" class="' + (mursChoisis.indexOf(mu.i) >= 0 ? "oui" : "") + '">' + mu.lettre + " <small>" + m(mu.long) + "</small></button>";
      }).join("") + "</div>";
    }
    if (p) {
      var po = r.plan || {};
      h += '<div class="ct-plan">' + L.plan(p, { largeur: 340, hautMax: 360, murs: po.murs, familles: po.familles, calques: po.calques }).svg + "</div>";
    }
    if (r.elevation != null && p) h += '<div class="ct-plan">' + elevation(p, r.elevation, 340, l) + "</div>";
    if (p && COTES3D.indexOf(slug) >= 0) h += '<div class="ct-actions"><button type="button" class="ct-bouton" data-3d="cotes.html?guide=' + slug + '" data-titre="' + L.echapper(p.nom) + ' à tes cotes">Voir en 3D à tes cotes</button></div>';
    if (r.chiffres && r.chiffres.length) h += '<div class="chiffres">' + r.chiffres.map(function (c) { return "<div><b>" + c[0] + "</b>" + c[1] + "</div>"; }).join("") + "</div>";
    if (r.notes && r.notes.length) h += '<ul class="ct-notes">' + r.notes.map(function (n) { return "<li>" + n + "</li>"; }).join("") + "</ul>";
    if (r.supplement) h += r.supplement;
    h += '<div class="ct-actions"><a class="ct-bouton" href="' + lien(p ? "&piece=" + p.id : "") + '">Modifier mes cotes</a>' +
      '<button type="button" class="ct-bouton leger" data-3d="logement.html#' + (p ? p.id : "maison") + '" data-titre="' + L.echapper(p ? p.nom : "Mon logement") + ' en 3D">Voir en 3D</button></div>';
    if (r.materiel) h += '<p class="ct-sous">Les quantités du matériel ci-dessous sont recalculées pour ' + (p ? "« " + L.echapper(p.nom) + " »" : "ton logement") + " (en jaune).</p>";
    bloc.innerHTML = h;

    var sel = bloc.querySelector("select");
    if (sel) sel.addEventListener("change", function () { l.choix[slug] = { piece: sel.value }; L.enregistrer(l); afficher(); });
    bloc.querySelectorAll(".ct-murs button").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = +b.getAttribute("data-mur"), liste = mursChoisis.slice();
        if (cfg.murs === "un") liste = [i];
        else if (liste.indexOf(i) >= 0) { if (liste.length > 1) liste.splice(liste.indexOf(i), 1); }
        else liste.push(i);
        l.choix[slug] = { piece: p.id, murs: liste.sort(function (a, b) { return a - b; }) }; L.enregistrer(l); afficher();
      });
    });
    // Les chiffres de l'exemple, en haut du guide et dans ses dessins, laissent la place aux tiens.
    var tete = [].slice.call(document.querySelectorAll(".chiffres > div")).filter(function (d) { return !d.closest(".chez-toi") && !d.classList.contains("duree-travail"); });
    if (tete.length && /pièce exemple/.test(tete[0].textContent)) {
      depart.tete = tete.map(function (d) { return [d, d.innerHTML]; });
      (r.entete || [[r.chiffres && r.chiffres[0] ? r.chiffres[0][0] : "", "ta pièce"]]).forEach(function (c, i) { if (c[0] && tete[i]) tete[i].innerHTML = "<b>" + c[0] + "</b>" + c[1]; });
    }
    if (r.calepin) {
      var monDebit = window.Calepin.dessin(r.calepin);
      // La liste de débit et le calepinage d'exemple deviennent ceux de la pièce.
      document.querySelectorAll('figure[data-3d="schema.html#plafond_calepinage"]').forEach(function (f) {
        var t = f.nextElementSibling; while (t && t.tagName !== "TABLE" && t.tagName !== "H2") t = t.nextElementSibling;
        var la = document.createElement("div"); la.className = "chez-toi ct-debit"; la.innerHTML = '<b class="ct-titre">Ta pièce : ' + L.echapper(p.nom) + "</b>" + monDebit;
        f.parentNode.insertBefore(la, f);
        cacher(f); if (t && t.tagName === "TABLE") cacher(t);
      });
      // Les vues du guide s'ouvrent aux cotes de la pièce (3d/plafond.html) au lieu de l'exemple.
      document.querySelectorAll('[data-3d^="schema.html#plafond_vue"], [data-3d^="schema.html#plafond_zoom"]').forEach(function (f) {
        f.setAttribute("data-3d", f.getAttribute("data-3d").replace("schema.html#plafond_", "plafond.html#"));
      });
      document.querySelectorAll("h2").forEach(function (h2) {
        if (!/^Liste de débit/.test(h2.textContent)) return;
        cacher(h2); if (h2.nextElementSibling && h2.nextElementSibling.tagName === "TABLE") cacher(h2.nextElementSibling);
      });
    }
    // Les quantités du matériel.
    if (r.materiel) Object.keys(r.materiel).forEach(function (nom) {
      var c = depart.cartes[nom]; if (!c || !c.i) return;
      c.i.innerHTML = r.materiel[nom]; c.el.classList.add("ct-maj");
      if (r.noms && r.noms[nom]) c.b.textContent = r.noms[nom];
    });
    if (r.texteMateriel && texteMat) texteMat.el.innerHTML = r.texteMateriel;
    // La colonne « Chez toi » du tableau des calculs.
    if (r.table && tableAdapter) {
      var tr = tableAdapter.querySelector("thead tr");
      var th = document.createElement("th"); th.className = "ct-col"; th.textContent = "Chez toi"; tr.appendChild(th);
      tableAdapter.querySelectorAll("tbody tr").forEach(function (ligne, k) {
        var td = document.createElement("td"); td.className = "ct-col"; td.innerHTML = r.table[k] != null ? r.table[k] : "—"; ligne.appendChild(td);
      });
    }
  }
  function cacher(el) { el.style.display = "none"; depart.caches.push(el); }
  function remettre() {
    document.querySelectorAll('figure[data-3d^="plafond.html#"]').forEach(function (f) { f.setAttribute("data-3d", f.getAttribute("data-3d").replace("plafond.html#", "schema.html#plafond_")); });
    (depart.tete || []).forEach(function (x) { x[0].innerHTML = x[1]; });
    depart.caches.forEach(function (el) { el.style.display = ""; });
    document.querySelectorAll(".ct-debit").forEach(function (x) { x.remove(); });
    depart.caches = [];
    Object.keys(depart.cartes).forEach(function (nom) { var c = depart.cartes[nom]; if (c.i) c.i.innerHTML = c.texte; c.b.innerHTML = c.nom; c.el.classList.remove("ct-maj"); });
    if (tableAdapter) tableAdapter.querySelectorAll(".ct-col").forEach(function (x) { x.remove(); });
    if (texteMat) texteMat.el.innerHTML = texteMat.texte;
  }
  afficher();
  // De retour de l'éditeur (page remise en cache par le navigateur) : on relit les cotes.
  window.addEventListener("pageshow", function (e) { if (e.persisted) afficher(); });
  window.majChezToi = afficher;
})();
