(()=>{
const q=s=>document.querySelector(s),grid=q('.samples'),cards=[...grid.children];
const sets=window.portfolioRoutes;
const labels={featured:'Featured projects',finance:'Finance & accounting',operations:'Operations & administration',healthcare:'Healthcare & insurance',support:'Customer support',analytics:'Quality & analytics',all:'All six projects'};
function choose(role,update=false){
 if(!Object.hasOwn(sets,role))role='featured';
 const list=sets[role];
 document.querySelectorAll('[data-role]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.role===role));
 document.querySelectorAll('.panel a').forEach(a=>{const u=new URL(a.href);u.searchParams.set('role',role);a.href=u.href});
 document.querySelectorAll('nav a[href*="#"]').forEach(a=>{if(!a.getAttribute('href').startsWith('#')) a.href=new URL(a.href).hash});
 q('#seeAll').href='index.html?role='+(role==='all'?'featured':'all')+'#projects';
 q('#listTitle').textContent=labels[role];
 document.querySelectorAll('.matrix a').forEach(a=>{const u=new URL(a.href);u.searchParams.set('role',role);a.href=u.href});
 cards.forEach(c=>{c.hidden=!list.includes(c.dataset.key);c.querySelector('.go').href=c.dataset.key+'.html?role='+role;c.querySelector('details').open=false});
 list.forEach(k=>grid.append(cards.find(c=>c.dataset.key===k)));
 q('#seeAll').textContent=role==='all'?'Show featured projects':'View all six projects →';
 if(update){const u=new URL(location.href);u.searchParams.set('role',role);u.hash='projects';try{history.replaceState(null,'',u)}catch{}}
}
document.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>choose(b.dataset.role,true));
q('#seeAll').onclick=e=>{e.preventDefault();choose(q('[data-role="all"]').getAttribute('aria-pressed')==='true'?'featured':'all',true);q('#projects').focus({preventScroll:true});q('#projects').scrollIntoView()};
choose(new URLSearchParams(location.search).get('role'));
})();
