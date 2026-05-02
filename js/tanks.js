function sameTeam(a, b) {
  return teams.some(team => team.includes(a) && team.includes(b));
}

function mkTanks() {
  const mk = (x, y, angle, color, dark, id, isHuman = false) => ({
    x, y, angle, hp:100, maxhp:100, color, dark, id,
    reload:0, wallBullets:0, spawnTimer:0,
    ammo: AMMO_DEFAULT, isHuman,
    kills:0, deaths:0, damageDealt:0,
    startX:x, startY:y, startAngle:angle
  });
  if (gameMode === '1v1' || gameMode === '1vbot') return [
    mk(2.5,  2.5,  0,        '#4a90d9','#2563a8', 0, true),
    mk(77.5, 37.5, Math.PI,  '#d94a4a','#a82626', 1, gameMode === '1v1')
  ];
  return [
    mk(2.5,  3.5,  0,        '#4a90d9','#2563a8', 0, true),
    mk(2.5,  8.5,  0,        '#4ad980','#166534', 1, true),
    mk(77.5, 36.5, Math.PI,  '#d94a4a','#a82626', 2),
    mk(77.5, 31.5, Math.PI,  '#e8843a','#92400e', 3)
  ];
}

function tryMove(t, dx, dy) {
  const corners = [[-0.45,-0.45],[0.45,-0.45],[-0.45,0.45],[0.45,0.45]];
  const blocked = (nx, ny) =>
    nx < 0.5 || nx > COLS - 0.5 || ny < 0.5 || ny > ROWS - 0.5 ||
    corners.some(([cx,cy]) => wallAt(Math.floor(nx+cx), Math.floor(ny+cy))) ||
    tanks.some(o => o !== t && o.hp > 0 && Math.hypot(nx - o.x, ny - o.y) < 0.9);

  const nx = t.x + dx, ny = t.y + dy;
  if (!blocked(nx, ny)) { t.x = nx; t.y = ny; return; }

  // соскальзывание: пробуем каждую ось отдельно
  const nx2 = t.x + dx, ny2 = t.y;
  if (!blocked(nx2, ny2)) { t.x = nx2; return; }

  const nx3 = t.x, ny3 = t.y + dy;
  if (!blocked(nx3, ny3)) { t.y = ny3; }
}

function shoot(t) {
  if (t.reload > 0 || t.hp <= 0) return;
  const wb = t.wallBullets > 0;
  if (!wb && t.ammo <= 0) return;
  if (wb) t.wallBullets--;
  else t.ammo--;
  bullets.push({
    x: t.x, y: t.y, angle: t.angle,
    color: wb ? '#fb923c' : t.color,
    owner: t,
    life: wb ? 130 : Math.round(BULLET_RANGE / BSPEED),
    wallBust: wb
  });
  t.reload = RELOAD;
  playShoot();
}
