// La page d'un projet sur mesure : les cotes à régler, puis la notice complète qui se recalcule
// (vue finie et éclatée, achats, liste de débit, plan de découpe, montage pas à pas).
// projet.html?id=<projet> pour un projet de l'utilisateur ; projet-<modèle>.html (body data-modele) pour un tutoriel.
"use strict";
(function () {
  var A = Atelier, app = document.getElementById("app");
  var slug = document.body.getAttribute("data-modele"), q = new URLSearchParams(location.search);
  var id = q.get("id") || (history.state && history.state.projet) || null, base = A.charger();
  // Le projet enregistré, et le brouillon en cours s'il y en a un (modifications pas encore enregistrées).
  base.brouillons = base.brouillons || {};
  // La page d'un modèle, sans numéro : on reprend le projet commencé et jamais enregistré, sinon c'en est un nouveau.
  var duModele = slug ? Object.keys(base.projets).filter(function (k) { return base.projets[k].modele === slug; }).sort(function (a, b) { return (base.projets[b].maj || 0) - (base.projets[a].maj || 0); }) : [];
  if (!id && slug) id = Object.keys(base.brouillons).filter(function (k) { return base.brouillons[k].modele === slug && !base.projets[k]; }).sort(function (a, b) { return (base.brouillons[b].maj || 0) - (base.brouillons[a].maj || 0); })[0] || null;
  function modeleNeuf() { var p = A.depuisModele(slug, base), b = id && base.brouillons[id]; if (p && b) { p.id = b.id; p.nom = b.nom; } return p; }
  function normal(p) { if (p && !p.layout && p.gen === "meuble") p.layout = { etageres: [], montants: [] }; return p ? A.identifier(p) : p; }   // numéros fixes des étagères, séparations et cases
  var enregistre = normal((id && base.projets[id]) || (slug ? modeleNeuf() : null));
  var brouillonTrouve = !!(id && base.brouillons[id]);
  var pr = normal(brouillonTrouve ? A.copie(base.brouillons[id]) : enregistre && A.copie(enregistre));
  var ouvert = id && base.projets[id] ? A.copie(enregistre) : null;   // tel qu'il était en ouvrant la page
  var reference = A.signature(enregistre), dejaEnregistre = !!(id && base.projets[id]);
  if (!pr) { app.innerHTML = '<p class="vide">Ce projet n\'existe plus.</p><p><a href="atelier.html">Retour à l\'atelier</a></p>'; return; }
  if (!pr.layout && pr.gen === "meuble") pr.layout = { etageres: [], montants: [] };
  var md = A.MODELES[pr.modele], R = null, mode = "fini", choix = null, annuler = [];
  var E = A.echapper;

  // Chaque changement va dans le brouillon ; le projet enregistré ne change qu'avec « Enregistrer ».
  function modifie() { return A.signature(pr) !== reference; }
  function sauver() {
    A.identifier(pr); base = A.charger(); base.brouillons = base.brouillons || {}; pr.maj = Date.now();
    if (A.signature(pr) !== reference) base.brouillons[pr.id] = pr; else delete base.brouillons[pr.id];
    if (base.projets[pr.id]) base.projets[pr.id].discussion = pr.discussion;   // la discussion se garde toujours
    majEtat(A.enregistrer(base) ? null : "Plus de place : pas gardé");
  }
  // fin n'est appelée que si le projet est vraiment enregistré ; rend vrai dans ce cas.
  function enregistrerProjet(fin) {
    base = A.charger(); base.brouillons = base.brouillons || {}; pr.maj = Date.now();
    base.projets[pr.id] = A.copie(pr); delete base.brouillons[pr.id];
    if (!A.enregistrer(base)) { majEtat("Pas enregistré"); A.pasEnregistre(); return false; }
    // La page porte maintenant le numéro du projet : la rouvrir le retrouve, au lieu d'en commencer un autre.
    if (slug && !q.get("id")) {
      q.set("id", pr.id);
      try { history.replaceState({ projet: pr.id }, "", location.pathname + "?" + q + location.hash); }
      catch (e) { try { history.replaceState({ projet: pr.id }, ""); } catch (x) { } }   // l'appli peut refuser de changer l'adresse d'un fichier
    }
    reference = A.signature(pr); dejaEnregistre = true; majEtat("Enregistré");
    A.miniature(pr, function () { if (fin) fin(); });   // l'aperçu suit le meuble enregistré
    return true;
  }
  // Une copie du projet tel qu'il est à l'écran, avec son numéro et son nom ; l'original ne bouge pas.
  function dupliquer() {
    var b = A.charger(), c = A.copie(pr); c.id = A.nouvelId(b); c.nom = A.nomLibre(b, pr.nom || (md ? md.court : "Mon meuble")); c.maj = Date.now();
    b.projets[c.id] = c; if (b.miniatures && b.miniatures[pr.id]) b.miniatures[c.id] = b.miniatures[pr.id];
    if (A.enregistrer(b)) location.href = "projet.html?id=" + encodeURIComponent(c.id); else A.pasEnregistre();
  }
  function abandonner() {
    base = A.charger(); if (base.brouillons) delete base.brouillons[pr.id]; A.enregistrer(base);
  }
  function majEtat(texte) {
    var e = document.getElementById("etat"), b = document.getElementById("hEnregistrer"), b2 = document.getElementById("enregistrer");
    if (!e) return;
    var m = modifie();
    e.textContent = texte || (m ? "Non enregistré" : dejaEnregistre ? "Enregistré" : "Pas encore enregistré");
    e.classList.toggle("modifie", m);
    // Un projet jamais enregistré s'enregistre tel quel : le bouton ne reste gris que s'il n'y a rien de nouveau à garder.
    var rien = !m && dejaEnregistre;
    if (b) b.disabled = rien; if (b2) b2.disabled = rien;
  }
  // Quitter le projet : si des modifications ne sont pas enregistrées, on demande.
  function quitter(versUrl) {
    if (!modifie()) { A.sortir(versUrl); return; }
    A.dialogue("Enregistrer ton projet ?", "Tu as modifié ce projet depuis le dernier enregistrement.", [
      { texte: "Enregistrer et quitter", style: "plein", action: function () { majEtat("Enregistrement…"); enregistrerProjet(function () { A.sortir(versUrl); }); } },
      { texte: "Quitter sans enregistrer", style: "danger", action: function () { abandonner(); A.sortir(versUrl); } },
      { texte: "Continuer mon projet", style: "leger" }
    ]);
  }
  // Appelée par l'appli au bouton Retour du téléphone : vrai si la page s'en occupe.
  window.aplombRetour = function () {
    if (window.fermerDialogue && window.fermerDialogue()) return true;
    if (window.fermer3d && window.fermer3d()) return true;
    var a = document.activeElement; if (a && a !== document.body && a.blur) a.blur();   // la cote en cours de frappe compte, même sans « Suivant »
    if (modifie()) { quitter(); return true; }
    return false;
  };
  function retenir() { annuler.push(JSON.stringify(pr)); if (annuler.length > 40) annuler.shift(); majAnnuler(); }
  // Revenir à un état gardé : les cotes reviennent, la discussion avec Nico reste entière.
  function remettre(json) { var d = pr.discussion; pr = JSON.parse(json); if (d) pr.discussion = d; else delete pr.discussion; }
  function majAnnuler() { var b = document.getElementById("annuler"); if (b) b.disabled = !annuler.length; }

  // ------------------------------------------------------------ la page
  function leTitre() { return md && (!pr.nom || pr.nom === md.court) ? md.nom : pr.nom || "Mon projet"; }
  var titre = leTitre();
  // Un modèle déjà utilisé : dire que celui-ci est nouveau, et mener aux autres.
  var autres = !dejaEnregistre ? duModele.filter(function (k) { return k !== pr.id; }) : [];
  var dejaFaits = autres.length ? '<p class="note">C\'est un nouveau projet. ' + (autres.length > 1 ? "Tu en as déjà " + autres.length + " de ce modèle : " : "Tu en as déjà un de ce modèle : ") +
    autres.map(function (k) { return '<a href="projet.html?id=' + encodeURIComponent(k) + '">' + E(base.projets[k].nom || md.court) + "</a>"; }).join(", ") + ".</p>" : "";
  var meuble = pr.gen === "meuble" || pr.gen === "dessin", num = 0;
  function n() { return "<span>" + (++num) + "</span>"; }
  // Un modèle ouvert comme tutoriel général (la roue crantée de l'appli ne l'a pas réglé) : le meuble de l'exemple, sans les réglages.
  // Un projet commencé garde les siens.
  // Sur le site, le choix se lit dans la page qui affiche ce guide (web/src/app.js, AplombReglage).
  function regle() {
    if (window.AplombLogement) return !AplombLogement.regle || AplombLogement.regle() !== false;
    try { return window.parent === window || !window.parent.AplombReglage || window.parent.AplombReglage.lire(slug); } catch (e) { return true; }
  }
  var general = !!(slug && !id) && !regle();
  function reglage(html) { return general ? '<div class="reglages" hidden>' + html + "</div>" : html; }
  function nr() { return general ? "" : n(); }   // une partie cachée ne prend pas de numéro
  app.innerHTML =
    '<div class="barre-projet"><button type="button" class="leger retour" id="hRetour" aria-label="Retour"><i class=pic-retour></i></button>' +
    '<span class="etat" id="etat"></span><button type="button" class="plein" id="hEnregistrer">Enregistrer</button></div>' +
    '<header><h1>' + E(titre) + '</h1><p>' + E(md ? md.resume : "Ton projet dessiné à la main, à tes cotes.") + '</p></header>' +
    dejaFaits + '<p class="gratuit">Gratuit et sans connexion : tout se calcule dans ton téléphone.</p>' +
    '<div class="vue"><canvas id="vue"></canvas><div class="vue-boutons"><button type="button" data-mode="fini" class="actif">Fini</button>' +
    '<button type="button" data-mode="eclate">Éclaté</button><button type="button" id="b3d" class="plein">3D réaliste</button></div></div>' +
    '<p class="note aide-vue">Fais tourner le meuble au doigt.' + (general ? "" : " Touche une pièce pour changer sa taille, sa matière ou ses angles.") + "</p>" +
    (meuble && !general ? '<p class="raccourcis"><a class="bouton leger" href="#sectionFormes">Côté et dessus <i class=pic-fleche-bas></i></a><a class="bouton leger" href="#sectionFace">Portes et tiroirs <i class=pic-fleche-bas></i></a><a class="bouton leger" href="#sectionAssemblage">Assemblage <i class=pic-fleche-bas></i></a><a class="bouton leger" href="#sectionPercage">Plans de perçage <i class=pic-fleche-bas></i></a></p>' : "") +
    '<div id="piece"></div>' + (md ? "" : '<div id="chat"></div>') +
    '<div class="chiffres" id="chiffres"></div><div id="alertes"></div>' +
    reglage('<h2>' + nr() + 'Tes cotes</h2><div class="panneau-cotes"><div id="champs"></div>' + (meuble ? "" : '<div id="face"></div>') +
    '<div class="actions-cotes"><button type="button" id="annuler" class="leger" disabled><i class=pic-annuler></i> Annuler</button>' +
    '<button type="button" id="retablir" class="leger" style="display:none">Remettre les pièces retirées</button>' +
    (pr.gen === "meuble" || pr.gen === "dessin" ? '<a class="bouton leger" id="redessiner" href="atelier.html?dessin=1&id=' + encodeURIComponent(pr.id) + '"><i class=pic-crayon></i> Redessiner à la main</a>' : "") +
    (md ? '<button type="button" id="defaut" class="leger">Cotes de départ</button>' : "") + '</div></div>' +
    (meuble ? '<h2 id="sectionFormes">' + nr() + 'Vues de côté et de dessus</h2><div class="panneau-cotes"><div id="formes"></div></div>' : "") +
    (meuble ? '<h2 id="sectionFace">' + nr() + 'Portes, tiroirs et étagères</h2><div class="panneau-cotes"><div id="face"></div></div>' +
      '<h2 id="sectionAssemblage">' + nr() + 'Assembler les pièces</h2><div id="assemblage"></div>' : "")) +
    '<h2>' + n() + 'Ce qu\'il faut acheter</h2><div id="achats"></div>' +
    '<div id="restes"></div>' +
    '<h2>' + n() + 'Les pièces à couper</h2><div id="debit"></div>' +
    '<h3>Plan de découpe</h3><p class="note">Coupes droites de bout en bout : tu peux les faire faire en magasin en donnant ce plan. Trait de scie compté : 4 mm.</p><div id="plans"></div><p><button type="button" id="pdfDecoupe" class="leger">Imprimer ou garder en PDF</button></p>' +
    (meuble ? '<h2 id="sectionPercage">' + n() + 'Plans de perçage</h2><p class="note">Chaque pièce percée, vue depuis la face à percer. Les cotes partent du coin marqué d\'un point jaune : ← depuis le chant de gauche, ↓ depuis le chant du bas, en millimètres. Rond noir : de part en part ; rond blanc : profondeur indiquée ; trait bleu : rainure de lamelle ; trait rouge : poche de vis biaise.</p><div id="percages"></div>' : "") +
    '<h2>' + n() + 'Les outils</h2><div id="outils"></div>' +
    '<h2>' + n() + 'Le montage, étape par étape</h2><aside class="attention" id="securite"></aside><div id="etapes"></div>' +
    '<h2>C\'est réussi si</h2><p id="controle"></p>' +
    '<div class="pied-projet"><button type="button" id="enregistrer" class="plein">Enregistrer le projet</button>' +
    '<button type="button" id="chantier" class="leger">Créer mon chantier avec cette liste</button>' +
    '<button type="button" id="dupliquer" class="leger">Dupliquer ce projet</button>' +
    '<a class="bouton leger" href="atelier.html">Tous mes projets</a></div>';

  var vue = document.getElementById("vue");
  app.querySelectorAll("[data-mode]").forEach(function (b) {
    b.addEventListener("click", function () {
      mode = b.getAttribute("data-mode");
      app.querySelectorAll("[data-mode]").forEach(function (x) { x.classList.toggle("actif", x === b); });
      dessinerVue();
    });
  });
  document.getElementById("annuler").addEventListener("click", function () {
    if (!annuler.length) return;
    remettre(annuler.pop()); choix = null; sauver(); champs(); tout(); majAnnuler();
  });
  var bd = document.getElementById("defaut");
  if (bd) bd.addEventListener("click", function () { retenir(); var n = A.depuisModele(pr.modele); n.id = pr.id; n.nom = pr.nom; pr = n; choix = null; sauver(); champs(); tout(); });
  document.getElementById("chantier").addEventListener("click", creerChantier);
  document.getElementById("dupliquer").addEventListener("click", dupliquer);
  // L'impression d'Android (Pdf.kt) : la liste des pièces et le plan de découpe, à donner au magasin.
  if (!window.AplombImpression) document.getElementById("pdfDecoupe").style.display = "none";
  else document.getElementById("pdfDecoupe").addEventListener("click", function () {
    // Un dessin fait dans la page (canvas) ne se recopie pas : on l'envoie en image, sur fond blanc même en sombre.
    var vue = document.getElementById("eclate"), image = document.createElement("canvas"), c = image.getContext("2d");
    image.width = vue.width; image.height = vue.height; c.fillStyle = "#fff"; c.fillRect(0, 0, image.width, image.height); c.drawImage(vue, 0, 0);
    window.AplombImpression.imprimer("Plan de découpe, " + pr.nom, "<h1>" + E(pr.nom) + "</h1><h2>Les pièces à couper</h2>" +
      '<p style="text-align:center"><img alt="Le meuble éclaté, chaque pièce avec son repère" style="max-width:100%;max-height:9cm" src="' + image.toDataURL("image/png") + '"></p>' + document.getElementById("debit").innerHTML.replace(/<canvas[^>]*><\/canvas>/g, "") +
      '<h2>Plan de découpe</h2><p class="note">Coupes droites de bout en bout. Trait de scie compté : 4 mm.</p>' + document.getElementById("plans").innerHTML);
  });
  document.getElementById("retablir").addEventListener("click", function () {
    retenir(); Object.keys(pr.retouches || {}).forEach(function (k) { delete pr.retouches[k].suppr; }); sauver(); tout();
  });
  // Le pont qui crée le chantier : l'appli Android (dans la page), ou le site (la page parente qui affiche le guide).
  var pont = window.AplombAtelier && window.AplombAtelier.chantier ? window.AplombAtelier : (function () { try { return window.parent !== window && window.parent.AplombAtelier && window.parent.AplombAtelier.chantier ? window.parent.AplombAtelier : null; } catch (e) { return null; } })();
  if (!pont) document.getElementById("chantier").style.display = "none";
  // Un chantier existe déjà pour ce projet : le bouton le met à jour au lieu d'en créer un deuxième.
  function majBoutonChantier() {
    var c = null; try { c = pont && pont.chantierDe ? pont.chantierDe(pr.id) : null; } catch (e) { }
    if (c) document.getElementById("chantier").textContent = "Mettre à jour mon chantier";
  }
  majBoutonChantier();
  document.getElementById("hEnregistrer").addEventListener("click", function () { enregistrerProjet(); });
  document.getElementById("enregistrer").addEventListener("click", function () { enregistrerProjet(); });
  document.getElementById("hRetour").addEventListener("click", function () { quitter(); });
  // Les liens de la page (tous mes projets, redessiner) passent aussi par la question.
  app.addEventListener("click", function (ev) {
    var a = ev.target.closest("a[href]"); if (!a || a.getAttribute("href").charAt(0) === "#" || !modifie()) return;
    ev.preventDefault(); quitter(a.getAttribute("href"));
  }, true);
  majEtat(brouillonTrouve ? "Brouillon retrouvé, non enregistré" : null);

  // ------------------------------------------------------------ les réglages
  var horsLimite = null;   // la dernière cote tapée hors limites : { k, texte }, dite sous son champ
  function champs() {
    var c = document.getElementById("champs"), p = pr.params, h = "";
    h += '<div class="ligne"><label>Nom du projet</label><input type="text" data-nom value="' + E(pr.nom || "") + '"></div>';
    (A.CHAMPS[pr.gen] || []).forEach(function (f) {
      if (f.si && !f.si(p)) return;
      if (f.oui) { h += '<label class="case"><input type="checkbox" data-k="' + f.k + '"' + (p[f.k] ? " checked" : "") + '> ' + E(f.nom) + '</label>'; return; }
      h += '<div class="ligne"><label>' + E(f.nom) + (f.note ? '<small>' + E(f.note) + '</small>' : "") + '</label>';
      if (f.choix) {
        h += '<select data-k="' + f.k + '">' + f.choix.map(function (o) {
          var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : A.MAT[o].court;
          return '<option value="' + v + '"' + (p[f.k] === v ? " selected" : "") + '>' + E(t) + '</option>';
        }).join("") + '</select>';
      } else {
        var v = f.cm ? p[f.k] / 10 : p[f.k];
        h += '<input type="number" inputmode="decimal" data-k="' + f.k + '" value="' + v + '" step="' + (f.cm ? 0.5 : 1) + '"><span class="unite">' + (f.cm ? "cm" : f.unite || "") + '</span>';
      }
      h += '</div>';
      if (horsLimite && horsLimite.k === f.k) h += '<p class="note limite" role="status">' + E(horsLimite.texte.charAt(0).toUpperCase() + horsLimite.texte.slice(1)) + ". La cote est ramenée à cette limite.</p>";
    });
    c.innerHTML = h; horsLimite = null;
    c.querySelectorAll("[data-k]").forEach(function (el) {
      el.addEventListener("change", function () {
        var k = el.getAttribute("data-k"), f = A.CHAMPS[pr.gen].filter(function (x) { return x.k === k; })[0];
        retenir(); horsLimite = null;
        if (f.oui) p[k] = el.checked;
        else if (f.choix) p[k] = el.value;
        else {
          var v = parseFloat(String(el.value).replace(",", "."));
          if (isNaN(v)) { champs(); return; }
          v = f.cm ? Math.round(v * 10) : f.entier ? Math.round(v) : v;
          p[k] = Math.max(f.min, Math.min(f.max, v));
          horsLimite = A.limite(f, v) ? { k: k, texte: A.limite(f, v) } : null;
        }
        sauver(); champs(); tout();
      });
    });
    var nom = c.querySelector("[data-nom]");
    if (nom) nom.addEventListener("change", function () { pr.nom = nom.value.trim() || (md ? md.court : "Mon meuble"); nom.value = pr.nom; app.querySelector("header h1").textContent = leTitre(); sauver(); });
  }

  // ------------------------------------------------------------ la façade du meuble (cases, étagères, séparations)
  function zf(f) { var p = pr.params, e = A.MAT[p.mat].ep, s = A.socleDe(p); return s + e / 2 + f * (p.H - s - e); }
  function fz(z) { var p = pr.params, e = A.MAT[p.mat].ep, s = A.socleDe(p); return (z - s - e / 2) / (p.H - s - e); }
  function rattacher() {
    var lay = pr.layout;
    lay.montants.forEach(function (m) {
      var ys = lay.etageres.filter(function (t) { return t.x0 <= m.x + 1e-3 && t.x1 >= m.x - 1e-3; }).map(function (t) { return t.y; });
      var bas = 0, haut = 1;
      ys.forEach(function (y) { if (y <= m.y0 + 1e-3 && y > bas) bas = y; if (y >= m.y1 - 1e-3 && y < haut) haut = y; });
      m.y0 = bas; m.y1 = haut;
    });
    lay.etageres.forEach(function (t) {
      var xs = lay.montants.filter(function (m) { return m.y0 <= t.y + 1e-3 && m.y1 >= t.y - 1e-3; }).map(function (m) { return m.x; });
      var g = 0, d = 1;
      xs.forEach(function (x) { if (x <= t.x0 + 1e-3 && x > g) g = x; if (x >= t.x1 - 1e-3 && x < d) d = x; });
      t.x0 = g; t.x1 = d;
    });
  }
  var caseChoisie = -1;
  function faceDessin(bloc) {
    if (!R || !R.cases) { bloc.innerHTML = ""; return; }
    var L = pr.params.L, H = pr.params.H, pad = Math.max(L, H) * 0.05, Y = function (z) { return H - z; };
    var h = '<p class="note">Les compartiments, vus de face. Touche une case pour y mettre une porte ou des tiroirs.</p>' +
      '<svg id="facesvg" role="group" aria-label="Le meuble vu de face" viewBox="' + (-pad) + " " + (-pad) + " " + (L + 2 * pad) + " " + (H + 2 * pad) + '" xmlns="http://www.w3.org/2000/svg">';
    R.cases.forEach(function (c, i) {
      var t = c.type, on = i === caseChoisie;
      h += '<rect data-case="' + i + '" x="' + c.x0 + '" y="' + Y(c.z1) + '" width="' + (c.x1 - c.x0) + '" height="' + (c.z1 - c.z0) + '" fill="' + (on ? "#FFE08A" : t === "porte" ? "#FFF4D1" : t === "tiroirs" ? "#EEF0F5" : "#FFFFFF") + '"/>';
      if (t === "porte") h += dessinPorte(c.x0, c.x1, c.z0, c.z1, A.optionsPorte(celluleDessin(c), c.x1 - c.x0), Y, Math.max(L, H));
      else if (t !== "ouvert") h += '<text x="' + (c.x0 + c.x1) / 2 + '" y="' + (Y((c.z0 + c.z1) / 2) + Math.max(L, H) * 0.015) + '" font-size="' + Math.max(L, H) * 0.04 + '" text-anchor="middle" fill="#5E6058" pointer-events="none">Tiroirs</text>';
    });
    (R.obstacles || []).forEach(function (o) { h += '<polygon points="' + o.poly.map(function (q) { return q[0] + "," + Y(q[1]); }).join(" ") + '" fill="#5E6058" pointer-events="none"/>'; });
    h += "</svg>";
    var c = R.cases[caseChoisie];
    if (c) h += '<div class="choix-titre">Cette case : ' + A.cm(c.x1 - c.x0) + " × " + A.cm(c.z1 - c.z0) + (c.rect ? "" : " (pas rectangulaire : elle reste ouverte)") + '</div><div class="actions-face">' +
      [["ouvert", "Ouverte"], ["porte", "Porte"], ["tiroirs", "Tiroirs"]].map(function (o) { return '<button type="button" data-type="' + o[0] + '" class="' + (c.type === o[0] ? "noir" : "leger") + '"' + (o[0] !== "ouvert" && !c.rect ? " disabled" : "") + ">" + o[1] + "</button>"; }).join("") + "</div>" +
      (c.type === "porte" ? '<div id="optPorte"></div>' : "");
    bloc.innerHTML = h;
    if (c && c.type === "porte") panneauPorte(document.getElementById("optPorte"), celluleDessin(c), c.x1 - c.x0, function () { faceDessin(bloc); });
    bloc.querySelectorAll("[data-case]").forEach(function (r) { r.addEventListener("click", function () { var i = +r.getAttribute("data-case"); caseChoisie = caseChoisie === i ? -1 : i; faceDessin(bloc); }); });
    bloc.querySelectorAll("[data-type]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.getAttribute("data-type"), cs = R.cases[caseChoisie]; if (!cs) return;
        retenir();
        var dans = function (pt) { var x = pt.x * L, z = pt.y * H; return x > cs.x0 && x < cs.x1 && z > cs.z0 && z < cs.z1; };
        pr.cellules = (pr.cellules || []).filter(function (pt) { return !dans(pt); });
        // Le point est posé dans une partie libre de la case (son centre peut tomber sur une étagère qui la traverse).
        if (t !== "ouvert") pr.cellules.push({ x: (cs.x0 + 15) / L, y: (cs.z0 + 15) / H, type: t });
        sauver(); tout();
      });
    });
  }
  function face() {
    var bloc = document.getElementById("face");
    if (pr.gen === "dessin") { faceDessin(bloc); return; }
    if (pr.gen !== "meuble") { bloc.innerHTML = ""; return; }
    var p = pr.params, L = p.L, H = p.H, e = A.MAT[p.mat].ep, s = A.socleDe(p), lay = pr.layout, pad = Math.max(L, H) * 0.09;
    var Y = function (z) { return H - z; };
    var h = '<p class="note">La face du meuble. Touche une case pour y mettre une porte ou des tiroirs, ou la couper en deux. Fais glisser une étagère ou une séparation.</p>';
    h += '<svg id="facesvg" role="group" aria-label="Le meuble vu de face" viewBox="' + (-pad) + ' ' + (-pad * 0.7) + ' ' + (L + pad * 2) + ' ' + (H + pad * 1.4) + '" xmlns="http://www.w3.org/2000/svg">';
    var cs = A.cases(lay), gros = A.cases(lay, true);
    function bornes(c) { return [c.x0 <= 0.001 ? e : c.x0 * L + e / 2, c.x1 >= 0.999 ? L - e : c.x1 * L - e / 2, c.y0 <= 0.001 ? s + e : zf(c.y0) + e / 2, c.y1 >= 0.999 ? H - e : zf(c.y1) - e / 2]; }
    // Les cases fines se touchent (couper, choisir) ; la couleur vient du compartiment (une porte couvre aussi les étagères libres).
    cs.forEach(function (c, i) {
      var b = bornes(c), g = grosseDe(c), t = A.typeCase(pr, g), sel = choix && choix.c === i;
      h += '<rect data-c="' + i + '" x="' + b[0] + '" y="' + Y(b[3]) + '" width="' + Math.max(1, b[1] - b[0]) + '" height="' + Math.max(1, b[3] - b[2]) + '" fill="' + (sel ? "#FFE7A3" : t === "porte" ? "#FFF4D1" : t === "tiroirs" ? "#EEF0F5" : "#FFFFFF") + '"/>';
    });
    gros.forEach(function (c) {
      var b = bornes(c), x0 = b[0], x1 = b[1], z0 = b[2], z1 = b[3], t = A.typeCase(pr, c);
      if (t === "porte") {
        h += dessinPorte(x0, x1, z0, z1, A.optionsPorte(A.celluleDe(pr, c), x1 - x0), Y, Math.max(L, H));
      } else if (t === "tiroirs") {
        var nt = Math.max(1, Math.min(4, Math.round((z1 - z0) / 200))), ht = (z1 - z0) / nt;
        for (var k = 0; k < nt; k++) {
          var zm = z0 + ht * (k + 0.5);
          if (k) h += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(z0 + ht * k) + '" y2="' + Y(z0 + ht * k) + '" stroke="#9EA3B3" stroke-width="' + Math.max(L, H) * 0.004 + '" pointer-events="none"/>';
          h += '<line x1="' + ((x0 + x1) / 2 - 50) + '" x2="' + ((x0 + x1) / 2 + 50) + '" y1="' + Y(zm) + '" y2="' + Y(zm) + '" stroke="#16182B" stroke-width="' + Math.max(L, H) * 0.008 + '" stroke-linecap="round" pointer-events="none"/>';
        }
      }
    });
    // Caisson.
    var noir = "#474A5C";
    h += '<rect x="0" y="' + Y(H) + '" width="' + e + '" height="' + H + '" fill="' + noir + '"/><rect x="' + (L - e) + '" y="' + Y(H) + '" width="' + e + '" height="' + H + '" fill="' + noir + '"/>';
    h += '<rect x="' + e + '" y="' + Y(H) + '" width="' + (L - 2 * e) + '" height="' + e + '" fill="' + noir + '"/><rect x="' + e + '" y="' + Y(s + e) + '" width="' + (L - 2 * e) + '" height="' + e + '" fill="' + noir + '"/>';
    if (s >= 30) h += '<rect x="' + e + '" y="' + Y(s) + '" width="' + (L - 2 * e) + '" height="' + s + '" fill="#9EA3B3"/>';
    var prise = Math.max(L, H) * 0.06;
    lay.montants.forEach(function (m, i) {
      var z0 = m.y0 <= 0.001 ? s + e : zf(m.y0) + e / 2, z1 = m.y1 >= 0.999 ? H - e : zf(m.y1) - e / 2, sel = choix && choix.m === i;
      h += '<rect x="' + (m.x * L - e / 2) + '" y="' + Y(z1) + '" width="' + e + '" height="' + (z1 - z0) + '" fill="' + (sel ? "#E8A400" : noir) + '"/>';
      h += '<rect data-m="' + i + '" x="' + (m.x * L - prise / 2) + '" y="' + Y(z1) + '" width="' + prise + '" height="' + (z1 - z0) + '" fill="transparent" style="cursor:ew-resize"/>';
    });
    lay.etageres.forEach(function (t, i) {
      var xa = t.x0 <= 0.001 ? e : t.x0 * L + e / 2, xb = t.x1 >= 0.999 ? L - e : t.x1 * L - e / 2, z = zf(t.y), sel = choix && choix.t === i;
      // Une étagère dans un compartiment à tiroirs n'est pas fabriquée : on la montre pâle.
      var cache = gros.some(function (c) { return A.typeCase(pr, c) === "tiroirs" && t.y > c.y0 + 1e-3 && t.y < c.y1 - 1e-3 && t.x0 < c.x1 - 1e-3 && t.x1 > c.x0 + 1e-3; });
      h += '<rect x="' + xa + '" y="' + Y(z + e / 2) + '" width="' + (xb - xa) + '" height="' + e + '" fill="' + (sel ? "#E8A400" : noir) + '"' + (cache ? ' opacity=".25"' : "") + '/>';
      h += '<rect data-t="' + i + '" x="' + xa + '" y="' + Y(z + prise / 2) + '" width="' + (xb - xa) + '" height="' + prise + '" fill="transparent" style="cursor:ns-resize"/>';
    });
    // Cotes : largeur en haut, hauteur à gauche, hauteur de chaque étagère à droite.
    var fs = Math.max(L, H) * 0.045;
    h += '<g font-size="' + fs + '" font-weight="700" fill="#16182B" font-family="system-ui, sans-serif">';
    h += '<text x="' + L / 2 + '" y="' + (-fs * 0.6) + '" text-anchor="middle">' + A.cm(L) + '</text>';
    h += '<text transform="translate(' + (-fs * 0.5) + ' ' + H / 2 + ') rotate(-90)" text-anchor="middle">' + A.cm(H) + '</text>';
    lay.etageres.forEach(function (t) { if (t.x1 >= 0.999) h += '<text x="' + (L + fs * 0.3) + '" y="' + (Y(zf(t.y) + e / 2) + fs * 0.35) + '" font-size="' + fs * 0.75 + '" font-weight="600" fill="#474A5C">' + A.fmt((zf(t.y) + e / 2) / 10, 0) + '</text>'; });
    h += '</g></svg><div id="choix"></div>';
    bloc.innerHTML = h;
    panneauChoix();
    brancherFace();
  }
  // La cellule (réglages) d'une case du meuble dessiné.
  function celluleDessin(c) {
    var L = pr.params.L, H = pr.params.H, r = null;
    (pr.cellules || []).forEach(function (pt) { var x = pt.x * L, z = pt.y * H; if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) r = pt; });
    return r;
  }
  // La porte dessinée sur la face : vantaux, côté des charnières (petits traits), poignée, sens de glisse.
  function dessinPorte(x0, x1, z0, z1, op, Y, T) {
    var h = "", ep = T * 0.004, ept = T * 0.008, W = x1 - x0, mz = (z0 + z1) / 2;
    function cadre(xa, xb, za, zb, dec) { return '<rect x="' + (xa + 6 + dec) + '" y="' + (Y(zb) + 6 + dec) + '" width="' + Math.max(1, xb - xa - 12) + '" height="' + Math.max(1, zb - za - 12) + '" fill="none" stroke="#C9A43A" stroke-width="' + ep + '" pointer-events="none"/>'; }
    function barre(x, za, zb) { return '<line x1="' + x + '" x2="' + x + '" y1="' + Y(za) + '" y2="' + Y(zb) + '" stroke="#16182B" stroke-width="' + ept + '" stroke-linecap="round" pointer-events="none"/>'; }
    // Double flèche des portes coulissantes : deux chevrons dessinés, de part et d'autre du centre.
    function fleches(cx, cy, t) {
      var a = t * 0.55, e = t * 0.35;
      return '<path d="M' + (cx - e) + ' ' + cy + ' h' + (-a * 2) + ' m' + a * 0.7 + ' ' + (-a * 0.6) + ' l' + (-a * 0.7) + ' ' + a * 0.6 + ' l' + a * 0.7 + ' ' + a * 0.6 +
        ' M' + (cx + e) + ' ' + cy + ' h' + a * 2 + ' m' + (-a * 0.7) + ' ' + (-a * 0.6) + ' l' + a * 0.7 + ' ' + a * 0.6 + ' l' + (-a * 0.7) + ' ' + a * 0.6 +
        '" fill="none" stroke="#8A6A10" stroke-width="' + t * 0.09 + '" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>';
    }
    function poignee(x, z, horiz) {
      if (op.poignee === "poussoir") return '<circle cx="' + x + '" cy="' + Y(z) + '" r="' + T * 0.008 + '" fill="none" stroke="#16182B" stroke-width="' + ep + '" stroke-dasharray="' + ep * 2 + '" pointer-events="none"/>';
      if (op.poignee === "bouton") return '<circle cx="' + x + '" cy="' + Y(z) + '" r="' + T * 0.01 + '" fill="#16182B" pointer-events="none"/>';
      if (op.poignee === "cuvette") return '<circle cx="' + x + '" cy="' + Y(z) + '" r="' + T * 0.014 + '" fill="none" stroke="#16182B" stroke-width="' + ept * 0.7 + '" pointer-events="none"/>';
      return horiz ? '<line x1="' + (x - 64) + '" x2="' + (x + 64) + '" y1="' + Y(z) + '" y2="' + Y(z) + '" stroke="#16182B" stroke-width="' + ept + '" stroke-linecap="round" pointer-events="none"/>' : barre(x, z - 64, z + 64);
    }
    function charn(x, za, zb) { var r = ""; [za + 100, zb - 100].forEach(function (z) { r += '<line x1="' + x + '" x2="' + x + '" y1="' + Y(z + 30) + '" y2="' + Y(z - 30) + '" stroke="#8A6A10" stroke-width="' + ept * 1.3 + '" pointer-events="none"/>'; }); return r; }
    if (op.sorte === "coulissante") {
      var nv = W > 1600 ? 3 : 2, lw = W / nv;
      for (var i = 0; i < nv; i++) {
        var xa = x0 + i * lw;
        h += cadre(xa, xa + lw, z0, z1, (i % 2) * ep * 2) + poignee(i === 0 ? xa + 45 : xa + lw - 45, mz);
      }
      h += fleches((x0 + x1) / 2, Y(z0 + (z1 - z0) * 0.18), T * 0.05);
    } else if (op.sorte === "abattante") {
      h += cadre(x0, x1, z0, z1, 0) + poignee((x0 + x1) / 2, z1 - 40, true);
      [x0 + 100, x1 - 100].forEach(function (x) { h += '<line x1="' + (x - 30) + '" x2="' + (x + 30) + '" y1="' + Y(z0 + 6) + '" y2="' + Y(z0 + 6) + '" stroke="#8A6A10" stroke-width="' + ept * 1.3 + '" pointer-events="none"/>'; });
    } else if (op.sorte === "double" && W >= 260) {
      var w2 = W / 2;
      h += cadre(x0, x0 + w2, z0, z1, 0) + cadre(x0 + w2, x1, z0, z1, 0) + charn(x0 + 8, z0, z1) + charn(x1 - 8, z0, z1);
      h += poignee(x0 + w2 - 40, Math.min(z1 - 100, Math.max(z0 + 100, 1000))) + poignee(x0 + w2 + 40, Math.min(z1 - 100, Math.max(z0 + 100, 1000)));
    } else {
      var g = op.sens !== "droite";
      h += cadre(x0, x1, z0, z1, 0) + charn(g ? x0 + 8 : x1 - 8, z0, z1) + poignee(g ? x1 - 40 : x0 + 40, Math.min(z1 - 100, Math.max(z0 + 100, 1000)));
    }
    return h;
  }
  // Les réglages d'une porte : sorte, sens, poignée, charnières, matière et teinte, jeu.
  function panneauPorte(bloc, cel, W, apres) {
    if (!bloc || !cel) return;
    var op = A.optionsPorte(cel, W), P = cel.porte || {};
    function rangee(titre, cle, liste, val, aide) {
      return '<div class="opt-porte"><span class="note">' + titre + '</span><div class="actions-face">' + liste.map(function (o) {
        return '<button type="button" data-opt="' + cle + '" data-val="' + o[0] + '" class="' + (val === o[0] ? "noir" : "leger") + '"' + (o[2] ? " disabled" : "") + '>' + E(o[1]) + '</button>';
      }).join("") + "</div>" + (aide ? '<p class="note">' + aide + "</p>" : "") + "</div>";
    }
    var h = '<div class="reglages-porte"><b>Réglages de la porte</b>';
    h += rangee("Type", "sorte", A.SORTES_PORTE.map(function (s) { return [s[0], s[1], s[0] === "double" && W < 260]; }), op.sorte,
      { simple: "Un seul battant, qui tourne sur ses charnières.", double: "Deux battants qui s'ouvrent au milieu : pratique au-delà de 60 cm.", coulissante: "Les vantaux glissent sur des rails : rien ne dépasse quand c'est ouvert.", abattante: "La porte s'ouvre vers le bas, retenue par des compas : bureau, secrétaire, bar." }[op.sorte]);
    if (op.sorte === "simple") h += rangee("Charnières à", "sens", [["gauche", "Gauche"], ["droite", "Droite"]], op.sens, "La porte s'ouvre en tournant autour de ce côté.");
    var pg = Object.keys(A.POIGNEES).map(function (k) { return [k, A.POIGNEES[k].court, op.sorte === "coulissante" && k !== "cuvette"]; });
    h += rangee("Poignée", "poignee", pg, op.poignee, op.sorte === "coulissante" ? "Des portes qui se croisent : seules les cuvettes encastrées passent." : op.poignee === "poussoir" ? "On appuie sur la porte pour l'ouvrir : charnières sans ressort." : "");
    if (op.sorte !== "coulissante" && op.sorte !== "abattante") h += rangee("Charnières", "charn", Object.keys(A.CHARNIERES).map(function (k) { return [k, A.CHARNIERES[k]]; }), op.charn,
      op.charn === "visible" ? "Charnières à lames vissées : simples à poser, elles se voient de l'extérieur." : op.charn === "amortie" ? "La porte se ferme doucement, sans claquer." : "Elles ne se voient pas porte fermée et se règlent dans trois directions.");
    var mats = [["", "Comme le meuble"]].concat((A.PANNEAUX || []).filter(function (k) { return A.MAT[k] && A.MAT[k].type === "panneau" && k !== "hdf3"; }).map(function (k) { return [k, A.MAT[k].court]; }));
    h += '<div class="opt-porte"><span class="note">Matière</span><select data-opt="mat">' + mats.map(function (m) { return '<option value="' + m[0] + '"' + (op.mat === m[0] ? " selected" : "") + ">" + E(m[1]) + "</option>"; }).join("") + "</select></div>";
    h += '<div class="teintes"><span class="note">Teinte</span><button type="button" data-opt="teinte" data-val="" class="' + (op.teinte ? "leger" : "actif") + '">Naturelle</button>' +
      A.TEINTES.map(function (t) { return '<button type="button" data-opt="teinte" data-val="' + t[0] + '" aria-label="' + E(t[1]) + '" class="pastille-teinte' + (op.teinte === t[0] ? " actif" : "") + '" style="background:' + t[0] + '"></button>'; }).join("") + "</div>";
    h += "</div>";
    bloc.innerHTML = h;
    function changer(k, v) { retenir(); cel.porte = Object.assign({}, cel.porte || {}, (function () { var o = {}; o[k] = v; return o; })()); sauver(); tout(true); apres(); }
    bloc.querySelectorAll("button[data-opt]").forEach(function (b) { b.addEventListener("click", function () { changer(b.getAttribute("data-opt"), b.getAttribute("data-val")); }); });
    bloc.querySelectorAll("select[data-opt]").forEach(function (s2) { s2.addEventListener("change", function () { changer(s2.getAttribute("data-opt"), s2.value); }); });
  }
  // ------------------------------------------------------------ vues de côté et de dessus
  // Le côté (pr.profil) et le dessus (pr.dessus) : modèles tout faits, points à faire glisser, cotes à la main.
  var vueForme = "cote", pointChoisi = -1;
  function vuesFormes() {
    var bloc = document.getElementById("formes"); if (!bloc) return;
    var P = pr.params.P, L = pr.params.L, H = pr.params.H, cote = vueForme === "cote";
    var cle = cote ? "profil" : "dessus", pts = pr[cle] ? pr[cle].map(function (q) { return q.slice(); }) : null;
    var modeles = cote ? A.FORMES_COTE : A.FORMES_DESSUS;
    var W = cote ? P : L, Ht = cote ? H : P;   // la vue, en mm
    var forme = pts || (cote ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]]);
    function bloque(q) { return cote ? q[0] > 0.99 && (q[1] < 0.01 || q[1] > 0.99) : q[1] > 0.99 && (q[0] < 0.01 || q[0] > 0.99); }
    function sx(q) { return q[0] * W; }
    function sy(q) { return cote ? (1 - q[1]) * Ht : (1 - q[1]) * Ht; }
    var h = '<div class="vues-onglets"><button type="button" data-vue="cote" class="' + (cote ? "noir" : "leger") + '">Vue de côté</button><button type="button" data-vue="dessus" class="' + (cote ? "leger" : "noir") + '">Vue de dessus</button></div>';
    h += '<p class="note">' + (cote ? "Le meuble vu du côté droit : l'avant à gauche, le mur à droite. Change la profondeur selon la hauteur : avant incliné, décroché, avancée." : "Le meuble vu d'en haut : le mur en haut, l'avant en bas. Change la profondeur selon la largeur : compartiment moins profond, pans coupés, avant en arc.") +
      " Sans forme, le meuble a la même profondeur partout.</p>";
    var actuel = modeles.filter(function (m) { return JSON.stringify(m[2]) === JSON.stringify(pts); })[0];
    h += '<div class="actions-face">' + modeles.map(function (m) { return '<button type="button" data-modele="' + m[0] + '" class="' + (actuel && actuel[0] === m[0] ? "noir" : "leger") + '">' + E(m[1]) + "</button>"; }).join("") + "</div>";
    // Le dessin, avec les panneaux de la vue de face en pointillés (vues synchronisées).
    var pad = Math.max(W, Ht) * 0.12, fs = Math.max(W, Ht) * 0.045;
    h += '<svg id="vueforme" role="img" aria-label="Le meuble vu de côté" viewBox="' + (-pad) + " " + (-pad) + " " + (W + 2 * pad) + " " + (Ht + 2 * pad) + '" xmlns="http://www.w3.org/2000/svg">';
    h += '<rect x="' + (-pad) + '" y="' + (-pad) + '" width="' + (W + 2 * pad) + '" height="' + (Ht + 2 * pad) + '" fill="#FBF9F4"/>';
    // Le mur.
    if (cote) h += '<line x1="' + (W + pad * 0.15) + '" y1="' + (-pad * 0.5) + '" x2="' + (W + pad * 0.15) + '" y2="' + (Ht + pad * 0.3) + '" stroke="#9EA3B3" stroke-width="' + fs * 0.3 + '"/><line x1="' + (-pad * 0.5) + '" y1="' + (Ht + pad * 0.15) + '" x2="' + (W + pad * 0.3) + '" y2="' + (Ht + pad * 0.15) + '" stroke="#9EA3B3" stroke-width="' + fs * 0.15 + '"/>';
    else h += '<line x1="' + (-pad * 0.5) + '" y1="' + (-pad * 0.15) + '" x2="' + (W + pad * 0.5) + '" y2="' + (-pad * 0.15) + '" stroke="#9EA3B3" stroke-width="' + fs * 0.3 + '"/>';
    h += '<polygon id="polyforme" points="' + forme.map(function (q) { return sx(q) + "," + sy(q); }).join(" ") + '" fill="#F3E3B5" stroke="#16182B" stroke-width="' + fs * 0.12 + '"/>';
    (R ? R.pieces : []).forEach(function (q) {
      if (!/^(Étagère|Dessus|Dessous|Séparation|Côté gauche|Côté droit)/.test(q.nom)) return;
      var bb = A.boiteEnglobante([q]), b = { min: bb[0], max: bb[1] };
      if (cote && /Étagère|Dessus|Dessous/.test(q.nom)) { var z = (b.min[2] + b.max[2]) / 2; h += '<line x1="0" x2="' + W + '" y1="' + (Ht - z) + '" y2="' + (Ht - z) + '" stroke="#8A6A10" stroke-width="' + fs * 0.06 + '" stroke-dasharray="' + fs * 0.3 + '" pointer-events="none"/>'; }
      if (!cote && /Séparation|Côté/.test(q.nom)) { var x = (b.min[0] + b.max[0]) / 2; h += '<line y1="0" y2="' + Ht + '" x1="' + x + '" x2="' + x + '" stroke="#8A6A10" stroke-width="' + fs * 0.06 + '" stroke-dasharray="' + fs * 0.3 + '" pointer-events="none"/>'; }
    });
    forme.forEach(function (q, i) {
      if (!pts || bloque(q)) return;
      h += '<circle data-pt="' + i + '" cx="' + sx(q) + '" cy="' + sy(q) + '" r="' + fs * 0.45 + '" fill="' + (i === pointChoisi ? "#E8A400" : "#fff") + '" stroke="#16182B" stroke-width="' + fs * 0.1 + '" style="cursor:move"/>';
      h += '<text x="' + (sx(q) + fs * 0.6) + '" y="' + (sy(q) - fs * 0.5) + '" font-size="' + fs * 0.8 + '" font-weight="700" fill="#16182B" pointer-events="none">' + (i + 1) + "</text>";
    });
    h += '<g font-size="' + fs + '" font-weight="700" fill="#16182B" font-family="system-ui, sans-serif"><text x="' + W / 2 + '" y="' + (Ht + pad * 0.75) + '" text-anchor="middle">' + A.cm(W) + (cote ? " de profondeur" : " de large") + '</text>' +
      '<text transform="translate(' + (-pad * 0.45) + " " + Ht / 2 + ') rotate(-90)" text-anchor="middle">' + A.cm(Ht) + (cote && Ht > W * 0.8 ? " de haut" : "") + "</text>" +
      '<text x="' + (cote ? -pad * 0.1 : W / 2) + '" y="' + (cote ? -pad * 0.4 : Ht + pad * 0.4) + '" text-anchor="' + (cote ? "start" : "middle") + '" font-size="' + fs * 0.75 + '" fill="#8A6A10">AVANT</text></g></svg>';
    // Les cotes de chaque point, à la main.
    if (pts) {
      h += '<table class="points-forme"><tr><th>Point</th><th>' + (cote ? "Retrait depuis l'avant" : "Depuis la gauche") + "</th><th>" + (cote ? "Hauteur" : "Retrait depuis l'avant") + "</th><th></th></tr>";
      pts.forEach(function (q, i) {
        if (bloque(q)) return;
        var v1 = cote ? q[0] * P : q[0] * L, v2 = cote ? q[1] * H : q[1] * P;
        h += '<tr><td>' + (i + 1) + '</td><td><input type="number" inputmode="decimal" step="0.5" data-i="' + i + '" data-k="0" value="' + A.fmt(v1 / 10, 1).replace(",", ".") + '"> cm</td><td><input type="number" inputmode="decimal" step="0.5" data-i="' + i + '" data-k="1" value="' + A.fmt(v2 / 10, 1).replace(",", ".") + '"> cm</td><td><button type="button" class="leger" data-suppr="' + i + '" aria-label="Retirer le point ' + (i + 1) + '"' + (pts.length <= 3 ? " disabled" : "") + '><i class=pic-fermer></i></button></td></tr>';
      });
      h += '</table><div class="actions-face"><button type="button" class="leger" id="ajoutPoint">+ Ajouter un point</button><button type="button" class="leger" id="formeDroite">Remettre droit</button></div>';
      var pb = A.verifierVue(pts, cote ? "cote" : "dessus");
      h += pb.length ? '<aside class="attention"><b>À corriger</b><p>' + pb.map(E).join("<br>") + "</p><p>Tant que ce n'est pas corrigé, le meuble garde une profondeur droite.</p></aside>"
        : '<p class="note ok-forme">Vues cohérentes : face ' + A.cm(L) + " × " + A.cm(H) + ", côté " + A.cm(P) + " × " + A.cm(H) + ", dessus " + A.cm(L) + " × " + A.cm(P) + ".</p>";
    } else h += '<p class="note">Choisis une forme ci-dessus : tu pourras ensuite déplacer ses points au doigt ou taper leurs cotes.</p>';
    bloc.innerHTML = h;
    function ecrire(nv) { retenir(); if (nv) pr[cle] = nv; else if (pr[cle] !== undefined) pr[cle] = null; sauver(); tout(true); }
    bloc.querySelectorAll("[data-vue]").forEach(function (b) { b.addEventListener("click", function () { vueForme = b.getAttribute("data-vue"); pointChoisi = -1; vuesFormes(); }); });
    bloc.querySelectorAll("[data-modele]").forEach(function (b) {
      b.addEventListener("click", function () { var m = modeles.filter(function (x) { return x[0] === b.getAttribute("data-modele"); })[0]; pointChoisi = -1; ecrire(m[2] ? m[2].map(function (q) { return q.slice(); }) : null); });
    });
    bloc.querySelectorAll("input[data-i]").forEach(function (inp) {
      inp.addEventListener("change", function () {
        var i = +inp.getAttribute("data-i"), k = +inp.getAttribute("data-k"), v = parseFloat(inp.value.replace(",", ".")) * 10; if (!isFinite(v)) return;
        var tot = cote ? (k ? H : P) : (k ? P : L), nv = pts.map(function (q) { return q.slice(); });
        nv[i][k] = Math.round(Math.max(0, Math.min(1, v / tot)) * 1000) / 1000; ecrire(nv);
      });
    });
    bloc.querySelectorAll("[data-suppr]").forEach(function (b) { b.addEventListener("click", function () { var nv = pts.slice(); nv.splice(+b.getAttribute("data-suppr"), 1); pointChoisi = -1; ecrire(nv); }); });
    var ap = document.getElementById("ajoutPoint");
    if (ap) ap.addEventListener("click", function () {
      // Au milieu du plus long bord qui ne touche pas le mur.
      var best = -1, k = 0;
      pts.forEach(function (q, i) { var r = pts[(i + 1) % pts.length]; if (bloque(q) && bloque(r)) return; var l = Math.hypot((r[0] - q[0]) * W, (r[1] - q[1]) * Ht); if (l > best) { best = l; k = i; } });
      var a = pts[k], b = pts[(k + 1) % pts.length], nv = pts.slice();
      nv.splice(k + 1, 0, [Math.round((a[0] + b[0]) * 500) / 1000, Math.round((a[1] + b[1]) * 500) / 1000]); pointChoisi = k + 1; ecrire(nv);
    });
    var fd = document.getElementById("formeDroite"); if (fd) fd.addEventListener("click", function () { pointChoisi = -1; ecrire(null); });
    // Glisser un point : le dessin suit le doigt, le meuble se recalcule au lâcher.
    var svg = document.getElementById("vueforme"), glisse = -1, enCours = null;
    function versPt(ev) {
      var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
      var x = vb.x + (ev.clientX - r.left) / r.width * vb.width, y = vb.y + (ev.clientY - r.top) / r.height * vb.height;
      var a = Math.round(Math.max(0, Math.min(W, x)) / 10) * 10 / W, b = 1 - Math.round(Math.max(0, Math.min(Ht, y)) / 10) * 10 / Ht;
      return [Math.round(a * 1000) / 1000, Math.round(b * 1000) / 1000];
    }
    svg.querySelectorAll("[data-pt]").forEach(function (c) {
      c.addEventListener("pointerdown", function (ev) { glisse = +c.getAttribute("data-pt"); pointChoisi = glisse; enCours = pts.map(function (q) { return q.slice(); }); svg.setPointerCapture(ev.pointerId); ev.preventDefault(); });
    });
    svg.addEventListener("pointermove", function (ev) {
      if (glisse < 0) return;
      enCours[glisse] = versPt(ev);
      document.getElementById("polyforme").setAttribute("points", enCours.map(function (q) { return sx(q) + "," + sy(q); }).join(" "));
      var c = svg.querySelector('[data-pt="' + glisse + '"]'); c.setAttribute("cx", sx(enCours[glisse])); c.setAttribute("cy", sy(enCours[glisse]));
    });
    function lacher(ev) { if (glisse < 0) return; if (ev && ev.type === "pointerup") enCours[glisse] = versPt(ev); glisse = -1; ecrire(enCours); }
    svg.addEventListener("pointerup", lacher); svg.addEventListener("pointercancel", lacher);
  }
  // L'assemblage : la technique choisie (ou conseillée par Nico et Julia), ses avantages et ses limites.
  function assemblage() {
    var bloc = document.getElementById("assemblage"); if (!bloc || !window.Fabrication) return;
    var F = window.Fabrication, liste = F.conseiller(pr, R), cle = R.assemblage ? R.assemblage.cle : liste[0].cle, T = F.TECHNIQUES[cle], conseil = liste[0];
    var h = '<aside class="autre conseil-assemblage"><img src="../art/' + (conseil.cle === "tourillons" || conseil.cle === "demontable" || conseil.cle === "lamelles" ? "julia_tete.webp" : "julien_tete.webp") + '" alt=""><div><b>' +
      (conseil.cle === "tourillons" || conseil.cle === "demontable" || conseil.cle === "lamelles" ? "Julia" : "Nico") + " te conseille : " + E(conseil.T.nom.toLowerCase()) + "</b><p>" + E(conseil.T.avantages) + "</p>" +
      (conseil.inconnu ? '<p class="note">Coche tes outils dans la caisse à outils : le conseil en tiendra compte.</p>' : conseil.manque.length ? '<p class="note">Il te manque : ' + E(conseil.manque.join(", ")) + ".</p>" : '<p class="note">Tu as tous les outils pour ça.</p>') + "</div></aside>";
    h += '<div class="opt-porte"><span class="note">Ce qui compte le plus pour toi</span><div class="actions-face">' + [["solide", "Solide"], ["invisible", "Invisible"], ["simple", "Le plus simple"], ["demontable", "Démontable"]].map(function (o) {
      return '<button type="button" data-but="' + o[0] + '" class="' + ((pr.params.but || "solide") === o[0] ? "noir" : "leger") + '">' + o[1] + "</button>";
    }).join("") + "</div></div>";
    h += '<div class="techniques">' + liste.map(function (c) {
      var on = c.cle === cle;
      return '<button type="button" data-tech="' + c.cle + '" class="technique' + (on ? " actif" : "") + '"' + (c.possible ? "" : " disabled") + '><b>' + E(c.T.court) + '</b><small>' +
        ["très facile", "facile", "moyen", "précis"][c.T.niveau] + (c.manque.length ? " · il manque " + c.manque.length + " outil" + (c.manque.length > 1 ? "s" : "") : "") + "</small></button>";
    }).join("") + "</div>";
    h += '<div class="fiche-technique"><b>' + E(T.nom) + (pr.params.assemblage ? "" : " (conseillé)") + "</b><p><b>Avantages.</b> " + E(T.avantages) + "</p><p><b>Limites.</b> " + E(T.limites) + "</p>" +
      '<p class="note">' + R.assemblage.joints + " assemblages dans ce meuble. Outils : " + E(T.outils.join(", ")) + '. Les positions de chaque perçage sont dans les <a href="#sectionPercage">plans de perçage</a>.</p>' +
      (R.perdus ? '<p class="note">' + R.perdus + (R.perdus > 1 ? " perçages n'ont pas trouvé leur pièce" : " perçage n'a pas trouvé sa pièce") + " : vérifie le dessin.</p>" : "") + "</div>";
    bloc.innerHTML = h;
    bloc.querySelectorAll("[data-tech]").forEach(function (b) { b.addEventListener("click", function () { retenir(); pr.params.assemblage = b.getAttribute("data-tech"); sauver(); tout(true); }); });
    bloc.querySelectorAll("[data-but]").forEach(function (b) { b.addEventListener("click", function () { retenir(); pr.params.but = b.getAttribute("data-but"); delete pr.params.assemblage; sauver(); tout(true); }); });
  }
  function grosseDe(c) {
    var x = (c.x0 + c.x1) / 2, y = (c.y0 + c.y1) / 2;
    return A.cases(pr.layout, true).filter(function (g) { return x > g.x0 && x < g.x1 && y > g.y0 && y < g.y1; })[0] || c;
  }
  function panneauChoix() {
    var c = document.getElementById("choix"), p = pr.params, e = A.MAT[p.mat].ep, lay = pr.layout;
    if (!c) return;
    if (!choix) { c.innerHTML = '<div class="actions-face"><button type="button" data-a="etagere" class="leger">+ Étagère</button><button type="button" data-a="separation" class="leger">+ Séparation</button></div>'; }
    else if (choix.c != null) {
      var cs = A.cases(lay)[choix.c], gc = grosseDe(cs), t = A.typeCase(pr, gc), cs = gc.rect ? cs : cs;
      c.innerHTML = '<div class="choix-titre">Cette case : ' + A.cm(((cs.x1 - cs.x0) * p.L)) + ' de large</div><div class="actions-face">' +
        [["ouvert", "Ouverte"], ["porte", "Porte"], ["tiroirs", "Tiroirs"]].map(function (o) { return '<button type="button" data-type="' + o[0] + '"' + (t === o[0] ? ' class="noir"' : ' class="leger"') + (o[0] !== "ouvert" && !gc.rect ? " disabled" : "") + '>' + o[1] + '</button>'; }).join("") +
        '</div>' + (t === "porte" ? '<div id="optPorte"></div>' : "") +
        '<div class="actions-face"><button type="button" data-a="couperH" class="leger"><i class=pic-couper-h></i> Couper en deux (étagère)</button><button type="button" data-a="couperV" class="leger"><i class=pic-couper-v></i> Couper en deux (séparation)</button></div>';
    } else if (choix.t != null) {
      var tt = lay.etageres[choix.t];
      c.innerHTML = '<div class="ligne"><label>Dessus de l\'étagère à</label><input type="number" inputmode="decimal" id="pos" value="' + A.fmt((zf(tt.y) + e / 2) / 10, 1).replace(",", ".") + '" step="0.5"><span class="unite">cm du sol</span></div>' +
        '<div class="actions-face"><button type="button" data-a="suppr" class="danger">Supprimer l\'étagère</button></div>';
    } else if (choix.m != null) {
      var mm = lay.montants[choix.m];
      c.innerHTML = '<div class="ligne"><label>Milieu de la séparation à</label><input type="number" inputmode="decimal" id="pos" value="' + A.fmt(mm.x * p.L / 10, 1).replace(",", ".") + '" step="0.5"><span class="unite">cm de la gauche</span></div>' +
        '<div class="actions-face"><button type="button" data-a="suppr" class="danger">Supprimer la séparation</button></div>';
    }
    var op = document.getElementById("optPorte");
    if (op) { var gc2 = grosseDe(A.cases(lay)[choix.c]); panneauPorte(op, A.celluleDe(pr, gc2), (gc2.x1 - gc2.x0) * p.L - 2 * e, function () { face(); }); }
    c.querySelectorAll("[data-type]").forEach(function (b) {
      b.addEventListener("click", function () {
        var fine = A.cases(lay)[choix.c], t = b.getAttribute("data-type");
        retenir();
        // Une porte ou des tiroirs sur une seule case : les étagères qui la bordent deviennent fixes.
        if (t !== "ouvert") lay.etageres.forEach(function (e2) {
          if ((Math.abs(e2.y - fine.y0) < 1e-3 || Math.abs(e2.y - fine.y1) < 1e-3) && e2.x0 <= fine.x0 + 1e-3 && e2.x1 >= fine.x1 - 1e-3) e2.fixe = true;
        });
        var cs = grosseDe(fine);
        pr.cellules = (pr.cellules || []).filter(function (q) { return !(q.x > cs.x0 && q.x < cs.x1 && q.y > cs.y0 && q.y < cs.y1); });
        if (t !== "ouvert") pr.cellules.push({ x: (fine.x0 + fine.x1) / 2, y: (fine.y0 + fine.y1) / 2, type: t });
        sauver(); face(); tout(true);
      });
    });
    c.querySelectorAll("[data-a]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-a");
        retenir();
        if (a === "couperH" || a === "couperV") {
          var cs = A.cases(lay)[choix.c];
          if (a === "couperH") lay.etageres.push({ y: (cs.y0 + cs.y1) / 2, x0: cs.x0, x1: cs.x1 });
          else lay.montants.push({ x: (cs.x0 + cs.x1) / 2, y0: cs.y0, y1: cs.y1 });
          // La porte ou les tiroirs restent dans la moitié du bas ou de gauche.
          (pr.cellules || []).forEach(function (q) { if (q.x > cs.x0 && q.x < cs.x1 && q.y > cs.y0 && q.y < cs.y1) { if (a === "couperH") q.y = (cs.y0 * 3 + cs.y1) / 4; else q.x = (cs.x0 * 3 + cs.x1) / 4; } });
          choix = null;
        } else if (a === "etagere" || a === "separation") {
          // Au milieu du plus grand vide.
          var cs2 = A.cases(lay).sort(function (x, y) { return a === "etagere" ? (y.y1 - y.y0) * (y.x1 - y.x0) - (x.y1 - x.y0) * (x.x1 - x.x0) : (y.x1 - y.x0) - (x.x1 - x.x0); })[0];
          if (a === "etagere") lay.etageres.push({ y: (cs2.y0 + cs2.y1) / 2, x0: cs2.x0, x1: cs2.x1 });
          else lay.montants.push({ x: (cs2.x0 + cs2.x1) / 2, y0: cs2.y0, y1: cs2.y1 });
        } else if (a === "suppr") {
          if (choix.t != null) lay.etageres.splice(choix.t, 1); else lay.montants.splice(choix.m, 1);
          rattacher(); choix = null;
        }
        sauver(); face(); tout(true);
      });
    });
    var pos = document.getElementById("pos");
    if (pos) pos.addEventListener("change", function () {
      var v = parseFloat(String(pos.value).replace(",", ".")) * 10; if (isNaN(v)) return;
      retenir();
      if (choix.t != null) deplacer("t", choix.t, fz(v - e / 2)); else deplacer("m", choix.m, v / p.L);
      sauver(); face(); tout(true);
    });
  }
  // Déplace une étagère (t) ou une séparation (m) en gardant accrochés ce qui la touche et les portes de ses cases.
  function deplacer(sorte, i, f) {
    var lay = pr.layout;
    f = Math.max(0.03, Math.min(0.97, f));
    if (sorte === "t") {
      var t = lay.etageres[i], av = t.y;
      if (Math.abs(f - av) < 1e-6) return;
      lay.montants.forEach(function (m) { if (m.x >= t.x0 - 1e-3 && m.x <= t.x1 + 1e-3) { if (Math.abs(m.y0 - av) < 1e-3) m.y0 = f; if (Math.abs(m.y1 - av) < 1e-3) m.y1 = f; } });
      (pr.cellules || []).forEach(function (q) { if (q.x > t.x0 && q.x < t.x1) q.y = q.y < av ? q.y * f / av : f + (q.y - av) * (1 - f) / (1 - av); });
      t.y = f;
    } else {
      var m = lay.montants[i], ax = m.x;
      if (Math.abs(f - ax) < 1e-6) return;
      lay.etageres.forEach(function (t) { if (t.y >= m.y0 - 1e-3 && t.y <= m.y1 + 1e-3) { if (Math.abs(t.x0 - ax) < 1e-3) t.x0 = f; if (Math.abs(t.x1 - ax) < 1e-3) t.x1 = f; } });
      (pr.cellules || []).forEach(function (q) { if (q.y > m.y0 && q.y < m.y1) q.x = q.x < ax ? q.x * f / ax : f + (q.x - ax) * (1 - f) / (1 - ax); });
      m.x = f;
    }
  }
  // Les gestes sont écoutés sur le bloc (qui reste) : le SVG peut être refait pendant un glissement.
  var tire = null, branche = false;
  function brancherFace() {
    if (branche) return;
    branche = true;
    var bloc = document.getElementById("face");
    function point(ev) { var svg = document.getElementById("facesvg"), pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
    bloc.addEventListener("pointerdown", function (ev) {
      var el = ev.target;
      if (!el.closest || !el.closest("#facesvg") || tire) return;   // un deuxième doigt ne prend rien
      if (el.hasAttribute("data-t")) tire = { sorte: "t", i: +el.getAttribute("data-t"), x: ev.clientX, y: ev.clientY, bouge: false };
      else if (el.hasAttribute("data-m")) tire = { sorte: "m", i: +el.getAttribute("data-m"), x: ev.clientX, y: ev.clientY, bouge: false };
      else if (el.hasAttribute("data-c")) tire = { sorte: "c", i: +el.getAttribute("data-c"), x: ev.clientX, y: ev.clientY };
      else { choix = null; face(); return; }
      tire.doigt = ev.pointerId;
      if (tire.sorte !== "c") { try { bloc.setPointerCapture(ev.pointerId); } catch (e) { } tire.avant = JSON.stringify(pr); }
      ev.preventDefault();
    });
    bloc.addEventListener("pointermove", function (ev) {
      if (!tire || tire.sorte === "c" || ev.pointerId !== tire.doigt) return;
      if (!tire.bouge && Math.hypot(ev.clientX - tire.x, ev.clientY - tire.y) < 5) return;
      tire.bouge = true;
      var p = point(ev), P = pr.params;
      if (tire.sorte === "t") deplacer("t", tire.i, fz(Math.round((P.H - p.y) / 5) * 5));
      else deplacer("m", tire.i, Math.round(p.x / 5) * 5 / P.L);
      choix = tire.sorte === "t" ? { t: tire.i } : { m: tire.i };
      face();
      dessinerVueBientot();
    });
    bloc.addEventListener("pointerup", function (ev) {
      if (!tire || ev.pointerId !== tire.doigt) return;
      var t = tire; tire = null;
      if (t.sorte === "c") {
        if (Math.hypot(ev.clientX - t.x, ev.clientY - t.y) < 8) { choix = choix && choix.c === t.i ? null : { c: t.i }; face(); }
        return;
      }
      if (t.bouge) { annuler.push(t.avant); majAnnuler(); sauver(); tout(true); }
      else { choix = t.sorte === "t" ? { t: t.i } : { m: t.i }; face(); }
    });
    bloc.addEventListener("pointercancel", function (ev) {   // geste coupé par le téléphone : la pièce revient à sa place
      if (!tire || ev.pointerId !== tire.doigt) return;
      var t = tire; tire = null;
      if (t.bouge) { remettre(t.avant); choix = null; champs(); tout(); }
    });
  }

  // ------------------------------------------------------------ calcul et affichage de la notice
  var attente = null;
  function dessinerVueBientot() { clearTimeout(attente); attente = setTimeout(function () { R = calcule(pr); dessinerVue(); }, 60); }
  var az = -0.95, el = 0.5, sel = null, image = 0;
  function dessinerVue(rapide) {
    // Le même dessin pendant qu'on tourne et après : même taille, même finesse (seul le cadrage suit le geste).
    if (R) A.dessiner(vue, R, { eclate: mode === "eclate", cotes: mode === "fini", reperes: mode === "eclate", orbite: true, az: az, el: el, choix: sel });
  }
  vue.style.touchAction = "none";
  var geste = null;
  vue.addEventListener("pointerdown", function (e) { geste = { x: e.clientX, y: e.clientY, az: az, el: el, bouge: false }; try { vue.setPointerCapture(e.pointerId); } catch (x) { } });
  vue.addEventListener("pointermove", function (e) {
    if (!geste) return;
    var dx = e.clientX - geste.x, dy = e.clientY - geste.y;
    if (!geste.bouge && Math.hypot(dx, dy) < 6) return;
    geste.bouge = true;
    az = geste.az - dx * 0.012; el = Math.max(0.02, Math.min(1.45, geste.el + dy * 0.01));
    if (!image) image = requestAnimationFrame(function () { image = 0; dessinerVue(true); });
  });
  vue.addEventListener("pointerup", function (e) {
    if (!geste) return;
    var g = geste; geste = null;
    if (g.bouge) { cancelAnimationFrame(image); image = 0; dessinerVue(); return; }
    if (!general) choisir(A.choisirA(vue, e.clientX, e.clientY));
  });
  vue.addEventListener("pointercancel", function () { geste = null; dessinerVue(); });
  // La 3D réaliste : « Modifier » sur une pièce la choisit ici.
  window.addEventListener("message", function (ev) {
    var d = ev.data; if (!d || d.atelier !== "choisir") return;
    if (window.fermer3d) window.fermer3d();
    choisir(d.cle);
    var b = document.getElementById("piece"); if (b && b.scrollIntoView) b.scrollIntoView({ block: "center" });
  });

  // ------------------------------------------------------------ la pièce choisie
  function pieceDe(cle) { return R && R.pieces.filter(function (q) { return q.cle === cle; })[0]; }
  function choisir(cle) {
    var q = cle && pieceDe(cle), bloc = document.getElementById("piece");
    sel = q && A.MAT[q.mat].type !== "quinc" ? cle : null;
    dessinerVue();
    if (!sel) { bloc.innerHTML = ""; return; }
    var M = A.MAT[q.mat], ax = A.axesPiece(q), r = (pr.retouches || {})[cle] || {}, ang = A.anglesBouts(q) || [90, 90];
    var choixMat = M.type === "panneau" ? (A.PANNEAUX.indexOf(q.mat) >= 0 ? A.PANNEAUX : [q.mat])
      : Object.keys(A.MAT).filter(function (k) { var N = A.MAT[k]; return N.type === M.type && (N.type !== "barre" || N.sec.join() === M.sec.join()); });
    var h = '<div class="panneau-piece"><div class="tete-piece">' + (q.rep ? '<span class="pastille">' + q.rep + '</span>' : "") + '<b>' + E(q.nom) + '</b><button type="button" class="leger" data-fermer aria-label="Fermer"><i class=pic-fermer></i></button></div>';
    h += '<div class="ligne"><label>Matière</label><select data-r="mat">' + choixMat.map(function (k) { return '<option value="' + k + '"' + (k === q.mat ? " selected" : "") + ">" + E(A.MAT[k].court) + "</option>"; }).join("") + "</select></div>";
    if (M.type === "panneau" && q.mat !== "hdf3") h += '<div class="teintes"><span class="note">Teinte</span><button type="button" data-teinte="" class="' + (q.teinte ? "leger" : "actif") + '">Naturelle</button>' +
      A.TEINTES.map(function (t) { return '<button type="button" data-teinte="' + t[0] + '" title="' + E(t[1]) + '" aria-label="' + E(t[1]) + '" class="pastille-teinte' + (q.teinte === t[0] ? " actif" : "") + '" style="background:' + t[0] + '"></button>'; }).join("") + "</div>";
    h += '<div class="ligne"><label>Longueur</label><input type="number" inputmode="decimal" step="0.5" data-r="long" value="' + A.fmt(ax.ex[ax.long] / 10).replace(",", ".") + '"><span class="unite">cm</span></div>';
    h += '<div class="ligne"><label>Largeur</label><input type="number" inputmode="decimal" step="0.5" data-r="larg" value="' + A.fmt(ax.ex[ax.larg] / 10).replace(",", ".") + '"><span class="unite">cm</span></div>';
    h += '<div class="ligne"><label>Épaisseur</label><span class="valeur">' + Math.round(ax.ex[ax.ep]) + ' mm, selon la matière</span></div>';
    if (ax.long !== "w") {
      h += '<div class="ligne"><label>Angle d\'un bout<small>90° = coupe droite</small></label><input type="number" inputmode="numeric" step="1" min="20" max="160" data-r="a1" value="' + (r.a1 || ang[0]) + '"><span class="unite">°</span></div>';
      h += '<div class="ligne"><label>Angle de l\'autre bout</label><input type="number" inputmode="numeric" step="1" min="20" max="160" data-r="a2" value="' + (r.a2 || ang[1]) + '"><span class="unite">°</span></div>';
    }
    h += '<div class="deplacer"><span class="note">Déplacer de 1 cm</span>' +
      [["dx", -10, "<i class=pic-fleche-gauche></i>", "Vers la gauche"], ["dx", 10, "<i class=pic-fleche-droite></i>", "Vers la droite"], ["dz", 10, "<i class=pic-fleche-haut></i>", "Vers le haut"], ["dz", -10, "<i class=pic-fleche-bas></i>", "Vers le bas"], ["dy", -10, "Avant", ""], ["dy", 10, "Arrière", ""]].map(function (b) {
        return '<button type="button" class="leger" data-bouger="' + b[0] + '" data-pas="' + b[1] + '"' + (b[3] ? ' aria-label="' + b[3] + '"' : "") + ">" + b[2] + "</button>";
      }).join("") + "</div>";
    h += '<div class="actions-face"><button type="button" class="leger" data-a="remettre"' + (pr.retouches && pr.retouches[cle] ? "" : " disabled") + '>Remettre comme au départ</button><button type="button" class="danger" data-a="retirer">Retirer la pièce</button>' + (q.groupe ? '<button type="button" class="danger" data-a="tiroir">Retirer tout le tiroir</button>' : "") + '</div></div>';
    bloc.innerHTML = h;
    function changer(f) { retenir(); pr.retouches = pr.retouches || {}; var x = pr.retouches[cle] = pr.retouches[cle] || {}; f(x); sauver(); tout(true); choisir(sel); }
    bloc.querySelector("[data-fermer]").addEventListener("click", function () { choisir(null); });
    bloc.querySelectorAll("[data-r]").forEach(function (el2) {
      el2.addEventListener("change", function () {
        var k = el2.getAttribute("data-r");
        if (k === "mat") { changer(function (x) { x.mat = el2.value; }); return; }
        var v = parseFloat(String(el2.value).replace(",", ".")); if (isNaN(v) || v <= 0) return;
        if (k === "a1" || k === "a2") changer(function (x) { x[k] = Math.max(20, Math.min(160, Math.round(v))); var o = k === "a1" ? "a2" : "a1"; if (!x[o]) x[o] = (k === "a1" ? ang[1] : ang[0]); });
        else changer(function (x) { x[k] = Math.round(v * 10); });
      });
    });
    bloc.querySelectorAll("[data-teinte]").forEach(function (b) { b.addEventListener("click", function () { var t = b.getAttribute("data-teinte"); changer(function (x) { if (t) x.teinte = t; else delete x.teinte; }); }); });
    bloc.querySelectorAll("[data-bouger]").forEach(function (b) { b.addEventListener("click", function () { var k = b.getAttribute("data-bouger"), d = +b.getAttribute("data-pas"); changer(function (x) { x[k] = (x[k] || 0) + d; }); }); });
    bloc.querySelectorAll("[data-a]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-a");
        if (a === "remettre") { retenir(); delete pr.retouches[cle]; sauver(); tout(true); choisir(cle); }
        else if (a === "retirer") { changer(function (x) { x.suppr = true; }); choisir(null); }
        else if (a === "tiroir") {
          retenir(); pr.retouches = pr.retouches || {};
          R.pieces.forEach(function (x) { if (x.groupe === q.groupe) (pr.retouches[x.cle] = pr.retouches[x.cle] || {}).suppr = true; });
          sauver(); tout(true); choisir(null);
        }
      });
    });
  }
  function tout(sansChamps) {
    R = calcule(pr);
    dessinerVue();
    document.getElementById("b3d").setAttribute("data-3d", "atelier.html#" + encodeURIComponent(JSON.stringify(pr)));
    document.getElementById("b3d").setAttribute("data-titre", titre);
    var d = R.dims, nb = R.debit.reduce(function (t, g) { return t + g.qte; }, 0), h = Math.max(1, Math.round(R.temps / 30) / 2);
    var ch = [{ v: A.cm(d[0]).replace(" cm", "") + " × " + A.cm(d[1]).replace(" cm", "") + " × " + A.cm(d[2]), t: "largeur × prof. × haut." },
      { v: nb, t: "pièces à couper" }, { v: "≈ " + Math.round(R.budget / 10) * 10 + " €", t: "de bois et panneaux, sans la quincaillerie" }];
    (R.chiffres || []).forEach(function (c) { ch.push(c); });
    ch.push({ v: "≈ " + A.fmt(h, 1) + " h", t: "de travail" });
    document.getElementById("chiffres").innerHTML = ch.map(function (c) { return "<div><b>" + E(c.v) + "</b>" + E(c.t) + "</div>"; }).join("");
    document.getElementById("alertes").innerHTML = R.alertes.map(function (a) { return '<aside class="attention"><b>Attention</b><p>' + E(a) + "</p></aside>"; }).join("");
    // Achats.
    var fam = {}, ordre = [];
    R.achats.forEach(function (a) { if (!fam[a.famille]) { fam[a.famille] = []; ordre.push(a.famille); } fam[a.famille].push(a); });
    document.getElementById("achats").innerHTML = ordre.map(function (f) {
      return "<h3>" + E(f) + '</h3><ul class="cases">' + fam[f].map(function (a) {
        return "<li><b>" + E(qte(a)) + "</b> " + E(a.nom) + (a.note ? ' <small>(' + E(a.note) + ")</small>" : "") + "</li>";
      }).join("") + "</ul>";
    }).join("") + '<p class="note">Environ ' + Math.round(R.budget / 10) * 10 + " € de bois, panneaux et couverture (prix moyens en magasin de bricolage, à vérifier). La quincaillerie et les finitions (vis, charnières, colle, vernis…) ne sont pas comprises.</p>";
    document.getElementById("restes").innerHTML = mesRestes();
    var prendre = document.getElementById("prendreChutes");
    if (prendre) prendre.addEventListener("change", function () { retenir(); if (prendre.checked) pr.chutes = true; else delete pr.chutes; sauver(); tout(true); document.getElementById("prendreChutes").focus(); });
    // Liste de débit.
    document.getElementById("debit").innerHTML = '<canvas id="eclate" class="petite"></canvas><table><tr><th>Rep.</th><th>Pièce</th><th>Qté</th><th>Cotes</th></tr>' +
      R.debit.map(function (g) {
        var M = A.MAT[g.mat], c = g.cotes, dim;
        if (M.type === "barre") dim = A.cm(c[0]) + "<br><small>" + E(M.court) + "</small>";
        else if (M.type === "panneau") dim = A.fmt(c[0] / 10) + " × " + A.fmt(c[1] / 10) + " cm<br><small>" + E(M.court) + "</small>";
        else if (M.type === "grille") dim = A.fmt(c[0] / 10) + " × " + A.fmt(c[1] / 10) + " cm<br><small>" + E(M.court) + "</small>";
        else dim = A.cm(c[0]) + "<br><small>" + E(M.court) + "</small>";
        var notes = [];
        if (g.biais) notes.push(g.angles ? "bouts coupés à " + g.angles[0] + "° et " + g.angles[1] + "°" : "forme : voir le dessin");
        if (g.chant && M.chant) notes.push("chant sur les bords visibles");
        return '<tr><td><span class="pastille">' + g.rep + "</span></td><td>" + E(g.noms.join(", ")) + (notes.length ? "<br><small>" + notes.join(" ; ") + "</small>" : "") + "</td><td>" + g.qte + "</td><td>" + dim + "</td></tr>";
      }).join("") + "</table>";
    A.dessiner(document.getElementById("eclate"), R, { eclate: true, reperes: true, ratio: 0.7 });
    // Plans de découpe.
    document.getElementById("plans").innerHTML = R.plans.map(planSvg).join("") || '<p class="note">Rien à découper dans du neuf : toutes les pièces viennent de tes chutes.</p>';
    if (meuble) { vuesFormes(); assemblage(); document.getElementById("percages").innerHTML = window.Fabrication ? (Fabrication.plans(R) || '<p class="note">Aucun perçage pour ce meuble.</p>') : ""; }
    document.getElementById("outils").innerHTML = listeOutils(R.outils);
    document.getElementById("securite").innerHTML = "<b>Sécurité</b><p>" + E(R.securite) + "</p>";
    document.getElementById("controle").textContent = R.controle;
    // Étapes : une image par étape de montage (les nouvelles pièces en jaune).
    var deja = {}, h2 = '<ol class="etapes">';
    (R.avant || []).forEach(function (et) { h2 += "<li><b>" + E(et.titre) + "</b><p>" + E(et.texte) + "</p>" + (et.astuce ? '<aside class="astuce"><b>Astuce</b><p>' + E(et.astuce) + "</p></aside>" : "") + "</li>"; });
    h2 += '<li><b>Préparer les pièces</b><p>Coupe ou fais couper les ' + nb + ' pièces de la liste. Écris au crayon la lettre de chaque pièce sur sa tranche. Ponce les bords.</p></li>';
    R.etapes.forEach(function (et, i) {
      h2 += "<li><b>" + E(et.titre) + "</b>" + (deja[et.n] ? "" : '<canvas class="etape" data-n="' + et.n + '"></canvas>') + "<p>" + E(et.texte) + "</p>" + (et.astuce ? '<aside class="astuce"><b>Astuce</b><p>' + E(et.astuce) + "</p></aside>" : "") + "</li>";
      deja[et.n] = true;
    });
    h2 += "</ol>";
    document.getElementById("etapes").innerHTML = h2;
    document.querySelectorAll("canvas.etape").forEach(function (cv) { A.dessiner(cv, R, { etape: +cv.getAttribute("data-n"), reperes: true, ratio: 0.72 }); });
    if (!sansChamps) face();
    var ret = pr.retouches || {}, rb = document.getElementById("retablir");
    if (rb) rb.style.display = Object.keys(ret).some(function (k) { return ret[k].suppr; }) ? "" : "none";
    if (sel && !pieceDe(sel)) choisir(null);
  }
  // Les chutes notées dans l'appli (Restes.kt), et le projet calculé avec elles quand la case est cochée (pr.chutes).
  function lireChutes() { try { return window.AplombRestes ? JSON.parse(AplombRestes.lire()) : []; } catch (e) { return []; } }
  function calcule(p) { return A.calculer(p, p.chutes ? lireChutes() : null); }
  function mesRestes() {
    var l = lireChutes(); if (!l.length) return "";
    var trouve = pr.chutes ? R.chutes : A.dansLesChutes(R.debit, l);
    if (!trouve.length) return '<p class="note">Aucune pièce de ce projet ne tient dans tes chutes notées.</p>';
    return '<h3>Dans tes restes</h3><ul class="points">' + trouve.map(function (t) {
      var c = t.g.cotes, r = t.r, M = A.MAT[t.g.mat];
      return "<li><b>" + E(t.g.rep + (t.g.qte > 1 ? ", " + t.q + " sur " + t.g.qte : "")) + "</b> : " + E(t.g.noms.join(" ou ")) + ", " + dimChute(c[0], M.type === "panneau" && c[1]) + ", " + (t.q > 1 ? "dans " + t.q + " de tes chutes de " : "dans ta chute de ") + E(M.court.charAt(0).toLowerCase() + M.court.slice(1)) + ", " + dimChute(r.l, r.w) + (r.ou ? " (" + E(r.ou) + ")" : "") + "</li>";
    }).join("") + '</ul><label class="case"><input type="checkbox" id="prendreChutes"' + (pr.chutes ? " checked" : "") + "> Prendre ces pièces dans mes chutes</label>" +
      '<p class="note">' + (pr.chutes ? "Ces pièces ne sont plus dans les achats ni dans le plan de découpe. Une seule pièce est comptée par chute. Vérifie que chaque chute est saine avant d'acheter, et retire-la de tes restes une fois coupée." :
        "Pour l'instant, les achats et le plan de découpe comptent tout en neuf. Coche la case pour les réduire.") + "</p>";
  }
  function dimChute(a, b) { return A.fmt(a / 10) + (b ? " × " + A.fmt(b / 10) : "") + " cm"; }
  // Les outils du projet, comparés à la caisse à outils de l'appli (si on la connaît).
  function listeOutils(liste) {
    var dispo = window.Fabrication ? Fabrication.outilsDispo() : null, alt = {};
    try { var p = window.AplombAtelier || (window.parent !== window ? window.parent.AplombAtelier : null); if (p && p.alternatives) alt = JSON.parse(p.alternatives()); } catch (e) { }
    if (!dispo) return '<ul class="points">' + liste.map(function (o) { return "<li>" + E(o) + "</li>"; }).join("") + "</ul>";
    function a(nom) {
      if (dispo.indexOf(nom) >= 0) return true;
      var parts = nom.replace(/\(.*?\)/g, "").split(/\s+ou\s+/).map(function (x) { x = x.trim(); return x.charAt(0).toUpperCase() + x.slice(1); });
      return parts.length > 1 && parts.some(function (x) { return dispo.some(function (d) { return d.toLowerCase() === x.toLowerCase(); }); });
    }
    var manque = liste.filter(function (o) { return !a(o); });
    return '<p class="note">' + (manque.length ? "Il te manque " + manque.length + " outil" + (manque.length > 1 ? "s" : "") + " sur " + liste.length + "." : "Tu as tous les outils.") + ' D\'après ta caisse à outils.</p><ul class="outils-caisse">' + liste.map(function (o) {
      var la = a(o), r = !la && (alt[o] || []).filter(function (x) { return dispo.indexOf(x) >= 0; })[0];
      return '<li class="' + (la ? "la" : "manque") + '"><span>' + E(o) + "</span><small>" + (la ? "Dans ta caisse" : r ? "À trouver, ou ton " + E(r) : "À trouver") + "</small></li>";
    }).join("") + "</ul>";
  }
  function qte(a) {
    var u = a.unite;
    if (!u) return a.qte + " ×";
    if (u === "L" || u === "m²") return A.fmt(a.qte) + " " + u;
    return A.pluriel(a.qte, u, u === "panneau" ? "panneaux" : null);
  }
  // Le dessin d'un plan de découpe : panneaux à l'échelle, barres en long.
  function planSvg(pl) {
    var M = pl.M, h = "";
    if (pl.feuilles) {
      pl.feuilles.forEach(function (f, i) {
        var Wd = 340, sc = Wd / M.L, Hd = M.l * sc, chute = 0;
        h += '<figure class="plan"><svg role="img" aria-label="Plan de découpe" viewBox="-2 -2 ' + (Wd + 4) + " " + (Hd + 4) + '" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="hach' + i + pl.mat + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#D9D6CC" stroke-width="2"/></pattern></defs>';
        h += '<rect x="0" y="0" width="' + Wd + '" height="' + Hd + '" fill="url(#hach' + i + pl.mat + ')" stroke="#16182B" stroke-width="1.2"/>';
        f.pieces.forEach(function (q) {
          var x = (q.x + pl.marge) * sc, y = (q.y + pl.marge) * sc, w = q.w * sc, hh = q.h * sc;
          h += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" fill="' + M.c + '" stroke="#16182B" stroke-width=".8"/>';
          if (w > 14 && hh > 10) h += '<text x="' + (x + w / 2) + '" y="' + (y + hh / 2 + 4) + '" text-anchor="middle" font-size="' + Math.min(12, hh * 0.7) + '" font-weight="700" fill="#16182B">' + q.rep + "</text>";
          if (w > 60 && hh > 26) h += '<text x="' + (x + w / 2) + '" y="' + (y + hh / 2 + 15) + '" text-anchor="middle" font-size="8" fill="#474A5C">' + A.fmt(q.w / 10) + " × " + A.fmt(q.h / 10) + "</text>";
        });
        h += "</svg><figcaption>" + E(M.court) + " : panneau " + (i + 1) + " sur " + pl.feuilles.length + " (" + M.L / 10 + " × " + M.l / 10 + " cm)</figcaption></figure>";
      });
    } else if (pl.barres) {
      var max = Math.max.apply(null, pl.barres.map(function (b) { return b.L; })), Wd = 340, sc = Wd / max, hb = 16;
      h += '<figure class="plan"><svg role="img" aria-label="Plan de découpe" viewBox="-2 -2 ' + (Wd + 4) + " " + (pl.barres.length * (hb + 8) + 2) + '" xmlns="http://www.w3.org/2000/svg">';
      pl.barres.forEach(function (b, i) {
        var y = i * (hb + 8), x = 0;
        h += '<rect x="0" y="' + y + '" width="' + b.L * sc + '" height="' + hb + '" fill="#EDEAE2" stroke="#16182B" stroke-width=".8"/>';
        b.coupes.forEach(function (c) {
          h += '<rect x="' + x + '" y="' + y + '" width="' + c.l * sc + '" height="' + hb + '" fill="' + M.c + '" stroke="#16182B" stroke-width=".8"/>';
          if (c.l * sc > 26) h += '<text x="' + (x + c.l * sc / 2) + '" y="' + (y + 11.5) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#16182B">' + c.rep + " " + A.fmt(c.l / 10, 0) + "</text>";
          x += (c.l + 3) * sc;
        });
      });
      h += "</svg><figcaption>" + E(M.court) + " : " + A.pluriel(pl.barres.length, "barre") + " (en gris : la chute)</figcaption></figure>";
    }
    return h;
  }

  // ------------------------------------------------------------ chantier
  function creerChantier() {
    if (!R) return;
    // Une pièce ne rentre dans aucun panneau : pas de chantier avec une liste de découpe impossible.
    if (R.bloquants.length) { A.dialogue("Ce meuble ne peut pas encore se fabriquer", R.bloquants.join(" "), [{ texte: "Corriger mon meuble", style: "plein" }]); return; }
    var etapes = [{ titre: "Préparer les pièces", texte: R.debit.map(function (g) { var M = A.MAT[g.mat]; return g.rep + " : " + g.qte + " × " + g.noms.join(", ") + " (" + (M.type === "barre" ? A.cm(g.cotes[0]) + ", " + M.court : A.fmt(g.cotes[0] / 10) + " × " + A.fmt(g.cotes[1] / 10) + " cm, " + M.court) + ")"; }).join("\n") + (R.chutes.length ? "\nDans tes chutes : " + R.chutes.map(function (t) { return t.g.rep + (t.g.qte > 1 ? " (" + t.q + " sur " + t.g.qte + ")" : "") + " dans " + dimChute(t.r.l, t.r.w) + (t.r.ou ? ", " + t.r.ou : ""); }).join(" ; ") + "." : ""), astuce: "Écris la lettre de chaque pièce sur sa tranche." }];
    R.etapes.forEach(function (e) { etapes.push({ titre: e.titre, texte: e.texte, astuce: e.astuce || "", empreinte: A.empreinte(R, e.n) }); });
    // Le temps de l'atelier, réparti sur les étapes : le chantier affiche le même total (débit : un tiers).
    var total = Math.max(30, Math.round(R.temps / 5) * 5), reste = total;
    etapes.forEach(function (e, i) {
      var t = i === etapes.length - 1 ? reste : Math.max(5, Math.round((i === 0 ? total / 3 : total * 2 / 3 / (etapes.length - 1)) / 5) * 5);
      t = Math.min(t, reste - 5 * (etapes.length - 1 - i)); reste -= t;
      e.duree = t < 60 ? t + " min" : Math.floor(t / 60) + " h" + (t % 60 ? " " + (t % 60 < 10 ? "0" : "") + (t % 60) : "");
    });
    etapes = (R.avant || []).concat(etapes);   // ce qui passe avant le débit : la validation d'un car-port
    var materiel = R.achats.map(function (a) { return { nom: a.nom + (a.note ? " (" + a.note + ")" : ""), quantite: qte(a).replace(/ ×$/, "") }; });
    R.outils.forEach(function (o) { materiel.push({ nom: o, quantite: "1", outil: true }); });
    // La liste du meuble tel qu'il était à l'ouverture : elle dit quels articles d'un ancien chantier venaient du meuble, et lesquels ont été ajoutés à la main.
    var avant = []; try { if (ouvert) { var R0 = calcule(ouvert); avant = R0.achats.map(function (a) { return a.nom + (a.note ? " (" + a.note + ")" : ""); }).concat(R0.outils); } } catch (e) { }
    if (!enregistrerProjet()) return;   // le chantier garde le numéro du projet : le meuble reste visible et modifiable depuis l'onglet Chantiers
    pont.chantier(JSON.stringify({ projet: pr.id, titre: md && (!pr.nom || pr.nom === md.court) ? md.court + " sur mesure" : pr.nom || "Mon meuble", etapes: etapes, materiel: materiel, avant: avant,
      securite: R.securite || "", alertes: R.alertes || [], risque: !!R.risque }));   // les consignes de la page suivent dans le chantier (Securite.kt)
  }

  window.addEventListener("resize", function () { if (R) { dessinerVue(); } });
  window.addEventListener("pageshow", function (ev) {
    if (!ev.persisted) return;
    base = A.charger();
    var b = base.brouillons && base.brouillons[pr.id], e = base.projets[pr.id];
    if (e) { reference = A.signature(normal(A.copie(e))); dejaEnregistre = true; }
    if (b || e) pr = normal(A.copie(b || e));
    champs(); tout(); majEtat(); majBoutonChantier();
  });
  champs(); tout();
  if (!md && window.ChatAtelier && document.getElementById("chat")) {
    window.ChatAtelier(document.getElementById("chat"), {
      ouvert: !(pr.discussion && pr.discussion.length),
      lire: function () { return pr.discussion || []; },
      ecrire: function (l) { pr.discussion = l; sauver(); },
      appliquer: function (r) {
        var p = A.copie(pr.params), fait = A.reporter(pr.gen, p, r);
        if (fait) { retenir(); pr.params = p; sauver(); champs(); tout(); }
        return fait;
      }
    });
  }
})();
