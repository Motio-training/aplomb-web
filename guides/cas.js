/* Guides à choix (poignée de porte, télérupteur…) : on choisit son cas, seules ses étapes, son matériel et ses outils restent.
   « #cas=Nom » ouvre sur un cas ; « #etapeN » choisit un cas qui contient cette étape. Le dernier choix est gardé. */
(function () {
  var boutons = [].slice.call(document.querySelectorAll(".choix-cas button[data-cas]"));
  if (!boutons.length) return;
  var noms = boutons.map(function (b) { return b.getAttribute("data-cas"); });
  var cle = "aplomb-cas-" + location.pathname.split("/").pop();
  function dans(el, c) { var v = el.getAttribute("data-selon"); return !v || v.split("|").indexOf(c) >= 0; }
  function lu() { try { return localStorage.getItem(cle); } catch (e) { return null; } }
  function choisir(c, garder) {
    boutons.forEach(function (b) { var ici = b.getAttribute("data-cas") === c; b.classList.toggle("actif", ici); b.setAttribute("aria-pressed", ici ? "true" : "false"); });
    [].forEach.call(document.querySelectorAll("[data-selon]"), function (el) { el.hidden = !dans(el, c); });
    var n = 0;
    [].forEach.call(document.querySelectorAll("section.etape-cas"), function (s) {
      if (s.hidden) return; n++;
      var sp = s.querySelector("h2 span"); if (sp) sp.textContent = "Étape " + n;
    });
    var k = 0;
    [].forEach.call(document.querySelectorAll(".route a"), function (a) {
      if (a.hidden) return; k++;
      var b = a.querySelector("b"); if (b) b.textContent = k + ". " + a.getAttribute("data-titre");
    });
    var ch = document.querySelector(".chiffres-etapes"); if (ch) ch.textContent = n;
    var dit = document.querySelector(".choix-cas .cas-choisi"); if (dit) dit.textContent = "Ton cas : " + c + " · " + n + " étapes";
    if (garder) try { localStorage.setItem(cle, c); } catch (e) { }
  }
  boutons.forEach(function (b) { b.addEventListener("click", function () { choisir(b.getAttribute("data-cas"), true); }); });
  var h = decodeURIComponent(location.hash.slice(1)), c = null;
  if (h.indexOf("cas=") === 0 && noms.indexOf(h.slice(4)) >= 0) c = h.slice(4);
  var etape = /^etape\d+$/.test(h) ? document.getElementById(h) : null;
  if (!c) c = lu();
  if (noms.indexOf(c) < 0) c = noms[0];
  if (etape) {
    var s = etape.closest("section.etape-cas");
    if (s && !dans(s, c)) c = noms.filter(function (x) { return dans(s, x); })[0] || c;
  }
  choisir(c, h.indexOf("cas=") === 0);
  if (etape) etape.scrollIntoView();
})();
