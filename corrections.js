/* Un chantier garde sa propre copie des étapes : il reprend ici les textes du tutoriel d'aujourd'hui, sans perdre les étapes
   faites, les photos, les notes ni les étapes ajoutées à la main. Même règle que l'appli (Corrections.kt), mêmes tables
   (DONNEES.ETAPES_RENOMMEES et DONNEES.CHOIX_DEPLACES). */
(function () {
  "use strict";
  var CLE = "aplomb-corrections";
  function couper(l) { return l.split("|"); }
  function titres(l) { return l.map(function (x) { return x.titre; }); }
  function hash(texte) { var h = 0; for (var i = 0; i < texte.length; i++) h = (31 * h + texte.charCodeAt(i)) | 0; return h; }
  function trouver(tutos, titre) { return tutos.filter(function (t) { return t.titre === titre; })[0]; }
  // Le chantier avec les textes d'aujourd'hui. choix(t, c) : le cas suivi ; pourCas(t, cas) : le tutoriel pour ce cas (app.js).
  function reprendre(c, tutos, D, choix, pourCas) {
    if (c.fini || !c.tuto) return c;
    var deplace = D.CHOIX_DEPLACES.map(couper).filter(function (x) { return x[0] === c.titre; })[0];
    var titre = deplace ? deplace[1] : c.tuto, t = trouver(tutos, titre);
    if (!t) return c;
    var renommees = {}; D.ETAPES_RENOMMEES.map(couper).forEach(function (x) { if (x[0] === titre) renommees[x[1]] = x[2]; });
    var etapes = c.etapes.map(function (e) {
      var g = trouver(t.gestes, e.titre) || trouver(t.gestes, renommees[e.titre]);
      // Sans texte : une étape ajoutée à la main. Une étape faite garde sa durée.
      if (!g || !e.texte) return e;
      return Object.assign({}, e, { titre: g.titre, texte: g.texte, astuce: g.astuce || "", duree: e.fait || !g.duree ? e.duree : g.duree });
    });
    // Une étape ajoutée au tutoriel entre à sa place, sauf si elle est déjà dépassée ou si le chantier vient d'un autre tutoriel.
    var cas = choix(t, c);
    if ((c.titre === t.titre || cas) && etapes.some(function (e) { return !e.fait; })) {
      var gestes = pourCas(t, cas).gestes;
      gestes.forEach(function (g, i) {
        if (titres(etapes).indexOf(g.titre) >= 0) return;
        var place = gestes.slice(0, i).reduce(function (p, avant) { return Math.max(p, titres(etapes).indexOf(avant.titre) + 1); }, 0);
        if (etapes.slice(place).some(function (e) { return e.fait; })) return;
        etapes.splice(place, 0, { titre: g.titre, texte: g.texte, astuce: g.astuce || "", fait: false, photo: "", duree: g.duree || "" });
      });
    }
    return Object.assign({}, c, { tuto: titre, etapes: etapes });
  }
  window.Corrections = {
    AVIS: "Les consignes de sécurité de ce tutoriel ont changé depuis le début de ton chantier. Relis-les avant de continuer.",
    reprendre: reprendre,
    // Tous les chantiers en cours, une seule fois par version du tutoriel. Rend la nouvelle liste, ou null si rien n'a changé.
    tout: function (chantiers, tutos, D, choix, pourCas) {
      var deja = []; try { deja = JSON.parse(localStorage.getItem(CLE)) || []; } catch (e) { }
      var marques = [], change = false;
      var liste = chantiers.map(function (c) {
        if (c.fini) return c;
        var neuf = reprendre(c, tutos, D, choix, pourCas), t = trouver(tutos, neuf.tuto);
        if (!t) return c;
        var marque = c.id + "|" + hash(JSON.stringify(t.gestes)); marques.push(marque);
        if (deja.indexOf(marque) >= 0 || JSON.stringify(neuf) === JSON.stringify(c)) return c;
        change = true; return neuf;
      });
      try { localStorage.setItem(CLE, JSON.stringify(marques)); } catch (e) { }
      return change ? liste : null;
    },
    // Chantier commencé, et les consignes de sécurité ne sont plus celles lues au départ.
    changees: function (alertes, t, c) {
      if (!t || !t.securite || c.fini || !c.etapes.some(function (e) { return e.fait; })) return false;
      var cle = t.titre + "|Stop sécurité", lues = alertes.filter(function (a) { return a.indexOf(cle) === 0; });
      return !lues.some(function (a) { return a.indexOf(cle + "|" + hash(t.securite)) === 0; }) && (lues.length > 0 || c.titre.indexOf(t.titre) !== 0);
    }
  };
})();
