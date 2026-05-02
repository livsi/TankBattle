const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');

let gameMode = '1v1';
let teams = [[0],[1]];
let aiDifficulty = 'normal';
let score = [0, 0];
let tanks, bullets, keys, running, paused, raf;
let camera = {x: 0, y: 0};
let prizes, prizeTimer;

// --- Game Logic ---

function reset() {
  cancelAnimationFrame(raf);
  score = [0, 0];
  teams = (gameMode === '1v1' || gameMode === '1vbot') ? [[0],[1]] : [[0,1],[2,3]];
  tanks = mkTanks();
  bullets = [];
  prizes = [];
  prizeTimer = 0;
  keys = {};
  camera = {x: 0, y: 0};
  WALLS = buildWalls();
  updateHUD();
}

function update() {
  const [t1, t2] = tanks;
  if (t1.hp > 0) {
    const left  = gameMode === '1vbot' ? keys['ArrowLeft']  : keys['KeyA'];
    const right = gameMode === '1vbot' ? keys['ArrowRight'] : keys['KeyD'];
    const fwd   = gameMode === '1vbot' ? keys['ArrowUp']    : keys['KeyW'];
    const back  = gameMode === '1vbot' ? keys['ArrowDown']  : keys['KeyS'];
    if (left)  t1.angle -= ROT_HUMAN;
    if (right) t1.angle += ROT_HUMAN;
    if (fwd)   tryMove(t1,  Math.sin(t1.angle)*SPEED, -Math.cos(t1.angle)*SPEED);
    if (back)  tryMove(t1, -Math.sin(t1.angle)*SPEED,  Math.cos(t1.angle)*SPEED);
    if (t1.reload > 0) t1.reload--;
  }
  if (t2.hp > 0 && gameMode !== '1vbot') {
    if (keys['ArrowLeft'])  t2.angle -= ROT_HUMAN;
    if (keys['ArrowRight']) t2.angle += ROT_HUMAN;
    if (keys['ArrowUp'])   tryMove(t2,  Math.sin(t2.angle)*SPEED, -Math.cos(t2.angle)*SPEED);
    if (keys['ArrowDown']) tryMove(t2, -Math.sin(t2.angle)*SPEED,  Math.cos(t2.angle)*SPEED);
    if (t2.reload > 0) t2.reload--;
  }
  if (gameMode === '2v2') { updateAI(tanks[2]); updateAI(tanks[3]); }
  if (gameMode === '1vbot') { updateAI(tanks[1]); }

  for (const t of tanks) {
    if (t.hp <= 0 && t.spawnTimer > 0) {
      t.spawnTimer--;
      if (t.spawnTimer === 0) {
        t.hp = t.maxhp;
        t.x = t.startX; t.y = t.startY; t.angle = t.startAngle;
        t.reload = 0;
        t.ammo = AMMO_DEFAULT;
      }
    }
  }

  bullets = bullets.filter(b => {
    b.x += Math.sin(b.angle) * BSPEED;
    b.y -= Math.cos(b.angle) * BSPEED;
    b.life--;
    if (b.life <= 0) return false;
    if (b.x < 0 || b.x > COLS || b.y < 0 || b.y > ROWS) return false;
    const wc = Math.floor(b.x), wr = Math.floor(b.y);
    if (wallAt(wc, wr)) {
      if (b.wallBust) {
        const idx = WALLS.findIndex(([c,r]) => c === wc && r === wr);
        if (idx !== -1) WALLS.splice(idx, 1);
      }
      return false;
    }
    for (const t of tanks) {
      if (sameTeam(t.id, b.owner.id) || t.hp <= 0) continue;
      if (Math.hypot(b.x - t.x, b.y - t.y) < 0.65) {
        const actualDmg = Math.min(t.hp, DMG);
        b.owner.damageDealt += actualDmg;
        t.hp = Math.max(0, t.hp - DMG);
        playHit();
        if (t.hp <= 0 && t.spawnTimer === 0) {
          t.spawnTimer = SPAWN_TIMER;
          t.wallBullets = 0;
          t.ammo = 0;
          t.deaths++;
          const killedTeam = teams.findIndex(tm => tm.includes(t.id));
          const shooterTeam = teams.findIndex(tm => tm.includes(b.owner.id));
          if (killedTeam !== shooterTeam) {
            score[shooterTeam]++;
            b.owner.kills++;
          }
        }
        return false;
      }
    }
    return true;
  });

  prizeTimer++;
  if (prizeTimer >= PRIZE_INTERVAL && prizes.length < PRIZE_MAX) {
    prizeTimer = 0;
    spawnPrize();
  }
  prizes = prizes.filter(p => {
    for (const t of tanks) {
      if (t.hp <= 0) continue;
      if (Math.hypot(t.x - p.x, t.y - p.y) < 0.9) {
        if (p.type === 'health') t.hp = Math.min(t.maxhp, t.hp + 25);
        else if (p.type === 'wallbust') t.wallBullets += WALLBUST_CRATE_AMMO;
        else t.ammo = Math.min(AMMO_MAX, t.ammo + AMMO_CRATE_AMOUNT);
        playPickup();
        return false;
      }
    }
    return true;
  });
}

