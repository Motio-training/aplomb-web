// Le prix de chaque article à acheter : une estimation (prix-donnees.js, et prix-formats.js pour les panneaux et les barres de l'atelier),
// ou le prix vu en magasin, tapé en touchant le prix. Un prix de magasin sert partout où le même article revient : tutoriels, atelier, chantiers.
// Dans l'appli, il est gardé avec le reste (AplombPrix, Prix.kt) ; sur le site, dans le navigateur. Les mêmes règles sont écrites dans Prix.kt.
"use strict";
(function () {
  var CLE = "aplomb-prix", REGLES = (window.PRIX_FORMATS || []).concat(window.PRIX_ESTIMES || []).map(function (r, i) {
    return { re: new RegExp(r[0]), prix: r[1], dose: r[2], dans: r[3], cle: i < (window.PRIX_FORMATS || []).length ? r[0] : "" };
  });
  function plat(s) { return String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/×/g, "x").replace(/²/g, "2").replace(/³/g, "3").replace(/[\u00a0\u202f]/g, " ").replace(/’/g, "'").replace(/\s+/g, " ").trim(); }
  function E(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function nombre(s) { return parseFloat(s.replace(",", ".")); }

  // ------------------------------------------------------------ combien en acheter
  // « 6 sacs de 35 kg », « 14 m² », « 1 boîte de 50 », « 108 vis de 25 mm et 50 de 35 mm » → le nombre de sacs, de boîtes… à payer.
  // Rend { nb, ouvert (la quantité dépend de chez toi), option (« si besoin ») } ; nb 0 : fourni avec autre chose, ou déjà chez soi.
  var CONTENANT = /^(?:petite?s? )?(boites?|sachets?|sacs?|lots?|paquets?|seaux?|pots?|rouleaux?|cartouches?|bombes?|flacons?|tubes?|bidons?|batons?|bobines?|pelotes?|couronnes?|jeux?|kits?|paires?|plaques?|panneaux?|feuilles?|barres?|longueurs?|lames?|planches?|balles?)(?![a-z])/;
  var UNITES = { kg: "kg", l: "l(?:itres?)?", m3: "m3", m2: "m2", t: "t(?:onnes?)?", m: "m(?:etres?)?" };
  function combien(qte, dans) {
    if (!String(qte == null ? "" : qte).trim()) return { nb: 1, ouvert: !!(dans.m || dans.m2 || dans.m3 || dans.t || dans.kg || dans.n === 1), option: false };
    var q = plat(qte).replace(/\([^)]*\)/g, " ").replace(/\+ ?\d+(?:,\d+)? ?%/g, " ").replace(/ (?:pour|en) \d.*$/, "").replace(/\s+/g, " ").trim().replace(/ x$/, ""), r = { nb: 1, ouvert: false, option: false }, x = 0, u, m;
    if (/^(?:deja |souvent )?fourni|^le tien/.test(q)) return { nb: 0, ouvert: false, option: false };
    r.option = /^(?:si |seulement si|au cas|facultatif|en secours)|, (?:seulement )?(?:si |en secours)/.test(q);
    r.ouvert = Object.keys(dans).length > 0 && /selon|surface|longueur|(?:^|[^a-z])(?:par|chaque) |quelques|cotes|au metre/.test(q);
    if (/^grains? /.test(q)) { r.nb = (q.match(/\d+/g) || []).length || 1; return r; }
    function mesure(t) {   // la quantité écrite dans une unité de la règle : [nombre, unité]
      for (var k in UNITES) if (dans[k]) {
        var re = new RegExp("(\\d+(?:,\\d+)?)(?: a (\\d+(?:,\\d+)?))? ?" + UNITES[k] + "(?![a-z0-9])", "g"), s = 0, a;
        while ((a = re.exec(t))) s += nombre(a[2] || a[1]);
        if (k === "m") { re = /(\d+(?:,\d+)?)(?: a (\d+(?:,\d+)?))? ?cm(?![a-z0-9])/g; if (!s && /^\d+(?:,\d+)? ?cm$/.test(t)) s = nombre(re.exec(t)[1]) / 100; }
        if (s) return [s, k];
      }
      return null;
    }
    var chaque = dans.n === 1 && /de chaque/.test(q) ? 2 : 1, d = /^(\d+)(?: (?:a|ou) (\d+))? (.*)$/.exec(q), c = d && CONTENANT.exec(d[3]);
    if (c) {
      var n = +(d[2] || d[1]), suite = d[3].slice(c[0].length); u = mesure(suite); m = / de (\d+)(?: a (\d+))?(?! ?(?:mm|cm|m|kg|l|g|x|,)(?![a-z]))/.exec(suite);
      if (u) x = n * u[0] / dans[u[1]]; else if (m && dans.n > 1) x = n * +(m[2] || m[1]) / dans.n; else x = n;
      r.nb = Math.ceil(x * chaque - 1e-9); r.ouvert = r.ouvert && /(?:^|[^a-z])par /.test(q); return r;
    }
    u = mesure(q);
    if (u) { x = u[0] / dans[u[1]]; r.nb = dans[u[1]] === 1 && u[1] !== "kg" && u[1] !== "l" ? Math.ceil(x * 10 - 1e-9) / 10 : Math.ceil(x - 1e-9); if (/^m/.test(u[1])) r.ouvert = false; return r; }
    // Des nombres seuls : ni une taille (« de 25 mm », « 50 × 50 »), ni une longueur.
    var re2 = /(\d+(?:,\d+)?)(?: (?:a|ou) (\d+(?:,\d+)?))?/g, a;
    while ((a = re2.exec(q))) {
      var avant = q.slice(0, a.index), apres = q.slice(a.index + a[0].length);
      if (!/(?:^|[^a-z])(?:de|longueur) $|x $/.test(avant) && !/^ ?(?:mm|cm|m|m2|m3|kg|l|g|v|a|%|x)(?![a-z])/.test(apres)) x += nombre(a[2] || a[1]);
    }
    if (!x) { if (dans.m || dans.m2 || dans.m3) r.ouvert = true; return r; }
    r.nb = dans.n ? Math.ceil(x * chaque / dans.n - 1e-9) : 1; return r;
  }

  // ------------------------------------------------------------ les prix vus en magasin
  function lire() { try { return JSON.parse((window.AplombPrix ? AplombPrix.lire() : localStorage.getItem(CLE)) || "{}") || {}; } catch (e) { return {}; } }
  function noter(cle, prix) {
    var o = lire(); if (prix == null) delete o[cle]; else o[cle] = prix;
    try { if (window.AplombPrix) AplombPrix.ecrire(JSON.stringify(o)); else localStorage.setItem(CLE, JSON.stringify(o)); } catch (e) { }
  }

  // Un article et sa quantité, comme ils sont écrits. null : rien à payer (fourni, ou déjà chez soi).
  function de(nom, qte) {
    var p = plat(nom), g = REGLES.filter(function (r) { return r.re.test(p); })[0], cle = g && g.cle || p.replace(/ ?\([^)]*\)/g, "").trim();
    if (g && !g.prix) return null;
    var c = g ? combien(qte, g.dans) : { nb: 1, ouvert: false, option: false }; if (!c.nb) return null;
    var vu = lire()[cle]; vu = typeof vu === "number" && vu >= 0 ? vu : null;
    var prix = vu != null ? vu : g ? g.prix : null;
    return { nom: nom, cle: cle, estime: g ? g.prix : null, vu: vu, prix: prix, dose: g ? g.dose : "tout ce qu'il te faut", nb: c.nb, total: prix == null ? null : Math.round(prix * c.nb * 100) / 100, ouvert: c.ouvert, option: c.option };
  }
  function euros(v) {
    var c = Math.round(v * 100) / 100, t = c >= 20 || c % 1 === 0 ? String(Math.round(c)) : c.toFixed(2).replace(".", ",");
    return t.replace(/\B(?=(\d{3})+$)/g, "\u00a0") + "\u00a0€";
  }
  function exact(v) { return (v % 1 ? v.toFixed(2).replace(".", ",") : String(v)).replace(/\B(?=(\d{3})+(?:,|$))/g, "\u00a0") + "\u00a0€"; }
  // Le total d'une liste : « si besoin » n'est pas compté ; un article qui dépend de chez toi compte pour un.
  function total(l) {
    var r = { total: 0, vus: 0, articles: 0, ouverts: 0, options: 0, sans: 0, choix: 0 }, choix = [];
    l.forEach(function (d) { if (!d) return; r.articles++; if (d.vu != null) r.vus++; if (d.option) { r.options++; return; } if (d.total == null) { r.sans++; return; } if (d.choix) { choix.push(d.total); return; } r.total += d.total; if (d.ouvert) r.ouverts++; });
    if (choix.length) { r.choix = choix.length; r.total += Math.min.apply(null, choix); }   // un seul à acheter : le moins cher
    r.arrondi = r.total < 20 ? Math.round(r.total) : Math.round(r.total / 5) * 5; return r;
  }
  function pluriel(n, mot) { return n + " " + mot + (n > 1 ? "s" : ""); }

  // ------------------------------------------------------------ à l'écran
  // Un prix est un bouton ; il porte le nom et la quantité de son article, et se recalcule seul quand un prix de magasin change.
  function dedans(d) { return d.prix == null ? "<small>prix</small><b>à noter</b>" : "<small>" + (d.vu != null ? "en magasin" : d.option ? "si besoin" : d.choix ? "au choix" : "environ") + "</small><b>" + (d.vu != null ? exact(d.total) : euros(d.total)) + "</b>" + (d.ouvert ? "<small>" + E(d.nb === 1 ? d.dose : String(d.nb).replace(".", ",") + " × " + d.dose).replace(/(\d) (?=[a-zA-Z])/g, "$1\u00a0") + "</small>" : ""); }
  function bouton(nom, qte, choix) {
    var d = de(nom, qte); if (!d) return ""; d.choix = !!choix;
    return '<button type="button" class="prix-article' + (d.vu != null ? " vu" : "") + '" data-prix="' + E(nom) + '" data-qte="' + E(qte == null ? "" : qte) + '"' + (choix ? " data-choix" : "") + ' aria-label="' + E("Prix de « " + nom + " »" + (d.prix == null ? "" : " : " + (d.vu != null ? exact(d.total) : "environ " + euros(d.total))) + ". Toucher pour noter le prix de ton magasin.") + '">' + dedans(d) + "</button>";
  }
  function phrase(l) {
    var t = total(l); if (!t.articles) return "";
    var n = [];
    n.push(t.vus ? t.vus + " prix de ton magasin sur " + t.articles + "." : "Prix estimés, à vérifier en magasin.");
    if (t.ouverts) n.push("Ce qui dépend de ta surface est compté pour une seule unité.");
    if (t.choix) n.push("« Au choix » : un seul suffit, le moins cher est compté.");
    if (t.options) n.push("« Si besoin » n'est pas compté.");
    if (t.sans) n.push(pluriel(t.sans, "article") + " sans prix.");
    return "<b>" + (t.vus && t.vus === t.articles ? "Total : " : t.ouverts ? "Total, au moins : " : "Total estimé : ") + euros(t.arrondi) + "</b><span>" + n.join(" ") + " Touche un prix pour mettre celui de ton magasin.</span>";
  }
  function bloc(l) { var p = phrase(l); return p ? '<div class="prix-total" data-prix-total aria-live="polite">' + p + "</div>" : ""; }
  function duBouton(b) { var d = de(b.getAttribute("data-prix"), b.getAttribute("data-qte")); if (d) d.choix = b.hasAttribute("data-choix"); return d; }
  function actualiser() {
    [].forEach.call(document.querySelectorAll("button[data-prix]"), function (b) {
      var d = duBouton(b); if (!d) return;
      b.classList.toggle("vu", d.vu != null); b.innerHTML = dedans(d);
    });
    [].forEach.call(document.querySelectorAll("[data-prix-total]"), function (t) {
      var zone = t.closest("[data-prix-zone]") || t.parentNode;
      t.innerHTML = phrase([].map.call(zone.querySelectorAll("button[data-prix]"), duBouton));
    });
    quand.forEach(function (f) { f(); });
  }
  var quand = [];

  // Toucher un prix : le prix vu en magasin, pour une unité (un sac, une boîte), et ce que ça donne pour tout.
  var retour = null;
  function fermer() { var f = document.querySelector(".prix-fond"); if (!f) return; f.remove(); if (retour && retour.isConnected) retour.focus(); retour = null; }
  function ouvrir(nom, qte, depuis) {
    var d = de(nom, qte); if (!d) return; fermer(); retour = depuis || null;
    var f = document.createElement("div"), pour = d.dose.replace(/(\d) (?=[a-zA-Z])/g, "$1\u00a0"), plusieurs = d.nb !== 1;
    f.className = "prix-fond"; f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true"); f.setAttribute("aria-labelledby", "prix-titre");
    f.innerHTML = '<form class="prix-carte"><h3 id="prix-titre">' + E(nom) + "</h3><p>" +
      (d.estime != null ? "Prix estimé : environ " + euros(d.estime) + " pour " + E(pour) + "." + (plusieurs ? " Il t'en faut " + String(d.nb).replace(".", ",") + "." : "") : "Pas d'estimation pour cet article.") + "</p>" +
      '<label for="prix-champ">Prix vu en magasin, pour ' + E(pour) + '</label><div class="prix-saisie"><input id="prix-champ" type="text" inputmode="decimal" autocomplete="off" maxlength="9" value="' + (d.vu != null ? String(d.vu).replace(".", ",") : "") + '"><span>€</span></div><p class="prix-calcul" aria-live="polite"></p>' +
      '<div class="prix-boutons"><button type="submit" class="prix-garder">Garder ce prix</button>' + (d.vu != null && d.estime != null ? '<button type="button" data-prix-estime>Revenir au prix estimé</button>' : d.vu != null ? '<button type="button" data-prix-estime>Effacer ce prix</button>' : "") + '<button type="button" data-prix-fermer>Annuler</button></div></form>';
    document.body.appendChild(f);
    var champ = f.querySelector("input"), dit = f.querySelector(".prix-calcul");
    function valeur() { var t = champ.value.replace(/[\s€]/g, "").replace(",", "."); return /^\d+(\.\d{0,2})?$/.test(t) ? parseFloat(t) : null; }
    function suivre() { var v = valeur(); dit.textContent = !champ.value.trim() ? "" : v == null ? "Écris seulement un nombre, par exemple 12,50." : plusieurs ? String(d.nb).replace(".", ",") + " × " + exact(v) + " = " + exact(Math.round(v * d.nb * 100) / 100) : ""; }
    champ.addEventListener("input", suivre); suivre();
    f.addEventListener("click", function (e) { if (e.target === f || e.target.closest("[data-prix-fermer]")) fermer(); else if (e.target.closest("[data-prix-estime]")) { noter(d.cle, null); fermer(); actualiser(); } });
    f.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); fermer(); } });
    f.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); var v = valeur(); if (v == null) { if (!champ.value.trim()) fermer(); else suivre(); return; } noter(d.cle, v); fermer(); actualiser(); });
    champ.focus(); champ.select();
  }
  function styles() {
    if (document.getElementById("prix-styles")) return;
    var s = document.createElement("style"); s.id = "prix-styles";
    s.textContent = "button.prix-article{display:block;flex:none;align-self:flex-start;margin:0 0 0 auto;min-height:44px;min-width:64px;max-width:104px;padding:2px 0 2px 8px;border:0;background:none;color:var(--texte,#222420);font:inherit;text-align:right;line-height:1.25;cursor:pointer}" +
      ".prix-article small{display:block;font-size:12px;font-weight:500;color:var(--texte2,#5E6058)}.prix-article b{display:inline-block;font-size:15px;font-weight:700;white-space:nowrap;border-bottom:2px dotted var(--champ,#C9C7BE)}.prix-article.vu b{border-bottom:2px solid var(--accent,#FFC93C)}.materiel section{min-width:0;flex:1}" +
      ".prix-total,.materiel>.prix-total{display:flex;flex-direction:column;gap:2px;margin:12px 0 4px;padding:12px 14px;border-radius:10px;background:var(--doux,#EDEAE2);color:var(--texte,#222420)}.prix-total b{font-size:18px}.prix-total span{font-size:14px;line-height:1.4;color:var(--texte2,#5E6058)}" +
      ".prix-fond{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;padding:16px;background:rgba(20,21,18,.48)}.prix-carte{width:100%;max-width:460px;max-height:92vh;overflow:auto;padding:18px;border:1px solid var(--trait,#E3E1DA);border-radius:14px;background:var(--surface,#fff);color:var(--texte,#222420)}" +
      ".prix-carte h3{margin:0 0 6px;font-size:18px;line-height:1.3}.prix-carte p{margin:0 0 12px;font-size:15px;line-height:1.45;color:var(--texte2,#5E6058)}.prix-carte label{display:block;margin:0 0 6px;font-size:15px;font-weight:600}.prix-saisie{display:flex;align-items:center;gap:10px;margin:0 0 8px}.prix-saisie input{flex:1;min-width:0;min-height:52px;padding:8px 14px;border:1px solid var(--champ,#C9C7BE);border-radius:10px;background:var(--fond,#F5F3EE);color:inherit;font:inherit;font-size:20px;font-weight:700}.prix-saisie span{font-size:20px;font-weight:700}" +
      ".prix-carte .prix-calcul{min-height:22px;color:var(--texte,#222420);font-weight:600}.prix-boutons{display:flex;flex-direction:column;gap:8px}.prix-boutons button{min-height:48px;padding:10px 14px;border:1px solid var(--trait,#E3E1DA);border-radius:12px;background:none;color:inherit;font:inherit;font-weight:600;cursor:pointer}.prix-boutons .prix-garder{background:var(--accent,#FFC93C);border-color:var(--accent,#FFC93C);color:var(--sur-accent,#222420)}" +
      "@media(max-width:350px){.materiel>div{gap:10px}.materiel img{width:64px;height:48px}}@media(min-height:640px) and (min-width:640px){.prix-fond{align-items:center}}@media print{.prix-fond{display:none}}";
    document.head.appendChild(s);
  }
  // La liste d'un guide : un prix à droite de chaque article, le total dessous.
  function poser(liste) {
    if (!liste || liste.querySelector("button[data-prix]")) return;
    var l = [];
    [].forEach.call(liste.children, function (x) {
      var s = x.querySelector("section"), b = s && s.querySelector("b"), q = s && s.querySelector("i"); if (!b) return;
      var h = bouton(b.textContent.trim(), q ? q.textContent.trim() : "", s.hasAttribute("data-choix")); if (!h) return;
      x.insertAdjacentHTML("beforeend", h); l.push(duBouton(x.lastElementChild));
    });
    liste.setAttribute("data-prix-zone", ""); liste.insertAdjacentHTML("beforeend", bloc(l));
  }
  if (typeof document !== "undefined" && document.addEventListener) {
    styles();
    document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("button[data-prix]"); if (b) { e.preventDefault(); e.stopPropagation(); ouvrir(b.getAttribute("data-prix"), b.getAttribute("data-qte"), b); } }, true);
    window.addEventListener("storage", function (e) { if (e.key === CLE) actualiser(); });
  }
  window.Prix = { de: de, combien: combien, total: total, euros: euros, exact: exact, bouton: bouton, bloc: bloc, poser: poser, actualiser: actualiser, ouvrir: ouvrir, noter: noter, plat: plat, quand: function (f) { quand.push(f); } };
})();
