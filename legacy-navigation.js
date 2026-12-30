import { db } from "./firebase-config.js";
import { collection, getDocs, query, where, Timestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const path=location.pathname.split("/").slice(-2).join("/");
const isBlog=path.startsWith("blog/");
const collectionName=isBlog?"blogs":"news";
const dateValue=v=>String(v||"").replaceAll(".","-").slice(0,10);
async function init(){try{
 const ref=collection(db,collectionName);
 const [published,scheduled]=await Promise.all([getDocs(query(ref,where("status","==","published"))),isBlog?Promise.resolve({docs:[]}):getDocs(query(ref,where("status","==","scheduled"),where("publishAt","<=",Timestamp.now())))]);
 const all=[...published.docs,...scheduled.docs];
 const items=all.map(d=>({id:d.id,...d.data()})).filter(x=>x.status==="published"||(x.status==="scheduled"&&x.publishAt?.toDate&&x.publishAt.toDate()<=new Date())).sort((a,b)=>dateValue(b.date).localeCompare(dateValue(a.date))||Number(b.legacyOrder||0)-Number(a.legacyOrder||0));
 const current=items.findIndex(x=>x.legacyPath===path);if(current<0)return;
 const prev=items[current+1],next=items[current-1];
 const prevEl=document.querySelector(".article-nav--prev"),nextEl=document.querySelector(".article-nav--next");
 const href=x=>x.legacyPath||`${isBlog?"blog-article.html":"news-article.html"}?id=${encodeURIComponent(x.id)}`;
 if(prev&&prevEl){prevEl.href=href(prev);const t=prevEl.querySelector("strong");if(t)t.textContent=prev.title||"Previous Article";prevEl.hidden=false;}
 if(next&&nextEl){nextEl.href=href(next);const t=nextEl.querySelector("strong");if(t)t.textContent=next.title||"Next Article";nextEl.hidden=false;}
 }catch(e){console.error("Legacy article navigation failed:",e);}}
init();
