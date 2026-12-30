/*==================================================
NIDMEGENT NEWS - responsive category filtering
==================================================*/
document.addEventListener("DOMContentLoaded", () => {
  const filterRoot = document.querySelector(".news-filter");
  if (!filterRoot) return;

  const applyFilter = (button) => {
    const filter = button.dataset.filter || "all";
    filterRoot.querySelectorAll(".news-filter__btn").forEach((item) => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    const cards = [...document.querySelectorAll(".news-card")];
    cards.forEach((card, index) => {
      const match = filter === "all" || card.dataset.category === filter;
      card.style.transition = "none";
      if (!match) {
        card.style.opacity = "0";
        card.style.transform = "translateY(12px) scale(.985)";
        card.style.display = "none";
        return;
      }
      card.style.display = "block";
      card.style.opacity = "0";
      card.style.transform = "translateY(16px) scale(.985)";
      requestAnimationFrame(() => {
        window.setTimeout(() => {
          card.style.transition = "opacity .42s ease, transform .42s cubic-bezier(.2,.7,.2,1)";
          card.style.opacity = "1";
          card.style.transform = "translateY(0) scale(1)";
        }, Math.min(index * 42, 320));
      });
    });
  };

  filterRoot.addEventListener("click", (event) => {
    const button = event.target.closest(".news-filter__btn");
    if (button && filterRoot.contains(button)) applyFilter(button);
  });

  const initial = filterRoot.querySelector(".news-filter__btn.active") || filterRoot.querySelector(".news-filter__btn");
  if (initial) {
    filterRoot.querySelectorAll(".news-filter__btn").forEach((item) => item.setAttribute("aria-pressed", String(item === initial)));
  }

  document.addEventListener("managed-news-loaded", () => {
    const active = filterRoot.querySelector(".news-filter__btn.active") || initial;
    if (active) applyFilter(active);
  });
});
