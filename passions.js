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

  /* --- jeu : une piste de cuivre qui ramasse des composants --- */
  const N = 16, M = 9, CASE = 20;
  let piste, sens, prochain, cible, score, record = 0, joue = false, horloge = 0, message = "cliquez pour jouer";
  function poser() {
    do cible = [Math.random() * N | 0, Math.random() * M | 0];
    while (piste.some(p => p[0] === cible[0] && p[1] === cible[1]));
  }
  function depart() {
    piste = [[4, 4], [3, 4], [2, 4]]; sens = prochain = [1, 0]; score = 0; poser();
  }
  depart();
  function pas() {
    sens = prochain;
    const tete = [(piste[0][0] + sens[0] + N) % N, (piste[0][1] + sens[1] + M) % M];
    if (piste.slice(0, -1).some(p => p[0] === tete[0] && p[1] === tete[1])) {
      joue = false; message = "court-circuit ! cliquez pour rejouer"; return;
    }
    piste.unshift(tete);
    if (tete[0] === cible[0] && tete[1] === cible[1]) { record = Math.max(record, ++score); poser(); }
    else piste.pop();
  }
  const jeu = scene("jeu", (g, dt, c) => {
    if (joue) {
      horloge += dt;
      if (horloge > .15) { horloge = 0; pas(); }
    }
    g.fillStyle = "#173f33"; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#2c6150";
    for (let x = 0; x < N; x++) for (let y = 0; y < M; y++) g.fillRect(x * CASE + 9, y * CASE + 9, 2, 2);
    const centre = p => [p[0] * CASE + 10, p[1] * CASE + 10];
    g.strokeStyle = "#e08a4a"; g.lineWidth = 7;
    for (let i = 1; i < piste.length; i++) {
      /* pas de trait quand la piste passe d'un bord à l'autre */
      if (Math.abs(piste[i][0] - piste[i - 1][0]) + Math.abs(piste[i][1] - piste[i - 1][1]) === 1)
        trait(g, centre(piste[i - 1]), centre(piste[i]));
    }
    g.fillStyle = "#f3d27a";
    g.beginPath(); g.arc(...centre(piste[0]), 6, 0, 7); g.fill();
    const [cx, cy] = centre(cible);
    g.strokeStyle = "#fff"; g.lineWidth = 2;
    trait(g, [cx - 9, cy], [cx - 5, cy]); trait(g, [cx + 5, cy], [cx + 9, cy]); g.strokeRect(cx - 5, cy - 4, 10, 8);
    g.fillStyle = "#fff"; g.font = "13px 'Plex Mono', monospace";
    g.fillText(score + " composant" + (score > 1 ? "s" : "") + " · record " + record, 8, 16);
    if (!joue) { g.textAlign = "center"; g.fillText(message, c.width / 2, c.height / 2 - 14); g.textAlign = "left"; }
  });
  if (jeu) {
    const lancer = () => {
      if (!joue) { depart(); joue = true; }
      jeu.relancer();
    };
    const tourner = (x, y) => {
      if (x !== -sens[0] || y !== -sens[1]) prochain = [x, y];
      lancer();
    };
    /* avec « moins d'animations », le jeu reste jouable à la demande */
    if (calme) setInterval(() => { if (joue) { horloge = 1; jeu.relancer(); } }, 200);
    jeu.c.addEventListener("click", () => { jeu.c.focus(); lancer(); });
    jeu.c.addEventListener("keydown", e => {
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (d) { e.preventDefault(); tourner(...d); }
    });
    document.querySelectorAll(".croix button").forEach(b =>
      b.addEventListener("click", () => tourner(...b.dataset.d.split(",").map(Number))));
  }

  /* --- webcomics : les cases apparaissent une à une --- */
  const planche = document.querySelector(".planche");
  if (planche) {
    const cases = [...planche.querySelectorAll("li")];
    const bouton = document.getElementById("suite");
    let n = 1;
    const montrer = () => {
      cases.forEach((li, i) => li.hidden = i !== n - 1);
      bouton.textContent = n < cases.length ? "Case suivante (" + n + "/" + cases.length + ")" : "Relire";
    };
    bouton.addEventListener("click", () => { n = n % cases.length + 1; montrer(); });
    montrer();
  }
})();
