'use strict';
const $=id=>document.getElementById(id);
const game=$('game'), stage=$('touchZone'), actor=$('actor'), head=$('puppet');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function read(key){try{return localStorage.getItem('sweetRain.'+key)}catch{return null}}
function store(key,val){try{localStorage.setItem('sweetRain.'+key,val)}catch{}}
let best=+read('best')||0, enabled=read('sfx')!=='off', ac;
$('record').textContent=best;
function unlock(){
  if(!enabled)return;
  try{
    const A=window.AudioContext||window.webkitAudioContext;
    if(A&&!ac)ac=new A;
    if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});
  }catch{}
}
function note(freq,end,dur,delay=0,type='sine',vol=.068){
  if(!enabled||!ac||ac.state!=='running')return;
  const start=ac.currentTime+delay;
  const osc=ac.createOscillator(), gain=ac.createGain();
  osc.type=type; osc.frequency.value=freq;
  osc.frequency.setValueAtTime(freq,start);
  osc.frequency.exponentialRampToValueAtTime(end,start+dur);
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(vol,start+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,start+dur);
  osc.connect(gain);gain.connect(ac.destination);osc.start(start);osc.stop(start+dur+.01);
}
function laugh(){
  for(const [i,f] of [438,485,505,442,418,345].entries()){
    note(f,f*.5,.145,i*.12,'triangle',.094);
    note(f*1.78,f*1.1,.122,i*.12,'sine',.044);
  }
}
function blip(){note(570,880,.11)}
function renderSound(){
  $('sound').querySelector('use').setAttribute('href',enabled?'#loud':'#quiet');
  $('sound').title=enabled?'关闭声音':'打开声音';
  $('sound').setAttribute('aria-label',$('sound').title)
}
renderSound();
$('sound').onclick=()=>{enabled=!enabled;store('sfx',enabled?'on':'off');unlock();blip();renderSound()};
for(const [i,[x,y,w]] of [[11,28,3.1],[18,15,2],[24,28,1.6],[32,40,2.8],[58,6,2],[78,32,2.4],[92,43,3.4],[7,46,2.7],[70,56,3.2],[28,57,1.6],[61,72,2],[36,70,3],[28,83,3.4],[72,80,2.6],[21,74,1.7],[79,88,2.3],[90,72,2.3],[15,91,2.3],[34,92,1.6],[94,91,2],[50,7,1.4],[64,36,1.7],[45,38,2]].entries()){
  const g=document.createElement('i');
  g.style.cssText='left:'+x+'%;top:'+y+'%;--w:'+w+'vmin;--d:'+(-i*.79)+'s';
  $('glints').append(g);
}
let mode='home', panel='', round=null, field={}, frame=0, then=0, finger=null, focusReturn;
let avatar='base', selection='base';
let giggleTimer, customURL='', pending='', keys=new Set();
const drops=new Map(), eyes=document.querySelector('.watch');
const win=()=>game.getBoundingClientRect();
function resize(){
  const {width:w,height:h}=win();
  const a=limit(Math.min(w*.257,h*.184),Math.min(68,w*.22),177);
  const size=limit(Math.min(a*.49,w*.134),36,84);
  const span=Math.max(50,Math.min(w-a*.93,h*1.55));
  const base=h*.862, mouth=base-a*(avatar==='base' ? .74 : .46);
  field={w,h,a,span,size,base,mouth,depth:mouth+size*.61,left:(w-span)*.5};
  if(mode!=='home'){actor.style.setProperty('--frog',a+'px');paint()}
}
window.addEventListener('resize',resize);resize();
function px(x){return field.left+field.span*x}
function message(str,x,y,color='white',dur=780){
  const n=document.createElement('div');n.className='popfx';n.textContent=str;n.style.color=color;
  $('fx').append(n);
  const m=Math.min(field.w/2,n.offsetWidth*.5+8);
  n.style.left=limit(x,m,field.w-m)+'px'; n.style.top=y+'px';
  const anim=n.animate([{transform:'translate(-50%,-20%) scale(.6)',opacity:.4},{transform:'translate(-50%,-82%) scale(1.13)',offset:.22,opacity:1},{transform:'translate(-50%,-104%) scale(1)',offset:.55,opacity:1},{transform:'translate(-50%,-153%) scale(1)',opacity:0}],{duration:dur,easing:'ease-out'});
  anim.onfinish=()=>n.remove()
}
function burst(x,y,hot=false,big=false){
 if(reduced)return;
 const count=big?20:8;
 for(let i=0;i<count;i++){
   const particle=document.createElement('i'),angle=Math.PI*2*i/count;
   const dist=(.4+Math.random()*.47)*field.a*(big?1.6:.73);
   const size=4+Math.random()*(big?12:6);
   const color=hot?['#f32f1a','#ffbd26','#fff3b2']:['#fff','#ffd900','#ff7786','#aaff45'];
   particle.style.cssText='position:absolute;top:'+y+'px;left:'+x+'px;width:'+size+'px;height:'+size+'px;border-radius:'+(i%2?'50%':'20%')+';background:'+color[i%color.length]+';box-shadow:0 1px 2px #81361e66';
   $('fx').append(particle);
   const dx=Math.cos(angle)*dist,dy=Math.sin(angle)*dist;
   const a=particle.animate([{transform:'translate(-50%,-50%) scale(.45)'},{transform:'translate('+dx*.7+'px,'+(dy*.7-17)+'px) rotate(180deg)',opacity:1,offset:.46},{transform:'translate('+dx+'px,'+(dy+24)+'px) rotate(360deg) scale(.4)',opacity:0}],{duration:big?850:510,easing:'ease-out'});
   a.onfinish=()=>particle.remove();
 }
}
$('belly').onclick=()=>{
 if(mode!=='home'||panel)return;
 unlock();laugh();clearTimeout(giggleTimer);game.classList.add('giggle');
 const b=$('puppet').getBoundingClientRect();
 burst(b.x+.78*b.width,b.y+b.height*.48,false,true);
 giggleTimer=setTimeout(()=>game.classList.remove('giggle'),920);
};
function dialog(which){
 const prev=panel;
 if(!prev)focusReturn=document.activeElement;
 panel=which;
 const props={
  guide:['怎么玩','知道啦','donut.svg'],
  costumes:['换主角','就用这个','naiwa.gif'],
  paused:['暂停一下','继续游戏','flan.svg'],
  report:[round&&round.lives?'时间到！':'辣到冒烟！','再来一局',round&&round.lives?'star.svg':'pepper.svg']
 };
 const [title,action,img]=props[which];
 for(const name in props)$(name).hidden=name!==which;
 $('heading').textContent=title;$('confirm').textContent=action;$('badge').src=img;
 $('back').hidden=!['paused','report'].includes(which);$('dismiss').hidden=!$('back').hidden;
 $('shade').hidden=false;
 document.querySelector('header').inert=true;$('intro').inert=true;
 $('card').scrollTop=0;$('confirm').focus({preventScroll:true});
}
function closeDialog(){
 $('shade').hidden=true;document.querySelector('header').inert=false;$('intro').inert=false;
 if(panel==='costumes'&&pending&&pending!==customURL)URL.revokeObjectURL(pending);
 panel='';if(focusReturn?.isConnected)focusReturn.focus({preventScroll:true});
}
$('how').onclick=()=>{unlock();blip();dialog('guide')};
$('dismiss').onclick=()=>{closeDialog();blip()};
$('hold').onclick=()=>pause();
$('back').onclick=()=>{blip();home()};
function preview(choose){
 selection=choose;
 for(const id of ['base','cherry','custom']){
  $(id).classList.toggle('selected',choose===id);
  $(id).setAttribute('aria-pressed',String(choose===id));
 }
 if(pending)$('sample').src=pending;else $('sample').removeAttribute('src');
 $('pictureName').textContent=pending?'我的图片':'选择图片';$('replace').hidden=!pending;
 $('privacy').textContent='选一张自己的表情包当主角。图片只在当前页面使用，不会上传。';
}
$('closet').onclick=()=>{unlock();blip();pending=customURL;preview(avatar);dialog('costumes')};
$('base').onclick=()=>preview('base');
$('cherry').onclick=()=>preview('cherry');
$('custom').onclick=()=>pending?preview('custom'):$('file').click();
$('replace').onclick=()=>$('file').click();
$('file').onchange=()=>{
 const file=$('file').files[0];$('file').value='';
 if(!file)return;
 if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)||file.size>15*1024*1024){
   $('privacy').textContent='请选择 15 MB 以内的 JPG、PNG、WebP 或 GIF 图片。';return
 }
 const url=URL.createObjectURL(file), test=new Image();
 test.onload=()=>{
  if(panel!=='costumes'){URL.revokeObjectURL(url);return}
  if(pending&&pending!==customURL)URL.revokeObjectURL(pending);
  pending=url;preview('custom');
 };
 test.onerror=()=>{URL.revokeObjectURL(url);$('privacy').textContent='这张图没能打开，换一张试试。'};
 test.src=url;
};
$('confirm').onclick=()=>{
 unlock();
 if(panel==='report'){begin();return}
 if(panel==='paused'){resume();return}
 if(panel==='costumes'){
  if(customURL&&pending!==customURL)URL.revokeObjectURL(customURL);
  customURL=pending;
  if(customURL)$('skin').src=customURL;
  avatar=selection;
  game.classList.toggle('personal',avatar==='custom');
  game.classList.toggle('cherry',avatar==='cherry');
 }
 blip();closeDialog();
};
function reset(){
 cancelAnimationFrame(frame);clearTimeout(giggleTimer);
 game.classList.remove('giggle','fever','hurt');
 $('fx').replaceChildren();$('rain').replaceChildren();drops.clear();
 $('hint').hidden=true;$('streak').hidden=true;
 keys.clear();finger=null;head.style.transform='';actor.style.transform='';
 actor.style.removeProperty('--frog');
 if(panel)closeDialog();
}
function home(){
 reset();mode='home';round=null;game.dataset.scene='home';$('record').textContent=best;
 $('start').focus({preventScroll:true});
}
function begin(){
 unlock();reset();[392,523,659,784].forEach((f,i)=>note(f,f*1.05,.18,i*.078));
 round=new Round();mode='play';game.dataset.scene='play';resize();
 $('start').blur();then=performance.now();frame=requestAnimationFrame(loop);
}
$('start').onclick=begin;
function pause(){
 if(mode!=='play')return;
 mode='paused';keys.clear();finger=null;cancelAnimationFrame(frame);
 $('reserve').textContent='还剩 '+round.remaining+' 秒，已拿到 '+round.score+' 分';
 dialog('paused')
}
function resume(){
 closeDialog();mode='play';blip();then=performance.now();frame=requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',()=>{keys.clear();pause()});
function finish(){
 mode='end';keys.clear();finger=null;
 const fresh=round.score>best;
 if(fresh){best=round.score;store('best',best)}
 $('points').textContent=round.score;$('hi').textContent=best;$('chain').textContent=round.peak;
 $('remark').textContent=fresh?'新纪录，笑出蛙叫！':round.score>=500?'甜品界的传说！':round.score>=300?'甜品收割机！':round.peak>=5?'笑得肚子疼！':'再来一口？';
 const ending=fresh?[523,659,784,1047]:[523,440,392,330];
 ending.forEach((f,i)=>note(f,f,.31,i*.115,'triangle',.086));
 dialog('report')
}
function follow(e){
 const b=win();
 round.target=limit((e.clientX-b.left-field.left)/field.span,0,1)
}
stage.addEventListener('pointerdown',e=>{
 if(mode!=='play'||!e.isPrimary)return;
 e.preventDefault();finger=e.pointerId;stage.setPointerCapture(finger);follow(e)
});
stage.addEventListener('pointermove',e=>{
 if(mode==='play'&&(e.pointerType==='mouse'||finger===e.pointerId))follow(e)
});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
 stage.addEventListener(type,e=>{if(finger===e.pointerId)finger=null})
}
window.addEventListener('keydown',e=>{
 const k=e.code;
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(panel){
   if(k==='Escape'||(panel==='paused'&&(k==='KeyP'||k==='Space'))){
    e.preventDefault();if(e.repeat)return;
    if(panel==='paused')resume();else if(panel==='report')home();else closeDialog()
   }
   return;
 }
 if(mode==='home'&&(k==='Enter'||k==='Space')&&!e.repeat&&document.activeElement.tagName!=='BUTTON'){
  e.preventDefault();begin();return
 }
 if(mode!=='play')return;
 if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(k)){e.preventDefault();keys.add(k)}
 if(['Escape','KeyP','Space'].includes(k)){e.preventDefault();if(!e.repeat)pause()}
});
window.addEventListener('keyup',e=>{
 if(keys.delete(e.code)&&mode==='play')round.target=round.pos;
});
function showPickup(type,food,award){
 const x=px(round.pos),y=field.mouth,sz=field.a;
 if(type==='eat'){
  const f=[392,440,523,587,659,784,880,1047][(round.combo-1)%8];
  note(f*.76,f*1.25,.165);note(f*1.45,f*1.95,.15,.052,'triangle',.035);
  burst(px(food.x),y);message('+'+award,x,y-sz*.52,award===20?'#fff04a':'white');
 }else if(type==='miss'){
  message('漏掉啦',px(food.x),field.base,'#fff4c3',570)
 }else if(type==='fever'){
  laugh();burst(x,y,false,true);message('哈哈哈！双倍分',field.w*.5,field.h*.42,'#ffed43',1140);
 }else{
  note(248,75,.29,0,'triangle',.17);note(288,96,.29,.09,'sawtooth',.034);burst(x,y,true);
  message('辣！−1 ♥',x,y-sz*.62,'#ff8573');
  if(!reduced)$('pond').animate([{translate:'0 0'},{translate:'-5px 3px'},{translate:'4px -2px'},{translate:'0 0'}],{duration:200})
 }
}
function setText(id,value){const n=$(id);if(n.textContent!==String(value))n.textContent=value}
function paint(){
 const {a,size,base,mouth,depth}=field;
 actor.style.transform='translate3d('+(px(round.pos)-a*.5)+'px,'+base+'px,0)';
 const k=Math.sin(Math.PI*round.chew/.23)*(avatar==='base' ? .066 : .14);
 head.style.transform='rotate('+(round.lean*8)+'deg) scale('+(1+k)+','+(1-k)+')';
 if(avatar==='cherry'){
   const looking=round.items.find(f=>!f.miss);
   const dx=looking?limit((looking.x-round.pos)*30,-9,9):0;
   eyes.style.transform='translate('+dx+'px,'+(looking?-5:0)+'px)';
 }
 game.classList.toggle('fever',round.boost>0);game.classList.toggle('hurt',round.stung>0);
 for(const [item,node] of drops)if(item.remove){node.remove();drops.delete(item)}
 for(const item of round.items){
  let n=drops.get(item);
  if(!n){
    n=new Image();n.src=item.kind+'.svg';n.alt='';n.className='falling'+(item.hot?' hot':'');$('rain').append(n);drops.set(item,n)
  }
  const f=size*(item.hot?1.04:1);
  const x=px(item.x),y=mouth+depth*(.64*item.t+.36*item.t**2-1);
  n.style.width=f+'px';n.style.transform='translate3d('+(x-f/2)+'px,'+(y-f/2)+'px,0) rotate('+(item.t*item.t*item.tilt*116+Math.sin(item.t*7)*12)+'deg)';
  n.style.opacity=item.miss?Math.max(0,1-(y-mouth-a*.24)/(a*.72)):1;
 }
 setText('score',round.score);setText('seconds',round.remaining);
 $('clock').classList.toggle('danger',round.remaining<=8);
 for(let i=0;i<3;i++)$('hearts').children[i].classList.toggle('lost',i>=round.lives);
 $('hearts').setAttribute('aria-label','剩余 '+round.lives+' 颗心');
 $('hint').hidden=round.time>3.6;
 $('streak').hidden=round.combo<2&&round.boost<=0;
 if(!$('streak').hidden){
  setText('combo',(round.combo>=2?round.combo+' 连击':'')+(round.boost>0?'  双倍 ×2':''));
  $('bar').hidden=!round.boost;
  if(round.boost>0)$('bar').firstElementChild.style.transform='scaleX('+round.boost/5+')';
 }
}
function loop(t){
 if(mode!=='play')return;
 let dt=Math.min(.12,Math.max(0,(t-then)/1000));then=t;
 const axis=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
 const n=round.remaining;
 while(dt>0&&!round.done){
  const slice=Math.min(1/90,dt);
  round.step(slice,axis,field.span,field.a,field.size,field.depth,showPickup);
  dt-=slice;
 }
 paint();
 if(round.done){finish();return}
 if(round.remaining<n&&round.remaining<=5)note(720,620,.13);
 frame=requestAnimationFrame(loop)
}
