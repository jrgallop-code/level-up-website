import { ACTIVITY_LEVELS, GOAL_PRESETS, MACRO_PRESETS, calculateTdee, calculateGoalCalories, calculateMacroTargets, poundsToKg, feetAndInchesToCm } from "./level-up-nutrition-engine.js";
const form=document.querySelector("[data-tool=nutrition]");
const q=s=>document.querySelector(s),field=n=>form.elements.namedItem(n),number=n=>Number(field(n).value),fmt=n=>Number(n).toLocaleString(),set=(s,v)=>q(s).textContent=v;
const preset=q("#preset"),macroStage=q("[data-macro-stage]"),energyResults=q("[data-energy-results]"),track=q("[data-balance-track]"),profileMessage=q("[data-profile-message]");
const goalSelect=q("#goal"),goalStage=q("[data-goal-stage]"),goalResults=q("[data-goal-results]");
const goalWeightField=q("#goal-weight"),goalWeightGroup=q("[data-goal-weight-group]");
const initialMessage=profileMessage.textContent, keys=["carbs","fat","protein"];
let profile=null, estimate=null, goalTarget=null, macros=null, activePercent=null, savedPreference="balanced";
try{const saved=sessionStorage.getItem("levelup_web_macro_preset");if(Object.hasOwn(MACRO_PRESETS,saved))savedPreference=saved;}catch{}
function fill(select,items,describe=false){for(const [value,item] of Object.entries(items)){const option=document.createElement("option");option.value=value;option.textContent=item.label+(describe?" — "+item.description:"");select.appendChild(option);}}
fill(field("activity"),ACTIVITY_LEVELS,true);fill(goalSelect,GOAL_PRESETS);goalSelect.value="maintain";fill(preset,MACRO_PRESETS);const customOption=document.createElement("option");customOption.value="custom";customOption.textContent="Custom";preset.appendChild(customOption);preset.value=savedPreference;
function profileStatus(message=initialMessage,error=false){profileMessage.textContent=message;profileMessage.classList.toggle("is-error",error);}
function description(){set("[data-activity-description]",ACTIVITY_LEVELS[field("activity").value]?.description||"");}
function clearProfile(){goalWeightField.value="";goalWeightGroup.hidden=true;profile=null;estimate=null;goalTarget=null;macros=null;activePercent=null;goalStage.hidden=true;goalResults.hidden=true;macroStage.hidden=true;energyResults.hidden=true;set("[data-goal-status]","");profileStatus();set("[data-macro-status]","");}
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
  set("[data-preset-description]",preset.value==="custom"?"Adjust the distribution at the same selected calorie goal.":MACRO_PRESETS[preset.value]?.description||"");
  set("[data-macro-status]","");
}
function applyPreset(value){
  if(!profile||!estimate||!goalTarget||!Object.hasOwn(MACRO_PRESETS,value))return false;
  const m=calculateMacroTargets({calories:goalTarget.calories,weightKg:profile.weightKg,macroPreset:value});
  if(!m||m.calories<estimate.bmr){set("[data-macro-status]","This macro allocation is unavailable for the current estimate.");return false;}
  preset.value=value;renderMacros(m);return true;
}

