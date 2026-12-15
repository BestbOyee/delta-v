// ══════════════════════════════════════════
//  DELTA-V — BATTLE ROYALE (ONLINE)
//  Last ship flying wins. A shrinking zone closes the sector.
//  Uses MQTT over WebSocket on public brokers. No accounts, no server code.
//  The room host drives the zone and the end of the match.
// ══════════════════════════════════════════

const BR_TOPIC_PREFIX = 'deltav/br/v1/';
const BR_MAX_HULL = 120;
const BR_ZONE_START_R = 2400;
const BR_DAMAGE = 12;
const BR_FIRE_COOLDOWN = 14;
const BR_SPEED_CAP = 11;
const BR_SEND_STATE_MS = 90;
const BR_WEAK_MS = 8000;          // silence before a player shows as a weak link
const BR_DROP_MS = 22000;         // silence before a player counts as destroyed
const BR_LOBBY_DROP_MS = 15000;   // silence before a lobby player is removed
const BR_NO_LINK_ABORT_MS = 20000; // no server at all for this long aborts the match
const BR_RETRY_BASE_MS = 1500;
const BR_RETRY_MAX_MS = 15000;
const BR_MAX_BOTS = 3;
const BR_ZONE_PHASES = [
  { hold: 20, shrink: 30, to: 0.68, dmg: 4 },
  { hold: 15, shrink: 30, to: 0.52, dmg: 6 },
  { hold: 12, shrink: 28, to: 0.38, dmg: 9 },
  { hold: 10, shrink: 24, to: 0.26, dmg: 12 },
  { hold: 8, shrink: 22, to: 0.16, dmg: 16 },
];
const BR_COLORS = ['#ff3366', '#ffaa00', '#33ff99', '#00ccff', '#cc66ff', '#ff66cc', '#88ff00', '#ffffff'];
const BR_NAMES = ['PILOT', 'NOVA', 'VECTOR', 'ORBIT', 'RAPTOR', 'COMET', 'ECHO', 'ZENITH'];

const BR_BROKERS = {
  shiftr: { name: 'shiftr.io', url: 'wss://public.cloud.shiftr.io:443', username: 'public', password: 'public' },
  hivemq: { name: 'HiveMQ', url: 'wss://broker.hivemq.com:8884/mqtt' },
  mosquitto: { name: 'Mosquitto', url: 'wss://test.mosquitto.org:8081/mqtt' },
  emqx: { name: 'EMQX', url: 'wss://broker.emqx.io:8084/mqtt' },
};

// Every server is tried at once. A message leaves on every open server, and
// a player only needs one of them to work on their own network.
const BR_MESH = ['shiftr', 'hivemq', 'emqx', 'mosquitto'];

const BR_PREF_KEY = 'deltav_br_prefs';
let brPrefs = { name: 'PILOT', room: '' };

let brActive = false;
let brHull = BR_MAX_HULL;

const brState = {
  status: 'offline',          // offline | connecting | lobby | countdown | live | ended
  clients: [],                // one MQTT client per public server
  msgSeq: 0,
  msgCount: 0,                // messages handled after the duplicate filter (for checks)
  msgTypes: Object.create(null),
  seen: Object.create(null),  // message ids already handled (the same text can arrive on two servers)
  clientId: '',
  name: 'PILOT',
  room: '',
  topic: '',
  players: new Map(),         // id -> player record (self included)
  hostId: '',
  matchId: '',
  matchStartAt: 0,
  matchIds: [],               // ids that started this match
  spawns: null,
  zonePlan: null,
  zone: null,                 // { cx, cy, r, ph, end, st, dmg }
  eliminated: false,
  spectateId: '',
  remoteBullets: [],
  bots: new Map(),            // host only: simulated bot ships
  botBullets: [],
  botSentAt: 0,
  feed: [],                   // short kill messages on screen
  feedSig: '',
  noLinkSince: 0,
  ping: 0,
  selfKills: 0,
  startedAlive: 0,
  zoneTick: 0,
  lastSent: 0,
  shownResults: false,
  leaving: false,
  timers: [],
  lobbyDirty: true,
};

const brEl = {};
function brBy(id) { return brEl[id] || (brEl[id] = document.getElementById(id)); }

// ── Small helpers ──────────────────────────
function brClamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function brCleanName(raw) {
  const text = String(raw || '').replace(/[^\w \-.]/g, '').trim().slice(0, 12);
  return text || 'PILOT';
}
function brCleanRoom(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}
function brRandomRoom() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += abc[Math.floor(Math.random() * abc.length)];
  return out;
}
function brRoomFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search || '');
    const raw = params.get('room') || (window.location.hash ? window.location.hash.slice(1) : '');
    const room = brCleanRoom(raw);
    return room.length >= 4 ? room : '';
  } catch (e) { return ''; }
}
function brRandomId() {
  return 'p' + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 8);
}
function brColorFor(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return BR_COLORS[hash % BR_COLORS.length];
}
function brSelf() { return brState.players.get(brState.clientId); }
function brSortedPlayers() {
  return [...brState.players.values()].sort((a, b) => (a.joinAt - b.joinAt) || (a.id < b.id ? -1 : 1));
}
function brAliveCount() {
  let n = 0;
  for (const p of brState.players.values()) {
    if (p.self ? !brState.eliminated && brState.status === 'live' : (p.alive && p.inMatch)) n++;
  }
  return n;
}
function brPlayerName(id) {
  const p = brState.players.get(id);
  return p ? p.name : 'UNKNOWN';
}

// ── Preferences ────────────────────────────
(function brLoadPrefs() {
  try {
    const raw = localStorage.getItem(BR_PREF_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      brPrefs.name = brCleanName(parsed.name || brPrefs.name);
      brPrefs.room = brCleanRoom(parsed.room || '');
    }
  } catch (e) { /* ignore bad saves */ }
})();

function brSavePrefs() {
  try { localStorage.setItem(BR_PREF_KEY, JSON.stringify(brPrefs)); } catch (e) { /* ignore */ }
}

// ── Setup UI ───────────────────────────────
function brCopyText(text, okText) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(okText), () => showToast(text));
  } else {
    showToast(text);
  }
}

function brInviteLink() {
  const room = brState.room || brPrefs.room;
  if (!room) return '';
  if (window.location.protocol === 'file:') return '';
  const base = window.location.origin + window.location.pathname;
  return base + '?room=' + encodeURIComponent(room);
}

function brStartLobby() {
  if (brState.status !== 'offline') return;
  brPrefs.name = brCleanName(brBy('brNameInput').value);
  brBy('brNameInput').value = brPrefs.name;
  brBy('brRoomInput').value = '';
  brSavePrefs();
  // Always a fresh code, so two lobbies never share a room by accident.
  brOpenLobby(brRandomRoom(), false);
}

function brJoinLobby() {
  if (brState.status !== 'offline') return;
  const typed = brCleanRoom((brBy('brRoomInput') || {}).value || '');
  if (typed.length < 4) { showToast('TYPE THE ROOM CODE'); return; }
  brPrefs.name = brCleanName(brBy('brNameInput').value);
  brBy('brNameInput').value = brPrefs.name;
  brBy('brRoomInput').value = typed;
  brSavePrefs();
  brOpenLobby(typed, true);
}

function brBuildSetup() {
  const setup = brBy('brSetup');
  if (!setup) return;
  brBy('brNameInput').value = brPrefs.name;
  brBy('brRoomInput').value = '';
  brBy('brStartLobbyBtn').addEventListener('click', brStartLobby);
  brBy('brJoinBtn').addEventListener('click', brJoinLobby);
  brBy('brLeaveLobbyBtn').addEventListener('click', () => brDisconnect(true));
  brBy('brStartBtn').addEventListener('click', () => brHostStartMatch());
  brBy('brReadyBtn').addEventListener('click', brToggleReady);
  brBy('brAddBotBtn').addEventListener('click', brAddBot);
  brBy('brRemoveBotBtn').addEventListener('click', brRemoveBot);
  brBy('brCancelCountdownBtn').addEventListener('click', () => {
    if (brIsHost()) brCancelCountdown(true);
  });
  brBy('brCopyRoom').addEventListener('click', () => {
    const room = brState.room || brPrefs.room;
    brCopyText(room, 'ROOM CODE COPIED');
  });
  brBy('brCopyLink').addEventListener('click', () => {
    const link = brInviteLink();
    if (link) brCopyText(link, 'INVITE LINK COPIED');
    else showToast('SHARE THE ROOM CODE ' + (brState.room || brPrefs.room));
  });
  brBy('brNameInput').addEventListener('change', () => { brPrefs.name = brCleanName(brBy('brNameInput').value); brBy('brNameInput').value = brPrefs.name; brSavePrefs(); });
  brBy('brRoomInput').addEventListener('change', () => {
    brBy('brRoomInput').value = brCleanRoom(brBy('brRoomInput').value);
  });
  ['brNameInput', 'brRoomInput'].forEach(id => brBy(id).addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    if (id === 'brRoomInput') brJoinLobby(); else if (brState.status === 'offline') brStartLobby();
  }));

  brBy('brLeaveBtn').addEventListener('click', () => brBy('brExitModal').classList.remove('hidden'));
  brBy('brExitModal').addEventListener('mousedown', e => { if (e.target === brBy('brExitModal')) brBy('brExitModal').classList.add('hidden'); });
  brBy('brExitStayBtn').addEventListener('click', () => brBy('brExitModal').classList.add('hidden'));
  brBy('brExitLeaveBtn').addEventListener('click', () => {
    brBy('brExitModal').classList.add('hidden');
    brLeaveMatch();
  });
  brBy('brResultLobbyBtn').addEventListener('click', () => brReturnToLobby());
  brBy('brResultLeaveBtn').addEventListener('click', () => brDisconnect(true));
}

