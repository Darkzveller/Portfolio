/* Filtres des projets et apparition au défilement. */
(() => {
  "use strict";
  const boutons = document.querySelectorAll(".filtres button");
  const projets = document.querySelectorAll(".projet");

  boutons.forEach(b => b.addEventListener("click", () => {
    boutons.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    const f = b.dataset.f;
    projets.forEach(p => {
      p.hidden = f !== "tout" && !p.dataset.t.split(" ").includes(f);
      p.classList.add("vu");
    });
  }));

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
