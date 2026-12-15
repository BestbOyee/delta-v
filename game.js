// ══════════════════════════════════════════
//  GAME SETTINGS
// ══════════════════════════════════════════
let gameSettings = {
  thrust: 0.10,
  rotSpeed: 0.075,
  screenShakeEnabled: true,
  colorblindSafe: false,
  // Follow the system motion setting until the player picks a value.
  reducedFlash: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
  soundEnabled: true,
  soundVolume: 100,
  showFps: false,
  showRunTimer: false,
  showControlHints: true,
  pauseOnBlur: true,
  lastGameMode: 'solo',
  lastRunMode: 'standard'
};

function loadSettings() {
  const stored = localStorage.getItem('deltav_settings');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      gameSettings = Object.assign(gameSettings, parsed);
      // Older saves stored these. The world size and planet count are now fixed.
      delete gameSettings.mapSize;
      delete gameSettings.planetCount;
    } catch(e) { console.error('Settings load failed', e); }
  }
}

function saveSettings() {
  localStorage.setItem('deltav_settings', JSON.stringify(gameSettings));
  if (window.CLOUD) window.CLOUD.touch();
}

loadSettings();

function refreshSettingsUi() {
  document.getElementById('thrustSlider').value = gameSettings.thrust;
  document.getElementById('thrustValue').textContent = gameSettings.thrust.toFixed(2);
  document.getElementById('rotationSlider').value = gameSettings.rotSpeed;
  document.getElementById('rotationValue').textContent = gameSettings.rotSpeed.toFixed(3);
  document.getElementById('screenShakeToggle').checked = gameSettings.screenShakeEnabled;
  document.getElementById('colorblindToggle').checked = !!gameSettings.colorblindSafe;
  document.getElementById('reducedFlashToggle').checked = !!gameSettings.reducedFlash;
  document.getElementById('soundToggle').checked = gameSettings.soundEnabled !== false;
  document.getElementById('soundVolumeSlider').value = gameSettings.soundVolume;
  document.getElementById('soundVolumeValue').textContent = gameSettings.soundVolume;
  document.getElementById('fpsToggle').checked = !!gameSettings.showFps;
  document.getElementById('runTimerToggle').checked = !!gameSettings.showRunTimer;
  document.getElementById('controlHintsToggle').checked = gameSettings.showControlHints !== false;
  document.getElementById('pauseOnBlurToggle').checked = gameSettings.pauseOnBlur !== false;
}
refreshSettingsUi();

function applyAccessibilityClasses() {
  document.body.classList.toggle('cb-safe', !!gameSettings.colorblindSafe);
  document.body.classList.toggle('reduced-flash', !!gameSettings.reducedFlash);
}
applyAccessibilityClasses();

// Small generated sound effects (Web Audio, no files).
const sfx = (() => {
  let actx = null;
  let master = null;
  const last = {};
  const MIN_GAP = { shoot: 45, hit: 40, explode: 60, hurt: 120, pickup: 60, wave: 200, boss: 300, upgrade: 120, contract: 120, gameover: 400 };
  function volumeLevel() {
    return Math.max(0, Math.min(1, (gameSettings.soundVolume === undefined ? 100 : gameSettings.soundVolume) / 100));
  }
  function audioCtx() {
    if (!gameSettings.soundEnabled || volumeLevel() <= 0) return null;
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        actx = new AC();
        master = actx.createGain();
        master.gain.value = volumeLevel();
        master.connect(actx.destination);
      } catch (e) { actx = null; master = null; return null; }
    }
    if (master) master.gain.value = volumeLevel();
    if (actx.state === 'suspended') { try { actx.resume().catch(() => {}); } catch (e) {} }
    return actx;
  }
  function tone(freq, dur, type, vol, endFreq, delay) {
    const a = audioCtx();
    if (!a) return;
    try {
      const t0 = a.currentTime + (delay || 0);
      const o = a.createOscillator(), g = a.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t0);
      if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master || a.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) {}
  }
  function play(name) {
    if (!gameSettings.soundEnabled) return;
    const now = Date.now();
    if (now - (last[name] || 0) < (MIN_GAP[name] || 30)) return;
    last[name] = now;
    switch (name) {
      case 'shoot': tone(720, 0.06, 'square', 0.035, 280); break;
      case 'hit': tone(260, 0.05, 'triangle', 0.05, 140); break;
      case 'explode': tone(140, 0.22, 'sawtooth', 0.06, 40); break;
      case 'hurt': tone(110, 0.28, 'square', 0.07, 50); tone(180, 0.2, 'sawtooth', 0.04, 70, 0.05); break;
      case 'pickup': tone(660, 0.08, 'sine', 0.06, 990); break;
      case 'wave': tone(440, 0.12, 'triangle', 0.05, 660); tone(660, 0.16, 'triangle', 0.045, 880, 0.1); break;
      case 'boss': tone(90, 0.5, 'sawtooth', 0.08, 55); tone(70, 0.5, 'square', 0.05, 45, 0.25); break;
      case 'upgrade': tone(520, 0.1, 'triangle', 0.05, 780); tone(780, 0.14, 'triangle', 0.045, 1040, 0.09); break;
      case 'contract': tone(880, 0.1, 'sine', 0.05, 1320); tone(1320, 0.18, 'sine', 0.045, 1760, 0.09); break;
      case 'gameover': tone(300, 0.3, 'sawtooth', 0.06, 150); tone(150, 0.5, 'sawtooth', 0.055, 60, 0.25); break;
    }
  }
  function setVolume() { if (master) master.gain.value = volumeLevel(); }
  return { play, setVolume };
})();

document.getElementById('thrustSlider').addEventListener('input', (e) => {
  gameSettings.thrust = parseFloat(e.target.value);
  document.getElementById('thrustValue').textContent = gameSettings.thrust.toFixed(2);
  saveSettings();
});

document.getElementById('rotationSlider').addEventListener('input', (e) => {
  gameSettings.rotSpeed = parseFloat(e.target.value);
  document.getElementById('rotationValue').textContent = gameSettings.rotSpeed.toFixed(3);
  saveSettings();
});

document.getElementById('soundVolumeSlider').addEventListener('input', (e) => {
  gameSettings.soundVolume = parseInt(e.target.value);
  document.getElementById('soundVolumeValue').textContent = gameSettings.soundVolume;
  saveSettings();
  sfx.setVolume();
});

document.getElementById('fpsToggle').addEventListener('change', (e) => {
  gameSettings.showFps = e.target.checked;
  saveSettings();
  applyUiSettings();
});

document.getElementById('runTimerToggle').addEventListener('change', (e) => {
  gameSettings.showRunTimer = e.target.checked;
  saveSettings();
  applyUiSettings();
});

document.getElementById('controlHintsToggle').addEventListener('change', (e) => {
  gameSettings.showControlHints = e.target.checked;
  saveSettings();
  applyUiSettings();
});

document.getElementById('pauseOnBlurToggle').addEventListener('change', (e) => {
  gameSettings.pauseOnBlur = e.target.checked;
  saveSettings();
});

document.getElementById('screenShakeToggle').addEventListener('change', (e) => {
  gameSettings.screenShakeEnabled = e.target.checked;
  saveSettings();
});

document.getElementById('colorblindToggle').addEventListener('change', (e) => {
  gameSettings.colorblindSafe = e.target.checked;
  saveSettings();
  applyAccessibilityClasses();
});

document.getElementById('reducedFlashToggle').addEventListener('change', (e) => {
  gameSettings.reducedFlash = e.target.checked;
  saveSettings();
  applyAccessibilityClasses();
});

document.getElementById('soundToggle').addEventListener('change', (e) => {
  gameSettings.soundEnabled = e.target.checked;
  saveSettings();
});


// ══════════════════════════════════════════
//  CONTROL BINDINGS (rebindable per mode)
// ══════════════════════════════════════════
let controlBindings = {
  solo: { up: 'KeyW', left: 'KeyA', right: 'KeyD', fire: 'Space' },
  coop: {
    p1: { up: 'KeyW', left: 'KeyA', right: 'KeyD', fire: 'Space' },
    p2: { up: 'ArrowUp', left: 'ArrowLeft', right: 'ArrowRight', fire: 'Enter' }
  }
};

function loadBindings() {
  const stored = localStorage.getItem('deltav_bindings');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (parsed.solo) Object.assign(controlBindings.solo, parsed.solo);
      if (parsed.coop) {
        if (parsed.coop.p1) Object.assign(controlBindings.coop.p1, parsed.coop.p1);
        if (parsed.coop.p2) Object.assign(controlBindings.coop.p2, parsed.coop.p2);
      }
    } catch (e) { console.error('Bindings load failed', e); }
  }
}
function saveBindings() { localStorage.setItem('deltav_bindings', JSON.stringify(controlBindings)); if (window.CLOUD) window.CLOUD.touch(); }
loadBindings();

function getBindingScheme(player) {
  return coopMode ? controlBindings.coop[player] : controlBindings.solo;
}
// Filled in by the touch stick and fire button, below.
const touchInput = { turn: 0, thrust: 0, fire: 0, used: false };
let touchPadShown = false;

function isActionDown(player, action) {
  // Touch stick and fire button act as player 1 controls while the pad shows.
  if (player === 'p1' && touchPadShown && touchInput.used) {
    if (action === 'up') return touchInput.thrust > 0.15;
    if (action === 'left') return touchInput.turn < -0.2;
    if (action === 'right') return touchInput.turn > 0.2;
    if (action === 'fire') return touchInput.fire > 0.5;
  }
  const scheme = getBindingScheme(player);
  return !!keys[scheme[action]];
}

function keyLabel(code) {
  const map = { Space: 'SPACE', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'ENTER', ShiftRight: 'R-SHIFT', ShiftLeft: 'L-SHIFT', ControlRight: 'R-CTRL', ControlLeft: 'L-CTRL' };
  if (map[code]) return map[code];
  if (code && code.startsWith('Key')) return code.slice(3);
  if (code && code.startsWith('Digit')) return code.slice(5);
  return code || '—';
}

function getSchemeObj(schemeKey) {
  if (schemeKey === 'solo') return controlBindings.solo;
  if (schemeKey === 'coop.p1') return controlBindings.coop.p1;
  if (schemeKey === 'coop.p2') return controlBindings.coop.p2;
}

const CONTROL_ACTIONS = [['up', 'THRUST'], ['left', 'ROTATE LEFT'], ['right', 'ROTATE RIGHT'], ['fire', 'FIRE']];

function buildBindGroup(title, schemeKey, schemeObj, accent) {
  let html = `<div style="margin-bottom:16px;"><div style="font-size:11px;color:${accent};letter-spacing:0.15em;margin-bottom:8px;">${title}</div>`;
  CONTROL_ACTIONS.forEach(([act, label]) => {
    html += `<div class="setting-row" style="margin-bottom:8px;"><label style="flex:1;"><span class="setting-desc" style="color:rgba(0,255,255,0.7);font-size:10px;">${label}</span></label><button type="button" class="btn btn-sm bind-btn" data-scheme="${schemeKey}" data-action="${act}" style="width:120px;">${keyLabel(schemeObj[act])}</button></div>`;
  });
  html += `</div>`;
  return html;
}

function renderControlsConfig() {
  const mode = document.getElementById('gameModeSelect').value;
  const el = document.getElementById('controls-config');
  if (mode === 'coop') {
    el.innerHTML = buildBindGroup('PLAYER 1 (LEFT SCREEN)', 'coop.p1', controlBindings.coop.p1, '#00ffff') +
                    buildBindGroup('PLAYER 2 (RIGHT SCREEN)', 'coop.p2', controlBindings.coop.p2, '#ff00ff');
  } else {
    el.innerHTML = buildBindGroup('PILOT CONTROLS', 'solo', controlBindings.solo, '#00ffff');
  }
  el.querySelectorAll('.bind-btn').forEach(btn => btn.addEventListener('click', () => startRebind(btn)));
}

let rebindingBtn = null;
function startRebind(btn) {
  if (rebindingBtn) rebindingBtn.textContent = keyLabel(getSchemeObj(rebindingBtn.dataset.scheme)[rebindingBtn.dataset.action]);
  rebindingBtn = btn;
  btn.textContent = 'PRESS A KEY…';
}

document.getElementById('gameModeSelect').addEventListener('change', () => {
  renderControlsConfig();
  gameSettings.lastGameMode = document.getElementById('gameModeSelect').value;
  saveSettings();
});
renderControlsConfig();


function updateControlsOverlay() {
  const el = document.getElementById('controls');
  if (brActive) {
    const s = controlBindings.solo;
    el.innerHTML = `<span>${keyLabel(s.up)} &nbsp; THRUST</span><span>${keyLabel(s.left)} &nbsp; ROTATE LEFT</span>` +
      `<span>${keyLabel(s.right)} &nbsp; ROTATE RIGHT</span><span>${keyLabel(s.fire)} &nbsp; FIRE</span>` +
      `<span>ESC &nbsp; LEAVE MATCH</span>`;
  } else if (coopMode) {
    const p1 = controlBindings.coop.p1, p2 = controlBindings.coop.p2;
    el.innerHTML = `<span style="color:rgba(0,255,255,0.6);">P1 &nbsp; ${keyLabel(p1.up)} THRUST · ${keyLabel(p1.left)}/${keyLabel(p1.right)} TURN · ${keyLabel(p1.fire)} FIRE</span>` +
      `<span style="color:rgba(255,0,255,0.6);">P2 &nbsp; ${keyLabel(p2.up)} THRUST · ${keyLabel(p2.left)}/${keyLabel(p2.right)} TURN · ${keyLabel(p2.fire)} FIRE</span>` +
      `<span>1 / 2 / 3 &nbsp; USE POWERUP (SHARED)</span>` +
      `<span>ESC / P &nbsp; PAUSE</span>`;
  } else {
    const s = controlBindings.solo;
    el.innerHTML = `<span>${keyLabel(s.up)} &nbsp; THRUST</span><span>${keyLabel(s.left)} &nbsp; ROTATE LEFT</span>` +
      `<span>${keyLabel(s.right)} &nbsp; ROTATE RIGHT</span><span>${keyLabel(s.fire)} &nbsp; FIRE</span>` +
      `<span>1 / 2 / 3 &nbsp; USE POWERUP</span>` +
      `<span>ESC / P &nbsp; PAUSE</span>`;
  }
}



let codexFilter = 'Enemies';

function markCodex(id) {
  if (!userProfile.codexSeen.includes(id)) {
    userProfile.codexSeen.push(id);
    saveProfile();
  }
}

function codexUnlockedCount() {
  return CODEX_ENTRIES.filter(e => userProfile.codexSeen.includes(e.id)).length;
}

function renderLeaderboard() {
  const dailyEl = document.getElementById('leaderboard-daily');
  if (dailyEl) {
    const today = dayKey();
    const todayRuns = (userProfile.dailyRuns || []).filter(r => r.date === today);
    const hasToday = todayRuns.length > 0 || (userProfile.dailyBestDate === today && userProfile.dailyBestScore > 0);
    if (hasToday) {
      const best = userProfile.dailyBestDate === today
        ? userProfile.dailyBestScore
        : todayRuns.reduce((m, r) => Math.max(m, r.score), 0);
      const bestWave = userProfile.dailyBestDate === today
        ? userProfile.dailyBestWave
        : todayRuns.reduce((m, r) => Math.max(m, r.wave), 0);
      const last = todayRuns[0];
      dailyEl.innerHTML = `<div class="lb-daily-row"><span>TODAY · ${today}</span>` +
        `<span>BEST <b>${best.toLocaleString('en-US')}</b> · WAVE <b>${bestWave}</b>` +
        (last ? ` · LAST <b>${last.score.toLocaleString('en-US')}</b>` : '') + `</span></div>`;
    } else {
      dailyEl.innerHTML = `<div class="lb-daily-row"><span>TODAY · ${today}</span><span class="muted">NO DAILY RUN YET</span></div>`;
    }
  }

  const brEl = document.getElementById('leaderboard-bossrush');
  if (brEl) {
    brEl.innerHTML = ['dreadnought', 'sentinel'].map(kind => {
      const b = (userProfile.bossRushBest || {})[kind];
      const cfg = b && SHIP_CATALOG.find(s => s.id === b.ship);
      const value = b ? `${formatBossTime(b.timeMs)} · ${cfg ? cfg.name.replace(/^The /, '') : b.ship} · WAVE ${b.wave}` : '—';
      return `<div class="lb-boss-row"><span>${BOSS_KINDS[kind].name}</span><span>BEST <b>${value}</b></span></div>`;
    }).join('');
  }

  const el = document.getElementById('leaderboard-list');
  if (!el) return;
  if (!userProfile.leaderboard.length) {
    el.innerHTML = '<div class="lb-empty">NO RUNS RECORDED — FINISH A FLIGHT</div>';
    return;
  }
  el.innerHTML = '<div class="lb-header"><span>#</span><span>Score</span><span>Wave</span><span>Ship</span><span>Mode</span><span class="lb-date">Date</span></div>' +
    userProfile.leaderboard.map((e, i) =>
      `<div class="lb-row${i === 0 ? ' top' : ''}">` +
        `<span>${i + 1}</span>` +
        `<span class="lb-score">${e.score.toLocaleString('en-US')}</span>` +
        `<span>${e.wave}</span>` +
        `<span>${e.ship}</span>` +
        `<span>${e.mode}</span>` +
        `<span class="lb-date">${e.date}</span>` +
      `</div>`
    ).join('');
}

function renderArchive() {
  const el = document.getElementById('archive-list');
  if (!el) return;
  if (!userProfile.contractArchive || !userProfile.contractArchive.length) {
    el.innerHTML = '<div class="lb-empty">NO CONTRACTS COMPLETED YET</div>';
    return;
  }
  el.innerHTML = '<div class="archive-header"><span>Contract</span><span class="archive-mode">Mode</span><span class="archive-date">Date</span><span>Reward</span></div>' +
    userProfile.contractArchive.map(e =>
      `<div class="archive-row"><span>${e.label}</span><span class="archive-mode">${e.mode}</span>` +
      `<span class="archive-date">${e.date}</span><span class="archive-reward">+${e.reward} T</span></div>`
    ).join('');
}

function renderCodex() {
  document.getElementById('codex-found-count').textContent = codexUnlockedCount();
  document.getElementById('codex-total-count').textContent = CODEX_ENTRIES.length;
  const tabs = document.getElementById('codex-tabs');
  tabs.innerHTML = '';
  CODEX_CATEGORIES.forEach(cat => {
    const list = CODEX_ENTRIES.filter(e => e.cat === cat);
    const found = list.filter(e => userProfile.codexSeen.includes(e.id)).length;
    const b = document.createElement('button');
    b.className = 'codex-tab' + (codexFilter === cat ? ' active' : '');
    b.textContent = `${cat} ${found}/${list.length}`;
    b.addEventListener('click', () => { codexFilter = cat; renderCodex(); });
    tabs.appendChild(b);
  });
  const grid = document.getElementById('codex-grid');
  grid.innerHTML = '';
  CODEX_ENTRIES.filter(e => e.cat === codexFilter).forEach(entry => {
    const seen = userProfile.codexSeen.includes(entry.id);
    const card = document.createElement('div');
    card.className = 'codex-card' + (seen ? '' : ' locked');
    const icon = document.createElement('div'); icon.className = 'codex-icon'; icon.textContent = seen ? entry.icon : '❔';
    const name = document.createElement('div'); name.className = 'codex-name'; name.textContent = seen ? entry.name : '???';
    const desc = document.createElement('div'); desc.className = 'codex-desc'; desc.textContent = seen ? entry.desc : 'Not yet encountered.';
    card.appendChild(icon); card.appendChild(name); card.appendChild(desc);
    grid.appendChild(card);
  });
}






