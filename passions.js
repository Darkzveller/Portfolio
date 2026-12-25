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

  /* --- bricolage : l'alternateur qui tourne en moteur --- */
  let marche = false, regime = 0, rotor = 0, t = 0;
  const alt = scene("atelier", (g, dt) => {
    regime += ((marche ? 1 : 0) - regime) * dt * 1.5;
    rotor += regime * dt * 7;
    t += regime * dt;
    g.strokeStyle = ENCRE; g.lineWidth = 3;
    rond(g, 80, 90, 62);
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9;
      g.strokeStyle = [CUIVRE, BLEU, ENCRE][i % 3]; g.lineWidth = 9;
      trait(g, [80 + Math.cos(a) * 42, 90 + Math.sin(a) * 42], [80 + Math.cos(a) * 55, 90 + Math.sin(a) * 55]);
    }
    g.strokeStyle = ENCRE; g.lineWidth = 3;
    rond(g, 80, 90, 30);
    for (let i = 0; i < 6; i++) {
      const a = rotor + i * Math.PI / 3;
      trait(g, [80 + Math.cos(a) * 10, 90 + Math.sin(a) * 10], [80 + Math.cos(a) * 30, 90 + Math.sin(a) * 30]);
    }
    rond(g, 80, 90, 8);
    /* les trois phases envoyées par le contrôleur */
    [CUIVRE, BLEU, ENCRE].forEach((couleur, k) => {
      g.strokeStyle = couleur; g.lineWidth = 2;
      g.beginPath();
      for (let x = 165; x <= 308; x += 3) {
        const y = 90 - Math.sin((x - 165) / 22 - t * 9 - k * Math.PI * 2 / 3) * 34 * regime;
        x === 165 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
    });
    g.fillStyle = BLEU; g.font = "14px 'Plex Mono', monospace";
    g.fillText(marche ? "moteur en marche" : "cliquez pour lancer", 165, 165);
  });
  if (alt) alt.c.addEventListener("click", () => { marche = !marche; if (calme) regime = marche ? 1 : 0; alt.relancer(); });

  /* --- quiz d'histoire --- */
  const questions = document.querySelectorAll(".quiz fieldset");
  let repondu = 0, juste = 0;
  questions.forEach(q => q.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    const boutons = q.querySelectorAll("button");
    boutons.forEach(x => { x.disabled = true; if ("bon" in x.dataset) x.classList.add("bon"); });
    if ("bon" in b.dataset) juste++; else b.classList.add("faux");
    q.querySelector("p").hidden = false;
    if (++repondu === questions.length) document.querySelector(".quiz .score").textContent = juste + " sur " + questions.length;
  })));
})();