function weeklyChangeText(rate){
  if(!Number.isFinite(rate))return "Not estimated";
  if(rate===0)return "~0 lb/week — maintain";
  return "~"+Math.abs(rate).toLocaleString("en-CA",{maximumFractionDigits:2})+" lb "+(rate>0?"gain":"loss")+"/week";
}
function goalEligibility(id){
  if(!profile||!estimate||!Object.hasOwn(GOAL_PRESETS,id))return {result:null,reason:"Calculate your TDEE first."};
  const result=calculateGoalCalories(estimate.tdee,id);
  if(!result||!Number.isFinite(result.calories)||result.calories<estimate.bmr)return {result:null,reason:"The estimated target is below the public calculator’s supported energy range."};
  const preset=GOAL_PRESETS[id];
  // Public calculator safeguards; do not change the app's calculation for eligible scenarios.
  // Lower-intake scenarios can be selected but do not return a target outside these limits.
  if(preset.dailyCalorieAdjustment<0){
    const bmi=profile.weightKg/(profile.heightCm/100)**2;
    if(profile.age<20||profile.age>=65)return {result:null,reason:"This public weight-loss estimator supports adults aged 20–64."};
    const input=Number(goalWeightField.value);
    const goalKg=field("unit").value==="imperial"?poundsToKg(input):input;
    if(!goalWeightField.value||!Number.isFinite(goalKg)||goalKg<=0)return {result:null,reason:"Enter a goal weight to estimate this scenario.",needsGoal:true};
    if(goalKg>=profile.weightKg)return {result:null,reason:"For a weight-loss scenario, the goal weight must be below the current weight."};
    // Conservative public-estimator boundary; not an individualized healthy-weight assessment.
    if(goalKg/(profile.heightCm/100)**2<20)return {result:null,reason:"The entered goal weight is outside this calculator’s supported range."};
    // A modest, bounded scenario can be estimated in the healthy BMI range,
    // but do not provide a moderate deficit to a healthy-range profile.
    if(bmi<25&&(id!=="cut_gentle"||estimate.tdee-result.calories>estimate.tdee*0.10))return {result:null,reason:"For this profile, only a gentle, small-deficit scenario is supported when it meets the energy limits."};
    // The app rounds to the nearest 25 kcal; test the nominal preset deficit
    // rather than rejecting a 500 kcal preset solely because of rounding.
    if(result.calories<1500||result.calories<estimate.tdee*0.8||-preset.dailyCalorieAdjustment>500)return {result:null,reason:"This preset falls outside the public calculator’s supported energy range."};
  }
  return {result,reason:""};
}
function updateGoalAvailability(){
  for(const option of goalSelect.children){
    const {result}=goalEligibility(option.value);
    const goal=GOAL_PRESETS[option.value];
    option.disabled=false;
    option.textContent=goal.label+(result?" — "+weeklyChangeText(result.weeklyWeightChangeLb):"");
  }
}
function applyGoal(id){
  const isCut=(GOAL_PRESETS[id]?.dailyCalorieAdjustment||0)<0;
  goalWeightGroup.hidden=!isCut;
  set("[data-goal-weight-unit]",field("unit").value==="imperial"?"lb":"kg");
  const previousCustom=preset.value==="custom"&&activePercent?{...activePercent}:null;
  const eligibility=goalEligibility(id);
  goalTarget=eligibility.result;
  goalResults.hidden=!goalTarget;macroStage.hidden=true;macros=null;activePercent=null;set("[data-macro-status]","");
  const message=q("[data-goal-status]");
  if(!goalTarget){
    message.classList.toggle("is-error",!eligibility.needsGoal);
    set("[data-goal-description]","");
    set("[data-goal-weekly-change]","Not estimated");
    q("[data-continue-macros]").hidden=true;
    message.textContent=eligibility.needsGoal?eligibility.reason:eligibility.reason+" You can select another goal or discuss individualized nutrition needs with a qualified healthcare professional.";
    return false;
  }
  message.classList.toggle("is-error",false);
  message.textContent="";
  const adjustment=goalTarget.dailyCalorieAdjustment;
  set("[data-goal-description]",adjustment===0?"Uses your estimated maintenance expenditure.":adjustment>0?"Adds the app's selected surplus to estimated maintenance.":"Estimates the selected scenario until your entered goal weight is reached. Reassess before continuing; individual needs can differ.");
  set("[data-goal-maintenance]",fmt(estimate.tdee));
  set("[data-goal-adjustment]",(adjustment>0?"+":"")+fmt(adjustment));
  set("[data-goal-calories]",fmt(goalTarget.calories));
  set("[data-goal-weekly-change]",weeklyChangeText(goalTarget.weeklyWeightChangeLb));
  const selected=Object.hasOwn(MACRO_PRESETS,preset.value)?preset.value:savedPreference;
  macroStage.hidden=false;
  if(previousCustom){const calories=goalTarget.calories;preset.value="custom";renderMacros({calories,carbs:Math.round(calories*previousCustom.carbs/400),fat:Math.round(calories*previousCustom.fat/900),protein:Math.round(calories*previousCustom.protein/400)});q("[data-continue-macros]").hidden=false;}
  else if(!applyPreset(selected)&&!applyPreset("balanced")){
    macroStage.hidden=true;q("[data-continue-macros]").hidden=true;
    message.textContent="Your calorie estimate is available, but automatic macro allocation is unavailable for this profile.";
  }else q("[data-continue-macros]").hidden=false;
  return true;
}
goalSelect.addEventListener("change",()=>{updateGoalAvailability();applyGoal(goalSelect.value);});
goalWeightField.addEventListener("input",()=>{if(!profile)return;updateGoalAvailability();applyGoal(goalSelect.value);});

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
preset.addEventListener("change",()=>{if(preset.value==="custom"){set("[data-preset-description]","Adjust the colored balance handles to redistribute the same selected calorie goal.");set("[data-macro-status]","");return;}const value=preset.value;if(!applyPreset(value)&&macros){preset.value="custom";set("[data-preset-description]","Adjust the colored balance handles to redistribute the same selected calorie goal.");}});
q("[data-save-macros]").addEventListener("click",()=>{if(!macros)return;if(preset.value==="custom"){set("[data-macro-status]","Custom balance applied for this calculation.");return;}try{sessionStorage.setItem("levelup_web_macro_preset",preset.value);savedPreference=preset.value;set("[data-macro-status]","Macro preference saved for this browser session.");}catch{set("[data-macro-status]","Macro preference applied to this calculation.");}});
q("[data-continue]").addEventListener("click",()=>{if(goalStage.hidden)return;q("#goal-heading").focus({preventScroll:true});goalStage.scrollIntoView({behavior:"smooth",block:"start"});});
q("[data-continue-macros]").addEventListener("click",()=>{if(macroStage.hidden)return;q("#macro-heading").focus({preventScroll:true});macroStage.scrollIntoView({behavior:"smooth",block:"start"});});
form.addEventListener("submit",event=>{
 event.preventDefault();if(!form.reportValidity())return;clearProfile();
 const imperial=field("unit").value==="imperial",weightKg=imperial?poundsToKg(number("weightLb")):number("weightKg"),heightCm=imperial?feetAndInchesToCm(number("feet"),number("inches")):number("heightCm"),age=number("age");
 const candidate={age,sex:field("sex").value,heightCm,weightKg,activity:field("activity").value},bmi=weightKg/(heightCm/100)**2;
 if(!Number.isFinite(bmi)||bmi<18.5||weightKg<40||weightKg>250||heightCm<140||heightCm>220||age<18||age>100||!ACTIVITY_LEVELS[candidate.activity]){profileStatus("This profile is outside the supported range of this general adult estimator. A qualified healthcare professional can help assess individual needs.",true);return;}
 const result=calculateTdee(candidate);
 if(result.bmr<=0||result.tdee<result.bmr){profileStatus("An energy estimate could not be provided for these inputs.",true);return;}
 profile=candidate;estimate=result;set("[data-bmr]",fmt(result.bmr));set("[data-tdee]",fmt(result.tdee));energyResults.hidden=false;profileStatus("TDEE calculated. Choose a calorie goal to update your macro estimate.");
 goalStage.hidden=false;updateGoalAvailability();applyGoal(goalSelect.value);q("[data-continue]").hidden=false;
});
units();description();