// ══════════════════════════════════════════
//  PROFILE / PERSISTENCE
// ══════════════════════════════════════════
let userProfile = {
  tokens: 0,
  ownedShips: ['apex'],
  equippedShip: 'apex',
  unlockedPowerups: [],
  ownedTrails: ['default'],
  equippedTrail: 'default',
  ownedHulls: ['default'],
  equippedHull: 'default',
  achCompleted: [],
  achClaimed: [],
  totalKills: 0,
  totalDeaths: 0,
  totalDistance: 0,
  totalRuns: 0,
  settingsChanged: {},
  apexKills: 0,
  bestScore: 0,
  bestWave: 0,
  dailyBestDate: '',
  dailyBestScore: 0,
  dailyBestWave: 0,
  shipModules: {},
  codexSeen: [],
  leaderboard: [],
  bossKills: 0,
  contractArchive: [],
  dailyRuns: [],
  bossRushBest: {},
};

function loadProfile() {
  const stored = localStorage.getItem('deltav_profile_v2');
  if (stored) {
    try { userProfile = Object.assign(userProfile, JSON.parse(stored)); } catch(e) {}
  }
  if (!userProfile.achCompleted) userProfile.achCompleted = [];
  if (!userProfile.achClaimed) userProfile.achClaimed = [];
  if (!userProfile.settingsChanged) userProfile.settingsChanged = {};
  if (typeof userProfile.totalKills !== 'number') userProfile.totalKills = 0;
  if (typeof userProfile.totalDeaths !== 'number') userProfile.totalDeaths = 0;
  if (typeof userProfile.totalDistance !== 'number') userProfile.totalDistance = 0;
  if (typeof userProfile.totalRuns !== 'number') userProfile.totalRuns = 0;
  if (typeof userProfile.apexKills !== 'number') userProfile.apexKills = 0;
  if (typeof userProfile.bestScore !== 'number') userProfile.bestScore = 0;
  if (typeof userProfile.bestWave !== 'number') userProfile.bestWave = 0;
  if (typeof userProfile.dailyBestDate !== 'string') userProfile.dailyBestDate = '';
  if (typeof userProfile.dailyBestScore !== 'number') userProfile.dailyBestScore = 0;
  if (typeof userProfile.dailyBestWave !== 'number') userProfile.dailyBestWave = 0;
  if (!userProfile.shipModules || typeof userProfile.shipModules !== 'object') userProfile.shipModules = {};
  if (!Array.isArray(userProfile.codexSeen)) userProfile.codexSeen = [];
  if (!Array.isArray(userProfile.leaderboard)) userProfile.leaderboard = [];
  if (typeof userProfile.bossKills !== 'number') userProfile.bossKills = 0;
  if (!Array.isArray(userProfile.contractArchive)) userProfile.contractArchive = [];
  if (!Array.isArray(userProfile.dailyRuns)) userProfile.dailyRuns = [];
  if (!userProfile.bossRushBest || typeof userProfile.bossRushBest !== 'object') userProfile.bossRushBest = {};
  checkShipUnlockGoals(true);
}

function saveProfile() {
  localStorage.setItem('deltav_profile_v2', JSON.stringify(userProfile));
  if (window.CLOUD) window.CLOUD.touch();
}

loadProfile();


// ══════════════════════════════════════════
//  CANVAS SETUP
// ══════════════════════════════════════════
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Logical view size in CSS pixels. The backing store is larger on high-res screens.
let viewW = window.innerWidth;
let viewH = window.innerHeight;

function resize() {
  // Draw at the real screen pixel density so lines and text stay sharp.
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  canvas.style.width = viewW + 'px';
  canvas.style.height = viewH + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();


// ══════════════════════════════════════════
//  WORLD & GAME STATE
// ══════════════════════════════════════════
const WORLD_SIZE = 5000;
const PLANET_COUNT = 40;
let WORLD_W = WORLD_SIZE;
let WORLD_H = WORLD_SIZE;
const BULLET_SPEED = 14;
const GRAVITY_CONSTANT = 8;
const FIXED_STEP_MS = 1000 / 60;
const MAX_FRAME_MS = 250;
const MAX_STEPS_PER_FRAME = 5;

let isPlaying = false;
let isPaused = false;
let isChoosingUpgrade = false;
let accumulator = 0;
let lastFrameTime = 0;
let score = 0;
let currentLives = 3;
let activeBulletLifeMult = 1.0;
let overchargeTimer = 0;
let stasisTimer = 0;
let shieldCharges = 0;
function hasShield() { return shieldCharges > 0; }
function grantShield() { shieldCharges = Math.max(shieldCharges, (coopMode && ship2Active) ? 2 : 1); }
function consumeShield() { if (shieldCharges <= 0) return false; shieldCharges--; return true; }
let reviveProgress = 0;
let screenShake = 0;
let multishotTimer = 0;
let magnetTimer = 0;
let trail = [];
let trail2 = [];
const TRAIL_MAX = 30;
const keys = {};
let coopMode = false;
let ship2Active = false;
const cam2 = { x: 0, y: 0 };
let puInventory = [null, null, null];
let curVel = 0;

// Show or hide HUD extras from the settings toggles.
function applyUiSettings() {
  const timerBlock = document.getElementById('timer-block');
  if (timerBlock) timerBlock.classList.toggle('hidden', !gameSettings.showRunTimer);
  const fpsBlock = document.getElementById('fps-block');
  if (fpsBlock) fpsBlock.classList.toggle('hidden', !gameSettings.showFps);
  const controlsEl = document.getElementById('controls');
  if (controlsEl) controlsEl.classList.toggle('hidden', !gameSettings.showControlHints || !isPlaying);
}
applyUiSettings();

// Run tracking
// Run modes
let runMode = 'standard';
let runRng = Math.random;
let dailyDate = '';

function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function() {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bossKindForWave(n) {
  if (runMode === 'bossrush') return n % 2 === 1 ? 'dreadnought' : 'sentinel';
  return Math.floor(n / 5) % 2 === 1 ? 'dreadnought' : 'sentinel';
}

function runModeInfo() { return RUN_MODES[runMode] || RUN_MODES.standard; }

let activeContracts = [];
let waveDamageStart = 0;

function initContracts() {
  const pool = CONTRACT_POOL.filter(c => c.modes.includes(runMode));
  activeContracts = shuffleArray([...pool], runRng).slice(0, 3).map(def => {
    const target = (def.id === 'kills' && runMode === 'endless') ? Math.round(def.target * 1.5) : def.target;
    return { id: def.id, event: def.event, target, reward: def.reward, progress: 0, done: false, label: def.text(target) };
  });
  renderContracts();
  contractsHud.classList.remove('hidden');
}

function renderContracts() {
  contractsListEl.innerHTML = activeContracts.map(c =>
    `<div class="contract-row${c.done ? ' done' : ''}">` +
      `<span class="contract-name">${c.label}</span>` +
      `<span class="contract-progress">${c.done ? '★' : `${Math.floor(c.progress)}/${c.target}`}</span>` +
    `</div>`
  ).join('');
}

function completeContract(c) {
  if (c.done) return;
  c.done = true;
  c.progress = c.target;
  userProfile.tokens += c.reward;
  if (!Array.isArray(userProfile.contractArchive)) userProfile.contractArchive = [];
  userProfile.contractArchive.unshift({ label: c.label, reward: c.reward, mode: runModeInfo().name, date: dayKey() });
  if (userProfile.contractArchive.length > 40) userProfile.contractArchive.length = 40;
  saveProfile();
  sfx.play('contract');
  showToast(`CONTRACT COMPLETE — +${c.reward} TOKENS`);
}

function contractEvent(type) {
  let changed = false;
  for (const c of activeContracts) {
    if (c.done || c.event !== type) continue;
    c.progress = Math.min(c.target, c.progress + 1);
    if (c.progress >= c.target) completeContract(c);
    changed = true;
  }
  if (changed) renderContracts();
}

function contractProgress(type, value) {
  let changed = false;
  for (const c of activeContracts) {
    if (c.done || c.event !== type) continue;
    const next = Math.min(c.target, value);
    if (next !== c.progress) { c.progress = next; changed = true; }
    if (c.progress >= c.target) { completeContract(c); changed = true; }
  }
  if (changed) renderContracts();
}

function applyRunModeFromLauncher() {
  runMode = document.getElementById('runModeSelect').value;
  if (!RUN_MODES[runMode]) runMode = 'standard';
  if (runMode === 'daily') {
    dailyDate = dayKey();
    runRng = mulberry32(hashSeed(`deltav-${dailyDate}`));
  } else {
    runRng = Math.random;
  }
}

let runKills = 0, runShotsFired = 0, runShotsHit = 0, runElapsedMs = 0, runFrameCount = 0;
let bossWaveStartMs = 0;
let runKillsByType = createEmptyKillBreakdown();
function createEmptyKillBreakdown() { return { chaser: 0, lancer: 0, splitter: 0, shard: 0, miner: 0, mender: 0, boss: 0 }; }
let runDamageTaken = 0, runPowerupsUsed = 0, runShipId = 'apex', sessionRuns = 0;
let recentKillTimes = [], consecutiveHitsNoMiss = 0, killsWithoutDamage = 0;
let runMineKills = 0, runCorvetteShots = 0, corvetteFireStartTime = 0, lastCorvetteFireFrame = -999;
let vectorHighSpeedFrames = 0, breacherKills = 0, breacherRecentKillTimes = [];
let maxVelocityThisRun = 0, cornersVisited, brakeCheckStartFrame = -1;
let nearPlanetPasses = 0, nearPlanetCooldown = 0;
let lastLifeStartFrame = -1, wallBounceAt1Life = false, wallBounceFrame = -1;
let noInputFrames = 0, shieldAbsorbsThisRun = 0, stasisEnemiesCaught = 0;
let prevPosX = 0, prevPosY = 0;

// Wave director
let waveNumber = 1;
let waveState = 'idle'; // idle | active | cleared
let waveSpawnQueue = [];
let waveSpawnTimer = 0;
let waveClearTimer = 0;
const MAX_ENEMIES = 24;
const ENEMY_SEPARATION_DIST = 80;
const WAVE_CLEAR_DELAY = 90;
let nextEnemyId = 1;
const enemyBullets = [];
const enemyMines = [];
const MAX_ENEMY_MINES = 10;

// Temporary per-run upgrade modifiers
function createDefaultUpgrades() {
  return {
    cooldownMult: 1,
    damageBonus: 0,
    extraBullets: 0,
    thrustMult: 1,
    rotMult: 1,
    bulletLifeMult: 1,
    pickupRadiusMult: 1,
    scoreMult: 1,
  };
}
let runUpgrades = createDefaultUpgrades();

// New ship tracking
let wardenRegenTimer = 0;
let leechKillCount = 0;
let scrapPickups = [];  // Vulture scrap
let eliteDrops = [];    // Guaranteed elite reward caches
let scrapCollected = 0;
let turrets = [];       // Architect turrets
let turretBullets = [];  // Bullets fired by turrets
let decoys = [];         // Mirage decoys
let decoyInternalCooldown = 0;
let gravityWells = [];   // Orbit gravity wells
let architectRecentKills = []; // for fortified_position ach
let gravityWellEnemiesCaught = 0; // for singularity_trap ach


// ══════════════════════════════════════════
//  SHIP RUNTIME STATE
// ══════════════════════════════════════════
const ship = {
  x: 2500, y: 2500,
  vx: 0, vy: 0,
  angle: -Math.PI / 2,
  thrust: gameSettings.thrust,
  rotSpeed: gameSettings.rotSpeed,
  radius: 15,
  cooldown: 0, cooldownMax: 90,
  recoilBase: 0.9, recoilScale: 0.45,
  bulletLife: 90, bulletCount: 1, shotSpread: 0, damage: 1,
  lives: 3, color: '#00aaff',
  weaponLabel: 'RAILGUN', unique: null,
  detectionRange: 1000,
  downTimer: 0, invulnTimer: 0,
};

// Player 2 ship — only active in Co-Op Split-Screen mode. Mirrors ship's
// shape so shared physics/weapon helpers work on either one.
const ship2 = {
  x: 2500, y: 2500,
  vx: 0, vy: 0,
  angle: -Math.PI / 2,
  thrust: gameSettings.thrust,
  rotSpeed: gameSettings.rotSpeed,
  radius: 15,
  cooldown: 0, cooldownMax: 90,
  recoilBase: 0.9, recoilScale: 0.45,
  bulletLife: 90, bulletCount: 1, shotSpread: 0, damage: 1,
  lives: 3, color: '#ff66aa',
  weaponLabel: 'RAILGUN', unique: null,
  detectionRange: 1000,
  downTimer: 0, invulnTimer: 0,
};

function configureShip(target, shipId) {
  const cfg = SHIP_CATALOG.find(s => s.id === shipId);
  if (!cfg) return;
  target.cooldownMax = cfg.cooldownMax;
  target.recoilBase = cfg.recoilBase;
  target.recoilScale = cfg.recoilScale;
  target.bulletLife = cfg.bulletLife;
  target.bulletCount = cfg.bulletCount;
  target.shotSpread = cfg.shotSpread;
  target.damage = cfg.damage || 1;
  target.lives = cfg.lives;
  target.weaponLabel = cfg.weaponLabel;
  target.unique = cfg.unique;
  target.detectionRange = (cfg.id === 'infiltrator') ? 400 : 1000;
}

function applyShipConfig(shipId) {
  const cfg = SHIP_CATALOG.find(s => s.id === shipId);
  if (!cfg) return;
  configureShip(ship, shipId);
  ship.color = cfg.color;
  hudWeapon.textContent = cfg.weaponLabel;
  // Ship 2 flies the same loadout as Ship 1, in a contrasting color.
  configureShip(ship2, shipId);
}


// ══════════════════════════════════════════
//  ENEMIES
// ══════════════════════════════════════════
const enemies = [];
const ENEMY_SPEED_LIMIT = 4;

let waveModifier = WAVE_MODIFIERS[0];
let waveEliteCount = 0;
const MAX_ELITES_PER_WAVE = 2;

function shuffleArray(items, rng = Math.random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function findEnemySpawnPoint() {
  const margin = 140;
  for (let attempt = 0; attempt < 240; attempt++) {
    const ex = margin + runRng() * (WORLD_W - margin * 2);
    const ey = margin + runRng() * (WORLD_H - margin * 2);
    if (Math.hypot(ex - ship.x, ey - ship.y) < 700) continue;
    if (coopMode && ship2Active && Math.hypot(ex - ship2.x, ey - ship2.y) < 620) continue;
    if (isInsidePlanet(ex, ey, 60)) continue;
    let tooClose = false;
    for (const e of enemies) {
      if (Math.hypot(ex - e.x, ey - e.y) < ENEMY_SEPARATION_DIST * 2) { tooClose = true; break; }
    }
    if (tooClose) continue;
    return { x: ex, y: ey };
  }
  return {
    x: Math.max(margin, Math.min(WORLD_W - margin, ship.x + (runRng() < 0.5 ? -900 : 900))),
    y: Math.max(margin, Math.min(WORLD_H - margin, ship.y + (runRng() < 0.5 ? -900 : 900))),
  };
}

function spawnEnemy(type, spawnX, spawnY) {
  if (type !== 'boss' && enemies.length >= MAX_ENEMIES) return null;
  const spec = ENEMY_TYPES[type] || ENEMY_TYPES.chaser;
  const point = (spawnX === undefined) ? findEnemySpawnPoint() : { x: spawnX, y: spawnY };
  const isBoss = type === 'boss';
  const bossKind = isBoss ? bossKindForWave(waveNumber) : null;
  const bossSpec = bossKind ? BOSS_KINDS[bossKind] : null;
  const mod = waveModifier;
  const canBeElite = !isBoss && type !== 'shard' && waveNumber >= 3 && waveEliteCount < MAX_ELITES_PER_WAVE;
  const eliteChance = Math.min(0.22, 0.04 + waveNumber * 0.015) * (mod.id === 'eliteHunt' ? 2 : 1);
  const isElite = canBeElite && runRng() < Math.min(0.38, eliteChance);
  let hp = isBoss ? bossSpec.hpBase + waveNumber * 3 : spec.hp + mod.hpBonus;
  // Boss Rush replaces the whole wave, so bosses start with less health.
  if (isBoss && runMode === 'bossrush') hp = Math.max(10, Math.round(hp * 0.65));
  if (isElite) { hp = Math.ceil(hp * 2.5); waveEliteCount++; }

  const enemy = {
    id: nextEnemyId++,
    type,
    isBoss,
    bossKind,
    isElite,
    volatile: !isBoss && type !== 'shard' && mod.id === 'volatile',
    enraged: false,
    x: point.x,
    y: point.y,
    vx: 0,
    vy: 0,
    angle: runRng() * Math.PI * 2,
    radius: spec.radius * (isElite ? 1.15 : 1),
    hp,
    maxHp: hp,
    thrust: spec.thrust * mod.speedMult,
    drag: spec.drag,
    speedLimit: (isBoss ? bossSpec.speedLimit : (spec.speedLimit || ENEMY_SPEED_LIMIT)) * mod.speedMult,
    detectionRange: ship.detectionRange,
    color: isBoss ? bossSpec.color : spec.color,
    score: Math.round((isBoss ? bossSpec.score : spec.score) * mod.scoreMult * (isElite ? 3 : 1)),
    fireTimer: isBoss ? 90 : (type === 'lancer' ? 70 + runRng() * 50 : 0),
    aimTimer: 0,
    addTimer: isBoss ? 240 : 0,
    mineTimer: type === 'miner' ? 120 : 0,
    healTimer: type === 'mender' ? 90 : 0,
    healFlash: 0,
    healTargetId: null,
    burstToggle: false,
    spiralAngle: 0,
    strafeDir: runRng() < 0.5 ? -1 : 1,
    hitFlash: 0,
  };
  enemies.push(enemy);
  if (isBoss) markCodex(`boss:${bossKind}`); else markCodex(`enemy:${type}`);
  if (isElite) markCodex('enemy:elite');
  if (isBoss) showToast(`${bossSpec.name} INBOUND`);
  return enemy;
}

function spawnEnemyBullet(x, y, angle, speed, damage, color, radius) {
  const shotSpeed = speed * (waveModifier.id === 'overcharged' ? 1.3 : 1);
  enemyBullets.push({
    x, y,
    vx: Math.cos(angle) * shotSpeed,
    vy: Math.sin(angle) * shotSpeed,
    life: 240,
    radius,
    damage,
    color,
  });
}

function fireAimedEnemyShot(e, target, count, spread) {
  const base = Math.atan2(target.y - e.y, target.x - e.x);
  for (let i = 0; i < count; i++) {
    const angle = base + (i - (count - 1) / 2) * spread;
    spawnEnemyBullet(
      e.x + Math.cos(angle) * (e.radius + 6),
      e.y + Math.sin(angle) * (e.radius + 6),
      angle,
      e.isBoss ? (e.enraged ? 5.0 : 4.5) : 5.5,
      1,
      e.color,
      e.isBoss ? 7 : 5
    );
  }
}

function fireBossBurst(e, target) {
  if (e.bossKind === 'sentinel') {
    const count = e.enraged ? 12 : 10;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + e.spiralAngle;
      spawnEnemyBullet(e.x + Math.cos(angle) * (e.radius + 8), e.y + Math.sin(angle) * (e.radius + 8), angle, e.enraged ? 4.4 : 3.6, 1, e.enraged ? '#ff66ff' : '#aa44ff', 6);
    }
    e.spiralAngle += Math.PI / count;
    return;
  }
  if (e.burstToggle) {
    const count = 14;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + e.angle;
      spawnEnemyBullet(e.x + Math.cos(angle) * (e.radius + 8), e.y + Math.sin(angle) * (e.radius + 8), angle, e.enraged ? 5.0 : 4.2, 1, e.enraged ? '#ff8800' : '#ff3366', 7);
    }
  } else {
    fireAimedEnemyShot(e, target, 3, 0.16);
  }
  e.burstToggle = !e.burstToggle;
}

function spawnSplitterShards(e) {
  const offsets = [-1, 1];
  for (const side of offsets) {
    const sx = Math.max(20, Math.min(WORLD_W - 20, e.x + side * (e.radius + 6)));
    const sy = Math.max(20, Math.min(WORLD_H - 20, e.y + side * (e.radius + 6)));
    if (enemies.length < MAX_ENEMIES + 6) spawnEnemy('shard', sx, sy);
  }
}


// ══════════════════════════════════════════
//  WAVE DIRECTOR
// ══════════════════════════════════════════
function buildWaveQueue(n) {
  const queue = [];
  if (runMode === 'bossrush') return queue;
  if (n % 5 === 0) {
    const adds = 2 + Math.floor(n / 5);
    for (let i = 0; i < adds; i++) queue.push(i % 3 === 0 ? 'lancer' : 'chaser');
    return shuffleArray(queue, runRng);
  }

  const chasers = 2 + Math.ceil(n * 1.4) + (waveModifier.id === 'swarm' ? 3 : 0) + (runMode === 'endless' ? 2 + Math.floor(n / 2) : 0);
  const lancers = n >= 2 ? Math.min(5, Math.floor(n / 2)) : 0;
  const splitters = n >= 3 ? Math.min(4, Math.floor(n / 3)) : 0;
  const miners = n >= 4 ? Math.min(2, Math.floor(n / 4)) : 0;
  const menders = n >= 6 ? Math.min(2, Math.floor(n / 6)) : 0;
  // Support enemies always fit; the 22-slot cap only trims the core wave.
  const supports = [];
  for (let i = 0; i < miners; i++) supports.push('miner');
  for (let i = 0; i < menders; i++) supports.push('mender');
  for (let i = 0; i < chasers; i++) queue.push('chaser');
  for (let i = 0; i < lancers; i++) queue.push('lancer');
  for (let i = 0; i < splitters; i++) queue.push('splitter');
  const core = shuffleArray(queue, runRng).slice(0, Math.max(0, 22 - supports.length));
  return shuffleArray(core.concat(supports), runRng);
}

function applyWaveModifier(n) {
  if (runMode === 'bossrush' || n < 3 || n % 5 === 0) {
    waveModifier = WAVE_MODIFIERS[0];
  } else {
    const pool = WAVE_MODIFIERS.filter(m => m.id !== 'none');
    waveModifier = runRng() < 0.25 ? WAVE_MODIFIERS[0] : pool[Math.floor(runRng() * pool.length)];
  }
  if (waveModifier.id !== 'none') markCodex(`modifier:${waveModifier.id}`);
  waveEliteCount = 0;
  renderWaveModifierHud();
}

function renderWaveModifierHud() {
  if (waveModifier.id === 'none') {
    waveModifierEl.classList.add('hidden');
    return;
  }
  waveModifierEl.classList.remove('hidden');
  waveModifierEl.style.borderColor = `${waveModifier.color}66`;
  waveModifierEl.style.boxShadow = `0 0 20px ${waveModifier.color}22`;
  waveModifierNameEl.textContent = waveModifier.name;
  waveModifierNameEl.style.color = waveModifier.color;
  waveModifierNameEl.style.textShadow = `0 0 12px ${waveModifier.color}`;
  waveModifierDescEl.textContent = waveModifier.desc;
}

function startWave(n) {
  waveNumber = n;
  waveDamageStart = runDamageTaken;
  applyWaveModifier(n);
  waveState = 'active';
  waveSpawnQueue = buildWaveQueue(n);
  waveSpawnTimer = 24;
  waveClearTimer = 0;
  enemyBullets.length = 0;
  enemyMines.length = 0;
  hudWave.textContent = n;

  if (runMode === 'bossrush' || n % 5 === 0) {
    bossWaveStartMs = runElapsedMs;
    spawnEnemy('boss');
    const bossName = BOSS_KINDS[bossKindForWave(n)].name;
    sfx.play('boss');
    showToast(`WAVE ${n} — ${bossName}`);
  } else {
    sfx.play('wave');
    const modLabel = waveModifier.id === 'none' ? '' : ` — ${waveModifier.name}`;
    showToast(`WAVE ${n}${modLabel} — ${waveSpawnQueue.length} HOSTILES`);
  }
}

function updateWaveDirector() {
  if (waveState === 'cleared') {
    waveClearTimer--;
    if (waveClearTimer <= 0) {
      // Endless mode only offers an upgrade every third wave.
      if (runMode === 'endless' && waveNumber % 3 !== 0) {
        showToast(`WAVE ${waveNumber + 1} INBOUND`);
        startWave(waveNumber + 1);
      } else {
        openUpgradeScreen();
      }
    }
    return;
  }
  if (waveState !== 'active') return;

  if (waveSpawnQueue.length > 0 && enemies.length < MAX_ENEMIES) {
    waveSpawnTimer--;
    if (waveSpawnTimer <= 0) {
      spawnEnemy(waveSpawnQueue.shift());
      const baseInterval = Math.max(30, 70 - waveNumber * 3);
      waveSpawnTimer = Math.max(18, Math.round(baseInterval * waveModifier.spawnMult));
    }
  }

  if (waveSpawnQueue.length === 0 && enemies.length === 0) {
    waveState = 'cleared';
    waveClearTimer = WAVE_CLEAR_DELAY;
    enemyBullets.length = 0;
    enemyMines.length = 0;
    if (runDamageTaken === waveDamageStart) contractEvent('flawlessWave');
    const bonus = Math.round(waveNumber * 25 * runUpgrades.scoreMult);
    score += bonus;
    showToast(`WAVE ${waveNumber} CLEARED — +${bonus} SCORE`);
  }
}


// ══════════════════════════════════════════
//  BETWEEN-WAVE UPGRADES
// ══════════════════════════════════════════

let coopPicker = 0;
let coopUpgradeNames = [];
let currentUpgradeChoices = [];

function openUpgradeScreen() {
  isChoosingUpgrade = true;
  accumulator = 0;
  for (const k in keys) delete keys[k];
  upgradeWaveLabel.textContent = waveNumber;
  coopPicker = (coopMode && ship2Active) ? 1 : 0;
  coopUpgradeNames = [];
  renderUpgradeChoices();
  upgradeModal.classList.remove('hidden');
}

function renderUpgradeChoices(excludeIds = []) {
  const pickerEl = document.getElementById('upgrade-picker');
  if (pickerEl) {
    pickerEl.classList.toggle('hidden', coopPicker === 0);
    if (coopPicker === 1) pickerEl.textContent = 'PLAYER 1 — CHOOSE AN UPGRADE · PLAYER 2 PICKS NEXT';
    else if (coopPicker === 2) pickerEl.textContent = 'PLAYER 2 — CHOOSE AN UPGRADE';
  }

  const pool = UPGRADE_CATALOG.filter(up => up.available() && !excludeIds.includes(up.id));
  const choices = shuffleArray([...pool]).slice(0, 3);
  currentUpgradeChoices = choices.map(up => up.id);
  upgradeChoices.innerHTML = choices.map((up, idx) => `
    <button class="upgrade-card" data-upgrade="${up.id}">
      <span class="upgrade-key">${idx + 1}</span>
      <span class="upgrade-icon">${up.icon}</span>
      <span class="upgrade-name">${up.name}</span>
      <span class="upgrade-desc">${up.desc}</span>
    </button>`).join('');

  upgradeChoices.querySelectorAll('[data-upgrade]').forEach(btn => {
    btn.addEventListener('click', () => chooseUpgrade(btn.dataset.upgrade));
  });
}

function chooseUpgrade(id) {
  const upgrade = UPGRADE_CATALOG.find(up => up.id === id);
  if (!upgrade || !isChoosingUpgrade) return;
  upgrade.apply();
  coopUpgradeNames.push(upgrade.name);

  // Co-op: player 1 picks, then player 2 picks a fresh set.
  if (coopPicker === 1) {
    coopPicker = 2;
    accumulator = 0;
    for (const k in keys) delete keys[k];
    renderUpgradeChoices([id]);
    return;
  }

  isChoosingUpgrade = false;
  coopPicker = 0;
  upgradeModal.classList.add('hidden');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  accumulator = 0;
  for (const k in keys) delete keys[k];
  sfx.play('upgrade');
  showToast(`${upgrade.icon} ${coopUpgradeNames.join(' + ').toUpperCase()} INSTALLED`);
  coopUpgradeNames = [];
  startWave(waveNumber + 1);
}


// ══════════════════════════════════════════
//  BULLETS & PARTICLES
// ══════════════════════════════════════════
const bullets = [];
const particles = [];

function spawnExplosion(x, y, color) {
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1 + Math.random() * 4;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 30 + Math.random() * 20, maxLife: 50, color });
  }
}

