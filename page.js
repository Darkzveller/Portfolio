/* Apparition au défilement. */
(() => {
  "use strict";
  if (!("IntersectionObserver" in window)) return;
  const guetteur = new IntersectionObserver(entrees => {
    for (const e of entrees) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("vu");
      guetteur.unobserve(e.target);
      /* on retire les classes ensuite pour rendre la main au survol */
      setTimeout(() => e.target.classList.remove("apparait", "vu"), 700);
    }
  }, { rootMargin: "0px 0px -40px" });
  document.querySelectorAll(".fiche, .projet, .chrono li").forEach(el => {
    el.classList.add("apparait");
    guetteur.observe(el);
  });
})();

/* Projets phares : les photos défilent. Pause au survol, si le fond est figé
   ou si le visiteur préfère peu d'animations. */
document.querySelectorAll(".defile").forEach((d, rang) => {
  const images = d.querySelectorAll("img");
  const points = document.createElement("span");
  points.className = "points";
  points.setAttribute("aria-hidden", "true");
  images.forEach(() => points.append(document.createElement("i")));
  d.append(points);
  let n = 0;
  const montrer = () => {
    images.forEach(i => { i.style.transform = "translateX(" + -100 * n + "%)"; });
    [...points.children].forEach((p, k) => p.classList.toggle("actif", k === n));
  };
  montrer();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const tourner = () => {
    const fige = document.querySelector("#figer")?.getAttribute("aria-pressed") === "true";
    if (!fige && !document.hidden && !d.closest("a").matches(":hover")) {
      n = (n + 1) % images.length;
      montrer();
    }
  };
  /* les trois cartes changent l'une après l'autre */
  setTimeout(() => setInterval(tourner, 3600), rang * 1200);
});

/* Galerie : changer de vue. */
document.querySelectorAll(".galerie").forEach(g => {
  const image = g.querySelector("img");
  const boutons = g.querySelectorAll("button");
  boutons.forEach(b => b.addEventListener("click", () => {
    image.src = b.dataset.img;
    boutons.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  }));
});

/* Vidéos : le lecteur YouTube n'est chargé qu'au clic. Page ouverte en double-clic
   (file://), YouTube refuse de s'intégrer : on laisse alors le lien normal. */
if (location.protocol.startsWith("http")) {
  document.querySelectorAll(".video").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    const cadre = document.createElement("div");
    cadre.className = "video";
    const lecteur = document.createElement("iframe");
    lecteur.src = "https://www.youtube-nocookie.com/embed/" + a.dataset.yt + "?autoplay=1" + (a.dataset.debut ? "&start=" + a.dataset.debut : "");
    lecteur.title = a.textContent.trim();
    lecteur.allow = "autoplay; encrypted-media; picture-in-picture";
    lecteur.referrerPolicy = "strict-origin-when-cross-origin";
    lecteur.allowFullscreen = true;
    cadre.append(lecteur);
    a.replaceWith(cadre);
  }));
}

// diapos : les flèches font défiler la bande, le compteur suit
for (const bloc of document.querySelectorAll('.diapos')) {
  const bande = bloc.querySelector('.bande'), compteur = bloc.querySelector('.commandes span');
  const total = bande.children.length;
  const courante = () => Math.round(bande.scrollLeft / bande.clientWidth);
  bande.addEventListener('scroll', () => { compteur.textContent = `${courante() + 1} / ${total}`; }, { passive: true });
  for (const b of bloc.querySelectorAll('[data-sens]'))
    b.addEventListener('click', () => {
      const n = (courante() + Number(b.dataset.sens) + total) % total;
      bande.scrollTo({ left: n * bande.clientWidth });
    });
}
