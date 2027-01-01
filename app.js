const $ = id => document.getElementById(id);
const DAY = 86400e3;
const el = (tag, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
const fmt = n => n == null ? '—' : n.toLocaleString();
const signed = n => n == null ? '—' : (n > 0 ? '+' : '') + n.toLocaleString();
const tone = n => n > 0 ? 'up' : n < 0 ? 'down' : 'off';
const hm = s => `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m`;
const when = t => new Date(t).toLocaleString();
const voc = v => (v || 'None').replace(/^(Elite|Royal|Master|Elder|Exalted) /, '');
const charLink = name => {
  const a = el('a', name);
  a.href = 'https://www.tibia.com/community/?subtopic=characters&name=' + encodeURIComponent(name);
  a.target = '_blank'; a.rel = 'noopener';
  return a;
};
const stored = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked */ } };

let state = null, audio = null, sort = { key: 'level', dir: -1 };
const watch = stored('war-watch', {});

// [key, heading, value used to sort, text shown, colour]
const columns = [
  ['name', 'Character', p => p.name, p => p.name],
  ['online', 'Status', p => Number(p.online), p => p.online ? '● Online' : '○ Offline', p => p.online ? 'up' : 'off'],
  ['level', 'Level', p => p.level, p => p.level],
  ['vocation', 'Vocation', p => voc(p.vocation), p => p.vocation],
  ['rank', 'Rank', p => p.rank, p => p.rank],
  ['month', '30-day XP', p => p.month, p => signed(p.month), p => tone(p.month)],
  ['net', 'Net XP', p => p.net, p => signed(p.net), p => tone(p.net)],
  ['gain', 'XP gained', p => p.xpGain, p => signed(p.xpGain), p => tone(p.xpGain)],
  ['loss', 'XP lost', p => p.xpLoss, p => signed(p.xpLoss && -p.xpLoss), p => p.xpLoss ? 'down' : 'off'],
  ['seconds', 'Time online', p => p.seconds, p => hm(p.seconds)],
  ['session', 'Session', p => p.session ? state.updated - p.session : null, p => p.session ? hm((state.updated - p.session) / 1000) : '—'],
  ['levels', 'Level change', p => p.level - p.firstLevel, p => signed(p.level - p.firstLevel), p => tone(p.level - p.firstLevel)],
];

function members() {
  const today = Math.floor(state.updated / DAY);
  return Object.values(state.players).filter(p => p.guild === $('guild').value).map(p => {
    const tracked = p.firstXp !== null;
    const a = p.history[today] ?? p.history[today - 1], b = p.history[today - 30];
    return { ...p, net: tracked ? p.lastXp - p.firstXp : null, xpGain: tracked ? p.gain : null,
      xpLoss: tracked ? p.loss : null, month: a != null && b != null ? a - b : null };
  });
}

function renderHead() {
  $('head').replaceChildren(...columns.map(([key, label]) => {
    const th = el('th'), b = el('button', label + (sort.key === key ? (sort.dir > 0 ? ' ↑' : ' ↓') : ''));
    b.onclick = () => {
      sort = { key, dir: sort.key === key ? -sort.dir : (['name', 'vocation', 'rank'].includes(key) ? 1 : -1) };
      renderHead(); renderRows();
    };
    th.append(b);
    return th;
  }));
}

function renderRows() {
  const q = $('q').value.toLowerCase(), status = $('filter').value, v = $('vocfilter').value;
  const value = columns.find(c => c[0] === sort.key)[2];
  const list = members()
    .filter(p => p.name.toLowerCase().includes(q) && (!status || (status === 'on') === p.online) && (!v || voc(p.vocation) === v))
    .sort((a, b) => {
      const x = value(a), y = value(b);
      if (x == null || y == null) return (x == null) - (y == null);  // no data always last
      return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sort.dir || a.name.localeCompare(b.name);
    });
  $('rows').replaceChildren(...list.map(p => {
    const tr = el('tr');
    for (const [key, , , text, colour] of columns) {
      const td = el('td', '', colour ? colour(p) : '');
      td.append(key === 'name' ? charLink(p.name) : String(text(p) ?? '—'));
      tr.append(td);
    }
    return tr;
  }));
  if (!list.length) $('rows').append(el('tr', 'No players match.'));
}

function items(id, list, empty) {
  $(id).replaceChildren(...(list.length ? list : [el('li', empty, 'muted')]));
}
function line(name, text) { const li = el('li'); li.append(charLink(name), ' · ' + text); return li; }

