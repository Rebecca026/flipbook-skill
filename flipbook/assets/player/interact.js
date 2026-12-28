
function closeMenu(){menu='';$('popup').hidden=true;$('search').value='';$('omnibox').classList.remove('typing');$('search').blur()}
function openMenu(type='index'){
 menu=type;$('popup').hidden=false;
 $('popup').innerHTML=`<div class="menu"><div id="menuHead"></div><div id="results"></div></div>`;
 $('menuHead').innerHTML=`<h2>${type==='sources'?'About this atlas':M.en}</h2>${type==='index'?['all','words','saved'].map((a,i)=>btn('tab:'+a,['地点','词汇','收藏 '+saved.size][i],'','',bookTab===a?'tab sel':'tab')).join(''):''}${iconBtn('close','cross','关闭')}`;
 if(type==='index')showResults();
 if(type==='sources'){
 let narrated=Object.keys(A).length===2*(Object.keys(P).length+Object.keys(W).length);
 $('results').innerHTML=`<div class="sources"><p>${M.zh} · ${M.level}。点图进下一层，点词听读音和例句。自动漫游中可随时点图接手。波纹按钮控制画面动作。</p><p>图鉴有 ${Object.keys(P).length} 个预绘场景，${Object.keys(W).length} 个英文词或短语。建筑内部、时间和路线是教学示意。插图与动作经过简化。听音练习时物体停在固定位置。字体 Fraunces 采用 SIL OFL 授权。</p><p>${narrated?'已内置英文音频。':'未内置的英文音频使用设备朗读，声音和可用性取决于浏览器。'}${M.credits||''}</p><h2>Sources</h2>${M.sources.map(([name,url])=>`<a target="_blank" rel="noopener noreferrer" href="${url}">${name} ↗</a>`).join('')}</div>`
 }
}
function owner(id){return spot(id)?current:Object.keys(spots).find(k=>spots[k].some(a=>a.id===id))}
function showResults(){
 let query=$('search').value.toLowerCase().trim(),result='';
 if(query||bookTab==='all')for(let [k,p] of Object.entries(P)){
 if(query&&!(p.en+' '+p.zh+' '+(p.aliases||'')).toLowerCase().includes(query))continue;
 result+=btn('dest:'+k,`<span class="stamp" style="background-image:url('${I[k]}')"></span><span>${p.en}<small>${p.zh}</small></span>${ic('right')}`,'','','item')
 }
 if(query||bookTab!=='all')for(let [k,w] of Object.entries(W)){
 if(!owner(k)||(!query&&bookTab==='saved'&&!saved.has(k)))continue;
 if(query&&!(w.en+w.zh).toLowerCase().includes(query))continue;
 result+=btn('find:'+k,`<span>${w.en}<small>${w.zh} · ${P[owner(k)].zh}</small></span>${saved.has(k)?ic('star'):ic('next')}`,'','','item')
 }
 $('results').innerHTML=result||`<p class="empty">${!query&&bookTab==='saved'?'点单词旁的星星，把它留在这里。':'换个地点或物品名称试试。'}</p>`
}
function startQuiz(){
 stop();closeMenu();selected='';mode='quiz';
 let list=spots[current].filter(s=>s.quiz!==false).map(s=>s.id);
 let shuffle=list.map(k=>[Math.random(),k]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]).slice(0,3);
 q={list,order:shuffle,i:0,key:shuffle[0],bad:'',hit:'',hint:false,score:0,miss:false};render();play('w'+q.key);
}
function quizPanel(){
 let w=W[q.key];if(q.done)return `<div class="practice"><h2>Well done!</h2><h3>${q.score} / ${q.order.length}</h3><p>第一次就找对了 ${q.score} 个。</p>${q.order.map(k=>btn('play:w'+k,W[k].en+' · '+W[k].zh,'audio','','exampleAudio')).join('')}${btn('retry','再听一次','ears','','listen')}${btn('exit','继续探索','prev','','backlink')}</div>`;
 return `<div class="practice"><h2>Listen &amp; find ${iconBtn('exit','cross','退出听音找物')}</h2><div class="step">${q.i+1} / ${q.order.length}</div>${btn('play:w'+q.key,'再听一次','audio','','repeat')}<p>${q.hit?'找到了！':q.bad?'再试试，听听这个词。':'听一听，再点画里的物品。'}</p>
 ${q.hit?`<h3>${w.en}</h3><p>${w.zh}</p><p>${w.ex}</p>${btn('nextq',q.i===q.order.length-1?'看看结果':'下一题','arrow','','listen')}`:btn('hint',q.hint?w.zh:'给我一个提示','eye','','hint')}
 </div>`
}
function answer(id){
 if(!q||q.done||q.hit)return;
 if(id===q.key){q.hit=id;q.bad='';if(!q.miss&&!q.hint)q.score++;seen.add(id);persist();play('s'+id)}
 else {q.bad=id;q.miss=true;play('w'+q.key)}
 side();pins()
}
function resetMode(){q=null;mode='explore';selected='';stop();render()}
function matchAt(x,y,filter=false){
 let best,dist=Infinity;
 for(let s of spots[current]){
 if(filter&&q&&!q.list.includes(s.id))continue;
 let score=Math.hypot((s.x-x)/(2+s.rx*.38),(s.y-y)/(3+s.ry*.38));
 if(score<dist){best=s;dist=score}
 }
 return best
}
function act(a,n){
 let [cmd,id]=a.split(':'),s=n?.dataset?.id?spot(n.dataset.id):null;
 if(cmd==='live'){toggleLive();return}
 if(cmd==='tour'){toggleTour();return}
 if(cmd==='motion'){endTour();Motion.toggle();return}
 if(cmd==='step'){pos=+id;switchTo(trail[pos],false);return}
 if(cmd==='history'){openMenu('history');$('menuHead').querySelector('h2').textContent='Your journey';$('results').innerHTML=trail.map((k,i)=>btn('step:'+i,(i+1)+'. '+short(k)+' · '+P[k].zh,i===pos?'check':'','','item')).join('');return}

 if(cmd==='play'){play(id);return}
 if(cmd==='close'){closeMenu();return}
 if(cmd==='tab'){bookTab=id;$('search').value='';openMenu();return}
 if(cmd==='dest'){switchTo(id,true,s?Motion.at(s.id)||[s.x,s.y]:undefined);return}
 if(cmd==='find'){let k=owner(id);switchTo(k);mode='word';word(id);return}
 if(cmd==='home'){switchTo('home');return}
 if(cmd==='back'){if(selected){act('clear');return}if(mode!=='explore'){resetMode();return}if(pos>0)switchTo(trail[--pos],false);return}
 if(cmd==='forward'){if(pos<trail.length-1)switchTo(trail[++pos],false);return}
 if(cmd==='word'){word(id);return}
 if(cmd==='clear'){selected='';stop();render();return}
 if(cmd==='vocab'){stop();closeMenu();q=null;selected='';mode=mode==='word'?'explore':'word';render();return}
 if(cmd==='wordnext'||cmd==='wordprev'){let l=currentWords();word(l[(l.indexOf(selected)+(cmd==='wordnext'?1:-1)+l.length)%l.length]);return}
 if(cmd==='save'){if(saved.has(id))saved.delete(id);else saved.add(id);persist();side();toast(saved.has(id)?'已加入收藏':'已移出收藏');return}
 if(cmd==='full'){if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('当前窗口不支持全屏'));else document.body.classList.toggle('fit');return}
 if(cmd==='sources'){openMenu('sources');return}
 if(cmd==='quiz'){if(q){resetMode();return}startQuiz();if(mini())window.scrollTo(0,0);return}
 if(cmd==='exit'){resetMode();return}
 if(cmd==='retry'){startQuiz();return}
 if(cmd==='ans'){answer(id);return}
 if(cmd==='hint'){q.hint=true;side();pins();play('w'+q.key);return}
 if(cmd==='nextq'){q.i++;if(q.i===q.order.length){q.done=true;side();return}Object.assign(q,{bad:'',hit:'',key:q.order[q.i],hint:false,miss:false});side();pins();play('w'+q.key);return}
}
function travel(s){if(!s)return;if(q)answer(s.id);else if(mode==='word'||selected)word(s.id);else if(s.to)switchTo(s.to,true,[s.x,s.y]);else word(s.id)}
document.addEventListener('click',e=>{
 const t=e.target,n=t.closest('[data-action]');
 if(live&&!menu&&!q&&mode==='explore'&&!selected&&t.closest('#illustration')){
   const r=$('drawing').getBoundingClientRect(),s=n?.dataset?.id?spot(n.dataset.id):null;
   makeNext(s?.x??(e.clientX-r.left)*100/r.width,s?.y??(e.clientY-r.top)*100/r.height,s?W[s.id].en:'');return
 }
 if(n){act(n.dataset.action,n);return}
 if(t.closest('#go')){if(menu==='index'&&$('search').value.trim())$('results').querySelector('button')?.click();else{bookTab='all';$('search').focus();openMenu()}return}
 if(t.closest('#search'))return;
 if(menu){if(!t.closest('.menu'))closeMenu();return}
 if(!t.closest('#illustration'))return;
 let r=$('drawing').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;
 let s=matchAt(x,y,true);
 if(q){if(Math.hypot((x-s.x)/Math.max(s.rx,3),(y-s.y)/Math.max(s.ry,4))<1.35)answer(s.id);else toast('点图上的圆点试试');return}
 if(x>28&&s&&Math.hypot((x-s.x)/(s.rx+1.3),(y-s.y)/(s.ry+2))<1.28&&!Motion.at(s.id))travel(s)
});
$('search').onfocus=()=>{bookTab='all';$('omnibox').classList.add('typing');openMenu()};
$('search').oninput=()=>{if(menu!=='index')openMenu();showResults()};
document.addEventListener('fullscreenchange',header);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(menu)closeMenu();else if(selected)act('clear');else if(mode!=='explore')resetMode();else act('back');return}
 if(document.activeElement===$('search')){if(e.key==='Enter')$('results').querySelector('button')?.click();return}
 if(e.metaKey||e.ctrlKey||e.altKey||menu)return;
 if(e.key==='/'){e.preventDefault();$('search').focus()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){let right=e.key==='ArrowRight';act(selected?(right?'wordnext':'wordprev'):(right?'forward':'back'))}
});
document.addEventListener('pointerover',e=>{
 let n=e.target.closest('[data-id],.wrow');if(!n||q||mini())return;
 let key=n.dataset.id||n.dataset.action.split(':')[1];$$('[data-id="'+key+'"],[data-link="'+key+'"]').forEach(v=>v.classList.add('lit'))
});
document.addEventListener('pointerout',e=>{if(e.target.closest('[data-id],.wrow'))$$('.lit').forEach(v=>v.classList.remove('lit'))});
switchTo('home');

