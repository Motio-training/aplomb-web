// Le guide complet d'un projet de l'atelier : guide-meuble.html?id=<projet>, et &etape=<titre> pour arriver à une étape. Le même contenu qu'un tutoriel (matériel, outils,
// étapes détaillées, schémas, contrôles), écrit à partir du projet enregistré. Ses étapes sont celles du chantier (Notice.etapes).
// D'où vient chaque chose : les gestes et leur ordre du film du montage (montage.js), les cotes de la géométrie (atelier.js,
// schemas-meuble.js), les perçages du plan (fabrication.js), les conseils de textes-meuble.js. Les images 3D sont prises dans le film,
// quand elles approchent de l'écran ; sans 3D, le dessin au trait les remplace.
"use strict";
(function () {
  var A = window.Atelier, E = A.echapper, N = window.Notice, S = window.SchemasMeuble, X = window.TextesMeuble, app = document.getElementById("app");
  // ADRESSE : ce qui désigne le projet, repris par les liens vers la 3D et vers la page du projet.
  var Q = new URLSearchParams(location.search), base = A.charger(), id = Q.get("id"), modele = Q.get("modele"), pr = A.demande(Q);
  var ADRESSE = modele ? "modele=" + encodeURIComponent(modele) : "id=" + encodeURIComponent(id) + (Q.get("brouillon") ? "&brouillon=1" : "");
  function versProjet(plus) { return E(modele ? "projet-" + modele + ".html" + (plus ? "?" + plus : "") : "projet.html?id=" + encodeURIComponent(id) + (plus ? "&" + plus : "")); }
  function retour() { if (window.fermer3d && window.fermer3d()) return; A.sortir(); }
  if (!pr) { app.innerHTML = '<p class="vide">Ce projet n\'existe plus.</p><p><a href="atelier.html">Retour à l\'atelier</a></p>'; return; }
  if (!pr.layout && pr.gen === "meuble") pr.layout = { etageres: [], montants: [] };
  // Ce que l'appli poserait autrement aujourd'hui : le guide garde le meuble enregistré (le chantier le suit), et le dit.
  var essai = A.copie(pr), mieux = null; try { mieux = A.reprendre(essai); } catch (e) { }
  var R = A.calculer(pr), film = null; try { film = Montage.film(R, pr); } catch (e) { console.error("film", e); }
  var etapes = N.etapes(R), nAvant = (R.avant || []).length, meuble = pr.gen === "meuble" || pr.gen === "dessin", T = X.projet(pr.gen);
  var tech = R.assemblage ? R.assemblage.cle : "", TECH = tech ? Fabrication.TECHNIQUES[tech] : null, B = R.pieces.map(S.boite), MAT = A.MAT;
  var L = R.dims; function type(q) { return MAT[q.mat].type; }
  function a(re, etape) { return R.pieces.some(function (q) { return re.test(q.nom) && (etape == null || q.etape === etape); }); }
  function achete(re) { return R.achats.some(function (x) { return re.test(x.nom); }); }
  function maj(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function liste(l) { return l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " et " + l[l.length - 1]; }
  function uniques(l) { return l.filter(function (x, i) { return x != null && x !== "" && l.indexOf(x) === i; }); }
  function phrases(t) { return String(t || "").split(/(?<=[.!?])\s+(?=[A-ZÀÉÈÊÎÔ«0-9])/).filter(Boolean); }
  function pastille(r) { return r ? '<span class="pastille">' + E(r) + "</span>" : ""; }
  var ep = (R.pieces.filter(function (q) { return type(q) === "panneau" && q.etape <= 2 && q.ep > 10; })[0] || { ep: 18 }).ep;
  var drapeaux = { toujours: 1, meuble: meuble, table: pr.gen === "table", dehors: !meuble && pr.gen !== "table" && pr.gen !== "plateau", panneau: a(/./) && R.pieces.some(function (q) { return type(q) === "panneau"; }),
    tiroirs: a(/^Façade de tiroir/), portes: a(/^(Porte|Abattant)/, 5), chants: achete(/^Chant/), fond: a(/^Fond$/) };
  if (tech) drapeaux[tech] = 1; if (pr.gen === "table") drapeaux.tourillons = 1;

  // ------------------------------------------------------------ les noms, en français
  var FEM = /^(Séparation|Étagère|Traverse|Lisse|Tablette|Planche(?!r)|Lame|Façade|Porte|Plinthe|Sablière|Contrefiche|Tôle|Plaque|Cloison|Rampe|Trappe|Glissière|Poignée)/;
  function simple(nom) { return nom.replace(/\s*\(.*\)$/, "").toLowerCase(); }
  function le(nom) { var n = simple(nom); return (/^[aeéêiou]/.test(n) ? "l'" : FEM.test(nom) ? "la " : "le ") + n; }
  function contre(nom) { return le(nom); }
  // Le nom au pluriel : tout ce qui vient après « de », « à » ou « en » ne change pas, ni « avant » et « arrière ».
  function pluriel(nom) { var fini = false; return simple(nom).split(" ").map(function (m) { fini = fini || /^(de|du|des|en|à|au|sur|sous)$/.test(m) || /^d'/.test(m); return fini || /^(avant|arrière|gauche|béton)$/.test(m) || /[sxz]$/.test(m) ? m : /(eau|eu)$/.test(m) ? m + "x" : m + "s"; }).join(" "); }
  function dims(q) { var c = A.cotes(q); return MAT[q.mat].type === "barre" ? A.cm(c[0]) : A.fmt(c[0] / 10) + " × " + A.fmt(c[1] / 10) + " cm"; }
  function rep(q) { return q.rep ? " <b>" + E(q.rep) + "</b>" : ""; }

  // ------------------------------------------------------------ les images
  var photos = [];
  // Une image du film à l'instant t ; secours : l'étape à dessiner au trait si la 3D n'est pas possible.
  // c : d'où regarder (studio3d.js, regard) ; sans lui, comme le film à cet instant.
  function photo(t, legende, etape, c) {
    if (t == null || !film) return "";
    if (c) c.t = t; photos.push({ t: t, etape: etape, c: c, legende: legende });
    var vue = etape == null || etape < 1 ? "" : "&amp;etape=" + etape;
    return '<figure class="photo avec3d rendu" data-photo="' + (photos.length - 1) + '" data-3d="atelier.html?' + E(ADRESSE) + vue + '" data-titre="' + E(legende) + '"><span class="tourner3d"><i class=pic-cube></i> 3D</span><div class="image attend"></div><figcaption>' + E(legende) + "</figcaption></figure>";
  }
  function schema(svg, legende) { return svg ? '<figure class="schema">' + svg + "<figcaption>" + legende + "</figcaption></figure>" : ""; }
  // Un geste déjà illustré dans les tutoriels (img/gestes), avec sa vue 3D.
  function geste(nom, legende) { return '<figure class="photo avec3d" data-3d="schema.html#' + nom + '" data-titre="' + E(legende) + '"><span class="tourner3d"><i class=pic-cube></i> 3D</span><img src="img/gestes/' + nom + '.webp" alt="' + E(legende) + '" loading="lazy"><figcaption>' + E(legende) + "</figcaption></figure>"; }
  function ol(l, debut) { return l.length ? '<ol style="counter-reset:g ' + (debut || 0) + '">' + l.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>" : ""; }
  function points(l) { return l.length ? '<ul class="points">' + l.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" : ""; }

  // ------------------------------------------------------------ le montage, lu dans le film
  function scene(et) { return film ? film.scenes.filter(function (s) { return s.n === et.n && s.titre === et.titre; })[0] || null : null; }
  function gestes(sc) { return sc ? film.gestes.filter(function (g) { return g.t0 >= sc.t0 - 1e-6 && g.t0 < sc.t1; }) : []; }
  function a50(g, k) { return g ? g.t0 + (g.t1 - g.t0) * (k == null ? 0.5 : k) : null; }
  function prepare(titre) { return film ? film.scenes.filter(function (s) { return s.n === 0 && s.titre === titre; })[0] || null : null; }
  var NOMS_FIX = { tourillon: ["tourillon", "tourillons"], vis: ["vis", "vis"], lamelle: ["lamelle", "lamelles"], poche: ["vis en biais", "vis en biais"], equerre: ["équerre", "équerres"], excentrique: ["excentrique", "excentriques"], pointe: ["pointe", "pointes"], charniere: ["charnière", "charnières"], taquet: ["taquet", "taquets"] };
  function fixations(c) { return liste(Object.keys(c).map(function (k) { var n = NOMS_FIX[k.split("|")[0]] || [k, k], d = k.split("|")[1]; return c[k] + " " + n[c[k] > 1 ? 1 : 0] + (d ? " " + d : ""); })); }
  // Les pièces d'une scène, dans l'ordre, avec ce qui les tient à celles déjà posées. Deux pièces pareilles posées pareil ne font qu'un geste.
  function ordre(sc, deja) {
    var G = gestes(sc), rang = {}, l = [], l2 = [];
    G.forEach(function (g) { if (g.sorte === "piece") { rang[g.i] = l.length; l.push({ i: g.i, q: R.pieces[g.i], g: g, avec: {}, voisins: [] }); } });
    G.forEach(function (g) {
      if (g.sorte !== "fix" || g.a == null || g.b == null) return;
      var x = rang[g.a], y = rang[g.b], qui = x == null ? y : y == null ? x : Math.max(x, y); if (qui == null) return;
      var p = l[qui], autre = p.i === g.a ? g.b : g.a, k = g.type + (g.type === "vis" ? "|" + A.fmt(g.d) + " × " + A.fmt(g.long) : "");
      p.avec[k] = (p.avec[k] || 0) + 1; if (p.voisins.indexOf(autre) < 0) p.voisins.push(autre);
    });
    l.forEach(function (p) {
      var cle = p.q.nom + "|" + p.voisins.map(function (v) { return v; }).sort().join(","), d = l2[l2.length - 1];
      if (d && d.cle === cle || d && !p.voisins.length && !d.p[0].voisins.length && d.p[0].q.nom === p.q.nom) d.p.push(p); else l2.push({ cle: cle, p: [p] });
    });
    return meuble ? l2 : fondre(l2, sc);
  }
  // Hors des meubles, deux pièces pareilles posées contre des pièces pareilles ne font qu'un geste, même si le film les pose à tour de
  // rôle ; et le second cadre d'une table, monté à l'étape d'avant, arrive d'un bloc.
  function fondre(l, sc) {
    var r = [], par = {}, cadre = null;
    l.forEach(function (x) {
      var q = x.p[0].q;
      if (pr.gen === "table" && /^Relier/.test(sc.titre) && /^(Pied|Traverse courte)/.test(q.nom)) { if (!cadre) r.push(cadre = { p: [], cadre: true }); cadre.p = cadre.p.concat(x.p); return; }
      var k = q.nom + "|" + q.rep + "|" + uniques(x.p[0].voisins.map(function (i) { return R.pieces[i].nom + R.pieces[i].rep; })).sort().join();
      if (par[k]) par[k].p = par[k].p.concat(x.p); else r.push(par[k] = { p: x.p.slice() });
    });
    return r;
  }
  // La place d'une pièce sur sa voisine, lue au même endroit que sur le tracé : depuis le bas, ou depuis la gauche.
  function place(p) {
    for (var k = 0; k < p.voisins.length; k++) {
      var v = R.pieces[p.voisins[k]], b = B[p.voisins[k]], c = B[p.i], debout = Math.abs(v.w[0]) > 0.7, couchee = Math.abs(v.w[2]) > 0.7, mince = c[1][debout ? 2 : 0] - c[0][debout ? 2 : 0];
      if (!debout && !couchee || mince > 60) continue;
      var d = debout ? c[0][2] - b[0][2] : c[0][0] - b[0][0]; if (d < 2 || (debout ? b[1][2] - c[1][2] : b[1][0] - c[1][0]) < 2) continue;
      return { d: d, ou: debout ? "du bas " + (FEM.test(v.nom) ? "de " + le(v.nom) : "du " + simple(v.nom)) : "du bout gauche " + (FEM.test(v.nom) ? "de " + le(v.nom) : "du " + simple(v.nom)) };
    }
    return null;
  }
  function phrase(gr, premier) {
    var p = gr.p, q = p[0].q, n = p.length, reps = uniques(p.map(function (x) { return x.q.rep; })), memes = uniques(p.map(function (x) { return dims(x.q); })), t;
    function lettres(l) { return l.length ? " " + liste(l.map(function (r) { return "<b>" + E(r) + "</b>"; })) : ""; }
    if (gr.cadre) t = "Présente le second cadre (" + liste(uniques(p.map(function (x) { return (x.q.nom === "Pied" ? "pieds" : simple(x.q.nom)) + rep(x.q); }))) + ") au bout des pièces que tu viens de poser, et emboîte-le d'un coup";
    else {
      t = (premier ? "Commence par " : "Pose ") + (n > 1 ? "les " + n + " " + pluriel(q.nom) : le(q.nom)) + lettres(reps) + (memes.length === 1 ? " (" + memes[0] + ")" : "");
      // Ses voisines : « la séparation D », « les 2 séparations D ». Sur elles, dessous, ou contre elles.
      var V = uniques([].concat.apply([], p.map(function (x) { return x.voisins; }))), par = {}, cles = [];
      V.forEach(function (i) { var w = R.pieces[i], k = w.nom + "|" + (w.rep || ""); if (!par[k]) { par[k] = []; cles.push(k); } par[k].push(i); });
      if (cles.length > 4) { par = {}; cles = []; V.forEach(function (i) { var k = R.pieces[i].nom + "|"; if (!par[k]) { par[k] = []; cles.push(k); } par[k].push(i); }); }
      if (cles.length) {
        var bas = Math.min.apply(null, p.map(function (x) { return B[x.i][0][2]; })), haut = Math.max.apply(null, p.map(function (x) { return B[x.i][1][2]; }));
        var mot = meuble ? "contre" : V.every(function (i) { return B[i][1][2] <= bas + 3; }) ? "sur" : V.every(function (i) { return B[i][0][2] >= haut - 3; }) ? "sous" : "contre";
        t += " " + mot + " " + liste(cles.map(function (k) { var l = par[k], w = R.pieces[l[0]], r = k.split("|")[1]; return (l.length > 1 ? "les " + l.length + " " + pluriel(w.nom) : le(w.nom)) + (r ? " <b>" + E(r) + "</b>" : ""); }));
      }
      var pl = p.map(place), sens = uniques(pl.map(function (x) { return x && x.ou; }));
      if (pl.every(Boolean) && sens.length === 1) t += ", à " + liste(uniques(pl.map(function (x) { return A.fmt(x.d / 10); }))) + " cm " + sens[0];
    }
    var c = {}; p.forEach(function (x) { Object.keys(x.avec).forEach(function (k) { c[k] = (c[k] || 0) + x.avec[k]; }); });
    return t + "." + (Object.keys(c).length ? "<small>" + maj(fixations(c)) + (n > 1 ? " en tout" : "") + ".</small>" : "");
  }
  // L'ordre du montage, découpé en quelques moments : une image 3D, puis les gestes qu'elle montre.
  function moments(sc, max, deja, etape) {
    var l = ordre(sc); if (!l.length) return { html: "", n: deja };
    var k = Math.min(max, l.length), h = "", n = deja, premier = sc.n === 1 && film.scenes.filter(function (s) { return s.n > 0; })[0] === sc;
    var lots = []; for (var j = 0; j < k; j++) lots.push(l.slice(Math.round(j * l.length / k), Math.round((j + 1) * l.length / k)));
    if (premier && lots.length > 1 && lots[0].length === 1) lots.splice(0, 2, lots[0].concat(lots[1]));   // une planche seule ne montre rien
    for (var m = 0; m < lots.length; m++) {
      var lot = lots[m];
      var der = lot[lot.length - 1].p, x0 = der[der.length - 1];
      h += '<div class="moment">' + photoArrivee(x0.g, 0.5, (lot.length > 1 ? "Gestes " + (n + 1) + (lot.length > 2 ? " à " : " et ") + (n + lot.length) : "Geste " + (n + 1)) + " : " + (lot[lot.length - 1].cadre ? "le second cadre" : le(x0.q.nom) + (x0.q.rep ? " " + x0.q.rep : "")) + " se met en place.", etape) + ol(lot.map(function (x, i) { return phrase(x, premier && !m && !i); }), n) + "</div>";
      n += lot.length;
    }
    return { html: h, n: n };
  }
  // Les cadrages des images. Une fixation : l'outil et le bois autour. k : où en est le geste (l'outil levé entre deux coups, la vis à moitié).
  var SERRE = { haut: 0.07, bas: 0.07, cote: 0.05 };
  var ecorche = null;   // les pièces à ne pas montrer : ce qui se pose à l'intérieur se voit
  function sens(g) { return g.tenue ? g.tenue.n : g.n; }   // dans quel sens l'outil pousse (une cheville peut entrer à l'envers de son joint)
  function photoFix(g, legende, n, r) {
    if (!g) return ""; var coup = /tourillon|lamelle|pointe/.test(g.type), dedans = /vis|taquet|charniere|excentrique|poche/.test(g.type) && meuble;
    return photo(a50(g, coup ? 0.67 : g.type === "equerre" ? 0.85 : 0.6), legende, n, { pres: g.p, vers: sens(g), r: r || (coup || g.type === "equerre" ? 0.42 : 0.5), dedans: dedans ? g.type : false, sans: ecorche, coin: g.type === "equerre" && g.u ? [g.u[0] + g.v[0], g.u[1] + g.v[1], g.u[2] + g.v[2]] : false });
  }
  function recul(de, k) { return (de || [0, 0, 0]).map(function (x) { return x * (1 - k * k * (3 - 2 * k)); }); }
  // Ce qui est déjà debout à l'instant t, et la pièce g qui arrive.
  function photoArrivee(g, k, legende, n, o) {
    if (!g || g.i != null && type(R.pieces[g.i]) === "beton") return "";   // un plot coulé dans son trou ne se voit pas
    var t = a50(g, k), c = { pieces: [], aussi: [], marges: SERRE }, qui = g.pieces || [g.i], d = recul(g.de, k); Object.keys(o || {}).forEach(function (x) { c[x] = o[x]; });
    if (ecorche) c.sans = ecorche;
    if (!c.seul) film.gestes.forEach(function (x) { if (x.sorte === "piece" && x.t0 <= t && qui.indexOf(x.i) < 0) c.pieces.push(x.i); }); else c.pieces = c.seul === true ? [] : c.seul;
    qui.forEach(function (i) { c.aussi.push([i, d]); }); return photo(t, legende, n, c);
  }
  // Le premier geste vu de près dans une étape : la fixation, l'outil en main.
  function dePres(sc, re) {   // jamais par en dessous si une autre se voit mieux
    var l = gestes(sc).filter(function (g) { return g.sorte === "fix" && (!re || re.test(g.type)); }), o = l.filter(function (g) { return g.outil; }); if (o.length) l = o;
    if (pr.gen === "abri") { o = l.filter(function (g) { return g.n && sens(g)[1] > -0.5; }); if (o.length) l = o; }   // l'abri est contre la maison : on ne regarde pas depuis le mur
    // … ni au ras du sol, où le manche du maillet entrerait dedans.
    return l.filter(function (g) { return g.n && sens(g)[2] < 0.5 && g.p[2] > 60; })[0] || l.filter(function (g) { return !g.n || sens(g)[2] < 0.5; })[0] || l[0];
  }

  // ------------------------------------------------------------ l'étape « Préparer les pièces »
  function preparer() {
    var h = "", D = prepare("Tracer et découper"), C = prepare("Plaquer les chants visibles"), P = prepare("Tracer et percer"), panneaux = R.debit.some(function (g) { return MAT[g.mat].type === "panneau"; }), barres = R.debit.some(function (g) { return MAT[g.mat].type === "barre"; });
    var gd = gestes(D).filter(function (g) { return g.sorte === "debit"; })[0], tr1 = gd && gd.coupes && gd.coupes[0];
    h += "<h3>Couper</h3>" + (tr1 ? photo(tr1.t0 + (tr1.t1 - tr1.t0) * 0.6, MAT[gd.mat].type === "panneau" ? "Le panneau posé à plat, la scie guidée le long du trait." : "La pièce posée à plat, la scie en travers, juste à côté du trait.", 0, { etabli: [gd.large, gd.haut], pt: [0, 1].map(function (a) { return tr1.a[a] + (tr1.b[a] - tr1.a[a]) * 0.6; }), r: 0.5, el: 0.5 }) : "");
    var l = [];
    if (panneaux) l.push("Au plus simple, donne le plan de découpe au magasin : leur scie coupe droit et d'équerre. Certains magasins limitent le nombre de coupes : demande alors les grandes bandes, et garde les petites pour chez toi.",
      "Chez toi, pose le panneau sur des chutes ou une plaque de polystyrène, la belle face dessous : la scie éclate le bord du dessus. Serre une règle bien droite et fais glisser la scie contre elle.",
      "Coupe d'abord les bandes sur toute la longueur, puis les pièces dans chaque bande. Scie du côté chute du trait : l'épaisseur de la lame (4 mm) est comptée dans le plan.");
    var fil = R.debit.filter(function (g) { return g.fil; });
    if (fil.length) l.push((fil.length > 1 ? "Pièces " : "Pièce ") + liste(fil.map(function (g) { return "<b>" + E(g.rep) + "</b>"; })) + " : garde le sens du plan. Le fil du bois va d'un panneau vertical à l'autre ; tournée d'un quart de tour, la planche plierait bien plus.");
    if (barres) l.push("Coupe les pièces longues en premier : leurs chutes servent aux petites.", "Serre ensemble les pièces de même longueur et trace-les d'un seul trait à l'équerre : elles seront identiques.");
    l.push("Écris tout de suite la lettre de chaque pièce sur un chant qui ne se verra pas, avec une flèche vers l'avant.", "Pose l'une sur l'autre les pièces de même lettre : elles doivent tomber juste.");
    h += ol(l);
    if (R.pieces.some(function (q) { return /^Fond$/.test(q.nom); })) h += '<aside class="astuce"><b>Le fond en dernier</b><p>Ne coupe pas le fond tout de suite. Attends que le meuble soit monté, mesure-le, et coupe alors : il rattrape un millimètre de trop ou de moins.</p></aside>';
    h += "<h3>Les pièces</h3>" + N.tableDebit(R);
    if (R.plans.length) h += "<h3>Le plan de découpe</h3><p>" + (panneaux && barres ? "Chaque panneau et chaque barre tels que tu les achètes" : panneaux ? "Chaque panneau tel que tu l'achètes" : "Chaque barre telle que tu l'achètes") + ", avec ses pièces et leurs lettres.</p>" + R.plans.map(function (pl) { return N.planSvg(R, pl); }).join("") + feuilleA4("decoupe", "Imprimer le plan de découpe");
    if (C) {
      var g1 = gestes(C).filter(function (g) { return g.sorte === "chant"; })[0];
      h += "<h3>Plaquer les chants</h3>" + photo(a50(g1, 0.55), "La bande encollée recouvre peu à peu le bord brut du panneau.", 0, surEtabli(g1, 0.55, 0.24));
      h += ol(["Pièces à plaquer : " + liste(R.debit.filter(function (g) { return g.chant && MAT[g.mat].chant; }).map(function (g) { return "<b>" + E(g.rep) + "</b>"; })) + ". Sur les panneaux du meuble, c'est le bord de devant ; sur les portes et les façades, les quatre côtés.",
        "Règle le fer sur coton, sans vapeur. Coupe la bande 2 cm plus longue que le bord.", "Passe le fer lentement d'un bout à l'autre : la colle fond. Frotte aussitôt avec une cale de bois jusqu'à ce que la bande soit froide.",
        "Coupe les bouts, puis enlève ce qui dépasse au cutter, lame couchée, en allant vers le panneau. Finis à la cale à poncer, grain fin."]);
    }
    if (P || meuble) {
      var tr = S.traces(R);
      if (tr.length) {
        h += "<h3>Tracer la place de chaque panneau</h3><p>Chaque dessin montre une pièce à plat, du côté où tu traces. En jaune, la place des pièces qui viendront contre elle, avec leur lettre. Toutes les cotes partent du même bout, marqué d'un point : pose le mètre une seule fois. Elles donnent le bord de la pièce le plus proche du point.</p>";
        h += ol(["Pose la pièce à plat, l'avant vers toi, et repère le bout marqué d'un point.", "Marque chaque cote devant et derrière, puis relie les deux marques à l'équerre.", "Trace aussi l'autre bord, " + A.fmt(ep) + " mm plus loin, et écris la lettre entre les deux traits."]);
        h += tr.map(function (x) { return schema(x.svg, pastille(x.rep) + E(x.nom) + (x.qte > 1 ? " × " + x.qte : "") + ", " + x.face + " : la place " + (x.lettres.length > 1 ? "des pièces " : "de la pièce ") + liste(x.lettres.map(E)) + ".") + ""; }).join("");
      }
      var pl = Percage.plans(R, true);
      if (pl) {
        var gt = gestes(P).filter(function (g) { return g.sorte === "trou"; })[0], n = 0; R.pieces.forEach(function (q) { n += (q.trous || []).length; });
        h += "<h3>Percer</h3>" + photo(a50(gt, 0.55), "La perceuse dans l'axe du trou, la pièce bien calée.", 0, gt && { pres: gt.p, vers: gt.n, sur: gt.i }) + (tech ? S.joint(tech, ep) : "") + ol(percer(n)) + "<p>Chaque planche est dessinée à plat, vue du côté où tu perces. Un trait passe par chaque trou et mène à sa distance, notée au bord, en millimètres. Toutes les distances d'une planche partent du point jaune : accroche le mètre à ce coin et ne le déplace plus.</p>" + pl + feuilleA4("percage", "Imprimer le plan de perçage");
      }
    }
    return h;
  }
  // Une page A4 par planche, à poser sur l'établi ou à donner au magasin.
  function feuilleA4(quoi, mot) { return '<p class="vers-a4"><button type="button" class="leger" data-a4="' + quoi + '"><i class=pic-document></i> ' + mot + '</button><small>En A4, ou en PDF à garder.</small></p>'; }
  // Un point du bord de la pièce posée sur l'établi, à la fraction k de sa longueur.
  function surEtabli(g, k, r) { var p = g && film.gestes.filter(function (x) { return x.sorte === "etabli" && x.i === g.i && g.t0 >= x.t0 - 1e-6 && g.t0 < x.t1; })[0]; return p ? { etabli: p.dim, pt: [p.dim[0] * k, 0], r: r, el: 0.45 } : null; }
  function percer(n) {
    var tete = "Trace le centre de chaque trou, marque-le d'un coup de pointe : la mèche ne glissera pas. Il y en a " + n + " en tout : coche-les au fur et à mesure.";
    return {
      tourillons: [tete, "Dans les faces, pose le gabarit sur le trait et perce Ø 8 mm sur 12 mm.", "Dans les chants, centre le gabarit sur l'épaisseur et perce Ø 8 mm sur 30 mm.", "Enroule un ruban sur la mèche à la bonne profondeur : tu t'arrêtes quand il touche le bois.", "Vide les trous de leur poussière : un trou plein n'a plus la bonne profondeur."],
      vis: [tete, "Dans la pièce traversée, perce Ø 4,5 mm de part en part, une chute serrée dessous pour ne pas éclater le bord.", "Fraise l'entrée du trou : la tête de la vis doit disparaître.", "Dans le chant de l'autre pièce, perce un avant-trou Ø 3 mm sur 35 mm, au milieu de l'épaisseur."],
      lamelles: [tete, "Règle la machine sur la lamelle n° 20 et sur la moitié de l'épaisseur du panneau.", "Rainure d'abord les faces, la machine posée bien à plat contre une règle, puis les chants, au même réglage."],
      poches: [tete, "Règle le gabarit et la bague de la mèche sur " + A.fmt(ep) + " mm.", "Serre le gabarit sur la face cachée, et perce d'un seul mouvement jusqu'à la bague."],
      equerres: ["Les avant-trous se percent au montage, l'équerre en place : Ø 2 mm sur 10 mm. Il y en a " + n + " en tout.", "Prends des vis plus courtes que l'épaisseur du panneau."],
      demontable: [tete, "Perce les logements Ø 15 mm sur 12,5 mm de profondeur, sur la face cachée.", "Perce les passages Ø 8 mm sur 34 mm dans les chants.", "Perce les trous Ø 5 mm sur 11 mm des tiges, dans les faces.", "Essaie un excentrique sur une chute avant de tout percer : les cotes de ta notice passent avant les miennes."]
    }[tech] || [tete];
  }

  // ------------------------------------------------------------ les étapes d'un meuble
  // Couché sur la face qui est au même niveau partout : les chants avant le plus souvent, l'arrière si l'avant est en biais ou en escalier.
  function couche() {
    var c = R.pieces.map(function (q, i) { return i; }).filter(function (i) { return type(R.pieces[i]) === "panneau" && R.pieces[i].etape <= 2 && !/^(Fond|Plinthe|Renfort)/.test(R.pieces[i].nom); });
    function plat(k, s) { var v = c.map(function (i) { return B[i][k][1]; }); return Math.max.apply(null, v) - Math.min.apply(null, v) < 2; }
    return plat(0) ? "avant" : plat(1) ? "dos" : "";
  }
  function assembler(et, sc, debut) {
    var l = [], ca = couche(), vis = tech === "vis", colle = achete(/^Colle/), coin = debut ? [] : null;
    if (debut) {
      l.push(ca === "avant" ? "Étale une couverture sur un sol bien plat. Monte le meuble couché sur l'avant : tous les chants avant touchent le sol, ils seront donc au même niveau." : ca === "dos" ? "Étale une couverture sur un sol bien plat et monte le meuble couché sur le dos : les pièces s'alignent toutes seules contre le sol." : "Étale une couverture sur un sol bien plat, et prépare des cales : les pièces n'ont pas toutes la même profondeur.");
      l.push({ tourillons: "Monte tout une première fois à sec, sans colle, dans l'ordre ci-dessous. Chaque pièce doit entrer à la main, ou d'un petit coup de maillet.", lamelles: "Monte tout une première fois à sec, avec les lamelles et sans colle : une fois la colle mise, la lamelle gonfle et tu n'as que quelques minutes.", vis: "Présente les pièces à sec, dans l'ordre ci-dessous, et vérifie que chaque trou tombe en face de son avant-trou.", poches: "Présente les pièces à sec, dans l'ordre ci-dessous. Garde les poches du côté qui ne se verra pas.", equerres: "Présente les pièces à sec, dans l'ordre ci-dessous, tenues par des serre-joints.", demontable: "Visse toutes les tiges dans les faces et pose les tourillons dans les chants, sans colle." }[tech] || "Présente les pièces à sec, dans l'ordre ci-dessous.");
    }
    var pose = { tourillons: "Pour chaque pièce : une goutte de colle dans chaque trou, les tourillons enfoncés d'abord dans le chant, puis la pièce poussée à fond, au maillet et avec une cale de bois.", lamelles: "Pour chaque pièce : un filet de colle dans les deux rainures, les lamelles dans le chant, puis la pièce poussée en place et serrée tout de suite.", vis: "Pour chaque pièce : un filet de colle sur le chant, la pièce calée sur son trait à l'équerre, puis les vis, sans forcer. La tête doit juste disparaître.", poches: "Pour chaque pièce : un filet de colle, un serre-joint pour qu'elle ne glisse pas, puis les vis en biais.", equerres: "Pour chaque pièce : tiens-la à l'équerre avec un serre-joint, perce les avant-trous, puis visse.", demontable: "Pour chaque pièce : présente-la, les tiges dans les trous du chant, glisse les excentriques et tourne-les d'un demi-tour." }[tech];
    if (pose) l.push(pose);
    var h = ol(l), n = l.length, f = dePres(sc);
    if (f && debut) h += photoFix(f, { tourillons: "Le tourillon s'enfonce au maillet, jusqu'au fond du trou.", vis: "La perceuse dans l'axe, la vis au milieu du chant.", lamelles: "La lamelle se loge à moitié dans chaque pièce.", poches: "La vis entre en biais par la poche.", equerres: "L'équerre se visse dans l'angle, du côté caché.", demontable: "La tige se visse à fond dans la face." }[tech] || "La fixation, vue de près.", et.n);
    h += "<h3>Dans cet ordre</h3>";
    var m = moments(sc, 6, n, et.n); h += m.html;
    var fin = [];
    if (tech === "tourillons" || tech === "lamelles" || vis && colle) fin.push("Pose les serre-joints, une cale de bois sous chaque mâchoire. Serre sans forcer : quand une petite perle de colle sort, c'est assez.");
    fin.push("Mesure tout de suite les deux diagonales de chaque grande partie. Si elles diffèrent, pousse sur l'angle de la plus grande.");
    if (colle && tech !== "equerres" && tech !== "demontable") fin.push("Essuie la colle qui déborde avec un chiffon humide, puis laisse serré le temps indiqué sur le flacon. Attends le lendemain pour charger le meuble.");
    h += "<h3>Serrer et vérifier</h3>" + ol(fin, m.n);
    return h + deuxVues(et, true);
  }
  // Le meuble à la fin de l'étape, de face et de dessus : ce qui vient d'être posé en jaune, les dimensions à retrouver au mètre.
  function deuxVues(et, cases) {
    var ca = cases ? S.cases(R) : [], h = schema(S.vue(R, { vue: "face", etape: et.n, cases: !!cases, lettres: !cases }), "Le meuble vu de face à la fin de cette étape. En jaune, ce que tu viens de poser." + (ca.length ? " Dans chaque case, sa largeur et sa hauteur libres, en centimètres : vérifie-les au mètre." + (ca.some(function (c) { return c.biais; }) ? " Une case contre un côté en biais n'a que sa hauteur." : "") : ""));
    return h;
  }
  function fond(et, sc) {
    var F = R.pieces.map(function (q, i) { return i; }).filter(function (i) { return R.pieces[i].etape === et.n && R.pieces[i].nom === "Fond"; }), L = R.dims[0], H = R.dims[2], rect = !R.params.socle && F.length === 1 && Math.abs(B[F[0]][1][0] - B[F[0]][0][0] - L) < 30;
    var n = 0, G = gestes(sc); G.forEach(function (g) { if (g.sorte === "fix") n++; });
    var c = Math.min.apply(null, R.pieces.filter(function (q) { return /^Côté/.test(q.nom); }).map(function (q) { return S.boite(q)[0][2]; }).concat([0]));
    var peint = F.some(function (i) { return R.pieces[i].teinte; });
    var l = [(peint ? "Le fond se peint avant la pose, sur sa face visible : deux couches minces, et laisse sécher. " : "") + "Couche le meuble sur l'avant, sur la couverture, le dos vers toi.", "Mesure les deux diagonales, d'un angle à l'angle opposé." + (rect ? " Elles doivent faire toutes les deux <b>" + A.fmt(Math.hypot(L, H - c) / 10) + " cm</b>." : " Elles doivent être égales.") + " Si l'une est plus grande, pousse sur ses deux angles jusqu'à l'égalité.",
      F.length > 1 ? "Mesure les fonds sur le meuble, coupe-les, et pose-les la belle face vers l'intérieur : " + liste(F.map(function (i) { return "<b>" + E(R.pieces[i].rep || "") + "</b> (" + dims(R.pieces[i]) + ")"; })) + ". Leur joint tombe au milieu d'un panneau." : "Mesure le fond sur le meuble, coupe-le, et pose-le la belle face vers l'intérieur" + (F.length ? " : <b>" + E(R.pieces[F[0]].rep || "") + "</b>, " + dims(R.pieces[F[0]]) : "") + ".",
      "Cloue d'abord un grand côté, bien aligné sur le bord du meuble. Mesure encore les diagonales, puis cloue les autres côtés.", "Une pointe tous les 12 cm, à 9 mm du bord, penchée à peine vers l'intérieur : " + n + " pointes en tout.",
      "Trace au dos la ligne des étagères fixes et des séparations, et cloue aussi dessus : le fond ne fera pas de ventre."];
    var h = geste("menuiserie_diagonales", "Deux diagonales égales : le meuble est d'équerre.") + ol(l.slice(0, 2));
    var p = G.filter(function (g) { return g.sorte === "piece"; })[0];
    // Une pointe d'en haut : le marteau se voit en entier.
    var cl = G.filter(function (g) { return g.sorte === "fix" && g.type === "pointe"; }).sort(function (x, y) { return y.p[2] - x.p[2] || x.t0 - y.t0; })[1];
    return h + photoArrivee(p, 0.5, "Le fond se pose sur le dos du meuble, bord à bord.", et.n, { dos: true }) + ol(l.slice(2, 4), 2) + photoFix(cl, "Une pointe tous les 12 cm, à 9 mm du bord.", et.n, 0.5) + ol(l.slice(4), 4);
  }
  function tiroirs(et, sc) {
    var G = gestes(sc), groupes = {}, h = "";
    R.pieces.forEach(function (q, i) { if (q.etape === et.n && q.groupe) (groupes[q.groupe] = groupes[q.groupe] || []).push(i); });
    var tous = Object.keys(groupes).map(function (k) { var o = { k: k, i: groupes[k], rep: {} }; o.i.forEach(function (i) { var q = R.pieces[i], n = q.nom.replace(/ de tiroir$/, ""); if (!q.rep) return; (o.rep[n] = o.rep[n] || []).indexOf(q.rep) < 0 && o.rep[n].push(q.rep); if (n === "Façade") { o.x = B[i][0][0]; o.z = B[i][0][2]; } }); return o; });
    // Où va chaque tiroir : sa colonne depuis la gauche, son rang depuis le bas.
    var xs = tous.map(function (o) { return Math.round(o.x / 20); }).filter(function (x, i, t) { return t.indexOf(x) === i; }).sort(function (m, n) { return m - n; });
    tous.sort(function (m, n) { return m.x - n.x || m.z - n.z; });
    var rangs = {}; tous.forEach(function (o) { o.col = xs.indexOf(Math.round(o.x / 20)) + 1; rangs[o.col] = (rangs[o.col] || 0) + 1; o.rang = rangs[o.col]; });
    // Les axes des coulisses, panneau par panneau.
    var par = {}; G.forEach(function (g) { if (g.sorte !== "trait") return; var k = g.hote + (g.n[0] < 0 ? "d" : "g"), c = B[g.hote]; (par[k] = par[k] || { h: g.hote, face: g.n[0] < 0 ? "droite" : "gauche", x: c[0][0], z: [] }).z.push(g.a[2] - c[0][2]); });
    var lignes = Object.keys(par).map(function (k) { return par[k]; }).sort(function (m, n) { return m.x - n.x || (m.face < n.face ? 1 : -1); });
    var vus = {}, rangP = {}; R.pieces.forEach(function (q, i) { if (q.etape <= 2 && Math.abs(q.w[0]) > 0.7) (vus[q.rep || q.nom] = vus[q.rep || q.nom] || []).push(i); });
    Object.keys(vus).forEach(function (k) { vus[k].sort(function (m, n) { return B[m][0][0] - B[n][0][0]; }).forEach(function (i, r) { rangP[i] = vus[k].length > 1 ? r + 1 : 0; }); });
    var rail = G.filter(function (g) { return g.sorte === "rail" && g.hote >= 0 && !R.pieces[g.hote].groupe; }).sort(function (m, n) { return Math.abs(m.b[0][2] - L[2] * 0.45) - Math.abs(n.b[0][2] - L[2] * 0.45) || m.t0 - n.t0; })[0], Ld = rail ? Math.round(rail.b[1][1] - rail.b[0][1]) : 0, recul = rail ? Math.round(rail.b[0][1]) : 2;
    h += "<h3>Visser les coulisses dans le meuble</h3>" + S.coulisse(ep) + ol(["Sépare chaque coulisse en deux : la partie fixe va dans le meuble, l'autre sur le tiroir.", "Trace l'axe de chaque coulisse aux hauteurs du tableau, à l'équerre, sur toute la profondeur.", "Pose la partie fixe sur son trait, " + recul + " mm en retrait du bord de devant, et visse. Commence par les trous allongés : ils laissent régler."]);
    h += "<table><thead><tr><th>Panneau</th><th>Côté</th><th>Axe des coulisses, en cm depuis le bas</th></tr></thead><tbody>" + lignes.map(function (o) { var q = R.pieces[o.h]; return "<tr><td>" + pastille(q.rep) + E(q.nom) + (rangP[o.h] ? "<br><small>" + rangP[o.h] + (rangP[o.h] === 1 ? "re" : "e") + " depuis la gauche</small>" : "") + "</td><td>" + o.face + "</td><td>" + o.z.sort(function (m, n) { return m - n; }).map(function (z) { return A.fmt(z / 10); }).join(" ; ") + "</td></tr>"; }).join("") + "</tbody></table>";
    h += rail ? photo(rail.t1 + 0.05, "La coulisse posée sur son trait, avant les vis.", et.n, { pres: [(rail.b[0][0] + rail.b[1][0]) / 2, rail.b[0][1] + 120, rail.b[0][2]], vers: [rail.vers > 0 ? -1 : 1, 0, 0], dedans: "coulisse", r: 0.36 }) : "";
    var vt = G.filter(function (g) { return g.sorte === "fix" && g.type === "vis" && g.a != null && /tiroir/.test(R.pieces[g.a].nom); })[0], g1 = tous[0];
    h += "<h3>Monter les caissons</h3>" + ol(["Prépare une pile par tiroir : deux côtés, un avant, un arrière, un fond et une façade.", "Encolle les bouts de l'avant et de l'arrière, place-les entre les deux côtés, et visse à travers les côtés : deux vis 4 × 40 par angle, avant-trou Ø 3.", "Retourne le caisson. Mesure les deux diagonales, puis cloue le fond dessous, une pointe tous les 12 cm."], 3);
    var blocs = G.filter(function (g) { return g.sorte === "bloc"; }), bl = blocs.filter(function (g) { return g.de[1]; })[0], caisse = g1 ? g1.i.filter(function (i) { return /^(Côté|Avant|Arrière)/.test(R.pieces[i].nom); }) : [];
    if (vt && bl) h += photo(a50(vt, 0.6), "Le caisson se visse à travers les côtés.", et.n, { aussi: bl.pieces.map(function (i) { return [i, blocs.reduce(function (d, g) { return g.pieces.indexOf(i) < 0 ? d : d.map(function (x, a) { return x + g.de[a]; }); }, [0, 0, 0])]; }), marges: { haut: 0.2, bas: 0.2, cote: 0.16 } });
    if (g1) h += '<div class="deux-schemas">' + schema(S.vue(R, { vue: "dessus", lettres: true, neuf: function () { return true; }, garder: function (q) { return q.groupe === g1.k && !/^(Façade|Poignée)/.test(q.nom) && !/^Fond/.test(q.nom); } }), "Le caisson vu de dessus, sans son fond.") + schema(S.vue(R, { vue: "face", lettres: true, neuf: function (q) { return /^Avant/.test(q.nom); }, garder: function (q) { return q.groupe === g1.k && !/^(Façade|Poignée)/.test(q.nom); } }), "Le même vu de devant.") + "</div>";
    if (xs.length > 1) h += "<p>Les colonnes de tiroirs se comptent depuis la gauche, les tiroirs depuis le bas.</p>";
    h += "<table><thead><tr><th>Tiroir</th><th>Façade</th><th>Caisson</th></tr></thead><tbody>" + tous.map(function (o) { var c = xs.length > 1 ? "Colonne " + o.col + ", " : ""; return "<tr><td>" + maj(c + (rangs[o.col] === 1 ? "seul" : (o.rang === 1 ? "en bas" : o.rang === rangs[o.col] ? "en haut" : o.rang + "e depuis le bas"))) + "</td><td>" + (o.rep["Façade"] || []).map(pastille).join(" ") + "</td><td>" + uniques([].concat(o.rep["Côté"] || [], o.rep.Avant || [], o.rep["Arrière"] || [], o.rep.Fond || [])).map(pastille).join(" ") + "</td></tr>"; }).join("") + "</tbody></table>";
    var fa = G.filter(function (g) { return g.sorte === "piece" && /^Façade/.test(R.pieces[g.i].nom); })[0];
    h += "<h3>Poser les tiroirs et leurs façades</h3>" + ol(["Visse la partie mobile des coulisses sur les côtés du caisson, à la même hauteur des deux côtés, l'avant au ras du bois.", "Engage les deux coulisses en même temps et pousse le tiroir à fond : il doit glisser sans forcer."], 6) + photoArrivee(bl, 0.5, "Le tiroir s'engage dans ses deux coulisses.", et.n, { seul: bl ? bl.pieces : true, marges: { haut: 0.16, bas: 0.12, cote: 0.14 } });
    h += ol(["Tiroirs fermés, colle chaque façade avec du ruban double face. Pars de celle du bas et glisse une cale de 3 mm entre deux façades.", "Recule, regarde les jours, corrige. Puis ouvre le tiroir et visse la façade depuis l'intérieur : deux vis 4 × 30.",
      achete(/Poignées de tiroir/) ? "Fais un gabarit en carton pour les poignées : deux trous Ø 5 mm à 128 mm l'un de l'autre, bien centrés. Perce depuis l'avant, une chute serrée derrière." : achete(/Boutons de tiroir/) ? "Fais un gabarit en carton pour les boutons et perce Ø 5 mm depuis l'avant, une chute serrée derrière." : "",
      /Push to open/.test(et.texte) ? "Visse un poussoir au fond de chaque case, au milieu, face au dos du tiroir. Règle sa longueur : la façade reste à 3 mm du meuble, un appui ouvre le tiroir." : ""].filter(Boolean), 8);
    return h + photoArrivee(fa, 0.5, "La façade vient se coller devant le caisson.", et.n, { seul: caisse, marges: { haut: 0.16, bas: 0.12, cote: 0.14 } }) + schema(S.vue(R, { vue: "face", etape: et.n, lettres: true, garder: function (q) { return !q.groupe || /^(Façade|Poignée)/.test(q.nom); } }), "Les façades en place, vues de face, avec leurs lettres.");
  }
  function portes(et, sc) {
    var G = gestes(sc), P = R.pieces.filter(function (q) { return q.etape === et.n && /^(Porte|Abattant)/.test(q.nom); }), inv = achete(/^Charnière invisible/), h = "", l, n = 0;
    function suite(x) { var r = ol(x, n); n += x.length; return r; }
    if (inv) {
      h += "<h3>Percer les portes</h3>" + S.cuvette(ep) + suite(["Lis la notice de tes charnières et compare-la au dessin : diamètre, profondeur, distance au bord. Si elles diffèrent, c'est la notice qui a raison.", "Règle la butée de la mèche Forstner Ø 35 mm à 13 mm, et fais un essai dans une chute du même panneau.", "Trace le centre des cuvettes sur la face intérieure de chaque porte, aux cotes des plans ci-dessous, et perce bien droit."]);
      var vus = {}; P.forEach(function (q) { if (!q.trous || !q.trous.length || vus[q.rep]) return; vus[q.rep] = 1; h += '<details class="piece-plan"><summary>' + pastille(q.rep) + " " + E(q.nom) + " <small>" + dims(q) + "</small></summary>" + Percage.plan(q, R) + "</details>"; });
      h += "<h3>Monter les charnières</h3>" + suite(["Enfonce chaque charnière dans sa cuvette, son bras bien perpendiculaire au bord, et visse-la.", "Visse les embases dans le meuble, à 37 mm du bord de devant, à la hauteur des cuvettes.", "Clipse la porte en commençant par la charnière du haut. Soutiens-la tant que la dernière n'est pas en place."]) + photoFix(dePres(sc, /charniere/), "L'embase se visse sur le panneau qui porte la porte.", et.n, 0.18);
    }
    l = phrases(et.texte).join(" ");
    var autres = []; ["Charnières visibles", "Abattant", "Portes relevantes", "Portes coulissantes", "Cuvettes", "Poignées", "Push to open"].forEach(function (k) { var m = new RegExp("(?:^|[.] )" + k + " : (.*?)(?= (?:Charnières|Abattant|Portes relevantes|Portes coulissantes|Cuvettes|Poignées|Push to open) ?[^.]*? : | Avant de percer,|$)").exec(l); if (m) autres.push("<b>" + k + "</b> : " + E(m[1])); });
    h += suite(autres);
    // Le réglage : un résumé très court et le lien vers son tutoriel (reglage-portes.js, tiré de guides-src/charnieres.py).
    if (inv) h += '<h3 id="regler-les-portes">Régler les portes</h3>' + window.ReglagePortes.court;
    var ouvre = G.filter(function (g) { return g.sorte === "portes"; })[0];
    return h + photo(a50(ouvre, 0.5), "Les portes posées s'ouvrent sans se toucher.", et.n) + schema(S.vue(R, { vue: "face", etape: et.n, lettres: true }), "Les portes en place, vues de face, avec leurs lettres.");
  }
  function reglables(et, sc) {
    var P = R.pieces.filter(function (q) { return q.etape === et.n && /^Étagère/.test(q.nom); }), n = P.length, prof = P[0] ? A.cotes(P[0])[1] : 0;
    var h = ol(["Fais un gabarit : une chute bien droite, percée de trous Ø 5 mm tous les 32 mm. Marque son bas d'une flèche.", "Pose le bas du gabarit sur le dessous du meuble, à 4 cm du bord de devant, et perce sur 12 mm. Un ruban sur la mèche t'évite de traverser.", "Recommence à 4 cm de l'arrière, puis sur le panneau d'en face, toujours le gabarit posé sur le dessous."]);
    h += ol(["Compte les trous depuis le bas pour mettre les quatre taquets à la même hauteur, et enfonce-les à fond.", "Pose " + (n > 1 ? "les " + n + " étagères " : "l'étagère ") + liste(uniques(P.map(function (q) { return q.rep; })).map(function (r) { return "<b>" + E(r) + "</b>"; })) + ", le chant plaqué devant."], 3);
    var t = dePres(sc, /taquet/), p = gestes(sc).filter(function (g) { return g.sorte === "piece"; })[0];
    return photoFix(t, "Le taquet s'enfonce dans son trou Ø 5 mm.", et.n, 0.3) + h + photoArrivee(p, 0.5, "L'étagère se pose sur ses quatre taquets.", et.n) + deuxVues(et, false);
  }
  function enPlace(et, sc) {
    var mur = /mur$/.test(et.titre), kg = 0, h = ""; try { kg = Mecanique.poids(R); if (typeof kg !== "number") kg = kg && kg.kg || 0; } catch (e) { }
    var anti = achete(/anti-basculement/), l = mur ?
      ["Trace une ligne de niveau à la hauteur du bas ou du haut du meuble. Le niveau à bulle a raison, pas le sol ni le plafond.", "Passe le détecteur sur le mur avant de percer, pour éviter les tuyaux et les fils.", "Présente le rail ou les équerres, marque les trous, perce et pose les chevilles qui vont à ton mur.", "Accroche le meuble à deux, vérifie le niveau, puis serre."] :
      ["Mets le meuble debout à deux" + (kg > 15 ? " : vide, il pèse environ " + Math.round(kg / 5) * 5 + " kg" : "") + ". Retire d'abord les tiroirs et les étagères libres.", "Pousse-le à sa place et pose le niveau sur le dessus, dans la longueur puis dans la profondeur. Glisse des cales sous les angles trop bas."].concat(anti ? ["Présente la fixation anti-basculement entre le haut du meuble et le mur. Passe le détecteur sur le mur, marque les trous, perce.", "Mets la cheville qui va à ton mur, visse, puis tire sur le haut du meuble : rien ne doit bouger."] : ["Appuie sur chaque angle du dessus : le meuble ne doit pas boiter."], ["Remets les tiroirs et les étagères. Range le plus lourd en bas."]);
    var ob = gestes(sc).filter(function (g) { return g.sorte === "objet"; })[0], eq = dePres(sc, /equerre/);
    h += photo(ob ? ob.t1 + 0.3 : null, "Le niveau posé sur le dessus : la bulle au milieu.", et.n) + ol(l);
    if (anti && !mur) h += geste("menuiserie_antibascule", "La fixation relie le haut du meuble au mur : il ne peut plus basculer.");
    if (anti || mur) h += "<h3>La bonne cheville pour ton mur</h3><table><thead><tr><th>Ton mur</th><th>La cheville</th></tr></thead><tbody><tr><td>Béton, brique pleine, pierre</td><td>Cheville en nylon, Ø 8 mm</td></tr><tr><td>Parpaing ou brique creuse</td><td>Cheville longue pour matériaux creux</td></tr><tr><td>Plaque de plâtre</td><td>Cheville métallique à expansion, ou une vis directement dans le montant</td></tr><tr><td>Bois</td><td>Pas de cheville : une vis à bois, avec un avant-trou</td></tr></tbody></table><p>La charge que tient une cheville est écrite sur sa boîte : compte le meuble plein, pas le meuble vide.</p>";
    return h;
  }
  function coller(et) {
    return ol(phrases(et.texte).map(E).concat(["Mets une feuille de papier cuisson sous le joint : le panneau ne collera pas à l'établi.", "Gratte la colle qui déborde quand elle est encore molle, pas quand elle est sèche."]));
  }
  var FIXE = { tourillon: "Le tourillon s'enfonce au maillet, jusqu'au fond du trou.", vis: "La visseuse dans l'axe, la vis bien droite.", equerre: "L'équerre plaquée contre les deux pièces, puis vissée.", pointe: "La pointe se plante bien droite, à petits coups.", charniere: "La charnière posée à sa place.", poche: "La vis entre en biais par la poche." };
  // Une étape d'un autre projet (table, bac, abri…) : ses gestes, puis les pièces dans l'ordre, et le dessin coté.
  function courante(et, sc) {
    ecorche = /^Aménager l'intérieur/.test(et.titre) ? R.pieces.map(function (q, i) { return /^(Toit|Plaque|Façade)/.test(q.nom) || q.nom === "Côté" && B[i][0][0] < L[0] / 2 ? i : -1; }).filter(function (i) { return i >= 0; }) : null;
    var l = phrases(et.texte).map(E), h = ol(l), f = dePres(sc), m = sc ? moments(sc, 4, l.length, et.n) : { html: "" };
    if (f && !ecorche) h += photoFix(f, FIXE[f.type] || "La fixation, vue de près.", et.n);
    if (m.html) h += "<h3>Les pièces, dans l'ordre</h3>" + (ecorche ? "<p>Sur ces images, le toit, la façade et un côté sont enlevés pour que tu voies dedans.</p>" : "") + m.html;
    else if (sc && !et.sansImage) h += photo(sc.t1 - 0.05, "À la fin de cette étape.", et.n);
    if (R.pieces.some(function (q) { return q.etape === et.n; }) && !fait[et.n]) { fait[et.n] = 1; h += '<div class="deux-schemas">' + schema(S.vue(R, { vue: "face", etape: et.n, lettres: true }), "De face, à la fin de cette étape. En jaune, ce que tu poses.") + schema(S.vue(R, { vue: "cote", etape: et.n, lettres: true }), "De côté.") + "</div>"; }
    return h;
  }
  var fait = {}, premierMontage = true;
  function corps(et) {
    var sc = scene(et), t = et.titre;
    if (meuble && sc) {
      if (/^Assembler le (contour|caisson)/.test(t) || /^Poser les séparations/.test(t)) { var d = premierMontage; premierMontage = false; return assembler(et, sc, d); }
      if (/poser le fond/.test(t)) return fond(et, sc);
      if (/^Monter les tiroirs/.test(t)) return tiroirs(et, sc);
      if (/^Poser les portes/.test(t)) return portes(et, sc);
      if (/^Installer les étagères réglables/.test(t)) return reglables(et, sc);
      if (/^(Mettre en place|Fixer au mur)/.test(t)) return enPlace(et, sc);
    }
    if (/^Coller les pièces larges/.test(t)) return coller(et);
    return courante(et, sc);
  }
  // « Sors : » les outils de l'étape.
  function sortir(et) {
    var sc = et && scene(et), o = {}; if (sc) Object.keys(sc.outils || {}).forEach(function (k) { o[k] = 1; });
    if (!et) ["Mètre ruban", "Équerre", "Crayon"].concat((R.outils || []).filter(function (x) { return /^(Scie|Perceuse|Forets|Gabarit|Lamelleuse|Fraisoir|Fer|Cutter|Lunettes|Casque|Masque)/.test(x); })).forEach(function (k) { o[k] = 1; });
    if (et && /^(Assembler le|Poser les séparations|Assembler les deux|Relier)/.test(et.titre)) { o["Serre-joints"] = 1; o["Mètre ruban"] = 1; }
    if (et && /fond/.test(et.titre)) o["Mètre ruban"] = 1;
    return Object.keys(o).map(function (x) { return x.charAt(0).toLowerCase() + x.slice(1); });   // « masque FFP2 » garde ses capitales
  }
  function etape(x, i) {
    var et = i < nAvant ? null : i === nAvant ? null : R.etapes[i - nAvant - 1], W = X.etape(x.titre, { libre: !achete(/anti-basculement/) }), outils = i < nAvant ? [] : sortir(et), t = W.voix || "";
    var h = '<h2 id="etape' + (i + 1) + '"><span>Étape ' + (i + 1) + "</span>" + E(x.titre) + "</h2>" + (x.duree ? '<p class="duree">' + E(x.duree) + "</p>" : "") + (t ? '<p class="voix">' + E(t) + "</p>" : "") + (outils.length ? '<p class="avec"><b>Sors :</b> ' + E(outils.join(", ")) + "</p>" : "");
    h += i < nAvant ? ol(phrases(x.texte).map(E)) : i === nAvant ? preparer() : corps(et);
    if (W.ok) h += '<aside class="ok"><b>C\'est bon si</b><p>' + E(W.ok) + "</p>" + (W.sinon ? '<b class="sinon">Si ce n\'est pas le cas</b><p>' + E(W.sinon) + "</p>" : "") + "</aside>";
    if (W.julia) h += '<aside class="autre"><img src="../art/julia_tete.webp" alt=""><div><b>Julia</b><p>' + E(W.julia) + "</p></div></aside>";
    if (x.astuce) h += '<aside class="astuce"><b>Astuce</b><p>' + E(x.astuce) + "</p></aside>";
    if (film && i >= nAvant && (i === nAvant || scene(et))) h += '<p class="liens-etape"><a class="bouton leger" href="' + versProjet("film=" + encodeURIComponent(x.titre)) + '"><i class=pic-film></i> Voir cette étape en film</a></p>';
    return h;
  }

  // ------------------------------------------------------------ la page
  function article(nom, qte, note, T1, prix) {
    var image = T1.image ? '<span class="ouvrir3d" data-3d="voir.html#objets/' + T1.image + '" data-titre="' + E(nom) + '"><img src="img/objets/' + T1.image + '.webp" alt=""><span class="badge3d">3D</span></span>' : '<span class="sans-image"></span>';
    return "<div>" + image + "<section><b>" + E(nom) + "</b>" + (qte ? "<i>" + E(qte) + "</i>" : "") + (note ? "<p>" + E(maj(note)) + "</p>" : "") + (T1.texte ? "<p>" + E(T1.texte) + "</p>" : "") + "</section>" + (prix || "") + "</div>";
  }
  function fini() { return photo(film ? film.duree - 0.05 : null, "Le projet terminé, à tes cotes.", null, { pieces: R.pieces.map(function (q, i) { return i; }), marges: { haut: 0.16, bas: 0.1, cote: 0.07 } }); }
  function comprendre() {
    var b = R.dims, biais = R.pieces.some(function (q) { return q.biais; }), h = "<h2>Comprendre " + (meuble ? "ton meuble" : "ton projet") + "</h2>";
    if (image) h += fini();   // sinon elle est déjà en couverture
    h += schema(S.vue(R, { vue: "face", cases: meuble, garder: meuble ? function (q) { return q.etape !== 4 && q.etape !== 5; } : null }), meuble && (drapeaux.portes || drapeaux.tiroirs) ? "De face, sans les portes ni les tiroirs. Dans les cases, leur largeur et leur hauteur libres, en centimètres." : "De face, avec ses cotes.");
    h += '<div class="deux-schemas">' + schema(S.vue(R, { vue: "dessus" }), "De dessus" + (biais ? " : un côté n'est pas d'équerre, c'est voulu." : ".")) + schema(S.vue(R, { vue: "cote" }), "De côté.") + "</div>";
    h += '<figure class="schema"><canvas id="eclate" class="petite" role="img" aria-label="Les pièces écartées, avec leurs lettres"></canvas><figcaption>Les pièces écartées. Chaque lettre est celle de la liste des pièces : elle te suit jusqu\'à la fin.</figcaption></figure>';
    if (TECH) h += "<h3>Comment ça tient</h3><p><b>" + E(TECH.nom) + ".</b> " + E(TECH.avantages) + "</p>" + S.joint(tech, ep) + '<aside class="savoir"><b>À savoir</b><p>' + E(TECH.limites) + "</p></aside>";
    return h;
  }
  var nP = R.pieces.filter(function (q) { return type(q) !== "quinc" && type(q) !== "beton"; }).length, niveaux = ["Débutant", "Débutant", "Intermédiaire", "Confirmé"];
  var niveau = TECH ? niveaux[Math.min(3, TECH.niveau + (drapeaux.tiroirs && TECH.niveau < 2 ? 1 : 0))] : pr.gen === "carport" ? "Confirmé" : pr.gen === "bac" ? "Débutant" : "Intermédiaire";
  var total = Math.max(30, Math.round(R.temps / 5) * 5), image = (base.miniatures || {})[id];
  var cases = [meuble || pr.gen === "plateau" ? "Tu as repris les mesures sur place, mètre en main : largeur, hauteur et profondeur, à deux endroits." : "Tu as vérifié la place sur le terrain, mètre en main.",
    "Tu as un sol plat et dégagé d'environ " + A.fmt(Math.ceil((L[0] + 1000) / 500) / 2) + " × " + A.fmt(Math.ceil((Math.max(L[1], L[2]) + 1000) / 500) / 2) + " m pour le montage.", "Tu sais comment rapporter les panneaux : les plus grands dépassent souvent d'une voiture."];
  if (!R.debit.some(function (g) { return MAT[g.mat].type === "panneau"; })) cases.pop();
  if (Math.max(L[0], L[2]) > 1100) cases.push("Quelqu'un peut t'aider à porter et à relever le tout.");
  if (R.pieces.some(function (q) { return q.etape <= 2; }) && meuble && achete(/anti-basculement|suspension/)) cases.push("Tu connais la matière de ton mur : béton, brique, parpaing ou plaque de plâtre.");
  var outils = (R.outils || []).filter(function (o, i, t) { return t.indexOf(o) === i; });
  function garde(x) { return drapeaux[x[0]]; }
  var h = '<div class="barre-projet"><button type="button" class="leger retour" id="hRetour" aria-label="Retour"><i class=pic-retour></i></button><span class="etat">Le guide complet</span></div>';
  h += "<header><h1>" + E(pr.nom || "Mon projet") + "</h1><p>Le guide complet, " + (modele ? "aux cotes de départ" : "à tes cotes") + " : " + [L[0], L[1], L[2]].map(function (x) { return A.fmt(x / 10); }).join(" × ") + " cm</p></header>";
  h += image ? '<img class="couverture" src="' + E(image) + '" alt="">' : fini();
  if (mieux) h += '<aside class="attention"><b>À lire avant de couper</b>' + mieux.dit.map(function (x) { return "<p>" + E(x) + "</p>"; }).join("") + '<p>Ce guide suit ton meuble tel que tu l\'as enregistré.</p><p class="liens-etape"><a class="bouton" href="' + versProjet() + '">Voir la nouvelle version</a></p></aside>';
  h += '<section class="formateur"><img src="../art/julien_tete.webp" alt=""><div><small>Ton formateur</small><b>Nico</b></div></section>' + T.intro.map(function (x) { return '<p class="intro">' + E(x) + "</p>"; }).join("");
  h += '<div class="chiffres quatre"><div class="duree-travail"><b>' + (total < 60 ? total + " min" : Math.floor(total / 60) + " h" + (total % 60 ? " " + (total % 60 < 10 ? "0" : "") + total % 60 : "")) + "</b>de travail</div><div><b>" + nP + "</b>pièces</div>" + (R.achats.length ? "<div><b data-prix-chiffre>" + N.montant(R) + "</b>de matériel</div>" : "") + "<div><b>" + niveau + "</b>niveau</div></div>";
  h += '<h2>La feuille de route</h2><div class="route">' + etapes.map(function (x, i) { return '<a href="#etape' + (i + 1) + '"><b>' + (i + 1) + ". " + E(x.titre) + "</b>" + (x.duree ? "<small>" + E(x.duree) + "</small>" : "") + "</a>"; }).join("") + "</div>";
  h += '<h2>Avant de commencer</h2><ul class="cases">' + cases.map(function (x) { return "<li>" + E(x) + "</li>"; }).join("") + "</ul>";
  if ((R.alertes || []).length) h += '<aside class="attention"><b>À vérifier sur ton projet</b>' + R.alertes.map(function (x) { return "<p>" + E(x) + "</p>"; }).join("") + "</aside>";
  h += '<aside class="savoir"><b>Quand appeler un pro</b><p>' + E(T.pro) + "</p></aside>" + comprendre();
  h += '<h2>Le matériel à acheter</h2><div class="materiel" data-prix-zone>' + R.achats.map(function (x) { return article(x.nom, N.qte(x), x.note, X.article(x.nom), Prix.bouton(N.nomAchat(x), N.qte(x))); }).join("") + Prix.bloc(N.prix(R)) + "</div>";
  h += '<h2>Les outils</h2><div class="materiel">' + outils.map(function (x) { return article(x, "", "", X.outil(x)); }).join("") + "</div>";
  h += '<h2>Protections et sécurité</h2><aside class="attention"><b>Avant de sortir la scie</b>' + phrases(R.securite).map(function (x) { return "<p>" + E(x) + "</p>"; }).join("") + "</aside>" + points(["Serre la pièce avant de la couper ou de la percer. Jamais tenue à la main.", "Débranche la scie ou retire sa batterie avant de changer la lame.", "Garde le sol dégagé : on trébuche sur une chute plus souvent qu'on ne se coupe."]);
  h += etapes.map(etape).join("");
  h += "<h2>Les erreurs fréquentes</h2><table><thead><tr><th>Ce que tu vois</th><th>D'où ça vient</th><th>Comment rattraper</th></tr></thead><tbody>" + X.ERREURS.filter(garde).map(function (x) { return "<tr><td>" + E(x[1]) + "</td><td>" + E(x[2]) + "</td><td>" + E(x[3]) + "</td></tr>"; }).join("") + "</tbody></table>";
  h += "<h2>Les mots du métier</h2><table><thead><tr><th>Mot</th><th>Ce que ça veut dire</th></tr></thead><tbody>" + X.MOTS.filter(garde).map(function (x) { return "<tr><td>" + E(x[1]) + "</td><td>" + E(x[2]) + "</td></tr>"; }).join("") + "</tbody></table>";
  h += '<h2>Contrôle final</h2><ul class="cases">' + String(R.controle || "").replace(/\.$/, "").split(/, (?=[a-zà-ÿ])/).filter(Boolean).map(function (x) { return "<li>" + E(maj(x)) + ".</li>"; }).join("") + "</ul>";
  h += '<section class="fin"><img src="../art/julien_tete.webp" alt=""><div><b>Le mot de Nico</b><p>' + E(T.fin) + "</p></div></section>";
  h += '<aside class="savoir"><b>Honnêteté</b><p>Nico et Julia sont des personnages. Les cotes sont calculées à partir de ton projet : vérifie-les au mètre avant de couper. Ce guide ne remplace ni la notice des produits, qui passe avant lui, ni l\'avis d\'un professionnel au moindre doute.</p></aside>';
  h += '<div class="pied-guide"><a class="bouton leger" href="' + versProjet() + '">' + (modele ? "L'adapter à mes dimensions" : "Modifier ce projet") + "</a></div>";
  app.innerHTML = h;
  document.title = (pr.nom || "Mon projet") + " : le guide complet";
  document.getElementById("hRetour").addEventListener("click", retour);
  app.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("[data-a4]"); if (!b) return;
    var quoi = b.getAttribute("data-a4"); Feuilles.imprimer((quoi === "percage" ? "Plan de perçage, " : "Plan de découpe, ") + (pr.nom || "mon projet"), Feuilles[quoi](R, pr));
  });
  window.aplombRetour = function () { return !!(window.fermer3d && window.fermer3d()); };
  var ec = document.getElementById("eclate"); function eclater() { A.dessiner(ec, R, { eclate: true, reperes: true, ratio: 0.9 }); } eclater(); window.addEventListener("resize", eclater);
  // Arrivé par une étape du chantier (&etape=son titre) : elle est en haut de l'écran. Un lien de la feuille de route prend le relais.
  function aller() {
    var n = /^#etape(\d+)$/.exec(location.hash), t = Q.get("etape"); n = n ? +n[1] : t ? N.chapitre(etapes, t) + 1 : 0;
    var b = n && document.getElementById("etape" + n); if (b) b.scrollIntoView();
  }
  aller(); window.addEventListener("load", aller);
  Prix.quand(function () { var c = document.querySelector("[data-prix-chiffre]"); if (c) c.textContent = N.montant(R); });

  // ------------------------------------------------------------ les images 3D, prises une par une
  var MOTEUR = ["three", "aplomb3d", "modeles", "meubles", "rebonds", "piece", "", "atelier3d", "studio3d"].map(function (x) { return x ? "3d/moteur/" + x + ".js" : "3d/mobilier.js"; }).concat(["3d/biblio/biblio.js", "3d/moteur/univers.js", "3d/moteur/decor.js"]);
  var file = [], studio = null, enCours = false, sans = false, toile = null, repos = 0;
  function secours(i) {   // sans 3D : le même moment, dessiné au trait
    var d = app.querySelector('[data-photo="' + i + '"] .image'), c = document.createElement("canvas"), e = photos[i].etape; d.classList.remove("attend"); d.appendChild(c);
    A.dessiner(c, R, e ? { etape: e, reperes: true, ratio: 2 / 3 } : { ratio: 2 / 3 });
  }
  function ouvrirStudio(fin) {
    if (studio || sans) return fin();
    var i = 0;
    (function suite() {
      if (i < MOTEUR.length && !(i === 0 && window.Aplomb3D && Aplomb3D.Studio)) { var s = document.createElement("script"); s.src = MOTEUR[i++]; s.onload = suite; s.onerror = function () { sans = true; fin(); }; document.head.appendChild(s); return; }
      toile = document.createElement("canvas"); toile.style.cssText = "position:fixed;left:-2000px;top:0;width:600px;height:400px;pointer-events:none"; toile.setAttribute("aria-hidden", "true"); document.body.appendChild(toile);
      try { studio = Aplomb3D.Studio.ouvrir(toile); if (studio) { studio.modele(R); studio.film(film); studio.instant(0, true); } } catch (e) { console.error("3D", e); studio = null; }
      if (!studio) { sans = true; return fin(); }
      studio.outilsPrets(function () { studio.M.charge(fin, 12000); });   // perceuse, maillet, tréteaux : une image sans eux serait fausse
    })();
  }
  function montre(i) { film.sans = photos[i].c && photos[i].c.sans; studio.instant(photos[i].t, true); if (photos[i].c) studio.viser(photos[i].c); }
  function prendre() {
    if (enCours || !file.length) return; enCours = true;
    ouvrirStudio(function () {
      (function une() {
        if (!file.length) { enCours = false; return; }
        var i = file.shift(), d = app.querySelector('[data-photo="' + i + '"] .image');
        if (sans) { secours(i); return setTimeout(une, 0); }
        montre(i);
        // Une image d'avance : les outils qui arrivent à cet instant ont le temps de se charger.
        studio.M.charge(function () {
          var url = ""; try { montre(i); url = studio.photo(900, 600); } catch (e) { console.error("photo", e); }
          if (!url) { sans = true; secours(i); return setTimeout(une, 0); }
          var im = new Image(); im.alt = d.parentNode.getAttribute("data-titre"); im.onload = function () { d.classList.remove("attend"); }; im.src = url; d.appendChild(im);
          setTimeout(une, 30);
        }, 8000);
      })();
    });
  }
  var vu = window.IntersectionObserver ? new IntersectionObserver(function (l) { l.forEach(function (x) { if (!x.isIntersecting) return; vu.unobserve(x.target); file.push(+x.target.getAttribute("data-photo")); }); prendre(); }, { rootMargin: "700px 0px" }) : null;
  app.querySelectorAll("[data-photo]").forEach(function (f, i) { if (vu) vu.observe(f); else file.push(i); });
  if (!vu) prendre();
  window.GuideMeuble = { etapes: etapes, photos: photos, film: film, R: R, toutes: function () { photos.forEach(function (x, i) { if (file.indexOf(i) < 0) file.push(i); }); prendre(); } };
})();
