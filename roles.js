(()=>{
const q=s=>document.querySelector(s),grid=q('.samples'),cards=[...grid.children];
const sets=window.portfolioRoutes;
const stories={
 billing:['One invoice.<br>Two payments?','Try the billing case','Invoice / INV-10007','Card payment review',['Original invoice','$3,076.98'],['Apr 28 · TX-00006','$3,076.98'],['Jun 07 · TX-00007','$3,076.98'],['Invoice balance','−$3,076.98']],
 orders:['Four ordered.<br>Two packed.','Review the order','Order / ORD-4101','Shipment check',['Item','Desk lamp'],['Units ordered','4'],['Units packed','2'],['Time to ship','2 hours']],
 healthcare:['Claim denied.<br>What comes next?','Review the claim','Claim / CL-0007','Eligibility review',['Status','Denied'],['Insurer share','$1,420.71'],['Patient share','$467.65'],['Balance','$1,888.36']],
 support:['Eight tickets.<br>One bottleneck.','Inspect the queue','Support / Billing Email','Response targets',['Intake','404 tickets'],['Open','16 tickets'],['Open 48+ hours','8 tickets'],['On time · weeks 5–8','0 of 36']],
 catalog:['One price.<br>Two versions.','Audit a listing','Catalog / ROW-01','Price verification',['Item','Desk lamp'],['Approved price','$24.99'],['Listed price','$14.99'],['Difference','$10.00']]
};
const labels={featured:'Featured work',finance:'Finance & accounting',operations:'Operations & administration',healthcare:'Healthcare & insurance',support:'Customer support',analytics:'Quality & analytics',all:'All six work samples'};
function choose(role,update=false){
 if(!Object.hasOwn(sets,role))role='featured';
 const list=sets[role],key=list[0],[headline,label,ref,title,...pairs]=stories[key];
 document.querySelectorAll('[data-role]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.role===role));
 q('.hero h1').innerHTML=headline;q('.hero .go').href=key+'.html?role='+role;q('.hero .go').textContent=label+' →';
 q('.slip').innerHTML='<div class="eyebrow">'+ref+'</div><h2>'+title+'</h2>'+pairs.map(([k,v])=>'<div class="pair">'+k+'<b>'+v+'</b></div>').join('');
 q('#listTitle').textContent=labels[role];
 document.querySelectorAll('.matrix a').forEach(a=>{const u=new URL(a.href);u.searchParams.set('role',role);a.href=u.href});
 cards.forEach(c=>{c.hidden=!list.includes(c.dataset.key);c.querySelector('.go').href=c.dataset.key+'.html?role='+role;c.querySelector('details').open=false});
 list.forEach(k=>grid.append(cards.find(c=>c.dataset.key===k)));
 q('#seeAll').textContent=role==='all'?'Show featured projects':'View all six projects →';
 if(update){const u=new URL(location.href);u.searchParams.set('role',role);u.hash='';try{history.replaceState(null,'',u)}catch{}}
}
document.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>choose(b.dataset.role,true));
q('#seeAll').onclick=e=>{e.preventDefault();choose(q('[data-role="all"]').getAttribute('aria-pressed')==='true'?'featured':'all',true);q('#projects').scrollIntoView()};
choose(new URLSearchParams(location.search).get('role'));
})();
