// La page d'un projet sur mesure : les cotes à régler, puis la notice complète qui se recalcule
// (achats, liste de débit, plan de découpe, montage pas à pas). L'image en 3D et ses trois onglets sont dans studio.js.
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
  // Numéros fixes des étagères, séparations et cases ; les anciens « Déplacer de 1 cm » deviennent de vrais déplacements.
  function normal(p) { if (p && !p.layout && p.gen === "meuble") p.layout = { etageres: [], montants: [] }; return p ? vraisDeplacements(A.identifier(p)) : p; }
  var brouillonTrouve = !!(id && base.brouillons[id]), brut = id && (base.brouillons[id] || base.projets[id]) || null;
  var pr = brut && A.copie(brut), repris = A.reprendre(pr);   // un meuble dessiné avant la 1.61 : ses panneaux presque alignés se calent, avant tout le reste
  var enregistre = normal((id && base.projets[id]) || (slug ? modeleNeuf() : null));
  pr = normal(pr || enregistre && A.copie(enregistre));
  var ouvert = id && base.projets[id] ? A.copie(enregistre) : null;   // tel qu'il était en ouvrant la page
  var reference = A.signature(enregistre), dejaEnregistre = !!(id && base.projets[id]);
  if (!pr) { app.innerHTML = '<p class="vide">Ce projet n\'existe plus.</p><p><a href="atelier.html">Retour à l\'atelier</a></p>'; return; }
  if (!pr.layout && pr.gen === "meuble") pr.layout = { etageres: [], montants: [] };
  var md = A.MODELES[pr.modele], R = null, eclate2d = false, choix = null, annuler = repris ? [JSON.stringify(normal(repris.avant))] : [], refaits = [], studio = null;
  var E = A.echapper, N = window.Notice;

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
    // L'état d'avant reste dans « Versions du projet » : les six derniers.
    var ancien = base.projets[pr.id];
    if (ancien && A.signature(ancien) !== A.signature(pr)) {
      var av = A.copie(ancien); delete av.discussion;
      base.versions = base.versions || {}; base.versions[pr.id] = [{ t: ancien.maj || Date.now(), p: av }].concat(base.versions[pr.id] || []).slice(0, 6);
    }
    base.projets[pr.id] = A.copie(pr); delete base.brouillons[pr.id];
    if (!A.enregistrer(base)) { majEtat("Pas enregistré"); A.pasEnregistre(); return false; }
    // La page porte maintenant le numéro du projet : la rouvrir le retrouve, au lieu d'en commencer un autre.
    if (slug && !q.get("id")) {
      q.set("id", pr.id);
      try { history.replaceState({ projet: pr.id }, "", location.pathname + "?" + q + location.hash); }
      catch (e) { try { history.replaceState({ projet: pr.id }, ""); } catch (x) { } }   // l'appli peut refuser de changer l'adresse d'un fichier
    }
    reference = A.signature(pr); dejaEnregistre = true; majEtat("Enregistré");
    // L'aperçu suit le meuble enregistré.
    var garde = A.copie(pr), suite = function () { if (fin) fin(); };
    if (!studio || !studio.apercu(function (url) { if (!url) return A.miniature(garde, suite); A.garderMiniature(garde.id, url); suite(); })) A.miniature(garde, suite);
    return true;
  }
  // Une copie du projet tel qu'il est à l'écran, avec son numéro et son nom ; l'original ne bouge pas.
  function dupliquer(version) {
    var b = A.charger(), c = A.copie(version || pr); c.id = A.nouvelId(b); c.nom = A.nomLibre(b, pr.nom || (md ? md.court : "Mon meuble")); c.maj = Date.now();
    b.projets[c.id] = c; if (!version && b.miniatures && b.miniatures[pr.id]) b.miniatures[c.id] = b.miniatures[pr.id];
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
    if (studio && studio.reculer()) return true;
    if (plans && plans.reculer()) return true;
    var a = document.activeElement; if (a && a !== document.body && a.blur) a.blur();   // la cote en cours de frappe compte, même sans « Suivant »
    if (modifie()) { quitter(); return true; }
    return false;
  };
  function retenir(avant) { annuler.push(avant || JSON.stringify(pr)); if (annuler.length > 40) annuler.shift(); refaits = []; majAnnuler(); }
  // Revenir à un état gardé : les cotes reviennent, la discussion avec Nico reste entière.
  function remettre(json) { var d = pr.discussion; pr = JSON.parse(json); if (d) pr.discussion = d; else delete pr.discussion; }
  function majAnnuler() { var b = document.getElementById("annuler"); if (b) b.disabled = !annuler.length; if (studio) studio.historique(annuler.length, refaits.length); }
  // Annuler, et refaire ce qu'on vient d'annuler.
  function voyager(de, vers) {
    if (!de.length) return;
    vers.push(JSON.stringify(pr)); remettre(de.pop()); lacher(); sauver(); champs(); tout(); majAnnuler();
  }

  // ------------------------------------------------------------ notes et croquis
  // Gardés avec le projet, à part du meuble : en écrire une ne « modifie » pas le projet, et elle reste si on annule une cote.
  var notes = (base.notes && base.notes[pr.id]) || [];
  function ecrireNotes(l) {
    var b = A.charger(); b.notes = b.notes || {}; if (l.length) b.notes[pr.id] = l; else delete b.notes[pr.id];
    if (!A.enregistrer(b)) { A.pasEnregistre(); return false; }
    notes = l; majNotes(); if (studio) studio.notes(); return true;
  }
  function noter(n) {
    // Un projet jamais enregistré change de numéro à chaque ouverture : il s'enregistre avec sa première note, qui sinon se perdrait.
    if (!dejaEnregistre && !enregistrerProjet()) return null;
    n.id = "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); n.t = Date.now(); n.texte = String(n.texte || "").slice(0, 280);
    return ecrireNotes([n].concat(notes).slice(0, 40)) ? n : null;
  }
  function changerNote(id, v) {
    var n = notes.filter(function (x) { return x.id === id; })[0]; if (!n) return noter(v);
    var m = Object.assign({}, n, v, { t: Date.now(), texte: String(v.texte || "").slice(0, 280) }); return ecrireNotes(notes.map(function (x) { return x.id === id ? m : x; })) ? m : null;
  }
  function jour(t) {
    var d = new Date(t), z = function (x) { return (x < 10 ? "0" : "") + x; };
    return z(d.getDate()) + "/" + z(d.getMonth() + 1) + (d.getFullYear() !== new Date().getFullYear() ? "/" + d.getFullYear() : "") + " à " + d.getHours() + " h " + z(d.getMinutes());
  }
  function majNotes() {
    var el = document.getElementById("notes"); if (!el) return;
    if (!notes.length) { el.innerHTML = ""; return; }
    el.innerHTML = '<h2 class="titre-notes">Tes notes</h2><div class="elements">' + notes.map(function (n, i) {
      var la = n.cle && R && R.pieces.some(function (q) { return q.cle === n.cle; });
      return '<div class="element note-projet"><div class="tete-element">' + (n.traits ? '<i class="pic-crayon"></i>' : n.rep ? '<span class="pastille">' + E(n.rep) + "</span>" : "") + "<b>" + E(n.traits ? "Croquis" : n.nom || "Note") + "</b><small>" + jour(n.t) + "</small></div>" +
        (n.texte ? "<p>" + E(n.texte) + "</p>" : "") + (n.cle && !la ? '<p class="note">Cette pièce n\'est plus dans le projet.</p>' : "") +
        '<div class="actions-face">' + (n.traits ? '<button type="button" class="leger" data-voir="' + i + '">Revoir sur l\'image</button>' : la ? '<button type="button" class="leger" data-voir="' + i + '">Montrer la pièce</button>' : "") +
        '<button type="button" class="leger" data-oter="' + i + '">Supprimer</button></div></div>';
    }).join("") + "</div>";
    el.querySelectorAll("[data-voir]").forEach(function (b) { b.addEventListener("click", function () {
      var n = notes[+b.dataset.voir]; if (!n) return;
      if (n.traits) studio.croquis(n); else { if (studio.mode() !== "concevoir") studio.aller("concevoir"); choisir(n.cle); document.getElementById("studio").scrollIntoView({ block: "start" }); }
    }); });
    el.querySelectorAll("[data-oter]").forEach(function (b) { b.addEventListener("click", function () {
      var n = notes[+b.dataset.oter]; if (!n) return;
      A.dialogue(n.traits ? "Supprimer ce croquis ?" : "Supprimer cette note ?", n.texte || "Le croquis sera effacé du projet.", [
        { texte: "Supprimer", style: "danger", action: function () { ecrireNotes(notes.filter(function (x) { return x.id !== n.id; })); } }, { texte: "Garder", style: "leger" }]);
    }); });
  }

  // ------------------------------------------------------------ une feuille qui monte du bas de l'écran (versions, fichiers)
  function feuille(titre, corps) {
    var fond = document.createElement("div"); fond.className = "dialogue-fond";
    fond.innerHTML = '<div class="dialogue feuille" role="dialog" aria-modal="true" aria-labelledby="flT"><div class="tete-feuille"><h3 id="flT"></h3><button type="button" class="leger" data-fermer aria-label="Fermer"><i class="pic-fermer"></i></button></div><div class="corps-feuille"></div></div>';
    fond.querySelector("h3").textContent = titre; var c = fond.querySelector(".corps-feuille"); c.innerHTML = corps;
    function fermer() { if (fond.parentNode) fond.parentNode.removeChild(fond); if (window.fermerDialogue === retour) window.fermerDialogue = null; }
    function retour() { fermer(); return true; }
    fond.addEventListener("click", function (e) { if (e.target === fond) fermer(); });
    fond.querySelector("[data-fermer]").addEventListener("click", fermer);
    document.body.appendChild(fond); window.fermerDialogue = retour; fond.querySelector("[data-fermer]").focus();
    return { el: c, fermer: fermer };
  }

  // ------------------------------------------------------------ versions du projet
  // Ce qui a changé entre deux états du projet : [quoi, avant, maintenant].
  function differences(pa, pb) {
    var l = [], Ra, Rb;
    try { Ra = calcule(normal(A.copie(pa))); Rb = calcule(normal(A.copie(pb))); } catch (e) { return l; }
    function val(f, v) {
      if (f.teinte) { var tt = A.TEINTES.filter(function (t) { return t[0] === v; })[0]; return tt ? tt[1].toLowerCase() : "non"; }
      if (f.choix) { var o = f.choix.filter(function (c) { return (Array.isArray(c) ? c[0] : c) === v; })[0]; return o ? (Array.isArray(o) ? o[1] : A.MAT[o].court) : String(v); }
      return f.oui ? (v ? "oui" : "non") : f.cm ? A.cm(v) : A.fmt(v) + (f.unite ? " " + f.unite : "");
    }
    (A.CHAMPS[pb.gen] || []).forEach(function (f) { var a = (pa.params || {})[f.k], b = (pb.params || {})[f.k]; if (f.teinte || f.choix === A.FONDS) { a = a || ""; b = b || ""; } if (a !== b && a != null && b != null) l.push([f.nom, val(f, a), val(f, b)]); });
    function compte(Rx, re) { return Rx.pieces.filter(function (q) { return re.test(q.nom); }).length; }
    [["Étagères", /^Étagère/], ["Séparations", /^Séparation/], ["Portes", /^(Porte|Abattant)/], ["Tiroirs", /^Façade de tiroir/]].forEach(function (c) { var a = compte(Ra, c[1]), b = compte(Rb, c[1]); if (a !== b) l.push([c[0], String(a), String(b)]); });
    var na = Ra.debit.reduce(function (t, g) { return t + g.qte; }, 0), nb = Rb.debit.reduce(function (t, g) { return t + g.qte; }, 0);
    if (na !== nb) l.push(["Pièces à couper", String(na), String(nb)]);
    var ba = N.montant(Ra), bb = N.montant(Rb); if (ba !== bb) l.push(["Matériel à acheter", ba, bb]);
    return l;
  }
  function ouvrirVersions() {
    var b = A.charger(), l = (b.versions && b.versions[pr.id]) || [], h = '<p class="note">Chaque fois que tu enregistres le projet après l\'avoir changé, l\'état d\'avant est gardé ici. Les six derniers restent.</p>';
    if (!l.length) h += '<div class="element"><p>Pas encore de version. Enregistre le projet, change-le, puis enregistre de nouveau : l\'ancien état apparaîtra ici.</p></div>';
    h += '<div class="elements">' + l.map(function (v, i) {
      var d = differences(v.p, pr);
      return '<div class="element"><div class="tete-element"><b>Version du ' + jour(v.t) + "</b></div>" +
        (d.length ? '<ul class="diffs">' + d.map(function (x) { return "<li><span>" + E(x[0]) + "</span> " + E(x[1]) + ' <i class="pic-suivant"></i> <b>' + E(x[2]) + "</b></li>"; }).join("") + "</ul>" : '<p class="note">' + (A.signature(v.p) === A.signature(pr) ? "Identique au projet d'aujourd'hui." : "Des détails ont changé : formes, assemblage ou finition.") + "</p>") +
        '<div class="actions-face"><button type="button" class="leger" data-comparer="' + i + '">Comparer en 3D</button><button type="button" class="leger" data-reprendre="' + i + '">Reprendre cette version</button><button type="button" class="leger" data-copier="' + i + '">En faire un autre projet</button></div></div>';
    }).join("") + "</div>";
    var f = feuille("Versions du projet", h);
    f.el.querySelectorAll("[data-comparer]").forEach(function (bt) { bt.addEventListener("click", function () {
      var v = l[+bt.dataset.comparer], Rv = null; try { Rv = calcule(normal(A.copie(v.p))); } catch (e) { }
      f.fermer();
      if (!Rv || !studio.comparer({ R: Rv, nom: "Le " + jour(v.t) })) A.dialogue("Pas de comparaison ici", "L'image en 3D n'est pas disponible sur cet appareil. La liste de ce qui a changé reste dans «\u00a0Versions du projet\u00a0».", [{ texte: "Compris", style: "plein" }]);
    }); });
    f.el.querySelectorAll("[data-copier]").forEach(function (bt) { bt.addEventListener("click", function () { var v = l[+bt.dataset.copier]; f.fermer(); dupliquer(v.p); }); });
    f.el.querySelectorAll("[data-reprendre]").forEach(function (bt) { bt.addEventListener("click", function () {
      var v = l[+bt.dataset.reprendre]; f.fermer();
      retenir(); remettre(JSON.stringify(v.p)); pr.id = id || pr.id; normal(pr); lacher(); sauver(); champs(); tout();
      studio.dire("Version du " + jour(v.t) + " reprise. Enregistre pour la garder, ou annule.");
      document.getElementById("studio").scrollIntoView({ block: "start" });
    }); });
  }

  // ------------------------------------------------------------ fichiers : modèle 3D, plan de découpe, projet à envoyer
  function avecEchanges(fin) {
    if (window.Echanges) { fin(); return; }
    var s = document.createElement("script"); s.src = "echanges.js"; s.onload = fin;
    s.onerror = function () { A.dialogue("Pas possible ici", "Les fichiers n'ont pas pu être préparés.", [{ texte: "Compris", style: "plein" }]); };
    document.head.appendChild(s);
  }
  // Le fichier va au téléphone (dossier Téléchargements ou partage) ; sur le site, le navigateur le télécharge.
  function donner(nom, type, octets, zone) {
    var P = window.AplombFichiers;
    if (!P) {
      var u = URL.createObjectURL(new Blob([octets], { type: type })), a = document.createElement("a"); a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000); zone.innerHTML = '<p class="note" role="status">' + E(nom) + " est téléchargé.</p>"; return;
    }
    var b64 = Echanges.base64(octets);
    zone.innerHTML = '<p class="note" role="status">' + E(nom) + ' est prêt.</p><div class="actions-face"><button type="button" class="plein" data-g="garder">Enregistrer sur le téléphone</button><button type="button" class="leger" data-g="envoyer">Envoyer</button></div>';
    function envoyer() { var ok = false; try { ok = P.partager(nom, type, b64); } catch (e) { } if (!ok) zone.querySelector("p").textContent = "Le fichier n'a pas pu être préparé."; }
    zone.querySelector('[data-g="garder"]').addEventListener("click", function () {
      var ok = false; try { ok = P.enregistrer(nom, type, b64); } catch (e) { }
      if (ok) zone.querySelector("p").textContent = nom + " est rangé dans Téléchargements, dossier Aplomb."; else envoyer();
    });
    zone.querySelector('[data-g="envoyer"]').addEventListener("click", envoyer);
  }
  function ouvrirFichiers() {
    function ligne(cle, titre, texte, bouton) { return '<div class="element"><div class="tete-element"><b>' + titre + "</b></div><p>" + texte + '</p><div data-zone="' + cle + '"><div class="actions-face"><button type="button" class="leger" data-f="' + cle + '">' + bouton + "</button></div></div></div>"; }
    var f = feuille("Fichiers 3D et découpe",
      "<h4>Le modèle en 3D</h4>" + '<div class="elements">' +
      ligne("stl", "Fichier STL", "Lu par tous les logiciels 3D et les imprimantes 3D, pour une maquette par exemple. En millimètres.", "Préparer le STL") +
      ligne("3mf", "Fichier 3MF", "Le même modèle, où chaque pièce garde son nom, sa lettre et sa couleur.", "Préparer le 3MF") + "</div>" +
      "<h4>Le plan de découpe</h4>" + '<div class="elements">' +
      ligne("dxf", "Fichier DXF", "Pour une découpe laser ou numérique, ou pour l'atelier qui débite tes panneaux. Un calque pour le panneau, un pour les coupes, un pour les lettres.", "Préparer le DXF") + "</div>" +
      '<p class="note">Les fichiers 3D et le DXF décrivent les pièces à leurs cotes, sans les perçages ni la quincaillerie. Vérifie les cotes avant de lancer une découpe.</p>');
    var el = f.el;
    el.querySelectorAll("[data-f]").forEach(function (bt) { bt.addEventListener("click", function () {
      var cle = bt.dataset.f, zone = el.querySelector('[data-zone="' + cle + '"]'); bt.disabled = true;
      avecEchanges(function () {
        var E2 = window.Echanges, titre = pr.nom || leTitre(), base0 = E2.nomFichier(titre);
        try {
          if (cle === "stl") donner(base0 + ".stl", "application/octet-stream", E2.stl(E2.pieces(R, A), titre), zone);
          else if (cle === "3mf") donner(base0 + ".3mf", "application/octet-stream", E2.troisMF(E2.pieces(R, A), titre), zone);
          else if (cle === "dxf") { var d = E2.dxf(R); if (!d.plans) { zone.innerHTML = '<p class="note" role="status">Rien à découper dans du neuf : pas de plan à donner.</p>'; return; } donner(base0 + "-decoupe.dxf", "application/octet-stream", E2.utf8(d.texte), zone); }
        } catch (e) { zone.innerHTML = '<p class="note" role="status">Le fichier n\'a pas pu être préparé.</p>'; }
      });
    }); });
  }
  // Le meuble complet, pour quelqu'un d'autre : un lien qui le contient, ou un fichier. Tel qu'il est à l'écran, même pas encore enregistré.
  function ouvrirPartage() {
    var P = window.AplombFichiers, titre = pr.nom || leTitre(), lien = "", d = R.dims, cotes = [d[0], d[2], d[1]].map(function (v) { return A.cm(v).replace(" cm", ""); }).join(" × ") + " cm";
    var f = feuille("Partager ce meuble",
      '<p>Ton ami reçoit le meuble complet : le dessin, les cotes, la matière, les portes et les tiroirs. Il peut le modifier et le construire de son côté, sans toucher au tien.</p>' +
      '<div class="elements"><div class="element"><div class="tete-element"><b>Par un lien</b></div><p>Il s\'ouvre sur n\'importe quel téléphone ou ordinateur, même sans Aplomb.</p><div data-zone="lien"><div class="actions-face"><button type="button" class="plein" data-lien="envoyer" disabled><i class="pic-partager"></i> Envoyer le lien</button>' + (P ? "" : '<button type="button" class="leger" data-lien="copier" disabled>Copier le lien</button>') + '</div></div><p class="note" role="status" data-dit="lien"></p></div>' +
      '<div class="element"><div class="tete-element"><b>Par un fichier</b></div><p>À garder, ou à joindre à un mail. Il s\'ouvre dans Aplomb.</p><div data-zone="projet"><div class="actions-face"><button type="button" class="leger" data-f="projet">Préparer le fichier</button></div></div></div></div>' +
      '<p class="note" style="margin-top:14px">Tes notes, tes croquis et ta discussion restent chez toi. Pour que le lien soit court, le meuble est gardé en ligne, sans ton nom : seules les personnes qui ont le lien peuvent le voir.</p>');
    var el = f.el, dit = el.querySelector('[data-dit="lien"]'), bE = el.querySelector('[data-lien="envoyer"]'), bC = el.querySelector('[data-lien="copier"]');
    function texte() { return "Mon meuble « " + titre + " » (" + cotes + "), à voir en 3D, à modifier et à construire avec Aplomb :"; }
    function copier() {
      function dite(ok) { dit.textContent = ok ? "Lien copié : colle-le dans ton message." : "Le lien n'a pas pu être copié."; }
      function ancienne() { var t = document.createElement("textarea"), ok = false; t.value = lien; t.style.cssText = "position:fixed;opacity:0"; el.appendChild(t); t.select(); try { ok = document.execCommand("copy"); } catch (e) { } t.remove(); dite(ok); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lien).then(function () { dite(true); }, ancienne); else ancienne();
    }
    dit.textContent = "Je prépare le lien…";
    avecEchanges(function () { setTimeout(function () {   // la feuille d'abord, le calcul du lien ensuite
      var ici = /^http/.test(location.protocol) ? location.href.split("#")[0].split("?")[0].replace(/guides\/[^\/]*$/, "") : "";
      Echanges.lienPartage(pr, ici).then(function (l) {
        lien = l.lien; bE.disabled = false; if (bC) bC.disabled = false;
        dit.textContent = l.court ? "" : lien.length > 12000 ? "Ce lien est très long : certaines messageries pourraient le couper. Le fichier est plus sûr." : "Le lien court n'est pas disponible pour l'instant : celui-ci est plus long, il contient tout le meuble. Il marche pareil.";
      });
    }, 60); });
    bE.addEventListener("click", function () {
      if (P) { var ok = false; try { ok = P.partagerTexte(texte() + "\n" + lien); } catch (e) { } if (!ok) dit.textContent = "Le partage n'a pas pu s'ouvrir."; }
      else if (navigator.share) navigator.share({ title: titre, text: texte(), url: lien }).catch(function (e) { if (!e || e.name !== "AbortError") copier(); });
      else copier();
    });
    if (bC) bC.addEventListener("click", copier);
    el.querySelector('[data-f="projet"]').addEventListener("click", function () {
      var zone = el.querySelector('[data-zone="projet"]'); this.disabled = true;
      avecEchanges(function () { try { donner(Echanges.nomFichier(titre) + ".aplomb.json", "application/json", Echanges.utf8(Echanges.fichierProjet(pr)), zone); } catch (e) { zone.innerHTML = '<p class="note" role="status">Le fichier n\'a pas pu être préparé.</p>'; } });
    });
  }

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
  if (!general) document.body.classList.add("avec-etapes");
  function reglage(html) { return general ? '<div class="reglages" hidden>' + html + "</div>" : html; }
  function nr() { return general ? "" : n(); }   // une partie cachée ne prend pas de numéro
  app.innerHTML =
    '<div class="barre-projet"><button type="button" class="leger retour" id="hRetour" aria-label="Retour"><i class=pic-retour></i></button>' +
    // Le nom du projet tient dans la barre : l'image du meuble commence juste dessous (Nico, 02/01/2027).
    (general ? '<span class="etat" id="etat"></span>' : '<div class="qui"><h1>' + E(titre) + '</h1><span class="etat" id="etat"></span></div>') + '<button type="button" class="leger retour" id="hPartager" aria-label="Partager ce meuble"><i class=pic-partager></i></button><button type="button" class="plein" id="hEnregistrer">Enregistrer</button></div>' +
    (general ? '<header><h1>' + E(titre) + '</h1><p>' + E(md ? md.resume : "") + '</p></header>' + dejaFaits + '<p class="gratuit">Gratuit et sans connexion : tout se calcule dans ton téléphone.</p>' : dejaFaits) +
    StudioAtelier.html(general, general ? "" : A.parcours("concevoir", meuble, meuble || pr.gen === "plateau")) + '<div id="alertes"></div>' +
    // ---- Concevoir
    '<section id="partie-concevoir" role="tabpanel" aria-labelledby="onglet-concevoir" data-groupe="concevoir">' +
    '<p class="note aide-vue">' + (general ? "Fais tourner le meuble au doigt, écarte les pièces, touche-en une pour voir ses cotes." : "Tire une cote au doigt pour changer la taille, ou touche-la pour la taper. Touche une pièce pour la changer.") + "</p>" +
    '<div id="ditDessin"></div><div id="piece"></div><div id="rapides" data-pour="concevoir"></div>' + (md ? "" : '<div id="chat" data-pour="concevoir"></div>') +
    '<div class="chiffres" id="chiffres"></div>' + (general ? "" : '<div id="notes"></div>') +
    (meuble && !general ? '<p class="raccourcis" data-pour="concevoir"><a class="bouton leger" href="#sectionFormes">Plan 2D <i class=pic-fleche-bas></i></a></p><p class="raccourcis" data-pour="equiper"><a class="bouton leger" href="#sectionFace">Portes et tiroirs <i class=pic-fleche-bas></i></a><a class="bouton leger" href="#sectionAssemblage">Assemblage <i class=pic-fleche-bas></i></a></p>' : "") +
    reglage('<div data-pour="concevoir"><h2>' + nr() + 'Tes cotes</h2><div class="panneau-cotes"><div id="champs"></div>' + (meuble ? "" : '<div id="face"></div>') +
    '<div class="actions-cotes"><button type="button" id="annuler" class="leger" disabled><i class=pic-annuler></i> Annuler</button>' +
    '<button type="button" id="retablir" class="leger" style="display:none">Remettre les pièces retirées</button>' +
    (pr.gen === "meuble" || pr.gen === "dessin" || pr.gen === "plateau" ? '<button type="button" class="leger" id="redessiner"><i class=pic-crayon></i> ' + (pr.gen === "meuble" ? "Dessiner à partir de ce modèle" : "Reprendre mon dessin") + '</button>' : "") +
    (md ? '<button type="button" id="defaut" class="leger">Cotes de départ</button>' : "") + '</div></div>' +
    (meuble || pr.gen === "plateau" ? '<h2 id="sectionFormes">' + nr() + (pr.gen === "plateau" ? 'Plan : dimensions et angles' : 'Plan 2D : dimensions et angles') + '</h2><div class="panneau-cotes"><div id="formes"></div></div>' : "") + (general ? "" : '<p class="suite-etape"><button type="button" class="plein" data-suite="' + (meuble ? "equiper" : "construire") + '">' + (meuble ? "Suite : portes, tiroirs, assemblage" : "Suite : découpe et montage") + ' <i class=pic-suivant></i></button></p>') + "</div>" +
    (meuble ? '<div data-pour="equiper">' + (num = 0, "") + '<h2 id="sectionFace">' + nr() + 'Portes, tiroirs et étagères</h2><div class="panneau-cotes"><div id="face"></div></div>' +
      '<h2 id="sectionAssemblage">' + nr() + 'Assembler les pièces</h2><div id="assemblage"></div>' + (general ? "" : '<p class="suite-etape"><button type="button" class="plein" data-suite="construire">Suite : découpe et montage <i class=pic-suivant></i></button></p>') + "</div>" : "")) + "</section>" +
    // ---- Tester (studio.js remplit)
    '<section id="partie-tester" role="tabpanel" aria-label="Tester" hidden></section>' +
    // ---- Construire : l'étape du film, puis la notice complète
    '<section id="partie-construire" role="tabpanel" aria-labelledby="onglet-construire" hidden><div class="etape-film" id="etapeEnCours"></div>' + (num = 0, "") +
    '<p class="vers-guide"><button type="button" id="guideComplet" class="plein"><i class=pic-livre></i> Lire le guide complet</button><span>Chaque étape en détail, avec les schémas cotés et les images du montage.</span></p>' +
    '<h2>' + n() + 'Ce qu\'il faut acheter</h2><div id="achats"></div>' +
    '<div id="restes"></div>' +
    '<h2>' + n() + 'Les pièces à couper</h2><div id="debit"></div>' +
    '<h3>Plan de découpe</h3><p class="note">Présente ce plan au magasin pour les coupes droites. Le trait de scie (4 mm) est compté. Touche un panneau pour l\'agrandir.</p><div id="plans"></div><p><button type="button" id="pdfDecoupe" class="leger"><i class=pic-document></i> Imprimer en A4 ou garder en PDF</button></p>' +
    (meuble ? '<h2 id="sectionPercage">' + n() + 'Plans de perçage</h2><p class="note">Touche une planche pour l\'ouvrir. Un trait passe par chaque trou et mène à sa distance, notée au bord, en millimètres, depuis le point jaune. Un signe plein : on perce de part en part.</p><div id="percages"></div><p><button type="button" id="pdfPercage" class="leger"><i class=pic-document></i> Imprimer en A4 ou garder en PDF</button></p>' : "") +
    '<h2>' + n() + 'Les outils</h2><div id="outils"></div>' +
    '<h2>' + n() + 'Le montage, étape par étape</h2><aside class="attention" id="securite"></aside><div id="etapes"></div>' +
    '<h2>C\'est réussi si</h2><p id="controle"></p></section>' +
    '<div class="pied-projet"><button type="button" id="enregistrer" class="plein">Enregistrer le projet</button>' +
    '<button type="button" id="chantier" class="leger">Créer mon chantier avec cette liste</button>' +
    '<button type="button" id="partager" class="leger"><i class=pic-partager></i> Partager ce meuble</button>' +
    '<button type="button" id="dupliquer" class="leger">Dupliquer ce projet</button>' +
    '<button type="button" id="versions" class="leger"><i class=pic-horloge></i> Versions du projet</button>' +
    '<button type="button" id="fichiers" class="leger"><i class=pic-cube></i> Fichiers 3D et découpe</button>' +
    (general ? "" : '<button type="button" id="apprendre" class="leger"><i class=pic-info></i> Revoir le didacticiel</button>') +
    '<a class="bouton leger" href="atelier.html">Tous mes projets</a></div>' + (general ? "" : '<p class="gratuit">Gratuit et sans connexion : tout se calcule dans ton téléphone.</p>');

  var vue = document.getElementById("vue");
  // L'image en 3D et ses onglets : ils demandent, la page change le projet.
  var avantEssai = null;
  studio = StudioAtelier.creer({
    general: general, dessiner: dessiner,
    lire: function () { return { pr: pr, R: R }; },
    notes: function () { return notes; }, noter: noter, changerNote: changerNote,
    choisir: function (cle) { choisir(cle); },
    annuler: function () { voyager(annuler, refaits); }, refaire: function () { voyager(refaits, annuler); },
    changer: function (fn) { retenir(); fn(pr); sauver(); champs(); tout(); if (sel) choisir(sel); },
    // Pendant qu'on tire une cote : chaque essai repart du projet d'avant le geste, rien n'est gardé.
    essai: function (fn) { if (avantEssai) remettre(avantEssai); else avantEssai = JSON.stringify(pr); fn(pr); R = calcule(pr); studio.maj(true); },
    valider: function () { if (!avantEssai) return; retenir(avantEssai); avantEssai = null; sauver(); champs(); tout(); if (sel) choisir(sel); },
    abandon: function () { if (!avantEssai) return; remettre(avantEssai); avantEssai = null; tout(); },
    // La pièce choisie d'un meuble dessiné : ce que le doigt peut déplacer (une séparation, une étagère).
    trait: function (q) { return A.traitDe(pr, q); },
    deplacer: function (sorte, idp, v) {
      if (pr.gen === "dessin") { var x = A.deplacerTrait(pr, idp, sorte === "t" ? v - A.MAT[pr.params.mat].ep / 2 : v, avantEssai ? 18 : 0); if (x.pr) pr = x.pr; return; }
      var l = sorte === "t" ? pr.layout.etageres : pr.layout.montants, i = -1; l.forEach(function (x, k) { if (String(x.id) === String(idp)) i = k; });
      if (i >= 0) deplacer(sorte, i, sorte === "t" ? fz(v - A.MAT[pr.params.mat].ep / 2) : v / pr.params.L);
    },
    eclate: function (oui) { eclate2d = oui; dessinerVue(); },
    montre: function (m) { if (m === "construire") notice(); else if (m === "concevoir" && meuble && !general) face(); if (window.adapterTableaux) window.adapterTableaux(); }
  });
  // Un lien vers une partie rangée dans un autre onglet l'ouvre d'abord.
  app.addEventListener("click", function (ev) {
    var a = ev.target.closest('a[href^="#section"]'), but = a && document.getElementById(a.getAttribute("href").slice(1)), s = but && but.closest('[role="tabpanel"]');
    if (!s) return; var pour = but.closest("[data-pour]"), gr = pour ? pour.dataset.pour : s.id.replace("partie-", "");
    if (s.hidden || !general && studio.groupe() !== gr) studio.aller(gr, true);
    ev.preventDefault(); but.scrollIntoView();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !document.querySelector(".fenetre3d")) studio.reculer(); });
  document.getElementById("annuler").addEventListener("click", function () {
    voyager(annuler, refaits);
  });
  var bd = document.getElementById("defaut");
  if (bd) bd.addEventListener("click", function () { retenir(); var n = A.depuisModele(pr.modele); n.id = pr.id; n.nom = pr.nom; pr = n; choix = null; sauver(); champs(); tout(); });
  // Le dessin prend la place de cette page : il garde le brouillon, et sa flèche retour ramène ici.
  function dessiner() { sauver(); location.replace("atelier.html?dessin=1&retour=projet&id=" + encodeURIComponent(pr.id)); }
  var bDessin = document.getElementById("redessiner"); if (bDessin) bDessin.addEventListener("click", dessiner);
  app.addEventListener("click", function (ev) { var g = ev.target.closest && ev.target.closest(".panneau-plan"); if (g) { var m = g.parentNode.dataset.panneau.split("|"); agrandirPanneau(m[0], +m[1]); } });
  app.addEventListener("click", function (ev) { var b = ev.target.closest("[data-suite]"); if (!b) return; studio.aller(b.dataset.suite); document.getElementById("studio").scrollIntoView({ block: "start" }); });
  // Ce que la lecture du dessin a décidé se dit une fois, sous l'image.
  if (repris) { document.getElementById("ditDessin").innerHTML = '<p class="fait"><i class=pic-info></i> ' + repris.dit.map(E).join(" ") + " « Annuler » remet tout comme avant.</p>"; majAnnuler(); }
  try { var dd = JSON.parse(sessionStorage.getItem("aplomb-dessin-dit") || "null"); sessionStorage.removeItem("aplomb-dessin-dit"); if (dd && dd.id === pr.id && dd.dit.length) document.getElementById("ditDessin").innerHTML = '<p class="fait"><i class=pic-info></i> ' + dd.dit.map(E).join(" ") + "</p>"; } catch (e) { }
  // Un L dessiné avant la 1.76 : son aile s'ouvre par le bout. On propose l'intérieur, sans rien changer tant qu'on ne le demande pas.
  function proposerAile() {
    var d = document.getElementById("ditDessin"); if (general || pr.gen !== "dessin" || pr.params.aile || !A.aileAuto(pr)) return;
    var b = document.createElement("div"); b.className = "fait proposer"; b.innerHTML = '<p><i class=pic-info></i> L\'aile de ce L s\'ouvre par son bout. Tu peux l\'ouvrir sur son long côté, vers l\'intérieur.</p><div class="actions-face"><button type="button" class="noir">L\'ouvrir vers l\'intérieur</button><button type="button" class="leger">Laisser ainsi</button></div>'; d.appendChild(b);
    b.querySelectorAll("button").forEach(function (x, i) { x.addEventListener("click", function () { retenir(); pr.params.aile = i ? "devant" : "interieur"; if (!i) pr.params.joues = true; b.remove(); sauver(); champs(); tout(); }); });
  }
  proposerAile();
  document.getElementById("chantier").addEventListener("click", creerChantier);
  // Le guide complet lit le projet tel qu'il est ici, brouillon compris ; un modèle pas encore touché s'ouvre à ses cotes de départ.
  document.getElementById("guideComplet").addEventListener("click", function () {
    if (!general) sauver(); var b = A.charger(), garde = b.projets[pr.id] || (b.brouillons || {})[pr.id];
    location.href = "guide-meuble.html?" + (garde && !general || !slug ? "id=" + encodeURIComponent(pr.id) + "&brouillon=1" : "modele=" + encodeURIComponent(slug));
  });
  document.getElementById("dupliquer").addEventListener("click", function () { dupliquer(); });
  document.getElementById("versions").addEventListener("click", ouvrirVersions);
  document.getElementById("fichiers").addEventListener("click", ouvrirFichiers);
  ["partager", "hPartager"].forEach(function (i) { document.getElementById(i).addEventListener("click", ouvrirPartage); });
  // Les feuilles A4 (feuilles.js) : la découpe à donner au magasin, le perçage à poser sur l'établi.
  document.getElementById("pdfDecoupe").addEventListener("click", function () {
    // Un dessin fait dans la page (canvas) ne se recopie pas : on l'envoie en image, sur fond blanc même en sombre.
    var vue = document.getElementById("eclate"), image = document.createElement("canvas"), c = image.getContext("2d"), src = "";
    try { image.width = vue.width; image.height = vue.height; c.fillStyle = "#fff"; c.fillRect(0, 0, image.width, image.height); c.drawImage(vue, 0, 0); src = image.toDataURL("image/png"); } catch (e) { }
    Feuilles.imprimer("Plan de découpe, " + pr.nom, Feuilles.decoupe(R, pr, src));
  });
  if (meuble) document.getElementById("pdfPercage").addEventListener("click", function () { Feuilles.imprimer("Plan de perçage, " + pr.nom, Feuilles.percage(R, pr)); });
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
  majEtat(brouillonTrouve ? "Brouillon retrouvé" : null);
  // L'étape demandée depuis la page de dessin.
  if (!general && /^#(equiper|construire|tester)$/.test(location.hash) && (meuble || location.hash !== "#equiper")) setTimeout(function () { studio.aller(location.hash.slice(1), true); }, 0);

  // ------------------------------------------------------------ les réglages
  var horsLimite = null;   // la dernière cote tapée hors limites : { k, texte }, dite sous son champ
  function champs() {
    var c = document.getElementById("champs"), p = pr.params, h = "";
    h += '<div class="ligne"><label>Nom du projet</label><input type="text" data-nom value="' + E(pr.nom || "") + '"></div>';
    (A.CHAMPS[pr.gen] || []).forEach(function (f) {
      if (f.si && !f.si(f.projet ? pr : p)) return;
      if (f.oui) { h += '<label class="case"><input type="checkbox" data-k="' + f.k + '"' + (p[f.k] ? " checked" : "") + '> ' + E(f.nom) + '</label>'; return; }
      if (f.teinte) { h += pastilles(f.nom, p[f.k] || "", "data-k=\"" + f.k + "\"", "Non"); return; }
      h += '<div class="ligne"><label>' + E(f.nom) + (f.note ? '<small>' + E(f.note) + '</small>' : "") + '</label>';
      if (f.choix) {
        h += '<select data-k="' + f.k + '">' + f.choix.map(function (o) {
          var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : A.MAT[o].court;
          return '<option value="' + v + '"' + ((p[f.k] || f.defaut || "") === v ? " selected" : "") + '>' + E(t) + '</option>';
        }).join("") + '</select>';
      } else {
        var v = f.cm ? p[f.k] / 10 : p[f.k];
        h += '<input type="number" inputmode="decimal" data-k="' + f.k + '" value="' + v + '" step="' + (f.cm ? 0.5 : 1) + '"><span class="unite">' + (f.cm ? "cm" : f.unite || "") + '</span>';
      }
      h += '</div>';
      if (horsLimite && horsLimite.k === f.k) h += '<p class="note limite" role="status">' + E(horsLimite.texte.charAt(0).toUpperCase() + horsLimite.texte.slice(1)) + ". La cote est ramenée à cette limite.</p>";
    });
    c.innerHTML = h; horsLimite = null;
    c.querySelectorAll("button[data-k]").forEach(function (b) { b.addEventListener("click", function () { retenir(); p[b.getAttribute("data-k")] = b.getAttribute("data-val"); sauver(); champs(); tout(); }); });
    c.querySelectorAll("select[data-k], input[data-k]").forEach(function (el) {
      el.addEventListener("change", function () {
        var k = el.getAttribute("data-k"), f = A.CHAMPS[pr.gen].filter(function (x) { return x.k === k; })[0];
        retenir(); horsLimite = null;
        if (f.oui) p[k] = el.checked;
        else if (f.choix) { p[k] = el.value; if (k === "aile" && p[k] === "interieur") p.joues = true; }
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
    if (nom) nom.addEventListener("change", function () { pr.nom = nom.value.trim() || (md ? md.court : "Mon meuble"); nom.value = pr.nom; app.querySelector("h1").textContent = leTitre(); sauver(); });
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
  // ------------------------------------------------------------ les cases choisies : une ou plusieurs, sur les deux sortes de meuble
  // Toucher une case la choisit, la toucher encore la laisse. Une fois un équipement posé, la case suivante ouvre un nouveau choix.
  var choisies = [], pose = false, motCases = "";
  function lacher() { choix = null; choisies = []; pose = false; motCases = ""; }
  // Toutes les cases, en mm et en fractions : { x0, x1, z0, z1, rect, type, cel, point, f (la case du modèle) }.
  function lesCases() {
    var p = pr.params, L = p.L, H = p.H;
    if (pr.gen === "dessin") return ((R && R.cases) || []).map(function (c) { return { x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1, rect: c.rect, type: c.type, cel: c.type === "ouvert" ? null : c.cel, aile: c.aile, coin: c.coin, point: [(c.coin === "gauche" ? c.x1 - 15 : c.x0 + 15) / L, (c.z0 + 15) / H] }; });
    var lay = pr.layout, gros = A.cases(lay, true);
    return A.cases(lay).map(function (c) {
      var b = bornes(c), g = grosseDe(c, gros), t = A.typeCase(pr, g);
      return { x0: b[0], x1: b[1], z0: b[2], z1: b[3], rect: c.rect, type: t, cel: t === "ouvert" ? null : A.celluleDe(pr, g), point: [(c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2], f: c, g: g };
    });
  }
  function bornes(c) { var p = pr.params, L = p.L, H = p.H, e = A.MAT[p.mat].ep, s = A.socleDe(p); return [c.x0 <= 0.001 ? e : c.x0 * L + e / 2, c.x1 >= 0.999 ? L - e : c.x1 * L - e / 2, c.y0 <= 0.001 ? s + e : zf(c.y0) + e / 2, c.y1 >= 0.999 ? H - e : zf(c.y1) - e / 2]; }
  // L'emprise de plusieurs cases, en mm ; rect : une seule porte peut les fermer.
  function empriseDe(l) {
    if (pr.gen === "dessin") return A.empriseDessin(l, R.obstacles);
    var b = A.emprise(l.map(function (c) { return c.f; })), m = bornes(b); return { x0: m[0], x1: m[1], z0: m[2], z1: m[3], rect: b.rect, f: b };
  }
  // Une grande porte se choisit d'un bloc : ses cases vont ensemble.
  function avecGroupe(l, idx) { var r = idx.slice(); idx.forEach(function (i) { var c = l[i]; if (c && c.cel && c.cel.avec) l.forEach(function (d, j) { if (d.cel === c.cel && r.indexOf(j) < 0) r.push(j); }); }); return r; }
  function toucherCase(i) {
    var l = lesCases(), g = avecGroupe(l, [i]), deja = choisies.indexOf(i) >= 0; choix = null; motCases = "";
    if (deja) choisies = choisies.filter(function (j) { return g.indexOf(j) < 0; });
    else { if (pose) choisies = []; g.forEach(function (j) { if (choisies.indexOf(j) < 0) choisies.push(j); }); }
    pose = false; face();
  }
  function etendre(quoi) {
    var l = lesCases(), s = choisies.map(function (i) { return l[i]; }).filter(Boolean), r = [];
    if (quoi === "aucune") { lacher(); face(); return; }
    l.forEach(function (c, i) {
      var mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2;
      if (quoi === "toutes" || s.some(function (d) { return quoi === "rangee" ? mz > d.z0 && mz < d.z1 || (d.z0 + d.z1) / 2 > c.z0 && (d.z0 + d.z1) / 2 < c.z1 : mx > d.x0 && mx < d.x1 || (d.x0 + d.x1) / 2 > c.x0 && (d.x0 + d.x1) / 2 < c.x1; })) r.push(i);
    });
    choix = null; choisies = avecGroupe(l, r); pose = false; motCases = ""; face();
  }
  // Pose un équipement dans les cases choisies. grande : une seule porte sur toutes ; sinon chaque case a le sien, à sa taille.
  function equiper(type, grande) {
    var l = lesCases(), s = choisies.map(function (i) { return l[i]; }).filter(Boolean), lay = pr.layout; if (!s.length) return;
    var em = grande ? empriseDe(s) : null; if (grande && !em.rect) return;
    retenir(); motCases = "";
    var bonnes = type === "ouvert" ? s : s.filter(function (c) { return c.rect; }), garde = {}, modele = s.filter(function (c) { return c.type === "porte" && c.cel.porte; })[0];
    if (bonnes.length < s.length) motCases = s.length - bonnes.length > 1 ? "Les cases qui ne sont pas des rectangles restent ouvertes." : "Une case n'est pas un rectangle : elle reste ouverte.";
    // Une étagère au bord d'une porte ou d'un tiroir devient fixe : elle porte la façade.
    if (type !== "ouvert" && pr.gen === "meuble") (grande ? [em.f] : bonnes.map(function (c) { return c.f; })).forEach(function (c) {
      lay.etageres.forEach(function (t) { if ((Math.abs(t.y - c.y0) < 1e-3 || Math.abs(t.y - c.y1) < 1e-3) && t.x0 < c.x1 - 1e-3 && t.x1 > c.x0 + 1e-3) t.fixe = true; });
    });
    // Ce qui était dans ces cases s'en va, sauf ce qui est déjà ce qu'on demande : ses réglages restent.
    var gros = pr.gen === "meuble" ? A.cases(lay, true) : null, L = pr.params.L, H = pr.params.H;
    function zone(c) { return gros ? grosseDe(c.f, gros) : { x0: c.x0 / L, x1: c.x1 / L, y0: c.z0 / H, y1: c.z1 / H }; }
    var zones = s.map(zone);
    pr.cellules = (pr.cellules || []).filter(function (q) {
      if (!zones.some(function (z) { return A.dansCase(q, z); })) return true;
      if (!grande && q.type === type && !q.avec && type !== "ouvert" && !garde[q.id]) { garde[q.id] = 1; return true; } return false;
    });
    function neuve(pt, plus) { var q = { x: pt[0], y: pt[1], type: type }; if (type === "porte" && modele) q.porte = A.copie(modele.cel.porte); for (var k in plus) q[k] = plus[k]; pr.cellules.push(q); }
    if (type !== "ouvert") {
      if (grande) neuve(bonnes[0].point, bonnes.length > 1 ? { avec: bonnes.slice(1).map(function (c) { return c.point; }) } : null);
      else bonnes.forEach(function (c) { var z = zone(c); if (!pr.cellules.some(function (q) { return A.dansCase(q, z); })) neuve(c.point); });
    }
    A.identifier(pr); pose = true; sauver(); tout(true); face();
  }
  // Dans un meuble dessiné, l'étagère ou la séparation devient un trait de la face, d'un bord à l'autre de la case.
  function couperDessin(a) {
    var l = lesCases(), s = choisies.map(function (i) { return l[i]; }).filter(function (c) { return c && c.rect && (a !== "couperA" || c.aile || c.coin) && !(a === "couperV" && c.aile); }), L = pr.params.L, H = pr.params.H; if (!s.length) return; retenir();
    function f(v, T) { return Math.round(v / T * 1e5) / 1e5; }
    // L'aile d'un L : sa séparation va d'un long côté à l'autre, au milieu de la plus grande place qui reste de l'avant vers le fond.
    function aileDe(c) { return (R.ailes || []).filter(function (w) { return c.coin ? w.droite === (c.coin === "droite") : c.x0 > w.x0 - 15 && c.x1 < w.x1 + 15; })[0]; }
    s.forEach(function (c) { var x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2, w = c.coin || c.aile ? aileDe(c) : null;
      if (a === "couperA") {
        if (!w) return; var y = [w.y0 + 18].concat((w.cloisons || []).filter(function (o) { return o.z0 < z && o.z1 > z; }).map(function (o) { return o.y; }), [w.y1]).sort(function (u, v) { return u - v; }), k = 0; y.forEach(function (v, i) { if (i && v - y[i - 1] > y[k + 1] - y[k]) k = i - 1; });
        pr.cloisons = (pr.cloisons || []).concat([{ d: !!w.droite, y: f((y[k] + y[k + 1]) / 2, pr.params.P), z: [f(c.z0, H), f(c.z1, H)] }]); return;
      }
      // Dessiné partie par partie, le coin se partage de même : un trait dans le fond, un dans l'aile jusqu'à sa première séparation. Ils ne font qu'une planche.
      if (a === "couperH" && pr.parties && c.coin) {
        var xa = c.x0, xb = c.x1, zc = f(z, H);
        (R.ailes || []).forEach(function (o) {
          if (Math.min(c.x1, o.x1) - Math.max(c.x0, o.x0) < 30 || z < (o.bas || 0) || z > (o.haut || H)) return;
          var y0 = (o.cloisons || []).reduce(function (m, s) { return s.z0 < z && s.z1 > z ? Math.max(m, s.y) : m; }, 0), t = { a: [f(o.x0, L), zc], b: [f(o.x1, L), zc], v: o.droite ? "gauche" : "droite" };
          if (y0) t.y = [f(y0, pr.params.P), 1]; if (o.droite) xb = o.x0; else xa = o.x1; pr.dessin.segments.push(t); });
        pr.dessin.segments.push({ a: [f(xa, L), zc], b: [f(xb, L), zc] }); return;
      }
      if (c.coin && w) x = w.droite ? (c.x0 + w.x0) / 2 : (w.x1 + c.x1) / 2;
      pr.dessin.segments.push(a === "couperH" ? { a: [f(c.x0, L), f(z, H)], b: [f(c.x1, L), f(z, H)] } : { a: [f(x, L), f(c.z0, H)], b: [f(x, L), f(c.z1, H)] }); });
    lacher(); sauver(); tout(true); face();
  }
  function couper(a) {   // chaque case choisie en deux, par une étagère ou une séparation
    if (pr.gen === "dessin") { couperDessin(a); return; }
    var l = lesCases(), s = choisies.map(function (i) { return l[i]; }).filter(Boolean).map(function (c) { return c.f; }), lay = pr.layout; retenir();
    s.forEach(function (c) {
      var mx = (c.x0 + c.x1) / 2, my = (c.y0 + c.y1) / 2;
      if (a === "couperH") lay.etageres.push({ y: my, x0: c.x0, x1: c.x1 }); else lay.montants.push({ x: mx, y0: c.y0, y1: c.y1 });
      function dans(z) { return z[0] > c.x0 && z[0] < c.x1 && z[1] > c.y0 && z[1] < c.y1; }
      var b = a === "couperH" ? [mx, (c.y0 * 3 + c.y1) / 4] : [(c.x0 * 3 + c.x1) / 4, my], h = a === "couperH" ? [mx, (c.y0 + c.y1 * 3) / 4] : [(c.x0 + c.x1 * 3) / 4, my];
      // La porte ou les tiroirs restent dans la moitié du bas ou de gauche ; une grande porte couvre les deux.
      (pr.cellules || []).forEach(function (q) {
        var plus = null; if (q.avec) { q.avec = q.avec.map(function (z) { if (!dans(z)) return z; plus = h; return b; }); }
        if (dans([q.x, q.y])) { q.x = b[0]; q.y = b[1]; if (q.avec) plus = h; } if (plus) q.avec.push(plus);
      });
    });
    lacher(); sauver(); tout(true); face();
  }
  // Ce qu'on peut faire des cases choisies.
  function panneauCases(bloc) {
    var l = lesCases(), s = choisies.map(function (i) { return l[i]; }).filter(Boolean), meubleDe = pr.gen === "meuble", h = "";
    if (!s.length) {
      h = '<div class="actions-face"><button type="button" class="leger" data-e="toutes">Toutes les cases</button>' + (meubleDe ? '<button type="button" data-a="etagere" class="leger">+ Étagère</button><button type="button" data-a="separation" class="leger">+ Séparation</button>' : "") + "</div>";
    } else {
      var em = s.length > 1 ? empriseDe(s) : null, cels = []; s.forEach(function (c) { if (c.cel && cels.indexOf(c.cel) < 0) cels.push(c.cel); });
      var type = s.every(function (c) { return c.type === s[0].type; }) ? s[0].type : "", une = type === "porte" && cels.length === 1 && s.length > 1 && !!cels[0].avec, plus = s.length > 1, droites = s.filter(function (c) { return c.rect; }).length;
      h = '<div class="tete-cases"><b>' + (plus ? s.length + " cases choisies" : "1 case choisie") + "</b><small>" + (plus ? "" : A.cm(s[0].x1 - s[0].x0) + " × " + A.cm(s[0].z1 - s[0].z0)) + '</small><button type="button" class="leger" data-e="aucune">Désélectionner</button></div>';
      h += '<div class="actions-face etendre">' + [["rangee", "Toute la rangée"], ["colonne", "Toute la colonne"], ["toutes", "Toutes les cases"]].map(function (o) { return '<button type="button" class="leger" data-e="' + o[0] + '">' + o[1] + "</button>"; }).join("") + "</div>";
      var ailes = s.filter(function (c) { return c.aile; }).length;
      if (ailes < s.length) h += '<div class="actions-face poser-cases">' + [["porte", plus ? "Une porte par case" : "Porte", type === "porte" && !une, !droites]].concat(plus ? [["grande", "Une grande porte", une, !em.rect]] : [], [["tiroirs", "Tiroirs", type === "tiroirs", !droites], ["ouvert", plus ? "Vider les cases" : "Ouverte", type === "ouvert", false]]).map(function (o) {
        return '<button type="button" data-type="' + o[0] + '" class="' + (o[2] ? "noir" : "leger") + '" aria-pressed="' + !!o[2] + '"' + (o[3] ? " disabled" : "") + ">" + o[1] + "</button>"; }).join("") + "</div>";
      if (motCases) h += '<p class="note" role="status">' + E(motCases) + "</p>";
      else if (s.some(function (c) { return c.coin; })) h += '<p class="note">Cette case fait le tour du coin du meuble. Une porte ou des tiroirs y ajoutent une séparation, au coin.</p>';
      else if (ailes) h += '<p class="note">' + (ailes < s.length ? "Les cases de l'aile s'ouvrent vers l'intérieur du meuble : elles restent ouvertes." : "L'aile s'ouvre vers l'intérieur du meuble, pas de ce côté. Pour y poser une porte ou des tiroirs, choisis « Par le bout » dans les réglages.") + "</p>";
      else if (!droites) h += '<p class="note">' + (plus ? "Ces cases ne sont pas des rectangles : elles restent ouvertes." : "Cette case n'est pas un rectangle : elle reste ouverte.") + "</p>";
      else if (plus && !em.rect) h += '<p class="note">Une grande porte ferme des cases qui forment ensemble un rectangle.</p>';
      if (type === "porte") h += '<div id="optPorte"></div>'; else if (type === "tiroirs") h += '<div id="optTiroirs"></div>';
      if (meubleDe || droites) h += '<div class="actions-face"><button type="button" data-a="couperH" class="leger"><i class=pic-couper-h></i> Couper en deux (étagère)</button>' + (ailes < s.length ? '<button type="button" data-a="couperV" class="leger"><i class=pic-couper-v></i> Couper en deux (séparation)</button>' : "") + (s.some(function (c) { return c.aile || c.coin; }) ? '<button type="button" data-a="couperA" class="leger"><i class=pic-couper-v></i> Séparation dans l\'aile</button>' : "") + "</div>";
    }
    bloc.innerHTML = h;
    if (type === "porte") panneauPorte(document.getElementById("optPorte"), cels, une ? [em.x1 - em.x0] : s.map(function (c) { return c.x1 - c.x0; }), face);
    if (type === "tiroirs") panneauTiroirs(document.getElementById("optTiroirs"), cels, s.map(function (c) { return meubleDe ? (function (b) { return b[3] - b[2]; })(bornes(c.g)) : c.z1 - c.z0; }));
    bloc.querySelectorAll("[data-e]").forEach(function (b) { b.addEventListener("click", function () { etendre(b.getAttribute("data-e")); }); });
    bloc.querySelectorAll("[data-type]").forEach(function (b) { b.addEventListener("click", function () { var t = b.getAttribute("data-type"); equiper(t === "grande" ? "porte" : t, t === "grande"); }); });
    bloc.querySelectorAll("[data-a]").forEach(function (b) { b.addEventListener("click", function () { var a = b.getAttribute("data-a"); if (/^couper/.test(a)) { couper(a); return; } retenir(); ajouter(a); lacher(); sauver(); tout(true); face(); }); });
  }
  // Les cases et leurs équipements, dessinés : le fond de chaque case, puis les portes et les tiroirs (une grande porte une seule fois).
  function fondsCases(l, Y) {
    return l.map(function (c, i) {
      var on = choisies.indexOf(i) >= 0, w = Math.max(1, c.x1 - c.x0), hh = Math.max(1, c.z1 - c.z0), b = Math.max(pr.params.L, pr.params.H) * 0.008, nom = "Case " + (i + 1) + ", " + A.cm(w) + " × " + A.cm(hh) + ", " + (c.type === "porte" ? c.cel.avec ? "grande porte" : "porte" : c.type === "tiroirs" ? "tiroirs" : "ouverte");
      return '<rect data-c="' + i + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + E(nom) + '" x="' + c.x0 + '" y="' + Y(c.z1) + '" width="' + w + '" height="' + hh + '" fill="' + (on ? "#FFE08A" : c.type === "porte" ? "#FFF8E4" : c.type === "tiroirs" ? "#EEF0F5" : "#FFFFFF") + '"/>' +
        (on ? '<rect x="' + (c.x0 + b / 2) + '" y="' + (Y(c.z1) + b / 2) + '" width="' + Math.max(1, w - b) + '" height="' + Math.max(1, hh - b) + '" fill="none" stroke="#E8A400" stroke-width="' + b + '" pointer-events="none"/>' : "");
    }).join("");
  }
  function equipementsCases(l, Y) {
    var T = Math.max(pr.params.L, pr.params.H), faits = [], h = "";
    l.forEach(function (c) {
      if (c.type === "ouvert" || !c.cel || faits.indexOf(c.cel) >= 0) return; faits.push(c.cel);
      var b = c; if (c.cel.avec) { var m = l.filter(function (d) { return d.cel === c.cel; }), em = empriseDe(m); if (em.rect) b = em; } else if (c.g) { var g = bornes(c.g); b = { x0: g[0], x1: g[1], z0: g[2], z1: g[3] }; }
      if (c.type === "porte") h += dessinPorte(b.x0, b.x1, b.z0, b.z1, A.optionsPorte(c.cel, b.x1 - b.x0), Y, T); else h += dessinTiroirs(b.x0, b.x1, b.z0, b.z1, A.optionsTiroirs(c.cel, b.z1 - b.z0), Y, T);
    });
    return h;
  }
  function dessinTiroirs(x0, x1, z0, z1, op, Y, T) {
    var h = "", ht = (z1 - z0) / op.n, mx = (x0 + x1) / 2;
    for (var k = 0; k < op.n; k++) {
      var a = z0 + ht * k, zm = a + ht / 2; h += '<rect x="' + (x0 + 5) + '" y="' + (Y(a + ht) + 5) + '" width="' + Math.max(1, x1 - x0 - 10) + '" height="' + Math.max(1, ht - 10) + '" fill="none" stroke="#A9A79E" stroke-width="' + T * 0.004 + '" pointer-events="none"/>';
      h += op.poignee === "poussoir" ? '<circle cx="' + mx + '" cy="' + Y(zm) + '" r="' + T * 0.008 + '" fill="none" stroke="#222420" stroke-width="' + T * 0.004 + '" stroke-dasharray="' + T * 0.008 + '" pointer-events="none"/>' : op.poignee === "bouton" ? '<circle cx="' + mx + '" cy="' + Y(zm) + '" r="' + T * 0.01 + '" fill="#222420" pointer-events="none"/>' : '<line x1="' + (mx - 50) + '" x2="' + (mx + 50) + '" y1="' + Y(zm) + '" y2="' + Y(zm) + '" stroke="#222420" stroke-width="' + T * 0.008 + '" stroke-linecap="round" pointer-events="none"/>';
    }
    return h;
  }
  // Vrai si ce point (mm) est derrière une grande porte : l'étagère ou la séparation s'y voit pâle.
  function derriere(l, x, z) { return l.some(function (c) { return c.type === "porte" && c.cel && c.cel.avec && (function () { var e = empriseDe(l.filter(function (d) { return d.cel === c.cel; })); return e.rect && x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1; })(); }); }
  // Une étagère de l'aile seule (o.prof s'arrête avant le fond) se voit pâle elle aussi : elle ne partage pas les cases du fond.
  function faceDessin(bloc) {
    if (!R || !R.cases) { bloc.innerHTML = ""; return; }
    var L = pr.params.L, H = pr.params.H, pad = Math.max(L, H) * 0.05, Y = function (z) { return H - z; }, l = lesCases();
    choisies = choisies.filter(function (i) { return i < l.length; });
    var h = '<p class="note">Le meuble vu de face. Touche une ou plusieurs cases, puis choisis ce que tu y mets.</p>' +
      '<svg id="facesvg" class="sans-glisse" role="group" aria-label="Le meuble vu de face" viewBox="' + (-pad) + " " + (-pad) + " " + (L + 2 * pad) + " " + (H + 2 * pad) + '" xmlns="http://www.w3.org/2000/svg">' + fondsCases(l, Y);
    (R.obstacles || []).forEach(function (o) { var m = o.poly.reduce(function (t, q) { return [t[0] + q[0] / o.poly.length, t[1] + q[1] / o.poly.length]; }, [0, 0]); h += '<polygon points="' + o.poly.map(function (q) { return q[0] + "," + Y(q[1]); }).join(" ") + '" fill="#5E6058"' + (!o.bord && (o.prof && o.prof[1] < pr.params.P - 30 || derriere(l, m[0], m[1])) ? ' opacity=".3"' : "") + ' pointer-events="none"/>'; });
    bloc.innerHTML = h + equipementsCases(l, Y) + '</svg><div id="choix"></div>';
    panneauCases(document.getElementById("choix")); brancherFace();
  }
  function face() {
    var bloc = document.getElementById("face");
    if (pr.gen === "dessin") { faceDessin(bloc); return; }
    if (pr.gen !== "meuble") { bloc.innerHTML = ""; return; }
    var p = pr.params, L = p.L, H = p.H, e = A.MAT[p.mat].ep, s = A.socleDe(p), lay = pr.layout, pad = Math.max(L, H) * 0.09;
    var Y = function (z) { return H - z; };
    var h = '<p class="note">Le meuble vu de face. Touche une ou plusieurs cases, puis choisis ce que tu y mets. Fais glisser une étagère ou une séparation pour la déplacer.</p>', l = lesCases(), gros = A.cases(lay, true);
    choisies = choisies.filter(function (i) { return i < l.length; });
    h += '<svg id="facesvg" role="group" aria-label="Le meuble vu de face" viewBox="' + (-pad) + ' ' + (-pad * 0.7) + ' ' + (L + pad * 2) + ' ' + (H + pad * 1.4) + '" xmlns="http://www.w3.org/2000/svg">' + fondsCases(l, Y) + equipementsCases(l, Y);
    // Caisson.
    var noir = "#5E6058";
    h += '<rect x="0" y="' + Y(H) + '" width="' + e + '" height="' + H + '" fill="' + noir + '"/><rect x="' + (L - e) + '" y="' + Y(H) + '" width="' + e + '" height="' + H + '" fill="' + noir + '"/>';
    h += '<rect x="' + e + '" y="' + Y(H) + '" width="' + (L - 2 * e) + '" height="' + e + '" fill="' + noir + '"/><rect x="' + e + '" y="' + Y(s + e) + '" width="' + (L - 2 * e) + '" height="' + e + '" fill="' + noir + '"/>';
    if (s >= 30) h += '<rect x="' + e + '" y="' + Y(s) + '" width="' + (L - 2 * e) + '" height="' + s + '" fill="#A9A79E"/>';
    var prise = Math.max(L, H) * 0.06;
    lay.montants.forEach(function (m, i) {
      var z0 = m.y0 <= 0.001 ? s + e : zf(m.y0) + e / 2, z1 = m.y1 >= 0.999 ? H - e : zf(m.y1) - e / 2, sel = choix && choix.m === i;
      h += '<rect x="' + (m.x * L - e / 2) + '" y="' + Y(z1) + '" width="' + e + '" height="' + (z1 - z0) + '" fill="' + (sel ? "#E8A400" : noir) + '"' + (derriere(l, m.x * L, (z0 + z1) / 2) ? ' opacity=".3"' : "") + '/>';
      h += '<rect data-m="' + i + '" x="' + (m.x * L - prise / 2) + '" y="' + Y(z1) + '" width="' + prise + '" height="' + (z1 - z0) + '" fill="transparent" style="cursor:ew-resize"/>';
    });
    lay.etageres.forEach(function (t, i) {
      var xa = t.x0 <= 0.001 ? e : t.x0 * L + e / 2, xb = t.x1 >= 0.999 ? L - e : t.x1 * L - e / 2, z = zf(t.y), sel = choix && choix.t === i;
      // Une étagère dans un compartiment à tiroirs n'est pas fabriquée : on la montre pâle.
      var cache = gros.some(function (c) { return A.typeCase(pr, c) === "tiroirs" && t.y > c.y0 + 1e-3 && t.y < c.y1 - 1e-3 && t.x0 < c.x1 - 1e-3 && t.x1 > c.x0 + 1e-3; });
      h += '<rect x="' + xa + '" y="' + Y(z + e / 2) + '" width="' + (xb - xa) + '" height="' + e + '" fill="' + (sel ? "#E8A400" : noir) + '"' + (cache || derriere(l, (xa + xb) / 2, z) ? ' opacity=".3"' : "") + '/>';
      h += '<rect data-t="' + i + '" x="' + xa + '" y="' + Y(z + prise / 2) + '" width="' + (xb - xa) + '" height="' + prise + '" fill="transparent" style="cursor:ns-resize"/>';
    });
    // Cotes : largeur en haut, hauteur à gauche, hauteur de chaque étagère à droite.
    var fs = Math.max(L, H) * 0.045;
    h += '<g font-size="' + fs + '" font-weight="700" fill="#222420" font-family="system-ui, sans-serif">';
    h += '<text x="' + L / 2 + '" y="' + (-fs * 0.6) + '" text-anchor="middle">' + A.cm(L) + '</text>';
    h += '<text transform="translate(' + (-fs * 0.5) + ' ' + H / 2 + ') rotate(-90)" text-anchor="middle">' + A.cm(H) + '</text>';
    lay.etageres.forEach(function (t) { if (t.x1 >= 0.999) h += '<text x="' + (L + fs * 0.3) + '" y="' + (Y(zf(t.y) + e / 2) + fs * 0.35) + '" font-size="' + fs * 0.75 + '" font-weight="600" fill="#5E6058">' + A.fmt((zf(t.y) + e / 2) / 10, 0) + '</text>'; });
    h += '</g></svg><div id="choix"></div>';
    bloc.innerHTML = h;
    panneauChoix();
    brancherFace();
  }
  // La porte dessinée sur la face : vantaux, côté des charnières (petits traits), poignée, sens de glisse.
  function dessinPorte(x0, x1, z0, z1, op, Y, T) {
    var h = "", ep = T * 0.004, ept = T * 0.008, W = x1 - x0, mz = (z0 + z1) / 2;
    function cadre(xa, xb, za, zb, dec) { return '<rect x="' + (xa + 6 + dec) + '" y="' + (Y(zb) + 6 + dec) + '" width="' + Math.max(1, xb - xa - 12) + '" height="' + Math.max(1, zb - za - 12) + '" fill="none" stroke="#C9A43A" stroke-width="' + ep + '" pointer-events="none"/>'; }
    function barre(x, za, zb) { return '<line x1="' + x + '" x2="' + x + '" y1="' + Y(za) + '" y2="' + Y(zb) + '" stroke="#222420" stroke-width="' + ept + '" stroke-linecap="round" pointer-events="none"/>'; }
    // Double flèche des portes coulissantes : deux chevrons dessinés, de part et d'autre du centre.
    function fleches(cx, cy, t) {
      var a = t * 0.55, e = t * 0.35;
      return '<path d="M' + (cx - e) + ' ' + cy + ' h' + (-a * 2) + ' m' + a * 0.7 + ' ' + (-a * 0.6) + ' l' + (-a * 0.7) + ' ' + a * 0.6 + ' l' + a * 0.7 + ' ' + a * 0.6 +
        ' M' + (cx + e) + ' ' + cy + ' h' + a * 2 + ' m' + (-a * 0.7) + ' ' + (-a * 0.6) + ' l' + a * 0.7 + ' ' + a * 0.6 + ' l' + (-a * 0.7) + ' ' + a * 0.6 +
        '" fill="none" stroke="#8A6A10" stroke-width="' + t * 0.09 + '" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>';
    }
    function poignee(x, z, horiz) {
      if (op.poignee === "poussoir") return '<circle cx="' + x + '" cy="' + Y(z) + '" r="' + T * 0.008 + '" fill="none" stroke="#222420" stroke-width="' + ep + '" stroke-dasharray="' + ep * 2 + '" pointer-events="none"/>';
      if (op.poignee === "bouton") return '<circle cx="' + x + '" cy="' + Y(z) + '" r="' + T * 0.01 + '" fill="#222420" pointer-events="none"/>';
      if (op.poignee === "cuvette") return '<circle cx="' + x + '" cy="' + Y(z) + '" r="' + T * 0.014 + '" fill="none" stroke="#222420" stroke-width="' + ept * 0.7 + '" pointer-events="none"/>';
      return horiz ? '<line x1="' + (x - 64) + '" x2="' + (x + 64) + '" y1="' + Y(z) + '" y2="' + Y(z) + '" stroke="#222420" stroke-width="' + ept + '" stroke-linecap="round" pointer-events="none"/>' : barre(x, z - 64, z + 64);
    }
    function charn(x, za, zb) { var r = ""; [za + 100, zb - 100].forEach(function (z) { r += '<line x1="' + x + '" x2="' + x + '" y1="' + Y(z + 30) + '" y2="' + Y(z - 30) + '" stroke="#8A6A10" stroke-width="' + ept * 1.3 + '" pointer-events="none"/>'; }); return r; }
    if (op.sorte === "coulissante") {
      var nv = W > 1600 ? 3 : 2, lw = W / nv;
      for (var i = 0; i < nv; i++) {
        var xa = x0 + i * lw;
        h += cadre(xa, xa + lw, z0, z1, (i % 2) * ep * 2) + poignee(i === 0 ? xa + 45 : xa + lw - 45, mz);
      }
      h += fleches((x0 + x1) / 2, Y(z0 + (z1 - z0) * 0.18), T * 0.05);
    } else if (op.axe === "b" || op.axe === "h") {
      var zc = op.axe === "b" ? z0 + 6 : z1 - 6; h += cadre(x0, x1, z0, z1, 0) + poignee((x0 + x1) / 2, op.axe === "b" ? z1 - 40 : z0 + 40, true);
      [x0 + Math.min(100, W / 4), x1 - Math.min(100, W / 4)].forEach(function (x) { h += '<line x1="' + (x - 30) + '" x2="' + (x + 30) + '" y1="' + Y(zc) + '" y2="' + Y(zc) + '" stroke="#8A6A10" stroke-width="' + ept * 1.3 + '" pointer-events="none"/>'; });
    } else if (op.sorte === "double" && W >= 260) {
      var w2 = W / 2;
      h += cadre(x0, x0 + w2, z0, z1, 0) + cadre(x0 + w2, x1, z0, z1, 0) + charn(x0 + 8, z0, z1) + charn(x1 - 8, z0, z1);
      h += poignee(x0 + w2 - 40, A.hauteurPoignee(op.poignee, z0, z1)) + poignee(x0 + w2 + 40, A.hauteurPoignee(op.poignee, z0, z1));
    } else {
      var g = op.axe !== "d";
      h += cadre(x0, x1, z0, z1, 0) + charn(g ? x0 + 8 : x1 - 8, z0, z1) + poignee(g ? x1 - 40 : x0 + 40, A.hauteurPoignee(op.poignee, z0, z1));
    }
    return h;
  }
  // Les réglages d'une porte, ou de plusieurs à la fois : sorte, sens, poignée, charnières, matière et teinte.
  function panneauPorte(bloc, cels, larges, apres) {
    if (!bloc || !cels.length) return;
    var ops = cels.map(function (c, i) { return A.optionsPorte(c, larges[Math.min(i, larges.length - 1)]); }), op = ops[0], etroites = larges.every(function (w) { return w < 260; });
    function commun(k) { return ops.every(function (o) { return o[k] === op[k]; }) ? op[k] : null; }
    var sorte = commun("sorte");
    var h = '<div class="reglages-porte"><b>' + (cels.length > 1 ? "Ouverture des " + cels.length + " portes" : "Ouverture de la porte") + "</b>";
    // D'abord comment elle s'ouvre, ensuite combien de portes : ce sont deux questions.
    var battante = ops.every(function (o) { return o.sorte === "simple" || o.sorte === "double"; }), une = battante ? op.sorte : larges[0] > 600 ? "double" : "simple";
    h += rangeeOptions("Elle s'ouvre", "sorte", [[une, "Sur charnières"], ["coulissante", "En glissant"]], battante ? une : sorte, sorte === "coulissante" ? "Les vantaux glissent sur des rails : rien ne dépasse quand c'est ouvert." : "");
    if (battante) h += rangeeOptions("Combien de portes", "sorte", [["simple", "Une"], ["double", "Deux", etroites]], sorte, sorte === "double" ? "Elles s'ouvrent au milieu : pratique au-delà de 60 cm." : "");
    // Une porte seule tourne autour du côté de son choix ; en haut ou en bas, il n'y en a qu'une.
    var sens = sorte === "simple" ? commun("sens") : null;
    if (battante) h += rangeeOptions("Charnières", "sens", (sorte === "double" ? [["", "Sur les côtés"]] : [["gauche", "Gauche"], ["droite", "Droite"]]).concat([["haut", "Haut"], ["bas", "Bas"]]), sorte === "double" ? "" : sens,
      sorte === "double" ? "En haut ou en bas, ce sera une seule porte." : { haut: "La porte se lève et tient ouverte avec des compas à gaz : meuble haut, buffet.", bas: "La porte s'ouvre vers le bas, retenue par des compas : bureau, secrétaire, bar." }[sens] || "La porte s'ouvre en tournant autour de ce côté.");
    var pg = Object.keys(A.POIGNEES).map(function (k) { return [k, A.POIGNEES[k].court, sorte === "coulissante" && k !== "cuvette"]; }), po = commun("poignee"), ch = commun("charn");
    var qh = rangeeOptions("Poignée", "poignee", pg, po, sorte === "coulissante" ? "Des portes qui se croisent : seules les cuvettes encastrées passent." : po === "poussoir" ? "Rien ne dépasse : un appui sur la porte l'ouvre, un autre la referme." + (sens === "bas" ? "" : " Charnières sans ressort.") : "");
    if (sorte !== "coulissante" && sens !== "bas") qh += rangeeOptions("Modèle de charnière", "charn", Object.keys(A.CHARNIERES).map(function (k) { return [k, A.CHARNIERES[k]]; }), ch,
      ch === "visible" ? "Charnières à lames vissées : simples à poser, elles se voient de l'extérieur." : ch === "amortie" ? "La porte se ferme doucement, sans claquer." : "Elles ne se voient pas porte fermée et se règlent dans trois directions.");
    h += groupeOptions(bloc, "quinc", "Poignée et charnières", po ? A.POIGNEES[po].court : "plusieurs", qh) + groupeOptions(bloc, "mat", "Matière et couleur", nomMatiere(commun("mat")), matiereEtTeinte(commun("mat"), commun("teinte")));
    bloc.innerHTML = h + "</div>";
    brancherOptions(bloc, cels, "porte", apres);
  }
  // Les réglages des tiroirs : combien, quelle poignée, quelle façade.
  function panneauTiroirs(bloc, cels, hauts) {
    if (!bloc || !cels.length) return;
    var ops = cels.map(function (c, i) { return A.optionsTiroirs(c, hauts[Math.min(i, hauts.length - 1)]); }), op = ops[0], max = Math.max.apply(null, ops.map(function (o) { return o.max; }));
    function commun(k) { return ops.every(function (o) { return o[k] === op[k]; }) ? op[k] : null; }
    var h = '<div class="reglages-porte"><b>Réglages des tiroirs</b>', n = commun("n");
    h += rangeeOptions(cels.length > 1 ? "Tiroirs par case" : "Combien", "n", [1, 2, 3, 4, 5, 6].map(function (k) { return [k, String(k), k > max]; }), n, max < 6 ? "Un tiroir fait au moins 9 cm de haut." : "");
    h += rangeeOptions("Poignée", "poignee", Object.keys(A.POIGNEES_TIROIR).map(function (k) { return [k, A.POIGNEES_TIROIR[k].court]; }), commun("poignee"), commun("poignee") === "poussoir" ? "Rien ne dépasse : un appui sur la façade ouvre le tiroir." : "");
    bloc.innerHTML = h + groupeOptions(bloc, "mat", "Matière et couleur", nomMatiere(commun("mat")), matiereEtTeinte(commun("mat"), commun("teinte"))) + "</div>";
    brancherOptions(bloc, cels, "tiroir", face);
  }
  // Un groupe de réglages replié : son titre et le choix du moment. Il reste ouvert tant qu'on y règle quelque chose.
  var groupesOuverts = {};
  function groupeOptions(bloc, cle, titre, dit, corps) {
    return '<details class="groupe-options" data-groupe="' + cle + '"' + (groupesOuverts[cle] ? " open" : "") + "><summary><span>" + titre + "</span><small>" + E(dit) + "</small></summary>" + corps + "</details>";
  }
  function nomMatiere(m) { return m == null ? "plusieurs" : m ? A.MAT[m].court : "comme le meuble"; }
  function rangeeOptions(titre, cle, liste, val, aide) {
    return '<div class="opt-porte"><span class="note">' + titre + '</span><div class="actions-face">' + liste.map(function (o) {
      return '<button type="button" data-opt="' + cle + '" data-val="' + o[0] + '" aria-pressed="' + (val === o[0]) + '" class="' + (val === o[0] ? "noir" : "leger") + '"' + (o[2] ? " disabled" : "") + ">" + E(o[1]) + "</button>";
    }).join("") + "</div>" + (aide ? '<p class="note">' + aide + "</p>" : "") + "</div>";
  }
  // Une rangée de teintes : « sans » d'abord, puis une pastille par couleur. attr : ce qui dit quel réglage elle change.
  function pastilles(titre, teinte, attr, sans) {
    return '<div class="teintes"><span class="note">' + E(titre) + '</span><button type="button" ' + attr + ' data-val="" aria-pressed="' + (teinte === "") + '" class="' + (teinte === "" ? "actif" : "leger") + '">' + sans + '</button>' +
      A.TEINTES.map(function (t) { return '<button type="button" ' + attr + ' data-val="' + t[0] + '" title="' + E(t[1]) + '" aria-label="' + E(t[1]) + '" aria-pressed="' + (teinte === t[0]) + '" class="pastille-teinte' + (teinte === t[0] ? " actif" : "") + '" style="background:' + t[0] + '"></button>'; }).join("") + "</div>";
  }
  function matiereEtTeinte(mat, teinte) {
    var mats = (mat == null ? [["?", "Plusieurs matières"]] : []).concat([["", "Comme le meuble"]], (A.PANNEAUX || []).filter(function (k) { return A.MAT[k] && A.MAT[k].type === "panneau" && k !== "hdf3"; }).map(function (k) { return [k, A.MAT[k].court]; }));
    return '<div class="opt-porte"><span class="note">Matière</span><select data-opt="mat" aria-label="Matière">' + mats.map(function (m) { return '<option value="' + m[0] + '"' + (mat === m[0] || mat == null && m[0] === "?" ? " selected" : "") + (m[0] === "?" ? " disabled" : "") + ">" + E(m[1]) + "</option>"; }).join("") + "</select></div>" +
      pastilles("Teinte", teinte, 'data-opt="teinte"', "Naturelle");
  }
  function brancherOptions(bloc, cels, cle, apres) {
    bloc.querySelectorAll(".groupe-options").forEach(function (d) { d.addEventListener("toggle", function () { groupesOuverts[d.dataset.groupe] = d.open; }); });   // un réglage va à toutes les cases choisies
    function changer(k, v) { if (k === "n") v = +v; retenir(); cels.forEach(function (c) { var o = {}; o[k] = v; if (k === "sens" && v) o.sorte = "simple"; if (k === "sorte" && v === "double" && /haut|bas/.test((c[cle] || {}).sens || "")) o.sens = ""; c[cle] = Object.assign({}, c[cle] || {}, o); }); sauver(); tout(true); apres(); }
    bloc.querySelectorAll("button[data-opt]").forEach(function (b) { b.addEventListener("click", function () { changer(b.getAttribute("data-opt"), b.getAttribute("data-val")); }); });
    bloc.querySelectorAll("select[data-opt]").forEach(function (s2) { s2.addEventListener("change", function () { changer(s2.getAttribute("data-opt"), s2.value); }); });
  }
  // ------------------------------------------------------------ plans 2D (plan2d.js)
  var plans = null;
  function vuesFormes() {
    var bloc = document.getElementById("formes"); if (!bloc || !window.Plan2D) return;
    if (!plans) plans = window.Plan2D.creer({ bloc: bloc, lire: function () { return { pr: pr, R: R }; }, calculer: calcule,
      changer: function (q) { retenir(); pr = A.identifier(q); sauver(); champs(); tout(); },
      annuler: function () { voyager(annuler, refaits); }, refaire: function () { voyager(refaits, annuler); }, peut: function () { return [annuler.length > 0, refaits.length > 0]; } });
    plans.maj();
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
  function grosseDe(c, gros) {
    var x = (c.x0 + c.x1) / 2, y = (c.y0 + c.y1) / 2;
    return (gros || A.cases(pr.layout, true)).filter(function (g) { return x > g.x0 && x < g.x1 && y > g.y0 && y < g.y1; })[0] || c;
  }
  function panneauChoix() {
    var c = document.getElementById("choix"), p = pr.params, e = A.MAT[p.mat].ep, lay = pr.layout;
    if (!c) return;
    if (!choix) { panneauCases(c); return; }
    if (choix.t != null) {
      var tt = lay.etageres[choix.t];
      c.innerHTML = '<div class="ligne"><label>Dessus de l\'étagère à</label><button type="button" class="valeur" id="pos">' + A.fmt((zf(tt.y) + e / 2) / 10, 1) + ' cm du sol</button></div>' +
        '<div class="actions-face"><button type="button" data-a="suppr" class="danger">Supprimer l\'étagère</button></div>';
    } else {
      var mm = lay.montants[choix.m];
      c.innerHTML = '<div class="ligne"><label>Milieu de la séparation à</label><button type="button" class="valeur" id="pos">' + A.fmt(mm.x * p.L / 10, 1) + ' cm de la gauche</button></div>' +
        '<div class="actions-face"><button type="button" data-a="suppr" class="danger">Supprimer la séparation</button></div>';
    }
    c.querySelector('[data-a="suppr"]').addEventListener("click", function () {
      retenir(); if (choix.t != null) lay.etageres.splice(choix.t, 1); else lay.montants.splice(choix.m, 1);
      rattacher(); lacher(); sauver(); face(); tout(true);
    });
    document.getElementById("pos").addEventListener("click", function () {
      var et = choix.t != null, q = choix;
      window.Pave.ouvrir({ titre: et ? "Dessus de l'étagère, depuis le sol" : "Milieu de la séparation, depuis la gauche", valeur: et ? zf(lay.etageres[q.t].y) + e / 2 : lay.montants[q.m].x * p.L, unite: "cm", min: e, max: (et ? p.H : p.L) - e,
        action: function (v) { retenir(); if (et) deplacer("t", q.t, fz(v - e / 2)); else deplacer("m", q.m, v / p.L); sauver(); face(); tout(true); } });
    });
  }
  // Une étagère ou une séparation de plus, au milieu du plus grand vide.
  function ajouter(a) {
    var lay = pr.layout, cs2 = A.cases(lay).sort(function (x, y) { return a === "etagere" ? (y.y1 - y.y0) * (y.x1 - y.x0) - (x.y1 - x.y0) * (x.x1 - x.x0) : (y.x1 - y.x0) - (x.x1 - x.x0); })[0];
    if (a === "etagere") lay.etageres.push({ y: (cs2.y0 + cs2.y1) / 2, x0: cs2.x0, x1: cs2.x1 });
    else lay.montants.push({ x: (cs2.x0 + cs2.x1) / 2, y0: cs2.y0, y1: cs2.y1 });
  }
  // Les changements d'un seul geste, juste sous l'image : la matière, une étagère ou une séparation de plus.
  function rapides() {
    var bloc = document.getElementById("rapides"); if (!bloc || general) return;
    var f = A.CHAMPS[pr.gen].filter(function (x) { return x.choix === A.PANNEAUX; })[0], h = "";
    if (f) h += '<p class="titre-rapide">' + (f.k === "plateau" ? "Le plateau" : "La matière") + '</p><div class="matieres">' + A.PANNEAUX.map(function (k) {
      var M = A.MAT[k], on = pr.params[f.k] === k; return '<button type="button" data-mat="' + k + '" aria-pressed="' + on + '"><i style="background:' + M.c + '"></i>' + E(M.court) + "</button>";
    }).join("") + "</div>";
    if (pr.gen === "meuble") h += '<div class="actions-face"><button type="button" class="leger" data-plus="etagere">+ Étagère</button><button type="button" class="leger" data-plus="separation">+ Séparation</button></div>';
    var d = bloc.querySelector(".matieres"), x = d ? d.scrollLeft : 0;
    bloc.innerHTML = h; d = bloc.querySelector(".matieres"); if (d) d.scrollLeft = x;
    bloc.querySelectorAll("[data-mat]").forEach(function (b) { b.addEventListener("click", function () { var k = b.getAttribute("data-mat"); if (pr.params[f.k] === k) return; retenir(); pr.params[f.k] = k; sauver(); champs(); tout(); var n2 = bloc.querySelector('[data-mat="' + k + '"]'); if (n2) n2.focus({ preventScroll: true }); }); });
    bloc.querySelectorAll("[data-plus]").forEach(function (b) { b.addEventListener("click", function () { retenir(); lacher(); ajouter(b.getAttribute("data-plus")); sauver(); tout(); }); });
  }
  // Déplace une étagère (t) ou une séparation (m) en gardant accrochés ce qui la touche et les portes de ses cases.
  function deplacer(sorte, i, f) { deplacerDans(pr, sorte, i, f); }
  function deplacerDans(pr, sorte, i, f) {
    var lay = pr.layout;
    f = Math.max(0.03, Math.min(0.97, f));
    if (sorte === "t") {
      var t = lay.etageres[i], av = t.y;
      if (Math.abs(f - av) < 1e-6) return;
      lay.montants.forEach(function (m) { if (m.x >= t.x0 - 1e-3 && m.x <= t.x1 + 1e-3) { if (Math.abs(m.y0 - av) < 1e-3) m.y0 = f; if (Math.abs(m.y1 - av) < 1e-3) m.y1 = f; } });
      (pr.cellules || []).forEach(function (q) { var suit = function (z) { return z[0] > t.x0 && z[0] < t.x1 ? [z[0], z[1] < av ? z[1] * f / av : f + (z[1] - av) * (1 - f) / (1 - av)] : z; }, n = suit([q.x, q.y]); q.y = n[1]; if (q.avec) q.avec = q.avec.map(suit); });
      t.y = f;
    } else {
      var m = lay.montants[i], ax = m.x;
      if (Math.abs(f - ax) < 1e-6) return;
      lay.etageres.forEach(function (t) { if (t.y >= m.y0 - 1e-3 && t.y <= m.y1 + 1e-3) { if (Math.abs(t.x0 - ax) < 1e-3) t.x0 = f; if (Math.abs(t.x1 - ax) < 1e-3) t.x1 = f; } });
      (pr.cellules || []).forEach(function (q) { var suit = function (z) { return z[1] > m.y0 && z[1] < m.y1 ? [z[0] < ax ? z[0] * f / ax : f + (z[0] - ax) * (1 - f) / (1 - ax), z[1]] : z; }, n = suit([q.x, q.y]); q.x = n[0]; if (q.avec) q.avec = q.avec.map(suit); });
      m.x = f;
    }
  }
  // Une pièce qu'on déplace pour de vrai, avec ce qui s'y appuie : une séparation de gauche à droite (dx), une étagère de haut en bas (dz).
  // Rend { pr } ou { erreur }, ou null si cette pièce se déplace seule (un côté, une porte, l'avant ou l'arrière).
  function deplacerPiece(pr, q, axe, mm) {
    if (pr.gen === "dessin" && /^v\d+$/.test(q && q.cle || "")) return axe === "dy" ? A.deplacerCloison(pr, q.cle, mm) : { erreur: "La séparation de l'aile se déplace vers l'avant ou vers l'arrière." };
    if (pr.gen === "dessin") { var t = A.traitDe(pr, q); return !t || axe !== (t.sorte === "m" ? "dx" : "dz") ? null : A.deplacerTrait(pr, q.cle, t.v + mm); }
    var m = pr.gen === "meuble" && /^(etagere|separation):([^.|#:]+)/.exec(q.uid || ""); if (!m || axe !== (m[1] === "etagere" ? "dz" : "dx")) return null;
    var n = A.copie(pr), l = m[1] === "etagere" ? n.layout.etageres : n.layout.montants, i = -1, p = n.params, e = A.MAT[p.mat].ep; l.forEach(function (x, k) { if (String(x.id) === m[2]) i = k; }); if (i < 0) return null;
    if (m[1] === "etagere") deplacerDans(n, "t", i, l[i].y + mm / (p.H - A.socleDe(p) - e)); else deplacerDans(n, "m", i, l[i].x + mm / p.L);
    return { pr: n };
  }
  // Un projet d'avant la 1.61 : une pièce déplacée seule emmène maintenant ce qui s'y appuie.
  function vraisDeplacements(p) {
    if (p.gen === "dessin") return A.vraisDeplacements(p); if (p.gen !== "meuble" || !p.retouches) return p;
    var fait = {}; Object.keys(p.retouches).forEach(function (cle) {
      var r = p.retouches[cle], axe = /^separation:/.test(cle) ? "dx" : /^etagere:[^.]+$/.test(cle) ? "dz" : ""; if (!axe || !r || !r[axe] || r.suppr) return;
      var id = cle.split(":")[1]; if (!fait[id]) { var n = deplacerPiece(p, { uid: cle }, axe, r[axe]); if (!n || !n.pr) return; p.layout = n.pr.layout; p.cellules = n.pr.cellules; fait[id] = true; }
      delete r[axe]; if (!Object.keys(r).length) delete p.retouches[cle];
    });
    return p;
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
      else { if (choix || choisies.length) { lacher(); face(); } return; }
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
      lacher(); choix = tire.sorte === "t" ? { t: tire.i } : { m: tire.i };
      face();
      dessinerVueBientot();
    });
    bloc.addEventListener("pointerup", function (ev) {
      if (!tire || ev.pointerId !== tire.doigt) return;
      var t = tire; tire = null;
      if (t.sorte === "c") {
        if (Math.hypot(ev.clientX - t.x, ev.clientY - t.y) < 8) toucherCase(t.i);
        return;
      }
      if (t.bouge) { retenir(t.avant); sauver(); tout(true); }
      else { lacher(); choix = t.sorte === "t" ? { t: t.i } : { m: t.i }; face(); }
    });
    bloc.addEventListener("pointercancel", function (ev) {   // geste coupé par le téléphone : la pièce revient à sa place
      if (!tire || ev.pointerId !== tire.doigt) return;
      var t = tire; tire = null;
      if (t.bouge) { remettre(t.avant); lacher(); champs(); tout(); }
    });
    bloc.addEventListener("keydown", function (ev) {   // au clavier : Entrée ou Espace choisit la case
      if (ev.key !== "Enter" && ev.key !== " " || !ev.target.hasAttribute || !ev.target.hasAttribute("data-c")) return; ev.preventDefault();
      var i = ev.target.getAttribute("data-c"); toucherCase(+i); var r = bloc.querySelector('[data-c="' + i + '"]'); if (r) r.focus({ preventScroll: true });
    });
  }

  // ------------------------------------------------------------ calcul et affichage de la notice
  var attente = null;
  function dessinerVueBientot() { clearTimeout(attente); attente = setTimeout(function () { R = calcule(pr); dessinerVue(); if (studio) studio.maj(true); }, 60); }
  var az = -0.95, el = 0.5, sel = null, image = 0;
  function dessinerVue(rapide) {
    // Le même dessin pendant qu'on tourne et après : même taille, même finesse (seul le cadrage suit le geste).
    if (R && !(studio && studio.enTrois())) A.dessiner(vue, R, { eclate: eclate2d, cotes: !eclate2d, reperes: eclate2d, orbite: true, az: az, el: el, choix: sel });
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
    choisir(A.choisirA(vue, e.clientX, e.clientY));
  });
  vue.addEventListener("pointercancel", function () { geste = null; dessinerVue(); });
  // ------------------------------------------------------------ la pièce choisie
  function pieceDe(cle) { return R && R.pieces.filter(function (q) { return q.cle === cle; })[0]; }
  function choisir(cle) {
    var q = cle && pieceDe(cle), bloc = document.getElementById("piece");
    sel = q && A.MAT[q.mat].type !== "quinc" ? cle : null;
    dessinerVue(); studio.choisir(sel);
    if (!sel || general) { bloc.innerHTML = ""; return; }
    var M = A.MAT[q.mat], ax = A.axesPiece(q), r = (pr.retouches || {})[cle] || {}, ang = A.anglesBouts(q) || [90, 90];
    var choixMat = M.type === "panneau" ? (A.PANNEAUX.indexOf(q.mat) >= 0 ? A.PANNEAUX : [q.mat])
      : Object.keys(A.MAT).filter(function (k) { var N = A.MAT[k]; return N.type === M.type && (N.type !== "barre" || N.sec.join() === M.sec.join()); });
    var h = '<div class="panneau-piece"><div class="tete-piece">' + (q.rep ? '<span class="pastille">' + q.rep + '</span>' : "") + '<b>' + E(q.nom) + '</b><button type="button" class="leger" data-fermer aria-label="Fermer"><i class=pic-fermer></i></button></div>';
    // Le fond garde la même couleur partout : ses réglages valent pour toutes ses plaques.
    var fond = q.nom === "Fond" && meuble;
    if (fond) h += '<div class="ligne"><label>Couleur du fond</label><select data-fond="fondMat">' + A.FONDS.map(function (o) { return '<option value="' + o[0] + '"' + ((pr.params.fondMat || "") === o[0] ? " selected" : "") + ">" + E(o[1]) + "</option>"; }).join("") + "</select></div>" + pastilles("Fond peint en", pr.params.fondTeinte || "", 'data-fond="fondTeinte"', "Non");
    else h += '<div class="ligne"><label>Matière</label><select data-r="mat">' + choixMat.map(function (k) { return '<option value="' + k + '"' + (k === q.mat ? " selected" : "") + ">" + E(A.MAT[k].court) + "</option>"; }).join("") + "</select></div>";
    if (!fond && M.type === "panneau" && M.ep >= 10) h += '<div class="teintes"><span class="note">Teinte</span><button type="button" data-teinte="" class="' + (q.teinte ? "leger" : "actif") + '">Naturelle</button>' +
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
      }).join("") + '</div><p class="note mot-deplacer" role="status">' + (/^(Séparation|Étagère)/.test(q.nom) && meuble ? "Ce qui s'y appuie suit. Tu peux aussi tirer sa cote dans l'image." : "") + "</p>";
    // Une étagère ou une séparation coupée par une autre : elle peut passer, et c'est l'autre qui vient contre elle.
    var entiere = A.dUnSeulTenant(pr, cle);
    if (entiere) h += '<button type="button" class="leger entiere" data-a="entiere"><i class="pic-rectangle"></i> En faire une seule pièce</button><p class="note">' + (/^Étagère/.test(q.nom) ? "Les séparations qu'elle croise seront coupées et viendront contre elle." : "Les étagères qu'elle croise seront coupées et viendront contre elle.") + "</p>";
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
    function couleurFond(k, v) { retenir(); pr.params[k] = v; sauver(); champs(); tout(true); choisir(cle); }
    bloc.querySelectorAll("button[data-fond]").forEach(function (b) { b.addEventListener("click", function () { couleurFond("fondTeinte", b.getAttribute("data-val")); }); });
    bloc.querySelectorAll("select[data-fond]").forEach(function (s2) { s2.addEventListener("change", function () { couleurFond("fondMat", s2.value); }); });
    bloc.querySelectorAll("[data-teinte]").forEach(function (b) { b.addEventListener("click", function () { var t = b.getAttribute("data-teinte"); changer(function (x) { if (t) x.teinte = t; else delete x.teinte; }); }); });
    bloc.querySelectorAll("[data-bouger]").forEach(function (b) { b.addEventListener("click", function () { 
      var k = b.getAttribute("data-bouger"), d = +b.getAttribute("data-pas"), n = deplacerPiece(pr, pieceDe(cle) || q, k, d);
      if (!n) { changer(function (x) { x[k] = (x[k] || 0) + d; }); return; }
      var note = bloc.querySelector(".mot-deplacer"); if (n.erreur || JSON.stringify(n.pr) === JSON.stringify(pr)) { note.textContent = n.erreur || "Elle touche la pièce d'à côté."; return; }
      retenir(); pr = n.pr; sauver(); champs(); tout(); choisir(cle);
    }); });
    bloc.querySelectorAll("[data-a]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-a");
        if (a === "entiere") { retenir(); var num0 = cle.split(".")[0]; pr = A.dUnSeulTenant(pr, cle) || pr; sauver(); champs(); tout(); choisir(num0 + ".0"); }
        else if (a === "remettre") { retenir(); delete pr.retouches[cle]; sauver(); tout(true); choisir(cle); }
        else if (a === "retirer" && A.retirerCloison(pr, cle)) { retenir(); pr = A.retirerCloison(pr, cle); sauver(); champs(); tout(); choisir(null); }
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
    var avant = R && R.dims.join();
    R = calcule(pr); aJour = false;
    dessinerVue(); studio.maj(false, avant !== R.dims.join()); rapides(); majNotes();
    var d = R.dims, nb = R.debit.reduce(function (t, g) { return t + g.qte; }, 0), h = Math.max(1, Math.round(R.temps / 30) / 2);
    var ch = [{ v: A.cm(d[0]).replace(" cm", "") + " × " + A.cm(d[1]).replace(" cm", "") + " × " + A.cm(d[2]), t: "largeur × prof. × haut." },
      { v: nb, t: "pièces à couper" }, { v: N.montant(R), t: "de matériel à acheter", prix: true }];
    (R.chiffres || []).forEach(function (c) { ch.push(c); });
    ch.push({ v: "≈ " + A.fmt(h, 1) + " h", t: "de travail" });
    document.getElementById("chiffres").innerHTML = ch.map(function (c) { return "<div><b" + (c.prix ? " data-prix-chiffre" : "") + ">" + E(c.v) + "</b>" + E(c.t) + "</div>"; }).join("");
    var al = R.alertes.filter(function (a, i) { return R.alertes.indexOf(a) === i; });
    document.getElementById("alertes").innerHTML = al.length ? '<aside class="attention"><b>Attention</b>' + (al.length > 1 ? '<ul class="points">' + al.map(function (a) { return "<li>" + E(a) + "</li>"; }).join("") + "</ul>" : "<p>" + E(al[0]) + "</p>") + "</aside>" : "";
    document.getElementById("alertes").innerHTML += (R.infos || []).map(function (t) { return '<div class="fait"><p><i class=pic-info></i> ' + E(t) + "</p></div>"; }).join("");
    if ((meuble || pr.gen === "plateau") && !general) vuesFormes();
    if (meuble && !general) assemblage();
    if (!sansChamps) face();
    var ret = pr.retouches || {}, rb = document.getElementById("retablir");
    if (rb) rb.style.display = Object.keys(ret).some(function (k) { return ret[k].suppr; }) ? "" : "none";
    if (sel && !pieceDe(sel)) choisir(null);
    if (studio.mode() === "construire") notice();
  }
  // Un prix de magasin vient d'être noté : le total affiché en haut suit.
  Prix.quand(function () { var c = document.querySelector("[data-prix-chiffre]"); if (c && R) c.textContent = N.montant(R); });
  // La notice de l'onglet « Construire » : refaite seulement quand on la regarde.
  var aJour = false;
  function notice() {
    if (aJour || !R) return; aJour = true;
    var nb = R.debit.reduce(function (t, g) { return t + g.qte; }, 0);
    // Achats.
    var fam = {}, ordre = [];
    R.achats.forEach(function (a) { if (!fam[a.famille]) { fam[a.famille] = []; ordre.push(a.famille); } fam[a.famille].push(a); });
    document.getElementById("achats").innerHTML = ordre.map(function (f) {
      return "<h3>" + E(f) + '</h3><ul class="cases avec-prix">' + fam[f].map(function (a) {
        return "<li><span><b>" + E(N.qte(a)) + "</b> " + E(a.nom) + (a.note ? ' <small>(' + E(a.note) + ")</small>" : "") + "</span>" + Prix.bouton(N.nomAchat(a), N.qte(a)) + "</li>";
      }).join("") + "</ul>";
    }).join("") + Prix.bloc(N.prix(R));
    document.getElementById("achats").setAttribute("data-prix-zone", "");
    document.getElementById("restes").innerHTML = mesRestes();
    var prendre = document.getElementById("prendreChutes");
    if (prendre) prendre.addEventListener("change", function () { retenir(); if (prendre.checked) pr.chutes = true; else delete pr.chutes; sauver(); tout(true); document.getElementById("prendreChutes").focus(); });
    // Liste de débit.
    document.getElementById("debit").innerHTML = '<canvas id="eclate" class="petite"></canvas>' + N.tableDebit(R);
    A.dessiner(document.getElementById("eclate"), R, { eclate: true, reperes: true, ratio: 0.7 });
    // Plans de découpe.
    document.getElementById("plans").innerHTML = R.plans.map(function (pl) { return N.planSvg(R, pl, choixDecoupe); }).join("") || '<p class="note">Rien à découper dans du neuf : toutes les pièces viennent de tes chutes.</p>';
    branchePlans();
    if (meuble) { document.getElementById("percages").innerHTML = Percage.plans(R) || '<p class="note">Aucun perçage pour ce meuble.</p>'; document.getElementById("pdfPercage").hidden = !Percage.pieces(R).length; }
    document.getElementById("outils").innerHTML = N.listeOutils(R.outils);
    document.getElementById("securite").innerHTML = "<b>Sécurité</b><p>" + E(R.securite) + "</p>";
    document.getElementById("controle").textContent = R.controle;
    // Étapes : une image par étape de montage (les nouvelles pièces en jaune).
    var deja = {}, h2 = '<ol class="etapes">';
    (R.avant || []).forEach(function (et) { h2 += "<li><b>" + E(et.titre) + "</b><p>" + E(et.texte) + "</p>" + (et.astuce ? '<aside class="astuce"><b>Astuce</b><p>' + E(et.astuce) + "</p></aside>" : "") + "</li>"; });
    // Chaque étape de la notice lance sa scène du film ; la préparation en a jusqu'à trois (découpe, chants, perçage).
    var prepa = []; try { var Fm = window.Montage && Montage.film(R, pr); if (Fm) prepa = Fm.scenes.slice(0, Fm.prepa); } catch (e) { }
    function voir(titre, mot) { return '<button type="button" class="leger" data-film="' + E(titre) + '"><i class="ic-lecture"></i> ' + mot + "</button>"; }
    var MOT_PREPA = { "Tracer et découper": "Voir la découpe en 3D", "Plaquer les chants visibles": "Voir la pose des chants en 3D", "Tracer et percer": "Voir le perçage en 3D" };
    h2 += "<li><b>Préparer les pièces</b>" + (prepa.length ? prepa.map(function (s) { return voir(s.titre, MOT_PREPA[s.titre] || "Voir l'étape en 3D"); }).join("") : voir("Préparer les pièces", "Voir l'étape en 3D")) + '<p>Coupe ou fais couper les ' + nb + ' pièces de la liste. Écris au crayon la lettre de chaque pièce sur sa tranche. Ponce les bords.</p></li>';
    R.etapes.forEach(function (et, i) {
      h2 += "<li><b>" + E(et.titre) + "</b>" + (deja[et.n] || et.sansImage ? "" : '<canvas class="etape" data-n="' + et.n + '"></canvas>') + (et.sansImage ? "" : voir(et.titre, "Voir l'étape en 3D")) + "<p>" + E(et.texte) + "</p>" + (et.astuce ? '<aside class="astuce"><b>Astuce</b><p>' + E(et.astuce) + "</p></aside>" : "") + "</li>";
      deja[et.n] = true;
    });
    h2 += "</ol>";
    document.getElementById("etapes").innerHTML = h2;
    document.querySelectorAll("canvas.etape").forEach(function (cv) { A.dessiner(cv, R, { etape: +cv.getAttribute("data-n"), reperes: true, ratio: 0.72 }); });
    document.querySelectorAll("#etapes [data-film]").forEach(function (b) { b.addEventListener("click", function () { studio.etape(b.getAttribute("data-film")); }); });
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
  // Les façons d'acheter les mêmes pièces : conseillée, la moins chère, le moins de chutes, la plus facile à transporter.
  // Et le choix de ses panneaux : un format du rayon, le sien, ou un panneau qu'on a déjà (pr.decoupe[matière]).
  function choixDecoupe(pl) {
    var r = (pr.decoupe || {})[pl.mat] || {}, h = "", vs = pl.variantes || [];
    function mots(m) { return "≈ " + Math.round(m.prix) + "\u00a0€, " + A.pluriel(m.n, "panneau", "panneaux") + ", " + Math.round(m.chute * 100) + "\u00a0% de chutes"; }
    if (vs.length > 1) h += '<div class="variantes" role="group" aria-label="Façon d\'acheter les panneaux">' + vs.map(function (v) {
      var pris = v.v === pl.v, noms = [v.nom].concat(v.aussi.filter(function (a) { return a !== "conseille"; }).map(function (a) { return A.VARIANTES.filter(function (x) { return x[0] === a; })[0][1].toLowerCase(); }));
      return '<button type="button" data-variante="' + v.v + '" aria-pressed="' + pris + '"><b>' + E(noms.slice(0, 2).join(", ")) + "</b><small>" + E(mots(v.mesure)) + (v.v === "transport" ? ", 1,20 m au plus long".replace("1,20 m", A.fmt(v.mesure.Lmax / 1000, 2) + " m") : "") + "</small></button>";
    }).join("") + "</div>";
    else if (vs.length === 1 && vs[0].mesure.prix) h += '<p class="note">' + E(mots(vs[0].mesure)) + ".</p>";
    var dit = r.f ? (r.n > 0 ? "J'ai déjà " + A.pluriel(r.n, "panneau", "panneaux") + " de " : "Mes panneaux : ") + A.fmt(r.f[0] / 10) + " × " + A.fmt(r.f[1] / 10) + " cm" : "";
    h += '<details class="mes-panneaux"' + (r.f ? " open" : "") + "><summary>" + (dit ? E(dit) : "Choisir mes panneaux") + "</summary>" +
      '<p class="note">Les formats du rayon, ou le tien. Les prix sont des moyennes.</p><div class="puces">' +
      A.formatsDe(pl.M, true).map(function (f) { var la = r.f && r.f[0] === f.L && r.f[1] === f.l; return '<button type="button" data-format="' + f.L + "," + f.l + '" aria-pressed="' + !!la + '">' + E(A.nomFormat(f)) + "<small>" + (f.niveau === 3 ? "en négoce" : "≈ " + Math.round(f.prix) + " €") + "</small></button>"; }).join("") + "</div>" +
      '<div class="mon-format"><button type="button" class="valeur" data-mon="L"><small>Longueur</small><b>' + (r.f ? A.fmt(r.f[0] / 10) + " cm" : "à saisir") + '</b></button><button type="button" class="valeur" data-mon="l"><small>Largeur</small><b>' + (r.f ? A.fmt(r.f[1] / 10) + " cm" : "à saisir") + '</b></button><button type="button" class="valeur" data-mon="n"><small>J\'en ai déjà</small><b>' + (r.n || 0) + "</b></button></div>" +
      (r.f || r.v ? '<button type="button" class="leger" data-format="">Revenir au choix conseillé</button>' : "") + "</details>";
    return h;
  }
  var monFormat = {};   // un format en cours de saisie, tant qu'il n'a pas ses deux cotes
  function reglerDecoupe(mat, r) {
    retenir(); pr.decoupe = pr.decoupe || {}; if (r) pr.decoupe[mat] = r; else delete pr.decoupe[mat]; if (!Object.keys(pr.decoupe).length) delete pr.decoupe;
    delete monFormat[mat]; sauver(); tout(true);
  }
  function branchePlans() {
    document.querySelectorAll("#plans .decoupe").forEach(function (d) {
      var mat = d.getAttribute("data-mat"), r = (pr.decoupe || {})[mat] || {};
      d.querySelectorAll("[data-variante]").forEach(function (b) { b.addEventListener("click", function () { var v = b.getAttribute("data-variante"), g = r.n > 0 ? { f: r.f, n: r.n, v: v } : v === "conseille" ? null : { v: v }; reglerDecoupe(mat, g); }); });
      d.querySelectorAll("[data-format]").forEach(function (b) { b.addEventListener("click", function () { var f = b.getAttribute("data-format"); reglerDecoupe(mat, f && b.getAttribute("aria-pressed") !== "true" ? { f: f.split(",").map(Number), n: r.n || 0 } : null); }); });
      d.querySelectorAll("[data-mon]").forEach(function (b) {
        b.addEventListener("click", function () {
          var k = b.getAttribute("data-mon"), m = monFormat[mat] || { L: r.f && r.f[0], l: r.f && r.f[1], n: r.n || 0 };
          window.Pave.ouvrir({ titre: k === "L" ? "Longueur du panneau" : k === "l" ? "Largeur du panneau" : "Combien en as-tu déjà ?", valeur: k === "n" ? m.n : m[k], unite: k === "n" ? "" : "cm", min: k === "n" ? 0 : 50, max: k === "n" ? 40 : 6000, entier: k === "n",
            action: function (v) {
              m[k] = v; monFormat[mat] = m;
              if (m.L && m.l) reglerDecoupe(mat, { f: [Math.max(m.L, m.l), Math.min(m.L, m.l)], n: m.n || 0 });
              else b.querySelector("b").textContent = k === "n" ? v : A.fmt(v / 10) + " cm";
            } });
        });
      });
    });
  }
  // Toucher un panneau le montre en entier, debout, à côté de la liste de ses pièces.
  function agrandirPanneau(mat, i) {
    var pl = (R.plans || []).filter(function (p) { return p.mat === mat && p.feuilles; })[0]; if (!pl || !pl.feuilles[i]) return;
    var f = pl.feuilles[i], large = Math.min(560, (window.innerWidth || 390) - 76), sc = Math.min(Math.max(300, (window.innerHeight || 800) - 270) / f.L, large / f.l), d = N.dessinFeuille(R, pl, f, i, sc, true), l = N.piecesDuPanneau(R, f);
    feuille("Panneau " + (i + 1) + " sur " + pl.feuilles.length, '<p class="note">' + E(N.nomPanneau(pl, i).replace(/^(.*?) : panneau .*?\((.*)\)$/, "$1, $2")) + "." + (d.taillees ? " En pointillés, le rectangle à faire scier." : "") + '</p><div class="panneau-grand">' + d.svg + "<ul>" +
      l.map(function (x) { return '<li><span class="pastille">' + E(x.rep) + "</span><span>" + E(x.nom) + (x.n > 1 ? " × " + x.n : "") + "</span><small>" + A.fmt(x.w / 10) + " × " + A.fmt(x.h / 10) + "\u00a0cm</small></li>"; }).join("") + "</ul></div>");
  }

  // ------------------------------------------------------------ chantier
  function creerChantier() {
    if (!R) return;
    // Une pièce ne rentre dans aucun panneau : pas de chantier avec une liste de découpe impossible.
    if (R.bloquants.length) { A.dialogue("Ce meuble ne peut pas encore se fabriquer", R.bloquants.join(" "), [{ texte: "Corriger mon meuble", style: "plein" }]); return; }
    var etapes = N.etapes(R);
    var materiel = R.achats.map(function (a) { return { nom: N.nomAchat(a), quantite: N.qte(a).replace(/ ×$/, "") }; });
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
  // Ouverte depuis une étape du chantier : le film de l'atelier commence à la scène de cette étape.
  var filmVoulu = q.get("film"); if (filmVoulu) { q.delete("film"); setTimeout(function () { studio.etape(filmVoulu); }, 0); }
  // Le didacticiel (didacticiel.js) : la première fois qu'un projet s'ouvre, puis sur demande. Ouvert depuis un chantier, on vient pour son étape.
  if (!general) {
    var leTour = document.createElement("script"); leTour.src = "didacticiel.js"; leTour.onload = function () {
      document.getElementById("apprendre").addEventListener("click", function () { window.scrollTo(0, 0); Didacticiel.revoir("projet"); });
      // Il attend la 3D, qui pose ses boutons en arrivant ; au bout de six secondes, il se passe d'elle.
      var fois = 0; if (!filmVoulu) (function attendre() { var t = document.getElementById("sTester"); if (++fois < 20 && (!t || t.hidden)) { setTimeout(attendre, 300); return; } setTimeout(function () { if (!document.querySelector(".dialogue-fond")) Didacticiel.premiere("projet"); }, 500); })();
    }; document.head.appendChild(leTour);
  }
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
