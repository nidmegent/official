import { db } from "./firebase-config.js";
import { doc, getDoc, collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const id=new URLSearchParams(location.search).get("id");
const set=(name,value)=>{const el=document.getElementById(name);if(el)el.textContent=value||"";};
async function load(){if(!id)return;try{
 const [ps,rs]=await Promise.all([getDoc(doc(db,"players",id)),getDocs(query(collection(db,"playerResults"),where("playerId","==",id),where("status","==","published")))]);
 if(ps.exists()){
  const p=ps.data();document.title=`${p.name} | Nidmegent Esports`;set("playerRole",p.role);set("playerName",p.name);set("playerRealName",p.joined?`JOIND：${p.joined}`:"");set("playerBirthday",p.birthday?`BIRTHDAY：${p.birthday}`:"");set("playerDescription",p.description);
  const img=document.getElementById("playerImage");if(img){img.src=p.image||"player/comingsoon.png";img.alt=p.name||"";}
  for(const [el,key] of [["playerX","x"],["playerYoutube","youtube"],["playerTwitch","twitch"]]){const a=document.getElementById(el);if(a)a.href=p[key]||"#";}
 }
 if(!rs.empty){const box=document.getElementById("playerResults");if(box){const items=rs.docs.map(d=>d.data()).sort((a,b)=>(Number(a.displayOrder)||0)-(Number(b.displayOrder)||0));box.replaceChildren();items.forEach(r=>{const item=document.createElement("div");item.className="result-item";const type=document.createElement("span");type.className="result-date";type.textContent=r.type||"";const title=document.createElement("span");title.className="result-title";title.textContent=`${r.title||""}${r.rank?` ${r.rank}`:""}`;item.append(type,title);box.append(item);});}}
 }catch(e){console.error("Player profile Firestore load failed:",e);}}
load();
