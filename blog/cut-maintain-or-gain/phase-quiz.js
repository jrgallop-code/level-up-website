// Local-only educational decision aid. No network requests, storage or calorie prescriptions.
const results = Object.freeze({
 support: {title:'Start with individual support',detail:'A qualified healthcare professional or registered dietitian can help you understand your nutrition and recovery needs before choosing a weight-change phase.',href:'#phase-cut',link:'Read about health considerations'},
 recover: {title:'Prioritize fueling and recovery',detail:'Before considering a weight-change goal, focus on sufficient nourishment and recovery. If fatigue, food concerns or uncertainty persist, seek individualized advice.',href:'#phase-maintain',link:'Read about maintenance and recovery'},
 health: {title:'Discuss your weight-management goal',detail:'A quiz cannot determine whether reducing body fat or changing your weight is appropriate. A qualified professional can help assess your individual health goals and options.',href:'#phase-cut',link:'Read the cutting considerations'},
 foundation: {title:'Build your training foundation',detail:'A repeatable resistance-training routine and sufficient nutrition are a good place to begin. You can improve fitness without intentionally changing weight.',href:'#phase-maintain',link:'Explore the maintenance phase'},
 gain: {title:'Explore a muscle-building phase',detail:'With an established training routine, steady recovery and a muscle-development goal, it may be useful to consider a gaining phase. Maintenance is also a valid option. Use the energy estimate as education, not a personal prescription.',href:'#phase-gain',link:'Read about the gaining phase'},
 maintain: {title:'Explore maintenance',detail:'A stable nutrition routine gives you room to focus on training, recovery and consistency, without needing to chase a weight target.',href:'#phase-maintain',link:'Read about maintenance'}
});
export function selectPhase({context,training,recovery,goal}={}) {
  const valid = ['adult','support'].includes(context) && ['new','consistent','none'].includes(training) && ['steady','concern'].includes(recovery) && ['strength','steady','health','unsure'].includes(goal);
  if(!valid || context==='support') return results.support;
  if(recovery==='concern') return results.recover;
  if(goal==='health') return results.health;
  if(training!=='consistent' && goal==='strength') return results.foundation;
  if(training==='consistent' && goal==='strength') return results.gain;
  return results.maintain;
}
if(typeof document!=='undefined'){
  const form=document.getElementById('phase-selector');
  if(form){
    const result=document.getElementById('phase-result'), title=document.getElementById('phase-result-title'), detail=document.getElementById('phase-result-detail'), link=document.getElementById('phase-result-link');
    form.addEventListener('submit', event=>{
      event.preventDefault();
      if(!form.reportValidity()) return;
      const choice=selectPhase(Object.fromEntries(new FormData(form)));
      title.textContent=choice.title; detail.textContent=choice.detail; link.textContent=choice.link; link.href=choice.href;
      result.hidden=false; result.focus({preventScroll:true}); result.scrollIntoView({block:'nearest'});
    });
    form.addEventListener('change',()=>{result.hidden=true;});
    form.addEventListener('reset',()=>{result.hidden=true;});
  }
}