function updateAI(t) {
  if (t.hp <= 0) return;
  if (t.reload > 0) t.reload--;

  const enemies = tanks.filter(e => e.hp > 0 && !sameTeam(e.id, t.id));
  if (!enemies.length) return;

  // Предпочитаем видимых врагов, иначе идём к ближайшему
  const visible = enemies.filter(e => hasLOS(t.x, t.y, e.x, e.y));
  const pool = visible.length ? visible : enemies;
  const target = pool.reduce((a, b) =>
    Math.hypot(a.x - t.x, a.y - t.y) <= Math.hypot(b.x - t.x, b.y - t.y) ? a : b
  );
  const canSee = visible.includes(target);

  const dx = target.x - t.x, dy = target.y - t.y;
  const dist = Math.hypot(dx, dy);

  const d = DIFF[aiDifficulty];

  // Прицел с медленно меняющейся ошибкой (период ~2.5 сек, уникальный для каждого танка)
  const aimErr = canSee ? Math.sin(Date.now() / 1300 + t.id * 2.7) * d.aimSpread : 0;
  const targetAngle = Math.atan2(dx, -dy) + aimErr;
  let diff = ((targetAngle - t.angle) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;

  if (Math.abs(diff) > 0.05) t.angle += Math.sign(diff) * ROT * d.rotMult;

  // Движение + обнаружение застревания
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

  // Стреляем только при прямой видимости и достаточной точности
  if (canSee && Math.abs(diff) < d.shootThresh && t.reload === 0) shoot(t);
}
