// Session state is separate from the synthetic opening workbooks.
(()=>{
const $=id=>document.getElementById(id),key=document.body.dataset.case,orders=key==='orders';
const rows=window.queues[key],first=rows[0],done=new Map(),log=[];
const rules={
 'Short pack':['Warehouse','Hold shipment and request a recount','The pack is incomplete. Ask the warehouse to verify the missing units before promising shipment.'],
 'Late handoff':['Carrier desk','Trace the missing carrier scan','A printed label does not establish carrier custody. Confirm pickup before changing the shipment status.'],
 'Price mismatch':['Pricing','Correct the listing from the approved price','Hold the row and verify the approved amount. Recheck the price before release.'],
 'Duplicate SKU':['Catalog data','Quarantine for identity review','Two items use one code. Both require identity review before either can be released.'],
 'Missing category':['Merchandising','Hold for category confirmation','Ask the category owner for an approved classification. Guessing a category can misroute a listing.'],
 Clear:['Routine queue','Continue routine processing','The opening checks found no exception. No corrective action is needed.']
};
const allowed=[...(orders?['Short pack','Late handoff']:['Price mismatch','Duplicate SKU','Missing category']),'Clear'];
let chosen=first,stage=0,free=false,filter='All',draft='';
const drafts=new Map();
const money=x=>'$'+x.toFixed(2);
const pair=(k,v)=>'<div class="pair">'+k+'<b>'+v+'</b></div>';
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const btn=(id,text,primary=true)=>'<button id="'+id+'" class="'+(primary?'primary':'')+'">'+text+'</button>';
function evidence(r){
 const outcome=done.get(r[0]);
 return '<div class="eyebrow">'+r[0]+' · Opening record</div><h2>'+r[1]+'</h2>'+
 (orders?pair('Units ordered',r[2])+pair('Units packed',r[3])+pair('Shipping deadline',r[4]>0?'In '+r[4]+' h':r[4]===0?'Due now':-r[4]+' h overdue')+pair('Carrier',r[5])+pair('Units missing',r[6]):pair('Product code',r[2])+pair('Approved',money(r[3]))+pair('Listed',money(r[4]))+pair('Category',r[5]||'Missing')+pair('Rows using this SKU',r[6]))+
 (outcome?'<p class="tip">'+safe(outcome)+'</p>':'')+
 '<details><summary>How to read this</summary><p>'+(orders?'Check the packed quantity first. For a complete pack, check whether the deadline has passed without a carrier scan.':'A SKU is a product identifier. Hold duplicate codes first, then look for missing categories and differences from the approved price.')+'</p></details>';
}
function record(r,message){
 if(done.has(r[0]))return;
 done.set(r[0],message);log.push([r[0],r[7],rules[r[7]][0],message]);
 if(r===first)stage=3;
}
function feedback(message){$('response').textContent=message}
function guide(focus=false){
 const complete=stage===3;
 const prompts=orders?['Can this order ship?','Who should investigate?','Set a customer update','Recount assigned']:['Is the listing ready?','Which team owns the price?','Correct the listing','Price check passed'];
 const copy=orders?[
 'The label is printed. Compare the pack with the original order before releasing it.',
 'Two lamps are missing. Request a physical recount before asking the carrier to trace a package.',
 'Set a follow-up in 15 to 90 minutes. This leaves at least 30 minutes to act before the two-hour cutoff. The limit is a scenario assumption.',
 'The warehouse owns the recount. The shipment stays on hold until all four units are confirmed. No delivery promise was made.'
 ]:[
 'Compare the proposed listing with its approved source. A wrong price can reach every customer who sees the item.',
 'The code is unique and the category is present. Verify the difference with the price owner.',
 'Pricing confirmed the approved value. Enter 24.99 in dollars to correct the listing and run the checks again.',
 'The updated price agrees with the approved source. The product code is unique and the category is present. This row now passes the three modeled checks.'
 ];
 const good=orders?['Hold for a count check','Assign to warehouse','Record follow-up']:['Hold the listing','Verify with Pricing','Correct and recheck'];
 const bad=orders?['Release the labeled order','Send to the carrier desk']:['Release at the listed price','Ask for a new SKU'];
 const help=orders?['Only two of four units are packed. A label does not confirm contents.','There is no evidence of carrier custody. The discrepancy is in the pack.']:['The listed price is $10 below the approved price. Verify before release.','The SKU occurs once. Changing it would leave the price discrepancy unresolved.'];
 $('lesson').innerHTML='<a class="jumpAction" href="#question">'+(complete?'View outcome':'Go to step '+(stage+1))+' ↓</a><div class="duo practice"><div class="pane">'+evidence(first)+'</div><div class="pane"><progress aria-label="Case progress" value="'+stage+'" max="3"></progress><div class="eyebrow">'+(complete?'Case complete':'Step '+(stage+1)+' of 3')+' · 1–2 min</div><h2 id="question" tabindex="-1">'+prompts[stage]+'</h2><p>'+copy[stage]+'</p>'+(stage===2?input():'')+'<div class="actions">'+btn('proceed',complete?'Explore all 12 records':good[stage])+(stage<2?btn('alternative',bad[stage],false):'')+'</div><div class="feedback" role="status" id="response"></div></div></div>';
 if(complete&&orders){
 const mins=done.get(first[0]).match(/in (\d+) minutes/)[1];
 $('question').insertAdjacentHTML('afterend','<div class="tip"><strong>Customer update · Draft</strong><br>We’re verifying the quantity packed for your order. I’ll update you within '+mins+' minutes, even if the recount is still in progress.</div>');
}
if($('entry'))$('entry').value=draft;
 if($('alternative'))$('alternative').onclick=()=>feedback(help[stage]);
 $('proceed').onclick=()=>{
  if(complete)return mode(true);
  if(stage===2){if(!finish(first))return}else stage++;
  guide(true);
 };
 if(focus)$('question').focus()
}
function input(){return '<label>'+(orders?'Follow-up in minutes':'Corrected price in USD')+'<input id="entry" inputmode="decimal" placeholder="'+(orders?'Example 60':'Example 24.99')+'"></label>'}
function finish(r){
 const raw=$('entry').value.trim();
 if(orders){
  if(!/^\d+$/.test(raw)||+raw<15||+raw>90){feedback('Choose 15 to 90 whole minutes.');return false}
  record(r,'Warehouse recount requested. Customer update in '+Number(raw)+' minutes. Shipment held.');
 }else{
  if(!/^\d+(\.\d{1,2})?$/.test(raw)||+raw!==r[3]){feedback('Enter the confirmed price of '+money(r[3])+' with no currency symbol.');return false}
  if(r[6]!==1||!r[5]){feedback('Resolve the code or category first.');return false}
  record(r,'Pricing verified · '+money(r[4])+' → '+money(+raw)+' · All three checks passed.');
 }
 return true;
}
function workspace(){
 const pending=rows.filter(r=>!done.has(r[0])&&r[7]!=='Clear');
 const list=filter==='All'?rows:filter==='Unreviewed flags'?pending:rows.filter(r=>done.has(r[0]));
 if(!list.includes(chosen))chosen=list[0];
 const r=chosen;
 const tools='<label>Queue<select id="filterQueue">'+['All','Unreviewed flags','Reviewed'].map(x=>'<option>'+x+'</option>').join('')+'</select></label>';
 $('workspace').innerHTML='<div class="queueBox practice"><div class="pane"><div class="eyebrow">Synthetic opening queue</div><h2>'+pending.length+' flags to review</h2>'+pair('Records reviewed',done.size+' of 12')+tools+'<div class="queueButtons">'+list.map(t=>'<button data-row="'+t[0]+'" aria-pressed="'+(r===t)+'">'+t[0]+' · '+t[1]+'<small>'+(done.has(t[0])?'Reviewed':t[7])+'</small></button>').join('')+'</div></div><div class="pane" tabindex="-1" id="decision">'+(r?evidence(r)+(done.has(r[0])?'<p>'+rules[r[7]][2]+'</p>':'<label>Choose the next action<select id="route"><option value="">Select a response</option>'+allowed.map(x=>'<option value="'+x+'">'+rules[x][0]+' · '+rules[x][1]+'</option>').join('')+'</select></label>'+(r===first?'<p>'+(orders?'The shipping team needs a 30-minute buffer. Set a customer update in 15–90 minutes.':'Pricing confirmed the approved amount. Enter it to recheck the listing.')+'</p>'+input():'')+btn('applyDecision','Record decision')+'<div class="feedback" id="response" role="status"></div>'):'<p>No matching records. Change the queue filter to continue.</p>')+'</div></div><div class="pane"><div class="spread"><h2>Decision history</h2>'+btn('saveLog','Export CSV',false)+'</div>'+(log.length?log.map(x=>'<p>'+safe(x.join(' · '))+'</p>').join(''):'<p>Choose an opening record and confirm the next action. Reviewed records may still require follow-up.</p>')+'</div>';
 $('filterQueue').value=filter;$('filterQueue').onchange=e=>{filter=e.target.value;workspace();$('filterQueue').focus()};
 document.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>{chosen=rows.find(t=>t[0]===b.dataset.row);workspace();$('decision').focus()});
 if($('route')){
  const previous=drafts.get(r[0]);
  if(previous){$('route').value=previous.route;if($('entry'))$('entry').value=previous.value}
  const store=()=>drafts.set(r[0],{route:$('route').value,value:$('entry')?.value||''});
  $('route').onchange=store;
  if($('entry'))$('entry').oninput=store;
 }
 if($('applyDecision'))$('applyDecision').onclick=()=>{
  if($('route').value!==r[7])return feedback(rules[r[7]][2]);
  if(r===first){if(!finish(r))return}else record(r,rules[r[7]][1]);
  workspace();$('decision').focus()
 };
 $('saveLog').disabled=!log.length;$('saveLog').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([[['ID','Opening check','Owner','Decision'],...log].map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download=key+'-decisions.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 };
}
function mode(toFree){
 if(!free&&$('entry'))draft=$('entry').value;
 free=toFree;$('lesson').hidden=free;$('workspace').hidden=!free;
 $(free?'lesson':'workspace').replaceChildren();
 $('guided').setAttribute('aria-pressed',!free);$('explore').setAttribute('aria-pressed',free);
 if(free)workspace();else guide();
}
$('guided').onclick=()=>mode(false);$('explore').onclick=()=>mode(true);
$('restart').onclick=()=>{if(confirm('Discard all simulated decisions on this page?')){done.clear();drafts.clear();log.length=0;chosen=first;stage=0;filter='All';draft='';mode(free)}};
mode(new URLSearchParams(location.search).get('mode')==='free');
})();
