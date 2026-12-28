'use strict';
const {meta:M,pages:P,words:W,tour:route}=BOOK;
const storageKey='place_atlas_'+M.key+'_';
const spots={},anchors={},short=k=>P[k].short||P[k].en;
for(const [k,v] of Object.entries(P)){
 spots[k]=v.spots;
 anchors[k]=v.spots.filter(a=>a.label).map(a=>[a.id,...a.label,a.title||(a.to?short(a.to):''),a.caption||(a.to?P[a.to].zh:''),a.to]);
 v.more=v.more||[...new Set(v.spots.map(a=>a.to).filter(Boolean))].slice(0,3)
}

const $=id=>document.getElementById(id),$$=s=>Array.from(document.querySelectorAll(s)),mini=()=>matchMedia('(max-width:740px) and (orientation:portrait), (max-width:590px)').matches;
const btn=(a,t='',i='',title='',cls='')=>`<button type="button" data-action="${a}" class="${cls}" ${title?`title="${title}" aria-label="${title}"`:''}>${i?ic(i):''}${t}</button>`;
const iconBtn=(a,i,title,cls='')=>btn(a,'',i,title,'sq '+cls);
let current='home',trail=['home'],pos=0,mode='explore',selected='',seen=new Set(),saved=new Set(),q=null,menu='',timer=0,played='',audioEl=new Audio(),noticeTimer=0,menuFilter='',bookTab='all';
try{saved=new Set(JSON.parse(localStorage.getItem(storageKey+'saved')||'[]'));seen=new Set(JSON.parse(localStorage.getItem(storageKey+'seen')||'[]'))}catch{}
const persist=()=>{try{localStorage.setItem(storageKey+'saved',JSON.stringify([...saved]));localStorage.setItem(storageKey+'seen',JSON.stringify([...seen]))}catch{}};
function toast(txt){$('notice').innerText=txt;$('notice').className='on';clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').className='',2000)}
let voiceToken=0;
function stop(){
 ++voiceToken;clearTimeout(timer);audioEl.onended=null;audioEl.pause();
 window.speechSynthesis?.cancel();played='';$$('.speaking').forEach(n=>n.classList.remove('speaking'))
}
function play(k,then){
 stop();let stamp=voiceToken;played=k;
 $$('[data-action="play:'+k+'"]').forEach(n=>n.classList.add('speaking'));
 let v='ws'.includes(k[0])?W[k.slice(1)]:P[k.slice(1)],txt='wp'.includes(k[0])?v?.en:v?.ex;
 let done=()=>{if(stamp!==voiceToken)return;played='';$$('.speaking').forEach(n=>n.classList.remove('speaking'));if(then)timer=setTimeout(then,280)};
 function read(){
  if(stamp!==voiceToken)return;
  if(!txt||!window.speechSynthesis||!window.SpeechSynthesisUtterance){toast('当前浏览器没有可用的英文语音');done();return}
  let utterance=new SpeechSynthesisUtterance(txt);
  utterance.lang=M.voice;utterance.rate=.88;
  const available=speechSynthesis.getVoices().filter(v=>v.lang.replace('_','-').toLowerCase()===M.voice.toLowerCase());
  let preferred=available.find(v=>v.localService)||available[0];if(preferred)utterance.voice=preferred;
  utterance.onend=done;utterance.onerror=()=>{if(stamp===voiceToken){toast('请检查设备的英文语音');done()}};
  speechSynthesis.speak(utterance);
 }
 if(!A[k])return read();
 audioEl.src=A[k];audioEl.onended=done;audioEl.play().catch(e=>{if(e.name!=='AbortError')read()})
}
function currentWords(){return spots[current].map(a=>a.id)}
const spot=id=>spots[current].find(s=>s.id===id);
function header(){
 $('nav').innerHTML=iconBtn('back','prev','后退')+iconBtn('forward','next','前进')+iconBtn('home','home',M.zh+'首页');
 $('nav').children[0].disabled=pos===0&&!selected&&mode==='explore';$('nav').children[1].disabled=pos===trail.length-1;
 let start=pos,used=0;
 for(let i=pos;i>=0;i--){used+=short(trail[i]).length+3;if(used>(window.innerWidth<1080?31:42)&&i!==pos)break;start=i;if(trail[i]==='home')break}
 $('crumb').innerHTML=(start>0?btn('history','…','','查看探索路径')+'<em>/</em>':'')+trail.slice(start,pos+1).map((k,i)=>(i?'<em>/</em>':'')+btn('step:'+(start+i),short(k),'',P[k].zh,start+i===pos?'here':'')).join('');
 $('go').innerHTML=ic('arrow');
 $('tools').innerHTML=tourBtn()+btn('vocab','<span>图中词汇</span>','book','图中词汇',mode==='word'?'active':'')+iconBtn('quiz','ears','听音找物', mode==='quiz'?'active':'')+iconBtn('motion',Motion.active?'motion':'still',Motion.active?'暂停画面动作':'开启画面动作','ambience')+iconBtn('full',document.fullscreenElement?'min':'max','切换全屏')+iconBtn('sources','info','使用说明与出处');
if(liveReady)$('tools').insertAdjacentHTML('afterbegin',btn('live',live?'实时已开':'实时探索','','实时绘图',live?'active':''));$('paper').dataset.place=current;$('paper').dataset.mode=mode;
}
function switchTo(k,log=true,origin){
 if(!P[k])return;
 const change=k!==current;stop();closeMenu();q=null;
 if(log&&change){trail.length=pos+1;trail.push(k);pos++}
 const land=takeOff(k,log,origin);
 Motion.mount('');
 current=k;mode='explore';selected='';document.title=short(k)+' · '+P[k].zh+'｜探索图鉴';
 $('drawing').innerHTML=`<img src="${I[k]}" alt="${P[k].zh}，可交互的场景插画" draggable="false">`;

 render();
 Motion.mount(k);if(land)land();
 if(mini())window.scrollTo(0,0)
}
const sound=(k,title)=>iconBtn('play:'+k,'audio',title||'听英文发音','sound');
function title(){
 const p=P[current];$('title').innerHTML=`<h1 lang="en" style="font-size:${mini()?'':Math.min(3.25,69/p.en.length)+'cqw'}">${p.en}</h1>${sound('p'+current,'听标题 · '+p.zh)}`
}
function destinations(){
 if(!P[current].more.length)return '';
 return `<section><h2>${current==='home'?(M.kind==='country'?'Around the country':M.kind==='region'?'Explore the region':'Explore the city'):'Explore further'}</h2><div class="related">${P[current].more.map(k=>btn('dest:'+k,`<span>${short(k)}</span><small>${P[k].zh}</small>${ic('right')}`)).join('')}</div></section>`
}
function words(){
 return `<section class="words"><h2>Picture words ${btn('vocab','全部 '+currentWords().length+ic('next'),'','','more')}</h2>${currentWords().slice(0,3).map(id=>wordRow(id)).join('')}</section>`
}
function wordRow(id){
 let w=W[id],s=spot(id);
 return btn('word:'+id,`${thumb(s)}<span>${w.en}</span><small>${w.zh}</small>${ic('audio')}`,'',w.en+' · '+w.zh,'wrow')
}
function thumb(s,ratio=1.3,k=current){
 if(!s)return '';
 let wide=ratio>2,sc=100/Math.max(10,s.rx*2*ratio,s.ry*2*ratio*(wide?1:.59)),sy=sc*(wide?1.78:1.03);
 const offset=(v,a)=>a<=1?50:Math.max(0,Math.min(100,(a*v-50)/(a-1)));
 return `<span class="${wide?'photo':'thumb'}" style="background-image:url('${I[k]}');background-size:${100*sc}% auto;background-position:${offset(s.x,sc)}% ${offset(s.y,sy)}%"></span>`
}
function listen(){return btn('quiz',`<span>Listen &amp; find</span><small>听音找物</small>${ic('arrow')}`,'ears','','listen')}
function story(){
 let p=P[current];return `<section class="story"><p lang="en">${p.ex.replace(/ (\S+)$/,' $1')} ${sound('f'+current,'听英文介绍')}</p><div>${p.cn}</div></section>`
}
function side(){
 let html='';
 if(q)html=quizPanel();
 else if(selected)html=wordPanel();
 else if(mode==='word')html=`<section id="vlist"><h2>Picture words ${iconBtn('vocab','cross','返回探索')}</h2>${currentWords().map(wordRow).join('')}</section>${listen()}`;
 else html=story()+destinations()+words()+listen();
 $('side').innerHTML=html;
}
function wordPanel(){
 const w=W[selected],s=spot(selected);let ix=currentWords().indexOf(selected);
 return `<div class="lex"><div class="lexBack">${btn('clear','返回','prev')}${iconBtn('save:'+selected,'star',saved.has(selected)?'取消收藏':'收藏单词',saved.has(selected)?'saved':'')}</div>
 ${thumb(s,2.32)}
 <div class="entry"><h3>${w.en}</h3>${sound('w'+selected)}</div><div class="phon">${w.ipa?"/"+w.ipa+"/":""} <span>${w.zh}</span></div>
 <div class="example"><p>${w.ex} ${sound('s'+selected,'听例句')}</p>${w.cn}</div>
 ${s.to?btn('dest:'+s.to,`走进 ${P[s.to].zh} ${ic('arrow')}`,'','','openObj'):''}
 <div class="lexNext">${iconBtn('wordprev','prev','上个词')}<span>${ix+1} / ${currentWords().length}</span>${iconBtn('wordnext','next','下个词')}</div></div>`
}
function word(id){
 if(!spot(id))return;
 closeMenu();if(q){answer(id);return}
 selected=id;seen.add(id);persist();render();play('w'+id,()=>play('s'+id));
 if(mini())$('side').scrollIntoView({block:'nearest',behavior:'smooth'})
}
function render(){
 header();title();side();pins();$('quiz').hidden=true;
}
const shape=(s)=>`left:${s.x}%;top:${s.y}%;width:${2*s.rx}%;height:${2*s.ry}%`;
function pins(){
 let spotsHere=spots[current],html='',links='',labels=[];
 if(!selected&&!q&&mode==='explore')labels=(anchors[current]||[]);
 if(!q&&!selected&&mode==='word')labels=wordLabels(spotsHere);
 for(let s of [...spotsHere].sort((a,b)=>b.rx*b.ry-a.rx*a.ry)){
 let dest= q?'ans:'+s.id:mode==='word'||!s.to||selected?'word:'+s.id:'dest:'+s.to;
 let active=selected===s.id||q?.hit===s.id;
 let mapped=labels.find(a=>a[0]===s.id);
 let tag=q?'找一找，位置 '+(spotsHere.indexOf(s)+1):dest.startsWith('dest')?P[s.to].zh+' · '+short(s.to):W[s.id].en+' · '+W[s.id].zh;
 let dot=!mapped&&!selected&&(!q||q.list.includes(s.id));
 if(q&&!q.list.includes(s.id))continue;
 html+=`<button data-id="${s.id}" style="${shape(s)}" aria-label="${tag}" data-action="${dest}" class="area ${mapped?'mapped':''} ${active?'marked':''} ${q?.bad===s.id?'wrong':''} ${q&&q.hint&&q.key===s.id?'helping':''}">${dot?'<b></b>':''}${!q&&!active&&!mapped?`<span>${tag}</span>`:''}</button>`;
 }
 labels.forEach(([id,x,y,en,cn,to],i)=>{
 let s=spot(id);if(!s)return;
 let fromLeft=x<s.x?1:-1,offset=Math.min(Math.abs(x-s.x)*.48,6)*fromLeft;
 let a=x*10,b=y*5.628,c=s.x*10,d=s.y*5.628;
 links+=`<g data-link="${id}"><path d="M${a} ${b}H${(x+offset)*10}L${c} ${d}"/><circle cx="${c}" cy="${d}" r="3.3"/></g>`;
 let txt=en||W[id].en;
 html+=`<button data-id="${id}" class="anno ${en?'isPlace':''} ${current==='home'&&i===0?'intro':''}" style="left:${x}%;top:${y}%" data-action="${to?'dest:'+to:'word:'+id}"><span>${txt}${to?ic('right'):ic('audio')}</span><small>${cn||W[id].zh}</small></button>`
 });
 $('pins').innerHTML=html;$('wires').innerHTML=links;if(current===$('paper').dataset.place)Motion.sync();
}
function wordLabels(arr){
 let placed=[],candidates=[];
 for(let s of arr){
 let width=Math.max(9.6,4+W[s.id].en.length*.8),best=null;
 for(let r of [11,16,22,30])for(let [vx,vy] of [[0,-1],[0,1],[-1,.35],[1,.45],[-.9,-.8],[.9,-.85]]){
 let x=Math.min(99-width/2,Math.max(30+width/2,s.x+vx*r)),y=Math.max(7,Math.min(93,s.y+vy*r));
 let cost=Math.hypot((x-s.x)*1.6,y-s.y);
 for(let other of arr)if(Math.abs(other.x-x)<width/2+2.5&&Math.abs(other.y-y)<7)cost+=80;
 for(let p of placed)if(Math.abs(x-p.x)<(p.width+width)/2+1.5&&Math.abs(y-p.y)<11)cost+=500;
 if(!best||best.cost>cost)best={x,y,cost,width}
 }
 if(best.cost<500){placed.push(best);candidates.push([s.id,best.x,best.y])}
 }
 return candidates
}