function renderDeaths() {
  const type = $('deathfilter').value;
  const list = Object.values(state.deaths)
    .filter(d => d.guild === $('guild').value && (!type || (type === 'pvp') === d.pvp))
    .sort((a, b) => b.at - a.at).slice(0, 300);
  items('deathlist', list.map(d => line(d.name, `level ${d.level} · ${d.pvp ? 'PvP' : 'PvE'} · ${when(d.at)} · ${d.reason}`)), 'No deaths recorded yet.');
}

function renderSummary() {
  const guild = $('guild').value, all = members(), on = all.filter(p => p.online);
  const deaths = Object.values(state.deaths).filter(d => d.guild === guild);
  const since = days => deaths.filter(d => Date.now() - d.at < days * DAY);
  const levels = on.reduce((s, p) => s + p.level, 0);
  const tracked = all.filter(p => p.net !== null);
  const cards = {
    'Online': `${on.length} / ${all.length}`,
    'Online levels combined': fmt(levels),
    'Average online level': on.length ? fmt(Math.round(levels / on.length)) : '—',
    'Deaths, 24h': since(1).length,
    'PvP deaths, 24h': since(1).filter(d => d.pvp).length,
    'Deaths, 7d': since(7).length,
    'Deaths, 30d': since(30).length,
    'Tracked net XP': tracked.length ? signed(tracked.reduce((s, p) => s + p.net, 0)) : '—',
  };
  $('metrics').replaceChildren(...Object.entries(cards).map(([k, v]) => {
    const card = el('div', k, 'card'); card.append(el('strong', String(v))); return card;
  }));
  $('vocations').textContent = 'Online by vocation: ' + ['Knight', 'Paladin', 'Sorcerer', 'Druid', 'Monk']
    .map(v => `${v} ${on.filter(p => voc(p.vocation) === v).length}`).join(' · ');
}

function renderActivity() {
  const guild = $('guild').value;
  items('compare', Object.keys(state.guilds).map(name => {
    const all = Object.values(state.players).filter(p => p.guild === name), on = all.filter(p => p.online);
    return el('li', `${name}: ${on.length} online of ${all.length} · ${fmt(on.reduce((s, p) => s + p.level, 0))} combined levels`);
  }), 'No guilds tracked.');

  const byLocal = {};
  for (const [utc, h] of Object.entries(state.hours[guild] ?? {})) {
    byLocal[new Date(Date.UTC(2026, 0, 1, utc) ).getHours()] = h.sum / h.n;
  }
  const max = Math.max(1, ...Object.values(byLocal));
  $('heat').replaceChildren(...Array.from({ length: 24 }, (_, i) => {
    const v = byLocal[i], cell = el('span', `${i}h`);
    cell.style.background = v == null ? '#2d3a4f' : `rgba(55,210,150,${0.1 + 0.6 * v / max})`;
    cell.title = v == null ? 'No samples' : `${v.toFixed(1)} online on average`;
    return cell;
  }));

  const days = Object.entries(state.days[guild] ?? {}).sort().slice(-30);
  const peak = Math.max(1, ...days.map(d => d[1]));
  $('peaks').replaceChildren(...days.map(([date, n]) => {
    const bar = el('div'); bar.style.height = `${n / peak * 100}%`; bar.title = `${date}: ${n}`; return bar;
  }));

  const words = { login: 'logged in', logout: 'logged out', joined: 'joined the guild', left: 'left the guild' };
  items('events', [...state.events, ...(state.changes ?? [])].filter(e => e.guild === guild).sort((a, b) => b.at - a.at).slice(0, 60).map(e =>
    line(e.name, `${words[e.type] ?? `lost ${e.levels} level(s)`} · ${when(e.at)}`)), 'No changes observed yet.');
}

function table(id, headings, rows, empty) {
  const head = el('tr'); head.append(...headings.map(h => el('th', h)));
  const body = rows.map(cells => {
    const tr = el('tr');
    for (const c of cells) { const td = el('td'); td.append(c instanceof Node ? c : String(c ?? '—')); tr.append(td); }
    return tr;
  });
  if (!body.length) { const tr = el('tr'), td = el('td', empty, 'muted'); td.colSpan = headings.length; tr.append(td); body.push(tr); }
  $(id).replaceChildren(head, ...body);
}