function brOnModeChange() {
  const selected = brBy('gameModeSelect').value === 'br';
  document.body.classList.toggle('br-setup-mode', selected);
  const setup = brBy('brSetup');
  const playBtn = brBy('playBtn');
  const runCol = brBy('runModeCol');
  const desc = brBy('run-mode-desc');
  if (setup) setup.classList.toggle('hidden', !selected);
  if (playBtn) playBtn.classList.toggle('hidden', selected);
  if (runCol) runCol.classList.toggle('hidden', selected);
  if (desc && selected) desc.textContent = 'Online last-ship-standing · shrinking zone';
  if (!selected && brState.status !== 'offline') brDisconnect(true);
  if (selected) brRenderLobby();
}

function brSetStatus(text, tone) {
  const line = brBy('brStatusLine');
  if (!line) return;
  line.textContent = text;
  line.dataset.tone = tone || 'normal';
}

function brSetConnectedUi(connected) {
  ['brNameInput', 'brRoomInput', 'brStartLobbyBtn', 'brJoinBtn'].forEach(id => { if (brBy(id)) brBy(id).disabled = connected; });
  if (brBy('brLeaveLobbyBtn')) brBy('brLeaveLobbyBtn').classList.toggle('hidden', !connected);
  if (brBy('brStartBtn')) brBy('brStartBtn').classList.toggle('hidden', !connected);
  if (brBy('brRoomLine')) brBy('brRoomLine').classList.toggle('hidden', !connected);
  if (brBy('brCopyRoom')) brBy('brCopyRoom').disabled = !connected;
  if (brBy('brCopyLink')) brBy('brCopyLink').disabled = !connected;
  if (brBy('brReadyBtn')) brBy('brReadyBtn').classList.toggle('hidden', !connected);
  if (brBy('brBotRow')) brBy('brBotRow').classList.toggle('hidden', !connected);
}

function brRenderServers() {
  let up = 0;
  for (const c of brState.clients) if (c.connected) up++;
  const box = brBy('brServers');
  if (!box) return up;
  box.innerHTML = '';
  for (const key of BR_MESH) {
    const broker = BR_BROKERS[key];
    const client = brState.clients.find(c => c.key === key);
    const on = !!(client && client.connected);
    const row = document.createElement('span');
    row.className = 'br-server' + (on ? ' is-up' : '');
    row.textContent = broker.name;
    box.appendChild(row);
  }
  return up;
}

function brRenderLobby() {
  const selected = brBy('gameModeSelect') && brBy('gameModeSelect').value === 'br';
  if (!selected && !brState.players.size) return;

  if (brBy('brRoomCode')) brBy('brRoomCode').textContent = (brState.status === 'offline' ? '' : brState.room) || '—';

  const isHost = brState.hostId && brState.hostId === brState.clientId;
  const list = brBy('brLobbyList');
  if (list) {
    list.innerHTML = '';
    const players = brSortedPlayers();
    if (!players.length) {
      const empty = document.createElement('div');
      empty.className = 'br-lobby-empty';
      empty.textContent = brState.status === 'offline' ? 'Not connected.' : 'Waiting for players…';
      list.appendChild(empty);
    }
    for (const p of players) {
      const row = document.createElement('div');
      row.className = 'br-lobby-row' + (p.self ? ' is-self' : '') + (p.weak ? ' is-weak' : '');
      const name = document.createElement('span');
      name.className = 'br-lobby-name';
      name.textContent = p.name + (p.self ? ' (YOU)' : '');
      const tags = document.createElement('span');
      tags.className = 'br-lobby-tags';
      const labels = [];
      let tone = '';
      if (p.bot) { labels.push('BOT'); tone = 'bot'; }
      else if (p.id === brState.hostId) labels.push('HOST');
      else if (brState.status === 'lobby') { labels.push(p.ready ? 'READY' : 'NOT READY'); tone = p.ready ? 'ready' : 'wait'; }
      if (brState.status === 'live' && p.inMatch) labels.push(p.alive ? (p.weak ? 'WEAK LINK' : 'ALIVE') : 'OUT');
      if (brState.status === 'lobby' && p.weak) labels.push('WEAK LINK');
      tags.textContent = labels.join(' · ');
      tags.dataset.tone = tone;
      row.appendChild(name); row.appendChild(tags);
      list.appendChild(row);
    }
  }

  const selfP = brSelf();
  const others = brSortedPlayers().filter(p => !p.self && !p.bot);
  const allReady = others.every(p => p.ready);
  if (brBy('brStartBtn')) {
    brBy('brStartBtn').disabled = !(isHost && brState.status === 'lobby' && allReady);
  }
  if (brBy('brReadyBtn')) {
    const canReady = !!selfP && !isHost && brState.status === 'lobby';
    brBy('brReadyBtn').classList.toggle('hidden', !canReady);
    brBy('brReadyBtn').textContent = selfP && selfP.ready ? 'NOT READY' : 'READY';
    brBy('brReadyBtn').classList.toggle('is-ready', !!(selfP && selfP.ready));
  }
  if (brBy('brBotRow')) {
    brBy('brBotRow').classList.toggle('hidden', !(isHost && brState.status === 'lobby'));
  }
  if (brBy('brLobbyHint')) {
    if (brState.status === 'offline') brBy('brLobbyHint').textContent = 'Click Start Lobby to make a new room code. Friends type the code, or open your invite link.';
    else if (brState.status === 'connecting') brBy('brLobbyHint').textContent = 'Connecting to the public servers…';
    else if (brState.status === 'lobby') {
      brBy('brLobbyHint').textContent = isHost
        ? (brState.players.size > 1 ? 'You are the host. Start when everyone is in.' : 'You are the host. Share the room code or the invite link. You can start alone to test.')
        : 'Waiting for the host to start the match.';
    } else if (brState.status === 'live') brBy('brLobbyHint').textContent = 'Match in progress.';
    else if (brState.status === 'ended') brBy('brLobbyHint').textContent = 'Match finished.';
    else brBy('brLobbyHint').textContent = 'Click Start Lobby to make a new room code.';
  }
}

// ── Connection (every public server at once) ──
function brAnyConnected() {
  for (const c of brState.clients) if (c.connected) return true;
  return false;
}

function brOpenLobby(room, joinedByCode) {
  if (brState.status !== 'offline') return;
  brState.clientId = brRandomId();
  brState.name = brPrefs.name;
  brState.room = brCleanRoom(room || '') || brRandomRoom();
  brState.topic = BR_TOPIC_PREFIX + brState.room;
  brPrefs.room = brState.room;
  brState.status = 'connecting';
  brState.leaving = false;
  brState.msgSeq = 0;
  brState.msgCount = 0;
  brState.msgTypes = Object.create(null);
  brState.seen = Object.create(null);
  brState.players.clear();
  brState.players.set(brState.clientId, {
    id: brState.clientId, name: brState.name, joinAt: Date.now(), self: true,
    alive: true, inMatch: false, hull: BR_MAX_HULL, kills: 0, lastSeen: Date.now()
  });
  brState.hostId = brState.clientId;
  brSetConnectedUi(true);
  brSetStatus((joinedByCode ? 'JOINING ROOM ' : 'OPENING ROOM ') + brState.room, 'warn');
  brRenderLobby();

  brState.noLinkSince = 0;
  brWarnLink(false);
  for (const key of BR_MESH) brState.clients.push(brMakeClient(key));
  brRenderServers();
}

function brMakeClient(key) {
  const broker = BR_BROKERS[key];
  const client = { key, name: broker.name, connected: false, mqtt: null, rtt: 0, tries: 0, retryTimer: 0 };
  const mqtt = new MqttLite({
    url: broker.url,
    username: broker.username || '',
    password: broker.password || '',
    // A fresh suffix stops a stale session from blocking a fast retry.
    clientId: 'deltav-' + brState.clientId + '-' + key + '-' + Math.random().toString(36).slice(2, 6),
    keepalive: 30,
    onConnect: () => brOnBrokerConnect(client),
    onMessage: brOnMessage,
    onError: () => {},
    onClose: () => brOnBrokerClose(client),
    onPong: rtt => { client.rtt = rtt; },
  });
  client.mqtt = mqtt;
  mqtt.connect();
  return client;
}

function brRetryClient(client) {
  client.retryTimer = 0;
  if (brState.leaving || brState.status === 'offline' || client.connected) return;
  const at = brState.clients.indexOf(client);
  if (at < 0) return;
  const tries = client.tries;
  const old = client.mqtt;
  if (old) { try { old.closed = true; old.end(); } catch (e) { /* ignore */ } }
  const fresh = brMakeClient(client.key);
  fresh.tries = tries;
  brState.clients[at] = fresh;
  brRenderServers();
}

function brWarnLink(on) {
  const el = brBy('brLinkWarn');
  if (el) el.classList.toggle('hidden', !on);
}

// A short gap on one network is normal. A gap on every network keeps the match
// running for a while, then aborts it if nothing comes back.
function brLinkWatch() {
  if (brState.leaving || brState.status === 'offline') return;
  if (brAnyConnected()) { brState.noLinkSince = 0; brWarnLink(false); return; }
  if (!brState.noLinkSince) brState.noLinkSince = Date.now();
  brWarnLink(true);
  if (Date.now() - brState.noLinkSince > BR_NO_LINK_ABORT_MS) {
    brState.noLinkSince = 0;
    brWarnLink(false);
    brGoOffline();
  }
}

function brAnnounceJoin() {
  const self = brState.players.get(brState.clientId);
  if (!self) return;
  brSend({ t: 'j', id: brState.clientId, n: brState.name, at: self.joinAt, rd: self.ready ? 1 : 0 });
}

// The host repeats the bot names so the other clients do not time them out.
function brAnnounceBots() {
  if (!brIsHost()) return;
  for (const p of brState.players.values()) {
    if (!p.bot) continue;
    p.lastSeen = Date.now();
    brSend({ t: 'j', id: p.id, n: p.name, at: p.joinAt, bot: 1, rd: 1 });
  }
}

