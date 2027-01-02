// Les feuilles A4 d'un projet de l'atelier : plan de découpe (pour le magasin) et plan de perçage (pour l'établi), une planche par page.
// Dans l'appli, l'impression d'Android (Pdf.kt) ; sur le site, celle du navigateur. Les deux savent aussi enregistrer en PDF.
(function () {
  "use strict";
  var A = window.Atelier, N = window.Notice, E = A.echapper;
  var STYLE = "<style>@page{size:A4 portrait;margin:12mm}html,body{background:#fff!important;color:#16182B!important;color-scheme:light}body{margin:0;padding:0;max-width:none;font-size:12pt}" +
    ".a4{break-after:page;page-break-after:always}.a4:last-child{break-after:auto;page-break-after:auto}" +
    ".a4 .tete{display:flex;justify-content:space-between;gap:8mm;align-items:baseline;border-bottom:.4mm solid #16182B;padding-bottom:2mm;margin:0 0 4mm;font-size:10pt}.a4 .tete b{font-size:14pt}.a4 h2{font-size:14pt;margin:0 0 3mm;padding:0;border:0}.a4 h3{font-size:12pt;margin:5mm 0 2mm}" +
    ".a4 figure{break-inside:avoid;page-break-inside:avoid;margin:0 0 4mm;border:0;padding:0}.a4 figcaption{color:#16182B;font-size:11pt;margin:0 0 2mm}.a4 .plan-percage>svg{background:none;width:100%;max-width:none;height:auto;max-height:175mm;margin:0 auto}.a4 .avec-chants .plan-percage:last-child>svg{max-height:138mm}" +
    ".a4 .chants{display:grid;grid-template-columns:1fr 1fr;gap:3mm 8mm}.a4 .chants .plan-percage{margin:0}.a4 .chants .plan-percage>svg{max-height:34mm}.a4 .legende-trous{display:flex;flex-wrap:wrap;gap:1mm 6mm}.a4 .legende-trous li{font-size:10.5pt}.a4 .legende-trous svg{background:none;width:4.5mm;height:4.5mm;margin:0}.a4 .note{font-size:9.5pt;margin:1.5mm 0;color:#3A3C36}" +
    ".a4 table{width:100%;font-size:10.5pt;border-collapse:collapse}.a4 tr{break-inside:avoid}.a4 .panneau-a4{display:grid;grid-template-columns:auto 1fr;gap:8mm;align-items:start}.a4 .panneaux-a4{display:flex;gap:6mm;align-items:flex-start}.a4 .panneaux-a4 h3{font-size:10.5pt;margin:0 0 2mm;min-height:10mm}.a4 .panneau-a4 svg,.a4 .panneaux-a4 svg{display:block;background:none}.a4 .panneau-a4 ul,.a4 .panneaux-a4 ul{list-style:none;margin:0;padding:0}.a4 .panneau-a4 li,.a4 .panneaux-a4 li{display:grid;grid-template-columns:auto 1fr;gap:1mm 3mm;padding:2mm 0;border-bottom:.2mm solid #BBB;font-size:10.5pt}.a4 .panneau-a4 li::before,.a4 .panneaux-a4 li::before{content:none}.a4 .panneau-a4 li small,.a4 .panneaux-a4 li small{grid-column:2;color:#16182B;font-weight:700;font-size:10.5pt}" +
    ".a4 .pastille{background:#fff;color:#16182B;border:.3mm solid #16182B}.a4 .formes-pieces{grid-template-columns:1fr 1fr}.a4 .forme-piece svg{background:none;max-height:70mm}</style>";
  function tete(pr, quoi) { return '<p class="tete"><b>' + E(pr.nom || "Mon projet") + "</b><span>" + E(quoi) + "</span></p>"; }

  // ------------------------------------------------------------ la découpe : la liste des pièces, puis chaque panneau en grand
  function decoupe(R, pr, image) {
    var h = '<section class="a4">' + tete(pr, "Les pièces à couper") + (image ? '<p style="text-align:center;margin:0"><img alt="" style="max-width:100%;max-height:80mm" src="' + image + '"></p>' : "") + N.tableDebit(R).replace(/<canvas[^>]*><\/canvas>/g, "") + "</section>";
    // Un grand panneau a sa page, ses pièces à côté ; les panneaux étroits se rangent côte à côte, leurs pièces dessous.
    var rang = [], pris = 0;
    function vider() { if (rang.length) h += '<section class="a4">' + tete(pr, "Plan de découpe") + '<div class="panneaux-a4">' + rang.join("") + "</div></section>"; rang = []; pris = 0; }
    (R.plans || []).forEach(function (pl) {
      if (!pl.feuilles) { vider(); h += '<section class="a4">' + tete(pr, "Plan de découpe") + N.planSvg(R, pl) + "</section>"; return; }
      pl.feuilles.forEach(function (f, i) {
        var l = N.piecesDuPanneau(R, f), seul = l.length > 3 || 185 * f.l / f.L > 88, haut = seul ? Math.min(214, 108 * f.L / f.l) : Math.min(185, 88 * f.L / f.l), large = haut * f.l / f.L, place = Math.max(58, large);
        var d = N.dessinFeuille(R, pl, f, i, haut / 0.3 / f.L, true), dessin = d.svg.replace(/ width="\d+"/, ' style="width:' + large.toFixed(1) + 'mm;height:auto"');
        var liste = "<ul>" + l.map(function (x) { return '<li><span class="pastille">' + E(x.rep) + "</span><span>" + E(x.nom) + (x.n > 1 ? " × " + x.n : "") + "</span><small>" + A.fmt(x.w / 10) + " × " + A.fmt(x.h / 10) + " cm</small></li>"; }).join("") + '</ul><p class="note">Trait de scie compté : 4 mm.' + (d.taillees ? " En pointillés, le rectangle à faire scier ; en trait plein, la forme finale." : "") + "</p>";
        if (seul) { vider(); h += '<section class="a4">' + tete(pr, "Plan de découpe") + "<h2>" + E(N.nomPanneau(pl, i)) + '</h2><div class="panneau-a4">' + dessin + "<div>" + liste + "</div></div></section>"; return; }
        if (pris + place > 186) vider();
        pris += place + 6; rang.push('<div style="width:' + place.toFixed(1) + 'mm"><h3>' + E(N.nomPanneau(pl, i)) + "</h3>" + dessin + liste + "</div>");
      });
    });
    vider();
    return STYLE + h;
  }
  // ------------------------------------------------------------ le perçage : une page par planche
  function percage(R, pr) {
    return STYLE + Percage.pieces(R).map(function (v) {
      var q = v.q, boite = document.createElement("div"), faces = "", chants = "";
      boite.innerHTML = Percage.plan(q, R); [].forEach.call(boite.children, function (f) { if (f.classList.contains("chant-perce")) chants += f.outerHTML; else if (f.tagName === "FIGURE") faces += f.outerHTML; });
      return '<section class="a4">' + tete(pr, "Plan de perçage") + '<h2><span class="pastille">' + E(q.rep || "?") + "</span> " + E(q.nom) + (v.n > 1 ? " × " + v.n : "") + ", " + Percage.dimensions(q) + '</h2><p class="note">Distances en millimètres, depuis le coin marqué d\'un point.</p>' + (chants ? '<div class="avec-chants">' + faces + "</div>" : faces) + (chants ? '<div class="chants">' + chants + "</div>" : "") + "</section>";
    }).join("");
  }

  function imprimer(titre, corps) {
    if (window.AplombImpression) { window.AplombImpression.imprimer(titre, corps); return; }
    var vieux = document.getElementById("feuille-a4"); if (vieux) vieux.remove();
    var f = document.createElement("iframe"); f.id = "feuille-a4"; f.title = titre; f.setAttribute("aria-hidden", "true"); f.style.cssText = "position:fixed;right:0;bottom:0;width:210mm;height:297mm;border:0;opacity:0;pointer-events:none;z-index:-1";
    f.addEventListener("load", function () { setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { } }, 250); });
    f.srcdoc = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>' + E(titre) + '</title><link rel="stylesheet" href="guide.css"><link rel="stylesheet" href="atelier.css"></head><body>' + corps + "</body></html>";
    document.body.appendChild(f);
  }
  window.Feuilles = { decoupe: decoupe, percage: percage, imprimer: imprimer };
})();
