const $ = id => document.getElementById(id);
const DAY = 86400e3;
const el = (tag, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
const fmt = n => n == null ? '—' : n.toLocaleString(locale());
const signed = n => n == null ? '—' : (n > 0 ? '+' : '') + n.toLocaleString(locale());
const tone = n => n > 0 ? 'up' : n < 0 ? 'down' : 'off';
const hm = s => `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m`;
const when = time => new Date(time).toLocaleString(locale());
const voc = v => (v || 'None').replace(/^(Elite|Royal|Master|Elder|Exalted) /, '');
const charLink = name => {
  const a = el('a', name);
  // Tracked guild members open their player page; anyone else goes to tibia.com.
  if (state?.players[name.toLowerCase()]?.guild) a.href = '#player=' + encodeURIComponent(name);
  else { a.href = tibiaPage(name); a.target = '_blank'; a.rel = 'noopener'; }
  return a;
};
const tibiaPage = name => 'https://www.tibia.com/community/?subtopic=characters&name=' + encodeURIComponent(name);
const stored = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked */ } };

// Spanish text, keyed by the English. Anything missing stays in English.
const ES = {
 "Unofficial fan site, not affiliated with CipSoft. Tibia is made by CipSoft, and Tibia content is copyrighted by CipSoft GmbH.": "Sitio de fans no oficial, sin relación con CipSoft. Tibia es un juego de CipSoft y el contenido de Tibia tiene derechos de autor de CipSoft GmbH.",
 "XP is only known for the top 1000, and its days follow UTC.": "La XP solo se conoce para el top 1000, y sus días son en UTC.",
 "Per day": "Por día",
 "No level changes recorded yet.": "Todavía no hay cambios de nivel.",
 "Level changes": "Cambios de nivel",
 "No sessions recorded yet.": "Todavía no hay sesiones registradas.",
 "Midnight to midnight in your time. Accurate to about 15 minutes.": "De medianoche a medianoche en tu hora. Precisión de unos 15 minutos.",
 "Recent sessions": "Sesiones recientes",
 "Last 30 days online": "Últimos 30 días en línea",
 "XP change": "Cambio de XP",
 "Date": "Fecha",
 "Level lost": "Perdió nivel",
 "Level up": "Subió de nivel",
 "Open on tibia.com": "Abrir en tibia.com",
 "No data for this character.": "No hay datos de este personaje.",
 "Kills on our world, from Tibia's kill statistics. History builds up from the day tracking starts. A boss that spawns and is not killed does not show.": "Muertes en nuestro mundo, según las estadísticas de Tibia. El historial se acumula desde que empieza el registro. Un jefe que aparece y no muere no se muestra.",
 "No boss statistics yet.": "Todavía no hay estadísticas de jefes.",
 "Boss": "Jefe",
 "Not seen yet": "Aún no visto",
 "In the last 7 days": "En los últimos 7 días",
 "Average days between kills": "Días promedio entre muertes",
 "Days ago": "Hace (días)",
 "Last killed": "Última muerte",
 "Rare boss checker": "Rastreador de jefes raros",
 "Bosses": "Jefes",
 "Mostly hits Gobierno, probably not an enemy": "Ataca sobre todo a Gobierno, probablemente no es enemigo",
 "Possible enemies": "Posibles enemigos",
 "Players in no guild who have only assisted in killing an Inferno member.": "Jugadores sin guild que solo han ayudado a matar a un miembro de Inferno.",
 "No possible enemies yet.": "Todavía no hay posibles enemigos.",
 "Added automatically: players in no guild who killed an Inferno member.": "Se añaden solos: jugadores sin guild que mataron a un miembro de Inferno.",
 "Nobody on the hunted list yet.": "Todavía no hay nadie en la lista de caza.",
 "No guild": "Sin guild",
 "My notes": "Mis notas",
 "Hunted list": "Lista de caza",
 "Gobierno Depot Sitters": "Gobierno: sentados en el depot",
 "Experience taken highscores": "Tabla de experiencia quitada",
 "No player kills on record.": "No hay muertes por jugadores registradas.",
 "Kill highscores": "Tabla de muertes causadas",
 "7 days": "7 días",
 "30 days": "30 días",
 "All tracked": "Total registrado",
 "Boosted creature": "Criatura potenciada",
 "Boosted boss": "Jefe potenciado",
 "Rashid is in": "Rashid está en",
 "Loading…": "Cargando…",
 "Export data": "Exportar datos",
 "Sounds off": "Sonido apagado",
 "Sounds on": "Sonido activado",
 "Dear enemies, welcome! So sweet of you to check on yourselves.": "Queridos enemigos, ¡bienvenidos! Qué tierno que vengan a revisarse.",
 "Your logins, your deaths, your little routines: all lovingly written down. Please keep dying, the charts look so empty without you.": "Sus conexiones, sus muertes, sus rutinitas: todo anotado con mucho cariño. Por favor sigan muriendo, las tablas se ven muy vacías sin ustedes.",
 "Courtesy of Bibhatsu and Team Inferno": "Cortesía de Bibhatsu y Team Inferno",
 "You're welcome.": "De nada.",
 "Players": "Jugadores",
 "Deaths": "Muertes",
 "Enemies": "Enemigos",
 "War": "Guerra",
 "Activity": "Actividad",
 "Watchlist": "Vigilados",
 "Search character": "Buscar personaje",
 "Status": "Estado",
 "All players": "Todos los jugadores",
 "Online": "En línea",
 "Offline": "Desconectado",
 "Vocation": "Vocación",
 "All vocations": "Todas las vocaciones",
 "All deaths": "Todas las muertes",
 "Player kills": "Por jugadores",
 "Other deaths": "Otras muertes",
 "Death type": "Tipo de muerte",
 "Exact XP exists only for characters in the world's top 1000. Gains and losses are net changes between hourly checks. 30-day XP appears after 30 days of tracking.": "La XP exacta solo existe para los 1000 mejores del mundo. Las ganancias y pérdidas son cambios netos entre revisiones de cada hora. La XP de 30 días aparece tras 30 días de registro.",
 "Enemies online now": "Enemigos en línea ahora",
 "Copy names": "Copiar nombres",
 "Online enemy names": "Nombres de enemigos en línea",
 "As of the last check.": "Según la última revisión.",
 "Recently hunting": "Cazando recientemente",
 "XP rose between hourly highscore checks. Only the top 1000 can appear.": "Su XP subió entre revisiones de cada hora. Solo puede aparecer el top 1000.",
 "Usual play times (your local time)": "Horarios habituales (tu hora local)",
 "Gets reliable after a week or two of tracking.": "Es confiable tras una o dos semanas de registro.",
 "Likely teams": "Posibles equipos",
 "Enemies who repeatedly log in or out in the same check. It can be coincidence.": "Enemigos que entran o salen en la misma revisión varias veces. Puede ser coincidencia.",
 "Which enemies die most": "Qué enemigos mueren más",
 "Outside helpers and possible makers": "Ayudantes externos y posibles makers",
 "Players outside tracked guilds who appear in our deaths. Low levels may be makers.": "Jugadores fuera de las guilds registradas que aparecen en nuestras muertes. Los de nivel bajo pueden ser makers.",
 "Enemy roster changes": "Cambios en la guild enemiga",
 "Guilds": "Guilds",
 "Average online by hour (your local time)": "Promedio en línea por hora (tu hora local)",
 "Daily peak online, last 30 days (UTC dates)": "Máximo diario en línea, últimos 30 días (fechas UTC)",
 "Recent events": "Eventos recientes",
 "Character name": "Nombre del personaje",
 "Notes": "Notas",
 "Save": "Guardar",
 "Notes are saved only in this browser.": "Las notas se guardan solo en este navegador.",
 "Character": "Personaje",
 "Level": "Nivel",
 "Rank": "Rango",
 "30-day XP": "XP 30 días",
 "Net XP": "XP neta",
 "XP gained": "XP ganada",
 "XP lost": "XP perdida",
 "Time online": "Tiempo en línea",
 "Session": "Sesión",
 "Level change": "Cambio de nivel",
 "No players match.": "No hay jugadores que coincidan.",
 "No deaths recorded yet.": "Aún no hay muertes registradas.",
 "Average online level": "Nivel promedio en línea",
 "Deaths, 24h": "Muertes, 24h",
 "PvP deaths, 24h": "Muertes PvP, 24h",
 "Deaths, 7d": "Muertes, 7 días",
 "Deaths, 30d": "Muertes, 30 días",
 "Tracked net XP": "XP neta registrada",
 "Online by vocation": "En línea por vocación",
 "No guilds tracked.": "No hay guilds registradas.",
 "No samples": "Sin datos",
 "logged in": "se conectó",
 "logged out": "se desconectó",
 "joined the guild": "entró a la guild",
 "left the guild": "salió de la guild",
 "No changes observed yet.": "Aún no se observan cambios.",
 "Add an enemy guild to config.json.": "Agrega una guild enemiga en config.json.",
 "Guild": "Guild",
 "Online for": "En línea desde hace",
 "No enemies online.": "No hay enemigos en línea.",
 "Seen": "Visto",
 "No XP increases seen in the last 3 hours.": "Sin subidas de XP en las últimas 3 horas.",
 "Most often online": "Suele estar en línea",
 "Not enough data yet.": "Aún no hay suficientes datos.",
 "Often with": "Suele estar con",
 "Times together": "Veces juntos",
 "Needs at least 3 shared logins or logouts.": "Se necesitan al menos 3 entradas o salidas juntos.",
 "No enemy deaths on record.": "No hay muertes enemigas registradas.",
 "Times seen": "Veces visto",
 "None identified yet.": "Ninguno identificado todavía.",
 "Change": "Cambio",
 "When": "Cuándo",
 "Joined": "Entró",
 "Left": "Salió",
 "Not in a tracked guild": "No está en una guild registrada",
 "Remove": "Quitar",
 "Nobody on the watchlist.": "No hay nadie en la lista.",
 "War Tracker": "Rastreador de Guerra",
 "Press Ctrl+C to copy the selected names.": "Presiona Ctrl+C para copiar los nombres.",
 "No data yet. Run the \"Track guild\" workflow once.": "Aún no hay datos. Ejecuta \"Track guild\" una vez.",
 "Collector looks stopped; check the Actions tab": "El recolector parece detenido; revisa la pestaña Actions"
};
let lang = stored('war-lang', navigator.language.startsWith('es') ? 'es' : 'en');
const t = text => lang === 'es' ? ES[text] ?? text : text;
const pick = (en, es) => lang === 'es' ? es : en;
const locale = () => pick('en-US', 'es');