function brOnBrokerConnect(client) {
  if (brState.leaving) return;
  client.connected = true;
  client.tries = 0;
  if (client.retryTimer) { clearTimeout(client.retryTimer); client.retryTimer = 0; }
  client.mqtt.subscribe(brState.topic);
  brState.noLinkSince = 0;
  brWarnLink(false);
  const first = brState.status === 'connecting';
  if (first) brState.status = 'lobby';
  if (brState.status === 'lobby' || brState.status === 'ended') {
    brAnnounceJoin();
    brAnnounceBots();
  }
  // Back from a gap: send our position at once so the others see us again.
  if (brState.status === 'live' || brState.status === 'countdown') brSendState(true);
  brRecomputeHost();
  const up = brRenderServers();
  brSetStatus('ONLINE — ' + up + ' OF ' + BR_MESH.length + ' SERVERS', 'good');
  brSetConnectedUi(true);
  if (first) {
    brStartTimer(() => {
      if (brState.status !== 'lobby') return;
      brAnnounceJoin();
      if (brIsHost()) brAnnounceBots();
    }, 2000);
    brStartTimer(brPrunePlayers, 3000);
    brStartTimer(brLinkWatch, 1000);
  }
  brRenderLobby();
}

function brOnBrokerClose(client) {
  client.connected = false;
  client.rtt = 0;
  if (brState.leaving) return;
  const up = brRenderServers();
  if (up > 0) brSetStatus('ONLINE — ' + up + ' OF ' + BR_MESH.length + ' SERVERS', 'good');
  else brWarnLink(true);
  if (client.retryTimer) clearTimeout(client.retryTimer);
  const tries = client.tries = (client.tries || 0) + 1;
  const delay = Math.min(BR_RETRY_MAX_MS, BR_RETRY_BASE_MS * Math.pow(2, Math.min(5, tries - 1)));
  client.retryTimer = setTimeout(() => brRetryClient(client), delay);
}

function brGoOffline() {
  brState.status = 'offline';
  for (const c of brState.clients) {
    if (c.retryTimer) clearTimeout(c.retryTimer);
    try { c.mqtt.end(); } catch (e) { /* ignore */ }
  }
  brState.clients = [];
  brState.players.clear();
  brState.bots.clear();
  brState.botBullets.length = 0;
  brState.feed = [];
  brBy('brKillFeed') && (brBy('brKillFeed').innerHTML = '');
  brBy('brCancelCountdownBtn') && brBy('brCancelCountdownBtn').classList.add('hidden');
  brWarnLink(false);
  brClearTimers();
  brRenderServers();
  brSetConnectedUi(false);
  brSetStatus('CONNECTION LOST', 'bad');
  if (brActive) {
    brActive = false;
    isPlaying = false;
    document.body.classList.remove('br-mode');
    gameHud.classList.add('hidden');
    brBy('brHudExtra') && brBy('brHudExtra').classList.add('hidden');
    launcherScreen.classList.remove('hidden');
    brBy('brResults').classList.add('hidden');
    brBy('brCountdown').classList.add('hidden');
    showToast('CONNECTION LOST — MATCH ABORTED');
  }
  brRenderLobby();
}

function brDisconnect(intentional) {
  if (brState.status === 'offline' && !brState.clients.length) {
    if (intentional) { brSetStatus('OFFLINE', 'normal'); brSetConnectedUi(false); }
    return;
  }
  brState.leaving = true;
  if (brAnyConnected()) {
    if (brState.status === 'lobby') brSend({ t: 'l', id: brState.clientId });
    if ((brState.status === 'live' || brState.status === 'ended') && !brState.eliminated) brSend({ t: 'd', m: brState.matchId, id: brState.clientId, by: 'left' });
  }
  for (const c of brState.clients) {
    if (c.retryTimer) clearTimeout(c.retryTimer);
    try { c.mqtt.end(); } catch (e) { /* ignore */ }
  }
  brState.clients = [];
  brState.bots.clear();
  brState.botBullets.length = 0;
  brState.feed = [];
  brState.feedSig = '';
  brBy('brKillFeed') && (brBy('brKillFeed').innerHTML = '');
  brBy('brCancelCountdownBtn') && brBy('brCancelCountdownBtn').classList.add('hidden');
  brWarnLink(false);
  brClearTimers();
  brState.players.clear();
  brState.status = 'offline';
  brState.hostId = '';
  brState.zone = null;
  brState.zonePlan = null;
  brState.remoteBullets.length = 0;
  brState.eliminated = false;
  brActive = false;
  isPlaying = false;
  document.body.classList.remove('br-mode');
  gameHud.classList.add('hidden');
  brBy('brResults') && brBy('brResults').classList.add('hidden');
  brBy('brCountdown') && brBy('brCountdown').classList.add('hidden');
  brBy('brExitModal') && brBy('brExitModal').classList.add('hidden');
  brBy('brHudExtra') && brBy('brHudExtra').classList.add('hidden');
  launcherScreen.classList.remove('hidden');
  brSetConnectedUi(false);
  brSetStatus('OFFLINE', 'normal');
  brRenderLobby();
  brState.leaving = false;
}

function brStartTimer(fn, ms) {
  const id = setInterval(fn, ms);
  brState.timers.push(id);
  return id;
}
function brClearTimers() {
  for (const id of brState.timers) clearInterval(id);
  brState.timers = [];
}

// ── Messages ──────────────────────────────
function brPrimaryClient() {
  for (const key of BR_MESH) {
    const c = brState.clients.find(x => x.key === key && x.connected);
    if (c) return c;
  }
  return null;
}

// Rare and important messages go out on every open network. The fast position
// updates take the first open network only, which keeps traffic low. If that
// one fails, the send falls back to all of them.
function brSend(obj, primaryOnly) {
  if (!brAnyConnected()) return false;
  brState.msgSeq++;
  obj.mid = brState.clientId + '-' + brState.msgSeq;
  brState.seen[obj.mid] = Date.now();
  const text = JSON.stringify(obj);
  let sent = false;
  if (primaryOnly) {
    const c = brPrimaryClient();
    if (c && c.mqtt.publish(brState.topic, text)) return true;
  }
  for (const c of brState.clients) {
    if (c.connected && c.mqtt.publish(brState.topic, text)) sent = true;
  }
  return sent;
}

function brSeenPrune() {
  const cutoff = Date.now() - 30000;
  for (const mid in brState.seen) {
    if (brState.seen[mid] < cutoff) delete brState.seen[mid];
  }
}

function brOnMessage(topic, text) {
  if (topic !== brState.topic || !text || text.length > 2000) return;
  let msg;
  try { msg = JSON.parse(text); } catch (e) { return; }
  if (!msg || typeof msg.t !== 'string') return;
  // The same message arrives on each open server. Handle it only once.
  if (typeof msg.mid === 'string' && msg.mid) {
    if (brState.seen[msg.mid]) return;
    brState.seen[msg.mid] = Date.now();
  }
  brState.msgCount++;
  brState.msgTypes[msg.t] = (brState.msgTypes[msg.t] || 0) + 1;
  if (msg.id === brState.clientId && msg.t !== 'e') return;

  if (msg.t === 'j') brOnJoin(msg);
  else if (msg.t === 'l') brOnLeave(msg);
  else if (msg.t === 'c') brOnCountdown(msg);
  else if (msg.t === 'x') brOnCancelStart(msg);
  else if (msg.t === 'r') brOnReady(msg);
  else if (msg.t === 's') brOnState(msg);
  else if (msg.t === 'bs') brOnBotStates(msg);
  else if (msg.t === 'b') brOnShot(msg);
  else if (msg.t === 'h') brOnHit(msg);
  else if (msg.t === 'd') brOnDead(msg);
  else if (msg.t === 'e') brOnEnd(msg);
}

function brOnJoin(msg) {
  if (msg.id === brState.clientId) return;
  if (brState.status !== 'lobby' && brState.status !== 'ended') return;
  const p = brState.players.get(msg.id);
  let added = false;
  if (p) {
    p.lastSeen = Date.now();
    if (msg.n) p.name = brCleanName(msg.n);
  } else {
    added = true;
    brState.players.set(msg.id, {
      id: msg.id, name: brCleanName(msg.n), joinAt: Number(msg.at) || Date.now(),
      self: false, alive: false, inMatch: false, hull: BR_MAX_HULL, kills: 0, lastSeen: Date.now(),
      bot: !!msg.bot, ready: !!msg.rd || !!msg.bot
    });
  }
  if (p && msg.bot) p.bot = true;
  if (p && typeof msg.rd !== 'undefined') p.ready = !!msg.rd;
  if (p) p.weak = false;
  brRecomputeHost();
  // Say hello back at once, so a player who just joined sees us without
  // waiting for the slow repeat.
  if (added && (brState.status === 'lobby' || brState.status === 'ended') && !brState.leaving) {
    brAnnounceJoin();
    brAnnounceBots();
  }
  brRenderLobby();
}

function brOnLeave(msg) {
  const p = brState.players.get(msg.id);
  if (!p) return;
  if (brState.status === 'live' && p.inMatch) {
    // Keep the record so the results board still shows the name.
    p.alive = false;
    p.hull = 0;
    p.deadNoted = true;
    brCheckEnd();
    brRenderLobby();
    return;
  }
  brState.players.delete(msg.id);
  brRecomputeHost();
  brRenderLobby();
}

function brRecomputeHost() {
  // Bots never take the host role.
  const sorted = brSortedPlayers().filter(p => !p.bot && (p.self || (Date.now() - p.lastSeen < BR_LOBBY_DROP_MS)));
  brState.hostId = sorted.length ? sorted[0].id : '';
}

