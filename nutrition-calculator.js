import { ACTIVITY_LEVELS, MACRO_PRESETS, calculateTdee, calculateMacroTargets, poundsToKg, feetAndInchesToCm } from "./level-up-nutrition-engine.js";
const form=document.querySelector("[data-tool=nutrition]");
const q=s=>document.querySelector(s),field=n=>form.elements.namedItem(n),number=n=>Number(field(n).value),fmt=n=>Number(n).toLocaleString(),set=(s,v)=>q(s).textContent=v;
const preset=q("#preset"),macroStage=q("[data-macro-stage]"),energyResults=q("[data-energy-results]"),track=q("[data-balance-track]"),profileMessage=q("[data-profile-message]");
const initialMessage=profileMessage.textContent, keys=["carbs","fat","protein"];
let profile=null, estimate=null, macros=null, activePercent=null, savedPreference="balanced";
try{const saved=sessionStorage.getItem("levelup_web_macro_preset");if(Object.hasOwn(MACRO_PRESETS,saved))savedPreference=saved;}catch{}
function fill(select,items,describe=false){for(const [value,item] of Object.entries(items)){const option=document.createElement("option");option.value=value;option.textContent=item.label+(describe?" — "+item.description:"");select.appendChild(option);}}
fill(field("activity"),ACTIVITY_LEVELS,true);fill(preset,MACRO_PRESETS);const customOption=document.createElement("option");customOption.value="custom";customOption.textContent="Custom";preset.appendChild(customOption);preset.value=savedPreference;
function profileStatus(message=initialMessage,error=false){profileMessage.textContent=message;profileMessage.classList.toggle("is-error",error);}
function description(){set("[data-activity-description]",ACTIVITY_LEVELS[field("activity").value]?.description||"");}
function clearProfile(){profile=null;estimate=null;macros=null;activePercent=null;macroStage.hidden=true;energyResults.hidden=true;profileStatus();set("[data-macro-status]","");}
function units(){const imperial=field("unit").value==="imperial";for(const [selector,visible] of [["[data-metric]",!imperial],["[data-imperial]",imperial]]){const group=q(selector);group.hidden=!visible;group.querySelectorAll("input").forEach(input=>input.disabled=!visible);}clearProfile();}
field("unit").addEventListener("change",units);
form.addEventListener("input",()=>{description();clearProfile();});
form.addEventListener("change",()=>{description();clearProfile();});
function macroPercent(m){const total=m.protein*4+m.carbs*4+m.fat*9;if(!total)return {protein:0,carbs:0,fat:0};const protein=Math.round(m.protein*4/total*100),carbs=Math.round(m.carbs*4/total*100);return {protein,carbs,fat:Math.max(0,100-protein-carbs)};}
function renderMacros(m){
  macros=m;activePercent=macroPercent(m);
  set("[data-calories]",fmt(m.calories));
  for(const key of keys){
    set('[data-percent="'+key+'"]',activePercent[key]+"%");set('[data-grams="'+key+'"]',fmt(m[key])+" g");
    document.querySelectorAll('[data-segment="'+key+'"]').forEach(segment=>segment.style.width=activePercent[key]+"%");
  }
  q("[data-macro-summary]").setAttribute("aria-label",keys.map(k=>k+" "+activePercent[k]+"%, "+m[k]+" grams").join(", "));
  const carb=activePercent.carbs,end=activePercent.carbs+activePercent.fat,first=q('[data-handle="carbs"]'),second=q('[data-handle="fat"]');
  first.style.left=carb+"%";second.style.left=end+"%";
  first.setAttribute("aria-valuenow",carb);first.setAttribute("aria-valuemax",Math.max(5,end-5));second.setAttribute("aria-valuemin",Math.min(95,carb+5));second.setAttribute("aria-valuenow",end);
  set("[data-preset-description]",preset.value==="custom"?"Adjust the distribution at the same estimated maintenance energy.":MACRO_PRESETS[preset.value]?.description||"");
  set("[data-macro-status]","");
}
function applyPreset(value){
  if(!profile||!estimate||!Object.hasOwn(MACRO_PRESETS,value))return false;
  const m=calculateMacroTargets({calories:estimate.tdee,weightKg:profile.weightKg,macroPreset:value});
  if(!m||m.calories<estimate.bmr){set("[data-macro-status]","This macro allocation is unavailable for the current estimate.");return false;}
  preset.value=value;renderMacros(m);return true;
}
function adjustBoundary(kind,boundary){
  if(!macros||!activePercent)return;
  const carbEnd=activePercent.carbs,fatEnd=activePercent.carbs+activePercent.fat;
  let percent;
  if(kind==="carbs"){const nextCarbs=Math.max(5,Math.min(fatEnd-5,Math.round(boundary)));percent={carbs:nextCarbs,fat:fatEnd-nextCarbs,protein:100-fatEnd};}
  else{const nextFatEnd=Math.max(carbEnd+5,Math.min(95,Math.round(boundary)));percent={carbs:carbEnd,fat:nextFatEnd-carbEnd,protein:100-nextFatEnd};}
  if(percent.protein<5||percent.fat<5||percent.carbs<5)return;
  const calories=macros.calories;const m={calories,carbs:Math.round(calories*percent.carbs/100/4),fat:Math.round(calories*percent.fat/100/9),protein:Math.round(calories*percent.protein/100/4)};
  preset.value="custom";renderMacros(m);
}
for(const handle of track.querySelectorAll("[data-handle]")){
  function update(event){const r=track.getBoundingClientRect();if(r.width)adjustBoundary(handle.dataset.handle,(event.clientX-r.left)/r.width*100);}
  handle.addEventListener("pointerdown",event=>{event.preventDefault();handle.setPointerCapture?.(event.pointerId);update(event);});
  handle.addEventListener("pointermove",event=>{if(handle.hasPointerCapture?.(event.pointerId))update(event);});
  handle.addEventListener("keydown",event=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key))return;event.preventDefault();const delta=["ArrowRight","ArrowUp"].includes(event.key)?1:-1;adjustBoundary(handle.dataset.handle,Number(handle.getAttribute("aria-valuenow"))+delta*(event.shiftKey?5:1));});
}
preset.addEventListener("change",()=>{if(preset.value==="custom"){set("[data-preset-description]","Adjust the colored balance handles to redistribute the same estimated maintenance energy.");set("[data-macro-status]","");return;}const value=preset.value;if(!applyPreset(value)&&macros){preset.value="custom";set("[data-preset-description]","Adjust the colored balance handles to redistribute the same estimated maintenance energy.");}});
q("[data-save-macros]").addEventListener("click",()=>{if(!macros)return;if(preset.value==="custom"){set("[data-macro-status]","Custom balance applied for this calculation.");return;}try{sessionStorage.setItem("levelup_web_macro_preset",preset.value);savedPreference=preset.value;set("[data-macro-status]","Macro preference saved for this browser session.");}catch{set("[data-macro-status]","Macro preference applied to this calculation.");}});
q("[data-continue]").addEventListener("click",()=>{if(macroStage.hidden)return;q("#macro-heading").focus({preventScroll:true});macroStage.scrollIntoView({behavior:"smooth",block:"start"});});
form.addEventListener("submit",event=>{
 event.preventDefault();if(!form.reportValidity())return;clearProfile();
 const imperial=field("unit").value==="imperial",weightKg=imperial?poundsToKg(number("weightLb")):number("weightKg"),heightCm=imperial?feetAndInchesToCm(number("feet"),number("inches")):number("heightCm"),age=number("age");
 const candidate={age,sex:field("sex").value,heightCm,weightKg,activity:field("activity").value},bmi=weightKg/(heightCm/100)**2;
 if(!Number.isFinite(bmi)||bmi<18.5||weightKg<40||weightKg>250||heightCm<140||heightCm>220||age<18||age>100||!ACTIVITY_LEVELS[candidate.activity]){profileStatus("This profile is outside the supported range of this general adult estimator. A qualified healthcare professional can help assess individual needs.",true);return;}
 const result=calculateTdee(candidate);
 if(result.bmr<=0||result.tdee<result.bmr){profileStatus("An energy estimate could not be provided for these inputs.",true);return;}
 profile=candidate;estimate=result;set("[data-bmr]",fmt(result.bmr));set("[data-tdee]",fmt(result.tdee));energyResults.hidden=false;profileStatus("TDEE calculated. Your macro estimate uses this value.");
 const selected=Object.hasOwn(MACRO_PRESETS,preset.value)?preset.value:savedPreference;
 macroStage.hidden=false;
 if(!applyPreset(selected)&&!applyPreset("balanced")){macroStage.hidden=true;q("[data-continue]").hidden=true;profileStatus("Your TDEE was calculated, but an automatic macro allocation is unavailable for this profile.",true);}
 else q("[data-continue]").hidden=false;
});
units();description();