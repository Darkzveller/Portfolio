/* Fond animé : des composants qui dérivent et qu'on peut bousculer. */
(() => {
  "use strict";
  const canvas = document.getElementById("fond");
  const ctx = canvas.getContext("2d");
  const bouton = document.getElementById("figer");
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ENCRE = "#1f4e79", CUIVRE = "#b4481b";
  const SYMBOLES = [
    "IC-COM-OpAmp", "Source-COM-Battery-Multiple", "Resistor-IEEE-Standard", "Resistor-IEC-Potentiometer",
    "Capacitor-IEC-NonPolarized", "Capacitor-IEC-Polarized", "Inductor-COM-Air", "Diode-COM-LED",
    "Diode-COM-Standard", "Diode-COM-Zener", "Transistor-COM-BJT-NPN", "Transistor-COM-MOSFET-N",
    "IC-COM-Logic-AND", "IC-COM-Logic-Inverter", "IC-COM-Logic-XOR", "IC-COM-FlipFlop-ClockedD",
    "IC-COM-Comparator", "IC-COM-Schmitt", "Miscellaneous-COM-Crystal_Oscillator", "Miscellaneous-COM-ADC",
    "Ground-COM-General", "Source-COM-AC", "Source-COM-Square", "Antenna-COM-Aerial",
    "Transformer-COM-Standard", "Switch-COM-SPST"
  ];

  let L = 0, H = 0, corps = [], ondes = [], fige = calme, dernier = 0, temps = 0;
  const souris = { x: -999, y: -999, vx: 0, vy: 0, t: 0 };
  let tenu = null;

  const hasard = (a, b) => a + Math.random() * (b - a);

  /* Les SVG sont en noir : on les reteinte une fois pour toutes. */
  function teinter(img, couleur) {
    const c = document.createElement("canvas");
    c.width = c.height = 200;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0, 200, 200);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = couleur;
    g.fillRect(0, 0, 200, 200);
    return c;
  }

  /* --- composants dessinés à la main, avec leur propre animation --- */

  function horloge(r) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 7);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      ctx.moveTo(Math.cos(a) * r * .82, Math.sin(a) * r * .82);
      ctx.lineTo(Math.cos(a) * r * .95, Math.sin(a) * r * .95);
    }
    ctx.stroke();
    const d = new Date();
    const aiguille = (tour, long, couleur) => {
      const a = tour * Math.PI * 2 - Math.PI / 2;
      ctx.strokeStyle = couleur;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * long, Math.sin(a) * r * long);
      ctx.stroke();
    };
    aiguille((d.getHours() % 12 + d.getMinutes() / 60) / 12, .48, ENCRE);
    aiguille(d.getMinutes() / 60, .7, ENCRE);
    aiguille(d.getSeconds() / 60, .78, CUIVRE);
  }

  function pll(r) {
    const u = r / 60;
    ctx.save();
    ctx.scale(u, u);
    ctx.font = "13px 'Plex Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [x, y, t] of [[-60, -30, "PFD"], [-5, -30, "LPF"], [50, -30, "VCO"], [-5, 20, "÷N"]]) {
      ctx.strokeRect(x - 20, y - 13, 40, 26);
      ctx.fillText(t, x, y);
    }
    const boucle = [[-102, -30], [-80, -30], [-40, -30], [-25, -30], [15, -30], [30, -30], [70, -30], [88, -30], [88, 20], [15, 20], [-25, 20], [-60, 20], [-60, -17]];
    ctx.beginPath();
    for (let i = 0; i < boucle.length - 1; i += (i < 6 ? 2 : 1)) {
      ctx.moveTo(...boucle[i]);
      ctx.lineTo(...boucle[i + 1]);
    }
    ctx.moveTo(88, -30);
    ctx.lineTo(104, -30);
    ctx.stroke();
    /* l'impulsion qui fait le tour de la boucle */
    const chemin = boucle.slice(6);
    const longueurs = chemin.slice(1).map((p, i) => Math.hypot(p[0] - chemin[i][0], p[1] - chemin[i][1]));
    let s = (temps * 90) % longueurs.reduce((a, b) => a + b, 0);
    let i = 0;
    while (s > longueurs[i]) s -= longueurs[i++];
    const k = s / longueurs[i];
    ctx.fillStyle = CUIVRE;
    ctx.beginPath();
    ctx.arc(chemin[i][0] + (chemin[i + 1][0] - chemin[i][0]) * k, chemin[i][1] + (chemin[i + 1][1] - chemin[i][1]) * k, 4, 0, 7);
    ctx.fill();
    ctx.restore();
  }

  /* petit écran d'oscilloscope : signal d'horloge ou sinus */
  function scope(r, carre) {
    ctx.strokeRect(-r, -r * .6, r * 2, r * 1.2);
    ctx.strokeStyle = CUIVRE;
    ctx.beginPath();
    for (let x = -r + 4; x <= r - 4; x += 2) {
      const s = Math.sin(x / r * 8 - temps * 4);
      const y = (carre ? Math.sign(s) : s) * r * .32;
      x === -r + 4 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function pile(r) {
    ctx.strokeRect(-r, -r * .5, r * 1.85, r);
    ctx.strokeRect(r * .85, -r * .18, r * .15, r * .36);
    const n = 1 + Math.floor(temps * 1.2) % 4;
    ctx.fillStyle = n === 1 ? CUIVRE : ENCRE;
    for (let i = 0; i < n; i++) ctx.fillRect(-r * .88 + i * r * .43, -r * .36, r * .34, r * .72);
  }

  /* --- création --- */

  const images = SYMBOLES.map(nom => {
    const img = new Image();
    img.onload = () => {
      img.bleu = teinter(img, ENCRE);
      img.cuivre = teinter(img, CUIVRE);
      if (fige) dessiner();
    };
    img.src = "assets/symbols/" + nom + ".svg";
    return img;
  });

  function creer(type, i) {
    const special = type !== "symbole";
    const r = special ? (type === "pll" ? 62 : 36) : hasard(22, 38);
    const vx = hasard(-16, 16), vy = hasard(-16, 16);
    return {
      type, img: images[i % images.length], r,
      x: hasard(r, L - r), y: hasard(r, H - r),
      vx, vy, derive: { x: vx, y: vy },
      a: special ? 0 : hasard(-.5, .5), va: 0,
      chaud: 0 /* passe au cuivre quand on le bouscule */
    };
  }

  function peupler() {
    const nb = Math.max(14, Math.min(34, Math.round(L * H / 34000)));
    const speciaux = ["horloge", "pll", "scope", "pile", "sinus"];
    if (L > 900) speciaux.push("horloge", "pll");
    corps = speciaux.map(t => creer(t, 0));
    for (let i = 0; i < nb; i++) corps.push(creer("symbole", i));
  }

  function redimensionner() {
    const d = Math.min(devicePixelRatio || 1, 2);
    const ancienneLargeur = L;
    L = innerWidth; H = innerHeight;
    canvas.width = L * d; canvas.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    /* sur mobile la hauteur change quand la barre d'adresse se replie : on ne repeuple pas */
    if (ancienneLargeur !== L) peupler();
    if (fige) dessiner();
  }

  /* --- physique --- */

  function avancer(dt) {
    for (const c of corps) {
      if (c === tenu) continue;
      const dx = c.x - souris.x, dy = c.y - souris.y;
      const d = Math.hypot(dx, dy) || 1;
      const portee = 110 + c.r;
      if (d < portee) {
        const f = (1 - d / portee) ** 2;
        c.vx += (dx / d * 1900 + souris.vx * 5) * f * dt;
        c.vy += (dy / d * 1900 + souris.vy * 5) * f * dt;
        c.va += (souris.vx * dy - souris.vy * dx) / d * f * dt * .03;
        c.chaud = Math.min(1, c.chaud + f * dt * 12);
      }
      /* retour progressif à la dérive tranquille */
      const retour = 1 - Math.exp(-dt * 1.1);
      c.vx += (c.derive.x - c.vx) * retour;
      c.vy += (c.derive.y - c.vy) * retour;
      c.va *= Math.exp(-dt * 1.5);
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.a += c.va * dt;
      if (c.type !== "symbole") c.a *= Math.exp(-dt * .8);
      c.chaud = Math.max(0, c.chaud - dt * .7);

      const m = c.r * 1.6;
      if (c.x < -m) c.x = L + m; else if (c.x > L + m) c.x = -m;
      if (c.y < -m) c.y = H + m; else if (c.y > H + m) c.y = -m;
    }

    /* les composants se repoussent entre eux */
    for (let i = 0; i < corps.length; i++) {
      for (let j = i + 1; j < corps.length; j++) {
        const a = corps[i], b = corps[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const min = a.r + b.r, d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2), p = (min - d) / d * dt * 8;
        a.vx -= dx * p; a.vy -= dy * p;
        b.vx += dx * p; b.vy += dy * p;
      }
    }

    souris.vx *= Math.exp(-dt * 8);
    souris.vy *= Math.exp(-dt * 8);
    ondes = ondes.filter(o => (o.r += dt * 520) < 260);
  }

  /* --- dessin --- */

  function dessiner() {
    ctx.clearRect(0, 0, L, H);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    /* pistes de circuit entre voisins, coudées à 45° */
    ctx.strokeStyle = CUIVRE;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < corps.length; i++) {
      for (let j = i + 1; j < corps.length; j++) {
        const a = corps[i], b = corps[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d > 170) continue;
        const k = Math.min(Math.abs(dx), Math.abs(dy));
        ctx.globalAlpha = (1 - d / 170) * .4;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + Math.sign(dx) * k, a.y + Math.sign(dy) * k);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    for (const c of corps) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.a);
      ctx.globalAlpha = .34 + c.chaud * .5;
      const couleur = c.chaud > .15 ? CUIVRE : ENCRE;
      ctx.strokeStyle = ctx.fillStyle = couleur;
      ctx.lineWidth = 1.8;
      if (c.type === "horloge") horloge(c.r);
      else if (c.type === "pll") pll(c.r);
      else if (c.type === "scope") scope(c.r, true);
      else if (c.type === "sinus") scope(c.r, false);
      else if (c.type === "pile") pile(c.r);
      else if (c.img.bleu) ctx.drawImage(c.chaud > .15 ? c.img.cuivre : c.img.bleu, -c.r, -c.r, c.r * 2, c.r * 2);
      ctx.restore();
    }

    ctx.strokeStyle = CUIVRE;
    for (const o of ondes) {
      ctx.globalAlpha = 1 - o.r / 260;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function boucle(t) {
    const dt = Math.min((t - dernier) / 1000 || 0, .033);
    dernier = t;
    if (!fige) {
      temps += dt;
      avancer(dt);
      dessiner();
    }
    requestAnimationFrame(boucle);
  }

  /* --- interactions --- */

  const surContenu = e => e.target.closest && e.target.closest("a, button, .fiche, .projet, .chrono li, .barre, footer");

  addEventListener("pointermove", e => {
    const dt = Math.max((e.timeStamp - souris.t) / 1000, .008);
    if (dt < .2) {
      souris.vx = Math.max(-2000, Math.min(2000, (e.clientX - souris.x) / dt));
      souris.vy = Math.max(-2000, Math.min(2000, (e.clientY - souris.y) / dt));
    }
    souris.x = e.clientX; souris.y = e.clientY; souris.t = e.timeStamp;
    if (tenu) {
      tenu.x = e.clientX; tenu.y = e.clientY;
      tenu.vx = souris.vx; tenu.vy = souris.vy;
      tenu.chaud = 1;
    }
  }, { passive: true });

  addEventListener("pointerdown", e => {
    if (fige || surContenu(e)) return;
    souris.x = e.clientX; souris.y = e.clientY; souris.t = e.timeStamp;
    if (e.pointerType === "mouse" && e.button === 0) {
      tenu = corps.find(c => Math.hypot(c.x - e.clientX, c.y - e.clientY) < c.r) || null;
      if (tenu) { e.preventDefault(); return; }
    }
    /* impulsion : tout ce qui est autour est projeté */
    ondes.push({ x: e.clientX, y: e.clientY, r: 8 });
    for (const c of corps) {
      const dx = c.x - e.clientX, dy = c.y - e.clientY, d = Math.hypot(dx, dy) || 1;
      if (d > 260) continue;
      const f = 1 - d / 260;
      c.vx += dx / d * f * 620;
      c.vy += dy / d * f * 620;
      c.va += hasard(-5, 5) * f;
      c.chaud = 1;
    }
  });

  const lacher = () => { tenu = null; };
  addEventListener("pointerup", e => { lacher(); if (e.pointerType !== "mouse") souris.x = souris.y = -999; });
  addEventListener("pointercancel", () => { lacher(); souris.x = souris.y = -999; });
  document.documentElement.addEventListener("pointerleave", () => { souris.x = souris.y = -999; });
  addEventListener("blur", lacher);

  function libelle() {
    bouton.textContent = fige ? "Animer le fond" : "Figer le fond";
    bouton.setAttribute("aria-pressed", String(fige));
  }
  bouton.addEventListener("click", () => { fige = !fige; tenu = null; libelle(); });

  addEventListener("resize", redimensionner);
  libelle();
  redimensionner();
  requestAnimationFrame(boucle);
})();
