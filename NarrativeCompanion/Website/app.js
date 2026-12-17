const byId = id => document.getElementById(id);
const story = byId('story');
const decision = byId('node');
const results = byId('results');
const toggle = byId('show');
const statusLine = byId('statusText');
const menu = byId('menu');
const palette = ['#2154cc','#b54613','#08796b','#8a44bb','#a27a00','#b52666',
  '#087497','#626728','#69397b','#a43a37','#34445f'];
const fill = i => palette[i] || 'hsl(' + Math.round(i*137.508%360) + ' 62% 36%)';
const delay = 3000;
const requested = new URLSearchParams(location.search).get('game');
let timer;
let activeRequest;

function clearResults() {
  clearTimeout(timer);
  activeRequest?.abort();
  activeRequest = null;
  byId('total').textContent = '';
  byId('updated').textContent = '';
  byId('rows').replaceChildren();
  byId('ring').hidden = true;
  statusLine.textContent = '';
}

function chooseStory() {
  decision.replaceChildren();
  games[story.value].nodes.forEach((item, index) => decision.add(new Option(item.id, index)));
  chooseDecision();
}

function chooseDecision() {
  const sets = games[story.value].nodes[decision.value].menus || [];
  menu.replaceChildren(new Option('All shared choices', ''));
  for (const ids of sets) {
    menu.add(new Option(ids.length + ' options available', ids.join(',')));
  }
  byId('menuFilter').hidden = sets.length < 2;
  updateSelection();
}

function render(rows, asOf) {
  const total = rows.reduce((sum, row) => sum + row.votes, 0);
  const segments = [];
  const list = byId('rows');
  list.replaceChildren();
  let position = 0;
  rows.forEach(({ choice, votes, pct }, index) => {
    const label = 'Option ' + (index + 1);
    const color = fill(Number(choice.slice(1))-1);
    const row = document.createElement('div');
    row.style.setProperty('--fill',color);
    for (const value of [label, votes + (votes === 1 ? ' player' : ' players'), total ? pct.toFixed(1) + '%' : '—']) {
      const cell = document.createElement('span');
      cell.textContent = value;
      row.append(cell);
    }
    const bar = document.createElement('progress');
    bar.max = 100;
    bar.value = pct;
    bar.style.setProperty('--fill', color);
    bar.setAttribute('aria-label', label);
    row.append(bar);
    list.append(row);
    if (total) {
      const end = position + 100 * votes / total;
      if (votes) segments.push(color + ' ' + position + '% ' + end + '%');
      position = end;
    }
  });
  byId('ring').hidden = !total;
  byId('ring').style.background = total ? 'conic-gradient(' + segments.join(',') + ')' : '';
  byId('total').textContent = total;
  const count = total ? total + (total === 1 ? ' player' : ' players') : '0 players · No choices shared yet';
  if (statusLine.textContent !== count) statusLine.textContent = count;
  byId('updated').textContent = 'Server check · ' + new Date(asOf).toLocaleTimeString();
}

async function refresh() {
  clearTimeout(timer);
  if (document.hidden || results.hidden || activeRequest) return;
  const game = games[story.value];
  const node = game.nodes[decision.value];
  const request = new AbortController();
  activeRequest = request;
  const timeout = setTimeout(() => request.abort(), 8000);
  try {
    const params = new URLSearchParams({game: game.id, node: node.id, version: game.version});
    if (menu.value) params.set('menu', menu.value);
    const origin = location.hostname === 'jiayi-ai.github.io'
      ? 'https://narrative-companion-fyp.encouragingaisle34.chatgpt.site'
      : location.origin;
    const response = await fetch(origin + '/api/stats?' + params, {cache: 'no-store', signal: request.signal});
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (activeRequest !== request) return;
    const ids = menu.value ? menu.value.split(',') : node.choices;
    if (data.game !== game.id || data.version !== game.version || data.node !== node.id ||
        data.menu !== menu.value || !Number.isSafeInteger(data.asOf) ||
        !Array.isArray(data.rows) || data.rows.length !== ids.length ||
        data.rows.some((r,i) => r.choice !== ids[i] || !Number.isSafeInteger(r.votes) || r.votes < 0 ||
          r.pct !== (data.total ? Math.round(1000*r.votes/data.total)/10 : 0)) ||
        data.rows.reduce((n,r)=>n+r.votes,0) !== data.total) throw Error('Invalid response');
    render(data.rows, data.asOf);
  } catch {
    if (activeRequest !== request) return;
    byId('rows').replaceChildren();
    byId('ring').hidden = true;
    byId('total').textContent = '';
    byId('updated').textContent = '';
    statusLine.textContent = 'Results unavailable. Retrying automatically…';
  } finally {
    clearTimeout(timeout);
    if (activeRequest === request) {
      activeRequest = null;
      timer = setTimeout(refresh,delay);
    }
  }
}

function updateSelection() {
  clearResults();
  if (results.hidden) return;
  byId('promptText').textContent = decision.selectedOptions[0].text + (menu.value ? ' · ' + menu.selectedOptions[0].text : ' · All shared choices');
  statusLine.textContent = 'Loading player choices…';
  refresh();
}

function setVisibility(visible) {
  results.hidden = !visible;
  toggle.textContent = visible ? 'Hide results' : 'Show live results';
  toggle.setAttribute('aria-expanded', String(visible));
  updateSelection();
}

games.forEach((game, index) => {
  const title = game.title.replace(/\b\w/g, letter => letter.toUpperCase());
  story.add(new Option(title, index, false, game.id === requested));
});
story.onchange = chooseStory;
decision.onchange = chooseDecision;
menu.onchange = updateSelection;
toggle.onclick = () => setVisibility(results.hidden);
document.addEventListener('visibilitychange', updateSelection);
window.addEventListener('online', updateSelection);
window.addEventListener('offline', updateSelection);
window.addEventListener('pagehide', () => setVisibility(false));
chooseStory();
toggle.disabled = false;
toggle.textContent = 'Show live results';
