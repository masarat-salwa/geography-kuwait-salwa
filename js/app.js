(function(){
"use strict";
var U=window.UNITS,L=window.LESSONS,$v=document.getElementById('view');
var KEY='geoKw.v1';
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}}
var S=load(); S.done=S.done||{}; S.quiz=S.quiz||{}; S.games=S.games||{}; S.map=S.map||{}; S.visit=S.visit||{};
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a}
/* shuffle options so the correct answer is never always in the same slot */
function shuffleOpts(opts,correct){var r,tries=0;do{r=shuffle(opts);tries++}while(r.indexOf(correct)===0&&tries<3&&Math.random()<.75);return r}
function unit(id){return U.filter(function(u){return u.id==id})[0]}
function lesson(id){return L.filter(function(l){return l.id==id})[0]}
function lessonsOf(u){return L.filter(function(l){return l.unit==u})}
function unitPct(u){var ls=lessonsOf(u),d=ls.filter(function(l){return S.done[l.id]}).length;return Math.round(d/ls.length*100)}
function toast(t){var e=document.getElementById('toast');e.textContent=t;e.classList.add('show');clearTimeout(toast._t);toast._t=setTimeout(function(){e.classList.remove('show')},2200)}
function asset(p){return (window.ASSETS&&window.ASSETS[p])||p}
function pageSrc(p){return asset('assets/book/p'+('00'+p).slice(-3)+'.jpg')}
function pad(n){return String(n)}
var ALL_TERMS=[];L.forEach(function(l){(l.terms||[]).forEach(function(t){ALL_TERMS.push({t:t.t,d:t.d,lid:l.id,unit:l.unit})})});

/* ---------------- router ---------------- */
var routes={home:home,lessons:lessons,lesson:lessonView,book:bookView,maps:maps,terms:terms,games:games,quizzes:quizzes,quiz:quizRun,progress:progress,sheet:sheet,game:gameRun};
function go(){
  var h=(location.hash||'#home').slice(1).split('/'),r=h[0]||'home';
  if(!routes[r])r='home';
  document.body.className=r==='home'?'home':'';
  [].forEach.call(document.querySelectorAll('[data-nav]'),function(a){a.classList.toggle('on',a.getAttribute('data-nav')===r||(r==='lesson'&&a.getAttribute('data-nav')==='lessons')||(r==='quiz'&&a.getAttribute('data-nav')==='quizzes')||(r==='game'&&a.getAttribute('data-nav')==='games'))});
  [].forEach.call(document.querySelectorAll('.dock a'),function(a){var t=a.getAttribute('href').slice(1);a.classList.toggle('on',t===r||(r==='lesson'&&t==='lessons')||(r==='quiz'&&t==='quizzes')||(r==='game'&&t==='games'))});
  window.scrollTo(0,0);
  routes[r].apply(null,h.slice(1));
}
window.addEventListener('hashchange',go);

/* ---------------- home ---------------- */
var POS=[{x:90,y:64},{x:68.75,y:66},{x:45,y:70},{x:27.5,y:67}];
function home(){
  var nowU=0;for(var i=0;i<U.length;i++){if(unitPct(U[i].id)<100){nowU=U[i].id;break}}
  var st=U.map(function(u,i){
    var p=unitPct(u.id),cls=p===100?'done':(u.id===nowU?'now':'lock'),sub=p===100?'مكتملة ✓':(u.id===nowU?('أنت هنا • <span class="num">'+p+'%</span>'):'المحطة القادمة');
    return '<a class="st '+cls+'" href="#lessons/'+u.id+'" style="right:'+(100-POS[i].x)+'%;top:'+POS[i].y+'%">'+(cls==='now'?'<span class="flag"></span>':'')+'<div class="c">'+(i+1)+'</div><div class="n">'+u.name+'<small>'+sub+'</small></div></a>';
  }).join('');
  var next=null;for(var k=0;k<L.length;k++){if(!S.done[L[k].id]){next=L[k];break}}
  var anyDone=Object.keys(S.done).length>0;
  var msg=!next?'أحسنت! أنهيت كل المحطات. راجع <a href="#quizzes">الاختبارات</a> والألعاب.':
    (anyDone?'هيا نكمل الرحلة! بانتظاركِ <a href="#lesson/'+next.id+'">'+next.n+'</a> وخريطة تفاعلية ولعبة مطابقة':'أهلًا بك في رحلتنا! ابدأ من <a href="#lesson/1-1">المحطة الأولى</a> وتعرّفي على وطنكِ');
  $v.innerHTML='<section class="hero"><img class="scene" src="'+asset('assets/img/scene.jpg')+'" alt="أبراج الكويت والبحر والسفينة الشراعية">'+
   '<svg class="path" viewBox="0 0 1600 1000" preserveAspectRatio="none"><path d="M1460 640 C1320 700 1200 630 1060 670 S 820 760 640 710 S 380 660 230 730" stroke="#fff" stroke-width="16" fill="none" stroke-dasharray="2 26" stroke-linecap="round" opacity=".95" vector-effect="non-scaling-stroke"/></svg>'+
   '<div class="title"><small>رحلة في كتاب</small><h1>دولة الكويت<br>المسيرة والكيان</h1><p>محطة بعد محطة.. تعرّفي على أرض وطنكِ وتاريخه</p></div>'+
   '<div class="stations">'+st+'</div>'+
   '<div class="bubble">'+msg+'</div><img class="guide" src="'+asset('assets/img/guide.png')+'" alt="المرشدة"><div class="m-credit">إعداد: أ. بروج م. شعيب — مديرة المدرسة: أ. شريفة الصقر<span class="credit-supervision" hidden></span></div></section>';
}

