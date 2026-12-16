import { db } from "./firebase-config.js";
import { collection, getDocs, query, where, orderBy } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const categoryLabels = { announcement:"ANNOUNCEMENT", event:"EVENTS", valorant:"VALORANT" };
const grid = document.querySelector(".news-grid");

async function loadManagedNews(){
  if(!grid) return;
  try{
    const q = query(collection(db,"news"), where("status","==","published"), orderBy("date","desc"));
    const snap = await getDocs(q);
    const cards = snap.docs.map(d=>({id:d.id,...d.data()}));
    const managed = cards.map(item=>{
      const image = item.image ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}" loading="lazy" style="object-position:${escapeHTML(item.imagePositionX || "center")} ${escapeHTML(item.imagePositionY || "center")}">` : `<div class="news-card__placeholder"><span>NIDMEGENT</span><strong>NEWS</strong></div>`;
      const date = String(item.date || "");
      return `<article class="news-card" data-category="${escapeHTML(item.category || "announcement")}"><a href="news-article.html?id=${encodeURIComponent(item.id)}" class="news-card__link"><div class="news-card__image">${image}</div><div class="news-card__body"><div class="news-card__meta"><time datetime="${escapeHTML(date)}">${escapeHTML(date.replaceAll("-","."))}</time><span>${escapeHTML(item.categoryLabel || categoryLabels[item.category] || item.category || "NEWS")}</span></div><h3>${escapeHTML(item.title)}</h3><div class="news-card__more">READ MORE <i class="ri-arrow-right-up-line"></i></div></div></a></article>`;
    }).join("");
    if(managed) grid.insertAdjacentHTML("afterbegin",managed);
    document.dispatchEvent(new CustomEvent("managed-news-loaded"));
  }catch(error){ console.error("Managed news load failed:",error); }
}
loadManagedNews();
