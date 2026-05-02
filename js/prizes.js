function spawnPrize() {
  for (let attempt = 0; attempt < 60; attempt++) {
    const c = 2 + Math.floor(Math.random() * (COLS - 4));
    const r = 2 + Math.floor(Math.random() * (ROWS - 4));
    if (wallAt(c, r)) continue;
    const px = c + 0.5, py = r + 0.5;
    if (tanks.some(t => Math.hypot(px - t.x, py - t.y) < 4)) continue;
    if (prizes.some(p => Math.hypot(px - p.x, py - p.y) < 3)) continue;
    const rnd = Math.random();
    const type = rnd < 0.333 ? 'health' : rnd < 0.666 ? 'wallbust' : 'ammo';
    prizes.push({ x: px, y: py, type, pulse: 0 });
    return;
  }
}

function drawPrizes() {
  const t = Date.now() / 600;
  prizes.forEach(p => {
    const x = p.x * CELL, y = p.y * CELL;
    const scale = 1 + 0.12 * Math.sin(t + p.x);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (p.type === 'health') {
      ctx.shadowColor = '#4ade80'; ctx.shadowBlur = 14;
      ctx.fillStyle = '#166534';
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#166534';
      ctx.fillRect(-3.5, -1.2, 7, 2.4);
      ctx.fillRect(-1.2, -3.5, 2.4, 7);
    } else if (p.type === 'wallbust') {
      ctx.shadowColor = '#fb923c'; ctx.shadowBlur = 14;
      ctx.fillStyle = '#9a3412';
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(-1.5, -5, 3, 7);
      ctx.beginPath(); ctx.arc(0, -5, 1.5, Math.PI, 0); ctx.fill();
    } else {
      ctx.shadowColor = '#facc15'; ctx.shadowBlur = 14;
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#78350f';
      // иконка: три патрона
      for (let i = -1; i <= 1; i++) {
        ctx.fillRect(i * 2.5 - 0.7, -4, 1.4, 5);
        ctx.beginPath(); ctx.arc(i * 2.5, -4, 0.7, Math.PI, 0); ctx.fill();
      }
    }
    ctx.restore();
  });
}
