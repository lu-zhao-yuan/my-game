'use strict';

const $ = id => document.getElementById(id);
const SAVE_KEY = 'westcrown-p2p-save-v1';
const urlRoom = normalizeRoomCode(new URLSearchParams(location.search).get('room') || '');

let s = fresh(0);
let sessionMode = 'none'; // 'none' | 'online' | 'hotseat'
let mySide = 0;           // 0: 西冠自治邦, 1: 阿爾瓦倫帝國
let hostSideChoice = '0'; // '0' | '1' | 'random'
let hostSideActual = 0;
let resumeSaved = false;
let lobbyTab = 'peerjs';  // 'peerjs' | 'manual'
let lobbyStatus = { cls: '', text: '' };
let manualOfferText = '';
let manualAnswerText = '';

let selected = capitals[0], mode = '', pending = null, type = 0, kind = 'farm', notice = '', scale = 1;
let view = 'unit', panel = 'none', faction = 0, factionDrawerOpen = false;
let recruitTab = 'all', modalKind = '', busy = false;
let chatMessages = [], unreadChat = 0;

const r = 22.6, dx = Math.sqrt(3) * r;
const point = k => [24 + dx * (k % W + Math.floor(k / W) % 2 / 2), 28 + 1.5 * r * Math.floor(k / W)];
const corners = Array.from({ length: 6 }, (_, i) => [r * Math.cos((i * 60 - 90) * Math.PI / 180), r * Math.sin((i * 60 - 90) * Math.PI / 180)]);
const poly = corners.map(p => p.join(',')).join(' ');

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function playTurnChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.07, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.26);
    });
    setTimeout(() => ctx.close().catch(() => {}), 600);
  } catch {}
}

function viewingSide() {
  return sessionMode === 'hotseat' ? s.turn : mySide;
}

function isMyTurn() {
  if (s.result || sessionMode === 'none') return false;
  if (sessionMode === 'hotseat') return true;
  return p2p.isConnected() && mySide === s.turn;
}

function loadSavedMatch() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!raw?.state) return null;
    const st = migrate(raw.state);
    return st ? { state: st, hostSide: raw.hostSide ?? 0, round: st.round || 1 } : null;
  } catch { return null; }
}

function saveMatchLocal() {
  if (sessionMode === 'none') return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      state: serializeState(s),
      hostSide: hostSideActual,
      savedAt: Date.now()
    }));
  } catch {}
}

function defs() {
  return '<defs><clipPath id="cityFlagClip"><rect x="-8" y="-21" width="16" height="10" rx="1.4"/></clipPath><g id="trees" fill="#527863" stroke="#365747" stroke-width=".8"><path d="M-9 6l6-12 6 12zM-1 7l6-16 7 16z"/><path d="M-4 8l5-10 5 10z" fill="#689070"/></g><g id="hill" stroke="#807c60" fill="#b1ac84"><path d="M-14 5l8-11 9 11zm10 0L5-10 16 5z"/><path d="m5-10 3 8 8 7" fill="#8e9373"/></g><g id="city" stroke="#514e40" stroke-width="1.2"><path d="M-13 5v-10l6-5 6 5V5zM0 5V-9l6-6 7 6V5z" fill="#ead5a7"/><path d="m-14-5 7-6 7 6m-1-4 7-7 8 7" fill="#a96c51"/><path d="M4 5v-7h4v7" fill="#6e6854"/></g><g id="fort" stroke="#514e40" stroke-width="1.5"><path d="M-13 6v-20h4v4h4v-4h4v7h3v-7h4v4h4v-4h4V6z" fill="#cec6ad"/><path d="M-3 6v-5a3 3 0 0 1 6 0v5" fill="#626456"/></g></defs>';
}

const worldInfo = {
  title: '西冠自治邦與阿爾瓦倫帝國',
  year: 72,
  flags: ['flags/flag-westcrown.png', 'flags/flag-01.png'],
  lore: ['梅薩・瓦爾多・布蘭卡・維爾嵐（先攻 · 14城 · 梅薩雙民兵）', '「奇皇」奧雷利烏斯・瓦倫三世（後攻 · 10城 · 白曜王都 Lv.3 · 阿爾瓦倫編制）'],
  intro: '新曆 72 年《琉璃雪階與白曜城下盟約》：西關四地在「斷枝玫瑰」艾蕾諾拉帶領下起兵，與奇皇的阿爾瓦倫帝國決戰。控制 18 / 24 座主城或攻滅敵軍全城即勝。'
};

function flagUrl(f) { return f >= 0 && f < worldInfo.flags.length ? worldInfo.flags[f] : ''; }
function flagImg(f, size = 'flagSm') {
  const url = flagUrl(f);
  if (url) return '<img class="flagImg ' + size + '" src="' + url + '" alt="' + names[f] + '國旗" style="border-color:' + colors[f] + '">';
  return '<span class="diploDot" style="background:' + colors[f] + '"></span>';
}

const hudIcons = {
  round: '<svg class="hudIcon" viewBox="0 0 16 16" fill="none" stroke="#f0d38c" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2h8M4 14h8M5 2v2.4L8 7.5l3-3.1V2M5 14v-2.4L8 8.5l3 3.1V14"/></svg>',
  city: '<svg class="hudIcon" viewBox="0 0 16 16" fill="#e5cfa0" stroke="#243537" stroke-width=".7"><path d="M2 14V5h2v2h2V4h4v3h2V5h2v9H9.5v-3.2a1.5 1.5 0 0 0-3 0V14Z"/></svg>',
  gold: '<svg class="hudIcon" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.4" fill="#e8ba54" stroke="#8a621c" stroke-width="1.2"/><circle cx="8" cy="8" r="3.6" fill="none" stroke="#fff0b8" stroke-width="1"/><path d="M8 5.6v4.8" stroke="#8a621c" stroke-width="1.1"/></svg>',
  food: '<svg class="hudIcon" viewBox="0 0 16 16" fill="none" stroke="#a6df7e" stroke-width="1.3" stroke-linecap="round"><path d="M8 14V3"/><path d="M8 11C5 10.5 4.2 8.2 4.8 6.8 6.2 7.2 7.5 8.5 8 11Zm0-3.5C11 7 11.8 4.7 11.2 3.3 9.8 3.7 8.5 5 8 7.5Zm0 0C5 7 4.2 4.7 4.8 3.3 6.2 3.7 7.5 5 8 7.5Zm0 3.5C11 10.5 11.8 8.2 11.2 6.8 9.8 7.2 8.5 8.5 8 11Z" fill="#9cd673" stroke="none"/></svg>',
  iron: '<svg class="hudIcon" viewBox="0 0 16 16" fill="#9cc4db" stroke="#2c4452" stroke-width=".9" stroke-linejoin="round"><path d="M3 11.5 5.2 5.5h5.6L13 11.5Z"/><path d="M5.2 5.5 7 7.5h4.2" fill="none" stroke="#dff1fa" stroke-width=".9"/></svg>',
  pop: '<svg class="hudIcon" viewBox="0 0 16 16" fill="#d9d1bf"><circle cx="6" cy="5.2" r="2.4"/><path d="M1.8 13.5c.3-2.7 2-4.2 4.2-4.2s3.9 1.5 4.2 4.2Z"/><circle cx="11.2" cy="6.2" r="1.9" opacity=".8"/><path d="M9.6 13.5c.2-1.9 1.2-3.2 2.8-3.2 1.2 0 2.1.8 2.4 3.2Z" opacity=".8"/></svg>'
};

const weaponPaths = [
  '<path d="m3 0 6-9-1 8-4 4m-3-3 5 4M1 4l-3 4"/><path d="m-8-4 7-1 2 4q-1 6-5 8-5-4-4-11z" fill="#d3b770"/>',
  '<path d="m-7 9 13-17m-4 4 6-6-2 8z"/><path d="m-8-5 3 2 6 11-2 1z"/>',
  '<path d="m-9 5 3-5 1-7 3 3 4-1 4 5-2 3-5-2-3 6z" fill="#d1ad7c"/><path d="M2 7q6-2 8-10 1 8-6 12z"/>',
  '<path d="m-9 5 3-5 1-7 3 3 4-1 4 5-2 3-5-2-3 6z" fill="#bfaa83"/><path d="M2 9 7-17m-3 4 4-6-1 8z"/>',
  '<path d="M-8-8Q12-5 8 9L-8-8z" fill="none"/><path d="m-6 7 13-13m-4 0 5-1-1 5"/>',
  '<path d="m-7 8 13-14M-9-4Q3-5 6 9L-9-4z" fill="none"/><path d="m-4 9 6-8-2-2-7 8z"/>',
  '<path d="m-6 10 7-13" stroke-width="3"/><path d="m3-10 2 4 5 1-4 3 1 5-4-3-5 1 2-4-3-4 5 1z" fill="#ffda63"/>',
  '<path d="m-6 10 8-14" stroke-width="3"/><path d="m4-10-7 9h5l-3 7 10-12H4z" fill="#67cad7"/>',
  '<path d="m-7 10 8-14" stroke-width="3"/><path d="M7-10A7 7 0 1 0 9 2Q1 1 7-10z" fill="#ab86da"/>',
  '<path d="M-6 9 6-8M-1-5l7 5M-7 3q-2-6 2-9 4 5 2 8z" fill="#eac65d"/>',
  '<path d="m-7 9 9-13" stroke-width="3"/><path d="m-5-6 4-4 11 7-4 5z" fill="#bfaa86"/>',
  '<path d="M-9-5H5l4 9H-9z" fill="#d1b17a"/><circle cx="-5" cy="7" r="3"/><circle cx="6" cy="7" r="3"/><path d="M-3-1h7m-3-3v6" stroke="#3e8865"/>',
  '<path d="M-6 7V-10m1 0 14 3-13 5" fill="#cf765c"/><path d="M-10 4H7v3h-17z"/><circle cx="-6" cy="8" r="2"/><circle cx="4" cy="8" r="2"/>',
  '<path d="M-8 6q7-3 13-15 2 9-7 16z" fill="#e6dcc0"/><path d="m-7 4 4 4M-9 8l3-3"/><path d="M-9-7h7l2 4-5 3-4-2z" fill="#9fb0b5"/>',
  '<path d="m-8 9 17-19 1 3-15 17z" fill="#f3ebd2"/><path d="m-7 2 7 6M-9 9l3-3" stroke-width="2.2"/>',
  '<path d="m-8 9 16-18m-5 1 5-1-1 5M-3 10 10-5m-4 1 4-1-1 4"/>',
  '<path d="m-9 5 3-5 1-7 3 3 4-1 4 5-2 3-5-2-3 6z" fill="#c9ae82"/><path d="m2 8 7-17m-4 9 5 2"/>'
];

