// Toucher une image marquée data-3d (outil, matériau, schéma) l'ouvre en 3D dans une fenêtre par-dessus le guide.
// La visionneuse tourne dans un cadre (3d/schema.html, 3d/objet.html, 3d/plafond.html…) ; le bouton Retour du téléphone la ferme.
"use strict";
(function () {
  var fenetre = null, sansListe = false;
  // Les objets s'ouvrent avec le moteur réaliste (3d/objet.html) ; cette liste donne leur nom dans la bibliothèque.
  var s = document.createElement("script");
  s.src = "3d/biblio/remplace.js";
  document.head.appendChild(s);

  function ouvrir(cible, titre) {
    fermer3d();
    // Les guides nomment les objets par leur ancien nom (voir.html#objets/<nom>) : on ouvre toujours celui de la bibliothèque.
    var m = /^voir\.html#objets\/([a-z0-9_]+)$/.exec(cible), R = window.BIBLIO_REMPLACE;
    if (m && !R && !sansListe) { s.addEventListener("load", function () { ouvrir(cible, titre); }); s.addEventListener("error", function () { sansListe = true; ouvrir(cible, titre); }); return; }
    if (m) cible = "objet.html#" + ((R || {})[m[1]] || m[1]);
    fenetre = document.createElement("div");
    fenetre.className = "fenetre3d";
    fenetre.innerHTML = '<div class="cadre3d" role="dialog" aria-modal="true"><div class="tete3d"><b></b>' +
      '<button type="button"><i class=pic-fermer></i> Fermer</button></div><iframe title="Vue 3D"></iframe></div>';
    fenetre.querySelector("b").textContent = titre || "Vue 3D";
    fenetre.querySelector("iframe").src = "3d/" + cible;
    fenetre.querySelector("button").addEventListener("click", fermer3d);
    fenetre.addEventListener("click", function (e) { if (e.target === fenetre) fermer3d(); });
    document.body.appendChild(fenetre);
    document.documentElement.classList.add("avec-fenetre3d");
  }

  // Appelée aussi par l'application (bouton Retour) : vrai si une fenêtre était ouverte.
  window.fermer3d = function () {
    if (!fenetre) return false;
    fenetre.remove();
    fenetre = null;
    document.documentElement.classList.remove("avec-fenetre3d");
    return true;
  };
  var fermer3d = window.fermer3d;

  document.addEventListener("click", function (e) {
    if (e.target.closest("a")) return;   // les numéros des schémas gardent leur zoom
    var el = e.target.closest("[data-3d]");
    if (!el) return;
    e.preventDefault();
    ouvrir(el.getAttribute("data-3d"), el.getAttribute("data-titre"));
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermer3d(); });
})();
