import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {distance,nearby,solve,decode,auditCSV,parseLog} from './route.mjs'
const source=JSON.parse(readFileSync(new URL('./data/stops.json',import.meta.url)))
const stops=decode(source),sunset=stops.find(s=>s.id==='6549')
test('only missing shelter fields enter the queue',()=>{
  assert.equal(stops.length,2268)
  assert.equal(Object.values(source.counts).reduce((a,b)=>a+b),3260)
  assert.equal(new Set(stops.map(s=>s.id)).size,stops.length)
  assert.equal(stops.filter(s=>!s.district).length,22)
  assert.ok(stops.every(s=>Number.isFinite(s.lon)&&Number.isFinite(s.lat)))
})
test('spherical distance and closed loop',()=>{
  const a={lat:0,lon:0},b={lat:1,lon:0}
  assert.ok(Math.abs(distance(a,b)-111194.93)<.1)
  assert.equal(solve([a,b]).length,2*distance(a,b))
  assert.equal(solve([a]).length,0)
  assert.throws(()=>solve([]))
  assert.throws(()=>solve(Array(11).fill(a)))
})
test('first pass spreads checks, next batch skips observations and respects districts',()=>{
  const p=nearby(stops,sunset,10)
  assert.equal(p[0],sunset)
  for(const s of p)for(const t of p)if(s!==t)assert.ok(distance(s,t)>=75)
  const skipped=Object.fromEntries(p.map(x=>[x.id,1]))
  const other=nearby(stops,stops.find(s=>s.district===4&&!skipped[s.id]),10,skipped)
  assert.ok(other.every(x=>x.district===4&&!skipped[x.id]))
  assert.equal(nearby([sunset],sunset,8).length,1)
  assert.equal(nearby(stops,sunset,1).length,1)
})
test('compare exact solver with all permutations on 7 stops in three districts',()=>{
  for(const d of [4,7,10]){
    const origin=stops.find(s=>s.district===d),p=nearby(stops,origin,7)
    function best(x,others){
      return others.length?Math.min(...others.map(y=>distance(x,y)+best(y,others.filter(z=>z!==y)))):distance(x,origin)
    }
    const path=solve(p)
    assert.ok(Math.abs(path.length-best(origin,p.slice(1)))<1e-6)
    assert.equal(new Set(path.stops).size,7)
  }
})
test('file distinguishes unsure, unchecked, and absent. Ignore malformed storage',()=>{
  const s=nearby(stops,sunset,3),at='2026-12-27T19:01:00.000Z'
  const log=parseLog({[s[0].id]:{status:'unsure',at},[s[1].id]:{status:'none',at},'9':{status:'bad',at}})
  assert.equal(Object.keys(log).length,2)
  const csv=auditCSV(s,log,source.date)
  assert.match(csv,/"missing","unsure"/)
  assert.match(csv,/"missing","none"/)
  assert.match(csv,/"missing","unchecked"/)
  assert.match(auditCSV([{...sunset,name:'=HYPERLINK("demo")'}],log,source.date),/"'=HYPERLINK/)
})