const siteMark = { farm: '🌾', mine: '⛏', market: '⚖', town: '⌂', fort: '♜', camp: '⛺', church: '✚', wall: '🧱' };
function glyph(t) { return '<g fill="#f5edd4" stroke="#253335" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + weaponPaths[roster[t].icon] + '</g>'; }
function chip(m, f) { return '<svg role="img" aria-label="' + roster[m.type].name + '" width="32" height="32" viewBox="-13 -13 26 26"><circle r="12" fill="' + colors[f] + '"/>' + glyph(m.type) + '</svg>'; }
function badgeArt(u, atSite) {
  if (!u) return '';
  const n = u.members.length, sz = n === 1 ? 1 : .68;
  return u.members.map((m, i) => '<g transform="translate(' + ((i - (n - 1) / 2) * 12) + ' ' + (atSite ? -10 : 0) + ') scale(' + sz + ')"><circle r="10.8" fill="' + colors[u.f] + '" stroke="#263d40" stroke-width="1.6"/>' + glyph(m.type) + '<rect x="-9" y="10" width="18" height="3" fill="#31403c"/><rect x="-9" y="10" width="' + 18 * m.hp / maxHp(m) + '" height="3" fill="#edd294"/></g>').join('');
}

const tintCache = new Map();
function landTint(t, f) {
  const k = t.region + f;
  if (!tintCache.has(k)) {
    const base = t.region === '西脊山脈' ? [136, 128, 113] : [169, 189, 150];
    tintCache.set(k, 'rgb(' + base.map((c, i) => Math.round(c * .23 + parseInt(colors[f].slice(1 + i * 2, 3 + i * 2), 16) * .77)).join(',') + ')');
  }
  return tintCache.get(k);
}

function tileArt(k) {
  const t = tiles[k], p = point(k), u = s.units[k], f = owner(s, k), land = t.land;
  let interior = t.city >= 0 ? '<use href="#city" y="-3"/>' : s.sites[k] === 'fort' ? '<use href="#fort" y="-3"/>' : s.sites[k] ? '<text text-anchor="middle" y="3" font-size="16">' + siteMark[s.sites[k]] + '</text>' : !land ? (t.region === '域外疆界' || t.region === '西脊山脈' ? '' : (k * 23) % 9 < 2 ? '<path d="M-8 2q4-3 8 0t8 0" fill="none" stroke="#699197" opacity=".42"/>' : '') : t.terrain === '森林' ? '<use href="#trees" x="-5"/><use href="#trees" x="5" y="2"/>' : t.terrain === '樹林' ? '<use href="#trees"/>' : t.terrain === '丘陵' ? '<use href="#hill"/>' : '';
  if (s.sites[k] === 'wall') {
    const hp = s.walls[k] / wallMax(s, k);
    interior = '<g stroke="#423e35" stroke-width="1.4" fill="' + (hp ? '#ead7ae' : '#9a9282') + '"><path d="M-17 4V-10h6v4h5v-4h6v4h5v-4h6v4h5V4z"/><path d="M-17 -2h33M-9 -6v4M0 -2v6M9 -6v4"/></g><rect x="-15" y="5" width="30" height="3" fill="#422d25"/><rect x="-15" y="5" width="' + (30 * hp) + '" height="3" fill="#f5d065"/>';
  }
  if (t.region === '西脊山脈' && !land) interior = '<path d="M-19 10 0-17 19 10Z" fill="#676966" stroke="#454743"/><path d="M-8 -6 0-17 8-6 3-8 0-4Z" fill="#f1f6ee"/>';
  let borders = '';
  if (land) for (let i = 0; i < 6; i++) {
    const a = corners[i], b = corners[(i + 1) % 6], x = p[0] + a[0] + b[0], y = p[1] + a[1] + b[1];
    const j = adj[k].find(n => Math.hypot(point(n)[0] - x, point(n)[1] - y) < 1);
    if (j === undefined || tiles[j].zone !== t.zone) borders += '<path d="M' + a + 'L' + b + '" stroke="' + colors[f] + '" stroke-width="3" fill="none"/>';
  }
  const badge = u ? '<g data-unit="1">' + badgeArt(u, !!s.sites[k] || t.city >= 0) + '</g>' : (t.city >= 0 && flagUrl(f) ? '<g pointer-events="none"><line x1="-8.5" y1="-10" x2="-8.5" y2="-21.5" stroke="#f0dfb4" stroke-width="1.2"/><image href="' + flagUrl(f) + '" x="-8" y="-21" width="16" height="10" preserveAspectRatio="xMidYMid slice" clip-path="url(#cityFlagClip)"/><rect x="-8" y="-21" width="16" height="10" rx="1.4" fill="none" stroke="' + colors[f] + '" stroke-width="1"/></g>' : '');
  const label = t.city >= 0 ? seats[t.city][0] : facilities[s.sites[k]] || '';
  return '<g class="cell" data-k="' + k + '" tabindex="' + (k === selected ? 0 : -1) + '" role="button" aria-label="' + describe(k) + '" transform="translate(' + p + ')"><title>' + describe(k) + '</title><polygon class="tile" points="' + poly + '" fill="' + (land ? landTint(t, f) : t.region === '西脊山脈' ? '#999683' : t.region === '域外疆界' ? '#111a1e' : ['#345d68', '#345c65', '#365e68'][k % 3]) + '" stroke="' + (land ? '#758679' : t.region === '域外疆界' ? '#1b2a30' : '#416873') + '" stroke-width=".85"/>' + borders + interior + badge + (label ? '<text y="16" fill="#fff4d5" class="unitLabel" font-size="10" text-anchor="middle">' + label + '</text>' : '') + '</g>';
}

function describe(k) {
  const t = tiles[k], u = s.units[k];
  return (t.land ? (names[owner(s, k)] + ' · ' + seats[t.zone][0] + '領 · ' + (t.city >= 0 ? '城市' : facilities[s.sites[k]] || t.terrain)) : t.region === '西脊山脈' ? '山脈 · 不可通行' : t.region === '域外疆界' ? '域外疆界 · 本戰區邊界外' : t.region || '海域') + (u ? ' · ' + u.members.map(m => roster[m.type].name).join('、') : '');
}
function outline(k, color, thick) { const p = point(k); return '<polygon transform="translate(' + p + ') scale(.9)" points="' + poly + '" stroke="' + color + '" stroke-width="' + thick + '" fill="' + color + '" fill-opacity=".12" pointer-events="none"/>'; }
function directTargets(k) { const u = s.units[k]; return isMyTurn() && u && u.f === viewingSide() && u.ap > 0 ? targets(s, k) : []; }
function attackMarker(k) { const [x, y] = point(k); return '<g class="attackMark" pointer-events="none" transform="translate(' + x + ' ' + y + ')"><polygon points="' + poly + '" transform="scale(.9)" stroke="#e24a3b" stroke-width="2.6" fill="#d93829" fill-opacity=".18"/><g transform="translate(0 -15)"><circle r="7.5" fill="#8f231c" stroke="#ffd89c" stroke-width="1.3"/><path d="M-3.5 3.5L3.5 -3.5M1.2 -3.5H3.5V-1.2M-3.5 -3.5L3.5 3.5M-1.2 -3.5H-3.5V-1.2" stroke="#fff3d6" stroke-width="1.3" stroke-linecap="round" fill="none"/></g></g>'; }
function readyAttackBadges() {
  if (!isMyTurn() || view !== 'unit') return '';
  const f = viewingSide();
  let out = '';
  for (const [pos, u] of Object.entries(s.units)) {
    if (u.f !== f || u.ap <= 0) continue;
    const k = +pos;
    if (!targets(s, k).length) continue;
    const [x, y] = point(k);
    out += '<g class="attackMark" pointer-events="none" transform="translate(' + (x + 12) + ' ' + (y - 13) + ')"><circle r="6.8" fill="#b72f20" stroke="#ffe5a4" stroke-width="1.4"/><path d="M-3 3L3 -3M-3 -3L3 3" stroke="#fff4d5" stroke-width="1.5" stroke-linecap="round"/></g>';
  }
  return out;
}
function choices() {
  if (!isMyTurn()) return [];
  const f = viewingSide();
  if (mode === 'heal') return adj[selected].filter(j => s.units[j]?.f === f && wounded(s.units[j]));
  if (mode === 'build') return buildSlots(s, selected, kind, f);
  if (panel === 'unit' && !mode && s.units[selected]?.f === f) return [...routes(s, selected).keys()];
  if (mode === 'attack') return targets(s, selected);
  if (mode === 'deploy') return slots(s, selected);
  return [];
}
function button(action, label, disabled = false, cls = '') {
  return '<button type="button" ' + (cls ? 'class="' + cls + '" ' : '') + 'data-action="' + action + '" ' + (disabled ? 'disabled' : '') + '>' + label + '</button>';
}

const goodNames = { gold: '金幣', food: '糧食', iron: '鐵礦' };
function fmt(n) { return Number(n.toFixed(2)); }
function fraction(bill, rate) { return Object.fromEntries(Object.entries(bill).map(([g, n]) => [g, Math.floor(n * rate)])); }
function amounts(obj) { return Object.entries(obj).map(([g, n]) => goodNames[g] + ' ' + fmt(n)).join(' · '); }

function auraPreview(k, u) {
  if (panel !== 'unit' || (!sources(u, SUPPLY) && !sources(u, BANNER))) return '';
  const color = sources(u, SUPPLY) ? '#d4ffcf' : '#ffdf91';
  const perimeter = tiles.flatMap((t, i) => {
    if (distance(k, i) !== 3) return [];
    const [x, y] = point(i);
    return corners.map(([ax, ay], index) => {
      const [bx, by] = corners[(index + 1) % 6];
      const neighbor = adj[i].find(j => Math.hypot(point(j)[0] - x - ax - bx, point(j)[1] - y - ay - by) < 1);
      return neighbor === undefined || distance(k, neighbor) > 3 ? 'M' + (x + ax) + ' ' + (y + ay) + 'L' + (x + bx) + ' ' + (y + by) : '';
    });
  }).join('');
  return '<g pointer-events="none"><path d="' + perimeter + '" stroke="' + color + '" stroke-opacity=".52" stroke-width="2" fill="none"/>' + tiles.map((t, i) => {
    if (distance(k, i) > 3) return '';
    return '<polygon transform="translate(' + point(i) + ')" points="' + poly + '" fill="' + color + '" fill-opacity=".13" stroke="' + color + '" stroke-opacity=".28"/>';
  }).join('') + '</g>';
}

function renderHud() {
  const f = viewingSide();
  const inc = economy(s, f, true);
  const cities = s.owner.filter(v => v === f).length;
  const goalCities = victoryTarget();
  const ratePct = Math.round(inc.rate * 100);
  const popCls = inc.rate <= .4 ? 'dangerChip' : inc.rate < 1 ? 'warn' : '';
  const resChips = goods.map(g => {
    const d = fmt(inc[g]);
    return '<span class="hudChip" title="' + goodNames[g] + '：目前 ' + fmt(s[g][f]) + '，下回合預計 ' + (d >= 0 ? '+' : '') + d + '">' + hudIcons[g] + '<span class="hudVal">' + fmt(s[g][f]) + '</span><span class="hudDelta' + (d < 0 ? ' neg' : '') + '">' + (d >= 0 ? '+' : '') + d + '</span></span>';
  }).join('');
  const turnChip = sessionMode === 'none'
    ? '<span class="hudChip waitTurnChip">尚未開戰</span>'
    : s.result
      ? '<span class="hudChip myTurnChip">對戰結束</span>'
      : isMyTurn()
        ? '<span class="hudChip myTurnChip">⚔ 輪到我方</span>'
        : '<span class="hudChip waitTurnChip">⏳ ' + names[s.turn] + '行動中</span>';
  $('stats').innerHTML =
    '<span class="hudChip factionChip" style="border-color:' + colors[f] + '" title="我方勢力：' + names[f] + '">' + flagImg(f, 'flagSm') + names[f] + '</span>' +
    turnChip +
    '<span class="hudChip" title="目前回合數">' + hudIcons.round + '<span class="hudVal">第 ' + s.round + ' 回合</span></span>' +
    '<span class="hudChip" title="控制主城進度：' + cities + ' / ' + goalCities + '">' + hudIcons.city + '<span class="hudVal">' + cities + ' / ' + goalCities + '</span></span>' +
    resChips +
    '<span class="hudChip ' + popCls + '" title="人口 ' + fmt(inc.pop) + ' / ' + fmt(inc.cap) + ' · ' + inc.state + ' · 收穫效率 ' + ratePct + '%">' + hudIcons.pop + '<span class="hudVal">' + fmt(inc.pop) + '/' + fmt(inc.cap) + '</span><span class="hudSub">' + ratePct + '%</span></span>';
}

function renderTurnBanner() {
  const el = $('turnBanner');
  if (sessionMode === 'none') {
    el.hidden = true;
    return;
  }
  if (s.result) {
    el.className = 'victory';
    el.innerHTML = '🏆 ' + escapeHtml(s.result) + ' <button type="button" class="gold" id="bannerRematch" style="padding:2px 10px;font-size:13px;margin-left:6px">請求再戰</button>';
    el.hidden = false;
    $('bannerRematch').onclick = () => requestRematch();
    return;
  }
  if (sessionMode === 'online' && !p2p.isConnected()) {
    el.className = 'wait';
    el.textContent = p2p.role === 'host' ? '⚠ 對手暫時斷線，保持此分頁等待對手以原房號重連…' : '⚠ 與房主失去連線，請點「連線大廳」重連。';
    el.hidden = false;
    return;
  }
  if (isMyTurn()) {
    el.className = '';
    el.textContent = sessionMode === 'hotseat'
      ? '⚔ 單機熱座 · 目前為【' + names[s.turn] + '】第 ' + s.round + ' 回合'
      : '⚔ 輪到你行動 · ' + names[mySide] + '（第 ' + s.round + ' 回合）';
    el.hidden = false;
  } else {
    el.className = 'wait';
    el.textContent = '⏳ 等待對手行動 · 【' + names[s.turn] + '】第 ' + s.round + ' 回合中…';
    el.hidden = false;
  }
}

function formation(u) {
  if (!u) return '';
  const f = viewingSide();
  const manage = isMyTurn() && !s.plan && !mode && u.f === f;
  const delta = Number((u.spirit * SPIRIT_RATE * 100).toFixed(2));
  let html = '<div class="statStrip">' +
    '<div class="statBox"><small>編隊</small><b>' + u.members.length + ' / 3</b></div>' +
    '<div class="statBox"><small>行動力</small><b>' + u.ap + ' / ' + (u.extraAP ? 3 : 2) + '</b></div>' +
    '<div class="statBox"><small>移動 / 士氣</small><b>' + pace(u) + ' / ' + u.spirit + '</b></div>' +
    '</div>';
  const notes = [];
  for (const m of u.members) {
    if (m.type === SUPPLY) notes.push('補給範圍 3 格 · 回復 ' + 3 * m.lv + '%');
    if (m.type === BANNER) notes.push('戰旗範圍 3 格 · 士氣 +' + bannerSpirit(m.lv));
  }
  if (u.mobilizing) notes.push('新編隊下回合可行軍（本回合可攻擊）');
  if (notes.length) html += '<div class="infoCard">' + notes.map(n => '<p>' + n + '</p>').join('') + '</div>';
  html += '<h3>編隊士兵</h3>';
  if (u.members.some(m => roster[m.type].range > 0)) html += '<p class="sub">可反擊 ' + countersLeft(u) + ' / ' + COUNTER_LIMIT + ' 次</p>';
  html += u.members.map((m, i) => {
    const cap = maxHp(m);
    const controls = manage ? (u.members.length > 1 ? button('up' + i, '前移', i === 0) + button('down' + i, '後移', i === u.members.length - 1) : '') + button('openDismiss' + i, '解僱', false, 'danger') : '';
    return '<div class="troop">' + chip(m, u.f) + '<div class="troopMain"><b>' + roster[m.type].name + ' Lv.' + m.lv + '</b><small>生命 ' + m.hp + '/' + cap + '　攻 ' + power(m) + '　物防 ' + defense(m) + '　魔防 ' + magicDefense(m) + (m.poison ? ' · 中毒 ' + m.poison + ' 回合' : '') + (m.dread ? ' · 挫志（下回合士氣 −' + DARK_DREAD + '）' : '') + '</small>' + hpPreviewBar(m.hp, m.hp, cap) + '<small>' + (m.lv >= MAX_SOLDIER_LEVEL ? '已滿級' : '經驗 ' + m.xp + '/' + threshold(m)) + '</small>' + (traits(m.type) ? '<small>' + traits(m.type) + '</small>' : '') + controls + '</div></div>';
  }).join('');
  const gearBtn = manage ? (u.gear?.left ? button('openGear', '替換裝備', s.owner[tiles[selected].zone] !== u.f) + button('openRemoveGear', '卸除裝備', s.owner[tiles[selected].zone] !== u.f, 'danger') : button('openGear', '製作並裝備', s.owner[tiles[selected].zone] !== u.f)) : '';
  const g = generals[u.general];
  html += '<div class="infoCard"><h3>裝備與將領</h3>';
  if (u.gear?.left) {
    const item = equipment[u.gear.id];
    html += '<p><b>' + item.name + '</b> · 耐久 ' + u.gear.left + '/' + item.uses + '<br><small>' + item.desc + '</small></p>';
  } else html += '<p class="sub">尚未配戴裝備</p>';
  if (gearBtn) html += '<div>' + gearBtn + '</div>';
  if (g) {
    html += '<p style="margin-top:8px"><b>將領 ' + g.name + '</b> · ' + g.arm + '對部隊傷害 +10%</p>';
    if (manage) html += button('skill', g.skill + (u.cooldown ? ' · 冷卻 ' + u.cooldown : '') + ' · ' + g.desc, !!u.cooldown || (u.general === 0 && !wounded(u)) || (u.general === 3 && !adj[selected].some(j => s.units[j]?.f === u.f && wounded(s.units[j]))), 'gold');
  } else if (manage) html += '<div style="margin-top:6px">' + button('openAssign', '指派將領') + '</div>';
  html += '</div>';
  html += '<details class="infoCard"><summary>士氣與兵種克制詳情</summary><p>士氣輸出 ' + delta + '%，承傷 ' + (-delta) + '%　本輪受擊 ' + u.hits + ' 次</p>' + u.members.map(m => '<p>' + roster[m.type].name + ' · ' + roster[m.type].weapon + '（克制 ' + counterLabel(roster[m.type]) + '） · ' + roster[m.type].armor.join('、') + (roster[m.type].armor.includes('盾甲') ? '（弓弩 −25%）' : '') + (roster[m.type].armor.includes('重甲') ? '（劍類 −25%）' : '') + (roster[m.type].armor.includes('銀甲') ? '（法術 −25%）' : '') + '</p>').join('') + '</details>';
  return html;
}

const effects = {
  wall: '耐久大於零時，牆上部隊受到的攻擊與反擊傷害減少 40%。無法升級或重建。',
  farm: '每級每回合增加 400 糧食',
  mine: '每級每回合增加 300 鐵礦',
  market: '每級每回合增加 400 金幣',
  town: '每級增加 5 人口上限',
  fort: '每級三種資源各增產 100，可招募特色兵種',
  camp: '每級提高本領新兵初始等級 1 級，同領地只取最高級軍營',
  church: '每級回復駐軍各 4% 最大生命，每人每回合最多 180 點'
};

function flagMap() {
  const flagDefs = '<defs><clipPath id="bannerFlagClip"><rect x="-83" y="-25" width="54" height="34" rx="3"/></clipPath></defs>';
  const areas = tiles.map((t, k) => {
    const f = owner(s, k);
    const bg = t.land ? colors[f] : t.region === '西脊山脈' ? '#999683' : t.region === '域外疆界' ? '#111a1e' : '#345b65';
    return '<polygon ' + (t.land ? 'data-faction="' + f + '"' : '') + ' transform="translate(' + point(k) + ')" points="' + poly + '" fill="' + bg + '" stroke="' + (t.region === '域外疆界' ? '#18262b' : bg) + '" stroke-width="1"/>';
  }).join('');
  const me = viewingSide();
  return flagDefs + areas + names.map((name, f) => {
    const at = capitals.find(k => owner(s, k) === f) ?? tiles.findIndex((t, k) => t.land && owner(s, k) === f);
    if (at < 0) return '';
    const cityCount = s.owner.filter(v => v === f).length;
    const url = flagUrl(f);
    const nameSize = name.length >= 7 ? 15 : name.length >= 5 ? 17.5 : 20;
    const badge = f === me
      ? '<rect x="16" y="10" width="66" height="19" rx="9.5" fill="#5e4b22" stroke="#e8c37d" stroke-width="1.2"/><text x="49" y="23.5" text-anchor="middle" fill="#ffebba" font-size="11.5" font-weight="700">我方</text>'
      : '<rect x="16" y="10" width="66" height="19" rx="9.5" fill="#5e2624" stroke="#e37c6d" stroke-width="1.2"/><text x="49" y="23.5" text-anchor="middle" fill="#ffd1c4" font-size="11.5" font-weight="700">交戰中</text>';
    return '<g class="banner" role="button" tabindex="0" data-faction="' + f + '" transform="translate(' + point(at) + ') scale(2.05)"><rect class="bannerBox" x="-92" y="-34" width="184" height="68" rx="8" fill="#162b2ef2" stroke="' + colors[f] + '" stroke-width="2.2"/><image href="' + url + '" x="-83" y="-25" width="54" height="34" preserveAspectRatio="xMidYMid slice" clip-path="url(#bannerFlagClip)"/><rect x="-83" y="-25" width="54" height="34" rx="3" fill="none" stroke="' + colors[f] + '" stroke-width="1.5"/><text x="30" y="-3" text-anchor="middle" fill="#fff6dc" stroke="#0f1e20" stroke-width="2.6" paint-order="stroke" font-size="' + nameSize + '" font-weight="700">' + name + '</text><text x="-83" y="24.5" fill="#c2d4cc" font-size="11.5" font-weight="600">' + cityCount + ' 城</text>' + badge + '</g>';
  }).join('');
}

function previewEngagement(s, k, j) {
  const tag = u => u ? { ...u, members: u.members.map((m, _idx) => ({ ...m, _idx })) } : u;
  const units = { ...s.units, [k]: tag(s.units[k]) };
  if (s.units[j]) units[j] = tag(s.units[j]);
  return engagement({ ...s, units }, k, j);
}
function hpPreviewBar(before, after, max) {
  const safe = Math.max(1, max);
  const pBefore = clamp(before / safe * 100, 0, 100).toFixed(1);
  const pAfter = clamp(after / safe * 100, 0, 100).toFixed(1);
  const cls = after <= 0 ? 'crit' : after / safe <= .35 ? 'crit' : after / safe <= .65 ? 'low' : '';
  if (after > before) return '<div class="hpBar" title="原 ' + before + ' → 後 ' + after + ' / ' + max + '"><div class="hpGain" style="width:' + pAfter + '%"></div><div class="hpNow ' + cls + '" style="width:' + pBefore + '%"></div></div>';
  return '<div class="hpBar" title="原 ' + before + ' → 後 ' + after + ' / ' + max + '"><div class="hpPrev" style="width:' + pBefore + '%"></div><div class="hpNow ' + cls + '" style="width:' + pAfter + '%"></div></div>';
}
function outcomeRows(unit, members) {
  const afterMap = new Map(members.map(m => [m._idx, m]));
  return unit.members.map((orig, i) => {
    const after = afterMap.get(i), beforeHp = orig.hp, afterHp = after ? after.hp : 0, cap = after ? maxHp(after) : maxHp(orig), diff = afterHp - beforeHp;
    const lvText = after && after.lv > orig.lv ? 'Lv.' + orig.lv + '→' + after.lv : 'Lv.' + orig.lv;
    const delta = !after ? '<span class="hpDelta">陣亡</span>' : diff < 0 ? '<span class="hpDelta">' + diff + '</span>' : diff > 0 ? '<span class="hpDelta heal">+' + diff + '</span>' : '';
    const hpText = beforeHp === afterHp ? '生命 ' + afterHp + ' / ' + cap : '生命 ' + beforeHp + ' → ' + afterHp + ' / ' + cap;
    return '<div class="survivor' + (after ? '' : ' dead') + '">' + chip(orig, unit.f) + '<div><b>' + roster[orig.type].name + '</b> ' + lvText +
      (after?.poison ? ' · 中毒 ' + after.poison + ' 回合' : '') + (after?.dread ? ' · 挫志' : '') + '<small>' + hpText + delta + '</small>' + hpPreviewBar(beforeHp, afterHp, cap) + '</div></div>';
  }).join('');
}

function openBattlePreviewModal(k, j) {
  const a = s.units[k], b = s.units[j];
  if (!a) return;
  const v = previewEngagement(s, k, j);
  const targetTile = tiles[j], site = s.sites[j], postLabel = targetTile.city >= 0 ? seats[targetTile.city][0] : facilities[site] || '據點';
  const enemyF = b ? b.f : owner(s, j);
  const aLost = a.members.length - v.attackers.length;
  const aStatus = v.attackers.length
    ? '士氣 ' + a.spirit + ' → ' + v.atkSpirit + '　行動力 ' + a.ap + ' → ' + (a.ap - 1) + (v.atkGear?.left ? '　' + equipment[v.atkGear.id].name + ' ' + v.atkGear.left + '/' + equipment[v.atkGear.id].uses : '')
    : '全隊潰敗';
  const leftCol = '<div class="battleSide allySide"><div class="battleSideHead"><span class="battleSideTitle"><span class="battleColorBar" style="background:' + colors[a.f] + '"></span>' + flagImg(a.f, 'flagMd') + '<b>我方（攻方）· ' + names[a.f] + '</b></span><span class="sideBadge">我方打完狀態</span></div>' +
    '<div class="battleMeta">' + aStatus + (aLost ? ' · 陣亡 ' + aLost + ' 人' : '') + '</div>' +
    outcomeRows(a, v.attackers) +
    (v.loot ? '<div class="battleMeta">劫掠獲得：金幣及糧食各 +' + v.loot + '</div>' : '') + '</div>';
  let rightBody = '';
  if (b && atWar(s, a.f, b.f)) {
    const bLost = b.members.length - v.defenders.length;
    const bStatus = v.defenders.length
      ? '士氣 ' + b.spirit + ' → ' + v.defSpirit + '　行動力 ' + b.ap + (v.defGear?.left ? '　' + equipment[v.defGear.id].name + ' ' + v.defGear.left + '/' + equipment[v.defGear.id].uses : '')
      : '全隊潰敗';
    rightBody += '<div class="battleMeta">' + bStatus + (bLost ? ' · 陣亡 ' + bLost + ' 人' : '') + '</div>' + outcomeRows(b, v.defenders);
  } else {
    rightBody += '<div class="battleMeta">此處無敵方駐軍，直接攻擊' + postLabel + '。</div>';
  }
  if (hasPost(s, j)) {
    const maxW = wallMax(s, j), beforeW = s.walls[j], afterW = v.wall, wDiff = afterW - beforeW;
    rightBody += '<div class="wallPreview"><small>' + postLabel + '耐久 ' + beforeW + ' → ' + afterW + ' / ' + maxW + (wDiff ? '<span class="hpDelta">' + wDiff + '</span>' : '') + '</small>' + hpPreviewBar(beforeW, afterW, maxW) +
      (site === 'wall' && beforeW > 0 && b ? '<small style="margin-top:4px;color:#f2d493">守方駐牆減傷 40%（已計入）</small>' : '') +
      (targetTile.city >= 0 && beforeW > 0 && b ? '<small style="margin-top:4px;color:#f2d493">主城防禦減傷 10%（已計入）</small>' : '') + '</div>';
  }
  const rightCol = '<div class="battleSide enemySide"><div class="battleSideHead"><span class="battleSideTitle"><span class="battleColorBar" style="background:' + colors[enemyF] + '"></span>' + flagImg(enemyF, 'flagMd') + '<b>敵方（守方）· ' + names[enemyF] + '</b></span><span class="sideBadge">對方受擊狀態</span></div>' + rightBody + '</div>';

  const tags = [];
  if (v.support > 1) tags.push('合攻對部隊 +' + Math.round((v.support - 1) * 100) + '%');
  if (v.wallDamage) tags.push('據點耐久 −' + v.wallDamage);
  if (v.counterEvents.length) tags.push('守方反擊總傷 ' + v.counterEvents.reduce((n, e) => n + e.n + e.shared, 0));
  if (b && v.defenders.length && !countersLeft(b)) tags.push('守方反擊次數已用盡');
  if (v.loot) tags.push('劫掠 +' + v.loot);
  if (v.dreadApplied) tags.push('暗咒士氣 −' + v.dreadApplied);

  const details = '<details class="battleDetails"><summary>傷害與反擊明細</summary>' +
    (v.support > 1 ? '<p>合攻 · 對部隊傷害 +' + Math.round((v.support - 1) * 100) + '%</p>' : '') +
    v.events.map(e => '<p>' + roster[e.type].name + '　' + (e.target === undefined ? '攻擊據點' : roster[e.target].name + ' −' + e.n) + (school(roster[e.type]) === '元素' ? (a.spirit >= 0 ? ' · 爆發 +40%' : ' · 士氣低落，無爆發') : '') + (e.bonus ? ' · 克制 ×1.5' : '') + (e.resisted ? ' · 抗性 −25%' : '') + (e.close ? ' · 近距離 −30%' : '') + (e.boxHeal ? ' · 補給箱 +' + e.boxHeal : '') + (e.kill ? ' 擊潰' : '') + (e.shared ? ' · 第二位' + roster[e.secondType].name + ' −' + e.shared + (e.secondKill ? ' 擊潰' : '') : '') + (e.poison ? ' · 中毒 2 回合' : '') + (e.dreadDebuff ? ' · 附加挫志' : '') + (e.healing ? ' · 回復 ' + e.healing : '') + (e.cleansed ? ' · 驅散' + (e.cleansed === 'poison' ? '中毒' : '挫志') : '') + '</p>').join('') +
    (v.loot ? '<p>劫掠：金幣及糧食各 +' + v.loot + '</p>' : '') +
    (v.counterEvents.length ? '<p>守方反擊 · 攻方受到 ' + v.counterEvents.reduce((n, e) => n + e.n + e.shared, 0) + ' 點傷害' + (v.counterEvents.some(e => e.boxHeal) ? ' · 補給箱已觸發' : '') + '</p>' : '') +
    '<p>據點防禦 −' + v.wallDamage + '　攻方士氣 ' + a.spirit + ' → ' + v.atkSpirit + (v.events.some(e => e.target !== undefined) ? '　守方士氣 ' + b.spirit + ' → ' + v.defSpirit : '') + '</p></details>';

  const html = '<div class="modalHead"><h2>⚔ 交戰結果預覽</h2><div class="modalSub"><span class="modalPill">目標：' + (targetTile.city >= 0 ? seats[targetTile.city][0] : facilities[site] || targetTile.terrain) + '</span>' + tags.map(t => '<span class="battleTag">' + t + '</span>').join('') + '</div></div>' +
    '<div class="modalScroll"><div class="battleCompare">' + leftCol + rightCol + '</div>' + details + '</div>';
  const foot = button('retarget', '重選目標') + button('cancel', '取消攻擊') + button('confirm', '⚔ 確認攻擊', !isMyTurn(), 'gold');
  openDialog(html, false, false, { largeModal: true, modalLayout: true, footHtml: foot, kind: 'attackPreview' });
}

function openRecruitModal() {
  const k = selected, t = tiles[k], z = t.zone, f = viewingSide(), site = s.sites[k];
  if (!isMyTurn() || !accessible(s, k, f) || !depot(s, k)) return;
  const fort = site === 'fort', lv = s.levels[capitals[z]], p = stats(s, z, f), curUsed = used(s, z, f), hasSlot = slots(s, k).length > 0;
  const allUnits = roster.map((w, i) => ({ w, i })).filter(({ w, i }) => w.fort === fort && civAllows(f, i)).sort((a, b) => (a.w.tier - b.w.tier) || (a.i - b.i));
  const tabCounts = arms.map((arm, idx) => ({ arm, idx, count: allUnits.filter(({ w }) => w.arm === arm).length })).filter(x => x.count > 0);
  if (recruitTab !== 'all' && !tabCounts.some(x => String(x.idx) === String(recruitTab))) recruitTab = 'all';
  const shown = recruitTab === 'all' ? allUnits : allUnits.filter(({ w }) => w.arm === arms[+recruitTab]);
  const tabsHtml = '<div class="modalTabs"><button type="button" class="' + (recruitTab === 'all' ? 'active' : '') + '" data-recruit-tab="all">全部 (' + allUnits.length + ')</button>' +
    tabCounts.map(x => '<button type="button" class="' + (String(recruitTab) === String(x.idx) ? 'active' : '') + '" data-recruit-tab="' + x.idx + '">' + x.arm + ' (' + x.count + ')</button>').join('') + '</div>';
  const cards = shown.map(({ w, i }) => {
    const locked = !unlocked(s, k, i), bill = cost(i), canPay = affords(s, f, bill), full = curUsed >= p.limit;
    const disabled = locked || !canPay || !hasSlot || full;
    let btnLabel = '部署 · ' + amounts(bill);
    if (locked) btnLabel = '需主城 Lv.' + w.tier + ' · ' + amounts(bill);
    else if (full) btnLabel = '招募額滿 · ' + amounts(bill);
    else if (!hasSlot) btnLabel = '無空位 · ' + amounts(bill);
    else if (!canPay) btnLabel = '資源不足 · ' + amounts(bill);
    const badgeCls = w.fort ? ' fortTag' : w.civ ? ' civTag' : '';
    const badgeTxt = '主城 Lv.' + w.tier + (w.fort ? ' · 城堡' : w.civ ? ' · ' + (CIV_NAMES[w.civ] || '文明') + '專屬' : '');
    return '<div class="opCard' + (locked ? ' locked' : '') + '"><div class="opCardHead">' + chip({ type: i }, f) + '<div><b>' + w.name + '</b><small>' + w.arm + ' · ' + (w.arm === arms[4] ? '後勤' : (school(w) || '物理') + '攻擊') + '</small></div><span class="opTier' + badgeCls + '">' + badgeTxt + '</span></div>' +
      '<div class="opStats"><div><span>命</span><b>' + maxHp({ type: i, lv: 1 }) + '</b></div><div><span>攻</span><b>' + w.atk + '</b></div><div><span>物防</span><b>' + w.physical + '</b></div><div><span>魔防</span><b>' + w.magic + '</b></div><div><span>射程</span><b>' + w.range + '</b></div><div><span>移動</span><b>' + w.move + '</b></div></div>' +
      '<small>護甲：' + w.armor.join('、') + '　武器：' + w.weapon + '（克制 ' + counterLabel(w) + '）</small>' +
      (traits(i) ? '<small>' + traits(i) + '</small>' : '') +
      '<div class="opCardFoot">' + button('hire' + i, btnLabel, disabled, disabled ? '' : 'gold') + '</div></div>';
  }).join('');
  const titlePlace = t.city >= 0 ? seats[t.city][0] : facilities[site] || '據點';
  const civLabel = CIV_NAMES[factionCiv(f)];
  const html = '<div class="modalHead"><h2>招募部隊 · ' + titlePlace + '</h2><div class="modalSub">' +
    (civLabel ? '<span class="modalPill">' + civLabel + '編制</span>' : '') +
    '<span class="modalPill">主城 Lv.' + lv + '</span>' +
    '<span class="modalPill">已募 ' + curUsed + ' / ' + p.limit + '</span>' +
    '<span class="modalPill">新兵 Lv.' + Math.floor(p.train) + '</span>' +
    '<span class="modalPill">金 ' + fmt(s.gold[f]) + ' · 糧 ' + fmt(s.food[f]) + ' · 鐵 ' + fmt(s.iron[f]) + '</span>' +
    '</div>' + tabsHtml + '</div><div class="modalScroll"><div class="modalGrid">' + cards + '</div></div>';
  openDialog(html, false, false, { largeModal: true, modalLayout: true, footHtml: button('closeModal', '返回戰局'), kind: 'recruit' });
}

function openBuildModal() {
  const k = selected, t = tiles[k], z = t.zone, f = viewingSide();
  if (!isMyTurn() || !accessible(s, k, f) || hasPost(s, k)) return;
  const cards = Object.keys(facilities).filter(v => v !== 'wall').map(v => {
    const bill = buildPrice(k, v), ok = buildSlots(s, capitals[z], v, f).includes(k);
    return '<div class="opCard' + (ok ? '' : ' locked') + '"><div class="opCardHead"><span class="buildIcon">' + (siteMark[v] || '⌂') + '</span><div><b>' + facilities[v] + '</b><small>' + effects[v] + '</small></div></div>' +
      '<div class="opCardFoot">' + button('build-' + v, (ok ? '建造 · ' : '無法建造 · ') + amounts(bill), !ok, ok ? 'gold' : '') + '</div></div>';
  }).join('');
  const html = '<div class="modalHead"><h2>領地建造 · ' + seats[z][0] + '領</h2><div class="modalSub">' +
    '<span class="modalPill">可用建造名額 ' + s.permits[z] + '</span>' +
    '<span class="modalPill">地形：' + t.terrain + '（造價 ×' + terrainRules[t.terrain][2] + '）</span>' +
    '<span class="modalPill">金 ' + fmt(s.gold[f]) + ' · 糧 ' + fmt(s.food[f]) + ' · 鐵 ' + fmt(s.iron[f]) + '</span>' +
    '</div></div><div class="modalScroll"><div class="modalGrid">' + cards + '</div></div>';
  openDialog(html, false, false, { largeModal: true, modalLayout: true, footHtml: button('closeModal', '取消'), kind: 'build' });
}

function openLevelModal() {
  const k = selected, t = tiles[k], city = t.city >= 0, site = s.sites[k], f = viewingSide();
  if (!isMyTurn() || !accessible(s, k, f) || !hasPost(s, k) || site === 'wall') return;
  const nextLv = s.levels[k] + 1, bill = price(s, k), capped = !city && s.levels[k] >= siteCap(s, k), canPay = affords(s, f, bill);
  const name = city ? seats[t.city][0] : facilities[site];
  const html = '<div class="modalHead"><h2>升級' + name + '至 Lv.' + nextLv + '</h2></div><div class="modalScroll"><div class="infoCard"><p><b>目前等級：</b>Lv.' + s.levels[k] + '</p><p><b>升級效果：</b>' + (city ? '人口上限 +2、建造名額 +1，並解鎖更高等級兵種' : effects[site]) + '</p><p><b>所需資源：</b>' + amounts(bill) + '</p>' + (capped ? '<p style="color:#f4b39f">附屬建築等級不可超過主城等級上限。</p>' : '') + '</div></div>';
  const foot = button('closeModal', '取消') + button('upgrade', '確認升級', !canPay || capped, 'gold');
  openDialog(html, false, false, { modalLayout: true, footHtml: foot, kind: 'level' });
}

function openGearModal() {
  const k = selected, u = s.units[k], f = viewingSide();
  if (!isMyTurn() || !u || u.f !== f) return;
  const cur = u.gear?.left ? '目前裝備：' + equipment[u.gear.id].name + '（耐久 ' + u.gear.left + '/' + equipment[u.gear.id].uses + '）' : '目前無裝備';
  const cards = equipment.map((item, i) => {
    const mismatch = item.weapon && !u.members.some(m => gearMatches({ id: i, left: 1 }, roster[m.type]));
    const canPay = affords(s, u.f, item.cost);
    return '<div class="opCard"><div class="opCardHead"><div><b>' + item.name + '</b><small>耐久 ' + item.uses + ' 次</small></div>' + (mismatch ? '<span class="opTier">目前無對應兵種</span>' : '') + '</div>' +
      '<small>' + item.desc + '</small>' +
      '<div class="opCardFoot">' + button('craft' + i, '製作並裝備 · ' + amounts(item.cost), !canPay, canPay ? 'gold' : '') + '</div></div>';
  }).join('');
  const html = '<div class="modalHead"><h2>製作並裝備</h2><div class="modalSub"><span class="modalPill">' + cur + '</span><span class="modalPill">購買將直接替換舊裝備</span><span class="modalPill">金 ' + fmt(s.gold[f]) + ' · 鐵 ' + fmt(s.iron[f]) + '</span></div></div><div class="modalScroll"><div class="modalGrid">' + cards + '</div></div>';
  openDialog(html, false, false, { largeModal: true, modalLayout: true, footHtml: button('closeModal', '取消'), kind: 'gear' });
}

function openAssignModal() {
  const k = selected, u = s.units[k], f = viewingSide();
  if (!isMyTurn() || !u || u.f !== f) return;
  const cards = generals.map((g, i) => {
    const taken = generalTaken(s, i, f);
    return '<div class="opCard' + (taken ? ' locked' : '') + '"><div class="opCardHead"><div><b>' + g.name + '</b><small>' + g.arm + '對部隊傷害 +10%</small></div><span class="opTier">冷卻 ' + g.cd + ' 回合</span></div>' +
      '<small><b>專屬技能「' + g.skill + '」</b>：' + g.desc + '</small>' +
      '<div class="opCardFoot">' + button('general' + i, taken ? '已指派至我方其他部隊' : '指派此將領', taken, taken ? '' : 'gold') + '</div></div>';
  }).join('');
  const html = '<div class="modalHead"><h2>指派將領</h2><div class="modalSub"><span class="modalPill">雙方各自擁有獨立將領池，每位將領同時指揮一支部隊</span></div></div><div class="modalScroll"><div class="modalGrid">' + cards + '</div></div>';
  openDialog(html, false, false, { largeModal: true, modalLayout: true, footHtml: button('closeModal', '取消'), kind: 'assign' });
}

function openConfirmModal(kindName, title, bodyHtml, action, confirmText, danger = false) {
  const html = '<div class="modalHead"><h2>' + title + '</h2></div><div class="modalScroll"><div class="infoCard">' + bodyHtml + '</div></div>';
  const foot = button('closeModal', '取消') + button(action, confirmText, false, danger ? 'danger' : 'gold');
  openDialog(html, false, false, { modalLayout: true, footHtml: foot, kind: kindName });
}

// ===== P2P Transport & Lobby =====
function updateNetBadge() {
  const badge = $('netBadge'), txt = $('netBadgeText');
  if (sessionMode === 'hotseat') {
    badge.className = 'netBadge hotseat';
    txt.textContent = '單機雙人熱座';
    return;
  }
  const st = p2p.status;
  badge.className = 'netBadge ' + (st === 'idle' ? '' : st);
  if (st === 'connected') txt.textContent = 'P2P 已連線' + (p2p.code && p2p.code !== 'MANUAL' ? ' · ' + p2p.code : ' · 直連');
  else if (st === 'waiting') txt.textContent = '等待對手加入' + (p2p.code && p2p.code !== 'MANUAL' ? ' · ' + p2p.code : '');
  else if (st === 'connecting') txt.textContent = '連線中…';
  else if (st === 'disconnected') txt.textContent = '連線中斷';
  else if (st === 'error') txt.textContent = '連線異常';
  else txt.textContent = '未連線';
}

function addChat(kindCls, senderLabel, text) {
  chatMessages.push({ kindCls, senderLabel, text, time: new Date().toTimeString().slice(0, 5) });
  if (chatMessages.length > 60) chatMessages.shift();
  renderChat();
  if (kindCls === 'peer' && $('chatPop').hidden) {
    unreadChat++;
    $('chatUnread').textContent = String(unreadChat);
    $('chatUnread').hidden = false;
  }
}

function renderChat() {
  const box = $('chatList');
  if (!chatMessages.length) {
    box.innerHTML = '<div class="chatMsg sys">連線後即可與對手即時傳訊交流。</div>';
    return;
  }
  box.innerHTML = chatMessages.map(m => m.kindCls === 'sys'
    ? '<div class="chatMsg sys">' + escapeHtml(m.text) + '</div>'
    : '<div class="chatMsg ' + m.kindCls + '"><small>' + escapeHtml(m.senderLabel) + ' · ' + m.time + '</small>' + escapeHtml(m.text) + '</div>'
  ).join('');
  box.parentElement.scrollTop = box.parentElement.scrollHeight;
}

function sendChat(text) {
  const clean = String(text || '').trim();
  if (!clean) return;
  if (sessionMode !== 'online' || !p2p.isConnected()) {
    addChat('sys', '', '尚未與對手連線，無法傳送聊天訊息。');
    return;
  }
  p2p.send({ type: 'chat', from: mySide, text: clean });
  addChat('mine', names[mySide] + '（我方）', clean);
}

function startNewHostMatch(keepSaved = false, swapSides = false) {
  if (keepSaved) {
    const saved = loadSavedMatch();
    if (saved) {
      s = saved.state;
      hostSideActual = saved.hostSide;
    } else {
      s = fresh(0);
    }
  } else {
    if (swapSides) hostSideActual = 1 - hostSideActual;
    else hostSideActual = hostSideChoice === 'random' ? (Math.random() < .5 ? 0 : 1) : Number(hostSideChoice);
    s = fresh(0);
  }
  s.player = s.turn;
  sessionMode = 'online';
  mySide = hostSideActual;
  selected = capitals[Math.max(0, s.owner.indexOf(mySide))];
  panel = 'none';
  view = 'unit';
  clear();
  saveMatchLocal();
  p2p.send({ type: 'start', hostSide: hostSideActual, state: serializeState(s) });
  closeDialog(false);
  scale = defaultScale();
  render();
  centerCity(selected);
  addChat('sys', '', '對戰開始！房主扮演「' + names[hostSideActual] + '」，房客扮演「' + names[1 - hostSideActual] + '」。');
}

function commitAndBroadcast(events = [], note = '') {
  s.seq = (s.seq || 0) + 1;
  s.player = s.turn;
  saveMatchLocal();
  if (sessionMode === 'online' && p2p.isConnected()) {
    p2p.send({ type: 'sync', seq: s.seq, state: serializeState(s), events, note });
  }
}

function requestRematch() {
  if (sessionMode === 'hotseat') {
    s = fresh(0);
    s.player = 0;
    selected = capitals[0];
    panel = 'none';
    clear();
    render();
    centerCity(selected);
    return;
  }
  if (sessionMode !== 'online' || !p2p.isConnected()) {
    openLobbyModal();
    return;
  }
  p2p.send({ type: 'rematchRequest', from: mySide });
  addChat('sys', '', '已向對手發送再戰邀請，等待對方確認…');
  notice = '已送出再戰邀請，等待對手確認。';
  render();
}

let syncChain = Promise.resolve();

const p2p = new P2PTransport({
  onStatus(status, detail) {
    updateNetBadge();
    if (detail) {
      lobbyStatus = {
        cls: status === 'connected' ? 'ok' : (status === 'error' || status === 'disconnected') ? 'err' : 'wait',
        text: detail
      };
    }
    if (modalKind === 'lobby') renderLobbyContent();
    renderTurnBanner();
    $('end').disabled = !isMyTurn() || busy;
  },
  onOpen() {
    updateNetBadge();
    if (p2p.role === 'host') {
      if (sessionMode === 'online' && s.seq > 0) {
        // Reconnecting guest during active game: push current state immediately
        p2p.send({ type: 'start', hostSide: hostSideActual, state: serializeState(s) });
        addChat('sys', '', '對手已重新連線，已自動同步目前戰局！');
        if (modalKind === 'lobby') closeDialog(false);
        render();
      } else {
        startNewHostMatch(resumeSaved, false);
      }
    } else if (p2p.role === 'guest') {
      p2p.send({ type: 'hello' });
    }
  },
  onClose() {
    updateNetBadge();
    addChat('sys', '', '與對手的 P2P 連線已中斷。');
    render();
  },
  onError(msg) {
    lobbyStatus = { cls: 'err', text: msg };
    if (modalKind === 'lobby') renderLobbyContent();
  },
  async onMessage(msg) {
    if (msg.type === 'roomFull') {
      lobbyStatus = { cls: 'err', text: '此房間人數已滿（限 2 人對戰）。' };
      p2p.destroy();
      if (modalKind === 'lobby') renderLobbyContent();
      return;
    }
    if (msg.type === 'hello' && p2p.role === 'host') {
      if (sessionMode === 'online') {
        p2p.send({ type: 'start', hostSide: hostSideActual, state: serializeState(s) });
      } else {
        startNewHostMatch(resumeSaved, false);
      }
      return;
    }
    if (msg.type === 'start') {
      const sameMatch = sessionMode === 'online' && mySide === (p2p.role === 'host' ? msg.hostSide : (1 - msg.hostSide)) && (msg.state?.seq || 0) === (s.seq || 0);
      sessionMode = 'online';
      hostSideActual = msg.hostSide;
      mySide = p2p.role === 'host' ? msg.hostSide : (1 - msg.hostSide);
      s = migrate(msg.state);
      s.player = s.turn;
      selected = capitals[Math.max(0, s.owner.indexOf(mySide))];
      panel = 'none';
      view = 'unit';
      clear();
      saveMatchLocal();
      closeDialog(false);
      scale = defaultScale();
      render();
      centerCity(selected);
      if (!sameMatch) {
        addChat('sys', '', '已加入戰局！你扮演「' + names[mySide] + '」，目前為第 ' + s.round + ' 回合（' + names[s.turn] + '先手）。');
        if (s.turn === mySide) playTurnChime();
      }
      return;
    }
    if (msg.type === 'sync') {
      syncChain = syncChain.then(async () => {
        if ((msg.seq || 0) <= (s.seq || 0)) return;
        const wasMyTurn = s.turn === mySide;
        const nextState = migrate(msg.state);
        nextState.player = nextState.turn;
        const events = Array.isArray(msg.events) ? msg.events : [];
        if (events.length && view === 'unit') {
          const frames = events.map(event => ({ event }));
          await playEvents(frames, () => {
            s = nextState;
            clear();
            saveMatchLocal();
            render();
            if (!wasMyTurn && s.turn === mySide && !s.result) playTurnChime();
          });
        } else {
          s = nextState;
          clear();
          saveMatchLocal();
          render();
          if (!wasMyTurn && s.turn === mySide && !s.result) playTurnChime();
        }
      });
      return;
    }
    if (msg.type === 'chat') {
      addChat('peer', names[msg.from] + '（對手）', msg.text);
      return;
    }
    if (msg.type === 'rematchRequest') {
      const html = '<div class="modalHead"><h2>⚔ 對手邀請再戰</h2></div><div class="modalScroll"><div class="infoCard"><p><b>' + names[msg.from] + '</b> 邀請重新開始一局《白曜城下盟約》。</p><p class="sub">選擇維持原本勢力或互換攻守勢力。</p></div></div>';
      const foot = button('rematchDecline', '婉拒') + button('rematchKeep', '同意（維持勢力）', false, 'gold') + button('rematchSwap', '同意（交換勢力）', false, 'gold');
      openDialog(html, false, false, { modalLayout: true, footHtml: foot, kind: 'rematch' });
      return;
    }
    if (msg.type === 'rematchAccept') {
      if (p2p.role === 'host') {
        startNewHostMatch(false, !!msg.swap);
      }
      return;
    }
    if (msg.type === 'rematchDecline') {
      addChat('sys', '', '對手暫時婉拒了再戰邀請。');
      notice = '對手婉拒了再戰邀請。';
      render();
    }
  }
});

function lobbyBodyHtml() {
  const saved = loadSavedMatch();
  const peerAvailable = typeof window.Peer === 'function';
  const statusBar = lobbyStatus.text
    ? '<div class="lobbyStatus ' + lobbyStatus.cls + '">' + escapeHtml(lobbyStatus.text) + '</div>'
    : '';
  const sidePicker = '<div class="sideChoices">' +
    '<label class="sideOpt"><input type="radio" name="hostSide" value="0" ' + (hostSideChoice === '0' ? 'checked' : '') + '>' + flagImg(0, 'flagMd') + '<div><b>西冠自治邦（先攻）</b><small>14 城 · 僅梅薩雙民兵 · 通用編制（含劍盾步兵）</small></div></label>' +
    '<label class="sideOpt"><input type="radio" name="hostSide" value="1" ' + (hostSideChoice === '1' ? 'checked' : '') + '>' + flagImg(1, 'flagMd') + '<div><b>阿爾瓦倫帝國（後攻）</b><small>10 城 · 白曜王都 Lv.3 · 阿爾瓦倫專屬編制</small></div></label>' +
    '<label class="sideOpt"><input type="radio" name="hostSide" value="random" ' + (hostSideChoice === 'random' ? 'checked' : '') + '><span style="width:28px;text-align:center;font-size:18px">🎲</span><div><b>隨機分配雙方勢力</b><small>連線後隨機決定攻守方</small></div></label>' +
    '</div>';

  let tabContent = '';
  if (lobbyTab === 'peerjs') {
    const hasRoom = p2p.mode === 'peerjs' && p2p.role === 'host' && p2p.code;
    const roomPanel = hasRoom
      ? '<div class="roomCodeBox"><div><small style="display:block">目前房間代碼</small><span class="roomCodeVal">' + escapeHtml(p2p.code) + '</span></div></div>' +
        '<div class="btnRow"><button type="button" class="gold" data-lobby="copyUrl">📋 複製邀請連結</button><button type="button" data-lobby="copyCode">複製房號</button><button type="button" class="danger" data-lobby="closeRoom">關閉房間</button></div>' +
        '<small>將邀請連結傳給朋友，對方點開即可直接加入房間開戰！</small>'
      : '<button type="button" class="gold" data-lobby="createRoom"' + (!peerAvailable ? ' disabled' : '') + '>建立線上房間並產生邀請連結</button>' +
        (!peerAvailable ? '<small style="color:#f4b39f">PeerJS 無法載入，請切換上方「手動交換連線碼」分頁進行零伺服器直連。</small>' : '');

    const savedOpt = saved && sessionMode !== 'online'
      ? '<label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer"><input type="checkbox" style="width:auto" data-lobby-resume="1" ' + (resumeSaved ? 'checked' : '') + '> 續戰本機上次存檔（第 ' + saved.round + ' 回合）</label>'
      : '';

    const activeSyncBtn = sessionMode === 'online' && p2p.isConnected() && p2p.role === 'host'
      ? '<button type="button" data-lobby="resync">🔄 強制重新同步目前戰局給對手</button>'
      : '';

    tabContent = '<div class="lobbyGrid">' +
      '<div class="lobbyBox"><h3>① 建立房間（房主）</h3>' + sidePicker + savedOpt + roomPanel + activeSyncBtn + '</div>' +
      '<div class="lobbyBox"><h3>② 加入房間（房客）</h3>' +
        '<p class="sub">輸入朋友傳來的 6 碼房號，或直接貼上邀請網址：</p>' +
        '<input id="joinCodeInput" type="text" placeholder="例如：WC-7K9M2P 或貼上邀請連結" value="' + escapeHtml(urlRoom || (p2p.role === 'guest' ? p2p.code : '')) + '">' +
        '<button type="button" class="gold" data-lobby="joinRoom"' + (!peerAvailable ? ' disabled' : '') + '>加入對戰</button>' +
        '<div class="infoCard" style="margin-top:auto"><p><b>連線小提醒</b></p><p class="sub">• 本遊戲為純前端 P2P 直連，無須註冊帳號。<br>• 房主建立房間後請保持分頁開啟，雙方連線完成即自動進入戰局。<br>• 若公司／學校防火牆阻擋公共信令伺服器，可切換「手動交換連線碼」分頁直連。</p></div>' +
      '</div></div>';
  } else {
    tabContent = '<div class="lobbyGrid">' +
      '<div class="lobbyBox"><h3>房主（零伺服器純 WebRTC）</h3>' + sidePicker +
        '<button type="button" class="gold" data-lobby="manualOffer">1. 產生邀請碼（Offer）</button>' +
        '<textarea id="manualOfferOut" rows="3" readonly placeholder="點擊上方按鈕後會在此出現邀請碼，完整複製傳給對手">' + escapeHtml(manualOfferText) + '</textarea>' +
        (manualOfferText ? '<button type="button" data-lobby="copyOffer">📋 複製邀請碼</button>' : '') +
        '<textarea id="manualAnswerIn" rows="3" placeholder="3. 將對手傳回的回應碼（Answer）貼在此處"></textarea>' +
        '<button type="button" class="gold" data-lobby="manualAcceptAnswer">4. 完成連線並開戰</button>' +
      '</div>' +
      '<div class="lobbyBox"><h3>房客（零伺服器純 WebRTC）</h3>' +
        '<p class="sub">免依賴任何中繼信令伺服器，透過即時通訊軟體互換一次連線碼即可建立 P2P 直連。</p>' +
        '<textarea id="manualOfferIn" rows="4" placeholder="1. 將房主傳來的邀請碼（Offer）完整貼在此處"></textarea>' +
        '<button type="button" class="gold" data-lobby="manualMakeAnswer">2. 解析並產生回應碼（Answer）</button>' +
        '<textarea id="manualAnswerOut" rows="4" readonly placeholder="點擊上方按鈕後會在此出現回應碼，完整複製傳回給房主">' + escapeHtml(manualAnswerText) + '</textarea>' +
        (manualAnswerText ? '<button type="button" data-lobby="copyAnswer">📋 複製回應碼</button>' : '') +
      '</div></div>';
  }

  return '<div class="modalHead"><h2>⚔ 白曜城下盟約 · P2P 線上對戰大廳</h2>' +
    '<div class="modalSub"><span class="modalPill">新曆 72 年 · 西冠自治邦 vs 阿爾瓦倫帝國</span><span class="modalPill">24 城 · 18 城定鼎西境</span></div>' +
    '<div class="modalTabs">' +
      '<button type="button" class="' + (lobbyTab === 'peerjs' ? 'active' : '') + '" data-lobby-tab="peerjs">房號快速連線（PeerJS）</button>' +
      '<button type="button" class="' + (lobbyTab === 'manual' ? 'active' : '') + '" data-lobby-tab="manual">手動交換連線碼（純 WebRTC 備援）</button>' +
    '</div></div>' +
    '<div class="modalScroll">' +
      '<p class="sub" style="margin-bottom:10px">' + worldInfo.intro + '</p>' +
      statusBar + '<div style="margin-top:10px">' + tabContent + '</div>' +
    '</div>';
}

function renderLobbyContent() {
  const foot = '<button type="button" data-lobby="hotseat">🖥 單機雙人熱座（本地測試）</button>' +
    (sessionMode !== 'none' ? '<button type="button" class="gold" data-action="closeModal">返回目前戰局</button>' : '');
  openDialog(lobbyBodyHtml(), false, sessionMode === 'none', { largeModal: true, modalLayout: true, footHtml: foot, kind: 'lobby' });
}

function openLobbyModal() {
  renderLobbyContent();
}

// ===== Dialog & Rendering =====
function openDialog(html, wide = false, hideClose = false, opts = {}) {
  const { largeModal = false, modalLayout = false, footHtml = '', kind = 'info' } = opts;
  modalKind = kind;
  $('dlg').classList.toggle('wide', wide && !largeModal);
  $('dlg').classList.toggle('modalLarge', largeModal);
  $('body').classList.toggle('modalLayout', modalLayout);
  $('body').innerHTML = html;
  const canClose = !hideClose;
  $('dlgX').hidden = !canClose;
  if (footHtml) {
    $('dlgFoot').innerHTML = footHtml;
    $('dlgFoot').hidden = false;
  } else if (canClose) {
    $('dlgFoot').innerHTML = '<button id="close" type="button">返回戰局</button>';
    $('dlgFoot').hidden = false;
    $('close').onclick = () => closeDialog(true);
  } else {
    $('dlgFoot').innerHTML = '';
    $('dlgFoot').hidden = true;
  }
  if (!$('dlg').open) $('dlg').showModal();
}

function closeDialog(resetOp = true) {
  const prev = modalKind;
  modalKind = '';
  if ($('dlg').open) $('dlg').close();
  if (resetOp && ['attackPreview', 'gear', 'removeGear', 'assign', 'dismiss', 'demolish'].includes(prev)) {
    clear();
    render();
  }
}

function render() {
  const k = selected, t = tiles[k], u = s.units[k], f = viewingSide(), z = t.zone, city = t.city >= 0, site = s.sites[k], post = hasPost(s, k);
  const own = isMyTurn() && accessible(s, k, f), p = t.land ? stats(s, z, f) : null, done = !!s.result;
  const political = view === 'faction';
  $('jump').innerHTML = '<option value="">定位城市</option>' + names.map((name, fi) => '<optgroup label="' + name + '">' + capitals.map((ck, cz) => s.owner[cz] === fi ? '<option value="' + ck + '">' + seats[cz][0] + '</option>' : '').join('') + '</optgroup>').join('');
  const liveTargets = !political && panel === 'unit' && !mode && isMyTurn() && u?.f === f ? directTargets(k) : [];
  const atkOverlay = mode === 'attack' ? choices().map(j => attackMarker(j)).join('') : liveTargets.map(j => attackMarker(j)).join('');
  const moveOverlay = mode === 'attack' ? '' : choices().map(j => outline(j, '#ffe5a4', 2)).join('');
  $('map').setAttribute('viewBox', '0 0 ' + Math.ceil(48 + dx * W) + ' ' + Math.ceil(56 + 1.5 * r * H));
  paintBoard(political, auraPreview(k, u) + readyAttackBadges() + moveOverlay + atkOverlay + (panel === 'none' && !political ? '' : outline(k, '#fff0ab', 4)) + (mode === 'attack' && pending !== null ? outline(pending, '#fd9b68', 4) : ''));
  $('unitView').ariaPressed = String(!political);
  $('factionView').ariaPressed = String(political);
  $('rematchBtn').hidden = sessionMode === 'none';
  sizeMap();
  renderHud();
  renderTurnBanner();
  updateNetBadge();

  const drawerOpen = political ? factionDrawerOpen : (panel !== 'none');
  $('leftDrawer').classList.toggle('open', drawerOpen);
  $('board').classList.toggle('drawer-open', drawerOpen);

  const drawerF = political ? faction : panel === 'none' ? -1 : panel === 'unit' && u ? u.f : t.land ? owner(s, k) : -1;
  if (drawerF >= 0 && flagUrl(drawerF)) { $('drawerFlag').innerHTML = flagImg(drawerF, 'flagLg'); $('drawerFlag').hidden = false; }
  else { $('drawerFlag').innerHTML = ''; $('drawerFlag').hidden = true; }

  $('region').textContent = political ? '勢力概覽' : t.land ? t.region + ' · ' + names[owner(s, k)] + ' · ' + seats[z][0] + '領' : t.region;
  $('place').textContent = political ? names[faction] : panel === 'unit' && u ? names[u.f] + ' · 部隊資訊' : city ? seats[z][0] : facilities[site] || (t.land ? t.terrain : t.region === '域外疆界' ? '非本戰區範圍' : t.region || '沿岸海域');
  $('detail').textContent = political ? '控制 ' + s.owner.filter(v => v === faction).length + ' 座主城（目標 ' + victoryTarget() + ' 城）' : t.land ? (site === 'wall' ? '城牆耐久 ' + s.walls[k] + ' / ' + wallMax(s, k) + (s.walls[k] ? '　駐軍減傷 40%　' : '　已破損，無減傷　') : post ? '等級 ' + s.levels[k] + '　據點防禦 ' + s.walls[k] + '/' + wallMax(s, k) + '（' + condition(s, k).pct + '%）　產出 ' + Math.round(condition(s, k).rate * 100) + '%　' : '') + t.terrain + '　移動消耗 ' + (post ? '1' : '一般 ' + ground(s, k)[0] + '／弓 ' + terrainCost(roster[4], t.terrain) + '／騎 ' + terrainCost(roster[2], t.terrain)) + '　守方防禦 +' + 10 * ground(s, k)[1] + (site && site !== 'wall' && s.siteOwner[k] !== s.owner[z] ? '　異主領地：效果 ⅓' : '') : t.region === '西脊山脈' ? '主稜線無法通行，請經瓦爾多隘口。' : t.region === '域外疆界' ? '本戰區僅涵蓋西冠自治邦與阿爾瓦倫帝國，邊界外地區無法通行。' : '海域';

  if (!political && panel !== 'none' && u && !mode) {
    const postTabLabel = city ? '城市資訊' : site ? '建築資訊' : '地形資訊';
    $('drawerTabs').innerHTML = '<button type="button" class="' + (panel === 'unit' ? 'active' : '') + '" data-action="unit">士兵資訊</button><button type="button" class="' + (panel !== 'unit' ? 'active' : '') + '" data-action="post">' + postTabLabel + '</button>';
    $('drawerTabs').hidden = false;
  } else {
    $('drawerTabs').innerHTML = '';
    $('drawerTabs').hidden = true;
  }

  let html = '', footHtml = '';
  if (political) {
    const bannerHtml = flagUrl(faction) ? '<img class="flagBanner" src="' + flagUrl(faction) + '" alt="' + names[faction] + '國旗" style="border-color:' + colors[faction] + '">' : '';
    const cCount = s.owner.filter(v => v === faction).length;
    html = '<div class="infoCard">' + bannerHtml + '<p><b>' + names[faction] + '</b></p><p class="sub">' + worldInfo.lore[faction] + '</p><p style="margin-top:6px">目前控制 <b>' + cCount + ' / ' + victoryTarget() + '</b> 座主城 · 狀態：<b>全面交戰</b></p></div>';
  } else if (panel === 'none') {
    $('region').textContent = ''; $('detail').textContent = ''; $('place').textContent = '選擇部隊或地格';
  } else if (mode === 'heal') {
    html = '<div class="infoCard"><p>請在地圖上選擇相鄰的受傷友軍進行治療。</p></div>';
    footHtml = button('cancel', '取消治療');
  } else if (mode === 'attack') {
    html = formation(u) + '<div class="infoCard"><p>請點選地圖上紅框敵方目標以開啟左右交戰預覽。</p></div>';
    footHtml = button('cancel', '取消攻擊');
  } else if (mode === 'deploy') {
    html = '<div class="infoCard"><div class="opCardHead">' + chip({ type }, f) + '<div><b>正在部署：' + roster[type].name + '</b><small>請點選地圖上金框地格完成部署</small></div></div></div>';
    footHtml = button('openRecruit', '更換兵種') + button('cancel', '取消部署');
  } else if (panel === 'unit' && u) {
    html = formation(u);
    if (isMyTurn() && u.f === f && !done) {
      const hasTgt = targets(s, k).length > 0;
      footHtml += button('attack', '⚔ 攻擊目標', !hasTgt, hasTgt ? 'gold' : '');
    }
    if (s.plan && isMyTurn()) footHtml += button('undo', '撤銷移動') + button('commit', '確定駐留', false, 'gold');
  } else if (own && post) {
    const maxW = wallMax(s, k), curW = s.walls[k];
    html = '<div class="infoCard"><div class="statStrip">' +
      '<div class="statBox"><small>等級</small><b>' + (site === 'wall' ? '—' : 'Lv.' + s.levels[k]) + '</b></div>' +
      '<div class="statBox"><small>據點防禦</small><b>' + curW + '/' + maxW + '</b></div>' +
      '<div class="statBox"><small>產出效率</small><b>' + Math.round(condition(s, k).rate * 100) + '%</b></div>' +
      '</div>' + hpPreviewBar(curW, curW, maxW);
    if (city) {
      html += '<p style="margin-top:8px">本領已募 <b>' + used(s, z, f) + ' / ' + p.limit + '</b>　新兵 <b>Lv.' + Math.floor(p.train) + '</b></p><p class="sub">可建造名額 ' + s.permits[z] + ' 處（點領內空地建造）。</p>';
    } else {
      html += '<p style="margin-top:8px">' + effects[site] + '</p>';
      if (site === 'fort') html += '<p class="sub">本領已募 ' + used(s, z, f) + ' / ' + p.limit + '　新兵 Lv.' + Math.floor(p.train) + '</p>';
    }
    html += '</div><div class="actionGroup">' +
      (depot(s, k) ? button('openRecruit', '招募部隊', done, 'gold') : '') +
      (site === 'wall' ? '' : button('openLevel', '升級據點', done)) +
      (site ? button('openDemolish', '拆除建築', done, 'danger') : '') + '</div>';
  } else if (own && t.land) {
    html = '<div class="infoCard"><p><b>' + seats[z][0] + '領 · ' + t.terrain + '</b></p><p class="sub">可用建造名額 ' + s.permits[z] + ' 處，此地形造價倍率 ×' + terrainRules[t.terrain][2] + '。</p></div><div class="actionGroup">' +
      button('openBuild', '於此處建造設施', done || !s.permits[z], s.permits[z] ? 'gold' : '') + '</div>';
  } else if (t.land) {
    const ownerName = names[owner(s, k)];
    html = '<div class="infoCard"><p><b>' + (city ? seats[z][0] : facilities[site] || t.terrain) + '</b></p><p class="sub">歸屬：' + ownerName + (post ? ' · Lv.' + s.levels[k] + ' · 耐久 ' + s.walls[k] + '/' + wallMax(s, k) : '') + '</p>' +
      (!isMyTurn() && owner(s, k) === f ? '<p class="sub" style="margin-top:6px;color:#f4d48e">目前為對手回合，輪到我方即可進行招募與建造。</p>' : '') + '</div>';
  }

  $('commands').innerHTML = html;
  $('drawerFoot').innerHTML = footHtml;
  $('drawerFoot').hidden = !footHtml;
  $('feedback').textContent = s.result || notice;
  $('log').innerHTML = s.log.map(line => '<li>' + escapeHtml(line) + '</li>').join('');
  $('end').disabled = !isMyTurn() || busy;
  $('end').textContent = sessionMode === 'hotseat' ? '結束回合（換手）' : isMyTurn() ? '結束回合' : '等待對手';
}

// ===== Combat Animations =====
function make(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}
function anim(el, kf, duration) {
  return el.animate(kf, { duration, easing: 'ease-out', fill: 'forwards' }).finished.catch(() => {});
}
function combatEffect(event, fast = false) {
  const layer = make('g', { 'pointer-events': 'none' });
  $('orders').appendChild(layer);
  const [sx, sy] = point(event.from), [x, y] = point(event.to);
  const duration = fast ? 240 : 380, waits = [];
  if (event.kind === 'move') {
    const pts = event.path.map(point);
    const trail = make('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: '#ffe79e', 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .9 });
    const dot = make('circle', { r: 7, fill: '#fff4c4', stroke: '#253335', 'stroke-width': 2 });
    layer.append(trail, dot);
    waits.push(anim(dot, pts.map(([px, py]) => ({ transform: 'translate(' + px + 'px,' + py + 'px)' })), Math.min(480, pts.length * (fast ? 90 : 120))));
    waits.push(anim(trail, [{ opacity: .9 }, { opacity: 0 }], Math.min(520, pts.length * (fast ? 100 : 130))));
  } else if (event.kind === 'heal') {
    const ring = make('circle', { cx: x, cy: y, r: 14, fill: 'none', stroke: '#8ef0ab', 'stroke-width': 4 });
    const label = make('text', { x: x + 6, y: y - 12, fill: '#b8f7c4', stroke: '#1d472c', 'stroke-width': 3, 'paint-order': 'stroke', 'font-size': 17, 'font-weight': 800 });
    label.textContent = '+' + event.n;
    layer.append(ring, label);
    waits.push(anim(ring, [{ opacity: 1 }, { opacity: 0 }], duration));
    waits.push(anim(label, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-18px)' }], fast ? 420 : 640));
  } else {
    const beam = make('line', { x1: sx, y1: sy, x2: x, y2: y, stroke: event.spell ? '#d49af5' : '#fff2ae', 'stroke-width': 3 });
    const ring = make('circle', { cx: x, cy: y, r: 15, fill: 'none', stroke: '#fff0a2', 'stroke-width': 4 });
    const label = make('text', { x: x + 7, y: y - 12, fill: '#fff3be', stroke: '#6d251e', 'stroke-width': 3, 'paint-order': 'stroke', 'font-size': 18, 'font-weight': 800 });
    label.textContent = (event.n ? '−' + event.n : '') + (event.wall ? (event.n ? ' / ' : '') + '城防−' + event.wall : '');
    layer.append(beam, ring, label);
    waits.push(anim(beam, [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], 180));
    waits.push(anim(ring, [{ opacity: 1 }, { opacity: 0 }], duration));
    waits.push(anim(label, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 1, offset: .72 }, { opacity: 0, transform: 'translateY(-20px)' }], fast ? 430 : 720));
  }
  return Promise.all(waits).finally(() => layer.remove());
}

function ensureVisible(k) {
  const [x, y] = point(k), map = $('map'), width = map.getBoundingClientRect().width || map.clientWidth, ratio = width / Math.max(1, map.viewBox.baseVal.width);
  const px = x * ratio, py = y * ratio, pad = 90;
  if (px < viewport.scrollLeft + pad || px > viewport.scrollLeft + viewport.clientWidth - pad || py < viewport.scrollTop + pad || py > viewport.scrollTop + viewport.clientHeight - pad) {
    viewport.scrollLeft = Math.max(0, px - viewport.clientWidth / 2);
    viewport.scrollTop = Math.max(0, py - viewport.clientHeight / 2);
  }
}

async function playEvents(frames, onDone) {
  busy = true;
  try {
    for (const frame of frames) {
      ensureVisible(frame.event.to);
      await combatEffect(frame.event, frames.length > 2);
    }
  } finally {
    busy = false;
    if (onDone) onDone();
    else render();
  }
}

// ===== Map Interaction =====
function clear() { mode = ''; pending = null; notice = ''; }

function select(k) {
  if (busy || view === 'faction') return;
  const f = viewingSide();
  if (isMyTurn()) {
    s.player = f;
    if (mode === 'heal') {
      const events = [];
      if (useSkill(s, selected, k, e => events.push(e))) {
        clear();
        commitAndBroadcast(events, '使用治療技能');
        render();
        if (events.length) playEvents(events.map(event => ({ event })));
      }
      return;
    }
    if (mode === 'attack') {
      if (targets(s, selected).includes(k)) { pending = k; notice = ''; render(); openBattlePreviewModal(selected, pending); return; }
      clear(); render(); return;
    }
    if (mode === 'deploy') {
      if (recruit(s, selected, f, type, k)) {
        selected = k; panel = 'unit'; clear();
        commitAndBroadcast([], '部署部隊');
      }
      render();
      return;
    }
    if (panel === 'unit' && !mode && s.units[selected]?.f === f && directTargets(selected).includes(k)) {
      mode = 'attack'; pending = k; notice = ''; render(); openBattlePreviewModal(selected, pending); return;
    }
    if (panel === 'unit' && s.units[selected]?.f === f && routes(s, selected).has(k)) {
      const from = selected, before = JSON.stringify(serializeState(s));
      let moveEvent = null;
      if (move(s, from, k, e => moveEvent = e)) {
        s.plan = { from, to: k, before, moveEvent };
        selected = k; clear();
      }
      render();
      if (moveEvent) playEvents([{ event: moveEvent }]);
      return;
    }
    if (s.plan && k === selected && !hasPost(s, k)) {
      panel = panel === 'unit' ? 'post' : panel === 'post' ? 'none' : 'unit';
      clear(); render(); return;
    }
    if (s.plan) { notice = '請先撤銷移動、攻擊或確定駐留。'; render(); return; }
  }
  const same = selected === k && panel !== 'none';
  panel = same ? (panel === 'unit' ? 'post' : 'none') : s.units[k] ? 'unit' : 'post';
  selected = k; clear(); render();
}

function runAction(a) {
  if (!a || busy) return;
  const f = viewingSide();
  s.player = f;
  const events = [], record = event => events.push(event);
  const k = selected, t = tiles[k], u = s.units[k], site = s.sites[k], city = t.city >= 0;

  if (a === 'closeModal') { closeDialog(true); return; }
  if (a === 'rematchDecline') { closeDialog(false); p2p.send({ type: 'rematchDecline' }); return; }
  if (a === 'rematchKeep' || a === 'rematchSwap') {
    const swap = a === 'rematchSwap';
    closeDialog(false);
    if (p2p.role === 'host') startNewHostMatch(false, swap);
    else p2p.send({ type: 'rematchAccept', swap });
    return;
  }
  if (['post', 'unit'].includes(a)) { clear(); panel = a; render(); return; }
  if (a === 'cancel') { closeDialog(false); clear(); render(); return; }

  if (!isMyTurn()) return;
  if (a === 'openRecruit') { clear(); openRecruitModal(); return; }
  if (a === 'openBuild') { clear(); openBuildModal(); return; }
  if (a === 'openLevel') { clear(); openLevelModal(); return; }
  if (a === 'openGear') { clear(); openGearModal(); return; }
  if (a === 'openAssign') { clear(); openAssignModal(); return; }
  if (a === 'openRemoveGear') {
    openConfirmModal('removeGear', '卸除裝備', '<p>卸除後會丟棄這件裝備與剩餘耐久，無法返還資源。</p>', 'discard', '確認丟棄', true); return;
  }
  if (a === 'openDemolish') {
    openConfirmModal('demolish', '拆除' + facilities[site], '<p>拆除' + facilities[site] + (site === 'wall' ? '後無法重建，不返還資源或建造名額' : '，返還 ' + amounts(fraction(salvageCost(s, k), .2))) + '。地形將恢復為' + t.terrain + '。</p>', 'yesDemolish', '確認拆除', true); return;
  }
  if (/^openDismiss[0-2]$/.test(a)) {
    pending = +a.slice(-1);
    const m = u?.members[pending];
    if (!m) return;
    const town = owner(s, k) === f && (city || site === 'town');
    openConfirmModal('dismiss', '解僱士兵', '<p>確定要解僱 <b>' + roster[m.type].name + ' Lv.' + m.lv + '</b>？</p><p>' + (town ? '於友方城鎮解僱將返還 ' + amounts(fraction(cost(m.type), .1)) : '此地無資源返還') + '。</p>', 'yesDismiss', '確認解僱', true); return;
  }
  if (a === 'retarget') {
    closeDialog(false); mode = 'attack'; pending = null; notice = '請點選地圖上紅框目標預覽交戰。'; render(); return;
  }

  notice = '';
  let changed = false;
  const pendingMove = s.plan?.moveEvent ? [s.plan.moveEvent] : [];

  if (a === 'undo' && s.plan) {
    const p = s.plan; s = migrate(JSON.parse(p.before)); s.player = f; selected = p.from; clear(); panel = 'unit';
  } else if (a === 'commit') {
    delete s.plan; clear(); changed = true;
    commitAndBroadcast(pendingMove, '行軍駐留');
  } else if (a === 'discard') {
    closeDialog(false); if (s.units[k]) { delete s.units[k].gear; changed = true; } clear();
    if (changed) commitAndBroadcast([], '卸除裝備');
  } else if (/^craft[0-5]$/.test(a)) {
    if (craft(s, k, +a.slice(-1), record)) { closeDialog(false); clear(); commitAndBroadcast(events, '製作裝備'); }
  } else if (/^general[0-3]$/.test(a)) {
    if (assignGeneral(s, k, +a.slice(-1))) { closeDialog(false); clear(); commitAndBroadcast([], '指派將領'); }
  } else if (a === 'skill') {
    if (s.units[k].general === 3) mode = 'heal';
    else if (useSkill(s, k, k, record)) commitAndBroadcast(events, '施放將領技能');
  } else if (a === 'yesDismiss') {
    closeDialog(false);
    if (dismiss(s, k, pending)) { clear(); if (!s.units[k]) panel = hasPost(s, k) ? 'post' : 'none'; commitAndBroadcast([], '解僱士兵'); }
  } else if (a === 'yesDemolish') {
    closeDialog(false);
    if (demolish(s, k)) { clear(); panel = s.units[k] ? 'unit' : 'post'; commitAndBroadcast([], '拆除建築'); }
  } else if (a === 'attack') {
    mode = 'attack'; pending = null;
  } else if (a === 'confirm' && pending !== null) {
    closeDialog(false);
    if (hit(s, k, pending, record)) {
      delete s.plan; clear();
      if (!s.units[k]) panel = hasPost(s, k) ? 'post' : 'none';
      notice = s.log[0];
      commitAndBroadcast([...pendingMove, ...events], '交戰');
    }
  } else if (a.startsWith('build-')) {
    const v = a.slice(6);
    if (build(s, capitals[tiles[k].zone], v, k, f)) {
      closeDialog(false); delete s.plan; notice = facilities[v] + '已落成。';
      commitAndBroadcast(pendingMove, '建造' + facilities[v]);
    }
  } else if (/^hire\d+$/.test(a)) {
    closeDialog(false); type = +a.slice(4); mode = 'deploy'; notice = '請點選地圖上金框地格部署「' + roster[type].name + '」。';
  } else if (a === 'upgrade') {
    if (upgrade(s, k, f)) { closeDialog(false); notice = '已升至 ' + s.levels[k] + ' 級。'; commitAndBroadcast([], '升級據點'); }
  } else if (/^(up|down)[0-2]$/.test(a)) {
    if (reorder(s, k, Number(a.slice(-1)), a.startsWith('up') ? -1 : 1)) commitAndBroadcast([], '調整隊形');
  }
  render();
  if (events.length) playEvents(events.map(event => ({ event })));
}

// ===== Map Viewport & Controls =====
const viewport = $('map').parentElement;
function fitScale() {
  const svgW = Math.ceil(48 + dx * W), svgH = Math.ceil(56 + 1.5 * r * H);
  const vw = Math.max(1, viewport.clientWidth), vh = Math.max(1, viewport.clientHeight);
  return Math.min(1, (vh / vw) * (svgW / svgH) * .985);
}
function minScale() { return Math.max(.35, fitScale()); }
function defaultScale() { return clamp(Math.round((2750 / Math.max(1, viewport.clientWidth)) * 4) / 4, 1, 3.5); }
const maxZoom = 5;
function sizeMap() {
  const map = $('map'), floor = minScale();
  if (scale < floor) scale = floor;
  map.style.width = scale * 100 + '%'; map.style.minWidth = '0';
  $('zoom').textContent = Math.round(scale * 100) + '%';
  $('less').disabled = scale <= floor + .005;
  $('more').disabled = scale >= maxZoom - .005;
}

let previousTiles = [];
function paintBoard(political, overlay) {
  const map = $('map');
  if (political) { map.innerHTML = flagMap(); previousTiles = []; return; }
  const layer = $('atlasTiles');
  const next = tiles.map((t, i) => [owner(s, i), s.sites[i], s.walls[i], i === selected, JSON.stringify(s.units[i])].join('|'));
  if (!layer) map.innerHTML = defs() + '<g id="atlasTiles">' + tiles.map((_, i) => tileArt(i)).join('') + '</g><g id="orders"></g>';
  else for (let i = 0; i < N; i++) if (next[i] !== previousTiles[i]) layer.children[i].outerHTML = tileArt(i);
  previousTiles = next;
  $('orders').innerHTML = overlay;
}

function centerCity(k) {
  const [x, y] = point(k), map = $('map'), ratio = map.clientWidth / Math.max(1, map.viewBox.baseVal.width);
  viewport.scrollLeft = Math.max(0, x * ratio - viewport.clientWidth / 2);
  viewport.scrollTop = Math.max(0, y * ratio - viewport.clientHeight / 2);
}

document.body.classList.add('atlas');
scale = defaultScale();
$('overview').onclick = () => { scale = minScale(); sizeMap(); viewport.scrollTop = 0; viewport.scrollLeft = 0; };
$('jump').onchange = () => { if (!$('jump').value) return; scale = Math.max(scale, defaultScale()); sizeMap(); centerCity(+$('jump').value); $('jump').value = ''; };
$('homeCity').onclick = () => { scale = Math.max(scale, defaultScale()); sizeMap(); centerCity(capitals[Math.max(0, s.owner.indexOf(viewingSide()))] ?? selected); };
window.addEventListener('resize', () => sizeMap());

let dragOrigin = null;
viewport.addEventListener('wheel', e => {
  if (busy || !e.deltaY || e.ctrlKey) return;
  e.preventDefault();
  const rect = viewport.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
  const oldWidth = $('map').getBoundingClientRect().width;
  const left = viewport.scrollLeft + x, top = viewport.scrollTop + y;
  const floor = minScale(), step = scale <= 1 && e.deltaY > 0 ? .12 : .25;
  const next = clamp(scale - Math.sign(e.deltaY) * step, floor, maxZoom);
  if (Math.abs(next - scale) < .001) return;
  scale = next; sizeMap();
  const ratio = $('map').getBoundingClientRect().width / Math.max(1, oldWidth);
  viewport.scrollLeft = Math.max(0, left * ratio - x); viewport.scrollTop = Math.max(0, top * ratio - y);
}, { passive: false });
viewport.oncontextmenu = e => e.preventDefault();
viewport.onpointerdown = e => {
  if (e.button !== 2 || busy) return;
  e.preventDefault(); viewport.setPointerCapture(e.pointerId);
  dragOrigin = { x: e.clientX + viewport.scrollLeft, y: e.clientY + viewport.scrollTop };
  viewport.style.cursor = 'grabbing';
};
viewport.onpointermove = e => { if (!dragOrigin) return; viewport.scrollLeft = dragOrigin.x - e.clientX; viewport.scrollTop = dragOrigin.y - e.clientY; };
viewport.onlostpointercapture = viewport.onpointerup = viewport.onpointercancel = () => { dragOrigin = null; viewport.style.cursor = ''; };

$('map').onclick = e => {
  const flag = e.target.closest('[data-faction]');
  if (flag && view === 'faction') { faction = +flag.dataset.faction; factionDrawerOpen = true; render(); return; }
  const el = e.target.closest('[data-k]');
  if (el) select(+el.dataset.k);
};

for (const id of ['commands', 'drawerTabs', 'drawerFoot']) {
  $(id).onclick = e => { const btn = e.target.closest('[data-action]'); if (btn) runAction(btn.dataset.action); };
}
$('closeDrawer').onclick = () => { if (view === 'faction') factionDrawerOpen = false; else { panel = 'none'; clear(); } render(); };
$('drawerTab').onclick = () => { if (view === 'faction') factionDrawerOpen = true; else panel = s.units[selected] ? 'unit' : 'post'; render(); };

function togglePop(id) {
  const target = $(id), wasHidden = target.hidden;
  ['legendPop', 'logPop', 'chatPop'].forEach(p => $(p).hidden = true);
  target.hidden = !wasHidden;
  if (id === 'chatPop' && !target.hidden) {
    unreadChat = 0;
    $('chatUnread').hidden = true;
    renderChat();
    $('chatInput').focus();
  }
}
$('legendBtn').onclick = () => togglePop('legendPop');
$('logBtn').onclick = () => togglePop('logPop');
$('chatBtn').onclick = () => togglePop('chatPop');
document.querySelectorAll('[data-close-pop]').forEach(btn => { btn.onclick = () => { $(btn.dataset.closePop).hidden = true; }; });

$('chatForm').onsubmit = e => {
  e.preventDefault();
  sendChat($('chatInput').value);
  $('chatInput').value = '';
};
$('chatQuick').onclick = e => {
  const btn = e.target.closest('[data-quick]');
  if (btn) sendChat(btn.dataset.quick);
};

$('end').onclick = () => {
  if (!isMyTurn() || busy) return;
  const pendingMove = s.plan?.moveEvent ? [s.plan.moveEvent] : [];
  delete s.plan; clear();
  const events = [];
  endTurnPvP(s, e => events.push(e));
  commitAndBroadcast([...pendingMove, ...events], '結束回合');
  if (sessionMode === 'hotseat') {
    selected = capitals[Math.max(0, s.owner.indexOf(s.turn))];
    panel = 'none';
    centerCity(selected);
  }
  render();
  if (events.length) playEvents(events.map(event => ({ event })));
};

$('less').onclick = () => { const floor = minScale(); scale = Math.max(floor, Number((scale - (scale <= 1 ? .15 : .25)).toFixed(3))); render(); if (scale > floor + .005) centerCity(selected); else { viewport.scrollTop = 0; viewport.scrollLeft = 0; } };
$('more').onclick = () => { scale = Math.min(maxZoom, Number((scale + (scale < 1 ? .15 : .25)).toFixed(3))); render(); centerCity(selected); };
let unitZoom = scale;
$('unitView').onclick = () => { const ret = view === 'faction'; if (ret) scale = unitZoom; view = 'unit'; clear(); render(); if (ret) centerCity(selected); };
$('factionView').onclick = () => { if (view === 'unit') unitZoom = scale; scale = minScale(); viewport.scrollTop = 0; viewport.scrollLeft = 0; view = 'faction'; faction = viewingSide(); factionDrawerOpen = true; clear(); render(); };
$('legend').innerHTML = names.map((n, i) => '<span class="legendItem" title="' + n + '">' + flagImg(i, 'flagSm') + '<span class="legendSwatch" style="background:' + colors[i] + '"></span><span>' + n + '</span></span>').join('');
$('lobbyBtn').onclick = () => openLobbyModal();
$('rematchBtn').onclick = () => requestRematch();

$('guide').onclick = () => openDialog('<h2>戰場指揮手冊 · 白曜城下盟約 P2P 版</h2>' +
  '<p><b>線上雙人對戰規則</b>：新曆 72 年西冠自治邦（先攻，14 城、開局僅梅薩 2 名民兵、通用編制含劍盾步兵）對戰阿爾瓦倫帝國（後攻，10 城、白曜王都起始 Lv.3、阿爾瓦倫專屬編制）。先控制 <b>18 / 24 座主城</b>或攻滅敵軍全部主城即勝。</p>' +
  '<p><b>即時同步與走位預覽</b>：輪到己方時，點地格行軍後可先預覽並撤銷；按「確定駐留」、「確認攻擊」、「建造」或「結束回合」時，移動與戰鬥動畫會即時同步播放給對手。非己方回合仍可檢視地圖、查閱戰報並於右下角聊天室對話。</p>' +
  '<p><b>資源、修復與建築</b>：己方回合開始先修復再收穫。每名駐軍修復 10 點，建築工修復 40 點；農民使所駐據點三種資源產量每人 +25%。耐久全滿／70%以上／30%以上／尚餘耐久／歸零，分別產出 100%／80%／50%／30%／0%。附屬城市每級 +5 人口上限，同領地軍營取最高等級不疊加。</p>' +
  '<p><b>武器克制、護甲抗性與新兵種</b>：物理對物防、法術對魔防，克制時扣防後傷害 ×1.5。長劍與雙手劍克制槍甲與皮甲，斧頭克制重甲與盾甲，標槍無克制護甲（遠程貼臉 −30%，不受盾甲減傷）。重甲抵抗劍類（含雙手劍）−25%，盾甲抵抗弓弩 −25%，銀甲抵抗法術 −25%。弓箭手與魔法師生命較近戰為低，所有魔法師皆穿輕甲與魔法護甲。阿爾瓦倫編制移除劍盾步兵，新增重甲刀兵、雙手劍士、標槍手、皮甲獵弓與長劍騎兵。</p>' +
  '<p><b>光／暗／元素法師</b>：光系出手或回合開始時為最需治療者回血，並另為一名帶負面狀態士兵驅散 1 個負面狀態（同時有中毒與挫志只驅散一個，優先中毒；回合開始先驅散再結算剩餘狀態）。暗系攻擊後若敵隊士氣大於 0 立即 −15（同次出手不疊加），且無論士氣高低皆使受傷者中毒 2 回合（每次扣 15% 生命、輸出 −10%）並附加「挫志」，下回合開始使敵隊士氣 −15（同隊多人只扣一次、不疊加）。元素系士氣 ≥ 0 主動攻擊扣防後傷害 +40%。</p>' +
  '<p><b>戰鬥、反擊與士氣</b>：每隊每回合 2 行動力、最多 3 人，同隊多人合攻對部隊傷害 +25%／+50%；守方存活且射程足夠時以 100% 傷害反擊，每隊每輪最多反擊 2 次。雙方各自擁有獨立的 4 名將領。士兵最高 15 級，每升 1 級依 1 級基礎值增加 5% 生命、4% 攻擊與 3% 雙防。</p>', true);

// ===== Dialog Event Delegation =====
$('body').onchange = e => {
  if (e.target.name === 'hostSide') hostSideChoice = e.target.value;
  if (e.target.dataset.lobbyResume) resumeSaved = e.target.checked;
};

async function copyText(str, okMsg) {
  try {
    await navigator.clipboard.writeText(str);
    lobbyStatus = { cls: 'ok', text: okMsg };
  } catch {
    lobbyStatus = { cls: 'wait', text: '請手動複製：' + str };
  }
  if (modalKind === 'lobby') renderLobbyContent();
}

async function handleDialogClick(e) {
  const tab = e.target.closest('[data-recruit-tab]');
  if (tab) { recruitTab = tab.dataset.recruitTab; openRecruitModal(); return; }
  const ltab = e.target.closest('[data-lobby-tab]');
  if (ltab) { lobbyTab = ltab.dataset.lobbyTab; renderLobbyContent(); return; }
  const actBtn = e.target.closest('[data-action]');
  if (actBtn) { runAction(actBtn.dataset.action); return; }

  const lbtn = e.target.closest('[data-lobby]');
  if (!lbtn) return;
  const act = lbtn.dataset.lobby;

  if (act === 'hotseat') {
    p2p.destroy();
    sessionMode = 'hotseat';
    s = fresh(0);
    s.player = 0;
    mySide = 0;
    selected = capitals[0];
    panel = 'none';
    view = 'unit';
    clear();
    closeDialog(false);
    scale = defaultScale();
    render();
    centerCity(selected);
    return;
  }
  if (act === 'createRoom') {
    try {
      await p2p.createRoom();
      renderLobbyContent();
    } catch (err) {
      lobbyStatus = { cls: 'err', text: err.message };
      renderLobbyContent();
    }
    return;
  }
  if (act === 'closeRoom') {
    p2p.destroy();
    lobbyStatus = { cls: '', text: '已關閉房間。' };
    renderLobbyContent();
    return;
  }
  if (act === 'copyUrl') { await copyText(p2p.inviteUrl(), '已複製邀請連結！直接貼給朋友點開即可加入。'); return; }
  if (act === 'copyCode') { await copyText(p2p.code, '已複製房號：' + p2p.code); return; }
  if (act === 'resync') {
    if (p2p.isConnected()) {
      p2p.send({ type: 'start', hostSide: hostSideActual, state: serializeState(s) });
      lobbyStatus = { cls: 'ok', text: '已將最新戰局重新同步給對手！' };
      renderLobbyContent();
    }
    return;
  }
  if (act === 'joinRoom') {
    const val = $('joinCodeInput')?.value || '';
    try {
      await p2p.joinRoom(val);
    } catch (err) {
      lobbyStatus = { cls: 'err', text: err.message };
      renderLobbyContent();
    }
    return;
  }
  if (act === 'manualOffer') {
    try {
      manualOfferText = await p2p.createManualOffer();
      renderLobbyContent();
    } catch (err) {
      lobbyStatus = { cls: 'err', text: '產生邀請碼失敗：' + err.message };
      renderLobbyContent();
    }
    return;
  }
  if (act === 'copyOffer') { await copyText(manualOfferText, '已複製邀請碼（Offer）！請傳給對手。'); return; }
  if (act === 'manualMakeAnswer') {
    const offerIn = $('manualOfferIn')?.value || '';
    try {
      manualAnswerText = await p2p.acceptManualOffer(offerIn);
      renderLobbyContent();
    } catch (err) {
      lobbyStatus = { cls: 'err', text: err.message };
      renderLobbyContent();
    }
    return;
  }
  if (act === 'copyAnswer') { await copyText(manualAnswerText, '已複製回應碼（Answer）！請傳回給房主。'); return; }
  if (act === 'manualAcceptAnswer') {
    const ansIn = $('manualAnswerIn')?.value || '';
    try {
      await p2p.acceptManualAnswer(ansIn);
      renderLobbyContent();
    } catch (err) {
      lobbyStatus = { cls: 'err', text: err.message };
      renderLobbyContent();
    }
  }
}

$('body').onclick = handleDialogClick;
$('dlgFoot').onclick = handleDialogClick;
$('dlgX').onclick = () => closeDialog(true);
$('dlg').addEventListener('cancel', e => {
  if (sessionMode === 'none') { e.preventDefault(); return; }
  const prev = modalKind; modalKind = '';
  if (['attackPreview', 'gear', 'removeGear', 'assign', 'dismiss', 'demolish'].includes(prev)) { clear(); render(); }
});

// Initial render + open P2P lobby (auto-join if ?room= is present!)
render();
centerCity(selected);
openLobbyModal();
if (urlRoom && typeof window.Peer === 'function') {
  lobbyStatus = { cls: 'wait', text: '偵測到邀請房號 ' + urlRoom + '，正在自動連線…' };
  renderLobbyContent();
  p2p.joinRoom(urlRoom).catch(err => {
    lobbyStatus = { cls: 'err', text: err.message };
    if (modalKind === 'lobby') renderLobbyContent();
  });
}
