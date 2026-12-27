// Local projection in metres for drawing only. Use spherical distances in the solver.
const X=lon=>(lon+122.44)*88020
const Y=lat=>-(lat-37.76)*111200
export function mapView(data,streets,onSelect){
 const canvas=document.querySelector('#canvas'),pins=document.querySelector('#markers')
 const c=canvas.getContext('2d'),nearby=data.map(p=>[X(p.lon),Y(p.lat)])
 let w,h,sc,x,y,drag=null,path=[]
 const roads=streets.map(([label,kind,...v])=>{
   const p=[]
   for(let i=0;i<v.length;i+=2)p.push([v[i]*.8802,-v[i+1]*1.112])
   return {p,label,kind}
 })
 const view=([a,b])=>[(a-x)*sc+w/2,(b-y)*sc+h/2]
 function fit(){
   if(!path.length)return
   const xx=path.map(s=>X(s.lon)),yy=path.map(s=>Y(s.lat))
   const dx=Math.max(...xx)-Math.min(...xx),dy=Math.max(...yy)-Math.min(...yy)
   sc=Math.min((w<740?w-128:w-310)/Math.max(200,dx),(h<550?h-175:h-310)/Math.max(250,dy),2.15)
   x=(Math.min(...xx)+Math.max(...xx))/2+(w<740?10:0)/sc
   y=(Math.min(...yy)+Math.max(...yy))/2-(w<740?8:0)/sc
   paint()
 }
 function paint(){
   c.fillStyle='#fbf2df';c.fillRect(0,0,w,h)
   const names=new Map()
   for(const {p,label,kind} of roads){
     if(Math.abs(p[0][0]-x)*sc>w/2+2100*sc||Math.abs(p[0][1]-y)*sc>h/2+2100*sc)continue
     const [ax,ay]=view(p[0]),[bx,by]=view(p.at(-1))
     if(Math.min(ax,bx)>w+120||Math.max(ax,bx)<-120||Math.min(ay,by)>h+120||Math.max(ay,by)<-120)continue
     const major=Number(kind)>0&&Number(kind)<4
     c.lineWidth=major?Math.min(12,4+5*sc):Math.min(3,.8+.9*sc)
     c.strokeStyle=major?'#d7c8b3':'#cbbfae'
     c.beginPath();c.moveTo(ax,ay)
     for(let i=1;i<p.length;i++)c.lineTo(...view(p[i]))
     c.stroke()
     let theta=Math.atan2(by-ay,bx-ax)
     if(Math.abs(theta)>Math.PI/2)theta+=Math.PI
     const midX=(ax+bx)/2,midY=(ay+by)/2
     if(!label||label==='UNKNOWN'||label.length>27||midX<27||midX>w-27||midY<24||midY>h-20)continue
     const rank=Math.abs(midX-w*.5)+Math.abs(midY-h*.5)-180*Number(major)
     if(!names.has(label)||names.get(label).rank>rank)names.set(label,{theta,midX,midY,rank})
   }
   const markers=path.map(p=>view([X(p.lon),Y(p.lat)]))
   c.lineJoin='round';c.lineCap='round'
   for(const [a,b] of nearby){
     const [u,v]=view([a,b])
     if(u<0||u>w||v<0||v>h)continue
     c.beginPath();c.arc(u,v,sc<.45?2.7:4.6,0,Math.PI*2);c.fillStyle='#877b69';c.fill();c.lineWidth=1.6;c.strokeStyle='#fff';c.stroke()
   }
   const labels=[]
   for(const [label,{theta,midX:u,midY:v}] of [...names.entries()].sort((a,b)=>a[1].rank-b[1].rank)){
     if(markers.some(([a,b])=>Math.hypot(a-u,b-v)<76)||labels.some(([a,b])=>Math.hypot(a-u,b-v)<(w<600?88:142)))continue
     c.save();c.translate(u,v);c.rotate(theta)
     c.font='bold '+(w<600?10:13)+'px Consolas,monospace';c.letterSpacing='1.9px';c.textAlign='center'
     c.fillStyle='#fbf2df';c.fillRect(-c.measureText(label).width/2-4,-10,c.measureText(label).width+8,20)
     c.fillStyle='#36352f';c.fillText(label,0,4);c.restore();labels.push([u,v])
   }
   c.beginPath();markers.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.closePath()
   c.strokeStyle='#fffdf8';c.lineWidth=8;c.stroke()
   c.setLineDash([10,9]);c.strokeStyle='#f7520b';c.lineWidth=w<600?3:4;c.stroke();c.setLineDash([])
   const occupied=[]
   for(let i=0;i<markers.length;i++){
     let [u,v]=markers[i],a=u,b=v
     const distance=w<600?35:47
     for(let j=0;j<48&&occupied.some(([r,s])=>Math.hypot(r-u,s-v)<distance);j++){
       const radius=distance*(1+Math.floor(j/12))
       u=a+Math.sin(j*Math.PI/6)*radius;v=b-Math.cos(j*Math.PI/6)*radius
     }
     if(u!==a||v!==b){c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.strokeStyle='#5e504b';c.lineWidth=1;c.stroke()}
     const btn=pins.children[i];btn.style.left=u+'px';btn.style.top=v+'px';occupied.push([u,v])
   }
   const meters=[10,20,50,100,200,500,1000,2000,5000].filter(m=>m*sc<Math.min(w*.24,132)).pop()||10
   const bar=document.querySelector('#scale');bar.style.width=meters*sc+'px';bar.textContent=meters>=1000?meters/1000+' km':meters+' m'
 }
 const resize=()=>{
   const dpr=Math.min(devicePixelRatio||1,2)
   w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*dpr;canvas.height=h*dpr;c.setTransform(dpr,0,0,dpr,0,0)
   fit()
 }
 new ResizeObserver(resize).observe(canvas);resize()
 document.querySelector('#plus').onclick=()=>{sc=Math.min(4,sc*1.4);paint()}
 document.querySelector('#minus').onclick=()=>{sc=Math.max(.004,sc/1.4);paint()}
 document.querySelector('#fit').onclick=fit
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,x,y]}
 canvas.onpointermove=e=>{if(drag){x=drag[2]+(drag[0]-e.clientX)/sc;y=drag[3]+(drag[1]-e.clientY)/sc;paint()}}
 canvas.onlostpointercapture=()=>drag=null
 return (points,index,checks,reset)=>{
   path=points
   pins.replaceChildren(...points.map((p,i)=>{
     const b=document.createElement('button')
     b.textContent=i+1;b.title=p.name+' · '+p.id
     b.setAttribute('aria-label','Show stop '+(i+1)+', '+b.title)
     b.classList.toggle('active',i===index);b.classList.toggle('done',!!checks[p.id])
     b.onclick=()=>onSelect(i)
     return b
   }))
   if(reset)fit()
   else paint()
 }
}
