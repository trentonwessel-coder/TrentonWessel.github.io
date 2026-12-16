// Local, session-only case guides. The RC3 pages own all financial state.
(() => {
'use strict';
const el = id => document.getElementById(id);
const param = new URLSearchParams(location.search);
const pageName = document.body.dataset.case;
const fire = (id,type='input')=>el(id).dispatchEvent(new Event(type,{bubbles:true}));
const put = (id,v)=>{el(id).value=v};
const on = (id,fn)=>{if(el(id))el(id).onclick=fn};
const escText = v=>{const x=document.createElement('span'); x.textContent=String(v);return x.innerHTML};
const usd = v=>(v/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
const sumOf = a=>a.reduce((a,b)=>a+b,0);
const pair = (k,v,focus=false)=>`<div class="pair ${focus?'focusline':''}">${escText(k)}<b>${escText(v)}</b></div>`;
const more=(name,body)=>`<details><summary>${name}</summary>${body}</details>`;
const jump=id=>{el(id).focus({preventScroll:true});el(id).scrollIntoView({block:'center'})};
// Keep the source table intact and offer a vertical reader for the visible rows.
function attachReaders(){
 document.querySelectorAll('main table').forEach(table=>{
  if(table.dataset.reader||!table.tHead||table.tHead.rows[0].cells.length<4)return;
  table.dataset.reader='true';
  const control=document.createElement('button');
  control.type='button';control.textContent='Read records vertically';control.className='vertical';
  table.before(control);
  control.onclick=()=>{
   const rows=Array.from(table.tBodies[0]?.rows||[]);
   const headers=Array.from(table.tHead.rows[0].cells,c=>c.textContent.trim());
   const d=document.createElement('dialog');d.className='reader';d.setAttribute('aria-label','Vertical record viewer');document.body.appendChild(d);
   let index=0;
   function paint(){
    d.innerHTML='<div class="spread"><strong>Record '+(rows.length?index+1:0)+' of '+rows.length+'</strong><button id="closeRecord">Close</button></div><div aria-live="polite">'+(rows.length?Array.from(rows[index].cells,(c,i)=>pair(headers[i]||'Field',c.textContent.trim())).join(''):'No records match the filters.')+'</div><div class="spread"><button id="earlier">Previous</button><button id="later">Next</button></div>';
    el('earlier').disabled=!index;el('later').disabled=index>=rows.length-1;
    on('closeRecord',()=>d.close());
    on('earlier',()=>{index--;paint();el(index?'earlier':'later').focus()});
    on('later',()=>{index++;paint();el(index===rows.length-1?'earlier':'later').focus()});
    d.scrollTop=0;
   }
   d.onclose=()=>{d.remove();control.focus()};paint();d.showModal();
  };
 });
}
attachReaders();
new MutationObserver(attachReaders).observe(el('main-content'),{childList:true,subtree:true});

if(!pageName){
 const row=param.get('record');
 if(row && /^INV-(10007|11958)$/.test(row)&&el('q')){
  document.querySelector('[data-tab="1"]').click();put('q',row);fire('q');el('record-0')?.click();requestAnimationFrame(()=>el('detail-title').scrollIntoView({block:'center'}));
 }else if(row==='CL-0007'&&document.querySelector('[data-tab="Claims"]')){
  tab='Claims';q=row;page=0;render();jump('search');
 }
 return;
}
const bill=pageName==='billing',ar=pageName==='receivables',health=pageName==='healthcare',support=pageName==='support';
const guide=el('lesson'),work=el('workspace'),extra=el('extension');
let free=false,verified=false,pilot=0,draft,revision;
const receipt=()=>data[2].find(r=>r[0]==='TX-00111');
const invoice=id=>data[1].find(r=>r[0]===id);
const exception=id=>data[3].find(r=>r[0]===id);
const claim=()=>claims.find(r=>r.id==='CL-0007');
const queue=()=>window.queueFacts||[];
const aged=()=>queue().filter(t=>t.age>=48).sort((a,b)=>b.age-a.age);
const billingMail=()=>queue().filter(t=>t.channel==='Email'&&t.category==='Billing');
const totalAR=()=>sumOf(sums());
const forecast90=(a,f=1)=>PortfolioControls.recoveryCents(a,[.95,.85,.7,.5,.3],f);
const line=(text)=>'<p class="tip">'+text+'</p>';
const button=(label,id='proceed',primary=true)=>`<button id="${id}" class="${primary?'primary':''}">${label}</button>`;
const logList=rows=>rows.length?'<ol>'+rows.map(r=>'<li>'+escText(r)+'</li>').join('')+'</ol>':'<p>No accepted changes yet.</p>';
const agedList=()=>aged().map(t=>pair(t.id+' · '+t.category+' '+t.channel,t.age+' h')).join('');
const bigChart=()=>'<div class="bars" aria-label="Weekly on-time Billing Email replies out of eligible tickets">'+Array.from({length:8},(_,i)=>{
 const w=billingMail().filter(t=>t.week===i+1&&t.eligible),met=w.filter(t=>t.met).length;
 return `<div class="${met?'':'miss'}" style="height:${met?82*met/w.length:2}%"><b>${met}/${w.length}</b><span>W${i+1}</span></div>`;
}).join('')+'</div>';
function showMode(next,focus=true){
 if(focus && next===free)return;
 if(!free && el('question')){
  draft={question:el('question').textContent,note:el('guidedNote')?.value,amount:el('guidedAmount')?.value};
 }
 free=next;guide.hidden=free;work.hidden=!free;
 el('explore').setAttribute('aria-pressed',free);el('guided').setAttribute('aria-pressed',!free);
 if(free)extensions();else draw();
 if(!free && draft?.question===el('question').textContent){
  if(el('guidedNote') && draft.note!==undefined)put('guidedNote',draft.note);
  if(el('guidedAmount') && draft.amount!==undefined)put('guidedAmount',draft.amount);
 }
 draft=free?draft:null;
 if(focus)jump(free?'explore':'guided');
}
on('explore',()=>showMode(true));on('guided',()=>showMode(false));
el('restart').onclick=()=>{if(confirm('Reset all changes on this page?')){const u=new URL(location.href);u.hash='';u.searchParams.set('mode',free?'free':'guided');u.searchParams.set('reset',String(Date.now()));location.replace(u.href)}};
function draw(focus=false){
 let evidence='',caption='',prompt='',summary='',help='',next='',bad='',reason='',action,done=false,stage=0,count=2,ref='',fields='',history='',time='1 min';
 if(bill){
  const inv=invoice('INV-10007'),target=exception('CASE-0002'),remaining=unreversedDuplicates(data[2].slice(1)).get(inv[0])||0;
  const other=pending&&pending.c!==target;
  ref='CASE-0002 · INV-10007';caption='Two entries, one invoice';
  evidence=pair('Invoice',money(inv[5]))+data[2].filter(t=>t[1]===inv[0]).map(t=>pair(t[0]+' · '+t[3],money(t[6]))).join('')+pair('Current balance',money(inv[8]),true)+pair('Duplicate still open',usd(remaining));
  help='A negative balance is a customer credit. Equal amounts alone do not prove a duplicate. Here the synthetic case file flags TX-00007. The reference check is a modeled step, with no live bank connection.';
  history=logList(audit.filter(r=>r[1]===target[0]).map(r=>r[3]+' · '+r[4]));
  count=3;done=!remaining;stage=done?3:pending&&!other?2:verified?1:0;
  if(done){
   const amounts=[...unreversedDuplicates(data[2].slice(1)).values()].filter(v=>v>0);
   prompt='Credit corrected';summary='Opening balance −$3,076.98 → '+money(inv[8])+'. No refund was issued. '+amounts.length+' invoices still have duplicate postings totaling '+usd(sumOf(amounts))+'. The ledger control is '+money(data[0][6][1])+'. A zero control alone cannot establish that a payment was valid.';
  }else if(other){prompt='Another proposal is open';summary='Finish or cancel the existing proposal in Explore freely before continuing here.';next='View open proposal';action=()=>showMode(true)}
  else if(stage===0){
   prompt='Should you refund the customer?';summary='An apparent credit may be a posting error. The ledger marks TX-00007 as a duplicate. Decide what to check before money leaves the business.';
   next='Check the payment reference';bad='Issue a refund now';reason='A second entry may represent the same payment. Check the reference before issuing cash.';
   action=()=>{verified=true};
  }else if(stage===1){
   prompt='Propose a reversal';summary='The simulated check confirms one receipt. Review the amount and example note. Reverse the duplicate only. You can try a partial amount to keep the case open.';
   fields='<label>Reversal in USD<input inputmode="decimal" id="guidedAmount" value="'+(remaining/100).toFixed(2)+'"></label><label>Investigation note<input id="guidedNote" value="TX-00007 duplicates the original card posting."></label>';
   next='Review proposed correction';action=()=>{
    put('caseSelect',target[0]);selectCase();put('action','reverse');put('amount',el('guidedAmount').value);put('note',el('guidedNote').value);
    propose();if(!pending)throw Error(el('workflow-status').textContent);
   };
  }else{
   prompt='Review before posting';summary='Proposed reversal '+usd(-pending.receipt)+'. Projected balance '+usd(cents(inv[8])-pending.receipt)+'. This simulated sign-off is recorded in the audit history.';
   next='Simulate approval and post';action=()=>el('approve').click();
   fields=more('Review proposal note',escText(pending.note))+button('Edit proposal','editPending',false);
  }
 }else if(ar){
  const id='INV-11958',balNow=balances[id],open=disputed.has(id),was=logs.some(r=>r[1]===id&&r[2]==='Dispute opened');
  caption='Cash expected in 90 days';ref='AC-0458 · '+id;time='2 min';
  stage=open?1:was?2:0;done=stage===2;
  const actual=forecast90(sums(true)),base90=forecast90(sums());
  evidence=pair('Invoice · 99 days late',usd(balNow))+pair('Positive receivables',usd(totalAR()))+pair('Base before exclusions',usd(base90))+pair('Disputed forecast removed',usd(base90-actual))+pair('Eligible forecast',usd(actual),true);
  help='Base rates are illustrative. This invoice is over 90 days late, so 30% of its open balance enters the 90-day estimate. A dispute excludes it without erasing the debt. A promise is not cash.';
  history=logList(logs.filter(r=>r[1]===id).map(r=>r[2]+' · '+r[5]));
  prompt=done?'Forecast eligibility restored':open?'Keep the invoice open':'Count a disputed invoice?';
  summary=done?'The dispute is closed. Current expected cash is '+usd(actual)+'. The dispute actions did not post a receipt. Compare alternatives in Explore freely.':open?'The customer supplied the missing evidence. Resolve the dispute to restore eligible cash. The outstanding invoice never changed.':'The customer disputes this invoice. CASE-0577 also flags a remittance question in the opening billing file. Pause outreach while checking evidence. What should happen to expected cash?';
  if(!balNow){done=false;stage=0;prompt='This invoice has been paid';summary='There is no outstanding amount to dispute. Reset the session to repeat this case, or inspect the receipt in the full workspace.';next='Review payment history';action=()=>showMode(true)}
  else if(!done){
   next=open?'Resolve dispute after review':'Open dispute and update forecast';
   if(!open){bad='Write off the balance';reason='The dispute calls for investigation. There is no evidence that the full balance is uncollectible.'}
   fields='<label>Evidence note<input id="guidedNote" value="'+(open?'Supporting documents reviewed in this scenario.':'Hold for remittance review.')+'"></label>';
   action=()=>{
    if(!balNow)throw Error('The invoice was paid in free exploration. Reset to start again.');
    selected='AC-0458';put('scenario','Base');detail();put('invoice',id);put('action',open?'Dispute resolved':'Dispute opened');put('note',el('guidedNote').value);
    const n=logs.length;el('record').click();if(logs.length===n)throw Error(el('message').textContent);
   };
  }
 }else if(health){
  const c=claim(),s=snapshot(c),steps=['Verify eligibility','Correct denial','Resubmit claim','Post insurance payment','Post patient payment'];
  stage=!c.eligible?0:c.status==='Denied'?!c.corrected?1:2:!c.paid?3:!c.patientPaid?4:5;
  count=5;done=stage===5;time='2–3 min';ref='CL-0007 · Commercial';caption='Eligibility denial';
  evidence=pair('Status',s.status)+pair('Eligibility',s.eligibility)+pair('Insurer balance',usd(s.insurance))+pair('Patient balance',usd(s.patient))+pair('Claim outstanding',usd(s.ar),true)+pair('Total claim receivables',usd(sumOf(claims.map(bal))));
  history=logList(audit.filter(r=>r[0]===c.id).map(r=>r[1]+' · '+r[3]+' → '+r[4]+' · '+r[6]));
  help='Outstanding balance equals charges less adjustments and payments. A resubmission changes the workflow only. Payments cannot exceed the selected party’s balance. Use synthetic notes only.';
  prompt=done?'Both payments are recorded':steps[stage];
  summary=done?'Opening amount $1,888.36 → '+usd(s.ar)+'. Applied '+usd(c.paid)+' from the insurer and '+usd(c.patientPaid)+' from the patient. Each reduced only its own balance.':['The payer denied the claim because eligibility was unverified. Check the simulated coverage record first.','Coverage is verified. Clear the denial reason before sending the claim again.','The correction is ready. Resubmission should leave the outstanding amount unchanged.','The claim has been resubmitted. A simulated insurer remittance supports a $1.00 payment.','Apply the separate $1.00 simulated patient receipt. Watch which balance changes.'][stage];
  if(!stage){bad='Resubmit without verifying';reason='The eligibility issue is unresolved. Verify coverage and correct the denial first.'}
  if(!done){
   const note=['Synthetic plan coverage verified.','Corrected eligibility information.','Corrected claim resubmitted.','Modeled insurer remittance reviewed.','Modeled patient receipt reviewed.'][stage];
   fields='<label>Evidence note<input id="guidedNote" value="'+note+'"></label>'+(stage>=3?'<label>Receipt in USD<input id="guidedAmount" value="1.00" inputmode="decimal"></label>':'');
   next=steps[stage];action=()=>{selected=c.id;detail();put('action',next);put('amount',el('guidedAmount')?.value||'');put('note',el('guidedNote').value);const n=audit.length;el('apply').click();if(n===audit.length)throw Error(el('message').textContent)};
  }
 }else {
  stage=pilot;done=pilot===2;caption='Billing Email';ref='404 tickets · 8 weeks';
  evidence='First replies within eight hours · met / eligible'+bigChart()+pair('Open across all queues',queue().filter(t=>t.age!==null).length)+pair('Open 48+ hours',aged().length,true)+(pilot?agedList():'');
  help='SLA means service-level agreement. Email has an eight-hour first-response target. Open age measures time since intake, even when someone has replied.';
  prompt=['Which queue needs attention?','What should the lead test?','Two-week pilot proposed'][stage];
  summary=['Billing Email met 17 of 29 targets in weeks 1–4 and none of 36 in weeks 5–8. Inspect the tickets open for at least 48 hours.','All eight older tickets are Billing Email. Separate urgent first replies from older unresolved cases.','Aim to reduce aged tickets from 8 to at most 4 and reach 45% on-time replies. Check escalation volume and survey coverage. These are goals, not observed results.'][stage];
  if(!done){next=pilot?'Schedule two Billing Email reviews per day':'Inspect aged Billing Email cases';bad=pilot?'Add phone shifts immediately':'Start with phone volume';reason='The available evidence points to the Billing Email queue. No phone staffing shortage has been established.';action=()=>{if(!pilot)el('bottleneck').click();pilot++}}
 }
 guide.innerHTML=`<a class="jumpAction" href="#question">${done?"View result":"Go to step "+(stage+1)+" · "+prompt} ↓</a><div class="duo"><div class="pane"><div class="eyebrow">${ref}</div><h2>${caption}</h2>${evidence}${more('How to read this',help)}${history?more('Session history',history):''}</div><div class="pane"><progress aria-label="Case progress" value="${stage}" max="${count}"></progress><div class="eyebrow">${done?'Case complete':'Step '+(stage+1)+' of '+count} · ${time}</div><h2 id="question" tabindex="-1">${prompt}</h2><p>${summary}</p>${fields}<div class="actions">${done?button('Explore the full workspace','inspect'):button(next)}${bad?button(bad,'alternative',false):''}</div><div class="feedback" role="status" id="response"></div></div></div>`;
 if(revision&&el('guidedAmount')){put('guidedAmount',revision.amount);put('guidedNote',revision.note);revision=null}
 on('editPending',()=>{el('cancelProposal').click();verified=true;revision={amount:el('amount').value,note:el('note').value};draw(true)});
 on('inspect',()=>showMode(true));on('alternative',()=>{el('response').textContent=reason+' Try again.'});
 on('proceed',()=>{try{action();draw(true)}catch(e){el('response').textContent=e.message}});
 if(focus){jump('question');if(innerWidth<760)el('question').parentElement.scrollIntoView({block:'start'})}
}
function extensions(){
 if(bill){
  const tx=receipt(),inv=invoice('INV-10113'),c=exception('CASE-0028');
  const remaining=()=>cents(tx[6])+sumOf(data[2].filter(t=>t[4]==='Allocation out'&&t[5]===tx[0]).map(t=>cents(t[6])));
  const limit=()=>Math.min(remaining(),cents(inv[8]));
  const cash=()=>sumOf(data[2].slice(1).map(t=>cents(t[6])));
  extra.innerHTML=`<div class="duo"><div class="pane"><div class="eyebrow">Remittance matching · CASE-0028</div><h2>Allocate existing cash</h2>${pair('TX-00111 · ACH',money(tx[6]))}${pair('AC-0113 · INV-10113',money(inv[8]))}${pair('Receipt remaining',usd(remaining()),true)}<p>Match the supplied remittance to the open invoice before allocating. Both belong to AC-0113. A transfer must leave total receipt effects unchanged.</p>${more('Allocation history',logList(audit.filter(r=>r[1]===c[0]).map(r=>r[3]+' · '+r[4])))}</div>
  <div class="pane"><div class="eyebrow">Simulated approval</div><h2>Check the reference</h2>${limit()>0?`<label>Remittance instruction<select id="match"><option value="">Choose evidence</option><option value="other">AC-0007 · INV-10007</option><option value="AC-0113">AC-0113 · INV-10113</option></select></label><label>Allocation in USD<input id="allocation" inputmode="decimal" value="${(limit()/100).toFixed(2)}"></label>${button('Review transfer','allocate')}`:'No further allocation is available.'}<div id="matchResult" role="status"></div></div></div>`;
  let reviewed=null;
  const invalidate=()=>{reviewed=null;el('allocate').textContent='Review transfer';el('matchResult').textContent=''};
  for(const key of ['match','allocation'])if(el(key))el(key).oninput=invalidate;
  on('allocate',()=>{
   const feedback=el('matchResult'),v=amountInCents(el('allocation').value);
   if(pending){feedback.textContent='Approve or cancel the open case proposal below first.';return}
   if(tx[2]!==inv[1]||inv[0]!==c[1]||el('match').value!==tx[2]){feedback.textContent='Customer and invoice must match the remittance.';return}
   if(!Number.isSafeInteger(v)||v<=0||v>limit()){feedback.textContent='Use a positive amount up to '+usd(limit())+'.';return}
   if(reviewed!==v){reviewed=v;feedback.textContent='Move '+usd(v)+' to '+inv[0]+'. Projected open amount '+usd(cents(inv[8])-v)+'. Net new receipts $0.00.';el('allocate').textContent='Simulate approval';return}
   const before=cash(),key='ALLOC-'+(audit.length+1);
   log(c,'Proposed allocation',tx[0]+' · '+usd(v));
   data[2].push([key+'-OUT','',tx[2],'2026-12-08','Allocation out',tx[0],dollars(-v),0],[key+'-IN',inv[0],tx[2],'2026-12-08','Allocation in',tx[0],dollars(v),0]);
   c[4]=remaining()?'Investigating':'Resolved';c[8]='Matched '+tx[0]+' · '+usd(v)+' · residual '+usd(remaining());
   log(c,'Approved allocation',c[8]);refresh();options();extensions();
   el('matchResult').textContent='Posted '+usd(v)+'. Net change in receipt effects '+usd(cash()-before)+'. Control '+money(data[0][6][1])+'.';
  });
 }else if(ar){
  const a=accounts(),first=a.find(r=>r.id===selected)||a[0],second=a.filter(r=>r.id!==first?.id).sort((x,y)=>y.total-x.total)[0];
  const compare=t=>t?pair(t.id+' · '+usd(t.total),t.score+' points')+'<p>'+t.days+' days overdue at most · '+(100*t.late/t.total).toFixed(1)+'% past due. Points from age, overdue share and balance are '+[Math.min(60,t.days/2),25*t.late/t.total,Math.min(15,t.total/100000)].map(k=>k.toFixed(1)).join(' / ')+'.</p>':'';
  const net=sums(true),gross=sums();
  extra.innerHTML=`<div class="duo"><div class="pane"><div class="eyebrow">90 days · illustrative recovery</div><h2>Compare expected cash</h2>${pair('Disputed principal',usd(sumOf(gross)-sumOf(net)))}${pair('Conservative',usd(forecast90(net,.7)))}${pair('Base',usd(forecast90(net)),true)}${pair('Optimistic',usd(forecast90(net,1.2)))}${line('Base reduction from disputes '+usd(forecast90(gross)-forecast90(net))+'. Promises do not count as cash.')}</div><div class="pane"><div class="eyebrow">Select an account in the queue to compare</div><h2>Who needs a call?</h2>${compare(first)}${compare(second)}<p>Scores include disputed balances. Check remittance and disputes before outreach. A high score signals review priority, not probability of default.</p></div></div>`;
 }else if(health){
  const c=claims.find(t=>t.id===selected)||claim();
  const events=audit.filter(t=>t[0]===c.id);
  extra.innerHTML=`<div class="duo"><div class="pane"><div class="eyebrow">Claim timeline · ${c.id}</div><h2>${c.status}</h2>${pair('Insurer',usd(c.insurer-c.paid))}${pair('Patient',usd(c.patientDue-c.patientPaid))}${pair('Open balance',usd(bal(c)),true)}${logList(events.map(t=>t[1]+' · '+t[6]))}</div><div class="pane"><div class="eyebrow">Next action</div><h2>${c.status==='Denied'?(!c.eligible&&c.payer!=='Self-pay'?'Verify coverage':c.corrected?'Resubmit the claim':'Review the denial'):bal(c)?'Match the payment':'Balance cleared'}</h2><p>Review the selected claim in the investigation panel. Document synthetic evidence for each action. Verify remittance and the payer share before recording a payment.</p>${button('Go to investigation','investigate')}</div></div>`;
  on('investigate',()=>{selected=c.id;detail();jump('detail')});
 }else{
  const due=billingMail().filter(t=>t.age!==null&&t.responseHours===null&&t.age>=6);
  const qa=queue().filter(t=>t.category==='Technical'&&t.reopened&&t.age===null);
  extra.innerHTML=`<div class="duo"><div class="pane"><div class="eyebrow">Queue lead · Current snapshot</div><h2>Two priorities for this shift</h2>${pair('Unanswered Billing Email · 6+ hours',due.length)}${pair('All open tickets · 48+ hours',aged().length,true)}${more('Review unanswered cases',due.map(t=>pair(t.id,t.age+' h')).join('')||'None at this snapshot.')}${more('Review aged tickets',agedList())}${button('Filter aged Billing Email','reviewAged')}${more('Technical QA sample',logList(qa.slice(0,5).map(t=>t.id+' · reopened · '+t.resolutionHours+' h to close'))+'Check symptoms, attempted fixes and whether resolution was verified. Reopening alone does not prove a cause.')}</div><div class="pane"><div class="eyebrow">Staffing sensitivity · assumed inputs</div><h2>Plan a backlog sweep</h2><label>Minutes per aged ticket<input type="number" min="1" max="240" id="minutes" value="15"></label><label>Available staff<input type="number" min="1" max="100" id="staff" value="2"></label><p class="tip" id="capacity" role="status"></p><p>Assumes an even split and no arrivals. Test twice-daily reviews for two weeks. Monitor aged count, first replies, escalations and survey coverage.</p></div></div>`;
  on('reviewAged',()=>el('bottleneck').click());
  const calc=()=>{const m=+el('minutes').value,k=+el('staff').value;el('capacity').textContent=m&&k&&el('minutes').checkValidity()&&el('staff').checkValidity()?aged().length*m+' staff-minutes total · '+Math.ceil(aged().length/k)*m+' minutes for the busiest person.':'Enter 1–240 whole minutes and 1–100 staff.'};
  el('minutes').oninput=el('staff').oninput=calc;calc();
 }
}
if(bill){put('caseSelect','CASE-0002');selectCase()}
if(ar){selected='AC-0458';detail();put('invoice','INV-11958')}
if(health){selected='CL-0007';detail()}
for(const id of ['approve','record','apply','reset','queueRows','rows','propose'])el(id)?.addEventListener('click',()=>{if(id==='reset'){revision=null;draft=null;if(bill&&!audit.length)verified=false;}if(free)extensions()});
function start(){
 showMode(param.get('mode')==='free'||['#queue','#forecast','#work','#case-title'].includes(location.hash),false);
 if(location.hash)el(location.hash.slice(1))?.scrollIntoView();
}
if(support&&!queue().length)window.addEventListener('load',start,{once:true});else start();
})();
