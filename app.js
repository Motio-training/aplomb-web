// Aplomb sur le web : la copie de l'appli Android (écrans de Ecrans.kt, Chantiers.kt, Aide.kt), pour PC et iPhone.
// Les tutoriels, guides, images et listes viennent de l'appli (web/construire.py). Tout reste sur l'appareil ;
// avec un compte, une copie part sur le serveur pour les autres appareils (compte.js).
"use strict";
(function () {
  var D = window.DONNEES, PIC = D.PIC, C = window.Compte, racine = document.getElementById("ecran");

  // ------------------------------------------------------------ petits outils
  function E(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pic(nom, t, ep) { return '<svg class="pic" viewBox="0 0 24 24" width="' + (t || 22) + '" height="' + (t || 22) + '" fill="none" stroke="currentColor" stroke-width="' + (ep || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (PIC[nom] || "") + '"/></svg>'; }
  function sansAccents(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/’/g, "'"); }
  function accord(n, mot) { return n + " " + mot + (n > 1 ? "s" : ""); }
  function lien(r) { return "#/" + r; }
  function aller(r, remplacer) { if (remplacer) location.replace(lien(r)); else location.hash = lien(r); }
  function lire(cle, defaut) { try { var v = localStorage.getItem(cle); return v ? JSON.parse(v) : defaut; } catch (e) { return defaut; } }
  function ecrire(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); return true; } catch (e) { annoncer("Pas enregistré : la mémoire du navigateur est pleine."); return false; } }
  var minuterie = null;
  function annoncer(t) { var a = document.getElementById("annonce"); a.textContent = t; a.classList.add("visible"); clearTimeout(minuterie); minuterie = setTimeout(function () { a.classList.remove("visible"); }, 2600); }
  function partager(titre, texte) {
    if (navigator.share) navigator.share({ title: titre, text: texte }).catch(function () { });
    else if (navigator.clipboard) navigator.clipboard.writeText(texte).then(function () { annoncer("Copié : tu peux le coller où tu veux."); });
  }
  function couverture(guide) { return "guides/img/tuto_" + guide.replace(/-/g, "_") + ".webp"; }
  // Un tutoriel sans photo de couverture garde un cadre uni, pas l'icône d'une image cassée.
  document.addEventListener("error", function (e) { var i = e.target; if (i.tagName === "IMG" && /\/img\/tuto_/.test(i.src)) i.src = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="; }, true);
  function art(nom) { return "art/" + nom + ".webp"; }
  var ICONES = {}; D.ICONES.forEach(function (n) { ICONES[n] = 1; });
  // L'icône d'un article du matériel, la même que dans l'appli : « Peinture acrylique » → objets/peinture.webp (Images.kt).
  function photoArticle(nom) {
    var vides = { de: 1, du: 1, a: 1, en: 1, pour: 1, et: 1, la: 1, le: 1, les: 1, ou: 1 };
    var mots = sansAccents(nom).replace(/[^a-z0-9 ]/g, " ").split(" ").filter(function (m) { return m && !vides[m]; });
    for (var n = mots.length; n >= 1; n--) {
      var cle = mots.slice(0, n).join("_"), icone = cle in D.AUTRE_NOM ? D.AUTRE_NOM[cle] : cle;
      if (!icone) return null;
      if (ICONES[icone]) return "guides/img/objets/" + icone + ".webp";
    }
    return null;
  }
  function pictoMetier(m) { return { "Finitions": "ROULEAU", "Électricité": "ECLAIR", "Plomberie": "GOUTTE", "Chauffage": "RADIATEUR", "CVC et isolation": "RADIATEUR", "Menuiserie": "SCIE", "Extérieur": "FEUILLE", "Électronique": "PUCE", "Tous": "LIVRE" }[m] || "PRISE"; }

  // ------------------------------------------------------------ Nico et Julia (Personnages.kt)
  var PERSOS = D.PERSOS;
  function persoPour(metier) { var j = PERSOS.filter(function (p) { return p.metiers.indexOf(metier) >= 0; })[0]; return j || PERSOS[0]; }
  function autre(p) { return PERSOS[0] === p ? PERSOS[1] : PERSOS[0]; }
  function persoDe(sujet) { var t = TUTOS.filter(function (x) { return sujet.indexOf(x.titre) === 0; })[0]; return t ? t.perso : PERSOS[0]; }
  function visage(p, t) { return '<img class="visage" src="' + art(p.fichier + "_tete") + '" alt="" style="width:' + (t || 36) + "px;height:" + (t || 36) + 'px">'; }
  function metierDe(p) { var r = p.role.split(" ")[1] || ""; return r.charAt(0).toUpperCase() + r.slice(1); }

  // ------------------------------------------------------------ les tutoriels (même format que lireTutos)
  var TUTOS = [];
  function lireBloc(bloc) {
    var lignes = bloc.trim().split(/\r?\n/), tete = lignes[0].split("|"), champs = {}, gestes = [], cas = [], selonCas = {};
    // Une virgule ne coupe pas « Fil 1,5 mm² », « grains 80, 120 », « serrure, plaques et poignées », ni dans une parenthèse.
    function virgules(x) {
      var r = [];
      (x || "").split(",").forEach(function (p) {
        var t = p.trim(), prec = r[r.length - 1];
        if (prec != null && ((prec.split("(").length > prec.split(")").length) || /^[0-9a-zàâçéèêëîïôûùüÿœ]/.test(t))) r[r.length - 1] = prec + (p.charAt(0) === " " ? ", " : ",") + t;
        else r.push(t);
      });
      return r.filter(Boolean);
    }
    lignes.slice(2).forEach(function (l) {
      if (!l) return;
      var v = l.slice(3).trim().replace(/ ¶ /g, "\n\n"), g = gestes[gestes.length - 1];
      switch (l.charAt(0)) {
        case "E": var i = v.indexOf(" :: "); gestes.push({ titre: i >= 0 ? v.slice(0, i) : v, texte: i >= 0 ? v.slice(i + 4) : v, astuce: "", duree: "", voix: "", controle: "", sinon: "", autre: "" }); break;
        case "A": if (g) g.astuce = v; break;
        case "D": if (g) g.duree = /^(Laisser|Acclimater|Tremper|Attendre)/i.test(g.titre) && /\d/.test(v) && !/attente|séchage|lendemain|\+/.test(v) ? v + " d'attente" : v; break;
        case "V": if (g) g.voix = v; break;
        case "K": if (g) g.controle = v; break;
        case "R": if (g) g.sinon = v; break;
        case "X": if (g) g.autre = v; break;
        case "W": if (g) g.cas = v.split("|").map(function (c) { return c.trim(); }); break;
        case "J": var j = v.indexOf(" :: "); cas.push([(j >= 0 ? v.slice(0, j) : v).trim(), j >= 0 ? v.slice(j + 4).trim() : ""]); break;
        case "N": var x = v.split("::"); selonCas[x[0].trim()] = [virgules(x[1]), virgules(x[2])]; break;
        default: champs[l.charAt(0)] = v;
      }
    });
    function liste(c) { return virgules(champs[c]); }
    var t = {
      titre: tete[0], metier: tete[1], niveau: +tete[2], duree: tete[3], cout: tete[4], amiante: (tete[5] || "").indexOf("A") >= 0, plomb: (tete[5] || "").indexOf("P") >= 0,
      resume: lignes[1] || "", securite: champs.S || "", materiel: liste("M"), outils: liste("O"), gestes: gestes, piege: champs.P || "", controle: champs.C || "",
      pro: champs.Q || "", guide: champs.G || "", formateur: champs.F || "", intro: champs.I || "", fin: champs.Z || "", projet: champs.L || "", cas: cas, selonCas: selonCas
    };
    t.perso = PERSOS.filter(function (p) { return p.nom === t.formateur; })[0] || persoPour(t.metier);
    return t;
  }
  function chargerTutos() {
    return Promise.all(D.TUTOS_FICHIERS.map(function (f) { return fetch("tutos/" + f).then(function (r) { return r.text(); }); })).then(function (textes) {
      var parTitre = new Map();
      textes.forEach(function (t) { t.split("@@").filter(function (b) { return b.trim(); }).forEach(function (b) { var x = lireBloc(b); x.duree = dureeAnnoncee(x); parTitre.set(x.titre, x); }); });
      TUTOS = Array.from(parTitre.values());
    });
  }
  // Tutoriel à choix (poignée, télérupteur…) : les étapes, le matériel et les outils d'un cas (Donnees.kt, Tuto.pour).
  function pourCas(t, c) {
    if (!t.cas.length || !c) return t;
    var plus = t.selonCas[c] || [[], []];
    function sansDoublon(l) { return l.filter(function (x, i) { return l.indexOf(x) === i; }); }
    return Object.assign({}, t, { gestes: t.gestes.filter(function (g) { return !g.cas || g.cas.indexOf(c) >= 0; }),
      materiel: sansDoublon(t.materiel.concat(plus[0])), outils: sansDoublon(t.outils.concat(plus[1])) });
  }
  // Le cas suivi par un chantier : dit dans son titre, sinon reconnu à ses étapes.
  function casDuChantier(t, ch) {
    var noms = t.cas.map(function (c) { return c[0]; }), meme = function (c) { return pourCas(t, c).gestes.map(function (g) { return g.titre; }).join("|") === ch.etapes.map(function (e) { return e.titre; }).join("|"); };
    return noms.filter(function (c) { return ch.titre.slice(-(c.length + 2)) === "(" + c.toLowerCase() + ")"; })[0] || noms.filter(meme)[0] || null;
  }
  function titreActuel(t) { return D.ANCIENS_TITRES[t] || t; }
  function alerteActuelle(cle) { var i = cle.indexOf("|"); return i < 0 ? cle : titreActuel(cle.slice(0, i)) + cle.slice(i); }
  function tuto(titre) { titre = titreActuel(titre); return TUTOS.filter(function (t) { return t.titre === titre; })[0]; }
  function niveauDe(t) { return t.niveau === 1 ? "Débutant" : t.niveau === 2 ? "Intermédiaire" : "Confirmé"; }
  function detail(t) { return niveauDe(t) + " · " + t.duree; }

  // ------------------------------------------------------------ avancement et temps (Suivi.kt)
  var JOURNEE = 7 * 60, NOMBRE = /(\d+)(?:\s*à\s*(\d+))?\s*(min|h|s|journées?|jours?)(?![a-zé])(?:\s*(\d{2}))?/g;
  // L'attente écrite après « + » : « 5 min + 6 h d'attente », « 15 min + une nuit ». Ici un jour dure 24 h.
  function attenteApres(t) {
    var m = /(\d+|une?)(?:\s*à\s*(\d+))?\s*(min|h|nuits?|jours?|semaines?|mois)(?![a-zé])/.exec(t); if (!m) return 0;
    var n = parseInt(m[1], 10) || 1, u = { min: 1, h: 60, nuit: 720, jour: 1440, semaine: 10080 }[m[3].replace(/s$/, "")] || 43200;
    return Math.floor((n + (m[2] ? +m[2] : n)) * u / 2);
  }
  function lireDuree(texte) {
    var t = String(texte || "").toLowerCase().trim(); if (!t) return { travail: null, attente: 0, sechage: false };
    var attente = 0, sechage = t.indexOf("séchage") >= 0 || t.indexOf("selon le pot") >= 0;
    if (t.indexOf("lendemain") >= 0) { attente += 24 * 60; t = t.replace("le lendemain", "").replace(/^[ ,]+|[ ,]+$/g, ""); }
    var plus = t.indexOf("+"); if (plus >= 0) { attente += attenteApres(t.slice(plus + 1)); t = t.slice(0, plus); }
    if (t.indexOf("par jour") >= 0) { var j = /(\d+)\s*jours/.exec(t); return { travail: null, attente: attente + (j ? +j[1] : 1) * 24 * 60, sechage: sechage }; }
    if (t.indexOf("½ journée") >= 0) return { travail: JOURNEE / 2, attente: attente, sechage: sechage };
    var tr = [], m; NOMBRE.lastIndex = 0; while ((m = NOMBRE.exec(t))) tr.push(m);
    if (!tr.length) return { travail: null, attente: attente, sechage: sechage };
    function minutes(m) {
      var n = m[2] ? (+m[1] + +m[2]) / 2 : +m[1], u = m[3];
      var f = u === "min" ? 1 : u === "h" ? 60 : u === "s" ? 1 / 60 : JOURNEE;
      return Math.ceil(n * f) + (m[4] ? +m[4] : 0);
    }
    var total = minutes(tr[0]);
    if (t.indexOf(" à ") >= 0 && tr.length === 2) total = Math.floor((total + minutes(tr[1])) / 2);
    var passif = t.indexOf("attente") >= 0 || (tr[0][3] === "h" && total >= 12 * 60);
    return passif ? { travail: 0, attente: attente + total, sechage: sechage } : { travail: total, attente: attente, sechage: sechage };
  }
  // Le tutoriel avec les durées d'étapes calculées pour la surface (peinture), et sa durée en tête recalculée.
  function avecDurees(t, calc) {
    var d = calc && calc.durees; if (!d || !Object.keys(d).length) return t;
    var u = Object.assign({}, t, { gestes: t.gestes.map(function (g) { return d[g.titre] ? Object.assign({}, g, { duree: d[g.titre] }) : g; }) });
    u.duree = dureeAnnoncee(u); return u;
  }
  // La durée en tête d'un tutoriel = la somme de ses étapes (comme dureeAnnoncee dans Suivi.kt).
  function dureeAnnoncee(t) {
    var e = t.gestes.map(function (g) { return g.duree || ""; });
    if ((t.cas && t.cas.length) || !e.length || e.some(function (x) { return !x.trim(); })) return t.duree;
    if (e.map(lireDuree).some(function (d) { return d.travail == null && !d.attente; })) return t.duree;
    var s = suivi(e.map(function (x) { return { duree: x, fait: false }; })), tr;
    if (s.restant > JOURNEE) { var j = Math.round(s.restant * 2 / JOURNEE) / 2; tr = "≈ " + String(j).replace(".", ",") + " jour" + (j >= 2 ? "s" : ""); }
    else tr = enClair(s.restant);
    return tr + (s.sechage ? " + séchage" : s.attente > 0 ? " + attente" : "");
  }
  function suivi(etapes) {
    var durees = etapes.map(function (e) { return lireDuree(e.duree); });
    var connues = durees.map(function (d) { return d.travail; }).filter(function (x) { return x > 0; });
    var moyenne = connues.length ? Math.floor(connues.reduce(function (a, b) { return a + b; }, 0) / connues.length) : 30;
    var poids = durees.map(function (d) { return Math.max(d.travail == null ? moyenne : d.travail, 5); });
    var restantes = etapes.map(function (e, i) { return e.fait ? -1 : i; }).filter(function (i) { return i >= 0; });
    var restant = restantes.reduce(function (s, i) { return s + poids[i]; }, 0), somme = poids.reduce(function (a, b) { return a + b; }, 0);
    var pourcent = !etapes.length ? 0 : !restantes.length ? 100 : Math.min(99, Math.floor((somme - restant) * 100 / somme));
    return { pourcent: pourcent, faites: etapes.length - restantes.length, total: etapes.length, restant: restant,
      attente: restantes.reduce(function (s, i) { return s + durees[i].attente; }, 0), sechage: restantes.some(function (i) { return durees[i].sechage; }) };
  }
  function enClair(min) { var pas = min < 180 ? 15 : 30, m = min <= 55 ? Math.floor((min + 4) / 5) * 5 : Math.floor((min + Math.floor(pas / 2)) / pas) * pas; return m < 60 ? m + " min" : m % 60 === 0 ? m / 60 + " h" : Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0"); }
  function attenteEnClair(min) { return min >= 48 * 60 ? Math.floor(min / (24 * 60)) + " jours" : enClair(min); }

  // ------------------------------------------------------------ la mémoire de l'appareil (Donnees.kt, Memoire)
  var CLES = { profil: "aplomb-profil", chantiers: "aplomb-chantiers", apparence: "aplomb-apparence", plan: "aplomb-logement", atelier: "aplomb-atelier" };
  // Un texte que le site ne sait plus lire est mis de côté en entier (jamais écrasé), et son début de clé noté dans PERDUS :
  // la synchronisation le rend au lieu de croire qu'on l'a supprimé (compte.js, reprendrePerdus).
  var PERDUS = [];
  function lireSain(cle, element, nom, debut, bon) {
    var t = localStorage.getItem(cle), v = null; if (!t) return null;
    try { v = JSON.parse(t); } catch (e) { }
    if (v && bon(v)) return v;
    localStorage.removeItem(cle); if (t.trim() === "null") return null;
    if (C.misDeCote.garder(element, nom, "Le site n'a pas pu la lire", t, true)) PERDUS.push(debut); else { localStorage.setItem(cle, t); GELES[cle] = 1; }
    return null;
  }
  var GELES = {};   // illisible et pas de place pour le mettre de côté : on n'écrit pas par-dessus
  function lireProfil() { return Object.assign({ niveau: "", logement: "", epoque: "", installations: "", outils: [], alertes: [] }, lireSain(CLES.profil, "profil", "Profil et caisse à outils", "profil", function (v) { return typeof v === "object" && !Array.isArray(v); })); }
  function lireChantiers() { return (lireSain(CLES.chantiers, "chantiers", "Tes chantiers", "chantier:", Array.isArray) || []).filter(function (c) { return c && c.id != null; }).map(normaliser); }
  function lirePlan() { var p = lireSain(CLES.plan, "plan", "Plan de ton logement", "plan", function (v) { return Array.isArray(v.pieces); }); return p && p.pieces.length ? p : null; }
  function lireAtelier() { return lireSain(CLES.atelier, "atelier", "Tes meubles sur mesure", "projet:", function (v) { return !!v.projets && typeof v.projets === "object"; }); }
  var M = {
    profil: lireProfil(),
    chantiers: lireChantiers(),
    apparence: localStorage.getItem(CLES.apparence) || D.APPARENCES[0]
  };
  function normaliser(c) {
    // Les champs que cette version du site ne connaît pas restent : c'est peut-être l'appli, plus récente, qui les a écrits.
    return Object.assign({}, c, { id: c.id, titre: c.titre || "", tuto: titreActuel(c.tuto || ""), avant: c.avant || "", apres: c.apres || "", notes: c.notes || "", fini: c.fini || 0, projet: c.projet || "", cotes: c.cotes || {}, piece: c.piece || "", lieu: c.lieu || "", logement: c.logement || "", aide: c.aide || "",
      etapes: (c.etapes || []).map(function (e) { return Object.assign({}, e, { titre: e.titre || "", texte: e.texte || "", astuce: e.astuce || "", fait: !!e.fait, photo: e.photo || "", duree: e.duree || "" }); }),
      materiel: (c.materiel || []).map(function (a) { return Object.assign({}, a, { nom: a.nom || "", quantite: a.quantite || "1", mode: a.mode || "À acheter", pris: !!a.pris, calc: a.calc || "", source: a.source || "", acquis: a.acquis || "" }); }) });
  }
  // Un outil renommé dans l'appli (Outils.kt, ANCIENS_NOMS) garde son nom d'avant dans les caisses déjà cochées.
  function nomsActuels(l) { var v = {}; return (l || []).map(function (o) { return D.ANCIENS_NOMS[o] || o; }).filter(function (o) { return v[o] ? false : (v[o] = true); }); }
  function profilActuel(p) { p.outils = nomsActuels(p.outils); p.alertes = (p.alertes || []).map(alerteActuelle); return p; }
  profilActuel(M.profil);
  // Le site peut être ouvert dans deux onglets : ce qui est dans le navigateur fait foi, et se relit avant de changer.
  // Un onglet qui n'a pas pu écrire (plus de place) garde ce qu'il a à l'écran.
  var vus = {}, ratee = {};
  function sauver(cle, v) {
    ratee[cle] = GELES[cle] ? 1 : !ecrire(cle, v);
    if (GELES[cle]) annoncer("Pas enregistré : la mémoire du navigateur est pleine.");
    vus[cle] = localStorage.getItem(cle); return !ratee[cle];
  }
  function relire() {
    var change = false;
    if (!ratee[CLES.chantiers] && localStorage.getItem(CLES.chantiers) !== vus[CLES.chantiers]) { M.chantiers = lireChantiers(); change = true; }
    if (!ratee[CLES.profil] && localStorage.getItem(CLES.profil) !== vus[CLES.profil]) { M.profil = profilActuel(lireProfil()); change = true; }
    vus[CLES.chantiers] = localStorage.getItem(CLES.chantiers); vus[CLES.profil] = localStorage.getItem(CLES.profil);
    return change;
  }
  vus[CLES.chantiers] = localStorage.getItem(CLES.chantiers); vus[CLES.profil] = localStorage.getItem(CLES.profil);
  function sauverProfil() { sauver(CLES.profil, M.profil); C.plusTard(); }
  function sauverChantiers() { sauver(CLES.chantiers, M.chantiers); C.plusTard(); }
  // « Scie circulaire ou scie sauteuse » : un des deux suffit (comme aUnDes dans Outils.kt).
  function aOutil(o) {
    if (M.profil.outils.indexOf(o) >= 0) return true;
    var parts = o.replace(/\(.*?\)/g, "").split(/\s+ou\s+/).map(function (x) { x = x.trim(); return x.charAt(0).toUpperCase() + x.slice(1); });
    return parts.length > 1 && parts.some(function (x) { return M.profil.outils.some(function (d) { return d.toLowerCase() === x.toLowerCase(); }); });
  }
  function basculerOutil(o) { var i = M.profil.outils.indexOf(o); if (i >= 0) M.profil.outils.splice(i, 1); else M.profil.outils.push(o); sauverProfil(); }
  function alerteVue(cle) { return M.profil.alertes.indexOf(cle) >= 0; }
  function nbPieces() { var p = lire(CLES.plan, null); return p && p.pieces ? p.pieces.length : 0; }
  function nbProjets() { var a = lire(CLES.atelier, null); return a && a.projets ? Object.keys(a.projets).length : 0; }
  function chantier(id) { return M.chantiers.filter(function (c) { return String(c.id) === String(id); })[0]; }
  function modifier(id, f) { relire(); var i = M.chantiers.findIndex(function (c) { return String(c.id) === String(id); }); if (i >= 0) { M.chantiers[i] = f(M.chantiers[i]); sauverChantiers(); } }
  function nouvelId() { var id = Date.now(); while (chantier(id)) id++; return id; }
  // Les achats qui dépendent du diagnostic (D.ACHATS_SELON, comme achatSelon dans Donnees.kt).
  function achatSelon(tuto, article) { var x = (D.ACHATS_SELON || []).map(function (l) { return l.split("|"); }).filter(function (l) { return l[0] === tuto && l[1] === article; })[0]; return x ? x[2] : ""; }
  function depuisTuto(t, cas) {
    return normaliser({ id: nouvelId(), titre: cas ? t.titre + " (" + cas.toLowerCase() + ")" : t.titre, tuto: t.titre,
      etapes: t.gestes.map(function (g) { return { titre: g.titre, texte: g.texte, astuce: g.astuce, duree: g.duree }; }),
      materiel: t.materiel.map(function (n) { return achatSelon(t.titre, n) ? { nom: n, quantite: achatSelon(t.titre, n) } : { nom: n }; }).concat(t.outils.filter(function (o) { return !aOutil(o); }).map(function (n) { return { nom: n, quantite: achatSelon(t.titre, n) || "1", mode: (D.OUTILS_A_LOUER || []).indexOf(n) >= 0 ? "À louer" : "À acheter" }; })) });
  }
  function ajouter(c) { relire(); M.chantiers.unshift(c); sauverChantiers(); }

  // ------------------------------------------------------------ à tes cotes (comme Calcul.kt dans l'appli)
  fetch("guides/materiel-etapes.json").then(function (r) { return r.json(); }).then(function (j) { window.__matEtapes = j; }).catch(function () {});
  // Statut de relecture de chaque guide (guides/revision.json, écrit par guides-src/construire.py ; Relecture.kt).
  fetch("guides/revision.json").then(function (r) { return r.json(); }).then(function (j) { window.__revision = j; }).catch(function () {});
  // Décision de Nico (19/12) : plus de phrase « pas encore relu » ; le statut reste dans revision.json (Relecture.kt).
  function avisRelecture(t) { return ""; }
  // Les pièces du plan, avec l'étage quand deux portent le même nom (comme piecesDuPlan dans l'appli).
  function piecesDuPlan() {
    var l = (window.Logement ? Logement.charger().pieces : []) || [];
    return l.map(function (p) {
      var doublon = l.filter(function (q) { return q.nom === p.nom; }).length > 1, e = p.etage || 0;
      return [p.id, p.nom + (doublon ? (e === 0 ? ", rez-de-chaussée" : ", étage " + e) : "")];
    });
  }
  // Le site ne connaît que le premier logement ; un chantier d'un autre logement (appli) garde ses quantités et le nom de sa pièce.
  function ailleurs(c) { return !!c.logement && c.logement !== "p1"; }
  function nomDuChantier(c) {
    var p = c.lieu || ailleurs(c) ? null : piecesDuPlan().filter(function (x) { return x[0] === c.piece; })[0], lieu = c.lieu || (p ? p[1] : "");
    return lieu ? c.titre + " : " + lieu : c.titre;
  }
  // Le même chantier, à refaire ailleurs : étapes et matériel repartent de zéro, les quantités calculées se recalculent.
  function copieDe(c, piece) {
    var n = normaliser(JSON.parse(JSON.stringify(c)));
    n.id = nouvelId(); n.general = estGeneral(c); n.fini = 0; n.avant = ""; n.apres = ""; n.notes = ""; n.cotes = {}; n.aide = "";
    if (piece !== c.piece) n.murs = {};
    if (piece !== c.piece || !ailleurs(c)) { n.piece = piece; n.lieu = ""; n.logement = piece ? "p1" : ""; }
    n.etapes.forEach(function (e) { e.fait = false; e.photo = ""; e.aRevoir = ""; });
    delete n.renovation;   // la rénovation de l'appli d'où venait l'original (Renover.kt)
    n.materiel.forEach(function (a) { a.pris = false; a.acquis = ""; if (a.calc && a.calc === a.quantite) { a.quantite = "1"; a.calc = ""; } });
    return n;
  }
  // Le chantier d'un autre logement que celui du site (ou d'un logement supprimé) garde les quantités de l'appli.
  // Réglé sur le tutoriel général (la roue crantée, Reglage.kt) : pas de calcul, les quantités sont celles de l'exemple.
  // Un chantier d'avant la roue ne reste réglé que s'il suivait déjà une pièce, une cote ou un calcul (generalDAvant, Donnees.kt).
  function estGeneral(c) { return c.general != null ? !!c.general : !c.piece && !Object.keys(c.cotes).length && !c.materiel.some(function (a) { return a.calc; }); }
  function calculDuChantier(c) { var t = tuto(c.tuto); return estGeneral(c) || c.logement && c.logement !== "p1" ? null : calculPour(t && t.guide, c.piece, { murs: mursGardes(c) }); }
  // Un tutoriel s'ouvre en version générale ; la roue crantée le règle au plan du logement (TutosRegles, Reglage.kt). Son chantier
  // en cours décide ; sans chantier, le choix reste dans le navigateur. Les guides (chez-toi.js, projet.js) le lisent ici.
  var REGLES = "aplomb-tutos-regles";
  function chantierDuGuide(guide) { var t = TUTOS.filter(function (x) { return x.guide === guide; })[0]; return t && M.chantiers.filter(function (c) { return c.tuto === t.titre && !c.fini; })[0]; }
  function estRegle(guide) { var c = chantierDuGuide(guide); return c ? !estGeneral(c) : lire(REGLES, []).indexOf(guide) >= 0; }
  function regler(guide, oui) {
    var c = chantierDuGuide(guide), l = lire(REGLES, []).filter(function (g) { return g !== guide; });
    if (!c) { if (oui) l.push(guide); ecrire(REGLES, l); return; }
    modifier(c.id, function (x) {
      if (oui) x.general = false; else enGeneral(x);
      return x;
    });
    if (oui) suivreLesCotes(chantier(c.id));
  }
  // Les quantités et les durées calculées reprennent celles de l'exemple ; ce qui a été changé à la main, coché ou acheté reste (enGeneral, Reglage.kt).
  function enGeneral(c) {
    var t0 = tuto(c.tuto), cas = t0 && t0.cas.length ? casDuChantier(t0, c) : null, ex = t0 && depuisTuto(pourCas(t0, cas), cas);
    c.general = true; if (!ex) return;
    c.materiel.forEach(function (a) { var e = ex.materiel.filter(function (m) { return m.nom === a.nom; })[0]; if (e && a.calc && a.calc === a.quantite) { avecQuantite(a, e.quantite); a.calc = ""; } });
    c.etapes.forEach(function (e) { var x = ex.etapes.filter(function (y) { return y.titre === e.titre; })[0]; if (x && !e.fait && x.duree) e.duree = x.duree; });
  }
  window.AplombReglage = { lire: estRegle, ecrire: regler };
  function mursGardes(c) { var r = {}; Object.keys(c.murs || {}).forEach(function (p) { r[p] = c.murs[p] === "tous" ? "tous" : c.murs[p].split(",").map(Number); }); return r; }
  function calculPour(guide, piece, o) {
    if (!guide || guide.indexOf("projet-") === 0 || !window.ChezToi) return null;
    try { return ChezToi.calculer(guide, piece || "", o); } catch (e) { console.error(e); return null; }
  }
  // Le mot qui désigne l'article : « Rails de rive » et « Rail de rive F530, 3 m » → « rail ».
  function motArticle(nom) { return (sansAccents(nom).split(/[^a-z0-9]+/).filter(function (x) { return x.length >= 3 && ["kit", "jeu", "les", "des", "pour"].indexOf(x) < 0; })[0] || "").replace(/[sx]+$/, ""); }
  // La recherche en langage courant (même logique que Recherche.kt) : mots vides retirés, accents ignorés, mots comparés
  // par leur début, synonymes (D.SYNONYMES), titres des pannes qui mènent au tutoriel ; sinon les plus proches.
  var VIDES = "le la les un une de du des d l qui que qu mon ma mes ton ta a au aux en et ou pour ne pas plus est ca sa se son il elle y j je me m comment faire dans sur avec".split(" ");
  function racineMot(m) { var r = m.replace(/[sx]+$/, ""); if (r.length > 4 && /e$/.test(r)) r = r.slice(0, -1); return r; }
  function motsDeRecherche(s) { return sansAccents(s).split(/[^a-z0-9]+/).filter(function (m) { return m && VIDES.indexOf(m) < 0; }).map(racineMot).filter(function (m) { return m.length >= 2; }); }
  function equivalents(m) {
    var g = (D.SYNONYMES || []).map(function (l) { return l.split(" ").map(racineMot); }).filter(function (l) { return l.some(function (x) { return m.indexOf(x) === 0 || x.indexOf(m) === 0; }); })[0];
    return [m].concat(g || []);
  }
  // L'ordre des réponses : d'abord les titres qui contiennent les mots tapés, puis ceux qui contiennent un synonyme.
  function rangDuTitre(titre, voulus) {
    var mots = motsDeRecherche(titre);
    return voulus.reduce(function (s, eq) { function dit(q) { return mots.some(function (w) { return w.indexOf(q) === 0; }); } return s + (dit(eq[0]) ? 2 : eq.some(dit) ? 1 : 0); }, 0);
  }
  function parTitre(l, voulus) { return l.map(function (t, i) { return [t, rangDuTitre(t.titre, voulus), i]; }).sort(function (a, b) { return b[1] - a[1] || a[2] - b[2]; }).map(function (x) { return x[0]; }); }
  function chercherTutos(requete, metier) {
    var dans = TUTOS.filter(function (t) { return metier === "Tous" || t.metier === metier; }), mots = motsDeRecherche(requete);
    if (!mots.length) return { tutos: dans, exact: true };
    var voulus = mots.map(equivalents);
    var notes = dans.map(function (t) {
      var pannes = D.PANNES.filter(function (p) { return p.tuto === t.titre; }).map(function (p) { return p.titre; }).join(" ");
      var texte = motsDeRecherche(t.titre + " " + t.resume + " " + t.metier + " " + t.materiel.join(" ") + " " + t.outils.join(" ") + " " + pannes);
      return [t, voulus.filter(function (eq) { return eq.some(function (q) { return texte.some(function (w) { return w.indexOf(q) === 0; }); }); }).length];
    });
    var tous = notes.filter(function (n) { return n[1] === mots.length; }).map(function (n) { return n[0]; });
    if (tous.length) return { tutos: parTitre(tous, voulus), exact: true };
    var rang = new Map(notes.map(function (n) { return [n[0], rangDuTitre(n[0].titre, voulus)]; }));
    return { tutos: notes.filter(function (n) { return n[1] > 0; }).sort(function (a, b) { return b[1] - a[1] || rang.get(b[0]) - rang.get(a[0]); }).slice(0, 8).map(function (n) { return n[0]; }), exact: false };
  }
  // Les racines (5 lettres) des mots longs : « Lames de stratifié » et « Parquet stratifié » partagent « strat ».
  function racines(nom) { return sansAccents(nom).split(/[^a-z0-9]+/).filter(function (x) { return x.length >= 5; }).map(function (x) { return x.slice(0, 5); }); }
  // L'article du chantier pour un nom du calcul : même nom, sinon même mot principal, sinon un seul qui partage une racine.
  function articleDuChantier(c, nom) {
    var a = c.materiel.filter(function (m) { return m.nom === nom; })[0];
    if (a) return a;
    var l = c.materiel.filter(function (m) { return motArticle(m.nom) === motArticle(nom); });
    if (l.length) return l.length === 1 ? l[0] : null;
    var r = racines(nom);
    l = c.materiel.filter(function (m) { return racines(m.nom).some(function (x) { return r.indexOf(x) >= 0; }); });
    return l.length === 1 ? l[0] : null;
  }
  // Les règles de Quantites.kt : un article déjà acheté dont il faut maintenant plus redevient à acheter.
  function avecQuantite(a, q) {
    if (q === a.quantite) return;
    var achete = a.pris ? a.acquis || (a.quantite === "1" && !a.calc ? "?" : a.quantite) : a.acquis || "";
    a.quantite = q;
    if (achete) { a.pris = achete !== "?" && ChezToi.manque(achete, q) === ""; a.acquis = achete === q ? "" : achete; }
  }
  function cocher(a) { a.pris = !a.pris; a.acquis = ""; }
  function reste(a) { return a.acquis && a.acquis !== "?" && !a.pris && window.ChezToi ? ChezToi.manque(a.acquis, a.quantite) || "" : ""; }
  function dejaAchete(a) {
    if (!a.acquis || a.pris) return "";
    if (a.acquis === "?") return "Tu l'avais coché avant de connaître la quantité : vérifie que tu en as assez.";
    return "Déjà acheté : " + a.acquis + "." + (reste(a) ? " Il manque " + reste(a) + "." : " Ce qu'il faut a changé : compare avant de racheter.");
  }
  function pourLesCourses(a) { return (reste(a) || a.quantite) + " × " + a.nom + " (" + a.mode.toLowerCase() + (reste(a) ? ", en plus de ce que tu as" : a.acquis && a.acquis !== "?" ? ", déjà acheté : " + a.acquis : "") + ")"; }
  // Les quantités calculées entrent dans le chantier ; une quantité changée à la main n'est pas touchée.
  function appliquer(c, calc) {
    var change = false, d = (calc && calc.durees) || {};
    // Les durées calculées pour la surface remplacent celles de l'exemple, sur les étapes pas encore faites.
    c.etapes.forEach(function (e) { if (d[e.titre] && !e.fait && e.duree !== d[e.titre]) { e.duree = d[e.titre]; change = true; } });
    ((calc && calc.liste) || []).forEach(function (x) {
      var nomme = function (n) { return c.materiel.filter(function (m) { return m.nom === n; })[0]; };
      var a = nomme(x[0]) || nomme(x[2]) || articleDuChantier(c, x[0]);
      // x[2] : l'article que celui-ci remplace (suspentes pour béton) ; ce qui était acheté ne sert plus.
      if (a && a.nom === x[2]) { a.nom = x[0]; a.pris = false; a.acquis = ""; change = true; }
      if (a && (a.quantite === a.calc || a.quantite === "1" && !a.calc) && (a.quantite !== x[1] || a.calc !== x[1])) { avecQuantite(a, x[1]); a.calc = x[1]; change = true; }
    });
    return change;
  }
  // Les chantiers créés avant la 0.72 avaient des noms coupés à la virgule (« Fil 1 » et « 5 mm² ») : on les recolle.
  function recoller(c, t) {
    var change = false, tous = t.materiel.concat.apply(t.materiel, Object.keys(t.selonCas || {}).map(function (k) { return t.selonCas[k][0] || []; }));
    tous.filter(function (n) { return n.indexOf(",") >= 0; }).forEach(function (nom) {
      var p = nom.split(",").map(function (x) { return x.trim(); }).filter(Boolean), a = function (n) { return c.materiel.filter(function (x) { return x.nom === n; })[0]; };
      if (a(nom) || !p.every(a)) return;
      a(p[0]).nom = nom; c.materiel = c.materiel.filter(function (x) { return p.slice(1).indexOf(x.nom) < 0; }); change = true;
    });
    return change;
  }
  function suivreLesCotes(c) {
    var t = tuto(c.tuto), calc = calculDuChantier(c), change = false;
    // Un chantier sans pièce (d'avant, ou plan dessiné après) prend celle du calcul, et la garde.
    if (!c.fini && !c.piece && calc && calc.piece) { c.piece = calc.piece; change = true; }
    if (c.fini) return calc;   // un chantier terminé garde ce qui a servi
    if ((t && recoller(c, t)) | appliquer(c, calc) | change) sauverChantiers();
    return calc;
  }
  // Le matériel (pas les outils) à sortir pour une étape : celui que le guide précise, sinon celui dont l'étape parle.
  function materielDeLEtape(c, t, e, calc) {
    var etapes = (calc && calc.etapes) || {};
    if (etapes[e.titre]) return etapes[e.titre];
    if (Object.keys(etapes).length || !t) return [];
    // La table relue à la main (guides/materiel-etapes.json) ; un article absent du chantier n'est pas rappelé.
    var table = window.__matEtapes && window.__matEtapes[t.titre];
    if (table) return (table[e.titre] || []).map(function (nom) {
      var a = articleDuChantier(c, nom);
      return a ? [nom, a.quantite === "1" ? "" : a.quantite] : null;
    }).filter(Boolean);
    var g = t.gestes.filter(function (x) { return x.titre === e.titre; })[0], texte = sansAccents(e.titre + " " + e.texte + " " + (g ? g.voix || "" : ""));
    var conso = t.materiel.concat.apply(t.materiel, Object.keys(t.selonCas || {}).map(function (k) { return t.selonCas[k][0] || []; }));
    return c.materiel.filter(function (a) { var m = motArticle(a.nom); return conso.indexOf(a.nom) >= 0 && m.length >= 3 && new RegExp("\\b" + m + "[sx]?\\b").test(texte); })
      .map(function (a) { return [a.nom, a.quantite === "1" ? "" : a.quantite]; });
  }
  function budgetPour(cout, surface) {
    var m = /(\d+) à (\d+) € \((\d+) m²\)/.exec(cout);
    if (!m || !(surface > 0)) return cout;
    function prix(x) { return Math.ceil(+x * surface / +m[3] / 10) * 10; }
    return prix(m[1]) + " à " + prix(m[2]) + " € (" + surface.toFixed(1).replace(".", ",") + " m²)";
  }
  // La carte « Calculé pour » : la pièce choisie, ses chiffres, et le moyen d'ajuster les cotes.
  function cartesCotes(guide, calc, choisir) {
    if (!calc) return "";
    var cotes = lien("page/logement.html");
    if (calc.sansPiece && calc.depannage) return "";
    if (calc.pieceDisparue) return '<div class="carte" style="display:block"><b>La pièce de ce chantier n\'est plus dans ton plan</b>' + corps("Ses quantités restent celles d'avant. Redessine-la, ou duplique ce chantier pour une autre pièce : tout se recalcule.", true) + discret("Ouvrir mon plan", "", { href: cotes, picto: "EQUERRE" }) + "</div>";
    if (calc.sansPiece) return '<div class="carte" style="display:block"><b>Adapte ce tutoriel à tes cotes</b>' + corps("Les quantités sont celles d'un exemple. Dessine ta pièce : tout se recalcule.", true) + discret("Entrer mes cotes", "", { href: cotes, picto: "EQUERRE" }) + "</div>";
    actions.piece = function (v) { var l = Logement.charger(); l.choix[guide] = { piece: v }; Logement.enregistrer(l); C.plusTard(); afficher(); };
    return '<div class="carte" style="display:block"><b>Calculé pour : ' + E(calc.nom) + "</b>" + (calc.manquantes ? corps((calc.manquantes === 1 ? "Une pièce de ce chantier n'est" : calc.manquantes + " pièces de ce chantier ne sont") + " plus dans ton plan : le total ne compte que les autres.", true) : "") +
      // Un chantier a sa pièce : pas de liste à choisir (pour une autre pièce, on le duplique).
      (choisir && calc.pieces.length > 1 ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">' + calc.pieces.map(function (p) { return '<button type="button" class="lien" data-act="piece" data-v="' + E(p[0]) + '"' + (p[0] === calc.piece ? ' style="font-weight:700"' : "") + ">" + (p[0] === calc.piece ? "● " : "○ ") + E(p[1]) + "</button>"; }).join("") + "</div>" : "") +
      calc.chiffres.map(function (x) { return "<div><b>" + E(x[0]) + '</b> <span class="gris">' + E(x[1]) + "</span></div>"; }).join("") + discret("Ajuster mes cotes", "", { href: cotes, picto: "EQUERRE" }) + "</div>";
  }
  function illustrations() { return localStorage.getItem("aplomb-illustrations") === "1"; }
  function choixIllustrations() {
    actions.illus = function () { localStorage.setItem("aplomb-illustrations", illustrations() ? "0" : "1"); afficher(); };
    return '<label class="coche"><input type="checkbox" data-act="illus"' + (illustrations() ? " checked" : "") + '><span><b>Afficher les illustrations</b><small class="gris" style="display:block">Chaque étape s\'ouvre avec ses dessins</small></span></label>';
  }

  // Ce que le compte synchronise : le même format que l'appli Android.
  function profilTrie(p) { p = profilActuel(Object.assign({ niveau: "", logement: "", epoque: "", installations: "" }, JSON.parse(JSON.stringify(p)))); p.outils.sort(); p.alertes.sort(); return p; }
  C.donnees({
    lire: function () {
      relire();
      var r = { profil: profilTrie(M.profil) };
      M.chantiers.forEach(function (c) { r["chantier:" + c.id] = c; });
      var plan = lirePlan(); if (plan) r.plan = plan;
      var at = lireAtelier(); if (at) Object.keys(at.projets).forEach(function (id) { r["projet:" + id] = at.projets[id]; });
      return r;
    },
    // Les autres logements et les fichiers des scans sont à l'appli : le site n'y touche pas.
    prend: function (cle) { return cle === "profil" || cle === "plan" || /^(chantier|projet):/.test(cle); },
    perdus: function () { lirePlan(); lireAtelier(); var p = PERDUS; PERDUS = []; return p; },
    normaliser: function (cle, v) { return cle === "profil" ? profilTrie(v) : cle.indexOf("chantier:") === 0 ? normaliser(v) : v; },
    nom: function (cle, v) {
      function de(x) { return " « " + (x || "sans nom") + " »"; }
      return cle === "profil" ? "Profil et caisse à outils" : cle === "plan" ? "Plan de ton logement" : cle.indexOf("chantier:") === 0 ? "Chantier" + de(v && v.titre) : "Meuble" + de(v && v.nom);
    },
    depart: function (cle, v) { return cle.indexOf("chantier:") === 0 ? Math.max(+v.id || 0, v.fini || 0) : cle.indexOf("projet:") === 0 ? v.maj || 0 : 0; },
    resume: function () {
      relire(); var plan = lirePlan(), n = nbProjets();
      return [M.chantiers.length ? accord(M.chantiers.length, "chantier") : "", plan ? "un plan de " + accord(plan.pieces.length, "pièce") : "", n ? accord(n, "meuble") : ""].filter(Boolean).join(", ");
    },
    ecrire: function (cle, v) {
      relire();
      if (cle === "profil") { if (v) { M.profil = profilActuel(Object.assign({}, M.profil, v)); return sauver(CLES.profil, M.profil); } }
      else if (cle === "plan") { if (v) return ecrire(CLES.plan, v); localStorage.removeItem(CLES.plan); }
      else if (cle.indexOf("chantier:") === 0) {
        var id = cle.slice(9), avant = M.chantiers, ici = chantier(id);
        M.chantiers = avant.filter(function (c) { return String(c.id) !== id; });
        // Une ancienne version du site n'écrivait pas tous les champs (la pièce, le logement…) : ceux d'ici restent.
        if (v) { M.chantiers.push(normaliser(C.garderInconnus(JSON.parse(JSON.stringify(v)), ici))); M.chantiers.sort(function (a, b) { return b.id - a.id; }); }
        if (!sauver(CLES.chantiers, M.chantiers)) { M.chantiers = avant; return false; }
      } else if (cle.indexOf("projet:") === 0) {
        var at = lireAtelier() || { v: 1, projets: {} };
        if (v) at.projets[cle.slice(7)] = v; else delete at.projets[cle.slice(7)];
        return ecrire(CLES.atelier, at);
      }
      return true;
    }
  });
  // Une page du plan, de l'atelier ou d'un guide est ouverte : elle a chargé le plan et le réécrira. Rien n'arrive sous elle.
  function pageOuverte() { return /^(guide|page)$/.test(route().nom); }
  C.pendant(function (cle) { return pageOuverte() && (cle === "plan" || cle.indexOf("projet:") === 0); });
  function enTrainDEcrire() { var e = document.activeElement; return !!e && /^(INPUT|TEXTAREA)$/.test(e.tagName) && e.type !== "checkbox"; }
  C.ecouter(function (etat) {
    if (etat.fini && etat.fini.cote) annoncer(accord(etat.fini.cote, "version") + " mise" + (etat.fini.cote > 1 ? "s" : "") + " de côté : vois « Mon compte ».");
    if (route().nom === "compte" ? !enTrainDEcrire() : etat.fini && etat.fini.recus && !pageOuverte() && !enTrainDEcrire()) afficher();
  });

  // Remet une version mise de côté (reprendreVersion, MisDeCote.kt). Un chantier ou un meuble s'ajoute à côté ; le plan et le
  // profil, uniques sur le site, changent de place avec ceux d'ici. Rend le message ; null : rien n'a pu en être tiré.
  function reparerJson(t) {   // un texte coupé en route : on revient au dernier élément entier et on referme
    try { return JSON.parse(t); } catch (e) { }
    var pile = [], texte = false, saut = false, bon = -1, fin = "";
    for (var i = 0; i < t.length; i++) {
      var c = t.charAt(i);
      if (texte) { if (saut) saut = false; else if (c === "\\") saut = true; else if (c === '"') texte = false; continue; }
      if (c === '"') texte = true;
      else if (c === "{") pile.push("}"); else if (c === "[") pile.push("]");
      else if (c === "}" || c === "]") { if (!pile.length) break; pile.pop(); bon = i + 1; fin = pile.slice().reverse().join(""); }
      else if (c === ",") { bon = i; fin = pile.slice().reverse().join(""); }
    }
    try { return bon > 0 ? JSON.parse(t.slice(0, bon) + fin) : null; } catch (e) { return null; }
  }
  function reprendreVersion(v) {
    var x = reparerJson(v.texte), suite = " (version du " + new Date(v.quand).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) + ")", fait = null;
    if (!x || typeof x !== "object") return null;
    function unChantier(o) {
      if (!o || o.id == null) return false;
      var n = normaliser(o); if (chantier(n.id)) { n.id = nouvelId(); n.titre += suite; }
      M.chantiers.push(n); M.chantiers.sort(function (a, b) { return b.id - a.id; });
      if (sauver(CLES.chantiers, M.chantiers)) return true;
      M.chantiers.splice(M.chantiers.indexOf(n), 1); return false;
    }
    function meubles(p) {
      var at = lireAtelier() || { v: 1, projets: {} }, n = 0;
      Object.keys(p || {}).forEach(function (k) {
        var o = p[k], id = k; if (!o || typeof o !== "object") return;
        if (at.projets[k]) { id = "p-" + (Date.now() + n).toString(36); o.id = id; o.nom = (o.nom || "Mon meuble") + suite; }
        at.projets[id] = o; n++;
      });
      return n && ecrire(CLES.atelier, at) ? n : 0;
    }
    relire();
    if (v.cle === "chantiers") { var n = (Array.isArray(x) ? x : []).filter(unChantier).length; if (n) fait = "C'est fait : " + accord(n, "chantier") + " de retour."; }
    else if (v.cle.indexOf("chantier:") === 0) { if (unChantier(x)) fait = "C'est fait : le chantier est dans « Mes chantiers »."; }
    else if (v.cle === "atelier") { var m = meubles(x.projets); if (m) fait = "C'est fait : " + accord(m, "meuble") + " de retour dans l'atelier."; }
    else if (v.cle.indexOf("projet:") === 0) { var p = {}; p[v.cle.slice(7)] = x; if (meubles(p)) fait = "C'est fait : le meuble est dans l'atelier."; }
    else if (v.cle === "plan" && Array.isArray(x.pieces) && x.pieces.length) {
      var ici = lirePlan();
      if ((!ici || C.misDeCote.garder("plan", "Plan de ton logement", "Remplacé par une version reprise", JSON.stringify(ici))) && ecrire(CLES.plan, x)) fait = "C'est fait : ce plan est revenu." + (ici ? " L'autre est mis de côté à son tour." : "");
    } else if (v.cle === "profil" && C.misDeCote.garder("profil", "Profil et caisse à outils", "Remplacé par une version reprise", JSON.stringify(M.profil))) {
      M.profil = profilActuel(Object.assign({}, M.profil, x)); if (sauver(CLES.profil, M.profil)) fait = "C'est fait : ton profil d'avant est remis. L'autre est mis de côté à son tour.";
    }
    if (fait) { C.misDeCote.oublier(v.id); C.plusTard(); }
    return fait;
  }
  function versionsMisesDeCote(e) {
    var l = C.misDeCote.liste(); if (!l.length) return "";
    function version(id) { return C.misDeCote.liste().filter(function (x) { return x.id === id; })[0]; }
    actions.reprendre = function (id) { var v = version(id); if (!v) return; e.erreur = ""; e.message = reprendreVersion(v) || ""; if (!e.message) e.erreur = "Cette version n'a pas pu être reprise : elle est trop abîmée, ou il n'y a plus assez de place."; afficher(); window.scrollTo(0, 0); };
    actions.copierVersion = function (id) { var v = version(id); if (v) partager(v.nom, v.texte); };
    actions.oublierVersion = function (id) { var v = version(id); if (v && confirm("Supprimer cette version ?\n\n" + v.nom + ". C'est définitif.")) { C.misDeCote.oublier(id); afficher(); } };
    return titre("Versions mises de côté", String(l.length)) + corps("Quand deux appareils ont changé la même chose, la version la plus récente est gardée et l'autre arrive ici. Un chantier ou un meuble repris s'ajoute à côté ; un plan repris échange sa place avec le plan actuel.", true) +
      l.map(function (v) {
        return '<div class="carte" style="display:block"><b>' + E(v.nom) + '</b><p class="corps gris petit" style="margin-top:4px">' + E(v.raison) + ". Mise de côté le " + new Date(v.quand).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) + ".</p>" +
          '<button type="button" class="lien" data-act="reprendre" data-v="' + E(v.id) + '">Reprendre</button> ' + (v.illisible ? '<button type="button" class="lien" data-act="copierVersion" data-v="' + E(v.id) + '">Partager</button> ' : "") + '<button type="button" class="lien" data-act="oublierVersion" data-v="' + E(v.id) + '">Supprimer</button></div>';
      }).join("");
  }

  // Les photos des chantiers restent dans le navigateur (IndexedDB) ; elles ne partent pas avec le compte.
  var photos = (function () {
    var base = null;
    function ouvrir() {
      if (base) return base;
      base = new Promise(function (ok, ko) { var r = indexedDB.open("aplomb-photos", 1); r.onupgradeneeded = function () { r.result.createObjectStore("photos"); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); }; });
      base.catch(function () { base = null; });   // refusé une fois (navigation privée, place) : on réessaiera
      return base;
    }
    return {
      lire: function (cle) { return ouvrir().then(function (b) { return new Promise(function (ok) { var q = b.transaction("photos").objectStore("photos").get(cle); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; }); }); },
      ecrire: function (cle, v) { return ouvrir().then(function (b) { return new Promise(function (ok, ko) { var t = b.transaction("photos", "readwrite"); t.objectStore("photos").put(v, cle); t.oncomplete = ok; t.onerror = t.onabort = function () { ko(t.error || new Error("photo")); }; }); }); },
      effacer: function (cle) { return ouvrir().then(function (b) { b.transaction("photos", "readwrite").objectStore("photos").delete(cle); }); }
    };
  })();
  function reduirePhoto(fichier) {
    return new Promise(function (ok, ko) {
      var img = new Image(); img.onload = function () {
        var r = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * r); c.height = Math.round(img.height * r); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        ok(c.toDataURL("image/jpeg", 0.85)); URL.revokeObjectURL(img.src);
      }; img.onerror = ko; img.src = URL.createObjectURL(fichier);
    });
  }

  // ------------------------------------------------------------ éléments (Composants.kt)
  function logo(t) {
    return '<span class="logo" style="font-size:' + t + 'px" aria-label="Aplomb"><svg viewBox="-410 0 820 876" style="height:' + (t * 0.72) + 'px;width:' + (t * 0.72 * 820 / 876) + 'px;margin-bottom:' + (t * 0.21) + 'px" fill-rule="evenodd" aria-hidden="true"><path d="M-84 0L84 0L410 876L249 876L189 696L-189 696L-249 876L-410 876Z M-18 101L-18 290L-116 290Q-124 290 -124 298L-124 393L0 631L124 393L124 298Q124 290 116 290L18 290L18 101Z"/></svg><span aria-hidden="true">plomb</span></span>';
  }
  function titre(t, droite, href) { return '<div class="titre"><h2>' + E(t) + "</h2>" + (droite ? href ? '<a href="' + href + '">' + E(droite) + "</a>" : "<span>" + E(droite) + "</span>" : "") + "</div>"; }
  function corps(t, gris) { return '<p class="corps' + (gris ? " gris" : "") + '">' + E(t) + "</p>"; }
  function bouton(t, act, opts) { opts = opts || {}; return (opts.href ? '<a class="bouton" href="' + opts.href + '">' : '<button type="button" class="bouton" data-act="' + act + '"' + (opts.inactif ? " disabled" : "") + ">") + (opts.picto ? pic(opts.picto, 20, 2) : "") + E(t) + (opts.href ? "</a>" : "</button>"); }
  // Le lien vers le film 3D d'un tutoriel (page film.html), ouvert sur une étape ; vide si le tutoriel n'en a pas.
  function film3d(t, etape) { return t && t.guide && (D.FILMS3D || []).indexOf(t.guide) >= 0 ? lien("page/" + encodeURIComponent("film.html?t=" + t.guide + (etape ? "&etape=" + encodeURIComponent(etape) : ""))) : ""; }
  function discret(t, act, opts) { opts = opts || {}; return (opts.href ? '<a class="discret' + (opts.danger ? " danger" : "") + '" href="' + opts.href + '">' : '<button type="button" class="discret' + (opts.danger ? " danger" : "") + '" data-act="' + act + '">') + (opts.picto ? pic(opts.picto, 18) : "") + E(t) + (opts.href ? "</a>" : "</button>"); }
  function entree(t, d, picto, href) { return '<a class="entree" href="' + href + '">' + (picto ? '<span class="gris">' + pic(picto) + "</span>" : "") + "<div><b>" + E(t) + "</b>" + (d ? "<small>" + E(d) + "</small>" : "") + '</div><span class="gris">' + pic("SUIVANT", 18) + "</span></a>"; }
  function groupe(t, lignes) {
    return '<div class="groupe"><h3>' + E(t) + '</h3><div class="bloc">' + lignes.map(function (l) {
      return '<a href="' + l.href + '"><span class="gris">' + pic(l.picto) + "</span><div><b>" + E(l.titre) + "</b>" + (l.detail ? "<small>" + E(l.detail) + "</small>" : "") + "</div>" + (l.valeur ? '<span class="valeur">' + E(l.valeur) + "</span>" : "") + '<span class="gris">' + pic("SUIVANT", 18) + "</span></a>";
    }).join("") + "</div></div>";
  }
  function choix(options, pris, act, defile) { return '<div class="choix' + (defile ? " defile" : "") + '" role="radiogroup">' + options.map(function (o) { return '<button type="button" role="radio" aria-checked="' + (o === pris) + '" class="' + (o === pris ? "pris" : "") + '" data-act="' + act + '" data-v="' + E(o) + '">' + (o === pris ? pic("COCHE", 16, 2.6) : "") + E(o) + "</button>"; }).join("") + "</div>"; }
  function champ(nom, valeur, act, lignes, type, neuf) {
    return '<label class="champ"><span>' + E(nom) + "</span>" + (lignes > 1 ? '<textarea rows="' + lignes + '" data-in="' + act + '">' + E(valeur) + "</textarea>" : '<input type="' + (type || "text") + '" value="' + E(valeur) + '" data-in="' + act + '"' + (type === "password" ? ' autocomplete="' + (neuf ? "new" : "current") + '-password"' : "") + ">") + "</label>";
  }
  function coche(t, coche, act, v) { return '<label class="coche"><input type="checkbox"' + (coche ? " checked" : "") + ' data-act="' + act + '" data-v="' + E(v == null ? t : v) + '"><span>' + E(t) + "</span></label>"; }
  function puce(t) { return '<div class="puce"><span>' + E(t) + "</span></div>"; }
  function chiffres(paires) { return '<div class="chiffres">' + paires.map(function (p) { return "<div><small>" + E(p[0]) + "</small><b>" + E(p[1]) + "</b></div>"; }).join("") + "</div>"; }
  function alerte(t, texte, act, cle) { return '<div class="alerte" role="note">' + pic("DANGER", 22, 2) + "<div><b>" + E(t) + "</b><p>" + E(texte) + "</p>" + (act ? '<button type="button" data-act="' + act + '" data-v="' + E(cle) + '">OK, compris</button>' : "") + "</div></div>"; }
  function vigilance(t, texte) { return '<div class="vigilance">' + pic("ATTENTION") + "<div><b>" + E(t) + "</b><p class=\"corps\">" + E(texte) + "</p></div></div>"; }
  function encart(texte, titreE, perso) { perso = perso || PERSOS[0]; return '<div class="encart">' + visage(perso) + "<div>" + (titreE ? "<b>" + E(titreE) + "</b><p>" + E(texte) + "</p>" : "<p><b>" + E(perso.nom) + "</b> · " + E(texte) + "</p>") + "</div></div>"; }
  function conseil(texte, t) { return '<div class="encart"><div><b>' + E(t || "Mon conseil") + "</b><p>" + E(texte) + "</p></div></div>"; }
  function repere(t, texte, classe) { return '<div class="repere"><b class="' + (classe || "") + '">' + E(t) + "</b><p>" + E(texte) + "</p></div>"; }
  function numero(n, fait, courante) { return '<span class="numero' + (fait ? " fait" : courante ? " courante" : "") + '">' + (fait ? pic("COCHE", 15, 3) : n) + "</span>"; }
  function barreAv(p) { return '<div class="barre-av" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + p + '%"></i></div>'; }
  function segments(faites) { var c = faites.indexOf(false); return '<div class="segments">' + faites.map(function (f, i) { return '<i class="' + (f ? "fait" : i === c ? "courante" : "") + '"></i>'; }).join("") + "</div>"; }
  function illustration(nom, alt) { return '<img class="illustration" src="' + art(nom) + '" alt="' + E(alt || "") + '" onerror="this.remove()">'; }
  function ligneTuto(t, avecMetier) {
    return '<a class="ligne" href="' + lien("tuto/" + encodeURIComponent(t.titre)) + '">' + (t.guide ? '<img class="vignette" src="' + couverture(t.guide) + '" alt="" loading="lazy">' : '<span class="vignette">' + pic(pictoMetier(t.metier), 24) + "</span>") +
      "<div><b>" + E(t.titre) + '</b><small>' + E(avecMetier ? t.metier + " · " + detail(t) : detail(t)) + '</small></div><span class="gris">' + pic("SUIVANT", 18) + "</span></a>";
  }
  function cartePhoto(t, opts) {
    opts = opts || {};
    return '<a class="photo-carte' + (opts.grand ? " grand" : "") + '" href="' + lien("tuto/" + encodeURIComponent(t.titre)) + '">' + (t.guide ? '<img class="img" src="' + couverture(t.guide) + '" alt="" loading="lazy">' : '<span class="img"></span>') +
      '<span class="sur">' + E(t.metier) + "</span><b>" + E(t.titre) + "</b><small>" + E(opts.grand ? detail(t) + " · " + t.cout : detail(t)) + "</small></a>";
  }

  // ------------------------------------------------------------ la page et la navigation
  var ONGLETS = ["accueil", "tutos", "chantiers", "profil"];
  function page(o) {
    var h = "";
    if (o.photo != null) h += '<div class="photo-tete">' + (o.photo ? '<img src="' + o.photo + '" alt="" onerror="this.remove()">' : "") + '<button type="button" class="retour" data-act="retour" aria-label="Retour">' + pic("RETOUR", 22, 2) + "</button>" + (o.roue || "") + "</div>";
    h += '<div class="page' + (o.large ? " large" : "") + '">';
    if (o.photo == null) {
      h += '<div class="entete">' + (o.retour ? '<button type="button" class="retour" data-act="retour" aria-label="Retour">' + pic("RETOUR", 22, 2) + "</button>" : "");
      if (o.entete) h += o.entete;
      else if (o.retour) h += "<h1>" + E(o.titre) + "</h1>";
      else h += '<div class="grand"><h1>' + E(o.titre) + "</h1>" + (o.sousTitre ? "<p>" + E(o.sousTitre) + "</p>" : "") + "</div>";
      h += "</div>";
    } else h += '<div style="height:18px"></div>';
    h += '<div class="contenu">' + o.corps + "</div></div>";
    if (o.pied) h += '<div class="pied">' + o.pied + "</div>";
    return h;
  }
  // Une adresse abîmée (« %zz », un lien coupé par une messagerie) ne doit pas laisser une page blanche.
  function decoder(m) { try { return decodeURIComponent(m); } catch (e) { return m; } }
  function route() {
    var h = location.hash.replace(/^#\/?/, ""), q = "", i = h.indexOf("?");
    if (i >= 0) { q = h.slice(i + 1); h = h.slice(0, i); }
    var morceaux = h.split("/").map(decoder);
    var params = {}; q.split("&").forEach(function (p) { if (!p) return; var kv = p.split("="); params[kv[0]] = decoder(kv[1] || ""); });
    return { nom: morceaux[0] || "accueil", args: morceaux.slice(1), params: params };
  }
  var actions = {}, apres = null;
  function afficher() {
    var r = route(), f = ECRANS[r.nom] || ECRANS.accueil;
    actions = {}; apres = null;
    var html;
    try { html = f.apply(null, [r.args, r.params]); } catch (e) { console.error(e); html = page({ titre: "Oups", retour: true, corps: corps("Cette page n'a pas pu s'afficher.") }); }
    var avecOnglets = ONGLETS.indexOf(r.nom) >= 0 || r.nom === "";
    document.body.classList.toggle("avec-onglets", avecOnglets);
    racine.innerHTML = html;
    navigation(r.nom);
    if (apres) apres();
    document.title = (racine.querySelector("h1") ? racine.querySelector("h1").textContent + " · " : "") + "Aplomb";
  }
  function navigation(nom) {
    var o = [["accueil", "MAISON", "Accueil"], ["tutos", "LIVRE", "Tutos"], [null, "PLUS", "Nouveau"], ["chantiers", "CARNET", "Chantiers"], ["profil", "PERSONNE", "Profil"]];
    document.getElementById("onglets").innerHTML = o.map(function (x) {
      if (!x[0]) return '<a class="centre" href="' + lien("projet") + '" aria-label="Nouveau chantier"><span class="boite">' + pic(x[1], 22, 2.2) + "</span>" + x[2] + "</a>";
      return '<a href="' + lien(x[0]) + '" class="' + (x[0] === nom ? "ouvert" : "") + '"' + (x[0] === nom ? ' aria-current="page"' : "") + '><span class="boite">' + pic(x[1], 22) + "</span>" + x[2] + "</a>";
    }).join("");
    var cote = [["accueil", "MAISON", "Accueil"], ["tutos", "LIVRE", "Tutoriels"], ["chantiers", "CARNET", "Mes chantiers"], ["probleme", "PROBLEME", "J'ai un problème"], ["verifier", "VERIFIER", "Je vérifie"], ["profil", "PERSONNE", "Profil"]];
    document.getElementById("cote").innerHTML = '<a class="logo-lien" href="' + lien("accueil") + '" style="padding:0;background:none">' + logo(28) + "</a>" +
      '<a class="bouton" href="' + lien("projet") + '">' + pic("PLUS", 20, 2) + "Nouveau chantier</a>" +
      cote.map(function (x) { return '<a href="' + lien(x[0]) + '" class="' + (x[0] === nom ? "ouvert" : "") + '">' + pic(x[1]) + E(x[2]) + "</a>"; }).join("") +
      '<p class="bas">' + (C.connecte() ? "Connecté : " + E(C.identifiant()) : "Sans compte : tout reste sur cet appareil.") + "<br>Aplomb " + E(D.VERSION) + ", version web gratuite.</p>";
  }
  // Un toucher sur [data-act] appelle l'action de l'écran ; une saisie sur [data-in] aussi.
  racine.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]"); if (!el || !racine.contains(el)) return;
    var a = el.getAttribute("data-act");
    if (a === "retour") { e.preventDefault(); if (history.length > 1) history.back(); else aller("accueil"); return; }
    if (el.type === "checkbox" || el.type === "radio") { if (actions[a]) actions[a](el.getAttribute("data-v"), el, e); return; }
    if (actions[a]) { e.preventDefault(); actions[a](el.getAttribute("data-v"), el, e); }
  });
  racine.addEventListener("input", function (e) { var el = e.target.closest("[data-in]"); if (el && actions[el.getAttribute("data-in")]) actions[el.getAttribute("data-in")](el.value, el, e); });
  racine.addEventListener("change", function (e) { var el = e.target.closest("[data-change]"); if (el && actions[el.getAttribute("data-change")]) actions[el.getAttribute("data-change")](el, e); });

  // ------------------------------------------------------------ alertes d'un tutoriel
  // Une seule sorte d'alerte à l'ouverture d'un tutoriel : couper le courant, ou l'eau. Le reste de la consigne se lit en texte simple,
  // dans « Avant de commencer » (coupure et aPrevoir dans Securite.kt : mêmes règles).
  var COURANT = /(^|[^\p{L}])coup[\p{L}]*[^.]*(^|[^\p{L}])(circuit|courant|disjoncteur|alimentation|chauffe-eau)|(^|[^\p{L}])(circuit|courant|disjoncteur|manettes?|chauffe-eau)(?!\p{L})[^.]*(coup|bloqu)|absence de tension|débranchée|vérifie au VAT/iu;
  var EAU = /(^|[^\p{L}])coupe[rz]? l'eau|(^|[^\p{L}])eau(?!\p{L})[^.]*(coupée|vidang)|robinet[^.]*fermé|(^|[^\p{L}])ferme[^.]*robinet/iu;
  function phrasesDeSecurite(texte) {
    return (texte || "").trim().split(/(?<=[.!?])\s+/).filter(Boolean).reduce(function (l, p) { if (l.length && /^(Sinon|Pour les|Autre source)(?!\p{L})/u.test(p)) l[l.length - 1] += " " + p; else l.push(p); return l; }, []);
  }
  function coupe(p) { return COURANT.test(p) || EAU.test(p); }
  function coupure(texte) {
    var l = phrasesDeSecurite(texte).filter(coupe); if (!l.length) return null;
    var c = l.some(function (p) { return COURANT.test(p); }), e = l.some(function (p) { return EAU.test(p); });
    return [c && e ? "Coupe l'eau et le courant" : e ? "Coupe l'eau" : "Coupe le courant", l.join(" ")];
  }
  function aPrevoir(texte) { return phrasesDeSecurite(texte).filter(function (p) { return !coupe(p); }).join(" "); }
  function alertesAMontrer(t) {
    // La clé porte une empreinte du texte (comme hashCode dans l'appli) : une consigne qui change se revalide.
    var h = 0; for (var i = 0; i < (t.securite || "").length; i++) h = (31 * h + t.securite.charCodeAt(i)) | 0;
    var x = coupure(t.securite), l = x ? [{ cle: t.titre + "|Stop sécurité|" + h, titre: x[0], texte: x[1] }] : [];
    return l.filter(function (a) { return a.texte && !alerteVue(a.cle); });
  }
  function alertesHtml(t) { actions.valider = function (cle) { M.profil.alertes.push(cle); sauverProfil(); afficher(); }; return alertesAMontrer(t).map(function (a) { return alerte(a.titre, a.texte, "valider", a.cle); }).join(""); }
  function phrases(texte) { return texte.split(/(?<=[.!?])\s+(?=[A-ZÀÂÉÈÊÎÔÛÇ])/).map(function (p) { return p.trim(); }).filter(Boolean); }

  // ------------------------------------------------------------ les écrans
  var ECRANS = {};

  ECRANS.bienvenue = function () {
    // Le niveau ne s'écrit qu'à la fin, comme dans l'appli : c'est lui qui dit que ces questions ont été posées.
    var pas = +(sessionStorage.getItem("bienvenue-pas") || 0), h = "", niveau = sessionStorage.getItem("bienvenue-niveau") || M.profil.niveau;
    h += '<div style="display:flex;align-items:center;gap:12px"><img src="' + art("julien_pied") + '" alt="" style="width:64px;height:140px;object-fit:contain"><img src="' + art("julia_pied") + '" alt="" style="width:64px;height:140px;object-fit:contain">' +
      '<p class="corps" style="flex:1;min-width:0">Nico et Julia, deux personnages animés par une IA. Chacun mène la moitié des tutoriels, dans tous les métiers. Trois questions pour régler les tutoriels à ton niveau.</p></div>';
    if (pas === 0) {
      h += titre("Ton niveau") + choix(D.NIVEAUX, niveau, "niveau") + bouton("Continuer", "suite", { inactif: !niveau });
      actions.niveau = function (v) { sessionStorage.setItem("bienvenue-niveau", v); afficher(); };
    } else if (pas === 1) {
      h += titre("Ton logement") + choix(D.LOGEMENTS, M.profil.logement, "logement") + titre("Année de construction") + choix(D.EPOQUES, M.profil.epoque, "epoque") +
        bouton("Continuer", "suite");
      actions.logement = function (v) { M.profil.logement = v; sauverProfil(); afficher(); };
      actions.epoque = function (v) { M.profil.epoque = v; sauverProfil(); afficher(); };
    } else if (pas === 2) {
      h += alerte(D.MISE_EN_GARDE_TITRE, D.MISE_EN_GARDE) + corps("Aplomb ne te le redira pas. Ce texte reste dans Profil, à « Réglages ».", true) + bouton("J'ai compris", "suite");
    } else {
      h += titre("Tes outils") + corps("Coche ce que tu as. Tu pourras compléter plus tard.", true) + listeOutils() + bouton("Terminer", "fin");
    }
    actions.suite = function () { sessionStorage.setItem("bienvenue-pas", pas + 1); afficher(); };
    actions.fin = function () { M.profil.niveau = niveau; sauverProfil(); sessionStorage.removeItem("bienvenue-pas"); sessionStorage.removeItem("bienvenue-niveau"); aller("accueil", true); };
    h += '<p class="petit gris">Tu as déjà un compte ? ' + '<a href="' + lien("compte") + '">Connecte-toi</a> : tu retrouves tes chantiers.</p>';
    return page({ titre: "Bienvenue", corps: h });
  };
  function listeOutils() {
    actions.outil = function (v) { basculerOutil(v); };
    return D.OUTILS.map(function (f) { return '<b class="gris petit" style="display:block;margin-top:12px">' + E(f[0]) + "</b>" + f[1].map(function (o) { return coche(o, aOutil(o), "outil"); }).join(""); }).join("");
  }

  ECRANS.accueil = function () {
    if (!M.profil.niveau && !sessionStorage.getItem("bienvenue-vue")) { sessionStorage.setItem("bienvenue-vue", "1"); aller("bienvenue", true); return ECRANS.bienvenue(); }
    var h = '<a class="recherche" href="' + lien("tutos") + '?chercher=1">' + pic("LOUPE", 20) + "<span>Chercher un travail, un outil…</span></a>";
    h += '<div class="raccourcis" style="margin-top:4px"><a href="' + lien("page/logement.html") + '">' + pic("EQUERRE", 18) + "Mon plan</a>" +
      '<a href="' + lien("page/agencement.html") + '">' + pic("AGENCER", 18) + "Agencer</a>" + '<a href="' + lien("verifier") + '">' + pic("DEVIS", 18) + "Vérifier un devis</a></div>";
    var enCours = M.chantiers.filter(function (c) { return !c.fini; });
    if (enCours.length) {
      var c = enCours[0], t = tuto(c.tuto), s = suivi(c.etapes), cour = c.etapes.findIndex(function (e) { return !e.fait; });
      var det = !s.total ? "Aucune étape pour l'instant" : cour < 0 ? "Toutes les étapes sont faites" : "Étape " + (cour + 1) + " sur " + s.total + " · " + c.etapes[cour].titre;
      h += titre("Reprendre", enCours.length > 1 ? enCours.length + " chantiers ›" : "", enCours.length > 1 ? lien("chantiers") : "");
      h += '<div class="reprendre">' + (t && t.guide ? '<a href="' + lien("chantier/" + c.id) + '"><img src="' + couverture(t.guide) + '" alt=""></a>' : "") +
        '<div class="bas"><a href="' + lien("chantier/" + c.id) + '" style="text-decoration:none;color:inherit;flex:1"><b>' + E(nomDuChantier(c)) + '</b><small class="gris">' + E(det) + "</small>" + (s.total ? '<div style="margin-top:10px">' + barreAv(s.pourcent) + "</div>" : "") + "</a>" +
        bouton("Continuer", "", { href: lien(cour >= 0 ? "etape/" + c.id + "/" + cour : "chantier/" + c.id) }) + "</div></div>";
    }
    h += '<a class="depannage" href="' + lien("probleme") + '" style="margin-top:20px"><img src="' + art("julien_julia_accueil") + '" alt="Nico et Julia"><div><b>Une panne, une fuite, un bruit ?</b><small>Les gestes d\'urgence, puis le bon tutoriel</small></div><span class="gris">' + pic("SUIVANT", 18) + "</span></a>";
    h += titre("Corps de métier", TUTOS.length + " tutoriels");
    var surMesure = TUTOS.filter(function (t) { return t.guide.indexOf("projet-") === 0; }).length;
    h += '<div class="grille">' + D.METIERS.map(function (m) {
      var n = TUTOS.filter(function (t) { return t.metier === m; }).length;
      return '<a href="' + lien("tutos") + "?metier=" + encodeURIComponent(m) + '">' + pic(pictoMetier(m), 24, 1.6) + "<div><b>" + E(m) + "</b><small>" + n + " tuto" + (n > 1 ? "s" : "") + "</small></div></a>";
    }).join("") + '<a href="' + lien("page/atelier.html") + '">' + pic("MEUBLE", 24, 1.6) + "<div><b>Sur mesure</b><small>" + surMesure + " modèles</small></div></a>" +
      '<a href="' + lien("tutos") + '?metier=Tous">' + pic("LIVRE", 24, 1.6) + "<div><b>Tout voir</b><small>" + TUTOS.length + " tutos</small></div></a></div>";
    h += titre("Pour bien commencer", "Tout voir ›", lien("tutos") + "?metier=Tous");
    h += "<div>" + TUTOS.filter(function (t) { return t.niveau === 1 && t.guide; }).slice(0, 3).map(function (t) { return ligneTuto(t, true); }).join("") + "</div>";
    h += '<p class="petit gris">Nico et Julia sont des personnages animés par une IA. Au moindre doute, demande à un professionnel.</p>';
    if (!window.matchMedia("(display-mode: standalone)").matches && /iPhone|iPad/.test(navigator.userAgent)) h += '<p class="installer">Sur iPhone : touche ' + "« Partager », puis « Sur l'écran d'accueil » : Aplomb s'ouvre alors comme une appli.</p>";
    var ent = '<div style="flex:1"><span class="accueil-logo">' + logo(26) + '</span></div><a class="visages" href="' + lien("nico-julia") + '">Nico et Julia<span>' + PERSOS.map(function (p) { return '<img src="' + art(p.fichier + "_tete") + '" alt="">'; }).join("") + "</span></a>";
    return page({ entete: ent, corps: h, large: true });
  };

  ECRANS.tutos = function (args, params) {
    var etat = window.__biblio || (window.__biblio = { recherche: "", metier: "Tous" });
    if (params.metier) etat.metier = params.metier;
    function liste() {
      var r = chercherTutos(etat.recherche, etat.metier), trouves = r.tutos;
      var panne = discret("C'est une panne ? Décris ce que tu vois", "", { href: lien("probleme") });
      if (!trouves.length) return illustration("ecran_recherche_vide") + encart("Pas de tutoriel pour ça pour l'instant. Essaie un autre mot.", null, PERSOS[0]) + panne;
      return (r.exact ? "" : encart("Rien qui contienne tous ces mots. Voici les plus proches.", null, PERSOS[0]) + panne) + cartePhoto(trouves[0], { grand: true }) + '<div class="deux" style="margin-top:16px;padding-top:16px;border-top:1px solid var(--trait)">' + trouves.slice(1).map(function (t) { return cartePhoto(t); }).join("") + "</div>";
    }
    var h = '<label class="recherche">' + pic("LOUPE", 20) + '<input type="search" placeholder="Chercher un travail, un outil…" value="' + E(etat.recherche) + '" data-in="chercher" aria-label="Chercher un tutoriel"></label>';
    // Les métiers en symboles seuls (ChoixEnSymboles, Composants.kt) ; le nom du métier choisi s'écrit sous le titre.
    h += '<div class="choix symboles" role="radiogroup" aria-label="Métiers">' + ["Tous"].concat(D.METIERS).map(function (m) { return '<button type="button" role="radio" aria-checked="' + (m === etat.metier) + '" aria-label="' + E(m === "Tous" ? "Tous les métiers" : m) + '" title="' + E(m === "Tous" ? "Tous les métiers" : m) + '" class="' + (m === etat.metier ? "pris" : "") + '" data-act="metier" data-v="' + E(m) + '">' + pic(pictoMetier(m), 22) + "</button>"; }).join("") + "</div>" + '<div id="liste">' + liste() + "</div>";
    actions.chercher = function (v) { etat.recherche = v; document.getElementById("liste").innerHTML = liste(); };
    actions.metier = function (v) { etat.metier = v; afficher(); };
    if (params.chercher) apres = function () { var i = racine.querySelector("input[type=search]"); if (i) i.focus(); };
    return page({ titre: "Tutoriels", sousTitre: etat.metier === "Tous" ? TUTOS.length + " travaux expliqués pas à pas" : etat.metier + " : " + accord(TUTOS.filter(function (t) { return t.metier === etat.metier; }).length, "tutoriel"), corps: h, large: true });
  };

  ECRANS.tuto = function (args) {
    var t0 = tuto(args[0]); if (!t0) return page({ titre: "Tutoriel", retour: true, corps: corps("Ce tutoriel n'existe plus.") });
    var enCours = M.chantiers.filter(function (c) { return c.tuto === t0.titre && !c.fini; })[0];
    var suivi_ = enCours && t0.cas.length ? casDuChantier(t0, enCours) : null;
    var choixCas = window.__cas || (window.__cas = {});
    var cas = suivi_ || choixCas[t0.titre] || (t0.cas.length ? t0.cas[0][0] : null);
    var regle = estRegle(t0.guide);   // général d'abord : ni pièce ni cotes tant que la roue ne l'a pas réglé
    var t = avecDurees(pourCas(t0, cas), regle ? calculPour(t0.guide, enCours && enCours.piece) : null);
    var perso = t.perso, ecrit = !!t.formateur;
    var ch = M.chantiers.filter(function (c) { return c.tuto === t.titre && !c.fini; })[0];
    var faites = t.gestes.map(function (g) { var e = ch && ch.etapes.filter(function (x) { return x.titre === g.titre; })[0]; return !!(e && e.fait); });
    var courante = ch ? faites.indexOf(false) : -1, alertes = alertesAMontrer(t);
    var difficile = t.niveau >= 2 && M.profil.niveau === "Débutant", avisRelu = avisRelecture(t), nonRelu = !!avisRelu;
    var calc = !regle ? null : ch ? calculDuChantier(ch) : calculPour(t.guide), prevoir = aPrevoir(t.securite), quantites = {}, remplacants = {};
    t.materiel.forEach(function (n) { if (achatSelon(t.titre, n)) quantites[n] = achatSelon(t.titre, n); });
    if (calc && calc.liste) calc.liste.forEach(function (x) { quantites[t.materiel.indexOf(x[0]) < 0 && t.materiel.indexOf(x[2]) >= 0 ? x[2] : x[0]] = x[1]; remplacants[x[2]] = x[0]; });
    if (ch) suivreLesCotes(ch);
    var h = '<div><span class="gris petit" style="font-weight:600">' + E(t.metier) + '</span><h1 class="titre-fort">' + E(t.titre) + '</h1><p class="corps gris" style="margin-top:6px">' + E(t.resume) + "</p></div>";
    if (ecrit) h += '<div class="formateur">' + visage(perso, 44) + "<div><small>" + E(perso.role) + "</small><b>" + E(perso.nom) + "</b></div></div>" + (t.intro ? '<p class="corps" style="font-size:16px;line-height:25px">' + E(t.intro) + "</p>" : "");
    h += chiffres([["Niveau", niveauDe(t)], ["Durée", t.duree], ["Budget", budgetPour(t.cout, calc && calc.surface)]].concat(t.gestes.length ? [["Étapes", String(t.gestes.length)]] : []));
    h += cartesCotes(t.guide, calc, !ch);
    if (ch && t.gestes.length) { var n = faites.filter(Boolean).length; h += '<div><div style="display:flex"><b style="flex:1;font-size:14px">Ta progression</b><span class="gris" style="font-size:14px">' + accord(n, "étape") + " sur " + t.gestes.length + " " + (n > 1 ? "faites" : "faite") + "</span></div>" + '<div style="margin-top:8px">' + segments(faites) + "</div></div>"; }
    if (t0.cas.length) {
      h += '<div>' + titre("Ton cas") + corps(suivi_ ? "Ton chantier suit le cas « " + suivi_ + " ». Pour un autre cas, termine ou supprime ce chantier." : "Choisis ce que tu changes : seules les étapes, le matériel et les outils utiles s'affichent.", true) +
        '<div role="radiogroup">' + t0.cas.map(function (c) {
          return '<label class="coche"><input type="radio" name="cas" data-act="cas" data-v="' + E(c[0]) + '"' + (c[0] === cas ? " checked" : "") + (suivi_ ? " disabled" : "") + '><span><b style="font-weight:' + (c[0] === cas ? 700 : 500) + '">' + E(c[0]) + "</b>" + (c[1] ? '<small class="gris" style="display:block">' + E(c[1]) + "</small>" : "") + "</span></label>";
        }).join("") + "</div></div>";
      actions.cas = function (v) { choixCas[t0.titre] = v; var y = window.scrollY; afficher(); window.scrollTo(0, y); };
    }
    if (t.guide) h += discret("Ouvrir le guide en images", "", { href: lien("guide/" + t.guide) + (cas ? "?cas=" + encodeURIComponent(cas) : ""), picto: "LIVRE" });
    // Le tutoriel en vidéo, quand il existe : il s'ouvre dans le guide, à sa place.
    if (film3d(t)) h += discret("Voir le tutoriel en 3D", "", { href: film3d(t), picto: "FILM" });
    if (t.guide && (D.FILMS || []).indexOf(t.guide) >= 0) h += discret("Voir le tutoriel en vidéo", "", { href: lien("guide/" + t.guide) + "?film=1", picto: "FILM" });
    var rub = [];
    if (alertes.length || difficile || nonRelu || prevoir || t.pro) rub.push(["avant", "Avant de commencer"]);
    if (t.materiel.length || t.outils.length) rub.push(["materiel", "Matériel"]);
    if (t.gestes.length) rub.push(["etapes", "Étapes"]);
    rub.push(["finir", "Pour finir"]);
    h += '<nav class="sommaire" aria-label="Sommaire">' + rub.map(function (r) { return '<a href="#" data-act="aller" data-v="' + r[0] + '">' + E(r[1]) + "</a>"; }).join("") + "</nav>";
    actions.aller = function (v) { var el = document.getElementById("r-" + v); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); };
    if (rub[0][0] === "avant") {
      h += '<div id="r-avant">' + titre("Avant de commencer") + "</div>" + alertesHtml(t);
      if (difficile) h += encart("C'est un cran au-dessus. Lis tout avant de commencer et prends ton temps.", null, perso);
      if (nonRelu) h += corps(avisRelu, true);
      if (prevoir) h += repere("À prévoir", prevoir, "gris");
      if (t.pro) h += repere("Quand appeler un pro", t.pro, "gris");
    }
    if (t.materiel.length || t.outils.length) {
      var la = t.outils.filter(aOutil).length, acheter = "", sortir = "", listes = window.__listes || (window.__listes = {});
      h += '<div id="r-materiel">' + titre("Matériel et outils", t.outils.length ? la + " sur " + accord(t.outils.length, "outil") + " chez toi" : "") + "</div><div>";
      if (t.materiel.length) acheter += t.materiel.map(function (x) { var n = remplacants[x] || x, a = ch && ch.materiel.filter(function (m) { return m.nom === n; })[0]; return ligneMateriel(a || !ch ? n : x, t.metier, a && a.quantite !== "1" ? a.quantite : quantites[x] || "", "gris", a ? a.pris : null, "pris"); }).join("");
      var autres = Object.keys(quantites).filter(function (n) { return t.materiel.indexOf(n) < 0; });
      if (autres.length) acheter += '<b class="gris" style="font-size:14px;display:block;margin-top:16px">À tes cotes</b>' + autres.map(function (n) { return ligneMateriel(n, t.metier, quantites[n], "gris", null, ""); }).join("");
      if (acheter) acheter = "<div data-prix-zone>" + acheter + Prix.bloc(prixDe(t.materiel.map(function (x) { var n = remplacants[x] || x, a = ch && ch.materiel.filter(function (m) { return m.nom === n; })[0]; return [a || !ch ? n : x, a && a.quantite !== "1" ? a.quantite : quantites[x] || ""]; }).concat(autres.map(function (n) { return [n, quantites[n]]; })))) + "</div>";
      if (t.outils.length) sortir += t.outils.map(function (x) { var l = aOutil(x); return ligneMateriel(x, t.metier, l ? "Dans ta caisse" : "À trouver", l ? "ok-texte" : "gris", l, "outil"); }).join("");
      // Deux onglets qui restent en haut tant que leur liste défile (ListesAOnglets dans l'appli) ; une liste seule garde son titre.
      var noms = ["Matériel à acheter", "Outils"], n0 = listes[t0.titre] || 0;
      if (t.materiel.length && t.outils.length) h += '<section id="listes"><div class="barre-listes" role="tablist">' + noms.map(function (n, i) { return '<button type="button" role="tab" data-act="liste" data-v="' + i + '" aria-selected="' + (i === n0) + '">' + n + "</button>"; }).join("") + "</div>" +
        [acheter, sortir].map(function (x, i) { return '<div role="tabpanel"' + (i === n0 ? "" : " hidden") + ">" + x + "</div>"; }).join("") + "</section>";
      else h += '<b class="gris" style="font-size:14px">' + noms[t.outils.length ? 1 : 0] + "</b>" + acheter + sortir;
      actions.liste = function (v) {
        var bloc = document.getElementById("listes"), colle = bloc.getBoundingClientRect().top < 0;
        listes[t0.titre] = +v;
        bloc.querySelectorAll("[role=tab]").forEach(function (b, i) { b.setAttribute("aria-selected", i === +v ? "true" : "false"); });
        bloc.querySelectorAll("[role=tabpanel]").forEach(function (p, i) { p.hidden = i !== +v; });
        if (colle) window.scrollTo(0, window.scrollY + bloc.getBoundingClientRect().top);
      };
      h += '<button type="button" class="lien" data-act="courses">' + pic("PARTAGER", 18) + " Partager la liste de courses</button></div>";
      actions.pris = function (v) { if (ch) modifier(ch.id, function (c) { c.materiel.forEach(function (a) { if (a.nom === v) cocher(a); }); return c; }); };
      actions.outil = function (v) { basculerOutil(v); afficher(); };
      actions.courses = function () { partager(t.titre, t.titre + "\n\n" + t.materiel.concat(t.outils.filter(function (o) { return !aOutil(o); })).map(function (x) { return "- " + x; }).join("\n")); };
    }
    if (t.gestes.length) {
      var datees = t.gestes.every(function (g) { return g.duree.trim(); });
      h += '<div id="r-etapes">' + titre("Étapes", accord(t.gestes.length, "étape") + (datees ? " · " + enClair(suivi(t.gestes.map(function (g) { return { duree: g.duree, fait: false }; })).restant) + " de travail" : "")) + "</div><div>";
      t.gestes.forEach(function (g, i) {
        if (faites[i]) { h += '<div class="etape-tuto repliee" data-act="ouvrir" data-v="' + i + '">' + numero(i + 1, true) + "<span>" + E(g.titre) + '</span><b class="ok-texte petit">Fait</b></div><div id="e-' + i + '" hidden>' + etapeTuto(g, i, true, false, perso, ecrit) + "</div>"; return; }
        h += etapeTuto(g, i, false, i === courante, perso, ecrit);
      });
      h += "</div>";
      actions.ouvrir = function (v, el) { el.hidden = true; document.getElementById("e-" + v).hidden = false; };
    }
    h += '<div id="r-finir">' + titre("Pour finir") + "</div><div>";
    if (t.piege) h += '<div class="pour-finir"><b style="color:var(--alerte)">L\'erreur à éviter</b><p>' + E(t.piege) + "</p></div>";
    if (t.controle) h += '<div class="pour-finir"><b class="ok-texte">C\'est réussi si</b><p>' + E(t.controle) + "</p></div>";
    if (t.fin) h += '<div style="margin-top:12px">' + encart(t.fin, "Le mot de " + perso.nom, perso) + "</div>";
    h += "</div>";
    var pied = discret("Demander à " + perso.nom, "", { href: lien("demander/" + encodeURIComponent(t.titre)) });
    if (ch) { var suiv = ch.etapes.findIndex(function (e) { return !e.fait; }); pied += bouton(suiv >= 0 ? "Reprendre l'étape " + (suiv + 1) : "Ouvrir mon chantier", "", { href: lien(suiv >= 0 ? "etape/" + ch.id + "/" + suiv : "chantier/" + ch.id) }); }
    else { pied += bouton("Démarrer un chantier", "commencer"); actions.commencer = function () { var c = depuisTuto(t, cas); c.general = !regle; c.piece = (calc && calc.piece) || ""; appliquer(c, calc); ajouter(c); aller("chantier/" + c.id); }; }
    return page({ photo: t.guide ? couverture(t.guide) : "", roue: roue(t), corps: h, pied: pied });
  };
  // La roue crantée sur la photo : jaune quand le tutoriel est réglé à tes cotes (BoutonReglage, Reglage.kt).
  function roue(t) {
    if (!t || !t.guide) return "";
    var oui = estRegle(t.guide);
    return '<a class="retour roue' + (oui ? " pris" : "") + '" href="' + lien("reglage/" + encodeURIComponent(t.titre)) + '" aria-label="' + (oui ? "Réglages du tutoriel, réglé à tes cotes" : "Régler ce tutoriel à ton chantier") + '">' + pic("ROUE", 22) + "</a>";
  }
  ECRANS.reglage = function (args) {
    var t = tuto(args[0]); if (!t || !t.guide) return page({ titre: "Régler ce tutoriel", retour: true, corps: corps("Ce tutoriel n'existe plus.") });
    var ch = chantierDuGuide(t.guide), oui = estRegle(t.guide), atelier = t.guide.indexOf("projet-") === 0;
    var calc = atelier ? null : ch ? calculDuChantier(Object.assign({}, ch, { general: false })) : calculPour(t.guide);
    actions.regler = function (v) { regler(t.guide, v === "oui"); afficher(); };
    function option(v, nom, detail) { return '<label class="coche"><input type="radio" name="reglage" data-act="regler" data-v="' + v + '"' + ((v === "oui") === oui ? " checked" : "") + '><span><b>' + E(nom) + '</b><small class="gris" style="display:block">' + E(detail) + "</small></span></label>"; }
    var h = corps(ch ? nomDuChantier(ch) : t.titre, true);
    if (!atelier && !calc && !(ch && ailleurs(ch))) h += corps("Ce travail ne dépend pas des dimensions de ta pièce : le tutoriel général est déjà le bon.");
    else {
      h += '<div role="radiogroup">' + option("non", "Tutoriel général", atelier ? "Le meuble aux cotes de l'exemple." : "Les schémas, la 3D et les quantités d'un exemple.") +
        option("oui", "À mes cotes", atelier ? "Tu changes les cotes, les matières et les assemblages : tout se recalcule." : calc && calc.depannage ? "D'après ton plan, le guide te dit où couper l'eau ou le courant." : "D'après ton plan : les schémas, la 3D et les quantités suivent ta pièce.") + "</div>";
      if (oui) h += atelier ? bouton("Régler les cotes", "", { href: lien("guide/" + t.guide) }) : cartesCotes(t.guide, calc, !ch);
      if (t.projet) h += discret("Dessiner le meuble à mes dimensions", "", { href: lien("page/" + t.projet + ".html"), picto: "EQUERRE" });
    }
    return page({ titre: "Régler ce tutoriel", retour: true, corps: h });
  };
  function etapeTuto(g, i, fait, courante, perso, ecrit) {
    var h = '<div class="etape-tuto">' + numero(i + 1, fait, courante) + "<div><h3><span>" + E(g.titre) + "</span>" + (g.duree ? "<small>" + E(g.duree) + "</small>" : "") + "</h3>";
    if (g.voix) h += '<p class="corps">' + E(g.voix) + "</p>";
    var l = phrases(g.texte);
    if (l.length > 1) h += "<div>" + l.map(puce).join("") + "</div>"; else if (g.texte) h += '<p class="corps">' + E(g.texte) + "</p>";
    if (g.controle) h += repere("C'est bon si", g.controle, "ok-texte");
    if (g.sinon) h += repere("Si ce n'est pas le cas", g.sinon, "gris");
    if (g.astuce) h += ecrit ? conseil(g.astuce) : encart(g.astuce, null, perso);
    if (g.autre) h += encart(g.autre, autre(perso).nom, autre(perso));
    return h + "</div></div>";
  }
  // Le prix d'un article (guides/prix.js, Prix.kt) : pas pour un outil ni une location.
  function aUnPrix(a) { return a.mode !== "À louer" && !D.OUTILS.some(function (f) { return f[1].indexOf(a.nom) >= 0; }); }
  function prixDe(l) { return l.map(function (x) { return Prix.de(x[0], x[1]); }); }
  function ligneMateriel(nom, metier, etat, classe, coche, act) {
    var p = photoArticle(nom);
    return '<label class="materiel-ligne">' + (p ? '<img src="' + p + '" alt="" loading="lazy">' : '<span class="vide">' + pic(pictoMetier(metier), 22) + "</span>") +
      "<div>" + E(nom) + (etat ? '<small class="' + classe + '">' + E(etat) + "</small>" : "") + "</div>" + (act === "outil" ? "" : Prix.bouton(nom, etat)) + (coche != null ? '<input type="checkbox"' + (coche ? " checked" : "") + ' data-act="' + act + '" data-v="' + E(nom) + '">' : "") + "</label>";
  }

  // Un guide illustré, l'atelier, le plan : les pages des guides, telles quelles, dans un cadre.
  ECRANS.guide = function (args, params) {
    var slug = args[0], t = TUTOS.filter(function (x) { return x.guide === slug; })[0];
    return cadre("guides/" + slug + ".html" + (params.etape ? "#etape" + params.etape : params.film ? "#film" : params.cas ? "#cas=" + encodeURIComponent(params.cas) : ""), t ? t.titre : "Guide illustré");
  };
  ECRANS.page = function (args) {
    var chemin = args.join("/"), noms = { "logement.html": "Mon plan", "atelier.html": "L'atelier sur mesure", "agencement.html": "Agencer une pièce", "recu.html": "Un meuble reçu" };
    return cadre("guides/" + chemin, noms[chemin.split("?")[0]] || "Sur mesure");
  };
  function cadre(src, t) {
    apres = function () { var f = racine.querySelector("iframe"); if (f) f.addEventListener("load", function () { try { var tt = f.contentDocument.title; if (tt) racine.querySelector(".barre-haut b").textContent = tt; } catch (e) { } }); };
    return '<div class="cadre-guide"><div class="barre-haut"><button type="button" class="retour" data-act="retour" aria-label="Retour">' + pic("RETOUR", 22, 2) + "</button><b>" + E(t) + '</b></div><iframe src="' + E(src) + '" title="' + E(t) + '" allowfullscreen></iframe></div>';
  }
  // « Créer mon chantier » depuis un projet sur mesure (guides/projet.js) : même règle que PontAtelier.chantier.
  // Mêmes fonctions que le pont de l'appli (PontAtelier, Guide.kt), pour les pages de l'atelier.
  function chantierDeProjet(projet) { return projet ? M.chantiers.filter(function (c) { return c.projet === projet; })[0] : null; }
  // Le meuble a changé : nouvelles étapes et matériel, en gardant ce qui était déjà fait, pris, photographié (mettreAJour).
  // Les articles ajoutés à la main restent (articlesALaMain dans Guide.kt) : source « meuble » dit lesquels viennent de la liste du
  // meuble. Les chantiers d'avant ne le disent pas : ceux dont le nom est dans noms (la liste, avant et après) sont au meuble.
  function articlesALaMain(c, noms) {
    function court(n) { return n.split(" (")[0].trim(); }
    var marque = c.materiel.some(function (a) { return a.source === "meuble"; }), courts = noms.map(court);
    return c.materiel.filter(function (a) { return a.source !== "meuble" && noms.indexOf(a.nom) < 0 && (marque || courts.indexOf(court(a.nom)) < 0); });
  }
  function mettreAJour(c, etapes, materiel, noms) {
    // Une étape faite que le changement touche est à reprendre (ARefaire.kt).
    function coupes(t) { var r = {}, n = 0; String(t).split("\n").forEach(function (l) { var x = /^\S+ : (\d+) × .*\((.*)\)$/.exec(l); if (x) { r[x[2]] = (r[x[2]] || 0) + +x[1]; n++; } }); return n ? r : null; }
    function ordre(r) { return r && JSON.stringify(Object.keys(r).sort().map(function (k) { return [k, r[k]]; })); }
    function toutes(l) { return l.map(function (e) { return ordre(coupes(e.texte)); }).filter(Boolean).join(); }
    var autres = toutes(c.etapes) !== toutes(etapes);
    function aReprendre(v, e) {
      var a = coupes(v.texte), b = coupes(e.texte);
      if (a && b) {
        var plus = Object.keys(b).filter(function (k) { return b[k] > (a[k] || 0); });
        return plus.length ? "Le meuble a changé. À couper en plus : " + plus.map(function (k) { return b[k] - (a[k] || 0) + " × " + k; }).join(" ; ") + "." : "";
      }
      return (v.empreinte && e.empreinte ? v.empreinte !== e.empreinte : v.texte !== e.texte || autres) ? "Le meuble a changé depuis que tu as fait cette étape. Compare avec le nouveau plan, corrige ce qui diffère, puis valide-la de nouveau." : "";
    }
    var faites = {}, pris = {}; c.etapes.forEach(function (e) { faites[e.titre] = e; }); c.materiel.forEach(function (a) { pris[a.nom] = a; });
    var nouvelles = etapes.map(function (e) { var v = faites[e.titre]; var r = v && v.fait ? aReprendre(v, e) : ""; return v ? Object.assign({}, e, { fait: v.fait && !r, photo: v.photo, duree: e.duree || v.duree, aRevoir: r || (v.fait ? "" : v.aRevoir || "") }) : e; });
    var aLaMain = c.etapes.filter(function (v) { return !v.texte && !etapes.some(function (e) { return e.titre === v.titre; }); });
    var toutes = nouvelles.concat(aLaMain);
    return Object.assign({}, c, { etapes: toutes,
      // S'il en faut maintenant plus que ce qui était acheté, l'article redevient à acheter.
      materiel: materiel.map(function (a) { var v = pris[a.nom]; if (!v) return a; var n = Object.assign({}, a, { quantite: v.quantite, pris: v.pris, mode: v.mode, acquis: v.acquis || "" }); avecQuantite(n, a.quantite); return n; }).concat(articlesALaMain(c, noms)),
      fini: toutes.length && toutes.every(function (e) { return e.fait; }) ? c.fini : 0 });
  }
  window.AplombAtelier = {
    outils: function () { return JSON.stringify(M.profil.outils); },
    alternatives: function () { return JSON.stringify(D.ALTERNATIVES); },
    chantierDe: function (projet) { var c = chantierDeProjet(projet); return c ? String(c.id) : ""; },
    projetsLies: function () { return JSON.stringify(M.chantiers.map(function (c) { return c.projet; }).filter(Boolean)); },
    chantier: function (texte) {
      var o; try { o = JSON.parse(texte); } catch (e) { return; }
      // Le site ne montre pas ces consignes, mais il les garde pour l'appli (Securite.kt).
      var consignes = { securite: o.securite || "", alertes: o.alertes || [], risque: !!o.risque };
      var neuf = normaliser({ id: nouvelId(), titre: o.titre || "Mon projet sur mesure", projet: o.projet || "", securite: consignes.securite, alertes: consignes.alertes, risque: consignes.risque,
        etapes: (o.etapes || []).map(function (e) { return { titre: e.titre, texte: e.texte, astuce: e.astuce, duree: e.duree || "", empreinte: e.empreinte || "" }; }),
        materiel: (o.materiel || []).filter(function (a) { return !(a.outil && aOutil(a.nom)); }).map(function (a) { return { nom: a.nom, quantite: a.quantite || "1", source: "meuble" }; }) });
      var noms = (o.materiel || []).map(function (a) { return a.nom; }).concat(o.avant || []);
      var ancien = chantierDeProjet(neuf.projet);
      if (ancien) { modifier(ancien.id, function (c) { return Object.assign(mettreAJour(c, neuf.etapes, neuf.materiel, noms), consignes); }); aller("chantier/" + ancien.id); }
      else { ajouter(neuf); aller("chantier/" + neuf.id); }
    }
  };

  ECRANS["nico-julia"] = function () {
    var h = corps("Deux artisans de fiction écrivent les tutoriels d'Aplomb. Chaque tutoriel a son formateur ou sa formatrice ; l'autre ajoute un conseil quand c'est utile.", true);
    h += PERSOS.map(function (p) {
      var n = TUTOS.filter(function (t) { return t.perso === p; }).length;
      return '<div class="carte" style="align-items:flex-start">' + visage(p, 64) + '<div><b style="font-size:17px">' + E(p.nom) + '</b><small class="gris" style="display:block">' + E(metierDe(p)) + " · " + n + " tutoriels</small><p class=\"corps\" style=\"margin-top:6px;font-size:15px\">" + E(p.presentation) + "</p></div></div>";
    }).join("");
    h += titre("Leur poser une question") + corps("Nico et Julia ne répondent pas encore aux questions et ne regardent pas encore les photos. Ce sera dans une prochaine version.") +
      corps("En attendant, les tutoriels, le dépannage, le suivi de chantier et l'aide aux devis restent gratuits.") + bouton("Voir les tutoriels", "", { href: lien("tutos") });
    return page({ titre: "Nico et Julia", retour: true, corps: h });
  };
  ECRANS.demander = function (args) {
    var sujet = args.join("/"), p = persoDe(sujet);
    var h = illustration(p.fichier + "_explique", p.nom) + '<h2 class="titre-fort">Pas encore disponible</h2>' +
      corps(p.nom + " ne répond pas encore aux questions et ne regarde pas encore les photos. Ce sera dans une prochaine version.") +
      (sujet ? corps("Sujet : " + sujet, true) : "") + corps("En attendant, les tutoriels, le dépannage, le suivi de chantier et l'aide aux devis restent gratuits.") + bouton("Voir les tutoriels", "", { href: lien("tutos") });
    return page({ titre: p.nom, retour: true, corps: h });
  };

  ECRANS.probleme = function (args) {
    var i = args[0] != null && args[0] !== "" ? +args[0] : -1, p = D.PANNES[i], h = "";
    if (!p) {
      h += corps("Choisis ce qui ressemble le plus à ton cas.", true);
      var familles = [];
      D.PANNES.forEach(function (x) { if (familles.indexOf(x.famille) < 0) familles.push(x.famille); });
      familles.forEach(function (f) {
        h += titre(f) + '<div style="display:grid;gap:8px">' + D.PANNES.map(function (x, k) { return x.famille === f ? '<a class="carte" href="' + lien("probleme/" + k) + "\"><div><b>" + E(x.titre) + '</b></div><span class="gris">' + pic("SUIVANT", 18) + "</span></a>" : ""; }).join("") + "</div>";
      });
      return page({ titre: "J'ai un problème", retour: true, corps: h });
    }
    h += '<h2 class="titre-fort">' + E(p.titre) + "</h2>";
    if (p.dabord) h += alerte("Tout de suite", p.dabord);
    var t = tuto(p.tuto); if (t) h += titre("Le tutoriel") + ligneTuto(t);
    // Une urgence : des appels, jamais un devis. Pour le reste, le devis s'ouvre sur le bon métier.
    if (p.appels) h += p.appels.split("\n").map(function (a, k) { a = a.split("|"); return (k ? discret : bouton)(a[0], "", { href: "tel:" + a[1] }); }).join("") + corps(p.numeros, true) + vigilance("Ensuite", p.pro);
    var metierDevis = { "Eau": "Plomberie", "Électricité": "Électricité", "CVC et isolation": "CVC et isolation", "Murs et portes": "Finitions" }[p.famille];
    if (p.pro && !p.appels) h += titre("Quand passer la main") + vigilance("L'avis de " + persoDe(p.tuto).nom, p.pro) + (metierDevis ? discret("Préparer une demande de devis", "devisPanne") : "");
    actions.devisPanne = function () { var d = window.__devis || (window.__devis = { metier: "Finitions", travaux: "", dimensions: "", delai: "", message: "" }); d.metier = metierDevis; location.hash = lien("devis"); };
    h += discret("Autre problème", "", { href: lien("probleme") });
    return page({ titre: "J'ai un problème", retour: true, corps: h });
  };

  ECRANS.projet = function () {
    var etat = window.__projet || (window.__projet = { titre: "", metier: "Finitions" });
    var h = corps("En partant d'un tutoriel, les étapes et la liste de matériel sont déjà remplies.", true);
    h += '<div style="display:grid;gap:8px">' + entree("Fabriquer sur mesure", "Meuble, poulailler, car-port", "MEUBLE", lien("page/atelier.html")) + entree("Agencer une pièce", "Meubles, rangements, lumières", "AGENCER", lien("page/agencement.html")) + "</div>";
    h += titre("Chantier libre") + champ("Nom de mon chantier", etat.titre, "nom") + bouton("Créer un chantier vide", "creer", { inactif: !etat.titre.trim() });
    h += titre("Ou partir d'un tutoriel") + choix(D.METIERS, etat.metier, "metier", true) + "<div>" + TUTOS.filter(function (t) { return t.metier === etat.metier; }).map(function (t) { return ligneTuto(t); }).join("") + "</div>";
    actions.nom = function (v) { etat.titre = v; racine.querySelector('[data-act="creer"]').disabled = !v.trim(); };
    actions.creer = function () { var c = normaliser({ id: nouvelId(), titre: etat.titre.trim() }); etat.titre = ""; ajouter(c); aller("chantier/" + c.id, true); };
    actions.metier = function (v) { etat.metier = v; afficher(); };
    return page({ titre: "J'ai un projet", retour: true, corps: h });
  };

  // ------------------------------------------------------------ chantiers (Chantiers.kt)
  function carteChantier(c) {
    var t = tuto(c.tuto), s = suivi(c.etapes), cour = c.etapes.findIndex(function (e) { return !e.fait; });
    var det = c.fini ? "Terminé le " + new Date(c.fini).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : !s.total ? "Aucune étape pour l'instant" : cour < 0 ? "Toutes les étapes sont faites" : "Étape " + (cour + 1) + " sur " + s.total + " · " + c.etapes[cour].titre;
    return '<a class="photo-carte" href="' + lien("chantier/" + c.id) + '">' + (t && t.guide ? '<img class="img" style="height:170px" src="' + couverture(t.guide) + '" alt="" loading="lazy">' : '<span class="img" style="height:170px"></span>') +
      "<b>" + E(nomDuChantier(c)) + "</b><small>" + E(det) + "</small>" + (!c.fini && s.total ? '<div style="margin-top:10px">' + barreAv(s.pourcent) + "</div>" : "") + "</a>";
  }
  ECRANS.chantiers = function () {
    var h = bouton("Nouveau chantier", "", { href: lien("projet"), picto: "PLUS" });
    if (!M.chantiers.length) h += illustration("ecran_chantiers_vide") + corps("Tes chantiers s'inscriront ici, avec leurs photos avant et après. Une fois finis, ils restent dans le carnet de travaux.", true);
    var enCours = M.chantiers.filter(function (c) { return !c.fini; }), finis = M.chantiers.filter(function (c) { return c.fini; });
    if (enCours.length) h += titre("En cours") + '<div class="deux" style="grid-template-columns:1fr">' + enCours.map(carteChantier).join("") + "</div>";
    if (finis.length) h += titre("Carnet de travaux") + '<div class="deux" style="grid-template-columns:1fr">' + finis.map(carteChantier).join("") + "</div>";
    if (!C.connecte() && M.chantiers.length) h += '<p class="petit gris">Pour retrouver tes chantiers sur ton téléphone et ton ordinateur, <a href="' + lien("compte") + '">crée un compte</a>.</p>';
    return page({ titre: "Mes chantiers", sousTitre: "Ton carnet de travaux", corps: h });
  };
  function photoChantier(nom, t, act) {
    var id = "ph-" + act;
    if (nom && nom.indexOf("web:") === 0) apres = (function (avant) { return function () { if (avant) avant(); photos.lire(nom).then(function (d) { var el = document.getElementById(id); if (el && d) el.innerHTML = '<img src="' + d + '" alt="' + E(t) + '">'; }); }; })(apres);
    return '<div class="carte photo-chantier" style="display:block"><b>' + E(t) + '</b><div id="' + id + '">' + (!nom && t === "Photo de contrôle" ? illustration("ecran_photo") : "") +
      (nom && nom.indexOf("web:") !== 0 ? '<p class="petit gris">Photo prise sur le téléphone : elle reste dans l\'appli.</p>' : "") + "</div>" +
      '<label>Prendre une photo<input type="file" accept="image/*" capture="environment" data-change="' + act + '"></label><label>Galerie<input type="file" accept="image/*" data-change="' + act + '"></label></div>';
  }
  function poserPhoto(el, ancien, pose) {
    var f = el.files && el.files[0]; if (!f) return;
    reduirePhoto(f).then(function (d) { var cle = "web:photo-" + Date.now(); return photos.ecrire(cle, d).then(function () {
      pose(cle); afficher();   // d'abord la nouvelle, puis l'ancienne s'en va
      if (ancien && ancien.indexOf("web:") === 0) photos.effacer(ancien).catch(function () { });
    }, function () { annoncer("La photo n'a pas pu être gardée : il n'y a plus assez de place dans ce navigateur."); }); }, function () { annoncer("Cette photo n'a pas pu être lue."); });
  }
  ECRANS.chantier = function (args) {
    var c = chantier(args[0]); if (!c) return page({ titre: "Chantier", retour: true, corps: corps("Ce chantier n'existe plus.") });
    var t = tuto(c.tuto), id = c.id, h = "", perso = persoDe(c.tuto), calc = suivreLesCotes(c);
    // Le grand titre seulement sous la photo du tutoriel ; sans photo, l'en-tête porte déjà le nom (audit B15).
    if (t && t.guide) h += '<h1 class="titre-fort">' + E(nomDuChantier(c)) + "</h1>";
    if (Corrections.changees(M.profil.alertes, t, c)) h += corps(Corrections.AVIS);
    if (t) h += alertesHtml(t);
    if (t && t.guide) h += choixIllustrations();
    if (t && !c.fini && !estGeneral(c)) h += cartesCotes(t.guide, calc, false);
    var prevoir = t && !c.fini && !c.etapes.some(function (e) { return e.fait; }) ? aPrevoir(t.securite) : "";
    if (prevoir) h += repere("À prévoir", prevoir, "gris");
    if (c.fini) h += illustration("julien_julia_bravo", "Nico et Julia te félicitent") + encart("Note dans les notes ce qu'il faudra entretenir, et les références des produits.", "Chantier terminé", perso);
    if (c.projet) {
      var at = lire(CLES.atelier, null), pr = at && at.projets && at.projets[c.projet];
      if (pr) h += titre("Ton meuble en 3D") + '<div class="meuble3d"><iframe src="guides/3d/atelier.html#' + encodeURIComponent(JSON.stringify(pr)) + '" title="Ton meuble en 3D"></iframe></div>' +
        corps("Fais-le tourner au doigt ; les boutons du haut le placent dans une pièce ou dehors.", true) + discret("Modifier mon meuble", "", { href: lien("page/" + encodeURIComponent("projet.html?id=" + c.projet)) }) +
        entree("Guide complet", "Chaque étape en détail, avec les schémas cotés et les images du montage", "LIVRE", lien("page/" + encodeURIComponent("guide-meuble.html?id=" + c.projet)));
    }
    var s = suivi(c.etapes);
    if (c.etapes.length && !c.fini) {
      h += '<div class="carte" style="display:block"><div style="display:flex;align-items:flex-end;gap:10px"><b style="font-size:28px;line-height:34px">' + s.pourcent + ' %</b><span class="gris" style="padding-bottom:4px">' + s.faites + (s.faites > 1 ? " étapes faites sur " : " étape faite sur ") + s.total + "</span></div>" + barreAv(s.pourcent);
      if (s.faites === s.total) h += corps("Tout est fait : tu peux clore le chantier.");
      else h += '<b style="display:block;margin-top:8px;font-size:15px">Travail restant : environ ' + enClair(s.restant) + "</b>" + (s.attente ? corps("Plus " + (s.sechage ? "au moins " : "") + attenteEnClair(s.attente) + (s.sechage ? " de séchage, sans travailler : suis la notice des produits." : " d'attente, sans travailler.")) : s.sechage ? corps("Des temps de séchage s'ajoutent : suis la notice des produits.") : "") + corps("Estimation indicative, d'après la durée prévue pour chaque étape.", true);
      h += "</div>";
    }
    h += titre("Étapes");
    var cour = c.etapes.findIndex(function (e) { return !e.fait; });
    if (cour >= 0) h += bouton("Étape " + (cour + 1) + " : " + c.etapes[cour].titre, "", { href: lien("etape/" + id + "/" + cour) });
    h += '<div style="display:grid;gap:8px">' + c.etapes.map(function (e, i) {
      var info = [e.fait ? "Fait" : "", e.duree].filter(Boolean).join(" · ");
      return '<a class="carte" href="' + lien("etape/" + id + "/" + i) + '">' + numero(i + 1, e.fait, i === cour) + "<div><b>" + E(e.titre) + "</b>" + (info ? '<small class="gris" style="display:block;font-size:13px">' + E(info) + "</small>" : "") + (e.aRevoir ? '<b style="display:block;font-size:13px">À reprendre : le meuble a changé</b>' : "") + '</div><span class="gris">' + pic("SUIVANT", 18) + "</span></a>";
    }).join("") + "</div>";
    var etat = window.__ajout || (window.__ajout = { etape: "", duree: "30 min" });
    h += champ("Ajouter une étape", etat.etape, "nouvelle") + '<div id="ajout"' + (etat.etape.trim() ? "" : " hidden") + ">" + corps("Temps prévu", true) + choix(["15 min", "30 min", "1 h", "2 h", "½ journée"], etat.duree, "duree") + discret("Ajouter l'étape", "ajouter") + "</div>";
    actions.nouvelle = function (v) { etat.etape = v; document.getElementById("ajout").hidden = !v.trim(); };
    actions.duree = function (v) { etat.duree = v; afficher(); };
    actions.ajouter = function () { modifier(id, function (x) { x.etapes.push({ titre: etat.etape.trim(), texte: "", astuce: "", fait: false, photo: "", duree: etat.duree }); x.fini = 0; return x; }); etat.etape = ""; afficher(); };
    h += discret("Matériel (" + c.materiel.filter(function (a) { return a.pris; }).length + "/" + c.materiel.length + ")", "", { href: lien("materiel/" + id) });
    h += titre("Photos") + photoChantier(c.avant, "Avant", "avant") + photoChantier(c.apres, "Après", "apres");
    actions.avant = function (el) { poserPhoto(el, c.avant, function (k) { modifier(id, function (x) { x.avant = k; return x; }); }); };
    actions.apres = function (el) { poserPhoto(el, c.apres, function (k) { modifier(id, function (x) { x.apres = k; return x; }); }); };
    h += champ("Notes (références, teintes, entretien…)", c.notes, "notes", 3);
    actions.notes = function (v) { modifier(id, function (x) { x.notes = v; return x; }); };
    h += bouton(c.fini ? "Rouvrir le chantier" : "Terminer le chantier", "finir");
    actions.finir = function () { modifier(id, function (x) { x.fini = x.fini ? 0 : Date.now(); return x; }); afficher(); window.scrollTo(0, 0); };
    var pieces = piecesDuPlan();
    function copier(piece) { var n = copieDe(c, piece); ajouter(n); window.__dup = null; aller("chantier/" + n.id, true); window.scrollTo(0, 0); }
    h += discret(pieces.length > 1 ? "Dupliquer pour une autre pièce" : "Dupliquer ce chantier", "dupliquer");
    if (window.__dup === id) h += '<div class="carte" style="display:grid;gap:8px"><b>Dupliquer pour quelle pièce ?</b>' + pieces.map(function (p) { return discret(p[1] + (p[0] === c.piece && !ailleurs(c) ? " (ce chantier)" : ""), "copier:" + p[0]); }).join("") + "</div>";
    actions.dupliquer = function () { if (pieces.length < 2) return copier(c.piece); window.__dup = window.__dup === id ? null : id; afficher(); };
    pieces.forEach(function (p) { actions["copier:" + p[0]] = function () { copier(p[0]); }; });
    h += discret("Partager le récapitulatif", "recap") + discret("Demander à " + perso.nom, "", { href: lien("demander/" + encodeURIComponent(c.tuto || c.titre)) });
    actions.recap = function () { partager(nomDuChantier(c), nomDuChantier(c) + "\n" + c.etapes.map(function (e) { return (e.fait ? "[x] " : "[ ] ") + e.titre; }).join("\n") + (c.notes.trim() ? "\n\nNotes : " + c.notes : "")); };
    h += '<button type="button" class="lien" data-act="supprimer">Supprimer ce chantier</button>';
    actions.supprimer = function () {
      if (!confirm("Supprimer ce chantier ?\n\nSes étapes, ses notes et ses photos seront effacées. C'est définitif.")) return;
      [c.avant, c.apres].concat(c.etapes.map(function (e) { return e.photo; })).forEach(function (p) { if (p && p.indexOf("web:") === 0) photos.effacer(p).catch(function () { }); });
      relire(); M.chantiers = M.chantiers.filter(function (x) { return x.id !== id; }); sauverChantiers(); history.back();
    };
    return page({ photo: t && t.guide ? couverture(t.guide) : null, roue: c.fini ? "" : roue(t), titre: nomDuChantier(c), retour: true, corps: h });
  };
  ECRANS.etape = function (args) {
    var c = chantier(args[0]), index = +args[1], e = c && c.etapes[index];
    if (!e) return page({ titre: "Étape", retour: true, corps: corps("Cette étape n'existe plus.") });
    var t = tuto(c.tuto), g = t && t.gestes.filter(function (x) { return x.titre === e.titre; })[0], perso = persoDe(c.tuto), s = suivi(c.etapes), h = "";
    var rappel = materielDeLEtape(c, t, e, suivreLesCotes(c));
    var dans = t && t.guide ? t.gestes.findIndex(function (x) { return x.titre === e.titre; }) : -1;
    var derniere = index === c.etapes.length - 1;
    // Une seule commande en haut (précédente, elle défile avec la page) et une seule en bas, au bout de l'étape (cahier du 19/12).
    var texteSuite = e.fait ? (derniere ? "" : "Étape suivante") : (derniere ? "Terminer cette étape" : "Fait, étape suivante");
    actions.prec = function () { aller("etape/" + c.id + "/" + (index - 1), true); };
    actions.suiv = function () {
      if (!e.fait) modifier(c.id, function (x) { x.etapes[index].fait = true; x.etapes[index].aRevoir = ""; return x; });
      if (!derniere) aller("etape/" + c.id + "/" + (index + 1), true); else history.back();
    };
    actions.annuler = function () { modifier(c.id, function (x) { x.etapes[index].fait = false; return x; }); afficher(); };
    var precedente = index > 0 ? discret("Étape précédente", "prec", { picto: "RETOUR" }) : "";
    // Étape 1 : tant que l'alerte de sécurité n'est pas lue, l'étape montre l'alerte (pas les dessins) et ne se valide pas.
    var aLire = !!(t && index === 0 && !e.fait && alertesAMontrer(t).length);
    // Des consignes corrigées en cours de chantier se relisent à l'étape où on en est (corrections.js).
    var aRelire = !e.fait && Corrections.changees(M.profil.alertes, t, c);
    actions.pasSur = function () { window.__pasSur = c.id; afficher(); };
    actions.devisTuto = function () { ecrire("aplomb-aide-chantier", c.id); garderAide("devis", { metier: D.METIERS.indexOf(t.metier) >= 0 ? t.metier : "Finitions" }); location.hash = lien("devis"); };
    // Illustrations cochées : seulement ce chapitre du guide ; les boutons sont dans la page, ils défilent avec elle.
    var projet = dans >= 0 && /^projet-/.test(t.guide) ? t.guide.slice(7) : "";   // « Fabriquer un… » : ses chapitres sont ceux du guide complet (Notice.chapitre)
    if (illustrations() && dans >= 0 && !projet && !aLire && !aRelire) {
      var nav = { prec: index > 0, suivant: texteSuite, annuler: e.fait, duree: e.duree };
      apres = function () {
        var f = racine.querySelector("iframe");
        f.addEventListener("load", function () {
          var d = f.contentDocument, sc = d.createElement("script");
          sc.src = "etape.js"; sc.onload = function () {
            // Différés dans cette fenêtre : appelés directement, les adresses seraient lues depuis celle du guide.
            function ici(a) { return function () { window.setTimeout(a, 0); }; }
            f.contentWindow.AplombEtape = { prec: ici(actions.prec), suivant: ici(actions.suiv), annuler: ici(actions.annuler) };
            f.contentWindow.seuleEtape(dans + 1, rappel, null, nav);
          }; d.body.appendChild(sc);
        });
      };
      return page({ titre: "Étape " + (index + 1) + " sur " + c.etapes.length, retour: true,
        corps: '<iframe src="guides/' + E(t.guide) + '.html" title="' + E(e.titre) + '" style="width:100%;height:calc(100vh - 110px);min-height:320px;border:0" allowfullscreen></iframe>' });
    }
    h += precedente + barreAv(s.pourcent) + corps(s.pourcent + " % · " + (s.faites === s.total ? "toutes les étapes sont faites" : "reste environ " + enClair(s.restant)), true);
    h += '<h2 class="titre-fort">' + E(e.titre) + "</h2>";
    if (aRelire) h += corps(Corrections.AVIS);
    if (t && (index === 0 || aRelire)) h += alertesHtml(t);
    if (e.aRevoir) h += encart(e.aRevoir, "À reprendre", perso);
    // Un meuble sur mesure : le texte gardé dans le chantier n'est qu'un résumé, son guide s'ouvre à cette étape.
    if (c.projet && (e.empreinte || e.titre === "Préparer les pièces")) h += entree("Voir cette étape en images", "Les gestes un par un, avec les schémas cotés", "LIVRE", lien("page/" + encodeURIComponent("guide-meuble.html?id=" + c.projet + "&etape=" + encodeURIComponent(e.titre))));
    if (rappel.length) h += '<div class="carte" style="display:block"><b>Pour cette étape</b>' + rappel.map(function (x) { return puce(x[1] ? x[0] + " : " + x[1] : x[0]); }).join("") + "</div>";
    if (g && g.voix) h += '<p class="corps" style="font-size:16px;line-height:24px">' + E(g.voix) + "</p>";
    if (e.texte) h += '<p class="corps" style="font-size:16px;line-height:24px">' + E(e.texte) + "</p>";
    if (e.duree) h += corps("Temps prévu : " + e.duree, true);
    if (g && g.controle) h += repere("C'est bon si", g.controle, "ok-texte");
    if (g && g.sinon) h += repere("Si ce n'est pas le cas", g.sinon, "gris");
    if (dans >= 0) h += discret("Voir cette étape en images", "", { href: projet ? lien("page/" + encodeURIComponent("guide-meuble.html?modele=" + projet + "&etape=" + encodeURIComponent(e.titre))) : lien("guide/" + t.guide) + "?etape=" + (dans + 1) });
    // Le film 3D du tutoriel s'ouvre sur la scène de cette étape : le geste, outil en main.
    if (dans >= 0 && film3d(t)) h += discret("Voir cette étape en 3D", "", { href: film3d(t, e.titre), picto: "FILM" });
    // Un meuble sur mesure : le film de l'atelier s'ouvre sur la scène de cette étape.
    if (c.projet && (e.empreinte || e.titre === "Préparer les pièces")) h += discret("Voir cette étape en 3D", "", { href: lien("page/" + encodeURIComponent("projet.html?id=" + c.projet + "&film=" + encodeURIComponent(e.titre))) });
    if (e.astuce) h += t && t.formateur ? conseil(e.astuce) : encart(e.astuce, null, perso);
    if (g && g.autre) h += encart(g.autre, autre(perso).nom, autre(perso));
    if (t && index === c.etapes.length - 1) h += titre("Point de contrôle") + corps(t.controle);
    else if (t) h += corps("À éviter : " + t.piege, true);
    h += photoChantier(e.photo, "Photo de contrôle", "photo");
    actions.photo = function (el) { poserPhoto(el, e.photo, function (k) { modifier(c.id, function (x) { x.etapes[index].photo = k; return x; }); }); };
    if (aLire) h += corps("Lis l'alerte de sécurité en haut et touche « OK, compris » pour valider cette étape.", true);
    if (texteSuite) h += bouton(texteSuite, "suiv", { inactif: aLire });
    if (e.fait) h += discret("Annuler « fait »", "annuler");
    if (aLire) h += discret("Je ne peux pas le faire en sécurité", "pasSur");
    if (aLire && window.__pasSur === c.id) h += encart("Alors arrête-toi là, sans passer aux étapes suivantes. Ce n'est pas un échec : fais appel à un professionnel.", null, perso) + discret("Préparer une demande de devis", "devisTuto");
    h += discret("Demander à " + perso.nom, "", { href: lien("demander/" + encodeURIComponent((c.tuto || c.titre) + " : " + e.titre)) });
    return page({ titre: "Étape " + (index + 1) + " sur " + c.etapes.length, retour: true, corps: h });
  };
  ECRANS.materiel = function (args) {
    var c = chantier(args[0]); if (!c) return page({ titre: "Matériel", retour: true, corps: corps("Ce chantier n'existe plus.") });
    suivreLesCotes(c);
    var h = c.materiel.length ? "" : corps("Ajoute ce qu'il te faut, avec les quantités.", true);
    h += '<div data-prix-zone><div style="display:grid;gap:10px">' + c.materiel.map(function (a, i) {
      return '<div class="carte" style="display:block"><div class="avec-prix">' + coche(a.nom, a.pris, "pris", i) + (aUnPrix(a) ? Prix.bouton(a.nom, a.quantite) : "") + "</div>" + (dejaAchete(a) ? '<p class="corps petit">' + E(dejaAchete(a)) + "</p>" : "") + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><label class="champ" style="flex:1 1 100%"><span>Quantité</span><input value="' + E(a.quantite) + '" data-in="quantite" data-i="' + i + '"></label>' +
        '<button type="button" class="lien" data-act="mode" data-v="' + i + '">' + E(a.mode) + ' ⇄</button><span style="flex:1"></span><button type="button" class="lien" data-act="retirer" data-v="' + i + '">Retirer</button></div></div>';
    }).join("") + "</div>" + Prix.bloc(prixDe(c.materiel.filter(aUnPrix).map(function (a) { return [a.nom, a.quantite]; }))) + "</div>";
    var etat = window.__article || (window.__article = { nom: "" });
    h += champ("Ajouter un article", etat.nom, "nom") + '<div id="aj"' + (etat.nom.trim() ? "" : " hidden") + ">" + discret("Ajouter", "ajouter") + "</div>";
    h += bouton("Partager la liste de courses", "partager", { inactif: !c.materiel.some(function (a) { return !a.pris; }) });
    function changer(i, f) { modifier(c.id, function (x) { f(x.materiel[i]); return x; }); }
    actions.pris = function (i) { changer(+i, cocher); };
    actions.quantite = function (v, el) { changer(+el.getAttribute("data-i"), function (a) { a.quantite = v; }); var b = el.closest(".carte").querySelector("button[data-prix]"); if (b) { b.setAttribute("data-qte", v); Prix.actualiser(); } };
    actions.mode = function (i) { changer(+i, function (a) { a.mode = a.mode === "À acheter" ? "À louer" : "À acheter"; }); afficher(); };
    actions.retirer = function (i) { modifier(c.id, function (x) { x.materiel.splice(+i, 1); return x; }); afficher(); };
    actions.nom = function (v) { etat.nom = v; document.getElementById("aj").hidden = !v.trim(); };
    actions.ajouter = function () { modifier(c.id, function (x) { x.materiel.push({ nom: etat.nom.trim(), quantite: "1", mode: "À acheter", pris: false }); return x; }); etat.nom = ""; afficher(); };
    actions.partager = function () { partager("Courses : " + nomDuChantier(c), "Courses : " + nomDuChantier(c) + "\n\n" + c.materiel.filter(function (a) { return !a.pris; }).map(function (a) { return "- " + pourLesCourses(a); }).join("\n")); };
    return page({ titre: "Matériel", retour: true, corps: h });
  };

  // ------------------------------------------------------------ je vérifie (Aide.kt)
  ECRANS.verifier = function () {
    var h = corps("L'appli ne vend rien et ne touche aucune commission.", true) + '<div style="display:grid;gap:8px">' +
      entree("Préparer une demande de devis", "Un message clair, prêt à envoyer", "DOCUMENT", lien("devis")) +
      entree("Relire un devis reçu", "Les mentions à contrôler et les questions à poser", "DEVIS", lien("relire")) +
      entree("Contrôler un travail réalisé", "Les points à regarder avant de payer le solde", "VERIFIER", lien("controler")) + "</div>";
    return page({ titre: "Je vérifie", retour: true, corps: h });
  };
  // Ce qui est commencé dans ces trois pages (Brouillons.kt) : dans le chantier choisi, sinon à part. Même format que l'appli.
  function chantierDeLAide() { return chantier(lire("aplomb-aide-chantier", 0)); }
  function toutLAide() { var c = chantierDeLAide(); if (!c) return lire("aplomb-aide", {}); try { return JSON.parse(c.aide || "{}") || {}; } catch (e) { return {}; } }
  function lireAide(quoi) { return toutLAide()[quoi] || {}; }
  function garderAide(quoi, o) {
    var t = toutLAide(), c = chantierDeLAide(); if (o && Object.keys(o).length) t[quoi] = o; else delete t[quoi];
    if (c) modifier(c.id, function (x) { x.aide = Object.keys(t).length ? JSON.stringify(t) : ""; return x; }); else ecrire("aplomb-aide", t);
  }
  function pourQuelChantier() {
    var pris = chantierDeLAide(), l = M.chantiers.filter(function (c) { return !c.fini || c === pris; }); if (!l.length) return "";
    actions.pourChantier = function (el) { ecrire("aplomb-aide-chantier", el.value ? +el.value : 0); afficher(); };
    return '<label class="champ"><span>Pour quel chantier ? Ce que tu notes ici y est gardé.</span><select data-change="pourChantier"><option value="">Aucun chantier</option>' +
      l.map(function (c) { return '<option value="' + E(c.id) + '"' + (c === pris ? " selected" : "") + ">" + E(nomDuChantier(c)) + "</option>"; }).join("") + "</select></label>";
  }
  function toutEffacer() { return '<button type="button" class="lien" data-act="effacer">Tout effacer et recommencer</button>'; }
  // Un point et ses états possibles (« À demander », « Trouvé »…) ; data-v : numéro|état.
  function pointAEtats(p, ETATS, etat, i) {
    return '<div class="point-controle" style="margin:12px 0"><b>' + E(p) + '</b><div class="choix" role="radiogroup" aria-label="' + E(p) + '" style="margin-top:6px">' + ETATS.map(function (o) {
      return '<button type="button" role="radio" aria-checked="' + (o === etat) + '" class="' + (o === etat ? "pris" : "") + '" data-act="etat" data-v="' + i + "|" + E(o) + '">' + (o === etat ? pic("COCHE", 16, 2.6) : "") + E(o) + "</button>";
    }).join("") + "</div></div>";
  }
  ECRANS.devis = function () {
    // Un brouillon par métier ; on rouvre le dernier commencé.
    var metier = lireAide("devis").metier; if (D.METIERS.indexOf(metier) < 0) metier = "Finitions";
    var cle = "devis:" + metier, e = Object.assign({ travaux: "", dimensions: "", delai: "", message: "" }, lireAide(cle)); e.metier = metier;
    function garder() { var o = {}; ["travaux", "dimensions", "delai", "message"].forEach(function (k) { if (e[k]) o[k] = e[k]; }); garderAide(cle, o); garderAide("devis", { metier: metier }); }
    var h = pourQuelChantier() + choix(D.METIERS, metier, "metier") + champ("Ce que tu veux faire faire", e.travaux, "travaux", 3) + champ("Dimensions, quantités", e.dimensions, "dimensions") + champ("Quand", e.delai, "delai") +
      bouton("Rédiger la demande", "rediger", { inactif: !e.travaux.trim() });
    if (Object.keys(lireAide(cle)).length) h += toutEffacer();
    if (e.message) h += champ("Ton message, modifiable", e.message, "message", 10) + bouton("Envoyer ou copier", "envoyer") + corps("Ajoute ton nom et tes coordonnées avant d'envoyer. Demande au moins trois devis.", true);
    actions.effacer = function () { garderAide(cle, null); afficher(); };
    // Changer de métier emporte ce qui est écrit, sauf si l'autre métier a déjà son brouillon.
    actions.metier = function (v) { if (v !== metier && !Object.keys(lireAide("devis:" + v)).length) { garderAide("devis:" + v, lireAide(cle)); garderAide(cle, null); } garderAide("devis", { metier: v }); afficher(); };
    ["travaux", "dimensions", "delai", "message"].forEach(function (k) { actions[k] = function (v) { e[k] = v; garder(); if (k === "travaux") racine.querySelector('[data-act="rediger"]').disabled = !v.trim(); }; });
    actions.rediger = function () {
      var p = M.profil, l = ["Objet : demande de devis, " + e.metier.toLowerCase(), "", "Bonjour,", "", "Je souhaite un devis pour les travaux suivants :", e.travaux.trim()];
      if (e.dimensions.trim()) l.push("Dimensions et quantités : " + e.dimensions.trim());
      if (p.logement) l.push("Logement : " + p.logement.toLowerCase() + (!p.epoque || p.epoque === "Je ne sais pas" ? "" : ", construction " + p.epoque.toLowerCase()));
      if (e.delai.trim()) l.push("Délai souhaité : " + e.delai.trim());
      l.push("", "Merci de préciser dans le devis : le détail des quantités et des prix unitaires, les matériaux prévus, la préparation et l'évacuation des déchets, la durée des travaux, les conditions de paiement, ainsi que votre attestation d'assurance décennale.", "", "Pouvez-vous convenir d'une visite ?", "", "Cordialement,");
      e.message = l.join("\n"); garder(); afficher();
    };
    actions.envoyer = function () { partager("Demande de devis", e.message); };
    return page({ titre: "Demande de devis", retour: true, corps: h });
  };
  ECRANS.relire = function () {
    var ETATS = ["À demander", "Trouvé", "Non applicable"], e = Object.assign({ etats: {}, total: "", acompte: "" }, lireAide("relire"));
    function garder() { var o = {}; if (Object.keys(e.etats).length) o.etats = e.etats; if (e.total) o.total = e.total; if (e.acompte) o.acompte = e.acompte; garderAide("relire", o); }
    function etat(p) { return e.etats[p] || ETATS[0]; }
    var h = pourQuelChantier() + corps("Devis sous les yeux, dis pour chaque point si tu le trouves. « Non applicable » : le point ne concerne pas ces travaux. Ce qui reste « À demander » donne les questions à poser.", true);
    h += D.POINTS_DEVIS.map(function (p, i) { return pointAEtats(p[0], ETATS, etat(p[0]), i); }).join("");
    h += titre("L'acompte") + champ("Total TTC en euros", e.total, "total") + champ("Acompte demandé en euros", e.acompte, "acompte") + '<div id="part"></div>';
    var manquants = D.POINTS_DEVIS.filter(function (p) { return etat(p[0]) === ETATS[0]; });
    if (manquants.length) h += titre("Questions à poser (" + manquants.length + ")") + "<div>" + manquants.map(function (p) { return puce(p[1]); }).join("") + "</div>" + bouton("Partager ces questions", "questions");
    else h += encart("Tu as vérifié tous les points. Compare maintenant avec deux autres devis.", null, PERSOS[1]);
    if (Object.keys(lireAide("relire")).length) h += toutEffacer();
    h += corps("Ne signe jamais sous la pression. Après un démarchage à domicile ou un contrat conclu à distance, tu as en principe 14 jours pour te rétracter. Il y a des exceptions, par exemple une réparation urgente que tu as toi-même demandée chez toi : vérifie sur service-public.fr avant de signer.", true);
    function part() {
      var n = function (s) { var v = parseFloat(String(s).replace(/\s/g, "").replace(",", ".")); return isNaN(v) ? null : v; }, t = n(e.total), a = n(e.acompte), el = document.getElementById("part");
      if (!el) return;
      // Un total positif, un acompte entre 0 et ce total ; sinon un message, et pas d'avis. 30 % est un repère, pas un plafond légal.
      var vide = !String(e.total).trim() || !String(e.acompte).trim();
      var err = vide ? null : !(t > 0) ? "Le total TTC doit être un montant positif, en euros." : a == null || a < 0 ? "L'acompte doit être un montant positif, ou 0 s'il n'y en a pas." : a > t ? "L'acompte ne peut pas dépasser le total TTC. Vérifie les deux montants." : null;
      if (err) el.innerHTML = encart(err, null, PERSOS[1]);
      else if (!vide) { var p = Math.floor(100 * a / t); el.innerHTML = encart(p > 30 ? p + " % d'acompte, c'est élevé. Ce n'est pas interdit, mais si le chantier s'arrête tu risques de perdre cette somme : un acompte autour de 30 % au plus, puis des paiements liés à l'avancement, te protègent mieux. Négocie avant de signer." : p + " % d'acompte : c'est raisonnable. Garde une partie du paiement pour la fin, après la réception des travaux.", null, PERSOS[1]); }
      else el.innerHTML = "";
    }
    apres = part;
    actions.effacer = function () { garderAide("relire", null); afficher(); };
    actions.etat = function (v) { var k = v.indexOf("|"), p = D.POINTS_DEVIS[+v.slice(0, k)][0]; v = v.slice(k + 1); if (v === ETATS[0]) delete e.etats[p]; else e.etats[p] = v; garder(); afficher(); };
    actions.total = function (v) { e.total = v; garder(); part(); };
    actions.acompte = function (v) { e.acompte = v; garder(); part(); };
    actions.questions = function () { partager("Questions sur le devis", "Bonjour,\n\nAvant de me décider sur votre devis, j'ai quelques questions :\n" + manquants.map(function (p) { return "- " + p[1]; }).join("\n") + "\n\nMerci d'avance."); };
    return page({ titre: "Relire un devis", retour: true, corps: h });
  };
  ECRANS.controler = function () {
    // Quatre états : un point pas encore regardé n'est pas un défaut ; seule une réserve constatée part au procès-verbal.
    var ETATS = ["À vérifier", "Conforme", "Défaut", "Sans objet"];
    var e = Object.assign({ domaine: D.POINTS_TRAVAUX[0][0], etats: {} }, lireAide("controle"));
    var dom = D.POINTS_TRAVAUX.filter(function (x) { return x[0] === e.domaine; })[0] || D.POINTS_TRAVAUX[0], pts = dom[1]; e.domaine = dom[0];
    function etat(p) { return e.etats[p] || ETATS[0]; }
    var h = pourQuelChantier() + choix(D.POINTS_TRAVAUX.map(function (x) { return x[0]; }), e.domaine, "domaine") + corps("Pour chaque point, regarde sur place, puis indique ce que tu constates.", true) +
      pts.map(function (p, i) { return pointAEtats(p, ETATS, etat(p), i); }).join("");
    var defauts = pts.filter(function (p) { return etat(p) === "Défaut"; }), aVoir = pts.filter(function (p) { return etat(p) === ETATS[0]; }).length;
    if (aVoir) h += corps(aVoir + " point(s) pas encore vérifié(s).", true);
    if (defauts.length) h += encart(defauts.length + " défaut(s) constaté(s). Note-les en réserve sur le procès-verbal de réception : où, quoi, avec des photos datées. Ce que tu peux retenir sur le solde dépend de ton contrat : vois « garanties après réception » sur service-public.fr.", null, PERSOS[0]) + bouton("Partager les réserves", "reserves");
    else if (!aVoir) h += encart("Aucun défaut constaté sur ces points.", null, PERSOS[0]);
    if (Object.keys(lireAide("controle")).length) h += toutEffacer();
    actions.effacer = function () { garderAide("controle", null); afficher(); };
    actions.domaine = function (v) { e.domaine = v; garderAide("controle", e); afficher(); };
    actions.etat = function (v) { var k = v.indexOf("|"), p = pts[+v.slice(0, k)]; v = v.slice(k + 1); if (v === ETATS[0]) delete e.etats[p]; else e.etats[p] = v; garderAide("controle", e); afficher(); };
    actions.reserves = function () { partager("Réserves", "Réserves (" + e.domaine + ") :\n" + defauts.map(function (r) { return "- Défaut constaté : " + r + " (préciser où, joindre une photo)"; }).join("\n")); };
    return page({ titre: "Contrôler un travail", retour: true, corps: h });
  };

  // ------------------------------------------------------------ profil, maison, caisse, réglages, compte
  ECRANS.profil = function () {
    var p = M.profil, resume = [p.logement, p.epoque && p.epoque !== "Je ne sais pas" ? p.epoque.charAt(0).toLowerCase() + p.epoque.slice(1) : "", p.niveau ? "niveau " + p.niveau.toLowerCase() : ""].filter(Boolean).join(" · ");
    var n = M.profil.alertes.length, h = "";
    h += groupe("Mon compte", [
      { titre: C.connecte() ? "Connecté : " + C.identifiant() : "Se connecter ou créer un compte", detail: C.connecte() ? "Tes chantiers, ton plan et tes projets sur tous tes appareils" : "Pour retrouver tes chantiers sur ton téléphone et ton ordinateur", picto: "PERSONNE", href: lien("compte") }
    ]);
    h += groupe("Mon logement", [
      { titre: "Informations du logement", detail: "Type, année de construction, installations", picto: "MAISON", href: lien("maison") },
      { titre: "Mon plan", detail: "Les guides refont leurs calculs avec tes cotes", picto: "EQUERRE", valeur: nbPieces() ? accord(nbPieces(), "pièce") : "", href: lien("page/logement.html") },
      { titre: "Agencer une pièce", detail: "Meubles, rangements, lumières", picto: "AGENCER", href: lien("page/agencement.html") }
    ]);
    h += groupe("Mes outils et mes projets", [
      { titre: "Ma caisse à outils", detail: "Pour savoir ce qu'il te manque", picto: "CAISSE", valeur: accord(p.outils.length, "outil"), href: lien("caisse") },
      { titre: "L'atelier sur mesure", detail: "Dessine un meuble, choisis un modèle", picto: "MEUBLE", valeur: nbProjets() ? accord(nbProjets(), "projet") : "", href: lien("page/atelier.html") }
    ]);
    h += groupe("Réglages", [
      { titre: "Apparence", detail: M.apparence, picto: "CONTRASTE", href: lien("reglages") },
      { titre: "Alertes de sécurité", detail: n ? accord(n, "validée") + " : elles ne s'affichent plus" : "Elles s'affichent tant que tu ne les as pas validées", picto: "DANGER", href: lien("reglages") },
      { titre: "Mentions et données", detail: C.connecte() ? "Une copie de tes données est gardée avec ton compte" : "Tout reste sur cet appareil", picto: "DOCUMENT", href: lien("reglages") }
    ]);
    h += '<p class="petit gris">Les tutoriels sont des repères généraux. Aplomb ' + E(D.VERSION) + ", version web gratuite.</p>";
    return page({ titre: "Profil", sousTitre: resume, corps: h });
  };
  ECRANS.maison = function () {
    var p = M.profil, h = titre("Logement") + choix(D.LOGEMENTS, p.logement, "logement") + titre("Année de construction") + choix(D.EPOQUES, p.epoque, "epoque");
    h += titre("Mon plan") + corps("Dessine tes pièces (murs, portes, fenêtres), place les arrivées d'eau, les prises, les radiateurs et les conduites : les guides refont leurs calculs, leurs plans et leurs quantités avec tes cotes.", true);
    h += bouton(nbPieces() ? "Modifier mon plan (" + accord(nbPieces(), "pièce") + ")" : "Dessiner mon logement", "", { href: lien("page/logement.html") }) + discret("Agencer une pièce : meubles, rangements, lumières", "", { href: lien("page/agencement.html") });
    h += titre("Installations") + champ("Chauffage, tableau électrique, chauffe-eau…", p.installations, "installations", 4);
    actions.logement = function (v) { p.logement = v; sauverProfil(); afficher(); };
    actions.epoque = function (v) { p.epoque = v; sauverProfil(); afficher(); };
    actions.installations = function (v) { p.installations = v; sauverProfil(); };
    return page({ titre: "Informations du logement", retour: true, corps: h });
  };
  ECRANS.caisse = function () {
    var h = titre("Mon niveau") + choix(D.NIVEAUX, M.profil.niveau, "niveau") + titre("Mes outils") + listeOutils();
    actions.niveau = function (v) { M.profil.niveau = v; sauverProfil(); afficher(); };
    return page({ titre: "Ma caisse à outils", retour: true, corps: h });
  };
  function appliquerApparence() { document.documentElement.setAttribute("data-theme", M.apparence === "Clair" ? "clair" : M.apparence === "Sombre" ? "sombre" : ""); }
  ECRANS.reglages = function () {
    var n = M.profil.alertes.length;
    var h = titre("Apparence") + choix(D.APPARENCES.map(function (a) { return a === "Comme le téléphone" ? "Comme l'appareil" : a; }), M.apparence === "Comme le téléphone" ? "Comme l'appareil" : M.apparence, "apparence") +
      corps("« Comme l'appareil » suit le mode clair ou sombre de ton téléphone ou de ton ordinateur. Les guides illustrés suivent l'appareil.", true);
    h += titre("Alertes de sécurité") + (n ? corps(n > 1 ? n + " alertes validées : elles ne s'affichent plus." : "1 alerte validée : elle ne s'affiche plus.", true) + discret("Réafficher toutes les alertes", "alertes") : corps("Elles s'affichent au début de chaque tutoriel tant que tu ne les as pas validées.", true)) + alerte(D.MISE_EN_GARDE_TITRE, D.MISE_EN_GARDE);
    h += titre("À propos") + corps("Aplomb " + D.VERSION + ", version web gratuite. Nico et Julia sont des personnages : l'assistant IA n'est pas encore activé.") +
      corps("Les tutoriels sont des repères généraux : ils ne remplacent ni l'avis d'un professionnel ni la réglementation.") +
      corps(C.connecte() ? "Tes informations restent dans ce navigateur, et une copie est gardée avec ton compte, chez l'hébergeur Supabase, à Paris, pour tes autres appareils (sans les photos). Tu peux supprimer ton compte à tout moment." : "Tes informations et tes photos restent dans ce navigateur. Rien n'est envoyé tant que tu ne crées pas de compte.");
    actions.apparence = function (v) { M.apparence = v === "Comme l'appareil" ? "Comme le téléphone" : v; localStorage.setItem(CLES.apparence, M.apparence); appliquerApparence(); afficher(); };
    actions.alertes = function () { M.profil.alertes = []; sauverProfil(); afficher(); };
    return page({ titre: "Réglages", retour: true, corps: h });
  };

  ECRANS.compte = function () {
    var e = window.__compte || (window.__compte = { mode: "connexion", identifiant: "", mdp: "", mdp2: "", message: "", erreur: "" });
    var h = "";
    if (!C.actif()) {
      h += corps("Les comptes arrivent très bientôt : tu pourras retrouver tes chantiers, ton plan et tes projets sur ton téléphone et ton ordinateur.") + corps("En attendant, tout reste dans ce navigateur.", true);
      return page({ titre: "Mon compte", retour: true, corps: h });
    }
    // Un autre compte que celui des données d'ici : rien ne se mélange sans demander (QuestionAutreCompte, Compte.kt).
    var q = C.question();
    if (q) {
      h += '<div class="carte" style="display:grid;gap:8px"><b>Ce navigateur a les données d\'un autre compte</b>' + corps("Il y a ici " + q.contenu + ", du compte « " + q.ancien + " ». Que faire en ouvrant « " + q.nouveau + " » ?") +
        bouton("Ouvrir « " + q.nouveau + " » seul", "leSien") + corps("Les données de « " + q.ancien + " » restent dans ce navigateur, rangées à part. Elles reviennent quand tu te reconnectes à ce compte.", true) +
        discret("Tout ajouter à « " + q.nouveau + " »", "toutAjouter") + corps("Les données d'ici partent aussi dans ce compte. À choisir si les deux comptes sont à toi.", true) +
        '<button type="button" class="lien" data-act="annuler">Annuler la connexion</button></div>';
      function suite(p) { e.erreur = ""; p.then(function () { e.message = "C'est fait : tes données sont synchronisées."; afficher(); }, function (x) { e.erreur = x.message; afficher(); }); }
      actions.leSien = function () { suite(C.repartirAvecLeSien()); };
      actions.toutAjouter = function () { suite(C.ajouterAuNouveau()); };
      actions.annuler = function () { C.annulerConnexion(); e.message = ""; afficher(); };
      return page({ titre: "Mon compte", retour: true, corps: h });
    }
    if (C.connecte()) {
      var d = C.derniere(), gros = C.tropGros();
      h += '<div class="carte" style="display:block"><b>Connecté : ' + E(C.identifiant()) + '</b><p class="corps gris petit" style="margin-top:4px">' + (d ? "Dernière synchronisation : " + new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "Pas encore synchronisé.") + "</p></div>";
      h += corps("Tes chantiers, ton profil, ton plan et tes projets sur mesure se retrouvent sur tous les appareils où tu te connectes (l'appli Android et ce site). Les photos restent sur l'appareil où tu les as prises.", true);
      if (e.message) h += '<p class="ok">' + E(e.message) + "</p>"; if (e.erreur) h += '<p class="erreur">' + E(e.erreur) + "</p>";
      if (gros.length) h += encart((gros.length > 1 ? "Ces éléments sont trop gros pour ton compte et restent" : "Cet élément est trop gros pour ton compte et reste") + " dans ce navigateur : " + gros.join(", ") + ". Le reste est bien copié.", "Pas copié", PERSOS[1]);
      h += versionsMisesDeCote(e);
      h += bouton("Synchroniser maintenant", "synchro") + discret("Se déconnecter", "deconnecter") + '<button type="button" class="lien" data-act="supprimer">Supprimer mon compte</button>';
      actions.synchro = function () { e.message = "Synchronisation…"; e.erreur = ""; afficher(); C.synchroniser().then(function (r) { e.message = r ? "À jour : " + accord(r.recus, "élément") + (r.recus > 1 ? " reçus, " : " reçu, ") + accord(r.envoyes, "envoyé") + "." + (r.cote ? " " + accord(r.cote, "version") + (r.cote > 1 ? " mises" : " mise") + " de côté, plus bas." : "") : ""; if (r && r.plein) e.erreur = "La mémoire de ce navigateur est pleine : une partie n'a pas pu être reçue. Libère de la place, puis recommence."; afficher(); }, function (x) { e.message = ""; e.erreur = x.message; afficher(); }); };
      actions.deconnecter = function () { C.deconnecter(); e.message = "Déconnecté. Tes données restent dans ce navigateur."; afficher(); };
      actions.supprimer = function () {
        if (!confirm("Supprimer ton compte ?\n\nLa copie de tes données sur le serveur sera effacée définitivement. Ce qui est dans ce navigateur reste.")) return;
        C.supprimer().then(function () { e.message = "Ton compte est supprimé."; afficher(); }, function (x) { e.erreur = x.message; afficher(); });
      };
      return page({ titre: "Mon compte", retour: true, corps: h });
    }
    h += choix(["Se connecter", "Créer un compte"], e.mode === "connexion" ? "Se connecter" : "Créer un compte", "mode");
    if (e.mode === "oubli") {
      h = corps("Entre l'adresse e-mail de ton compte : tu recevras un lien pour choisir un nouveau mot de passe.") + '<div class="formulaire">' + champ("Adresse e-mail", e.identifiant, "identifiant", 1, "email") + bouton("Recevoir le lien", "oubli") + "</div>" + '<button type="button" class="lien" data-act="mode" data-v="Se connecter">Retour à la connexion</button>';
    } else {
      h += '<form class="formulaire" onsubmit="return false">' + champ("E-mail ou nom d'utilisateur", e.identifiant, "identifiant", 1) + champ("Mot de passe", e.mdp, "mdp", 1, "password", e.mode === "creation");
      if (e.mode === "creation") h += champ("Mot de passe, encore une fois", e.mdp2, "mdp2", 1, "password", true) + corps("Avec un e-mail, tu peux récupérer un mot de passe oublié. Avec un simple nom d'utilisateur (3 à 30 lettres sans accent, chiffres, point, tiret), c'est impossible : note bien ton mot de passe. 8 caractères au moins.", true);
      h += bouton(e.mode === "creation" ? "Créer mon compte" : "Me connecter", "valider") + "</form>";
      if (e.mode === "connexion") h += '<button type="button" class="lien" data-act="mode" data-v="oubli">Mot de passe oublié ?</button>';
    }
    if (e.message) h += '<p class="ok">' + E(e.message) + "</p>"; if (e.erreur) h += '<p class="erreur">' + E(e.erreur) + "</p>";
    h += versionsMisesDeCote(e);
    h += corps("Ce que garde ton compte : ton profil (niveau, logement, outils), tes chantiers (sans les photos), ton plan et tes projets sur mesure. Rien d'autre, et tu peux le supprimer à tout moment.", true);
    actions.mode = function (v) { e.mode = v === "Créer un compte" ? "creation" : v === "oubli" ? "oubli" : "connexion"; e.erreur = ""; e.message = ""; afficher(); };
    actions.identifiant = function (v) { e.identifiant = v; };
    actions.mdp = function (v) { e.mdp = v; };
    actions.mdp2 = function (v) { e.mdp2 = v; };
    actions.valider = function () {
      e.erreur = ""; e.message = "";
      if (!e.identifiant.trim() || !e.mdp) { e.erreur = "Remplis l'identifiant et le mot de passe."; afficher(); return; }
      if (e.mode === "creation" && e.mdp !== e.mdp2) { e.erreur = "Les deux mots de passe ne sont pas les mêmes."; afficher(); return; }
      e.message = e.mode === "creation" ? "Création du compte…" : "Connexion…"; afficher();
      (e.mode === "creation" ? C.inscrire(e.identifiant, e.mdp) : C.connecter(e.identifiant, e.mdp)).then(function (r) {
        e.mdp = e.mdp2 = ""; e.message = r && r.question ? "" : "C'est fait : tes données sont synchronisées."; afficher();
      }, function (x) { e.message = ""; e.erreur = x.message; afficher(); });
    };
    actions.oubli = function () {
      if (e.identifiant.indexOf("@") < 0) { e.erreur = "Entre une adresse e-mail."; afficher(); return; }
      C.oublie(e.identifiant).then(function () { e.message = "Si un compte existe avec cette adresse, un lien vient de partir. Regarde aussi les indésirables."; e.erreur = ""; afficher(); }, function (x) { e.erreur = x.message; afficher(); });
    };
    return page({ titre: "Mon compte", retour: true, corps: h });
  };
  // Le lien « mot de passe oublié » revient ici avec un jeton dans l'adresse.
  var recup = null;
  (function () {
    var h = location.hash, i = h.indexOf("access_token=");
    if (i < 0) return;
    var p = {}; h.slice(h.lastIndexOf("#", i) + 1).split("&").forEach(function (kv) { var a = kv.split("="); p[a[0]] = decoder(a[1] || ""); });
    if (p.type === "recovery") { recup = p; history.replaceState(null, "", location.pathname + "#/mot-de-passe"); }
  })();
  ECRANS["mot-de-passe"] = function () {
    // Le compte du lien est toujours écrit : un lien envoyé par quelqu'un d'autre ouvrirait SON compte ici, et tes données y partiraient.
    var nom = recup && C.nomDuJeton(recup.access_token);
    if (!nom) return page({ titre: "Mot de passe", retour: true, corps: corps("Ce lien a expiré : redemande-le depuis Mon compte.") });
    var e = window.__nmdp || (window.__nmdp = { mdp: "", erreur: "" });
    var h = corps("Compte : " + nom + ". Si ce n'est pas le tien, ferme cette page sans rien enregistrer.") + corps("Choisis ton nouveau mot de passe (8 caractères au moins).") + '<div class="formulaire">' + champ("Nouveau mot de passe", e.mdp, "mdp", 1, "password", true) + bouton("Enregistrer", "ok") + "</div>" + (e.erreur ? '<p class="erreur">' + E(e.erreur) + "</p>" : "");
    actions.mdp = function (v) { e.mdp = v; };
    actions.ok = function () {
      if (e.mdp.length < 8) { e.erreur = "8 caractères au moins."; afficher(); return; }
      C.nouveauMotDePasse(recup.access_token, e.mdp).then(function () {
        var suite = C.ouvrir({ access_token: recup.access_token, refresh_token: recup.refresh_token, expires_in: +recup.expires_in || 3600 });
        recup = null; window.__compte = { mode: "connexion", identifiant: "", mdp: "", mdp2: "", message: "Mot de passe changé" + (C.question() ? "." : " : tu es connecté."), erreur: "" };
        suite.catch(function () { }); aller("compte", true);
      }, function (x) { e.erreur = x.message; afficher(); });
    };
    return page({ titre: "Nouveau mot de passe", corps: h });
  };

  // ------------------------------------------------------------ démarrage
  appliquerApparence();
  var dansUnePage = pageOuverte();
  window.addEventListener("hashchange", function () { if (dansUnePage && !pageOuverte()) C.plusTard(); dansUnePage = pageOuverte(); afficher(); window.scrollTo(0, 0); });
  // Les guides (dans leur cadre) écrivent le plan et les projets directement : on synchronise un peu après.
  // Un autre onglet du site écrit aussi : on affiche ce qu'il a changé ; s'il a changé de compte, on repart de zéro.
  window.addEventListener("storage", function (e) {
    if (e.key === CLES.plan || e.key === CLES.atelier) C.plusTard();
    if (e.key === "aplomb-compte" && e.oldValue && e.newValue && JSON.parse(e.oldValue).id !== JSON.parse(e.newValue).id) location.reload();
    if ((e.key === CLES.chantiers || e.key === CLES.profil) && relire() && !pageOuverte() && !enTrainDEcrire()) afficher();
  });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") C.synchroniser().catch(function () { }); });
  racine.innerHTML = '<div class="page"><div class="entete">' + logo(26) + '</div><p class="gris">Chargement…</p></div>';
  chargerTutos().then(function () {
    var corriges = Corrections.tout(M.chantiers, TUTOS, D, casDuChantier, pourCas);
    if (corriges) { M.chantiers = corriges; sauverChantiers(); }
    afficher();
    C.synchroniser().catch(function () { });
    setInterval(function () { if (document.visibilityState === "visible") C.synchroniser().catch(function () { }); }, 120000);
  }, function () { racine.innerHTML = '<div class="page">' + corps("Les tutoriels n'ont pas pu se charger. Vérifie ta connexion et recharge la page.") + "</div>"; });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(function () { });
})();
