let audioCtx = null, masterGain = null, musicGain = null, sfxGain = null;
let musicTimer = null, musicNextTime = 0;
let currentMelodyIdx = 3, currentPatternIdx = 0, patternPlayCount = 0;

// 4 мелодии, у каждой два раздела A и B
const MELODIES = [
  { // 0: Марш — C major, средний темп
    scale: [262,294,330,349,392,440,494,523],
    dur: 0.13,
    patterns: [
      [0,2,4,2,5,4,2,0, 4,5,6,5,4,2,0,2],
      [4,5,6,5,4,3,2,3, 6,5,4,3,2,1,0,2],
    ]
  },
  { // 1: Напряжение — A minor, быстрый
    scale: [220,247,262,294,330,349,392,440],
    dur: 0.105,
    patterns: [
      [0,2,3,5,4,3,2,0, 3,5,7,5,3,2,0,2],
      [7,5,3,5,7,6,5,3, 5,3,2,0,2,3,5,3],
    ]
  },
  { // 2: Тяжёлый — D minor, медленный
    scale: [147,165,175,196,220,233,262,294],
    dur: 0.16,
    patterns: [
      [0,0,2,3,2,0,3,2, 0,3,5,3,2,0,2,0],
      [3,5,6,5,3,2,3,5, 7,6,5,3,5,6,5,3],
    ]
  },
  { // 3: Бодрый — G major, живой
    scale: [196,220,247,261,294,330,370,392],
    dur: 0.10,
    patterns: [
      [4,5,6,7,6,5,4,2, 0,2,4,5,4,2,0,2],
      [2,4,5,4,2,0,2,4, 5,7,6,5,4,2,4,2],
    ]
  }
];

function initAudio() {
  if (audioCtx) { audioCtx.resume(); return; }
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = parseFloat(document.getElementById('vol-slider').value);
  masterGain.connect(audioCtx.destination);
  musicGain = audioCtx.createGain();
  musicGain.gain.value = 0.18;
  musicGain.connect(masterGain);
  sfxGain = audioCtx.createGain();
  sfxGain.gain.value = 0.6;
  sfxGain.connect(masterGain);
}

function scheduleMusic(startTime) {
  const mel = MELODIES[currentMelodyIdx];
  const pat = mel.patterns[currentPatternIdx];
  const dur = mel.dur;
  const barDur = dur * pat.length;

  for (let i = 0; i < pat.length; i++) {
    const t = startTime + i * dur;
    const freq = mel.scale[pat[i]];

    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.connect(g); g.connect(musicGain);
    osc.type = 'square';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.72);
    osc.start(t); osc.stop(t + dur);

    // Бас на каждый 4-й удар
    if (i % 4 === 0) {
      const bass = audioCtx.createOscillator();
      const bg = audioCtx.createGain();
      bass.connect(bg); bg.connect(musicGain);
      bass.type = 'triangle';
      bass.frequency.value = freq / 2;
      bg.gain.setValueAtTime(0.38, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + dur * 1.9);
      bass.start(t); bass.stop(t + dur * 2);
    }

    // Акцент на стыке паттернов
    if (i === pat.length - 1) {
      const acc = audioCtx.createOscillator();
      const ag = audioCtx.createGain();
      acc.connect(ag); ag.connect(musicGain);
      acc.type = 'sawtooth';
      acc.frequency.value = mel.scale[pat[0]] * 2;
      ag.gain.setValueAtTime(0.09, t);
      ag.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.4);
      acc.start(t); acc.stop(t + dur * 0.5);
    }
  }

  patternPlayCount++;
  if (patternPlayCount >= 2) {
    patternPlayCount = 0;
    currentPatternIdx = (currentPatternIdx + 1) % mel.patterns.length;
  }

  musicNextTime = startTime + barDur;
  musicTimer = setTimeout(() => scheduleMusic(musicNextTime), (barDur - 0.1) * 1000);
}

function startMusic() {
  stopMusic();
  currentMelodyIdx = (currentMelodyIdx + 1) % MELODIES.length;
  currentPatternIdx = 0;
  patternPlayCount = 0;
  scheduleMusic(audioCtx.currentTime + 0.05);
}

function stopMusic() {
  clearTimeout(musicTimer);
  musicTimer = null;
}

function setVolume(delta) {
  const slider = document.getElementById('vol-slider');
  const v = Math.max(0, Math.min(1, parseFloat(slider.value) + delta));
  slider.value = v;
  if (masterGain) masterGain.gain.value = v;
}

function playShoot() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.connect(g); g.connect(sfxGain);
  osc.type = 'square';
  const now = audioCtx.currentTime;
  osc.frequency.setValueAtTime(900, now);
  osc.frequency.exponentialRampToValueAtTime(180, now + 0.08);
  g.gain.setValueAtTime(0.4, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.start(now); osc.stop(now + 0.1);
}

function playHit() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;

  const bufSize = audioCtx.sampleRate * 0.25;
  const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  const noise = audioCtx.createBufferSource();
  noise.buffer = buf;
  const ng = audioCtx.createGain();
  noise.connect(ng); ng.connect(sfxGain);
  ng.gain.setValueAtTime(0.6, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
  noise.start(now); noise.stop(now + 0.26);

  const osc = audioCtx.createOscillator();
  const og = audioCtx.createGain();
  osc.connect(og); og.connect(sfxGain);
  osc.type = 'sine';
  osc.frequency.setValueAtTime(80, now);
  osc.frequency.exponentialRampToValueAtTime(30, now + 0.2);
  og.gain.setValueAtTime(0.9, now);
  og.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.start(now); osc.stop(now + 0.23);
}

function playPickup() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  [523, 659, 784].forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.connect(g); g.connect(sfxGain);
    osc.type = 'square';
    osc.frequency.value = freq;
    const t = now + i * 0.06;
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.start(t); osc.stop(t + 0.1);
  });
}

function playShieldBlock() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.connect(g); g.connect(sfxGain);
  osc.type = 'sine';
  const now = audioCtx.currentTime;
  osc.frequency.setValueAtTime(1400, now);
  osc.frequency.exponentialRampToValueAtTime(700, now + 0.12);
  g.gain.setValueAtTime(0.35, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  osc.start(now); osc.stop(now + 0.16);
}
