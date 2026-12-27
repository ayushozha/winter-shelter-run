import {decode,nearby,solve,auditCSV,parseLog} from './route.mjs'
import {mapView} from './map.mjs'
const $=id=>document.getElementById(id)
const el=(tag,text,style='')=>{const a=document.createElement(tag);a.textContent=text;a.className=style;return a}
const btn=(text,click,style)=>{const b=el('button',text,style);b.onclick=click;return b}
const read=async p=>{const r=await fetch(p);if(!r.ok)throw Error('Data failed to load');return r.json()}
const [source,roads]=await Promise.all([read('./data/stops.json'),read('./data/streets.json')]).catch(err=>{
 $('stops').textContent='City data unavailable. Reconnect and refresh.';throw err
})
const stops=decode(source),byId=new Map(stops.map(s=>[s.id,s]))
const modes={shelter:'Shelter',none:'None',unsure:'Unsure'}
const map=mapView(stops,roads,i=>{active=i;render(false,true);if(innerWidth<=870)$('stops').children[i].scrollIntoView({block:'nearest'})})
let loop,active=0,log={},serial=1
const key='shelter-run-1'
let prev={}
try{prev=JSON.parse(localStorage.getItem(key))||{};log=parseLog(prev.log)}catch{}
function persist(){
 try{localStorage.setItem(key,JSON.stringify({log,serial,ids:loop.stops.map(s=>s.id),count:+$('count').value}))}
 catch{$('status').textContent='Storage unavailable · Export to keep'}
}
for(const d of [1,2,3,4,5,6,7,8,9,10,11,0])
 $('district').add(new Option(d?'District '+d:'Unassigned',d))
