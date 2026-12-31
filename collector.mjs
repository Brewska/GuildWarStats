// Fetches public Tibia data from TibiaData and adds it to data/state.json.
// Run with: node collector.mjs   (Node 20 or newer, no packages needed)
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';

const API = process.env.TIBIA_API || 'https://api.tibiadata.com/v4';
const PAUSE = Number(process.env.PAUSE_MS ?? 600);
const DEATH_BATCH = 150;            // character pages checked per run
const MAX_GAP = 45 * 60e3;          // longer gaps are not counted as online time
const DAY = 86400e3;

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
const state = await load('data/state.json', {
  started: Date.now(), updated: null, xpChecked: 0,
  guilds: {}, players: {}, deaths: {}, events: [], hours: {}, days: {},
});
const now = Date.now();
const today = Math.floor(now / DAY);
const gap = state.updated ? now - state.updated : Infinity;
const continuous = gap <= MAX_GAP;
const event = (type, name, guild, extra = {}) => state.events.unshift({ at: now, type, name, guild, ...extra });

// 1. Rosters and who is online. If this fails the run stops and nothing changes.
const world = (await get(`world/${encodeURIComponent(config.world)}`)).world;
if (!Array.isArray(world?.online_players)) throw new Error('No online list for this world');
const online = new Set(world.online_players.map(p => lower(p.name)));

const rosters = [];
for (const name of config.guilds) {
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
    for (const n of names) if (!before.includes(n)) event('joined', n, g.name);
    for (const n of before) if (!names.includes(n)) event('left', n, g.name);
  }
  state.guilds[g.name] = { members: names };

  for (const m of g.members) {
    const key = lower(m.name);
    current.add(key);
    const p = state.players[key] ??= {
      seconds: 0, gain: 0, loss: 0, firstXp: null, lastXp: null, history: {}, firstLevel: m.level, deathsChecked: 0,
    };
    const is = online.has(key);
    if (continuous && p.online && is) p.seconds += gap / 1000;
    if (continuous && p.online !== undefined && p.online !== is) event(is ? 'login' : 'logout', m.name, g.name);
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
      else if (xp > p.lastXp) p.gain += xp - p.lastXp;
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
  try {
    const c = (await get(`character/${encodeURIComponent(p.name)}`, 2)).character;
    if (!c?.character?.name) throw new Error('No character in response');
    for (const d of c.deaths ?? []) {
      const at = Date.parse(d.time);
      if (!Number.isFinite(at)) continue;
      state.deaths[`${lower(p.name)}|${d.time}`] ??= {
        at, name: p.name, guild: p.guild, level: d.level,
        pvp: (d.killers ?? []).some(k => k.player),
        reason: d.reason || (d.killers ?? []).map(k => k.name).join(', '),
      };
    }
    p.deathsChecked = now;
  } catch { failed++; }
  await sleep(PAUSE);
}
if (failed) console.warn(`${failed} character pages could not be read; they will be retried`);

state.events = state.events.slice(0, 500);
state.updated = now;
await mkdir('data', { recursive: true });
await writeFile('data/state.tmp', JSON.stringify(state));
await rename('data/state.tmp', 'data/state.json');
console.log(`Saved ${current.size} members, ${online.size} players online on ${config.world}, ${Object.keys(state.deaths).length} deaths on record`);
