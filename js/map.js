let WALLS = [];

function buildWalls() {
  const w = [];
  const b = (c, r) => w.push([c,r],[c+1,r],[c,r+1],[c+1,r+1]);
  b(5,5);  b(73,5);  b(5,33);  b(73,33);
  b(20,5); b(38,5);  b(58,5);
  b(20,33);b(38,33); b(58,33);
  b(5,18); b(73,18);
  [15,28,38,50,63].forEach(c => { b(c,10); b(c,18); b(c,28); });
  b(28,14); b(50,14); b(28,24); b(50,24);
  return w;
}

function wallAt(c, r) {
  return WALLS.some(([wc, wr]) => wc === c && wr === r);
}

function hasLOS(ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const steps = Math.ceil(Math.hypot(dx, dy) * 2.5);
  for (let i = 1; i < steps; i++) {
    const f = i / steps;
    if (wallAt(Math.floor(ax + dx * f), Math.floor(ay + dy * f))) return false;
  }
  return true;
}
