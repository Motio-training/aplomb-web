/*
 * Meubler une pièce automatiquement (agencement.html) et vérifier qu'on y circule.
 *
 * Les meubles sont de vrais objets du plan (même format que ceux qu'on ajoute à la main) : on peut ensuite
 * les déplacer, tourner, remplacer, redimensionner ou supprimer. Règles tenues à chaque meuble posé :
 *  - dans la pièce, sans chevaucher un autre meuble ni un équipement fixe (évier, radiateur, chaudière...) ;
 *  - jamais dans le battant d'une porte ni dans le passage d'une ouverture ;
 *  - rien de haut devant une fenêtre (au-dessus de l'allège) ;
 *  - la place devant le meuble (portes, tiroirs) reste libre, et il ne bouche pas celle des autres ;
 *  - passage d'au moins 60 cm : depuis la première porte, on doit pouvoir atteindre les autres portes et
 *    l'avant de chaque meuble (grille de 10 cm, un corps de 60 cm de large ; 90 cm si « passages larges ») ;
 *  - un côté ouvert (cuisine ouverte sur le séjour, plan assemblé de maison.js) n'est pas un mur : rien n'y est adossé
 *    et on garde un passage le long de lui.
 * Trois façons de meubler une pièce déjà meublée (meubler(p, b, { mode })) : « completer » garde tout et n'ajoute que ce
 * qui manque ; « variante » garde ce que l'utilisateur a placé ou retouché (m.auto absent) et propose autre chose pour le
 * reste (o.graine) ; « remplacer » repart de zéro (les meubles sur mesure restent toujours).
 * Unités : centimètres, repère de la pièce (comme logement.js).
 */
