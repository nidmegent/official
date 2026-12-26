import { db } from "./firebase-config.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", async () => {
  const categoryButtons = [...document.querySelectorAll(".blog-category")];
  const grid = document.getElementById("blog-grid");
  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[c]);

  let firestoreCards = [];
  try {
    const snapshot = await getDocs(collection(db, "blogs"));
    const posts = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter((post) => post.status === "published")
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

    firestoreCards = posts.map((post, index) => {
      const dateLabel = post.date
        ? new Date(`${post.date}T00:00:00`).toLocaleDateString("ja-JP", {year:"numeric", month:"2-digit", day:"2-digit"})
        : "";
      const href = `blog/article.html?id=${encodeURIComponent(post.id)}`;
      const image = post.image
        ? `<img src="${escapeHTML(post.image)}" alt="${escapeHTML(post.title)}" loading="lazy">`
        : `<div class="blog-card-image-empty"><span>NIDMEGENT</span><strong>BLOG</strong></div>`;
      const card = document.createElement("a");
      card.className = "blog-card";
      card.href = href;
      card.dataset.category = post.category || "team";
      card.innerHTML = `
        <div class="blog-card__image">${image}<span class="blog-card__number">#${String(index + 1).padStart(3,"0")}</span></div>
        <div class="blog-card__content">
          <div class="blog-card__meta"><span>${escapeHTML(post.categoryLabel || post.category || "BLOG")}</span><time>${escapeHTML(dateLabel)}</time></div>
          <h3>${escapeHTML(post.title)}</h3>
          <p>${escapeHTML(post.summary || "")}</p>
          <span class="blog-card__read">READ MORE<b>→</b></span>
        </div>`;
      grid.append(card);
      return card;
    });
  } catch (error) {
    console.error("BLOG読み込みエラー:", error);
    const notice = document.createElement("p");
    notice.className = "blog-load-error";
    notice.textContent = "新しい記事を読み込めませんでした。時間をおいて再読み込みしてください。";
    grid.append(notice);
  }

  const cards = [...grid.querySelectorAll(".blog-card")];
  const filterTimers = new WeakMap();
  categoryButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      categoryButtons.forEach((item) => item.classList.toggle("active", item === button));
      cards.forEach((card) => {
        clearTimeout(filterTimers.get(card));
        const match = filter === "all" || card.dataset.category === filter;
        if (match) {
          card.style.display = "";
          requestAnimationFrame(() => { card.style.opacity = "1"; card.style.transform = "translateY(0)"; });
        } else {
          card.style.opacity = "0";
          card.style.transform = "translateY(15px)";
          filterTimers.set(card, setTimeout(() => { card.style.display = "none"; }, 300));
        }
      });
    });
  });

  const revealElements = document.querySelectorAll(".blog-card, .featured-blog, .blog-intro__grid, .blog-category");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, instance) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        if (entry.target.classList.contains("blog-card")) {
          entry.target.style.opacity = "1";
          entry.target.style.transform = "translateY(0)";
        }
        instance.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealElements.forEach((element) => observer.observe(element));
  } else {
    revealElements.forEach((element) => {
      element.classList.add("is-visible");
      if (element.classList.contains("blog-card")) { element.style.opacity = "1"; element.style.transform = "translateY(0)"; }
    });
  }

  const categoryLink = document.querySelector(".blog-all-link");
  if (categoryLink) categoryLink.addEventListener("click", (event) => {
    const target = document.querySelector("#categories");
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});
