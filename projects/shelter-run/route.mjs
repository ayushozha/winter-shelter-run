export const distance=(a,b)=>{
  const deg=Math.PI/180
  const dy=(b.lat-a.lat)*deg,dx=(b.lon-a.lon)*deg
  const h=Math.sin(dy/2)**2+Math.cos(a.lat*deg)*Math.cos(b.lat*deg)*Math.sin(dx/2)**2
  return 12742000*Math.asin(Math.sqrt(Math.min(1,h)))
}
export function decode({stops}){
  return stops.map(([id,name,district,lon,lat,orientation])=>({id,name,district,lon,lat,orientation}))
}
export function nearby(stops,origin,count,skip={}){
  if(!Number.isInteger(count)||count<1||count>10)throw RangeError('Choose 1–10 stops')
  const eligible=stops.filter(s=>s.district===origin.district&&s.id!==origin.id&&!Object.hasOwn(skip,s.id))
  const candidates=eligible.map(s=>[distance(s,origin),s]).sort((a,b)=>a[0]-b[0]||a[1].id.localeCompare(b[1].id))
  const picks=[origin],reserve=[]
  for(const [,s] of candidates){
    if(picks.length===count)break
    if(picks.some(t=>distance(s,t)<75))reserve.push(s)
    else picks.push(s)
  }
  return picks.concat(reserve.slice(0,count-picks.length))
}
// Exact closed tour within a fixed crew-sized batch. Start and end at node zero.
export function solve(points){
  const n=points.length
  if(!n||n>10)throw RangeError('One to ten points required')
  const distances=points.map(a=>points.map(b=>distance(a,b)))
  const all=(1<<n)-1,cache=new Map()
  function visit(i,used){
    if(used===all)return {length:distances[i][0],order:[]}
    const key=used*n+i
    if(cache.has(key))return cache.get(key)
    let best={length:Infinity,order:[]}
    for(let next=1;next<n;next++){
      if(used&1<<next)continue
      const path=visit(next,used|1<<next)
      const length=distances[i][next]+path.length
      if(length<best.length)best={length,order:[next,...path.order]}
    }
    cache.set(key,best)
    return best
  }
  const {length,order}=visit(0,1)
  return {length,stops:[points[0],...order.map(i=>points[i])]}
}
export function auditCSV(points,log,sourceDate){
  const row=items=>items.map(v=>{
    const str=String(v)
    return '"'+(/^[\s]*[=+@-]/.test(str)&&!Number.isFinite(+str)?"'":'')+str.replaceAll('"','""')+'"'
  }).join(',')
  const header=['sequence','stop_id','street','orientation','district','latitude','longitude','source_date','source_shelter','observation','recorded_utc']
  return [row(header),...points.map((p,i)=>row([i+1,p.id,p.name,p.orientation,p.district||'',p.lat,p.lon,sourceDate,'missing',log[p.id]?.status||'unchecked',log[p.id]?.at||'']))].join('\r\n')+'\r\n'
}
export function parseLog(input){
  const result={}
  if(!input||typeof input!=='object')return result
  for(const [key,v] of Object.entries(input)){
    if(/^\d+$/.test(key)&&['shelter','none','unsure'].includes(v?.status)&&typeof v.at==='string'&&Number.isFinite(Date.parse(v.at)))
      result[key]={status:v.status,at:new Date(v.at).toISOString()}
  }
  return result
}
