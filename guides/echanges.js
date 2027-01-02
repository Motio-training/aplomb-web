// Les fichiers de l'atelier : le projet en STL et en 3MF (toutes ses pièces, en millimètres, le haut vers +Z),
// son plan de découpe en DXF, le projet lui-même à envoyer à quelqu'un, et la lecture d'un fichier 3D (STL, OBJ, 3MF)
// pour essayer un vrai objet dans le meuble. Tout se calcule dans la page, sans réseau.
(function (racine) {
  "use strict";

  // ------------------------------------------------------------ octets et texte
  function utf8(s) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(s);
    var b = unescape(encodeURIComponent(s)), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o;
  }
  function texte(o) {
    if (typeof TextDecoder !== "undefined") return new TextDecoder("utf-8").decode(o);
    var s = "", pas = 8192; for (var i = 0; i < o.length; i += pas) s += String.fromCharCode.apply(null, o.subarray(i, i + pas));
    try { return decodeURIComponent(escape(s)); } catch (e) { return s; }
  }
  function base64(o) {
    var s = "", pas = 8190; for (var i = 0; i < o.length; i += pas) s += String.fromCharCode.apply(null, o.subarray(i, i + pas));
    return btoa(s);
  }
  // Un nom de fichier sans accent ni signe gênant : « Meuble bas 2 » -> « meuble-bas-2 ».
  function sansAccent(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/Œ/g, "OE"); }
  function nomFichier(s) { return sansAccent(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "projet"; }
  function xml(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  // ------------------------------------------------------------ les pièces du projet en triangles
  // t : neuf nombres par triangle (millimètres), tournés pour que l'extérieur soit dehors.
  function volume(t) {
    var v = 0;
    for (var i = 0; i < t.length; i += 9) v += t[i] * (t[i + 4] * t[i + 8] - t[i + 5] * t[i + 7]) - t[i + 1] * (t[i + 3] * t[i + 8] - t[i + 5] * t[i + 6]) + t[i + 2] * (t[i + 3] * t[i + 7] - t[i + 4] * t[i + 6]);
    return v / 6;
  }
  function retourner(t) { for (var i = 0; i < t.length; i += 9) for (var k = 0; k < 3; k++) { var x = t[i + 3 + k]; t[i + 3 + k] = t[i + 6 + k]; t[i + 6 + k] = x; } return t; }
  function pieces(R, A) {
    return R.pieces.map(function (q) {
      var t = []; A.maille(q).faces.forEach(function (f) { f.tris.forEach(function (x) { for (var k = 0; k < 3; k++) t.push(x[k][0], x[k][1], x[k][2]); }); });
      if (volume(t) < 0) retourner(t);
      var M = A.MAT[q.mat] || {};
      return { nom: (q.rep ? q.rep + " " : "") + q.nom, couleur: q.teinte || M.c || "#C9A26B", matiere: M.court || M.nom || "", t: t };
    });
  }
  function boite(t) {
    var a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity];
    for (var i = 0; i < t.length; i++) { var k = i % 3; if (t[i] < a[k]) a[k] = t[i]; if (t[i] > b[k]) b[k] = t[i]; }
    return [a, b];
  }

  // ------------------------------------------------------------ STL (binaire)
  function stl(objets, titre) {
    var n = 0; objets.forEach(function (o) { n += o.t.length / 9; });
    var o = new Uint8Array(84 + n * 50), v = new DataView(o.buffer), p = 84, tete = utf8(sansAccent("Aplomb - " + (titre || "projet") + " - millimetres")).subarray(0, 79);
    o.set(tete, 0); v.setUint32(80, n, true);
    objets.forEach(function (ob) {
      var t = ob.t;
      for (var i = 0; i < t.length; i += 9) {
        var ux = t[i + 3] - t[i], uy = t[i + 4] - t[i + 1], uz = t[i + 5] - t[i + 2], wx = t[i + 6] - t[i], wy = t[i + 7] - t[i + 1], wz = t[i + 8] - t[i + 2];
        var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        v.setFloat32(p, nx / l, true); v.setFloat32(p + 4, ny / l, true); v.setFloat32(p + 8, nz / l, true);
        for (var k = 0; k < 9; k++) v.setFloat32(p + 12 + k * 4, t[i + k], true);
        p += 50;
      }
    });
    return o;
  }

  // ------------------------------------------------------------ zip sans compression (le 3MF en est un)
  var TABLE = null;
  function crc32(o) {
    if (!TABLE) { TABLE = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; TABLE[n] = c >>> 0; } }
    var r = 0xFFFFFFFF; for (var i = 0; i < o.length; i++) r = TABLE[(r ^ o[i]) & 255] ^ (r >>> 8);
    return (r ^ 0xFFFFFFFF) >>> 0;
  }
  function zip(fichiers) {
    var morceaux = [], centre = [], pos = 0;
    fichiers.forEach(function (f) {
      var n = utf8(f.nom), d = f.octets, c = crc32(d), e = new Uint8Array(30 + n.length), v = new DataView(e.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true); v.setUint16(10, 0, true); v.setUint16(12, 0x21, true);
      v.setUint32(14, c, true); v.setUint32(18, d.length, true); v.setUint32(22, d.length, true); v.setUint16(26, n.length, true); v.setUint16(28, 0, true); e.set(n, 30);
      var g = new Uint8Array(46 + n.length), w = new DataView(g.buffer);
      w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true); w.setUint16(10, 0, true); w.setUint16(12, 0, true); w.setUint16(14, 0x21, true);
      w.setUint32(16, c, true); w.setUint32(20, d.length, true); w.setUint32(24, d.length, true); w.setUint16(28, n.length, true); w.setUint32(42, pos, true); g.set(n, 46);
      morceaux.push(e, d); centre.push(g); pos += e.length + d.length;
    });
    var tc = 0; centre.forEach(function (g) { tc += g.length; });
    var fin = new Uint8Array(22), vf = new DataView(fin.buffer);
    vf.setUint32(0, 0x06054b50, true); vf.setUint16(8, fichiers.length, true); vf.setUint16(10, fichiers.length, true); vf.setUint32(12, tc, true); vf.setUint32(16, pos, true);
    var tout = new Uint8Array(pos + tc + 22), p = 0;
    morceaux.concat(centre, [fin]).forEach(function (m) { tout.set(m, p); p += m.length; });
    return tout;
  }

  // ------------------------------------------------------------ 3MF : chaque pièce est un objet, avec son nom et sa couleur
  function troisMF(objets, titre) {
    var couleurs = [], rang = {}, h = [];
    objets.forEach(function (o) { var c = (/^#[0-9a-f]{6}$/i.test(o.couleur) ? o.couleur : "#C9A26B").toUpperCase(), cle = c + "|" + (o.matiere || ""); if (rang[cle] == null) { rang[cle] = couleurs.length; couleurs.push([c, o.matiere || "Matière"]); } o._c = rang[cle]; });
    h.push('<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="fr-FR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">\n');
    h.push(' <metadata name="Title">' + xml(titre || "Projet") + '</metadata>\n <metadata name="Application">Aplomb</metadata>\n <resources>\n  <basematerials id="1">\n');
    couleurs.forEach(function (c) { h.push('   <base name="' + xml(c[1]) + '" displaycolor="' + c[0] + 'FF"/>\n'); });
    h.push("  </basematerials>\n");
    objets.forEach(function (o, k) {
      var t = o.t, vus = {}, sommets = [], tris = [];
      for (var i = 0; i < t.length; i += 9) {
        var id = [];
        for (var j = 0; j < 3; j++) {
          var x = Math.round(t[i + j * 3] * 1000) / 1000, y = Math.round(t[i + j * 3 + 1] * 1000) / 1000, z = Math.round(t[i + j * 3 + 2] * 1000) / 1000, cle = x + " " + y + " " + z;
          if (vus[cle] == null) { vus[cle] = sommets.length; sommets.push('<vertex x="' + x + '" y="' + y + '" z="' + z + '"/>'); }
          id.push(vus[cle]);
        }
        if (id[0] !== id[1] && id[1] !== id[2] && id[0] !== id[2]) tris.push('<triangle v1="' + id[0] + '" v2="' + id[1] + '" v3="' + id[2] + '"/>');
      }
      h.push('  <object id="' + (k + 2) + '" type="model" name="' + xml(o.nom) + '" pid="1" pindex="' + o._c + '">\n   <mesh>\n    <vertices>' + sommets.join("") + "</vertices>\n    <triangles>" + tris.join("") + "</triangles>\n   </mesh>\n  </object>\n");
      delete o._c;
    });
    h.push(" </resources>\n <build>\n");
    objets.forEach(function (o, k) { h.push('  <item objectid="' + (k + 2) + '"/>\n'); });
    h.push(" </build>\n</model>\n");
    return zip([
      { nom: "[Content_Types].xml", octets: utf8('<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>') },
      { nom: "_rels/.rels", octets: utf8('<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>') },
      { nom: "3D/3dmodel.model", octets: utf8(h.join("")) }
    ]);
  }

  // ------------------------------------------------------------ DXF : le plan de découpe, un panneau ou une barre sous l'autre
  // Format R12, en millimètres, lu par les logiciels de découpe laser ou numérique et par les ateliers.
  // Calques : PANNEAU (le matériau acheté), DECOUPE (le contour de chaque pièce), RECTANGLE (celui où une pièce en forme est tracée), REPERES (sa lettre), TITRES.
  function dxf(R) {
    var e = [], y0 = 0, n = 0;
    function l() { for (var i = 0; i < arguments.length; i++) e.push(arguments[i]); }
    function r3(x) { return Math.round(x * 1000) / 1000; }
    function rect(calque, x, y, w, h) { contour(calque, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); }
    function contour(calque, pts) {
      l(0, "POLYLINE", 8, calque, 66, 1, 70, 1);
      pts.forEach(function (p) { l(0, "VERTEX", 8, calque, 10, r3(p[0]), 20, r3(p[1]), 30, 0); });
      l(0, "SEQEND", 8, calque);
    }
    function ecrire(calque, x, y, haut, s) { l(0, "TEXT", 8, calque, 10, r3(x), 20, r3(y), 30, 0, 40, r3(haut), 1, sansAccent(s).replace(/[^\x20-\x7e]/g, " ")); }
    (R.plans || []).forEach(function (pl) {
      var M = pl.M;
      (pl.feuilles || []).forEach(function (f, i) {
        var y = y0 - f.l; n++;
        ecrire("TITRES", 0, y + f.l + 20, 40, (M.court || M.nom) + ", panneau " + (i + 1) + " sur " + pl.feuilles.length + ", " + f.L + " x " + f.l + " mm");
        rect("PANNEAU", 0, y, f.L, f.l);
        f.pieces.forEach(function (q) {
          var x = q.x + f.mx, yy = y + f.l - (q.y + f.my) - q.h, ht = Math.max(8, Math.min(60, q.h * 0.4, q.w * 0.4));
          var fo = window.Atelier && Atelier.formeDansPlan && R.debit ? Atelier.formeDansPlan(R, q) : null;
          if (fo) { rect("RECTANGLE", x, yy, q.w, q.h); contour("DECOUPE", fo.map(function (p) { return [x + p[0], yy + q.h - p[1]]; })); } else rect("DECOUPE", x, yy, q.w, q.h);
          ecrire("REPERES", x + q.w / 2 - ht * 0.4 * String(q.rep).length, yy + q.h / 2 - ht / 2, ht, q.rep);
        });
        y0 = y - 200;
      });
      (pl.barres || []).forEach(function (b, i) {
        var h = Math.max(M.sec ? M.sec[1] || M.sec[0] : 40, 20), y = y0 - h, x = 0; n++;
        ecrire("TITRES", 0, y + h + 20, 40, (M.court || M.nom) + ", barre " + (i + 1) + " sur " + pl.barres.length + ", " + b.L + " mm");
        rect("PANNEAU", 0, y, b.L, h);
        b.coupes.forEach(function (c) { rect("DECOUPE", x, y, c.l, h); var ht = Math.max(8, Math.min(h * 0.6, c.l * 0.4)); ecrire("REPERES", x + c.l / 2 - ht * 0.4 * String(c.rep).length, y + h / 2 - ht / 2, ht, c.rep); x += c.l + 4; });   // 4 mm : le trait de scie (A.TRAIT_SCIE)
        y0 = y - 140;
      });
    });
    var calques = [["PANNEAU", 8], ["DECOUPE", 7], ["RECTANGLE", 9], ["REPERES", 1], ["TITRES", 5]], t = [];
    function a() { for (var i = 0; i < arguments.length; i++) t.push(arguments[i]); }
    a(0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1009", 9, "$INSUNITS", 70, 4, 0, "ENDSEC");
    a(0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LTYPE", 70, 1, 0, "LTYPE", 2, "CONTINUOUS", 70, 0, 3, "Solid line", 72, 65, 73, 0, 40, 0, 0, "ENDTAB");
    a(0, "TABLE", 2, "LAYER", 70, calques.length);
    calques.forEach(function (c) { a(0, "LAYER", 2, c[0], 70, 0, 62, c[1], 6, "CONTINUOUS"); });
    a(0, "ENDTAB", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES");
    return { texte: t.concat(e, [0, "ENDSEC", 0, "EOF"]).join("\r\n") + "\r\n", plans: n };
  }

  // ------------------------------------------------------------ le projet lui-même, à envoyer ou à garder
  function fichierProjet(pr) {
    var p = JSON.parse(JSON.stringify(pr)); delete p.discussion; delete p.id; delete p.maj;
    return JSON.stringify({ aplomb: "projet", version: 1, projet: p });
  }
  // Rend le projet lu (sans numéro : la page lui en donne un), ou null si ce n'est pas un projet d'Aplomb.
  function lireProjet(s, gens) {
    var o = null; if (typeof s !== "string" || s.length > 600000) return null;
    try { o = JSON.parse(s, function (k, v) { return typeof v === "string" && /[<>]/.test(v) ? v.replace(/[<>]/g, "") : v; }); } catch (e) { return null; }
    var p = o && o.aplomb === "projet" && o.projet; if (!p || typeof p !== "object" || Array.isArray(p)) return null;
    if (typeof p.gen !== "string" || gens && gens.indexOf(p.gen) < 0 || !p.params || typeof p.params !== "object") return null;
    delete p.id; delete p.maj; delete p.discussion; delete p.__proto__;
    if (typeof p.nom !== "string") p.nom = ""; p.nom = p.nom.slice(0, 60);
    if (window.Atelier && window.Atelier.borner) window.Atelier.borner(p);   // des cotes démesurées figeraient la page
    return p;
  }

  // ------------------------------------------------------------ le projet dans un lien (1.72)
  // Tout le meuble tient dans l'adresse, après le « # » : cette partie-là ne part jamais vers un serveur, elle reste entre les deux
  // téléphones. « c » : le lien court (1.75) ; « z » : compressé ; « j » : tel quel, si le navigateur ne sait pas compresser.
  var SITE = "https://motio-training.github.io/aplomb-web/", LIEN = /(?:#|recu\/)([zj][A-Za-z0-9_-]{20,}|c[A-Za-z0-9_-]{6,})/, TROP = 600000;
  function enLettres(o) { return base64(o).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function enOctets(t) { var s = atob(t.replace(/-/g, "+").replace(/_/g, "/")), o = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; }
  // Un trait suivi au doigt a des centaines de points : quelques dizaines suffisent pour le revoir à l'identique. Il reste un trait à la
  // main (plus de trois points, jamais fermé pile sur lui-même), pour que le dessin se relise pareil.
  function alleger(pr) {
    var p = JSON.parse(JSON.stringify(pr)), S = window.Atelier && window.Atelier.simplifier; function r4(v) { return Math.round(v * 1e4) / 1e4; }
    function trait(t) {
      if (!Array.isArray(t) || t.length < 8 || !S || t.length < 60 && t[0][0] === t[t.length - 1][0] && t[0][1] === t[t.length - 1][1]) return t;
      var l = S(t, 0.0025).map(function (q) { return [r4(q[0]), r4(q[1])]; }); if (l.length >= t.length) return t;
      while (l.length < 4) l.splice(1, 0, [r4((l[0][0] + l[1][0]) / 2), r4((l[0][1] + l[1][1]) / 2)]);
      var a = l[0], z = l[l.length - 1]; if (a[0] === z[0] && a[1] === z[1]) z[0] = r4(z[0] + 1e-4); return l;
    }
    function vue(v) { return Array.isArray(v) ? v.map(trait) : v; }
    if (p.traits) p.traits = vue(p.traits);
    ["traitsVues", "traitsOrigine"].forEach(function (c) { if (p[c] && typeof p[c] === "object") Object.keys(p[c]).forEach(function (k) { p[c][k] = vue(p[c][k]); }); });
    return p;
  }
  // ------------------------------------------------------------ le lien court (1.75)
  // Un petit codeur qui devine chaque signe d'après ceux d'avant (mélange de plusieurs contextes, puis codage arithmétique) : le même meuble
  // tient en cinq à dix fois moins de lettres. Rien que des entiers : deux téléphones différents lisent la même chose.
  // AMORCE : des meubles d'exemple qu'il a déjà lus avant de commencer. Ne plus jamais y toucher, ni au codeur : les liens déjà envoyés ne
  // se reliraient plus. Pour changer, prendre une autre lettre que « c ».
  var AMORCE = '{"modele":"bibliotheque","nom":"Bibliothèque","gen":"meuble","params":{"L":800,"H":2000,"P":300,"mat":"mela18","fond":"hdf","pose":"sol","socle":70,"reglables":true},"layout":{"etageres":[{"y":0.2,"x0":0,"x1":1},{"y":0.4,"x0":0,"x1":1},{"y":0.6,"x0":0,"x1":1},{"y":0.8,"x0":0,"x1":1}],"montants":[]},"cellules":[]}\u0000{"modele":"meuble-bas","nom":"Meuble bas","gen":"meuble","params":{"L":1500,"H":600,"P":420,"mat":"mela18","fond":"hdf","pose":"sol","socle":80,"reglables":true},"layout":{"etageres":[{"y":0.5,"x0":0,"x1":0.33},{"y":0.5,"x0":0.67,"x1":1}],"montants":[{"x":0.33,"y0":0,"y1":1},{"x":0.67,"y0":0,"y1":1}]},"cellules":[{"x":0.16,"y":0.5,"type":"porte"},{"x":0.5,"y":0.5,"type":"tiroirs"},{"x":0.84,"y":0.5,"type":"porte"}]}\u0000{"modele":"etagere-murale","nom":"Étagère murale","gen":"meuble","params":{"L":1000,"H":600,"P":220,"mat":"cp18","fond":"aucun","pose":"mur","socle":0,"reglables":false},"layout":{"etageres":[{"y":0.5,"x0":0,"x1":0.6}],"montants":[{"x":0.6,"y0":0,"y1":1}]},"cellules":[]}\u0000{"modele":"bureau","nom":"Bureau","gen":"table","params":{"L":1200,"P":600,"H":740,"plateau":"cp18","double":false,"pied":"sap45","tablette":false},"layout":null,"cellules":[]}\u0000{"nom":"Mon meuble","gen":"dessin","params":{"mat":"chene18","fond":"hdf","pose":"sol","reglables":true,"joues":true,"L":2100,"H":2000,"P":900,"but":"solide"},"cellules":[{"x":0.014,"y":0.19,"type":"porte","porte":{"sens":"gauche","sorte":"simple","poignee":"poussoir","charn":"amortie"}},{"x":0.014,"y":0.02,"type":"porte","porte":{"sens":"droite","sorte":"simple","poignee":"poussoir","charn":"amortie"}},{"x":0.245,"y":0.19,"type":"porte","porte":{"sens":"gauche","sorte":"double","poignee":"bouton","charn":"amortie"}},{"x":0.245,"y":0.02,"type":"porte","porte":{"sens":"droite","sorte":"simple","poignee":"barre","charn":"amortie"}},{"x":0.483,"y":0.19,"type":"tiroirs","n":2},{"x":0.483,"y":0.02,"type":"tiroirs","n":1}],"dessin":{"contour":[[0,0],[1,0],[1,1],[0,1]],"segments":[{"a":[0,0.35],"b":[1,0.35]},{"a":[0.2381,0.3455],"b":[0.2381,1]},{"a":[0.4286,0.3455],"b":[0.4286,1]},{"a":[0.62329,0.3455],"b":[0.62329,1],"cran":true},{"a":[0,0.565],"b":[0.62329,0.565]},{"a":[0,0.78],"b":[0.62329,0.78]},{"a":[0,0.175],"b":[1,0.175]},{"a":[0.2381,0],"b":[0.2381,0.3455]},{"a":[0.4762,0],"b":[0.4762,0.3455]},{"a":[0.62329,0],"b":[0.62329,0.3455],"cran":true},{"a":[0.8095,0],"b":[0.8095,0.3455]}]},"profil":[[0,0],[1,0],[1,1],[0.3333,1],[0.3333,0.35],[0,0.35]],"dessus":[[0,0],[1,0],[1,1],[0.619,1],[0.619,0.5555],[0,0.5555]],"montants":true,"nid":6}\u0000{"nom":"Mon meuble","gen":"dessin","params":{"mat":"mela18","fond":"hdf","pose":"sol","reglables":true,"joues":true,"L":1400,"H":1400,"P":600},"cellules":[],"dessin":{"contour":[[0,0],[1,0],[0.9571,1],[0,1]],"segments":[{"a":[0.3543,0],"b":[0.3543,1]},{"a":[0.6379,0.35067],"b":[0.6379,1]},{"a":[0,0.3571],"b":[0.9847,0.3571]},{"a":[0,0.24],"b":[0.9897,0.24]},{"a":[0,0.5271],"b":[0.3543,0.5271]},{"a":[0,0.7607],"b":[0.3543,0.7607]}]},"profil":[[0,0],[1,0],[1,1],[0.4167,1],[0.4167,0.3571],[0,0.3571]],"montants":true}\u0000{"nom":"Mon meuble","gen":"dessin","params":{"mat":"mela18","fond":"hdf","pose":"sol","reglables":true,"joues":true,"L":1150,"H":1450,"P":800},"cellules":[],"dessin":{"contour":[[0,0],[1,0],[1,1],[0,1]],"segments":[{"a":[0.207,0.6207],"b":[0.207,1]},{"a":[0.4122,0],"b":[0.4122,0.6207]},{"a":[0.6357,0],"b":[0.6357,0.6207]},{"a":[0.7591,0.6207],"b":[0.7591,1]},{"a":[0,0.6207],"b":[1,0.6207]},{"a":[0,0.5166],"b":[1,0.5166]}]},"montants":true}\u0000';
  function codeur(amorce) {
    var SQ = [1, 2, 3, 6, 10, 16, 27, 45, 73, 120, 194, 310, 488, 747, 1101, 1546, 2047, 2549, 2994, 3348, 3607, 3785, 3901, 3975, 4022, 4050, 4068, 4079, 4085, 4089, 4092, 4093, 4094];
    function presse(d) { if (d > 2047) return 4095; if (d < -2047) return 1; var w = d & 127, i = (d >> 7) + 16; return (SQ[i] * (128 - w) + SQ[i + 1] * w + 64) >> 7; }
    var ETIRE = new Int16Array(4096), pi = 0; for (var x = -2047; x <= 2047; x++) { var v = presse(x); for (var i = pi; i <= v; i++) ETIRE[i] = x; pi = Math.max(pi, v + 1); } for (; pi < 4096; pi++) ETIRE[pi] = 2047;
    var N = 11, T = 1 << 18, P = [], C = [], h = [], W = [], st = [], idx = [], pr = 2048, c0 = 1, passe = [], cle = 0, dans = false, depuis = 0, num = 0, pos = 0, mot = 0, chif = 0, avant = {}, suite = [];
    for (i = 0; i < N; i++) { P.push(new Uint16Array(T).fill(32768)); C.push(new Uint8Array(T)); h.push(0); idx.push(0); st.push(0); }
    for (i = 0; i < 256; i++) { var w = new Int32Array(N + 1).fill(Math.floor(65536 * 0.3)); W.push(w); }
    function melange(a, b) { a = Math.imul(a ^ b, 0x9E3779B1); return (a ^ (a >>> 15)) | 0; }
    function prevoir() {
      var s = 0, w = W[c0]; for (var i = 0; i < N; i++) { var k = melange(h[i], c0 * 0x2F0B4C47 | 0) >>> 14; idx[i] = k; var q = ETIRE[P[i][k] >> 4], n = C[i][k]; st[i] = n ? q : 0; s += w[i] * st[i]; }
      pr = presse(Math.max(-2047, Math.min(2047, Math.floor(s / 65536)))); if (pr < 1) pr = 1; if (pr > 4094) pr = 4094; return pr;
    }
    function apprendre(y) {
      var e = ((y << 12) - pr) * 10, w = W[c0];
      for (var i = 0; i < N; i++) { w[i] += (st[i] * e + 0x2000) >> 14; var k = idx[i], n = C[i][k], p = P[i][k]; P[i][k] = p + Math.trunc(((y ? 65535 : 0) - p) / (n + 1.5)); if (n < LIMITE[i]) C[i][k] = n + 1; }
      c0 = c0 * 2 + y; if (c0 > 255) { octet(c0 & 255); c0 = 1; }
    }
    var LIMITE = [60, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30];
    function octet(c) {
      passe.unshift(c); if (passe.length > 8) passe.pop(); pos++;
      if (c === 34) { if (!dans) { dans = true; mot = 0; } else dans = false; } else if (dans) mot = melange(mot, c); else if (c === 58) { cle = mot; depuis = 0; }
      if (c === 44 || c === 91 || c === 93 || c === 123 || c === 125) { num = melange(num, c) & 0xFFFF; if (chif) { avant[cle] = chif; suite.unshift(chif); suite.length = Math.min(suite.length, 6); } depuis = 0; chif = 0; } else { depuis++; chif = melange(chif, c); }
      var a = 7; h[0] = 1; for (var i = 1; i < 6; i++) { a = melange(a, (passe[i - 1] || 0) + 1); h[i] = melange(a, i); }
      for (; i < 7; i++) a = melange(a, (passe[i - 1] || 0) + 1);
      h[8] = melange(melange(cle, chif), (avant[cle] || 0) ^ 0x5bd1e995); h[9] = melange(melange(chif, suite[1] || 0), 0x1b873593); h[10] = melange(melange(chif, suite[3] || 0), melange(c === 44 || c === 91 ? 1 : 0, 0x2c1b3c6d));
      h[6] = melange(melange(cle, chif), 77); h[7] = melange(melange(cle, Math.min(depuis, 9)), melange(num, 5));
    }
    octet(0);
    for (i = 0; i < amorce.length; i++) for (var b = 7; b >= 0; b--) { prevoir(); apprendre(amorce[i] >> b & 1); }
    return { prevoir: prevoir, apprendre: apprendre };
  }
  function serrer(o, amorce) {
    var M = codeur(amorce), a = 0, b = 0xFFFFFFFF, r = [];
    for (var i = 0; i <= o.length; i++) for (var k = 7, c = i < o.length ? o[i] : 0; k >= 0; k--) {
      var p = M.prevoir(), d = b - a, m = a + Math.floor(d / 4096) * p + Math.floor((d % 4096) * p / 4096), y = c >> k & 1; if (y) b = m; else a = m + 1; M.apprendre(y);
      while (Math.floor(a / 16777216) === Math.floor(b / 16777216)) { r.push(Math.floor(b / 16777216)); a = a % 16777216 * 256; b = b % 16777216 * 256 + 255; }
    }
    // Un seul octet de plus suffit presque toujours pour tomber entre les deux bornes.
    for (var n = 1; n <= 4; n++) { var u = Math.pow(256, 4 - n), z = Math.ceil(a / u) * u; if (z <= b) { for (i = 0; i < n; i++) r.push(Math.floor(z / Math.pow(256, 3 - i)) % 256); break; } }
    while (r.length && r[r.length - 1] === 0) r.pop(); return new Uint8Array(r);
  }
  function desserrer(o, amorce, max) {
    var M = codeur(amorce), a = 0, b = 0xFFFFFFFF, x = 0, j = 0, r = []; function lu() { return j < o.length ? o[j++] : (j++, 0); } for (var i = 0; i < 4; i++) x = x * 256 + lu();
    for (;;) { var c = 0; for (var k = 0; k < 8; k++) {
      var p = M.prevoir(), d = b - a, m = a + Math.floor(d / 4096) * p + Math.floor((d % 4096) * p / 4096), y = x <= m ? 1 : 0; if (y) b = m; else a = m + 1; M.apprendre(y); c = c * 2 + y;
      while (Math.floor(a / 16777216) === Math.floor(b / 16777216)) { a = a % 16777216 * 256; b = b % 16777216 * 256 + 255; x = x % 16777216 * 256 + lu(); }
    } if (!c) return new Uint8Array(r); r.push(c); if (r.length > max || j > o.length + 8) return null; }
  }
  // Ce qui voyage : la forme, les cotes et les réglages. Les traits du doigt restent chez soi, ils se redessinent au propre depuis la forme.
  var RESTE = ["contours", "traits", "traitsVues", "traitsOrigine", "places", "lu", "lecture", "daplomb", "aretes", "crans", "id", "maj", "discussion"];
  function reduire(pr, fin) {
    var p = JSON.parse(JSON.stringify(pr)); RESTE.forEach(function (c) { delete p[c]; });
    (function tour(o, n) { Object.keys(o).forEach(function (c) { var v = o[c]; if (typeof v === "number") o[c] = Math.round(v * Math.pow(10, n)) / Math.pow(10, n); else if (v && typeof v === "object") tour(v, c === "cellules" ? fin - 2 : n); }); })(p, fin);
    if (p.cellules && p.cellules.every(function (c, i) { return c.id === "c" + (i + 1); })) p.cellules.forEach(function (c) { delete c.id; });
    ["profil", "profilG", "dessus", "dessous"].forEach(function (c) { if (p[c] === null) delete p[c]; }); if (p.retouches && !Object.keys(p.retouches).length) delete p.retouches; return p;
  }
  function temoin(o) { var s = 7; for (var i = 0; i < o.length; i++) s = (s * 31 + o[i]) % 251; return s + 1; }
  function lireCourt(o, gens) {
    var d = desserrer(o, utf8(AMORCE), TROP); if (!d || d.length < 3 || d[0] !== temoin(d.subarray(1))) return null;
    var p = lireProjet('{"aplomb":"projet","projet":' + texte(d.subarray(1)) + "}", gens); if (!p) return null;
    (p.cellules || []).forEach(function (c, i) { if (c && !c.id) c.id = "c" + (i + 1); });
    if (p.gen === "dessin") { p.retouches = p.retouches || {}; p.daplomb = true; p.aretes = 2; p.crans = 1; if (window.Atelier) p.lecture = window.Atelier.LECTURE; } return p;
  }
  // Les pièces d'un meuble, au quart de millimètre : le lien court n'est donné que s'il redonne exactement les mêmes.
  function empreinte(pr) {
    var A = window.Atelier, p = A.identifier(JSON.parse(JSON.stringify(pr))); p.id = "x";
    return A.calculer(p).pieces.map(function (q) { return { c: q.nom + "|" + q.mat, b: A.boiteEnglobante([q]) }; });
  }
  function pareils(a, b) { return a.length === b.length && a.every(function (x, i) { return x.c === b[i].c && x.b.every(function (z, k) { return z.every(function (v, j) { return Math.abs(v - b[i].b[k][j]) < 0.26; }); }); }); }
  function court(pr) {
    if (!window.Atelier) return null;
    try {
      var vrai = empreinte(pr), gens = Object.keys(window.Atelier.GENERATEURS);
      for (var fin = 5; fin <= 7; fin += 2) {
        var t = utf8(JSON.stringify(reduire(pr, fin))), o = new Uint8Array(t.length + 1); o.set(t, 1); o[0] = temoin(t);
        var s = serrer(o, utf8(AMORCE)), p = lireCourt(s, gens); if (p && pareils(vrai, empreinte(p))) return enLettres(s);
      }
    } catch (e) { } return null;
  }
  function lienProjet(pr, site) {
    var c = court(pr); if (c) return Promise.resolve(!site || site === SITE ? SITE + "m#c" + c : site + "guides/recu.html#c" + c);
    var o = utf8(fichierProjet(alleger(pr))), avant = (site || SITE) + "guides/recu.html#";
    function nu() { return avant + "j" + enLettres(o); }
    if (typeof CompressionStream === "undefined") return Promise.resolve(nu());
    try { return new Response(new Blob([o]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer().then(function (b) { return avant + "z" + enLettres(new Uint8Array(b)); }).catch(nu); } catch (e) { return Promise.resolve(nu()); }
  }
  // Le projet d'un lien, seul ou au milieu d'un message. Rend une promesse : le projet, ou null. Un lien piégé ne se déplie pas sans fin.
  function lireLien(t, gens) {
    var m = LIEN.exec(String(t || "").slice(0, 2 * TROP)); if (!m) return Promise.resolve(null); var o; try { o = enOctets(m[1].slice(1)); } catch (e) { return Promise.resolve(null); }
    if (m[1].charAt(0) === "c") return Promise.resolve(lireCourt(o, gens));
    if (m[1].charAt(0) === "j") return Promise.resolve(lireProjet(texte(o), gens));
    if (typeof DecompressionStream === "undefined") return Promise.resolve(null);
    try {
      var l = new Blob([o]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), bouts = [], n = 0;
      return (function suite() {
        return l.read().then(function (x) {
          if (x.done) { var tout = new Uint8Array(n), i = 0; bouts.forEach(function (b) { tout.set(b, i); i += b.length; }); return lireProjet(texte(tout), gens); }
          n += x.value.length; if (n > TROP) { l.cancel().catch(function () { }); return null; } bouts.push(x.value); return suite();
        });
      })().catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  // ------------------------------------------------------------ le lien très court (1.76)
  // Huit signes : le meuble est gardé en ligne sous la forme du lien court, sans rien qui dise de qui il vient (serveur/partage.sql).
  // Sans réseau, le lien court d'avant prend le relais : il contient tout le meuble. La clé est publique par nature.
  var LIGNE = { url: "https://wvmvpqxqszquvirrraor.supabase.co/rest/v1/rpc/", cle: "sb_publishable_YNFN6dHiSjl9HDOHUtXOwQ_hpsnqFyT" };
  var CODE = /(?:^\s*|#)([abd-hkmnp-y1-9][a-hjkmnp-z1-9]{7})(?![A-Za-z0-9_-])/, attente = {}, numero = 0;
  racine.aplombEnLigne = function (n, r) { var f = attente[n]; delete attente[n]; if (f) f(r); };
  // La réponse, null si la base n'a rien sous ce code, undefined si elle n'a pas répondu. Dans l'appli, les pages n'ont pas le réseau : elle demande pour elles.
  function enLigne(fonction, o) {
    return new Promise(function (fin) {
      var P = racine.AplombFichiers, t = setTimeout(function () { fin(undefined); }, 9000);
      function lu(s) { clearTimeout(t); var v; try { v = JSON.parse(s); } catch (e) { } fin(v === null || typeof v === "string" ? v : undefined); }
      if (P) { if (!P.enLigne) return lu(""); attente[++numero] = lu; try { P.enLigne(numero, fonction, JSON.stringify(o)); } catch (e) { lu(""); } }
      else if (typeof racine.fetch !== "function") lu("");
      else racine.fetch(LIGNE.url + fonction, { method: "POST", headers: { apikey: LIGNE.cle, "Content-Type": "application/json" }, body: JSON.stringify(o) }).then(function (r) { return r.ok ? r.text() : ""; }).then(lu, function () { lu(""); });
    });
  }
  // { lien, court } : court est faux quand le lien contient tout le meuble, faute de réseau.
  function lienPartage(pr, site) {
    return lienProjet(pr, site).then(function (long) {
      var m = LIEN.exec(long); if (!m || m[1].length > 8000) return { lien: long, court: false };
      return enLigne("partager_meuble", { meuble: m[1] }).then(function (c) { return c && CODE.test("#" + c) ? { lien: (!site || site === SITE ? SITE + "m#" : site + "guides/recu.html#") + c, court: true } : { lien: long, court: false }; });
    });
  }
  // Un lien très court redevient celui qui contient tout ; le reste passe tel quel. erreur : « reseau », ou « inconnu » si la base n'a pas ce code.
  function deplier(t) {
    t = String(t || ""); var m = /^\s*\{/.test(t) || LIEN.test(t) ? null : CODE.exec(t); if (!m) return Promise.resolve({ texte: t });
    return enLigne("lire_meuble", { lien: m[1] }).then(function (c) { return c ? { texte: "#" + c } : { erreur: c === null ? "inconnu" : "reseau" }; });
  }
  // Le projet reçu, par un lien ou par un fichier.
  function recevoir(t, gens) { t = String(t || ""); return /^\s*\{/.test(t) ? Promise.resolve(lireProjet(t.trim(), gens)) : lireLien(t, gens); }

  // ------------------------------------------------------------ lire un fichier 3D
  function nombres(s, n) { var r = [], m, re = /[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g; while ((m = re.exec(s)) && r.length < n) r.push(parseFloat(m[0])); return r; }
  function lireStl(o) {
    var v = new DataView(o.buffer, o.byteOffset, o.byteLength), n = o.length >= 84 ? v.getUint32(80, true) : 0, t, i, k;
    if (o.length >= 84 && 84 + n * 50 === o.length) {
      t = new Float32Array(n * 9);
      for (i = 0; i < n; i++) for (k = 0; k < 9; k++) t[i * 9 + k] = v.getFloat32(84 + i * 50 + 12 + k * 4, true);
      return t;
    }
    var s = texte(o), re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g, m, l = [];
    while ((m = re.exec(s))) l.push(parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]));
    l.length -= l.length % 9; return new Float32Array(l);
  }
  function lireObj(o) {
    var s = texte(o), v = [], t = [];
    s.split(/\r?\n/).forEach(function (ligne) {
      if (ligne.charCodeAt(0) === 118 && ligne.charCodeAt(1) === 32) { var c = nombres(ligne.slice(2), 3); if (c.length === 3) v.push(c); }
      else if (ligne.charCodeAt(0) === 102 && ligne.charCodeAt(1) === 32) {
        var id = ligne.slice(2).trim().split(/\s+/).map(function (x) { var i = parseInt(x, 10); return i < 0 ? v.length + i : i - 1; }).filter(function (i) { return v[i]; });
        for (var k = 1; k + 1 < id.length; k++) [id[0], id[k], id[k + 1]].forEach(function (i) { t.push(v[i][0], v[i][1], v[i][2]); });
      }
    });
    return new Float32Array(t);
  }
  // Les fichiers d'un zip (3MF) : rangés tels quels ou compressés (la page sait décompresser).
  function dezipper(o) {
    var v = new DataView(o.buffer, o.byteOffset, o.byteLength), p = o.length - 22, fichiers = [];
    while (p >= 0 && v.getUint32(p, true) !== 0x06054b50) p--;
    if (p < 0) return Promise.reject(new Error("zip"));
    var n = v.getUint16(p + 10, true), c = v.getUint32(p + 16, true), attente = [];
    for (var i = 0; i < n && c + 46 <= o.length; i++) {
      if (v.getUint32(c, true) !== 0x02014b50) break;
      var methode = v.getUint16(c + 10, true), taille = v.getUint32(c + 20, true), ln = v.getUint16(c + 28, true), le = v.getUint16(c + 30, true), lc = v.getUint16(c + 32, true), debut = v.getUint32(c + 42, true);
      var nom = texte(o.subarray(c + 46, c + 46 + ln)), d = debut + 30 + v.getUint16(debut + 26, true) + v.getUint16(debut + 28, true), brut = o.subarray(d, d + taille);
      (function (nom, methode, brut) {
        if (methode === 0) fichiers.push({ nom: nom, octets: brut });
        else if (methode === 8 && typeof DecompressionStream !== "undefined") attente.push(new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer().then(function (b) { fichiers.push({ nom: nom, octets: new Uint8Array(b) }); }));
      })(nom, methode, brut);
      c += 46 + ln + le + lc;
    }
    return Promise.all(attente).then(function () { return fichiers; });
  }
  function lire3mf(o) {
    return dezipper(o).then(function (fs) {
      var f = fs.filter(function (x) { return /\.model$/i.test(x.nom); })[0]; if (!f) throw new Error("3mf");
      var s = texte(f.octets), unite = (/<model[^>]*\bunit="([a-z]+)"/.exec(s) || [])[1] || "millimeter", t = [], re = /<mesh>([\s\S]*?)<\/mesh>/g, m;
      while ((m = re.exec(s))) {
        var v = [], rv = /<vertex\b[^>]*>/g, rt = /<triangle\b[^>]*>/g, x;
        function attr(b, n) { var r = new RegExp("\\b" + n + '="([^"]*)"').exec(b); return r ? parseFloat(r[1]) : NaN; }
        while ((x = rv.exec(m[1]))) v.push([attr(x[0], "x"), attr(x[0], "y"), attr(x[0], "z")]);
        while ((x = rt.exec(m[1]))) { var a = v[attr(x[0], "v1")], b = v[attr(x[0], "v2")], c = v[attr(x[0], "v3")]; if (a && b && c) t.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); }
      }
      var k = { micron: 0.001, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 }[unite] || 1, r = new Float32Array(t);
      if (k !== 1) for (var i = 0; i < r.length; i++) r[i] *= k;
      return { t: r, unite: "mm" };
    });
  }
  // nom : le nom du fichier ; octets : son contenu. Rend { t (triangles), unite ("mm" si le fichier le dit, sinon ""), cotes [x, y, z] }.
  function lire(nom, octets) {
    var ext = (/\.([a-z0-9]+)$/i.exec(nom || "") || [])[1], p;
    ext = ext ? ext.toLowerCase() : "";
    try {
      if (ext === "3mf" || octets[0] === 0x50 && octets[1] === 0x4b) p = lire3mf(octets);
      else if (ext === "obj") p = Promise.resolve({ t: lireObj(octets), unite: "" });
      else p = Promise.resolve({ t: lireStl(octets), unite: "" });
    } catch (e) { p = Promise.reject(e); }
    return p.then(function (r) {
      for (var i = 0; i < r.t.length; i++) if (!isFinite(r.t[i])) throw new Error("nombres");
      if (r.t.length < 9) throw new Error("vide");
      var b = boite(r.t); r.cotes = [b[1][0] - b[0][0], b[1][1] - b[0][1], b[1][2] - b[0][2]]; r.boite = b;
      return r;
    });
  }

  var E = { pieces: pieces, boite: boite, volume: volume, stl: stl, zip: zip, crc32: crc32, troisMF: troisMF, dxf: dxf, fichierProjet: fichierProjet, lireProjet: lireProjet, alleger: alleger, lienProjet: lienProjet, lienPartage: lienPartage, deplier: deplier, lireLien: lireLien, recevoir: recevoir, court: court, SITE: SITE, lire: lire, dezipper: dezipper,
    utf8: utf8, texte: texte, base64: base64, nomFichier: nomFichier };
  racine.Echanges = E;
})(typeof window !== "undefined" ? window : this);
