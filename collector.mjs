// Fetches public Tibia data from TibiaData and adds it to data/state.json.
// Run with: node collector.mjs   (Node 20 or newer, no packages needed)
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';

const API = process.env.TIBIA_API || 'https://api.tibiadata.com/v4';
const PAUSE = Number(process.env.PAUSE_MS ?? 600);
const DEATH_BATCH = 150;            // character pages checked per run
const MAX_GAP = 45 * 60e3;          // longer gaps are not counted as online time
const DAY = 86400e3;
// The workflow is cancelled at 14 minutes and a cancelled run saves nothing, so
// character pages stop being read early. Whoever is left goes first next time.
const MINUTE = Number(process.env.MINUTE_MS ?? 60e3);
const startedAt = Date.now();
const outOfTime = minutes => Date.now() - startedAt > minutes * MINUTE;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const lower = s => s.toLowerCase();

async function get(path, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(`${API}/${path}`, {
        headers: { 'User-Agent': 'guild-war-tracker' },
        signal: AbortSignal.timeout(30000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status} for ${path}`);
      return await r.json();
    } catch (e) {
      if (i >= tries) throw e;
      await sleep(PAUSE * 5 * i);
    }
  }
}

async function load(file, fallback) {
  try { return JSON.parse(await readFile(file, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return fallback; throw e; }  // never overwrite a damaged file
}

const config = await load('config.json');
config.enemies ??= [];
config.team ??= [];
config.protect ??= ['Inferno'];  // guilds whose killers go on the hunted list
const state = await load('data/state.json', {
  started: Date.now(), updated: null, xpChecked: 0,
  guilds: {}, players: {}, deaths: {}, events: [], hours: {}, days: {},
});
state.pairs ??= {};       // enemies who log in or out in the same check
state.changes ??= [];     // roster joins and leaves
state.outsiders ??= {};   // player killers who are not in a tracked guild
state.hunted ??= {};      // players who killed a protected guild member, with each kill
state.guarded ??= {};     // when each protected member's death list was last read
const isEnemy = name => config.enemies.some(e => lower(e) === lower(name));
const tracked = [...new Set([...config.guilds, ...config.enemies])];
const moved = { login: [], logout: [] };
const now = Date.now();
const today = Math.floor(now / DAY);
const gap = state.updated ? now - state.updated : Infinity;
const continuous = gap <= MAX_GAP;
const event = (type, name, guild, extra = {}) => state.events.unshift({ at: now, type, name, guild, ...extra });

// Today's boosted creature and boss. A failure keeps the last known value.
try {
  const creature = (await get('creatures', 2)).creatures?.boosted;
  const boss = (await get('boostablebosses', 2)).boostable_bosses?.boosted;
  const slim = x => x?.name ? { name: x.name, image: x.image_url } : null;
  if (slim(creature) && slim(boss)) state.boosted = { creature: slim(creature), boss: slim(boss) };
} catch (e) {
  console.warn(`Boosted creature and boss not updated: ${e.message}`);
}

// 1. Rosters and who is online. If this fails the run stops and nothing changes.
const world = (await get(`world/${encodeURIComponent(config.world)}`)).world;
if (!Array.isArray(world?.online_players)) throw new Error('No online list for this world');
const online = new Set(world.online_players.map(p => lower(p.name)));

const rosters = [];
for (const name of tracked) {
  const g = (await get(`guild/${encodeURIComponent(name)}`)).guild;
  if (!g?.members?.length || lower(g.world) !== lower(config.world)) {
    throw new Error(`Guild "${name}" not found on ${config.world}`);
  }
  rosters.push(g);
}

const current = new Set();
for (const g of rosters) {
  const before = state.guilds[g.name]?.members;
  const names = g.members.map(m => m.name);
  if (before) {
    for (const n of names) if (!before.includes(n)) state.changes.unshift({ at: now, type: 'joined', name: n, guild: g.name });
    for (const n of before) if (!names.includes(n)) state.changes.unshift({ at: now, type: 'left', name: n, guild: g.name });
  }
  state.guilds[g.name] = { members: names, enemy: isEnemy(g.name) };

  for (const m of g.members) {
    const key = lower(m.name);
    current.add(key);
    const p = state.players[key] ??= {
      seconds: 0, gain: 0, loss: 0, firstXp: null, lastXp: null, history: {}, firstLevel: m.level, deathsChecked: 0,
    };
    const is = online.has(key);
    if (continuous && p.online && is) p.seconds += gap / 1000;
    if (continuous && p.online !== undefined && p.online !== is) {
      event(is ? 'login' : 'logout', m.name, g.name);
      if (isEnemy(g.name)) moved[is ? 'login' : 'logout'].push({ name: m.name, level: m.level, vocation: m.vocation });
      if (is) p.logins = (p.logins ?? 0) + 1;
    }
    if (is) { p.hours ??= {}; const h = new Date(now).getUTCHours(); p.hours[h] = (p.hours[h] ?? 0) + 1; }
    p.session = is ? (continuous && p.online ? p.session : now) : null;
    if (p.level > m.level) event('level-loss', m.name, g.name, { levels: p.level - m.level });
    Object.assign(p, { name: m.name, guild: g.name, level: m.level, vocation: m.vocation, rank: m.rank, online: is });
  }

  const on = g.members.filter(m => online.has(lower(m.name))).length;
  const hour = ((state.hours[g.name] ??= {})[new Date(now).getUTCHours()] ??= { sum: 0, n: 0 });
  hour.sum += on; hour.n++;
  const days = (state.days[g.name] ??= {});
  const date = new Date(now).toISOString().slice(0, 10);
  days[date] = Math.max(days[date] ?? 0, on);
}
// People who left (or guilds removed from config) keep their history but drop off the roster.
for (const [key, p] of Object.entries(state.players)) {
  if (!current.has(key)) Object.assign(p, { guild: null, online: undefined, session: null });
}
for (const name of Object.keys(state.guilds)) {
  if (!rosters.some(g => g.name === name)) delete state.guilds[name];
}

// Enemies who move together. Large waves (server save) are ignored.
for (const list of Object.values(moved)) {
  if (list.length < 2 || list.length > 12) continue;
  const names = list.map(x => x.name).sort();
  names.forEach((a, i) => names.slice(i + 1).forEach(b => {
    state.pairs[`${a}|${b}`] = (state.pairs[`${a}|${b}`] ?? 0) + 1;
  }));
}

// 2. Experience, once an hour. Tibia only publishes exact XP for the top 1000 per world.
if (now - state.xpChecked >= 55 * 60e3) {
  try {
    const found = new Map();
    for (let page = 1; page <= 20; page++) {
      const h = (await get(`highscores/${encodeURIComponent(config.world)}/experience/all/${page}`)).highscores;
      if (!Array.isArray(h?.highscore_list)) throw new Error('Unexpected highscore response');
      for (const x of h.highscore_list) if (current.has(lower(x.name))) found.set(lower(x.name), x.value);
      if (found.size === current.size || page >= h.highscore_page.total_pages) break;
      await sleep(PAUSE);
    }
    for (const [key, xp] of found) {
      const p = state.players[key];
      if (p.firstXp === null) { p.firstXp = xp; p.firstXpAt = now; }
      else if (xp > p.lastXp) { p.gain += xp - p.lastXp; p.recentGain = xp - p.lastXp; p.recentGainAt = now; }
      else p.loss += p.lastXp - xp;
      p.lastXp = xp; p.lastXpAt = now;
      p.history[today] = xp;
      for (const d of Object.keys(p.history)) if (d < today - 35) delete p.history[d];
    }
    state.xpChecked = now;
    console.log(`XP: ${found.size} of ${current.size} members are on the highscores`);
  } catch (e) {
    console.warn(`XP skipped this run: ${e.message}`);
  }
}

// 3. Deaths. Online players first, then whoever was checked longest ago.
const queue = [...current].map(k => state.players[k])
  .sort((a, b) => Number(b.online) - Number(a.online) || a.deathsChecked - b.deathsChecked);
// Keep a third of each batch for offline members so a busy war cannot starve them.
const active = queue.filter(p => p.online).sort((a, b) => a.deathsChecked - b.deathsChecked).slice(0, DEATH_BATCH * 2 / 3);
const rest = queue.filter(p => !active.includes(p)).sort((a, b) => a.deathsChecked - b.deathsChecked);
let failed = 0;
for (const p of [...active, ...rest].slice(0, DEATH_BATCH)) {
  if (outOfTime(5)) break;
  try {
    const c = (await get(`character/${encodeURIComponent(p.name)}`, 2)).character;
    if (!c?.character?.name) throw new Error('No character in response');
    for (const d of c.deaths ?? []) {
      const at = Date.parse(d.time);
      if (!Number.isFinite(at)) continue;
      const key = `${lower(p.name)}|${d.time}`;
      const players = list => (list ?? []).filter(k => k.player).map(k => k.name);
      // Records saved by the earlier version have no killer names, so fill them in.
      if (state.deaths[key]?.killers) continue;
      state.deaths[key] = {
        guild: p.guild, ...state.deaths[key],
        at, name: p.name, level: d.level,
        pvp: (d.killers ?? []).some(k => k.player),
        killers: players(d.killers), assists: players(d.assists),
        reason: d.reason || (d.killers ?? []).map(k => k.name).join(', '),
      };
    }
    p.deathsChecked = now;
  } catch { failed++; }
  await sleep(PAUSE);
}
if (failed) console.warn(`${failed} character pages could not be read; they will be retried`);

// Protected guilds. Only their killers are published, not their roster or online times.
// A missing guild is reported on the site and does not stop the run.
const guarded = new Map(), missing = [];
for (const guild of config.protect) {
  try {
    const g = (await get(`guild/${encodeURIComponent(guild)}`)).guild;
    if (!g?.members?.length || lower(g.world) !== lower(config.world)) throw new Error(`not found on ${config.world}`);
    for (const m of g.members) guarded.set(lower(m.name), m.name);
  } catch (e) {
    missing.push(guild);
    console.warn(`Protected guild "${guild}" skipped: ${e.message}`);
  }
}
const due = [...guarded].sort((a, b) => (state.guarded[a[0]] ?? 0) - (state.guarded[b[0]] ?? 0)).slice(0, DEATH_BATCH);
for (const [key, name] of due) {
  if (outOfTime(8)) break;
  state.guarded[key] = now;
  try {
    const c = (await get(`character/${encodeURIComponent(name)}`, 2)).character;
    if (!c?.character?.name) throw new Error('No character in response');
    for (const d of c.deaths ?? []) {
      const at = Date.parse(d.time);
      if (!Number.isFinite(at)) continue;
      for (const [list, assist] of [[d.killers, false], [d.assists, true]]) {
        for (const k of list ?? []) {
          if (!k.player || guarded.has(lower(k.name))) continue;
          const h = state.hunted[lower(k.name)] ??= { name: k.name, kills: {} };
          const id = `${key}|${d.time}`;
          if (!h.kills[id] || !assist) h.kills[id] = { at, victim: name, level: d.level, assist };
        }
      }
    }
  } catch { /* try again next run */ }
  await sleep(PAUSE);
}
for (const key of guarded.keys()) delete state.hunted[key];  // joined a protected guild
state.missingGuilds = missing;

// 4. Level and guild of outside killers, a few per run, refreshed weekly.
const unknown = new Set();
for (const d of Object.values(state.deaths)) {
  if (now - d.at > 30 * DAY || !d.guild) continue;
  for (const n of [...(d.killers ?? []), ...(d.assists ?? [])]) {
    if (!current.has(lower(n)) && !(now - state.outsiders[lower(n)]?.checked < 7 * DAY)) unknown.add(n);
  }
}
for (const h of Object.values(state.hunted)) {
  if (!current.has(lower(h.name)) && !(now - state.outsiders[lower(h.name)]?.checked < 7 * DAY)) unknown.add(h.name);
}
for (const name of [...unknown].slice(0, 25)) {
  if (outOfTime(9)) break;
  try {
    const info = (await get(`character/${encodeURIComponent(name)}`, 1)).character?.character;
    state.outsiders[lower(name)] = { name, level: info?.level || null, vocation: info?.vocation || null,
      guild: info?.guild?.name || null, checked: now };
  } catch { /* try again next run */ }
  await sleep(PAUSE);
}

state.events = state.events.slice(0, 1000);
state.changes = state.changes.slice(0, 500);
state.updated = now;
state.team = config.team;
state.blessings = config.blessings ?? 7;
await mkdir('data', { recursive: true });
await writeFile('data/state.tmp', JSON.stringify(state));
await rename('data/state.tmp', 'data/state.json');
console.log(`Saved ${current.size} members, ${online.size} players online on ${config.world}, ${Object.keys(state.deaths).length} deaths on record`);
