// ══════════════════════════════════════════
//  DELTA-V — RENDERING
//  World, ship, enemy, bullet, pickup, and effect drawing.
//  Uses canvas/state globals declared in game.js at call time.
// ══════════════════════════════════════════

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
  if (gameSettings.screenShakeEnabled && screenShake > 0.5) {
    const shakeAmp = gameSettings.reducedFlash ? screenShake * 0.35 : screenShake;
    ctx.translate((Math.random() - 0.5) * shakeAmp, (Math.random() - 0.5) * shakeAmp);
  }
  ctx.translate(-camObj.x, -camObj.y);
  drawGrid(camObj, vw, vh); drawWorldBorder(); drawPlanets(camObj, vw, vh);
  if (brActive) drawBrZone(camObj, vw, vh);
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

    drawMapPickups(); drawEliteDrops(); drawEnemyMines(); drawTrail(trailArr);
    if (brActive) drawBrShips(camObj, vw, vh);
    if (isActionDown(player, 'up')) drawThruster(s);
    if (!(brActive && s.dead)) drawShip(s);
    if (s.downTimer > 0) drawDownedOverlay(s);
    if (coopMode && ship2Active) {
      const partner = s === ship ? ship2 : ship;
      if (partner.downTimer > 0) drawPartnerHint(s, partner, camObj, vw, vh);
    }
    drawEnemies(); drawBullets(); drawEnemyBullets();

    // Cooldown arc
    if (s.cooldown > 0 && overchargeTimer <= 0 && !(brActive && s.dead)) {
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
  ctx.clearRect(0, 0, viewW, viewH); ctx.fillStyle = '#050510'; ctx.fillRect(0, 0, viewW, viewH);

  if (coopMode && ship2Active && isPlaying) {
    const halfW = viewW / 2;

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, halfW, viewH); ctx.clip();
    renderView(ship, cam, halfW, viewH, trail, 'p1');
    ctx.restore();

    ctx.save();
    ctx.beginPath(); ctx.rect(halfW, 0, halfW, viewH); ctx.clip();
    ctx.translate(halfW, 0);
    renderView(ship2, cam2, halfW, viewH, trail2, 'p2');
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(0,255,255,0.6)'; ctx.lineWidth = 2; ctx.shadowBlur = 15; ctx.shadowColor = '#00ffff';
    ctx.beginPath(); ctx.moveTo(halfW, 0); ctx.lineTo(halfW, viewH); ctx.stroke();
    ctx.font = 'bold 11px Courier New'; ctx.textAlign = 'center'; ctx.shadowBlur = 0;
    ctx.fillStyle = '#00ffff'; ctx.fillText('P1', halfW / 2, 24);
    ctx.fillStyle = '#ff66aa'; ctx.fillText('P2', halfW + halfW / 2, 24);
    ctx.restore();
  } else {
    renderView(ship, cam, viewW, viewH, trail, 'p1');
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
  if (hasShield()) {
    const p = 0.5 + 0.5 * Math.sin(Date.now() * 0.006);
    ctx.strokeStyle = `rgba(100,200,255,${0.4 + p * 0.4})`;
    ctx.lineWidth = 2; ctx.shadowBlur = 20; ctx.shadowColor = '#64c8ff';
    ctx.beginPath(); ctx.arc(0, 0, s.radius + 12, 0, Math.PI * 2); ctx.stroke();
    if (shieldCharges >= 2) {
      ctx.strokeStyle = `rgba(100,200,255,${0.25 + p * 0.3})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, s.radius + 18, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (s.hitRing > 0) {
    // Hull hit: red ring expands outward. Faint and thin with reduced flashing.
    const t = Math.min(1, s.hitRing / 26);
    ctx.strokeStyle = `rgba(255,90,90,${(gameSettings.reducedFlash ? 0.22 : 0.7) * t})`;
    ctx.lineWidth = gameSettings.reducedFlash ? 1.5 : 3;
    ctx.shadowBlur = gameSettings.reducedFlash ? 0 : 16; ctx.shadowColor = '#ff5a5a';
    ctx.beginPath(); ctx.arc(0, 0, s.radius + 10 + (1 - t) * 14, 0, Math.PI * 2); ctx.stroke();
  }
  if (s.shieldRing > 0) {
    // Shield absorb: blue ring expands outward.
    const t = Math.min(1, s.shieldRing / 22);
    ctx.strokeStyle = `rgba(100,200,255,${0.7 * t})`;
    ctx.lineWidth = 3;
    ctx.shadowBlur = gameSettings.reducedFlash ? 0 : 20; ctx.shadowColor = '#64c8ff';
    ctx.beginPath(); ctx.arc(0, 0, s.radius + 12 + (1 - t) * 12, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawDownedOverlay(s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  const p = 0.5 + 0.5 * Math.sin(Date.now() * 0.008);
  ctx.strokeStyle = `rgba(255,170,0,${0.5 + p * 0.4})`;
  ctx.lineWidth = 2;
  ctx.shadowBlur = 14; ctx.shadowColor = '#ffaa00';
  ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.arc(0, 0, s.radius + 14, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  if (reviveProgress > 0) {
    ctx.strokeStyle = '#44ff88'; ctx.lineWidth = 3; ctx.shadowColor = '#44ff88'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(0, 0, s.radius + 20, -Math.PI / 2, -Math.PI / 2 + (reviveProgress / 60) * Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#ffaa00';
  ctx.font = 'bold 10px Courier New';
  ctx.textAlign = 'center';
  ctx.fillText(`${s === ship ? 'P1' : 'P2'} DOWN ${Math.ceil(s.downTimer / 60)}s`, 0, -(s.radius + 24));
  ctx.restore();
}

// Edge arrow that points from the active partner toward a downed ship off-screen.
function drawPartnerHint(s, partner, camObj, vw, vh) {
  const px = partner.x - camObj.x, py = partner.y - camObj.y;
  const onScreen = px > 24 && px < vw - 24 && py > 24 && py < vh - 24;
  if (onScreen) return;
  const cx = s.x - camObj.x, cy = s.y - camObj.y;
  const angle = Math.atan2(py - cy, px - cx);
  const margin = 40;
  const halfW = Math.max(1, vw / 2 - margin), halfH = Math.max(1, vh / 2 - margin);
  const ca = Math.abs(Math.cos(angle)), sa = Math.abs(Math.sin(angle));
  const t = Math.min(ca > 0.0001 ? halfW / ca : Infinity, sa > 0.0001 ? halfH / sa : Infinity);
  const lx = Math.max(margin, Math.min(vw - margin, cx + Math.cos(angle) * t));
  const ly = Math.max(margin, Math.min(vh - margin, cy + Math.sin(angle) * t));
  const dist = Math.round(Math.hypot(partner.x - s.x, partner.y - s.y) / 10);
  const p = gameSettings.reducedFlash ? 0.4 : 0.5 + 0.5 * Math.sin(Date.now() * 0.01);
  ctx.save();
  ctx.translate(camObj.x + lx, camObj.y + ly);
  ctx.strokeStyle = `rgba(255,170,0,${0.65 + p * 0.3})`;
  ctx.fillStyle = `rgba(255,170,0,${0.12 + p * 0.1})`;
  ctx.lineWidth = 2;
  ctx.shadowBlur = gameSettings.reducedFlash ? 0 : 12;
  ctx.shadowColor = '#ffaa00';
  ctx.save();
  ctx.rotate(angle);
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-8, -8); ctx.lineTo(-3, 0); ctx.lineTo(-8, 8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffcc55';
  ctx.font = 'bold 9px Courier New';
  ctx.textAlign = 'center';
  let labelX = 0;
  if (lx > vw - 100) { ctx.textAlign = 'right'; labelX = 26; }
  else if (lx < 100) { ctx.textAlign = 'left'; labelX = -26; }
  ctx.fillText(`${partner === ship ? 'P1' : 'P2'} DOWN · ${dist}m`, labelX, ly < 80 ? 22 : -16);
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
    ctx.moveTo(0, -17 - p * 2);
    ctx.lineTo(17 + p * 2, 0);
    ctx.lineTo(0, 17 + p * 2);
    ctx.lineTo(-17 - p * 2, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = `${d.color}22`;
    ctx.fill();
    ctx.rotate(-d.pulse * 0.3);
    ctx.strokeStyle = d.color;
    ctx.fillStyle = d.color;
    ctx.lineWidth = 2.5;
    if (d.type === 'life') {
      ctx.beginPath();
      ctx.moveTo(-6, 0); ctx.lineTo(6, 0);
      ctx.moveTo(0, -6); ctx.lineTo(0, 6);
      ctx.stroke();
    } else if (d.type === 'shield') {
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(6, -4);
      ctx.lineTo(6, 1);
      ctx.quadraticCurveTo(6, 6, 0, 8);
      ctx.quadraticCurveTo(-6, 6, -6, 1);
      ctx.lineTo(-6, -4);
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 6);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawEnemies() {
  enemies.forEach(e => {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.type === 'mender' && e.healFlash > 0) {
      const ally = enemies.find(a => a.id === e.healTargetId);
      if (ally) {
        ctx.save();
        ctx.strokeStyle = `rgba(68,255,136,${(e.healFlash / 18) * 0.55})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ally.x - e.x, ally.y - e.y); ctx.stroke();
        ctx.restore();
      }
    }
    const facing = (Math.hypot(e.vx, e.vy) > 0.15) ? Math.atan2(e.vy, e.vx) : e.angle;
    const flashing = e.hitFlash > 0 && !gameSettings.reducedFlash;
    const stroke = flashing ? '#ffffff' : e.color;

    if (e.isBoss && e.bossKind === 'sentinel') {
      ctx.rotate(-Date.now() * 0.00035);
      ctx.strokeStyle = flashing ? '#ffffff' : (e.enraged ? 'rgba(255,102,255,0.85)' : 'rgba(170,68,255,0.8)');
      ctx.lineWidth = 2.5;
      ctx.shadowBlur = e.enraged ? 34 : 26;
      ctx.shadowColor = e.enraged ? '#ff66ff' : '#aa44ff';
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const x = Math.cos(a) * e.radius, y = Math.sin(a) * e.radius;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.rotate(Date.now() * 0.0009);
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(a) * (e.radius * 0.62), y = Math.sin(a) * (e.radius * 0.62);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = flashing ? 'rgba(255,255,255,0.4)' : (e.enraged ? 'rgba(255,102,255,0.3)' : 'rgba(170,68,255,0.22)');
      ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = flashing ? '#ffffff' : (e.enraged ? '#ff66ff' : '#aa44ff');
      ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.2, 0, Math.PI * 2); ctx.stroke();
    } else if (e.isBoss) {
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
    } else if (e.type === 'miner') {
      ctx.rotate(e.angle);
      ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.shadowBlur = 12; ctx.shadowColor = e.color;
      ctx.beginPath();
      ctx.moveTo(16, 0); ctx.lineTo(0, -14); ctx.lineTo(-16, 0); ctx.lineTo(0, 14); ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = flashing ? 'rgba(255,255,255,0.3)' : 'rgba(255,136,68,0.18)';
      ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.stroke();
    } else if (e.type === 'mender') {
      ctx.rotate(e.angle);
      ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.shadowBlur = 14; ctx.shadowColor = e.color;
      ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = flashing ? 'rgba(255,255,255,0.3)' : 'rgba(68,255,136,0.16)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-7, 0); ctx.lineTo(7, 0);
      ctx.moveTo(0, -7); ctx.lineTo(0, 7);
      ctx.stroke();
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

function drawEnemyMines() {
  enemyMines.forEach(m => {
    const armed = m.armTimer <= 0;
    const blink = armed ? 0.55 + 0.45 * Math.sin(m.pulse * 2) : 0.35;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.pulse * 0.4);
    const cbMine = gameSettings.colorblindSafe;
    ctx.strokeStyle = cbMine ? `rgba(204,121,167,${blink})` : `rgba(255,136,68,${blink})`;
    ctx.fillStyle = cbMine ? `rgba(150,70,180,${armed ? 0.2 : 0.08})` : `rgba(255,80,40,${armed ? 0.18 : 0.08})`;
    ctx.shadowBlur = armed ? 16 : 8;
    ctx.shadowColor = cbMine ? '#cc79a7' : '#ff8844';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, m.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (m.radius - 2), Math.sin(a) * (m.radius - 2));
      ctx.lineTo(Math.cos(a) * (m.radius + 6), Math.sin(a) * (m.radius + 6));
      ctx.stroke();
    }
    ctx.fillStyle = cbMine ? `rgba(255,235,255,${blink})` : `rgba(255,200,120,${blink})`;
    ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
}

function drawEnemyBullets() {
  const cbSafe = gameSettings.colorblindSafe;
  enemyBullets.forEach(b => {
    ctx.save();
    const col = cbSafe ? '#E69F00' : b.color;
    ctx.fillStyle = col;
    ctx.shadowBlur = 14;
    ctx.shadowColor = col;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    if (cbSafe) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}
