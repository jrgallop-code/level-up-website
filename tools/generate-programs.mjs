import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
const root=path.resolve(process.argv[2]||'catalogue-source');
const load=async file=>import(pathToFileURL(path.join(root,'js/workouts',file)).href);
globalThis.localStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
// The series catalogue shares a module with the app's interactive hotel UI.
// Skip only that UI dependency during the headless export; retain the real
// series names, membership rules and workout data from the app source.
const seriesModule=pathToFileURL(path.join(root,'js/workouts/workout-series-browser.js')).href;
registerHooks({resolve(specifier,context,nextResolve){
  if(context.parentURL===seriesModule && /^\.\/hotel-travel-series\.js(?:\?|$)/.test(specifier)){
    return {url:'data:text/javascript,export%20function%20openHotelTravelCollection()%7Bthrow%20Error(%22Browser-only%20UI%22)%7D',shortCircuit:true};
  }
  return nextResolve(specifier,context);
}});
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
const page=(url,title,desc,body,img='')=>'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | Level Up</title><meta name="description" content="'+esc(desc.slice(0,160))+'"><link rel="canonical" href="'+domain+url+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(desc.slice(0,160))+'">'+(img?'<meta property="og:image" content="'+domain+esc(img)+'">':'')+'<link rel="stylesheet" href="/programs.css?v=elevate-white-1"><link rel="stylesheet" href="/public-theme.css?v=elevate-white-2"></head><body><header class="topbar"><div class="container topbar-inner">   <a class="wordmark" href="/" aria-label="Level Up home"><img src="/assets/level-up-site-logo.svg?v=elevate-109" alt="" width="44" height="44"><strong>Level Up</strong></a>   <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="main-nav">Menu</button>   <nav id="main-nav" aria-label="Main navigation"><a href="/#features">Features</a><a href="/programs/">Programs</a><a href="/tools/">Free tools</a><a href="/blog/">Fitness guides</a><a href="/#beta">Free &amp; Pro</a><a href="/#faq">FAQ</a><a class="button nav-download" href="https://apps.apple.com/ca/app/level-up-workout-nutrition/id6810024008">Download for iPhone</a></nav> </div></header><main>'+body+'</main><footer class="site-footer"><div class="footer-top"><a class="wordmark" href="/"><img src="/assets/level-up-site-logo.svg?v=elevate-109" alt="" width="38" height="38"><strong>Level Up</strong></a><nav aria-label="Footer navigation"><a href="/programs/">Workout programs</a><a href="/blog/">Fitness guides</a><a href="/blog/best-fitness-apps/">Best fitness apps</a><a href="/privacy.html">Privacy</a><a href="mailto:support@leveluphypertrophy.com">Support</a><a href="https://www.instagram.com/leveluphypertrophyapp/">Instagram</a></nav></div><div class="credits"><span>© 2026 Level Up</span></div></footer><script src="/website-traffic.js" defer></script><script src="/programs-filter.js" defer></script><script src="/program-ratings.js?v=1" defer></script><script src="/public-nav.js?v=elevate-white-1" defer></script></body></html>';
const tier=p=>'<span class="tier '+p.tier+'">'+p.tier.toUpperCase()+'</span>';
const rating=(p,detail=false)=>'<span class="program-rating'+(detail?' program-rating-detail':'')+'" data-program-rating="'+esc(p.ratingId)+'" hidden></span>';
const card=p=>'<article class="card" data-program data-tier="'+p.tier+'" data-days="'+esc(p.daysPerWeek)+'" data-search="'+esc([p.name,p.type,p.level,p.series,p.equipment].join(' ').toLowerCase())+'"><a href="/programs/'+p.id+'/"><img loading="lazy" src="'+esc(p.img)+'" alt="'+esc(p.name)+' cover"><div class="copy">'+tier(p)+'<h3>'+esc(p.name)+'</h3>'+rating(p)+'<p>'+esc(p.author)+'</p><p>'+esc(p.daysPerWeek)+' days/week · '+esc(p.type)+'</p></div></a></article>';
const grid=p=>'<div class="grid">'+p.map(card).join('')+'</div>';
const series=[...new Set(plans.map(p=>p.series).filter(Boolean))];
const seriesLinks='<div class="series">'+series.map(s=>'<a href="/series/'+slug(s)+'/">'+esc(s)+'</a>').join('')+'</div>';
const filter='<div class="filters"><input type="search" data-search-input placeholder="Search workouts" aria-label="Search workouts"><select data-tier-input aria-label="Membership"><option value="">Free & Pro</option><option value="free">Free</option><option value="pro">Pro</option></select><select data-days-input aria-label="Days per week"><option value="">Any schedule</option>'+[1,2,3,4,5,6,7].map(n=>'<option>'+n+'</option>').join('')+'</select></div>';
write('/programs/',page('/programs/','Workout Programs','Find free and premium strength and muscle-building workout programs.', '<section class="hero"><span class="tier">TRAIN WITH PURPOSE</span><h1>Find your next workout program.</h1><p>Explore '+plans.length+' training programs. Read free routines in full, then log each set in Level Up. Get progressive overload recommendations that help you know when to increase the load, stay steady or back off.</p>'+cta+'</section><h2>Featured training schedules</h2>'+grid(['busy-dad','three-day-upper-lower-full-body'].map(id=>plans.find(p=>p.id===id)).filter(Boolean))+'<h2>Browse by series</h2>'+seriesLinks+filter+grid(plans)));
write('/series/',page('/series/','Workout Program Series','Explore workout collections by goal and lifestyle.','<h1>Explore by series</h1><p>Choose a program for your goals, then use Level Up to guide progressive overload as your strength improves.</p>'+seriesLinks+series.map(s=>'<h2><a href="/series/'+slug(s)+'/">'+esc(s)+'</a></h2>'+grid(plans.filter(p=>p.series===s).slice(0,4))).join('')));
for(const s of series){const u='/series/'+slug(s)+'/';write(u,page(u,s,'Explore '+s+' workout programs in Level Up.','<h1>'+esc(s)+'</h1>'+cta+filter+grid(plans.filter(p=>p.series===s))))}
// Search Console shows real demand for these existing plans. Keep canonical URLs,
// source names and membership rules unchanged; explain each plan in search language.
const focusCopy={
  'busy-dad': {
    title:'Busy Dad Workout Program: 3-Day Full-Body Gym Plan',
    heading:'The Busy Dad: 3-Day Workout Plan',
    description:'Fit three full-body gym workouts into a busy week with the Level Up Busy Dad plan. Designed for beginners and intermediate lifters with 35–45 minutes per session.',
    content:'<h2>How to fit training into a busy week</h2><p>Choose three nonconsecutive days, such as Monday, Wednesday and Friday, and reserve 35–45 minutes for each session. If family or work interrupts your schedule, resume with the next full-body workout rather than cramming missed sessions together.</p><p>Track sets, reps and weights in Level Up and aim for small, repeatable improvements. If you only have two available days, consider the <a href="/programs/two-day-dumbbell-only-full-body/">two-day dumbbell full-body plan</a> instead. Explore more <a href="/discover/busy-parents/">workout ideas for busy parents</a>. See how to <a href="/blog/weekly-sets-per-muscle-group/">count weekly muscle sets</a> and <a href="/blog/muscle-recovery-between-workouts/">interpret estimated recovery</a> as you follow the routine.</p>'
  },
  'three-day-upper-lower-full-body': {
    title:'3-Day Upper Lower Full Body Split: Complete Gym Plan',
    heading:'3-Day Upper Lower Full-Body Split',
    description:'Follow a 3-day upper, lower and full-body workout split for muscle building. Separate upper and lower sessions and finish the week with full-body training.',
    content:'<h2>What does a three-day upper, lower and full-body split look like?</h2><p>One session focuses on upper-body training, the next focuses on the lower body and the third trains the whole body. A Monday, Wednesday and Friday schedule gives you a day between sessions. The Level Up rotation is designed for beginner and intermediate gym lifters with about 45–60 minutes per workout.</p><p>Unlike a three-day full-body routine, this split lets you focus on different muscle groups during the first two sessions. Choose based on the schedule you can consistently maintain. Read our <a href="/blog/progressive-overload/">progressive overload guide</a> for how to track performance, or explore the <a href="/programs/busy-dad/">shorter Busy Dad full-body plan</a>. Use our <a href="/blog/weekly-sets-per-muscle-group/">weekly volume guide</a> to understand the split, and the <a href="/blog/muscle-recovery-between-workouts/">recovery guide</a> to understand the overlap between training sessions.</p>'
  }
};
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
const focus=focusCopy[p.id];
write(u,page(u,focus?.title||p.name+' Workout Program',focus?.description||p.description,'<a href="/programs/">← All programs</a><section class="detail"><img src="'+esc(p.img)+'" alt="'+esc(p.name)+' cover"><div>'+tier(p)+'<h1>'+esc(focus?.heading||p.name)+'</h1>'+rating(p,true)+'<p>By '+esc(p.author)+'</p>'+(p.sourceUrl?'<p><a href="'+esc(p.sourceUrl)+'" rel="noopener noreferrer">Original program source</a></p>':'')+'<div class="stats">'+[p.daysPerWeek+' days/week',p.level,p.type,p.minutes?p.minutes+' min':'',p.equipment].filter(Boolean).map(x=>'<span>'+esc(x)+'</span>').join('')+'</div><p>'+esc(p.description)+'</p>'+cta+'</div></section>'+schedule+(focus?.content||'')+fixedWeightTip(p)+'<section class="progress-callout"><h2>Build strength and muscle over time</h2><p>Level Up compares completed working sets with your target rep range and recommends when to increase the weight, hold steady or reduce the load. Train with a plan and apply progressive overload as your performance improves.</p><a href="/blog/progressive-overload/">Learn how progressive overload works</a></section>'+cta+'<h2>Related programs</h2>'+grid(related),p.img))}
// Keep editorial URLs and their explicit modification dates from the checked-in sitemap.
// Rebuild catalogue routes from current data without inventing modification dates.
const baseEntries=Array.from(fs.readFileSync('sitemap.xml','utf8').matchAll(/<url\b[^>]*>([\s\S]*?)<\/url>/g),m=>{
  const u=m[1].match(/<loc>([^<]+)<\/loc>/)?.[1].trim().replaceAll('&amp;','&');
  const lastmod=m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1].trim();
  return [u,lastmod];
}).filter(([u])=>u?.startsWith(domain+'/') && !/^\/(programs|series)(\/|$)/.test(u.slice(domain.length)));
const entries=new Map(baseEntries);
if(!entries.has(domain+'/')) throw Error('Missing homepage in static sitemap');
for(const u of urls) if(!entries.has(u)) entries.set(u,undefined);
fs.writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...entries].map(([u,lastmod])=>'<url><loc>'+esc(u)+'</loc>'+(lastmod?'<lastmod>'+esc(lastmod)+'</lastmod>':'')+'</url>').join('')+'</urlset>\n');
for(const p of plans.filter(p=>p.tier==='pro')){const html=fs.readFileSync('programs/'+p.id+'/index.html','utf8');if(html.includes('Full workout schedule')||html.includes('<th>Exercise</th>'))throw Error('Pro schedule leaked '+p.id)}
// Add tracker to every existing marketing HTML page, excluding generated pages that already include it.
function walk(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){if(['catalogue-source','.git','.github','assets'].includes(ent.name))continue;const f=path.join(dir,ent.name);if(ent.isDirectory())walk(f);else if(f.endsWith('.html')){const s=fs.readFileSync(f,'utf8');if(!s.includes('/website-traffic.js')&&!s.includes('http-equiv="refresh"'))fs.writeFileSync(f,s.replace('</body>','<script src="/website-traffic.js" defer></script></body>'))}}}walk('.');
console.log('Generated '+plans.length+' programs, '+series.length+' series; '+plans.filter(p=>p.tier==='free').length+' free schedules.');