function brPrunePlayers() {
  const now = Date.now();
  brSeenPrune();
  // During a match a silent player counts as destroyed. The zone and the
  // match clock run on every client, so the match can still finish.
  if (brState.status === 'live') {
    let changed = false;
    for (const p of brState.players.values()) {
      if (p.self || !p.inMatch) continue;
      if (!p.alive) continue;
      const silent = now - p.lastSeen;
      if (p.bot && brIsHost()) continue; // the host keeps its own bots fresh
      if (silent > BR_WEAK_MS && !p.weak) { p.weak = true; changed = true; }
      if (silent > BR_DROP_MS) {
        p.alive = false;
        p.hull = 0;
        p.deadNoted = true;
        brAddFeed('LINK LOST ✦ ' + p.name, false);
        changed = true;
      }
    }
    if (changed) { brUpdateHud(true); brCheckEnd(); }
    return;
  }
  if (brState.status !== 'lobby' && brState.status !== 'countdown') return;
  let changed = false;
  for (const [id, p] of brState.players) {
    if (p.self) continue;
    if (p.bot && brIsHost()) continue;
    if (now - p.lastSeen > BR_LOBBY_DROP_MS) {
      brState.players.delete(id);
      changed = true;
    }
  }
  if (changed) { brRecomputeHost(); brRenderLobby(); }
}

function brIsHost() { return !!brState.hostId && brState.hostId === brState.clientId; }

function brToggleReady() {
  if (brState.status !== 'lobby') return;
  const self = brSelf();
  if (!self) return;
  self.ready = !self.ready;
  brSend({ t: 'r', id: brState.clientId, r: self.ready ? 1 : 0 });
  brRenderLobby();
}

function brOnReady(msg) {
  const p = brState.players.get(msg.id);
  if (!p) return;
  p.ready = !!msg.r;
  p.lastSeen = Date.now();
  p.weak = false;
  brRenderLobby();
}

function brAddBot() {
  if (!brIsHost() || brState.status !== 'lobby') return;
  const bots = [...brState.players.values()].filter(p => p.bot);
  if (bots.length >= BR_MAX_BOTS) { showToast('BOT LIMIT REACHED'); return; }
  let n = 1;
  while (brState.players.has('bot' + n)) n++;
  const id = 'bot' + n;
  const now = Date.now();
  brState.players.set(id, {
    id, name: 'BOT ' + n, joinAt: now, self: false, bot: true, ready: true,
    alive: false, inMatch: false, hull: BR_MAX_HULL, kills: 0, lastSeen: now
  });
  brSend({ t: 'j', id, n: 'BOT ' + n, at: now, bot: 1, rd: 1 });
  brRenderLobby();
}

function brRemoveBot() {
  if (!brIsHost() || brState.status !== 'lobby') return;
  const bots = [...brState.players.values()].filter(p => p.bot);
  if (!bots.length) { showToast('NO BOTS IN THE ROOM'); return; }
  const bot = bots[bots.length - 1];
  brState.players.delete(bot.id);
  brSend({ t: 'l', id: bot.id });
  brRenderLobby();
}

function brHostStartMatch() {
  if (!brIsHost() || brState.status !== 'lobby') return;
  const list = brSortedPlayers();
  const waiting = list.filter(p => !p.self && !p.bot && !p.ready);
  if (waiting.length) { showToast('WAITING FOR ' + waiting.map(p => p.name).join(' + ')); return; }
  const m = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const at = Date.now() + 5000;
  const count = Math.max(1, list.length);
  const spawns = list.map((p, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    return { id: p.id, x: Math.round(2500 + Math.cos(a) * 1100), y: Math.round(2500 + Math.sin(a) * 1100) };
  });
  if (!brSend({ t: 'c', m, at, sp: spawns })) { showToast('NOT CONNECTED'); return; }
  brOnCountdown({ t: 'c', m, at, sp: spawns, id: brState.clientId });
}

function brOnCountdown(msg) {
  if (brState.status !== 'lobby' || brState.phase === 'countdown') return;
  if (!msg.m || !Array.isArray(msg.sp)) return;
  brState.status = 'countdown';
  brState.matchId = msg.m;
  brState.matchStartAt = Number(msg.at) || (Date.now() + 5000);
  brState.spawns = msg.sp;
  brState.matchIds = msg.sp.map(s => s.id);
  brState.shownResults = false;
  brState.eliminated = false;
  brState.selfKills = 0;
  brState.zone = null;
  brState.zonePlan = null;
  brState.remoteBullets.length = 0;
  for (const id of brState.matchIds) {
    const p = brState.players.get(id);
    if (p) { p.alive = true; p.inMatch = true; p.hull = BR_MAX_HULL; p.kills = 0; p.deadNoted = false; }
  }
  brState.startedAlive = Math.max(1, brState.matchIds.length);
  // One palette color per player, by spawn order, so no two ships look alike.
  brState.matchIds.forEach((id, i) => {
    const p = brState.players.get(id);
    if (p) p.color = BR_COLORS[i % BR_COLORS.length];
    if (id === brState.clientId) brState.selfColor = BR_COLORS[i % BR_COLORS.length];
  });

  launcherScreen.classList.add('hidden');
  brBy('brCountdown').classList.remove('hidden');
  brBy('brCancelCountdownBtn').classList.toggle('hidden', !brIsHost());
  brBy('brResults').classList.add('hidden');
  brState.feed = [];
  brState.feedSig = '';
  if (brBy('brKillFeed')) brBy('brKillFeed').innerHTML = '';
  brRenderLobby();
  const tick = () => {
    const left = Math.ceil((brState.matchStartAt - Date.now()) / 1000);
    if (brState.status !== 'countdown') { clearInterval(timer); return; }
    if (left > 0) {
      brBy('brCountdownNum').textContent = String(left);
      brBy('brCountdownSub').textContent = 'LAST SHIP FLYING WINS';
    } else {
      clearInterval(timer);
      brState.timers = brState.timers.filter(id => id !== timer);
      brBy('brCountdown').classList.add('hidden');
      brBeginMatch();
    }
  };
  const timer = brStartTimer(tick, 100);
  tick();
}

function brBeginMatch() {
  if (brState.status !== 'countdown') return;
  brState.status = 'live';
  brState.eliminated = false;
  brBuildZonePlan(brState.matchId);
  brState.zone = brZoneNow();
  brState.bots.clear();
  brState.botBullets.length = 0;
  brBy('brCancelCountdownBtn').classList.add('hidden');
  if (brIsHost()) brBuildBots();
  const spawn = (brState.spawns || []).find(s => s.id === brState.clientId) || { x: 2500, y: 2500 };
  startBrRun(spawn);
  brRenderLobby();
}

// Back to the lobby before the match starts. The host sends this.
function brCancelCountdown(sendIt) {
  if (brState.status !== 'countdown') return;
  if (sendIt) brSend({ t: 'x', m: brState.matchId });
  brState.status = brAnyConnected() ? 'lobby' : 'offline';
  brState.matchId = '';
  brState.matchIds = [];
  brState.spawns = null;
  brState.bots.clear();
  brState.botBullets.length = 0;
  brBy('brCountdown').classList.add('hidden');
  brBy('brCancelCountdownBtn').classList.add('hidden');
  brBy('brResults').classList.add('hidden');
  launcherScreen.classList.remove('hidden');
  for (const p of brState.players.values()) {
    if (p.self) continue;
    p.inMatch = false; p.alive = false; p.hull = BR_MAX_HULL; p.kills = 0;
  }
  showToast('COUNTDOWN CANCELLED');
  if (brState.status === 'lobby') brAnnounceJoin();
  brRenderLobby();
}

function brOnCancelStart(msg) {
  if (brState.status !== 'countdown') return;
  if (msg.m && brState.matchId && msg.m !== brState.matchId) return;
  brCancelCountdown(false);
}

// ── Kill feed ─────────────────────────────
function brKillerName(id) {
  if (!id) return 'LINK LOST';
  if (id === 'zone') return 'ZONE';
  if (id === 'left') return 'LEFT';
  return brPlayerName(id) || 'UNKNOWN';
}

function brAddFeed(text, isSelf) {
  brState.feed.push({ text, isSelf: !!isSelf, until: Date.now() + 5200 });
  while (brState.feed.length > 4) brState.feed.shift();
  brRenderFeed();
}

function brRenderFeed() {
  const box = brBy('brKillFeed');
  if (!box) return;
  const now = Date.now();
  const live = brState.feed.filter(f => f.until > now);
  brState.feed = live;
  const sig = live.map(f => (f.isSelf ? '1' : '0') + f.text).join('|');
  if (sig === brState.feedSig) return;
  brState.feedSig = sig;
  box.innerHTML = '';
  for (const f of live) {
    const row = document.createElement('div');
    row.className = 'br-feed-row' + (f.isSelf ? ' is-self' : '');
    const parts = f.text.split(' ✦ ');
    const who = document.createElement('b');
    who.textContent = parts[0];
    row.appendChild(who);
    row.appendChild(document.createTextNode(' ✦ ' + (parts[1] || '')));
    box.appendChild(row);
  }
}

// ── Bots (the host runs them, the others see them as remote ships) ──
function brBuildBots() {
  brState.bots.clear();
  for (const id of brState.matchIds) {
    const p = brState.players.get(id);
    if (!p || !p.bot) continue;
    const sp = (brState.spawns || []).find(s => s.id === id) || { x: 2500, y: 2500 };
    brState.bots.set(id, {
      id, x: Number(sp.x) || 2500, y: Number(sp.y) || 2500, vx: 0, vy: 0,
      angle: Math.atan2(2500 - (Number(sp.y) || 2500), 2500 - (Number(sp.x) || 2500)),
      hull: BR_MAX_HULL, cooldown: 0, alive: true, kills: 0, zoneTick: 0,
      armAt: Date.now() + 2500
    });
    p.x = Number(sp.x) || 2500;
    p.y = Number(sp.y) || 2500;
    p.tx = p.x; p.ty = p.y;
    p.angle = 0; p.ta = 0;
    p.alive = true; p.inMatch = true; p.hull = BR_MAX_HULL; p.kills = 0; p.deadNoted = false; p.lastSeen = Date.now();
  }
}

function brBotTarget(botId) {
  const bot = brState.bots.get(botId);
  if (!bot) return null;
  let best = null, bestD = Infinity;
  for (const p of brState.players.values()) {
    if (p.id === botId) continue;
    const alive = p.self ? (!brState.eliminated && brState.status === 'live') : p.alive;
    if (!alive) continue;
    const px = p.self ? ship.x : p.x, py = p.self ? ship.y : p.y;
    if (px == null) continue;
    const d = Math.hypot(px - bot.x, py - bot.y);
    if (d < bestD) { bestD = d; best = { x: px, y: py, id: p.id }; }
  }
  return best;
}

