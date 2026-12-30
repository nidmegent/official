import { db } from "./firebase-config.js";
import { collection, doc, getDoc, getDocs, query, where, Timestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const $ = id => document.getElementById(id);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// URLを安全な外部リンクに変換。HTMLは先にエスケープしている。
function linkifyEscaped(text) {
  return text.replace(/(https?:\/\/[^\s<]+|www\.[^\s<]+)/gi, raw => {
    let url = raw;
    let trailing = "";
    while (/[),.!?、。）」』】]$/.test(url)) {
      trailing = url.slice(-1) + trailing;
      url = url.slice(0, -1);
    }
    const href = url.startsWith("www.") ? `https://${url}` : url;
    return `<a href="${href}" target="_blank" rel="noopener noreferrer">${url}</a>${trailing}`;
  });
}
function paragraph(text) {
  return String(text || "").split(/\n{2,}/).map(part => `<p>${linkifyEscaped(esc(part)).replaceAll("\n", "<br>")}</p>`).join("");
}
function dateValue(value) {
  if (value?.toDate) return value.toDate().toISOString().slice(0,10);
  return String(value || "");
}
function setNavigation(items, currentId) {
  const index = items.findIndex(item => item.id === currentId);
  const previous = index >= 0 ? items[index + 1] : null;
  const next = index > 0 ? items[index - 1] : null;
  if (previous) {
    const el = $("previousArticle");
    el.href = previous.legacyPath || `news-article.html?id=${encodeURIComponent(previous.id)}`;
    el.hidden = false;
  }
  if (next) {
    const el = $("nextArticle");
    el.href = next.legacyPath || `news-article.html?id=${encodeURIComponent(next.id)}`;
    el.hidden = false;
  }
}
async function init() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) { $("articleTitle").textContent = "ARTICLE"; return; }
  try {
    const now = Timestamp.now();
    const [snap, publishedSnap, scheduledSnap] = await Promise.all([
      getDoc(doc(db, "news", id)),
      getDocs(query(collection(db, "news"), where("status", "==", "published"))),
      getDocs(query(collection(db, "news"), where("status", "==", "scheduled"), where("publishAt", "<=", now)))
    ]);
    if (!snap.exists()) throw new Error("記事が見つからないか、公開されていません。");
    const n = snap.data();
    const isPublished = n.status === "published";
    const isDueScheduled = n.status === "scheduled" && n.publishAt?.toDate && n.publishAt.toDate() <= new Date();
    if (!isPublished && !isDueScheduled) throw new Error("記事が見つからないか、公開されていません。");
    document.title = `ARTICLE | Nidmegent Esports`;
    $("articleTitle").textContent = "ARTICLE";
    $("articleLeads").textContent = "Nidmegent Esportsに関する最新のお知らせをお届けします。";
    $("sidebarCategory").textContent = "NIDMEGENT NEWS";
    $("sidebarDate").textContent = dateValue(n.date).replaceAll("-", ".");

    const sections = Array.isArray(n.sections) ? n.sections : (n.body ? [{heading:"", body:n.body}] : []);
    const images = Array.isArray(n.images) ? n.images : (n.image ? [{url:n.image, positionX:n.imagePositionX, positionY:n.imagePositionY}] : []);
    let content = "";
    const count = Math.max(sections.length, images.length);
    for (let i = 0; i < count; i++) {
      if (images[i]?.url) {
        content += `<figure class="managed-image"><img src="${esc(images[i].url)}" alt="${esc(images[i].caption || "Nidmegent Esports NEWS")}" style="object-position:${esc(images[i].positionX || "center")} ${esc(images[i].positionY || "center")}">${images[i].caption ? `<figcaption>${esc(images[i].caption)}</figcaption>` : ""}</figure>`;
      }
      if (sections[i]) {
        const section = sections[i];
        content += `<section class="article-section">${section.heading ? `<h2>${esc(section.heading)}</h2>` : ""}${paragraph(section.body)}</section>`;
      }
    }
    $("articleBody").innerHTML = content;
    $("articleBody").style.textAlign = n.bodyPosition || "left";
    $("shareX").href = `https://x.com/intent/post?text=${encodeURIComponent("Nidmegent Esports NEWS")}&url=${encodeURIComponent(location.href)}`;

    const published = [...publishedSnap.docs, ...scheduledSnap.docs]
      .map(d => ({id:d.id, ...d.data()}))
      .filter(item => item.status === "published" || (item.status === "scheduled" && item.publishAt?.toDate && item.publishAt.toDate() <= new Date()))
      .sort((a,b) => dateValue(b.date).localeCompare(dateValue(a.date)));
    setNavigation(published, id);
  } catch (error) {
    console.error(error);
    $("articleTitle").textContent = "ARTICLE";
    $("articleBody").innerHTML = '<p>記事が見つからないか、公開されていません。</p>';
  }
}
$("copyArticle")?.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(location.href); $("copyArticle").innerHTML = '<i class="ri-check-line"></i>'; }
  catch { alert("リンクをコピーできませんでした。"); }
});
init();
