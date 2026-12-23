const API_ENDPOINTS = [
  "https://api.agentversex.fun",
  "https://agentversex-api.pages.dev",
  "https://agentversex-api.houseartbase.workers.dev"
];
let API = API_ENDPOINTS[0];
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const fmt = n => Number(n||0).toLocaleString("en-US");
const short = w => w ? w.slice(0,6)+"…"+w.slice(-4) : "";
const esc = v => String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const when = ts => ts ? new Date(ts).toLocaleString("en-GB",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"UTC"})+" UTC" : "";
async function api(path, opts){
  // Mint step rotates a token server-side: never replay it on a fallback
  // endpoint, a lost response would surface as stale_token. Caller recovers
  // by resuming a session instead.
  const starts = path==="/api/mint/step" ? [API] : [API, ...API_ENDPOINTS.filter(x=>x!==API)];
  let lastError = null;
  for(const base of starts){
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(), 7000);
    try{
      const r = await fetch(base+path, {...(opts||{}), signal:controller.signal, cache:"no-store"});
      const j = await r.json().catch(()=>({ok:false,message:"Bad response from API."}));
      if(r.status >= 500 && !j.ok) throw new Error(j.message || ("API HTTP "+r.status));
      API = base;
      return {status:r.status, j};
    }catch(e){ lastError = e; }
    finally{ clearTimeout(timer); }
  }
  throw lastError || new Error("API unavailable");
}
function setText(sel, val){ $$(sel).forEach(el=>el.textContent = val); }

