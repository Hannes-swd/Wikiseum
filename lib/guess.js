import { parseHTML } from 'linkedom';
import { isBlockedTitle, isBlockedCategory } from '../js/safe.js';

const topics = 'Eiffelturm|Schach|Venedig|Pinguine|Sahara|Mars (Planet)|Kängurus|Leonardo da Vinci|Mount Everest|Regenbogen|Schokolade|Klavier|Pyramiden von Gizeh|Mond|Albert Einstein|Sonne|Island|Taj Mahal|Schmetterlinge|London|Giraffen|Polarlicht|Eisbär|Kolosseum|Tokio|Saturn (Planet)|Dinosaurier|Schwarzes Loch|Berlin|Hamburg|Mona Lisa|Pazifischer Ozean|Nil|Freiheitsstatue|Vulkan|Gitarre|Pinguine|Amazonas|Marie Curie|Eiffelturm|Chinesische Mauer|Wien|Kängurus|Japan|Rom|Fußball|Piano|Paris|Ägypten|Antarktis|Schweiz|New York City|Berlinische Mauer|Olympische Spiele|Ludwig van Beethoven|Pizza|Walhai|Schwerkraft|Sonnenfinsternis|Indien|Australien|Vereinigtes Königreich|Pferde|Zebra|Tennis|Kaffee|Delfine|Europäische Union|Sonnensystem|Spanien|Eishockey|Gold|Känguru|Britisches Museum|Kölner Dom|Niederlande|Vesuv|Wasser|Schnee|Elefanten|Papier|Teleskop|Fahrrad|Österreich|Wolfgang Amadeus Mozart|Erdbeeren|Hund|Hauskatze|Flugzeug|Nordsee|Ostsee|Grönland|Schweden|Portugal|Jupiter (Planet)|Milchstraße|Neuseeland|Schachbrett|Bananen|Panda|Regenwald|Italien'.split('|');
export const pool = [...new Set(topics)];
export const norm = s => s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/ß/g,'ss').replace(/[^\p{L}\d]/gu,'');
const base = s => s.replace(/ \([^()]*\)$/,'');
async function wiki(lang, args) {
  const url = new URL('https://' + lang + '.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({format:'json',formatversion:2,redirects:1,...args});
  const res = await fetch(url,{headers:{'User-Agent':'Wikiseum/1.0 (https://wikiseum.hannes-swd.com)'},signal:AbortSignal.timeout(10000)});
  if (!res.ok) throw Error('wiki');
  return res.json();
}
export async function resolveTopic(seed, lang) {
  if (lang === 'de') return seed;
  const d=await wiki('de',{action:'query',prop:'langlinks',titles:seed,lllang:lang});
  return d.query.pages[0].langlinks?.[0]?.title;
}
export async function loadPage(lang,title) {
  const {parse:q}=await wiki(lang,{action:'parse',page:title,prop:'text|categories',disableeditsection:1,disabletoc:1});
  if (!q || isBlockedTitle(q.title) || q.categories.some(c=>isBlockedCategory(c.category))) throw Error('page');
  const {document}=parseHTML(q.text);
  document.querySelectorAll('script,style,sup,table,figure,.IPA,.reference,.mw-editsection,.noprint,.navbox,.infobox,.metadata,.hatnote,.thumb,.audio,.mw-file-description').forEach(e=>e.remove());
  const sections=[{title:'',paragraphs:[],links:[]}];
  const clean=e=>e.textContent.replace(/\s+/g,' ').trim();
  for(const el of document.querySelectorAll('h2,h3,p')){
    if(el.tagName!=='P'){
      if(/^(Literatur|Weblinks|Einzelnachweise|References|Notes|External links|Siehe auch)$/i.test(clean(el))) break;
      sections.push({title:clean(el),paragraphs:[],links:[]});
      continue;
    }
    const s=sections.at(-1),v=clean(el);
    if(v.length<45 || s.paragraphs.length>=4) continue;
    s.paragraphs.push(v.slice(0,1200));
    for(const a of el.querySelectorAll('a[href^="/wiki/"]')){
      let link;
      try{link=decodeURIComponent(a.getAttribute('href').slice(6).split('#')[0]).replaceAll('_',' ')}catch{continue}
      if(link.length>=3 && link.length<75 && !/[:?]/.test(link) && !isBlockedTitle(link) && !a.closest('.IPA')) s.links.push(link);
    }
    if(sections.filter(s=>s.paragraphs.length).length>10) break;
  }
  return {title:q.title,sections:sections.filter(s=>s.paragraphs.length).slice(0,8)};
}
export function aliases(...titles) {
  const words=titles.flatMap(t=>[t,base(t),base(t).replace(/^(der|die|das|the|le|la|les|el|los|il|de|het) /i,'')]);
  for(const t of [...words]) if(/(Einstein|Beethoven|Mozart|da Vinci|Curie)$/.test(t)) words.push(t.split(' ').at(-1));
  return [...new Set(words.filter(Boolean))];
}
export function puzzlePage(page, answers, root) {
  const hide=[...new Set(answers.flatMap(a=>[a,...a.split(/[ -]/).filter(t=>t.length>=4)]))].sort((a,b)=>b.length-a.length);
  const mask=new RegExp(hide.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'giu');
  const keys=answers.map(norm);
  const reveals=s=>keys.some(k=>norm(s).includes(k));
  const redact=s=>s.normalize('NFC').replace(mask,'▰▰▰').replace(/\([^()]*[\[ʃˈː][^()]*\)/g,'');
  const used=new Set([page.title]);
  const sections=page.sections.map((s,i)=>{
    const links=s.links.filter(l=>{
      if(used.has(l)||reveals(l)||redact(l)!==l||/^\d+$/.test(l))return false;
      used.add(l);return true;
    }).slice(0,i?3:6);
    let paragraphs=s.paragraphs.map(redact).filter(v=>!reveals(v));
    return {title:i?redact(s.title):'',paragraphs,links};
  }).filter((s,i)=>!i||!reveals(s.title));
  if(!sections.length)throw Error('empty');
  return {title:root?'?':page.title,sections};
}