// Remember the page's fixed text before anything is drawn, so it can be switched.
const fixed = [];
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
for (let node; (node = walker.nextNode());) {
  const english = node.nodeValue.trim();
  if (ES[english]) fixed.push(value => { node.nodeValue = value(english); });
}
for (const attr of ['placeholder', 'aria-label']) {
  for (const e of document.querySelectorAll(`[${attr}]`)) {
    const english = e.getAttribute(attr);
    if (ES[english]) fixed.push(value => e.setAttribute(attr, value(english)));
  }
}
function translatePage() {
  document.documentElement.lang = lang;
  $('lang').value = lang;
  for (const apply of fixed) apply(t);
  $('sound').textContent = t(audio ? 'Sounds on' : 'Sounds off');
  $('copystatus').textContent = '';
  renderToday();
}

let state = null, audio = null, sort = { key: 'level', dir: -1 };
const watch = stored('war-watch', {});

// [key, heading, value used to sort, text shown, colour]
const columns = [
  ['name', 'Character', p => p.name, p => p.name],
  ['online', 'Status', p => Number(p.online), p => (p.online ? '● ' : '○ ') + t(p.online ? 'Online' : 'Offline'), p => p.online ? 'up' : 'off'],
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
    const th = el('th'), b = el('button', t(label) + (sort.key === key ? (sort.dir > 0 ? ' ↑' : ' ↓') : ''));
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
  if (!list.length) $('rows').append(el('tr', t('No players match.')));
}