function loop() {
  if (!running) return;
  if (!paused) {
    update();
    updateCamera();
    render();
    updateHUD();
    checkWin();
  }
  raf = requestAnimationFrame(loop);
}

function setPaused(val) {
  paused = val;
  document.getElementById('pause-screen').style.display = val ? 'flex' : 'none';
  document.getElementById('pause-btn').textContent = val ? '▶' : '⏸';
  if (audioCtx) {
    if (val) { audioCtx.suspend(); } else { audioCtx.resume(); }
  }
}

// --- HUD ---

function updateHUD() {
  if (gameMode === '1v1' || gameMode === '1vbot') {
    const [t1, t2] = tanks;
    document.getElementById('label1').textContent = '▣ Синий';
    document.getElementById('label2').textContent = gameMode === '1vbot' ? '▣ Бот' : '▣ Красный';
    document.getElementById('hp1').style.width = Math.max(0, t1.hp) + '%';
    document.getElementById('hp1-val').textContent = Math.max(0, t1.hp) + ' HP';
    document.getElementById('hp2').style.width = Math.max(0, t2.hp) + '%';
    document.getElementById('hp2-val').textContent = Math.max(0, t2.hp) + ' HP';
  } else {
    const hpA = teams[0].reduce((s, id) => s + Math.max(0, tanks[id].hp), 0);
    const hpB = teams[1].reduce((s, id) => s + Math.max(0, tanks[id].hp), 0);
    const maxHP = 200;
    document.getElementById('label1').textContent = '▣ Команда А';
    document.getElementById('label2').textContent = '▣ Команда Б';
    document.getElementById('hp1').style.width = (hpA / maxHP * 100) + '%';
    document.getElementById('hp1-val').textContent = hpA + ' HP';
    document.getElementById('hp2').style.width = (hpB / maxHP * 100) + '%';
    document.getElementById('hp2-val').textContent = hpB + ' HP';
  }
  document.getElementById('score1').textContent = score[0];
  document.getElementById('score2').textContent = score[1];

  const statsPanel = document.getElementById('stats-panel');
  if (gameMode === '2v2') {
    statsPanel.style.display = 'flex';
    const human = tanks.filter(t => t.isHuman);
    human.forEach((t, i) => {
      const el = document.getElementById('stats-p' + (i + 1));
      if (!el) return;
      el.querySelector('.stat-dmg').textContent = t.damageDealt;
      el.querySelector('.stat-deaths').textContent = t.deaths;
      el.querySelector('.stat-kills').textContent = t.kills;
    });
  } else {
    statsPanel.style.display = 'none';
  }
}