/* ---------------- lessons list ---------------- */
function lessons(focus){
  var html='<div class="page-h"><h2>شرح الدروس</h2><span class="sub">أربع محطات من كتاب «دولة الكويت المسيرة والكيان» - مقرر SS 101</span></div><div class="grid g2">';
  U.forEach(function(u){
    var p=unitPct(u.id);
    html+='<div class="card unit-card" id="u'+u.id+'" style="--uc:'+u.color+'"><h3>'+u.name+'</h3><div class="ut">'+u.title+'</div>';
    lessonsOf(u.id).forEach(function(l){html+='<a class="lesson-row" href="#lesson/'+l.id+'"><span class="ln">'+l.n+'</span><span class="lt">'+l.title+'</span>'+(S.done[l.id]?'<span class="ok">✓</span>':'')+'</a>'});
    html+='<div style="display:flex;gap:.6rem;align-items:center;margin-top:.6rem;flex-wrap:wrap"><a class="chip" href="#book/'+u.evalPages[0]+'">تقويم الوحدة (ص <span class="num">'+u.evalPages[0]+'</span>)</a><a class="chip" href="#quiz/u'+u.id+'">اختبار الوحدة</a><div style="flex:1;min-width:8rem" class="pbar"><i style="width:'+p+'%"></i></div><span class="num">'+p+'%</span></div></div>';
  });
  $v.innerHTML=html+'</div>';
  if(focus){var e=document.getElementById('u'+focus);if(e){e.scrollIntoView({block:'center'});e.style.outline='.25rem solid '+unit(focus).color}}
}

/* ---------------- lesson ---------------- */
function lessonView(id,tab){
  var l=lesson(id);if(!l){location.hash='#lessons';return}
  var u=unit(l.unit);tab=tab||'learn';S.visit[id]=1;save();
  var tabs=[['learn','الشرح'],['pages','صفحات الكتاب'],['terms','المصطلحات'],['test','اختبر نفسك'],['sheet','ورقة العمل']];
  var html='<div style="--uc:'+u.color+'"><div class="lhero'+(tab==='learn'?'':' slim')+'"><img class="hero-img" alt="" src="'+asset('assets/img/lessons/l'+l.id+'.jpg')+'"><div class="hero-txt"><div class="lh-n">'+u.name+' • '+l.n+'</div><h2>'+l.title+'</h2><span class="pg">صفحات الكتاب: من '+l.pages[0]+' إلى '+l.pages[1]+'</span>'+(tab==='learn'?'<div class="hero-learn"><b>سنتعلم في هذا الدرس</b><ul>'+l.learn.map(function(x,i){return '<li><img alt="" src="'+asset('assets/img/'+LICON[i%LICON.length]+'.png')+'"><span>'+x+'</span></li>'}).join('')+'</ul></div>':'')+'</div></div>';
  html+='<div class="tabs">'+tabs.map(function(t){return '<button data-t="'+t[0]+'" class="'+(t[0]===tab?'on':'')+'">'+t[1]+'</button>'}).join('')+'</div><div id="lt"></div>';
  var idx=L.indexOf(l),prev=L[idx-1],next=L[idx+1];
  html+='<div class="lesson-foot"><button class="btn teal" id="doneBtn">'+(S.done[id]?'✓ أنهيتُ هذا الدرس':'أنهيتُ هذا الدرس')+'</button>'+(prev?'<a class="btn ghost" href="#lesson/'+prev.id+'">→ الدرس السابق</a>':'')+(next?'<a class="btn ghost" href="#lesson/'+next.id+'">الدرس التالي ←</a>':'')+'</div></div>';
  $v.innerHTML=html;
  [].forEach.call($v.querySelectorAll('.tabs button'),function(b){b.onclick=function(){location.hash='#lesson/'+id+'/'+b.getAttribute('data-t')}});
  document.getElementById('doneBtn').onclick=function(){S.done[id]=!S.done[id];save();this.textContent=S.done[id]?'✓ أنهيتُ هذا الدرس':'أنهيتُ هذا الدرس';toast(S.done[id]?'رائع! أُضيف الدرس إلى تقدّمك':'أُلغي التحديد')};
  var box=document.getElementById('lt');
  if(tab==='learn'){
    var figs=FIGS[l.id]||[],fi=0,acc=['var(--uc)','#e9a23b','#2a9d8f','#e76f51','#1f6f8b'];
    var h='<div class="vcards">'+l.points.map(function(p,i){
      var f=(i%2===1&&fi<figs.length-(l.witness?1:0))?figs[fi++]:null;
      return '<article class="vcard'+(f?' has-fig':'')+'" style="--ac:'+acc[i%acc.length]+'"><div class="vc-top"><span class="vc-ic"><img alt="" src="'+asset('assets/img/'+CICON[l.unit<3?0:1][i%3]+'.png')+'"></span><span class="vc-n">'+(i+1)+'</span><h4>'+p.h+'</h4></div><p>'+numify(p.t)+'</p>'+(f?figHtml(f):'')+'</article>'}).join('')+'</div>';
    var rest=figs.slice(fi),wimg=null;
    if(l.witness){wimg=rest.length?rest.pop():null;
      h+='<section class="witness2"><div class="w-media">'+(wimg?figHtml(wimg):'<img alt="" src="'+asset('assets/img/lessons/l'+l.id+'.jpg')+'">')+'</div><div class="w-body"><div class="w-tag">شاهد من دولة الكويت</div><div class="q">'+l.witness.q+'</div><p>'+numify(l.witness.t)+'</p><div class="les"><b>ماذا نتعلم من هذا الشاهد؟</b> '+l.witness.lesson+'</div></div></section>';}
    if(rest.length)h+='<section class="figrow"><h3>من صور الكتاب</h3><div class="figs">'+rest.map(figHtml).join('')+'</div></section>';
    if(l.order)h+='<div class="card" style="margin-top:1rem"><h4 style="font-size:1.2rem;color:var(--uc);margin-bottom:.6rem">* الممارسات: '+l.order.h+' (اضغط العناصر بالترتيب الصحيح)</h4><div class="order-list" id="ord"></div><div style="margin-top:.6rem"><button class="btn ghost" id="ordReset">إعادة</button></div></div>';
    box.innerHTML=h;
    if(l.order)orderAct(l.order);
  }else if(tab==='pages'){
    box.innerHTML='<div class="viewer" id="vw"></div>';viewer(document.getElementById('vw'),l.pages[0],l.pages[0],l.pages[1]);
  }else if(tab==='terms'){
    var ts=l.terms||[];
    box.innerHTML=ts.length?'<div class="grid g2">'+ts.map(function(t){return '<div class="card term"><b>'+t.t+'</b><p>'+t.d+'</p></div>'}).join('')+'</div>':'<div class="card"><p style="font-size:1.2rem">لا توجد مفاهيم مؤطرة في نص هذا الدرس؛ راجع <a href="#terms" style="color:var(--rust)">قائمة المصطلحات</a> كاملة.</p></div>';
  }else if(tab==='test'){
    box.innerHTML='<div id="qz"></div>';runQuiz(document.getElementById('qz'),l.quiz,'L'+id,l.title);
  }else if(tab==='sheet'){
    box.innerHTML='<div class="card"><p style="font-size:1.2rem;margin-bottom:.8rem">ورقة عمل للطباعة: نسختان في ورقة A4 مع خط للقص، بأسئلة جديدة على نمط الكتاب.</p><a class="btn" href="#sheet/'+id+'">معاينة ورقة العمل وطباعتها</a></div>';
  }
}
function numify(t){return t}
var LICON=['book','map','puzzle','quiz','cards','progress'],CICON=[['book','cards','puzzle'],['map','quiz','cards']];
function figHtml(f){return '<figure class="bfig"><a href="#book/'+f[1]+'"><img loading="lazy" alt="'+f[2]+'" src="'+asset('assets/img/fig/f'+f[0]+'.jpg')+'"></a><figcaption>'+f[2]+' • الكتاب ص <span class="num">'+f[1]+'</span></figcaption></figure>'}
var FIGS=(function(){var r={},m={'1-1':['017-000'],'1-2':['021-009'],'1-3':['024-010'],'1-4':['026-012','027-013'],'1-5':['029-014','031-019'],'2-1':['039-023','041-025'],'2-2':['043-027','042-026'],'2-3':['048-034'],'3-2':['074-065','073-062'],'3-3':['077-066','079-072'],'3-4':['083-076','084-077'],'3-5':['086-079','086-080'],'4-1':['094-084','094-085'],'4-2':['098-088','098-089','098-090'],'4-3':['101-092','103-095'],'4-4':['106-096','107-097'],'4-5':['110-100']};
 for(var k in m)r[k]=m[k].map(function(c){var bp=parseInt(c,10)-1;return [c,bp,'صورة من الكتاب']});return r})();
