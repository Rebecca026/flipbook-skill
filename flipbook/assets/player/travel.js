// A shared point in the two views guides the camera. Keep the browser chrome still.
Object.assign(art,{
 journey:'<circle cx="12" cy="12" r="9.2"/><path d="M10 8l6 4-6 4Z" fill="currentColor"/>',
 pause:'<circle cx="12" cy="12" r="9.2"/><path d="M10 8v8m4-8v8" stroke-width="2.3"/>',
 motion:'<path d="M2 9q2-6 5 0t5 0q2-6 5 0t5 0M2 16q2-6 5 0t5 0q2-6 5 0t5 0"/>',
 still:'<path d="M3 4l18 16M3 14q2-6 5 0t5 0m-1-6q2-6 5 0t5 0"/>'
});
let flying=[],tourOn=false,tourTimer,tourCue,tourStep=0;
const guidePath=route.map((src,i)=>[src,spots[src].find(s=>s.to===route[i+1])?.id||'@home']);
function tourBtn(){
 return btn('tour','<span>'+(tourOn?'停止漫游':'自动漫游')+'</span>',tourOn?'pause':'journey',tourOn?'停止漫游':'自动漫游',tourOn?'tour going':'tour')
}
function endTour(){
 if(!tourOn)return;
 tourOn=false;clearTimeout(tourTimer);clearTimeout(tourCue);$('paper').classList.remove('touring');
 $$('.cue').forEach(a=>a.classList.remove('cue'));let n=document.querySelector('#tools .tour');if(n)n.outerHTML=tourBtn()
}
function runTour(){
 if(!tourOn)return;
 const [source,key]=guidePath[tourStep],dest=guidePath[(tourStep+1)%guidePath.length][0];
 if(current!==source){endTour();return}
 $('paper').classList.add('touring');
 const wait=tourStep?4050:2650;
 tourCue=setTimeout(()=>{
 if(!tourOn)return;
 let el=key==='@home'?document.querySelector('[data-action=home]'):document.querySelector('#pins .area[data-id="'+key+'"]');
 el?.classList.add('cue')
 },wait-950);
 tourTimer=setTimeout(()=>{
 if(!tourOn)return;
 if(document.hidden){runTour();return}
 $$('.cue').forEach(a=>a.classList.remove('cue'));
 const s=spot(key);
 tourStep=(tourStep+1)%guidePath.length;
 if(!tourStep){endTour();switchTo('home',true);return}
 switchTo(dest,true,Motion.at(key)||(s?[s.x,s.y]:undefined));
 runTour()
 },wait)
}
function toggleTour(){
 if(tourOn){endTour();return}

 if(live||creating){toast("请先关闭实时探索");return}
 closeMenu();resetMode();if(!Motion.active)Motion.toggle();
 tourStep=guidePath.findIndex(a=>a[0]===current);if(tourStep<0){tourStep=0;switchTo('home')}
 tourOn=true;header();runTour()
}
document.addEventListener('pointerdown',e=>{if(tourOn&&!e.target.closest('[data-action=tour]'))endTour()},true);
document.addEventListener('keydown',e=>{if(!tourOn)return;endTour();if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault()}},true);
function settle(){
 for(let a of flying)a.cancel();flying=[];$('flight')?.remove()
}
function takeOff(k,forward,origin){
 settle();
 if(k===current||!Motion.active)return;
 const from=current,r=$('drawing').getBoundingClientRect();
 if(!r.width)return;
 const last=document.createElement('div');last.id='flight';last.inert=true;last.setAttribute('aria-hidden','true');
 const panel=$('drawing').cloneNode(true);
 panel.removeAttribute('id');panel.className='prior';
 let before=$('drawing').querySelector('canvas'),after=panel.querySelector('canvas');
 if(before&&after)after.getContext('2d').drawImage(before,0,0);
 last.append(panel);
 let frame=$('illustration').getBoundingClientRect();
 last.style.cssText='position:absolute;pointer-events:none;inset:0;overflow:hidden;z-index:1';
 panel.style.cssText='position:absolute;left:'+(r.left-frame.left)+'px;top:0;width:'+r.width+'px;height:'+r.height+'px';
 $('illustration').appendChild(last);
 if(!origin){let s=spots[from].find(a=>a.to===k);origin=s?(Motion.at(s.id)||[s.x,s.y]):[67,48]}
 let point=P[k].focus||[67,51];
 const back=spots[k].find(a=>a.to===from);
 const reverse=!forward||k==='home';
 if(reverse&&back)point=[back.x,back.y];

 const dx=(point[0]-origin[0])*r.width/100,dy=(point[1]-origin[1])*r.height/100;
 function play(n,frames,ms=1060,delay=0){
 let fx=n.animate(frames,{duration:ms,delay,fill:'both',easing:'linear'});flying.push(fx);return fx
 }
 const v=reverse?.75:2.0,end=reverse?.59:2.9,shift=(x,y,a)=>'translate3d('+x+'px,'+y+'px,0) scale('+a+')';
 const anchor=origin[0]+'% '+origin[1]+'%';
 panel.style.transformOrigin=anchor;
 const incoming=$('drawing');
 const len=reverse?860:1080;
 // New plate is revealed from the point of entry. Spatially match both views mid-flight.
 const rising=reverse?1.38:1.12;
 return ()=>{
 incoming.style.transformOrigin=point[0]+'% '+point[1]+'%';

 const cx=(point[0]*r.width/100+r.left-frame.left)/frame.width*100;
 const cy=point[1];
 let wipe=play(last,[{opacity:1},{offset:.33,opacity:1},{offset:.55,opacity:.985},{offset:.73,opacity:0},{opacity:0}],len);
 // Reveal the new picture from the point selected, moving across the paper.

 const mask='radial-gradient(ellipse 105% 136% at '+cx+'% '+cy+'%, transparent var(--inner), #000 var(--outer))';
 last.style.maskImage=mask;last.style.webkitMaskImage=mask;
 play(last,[{'--inner':'0%','--outer':'0%',offset:0},{'--inner':'0%','--outer':'0%',offset:.31},{'--inner':'13%','--outer':'37%',offset:.46},{'--inner':'55%','--outer':'89%',offset:.63},{'--inner':'110%','--outer':'130%',offset:.84},{'--inner':'110%','--outer':'130%',offset:1}],len);
 play(panel,[
 {transform:shift(0,0,1),easing:'cubic-bezier(.46,0,.82,.35)'},
 {offset:.43,transform:shift(dx*.80,dy*.80,v),easing:'cubic-bezier(.06,.42,.25,1)'},
 {transform:shift(dx,dy,end)}],len);
 play(incoming,[
 {transform:shift(-dx*.17,-dy*.17,rising),offset:0},
 {transform:shift(-dx*.17,-dy*.17,rising),offset:.33,easing:'cubic-bezier(.22,.64,.28,1)'},
 {transform:'none'}],len);
 play($('pins'),[{opacity:0},{opacity:0,offset:.64},{opacity:1}],len);
 play($('wires'),[{opacity:0},{opacity:0,offset:.58},{opacity:1}],len);
 for(let [i,n] of [$('title'),...$('side').children].entries()){
 play(n,[{opacity:0,transform:'translateY(5px)',clipPath:'inset(0 100% 0 0)'},{opacity:.8,offset:.58,clipPath:'inset(0 13% 0 0)'},{opacity:1,transform:'none',clipPath:'inset(0 0% 0 0)'}],440,320+i*62)
 }
 wipe.onfinish=()=>{if($('flight')===last)settle()}
 }
}
