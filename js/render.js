function updateCamera() {
  const mx = (tanks[0].x + tanks[1].x) / 2 * CELL;
  const my = (tanks[0].y + tanks[1].y) / 2 * CELL;
  camera.x = Math.max(0, Math.min(mx - canvas.width / 2, COLS * CELL - canvas.width));
  camera.y = Math.max(0, Math.min(my - canvas.height / 2, ROWS * CELL - canvas.height));
}

function drawTank(t) {
  if (t.hp <= 0) return;
  const x = t.x * CELL, y = t.y * CELL;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t.angle);

  ctx.fillStyle = t.color + '33';
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 12, 0, 0, Math.PI*2);
  ctx.fill();

  ctx.fillStyle = t.dark;
  ctx.beginPath(); ctx.roundRect(-9, -6, 4, 12, 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect( 5, -6, 4, 12, 2); ctx.fill();

  ctx.fillStyle = t.color;
  ctx.beginPath(); ctx.roundRect(-8, -7, 16, 14, 3); ctx.fill();

  ctx.fillStyle = t.dark;
  ctx.beginPath(); ctx.roundRect(-5, -4, 10, 8, 2); ctx.fill();

  ctx.fillStyle = '#aaa';
  ctx.fillRect(-1.5, -14, 3, 11);
  ctx.fillStyle = '#888';
  ctx.fillRect(-2.5, -14, 5, 4);

  ctx.restore();

  const f = t.hp / t.maxhp;
  const barColor = f > 0.5 ? '#4ade80' : f > 0.25 ? '#fbbf24' : '#f87171';
  ctx.fillStyle = '#222';
  ctx.fillRect(x - 13, y - 20, 26, 5);
  ctx.fillStyle = barColor;
  ctx.fillRect(x - 13, y - 20, 26 * f, 5);
  ctx.strokeStyle = '#444';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(x - 13, y - 20, 26, 5);

  ctx.save();
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.fillText('⬡' + t.ammo, x, y + 27);
  if (t.wallBullets > 0) {
    ctx.fillStyle = '#fb923c';
    ctx.fillText('●'.repeat(Math.min(t.wallBullets, 10)), x, y + 36);
  }
  ctx.restore();
}

function drawExplosion(t) {
  if (t.hp > 0) return;
  if (t.spawnTimer > 480) {
    const x = t.x * CELL, y = t.y * CELL;
    ctx.save();
    ctx.globalAlpha = (t.spawnTimer - 480) / 120;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(x + Math.cos(a)*10, y + Math.sin(a)*10, 3, 0, Math.PI*2);
      ctx.fill();
    }
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI*2); ctx.fill();
    ctx.restore();
  }
  if (t.spawnTimer > 0) {
    const sx = t.startX * CELL, sy = t.startY * CELL;
    const secs = Math.ceil(t.spawnTimer / 60);
    const pulse = 0.85 + 0.15 * Math.sin(Date.now() / 200);
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = t.color;
    ctx.beginPath(); ctx.arc(sx, sy, 13 * pulse, 0, Math.PI*2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = t.color;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(sx, sy, 16, 0, Math.PI*2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#000';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(secs, sx, sy);
    ctx.restore();
  }
}

function render() {
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * CELL, y = r * CELL;
      if (wallAt(c, r)) {
        ctx.fillStyle = '#2a2a2a';
        ctx.fillRect(x, y, CELL, CELL);
        ctx.fillStyle = '#333';
        ctx.fillRect(x+1, y+1, CELL-2, CELL-2);
        ctx.fillStyle = '#3a3a3a';
        ctx.fillRect(x+3, y+3, CELL-6, CELL-6);
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x+0.5, y+0.5, CELL, CELL);
      }
    }
  }

  bullets.forEach(b => {
    ctx.save();
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(b.x * CELL, b.y * CELL, 3.5, 0, Math.PI*2);
    ctx.fill();
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x * CELL, b.y * CELL, 2, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  });

  drawPrizes();

  tanks.forEach(t => {
    drawTank(t);
    drawExplosion(t);
  });

  ctx.restore();
}
