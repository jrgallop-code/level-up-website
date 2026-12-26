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
  q("#goal").value="bulk_conservative";q("#goal").emit("change");
  assert.equal(q("[data-tdee]").textContent,tdee);assert.equal(q("[data-goal-adjustment]").textContent,"+125");
  assert.notEqual(q("[data-goal-calories]").textContent,maintenance);assert.equal(q("[data-calories]").textContent,q("[data-goal-calories]").textContent);
  const calories=q("[data-calories]").textContent;const old=q('[data-grams="fat"]').textContent;
  assert.ok(tdee);assert.ok(calories);assert.ok(old);
  q("#preset").value="higher_carb";q("#preset").emit("change");
  assert.notEqual(q('[data-grams="fat"]').textContent,old);assert.equal(q("[data-tdee]").textContent,tdee);assert.equal(q("[data-calories]").textContent,calories);
  h1.emit("keydown",{key:"ArrowRight"});assert.equal(q("#preset").value,"custom");assert.equal(q("[data-calories]").textContent,calories);
  q("[data-save-macros]").emit("click");assert.match(q("[data-macro-status]").textContent,/Custom balance applied/);
  q("#goal").value="cut_moderate";q("#goal").emit("change");assert.equal(q("[data-macro-stage]").hidden,true);assert.equal(q("[data-goal-results]").hidden,true);
  q("#goal").value="maintain";q("#goal").emit("change");assert.equal(q("[data-macro-stage]").hidden,false);assert.equal(q("[data-calories]").textContent,maintenance);
  fields.weightLb.value="177";form.emit("input");assert.equal(q("[data-macro-stage]").hidden,true);assert.equal(q("[data-energy-results]").hidden,true);assert.equal(q("[data-goal-stage]").hidden,true);
  fields.unit.value="metric";fields.unit.emit("change");assert.equal(fields.weightLb.disabled,true);assert.equal(fields.weightKg.disabled,false);
  fields.weightKg.value="80";fields.heightCm.value="180";form.emit("submit");assert.equal(q("[data-macro-stage]").hidden,false);
  assert.equal(q("[data-tdee]").textContent,"2,720");
  delete globalThis.document;delete globalThis.sessionStorage;
});