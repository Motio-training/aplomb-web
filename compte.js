// Le compte Aplomb sur le site : connexion (e-mail ou nom d'utilisateur), et synchronisation avec les autres appareils.
// Les données restent d'abord sur l'appareil (localStorage) ; le compte en garde une copie pour les autres appareils.
// Éléments synchronisés : « profil », « plan », « chantier:<id> », « projet:<id> » (même format que l'appli Android).
// À chaque synchro : ce qui a changé ailleurs arrive, ce qui a changé ici part ; si les deux ont changé, le plus récent
// gagne et l'autre version est mise de côté (mêmes règles que Synchro.kt dans l'appli). Se déconnecter n'oublie pas où on en était.
"use strict";
(function () {
  var CFG = window.APLOMB_SERVEUR || {}, DOMAINE = "utilisateur.aplomb.invalid";
  var CLE_SESSION = "aplomb-session", CLE_ETAT = "aplomb-synchro";
  // À qui sont les données d'ici ({ id, nom }), quand chaque chose a changé, et les versions mises de côté.
  var CLE_COMPTE = "aplomb-compte", CLE_MODIFS = "aplomb-modifs", CLE_COTE = "aplomb-mis-de-cote";
  function lireJson(cle, defaut) { try { var v = localStorage.getItem(cle); return v ? JSON.parse(v) : defaut; } catch (e) { return defaut; } }
  function ecrireJson(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); return true; } catch (e) { return false; } }

  // Une écriture stable (clés triées) : deux fois le même contenu donne le même texte.
  function stable(v) {
    if (Array.isArray(v)) return "[" + v.map(stable).join(",") + "]";
    if (v && typeof v === "object") return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + stable(v[k]); }).join(",") + "}";
    return JSON.stringify(v === undefined ? null : v);
  }

  // ------------------------------------------------------------ les règles (Synchro.kt)
  function vide(v) { return v == null || v === "" || v === false || v === 0 || (typeof v === "object" && !Object.keys(v).length); }
  // Le contenu écrit pour être comparé : un champ vide ne compte pas, une nouvelle version du site peut donc en ajouter.
  function comparable(v) {
    if (Array.isArray(v)) return "[" + v.map(comparable).join(",") + "]";
    if (v && typeof v === "object") return "{" + Object.keys(v).filter(function (k) { return !vide(v[k]); }).sort().map(function (k) { return JSON.stringify(k) + ":" + comparable(v[k]); }).join(",") + "}";
    return JSON.stringify(v === undefined ? null : v);
  }
  // Un profil vide compte comme absent : il ne remplace rien.
  function contenu(v) { var c = v == null ? null : comparable(v); return c === "{}" ? null : c; }
  // ici, base, la : contenus comparables (null : absent ou supprimé). base : la dernière version commune ; baseMaj null : jamais
  // échangé. changeLe : quand ça a changé ici, à l'heure du serveur (0 : on ne sait pas, le compte passe devant).
  function decider(ici, base, baseMaj, la, laMaj, changeLe) {
    var connu = baseMaj != null;
    if (laMaj != null && ici === la) return { sort: (ici == null && !connu) || (baseMaj === laMaj && ici === base) ? "rien" : "noter" };
    var changeIci = ici !== base && !(ici == null && !connu), changeLa = laMaj != null && (!connu || (la !== base && laMaj >= baseMaj));
    if (changeIci && changeLa && connu && laMaj === baseMaj) return { sort: "envoyer" };
    if (changeIci && changeLa) return { sort: changeLe > laMaj ? "envoyer" : "recevoir", conflit: true };
    if (changeLa) return { sort: "recevoir" };
    return { sort: changeIci || (laMaj == null && ici != null) ? "envoyer" : "rien" };
  }
  // Les champs de la version « la » que celle d'ici ne connaît pas restent, jusque dans les étapes et le matériel.
  function garderInconnus(ici, la, base) {
    if (!la || typeof la !== "object" || !ici || typeof ici !== "object") return ici;
    Object.keys(la).forEach(function (k) { if (!(k in ici) || (base && !(k in base) && vide(ici[k]))) ici[k] = la[k]; });
    [["etapes", "titre"], ["materiel", "nom"]].forEach(function (x) {
      if (!Array.isArray(ici[x[0]])) return;
      var trouver = function (o, nom) { return o && Array.isArray(o[x[0]]) ? o[x[0]].filter(function (y) { return y && y[x[1]] === nom; })[0] : null; };
      ici[x[0]].forEach(function (y) { garderInconnus(y, trouver(la, y[x[1]]), trouver(base, y[x[1]])); });
    });
    return ici;
  }
  // Une empreinte courte : sert à voir qu'un contenu a changé.
  function empreinte(t) {
    var a = 0xdeadbeef, b = 0x41c6ce57;
    for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36) + t.length.toString(36);
  }

  // ------------------------------------------------------------ les versions mises de côté (MisDeCote.kt)
  // Rien n'en part sans que l'utilisateur le demande. Les pages des guides y écrivent aussi (logement.js, atelier.js).
  var misDeCote = {
    liste: function () { var l = lireJson(CLE_COTE, []); return Array.isArray(l) ? l : []; },
    garder: function (cle, nom, raison, texte, illisible) {
      var l = misDeCote.liste();
      if (l.some(function (x) { return x.cle === cle && x.texte === texte; })) return true;
      l.unshift({ id: Date.now().toString(36) + l.length, cle: cle, nom: nom, raison: raison, illisible: !!illisible, quand: Date.now(), texte: texte });
      return ecrireJson(CLE_COTE, l);
    },
    oublier: function (id) { ecrireJson(CLE_COTE, misDeCote.liste().filter(function (x) { return x.id !== id; })); }
  };

  // ------------------------------------------------------------ le serveur
  function actif() { return !!(CFG.url && CFG.cle); }
  function appel(chemin, opts) {
    opts = opts || {};
    var h = { apikey: CFG.cle, "Content-Type": "application/json" };
    if (opts.jeton) h.Authorization = "Bearer " + opts.jeton;
    for (var k in (opts.entetes || {})) h[k] = opts.entetes[k];
    return fetch(CFG.url + chemin, { method: opts.methode || "GET", headers: h, body: opts.corps ? JSON.stringify(opts.corps) : undefined })
      .then(function (r) {
        return r.text().then(function (t) {
          var d = null; try { d = t ? JSON.parse(t) : null; } catch (e) { }
          if (!r.ok) { var err = new Error((d && (d.erreur || d.error_description || d.msg || d.message)) || "Erreur " + r.status); err.statut = r.status; throw err; }
          return d;
        });
      }, function () { throw new Error("Pas de connexion internet."); });
  }
  function emailDe(identifiant) { identifiant = identifiant.trim(); return identifiant.indexOf("@") >= 0 ? identifiant.toLowerCase() : identifiant.toLowerCase() + "@" + DOMAINE; }
  // Ce que dit le jeton : le numéro du compte (sub, il ne change jamais), son adresse, et l'heure du serveur (iat).
  function charge(jeton) { try { return JSON.parse(decodeURIComponent(escape(atob(jeton.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))))) || {}; } catch (e) { return {}; } }
  function garderSession(d) {
    var x = charge(d.access_token), ancienne = lireJson(CLE_SESSION, null);
    var s = { jeton: d.access_token, rafraichir: d.refresh_token, fin: Date.now() + (d.expires_in || 3600) * 1000, email: (d.user && d.user.email) || x.email || (ancienne && ancienne.email) || "",
      // L'écart avec l'horloge du serveur : une horloge mal réglée ne fausse pas « le plus récent ».
      decalage: x.iat ? x.iat * 1000 - Date.now() : 0 };
    ecrireJson(CLE_SESSION, s);
    if (x.sub) ecrireJson(CLE_COMPTE, { id: x.sub, nom: s.email });
    return s;
  }
  function decalage() { var s = session(); return (s && s.decalage) || 0; }
  function proprietaire() {
    var p = lireJson(CLE_COMPTE, null), s = session();
    if (!p && s && charge(s.jeton).sub) { p = { id: charge(s.jeton).sub, nom: s.email }; ecrireJson(CLE_COMPTE, p); }   // connecté avant la 1.24
    return p;
  }
  function nomDe(e) { e = e || ""; return e.slice(-DOMAINE.length - 1) === "@" + DOMAINE ? e.split("@")[0] : e; }
  function session() { return lireJson(CLE_SESSION, null); }
  function jetonValide() {
    var s = session(); if (!s) return Promise.reject(new Error("Pas connecté."));
    if (s.fin - Date.now() > 60000) return Promise.resolve(s.jeton);
    return appel("/auth/v1/token?grant_type=refresh_token", { methode: "POST", corps: { refresh_token: s.rafraichir } })
      .then(function (d) {
        if (!session()) throw new Error("Pas connecté.");   // déconnecté pendant l'attente : la session ne revient pas toute seule
        return garderSession(d).jeton;
      }, function (e) {
        // Un autre onglet a pu renouveler la session pendant ce temps : la sienne est bonne, on la garde.
        var a = session();
        if ((e.statut === 400 || e.statut === 401) && a && a.rafraichir === s.rafraichir) localStorage.removeItem(CLE_SESSION);
        throw e;
      });
  }

  // ------------------------------------------------------------ ce qu'il y a sur cet appareil
  var lecteurs = [];   // le site enregistre ici comment lire et écrire ses données (voir Compte.donnees)
  function local() {
    var r = {};
    lecteurs.forEach(function (l) { var v = l.lire(); for (var k in v) r[k] = v[k]; });
    return r;
  }
  function lecteurDe(cle) { return lecteurs.filter(function (l) { return l.prend(cle); })[0]; }
  // Faux si le navigateur n'a pas pu l'écrire.
  function appliquer(cle, valeur) { var l = lecteurDe(cle); return l ? l.ecrire(cle, valeur) !== false : true; }
  function lireEtat() { var e = lireJson(CLE_ETAT, null) || {}; e.instant = e.instant || {}; e.refus = e.refus || {}; e.derniere = e.derniere || 0; return e; }

  // Retient quand chaque élément a changé ou disparu, même sans compte et sans réseau : c'est ce qui dit, plus tard, laquelle
  // de deux versions est la plus récente. { clé : { h : empreinte (vide : supprimé), t : heure de cet appareil } }
  var arrete = false;   // les données viennent de changer de compte : la page se recharge, elle n'écrit plus rien
  function noter() {
    if (arrete || !lecteurs.length) return;
    reprendrePerdus();
    var modifs = lireJson(CLE_MODIFS, {}), inst = lireEtat().instant, ici = local(), t = Date.now(), change = false;
    function poser(k, h, quand) { modifs[k] = { h: h, t: quand }; change = true; }
    Object.keys(ici).forEach(function (k) {
      var c = comparable(ici[k]), h = empreinte(c), a = modifs[k], s = inst[k];
      if (!a) poser(k, h, !s ? lecteurDe(k).depart(k, ici[k]) : s.v !== undefined && comparable(JSON.parse(s.v)) === c ? s.maj - decalage() : t);
      else if (a.h !== h) poser(k, h, t);
    });
    Object.keys(modifs).forEach(function (k) { if (!(k in ici) && modifs[k].h) poser(k, "", t); });
    Object.keys(inst).forEach(function (k) { if (lecteurDe(k) && !(k in ici) && inst[k].v !== undefined && !modifs[k]) poser(k, "", t); });
    if (change) ecrireJson(CLE_MODIFS, modifs);
  }
  // Ce que le site n'a pas su lire revient de la dernière version synchronisée, gardée ici ; sinon le compte la rendra.
  // Sans cela, une donnée illisible passerait pour supprimée, et serait supprimée partout.
  function reprendrePerdus() {
    var perdus = []; lecteurs.forEach(function (l) { perdus = perdus.concat(l.perdus()); });
    if (!perdus.length) return;
    var etat = lireEtat(), ici = local();
    Object.keys(etat.instant).forEach(function (k) {
      if (k in ici || !perdus.some(function (p) { return k.indexOf(p) === 0; })) return;
      if (etat.instant[k].v !== undefined) appliquer(k, JSON.parse(etat.instant[k].v));
      if (!(k in local())) delete etat.instant[k];
    });
    ecrireJson(CLE_ETAT, etat);
  }

  // ------------------------------------------------------------ la synchro
  var enCours = null, attente = null, ecouteurs = [], pause = null;
  function prevenir(etat) { ecouteurs.forEach(function (f) { try { f(etat); } catch (e) { } }); }
  // Envoie ces lignes et rend celles que le compte refuse (trop grosses) : une seule n'empêche plus les autres de partir.
  function pousser(lignes, jeton) {
    if (!lignes.length) return Promise.resolve([]);
    function moities() {
      var m = Math.ceil(lignes.length / 2);
      return pousser(lignes.slice(0, m), jeton).then(function (a) { return pousser(lignes.slice(m), jeton).then(function (b) { return a.concat(b); }); });
    }
    if (lignes.length > 1 && lignes.reduce(function (n, e) { return n + e.poids; }, 0) > 800000) return moities();
    return appel("/rest/v1/rpc/pousser", { methode: "POST", jeton: jeton, corps: { lignes: lignes.map(function (e) { return { cle: e.cle, valeur: e.valeur, maj: e.maj, vu: e.vu }; }) } })
      .then(function () { return []; }, function (e) {
        if ([400, 413, 422].indexOf(e.statut) < 0) throw e;
        return lignes.length === 1 ? lignes : moities();
      });
  }
  // Le serveur ne rend jamais plus de mille lignes d'un coup, et ne dit pas qu'il en reste : on demande la suite tant que la page
  // est pleine (toutesLesPages, Synchro.kt).
  var PAR_PAGE = 500;
  function lignesDuCompte(champs, jeton, apres, tout) {
    tout = tout || [];
    return appel("/rest/v1/donnees?select=" + champs + "&order=cle&limit=" + PAR_PAGE + (apres == null ? "" : "&cle=gt." + encodeURIComponent(apres)), { jeton: jeton }).then(function (l) {
      var fin = l && l.length ? l[l.length - 1].cle : null;
      if (fin == null || fin === apres) return tout;
      tout = tout.concat(l);
      return l.length < PAR_PAGE ? tout : lignesDuCompte(champs, jeton, fin, tout);
    });
  }
  function synchroniser() {
    noter();
    if (arrete || !actif() || !session()) return Promise.resolve(null);
    if (enCours) return enCours;
    prevenir({ enCours: true });
    var refaire = false;
    enCours = jetonValide().then(function (jeton) {
      function toujoursLa() { var s = session(); return !arrete && s && charge(s.jeton).sub === charge(jeton).sub; }
      return lignesDuCompte("cle,valeur,maj", jeton).then(function (lignes) {
        if (!toujoursLa()) return null;   // déconnecté pendant l'attente
        noter();
        var etat = lireEtat(), inst = etat.instant, refus = etat.refus, modifs = lireJson(CLE_MODIFS, {}), dec = decalage();
        var distant = {}; (lignes || []).forEach(function (l) { distant[l.cle] = l; });
        var ici = local(), cles = {}, envoi = [], recus = 0, cote = 0, plein = false;
        Object.keys(ici).concat(Object.keys(distant), Object.keys(inst)).forEach(function (k) { if (lecteurDe(k)) cles[k] = 1; });
        // Faux : pas la place de garder la version perdante, on ne touche donc à rien.
        function deCote(k, v, raison) {
          if (v == null || comparable(v) === "{}") return true;
          if (!misDeCote.garder(k, lecteurDe(k).nom(k, v), raison, JSON.stringify(v))) { plein = true; return false; }
          cote++; return true;
        }
        Object.keys(cles).forEach(function (k) {
          var l = ici[k], s = inst[k], d = distant[k], lecteur = lecteurDe(k);
          var base = s && s.v !== undefined ? JSON.parse(s.v) : null, la = d && d.valeur != null ? lecteur.normaliser(k, d.valeur) : null;
          var quand = modifs[k] && modifs[k].t ? modifs[k].t + dec : 0;
          // Le profil et le plan, la première fois : ceux du compte passent devant (s'il en a), ceux d'ici sont mis de côté.
          if (!s && (k === "profil" || k === "plan")) quand = contenu(la) ? 0 : Infinity;
          var x = decider(contenu(l), contenu(base), s ? s.maj : null, contenu(la), d ? d.maj : null, quand);
          function retenir() {
            var apres = local()[k];
            // La base est ce que le compte contient : si le site a complété la version reçue, il la renverra complète.
            inst[k] = { v: apres === undefined ? undefined : stable(la && comparable(apres) !== comparable(la) ? la : apres), maj: d.maj };
            if (apres !== undefined && la && comparable(apres) !== comparable(la)) refaire = true;
            modifs[k] = { h: apres === undefined ? "" : empreinte(comparable(apres)), t: d.maj - dec };
          }
          if (x.sort === "noter") retenir();
          else if (x.sort === "recevoir") {
            if (pause && pause(k)) return;   // la page ouverte écraserait ce qui arrive : à la fermeture
            if (x.conflit && !deCote(k, l, la == null ? "Supprimée depuis un autre appareil" : "Modifiée aussi sur un autre appareil, plus récemment")) return;
            if (!appliquer(k, d.valeur)) { plein = true; return; }
            recus++; retenir();
          } else if (x.sort === "envoyer") {
            var h = l == null ? "" : empreinte(comparable(l));
            if (l != null && refus[k] && refus[k].h === h) return;   // déjà refusé tel quel
            delete refus[k];
            if (x.conflit && !deCote(k, la, "Version de l'autre appareil, plus ancienne que la tienne")) return;
            var v = l == null ? null : JSON.parse(stable(l));
            if (v && (k === "profil" || k.indexOf("chantier:") === 0)) garderInconnus(v, d && d.valeur, base);
            // vu : la version du compte qu'on remplace. Le serveur n'écrit que si le compte en est encore là (serveur/schema.sql).
            envoi.push({ vu: d ? d.maj : null, cle: k, valeur: v, maj: Math.max(Date.now() + dec, d ? d.maj + 1 : 0), v: l == null ? undefined : stable(l), h: h, nom: lecteur.nom(k, l), poids: v ? JSON.stringify(v).length : 4 });
          }
        });
        function garder() { ecrireJson(CLE_ETAT, etat); ecrireJson(CLE_MODIFS, modifs); }
        garder();
        function fini() {
          Object.keys(refus).forEach(function (k) { if (!(k in ici)) delete refus[k]; });
          etat.derniere = Date.now(); garder();
          return { recus: recus, envoyes: envoi.filter(function (e) { return !refus[e.cle]; }).length, cote: cote, plein: plein, quand: etat.derniere };
        }
        if (!envoi.length) return fini();
        return pousser(envoi, jeton).then(function (refusees) {
          return lignesDuCompte("cle,maj", jeton).then(function (l) {
            if (!toujoursLa()) return null;
            var vues = {}; (l || []).forEach(function (x) { vues[x.cle] = x.maj; });
            modifs = lireJson(CLE_MODIFS, modifs);   // une modification faite pendant l'envoi a pu être notée
            envoi.forEach(function (e) {
              if (refusees.indexOf(e) >= 0) refus[e.cle] = { h: e.h, nom: e.nom };
              // Un autre appareil a écrit entre-temps : le serveur a gardé le sien, on compare à nouveau au prochain passage.
              else if (vues[e.cle] !== e.maj) refaire = true;
              else inst[e.cle] = { v: e.v, maj: e.maj };
            });
            return fini();
          });
        });
      });
    }).then(function (r) { enCours = null; prevenir({ fini: r }); if (refaire) plusTard(); return r; }, function (e) { enCours = null; prevenir({ erreur: e.message }); throw e; });
    return enCours;
  }

  // ------------------------------------------------------------ un autre compte sur le même navigateur (Tiroirs.kt)
  // Chaque compte a ses données. Celles du compte qui s'en va restent ici, rangées à son nom, et reviennent avec lui.
  var question = null, enAttente = null;
  // La session vient de s'ouvrir. Rend { question: true } s'il faut d'abord demander quoi faire des données d'ici.
  function ouvrir(d) {
    var p = proprietaire(), x = charge(d.access_token);
    if (!p || !x.sub || p.id === x.sub) { garderSession(d); return synchroniser(); }   // le même compte reprend où il en était
    enAttente = d;
    var contenu = lecteurs.map(function (l) { return l.resume(); }).filter(Boolean).join(", ");
    if (!contenu) return repartirAvecLeSien();
    question = { ancien: nomDe(p.nom), nouveau: nomDe((d.user && d.user.email) || x.email), contenu: contenu };
    return Promise.resolve({ question: true });
  }
  function ajouterAuNouveau() {
    var d = enAttente; if (!d) return Promise.resolve(null);
    question = enAttente = null; localStorage.removeItem(CLE_ETAT); garderSession(d);
    return synchroniser();
  }
  function repartirAvecLeSien() {
    var d = enAttente; if (!d) return Promise.resolve(null);
    question = enAttente = null; noter();
    if (!changerDeTiroir(proprietaire().id, charge(d.access_token).sub)) return Promise.reject(new Error("Il n'y a plus assez de place dans ce navigateur pour ranger les données de l'autre compte. Rien n'a changé."));
    arrete = true; garderSession(d);
    location.reload();
    return new Promise(function () { });
  }
  function annulerConnexion() { if (enAttente) fermerSession(enAttente.access_token); question = enAttente = null; }
  // Tout ce qui est à un compte change de nom ; les réglages de l'appareil restent. Si la place manque, tout revient comme avant.
  function changerDeTiroir(de, vers) {
    var faits = [], RESTE = [CLE_SESSION, CLE_COMPTE, "aplomb-apparence", "aplomb-illustrations"];
    function renommer(a, b) {
      var v = localStorage.getItem(a); localStorage.removeItem(a);
      try { localStorage.setItem(b, v); } catch (e) { localStorage.setItem(a, v); throw e; }
      faits.push([a, b]);
    }
    var cles = Object.keys(localStorage), tiroir = "tiroir:" + vers + ":";
    try {
      cles.filter(function (k) { return k.indexOf("aplomb-") === 0 && RESTE.indexOf(k) < 0; }).forEach(function (k) { renommer(k, "tiroir:" + de + ":" + k); });
      cles.filter(function (k) { return k.indexOf(tiroir) === 0; }).forEach(function (k) { renommer(k, k.slice(tiroir.length)); });
      return true;
    } catch (e) {
      faits.reverse().forEach(function (f) { var v = localStorage.getItem(f[1]); localStorage.removeItem(f[1]); localStorage.setItem(f[0], v); });
      return false;
    }
  }
  // « local » : ce navigateur seulement. Sans cela, Supabase déconnecte tous les appareils du compte.
  function fermerSession(jeton) { appel("/auth/v1/logout?scope=local", { methode: "POST", jeton: jeton }).catch(function () { }); }
  // Après une modification : synchro quelques secondes plus tard (plusieurs changements partent ensemble).
  var note = null;
  function plusTard() {
    clearTimeout(note); note = setTimeout(noter, 800);
    if (!actif() || !session()) return;
    clearTimeout(attente); attente = setTimeout(function () { synchroniser().catch(function () { }); }, 4000);
  }

  window.Compte = {
    actif: actif, session: session, stable: stable, comparable: comparable, decider: decider, garderInconnus: garderInconnus, misDeCote: misDeCote,
    connecte: function () { return !!session(); },
    identifiant: function () { var s = session(); if (!s || !s.email) return ""; return nomDe(s.email); },
    avecEmail: function () { var s = session(); return !!(s && s.email && !s.email.endsWith("@" + DOMAINE)); },
    derniere: function () { return lireJson(CLE_ETAT, { derniere: 0 }).derniere; },
    // Les éléments trop gros pour le compte, par leur nom : ils restent dans ce navigateur.
    tropGros: function () { var r = lireEtat().refus; return Object.keys(r).map(function (k) { return r[k].nom; }); },
    // Un autre compte que celui de ces données vient de se connecter : { ancien, nouveau, contenu }, jusqu'à la réponse.
    question: function () { return question; }, ajouterAuNouveau: ajouterAuNouveau, repartirAvecLeSien: repartirAvecLeSien, annulerConnexion: annulerConnexion,
    // f(clé) : vrai tant qu'une page ouverte réécrira cet élément. Il arrivera quand elle sera fermée.
    pendant: function (f) { pause = f; },
    // Le site déclare ses données : lire() → {clé: valeur}, prend(clé), ecrire(clé, valeur ou null) → faux si pas la place,
    // normaliser(clé, valeur), nom(clé, valeur), depart(clé, valeur) → date au plus tôt, resume() → « 2 chantiers », perdus() → [début de clé].
    donnees: function (lecteur) { lecteurs.push(lecteur); },
    ecouter: function (f) { ecouteurs.push(f); },
    inscrire: function (identifiant, motDePasse) {
      return appel("/functions/v1/compte", { methode: "POST", corps: { action: "inscription", identifiant: identifiant, motDePasse: motDePasse } })
        .then(function () { return window.Compte.connecter(identifiant, motDePasse); });
    },
    connecter: function (identifiant, motDePasse) {
      return appel("/auth/v1/token?grant_type=password", { methode: "POST", corps: { email: emailDe(identifiant), password: motDePasse } })
        .then(ouvrir,
          function (e) { if (e.statut === 400) throw new Error("Identifiant ou mot de passe incorrect."); throw e; });
    },
    deconnecter: function () {
      var s = session();
      proprietaire(); noter();
      if (s) fermerSession(s.jeton);
      localStorage.removeItem(CLE_SESSION);   // l'état de la synchro reste : on reprendra où on en était
    },
    oublie: function (email) {
      return appel("/auth/v1/recover?redirect_to=" + encodeURIComponent(location.origin + location.pathname + "#/mot-de-passe"), { methode: "POST", corps: { email: email.trim().toLowerCase() } });
    },
    // Le lien reçu par e-mail ramène sur le site avec un jeton : on choisit le nouveau mot de passe.
    nouveauMotDePasse: function (jeton, motDePasse) { return appel("/auth/v1/user", { methode: "PUT", jeton: jeton, corps: { password: motDePasse } }); },
    ouvrir: ouvrir,
    // À quel compte est ce jeton : la page du nouveau mot de passe le dit, pour qu'on ne change pas celui d'un autre sans le voir.
    nomDuJeton: function (jeton) { return nomDe(charge(jeton).email); },
    supprimer: function () {
      return jetonValide().then(function (j) { return appel("/functions/v1/compte", { methode: "POST", jeton: j, corps: { action: "supprimer" } }); })
        .then(function () { [CLE_SESSION, CLE_ETAT, CLE_MODIFS, CLE_COMPTE].forEach(function (k) { localStorage.removeItem(k); }); });
    },
    synchroniser: synchroniser, plusTard: plusTard, noter: noter
  };
})();