function items(id, list, empty) {
  $(id).replaceChildren(...(list.length ? list : [el('li', t(empty), 'muted')]));
}
function line(name, text) { const li = el('li'); li.append(charLink(name), ' · ' + text); return li; }

function renderDeaths() {
  const type = $('deathfilter').value;
  const list = Object.values(state.deaths)
    .filter(d => d.guild === $('guild').value && (!type || (type === 'pvp') === d.pvp))
    .sort((a, b) => b.at - a.at).slice(0, 300);
  items('deathlist', list.map(d => line(d.name, `${t('Level')} ${d.level} · ${d.pvp ? 'PvP' : 'PvE'} · ${when(d.at)} · ${d.reason}`)), 'No deaths recorded yet.');
}

// Rashid's city, Sunday first. His day starts at server save, 10:00 German time.
const RASHID = ['Carlin', 'Svargrond', 'Liberty Bay', 'Port Hope', 'Ankrahmun', 'Darashia', 'Edron'];
function renderToday() {
  const serverDay = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Berlin', weekday: 'short' }).format(Date.now() - 10 * 3600e3);
  const city = RASHID[['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(serverDay)];
  const card = (label, name, image) => {
    const box = el('div', t(label), 'card');
    const value = el('strong', name);
    if (image?.startsWith('https://static.tibia.com/')) {
      const img = el('img'); img.src = image; img.alt = '';
      value.prepend(img);
    }
    box.append(value);
    return box;
  };
  const { creature, boss } = state?.boosted ?? {};
  $('today').replaceChildren(
    card('Boosted creature', creature?.name ?? '—', creature?.image),
    card('Boosted boss', boss?.name ?? '—', boss?.image),
    card('Rashid is in', city));
}

function renderSummary() {
  const guild = $('guild').value, all = members(), on = all.filter(p => p.online);
  const deaths = Object.values(state.deaths).filter(d => d.guild === guild);
  const since = days => deaths.filter(d => Date.now() - d.at < days * DAY);
  const levels = on.reduce((s, p) => s + p.level, 0);
  const tracked = all.filter(p => p.net !== null);
  const cards = {
    'Online': `${on.length} / ${all.length}`,
    'Average online level': on.length ? fmt(Math.round(levels / on.length)) : '—',
    'Deaths, 24h': since(1).length,
    'PvP deaths, 24h': since(1).filter(d => d.pvp).length,
    'Deaths, 7d': since(7).length,
    'Deaths, 30d': since(30).length,
    'Tracked net XP': tracked.length ? signed(tracked.reduce((s, p) => s + p.net, 0)) : '—',
  };
  $('metrics').replaceChildren(...Object.entries(cards).map(([k, v]) => {
    const card = el('div', t(k), 'card'); card.append(el('strong', String(v))); return card;
  }));
  $('vocations').textContent = t('Online by vocation') + ': ' + ['Knight', 'Paladin', 'Sorcerer', 'Druid', 'Monk']
    .map(v => `${v} ${on.filter(p => voc(p.vocation) === v).length}`).join(' · ');
}

function renderActivity() {
  const guild = $('guild').value;
  items('compare', Object.keys(state.guilds).map(name => {
    const all = Object.values(state.players).filter(p => p.guild === name), on = all.filter(p => p.online);
    const levels = fmt(on.reduce((s, p) => s + p.level, 0));
    return el('li', pick(`${name}: ${on.length} online of ${all.length}`, `${name}: ${on.length} en línea de ${all.length}`));
  }), 'No guilds tracked.');

  const byLocal = {};
  for (const [utc, h] of Object.entries(state.hours[guild] ?? {})) {
    byLocal[new Date(Date.UTC(2026, 0, 1, utc) ).getHours()] = h.sum / h.n;
  }
  const max = Math.max(1, ...Object.values(byLocal));
  $('heat').replaceChildren(...Array.from({ length: 24 }, (_, i) => {
    const v = byLocal[i], cell = el('span', `${i}h`);
    cell.style.background = v == null ? '#221f1c' : `rgba(233,118,61,${0.1 + 0.6 * v / max})`;
    cell.title = v == null ? t('No samples') : `${v.toFixed(1)} ${pick('online on average', 'en línea en promedio')}`;
    return cell;
  }));

  const days = Object.entries(state.days[guild] ?? {}).sort().slice(-30);
  const peak = Math.max(1, ...days.map(d => d[1]));
  $('peaks').replaceChildren(...days.map(([date, n]) => {
    const bar = el('div'); bar.style.height = `${n / peak * 100}%`; bar.title = `${date}: ${n}`; return bar;
  }));

  const words = { login: 'logged in', logout: 'logged out', joined: 'joined the guild', left: 'left the guild' };
  items('events', [...state.events, ...(state.changes ?? [])].filter(e => e.guild === guild).sort((a, b) => b.at - a.at).slice(0, 60).map(e =>
    line(e.name, `${words[e.type] ? t(words[e.type]) : pick(`lost ${e.levels} level(s)`, `perdió ${e.levels} nivel(es)`)} · ${when(e.at)}`)), 'No changes observed yet.');
}

function table(id, headings, rows, empty) {
  const head = el('tr'); head.append(...headings.map(h => el('th', t(h))));
  const body = rows.map(cells => {
    const tr = el('tr');
    for (const c of cells) { const td = el('td'); td.append(c instanceof Node ? c : String(c ?? '—')); tr.append(td); }
    return tr;
  });
  if (!body.length) { const tr = el('tr'), td = el('td', t(empty), 'muted'); td.colSpan = headings.length; tr.append(td); body.push(tr); }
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
      .map(p => [charLink(p.name), p.level, signed(p.recentGain), when(p.recentGainAt), t(p.online ? 'Online' : 'Offline')]),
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
  const outsider = n => state.outsiders?.[n.toLowerCase()];
  const guildOf = n => state.players[n.toLowerCase()]?.guild ?? outsider(n)?.guild ?? '—';
  const levelOf = n => state.players[n.toLowerCase()]?.level ?? outsider(n)?.level ?? '—';
  const attackers = count(ours.flatMap(involved).filter(n => sideOf(n) !== 'us'));

  // Highscore: who took part in the most deaths of the enemy guilds.
  const enemies = Object.keys(state.guilds).filter(g => state.guilds[g].enemy);
  const targets = enemies.length ? enemies : Object.keys(state.guilds);
  const team = new Set((state.team ?? []).map(n => n.toLowerCase()));
  const scores = new Map(), taken = new Map();
  // Tibia does not publish XP lost on death, so estimate it from the victim's level.
  // A promotion cuts the loss by 30% and each blessing by a further 8%.
  const blessings = Math.min(7, Math.max(0, state.blessings ?? 7));
  const xpLost = L => Math.round((L < 24 ? 0.1 * 50 / 3 * (L ** 3 - 6 * L ** 2 + 17 * L - 12)
    : (L + 50) / 100 * 50 * (L ** 2 - 5 * L + 8)) * (0.7 - 0.08 * blessings));
  for (const d of Object.values(state.deaths)) {
    if (!targets.includes(d.guild)) continue;
    // The loss is split between every non-enemy player in the kill.
    const share = d.level ? xpLost(d.level) / involved(d).filter(n => !targets.includes(state.players[n.toLowerCase()]?.guild)).length : 0;
    for (const n of involved(d)) {
      if (targets.includes(state.players[n.toLowerCase()]?.guild) || (team.size && !team.has(n.toLowerCase())) || isIgnored(n)) continue;
      const s = scores.get(n) ?? { week: 0, month: 0, all: 0 };
      const age = Date.now() - d.at;
      s.all++; if (age < 30 * DAY) s.month++; if (age < 7 * DAY) s.week++;
      scores.set(n, s);
      const x = taken.get(n) ?? { week: 0, month: 0, all: 0 };
      x.all += share; if (age < 30 * DAY) x.month += share; if (age < 7 * DAY) x.week += share;
      taken.set(n, x);
    }
  }
  $('scorenote').textContent = pick(`Kills and assists on ${targets.join(', ')} members${team.size ? ', your team only' : ''}.`,
    `Muertes y asistencias contra miembros de ${targets.join(', ')}${team.size ? ', solo tu equipo' : ''}.`);
  table('highscore', ['#', 'Character', 'Level', 'Guild', '7 days', '30 days', 'All tracked'],
    [...scores].sort((a, b) => b[1].month - a[1].month || b[1].all - a[1].all || a[0].localeCompare(b[0])).slice(0, 50)
      .map(([n, s], i) => [['🥇', '🥈', '🥉'][i] ?? i + 1, charLink(n), levelOf(n), guildOf(n), s.week, s.month, s.all]),
    'No player kills on record.');

  $('xpnote').textContent = pick(`Estimated XP that ${targets.join(', ')} members lost, assuming each was promoted with ${blessings} blessings. A shared kill splits the XP between the players in it.`,
    `XP estimada que perdieron los miembros de ${targets.join(', ')}, suponiendo promoción y ${blessings} bendiciones. Si varios participan en una muerte, la XP se divide entre ellos.`);
  table('xpscore', ['#', 'Character', 'Level', 'Guild', '7 days', '30 days', 'All tracked'],
    [...taken].sort((a, b) => b[1].month - a[1].month || b[1].all - a[1].all || a[0].localeCompare(b[0])).slice(0, 50)
      .map(([n, s], i) => [['🥇', '🥈', '🥉'][i] ?? i + 1, charLink(n), levelOf(n), guildOf(n), ...[s.week, s.month, s.all].map(v => fmt(Math.round(v)))]),
    'No player kills on record.');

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
      .map(x => [charLink(x.name), t(x.type === 'joined' ? 'Joined' : 'Left'), x.guild, when(x.at)]),
    'No changes observed yet.');
}

function renderBosses() {
  const serverDay = Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.now() - 10 * 3600e3));
  const rows = Object.entries(state.bosses ?? {}).map(([name, b]) => {
    const days = b.seen.map(d => Date.parse(d)), last = days.at(-1);
    const ago = last ? Math.round((serverDay - last) / DAY) : null;
    // An average needs a few kills to mean anything.
    const every = days.length >= 3 ? Math.round((last - days[0]) / DAY / (days.length - 1)) : null;
    return { name, b, last, ago, every };
  }).sort((a, b) => (a.ago ?? (a.b.week ? 7.5 : 1e9)) - (b.ago ?? (b.b.week ? 7.5 : 1e9)) || a.name.localeCompare(b.name));
  table('bosstable', ['Boss', 'Last killed', 'Days ago', 'Average days between kills'],
    rows.map(r => [r.name,
      r.last ? new Date(r.last).toLocaleDateString(locale(), { timeZone: 'UTC' }) : t(r.b.week ? 'In the last 7 days' : 'Not seen yet'),
      r.ago ?? '—', r.every ?? '—']),
    'No boss statistics yet.');
}

