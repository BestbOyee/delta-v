// ══════════════════════════════════════════
//  DELTA-V — STATIC DATA
//  Ships, modules, powerups, codex, cosmetics, achievements,
//  run modes, contracts, enemies, bosses, wave anomalies, upgrades.
// ══════════════════════════════════════════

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
    unique: 'SENSOR DAMPENER: Enemies outside 400 px (normal: 1000 px) pursue at 55% thrust.',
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


// Alternate unlock goals: reach the goal to own the ship without tokens.
const SHIP_UNLOCK_GOALS = {
  corvette: { stat: 'bestWave', target: 3, label: 'Reach wave 3' },
  breacher: { stat: 'totalKills', target: 40, label: 'Destroy 40 enemies in total' },
  vulture: { stat: 'bestWave', target: 6, label: 'Reach wave 6' },
  sniper: { stat: 'bestScore', target: 6000, label: 'Score 6,000 in one run' },
  warden: { stat: 'totalRuns', target: 5, label: 'Complete 5 runs' },
  leech: { stat: 'bossKills', target: 2, label: 'Destroy 2 bosses' },
  vector: { stat: 'bestWave', target: 10, label: 'Reach wave 10' },
  ricochet: { stat: 'totalKills', target: 200, label: 'Destroy 200 enemies in total' },
  mirage: { stat: 'bestScore', target: 12000, label: 'Score 12,000 in one run' },
  architect: { stat: 'bossKills', target: 5, label: 'Destroy 5 bosses' },
  infiltrator: { stat: 'bestWave', target: 15, label: 'Reach wave 15' },
  swarm: { stat: 'totalKills', target: 400, label: 'Destroy 400 enemies in total' },
  orbit: { stat: 'bestScore', target: 20000, label: 'Score 20,000 in one run' },
};

// ══════════════════════════════════════════
//  SHIP MODULES (permanent, per-ship)
// ══════════════════════════════════════════
const MODULE_CATALOG = [
  {
    id: 'thrusters', icon: '🔥', name: 'Ion Thrusters',
    desc: 'Adds thrust to the hull drive.', effect: '+8% thrust per level',
    maxLevel: 3, costs: [900, 1700, 2800],
  },
  {
    id: 'plating', icon: '🛡', name: 'Ablative Plating',
    desc: 'Extra layers over the cockpit frame.', effect: '+1 starting life per level',
    maxLevel: 3, costs: [1000, 1900, 3200],
  },
  {
    id: 'capacitor', icon: '⚡', name: 'Weapon Capacitor',
    desc: 'Feeds the weapon array faster.', effect: '−6% reload time per level',
    maxLevel: 3, costs: [950, 1800, 3000],
  },
];

function getShipModules(shipId) {
  if (!userProfile.shipModules) userProfile.shipModules = {};
  if (!userProfile.shipModules[shipId]) userProfile.shipModules[shipId] = {};
  return userProfile.shipModules[shipId];
}

function getModuleLevel(id) { return getShipModules(userProfile.equippedShip)[id] || 0; }

function buyModule(id) {
  const def = MODULE_CATALOG.find(m => m.id === id);
  if (!def) return;
  const mods = getShipModules(userProfile.equippedShip);
  const level = mods[id] || 0;
  if (level >= def.maxLevel) return;
  const cost = def.costs[level];
  if (userProfile.tokens < cost) { showToast('INSUFFICIENT TOKENS'); return; }
  userProfile.tokens -= cost;
  mods[id] = level + 1;
  saveProfile();
  refreshShopBalance();
  renderModules();
  showToast(`${def.name.toUpperCase()} — LEVEL ${level + 1}`);
}

