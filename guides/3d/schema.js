// Affiche un schéma : décor (GLB) + objets de la bibliothèque posés par leur matrice. Réglages d'essai dans l'adresse :
// ?nu (sans texte d'aide), &ecart=az,el (vue tournée, en degrés), &sansphoto.
"use strict";
(function () {
  var A = window.Aplomb3D, T = window.THREE, msg = document.getElementById("msg"), q = location.search;
  if (/[?&]nu\b/.test(q)) document.querySelector(".aide").style.display = "none";
  function dire(t) { msg.textContent = t; msg.style.display = t ? "flex" : "none"; }
  window.addEventListener("error", function (e) {
    if (window.console) console.error("Schéma 3D :", e.message, e.filename + ":" + e.lineno);
    dire("Cette vue 3D n'a pas pu s'afficher. Ferme la fenêtre et réessaie.");
  });
  var id = decodeURIComponent(location.hash.slice(1)).replace(/[^a-z0-9_-]/gi, "");
  var V = A && A.creer(document.getElementById("toile"));
  if (!V) { dire("Ce téléphone n'affiche pas la 3D (WebGL)."); return; }

  // Ne garde que certains objets d'un modèle qui en montre plusieurs (une fourrure sur les trois) : numéros de la fiche photo.
  function garder(o, F, voulus) {
    var rle = F.objets.rle, ir = 0, reste = rle[0];
    BiblioPhoto.mailles(o).forEach(function (m) {
      var a = m.geometry, n = a.attributes.position.count, bon = new Uint8Array(n);
      for (var i = 0; i < n; i++) { while (!reste) { ir += 2; reste = rle[ir]; } reste--; bon[i] = voulus.indexOf(rle[ir + 1]) >= 0 ? 1 : 0; }
      m.userData.bon = bon;
    });
  }
  // À faire après le report de la photo : elle a été prise avec tous les objets, ils y font encore de l'ombre.
  function trier(o) {
    BiblioPhoto.mailles(o).forEach(function (m) {
      var bon = m.userData.bon; if (!bon) return;
      var ix = m.geometry.index, idx = [], g = new T.BufferGeometry();
      for (var f = 0; f < ix.count; f += 3) if (bon[ix.getX(f)] && bon[ix.getX(f + 1)] && bon[ix.getX(f + 2)]) idx.push(ix.getX(f), ix.getX(f + 1), ix.getX(f + 2));
      for (var nom in m.geometry.attributes) g.setAttribute(nom, m.geometry.attributes[nom]);
      g.setIndex(idx); m.geometry = g; m.children.forEach(function (y) { if (y.isMesh) y.geometry = g; }); if (!idx.length) m.visible = false;
    });
  }
  // Matières du décor. « maison:pin|#c9a06a|x0.5;a0.4;l1 » : une matière du moteur (vraies textures de bois, d'enduit, de
  // carrelage…), son échelle (x), sa transparence (a), sa lueur (l). Tout autre nom : une famille de la bibliothèque.
  var maison = {};
  function matiere(m, creux) {
    var p = m.name.split("|"), f = p[0].split(":"); if (f[0] !== "maison") return Biblio.matiere(V, m.name, m, creux);
    var o = { cle: creux ? "creux" : "plat" }, cle = m.name + o.cle; if (maison[cle]) return maison[cle];
    (p[2] || "").split(";").forEach(function (r) { var v = parseFloat(r.slice(1)); if (r[0] === "x") o.echelle = v; if (r[0] === "a") o.alpha = v; if (r[0] === "l") o.lueur = v; });
    var n = V.matiere(f[1], p[1], o); n.vertexColors = creux; return (maison[cle] = n);
  }
  function matrice(m) { return new T.Matrix4().set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], 0, 0, 0, 1); }

  function piece(p, S, n) {   // S : la mise à l'échelle de toute la scène
    var sans = p.photo === 0 || /[?&]sansphoto\b/.test(q);
    return Promise.all([Biblio.charger(V, p.id, "|objet" + n), sans && !p.o ? null : BiblioPhoto.lire(p.id)]).then(function (r) {
      if (!r[0]) { if (window.console) console.error("Schéma 3D : objet absent, " + p.id); return null; }
      var o = r[0].objet, F = r[1], g = new T.Group(), phI = { value: new T.Matrix4() };
      g.matrixAutoUpdate = false; g.add(o);
      if (p.teinte) BiblioPhoto.mailles(o).forEach(function (m) { if (m.name.indexOf(p.teinte[0]) === 0) m.material.color.setStyle(p.teinte[1]); });
      BiblioPhoto.normer(o);
      if (F && p.o) garder(o, F, p.o);
      var ok = !sans && F && BiblioPhoto.epouser(o, F, true);
      return Promise.resolve(ok && BiblioPhoto.brancher(V, o, F, phI)).then(function () {
        if (p.o) trier(o);
        // o est à sa place « photo » ; g l'amène, depuis ses millimètres d'origine, à sa place dans la scène
        var N = o.matrix.clone();
        g.matrix.multiplyMatrices(S, matrice(p.m)).multiply(N.clone().invert()); g.updateMatrixWorld(true);
        phI.value.copy(g.matrix).invert();
        return g;
      });
    });
  }

  A.charger("../schemas/" + id).then(function (d) {
    if (!d) { dire("Cette vue 3D n'est pas encore prête."); return; }
    var k = 1.2 / d.taille, S = new T.Matrix4().makeScale(k, k, k).multiply(new T.Matrix4().makeTranslation(-d.centre[0], -d.centre[1], -d.centre[2]));
    var decor = !d.glb ? null : new Promise(function (ok, non) {
      new T.GLTFLoader().parse(A.octets(d.glb).buffer, "", function (g) {
        var o = new T.Group(), s = A.normales(g.scene); s.rotation.x = Math.PI / 2; o.add(s);
        V.adopter(o, {}, function (m, x) { return matiere(m, !!x.geometry.attributes.color); });
        var h = new T.Group(); h.matrixAutoUpdate = false; h.matrix.copy(S); h.add(o); h.updateMatrixWorld(true); ok(h);
      }, non);
    });
    return Promise.all([decor].concat((d.pieces || []).map(function (p, n) { return piece(p, S, n); }))).then(function (L) {
      var bb = new T.Box3();
      L.forEach(function (o) { if (!o) return; V.ajouter(o); o.updateMatrixWorld(true); bb.expandByObject(o); });
      Biblio.echelle.value = 1 / k; Biblio.studio.value = 0.9;
      if (d.ombre) {   // rien sous la scène : un sol qui ne montre que l'ombre
        var sol = V.ajouter(V.maille(new T.PlaneGeometry(48, 48), new T.ShadowMaterial({ opacity: 0.24 }), { ombre: false })); sol.position.z = bb.min.z - 0.0005;
      }
      if (d.axes) {   // 3d/schemas/voir_objet.py : x rouge, y vert, z bleu, une graduation tous les « axes » mm
        ["#d01818", "#109020", "#1840d0"].forEach(function (c, i) { for (var n = 0; n < 12; n++) { var g = new T.Mesh(new T.SphereGeometry(d.taille * (n ? 0.006 : 0.011) * k, 12, 8), new T.MeshBasicMaterial({ color: n ? c : "#000", depthTest: false })), a = [0, 0, 0]; a[i] = n * d.axes / 1000; g.position.fromArray(a).applyMatrix4(S); g.renderOrder = 99; g.userData = { matiere: g.material }; V.scene.add(g); } });
      }
      BiblioPhoto.lumiere(V, bb);
      if (d.lumiere) V.lumiere(d.lumiere);
      // La vue de l'auteur : un rectangle l × h (mm) autour de la cible, qui tient toujours entier dans l'écran.
      var v = d.vue, W = innerWidth, H = innerHeight, l = v.l * k, h = v.h * k, large = Math.max(l, h * W / H), fov = v.fov * Math.PI / 180;
      var c = new T.Vector3().fromArray(v.cible).applyMatrix4(S), e = /[?&]ecart=(-?\d+),(-?\d+)/.exec(q);
      var D = l / 2 / Math.tan(fov / 2), vue = { az: v.az * Math.PI / 180, el: v.el * Math.PI / 180, d: D, cible: c.toArray(), fov: 2 * Math.atan(large / 2 / D) };
      if (e) { vue.az += e[1] * Math.PI / 180; vue.el = Math.max(-1.5, Math.min(1.5, vue.el + e[2] * Math.PI / 180)); }
      V.aller(vue);
      V.premiere(function () { dire(""); if (/[?&]nu\b/.test(q)) [300, 2500].forEach(function (t) { setTimeout(V.finir, t); }); });
      V.redessiner(); window.SCHEMA = V;
    });
  }).catch(function (e) { if (window.console) console.error("Schéma 3D :", e); dire("Cette vue 3D n'a pas pu s'afficher. Ferme la fenêtre et réessaie."); });
})();