function orderAct(o){
  var el=document.getElementById('ord'),pick=[],items=shuffle(o.items);
  function draw(){el.innerHTML=items.map(function(t,i){var k=pick.indexOf(t);return '<div class="order-item'+(k>-1?' set':'')+'" data-i="'+i+'"><b>'+(k>-1?k+1:'')+'</b>'+t+'</div>'}).join('');
    [].forEach.call(el.children,function(c){c.onclick=function(){var t=items[+c.getAttribute('data-i')];if(pick.indexOf(t)>-1)return;pick.push(t);draw();if(pick.length===items.length)check()}})}
  function check(){var ok=true;[].forEach.call(el.children,function(c){var t=items[+c.getAttribute('data-i')],good=pick.indexOf(t)===o.items.indexOf(t);c.classList.add(good?'good':'bad');if(!good)ok=false});toast(ok?'ترتيب صحيح! أحسنت':'راجع الترتيب وحاولي مرة أخرى')}
  document.getElementById('ordReset').onclick=function(){pick=[];items=shuffle(o.items);draw()};draw();
}

/* ---------------- book viewer ---------------- */
function viewer(el,p,min,max){
  min=min||BOOK.firstPage;max=max||BOOK.lastPage;
  function draw(){
    el.innerHTML='<div class="bar"><button class="btn ghost" id="vp">→ السابقة</button><span class="pnum">صفحة <span class="num">'+p+'</span></span><button class="btn ghost" id="vn">التالية ←</button>'+(min===BOOK.firstPage&&max===BOOK.lastPage?'<input id="vj" type="number" inputmode="numeric" min="'+min+'" max="'+max+'" value="'+p+'"><button class="btn teal" id="vg">اذهب</button>':'<a class="chip" href="#book/'+p+'">افتح في عارض الكتاب</a>')+'</div><img class="pageimg" src="'+pageSrc(p)+'" alt="صفحة '+p+' من الكتاب">';
    el.querySelector('#vp').onclick=function(){if(p>min){p--;draw()}};
    el.querySelector('#vn').onclick=function(){if(p<max){p++;draw()}};
    el.querySelector('.pageimg').onclick=function(){el.classList.toggle('zoom')};
    var g=el.querySelector('#vg');if(g)g.onclick=function(){var n=parseInt(el.querySelector('#vj').value,10);if(n>=min&&n<=max){p=n;draw()}else toast('اكتب رقم صفحة بين '+min+' و '+max)};
  }
  draw();
  el.tabIndex=0;el.onkeydown=function(e){if(e.key==='ArrowLeft'&&p<max){p++;draw()}if(e.key==='ArrowRight'&&p>min){p--;draw()}};
}
function bookView(p){
  p=parseInt(p,10)||BOOK.firstPage;
  var chips=U.map(function(u){return '<a class="chip" href="#book/'+u.pages[0]+'" style="border-color:'+u.color+'">'+u.name+'</a>'}).join('');
  $v.innerHTML='<div class="page-h"><h2>عارض الكتاب</h2><span class="sub">'+BOOK.course+' • '+BOOK.title+'</span></div><div style="display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center;margin-bottom:.8rem">'+chips+'</div><div class="viewer" id="vw"></div>';
  viewer(document.getElementById('vw'),Math.min(Math.max(p,BOOK.firstPage),BOOK.lastPage));
}

