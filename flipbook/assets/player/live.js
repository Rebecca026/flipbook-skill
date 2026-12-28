
let liveReady=!!window.ATLAS_TOKEN,live=false,creating=false;const mem=new Map();
function toggleLive(){
 if(live){live=false;header();toast('已切回预绘图鉴');return}
 if(window.confirm('要开启实时探索吗？点击插画会向 OpenAI API 发送当前插图、点击位置和最近的主题，生成新的图和词汇。每次新生成都会产生 API 费用。新增插图有转场和词汇，没有预绘动画，可能需要数分钟。可随时切回预绘图鉴。')){live=true;resetMode();header();toast('已开启实时探索，点击画中任意细节。')}
}
async function makeNext(x,y,hint){
 if(creating||!liveReady||!live)return;
 let parent=current,key=[parent,Math.round(x),Math.round(y),hint].join('-');
 if(mem.has(key)){switchTo(mem.get(key),true,[x,y]);return}
 creating=true;
 const overlay=document.createElement('div');overlay.className='forming';overlay.innerHTML='<div>正在绘制下一层…<br><small>可以先继续看图，绘制需要一点时间。</small></div>';$('page').append(overlay);
 try{
 const result=await fetch('/expand',{method:'POST',headers:{'Content-Type':'application/json','X-Atlas-Token':window.ATLAS_TOKEN},body:JSON.stringify({image:I[current],x,y,hint,place:M.en,level:M.level,voice:M.voice,trail:trail.slice(Math.max(0,pos-4),pos+1).map(d=>P[d].en)})});
 if(!result.ok)throw new Error('API request failed');
 let d=await result.json(),id='added_'+mem.size,back=parent;
 while(P[id])id+='_x';
 const clean=t=>String(t??'').replace(/[&<>"\x60\\]/g,'').slice(0,140);
 let safe=(v,limit=140)=>({en:clean(v.en).slice(0,limit),zh:clean(v.zh).slice(0,20),ex:clean(v.ex),cn:clean(v.cn),ipa:clean(v.ipa)});
 if(!Array.isArray(d.words)||d.words.some(v=>![Number(v.x),Number(v.y)].every(Number.isFinite))||d.words.length<3||!/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(d.image))throw Error('bad result');
 let test=new Image();test.src=d.image;await test.decode();
 P[id]={...safe(d,26),motion:[],more:[...new Set([back,'home',...P[back].more])].slice(0,3)};
 I[id]=d.image;spots[id]=d.words.slice(0,6).map((a,i)=>{let k=id+'_'+i;W[k]=safe(a,23);return {id:k,x:Math.max(32,Math.min(97,+a.x||65)),y:Math.max(4,Math.min(96,+a.y||50)),rx:4,ry:5}});
 P[id].spots=spots[id];anchors[id]=wordLabels(spots[id]).slice(0,3);mem.set(key,id);
 if(current===parent&&live)switchTo(id,true,[x,y]);else toast('已画好新场景，可从地点目录打开。')
 }catch(e){toast('暂时无法生成新图，请检查模型权限与服务连接。')}finally{overlay.remove();creating=false}
}