const localHour = utc => new Date(Date.UTC(2027, 0, 1, utc)).getHours();
const count = names => names.reduce((m, n) => m.set(n, (m.get(n) ?? 0) + 1), new Map());
const ranked = map => [...map].sort((a, b) => b[1] - a[1]).slice(0, 50);

function renderEnemies() {
  const enemy = p => p?.guild && state.guilds[p.guild]?.enemy;
  const all = Object.values(state.players).filter(enemy);
  const none = Object.values(state.guilds).some(g => g.enemy) ? null : 'Add an enemy guild to config.json.';

  table('enemyOnline', ['Character', 'Level', 'Vocation', 'Guild', 'Online for'],
    all.filter(p => p.online).sort((a, b) => b.level - a.level)
      .map(p => [charLink(p.name), p.level, p.vocation, p.guild, p.session ? hm((state.updated - p.session) / 1000) : '—']),
    none ?? 'No enemies online.');

  const names = all.filter(p => p.online).sort((a, b) => b.level - a.level).map(p => p.name).join(', ');
  $('copytext').value = names;
  $('copytext').hidden = !names;
  $('copyenemies').disabled = !names;

  table('hunters', ['Character', 'Level', 'XP gained', 'Seen', 'Status'],
    all.filter(p => state.updated - p.recentGainAt < 3 * 3600e3).sort((a, b) => b.recentGain - a.recentGain)
      .map(p => [charLink(p.name), p.level, signed(p.recentGain), when(p.recentGainAt), p.online ? 'Online' : 'Offline']),
    none ?? 'No XP increases seen in the last 3 hours.');

  table('schedule', ['Character', 'Level', 'Most often online'],
    all.filter(p => p.hours).sort((a, b) => b.level - a.level).slice(0, 100).map(p => [charLink(p.name), p.level,
      Object.entries(p.hours).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([h]) => localHour(h)).sort((a, b) => a - b).map(h => `${h}:00`).join(', ')]),
    none ?? 'Not enough data yet.');

  const isName = n => enemy(state.players[n.toLowerCase()]);
  table('teams', ['Character', 'Often with', 'Times together'],
    ranked(new Map(Object.entries(state.pairs ?? {}).filter(([k, n]) => n >= 3 && k.split('|').every(isName))))
      .map(([k, n]) => [...k.split('|').map(charLink), n]),
    none ?? 'Needs at least 3 shared logins or logouts.');
}

function renderWar() {
  const side = g => g && state.guilds[g] ? (state.guilds[g].enemy ? 'enemy' : 'us') : null;
  const sideOf = n => side(state.players[n.toLowerCase()]?.guild);
  const recent = Object.values(state.deaths).filter(d => Date.now() - d.at < 30 * DAY);
  const involved = d => [...new Set([...(d.killers ?? []), ...(d.assists ?? [])])];
  const ours = recent.filter(d => side(d.guild) === 'us');
  const theirs = recent.filter(d => side(d.guild) === 'enemy');
  const kills = theirs.filter(d => involved(d).some(n => sideOf(n) === 'us'));
  const losses = ours.filter(d => involved(d).some(n => sideOf(n) === 'enemy'));

  $('score').replaceChildren(...[['Enemy deaths by us', kills.length], ['Our deaths by them', losses.length]].map(([k, v]) => {
    const card = el('div', k, 'card'); card.append(el('strong', String(v))); return card;
  }));

  const outsider = n => state.outsiders?.[n.toLowerCase()];
  const guildOf = n => state.players[n.toLowerCase()]?.guild ?? outsider(n)?.guild ?? '—';
  const levelOf = n => state.players[n.toLowerCase()]?.level ?? outsider(n)?.level ?? '—';
  const attackers = count(ours.flatMap(involved).filter(n => sideOf(n) !== 'us'));

  table('killers', ['Character', 'Level', 'Guild', 'Kills and assists'],
    ranked(attackers).map(([n, c]) => [charLink(n), levelOf(n), guildOf(n), c]), 'No player kills on record.');
  table('victims', ['Character', 'Level', 'Guild', 'Deaths', 'PvP'],
    ranked(count(theirs.map(d => d.name))).map(([n, c]) => [charLink(n), levelOf(n), guildOf(n), c, theirs.filter(d => d.name === n && d.pvp).length]),
    'No enemy deaths on record.');
  table('makers', ['Character', 'Level', 'Vocation', 'Guild', 'Times seen'],
    [...attackers].filter(([n]) => !sideOf(n) && outsider(n))
      .sort((a, b) => (outsider(a[0]).level ?? 1e9) - (outsider(b[0]).level ?? 1e9) || b[1] - a[1]).slice(0, 100)
      .map(([n, c]) => [charLink(n), levelOf(n), outsider(n).vocation, guildOf(n), c]),
    'None identified yet.');
  table('changes', ['Character', 'Change', 'Guild', 'When'],
    (state.changes ?? []).filter(x => side(x.guild) === 'enemy').slice(0, 100)
      .map(x => [charLink(x.name), x.type === 'joined' ? 'Joined' : 'Left', x.guild, when(x.at)]),
    'No changes observed yet.');
}

