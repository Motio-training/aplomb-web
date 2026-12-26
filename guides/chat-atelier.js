// Le chat du mode création (atelier.html, projet.html). L'assistant IA viendra plus tard : chaque message est gardé
// avec le projet (pr.discussion), pour qu'il connaisse l'histoire du meuble. En attendant, Nico comprend les demandes
// simples (cotes, matière, fond, pose) et les applique au meuble ; pour le reste, il le dit franchement.
"use strict";
(function () {
  var MATIERES = [
    [/m[ée]lamin[ée].*noir|noir/i, "mela_noir"], [/m[ée]lamin[ée].*ch[êe]ne|d[ée]cor ch[êe]ne/i, "mela_chene"], [/noyer/i, "noyer18"],
    [/ch[êe]ne/i, "chene18"], [/bouleau/i, "bouleau18"], [/contre.?plaqu[ée]|peuplier/i, "cp18"], [/\bpin\b|sapin|bois massif/i, "pin18"],
    [/\bmdf\b|[àa] peindre|peint/i, "mdf18"], [/m[ée]lamin[ée]|blanc/i, "mela18"]
  ];
  // Une longueur dite en mots : « 1,20 m », « 120 cm », « 1200 mm », « 80 de large ». Sans unité, on compte en cm, sauf
  // « 1,20 » (des mètres) et « 1200 » (des mm). Rend des mm.
  function longueur(n, u) { var v = parseFloat(String(n).replace(",", ".")); if (!u) u = v < 5 ? "m" : v >= 400 ? "mm" : "cm"; return u === "m" ? v * 1000 : u === "mm" ? v : v * 10; }
  var COTES = [["L", "larg\\w*|long(?:ueur)?\\b"], ["H", "haut\\w*"], ["P", "prof\\w*"]], NB = "(\\d+(?:[.,]\\d+)?)\\s*(mm|cm|m)?(?![\\w.,]*\\d)";
  // Ce dont une cote peut parler sans que ce soit le meuble entier.
  var PARTIE = /[ée]tag[èe]re|tablette|tiroir|porte|s[ée]paration|montant|plinthe|socle|pied|niche|case|compartiment|trou|poign[ée]e|plateau|traverse|livre|frigo|r[ée]frig|machine|four\b|t[ée]l[ée]|[ée]cran|carton|bo[iî]te|mur\b|plafond|fen[êe]tre|rampant|pente|radiateur|prise|lit\b|canap[ée]/;
  // « plus large de 10 cm », « enlève 5 cm de haut » : une différence, pas une cote.
  var ECART = /\b(plus|moins|trop|ajoute\w*|rajoute\w*|enl[èe]ve\w*|retire\w*|rallonge\w*|raccourci\w*|agrandi\w*|r[ée]dui\w*|augmente\w*|baisse\w*|monte\w*|descend\w*|d[ée]cale\w*|d[ée]place\w*)\b/;
  // Rend { r : les changements sûrs, doutes : les bouts de phrase avec une cote qu'on ne sait pas placer }.
  function analyser(texte) {
    var t = texte.toLowerCase().replace(/’/g, "'"), r = {}, doutes = [];
    // « 120 x 40 x 180 » : largeur × profondeur × hauteur, comme dans l'appli.
    t = t.replace(/(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?/, function (tout, a, ua, b, ub, c, uc) {
      var u = uc || ub || ua || "cm"; r.L = Math.round(longueur(a, ua || u)); r.P = Math.round(longueur(b, ub || u)); r.H = Math.round(longueur(c, uc || u)); return " ";
    });
    // Phrase par phrase : la virgule d'un nombre (1,20) ne coupe pas.
    t.split(/[;!?\n]|,(?!\d)|\.(?!\d)|\bet\b|\bpuis\b|\bavec\b/).forEach(function (bout) {
      if (!/\d/.test(bout)) return;
      var trouve = {};
      COTES.forEach(function (c) {
        var m = bout.match(new RegExp("(?:\\b(?:" + c[1] + "))\\s*(?:de|:|=|à|fait|est de)?\\s*" + NB)) || bout.match(new RegExp(NB + "\\s*(?:de\\s*|en\\s*)?\\b(?:" + c[1] + ")"));
        if (m) trouve[c[0]] = Math.round(longueur(m[1], m[2]));
      });
      var cles = Object.keys(trouve), nombres = bout.match(/\d+(?:[.,]\d+)?/g).length;
      // « une étagère de 80 de large » peut être le meuble lui-même ; « ajoute une étagère à 30 cm de haut » non.
      var meuble = /^\s*(je (veux|voudrais|cherche|fais)|il (me )?faut|fais|une?|mon|le|la|ce)?\s*(une? |mon |le |la |ce )?(meuble|biblioth[èe]que|buffet|[ée]tag[èe]re|table|bureau|banc|placard|armoire|commode)\b/.test(bout) && !/(^|\s)(à|a) \d/.test(bout);
      if (cles.length && !ECART.test(bout) && nombres === cles.length && (meuble || !PARTIE.test(bout))) cles.forEach(function (k) { r[k] = trouve[k]; });
      else if (cles.length || /\d\s*(mm|cm|m)\b/.test(bout)) doutes.push(bout.trim().replace(/\s+/g, " "));
    });
    for (var i = 0; i < MATIERES.length; i++) if (MATIERES[i][0].test(t) && /\b(en|matière|panneau|bois|couleur|finition|plutôt)\b|m[ée]lamin|ch[êe]ne|noyer|bouleau|contre|mdf|peint/.test(t)) { r.mat = MATIERES[i][1]; break; }
    if (/sans fond/.test(t)) r.fond = "aucun"; else if (/avec (un )?fond/.test(t)) r.fond = "hdf";
    if (/suspendu|accroch|fix[ée] au mur|mural/.test(t)) r.pose = "mur"; else if (/au sol|pos[ée] par terre/.test(t)) r.pose = "sol";
    if (/r[ée]glable/.test(t)) r.reglables = !/pas r[ée]glable|non r[ée]glable|fixes?\b/.test(t);
    return { r: r, doutes: doutes };
  }
  function comprendre(texte) { return analyser(texte).r; }
  // Une cote qu'on ne sait pas placer : on redemande, au lieu de changer tout le meuble.
  function redemander(doutes) {
    return doutes.map(function (d) {
      var debut = "« " + d + " » : je n'ai rien changé, je ne suis pas sûr de comprendre. ";
      if (/[ée]tag[èe]re|tablette|tiroir|porte|s[ée]paration|case|compartiment/.test(d)) return debut + "Pour ajouter ou déplacer une étagère, une porte ou un tiroir, passe par « Portes, tiroirs et étagères » : touche une case du dessin. Si tu parles du meuble entier, écris par exemple « le meuble fait 80 cm de haut ».";
      if (ECART.test(d)) return debut + "Donne-moi la cote finale du meuble, par exemple « 120 cm de large ».";
      return debut + "C'est la largeur, la hauteur ou la profondeur du meuble entier ? Écris par exemple « 80 cm de large ».";
    }).join(" ");
  }
  function decrire(r) {
    var A = window.Atelier, d = [];
    if (r.L) d.push("largeur " + A.cm(r.L)); if (r.H) d.push("hauteur " + A.cm(r.H)); if (r.P) d.push("profondeur " + A.cm(r.P));
    if (r.mat) d.push(A.MAT[r.mat].court.toLowerCase());
    if (r.fond) d.push(r.fond === "aucun" ? "sans fond" : "avec un fond");
    if (r.pose) d.push(r.pose === "mur" ? "fixé au mur" : "posé au sol");
    if (r.reglables != null) d.push(r.reglables ? "étagères réglables" : "étagères fixes");
    return d.join(", ");
  }
  // opts : { lire(), ecrire(liste), appliquer(changements) → ce qui a été fait (Atelier.reporter) ou null, suite (ce que cela change), perso }
  window.ChatAtelier = function (bloc, opts) {
    var E = window.Atelier.echapper, perso = opts.perso || "Nico";
    bloc.innerHTML = '<details class="discussion"' + (opts.ouvert ? " open" : "") + '><summary>Parler de mon projet <small>avec ' + perso + '</small></summary>' +
      '<div class="messages" aria-live="polite"></div>' +
      '<form class="ecrire"><input type="text" placeholder="Ex. : 120 cm de large, en chêne, sans fond" aria-label="Ton message"><button type="submit" class="plein">Envoyer</button></form>' +
      '<p class="note">L\'assistant arrive bientôt : il lira cette discussion pour te conseiller et ajuster le meuble. Pour l\'instant, ' + perso + ' comprend les cotes, la matière, le fond et la pose.</p></details>';
    var zone = bloc.querySelector(".messages"), champ = bloc.querySelector("input");
    function afficher() {
      var l = opts.lire() || [];
      zone.innerHTML = l.length ? l.map(function (m) { return '<p class="msg ' + (m.de === "moi" ? "moi" : "lui") + '">' + (m.de === "moi" ? "" : "<b>" + E(perso) + "</b>") + E(m.texte) + "</p>"; }).join("")
        : '<p class="msg lui"><b>' + E(perso) + "</b>Raconte-moi ton meuble : à quoi il sert, où il va, ce que tu veux ranger dedans. Donne-moi tes cotes ou la matière, je les reporte.</p>";
      zone.scrollTop = zone.scrollHeight;
    }
    bloc.querySelector("form").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var t = champ.value.trim(); if (!t) return;
      var l = (opts.lire() || []).slice(), lu = analyser(t), fait = Object.keys(lu.r).length && opts.appliquer(lu.r), doute = redemander(lu.doutes);
      l.push({ de: "moi", texte: t, t: Date.now() });
      l.push({ de: "julien", texte: fait ? "C'est noté : " + decrire(fait) + ". " + (opts.suite || "Le meuble est mis à jour.") + (fait.limites.length ? " Attention, " + fait.limites.join(" ; ") + "." : "") + (doute ? " " + doute : "") : doute ||
        "Je garde ton message pour l'assistant, qui pourra bientôt te répondre. En attendant, tu peux me donner des cotes (« 120 cm de large »), une matière (« en chêne ») ou toucher une pièce du meuble pour la modifier.", t: Date.now() });
      opts.ecrire(l); champ.value = ""; afficher();
    });
    afficher();
  };
  window.ChatAtelier.comprendre = comprendre; window.ChatAtelier.analyser = analyser; window.ChatAtelier.redemander = redemander;
})();
