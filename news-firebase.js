import { db } from "./firebase-config.js";
import {
  collection, getDocs, query, where, Timestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));

const categoryLabels = {
  announcement: "ANNOUNCEMENT",
  event: "EVENTS",
  valorant: "VALORANT"
};
const grid = document.querySelector(".news-grid");

function getFirstImage(item) {
  const first = Array.isArray(item.images)
    ? item.images.find((image) => image && (image.url || image.image))
    : null;
  if (first) return {
    url: first.url || first.image,
    positionX: first.positionX || "center",
    positionY: first.positionY || "center"
  };
  return item.image ? {
    url: item.image,
    positionX: item.imagePositionX || "center",
    positionY: item.imagePositionY || "center"
  } : null;
}
function normalizeDate(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (value?.toDate) return value.toDate().toISOString().slice(0, 10);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}
function normalizeLegacyPath(value) {
  try {
    const url = new URL(String(value || ""), window.location.href);
    return decodeURIComponent(url.pathname).replace(/^\/+/, "").replace(/\/+/g, "/").toLowerCase();
  } catch {
    return String(value || "").split(/[?#]/, 1)[0].replace(/^\/+/, "").toLowerCase();
  }
}

function makeNewsCard(item) {
  const imageData = getFirstImage(item);
  const image = imageData
    ? `<img src="${escapeHTML(imageData.url)}" alt="${escapeHTML(item.title)}" loading="lazy" style="object-position:${escapeHTML(imageData.positionX)} ${escapeHTML(imageData.positionY)}">`
    : `<div class="news-card__placeholder"><span>NIDMEGENT</span><strong>NEWS</strong></div>`;
  const date = normalizeDate(item.date);
  const category = item.category || "announcement";
  const categoryLabel = item.categoryLabel || categoryLabels[category] || category.toUpperCase();
  const href = item.legacyPath || `news-article.html?id=${encodeURIComponent(item.id)}`;
  return `<article class="news-card news-card--managed" data-category="${escapeHTML(category)}">
    <a href="${escapeHTML(href)}" class="news-card__link">
      <div class="news-card__image">${image}</div>
      <div class="news-card__body">
        <div class="news-card__meta"><time datetime="${escapeHTML(date)}">${escapeHTML(date.replaceAll("-", "."))}</time><span>${escapeHTML(categoryLabel)}</span></div>
        <h3>${escapeHTML(item.title || "タイトル未設定")}</h3>
        <div class="news-card__more">READ MORE <i class="ri-arrow-right-up-line"></i></div>
      </div>
    </a>
  </article>`;
}
async function loadManagedNews() {
  if (!grid) return;
  try {
    const newsRef = collection(db, "news");
    const now = Timestamp.now();
    const [publishedSnap, scheduledSnap] = await Promise.all([
      getDocs(query(newsRef, where("status", "==", "published"))),
      getDocs(query(newsRef, where("status", "==", "scheduled"), where("publishAt", "<=", now)))
    ]);
    const byId = new Map();
    [...publishedSnap.docs, ...scheduledSnap.docs].forEach((docSnap) => {
      const item = { id: docSnap.id, ...docSnap.data() };
      if (item.status === "scheduled" && item.publishAt?.toDate && item.publishAt.toDate() > new Date()) return;
      byId.set(item.id, item);
    });
    const items = [...byId.values()].sort((a, b) =>
      normalizeDate(b.date).localeCompare(normalizeDate(a.date))
    );

    // Remove legacy static cards that are now represented by Firestore.
    // The migrated document's legacyPath is the canonical link for the old article.
    const legacyPaths = new Set(items
      .map((item) => item.legacyPath)
      .filter(Boolean)
      .map((path) => normalizeLegacyPath(path)));
    grid.querySelectorAll(":scope > .news-card").forEach((card) => {
      if (card.classList.contains("news-card--managed")) {
        card.remove();
        return;
      }
      const link = card.querySelector("a[href]");
      if (link && legacyPaths.has(normalizeLegacyPath(link.getAttribute("href")))) {
        card.remove();
      }
    });

    if (items.length) grid.insertAdjacentHTML("afterbegin", items.map(makeNewsCard).join(""));
    document.dispatchEvent(new CustomEvent("managed-news-loaded", { detail: { count: items.length } }));
    console.info(`[Managed News] ${items.length}件を表示しました。`);
  } catch (error) {
    console.error("Managed news load failed:", error);
  }
}
loadManagedNews();