function renderWatch() {
  items('watchlist', Object.entries(watch).map(([name, note]) => {
    const p = state.players[name.toLowerCase()];
    const li = line(name, `${p?.guild ? (p.online ? 'Online' : 'Offline') : 'Not in a tracked guild'}${note ? ' · ' + note : ''}`);
    const b = el('button', 'Remove');
    b.onclick = () => { delete watch[name]; store('war-watch', watch); renderWatch(); };
    li.append(b);
    return li;
  }), 'Nobody on the watchlist.');
}

function render() {
  const vocs = [...new Set(members().map(p => voc(p.vocation)))].sort(), chosen = $('vocfilter').value;
  $('vocfilter').replaceChildren(new Option('All vocations', ''), ...vocs.map(v => new Option(v, v)));
  $('vocfilter').value = vocs.includes(chosen) ? chosen : '';
  $('title').textContent = `${$('guild').value} · War Tracker`;
  renderSummary(); renderHead(); renderRows(); renderDeaths(); renderEnemies(); renderWar(); renderActivity(); renderWatch();
}

function beep() {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.connect(g).connect(audio.destination);
  o.frequency.value = 660; g.gain.value = 0.06;
  o.start(); o.stop(audio.currentTime + 0.15);
}

async function refresh() {
  try {
    const r = await fetch('data/state.json', { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status === 404 ? 'No data yet. Run the "Track guild" workflow once.' : `HTTP ${r.status}`);
    const next = await r.json();
    if (state && next.updated !== state.updated && next.events.some(e => e.at === next.updated && e.type.startsWith('log'))) beep();
    state = next;
    const chosen = $('guild').value || stored('war-guild', '');
    $('guild').replaceChildren(...Object.keys(state.guilds).map(n => new Option(n, n)));
    if (state.guilds[chosen]) $('guild').value = chosen;
    const age = Math.round((Date.now() - state.updated) / 60000);
    $('status').textContent = `Data collected ${when(state.updated)} (${age} min ago) · tracking since ${new Date(state.started).toLocaleDateString()}` +
      (age > 60 ? ' · ⚠ Collector looks stopped; check the Actions tab' : '');
    $('status').className = age > 60 ? 'down' : 'muted';
    render();
  } catch (e) {
    $('status').textContent = e.message;
    $('status').className = 'down';
  }
}

function showTab(name) {
  for (const b of $('tabs').children) {
    b.setAttribute('aria-selected', b.dataset.tab === name);
    $(b.dataset.tab).hidden = b.dataset.tab !== name;
  }
}
$('tabs').onclick = e => e.target.dataset.tab && showTab(e.target.dataset.tab);
$('q').oninput = $('filter').onchange = $('vocfilter').onchange = () => state && renderRows();
$('deathfilter').onchange = () => state && renderDeaths();
$('guild').onchange = () => { store('war-guild', $('guild').value); render(); };
$('sound').onclick = () => {
  if (audio) { audio.close(); audio = null; } else { audio = new AudioContext(); beep(); }
  $('sound').textContent = audio ? 'Sounds on' : 'Sounds off';
  $('sound').setAttribute('aria-pressed', !!audio);
};
$('copyenemies').onclick = async () => {
  const box = $('copytext');
  try {
    await navigator.clipboard.writeText(box.value);
    $('copystatus').textContent = `Copied ${box.value.split(', ').length} names (as of ${new Date(state.updated).toLocaleTimeString()})`;
  } catch {
    box.select();
    $('copystatus').textContent = 'Press Ctrl+C to copy the selected names.';
  }
};
$('watchform').onsubmit = e => {
  e.preventDefault();
  const name = $('watchname').value.trim();
  if (!name || !state) return;
  watch[name] = $('watchnote').value.trim();
  store('war-watch', watch); e.target.reset(); renderWatch();
};
showTab('players');
refresh();
setInterval(refresh, 60000);