const playerName = () => location.hash.startsWith('#player=') ? decodeURIComponent(location.hash.slice(8)).toLowerCase() : '';
function renderPlayer() {
  const p = state.players[playerName()], box = $('player');
  if (!p) { box.replaceChildren(el('p', t('No data for this character.'), 'muted')); return; }
  const ext = el('a', t('Open on tibia.com'));
  ext.href = tibiaPage(p.name); ext.target = '_blank'; ext.rel = 'noopener';
  const sessions = (p.sessions ?? []).map(([a, b]) => [a * 60e3, b * 60e3]);
  // A session seen by only one check lasted less than about 15 minutes.
  const length = ([a, b]) => b > a ? hm((b - a) / 1000) : '<15m';

  const rows = [], timeline = el('div', '', 'timeline');
  for (let i = 0; i < 30; i++) {
    const day = new Date(); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - i);
    const next = new Date(day); next.setDate(next.getDate() + 1);
    const start = day.getTime(), end = next.getTime();
    const bar = el('div', '', 'bar');
    let seconds = 0;
    for (const [a, b] of sessions) {
      const from = Math.max(a, start), to = Math.min(Math.max(b, a + 5 * 60e3), end);
      if (to <= from) continue;
      seconds += Math.max(0, Math.min(b, end) - from) / 1000;
      const seg = el('span');
      seg.style.left = `${(from - start) / (end - start) * 100}%`;
      seg.style.width = `${(to - from) / (end - start) * 100}%`;
      seg.title = `${when(a)} – ${when(b)}`;
      bar.append(seg);
    }
    const line = el('div', '', 'day');
    line.append(el('small', day.toLocaleDateString(locale(), { month: 'short', day: 'numeric' })), bar, el('small', seconds ? hm(seconds) : '—'));
    timeline.append(line);
    // XP is stored per UTC day; a change needs the day before as well.
    const utc = Math.floor(Date.now() / DAY) - i, xp = p.history?.[utc], before = p.history?.[utc - 1];
    rows.push([day.toLocaleDateString(locale()), seconds ? hm(seconds) : '—',
      xp != null && before != null ? el('span', signed(xp - before), tone(xp - before)) : '—']);
  }

  const levels = (p.levelLog ?? []).slice(1).map((x, i) => {
    const change = x[1] - p.levelLog[i][1];
    return el('li', `${when(x[0])} · ${t(change > 0 ? 'Level up' : 'Level lost')} ${p.levelLog[i][1]} → ${x[1]}`, change > 0 ? 'up' : 'down');
  }).reverse();
  const recent = sessions.slice(-20).reverse().map(s => el('li', `${when(s[0])} – ${when(s[1])} · ${length(s)}`));
  const list = (items_, empty) => { const ul = el('ul', '', 'list'); ul.append(...(items_.length ? items_ : [el('li', t(empty), 'muted')])); return ul; };

  const table_ = el('table'), head = el('tr');
  head.append(...['Date', 'Time online', 'XP change'].map(h => el('th', t(h))));
  table_.append(head, ...rows.map(r => { const tr = el('tr'); tr.append(...r.map(c => { const td = el('td'); td.append(c); return td; })); return tr; }));
  const scroll = el('div', '', 'scroll'); scroll.append(table_);

  const info = el('p', `${t('Level')} ${p.level} · ${p.vocation} · ${p.guild ?? t('No guild')} · ${t(p.online ? 'Online' : 'Offline')} · `, 'muted');
  info.append(ext);
  box.replaceChildren(el('h2', p.name), info,
    el('h2', t('Last 30 days online')), el('p', t('Midnight to midnight in your time. Accurate to about 15 minutes.'), 'muted small'), timeline,
    el('h2', t('Recent sessions')), list(recent, 'No sessions recorded yet.'),
    el('h2', t('Level changes')), list(levels, 'No level changes recorded yet.'),
    el('h2', t('Per day')), el('p', t('XP is only known for the top 1000, and its days follow UTC.'), 'muted small'), scroll);
}
function showPlayer() {
  if (!playerName() || !state) return;
  showTab('players');
  $('players').hidden = true; $('player').hidden = false;
  renderPlayer();
  document.querySelector('main').scrollIntoView();
}
addEventListener('hashchange', () => playerName() ? showPlayer() : showTab('players'));

