// L'eau, l'électricité, le chauffage et le plafond d'une pièce : les mêmes fiches et les mêmes gestes dans « Ma maison »
// (maison.html) et dans l'éditeur d'une pièce seule (logement.html). La page prête ses champs et ses boutons :
// H = { bouton, champ, liste, changer(f), tout(), aller(x) } où x dit ce qui est ouvert : null (rien), { equipement: id },
// { conduite: id }, { trace: id } (on pose les points d'une conduite) ou { ajout: "equipement" | "conduite" }.
(function () {
  "use strict";
  var FAMILLES = [["eau", "Eau"], ["sanitaire", "Appareils et meubles"], ["elec", "Électricité"], ["chauffage", "Chauffage et ventilation"]];
  function Lg() { return window.Logement; }
  function esc(s) { return Lg().echapper(s); }
  function nombre(v, def) { var n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : def; }
  function arrondi(v) { return Math.round(v / 5) * 5; }
  function trouver(liste, id) { return (liste || []).filter(function (x) { return x.id === id; })[0]; }
  function actions(h) { return '<div class="actions">' + h + "</div>"; }

  // ------------------------------------------------------------ les fiches
  function ajoutEquipement(H, p) {
    var L = Lg(), h = "<h2>Ajouter</h2>" + '<p class="note">Il apparaît au milieu de la pièce : fais-le glisser à sa place. Près d\'un mur, il s\'y colle.</p>';
    FAMILLES.forEach(function (f) {
      h += "<h3>" + f[1] + '</h3><div class="grille">';
      Object.keys(L.EQUIPEMENTS).forEach(function (k) {
        var t = L.EQUIPEMENTS[k]; if (t.famille !== f[0]) return;
        h += H.bouton('<i style="background:' + t.c + '"></i>' + esc(t.nom), function () {
          H.changer(function () {
            var b = L.bornes(p), g = p.graine || { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
            var e = { id: L.id("e"), type: k, x: Math.round(g.x), y: Math.round(g.y), z: k === "point-lumineux" && p.hauteur ? p.hauteur : t.z, a: 0 };
            p.equipements.push(e); H.aller({ equipement: e.id });
          });
        });
      });
      h += "</div>";
    });
    return h + actions(H.bouton("Annuler", function () { H.aller(null); H.tout(); }));
  }
  function ajoutConduite(H, p) {
    var L = Lg(), h = "<h2>Tracer une conduite</h2>" + '<p class="note">Choisis ce qui passe dedans, puis touche le plan à chaque changement de direction. Mets-la où elle passe vraiment : les guides t\'avertiront avant de percer dans ce mur.</p><div class="grille">';
    Object.keys(L.CONDUITES).forEach(function (k) {
      var t = L.CONDUITES[k];
      h += H.bouton('<i style="background:' + t.c + '"></i>' + esc(t.nom), function () {
        H.changer(function () { var c = { id: L.id("c"), type: k, z: k === "evacuation" ? 0 : 30, encastree: true, pts: [] }; p.conduites.push(c); H.aller({ trace: c.id }); });
      });
    });
    return h + "</div>" + actions(H.bouton("Annuler", function () { H.aller(null); H.tout(); }));
  }
  function trace(H, p, c) {
    return "<h2>Conduite : " + esc(Lg().CONDUITES[c.type].nom.toLowerCase()) + "</h2>" + '<p class="note">Touche le plan à chaque changement de direction. ' + c.pts.length + " point" + (c.pts.length > 1 ? "s" : "") + " pour l'instant. Un point posé près d'une arrivée s'y accroche.</p>" +
      actions(H.bouton("Retirer le dernier point", function () { H.changer(function () { c.pts.pop(); }); }) + H.bouton("Terminer", function () { finir(H, p, c.id); }, "plein"));
  }
  // Une conduite d'un seul point n'existe pas : elle s'efface.
  function finir(H, p, id) {
    var c = trouver(p.conduites, id), bonne = c && c.pts.length >= 2;
    H.changer(function () { if (c && !bonne) p.conduites.splice(p.conduites.indexOf(c), 1); H.aller(bonne ? { conduite: id } : null); });
  }
  function equipement(H, p, e) {
    var L = Lg(), t = L.EQUIPEMENTS[e.type], h = "<h2>" + esc(t.nom) + "</h2>" + '<p class="note">' + esc(L.situer(p, e)) + "</p>";
    if (!t.w) h += H.champ("Hauteur depuis le sol", e.z, "cm", function (v) { H.changer(function () { e.z = Math.max(0, nombre(v, e.z)); }); });
    else {
      h += H.champ("Largeur", e.w || t.w, "cm", function (v) { H.changer(function () { e.w = Math.max(5, nombre(v, t.w)); }); });
      h += H.champ("Profondeur", e.d || t.d, "cm", function (v) { H.changer(function () { e.d = Math.max(5, nombre(v, t.d)); }); });
    }
    return h + actions((t.w ? H.bouton("<i class=pic-tourner></i> Tourner", function () { H.changer(function () { e.a = ((e.a || 0) + 90) % 360; }); }) : "") +
      H.bouton("Supprimer", function () { H.changer(function () { p.equipements.splice(p.equipements.indexOf(e), 1); H.aller(null); }); }, "danger") + H.bouton("Fermer", function () { H.aller(null); H.tout(); }));
  }
  function conduite(H, p, c) {
    var L = Lg(), haut = p.hauteur || 250;
    var h = "<h2>Conduite : " + esc(L.CONDUITES[c.type].nom.toLowerCase()) + "</h2>" + '<p class="note">Fais glisser ses points jaunes pour la corriger.</p>';
    h += H.liste("Ce qui passe dedans", Object.keys(L.CONDUITES).map(function (k) { return [k, L.CONDUITES[k].nom]; }), c.type, function (v) { H.changer(function () { c.type = v; }); });
    var hauteurs = [[0, "Dans le sol"], [30, "Dans le mur, en bas (30 cm)"], [110, "Dans le mur, à mi-hauteur (1,10 m)"], [haut - 10, "Dans le mur, en haut"], [haut, "Au plafond"]];
    if (!hauteurs.some(function (x) { return x[0] === c.z; })) hauteurs.push([c.z, "À " + c.z + " cm"]);
    h += H.liste("Où elle passe", hauteurs, c.z, function (v) { H.changer(function () { c.z = +v; }); });
    h += H.champ("Hauteur exacte", c.z, "cm", function (v) { H.changer(function () { c.z = Math.max(0, nombre(v, c.z)); }); });
    h += H.liste("Elle est", [["1", "Cachée (encastrée)"], ["0", "Apparente"]], c.encastree === false ? "0" : "1", function (v) { H.changer(function () { c.encastree = v === "1"; }); });
    return h + actions(H.bouton("Prolonger", function () { H.aller({ trace: c.id }); H.tout(); }) +
      H.bouton("Supprimer", function () { H.changer(function () { p.conduites.splice(p.conduites.indexOf(c), 1); H.aller(null); }); }, "danger") + H.bouton("Fermer", function () { H.aller(null); H.tout(); }));
  }
  // La fiche de ce qui est ouvert, ou null s'il n'y a rien (ou plus rien : supprimé, annulé).
  function fiche(H, p, x) {
    if (!x) return null;
    if (x.ajout) return x.ajout === "conduite" ? ajoutConduite(H, p) : ajoutEquipement(H, p);
    var e = x.equipement && trouver(p.equipements, x.equipement), c = trouver(p.conduites, x.trace || x.conduite);
    return e && Lg().EQUIPEMENTS[e.type] ? equipement(H, p, e) : c ? (x.trace ? trace(H, p, c) : conduite(H, p, c)) : null;
  }
  // Tout ce que la pièce contient, à toucher dans la liste ou sur le plan.
  function sommaire(H, p) {
    var L = Lg(), h = '<div class="actions">' + H.bouton("+ Arrivée d'eau, prise…", function () { H.aller({ ajout: "equipement" }); H.tout(); }, "plein") + H.bouton("+ Conduite", function () { H.aller({ ajout: "conduite" }); H.tout(); }) + "</div>";
    FAMILLES.forEach(function (f) {
      var es = p.equipements.filter(function (e) { return L.EQUIPEMENTS[e.type] && L.EQUIPEMENTS[e.type].famille === f[0]; }); if (!es.length) return;
      h += "<h3>" + f[1] + '</h3><div class="choix">' + es.map(function (e) { return H.bouton(esc(L.EQUIPEMENTS[e.type].nom) + "<small>" + esc(L.situer(p, e)) + "</small>", function () { H.aller({ equipement: e.id }); H.tout(); }); }).join("") + "</div>";
    });
    if (p.conduites.length) h += '<h3>Conduites</h3><div class="choix">' + p.conduites.map(function (c) {
      var long = c.pts.reduce(function (s, q, i) { return i ? s + Math.hypot(q.x - c.pts[i - 1].x, q.y - c.pts[i - 1].y) : 0; }, 0);
      return H.bouton(esc((L.CONDUITES[c.type] || { nom: "Conduite" }).nom) + "<small>" + L.m(long) + " sur le plan, " + (c.encastree === false ? "apparente" : "cachée") + "</small>", function () { H.aller({ conduite: c.id }); H.tout(); });
    }).join("") + "</div>";
    return h;
  }
  // Le plafond : rien n'est supposé tant que ce n'est pas dit ; la valeur mise d'office autrefois se confirme d'un geste.
  function plafond(H, p) {
    var L = Lg(), e = L.plafond(p), h = H.liste("Le plafond est fait de", L.PLAFONDS, p.solives == null ? "" : p.solives, function (v) { H.changer(function () { L.direPlafond(p, v); }); });
    if (p.solives >= 0) h += H.champ("Écart entre solives", p.entraxeSolives, "cm", function (v) { H.changer(function () { p.entraxeSolives = Math.max(20, Math.min(120, nombre(v, 60))); p.solivesDites = true; }); });
    if (e === "depart") h += '<p class="note">C\'est la valeur de départ d\'Aplomb, personne ne l\'a vérifiée. Regarde le sens et l\'écart des solives, puis confirme.</p>' + actions(H.bouton("C'est bien ça", function () { H.changer(function () { p.solivesDites = true; }); }));
    if (e === "inconnu") h += '<p class="note">Sans cette réponse, le guide du plafond suspendu ne peut pas compter les suspentes.</p>';
    return h;
  }

  // ------------------------------------------------------------ les gestes (positions en cm)
  function poserPoint(p, id, q) {
    var c = trouver(p.conduites, id), x = arrondi(q.x), y = arrondi(q.y); if (!c) return;
    p.equipements.forEach(function (e) { if (Math.hypot(e.x - q.x, e.y - q.y) < 25) { x = e.x; y = e.y; } });   // accroché à une arrivée
    c.pts.push({ x: x, y: y });
  }
  function glisserPoint(p, id, i, q) { var c = trouver(p.conduites, id); if (c && c.pts[i]) c.pts[i] = { x: arrondi(q.x), y: arrondi(q.y), z: c.pts[i].z }; }
  function glisserEquipement(p, id, q) {
    var L = Lg(), e = trouver(p.equipements, id); if (!e) return;
    var t = L.EQUIPEMENTS[e.type], x = arrondi(q.x), y = arrondi(q.y), s = L.surQuelMur(p, x, y), prof = t.w ? (e.d || t.d) / 2 : 0;
    if (s && s.d < 30 + prof && e.type !== "point-lumineux") {   // contre un mur : collé au mur et tourné comme lui
      x = s.px + s.mur.nx * prof; y = s.py + s.mur.ny * prof;
      if (t.w) e.a = Math.atan2(s.mur.uy, s.mur.ux) * 180 / Math.PI;
    }
    e.x = Math.round(x); e.y = Math.round(y);
  }
  // Ce que le doigt touche dans la pièce ; nv convertit des pixels d'écran en cm.
  function sousLeDoigt(p, q, nv) {
    var L = Lg(), r = null;
    p.equipements.forEach(function (e) {
      var t = L.EQUIPEMENTS[e.type]; if (!t) return;
      var a = -(e.a || 0) * Math.PI / 180, dx = q.x - e.x, dy = q.y - e.y, d = Math.hypot(dx, dy);
      var dedans = t.w && Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) < (e.w || t.w) / 2 + nv(5) && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) < (e.d || t.d) / 2 + nv(5);
      if ((dedans || d < nv(18)) && (!r || d < r.d)) r = { d: d, x: { equipement: e.id } };
    });
    if (!r) p.conduites.forEach(function (c) {
      c.pts.forEach(function (b, i) {
        var a = c.pts[i ? i - 1 : 0], ux = b.x - a.x, uy = b.y - a.y, t = Math.max(0, Math.min(1, ((q.x - a.x) * ux + (q.y - a.y) * uy) / (ux * ux + uy * uy || 1))), d = Math.hypot(q.x - a.x - ux * t, q.y - a.y - uy * t);
        if (d < nv(14) && (!r || d < r.d)) r = { d: d, x: { conduite: c.id } };
      });
    });
    return r && r.x;
  }
  function pointSousLeDoigt(p, id, q, nv) {
    var c = trouver(p.conduites, id), r = -1, best = nv(20);
    if (c) c.pts.forEach(function (b, i) { var d = Math.hypot(b.x - q.x, b.y - q.y); if (d < best) { best = d; r = i; } });
    return r;
  }
  // Le dessin dans un plan en cm (Ma maison) ; x : ce qui est ouvert dans cette pièce.
  function dessin(p, x, nv) {
    var L = Lg(), s = []; x = x || {};
    function r(v) { return Math.round(v * 10) / 10; }
    p.conduites.forEach(function (c) {
      var ouverte = c.id === x.conduite || c.id === x.trace, pts = c.pts.map(function (q) { return r(q.x) + "," + r(q.y); }).join(" "), t = L.CONDUITES[c.type] || L.CONDUITES["eau-froide"];
      if (ouverte) s.push('<polyline points="' + pts + '" fill="none" stroke="#F2A900" stroke-opacity=".5" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>');
      s.push('<polyline points="' + pts + '" fill="none" stroke="' + t.c + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"' + (c.encastree === false ? "" : ' stroke-dasharray="7 4"') + "/>");
      if (ouverte) c.pts.forEach(function (q) { s.push('<circle cx="' + r(q.x) + '" cy="' + r(q.y) + '" r="' + nv(x.trace ? 5 : 7) + '" fill="' + (x.trace ? "#FFFFFF" : "#FFC93C") + '" stroke="#222420" stroke-width="2" vector-effect="non-scaling-stroke"/>'); });
    });
    p.equipements.forEach(function (e) {
      var t = L.EQUIPEMENTS[e.type]; if (!t) return;
      var choisi = e.id === x.equipement, bord = choisi ? "#F2A900" : t.w ? "#5E6058" : "#FFFFFF", trait = '" stroke="' + bord + '" stroke-width="' + (choisi ? 3.5 : t.w ? 1.5 : 2) + '" vector-effect="non-scaling-stroke"/>';
      if (t.w) { var w = e.w || t.w, d = e.d || t.d; s.push('<rect x="' + r(-w / 2) + '" y="' + r(-d / 2) + '" width="' + r(w) + '" height="' + r(d) + '" rx="3" transform="translate(' + r(e.x) + "," + r(e.y) + ") rotate(" + r(e.a || 0) + ')" fill="' + (t.famille === "sanitaire" ? "#FFFFFF" : t.c) + trait); }
      else s.push('<circle cx="' + r(e.x) + '" cy="' + r(e.y) + '" r="' + nv(t.s.length > 2 ? 12 : 10) + '" fill="' + t.c + trait);
      if (t.s) s.push('<text x="' + r(e.x) + '" y="' + r(e.y + nv(3.5)) + '" font-size="' + r(nv(t.s.length > 2 ? 8 : 10)) + '" font-weight="700" text-anchor="middle" fill="' + (t.famille === "sanitaire" ? "#474A5C" : "#FFFFFF") + '">' + t.s + "</text>");
    });
    return s.join("");
  }

  window.Reseaux = { fiche: fiche, sommaire: sommaire, plafond: plafond, finir: finir, poserPoint: poserPoint, glisserPoint: glisserPoint, glisserEquipement: glisserEquipement,
    sousLeDoigt: sousLeDoigt, pointSousLeDoigt: pointSousLeDoigt, dessin: dessin };
})();
