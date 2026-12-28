// Regression checks for an atlas built by atlas.py. Requires Playwright and Chromium.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const filename=process.argv[2];assert(filename,'Pass an atlas HTML file');
 const b=await chromium.launch({headless:true,...(process.env.ATLAS_CHROME?{executablePath:process.env.ATLAS_CHROME}:{})});
 try{
  const page=await b.newPage({viewport:{width:1360,height:850},reducedMotion:'no-preference'});
  page.setDefaultTimeout(9800);
  const problems=[];page.on('pageerror',e=>{if(!problems.includes(e.message)){problems.push(e.message);console.error(e.message)}});
  await page.goto(pathToFileURL(path.resolve(filename)).href);
  await page.waitForSelector('.area');await page.evaluate(()=>document.fonts.ready);
  const act=id=>page.locator('button[data-action="'+id+'"]').first().click();
  await page.waitForFunction(()=>Motion.time>.2);
  if(process.argv[3])await page.screenshot({path:process.argv[3]+'-desktop.png'});
  await act('tour');await page.waitForFunction(()=>current===route[1]&&!$('flight'));
  await act('vocab');assert(await page.evaluate(()=>!tourOn&&mode==='word'));
  await page.locator('.wrow').first().click();await page.waitForSelector('.lex');
  if(await page.evaluate(()=>Boolean(A['w'+selected])))await page.waitForFunction(()=>!audioEl.paused||audioEl.currentTime>.1);
  await page.locator('.lexBack .sq').click();assert(await page.evaluate(()=>saved.has(selected)));
  await act('clear');await act('quiz');
  await page.evaluate(()=>answer(q.list.find(v=>v!==q.key)));await act('hint');
  for(let i=0;i<3;i++){
   await act('ans:'+await page.evaluate(()=>q.key));await act('nextq')
  }
  assert(await page.evaluate(()=>q.done&&q.score===2));await act('exit');await act('home');
  await page.waitForFunction(()=>!$('flight'));
  await act('motion');assert(await page.evaluate(()=>!Motion.active));
  const chain=await page.evaluate(()=>route.map((k,i)=>[k,guidePath[i][1]]));
  for(let [i,[src,key]] of chain.slice(0,4).entries()){
   if(i===chain.length-1)break;
   assert.equal(await page.evaluate(()=>current),src);
   await page.locator('#pins .area[data-id="'+key+'"]').click();
   assert.equal(await page.evaluate(()=>current),chain[i+1][0])
  }
  await act('back');await act('forward');
  const first=await page.evaluate(()=>P.home.zh);
  await page.locator('#search').fill(first);await page.locator('#search').press('Enter');
  assert.equal(await page.evaluate(()=>current),'home');
  await act('motion');
  for(const width of [1360,900,390]){
   await page.setViewportSize({width,height:width===900?780:850});
   const issues=await page.evaluate(async width=>{
    let bad=[];
    for(let k in P){
     switchTo(k);settle();await $('drawing').querySelector('img').decode();
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     if(width===1360){
      const get=()=>$('drawing').querySelector('canvas')?.toDataURL('image/jpeg',.74);
      const a=get();await new Promise(resolve=>setTimeout(resolve,280));
      if(!a||get()===a)bad.push([k,'no visible motion detected']);
     }
     if($('side').scrollHeight>$('side').clientHeight+4)bad.push([k,'text column overflows']);
     if($('title').getBoundingClientRect().bottom>$('side').getBoundingClientRect().top+1)bad.push([k,'heading overlaps text column']);
     const marks=$$('.anno').map(a=>a.getBoundingClientRect());
     for(let [idx,r] of marks.entries()){
      if(r.left<-.5||r.right>innerWidth+.5)bad.push([k,'label outside frame',idx]);
      if(marks.slice(idx+1).some(n=>n.top<r.bottom&&n.bottom>r.top&&n.left<r.right&&n.right>r.left))bad.push([k,'overlapping labels',idx])
     }
     for(let n of $$('#pins .area')){
       let r=n.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
       if(n.style.opacity!==''&&Number(n.style.opacity)<.16)continue;
       if(y>innerHeight)continue;
       const hit=document.elementFromPoint(x,y)?.closest('[data-id]')?.dataset.id;
       if(hit!==n.dataset.id)bad.push([k,'covered hotspot',n.dataset.id,hit])
     }
    }
    switchTo('home');settle();return bad
   },width);
   if(issues.length)problems.push([width,issues]);
   if(width===390&&process.argv[3])await page.screenshot({path:process.argv[3]+'-mobile.png',fullPage:true})
  }
  const info=await page.evaluate(()=>[M.en,M.kind,Object.keys(P).length,Object.keys(W).length,Object.keys(A).length]);
  console.log(JSON.stringify({atlas:info,issues:problems},null,2));assert.equal(problems.length,0);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