const openReasons = new Set();
function renderWatch() {
  const missing = state.missingGuilds ?? [];
  $('huntwarn').textContent = missing.length ? pick(`Guild not found: ${missing.join(', ')}. Check "protect" in config.json.`,
    `Guild no encontrada: ${missing.join(', ')}. Revisa "protect" en config.json.`) : '';
  const latest = h => Math.max(...Object.values(h.kills).map(k => k.at));
  // Looking for alts: only players confirmed to be in no guild at all.
  const infoOf = h => { const k = h.name.toLowerCase(); return state.players[k]?.guild ? state.players[k] : state.outsiders?.[k]; };
  const guildless = h => { const i = infoOf(h); return Boolean(i?.level) && !i.guild; };
  const listed = Object.values(state.hunted ?? {}).filter(guildless).sort((a, b) => latest(b) - latest(a));
  const killed = h => Object.values(h.kills).some(k => !k.assist);
  // How often each one also helped kill the enemy guild, from the enemy's death lists.
  const onEnemy = new Map();
  for (const d of Object.values(state.deaths)) {
    if (!state.guilds[d.guild]?.enemy) continue;
    for (const n of new Set([...(d.killers ?? []), ...(d.assists ?? [])].map(x => x.toLowerCase()))) onEnemy.set(n, (onEnemy.get(n) ?? 0) + 1);
  }
  const theirs = h => onEnemy.get(h.name.toLowerCase()) ?? 0;
  const friendly = h => theirs(h) > Object.keys(h.kills).length;
  const verdict = h => {
    const ours = Object.keys(h.kills).length, n = theirs(h);
    return el('div', pick(`Deaths they took part in: ${ours} Inferno, ${n} Gobierno`, `Muertes en las que participó: ${ours} de Inferno, ${n} de Gobierno`)
      + (friendly(h) ? ' · ' + t('Mostly hits Gobierno, probably not an enemy') : ''), friendly(h) ? 'up' : n < ours ? 'down' : 'off');
  };
  const entry = h => {
    const info = infoOf(h);
    // Only the name line shows until it is opened; open ones stay open across refreshes.
    const li = el('li'), box = el('details'), who = el('summary');
    box.open = openReasons.has(h.name);
    box.ontoggle = () => box.open ? openReasons.add(h.name) : openReasons.delete(h.name);
    who.append(charLink(h.name), ` · ${t('Level')} ${info.level} · ${info.vocation ?? '—'}`);
    const kills = Object.values(h.kills).sort((a, b) => b.at - a.at);
    box.append(who, ...kills.slice(0, 10).map(k => el('div', pick(
      `${k.assist ? 'Helped kill' : 'Killed'} ${k.victim} (level ${k.level}) on ${when(k.at)}`,
      `${k.assist ? 'Ayudó a matar a' : 'Mató a'} ${k.victim} (nivel ${k.level}) el ${when(k.at)}`), 'muted small')));
    if (kills.length > 10) box.append(el('div', pick(`and ${kills.length - 10} earlier`, `y ${kills.length - 10} anteriores`), 'muted small'));
    li.append(box);
    return li;
  };
  items('hunted', listed.filter(killed).map(entry), 'Nobody on the hunted list yet.');
  // Those who mostly hit Gobierno go to the bottom.
  items('possible', listed.filter(h => !killed(h)).sort((a, b) => friendly(a) - friendly(b))
    .map(h => { const li = entry(h); li.querySelector('summary').after(verdict(h)); return li; }), 'No possible enemies yet.');

  items('watchlist', Object.entries(watch).map(([name, note]) => {
    const p = state.players[name.toLowerCase()];
    const li = line(name, `${t(p?.guild ? (p.online ? 'Online' : 'Offline') : 'Not in a tracked guild')}${note ? ' · ' + note : ''}`);
    const b = el('button', t('Remove'));
    b.onclick = () => { delete watch[name]; store('war-watch', watch); renderWatch(); };
    li.append(b);
    return li;
  }), 'Nobody on the watchlist.');
}

