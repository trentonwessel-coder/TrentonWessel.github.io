(() => {
'use strict';
const by=id=>document.getElementById(id), grid=by('grid'), books=window.bookData;
if(!books){by('value').textContent='Extract the full website folder before opening this page.';return}
let sheet, page, filtered, active, cache;
const size=50, letter=c=>String.fromCharCode(65+c);
const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const hdr={Controls:[3,8],QA:[3,9],Dictionary:[2],Recommendations:[2],Summary:[]};
function display(i,j){
 const v=sheet.rows[i][j];
 if(v==null)return '';
 switch(sheet.formats[[i,j]]){
  case 'usd':return dollars.format(v);
  case 'percent':return (100*v).toFixed(1)+'%';
  case 'decimal':return v.toFixed(2);
  default:return typeof v==='boolean'?String(v).toUpperCase():String(v);
 }
}
function inspect(cell,focus=false){
 if(!cell)return;
 if(active){active.classList.remove('active');active.tabIndex=-1}
 active=cell;cell.classList.add('active');cell.tabIndex=0;
 const key=[+cell.dataset.i,+cell.dataset.j];
 by('coord').textContent=letter(key[1])+(key[0]+1);
 const f=sheet.formulas[key],val=display(...key);
 by('value').textContent=f?f+'   →   '+(val||'Blank'):(val||'Blank cell');
 if(focus){cell.focus({preventScroll:true});cell.scrollIntoView({block:'nearest',inline:'nearest'});if(cell.offsetTop<grid.scrollTop+40)grid.scrollTop=cell.offsetTop-40;if(cell.offsetLeft<grid.scrollLeft+54)grid.scrollLeft=cell.offsetLeft-54}
}
function render(target,col=0,focus=false){
 const rows=filtered.slice(page*size,(page+1)*size), total=filtered.length;
 by('status').textContent=total?(page*size+1)+'–'+(page*size+rows.length)+' of '+total.toLocaleString('en-US')+' rows':'0 rows';
 by('prevRow').disabled=page===0;by('nextRow').disabled=(page+1)*size>=total;
 grid.replaceChildren();active=null;
 if(!rows.length){by('coord').textContent='—';by('value').textContent='No matching rows. Clear the search to see all records.';return}
 const table=document.createElement('table');if(sheet.widths.length===2||sheet.name==='Summary')table.className='compact';table.setAttribute('aria-label',sheet.name);
 const heads=table.createTHead().insertRow(),body=table.createTBody();
 function th(row,text,scope){const h=document.createElement('th');h.scope=scope;h.textContent=text;row.append(h)}
 th(heads,'#','col');sheet.widths.forEach((_,j)=>th(heads,letter(j),'col'));
 const headings=sheet.name==='Dashboard'&&sheet.widths.length>2?[4,19,34,44]:(hdr[sheet.name]||[1]);
 // Preserve the field labels when the original title row is filtered out.
 const rowKey=({Controls:7,QA:8,Dictionary:1,Recommendations:1})[sheet.name]??0;
 if(rows[0]>rowKey && !['Summary','Dashboard'].includes(sheet.name)){
  const row=table.tHead.insertRow();row.className='stickyNames';th(row,'Field','col');
  sheet.widths.forEach((_,j)=>th(row,display(rowKey,j),'col'));
 }
 for(const i of rows){
  const tr=body.insertRow();th(tr,i+1,'row');
  if(headings.includes(i+1))tr.className='heading';
  sheet.widths.forEach((w,j)=>{
   const td=tr.insertCell(),v=sheet.rows[i][j];
   td.dataset.i=i;td.dataset.j=j;td.tabIndex=-1;td.textContent=display(i,j);
   td.style.minWidth=Math.min(innerWidth<600?212:390,Math.max(104,28+w*7.6))+'px';
   if(typeof v==='number')td.className='numeric';
   if(sheet.formulas[[i,j]])td.classList.add('computed');
  });
 }
 grid.append(table);grid.style.scrollPaddingTop=(table.tHead.offsetHeight+4)+'px';grid.scrollTop=grid.scrollLeft=0;
 inspect(grid.querySelector('td[data-i="'+(target??rows[0])+'"][data-j="'+col+'"]'),focus);
}
function search(){
 const q=by('findRows').value.trim().toLowerCase();
 filtered=sheet.rows.map((_,i)=>i).filter(i=>!q||(cache[i]??=sheet.rows[i].map((v,j)=>display(i,j)+' '+(v??'')).join(' ').toLowerCase()).includes(q));
 page=0;render();
}
function open(index){
 sheet=books[index];cache=[];by('findRows').value=by('ref').value='';
 Array.from(by('sheets').children).forEach((btn,i)=>btn.setAttribute('aria-pressed',i===index));
 search();
}
books.forEach((data,i)=>{
 const btn=document.createElement('button');btn.textContent=data.name;
 btn.onclick=()=>open(i);by('sheets').append(btn);
});
by('findRows').oninput=search;
by('prevRow').onclick=()=>{page--;render();if(!page)by('nextRow').focus()};
by('nextRow').onclick=()=>{page++;render();if(by('nextRow').disabled)by('prevRow').focus()};
by('address').onsubmit=e=>{
 e.preventDefault();const m=/^([A-Z])([1-9]\d*)$/.exec(by('ref').value.toUpperCase().trim());
 if(!m||m[1]>letter(sheet.widths.length-1)||+m[2]>sheet.rows.length){
  by('value').textContent='Enter a cell from A1 to '+letter(sheet.widths.length-1)+sheet.rows.length+'.';by('ref').focus();return;
 }
 by('findRows').value='';filtered=sheet.rows.map((_,i)=>i);
 const r=+m[2]-1;page=Math.floor(r/size);render(r,m[1].charCodeAt(0)-65,true);
};
grid.onclick=e=>{const cell=e.target.closest('td');if(cell)inspect(cell,true)};
grid.onkeydown=e=>{
 if(!active||!e.target.matches('td'))return;
 const dir={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];
 if(!dir)return;
 e.preventDefault();
 const r=filtered.indexOf(+active.dataset.i)+dir[0], c=+active.dataset.j+dir[1];
 if(r<0||r>=filtered.length||c<0||c>=sheet.widths.length)return;
 if(page!==Math.floor(r/size)){page=Math.floor(r/size);render(filtered[r],c,true)}
 else inspect(grid.querySelector('td[data-i="'+filtered[r]+'"][data-j="'+c+'"]'),true);
};
open(0);
})();
