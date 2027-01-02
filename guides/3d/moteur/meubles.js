// Le mobilier dans le moteur 3D. Trois sources, dans cet ordre :
//  1. un modèle détaillé de la bibliothèque (modeles.js : canapé, fauteuil, table basse, lampadaire, plantes…) ;
//  2. le catalogue fabriqué à ses cotes (../mobilier.js : cuisine, rangements, salle de bain, atelier), dont chaque
//     matière reçoit ici sa vraie matière PBR (bois plaqué, laque, inox, céramique, tissu) ;
//  3. à défaut, un volume simple à la couleur du meuble.
// Repère d'un meuble : mètres, x en largeur (centré), y du dos (−d/2) vers l'avant (+d/2), z vers le haut.
"use strict";
(function () {
  var T = THREE, A = Aplomb3D;

  // La matière PBR d'un morceau du catalogue : d'après son nom et son ancienne matière [r, v, b, métal, rugosité, type, opacité].
  function matiereDe(M, cle, m) {
    var c = [m[0], m[1], m[2]], nom = cle.replace(/^~/, ""), t = m[5], clair = (m[0] + m[1] + m[2]) / 3 > 0.45;
    if (m[6] != null && m[6] < 1) return { mat: M.matiere("verre", c), ombre: false };
    if (nom === "lampe") return { mat: M.matiere("lampe", c), ombre: false };
    if (/^(abat)$/.test(nom)) return { mat: M.matiere("tissu", c, { cle: "abat" }) };
    if (nom === "feuille") return { mat: M.matiere("feuille", c) };
    if (/^(ceram|ceramsol)$/.test(nom) || t === 14) return { mat: M.matiere("ceramique", c) };
    if (nom === "noir") return { mat: M.matiere("ecran", c) };
    if (m[3] >= 0.5) return { mat: M.matiere(nom === "inox" || nom === "outil" ? "inox" : m[0] > m[2] * 1.25 ? "laiton" : "acier", c) };
    if (t === 3 || t === 4 || t === 5) return { mat: M.matiere(clair ? "chene" : "noyer", c), fil: t === 3 ? 1 : t === 4 ? 0 : 2 };
    if (t === 13) return { mat: M.matiere("boucle", c) };
    if (t === 18) return { mat: M.matiere(/^livre/.test(nom) ? "mat" : "tissu", c) };
    if (t === 19) return { mat: M.matiere("beton", c) };
    if (/^(laque|facade|blanc)$/.test(nom)) return { mat: M.matiere("laque", c) };
    if (nom === "joint") { var j = M.matiere("mat", c, { cle: "joint" }); j.userData.plein = true; return { mat: j }; }   // (le noir des jeux, entre les portes : gris dans une coupe)
    if (/^(pot|terre|isorel)$/.test(nom)) return { mat: M.matiere("mat", c) };
    return { mat: M.matiere(m[4] < 0.5 ? "plastique" : "mat", c) };
  }

  function duCatalogue(M, type, w, d, h, o) {
    if (!window.Mobilier || !window.Mobilier.connu(type)) return null;
    var r = window.Mobilier.construire(type, w, d, h, o); if (!r) return null;
    var g = new T.Group();
    Object.keys(r.parts).forEach(function (cle) {
      var m = r.matieres[cle]; if (!m || !r.parts[cle].p.length) return;
      var x = matiereDe(M, cle, m), geo = A.geometrie(new Float32Array(r.parts[cle].p), r.parts[cle].n, x.fil);
      var ras = /^(tapis|tapisbord|ceramsol)$/.test(cle);
      g.add(M.maille(geo, x.mat, { ombre: x.ombre !== false && !ras, objet: cle.charAt(0) === "~" || undefined, ras: ras || undefined }));
    });
    return g;
  }

  function construire(M, type, w, d, h, o) {
    o = o || {};
    var g = A.Modeles && A.Modeles.construire ? A.Modeles.construire(M, type, w, d, h, o) : null;
    if (!g) g = duCatalogue(M, type, w, d, h, o);
    if (!g) {   // inconnu : un volume à sa couleur
      g = new T.Group();
      var geo = A.pave(w / 100, d / 100, Math.max(0.01, h / 100), 0.006); geo.translate(0, 0, Math.max(0.01, h / 100) / 2);
      g.add(M.maille(A.deplier(geo), M.matiere("mat", o.couleur || "#D9C2A0"), {}));
    }
    return g;
  }

  A.Meubles = { construire: construire, duCatalogue: duCatalogue, matiereDe: matiereDe };
})();
