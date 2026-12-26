import { ACTIVITY_LEVELS, MACRO_PRESETS, calculateTdee, calculateMacroTargets, poundsToKg, feetAndInchesToCm } from "./level-up-nutrition-engine.js";
const form=document.querySelector("[data-tool=nutrition]");
const q=s=>document.querySelector(s),field=n=>form.elements.namedItem(n),number=n=>Number(field(n).value);
const fmt=n=>Number(n).toLocaleString();
const set=(s,v)=>q(s).textContent=v;
function fill(select,items){for(const [value,item] of Object.entries(items)){const option=document.createElement("option");option.value=value;option.textContent=item.label;select.appendChild(option);}}
fill(field("activity"),ACTIVITY_LEVELS);fill(field("preset"),MACRO_PRESETS);field("preset").value="balanced";
function descriptions(){set("[data-activity-description]",ACTIVITY_LEVELS[field("activity").value]?.description||"");set("[data-preset-description]",MACRO_PRESETS[field("preset").value]?.description||"");}
function clear(){q("[data-nutrition-output]").hidden=true;q("[data-result]").hidden=false;set("[data-result]","Enter your profile to calculate.");}
function units(){const imperial=field("unit").value==="imperial";for(const [selector,visible] of [["[data-metric]",!imperial],["[data-imperial]",imperial]]){const group=q(selector);group.hidden=!visible;group.querySelectorAll("input").forEach(input=>input.disabled=!visible);}clear();}
field("unit").addEventListener("change",units);
form.addEventListener("input",()=>{descriptions();clear();});
form.addEventListener("submit",e=>{e.preventDefault();if(!form.reportValidity())return;const imperial=field("unit").value==="imperial",weightKg=imperial?poundsToKg(number("weightLb")):number("weightKg"),heightCm=imperial?feetAndInchesToCm(number("feet"),number("inches")):number("heightCm"),age=number("age");const profile={age,sex:field("sex").value,heightCm,weightKg,activity:field("activity").value};
const bmi=weightKg/(heightCm/100)**2;
if(!Number.isFinite(bmi)||bmi<18.5||weightKg<40||weightKg>250||heightCm<140||heightCm>220||age<18||age>100||!ACTIVITY_LEVELS[profile.activity]){clear();set("[data-result]","This profile is outside the supported range of this general adult estimator. A qualified healthcare professional can help assess individual needs.");return;}
const estimate=calculateTdee(profile);const macro=calculateMacroTargets({calories:estimate.tdee,weightKg,macroPreset:field("preset").value});
if(!macro||estimate.bmr<=0||estimate.tdee<estimate.bmr||macro.calories<estimate.bmr){clear();set("[data-result]","An estimate could not be provided for these inputs.");return;}
set("[data-bmr]",fmt(estimate.bmr));set("[data-tdee]",fmt(estimate.tdee));set("[data-calories]",fmt(macro.calories));set("[data-protein]",fmt(macro.protein)+" g");set("[data-carbs]",fmt(macro.carbs)+" g");set("[data-fat]",fmt(macro.fat)+" g");
const total=macro.protein*4+macro.carbs*4+macro.fat*9;
for(const [key,energy] of [["protein",macro.protein*4],["carb",macro.carbs*4],["fat",macro.fat*9]])q("[data-"+key+"-bar]").style.width=(100*energy/total)+"%";
q(".nutrition-bar").setAttribute("aria-label",["Protein "+macro.protein+" g","Carbs "+macro.carbs+" g","Fat "+macro.fat+" g"].join(", "));
q("[data-result]").hidden=true;q("[data-nutrition-output]").hidden=false;});units();descriptions();