function brDamageBot(id, amount, by) {
  const bot = brState.bots.get(id);
  if (!bot || !bot.alive) return;
  const dmg = brClamp(Number(amount) || 0, 0, 30);
  if (dmg <= 0) return;
  bot.hull = Math.max(0, bot.hull - dmg);
  const p = brState.players.get(id);
  if (p) p.hull = bot.hull;
  if (bot.hull <= 0) brBotDown(bot, String(by || ''));
}

function brBotDown(bot, by) {
  if (!bot.alive) return;
  bot.alive = false;
  bot.hull = 0;
  const p = brState.players.get(bot.id);
  if (p) { p.alive = false; p.hull = 0; p.deadNoted = true; }
  brSend({ t: 'd', m: brState.matchId, id: bot.id, by: by || '' });
  const killerBot = brState.bots.get(by);
  if (killerBot) killerBot.kills++;
  brAddFeed(brKillerName(by) + ' ✦ ' + (p ? p.name : bot.id), by === brState.clientId);
  brUpdateHud(true);
  brCheckEnd();
}

function brOnBotStates(msg) {
  if (!brActive || brState.status !== 'live') return;
  if (msg.m && msg.m !== brState.matchId) return;
  if (!Array.isArray(msg.b)) return;
  if (brIsHost() && brState.bots.size) return; // the host already has the truth
  for (const b of msg.b) {
    if (!b || typeof b.id !== 'string') continue;
    let p = brState.players.get(b.id);
    if (!p) {
      p = { id: b.id, name: brCleanName('BOT'), joinAt: Date.now(), self: false, bot: true, kills: 0, inMatch: true };
      brState.players.set(b.id, p);
    }
    p.bot = true;
    const nx = Number(b.x) || 0, ny = Number(b.y) || 0;
    if (p.x == null || Math.hypot(nx - p.x, ny - p.y) > 600) { p.x = nx; p.y = ny; }
    p.tx = nx; p.ty = ny;
    p.ta = Number(b.a) || 0;
    p.hull = brClamp(Number(b.h) || 0, 0, BR_MAX_HULL);
    p.kills = Math.max(0, Number(b.k) || 0);
    p.alive = true; p.inMatch = true; p.weak = false;
    p.lastSeen = Date.now();
  }
}

function brUpdateBots() {
  if (!brIsHost() || brState.status !== 'live') return;
  if (!brState.bots.size) brBuildBots();
  const z = brState.zone;
  const homeX = WORLD_W / 2, homeY = WORLD_H / 2;
  for (const bot of brState.bots.values()) {
    if (!bot.alive) continue;
    const near = brBotTarget(bot.id);
    let tx = near ? near.x : homeX, ty = near ? near.y : homeY;
    const outside = !!(z && Math.hypot(bot.x - z.cx, bot.y - z.cy) > z.r * 0.8);
    if (outside && z) { tx = z.cx; ty = z.cy; }
    const dx = tx - bot.x, dy = ty - bot.y;
    const dist = Math.hypot(dx, dy) || 1;
    const want = Math.atan2(dy, dx);
    let da = want - bot.angle;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    bot.angle += brClamp(da, -0.065, 0.065);
    let push = 0;
    if (outside) push = 1;
    else if (dist > 380) push = 1;
    else if (dist < 250) push = -0.7;
    if (push > 0) { bot.vx += Math.cos(bot.angle) * 0.15; bot.vy += Math.sin(bot.angle) * 0.15; }
    else if (push < 0) { bot.vx -= Math.cos(bot.angle) * 0.09; bot.vy -= Math.sin(bot.angle) * 0.09; }
    bot.vx *= 0.985; bot.vy *= 0.985;
    const sp = Math.hypot(bot.vx, bot.vy);
    const cap = BR_SPEED_CAP * 0.9;
    if (sp > cap) { bot.vx = (bot.vx / sp) * cap; bot.vy = (bot.vy / sp) * cap; }
    bot.x = brClamp(bot.x + bot.vx, 40, WORLD_W - 40);
    bot.y = brClamp(bot.y + bot.vy, 40, WORLD_H - 40);
    if (bot.cooldown > 0) bot.cooldown--;
    if (near && !outside && bot.cooldown <= 0 && Math.abs(da) < 0.12 && dist < 800 && Date.now() > bot.armAt) {
      bot.cooldown = BR_FIRE_COOLDOWN + 16;
      // A little aim error keeps the bots beatable.
      const aim = bot.angle + (Math.random() - 0.5) * 0.09;
      const bx = bot.x + Math.cos(aim) * 20;
      const by = bot.y + Math.sin(aim) * 20;
      const bvx = bot.vx + Math.cos(aim) * 15;
      const bvy = bot.vy + Math.sin(aim) * 15;
      brState.botBullets.push({ x: bx, y: by, vx: bvx, vy: bvy, life: 75, owner: bot.id });
      brSend({ t: 'b', m: brState.matchId, id: bot.id, x: Math.round(bx), y: Math.round(by), vx: Math.round(bvx * 10) / 10, vy: Math.round(bvy * 10) / 10, d: BR_DAMAGE });
    }
    if (z && Math.hypot(bot.x - z.cx, bot.y - z.cy) > z.r) {
      bot.zoneTick++;
      if (bot.zoneTick >= 30) {
        bot.zoneTick = 0;
        bot.hull = Math.max(0, bot.hull - z.dmg * 0.5);
        if (bot.hull <= 0) brBotDown(bot, 'zone');
      }
    } else bot.zoneTick = 0;

    const p = brState.players.get(bot.id);
    if (p) {
      p.x = bot.x; p.y = bot.y; p.tx = bot.x; p.ty = bot.y;
      p.angle = bot.angle; p.ta = bot.angle;
      p.hull = bot.hull; p.alive = bot.alive; p.kills = bot.kills;
      p.lastSeen = Date.now();
    }
  }

  // Bot rounds hit the host's ship and the other bots.
  for (let i = brState.botBullets.length - 1; i >= 0; i--) {
    const b = brState.botBullets[i];
    b.x += b.vx; b.y += b.vy; b.life--;
    if (b.life <= 0 || b.x < 0 || b.x > WORLD_W || b.y < 0 || b.y > WORLD_H) { brState.botBullets.splice(i, 1); continue; }
    if (!brState.eliminated && Math.hypot(b.x - ship.x, b.y - ship.y) < ship.radius + 12) {
      brState.botBullets.splice(i, 1);
      brApplyDamage(BR_DAMAGE, b.owner);
      continue;
    }
    let hit = null;
    for (const other of brState.bots.values()) {
      if (!other.alive || other.id === b.owner) continue;
      if (Math.hypot(b.x - other.x, b.y - other.y) < 27) { hit = other; break; }
    }
    if (hit) {
      brState.botBullets.splice(i, 1);
      brDamageBot(hit.id, BR_DAMAGE, b.owner);
    }
  }

  const now = performance.now();
  if (now - (brState.botSentAt || 0) > 110) {
    brState.botSentAt = now;
    const list = [];
    for (const bot of brState.bots.values()) {
      if (!bot.alive) continue;
      list.push({
        id: bot.id, x: Math.round(bot.x), y: Math.round(bot.y),
        a: Math.round(bot.angle * 100) / 100, h: Math.round(bot.hull), k: bot.kills
      });
    }
    if (list.length) brSend({ t: 'bs', m: brState.matchId, b: list }, true);
  }
}

// ── Zone map ──────────────────────────────
function brDrawMinimap() {
  const cv = brBy('brMinimap');
  if (!cv || !cv.getContext) return;
  const g = cv.getContext('2d');
  const S = cv.width;
  const k = S / WORLD_W;
  g.clearRect(0, 0, S, S);
  g.fillStyle = 'rgba(5,5,12,0.72)';
  g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(0,255,255,0.22)';
  g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, S - 1, S - 1);
  const z = brState.zone;
  if (z) {
    g.save();
    g.beginPath();
    g.rect(0, 0, S, S);
    g.arc(z.cx * k, z.cy * k, z.r * k, 0, Math.PI * 2, true);
    g.fillStyle = 'rgba(120,0,60,0.35)';
    g.fill('evenodd');
    g.restore();
    g.beginPath();
    g.arc(z.cx * k, z.cy * k, z.r * k, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(255,60,120,0.9)';
    g.lineWidth = 1.5;
    g.stroke();
  }
  for (const p of brState.players.values()) {
    const alive = p.self ? !brState.eliminated : p.alive;
    if (!alive) continue;
    const px = p.self ? ship.x : p.x, py = p.self ? ship.y : p.y;
    if (px == null) continue;
    g.beginPath();
    g.arc(px * k, py * k, p.self ? 2.8 : 2, 0, Math.PI * 2);
    g.fillStyle = p.self ? '#ffffff' : (p.color || brColorFor(p.id));
    g.fill();
  }
}

