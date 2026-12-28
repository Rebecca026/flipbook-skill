// Animated plates. All scenery is laid out in the same 810 × 456 projection.
// Characters, vehicles, water, escapements and weather are drawn independently.
const Motion=(()=>{
const S=Math.sin,C=Math.cos,PI=Math.PI,T=2*PI,ink='#4b443a',ivory='#fbf5e8',gold='#e7c37f',
 clip01=x=>Math.max(0,Math.min(1,x)),fract=x=>x-Math.floor(x),fade=(x,f=.11)=>clip01(Math.min(x,1-x)/f);
let c,cv,im,t=0,clockTime=0,scene='',last=0,raf=0,targets={},levers={},delay=0;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let run=!reduced.matches;
function p(data,f,s=ink,w=.55){
 let path=typeof data==='string'?new Path2D(data):data;
 if(f){c.fillStyle=f;c.fill(path,'evenodd')}if(s&&w){c.strokeStyle=s;c.lineWidth=w;c.stroke(path)}
}
function line(d,s=ink,w=.55){p(d,null,s,w)}
function poly(pts,f,s,w){p('M'+pts.join('L')+'Z',f,s,w)}
function ell(x,y,rx,ry,f,s,w,a=0){let a1=new Path2D();a1.ellipse(x,y,rx,ry,a,0,T);p(a1,f,s,w)}
function seg(x,y,x1,y1,color,w){line('M'+x+' '+y+'L'+x1+' '+y1,color,w)}
function stack(x=0,y=0,z=1,b=z,alpha=1){c.save();c.translate(x,y);c.scale(z,b);c.globalAlpha*=clip01(alpha)}
function pop(){c.restore()}
function cut(path){c.save();c.clip(new Path2D(path))}
function front(path){cut(path);c.drawImage(im,0,0,810,456);pop()}
function glow(x,y,r,col,alpha=1){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');stack(x,y,1,1,alpha);ell(0,0,r,r,g,null);pop()}
function grad(x,y,xx,yy,...colors){let g=c.createLinearGradient(x,y,xx,yy);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function rnd(i){return fract(S(i*12.398+1)*365.27)}
function track(key,x,y,opacity=1){
 if(mode!=='explore'||selected||q)return;const el=targets[key];if(!el)return;
 if(!el.node.isConnected)bind();
 const h=targets[key];if(!h)return;
 // Keep moving hit areas, word anchors and connecting lines on the same point.
 const u=x/8.1,v=y/4.56;
 h.node.setAttribute('data-moving','');
 h.node.style.left=u+'%';h.node.style.top=v+'%';
 h.node.style.opacity=opacity;h.node.style.pointerEvents=opacity<.16?'none':'auto';
 if(h.link){
 const X=u*10,Y=v*5.628;
 h.link.firstChild.setAttribute('d',h.prefix+'L'+X+' '+Y);
 h.link.lastChild.setAttribute('cx',X);h.link.lastChild.setAttribute('cy',Y);h.link.style.opacity=opacity
 }
 levers[key]=[u,v]
}
function bind(){
 targets={};
 for(let n of $$('#pins .area')){
 let key=n.dataset.id,link=$('wires').querySelector('[data-link="'+key+'"]');
 targets[key]={node:n,link,label:$('pins').querySelector('.anno[data-id="'+key+'"]'),prefix:link?.firstChild.getAttribute('d').split('L')[0]}
 }
}
const wool=['#af7461','#7c918a','#65737a','#b59972','#e6d5b6','#817670','#566571','#b39c89'];
function walker(x,y,h,phase,kind=0,direction=1,a=1,guard=false){
 // Two articulated legs in alternating stance/swing, opposed arm swing and head bob.
 const coat=guard?'#b74839':wool[kind%8],leg=guard?'#373a3b':'#655e55',s=S(phase),bob=-.42*s*s;
 stack(x,y,h/22*direction,h/22,a);
 ell(.2,.2,4.4,1.1,'#41342232',null);
 function limb(j){
 let k=s*j,m=Math.max(C(phase)*j,0),dx=k*(guard?4.7:3.8),dy=-1.05-m*1.55;
 let knee=dx*.53+1.5*m;
 let d='M0 '+(-9+bob)+' L'+knee+' '+(-5-m*.9)+' L'+dx+' '+dy;
 line(d,ink,1.8);line(d,leg,1.05);seg(dx-.22,dy,dx+1.5,dy+.2,ink,1.15)
 }
 limb(-1);limb(1);
 stack(0,bob);
 let elbow=-s*2.1;
 seg(-.3,-15.7,-elbow*1.9,-9.7,ink,1.8);
 p(kind%3==0&&!guard?'M-1-17Q-3-16-2.4-12L-3.6-6Q0-5 3.3-6L2.2-12Q3-17-1-17Z':'M-1-17Q-3-16-2.3-13L-2.6-8.8 2.7-8.8 2.2-14Q2.4-17-1-17Z',coat,ink,.8);
 ell(.15,-18.9,1.8,2.1,kind%4?'#efcfac':'#b68362',ink,.6);
 if(guard){
 p('M-2-18Q-3-24 0-24Q3-24 2-18Z','#302e2c');line('M-2.2-16L2.2-10M-2.3-10H2.3',ivory,1)
 }else{
 p('M-1.6-18Q-3-21.4.2-21Q1.9-21 2-19.8L0-19.8-1-18Z',kind%2?'#644f3c':'#977e64');
 if(kind===4)line('M-2.8-19.7H2.8',ink,1)
 }
 let arm='M-.85-15.5L'+(elbow-1)+',-12L'+(elbow*1.95+.15)+',-9.7';
 line(arm,ink,2);line(arm,coat,1.13);pop();pop()
}
function people(x,y,X,Y,h,num,sec,offset=0,dh=0){
 for(let i=0;i<num;i++){
 const u=fract(t/sec+offset+i/num+.085*rnd(i+26)),phase=t*(5.9+.8*rnd(i))+8*i;
 let yy=y+(Y-y)*u+(i%2?1.7:-1.7);
 walker(x+(X-x)*u,yy,h+dh*u,phase,(i+Math.floor(x))%8,X>x?1:-1,fade(u,.095))
 }
}
function bird(x,y,r,phase,alpha=1,dir=1){
 const lift=(.8*S(phase)-.2)*.72,tip=lift*.93+S(phase-1.4)*.3;
 stack(x,y,dir*r,r,alpha);
 c.rotate(-.07+.11*S(phase*.3));
 for(let side of [-1,1]){
 stack(0,0,side,1);
 p('M0 0 Q.34 '+(lift-.24)+' .64 '+(lift-.13)+' Q.9 '+(tip-.04)+' 1.18 '+(tip+.19)+' Q.57 '+(lift-.16)+' .13 .16Z',ivory,ink,.075);
 line('M.87 '+(tip+.003)+'L1.18 '+(tip+.19),ink,.095);pop()
 }
 ell(0,.08,.2,.091,'#ece3cf',ink,.05);pop()
}
function flock(x,y,X,Y,size,n=4,secs=14,off=.25){
 const k=fract(t/secs+off);
 for(let j=0;j<n;j++){
 const u=k-j*.028;
 bird(x+(X-x)*u,y+(Y-y)*u+S(u*8+j*.4)*8+S(j*3.8)*10+j*2,size*(.75+.28*S(j*4)),t*4.8+j*2.3,fade(u,.12)*.92)
 }
}
function ripples(x,y,width,height,count=28,angle=-.34){
 stack(x,y);c.rotate(angle);
 for(let i=0;i<count;i++){
 let life=fract(t*.5+rnd(i)*4),dx=(rnd(i+40)-.5)*width+life*6,dy=(rnd(i+130)-.5)*height;
 let len=(1.8+rnd(i+233)*9)*S(life*PI);
 seg(dx,dy,dx+len,dy+.32*S(t+i),i%3?'#ffffffb3':'#537e925f',.3+.47*rnd(i+30))
 }
 pop()
}
function liner(x,y,z=1,dir=1,alpha=1,tilt=.36){
 stack(x,y+S(t*2.1)*.72,z*dir,z,alpha);c.transform(1,-tilt,0,1,0,0);
 for(let i=0;i<14;i++){
 const v=fract(t*.86+i*.173);
 stack(37+39*v,(i%2?1:-1)*(4+4*v+rnd(i)*3)+6,1,1,1-v);
 line('M-14 0q6-1 18 0',i%3?'#fffdf5be':'#6391a477',.84);pop()
 }
 p('M-43 3Q-47 8-35 11L33 12Q44 10 42 6L38 4Z','#56758057',null);
 p('M-45-2Q-45 6-35 9L34 9L42 4V-2Z','#f6ebdc');line('M-42 5 Q-40 8-32 8 H34L41 4','#a2553e',1);
 p('M-45-2Q-34-10-24-9L41-7L42-2 33 3-29 2Q-40 2-45-2Z','#d5c7ad');
 p('M-32-6V-12L25-13 35-9V0H-24Z',ivory);
 p('M-33-12L-22-16H28L35-10-24-9Z','#ede9dd');
 p('M-32-12L-24-9V-2L-32-6Z','#ded3c2');
 for(let i=0;i<10;i++){let q=-22+5.6*i;poly([[q,-7.7],[q+3.7,-7.7],[q+3.7,-3],[q,-3]],'#7d9091',ink,.49)}
 line('M-31-10L-26-8V-5L-31-7ZM-30 0L35 1',ink,.73);
 for(let i=-14;i<=24;i+=6)seg(i,-10,i+1,-15,'#a99f8d',.49);
 p('M-9-14V-18H-4V-14Z','#b5513c');seg(-33,-7,-33,-14,ink,.8);
 line('M-46 2Q-42 12-22 11M-40 10Q-28 15-13 13M16 11L37 11','#fffcf6',1.15);
 pop()
}
function tire(x,y,rad,speed=8){
 ell(x,y,rad*.84,rad,'#373533',ink,.65);
 ell(x+.2,y,rad*.53,rad*.6,'#b7aea0',ink,.58);
 let a=t*speed;
 seg(x+rad*.38*C(a),y+rad*.42*S(a),x-rad*.38*C(a),y-rad*.42*S(a),ink,.6)
}
function car(x,y,size,bus=true,dir=1,alpha=1,grade=.245){
 stack(x,y,dir*size,size,alpha);c.transform(1,grade,0,1,0,0);
 const face=bus?'#bd5741':'#555451',light=bus?'#dd8367':'#747472',roof=bus?'#e6a28a':'#8b8982';
 ell(-1,6,27,5,'#413c332d',null);
 if(bus){
 p('M-26 6V-13Q-25-19-19-19H17L26-15V5L17 9H-22Q-26 9-26 6Z',face,ink,.8);
 p('M-26-12Q-26-19-20-20H16Q24-19 26-14L17-12Q16-16 11-16H-21Q-25-16-26-12Z',roof);
 p('M17-12L26-14V5L17 9Z',light);
 for(let i=0;i<7;i++){
 let a=-23+5.48*i;for(let b of [-13,-1]){
 poly([[a,b],[a+4.3,b],[a+4.3,b+5],[a,b+5]],i%4?'#cbd3cf':'#a2b3b8',ink,.57);
 seg(a+.6,b+.5,a+1,b+4.3,ivory,.6);
 if((i+b)%2){ell(a+2.8,b+2.6,.8,.94,'#675b51',null);seg(a+2.8,b+3.6,a+2.8,b+4.8,'#5b5349',2)}
 }}
 p('M-25-6H17L25-9V-6L17-3H-25Z',ivory,'#744837',.45);
 for(let h of [-12,0])poly([[18,h],[25,h-2],[25,h+3],[18,h+5]],'#a5b7b8',ink,.62);
 seg(21,-1,21,4,ink,.56);seg(21,-12,21,-8,ink,.56);
 line('M-25 6H17L25 3',ivory,.63);seg(-17,0,-17,8,ink,.75);seg(9,0,9,8,ink,.75);
 tire(-18,8,3.6);tire(9,8,3.6);ell(23,5,1,.9,'#ffdf90',ink,.4)
 }else{
 p('M-23 7V-2L-18-4Q-16-14-11-14H8Q13-14 16-5L22-3Q24-2 23 5L17 8Z',face,ink,.9);
 p('M-14-11H6L10-5H-16ZM9-12H12L16-6 13-5Z','#b6bfbc');
 p('M-14-12L-10-15H9L13-12Z',roof);
 seg(-4,-12,-4,6,ink,1);seg(5,-5,5,7,ink,.68);seg(-21,5,18,5,'#dbd0be',.7);
 tire(-14,7,4.4);tire(12,7,4.4);ell(20,0,1.3,1.8,ivory,ink,.74)
 }
 pop()
}
function hands(x,y,r,ratio,skew,base=.16){
 stack(x,y);c.transform(ratio,skew,0,1,0,0);
 ell(0,0,r,r,'#f8f5ed','#6d6459',.7);
 for(let i=0;i<60;i++){
 stack();c.rotate(i*T/60);seg(0,-r*.97,0,-r*(i%5?.922:.84),'#34434d',Math.max(.42,r*(i%5?.009:.026)));pop()
 }
 if(r>30){
 c.fillStyle='#304256';c.textAlign='center';c.font=(.192*r)+'px Georgia';
 for(let [i,v] of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].entries()){
 stack();c.rotate(i*PI/6);c.fillText(v,0,-r*.655);pop()
 }
 for(let i=0;i<24;i++){
 stack();c.rotate(i*T/24);line('M0 0 Q'+r*.15+' '+(-r*.52)+' 0 '+(-r*.61),'#a99980',.48);pop()
 }
 ell(0,0,r*.62,r*.62,null,'#655637',.9)
 }
 for(let j=0;j<2;j++){
 stack();c.rotate(j?T*(base+clockTime/36):T*((10+base+clockTime/36)/12));let w=Math.max(.8,r*(j?.021:.032)),l=r*(j?.93:.58);
 p('M0 '+(-l)+'L'+w*1.62+' '+(-l*.75)+'L'+w+' '+(-l*.6)+'V'+r*.105+'H-'+w+'V'+(-l*.6)+'L-'+w*1.62+' '+(-l*.75)+'Z','#26394b','#14212b',.25);pop()
 }
 ell(0,0,Math.max(1.2,r*.047),Math.max(1.2,r*.047),gold,ink,.6);pop()
}
const rims=new Map();
function gearPath(n,spokes){
 const id=n+'-'+spokes;if(rims.has(id))return rims.get(id);
 let out=new Path2D();
 for(let i=0;i<n;i++)for(let [u,r] of [[-.5,.922],[-.3,.926],[-.195,1],[.195,1],[.3,.926],[.5,.922]]){
 const a=(i+u)*T/n;out.lineTo(r*C(a),r*S(a))
 }
 out.closePath();
 for(let i=0;i<spokes;i++){
 let a=i*T/spokes,b=a+T/spokes;
 out.moveTo(.29*C(a+.22),.29*S(a+.22));out.lineTo(.75*C(a+.077),.75*S(a+.077));
 out.quadraticCurveTo(.82*C(a+.072),.82*S(a+.072),.822*C(a+.16),.822*S(a+.16));
 out.arc(0,0,.822,a+.16,b-.16);out.quadraticCurveTo(.82*C(b-.072),.82*S(b-.072),.75*C(b-.077),.75*S(b-.077));
 out.lineTo(.29*C(b-.22),.29*S(b-.22));out.quadraticCurveTo(.18*C((a+b)/2),.18*S((a+b)/2),.29*C(a+.22),.29*S(a+.22));out.closePath()
 }
 rims.set(id,out);return out
}
function gear(x,y,r,sx,sy,rot,n=36,spokes=6,depth=3,sk=0,stroke=.72){
 // Parallel projection, stepped tooth side faces and a fixed light source.
 let path=gearPath(n,spokes);
 stack(x,y);
 for(let i=depth;i>=0;i-=1){
 stack(sy<1?0:i*.72,sy<1?i:i*.2);
 c.transform(r*sx,r*sk,0,r*sy,0,0);
 const f=i?grad(-.9,0,.9,0,'#99784d','#d5ad63','#ac8650','#e7c382','#94724a'):grad(-.68,-.7,.66,.73,'#c9a663','#f2d79b','#e1b775','#f6dba1','#cea456');
 c.rotate(rot);p(path,f,i===0||i===depth?ink:null,stroke/r);
 if(!i){
 for(let j=0;j<n;j++){let a=j*T/n;seg(.984*C(a-.9/n),.984*S(a-.9/n),.984*C(a+.9/n),.984*S(a+.9/n),'#fff3cd',1/r)}
 ell(0,0,.85,.85,null,'#fff5d5',.85/r);
 ell(0,0,.24,.24,'#d4ae6f',ink,stroke/r);ell(0,0,.212,.212,'#f2d496',ink,stroke/r);
 for(let j=0;j<4;j++)ell(.168*C(j*PI/2),.168*S(j*PI/2),.024,.024,'#9f907a',ink,stroke/r);
 ell(0,0,.102,.102,'#918374',ink,stroke/r)
 }
 pop()
 }
 pop()
}
function pend(x,y,len,width,height,angle,key){
 let a=S(t*PI/1.61)*angle,xx=x+len*S(a),yy=y+len*C(a);
 seg(x,y,xx,yy,'#483e32',width*.22);seg(x,y,xx,yy,'#debd7b',width*.12);
 stack(xx,yy);c.rotate(-a-.24);
 ell(2,0,width,height,'#a8864c',ink,.8);ell(0,0,width,height,grad(-width,0,width,0,'#bc985c','#f6e0a9','#dcc380','#efd391'),ink,.75);
 ell(0,0,width*.9,height*.93,null,'#fff2bf',.56);pop();
 if(key)track(key,xx,yy)
}
function steam(x,y,h,sz,n=3){
 for(let i=0;i<n;i++)for(let j=0;j<16;j++){
 const u=fract(t*.38+i*.37+j*.059),xx=x+(i-n*.5)*sz+(S(u*6+t*1.8+i*2)+.5*u)*sz*.52;
 stack(xx,y-h*u,1,1,.6*S(u*PI));
 let a=sz*(.48+u*.72);
 ell(0,0,a,h*.068,'#fffef9a3',null);
 if(i%2===0)seg(0,-.2,a*.23,-h*.062,'#96795a61',.62);
 pop()
 }
}
function butterfly(x,y,r,i){
 stack(x+27*S(t*1.32+i*4),y+9*C(t*2+i)+3.6*S(t*4),r,r);c.rotate(.3*S(t*3));
 for(let s of [-1,1]){
 stack(0,0,s*(.6+.38*S(18*t+i)),1);
 p('M0 0Q1-5 5-4Q7-2 3 1Q4 4 1.5 3.5L0 2Z',i%2?'#fdf3cf':'#d3965f',ink,.46);ell(3,-2,.65,.72,ink,null);pop()
 }
 seg(0,-1,0,2.5,ink,.85);pop()
}
function halo(x,y,r=20){glow(x,y,r,'#ffe398af',.68+.23*S(t*3+x)+.08*S(t*13+y))}
function motes(x,y,w,h,n=24){
 for(let i=0;i<n;i++){
 let u=fract(t*.094+rnd(i));
 stack(x+w*rnd(i+91)+6*S(t+i),y+h*(1-u),1,1,S(u*PI));
 ell(0,0,.5+rnd(73+i)*.7,.5+rnd(73+i)*.7,'#ffffe9e0','#a9996444',.3);pop()
 }
}
// All positions and path endpoints use the same percentage coordinates as hotspots.
function arrivals(){
 const savedTime=t;if(mode!=='explore'||selected||q)t=0;
 const hold=mode!=='explore'||selected||q||!run;
 for(const a of P[scene].motion){
  const [u,v]=a.at,[du,dv]=a.end||a.at,x=u*8.1,y=v*4.56,X=du*8.1,Y=dv*4.56;
  const size=a.size||1,n=a.count||3,dir=X<x?-1:1;
  let phase=fract(t/(a.seconds||10)+(a.phase??.28));
  let ox=x+(X-x)*phase,oy=y+(Y-y)*phase,opacity=fade(phase,.09);
  if(a.id&&hold){const s=spot(a.id);ox=s.x*8.1;oy=s.y*4.56;opacity=1}
  const slope=(Y-y)/Math.max(Math.abs(X-x),1);
  stack();
  if(a.clip){let mask=new Path2D();for(const [px,py] of a.clip)mask.lineTo(px*8.1,py*4.56);mask.closePath();c.clip(mask)}
  switch(a.type){
   case 'people':people(x,y,X,Y,15*size,n,a.seconds||11,a.phase||.2);break;
   case 'birds':flock(x,y,X,Y,7*size,n,a.seconds||12,a.phase??.35);break;
   case 'ripples':ripples((x+X)/2,(y+Y)/2,Math.abs(X-x),Math.abs(Y-y),a.count||46,a.tilt??-.22);break;
   case 'boat':liner(ox,oy,.74*size,-dir,opacity,slope);break;
   case 'car':case 'bus':car(ox,oy,.85*size,a.type==='bus',dir,opacity,slope);break;
   case 'steam':steam(x,y,56*size,7*size,n);break;
   case 'light':halo(x,y,22*size);break;
   case 'motes':motes(x,y,X-x,Y-y,a.count||22);break;
   case 'clock':hands(x,y,19*size,a.ratio||1,a.tilt||0);break;
   case 'butterfly':butterfly(x,y,size,n);break;
   case 'gear':{
    let r=30*size;
    if(a.back)ell(x,y,r*(a.ratio||1)*1.03,r*1.02,a.back,null);
    gear(x,y,r,a.ratio||1,1,t*(a.speed??.42)+(a.phase||0)*T,a.count||32,6,Math.round(size*2),a.tilt||0);break
   }
   case 'pendulum':pend(x,y,Math.abs(Y-y),size*8,size*11,.145,a.id);break;
   case 'fountain':{
    for(let j=0;j<32;j++){
     let q=fract(t*.87+rnd(j)),d=(j%2?1:-1)*size;
     let l=18+12*rnd(j+19),x1=x+d*q*l,y1=y+size*(q*12-86*q*(1-q));
     seg(x1,y1,x1+d*.69,y1+size*(q-.42)*4,'#faffffee',1.25*size)
    }break
   }
   case 'foreground':c.drawImage(im,0,0,810,456);break;
  }
  if(a.id&&['car','bus','boat'].includes(a.type))track(a.id,ox,oy,opacity);
  pop()
 }
 t=savedTime;
}

function paint(){
 if(!cv||!im?.naturalWidth||!im.complete)return;
 c.clearRect(0,0,810,456);c.save();arrivals();c.restore()
}
function loop(now){
 if(!run||!cv)return;
 raf=requestAnimationFrame(loop);
 let dt=now-last;if(dt<1000/32||document.hidden)return;
 last=now;
 if(menu||mode!=='explore'||selected||q)return;
 if(now<delay)return;
 t+=Math.min(dt,90)*.001;clockTime+=Math.min(dt,90)*.001;paint()
}
function clear(){
 cancelAnimationFrame(raf);cv?.remove();cv=null;im=null;c=null;t=0;levers={};targets={};scene='';delay=0
}
function mount(k){
 clear();scene=k;
 if(!I[k]||!P[k].motion?.length)return;
 im=$('drawing').querySelector('img');
 cv=document.createElement('canvas');cv.width=1620;cv.height=912;cv.className='moving';cv.setAttribute('aria-hidden','true');$('drawing').append(cv);
 c=cv.getContext('2d');c.scale(2,2);c.lineCap='round';c.lineJoin='round';bind();
 last=performance.now();if(im.complete)paint();else im.addEventListener("load",paint,{once:true});if(run)raf=requestAnimationFrame(loop)
}
function sync(){
 if(!cv)return;
 bind();paint()
}
function toggle(){
 run=!run;
 document.documentElement.classList.toggle('calm',!run);pins();mount(current);header()
}
document.addEventListener('pointerdown',e=>{if(e.target.closest('.area'))delay=performance.now()+340},true);
document.addEventListener('visibilitychange',()=>{last=performance.now()});
return {mount,sync,toggle,get active(){return run},at:id=>mode!=='explore'||selected?null:levers[id],get time(){return t}}
})();
