// ══════════════════════════════════════════
//  GAME SETTINGS
// ══════════════════════════════════════════
let gameSettings = {
  thrust: 0.10,
  rotSpeed: 0.075,
  mapSize: 5000,
  planetCount: 40,
  screenShakeEnabled: true
};

function loadSettings() {
  const stored = localStorage.getItem('deltav_settings');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      gameSettings = Object.assign(gameSettings, parsed);
    } catch(e) { console.error('Settings load failed', e); }
  }
}

function saveSettings() {
  localStorage.setItem('deltav_settings', JSON.stringify(gameSettings));
}

loadSettings();

document.getElementById('thrustSlider').value = gameSettings.thrust;
document.getElementById('thrustValue').textContent = gameSettings.thrust.toFixed(2);
document.getElementById('rotationSlider').value = gameSettings.rotSpeed;
document.getElementById('rotationValue').textContent = gameSettings.rotSpeed.toFixed(3);
document.getElementById('mapSizeSlider').value = gameSettings.mapSize;
document.getElementById('mapSizeValue').textContent = gameSettings.mapSize;
document.getElementById('planetsSlider').value = gameSettings.planetCount;
document.getElementById('planetsValue').textContent = gameSettings.planetCount;
document.getElementById('screenShakeToggle').checked = gameSettings.screenShakeEnabled;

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

document.getElementById('mapSizeSlider').addEventListener('input', (e) => {
  gameSettings.mapSize = parseInt(e.target.value);
  document.getElementById('mapSizeValue').textContent = gameSettings.mapSize;
  saveSettings();
});

document.getElementById('planetsSlider').addEventListener('input', (e) => {
  gameSettings.planetCount = parseInt(e.target.value);
  document.getElementById('planetsValue').textContent = gameSettings.planetCount;
  saveSettings();
});

