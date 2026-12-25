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
