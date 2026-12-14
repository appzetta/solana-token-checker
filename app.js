const $=id=>document.getElementById(id);
const usd=(v,d=0)=>v==null?'n/a':(Number(v)>0&&Number(v)<0.01)?'$'+Number(v).toPrecision(4):'$'+Number(v).toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d});
const num=(v,d=0)=>Number(v).toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d});
const kv=(el,rows)=>el.innerHTML=rows.map(([k,v])=>`<span>${k}</span><b>${v}</b>`).join('');
async function gt(path){const r=await fetch('/api/gt?path='+encodeURIComponent(path));return {status:r.headers.get('x-upstream-status'),j:await r.json()};}
async function rpc(method,params){const r=await fetch('/api/rpc',{method:'POST',body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});return {status:r.headers.get('x-upstream-status'),j:await r.json()};}
const GT='https://api.geckoterminal.com/api/v2';
async function check(){
 const m=$('mint').value.trim(); if(!m)return; $('status').textContent='Checking '+m+' ...';
 for(const id of ['tok','sec','sol'])$(id).innerHTML='';$('pools').innerHTML='';
 const pT=`/networks/solana/tokens/${m}`, pI=pT+'/info', pP=pT+'/pools?page=1&include=dex';
 const [t,i,p]=await Promise.all([gt(pT),gt(pI),gt(pP)]);
 $('api_tok').textContent=`GET ${GT}${pT}  [HTTP ${t.status}]`;
 $('api_sec').textContent=`GET ${GT}${pI}  [HTTP ${i.status}]`;
 $('api_pools').textContent=`GET ${GT}${pP}  [HTTP ${p.status}]`;
 const a=t.j.data&&t.j.data.attributes;
 if(a) kv($('tok'),[['Name',`${a.name} (${a.symbol})`],['Price',usd(a.price_usd,4)],['24h volume (all pools)',usd(a.volume_usd.h24)],
  ['Liquidity (top pools)',usd(a.total_reserve_in_usd)],['Market cap',usd(a.market_cap_usd)],['FDV',usd(a.fdv_usd)],['Total supply',num(a.normalized_total_supply)]]);
 else $('tok').innerHTML=`<span class="err">No token data (HTTP ${t.status})</span>`;
 const b=i.j.data&&i.j.data.attributes; let gtMint=null,gtFreeze=null;
 if(b){gtMint=b.mint_authority;gtFreeze=b.freeze_authority;const h=b.holders||{},d=h.distribution_percentage||{};
  kv($('sec'),[['GT Score',b.gt_score==null?'n/a':num(b.gt_score,1)+' / 100'],['Mint authority',b.mint_authority??'n/a'],['Freeze authority',b.freeze_authority??'n/a'],
   ['Honeypot check',b.is_honeypot??'n/a'],['Holders',h.count?num(h.count):'n/a'],['Top 10 holders own',d.top_10?num(d.top_10,2)+'%':'n/a'],
   ['Holders 11 to 20',d['11_20']?num(d['11_20'],2)+'%':'n/a'],['Holder data updated',h.last_updated?h.last_updated.replace('T',' ').replace('Z',' GMT'):'n/a']]);}
 else $('sec').innerHTML=`<span class="err">No info (HTTP ${i.status})</span>`;
 const dex={};(p.j.included||[]).forEach(x=>dex[x.id]=x.attributes.name);
 const rows=(p.j.data||[]).sort((x,y)=>y.attributes.reserve_in_usd-x.attributes.reserve_in_usd).slice(0,6);
 $('pools').innerHTML='<tr><th>Pool</th><th>DEX</th><th>Liquidity</th><th>24h volume</th><th>24h change</th><th>Price</th></tr>'+rows.map(r=>{const x=r.attributes;
  return `<tr><td>${x.name}</td><td>${dex[r.relationships.dex.data.id]||r.relationships.dex.data.id}</td><td>${usd(x.reserve_in_usd)}</td><td>${usd(x.volume_usd.h24)}</td><td>${num(x.price_change_percentage.h24,2)}%</td><td>${usd(x.base_token_price_usd,4)}</td></tr>`}).join('');
 // Solana side
 const acc=await rpc('getAccountInfo',[m,{encoding:'jsonParsed'}]);
 const lg=await rpc('getTokenLargestAccounts',[m]);
 const info=acc.j.result&&acc.j.result.value&&acc.j.result.value.data.parsed.info; const rows2=[];
 if(info){const sup=Number(info.supply)/10**info.decimals;
  rows2.push(['Onchain supply',num(sup)],['Mint authority (chain)',info.mintAuthority||'none'],['Freeze authority (chain)',info.freezeAuthority||'none'],
   ['Matches CoinGecko?',((!info.mintAuthority)===(gtMint==='no')&&(!info.freezeAuthority)===(gtFreeze==='no'))?'<span class="ok">yes, both authorities agree</span>':'<span class="err">no, check this</span>']);
  if(lg.j.result){const v=lg.j.result.value,top=v.reduce((s,x)=>s+Number(x.uiAmount),0);
   rows2.push(['Largest account',num(v[0].uiAmount)+' ('+num(100*v[0].uiAmount/sup,2)+'%)'],[`Top ${v.length} accounts`,num(100*top/sup,2)+'% of supply']);}
  else rows2.push(['Largest accounts',`<span class="err">public RPC refused: ${lg.j.error?lg.j.error.message:'HTTP '+lg.status}</span>`]);}
 else rows2.push(['Mint account',`<span class="err">not found (HTTP ${acc.status})</span>`]);
 kv($('sol'),rows2);
 $('api_sol').textContent=`POST https://api.mainnet-beta.solana.com  getAccountInfo [HTTP ${acc.status}]  getTokenLargestAccounts [HTTP ${lg.status}]`;
 $('status').textContent='Checked at '+new Date().toISOString().slice(0,19).replace('T',' ')+' GMT';
}
$('go').onclick=check; $('jup').onclick=()=>{$('mint').value='JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN';check()};
$('bonk').onclick=()=>{$('mint').value='DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';check()};
$('showapi').onchange=e=>document.body.classList.toggle('showapi',e.target.checked);