// ── Match start ───────────────────────────
function startBrRun(spawn) {
  brActive = true;
  brHull = BR_MAX_HULL;
  brState.eliminated = false;
  brState.zoneTick = 0;
  brState.lastSent = 0;
  brState.spectateId = '';
  ship.dead = false;
  coopMode = false;
  ship2Active = false;
  isPaused = false;
  isChoosingUpgrade = false;
  pauseModal.classList.add('hidden');
  upgradeModal.classList.add('hidden');
  quitSummaryModal.classList.add('hidden');
  brBy('brResults').classList.add('hidden');
  brBy('brExitModal').classList.add('hidden');

  WORLD_W = WORLD_SIZE; WORLD_H = WORLD_SIZE;
  generatePlanets(brState.matchId || 'solo');

  applyShipConfig('apex');
  ship.thrust = gameSettings.thrust;
  ship.rotSpeed = gameSettings.rotSpeed;
  ship.damage = BR_DAMAGE;
  ship.bulletCount = 1;
  ship.shotSpread = 0;
  ship.cooldownMax = BR_FIRE_COOLDOWN;
  ship.cooldown = 0;
  ship.lives = 1;
  ship.radius = 15;
  ship.color = brState.selfColor || brColorFor(brState.clientId);
  ship.downTimer = 0;
  ship.invulnTimer = 0;
  ship.hitRing = 0;
  ship.shieldRing = 0;
  ship.weaponLabel = 'PULSE CANNON';
  hudWeapon.textContent = 'PULSE CANNON';
  currentLives = 1;

  ship.x = brClamp(Number(spawn.x) || 2500, 40, WORLD_W - 40);
  ship.y = brClamp(Number(spawn.y) || 2500, 40, WORLD_H - 40);
  ship.vx = 0; ship.vy = 0;
  ship.angle = Math.atan2(WORLD_H / 2 - ship.y, WORLD_W / 2 - ship.x);
  for (const p of planets) {
    const dx = ship.x - p.x, dy = ship.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (d < p.radius + ship.radius + 30) {
      ship.x = p.x + (dx / d) * (p.radius + ship.radius + 30);
      ship.y = p.y + (dy / d) * (p.radius + ship.radius + 30);
    }
  }
  for (const k in keys) delete keys[k];

  enemies.length = 0; enemyBullets.length = 0; enemyMines.length = 0;
  bullets.length = 0; particles.length = 0; turretBullets.length = 0;
  turrets = []; decoys = []; gravityWells = []; scrapPickups = []; eliteDrops = [];
  mapPickups.length = 0;
  trail = []; trail2 = [];
  score = 0; waveNumber = 1; waveState = 'idle'; waveSpawnQueue = [];
  runElapsedMs = 0; runFrameCount = 0;
  activeContracts = [];
  contractsHud.classList.add('hidden');
  powerupHud.classList.add('hidden');
  bossHud.classList.add('hidden');
  waveModifierEl.classList.add('hidden');
  launcherScreen.classList.add('hidden');
  gameHud.classList.remove('hidden');
  gameControlsUI.classList.remove('hidden');
  document.body.classList.add('br-mode');
  brBy('brHudExtra').classList.remove('hidden');
  brBy('brZoneWarning').classList.add('hidden');
  isPlaying = true;
  applyUiSettings();
  updateControlsOverlay();

  hudMode.textContent = 'BATTLE ROYALE';
  hudScoreLabel.textContent = 'KILLS';
  hudWave.parentElement.classList.add('br-hide');
  hudHostiles.parentElement.classList.add('br-hide');
  hudLives.parentElement.classList.add('br-hide');
  brUpdateHud(true);
  brSendState(true);
  if (!brState.zone) brBy('brZoneHud').textContent = 'SYNC';
}

// ── Local combat ──────────────────────────
function brFire(src) {
  if (!brActive || brState.status !== 'live' || brState.eliminated || !isPlaying) return;
  src = src || ship;
  if (src.cooldown > 0) return;
  src.cooldown = BR_FIRE_COOLDOWN;
  sfx.play('shoot');

  const speed = 15;
  const bx = src.x + Math.cos(src.angle) * 22;
  const by = src.y + Math.sin(src.angle) * 22;
  const bvx = src.vx + Math.cos(src.angle) * speed;
  const bvy = src.vy + Math.sin(src.angle) * speed;
  bullets.push({
    x: bx, y: by, vx: bvx, vy: bvy,
    life: 75, maxLife: 75, damage: BR_DAMAGE, owner: 'p1',
    brSimple: true, hitIds: new Set()
  });
  src.vx -= Math.cos(src.angle) * 0.4;
  src.vy -= Math.sin(src.angle) * 0.4;
  if (gameSettings.screenShakeEnabled) screenShake = Math.max(screenShake, 2);

  brSend({
    t: 'b', m: brState.matchId, id: brState.clientId,
    x: Math.round(bx), y: Math.round(by),
    vx: Math.round(bvx * 10) / 10, vy: Math.round(bvy * 10) / 10, d: BR_DAMAGE
  });
}

function brOnShot(msg) {
  if (!brActive || brState.status !== 'live') return;
  if (msg.m && msg.m !== brState.matchId) return;
  if (msg.id === brState.clientId) return;
  const x = Number(msg.x), y = Number(msg.y), vx = Number(msg.vx), vy = Number(msg.vy);
  if (!isFinite(x) || !isFinite(y) || !isFinite(vx) || !isFinite(vy)) return;
  const owner = brState.players.get(String(msg.id || ''));
  brState.remoteBullets.push({ x, y, vx, vy, life: 75, color: (owner && owner.color) || brColorFor(String(msg.id || '')) });
  if (brState.remoteBullets.length > 100) brState.remoteBullets.splice(0, brState.remoteBullets.length - 100);
}

function brOnHit(msg) {
  if (!brActive) return;
  if (msg.m && msg.m !== brState.matchId) return;
  if (msg.to === brState.clientId) { brApplyDamage(Number(msg.d), msg.f); return; }
  // The host owns the bots, so damage aimed at a bot lands here.
  if (brIsHost() && brState.bots.has(String(msg.to))) brDamageBot(String(msg.to), Number(msg.d), msg.f);
}

function brApplyDamage(amount, from) {
  if (!brActive || brState.eliminated || brState.status !== 'live') return;
  const dmg = brClamp(Number(amount) || 0, 0, 30);
  if (dmg <= 0) return;
  brHull = Math.max(0, brHull - dmg);
  ship.hitRing = 26;
  if (gameSettings.screenShakeEnabled) screenShake = Math.max(screenShake, 10);
  sfx.play('hit');
  if (brHull <= 0) brEliminate(from || '');
}

function brEliminate(by) {
  if (brState.eliminated) return;
  brState.eliminated = true;
  brHull = 0;
  ship.dead = true;
  spawnExplosion(ship.x, ship.y, ship.color);
  if (gameSettings.screenShakeEnabled) screenShake = 30;
  sfx.play('explode');
  for (const k in keys) delete keys[k];
  brSend({ t: 'd', m: brState.matchId, id: brState.clientId, by: by || '' });
  brAddFeed(brKillerName(by) + ' ✦ ' + brState.name + ' (YOU)', false);
  brState.spectateId = brNearestAlive();
  brBy('brZoneWarning').classList.add('hidden');
  showToast('ELIMINATED — SPECTATING');
  brUpdateHud(true);
}

function brNearestAlive() {
  let best = '', bestD = Infinity;
  for (const p of brState.players.values()) {
    if (p.self || !p.alive || p.x == null) continue;
    const d = Math.hypot(p.x - ship.x, p.y - ship.y);
    if (d < bestD) { bestD = d; best = p.id; }
  }
  return best;
}

// ── Remote state ──────────────────────────
function brOnState(msg) {
  if (!brActive || brState.status !== 'live') return;
  if (msg.m && msg.m !== brState.matchId) return;
  if (msg.id === brState.clientId) return;
  let p = brState.players.get(msg.id);
  if (!p) {
    p = {
      id: msg.id, name: brCleanName(msg.n || brPlayerName(msg.id)), joinAt: Date.now(), self: false,
      alive: true, inMatch: true, hull: BR_MAX_HULL, kills: 0, lastSeen: Date.now(),
      x: Number(msg.x) || 0, y: Number(msg.y) || 0, angle: Number(msg.a) || 0
    };
    brState.players.set(msg.id, p);
  }
  const nx = Number(msg.x) || 0, ny = Number(msg.y) || 0;
  if (p.x == null || Math.hypot(nx - p.x, ny - p.y) > 600) { p.x = nx; p.y = ny; }
  p.tx = nx; p.ty = ny;
  p.ta = Number(msg.a) || 0;
  p.hull = brClamp(Number(msg.h) || 0, 0, BR_MAX_HULL);
  p.kills = Math.max(0, Number(msg.k) || 0);
  if (typeof msg.al !== 'undefined') p.alive = !!msg.al;
  p.lastSeen = Date.now();
  p.weak = false;
  p.inMatch = true;
  if (!p.alive && !p.deadNoted) p.deadNoted = true;
}

function brOnDead(msg) {
  if (!brActive) return;
  if (msg.m && msg.m !== brState.matchId) return;
  const p = brState.players.get(msg.id);
  if (!p || p.self) return;
  if (!p.deadNoted) brAddFeed(brKillerName(msg.by || '') + ' ✦ ' + p.name, msg.by === brState.clientId);
  if (msg.by === brState.clientId && !p.deadNoted) {
    brState.selfKills++;
    showToast('TARGET DESTROYED');
  }
  p.deadNoted = true;
  p.weak = false;
  p.alive = false;
  p.hull = 0;
  brUpdateHud(true);
  brCheckEnd();
}

function brUpdateRemote(dt) {
  for (const p of brState.players.values()) {
    if (p.self || p.tx == null) continue;
    p.x += (p.tx - p.x) * 0.22;
    p.y += (p.ty - p.y) * 0.22;
    let da = (p.ta || 0) - (p.angle || 0);
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    p.angle = (p.angle || 0) + da * 0.3;
  }
  for (let i = brState.remoteBullets.length - 1; i >= 0; i--) {
    const b = brState.remoteBullets[i];
    b.x += b.vx; b.y += b.vy; b.life--;
    if (b.life <= 0 || b.x < 0 || b.x > WORLD_W || b.y < 0 || b.y > WORLD_H) brState.remoteBullets.splice(i, 1);
  }
}

function brSendState(force) {
  const now = performance.now();
  if (!force && now - brState.lastSent < BR_SEND_STATE_MS) return;
  brState.lastSent = now;
  brSend({
    t: 's', m: brState.matchId, id: brState.clientId, n: brState.name,
    x: Math.round(ship.x), y: Math.round(ship.y),
    a: Math.round(ship.angle * 100) / 100,
    h: Math.max(0, Math.round(brHull)),
    al: brState.eliminated ? 0 : 1,
    k: brState.selfKills
  }, true);
}

