import {openAI,generate,stop,dispose} from './local-ai.js';
import {templates,draft,quizzes,reply,rank} from './core.js';
const key='orbit-buddy-v1', view=document.querySelector('#view'), toast=document.querySelector('#toast');
const get=(s)=>view.querySelector(s);
let data={xp:0,missions:[],quiz:{i:0,choice:null,finished:false},chat:[]};
try{const old=JSON.parse(localStorage.getItem(key)||'null');if(old)data={...data,...old}}catch{}
let mode='plan', pending=null, timeout;
let aiState='idle', aiPercent=0, aiError='', busy=false, stopped=false, composing='', installPrompt, chatDraft='';
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;if(route()==='account')render(false)});
window.addEventListener('appinstalled',()=>{installPrompt=null;show('홈 화면에 궤도짝을 추가했어');if(route()==='account')render(false)});
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{show('이 브라우저에서는 기록을 저장할 수 없어.');}}
function show(t){clearTimeout(timeout);toast.textContent=t;timeout=setTimeout(()=>toast.textContent='',2400)}
function el(tag,txt,cls){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n}
function btn(label,fn,cls='pill'){const n=el('button',label,cls);n.type='button';n.onclick=fn;return n}
function route(){const h=location.hash.slice(1);return ['home','chat','missions','log','quiz','account'].includes(h)?h:'home'}
function title(h,p){view.append(el('h1',h),el('p',p))}
function tile(t,s,to){const a=el('a',undefined,'tile');a.href='#'+to;a.append(el('strong',t),el('span',s));return a}
function home(){
 const r=rank(data.xp);
 view.innerHTML=`<section class="hero"><img src="./icon-512.png" alt="민트색 토성 로봇"><h1>오늘은 어디로 갈까?</h1><p>대화도 하고, 할 일도 미션으로.</p><div class="pilot"><div><strong>LV. ${r.level} · 궤도 탐험가</strong><div class="xp" role="progressbar" aria-label="다음 레벨까지 경험치" aria-valuenow="${r.progress}" aria-valuemax="100"><i style="width:${r.progress}%"></i></div></div><span>${r.progress} / 100 XP</span></div></section><h2>출격 준비</h2>`;
 const grid=el('div',undefined,'grid');grid.append(tile('대화 시작','우주 질문부터','chat'),tile('미션 맡기기','계획·문의 대본·체크리스트','missions'),tile('퀴즈 출격','우주와 역사 3문제','quiz'),tile('기록 보기','내 기기의 미션 보관함','log'));view.append(grid,el('div','대화와 미션은 이 브라우저에 저장돼.','notice'));
}
function chat(){
 const header=el('div',undefined,'chat-head');
 const avatar=el('img');avatar.src='./icon-192.png';avatar.alt='';
 const name=el('div',undefined,'identity');name.append(el('h1','통신실'),el('small',aiState==='ready'?'기기 AI 연결됨':'기본 모드 · 외부 전송 없음'));
 const settings=el('a','설정','pill');settings.href='#account';header.append(avatar,name,settings);view.append(header);
 if(aiState!=='ready'){
  const card=el('section',undefined,'ai-card');
  const line=el('strong',aiState==='loading'?'기기 AI 준비 중':'기기 AI 켜기');
  const note=el('p','처음에 모델 파일 수백 MB를 받아. Wi-Fi를 추천해. 채팅은 기기 안에서 처리돼.','tiny');
  const button=btn('모델 받기',enableAI,'primary');button.hidden=aiState==='loading';
  const progress=el('progress');progress.hidden=aiState!=='loading';progress.max=100;progress.value=aiPercent;progress.id='ai-progress';progress.setAttribute('aria-label','기기 AI 설치 진행률');
  card.append(line,note,button,progress);
  if(aiError){const err=el('p',aiError,'tiny ai-error');err.role='status';card.append(err)}
  view.append(card);
 }
 const box=el('div',undefined,'messages');box.id='chat-scroll';box.setAttribute('role','log');box.setAttribute('aria-label','대화 기록');
 if(!data.chat.length)box.append(el('div','궤도 연결 완료! 궁금한 걸 물어보거나, 오늘 할 일을 적어 봐.','msg'));
 for(const m of data.chat)box.append(el('div',m[1],m[0]==='u'?'msg user':'msg'));
 if(busy){const p=el('div',composing||'답변을 만드는 중…','msg');p.id='typing';box.append(p)}
 view.append(box);
 const controls=el('div',undefined,'chat-controls');
 const row=el('div',undefined,'row quick');for(const q of ['테이아와 달','한 문장으로','미션으로 만들기']){const b=btn(q,()=>q==='미션으로 만들기'?missionFromChat():send(q));b.disabled=busy;row.append(b)}controls.append(row);
 const f=el('form',undefined,'form'),input=el('textarea'),submit=el('button',busy?'멈춤':'보내기','primary');input.placeholder='궤도짝에게 메시지';input.setAttribute('aria-label','메시지');input.rows=1;input.maxLength=500;input.value=chatDraft;input.oninput=()=>{chatDraft=input.value};input.enterKeyHint='send';
 submit.type=busy?'button':'submit';if(busy)submit.onclick=()=>{stopped=true;stop()};
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!busy)f.requestSubmit()}};
 f.append(input,submit);f.onsubmit=e=>{e.preventDefault();if(input.value.trim()&&!busy)send(input.value.trim(),true)};controls.append(f);view.append(controls);
 box.scrollTop=box.scrollHeight;
}
async function enableAI(){
 if(aiState==='loading'||aiState==='ready'||busy)return;
 aiState='loading';aiPercent=0;aiError='';render(false);
 try{
   await openAI(v=>{aiPercent=Math.max(0,Math.min(100,Math.round((v||0)*100)));const p=get('#ai-progress');if(p)p.value=aiPercent});
   aiState='ready';show('기기 AI 준비 완료');
 }catch(e){
   aiState='error';dispose();aiError=/WebGPU|그래픽 장치|설치 시간|실행기/.test(e.message)?e.message:'모델을 시작하지 못했어. Wi-Fi와 저장 공간을 확인하고 다시 시도해 줘. 기본 모드는 계속 쓸 수 있어.';
 }
 render(false);
}
function missionFromChat(){
 const last=data.chat.filter(x=>x[0]==='u'&&!/^(더 쉽게|한 문장으로|짧게|더 자세히)[.!? ]*$/.test(x[1])).at(-1);
 if(!last){show('먼저 미션으로 만들 주제를 말해 줘.');return}
 mode='todo';
 const goal=last[1].slice(0,280);
 pending={goal,type:mode,steps:draft(mode,goal)};
 location.hash='missions';
}
function basicReply(s){
 if(/^(더 쉽게|한 문장으로|짧게|더 자세히)/.test(s)){
   const prior=data.chat.filter(m=>m[0]==='a').at(-1)?.[1];
   if(!prior)return '먼저 주제를 하나 물어봐 줘.';
   return /더 자세히/.test(s)?prior+' 기본 모드에서는 여기까지 설명할 수 있어. 기기 AI를 켜면 자유롭게 이어갈 수 있어.':(prior.match(/^.*?[.!?](?= |$)/)?.[0]||prior);
 }
 return reply(s);
}
async function send(s,focus=false){
 if(busy||!s)return;
 chatDraft='';
 if(aiState!=='ready'){
   const answer=basicReply(s);data.chat.push(['u',s],['a',answer]);data.chat=data.chat.slice(-24);save();render(false);if(focus&&route()==='chat')get('textarea')?.focus({preventScroll:true});return;
 }
 data.chat.push(['u',s]);data.chat=data.chat.slice(-24);save();busy=true;stopped=false;composing='';render(false);if(focus&&route()==='chat')get('textarea')?.focus({preventScroll:true});
 try{
   const answer=await generate(data.chat,buffer=>{composing=buffer;const n=get('#typing'),box=get('#chat-scroll');if(n){const nearBottom=box.scrollHeight-box.scrollTop-box.clientHeight<80;n.textContent=buffer;if(nearBottom)box.scrollTop=box.scrollHeight}});
   if(answer)data.chat.push(['a',answer]);else if(!stopped)data.chat.push(['a','답을 만들지 못했어. 질문을 더 짧게 바꿔 봐.']);
 }catch{
   data.chat.push(['a','기기 AI가 이 질문에 답하는 중 멈췄어. 질문을 짧게 줄이거나 아래에서 다시 시도해 줘.']);aiState='idle';dispose();
 }finally{
   busy=false;composing='';data.chat=data.chat.slice(-24);save();
   if(route()==='chat'){const active=document.activeElement===get('textarea');render(false);if(active)get('textarea')?.focus({preventScroll:true})}
 }
}
function account(){
 title('설치 · 계정','홈 화면 추가와 기록 관리 안내야.');
 const access=el('section',undefined,'card');access.append(el('h2','접근 관리'),el('p','이 소스 자체에는 계정 로그인 기능이 없어. 비공개 배포에는 호스팅 서비스의 접근 제어가 별도로 필요해.'));view.append(access);
 const install=el('section',undefined,'card');install.append(el('h2','홈 화면에 추가'));
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)install.append(el('p','지금 앱 화면으로 열려 있어.'));
 else if(installPrompt)install.append(el('p','홈 화면에 궤도짝 아이콘을 추가할 수 있어.'),btn('궤도짝 설치',async()=>{const event=installPrompt;installPrompt=null;try{await event.prompt();await event.userChoice}catch{}render(false)},'primary'));
 else install.append(el('p','Android Chrome에서 이 링크를 열고 ⋮ → 홈 화면에 추가를 눌러. ‘앱 설치’가 보이면 그걸 고르면 돼.'));
 view.append(install);
 const device=el('section',undefined,'card');device.append(el('h2','기기 AI와 기록'),el('p','기기 AI는 WebGPU가 필요해. 처음에는 모델 파일 수백 MB를 받으니 Wi-Fi를 추천해. 모델을 받는 것 외에 채팅 서버는 쓰지 않아. 대화, 미션, XP는 이 브라우저에만 남고 다른 휴대폰으로 자동 이동하지 않아.'),tile('통신실 열기','지원되는 기기에서 모델 받기','chat'));view.append(device);
}
function missions(){
 title('미션 관제실','할 일을 적으면 초안이 나와. 네가 확인하기 전에는 저장하지 않아.');
 const chips=el('div',undefined,'row');for(const [id,t] of Object.entries(templates)){const b=btn(t.name,()=>{mode=id;pending=null;render(false)},mode===id?'primary':'pill');b.setAttribute('aria-pressed',String(mode===id));chips.append(b)}view.append(chips);
 const f=el('form',undefined,'form stack'), field=el('textarea'), submit=el('button','미션 초안 만들기','primary');field.setAttribute('aria-label','미션 내용');field.placeholder=templates[mode].placeholder;field.rows=3;field.maxLength=280;field.required=true;if(pending)field.value=pending.goal;submit.type='submit';
 f.append(field,submit);f.onsubmit=e=>{e.preventDefault();const goal=field.value.trim();if(goal){pending={goal,type:mode,steps:draft(mode,goal)};render(false);get('#review').scrollIntoView({block:'nearest'})}};view.append(f);
 if(!pending)return;
 const card=el('section',undefined,'card');card.id='review';card.append(el('span','저장 전 검토','tag'),el('h3',pending.goal,'over'));
 const list=el('ol',undefined,'quest-list over');pending.steps.forEach((s,i)=>{const li=el('li'),step=el('input');step.value=s;step.maxLength=300;step.setAttribute('aria-label','미션 단계 '+(i+1));step.oninput=()=>{if(pending)pending.steps[i]=step.value};li.append(step);list.append(li)});card.append(list);
 if(mode==='script')card.append(el('p','대본만 만들고 저장해. 실제로 전화하지 않아.','tiny'));
 const row=el('div',undefined,'row');row.append(btn('승인하고 저장',()=>{if(!pending)return;const m={...pending,steps:pending.steps.map(s=>s.trim()).filter(Boolean)};if(!m.steps.length){show('한 단계 이상 입력해 줘.');return}pending=null;data.missions.unshift({...m,checks:m.steps.map(()=>false)});data.xp+=templates[m.type].xp;save();show('미션 저장 · +'+templates[m.type].xp+' XP');location.hash='log';render(false)},'primary'),btn('취소',()=>{pending=null;render(false)},'soft'));card.append(row);view.append(card);
}
function log(){
 title('비행 기록','대화·미션·경험치는 이 브라우저에만 저장돼.');
 if(!data.missions.length)view.append(tile('아직 미션이 없어','첫 미션을 만들어 보자','missions'));
 for(const m of data.missions){
 const c=el('article',undefined,'card');c.append(el('span',templates[m.type]?.name||'미션','tag'),el('h3',m.goal,'over'));
 m.steps.forEach((s,i)=>{if(m.type==='script'){c.append(el('p',s,'over'));return}const l=el('label',undefined,'todo');const b=el('input');b.type='checkbox';b.checked=m.checks[i];const desc=el('span',s,b.checked?'done over':'over');b.onchange=()=>{m.checks[i]=b.checked;desc.classList.toggle('done',b.checked);save()};l.append(b,desc);c.append(l)});view.append(c);
 }
}
function quiz(){
 const state=data.quiz;
 if(state.finished){title('퀴즈 완주!',state.practice?'연습 완료. 추가 XP 없이 다시 풀어 봤어.':'3문제를 모두 풀었어. 다음 미션도 준비됐어.');view.append(btn('다시 풀기 (연습)',()=>{data.quiz={i:0,choice:null,finished:false,practice:true};save();render(false)},'primary'));return}
 const q=quizzes[state.i];title('탐험 퀴즈',`문제 ${state.i+1} / ${quizzes.length}`);
 const card=el('article',undefined,'card');card.append(el('h2',q.q));q.o.forEach((o,i)=>{const b=btn(o,()=>{if(state.choice!==null)return;state.choice=i;if(i===q.a&&!state.practice){data.xp+=15;show('+15 XP')}save();render(false)},'pill quizopt');b.setAttribute('aria-pressed',String(state.choice===i));b.disabled=state.choice!==null;card.append(b)});
 if(state.choice!==null){card.append(el('p',(state.choice===q.a?'정답! ':'아깝다! 정답은 '+q.o[q.a]+'. ')+q.why,'result'),btn(state.i===quizzes.length-1?'퀴즈 마치기':'다음 문제',()=>{if(state.i===quizzes.length-1)state.finished=true;else{state.i++;state.choice=null}save();render(false)},'primary'))}view.append(card);
}
function render(scroll=true){view.replaceChildren();const p=route();view.dataset.screen=p;document.querySelectorAll('.nav a').forEach(a=>{if(a.hash==='#'+p)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});({home,chat,missions,log,quiz,account})[p]();if(scroll)view.scrollTop=0}
window.addEventListener('hashchange',()=>render());render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
