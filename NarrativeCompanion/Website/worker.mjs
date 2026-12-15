// The build supplies the public decision catalog and static resources.
const json = (value, status = 200) => Response.json(value, {
  status, headers: {'Cache-Control': 'no-store'}
});
let initialized;
async function database(db) {
  if (!initialized) {
    initialized = db.prepare(`CREATE TABLE IF NOT EXISTS first_choices (
      player TEXT NOT NULL, game TEXT NOT NULL, version TEXT NOT NULL,
      node TEXT NOT NULL, choice TEXT NOT NULL,
      PRIMARY KEY (game, version, node, player)
    ) WITHOUT ROWID`).run().catch(error => {
      initialized = null;
      throw error;
    });
  }
  await initialized;
  return db;
}

async function choices(request, url, env) {
  const write = url.pathname === '/api/choices';
  if (request.method !== (write ? 'POST' : 'GET')) return json({error:'method'},405);
  let data = Object.fromEntries(url.searchParams);
  if (write) {
    if (!request.headers.get('content-type')?.startsWith('application/json')) return json({error:'type'},415);
    if (Number(request.headers.get('content-length') || 0) > 1024) return json({error:'size'},413);
    try { data = await request.json(); } catch { return json({error:'body'},400); }
  }
  const {game, version, node, choice, player} = data || {};
  const spec = games.find(g => g.id === game)?.nodes.find(n => n.id === node);
  if (!spec || version !== '1.0') return json({error:'decision'},400);
  if (write && (!spec.choices.includes(choice) || typeof player !== 'string' || !/^[a-f0-9]{32}$/.test(player))) {
    return json({error:'choice'},400);
  }
  const db = await database(env.DB);
  if (write) {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode([game,version,node,player].join('/')));
    const key = btoa(String.fromCharCode(...new Uint8Array(hash)));
    await db.prepare('INSERT OR IGNORE INTO first_choices (player, game, version, node, choice) VALUES (?, ?, ?, ?, ?)')
      .bind(key, game, version, node, choice).run();
    return json({ok:true});
  }
  const {results} = await db.prepare('SELECT choice, count(*) AS votes FROM first_choices WHERE game=? AND version=? AND node=? GROUP BY choice')
    .bind(game, version, node).all();
  const total = results.reduce((sum,row) => sum + row.votes, 0);
  const rows = spec.choices.map(id => {
    const votes = results.find(row => row.choice === id)?.votes || 0;
    return {choice:id, votes, pct:total ? Math.round(votes * 1000 / total) / 10 : 0};
  });
  return json({rows});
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
