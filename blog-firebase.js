import { db } from "./firebase-config.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const formatDate = (value) => String(value || "").replaceAll("-", ".");

async function loadManagedBlogs() {
  const grid = document.querySelector(".blog-grid");
  if (!grid) return;

  try {
    const snap = await getDocs(query(collection(db, "blogs"), where("status", "==", "published")));
    const items = snap.docs
      .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

    if (!items.length) return;

    grid.innerHTML = items.map((blog, index) => {
      const href = blog.legacyPath || `blog-article.html?id=${encodeURIComponent(blog.id)}`;
      const image = blog.image
        ? `<img src="${esc(blog.image)}" alt="${esc(blog.title)}" loading="lazy">`
        : `<div class="blog-card__image-placeholder"><span>NIDMEGENT</span><strong>BLOG</strong></div>`;
      return `<a href="${esc(href)}" class="blog-card" data-category="${esc(blog.category || "team")}">
        <div class="blog-card__image">${image}<span class="blog-card__number">#${String(index + 1).padStart(3, "0")}</span></div>
        <div class="blog-card__content"><div class="blog-card__meta"><span>${esc(blog.categoryLabel || blog.category || "BLOG")}</span><time>${esc(formatDate(blog.date))}</time></div>
        <h3>${esc(blog.title || "BLOG")}</h3><p>${esc(blog.summary || "")}</p><span class="blog-card__read">READ MORE<b>→</b></span></div>
      </a>`;
    }).join("");

    const cards = [...grid.querySelectorAll(".blog-card")];
    document.querySelectorAll(".blog-category").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".blog-category").forEach((item) => item.classList.toggle("active", item === button));
        const filter = button.dataset.filter;
        cards.forEach((card) => { card.hidden = !(filter === "all" || card.dataset.category === filter); });
      });
    });
  } catch (error) {
    console.error("Managed blogs load failed:", error);
  }
}

loadManagedBlogs();