/* ---------------- quiz engine ---------------- */
function runQuiz(el,items,key,title){
  var qs=shuffle(items).map(function(q){return {q:q.q,a:q.o[0],o:shuffleOpts(q.o,q.o[0])}}),i=0,score=0;
  function draw(){
    if(i>=qs.length){
      var best=S.quiz[key];if(!best||score>best.s){S.quiz[key]={s:score,t:qs.length}}save();
      el.innerHTML='<div class="card score"><div>'+esc(title)+'</div><div class="big num">'+score+' / '+qs.length+'</div><p style="font-size:1.2rem">'+(score===qs.length?'ممتاز! إجابات كلها صحيحة':score>=qs.length/2?'أحسنت! راجع الأخطاء وحاولي مرة أخرى':'لا بأس، راجع الدرس ثم أعد المحاولة')+'</p><p class="muted">أفضل نتيجة: <span class="num">'+S.quiz[key].s+' / '+S.quiz[key].t+'</span></p><div style="margin-top:1rem"><button class="btn" id="again">إعادة المحاولة</button></div></div>';
      el.querySelector('#again').onclick=function(){runQuiz(el,items,key,title)};return}
    var q=qs[i];
    el.innerHTML='<div class="quiz card"><div class="q-top"><span>السؤال <span class="num">'+(i+1)+' / '+qs.length+'</span></span><span>الدرجة: <span class="num">'+score+'</span></span></div><div class="q-text">'+esc(q.q)+'</div><div class="opts">'+q.o.map(function(o,k){return '<button class="opt" data-k="'+k+'">'+esc(o)+'</button>'}).join('')+'</div></div>';
    [].forEach.call(el.querySelectorAll('.opt'),function(b){b.onclick=function(){
      var pick=q.o[+b.getAttribute('data-k')];[].forEach.call(el.querySelectorAll('.opt'),function(x){x.disabled=true;if(q.o[+x.getAttribute('data-k')]===q.a)x.classList.add('good')});
      if(pick===q.a){score++}else b.classList.add('bad');
      setTimeout(function(){i++;draw()},pick===q.a?700:1500)}});
  }
  draw();
}
function quizzes(){
  var h='<div class="page-h"><h2>الاختبارات</h2><span class="sub">اختبار سريع لكل درس ولكل وحدة • الخيارات تتبدّل في كل محاولة</span></div><div class="grid g2">';
  U.forEach(function(u){
    var b=S.quiz['U'+u.id];
    h+='<div class="card unit-card" style="--uc:'+u.color+'"><h3>'+u.name+': '+u.title+'</h3><a class="btn" style="background:'+u.color+';box-shadow:none;margin:.4rem 0 .8rem" href="#quiz/u'+u.id+'">اختبار الوحدة كاملة'+(b?' • أفضل نتيجة <span class="num">'+b.s+'/'+b.t+'</span>':'')+'</a>';
    lessonsOf(u.id).forEach(function(l){var r=S.quiz['L'+l.id];h+='<a class="lesson-row" href="#quiz/'+l.id+'"><span class="ln">'+l.n+'</span><span class="lt">'+l.title+'</span>'+(r?'<span class="num muted">'+r.s+'/'+r.t+'</span>':'')+'</a>'});
    h+='</div>'});
  $v.innerHTML=h+'</div>';
}
function quizRun(id){
  var items,title,key;
  if(id&&id[0]==='u'){var u=unit(id.slice(1));items=[];lessonsOf(u.id).forEach(function(l){items=items.concat(l.quiz)});items=shuffle(items).slice(0,10);title='اختبار '+u.name+': '+u.title;key='U'+u.id}
  else{var l=lesson(id);if(!l){location.hash='#quizzes';return}items=l.quiz;title=l.n+': '+l.title;key='L'+l.id}
  $v.innerHTML='<div class="page-h"><h2>اختبار سريع</h2><span class="sub">'+esc(title)+'</span><a class="chip" href="#quizzes">كل الاختبارات</a></div><div id="qz"></div>';
  runQuiz(document.getElementById('qz'),items,key,title);
}

/* ---------------- terms ---------------- */
function terms(){
  var f='all',q='';
  $v.innerHTML='<div class="page-h"><h2>المصطلحات والمفاهيم</h2><span class="sub">تعريفات الكتاب كما وردت في الدروس</span></div><div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:1rem;align-items:center"><input class="search" id="ts" placeholder="ابحثي عن مصطلح..."><span class="chip on" data-f="all">الكل</span>'+U.map(function(u){return '<span class="chip" data-f="'+u.id+'">'+u.name+'</span>'}).join('')+'</div><div class="grid g3" id="tl"></div>';
  function draw(){var list=ALL_TERMS.filter(function(t){return (f==='all'||t.unit==f)&&(!q||t.t.indexOf(q)>-1||t.d.indexOf(q)>-1)});
    document.getElementById('tl').innerHTML=list.map(function(t){var u=unit(t.unit);return '<div class="card term" style="--uc:'+u.color+'"><b>'+t.t+'</b><p>'+t.d+'</p><a class="muted" href="#lesson/'+t.lid+'">'+u.name+' • '+lesson(t.lid).n+'</a></div>'}).join('')||'<p>لا توجد نتائج.</p>'}
  document.getElementById('ts').oninput=function(){q=this.value.trim();draw()};
  [].forEach.call($v.querySelectorAll('[data-f]'),function(c){c.onclick=function(){f=c.getAttribute('data-f');[].forEach.call($v.querySelectorAll('[data-f]'),function(x){x.classList.toggle('on',x===c)});draw()}});
  draw();
}