for(const n of [3,4,5,6,7,8,9,10])$('count').add(new Option(n+' stops',n))
$('count').value=prev.count>=3&&prev.count<=10?prev.count:6
if(Array.isArray(prev.ids)&&prev.ids.length&&prev.ids.length<=10&&prev.ids.every(id=>byId.has(id))&&new Set(prev.ids).size===prev.ids.length){
 loop=solve(prev.ids.map(id=>byId.get(id)))
 loop.stops=prev.ids.map(id=>byId.get(id))
 serial=Number.isInteger(prev.serial)?prev.serial:1
 render(true)
}else plan(byId.get('6549'),false,false)
if(innerWidth<=870)document.querySelector('.legend').open=false
function plan(origin,increment=true,exclude=true){
 if(increment)serial++
 loop=solve(nearby(stops,origin,+$('count').value,exclude?log:{}));active=0
 render(true);persist()
}
function remaining(){
 const origin=loop.stops[0]
 return stops.filter(s=>s.district===origin.district&&!log[s.id]&&!loop.stops.includes(s))
}
function render(reset=false,focus=false){
 const {stops:p,length}=loop,d=p[0].district
 $('district').value=d
 $('area').textContent=d===4?'Sunset District':d?'SF District '+d:'Unassigned'
 $('serial').textContent=String(serial).padStart(2,'0')
 $('km').textContent=(length/1000).toFixed(2)+' km'
 $('done').textContent=p.filter(s=>log[s.id]).length+' of '+p.length
 $('log').textContent='All checks ('+Object.keys(log).length+')'
 $('next').disabled=!remaining().length
 $('stops').replaceChildren(...p.map((s,i)=>{
   const li=el('li',''),status=log[s.id]?.status
   const pick=btn('',()=>{active=i;render(false,true)},'item'+(status?' done':''))
   const label=el('span',s.name)
   label.append(el('small','Stop '+s.id+(s.orientation?' · '+s.orientation:'')+(status?' / '+modes[status]:'')))
   pick.append(el('b',i+1),label);pick.setAttribute('aria-expanded',String(i===active))
   li.append(pick)
   if(i===active){
     const choices=el('div','','actions')
     for(const [id,name] of Object.entries(modes)){
       const b=btn(name,()=>{
         if(log[s.id]?.status===id)delete log[s.id]
         else log[s.id]={status:id,at:new Date().toISOString()}
         persist();render();$('mark-'+id).focus({preventScroll:true})
       })
       b.id='mark-'+id;b.setAttribute('aria-pressed',String(status===id));b.title=status===id?'Select again to remove this check':'Record '+name.toLowerCase()
       choices.append(b)
     }
     li.append(choices)
   }
   return li
 }))
 if(reset)$('stops').scrollTop=0
 if(focus){
   const item=$('stops').children[active]
   item.querySelector('button').focus({preventScroll:true})
   if(innerWidth>870)item.scrollIntoView({block:'nearest'})
 }
 map(p,active,log,reset);$('export').disabled=false
}
$('next').onclick=()=>{
 const other=remaining(),origin=loop.stops[0]
 const seed=nearby([origin,...other],origin,2)[1]
 if(seed)plan(seed)
}
$('district').onchange=()=>{
 const pool=stops.filter(s=>s.district===+$('district').value)
 plan(pool.find(s=>s.id==='6549'&&!log[s.id])||pool.find(s=>!log[s.id])||pool[0])
}
$('count').onchange=()=>plan(loop.stops[0],false,false)
function results(){
 const term=$('search').value.trim().toUpperCase()
 const matches=stops.filter(s=>(s.name+' '+s.id).includes(term)).sort((a,b)=>Number(b.id===term)-Number(a.id===term)).slice(0,12)
 const r=$('results');r.hidden=false
 r.replaceChildren(...matches.map(s=>{
   const b=btn(s.name,()=>{$('search').value='';r.hidden=true;plan(s)})
   b.append(el('small','Stop '+s.id+' · '+(s.district?'District '+s.district:'Unassigned')+(log[s.id]?' · '+modes[log[s.id].status]:'')))
   return b
 }))
 if(!matches.length)r.append(el('p','No match among stops with a blank shelter field.'))
}
$('search').oninput=results
$('search').onfocus=results
$('search').onkeydown=e=>{if(e.key==='Enter')$('results').querySelector('button')?.click()}
document.addEventListener('pointerdown',e=>{if(!$('find').contains(e.target))$('results').hidden=true})
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('results').hidden=true})
function download(points,name){
 const url=URL.createObjectURL(new Blob([auditCSV(points,log,source.date)],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.download='shelter-run-'+name+'.csv';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),4000)
}
$('export').onclick=()=>download(loop.stops,'loop-'+serial)
function modal(title,nodes){
 $('label').textContent=title;$('body').replaceChildren(...nodes);$('dialog').showModal()
}
$('log').onclick=()=>{
 const rows=Object.entries(log).filter(([id])=>byId.has(id)).sort((a,b)=>b[1].at.localeCompare(a[1].at))
 const list=rows.map(([id,v])=>{
   const node=el('div','','row')
   node.append(el('div',byId.get(id).name+' · '+id),btn(modes[v.status]+' ↗',()=>{$('dialog').close();plan(byId.get(id))}))
   return node
 })
 const save=btn('Export all checks',()=>download(rows.map(([id])=>byId.get(id)),'checks'),'dark')
 save.id='all';save.disabled=!rows.length
 modal('Field log',[el('p',rows.length?'Latest observation at each stop, newest first. Choose one to revisit.':'No checks recorded yet. Select a stop and record an observation.'),...list,save])
}
$('about').onclick=()=>{
 const muni=el('a','Muni Stops · '+source.date);muni.href='https://data.sf.gov/Transportation/Muni-Stops/i28k-bkz6'
 const roads=el('a','Streets · '+source.roads);roads.href='https://data.sf.gov/Geographic-Locations-and-Boundaries/Streets-Active-and-Retired/3psu-pn9h'
 modal('About the plan',[
   el('p','2,268 of 3,260 Muni stop records have no shelter value. A blank is an open question. Pick a street or stop ID to set the starting point.'),
   el('p','The planner selects nearby stops in the same district, spacing checks at least 75 metres apart when possible. It then finds the shortest straight-line loop through those stops and back to the start.'),
   el('p','Dashed lines show planning distances only. Check crossings, terrain, access and current conditions separately. No walking directions are provided.'),
   el('p','Use Shelter for a visible shelter, None for a confirmed absence and Unsure for an obstructed or uncertain check. Select the same answer again to undo it. Next loop starts from another unchecked stop.'),
   el('p','Export log includes the current plan. All checks combines observations across plans. Checks stay in this browser. Nothing is sent to the city.'),
   muni,el('br',''),roads,el('p','DataSF · Open Data Commons PDDL 1.0. Independent prototype.')
 ])
}
