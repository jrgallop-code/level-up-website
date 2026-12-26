import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
class Node {
  constructor(){this.events={};this.children=[];this.style={};this.attrs={};this.value="";this.textContent="";this.hidden=false;this.dataset={};this.classList={toggle(){}};}
  addEventListener(t,cb){(this.events[t]??=[]).push(cb);}
  emit(t,data={}){for(const cb of this.events[t]||[])cb({preventDefault(){},...data});}
  appendChild(n){this.children.push(n);}
  querySelectorAll(){return this.children;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  getAttribute(k){return this.attrs[k];}
  focus(){}
  scrollIntoView(){}
  reportValidity(){return true;}
}
test("profile, goal and macro stages share one energy estimate",async()=>{
  const html=fs.readFileSync("tools/tdee-calculator/index.html","utf8");
  assert.match(html,/data-energy-results[^>]*hidden/);
  assert.match(html,/data-macro-stage[^>]*hidden/);
  assert.match(html,/data-goal-stage[^>]*hidden/);
  assert.ok(html.indexOf('data-energy-results')<html.indexOf('data-goal-stage'));
  assert.ok(html.indexOf('data-goal-stage')<html.indexOf('data-macro-stage'));
  assert.match(html,/data-goal-weekly-change/);
  assert.match(html,/id="goal-guidance"[^>]*>For general guidance only, not medical advice\./);
  const nodes=new Map(),q=s=>{if(!nodes.has(s))nodes.set(s,new Node());return nodes.get(s);};
  const fields={age:new Node(),sex:new Node(),unit:new Node(),weightLb:new Node(),feet:new Node(),inches:new Node(),weightKg:new Node(),heightCm:new Node(),activity:new Node()};
  Object.assign(fields.age,{value:"35"});Object.assign(fields.sex,{value:"male"});Object.assign(fields.unit,{value:"imperial"});Object.assign(fields.feet,{value:"5"});Object.assign(fields.inches,{value:"11"});Object.assign(fields.weightLb,{value:"176"});Object.assign(fields.activity,{value:"moderate"});
  const form=q("[data-tool=nutrition]");form.elements={namedItem:n=>fields[n]};
  q("[data-metric]").children=[fields.weightKg,fields.heightCm];q("[data-imperial]").children=[fields.weightLb,fields.feet,fields.inches];
  const h1=q('[data-handle="carbs"]'),h2=q('[data-handle="fat"]');h1.dataset.handle="carbs";h2.dataset.handle="fat";q("[data-balance-track]").children=[h1,h2];
  for(const key of ["carbs","fat","protein"])q('[data-segment="'+key+'"]');
  globalThis.document={querySelector:q,querySelectorAll:s=>[q(s)],createElement:()=>new Node()};
  globalThis.sessionStorage={getItem(){return null},setItem(){}};
  await import("../nutrition-calculator.js");
  assert.equal(q("[data-macro-stage]").hidden,true);
  assert.equal(q("[data-goal-stage]").hidden,true);
  form.emit("submit");
  assert.equal(q("[data-energy-results]").hidden,false);
  assert.equal(q("[data-macro-stage]").hidden,false);
  assert.equal(q("[data-goal-stage]").hidden,false);
  const tdee=q("[data-tdee]").textContent;const maintenance=q("[data-calories]").textContent;
  assert.equal(q("[data-goal-weekly-change]").textContent,"~0 lb/week — maintain");
  assert.ok(q("#goal").children.every(option=>!option.disabled));
  q("#goal").value="bulk_conservative";q("#goal").emit("change");
  assert.equal(q("[data-tdee]").textContent,tdee);assert.equal(q("[data-goal-adjustment]").textContent,"+125");
  assert.equal(q("[data-goal-weekly-change]").textContent,"~0.25 lb gain/week");
  assert.notEqual(q("[data-goal-calories]").textContent,maintenance);assert.equal(q("[data-calories]").textContent,q("[data-goal-calories]").textContent);
  const calories=q("[data-calories]").textContent;const old=q('[data-grams="fat"]').textContent;
  assert.ok(tdee);assert.ok(calories);assert.ok(old);
  q("#preset").value="higher_carb";q("#preset").emit("change");
  assert.notEqual(q('[data-grams="fat"]').textContent,old);assert.equal(q("[data-tdee]").textContent,tdee);assert.equal(q("[data-calories]").textContent,calories);
  h1.emit("keydown",{key:"ArrowRight"});assert.equal(q("#preset").value,"custom");assert.equal(q("[data-calories]").textContent,calories);
  q("[data-save-macros]").emit("click");assert.match(q("[data-macro-status]").textContent,/Custom balance applied/);
  q("#goal").value="cut_moderate";q("#goal").emit("change");assert.equal(q("[data-macro-stage]").hidden,true);assert.equal(q("[data-goal-results]").hidden,true);
  assert.equal(q("#goal").value,"cut_moderate");
  assert.match(q("[data-goal-status]").textContent,/Enter a goal weight/);
  assert.equal(q("[data-goal-weight-group]").hidden,false);
  q("#goal-weight").value="170";q("#goal-weight").emit("input");
  assert.equal(q("[data-goal-results]").hidden,true);
  assert.match(q("[data-goal-status]").textContent,/only a gentle/);
  q("#goal").value="cut_gentle";q("#goal").emit("change");
  assert.equal(q("[data-goal-results]").hidden,false);
  assert.equal(q("[data-macro-stage]").hidden,false);
  assert.equal(q("[data-goal-weekly-change]").textContent,"~0.5 lb loss/week");
  q("#goal-weight").value="135";q("#goal-weight").emit("input");
  assert.equal(q("[data-goal-results]").hidden,true);
  assert.equal(q("[data-macro-stage]").hidden,true);
  assert.match(q("[data-goal-status]").textContent,/outside this calculator/);
  assert.equal(q("[data-goal-weekly-change]").textContent,"Not estimated");
  q("#goal").value="maintain";q("#goal").emit("change");assert.equal(q("[data-macro-stage]").hidden,false);assert.equal(q("[data-calories]").textContent,maintenance);
  fields.weightLb.value="177";form.emit("input");assert.equal(q("[data-macro-stage]").hidden,true);assert.equal(q("[data-energy-results]").hidden,true);assert.equal(q("[data-goal-stage]").hidden,true);
  fields.unit.value="metric";fields.unit.emit("change");assert.equal(fields.weightLb.disabled,true);assert.equal(fields.weightKg.disabled,false);
  fields.weightKg.value="80";fields.heightCm.value="180";form.emit("submit");assert.equal(q("[data-macro-stage]").hidden,false);
  assert.equal(q("[data-tdee]").textContent,"2,720");
  // Eligible adult profile: both loss presets are selectable and produce
  // app-calculated targets and macros. Use a non-personal synthetic fixture.
  fields.weightKg.value="95";form.emit("input");form.emit("submit");
  q("#goal-weight").value="85";q("#goal-weight").emit("input");
  const expectedRates={maintain:"~0 lb/week — maintain",cut_gentle:"~0.5 lb loss/week",cut_moderate:"~1 lb loss/week",bulk_conservative:"~0.25 lb gain/week",bulk_standard:"~0.5 lb gain/week",bulk_aggressive:"~1 lb gain/week"};
  for(const [id,expected] of Object.entries(expectedRates)){
    const option=q("#goal").children.find(o=>o.value===id);
    assert.equal(option.disabled,false);
    assert.ok(option.textContent.includes(expected));
    q("#goal").value=id;q("#goal").emit("change");
    assert.equal(q("[data-goal-results]").hidden,false,id);
    assert.equal(q("[data-macro-stage]").hidden,false,id);
    assert.equal(q("[data-goal-weekly-change]").textContent,expected,id);
    assert.equal(q("[data-calories]").textContent,q("[data-goal-calories]").textContent,id);
  }
  // The 500 kcal preset must not be rejected merely because 25-kcal rounding
  // produces a slightly larger displayed difference.
  fields.weightKg.value="97";form.emit("input");form.emit("submit");
  q("#goal-weight").value="85";q("#goal-weight").emit("input");
  q("#goal").value="cut_moderate";q("#goal").emit("change");
  assert.equal(q("[data-goal-results]").hidden,false);
  assert.equal(q("[data-goal-weekly-change]").textContent,"~1 lb loss/week");
  assert.ok(Number(q("[data-tdee]").textContent.replaceAll(",",""))-Number(q("[data-goal-calories]").textContent.replaceAll(",",""))>500);
  // Low-energy scenario does not calculate a deficit target.
  fields.activity.value="sedentary";fields.weightKg.value="82";fields.sex.value="female";form.emit("input");form.emit("submit");
  q("#goal-weight").value="75";q("#goal-weight").emit("input");
  q("#goal").value="cut_moderate";q("#goal").emit("change");
  assert.equal(q("[data-goal-results]").hidden,true);
  assert.equal(q("[data-macro-stage]").hidden,true);
  assert.ok(q("[data-goal-status]").textContent);
  delete globalThis.document;delete globalThis.sessionStorage;
});