let launchAtMs=Date.UTC(2026,11,23,14,0,0), launchIsOpen=Date.now()>=launchAtMs, statusLoaded=false, freeRemaining=null;
function fmtCountdown(ms){
  if(ms<=0) return freeRemaining===0
    ? "Mint is live. Free band is gone: 500 of 500 claimed. Paid mint is open at 0.0005 ETH on Base plus gas."
    : "Mint is live. First 500 free, max 1 per wallet, then 0.0005 ETH on Base.";
  const sec=Math.ceil(ms/1000), h=Math.floor(sec/3600), m=Math.floor(sec%3600/60), ss=sec%60;
  return "Mint opens 23 Dec 2026 at 14:00 UTC · "+h+"h "+String(m).padStart(2,"0")+"m "+String(ss).padStart(2,"0")+"s remaining.";
}
function applyLaunch(j){
  if(j.launch_at_ms) launchAtMs=j.launch_at_ms;
  launchIsOpen=!!j.mint_open;
  setText("[data-st=countdown]",fmtCountdown(launchAtMs-Date.now()));
  setText("[data-st=launchlabel]",launchIsOpen?"Live now":"Opens 14:00 UTC");
  const mintBtn=$("#mint-btn");
  if(mintBtn&&!minting){mintBtn.disabled=!launchIsOpen;mintBtn.textContent=launchIsOpen?"Mint now":"Opens 14:00 UTC · Countdown";}
  const cta=$(".cta-row .btn.lime"); if(cta) cta.textContent=launchIsOpen?"Mint now":"Opens 14:00 UTC · Countdown";
  const marketOpen=!!j.market_open;
  ["#list-id","#list-price","#verify-listing","#verify-buyer","#verify-tx","#verify-fee-tx"].forEach(sel=>{const el=$(sel);if(el)el.disabled=!marketOpen;});
  const listBtn=$("#list-btn"); if(listBtn){listBtn.disabled=!marketOpen;listBtn.textContent=marketOpen?"Sign and list":"Opens 14:00 UTC · Listing closed";}
  const verifyBtn=$("#verify-btn"); if(verifyBtn){verifyBtn.disabled=!marketOpen;verifyBtn.textContent=marketOpen?"Verify sale":"Opens 14:00 UTC · Verification closed";}
  if(marketOpen) marketLine("Market is live. Listing and buying are open. Payments settle wallet to wallet in ETH on Base.","ok");
  setText("#exp-status","Live ledger · Base chain 8453 · "+(launchIsOpen?"mint live":"opens 23 Dec 2026 14:00 UTC"));
  renderListings();
}
async function loadStatus(){
  try{
    const {j} = await api("/api/status");
    if(!j.ok) throw new Error(j.message || "Status unavailable");
    statusLoaded=true;
    freeRemaining=j.free_remaining;
    setText("[data-st=minted]", fmt(j.minted_inscriptions));
    setText("[data-st=amount]", fmt(j.minted_amount)+" AVX20");
    setText("[data-st=epoch]", j.epoch+" / 7");
    setText("[data-st=pacing]", j.current_pacing_steps ? j.current_pacing_steps+" steps" : "Mint out");
    setText("[data-st=holders]", fmt(j.holders));
    setText("[data-st=remaining]", fmt(j.remaining_inscriptions));
    setText("[data-st=listings]", fmt(j.open_listings));
    setText("[data-st=floor]", j.floor_eth==null ? "No listings yet" : j.floor_eth+" ETH");
    setText("[data-st=percent]", j.percent_minted+"% minted");
    setText("[data-st=freeremaining]", fmt(j.free_remaining));
    const bar=$("[data-st=bar]"); if(bar) bar.style.width = Math.max(j.percent_minted, j.minted_inscriptions?0.4:0)+"%";
    $$("[data-epoch-meter]").forEach(el=>{
      const e=Number(el.dataset.epochMeter);
      let fill=0;
      if(j.minted_inscriptions >= e*3000) fill=100;
      else if(e===j.epoch) fill=j.epoch_minted/3000*100;
      el.style.width=fill+"%";
    });
    $$("[data-epoch-count]").forEach(el=>{
      const e=Number(el.dataset.epochCount);
      const n=Math.max(0, Math.min(3000, j.minted_inscriptions-(e-1)*3000));
      el.textContent=fmt(n)+" / 3,000";
    });
    applyLaunch(j);
  }catch(e){
    launchIsOpen = Date.now() >= launchAtMs;
    setText("[data-st=percent]", "Ledger API reconnecting");
    setText("[data-st=countdown]", launchIsOpen ? "Mint is live. Ledger API reconnecting, retrying automatically." : fmtCountdown(launchAtMs-Date.now()));
    setText("[data-st=launchlabel]", launchIsOpen ? "Live now · reconnecting" : "Opens 14:00 UTC");
    const mintBtn=$("#mint-btn");
    if(mintBtn&&!minting){mintBtn.disabled=!launchIsOpen;mintBtn.textContent=launchIsOpen?"Mint now":"Opens 14:00 UTC · Countdown";}
    const cta=$(".cta-row .btn.lime"); if(cta) cta.textContent=launchIsOpen?"Mint now":"Opens 14:00 UTC · Countdown";
    if(!statusLoaded){
      setText("[data-st=minted]","Retry");
      setText("[data-st=freeremaining]","Retry");
      setText("[data-st=epoch]","Retry");
      setText("[data-st=pacing]","Retry");
    }
  }
}

