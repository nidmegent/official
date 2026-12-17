import { db } from "./firebase-config.js";
import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

const categoryLabels = {
  announcement: "ANNOUNCEMENT",
  event: "EVENTS",
  valorant: "VALORANT"
};

const grid = document.querySelector(".news-grid");

// 新形式・旧形式の画像データに対応
function getFirstImage(item) {
  const first = Array.isArray(item.images)
    ? item.images.find((image) => image && (image.url || image.image))
    : null;

  if (first) {
    return {
      url: first.url || first.image,
      positionX: first.positionX || "center",
      positionY: first.positionY || "center"
    };
  }

  return item.image
    ? {
        url: item.image,
        positionX: item.imagePositionX || "center",
        positionY: item.imagePositionY || "center"
      }
    : null;
}

// 日付を統一
function normalizeDate(value) {
  if (!value) return "";

  if (typeof value === "string") return value;

  if (value?.toDate) {
    return value.toDate().toISOString().slice(0, 10);
  }

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  return String(value);
}

// ニュースカード生成
function makeNewsCard(item) {
  const imageData = getFirstImage(item);

  const image = imageData
    ? `
      <img
        src="${escapeHTML(imageData.url)}"
        alt="${escapeHTML(item.title)}"
        loading="lazy"
        style="object-position:${escapeHTML(imageData.positionX)} ${escapeHTML(imageData.positionY)}"
      >
    `
    : `
      <div class="news-card__placeholder">
        <span>NIDMEGENT</span>
        <strong>NEWS</strong>
      </div>
    `;

  const date = normalizeDate(item.date);
  const category = item.category || "announcement";

  const categoryLabel =
    item.categoryLabel ||
    categoryLabels[category] ||
    category.toUpperCase();

  return `
    <article
      class="news-card news-card--managed"
      data-category="${escapeHTML(category)}"
    >
      <a
        href="news-article.html?id=${encodeURIComponent(item.id)}"
        class="news-card__link"
      >
        <div class="news-card__image">
          ${image}
        </div>

        <div class="news-card__body">
          <div class="news-card__meta">
            <time datetime="${escapeHTML(date)}">
              ${escapeHTML(date.replaceAll("-", "."))}
            </time>

            <span>${escapeHTML(categoryLabel)}</span>
          </div>

          <h3>${escapeHTML(item.title || "タイトル未設定")}</h3>

          <div class="news-card__more">
            READ MORE
            <i class="ri-arrow-right-up-line"></i>
          </div>
        </div>
      </a>
    </article>
  `;
}

// Firestoreからニュースを取得
async function loadManagedNews() {
  if (!grid) return;

  try {
    /*
      複合インデックスを必要とする
      where + orderBy の組み合わせを使用せず、
      取得後にJavaScript側で並び替える。
    */

    const snapshot = await getDocs(
      collection(db, "news")
    );

    // 公開記事のみ抽出
    const published = snapshot.docs
      .map((docSnapshot) => ({
        id: docSnapshot.id,
        ...docSnapshot.data()
      }))
      .filter((item) =>
        item.status === "published" ||
        item.status === "公開"
      )
      // 新しい日付順
      .sort((a, b) =>
        normalizeDate(b.date).localeCompare(
          normalizeDate(a.date)
        )
      );

    // 既存の動的記事を削除
    grid
      .querySelectorAll(".news-card--managed")
      .forEach((card) => card.remove());

    // 公開記事を追加
    if (published.length > 0) {
      grid.insertAdjacentHTML(
        "afterbegin",
        published.map(makeNewsCard).join("")
      );
    }

    // 読み込み完了イベント
    document.dispatchEvent(
      new CustomEvent("managed-news-loaded", {
        detail: {
          count: published.length
        }
      })
    );

    console.info(
      `[Managed News] ${published.length}件の公開記事を読み込みました。`
    );

  } catch (error) {
    console.error(
      "Managed news load failed:",
      error
    );
  }
}

// 実行
loadManagedNews();