/* ---------------- games ---------------- */
function games(){
  $v.innerHTML='<div class="page-h"><h2>الألعاب</h2><span class="sub">تعلّم وأنت تلعب</span></div><div class="grid g3 game-tiles">'+
  '<a class="card" href="#game/match"><img src="'+asset('assets/img/cards.png')+'" alt=""><h3>لعبة المطابقة</h3><p class="muted">صِلي كل مصطلح بتعريفه من الكتاب</p></a>'+
  '<a class="card" href="#game/memory"><img src="'+asset('assets/img/puzzle.png')+'" alt=""><h3>لعبة الذاكرة</h3><p class="muted">اقلب البطاقات وجدي الأزواج</p></a>'+
  '<a class="card" href="#game/sort"><img src="'+asset('assets/img/book.png')+'" alt=""><h3>لعبة التصنيف</h3><p class="muted">صنّف كل عنصر في مجموعته</p></a>'+
  '<a class="card" href="#maps/drag"><img src="'+asset('assets/img/map.png')+'" alt=""><h3>ضع على الخريطة</h3><p class="muted">اسحب الأسماء إلى مواقعها</p></a>'+
  '<a class="card" href="#maps/find"><img src="'+asset('assets/img/map.png')+'" alt=""><h3>أين يقع؟</h3><p class="muted">اضغط الموقع الصحيح على الخريطة</p></a>'+
  '<a class="card" href="#quizzes"><img src="'+asset('assets/img/quiz.png')+'" alt=""><h3>اختبار سريع</h3><p class="muted">أسئلة لكل درس ووحدة</p></a></div>';
}
function gameRun(kind,arg){
  if(kind==='match')return matchGame(arg);
  if(kind==='memory')return memoryGame(arg);
  if(kind==='sort')return sortGame(arg);
  location.hash='#games';
}
function setChips(cur,list,base){return '<div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:1rem">'+list.map(function(x,i){return '<a class="chip'+(String(i)===String(cur)?' on':'')+'" href="'+base+i+'">'+x+'</a>'}).join('')+'</div>'}
function matchGame(u){
  u=u==null||u===''?'all':u;
  var pool=ALL_TERMS.filter(function(t){return u==='all'||String(t.unit)===String(u)});if(pool.length<4)pool=ALL_TERMS;
  var pick=shuffle(pool).slice(0,5),left=shuffle(pick),right=shuffle(pick),sel=null,ok=0,tries=0;
  var chips='<div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:1rem"><a class="chip'+(u==='all'?' on':'')+'" href="#game/match/all">كل الوحدات</a>'+U.map(function(x){return '<a class="chip'+(String(u)===String(x.id)?' on':'')+'" href="#game/match/'+x.id+'">'+x.name+'</a>'}).join('')+'</div>';
  $v.innerHTML='<div class="page-h"><h2>لعبة المطابقة</h2><span class="sub">اختر المصطلح ثم تعريفه</span><a class="chip" href="#games">كل الألعاب</a></div>'+chips+'<div class="match"><div class="col" id="ml">'+left.map(function(t,i){return '<button class="mitem" data-i="'+i+'">'+t.t+'</button>'}).join('')+'</div><div class="col" id="mr">'+right.map(function(t,i){return '<button class="mitem" data-i="'+i+'">'+t.d+'</button>'}).join('')+'</div></div><div style="margin-top:1rem"><button class="btn ghost" id="mre">جولة جديدة</button></div>';
  document.getElementById('mre').onclick=function(){matchGame(u)};
  [].forEach.call($v.querySelectorAll('#ml .mitem'),function(b){b.onclick=function(){if(b.classList.contains('done'))return;[].forEach.call($v.querySelectorAll('#ml .mitem'),function(x){x.classList.remove('sel')});b.classList.add('sel');sel=left[+b.getAttribute('data-i')];sel._b=b}});
  [].forEach.call($v.querySelectorAll('#mr .mitem'),function(b){b.onclick=function(){if(!sel||b.classList.contains('done'))return;var t=right[+b.getAttribute('data-i')];tries++;
    if(t===sel){b.classList.add('done');sel._b.classList.remove('sel');sel._b.classList.add('done');sel=null;ok++;if(ok===pick.length){S.games.match=(S.games.match||0)+1;save();toast('أحسنت! أنهيت المطابقة في '+tries+' محاولات')}}
    else{b.classList.add('shake');setTimeout(function(){b.classList.remove('shake')},400)}}});
}
function memoryGame(si){
  si=+(si||0);var set=MEMORY_SETS[si]||MEMORY_SETS[0];
  var cards=[];set.pairs.forEach(function(p,i){cards.push({k:i,t:p[0]});cards.push({k:i,t:p[1]})});cards=shuffle(cards);
  $v.innerHTML='<div class="page-h"><h2>لعبة الذاكرة</h2><span class="sub">'+set.name+'</span><a class="chip" href="#games">كل الألعاب</a></div>'+setChips(si,MEMORY_SETS.map(function(s){return s.name}),'#game/memory/')+'<div class="memory">'+cards.map(function(c,i){return '<button class="mcard" data-i="'+i+'"><div class="in"><div class="f"><img src="'+asset('assets/img/logo.png')+'" alt=""></div><div class="b">'+c.t+'</div></div></button>'}).join('')+'</div><p class="muted" style="text-align:center;margin-top:.8rem">المحاولات: <span class="num" id="mt">0</span></p>';
  var open=[],lock=false,found=0,tries=0;
  [].forEach.call($v.querySelectorAll('.mcard'),function(b){b.onclick=function(){if(lock||b.classList.contains('flip'))return;b.classList.add('flip');open.push(b);
    if(open.length===2){tries++;document.getElementById('mt').textContent=tries;var a=cards[+open[0].getAttribute('data-i')],c=cards[+open[1].getAttribute('data-i')];
      if(a.k===c.k){open.forEach(function(x){x.classList.add('ok')});open=[];found++;if(found===set.pairs.length){S.games.memory=(S.games.memory||0)+1;save();toast('رائع! وجدت كل الأزواج')}}
      else{lock=true;setTimeout(function(){open.forEach(function(x){x.classList.remove('flip')});open=[];lock=false},1000)}}}});
}
function sortGame(si){
  si=+(si||0);var set=SORT_SETS[si]||SORT_SETS[0],items=shuffle(set.items),sel=null,left=items.length;
  $v.innerHTML='<div class="page-h"><h2>لعبة التصنيف</h2><span class="sub">'+set.name+': اضغط العنصر ثم المجموعة المناسبة (أو اسحبه)</span><a class="chip" href="#games">كل الألعاب</a></div>'+setChips(si,SORT_SETS.map(function(s){return s.name}),'#game/sort/')+
   '<div class="sort-pool" id="sp">'+items.map(function(it,i){return '<span class="sitem" data-i="'+i+'">'+it[0]+'</span>'}).join('')+'</div><div class="bins" style="grid-template-columns:repeat('+set.bins.length+',1fr)">'+shuffle(set.bins).map(function(b){return '<div class="bin" data-b="'+esc(b)+'"><h4>'+b+'</h4></div>'}).join('')+'</div>';
  function place(el,bin){var it=items[+el.getAttribute('data-i')];
    if(it[1]===bin.getAttribute('data-b')){el.classList.remove('sel');el.classList.add('good');bin.appendChild(el);el.style.cursor='default';el.onpointerdown=null;left--;if(!left){S.games.sort=(S.games.sort||0)+1;save();toast('ممتاز! صنّفت كل العناصر')}}
    else{el.classList.add('shake');setTimeout(function(){el.classList.remove('shake')},400);toast('ليست المجموعة الصحيحة، حاول مرة أخرى')}sel=null}
  [].forEach.call($v.querySelectorAll('.bin'),function(b){b.onclick=function(){if(sel)place(sel,b)}});
  [].forEach.call($v.querySelectorAll('.sitem'),function(el){
    el.onpointerdown=function(e){if(el.classList.contains('good'))return;e.preventDefault();[].forEach.call($v.querySelectorAll('.sitem'),function(x){x.classList.remove('sel')});el.classList.add('sel');sel=el;
      var sx=e.clientX,sy=e.clientY,ghost=null;
      function mv(ev){if(!ghost&&Math.abs(ev.clientX-sx)+Math.abs(ev.clientY-sy)>8){ghost=el.cloneNode(true);ghost.className='dchip ghost';document.body.appendChild(ghost)}
        if(ghost){ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px';hot(ev)}}
      function hot(ev){[].forEach.call($v.querySelectorAll('.bin'),function(b){var r=b.getBoundingClientRect();b.classList.toggle('hot',ev.clientX>r.left&&ev.clientX<r.right&&ev.clientY>r.top&&ev.clientY<r.bottom)})}
      function up(ev){document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);
        if(ghost){ghost.remove();var t=$v.querySelector('.bin.hot');[].forEach.call($v.querySelectorAll('.bin'),function(b){b.classList.remove('hot')});if(t)place(el,t)}}
      document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up)}});
}

