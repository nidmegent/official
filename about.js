/* =====================================================
   NIDMEGENT ESPORTS
   ABOUT PAGE JAVASCRIPT
===================================================== */

"use strict";

/* =====================================================
   DOM READY
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    initScrollReveal();

    initAchievements();

    initNumberCounters();

    initSmoothScroll();

});

/* =====================================================
   SCROLL REVEAL
===================================================== */

function initScrollReveal() {
  const targets = document.querySelectorAll(".about-page .reveal");

  if (!targets.length) return;

  if (!("IntersectionObserver" in window)) {
    targets.forEach(element => {
      element.classList.add("is-visible");
    });

    return;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, {
    threshold: 0.12,
    rootMargin: "0px 0px -40px 0px"
  });

  targets.forEach((element, index) => {
    element.style.transitionDelay =
      `${Math.min(index % 4, 3) * 70}ms`;

    observer.observe(element);
  });
}


/* =====================================================
   ACHIEVEMENTS ACCORDION
===================================================== */

function initAchievements() {
  const list = document.querySelector(".about-page .achievement-list");
  if (!list || list.dataset.bound === "true") return;
  list.dataset.bound = "true";

  // Firestoreから後から追加される項目にも対応するイベント委譲
  list.addEventListener("click", (event) => {
    const button = event.target.closest(".achievement-header");
    if (!button || !list.contains(button)) return;

    const item = button.closest(".achievement-item");
    if (!item) return;
    const wasOpen = item.classList.contains("active");

    list.querySelectorAll(".achievement-item").forEach((otherItem) => {
      otherItem.classList.remove("active");
      const otherButton = otherItem.querySelector(".achievement-header");
      if (otherButton) otherButton.setAttribute("aria-expanded", "false");
    });

    if (!wasOpen) {
      item.classList.add("active");
      button.setAttribute("aria-expanded", "true");
    }
  });
}


/* =====================================================
   NUMBER COUNTERS
===================================================== */

function initNumberCounters() {
  const counters = document.querySelectorAll(
    ".about-page .number-card h3[data-count]"
  );

  if (!counters.length) return;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    counters.forEach(counter => {
      const value = Number(counter.dataset.count);

      counter.textContent = value.toLocaleString("ja-JP")
        + (counter.textContent.includes("+") ? "+" : "");
    });

    return;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      const element = entry.target;
      const target = Number(element.dataset.count);

      animateCounter(element, target);

      observer.unobserve(element);
    });
  }, {
    threshold: 0.6
  });

  counters.forEach(counter => {
    observer.observe(counter);
  });
}


function animateCounter(element, target) {
  const duration = 1400;
  const startTime = performance.now();

  function update(now) {
    const progress = Math.min(
      (now - startTime) / duration,
      1
    );

    const eased = 1 - Math.pow(1 - progress, 4);
    const current = Math.round(target * eased);

    const suffix = element.textContent.includes("+") ? "+" : "";

    element.textContent =
      current.toLocaleString("ja-JP") + suffix;

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}


/* =====================================================
   SMOOTH SCROLL
===================================================== */

function initSmoothScroll() {
  document.querySelectorAll(
    '.about-page a[href^="#"]'
  ).forEach(link => {
    link.addEventListener("click", event => {
      const id = link.getAttribute("href");

      if (!id || id === "#") return;

      const target = document.querySelector(id);

      if (!target) return;

      event.preventDefault();

      target.scrollIntoView({
        behavior: window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches ? "auto" : "smooth",
        block: "start"
      });
    });
  });
}