document.getElementById('screenShakeToggle').addEventListener('change', (e) => {
  gameSettings.screenShakeEnabled = e.target.checked;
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
function saveBindings() { localStorage.setItem('deltav_bindings', JSON.stringify(controlBindings)); }
loadBindings();

function getBindingScheme(player) {
  return coopMode ? controlBindings.coop[player] : controlBindings.solo;
}
function isActionDown(player, action) {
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

document.getElementById('gameModeSelect').addEventListener('change', renderControlsConfig);
renderControlsConfig();

function updateControlsOverlay() {
  const el = document.getElementById('controls');
  if (coopMode) {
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


// ══════════════════════════════════════════
//  SHIP DEFINITIONS
// ══════════════════════════════════════════
const SHIP_CATALOG = [
  {
    id: 'apex', name: 'The Apex Interceptor',
    desc: 'The standard-issue vanguard fighter. Balanced, reliable, tuned for basic space superiority.',
    price: 0, color: '#00aaff', colorName: 'Neon Blue', lives: 3,
    weapon: 'Heavy Railgun', weaponLabel: 'RAILGUN',
    cooldownMax: 90, recoilBase: 0.9, recoilScale: 0.45,
    bulletLife: 90, bulletCount: 1, shotSpread: 0, damage: 3,
    unique: null, comingSoon: false,
  },
  {
    id: 'corvette', name: 'The Strike Corvette',
    desc: 'Built for pilot-commanders who prefer pinning targets under a continuous hail of automatic plasma.',
    price: 500, color: '#00ff66', colorName: 'Neon Green', lives: 4,
    weapon: 'Twin Machine Gun', weaponLabel: 'MACHINE GUN',
    cooldownMax: 18, recoilBase: 0.2, recoilScale: 0.10,
    bulletLife: 60, bulletCount: 1, shotSpread: 0, damage: 1,
    unique: null, comingSoon: false,
  },
  {
    id: 'breacher', name: 'The Breacher',
    desc: 'A devastating close-quarters scatter-shot ship designed to shred clusters of rogue fleets instantly.',
    price: 1500, color: '#ffee00', colorName: 'Bright Yellow', lives: 2,
    weapon: 'Flak Shotgun', weaponLabel: 'FLAK SHOTGUN',
    cooldownMax: 150, recoilBase: 0.2, recoilScale: 0.10,
    bulletLife: 30, bulletCount: 5, shotSpread: 0.35, damage: 1,
    unique: null, comingSoon: false,
  },
  {
    id: 'vulture', name: 'The Vulture',
    desc: 'Scavenger-class interceptor. Enemies drop valuable scrap pickups with a chance for powerup drops.',
    price: 2500, color: '#cc6622', colorName: 'Rust Orange', lives: 3,
    weapon: 'Salvage Cannon', weaponLabel: 'SALVAGE CANNON',
    cooldownMax: 70, recoilBase: 0.6, recoilScale: 0.25,
    bulletLife: 75, bulletCount: 1, shotSpread: 0, damage: 2,
    unique: 'SCRAP COLLECTOR: Enemies drop scrap pickups (+10 score). 20% chance to drop a powerup. Scrap despawns after 10s.',
    comingSoon: false,
  },
  {
    id: 'sniper', name: 'The Singularity Sniper',
    desc: 'A patient heavy-artillery platform meant for clearing sectors from absolute safety. Piercing beam.',
    price: 3000, color: '#cc44ff', colorName: 'Neon Purple', lives: 3,
    weapon: 'Hyper-Beam (Piercing)', weaponLabel: 'HYPER-BEAM',
    cooldownMax: 180, recoilBase: 2.5, recoilScale: 0.70,
    bulletLife: 9999, bulletCount: 1, shotSpread: 0, damage: 8,
    unique: 'PIERCING: Beam passes through enemies and only stops at map boundaries.',
    comingSoon: false,
  },
  {
    id: 'warden', name: 'The Warden',
    desc: 'Defensive fortress-class vessel. Slow but incredibly durable. Regenerates hull over time.',
    price: 4000, color: '#4488cc', colorName: 'Steel Blue', lives: 6,
    weapon: 'Pulse Repeater', weaponLabel: 'PULSE REPEATER',
    cooldownMax: 45, recoilBase: 0.3, recoilScale: 0.15,
    bulletLife: 70, bulletCount: 1, shotSpread: 0, damage: 1,
    unique: 'FORTRESS PROTOCOL: 50% speed reduction. Regenerates +1 life every 90 seconds.',
    comingSoon: false,
  },
  {
    id: 'leech', name: 'The Leech',
    desc: 'Vampiric close-range fighter. Starts fragile but drains life from enemies to become unkillable.',
    price: 4500, color: '#cc0033', colorName: 'Blood Crimson', lives: 1,
    weapon: 'Siphon Beam', weaponLabel: 'SIPHON BEAM',
    cooldownMax: 5, recoilBase: 0.0, recoilScale: 0.0,
    bulletLife: 8, bulletCount: 1, shotSpread: 0, damage: 1,
    unique: 'LIFE DRAIN: Every 10 kills restores +1 life (cap 10). Starts with only 1 life.',
    comingSoon: false,
  },
  {
    id: 'vector', name: 'The Vector Joust',
    desc: 'An advanced kinetic speed-demon. Amplifies combat yields based on raw ship momentum.',
    price: 5000, color: '#ff8800', colorName: 'Solar Orange', lives: 5,
    weapon: 'Submachine Gun', weaponLabel: 'SMG',
    cooldownMax: 60, recoilBase: 0.5, recoilScale: 0.25,
    bulletLife: 60, bulletCount: 1, shotSpread: 0, damage: 2,
    unique: 'KINETIC PRECISION: Score equals ⌊Speed × 20⌋ per kill (no base bonus).',
    comingSoon: false,
  },
  {
    id: 'ricochet', name: 'The Ricochet',
    desc: 'Trick-shot specialist. Bullets bounce off planets and walls up to 3 times.',
    price: 6000, color: '#ff44aa', colorName: 'Electric Pink', lives: 3,
    weapon: 'Bounce Blaster', weaponLabel: 'BOUNCE BLASTER',
    cooldownMax: 50, recoilBase: 0.4, recoilScale: 0.20,
    bulletLife: 180, bulletCount: 1, shotSpread: 0, damage: 2,
    unique: 'ANGULAR REFRACTION: Bullets bounce off planets and map walls up to 3 times.',
    comingSoon: false,
  },
  {
    id: 'mirage', name: 'The Mirage',
    desc: 'Tactical misdirection craft. Deploys holographic decoys that attract enemy attention.',
    price: 6500, color: '#aabbcc', colorName: 'Shifting Silver', lives: 3,
    weapon: 'Pulse Cannon + Decoy', weaponLabel: 'PULSE + DECOY',
    cooldownMax: 60, recoilBase: 0.5, recoilScale: 0.20,
    bulletLife: 70, bulletCount: 1, shotSpread: 0, damage: 2,
    unique: 'HOLOGRAPHIC DECOY: Firing also deploys a decoy at your position (15s cooldown). Decoy attracts enemies within 500px for 8s.',
    comingSoon: false,
  },
  {
    id: 'architect', name: 'The Architect',
    desc: 'Strategic zone-controller. Deploys auto-turrets instead of firing directly.',
    price: 7000, color: '#eeddcc', colorName: 'Warm White', lives: 2,
    weapon: 'Deployable Auto-Turret', weaponLabel: 'AUTO-TURRET',
    cooldownMax: 180, recoilBase: 0.0, recoilScale: 0.0,
    bulletLife: 600, bulletCount: 1, shotSpread: 0, damage: 1,
    unique: 'FIELD COMMANDER: Deploys turrets (max 2) that auto-fire at enemies within 300px. Turrets last 10 seconds.',
    comingSoon: false,
  },
  {
    id: 'infiltrator', name: 'The Infiltrator',
    desc: 'Stealth-oriented electronic warfare craft. Drops proximity plasma mines behind you.',
    price: 7500, color: '#00ffee', colorName: 'Deep Cyan', lives: 2,
    weapon: 'Proximity Plasma Mines', weaponLabel: 'MINES',
    cooldownMax: 48, recoilBase: 0.0, recoilScale: 0.00,
    bulletLife: 240, bulletCount: 1, shotSpread: 0, damage: 4,
    unique: 'SENSOR DAMPENER: Enemy detection radius 1000 → 400 px.',
    comingSoon: false,
  },
  {
    id: 'swarm', name: 'The Swarm',
    desc: 'Drone carrier platform. Launches slow homing micro-drones that track the nearest enemy.',
    price: 8000, color: '#88ff00', colorName: 'Toxic Green', lives: 2,
    weapon: 'Micro-Drone Launcher', weaponLabel: 'DRONES',
    cooldownMax: 90, recoilBase: 0.1, recoilScale: 0.05,
    bulletLife: 300, bulletCount: 1, shotSpread: 0, damage: 1,
    unique: 'HIVE MIND: Bullets slowly home toward nearest enemy. Max 5 active drones. Drones last 5 seconds.',
    comingSoon: false,
  },
  {
    id: 'orbit', name: 'The Orbit',
    desc: 'Gravitational warfare platform. Fires slow projectiles that create temporary black holes.',
    price: 9000, color: '#4400aa', colorName: 'Deep Indigo', lives: 3,
    weapon: 'Gravity Bomb', weaponLabel: 'GRAVITY BOMB',
    cooldownMax: 240, recoilBase: 1.2, recoilScale: 0.40,
    bulletLife: 120, bulletCount: 1, shotSpread: 0, damage: 5,
    unique: 'SINGULARITY CANNON: Slow projectile detonates after 2s creating a gravity well (5s) pulling enemies within 400px.',
    comingSoon: false,
  },
  // {
  //   id: 'phantom', name: 'The Phantom Veil',
  //   desc: 'A classified experimental vessel shrouded in rumors.',
  //   price: 15000, color: '#8800ff', colorName: 'Void Purple', lives: 3,
  //   weapon: 'Phase Disruptor', weaponLabel: 'PHASE DISRUPTOR',
  //   cooldownMax: 100, recoilBase: 1.0, recoilScale: 0.4,
  //   bulletLife: 80, bulletCount: 1, shotSpread: 0,
  //   unique: 'CLASSIFIED: Full specifications pending security clearance.',
  //   comingSoon: true,
  // },
];


// ══════════════════════════════════════════
//  POWERUP DEFINITIONS
// ══════════════════════════════════════════
const POWERUP_CATALOG = [
  {
    id: 'repair', icon: '🔋', name: 'Nanite Repair Pack',
    effect: '+1 Core Life to your current run pool.', price: 500, comingSoon: false,
    applyFn: (s) => {
      currentLives = Math.min(currentLives + 1, 99);
      updateLivesHUD();
      showToast('+1 LIFE RESTORED');
    }
  },
  {
    id: 'range', icon: '🎯', name: 'Focal Lens Extension',
    effect: 'Bullet range ×1.5 for the remainder of the run.', price: 250, comingSoon: false,
    applyFn: (s) => {
      activeBulletLifeMult = 1.5;
      showToast('RANGE EXTENDED ×1.5');
    }
  },
  {
    id: 'overcharge', icon: '🔥', name: 'Overcharge Core',
    effect: 'Zero reload for 300 frames (5 seconds).', price: 1000, comingSoon: false,
    applyFn: (s) => {
      overchargeTimer = 300;
      showToast('OVERCHARGE ACTIVE');
    }
  },
  {
    id: 'stasis', icon: '⏳', name: 'Chrono-Warp Stasis',
    effect: 'Enemy velocity −50% for 6 seconds.', price: 600, comingSoon: false,
    applyFn: (s) => {
      stasisTimer = 360;
      enemies.forEach(e => { e.vx *= 0.5; e.vy *= 0.5; });
      showToast('TIME DILATION ACTIVE');
    }
  },
  {
    id: 'shield', icon: '🛡️', name: 'Kinetic Deflector Shield',
    effect: 'Absorbs the next impact. Lasts until triggered.', price: 800, comingSoon: false,
    applyFn: (s) => {
      shieldActive = true;
      showToast('SHIELD ONLINE');
    }
  },
  {
    id: 'blink', icon: '🌀', name: 'Quantum Blink Drive',
    effect: 'On use: teleport +400 px along current heading.', price: 400, comingSoon: false,
    applyFn: (sh) => {
      sh.x = Math.max(sh.radius, Math.min(WORLD_W - sh.radius, sh.x + Math.cos(sh.angle) * 400));
      sh.y = Math.max(sh.radius, Math.min(WORLD_H - sh.radius, sh.y + Math.sin(sh.angle) * 400));
      prevPosX = sh.x; prevPosY = sh.y;
      showToast('BLINK EXECUTED');
    }
  },
  {
    id: 'supernova', icon: '💥', name: 'Supernova Pulse',
    effect: 'Destroy all enemies currently visible on screen.', price: 2000, comingSoon: false,
    applyFn: (sh) => {
      let killed = 0;
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        const screenX = e.x - cam.x;
        const screenY = e.y - cam.y;
        if (screenX > -50 && screenX < canvas.width + 50 && screenY > -50 && screenY < canvas.height + 50) {
          if (e.isBoss) {
            e.hp -= 20;
            e.hitFlash = 10;
            spawnHitSpark(e.x, e.y, '#ffaa00');
            if (e.hp > 0) continue;
          }
          enemies.splice(i, 1);
          handleEnemyKill(e, null);
          killed++;
        }
      }
      if (gameSettings.screenShakeEnabled) screenShake = 30;
      showToast(`SUPERNOVA — ${killed} ENEMIES DESTROYED`);
      checkAch('first_blood');
      checkAch('annihilation');
      checkAch('legendary_hunter');
      checkAch('extinction_event');
    }
  },
  {
    id: 'multishot', icon: '🎆', name: 'Tri-Barrel Array',
    effect: 'Fire 3 bullets simultaneously for 10 seconds.', price: 1500, comingSoon: false,
    applyFn: (sh) => {
      multishotTimer = 600;
      showToast('TRI-BARREL ONLINE — 10 SECONDS');
    }
  },
  {
    id: 'magnet', icon: '🧲', name: 'Gravity Well Generator',
    effect: 'Pull all enemies toward you for 5 seconds.', price: 900, comingSoon: false,
    applyFn: (sh) => {
      magnetTimer = 300;
      showToast('GRAVITY WELL ACTIVE — 5 SECONDS');
    }
  },
];


// ══════════════════════════════════════════
//  COSMETICS
// ══════════════════════════════════════════
const TRAIL_CATALOG = [
  { id: 'default', name: 'Default Wake', icon: '💙', price: 0, free: true },
  { id: 'plasma', name: 'Plasma Injection', icon: '🔴', price: 200 },
  { id: 'matrix', name: 'Matrix Stream', icon: '🟩', price: 500 },
  { id: 'prism', name: 'Cosmic Prism', icon: '🌈', price: 1000 },
  { id: 'supernova_trail', name: 'Supernova Trail', icon: '🌋', price: 0, exclusive: true },
  { id: 'hyperdrive_violet', name: 'Hyperdrive Violet', icon: '💜', price: 0, exclusive: true },
  { id: 'glitch_vector', name: 'Glitch Vector', icon: '🕳️', price: 0, exclusive: true },
];

const HULL_CATALOG = [
  { id: 'default', name: 'Default Hull', icon: '🔷', price: 0, free: true },
  { id: 'wireframe', name: 'Wireframe Retro Grid', icon: '🕹️', price: 800 },
  { id: 'chrome', name: 'Polished Chrome Plating', icon: '🪞', price: 1200 },
  { id: 'ghost_matrix', name: 'Ghost Matrix', icon: '👻', price: 0, exclusive: true },
  { id: 'carbon_hazard', name: 'Carbon Hazard', icon: '🏍️', price: 0, exclusive: true },
  { id: 'holoshield_pearl', name: 'Holoshield Pearl', icon: '👑', price: 0, exclusive: true },
];


// ══════════════════════════════════════════
//  ACHIEVEMENT DEFINITIONS
// ══════════════════════════════════════════
const ACH_CATEGORIES = ['All', 'Combat', 'Mobility', 'Ship', 'Survival', 'Economy', 'Powerup', 'Secret'];

const ACHIEVEMENTS = [
  // COMBAT
  { id: 'first_blood', cat: 'Combat', icon: '🩸', name: 'First Blood', desc: 'Destroy your first enemy.', reward: 50, rewardType: 'token', secret: false },
  { id: 'sharpshooter', cat: 'Combat', icon: '🎯', name: 'Sharpshooter', desc: 'Destroy 10 enemies in a single run.', reward: 150, rewardType: 'token', secret: false },
  { id: 'exterminator', cat: 'Combat', icon: '💀', name: 'Exterminator', desc: 'Destroy 50 enemies in a single run.', reward: 300, rewardType: 'token', secret: false },
  { id: 'rapid_fire', cat: 'Combat', icon: '⚡', name: 'Rapid Fire', desc: 'Destroy 3 enemies within 10 seconds.', reward: 250, rewardType: 'token', secret: false },
  { id: 'chain_reaction', cat: 'Combat', icon: '🔗', name: 'Chain Reaction', desc: 'Destroy 5 enemies without missing a single shot.', reward: 350, rewardType: 'token', secret: false },
  { id: 'deadeye', cat: 'Combat', icon: '👁️', name: 'Deadeye', desc: 'Achieve 95% accuracy in a single run (minimum 20 shots fired).', reward: 400, rewardType: 'token', secret: false },
  { id: 'killstreak', cat: 'Combat', icon: '🔥', name: 'Killstreak', desc: 'Destroy 10 enemies consecutively without taking damage.', reward: 500, rewardType: 'token', secret: false },
  { id: 'annihilation', cat: 'Combat', icon: '☠️', name: 'Annihilation', desc: 'Destroy 200 enemies total (cumulative).', reward: 750, rewardType: 'token', secret: false },
  { id: 'legendary_hunter', cat: 'Combat', icon: '🏅', name: 'Legendary Hunter', desc: 'Destroy 500 enemies total (cumulative).', reward: 1500, rewardType: 'token', secret: false },
  { id: 'perfect_hunt', cat: 'Combat', icon: '💎', name: 'Perfect Hunt', desc: 'Complete a run with 100% accuracy (minimum 15 kills).', reward: 2000, rewardType: 'token', secret: false },
  { id: 'untouchable', cat: 'Combat', icon: '👻', name: 'Untouchable', desc: 'Destroy 25 enemies in one run without taking any damage.', reward: 0, rewardType: 'cosmetic', rewardLabel: 'EXCLUSIVE: "Ghost Matrix" Hull', secret: false },
  { id: 'extinction_event', cat: 'Combat', icon: '🌋', name: 'Extinction Event', desc: 'Destroy 1,000 enemies total (cumulative).', reward: 0, rewardType: 'cosmetic', rewardLabel: 'EXCLUSIVE: "Supernova" Trail', secret: false },

  // MOBILITY
  { id: 'speed_demon_1', cat: 'Mobility', icon: '💨', name: 'Speed Demon I', desc: 'Reach a velocity of 15.0.', reward: 100, rewardType: 'token', secret: false },
  { id: 'speed_demon_2', cat: 'Mobility', icon: '💨', name: 'Speed Demon II', desc: 'Reach a velocity of 20.0.', reward: 200, rewardType: 'token', secret: false },
  { id: 'speed_demon_3', cat: 'Mobility', icon: '💨', name: 'Speed Demon III', desc: 'Reach a velocity of 25.0.', reward: 400, rewardType: 'token', secret: false },
  { id: 'ludicrous_speed', cat: 'Mobility', icon: '🚀', name: 'Ludicrous Speed', desc: 'Reach a velocity of 50.0.', reward: 0, rewardType: 'cosmetic', rewardLabel: 'EXCLUSIVE: "Hyperdrive Violet" Trail', secret: false },
  { id: 'explorer', cat: 'Mobility', icon: '🗺️', name: 'Explorer', desc: 'Travel 50,000 pixels total.', reward: 200, rewardType: 'token', secret: false },
  { id: 'voyager', cat: 'Mobility', icon: '🛰️', name: 'Voyager', desc: 'Travel 100,000 pixels total.', reward: 500, rewardType: 'token', secret: false },
  { id: 'deep_space_pioneer', cat: 'Mobility', icon: '🧭', name: 'Deep Space Pioneer', desc: 'Touch all 4 corners of the map in a single run.', reward: 600, rewardType: 'token', secret: false },
  { id: 'brake_check', cat: 'Mobility', icon: '🛑', name: 'Brake Check', desc: 'Drop from velocity 18.0+ to standstill (<1) in under 2 seconds.', reward: 300, rewardType: 'token', secret: false },
  { id: 'stunt_pilot', cat: 'Mobility', icon: '✈️', name: 'Stunt Pilot', desc: 'Pass within 15px of a planet without colliding 5 times in one run.', reward: 250, rewardType: 'token', secret: false },
  { id: 'thread_needle', cat: 'Mobility', icon: '🪡', name: 'Thread the Needle', desc: 'Fly between two planets spaced less than 50px apart.', reward: 400, rewardType: 'token', secret: false },
  { id: 'daredevil', cat: 'Mobility', icon: '🏍️', name: 'Daredevil', desc: 'Pass within 5px of a planet at velocity >12.0.', reward: 0, rewardType: 'cosmetic', rewardLabel: 'EXCLUSIVE: "Carbon Hazard" Hull', secret: false },

  // SHIP (original)
  { id: 'apex_excellence', cat: 'Ship', icon: '🚀', name: 'Standard Issue Excellence', desc: 'Score 5,000+ with the Apex Interceptor.', reward: 300, rewardType: 'token', secret: false },
  { id: 'railgun_master', cat: 'Ship', icon: '🔫', name: 'Railgun Master', desc: 'Destroy 50 enemies total using the Apex.', reward: 400, rewardType: 'token', secret: false },
  { id: 'bullet_storm', cat: 'Ship', icon: '🌪️', name: 'Bullet Storm', desc: 'Fire 500 shots in a single run with the Corvette.', reward: 300, rewardType: 'token', secret: false },
  { id: 'suppressive_fire', cat: 'Ship', icon: '🔊', name: 'Suppressive Fire', desc: 'Keep firing continuously for 30 seconds with Corvette.', reward: 450, rewardType: 'token', secret: false },
  { id: 'point_blank', cat: 'Ship', icon: '💥', name: 'Point Blank', desc: 'Destroy 3 enemies within 5 seconds at close range using the Breacher.', reward: 350, rewardType: 'token', secret: false },
  { id: 'scatter_master', cat: 'Ship', icon: '🎆', name: 'Scatter Master', desc: 'Destroy 25 enemies in a single run with the Breacher.', reward: 400, rewardType: 'token', secret: false },
  { id: 'velocity_addict', cat: 'Ship', icon: '⚡', name: 'Velocity Addict', desc: 'Maintain velocity 15+ for 30 seconds with Vector Joust.', reward: 500, rewardType: 'token', secret: false },
  { id: 'long_range_assassin', cat: 'Ship', icon: '🔭', name: 'Long Range Assassin', desc: 'Destroy an enemy from over 800px away with the Sniper.', reward: 400, rewardType: 'token', secret: false },
  { id: 'one_shot_wonder', cat: 'Ship', icon: '✨', name: 'One Shot Wonder', desc: 'Destroy 3 enemies with a single beam using the Sniper.', reward: 600, rewardType: 'token', secret: false },
  { id: 'mine_field', cat: 'Ship', icon: '💣', name: 'Mine Field', desc: 'Have 10 active mines deployed simultaneously with the Infiltrator.', reward: 350, rewardType: 'token', secret: false },
  { id: 'trap_master', cat: 'Ship', icon: '🕸️', name: 'Trap Master', desc: 'Destroy 20 enemies with mines in a single run with the Infiltrator.', reward: 500, rewardType: 'token', secret: false },

  // SHIP (new ships)
  { id: 'bank_shot', cat: 'Ship', icon: '🎱', name: 'Bank Shot', desc: 'Kill an enemy with a bullet that bounced 3 times (Ricochet).', reward: 500, rewardType: 'token', secret: false },
  { id: 'drone_strike', cat: 'Ship', icon: '🐝', name: 'Drone Strike', desc: 'Have 5 active drones all tracking different enemies (Swarm).', reward: 450, rewardType: 'token', secret: false },
  { id: 'fortified_position', cat: 'Ship', icon: '🏰', name: 'Fortified Position', desc: 'Have 2 turrets active and kill 3 enemies within 5 seconds (Architect).', reward: 500, rewardType: 'token', secret: false },
  { id: 'immortal_parasite', cat: 'Ship', icon: '🧛', name: 'Immortal Parasite', desc: 'Reach 10 lives through life drain alone (Leech).', reward: 600, rewardType: 'token', secret: false },
  { id: 'singularity_trap', cat: 'Ship', icon: '🌀', name: 'Singularity Trap', desc: 'Trap 8 enemies in a single gravity well (Orbit).', reward: 550, rewardType: 'token', secret: false },
  { id: 'scrapyard_king', cat: 'Ship', icon: '♻️', name: 'Scrapyard King', desc: 'Collect 50 scrap pieces in a single run (Vulture).', reward: 400, rewardType: 'token', secret: false },

  // SURVIVAL
  { id: 'survivor', cat: 'Survival', icon: '⏱️', name: 'Survivor', desc: 'Survive for 5 minutes in a single run.', reward: 300, rewardType: 'token', secret: false },
  { id: 'endurance_pilot', cat: 'Survival', icon: '🕐', name: 'Endurance Pilot', desc: 'Survive for 10 minutes in a single run.', reward: 600, rewardType: 'token', secret: false },
  { id: 'last_stand', cat: 'Survival', icon: '🩹', name: 'Last Stand', desc: 'Survive for 2 continuous minutes on your final life.', reward: 500, rewardType: 'token', secret: false },
  { id: 'learning_experience', cat: 'Survival', icon: '📚', name: 'Learning Experience', desc: 'Suffer 10 total cumulative ship destructions.', reward: 100, rewardType: 'token', secret: false },
  { id: 'narrow_escape', cat: 'Survival', icon: '😰', name: 'Narrow Escape', desc: 'Bounce off a wall at 1 life and survive for another 30 seconds.', reward: 250, rewardType: 'token', secret: false },
  { id: 'immortal_legend', cat: 'Survival', icon: '👑', name: 'Immortal Legend', desc: 'Survive for 15 unbroken minutes in a single run.', reward: 0, rewardType: 'cosmetic', rewardLabel: 'EXCLUSIVE: "Holoshield Pearl" Hull', secret: false },

  // ECONOMY
  { id: 'getting_started', cat: 'Economy', icon: '💰', name: 'Getting Started', desc: 'Earn your first 100 tokens.', reward: 50, rewardType: 'token', secret: false },
  { id: 'tycoon', cat: 'Economy', icon: '🏦', name: 'Tycoon', desc: 'Accumulate 25,000 tokens simultaneously.', reward: 1000, rewardType: 'token', secret: false },
  { id: 'completionist', cat: 'Economy', icon: '🎖️', name: 'Completionist', desc: 'Own all base ships, powerups, and cosmetics.', reward: 2500, rewardType: 'token', secret: false },
  { id: 'session_warrior', cat: 'Economy', icon: '🔄', name: 'Session Warrior', desc: 'Complete 10 flight runs in a single game session.', reward: 200, rewardType: 'token', secret: false },
  { id: 'settings_tinkerer', cat: 'Economy', icon: '⚙️', name: 'Settings Tinkerer', desc: 'Customize all simulation variables at least once.', reward: 100, rewardType: 'token', secret: false },

  // POWERUP
  { id: 'no_powers', cat: 'Powerup', icon: '🚫', name: 'No Powers Needed', desc: 'Reach score 5,000+ without activating any powerup.', reward: 600, rewardType: 'token', secret: false },
  { id: 'tank', cat: 'Powerup', icon: '🛡️', name: 'Tank', desc: 'Use the shield to absorb 10 hits in one run.', reward: 300, rewardType: 'token', secret: false },
  { id: 'time_lord', cat: 'Powerup', icon: '⏳', name: 'Time Lord', desc: 'Trap 5+ enemies inside a single Stasis field.', reward: 400, rewardType: 'token', secret: false },

  // SECRET
  { id: 'sitting_duck', cat: 'Secret', icon: '🦆', name: 'Sitting Duck', desc: '[DATA REDACTED]', descRevealed: 'Survive 20 seconds without pressing any movement controls while enemies are present.', reward: 400, rewardType: 'token', secret: true },
  { id: 'backwards_ace', cat: 'Secret', icon: '🔄', name: 'Backwards Ace', desc: '[DATA REDACTED]', descRevealed: 'Destroy an enemy while thrusting backwards relative to your trajectory.', reward: 300, rewardType: 'token', secret: true },
  { id: 'kamikaze', cat: 'Secret', icon: '💀', name: 'Kamikaze', desc: '[DATA REDACTED]', descRevealed: 'Destroy an enemy by ramming them while your shield is active.', reward: 350, rewardType: 'token', secret: true },
  { id: 'event_horizon', cat: 'Secret', icon: '🕳️', name: 'Event Horizon Fracture', desc: '[DATA REDACTED]', descRevealed: 'Game Over by hitting a planet at velocity 20.0+.', reward: 0, rewardType: 'cosmetic', rewardLabel: 'EXCLUSIVE: "Glitch Vector" Trail', secret: true },
];

const ACH_COSMETIC_REWARDS = {
  'untouchable': { type: 'hull', id: 'ghost_matrix' },
  'extinction_event': { type: 'trail', id: 'supernova_trail' },
  'ludicrous_speed': { type: 'trail', id: 'hyperdrive_violet' },
  'daredevil': { type: 'hull', id: 'carbon_hazard' },
  'immortal_legend': { type: 'hull', id: 'holoshield_pearl' },
  'event_horizon': { type: 'trail', id: 'glitch_vector' },
};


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
}

function saveProfile() {
  localStorage.setItem('deltav_profile_v2', JSON.stringify(userProfile));
}

loadProfile();


// ══════════════════════════════════════════
//  CANVAS SETUP
// ══════════════════════════════════════════
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();


// ══════════════════════════════════════════
//  WORLD & GAME STATE
// ══════════════════════════════════════════
let WORLD_W = gameSettings.mapSize;
let WORLD_H = gameSettings.mapSize;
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
let shieldActive = false;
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

// Run tracking
let runKills = 0, runShotsFired = 0, runShotsHit = 0, runElapsedMs = 0, runFrameCount = 0;
let runKillsByType = createEmptyKillBreakdown();
function createEmptyKillBreakdown() { return { chaser: 0, lancer: 0, splitter: 0, shard: 0, boss: 0 }; }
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

const ENEMY_TYPES = {
  chaser: { radius: 15, hp: 1, score: 100, thrust: 0.08, drag: 0.98, speedLimit: 4.0, color: '#ff3366' },
  lancer: { radius: 16, hp: 2, score: 180, thrust: 0.055, drag: 0.985, speedLimit: 3.2, color: '#ffaa00' },
  splitter: { radius: 22, hp: 3, score: 220, thrust: 0.05, drag: 0.985, speedLimit: 2.8, color: '#aa66ff' },
  shard: { radius: 9, hp: 1, score: 40, thrust: 0.11, drag: 0.98, speedLimit: 4.8, color: '#cc88ff' },
  boss: { radius: 52, hp: 1, score: 1500, thrust: 0.04, drag: 0.99, speedLimit: 2.2, color: '#ff0055' },
};

// Each non-boss wave from wave 3 onward can roll one of these anomalies.
const WAVE_MODIFIERS = [
  { id: 'none', name: 'CLEAR SPACE', desc: 'No anomalies detected', color: '#00ffcc', spawnMult: 1, hpBonus: 0, speedMult: 1, scoreMult: 1 },
  { id: 'armored', name: 'ARMORED COLUMN', desc: 'Enemies +1 HP · +25% score', color: '#66ccff', spawnMult: 1, hpBonus: 1, speedMult: 1, scoreMult: 1.25 },
  { id: 'swift', name: 'ION STORM', desc: 'Enemies 18% faster · +15% score', color: '#ffaa33', spawnMult: 1, hpBonus: 0, speedMult: 1.18, scoreMult: 1.15 },
  { id: 'swarm', name: 'SWARM SURGE', desc: 'Extra hostiles · faster spawns · +20% score', color: '#ff66cc', spawnMult: 0.7, hpBonus: 0, speedMult: 1, scoreMult: 1.2 },
  { id: 'volatile', name: 'VOLATILE CORES', desc: 'Enemies burst into shrapnel on death · +30% score', color: '#ff5566', spawnMult: 1, hpBonus: 0, speedMult: 1, scoreMult: 1.3 },
];
let waveModifier = WAVE_MODIFIERS[0];
let waveEliteCount = 0;
const MAX_ELITES_PER_WAVE = 2;

function shuffleArray(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function findEnemySpawnPoint() {
  const margin = 140;
  for (let attempt = 0; attempt < 240; attempt++) {
    const ex = margin + Math.random() * (WORLD_W - margin * 2);
    const ey = margin + Math.random() * (WORLD_H - margin * 2);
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
    x: Math.max(margin, Math.min(WORLD_W - margin, ship.x + (Math.random() < 0.5 ? -900 : 900))),
    y: Math.max(margin, Math.min(WORLD_H - margin, ship.y + (Math.random() < 0.5 ? -900 : 900))),
  };
}

function spawnEnemy(type, spawnX, spawnY) {
  if (type !== 'boss' && enemies.length >= MAX_ENEMIES) return null;
  const spec = ENEMY_TYPES[type] || ENEMY_TYPES.chaser;
  const point = (spawnX === undefined) ? findEnemySpawnPoint() : { x: spawnX, y: spawnY };
  const isBoss = type === 'boss';
  const mod = waveModifier;
  const canBeElite = !isBoss && type !== 'shard' && waveNumber >= 3 && waveEliteCount < MAX_ELITES_PER_WAVE;
  const isElite = canBeElite && Math.random() < Math.min(0.22, 0.04 + waveNumber * 0.015);
  let hp = isBoss ? 24 + waveNumber * 3 : spec.hp + mod.hpBonus;
  if (isElite) { hp = Math.ceil(hp * 2.5); waveEliteCount++; }

  const enemy = {
    id: nextEnemyId++,
    type,
    isBoss,
    isElite,
    volatile: !isBoss && type !== 'shard' && mod.id === 'volatile',
    enraged: false,
    x: point.x,
    y: point.y,
    vx: 0,
    vy: 0,
    angle: Math.random() * Math.PI * 2,
    radius: spec.radius * (isElite ? 1.15 : 1),
    hp,
    maxHp: hp,
    thrust: spec.thrust * mod.speedMult,
    drag: spec.drag,
    speedLimit: (spec.speedLimit || ENEMY_SPEED_LIMIT) * mod.speedMult,
    detectionRange: ship.detectionRange,
    color: spec.color,
    score: Math.round(spec.score * mod.scoreMult * (isElite ? 3 : 1)),
    fireTimer: isBoss ? 90 : (type === 'lancer' ? 70 + Math.random() * 50 : 0),
    aimTimer: 0,
    addTimer: isBoss ? 240 : 0,
    burstToggle: false,
    strafeDir: Math.random() < 0.5 ? -1 : 1,
    hitFlash: 0,
  };
  enemies.push(enemy);
  if (isBoss) showToast('DREADNOUGHT INBOUND');
  return enemy;
}

function spawnEnemyBullet(x, y, angle, speed, damage, color, radius) {
  enemyBullets.push({
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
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
  if (n % 5 === 0) {
    const adds = 2 + Math.floor(n / 5);
    for (let i = 0; i < adds; i++) queue.push(i % 3 === 0 ? 'lancer' : 'chaser');
    return shuffleArray(queue);
  }

  const chasers = 2 + Math.ceil(n * 1.4) + (waveModifier.id === 'swarm' ? 3 : 0);
  const lancers = n >= 2 ? Math.min(5, Math.floor(n / 2)) : 0;
  const splitters = n >= 3 ? Math.min(4, Math.floor(n / 3)) : 0;
  for (let i = 0; i < chasers; i++) queue.push('chaser');
  for (let i = 0; i < lancers; i++) queue.push('lancer');
  for (let i = 0; i < splitters; i++) queue.push('splitter');
  return shuffleArray(queue).slice(0, 22);
}

function applyWaveModifier(n) {
  if (n < 3 || n % 5 === 0) {
    waveModifier = WAVE_MODIFIERS[0];
  } else {
    const pool = WAVE_MODIFIERS.filter(m => m.id !== 'none');
    waveModifier = Math.random() < 0.25 ? WAVE_MODIFIERS[0] : pool[Math.floor(Math.random() * pool.length)];
  }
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
  applyWaveModifier(n);
  waveState = 'active';
  waveSpawnQueue = buildWaveQueue(n);
  waveSpawnTimer = 24;
  waveClearTimer = 0;
  enemyBullets.length = 0;
  hudWave.textContent = n;

  if (n % 5 === 0) {
    spawnEnemy('boss');
    showToast(`WAVE ${n} — DREADNOUGHT`);
  } else {
    const modLabel = waveModifier.id === 'none' ? '' : ` — ${waveModifier.name}`;
    showToast(`WAVE ${n}${modLabel} — ${waveSpawnQueue.length} HOSTILES`);
  }
}

function updateWaveDirector() {
  if (waveState === 'cleared') {
    waveClearTimer--;
    if (waveClearTimer <= 0) openUpgradeScreen();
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
    const bonus = Math.round(waveNumber * 25 * runUpgrades.scoreMult);
    score += bonus;
    showToast(`WAVE ${waveNumber} CLEARED — +${bonus} SCORE`);
  }
}


// ══════════════════════════════════════════
//  BETWEEN-WAVE UPGRADES
// ══════════════════════════════════════════
const UPGRADE_CATALOG = [
  {
    id: 'overclock', icon: '⚡', name: 'Overclock',
    desc: 'Weapon reload time −15%. Stacks up to −50%.',
    available: () => runUpgrades.cooldownMult > 0.5,
    apply: () => { runUpgrades.cooldownMult = Math.max(0.5, runUpgrades.cooldownMult - 0.15); },
  },
  {
    id: 'heavy', icon: '💥', name: 'Heavy Rounds',
    desc: '+1 damage per projectile.',
    available: () => true,
    apply: () => { runUpgrades.damageBonus += 1; },
  },
  {
    id: 'twin', icon: '🔱', name: 'Twin Barrels',
    desc: '+1 projectile per shot. Stacks twice.',
    available: () => runShipId !== 'architect' && runUpgrades.extraBullets < 2,
    apply: () => { runUpgrades.extraBullets = Math.min(2, runUpgrades.extraBullets + 1); },
  },
  {
    id: 'thrusters', icon: '💨', name: 'Servo Boost',
    desc: '+12% thrust and +10% rotation speed.',
    available: () => true,
    apply: () => { runUpgrades.thrustMult += 0.12; runUpgrades.rotMult += 0.1; },
  },
  {
    id: 'plating', icon: '🩹', name: 'Nanite Plating',
    desc: 'Restore +1 life immediately.',
    available: () => currentLives < 99,
    apply: () => { currentLives = Math.min(99, currentLives + 1); updateLivesHUD(); },
  },
  {
    id: 'shield', icon: '🛡️', name: 'Deflector Charge',
    desc: 'Activate a Kinetic Deflector Shield now.',
    available: () => !shieldActive,
    apply: () => { shieldActive = true; },
  },
  {
    id: 'magnet', icon: '🧲', name: 'Salvage Magnet',
    desc: 'Pickup radius +60%.',
    available: () => true,
    apply: () => { runUpgrades.pickupRadiusMult += 0.6; },
  },
  {
    id: 'coolant', icon: '❄️', name: 'Kinetic Coolant',
    desc: 'Projectile range +30%.',
    available: () => runShipId !== 'architect',
    apply: () => { runUpgrades.bulletLifeMult += 0.3; },
  },
  {
    id: 'scavenger', icon: '💰', name: 'Scavenger Protocol',
    desc: 'All score gains +20%.',
    available: () => true,
    apply: () => { runUpgrades.scoreMult += 0.2; },
  },
];

function openUpgradeScreen() {
  isChoosingUpgrade = true;
  accumulator = 0;
  for (const k in keys) delete keys[k];
  upgradeWaveLabel.textContent = waveNumber;

  const pool = UPGRADE_CATALOG.filter(up => up.available());
  const choices = shuffleArray([...pool]).slice(0, 3);
  upgradeChoices.innerHTML = choices.map(up => `
    <button class="upgrade-card" data-upgrade="${up.id}">
      <span class="upgrade-icon">${up.icon}</span>
      <span class="upgrade-name">${up.name}</span>
      <span class="upgrade-desc">${up.desc}</span>
    </button>`).join('');

  upgradeChoices.querySelectorAll('[data-upgrade]').forEach(btn => {
    btn.addEventListener('click', () => chooseUpgrade(btn.dataset.upgrade));
  });
  upgradeModal.classList.remove('hidden');
}

function chooseUpgrade(id) {
  const upgrade = UPGRADE_CATALOG.find(up => up.id === id);
  if (!upgrade || !isChoosingUpgrade) return;
  upgrade.apply();
  isChoosingUpgrade = false;
  upgradeModal.classList.add('hidden');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  accumulator = 0;
  for (const k in keys) delete keys[k];
  showToast(`${upgrade.icon} ${upgrade.name.toUpperCase()} INSTALLED`);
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

function generatePlanets() {
  planets = [];
  for (let i = 0; i < gameSettings.planetCount; i++) {
    let px, py, pr, ok = false, attempts = 0;
    while (!ok && attempts++ < 100) {
      px = Math.random() * WORLD_W; py = Math.random() * WORLD_H; pr = 15 + Math.random() * 35;
      if (Math.hypot(px - WORLD_W / 2, py - WORLD_H / 2) < 400) continue;
      ok = planets.every(p => Math.hypot(px - p.x, py - p.y) >= pr + p.radius + 30);
    }
    if (ok) {
      const baseColor = planetColors[Math.floor(Math.random() * planetColors.length)];
      const craters = [];
      for (let c = 0; c < Math.floor(Math.random() * 5) + 2; c++) {
        craters.push({ angle: Math.random() * Math.PI * 2, dist: Math.random() * 0.7, size: 0.08 + Math.random() * 0.18 });
      }
      planets.push({ x: px, y: py, radius: pr, color: baseColor, seed: Math.random() * 10000, hasRings: Math.random() < 0.15, ringAngle: Math.random() * Math.PI, craters, mass: pr * pr * 0.5 });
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

  if (isPlaying && !isChoosingUpgrade && (e.code === 'Escape' || e.code === 'KeyP')) {
    e.preventDefault();
    togglePause();
    return;
  }
  if (isPaused || isChoosingUpgrade) return;

  keys[e.code] = true;
  if (isPlaying) {
    if (e.code === getBindingScheme('p1').fire) { fireBullet(ship, 'p1'); e.preventDefault(); }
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
// Releasing focus mid-keypress must not leave thrust/fire stuck on.
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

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
      updatePowerupHUD();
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

document.getElementById('playBtn').addEventListener('click', startGame);
document.getElementById('settingsBtn').addEventListener('click', () => { settingsModal.classList.remove('hidden'); userProfile.settingsChanged._opened = true; saveProfile(); renderControlsConfig(); });
document.getElementById('closeSettingsBtn').addEventListener('click', () => settingsModal.classList.add('hidden'));
document.getElementById('achievementsBtn').addEventListener('click', () => { renderAchievements(); achievementsModal.classList.remove('hidden'); });
document.getElementById('closeAchievementsBtn').addEventListener('click', () => { achievementsModal.classList.add('hidden'); updateAchBadge(); });
document.getElementById('shopBtn').addEventListener('click', openShop);
document.getElementById('closeShopBtn').addEventListener('click', closeShop);
document.getElementById('returnToMenuBtn').addEventListener('click', () => { gameOverModal.classList.add('hidden'); tokenDisplay.innerText = `+${score} TOKENS`; rewardModal.classList.remove('hidden'); });
document.getElementById('claimAndExitBtn').addEventListener('click', () => { userProfile.tokens += score; saveProfile(); rewardModal.classList.add('hidden'); launcherScreen.classList.remove('hidden'); checkAch('getting_started'); checkAch('tycoon'); checkAch('completionist'); updateAchBadge(); renderLauncherRecords(); });

document.getElementById('pauseResumeBtn').addEventListener('click', () => { document.activeElement.blur(); setPaused(false); });
document.getElementById('pauseRestartBtn').addEventListener('click', () => { document.activeElement.blur(); setPaused(false); startGame(); });
document.getElementById('pauseQuitBtn').addEventListener('click', () => { document.activeElement.blur(); showQuitSummary(); });
document.getElementById('quitSummaryReturnBtn').addEventListener('click', () => { document.activeElement.blur(); quitToLauncher(); });
document.getElementById('abandonRunBtn').addEventListener('click', () => { document.activeElement.blur(); quitToLauncher(); });

['thrustSlider', 'rotationSlider', 'mapSizeSlider', 'planetsSlider', 'screenShakeToggle'].forEach(id => {
  document.getElementById(id).addEventListener('change', () => { userProfile.settingsChanged[id] = true; saveProfile(); checkAch('settings_tinkerer'); });
});


// ══════════════════════════════════════════
//  START GAME
// ══════════════════════════════════════════
function startGame() {
  coopMode = document.getElementById('gameModeSelect').value === 'coop';
  ship2Active = coopMode;
  isPaused = false;
  isChoosingUpgrade = false;
  accumulator = 0;
  pauseModal.classList.add('hidden');
  upgradeModal.classList.add('hidden');
  quitSummaryModal.classList.add('hidden');
  bossHud.classList.add('hidden');

  WORLD_W = gameSettings.mapSize; WORLD_H = gameSettings.mapSize;
  generatePlanets();
  applyShipConfig(userProfile.equippedShip);
  ship.thrust = gameSettings.thrust; ship.rotSpeed = gameSettings.rotSpeed;
  ship2.thrust = gameSettings.thrust; ship2.rotSpeed = gameSettings.rotSpeed;

  currentLives = ship.lives; activeBulletLifeMult = 1.0;
  overchargeTimer = 0; stasisTimer = 0; shieldActive = false;
  multishotTimer = 0; magnetTimer = 0;
  puInventory = [null, null, null];

  runKills = 0; runShotsFired = 0; runShotsHit = 0; runElapsedMs = 0;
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
  gameHud.classList.remove('hidden'); gameControlsUI.classList.remove('hidden'); powerupHud.classList.remove('hidden');

  ship.x = WORLD_W / 2; ship.y = WORLD_H / 2; ship.vx = 0; ship.vy = 0; ship.angle = -Math.PI / 2;
  ship.cooldown = 0;
  enemies.length = 0;
  trail = []; bullets.length = 0; particles.length = 0; score = 0;

  ship2.x = WORLD_W / 2 + 80; ship2.y = WORLD_H / 2; ship2.vx = 0; ship2.vy = 0; ship2.angle = -Math.PI / 2;
  ship2.cooldown = 0; trail2 = [];
  cam2.x = 0; cam2.y = 0;

  updateControlsOverlay();

  updateLivesHUD(); updatePowerupHUD(); spawnInitialPickups();
  isPlaying = true;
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
  if (gameSettings.screenShakeEnabled) screenShake = 4;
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
  userProfile.totalRuns++; userProfile.totalDeaths++; sessionRuns++;
  saveProfile();
  checkAch('learning_experience');
  checkEndOfRunAchievements();
  screenShake = 0;
  for (const k in keys) delete keys[k];
  bullets.length = 0; enemies.length = 0; enemyBullets.length = 0; trail.length = 0; trail2.length = 0;
  turrets = []; turretBullets = []; decoys = []; gravityWells = []; scrapPickups = []; eliteDrops = [];
  pauseModal.classList.add('hidden'); upgradeModal.classList.add('hidden'); bossHud.classList.add('hidden');
  gameHud.classList.add('hidden'); gameControlsUI.classList.add('hidden'); powerupHud.classList.add('hidden');

  populateRunSummary(gameOverModal, records);
  gameOverModal.classList.remove('hidden');
}

function updateRunRecords() {
  const cleared = Math.max(0, waveNumber - 1);
  const result = { newBestWave: false, newBestScore: false };
  if (cleared > userProfile.bestWave) { userProfile.bestWave = cleared; result.newBestWave = true; }
  if (score > userProfile.bestScore) { userProfile.bestScore = score; result.newBestScore = true; }
  return result;
}

function populateRunSummary(root, records = {}) {
  const set = (key, value) => {
    const el = root.querySelector(`[data-summary="${key}"]`);
    if (el) el.textContent = value;
  };
  set('waves', Math.max(0, waveNumber - 1));
  set('kills', runKills);
  set('accuracy', runShotsFired > 0
    ? `${Math.min(100, Math.round((runShotsHit / runShotsFired) * 100))}%`
    : '—');
  set('score', score);

  for (const type of ['chaser', 'lancer', 'splitter', 'shard', 'boss']) {
    const el = root.querySelector(`[data-kill="${type}"]`);
    if (el) el.textContent = runKillsByType[type] || 0;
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
  screenShake = 0;
  for (const k in keys) delete keys[k];
  pauseModal.classList.add('hidden');
  upgradeModal.classList.add('hidden');
  gameHud.classList.add('hidden');
  gameControlsUI.classList.add('hidden');
  powerupHud.classList.add('hidden');
  bossHud.classList.add('hidden');
  waveModifierEl.classList.add('hidden');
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
    case 'settings_tinkerer': { const sc = userProfile.settingsChanged; return sc.thrustSlider && sc.rotationSlider && sc.mapSizeSlider && sc.planetsSlider && sc.screenShakeToggle; }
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
}
updateAchBadge();
renderLauncherRecords();


// ══════════════════════════════════════════
//  ACHIEVEMENTS UI
// ══════════════════════════════════════════
let achCatFilter = 'All';

function renderAchievements() {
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
  const roll = Math.random();
  let type;
  if (shieldActive) type = roll < 0.55 ? 'life' : 'score';
  else type = roll < 0.35 ? 'life' : (roll < 0.7 ? 'shield' : 'score');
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
    shieldActive = true;
    showToast('ELITE CACHE — SHIELD ONLINE');
  } else {
    const gain = Math.round((500 + waveNumber * 50) * runUpgrades.scoreMult);
    score += gain;
    showToast(`ELITE CACHE — +${gain} SCORE`);
  }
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
      const a = (i / 4) * Math.PI * 2 + Math.random() * 0.4;
      spawnEnemyBullet(e.x, e.y, a, 3.4, 1, '#ff5566', 5);
    }
  }
  if (e.isBoss) {
    enemyBullets.length = 0;
    showToast('DREADNOUGHT DESTROYED');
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
    scrapPickups.push({ x: e.x, y: e.y, life: 600, isPowerup: Math.random() < 0.2 });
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
  showToast(`HULL BREACH — ${currentLives} LIVES`);
  hitShip.x = WORLD_W / 2; hitShip.y = WORLD_H / 2; hitShip.vx = 0; hitShip.vy = 0;
  if (hitShip === ship) { prevPosX = hitShip.x; prevPosY = hitShip.y; }
  if (currentLives === 1) lastLifeStartFrame = runFrameCount;
  updateLivesHUD();
  return false;
}

function segmentHitsCircle(x0, y0, x1, y1, cx, cy, r) {
  const dx = x1 - x0, dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq > 0 ? ((cx - x0) * dx + (cy - y0) * dy) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x0 + dx * t - cx, y0 + dy * t - cy) < r;
}

function updateEnemyBullets() {
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const b = enemyBullets[i];
    b.x += b.vx; b.y += b.vy; b.life--;

    if (b.life <= 0 || b.x < 0 || b.x > WORLD_W || b.y < 0 || b.y > WORLD_H || isInsidePlanet(b.x, b.y, 0)) {
      enemyBullets.splice(i, 1);
      continue;
    }

    const hit1 = Math.hypot(b.x - ship.x, b.y - ship.y) < b.radius + ship.radius;
    const hit2 = coopMode && ship2Active && Math.hypot(b.x - ship2.x, b.y - ship2.y) < b.radius + ship2.radius;
    if (!hit1 && !hit2) continue;

    if (shieldActive) {
      shieldActive = false;
      shieldAbsorbsThisRun++;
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
    if (s === ship && curVel >= 20 && !shieldActive && currentLives === 1) completeAch('event_horizon');
    if (shieldActive) {
      shieldActive = false; shieldAbsorbsThisRun++;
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

  runFrameCount++;
  runElapsedMs += FIXED_STEP_MS;
  if (overchargeTimer > 0) overchargeTimer--;
  if (stasisTimer > 0) stasisTimer--;
  if (multishotTimer > 0) multishotTimer--;
  if (magnetTimer > 0) magnetTimer--;
  if (decoyInternalCooldown > 0) decoyInternalCooldown--;

  // Continuous fire while the fire control is held.
  if (isActionDown('p1', 'fire')) fireBullet(ship, 'p1');
  if (coopMode && ship2Active && isActionDown('p2', 'fire')) fireBullet(ship2, 'p2');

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
  const movementInput = isActionDown('p1', 'left') || isActionDown('p1', 'right') || isActionDown('p1', 'up');
  if (!movementInput) noInputFrames++; else noInputFrames = 0;

  if (isActionDown('p1', 'left')) ship.angle -= ship.rotSpeed * runUpgrades.rotMult;
  if (isActionDown('p1', 'right')) ship.angle += ship.rotSpeed * runUpgrades.rotMult;
  if (isActionDown('p1', 'up')) {
    const thrustMult = ((runShipId === 'warden') ? 0.5 : 1.0) * runUpgrades.thrustMult;
    ship.vx += Math.cos(ship.angle) * ship.thrust * thrustMult;
    ship.vy += Math.sin(ship.angle) * ship.thrust * thrustMult;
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
    const dx = ship.x - e.x, dy = ship.y - e.y, dist = Math.hypot(dx, dy);

    // Decoy attraction (co-op: enemies pick whichever ship is nearer)
    let targetX = ship.x, targetY = ship.y;
    if (coopMode && ship2Active) {
      const d2 = Math.hypot(ship2.x - e.x, ship2.y - e.y);
      if (d2 < dist) { targetX = ship2.x; targetY = ship2.y; }
    }
    for (const dec of decoys) {
      if (Math.hypot(e.x - dec.x, e.y - dec.y) < 500) { targetX = dec.x; targetY = dec.y; break; }
    }

    const tdx = targetX - e.x, tdy = targetY - e.y;
    const tdist = Math.hypot(tdx, tdy) || 1;
    const nx = tdx / tdist, ny = tdy / tdist;

    if (e.isBoss) {
      e.angle = Math.atan2(tdy, tdx);
      if (!e.enraged && e.hp <= e.maxHp * 0.35) {
        e.enraged = true;
        e.fireTimer = Math.min(e.fireTimer, 45);
        e.addTimer = Math.min(e.addTimer, 120);
        if (gameSettings.screenShakeEnabled) screenShake = 30;
        showToast('DREADNOUGHT ENRAGED');
      }
      const bossAccel = (e.enraged ? 0.055 : 0.04) * stasisMult;
      if (tdist > 430) { e.vx += nx * bossAccel; e.vy += ny * bossAccel; }
      else if (tdist < 300) { e.vx -= nx * bossAccel; e.vy -= ny * bossAccel; }
      else { e.vx += -ny * bossAccel * e.strafeDir; e.vy += nx * bossAccel * e.strafeDir; }

      e.fireTimer--;
      if (e.fireTimer <= 0) {
        fireBossBurst(e, { x: targetX, y: targetY });
        e.fireTimer = e.enraged ? 55 : 100;
      }

      e.addTimer--;
      if (e.addTimer <= 0) {
        e.addTimer = e.enraged ? 210 : 300;
        if (enemies.length < MAX_ENEMIES) {
          const ax = Math.max(20, Math.min(WORLD_W - 20, e.x + (Math.random() - 0.5) * 160));
          const ay = Math.max(20, Math.min(WORLD_H - 20, e.y + (Math.random() - 0.5) * 160));
          spawnEnemy('chaser', ax, ay);
          if (enemies.length < MAX_ENEMIES) spawnEnemy('chaser', ax, ay + 24);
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
    } else if (tdist < ship.detectionRange) {
      // Chasers, splitters, and shards pursue directly.
      e.angle = Math.atan2(tdy, tdx);
      e.vx += nx * e.thrust * stasisMult;
      e.vy += ny * e.thrust * stasisMult;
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
    if (Math.hypot(ship.x - e.x, ship.y - e.y) < ship.radius + e.radius) {
      if (gameSettings.screenShakeEnabled) screenShake = 45;
      if (shieldActive) {
        shieldActive = false; shieldAbsorbsThisRun++;
        checkAch('tank');
        if (e.isBoss) {
          e.hp -= 10; e.hitFlash = 10;
          spawnHitSpark(e.x, e.y, '#ff66aa');
          showToast('SHIELD RAMMED DREADNOUGHT');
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
      if (dist2 < ship2.radius + e.radius) {
        if (gameSettings.screenShakeEnabled) screenShake = 45;
        if (shieldActive) {
          shieldActive = false; shieldAbsorbsThisRun++;
          checkAch('tank');
          if (e.isBoss) {
            e.hp -= 10; e.hitFlash = 10;
            spawnHitSpark(e.x, e.y, '#ff66aa');
            showToast('SHIELD RAMMED DREADNOUGHT');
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
    if (isActionDown('p2', 'left')) ship2.angle -= ship2.rotSpeed * runUpgrades.rotMult;
    if (isActionDown('p2', 'right')) ship2.angle += ship2.rotSpeed * runUpgrades.rotMult;
    if (isActionDown('p2', 'up')) {
      const thrustMult = ((runShipId === 'warden') ? 0.5 : 1.0) * runUpgrades.thrustMult;
      ship2.vx += Math.cos(ship2.angle) * ship2.thrust * thrustMult;
      ship2.vy += Math.sin(ship2.angle) * ship2.thrust * thrustMult;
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
  const viewW = coopMode ? canvas.width / 2 : canvas.width;
  cam.x = Math.max(0, Math.min(WORLD_W - viewW, ship.x - viewW / 2));
  cam.y = Math.max(0, Math.min(WORLD_H - canvas.height, ship.y - canvas.height / 2));
  if (coopMode && ship2Active) {
    cam2.x = Math.max(0, Math.min(WORLD_W - viewW, ship2.x - viewW / 2));
    cam2.y = Math.max(0, Math.min(WORLD_H - canvas.height, ship2.y - canvas.height / 2));
  }
  // HUD
  hudScore.textContent = score;
  hudVel.textContent = curVel.toFixed(1);
  hudPos.textContent = `${Math.floor(ship.x)} , ${Math.floor(ship.y)}`;
  hudWave.textContent = waveNumber;
  hudHostiles.textContent = enemies.length + waveSpawnQueue.length;

  const boss = enemies.find(e => e.isBoss);
  if (boss) {
    bossHud.classList.remove('hidden');
    bossHud.classList.toggle('enraged', !!boss.enraged);
    bossNameEl.textContent = boss.enraged ? 'DREADNOUGHT — ENRAGED' : 'DREADNOUGHT';
    bossBarFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
  } else {
    bossHud.classList.add('hidden');
  }
}


// ══════════════════════════════════════════
//  DRAW
// ══════════════════════════════════════════
function drawGrid(camObj, vw, vh) {
  const G = 100; ctx.strokeStyle = 'rgba(0,255,255,0.07)'; ctx.lineWidth = 1; ctx.shadowBlur = 0;
  const sx = Math.floor(camObj.x / G) * G, sy = Math.floor(camObj.y / G) * G;
  for (let x = sx; x < camObj.x + vw + G; x += G) { ctx.beginPath(); ctx.moveTo(x, camObj.y); ctx.lineTo(x, camObj.y + vh); ctx.stroke(); }
  for (let y = sy; y < camObj.y + vh + G; y += G) { ctx.beginPath(); ctx.moveTo(camObj.x, y); ctx.lineTo(camObj.x + vw, y); ctx.stroke(); }
}

function drawWorldBorder() {
  ctx.strokeStyle = 'rgba(0,255,255,0.6)'; ctx.lineWidth = 3; ctx.shadowBlur = 20; ctx.shadowColor = '#00ffff';
  ctx.strokeRect(0, 0, WORLD_W, WORLD_H);
}

function drawPlanets(camObj, vw, vh) {
  planets.forEach(p => {
    if (p.x < camObj.x - 100 || p.x > camObj.x + vw + 100 || p.y < camObj.y - 100 || p.y > camObj.y + vh + 100) return;
    ctx.save();
    const hex = p.color, r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    const atmosGrad = ctx.createRadialGradient(p.x, p.y, p.radius * 0.8, p.x, p.y, p.radius * 1.8);
    atmosGrad.addColorStop(0, `rgba(${r},${g},${b},0.08)`); atmosGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = atmosGrad; ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 1.8, 0, Math.PI * 2); ctx.fill();
    const bodyGrad = ctx.createRadialGradient(p.x - p.radius * 0.3, p.y - p.radius * 0.3, p.radius * 0.1, p.x, p.y, p.radius);
    bodyGrad.addColorStop(0, `rgba(${Math.min(255, r + 80)},${Math.min(255, g + 80)},${Math.min(255, b + 80)},1)`);
    bodyGrad.addColorStop(0.5, `rgba(${r},${g},${b},0.9)`);
    bodyGrad.addColorStop(1, `rgba(${Math.floor(r * 0.2)},${Math.floor(g * 0.2)},${Math.floor(b * 0.2)},1)`);
    ctx.fillStyle = bodyGrad; ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.clip();
    p.craters.forEach(c => { const cx = p.x + Math.cos(c.angle) * c.dist * p.radius, cy = p.y + Math.sin(c.angle) * c.dist * p.radius, cr = c.size * p.radius; const cg = ctx.createRadialGradient(cx, cy, cr * 0.1, cx, cy, cr); cg.addColorStop(0, 'rgba(0,0,0,0.35)'); cg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
    ctx.strokeStyle = `rgba(${Math.min(255, r + 60)},${Math.min(255, g + 60)},${Math.min(255, b + 60)},0.35)`;
    ctx.lineWidth = 1.5; ctx.shadowBlur = 8; ctx.shadowColor = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.stroke();
    if (p.hasRings) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ringAngle); ctx.scale(1, 0.3); ctx.strokeStyle = `rgba(${r},${g},${b},0.25)`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, p.radius * 1.6, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; ctx.restore();
  });
}

function renderView(s, camObj, vw, vh, trailArr, player) {
  ctx.save();
  if (gameSettings.screenShakeEnabled && screenShake > 0.5) ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
  ctx.translate(-camObj.x, -camObj.y);
  drawGrid(camObj, vw, vh); drawWorldBorder(); drawPlanets(camObj, vw, vh);
  if (stasisTimer > 0) { ctx.save(); ctx.fillStyle = `rgba(100,180,255,${Math.min(1, stasisTimer / 60) * 0.12})`; ctx.fillRect(camObj.x, camObj.y, vw, vh); ctx.restore(); }
  if (magnetTimer > 0) { ctx.save(); const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.008); ctx.strokeStyle = `rgba(255,0,255,${0.1 + pulse * 0.1})`; ctx.lineWidth = 2; ctx.shadowBlur = 15; ctx.shadowColor = '#ff00ff'; for (let r = 0; r < 3; r++) { const radius = 200 + r * 200 - ((Date.now() * 0.1) % 200); if (radius > 0) { ctx.globalAlpha = 0.15 * (1 - radius / 800); ctx.beginPath(); ctx.arc(s.x, s.y, radius, 0, Math.PI * 2); ctx.stroke(); } } ctx.globalAlpha = 1; ctx.restore(); }

  particles.forEach(p => { ctx.fillStyle = p.color; ctx.globalAlpha = p.life / p.maxLife; ctx.fillRect(p.x, p.y, 3, 3); });
  ctx.globalAlpha = 1.0;

  if (isPlaying) {
    // Draw scrap pickups
    scrapPickups.forEach(sp => {
      const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.006 + sp.x);
      ctx.save(); ctx.shadowBlur = 8; ctx.shadowColor = sp.isPowerup ? '#ff00ff' : '#ffaa00';
      ctx.fillStyle = sp.isPowerup ? `rgba(255,0,255,${0.5 + pulse * 0.3})` : `rgba(255,170,0,${0.4 + pulse * 0.3})`;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, 5 + pulse * 2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // Draw turrets
    turrets.forEach(t => {
      ctx.save(); ctx.translate(t.x, t.y);
      ctx.strokeStyle = `rgba(238,221,204,${0.5 + 0.3 * Math.sin(Date.now() * 0.005)})`;
      ctx.lineWidth = 2; ctx.shadowBlur = 10; ctx.shadowColor = '#eeddcc';
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(4, -4); ctx.lineTo(0, 8); ctx.closePath(); ctx.stroke();
      ctx.restore();
    });

    // Draw turret bullets
    turretBullets.forEach(tb => {
      ctx.save(); ctx.fillStyle = '#eeddcc'; ctx.shadowBlur = 8; ctx.shadowColor = '#eeddcc';
      ctx.beginPath(); ctx.arc(tb.x, tb.y, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    });

    // Draw decoys
    decoys.forEach(d => {
      const pulse = 0.3 + 0.3 * Math.sin(Date.now() * 0.008);
      ctx.save(); ctx.translate(d.x, d.y); ctx.globalAlpha = pulse;
      ctx.strokeStyle = '#aabbcc'; ctx.lineWidth = 1.5; ctx.shadowBlur = 15; ctx.shadowColor = '#aabbcc';
      ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '10px Courier New'; ctx.fillStyle = '#aabbcc'; ctx.textAlign = 'center'; ctx.fillText('DECOY', 0, 4);
      ctx.globalAlpha = 1; ctx.restore();
    });

    // Draw gravity wells
    gravityWells.forEach(gw => {
      const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.01);
      ctx.save(); ctx.translate(gw.x, gw.y);
      for (let r = 0; r < 4; r++) {
        const radius = 20 + r * 100 - ((Date.now() * 0.05 + r * 50) % 100);
        if (radius > 0 && radius < 400) {
          ctx.strokeStyle = `rgba(68,0,170,${0.3 * (1 - radius / 400)})`;
          ctx.lineWidth = 2; ctx.shadowBlur = 10; ctx.shadowColor = '#4400aa';
          ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.fillStyle = `rgba(100,0,200,${0.3 + pulse * 0.2})`; ctx.shadowBlur = 20; ctx.shadowColor = '#6600cc';
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    drawMapPickups(); drawEliteDrops(); drawTrail(trailArr);
    if (isActionDown(player, 'up')) drawThruster(s);
    drawShip(s); drawEnemies(); drawBullets(); drawEnemyBullets();

    // Cooldown arc
    if (s.cooldown > 0 && overchargeTimer <= 0) {
      const maxCooldown = Math.max(1, s.cooldownMax * runUpgrades.cooldownMult);
      const pct = Math.min(1, s.cooldown / maxCooldown); ctx.save(); ctx.translate(s.x, s.y);
      ctx.strokeStyle = `rgba(255,0,200,${0.4 + pct * 0.4})`; ctx.lineWidth = 1.5; ctx.shadowBlur = 10; ctx.shadowColor = '#ff00ff';
      ctx.beginPath(); ctx.arc(0, 0, s.radius + 8, -Math.PI / 2, -Math.PI / 2 + (1 - pct) * Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    // Overcharge ring
    if (overchargeTimer > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.015); ctx.save(); ctx.translate(s.x, s.y);
      ctx.strokeStyle = `rgba(255,120,0,${0.6 + pulse * 0.3})`; ctx.lineWidth = 2; ctx.shadowBlur = 20; ctx.shadowColor = '#ff7800';
      ctx.beginPath(); ctx.arc(0, 0, s.radius + 14, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    // Multishot ring
    if (multishotTimer > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.012); ctx.save(); ctx.translate(s.x, s.y);
      ctx.strokeStyle = `rgba(0,200,255,${0.4 + pulse * 0.3})`; ctx.lineWidth = 1.5; ctx.shadowBlur = 15; ctx.shadowColor = '#00c8ff';
      ctx.beginPath(); ctx.arc(0, 0, s.radius + 18, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = '#050510'; ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (coopMode && ship2Active && isPlaying) {
    const halfW = canvas.width / 2;

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, halfW, canvas.height); ctx.clip();
    renderView(ship, cam, halfW, canvas.height, trail, 'p1');
    ctx.restore();

    ctx.save();
    ctx.beginPath(); ctx.rect(halfW, 0, halfW, canvas.height); ctx.clip();
    ctx.translate(halfW, 0);
    renderView(ship2, cam2, halfW, canvas.height, trail2, 'p2');
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(0,255,255,0.6)'; ctx.lineWidth = 2; ctx.shadowBlur = 15; ctx.shadowColor = '#00ffff';
    ctx.beginPath(); ctx.moveTo(halfW, 0); ctx.lineTo(halfW, canvas.height); ctx.stroke();
    ctx.font = 'bold 11px Courier New'; ctx.textAlign = 'center'; ctx.shadowBlur = 0;
    ctx.fillStyle = '#00ffff'; ctx.fillText('P1', halfW / 2, 24);
    ctx.fillStyle = '#ff66aa'; ctx.fillText('P2', halfW + halfW / 2, 24);
    ctx.restore();
  } else {
    renderView(ship, cam, canvas.width, canvas.height, trail, 'p1');
  }
}

function drawTrail(trailArr) {
  trailArr = trailArr || trail;
  if (trailArr.length < 2) return;
  const tid = userProfile.equippedTrail;
  for (let i = 1; i < trailArr.length; i++) {
    const t = i / trailArr.length; ctx.lineWidth = t * 3; ctx.shadowBlur = 8;
    if (tid === 'prism') { const h = (i * 12 + Date.now() * 0.05) % 360; ctx.strokeStyle = `hsla(${h},100%,70%,${t * 0.6})`; ctx.shadowColor = `hsl(${h},100%,70%)`; }
    else if (tid === 'plasma') { ctx.strokeStyle = `rgba(255,80,0,${t * 0.6})`; ctx.shadowColor = '#ff5500'; }
    else if (tid === 'matrix') { ctx.strokeStyle = `rgba(0,255,60,${t * 0.5})`; ctx.shadowColor = '#00ff3c'; }
    else if (tid === 'supernova_trail') { const f = 0.7 + 0.3 * Math.sin(Date.now() * 0.01 + i * 0.5); ctx.strokeStyle = `rgba(255,${Math.floor(200 + 55 * f)},${Math.floor(100 * f)},${t * 0.8})`; ctx.shadowColor = '#ffcc44'; ctx.lineWidth = t * 5; }
    else if (tid === 'hyperdrive_violet') { const ss = Math.min(curVel / 10, 3); ctx.strokeStyle = `rgba(200,0,255,${t * 0.7})`; ctx.shadowColor = '#cc00ff'; ctx.shadowBlur = 10 + ss * 6; ctx.lineWidth = t * (3 + ss); }
    else if (tid === 'glitch_vector') { const gl = Math.random(); if (gl > 0.3) { ctx.strokeStyle = `rgba(${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},${t * 0.6})`; } else { ctx.strokeStyle = `rgba(255,0,80,${t * 0.8})`; } ctx.beginPath(); ctx.moveTo(trailArr[i - 1].x + (Math.random() - 0.5) * 4, trailArr[i - 1].y + (Math.random() - 0.5) * 4); ctx.lineTo(trailArr[i].x, trailArr[i].y); ctx.stroke(); continue; }
    else { ctx.strokeStyle = `rgba(0,136,255,${t * 0.5})`; ctx.shadowColor = '#0088ff'; }
    ctx.beginPath(); ctx.moveTo(trailArr[i - 1].x, trailArr[i - 1].y); ctx.lineTo(trailArr[i].x, trailArr[i].y); ctx.stroke();
  }
}

function shipPath() { ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-12, -11); ctx.lineTo(-6, 0); ctx.lineTo(-12, 11); ctx.closePath(); }

function drawShip(s) {
  s = s || ship;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  const hullId = userProfile.equippedHull, col = s.color;
  if (hullId === 'ghost_matrix') { const gp = 0.4 + 0.3 * Math.sin(Date.now() * 0.004); ctx.globalAlpha = gp; ctx.strokeStyle = 'rgba(0,255,120,0.3)'; ctx.lineWidth = 8; ctx.shadowBlur = 25; ctx.shadowColor = '#00ff78'; shipPath(); ctx.stroke(); ctx.globalAlpha = 0.8; ctx.strokeStyle = `rgba(0,255,120,${0.5 + gp * 0.5})`; ctx.lineWidth = 1.5; shipPath(); ctx.stroke(); ctx.globalAlpha = 1; }
  else if (hullId === 'carbon_hazard') { ctx.strokeStyle = 'rgba(40,40,40,0.5)'; ctx.lineWidth = 8; shipPath(); ctx.stroke(); const sp = (Date.now() * 0.003) % (Math.PI * 2); ctx.strokeStyle = `rgba(255,200,0,${0.5 + 0.3 * Math.sin(sp)})`; ctx.lineWidth = 2; ctx.shadowBlur = 8; ctx.shadowColor = '#ffcc00'; shipPath(); ctx.stroke(); }
  else if (hullId === 'holoshield_pearl') { const h = (Date.now() * 0.03) % 360; ctx.strokeStyle = `hsla(${h},40%,70%,0.25)`; ctx.lineWidth = 10; ctx.shadowBlur = 30; ctx.shadowColor = `hsl(${h},80%,60%)`; shipPath(); ctx.stroke(); ctx.strokeStyle = `hsl(${h},60%,75%)`; ctx.lineWidth = 2; ctx.shadowBlur = 12; shipPath(); ctx.stroke(); }
  else if (hullId === 'wireframe') { ctx.strokeStyle = 'rgba(0,255,200,0.2)'; ctx.lineWidth = 9; ctx.shadowBlur = 30; ctx.shadowColor = '#00ffc8'; shipPath(); ctx.stroke(); ctx.strokeStyle = '#00ffc8'; ctx.lineWidth = 1.5; ctx.shadowBlur = 6; shipPath(); ctx.stroke(); }
  else if (hullId === 'chrome') { const np = planets.reduce((b, p) => { const d = Math.hypot(s.x - p.x, s.y - p.y); return (!b || d < b.d) ? { d, color: p.color } : b; }, null); const sc = np && np.d < 400 ? np.color : '#ffffff'; ctx.strokeStyle = `${sc}55`; ctx.lineWidth = 9; ctx.shadowBlur = 25; ctx.shadowColor = sc; shipPath(); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.shadowBlur = 10; shipPath(); ctx.stroke(); }
  else { ctx.strokeStyle = col + '59'; ctx.lineWidth = 7; ctx.shadowBlur = 30; ctx.shadowColor = col; shipPath(); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.shadowBlur = 14; shipPath(); ctx.stroke(); }
  if (shieldActive) { const p = 0.5 + 0.5 * Math.sin(Date.now() * 0.006); ctx.strokeStyle = `rgba(100,200,255,${0.4 + p * 0.4})`; ctx.lineWidth = 2; ctx.shadowBlur = 20; ctx.shadowColor = '#64c8ff'; ctx.beginPath(); ctx.arc(0, 0, s.radius + 12, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}

function drawThruster(s) {
  s = s || ship;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  const len = 10 + Math.random() * 12; let c1 = 'rgba(0,200,255,0.9)', c2 = 'rgba(0,0,100,0)';
  const tid = userProfile.equippedTrail;
  if (tid === 'plasma') { c1 = 'rgba(255,120,0,0.9)'; c2 = 'rgba(80,0,0,0)'; }
  else if (tid === 'supernova_trail') { c1 = 'rgba(255,200,50,0.9)'; c2 = 'rgba(255,80,0,0)'; }
  else if (tid === 'hyperdrive_violet') { c1 = 'rgba(200,0,255,0.9)'; c2 = 'rgba(80,0,120,0)'; }
  const grad = ctx.createLinearGradient(-6, 0, -6 - len, 0); grad.addColorStop(0, c1); grad.addColorStop(1, c2);
  ctx.strokeStyle = grad; ctx.lineWidth = 4 + Math.random() * 2; ctx.shadowBlur = 20; ctx.shadowColor = c1;
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-6 - len, (Math.random() - 0.5) * 5); ctx.stroke();
  ctx.restore();
}

function drawBullets() {
  bullets.forEach(b => {
    const alpha = b.life / b.maxLife; ctx.save();
    if (b.isMine) { const p = 0.5 + 0.5 * Math.sin(Date.now() * 0.008 + b.x); ctx.strokeStyle = `rgba(0,255,180,${0.4 + p * 0.5})`; ctx.lineWidth = 1.5; ctx.shadowBlur = 12 + p * 8; ctx.shadowColor = '#00ffb4'; ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = `rgba(0,255,180,${0.1 + p * 0.1})`; ctx.fill(); }
    else if (b.isBeam) { ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx)); ctx.strokeStyle = `rgba(200,0,255,${alpha * 0.3})`; ctx.lineWidth = 36; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(12, 0); ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.lineWidth = 3; ctx.shadowBlur = 20; ctx.shadowColor = '#cc00ff'; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(12, 0); ctx.stroke(); }
    else if (b.isGravBomb) { const p = 0.5 + 0.5 * Math.sin(Date.now() * 0.01); ctx.fillStyle = `rgba(68,0,170,${0.5 + p * 0.3})`; ctx.shadowBlur = 15; ctx.shadowColor = '#4400aa'; ctx.beginPath(); ctx.arc(b.x, b.y, 6 + p * 2, 0, Math.PI * 2); ctx.fill(); }
    else if (b.isHoming) { ctx.fillStyle = `rgba(136,255,0,${alpha})`; ctx.shadowBlur = 8; ctx.shadowColor = '#88ff00'; ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); }
    else if (b.isRicochet) { ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx)); const c = b.bounces > 0 ? `rgba(255,68,170,${alpha})` : `rgba(255,200,220,${alpha})`; ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.shadowBlur = 12; ctx.shadowColor = '#ff44aa'; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(6, 0); ctx.stroke(); }
    else { ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx)); const grad = ctx.createLinearGradient(-25, 0, 8, 0); grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(1, `rgba(255,255,255,${alpha})`); ctx.strokeStyle = grad; ctx.lineWidth = 6; ctx.shadowBlur = 20; ctx.shadowColor = ship.color; ctx.beginPath(); ctx.moveTo(-25, 0); ctx.lineTo(8, 0); ctx.stroke(); }
    ctx.restore();
  });
}

function drawMapPickups() {
  mapPickups.forEach(pk => { const p = 0.5 + 0.5 * Math.sin(pk.pulse); ctx.save(); ctx.shadowBlur = 10 + p * 10; ctx.shadowColor = '#ffff00'; ctx.strokeStyle = `rgba(255,220,0,${0.4 + p * 0.5})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(pk.x, pk.y, 14 + p * 3, 0, Math.PI * 2); ctx.stroke(); ctx.font = '18px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pk.icon, pk.x, pk.y); ctx.restore(); });
}

function drawEliteDrops() {
  eliteDrops.forEach(d => {
    const p = 0.5 + 0.5 * Math.sin(d.pulse);
    const fade = d.life < 180 ? 0.3 + 0.7 * Math.abs(Math.sin(d.life * 0.15)) : 1;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(d.x, d.y);
    ctx.rotate(d.pulse * 0.3);
    ctx.shadowBlur = 16 + p * 10;
    ctx.shadowColor = d.color;
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -15 - p * 2);
    ctx.lineTo(15 + p * 2, 0);
    ctx.lineTo(0, 15 + p * 2);
    ctx.lineTo(-15 - p * 2, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = `${d.color}22`;
    ctx.fill();
    ctx.rotate(-d.pulse * 0.3);
    ctx.font = '15px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = d.color;
    ctx.fillText(d.type === 'life' ? '❤' : (d.type === 'shield' ? '🛡' : '◆'), 0, 1);
    ctx.restore();
  });
}

function drawEnemies() {
  enemies.forEach(e => {
    ctx.save();
    ctx.translate(e.x, e.y);
    const facing = (Math.hypot(e.vx, e.vy) > 0.15) ? Math.atan2(e.vy, e.vx) : e.angle;
    const flashing = e.hitFlash > 0;
    const stroke = flashing ? '#ffffff' : e.color;

    if (e.isBoss) {
      ctx.rotate(Date.now() * 0.0004);
      ctx.strokeStyle = flashing ? '#ffffff' : (e.enraged ? 'rgba(255,136,0,0.8)' : 'rgba(255,0,85,0.7)');
      ctx.lineWidth = 3;
      ctx.shadowBlur = e.enraged ? 36 : 28;
      ctx.shadowColor = e.enraged ? '#ff8800' : '#ff0055';
      for (let ring = 0; ring < 3; ring++) {
        ctx.beginPath();
        ctx.arc(0, 0, e.radius - ring * 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let spike = 0; spike < 6; spike++) {
        const a = (spike / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (e.radius - 4), Math.sin(a) * (e.radius - 4));
        ctx.lineTo(Math.cos(a) * (e.radius + 16), Math.sin(a) * (e.radius + 16));
        ctx.stroke();
      }
      ctx.fillStyle = flashing ? 'rgba(255,255,255,0.35)' : 'rgba(255,0,85,0.18)';
      ctx.beginPath(); ctx.arc(0, 0, e.radius - 6, 0, Math.PI * 2); ctx.fill();
    } else if (e.type === 'lancer') {
      ctx.rotate(e.angle);
      if (e.aimTimer > 0) {
        const charge = 1 - e.aimTimer / 30;
        ctx.strokeStyle = `rgba(255,170,0,${0.15 + charge * 0.55})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(e.radius, 0); ctx.lineTo(e.radius + 650, 0); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.moveTo(20, 0); ctx.lineTo(0, -13); ctx.lineTo(-14, 0); ctx.lineTo(0, 13); ctx.closePath();
      ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.shadowBlur = 12; ctx.shadowColor = e.color;
      ctx.stroke();
      ctx.fillStyle = flashing ? 'rgba(255,255,255,0.3)' : 'rgba(255,170,0,0.15)'; ctx.fill();
      ctx.fillStyle = flashing ? '#ffffff' : '#ffaa00';
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
    } else if (e.type === 'splitter') {
      ctx.rotate(e.angle);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const x = Math.cos(a) * e.radius, y = Math.sin(a) * e.radius;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.shadowBlur = 14; ctx.shadowColor = e.color;
      ctx.stroke();
      ctx.fillStyle = flashing ? 'rgba(255,255,255,0.3)' : 'rgba(170,102,255,0.18)'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.rotate(facing);
      const scale = e.radius / 15;
      ctx.beginPath();
      ctx.moveTo(15 * scale, 0);
      ctx.lineTo(-10 * scale, -10 * scale);
      ctx.lineTo(-5 * scale, 0);
      ctx.lineTo(-10 * scale, 10 * scale);
      ctx.closePath();
      ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.shadowBlur = 10; ctx.shadowColor = e.color;
      ctx.stroke();
      ctx.fillStyle = flashing ? 'rgba(255,255,255,0.35)' : `rgba(255,51,102,0.2)`;
      ctx.fill();
    }

    if (e.isElite && !e.isBoss) {
      ctx.shadowBlur = 16;
      ctx.shadowColor = '#ffd700';
      ctx.strokeStyle = `rgba(255,215,0,${0.55 + 0.25 * Math.sin(Date.now() * 0.006)})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (!e.isBoss && e.maxHp > 1) {
      const w = e.radius * 1.8;
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-w / 2, -e.radius - 12, w, 3);
      ctx.fillStyle = e.isElite ? '#ffd700' : e.color;
      ctx.fillRect(-w / 2, -e.radius - 12, w * Math.max(0, e.hp / e.maxHp), 3);
    }
    ctx.restore();
  });
}

function drawEnemyBullets() {
  enemyBullets.forEach(b => {
    ctx.save();
    ctx.fillStyle = b.color;
    ctx.shadowBlur = 14;
    ctx.shadowColor = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}


// ══════════════════════════════════════════
//  TOAST
// ══════════════════════════════════════════
let toastTimeout = null, lastToastMsg = '', lastToastAt = 0;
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
function refreshShopBalance() { document.getElementById('shopTokenVault').textContent = `${userProfile.tokens} Tokens`; }

document.querySelectorAll('.shop-tab').forEach(tab => {
  tab.addEventListener('click', () => { document.querySelectorAll('.shop-tab').forEach(t => t.classList.remove('active')); document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active')); tab.classList.add('active'); document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active'); });
});

function renderShop() { renderShips(); renderPowerups(); renderCosmetics(); }

function renderShips() {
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
function loop(now) {
  if (!lastFrameTime) lastFrameTime = now;
  const frameTime = Math.min(now - lastFrameTime, MAX_FRAME_MS);
  lastFrameTime = now;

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

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
