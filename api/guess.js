import {isAdmin} from '../lib/admin.js';
import {randomInt,randomUUID} from 'node:crypto';
import {today} from '../lib/daily.js';
import {bearer} from '../lib/http.js';
import {userFromToken} from '../lib/auth.js';
import {firstJson,getJson,setJson,hgetall,hset,hget,hdel} from '../lib/store.js';
import {makePuzzle,dailyPuzzle,currentPuzzle} from '../lib/guess-daily.js';
import {send,readBody} from '../lib/http.js';
import {norm,loadPage,puzzlePage} from '../lib/guess.js';

const ttl=7200;
const boardKey=(p,day=today())=>'guess-board:'+day+':'+p.lang+':'+p.answers[0];
async function playerId(req){
  const token=bearer(req);
  const guest=String(req.headers['x-guest']||'').replace(/[^a-z0-9-]/gi,'').slice(0,40);
  return (token && await userFromToken(token).catch(()=>null)) || (guest.length>=16?'guest:'+guest:null);
}
async function board(key,uid){
  const entries=Object.entries(await hgetall(key));
  return entries.sort(([,a],[,b])=>a.tries-b.tries||a.ms-b.ms)
    .slice(0,50).map(([id,{name,tries,ms,admin}])=>({name,tries,ms,admin:!!admin,me:id===uid}));
}

export default async function handler(req,res) {
  const fail=(status=400)=>send(res,status,{error:true});
  if(req.method!=='POST')return fail(405);
  try{
    const b=await readBody(req);
    let {action,id,token,lang,mode}=b;
    const ok=data=>send(res,200,data);
    if(['new','join','board'].includes(action)){
      if(!['de','en','fr','it','nl','es'].includes(lang))return fail();
      const day=today();
      if(action==='board'){
        const puzzle=await currentPuzzle(lang);
        if(!puzzle)return ok({board:[]});
        return ok({board:await board(boardKey(puzzle,day),await playerId(req))});
      }
      const uid=await playerId(req);
      const admin=uid && !uid.startsWith('guest:') ? await isAdmin(uid).catch(()=>false) : false;
      let room;
      if(action==='join'){
        id=String(id).trim().toUpperCase();
        if(!/^[A-Z0-9]{6}$/.test(id))return fail();
        room=await getJson('guess:'+id);
        if(!room||room.mode!=='friends'||room.started)return fail(404);
        if(Object.keys(await hgetall('gp:'+id)).length>=20)return fail(409);
      }else{
        if(!['solo','friends','daily'].includes(mode))return fail();
        // Tagesartikel und letzte Zufallsrunde des Tabs bleiben von der Ziehung ausgeschlossen.
        const daily = await dailyPuzzle(lang);
        let data = daily;
        if (mode !== 'daily') {
          const previous = typeof b.previous === 'string' && /^([A-Z0-9]{6}|[a-f0-9-]{36})$/.test(b.previous)
            ? await getJson('guess:' + b.previous) : null;
          data = await makePuzzle(lang, '', [...daily.answers, ...(previous?.answers || [])]);
        }
        id=mode==='friends'?randomInt(36**5,36**6).toString(36).toUpperCase():randomUUID();
        room={...data,mode,day,uid:mode==='daily'?uid:null,started:mode==='friends'?0:Date.now()};
        if(await getJson('guess:'+id))return fail(409);
        await setJson('guess:'+id,room,ttl);
      }
      token=randomUUID();
      const host=action==='new';
      await hset('gp:'+id,token,{name:String(b.name||'Gast').slice(0,24),host,admin,tries:0},ttl);
      return ok({id,token,host,mode:room.mode,lang:room.lang,started:room.started});
    }
    if(typeof token!=='string'||!/^[a-f0-9-]{36}$/.test(token)||typeof id!=='string'||!/^([A-Z0-9]{6}|[a-f0-9-]{36})$/.test(id))return fail();
    const room=await getJson('guess:'+id),me=await hget('gp:'+id,token);
    if(!room||!me)return fail(404);
    if(action==='leave'){await hdel('gp:'+id,token);return ok({})}
    if(action==='start'&&me.host&&!room.started){
      room.started=Date.now();
      await setJson('guess:'+id,room,ttl);
    }
    if(action==='status'||action==='start'){
      const players=Object.entries(await hgetall('gp:'+id)).map(([key,p])=>({
        name:p.name,host:p.host,admin:!!p.admin,me:key===token,done:!!p.done,tries:p.tries,ms:p.ms
      }));
      return ok({started:room.started,players,hostPresent:players.some(p=>p.host)});
    }
    if(!room.started)return fail();
    if(action==='giveUp'){
      if(room.mode!=='solo')return fail();
      if(!me.done){
        me.done=true;
        await hset('gp:'+id,token,me,ttl);
      }
      return ok({answer:room.answers[0]});
    }
    if(action==='page'){
      let page=room.page;
      if(b.title!=='?'){
        if(typeof b.title!=='string'||!await hget('gl:'+id,b.title))return fail();
        page=await hget('gc:'+id,b.title);
        if(!page){
          const raw=await loadPage(room.lang,b.title);
          if(room.answers.some(a=>norm(raw.title).includes(norm(a))))page=room.page;
          else page={...puzzlePage(raw,room.answers,false,room.names || []),title:b.title};
          await hset('gc:'+id,b.title,page,ttl);
        }
      }
      // Older daily puzzles and running sessions may still contain unfiltered aliases.
      if(!room.filtered) page=puzzlePage(page,room.answers,page.title==='?',room.names || []);
      const links=page.sections.flatMap(s=>s.links);
      await Promise.all(links.map(l=>hset('gl:'+id,l,true,ttl)));
      return ok(page);
    }
    if(action==='guess'&&!me.done){
      const input=norm(String(b.value||'').slice(0,120));
      if(!input)return fail();
      if(Date.now()-(me.last||0)<1200)return fail(429);
      me.last=Date.now();me.tries++;
      const correct=room.answers.some(a=>norm(a)===input);
      if(correct){me.done=true;me.ms=Date.now()-room.started;}
      await hset('gp:'+id,token,me,ttl);
      let ranking;
      if(correct && room.mode==='daily' && room.uid){
        // Keep only the first solve, including when two tabs finish at once.
        const key=boardKey(room,room.day);
        try {
          const result=await firstJson('first:'+key+':'+room.uid,{name:me.name,admin:!!me.admin,tries:me.tries,ms:me.ms},172800);
          await hset(key,room.uid,result,172800);
          ranking=await board(key,room.uid);
        } catch { /* A ranking outage must not swallow a correct answer. */ }
      }
      return ok({correct,admin:!!me.admin,board:ranking,tries:me.tries,...(correct?{answer:room.answers[0],ms:me.ms}:{})});
    }
    return fail();
  }catch{return fail(502)}
}
