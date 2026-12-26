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

  /* --- outils pour les grandes figures --- */

  function trait(...p) {
    ctx.beginPath();
    p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]));
    ctx.stroke();
  }
  function rond(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); }
  function disque(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }

  /* point qui parcourt un fil, k entre 0 et 1 */
  function impulsion(points, k) {
    const long = points.slice(1).map((q, i) => Math.hypot(q[0] - points[i][0], q[1] - points[i][1]));
    let d = (k % 1) * long.reduce((a, b) => a + b, 0), i = 0;
    while (d > long[i]) d -= long[i++];
    const t = d / long[i];
    disque(points[i][0] + (points[i + 1][0] - points[i][0]) * t, points[i][1] + (points[i + 1][1] - points[i][1]) * t, 3.5);
  }

  /* bloc arrondi avec un voile de couleur */
  function bloc(x, y, l, h) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, l, h, 10) : ctx.rect(x, y, l, h);
    ctx.save();
    ctx.globalAlpha *= .2;
    ctx.fillStyle = CUIVRE;
    ctx.fill();
    ctx.restore();
    ctx.stroke();
  }

  /* signal carré qui défile dans un cercle */
  function oscillateur(x, y, f) {
    bloc(x - 26, y - 26, 52, 52);
    const p = [];
    for (let i = -18; i <= 18; i++) p.push([x + i, y - Math.sign(Math.sin((i / 36 * f - temps) * Math.PI * 2) || 1) * 10]);
    trait(...p);
  }

  /* schéma bloc d'une PLL qui multiplie la fréquence par N */
  function pllBlocs(r) {
    const n = 1 + Math.floor(temps / 2.5) % 9;
    ctx.scale(r / 200, r / 200);
    ctx.translate(-200, -122);
    ctx.font = "13px 'Plex Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    oscillateur(34, 110, 2);
    bloc(96, 82, 62, 70);
    /* porte XOR : le comparateur de phase */
    ctx.beginPath();
    ctx.moveTo(114, 99); ctx.quadraticCurveTo(128, 117, 114, 135);
    ctx.moveTo(120, 99); ctx.quadraticCurveTo(134, 117, 120, 135);
    ctx.quadraticCurveTo(140, 135, 148, 117); ctx.quadraticCurveTo(140, 99, 120, 99);
    ctx.stroke();
    bloc(180, 24, 70, 56);
    trait([190, 44], [195, 44], [198, 38], [204, 50], [210, 38], [216, 50], [219, 44], [240, 44]);
    trait([228, 44], [228, 53]); trait([220, 53], [236, 53]); trait([220, 58], [236, 58]); trait([228, 58], [228, 68]);
    oscillateur(302, 118, Math.min(1.4 + n * .5, 6));
    bloc(180, 180, 70, 52);
    ctx.fillText("÷ " + n, 215, 206);

    const aller = [[60, 110], [96, 110]];
    const vers = [[158, 117], [170, 117], [170, 52], [180, 52]];
    const tension = [[250, 52], [266, 52], [266, 118], [276, 118]];
    const sortie = [[328, 118], [395, 118]];
    const retour = [[356, 118], [356, 206], [250, 206]];
    const boucle = [[180, 206], [78, 206], [78, 128], [96, 128]];
    [aller, vers, tension, sortie, retour, boucle].forEach(f => trait(...f));
    for (const [x, y] of [[96, 110], [180, 52], [276, 118], [395, 118], [250, 206], [96, 128]]) {
      const gauche = x === 250;
      trait([x + (gauche ? 7 : -7), y - 4], [x, y], [x + (gauche ? 7 : -7), y + 4]);
    }

    ctx.setLineDash([5, 5]);
    ctx.strokeRect(84, 74, 260, 94);
    ctx.setLineDash([]);

    ctx.fillText("CD4046", 205, 156);
    ctx.fillText("CD4017", 215, 244);
    ctx.fillText(tr("filtre RC"), 215, 12);
    ctx.fillText("100 Hz", 40, 70);
    ctx.fillText(n * 100 + " Hz", 376, 100);

    ctx.fillStyle = CUIVRE;
    impulsion(aller, temps * 1.3);
    impulsion(vers, temps * .9);
    impulsion(tension, temps * .9 + .5);
    impulsion(retour, temps * .7);
    impulsion(boucle, temps * .7 + .5);
  }

  function eolienne(r, c) {
    const moyeu = -r * .35;
    trait([-r * .07, r], [-r * .025, moyeu], [r * .025, moyeu], [r * .07, r]);
    trait([-r * .35, r], [r * .35, r]);
    c.angle = (c.angle || 0) + c.dt * (1 + c.chaud * 6);
    ctx.save();
    ctx.translate(0, moyeu);
    ctx.rotate(c.angle);
    for (let i = 0; i < 3; i++) {
      ctx.rotate(Math.PI * 2 / 3);
      ctx.beginPath();
      ctx.moveTo(0, -r * .06);
      ctx.quadraticCurveTo(r * .14, -r * .25, r * .012, -r * .66);
      ctx.quadraticCurveTo(-r * .04, -r * .3, -r * .03, -r * .05);
      ctx.stroke();
    }
    ctx.restore();
    rond(0, moyeu, r * .055);
  }

  function voiture(r, c) {
    ctx.scale((c.derive.x < 0 ? -1 : 1) * r / 100, r / 100);
    /* carrosserie, avant à droite */
    ctx.beginPath();
    ctx.moveTo(-78, 22);
    ctx.lineTo(-96, 20); ctx.quadraticCurveTo(-100, -6, -82, -10);
    ctx.quadraticCurveTo(-52, -42, -8, -42); ctx.quadraticCurveTo(28, -42, 48, -13);
    ctx.quadraticCurveTo(94, -8, 98, 6); ctx.quadraticCurveTo(100, 22, 88, 22);
    ctx.lineTo(80, 22);
    ctx.moveTo(44, 22); ctx.lineTo(-42, 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-68, -12); ctx.quadraticCurveTo(-46, -35, -10, -35);
    ctx.quadraticCurveTo(20, -35, 38, -13); ctx.closePath();
    ctx.stroke();
    trait([-10, -35], [-10, -13]);
    /* batterie sous le plancher */
    ctx.strokeRect(-40, 8, 80, 11);
    const niveau = 1 + Math.floor(temps * 1.5) % 6;
    for (let i = 0; i < niveau; i++) ctx.fillRect(-37 + i * 12.8, 10.5, 10, 6);
    /* éclair */
    trait([-72, -4], [-80, 6], [-73, 6], [-78, 15]);
    for (const x of [-60, 62]) {
      rond(x, 22, 17);
      rond(x, 22, 6);
      for (let i = 0; i < 5; i++) {
        const a = temps * 3 + i * Math.PI * .4;
        trait([x + Math.cos(a) * 6, 22 + Math.sin(a) * 6], [x + Math.cos(a) * 15, 22 + Math.sin(a) * 15]);
      }
    }
  }

  /* image en couleurs (PCB, schéma), r = demi-largeur */
  function figure(img, r) {
    if (!img.naturalWidth) return;
    const h = r * img.naturalHeight / img.naturalWidth;
    ctx.drawImage(img, -r, -h, r * 2, h * 2);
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

  /* --- transistors --- */

  function texte(t, x, y) { ctx.font = "13px 'Plex Mono', monospace"; ctx.textAlign = "center"; ctx.fillText(t, x, y); }

  /* MOSFET centré en (x, y) : drain en haut, source en bas, grille à gauche */
  function mos(x, y, p, passant) {
    if (p) { trait([x - 34, y], [x - 20, y]); rond(x - 16, y, 4); }
    else trait([x - 34, y], [x - 12, y]);
    trait([x - 12, y - 16], [x - 12, y + 16]);
    for (const d of [-14, 0, 14]) trait([x - 5, y + d - 5], [x - 5, y + d + 5]);
    const haut = [[x + 14, y - 30], [x + 14, y - 14], [x - 5, y - 14]];
    const bas = [[x - 5, y + 14], [x + 14, y + 14], [x + 14, y + 30]];
    trait(...haut); trait(...bas);
    if (!passant) return;
    ctx.save();
    ctx.fillStyle = CUIVRE;
    impulsion([...haut, ...bas], temps * .8);
    impulsion([...haut, ...bas], temps * .8 + .5);
    ctx.restore();
  }

  function transistor(r, p) {
    ctx.scale(r / 45, r / 45);
    const g = Math.floor(temps / 2 + (p ? .5 : 0)) % 2;
    const passant = p ? !g : !!g;
    mos(4, 0, p, passant);
    texte(p ? "PMOS" : "NMOS", 0, -38);
    texte("G=" + g + tr(passant ? " passant" : " bloqué"), 0, 46);
  }

  /* inverseur : un PMOS au-dessus d'un NMOS */
  function inverseur(r) {
    ctx.scale(r / 75, r / 75);
    const e = Math.floor(temps / 2) % 2;
    mos(0, -30, true, !e);
    mos(0, 30, false, !!e);
    trait([-34, -30], [-34, 30]); trait([-58, 0], [-34, 0]); trait([14, 0], [50, 0]);
    trait([2, -60], [26, -60]);
    trait([4, 60], [24, 60]); trait([8, 65], [20, 65]); trait([12, 70], [16, 70]);
    texte("VDD", 14, -66);
    texte("E=" + e, -62, -8);
    texte("S=" + (1 - e), 52, -8);
    texte(tr("inverseur CMOS"), 0, 88);
  }

  /* NAND : deux PMOS en parallèle, deux NMOS en série */
  function nand(r) {
    ctx.scale(r / 100, r / 100);
    ctx.translate(0, -12);
    const k = Math.floor(temps / 2) % 4, a = k >> 1, b = k & 1;
    mos(-40, -45, true, !a);
    mos(40, -45, true, !b);
    mos(0, 15, false, !!a);
    mos(0, 75, false, !!b);
    trait([-26, -75], [54, -75]); trait([-26, -15], [80, -15]);
    trait([14, 105], [14, 112]); trait([2, 112], [26, 112]); trait([8, 117], [20, 117]);
    texte("A=" + a, -86, -42); texte("B=" + b, -6, -42);
    texte("A", -44, 20); texte("B", -44, 80);
    texte("VDD", 14, -82);
    texte("S=" + (a && b ? 0 : 1), 88, -22);
    texte("NAND CMOS", 0, 134);
  }

  /* --- ESP32 --- */
  function esp32(r) {
    ctx.scale(r / 60, r / 60);
    ctx.strokeRect(-36, -48, 72, 100);
    trait([-28, -30], [-28, -42], [-18, -42], [-18, -34], [-8, -34], [-8, -42], [2, -42], [2, -34], [12, -34], [12, -42], [28, -42]);
    ctx.strokeRect(-26, -20, 52, 56);
    texte("ESP32", 0, 12);
    for (let y = -16; y <= 40; y += 8) { trait([-44, y], [-36, y]); trait([36, y], [44, y]); }
    for (let x = -24; x <= 24; x += 8) trait([x, 52], [x, 60]);
    /* ondes Wi-Fi */
    ctx.strokeStyle = CUIVRE;
    const n = Math.floor(temps * 2) % 4;
    for (let i = 1; i <= n; i++) {
      ctx.beginPath();
      ctx.arc(0, -52, i * 10, Math.PI * 1.25, Math.PI * 1.75);
      ctx.stroke();
    }
  }

  /* --- STM32 : boîtier carré à broches sur les quatre côtés --- */
  function stm32(r) {
    ctx.scale(r / 60, r / 60);
    ctx.strokeRect(-40, -40, 80, 80);
    rond(-30, -30, 4); /* repère de la broche 1 */
    for (let i = -30; i <= 30; i += 7.5) {
      trait([i, -40], [i, -50]); trait([i, 40], [i, 50]);
      trait([-40, i], [-50, i]); trait([40, i], [50, i]);
    }
    texte("STM32", 0, 2);
    texte("F103", 0, 18);
    /* une broche en sortie fait clignoter une LED */
    trait([50, 0], [64, 0]);
    rond(71, 0, 7);
    if (Math.floor(temps * 2) % 2) { ctx.fillStyle = CUIVRE; disque(71, 0, 5); }
  }

  /* --- gyropode : un pendule inversé qui se rattrape --- */
  function gyropode(r, c) {
    ctx.scale(r / 60, r / 60);
    c.th = c.th || 0; c.om = c.om || 0;
    const poussee = (c.vx - c.derive.x) * .09 + Math.sin(temps * 2.3) * .5;
    c.om += (poussee - 38 * c.th - 3.2 * c.om) * c.dt;
    c.th = Math.max(-.7, Math.min(.7, c.th + c.om * c.dt));
    const roue = c.th * 26; /* la roue part sous la chute pour la rattraper */
    trait([-60, 56], [60, 56]);
    ctx.save();
    ctx.translate(roue, 36);
    rond(0, 0, 20); rond(0, 0, 5);
    for (let i = 0; i < 4; i++) {
      const a = roue / 20 + i * Math.PI / 2;
      trait([Math.cos(a) * 5, Math.sin(a) * 5], [Math.cos(a) * 19, Math.sin(a) * 19]);
    }
    ctx.rotate(c.th);
    trait([-14, 0], [-14, -74]); trait([14, 0], [14, -74]);
    for (const y of [-26, -50, -74]) ctx.strokeRect(-24, y - 3, 48, 6);
    ctx.strokeRect(-8, -63, 16, 10);
    ctx.restore();
    texte(tr("gyropode"), 0, 74);
  }

  /* --- robot de la Coupe, vu de dessus sur sa table --- */
  function robot(r) {
    ctx.scale(r / 100, r / 100);
    ctx.strokeRect(-100, -66, 200, 132);
    ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.ellipse(0, 0, 66, 38, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    for (const [x, y] of [[-82, -50], [-70, -50], [82, 50], [70, 50], [0, -6], [0, 6]]) rond(x, y, 5);
    ctx.strokeRect(-100, 34, 30, 32); ctx.strokeRect(70, -66, 30, 32);
    const u = temps * .7;
    ctx.save();
    ctx.translate(Math.cos(u) * 66, Math.sin(u) * 38);
    ctx.rotate(Math.atan2(Math.cos(u) * 38, -Math.sin(u) * 66));
    ctx.strokeRect(-19, -17, 38, 34);
    ctx.fillRect(-9, -23, 18, 6); ctx.fillRect(-9, 17, 18, 6); /* roues */
    trait([19, -8], [27, -13]); trait([19, 8], [27, 13]); /* pinces */
    ctx.fillStyle = "#c0392b"; disque(-4, 0, 6); /* arrêt d'urgence */
    ctx.restore();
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

  const dessins = {};
  for (const [type, fichier] of [["pcb", "pcb"], ["schema", "pll-schema"]]) {
    dessins[type] = new Image();
    dessins[type].onload = () => { if (fige) dessiner(); };
    dessins[type].src = "assets/fond/" + fichier + ".svg";
  }

  /* grandes figures : demi-largeur et position de départ sur grand écran */
  const GRANDS = {
    pcb: { r: 80, x: .6, y: .2 },
    pll: { r: 175, x: .76, y: .39 },
    schema: { r: 185, x: .75, y: .76 },
    eolienne: { r: 90, x: .92, y: .18 },
    voiture: { r: 95, x: .52, y: .9 },
    robot: { r: 85, x: .38, y: .16 },
    nand: { r: 70, x: .3, y: .8 },
    inverseur: { r: 62, x: .93, y: .54 },
    esp32: { r: 52, x: .55, y: .55 },
    gyro: { r: 55, x: .9, y: .86 },
    stm32: { r: 56, x: .2, y: .46 },
    nmos: { r: 42, x: .08, y: .24 },
    pmos: { r: 42, x: .09, y: .68 }
  };

  function creer(type, i) {
    const special = type !== "symbole";
    const grand = GRANDS[type];
    const echelle = L < 760 ? .6 : 1;
    const r = grand ? grand.r * echelle : special ? 36 : hasard(22, 38);
    const vmax = grand ? 7 : 16;
    const vx = hasard(-vmax, vmax), vy = hasard(-vmax, vmax);
    return {
      dt: 0,
      type, img: images[i % images.length], r,
      x: grand ? grand.x * L : hasard(r, L - r), y: grand ? grand.y * H : hasard(r, H - r),
      vx, vy, derive: { x: vx, y: vy },
      a: special ? 0 : hasard(-.5, .5), va: 0,
      chaud: 0 /* passe au cuivre quand on le bouscule */
    };
  }

  function peupler() {
    /* moins de petits symboles, pour laisser la place aux grandes figures */
    const nb = Math.max(8, Math.min(16, Math.round(L * H / 70000)));
    /* petit écran : on garde l'essentiel */
    const absents = L < 760 ? ["nand", "nmos", "pmos", "schema"] : [];
    const speciaux = [...Object.keys(GRANDS).filter(t => !absents.includes(t)), "horloge", "scope", "pile", "sinus"];
    if (L > 900) speciaux.push("horloge");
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
        const min = (a.r + b.r) * .85, d2 = dx * dx + dy * dy;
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
      ctx.globalAlpha = (c.type === "schema" ? .6 : GRANDS[c.type] ? .46 : .34) + c.chaud * .45;
      const couleur = c.chaud > .15 ? CUIVRE : ENCRE;
      ctx.strokeStyle = ctx.fillStyle = couleur;
      ctx.lineWidth = 1.8;
      if (c.type === "horloge") horloge(c.r);
      else if (c.type === "pll") pllBlocs(c.r);
      else if (c.type === "schema" || c.type === "pcb") figure(dessins[c.type], c.r);
      else if (c.type === "eolienne") eolienne(c.r, c);
      else if (c.type === "voiture") voiture(c.r, c);
      else if (c.type === "robot") robot(c.r);
      else if (c.type === "nand") nand(c.r);
      else if (c.type === "inverseur") inverseur(c.r);
      else if (c.type === "esp32") esp32(c.r);
      else if (c.type === "stm32") stm32(c.r);
      else if (c.type === "gyro") gyropode(c.r, c);
      else if (c.type === "nmos") transistor(c.r, false);
      else if (c.type === "pmos") transistor(c.r, true);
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
      for (const c of corps) c.dt = dt;
      avancer(dt);
      dessiner();
    }
    requestAnimationFrame(boucle);
  }

  /* --- interactions --- */

  const surContenu = e => e.target.closest && e.target.closest("a, button, summary, .fiche, .projet, .chrono li, .barre, footer");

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
