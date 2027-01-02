/*
 * Agencer une pièce : à quelle distance un meuble se trouve des murs et des autres meubles (U16).
 * distancesAutour([[x, y] × 4], [polygone, …]) : pour chacun des quatre côtés du meuble, l'obstacle le plus proche droit
 * devant ce côté, sur toute sa largeur. Tout est en centimètres ; aucune dépendance (essayé sous Node).
 * Rend [{ cote, d, x1, y1, x2, y2 }] : le rang du côté (0 : derrière, 1 et 3 : les côtés, 2 : devant), la distance, le trait à dessiner.
 */
(function (racine) {
  function distancesAutour(coins, obstacles) {
    var r = [], cx = (coins[0][0] + coins[2][0]) / 2, cy = (coins[0][1] + coins[2][1]) / 2;
    for (var i = 0; i < 4; i++) {
      var a = coins[i], b = coins[(i + 1) % 4], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      var long = Math.hypot(b[0] - a[0], b[1] - a[1]), prof = Math.hypot(mx - cx, my - cy);
      if (long < 1 || prof < 0.5) continue;
      // Repère du côté : u le long du côté, v vers l'extérieur.
      var ux = (b[0] - a[0]) / long, uy = (b[1] - a[1]) / long, vx = (mx - cx) / prof, vy = (my - cy) / prof, demi = long / 2 - Math.min(1, long / 4), pres = null;
      obstacles.forEach(function (poly) {
        poly.forEach(function (p, j) {
          var q = poly[(j + 1) % poly.length];
          var u1 = (p[0] - mx) * ux + (p[1] - my) * uy, v1 = (p[0] - mx) * vx + (p[1] - my) * vy;
          var u2 = (q[0] - mx) * ux + (q[1] - my) * uy, v2 = (q[0] - mx) * vx + (q[1] - my) * vy;
          if (Math.max(u1, u2) < -demi || Math.min(u1, u2) > demi) return;
          // Le morceau de l'arête en face du côté, puis son point le plus proche (au milieu si elle est parallèle).
          function en(u) { return Math.abs(u2 - u1) < 1e-6 ? null : v1 + (v2 - v1) * (u - u1) / (u2 - u1); }
          var g = Math.max(-demi, Math.min(u1, u2)), h = Math.min(demi, Math.max(u1, u2)), vg = en(g), vh = en(h), u, v;
          if (vg == null) { u = g; v = Math.min(v1, v2); }
          else if (Math.abs(vg - vh) < 0.5) { u = g <= 0 && h >= 0 ? 0 : (g + h) / 2; v = en(u); }
          else if (vg < vh) { u = g; v = vg; } else { u = h; v = vh; }
          if (v > -0.5 && (!pres || v < pres.v - 0.01)) pres = { u: u, v: Math.max(0, v) };
        });
      });
      if (!pres) continue;
      var x1 = mx + ux * pres.u, y1 = my + uy * pres.u;
      r.push({ cote: i, d: Math.round(pres.v), x1: x1, y1: y1, x2: x1 + vx * pres.v, y2: y1 + vy * pres.v });
    }
    return r;
  }
  if (typeof module !== "undefined" && module.exports) module.exports = distancesAutour; else racine.distancesAutour = distancesAutour;
})(this);