let linkedPlayerShown = false;
function render() {
  const vocs = [...new Set(members().map(p => voc(p.vocation)))].sort(), chosen = $('vocfilter').value;
  $('vocfilter').replaceChildren(new Option(t('All vocations'), ''), ...vocs.map(v => new Option(v, v)));
  $('vocfilter').value = vocs.includes(chosen) ? chosen : '';
  $('title').textContent = t('Gobierno Depot Sitters');
  renderToday(); renderSummary(); renderHead(); renderRows(); renderDeaths(); renderEnemies(); renderWar(); renderActivity(); renderWatch(); renderBosses();
  if (!$('player').hidden) renderPlayer();
  else if (playerName() && !linkedPlayerShown) { linkedPlayerShown = true; showPlayer(); }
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
    const next = hideIgnored(await r.json());
    if (state && next.updated !== state.updated && next.events.some(e => e.at === next.updated && e.type.startsWith('log'))) beep();
    state = next;
    const chosen = $('guild').value || stored('war-guild', '');
    $('guild').replaceChildren(...Object.keys(state.guilds).map(n => new Option(n, n)));
    if (state.guilds[chosen]) $('guild').value = chosen;
    const age = Math.round((Date.now() - state.updated) / 60000);
    const since = new Date(state.started).toLocaleDateString(locale());
    $('status').textContent = pick(`Data collected ${when(state.updated)} (${age} min ago) · tracking since ${since}`,
      `Datos de ${when(state.updated)} (hace ${age} min) · registrando desde ${since}`) +
      (age > 60 ? ` · ⚠ ${t('Collector looks stopped; check the Actions tab')}` : '');
    $('status').className = age > 60 ? 'down' : 'muted';
    render();
  } catch (e) {
    $('status').textContent = t(e.message);
    $('status').className = 'down';
  }
}

