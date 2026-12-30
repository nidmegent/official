import { db } from "./firebase-config.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=v=>String(v||"").replaceAll("-",".");
async function load(){const grid=document.querySelector(".blog-grid");if(!grid)return;try{
 const snap=await getDocs(query(collection(db,"blogs"),where("status","==","published")));
 const items=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
 if(!items.length)return;
 grid.innerHTML=items.map((b,i)=>{const href=b.legacyPath||`blog-article.html?id=${encodeURIComponent(b.id)}`;const image=b.image?`<img src="${esc(b.image)}" alt="${esc(b.title)}" loading="lazy">`:`<div class="blog-card__image-placeholder"><span>NIDMEGENT</span><strong>BLOG</strong></div>`;return `<a href="${esc(href)}" class="blog-card" data-category="${esc(b.category||"team")}"><div class="blog-card__image">${image}<span class="blog-card__number">#${String(i+1).padStart(3,"0")}</span></div><div class="blog-card__content"><div class="blog-card__meta"><span>${esc(b.categoryLabel||b.category||"BLOG")}</span><time>${esc(date(b.date))}</time></div><h3>${esc(b.title||"BLOG")}</h3><p>${esc(b.summary||"")}</p><span class="blog-card__read">READ MORE<b>→</b></span></div></a>`;}).join("");
 const cards=[...grid.querySelectorAll(".blog-card")];document.querySelectorAll(".blog-category").forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll(".blog-category").forEach(x=>x.classList.toggle("active",x===btn));const filter=btn.dataset.filter;cards.forEach(card=>card.hidden=!(filter==="all"||card.dataset.category===filter));}));
 }catch(e){console.error("Managed blogs load failed:",e);}}
load();
