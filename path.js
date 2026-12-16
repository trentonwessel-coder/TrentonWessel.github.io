const outcomes={"billing": "Trace TX-00007 to INV-10007. The second posting creates a credit even when the ledger balances. The reversal corrects the posting without sending cash.", "receivables": "Compare the 90-day Base estimates before and during the dispute. At the opening balance, the expected cash reduction is $1,037.65. A prior payment changes this amount.", "healthcare": "Review the claim history. Eligibility correction and resubmission leave the balance unchanged. The two payment sources reduce separate obligations.", "support": "Compare first replies within target across the two periods. Use the eight aged cases to define a two-week pilot and monitor escalation volume.", "orders": "Compare the ordered and packed quantities, assign the shortage to the warehouse and set a follow-up before the shipping deadline.", "catalog": "Compare the approved and listed prices. Quarantine the conflicting row and validate the corrected value before allowing it through."};
(()=>{
 const role=new URLSearchParams(location.search).get('role'),k=document.body.dataset.case;
 if(Object.hasOwn(window.portfolioRoutes,role)){
  const route=window.portfolioRoutes[role],index=route.indexOf(k);
  const next=document.querySelector('.library a:last-child');
  if(next){
    const to=route[index+1];
    if(index>=0&&to){
      next.href=to+'.html?role='+role;
      next.textContent='Next · '+document.querySelector('.caseRail [href="'+to+'.html"]').textContent;
    }else{next.href='index.html?role='+role+'#projects';next.textContent='Back to selected work →'}
  }
  document.querySelectorAll('a[href="index.html#projects"]').forEach(a=>a.href='index.html?role='+role+'#projects');
  document.querySelectorAll('.caseRail a').forEach(a=>a.href+='?role='+role);
  document.querySelector('.identity').href='index.html?role='+role;
 }
 const area=document.getElementById('lesson');
 function append(){
  if(area.querySelector('#outcome')||!area.textContent.includes('Case complete'))return;
  const x=document.createElement('div');x.id='outcome';x.className='tip';x.innerHTML='<strong>Skill check · '+document.querySelector('h1').textContent+'</strong><br>'+outcomes[k];area.append(x);
 }
 new MutationObserver(append).observe(area,{childList:true});append();
})();
