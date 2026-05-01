function sameTeam(a, b) {
  return teams.some(team => team.includes(a) && team.includes(b));
}

function mkTanks() {
  const mk = (x, y, angle, color, dark, id) => ({
    x, y, angle, hp:100, maxhp:100, color, dark, id,
    reload:0, wallBullets:0, spawnTimer:0,
    startX:x, startY:y, startAngle:angle
  });
  if (gameMode === '1v1') return [
    mk(2.5,  2.5,  0,        '#4a90d9','#2563a8', 0),
    mk(77.5, 37.5, Math.PI,  '#d94a4a','#a82626', 1)
  ];
  return [
    mk(2.5,  3.5,  0,        '#4a90d9','#2563a8', 0),
    mk(2.5,  8.5,  0,        '#4ad980','#166534', 1),
    mk(77.5, 36.5, Math.PI,  '#d94a4a','#a82626', 2),
    mk(77.5, 31.5, Math.PI,  '#e8843a','#92400e', 3)
  ];
}

function tryMove(t, dx, dy) {
  const nx = t.x + dx, ny = t.y + dy;
  if (nx < 0.5 || nx > COLS - 0.5 || ny < 0.5 || ny > ROWS - 0.5) return;
  const corners = [[-0.45,-0.45],[0.45,-0.45],[-0.45,0.45],[0.45,0.45]];
  if (corners.some(([cx,cy]) => wallAt(Math.floor(nx+cx), Math.floor(ny+cy)))) return;
  if (tanks.some(o => o !== t && o.hp > 0 && Math.hypot(nx - o.x, ny - o.y) < 0.9)) return;
  t.x = nx; t.y = ny;
}

function shoot(t) {
  if (t.reload > 0 || t.hp <= 0) return;
  const wb = t.wallBullets > 0;
  if (wb) t.wallBullets--;
  bullets.push({
    x: t.x, y: t.y, angle: t.angle,
    color: wb ? '#fb923c' : t.color,
    owner: t.id,
    life: wb ? 130 : 450,
    wallBust: wb
  });
  t.reload = RELOAD;
  playShoot();
}