/* ---------------- maps ---------------- */
function maps(mode){
  mode=mode||'explore';var F=MAP_FEATURES,T=MAP_TYPES,types=Object.keys(T),on={};types.forEach(function(t){on[t]=1});
  var modes=[['explore','استكشف الخريطة'],['find','أين يقع؟'],['drag','اسحب وضع']];
  $v.innerHTML='<div class="page-h"><h2>محاكاة الخريطة</h2><span class="sub">خريطة دولة الكويت من الكتاب: شكل (16)، والمواقع من شكل (19) وشكل (12)</span></div><div class="tabs">'+modes.map(function(m){return '<button class="'+(m[0]===mode?'on':'')+'" data-m="'+m[0]+'">'+m[1]+'</button>'}).join('')+'</div><div class="map-wrap"><div class="map-box" id="mb"><img src="'+asset('assets/img/kuwait_map.jpg')+'" alt="خريطة دولة الكويت"></div><div class="map-side" id="ms"></div></div>';
  [].forEach.call($v.querySelectorAll('[data-m]'),function(b){b.onclick=function(){location.hash='#maps/'+b.getAttribute('data-m')}});
  var mb=document.getElementById('mb'),ms=document.getElementById('ms');
  function dot(f,label){var d=document.createElement('div');d.className='dot';d.style.left=f.x+'%';d.style.top=f.y+'%';d.style.background=T[f.type];d.title=mode==='explore'?f.name:'';d.setAttribute('data-id',f.id);mb.appendChild(d);
    if(label){var s=document.createElement('div');s.className='dlabel';s.style.right=(100-f.x)+'%';s.style.top=f.y+'%';s.textContent=f.name;mb.appendChild(s)}return d}
  if(mode==='explore'){
    function draw(){[].forEach.call(mb.querySelectorAll('.dot,.dlabel'),function(x){x.remove()});F.forEach(function(f){if(!on[f.type])return;var d=dot(f,document.getElementById('lbl')&&document.getElementById('lbl').checked);d.onclick=function(){[].forEach.call(mb.querySelectorAll('.dot'),function(x){x.classList.remove('big')});d.classList.add('big');
      var les=f.type==='منافذ حدودية'?'3-4':'4-2';document.getElementById('inf').innerHTML='<h4>'+f.name+'</h4><p class="chip" style="cursor:default;margin:.3rem 0"><i style="width:.8rem;height:.8rem;border-radius:50%;display:inline-block;background:'+T[f.type]+'"></i>'+f.type+'</p><p>'+f.info+'</p><a class="muted" href="#lesson/'+les+'">من '+lesson(les).n+' - '+unit(lesson(les).unit).name+'</a>'}})}
    ms.innerHTML='<div class="card info" id="inf"><h4>اضغط أي نقطة</h4><p>لتظهر لك معلومات الموقع من الكتاب.</p></div><div class="card"><label style="font-size:1rem;display:flex;gap:.4rem;align-items:center;margin-bottom:.6rem"><input type="checkbox" id="lbl"> إظهار الأسماء</label><div class="legend">'+types.map(function(t){return '<span class="chip on" data-ty="'+t+'"><i style="background:'+T[t]+'"></i>'+t+'</span>'}).join('')+'</div></div>';
    document.getElementById('lbl').onchange=draw;
    [].forEach.call(ms.querySelectorAll('[data-ty]'),function(c){c.onclick=function(){var t=c.getAttribute('data-ty');on[t]=!on[t];c.classList.toggle('on',!!on[t]);draw()}});
    draw();
  }else if(mode==='find'){
    var round=shuffle(F).slice(0,8),k=0,sc=0,miss=0;F.forEach(function(f){dot(f).style.background='#13464f'});
    function ask(){if(k>=round.length){var b=S.map.find;if(b==null||sc>b)S.map.find=sc;save();ms.innerHTML='<div class="card score"><div class="big num">'+sc+' / '+round.length+'</div><p>أفضل نتيجة: <span class="num">'+S.map.find+'</span></p><button class="btn" onclick="location.hash=\'#maps/explore\';setTimeout(function(){location.hash=\'#maps/find\'},30)">جولة جديدة</button></div>';return}
      miss=0;ms.innerHTML='<div class="card"><p class="muted">السؤال <span class="num">'+(k+1)+' / '+round.length+'</span> • الدرجة <span class="num">'+sc+'</span></p><p class="prompt">أين يقع: <b>'+round[k].name+'</b>؟</p><p class="muted">'+round[k].type+'</p></div>'}
    [].forEach.call(mb.querySelectorAll('.dot'),function(d){d.onclick=function(){if(k>=round.length)return;var f=F[+d.getAttribute('data-id')];
      if(f===round[k]){if(!miss)sc++;d.classList.add('found');d.style.background=T[f.type];var s=document.createElement('div');s.className='dlabel';s.style.right=(100-f.x)+'%';s.style.top=f.y+'%';s.textContent=f.name;mb.appendChild(s);toast('صحيح!');k++;ask()}
      else{miss++;toast('هذا '+f.name+'، حاول مرة أخرى');if(miss>=2){var c=mb.querySelector('.dot[data-id="'+round[k].id+'"]');c.classList.add('big');setTimeout(function(){c.classList.remove('big')},1200)}}}});
    ask();
  }else{
    var set=shuffle(F).slice(0,6),placed=0;set.forEach(function(f){dot(f).style.background='#13464f'});
    ms.innerHTML='<div class="card"><p class="prompt" style="margin-bottom:.6rem">اسحب كل اسم إلى نقطته على الخريطة</p><div class="drag-chips" id="dc">'+shuffle(set).map(function(f){return '<span class="dchip" data-id="'+f.id+'">'+f.name+'</span>'}).join('')+'</div><p class="muted" style="margin-top:.6rem">تم: <span class="num" id="pc">0 / '+set.length+'</span></p><button class="btn ghost" style="margin-top:.6rem" id="nr">جولة جديدة</button></div>';
    document.getElementById('nr').onclick=function(){maps('drag')};
    [].forEach.call(ms.querySelectorAll('.dchip'),function(ch){ch.onpointerdown=function(e){if(ch.classList.contains('placed'))return;e.preventDefault();var g=ch.cloneNode(true);g.classList.add('ghost');document.body.appendChild(g);g.style.left=e.clientX+'px';g.style.top=e.clientY+'px';
      function mv(ev){g.style.left=ev.clientX+'px';g.style.top=ev.clientY+'px'}
      function up(ev){document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);g.remove();
        var r=mb.getBoundingClientRect(),f=F[+ch.getAttribute('data-id')],px=r.left+(100-(100-f.x))/100*r.width,py=r.top+f.y/100*r.height,dist=Math.hypot(ev.clientX-px,ev.clientY-py);
        if(dist<Math.max(28,r.width*.045)){ch.classList.add('placed');var dd=mb.querySelector('.dot[data-id="'+f.id+'"]');dd.style.background=T[f.type];dd.classList.add('found');var s=document.createElement('div');s.className='dlabel';s.style.right=(100-f.x)+'%';s.style.top=f.y+'%';s.textContent=f.name;mb.appendChild(s);placed++;document.getElementById('pc').textContent=placed+' / '+set.length;
          if(placed===set.length){S.map.drag=(S.map.drag||0)+1;save();toast('أحسنت! وضعت كل الأسماء في أماكنها')}}
        else if(ev.clientX>r.left&&ev.clientX<r.right&&ev.clientY>r.top&&ev.clientY<r.bottom)toast('ليس هذا موقع '+f.name+'، حاول مرة أخرى')}
      document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up)}});
  }
}

