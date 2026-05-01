// Размер игрового поля
const CELL = 11, COLS = 88, ROWS = 45;

// Физика
const SPEED = 0.07, ROT = 0.055, BSPEED = 0.2, RELOAD = 28, DMG = 25;

// Игровые лимиты
const KILL_LIMIT = 10;
const SPAWN_TIMER = 600;   // кадры до возрождения (60 кадров = 1 сек)
const PRIZE_INTERVAL = 480; // кадры между появлением призов
const PRIZE_MAX = 4;

// Уровни сложности AI
const DIFF = {
  easy:   { aimSpread: 0.99, rotMult: 0.25, speedMult: 0.50, shootThresh: 0.04 },
  normal:   { aimSpread: 0.75, rotMult: 0.55, speedMult: 0.70, shootThresh: 0.07 },
  hard:   { aimSpread: 0.12, rotMult: 1.35, speedMult: 1.25, shootThresh: 0.15 },
};
