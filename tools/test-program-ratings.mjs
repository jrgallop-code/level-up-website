import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const make=()=>({dataset:{programRating:'hero-gamma-hero'},classList:{contains:()=>false},hidden:true,replaceChildren(...v){this.children=v},setAttribute(k,v){this[k]=v}});
const a=make(),b=make();b.dataset.programRating='unrated';
const doc={querySelectorAll:()=>[a,b],createElement:()=>({setAttribute(){}}),addEventListener(){}};
vm.runInNewContext(fs.readFileSync('program-ratings.js','utf8'),{document:doc,window:{addEventListener(){}},setInterval(){},fetch:async()=>({ok:true,json:async()=>({summaries:[{program_id:'hero-gamma-hero',average:5,count:1}]})})});
await new Promise(resolve=>setImmediate(resolve));assert.equal(a.hidden,false);assert.equal(a.children[1].textContent,'5.0');assert.equal(a.children[2].textContent,'(1)');assert.equal(b.hidden,true);console.log('Ratings rendering passed');