// ── Zone ──────────────────────────────────
// Every client builds the same plan from the match id, so the zone keeps
// moving and stops on its own even if the room host leaves.
function brBuildZonePlan(matchId) {
  const rnd = mulberry32(hashSeed('zone-' + matchId));
  let r = BR_ZONE_START_R, cx = 2500, cy = 2500;
  const plan = [];
  for (const ph of BR_ZONE_PHASES) {
    const nr = Math.round(BR_ZONE_START_R * ph.to);
    const a = rnd() * Math.PI * 2;
    const shift = Math.min(1400, (r - nr) * 0.85);
    const nx = brClamp(cx + Math.cos(a) * shift, 350, WORLD_W - 350);
    const ny = brClamp(cy + Math.sin(a) * shift, 350, WORLD_H - 350);
    plan.push({
      hold: ph.hold, shrink: ph.shrink, dmg: ph.dmg,
      fromR: r, toR: nr,
      fromX: cx, fromY: cy, toX: nx, toY: ny
    });
    r = nr; cx = nx; cy = ny;
  }
  brState.zonePlan = plan;
}

function brZoneNow() {
  const plan = brState.zonePlan;
  if (!plan) return null;
  const t = Math.max(0, (Date.now() - brState.matchStartAt) / 1000);
  let acc = 0;
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i];
    if (t < acc + p.hold) {
      return { cx: p.fromX, cy: p.fromY, r: p.fromR, ph: i + 1, end: Math.ceil(acc + p.hold - t), st: 0, dmg: p.dmg };
    }
    if (t < acc + p.hold + p.shrink) {
      const k = (t - acc - p.hold) / p.shrink;
      return {
        cx: p.fromX + (p.toX - p.fromX) * k,
        cy: p.fromY + (p.toY - p.fromY) * k,
        r: p.fromR + (p.toR - p.fromR) * k,
        ph: i + 1, end: Math.ceil(acc + p.hold + p.shrink - t), st: 1, dmg: p.dmg
      };
    }
    acc += p.hold + p.shrink;
  }
  const last = plan[plan.length - 1];
  return { cx: last.toX, cy: last.toY, r: last.toR, ph: plan.length, end: 0, st: 2, dmg: last.dmg };
}

// ── End of match ──────────────────────────
function brCheckEnd() {
  if (brState.status !== 'live') return;
  if (brState.startedAlive < 2) return;
  const elapsed = (Date.now() - brState.matchStartAt) / 1000;
  if (elapsed < 6) return;
  if (brAliveCount() <= 1 || elapsed > 300) brEndMatch();
}

function brEndMatch() {
  if (brState.status !== 'live') return;
  const ids = brState.matchIds.length ? brState.matchIds : [...brState.players.keys()];
  const board = ids.map(id => {
    const p = brState.players.get(id);
    const self = id === brState.clientId;
    const alive = self ? !brState.eliminated : !!(p && p.alive);
    return {
      id,
      n: self ? brState.name : (p ? p.name : 'UNKNOWN'),
      k: self ? brState.selfKills : (p ? p.kills : 0),
      al: alive ? 1 : 0,
      h: self ? brHull : (p ? p.hull : 0)
    };
  }).sort((a, b) => (b.al - a.al) || (b.k - a.k) || (b.h - a.h));
  const winner = board.find(b => b.al) || null;
  const endMsg = { t: 'e', m: brState.matchId, w: winner ? winner.id : '', bd: board, id: brState.clientId };
  if (winner && winner.id === brState.clientId) brSend(endMsg);
  brOnEnd(endMsg);
}

function brOnEnd(msg) {
  if (brState.status === 'ended') return;
  if (msg.m && brState.matchId && msg.m !== brState.matchId) return;
  brState.status = 'ended';
  brActive = false;
  isPlaying = false;
  brClearTimers();
  for (const k in keys) delete keys[k];
  brBy('brCountdown').classList.add('hidden');
  brBy('brCancelCountdownBtn').classList.add('hidden');
  brBy('brZoneWarning').classList.add('hidden');
  brWarnLink(false);
  document.body.classList.remove('br-mode');
  gameHud.classList.add('hidden');
  brBy('brHudExtra').classList.add('hidden');
  brBy('brExitModal').classList.add('hidden');

  const board = Array.isArray(msg.bd) ? msg.bd : [];
  const myIndex = board.findIndex(b => b.id === brState.clientId);
  const won = msg.w === brState.clientId;
  const winner = board.find(b => b.id === msg.w);

  brBy('brResultTitle').textContent = won ? 'VICTORY' : (brState.eliminated ? 'ELIMINATED' : 'MATCH OVER');
  brBy('brResultTitle').dataset.tone = won ? 'win' : 'loss';
  brBy('brResultSub').textContent = winner
    ? (won ? 'You are the last ship flying.' : winner.n + ' is the last ship flying.')
    : 'No ship survived the zone.';
  brBy('brResultStats').textContent = `PLACEMENT ${myIndex >= 0 ? '#' + (myIndex + 1) : '—'} OF ${board.length || '—'} · KILLS ${brState.selfKills} · HULL ${Math.round(brHull)}`;

  const list = brBy('brResultBoard');
  list.innerHTML = '';
  board.forEach((row, i) => {
    const el = document.createElement('div');
    el.className = 'br-result-row' + (row.id === brState.clientId ? ' is-self' : '') + (row.al ? ' is-alive' : '');
    const rank = document.createElement('span'); rank.className = 'br-result-rank'; rank.textContent = '#' + (i + 1);
    const name = document.createElement('span'); name.className = 'br-result-name'; name.textContent = row.n + (row.id === brState.clientId ? ' (YOU)' : '');
    const kills = document.createElement('span'); kills.className = 'br-result-kills'; kills.textContent = row.k + (row.k === 1 ? ' KILL' : ' KILLS');
    el.appendChild(rank); el.appendChild(name); el.appendChild(kills);
    list.appendChild(el);
  });

  brBy('brResults').classList.remove('hidden');
  brRenderLobby();
}

function brReturnToLobby() {
  brBy('brResults').classList.add('hidden');
  brBy('brCountdown').classList.add('hidden');
  brBy('brExitModal').classList.add('hidden');
  brBy('brZoneWarning').classList.add('hidden');
  brActive = false;
  isPlaying = false;
  isPaused = false;
  brState.eliminated = false;
  brState.remoteBullets.length = 0;
  brState.zone = null;
  brState.zonePlan = null;
  brState.matchId = '';
  brState.matchIds = [];
  brState.spawns = null;
  brState.selfKills = 0;
  brState.bots.clear();
  brState.botBullets.length = 0;
  brState.feed = [];
  brState.feedSig = '';
  if (brBy('brKillFeed')) brBy('brKillFeed').innerHTML = '';
  brBy('brCancelCountdownBtn') && brBy('brCancelCountdownBtn').classList.add('hidden');
  brState.status = brAnyConnected() ? 'lobby' : 'offline';
  bullets.length = 0; particles.length = 0;
  document.body.classList.remove('br-mode');
  gameHud.classList.add('hidden');
  brBy('brHudExtra').classList.add('hidden');
  launcherScreen.classList.remove('hidden');
  for (const p of brState.players.values()) { if (!p.self) { p.inMatch = false; p.alive = false; p.hull = BR_MAX_HULL; p.kills = 0; } }
  if (brState.status === 'lobby') {
    brSend({ t: 'j', id: brState.clientId, n: brState.name, at: brState.players.get(brState.clientId).joinAt });
    brClearTimers();
    brStartTimer(() => {
      if (brState.status === 'lobby') brSend({ t: 'j', id: brState.clientId, n: brState.name, at: brState.players.get(brState.clientId).joinAt });
    }, 2000);
    brStartTimer(brPrunePlayers, 3000);
  }
  brRenderLobby();
}

function brLeaveMatch() {
  if (!brActive && brState.status !== 'live' && brState.status !== 'countdown') return;
  if (!brState.eliminated) brSend({ t: 'd', m: brState.matchId, id: brState.clientId, by: 'left' });
  brSend({ t: 'l', id: brState.clientId });
  brReturnToLobby();
}

// ── Per-frame update ──────────────────────
function updateBr() {
  runFrameCount++;
  runElapsedMs += FIXED_STEP_MS;
  if (ship.hitRing > 0) ship.hitRing--;
  if (ship.cooldown > 0) ship.cooldown--;

  if (!brState.eliminated && brState.status === 'live') {
    brLocalFlight();
    if (isActionDown('p1', 'fire')) brFire(ship);
    brZoneDamage();
  }
  // Rounds fired before death keep flying until they expire.
  if (brState.status === 'live') brLocalBullets();

  brUpdateRemote();
  if (brState.status === 'live') {
    if (brState.zonePlan) brState.zone = brZoneNow();
    brUpdateBots();
    brSendState(false);
    if (runFrameCount % 30 === 0) brCheckEnd();
  }
  if (runFrameCount % 4 === 0) brDrawMinimap();

  // Camera follows the ship, or the nearest survivor after elimination.
  let focus = ship;
  if (brState.eliminated) {
    const target = brState.players.get(brState.spectateId);
    if (target && target.alive) focus = target;
    else {
      const id = brNearestAlive();
      if (id) { brState.spectateId = id; focus = brState.players.get(id); }
    }
  }
  cam.x = brClamp(focus.x - viewW / 2, 0, Math.max(0, WORLD_W - viewW));
  cam.y = brClamp(focus.y - viewH / 2, 0, Math.max(0, WORLD_H - viewH));
  brUpdateHud(false);
}