(function () {
  window.Amenagement = function (Lg, CAT, FAM, outils) {
    var coinsDe = outils.coinsDe, seCoupent = outils.seCoupent, gene = outils.gene;
    var RAD = Math.PI / 180;
    var bruit = null, R_PASSAGE = 30;   // le tirage d'une variante (un décalage par mur) ; demi-largeur du passage
    function tirage(graine) {   // pseudo-hasard reproductible : la même graine redonne la même proposition
      var s = (graine * 2654435761) % 2147483647 || 1;
      return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    }
    // ce qui joue le même rôle : un lit simple déjà là compte comme le lit de la chambre
    function famille(type) { return /^lit/.test(type) ? "lit" : /^(armoire|placard)$/.test(type) ? "rangement" : type; }
    function ouvert(p, mu) { return !!(p.ouverts && p.ouverts[mu.i]); }
    function mursPleins(p) { return Lg.murs(p).filter(function (mu) { return !ouvert(p, mu); }); }

    // Hauteurs occupées par les équipements fixes (cm) ; devant un radiateur ou une chaudière, on laisse de la place.
    var FIXES = { evier: [0, 92, 0], lavabo: [0, 90, 0], douche: [0, 210, 0], baignoire: [0, 60, 0], wc: [0, 80, 0], "lave-linge": [0, 88, 0],
      "plan-travail": [0, 92, 0], "chauffe-eau": [0, 160, 40], radiateur: [0, 80, 30], chaudiere: [100, 200, 60] };
    function angleMur(mu) { return Math.round(Math.atan2(-mu.nx, mu.ny) / RAD); }
    function monde(o, lx, ly) { var r = (o.a || 0) * RAD, c = Math.cos(r), s = Math.sin(r); return [o.x + c * lx - s * ly, o.y + s * lx + c * ly]; }
    function cat(m) { return CAT[m.type] || {}; }
    function auSol(m) { var c = cat(m); return !c.plafond && !c.sol && c.f !== "lumiere" && !c.mural && m.type !== "plaque" && !(m.projet && (m.z || 0) >= 100); }

    // p.gros : ce que le plan du logement pose dans la pièce (escalier, trémie, poteau, gaine), voir grosOeuvre (logement.js)
    function obstaclesFixes(p) {
      return (p.equipements || []).filter(function (e) { var t = Lg.EQUIPEMENTS[e.type]; return t && t.w && FIXES[e.type]; }).map(function (e) {
        var t = Lg.EQUIPEMENTS[e.type], f = FIXES[e.type], w = e.w || t.w, d = e.d || t.d, a = e.a || 0, q = monde({ x: e.x, y: e.y, a: a }, 0, f[2] / 2);
        return { x: q[0], y: q[1], w: w, d: d + f[2], a: a, z0: f[0], z1: f[1], nom: t.nom, type: e.type, e: e };
      }).concat((p.gros || []).map(function (g) { return { x: g.x, y: g.y, w: g.w, d: g.d, a: g.a || 0, z0: 0, z1: 250, nom: g.nom, type: g.type, e: g }; }));
    }
    // Battant des portes et passage devant chaque ouverture (côté pièce).
    function zonesPortes(p) {
      var z = [];
      Lg.murs(p).forEach(function (mu) {
        Lg.ouverturesDuMur(p, mu.i).forEach(function (o) {
          if (o.type === "fenetre") return;
          var prof = o.type === "porte" ? Math.max(o.larg, 80) : o.type === "porte-fenetre" ? Math.max(o.larg / 2 + 20, 70) : 70, t = o.pos + o.larg / 2;
          z.push({ x: mu.a.x + mu.ux * t + mu.nx * prof / 2, y: mu.a.y + mu.uy * t + mu.ny * prof / 2, w: o.larg + 10, d: prof, a: angleMur(mu) });
        });
        // côté ouvert sur une autre pièce : une bande de passage de 70 cm le long de lui
        if (ouvert(p, mu) && mu.long > 40) z.push({ x: mu.a.x + mu.ux * mu.long / 2 + mu.nx * 35, y: mu.a.y + mu.uy * mu.long / 2 + mu.ny * 35, w: Math.max(20, mu.long - 20), d: 70, a: angleMur(mu) });
      });
      return z;
    }
    function zonesFenetres(p) {
      var z = [];
      Lg.murs(p).forEach(function (mu) {
        Lg.ouverturesDuMur(p, mu.i).forEach(function (o) {
          if (o.type !== "fenetre") return;
          var t = o.pos + o.larg / 2;
          z.push({ x: mu.a.x + mu.ux * t + mu.nx * 15, y: mu.a.y + mu.uy * t + mu.ny * 15, w: o.larg, d: 30, a: angleMur(mu), allege: o.allege || 90 });
        });
      });
      return z;
    }
    function contexte(p) {
      return { zones: zonesPortes(p), fenetres: zonesFenetres(p), fixes: obstaclesFixes(p), rates: [], poses: [] };
    }

    // Le meuble m peut-il être là ?
    function possible(p, m, ctx) {
      var c = cat(m), k = coinsDe(m);
      if (k.some(function (q) { return !Lg.dedans(p, q[0], q[1]); })) return false;
      if (c.plafond) return true;
      var z0 = m.z || 0, z1 = z0 + m.h, bas = z0 < 100;
      if (bas && ctx.zones.some(function (z) { return seCoupent(k, coinsDe(z)); })) return false;
      if (m.type === "tapis") return true;
      if (ctx.fixes.some(function (f) { return f.z0 < z1 && z0 < f.z1 && seCoupent(k, coinsDe(f)); })) return false;
      if (m.type === "chaise") return true;
      if (p.meubles.some(function (o) { return o !== m && o.type !== "chaise" && gene(m, o); })) return false;
      if (c.f !== "lumiere" && ctx.fenetres.some(function (f) { return z1 > f.allege - 5 && seCoupent(k, coinsDe(f)); })) return false;
      if (!auSol(m)) return true;
      var dev = c.devant || 0;
      if (dev) {
        var zd = coinsDe(m, dev);
        if (zd.some(function (q) { return !Lg.dedans(p, q[0], q[1]); })) return false;
        if (p.meubles.some(function (o) { return o !== m && auSol(o) && o.type !== "chaise" && seCoupent(zd, coinsDe(o)); })) return false;
        if (ctx.fixes.some(function (f) { return f.z0 < 90 && seCoupent(zd, coinsDe(f)); })) return false;
      }
      // Il ne bouche pas la place devant les autres meubles.
      if (p.meubles.some(function (o) { var d2 = cat(o).devant; return o !== m && d2 && auSol(o) && seCoupent(k, coinsDe(o, d2)); })) return false;
      return true;
    }

    // ------------------------------------------------------------ circulation (passage de 60 cm)
    // Les points d'où l'on se sert d'un meuble (repère du meuble).
    function acces(m) {
      var c = cat(m);
      if (!auSol(m) || /^(chaise|chevet|tablebasse|lampadaire|tapis)$/.test(m.type)) return [];
      if (/^lit/.test(m.type)) return [monde(m, -(m.w / 2 + 40), 0), monde(m, m.w / 2 + 40, 0), monde(m, 0, m.d / 2 + 40)];
      // Canapé, fauteuil : on s'y assoit aussi par le côté (la table basse est devant).
      if (m.type === "canape" || m.type === "fauteuil") return [monde(m, 0, m.d / 2 + 40), monde(m, -(m.w / 2 + 40), m.d / 4), monde(m, m.w / 2 + 40, m.d / 4)];
      if (m.type === "table4" || m.type === "ilot") return [monde(m, 0, m.d / 2 + 40), monde(m, 0, -m.d / 2 - 40), monde(m, m.w / 2 + 40, 0), monde(m, -m.w / 2 - 40, 0)];
      return [monde(m, 0, m.d / 2 + Math.max(40, Math.min(60, (c.devant || 0) / 2)))];
    }
    function circulation(p) {
      var xs = p.coins.map(function (c) { return c.x; }), ys = p.coins.map(function (c) { return c.y; });
      var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys), C = 10, R = 30;
      R = R_PASSAGE;
      var nx = Math.ceil((Math.max.apply(null, xs) - x0) / C), ny = Math.ceil((Math.max.apply(null, ys) - y0) / C), g = new Uint8Array(nx * ny);
      var ms = mursPleins(p);
      var obs = p.meubles.filter(function (o) { return auSol(o) && o.type !== "chaise" && o.type !== "tapis"; }).concat(obstaclesFixes(p).filter(function (f) { return f.z0 < 100; }));
      var pre = obs.map(function (o) { var r = (o.a || 0) * RAD; return [o.x, o.y, Math.cos(r), Math.sin(r), o.w / 2 + R, o.d / 2 + R]; });
      for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) {
        var x = x0 + (i + 0.5) * C, y = y0 + (j + 0.5) * C;
        if (!Lg.dedans(p, x, y)) continue;
        if (ms.some(function (mu) { var t = Math.max(0, Math.min(mu.long, (x - mu.a.x) * mu.ux + (y - mu.a.y) * mu.uy)); return Math.hypot(x - mu.a.x - mu.ux * t, y - mu.a.y - mu.uy * t) < R; })) continue;
        if (pre.some(function (q) { var dx = x - q[0], dy = y - q[1]; return Math.abs(dx * q[2] + dy * q[3]) < q[4] && Math.abs(-dx * q[3] + dy * q[2]) < q[5]; })) continue;
        g[j * nx + i] = 1;
      }
      function proche(x, y) {
        var best = -1, bd = 1e9;
        for (var dj = -2; dj <= 2; dj++) for (var di = -2; di <= 2; di++) {
          var i = Math.floor((x - x0) / C) + di, j = Math.floor((y - y0) / C) + dj;
          if (i < 0 || j < 0 || i >= nx || j >= ny || !g[j * nx + i]) continue;
          if (di * di + dj * dj < bd) { bd = di * di + dj * dj; best = j * nx + i; }
        }
        return best;
      }
      var portes = [];
      Lg.murs(p).forEach(function (mu) {
        if (ouvert(p, mu)) { portes.push({ nom: "le côté ouvert " + Lg.lettre(mu.i), k: proche(mu.a.x + mu.ux * mu.long / 2 + mu.nx * 45, mu.a.y + mu.uy * mu.long / 2 + mu.ny * 45) }); return; }
        Lg.ouverturesDuMur(p, mu.i).forEach(function (o) {
          if (o.type === "fenetre") return;
          var t = o.pos + o.larg / 2;
          portes.push({ nom: (Lg.OUVERTURES[o.type] || {}).nom || "Porte", k: proche(mu.a.x + mu.ux * t + mu.nx * 45, mu.a.y + mu.uy * t + mu.ny * 45) });
        });
      });
      var depart = portes.filter(function (x) { return x.k >= 0; })[0];
      if (!depart) return { ok: !portes.length, bloques: portes.length ? ["l'entrée de la pièce"] : [], sansPorte: !portes.length };
      var vu = new Uint8Array(nx * ny), file = [depart.k]; vu[depart.k] = 1;
      while (file.length) {
        var k = file.pop(), i = k % nx, j = (k - i) / nx;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var a = i + d[0], b = j + d[1]; if (a < 0 || b < 0 || a >= nx || b >= ny) return;
          var kk = b * nx + a; if (g[kk] && !vu[kk]) { vu[kk] = 1; file.push(kk); }
        });
      }
      var bloques = [];
      portes.forEach(function (x) { if (x.k < 0 || !vu[x.k]) bloques.push(x.nom.toLowerCase()); });
      p.meubles.forEach(function (m) {
        var pts = acces(m); if (!pts.length) return;
        if (!pts.some(function (q) { var k = proche(q[0], q[1]); return k >= 0 && vu[k]; })) bloques.push((m.nom || cat(m).nom || "un meuble").toLowerCase());
      });
      return { ok: !bloques.length, bloques: bloques };
    }

    // ------------------------------------------------------------ poser
    function nouveau(type, o) {
      var c = CAT[type];
      var m = { id: Lg.id("m"), type: type, nom: c.nom, x: 0, y: 0, a: 0, w: c.w, d: c.d, h: c.h, z: c.z || 0, c: FAM[c.f].c, auto: true };
      if (c.lm) m.lm = c.lm; if (c.plafond) m.plafond = true;
      for (var k in o || {}) m[k] = o[k];
      return m;
    }
    // Essaie les places dans l'ordre (les meilleures d'abord) ; garde la première qui respecte toutes les règles.
    function poser(p, ctx, type, places, o) {
      if (!CAT[type]) return null;
      // compléter : un meuble de ce type était déjà là ; on s'en sert (les chevets se posent autour du lit existant)
      var fam = famille(type);
      if (ctx.deja && ctx.deja[fam] && ctx.deja[fam].length) return ctx.deja[fam].shift();
      var m = nouveau(type, o), essais = 0, bloquesAvant = ctx.circ;
      var liste = typeof places === "function" ? places(m) : places;
      p.meubles.push(m);
      for (var i = 0; i < liste.length; i++) {
        var q = liste[i]; m.x = Math.round(q.x); m.y = Math.round(q.y); m.a = ((Math.round(q.a) % 360) + 360) % 360;
        if (!possible(p, m, ctx)) continue;
        if (auSol(m) && m.type !== "chaise") {
          if (++essais > 50) break;
          var r = circulation(p);
          if (r.bloques.length > bloquesAvant) continue;
          ctx.circ = r.bloques.length;
        }
        ctx.poses.push(m);
        return m;
      }
      p.meubles.pop();
      if (!(o && o.discret)) ctx.rates.push(CAT[type].nom);
      return null;
    }
    // Places le long des murs, dos au mur, triées par la note (la plus basse d'abord).
    function lelongDesMurs(p, m, note) {
      var r = [];
      mursPleins(p).forEach(function (mu) {
        var a = angleMur(mu), ts = [], decale = bruit ? bruit[mu.i % bruit.length] : 0;
        for (var t = m.w / 2 + 1; t <= mu.long - m.w / 2 - 1; t += 5) ts.push(t);
        if (mu.long - m.w / 2 - 1 > m.w / 2 + 1) ts.push(mu.long - m.w / 2 - 1);
        ts.forEach(function (t) {
          var q = { x: mu.a.x + mu.ux * t + mu.nx * (m.d / 2 + 1), y: mu.a.y + mu.uy * t + mu.ny * (m.d / 2 + 1), a: a, mu: mu, t: t };
          q.n = (note ? note(q, mu, t) : 0) + decale; r.push(q);
        });
      });
      return r.sort(function (a, b) { return a.n - b.n; });
    }
    function dansLeCoin(m, mu, t) { return Math.min(t - m.w / 2, mu.long - t - m.w / 2); }
    function aUnePorte(p, mu) { return Lg.ouverturesDuMur(p, mu.i).some(function (o) { return o.type !== "fenetre"; }); }
    function aUneFenetre(p, mu) { return Lg.ouverturesDuMur(p, mu.i).some(function (o) { return o.type !== "porte" && o.type !== "passage"; }); }
    function distPortes(p, x, y) {
      var d = 1e9;
      Lg.murs(p).forEach(function (mu) { Lg.ouverturesDuMur(p, mu.i).forEach(function (o) { if (o.type === "fenetre") return; var t = o.pos + o.larg / 2; d = Math.min(d, Math.hypot(x - mu.a.x - mu.ux * t, y - mu.a.y - mu.uy * t)); }); });
      return d === 1e9 ? 300 : d;
    }
    function distFenetres(p, x, y) {
      var d = 1e9;
      Lg.murs(p).forEach(function (mu) { Lg.ouverturesDuMur(p, mu.i).forEach(function (o) { if (o.type !== "fenetre" && o.type !== "porte-fenetre") return; var t = o.pos + o.larg / 2; d = Math.min(d, Math.hypot(x - mu.a.x - mu.ux * t, y - mu.a.y - mu.uy * t)); }); });
      return d;
    }
    // distance au plus proche équipement de ce type (prise, antenne...) ; 0 s'il n'y en a aucun dans la pièce
    function distEquip(p, type, x, y) {
      var d = 1e9; (p.equipements || []).forEach(function (e) { if (e.type === type) d = Math.min(d, Math.hypot(x - e.x, y - e.y)); });
      return d === 1e9 ? 0 : Math.min(300, d);
    }
    function centre(p) {
      var xs = p.coins.map(function (c) { return c.x; }), ys = p.coins.map(function (c) { return c.y; });
      var cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, cy = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
      if (Lg.dedans(p, cx, cy)) return [cx, cy];
      var sx = 0, sy = 0; p.coins.forEach(function (c) { sx += c.x; sy += c.y; }); return [sx / p.coins.length, sy / p.coins.length];
    }
    // Place libre au milieu de la pièce (table) : grille de 10 cm, la plus dégagée d'abord.
    function auMilieu(p, m, marge) {
      var xs = p.coins.map(function (c) { return c.x; }), ys = p.coins.map(function (c) { return c.y; }), a0 = angleMur(Lg.murs(p)[0]), r = [];
      var obs = p.meubles.filter(function (o) { return auSol(o) && o !== m; });
      for (var x = Math.min.apply(null, xs) + 20; x < Math.max.apply(null, xs) - 20; x += 10) for (var y = Math.min.apply(null, ys) + 20; y < Math.max.apply(null, ys) - 20; y += 10) {
        if (!Lg.dedans(p, x, y)) continue;
        var deg = 1e9;
        Lg.murs(p).forEach(function (mu) { var t = Math.max(0, Math.min(mu.long, (x - mu.a.x) * mu.ux + (y - mu.a.y) * mu.uy)); deg = Math.min(deg, Math.hypot(x - mu.a.x - mu.ux * t, y - mu.a.y - mu.uy * t)); });
        obs.forEach(function (o) { var r2 = (o.a || 0) * RAD, dx = x - o.x, dy = y - o.y, lx = Math.abs(dx * Math.cos(r2) + dy * Math.sin(r2)) - o.w / 2, ly = Math.abs(-dx * Math.sin(r2) + dy * Math.cos(r2)) - o.d / 2; deg = Math.min(deg, Math.hypot(Math.max(0, lx), Math.max(0, ly))); });
        [a0, a0 + 90].forEach(function (a) { r.push({ x: x, y: y, a: a, n: -deg + (bruit ? bruit[(Math.round(x / 50) * 7 + Math.round(y / 50) * 3 + (a === a0 ? 0 : 1)) % bruit.length] * 0.15 : 0) }); });
      }
      r.sort(function (a, b) { return a.n - b.n; });
      // La table et la place des chaises autour doivent tenir dans la pièce, hors des passages.
      return r.filter(function (q) {
        var big = { x: q.x, y: q.y, a: q.a, w: m.w + 2 * marge[0], d: m.d + 2 * marge[1] }, k = coinsDe(big);
        return k.every(function (c) { return Lg.dedans(p, c[0], c[1]); }) && !obs.some(function (o) { return seCoupent(k, coinsDe(o)); });
      });
    }

    // ------------------------------------------------------------ éclairage
    function lux(p) { return { cuisine: 300, sejour: 150, chambre: 150, bureau: 400, garage: 500, buanderie: 200, sdb: 250, entree: 100, wc: 100 }[p.type] || 0; }
    function lumens(p) { return p.meubles.reduce(function (s, m) { return s + (m.lm || 0); }, 0); }
    function completerLumiere(p, ctx, type) {
      var besoin = lux(p) * Lg.surfaceSol(p) / 0.5, lm = CAT[type].lm, n = Math.ceil((besoin - lumens(p)) / lm);
      if (n <= 0) return;
      n = Math.min(n, type === "reglette" ? 8 : 10);
      var xs = p.coins.map(function (c) { return c.x; }), ys = p.coins.map(function (c) { return c.y; });
      var X0 = Math.min.apply(null, xs), X1 = Math.max.apply(null, xs), Y0 = Math.min.apply(null, ys), Y1 = Math.max.apply(null, ys);
      // Une grille régulière qui donne à peu près n points dans la pièce.
      var pts = [];
      for (var pas = Math.sqrt((X1 - X0) * (Y1 - Y0) / n); pas > 40; pas *= 0.9) {
        pts = [];
        for (var x = X0 + pas / 2; x < X1; x += pas) for (var y = Y0 + pas / 2; y < Y1; y += pas) if (Lg.dedans(p, x, y) && distMur(p, x, y) > 40) pts.push([x, y]);
        if (pts.length >= n) break;
      }
      pts.slice(0, n).forEach(function (q) { poser(p, ctx, type, [{ x: q[0], y: q[1], a: angleMur(Lg.murs(p)[0]) }], { discret: true }); });
    }
    function distMur(p, x, y) { var d = 1e9; Lg.murs(p).forEach(function (mu) { var t = Math.max(0, Math.min(mu.long, (x - mu.a.x) * mu.ux + (y - mu.a.y) * mu.uy)); d = Math.min(d, Math.hypot(x - mu.a.x - mu.ux * t, y - mu.a.y - mu.uy * t)); }); return d; }

    // ------------------------------------------------------------ par usage de pièce
    function table(p, ctx, places) {
      var m = nouveau("table4"), chaises = 4;
      var liste = auMilieu(p, m, [55, 55]);
      if (!liste.length) { liste = auMilieu(p, m, [0, 55]); chaises = 2; }
      var t = poser(p, ctx, "table4", liste.slice(0, 400));
      if (!t) return null;
      var pos = chaises === 4 ? [[-t.w / 4, -1], [t.w / 4, -1], [-t.w / 4, 1], [t.w / 4, 1]] : [[0, -1], [0, 1]];
      pos.slice(0, places || 4).forEach(function (q) {
        var c = monde(t, q[0], q[1] * (t.d / 2 + 10));
        poser(p, ctx, "chaise", [{ x: c[0], y: c[1], a: (t.a || 0) + (q[1] > 0 ? 180 : 0) }], { discret: true });
      });
      return t;
    }
    function salon(p, ctx, b) {
      var cn = poser(p, ctx, "canape", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return -mu.long * 2 + Math.abs(t - mu.long / 2) + (aUnePorte(p, mu) ? 300 : 0); }); });
      var tb = null;
      if (cn) {
        var c1 = monde(cn, 0, cn.d / 2 + 45 + 30);
        tb = poser(p, ctx, "tablebasse", [{ x: c1[0], y: c1[1], a: cn.a }, (function () { var c2 = monde(cn, 0, cn.d / 2 + 35 + 30); return { x: c2[0], y: c2[1], a: cn.a }; })()]);
        if (tb) poser(p, ctx, "tapis", [{ x: tb.x, y: tb.y, a: tb.a }], { discret: true });
        // Le meuble TV en face du canapé.
        var r = cn.a * RAD, fx = -Math.sin(r), fy = Math.cos(r);
        poser(p, ctx, "meubletv", function (m) { return lelongDesMurs(p, m, function (q, mu) { var face = mu.nx * fx + mu.ny * fy < -0.7; return (face ? 0 : 1000) + Math.abs((q.x - cn.x) * mu.ux + (q.y - cn.y) * mu.uy) + distEquip(p, "prise", q.x, q.y) * 0.4; }); });
        if (tb) [1, -1].some(function (s) { var c3 = monde(tb, s * (tb.w / 2 + 45 + 42), 0); return poser(p, ctx, "fauteuil", [{ x: c3[0], y: c3[1], a: tb.a + s * 90 }], { discret: true }); });
        [1, -1].some(function (s) { var c4 = monde(cn, s * (cn.w / 2 + 22), -cn.d / 2 + 22); return poser(p, ctx, "lampadaire", [{ x: c4[0], y: c4[1], a: cn.a }], { discret: true }); });
      }
      if (b.rangement !== false) poser(p, ctx, "biblio", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t); }); });
      var tab = null;
      if (b.repas || (b.repas == null && Lg.surfaceSol(p) >= 22)) tab = table(p, ctx);
      if (tab) poser(p, ctx, "suspension", [{ x: tab.x, y: tab.y, a: tab.a }], { discret: true });
      if (b.bureau) coinBureau(p, ctx, true);
      var c = centre(p); poser(p, ctx, "plafonnier", [{ x: c[0], y: c[1], a: 0 }], { discret: true });
      completerLumiere(p, ctx, "spot");
    }
    function coinBureau(p, ctx, demande) {
      var bu = poser(p, ctx, "bureau", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return Math.min(400, distFenetres(p, q.x, q.y)) + dansLeCoin(m, mu, t) * 0.2 + distEquip(p, "prise", q.x, q.y) * 0.3; }); }, { discret: !demande });
      if (bu) { var c = monde(bu, 0, bu.d / 2 + 15); poser(p, ctx, "chaise", [{ x: c[0], y: c[1], a: bu.a + 180 }], { discret: true }); }
      return bu;
    }
    function chambre(p, ctx, b) {
      var court = Math.min.apply(null, Lg.murs(p).map(function (mu) { return mu.long; }));
      var lit = b.couchage === "simple" ? "lit90" : b.couchage === "double" ? "lit140" : (Lg.surfaceSol(p) >= 9 && court >= 270 ? "lit140" : "lit90");
      var l1 = poser(p, ctx, lit, function (m) { return lelongDesMurs(p, m, function (q, mu, t) {
        var cote = dansLeCoin(m, mu, t);
        return (aUnePorte(p, mu) ? 300 : 0) + (lit === "lit140" ? Math.abs(t - mu.long / 2) + (cote < 65 ? 200 : 0) : cote * 0.5) - Math.min(400, distPortes(p, q.x, q.y)) * 0.3 + distEquip(p, "prise", q.x, q.y) * 0.15;
      }); });
      if (!l1 && lit === "lit140") l1 = poser(p, ctx, "lit90", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t) * 0.5; }); });
      if (l1) [1, -1].forEach(function (s) {
        var cv = CAT.chevet, c = monde(l1, s * (l1.w / 2 + cv.w / 2 + 3), -l1.d / 2 + cv.d / 2 + 1);
        if (poser(p, ctx, "chevet", [{ x: c[0], y: c[1], a: l1.a }], { discret: true })) {
          var ap = monde(l1, s * (l1.w / 2 + cv.w / 2 + 3), -l1.d / 2 + 7);
          poser(p, ctx, "applique", [{ x: ap[0], y: ap[1], a: l1.a }], { discret: true, z: 120 });
        }
      });
      var rang = poser(p, ctx, Lg.surfaceSol(p) >= 10 ? "armoire" : "placard", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t); }); });
      if (!rang && Lg.surfaceSol(p) >= 10) poser(p, ctx, "placard", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t); }); });
      if (b.rangement || (b.rangement == null && Lg.surfaceSol(p) >= 12)) poser(p, ctx, "commode", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t) * 0.5; }); });
      if (b.bureau || (b.bureau == null && Lg.surfaceSol(p) >= 13)) coinBureau(p, ctx, b.bureau);
      var c = centre(p); poser(p, ctx, "plafonnier", [{ x: c[0], y: c[1], a: 0 }], { discret: true });
      completerLumiere(p, ctx, "spot");
    }
    function cuisine(p, ctx, b) {
      var evier = ctx.fixes.filter(function (f) { return f.type === "evier"; })[0], ancre = evier ? { x: evier.e.x, y: evier.e.y, w: evier.w, a: evier.a } : null;
      var bas = [];
      function suivant(type, o) {
        var m = poser(p, ctx, type, function (m) { return lelongDesMurs(p, m, function (q, mu, t) {
          if (!ancre) return dansLeCoin(m, mu, t) + (aUnePorte(p, mu) ? 100 : 0) - mu.long * 0.1;
          return Math.abs(Math.hypot(q.x - ancre.x, q.y - ancre.y) - (m.w + ancre.w) / 2) + (q.a !== ancre.a ? 60 : 0);
        }); }, o);
        if (m) { ancre = m; if (type === "bas60" || type === "lv") bas.push(m); }
        return m;
      }
      var ordre = evier ? ["lv", "bas60", "bas60", "frigo", "bas60"] : ["frigo", "bas60", "lv", "bas60", "bas60"];
      if (Lg.surfaceSol(p) >= 10) ordre.push("colonne");
      var plaque = null;
      ordre.forEach(function (t, i) { var m = suivant(t, { discret: i > 3 }); if (m && t === "bas60" && !plaque && bas.length >= 2) plaque = m; });
      if (!plaque) plaque = bas.filter(function (m) { return m.type === "bas60"; })[0];
      if (plaque) { var pq = monde(plaque, 0, 2); p.meubles.push(nouveau("plaque", { x: Math.round(pq[0]), y: Math.round(pq[1]), a: plaque.a })); ctx.poses.push(p.meubles[p.meubles.length - 1]); }
      // Au mur : meubles hauts au-dessus des meubles bas (pas devant une fenêtre), la hotte au-dessus de la plaque.
      bas.concat(evier ? [{ x: evier.e.x, y: evier.e.y, a: evier.a, w: evier.w, d: evier.d - 0, evier: true }] : []).forEach(function (m) {
        var haut = m === plaque ? "hotte" : "haut60", c = CAT[haut], q = monde(m, 0, -m.d / 2 + c.d / 2 + (m.evier ? 0 : 0));
        if (m.evier) { [-1, 1].forEach(function (s) { var q2 = monde(m, s * m.w / 4, -(FIXES.evier[2] + m.d) / 2 + c.d / 2); poser(p, ctx, haut, [{ x: q2[0], y: q2[1], a: m.a }], { discret: true }); }); return; }
        var h = poser(p, ctx, haut, [{ x: q[0], y: q[1], a: m.a }], { discret: true });
        if (h && haut === "haut60") { var rq = monde(h, 0, h.d / 2 - 3); poser(p, ctx, "ruban", [{ x: rq[0], y: rq[1], a: h.a }], { discret: true, w: 60, lm: 300 }); }
      });
      if (b.repas !== false && Lg.surfaceSol(p) >= 9) { var t = table(p, ctx); if (t) poser(p, ctx, "suspension", [{ x: t.x, y: t.y, a: t.a }], { discret: true }); }
      var c = centre(p); poser(p, ctx, "plafonnier", [{ x: c[0], y: c[1], a: 0 }], { discret: true });
      completerLumiere(p, ctx, "spot");
      if (!evier) ctx.notes.push("Pas d'évier dessiné dans cette cuisine : ajoute-le dans « Murs » (arrivées d'eau), puis relance pour que les meubles se placent autour.");
    }
    function bureau(p, ctx, b) {
      coinBureau(p, ctx, true);
      poser(p, ctx, "biblio", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t); }); });
      if (b.rangement !== false) poser(p, ctx, "rayonnage", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t); }); }, { discret: true });
      var c = centre(p); poser(p, ctx, "plafonnier", [{ x: c[0], y: c[1], a: 0 }], { discret: true });
      completerLumiere(p, ctx, "spot");
    }
    function garage(p, ctx, b) {
      var e = poser(p, ctx, "etabli", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return -mu.long + Math.abs(t - mu.long / 2) * 0.3 + (aUnePorte(p, mu) ? 300 : 0); }); });
      if (e) {
        var q = monde(e, 0, -e.d / 2 + 2.5); poser(p, ctx, "panneau", [{ x: q[0], y: q[1], a: e.a }], { discret: true });
        [1, -1].some(function (s) { var c = monde(e, s * (e.w / 2 + 40), -e.d / 2 + 23.5); return poser(p, ctx, "servante", [{ x: c[0], y: c[1], a: e.a }], { discret: true }); });
      }
      for (var i = 0; i < (b.rangement === false ? 1 : 2); i++) poser(p, ctx, "rayonnage", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t); }); }, { discret: i > 0 });
      completerLumiere(p, ctx, "reglette");
    }
    function entree(p, ctx, b) {
      poser(p, ctx, "chaussures", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t) * 0.3 + Math.min(300, distPortes(p, q.x, q.y)) * 0.2; }); });
      if (Lg.surfaceSol(p) >= 4 && b.rangement !== false) poser(p, ctx, "placard", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t); }); }, { discret: true });
      var c = centre(p); poser(p, ctx, "plafonnier", [{ x: c[0], y: c[1], a: 0 }], { discret: true });
      completerLumiere(p, ctx, "spot");
    }
    function buanderie(p, ctx, b) {
      var ll = ctx.fixes.filter(function (f) { return f.type === "lave-linge"; })[0];
      if (ll) { var q = monde({ x: ll.e.x, y: ll.e.y, a: ll.a }, 0, -ll.d / 2 + 11); poser(p, ctx, "etagerem", [{ x: q[0], y: q[1], a: ll.a }]); }
      else poser(p, ctx, "etagerem", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t); }); });
      if (b.rangement !== false) poser(p, ctx, "placard", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t); }); }, { discret: true });
      completerLumiere(p, ctx, "reglette");
    }
    function sdb(p, ctx) {
      var lv = ctx.fixes.filter(function (f) { return f.type === "lavabo"; })[0];
      if (lv) { var q = monde({ x: lv.e.x, y: lv.e.y, a: lv.a }, 0, -(lv.d) / 2 + 7); poser(p, ctx, "applique", [{ x: q[0], y: q[1], a: lv.a }], { discret: true }); }
      if (Lg.surfaceSol(p) >= 5) poser(p, ctx, "commode", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t); }); }, { discret: true, nom: "Meuble de rangement", d: 35 });
      var c = centre(p); poser(p, ctx, "plafonnier", [{ x: c[0], y: c[1], a: 0 }], { discret: true });
      completerLumiere(p, ctx, "spot");
    }
    function wc(p, ctx) { var c = centre(p); poser(p, ctx, "plafonnier", [{ x: c[0], y: c[1], a: 0 }], { discret: true }); }

    function salleAManger(p, ctx, b) {
      var t = table(p, ctx); if (t) poser(p, ctx, "suspension", [{ x: t.x, y: t.y, a: t.a }], { discret: true });
      if (b.rangement !== false) poser(p, ctx, "commode", function (m) { return lelongDesMurs(p, m, function (q, mu, t2) { return dansLeCoin(m, mu, t2) * 0.3 + (aUnePorte(p, mu) ? 200 : 0); }); }, { nom: "Buffet", w: 160, d: 45 });
      var c = centre(p); if (!t) poser(p, ctx, "plafonnier", [{ x: c[0], y: c[1], a: 0 }], { discret: true });
      completerLumiere(p, ctx, "spot");
    }
    function dressing(p, ctx) {
      for (var i = 0; i < 3; i++) poser(p, ctx, "dressing", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t) + (aUnePorte(p, mu) ? 300 : 0); }); }, { discret: i > 0 });
      poser(p, ctx, "placard", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t); }); }, { discret: true });
      var c = centre(p); poser(p, ctx, "plafonnier", [{ x: c[0], y: c[1], a: 0 }], { discret: true });
    }
    function reserve(p, ctx) {   // cellier, cave : des rayonnages le long des murs
      for (var i = 0; i < 4; i++) poser(p, ctx, "rayonnage", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return dansLeCoin(m, mu, t) + (aUnePorte(p, mu) ? 200 : 0); }); }, { discret: i > 0 });
      completerLumiere(p, ctx, "reglette");
    }
    function couloir(p, ctx) {
      if (Lg.surfaceSol(p) >= 5) poser(p, ctx, "chaussures", function (m) { return lelongDesMurs(p, m, function (q, mu, t) { return Math.min(300, distPortes(p, q.x, q.y)) * 0.2; }); }, { discret: true });
      completerLumiere(p, ctx, "spot");
    }
    function rien(p, ctx) { ctx.notes.push("Rien à placer automatiquement ici : ajoute ce que tu veux à la main."); }
    function salonSeul(p, ctx, b) { salon(p, ctx, { repas: b.repas === true, bureau: b.bureau, rangement: b.rangement }); }

    var PAR_USAGE = { sejour: salon, salon: salonSeul, "salle-manger": salleAManger, chambre: chambre, cuisine: cuisine, bureau: bureau, garage: garage, atelier: garage,
      entree: entree, couloir: couloir, buanderie: buanderie, cellier: reserve, cave: reserve, sdb: sdb, "salle-eau": sdb, wc: wc, dressing: dressing,
      placard: rien, combles: rien, escalier: rien };
    function usage(p) { return p.usage && PAR_USAGE[p.usage] ? p.usage : p.type; }

    /*
     * Meuble la pièce : les meubles du catalogue déjà posés sont retirés (les meubles sur mesure restent à leur
     * place et sont contournés). b : besoins { repas, bureau, rangement, couchage: "simple" | "double" }.
     * Rend { poses: [meubles], rates: [noms sans place], notes: [...], circulation }.
     */
    function meubler(p, b, o) {
      b = b || {}; o = o || {};
      var mode = o.mode || "remplacer", gardes = [];
      p.meubles = p.meubles || [];
      if (mode === "remplacer") p.meubles = p.meubles.filter(function (m) { return m.projet; });
      else if (mode === "variante") p.meubles = p.meubles.filter(function (m) { return m.projet || !m.auto; });
      gardes = p.meubles.slice();
      R_PASSAGE = b.large ? 45 : 30;
      var tir = o.graine ? tirage(o.graine) : null;
      bruit = tir ? [0, 0, 0, 0, 0, 0, 0, 0].map(function () { return Math.round(tir() * 450); }) : null;
      var ctx = contexte(p); ctx.notes = []; ctx.circ = circulation(p).bloques.length;
      // ce qui est déjà là compte : compléter ne rajoute pas un deuxième lit, une variante garde ce que tu as placé
      if (mode !== "remplacer") { ctx.deja = {}; gardes.forEach(function (m) { if (m.type && CAT[m.type] && !/^(spot|reglette)$/.test(m.type)) (ctx.deja[famille(m.type)] = ctx.deja[famille(m.type)] || []).push(m); }); }
      var f = PAR_USAGE[usage(p)];
      try {
        if (f) f(p, ctx, b);
        else ctx.notes.push("Pas d'aménagement automatique pour ce type de pièce : ajoute les meubles à la main.");
      } finally { bruit = null; R_PASSAGE = 30; }
      var r = { mode: mode, gardes: gardes.length, poses: ctx.poses, rates: ctx.rates, notes: ctx.notes };
      R_PASSAGE = b.large ? 45 : 30; r.circulation = circulation(p); R_PASSAGE = 30;
      return r;
    }
    return { meubler: meubler, usage: usage, circulation: function (p, large) { R_PASSAGE = large ? 45 : 30; var r = circulation(p); R_PASSAGE = 30; return r; },
      possible: function (p, m) { return possible(p, m, contexte(p)); } };
  };
})();