/* ---------------- progress ---------------- */
function progress(){
  var tot=L.length,d=L.filter(function(l){return S.done[l.id]}).length;
  var h='<div class="page-h"><h2>تقدّمي</h2><span class="sub">يُحفظ تقدّمك على هذا الجهاز وهذا المتصفح فقط</span></div><div class="card" style="margin-bottom:1rem;display:flex;gap:1.2rem;align-items:center;flex-wrap:wrap"><div style="font-size:1.3rem">الدروس المنجزة: <span class="num">'+d+' / '+tot+'</span></div><div class="pbar" style="flex:1;min-width:10rem"><i style="width:'+Math.round(d/tot*100)+'%"></i></div><div>ألعاب: <span class="num">'+((S.games.match||0)+(S.games.memory||0)+(S.games.sort||0)+(S.map.drag||0))+'</span></div><div>أفضل «أين يقع؟»: <span class="num">'+(S.map.find==null?'-':S.map.find+' / 8')+'</span></div></div><div class="grid g2">';
  U.forEach(function(u){h+='<div class="card prog-unit" style="--uc:'+u.color+'"><h3>'+u.name+' • <span class="num">'+unitPct(u.id)+'%</span></h3>';
    lessonsOf(u.id).forEach(function(l){var q=S.quiz['L'+l.id];h+='<div class="prog-row"><a href="#lesson/'+l.id+'">'+(S.done[l.id]?'✅ ':'⬜ ')+l.n+'</a><span class="muted">اختبار: <span class="num">'+(q?q.s+' / '+q.t:'-')+'</span></span></div>'});
    var uq=S.quiz['U'+u.id];h+='<div class="prog-row"><b>اختبار الوحدة</b><span class="num">'+(uq?uq.s+' / '+uq.t:'-')+'</span></div></div>'});
  h+='</div><div style="margin-top:1rem"><button class="btn ghost" id="rs">مسح التقدّم والبدء من جديد</button></div>';
  $v.innerHTML=h;
  document.getElementById('rs').onclick=function(){if(confirm('هل تريدين مسح كل التقدّم المحفوظ على هذا الجهاز؟')){S={done:{},quiz:{},games:{},map:{},visit:{}};save();progress();toast('تم مسح التقدّم')}};
}

