import { db } from "./nidmegent-admin/firebase-config.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const labels = {announcement:"ANNOUNCEMENT",event:"EVENTS",valorant:"VALORANT"};
const paragraph = text => String(text || "").split(/\n{2,}/).map(p => `<p>${esc(p).replaceAll("\n","<br>")}</p>`).join("");
async function init() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) { $("articleTitle").textContent = "ARTICLE NOT FOUND"; return; }
  try {
    const snap = await getDoc(doc(db, "news", id));
    if (!snap.exists() || snap.data().status !== "published") throw new Error("not found");
    const n = snap.data();
    document.title = `${n.title} | Nidmegent Esports`;
    const category = n.categoryLabel || labels[n.category] || "NIDMEGENT NEWS";
    $("articleCategory").textContent = category;
    $("articleTitle").textContent = n.title || "NEWS";
    $("sidebarCategory").textContent = category;
    $("sidebarDate").textContent = String(n.date || "").replaceAll("-", ".");
    $("articleTitle").style.textAlign = n.textPosition || "left";
    const leads = Array.isArray(n.leads) ? n.leads : (n.lead ? [n.lead] : []);
    $("articleLeads").innerHTML = leads.map(text => paragraph(text)).join("");
    $("articleLeads").style.textAlign = n.textPosition || "left";
    const sections = Array.isArray(n.sections) ? n.sections : (n.body ? [{heading:"",body:n.body}] : []);
    const images = Array.isArray(n.images) ? n.images : (n.image ? [{url:n.image,positionX:n.imagePositionX,positionY:n.imagePositionY}] : []);
    let content = "";
    const count = Math.max(sections.length, images.length);
    for (let i = 0; i < count; i++) {
      if (images[i]?.url) {
        content += `<figure class="managed-image"><img src="${esc(images[i].url)}" alt="${esc(images[i].caption || n.title || "")}" style="object-position:${esc(images[i].positionX || "center")} ${esc(images[i].positionY || "center")}">${images[i].caption ? `<figcaption>${esc(images[i].caption)}</figcaption>` : ""}</figure>`;
      }
      if (sections[i]) {
        const section = sections[i];
        content += `<section class="article-section">${section.heading ? `<h2>${esc(section.heading)}</h2>` : ""}${paragraph(section.body)}</section>`;
      }
    }
    $("articleBody").innerHTML = content;
    $("articleBody").style.textAlign = n.bodyPosition || "left";
    $("shareX").href = `https://x.com/intent/post?text=${encodeURIComponent(n.title || "Nidmegent Esports NEWS")}&url=${encodeURIComponent(location.href)}`;
  } catch (error) {
    console.error(error);
    $("articleTitle").textContent = "ARTICLE NOT FOUND";
    $("articleLeads").textContent = "記事が見つからないか、公開されていません。";
  }
}
$("copyArticle").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(location.href); $("copyArticle").innerHTML = '<i class="ri-check-line"></i>'; }
  catch { alert("リンクをコピーできませんでした。"); }
});
init();
