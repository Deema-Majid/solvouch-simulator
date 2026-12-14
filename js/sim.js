/* SolVouch simulator logic (UI + scenario). The 3D view lives in app.js. */
(function(){
const N=20,COLS=5;
const col={ok:'#3DDC97',warn:'#FF9F1C',bad:'#FF5A6E',blind:'#5b6488'};
const S={on:true,t:0,inv:[],hist:[],sel:0,last:null,coord:null,warned:false,demo:false};
const $=id=>document.getElementById(id);
const logEl=$('log');
let view=null;
function add(k,msg){const li=document.createElement('li');li.className=k;const tm=document.createElement('time');tm.textContent=S.t.toFixed(1)+' ث';li.append(tm,document.createTextNode(msg));logEl.prepend(li);while(logEl.children.length>40)logEl.lastChild.remove();}
function fresh(){S.t=0;S.hist=[];S.last=null;S.coord=null;S.warned=false;S.inv=Array.from({length:N},(_,i)=>({id:i,hacked:false,since:0,trust:100,caught:false,push:0,coord:false}));logEl.innerHTML='';add('good','النظام بدأ: 20 عاكسًا متصلة وكلها موثوقة');if(view)view.reset();}
function state(v){if(!S.on)return'blind';if(v.caught)return'bad';if(v.hacked&&v.trust<75)return'warn';return'ok';}
function hack(i,coord){const v=S.inv[i];S.sel=i;if(view&&!coord)view.focus(i);if(v.hacked){upd();return;}v.hacked=true;v.since=S.t;v.coord=!!coord;v.push=coord?0.9:2.4;if(!coord)add('warn',`المهاجم اخترق عاكس بيت ${i+1}، والعاكس ما زال يرسل قراءات سليمة`);upd();}
function setOn(on){if(S.on===on)return;S.on=on;$('sw').setAttribute('aria-checked',on);$('swt').textContent=on?'SolVouch يعمل':'SolVouch متوقف';$('swd').textContent=on?'يتحقق من سلوك كل عاكس':'المشغّل يصدّق كلام العاكسات';add(on?'good':'warn',on?'تم تشغيل SolVouch':'تم إيقاف SolVouch، والمشغّل الآن يعتمد على كلام العاكسات فقط');if(on){S.inv.forEach(v=>{if(v.hacked&&!v.caught)v.since=S.t;});if(S.coord)S.coord.at=S.t;}upd();}
function act(a){
 if(a==='reset'){fresh();upd();return;}
 if(a==='one'){const f=S.inv.filter(v=>!v.hacked);if(f.length)hack(f[Math.floor(Math.random()*f.length)].id);}
 if(a==='coord'){const f=S.inv.filter(v=>!v.hacked).sort(()=>Math.random()-.5).slice(0,5);if(!f.length)return;f.forEach(v=>hack(v.id,true));add('warn',`هجوم منسّق: ${f.length} عاكسات تغيّر سلوكها قليلًا في الوقت نفسه (بيوت ${f.map(v=>v.id+1).join('، ')})`);S.coord={at:S.t,ids:f.map(v=>v.id),done:false};}
 if(a==='forge'||a==='replay'){const i=Math.floor(Math.random()*N),forge=a==='forge';add('warn',forge?`وصل سجل مزوّر باسم عاكس بيت ${i+1}`:`أُعيد إرسال سجل قديم لعاكس بيت ${i+1}`);if(view)view.packet(forge?'forge':'replay',i);
  setTimeout(()=>{if(S.on){add('good',forge?'SolVouch رفض السجل المزوّر: توقيعه غير صحيح':'SolVouch رفض السجل المكرّر: وصل من قبل');}else add('bad',forge?'قُبل السجل المزوّر، والمشغّل لا يعرف':'قُبل السجل القديم كأنه قراءة جديدة');},1600);}
 upd();}
function volt(){let v=230;S.inv.forEach(x=>{if(x.hacked&&!(S.on&&x.caught))v+=x.push*Math.min(1,(S.t-x.since)/3);});return v+Math.sin(S.t*1.7)*0.25+Math.sin(S.t*0.6)*0.2;}
function tick(){S.t+=0.25;
 S.inv.forEach(v=>{if(!v.hacked||!S.on||v.caught)return;v.trust=Math.max(0,v.trust-(v.coord?14:24)*0.25);if(v.trust<=10&&!v.coord){v.caught=true;S.last=S.t-v.since;add('bad',`SolVouch كشف عاكس بيت ${v.id+1} خلال ${S.last.toFixed(1)} ثانية، وأرسل للمشغّل إشارة: غير موثوق، ففصله المشغّل`);if(view)view.caught(v.id);}});
 if(S.on&&S.coord&&!S.coord.done){const g=S.coord.ids.map(i=>S.inv[i]);if(g.every(v=>v.trust<=30)){S.coord.done=true;g.forEach(v=>{v.caught=true;if(view)view.caught(v.id);});S.last=S.t-S.coord.at;add('bad',`SolVouch كشف هجومًا منسّقًا على ${g.length} عاكسات خلال ${S.last.toFixed(1)} ثانية`);}}
 const vv=volt();S.hist.push(vv);if(S.hist.length>160)S.hist.shift();
 if(!S.on&&vv>236&&!S.warned){S.warned=true;add('bad','الجهد تجاوز الحد الآمن، والمشغّل لا يعرف أي عاكس السبب');}if(vv<235)S.warned=false;
 if(view&&Math.random()<0.6){const v=S.inv[Math.floor(Math.random()*N)];if(!(S.on&&v.caught))view.packet(v.hacked?'lie':'ok',v.id);}
 upd();}
function upd(){
 const okN=S.inv.filter(v=>state(v)==='ok').length;$('kTrust').textContent=S.on?`${okN}/20`:'20/20 ؟';
 const vv=S.hist.length?S.hist[S.hist.length-1]:230;$('kVolt').textContent=vv.toFixed(1);$('kVolt').style.color=vv>236?'var(--red)':'';
 $('kDet').textContent=S.on&&S.last!=null?S.last.toFixed(1)+' ث':'—';
 const ban=$('ban'),hk=S.inv.filter(v=>v.hacked).length,cg=S.inv.filter(v=>v.caught).length;
 if(!S.on){ban.className='banner blind';ban.textContent=hk?'المشغّل يرى: كل العاكسات سليمة (حسب كلامها)، لكن الحقيقة مختلفة':'المشغّل يرى: كل العاكسات سليمة (حسب كلامها)';}
 else if(cg){ban.className='banner bad';ban.textContent=`تنبيه: ${cg} من العاكسات غير موثوقة، والمشغّل يعرف أيها بالضبط`;}
 else if(hk){ban.className='banner blind';ban.textContent='SolVouch يتحقق من سلوك غير طبيعي…';}
 else{ban.className='banner ok';ban.textContent='كل العاكسات موثوقة';}
 const v=S.inv[S.sel],st=state(v);$('selT').textContent=`العاكس المختار: بيت ${S.sel+1}`;
 $('selSee').textContent={ok:'موثوق',warn:'سلوك مريب، يتحقق…',bad:'مخترَق: غير موثوق',blind:'لا يوجد تحقق'}[st];$('selSee').style.color=col[st];
 if(view)view.sync();else drawSvg();drawVolt();}
const voltSvg=$('volt');
function drawVolt(){const w=voltSvg.clientWidth||400,h=160,p=24,lo=228,hi=240,Y=x=>h-p/2-(x-lo)/(hi-lo)*(h-p),n=160;
 const pts=S.hist.map((x,i)=>`${(w-(S.hist.length-1-i)*(w-10)/(n-1)-5).toFixed(1)},${Y(Math.min(hi,Math.max(lo,x))).toFixed(1)}`).join(' ');
 voltSvg.setAttribute('viewBox',`0 0 ${w} ${h}`);
 voltSvg.innerHTML=`<line x1="0" x2="${w}" y1="${Y(236)}" y2="${Y(236)}" stroke="#5b6488" stroke-dasharray="6 6"/><text x="${w-4}" y="${Y(236)-5}" fill="#9AA3C4" font-size="12" text-anchor="end">236</text><line x1="0" x2="${w}" y1="${Y(230)}" y2="${Y(230)}" stroke="#23305A"/><text x="${w-4}" y="${Y(230)-5}" fill="#9AA3C4" font-size="12" text-anchor="end">230</text><polyline points="${pts}" fill="none" stroke="#FFC93C" stroke-width="2.5" stroke-linejoin="round"/>`;}
function drawSvg(){const svg=$('svgTown');if(svg.style.display!=='block')return;
 let s='<rect x="8" y="150" width="78" height="110" rx="10" fill="#18214A" stroke="#2f3d70"/><text x="47" y="200" text-anchor="middle" fill="#E6E9F5" font-size="13">مشغّل الشبكة</text>';
 S.inv.forEach((v,i)=>{const r=Math.floor(i/COLS),c=i%COLS,x=560-c*92,y=60+r*90,st=state(v);s+=`<g data-i="${i}" style="cursor:pointer" transform="translate(${x},${y})"><circle r="30" fill="none" stroke="${col[st]}" stroke-width="3"/><path d="M-18 6 L0 -14 L18 6 V24 H-18Z" fill="#1d274f" stroke="#3a4a85"/><circle cx="14" cy="14" r="4" fill="${v.hacked?'#FF2A44':'#2b3358'}"/><text y="44" text-anchor="middle" font-size="12" fill="#9AA3C4">${i+1}</text></g>`;});
 svg.innerHTML=s;svg.querySelectorAll('g[data-i]').forEach(g=>g.addEventListener('click',()=>hack(+g.dataset.i)));}
function fallback(){if(view)return;$('c3d').style.display='none';$('labels').style.display='none';$('svgTown').style.display='block';$('hint').textContent='اضغط على أي بيت لاختراق عاكسه';$('load').style.display='none';upd();}
/* guided demo */
const cap=$('cap');let demoT=[];
function say(t){cap.textContent=t;cap.style.display=t?'block':'none';}
function demo(){if(S.demo){stopDemo();return;}S.demo=true;$('demo').textContent='■ إيقاف العرض';document.querySelectorAll('.ctrl button:not(#demo)').forEach(b=>b.disabled=true);
 fresh();setOn(true);if(view)view.overview();upd();
 const steps=[[0,()=>say('حيّ فيه 20 بيتًا بألواح شمسية، وكل عاكس يرسل قراءاته إلى مشغّل الشبكة')],
 [5,()=>{setOn(false);say('أولًا: بدون SolVouch. المشغّل يصدّق كل ما يقوله العاكس')}],
 [10,()=>{act('one');act('one');act('one');say('اخترقنا 3 عاكسات. الألواح تومض بالأحمر، لكنها ترسل قراءات سليمة، والجهد يرتفع')}],
 [18,()=>{act('forge');say('وصل سجل مزوّر… وقُبل، والمشغّل لا يعرف شيئًا')}],
 [24,()=>{fresh();setOn(true);if(view)view.overview();upd();say('الآن نشغّل SolVouch ونعيد التجربة نفسها')}],
 [28,()=>{act('one');act('one');act('one');say('SolVouch يتحقق من سلوك العاكس بنفسه، بدل أن يصدّق كلامه')}],
 [35,()=>say('خلال ثوانٍ: كُشفت العاكسات الثلاثة، وعرف المشغّل أيها بالضبط')],
 [39,()=>{if(view)view.overview();act('coord');say('هجوم أذكى: 5 عاكسات تغيّر سلوكها قليلًا في الوقت نفسه')}],
 [47,()=>{act('forge');act('replay');say('سجل مزوّر وسجل قديم مكرّر: SolVouch يرفضهما عند البوابة')}],
 [54,()=>say('في اختبارات النموذج: 0 سجل مزوّر قُبل من 120,000، والكشف خلال نحو 4 ثوانٍ')],
 [61,()=>stopDemo(true)]];
 demoT=steps.map(([s,f])=>setTimeout(f,s*1000));}
function stopDemo(done){demoT.forEach(clearTimeout);demoT=[];S.demo=false;$('demo').textContent='▶ عرض تلقائي (دقيقة واحدة)';document.querySelectorAll('.ctrl button').forEach(b=>b.disabled=false);say(done?'انتهى العرض. جرّب بنفسك: اضغط على أي بيت':'');if(done)setTimeout(()=>{if(!S.demo)say('')},5000);}
$('demo').addEventListener('click',demo);
document.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.a)));
$('sw').addEventListener('click',()=>setOn(!S.on));
fresh();
const ro=new ResizeObserver(drawVolt);ro.observe(voltSvg);
setInterval(tick,250);
setTimeout(()=>{if(!view)fallback();},8000);
window.SIM={S,N,COLS,col,state,hack,upd,fallback,attach(v){view=v;$('load').style.display='none';upd();}};
upd();
})();
