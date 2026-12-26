// Une seule étape d'un guide : celle qu'on suit sur son chantier, avec le matériel à sortir pour elle.
"use strict";
// nav (chantier) : { prec: oui/non, suivant: texte du bouton ou "", annuler: oui/non } ; les gestes passent par AplombEtape.
window.seuleEtape = function (n, rappel, titreRappel, nav) {
  var titre = document.getElementById("etape" + n);
  if (!titre) return false;
  titre.style.marginTop = "0"; titre.style.borderTop = "0"; titre.style.paddingTop = "0";
  var garder = [titre], x = titre.nextElementSibling;
  while (x && x.tagName !== "H2" && !(x.tagName === "SECTION" && x.classList.contains("fin"))) { garder.push(x); x = x.nextElementSibling; }
  // On masque tout ce qui n'est pas sur le chemin de l'étape (la fenêtre 3D et les scripts restent).
  for (var el = titre; el && el !== document.body; el = el.parentElement) {
    [].forEach.call(el.parentElement.children, function (f) {
      if (f !== el && garder.indexOf(f) < 0 && !/^(SCRIPT|STYLE)$/.test(f.tagName)) f.style.display = "none";
    });
  }
  // La durée du chantier (calculée pour la surface) remplace celle de l'exemple du guide.
  var d = titre.nextElementSibling;
  if (nav && nav.duree && d && d.className === "duree") d.textContent = nav.duree;
  if (rappel && rappel.length) {
    var bloc = document.createElement("section");
    bloc.className = "chez-toi";
    var t = document.createElement("b"); t.className = "ct-titre"; t.textContent = titreRappel || "Pour cette étape"; bloc.appendChild(t);
    var ul = document.createElement("ul"); ul.className = "ct-notes";
    rappel.forEach(function (a) {
      var li = document.createElement("li"), nom = document.createElement("b"); nom.textContent = a[0]; li.appendChild(nom);
      if (a[1]) li.appendChild(document.createTextNode(" : " + a[1]));
      ul.appendChild(li);
    });
    bloc.appendChild(ul);
    titre.parentNode.insertBefore(bloc, titre.nextSibling);
  }
  if (nav && window.AplombEtape) {
    var bouton = function (texte, geste, fort, picto) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = texte;
      if (picto) { var ic = document.createElement("i"); ic.className = "pic-" + picto; b.insertBefore(document.createTextNode(" "), b.firstChild); b.insertBefore(ic, b.firstChild); }
      b.style.cssText = "display:block;width:100%;min-height:52px;margin:12px 0;border-radius:14px;font:inherit;font-weight:700;cursor:pointer;" +
        (fort ? "background:#FFC93C;color:#1A1A24;border:0" : "background:transparent;color:inherit;border:1.5px solid rgba(128,128,150,.45)");
      b.onclick = function () { window.AplombEtape[geste](); };
      return b;
    };
    // Précédente en tête de page (elle défile avec elle), suivante au bout de l'étape.
    if (nav.prec) titre.parentNode.insertBefore(bouton("Étape précédente", "prec", false, "retour"), titre);
    var fin = garder[garder.length - 1];
    var bas = document.createElement("div");
    if (nav.suivant) bas.appendChild(bouton(nav.suivant, "suivant", true));
    if (nav.annuler) bas.appendChild(bouton("Annuler « fait »", "annuler"));
    fin.parentNode.insertBefore(bas, fin.nextSibling);
  }
  window.scrollTo(0, 0);
  return true;
};
