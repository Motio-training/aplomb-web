// Le didacticiel de l'atelier (demande de Nico du 02/01/2027) : la première fois, une petite carte montre chaque vrai bouton, à sa place.
// « Passer » l'arrête partout ; il se relance depuis l'accueil de l'atelier, « Plus » dans le dessin, et le bas d'un projet.
// Trois parties, chacune à l'ouverture de sa page : accueil, dessin, projet. Ce qui a été vu se garde avec les projets (base.didacticiel).
(function () {
  "use strict";
  // ou : ce qu'on éclaire (le premier visible) ; film : le geste montré sur la feuille ; une étape sans rien à montrer est sautée.
  var PARTIES = {
    accueil: [
      { ou: ["#ouvrirDessin"], titre: "Bienvenue dans l'atelier", texte: "Dessine ton meuble au doigt : Aplomb calcule les pièces, les achats et le montage. Tu peux passer ce tour et le revoir quand tu veux." },
      { ou: ["#modeles .carte"], titre: "Ou pars d'un modèle", texte: "Choisis un meuble tout prêt, puis change ses cotes et ses étagères." },
      { ou: ["#mes .projets a"], titre: "Tes meubles", texte: "Ils se rangent ici. Touche un meuble pour le rouvrir ; un appui long en choisit plusieurs." }
    ],
    dessin: [
      { ou: [".etapes-dessin"], titre: "Un dessin en deux temps", texte: "D'abord le contour, la forme du meuble. Ensuite l'intérieur, ses étagères et ses séparations." },
      { ou: [".toile"], film: "contour", titre: "1. Trace le contour", texte: "Fais le tour du meuble avec un doigt. Avec deux doigts, tu zoomes et tu déplaces la feuille." },
      { ou: [".toile"], film: "interieur", titre: "2. Trace l'intérieur", texte: "Un trait couché pose une étagère, un trait debout une séparation. Un meuble en L ou en U se dessine partie par partie : le fond, puis chaque aile." },
      { ou: [".vues-dessin"], titre: "Les six faces", texte: "La face suffit pour un meuble droit. Ajoute le dessus pour un meuble en L ou en U, un côté pour un décroché." },
      { ou: [".cotes-toile"], titre: "Les vraies mesures", texte: "Touche-les pour taper la largeur, la hauteur et la profondeur." },
      { ou: [".outils-dessin"], titre: "Tes outils", texte: "« Points » déplace un coin ou un trait, « Gomme » l'efface, « Tourner » fait le tour du meuble. Le reste est dans « Plus »." },
      { ou: [".aides-toile"], titre: "La grille, l'aimant, les noms", texte: "Les deux premiers aident à viser juste. « A1 » affiche ou cache le nom des angles et des arêtes." },
      { ou: ["#generer"], titre: "Et le meuble apparaît", texte: "Ce bouton le construit en 3D. Tu peux revenir au dessin autant de fois que tu veux." }
    ],
    projet: [
      { ou: ["#scene"], titre: "Ton meuble en 3D", texte: "Un doigt le fait tourner, deux doigts le rapprochent. Tire une cote pour l'agrandir, touche une pièce pour la changer." },
      { ou: [".parcours"], titre: "Quatre étapes", texte: "Dessiner, ajuster les cotes, équiper de portes et de tiroirs, puis construire, geste par geste." },
      { ou: ["#sTester"], titre: "Est-ce que ça tient ?", texte: "« Tester » charge les étagères et montre ce qui plie, avant d'acheter." },
      { ou: ["#hEnregistrer"], titre: "Garde ton travail", texte: "Enregistre tes changements ici. Juste à côté, tu partages ton meuble avec un ami." }
    ]
  };
  var ouvert = null;
  function lire() { try { var b = Atelier.charger(); return b.didacticiel && typeof b.didacticiel === "object" ? b.didacticiel : {}; } catch (e) { return {}; } }
  function noter(l, vu) { try { var b = Atelier.charger(), d = b.didacticiel && typeof b.didacticiel === "object" ? b.didacticiel : {}; l.forEach(function (k) { if (vu) d[k] = 1; else delete d[k]; }); b.didacticiel = d; Atelier.enregistrer(b); } catch (e) { } }
  function calme() { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function cible(x) { for (var i = 0; i < x.ou.length; i++) { var e = document.querySelector(x.ou[i]), r = e && !e.closest("[hidden]") && e.getBoundingClientRect(); if (r && r.width > 4 && r.height > 4) return e; } return null; }

  // Le geste, tracé par un doigt sur la feuille éclairée.
  function film(sorte, l, h) {
    var g = Math.min(l * 0.62, h * 0.62, 260), L = g, H = g * 0.8, x = (l - L) / 2, y = (h - H) / 2, tour = "M" + x + " " + y + "h" + L + "v" + H + "h" + -L + "z", e = "M" + x + " " + (y + H * 0.5) + "h" + L, s = "M" + (x + L * 0.5) + " " + y + "v" + H;
    function trait(d, debut, dure) { return '<path d="' + d + '" class="trace" pathLength="100" style="animation-delay:' + debut + "s;animation-duration:" + dure + 's"/>' + (calme() ? "" : '<circle r="11" class="doigt"><animateMotion begin="' + debut + 's" dur="' + dure + 's" path="' + d + '" fill="freeze"/><animate attributeName="opacity" begin="' + debut + 's" dur="' + dure + 's" values="0;1;1;0" keyTimes="0;0.05;0.9;1" fill="freeze"/></circle>'); }
    return '<svg viewBox="0 0 ' + l + " " + h + '" width="' + l + '" height="' + h + '" aria-hidden="true"><rect x="2" y="54" width="' + (l - 4) + '" height="' + Math.max(0, h - 56) + '" fill="#fff"/>' + (sorte === "contour" ? trait(tour, 0.5, 2.6) : '<path d="' + tour + '" class="deja"/>' + trait(e, 0.5, 1.1) + trait(s, 2, 1.1)) + "</svg>";
  }

  function lancer(nom, o) {
    o = o || {}; if (ouvert) ouvert.ranger(); var l = PARTIES[nom], i = pas(-1, 1); if (i < 0) return false;
    // L'étape d'après (ou d'avant) qui a quelque chose à montrer ; un bouton arrivé entre-temps compte.
    function pas(de, sens) { for (var k = de + sens; k >= 0 && k < l.length; k += sens) if (cible(l[k])) return k; return -1; }
    var fond = document.createElement("div"); fond.className = "didacticiel"; fond.setAttribute("role", "dialog"); fond.setAttribute("aria-modal", "true"); fond.setAttribute("aria-label", "Didacticiel");
    fond.innerHTML = '<div class="halo"></div><div class="carte-didacticiel"><small></small><h3></h3><p aria-live="polite"></p><div class="pied-didacticiel"><button type="button" class="leger" data-d="passer">Passer</button><button type="button" class="leger" data-d="avant" aria-label="Revenir à la carte d\'avant"><i class="pic-retour"></i></button><button type="button" class="plein" data-d="suite"></button></div></div>';
    var halo = fond.querySelector(".halo"), carte = fond.querySelector(".carte-didacticiel"), suite = fond.querySelector('[data-d="suite"]'), avant = fond.querySelector('[data-d="avant"]'), rendre = document.activeElement, dialogue = window.fermerDialogue;
    function placer() {
      var e = cible(l[i]); if (!e) return; var r = e.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, m = l[i].film ? 0 : 5, x0 = Math.max(3, r.left - m), y0 = Math.max(3, r.top - m), x1 = Math.min(W - 3, r.right + m), y1 = Math.min(H - 3, r.bottom + m);
      halo.style.cssText = "left:" + x0 + "px;top:" + y0 + "px;width:" + (x1 - x0) + "px;height:" + Math.max(0, y1 - y0) + "px";
      var c = carte.getBoundingClientRect(), bas = H - y1, haut = y0, y = bas >= c.height + 20 || bas >= haut ? y1 + 12 : y0 - 12 - c.height;
      // Un téléphone couché : la carte se met à côté de ce qu'elle montre, si elle y tient.
      var x = Math.max(12, Math.min(W - 12 - c.width, (x0 + x1 - c.width) / 2)); if (Math.max(bas, haut) < c.height + 20 && Math.max(x0, W - x1) >= c.width + 16) { x = W - x1 > x0 ? x1 + 8 : x0 - 8 - c.width; y = (y0 + y1 - c.height) / 2; }
      carte.style.left = x + "px"; carte.style.top = Math.max(12, Math.min(H - 12 - c.height, y)) + "px"; return [x1 - x0, y1 - y0];
    }
    function montrer() {
      var x = l[i], e = cible(x), vus = l.filter(cible); if (!e) { i = pas(i, 1); if (i < 0) finir(false); else montrer(); return; }
      if (!/fixed|sticky/.test(getComputedStyle(e).position)) { var r = e.getBoundingClientRect(); if (r.top < 40 || r.bottom > window.innerHeight - 40) e.scrollIntoView({ block: r.height > window.innerHeight * 0.6 ? "start" : "center" }); }
      fond.querySelector("small").textContent = (vus.indexOf(x) + 1) + " sur " + vus.length; fond.querySelector("h3").textContent = x.titre; fond.querySelector("p").textContent = x.texte.replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»").replace(/ ([;:?!])/g, "\u00a0$1");
      suite.textContent = pas(i, 1) < 0 ? "C'est parti" : "Suivant"; avant.hidden = pas(i, -1) < 0; halo.innerHTML = ""; var t = placer(); if (x.film && t) halo.innerHTML = film(x.film, t[0], t[1]); suite.focus({ preventScroll: true });
    }
    function ranger() { ouvert = null; window.removeEventListener("resize", bouge); window.removeEventListener("scroll", bouge, true); document.removeEventListener("keydown", clavier, true); window.fermerDialogue = dialogue || null; fond.remove(); if (rendre && rendre.focus && document.contains(rendre)) try { rendre.focus({ preventScroll: true }); } catch (e) { } }
    // Passer, c'est pour toutes les pages : rien ne revient tant qu'on ne le demande pas.
    function finir(passe) { ranger(); noter(passe ? Object.keys(PARTIES) : [nom], true); if (o.fin) o.fin(passe); }
    function bouge() { if (l[i] && l[i].film) { halo.innerHTML = ""; var t = placer(); if (t) halo.innerHTML = film(l[i].film, t[0], t[1]); } else placer(); }
    function clavier(ev) {
      if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); finir(true); return; } if (ev.key !== "Tab") return;
      var b = [].filter.call(fond.querySelectorAll("button"), function (x) { return !x.hidden; }), k = b.indexOf(document.activeElement); ev.preventDefault(); b[(k + (ev.shiftKey ? -1 : 1) + b.length) % b.length].focus();
    }
    fond.addEventListener("click", function (ev) { var b = ev.target.closest("[data-d]"); if (!b) return; var d = b.dataset.d; if (d === "passer") finir(true); else { var k = pas(i, d === "avant" ? -1 : 1); if (k >= 0) { i = k; montrer(); } else if (d === "suite") finir(false); } });
    document.body.appendChild(fond); window.addEventListener("resize", bouge); window.addEventListener("scroll", bouge, true); document.addEventListener("keydown", clavier, true);
    window.fermerDialogue = function () { finir(true); return true; };   // le bouton Retour du téléphone le ferme
    ouvert = { ranger: ranger }; montrer(); return true;
  }
  window.Didacticiel = {
    PARTIES: PARTIES,
    // La première fois seulement : rien ne se montre si cette partie a été vue ou passée.
    premiere: function (nom, o) { if (ouvert || lire()[nom]) return false; return lancer(nom, o); },
    revoir: function (nom, o) { noter(nom === "accueil" ? Object.keys(PARTIES) : [nom], false); return lancer(nom, o); },
    ouvert: function () { return !!ouvert; }
  };
})();