function spawnHitSpark(x, y, color) {
  sfx.play('hit');
  for (let i = 0; i < 5; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1 + Math.random() * 3;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 10 + Math.random() * 8, maxLife: 18, color: color || '#ffcc88' });
  }
}


// ══════════════════════════════════════════
//  MAP POWERUP DROPS
// ══════════════════════════════════════════
const mapPickups = [];
const MAX_MAP_PICKUPS = 5;

function isInsidePlanet(x, y, m) {
  for (const p of planets) if (Math.hypot(x - p.x, y - p.y) < p.radius + (m || 0)) return true;
  return false;
}

function spawnInitialPickups() {
  mapPickups.length = 0;
  const ul = POWERUP_CATALOG.filter(p => userProfile.unlockedPowerups.includes(p.id) && !p.comingSoon);
  if (!ul.length) return;
  let s = 0, a = 0;
  while (s < MAX_MAP_PICKUPS && a < 500) {
    a++;
    const x = 200 + Math.random() * (WORLD_W - 400);
    const y = 200 + Math.random() * (WORLD_H - 400);
    if (isInsidePlanet(x, y, 30)) continue;
    const c = ul[Math.floor(Math.random() * ul.length)];
    mapPickups.push({ x, y, id: c.id, icon: c.icon, pulse: Math.random() * Math.PI * 2 });
    s++;
  }
}


// ══════════════════════════════════════════
//  PLANETS
// ══════════════════════════════════════════
const planetColors = ['#ff3366', '#ffcc00', '#33ff99', '#9933ff', '#ff8800'];
let planets = [];

// A seed makes the planet layout identical for every player in a match.
function generatePlanets(seed) {
  const rnd = seed ? mulberry32(hashSeed(String(seed))) : Math.random;
  planets = [];
  for (let i = 0; i < PLANET_COUNT; i++) {
    let px, py, pr, ok = false, attempts = 0;
    while (!ok && attempts++ < 100) {
      px = rnd() * WORLD_W; py = rnd() * WORLD_H; pr = 15 + rnd() * 35;
      if (Math.hypot(px - WORLD_W / 2, py - WORLD_H / 2) < 400) continue;
      ok = planets.every(p => Math.hypot(px - p.x, py - p.y) >= pr + p.radius + 30);
    }
    if (ok) {
      const baseColor = planetColors[Math.floor(rnd() * planetColors.length)];
      const craters = [];
      for (let c = 0; c < Math.floor(rnd() * 5) + 2; c++) {
        craters.push({ angle: rnd() * Math.PI * 2, dist: rnd() * 0.7, size: 0.08 + rnd() * 0.18 });
      }
      planets.push({ x: px, y: py, radius: pr, color: baseColor, seed: rnd() * 10000, hasRings: rnd() < 0.15, ringAngle: rnd() * Math.PI, craters, mass: pr * pr * 0.5 });
    }
  }
}
generatePlanets();

const cam = { x: 0, y: 0 };


