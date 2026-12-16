const byId = id => document.getElementById(id);
const story = byId('story');
const decision = byId('node');
const results = byId('results');
const toggle = byId('show');
const statusLine = byId('statusText');
const colors = ['var(--blue)', 'var(--slate)', 'var(--ink)'];
const requested = new URLSearchParams(location.search).get('game');
let timer;
let activeRequest;

function resetResults() {
  clearTimeout(timer);
  activeRequest?.abort();
  activeRequest = null;
  results.hidden = true;
  byId('before').hidden = false;
  toggle.textContent = 'Show live results';
  toggle.setAttribute('aria-expanded', 'false');
  byId('rows').replaceChildren();
  byId('ring').hidden = true;
  statusLine.textContent = '';
  byId('updated').textContent = '';
}

function chooseStory() {
  resetResults();
  decision.replaceChildren();
  games[story.value].nodes.forEach((item, index) => decision.add(new Option(item.id, index)));
}

function render(rows) {
  const total = rows.reduce((sum, row) => sum + row.votes, 0);
  const segments = [];
  const list = byId('rows');
  list.replaceChildren();
  let position = 0;
  rows.forEach(({ votes, pct }, index) => {
    const label = 'Option ' + (index + 1);
    const row = document.createElement('div');
    for (const value of [label, votes + (votes === 1 ? ' player' : ' players'), total ? pct.toFixed(1) + '%' : '—']) {
      const cell = document.createElement('span');
      cell.textContent = value;
      row.append(cell);
    }
    const bar = document.createElement('progress');
    bar.max = 100;
    bar.value = pct;
    bar.style.setProperty('--fill', colors[index]);
    bar.setAttribute('aria-label', label);
    row.append(bar);
    list.append(row);
    if (total) {
      const end = position + 100 * votes / total;
      segments.push(colors[index] + ' ' + position + '% ' + end + '%');
      position = end;
    }
  });
  byId('ring').hidden = !total;
  byId('ring').style.background = total ? 'conic-gradient(' + segments.join(',') + ')' : '';
  byId('total').textContent = total;
  const count = total ? total + (total === 1 ? ' first choice' : ' first choices') : '0 players · No choices shared yet';
  if (statusLine.textContent !== count) statusLine.textContent = count;
  byId('updated').textContent = 'Updated ' + new Date().toLocaleTimeString();
}

async function refresh() {
  const game = games[story.value];
  const node = game.nodes[decision.value];
  const request = new AbortController();
  activeRequest = request;
  const timeout = setTimeout(() => request.abort(), 8000);
  try {
    const params = new URLSearchParams({game: game.id, node: node.id, version: '1.0'});
    const origin = location.hostname === 'jiayi-ai.github.io'
      ? 'https://narrative-companion-fyp.encouragingaisle34.chatgpt.site'
      : location.origin;
    const response = await fetch(origin + '/api/stats?' + params, {cache: 'no-store', signal: request.signal});
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (activeRequest === request) render(data.rows);
  } catch {
    if (activeRequest !== request) return;
    byId('rows').replaceChildren();
    byId('ring').hidden = true;
    byId('updated').textContent = '';
    statusLine.textContent = 'Results unavailable. Retrying automatically…';
  } finally {
    clearTimeout(timeout);
    if (activeRequest === request) timer = setTimeout(refresh, 5000);
  }
}

games.forEach((game, index) => {
  const title = game.title.replace(/\b\w/g, letter => letter.toUpperCase());
  story.add(new Option(title, index, false, game.id === requested));
});
story.onchange = chooseStory;
decision.onchange = resetResults;
toggle.onclick = () => {
  if (!results.hidden) return resetResults();
  results.hidden = false;
  byId('before').hidden = true;
  toggle.textContent = 'Hide results';
  toggle.setAttribute('aria-expanded', 'true');
  byId('promptText').textContent = story.selectedOptions[0].text + ' · ' + decision.selectedOptions[0].text;
  statusLine.textContent = 'Loading player choices…';
  refresh();
};
window.addEventListener('pagehide', resetResults);
chooseStory();
toggle.disabled = false;
toggle.textContent = 'Show live results';
