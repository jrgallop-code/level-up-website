import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]||'catalogue-source');
const load=async file=>import(pathToFileURL(path.join(root,'js/workouts',file)).href);
globalThis.localStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
globalThis.window={localStorage:globalThis.localStorage};
const [{presetPlans},{celebrityWorkoutPlans},{bodybuilderWorkoutPlans},{celebrityExpansionPlans},{circuitTemplates},{programTier},{getPlanArtwork},{seriesForPlan},{exercises}]=await Promise.all(['workout-plans.js','celebrity-workout-plans.js','bodybuilder-workout-plans.js','celebrity-expansion-plans.js','circuit-templates.js','program-access.js','workout-art-manifest.js','workout-series-browser.js','exercise-library.js'].map(load));
const names=new Map(exercises.map(x=>[x.id,x.name]));
const raw=[...circuitTemplates,...presetPlans,...celebrityWorkoutPlans,...bodybuilderWorkoutPlans,...celebrityExpansionPlans].filter((p,i,a)=>a.findIndex(x=>x.id===p.id)===i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const app='https://apps.apple.com/app/id6810024008',domain='https://leveluphypertrophy.com';
const titleCase=s=>String(s||'').split('-').map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join(' ');
const plans=raw.filter(p=>p.id&&p.name&&Array.isArray(p.days)&&p.days.length).map(p=>{
 const tier=programTier(p);const art=getPlanArtwork(p).src.split('?')[0];const valid=art.startsWith('assets/program-covers/')&&fs.existsSync(path.join(root,art));const img=valid?'/'+art:'/assets/program-covers/custom/custom-01.webp';
 const author=p.id==='metallicadpa-ppl-adapted'?'u/Metallicadpa':p.sourceLabel||p.sourceName||'Level Up';
 return {id:slug(p.id),ratingId:String(p.sourceTemplateId||p.id),name:p.name,tier,description:String(p.description||''),author,sourceUrl:/^https:\/\//.test(p.sourceUrl||'')?p.sourceUrl:'',adaptationNote:tier==='free'?p.adaptationNote:'',progression:tier==='free'?p.progression:'',series:seriesForPlan(p),level:p.level||'',type:p.trainingType||'',daysPerWeek:p.daysPerWeek||p.days.length,minutes:p.estimatedMinutes||p.durationMinutes||'',equipment:Array.isArray(p.equipment)?p.equipment.join(', '):p.equipment||'',img,...(tier==='free'?{days:p.days.map(d=>({name:d.name,exercises:(d.exercises||[]).map(e=>({name:e.name||names.get(e.id)||titleCase(e.id),sets:e.sets,reps:e.reps}))}))}:{})};
});
if(!plans.length||plans.some(p=>p.tier==='pro'&&p.days))throw Error('Unsafe catalogue export');
fs.cpSync(path.join(root,'assets/program-covers'), 'assets/program-covers',{recursive:true});
const urls=[];const write=(url,html)=>{const file=path.join(url.slice(1),'index.html');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,html);urls.push(domain+url)};
const cta='<a class="cta app-store-badge" href="'+app+'" aria-label="Download Level Up on the App Store"><img src="https://tools.applemediaservices.com/api/badges/download-on-the-app-store/black/en-us?size=250x83" alt="Download on the App Store" width="150" height="50"></a>';
const page=(url,title,desc,body,img='')=>'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | Level Up</title><meta name="description" content="'+esc(desc.slice(0,160))+'"><link rel="canonical" href="'+domain+url+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(desc.slice(0,160))+'">'+(img?'<meta property="og:image" content="'+domain+esc(img)+'">':'')+'<link rel="stylesheet" href="/programs.css"></head><body><header><a href="/"><img src="/assets/level-up-site-logo.svg" alt=""> LEVEL UP</a><nav><a href="/programs/">Workout Programs</a><a href="/series/">Series</a><a href="/blog/">Fitness Guides</a></nav>'+cta+'</header><main>'+body+'</main><footer><a href="/privacy.html">Privacy</a> · <a href="/">Level Up</a></footer><script src="/website-traffic.js" defer></script><script src="/programs-filter.js" defer></script><script src="/program-ratings.js?v=1" defer></script></body></html>';
const tier=p=>'<span class="tier '+p.tier+'">'+p.tier.toUpperCase()+'</span>';
const rating=(p,detail=false)=>'<span class="program-rating'+(detail?' program-rating-detail':'')+'" data-program-rating="'+esc(p.ratingId)+'" hidden></span>';
const card=p=>'<article class="card" data-program data-tier="'+p.tier+'" data-days="'+esc(p.daysPerWeek)+'" data-search="'+esc([p.name,p.type,p.level,p.series,p.equipment].join(' ').toLowerCase())+'"><a href="/programs/'+p.id+'/"><img loading="lazy" src="'+esc(p.img)+'" alt="'+esc(p.name)+' cover"><div class="copy">'+tier(p)+'<h3>'+esc(p.name)+'</h3>'+rating(p)+'<p>'+esc(p.author)+'</p><p>'+esc(p.daysPerWeek)+' days/week · '+esc(p.type)+'</p></div></a></article>';
const grid=p=>'<div class="grid">'+p.map(card).join('')+'</div>';
const series=[...new Set(plans.map(p=>p.series).filter(Boolean))];
const seriesLinks='<div class="series">'+series.map(s=>'<a href="/series/'+slug(s)+'/">'+esc(s)+'</a>').join('')+'</div>';
const filter='<div class="filters"><input type="search" data-search-input placeholder="Search workouts" aria-label="Search workouts"><select data-tier-input aria-label="Membership"><option value="">Free & Pro</option><option value="free">Free</option><option value="pro">Pro</option></select><select data-days-input aria-label="Days per week"><option value="">Any schedule</option>'+[1,2,3,4,5,6,7].map(n=>'<option>'+n+'</option>').join('')+'</select></div>';
write('/programs/',page('/programs/','Workout Programs','Find free and premium strength and muscle-building workout programs.', '<section class="hero"><span class="tier">TRAIN WITH PURPOSE</span><h1>Find your next workout program.</h1><p>Explore '+plans.length+' training programs. Read free routines in full, then log and progress in Level Up.</p>'+cta+'</section><h2>Browse by series</h2>'+seriesLinks+filter+grid(plans)));
write('/series/',page('/series/','Workout Program Series','Explore workout collections by goal and lifestyle.','<h1>Explore by series</h1>'+seriesLinks+series.map(s=>'<h2><a href="/series/'+slug(s)+'/">'+esc(s)+'</a></h2>'+grid(plans.filter(p=>p.series===s).slice(0,4))).join('')));
for(const s of series){const u='/series/'+slug(s)+'/';write(u,page(u,s,'Explore '+s+' workout programs in Level Up.','<h1>'+esc(s)+'</h1>'+cta+filter+grid(plans.filter(p=>p.series===s))))}
const fixedWeightTip = p => {
  if (p.id !== 'two-day-dumbbell-only-full-body' || p.tier !== 'free') return '';
  const press = p.days[0]?.exercises.find(e => e.name === 'Dumbbell Bench Press');
  if (Number(press?.sets) !== 3 || !/^8[-–]12$/.test(press.reps)) return '';
  return '<h2>How to progress with one pair of dumbbells</h2>'
    + '<p>Take the Day 1 dumbbell bench press. If you get 10, 9 and 8 reps, log each set. Next time, try 10, 9 and 9 with the same weights, rest and range of motion. That extra rep takes you from 27 to 28 total.</p>'
    + '<p>Once you can do 12, 12 and 12 comfortably, try a brief pause at the bottom of each rep. Start again at 8 per set and track paused reps separately. Keep the pause consistent as you build back up.</p>';
};
for(const p of plans){const u='/programs/'+p.id+'/';const schedule=p.tier==='free'?'<h2>Full workout schedule</h2>'+p.days.map(d=>'<section class="schedule"><h3>'+esc(d.name)+'</h3><table><thead><tr><th>Exercise</th><th>Sets</th><th>Reps</th></tr></thead><tbody>'+d.exercises.map(e=>'<tr><td>'+esc(e.name)+'</td><td>'+esc(e.sets)+'</td><td>'+esc(e.reps)+'</td></tr>').join('')+'</tbody></table></section>').join('')+'<p>'+esc(p.progression)+'</p><p>'+esc(p.adaptationNote)+'</p>':'<h2>Exclusive Pro workout</h2><section class="lock"><h3>Unlock the full program in Level Up Pro</h3><p>The exercise schedule, sets and repetitions are available in the app.</p>'+cta+'</section>';
const related=plans.filter(x=>x.id!==p.id&&((p.series&&x.series===p.series)||x.type===p.type)).slice(0,4);
write(u,page(u,p.name+' Workout Program',p.description,'<a href="/programs/">← All programs</a><section class="detail"><img src="'+esc(p.img)+'" alt="'+esc(p.name)+' cover"><div>'+tier(p)+'<h1>'+esc(p.name)+'</h1>'+rating(p,true)+'<p>By '+esc(p.author)+'</p>'+(p.sourceUrl?'<p><a href="'+esc(p.sourceUrl)+'" rel="noopener noreferrer">Original program source</a></p>':'')+'<div class="stats">'+[p.daysPerWeek+' days/week',p.level,p.type,p.minutes?p.minutes+' min':'',p.equipment].filter(Boolean).map(x=>'<span>'+esc(x)+'</span>').join('')+'</div><p>'+esc(p.description)+'</p>'+cta+'</div></section>'+schedule+fixedWeightTip(p)+'<h2>Train with Level Up</h2><p>Log your sessions, track progress and use workout guidance in the app.</p>'+cta+'<h2>Related programs</h2>'+grid(related),p.img))}
// Keep editorial URLs from the checked-in sitemap. Rebuild catalogue routes from current data.
const base=Array.from(fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1].trim().replaceAll('&amp;','&'))
  .filter(u=>u.startsWith(domain+'/') && !/^\/(programs|series)(\/|$)/.test(u.slice(domain.length)));
if(!base.includes(domain+'/')) throw Error('Missing homepage in static sitemap');
fs.writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...new Set([...base,...urls])].map(u=>'<url><loc>'+esc(u)+'</loc></url>').join('')+'</urlset>\n');
for(const p of plans.filter(p=>p.tier==='pro')){const html=fs.readFileSync('programs/'+p.id+'/index.html','utf8');if(html.includes('Full workout schedule')||html.includes('<th>Exercise</th>'))throw Error('Pro schedule leaked '+p.id)}
// Add tracker to every existing marketing HTML page, excluding generated pages that already include it.
function walk(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){if(['catalogue-source','.git','.github','tools','assets'].includes(ent.name))continue;const f=path.join(dir,ent.name);if(ent.isDirectory())walk(f);else if(f.endsWith('.html')){const s=fs.readFileSync(f,'utf8');if(!s.includes('/website-traffic.js'))fs.writeFileSync(f,s.replace('</body>','<script src="/website-traffic.js" defer></script></body>'))}}}walk('.');
console.log('Generated '+plans.length+' programs, '+series.length+' series; '+plans.filter(p=>p.tier==='free').length+' free schedules.');