// ══════════════════════════════════════════
//  INPUT
// ══════════════════════════════════════════
window.addEventListener('keydown', e => {
  // Rebinding capture takes priority over gameplay input.
  if (rebindingBtn) {
    e.preventDefault();
    if (e.code !== 'Escape') {
      getSchemeObj(rebindingBtn.dataset.scheme)[rebindingBtn.dataset.action] = e.code;
      saveBindings();
      updateControlsOverlay();
    }
    rebindingBtn.textContent = keyLabel(getSchemeObj(rebindingBtn.dataset.scheme)[rebindingBtn.dataset.action]);
    rebindingBtn = null;
    return;
  }

  if (e.code === 'Escape' && !isPlaying && closeOpenMenu()) {
    e.preventDefault();
    return;
  }
  if (isPlaying && !isChoosingUpgrade && (e.code === 'Escape' || e.code === 'KeyP')) {
    e.preventDefault();
    // Online matches cannot pause. Escape asks before leaving.
    if (brActive) { if (e.code === 'Escape') BR.requestLeave(); return; }
    togglePause();
    return;
  }
  if (isChoosingUpgrade) {
    // Keys 1, 2, 3 pick upgrade cards. Co-op uses the same keys for both picks.
    if (/^(Digit|Numpad)[123]$/.test(e.code)) {
      e.preventDefault();
      const pickId = currentUpgradeChoices[Number(e.code.slice(-1)) - 1];
      if (pickId) chooseUpgrade(pickId);
    }
    return;
  }
  if (isPaused) return;

  keys[e.code] = true;
  if (isPlaying) {
    if (e.code === getBindingScheme('p1').fire) { if (brActive) brFire(ship); else fireBullet(ship, 'p1'); e.preventDefault(); }
    if (coopMode && e.code === getBindingScheme('p2').fire) { fireBullet(ship2, 'p2'); e.preventDefault(); }
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (isPlaying) {
    if (e.code === 'Digit1') usePowerupSlot(0);
    if (e.code === 'Digit2') usePowerupSlot(1);
    if (e.code === 'Digit3') usePowerupSlot(2);
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

// ══════════════════════════════════════════
//  TOUCH FLIGHT (phones and tablets)
// ══════════════════════════════════════════
const touchPadEl = document.getElementById('touchPad');
const touchStickEl = document.getElementById('touchStick');
const touchKnobEl = document.getElementById('touchKnob');
const touchFireEl = document.getElementById('touchFire');
const coarsePointer = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

function touchShowPad() {
  if (!touchPadEl) return;
  const want = coarsePointer && !!isPlaying;
  if (want === touchPadShown) return;
  touchPadShown = want;
  touchPadEl.classList.toggle('hidden', !want);
  document.body.classList.toggle('touch-on', want);
  if (!want) {
    touchInput.turn = 0; touchInput.thrust = 0; touchInput.fire = 0;
    if (touchKnobEl) touchKnobEl.style.transform = '';
    if (touchFireEl) touchFireEl.classList.remove('is-down');
  }
}

function touchStickMove(e) {
  const r = touchStickEl.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const max = Math.max(1, r.width / 2);
  let dx = (e.clientX - cx) / max, dy = (e.clientY - cy) / max;
  const len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }
  touchInput.turn = Math.abs(dx) > 0.22 ? dx : 0;
  touchInput.thrust = dy < -0.22 ? Math.min(1, -dy) : 0;
  touchInput.used = true;
  if (touchKnobEl) touchKnobEl.style.transform = `translate(${dx * (max - 26)}px, ${dy * (max - 26)}px)`;
}

if (touchStickEl) {
  let stickId = null;
  touchStickEl.addEventListener('pointerdown', e => {
    stickId = e.pointerId;
    touchStickEl.setPointerCapture(e.pointerId);
    touchStickMove(e);
    e.preventDefault();
  });
  touchStickEl.addEventListener('pointermove', e => {
    if (stickId !== e.pointerId) return;
    touchStickMove(e);
    e.preventDefault();
  });
  const stickEnd = e => {
    if (stickId !== e.pointerId) return;
    stickId = null;
    touchInput.turn = 0; touchInput.thrust = 0;
    if (touchKnobEl) touchKnobEl.style.transform = '';
  };
  touchStickEl.addEventListener('pointerup', stickEnd);
  touchStickEl.addEventListener('pointercancel', stickEnd);
}

if (touchFireEl) {
  let fireId = null;
  touchFireEl.addEventListener('pointerdown', e => {
    fireId = e.pointerId;
    touchFireEl.setPointerCapture(e.pointerId);
    touchInput.fire = 1; touchInput.used = true;
    touchFireEl.classList.add('is-down');
    e.preventDefault();
  });
  const fireEnd = e => {
    if (fireId !== e.pointerId) return;
    fireId = null;
    touchInput.fire = 0;
    touchFireEl.classList.remove('is-down');
  };
  touchFireEl.addEventListener('pointerup', fireEnd);
  touchFireEl.addEventListener('pointercancel', fireEnd);
  touchFireEl.addEventListener('pointerleave', fireEnd);
}
// Releasing focus mid-keypress must not leave thrust/fire stuck on.
// Also pause a live run so nothing hits the ship while the window is away.
window.addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  if (!brActive && gameSettings.pauseOnBlur !== false && isPlaying && !isPaused && !isChoosingUpgrade && !isBlockingUiOpen()) setPaused(true);
});

function usePowerupSlot(idx) {
  const puId = puInventory[idx];
  if (!puId) return;
  const pu = POWERUP_CATALOG.find(p => p.id === puId);
  if (!pu || pu.comingSoon) return;
  if (pu.id === 'stasis') { stasisEnemiesCaught = enemies.length; checkAch('time_lord'); }
  pu.applyFn(ship);
  puInventory[idx] = null;
  runPowerupsUsed++;
  updatePowerupHUD();
}

function updatePowerupHUD() {
  for (let i = 0; i < 3; i++) {
    const slot = document.getElementById(`puSlot${i}`);
    const icon = document.getElementById(`puIcon${i}`);
    const id = puInventory[i];
    if (id) {
      const pu = POWERUP_CATALOG.find(p => p.id === id);
      icon.textContent = pu ? pu.icon : '—';
      slot.classList.remove('empty-pu'); slot.classList.add('active-pu');
    } else {
      icon.textContent = '—';
      slot.classList.remove('active-pu'); slot.classList.add('empty-pu');
    }
  }
}

function pickupMapItem(puId) {
  for (let i = 0; i < 3; i++) {
    if (!puInventory[i]) {
      puInventory[i] = puId;
      markCodex(`powerup:${puId}`);
      updatePowerupHUD();
      sfx.play('pickup');
      const pu = POWERUP_CATALOG.find(p => p.id === puId);
      showToast(`${pu ? pu.icon : ''} ${pu ? pu.name.toUpperCase() : 'ITEM'} ACQUIRED — SLOT ${i + 1}`);
      return true;
    }
  }
  showToast('INVENTORY FULL');
  return false;
}


// ══════════════════════════════════════════
//  DOM REFS & BUTTON HANDLERS
// ══════════════════════════════════════════
const launcherScreen = document.getElementById('launcher-screen');
const settingsModal = document.getElementById('settings-modal');
const achievementsModal = document.getElementById('achievements-modal');
const codexModal = document.getElementById('codex-modal');
const leaderboardModal = document.getElementById('leaderboard-modal');
const archiveModal = document.getElementById('archive-modal');
const gameOverModal = document.getElementById('gameover-modal');
const rewardModal = document.getElementById('reward-modal');
const shopScreen = document.getElementById('shop-screen');
const tokenDisplay = document.getElementById('tokenDisplay');
const gameHud = document.getElementById('hud');
const gameControlsUI = document.getElementById('controls');
const powerupHud = document.getElementById('powerup-hud');
const hudScore = document.getElementById('score');
const hudLives = document.getElementById('lives');
const hudVel = document.getElementById('vel');
const hudPos = document.getElementById('pos');
const hudWeapon = document.getElementById('weaponLabel');
const hudWave = document.getElementById('wave');
const hudHostiles = document.getElementById('hostiles');
const pauseModal = document.getElementById('pause-modal');
const upgradeModal = document.getElementById('upgrade-modal');
const upgradeChoices = document.getElementById('upgrade-choices');
const upgradeWaveLabel = document.getElementById('upgrade-wave');
const bossHud = document.getElementById('boss-hud');
const bossBarFill = document.getElementById('boss-bar-fill');
const bossNameEl = document.getElementById('boss-name');
const waveModifierEl = document.getElementById('wave-modifier');
const waveModifierNameEl = document.getElementById('wave-modifier-name');
const waveModifierDescEl = document.getElementById('wave-modifier-desc');
const quitSummaryModal = document.getElementById('quit-summary-modal');
const recordBestWaveEl = document.getElementById('record-best-wave');
const recordBestScoreEl = document.getElementById('record-best-score');
const recordTotalKillsEl = document.getElementById('record-total-kills');
const recordDailyBestEl = document.getElementById('record-daily-best');
const hudMode = document.getElementById('hud-mode');
const hudTimer = document.getElementById('hud-timer');
const hudScoreLabel = document.getElementById('hud-score-label');
const hudFps = document.getElementById('hud-fps');
const contractsHud = document.getElementById('contracts-hud');
const contractsListEl = document.getElementById('contracts-list');
const runModeSelectEl = document.getElementById('runModeSelect');

document.getElementById('playBtn').addEventListener('click', startGame);
document.getElementById('settingsBtn').addEventListener('click', () => { hideToast(); settingsModal.classList.remove('hidden'); userProfile.settingsChanged._opened = true; saveProfile(); renderControlsConfig(); });
document.getElementById('closeSettingsBtn').addEventListener('click', () => settingsModal.classList.add('hidden'));
document.getElementById('achievementsBtn').addEventListener('click', () => { hideToast(); renderAchievements(); achievementsModal.classList.remove('hidden'); });
document.getElementById('closeAchievementsBtn').addEventListener('click', () => { achievementsModal.classList.add('hidden'); updateAchBadge(); });
document.getElementById('codexBtn').addEventListener('click', () => { hideToast(); renderCodex(); codexModal.classList.remove('hidden'); });
document.getElementById('closeCodexBtn').addEventListener('click', () => codexModal.classList.add('hidden'));
document.getElementById('leaderboardBtn').addEventListener('click', () => { hideToast(); renderLeaderboard(); leaderboardModal.classList.remove('hidden'); });
document.getElementById('closeLeaderboardBtn').addEventListener('click', () => leaderboardModal.classList.add('hidden'));
document.getElementById('archiveBtn').addEventListener('click', () => { hideToast(); renderArchive(); archiveModal.classList.remove('hidden'); });
document.getElementById('closeArchiveBtn').addEventListener('click', () => archiveModal.classList.add('hidden'));
document.getElementById('shopBtn').addEventListener('click', () => { hideToast(); openShop(); });
document.getElementById('closeShopBtn').addEventListener('click', closeShop);
document.getElementById('returnToMenuBtn').addEventListener('click', () => { gameOverModal.classList.add('hidden'); tokenDisplay.innerText = `+${score} TOKENS`; rewardModal.classList.remove('hidden'); });
document.getElementById('claimAndExitBtn').addEventListener('click', () => { userProfile.tokens += score; saveProfile(); rewardModal.classList.add('hidden'); launcherScreen.classList.remove('hidden'); checkAch('getting_started'); checkAch('tycoon'); checkAch('completionist'); updateAchBadge(); renderLauncherRecords(); });

document.getElementById('pauseResumeBtn').addEventListener('click', () => { document.activeElement.blur(); setPaused(false); });
document.getElementById('pauseRestartBtn').addEventListener('click', () => { document.activeElement.blur(); setPaused(false); startGame(); });
document.getElementById('pauseQuitBtn').addEventListener('click', () => { document.activeElement.blur(); showQuitSummary(); });
document.getElementById('quitSummaryReturnBtn').addEventListener('click', () => { document.activeElement.blur(); quitToLauncher(); });
document.getElementById('abandonRunBtn').addEventListener('click', () => { document.activeElement.blur(); quitToLauncher(); });

['thrustSlider', 'rotationSlider', 'screenShakeToggle', 'soundVolumeSlider', 'fpsToggle', 'runTimerToggle', 'controlHintsToggle', 'pauseOnBlurToggle'].forEach(id => {
  document.getElementById(id).addEventListener('change', () => { userProfile.settingsChanged[id] = true; saveProfile(); checkAch('settings_tinkerer'); });
});


// ══════════════════════════════════════════
//  START GAME
// ══════════════════════════════════════════
function startGame() {
  if (typeof BR !== 'undefined' && BR.selected()) return;
  document.body.classList.remove('br-mode');
  if (hudScoreLabel) hudScoreLabel.textContent = 'SCORE';
  coopMode = document.getElementById('gameModeSelect').value === 'coop';
  applyRunModeFromLauncher();
  ship2Active = coopMode;
  isPaused = false;
  isChoosingUpgrade = false;
  accumulator = 0;
  pauseModal.classList.add('hidden');
  upgradeModal.classList.add('hidden');
  quitSummaryModal.classList.add('hidden');
  bossHud.classList.add('hidden');

  WORLD_W = WORLD_SIZE; WORLD_H = WORLD_SIZE;
  generatePlanets();
  applyShipConfig(userProfile.equippedShip);
  ship.thrust = gameSettings.thrust; ship.rotSpeed = gameSettings.rotSpeed;
  ship2.thrust = gameSettings.thrust; ship2.rotSpeed = gameSettings.rotSpeed;

  applyShipModules();
  currentLives = ship.lives + (ship.moduleLifeBonus || 0); activeBulletLifeMult = 1.0;
  overchargeTimer = 0; stasisTimer = 0; shieldCharges = 0; reviveProgress = 0;
  ship.downTimer = 0; ship.invulnTimer = 0; ship2.downTimer = 0; ship2.invulnTimer = 0;
  ship.hitRing = 0; ship.shieldRing = 0; ship2.hitRing = 0; ship2.shieldRing = 0;
  multishotTimer = 0; magnetTimer = 0;
  puInventory = [null, null, null];

  activeContracts = []; waveDamageStart = 0;
  runKills = 0; runShotsFired = 0; runShotsHit = 0; runElapsedMs = 0; bossWaveStartMs = 0;
  coopPicker = 0;
  runFrameCount = 0; runDamageTaken = 0; runPowerupsUsed = 0;
  runUpgrades = createDefaultUpgrades();
  runKillsByType = createEmptyKillBreakdown();
  runShipId = userProfile.equippedShip;
  recentKillTimes = []; consecutiveHitsNoMiss = 0; killsWithoutDamage = 0;
  maxVelocityThisRun = 0; cornersVisited = new Set();
  brakeCheckStartFrame = -1; nearPlanetPasses = 0; nearPlanetCooldown = 0;
  noInputFrames = 0; shieldAbsorbsThisRun = 0; stasisEnemiesCaught = 0;
  lastLifeStartFrame = -1; wallBounceAt1Life = false; wallBounceFrame = -1;
  runMineKills = 0; runCorvetteShots = 0; corvetteFireStartTime = 0; lastCorvetteFireFrame = -999;
  vectorHighSpeedFrames = 0; breacherKills = 0; breacherRecentKillTimes = [];
  prevPosX = WORLD_W / 2; prevPosY = WORLD_H / 2;
  curVel = 0;
  screenShake = 0;
  for (const k in keys) delete keys[k];

  // New ship state reset
  wardenRegenTimer = 0; leechKillCount = 0;
  scrapPickups = []; scrapCollected = 0;
  eliteDrops = [];
  turrets = []; turretBullets = [];
  decoys = []; decoyInternalCooldown = 0;
  gravityWells = [];
  architectRecentKills = [];
  gravityWellEnemiesCaught = 0;
  enemyBullets.length = 0;
  enemyMines.length = 0;
  waveNumber = 1;
  waveState = 'idle';
  waveModifier = WAVE_MODIFIERS[0];
  waveEliteCount = 0;
  waveSpawnQueue = [];
  waveSpawnTimer = 0;
  waveClearTimer = 0;
  nextEnemyId = 1;
  bossHud.classList.remove('enraged');
  renderWaveModifierHud();

  launcherScreen.classList.add('hidden'); rewardModal.classList.add('hidden');
  gameHud.classList.remove('hidden'); powerupHud.classList.remove('hidden');
  initContracts();

  ship.x = WORLD_W / 2; ship.y = WORLD_H / 2; ship.vx = 0; ship.vy = 0; ship.angle = -Math.PI / 2;
  ship.cooldown = 0;
  enemies.length = 0;
  trail = []; bullets.length = 0; particles.length = 0; score = 0;

  ship2.x = WORLD_W / 2 + 80; ship2.y = WORLD_H / 2; ship2.vx = 0; ship2.vy = 0; ship2.angle = -Math.PI / 2;
  ship2.cooldown = 0; trail2 = [];
  cam2.x = 0; cam2.y = 0;

  updateControlsOverlay();

  hudMode.textContent = runModeInfo().name;
  updateLivesHUD(); updatePowerupHUD(); spawnInitialPickups();
  isPlaying = true;
  applyUiSettings();
  if (runMode === 'daily') showToast(`DAILY SEED — ${dailyDate}`);
  startWave(1);
}

function updateLivesHUD() {
  hudLives.textContent = '♥'.repeat(Math.max(0, currentLives));
}


// ══════════════════════════════════════════
//  FIRE
// ══════════════════════════════════════════
function getWeaponCooldown(src) {
  return Math.max(6, Math.round(src.cooldownMax * runUpgrades.cooldownMult));
}

function fireBullet(src, player) {
  src = src || ship;
  if (src.cooldown > 0 && overchargeTimer <= 0) return;
  sfx.play('shoot');

  const baseLife = src.bulletLife * activeBulletLifeMult * runUpgrades.bulletLifeMult;

  if (runShipId === 'corvette') {
    runCorvetteShots++;
    if (runFrameCount - lastCorvetteFireFrame > 25) corvetteFireStartTime = runFrameCount;
    lastCorvetteFireFrame = runFrameCount;
  }

  // Architect: deploy turret instead
  if (runShipId === 'architect') {
    if (turrets.length < 2) {
      turrets.push({ x: src.x, y: src.y, life: 600, maxLife: 600, cooldown: 0 }); // 10 seconds
      showToast(`TURRET DEPLOYED (${turrets.length}/2)`);
    } else {
      showToast('MAX TURRETS ACTIVE');
    }
    if (overchargeTimer <= 0) src.cooldown = getWeaponCooldown(src);
    return;
  }

  // Mirage: deploy decoy alongside normal shot
  if (runShipId === 'mirage' && decoyInternalCooldown <= 0) {
    decoys = [{ x: src.x, y: src.y, life: 480, maxLife: 480 }]; // 8 seconds
    decoyInternalCooldown = 900; // 15 second cooldown
    showToast('DECOY DEPLOYED');
  }

  // Determine bullet count
  let totalBullets = src.bulletCount + runUpgrades.extraBullets;
  let totalSpread = src.shotSpread;
  if (multishotTimer > 0 && src.bulletCount === 1) {
    totalBullets = 3 + runUpgrades.extraBullets;
    totalSpread = 0.2;
  }
  if (runUpgrades.extraBullets > 0 && totalSpread === 0) totalSpread = 0.08;
  runShotsFired += totalBullets;

  const isSwarmShip = (runShipId === 'swarm');
  const isOrbitShip = (runShipId === 'orbit');
  const isRicochetShip = (runShipId === 'ricochet');
  const bulletSpeed = isSwarmShip ? 6 : (isOrbitShip ? 4 : BULLET_SPEED);

  for (let i = 0; i < totalBullets; i++) {
    const sa = src.angle + (i - (totalBullets - 1) / 2) * totalSpread;
    bullets.push({
      x: src.x + Math.cos(src.angle) * 22,
      y: src.y + Math.sin(src.angle) * 22,
      vx: src.vx + Math.cos(sa) * bulletSpeed,
      vy: src.vy + Math.sin(sa) * bulletSpeed,
      life: baseLife, maxLife: baseLife,
      isMine: (runShipId === 'infiltrator'),
      isBeam: (runShipId === 'sniper'),
      isHoming: isSwarmShip,
      isGravBomb: isOrbitShip,
      isRicochet: isRicochetShip,
      bounces: 0,
      gravDetonateTimer: isOrbitShip ? 120 : 0, // 2 seconds
      originX: src.x, originY: src.y,
      beamKillCount: 0,
      hasHit: false,
      hitIds: new Set(),
      damage: (src.damage || 1) + runUpgrades.damageBonus,
      owner: player || 'p1',
    });
  }

  const cs = Math.hypot(src.vx, src.vy);
  const tr = src.recoilBase + (cs * src.recoilScale);
  src.vx -= Math.cos(src.angle) * tr;
  src.vy -= Math.sin(src.angle) * tr;

  if (overchargeTimer <= 0) src.cooldown = getWeaponCooldown(src);
  // Fast guns barely shake the view; heavy guns shake more.
  if (gameSettings.screenShakeEnabled) {
    const shotShake = Math.min(7, Math.max(0.8, (src.cooldownMax || 60) / 45));
    screenShake = Math.max(screenShake, shotShake);
  }
}


// ══════════════════════════════════════════
//  GAME OVER
// ══════════════════════════════════════════
function gameOver() {
  isPlaying = false;
  isPaused = false;
  isChoosingUpgrade = false;
  waveState = 'idle';
  waveSpawnQueue = [];
  const records = updateRunRecords();
  hideToast();
  sfx.play('gameover');
  userProfile.totalRuns++; userProfile.totalDeaths++; sessionRuns++;
  checkShipUnlockGoals();
  saveProfile();
  checkAch('learning_experience');
  checkEndOfRunAchievements();
  screenShake = 0;
  for (const k in keys) delete keys[k];
  bullets.length = 0; enemies.length = 0; enemyBullets.length = 0; enemyMines.length = 0; trail.length = 0; trail2.length = 0;
  turrets = []; turretBullets = []; decoys = []; gravityWells = []; scrapPickups = []; eliteDrops = [];
  pauseModal.classList.add('hidden'); upgradeModal.classList.add('hidden'); bossHud.classList.add('hidden');
  gameHud.classList.add('hidden'); gameControlsUI.classList.add('hidden'); powerupHud.classList.add('hidden'); contractsHud.classList.add('hidden');

  populateRunSummary(gameOverModal, records);
  gameOverModal.classList.remove('hidden');
}

function recordDailyRun(cleared) {
  const today = dayKey();
  const cfg = SHIP_CATALOG.find(s => s.id === runShipId);
  if (!Array.isArray(userProfile.dailyRuns)) userProfile.dailyRuns = [];
  userProfile.dailyRuns.unshift({ date: today, score, wave: cleared, ship: (cfg ? cfg.name : runShipId).replace(/^The /, '') });
  if (userProfile.dailyRuns.length > 50) userProfile.dailyRuns.length = 50;
}

function formatBossTime(ms) {
  const total = Math.max(0, ms) / 1000;
  const m = Math.floor(total / 60);
  const s = total - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function recordBossRushClear(bossKind) {
  if (runMode !== 'bossrush' || !bossKind || !BOSS_KINDS[bossKind]) return false;
  const clearMs = Math.max(0, runElapsedMs - bossWaveStartMs);
  if (!userProfile.bossRushBest || typeof userProfile.bossRushBest !== 'object') userProfile.bossRushBest = {};
  const prev = userProfile.bossRushBest[bossKind];
  if (!prev || clearMs < prev.timeMs) {
    userProfile.bossRushBest[bossKind] = { timeMs: clearMs, ship: runShipId, wave: waveNumber, date: dayKey() };
    saveProfile();
    showToast(`NEW BOSS RUSH BEST — ${BOSS_KINDS[bossKind].name} ${formatBossTime(clearMs)}`);
    return true;
  }
  return false;
}

function recordLeaderboardRun() {
  if (score <= 0) return 0;
  const cfg = SHIP_CATALOG.find(s => s.id === runShipId);
  const entry = {
    score,
    wave: Math.max(0, waveNumber - 1),
    ship: (cfg ? cfg.name : runShipId).replace(/^The /, ''),
    mode: runModeInfo().name,
    date: dayKey(),
  };
  userProfile.leaderboard.push(entry);
  userProfile.leaderboard.sort((a, b) => b.score - a.score);
  userProfile.leaderboard = userProfile.leaderboard.slice(0, 10);
  const rank = userProfile.leaderboard.indexOf(entry);
  return rank >= 0 ? rank + 1 : 0;
}

function updateRunRecords() {
  const cleared = Math.max(0, waveNumber - 1);
  const result = { newBestWave: false, newBestScore: false };
  if (cleared > userProfile.bestWave) { userProfile.bestWave = cleared; result.newBestWave = true; }
  if (score > userProfile.bestScore) { userProfile.bestScore = score; result.newBestScore = true; }
  if (runMode === 'daily') {
    const today = dayKey();
    if (userProfile.dailyBestDate !== today) {
      userProfile.dailyBestDate = today;
      userProfile.dailyBestScore = 0;
      userProfile.dailyBestWave = 0;
    }
    if (score > userProfile.dailyBestScore) userProfile.dailyBestScore = score;
    if (cleared > userProfile.dailyBestWave) userProfile.dailyBestWave = cleared;
    recordDailyRun(cleared);
  }
  result.leaderboardRank = recordLeaderboardRun();
  result.shipUnlocked = checkShipUnlockGoals();
  return result;
}

function populateRunSummary(root, records = {}) {
  const set = (key, value) => {
    const el = root.querySelector(`[data-summary="${key}"]`);
    if (el) el.textContent = value;
  };
  set('mode', runModeInfo().name);
  set('waves', Math.max(0, waveNumber - 1));
  set('kills', runKills);
  set('accuracy', runShotsFired > 0
    ? `${Math.min(100, Math.round((runShotsHit / runShotsFired) * 100))}%`
    : '—');
  set('score', score);

  for (const type of ['chaser', 'lancer', 'splitter', 'shard', 'miner', 'mender', 'boss']) {
    const el = root.querySelector(`[data-kill="${type}"]`);
    if (el) el.textContent = runKillsByType[type] || 0;
  }

  const rankEl = root.querySelector('[data-summary="rank"]');
  if (rankEl) {
    rankEl.classList.toggle('hidden', !records.leaderboardRank);
    if (records.leaderboardRank) rankEl.textContent = `LOCAL RANK #${records.leaderboardRank}`;
  }

  const brEl = root.querySelector('[data-summary="bossrush"]');
  if (brEl) {
    const showBr = runMode === 'bossrush';
    brEl.classList.toggle('hidden', !showBr);
    if (showBr) {
      const label = kind => {
        const b = (userProfile.bossRushBest || {})[kind];
        return `${BOSS_KINDS[kind].name} ${b ? formatBossTime(b.timeMs) : '—'}`;
      };
      brEl.textContent = `BOSS BESTS — ${label('dreadnought')} · ${label('sentinel')}`;
    }
  }

  const waveBadge = root.querySelector('[data-summary="wave-badge"]');
  const scoreBadge = root.querySelector('[data-summary="score-badge"]');
  if (waveBadge) waveBadge.classList.toggle('hidden', !records.newBestWave);
  if (scoreBadge) scoreBadge.classList.toggle('hidden', !records.newBestScore);
}

function showQuitSummary() {
  isPlaying = false;
  isPaused = false;
  isChoosingUpgrade = false;
  waveState = 'idle';
  waveSpawnQueue = [];
  enemyBullets.length = 0;
  enemyMines.length = 0;
  screenShake = 0;
  for (const k in keys) delete keys[k];
  pauseModal.classList.add('hidden');
  upgradeModal.classList.add('hidden');
  gameHud.classList.add('hidden');
  gameControlsUI.classList.add('hidden');
  powerupHud.classList.add('hidden');
  bossHud.classList.add('hidden');
  waveModifierEl.classList.add('hidden');
  contractsHud.classList.add('hidden');
  hideToast();
  const records = updateRunRecords();
  populateRunSummary(quitSummaryModal, records);
  quitSummaryModal.classList.remove('hidden');
  saveProfile();
}

function setPaused(paused) {
  if (paused && (!isPlaying || isChoosingUpgrade)) return;
  if (isPaused === paused) return;
  isPaused = paused;
  pauseModal.classList.toggle('hidden', !paused);
  accumulator = 0;
  if (paused) for (const k in keys) delete keys[k];
}

function togglePause() {
  if (!isPlaying || isChoosingUpgrade) return;
  setPaused(!isPaused);
}

function quitToLauncher() {
  isPlaying = false;
  isPaused = false;
  isChoosingUpgrade = false;
  waveState = 'idle';
  waveSpawnQueue = [];
  enemyBullets.length = 0;
  enemyMines.length = 0;
  pauseModal.classList.add('hidden');
  upgradeModal.classList.add('hidden');
  gameOverModal.classList.add('hidden');
  quitSummaryModal.classList.add('hidden');
  rewardModal.classList.add('hidden');
  gameHud.classList.add('hidden');
  gameControlsUI.classList.add('hidden');
  powerupHud.classList.add('hidden');
  bossHud.classList.add('hidden');
  bossHud.classList.remove('enraged');
  waveModifierEl.classList.add('hidden');
  contractsHud.classList.add('hidden');
  hideToast();
  launcherScreen.classList.remove('hidden');
  renderLauncherRecords();
  for (const k in keys) delete keys[k];
  saveProfile();
}

function checkEndOfRunAchievements() {
  if (runShotsFired >= 20 && runShotsHit / runShotsFired >= 0.95) checkAch('deadeye');
  if (runKills >= 15 && runShotsFired > 0 && runShotsHit === runShotsFired) checkAch('perfect_hunt');
  if (runShipId === 'apex' && score >= 5000) checkAch('apex_excellence');
  if (runShipId === 'corvette' && runCorvetteShots >= 500) checkAch('bullet_storm');
  if (runShipId === 'breacher' && breacherKills >= 25) checkAch('scatter_master');
  if (score >= 5000 && runPowerupsUsed === 0) checkAch('no_powers');
  if (sessionRuns >= 10) checkAch('session_warrior');
  if (runDamageTaken === 0 && runKills >= 25) checkAch('untouchable');
  if (runShipId === 'vulture' && scrapCollected >= 50) checkAch('scrapyard_king');
}


// ══════════════════════════════════════════
//  ACHIEVEMENT SYSTEM
// ══════════════════════════════════════════
let achPopupQueue = [], achPopupTimeout = null;

function checkAch(id) { if (!isAchCompleted(id) && evaluateAchCondition(id)) completeAch(id); }
function isAchCompleted(id) { return userProfile.achCompleted.includes(id); }

function completeAch(id) {
  if (userProfile.achCompleted.includes(id)) return;
  userProfile.achCompleted.push(id); saveProfile();
  const ach = ACHIEVEMENTS.find(a => a.id === id);
  if (ach) { achPopupQueue.push(ach); if (!achPopupTimeout) showNextAchPopup(); }
}

function showNextAchPopup() {
  if (!achPopupQueue.length) { achPopupTimeout = null; return; }
  // Wait for full-screen panels to close so the popup never covers their buttons.
  if (isBlockingUiOpen()) { achPopupTimeout = setTimeout(showNextAchPopup, 800); return; }
  const ach = achPopupQueue.shift();
  const popup = document.getElementById('ach-popup');
  document.getElementById('ach-pop-icon').textContent = ach.icon;
  document.getElementById('ach-pop-name').textContent = ach.name;
  document.getElementById('ach-pop-reward').textContent = ach.rewardType === 'token' ? `+${ach.reward} TOKENS` : (ach.rewardLabel || 'EXCLUSIVE COSMETIC');
  popup.classList.add('show');
  achPopupTimeout = setTimeout(() => { popup.classList.remove('show'); setTimeout(() => showNextAchPopup(), 400); }, 3500);
}

function evaluateAchCondition(id) {
  const vel = () => Math.hypot(ship.vx, ship.vy);
  const runSec = () => runElapsedMs / 1000;

  switch (id) {
    case 'first_blood': return userProfile.totalKills >= 1;
    case 'sharpshooter': return runKills >= 10;
    case 'exterminator': return runKills >= 50;
    case 'rapid_fire': return recentKillTimes.filter(t => Date.now() - t < 10000).length >= 3;
    case 'chain_reaction': return consecutiveHitsNoMiss >= 5;
    case 'deadeye': return runShotsFired >= 20 && (runShotsHit / runShotsFired) >= 0.95;
    case 'killstreak': return killsWithoutDamage >= 10;
    case 'annihilation': return userProfile.totalKills >= 200;
    case 'legendary_hunter': return userProfile.totalKills >= 500;
    case 'perfect_hunt': return runKills >= 15 && runShotsFired > 0 && runShotsHit === runShotsFired;
    case 'untouchable': return runDamageTaken === 0 && runKills >= 25;
    case 'extinction_event': return userProfile.totalKills >= 1000;
    case 'speed_demon_1': return maxVelocityThisRun >= 15;
    case 'speed_demon_2': return maxVelocityThisRun >= 20;
    case 'speed_demon_3': return maxVelocityThisRun >= 25;
    case 'ludicrous_speed': return maxVelocityThisRun >= 50;
    case 'explorer': return userProfile.totalDistance >= 50000;
    case 'voyager': return userProfile.totalDistance >= 100000;
    case 'deep_space_pioneer': return cornersVisited && cornersVisited.size >= 4;
    case 'brake_check': return brakeCheckStartFrame >= 0 && vel() < 1 && (runFrameCount - brakeCheckStartFrame) <= 120;
    case 'stunt_pilot': return nearPlanetPasses >= 5;
    case 'thread_needle': {
      for (let i = 0; i < planets.length; i++) for (let j = i + 1; j < planets.length; j++) {
        const gap = Math.hypot(planets[i].x - planets[j].x, planets[i].y - planets[j].y) - planets[i].radius - planets[j].radius;
        if (gap < 50 && gap > 0) { const mx = (planets[i].x + planets[j].x) / 2, my = (planets[i].y + planets[j].y) / 2; if (Math.hypot(ship.x - mx, ship.y - my) < gap / 2 + ship.radius + 5) return true; }
      } return false;
    }
    case 'daredevil': { if (vel() > 12) for (const p of planets) { const d = Math.hypot(ship.x - p.x, ship.y - p.y) - p.radius - ship.radius; if (d > 0 && d < 5) return true; } return false; }
    case 'apex_excellence': return runShipId === 'apex' && score >= 5000;
    case 'railgun_master': return userProfile.apexKills >= 50;
    case 'bullet_storm': return runShipId === 'corvette' && runCorvetteShots >= 500;
    case 'suppressive_fire': return runShipId === 'corvette' && (runFrameCount - corvetteFireStartTime) >= 1800 && (runFrameCount - lastCorvetteFireFrame) <= 25;
    case 'point_blank': return runShipId === 'breacher' && breacherRecentKillTimes.filter(t => Date.now() - t < 5000).length >= 3;
    case 'scatter_master': return runShipId === 'breacher' && breacherKills >= 25;
    case 'velocity_addict': return runShipId === 'vector' && vectorHighSpeedFrames >= 1800;
    case 'mine_field': return runShipId === 'infiltrator' && bullets.filter(b => b.isMine).length >= 10;
    case 'trap_master': return runShipId === 'infiltrator' && runMineKills >= 20;
    case 'bank_shot': return false; // checked at kill time
    case 'drone_strike': { if (runShipId !== 'swarm') return false; const drones = bullets.filter(b => b.isHoming); if (drones.length < 5) return false; const targets = new Set(); drones.forEach(d => { let closest = null, cd = Infinity; enemies.forEach(e => { const dd = Math.hypot(d.x - e.x, d.y - e.y); if (dd < cd) { cd = dd; closest = e; } }); if (closest) targets.add(closest); }); return targets.size >= 5; }
    case 'fortified_position': return false; // checked at kill time
    case 'immortal_parasite': return runShipId === 'leech' && currentLives >= 10 && leechKillCount >= 10;
    case 'singularity_trap': return gravityWellEnemiesCaught >= 8;
    case 'scrapyard_king': return runShipId === 'vulture' && scrapCollected >= 50;
    case 'survivor': return runSec() >= 300;
    case 'endurance_pilot': return runSec() >= 600;
    case 'last_stand': return currentLives === 1 && lastLifeStartFrame >= 0 && (runFrameCount - lastLifeStartFrame) >= 7200;
    case 'learning_experience': return userProfile.totalDeaths >= 10;
    case 'narrow_escape': return wallBounceAt1Life && wallBounceFrame >= 0 && (runFrameCount - wallBounceFrame) >= 1800;
    case 'immortal_legend': return runSec() >= 900;
    case 'getting_started': return userProfile.tokens >= 100;
    case 'tycoon': return userProfile.tokens >= 25000;
    case 'completionist': {
      return SHIP_CATALOG.filter(s => !s.comingSoon).every(s => userProfile.ownedShips.includes(s.id)) &&
        POWERUP_CATALOG.filter(p => !p.comingSoon).every(p => userProfile.unlockedPowerups.includes(p.id)) &&
        TRAIL_CATALOG.filter(t => !t.exclusive).every(t => t.free || userProfile.ownedTrails.includes(t.id)) &&
        HULL_CATALOG.filter(h => !h.exclusive).every(h => h.free || userProfile.ownedHulls.includes(h.id));
    }
    case 'session_warrior': return sessionRuns >= 10;
    case 'settings_tinkerer': { const sc = userProfile.settingsChanged; return ['thrustSlider', 'rotationSlider', 'screenShakeToggle', 'soundVolumeSlider', 'fpsToggle', 'runTimerToggle', 'controlHintsToggle', 'pauseOnBlurToggle'].filter(k => sc[k]).length >= 4; }
    case 'no_powers': return score >= 5000 && runPowerupsUsed === 0;
    case 'tank': return shieldAbsorbsThisRun >= 10;
    case 'time_lord': return stasisEnemiesCaught >= 5;
    case 'sitting_duck': return noInputFrames >= 1200 && enemies.length > 0;
    case 'backwards_ace': case 'kamikaze': case 'event_horizon': case 'long_range_assassin': case 'one_shot_wonder': return false;
    default: return false;
  }
}

function getUnclaimedCount() { return userProfile.achCompleted.filter(id => !userProfile.achClaimed.includes(id)).length; }

function updateAchBadge() {
  const btn = document.getElementById('achievementsBtn');
  let badge = btn.querySelector('.badge-count');
  const count = getUnclaimedCount();
  if (count > 0) {
    if (!badge) { badge = document.createElement('span'); badge.className = 'badge-count'; btn.appendChild(badge); }
    badge.textContent = count;
  } else { if (badge) badge.remove(); }
}
function renderLauncherRecords() {
  recordBestWaveEl.textContent = userProfile.bestWave;
  recordBestScoreEl.textContent = userProfile.bestScore;
  recordTotalKillsEl.textContent = userProfile.totalKills;
  const dailyToday = userProfile.dailyBestDate === dayKey();
  recordDailyBestEl.textContent = dailyToday && userProfile.dailyBestScore > 0
    ? userProfile.dailyBestScore.toLocaleString('en-US')
    : '—';
}
updateAchBadge();
renderLauncherRecords();

function updateRunModeDesc() {
  const el = document.getElementById('run-mode-desc');
  if (!el) return;
  const pick = runModeSelectEl.value;
  el.textContent = pick === 'daily' ? `Fixed seed ${dayKey()} · best score saved` : (RUN_MODES[pick] || RUN_MODES.standard).desc;
}
runModeSelectEl.addEventListener('change', () => {
  updateRunModeDesc();
  gameSettings.lastRunMode = runModeSelectEl.value;
  saveSettings();
});

// Restore the last selected modes on load.
(function restoreLastModes() {
  const gameSel = document.getElementById('gameModeSelect');
  if (gameSettings.lastGameMode === 'solo' || gameSettings.lastGameMode === 'coop' || gameSettings.lastGameMode === 'br') gameSel.value = gameSettings.lastGameMode;
  if (gameSettings.lastRunMode && RUN_MODES[gameSettings.lastRunMode]) runModeSelectEl.value = gameSettings.lastRunMode;
  renderControlsConfig();
  updateRunModeDesc();
  if (typeof BR !== 'undefined') BR.onModeChange();
})();


// ══════════════════════════════════════════
//  ACHIEVEMENTS UI
// ══════════════════════════════════════════
let achCatFilter = 'All';

function renderAchievements() {
  document.getElementById('career-best-wave').textContent = userProfile.bestWave;
  document.getElementById('career-best-score').textContent = userProfile.bestScore.toLocaleString('en-US');
  document.getElementById('career-total-kills').textContent = userProfile.totalKills.toLocaleString('en-US');
  document.getElementById('career-total-runs').textContent = userProfile.totalRuns.toLocaleString('en-US');
  document.getElementById('career-total-deaths').textContent = userProfile.totalDeaths.toLocaleString('en-US');
  document.getElementById('career-total-distance').textContent = Math.round(userProfile.totalDistance).toLocaleString('en-US');
  document.getElementById('ach-completed-count').textContent = userProfile.achCompleted.length;
  document.getElementById('ach-total-count').textContent = ACHIEVEMENTS.length;
  document.getElementById('ach-claimed-count').textContent = userProfile.achClaimed.length;
  const tc = document.getElementById('ach-cat-tabs'); tc.innerHTML = '';
  ACH_CATEGORIES.forEach(cat => { const b = document.createElement('button'); b.className = 'ach-cat-tab' + (achCatFilter === cat ? ' active' : ''); b.textContent = cat; b.addEventListener('click', () => { achCatFilter = cat; renderAchievements(); }); tc.appendChild(b); });
  const list = document.getElementById('ach-list'); list.innerHTML = '';
  (achCatFilter === 'All' ? ACHIEVEMENTS : ACHIEVEMENTS.filter(a => a.cat === achCatFilter)).forEach(ach => {
    const completed = userProfile.achCompleted.includes(ach.id), claimed = userProfile.achClaimed.includes(ach.id);
    const card = document.createElement('div'); card.className = 'ach-card';
    if (claimed) card.classList.add('ach-claimed'); else if (completed) card.classList.add('ach-completed');
    if (ach.secret && !completed) card.classList.add('ach-secret');
    const iconEl = document.createElement('div'); iconEl.className = 'ach-icon'; iconEl.textContent = completed ? ach.icon : (ach.secret ? '❓' : ach.icon);
    const infoEl = document.createElement('div'); infoEl.className = 'ach-info';
    const nameEl = document.createElement('div'); nameEl.className = 'ach-name'; nameEl.textContent = (ach.secret && !completed) ? '???' : ach.name;
    const descEl = document.createElement('div'); descEl.className = 'ach-desc';
    descEl.textContent = (ach.secret && !completed) ? '[DATA REDACTED]' : (ach.secret && completed) ? (ach.descRevealed || ach.desc) : ach.desc;
    infoEl.appendChild(nameEl); infoEl.appendChild(descEl);
    const rewardEl = document.createElement('div'); rewardEl.className = 'ach-reward';
    const rt = document.createElement('div'); rt.className = 'ach-reward-text';
    if (ach.rewardType === 'token') rt.textContent = `+${ach.reward} TKN`;
    else { rt.textContent = ach.rewardLabel || 'COSMETIC'; rt.style.color = '#ffaa00'; rt.style.fontSize = '9px'; }
    rewardEl.appendChild(rt);
    if (completed && !claimed) { const cb = document.createElement('button'); cb.className = 'ach-claim-btn'; cb.textContent = 'Claim'; cb.addEventListener('click', () => { claimAchReward(ach.id); renderAchievements(); }); rewardEl.appendChild(cb); }
    else if (claimed) { const cl = document.createElement('div'); cl.className = 'ach-claimed-label'; cl.textContent = '✓ CLAIMED'; rewardEl.appendChild(cl); }
    else { const ll = document.createElement('div'); ll.className = 'ach-locked-label'; ll.textContent = 'LOCKED'; rewardEl.appendChild(ll); }
    card.appendChild(iconEl); card.appendChild(infoEl); card.appendChild(rewardEl); list.appendChild(card);
  });
}

function claimAchReward(achId) {
  if (userProfile.achClaimed.includes(achId)) return;
  const ach = ACHIEVEMENTS.find(a => a.id === achId); if (!ach) return;
  userProfile.achClaimed.push(achId);
  if (ach.rewardType === 'token') {
    userProfile.tokens += ach.reward;
    showToast(`+${ach.reward} TOKENS CLAIMED`);
    checkAch('getting_started'); checkAch('tycoon');
  }
  else {
    const cr = ACH_COSMETIC_REWARDS[achId];
    if (cr) {
      if (cr.type === 'trail') { if (!userProfile.ownedTrails.includes(cr.id)) userProfile.ownedTrails.push(cr.id); userProfile.equippedTrail = cr.id; showToast('EXCLUSIVE TRAIL UNLOCKED & EQUIPPED'); }
      else { if (!userProfile.ownedHulls.includes(cr.id)) userProfile.ownedHulls.push(cr.id); userProfile.equippedHull = cr.id; showToast('EXCLUSIVE HULL UNLOCKED & EQUIPPED'); }
    } else showToast('EXCLUSIVE COSMETIC UNLOCKED');
  }
  saveProfile(); updateAchBadge();
}


// ══════════════════════════════════════════
//  GRAVITY SYSTEM
// ══════════════════════════════════════════
function applyGravity(obj) {
  let totalAx = 0, totalAy = 0;
  for (const p of planets) {
    const dx = p.x - obj.x, dy = p.y - obj.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const gravityRange = p.radius * 6;
    if (dist > gravityRange) continue;
    const minDist = p.radius + 30;
    if (dist < minDist) continue;
    const falloff = 1 - (dist - minDist) / (gravityRange - minDist);
    const force = GRAVITY_CONSTANT * (p.radius / 30) * falloff * falloff / Math.max(dist, minDist);
    totalAx += force * dx / dist; totalAy += force * dy / dist;
  }
  const totalForce = Math.sqrt(totalAx * totalAx + totalAy * totalAy);
  if (totalForce > 0.08) { totalAx = (totalAx / totalForce) * 0.08; totalAy = (totalAy / totalForce) * 0.08; }
  obj.vx += totalAx; obj.vy += totalAy;
}


// ══════════════════════════════════════════
//  ELITE REWARD DROPS
// ══════════════════════════════════════════
function spawnEliteDrop(x, y) {
  const roll = runRng();
  let type;
  if (hasShield()) type = roll < 0.5 ? 'life' : 'score';
  else type = roll < 0.3 ? 'life' : (roll < 0.6 ? 'shield' : 'score');
  const color = type === 'life' ? '#ff5566' : (type === 'shield' ? '#66ccff' : '#ffd700');

  let px = Math.max(30, Math.min(WORLD_W - 30, x));
  let py = Math.max(30, Math.min(WORLD_H - 30, y));
  if (isInsidePlanet(px, py, 24)) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tx = px + Math.cos(a) * 90, ty = py + Math.sin(a) * 90;
      if (!isInsidePlanet(tx, ty, 24)) { px = tx; py = ty; break; }
    }
  }

  eliteDrops.push({ x: px, y: py, type, color, life: 900, pulse: 0 });
  showToast('ELITE CACHE DROPPED');
}

