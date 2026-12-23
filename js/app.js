const API = "https://agentversex-api.houseartbase.workers.dev";
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const fmt = n => Number(n||0).toLocaleString("en-US");
const short = w => w ? w.slice(0,6)+"…"+w.slice(-4) : "";
async function api(path, opts){
  const r = await fetch(API+path, opts);
  const j = await r.json().catch(()=>({ok:false,message:"Bad response from API."}));
  return {status:r.status, j};
}
function setText(sel, val){ const el=$(sel); if(el) el.textContent = val; }

async function loadStatus(){
  try{
    const {j} = await api("/api/status");
    if(!j.ok) return;
    setText("[data-st=minted]", fmt(j.minted_inscriptions)+" / "+fmt(j.total_inscriptions));
    setText("[data-st=amount]", fmt(j.minted_amount)+" AVX20");
    setText("[data-st=epoch]", "Epoch "+j.epoch+" of 7");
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
    if(!j.mint_open) setText("[data-st=mintstate]","Mint out. Market and explorer stay open.");
  }catch(e){}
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
    let session=j.session_id, token=j.step_token;
    drawSteps(j.steps_done, j.steps_required);
    mintLine("Session open. Epoch "+j.epoch+", "+j.steps_required+" pacing steps. "+(j.kind==="paid"?"Paid mint: 0.0005 ETH on Base after steps.":"Free mint. No payment.")+" No X sign-in.");
    while(true){
      await new Promise(r=>setTimeout(r,1250));
      const res = await api("/api/mint/step",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({session_id:session,step_token:token})});
      j=res.j;
      if(!j.ok){
        if(j.error==="too_fast"){ await new Promise(r=>setTimeout(r,(j.retry_after_ms||1200)+80)); continue; }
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
  finally{ minting=false; btn.disabled=false; btn.textContent="Start mint"; }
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

async function loadExplorer(){
  const insTb=$("#exp-inscriptions"), holdTb=$("#exp-holders"), actTb=$("#exp-activity");
  if(insTb){
    const w=($("#exp-wallet")?.value||"").trim();
    const q=w?"/api/explorer/inscriptions?limit=50&wallet="+encodeURIComponent(w):"/api/explorer/inscriptions?limit=50";
    const {j}=await api(q);
    insTb.innerHTML=(j.inscriptions||[]).length
      ? j.inscriptions.map(i=>"<tr><td class='mono'>#"+i.id+"</td><td class='mono'>"+i.owner+"</td><td>Epoch "+i.epoch+"</td><td>1,000</td><td class='mono'>"+i.hash.slice(0,14)+"…</td></tr>").join("")
      : '<tr><td colspan="5" class="mut">No inscriptions found.</td></tr>';
  }
  if(holdTb){
    const {j}=await api("/api/explorer/holders");
    holdTb.innerHTML=(j.holders||[]).length
      ? j.holders.map((h,idx)=>"<tr><td>"+(idx+1)+"</td><td class='mono'>"+h.wallet+"</td><td>"+h.inscriptions+"</td><td>"+fmt(h.amount)+" AVX20</td></tr>").join("")
      : '<tr><td colspan="4" class="mut">No holders yet.</td></tr>';
  }
  if(actTb){
    const {j}=await api("/api/explorer/activity?limit=50");
    actTb.innerHTML=(j.activity||[]).length
      ? j.activity.map(a=>"<tr><td><span class='pill'>"+a.kind+"</span></td><td class='mono'>#"+(a.inscription_id??"")+"</td><td class='mono'>"+short(a.from_wallet||"")+" → "+short(a.to_wallet||"")+"</td><td>"+(a.price_eth==null?"":a.price_eth+" ETH")+"</td><td class='mono'>"+(a.tx_hash?'<a href="https://basescan.org/tx/'+a.tx_hash+'" target="_blank" rel="noopener">'+a.tx_hash.slice(0,12)+'…</a>':"")+"</td></tr>").join("")
      : '<tr><td colspan="5" class="mut">No activity yet.</td></tr>';
  }
}

function marketLine(msg, cls){
  const el=$("#market-status"); if(!el) return;
  el.textContent=msg; el.className="status-line "+(cls||"");
}
async function loadListings(){
  const grid=$("#listing-grid"); if(!grid) return;
  const {j}=await api("/api/market/listings");
  const list=j.listings||[];
  if(!list.length){
    grid.innerHTML='<div class="empty">No open listings yet. Mint free, then list an inscription for ETH on Base.<br><a href="/" style="color:var(--lime);text-decoration:underline">Go to mint</a></div>';
    return;
  }
  grid.innerHTML=list.map(l=>
    '<article class="listing"><span class="pill lime">Inscription #'+l.inscription_id+'</span>'+
    '<p class="price" style="margin:12px 0 4px">'+l.price_eth+' ETH</p>'+
    '<p class="mut mono">1,000 AVX20 · seller '+short(l.seller)+'</p>'+
    '<button class="btn" style="margin-top:16px;width:100%" data-buy="'+l.id+'" data-price="'+l.price_eth+'" data-seller="'+l.seller+'">Buy with Base wallet</button></article>'
  ).join("");
  $$("[data-buy]").forEach(b=>b.addEventListener("click",()=>buyListing(b)));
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
async function buyListing(btn){
  btn.disabled=true;
  try{
    const buyer=await ensureBase();
    const totalWei=BigInt(Math.round(Number(btn.dataset.price)*1e9))*1000000000n;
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
  const id=Number($("#list-id").value), price=Number($("#list-price").value);
  if(!id||!(price>0)){ marketLine("Enter inscription number and a positive ETH price.","bad"); return; }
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
  loadStatus(); loadRecent(); loadExplorer(); loadListings();
  const saved=localStorage.getItem("avx20_wallet");
  if(saved && $("#wallet")) $("#wallet").value=saved;
  $("#mint-btn")?.addEventListener("click",runMint);
  $("#pay-verify-btn")?.addEventListener("click",async()=>{
    const tx=($("#pay-tx")?.value||"").trim();
    if(!paySession){ mintLine("Start a mint session first, finish pacing, then verify payment.","bad"); return; }
    if(!/^0x[0-9a-fA-F]{64}$/.test(tx)){ mintLine("Paste a valid Base transaction hash.","bad"); return; }
    await verifyMintPayment(paySession, tx);
  });
  $("#list-btn")?.addEventListener("click",listInscription);
  $("#verify-btn")?.addEventListener("click",manualVerify);
  $("#exp-search")?.addEventListener("click",loadExplorer);
  $$("[data-copy]").forEach(b=>b.addEventListener("click",async()=>{
    const el=document.querySelector(b.dataset.copy);
    if(el){ await navigator.clipboard.writeText(el.innerText.trim()); b.textContent="Copied"; setTimeout(()=>b.textContent="Copy",1600); }
  }));
});
