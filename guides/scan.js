/*
 * Scan d'une pièce à 360° (photos.html, « Scanner la pièce ») : les calculs, sans écran.
 *
 * Le téléphone, au milieu de la pièce, prend une photo tous les 30° en tournant vers la droite (Scan.kt). Pour chaque
 * photo, il note l'orientation de l'appareil : trois vecteurs (devant, droite, haut) dans un repère fixe (est, nord,
 * haut) donné par le gyroscope. La première photo regarde le mur choisi : c'est ce qui accroche ce repère au plan.
 *
 * « Générer » : Claude (avec la clé de l'utilisateur) regarde toutes les photos et rend, en pixels, où sont les coins
 * de la pièce (en bas au sol, en haut au plafond) et les objets. Ensuite, tout se calcule ici :
 *  1. la position du téléphone dans la pièce (x, y, hauteur), le calage de la rotation et la focale : ce qui fait
 *     tomber au mieux les coins du plan sur les coins vus (moindres carrés robustes) ;
 *  2. chaque coin vu est replacé à sa vraie place (direction et angle vers le sol ou le plafond) : les longueurs des
 *     murs en sortent. L'échelle vient de la hauteur sous plafond : mesurée, ou 250 cm supposés (dit dans la note) ;
 *  3. chaque objet est posé sur son mur : le rayon qui part du téléphone vers le pixel coupe le mur (ou le sol pour
 *     un meuble) ; on en tire sa place, sa largeur et sa hauteur, en centimètres ;
 * Les murs, le sol et le plafond en images (vue 3D « En l'état ») sont reconstruits à part, par etat.js.
 * Le résultat entre dans l'analyse des photos (photos.js) comme des photos déjà pointées : rien n'est appliqué sans
 * que l'utilisateur coche la proposition, et tout ce qui vient de Claude est au mieux « estimé ».
 * Unités : centimètres (plan : x à droite, y vers le bas, comme le dessin), radians.
 *
 * Mesure en marchant (ScanAR.kt, ARCore) : scan.ar est vrai. Le téléphone connaît sa place en vrais mètres : il rend
 * les coins de la pièce marqués au sol (scan.coins, mètres, repère est-nord), la hauteur sous plafond visée, et pour
 * chaque photo sa position et son orientation. Ici, rien n'est deviné : poserAR cale ces coins sur ceux du plan (une
 * rotation et un glissement, pas de mise à l'échelle), les longueurs sont les distances entre deux coins marqués, et
 * les objets que Claude repère sont placés depuis la vraie place de chaque photo.
 */