/* ---------------- worksheets ---------------- */
function buildSheet(l,key){
  var u=unit(l.unit),others=L.filter(function(x){return x!==l});
  var fills=l.fills.slice(0,2),bank=shuffle(fills.map(function(f){return f.a}).concat([shuffle(others)[0].fills[0].a]));
  var ts=shuffle(l.terms||[]).slice(0,2);
  var mcqN=ts.length?2:3,mcq=shuffle(l.quiz).slice(0,mcqN).map(function(q){return {q:q.q,a:q.o[0],o:shuffleOpts(q.o,q.o[0])}});
  var sec=['أولًا','ثانيًا','ثالثًا','رابعًا'],si=0;
  function one(){
    var h='<div class="ws"><div class="ws-head"><img src="'+asset('assets/img/logo.png')+'" alt=""><div class="wt"><b>ورقة عمل: '+l.title+'</b><span>'+BOOK.title+' • '+u.name+' • '+l.n+' • صفحات الكتاب: من '+l.pages[0]+' إلى '+l.pages[1]+'</span></div></div>';
    h+='<div class="ws-fields"><span>الاسم: </span><span style="flex:.55">الصف: </span><span style="flex:.6">التاريخ: </span></div>';si=0;
    h+='<h5>'+sec[si++]+': أكمل العبارات التالية بما يناسبها من الكلمات:</h5><div class="bank">'+bank.join('  •  ')+'</div><ol>'+fills.map(function(f){return '<li>'+(key?f.s.replace('______','<span class="ans">'+f.a+'</span>'):f.s.replace('______','..................'))+'</li>'}).join('')+'</ol>';
    if(ts.length)h+='<h5>'+sec[si++]+': اكتب المصطلح الدال على كل عبارة مما يلي:</h5><ol>'+ts.map(function(t){return '<li>'+t.d+' ( '+(key?'<span class="ans">'+t.t+'</span>':'...................')+' )</li>'}).join('')+'</ol>';
    h+='<h5>'+sec[si++]+': ظلّل الخيار الصحيح من بين الخيارات التي تلي كل عبارة:</h5><ol>'+mcq.map(function(q){return '<li>'+q.q+'<div class="opts-p">'+q.o.map(function(o){return '<span'+(key&&o===q.a?' class="ans"':'')+'>'+o+'</span>'}).join('')+'</div></li>'}).join('')+'</ol>';
    h+='<h5>'+sec[si++]+': علّل لما يلي:</h5><ol><li>'+l.why[0]+'</li></ol><div class="lines"></div><div class="lines"></div>';
    h+='<div class="ws-foot"><span>ثانوية سلوى - نظام المسارات</span><span>إعداد: أ. بروج م. شعيب</span><span>مديرة المدرسة: أ. شريفة الصقر</span><span class="credit-supervision" hidden></span></div></div>';
    return h}
  var a=one();
  return '<div class="a4">'+a+'<div class="cut">✂ قُصّي هنا</div>'+a+'</div>';
}
function sheet(id,mode){
  var l=lesson(id)||L[0],key=mode==='key';
  var html=buildSheet(l,key);
  $v.innerHTML='<div class="page-h"><h2>ورقة العمل</h2><span class="sub">'+l.n+': '+l.title+'</span></div><div class="sheet-tools"><button class="btn" id="pr">🖨 اطبع (نسختان في ورقة A4)</button><button class="btn ghost" id="nw">أسئلة بترتيب جديد</button><a class="chip'+(key?' on':'')+'" href="#sheet/'+l.id+(key?'':'/key')+'">'+(key?'إخفاء الإجابات':'نسخة المعلمة مع الإجابات')+'</a><select id="sl" class="search" style="min-width:12rem">'+L.map(function(x){return '<option value="'+x.id+'"'+(x===l?' selected':'')+'>'+unit(x.unit).name+' • '+x.n+'</option>'}).join('')+'</select><a class="chip" href="#lesson/'+l.id+'">العودة للدرس</a></div><div id="pv">'+html+'</div>';
  document.getElementById('pr').onclick=function(){document.getElementById('printArea').innerHTML=document.getElementById('pv').innerHTML;setTimeout(function(){window.print()},150)};
  document.getElementById('nw').onclick=function(){sheet(id,mode)};
  document.getElementById('sl').onchange=function(){location.hash='#sheet/'+this.value+(key?'/key':'')};
}

go();
})();