// Browser mint: sequential pacing steps, auto-advanced with server gap honored.
let minting=false;
function mintLine(msg, cls){
  const el=$("#mint-status"); if(!el) return;
  el.textContent=msg; el.className="status-line "+(cls||"");
}
function drawSteps(done, required){
  const track=$("#step-track"); if(!track) return;
  if(track.children.length!==required){
    track.innerHTML="";
    for(let i=0;i<required;i++) track.appendChild(document.createElement("i"));
  }
  [...track.children].forEach((el,i)=>el.classList.toggle("on", i<done));
  setText("#step-count", done+" / "+required+" steps");
}
async function runMint(){
  if(minting) return;
  const wallet=($("#wallet").value||"").trim();
  if(!/^0x[0-9a-fA-F]{40}$/.test(wallet)){ mintLine("Enter a valid Base wallet address first.","bad"); return; }
  localStorage.setItem("avx20_wallet", wallet);
  minting=true;
  const btn=$("#mint-btn"); btn.disabled=true; btn.textContent="Minting… keep this tab open";
  try{
    let {j} = await api("/api/mint/start",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({wallet})});
    if(!j.ok){ mintLine(j.message||"Mint start failed.","bad"); return; }
    let session=j.session_id, token=j.step_token, recoveries=0;
    drawSteps(j.steps_done, j.steps_required);
    // Resumed session already finished pacing: go straight to payment.
    // (Previously this fell into a step loop with a null token and stuck.)
    if(j.payment_required){ await payForMint(session, wallet, j); return; }
    mintLine("Session open. Epoch "+j.epoch+", "+j.steps_required+" pacing steps. "+(j.kind==="paid"?"Paid mint: 0.0005 ETH on Base after steps.":"Free mint. No payment.")+" No X sign-in.");
    while(true){
      await new Promise(r=>setTimeout(r,1250));
      let res;
      try{
        res = await api("/api/mint/step",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({session_id:session,step_token:token})});
      }catch(e){
        // Response may have been lost after a step landed. Resume instead
        // of replaying a rotated token.
        if(++recoveries>8){ mintLine("Network keeps dropping. Session stays reserved 30 minutes; press Mint now to resume.","bad"); return; }
        const r2 = await api("/api/mint/start",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({wallet})});
        j=r2.j;
        if(!j.ok){ mintLine(j.message||"Resume failed.","bad"); return; }
        session=j.session_id; token=j.step_token;
        drawSteps(j.steps_done, j.steps_required);
        if(j.payment_required){ await payForMint(session, wallet, j); return; }
        mintLine("Connection recovered at step "+j.steps_done+" of "+j.steps_required+". Continuing.");
        continue;
      }
      j=res.j;
      if(!j.ok){
        if(j.error==="too_fast"){ await new Promise(r=>setTimeout(r,(j.retry_after_ms||1200)+80)); continue; }
        if(j.error==="stale_token"||j.error==="missing_fields"){
          if(++recoveries>8){ mintLine("Session token kept rotating. Press Mint now to resume a reserved session.","bad"); return; }
          const r2 = await api("/api/mint/start",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({wallet})});
          j=r2.j;
          if(!j.ok){ mintLine(j.message||"Resume failed.","bad"); return; }
          session=j.session_id; token=j.step_token;
          drawSteps(j.steps_done, j.steps_required);
          if(j.payment_required){ await payForMint(session, wallet, j); return; }
          mintLine("Session recovered at step "+j.steps_done+" of "+j.steps_required+". Continuing.");
          continue;
        }
        mintLine(j.message||"Mint step failed.","bad"); return;
      }
      token=j.step_token;
      drawSteps(j.steps_done, j.steps_required);
      if(j.payment_required){ await payForMint(session, wallet, j); return; }
      if(j.done){
        const ins=j.inscription;
        mintLine("Inscription #"+ins.id+" issued: 1,000 AVX20 to "+short(ins.owner)+", epoch "+ins.epoch+". Hash "+ins.hash.slice(0,16)+"…","ok");
        loadStatus(); loadRecent();
        return;
      }
      mintLine("Step "+j.steps_done+" of "+j.steps_required+" done. "+j.remaining_steps+" steps remain.");
    }
  }catch(e){ mintLine("Network error. Your session stays reserved for 30 minutes; press mint again to resume.","bad"); }
  finally{ minting=false; btn.disabled=false; btn.textContent="Mint now"; }
}

