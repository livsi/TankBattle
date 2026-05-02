// Размер игрового поля
const CELL = 11, COLS = 80, ROWS = 40;

// Физика
const SPEED = 0.07, ROT = 0.055, ROT_HUMAN = 0.028, BSPEED = 0.2, RELOAD = 28, DMG = 20;

// Игровые лимиты
const KILL_LIMIT = 20;
const SPAWN_TIMER = 600;    // кадры до возрождения (60 кадров = 1 сек)
const PRIZE_INTERVAL = 300; // кадры между появлением призов
const PRIZE_MAX = 8;

// Боезапас
const AMMO_DEFAULT = 30;       // стартовый боезапас
const AMMO_MAX = 60;           // максимальный обычный боезапас
const AMMO_CRATE_AMOUNT = 30;  // обычные патроны из ящика
const WALLBUST_CRATE_AMMO = 10;// пробивающих патронов из ящика
const BULLET_RANGE = 10;       // дальность обычного выстрела в клетках

// Пороги ИИ для выживания
const AI_AMMO_LOW = 10;       // ниже этого — ИИ ищет патроны
const AI_HP_THRESHOLD = 0.5;  // ниже этой доли HP — ИИ ищет аптечку
const AI_STUCK_LIMIT = 240;   // кадров стояния на месте до смены цели

// Уровни сложности AI
const DIFF = {
  easy:   { aimSpread: 0.99, rotMult: 0.55, speedMult: 0.50, shootThresh: 0.04 },
  normal: { aimSpread: 0.50, rotMult: 0.60, speedMult: 0.60, shootThresh: 0.07 },
  hard:   { aimSpread: 0.12, rotMult: 1.35, speedMult: 1.25, shootThresh: 0.15 },
};
