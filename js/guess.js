import {mask} from './mystery.js';
import {fmtTime} from './game.js';
import { attachSuggest, showPages } from './suggest.js';
import { createModePicker } from './mode-picker.js';
import { t } from './i18n.js';
import {getLang,onLangChange} from './i18n.js';
const $=id=>document.getElementById(id);
const tr=(de,en)=>getLang()==='de'?de:en;
export function createGuess({state,mp,game,travel,showStart,resume,updateLockUi,toast}){
  let session=null,mode='daily',timer,active=false,pending=false,stage='',root=null;
  const dialog=$('guess-box'),menu=$('guess-menu'),picker=$('view-guess').querySelector('.mode-pick');
  const paint=createModePicker(picker);
  let body=menu;
  const closePanel=()=>dialog.classList.add('hidden');
  picker.addEventListener('click',e=>{
    const id=e.target.closest('button')?.dataset.pick;
    if(id&&!pending){mode=id==='duo'?'friends':id;setup()}
  });
  $('view-guess').querySelector('[data-home]').addEventListener('click',reset);
  onLangChange(()=>{if(stage==='setup')setup()});
  const label=()=>{$('guess-teaser').textContent=tr('Erkunde ein unbekanntes Museum und errate den Artikel.','Explore a mystery museum and guess the article.')};
  label();onLangChange(label);
  const help=$('guess-help'), toggle=$('guess-help-toggle');
  function setHelp(open){
    help.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
  }
  function translateHelp(){
    const title=tr('So spielst du','How to play');
    toggle.setAttribute('aria-label',title);
    toggle.title=title;
    help.querySelector('strong').textContent=title;
    help.querySelector('p').textContent=tr(
      'Errate, welchen Wikipedia-Artikel dein Startraum zeigt. Lies die Tafeln und folge den Portalen für weitere Hinweise. Mit „Zum Rätsel“ kommst du zurück. Wähle dort „Raten“, um deinen Tipp abzugeben.',
      'Guess the Wikipedia article in your starting room. Read the exhibits and follow portals for clues. Select “Return to puzzle” to go back, then “Guess” to submit your answer.'
    );
  }
  translateHelp();onLangChange(translateHelp);
  toggle.onclick=()=>setHelp(help.hidden);
  const button=(act,txt,cls='')=>`<button type="button" class="${cls}" data-action="${act}">${txt}</button>`;
  const error=()=>tr('Das hat nicht geklappt. Versuch es erneut.','Please try again.');
  function panel(name,html){
    stage=name;
    const inMenu=name==='setup'||name==='lobby';
    body=inMenu?menu:$('guess-content');
    body.innerHTML=html+'<p class="gw-error" role="status"></p>';
    if(inMenu){
      picker.classList.toggle('hidden',name==='lobby');
      game.showView('guess');
    }else{
      dialog.classList.remove('hidden');
      body.querySelector('input,button')?.focus();
    }
  }
  async function api(action,data={},s=session){
    const headers=action==='board'||(action==='new'&&data.mode==='daily')?await game.runHeaders():{'Content-Type':'application/json'};
    const res=await fetch('/api/guess',{method:'POST',headers,body:JSON.stringify({action,id:s?.id,token:s?.token,...data})});
    if(!res.ok)throw Error(res.status===429?tr('Warte kurz.','Wait a moment.'):res.status===404||res.status===409?tr('Raum nicht gefunden, voll oder schon gestartet.','Room unavailable or already started.'):error());
    return res.json();
  }
  function showBoard(container, rows) {
    container.innerHTML=`<div class="dir-head board-head">${t('boardToday')}</div>
      <table class="board"><thead><tr><th>#</th><th>${t('name')}</th><th>${tr('Versuche','Tries')}</th><th>${t('colTime')}</th></tr></thead><tbody></tbody></table>`;
    const list=container.querySelector('tbody');
    if(!rows.length)list.innerHTML=`<tr class="empty"><td colspan="4">${t('boardEmpty')}</td></tr>`;
    const tip=document.createElement('p');
    tip.className='acc-note';
    tip.textContent=tr('Deine erste Lösung zählt. Weniger Versuche gewinnen, bei Gleichstand die schnellere Zeit.','Your first solve counts. Fewest guesses wins, then fastest time.');
    container.append(tip);
    rows.forEach((entry,index)=>{
      const row=document.createElement('tr');
      if(entry.me)row.className='me';
      for(const value of [index+1,entry.name,entry.tries,fmtTime(entry.ms)]){
        const cell=document.createElement('td');
        cell.textContent=value;
        row.append(cell);
      }
      list.append(row);
    });
  }
  function setup(){
    const daily=mode==='daily',friends=mode==='friends';
    paint(daily?0:friends?2:1, daily?tr('Tagesrätsel','Daily puzzle'):t(friends?'duo':'solo'),
      daily?tr('jeden Tag ein neuer Artikel','a new article every day'):friends?t('pickDuo'):tr('zufälliger Artikel','random article'));
    const date=new Intl.DateTimeFormat(getLang(),{weekday:'long',day:'numeric',month:'long',timeZone:'Europe/Berlin'}).format(new Date());
    const hint=daily?date+tr(' · Alle erraten heute denselben Artikel.',' · Everyone guesses the same article today.'):friends?tr('Erstellt einen Raum und teilt den Code. Wer errät den Artikel zuerst?','Share a room code and see who guesses first.'):tr('Erkunde den unbekannten Artikel in deinem eigenen Tempo.','Explore a mystery article at your own pace.');
    panel('setup',`<p class="mode-sub">${hint}</p>
      ${button('new',friends?tr('Raum erstellen','Create room'):tr('Starten','Start'),'resume')}
      ${friends?'<div class="or"><span>'+t('or')+'</span></div><form class="search-row code-row" data-action="join"><input id="gw-code-input" aria-label="Code" placeholder="Code" maxlength="6" required pattern="[a-zA-Z0-9]{6}" autocomplete="off">'+button('join',t('join'))+'</form>':''}
      ${daily?'<div class="guess-ranking"></div>':''}`);
    if(daily){
      const target=menu.querySelector('.guess-ranking');
      target.textContent=t('checking');
      api('board',{lang:getLang()}).then(data=>showBoard(target,data.board))
        .catch(()=>{target.textContent=error()});
    }
  }
  $('mode-guess').onclick=()=>{if(game.inRoom())return toast(tr('Verlasse zuerst den Wettlauf-Raum.','Leave the race room first.'));setup()};
  function reset(){
    setHelp(false);
    clearInterval(timer);
    if(session?.mode==='friends'&&stage!=='won')api('leave').catch(()=>{});
    session=null;active=false;root=null;stage='';
    closePanel();state.skipPause=false;
    $('guess-bar').classList.add('hidden');
    $('guess-pause').classList.add('hidden');
    $('btn-wiki').classList.remove('hidden');
  }
  function start(){
    if(active||!session)return;
    active=true;closePanel();stage='playing';
    state.lang=session.lang;state.history=[];
    travel('?',{push:false});
  }
  function players(list){
    const ul=$('guess-list');
    if(ul)ul.replaceChildren(...list.sort((a,b)=>(a.ms||Infinity)-(b.ms||Infinity)).map(p=>{
      const li=document.createElement('li');
      li.textContent=(p.host?'★ ':'')+p.name+(p.done?' · '+(p.ms/1000).toFixed(1)+' s':'');
      return li;
    }));
    if($('gw-count'))$('gw-count').textContent=list.length+' / 20';
    if($('gw-start'))$('gw-start').disabled=list.length<2;
    $('guess-score').textContent=tr('Gelöst ','Solved ')+list.filter(p=>p.done).length+'/'+list.length;
  }
  let polling=false;
  async function poll(){
    if(polling||!session)return;
    const current=session;polling=true;
    try{
      const data=await api('status');
      if(current!==session)return;
      players(data.players);
      if(!data.started&&!data.hostPresent)body.querySelector('.gw-error').textContent=tr('Gastgeber hat den Raum verlassen.','The host has left.');
      if(data.started&&!active)start();
    }catch{if(session===current&&stage==='lobby')body.querySelector('.gw-error').textContent=error()}
    finally{polling=false}
  }
  function lobby(){
    setHelp(false);
    panel('lobby',`<p>${tr('Raumcode','Room code')}</p><h2 class="gw-code route-show"></h2><p>${tr('Spieler','Players')} <b id="gw-count"></b></p><ul id="guess-list"></ul>
    ${session.host?'<button id="gw-start" class="resume" data-action="start" disabled>'+tr('Gemeinsam starten','Start together')+'</button>':'<p>'+tr('Warte auf den Start …','Waiting for host …')+'</p>'}
    ${button('close',tr('Raum verlassen','Leave room'),'link-btn')}`);
    body.querySelector('.gw-code').textContent=session.id;
    poll();timer=setInterval(poll,1800);
  }
  function arrived(){
    const title=state.article.title==='?'?tr('Raten','Guess'):tr('Zum Rätsel','Return to puzzle');
    $('guess-action').textContent=title+(matchMedia('(pointer:coarse)').matches?'':' · G');
    $('guess-pause').textContent=title;
    $('guess-bar').classList.remove('hidden');
    $('guess-pause').classList.remove('hidden');
    $('btn-wiki').classList.add('hidden');
    if(session.mode!=='friends')$('guess-score').textContent='';
    state.skipPause=!state.locked&&!matchMedia('(pointer:coarse)').matches;
  }
  async function page(title){
    const s=session;
    const data=title==='?'&&root?root:await api('page',{title});
    if(s!==session)throw Error('expired');
    if(data.title==='?')root=data;
    const sections=data.sections.map((v,i)=>({...v,level:i?2:1,title:v.title||(i?'Hinweis '+i:(data.title==='?'?mask:data.title)),images:[],facts:[],parent:null}));
    for(const section of sections.slice(1))section.parent=sections[0];
    return {puzzle:true,title:data.title,displayTitle:data.title==='?'?sections[0].title:data.title,lang:s.lang,sections};
  }
  function action(){
    if(!active||state.busy||!dialog.classList.contains('hidden')||!$('detail').classList.contains('hidden')||!$('bigmap').classList.contains('hidden'))return;
    if(state.article.title!=='?'){
      state.history=[];state.paused=false;state.skipPause=true;updateLockUi();travel('?',{push:false});return;
    }
    state.keys={};state.skipPause=true;document.exitPointerLock?.();updateLockUi();
    const hint=tr('Dein Tipp','Your guess');
    panel('answer',`<div class="pause-kicker">Guess the Wiki</div><h2 class="mode-title">${tr('Welcher Artikel ist das?','Which article is this?')}</h2><form class="search-row" data-action="guess"><input required maxlength="120" autocomplete="off" placeholder="${hint}" aria-label="${hint}"><button>${tr('Prüfen','Check')}</button></form><ul class="sug-list"></ul><div class="picked" aria-live="polite"></div>${button('resume',tr('Weiter erkunden','Keep exploring'),'link-btn')}${button('quit',session.mode==='solo'?tr('Aufgeben und Lösung anzeigen','Give up and reveal answer'):tr('Runde beenden','End round'),'link-btn')}`);
    const input=body.querySelector('input');
    const card=body.querySelector('.picked');
    const lang=session.lang;
    attachSuggest(input,{
      list:body.querySelector('.sug-list'),
      getLang:()=>lang,
      onPick:page=>{showPages(card,[page],lang)}
    });
    input.addEventListener('input',()=>{card.replaceChildren()});
  }
  $('guess-action').onclick=$('guess-pause').onclick=action;
  function canGiveUp(){
    return active && session?.mode==='solo' && (stage==='playing'||stage==='answer');
  }
  async function giveUp(){
    if(pending)return;
    const round=session;
    pending=true;
    state.keys={};state.paused=false;state.skipPause=true;updateLockUi();
    panel('revealing',`<p>${tr('Lösung wird geladen …','Loading answer …')}</p>`);
    try{
      const data=await api('giveUp',{},round);
      if(session!==round)return;
      panel('revealed',`<div class="pause-kicker">Guess the Wiki</div>
        <p class="mode-sub">${tr('Gesucht war','The answer was')}</p>
        <h2 class="mode-title"></h2>
        <a target="_blank" rel="noopener">Wikipedia ↗</a>
        ${button('again',tr('Neues Rätsel','New puzzle'),'resume')}
        ${button('home',tr('Hauptmenü','Main menu'),'link-btn')}`);
      body.querySelector('h2').textContent=data.answer;
      body.querySelector('a').href='https://'+round.lang+'.wikipedia.org/wiki/'+encodeURIComponent(data.answer);
    }catch{
      if(session===round)panel('revealError',`<p>${tr('Die Lösung konnte nicht geladen werden.','Could not load the answer.')}</p>
        ${button('retry',tr('Erneut versuchen','Retry'),'resume')}
        ${button('home',tr('Hauptmenü','Main menu'),'link-btn')}`);
    }finally{pending=false}
  }
  async function handle(key){
    if(pending)return;
    if(['solo','daily','friends'].includes(key)){mode=key;setup();return}
    if(key==='close'){reset();setup();return}
    if(key==='resume'){closePanel();stage='playing';resume();return}
    if((key==='quit'&&canGiveUp())||key==='retry')return giveUp();
    if(key==='home'||(key==='quit'&&['revealed','revealError'].includes(stage))){showStart();game.showView('home');return}
    if(key==='again'&&stage==='revealed'){showStart();mode='solo';setup();return handle('new')}
    if(key==='quit'||key==='again'){showStart();setup();return}
    const input=body.querySelector('input');
    if((key==='guess'||key==='join')&&(!input.reportValidity()||!input.value.trim()))return;
    pending=true;
    const status=body.querySelector('.gw-error');
    status.textContent=['new','join'].includes(key)?tr('Museum wird vorbereitet …','Preparing museum …'):'…';
    try{
      if(key==='new'||key==='join'){
        let previous;
        try { previous = sessionStorage.getItem('wikiseum:lastPuzzle'); } catch {}
        const created=await api(key,{lang:getLang(),mode,name:mp.me.name,id:input?.value,previous});
        if (created.mode !== 'daily') {
          try { sessionStorage.setItem('wikiseum:lastPuzzle', created.id); } catch {}
        }
        if(stage!=='setup'||$('view-guess').classList.contains('hidden')){api('leave',{},created).catch(()=>{});return}
        session=created;
        if(session.mode==='friends')lobby();else start();
      }else if(key==='start'){await api('start');start()}
      else if(key==='guess'){
        const data=await api('guess',{value:input.value});
        if(!data.correct){status.textContent=tr('Noch nicht richtig. Versuch es erneut!','Not quite. Try again!');input.select();return}
        panel('won',`<p>${tr('Richtig!','Correct!')}</p><h2></h2><p>${(data.ms/1000).toFixed(1)} s · ${tr('Versuche','Attempts')}: ${data.tries}</p>
          <a target="_blank" rel="noopener">Wikipedia ↗</a>
          ${data.board?'<div class="guess-ranking"></div>':''}
          ${session.mode==='friends'?'<ul id="guess-list"></ul>':''}
          ${session.mode==='solo'?button('again',tr('Neues Rätsel','New puzzle'),'resume'):''}${button('quit',tr('Hauptmenü','Main menu'),'link-btn')}`);
        if(data.board)showBoard(body.querySelector('.guess-ranking'),data.board);
        body.querySelector('h2').textContent=data.answer;
        body.querySelector('a').href='https://'+session.lang+'.wikipedia.org/wiki/'+encodeURIComponent(data.answer);
        if(session.mode==='friends')poll();
      }
    }catch(e){status.textContent=e.message||error()}
    finally{pending=false}
  }
  for(const area of [menu,dialog]){
    area.addEventListener('click',e=>{const btn=e.target.closest('button[data-action]');if(btn)handle(btn.dataset.action)});
    area.addEventListener('submit',e=>{e.preventDefault();handle(e.target.dataset.action)});
  }
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();handle(stage==='answer'?'resume':'quit')}});
  return {get active(){return active},page,reset,arrived,action,canGiveUp,giveUp,get modal(){return !dialog.classList.contains('hidden')}};
}