function collectEliteDrop(d) {
  if (d.type === 'life') {
    currentLives = Math.min(99, currentLives + 1);
    updateLivesHUD();
    showToast('ELITE CACHE — +1 LIFE');
  } else if (d.type === 'shield') {
    grantShield();
    showToast(coopMode && ship2Active ? 'ELITE CACHE — SHIELD ONLINE ×2' : 'ELITE CACHE — SHIELD ONLINE');
  } else {
    const gain = Math.round((500 + waveNumber * 50) * runUpgrades.scoreMult);
    score += gain;
    showToast(`ELITE CACHE — +${gain} SCORE`);
  }
  contractEvent('cache');
  spawnHitSpark(d.x, d.y, d.color);
  if (gameSettings.screenShakeEnabled) screenShake = Math.max(screenShake, 8);
}


// ══════════════════════════════════════════
//  HANDLE ENEMY KILL (centralized)
// ══════════════════════════════════════════
function handleEnemyKill(e, b) {
  spawnExplosion(e.x, e.y, e.color || '#ff3366');
  if (e.isElite) spawnEliteDrop(e.x, e.y);
  if (e.type === 'splitter') spawnSplitterShards(e);
  if (e.volatile) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + runRng() * 0.4;
      spawnEnemyBullet(e.x, e.y, a, 3.4, 1, '#ff5566', 5);
    }
  }
  sfx.play('explode');
  if (e.isBoss) {
    enemyBullets.length = 0;
    enemyMines.length = 0;
    userProfile.bossKills = (userProfile.bossKills || 0) + 1;
    showToast(`${(BOSS_KINDS[e.bossKind] || BOSS_KINDS.dreadnought).name} DESTROYED`);
    recordBossRushClear(e.bossKind);
  }

  const killer = (b && b.owner === 'p2') ? ship2 : ship;
  const baseScore = (userProfile.equippedShip === 'vector')
    ? Math.floor(Math.hypot(killer.vx, killer.vy) * 20)
    : (e.score || 100);
  score += Math.round(baseScore * runUpgrades.scoreMult);
  runKills++;
  if (runKillsByType[e.type] !== undefined) runKillsByType[e.type]++;
  consecutiveHitsNoMiss++; killsWithoutDamage++;
  userProfile.totalKills++; recentKillTimes.push(Date.now());
  contractEvent('kill');
  if (e.isElite) contractEvent('eliteKill');
  if (e.isBoss) contractEvent('bossKill');

  if (runShipId === 'apex') { userProfile.apexKills++; checkAch('railgun_master'); }
  if (b && b.isMine) { runMineKills++; checkAch('trap_master'); }
  if (runShipId === 'breacher') { breacherKills++; breacherRecentKillTimes.push(Date.now()); checkAch('point_blank'); }

  if (b && b.isBeam) {
    const kd = Math.hypot(b.originX - e.x, b.originY - e.y);
    if (kd > 800) completeAch('long_range_assassin');
    b.beamKillCount++; if (b.beamKillCount >= 3) completeAch('one_shot_wonder');
  }

  if (b && b.isRicochet && b.bounces >= 3) completeAch('bank_shot');

  // Backwards ace
  const ta = Math.atan2(killer.vy, killer.vx);
  let ad = Math.abs(ta - killer.angle); if (ad > Math.PI) ad = 2 * Math.PI - ad;
  if (ad > Math.PI * 0.7 && Math.hypot(killer.vx, killer.vy) > 2) completeAch('backwards_ace');

  // Leech life drain
  if (runShipId === 'leech') {
    leechKillCount++;
    if (leechKillCount % 10 === 0 && currentLives < 10) {
      currentLives++; updateLivesHUD();
      showToast(`LIFE DRAIN — ${currentLives} LIVES`);
      checkAch('immortal_parasite');
    }
  }

  // Vulture scrap drop
  if (runShipId === 'vulture') {
    scrapPickups.push({ x: e.x, y: e.y, life: 600, isPowerup: runRng() < 0.2 });
  }

  // Architect achievement tracking
  if (runShipId === 'architect') {
    architectRecentKills.push(Date.now());
    architectRecentKills = architectRecentKills.filter(t => Date.now() - t < 5000);
    if (turrets.length >= 2 && architectRecentKills.length >= 3) checkAch('fortified_position');
  }

  if (gameSettings.screenShakeEnabled) screenShake = 12;

  checkAch('first_blood'); checkAch('sharpshooter'); checkAch('exterminator');
  checkAch('rapid_fire'); checkAch('chain_reaction'); checkAch('killstreak');
  checkAch('annihilation'); checkAch('legendary_hunter'); checkAch('extinction_event');
}

