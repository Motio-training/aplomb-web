/* Choix d'une couleur de sol, de mur ou de plafond, dans la page.
   Le sélecteur de couleur d'Android (input type=color dans une WebView) n'offre que huit couleurs vives et parle anglais :
   on propose à la place des teintes réelles (bois, carrelage, peintures, blancs), la couleur lue sur la photo,
   « plus clair » / « plus foncé » pour ajuster, et le sélecteur complet en dernier recours.
   Teinte.champ({ id, valeur, palette: "sol" | "mur" | "plafond", lu, titre }) renvoie le HTML d'un bouton ;
   la valeur est dans <input type="hidden" id="ID"> qui reçoit un événement « change » quand elle change. */
(function () {
  var PALETTES = {
    sol: [
      ["Bois", [["Chêne blanchi", "#E3D5BE"], ["Chêne clair", "#D8B98A"], ["Chêne naturel", "#C49A6C"], ["Chêne doré", "#B38455"], ["Chêne gris", "#A89A88"], ["Merisier", "#9A5B3C"], ["Noyer", "#7A5536"], ["Wengé", "#4A3426"]]],
      ["Carrelage, pierre, béton", [["Blanc", "#EDEBE6"], ["Travertin", "#D9C8A9"], ["Gris clair", "#C9C7C2"], ["Béton", "#9C9A96"], ["Ardoise", "#5E6266"], ["Anthracite", "#4D4F52"], ["Terre cuite", "#B86A48"], ["Noir", "#2B2B2D"]]],
      ["Moquette, sol souple", [["Beige", "#CBB89C"], ["Taupe", "#8E8172"], ["Gris chiné", "#8D8E8F"], ["Vert sauge", "#8E9C82"], ["Bleu nuit", "#2F3A56"], ["Bordeaux", "#6E2E35"]]]
    ],
    mur: [
      ["Blancs et neutres", [["Blanc pur", "#F4F3EF"], ["Blanc cassé", "#EDE8DE"], ["Lin", "#E4DCCB"], ["Grège", "#CFC4B2"], ["Gris perle", "#D2D2CE"], ["Gris béton", "#A8A6A1"], ["Taupe", "#9A8B7C"], ["Anthracite", "#4A4C4F"]]],
      ["Couleurs", [["Terracotta", "#C07A5A"], ["Rose poudré", "#E3C2B8"], ["Jaune ocre", "#D9AE5B"], ["Vert sauge", "#A9B59C"], ["Vert olive", "#7F8461"], ["Bleu ciel", "#B9CCD8"], ["Bleu canard", "#2F5F6A"], ["Bleu marine", "#2C3A55"]]],
      ["Matières", [["Brique", "#9C5A3C"], ["Pierre", "#C9B8A0"], ["Bois clair", "#C9A57A"], ["Bois foncé", "#7A5536"]]]
    ],
    plafond: [
      ["Blancs", [["Blanc pur", "#FFFFFF"], ["Blanc", "#F4F3EF"], ["Blanc chaud", "#F2F0EB"], ["Blanc cassé", "#EDE8DE"], ["Lin", "#E4DCCB"], ["Gris perle", "#D2D2CE"]]],
      ["Bois", [["Lambris clair", "#D8B98A"], ["Lambris naturel", "#C49A6C"], ["Poutres", "#7A5536"]]]
    ]
  };

  function norm(c) { c = String(c || "").trim().toLowerCase(); if (/^#[0-9a-f]{3}$/.test(c)) c = "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; return /^#[0-9a-f]{6}$/.test(c) ? c : null; }
  function rgb(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function hex(r) { return "#" + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? "0" : "") + v.toString(16); }).join(""); }
  function toutes(p) { var r = []; (PALETTES[p] || PALETTES.mur).forEach(function (g) { r = r.concat(g[1]); }); return r; }
  function nomDe(c, p, lu) {
    c = norm(c); if (!c) return "";
    if (lu && norm(lu) === c) return "Lue sur la photo";
    var best = null, a = rgb(c);
    toutes(p).forEach(function (t) { var b = rgb(t[1].toLowerCase()), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (!best || d < best.d) best = { d: d, n: t[0] }; });
    return best.d < 1 ? best.n : best.d < 40 ? "≈ " + best.n : "Sur mesure";
  }
  // Plus clair / plus foncé : on rapproche la couleur du blanc ou du noir, sans changer sa teinte.
  function nuancer(c, sens) { var a = rgb(c), cible = sens > 0 ? 255 : 0; return hex(a.map(function (v) { return v + (cible - v) * 0.12; })); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }

  var css = document.createElement("style");
  css.textContent =
    ".teinte-bouton{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:4px 10px 4px 4px;border:1px solid var(--trait);border-radius:8px;background:var(--surface);color:var(--texte);font:inherit;font-size:14px;font-weight:600;cursor:pointer;max-width:100%}" +
    ".teinte-bouton i{width:40px;height:30px;border-radius:6px;border:1px solid rgba(127,127,127,.5);flex:none}" +
    ".teinte-fond{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:50;display:flex;align-items:flex-end;justify-content:center}" +
    ".teinte-feuille{background:var(--fond,var(--surface));color:var(--texte);width:100%;max-width:640px;max-height:calc(100% - 40px);overflow:auto;border-radius:16px 16px 0 0;padding:14px 16px 18px;box-shadow:0 -8px 30px rgba(0,0,0,.35)}" +
    ".teinte-feuille h3{margin:4px 0 8px;font-size:17px}.teinte-feuille h4{margin:12px 0 6px;font-size:13px;font-weight:700;color:var(--texte2,var(--texte));opacity:.85}" +
    ".teinte-choix{display:flex;align-items:center;gap:12px;margin:4px 0 6px}.teinte-choix i{width:64px;height:44px;border-radius:8px;border:1px solid rgba(127,127,127,.5);flex:none}.teinte-choix b{font-size:15px}" +
    ".teinte-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px}" +
    ".teinte-grille button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:4px 2px;border:2px solid transparent;border-radius:10px;background:none;color:var(--texte);font:inherit;font-size:11.5px;line-height:1.15;cursor:pointer;min-height:0}" +
    ".teinte-grille button i{width:100%;height:36px;border-radius:7px;border:1px solid rgba(127,127,127,.45)}" +
    ".teinte-grille button[aria-pressed=true]{border-color:var(--accent)}" +
    ".teinte-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.teinte-actions button,.teinte-actions label{flex:1 1 auto;display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:6px 12px;border:1px solid var(--trait);border-radius:8px;background:var(--surface);color:var(--texte);font:inherit;font-size:14px;font-weight:600;cursor:pointer;position:relative}" +
    ".teinte-actions .plein{background:var(--accent);border-color:var(--accent);color:var(--sur-accent,#111)}" +
    ".teinte-actions label input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}";
  document.head.appendChild(css);

  function champ(o) {
    var v = norm(o.valeur) || "#ffffff", p = o.palette || "mur", n = nomDe(v, p, o.lu);
    return '<input type="hidden" id="' + o.id + '" value="' + v + '">' +
      '<button type="button" class="teinte-bouton" id="' + o.id + '-b" data-teinte="' + o.id + '" data-palette="' + p + '"' + (norm(o.lu) ? ' data-lu="' + norm(o.lu) + '"' : "") + ' data-titre="' + esc(o.titre || "Couleur") + '" aria-label="' + esc((o.titre || "Couleur") + " : " + n + ", changer") + '">' +
      '<i style="background:' + v + '"></i><span>' + esc(n) + "</span></button>";
  }

  function ouvrir(bouton) {
    var id = bouton.getAttribute("data-teinte"), champVal = document.getElementById(id); if (!champVal) return;
    var p = bouton.getAttribute("data-palette"), lu = bouton.getAttribute("data-lu"), titre = bouton.getAttribute("data-titre");
    var choix = norm(champVal.value) || "#ffffff", avant = document.activeElement;
    var fond = document.createElement("div"); fond.className = "teinte-fond";
    var f = document.createElement("div"); f.className = "teinte-feuille"; f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true"); f.setAttribute("aria-label", titre);
    fond.appendChild(f); document.body.appendChild(fond);
    function rendre() {
      var h = "<h3>" + esc(titre) + '</h3><div class="teinte-choix"><i style="background:' + choix + '"></i><b>' + esc(nomDe(choix, p, lu)) + "</b></div>";
      var groupes = PALETTES[p] || PALETTES.mur;
      if (lu) groupes = [["Sur tes photos", [["Lue sur la photo", lu]]]].concat(groupes);
      groupes.forEach(function (g) {
        h += "<h4>" + esc(g[0]) + '</h4><div class="teinte-grille">' + g[1].map(function (t) {
          var c = norm(t[1]); return '<button type="button" data-c="' + c + '" aria-pressed="' + (c === choix) + '"><i style="background:' + c + '"></i>' + esc(t[0]) + "</button>";
        }).join("") + "</div>";
      });
      h += '<div class="teinte-actions"><button type="button" data-n="1">Plus clair</button><button type="button" data-n="-1">Plus foncé</button>' +
        '<label>Autre couleur…<input type="color" value="' + choix + '" aria-label="Autre couleur"></label></div>' +
        '<div class="teinte-actions"><button type="button" data-fin="0">Annuler</button><button type="button" class="plein" data-fin="1">Valider</button></div>';
      f.innerHTML = h;
      f.querySelectorAll("[data-c]").forEach(function (b) { b.addEventListener("click", function () { choix = b.getAttribute("data-c"); rendre(); }); });
      f.querySelectorAll("[data-n]").forEach(function (b) { b.addEventListener("click", function () { choix = nuancer(choix, +b.getAttribute("data-n")); rendre(); }); });
      f.querySelector("input[type=color]").addEventListener("change", function () { var c = norm(this.value); if (c) { choix = c; rendre(); } });
      f.querySelectorAll("[data-fin]").forEach(function (b) { b.addEventListener("click", function () { fermer(b.getAttribute("data-fin") === "1"); }); });
    }
    function fermer(ok) {
      fond.remove(); document.removeEventListener("keydown", touche);
      if (ok && choix !== norm(champVal.value)) {
        champVal.value = choix;
        var n = nomDe(choix, p, lu);
        bouton.querySelector("i").style.background = choix; bouton.querySelector("span").textContent = n;
        bouton.setAttribute("aria-label", titre + " : " + n + ", changer");
        champVal.dispatchEvent(new Event("change", { bubbles: true }));
      }
      if (avant && avant.focus) avant.focus();
    }
    function touche(e) { if (e.key === "Escape") fermer(false); }
    document.addEventListener("keydown", touche);
    fond.addEventListener("click", function (e) { if (e.target === fond) fermer(false); });
    rendre();
    var b = f.querySelector("[aria-pressed=true]") || f.querySelector("button"); if (b) b.focus({ preventScroll: true });
    f.scrollTop = 0;
  }

  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest(".teinte-bouton"); if (b) { e.preventDefault(); ouvrir(b); } });
  window.Teinte = { champ: champ, nom: nomDe, PALETTES: PALETTES };
})();
