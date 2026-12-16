import { db } from "./nidmegent-admin/firebase-config.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const labels={announcement:"ANNOUNCEMENT",event:"EVENTS",valorant:"VALORANT"};
function renderBody(text){return String(text||"").split(/\n{2,}/).map(p=>`<p>${esc(p).replaceAll("\n","<br>")}</p>`).join("");}
async function init(){const id=new URLSearchParams(location.search).get("id");if(!id){$("articleTitle").textContent="ARTICLE NOT FOUND";return;}try{const snap=await getDoc(doc(db,"news",id));if(!snap.exists()||snap.data().status!=="published"){throw new Error("not found");}const n=snap.data();document.title=`${n.title} | Nidmegent Esports`;$("articleCategory").textContent=labels[n.category]||"NIDMEGENT NEWS";$("articleTitle").textContent=n.title||"NEWS";$("articleLead").textContent=n.lead||"";$("sidebarCategory").textContent=labels[n.category]||"NEWS";$("sidebarDate").textContent=String(n.date||"").replaceAll("-",".");$("articleBody").innerHTML=renderBody(n.body);
$("articleBody").style.textAlign=n.bodyPosition||"left";
$("articleTitle").style.textAlign=n.textPosition||"left";
$("articleLead").style.textAlign=n.textPosition||"left";
$("articleImage").style.objectPosition=`${n.imagePositionX||"center"} ${n.imagePositionY||"center"}`;if(n.image){$("articleImage").src=n.image;$("articleImage").alt=n.title||"";$("articleImageWrap").hidden=false;}const share=`https://x.com/intent/post?text=${encodeURIComponent(n.title||"Nidmegent Esports NEWS")}&url=${encodeURIComponent(location.href)}`;$("shareX").href=share;}catch(e){console.error(e);$("articleTitle").textContent="ARTICLE NOT FOUND";$("articleLead").textContent="記事が見つからないか、公開されていません。";}}
$("copyArticle").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(location.href);$("copyArticle").innerHTML='<i class="ri-check-line"></i>';}catch{alert("リンクをコピーできませんでした。");}});
init();