function handleDamageTaken(hitShip) {
  hitShip = hitShip || ship;
  runDamageTaken++; killsWithoutDamage = 0;
  currentLives--;
  if (currentLives <= 0) { gameOver(); return true; }
  sfx.play('hurt');
  hitShip.hitRing = 26;
  updateLivesHUD();
  if (coopMode && ship2Active) {
    setShipDown(hitShip);
  } else {
    showToast(`HULL BREACH — ${currentLives} LIVES`);
    hitShip.x = WORLD_W / 2; hitShip.y = WORLD_H / 2; hitShip.vx = 0; hitShip.vy = 0;
    if (hitShip === ship) { prevPosX = hitShip.x; prevPosY = hitShip.y; }
  }
  if (currentLives === 1) lastLifeStartFrame = runFrameCount;
  return false;
}

function setShipDown(s) {
  const partner = s === ship ? ship2 : ship;
  // Only one ship can be down at once; the other recovers at the center.
  if (partner.downTimer > 0) recoverShip(partner, true);
  s.downTimer = 360;
  s.vx = 0; s.vy = 0; s.cooldown = 0;
  reviveProgress = 0;
  showToast(`${s === ship ? 'P1' : 'P2'} DOWN — ${currentLives} LIVES · PARTNER REVIVE`);
}

function recoverShip(s, toCenter) {
  s.downTimer = 0;
  s.invulnTimer = 90;
  if (toCenter) {
    s.x = WORLD_W / 2; s.y = WORLD_H / 2; s.vx = 0; s.vy = 0;
    if (s === ship) { prevPosX = s.x; prevPosY = s.y; }
  }
}

function updateCoopDownState() {
  if (!coopMode || !ship2Active) return;
  if (ship.invulnTimer > 0) ship.invulnTimer--;
  if (ship2.invulnTimer > 0) ship2.invulnTimer--;
  const downed = ship.downTimer > 0 ? ship : (ship2.downTimer > 0 ? ship2 : null);
  if (!downed) { reviveProgress = 0; return; }
  const partner = downed === ship ? ship2 : ship;
  downed.downTimer--;
  downed.vx *= 0.9; downed.vy *= 0.9;
  const near = Math.hypot(partner.x - downed.x, partner.y - downed.y) < 70;
  if (near && partner.downTimer <= 0) reviveProgress++;
  else reviveProgress = Math.max(0, reviveProgress - 2);
  if (reviveProgress >= 60) {
    recoverShip(downed, false);
    reviveProgress = 0;
    showToast(`${downed === ship ? 'P1' : 'P2'} REVIVED BY PARTNER`);
  } else if (downed.downTimer <= 0) {
    recoverShip(downed, true);
    reviveProgress = 0;
    showToast(`${downed === ship ? 'P1' : 'P2'} RESPAWNED — ${currentLives} LIVES`);
  }
}

function segmentHitsCircle(x0, y0, x1, y1, cx, cy, r) {
  const dx = x1 - x0, dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq > 0 ? ((cx - x0) * dx + (cy - y0) * dy) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x0 + dx * t - cx, y0 + dy * t - cy) < r;
}

function updateEnemyMines() {
  for (let i = enemyMines.length - 1; i >= 0; i--) {
    const m = enemyMines[i];
    m.pulse = (m.pulse + 0.12) % (Math.PI * 2);
    if (m.armTimer > 0) m.armTimer--;
    m.life--;
    const near1 = ship.downTimer <= 0 && Math.hypot(ship.x - m.x, ship.y - m.y) < ship.radius + m.radius + 2;
    const near2 = coopMode && ship2Active && ship2.downTimer <= 0 && Math.hypot(ship2.x - m.x, ship2.y - m.y) < ship2.radius + m.radius + 2;
    if (m.life <= 0 || (m.armTimer <= 0 && (near1 || near2))) {
      detonateMine(m);
      enemyMines.splice(i, 1);
    }
  }
}

function detonateMine(m) {
  const count = 8;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + m.pulse;
    spawnEnemyBullet(m.x, m.y, a, 3.8, 1, '#ff8844', 5);
  }
  spawnExplosion(m.x, m.y, '#ff8844');
  if (gameSettings.screenShakeEnabled) screenShake = Math.max(screenShake, 10);
}

function updateEnemyBullets() {
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const b = enemyBullets[i];
    b.x += b.vx; b.y += b.vy; b.life--;

    if (b.life <= 0 || b.x < 0 || b.x > WORLD_W || b.y < 0 || b.y > WORLD_H || isInsidePlanet(b.x, b.y, 0)) {
      enemyBullets.splice(i, 1);
      continue;
    }

    const hit1 = ship.downTimer <= 0 && ship.invulnTimer <= 0 && Math.hypot(b.x - ship.x, b.y - ship.y) < b.radius + ship.radius;
    const hit2 = coopMode && ship2Active && ship2.downTimer <= 0 && ship2.invulnTimer <= 0 && Math.hypot(b.x - ship2.x, b.y - ship2.y) < b.radius + ship2.radius;
    if (!hit1 && !hit2) continue;

    if (consumeShield()) {
      shieldAbsorbsThisRun++;
      (hit2 ? ship2 : ship).shieldRing = 22;
      showToast('SHIELD ABSORBED — PROJECTILE');
      checkAch('tank');
    } else if (handleDamageTaken(hit2 ? ship2 : ship)) {
      return;
    }
    updateLivesHUD();
    enemyBullets.splice(i, 1);
  }
}

function handlePlanetCollision(s, fromX, fromY) {
  for (const p of planets) {
    const dx = s.x - p.x, dy = s.y - p.y;
    const d = Math.hypot(dx, dy);
    const hit = d < s.radius + p.radius ||
      (fromX !== undefined && segmentHitsCircle(fromX, fromY, s.x, s.y, p.x, p.y, s.radius + p.radius));
    if (!hit) continue;
    const nx = d > 0 ? dx / d : 1;
    const ny = d > 0 ? dy / d : 0;
    // Push the ship clear of the surface before resolving the hit, so a
    // shielded impact cannot re-collide with the same planet next frame.
    s.x = p.x + nx * (p.radius + s.radius + 1);
    s.y = p.y + ny * (p.radius + s.radius + 1);
    if (gameSettings.screenShakeEnabled) screenShake = 45;
    if (s.downTimer > 0 || s.invulnTimer > 0) return false;
    if (s === ship && curVel >= 20 && !hasShield() && currentLives === 1) completeAch('event_horizon');
    if (consumeShield()) {
      shieldAbsorbsThisRun++;
      s.shieldRing = 22;
      showToast('SHIELD ABSORBED IMPACT');
      s.vx *= -0.5; s.vy *= -0.5;
      checkAch('tank');
    } else if (handleDamageTaken(s)) {
      return true;
    }
    updateLivesHUD();
    return false;
  }
  return false;
}


