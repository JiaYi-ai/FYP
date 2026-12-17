import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../data.js',import.meta.url),'utf8')+'\n'+readFileSync(new URL('../worker.mjs',import.meta.url),'utf8');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))).default;
const memory=new DatabaseSync(':memory:');
const env={DB:{prepare(sql){let st=memory.prepare(sql),args=[];return {
 bind(...a){args=a;return this},run(){return {success:true,meta:st.run(...args)}},all(){return {results:st.all(...args)}}}}}};
async function query(x,write=false,code=200){
 const req=new Request('https://isolated.invalid/api/'+(write?'choices':'stats?'+new URLSearchParams(x)),write?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(x)}:{});
 const res=await worker.fetch(req,env);
 assert.equal(res.status,code,JSON.stringify(x));
 assert.match(res.headers.get('Cache-Control'),/no-store/);
 return res.json()
}
const demo={game:'detective',version:'1.0',node:'N01'};
const player='f'.repeat(32);
const base={game:'bear_pizza',version:'1.01',node:'N01'};
const event={...base,build:"24360185",eventId:'a'.repeat(32),player,choice:'C2',availableChoices:['C1','C2','C3','C4','C5']};
assert.equal((await query(base)).total,0);
assert.equal((await query({...demo,player,choice:'C1'},true)).recorded,true);
assert.equal((await query({...demo,player,choice:'C2'},true)).recorded,false);
const receipts=await Promise.all(Array.from({length:25},()=>query(event,true)));
assert.equal(receipts.filter(x=>x.recorded).length,1);
for(const bad of [{node:'N00'},{version:'1.0'},{choice:'C8'},{availableChoices:[]},{availableChoices:['C2','C2']},{player:1},{eventId:'x'},{build:'wrong'}])
 await query({...event,...bad},true,400);
const unlocked=[...event.availableChoices,'C8'];
assert.equal((await query({...event,choice:'C8',availableChoices:unlocked,eventId:'2'.repeat(32)},true)).recorded,false);
assert.equal((await query({...event,player:'d'.repeat(32)},true)).recorded,false);
assert.equal((await query({...event,player:'b'.repeat(32),eventId:'c'.repeat(32),choice:'C8',availableChoices:unlocked},true)).recorded,true);
let rows=await query(base);assert.equal(rows.total,2);assert.equal(rows.rows[1].pct,50);
rows=await query({...base,menu:unlocked.join(',')});assert.equal(rows.total,1);assert.equal(rows.rows[5].choice,'C8');assert.equal(rows.rows[5].pct,100);
await query({...base,menu:'C1'},false,400);
assert.equal((await query(demo)).rows[0].votes,1);
const games=JSON.parse(readFileSync(new URL('../data.js',import.meta.url),'utf8').split('=')[1].trim().slice(0,-1));
for(const game of games)for(const node of game.nodes){
 const spec={game:game.id,version:game.version,node:node.id};const r=await query(spec);assert.equal(r.rows.length,node.choices.length);
 for(const ids of node.menus??[]){assert.deepEqual((await query({...spec,menu:ids.join(',')})).rows.map(r=>r.choice),ids)}
}
assert.equal(memory.prepare('select * from menu_choices where player=?').all(player).length,0);
memory.close();assert.equal((await query(base,false,503)).error,"unavailable");
console.log("PASS isolated SQLite, 4 games, 19 decisions, retries x25, versions, hidden choices, distinct cohorts, invalid votes, outages");