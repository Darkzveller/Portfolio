/* La partie « À côté » : un petit quelque chose par passion. */
(() => {
  "use strict";
  const ENCRE = "#1b242c", BLEU = "#1f4e79", CUIVRE = "#b4481b", FICHE = "#fbf9f3";
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Prépare un canvas et ne l'anime que lorsqu'il est à l'écran. */
  function scene(id, dessin) {
    const c = document.getElementById(id);
    if (!c) return null;
    const g = c.getContext("2d");
    let visible = false, dernier = 0, anim = 0;
    function image(t) {
      anim = 0;
      const dt = Math.min((t - dernier) / 1000 || 0, .05);
      dernier = t;
      g.clearRect(0, 0, c.width, c.height);
      g.lineCap = g.lineJoin = "round";
      dessin(g, dt, c);
      if (visible && !calme) anim = requestAnimationFrame(image);
    }
    const relancer = () => { if (!anim) anim = requestAnimationFrame(image); };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) relancer(); }).observe(c);
    return { c, relancer };
  }

  const trait = (g, ...p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); };
  const rond = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };

  /* --- vélo : chaque clic est un coup de pédale --- */
  let vitesse = 1.5, angle = 0, route = 0;
  const velo = scene("velo", (g, dt, c) => {
    vitesse += (1.5 - vitesse) * dt * .5;
    angle += vitesse * dt * 2;
    route = (route + vitesse * dt * 60) % 40;
    g.strokeStyle = ENCRE; g.lineWidth = 3;
    for (const x of [90, 230]) {
      rond(g, x, 125, 42);
      g.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const a = angle * 2 + i * Math.PI / 4;
        trait(g, [x, 125], [x + Math.cos(a) * 40, 125 + Math.sin(a) * 40]);
      }
      g.lineWidth = 3;
    }
    g.strokeStyle = CUIVRE; g.lineWidth = 5;
    trait(g, [90, 125], [150, 125], [128, 70], [90, 125]);
    trait(g, [150, 125], [208, 72], [128, 70]);
    trait(g, [230, 125], [204, 58], [222, 52]);
    trait(g, [128, 70], [124, 58]); trait(g, [112, 57], [138, 57]);
    g.strokeStyle = ENCRE; g.lineWidth = 4;
    const px = Math.cos(angle) * 16, py = Math.sin(angle) * 16;
    trait(g, [150 - px, 125 - py], [150 + px, 125 + py]);
    rond(g, 150, 125, 9);
    g.lineWidth = 2;
    for (let x = -route; x < c.width; x += 40) trait(g, [x, 172], [x + 20, 172]);
    /* la dynamo allume le phare */
    if (vitesse > 3) {
      g.strokeStyle = "#d99a1b";
      for (const dy of [-12, 0, 12]) trait(g, [240, 58], [240 + vitesse * 6, 58 + dy]);
    }
    g.fillStyle = BLEU; g.font = "14px 'Plex Mono', monospace";
    g.fillText(Math.round(vitesse * 4) + " km/h", 12, 22);
  });
  if (velo) velo.c.addEventListener("click", () => { vitesse = Math.min(11, vitesse + 1.8); velo.relancer(); });

  /* --- bricolage : l'alternateur entraîné en moteur --- */
  const PHASES = [["U", "#b4481b"], ["V", "#1f4e79"], ["W", "#2e7d52"]];
  let marche = false, regime = 0, theta = 0;

  const alt = scene("atelier", (g, dt) => {
    regime += ((marche ? 1 : 0) - regime) * Math.min(1, dt * 2);
    theta += regime * dt * 1.8;
    const X = 118, Y = 130;
    const rotor = theta - .45; /* le rotor suit le champ avec un léger retard */

    /* stator */
    g.strokeStyle = ENCRE; g.lineWidth = 2;
    rond(g, X, Y, 112); rond(g, X, Y, 70);

    /* deux bobines face à face par phase, plus ou moins allumées selon le courant */
    PHASES.forEach(([nom, couleur], k) => {
      const courant = Math.cos(theta - k * Math.PI * 2 / 3) * regime;
      for (const cote of [0, 1]) {
        const a = k * Math.PI * 2 / 3 + cote * Math.PI;
        g.save();
        g.translate(X, Y);
        g.rotate(a);
        g.shadowColor = couleur;
        g.shadowBlur = Math.abs(courant) * 22;
        g.fillStyle = couleur;
        g.globalAlpha = .12 + Math.abs(courant) * .8;
        g.fillRect(74, -18, 32, 36);
        g.globalAlpha = 1;
        g.strokeStyle = couleur; g.lineWidth = 2.5;
        for (let x = 77; x <= 101; x += 6) trait(g, [x, -18], [x + 3, 18]);
        g.restore();
        g.fillStyle = FICHE; g.beginPath(); g.arc(X + Math.cos(a) * 90, Y + Math.sin(a) * 90, 9, 0, 7); g.fill();
        g.fillStyle = couleur; g.font = "bold 12px 'Plex Mono', monospace"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(cote ? nom + "'" : nom, X + Math.cos(a) * 90, Y + Math.sin(a) * 90 + 1);
      }
    });

    /* rotor et son champ magnétique, qui tournent ensemble */
    g.save();
    g.translate(X, Y);
    g.rotate(rotor);
    const alimente = .15 + regime * .85;
    g.strokeStyle = "#7a3fb0"; g.lineWidth = 1.6;
    g.globalAlpha = alimente;
    g.setLineDash([6, 6]);
    g.lineDashOffset = -theta * 22; /* les tirets avancent du nord vers le sud */
    for (const s of [-1, 1]) {
      for (const ampleur of [30, 52, 74]) {
        g.beginPath();
        g.moveTo(44, s * 6);
        g.bezierCurveTo(44 + ampleur * .7, s * ampleur, -44 - ampleur * .7, s * ampleur, -44, s * 6);
        g.stroke();
      }
    }
    g.setLineDash([]);
    g.globalAlpha = 1;
    for (const [x, couleur, pole] of [[18, "#c0392b", "N"], [-46, "#2a5d9f", "S"]]) {
      g.fillStyle = couleur; g.fillRect(x, -15, 28, 30);
      g.fillStyle = "#fff"; g.font = "bold 14px 'Plex Mono', monospace"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(pole, x + 14, 1);
    }
    /* la bobine d'excitation, au centre */
    g.fillStyle = FICHE; g.fillRect(-18, -20, 36, 40);
    g.strokeStyle = "#c8881a"; g.lineWidth = 3;
    g.shadowColor = "#f0b429"; g.shadowBlur = regime * 16;
    for (let x = -15; x <= 12; x += 6) trait(g, [x, -19], [x + 4, 19]);
    g.restore();

    /* alimentation 12 V et courants des phases */
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.strokeStyle = ENCRE; g.lineWidth = 2;
    g.strokeRect(248, 20, 58, 30); g.strokeRect(256, 15, 8, 5); g.strokeRect(290, 15, 8, 5);
    g.fillStyle = ENCRE; g.font = "bold 13px 'Plex Mono', monospace";
    g.fillText("+", 256, 32); g.fillText("\u2212", 290, 32); g.fillText("12 V", 261, 46);
    /* les fils partent des bornes et descendent entre les bobines W et V' :
       du + vers la bobine du rotor, puis retour au \u2212 */
    g.setLineDash([5, 5]); g.lineDashOffset = -theta * 30;
    g.strokeStyle = "#c0392b";
    trait(g, [260, 15], [260, 12], [X + 7, 12], [X + 7, Y - 21]);
    g.strokeStyle = BLEU;
    trait(g, [X - 7, Y - 21], [X - 7, 5], [294, 5], [294, 15]);
    g.setLineDash([]);
    PHASES.forEach(([, couleur], k) => {
      g.strokeStyle = couleur; g.lineWidth = 2;
      g.beginPath();
      for (let x = 0; x <= 68; x += 2) {
        const y = 140 - Math.cos(theta - k * Math.PI * 2 / 3 + (x - 68) / 16) * 30 * regime;
        x ? g.lineTo(240 + x, y) : g.moveTo(240 + x, y);
      }
      g.stroke();
    });
    g.fillStyle = BLEU; g.font = "12px 'Plex Mono', monospace";
    g.fillText(tr(marche ? "en marche" : "cliquez"), 238, 244);
  });
  if (alt) alt.c.addEventListener("click", () => {
    marche = !marche;
    if (calme) { regime = marche ? 1 : 0; theta += .7; } /* sans animation : une image par clic */
    alt.relancer();
  });
})();