// ══════════════════════════════════════════
//  UPDATE
// ══════════════════════════════════════════
function update() {
  for (let i = particles.length - 1; i >= 0; i--) { particles[i].x += particles[i].vx; particles[i].y += particles[i].vy; particles[i].life--; if (particles[i].life <= 0) particles.splice(i, 1); }
  if (screenShake > 0) screenShake *= 0.85;
  if (!isPlaying) return;

  // Online battle royale has its own loop: no waves, no enemies, no lives.
  if (brActive) { updateBr(); return; }

  runFrameCount++;
  runElapsedMs += FIXED_STEP_MS;
  if (overchargeTimer > 0) overchargeTimer--;
  if (stasisTimer > 0) stasisTimer--;
  if (multishotTimer > 0) multishotTimer--;
  if (magnetTimer > 0) magnetTimer--;
  if (decoyInternalCooldown > 0) decoyInternalCooldown--;

  updateCoopDownState();
  for (const s of [ship, ship2]) {
    if (s.hitRing > 0) s.hitRing--;
    if (s.shieldRing > 0) s.shieldRing--;
  }

  // Continuous fire while the fire control is held.
  if (ship.downTimer <= 0 && isActionDown('p1', 'fire')) fireBullet(ship, 'p1');
  if (coopMode && ship2Active && ship2.downTimer <= 0 && isActionDown('p2', 'fire')) fireBullet(ship2, 'p2');

  const planetFromX = ship.x, planetFromY = ship.y;

  // Wave spawning and wave-clear flow
  updateWaveDirector();

  // Warden regen
  if (runShipId === 'warden') {
    wardenRegenTimer++;
    if (wardenRegenTimer >= 5400) { // 90 seconds at 60fps
      wardenRegenTimer = 0;
      currentLives++; updateLivesHUD();
      showToast('FORTRESS PROTOCOL — +1 LIFE REGENERATED');
    }
  }

  // Movement
  const p1CanFly = ship.downTimer <= 0;
  const movementInput = p1CanFly && (isActionDown('p1', 'left') || isActionDown('p1', 'right') || isActionDown('p1', 'up'));
  if (!movementInput) noInputFrames++; else noInputFrames = 0;

  if (p1CanFly) {
    if (isActionDown('p1', 'left')) ship.angle -= ship.rotSpeed * runUpgrades.rotMult;
    if (isActionDown('p1', 'right')) ship.angle += ship.rotSpeed * runUpgrades.rotMult;
    if (isActionDown('p1', 'up')) {
      const thrustMult = ((runShipId === 'warden') ? 0.5 : 1.0) * runUpgrades.thrustMult;
      ship.vx += Math.cos(ship.angle) * ship.thrust * thrustMult;
      ship.vy += Math.sin(ship.angle) * ship.thrust * thrustMult;
    }
  }

  applyGravity(ship);

  // Magnet powerup
  if (magnetTimer > 0) {
    for (const e of enemies) {
      const dx = ship.x - e.x, dy = ship.y - e.y, dist = Math.hypot(dx, dy);
      if (dist > 20 && dist < 800) { e.vx += (dx / dist) * 0.3; e.vy += (dy / dist) * 0.3; }
    }
  }

  ship.x += ship.vx; ship.y += ship.vy;

  // Tracking
  const frameDist = Math.hypot(ship.x - prevPosX, ship.y - prevPosY);
  userProfile.totalDistance += frameDist;
  prevPosX = ship.x; prevPosY = ship.y;
  curVel = Math.hypot(ship.vx, ship.vy);
  if (curVel > maxVelocityThisRun) maxVelocityThisRun = curVel;

  checkAch('speed_demon_1'); checkAch('speed_demon_2'); checkAch('speed_demon_3'); checkAch('ludicrous_speed');
  if (curVel >= 18) brakeCheckStartFrame = runFrameCount;
  if (brakeCheckStartFrame >= 0 && curVel < 1) { checkAch('brake_check'); brakeCheckStartFrame = -1; }
  if (runShipId === 'vector' && curVel >= 15) { vectorHighSpeedFrames++; checkAch('velocity_addict'); } else if (runShipId === 'vector') vectorHighSpeedFrames = 0;
  if (runShipId === 'corvette' && (runFrameCount - lastCorvetteFireFrame) <= 25 && (runFrameCount - corvetteFireStartTime) >= 1800) checkAch('suppressive_fire');

  const cornerDist = 300;
  if (ship.x < cornerDist && ship.y < cornerDist) cornersVisited.add('TL');
  if (ship.x > WORLD_W - cornerDist && ship.y < cornerDist) cornersVisited.add('TR');
  if (ship.x < cornerDist && ship.y > WORLD_H - cornerDist) cornersVisited.add('BL');
  if (ship.x > WORLD_W - cornerDist && ship.y > WORLD_H - cornerDist) cornersVisited.add('BR');
  checkAch('deep_space_pioneer');

  if (nearPlanetCooldown > 0) nearPlanetCooldown--;
  for (const p of planets) {
    const d = Math.hypot(ship.x - p.x, ship.y - p.y) - p.radius - ship.radius;
    if (d > 0 && d < 15 && nearPlanetCooldown <= 0) { nearPlanetPasses++; nearPlanetCooldown = 60; checkAch('stunt_pilot'); }
    if (d > 0 && d < 5 && curVel > 12) checkAch('daredevil');
  }
  checkAch('thread_needle');

  const runSec = runElapsedMs / 1000;
  if (runSec >= 300) checkAch('survivor'); if (runSec >= 600) checkAch('endurance_pilot'); if (runSec >= 900) checkAch('immortal_legend');
  if (currentLives === 1) { if (lastLifeStartFrame < 0) lastLifeStartFrame = runFrameCount; checkAch('last_stand'); }
  if (currentLives > 1) wallBounceAt1Life = false;
  if (wallBounceAt1Life && wallBounceFrame >= 0 && (runFrameCount - wallBounceFrame) >= 1800) checkAch('narrow_escape');
  if (enemies.length > 0) checkAch('sitting_duck');
  if (runShipId === 'infiltrator') checkAch('mine_field');
  if (runShipId === 'swarm') checkAch('drone_strike');
  if (runFrameCount % 300 === 0) { checkAch('explorer'); checkAch('voyager'); saveProfile(); }

  // Wall bounce
  const bd = 0.75; let wb = false;
  if (ship.x < ship.radius) { ship.x = ship.radius; ship.vx = -ship.vx * bd; wb = true; }
  else if (ship.x > WORLD_W - ship.radius) { ship.x = WORLD_W - ship.radius; ship.vx = -ship.vx * bd; wb = true; }
  if (ship.y < ship.radius) { ship.y = ship.radius; ship.vy = -ship.vy * bd; wb = true; }
  else if (ship.y > WORLD_H - ship.radius) { ship.y = WORLD_H - ship.radius; ship.vy = -ship.vy * bd; wb = true; }
  if (wb && currentLives === 1) { wallBounceAt1Life = true; wallBounceFrame = runFrameCount; }

  // Planet collision (ship)
  if (handlePlanetCollision(ship, planetFromX, planetFromY)) return;

  // Enemy update
  const stasisMult = (stasisTimer > 0) ? 0.5 : 1.0;

  for (let j = enemies.length - 1; j >= 0; j--) {
    const e = enemies[j];
    if (e.hitFlash > 0) e.hitFlash--;
    if (e.healFlash > 0) e.healFlash--;
    const dx = ship.x - e.x, dy = ship.y - e.y, dist = Math.hypot(dx, dy);

    // Decoy attraction (co-op: enemies pick whichever ship is nearer and flying)
    let targetX = ship.x, targetY = ship.y, targetShip = ship;
    if (coopMode && ship2Active) {
      const d2 = Math.hypot(ship2.x - e.x, ship2.y - e.y);
      const shipDown = ship.downTimer > 0, ship2Down = ship2.downTimer > 0;
      if ((shipDown && !ship2Down) || (!shipDown && !ship2Down && d2 < dist)) {
        targetX = ship2.x; targetY = ship2.y; targetShip = ship2;
      }
    }
    for (const dec of decoys) {
      if (Math.hypot(e.x - dec.x, e.y - dec.y) < 500) { targetX = dec.x; targetY = dec.y; break; }
    }

    const tdx = targetX - e.x, tdy = targetY - e.y;
    const tdist = Math.hypot(tdx, tdy) || 1;
    const nx = tdx / tdist, ny = tdy / tdist;

    if (e.isBoss) {
      const bossSpec = BOSS_KINDS[e.bossKind] || BOSS_KINDS.dreadnought;
      e.angle = Math.atan2(tdy, tdx);
      if (!e.enraged && e.hp <= e.maxHp * 0.35) {
        e.enraged = true;
        e.fireTimer = Math.min(e.fireTimer, 45);
        e.addTimer = Math.min(e.addTimer, 120);
        if (gameSettings.screenShakeEnabled) screenShake = 30;
        showToast(`${bossSpec.name} ENRAGED`);
      }
      const bossAccel = (e.enraged ? bossSpec.accel * 1.35 : bossSpec.accel) * stasisMult;
      if (tdist > bossSpec.hoverMax) { e.vx += nx * bossAccel; e.vy += ny * bossAccel; }
      else if (tdist < bossSpec.hoverMin) { e.vx -= nx * bossAccel; e.vy -= ny * bossAccel; }
      else { e.vx += -ny * bossAccel * e.strafeDir; e.vy += nx * bossAccel * e.strafeDir; }

      e.fireTimer--;
      if (e.fireTimer <= 0) {
        fireBossBurst(e, { x: targetX, y: targetY });
        e.fireTimer = e.enraged ? Math.round(bossSpec.burstEvery * 0.55) : bossSpec.burstEvery;
      }

      e.addTimer--;
      if (e.addTimer <= 0) {
        e.addTimer = e.enraged ? Math.round(bossSpec.addEvery * 0.7) : bossSpec.addEvery;
        if (enemies.length < MAX_ENEMIES) {
          const ax = Math.max(20, Math.min(WORLD_W - 20, e.x + (runRng() - 0.5) * 160));
          const ay = Math.max(20, Math.min(WORLD_H - 20, e.y + (runRng() - 0.5) * 160));
          for (let a = 0; a < bossSpec.addCount; a++) {
            if (enemies.length >= MAX_ENEMIES) break;
            spawnEnemy(bossSpec.addType, ax, ay + a * 24);
          }
        }
      }
    } else if (e.type === 'miner') {
      e.angle = Math.atan2(tdy, tdx);
      if (tdist > 520) { e.vx += nx * e.thrust * stasisMult; e.vy += ny * e.thrust * stasisMult; }
      else if (tdist < 360) { e.vx -= nx * e.thrust * stasisMult; e.vy -= ny * e.thrust * stasisMult; }
      else {
        e.vx += -ny * e.thrust * 0.6 * e.strafeDir * stasisMult;
        e.vy += nx * e.thrust * 0.6 * e.strafeDir * stasisMult;
      }
      e.mineTimer--;
      if (e.mineTimer <= 0) {
        e.mineTimer = 220;
        if (enemyMines.length < MAX_ENEMY_MINES && !isInsidePlanet(e.x, e.y, 0)) {
          enemyMines.push({ x: e.x, y: e.y, radius: 13, life: 300, armTimer: 45, pulse: 0 });
        }
      }
    } else if (e.type === 'mender') {
      e.angle = Math.atan2(tdy, tdx);
      if (tdist > 560) { e.vx += nx * e.thrust * stasisMult; e.vy += ny * e.thrust * stasisMult; }
      else if (tdist < 400) { e.vx -= nx * e.thrust * stasisMult; e.vy -= ny * e.thrust * stasisMult; }
      else {
        e.vx += -ny * e.thrust * 0.55 * e.strafeDir * stasisMult;
        e.vy += nx * e.thrust * 0.55 * e.strafeDir * stasisMult;
      }
      e.healTimer--;
      if (e.healTimer <= 0) {
        e.healTimer = 120;
        let best = null, bestRatio = 1;
        for (const ally of enemies) {
          if (ally === e || ally.hp >= ally.maxHp) continue;
          if (Math.hypot(ally.x - e.x, ally.y - e.y) > 340) continue;
          const ratio = ally.hp / ally.maxHp;
          if (ratio < bestRatio) { bestRatio = ratio; best = ally; }
        }
        if (best) {
          best.hp = Math.min(best.maxHp, best.hp + 1);
          e.healFlash = 18;
          e.healTargetId = best.id;
          spawnHitSpark(best.x, best.y, '#44ff88');
        }
      }
    } else if (e.type === 'lancer') {
      e.angle = Math.atan2(tdy, tdx);
      if (tdist > 460) { e.vx += nx * e.thrust * stasisMult; e.vy += ny * e.thrust * stasisMult; }
      else if (tdist < 310) { e.vx -= nx * e.thrust * stasisMult; e.vy -= ny * e.thrust * stasisMult; }
      else {
        e.vx += -ny * e.thrust * 0.65 * e.strafeDir * stasisMult;
        e.vy += nx * e.thrust * 0.65 * e.strafeDir * stasisMult;
      }

      if (e.aimTimer > 0) {
        e.aimTimer--;
        if (e.aimTimer === 0) fireAimedEnemyShot(e, { x: targetX, y: targetY }, 1, 0);
      } else {
        e.fireTimer--;
        if (e.fireTimer <= 0 && tdist < 760) {
          e.aimTimer = 30;
          e.fireTimer = 110 + Math.random() * 60;
        }
      }
    } else {
      // Chasers, splitters, and shards hunt their target across the whole sector.
      // Outside the target's detection range they fly slower but still close in.
      e.angle = Math.atan2(tdy, tdx);
      const detectRange = (targetShip && targetShip.detectionRange) || 1000;
      const pursuitMult = (tdist < detectRange) ? 1 : 0.55;
      e.vx += nx * e.thrust * pursuitMult * stasisMult;
      e.vy += ny * e.thrust * pursuitMult * stasisMult;

      // Steer around planets that block the direct path so they never stall.
      for (const p of planets) {
        const toPx = p.x - e.x, toPy = p.y - e.y;
        const toPd = Math.hypot(toPx, toPy) || 1;
        const contact = p.radius + e.radius;
        const avoidRange = contact + 120;
        if (toPd > avoidRange) continue;
        const ahead = (toPx * nx + toPy * ny) / toPd;
        const side = (nx * toPy - ny * toPx) >= 0 ? -1 : 1;
        if (ahead > 0.15) {
          const avoid = (1 - toPd / avoidRange) * ahead * 2.2;
          e.vx += (-ny * side) * e.thrust * avoid * stasisMult;
          e.vy += (nx * side) * e.thrust * avoid * stasisMult;
        }
        // Planet gravity can pin a craft to the surface. Boost it free.
        if (toPd < contact + 40) {
          const escape = (1 - (toPd - contact) / 40) * 2.5;
          e.vx -= (toPx / toPd) * e.thrust * escape * stasisMult;
          e.vy -= (toPy / toPd) * e.thrust * escape * stasisMult;
        }
      }
    }

    // Separation
    for (let k = 0; k < enemies.length; k++) {
      if (k === j) continue;
      const oe = enemies[k]; const sdx = e.x - oe.x, sdy = e.y - oe.y, sd = Math.hypot(sdx, sdy);
      if (sd < ENEMY_SEPARATION_DIST && sd > 0) { const pf = 0.15 * (1 - sd / ENEMY_SEPARATION_DIST); e.vx += sdx / sd * pf; e.vy += sdy / sd * pf; }
    }

    applyGravity(e);
    e.vx *= e.drag; e.vy *= e.drag;
    const sp = Math.hypot(e.vx, e.vy);
    const speedLimit = e.speedLimit || ENEMY_SPEED_LIMIT;
    if (sp > speedLimit) { e.vx = (e.vx / sp) * speedLimit; e.vy = (e.vy / sp) * speedLimit; }
    e.x += e.vx; e.y += e.vy;
    e.x = Math.max(e.radius, Math.min(WORLD_W - e.radius, e.x));
    e.y = Math.max(e.radius, Math.min(WORLD_H - e.radius, e.y));

    // Enemy planet collision
    for (const p of planets) {
      const pd = Math.hypot(e.x - p.x, e.y - p.y);
      if (pd < e.radius + p.radius && pd > 0) {
        const nx = (e.x - p.x) / pd, ny = (e.y - p.y) / pd;
        e.x = p.x + nx * (p.radius + e.radius + 1); e.y = p.y + ny * (p.radius + e.radius + 1);
        const dot = e.vx * nx + e.vy * ny; e.vx -= 2 * dot * nx * 0.5; e.vy -= 2 * dot * ny * 0.5;
      }
    }

    // Gravity well pull
    let killedByWell = false;
    for (const gw of gravityWells) {
      const gwdx = gw.x - e.x, gwdy = gw.y - e.y, gwd = Math.hypot(gwdx, gwdy);
      if (gwd < 400 && gwd > 10) {
        e.vx += (gwdx / gwd) * 0.4; e.vy += (gwdy / gwd) * 0.4;
                if (gwd < 30) { // core damage
          if (e.isBoss) {
            e.hp -= 6;
            e.hitFlash = 8;
            spawnHitSpark(e.x, e.y, '#aa66ff');
            if (e.hp <= 0) {
              enemies.splice(j, 1);
              handleEnemyKill(e, null);
              killedByWell = true;
            }
          } else {
            enemies.splice(j, 1);
            handleEnemyKill(e, null);
            killedByWell = true;
          }
          break;
        }
      }
    }
    if (killedByWell) continue;

    // Ship collision
    if (ship.downTimer <= 0 && ship.invulnTimer <= 0 && Math.hypot(ship.x - e.x, ship.y - e.y) < ship.radius + e.radius) {
      if (gameSettings.screenShakeEnabled) screenShake = 45;
      if (consumeShield()) {
        shieldAbsorbsThisRun++;
        ship.shieldRing = 22;
        checkAch('tank');
        if (e.isBoss) {
          e.hp -= 10; e.hitFlash = 10;
          spawnHitSpark(e.x, e.y, '#ff66aa');
          showToast(`SHIELD RAMMED ${(BOSS_KINDS[e.bossKind] || BOSS_KINDS.dreadnought).name}`);
          if (e.hp <= 0) {
            enemies.splice(j, 1);
            handleEnemyKill(e, null);
            completeAch('kamikaze');
          } else {
            const away = Math.atan2(ship.y - e.y, ship.x - e.x);
            ship.x = e.x + Math.cos(away) * (e.radius + ship.radius + 6);
            ship.y = e.y + Math.sin(away) * (e.radius + ship.radius + 6);
          }
        } else {
          enemies.splice(j, 1);
          showToast('SHIELD ABSORBED — ENEMY DESTROYED');
          handleEnemyKill(e, null);
          completeAch('kamikaze');
        }
      } else { if (handleDamageTaken(ship)) return; }
      updateLivesHUD();
      continue;
    }

    // Ship 2 collision (co-op)
    if (coopMode && ship2Active) {
      const dist2 = Math.hypot(ship2.x - e.x, ship2.y - e.y);
      if (ship2.downTimer <= 0 && ship2.invulnTimer <= 0 && dist2 < ship2.radius + e.radius) {
        if (gameSettings.screenShakeEnabled) screenShake = 45;
        if (consumeShield()) {
          shieldAbsorbsThisRun++;
          ship2.shieldRing = 22;
          checkAch('tank');
          if (e.isBoss) {
            e.hp -= 10; e.hitFlash = 10;
            spawnHitSpark(e.x, e.y, '#ff66aa');
            showToast(`SHIELD RAMMED ${(BOSS_KINDS[e.bossKind] || BOSS_KINDS.dreadnought).name}`);
            if (e.hp <= 0) {
              enemies.splice(j, 1);
              handleEnemyKill(e, null);
              completeAch('kamikaze');
            } else {
              const away = Math.atan2(ship2.y - e.y, ship2.x - e.x);
              ship2.x = e.x + Math.cos(away) * (e.radius + ship2.radius + 6);
              ship2.y = e.y + Math.sin(away) * (e.radius + ship2.radius + 6);
            }
          } else {
            enemies.splice(j, 1);
            showToast('SHIELD ABSORBED — ENEMY DESTROYED');
            handleEnemyKill(e, null);
            completeAch('kamikaze');
          }
        } else { if (handleDamageTaken(ship2)) return; }
        updateLivesHUD();
      }
    }
  }

  ship.x = Math.max(ship.radius, Math.min(WORLD_W - ship.radius, ship.x));
  ship.y = Math.max(ship.radius, Math.min(WORLD_H - ship.radius, ship.y));
  if (ship.cooldown > 0) ship.cooldown--;
  trail.push({ x: ship.x, y: ship.y }); if (trail.length > TRAIL_MAX) trail.shift();

  // ── Ship 2 physics (co-op only): movement, gravity, walls, planets ──
  if (coopMode && ship2Active) {
    const planetFrom2X = ship2.x, planetFrom2Y = ship2.y;
    if (ship2.downTimer <= 0) {
      if (isActionDown('p2', 'left')) ship2.angle -= ship2.rotSpeed * runUpgrades.rotMult;
      if (isActionDown('p2', 'right')) ship2.angle += ship2.rotSpeed * runUpgrades.rotMult;
      if (isActionDown('p2', 'up')) {
        const thrustMult = ((runShipId === 'warden') ? 0.5 : 1.0) * runUpgrades.thrustMult;
        ship2.vx += Math.cos(ship2.angle) * ship2.thrust * thrustMult;
        ship2.vy += Math.sin(ship2.angle) * ship2.thrust * thrustMult;
      }
    }
    applyGravity(ship2);

    if (magnetTimer > 0) {
      for (const e of enemies) {
        const dx = ship2.x - e.x, dy = ship2.y - e.y, dist = Math.hypot(dx, dy);
        if (dist > 20 && dist < 800) { e.vx += (dx / dist) * 0.3; e.vy += (dy / dist) * 0.3; }
      }
    }

    ship2.x += ship2.vx; ship2.y += ship2.vy;

    const bd2 = 0.75;
    if (ship2.x < ship2.radius) { ship2.x = ship2.radius; ship2.vx = -ship2.vx * bd2; }
    else if (ship2.x > WORLD_W - ship2.radius) { ship2.x = WORLD_W - ship2.radius; ship2.vx = -ship2.vx * bd2; }
    if (ship2.y < ship2.radius) { ship2.y = ship2.radius; ship2.vy = -ship2.vy * bd2; }
    else if (ship2.y > WORLD_H - ship2.radius) { ship2.y = WORLD_H - ship2.radius; ship2.vy = -ship2.vy * bd2; }

    if (handlePlanetCollision(ship2, planetFrom2X, planetFrom2Y)) return;

    ship2.x = Math.max(ship2.radius, Math.min(WORLD_W - ship2.radius, ship2.x));
    ship2.y = Math.max(ship2.radius, Math.min(WORLD_H - ship2.radius, ship2.y));
    if (ship2.cooldown > 0) ship2.cooldown--;
    trail2.push({ x: ship2.x, y: ship2.y }); if (trail2.length > TRAIL_MAX) trail2.shift();
  }

  // ── Bullet update ──
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];

    // Homing (Swarm)
    if (b.isHoming) {
      let closest = null, cd = Infinity;
      enemies.forEach(e => { const d = Math.hypot(b.x - e.x, b.y - e.y); if (d < cd) { cd = d; closest = e; } });
      if (closest && cd < 600) {
        const da = Math.atan2(closest.y - b.y, closest.x - b.x);
        const ca = Math.atan2(b.vy, b.vx);
        let diff = da - ca; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
        const turnRate = 0.04;
        const newAngle = ca + Math.sign(diff) * Math.min(Math.abs(diff), turnRate);
        const spd = Math.hypot(b.vx, b.vy);
        b.vx = Math.cos(newAngle) * spd; b.vy = Math.sin(newAngle) * spd;
      }
    }

    // Gravity bomb detonation
    if (b.isGravBomb) {
      b.gravDetonateTimer--;
      if (b.gravDetonateTimer <= 0) {
        // Count enemies in range for achievement
        let caught = 0;
        enemies.forEach(e => { if (Math.hypot(b.x - e.x, b.y - e.y) < 400) caught++; });
        if (caught > gravityWellEnemiesCaught) gravityWellEnemiesCaught = caught;
        checkAch('singularity_trap');

        gravityWells.push({ x: b.x, y: b.y, life: 300 }); // 5 seconds
        bullets.splice(i, 1);
        if (gameSettings.screenShakeEnabled) screenShake = 15;
        continue;
      }
    }

    if (!b.isMine) { b.x += b.vx; b.y += b.vy; }
    b.life--;

    let removed = false;
    const hitRadius = b.isMine ? 40 : b.isBeam ? 24 : (b.isGravBomb ? 20 : 15);

    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      if (b.hitIds.has(e.id)) continue;
      if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + hitRadius) {
        b.hitIds.add(e.id);
        if (!b.hasHit) { b.hasHit = true; runShotsHit++; }
        e.hp -= (b.damage || 1);
        e.hitFlash = 6;
        if (e.hp > 0) {
          spawnHitSpark(e.x, e.y, e.color);
          if (!b.isBeam) { bullets.splice(i, 1); removed = true; }
          break;
        }
        enemies.splice(j, 1);
        handleEnemyKill(e, b);
        if (!b.isBeam) { bullets.splice(i, 1); removed = true; }
        break;
      }
    }
    if (removed) continue;

    // Beam: only map boundaries
    if (b.isBeam) {
      if (b.life <= 0 || b.x < 0 || b.x > WORLD_W || b.y < 0 || b.y > WORLD_H) bullets.splice(i, 1);
      continue;
    }

    // Ricochet bouncing
    if (b.isRicochet) {
      let bounced = false;
      // Wall bounce
      if (b.x < 0 && b.bounces < 3) { b.x = 0; b.vx = -b.vx; b.bounces++; bounced = true; }
      if (b.x > WORLD_W && b.bounces < 3) { b.x = WORLD_W; b.vx = -b.vx; b.bounces++; bounced = true; }
      if (b.y < 0 && b.bounces < 3) { b.y = 0; b.vy = -b.vy; b.bounces++; bounced = true; }
      if (b.y > WORLD_H && b.bounces < 3) { b.y = WORLD_H; b.vy = -b.vy; b.bounces++; bounced = true; }
      // Planet bounce
      if (!bounced) {
        for (const p of planets) {
          const pd = Math.hypot(b.x - p.x, b.y - p.y);
          if (pd > 0 && pd < p.radius && b.bounces < 3) {
            const nx = (b.x - p.x) / pd, ny = (b.y - p.y) / pd;
            const dot = b.vx * nx + b.vy * ny;
            b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny;
            b.x = p.x + nx * (p.radius + 2); b.y = p.y + ny * (p.radius + 2);
            b.bounces++; bounced = true; break;
          }
        }
      }
      if (b.life <= 0 || (b.bounces >= 3 && (b.x < 0 || b.x > WORLD_W || b.y < 0 || b.y > WORLD_H))) {
        consecutiveHitsNoMiss = 0; bullets.splice(i, 1);
      }
      continue;
    }

    // Normal bullet planet/boundary check
    let hitP = false;
    for (const p of planets) { if (Math.hypot(b.x - p.x, b.y - p.y) < p.radius) { hitP = true; break; } }
    if (hitP || b.life <= 0 || b.x < 0 || b.x > WORLD_W || b.y < 0 || b.y > WORLD_H) {
      consecutiveHitsNoMiss = 0; bullets.splice(i, 1);
    }
  }

  // ── Turret update (Architect) ──
  for (let i = turrets.length - 1; i >= 0; i--) {
    const t = turrets[i]; t.life--; t.cooldown--;
    if (t.life <= 0) { turrets.splice(i, 1); continue; }
    if (t.cooldown <= 0) {
      let closest = null, cd = Infinity;
      enemies.forEach(e => { const d = Math.hypot(t.x - e.x, t.y - e.y); if (d < 300 && d < cd) { cd = d; closest = e; } });
      if (closest) {
        const a = Math.atan2(closest.y - t.y, closest.x - t.x);
        turretBullets.push({ x: t.x, y: t.y, vx: Math.cos(a) * 10, vy: Math.sin(a) * 10, life: 40, damage: 1 + runUpgrades.damageBonus });
        t.cooldown = 30;
      }
    }
  }

  updateEnemyBullets();
  updateEnemyMines();

  for (let i = turretBullets.length - 1; i >= 0; i--) {
    const tb = turretBullets[i]; tb.x += tb.vx; tb.y += tb.vy; tb.life--;
    let hit = false;
    for (let j = enemies.length - 1; j >= 0; j--) {
      if (Math.hypot(tb.x - enemies[j].x, tb.y - enemies[j].y) < 20) {
        const e = enemies[j];
        e.hp -= (tb.damage || 1);
        e.hitFlash = 6;
        if (e.hp <= 0) {
          enemies.splice(j, 1);
          handleEnemyKill(e, null);
        } else {
          spawnHitSpark(e.x, e.y, e.color);
        }
        hit = true;
        break;
      }
    }
    if (hit || tb.life <= 0) turretBullets.splice(i, 1);
  }

  // ── Decoy update (Mirage) ──
  for (let i = decoys.length - 1; i >= 0; i--) { decoys[i].life--; if (decoys[i].life <= 0) decoys.splice(i, 1); }

  // ── Gravity well update (Orbit) ──
  for (let i = gravityWells.length - 1; i >= 0; i--) { gravityWells[i].life--; if (gravityWells[i].life <= 0) gravityWells.splice(i, 1); }

  // ── Scrap pickup update (Vulture) ──
  for (let i = scrapPickups.length - 1; i >= 0; i--) {
    const sp = scrapPickups[i]; sp.life--;
    if (sp.life <= 0) { scrapPickups.splice(i, 1); continue; }
    const gotIt = Math.hypot(ship.x - sp.x, ship.y - sp.y) < ship.radius + 15 * runUpgrades.pickupRadiusMult ||
      (coopMode && ship2Active && Math.hypot(ship2.x - sp.x, ship2.y - sp.y) < ship2.radius + 15 * runUpgrades.pickupRadiusMult);
    if (gotIt) {
      scrapCollected++;
      if (sp.isPowerup) {
        const ul = POWERUP_CATALOG.filter(p => userProfile.unlockedPowerups.includes(p.id) && !p.comingSoon);
        if (ul.length > 0) {
          const chosen = ul[Math.floor(Math.random() * ul.length)];
          pickupMapItem(chosen.id);
        }
      }
      score += Math.round(10 * runUpgrades.scoreMult);
      scrapPickups.splice(i, 1);
    }
  }

  // ── Elite reward drop collection ──
  for (let i = eliteDrops.length - 1; i >= 0; i--) {
    const d = eliteDrops[i];
    d.pulse = (d.pulse + 0.08) % (Math.PI * 2);
    d.life--;
    if (d.life <= 0) { eliteDrops.splice(i, 1); continue; }
    const grabRadius = ship.radius + 20 * runUpgrades.pickupRadiusMult;
    const gotIt = Math.hypot(ship.x - d.x, ship.y - d.y) < grabRadius ||
      (coopMode && ship2Active && Math.hypot(ship2.x - d.x, ship2.y - d.y) < ship2.radius + 20 * runUpgrades.pickupRadiusMult);
    if (gotIt) { collectEliteDrop(d); eliteDrops.splice(i, 1); }
  }

  // ── Pickup collection ──
  for (let i = mapPickups.length - 1; i >= 0; i--) {
    const pk = mapPickups[i]; pk.pulse = (pk.pulse + 0.06) % (Math.PI * 2);
    const gotIt = Math.hypot(ship.x - pk.x, ship.y - pk.y) < ship.radius + 18 * runUpgrades.pickupRadiusMult ||
      (coopMode && ship2Active && Math.hypot(ship2.x - pk.x, ship2.y - pk.y) < ship2.radius + 18 * runUpgrades.pickupRadiusMult);
    // Keep the pickup on the map if there is no free powerup slot.
    if (gotIt && pickupMapItem(pk.id)) mapPickups.splice(i, 1);
  }

  // Camera(s) — in co-op each player gets their own half-width viewport
  const camViewW = coopMode ? viewW / 2 : viewW;
  cam.x = Math.max(0, Math.min(WORLD_W - camViewW, ship.x - camViewW / 2));
  cam.y = Math.max(0, Math.min(WORLD_H - viewH, ship.y - viewH / 2));
  if (coopMode && ship2Active) {
    cam2.x = Math.max(0, Math.min(WORLD_W - camViewW, ship2.x - camViewW / 2));
    cam2.y = Math.max(0, Math.min(WORLD_H - viewH, ship2.y - viewH / 2));
  }
  // HUD
  hudScore.textContent = score;
  contractProgress('score', score);
  contractProgress('wave', waveNumber);
  hudVel.textContent = curVel.toFixed(1);
  hudPos.textContent = `${Math.floor(ship.x)} , ${Math.floor(ship.y)}`;
  hudWave.textContent = waveNumber;
  hudHostiles.textContent = enemies.length + waveSpawnQueue.length;
  if (gameSettings.showRunTimer) {
    const totalSec = Math.floor(runElapsedMs / 1000);
    hudTimer.textContent = `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`;
  }

  const boss = enemies.find(e => e.isBoss);
  waveModifierEl.classList.toggle('boss-active', !!boss);
  if (boss) {
    bossHud.classList.remove('hidden');
    bossHud.classList.toggle('enraged', !!boss.enraged);
    bossHud.classList.toggle('sentinel', boss.bossKind === 'sentinel');
    const bossName = (BOSS_KINDS[boss.bossKind] || BOSS_KINDS.dreadnought).name;
    bossNameEl.textContent = boss.enraged ? `${bossName} — ENRAGED` : bossName;
    bossBarFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
  } else {
    bossHud.classList.add('hidden');
  }
}




