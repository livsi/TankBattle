function updateAI(t) {
  if (t.hp <= 0) return;
  if (t.reload > 0) t.reload--;

  const d = DIFF[aiDifficulty];

  // --- Долгое стояние на месте: сравниваем с позицией начала прошлого кадра ---
  const movedLastFrame = (t.x !== (t.aiPrevX ?? t.x) || t.y !== (t.aiPrevY ?? t.y));
  t.longStuckTimer = movedLastFrame ? 0 : (t.longStuckTimer || 0) + 1;
  t.aiPrevX = t.x;
  t.aiPrevY = t.y;

  if (t.longStuckTimer >= AI_STUCK_LIMIT) {
    t.roamTarget = {
      x: 3 + Math.random() * (COLS - 6),
      y: 3 + Math.random() * (ROWS - 6)
    };
    t.longStuckTimer = 0;
    t.stuckTimer = 0;
  }

  // --- Режим бродяжничества: двигаемся к случайной точке ---
  if (t.roamTarget) {
    const rdx = t.roamTarget.x - t.x, rdy = t.roamTarget.y - t.y;
    if (Math.hypot(rdx, rdy) < 2) {
      t.roamTarget = null;
    } else {
      const rAngle = Math.atan2(rdx, -rdy);
      const rDiff  = ((rAngle - t.angle) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
      if (Math.abs(rDiff) > 0.05) t.angle += Math.sign(rDiff) * ROT * d.rotMult;

      const px0 = t.x, py0 = t.y;
      tryMove(t, Math.sin(t.angle) * SPEED * d.speedMult, -Math.cos(t.angle) * SPEED * d.speedMult);

      // Краткосрочное застревание при бродяжничестве
      const shortStuck = (t.x === px0 && t.y === py0);
      t.stuckTimer = shortStuck ? (t.stuckTimer || 0) + 1 : 0;
      if (t.stuckTimer > 12) {
        t.angle += ROT * 2.8 * (Math.sin(t.id * 1.3 + t.stuckTimer * 0.15) > 0 ? 1 : -1);
        if (t.stuckTimer > 55) t.stuckTimer = 0;
      }

      // Попутная стрельба по врагу если оказался в прицеле
      const enemies0 = tanks.filter(e => e.hp > 0 && !sameTeam(e.id, t.id));
      for (const e of enemies0) {
        if (!hasLOS(t.x, t.y, e.x, e.y)) continue;
        const eDiff = ((Math.atan2(e.x - t.x, -(e.y - t.y)) - t.angle) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
        if (Math.abs(eDiff) < d.shootThresh && t.reload === 0) { shoot(t); break; }
      }
      return;
    }
  }

  // --- Режим выживания: ищем ближайший нужный ящик ---
  const needHealth = t.hp <= t.maxhp * AI_HP_THRESHOLD;
  const needAmmo   = t.ammo <= AI_AMMO_LOW;

  if (needHealth || needAmmo) {
    const wanted = prizes.filter(p =>
      (needHealth && p.type === 'health') ||
      (needAmmo   && (p.type === 'ammo' || p.type === 'wallbust'))
    );
    if (wanted.length) {
      const prize = wanted.reduce((a, b) =>
        Math.hypot(a.x - t.x, a.y - t.y) <= Math.hypot(b.x - t.x, b.y - t.y) ? a : b
      );
      const pdx = prize.x - t.x, pdy = prize.y - t.y;
      const pAngle = Math.atan2(pdx, -pdy);
      const pDiff  = ((pAngle - t.angle) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;

      if (Math.abs(pDiff) > 0.05) t.angle += Math.sign(pDiff) * ROT * d.rotMult;

      const px2 = t.x, py2 = t.y;
      tryMove(t, Math.sin(t.angle) * SPEED * d.speedMult, -Math.cos(t.angle) * SPEED * d.speedMult);
      const stuck2 = (t.x === px2 && t.y === py2);
      t.stuckTimer = stuck2 ? (t.stuckTimer || 0) + 1 : 0;
      if (t.stuckTimer > 12) {
        t.angle += ROT * 2.8 * (Math.sin(t.id * 1.3 + t.stuckTimer * 0.15) > 0 ? 1 : -1);
        if (t.stuckTimer > 55) t.stuckTimer = 0;
      }

      // Стреляем по врагу если оказался в прицеле, но курс не меняем
      const enemies2 = tanks.filter(e => e.hp > 0 && !sameTeam(e.id, t.id));
      for (const e of enemies2) {
        if (!hasLOS(t.x, t.y, e.x, e.y)) continue;
        const eDiff = ((Math.atan2(e.x - t.x, -(e.y - t.y)) - t.angle) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
        if (Math.abs(eDiff) < d.shootThresh && t.reload === 0) { shoot(t); break; }
      }
      return;
    }
  }

  // --- Нормальный боевой режим ---
  const enemies = tanks.filter(e => e.hp > 0 && !sameTeam(e.id, t.id));
  if (!enemies.length) return;

  const visible = enemies.filter(e => hasLOS(t.x, t.y, e.x, e.y));
  const pool = visible.length ? visible : enemies;
  const target = pool.reduce((a, b) =>
    Math.hypot(a.x - t.x, a.y - t.y) <= Math.hypot(b.x - t.x, b.y - t.y) ? a : b
  );
  const canSee = visible.includes(target);

  const dx = target.x - t.x, dy = target.y - t.y;
  const dist = Math.hypot(dx, dy);

  const aimErr = canSee ? Math.sin(Date.now() / 1300 + t.id * 2.7) * d.aimSpread : 0;
  const targetAngle = Math.atan2(dx, -dy) + aimErr;
  let diff = ((targetAngle - t.angle) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;

  if (Math.abs(diff) > 0.05) t.angle += Math.sign(diff) * ROT * d.rotMult;

  const px = t.x, py = t.y;
  if (dist > 5) {
    tryMove(t, Math.sin(t.angle) * SPEED * d.speedMult, -Math.cos(t.angle) * SPEED * d.speedMult);
  } else if (dist < 3 && canSee) {
    tryMove(t, -Math.sin(t.angle) * SPEED * d.speedMult, Math.cos(t.angle) * SPEED * d.speedMult);
  }

  const stuck = (t.x === px && t.y === py && dist > 3);
  t.stuckTimer = stuck ? (t.stuckTimer || 0) + 1 : 0;
  if (t.stuckTimer > 12) {
    t.angle += ROT * 2.8 * (Math.sin(t.id * 1.3 + t.stuckTimer * 0.15) > 0 ? 1 : -1);
    if (t.stuckTimer > 55) t.stuckTimer = 0;
  }

  if (canSee && Math.abs(diff) < d.shootThresh && t.reload === 0) shoot(t);
}