// Friends named under "ignore" in config.json are left out of every list.
let ignored = new Set();
const isIgnored = name => ignored.has(String(name ?? '').toLowerCase());
function hideIgnored(data) {
  ignored = new Set((data.ignore ?? []).map(n => n.toLowerCase()));
  for (const group of ['players', 'hunted', 'outsiders']) {
    for (const key of Object.keys(data[group] ?? {})) if (isIgnored(key)) delete data[group][key];
  }
  for (const [key, d] of Object.entries(data.deaths ?? {})) if (isIgnored(d.name)) delete data.deaths[key];
  for (const h of Object.values(data.hunted ?? {})) {
    for (const [key, k] of Object.entries(h.kills)) if (isIgnored(k.victim)) delete h.kills[key];
    if (!Object.keys(h.kills).length) delete data.hunted[h.name.toLowerCase()];
  }
  data.events = (data.events ?? []).filter(e => !isIgnored(e.name));
  data.changes = (data.changes ?? []).filter(e => !isIgnored(e.name));
  return data;
}

function showTab(name) {
  $('player').hidden = true;
  for (const b of $('tabs').querySelectorAll('[data-tab]')) {
    b.setAttribute('aria-selected', b.dataset.tab === name);
    $(b.dataset.tab).hidden = b.dataset.tab !== name;
  }
}
$('tabs').onclick = e => {
  if (!e.target.dataset.tab) return;
  history.replaceState(null, '', location.pathname);
  showTab(e.target.dataset.tab);
  document.querySelector('main').scrollIntoView({ behavior: 'smooth' });  // the tabs sit far above the content
};
$('q').oninput = $('filter').onchange = $('vocfilter').onchange = () => state && renderRows();
$('deathfilter').onchange = () => state && renderDeaths();
$('guild').onchange = () => { store('war-guild', $('guild').value); render(); };
$('sound').onclick = () => {
  if (audio) { audio.close(); audio = null; } else { audio = new AudioContext(); beep(); }
  $('sound').textContent = t(audio ? 'Sounds on' : 'Sounds off');
  $('sound').setAttribute('aria-pressed', !!audio);
};
$('copyenemies').onclick = async () => {
  const box = $('copytext');
  try {
    await navigator.clipboard.writeText(box.value);
    $('copystatus').textContent = pick(`Copied ${box.value.split(', ').length} names (as of ${new Date(state.updated).toLocaleTimeString(locale())})`,
      `Nombres copiados: ${box.value.split(', ').length} (revisión de las ${new Date(state.updated).toLocaleTimeString(locale())})`);
  } catch {
    box.select();
    $('copystatus').textContent = t('Press Ctrl+C to copy the selected names.');
  }
};
$('watchform').onsubmit = e => {
  e.preventDefault();
  const name = $('watchname').value.trim();
  if (!name || !state) return;
  watch[name] = $('watchnote').value.trim();
  store('war-watch', watch); e.target.reset(); renderWatch();
};
$('lang').onchange = () => { lang = $('lang').value; store('war-lang', lang); translatePage(); if (state) refresh(); };
translatePage();
showTab('players');
refresh();
setInterval(refresh, 60000);
