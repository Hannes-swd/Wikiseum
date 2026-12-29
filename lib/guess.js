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
  const alternateNames=[];
  const clean=e=>e.textContent.replace(/\s+/g,' ').trim();
  for(const el of document.querySelectorAll('h2,h3,p')){
    if(el.tagName!=='P'){
      if(/^(Literatur|Weblinks|Einzelnachweise|References|Notes|External links|Siehe auch)$/i.test(clean(el))) break;
      sections.push({title:clean(el),paragraphs:[],links:[]});
      continue;
    }
    const s=sections.at(-1),v=clean(el);
    if(v.length<45 || s.paragraphs.length>=4) continue;
    if(s===sections[0] && !s.paragraphs.length){
      for(const node of el.querySelectorAll('b,strong')){
        const name=clean(node);
        if(name.length>=3 && name.length<=70 && /\p{L}/u.test(name))alternateNames.push(name);
        if(alternateNames.length>=10)break;
      }
    }
    s.paragraphs.push(v.slice(0,1200));
    for(const a of el.querySelectorAll('a[href^="/wiki/"]')){
      let link;
      try{link=decodeURIComponent(a.getAttribute('href').slice(6).split('#')[0]).replaceAll('_',' ')}catch{continue}
      if(link.length>=3 && link.length<75 && !/[:?]/.test(link) && !isBlockedTitle(link) && !a.closest('.IPA')) s.links.push(link);
    }
    if(sections.filter(s=>s.paragraphs.length).length>10) break;
  }
  return {title:q.title,alternateNames,sections:sections.filter(s=>s.paragraphs.length).slice(0,8)};
}
export function aliases(...titles) {
  const words=titles.flatMap(t=>[t,base(t),base(t).replace(/^(der|die|das|the|le|la|les|el|los|il|de|het) /i,'')]);
  for(const t of [...words]) if(/(Einstein|Beethoven|Mozart|da Vinci|Curie)$/.test(t)) words.push(t.split(' ').at(-1));
  return [...new Set(words.filter(Boolean))];
}
// Extra spellings are spoilers, not additional accepted guesses.
const variants = [
  ['Niederlande','Nederland','Nederlân','Holland','Netherlands','Dutch','Pays-Bas','Países Bajos','Paesi Bassi','Olanda','niederländ','niederlaend','néerland','holand','olandese'],
  ['Österreich','Austria','Autriche','Oostenrijk','österreich','austrian'],
  ['Schweiz','Switzerland','Swiss','Suisse','Svizzera','Zwitserland','Suiza'],
  ['Vereinigtes Königreich','United Kingdom','Großbritannien','Great Britain','British','britisch','Royaume-Uni'],
  ['Ägypten','Egypt','Égypte','Egypte','Egitto','Egipto','ägypt'],
  ['Spanien','España','Spain','Espagne','Spanje','Spagna','spanisch','spanish','español'],
  ['Italien','Italy','Italia','Italië','Italie','italian'],
  ['Japan','Nippon','Nihon','Japon','Giappone'],
  ['Indien','India','Bharat','Inde','indisch'],
  ['Wien','Vienna','Vienne','Viena','Wenen'],
  ['Rom','Roma','Rome','römisch'],
  ['Venedig','Venezia','Venice','Venise','Venetië','Venecia']
];

export function puzzlePage(page, answers, root, names = root ? page.alternateNames || [] : []) {
  const keys=answers.map(norm);
  const extra=[...names,...variants.filter(group=>group.some(v=>keys.includes(norm(v)))).flat()];
  const stems=new Set([...answers,...extra].map(norm).filter(v=>v.length>=5));
  for(const key of keys){
    const stem=key.replace(/(?:ien|en|e|s)$/u,'');
    if(stem.length>=5)stems.add(stem);
  }
  const hideWord=word=>{
    const key=norm(word);
    for(const stem of stems)if(key.includes(stem))return '▰▰▰';
    return word;
  };
  const hide=[...new Set([...extra,...answers.flatMap(a=>[a,...a.split(/[ -]/).filter(t=>t.length>=4)])])].sort((a,b)=>b.length-a.length);
  const mask=new RegExp(hide.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'giu');
  const reveals=s=>keys.some(k=>norm(s).includes(k));
  const redact=s=>s.normalize('NFC').replace(/[\p{L}\p{M}]+/gu,hideWord).replace(mask,'▰▰▰').replace(/\([^()]*[\[ʃˈː][^()]*\)/g,'');
  const used=new Set([page.title]);
  const sections=page.sections.map((s,i)=>{
    const links=s.links.filter(l=>{
      if(used.has(l)||reveals(l)||redact(l)!==l||/^\d+$/.test(l))return false;
      used.add(l);return true;
    }).slice(0,i?3:6);
    const paragraphs=s.paragraphs.map((text,j)=>{
      // Lead parentheses often contain translations, pronunciations and nicknames.
      if(root && !i && !j) text=text.replace(/^([^().]{1,100}?)\s*\((?:[^()]|\([^()]*\))*\)/u,'$1');
      return redact(text);
    }).filter(v=>!reveals(v));
    return {title:i?redact(s.title):'',paragraphs,links};
  }).filter((s,i)=>!i||!reveals(s.title));
  if(!sections.length)throw Error('empty');
  return {title:root?'?':page.title,sections};
}