function brLocalFlight() {
  if (isActionDown('p1', 'left')) ship.angle -= ship.rotSpeed;
  if (isActionDown('p1', 'right')) ship.angle += ship.rotSpeed;
  if (isActionDown('p1', 'up')) {
    ship.vx += Math.cos(ship.angle) * ship.thrust;
    ship.vy += Math.sin(ship.angle) * ship.thrust;
  }
  applyGravity(ship);
  ship.vx *= 0.997; ship.vy *= 0.997;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > BR_SPEED_CAP) {
    ship.vx = (ship.vx / speed) * BR_SPEED_CAP;
    ship.vy = (ship.vy / speed) * BR_SPEED_CAP;
  }
  ship.x += ship.vx; ship.y += ship.vy;
  curVel = Math.hypot(ship.vx, ship.vy);

  const bounce = 0.7;
  if (ship.x < ship.radius) { ship.x = ship.radius; ship.vx = Math.abs(ship.vx) * bounce; }
  else if (ship.x > WORLD_W - ship.radius) { ship.x = WORLD_W - ship.radius; ship.vx = -Math.abs(ship.vx) * bounce; }
  if (ship.y < ship.radius) { ship.y = ship.radius; ship.vy = Math.abs(ship.vy) * bounce; }
  else if (ship.y > WORLD_H - ship.radius) { ship.y = WORLD_H - ship.radius; ship.vy = -Math.abs(ship.vy) * bounce; }

  for (const p of planets) {
    const dx = ship.x - p.x, dy = ship.y - p.y, d = Math.hypot(dx, dy);
    if (d < p.radius + ship.radius && d > 0) {
      const nx = dx / d, ny = dy / d;
      ship.x = p.x + nx * (p.radius + ship.radius + 1);
      ship.y = p.y + ny * (p.radius + ship.radius + 1);
      const dot = ship.vx * nx + ship.vy * ny;
      ship.vx -= 2 * dot * nx * 0.55;
      ship.vy -= 2 * dot * ny * 0.55;
    }
  }
  trail.push({ x: ship.x, y: ship.y });
  if (trail.length > TRAIL_MAX) trail.shift();
}

function brLocalBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx; b.y += b.vy; b.life--;
    let gone = b.life <= 0 || b.x < 0 || b.x > WORLD_W || b.y < 0 || b.y > WORLD_H;
    if (!gone) {
      for (const p of planets) {
        if (Math.hypot(b.x - p.x, b.y - p.y) < p.radius) { gone = true; break; }
      }
    }
    if (!gone) {
      for (const p of brState.players.values()) {
        if (p.self || !p.alive || p.x == null) continue;
        if (Math.hypot(b.x - p.x, b.y - p.y) < ship.radius + 12) {
          bullets.splice(i, 1);
          spawnHitSpark(b.x, b.y, p.color || brColorFor(p.id));
          p.hull = Math.max(0, p.hull - BR_DAMAGE);
          brSend({ t: 'h', m: brState.matchId, to: p.id, f: brState.clientId, d: BR_DAMAGE });
          gone = true;
          break;
        }
      }
    }
    if (gone) bullets.splice(i, 1);
  }
}

function brZoneDamage() {
  const z = brState.zone;
  if (!z) return;
  const outside = Math.hypot(ship.x - z.cx, ship.y - z.cy) > z.r;
  brBy('brZoneWarning').classList.toggle('hidden', !outside);
  if (!outside) { brState.zoneTick = 0; return; }
  brState.zoneTick++;
  if (brState.zoneTick >= 30) {
    brState.zoneTick = 0;
    brHull = Math.max(0, brHull - z.dmg * 0.5);
    ship.hitRing = 10;
    if (brHull <= 0) brEliminate('zone');
  }
}

function brUpdateHud(force) {
  if (!brActive) return;
  const hullText = String(Math.max(0, Math.round(brHull)));
  if (force || brBy('brHullHud').textContent !== hullText) {
    brBy('brHullHud').textContent = hullText;
    brBy('brHullHud').style.color = brHull > 60 ? '#44ff99' : brHull > 30 ? '#ffcc00' : '#ff5555';
  }
  if (brBy('score').textContent !== String(brState.selfKills)) brBy('score').textContent = String(brState.selfKills);
  const aliveText = String(brAliveCount());
  if (force || brBy('brAliveHud').textContent !== aliveText) brBy('brAliveHud').textContent = aliveText;
  const z = brState.zone;
  let zoneText = 'SYNC';
  if (z) {
    if (z.st === 2) zoneText = 'FINAL';
    else zoneText = (z.st === 1 ? 'SHRINK ' : 'HOLD ') + Math.max(0, Math.ceil(z.end)) + 's';
  }
  if (force || brBy('brZoneHud').textContent !== zoneText) brBy('brZoneHud').textContent = zoneText;
  let best = 0;
  for (const c of brState.clients) if (c.connected && c.rtt > 0 && (!best || c.rtt < best)) best = c.rtt;
  brState.ping = best;
  const pingText = best ? best + ' ms' : '—';
  const pingEl = brBy('brPingHud');
  if (pingEl && (force || pingEl.textContent !== pingText)) {
    pingEl.textContent = pingText;
    pingEl.style.color = !best ? 'rgba(0,255,255,0.5)' : best < 120 ? '#44ff99' : best < 300 ? '#ffcc00' : '#ff5555';
  }
  const velText = curVel.toFixed(1);
  if (hudVel.textContent !== velText) hudVel.textContent = velText;
  hudPos.textContent = `${Math.floor(ship.x)} , ${Math.floor(ship.y)}`;
  if (brState.eliminated) brBy('brAliveHud').classList.add('is-out');
  else brBy('brAliveHud').classList.remove('is-out');
  if (runFrameCount % 20 === 0) brRenderFeed();
}

// ── Drawing hooks (called from render.js) ─
function drawBrZone(camObj, vw, vh) {
  const z = brState.zone;
  if (!z) return;
  const r = Math.max(1, z.r);
  ctx.save();
  ctx.beginPath();
  ctx.rect(camObj.x, camObj.y, vw, vh);
  ctx.arc(z.cx, z.cy, r, 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(120,0,60,0.22)';
  ctx.fill('evenodd');
  ctx.strokeStyle = 'rgba(255,60,120,0.8)';
  ctx.lineWidth = 3;
  ctx.shadowBlur = 18;
  ctx.shadowColor = '#ff3366';
  ctx.beginPath();
  ctx.arc(z.cx, z.cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBrShips(camObj, vw, vh) {
  // Remote rounds in flight. The owner resolves hits; these are for aiming and dodging.
  for (const b of brState.remoteBullets) {
    if (b.x < camObj.x - 40 || b.x > camObj.x + vw + 40 || b.y < camObj.y - 40 || b.y > camObj.y + vh + 40) continue;
    const a = Math.atan2(b.vy, b.vx);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(a);
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 3;
    ctx.shadowBlur = 10;
    ctx.shadowColor = b.color;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(4, 0);
    ctx.stroke();
    ctx.restore();
  }

  const font = 'bold 10px Courier New';
  for (const p of brState.players.values()) {
    if (p.self || !p.alive || p.x == null) continue;
    if (p.x < camObj.x - 80 || p.x > camObj.x + vw + 80 || p.y < camObj.y - 80 || p.y > camObj.y + vh + 80) continue;
    const color = p.color || brColorFor(p.id);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle || 0);
    ctx.strokeStyle = color + '66';
    ctx.lineWidth = 7;
    ctx.shadowBlur = 24;
    ctx.shadowColor = color;
    shipPath();
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.shadowBlur = 12;
    shipPath();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.shadowBlur = 6;
    ctx.shadowColor = color;
    ctx.fillText(p.name, p.x, p.y - 30);
    const ratio = brClamp((p.hull || 0) / BR_MAX_HULL, 0, 1);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(p.x - 20, p.y - 25, 40, 4);
    ctx.fillStyle = ratio > 0.5 ? '#44ff99' : ratio > 0.25 ? '#ffcc00' : '#ff5555';
    ctx.fillRect(p.x - 20, p.y - 25, 40 * ratio, 4);
    ctx.restore();
  }
}

// ── Setup at load ─────────────────────────
(function brInit() {
  brBuildSetup();
  brOnModeChange();
  const modeSel = brBy('gameModeSelect');
  if (modeSel) modeSel.addEventListener('change', brOnModeChange);
  if (brBy('brStatusLine')) brSetStatus('OFFLINE', 'normal');
  brRenderServers();

  // An invite link (?room=CODE) opens straight into the room.
  const linkRoom = brRoomFromUrl();
  if (linkRoom) {
    const sel = brBy('gameModeSelect');
    if (sel) sel.value = 'br';
    brOnModeChange();
    brBy('brRoomInput').value = linkRoom;
    setTimeout(() => {
      if (brState.status !== 'offline') return;
      brBy('brRoomInput').value = linkRoom;
      brJoinLobby();
    }, 350);
  }
})();

// Read-only snapshot for support and automated checks.
BR = {
  debugState() {
    return {
      status: brState.status,
      phase: brState.status,
      room: brState.room,
      hostId: brState.hostId,
      selfId: brState.clientId,
      alive: brAliveCount(),
      hull: brHull,
      kills: brState.selfKills,
      eliminated: brState.eliminated,
      zone: brState.zone ? { cx: Math.round(brState.zone.cx), cy: Math.round(brState.zone.cy), r: Math.round(brState.zone.r) } : null,
      servers: brState.clients.map(c => ({ key: c.key, up: !!c.connected, rtt: c.rtt || 0 })),
      ping: brState.ping,
      bots: brState.bots.size,
      feed: brState.feed.map(f => f.text),
      ready: [...brState.players.values()].filter(p => p.ready).map(p => p.id),
      msgs: brState.msgCount,
      msgTypes: Object.assign({}, brState.msgTypes),
      players: [...brState.players.values()].map(p => ({
        id: p.id, name: p.name, self: !!p.self, alive: !!p.alive, color: p.color || null,
        inMatch: !!p.inMatch, hull: Math.round(p.hull || 0),
        x: p.x == null ? null : Math.round(p.x), y: p.y == null ? null : Math.round(p.y)
      })),
      bullets: bullets.length,
      remoteBullets: brState.remoteBullets.length
    };
  },
  onModeChange() { brOnModeChange(); },
  requestLeave() { if (brActive) brBy('brExitModal').classList.remove('hidden'); },
  selected() { return !!(brBy('gameModeSelect') && brBy('gameModeSelect').value === 'br'); }
};