"use strict";
(function () {
  function Lg() { return window.Logement; }
  function Rl() { return window.Releve; }
  function Af() { return window.AffinagePhotos; }
  var NB = 12, PAS = 30, H_TEL = 140;

  // ------------------------------------------------------------ vecteurs
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function moins(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function norme(a) { return Math.hypot(a[0], a[1], a[2]); }
  function unite(a) { var n = norme(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; }
  function r1(v) { return Math.round(v * 10) / 10; }

  // Résout A x = b (Gauss, pivot partiel) ; null si singulier.
  function resoudre(A, b) {
    var n = b.length, M = A.map(function (r, i) { return r.concat([b[i]]); });
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      var t = M[c]; M[c] = M[p]; M[p] = t;
      if (Math.abs(M[c][c]) < 1e-14) return null;
      for (var r2 = c + 1; r2 < n; r2++) { var f = M[r2][c] / M[c][c]; for (var k = c; k <= n; k++) M[r2][k] -= f * M[c][k]; }
    }
    var x = new Array(n);
    for (var i = n - 1; i >= 0; i--) { var s = M[i][n]; for (var j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
    return x;
  }
  // Moindres carrés non linéaires (Levenberg-Marquardt, dérivées numériques). f(q) -> résidus.
  function ajuster(f, q0, pas, iter) {
    var q = q0.slice(), r = f(q), c = carre(r), lam = 1e-3, n = q.length;
    for (var it = 0; it < (iter || 80); it++) {
      var J = [];
      for (var j = 0; j < n; j++) { var q2 = q.slice(); q2[j] += pas[j]; var r2 = f(q2); J.push(r2.map(function (v, i) { return (v - r[i]) / pas[j]; })); }
      var A = [], g = [];
      for (var a = 0; a < n; a++) {
        A.push([]); var s = 0;
        for (var i = 0; i < r.length; i++) s += J[a][i] * r[i];
        g.push(-s);
        for (var b = 0; b < n; b++) { var t = 0; for (var k = 0; k < r.length; k++) t += J[a][k] * J[b][k]; A[a].push(t); }
      }
      var mieux = false, dq = null;
      while (lam < 1e9) {
        var Ad = A.map(function (row, x) { return row.map(function (v, y) { return x === y ? v * (1 + lam) + 1e-9 : v; }); });
        dq = resoudre(Ad, g); if (!dq) { lam *= 10; continue; }
        var qn = q.map(function (v, x) { return v + dq[x]; }), rn = f(qn), cn = carre(rn);
        if (cn < c) { q = qn; r = rn; var gain = c - cn; c = cn; lam = Math.max(1e-7, lam / 3); mieux = true; if (gain < 1e-10 * (1 + c)) it = 1e9; break; }
        lam *= 4;
      }
      if (!mieux) break;
    }
    return { q: q, r: r, cout: c };
  }
  function carre(r) { var s = 0; for (var i = 0; i < r.length; i++) s += r[i] * r[i]; return s; }
  // Résidu « Huber » : quadratique près de 0, linéaire au-delà de d (une erreur grossière ne tire pas tout).
  function huber(v, d) { var a = Math.abs(v); return a <= d ? v : (v < 0 ? -1 : 1) * Math.sqrt(2 * d * a - d * d); }

  // ------------------------------------------------------------ du repère du téléphone au plan
  // Le gyroscope donne (est, nord, haut) ; le plan a y vers le bas. Tourner vers la droite (sens des aiguilles d'une
  // montre vu de dessus) fait croître le cap de la boussole comme l'angle du plan : une seule rotation c les relie.
  function versPlan(c, w) { var cc = Math.cos(c), s = Math.sin(c); return [cc * w[1] - s * w[0], s * w[1] + cc * w[0], w[2]]; }
  function cap(w) { return Math.atan2(w[0], w[1]); }
  function centre(pts) { var x = 0, y = 0; pts.forEach(function (q) { x += q.x; y += q.y; }); return { x: x / pts.length, y: y / pts.length }; }

  // La caméra d'une photo, pour une pose { x, y, h, c, kf } : origine et axes dans le plan.
  // Mesure en marchant (pose.ar) : chaque photo a sa propre place (ph.p, mètres), ramenée au plan par la pose.
  function camera(ph, pose) {
    var C = [pose.x, pose.y, pose.h];
    if (pose.ar && ph.p) { var q = versPlan(pose.c, [ph.p[0] * 100, ph.p[1] * 100, ph.p[2] * 100]); C = [pose.tx + q[0], pose.ty + q[1], q[2]]; }
    return { C: C, f: versPlan(pose.c, ph.av), r: versPlan(pose.c, ph.dr), u: versPlan(pose.c, ph.ha), F: ph.F * (pose.kf || 1), cx: ph.cx != null ? ph.cx : ph.w / 2, cy: ph.cy != null ? ph.cy : ph.h / 2, w: ph.w, h: ph.h };
  }
  // Point du plan (x, y, z) -> pixel [u, v, profondeur] ; null derrière le téléphone.
  function projeter(cam, P) {
    var v = moins(P, cam.C), z = dot(v, cam.f);
    if (z < 5) return null;
    return [cam.cx + cam.F * dot(v, cam.r) / z, cam.cy - cam.F * dot(v, cam.u) / z, z];
  }
  function rayon(cam, u, v) {
    var a = (u - cam.cx) / cam.F, b = -(v - cam.cy) / cam.F;
    return unite([cam.f[0] + a * cam.r[0] + b * cam.u[0], cam.f[1] + a * cam.r[1] + b * cam.u[1], cam.f[2] + a * cam.r[2] + b * cam.u[2]]);
  }

  // ------------------------------------------------------------ la pièce
  // Coin k : entre le mur k-1 et le mur k (p.coins[k]). Nommé par ses deux murs : « D-A ».
  function coinsPiece(p) {
    var Lg_ = Lg(), n = p.coins.length;
    return p.coins.map(function (c, k) { return { k: k, cle: Lg_.lettre((k + n - 1) % n) + "-" + Lg_.lettre(k), x: c.x, y: c.y }; });
  }
  function ouvert(p, i) { return !!(p.ouverts && p.ouverts[i]); }
  // Où se tenir et quel mur regarder en premier.
  function depart(p, mur0, pos) {
    var ms = Lg().murs(p), mu = ms[mur0] || ms[0], P = pos || p.graine || centre(p.coins);
    var t = Math.max(0, Math.min(mu.long, (P.x - mu.a.x) * mu.ux + (P.y - mu.a.y) * mu.uy));
    var Q = { x: mu.a.x + mu.ux * t, y: mu.a.y + mu.uy * t };
    if (Math.hypot(Q.x - P.x, Q.y - P.y) < 1) Q = { x: P.x - mu.nx, y: P.y - mu.ny };
    return { x: P.x, y: P.y, theta: Math.atan2(Q.y - P.y, Q.x - P.x), mur: mu.i };
  }
  function poseInitiale(p, scan) {
    var d = depart(p, scan.mur0 || 0, scan.pos), ph0 = scan.photos[0];
    return { x: d.x, y: d.y, h: H_TEL, c: d.theta - cap(ph0.av), kf: 1, s: 1 };
  }
  // La pièce mise à l'échelle s autour de son centre (les coins du plan, si les longueurs du plan sont un peu fausses).
  function coinsA(p, s) {
    var G = centre(p.coins);
    return p.coins.map(function (c) { return [G.x + s * (c.x - G.x), G.y + s * (c.y - G.y)]; });
  }

  // Ce qu'on attend sur chaque photo avec la pose de départ (pour aider Claude) : coins et murs visibles.
  function predire(p, scan, pose, mes, H0) {
    pose = pose || poseInitiale(p, scan);
    var H = H0 || p.hauteur || 250, cs = coinsPiece(p), ms = Lg().murs(p);
    if (mes) cs = cs.map(function (c) { return { k: c.k, cle: c.cle, x: mes[c.k][0], y: mes[c.k][1] }; });
    return scan.photos.map(function (ph) {
      var cam = camera(ph, pose), r = { coins: [], murs: [] };
      cs.forEach(function (c) {
        var a = projeter(cam, [c.x, c.y, 0]), b = projeter(cam, [c.x, c.y, H]);
        if (a && b && a[0] > -0.15 * ph.w && a[0] < 1.15 * ph.w) r.coins.push({ cle: c.cle, x: Math.round((a[0] + b[0]) / 2), sol: Math.round(a[1]), plafond: Math.round(b[1]) });
      });
      // murs vus au centre de la photo et aux bords
      [0.1, 0.5, 0.9].forEach(function (k) {
        var t = toucher(cam, ms, p, k * ph.w, ph.h / 2, 1, mes); if (t && r.murs.indexOf(t.mu.lettre) < 0) r.murs.push(t.mu.lettre);
      });
      var t0 = toucher(cam, ms, p, ph.w / 2, ph.h / 2, 1, mes); r.centre = t0 ? t0.mu.lettre : null;
      return r;
    });
  }
  // Le premier mur que touche le rayon du pixel (u, v) : { mu, t (cm depuis mu.a), lambda, P } ; s : échelle de la pièce.
  function toucher(cam, ms, p, u, v, s, coinsMes) {
    var d = rayon(cam, u, v), best = null, cs = coinsMes || coinsA(p, s || 1), n = cs.length;
    ms.forEach(function (mu) {
      var A = cs[mu.i], B = cs[(mu.i + 1) % n], ex = B[0] - A[0], ey = B[1] - A[1], L = Math.hypot(ex, ey); if (L < 1) return;
      // cam.C + λ d = A + t e  (dans le plan horizontal)
      var det = d[0] * (-ey) - d[1] * (-ex); if (Math.abs(det) < 1e-9) return;
      var bx = A[0] - cam.C[0], by = A[1] - cam.C[1];
      var lam = (bx * (-ey) - by * (-ex)) / det, t = (d[0] * by - d[1] * bx) / det;
      var hd = Math.hypot(d[0], d[1]); if (hd < 1e-6) return;
      if (lam <= 0 || t < -0.02 || t > 1.02) return;
      if (!best || lam < best.lambda) best = { mu: mu, t: t * L, L: L, lambda: lam, P: [cam.C[0] + lam * d[0], cam.C[1] + lam * d[1], cam.C[2] + lam * d[2]], A: A, B: B };
    });
    return best;
  }

  // ------------------------------------------------------------ ce qu'on demande à Claude
  var POSES_AU_SOL = { evier: 1, wc: 1, douche: 1, baignoire: 1, "lave-linge": 1 };
  function typesScan(quoi) { return Af().objets().filter(function (o) { return quoi[o.quoi]; }); }
  function Ob() { return window.ObjetsScan; }
  function schema(p, scan, quoi) {
    var Rl_ = Rl(), cles = coinsPiece(p).map(function (c) { return c.cle; }), types = typesScan(quoi).map(function (o) { return o.k; });
    var nb = { type: "number" }, bo = { type: "boolean" }, lettres = Lg().murs(p).map(function (mu) { return mu.lettre; });
    var photo = {
      photo: { type: "integer" },
      coins: { type: "array", items: { type: "object", additionalProperties: false, required: ["coin", "sol_vu", "x_sol", "y_sol", "plafond_vu", "x_plafond", "y_plafond"],
        properties: { coin: { type: "string", enum: cles }, sol_vu: bo, x_sol: nb, y_sol: nb, plafond_vu: bo, x_plafond: nb, y_plafond: nb } } },
      objets: { type: "array", items: { type: "object", additionalProperties: false, required: ["type", "x0", "y0", "x1", "y1", "confiance", "detail"],
        properties: { type: { type: "string", enum: types.length ? types : ["aucun"] }, x0: nb, y0: nb, x1: nb, y1: nb, confiance: { type: "string", enum: ["haute", "moyenne", "basse"] }, detail: { type: "string" } } } }
    };
    if (scan.ar) { delete photo.coins; if (Ob()) photo.poses = Ob().schema(); }   // mesure en marchant : les coins sont déjà mesurés ; on demande ce qui est posé dans la pièce
    return {
      type: "object", additionalProperties: false, required: ["photos", "murs", "sol", "remarque"],
      properties: {
        photos: { type: "array", items: { type: "object", additionalProperties: false, required: Object.keys(photo), properties: photo } },
        murs: { type: "array", items: { type: "object", additionalProperties: false, required: ["mur", "matiere"], properties: { mur: { type: "string", enum: lettres }, matiere: { type: "string", enum: Object.keys(Rl_.MURS).concat(["inconnu"]) } } } },
        sol: { type: "string", enum: Object.keys(Rl_.SOLS).concat(["inconnu"]) },
        remarque: { type: "string" }
      }
    };
  }
  function consignes(p, scan, quoi) {
    if (scan.ar) return consignesAR(p, scan, quoi);
    var Lg_ = Lg(), Rl_ = Rl(), ms = Lg_.murs(p), H = Math.round(p.hauteur || 250), pr = predire(p, scan), types = typesScan(quoi), t = [];
    var mu0 = ms[scan.mur0 || 0] || ms[0];
    t.push("Ces " + scan.photos.length + " photos (portrait, " + scan.photos[0].w + " × " + scan.photos[0].h + " pixels, origine (0, 0) en haut à gauche) font le tour d'une pièce (« " + (p.nom || "pièce") + " ») : la personne se tenait vers le milieu et a tourné sur elle-même vers la droite, d'environ " + PAS + "° entre deux photos. La photo 1 regarde le mur " + mu0.lettre + "." + (scan.sol ? " La dernière photo, à part, montre le sol à ses pieds." : ""));
    t.push("Le plan dit : murs dans l'ordre, en tournant vers la droite : " + ms.map(function (mu) { return mu.lettre + " (" + Math.round(mu.long) + " cm" + (ouvert(p, mu.i) ? ", ouvert sur une autre pièce" : "") + ")"; }).join(", ") + ". Hauteur sous plafond : " + H + " cm. Le coin « D-A » est celui où le mur D rejoint le mur A, et ainsi de suite.");
    t.push("Pour chaque photo, voici où je crois que sont les coins (estimation grossière, la personne n'était pas forcément au milieu ; trompe-toi plutôt en ne donnant rien qu'en devinant) :");
    pr.forEach(function (r, i) {
      t.push("- Photo " + (i + 1) + " : murs " + (r.murs.join(", ") || "?") + (r.coins.length ? " ; coins " + r.coins.map(function (c) { return c.cle + " vers x ≈ " + c.x; }).join(", ") : " ; pas de coin attendu"));
    });
    t.push("1. Les coins : pour chaque photo, chaque coin de la pièce que tu vois (l'arête verticale où deux murs se rejoignent). Donne le point du bas, au ras du sol (x_sol, y_sol), et celui du haut, au ras du plafond (x_plafond, y_plafond), au pixel près si tu peux. Si un bout est caché (meuble, cadre de la photo), mets sol_vu ou plafond_vu à false et 0 pour ses nombres. Ne mets pas un coin que tu ne vois pas.");
    if (types.length) {
      t.push("2. Les objets, parmi ces sortes (clé : nom) : " + types.map(function (o) { return o.k + " : " + o.nom; }).join(" ; ") + ".");
      t.push("Pour chaque objet, sur chaque photo où il est entier : le cadre qui l'entoure au plus près (x0, y0 en haut à gauche ; x1, y1 en bas à droite, en pixels de cette photo). Une porte ou une fenêtre : l'ouverture avec son encadrement. Une prise, un interrupteur : la plaque. Un objet coupé par le bord de la photo : ne le mets pas sur cette photo s'il est entier sur une autre ; sinon mets-le avec une confiance basse et dis-le dans « detail ». Ne devine rien de caché, n'invente aucun réseau dans les murs. Ignore les objets posés en passant (sacs, cartons, vêtements) et les reflets.");
    } else t.push("2. Pas d'objets : laisse les listes « objets » vides.");
    if (quoi.matieres) t.push("3. La matière du revêtement de chaque mur (" + Object.keys(Rl_.MURS).map(function (k) { return k + " = " + Rl_.MURS[k]; }).join(", ") + ") et celle du sol (" + Object.keys(Rl_.SOLS).map(function (k) { return k + " = " + Rl_.SOLS[k]; }).join(", ") + "), ou « inconnu ».");
    else t.push("3. Matières : réponds « inconnu » partout.");
    t.push("« remarque » : une phrase courte en français si le scan pose problème (photos floues, sombres, personne loin du milieu, pièce qui ne ressemble pas au plan), sinon une chaîne vide. Numérote les photos comme ici, de 1 à " + scan.photos.length + ".");
    return t.join("\n");
  }

  // Mesure en marchant : la place de chaque photo est connue, Claude ne cherche que les objets et les matières.
  function consignesAR(p, scan, quoi) {
    var Lg_ = Lg(), Rl_ = Rl(), ms = Lg_.murs(p), R = poserAR(p, scan), types = typesScan(quoi), t = [];
    var mes = R.ok ? R.coins.map(function (c) { return [c.x, c.y]; }) : null, H = Math.round(R.hauteur || p.hauteur || 250);
    var pr = predire(p, scan, R.pose, mes, H), n = p.coins.length;
    var longueur = function (mu) { return mes ? Math.hypot(mes[(mu.i + 1) % n][0] - mes[mu.i][0], mes[(mu.i + 1) % n][1] - mes[mu.i][1]) : mu.long; };
    t.push("Ces " + scan.photos.length + " photos (portrait, " + scan.photos[0].w + " × " + scan.photos[0].h + " pixels, origine (0, 0) en haut à gauche) montrent les murs d'une pièce (« " + (p.nom || "pièce") + " »). La personne les a prises en se déplaçant dans la pièce ; le téléphone a noté où il était et ce qu'il regardait." + (scan.sol ? " La dernière, la photo " + (scan.photos.length + 1) + ", montre le sol : pour elle, remplis seulement la liste « poses »." : ""));
    t.push("La pièce, mesurée sur place : murs dans l'ordre, en tournant vers la droite : " + ms.map(function (mu) { return mu.lettre + " (" + Math.round(longueur(mu)) + " cm" + (ouvert(p, mu.i) ? ", ouvert sur une autre pièce" : "") + ")"; }).join(", ") + ". Hauteur sous plafond : " + H + " cm" + (R.hauteur ? "" : " (non mesurée)") + ".");
    t.push("Ce que chaque photo regarde (calculé d'après la place du téléphone, fiable) :");
    pr.forEach(function (r, i) {
      var autres = r.murs.filter(function (l) { return l !== r.centre; });
      t.push("- Photo " + (i + 1) + " : au centre, le mur " + (r.centre || "?") + (autres.length ? " ; aussi visible : " + autres.join(", ") : "") + (r.coins.length ? " ; coin " + r.coins.map(function (c) { return c.cle + " vers x ≈ " + c.x; }).join(", ") : ""));
    });
    if (types.length) {
      t.push("1. Les objets, parmi ces sortes (clé : nom) : " + types.map(function (o) { return o.k + " : " + o.nom; }).join(" ; ") + ".");
      t.push("Pour chaque objet, sur chaque photo où il est entier : le cadre qui l'entoure au plus près (x0, y0 en haut à gauche ; x1, y1 en bas à droite, en pixels de cette photo). Une porte ou une fenêtre : l'ouverture avec son encadrement. Une prise, un interrupteur : la plaque. Un objet coupé par le bord de la photo : ne le mets pas sur cette photo s'il est entier sur une autre ; sinon mets-le avec une confiance basse et dis-le dans « detail ». Ne devine rien de caché, n'invente aucun réseau dans les murs. " + (Ob() ? "Ce qui est posé dans la pièce ce jour-là (outils, matériaux, sacs) va dans la liste « poses », pas ici. Ignore les reflets." : "Ignore les objets posés en passant (sacs, cartons, vêtements) et les reflets."));
    } else t.push("1. Pas d'objets : laisse les listes « objets » vides.");
    if (quoi.matieres) t.push("2. La matière du revêtement de chaque mur (" + Object.keys(Rl_.MURS).map(function (k) { return k + " = " + Rl_.MURS[k]; }).join(", ") + ") et celle du sol (" + Object.keys(Rl_.SOLS).map(function (k) { return k + " = " + Rl_.SOLS[k]; }).join(", ") + "), ou « inconnu ».");
    else t.push("2. Matières : réponds « inconnu » partout.");
    if (Ob()) t.push("3. " + Ob().consignes());
    t.push("« remarque » : une phrase courte en français si les photos posent problème (floues, sombres, un mur jamais vu de face), sinon une chaîne vide. Numérote les photos comme ici, de 1 à " + (scan.photos.length + (scan.sol ? 1 : 0)) + ".");
    return t.join("\n");
  }

  // ------------------------------------------------------------ mesure en marchant : caler les coins marqués sur le plan
  // Dans quel ordre marquer les coins : on part du coin à gauche du mur choisi (vu de la pièce) et on tourne vers la droite.
  function ordreAR(p, mur0) {
    var n = p.coins.length, ms = Lg().murs(p), mu = ms[mur0] || ms[0], g = Af().aGauche(mu), coins = [], murs = [];
    for (var k = 0; k < n; k++) {
      coins.push(((g ? mu.i + k : mu.i + 1 - k) % n + n) % n);
      murs.push(((g ? mu.i + k : mu.i - k) % n + n) % n);
    }
    return { coins: coins, murs: murs, lettres: murs.map(function (i) { return ms[i].lettre; }) };
  }
  // Le meilleur calage (rotation c et glissement, sans échelle ni miroir) des points E (est, nord, en cm) sur les points Q du plan.
  function caler(E, Q) {
    var n = E.length, ge = [0, 0], gq = [0, 0];
    for (var i = 0; i < n; i++) { ge[0] += E[i][0] / n; ge[1] += E[i][1] / n; gq[0] += Q[i][0] / n; gq[1] += Q[i][1] / n; }
    var a = 0, b = 0;
    for (var j = 0; j < n; j++) { var e0 = E[j][0] - ge[0], e1 = E[j][1] - ge[1], x = Q[j][0] - gq[0], y = Q[j][1] - gq[1]; a += x * e1 + y * e0; b += y * e1 - x * e0; }
    var c = Math.atan2(b, a), g2 = versPlan(c, [ge[0], ge[1], 0]), tx = gq[0] - g2[0], ty = gq[1] - g2[1], s2 = 0, pts = [];
    for (var k = 0; k < n; k++) { var m = versPlan(c, [E[k][0], E[k][1], 0]); m = [m[0] + tx, m[1] + ty]; pts.push(m); s2 += (m[0] - Q[k][0]) * (m[0] - Q[k][0]) + (m[1] - Q[k][1]) * (m[1] - Q[k][1]); }
    return { c: c, tx: tx, ty: ty, pts: pts, ecart: Math.sqrt(s2 / n) };
  }
  // Poser un contour mesuré sur un contour du plan quand ils n'ont pas forcément les mêmes coins (la marche sans coins
  // marqués, 0.94) : on essaie les directions où leurs murs deviennent parallèles, et on garde celle où les deux tours se
  // superposent le mieux. Contours : listes de tours [[x, y]…] en cm, même sens de repère ; ouvS, ouvP : centres des portes
  // et fenêtres, qui départagent une pièce carrée. Rend les poses { a (rotation), tx, ty, ecart } de la meilleure à la moins bonne.
  function recaler(S, Q, ouvS, ouvP, depuis) {
    function segs(T) { var r = []; T.forEach(function (t) { t.forEach(function (a, i) { var b = t[(i + 1) % t.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 1) r.push({ a: a, b: b, L: L, ux: (b[0] - a[0]) / L, uy: (b[1] - a[1]) / L }); }); }); return r; }
    function pts(sg) { var r = [], tot = sg.reduce(function (s, x) { return s + x.L; }, 0), pas = Math.max(12, tot / 260); sg.forEach(function (x) { for (var t = pas / 2; t < x.L; t += pas) r.push([x.a[0] + x.ux * t, x.a[1] + x.uy * t, x.ux, x.uy]); }); return r; }
    var sS = segs(S), sQ = segs(Q); if (!sS.length || !sQ.length) return [];
    var pS = pts(sS), pQ = pts(sQ);
    function moy(p) { var x = 0, y = 0; p.forEach(function (q) { x += q[0]; y += q[1]; }); return [x / p.length, y / p.length]; }
    var gS = moy(pS), gQ = moy(pQ);
    function pres(P, sg, dir) {   // le point le plus proche sur des murs de même direction
      var bd = 1e9, bp = null;
      sg.forEach(function (x) { var t = (P[0] - x.a[0]) * x.ux + (P[1] - x.a[1]) * x.uy; t = Math.max(0, Math.min(x.L, t)); var X = x.a[0] + t * x.ux, Y = x.a[1] + t * x.uy, d = Math.hypot(P[0] - X, P[1] - Y) + (dir && Math.abs(dir[0] * x.ux + dir[1] * x.uy) < 0.8 ? 40 : 0); if (d < bd) { bd = d; bp = [X, Y]; } });
      return { d: bd, p: bp };
    }
    function mettre(o, P) { var c = Math.cos(o.a), s = Math.sin(o.a); return [c * P[0] - s * P[1] + o.tx, s * P[0] + c * P[1] + o.ty]; }
    function ote(o, P) { var c = Math.cos(o.a), s = Math.sin(o.a), x = P[0] - o.tx, y = P[1] - o.ty; return [c * x + s * y, -s * x + c * y]; }
    function tourne(o, P) { var c = Math.cos(o.a), s = Math.sin(o.a); return [c * P[2] - s * P[3], s * P[2] + c * P[3]]; }
    function note(o) {
      var s = 0, s2 = 0; pS.forEach(function (P) { s += Math.min(80, pres(mettre(o, P), sQ).d); }); pQ.forEach(function (P) { s2 += Math.min(80, pres(ote(o, P), sS).d); });
      o.ecart = (s / pS.length + s2 / pQ.length) / 2; o.note = o.ecart;
      if (ouvS && ouvP && ouvS.length && ouvP.length) { var e = 0; ouvS.forEach(function (P) { var M = mettre(o, P), d = 120; ouvP.forEach(function (R) { d = Math.min(d, Math.hypot(R[0] - M[0], R[1] - M[1])); }); e += d; }); o.note += e / ouvS.length * 0.15; }
      return o;
    }
    function affiner(o, tours) {
      for (var it = 0; it < tours; it++) {
        var A = [], B = [], lim = it < 4 ? 250 : 90;
        pS.forEach(function (P) { var M = mettre(o, P), r = pres(M, sQ, tourne(o, P)); if (r.d < lim) { A.push(P); B.push(r.p); } });
        if (A.length < 6) break;
        var ga = moy(A), gb = moy(B), sa = 0, sb = 0; A.forEach(function (P, i) { var x = P[0] - ga[0], y = P[1] - ga[1], X = B[i][0] - gb[0], Y = B[i][1] - gb[1]; sa += x * X + y * Y; sb += x * Y - y * X; });
        var a = Math.atan2(sb, sa); if (Math.abs(Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a))) > 0.2) a = o.a;
        o = { a: a, tx: gb[0] - Math.cos(a) * ga[0] + Math.sin(a) * ga[1], ty: gb[1] - Math.sin(a) * ga[0] - Math.cos(a) * ga[1] };
      }
      return o;
    }
    var angles = [];
    if (depuis) angles = [depuis.a]; else {
      var lS = sS.slice().sort(function (a, b) { return b.L - a.L; }).slice(0, 8), lQ = sQ.slice().sort(function (a, b) { return b.L - a.L; }).slice(0, 8);
      lS.forEach(function (x) { lQ.forEach(function (y) { for (var k = 0; k < 2; k++) { var a = Math.atan2(y.uy, y.ux) - Math.atan2(x.uy, x.ux) + k * Math.PI; if (!angles.some(function (b) { return Math.cos(a - b) > 0.9976; })) angles.push(a); } }); });
    }
    function boite(p) { var x = p.map(function (q) { return q[0]; }), y = p.map(function (q) { return q[1]; }); return [Math.min.apply(null, x), Math.min.apply(null, y), Math.max.apply(null, x), Math.max.apply(null, y)]; }
    var bQ = boite(pQ), res = [];
    angles.forEach(function (a) {
      var dep = [], g = mettre({ a: a, tx: 0, ty: 0 }, gS); dep.push([gQ[0] - g[0], gQ[1] - g[1]]);
      if (depuis) dep = [[depuis.tx, depuis.ty]];
      else { var b = boite(pS.map(function (P) { return mettre({ a: a, tx: 0, ty: 0 }, P); })); [[0, 1], [2, 1], [0, 3], [2, 3]].forEach(function (k) { dep.push([bQ[k[0]] - b[k[0]], bQ[k[1]] - b[k[1]]]); }); }
      var m = null; dep.forEach(function (t) { var o = note({ a: a, tx: t[0], ty: t[1] }); if (!m || o.note < m.note) m = o; });
      var f = note(affiner(m, 8)); if (f.note < m.note) m = f; res.push(m);
    });
    res.sort(function (a, b) { return a.note - b.note; });
    var garde = []; res.slice(0, 6).forEach(function (o) { var f = note(affiner(o, 10)); if (f.note > o.note) f = o; if (!garde.some(function (x) { return Math.cos(x.a - f.a) > 0.94; })) garde.push(f); });
    return garde.sort(function (a, b) { return a.note - b.note; });
  }
  // La mesure d'une pièce en marchant sans coins marqués : ses murs et ses portes viennent du calcul (marche.js).
  // scan.tour : la personne a dit « ce n'est pas ce mur » (elle passe à la pose suivante) ; scan.cale : pose déjà connue
  // (la pièce vient d'un scan du logement, posé en entier sur le plan).
  function poserMarche(p, scan, res) {
    var n = p.coins.length, ms = Lg().murs(p), E = scan.coins.map(function (c) { return [c[0] * 100, -c[1] * 100]; }), Q = p.coins.map(function (c) { return [c.x, c.y]; });
    var ouvS = (scan.ouvertures || []).map(function (o) { return [o.c[0] * 100, -o.c[1] * 100]; });
    var ouvP = (p.ouvertures || []).map(function (o) { var m = ms[o.mur]; if (!m) return null; var a = p.coins[m.i], b = p.coins[(m.i + 1) % n], t = (o.pos + o.larg / 2) / (Math.hypot(b.x - a.x, b.y - a.y) || 1); return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]; }).filter(Boolean);
    var L = scan.cale ? recaler([E], [Q], null, null, scan.cale) : [];
    if (!L.length || L[0].ecart > 35) L = recaler([E], [Q], ouvS, ouvP);
    if (!L.length) { res.erreur = "La pièce mesurée n'a pas pu être posée sur le plan."; return res; }
    var bon = L.filter(function (o) { return o.note < L[0].note * 1.5 + 8; }), o = L[(scan.tour || 0) % L.length], c = Math.cos(o.a), s = Math.sin(o.a);
    res.ok = true; res.pose = { ar: true, c: o.a - Math.PI / 2, tx: o.tx, ty: o.ty, kf: 1, s: 1 };
    res.ecartCm = o.ecart; res.ordre = 0; res.poses = L.length; res.ambigu = bon.length > 1 && !scan.tourOk;
    res.forme = E.map(function (P) { return { x: c * P[0] - s * P[1] + o.tx, y: s * P[0] + c * P[1] + o.ty }; });
    // mêmes coins que le plan ? alors chaque mur a sa longueur mesurée
    var best = null;
    if (E.length === n) [1, -1].forEach(function (sens) { for (var d0 = 0; d0 < n; d0++) { var m = 0; for (var k = 0; k < n; k++) { var q = p.coins[((d0 + sens * k) % n + n) % n]; m = Math.max(m, Math.hypot(q.x - res.forme[k].x, q.y - res.forme[k].y)); } if (!best || m < best.m) best = { m: m, d0: d0, sens: sens }; } });
    if (best && best.m < 120) { res.coins = p.coins.map(function () { return null; }); res.forme.forEach(function (q, k) { res.coins[((best.d0 + best.sens * k) % n + n) % n] = { x: q.x, y: q.y, n: 1, ecart: 0, deux: true }; }); }
    else { res.autreForme = true; res.coins = p.coins.map(function (q) { return { x: q.x, y: q.y, n: 0, ecart: 0, deux: false }; }); }
    var A1 = aire2(E), A0 = aire2(Q), rap = Math.abs(A1 / A0); res.aire = Math.abs(A1);
    res.sur = !(scan.pertes > 2) && !res.autreForme;
    if (scan.pertes > 2) res.erreur = "Le suivi du téléphone a décroché " + scan.pertes + " fois pendant la mesure : les longueurs sont incertaines.";
    if (!(rap > 0.4 && rap < 2.5)) { res.horsPlan = true; res.sur = false; res.erreur = "La pièce mesurée ne ressemble pas à celle du plan (" + Math.round(Math.abs(A1) / 1e3) / 10 + " m² au lieu de " + Math.round(Math.abs(A0) / 1e3) / 10 + " m²) : vérifie que c'est la bonne pièce. Rien n'est proposé."; }
    res.longueurs = ms.map(function (mu) {
      if (res.autreForme || res.horsPlan || ouvert(p, mu.i)) return null;
      var a = res.coins[mu.i], b = res.coins[(mu.i + 1) % n], Lm = Math.hypot(b.x - a.x, b.y - a.y);
      return { i: mu.i, L: Lm, plan: mu.long, sur: res.sur, loin: Lm < 0.6 * mu.long || Lm > 1.4 * mu.long };
    });
    return res;
  }
  function aire2(pts) { var s2 = 0; pts.forEach(function (q, i) { var r = pts[(i + 1) % pts.length]; s2 += q[0] * r[1] - r[0] * q[1]; }); return s2 / 2; }
  // Rend la même chose que poser() : { ok, pose, coins (dans le plan, cm), longueurs, sur, erreur… }, plus hauteur (cm),
  // ecartCm (écart moyen entre la pièce mesurée et celle du plan) et fermeture (cm, si le premier coin a été revisé).
  function poserAR(p, scan) {
    var n = p.coins.length, ms = Lg().murs(p), E = (scan.coins || []).map(function (c) { return [c[0] * 100, c[1] * 100]; });
    var G = centre(p.coins), res = { ok: false, ar: true, n: E.length, coinsVus: E.length, pose: { ar: true, c: 0, tx: G.x, ty: G.y, kf: 1, s: 1 }, coins: [], longueurs: [] };
    res.hauteur = scan.hauteur > 1.5 && scan.hauteur < 8 ? scan.hauteur * 100 : null;
    res.fermeture = scan.fermeture != null ? scan.fermeture * 100 : null;
    if (scan.marche && E.length >= 3 && n >= 3) return poserMarche(p, scan, res);
    if (E.length !== n && E.length >= 3 && n >= 3) { scan = Object.assign({}, scan, { marche: true }); return poserMarche(p, scan, res); }   // coins marqués à la main, mais pas les mêmes que sur le plan
    if (E.length !== n || n < 3) { res.erreur = "La mesure a " + E.length + " coins, le plan de la pièce en a " + n + " : refais la mesure."; return res; }
    // Quel coin marqué est quel coin du plan ? Celui qu'on a demandé, sauf si un autre ordre colle nettement mieux
    // (on a tourné dans l'autre sens, ou commencé par un autre coin).
    var o = ordreAR(p, scan.mur0 || 0), cand = [];
    [1, -1].forEach(function (sens) {
      for (var d0 = 0; d0 < n; d0++) {
        var idx = []; for (var k = 0; k < n; k++) idx.push(((d0 + sens * k) % n + n) % n);
        var f = caler(E, idx.map(function (i) { return [p.coins[i].x, p.coins[i].y]; }));
        var demande = idx.every(function (v, k2) { return v === o.coins[k2]; });
        var memeMur = (idx[0] === o.coins[1] && idx[1] === o.coins[0]);
        cand.push({ idx: idx, f: f, rang: demande ? 0 : memeMur ? 1 : 2 });
      }
    });
    var mieux = Math.min.apply(null, cand.map(function (x) { return x.f.ecart; }));
    var bons = cand.filter(function (x) { return x.f.ecart <= mieux * 1.25 + 3; }).sort(function (a, b) { return a.rang - b.rang || a.f.ecart - b.f.ecart; });
    var ch = bons[0], f = ch.f;
    res.ok = true; res.pose = { ar: true, c: f.c, tx: f.tx, ty: f.ty, kf: 1, s: 1 };
    res.ecartCm = f.ecart; res.ordre = ch.rang;
    res.coins = p.coins.map(function () { return null; });
    ch.idx.forEach(function (i, k) { res.coins[i] = { x: f.pts[k][0], y: f.pts[k][1], n: 1, ecart: 0, deux: true }; });
    // la mesure est-elle sûre ? le premier coin revisé à la fin dit de combien elle a dérivé
    var perim = 0; for (var k3 = 0; k3 < n; k3++) perim += Math.hypot(E[(k3 + 1) % n][0] - E[k3][0], E[(k3 + 1) % n][1] - E[k3][1]);
    res.sur = !(res.fermeture != null && res.fermeture > Math.max(6, perim * 0.006)) && !(scan.pertes > 2);
    if (res.fermeture != null && res.fermeture > Math.max(6, perim * 0.006)) res.erreur = "La mesure a dérivé de " + Math.round(res.fermeture) + " cm entre le premier coin et son deuxième passage : les longueurs sont incertaines. Refais-la en bougeant plus doucement, lumière allumée.";
    else if (scan.pertes > 2) res.erreur = "Le suivi du téléphone a décroché " + scan.pertes + " fois pendant la mesure : les longueurs sont incertaines.";
    var A1 = aire2(res.coins.map(function (c) { return [c.x, c.y]; })), A0 = aire2(p.coins.map(function (c) { return [c.x, c.y]; }));
    if (!(A1 / A0 > 0.4 && A1 / A0 < 2.5)) { res.horsPlan = true; res.sur = false; res.erreur = "La pièce mesurée ne ressemble pas à celle du plan (" + Math.round(Math.abs(A1) / 1e4 * 10) / 10 + " m² au lieu de " + Math.round(Math.abs(A0) / 1e4 * 10) / 10 + " m²) : vérifie que c'est la bonne pièce et le bon mur de départ. Rien n'est proposé."; }
    res.longueurs = ms.map(function (mu) {
      var a = res.coins[mu.i], b = res.coins[(mu.i + 1) % n];
      if (ouvert(p, mu.i) || res.horsPlan) return null;
      var Lm = Math.hypot(b.x - a.x, b.y - a.y);
      return { i: mu.i, L: Lm, plan: mu.long, sur: res.sur, loin: Lm < 0.6 * mu.long || Lm > 1.4 * mu.long };
    });
    return res;
  }

  // ------------------------------------------------------------ lire la réponse
  function lire(texte, p, scan, quoi) {
    var r;
    try { r = typeof texte === "string" ? JSON.parse(texte) : texte; } catch (e) { return { ok: false, erreur: "Réponse illisible : rien n'a été ajouté." }; }
    if (!r || !Array.isArray(r.photos)) return { ok: false, erreur: "Réponse incomplète : rien n'a été ajouté." };
    var cles = {}; coinsPiece(p).forEach(function (c) { cles[c.cle] = c.k; });
    var permis = {}; typesScan(quoi).forEach(function (o) { permis[o.k] = o; });
    var res = { ok: true, photos: scan.photos.map(function () { return { coins: [], objets: [] }; }), poses: scan.photos.concat(scan.sol ? [scan.sol] : []).map(function () { return []; }), murs: {}, sol: null, ecartes: 0, remarque: typeof r.remarque === "string" ? r.remarque.slice(0, 400) : "" };
    var num = function (v) { return typeof v === "number" && isFinite(v); };
    r.photos.forEach(function (x) {
      var i = x && Math.round(x.photo) - 1, ph = scan.photos[i], phP = ph || (i === scan.photos.length ? scan.sol : null);
      if (phP && scan.ar && Ob() && x.poses) res.poses[i] = Ob().relire(x.poses, phP, i);
      if (!ph && phP) return;   // la photo du sol : seulement ce qui y est posé
      if (!ph) { res.ecartes++; return; }
      var dans = function (u, v) { return num(u) && num(v) && u > -0.05 * ph.w && u < 1.05 * ph.w && v > -0.05 * ph.h && v < 1.05 * ph.h; };
      (x.coins || []).forEach(function (c) {
        if (!(c && c.coin in cles)) { res.ecartes++; return; }
        var o = { k: cles[c.coin], sol: c.sol_vu && dans(c.x_sol, c.y_sol) ? [c.x_sol, c.y_sol] : null, plafond: c.plafond_vu && dans(c.x_plafond, c.y_plafond) ? [c.x_plafond, c.y_plafond] : null };
        if (o.sol && o.plafond && o.sol[1] <= o.plafond[1]) { res.ecartes++; return; }   // le sol sous le plafond
        if (o.sol || o.plafond) res.photos[i].coins.push(o); else res.ecartes++;
      });
      (x.objets || []).forEach(function (b, j) {
        var d = b && permis[b.type];
        if (!d || ![b.x0, b.y0, b.x1, b.y1].every(num)) { res.ecartes++; return; }
        var cl = function (v, m) { return Math.max(0, Math.min(m, v)); };
        var x0 = cl(Math.min(b.x0, b.x1), ph.w), x1 = cl(Math.max(b.x0, b.x1), ph.w), y0 = cl(Math.min(b.y0, b.y1), ph.h), y1 = cl(Math.max(b.y0, b.y1), ph.h);
        if (d.forme !== "point" && (x1 - x0 < 4 || y1 - y0 < 4)) { res.ecartes++; return; }
        // coupé par le bord gauche ou droit : sa largeur serait fausse ; par le haut ou le bas : sa hauteur
        var coupe = d.forme !== "point" && (x0 < 0.01 * ph.w || x1 > 0.99 * ph.w);
        var coupeBas = d.forme !== "point" && y1 > 0.99 * ph.h, coupeHaut = d.forme !== "point" && y0 < 0.01 * ph.h;
        res.photos[i].objets.push({ id: "sc" + i + "-" + j, type: d.k, def: d, box: [x0, y0, x1, y1], coupe: coupe, coupeBas: coupeBas, coupeHaut: coupeHaut,
          confiance: ["haute", "moyenne", "basse"].indexOf(b.confiance) >= 0 ? b.confiance : "basse", detail: typeof b.detail === "string" ? b.detail.slice(0, 200) : "" });
      });
    });
    var lettres = {}; Lg().murs(p).forEach(function (mu) { lettres[mu.lettre] = mu.i; });
    (r.murs || []).forEach(function (m) { if (m && m.mur in lettres && Rl().MURS[m.matiere]) res.murs[lettres[m.mur]] = m.matiere; });
    if (Rl().SOLS[r.sol]) res.sol = r.sol;
    return res;
  }

  // ------------------------------------------------------------ 1 et 2 : la pose, puis les coins à leur vraie place
  function observations(lu) {
    var obs = [];
    lu.photos.forEach(function (x, i) { x.coins.forEach(function (c) { if (c.sol) obs.push({ i: i, k: c.k, z: 0, px: c.sol }); if (c.plafond) obs.push({ i: i, k: c.k, z: 1, px: c.plafond }); }); });
    return obs;
  }
  function poser(p, scan, lu) {
    var H = p.hauteur || 250, obs = observations(lu), p0 = poseInitiale(p, scan), n = p.coins.length;
    var coinsVus = {}; obs.forEach(function (o) { coinsVus[o.k] = true; });
    var res = { ok: false, n: obs.length, coinsVus: Object.keys(coinsVus).length };
    if (obs.length < 4 || res.coinsVus < 2) { res.pose = p0; res.erreur = "Trop peu de coins vus pour placer le téléphone : les positions restent approximatives."; return res; }
    var D = 0.02;   // radians : au-delà, un coin mal vu compte moins
    // la focale vient du téléphone ; avec le grand-angle (zoom < 1), elle est moins sûre
    var kfTol = scan.photos.some(function (ph) { return ph.zoom && ph.zoom < 1; }) ? 0.15 : 0.08;
    function residus(q, coins) {
      var pose = { x: q[0], y: q[1], h: q[2], c: q[3], kf: Math.exp(q[4]) }, cs = coins || coinsA(p, Math.exp(q[5])), r = [];
      obs.forEach(function (o) {
        var ph = scan.photos[o.i], cam = camera(ph, pose), P = cs[o.k], a = projeter(cam, [P[0], P[1], o.z ? H : 0]);
        if (!a) { r.push(1, 1); return; }
        r.push(huber((a[0] - o.px[0]) / cam.F, D), huber((a[1] - o.px[1]) / cam.F, D));
      });
      // ce qu'on sait d'avance, sans trop y croire : focale à ±8 %, plan à ±25 %, téléphone entre 1 m et 1,8 m, au milieu à 1,5 m près
      // (même unité que les écarts : 0,02 rad ≈ un écart de 1°)
      r.push(q[4] / kfTol * 0.02, q[5] / 0.25 * 0.02, (q[2] - H_TEL) / 40 * 0.02, (q[0] - p0.x) / 150 * 0.01, (q[1] - p0.y) / 150 * 0.01);
      return r;
    }
    var best = null;
    [0, -0.45, 0.45].forEach(function (dc) {
      var r = ajuster(residus, [p0.x, p0.y, p0.h, p0.c + dc, 0, 0], [1, 1, 1, 0.002, 0.002, 0.002]);
      if (!best || r.cout < best.cout) best = r;
    });
    var q = best.q, pose = { x: q[0], y: q[1], h: q[2], c: q[3], kf: Math.exp(q[4]), s: Math.exp(q[5]) };
    var ecarts = []; obs.forEach(function (o, j) { ecarts.push(Math.hypot(best.r[2 * j], best.r[2 * j + 1])); });
    ecarts.sort(function (a, b) { return a - b; });
    res.pose = pose; res.ok = true;
    res.ecart = ecarts[Math.floor(ecarts.length / 2)] * 180 / Math.PI;   // degrés, médiane
    res.sur = res.ecart < 1.5 && obs.length >= 8;

    // 2. chaque coin vu, à sa place : direction et hauteur depuis le téléphone (la pose ne bouge plus). Puis la pose
    //    est reprise avec ces coins (le plan peut être faux d'un côté seulement), deux fois.
    var cs0 = coinsA(p, pose.s), mes;
    for (var tour = 0; tour < 3; tour++) {
      mes = trianguler(pose, cs0);
      if (tour === 2) break;
      var cs1 = cs0.map(function (c, k) { return mes[k] ? [mes[k].x, mes[k].y] : c; });
      var r3 = ajuster(function (qq) { return residus([qq[0], qq[1], qq[2], qq[3], qq[4], 0], cs1); }, [pose.x, pose.y, pose.h, pose.c, Math.log(pose.kf)], [1, 1, 1, 0.002, 0.002]);
      pose = { x: r3.q[0], y: r3.q[1], h: r3.q[2], c: r3.q[3], kf: Math.exp(r3.q[4]), s: pose.s };
      best = { r: r3.r };
      cs0 = cs1;
    }
    res.pose = pose;
    ecarts = []; obs.forEach(function (o, j) { ecarts.push(Math.hypot(best.r[2 * j], best.r[2 * j + 1])); });
    ecarts.sort(function (a, b) { return a - b; });
    res.ecart = ecarts[Math.floor(ecarts.length / 2)] * 180 / Math.PI;
    res.sur = res.ecart < 1.5 && obs.length >= 8;
    function trianguler(pose, cs0) {
    var mes = cs0.map(function () { return null; });
    for (var k = 0; k < n; k++) {
      var ok = obs.filter(function (o) { return o.k === k; }); if (!ok.length) continue;
      var r2 = ajuster(function (qq) {
        var rr = [];
        ok.forEach(function (o) {
          var cam = camera(scan.photos[o.i], pose), a = projeter(cam, [qq[0], qq[1], o.z ? H : 0]);
          if (!a) { rr.push(1, 1); return; }
          rr.push(huber((a[0] - o.px[0]) / cam.F, D), huber((a[1] - o.px[1]) / cam.F, D));
        });
        rr.push((qq[0] - cs0[k][0]) / 300 * 0.01, (qq[1] - cs0[k][1]) / 300 * 0.01);
        return rr;
      }, cs0[k].slice(), [0.5, 0.5]);
      var e = 0; ok.forEach(function (o, j) { e = Math.max(e, Math.hypot(r2.r[2 * j], r2.r[2 * j + 1])); });
      mes[k] = { x: r2.q[0], y: r2.q[1], n: ok.length, ecart: e * 180 / Math.PI, deux: ok.some(function (o) { return o.z === 0; }) && ok.some(function (o) { return o.z === 1; }) };
    }
    return mes;
    }
    res.coins = mes;
    // Garde-fous : des écarts petits ne suffisent pas, le scan doit avoir fait le tour et retrouver une pièce
    // qui ressemble au plan (sinon, des coins vus une seule fois peuvent « s'arranger » n'importe où).
    var caps = scan.photos.map(function (ph) { return cap(ph.av); }).sort(function (a, b) { return a - b; }), trou = 0;
    caps.forEach(function (c, i) { var d = (i ? c - caps[i - 1] : c + 2 * Math.PI - caps[caps.length - 1]); trou = Math.max(trou, d); });
    if (trou > Math.PI / 2) { res.sur = false; res.erreur = "Le téléphone n'a pas fait le tour de la pièce (il manque plus d'un quart du tour) : les mesures sont incertaines. Refais le scan en tournant sur toi."; }
    var aireP = function (pts) { var s2 = 0; pts.forEach(function (q, i) { var r = pts[(i + 1) % pts.length]; s2 += q[0] * r[1] - r[0] * q[1]; }); return s2 / 2; };
    var toutVus = mes.every(Boolean);
    if (toutVus) {
      var A1 = aireP(mes.map(function (m) { return [m.x, m.y]; })), A0 = aireP(p.coins.map(function (c) { return [c.x, c.y]; }));
      if (!(A1 / A0 > 0.5 && A1 / A0 < 2)) { res.sur = false; res.erreur = res.erreur || "La pièce retrouvée sur les photos ne ressemble pas au plan (surface " + Math.round(Math.abs(A1) / 1e4 * 10) / 10 + " m² au lieu de " + Math.round(Math.abs(A0) / 1e4 * 10) / 10 + " m²) : les mesures du scan ne sont pas proposées."; res.horsPlan = true; }
    }
    // les longueurs : entre deux coins vus ; une longueur à plus de 40 % du plan n'est pas proposée
    res.longueurs = Lg().murs(p).map(function (mu) {
      var a = mes[mu.i], b = mes[(mu.i + 1) % n];
      if (!a || !b || ouvert(p, mu.i) || res.horsPlan) return null;
      var Lm = Math.hypot(b.x - a.x, b.y - a.y);
      if (Lm < 0.6 * mu.long || Lm > 1.4 * mu.long) return null;
      return { i: mu.i, L: Lm, plan: mu.long, sur: res.sur && a.deux && b.deux && a.ecart < 2.5 && b.ecart < 2.5 };
    });
    return res;
  }

  // ------------------------------------------------------------ 3. les objets sur leurs murs -> des « photos » pour l'analyse
  // Une vue par photo et par mur : objets en centimètres sur le mur (x depuis le bord gauche vu de la pièce, z depuis le
  // sol), ramenés à la longueur du plan (photos.js les recale si la longueur est corrigée).
  function vues(p, scan) {
    var R = scan.resultat; if (!R || !R.lu || !R.pose) return [];
    var Lg_ = Lg(), Af_ = Af(), ms = Lg_.murs(p), n = p.coins.length, pose = R.pose.pose, H = (R.pose.ar && R.pose.hauteur) || p.hauteur || 250;
    // la pièce vue du téléphone : les coins mesurés quand on les a, sinon le plan à l'échelle trouvée
    var cs0 = coinsA(p, pose.s || 1), mes = (R.pose.coins || []).map(function (c, k) { return c && !R.pose.horsPlan ? [c.x, c.y] : cs0[k]; });
    if (mes.length !== n) mes = cs0;
    var parVue = {}, sur = R.pose.ok && R.pose.sur;
    R.lu.photos.forEach(function (x, i) {
      var ph = scan.photos[i], cam = camera(ph, pose);
      x.objets.forEach(function (o) {
        if (o.coupe) return;
        var b = o.box, d = o.def, auSol = d.quoi === "meubles" || POSES_AU_SOL[d.k];
        // le bas coupé par la photo : une porte va quand même jusqu'au sol ; un autre objet, on ne sait pas
        var jusquAuSol = POSES_AU_SOL[d.k] || ["porte", "porte-fenetre", "baie", "passage"].indexOf(d.k) >= 0 || d.quoi === "meubles";
        // un meuble dont le pied est caché : on ne sait pas à quelle distance du mur il est, donc ni sa taille
        if (o.coupeHaut || (o.coupeBas && (!jusquAuSol || auSol))) return;
        if (o.coupeBas) auSol = false;   // posé contre le mur (une porte) : on lit le haut, le bas est au sol
        var cx = (b[0] + b[2]) / 2, t = toucher(cam, ms, p, cx, d.forme === "point" || o.coupeBas ? (b[1] + b[3]) / 2 : b[3] - 0.15 * (b[3] - b[1]), 1, mes);
        if (!t || ouvert(p, t.mu.i)) return;
        var mu = t.mu, A = t.A, B = t.B, L = t.L, ex = (B[0] - A[0]) / L, ey = (B[1] - A[1]) / L;
        // sur le mur : le rayon coupe le plan du mur ; posé au sol : le bas touche le sol, devant le mur
        function surPlan(u, v, decal) {
          var dr = rayon(cam, u, v), nx = -ey, ny = ex;   // une normale du mur (le sens n'importe pas)
          var P0 = [A[0] + nx * decal, A[1] + ny * decal], den = dr[0] * nx + dr[1] * ny;
          if (Math.abs(den) < 1e-6) return null;
          var lam = ((P0[0] - cam.C[0]) * nx + (P0[1] - cam.C[1]) * ny) / den; if (lam <= 0) return null;
          var X = cam.C[0] + lam * dr[0], Y = cam.C[1] + lam * dr[1];
          return [(X - A[0]) * ex + (Y - A[1]) * ey, cam.C[2] + lam * dr[2]];
        }
        var decal = 0;
        if (auSol) {   // le bas du meuble sur le sol : sa distance au mur
          var dr0 = rayon(cam, cx, b[3]);
          if (dr0[2] < -0.02) {
            var lam0 = -cam.C[2] / dr0[2], X0 = cam.C[0] + lam0 * dr0[0], Y0 = cam.C[1] + lam0 * dr0[1];
            var nx0 = -ey, ny0 = ex, dist = (X0 - A[0]) * nx0 + (Y0 - A[1]) * ny0, dc = (cam.C[0] - A[0]) * nx0 + (cam.C[1] - A[1]) * ny0;
            if (dist * dc > 0 && Math.abs(dist) < Math.abs(dc)) decal = dist;   // entre le mur et le téléphone
          }
        }
        var pts;
        if (d.forme === "point") {
          var q0 = surPlan(cx, (b[1] + b[3]) / 2, 0); if (!q0) return;
          pts = [q0];
        } else {
          // Le cadre dessiné entoure le rectangle vu en perspective : ses bords ne passent pas par les coins du
          // rectangle. On cherche le rectangle du mur [t0, t1] × [z0, z1] dont l'image a exactement ce cadre.
          var c0 = [surPlan(b[0], (b[1] + b[3]) / 2, decal), surPlan(b[2], (b[1] + b[3]) / 2, decal), surPlan(cx, b[3], decal), surPlan(cx, b[1], decal)];
          if (c0.some(function (q) { return !q; })) return;
          var basFixe = auSol || o.coupeBas, nx2 = -ey, ny2 = ex;
          var point3 = function (t, z) { return [A[0] + ex * t + nx2 * decal, A[1] + ey * t + ny2 * decal, z]; };
          var cadre = function (q) {
            var z0 = basFixe ? 0 : q[2], ps = [point3(q[0], z0), point3(q[1], z0), point3(q[1], q[3]), point3(q[0], q[3])].map(function (P3) { return projeter(cam, P3); });
            if (ps.some(function (a) { return !a; })) return null;
            return [Math.min.apply(null, ps.map(function (a) { return a[0]; })), Math.min.apply(null, ps.map(function (a) { return a[1]; })), Math.max.apply(null, ps.map(function (a) { return a[0]; })), Math.max.apply(null, ps.map(function (a) { return a[1]; }))];
          };
          var q1 = [Math.min(c0[0][0], c0[1][0]), Math.max(c0[0][0], c0[1][0]), basFixe ? 0 : c0[2][1], c0[3][1]];
          var fit = ajuster(function (q) {
            var c = cadre(q); if (!c) return [1e3, 1e3, 1e3, 1e3];
            var r = [(c[0] - b[0]) / cam.F * 100, (c[2] - b[2]) / cam.F * 100, (c[1] - b[1]) / cam.F * 100];
            r.push(o.coupeBas ? 0 : (c[3] - b[3]) / cam.F * 100);
            return r;
          }, q1, [0.2, 0.2, 0.2, 0.2], 40);
          var q = fit.q, z0f = basFixe ? 0 : q[2];
          pts = [[q[0], z0f], [q[1], z0f], [q[1], q[3]], [q[0], q[3]]];
        }
        var g = Af_.aGauche(mu), k = mu.long / L;
        var murPts = pts.map(function (q) { var tt = Math.max(-20, Math.min(L + 20, q[0])) * k; return [g ? tt : mu.long - tt, Math.max(0, Math.min(H, q[1]))]; });
        var cle = i + ":" + mu.i, v = parVue[cle] || (parVue[cle] = { id: "scan-" + i + "-" + mu.i, scan: true, photo: i, nom: ph.nom, mur: mu.i, objets: [] });
        v.objets.push({ id: o.id, type: o.type, mur: murPts, ia: true, confiance: o.confiance, detail: o.detail, incertain: !sur || o.confiance === "basse" });
      });
    });
    // chaque mur vu reçoit au moins une vue (même vide), avec ce que Claude dit de sa matière
    var liste = Object.keys(parVue).map(function (c) { return parVue[c]; });
    ms.forEach(function (mu) {
      var vue = liste.filter(function (v) { return v.mur === mu.i; })[0];
      if (!vue && R.lu.photos.some(function (x, i) { return vuSur(scan, pose, p, i, mu, mes); })) { vue = { id: "scan-m" + mu.i, scan: true, mur: mu.i, objets: [] }; liste.push(vue); }
      if (!vue) return;
      if (R.lu.murs[mu.i]) vue.iaMatieres = { murs: R.lu.murs[mu.i] };
    });
    if (liste.length) {
      var v0 = liste[0];
      if (R.lu.sol) v0.iaMatieres = Object.assign({}, v0.iaMatieres || {}, { sol: R.lu.sol });
    }
    return liste;
  }
  // Le mur est-il au centre d'une photo ?
  function vuSur(scan, pose, p, i, mu, mes) {
    var ph = scan.photos[i], t = toucher(camera(ph, pose), Lg().murs(p), p, ph.w / 2, ph.h / 2, 1, mes);
    return t && t.mu.i === mu.i;
  }

  // ------------------------------------------------------------ les propositions propres au scan (pour photos.js)
  function propositions(p, scan, quoi, l) {
    var R = scan && scan.resultat, props = [], Lg_ = Lg(), M = window.Maison;
    if (!R || !R.pose || !R.pose.ok) return props;
    var H = p.hauteur || 250, hspSure = !!(p.hsp || (p.cotes && p.cotes.hauteur === "mesuree"));
    if (R.pose.ar) props = propositionsAR(p, scan, quoi, l);
    else if (quoi.cotes) (R.pose.longueurs || []).forEach(function (x) {
      if (!x) return;
      var mu = Lg_.murs(p)[x.i]; if (!mu) return;
      var diff = x.L - mu.long; if (Math.abs(diff) < Math.max(10, mu.long * 0.04)) return;
      var ids = p.murIds && p.murIds[mu.i], m = ids && ids.length === 1 && M ? M.mur(l.bati, ids[0]) : null;
      var mesure = m && m.mesure && (m.mesure.origine === "mesuree" || m.mesure.origine === "saisie");
      var notes = ["mesuré sur le scan, depuis les coins vus"];
      if (!hspSure) notes.push("échelle tirée d'une hauteur sous plafond de " + Math.round(H) + " cm non mesurée");
      if (!x.sur) notes.push("coins mal vus : à vérifier au mètre");
      if (mesure) notes.push("tu l'as " + (m.mesure.origine === "mesuree" ? "mesuré" : "saisi") + " : ta cote reste prioritaire");
      if (!m) notes.push("ce côté est fait de plusieurs murs : corrige-le sur le plan");
      var conf = x.sur ? "estimee" : "incertaine";
      props.push({ cle: "scan-cote:" + mu.i + ":" + Math.round(x.L / 5), groupe: "geometrie", titre: "Mur " + mu.lettre, avant: Lg_.fmt(mu.long / 100, 2) + " m", apres: "≈ " + Lg_.fmt(x.L / 100, 2) + " m",
        conf: conf, note: notes.join(" ; "), coche: !mesure && !!m && conf !== "incertaine", possible: !!m, op: { k: "cote", cote: mu.i, mur: m && m.id, v: Math.round(x.L) } });
    });
    return props;
  }

  // Mesure en marchant : les longueurs entre coins marqués et la hauteur visée. Mesurées, pas déduites d'une photo :
  // proposées dès 3 cm d'écart. Deux murs qui se font face et sont égaux sur le plan reçoivent la même longueur (la
  // moyenne) quand leurs mesures sont à moins de 4 cm l'une de l'autre : le plan ne sait pas faire un faux équerrage.
  function propositionsAR(p, scan, quoi, l) {
    var R = scan.resultat.pose, props = [], Lg_ = Lg(), M = window.Maison, ms = Lg_.murs(p);
    var Ls = (R.longueurs || []).map(function (x) { return x ? x.L : null; });
    ms.forEach(function (mu) {
      if (Ls[mu.i] == null) return;
      ms.forEach(function (m2) {
        if (m2.i <= mu.i || Ls[m2.i] == null) return;
        var face = Math.abs(mu.ux * m2.ux + mu.uy * m2.uy) > 0.999 && Math.abs(mu.long - m2.long) < 1;
        var a = R.longueurs[mu.i].L, b = R.longueurs[m2.i].L;
        if (face && Math.abs(a - b) < 4) Ls[mu.i] = Ls[m2.i] = (a + b) / 2;
      });
    });
    var derive = R.fermeture != null ? "au deuxième passage, le premier coin est retombé à " + (R.fermeture < 1 ? "moins de 1" : Math.round(R.fermeture)) + " cm" : null;
    if (quoi.cotes) (R.longueurs || []).forEach(function (x) {
      if (!x) return;
      var mu = ms[x.i], L = Ls[x.i]; if (!mu) return;
      if (Math.abs(L - mu.long) < Math.max(scan.marche ? 6 : 3, mu.long * 0.01)) return;
      var ids = p.murIds && p.murIds[mu.i], m = ids && ids.length === 1 && M ? M.mur(l.bati, ids[0]) : null;
      var mesure = m && m.mesure && (m.mesure.origine === "mesuree" || m.mesure.origine === "saisie");
      var notes = [scan.marche ? "mesuré au téléphone en marchant : juste à 5 cm près environ, à vérifier au mètre avant de couper ou de commander" : "mesuré au téléphone en marchant, entre les deux coins marqués au sol : juste à 2 ou 3 cm près en général"];
      if (derive) notes.push(derive);
      if (!x.sur) notes.push("mesure incertaine : à vérifier au mètre");
      if (x.loin) notes.push("très loin du plan : vérifie que le bon mur a été marqué");
      if (mesure) notes.push("tu l'as " + (m.mesure.origine === "mesuree" ? "mesuré" : "saisi") + " : ta cote reste prioritaire");
      if (!m) notes.push("ce côté est fait de plusieurs murs : corrige-le sur le plan");
      var conf = x.sur && !x.loin ? "estimee" : "incertaine";
      props.push({ cle: "scan-cote:" + mu.i + ":" + Math.round(L), groupe: "geometrie", titre: "Mur " + mu.lettre, avant: Lg_.fmt(mu.long / 100, 2) + " m", apres: Lg_.fmt(L / 100, 2) + " m",
        conf: conf, note: notes.join(" ; "), coche: !mesure && !!m && conf !== "incertaine", possible: !!m, op: { k: "cote", cote: mu.i, mur: m && m.id, v: Math.round(L) } });
    });
    if (quoi.cotes && R.hauteur && !R.horsPlan && Math.abs(R.hauteur - (p.hauteur || 250)) >= 2) {
      var hMesuree = !!(p.cotes && p.cotes.hauteur === "mesuree");
      props.push({ cle: "scan-h:" + Math.round(R.hauteur), groupe: "geometrie", titre: "Hauteur sous plafond", avant: Lg_.fmt((p.hauteur || 250) / 100, 2) + " m", apres: Lg_.fmt(R.hauteur / 100, 2) + " m",
        conf: R.sur ? "estimee" : "incertaine", note: (scan.marche ? "distance mesurée entre le sol et le plafond : juste à 3 cm près environ" : "visée au téléphone sur l'arête entre un mur et le plafond : juste à 2 ou 3 cm près en général") + (hMesuree ? " ; tu l'as mesurée : ta cote reste prioritaire" : ""),
        coche: !hMesuree && R.sur, possible: true, op: { k: "hauteur", v: Math.round(R.hauteur) } });
    }
    return props;
  }

  // ------------------------------------------------------------ ranger une mesure en marchant (page Photos, Mon plan > Scanner)
  // Toutes les photos d'un scan, et le fichier de ses points mesurés (0.93).
  function nomsScan(sc) {
    return (sc.photos || []).map(function (ph) { return ph.nom; }).concat(sc.sol ? [sc.sol.nom] : [], (sc.plus || []).map(function (ph) { return ph.nom; }), sc.nuage && sc.nuage.nom ? [sc.nuage.nom] : []);
  }
  function nomsTextures(sc) {
    var T = sc.resultat && sc.resultat.textures;
    return T ? Object.keys(T.murs || {}).map(function (i) { return T.murs[i].nom; }).concat(T.sol ? [T.sol.nom] : []) : [];
  }
  // Tout ce qu'un carnet cite : son scan, celui qui n'a pas donné de pièce (scanRate), ses photos de murs.
  function nomsCarnet(S) {
    return [].concat(S.scan ? nomsScan(S.scan).concat(nomsTextures(S.scan)) : [], S.scanRate ? nomsScan(S.scanRate) : [], (S.photos || []).map(function (ph) { return ph.nom; }));
  }
  // Une photo prise sur un seuil sert à deux pièces, et chacune la cite dans son carnet : un fichier ne part que si plus
  // aucun carnet ne le cite. À appeler une fois le carnet changé bien écrit. l : le logement ouvert, s'il n'est pas encore enregistré.
  function effacer(noms, Photos, l) {
    var Lg_ = window.Logement, ids = {}, cites = {}, voir = function (p) { if (p && p.id) ids[p.id] = true; };
    try { l = l || Lg_.charger(); } catch (e) { return; }   // sans le plan, on ne sait pas qui s'en sert : rien ne part
    (l.pieces || []).concat((l.bati || {}).orphelines || []).forEach(voir);
    try {   // les pièces des autres logements, et celles d'une version d'avant du plan
      Object.keys(localStorage).forEach(function (c) { if (c.indexOf("aplomb-photos-") === 0) try { ids[JSON.parse(localStorage.getItem(c)).piece] = true; } catch (e) { } });
    } catch (e) { }
    Object.keys(ids).forEach(function (id) { try { nomsCarnet(JSON.parse(Lg_.lireCarnet(id))).forEach(function (n) { cites[n] = true; }); } catch (e) { } });
    noms.forEach(function (n) { if (n && !cites[n]) try { Photos.supprimer(n); } catch (e) { } });
  }
  // Les fichiers d'un scan remplacé partent, une fois le nouveau bien écrit. Un scan rejoué reprend ses propres photos : elles restent.
  function jeterFichiers(vieux, neuf, Photos) {
    var neufs = neuf ? nomsScan(neuf) : [];
    effacer(nomsScan(vieux).concat(nomsTextures(vieux)).filter(function (n) { return neufs.indexOf(n) < 0; }), Photos);
  }
  // La mesure d'une pièce rangée dans son carnet (aplomb-photos-<id>), comme le fait la page Photos : l'ancien scan et
  // ses photos partent, la pièce est posée sur le plan (coins dans l'ordre de ordreAR(p, mur0)). Rend la pose.
  function carnet(p) {
    var S = null;
    try { S = JSON.parse(window.Logement.lireCarnet(p.id) || "null"); } catch (e) { S = null; }
    return S && S.v === 1 ? S : { v: 1, piece: p.id, etape: "accueil", mode: "structure", quoi: Af().MODES.structure.quoi, photos: [], refus: {}, applique: [] };
  }
  // Un scan où je n'ai pas retrouvé la pièce : gardé tel quel dans son carnet, avec la raison. La page Photos propose de réessayer ou de le jeter.
  function garderRate(p, brut, erreur, Photos) {
    var S = carnet(p), vieux = S.scanRate;
    S.scanRate = brut; brut.erreur = erreur; S.etape = "scan";
    window.Logement.garderCarnet(p.id, JSON.stringify(S));
    if (vieux && Photos) jeterFichiers(vieux, brut, Photos);
  }
  function ranger(p, sc, Photos, mur0) {
    var S = carnet(p), vieux = [S.scan, S.scanRate].filter(Boolean);
    sc.mur0 = mur0 || 0;
    if (sc.ar) sc.resultat = { lu: null, pose: poserAR(p, sc) };
    S.scan = sc; S.scanRate = null; S.etape = "scan";
    window.Logement.garderCarnet(p.id, JSON.stringify(S));   // une erreur ici (plus de place) : l'ancien scan est encore entier
    if (Photos) vieux.forEach(function (v) { jeterFichiers(v, sc, Photos); });
    return sc.resultat && sc.resultat.pose;
  }
  // Un scan rendu pendant que la page n'existait plus (ScanRendu.kt : { scan, essais }). Vrai s'il faut le ranger maintenant.
  // Après deux essais sans suite (l'appli s'est fermée en le lisant ?), la personne décide : ni page bloquée, ni scan perdu en silence.
  function reprendre(x, Photos) {
    var A = window.AplombScan;
    if (x.essais >= 2 && !confirm("Un scan attend d'être rangé, mais ça n'a pas marché jusqu'ici. Réessayer ?")) {
      if (confirm("Supprimer ce scan et ses photos ? Sinon, il reste en attente.")) {
        try { var s = JSON.parse(x.scan); effacer([s].concat((s.pieces || []).map(function (q) { return q.scan || {}; })).reduce(function (t, q) { return t.concat(nomsScan(q)); }, []), Photos); } catch (e) { }
        A.range();
      }
      return false;
    }
    if (A.essaye) A.essaye();
    return true;
  }

  window.Scan = { recaler: recaler, nomsScan: nomsScan, effacer: effacer, jeterFichiers: jeterFichiers, garderRate: garderRate, reprendre: reprendre, ranger: ranger, NB: NB, PAS: PAS, poserAR: poserAR, ordreAR: ordreAR, caler: caler, versPlan: versPlan, cap: cap, camera: camera, projeter: projeter, rayon: rayon, coinsPiece: coinsPiece, depart: depart, poseInitiale: poseInitiale,
    predire: predire, schema: schema, consignes: consignes, lire: lire, poser: poser, vues: vues, propositions: propositions, toucher: toucher, ajuster: ajuster };
})();
