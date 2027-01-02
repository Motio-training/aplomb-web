// Le projet d'un tutoriel sur mesure, dessiné à ses cotes : la vue 3D et les plans cotés viennent des mêmes volumes.
// La scène est en centimètres : x à droite, y du fond vers la personne, z en haut. Le moteur a y vers le fond : on l'inverse.
"use strict";
(function () {
  var Q = location.search, msg = document.getElementById("msg");
  function dire(t) { msg.textContent = t; msg.style.display = t ? "flex" : "none"; }
  function rendre(nom, donnees) { if (window.AplombScene && AplombScene.image) AplombScene.image(nom, donnees); else (window.IMAGES = window.IMAGES || {})[nom] = donnees; }
  function finir(ok) { if (window.AplombScene && AplombScene.fini) AplombScene.fini(ok); else window.FINI = ok; }

  // ------------------------------------------------------------ la scène, vérifiée : rien de ce qui est reçu n'est cru sur parole
  var FAM = { pin: ["pin", "#D8B27C"], chene: ["chene", "#BE9361"], noyer: ["noyer", "#7A5437"], panneau_blanc: ["laque", "#EFEDE8"], platre: ["mur", "#E9E5DC"],
    beton: ["beton", "#B5B3AD"], brique: ["brique", "#A65F45"], pierre: ["pierre", "#A9A091"], carrelage: ["carrelage", "#DAD8D2"], parquet: ["parquet", "#C09A6B"],
    acier: ["acier", "#C9CBCD"], metal_noir: ["metalpeint", "#34363A"], laiton: ["laiton", "#C9A45A"], plastique: ["plastique", "#8C9196"], verre: ["verre", "#CFE3E6"],
    tissu: ["tissu", "#9AA3A6"], isolant: ["laine", "#D9C77E"], terre: ["mat", "#5B4433"], herbe: ["gazon", "#7D9A56"] };
  function n(v) { v = +v; return isFinite(v) ? Math.max(-5000, Math.min(5000, v)) : 0; }
  function lire(brut) {
    var o = JSON.parse(brut), s = { vue: /^dess/.test(o.vue) ? o.vue : "face" };
    s.pieces = (o.pieces || []).slice(0, 80).map(function (q) {
      var r = { nom: String(q.nom || ""), cyl: q.forme === "cylindre", axe: /^[xyz]$/.test(q.axe) ? q.axe : "z", mat: FAM[q.matiere] ? q.matiere : "plastique", ajout: q.role === "ajout",
        etape: q.role === "ajout" ? Math.max(0, n(q.etape) | 0) : 0, x: n(q.x), y: n(q.y), z: n(q.z), l: n(q.l), p: n(q.p), h: n(q.h), angle: n(q.angle) };
      ["l", "p", "h"].forEach(function (k, i) { if (r[k] < 0) { r["xyz"[i]] += r[k]; r[k] = -r[k]; } r[k] = Math.max(r[k], 0.05); });
      return r;
    });
    s.cotes = (o.cotes || []).slice(0, 20).map(function (c) { return { nom: String(c.nom || ""), a: [n(c.x1), n(c.y1), n(c.z1)], b: [n(c.x2), n(c.y2), n(c.z2)] }; });
    return s;
  }
  function essai() {
    var m = function (nom, mat, role, etape, x, y, z, l, p, h, f, axe) { return { nom: nom, forme: f || "boite", axe: axe || "z", matiere: mat, role: role, etape: etape, x: x, y: y, z: z, l: l, p: p, h: h, angle: 0 }; };
    var P = [m("Mur", "platre", "existant", 0, -30, -10, 0, 240, 10, 220), m("Sol", "parquet", "existant", 0, -30, 0, -2, 240, 120, 2), m("Canapé", "tissu", "existant", 0, 0, 5, 0, 180, 85, 42), m("Dossier", "tissu", "existant", 0, 0, 5, 42, 180, 22, 38)];
    [20, 90, 160].forEach(function (x) {
      P.push(m("Cheville", "plastique", "ajout", 2, x - 0.4, -5, 122, 0.8, 5, 0.8, "cylindre", "y"), m("Équerre", "metal_noir", "ajout", 3, x - 1.5, 0, 118, 3, 0.5, 20), m("Équerre", "metal_noir", "ajout", 3, x - 1.5, 0, 137.5, 3, 20, 0.5));
    });
    P.push(m("Planche", "pin", "ajout", 4, 0, 0, 138, 180, 25, 1.8));
    var c = function (nom, a, b) { return { nom: nom, x1: a[0], y1: a[1], z1: a[2], x2: b[0], y2: b[1], z2: b[2] }; };
    return JSON.stringify({ vue: "face", pieces: P, cotes: [c("Longueur", [0, 25, 139.8], [180, 25, 139.8]), c("Hauteur du dessous", [180, 0, 0], [180, 0, 138]), c("Profondeur", [0, 0, 138], [0, 25, 138]), c("Première équerre", [0, 0, 118], [20, 0, 118]), c("Entre équerres", [20, 0, 118], [90, 0, 118])] });
  }
  var S;
  try { S = lire(/[?&]essai\b/.test(Q) ? essai() : AplombScene.lire()); } catch (e) { console.error("scène", e); }
  if (!S || !S.pieces.length) { dire("Ce projet n'a pas de dessin."); finir(false); return; }
  var derniere = Math.max.apply(null, S.pieces.map(function (q) { return q.etape; }));
  var etapes = S.pieces.map(function (q) { return q.ajout ? q.etape : 0; }).filter(function (e, i, t) { return e > 0 && t.indexOf(e) === i; }).sort(function (a, b) { return a - b; });

  // ------------------------------------------------------------ la 3D
  var A = window.Aplomb3D, T = window.THREE, V = null, cadres = {};
  var AZ = { face: -Math.PI / 2 + 0.5, dessus: -Math.PI / 2 + 0.4, dessous: -Math.PI / 2 + 0.4 }, EL = { face: 0.26, dessus: 0.85, dessous: -0.45 };
  function construire() {
    V = A && A.creer(document.getElementById("toile"));
    if (!V) return false;
    var tout = new T.Box3(), utile = new T.Box3();
    S.pieces.forEach(function (q, i) {
      var l = q.l / 100, p = q.p / 100, h = q.h / 100, long = l >= p && l >= h ? 0 : p >= h ? 1 : 2, F = FAM[q.mat], g;
      if (q.cyl) {
        var d = { x: [p, h, l], y: [l, h, p], z: [l, p, h] }[q.axe];
        g = new T.CylinderGeometry(0.5, 0.5, 1, 40).toNonIndexed(); g.rotateX(Math.PI / 2); g.scale(d[0], d[1], d[2]);   // debout, selon z
        if (q.axe === "x") g.rotateY(Math.PI / 2); else if (q.axe === "y") g.rotateX(Math.PI / 2);
        g.computeVertexNormals(); if (q.axe === "x" && Math.abs(p - h) > 1e-6) g = null;
        if (!g) { g = new T.CylinderGeometry(0.5, 0.5, 1, 40).toNonIndexed(); g.rotateZ(Math.PI / 2); g.scale(l, p, h); }
      } else g = A.pave(l, p, h, Math.min(0.0015, l / 6, p / 6, h / 6));
      g = A.deplier(g, long);
      var o = V.maille(g, V.matiere(F[0], F[1], { fil: /^(chene|noyer|pin)$/.test(F[0]) ? long : undefined }), { etape: q.ajout ? q.etape : 0, fin: 99, piece: q.ajout ? q.etape : -5 });
      o.position.set((q.x + q.l / 2) / 100, -(q.y + q.p / 2) / 100, (q.z + q.h / 2) / 100);
      if (q.angle) o.rotation.y = q.angle * Math.PI / 180;
      V.ajouter(o); o.updateMatrixWorld(true);
      tout.expandByObject(o); if (q.ajout) utile.expandByObject(o);
    });
    // Une cheville ou un tube noyés dans le mur ne se voient pas : une pastille jaune montre leur place, pendant leur étape.
    S.pieces.forEach(function (q) {
      if (!q.ajout) return;
      var o = [q.x, q.y, q.z], t = [q.l, q.p, q.h], hote = S.pieces.filter(function (r) {
        return !r.ajout && !r.angle && q.x >= r.x - 0.1 && q.y >= r.y - 0.1 && q.z >= r.z - 0.1 && q.x + q.l <= r.x + r.l + 0.1 && q.y + q.p <= r.y + r.p + 0.1 && q.z + q.h <= r.z + r.h + 0.1;
      })[0];
      if (!hote) return;
      var ho = [hote.x, hote.y, hote.z], ht = [hote.l, hote.p, hote.h], best = null;
      [[1, 1], [2, 1], [2, -1], [0, 1], [0, -1]].forEach(function (d) {
        var e = d[1] > 0 ? ho[d[0]] + ht[d[0]] - o[d[0]] - t[d[0]] : o[d[0]] - ho[d[0]];
        if (!best || e < best.e - 0.05) best = { e: e, i: d[0], s: d[1] };
      });
      if (best.e > 6) return;
      var c = o.map(function (v, i) { return v + t[i] / 2; }), g = new T.CylinderGeometry(0.5, 0.5, 1, 32).toNonIndexed();
      c[best.i] = (best.s > 0 ? ho[best.i] + ht[best.i] : ho[best.i]) + best.s * 0.3;
      var lat = t.map(function (v, i) { return i === best.i ? 0.006 : Math.min(Math.max(v, 4.5), 60) / 100; });
      g.scale(1, 1, 1); if (best.i === 0) g.rotateZ(Math.PI / 2); else if (best.i === 2) g.rotateX(Math.PI / 2);
      g.scale(lat[0], lat[1], lat[2]);
      var m = V.maille(A.deplier(g, 0), V.matiere("mat", "#FFB800", { cle: "repere" }), { etape: q.etape, fin: q.etape, piece: -6 });
      m.position.set(c[0] / 100, -c[1] / 100, c[2] / 100); V.ajouter(m);
    });
    if (utile.isEmpty()) utile = tout.clone();
    V.lumiere({ soleil: [-0.6, -0.9, S.vue === "dessous" ? 0.5 : 1.3], zone: tout, soleilI: 2.4, soleilC: [1.0, 0.95, 0.88], cielI: 1.3, env: 0.55 });
    // Une étape se regarde de plus près que l'ensemble, sans perdre de vue ce qui l'entoure.
    var marge = function (b, m) { var t = b.getSize(new T.Vector3()), k = Math.max(t.x, t.y, t.z) * m; return b.clone().expandByScalar(k).intersect(tout); };
    cadres.tout = tout; cadres.utile = marge(utile, 0.22);
    etapes.forEach(function (e) {
      var b = new T.Box3();
      V.racine.traverse(function (x) { if (x.isMesh && x.userData.piece === e) b.expandByObject(x); });
      cadres[e] = marge(b, 0.3);
    });
    return true;
  }
  function viser(cle, serre) { V.aller(V.cadrer(cadres[cle] || cadres.utile, AZ[S.vue], EL[S.vue], serre || { haut: 0.05, bas: 0.05, cote: 0.05 })); }

  // ------------------------------------------------------------ le plan coté
  // Chaque vue : ce qui va à droite, ce qui monte, ce qui s'approche de l'œil.
  var VUES = { face: { nom: "De face", u: 0, v: 2, w: 1, sens: 1 }, cote: { nom: "De côté", u: 1, v: 2, w: 0, sens: 1 }, dessus: { nom: "De dessus", u: 0, v: 1, w: 2, sens: 1, bas: true } };
  if (S.vue === "dessous") { VUES.dessus.nom = "De dessous"; VUES.dessus.sens = -1; }
  function long3(c) { return Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1], c.b[2] - c.a[2]); }
  function lisibles(k) {   // les cotes parallèles à cette vue : les seules qui s'y lisent à leur vraie longueur
    var W = VUES[k]; return S.cotes.filter(function (c) { var L = long3(c), d = Math.hypot(c.b[W.u] - c.a[W.u], c.b[W.v] - c.a[W.v]); return L > 0.05 && Math.abs(L - d) < 0.02 * L + 0.02; });
  }
  function cm(v) { return (Math.round(v * 10) / 10).toString().replace(".", ",") + " cm"; }
  function plan(toile, k, w, h, dpr) {
    toile.width = w * dpr; toile.height = h * dpr;
    var x = toile.getContext("2d"), W = VUES[k], cotes = lisibles(k); x.scale(dpr, dpr); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h);
    var min = [1e9, 1e9], max = [-1e9, -1e9], u0 = [1e9, 1e9], u1 = [-1e9, -1e9];
    var formes = S.pieces.map(function (q) {
      var o = [q.x, q.y, q.z], t = [q.l, q.p, q.h], a = [o[W.u], o[W.v]], b = [a[0] + t[W.u], a[1] + t[W.v]], pts = [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]];
      if (q.angle && k === "face") { var c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = -q.angle * Math.PI / 180; pts = pts.map(function (p) { var dx = p[0] - c[0], dy = p[1] - c[1]; return [c[0] + dx * Math.cos(r) - dy * Math.sin(r), c[1] + dx * Math.sin(r) + dy * Math.cos(r)]; }); }
      pts.forEach(function (p) { for (var i = 0; i < 2; i++) { min[i] = Math.min(min[i], p[i]); max[i] = Math.max(max[i], p[i]); if (q.ajout) { u0[i] = Math.min(u0[i], p[i]); u1[i] = Math.max(u1[i], p[i]); } } });
      return { q: q, pts: pts, rond: q.cyl && "xyz".indexOf(q.axe) === W.w, prof: W.sens * (o[W.w] + t[W.w]) };
    }).sort(function (a, b) { return a.prof - b.prof; });
    cotes.forEach(function (c) { [c.a, c.b].forEach(function (p) { min[0] = Math.min(min[0], p[W.u]); max[0] = Math.max(max[0], p[W.u]); min[1] = Math.min(min[1], p[W.v]); max[1] = Math.max(max[1], p[W.v]); }); });
    var m = 18, ech = Math.min((w - 2 * m) / (max[0] - min[0]), (h - 2 * m) / (max[1] - min[1]));
    var ox = (w - ech * (max[0] - min[0])) / 2, oy = (h - ech * (max[1] - min[1])) / 2;
    function P(p) { return [ox + (p[0] - min[0]) * ech, W.bas ? oy + (p[1] - min[1]) * ech : h - oy - (p[1] - min[1]) * ech]; }
    formes.forEach(function (f) {
      x.beginPath();
      if (f.rond) { var c = P([(f.pts[0][0] + f.pts[2][0]) / 2, (f.pts[0][1] + f.pts[2][1]) / 2]); x.arc(c[0], c[1], Math.max(1.5, Math.abs(f.pts[2][0] - f.pts[0][0]) / 2 * ech), 0, 7); }
      else { f.pts.forEach(function (p, i) { p = P(p); if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); }
      x.fillStyle = f.q.ajout ? "#FFE7A8" : "#EFEEEA"; x.fill();
      x.strokeStyle = f.q.ajout ? "#222420" : "#A7A89F"; x.lineWidth = f.q.ajout ? 1.6 : 1; x.stroke();
    });
    // Les cotes : à côté de ce qu'elles mesurent, chacune sur sa ligne, le texte jamais sur un autre.
    var pris = [];
    function libre(b) { return b[0] >= 2 && b[1] >= 2 && b[2] <= w - 2 && b[3] <= h - 2 && !pris.some(function (r) { return b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]; }); }
    x.font = "600 13px Manrope, system-ui, Roboto, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    cotes.slice().sort(function (a, b) { return long3(a) - long3(b); }).forEach(function (c) {
      var a = P([c.a[W.u], c.a[W.v]]), b = P([c.b[W.u], c.b[W.v]]), t = cm(long3(c)), lt = x.measureText(t).width + 10, hor = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
      var ch = P([(u0[0] + u1[0]) / 2, (u0[1] + u1[1]) / 2]), signe = hor ? (a[1] <= ch[1] ? -1 : 1) : (a[0] < ch[0] ? -1 : 1), choix = null;
      for (var tour = 0; tour < 40 && !choix; tour++) {
        var d = (16 + 21 * (tour >> 1)) * signe * (tour % 2 ? -1 : 1), y0 = hor ? a[1] + d : 0, x0 = hor ? 0 : a[0] + d;
        var cx = hor ? Math.max(lt / 2 + 3, Math.min(w - lt / 2 - 3, (a[0] + b[0]) / 2)) : x0, cy = hor ? y0 : (a[1] + b[1]) / 2;
        var boite = hor ? [Math.min(a[0], b[0], cx - lt / 2), y0 - 10, Math.max(a[0], b[0], cx + lt / 2), y0 + 10] : [cx - lt / 2, cy - 10, cx + lt / 2, cy + 10];
        if (libre(boite)) choix = { a: hor ? [a[0], y0] : [x0, a[1]], b: hor ? [b[0], y0] : [x0, b[1]], c: [cx, cy], boite: boite };
      }
      if (!choix) return;
      pris.push(choix.boite); if (!hor) pris.push([choix.a[0] - 3, Math.min(a[1], b[1]), choix.a[0] + 3, Math.max(a[1], b[1])]);
      x.strokeStyle = "#8B8C84"; x.lineWidth = 0.8; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(choix.a[0], choix.a[1]); x.moveTo(b[0], b[1]); x.lineTo(choix.b[0], choix.b[1]); x.stroke();
      x.strokeStyle = "#222420"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(choix.a[0], choix.a[1]); x.lineTo(choix.b[0], choix.b[1]);
      [choix.a, choix.b].forEach(function (p) { x.moveTo(p[0] - 4, p[1] + 4); x.lineTo(p[0] + 4, p[1] - 4); }); x.stroke();
      x.fillStyle = "#fff"; x.fillRect(choix.c[0] - lt / 2 + 2, choix.c[1] - 9, lt - 4, 18); x.fillStyle = "#222420"; x.fillText(t, choix.c[0], choix.c[1] + 0.5);
      (toile.dites = toile.dites || []).push(c.nom + " " + t);
    });
  }
  var plans = Object.keys(VUES).filter(function (k) { return lisibles(k).length; });

  // ------------------------------------------------------------ les images du tutoriel, prises l'une après l'autre
  function photos() {
    document.body.classList.add("photo");
    if (!construire()) { plans.forEach(unPlan); finir(true); return; }   // pas de 3D sur ce téléphone : les plans au moins
    function unPlan(k) { var c = document.createElement("canvas"); plan(c, k, 460, 345, 2.2); rendre("plan-" + k, c.toDataURL("image/jpeg", 0.9)); }
    var liste = [["vue", 99, "utile", -1]].concat(etapes.map(function (e) { return ["etape-" + e, e, e, e]; }));
    V.charge(function () {
      (function suite() {
        var q = liste.shift();
        if (!q) { plans.forEach(unPlan); dire(""); finir(true); return; }
        V.etape(q[1]); V.surligner(q[3]); viser(q[2]);
        setTimeout(function () { try { rendre(q[0], V.photo(1000, 750, "#F5F3EE")); } catch (e) { console.error("photo", e); } suite(); }, 60);
      })();
    }, 9000);
  }
  if (/[?&]photos\b/.test(Q)) { try { photos(); } catch (e) { console.error("projet", e); finir(false); } return; }

  // ------------------------------------------------------------ la page à toucher
  var bv = document.getElementById("vues"), be = document.getElementById("etapes"), dit = document.getElementById("dit"), tp = document.getElementById("plan");
  var ok3d = false; try { ok3d = construire(); } catch (e) { console.error("projet", e); }
  var vue = "", etape = 0;
  function bouton(parent, texte, fn) { var b = document.createElement("button"); b.type = "button"; b.textContent = texte; b.addEventListener("click", fn); parent.appendChild(b); return b; }
  function actif(parent, b) { [].forEach.call(parent.children, function (z) { z.classList.toggle("actif", z === b); }); }
  function montrerPlan() { var r = tp.getBoundingClientRect(); tp.dites = []; plan(tp, vue, r.width, r.height, window.devicePixelRatio || 1); dit.textContent = "En jaune, ce que tu ajoutes. En gris, ce qui est déjà là."; }
  function choisir(k, b) {
    vue = k; actif(bv, b); tp.style.display = k === "3d" ? "none" : "block"; be.style.visibility = k === "3d" ? "visible" : "hidden";
    if (k === "3d") dit.textContent = "Un doigt : tourner. Deux doigts : zoomer. Deux touchers : revenir."; else montrerPlan();
  }
  function aller(e, b) { etape = e; actif(be, b); V.etape(e || 99); V.surligner(e || -1); viser(e || "utile"); }
  if (ok3d) {
    var premier = bouton(bv, "En 3D", function () { choisir("3d", premier); });
    var fini = bouton(be, "Terminé", function () { aller(0, fini); });
    etapes.forEach(function (e) { var b = bouton(be, "Étape " + e, function () { aller(e, b); }); });
    aller(0, fini); V.premiere(function () { dire(""); });
  } else dire("");
  plans.forEach(function (k) { var b = bouton(bv, VUES[k].nom, function () { choisir(k, b); }); });
  if (!bv.children.length) { dire("Ce téléphone ne peut pas afficher ce dessin."); return; }
  bv.children[0].click();
  window.addEventListener("resize", function () { if (vue !== "3d") montrerPlan(); else if (V) viser(etape || "utile"); });
  window.PROJET = { S: S, V: V, plan: plan, plans: plans };
})();
