(()=>{"use strict";
const slots=Array.from(document.querySelectorAll("[data-program-rating]"));if(!slots.length)return;
const endpoint="https://api.leveluphypertrophy.com/v1/program-reviews";
let pending=null,lastSuccess=0;
function paint(rows){
 const map=new Map((Array.isArray(rows)?rows:[]).map(r=>[String(r.program_id),r]));
 for(const el of slots){
  const r=map.get(el.dataset.programRating),n=Number(r?.count),avg=Number(r?.average);
  const valid=Number.isInteger(n)&&n>0&&Number.isFinite(avg)&&avg>=1&&avg<=5;
  if(!valid){el.hidden=true;el.replaceChildren();continue;}
  const star=document.createElement("span");star.className="program-rating-star";star.textContent="★";star.setAttribute("aria-hidden","true");
  const value=document.createElement("strong");value.textContent=avg.toFixed(1);
  const count=document.createElement("span");count.className="program-rating-count";count.textContent=el.classList.contains("program-rating-detail")?"("+n.toLocaleString()+" "+(n===1?"rating":"ratings")+")":"("+n.toLocaleString()+")";
  el.replaceChildren(star,value,count);el.setAttribute("aria-label",avg.toFixed(1)+" out of 5, "+n+" "+(n===1?"rating":"ratings"));el.hidden=false;
 }
}
function refresh(){
 if(pending||Date.now()-lastSuccess<30000)return;
 pending=fetch(endpoint,{headers:{Accept:"application/json"},credentials:"omit",cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Ratings unavailable");return r.json();}).then(v=>{if(!Array.isArray(v.summaries))throw Error("Invalid ratings response");paint(v.summaries);lastSuccess=Date.now();}).catch(()=>{}).finally(()=>{pending=null;});
}
refresh();window.addEventListener("pageshow",refresh);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")refresh();});setInterval(()=>{if(document.visibilityState==="visible")refresh();},30000);
})();