// ══════════════════════════════════════════
//  TOAST
// ══════════════════════════════════════════
let toastTimeout = null, lastToastMsg = '', lastToastAt = 0;

function isBlockingUiOpen() {
  if (launcherScreen && !launcherScreen.classList.contains('hidden')) return true;
  return ['achievements-modal', 'codex-modal', 'leaderboard-modal', 'archive-modal', 'settings-modal', 'gameover-modal', 'quit-summary-modal', 'reward-modal', 'shop-screen', 'upgrade-modal', 'pause-modal']
    .some(id => { const el = document.getElementById(id); return el && !el.classList.contains('hidden'); });
}

function hideToast() {
  if (toastTimeout) { clearTimeout(toastTimeout); toastTimeout = null; }
  const el = document.getElementById('shop-toast');
  if (el) el.classList.remove('show');
}
function showToast(msg) {
  // Suppress identical messages raised every frame (e.g. inventory full).
  const now = Date.now();
  if (msg === lastToastMsg && now - lastToastAt < 1500) return;
  lastToastMsg = msg; lastToastAt = now;
  const el = document.getElementById('shop-toast');
  el.textContent = msg; el.classList.add('show');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('show'), 2200);
}


// ══════════════════════════════════════════
//  SHOP UI
// ══════════════════════════════════════════
function openShop() { renderShop(); document.getElementById('shopTokenVault').textContent = `${userProfile.tokens} Tokens`; launcherScreen.classList.add('hidden'); shopScreen.classList.remove('hidden'); }
function closeShop() { shopScreen.classList.add('hidden'); launcherScreen.classList.remove('hidden'); updateAchBadge(); }

// Close the first open launcher menu. Returns true when one was closed.
function closeOpenMenu() {
  if (!settingsModal.classList.contains('hidden')) { settingsModal.classList.add('hidden'); return true; }
  if (!achievementsModal.classList.contains('hidden')) { achievementsModal.classList.add('hidden'); updateAchBadge(); return true; }
  if (!codexModal.classList.contains('hidden')) { codexModal.classList.add('hidden'); return true; }
  if (!leaderboardModal.classList.contains('hidden')) { leaderboardModal.classList.add('hidden'); return true; }
  if (!archiveModal.classList.contains('hidden')) { archiveModal.classList.add('hidden'); return true; }
  if (!shopScreen.classList.contains('hidden')) { closeShop(); return true; }
  return false;
}

// Click on the dark backdrop to close a menu.
[settingsModal, achievementsModal, codexModal, leaderboardModal, archiveModal].forEach(modal => {
  modal.addEventListener('mousedown', e => { if (e.target === modal) closeOpenMenu(); });
});
function refreshShopBalance() { document.getElementById('shopTokenVault').textContent = `${userProfile.tokens} Tokens`; }

document.querySelectorAll('.shop-tab').forEach(tab => {
  tab.addEventListener('click', () => { document.querySelectorAll('.shop-tab').forEach(t => t.classList.remove('active')); document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active')); tab.classList.add('active'); document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active'); });
});

function renderShop() { renderShips(); renderModules(); renderPowerups(); renderCosmetics(); }

function renderModules() {
  const cfg = SHIP_CATALOG.find(s => s.id === userProfile.equippedShip) || SHIP_CATALOG[0];
  document.getElementById('modules-ship-name').textContent = cfg.name.toUpperCase();
  const grid = document.getElementById('modules-grid');
  grid.innerHTML = MODULE_CATALOG.map(m => {
    const lv = getModuleLevel(m.id);
    const maxed = lv >= m.maxLevel;
    const cost = maxed ? 0 : m.costs[lv];
    const canAfford = userProfile.tokens >= cost;
    const pips = '●'.repeat(lv) + '○'.repeat(m.maxLevel - lv);
    let bh, cc = 'powerup-card';
    if (maxed) {
      bh = `<button class="powerup-btn unlocked-pu" disabled>✓ Max Level</button>`;
      cc += ' unlocked';
    } else if (canAfford) {
      bh = `<button class="powerup-btn buy-pu" onclick="buyModule('${m.id}')">Upgrade — ${cost} T</button>`;
    } else {
      bh = `<button class="powerup-btn cant-afford-pu" disabled>Need ${cost} T</button>`;
    }
    return `<div class="${cc}">
      <span class="powerup-icon">${m.icon}</span>
      <div class="powerup-name">${m.name}</div>
      <div class="powerup-effect">${m.effect}</div>
      <div class="module-level">LEVEL <span>${pips}</span> ${lv}/${m.maxLevel}</div>
      ${bh}
    </div>`;
  }).join('');
}

function shipGoalValue(goal) {
  return goal.stat === 'bossKills' ? (userProfile.bossKills || 0) : (userProfile[goal.stat] || 0);
}

function checkShipUnlockGoals(silent = false) {
  let changed = false;
  for (const cfg of SHIP_CATALOG) {
    const goal = SHIP_UNLOCK_GOALS[cfg.id];
    if (!goal || userProfile.ownedShips.includes(cfg.id)) continue;
    if (shipGoalValue(goal) >= goal.target) {
      userProfile.ownedShips.push(cfg.id);
      changed = true;
      if (!silent) showToast(`${cfg.name.replace(/^The /, '').toUpperCase()} UNLOCKED — GOAL COMPLETE`);
    }
  }
  if (changed) saveProfile();
  return changed;
}

function renderShips() {
  checkShipUnlockGoals(true);
  const grid = document.getElementById('ships-grid');
  grid.innerHTML = SHIP_CATALOG.map(cfg => {
    const owned = userProfile.ownedShips.includes(cfg.id);
    const equipped = userProfile.equippedShip === cfg.id;
    const canAfford = userProfile.tokens >= cfg.price;
    let pt, pc, bh, cc;

    if (cfg.comingSoon) {
      pt = 'SOON'; pc = 'price-soon'; bh = ''; cc = 'ship-card coming-soon-card';
    } else if (equipped) {
      pt = 'EQUIPPED'; pc = 'price-equipped';
      bh = `<button class="ship-buy-btn equipped-btn" disabled>✓ Active</button>`;
      cc = 'ship-card selected-ship';
    } else if (owned) {
      pt = 'OWNED'; pc = 'price-owned';
      bh = `<button class="ship-buy-btn equip" onclick="equipShip('${cfg.id}')">Equip</button>`;
      cc = 'ship-card owned';
    } else if (cfg.price === 0) {
      pt = 'FREE'; pc = 'price-free';
      bh = `<button class="ship-buy-btn equip" onclick="buyAndEquipShip('${cfg.id}',0)">Acquire & Equip</button>`;
      cc = 'ship-card';
    } else if (canAfford) {
      pt = `${cfg.price} T`; pc = 'price-token';
      bh = `<button class="ship-buy-btn buy" onclick="buyAndEquipShip('${cfg.id}',${cfg.price})">Purchase — ${cfg.price} T</button>`;
      cc = 'ship-card';
    } else {
      pt = `${cfg.price} T`; pc = 'price-token';
      bh = `<button class="ship-buy-btn cant-afford" disabled>Insufficient Tokens</button>`;
      cc = 'ship-card';
    }

    const unique = cfg.unique ? `<div class="ship-unique">★ ${cfg.unique}</div>` : '';
    const range = cfg.bulletLife === 9999 ? '∞' : cfg.bulletLife + 'f';
    const spread = cfg.bulletCount > 1 ? cfg.bulletCount + ' pellets' : 'Single';
    const goal = SHIP_UNLOCK_GOALS[cfg.id];
    const goalHtml = (!owned && goal)
      ? `<div class="ship-goal">🔓 UNLOCK GOAL: <b>${goal.label}</b> — ${Math.min(shipGoalValue(goal), goal.target)}/${goal.target}</div>`
      : '';

    return `<div class="${cc}">
      <div class="ship-card-header">
        <div class="ship-name"><span class="ship-color-dot" style="background:${cfg.color};color:${cfg.color}">⬤</span>${cfg.name}</div>
        <span class="ship-price-tag ${pc}">${pt}</span>
      </div>
      <div class="ship-desc">"${cfg.desc}"</div>
      <div class="ship-lives">❤ Lives: ${cfg.lives}</div>
      <div class="ship-weapon-badge">⚡ ${cfg.weapon}</div>
      ${unique}
      <div class="ship-stats">
        <div class="stat-row">COOLDOWN: <span>${cfg.cooldownMax}f</span></div>
        <div class="stat-row">RECOIL: <span>${cfg.recoilBase}</span></div>
        <div class="stat-row">RANGE: <span>${range}</span></div>
        <div class="stat-row">SPREAD: <span>${spread}</span></div>
      </div>
      ${goalHtml}
      ${bh}
    </div>`;
  }).join('');
}

function buyAndEquipShip(id, price) { if (userProfile.tokens < price) { showToast('INSUFFICIENT TOKENS'); return; } userProfile.tokens -= price; if (!userProfile.ownedShips.includes(id)) userProfile.ownedShips.push(id); userProfile.equippedShip = id; saveProfile(); refreshShopBalance(); renderShips(); showToast(`${(SHIP_CATALOG.find(s => s.id === id) || {}).name?.toUpperCase() || 'SHIP'} EQUIPPED`); checkAch('completionist'); }
function equipShip(id) { userProfile.equippedShip = id; saveProfile(); renderShips(); showToast(`${(SHIP_CATALOG.find(s => s.id === id) || {}).name?.toUpperCase() || 'SHIP'} EQUIPPED`); }

function renderPowerups() {
  const grid = document.getElementById('powerups-grid');
  grid.innerHTML = POWERUP_CATALOG.map(pu => {
    const unlocked = userProfile.unlockedPowerups.includes(pu.id);
    const canAfford = userProfile.tokens >= pu.price;
    let bh, cc;

    if (pu.comingSoon) {
      bh = `<button class="powerup-btn soon-pu" disabled>Coming Soon</button>`;
      cc = 'powerup-card coming-soon-card';
    } else if (unlocked) {
      bh = `<button class="powerup-btn unlocked-pu" disabled>✓ In Pool</button>`;
      cc = 'powerup-card unlocked';
    } else if (canAfford) {
      bh = `<button class="powerup-btn buy-pu" onclick="buyPowerup('${pu.id}',${pu.price})">Unlock — ${pu.price} T</button>`;
      cc = 'powerup-card';
    } else {
      bh = `<button class="powerup-btn cant-afford-pu" disabled>Need ${pu.price} T</button>`;
      cc = 'powerup-card';
    }

    return `<div class="${cc}">
      <span class="powerup-icon">${pu.icon}</span>
      <div class="powerup-name">${pu.name}</div>
      <div class="powerup-effect">${pu.effect}</div>
      <div class="powerup-price">${pu.price} T</div>
      ${bh}
    </div>`;
  }).join('');
}

function buyPowerup(id, price) { if (userProfile.tokens < price) { showToast('INSUFFICIENT TOKENS'); return; } userProfile.tokens -= price; if (!userProfile.unlockedPowerups.includes(id)) userProfile.unlockedPowerups.push(id); saveProfile(); refreshShopBalance(); renderPowerups(); showToast(`${(POWERUP_CATALOG.find(p => p.id === id) || {}).name?.toUpperCase() || 'POWERUP'} UNLOCKED`); checkAch('completionist'); }

function cosmeticCard(item, kind) {
  const isTrail = kind === 'trail';
  const ownedList = isTrail ? userProfile.ownedTrails : userProfile.ownedHulls;
  const equipped = (isTrail ? userProfile.equippedTrail : userProfile.equippedHull) === item.id;
  const owned = item.free || ownedList.includes(item.id);
  const excl = item.exclusive;
  const equipFn = isTrail ? 'equipTrail' : 'equipHull';
  const buyFn = isTrail ? 'buyTrail' : 'buyHull';

  if (excl && !owned) {
    return `<div class="cosmetic-card" style="border-color:rgba(255,170,0,0.2);opacity:0.4;">
      <div class="cosmetic-icon">🔒</div>
      <div class="cosmetic-name">${item.name}</div>
      <div class="cosmetic-price" style="color:#ffaa00;">ACHIEVEMENT EXCLUSIVE</div>
      <button class="cosmetic-btn cant-cos" disabled>Locked</button>
    </div>`;
  }

  let bh;
  if (equipped) bh = `<button class="cosmetic-btn equipped-cos-btn" disabled>✓ Active</button>`;
  else if (owned) bh = `<button class="cosmetic-btn equip-cos" onclick="${equipFn}('${item.id}')">Equip</button>`;
  else if (userProfile.tokens >= item.price) bh = `<button class="cosmetic-btn buy-cos" onclick="${buyFn}('${item.id}',${item.price})">Buy — ${item.price} T</button>`;
  else bh = `<button class="cosmetic-btn cant-cos" disabled>Need ${item.price} T</button>`;

  const exclusiveTag = excl ? '<div style="font-size:8px;color:#ffaa00;letter-spacing:0.1em;margin-bottom:4px;">★ EXCLUSIVE</div>' : '';
  const priceLabel = item.free ? 'Free' : excl ? 'Achievement' : item.price + ' T';
  const stateClass = equipped ? 'equipped-cos' : owned ? 'owned-cos' : '';

  return `<div class="cosmetic-card ${stateClass}">
    <div class="cosmetic-icon">${item.icon}</div>
    <div class="cosmetic-name">${item.name}</div>
    ${exclusiveTag}
    <div class="cosmetic-price">${priceLabel}</div>
    ${bh}
  </div>`;
}

function renderCosmetics() {
  document.getElementById('trails-grid').innerHTML = TRAIL_CATALOG.map(t => cosmeticCard(t, 'trail')).join('');
  document.getElementById('hulls-grid').innerHTML = HULL_CATALOG.map(h => cosmeticCard(h, 'hull')).join('');
}

function buyTrail(id, price) { if (userProfile.tokens < price) return showToast('INSUFFICIENT TOKENS'); userProfile.tokens -= price; if (!userProfile.ownedTrails.includes(id)) userProfile.ownedTrails.push(id); userProfile.equippedTrail = id; saveProfile(); refreshShopBalance(); renderCosmetics(); showToast('TRAIL EQUIPPED'); checkAch('completionist'); }
function equipTrail(id) { userProfile.equippedTrail = id; saveProfile(); renderCosmetics(); showToast('TRAIL EQUIPPED'); }
function buyHull(id, price) { if (userProfile.tokens < price) return showToast('INSUFFICIENT TOKENS'); userProfile.tokens -= price; if (!userProfile.ownedHulls.includes(id)) userProfile.ownedHulls.push(id); userProfile.equippedHull = id; saveProfile(); refreshShopBalance(); renderCosmetics(); showToast('HULL EQUIPPED'); checkAch('completionist'); }
function equipHull(id) { userProfile.equippedHull = id; saveProfile(); renderCosmetics(); showToast('HULL EQUIPPED'); }


// ══════════════════════════════════════════
//  GAME LOOP
// ══════════════════════════════════════════
let fpsFrames = 0, fpsSince = 0;
function loop(now) {
  if (!lastFrameTime) lastFrameTime = now;
  const frameTime = Math.min(now - lastFrameTime, MAX_FRAME_MS);
  lastFrameTime = now;

  if (gameSettings.showFps) {
    fpsFrames++;
    if (!fpsSince) fpsSince = now;
    else if (now - fpsSince >= 500) {
      if (hudFps) hudFps.textContent = Math.round((fpsFrames * 1000) / (now - fpsSince));
      fpsFrames = 0; fpsSince = now;
    }
  } else { fpsFrames = 0; fpsSince = 0; }

  if (!isPaused && !isChoosingUpgrade) {
    accumulator += frameTime;
    let steps = 0;
    while (accumulator >= FIXED_STEP_MS && steps < MAX_STEPS_PER_FRAME) {
      update();
      accumulator -= FIXED_STEP_MS;
      steps++;
    }
    // Drop excess backlog after a long stall instead of fast-forwarding.
    if (steps === MAX_STEPS_PER_FRAME) accumulator = 0;
    draw();
  }
  touchShowPad();

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
