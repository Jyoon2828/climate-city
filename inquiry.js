'use strict';
const Investigation=(()=>{
  const times=['','지금','2050년','2100년'],levels=['','낮음','보통','높음'];
  const timeName=s=>times[s]+' 가정 · '+levels[s];
  const glossary={
    gas:['대기 중 온실가스 증가','석탄이나 석유를 태우는 일이 늘면 공기 중에 어떤 변화가 생길까요?'],
    warm:['지구 평균기온 상승','우주로 빠져나갈 열이 더 많이 머물면 지구의 평균기온은 어떻게 될까요?'],
    heat:['폭염 위험 증가','평소 기온이 높아지면 아주 더운 날이 생길 가능성도 커져요.'],
    flood:['집중호우 위험 증가','따뜻한 공기는 수증기를 더 많이 머금을 수 있어요. 비구름이 발달하면 짧은 시간에 비가 더 세게 올 수 있어요.'],
    sea:['평균 해수면 상승','따뜻해진 바닷물은 부피가 커져요. 육지의 빙하가 녹아 바다로 흘러가는 물도 늘어요.']
  };
  const damage={
    heat:['대한민국 · 2025년','더운 날, 밖에서 일하는 사람들','밭이나 거리에서 일하는 사람은 해가 뜨거운 시간에도 밖에 오래 머물 수 있어요. 2025년 우리나라 응급실 감시에서 더위 때문에 아파진 사람 4,460명이 신고됐어요. 그중 약 열 명에 세 명은 65세 이상이었어요.','어르신이 장을 보고 집으로 돌아오는 길이라면, 어느 곳에서 쉬고 싶을까요?','질병관리청 · 온열질환 응급실감시체계','https://www.kdca.go.kr/bbs/kdca/42/311060/artclView.do'],
    flood:['서울 관악구 · 2022년 8월','길보다 낮은 집에 물이 들어왔어요','서울에 짧은 시간 큰비가 내렸을 때, 관악구의 반지하 주택에 물이 들어와 가족이 피해를 입었어요. 반지하는 방의 일부가 땅 아래에 있어요. 골목에 물이 차면 낮은 창이나 출입구로 물이 들어와 집을 나서는 일도 어려워질 수 있어요.','어린이와 가족이 사는 집 근처에서 어디에 물이 모이고, 어느 길이 먼저 끊길까요?','서울시 · 내 손안에 서울','https://mediahub.seoul.go.kr/archives/2008078'],
    sea:['태평양 피지 · 부니도골로아','살던 바닷가를 떠난 마을','피지의 한 바닷가 마을에서는 바닷물이 사람들이 사는 땅까지 자주 들어왔어요. 새집을 지을 자리도 찾기 어려웠어요. 주민들은 함께 의논했고 2014년에 마을을 옮겼어요. 어린이들에게는 집과 이웃, 익숙한 길이 모두 관련된 변화였어요.','내가 이 마을에 산다면, 새 집터를 정할 때 가족과 무엇을 의논하고 싶나요?','피지 주민 진술 · 국제사법재판소 제출 자료, 114쪽','https://icj-web.leman.un-icc.cloud/sites/default/files/case-related/187/187-20240322-wri-01-01-en.pdf#page=114']
  };
  const met=['기상청 · 2025년 연 기후특성 (2026년 1월 발표)','https://www.kma.go.kr/kma/news/press.jsp?bid=press&mode=view&num=1194586'];
  const seaSource=(n,id)=>['국립해양조사원 · '+n+'년까지 분석','https://www.mof.go.kr/doc/ko/selectDoc.do?bbsSeq=10&menuSeq=971&docSeq='+id];
  const graphs={
    temp:{name:'연평균 기온',title:'우리나라의 한 해 평균기온',unit:'℃',max:16,rows:[['평년',12.5],['2023년',13.7],['2024년',14.5],['2025년',13.7]],hint:'평년은 1991~2020년의 평균이에요. 최근 세 해를 평년과 비교해 보세요. 해마다 같은 만큼 오를까요?',sources:[met]},
    days:{name:'폭염일수',title:'우리나라에서 폭염이 나타난 날',unit:'일',max:35,rows:[['평년',11.0],['2024년',30.1],['2025년',29.7]],hint:'하루 최고기온이 33℃ 이상인 날을 세었어요. 여러 관측 지점의 일수를 평균 내서 소수가 나와요. 평년은 1991~2020년 평균이에요.',sources:[met]},
    sea:{name:'해수면 높이',title:'1989년부터 우리나라 연안의 해수면이 높아진 정도',unit:'cm',max:13,rows:[['2022년까지',10.3],['2023년까지',10.7],['2024년까지',11.5]],hint:'전국 연안 21곳의 관측을 분석했어요. 막대마다 1989년부터 표시된 해까지의 전체 상승량을 나타내요. 세 막대를 더하지 않아요.',sources:[seaSource(2022,54434),seaSource(2023,59658),seaSource(2024,64279)]}
  };
  let book,page='cause',damageKey='heat',graphKey='temp',selected=null,drag=null;
  const el=(name,text)=>{const e=document.createElement(name);if(text!==undefined)e.textContent=text;return e;};
  function link(name,url){const a=el('a',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
  function pageView(next,focus=false){
    page=next;
    for(const node of document.querySelectorAll('[data-reading-page]'))node.hidden=node.dataset.readingPage!==page;
    for(const b of $('readTabs').children)b.setAttribute('aria-pressed',String(b.dataset.page===page));
    if(page==='action')$('readingTopics').querySelector('[data-topic="'+damageKey+'"]').click();
    if(focus){const h=document.querySelector('[data-reading-page="'+page+'"] h3');h.tabIndex=-1;h.focus();}
  }
  function fillSlot(key,slot){
    if(!key){$('causeFeedback').textContent='먼저 위에서 옮길 카드를 골라요.';return;}
    if(key!==slot){$('causeFeedback').textContent=glossary[slot][1]+' 다른 카드를 살펴보세요.';return;}
    book.links[slot]=true;selected=null;replay();drawCards();
    $('causeFeedback').textContent=Object.keys(glossary).every(k=>book.links[k])?'세 가지 변화를 연결했어요. 한 가지를 골라 내 생각을 남겨요.':glossary[key][0]+' 카드를 연결했어요.';
    const target=$('causeBank').querySelector('button');(target||$('causeThought')).focus({preventScroll:true});
  }
  function drawCards(){
    const bank=$('causeBank'),slots=$('causeSlots');bank.replaceChildren();slots.replaceChildren();
    for(const key of ['sea','warm','flood','gas','heat']){
      if(book.links[key])continue;
      let handledDrop=false;
      const b=el('button',glossary[key][0]);b.type='button';b.dataset.card=key;b.setAttribute('aria-pressed',String(selected===key));
      b.onclick=()=>{if(handledDrop){handledDrop=false;return;}selected=key;for(const other of bank.children)other.setAttribute('aria-pressed',String(other===b));$('causeFeedback').textContent='이 카드를 놓을 자리를 눌러요.';};
      b.onpointerdown=e=>{if(e.button!==0)return;handledDrop=false;drag={id:e.pointerId,key,x:e.clientX,y:e.clientY};b.setPointerCapture(e.pointerId);};
      b.onpointermove=e=>{if(!drag||drag.id!==e.pointerId||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5&&!drag.ghost)return;
        if(!drag.ghost){drag.ghost=el('span',b.textContent);drag.ghost.className='drag-card';document.body.append(drag.ghost);}
        drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
      };
      b.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;const moved=!!drag.ghost;drag.ghost?.remove();drag=null;
        if(moved){handledDrop=true;const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');if(slot)fillSlot(key,slot.dataset.slot);}
      };
      b.onpointercancel=()=>{drag?.ghost?.remove();drag=null;};bank.append(b);
    }
    if(!bank.childElementCount)bank.append(el('p','모든 카드를 연결했어요. 아래에 내 생각을 써 보세요.'));
    for(const [key,[answer,clue]] of Object.entries(glossary)){
      if(key==='gas'||key==='heat')slots.append(el('h4',key==='gas'?'무엇이 지구를 덥게 할까요?':'높아진 기온에서 갈라지는 세 가지 변화'));
      const row=el('div');row.className='cause-row';row.dataset.kind=key;
      const label=el('span',clue),b=el('button',book.links[key]?answer:'여기에 연결');b.dataset.slot=key;b.disabled=!!book.links[key];b.setAttribute('aria-label',clue+' '+b.textContent);b.onclick=()=>fillSlot(selected,key);
      row.append(label,b);slots.append(row);
    }
  }
  function switches(id,items,current,choose){
    $(id).replaceChildren(...Object.entries(items).map(([key,label])=>{const b=el('button',label);b.setAttribute('aria-pressed',String(key===current));b.onclick=()=>choose(key);return b;}));
  }
  function showDamage(key){
    damageKey=key;switches('damageChoices',hazards,key,showDamage);
    const [place,title,story,question,source,url]=damage[key];
    $('damageStory').replaceChildren(el('small',place),el('h4',title),el('p',story),el('p',question),link(source,url));
    $('impactThought').value=book.damage[key]||'';
  }
  function showGraph(key){
    graphKey=key;switches('graphChoices',{temp:'연평균 기온',days:'폭염일수',sea:'해수면 높이'},key,showGraph);
    const g=graphs[key],chart=$('realChart'),plot=el('div');plot.className='bar-plot';
    for(const [label,val] of g.rows){const row=el('div'),track=el('div'),bar=el('i');
      row.className='bar-row';track.className='bar-track';bar.style.width=(val/g.max*100)+'%';track.append(bar);
      row.append(el('span',label),track,el('b',val.toFixed(1)+' '+g.unit));plot.append(row);
    }
    const foot=el('div');foot.className='chart-sources';foot.append(...g.sources.map(([name,url])=>link(name,url)));
    chart.replaceChildren(el('figcaption',g.title),el('small','가로 막대 눈금 · 0 ~ '+g.max+' '+g.unit),plot,el('p',g.hint),foot);
    $('graphThought').value=book.graph[key]||'';
  }
  let lastBoard,lastLayout,lastSignature;
  function signature(){
    if(lastBoard!==state.board||lastLayout!==state.layoutVersion){
      lastBoard=state.board;lastLayout=state.layoutVersion;
      const plots=Object.entries(lastBoard).filter(([key])=>Number.isInteger(Number(key))).sort(([a],[b])=>Number(a)-Number(b));
      const layout=[lastLayout,plots,[...(lastBoard.walls||[])].sort()];
      if(lastBoard.terrainRaised?.length||lastBoard.valves?.length){
        layout.push([...(lastBoard.terrainRaised||[])].sort((a,b)=>a-b),[...(lastBoard.valves||[])].sort());
      }
      lastSignature=JSON.stringify(layout);
    }
    // Earlier sea trials did not include underground inflow. Keep their recorded
    // evidence in history instead of pairing it with a map using the new rules.
    return state.hazard==='sea'?lastSignature+'|coastal-drains-1':lastSignature;
  }
  function entry(strength=state.severity){return book.trials.find(r=>r.design===signature()&&r.hazard===state.hazard&&r.strength===strength);}
  function draft(){
    let r=entry();
    if(!r){r={design:signature(),hazard:state.hazard,strength:state.severity,prediction:'',reason:''};book.trials.push(r);}
    return r;
  }
  function tested(){return !!entry()?.result;}
  function record(board){
    const r=simulate(board),m=mission(r,missionTarget());
    return {safe:r.totalBuildings-r.atRisk,total:r.totalBuildings,path:r.connected,detail:r.mode==='sea'?summary(r)+' · '+coastEvidence(r):summary(r),limit:m.state==='complete'?'목표 달성':m.state==='incomplete'?'집·일터 등 보충':[r.atRisk?'건물 '+r.atRisk+'곳 보호':'',r.connected?'':'길 잇기'].filter(Boolean).join(' · ')};
  }
  function evidence(r){return '안전한 건물 '+r.safe+'/'+r.total+'곳 · 학교–병원 길 '+(r.path?'이어짐':'끊김')+' · '+r.detail;}
  function makeTable(interactive){
    const table=el('table');table.className='limits';table.append(el('caption','현재 내 설계 · '+hazards[state.hazard]));
    const thead=table.createTHead().insertRow();for(const t of ['세기','안전한 건물','학교–병원 길','남은 과제']){const h=el('th',t);h.scope='col';thead.append(h);}
    const body=table.createTBody();
    for(let s=1;s<=3;s++){
      const trial=entry(s),r=trial?.result,row=body.insertRow(),head=el('th');head.scope='row';
      if(interactive){const b=el('button',levels[s]);b.setAttribute('aria-label',levels[s]+' 세기 선택');b.onclick=()=>{setStrength(s);$('prediction').focus();};head.append(b);}else head.textContent=levels[s];
      row.append(head);
      if(!r){const c=row.insertCell();c.colSpan=3;c.textContent='아직 시험하지 않았어요.';}
      else{row.insertCell().textContent=r.safe+'/'+r.total+'곳';row.insertCell().textContent=r.path?'이어짐':'끊김';row.insertCell().textContent=r.limit;}
    }
    return table;
  }
  function setStrength(n){$('severity').value=n;$('severity').dispatchEvent(new Event('input'));}
  function showTest(){
    const trial=entry(),done=!!trial?.result;
    $('severity').value=state.severity;$('severity').setAttribute('aria-valuetext',timeName(state.severity));$('timeLabel').textContent=timeName(state.severity);
    $('prediction').value=trial?.prediction||'';$('prediction').readOnly=done;
    $('revealed').hidden=!done;$('runTrial').hidden=done;$('trialMessage').textContent=done?'내 예상을 저장했어요. 아래 결과와 비교해요.':'';
    $('reason').value=trial?.reason||'';$('limitTable').replaceChildren(makeTable(true));
    if(state.hazard==='heat')$('limitTable').append(el('small','폭염 모형은 그늘의 유무로 건물과 길을 판정해요. 세기를 바꿔도 결과가 같을 수 있어요.'));
  }
  const planFields={planPeople:'지킬 사람과 장소',planAction:'선택한 대비책과 작동 원리',planClaim:'시험 근거로 내린 결론',planNext:'남은 위험과 다음 설계'};
  function plan(){return book.plans[state.hazard]||(book.plans[state.hazard]={});}
  function recordsForPlan(){
    const papers=el('div');papers.append(makeTable(false));
    for(let n=1;n<=3;n++){const t=entry(n);if(!t?.result)continue;
      const block=el('section');block.className='trial-paper';block.append(el('h4',timeName(n)),el('p','내 예상 · '+t.prediction),el('p','설계 전 · '+evidence(t.before)),el('p','내 설계 · '+evidence(t.result)),el('p','내 설명 · '+(t.reason||'아직 작성하지 않았어요.')));papers.append(block);
    }
    const past=book.trials.filter(t=>t.hazard===state.hazard&&t.design!==signature()&&t.result);
    if(past.length){const list=el('details');list.append(el('summary','이전 설계·모형에서 했던 시험 '+past.length+'개'));
      for(const r of past)list.append(el('p',timeName(r.strength)+' · '+evidence(r.result)+' · 예상 '+r.prediction+' · 설명 '+(r.reason||'미작성')));papers.append(list);}
    return papers;
  }
  function showPlan(){for(const id of Object.keys(planFields))$(id).value=plan()[id]||'';$('planHazard').value=state.hazard;$('planEvidence').replaceChildren(recordsForPlan());}
  function print(){
    const out=$('printSheet');out.replaceChildren(el('h1',(state.title.trim()||'내가 설계한 마을')+' · 기후 대비 계획서'),el('p','대비할 위험 · '+hazards[state.hazard]));
    const add=(label,value)=>{out.append(el('h2',label),el('p',value||'아직 작성하지 않았어요.'));};
    add('지킬 사람과 장소',plan().planPeople);add('선택한 대비책과 작동 원리',plan().planAction);
    out.append(el('h2','내 시험 근거'),recordsForPlan());out.querySelector('details')?.setAttribute('open','');
    add('시험 근거로 내린 결론',plan().planClaim);add('남은 위험과 다음 설계',plan().planNext);
    if(state.note.trim())add('마을 소개',state.note);
    if(book.thought)add('원인을 연결하며 떠올린 생각',book.thought);
    for(const [k,txt] of Object.entries(book.graph))if(txt)add(graphs[k].name+' 관측 그래프에서 읽은 점',txt);
    for(const [k,txt] of Object.entries(book.damage))if(txt)add(hazards[k]+' 피해 사례를 읽은 생각',txt);
    out.append(el('small',$('timeDisclaimer').textContent));document.body.classList.add('printing-plan');window.print();
  }
  function init(){
    book=state.inquiry||(state.inquiry={});for(const k of ['links','damage','graph','plans'])book[k]??={};book.trials??=[];
    for(const t of book.trials){
      if(t.hazard==='sea'&&!t.result&&typeof t.design==='string'&&t.design.endsWith(']'))t.design+='|coastal-drains-1';
    }
    $('readTabs').onclick=e=>{if(e.target.dataset.page)pageView(e.target.dataset.page);};
    for(const b of document.querySelectorAll('[data-next]'))b.onclick=()=>pageView(b.dataset.next,true);
    $('causeThought').value=book.thought||'';$('causeThought').oninput=e=>{book.thought=e.target.value;replay();};
    $('impactThought').oninput=e=>{book.damage[damageKey]=e.target.value;replay();};
    $('graphThought').oninput=e=>{book.graph[graphKey]=e.target.value;replay();};
    $('prediction').oninput=e=>{draft().prediction=e.target.value;replay();};
    $('reason').oninput=e=>{const r=entry();if(r?.result){r.reason=e.target.value;replay();}};
    $('runTrial').onclick=()=>{const t=draft();if(!t.prediction.trim()){$('trialMessage').textContent='예상하는 장소나 이유를 한 가지 남겨 보세요.';$('prediction').focus();return;}
      t.before=record(baseline);t.result=record(state.board);side='after';heightOnly=false;replay();update();$('revealed').querySelector('h3').focus();};
    for(const id of Object.keys(planFields))$(id).oninput=e=>{plan()[id]=e.target.value;replay();};
    $('planHazard').onchange=e=>{state.hazard=e.target.value;replay();setPalette();update();};
    $('printPlan').onclick=print;window.addEventListener('afterprint',()=>document.body.classList.remove('printing-plan'));
    drawCards();showDamage('heat');showGraph('temp');pageView('cause');
  }
  return {init,tested,showTest,showPlan};
})();
