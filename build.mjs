// Rebuilds README.md from the live deal list on aifreecredits.online. Run every day by .github/workflows/update.yml.
import {writeFileSync} from 'node:fs';
const SITE='https://aifreecredits.online';
// Same Worker on its workers.dev address: the domain's Bot Fight Mode blocks GitHub's servers (403). Links still use SITE.
const res=await fetch('https://ai-credit-index.ycghost123.workers.dev/catalog.json',{headers:{'User-Agent':'awesome-free-ai-credits list builder'}});
if(!res.ok)throw new Error('catalog.json returned '+res.status);
const deals=await res.json();
// An outage or a bad response must never wipe the list.
if(!Array.isArray(deals)||deals.length<20)throw new Error('Only '+deals?.length+' deals: refusing to overwrite README.md');

// Site order first; any category added later still gets a section.
const cats=[...new Set(['Free tiers','Startup programs','Student offers','Open source','Research grants','Earn credits','Welcome credits','Limited drops','Community grants',...deals.map(o=>o.category)])];
// Same rule as thin() in the site's src/listings.js: no amount and almost no terms. Left out of the list.
const thin=o=>(o.amountless||!String(o.amount||'').trim()||/unknown|not stated/i.test(o.amount))&&String(o.terms||'').length<80;
// Titles of approved deals can start with emoji, "New deal:" or the provider's own name (as tidy() in the site's web/app.js).
const tidy=(t,p)=>{t=String(t||'').replace(/^[\s\p{Extended_Pictographic}️]+/u,'').replace(/^(new deal|new|deal|free deal)\s*[:!\-–—]\s*/i,'').trim();
  if(t.toLowerCase().startsWith(p.toLowerCase()+' '))t=t.slice(p.length+1);return t.replace(/[\p{Extended_Pictographic}️]/gu,'').replace(/\s+/g,' ').trim()};
const clip=(s,n)=>s.length<=n?s:s.slice(0,n-1).replace(/\s+\S*$/,'')+'…';
const md=s=>String(s).replace(/([\\[\]*_`|<>#])/g,'\\$1');
const renewal=o=>{const c=String(o.cadence||'').trim();return c&&!String(o.amount||'').toLowerCase().includes(c.toLowerCase())?c:''};
const line=o=>{const d=o.expires||o.redeemBy;return '- ['+md(clip(o.provider+' · '+tidy(o.title,o.provider),70))+']('+SITE+'/programs/'+o.id+'/) — '+md(clip(o.amount,110))+(renewal(o)?' ('+md(renewal(o).replace(/^[A-Z](?=[a-z])/,c=>c.toLowerCase()))+')':'')+(d?'. Claim by '+d:'')+'.'};

const list=deals.filter(o=>!thin(o)), byCat=c=>list.filter(o=>o.category===c).sort((a,b)=>(a.provider+a.title).localeCompare(b.provider+b.title));
const anchor=c=>c.toLowerCase().replace(/[^a-z0-9 -]/g,'').replace(/ /g,'-');
const used=cats.filter(c=>byCat(c).length), checked=list.map(o=>o.checked).filter(Boolean).sort().at(-1);
const out='# Awesome free AI credits\n\n'+
  'Free AI credits, free tiers, startup programs, student offers and research grants: **'+list.length+' offers from '+new Set(list.map(o=>o.provider)).size+' companies**. '+
  'Each links to its page on [aifreecredits.online]('+SITE+'/) with what you get, the terms and the official link to claim it.\n\n'+
  'Updated automatically every day from the live list. Last checked '+checked+'.\n\n## Contents\n\n'+
  used.map(c=>'- ['+c+'](#'+anchor(c)+') ('+byCat(c).length+')').join('\n')+'\n\n'+
  used.map(c=>'## '+c+'\n\n'+byCat(c).map(line).join('\n')).join('\n\n')+'\n\n'+
  '## Contributing\n\nKnow a free AI credit offer that is missing or has ended? [Open an issue](../../issues/new) with a link to the provider’s official page.\n';
// Self-check: every listed deal appears exactly once, each linking to its page on the site.
if((out.match(/^- \[.*\]\(https:\/\/aifreecredits\.online\/programs\//gm)||[]).length!==list.length)throw new Error('Deal count mismatch');
writeFileSync('README.md',out);
console.log('README.md: '+list.length+' deals in '+used.length+' categories (left out '+(deals.length-list.length)+' with no amount).');