function applyShipModules() {
  const mods = getShipModules(userProfile.equippedShip);
  const thrustLv = mods.thrusters || 0;
  const plateLv = mods.plating || 0;
  const capLv = mods.capacitor || 0;
  const thrustMult = 1 + 0.08 * thrustLv;
  const cdMult = Math.max(0.7, 1 - 0.06 * capLv);
  for (const s of [ship, ship2]) {
    s.thrust *= thrustMult;
    s.cooldownMax = Math.max(20, Math.round(s.cooldownMax * cdMult));
  }
  ship.moduleLifeBonus = plateLv;
}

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
      grantShield();
      showToast(coopMode && ship2Active ? 'SHIELD ONLINE — 2 SHARED CHARGES' : 'SHIELD ONLINE');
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
        if (screenX > -50 && screenX < viewW + 50 && screenY > -50 && screenY < viewH + 50) {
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
//  CODEX ENTRIES
// ══════════════════════════════════════════
const CODEX_CATEGORIES = ['Enemies', 'Bosses', 'Anomalies', 'Powerups'];
const CODEX_ENTRIES = [
  { id: 'enemy:chaser', cat: 'Enemies', icon: '🔺', name: 'Chaser', desc: 'Fast pursuit craft that hunts ships across the whole sector and rams them.' },
  { id: 'enemy:lancer', cat: 'Enemies', icon: '🔶', name: 'Lancer', desc: 'Holds mid range, strafes, and fires a charged aimed shot.' },
  { id: 'enemy:splitter', cat: 'Enemies', icon: '⬢', name: 'Splitter', desc: 'Tough hex craft that breaks into two shards when destroyed.' },
  { id: 'enemy:shard', cat: 'Enemies', icon: '🔹', name: 'Shard', desc: 'Small, fast fragment. Fragile but hard to track.' },
  { id: 'enemy:miner', cat: 'Enemies', icon: '💠', name: 'Miner', desc: 'Keeps its distance and lays armed mines. Mines burst into eight radial shots.' },
  { id: 'enemy:mender', cat: 'Enemies', icon: '➕', name: 'Mender', desc: 'Hovers away from ships and repairs damaged allies in range.' },
  { id: 'enemy:elite', cat: 'Enemies', icon: '⭐', name: 'Elite', desc: 'Reinforced hostile. 2.5× health, 3× score, and always drops a reward cache.' },
  { id: 'boss:dreadnought', cat: 'Bosses', icon: '🛸', name: 'Dreadnought', desc: 'Waves 5, 15, 25… Alternates aimed bursts with 14-shot rings. Summons two chasers per cycle. Enrages below 35% health.' },
  { id: 'boss:sentinel', cat: 'Bosses', icon: '🔮', name: 'Sentinel Prime', desc: 'Waves 10, 20, 30… Fires rotating spiral rings and summons one lancer per cycle. Enrages below 35% health.' },
  { id: 'modifier:armored', cat: 'Anomalies', icon: '🛡', name: 'Armored Column', desc: 'Enemies gain +1 HP. Score +25%.' },
  { id: 'modifier:swift', cat: 'Anomalies', icon: '🌩', name: 'Ion Storm', desc: 'Enemies move 18% faster. Score +15%.' },
  { id: 'modifier:swarm', cat: 'Anomalies', icon: '🐝', name: 'Swarm Surge', desc: 'Extra hostiles with faster spawns. Score +20%.' },
  { id: 'modifier:volatile', cat: 'Anomalies', icon: '💥', name: 'Volatile Cores', desc: 'Enemies burst into shrapnel on death. Score +30%.' },
  { id: 'modifier:overcharged', cat: 'Anomalies', icon: '🔫', name: 'Overcharged', desc: 'Enemy shots move 30% faster. Score +25%.' },
  { id: 'modifier:eliteHunt', cat: 'Anomalies', icon: '🎯', name: 'Elite Hunt', desc: 'Elite enemies appear twice as often. Score +30%.' },
  ...POWERUP_CATALOG.filter(p => !p.comingSoon).map(p => ({ id: 'powerup:' + p.id, cat: 'Powerups', icon: p.icon, name: p.name, desc: p.effect })),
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
  { id: 'settings_tinkerer', cat: 'Economy', icon: '⚙️', name: 'Settings Tinkerer', desc: 'Change at least four settings.', reward: 100, rewardType: 'token', secret: false },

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


const RUN_MODES = {
  standard: { name: 'STANDARD', desc: 'Classic waves · upgrade every wave' },
  endless: { name: 'ENDLESS', desc: 'Denser waves · upgrade every 3 waves' },
  bossrush: { name: 'BOSS RUSH', desc: 'A boss every wave · no filler' },
  daily: { name: 'DAILY', desc: 'Fixed seed · best score saved' },
};


// Contracts: three optional goals per run. Rewards pay tokens immediately.
const CONTRACT_POOL = [
  { id: 'kills', event: 'kill', target: 20, reward: 500, modes: ['standard', 'endless', 'daily'], text: n => `Destroy ${n} hostiles` },
  { id: 'elites', event: 'eliteKill', target: 2, reward: 750, modes: ['standard', 'endless', 'daily'], text: n => `Destroy ${n} elites` },
  { id: 'boss', event: 'bossKill', target: 1, reward: 650, modes: ['standard', 'endless', 'daily', 'bossrush'], text: () => 'Destroy a boss' },
  { id: 'caches', event: 'cache', target: 2, reward: 550, modes: ['standard', 'endless', 'daily'], text: n => `Collect ${n} elite caches` },
  { id: 'wave', event: 'wave', target: 5, reward: 650, modes: ['standard', 'endless', 'daily', 'bossrush'], text: n => `Reach wave ${n}` },
  { id: 'score', event: 'score', target: 6000, reward: 500, modes: ['standard', 'endless', 'daily', 'bossrush'], text: n => `Bank ${n} score` },
  { id: 'flawless', event: 'flawlessWave', target: 2, reward: 900, modes: ['standard', 'endless', 'daily', 'bossrush'], text: n => `Clear ${n} waves untouched` },
];


const ENEMY_TYPES = {
  chaser: { radius: 15, hp: 1, score: 100, thrust: 0.08, drag: 0.98, speedLimit: 4.0, color: '#ff3366' },
  lancer: { radius: 16, hp: 2, score: 180, thrust: 0.055, drag: 0.985, speedLimit: 3.2, color: '#ffaa00' },
  splitter: { radius: 22, hp: 3, score: 220, thrust: 0.05, drag: 0.985, speedLimit: 2.8, color: '#aa66ff' },
  shard: { radius: 9, hp: 1, score: 40, thrust: 0.11, drag: 0.98, speedLimit: 4.8, color: '#cc88ff' },
  miner: { radius: 18, hp: 2, score: 240, thrust: 0.045, drag: 0.985, speedLimit: 2.6, color: '#ff8844' },
  mender: { radius: 17, hp: 3, score: 260, thrust: 0.05, drag: 0.985, speedLimit: 2.8, color: '#44ff88' },
  boss: { radius: 52, hp: 1, score: 1500, thrust: 0.04, drag: 0.99, speedLimit: 2.2, color: '#ff0055' },
};

// Boss variants alternate every five waves: Dreadnought on 5, 15, 25..., Sentinel on 10, 20, 30...
const BOSS_KINDS = {
  dreadnought: {
    name: 'DREADNOUGHT', color: '#ff0055', hpBase: 24, score: 1500,
    hoverMin: 300, hoverMax: 430, accel: 0.04, burstEvery: 100, addEvery: 300, addType: 'chaser', addCount: 2, speedLimit: 2.2,
  },
  sentinel: {
    name: 'SENTINEL PRIME', color: '#aa44ff', hpBase: 20, score: 1800,
    hoverMin: 440, hoverMax: 620, accel: 0.032, burstEvery: 120, addEvery: 420, addType: 'lancer', addCount: 1, speedLimit: 1.9,
  },
};

// Each non-boss wave from wave 3 onward can roll one of these anomalies.
const WAVE_MODIFIERS = [
  { id: 'none', name: 'CLEAR SPACE', desc: 'No anomalies detected', color: '#00ffcc', spawnMult: 1, hpBonus: 0, speedMult: 1, scoreMult: 1 },
  { id: 'armored', name: 'ARMORED COLUMN', desc: 'Enemies +1 HP · +25% score', color: '#66ccff', spawnMult: 1, hpBonus: 1, speedMult: 1, scoreMult: 1.25 },
  { id: 'swift', name: 'ION STORM', desc: 'Enemies 18% faster · +15% score', color: '#ffaa33', spawnMult: 1, hpBonus: 0, speedMult: 1.18, scoreMult: 1.15 },
  { id: 'swarm', name: 'SWARM SURGE', desc: 'Extra hostiles · faster spawns · +20% score', color: '#ff66cc', spawnMult: 0.7, hpBonus: 0, speedMult: 1, scoreMult: 1.2 },
  { id: 'volatile', name: 'VOLATILE CORES', desc: 'Enemies burst into shrapnel on death · +30% score', color: '#ff5566', spawnMult: 1, hpBonus: 0, speedMult: 1, scoreMult: 1.3 },
  { id: 'overcharged', name: 'OVERCHARGED', desc: 'Enemy shots 30% faster · +25% score', color: '#ffee55', spawnMult: 1, hpBonus: 0, speedMult: 1, scoreMult: 1.25 },
  { id: 'eliteHunt', name: 'ELITE HUNT', desc: 'Elite chance ×2 · +30% score', color: '#aa88ff', spawnMult: 1, hpBonus: 0, speedMult: 1, scoreMult: 1.3 },
];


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
    available: () => !hasShield(),
    apply: () => { grantShield(); },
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


