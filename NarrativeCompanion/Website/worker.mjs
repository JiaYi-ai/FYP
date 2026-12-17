// One anonymous installation per game, version and decision. Never seed counts.
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store, max-age=0'}});
let initialized;
async function database(db) {
  if (!initialized) initialized=(async()=>{
    await db.prepare(`CREATE TABLE IF NOT EXISTS first_choices (
      player TEXT NOT NULL, game TEXT NOT NULL, version TEXT NOT NULL,
      node TEXT NOT NULL, choice TEXT NOT NULL,
      PRIMARY KEY(game,version,node,player)
    ) WITHOUT ROWID`).run();
    // Separate table keeps existing demo clients and historical votes intact.
    await db.prepare(`CREATE TABLE IF NOT EXISTS menu_choices (
      player TEXT NOT NULL, game TEXT NOT NULL, version TEXT NOT NULL,
      node TEXT NOT NULL, choice TEXT NOT NULL, menu TEXT NOT NULL,
      event_id TEXT NOT NULL, received_at INTEGER NOT NULL,
      PRIMARY KEY(game,version,node,player), UNIQUE(game,version,event_id)
    ) WITHOUT ROWID`).run();
  })().catch(err=>{initialized=null;throw err});
  await initialized;
  return db;
}
const id32=v=>typeof v==='string' && /^[a-f0-9]{32}$/.test(v);
async function choices(request,url,env) {
  const write=url.pathname==='/api/choices';
  if(request.method!==(write?'POST':'GET'))return json({error:'method'},405);
  let data=Object.fromEntries(url.searchParams);
  if(write){
    if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return json({error:'type'},415);
    if(Number(request.headers.get('content-length')||0)>1024)return json({error:'size'},413);
    const body=await request.arrayBuffer();
    if(body.byteLength>1024)return json({error:'size'},413);
    try{data=JSON.parse(new TextDecoder().decode(body))}catch{return json({error:'body'},400)}
  }
  const {game,version,node,player,choice,availableChoices,eventId,build}=data||{};
  const entry=games.find(g=>g.id===game&&g.version===version);
  const spec=entry?.nodes.find(n=>n.id===node);
  if(!spec)return json({error:'decision'},400);
  let menu='';
  if(write&&spec.menus){
    if(!id32(eventId)||build!==entry.build||!Array.isArray(availableChoices)||
       !availableChoices.every(v=>typeof v==='string'&&spec.choices.includes(v)))return json({error:'context'},400);
    menu=availableChoices.join(',');
    if(!menu)return json({error:'empty'},400);
  }else if(!write)menu=url.searchParams.get('menu')||'';
  const visible=menu?spec.menus?.find(m=>m.join(',')===menu):spec.choices;
  if(!visible)return json({error:'menu'},400);
  if(write&&(!id32(player)||!visible.includes(choice)))return json({error:'choice'},400);
  const db=await database(env.DB);
  if(write){
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode([game,version,node,player].join('/')));
    const key=btoa(String.fromCharCode(...new Uint8Array(digest)));
    const result=spec.menus
      ? await db.prepare('INSERT OR IGNORE INTO menu_choices (player,game,version,node,choice,menu,event_id,received_at) VALUES (?,?,?,?,?,?,?,?)')
          .bind(key,game,version,node,choice,menu,eventId,Date.now()).run()
      : await db.prepare('INSERT OR IGNORE INTO first_choices (player,game,version,node,choice) VALUES (?,?,?,?,?)')
          .bind(key,game,version,node,choice).run();
    if(!result.success)throw Error('database');
    return json({ok:true,recorded:result.meta.changes===1});
  }
  const table=spec.menus?'menu_choices':'first_choices';
  const query='SELECT choice,count(*) AS votes FROM '+table+' WHERE game=? AND version=? AND node=?'+(menu?' AND menu=?':'')+' GROUP BY choice';
  const args=[game,version,node];if(menu)args.push(menu);
  const {results}=await db.prepare(query).bind(...args).all();
  if(!Array.isArray(results)||results.some(r=>!visible.includes(r.choice)||!Number.isSafeInteger(r.votes)||r.votes<0))throw Error('invalid counts');
  const total=results.reduce((acc,r)=>acc+r.votes,0);
  const rows=visible.map(choice=>{
    const votes=results.find(row=>row.choice===choice)?.votes||0;
    return {choice,votes,pct:total?Math.round(votes*1000/total)/10:0};
  });
  return json({game,version,node,menu,total,asOf:Date.now(),rows});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/choices' || url.pathname === '/api/stats') {
      let response;
      try { response = await choices(request, url, env); }
      catch { response = json({error:'unavailable'},503); }
      if (url.pathname === '/api/stats' && request.method === 'GET') {
        response.headers.set('Access-Control-Allow-Origin', 'https://jiayi-ai.github.io');
      }
      return response;
    }
    const path = url.pathname === '/' ? '/index.html' : url.pathname;
    if (!Object.hasOwn(assets, path)) return new Response('Not found', {status:404});
    const file = assets[path];
    const headers = {'Content-Type':file.type, 'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'};
    if (file.type === 'application/zip') headers['Content-Disposition'] = 'attachment; filename="' + path.split('/').pop() + '"';
    return new Response(Uint8Array.from(atob(file.content), c => c.charCodeAt(0)), {headers});
  }
};
