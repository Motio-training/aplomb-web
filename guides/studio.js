// Le nouvel atelier : le meuble en 3D au centre de la page du projet, et trois façons de s'en servir.
//   Concevoir : tirer une cote au doigt, toucher une pièce, changer la matière, écarter les pièces.
//   Tester    : charger les étagères, voir ce qui plie, renforcer en un geste (mecanique.js).
//   Construire : le film du montage, pièce par pièce (montage.js).
// projet.js garde le projet, l'annulation et l'enregistrement ; ce fichier ne fait que montrer et demander.
// Sans WebGL, la page garde le dessin au trait et tout le reste marche.
"use strict";
(function () {
  var MOTEUR = ["3d/moteur/three.js", "3d/moteur/aplomb3d.js", "3d/moteur/modeles.js", "3d/moteur/meubles.js", "3d/moteur/rebonds.js", "3d/moteur/piece.js", "3d/mobilier.js", "3d/moteur/atelier3d.js", "3d/moteur/studio3d.js", "3d/biblio/biblio.js", "3d/moteur/univers.js", "3d/moteur/decor.js"];
  function charger(fin) {
    var i = 0;
    (function suite() {
      if (i === MOTEUR.length) return fin(true);
      var s = document.createElement("script"); s.src = MOTEUR[i++]; s.onload = suite; s.onerror = function () { fin(false); }; document.head.appendChild(s);
    })();
  }
  function calme() { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }

  // Le bloc du haut, posé par projet.js dans sa page.
  function html(general, etapes) {
    function b(id, ic, nom, plus) { return '<button type="button" id="' + id + '"' + (plus || "") + '><i class="' + ic + '"></i><span>' + nom + "</span></button>"; }
    return '<div class="studio" id="studio"><div class="scene" id="scene"><canvas id="vue"></canvas><canvas id="vue3d" hidden></canvas><svg id="traits" aria-hidden="true"></svg><div id="poignees"></div><div id="notesFilm" aria-hidden="true"></div><div id="marques"></div><svg id="croquis" aria-hidden="true"></svg>' +
      '<div class="scene-haut">' + (general ? "<span></span>" : '<div class="outils-scene">' + b("sAnnuler", "pic-annuler", "Annuler", " disabled") + b("sRefaire", "pic-refaire", "Refaire", " disabled") + "</div>") +
      '<div class="outils-scene droite">' + (general ? "" : b("sStylo", "pic-crayon", "Annoter", ' aria-pressed="false" hidden')) + (etapes ? b("sTester", "pic-verifier", "Tester", ' aria-pressed="false" hidden') : "") + b("sDecor", "pic-maison", "Décor", ' aria-pressed="false" hidden') + b("sPortes", "ic-porte", "Ouvrir", ' aria-pressed="false" hidden') + b("sPlein", "ic-plein", "Agrandir", " hidden") + "</div></div>" +
      '<p class="scene-mot" id="mot" role="status"></p><div class="film-vite" id="filmVite" hidden><i class="pic-suivant"></i><i class="pic-suivant"></i><span>Accéléré</span></div>' +
      '<div class="scene-bas"><div class="scene-piece" id="chip" hidden></div><div id="barreScene"></div></div></div>' +
      (etapes ? etapes + "</div>" : '<div class="onglets-atelier" role="tablist" aria-label="L\'atelier">' + [["concevoir", general ? "Voir" : "Concevoir"], ["tester", "Tester"], ["construire", "Construire"]].map(function (o, i) {
        return '<button type="button" role="tab" id="onglet-' + o[0] + '" data-atelier="' + o[0] + '" aria-controls="partie-' + o[0] + '" aria-selected="' + (i ? "false" : "true") + '"' + (i ? ' tabindex="-1"' : "") + ">" + o[1] + "</button>";
      }).join("") + "</div></div>");
  }

  // o : { general, lire() -> { pr, R }, notes() -> les notes et croquis du projet, noter(note) -> la note gardée, changerNote(id, valeurs), choisir(cle), essai(fn), valider(), abandon(), changer(fn), annuler(), refaire(), deplacer(sorte, id, valeur), montre(mode) }
  function creer(o) {
    var A = Atelier, E = A.echapper, S = null, mode = "concevoir", choisie = null, eclat = 0, film = null, t = 0, joue = false, vitesse = 1, charge = { type: null, kg: {} }, prete = false, decor = false, ouvertes = false;
    function $(id) { return document.getElementById(id); }
    var studio = $("studio"), scene = $("scene"), toile = $("vue3d"), poignees = $("poignees"), traits = $("traits"), barre = $("barreScene"), chip = $("chip"), mot = $("mot");
    function pr() { return o.lire().pr; }
    function R() { return o.lire().R; }

    // ---------------------------------------------------------- les trois onglets
    var onglets = [].slice.call(studio.querySelectorAll("[data-atelier]"));
    // Avec les quatre étapes : « Équiper » est la même image que « Ajuster », avec les portes, les tiroirs et l'assemblage dessous.
    var etapes = !!studio.querySelector(".parcours"), groupe = "concevoir";
    function aller(m, sansSuite) {
      if (m === "dessiner") { o.dessiner(); return; }
      if (etapes) { groupe = m === "tester" ? (groupe === "construire" ? "concevoir" : groupe) : m; if (m === "equiper") m = "concevoir"; $("partie-concevoir").dataset.groupe = groupe; }
      if (stylo) finStylo(); if (compare) finCompare(true); if (m !== "concevoir" && montre) { montre = null; dessinerCroquis(); }
      mode = m;
      onglets.forEach(function (b) { var oui = b.dataset.atelier === (etapes ? groupe : m); b.setAttribute("aria-selected", oui); b.tabIndex = oui ? 0 : -1; });
      ["concevoir", "tester", "construire"].forEach(function (x) { $("partie-" + x).hidden = x !== m; });
      studio.dataset.mode = m; scene.classList.toggle("piece-choisie", !chip.hidden && m === "concevoir"); arreter(); marges();
      if (S) {
        S.finTest(); if (m !== "construire") { if (film) { film = null; $("filmVite").hidden = true; S.film(null); S.debut(); } S.eclate(m === "concevoir" ? eclat : 0); }
        S.isoler(-1); if (m !== "concevoir") poserDecor(false); if (m !== "tester") S.essayer(null);
        if (m !== "construire") { notes.innerHTML = ""; notesVues = ""; }
      }
      o.choisir(null); outilsDuMode(); o.montre(m);
      if (m === "tester") tester(); else if (m === "construire") construire(!sansSuite);
      dessinerCotes();
    }
    onglets.forEach(function (b, i) {
      b.addEventListener("click", function () { aller(b.dataset.atelier); });
      b.addEventListener("keydown", function (e) { var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { var n = onglets[(i + d + onglets.length) % onglets.length]; n.focus(); if (n.dataset.atelier !== "dessiner") aller(n.dataset.atelier); } });
    });

    // ---------------------------------------------------------- les boutons sur l'image
    function outilsDuMode() {
      if (!S) return;
      if ($("sStylo")) $("sStylo").hidden = mode !== "concevoir";
      if ($("sTester")) { $("sTester").hidden = mode === "construire"; $("sTester").setAttribute("aria-pressed", mode === "tester"); }
      $("sDecor").hidden = mode !== "concevoir" || R().gen === "plateau"; $("sPortes").hidden = mode === "construire" || !S.aDesPortes(); $("sPlein").hidden = false;
      if (mode === "concevoir" && stylo) barreStylo();
      else if (mode === "concevoir" && compare) barreCompare();
      else if (mode === "concevoir") {
        barre.innerHTML = (montre ? '<div class="outils-stylo"><span class="legende-croquis">' + E(montre.texte || "Ton croquis") + '</span><button type="button" id="sMasquer">' + (masque ? "Afficher" : "Masquer") + '</button><button type="button" id="sReprendre">Reprendre</button><button type="button" id="sFinCroquis" aria-label="Fermer le croquis"><i class="pic-fermer"></i></button></div>' : "") + '<label class="glissiere"><span>Assemblé</span><input type="range" id="sEclat" min="0" max="100" value="' + Math.round(eclat * 100) + '" aria-label="Écarter les pièces"><span>Éclaté</span></label>';
        $("sEclat").addEventListener("input", function () { eclat = this.value / 100; if (decor) poserDecor(false); S.eclate(eclat); marges(); S.cadrer({ doux: false }); dessinerCotes(); });
        if (montre) {
          $("sMasquer").addEventListener("click", function () { masque = !masque; outilsDuMode(); dessinerCroquis(); });
          $("sReprendre").addEventListener("click", function () { ouvrirStylo(montre); });
          $("sFinCroquis").addEventListener("click", function () { montre = null; masque = false; outilsDuMode(); dessinerCroquis(); });
        }
      } else if (mode === "tester") barre.innerHTML = '<p class="scene-legende" id="legende"></p>';
      else barre.innerHTML = '<div class="lecteur"><button type="button" id="fAvant" aria-label="Étape précédente"><i class="pic-retour"></i></button><button type="button" id="fJoue" class="plein" aria-label="Lire le montage"><i class="ic-lecture"></i></button>' +
        '<button type="button" id="fApres" aria-label="Étape suivante"><i class="pic-suivant"></i></button><span class="piste"><input type="range" id="fTemps" min="0" max="1000" value="0" aria-label="Moment du montage"><span id="fMarques" aria-hidden="true"></span></span>' +
        '<button type="button" id="fVite" aria-label="Vitesse normale">1×</button></div>';
    }
    function poserDecor(oui) { decor = oui; $("sDecor").setAttribute("aria-pressed", oui); scene.classList.toggle("avec-decor", oui); if (S) { S.decor(oui ? "auto" : null); if (!oui && scene.dataset.recul) S.cadrer(); } scene.dataset.recul = oui ? "1" : ""; }
    $("sDecor").addEventListener("click", function () {
      if (!decor && eclat) { eclat = 0; if ($("sEclat")) $("sEclat").value = 0; S.eclate(0); }
      poserDecor(!decor); if (decor) S.cadrer({ marges: { haut: 0.14, bas: 0.16, cote: 0.03 } }); dessinerCotes();
    });
    function portes(oui) { ouvertes = oui; var b = $("sPortes"); b.setAttribute("aria-pressed", oui); b.querySelector("span").textContent = oui ? "Fermer" : "Ouvrir"; S.ouvre(oui); }
    $("sPortes").addEventListener("click", function () { portes(!ouvertes); });
    if ($("sTester")) $("sTester").addEventListener("click", function () { aller(mode === "tester" ? groupe : "tester"); });
    if ($("sStylo")) $("sStylo").addEventListener("click", function () { if (stylo) { finStylo(); outilsDuMode(); } else ouvrirStylo(); });
    if ($("sAnnuler")) { $("sAnnuler").addEventListener("click", function () { o.annuler(); }); $("sRefaire").addEventListener("click", function () { o.refaire(); }); }
    // Plein écran : la page reste dessous, le bouton Retour du téléphone en sort.
    function plein(oui) {
      studio.classList.toggle("plein-ecran", oui); document.documentElement.classList.toggle("avec-studio", oui);
      $("sPlein").querySelector("span").textContent = oui ? "Réduire" : "Agrandir"; $("sPlein").querySelector("i").className = oui ? "ic-reduire" : "ic-plein";
      if (S) { marges(); S.taille(); if (mode === "construire") S.instant(t, true); else S.cadrer({ doux: false }); }
    }
    $("sPlein").addEventListener("click", function () { plein(!studio.classList.contains("plein-ecran")); });

    // ---------------------------------------------------------- la pièce touchée
    function choisir(cle) {
      choisie = cle; var i = -1, l = R() ? R().pieces : [];
      if (cle) l.forEach(function (q, k) { if (q.cle === cle) i = k; });
      if (S && !film) S.choisir(i);
      chip.hidden = i < 0; scene.classList.toggle("piece-choisie", i >= 0 && mode === "concevoir"); if (i < 0) { chip.innerHTML = ""; if (S && S.isole() >= 0) S.isoler(-1); dessinerCotes(); return; }
      var q = l[i], c = A.cotes(q), M = A.MAT[q.mat], isole = S && S.isole() === i, sesNotes = o.general ? [] : o.notes().filter(function (n) { return n.cle === cle; });
      chip.innerHTML = '<div>' + (q.rep ? '<span class="pastille">' + E(q.rep) + "</span> " : "") + "<b>" + E(q.nom) + "</b><small>" + (M.type === "barre" ? A.cm(c[0]) : A.fmt(c[0] / 10) + " × " + A.fmt(c[1] / 10) + " cm") + ", " + E(M.court) + "</small></div>" + sesNotes.slice(0, 2).map(function (n) { return '<p class="chip-note"><i class="pic-signet"></i> ' + E(n.texte) + "</p>"; }).join("") +
        '<div class="chip-boutons">' + (mode === "concevoir" && !o.general ? '<button type="button" data-x="note">Note</button>' : "") + (mode === "concevoir" && S ? '<button type="button" data-x="isoler" aria-pressed="' + !!isole + '">' + (isole ? "Tout voir" : "Isoler") + "</button>" : "") +
        (mode === "concevoir" && !o.general ? '<button type="button" class="plein" data-x="modifier">Modifier</button>' : "") + '<button type="button" data-x="fermer" aria-label="Fermer"><i class="pic-fermer"></i></button></div>';
      chip.querySelectorAll("[data-x]").forEach(function (b) {
        b.addEventListener("click", function () {
          var x = b.dataset.x;
          if (x === "isoler") { S.isoler(S.isole() === i ? -1 : i); choisir(cle); }
          else if (x === "fermer") o.choisir(null);
          else if (x === "note") ecrire("Note sur : " + q.nom, "Elle reste avec le projet, et revient dans le film à l'étape de cette pièce.", function (texte) { if (!texte) return; if (o.noter({ cle: q.cle, nom: q.nom, rep: q.rep || "", texte: texte })) dire("Note gardée."); });
          else { plein(false); var p = $("piece"); if (p.firstChild) p.scrollIntoView({ block: "center", behavior: calme() ? "auto" : "smooth" }); }
        });
      });
      dessinerCotes();
    }

    // ---------------------------------------------------------- les cotes à tirer au doigt
    var AXES = { meuble: { L: 0, P: 1, H: 2 }, dessin: { L: 0, P: 1, H: 2 }, plateau: { L: 0, P: 1 }, table: { L: 0, P: 1, H: 2 }, abri: { L: 0, P: 1, H: 2 }, bac: { L: 0, l: 1, H: 2 }, carport: { L: 0, l: 1, H: 2 }, poulailler: {} };
    var tire = null, listeCotes = [];
    function champ(k) { return A.CHAMPS[pr().gen].filter(function (f) { return f.k === k; })[0]; }
    // Où passe chaque trait de cote : au sol devant, sur le côté, et le long de l'arête qui ne cache rien.
    function segments() {
      var r = R(), g = pr().gen, ax = AXES[g] || {}, cam = S.M.camera(), l = [];
      var b = A.boiteEnglobante(r.pieces.filter(function (q) { return !/^(Porte|Façade|Poignée|Abattant|Plot|Fond$)/.test(q.nom); })), D = Math.max(b[1][0] - b[0][0], b[1][1] - b[0][1], b[1][2] - b[0][2]) * 0.055;
      var x = Math.cos(cam.az) > 0 ? 1 : 0, y = Math.sin(cam.az) < 0 ? 0 : 1, sx = x ? 1 : -1, sy = y ? 1 : -1, z = b[0][2];
      Object.keys(ax).forEach(function (k) {
        var a, c;
        if (ax[k] === 0) { a = [b[0][0], b[y][1] + sy * D, z]; c = [b[1][0], b[y][1] + sy * D, z]; }
        else if (ax[k] === 1) { a = [b[x][0] + sx * D, b[0][1], z]; c = [b[x][0] + sx * D, b[1][1], z]; }
        else { a = [b[1 - x][0] - sx * D, b[y][1], z]; c = [b[1 - x][0] - sx * D, b[y][1], z + (g === "meuble" || g === "dessin" || g === "table" || g === "bac" ? b[1][2] - z : pr().params.H)]; }
        l.push({ k: k, axe: ax[k], a: a, c: c, v: pr().params[k], f: champ(k) });
      });
      // L'étagère ou la séparation choisie se déplace elle aussi au doigt.
      var q = choisie && r.pieces.filter(function (p) { return p.cle === choisie; })[0], m = q && g === "meuble" && /^(etagere|separation):([^.|#]+)/.exec(q.uid || "");
      var de = q && g === "dessin" && o.trait ? o.trait(q) : null; if (de) m = [0, de.sorte === "t" ? "etagere" : "separation", q.cle];
      if (m) {
        var c1 = A.boiteEnglobante([q]), t0 = m[1] === "etagere";
        var bx = b[1 - x][0] - sx * D; l = [];
        l.push(t0 ? { k: "piece", sorte: "t", id: m[2], axe: 2, a: [bx, b[y][1], b[0][2]], c: [bx, b[y][1], c1[1][2]], v: c1[1][2] - b[0][2] } : { k: "piece", sorte: "m", id: m[2], axe: 0, a: [b[0][0], b[y][1] + sy * D, z], c: [(c1[0][0] + c1[1][0]) / 2, b[y][1] + sy * D, z], v: (c1[0][0] + c1[1][0]) / 2 - b[0][0] });
      }
      else if (q) l = [];   // une pièce choisie : les cotes du meuble laissent la place à sa fiche
      return l;
    }
    // Le meuble tient entre les boutons du haut et la barre du bas, avec la place de ses cotes.
    function marges() { if (!S) return; var h = scene.clientHeight || 480, c = mode === "concevoir" && !o.general && eclat < 0.01 && !decor; S.marges = { haut: 74 / h, bas: (c ? 104 : mode === "tester" ? barre.offsetHeight + 20 : 100) / h, cote: c ? 0.16 : 0.03 }; }
    function visibles() { return !!S && prete && mode === "concevoir" && !o.general && eclat < 0.01 && S.isole() < 0 && !decor && !ouvertes && !stylo && !compare; }
    function dessinerCotes() {
      dessinerMarques();
      if (!visibles() || !R().pieces.length) { traits.innerHTML = ""; poignees.innerHTML = ""; listeCotes = []; return; }
      listeCotes = segments(); if (!listeCotes.length) { traits.innerHTML = ""; poignees.innerHTML = ""; return; }
      var cles = listeCotes.map(function (s) { return s.k + s.axe; }).join();
      if (poignees.dataset.cles !== cles || !poignees.firstChild) {
        poignees.dataset.cles = cles;
        poignees.innerHTML = listeCotes.map(function (s) { var h = s.axe === 2; return '<button type="button" class="poignee' + (s.k === "piece" ? " piece" : "") + '" data-k="' + s.k + '"><i class="pic-fleche-' + (h ? "bas" : "gauche") + '"></i><b></b><i class="pic-fleche-' + (h ? "haut" : "droite") + '"></i></button>'; }).join("");
        poignees.querySelectorAll("button").forEach(brancher);
      }
      placerCotes();
    }
    // Appelée après chaque image : les étiquettes collent au meuble pendant qu'on le tourne.
    function placerCotes() {
      if (!listeCotes.length || !S) return;
      var W = scene.clientWidth, H = scene.clientHeight, h = "", poses = [], bouge = S.M.camera(), cote = (Math.cos(bouge.az) > 0) + "" + (Math.sin(bouge.az) < 0);
      if (placerCotes.cote !== cote) { placerCotes.cote = cote; listeCotes = segments(); }
      listeCotes.forEach(function (s) {
        var p = S.projeter(s.a), q = S.projeter(s.c), b = poignees.querySelector('[data-k="' + s.k + '"]'); s.p = p; s.q = q; if (!b) return;
        if (!isFinite(p.x + p.y + q.x + q.y)) return;   // l'image n'a pas encore sa taille
        var dx = q.x - p.x, dy = q.y - p.y, n = Math.hypot(dx, dy) || 1, ux = -dy / n * 5, uy = dx / n * 5, actif = tire && tire.k === s.k ? ' class="actif"' : "";
        h += "<g" + actif + '><line x1="' + p.x + '" y1="' + p.y + '" x2="' + q.x + '" y2="' + q.y + '"/><line x1="' + (p.x - ux) + '" y1="' + (p.y - uy) + '" x2="' + (p.x + ux) + '" y2="' + (p.y + uy) + '"/><line x1="' + (q.x - ux) + '" y1="' + (q.y - uy) + '" x2="' + (q.x + ux) + '" y2="' + (q.y + uy) + '"/></g>';
        var f = s.k === "piece" ? { nom: s.sorte === "t" ? "Dessus de l'étagère" : "Milieu de la séparation" } : s.f, texte = A.cm(s.v), haut = $("scene").querySelector(".scene-haut").offsetHeight + 12;
        if (tire && tire.k === s.k && tire.borne) texte = tire.borne;
        b.querySelector("b").textContent = texte; b.setAttribute("aria-label", f.nom + " : " + A.cm(s.v) + ". Glisse pour changer, touche pour taper la cote.");
        var bw = b.offsetWidth / 2, bh = b.offsetHeight / 2, x = p.x + dx * 0.5, y = p.y + dy * 0.5;
        // L'étiquette se pose du côté extérieur de son trait : sous les cotes du sol, à côté de la hauteur.
        if (s.axe === 2) x += (x > W / 2 ? 1 : -1) * (bw + 6); else { y += 16; x += (x > W / 2 ? 1 : -1) * 10; }
        poses.push({ b: b, bw: bw, bh: bh, x: x, y: y, sol: s.k !== "piece" && s.axe !== 2, bas: haut + bh });
      });
      // Deux étiquettes du sol qui se touchent s'écartent l'une de l'autre.
      var sol = poses.filter(function (q) { return q.sol; });
      if (sol.length === 2 && Math.abs(sol[0].y - sol[1].y) < 36) {
        sol.sort(function (a, c) { return a.x - c.x; }); var manque = sol[0].bw + sol[1].bw + 6 - (sol[1].x - sol[0].x);
        if (manque > 0) { sol[0].x -= manque / 2; sol[1].x += manque / 2; }
      }
      poses.forEach(function (q) { q.b.style.left = Math.max(q.bw + 4, Math.min(W - q.bw - 4, q.x)) + "px"; q.b.style.top = Math.max(q.bas, Math.min(H - q.bh - (chip.hidden ? 58 : chip.offsetHeight + 8), q.y)) + "px"; });
      traits.setAttribute("viewBox", "0 0 " + W + " " + H); traits.innerHTML = h;
    }
    function brancher(b) {
      var k = b.dataset.k;
      b.addEventListener("pointerdown", function (e) {
        if (tire || e.button) return; var s = listeCotes.filter(function (x) { return x.k === k; })[0]; if (!s) return;
        try { b.setPointerCapture(e.pointerId); } catch (x) { }
        // Combien de points d'écran pour un millimètre, dans le sens du trait ; un trait vu de bout garde un pas raisonnable.
        var lg = Math.hypot(s.c[0] - s.a[0], s.c[1] - s.a[1], s.c[2] - s.a[2]) || 1, dx = (s.q.x - s.p.x) / lg, dy = (s.q.y - s.p.y) / lg, n = Math.hypot(dx, dy), min = 0.09;
        if (n < min) { dx = n > 1e-4 ? dx / n * min : 0; dy = n > 1e-4 ? dy / n * min : -min; n = min; }
        tire = { k: k, s: s, id: e.pointerId, x: e.clientX, y: e.clientY, dx: dx / (n * n), dy: dy / (n * n), v0: s.v, bouge: false }; e.preventDefault();
      });
      b.addEventListener("pointermove", function (e) {
        if (!tire || tire.id !== e.pointerId || tire.k !== k) return;
        var mx = e.clientX - tire.x, my = e.clientY - tire.y; if (!tire.bouge && Math.hypot(mx, my) < 6) return;
        // La cote part du milieu du meuble pour le doigt, du bord pour la main : on compte le double d'un demi-meuble sur la largeur tirée par son milieu.
        tire.v = Math.round((tire.v0 + mx * tire.dx + my * tire.dy) / 5) * 5; tire.bouge = true; b.classList.add("actif");
        if (!tire.image) tire.image = requestAnimationFrame(appliquerTire);
      });
      function fin(annule) {
        return function (e) {
          if (!tire || tire.id !== e.pointerId || tire.k !== k) return;
          var x = tire; if (x.image) { cancelAnimationFrame(x.image); x.image = 0; if (!annule && x.bouge) appliquerTire(); }
          tire = null; b.classList.remove("actif");
          if (annule) { if (x.bouge) o.abandon(); } else if (x.bouge) o.valider(); else taper(x.s);
          mot.textContent = "";
        };
      }
      b.addEventListener("pointerup", fin(false)); b.addEventListener("pointercancel", fin(true));
      b.addEventListener("click", function (e) { if (e.detail === 0) taper(listeCotes.filter(function (x) { return x.k === k; })[0]); });   // clavier
    }
    function appliquerTire() {
      if (!tire) return; tire.image = 0; var s = tire.s, v = tire.v, f = s.f;
      if (f) { var w = Math.max(f.min, Math.min(f.max, v)); tire.borne = v > f.max ? "Maximum " + A.cm(f.max) : v < f.min ? "Minimum " + A.cm(f.min) : ""; o.essai(function (p) { p.params[s.k] = w; }); }
      else o.essai(function () { o.deplacer(s.sorte, s.id, v); });
      dessinerCotes();
    }
    // Toucher une cote sans la tirer : la taper, avec un pas de 1 cm en moins ou en plus.
    function taper(s) {
      if (!s) return; var nom = s.f ? s.f.nom : s.sorte === "t" ? "Dessus de l'étagère, depuis le bas" : "Milieu de la séparation, depuis la gauche", v = Math.round(s.v) / 10;
      var d = document.createElement("div"); d.className = "saisie-cote"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", nom);
      d.innerHTML = "<b>" + E(nom) + (s.f ? "<small>de " + A.fmt(s.f.min / 10) + " à " + A.cm(s.f.max) + "</small>" : "") + '</b><div><button type="button" data-p="-1" aria-label="Un centimètre de moins">−</button><input type="number" inputmode="decimal" step="0.5" value="' + v + '" aria-label="' + E(nom) + ' en centimètres"><span>cm</span><button type="button" data-p="1" aria-label="Un centimètre de plus">+</button></div><div><button type="button" data-non>Annuler</button><button type="button" class="plein" data-ok>Valider</button></div>';
      if (scene.querySelector(".saisie-cote")) scene.querySelector(".saisie-cote").remove();
      scene.appendChild(d); var c = d.querySelector("input"); c.focus(); c.select();
      function ok() { var x = parseFloat(String(c.value).replace(",", ".")); d.remove(); if (isNaN(x)) return; x = Math.round(x * 10); if (s.f) { var dit = A.limite(s.f, x); x = Math.max(s.f.min, Math.min(s.f.max, x)); o.changer(function (p) { p.params[s.k] = x; }); if (dit) dire(dit.charAt(0).toUpperCase() + dit.slice(1) + "."); } else o.changer(function () { o.deplacer(s.sorte, s.id, x); }); if (S) S.cadrer(); }
      d.querySelectorAll("[data-p]").forEach(function (b) { b.addEventListener("click", function () { c.value = Math.round((parseFloat(String(c.value).replace(",", ".")) || 0) * 10 + b.dataset.p * 10) / 10; }); });
      d.querySelector("[data-ok]").addEventListener("click", ok); d.querySelector("[data-non]").addEventListener("click", function () { d.remove(); });
      c.addEventListener("keydown", function (e) { if (e.key === "Enter") ok(); else if (e.key === "Escape") { e.stopPropagation(); d.remove(); } });
    }
    var finMot = 0;
    function dire(x) { mot.textContent = x; clearTimeout(finMot); finMot = setTimeout(function () { mot.textContent = ""; }, 4200); }

    // ---------------------------------------------------------- notes, croquis au stylo, comparaison de deux versions
    // Une petite fenêtre pour écrire quelques mots, posée sur l'image.
    function ecrire(titre, aide, fin, avant) {
      var d = document.createElement("div"); d.className = "saisie-cote saisie-note"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", titre);
      d.innerHTML = "<b>" + E(titre) + (aide ? "<small>" + E(aide) + "</small>" : "") + '</b><textarea rows="3" maxlength="280" aria-label="' + E(titre) + '"></textarea><div><button type="button" data-non>Annuler</button><button type="button" class="plein" data-ok>Garder</button></div>';
      if (scene.querySelector(".saisie-cote")) scene.querySelector(".saisie-cote").remove();
      scene.appendChild(d); var c = d.querySelector("textarea"); c.value = avant || ""; c.focus();
      d.querySelector("[data-ok]").addEventListener("click", function () { var x = c.value.trim(); d.remove(); fin(x); });
      d.querySelector("[data-non]").addEventListener("click", function () { d.remove(); });
      c.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); d.remove(); } });
    }
    // Un signet sur chaque pièce qui porte une note : le toucher ouvre la pièce et sa note.
    var marques = $("marques"), listeMarques = [], marquesVues = "";
    function dessinerMarques() {
      var l = [], vus = {};
      if (S && prete && mode === "concevoir" && !o.general && !stylo && !compare) o.notes().forEach(function (n) {
        if (!n.cle) return; if (vus[n.cle]) { vus[n.cle].n++; return; }
        var i = -1; R().pieces.forEach(function (q, k) { if (i < 0 && q.cle === n.cle) i = k; });
        if (i >= 0) l.push(vus[n.cle] = { cle: n.cle, i: i, n: 1, nom: n.nom });
      });
      listeMarques = l; var sig = l.map(function (m) { return m.cle + ":" + m.n; }).join();
      if (sig !== marquesVues) {
        marquesVues = sig;
        marques.innerHTML = l.map(function (m) { return '<button type="button" class="marque" aria-label="' + E((m.n > 1 ? m.n + " notes sur : " : "Note sur : ") + m.nom) + '"><i class="pic-signet"></i>' + (m.n > 1 ? "<b>" + m.n + "</b>" : "") + "</button>"; }).join("");
        [].forEach.call(marques.children, function (b, k) { b.addEventListener("click", function () { o.choisir(listeMarques[k].cle); }); });
      }
      placerMarques();
    }
    function placerMarques() {
      if (!listeMarques.length || !S) return;
      listeMarques.forEach(function (m, k) {
        var b = marques.children[k], p = S.centre(m.i), vu = !!p && p.vu && isFinite(p.x + p.y) && (S.isole() < 0 || S.isole() === m.i); if (!b) return;
        b.hidden = !vu; if (vu) { b.style.left = r1(p.x) + "px"; b.style.top = r1(p.y) + "px"; }
      });
    }
    // « Annoter » : on entoure, on flèche, on barre au doigt sur l'image. Ça ne change jamais le meuble : pour ça, il y a l'étape Dessiner.
    // Chaque trait est rangé dans la scène, accroché à la pièce qu'il touche : il la suit si elle bouge ou change de taille.
    var croquis = $("croquis"), stylo = null, montre = null, masque = false, croquisVu = null, ENCRES = ["#F0A800", "#D03A26", "#222420"];
    function pieceDe(cle) { var l = R().pieces; for (var i = 0; i < l.length; i++) if (l[i].cle === cle) return i; return -1; }
    // Les points d'un trait, là où sa pièce se trouve maintenant ; perdu : la pièce n'existe plus.
    function placer(t) {
      if (!t.q) return { m: t.m, perdu: false }; var i = pieceDe(t.q); if (i < 0) return { m: t.m, perdu: true };
      var b = A.boiteEnglobante([R().pieces[i]]), v = S.decale(i), m = [];
      for (var k = 0; k < t.m.length; k++) {
        var x = k % 3, a0 = t.b[0][x], a1 = t.b[1][x], b0 = b[0][x], b1 = b[1][x], p = t.m[k];
        m.push((p <= a0 ? b0 + p - a0 : p >= a1 ? b1 + p - a1 : b0 + (p - a0) * (b1 - b0) / (a1 - a0)) + v[x]);
      }
      return { m: m, perdu: false };
    }
    function aLEcran(t) { var q = placer(t), l = []; for (var i = 0; i + 2 < q.m.length; i += 3) { var p = S.projeter([q.m[i], q.m[i + 1], q.m[i + 2]]); l.push([p.x, p.y]); } l.perdu = q.perdu; return l; }
    function dessinerCroquis() {
      var tr = stylo ? stylo.traits : montre && !masque ? montre.traits : null, h = "";
      if (tr && S) tr.forEach(function (t) {
        var l = aLEcran(t); h += '<polyline points="' + l.map(function (p) { return r1(p[0]) + "," + r1(p[1]); }).join(" ") + '" stroke="' + ENCRES[t.c] + '"' + (l.perdu ? ' stroke-dasharray="2 9" opacity=".6"' : "") + "/>";
      });
      croquis.setAttribute("viewBox", "0 0 " + (scene.clientWidth || 1) + " " + (scene.clientHeight || 1));
      if (h !== croquisVu) { croquisVu = h; croquis.innerHTML = h; }
    }
    function noteAvant() { stylo.avant.push(stylo.traits.slice()); if (stylo.avant.length > 60) stylo.avant.shift(); stylo.apres = []; stylo.change = true; }
    function ecran(e) { var r = scene.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function pres(p, a, b) { var x = b[0] - a[0], y = b[1] - a[1], n = x * x + y * y, k = n ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / n)) : 0; return Math.hypot(p[0] - a[0] - k * x, p[1] - a[1] - k * y); }
    // La gomme enlève le trait entier le plus proche du doigt.
    function gommer(p) {
      var bon = -1, d0 = 18; stylo.traits.forEach(function (t, i) { var l = aLEcran(t); for (var k = 0; k + 1 < l.length; k++) { var d = pres(p, l[k], l[k + 1]); if (d < d0) { d0 = d; bon = i; } } });
      if (bon < 0) return; if (!stylo.trait.fait) { noteAvant(); stylo.trait.fait = true; }
      stylo.traits = stylo.traits.filter(function (t, i) { return i !== bon; }); croquisVu = null; dessinerCroquis();
    }
    croquis.addEventListener("pointerdown", function (e) {
      if (!stylo || e.button || stylo.trait) return; var p = ecran(e); if (!stylo.gomme && stylo.traits.length >= 30) { dire("Trente traits, c'est le maximum : efface ou garde ce croquis."); return; }
      try { croquis.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault();
      if (stylo.gomme) { stylo.trait = { id: e.pointerId, gomme: true }; gommer(p); return; }
      var el = document.createElementNS("http://www.w3.org/2000/svg", "polyline"); el.setAttribute("stroke", ENCRES[stylo.c]); croquis.appendChild(el);
      stylo.trait = { id: e.pointerId, p: [p[0], p[1]], el: el };
    });
    croquis.addEventListener("pointermove", function (e) {
      var t = stylo && stylo.trait; if (!t || t.id !== e.pointerId) return; var p = ecran(e); if (t.gomme) { gommer(p); return; } var n = t.p.length;
      if (Math.hypot(p[0] - t.p[n - 2], p[1] - t.p[n - 1]) < 3) return; t.p.push(p[0], p[1]); t.el.setAttribute("points", t.p.join(" "));
    });
    function finTrait(e) {
      var t = stylo && stylo.trait; if (!t || t.id !== e.pointerId) return; stylo.trait = null;
      if (t.gomme) { barreStylo(); return; }
      if (t.p.length < 4) { t.el.remove(); return; }   // un simple toucher ne laisse rien
      // La pièce visée : sous le milieu d'un trait qui entoure, sinon sous la pointe, sinon sous le départ.
      var xs = t.p.filter(function (v, k) { return k % 2 === 0; }), ys = t.p.filter(function (v, k) { return k % 2; }), f = xs.length - 1;
      var mil = [(Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2], ferme = Math.hypot(xs[0] - xs[f], ys[0] - ys[f]) < 40;
      var vise = null; (ferme ? [mil, [xs[0], ys[0]]] : [[xs[f], ys[f]], mil, [xs[0], ys[0]]]).forEach(function (p) { if (!vise) vise = S.sous(p[0], p[1]); });
      var pas = Math.max(1, Math.ceil(xs.length / 140)), m = [], v = vise ? S.decale(vise.i) : [0, 0, 0], k;
      function poser(x, y) { var q = S.deprojeter(x, y, vise && vise.p); m.push(Math.round(q[0] - v[0]), Math.round(q[1] - v[1]), Math.round(q[2] - v[2])); }
      for (k = 0; k < xs.length; k += pas) poser(xs[k], ys[k]); poser(xs[f], ys[f]);
      var tr = { c: stylo.c, m: m }; if (vise) { var pc = R().pieces[vise.i]; tr.q = pc.cle; tr.b = A.boiteEnglobante([pc]); }
      noteAvant(); stylo.traits = stylo.traits.concat([tr]); croquisVu = null; dessinerCroquis(); barreStylo();
    }
    croquis.addEventListener("pointerup", finTrait); croquis.addEventListener("pointercancel", finTrait);
    function barreStylo() {
      var rien = stylo.traits.length ? "" : " disabled";
      function pic(cle, p, nom, plus, muet) { return '<button type="button" class="outil-stylo" data-s="' + cle + '"' + (plus || "") + (muet ? ' aria-label="' + nom + '"' : "") + '><i class="' + p + '"></i>' + (muet ? "" : "<span>" + nom + "</span>") + "</button>"; }
      barre.innerHTML = '<div class="outils-stylo annoter"><span class="encres" role="group" aria-label="Couleur du trait">' + ENCRES.map(function (c, k) { return '<button type="button" class="encre" data-c="' + k + '" aria-pressed="' + (!stylo.gomme && stylo.c === k) + '" aria-label="' + ["Jaune", "Rouge", "Noir"][k] + '" style="--encre:' + c + '"></button>'; }).join("") + "</span>" +
        pic("gomme", "pic-gomme", "Gomme", ' aria-pressed="' + stylo.gomme + '"' + rien) + pic("annuler", "pic-annuler", "Annuler le dernier geste", stylo.avant.length ? "" : " disabled", true) + pic("refaire", "pic-refaire", "Refaire", stylo.apres.length ? "" : " disabled", true) +
        '<div class="rang-stylo"><button type="button" data-s="vider"' + rien + '>Tout effacer</button><button type="button" data-s="fermer">Fermer</button><button type="button" class="plein" data-s="garder"' + (stylo.traits.length && stylo.change ? "" : " disabled") + '>Garder</button></div></div>';
      barre.querySelectorAll("[data-c]").forEach(function (b) { b.addEventListener("click", function () { stylo.c = +b.dataset.c; stylo.gomme = false; barreStylo(); }); });
      barre.querySelectorAll("[data-s]").forEach(function (b) { b.addEventListener("click", function () {
        var x = b.dataset.s;
        if (x === "gomme") { stylo.gomme = !stylo.gomme; if (stylo.gomme) dire("Touche un trait pour l'enlever."); barreStylo(); }
        else if (x === "annuler" || x === "refaire") { var de = stylo[x === "annuler" ? "avant" : "apres"], vers = stylo[x === "annuler" ? "apres" : "avant"]; vers.push(stylo.traits); stylo.traits = de.pop(); stylo.change = true; croquisVu = null; dessinerCroquis(); barreStylo(); }
        else if (x === "vider") { noteAvant(); stylo.traits = []; stylo.gomme = false; croquisVu = null; dessinerCroquis(); barreStylo(); }
        else if (x === "fermer") {
          if (!stylo.change || !stylo.traits.length) { finStylo(true); outilsDuMode(); return; }
          A.dialogue("Garder ce croquis ?", "Tes traits ne sont pas encore gardés avec le projet.", [{ texte: "Garder", action: garderCroquis }, { texte: "Jeter mes traits", style: "danger", action: function () { finStylo(true); outilsDuMode(); } }, { texte: "Continuer à dessiner", style: "leger" }]);
        } else garderCroquis();
      }); });
    }
    function rangerCroquis(texte) {   // une note neuve, ou celle qu'on était en train de reprendre
      var c = S.M.camera(), v = { texte: texte, vue: { az: c.az, el: c.el, d: c.d, cible: c.cible.slice() }, traits: stylo.traits }; stylo.change = false;
      return stylo.reprise ? o.changerNote(stylo.reprise.id, v) : o.noter(v);
    }
    function garderCroquis() {
      ecrire("Un mot sur ce croquis", "Facultatif. Le croquis reste avec le projet.", function (texte) {
        var n = rangerCroquis(texte); finStylo(true); if (n) { montre = n; masque = false; dire("Croquis gardé avec le projet, dans tes notes."); } outilsDuMode(); dessinerCroquis();
      }, stylo.reprise ? stylo.reprise.texte : "");
    }
    // n : un croquis déjà gardé, à reprendre.
    function ouvrirStylo(n) {
      if (!S || !prete) return; o.choisir(null); montre = null; stylo = { c: 0, traits: n ? n.traits.slice() : [], trait: null, gomme: false, avant: [], apres: [], change: false, reprise: n || null };
      scene.classList.add("au-stylo"); $("sStylo").setAttribute("aria-pressed", true); croquisVu = null; dessinerCroquis(); outilsDuMode(); dessinerCotes();
      dire(n ? "Ajoute des traits, ou enlève-les avec la gomme." : "Annote ton meuble sans modifier sa forme.");
    }
    // sansGarder : la personne a choisi. Sinon (elle change d'étape), les traits en cours partent dans les notes au lieu de se perdre.
    function finStylo(sansGarder) {
      if (!sansGarder && stylo && stylo.change && stylo.traits.length && rangerCroquis(stylo.reprise ? stylo.reprise.texte : "")) dire("Ton croquis est gardé dans tes notes.");
      stylo = null; scene.classList.remove("au-stylo"); if ($("sStylo")) $("sStylo").setAttribute("aria-pressed", false); croquisVu = null; dessinerCroquis(); dessinerCotes();
    }
    // Deux versions du projet sous le même angle : on passe de l'une à l'autre d'un toucher.
    var compare = null;
    function barreCompare() {
      barre.innerHTML = '<div class="comparaison" role="group" aria-label="Comparer deux versions"><button type="button" data-v="avant" aria-pressed="' + compare.avant + '">' + E(compare.nom) + '</button><button type="button" data-v="apres" aria-pressed="' + !compare.avant + '">Maintenant</button><button type="button" data-v="fin" aria-label="Fermer la comparaison"><i class="pic-fermer"></i></button></div>';
      barre.querySelectorAll("[data-v]").forEach(function (b) { b.addEventListener("click", function () {
        var v = b.dataset.v; if (v === "fin") { finCompare(); return; }
        compare.avant = v === "avant"; var c = S.M.camera(); S.modele(compare.avant ? compare.R : R()); S.M.aller(c); barreCompare();
      }); });
    }
    function finCompare(sansImage) {
      if (!compare) return; compare = null; if (S) { S.modele(R()); S.eclate(mode === "concevoir" ? eclat : 0); }
      if (!sansImage) { outilsDuMode(); dessinerCotes(); if (S) S.cadrer(); }
    }

    // ---------------------------------------------------------- tester : est-ce que ça rentre ?
    // L'objet à ranger (un objet courant, des cotes tapées ou un fichier 3D), essayé dans chaque emplacement du meuble.
    var objet = null, lieu = -1, saisie = null, tape = ["", "", ""];
    function meubleARanger() { var g = pr().gen; return g === "meuble" || g === "dessin" || g === "table"; }
    // Largeur, profondeur, hauteur de l'objet posé debout, en millimètres. Un fichier : son axe « haut » se choisit.
    function cotesObjet() { if (!objet.cotes) return objet.d; var k = objet.k, c = objet.cotes, h = objet.haut; return [c[(h + 1) % 3] * k, c[(h + 2) % 3] * k, c[h] * k]; }
    function rangement() { return Mecanique.ranger(Mecanique.places(R()), cotesObjet(), !!objet.couche); }
    function choisirLieu(r) {
      var k = -1; r.forEach(function (x, i) { if (k < 0 && x.ok && isFinite(x.p.H)) k = i; });
      if (k < 0) r.forEach(function (x, i) { if (k < 0 && x.ok) k = i; });
      // Rien ne va : l'emplacement du meuble où il manque le moins, plutôt que le dessus.
      var dedans = r.some(function (x) { return isFinite(x.p.H); });
      if (k < 0) r.forEach(function (x, i) { if (dedans && !isFinite(x.p.H)) return; if (k < 0 || x.manque.mm < r[k].manque.mm) k = i; });
      return k;
    }
    function montrerObjet() {
      if (!S) return; if (!objet || mode !== "tester" || !meubleARanger()) { S.essayer(null); return; }
      var r = rangement(); if (!r.length) { S.essayer(null); return; } if (!r[lieu]) lieu = choisirLieu(r);
      var x = r[lieu], p = x.p, d = x.d, base = objet.t ? [(objet.haut + 1) % 3, (objet.haut + 2) % 3, objet.haut] : null;
      var recul = x.ok ? Math.min(12, Math.max(0, p.P - d[1])) : 0, le = Math.max(0, (p.L - d[0]) / 2);   // dans l'aile d'un L, on entre par le côté
      S.essayer({ d: d, tourne: p.tourne || 0, pos: p.tourne ? [p.tourne > 0 ? p.x0 + recul : p.x1 - recul - d[1], p.y0 + le, p.z] : [p.x0 + Math.max(0, (p.L - d[0]) / 2), p.y0 + (x.ok ? Math.min(12, Math.max(0, p.P - d[1])) : 0), p.z], sorte: objet.cle, couche: x.couche, ok: x.ok, piece: p.tiroir ? p.piece : null,
        t: objet.t || null, boite: objet.boite, k: objet.k, sens: base ? [base[x.sens[0]], base[x.sens[1]], base[x.sens[2]]] : null });
      if (isFinite(p.H) && S.aDesPortes() && !ouvertes) portes(true);
    }
    function cmx(v) { return A.fmt(Math.round(v) / 10); }
    function htmlRanger() {
      if (!meubleARanger()) return ""; var lieux = Mecanique.places(R()); if (!lieux.length) return "";
      function b(cle, nom, oui) { return '<button type="button" data-objet="' + cle + '" class="' + (oui ? "noir" : "leger") + '" aria-pressed="' + !!oui + '">' + E(nom) + "</button>"; }
      var h = '<h2>Est-ce que ça rentre ?</h2><p class="note">Choisis ce que tu veux y ranger : l\'objet est posé dans le meuble, à ses vraies cotes.</p><div class="actions-face objets">' +
        Mecanique.OBJETS.map(function (ob) { return b(ob.cle, ob.nom, objet && objet.cle === ob.cle); }).join("") + b("cotes", "Autres cotes", saisie === "cotes") + b("fichier", "Fichier 3D", saisie === "fichier") + "</div>";
      if (saisie === "cotes") h += '<div class="element saisie-objet"><div class="trois-cotes">' + ["Largeur", "Profondeur", "Hauteur"].map(function (n, i) { return "<label>" + n + '<input type="number" inputmode="decimal" min="0" step="0.1" data-cote="' + i + '" value="' + E(tape[i]) + '"></label>'; }).join("") +
        '</div><p class="note">En centimètres, l\'objet posé debout.</p><label class="case"><input type="checkbox" data-couche' + (objet && objet.cle === "cotes" && objet.couche ? " checked" : "") + '> Il peut aussi être couché</label><button type="button" class="plein" data-essayer>Essayer</button></div>';
      if (saisie === "fichier") {
        h += '<div class="element saisie-objet"><p class="note">Un fichier STL, OBJ ou 3MF de l\'objet. Il est lu dans ton téléphone : rien n\'est envoyé.</p><label class="bouton leger choisir-fichier"><input type="file" accept=".stl,.obj,.3mf" data-fichier hidden>Choisir le fichier</label>';
        if (objet && objet.cle === "fichier") {
          var c = cotesObjet();
          h += "<p><b>" + E(objet.nom) + "</b> : " + cmx(c[0]) + " × " + cmx(c[1]) + " × " + cmx(c[2]) + " cm (largeur, profondeur, hauteur).</p>" + (objet.lourd ? '<p class="note">Fichier très détaillé : seul son volume est montré.</p>' : "");
          if (!objet.sure) h += '<p class="note">Ce fichier ne dit pas son unité. Ses cotes sont en :</p><div class="actions-face">' + [["Millimètres", 1], ["Centimètres", 10], ["Mètres", 1000], ["Pouces", 25.4]].map(function (u) { return '<button type="button" data-unite="' + u[1] + '" class="' + (objet.k === u[1] ? "noir" : "leger") + '" aria-pressed="' + (objet.k === u[1]) + '">' + u[0] + "</button>"; }).join("") + "</div>";
          h += '<div class="actions-face"><button type="button" class="leger" data-basculer>Le poser sur un autre côté</button></div>';
        }
        h += "</div>";
      }
      if (!objet) return h;
      var r = rangement(), ADJ = { largeur: "large", profondeur: "profond", hauteur: "haut" }, dedans = r.filter(function (x) { return x.ok && isFinite(x.p.H); }), dessus = r.filter(function (x) { return x.ok && !isFinite(x.p.H); }), nb = r.filter(function (x) { return isFinite(x.p.H); }).length;
      if (!r[lieu]) lieu = choisirLieu(r);
      var pres = null; r.forEach(function (x) { if (!x.ok && isFinite(x.p.H) && (!pres || x.manque.mm < pres.manque.mm)) pres = x; });
      var titre = dedans.length ? "Ça rentre" + (nb > 1 ? " dans " + dedans.length + " emplacement" + (dedans.length > 1 ? "s" : "") + " sur " + nb : "") : nb ? "Ça ne rentre pas dans le meuble" : dessus.length ? "Ça tient sur le dessus" : "C'est trop grand pour le dessus";
      var suite = dedans.length ? "" : pres ? "Au plus près : " + pres.p.nom.toLowerCase() + ", trop " + ADJ[pres.manque.sens] + " de " + A.cm(pres.manque.mm) + "." + (dessus.length ? " Il tient sur le dessus." : "") : "";
      h += '<div class="verdict ' + (dedans.length || !nb && dessus.length ? "bien" : "trop") + '" role="status"><b>' + titre + "</b>" + (suite ? "<p>" + E(suite) + "</p>" : "") + '</div><div class="elements">' + r.map(function (x, i) {
        var p = x.p, libre = cmx(p.L) + " × " + cmx(p.P) + (isFinite(p.H) ? " × " + cmx(p.H) + " cm libres" : " cm, sans limite de hauteur");
        return '<div class="element"><div class="tete-element"><b>' + E(p.nom) + '</b><span class="etat-charge ' + (x.ok ? "bien" : "trop") + '">' + (x.ok ? "Rentre" : "Trop " + ADJ[x.manque.sens]) + "</span></div><p>" + libre + ".</p><p class=\"note\">" +
          (x.ok ? (isFinite(x.marges[2]) || x.juste !== "hauteur" ? "Il reste " + A.cm(x.jeu) + " en " + x.juste : "Il tient à plat") + (x.couche ? ", l'objet couché" : "") + "." : "Il manque " + A.cm(x.manque.mm) + " en " + x.manque.sens + ".") +
          '</p><div class="actions-face"><button type="button" data-lieu="' + i + '" class="' + (i === lieu ? "noir" : "leger") + '" aria-pressed="' + (i === lieu) + '">' + (i === lieu ? "Montré sur l'image" : "Montrer") + "</button></div></div>";
      }).join("") + '</div><p class="note">Les emplacements sont mesurés sur le dessin du meuble, sans les charnières ni les coulisses : garde un peu de marge.</p>';
      return h;
    }
    function chargerEchanges(fin) {
      if (window.Echanges) { fin(); return; }
      var s = document.createElement("script"); s.src = "echanges.js"; s.onload = fin; s.onerror = function () { dire("Ce fichier ne peut pas être lu ici."); }; document.head.appendChild(s);
    }
    function lireFichier(f) {
      if (!f) return; if (f.size > 40e6) { dire("Fichier trop lourd : 40 Mo au plus."); return; }
      var l = new FileReader();
      l.onerror = function () { dire("Ce fichier n'a pas pu être ouvert."); };
      l.onload = function () {
        chargerEchanges(function () {
          Echanges.lire(f.name, new Uint8Array(l.result)).then(function (r) {
            var max = Math.max(r.cotes[0], r.cotes[1], r.cotes[2]), lourd = r.t.length > 9 * 300000;
            objet = { cle: "fichier", nom: f.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 40), t: lourd ? null : r.t, lourd: lourd, cotes: r.cotes, boite: r.boite, k: r.unite ? 1 : max < 4 ? 1000 : 1, sure: !!r.unite, haut: 2, couche: false };
            lieu = -1; tester();
          }, function () { dire("Ce fichier n'a pas pu être lu : il faut un STL, un OBJ ou un 3MF."); });
        });
      };
      l.readAsArrayBuffer(f);
    }
    function brancherRanger(bloc) {
      bloc.querySelectorAll("[data-objet]").forEach(function (b) { b.addEventListener("click", function () {
        var c = b.dataset.objet, ob = Mecanique.OBJETS.filter(function (x) { return x.cle === c; })[0];
        if (ob) { objet = objet && objet.cle === c ? null : { cle: ob.cle, nom: ob.nom, d: ob.d.slice(), couche: !!ob.couche }; saisie = null; }
        else { saisie = saisie === c ? null : c; if (objet && objet.cle !== c) objet = null; }
        lieu = -1; tester();
      }); });
      var es = bloc.querySelector("[data-essayer]");
      if (es) es.addEventListener("click", function () {
        var d = [0, 1, 2].map(function (i) { var c = bloc.querySelector('[data-cote="' + i + '"]'); tape[i] = c.value; return Math.round(parseFloat(String(c.value).replace(",", ".")) * 10); });
        if (d.some(function (v) { return !(v > 0) || v > 4000; })) { dire("Donne les trois cotes, en centimètres."); return; }
        objet = { cle: "cotes", nom: "Ton objet", d: d, couche: bloc.querySelector("[data-couche]").checked }; lieu = -1; tester();
      });
      var fi = bloc.querySelector("[data-fichier]"); if (fi) fi.addEventListener("change", function () { lireFichier(fi.files && fi.files[0]); });
      bloc.querySelectorAll("[data-unite]").forEach(function (b) { b.addEventListener("click", function () { objet.k = +b.dataset.unite; lieu = -1; tester(); }); });
      var ba = bloc.querySelector("[data-basculer]"); if (ba) ba.addEventListener("click", function () { objet.haut = (objet.haut + 1) % 3; lieu = -1; tester(); });
      bloc.querySelectorAll("[data-lieu]").forEach(function (b) { b.addEventListener("click", function () { lieu = +b.dataset.lieu; tester(); studio.scrollIntoView({ block: "start", behavior: calme() ? "auto" : "smooth" }); }); });
    }

    // ---------------------------------------------------------- tester
    var ETATS = { bien: ["Tient droit", "bien"], plie: ["Va plier", "plie"], trop: ["Trop lourd", "trop"] }, COULEURS = { bien: "#4E9A6B", plie: "#F0A818", trop: "#C8402C" };
    function pliDe(v, fort) { var t = mm(v); return (v < 0.95 || v >= 100 ? "de " : "d'environ ") + (fort ? "<b>" + t + "</b>" : t); }
    function mm(v) { return v < 0.95 ? "moins de 1 mm" : v >= 100 ? "plus de 10 cm" : A.fmt(Math.round(v)) + " mm"; }
    function kilo(v) { return A.fmt(v < 10 ? Math.floor(v) : Math.floor(v / 5) * 5) + " kg"; }
    function analyse() { return Mecanique.analyser(R(), pr(), charge); }
    function facteur(an) { var p = 0, bien = true; an.elements.forEach(function (e) { if (e.res) { p = Math.max(p, e.res.fin / e.L); if (e.res.etat !== "bien") bien = false; } });
      // Ce qui tient droit doit avoir l'air de tenir : la courbe se devine, sans faire croire à un meuble qui s'effondre.
      if (p > 0.07) return 0.07 / p;   // au-delà, le bois a cassé : la formule ne dessine plus rien de vrai
      var f = 1; [2, 3, 5, 10].forEach(function (x) { if (p * x <= (bien ? 0.013 : 0.05)) f = x; }); return f; }
    function montrerTest() {
      var an = analyse(); if (!S || mode !== "tester") return an;
      if (an.impossible) { $("legende").textContent = ""; S.finTest(); return an; }
      var f = facteur(an); S.tester(an, f, COULEURS, !objet); if (an.bascule && an.bascule.mur) S.tirer(an.bascule);
      $("legende").textContent = an.elements.some(function (e) { return e.res; }) ? (f < 1 ? "À cette charge, le bois casserait." : f > 1 ? "La courbe est grossie " + f + " fois pour se voir." : "La courbe est à sa vraie taille.") : "";
      marges(); if (!S.manuel()) S.cadrer();   // la légende prend sa place : le meuble se cale au-dessus
      return an;
    }
    // Au-delà, l'assemblage décide, et il n'est pas calculé : on n'annonce pas plus.
    var SOMMET = 200;
    var PAS_VERIFIE = "Ce sont des estimations, faites avec les valeurs habituelles de chaque bois. Le poids des tiroirs pleins et des portes n'est pas compté. Ce calcul ne vérifie ni les vis, ni les taquets, ni les chevilles dans le mur, ni un nœud ou un panneau humide. Pour porter une personne ou une charge au-dessus de quelqu'un, demande un avis de pro.";
    function tester() {
      var bloc = $("partie-tester"), p = pr(), an = montrerTest(), l = Mecanique.chargesDe(p), h = "";
      if (an.impossible) { bloc.innerHTML = '<div class="verdict"><b>Pas de calcul de charge pour ce projet</b><p>' + E(an.impossible) + '</p></div><p class="note">Poids du bois : environ ' + Math.round(an.poids) + " kg.</p>"; return; }
      var pi = Mecanique.pire(an), etat = pi ? pi.res.etat : "";
      // Une planche qui ne tient que d'un côté passe avant tout le reste : aucun poids n'a de sens tant qu'elle n'est pas portée.
      var libres = an.elements.filter(function (e) { return e.tombe; });
      if (libres.length) h += '<div class="verdict trop" role="status"><b>' + (libres.length > 1 ? libres.length + " planches ne tiennent pas" : "Une planche ne tient pas") + "</b><p>" + (libres.length > 1 ? "En rouge : un de leurs bouts ne repose" : "En rouge : un de ses bouts ne repose") + " sur aucun panneau vertical. Prolonge-" + (libres.length > 1 ? "les" : "la") + " jusqu'à un panneau, ou ajoute une séparation au bout.</p></div>";
      if (l.length) h += '<h2>Qu\'est-ce que tu poses dessus ?</h2><div class="actions-face charges">' + l.map(function (k) { return '<button type="button" data-charge="' + k + '" class="' + (an.type === k ? "noir" : "leger") + '" aria-pressed="' + (an.type === k) + '">' + E(Mecanique.CHARGES[k].nom) + "</button>"; }).join("") + '</div><p class="note">' + E(an.charge.note.charAt(0).toUpperCase() + an.charge.note.slice(1)) + ".</p>";
      var T = an.terre ? { bien: ["La terre ne déformera pas les planches", ""], plie: ["Les longs côtés vont se bomber", "La terre mouillée pousse surtout en bas."], trop: ["Les longs côtés ne tiendront pas", "La terre mouillée pousse trop fort pour cette longueur."] }
        : { bien: ["Ça tient droit", "Avec cette charge, rien ne plie de façon visible."], plie: ["Ça tient, mais ça va plier", "La courbe se verra à l'œil. Renforce, ou charge moins."], trop: ["C'est trop lourd", "Ne charge pas autant sans renforcer."] };
      if (pi && !(libres.length && etat === "bien")) h += '<div class="verdict ' + etat + '" role="status"><b>' + T[etat][0] + "</b>" + (T[etat][1] ? "<p>" + T[etat][1] + "</p>" : "") + "</div>";
      var aRenforcer = pi && etat !== "bien", avantR = bloc.querySelector(".renforts"), hauteurR = avantR ? avantR.offsetHeight : 0;
      if (aRenforcer) h += '<div class="renforts"' + (hauteurR ? ' style="min-height:' + hauteurR + 'px"' : "") + '><p class="note">Je cherche comment renforcer…</p></div>';
      h += htmlRanger();
      // Les étagères identiques et chargées pareil ne font qu'une ligne.
      var groupes = [], vus = {}; an.elements.forEach(function (e) { var c = e.res ? [e.nom, Math.round(e.L), Math.round(e.res.kg), e.res.etat].join() : "x" + e.nom; if (e.debord || e.enTravers) c += Math.round(e.debord || 0) + !!e.enTravers; if (vus[c]) vus[c].l.push(e); else groupes.push(vus[c] = { l: [e] }); });
      h += "<h2>Le détail</h2><div class=\"elements\">" + groupes.map(function (g, i) {
        var e = g.l[0], r = e.res, n = g.l.length, tete = '<div class="tete-element">' + (e.rep ? '<span class="pastille">' + E(e.rep) + "</span>" : "") + "<b>" + E(e.nom) + (n > 1 ? " × " + n : "") + "</b>" + (e.tombe ? '<span class="etat-charge trop">Mal tenue</span>' : r ? '<span class="etat-charge ' + r.etat + '">' + ETATS[r.etat][0] + "</span>" : "") + "</div>";
        if (!r) return '<div class="element">' + tete + '<p class="note">' + (e.tombe ? "Ne tient pas : " : "Pas de calcul : ") + E(e.inconnu) + ".</p></div>";
        if (e.terre) return '<div class="element">' + tete + "<p>Se bombe " + pliDe(r.fin, true) + " avec les années, sur " + A.cm(e.L) + " entre deux pieds.</p></div>";
        var max = Math.min(SOMMET, Math.max(r.limite, r.kg) * 1.08);
        return '<div class="element">' + tete + '<div class="reglage-kg"><button type="button" data-kg="' + i + '" data-d="-1" aria-label="Moins de poids">−</button><b>' + A.fmt(Math.round(r.kg)) + ' kg</b><button type="button" data-kg="' + i + '" data-d="1" aria-label="Plus de poids">+</button><small>' + (n > 1 ? "sur chacune" : e.charge.centre ? "au milieu" : "bien répartis") + "</small></div>" +
          '<div class="jauge" aria-hidden="true"><span class="droit" style="width:' + Math.min(100, r.droit / max * 100) + '%"></span><span class="plie" style="width:' + Math.max(0, Math.min(r.limite, max) - Math.min(r.droit, r.limite)) / max * 100 + '%"></span><i style="left:' + r.kg / max * 100 + '%"></i></div>' +
          "<p>" + (r.fin > e.L * 0.07 ? "À ce poids, la planche <b>casserait</b>" : "Plie " + pliDe(r.fin, true) + " " + (e.charge.court ? "sous ce poids" : (e.debord ? "au bord" : "au milieu") + " avec les années") + (!e.charge.court && r.fin >= 2 ? ", " + mm(r.inst) + " le premier jour" : "")) + ".</p><p class=\"note\">" + (Math.min(r.droit, SOMMET) < Math.min(r.limite, SOMMET) * 0.9 ? (r.droit < 1 ? "Plie déjà un peu avant d'y poser quoi que ce soit. " : "Reste droit jusqu'à " + kilo(r.droit) + ". ") : "") + (r.limite > SOMMET ? "Le bois tient plus de " + SOMMET + " kg : au-delà, ce sont les vis et les pieds qui comptent." : "À ne pas dépasser : " + kilo(r.limite) + ".") + (e.debord ? " Dépasse de " + A.cm(e.debord) + " sans appui, " : " Entre deux appuis" + (e.enTravers ? ", dans la profondeur" : "") + " : " + A.cm(e.L) + ", ") + E(e.bois.nom) + ".</p></div>";
      }).join("") + "</div>";
      if (an.bascule) { var bs = an.bascule; h += '<h2>S\'il bascule</h2><div class="element"><p>Vide, il pèse environ <b>' + Math.round(bs.poids) + " kg</b>. Une traction de <b>" + (bs.kg < 1 ? "moins de 1" : A.fmt(Math.round(bs.kg))) + " kg</b> vers toi, à " + A.cm(Math.round(bs.h / 10) * 10) + " de haut, suffit à le faire partir.</p>" + (bs.mur ? '<p class="fort">Fixe-le au mur : un enfant qui grimpe pèse bien plus.</p>' : "<p>Il est stable. Fixe-le quand même au mur si un enfant peut grimper dessus.</p>") + "</div>"; }
      h += '<details class="hypotheses"><summary>Ce que ce calcul ne vérifie pas</summary><p>' + PAS_VERIFIE + "</p></details>";
      bloc.innerHTML = h; bloc._groupes = groupes; brancherRanger(bloc); montrerObjet();
      bloc.querySelectorAll("[data-charge]").forEach(function (b) { b.addEventListener("click", function () { charge = { type: b.dataset.charge, kg: {} }; tester(); }); });
      bloc.querySelectorAll("[data-kg]").forEach(function (b) { b.addEventListener("click", function () {
        var g = bloc._groupes[+b.dataset.kg], kg = g.l[0].res.kg, pas = kg >= 100 ? 10 : kg >= 20 ? 5 : kg >= 10 ? 2 : 1, d = +b.dataset.d, v = d > 0 ? (Math.floor(kg / pas) + 1) * pas : (Math.ceil(kg / pas) - 1) * pas;
        g.l.forEach(function (e) { charge.kg[e.cle] = Math.max(0, Math.min(SOMMET, v)); }); charge.type = an.type; tester();
        var r = $("partie-tester").querySelector('[data-kg="' + b.dataset.kg + '"][data-d="' + b.dataset.d + '"]'); if (r) r.focus({ preventScroll: true });
      }); });
      if (aRenforcer) renforcer(bloc.querySelector(".renforts"), p);
    }
    // Chaque idée refait tout le meuble : on les essaie une par une, une fois l'écran affiché, pour que l'image et les boutons répondent toujours.
    function renforcer(zone, p) {
      var idees = Mecanique.chercher(p, { type: charge.type, kg: Object.assign({}, charge.kg) });
      function pas() {
        if (!zone.isConnected || mode !== "tester") return;   // l'écran a changé : cette recherche ne sert plus
        var x = idees.next(); if (!x.done) { setTimeout(pas, 15); return; }
        var sol = x.value; zone.style.minHeight = "";
        zone.innerHTML = !sol.length ? "" : "<h2>" + (sol.length > 1 ? "Les façons de renforcer" : "La façon de renforcer") + '</h2><div class="solutions">' + sol.map(function (s, i) {
          return '<div class="solution"><b>' + E(s.titre) + "</b><p>" + E(s.texte) + '</p><p class="gain">' + mm(s.avant) + ' <i class="pic-suivant"></i> <strong>' + mm(s.apres) + "</strong>" + (Math.abs(s.prix) >= 5 ? ", " + (s.prix > 0 ? "environ " + s.prix + " € de plus" : "environ " + -s.prix + " € de moins") : "") + "</p>" + (o.general ? "" : '<button type="button" class="plein" data-sol="' + i + '">Appliquer</button>') + "</div>";
        }).join("") + "</div>";
        zone.querySelectorAll("[data-sol]").forEach(function (b) { b.addEventListener("click", function () { var s = sol[+b.dataset.sol]; o.changer(s.appliquer); dire(s.titre + " : c'est fait."); }); });
      }
      setTimeout(pas, 350);   // plusieurs appuis de suite sur + ou − n'en lancent qu'une
    }

    // ---------------------------------------------------------- construire : le film
    var MOTS = { vis: ["vis", "vis"], equerre: ["équerre", "équerres"], pointe: ["pointe", "pointes"], tourillon: ["tourillon", "tourillons"], lamelle: ["lamelle", "lamelles"], tige: ["tige", "tiges"], excentrique: ["excentrique", "excentriques"], taquet: ["taquet", "taquets"] };
    function construire(jouer) {
      film = Montage.film(R(), pr()); t = 0;
      if (!S) { ficheEtape(); return; }
      S.film(film); S.manuel(false); $("fMarques").innerHTML = film.scenes.slice(1).map(function (s) { return '<i style="left:' + s.t0 / film.duree * 100 + '%"></i>'; }).join("");
      $("fJoue").addEventListener("click", function () { if (joue) arreter(); else lire(); });
      $("fAvant").addEventListener("click", function () { var k = Montage.sceneA(film, t); sauter(t - film.scenes[k].t0 > 1.2 || !k ? k : k - 1); });
      $("fApres").addEventListener("click", function () { var k = Montage.sceneA(film, t); if (k + 1 < film.scenes.length) sauter(k + 1); else { arreter(); instant(film.duree); } });
      $("fVite").addEventListener("click", function () { vitesse = vitesse === 1 ? 2 : vitesse === 2 ? 0.5 : 1; this.textContent = vitesse === 0.5 ? "½×" : vitesse + "×"; this.setAttribute("aria-label", vitesse === 1 ? "Vitesse normale" : vitesse === 2 ? "Deux fois plus vite" : "Deux fois plus lent"); });
      $("fTemps").addEventListener("input", function () { arreter(); S.manuel(false); instant(this.value / 1000 * film.duree); });
      instant(0);
      if (voulue != null) { var k = sceneDe(voulue); voulue = null; sauter(k); lire(); }
      else if (jouer && !calme()) lire(); else instant(film.duree);
    }
    var voulue = null;
    function sceneDe(cle) {
      var k = -1; film.scenes.forEach(function (s, i) { if (k < 0 && (typeof cle === "number" ? s.n === cle : s.titre === cle)) k = i; });
      return k < 0 ? 0 : k;
    }
    // Ce que le film écrit sur l'image : les cotes du matériau brut, puis la lettre de chaque pièce coupée.
    // Le texte est dit aussi dans la carte de l'étape : ces étiquettes ne sont qu'un repère pour l'œil.
    var notes = $("notesFilm"), notesVues = "";
    function noterFilm() {
      if (!S || !film) return; var l = S.etiquettes(), W = scene.clientWidth, H = scene.clientHeight, h = "", g = "", pris = [];
      l.forEach(function (e) {
        var x, y;
        if (e.a) {
          if (!e.a.devant || !e.c.devant) return; var dx = e.c.x - e.a.x, dy = e.c.y - e.a.y, n = Math.hypot(dx, dy) || 1, ux = -dy / n * 5, uy = dx / n * 5; if (n < 24) return;
          g += '<g><line x1="' + r1(e.a.x) + '" y1="' + r1(e.a.y) + '" x2="' + r1(e.c.x) + '" y2="' + r1(e.c.y) + '"/><line x1="' + r1(e.a.x - ux) + '" y1="' + r1(e.a.y - uy) + '" x2="' + r1(e.a.x + ux) + '" y2="' + r1(e.a.y + uy) + '"/><line x1="' + r1(e.c.x - ux) + '" y1="' + r1(e.c.y - uy) + '" x2="' + r1(e.c.x + ux) + '" y2="' + r1(e.c.y + uy) + '"/></g>';
          x = e.a.x + dx / 2; y = e.a.y + dy / 2;
        } else { if (!e.p.devant) return; x = e.p.x; y = e.p.y - (e.pastille ? 0 : 16); }
        var demi = e.pastille ? 13 : e.texte.length * 3.6 + 10; x = Math.max(demi + 4, Math.min(W - demi - 4, x)); y = Math.max(16, Math.min(H - 16, y));
        if (pris.some(function (q) { return Math.abs(q[0] - x) < demi + q[2] - 2 && Math.abs(q[1] - y) < 22; })) return;   // deux étiquettes ne se chevauchent pas
        pris.push([x, y, demi]); h += '<span class="note-film' + (e.pastille ? " lettre" : "") + '" style="left:' + r1(x) + "px;top:" + r1(y) + 'px">' + E(e.texte) + "</span>";
      });
      if (h + g === notesVues) return; notesVues = h + g; notes.innerHTML = h; traits.innerHTML = g;
    }
    function r1(x) { return Math.round(x * 2) / 2; }
    var scenePrec = -1;
    function instant(x) {
      t = Math.max(0, Math.min(film.duree, x)); if (S) S.instant(t, true);
      var b = $("fTemps"); if (b) { b.value = t / film.duree * 1000; b.setAttribute("aria-valuetext", film.scenes[Montage.sceneA(film, t)].titre); }
      var v = Montage.rapideA(film, t); if ($("filmVite").hidden === v) $("filmVite").hidden = !v;
      var m = Montage.texteA(film, t); if (mot.textContent !== m) mot.textContent = m;
      var k = Montage.sceneA(film, t); if (k !== scenePrec) { scenePrec = k; ficheEtape(); }
    }
    function sauter(k) { if (S) S.manuel(false); instant(film.scenes[k].t0); }
    var dernier = 0, image = 0;
    function lire() {
      if (t >= film.duree - 0.05) t = 0; joue = true; S.manuel(false); dernier = performance.now(); icone();
      (function pas(x) { if (!joue || !film) return; x = x || performance.now(); instant(t + Math.min(0.1, Math.max(0, x - dernier) / 1000) * vitesse); dernier = x; if (t >= film.duree) { arreter(); return; } image = requestAnimationFrame(pas); })();
    }
    function arreter() { joue = false; cancelAnimationFrame(image); mot.textContent = ""; icone(); scenePrec = -1; }
    function icone() { var b = $("fJoue"); if (b) { b.querySelector("i").className = joue ? "ic-pause" : "ic-lecture"; b.setAttribute("aria-label", joue ? "Mettre en pause" : "Lire le montage"); } }
    // La carte de l'étape en cours, sous l'image : ce qu'il faut sous la main, et le texte de la notice.
    function ficheEtape() {
      var c = $("etapeEnCours"); if (!c || !film) return; var k = Montage.sceneA(film, t), s = film.scenes[k], reps = {};
      s.pieces.forEach(function (i) { var q = R().pieces[i]; if (q.rep) reps[q.rep] = (reps[q.rep] || 0) + 1; });
      var ch = Object.keys(reps).sort().map(function (r) { return '<span class="besoin"><span class="pastille">' + E(r) + "</span>" + (reps[r] > 1 ? " × " + reps[r] : "") + "</span>"; });
      Object.keys(s.fixes).forEach(function (x) { var f = s.fixes[x], n = MOTS[f.sorte]; if (n) ch.push('<span class="besoin">' + f.n + " " + n[f.n > 1 ? 1 : 0] + (f.long && f.d && f.sorte !== "taquet" && f.sorte !== "excentrique" ? " " + f.d + " × " + f.long : "") + (f.mur ? " au mur" : "") + "</span>"); });
      Object.keys(s.outils).forEach(function (x) { ch.push('<span class="besoin outil">' + E(x) + "</span>"); });
      var mes = o.general ? [] : o.notes().filter(function (n) { return n.cle && !n.traits && s.pieces.some(function (i) { return R().pieces[i].cle === n.cle; }); });
      c.innerHTML = "<small>Étape " + (k + 1) + " sur " + film.scenes.length + "</small><b>" + E(s.titre) + "</b>" + (ch.length ? '<div class="besoins">' + ch.join("") + "</div>" : "") + "<p>" + E(s.texte) + "</p>" + (s.astuce ? '<aside class="astuce"><b>Astuce</b><p>' + E(s.astuce) + "</p></aside>" : "") +
        mes.map(function (n) { return '<aside class="astuce ta-note"><b>Ta note' + (n.rep ? " sur la pièce " + E(n.rep) : "") + "</b><p>" + E(n.texte) + "</p></aside>"; }).join("");
    }

    // ---------------------------------------------------------- mise en route
    function demarrer() {
      if (S) return; scene.classList.add("charge");
      charger(function (ok) {
        scene.classList.remove("charge"); if (ok && window.Aplomb3D && Aplomb3D.Studio) { toile.hidden = false; try { S = Aplomb3D.Studio.ouvrir(toile); } catch (e) { S = null; } }
        if (!S) { toile.hidden = true; repli(); return; }
        window.S3D = S; marges(); S.modele(R()); S.debut(); S.apres(function () { if (mode === "concevoir") { placerCotes(); placerMarques(); if (stylo || montre) dessinerCroquis(); } else if (mode === "construire") noterFilm(); });
        S.toucher(function (i) { if (mode === "construire" || compare || stylo) return; o.choisir(i < 0 ? null : R().pieces[i].cle); });
        toile.addEventListener("keydown", function (e) { var d = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (!d) return; var c = S.M.camera(); S.M.vue(c.az + d[0], Math.max(-1.4, Math.min(1.4, c.el + d[1]))); e.preventDefault(); });
        S.M.premiere(function () { prete = true; studio.classList.add("en-3d"); $("vue").hidden = true; var c = choisie; aller(etapes && mode !== "tester" ? groupe : mode); if (c) o.choisir(c); });
      });
    }
    // Pas de 3D sur cet appareil : le dessin au trait garde ses deux vues.
    function repli() {
      barre.innerHTML = '<div class="actions-face"><button type="button" data-plat="" class="noir">Assemblé</button><button type="button" data-plat="1" class="leger">Éclaté</button></div>';
      barre.querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { o.eclate(!!b.dataset.plat); barre.querySelectorAll("button").forEach(function (x) { x.className = x === b ? "noir" : "leger"; }); }); });
    }
    toile.tabIndex = 0; toile.setAttribute("role", "img"); toile.setAttribute("aria-label", "Le projet en 3D. Un doigt pour tourner, deux doigts pour zoomer.");
    var large = 0;
    new ResizeObserver(function () { var w = scene.clientWidth + "x" + scene.clientHeight; if (w === large || !S) return; large = w; marges(); S.taille(); if (mode === "construire") S.instant(t, true); else if (!S.manuel()) S.cadrer({ doux: false }); dessinerCotes(); }).observe(scene);
    studio.dataset.mode = mode;
    // Le dessin au trait est là tout de suite ; la 3D se charge après la première image de la page.
    setTimeout(demarrer, 80);

    return {
      // Le projet a changé. vif : pendant qu'on tire une cote (la caméra et les panneaux attendent la fin du geste).
      maj: function (vif, taille) {
        if (compare) { compare = null; outilsDuMode(); }
        if (S) { var cam = S.M.camera(); S.modele(R()); if (mode === "concevoir") S.eclate(eclat); if (decor && !vif) S.decor("auto"); if (!vif && taille && !S.manuel()) S.cadrer(); else S.M.redessiner(); }
        if (!vif) { if (S) $("sPortes").hidden = mode === "construire" || !S.aDesPortes(); if (choisie) choisir(choisie); if (mode === "tester") tester(); else if (mode === "construire") { outilsDuMode(); construire(false); } }
        dessinerCotes();
      },
      choisir: choisir, aller: aller, mode: function () { return mode; }, groupe: function () { return groupe; }, dire: dire,
      // Les notes ont changé : signets sur l'image, fiche de la pièce ouverte, croquis montré s'il existe encore.
      notes: function () {
        marquesVues = "-"; if (montre && !o.notes().some(function (n) { return n.id === montre.id; })) { montre = null; if (mode === "concevoir" && !stylo && !compare) outilsDuMode(); dessinerCroquis(); }
        dessinerCotes(); if (choisie) choisir(choisie);
      },
      // Revoir un croquis : l'image reprend l'angle où il a été dessiné.
      croquis: function (n) {
        if (mode !== "concevoir") aller("concevoir"); if (stylo) finStylo(); if (compare) finCompare(true); o.choisir(null);
        montre = n; masque = false; if (S && n.vue) { S.manuel(true); S.voler(n.vue); } croquisVu = null; outilsDuMode(); dessinerCroquis(); dessinerCotes();
        studio.scrollIntoView({ block: "start", behavior: calme() ? "auto" : "smooth" });
      },
      // Une ancienne version à côté de l'actuelle : c = { R, nom }. Faux si la 3D n'est pas là.
      comparer: function (c) {
        if (!S || !prete) return false; if (mode !== "concevoir") aller("concevoir"); if (stylo) finStylo(); o.choisir(null); montre = null;
        if (decor) poserDecor(false); eclat = 0; S.eclate(0);
        compare = { R: c.R, nom: c.nom, avant: true }; S.modele(c.R); S.cadrer(); outilsDuMode(); dessinerCotes();
        dire("Passe de l'une à l'autre : l'image garde le même angle."); studio.scrollIntoView({ block: "start", behavior: calme() ? "auto" : "smooth" });
        return true;
      },
      historique: function (a, r) { if ($("sAnnuler")) { $("sAnnuler").disabled = !a; $("sRefaire").disabled = !r; } },
      // L'étape demandée par la notice ou par le chantier : son titre (ou son numéro). Si la 3D n'est pas encore prête, le film y saute dès qu'il l'est.
      etape: function (cle) { voulue = cle; if (mode !== "construire") aller("construire", true); if (S && film) { voulue = null; sauter(sceneDe(cle)); lire(); } studio.scrollIntoView({ block: "start", behavior: calme() ? "auto" : "smooth" }); },
      reculer: function () { var d = scene.querySelector(".saisie-cote"); if (d) { d.remove(); return true; } if (studio.classList.contains("plein-ecran")) { plein(false); return true; } return false; },
      enTrois: function () { return !!S && prete; },
      // La couverture du projet, prise avec la scène ouverte ; faux si la 3D n'est pas là (atelier.js s'en charge alors).
      apercu: function (fin) { if (!S || !prete || !scene.clientWidth) return false; S.apercu(800, 600, fin); return true; }
    };
  }
  window.StudioAtelier = { html: html, creer: creer };
})();