let paySession=null;
async function verifyMintPayment(session, tx){
  for(let i=0;i<30;i++){
    const {j}=await api("/api/mint/pay/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({session_id:session,tx_hash:tx})});
    if(j.ok){
      const ins=j.inscription;
      mintLine("Payment verified on Base. Inscription #"+ins.id+" issued: 1,000 AVX20 to "+short(ins.owner)+", epoch "+ins.epoch+".","ok");
      const box=$("#pay-box"); if(box) box.style.display="none";
      loadStatus(); loadRecent();
      return true;
    }
    if(j.error!=="tx_not_found"){ mintLine(j.message,"bad"); return false; }
    mintLine("Payment sent. Waiting for Base confirmation, then verifying…");
    await new Promise(r=>setTimeout(r,3000));
  }
  mintLine("Tx still confirming. Paste a tx hash below and press Verify in a minute.","bad");
  return false;
}
async function payForMint(session, wallet, info){
  paySession=session;
  const box=$("#pay-box"); if(box) box.style.display="block";
  if(!window.ethereum){
    mintLine("Pacing complete. Pay 0.0005 ETH on Base from "+short(wallet)+" to "+info.pay_to+", then paste a tx hash below and press Verify.","ok");
    return;
  }
  try{
    const account=await ensureBase();
    if(account.toLowerCase()!==wallet.toLowerCase()){
      mintLine("Connected wallet "+short(account)+" differs from mint wallet "+short(wallet)+". Switch accounts, pay 0.0005 ETH to "+info.pay_to+", then paste a tx hash below.","bad");
      return;
    }
    mintLine("Pacing complete. Confirm 0.0005 ETH payment on Base in your wallet. Gas is yours.");
    const tx=await window.ethereum.request({method:"eth_sendTransaction",params:[{from:account,to:info.pay_to,value:"0x"+(500000000000000n).toString(16)}]});
    const input=$("#pay-tx"); if(input) input.value=tx;
    await verifyMintPayment(session, tx);
  }catch(e){
    mintLine((e.message||"Payment cancelled.")+" Session stays open 30 minutes: pay manually and paste a tx hash below.","bad");
  }
}
async function loadRecent(){
  const tb=$("#recent-body"); if(!tb) return;
  const {j}=await api("/api/explorer/inscriptions?limit=10");
  if(!j.ok||!j.inscriptions.length){ tb.innerHTML='<tr><td colspan="4" class="mut">No inscriptions yet. First mint opens epoch 1.</td></tr>'; return; }
  tb.innerHTML=j.inscriptions.map(i=>"<tr><td class='mono'>#"+i.id+"</td><td class='mono'>"+short(i.owner)+"</td><td>Epoch "+i.epoch+"</td><td>1,000 AVX20</td></tr>").join("");
}

function activityMeta(a){
  const kind=String(a.kind||"").toLowerCase();
  const price=a.price_eth==null?null:Number(a.price_eth);
  if(kind==="mint") return {kind,label:"Mint",status:a.tx_hash?"Paid mint verified":"Ledger mint",price:price===0?"Free":(price==null?"-":price+" ETH"),route:"Mint → "+short(a.to_wallet||"")};
  if(kind==="list") return {kind,label:"Listed",status:"Open listing",price:price==null?"-":price+" ETH",route:short(a.from_wallet||"")+" → Market"};
  if(kind==="sale") return {kind,label:"Sale",status:a.tx_hash?"Verified sale":"Unverified sale",price:price==null?"-":price+" ETH",route:short(a.from_wallet||"")+" → "+short(a.to_wallet||"")};
  if(kind==="cancel") return {kind,label:"Cancelled",status:"Listing cancelled",price:price==null?"-":price+" ETH",route:short(a.from_wallet||"")+" → Market"};
  return {kind,label:kind||"Activity",status:"Ledger activity",price:price==null?"-":price+" ETH",route:short(a.from_wallet||"")+" → "+short(a.to_wallet||"")};
}
function activityRow(a){
  const m=activityMeta(a);
  return '<article class="ledger-row"><div class="ledger-id"><small>'+esc(m.label)+'</small>#'+esc(a.inscription_id??"-")+'</div>'+
  '<div class="ledger-main"><b>'+esc(m.route)+'</b><span>'+esc(m.status)+' · '+esc(when(a.created_at))+(a.tx_hash?'<br><a href="https://basescan.org/tx/'+esc(a.tx_hash)+'" target="_blank" rel="noopener">View Base tx '+esc(String(a.tx_hash).slice(0,12))+'…</a>':"")+'</span></div>'+
  '<div class="ledger-side"><b>'+esc(m.price)+'</b><span>'+esc(m.label)+'</span></div></article>';
}
let explorerData={inscriptions:[],holders:[],activity:[]};
function emptyRow(title,copy){return '<div class="ledger-empty"><b>'+esc(title)+'</b><br>'+esc(copy)+'</div>';}
function renderExplorer(){
  const q=($("#exp-search-input")?.value||"").trim().toLowerCase().replace(/^#/,"");
  const epoch=$("#exp-epoch")?.value||"all";
  const sort=$("#exp-sort")?.value||"newest";
  let ins=[...explorerData.inscriptions].filter(i=>{
    const hit=!q || String(i.id)===q || String(i.owner||"").toLowerCase().includes(q) || String(i.hash||"").toLowerCase().includes(q);
    return hit && (epoch==="all" || Number(i.epoch)===Number(epoch));
  });
  ins.sort((a,b)=>sort==="oldest"?a.id-b.id:sort==="epoch"?(a.epoch-b.epoch||a.id-b.id):b.id-a.id);
  const insEl=$("#exp-inscriptions");
  if(insEl) insEl.innerHTML=ins.length?ins.map(i=>
    '<article class="ledger-row '+(i.kind==="free"?"free":"")+'"><div class="ledger-id"><small>Inscription</small>#'+i.id+'</div>'+
    '<div class="ledger-main"><b class="mono">'+esc(short(i.owner))+'</b><span>Epoch '+i.epoch+' · '+esc(i.kind||"mint")+' · '+esc(when(i.created_at))+'<br>Hash '+esc(String(i.hash||"").slice(0,18))+'…</span></div>'+
    '<div class="ledger-side"><b>1,000</b><span>AVX20</span></div></article>'
  ).join(""):emptyRow("No inscriptions match","Try another number, wallet, hash, or epoch filter.");
  let holders=[...explorerData.holders].filter(h=>!q || String(h.wallet||"").toLowerCase().includes(q));
  const max=Math.max(1,...explorerData.holders.map(h=>Number(h.inscriptions||0)));
  const holdEl=$("#exp-holders");
  if(holdEl) holdEl.innerHTML=holders.length?holders.map((h,idx)=>
    '<article class="ledger-row"><div class="ledger-id"><small>Rank</small>'+(idx+1)+'</div>'+
    '<div class="ledger-main"><b class="mono">'+esc(short(h.wallet))+'</b><span>'+esc(h.wallet)+'</span><div class="holder-bar"><i style="width:'+Math.max(4,Number(h.inscriptions||0)/max*100)+'%"></i></div></div>'+
    '<div class="ledger-side"><b>'+fmt(h.amount)+'</b><span>'+fmt(h.inscriptions)+' inscription'+(Number(h.inscriptions)===1?"":"s")+'</span></div></article>'
  ).join(""):emptyRow("No holders match","Holder ranking updates from live ledger data.");
  let act=[...explorerData.activity].filter(a=>!q || String(a.inscription_id||"")===q || String(a.from_wallet||"").toLowerCase().includes(q) || String(a.to_wallet||"").toLowerCase().includes(q) || String(a.tx_hash||"").toLowerCase().includes(q));
  const actEl=$("#exp-activity");
  if(actEl) actEl.innerHTML=act.length?act.map(activityRow).join(""):emptyRow("No activity yet","Mint, listing, sale, and cancellation activity will appear here.");
  setText("#count-inscriptions",fmt(explorerData.inscriptions.length));
  setText("#count-holders",fmt(explorerData.holders.length));
  setText("#count-activity",fmt(explorerData.activity.length));
}
async function loadExplorer(){
  if(!$("#exp-inscriptions")) return;
  try{
    const [ins,hold,act]=await Promise.all([
      api("/api/explorer/inscriptions?limit=50"),
      api("/api/explorer/holders"),
      api("/api/explorer/activity?limit=50")
    ]);
    explorerData={inscriptions:ins.j.inscriptions||[],holders:hold.j.holders||[],activity:act.j.activity||[]};
    renderExplorer();
  }catch(e){
    setText("#exp-status","Ledger API unavailable right now. Refresh in a minute.");
  }
}

function marketLine(msg, cls){
  const el=$("#market-status"); if(!el) return;
  el.textContent=msg; el.className="status-line "+(cls||"");
}
let marketData=[];
function renderListings(){
  const grid=$("#listing-grid"); if(!grid) return;
  const q=($("#market-search")?.value||"").trim().toLowerCase().replace(/^#/,"");
  const sort=$("#market-sort")?.value||"cheapest";
  let list=[...marketData].filter(l=>!q || String(l.inscription_id)===q || String(l.id)===q || String(l.seller||"").toLowerCase().includes(q));
  list.sort((a,b)=>sort==="highest"?Number(b.price_eth)-Number(a.price_eth):sort==="newest"?Number(b.id)-Number(a.id):Number(a.price_eth)-Number(b.price_eth));
  if(!list.length){
    grid.innerHTML='<div class="empty product-empty"><span class="empty-columns" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><h2>'+(marketData.length?"No listings match":"No open listings yet")+'</h2><p>'+(marketData.length?"Try another inscription number or seller wallet.":"Ledger is live. First public listings will appear here with price, seller, fee split, and Base verification status.")+'</p><div class="empty-actions"><a class="btn ghost" href="/explorer">View explorer</a><a class="btn ghost" href="/how-to-mint">How minting works</a></div></div>';
    return;
  }
  grid.innerHTML=list.map(l=>{
    const totalWei=l.price_wei?BigInt(l.price_wei):parseEthWei(l.price_eth);
    const feeWei=totalWei?totalWei*25n/1000n:0n, sellerWei=totalWei?totalWei-feeWei:0n;
    const seller=totalWei?formatEthWei(sellerWei):"0", fee=totalWei?formatEthWei(feeWei):"0";
    return '<article class="listing"><div class="listing-top"><div class="listing-number"><small>Inscription</small>#'+esc(l.inscription_id)+'</div><span class="pill lime">Open</span></div>'+
    '<p class="price">'+esc(l.price_eth)+' ETH</p><p class="mut">1,000 AVX20 · Base</p>'+
    '<div class="listing-meta"><div><small>Seller</small><b class="mono">'+esc(short(l.seller))+'</b></div><div><small>Listing</small><b>#'+esc(l.id)+'</b></div><div><small>Seller receives</small><b>'+esc(seller)+' ETH</b></div><div><small>Project fee</small><b>'+esc(fee)+' ETH</b></div></div>'+
    (launchIsOpen?'<button class="btn lime" data-buy="'+esc(l.id)+'" data-seller="'+esc(l.seller)+'" data-price="'+esc(l.price_eth)+'" data-price-wei="'+esc(l.price_wei||"")+'">Buy for '+esc(l.price_eth)+' ETH</button>':'<button class="btn" disabled>Opens 14:00 UTC · Buying closed</button>')+'</article>';
  }).join("");
}
async function loadMarketActivity(){
  const el=$("#market-activity"); if(!el) return;
  try{
    const {j}=await api("/api/market/activity?limit=20");
    const act=(j.activity||[]).filter(a=>["list","sale","cancel"].includes(String(a.kind||"").toLowerCase()) && (a.kind!=="sale" || a.tx_hash));
    el.innerHTML=act.length?act.map(activityRow).join(""):emptyRow("No market activity yet","Listings, verified sales, and cancellations will appear here. Mint activity stays in Explorer and is not a sale.");
  }catch(e){
    el.innerHTML=emptyRow("Market activity unavailable","Refresh in a minute. Open listings above still read live ledger data.");
  }
}
async function loadListings(){
  if(!$("#listing-grid")) return;
  const {j}=await api("/api/market/listings");
  marketData=j.listings||[];
  renderListings();
  loadMarketActivity();
}
async function ensureBase(){
  if(!window.ethereum) throw new Error("No browser wallet found. Install a Base-compatible wallet, or pay manually and submit a tx hash below.");
  const accounts=await window.ethereum.request({method:"eth_requestAccounts"});
  try{ await window.ethereum.request({method:"wallet_switchEthereumChain",params:[{chainId:"0x2105"}]}); }
  catch(e){
    if(e.code===4902) await window.ethereum.request({method:"wallet_addEthereumChain",params:[{chainId:"0x2105",chainName:"Base",nativeCurrency:{name:"Ether",symbol:"ETH",decimals:18},rpcUrls:["https://mainnet.base.org"],blockExplorerUrls:["https://basescan.org"]}]});
    else throw e;
  }
  return accounts[0];
}
function parseEthWei(value){
  const raw=String(value??"").trim();
  if(!/^(0|[1-9]\d*)(\.\d{1,18})?$/.test(raw)) return null;
  const parts=raw.split("."), whole=parts[0], frac=parts[1]||"";
  const wei=BigInt(whole)*1000000000000000000n+BigInt((frac+"000000000000000000").slice(0,18));
  return wei>0n?wei:null;
}
function formatEthWei(wei){
  const whole=wei/1000000000000000000n, frac=(wei%1000000000000000000n).toString().padStart(18,"0").replace(/0+$/,"");
  return whole.toString()+(frac?"."+frac:"");
}
async function buyListing(btn){
  btn.disabled=true;
  try{
    const buyer=await ensureBase();
    const totalWei=btn.dataset.priceWei?BigInt(btn.dataset.priceWei):parseEthWei(btn.dataset.price);
    if(!totalWei) throw new Error("Listing price is invalid.");
    const feeWei=totalWei*25n/1000n;
    const sellerWei=totalWei-feeWei;
    marketLine("Confirm seller payment in your wallet: 97.5% of "+btn.dataset.price+" ETH on Base, direct to seller. No custody.");
    const tx=await window.ethereum.request({method:"eth_sendTransaction",params:[{from:buyer,to:btn.dataset.seller,value:"0x"+sellerWei.toString(16)}]});
    marketLine("Seller payment sent. Confirm 2.5% project fee payment next.");
    const feeTx=await window.ethereum.request({method:"eth_sendTransaction",params:[{from:buyer,to:"0xC42C2b071B5f37C86EA241C6A9290Ec870Eecb2A",value:"0x"+feeWei.toString(16)}]});
    marketLine("Both payments sent. Waiting for Base confirmation, then verifying.");
    for(let i=0;i<30;i++){
      await new Promise(r=>setTimeout(r,3000));
      const {j}=await api("/api/market/buy/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({listing_id:Number(btn.dataset.buy),buyer,tx_hash:tx,fee_tx_hash:feeTx})});
      if(j.ok){ marketLine("Sale verified on Base. Inscription #"+j.inscription_id+" now belongs to "+short(j.buyer)+".","ok"); loadListings(); loadStatus(); return; }
      if(j.error!=="tx_not_found"){ marketLine(j.message,"bad"); return; }
    }
    marketLine("Tx still confirming. Submit both tx hashes in a manual verify form below in a minute.","bad");
  }catch(e){ marketLine(e.message||"Buy failed.","bad"); }
  finally{ btn.disabled=false; }
}
async function listInscription(){
  const id=Number($("#list-id").value), priceWei=parseEthWei($("#list-price").value), price=priceWei?formatEthWei(priceWei):"";
  if(!id||!priceWei){ marketLine("Enter inscription number and a positive ETH price.","bad"); return; }
  try{
    const seller=await ensureBase();
    const message="AgentVerseX list inscription #"+id+" for "+price+" ETH on Base. Seller "+seller.toLowerCase()+".";
    marketLine("Sign a listing message in your wallet. Signing is free, no gas, no approval.");
    const signature=await window.ethereum.request({method:"personal_sign",params:[message,seller]});
    const {j}=await api("/api/market/list",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({inscription_id:id,price_eth:price,seller,message,signature})});
    if(j.ok){ marketLine("Listing #"+j.listing_id+" open at "+j.price_eth+" ETH. Buyers pay your wallet directly on Base.","ok"); loadListings(); loadStatus(); }
    else marketLine(j.message,"bad");
  }catch(e){ marketLine(e.message||"Listing failed.","bad"); }
}
async function manualVerify(){
  const listing_id=Number($("#verify-listing").value), buyer=($("#verify-buyer").value||"").trim(), tx_hash=($("#verify-tx").value||"").trim(), fee_tx_hash=($("#verify-fee-tx")?.value||"").trim();
  const {j}=await api("/api/market/buy/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({listing_id,buyer,tx_hash,fee_tx_hash})});
  if(j.ok){ marketLine("Sale verified on Base. Inscription #"+j.inscription_id+" transferred in ledger.","ok"); loadListings(); loadStatus(); }
  else marketLine(j.message,"bad");
}

document.addEventListener("DOMContentLoaded",()=>{
  if(launchIsOpen){
    setText("[data-st=countdown]",fmtCountdown(launchAtMs-Date.now()));
    setText("[data-st=launchlabel]","Live now");
    const mintBtn=$("#mint-btn"); if(mintBtn){mintBtn.disabled=false;mintBtn.textContent="Mint now";}
    const cta=$(".cta-row .btn.lime"); if(cta) cta.textContent="Mint now";
    ["#list-id","#list-price","#verify-listing","#verify-buyer","#verify-tx","#verify-fee-tx"].forEach(sel=>{const el=$(sel);if(el)el.disabled=false;});
    const listBtn=$("#list-btn"); if(listBtn){listBtn.disabled=false;listBtn.textContent="Sign and list";}
    const verifyBtn=$("#verify-btn"); if(verifyBtn){verifyBtn.disabled=false;verifyBtn.textContent="Verify sale";}
  }
  loadStatus(); loadRecent(); loadExplorer(); loadListings();
  const saved=localStorage.getItem("avx20_wallet");
  if(saved && $("#wallet")) $("#wallet").value=saved;
  $("#mint-btn")?.addEventListener("click",runMint);
  $("#pay-verify-btn")?.addEventListener("click",async()=>{
    const tx=($("#pay-tx")?.value||"").trim();
    if(!paySession){
      // Page may have reloaded after pacing: recover an awaiting session
      // from a wallet address instead of dead-ending.
      const wallet=($("#wallet")?.value||"").trim();
      if(!/^0x[0-9a-fA-F]{40}$/.test(wallet)){ mintLine("Enter your mint wallet above first, then verify payment.","bad"); return; }
      try{
        const {j}=await api("/api/mint/start",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({wallet})});
        if(j.ok&&j.payment_required){ paySession=j.session_id; }
        else{ mintLine("No session is awaiting payment for this wallet. Press Mint now and finish pacing first.","bad"); return; }
      }catch(e){ mintLine("Network error recovering session. Retry in a moment.","bad"); return; }
    }
    if(!/^0x[0-9a-fA-F]{64}$/.test(tx)){ mintLine("Paste a valid Base transaction hash.","bad"); return; }
    await verifyMintPayment(paySession, tx);
  });
  $("#listing-grid")?.addEventListener("click",e=>{const btn=e.target.closest("[data-buy]");if(btn)buyListing(btn);});
  setInterval(()=>{setText("[data-st=countdown]",fmtCountdown(launchAtMs-Date.now()));if(!launchIsOpen&&Date.now()>=launchAtMs){loadStatus();loadListings();}},1000);
  setInterval(loadStatus,5000);
  setInterval(()=>{if($("#listing-grid"))loadListings();},15000);
  $("#list-btn")?.addEventListener("click",listInscription);
  $("#verify-btn")?.addEventListener("click",manualVerify);
  ["#exp-search-input","#exp-epoch","#exp-sort"].forEach(sel=>$(sel)?.addEventListener("input",renderExplorer));
  $$("[data-exp-tab]").forEach(btn=>btn.addEventListener("click",()=>{
    $$("[data-exp-tab]").forEach(b=>{b.classList.toggle("on",b===btn);b.setAttribute("aria-selected",b===btn?"true":"false");});
    $$("[data-exp-panel]").forEach(panel=>panel.classList.toggle("on",panel.dataset.expPanel===btn.dataset.expTab));
  }));
  ["#market-search","#market-sort"].forEach(sel=>$(sel)?.addEventListener("input",renderListings));
  $("#list-price")?.addEventListener("input",e=>{
    const totalWei=parseEthWei(e.target.value), feeWei=totalWei?totalWei*25n/1000n:0n;
    setText("#fee-seller",totalWei?formatEthWei(totalWei-feeWei)+" ETH":"0 ETH");
    setText("#fee-project",totalWei?formatEthWei(feeWei)+" ETH":"0 ETH");
  });
  $$("table").forEach(table=>{
    const heads=$$("thead th",table).map(th=>th.textContent.trim());
    $$("tbody tr",table).forEach(row=>$$("td",row).forEach((td,i)=>td.dataset.label=heads[i]||"Value"));
  });
  $$("[data-copy]").forEach(b=>b.addEventListener("click",async()=>{
    const el=document.querySelector(b.dataset.copy);
    if(el){ await navigator.clipboard.writeText(el.innerText.trim()); b.textContent="Copied"; setTimeout(()=>b.textContent="Copy",1600); }
  }));
});
