// La mise en page des guides qui dépend de l'écran : les deux onglets « Le matériel à acheter » et « Les outils »,
// et les tableaux, dont les colonnes s'adaptent pour ne jamais couper un mot. Dernier script de la page.
"use strict";
(function () {
  // ------------------------------------------------------------ les deux onglets
  // Ils restent en haut de l'écran tant que leur liste défile, puis partent avec elle (guide.css, .onglets-listes).
  var titres = [].slice.call(document.querySelectorAll("h2, h3"));
  function titre(debut) { return titres.filter(function (h) { return h.textContent.trim() === debut; })[0]; }
  var achats = titre("Le matériel à acheter"), outils = titre("Les outils");
  function liste(h) { var x = h && h.nextElementSibling; while (x && !x.classList.contains("materiel") && !/^H[23]$/.test(x.tagName)) x = x.nextElementSibling; return x && x.classList.contains("materiel") ? x : null; }
  if (liste(achats) && liste(outils) && achats.parentNode === outils.parentNode) {
    var bloc = document.createElement("section"), barre = document.createElement("div");
    bloc.className = "onglets-listes"; barre.className = "barre-onglets"; barre.setAttribute("role", "tablist");
    achats.parentNode.insertBefore(bloc, achats); bloc.appendChild(barre);
    var parties = [achats, outils].map(function (h, i) {
      var fin = liste(h), panneau = document.createElement("div"), b = document.createElement("button"), x = h.nextElementSibling;
      while (x) { var suite = x === fin ? null : x.nextElementSibling; panneau.appendChild(x); x = suite; }
      panneau.id = i ? "liste-outils" : "liste-materiel"; panneau.setAttribute("role", "tabpanel"); panneau.setAttribute("aria-labelledby", panneau.id + "-onglet");
      b.type = "button"; b.id = panneau.id + "-onglet"; b.textContent = ["Matériel à acheter", "Outils"][i]; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", panneau.id);
      b.addEventListener("click", function () {
        // Onglets collés en haut : l'autre liste se lit depuis son début, pas au milieu.
        var colle = bloc.getBoundingClientRect().top < 0;
        choisir(i);
        if (colle) window.scrollTo(0, window.pageYOffset + bloc.getBoundingClientRect().top);
      });
      barre.appendChild(b); bloc.appendChild(panneau); h.remove();
      return { bouton: b, panneau: panneau };
    });
    var choisir = function (n) {
      parties.forEach(function (p, i) { p.panneau.hidden = i !== n; p.bouton.setAttribute("aria-selected", i === n ? "true" : "false"); });
    };
    choisir(0);
    // La page a raccourci : une étape demandée par le lien (#etape3) reste en haut de l'écran.
    var but = /^#etape\d+$/.test(location.hash) && document.getElementById(location.hash.slice(1));
    if (but) but.scrollIntoView();
  }

  // ------------------------------------------------------------ les tableaux
  // Les colonnes suivent le mot le plus long. Trop large quand même (petit écran, grand texte) : cases plus serrées ;
  // puis chaque ligne devient un petit bloc, ou, pour un tableau de chiffres à plus de quatre colonnes, il défile de côté.
  function adapter() {
    [].forEach.call(document.querySelectorAll("table"), function (t) {
      if (!t.offsetParent) return;
      t.classList.remove("serre", "empile", "glisse");
      var cadre = t.parentElement, marges = getComputedStyle(cadre);
      function deborde() { return t.offsetWidth > cadre.clientWidth - parseFloat(marges.paddingLeft) - parseFloat(marges.paddingRight) + 1; }
      if (!deborde()) return;
      t.classList.add("serre");
      if (!deborde()) return;
      var tetes = [].slice.call(t.rows[0].cells);
      if (tetes.length > 4) { t.classList.add("glisse"); return; }
      [].forEach.call(t.rows, function (l) { [].forEach.call(l.cells, function (c, i) { if (c.tagName === "TD" && tetes[i] && tetes[i].tagName === "TH") c.setAttribute("data-colonne", tetes[i].textContent); }); });
      t.classList.add("empile");
    });
  }
  var attente = 0, large = window.innerWidth;
  function bientot() { if (!attente) attente = setTimeout(function () { attente = 0; adapter(); }, 20); }
  adapter();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(bientot);
  // Un écran tourné, ou un tableau ajouté par la page (« Chez toi », projets sur mesure).
  window.addEventListener("resize", function () { if (window.innerWidth !== large) { large = window.innerWidth; bientot(); } });
  if (window.MutationObserver) new MutationObserver(function () { if (document.querySelector("table")) bientot(); }).observe(document.body, { childList: true, subtree: true });
})();