function checkWin() {
  if (score[0] < KILL_LIMIT && score[1] < KILL_LIMIT) return;
  running = false;
  paused = false;
  document.getElementById('pause-btn').style.display = 'none';
  document.getElementById('pause-screen').style.display = 'none';
  stopMusic();
  render();
  updateHUD();
  const winner = score[0] >= KILL_LIMIT
    ? (gameMode === '2v2' ? '🔵 КОМАНДА А ПОБЕДИЛА' : gameMode === '1vbot' ? '🔵 ИГРОК ПОБЕДИЛ' : '🔵 СИНИЙ ПОБЕЖДАЕТ')
    : (gameMode === '2v2' ? '🔴 КОМАНДА Б ПОБЕДИЛА' : gameMode === '1vbot' ? '🤖 БОТ ПОБЕДИЛ' : '🔴 КРАСНЫЙ ПОБЕЖДАЕТ');
  document.getElementById('overlay-title').textContent = winner;
  document.getElementById('overlay-sub').textContent = 'Нажми, чтобы сыграть снова';
  document.getElementById('start-btn').textContent = '↻ СНОВА';
  overlay.style.display = 'flex';
}

// --- UI ---

function setMode(m) {
  gameMode = m;
  document.getElementById('mode-1v1').classList.toggle('active', m === '1v1');
  document.getElementById('mode-1vbot').classList.toggle('active', m === '1vbot');
  document.getElementById('mode-2v2').classList.toggle('active', m === '2v2');
  const subTexts = {
    '1v1':   'Два игрока на одной клавиатуре',
    '1vbot': 'Вы (WASD+Q) против бота',
    '2v2':   'Вы (WASD+Q / ↑↓←→+/) против двух ботов',
  };
  document.getElementById('overlay-sub').textContent = subTexts[m];
  document.getElementById('diff-section').style.display = (m === '2v2' || m === '1vbot') ? 'flex' : 'none';
  document.getElementById('ctrl-p1-wasd').style.display   = m === '1vbot' ? 'none' : '';
  document.getElementById('ctrl-p1-arrows').style.display = m === '1vbot' ? '' : 'none';
  document.getElementById('ctrl-p2').style.display = m === '1vbot' ? 'none' : '';
  score = [0, 0];
}

function setDiff(d) {
  aiDifficulty = d;
  ['easy','normal','hard'].forEach(id =>
    document.getElementById('diff-' + id).classList.toggle('active', id === d)
  );
}

// --- Event Listeners ---

document.getElementById('pause-btn').addEventListener('click', () => {
  if (!running) return;
  setPaused(!paused);
});

document.getElementById('resume-btn').addEventListener('click', () => setPaused(false));

document.getElementById('vol-slider').addEventListener('input', e => {
  if (masterGain) masterGain.gain.value = parseFloat(e.target.value);
});

document.getElementById('diff-easy').addEventListener('click', () => setDiff('easy'));
document.getElementById('diff-normal').addEventListener('click', () => setDiff('normal'));
document.getElementById('diff-hard').addEventListener('click', () => setDiff('hard'));

document.getElementById('mode-1v1').addEventListener('click', () => setMode('1v1'));
document.getElementById('mode-1vbot').addEventListener('click', () => setMode('1vbot'));
document.getElementById('mode-2v2').addEventListener('click', () => setMode('2v2'));

document.getElementById('start-btn').addEventListener('click', () => {
  reset();
  overlay.style.display = 'none';
  running = true;
  paused = false;
  document.getElementById('pause-btn').style.display = 'block';
  document.getElementById('pause-screen').style.display = 'none';
  initAudio();
  startMusic();
  loop();
});

document.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyQ' && running && gameMode !== '1vbot') shoot(tanks[0]);
  if (e.code === 'Space' && running && gameMode === '1vbot') { shoot(tanks[0]); e.preventDefault(); }
  if (e.code === 'Slash' && running && gameMode !== '1vbot') shoot(tanks[1]);
  if (e.code === 'Minus') setVolume(-0.1);
  if (e.code === 'Equal' || e.code === 'NumpadAdd') setVolume(+0.1);
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
});

document.addEventListener('keyup', e => { keys[e.code] = false; });
