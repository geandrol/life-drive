// @ts-check
const clamp = (x) => Math.max(0, Math.min(1, x));
const profiles = { clear: [0, 0, 0], rain: [0.6, 0.08, 0], storm: [1, 0.18, 1], fog: [0, 0.72, 0] };
export const WEATHER_NAMES = {
  clear: 'Ensolarado',
  rain: 'Chuva',
  storm: 'Tempestade',
  fog: 'Neblina',
};
// Estações do ano (hemisfério sul, clima de São Paulo). Cada estação dura SEASON_DAYS dias
// do jogo; o tempo é sorteado em blocos de BLOCK_HOURS horas do jogo, com chances que
// dependem da estação e da hora: verão chuvoso com temporais à tarde, inverno seco com
// neblina de manhã. O sorteio é determinístico por bloco (mesma semente, mesmo tempo).
export const SEASONS = ['verao', 'outono', 'inverno', 'primavera'];
export const SEASON_NAMES = {
  verao: 'Verão',
  outono: 'Outono',
  inverno: 'Inverno',
  primavera: 'Primavera',
};
export const SEASON_DAYS = 4;
export const BLOCK_HOURS = 3;
const DAY_SECONDS = 1440,
  START_HOUR = 8;
// Chances base por bloco: [ensolarado, neblina, chuva, tempestade].
export const CLIMATE = {
  verao: [0.58, 0.02, 0.25, 0.15],
  outono: [0.72, 0.12, 0.13, 0.03],
  inverno: [0.8, 0.14, 0.05, 0.01],
  primavera: [0.68, 0.06, 0.18, 0.08],
};
const KINDS = ['clear', 'fog', 'rain', 'storm'];

/**
 * Estação em São Paulo numa data real (início aproximado de cada estação).
 * @param {Date} date
 */
export function seasonOfDate(date) {
  const m = date.getMonth(),
    d = date.getDate(),
    md = m * 100 + d;
  if (md >= 1121 || md < 220) return 'verao'; // 21/dez – 19/mar
  if (md < 521) return 'outono'; // 20/mar – 20/jun
  if (md < 823) return 'inverno'; // 21/jun – 22/set
  return 'primavera'; // 23/set – 20/dez
}

/**
 * Calendário do jogo a partir dos segundos jogados.
 * @param {number} seconds
 * @param {string} [startSeason] estação do primeiro dia
 */
export function gameCalendar(seconds, startSeason = 'verao') {
  const hours = START_HOUR + (Math.max(0, seconds) * 24) / DAY_SECONDS,
    day = Math.floor(hours / 24),
    start = Math.max(0, SEASONS.indexOf(startSeason));
  return {
    day,
    hour: hours % 24,
    season: SEASONS[(start + Math.floor(day / SEASON_DAYS)) % SEASONS.length],
    dayOfSeason: (day % SEASON_DAYS) + 1,
    block: Math.floor(hours / BLOCK_HOURS),
  };
}

/** Número pseudoaleatório estável em [0, 1) para um bloco e uma semente. */
function blockRandom(block, seed) {
  let h = Math.imul(block ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(seed | 0, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 2 ** 32;
}

/**
 * Chances de cada tempo numa estação e hora, já ajustadas e normalizadas.
 * @param {string} season
 * @param {number} hour hora de início do bloco
 */
export function climateChances(season, hour) {
  const [clear, fog, rain, storm] = CLIMATE[season] || CLIMATE.primavera;
  const morning = hour >= 3 && hour < 10,
    afternoon = hour >= 12 && hour < 21;
  const w = [
    clear,
    fog * (morning ? 2.5 : 0.15),
    rain * (season === 'verao' ? (afternoon ? 1.8 : 0.5) : 1),
    storm * (season === 'verao' ? (afternoon ? 2 : 0.3) : 1),
  ];
  const total = w.reduce((a, b) => a + b, 0);
  return Object.fromEntries(KINDS.map((k, i) => [k, w[i] / total]));
}

export function weatherState(seed = (Math.random() * 2 ** 31) | 0) {
  return {
    kind: 'clear',
    rain: 0,
    fog: 0,
    storm: 0,
    wet: 0,
    flash: 0,
    time: 0,
    nextFlash: 0,
    thunder: false,
    seed,
    season: 'primavera',
    dayOfSeason: 1,
  };
}

/**
 * Tempo desejado. Modo 'auto': pela estação e hora do calendário do jogo.
 * @param {number} seconds segundos de jogo
 * @param {string} [mode] 'auto' ou um tempo fixo
 * @param {{seed?: number, season?: string, startSeason?: string}} [options]
 *   season fixa a estação; startSeason é a estação do primeiro dia quando ela segue o calendário
 */
export function weatherTarget(seconds, mode = 'auto', options = {}) {
  if (mode !== 'auto') return Object.hasOwn(profiles, mode) ? mode : 'clear';
  const cal = gameCalendar(seconds, options.startSeason);
  // A manhã do primeiro dia é sempre de sol: o jogo não começa debaixo de chuva.
  if (cal.day === 0 && cal.hour < 12) return 'clear';
  const season = SEASONS.includes(options.season ?? '') ? options.season : cal.season,
    chances = climateChances(season, (cal.block * BLOCK_HOURS) % 24);
  let r = blockRandom(cal.block, options.seed ?? 0);
  for (const k of KINDS) {
    if (r < chances[k]) return k;
    r -= chances[k];
  }
  return 'clear';
}

/**
 * @param {any} w estado do clima
 * @param {number} dt
 * @param {string} [mode]
 * @param {{seconds?: number, season?: string, startSeason?: string}} [options]
 *   seconds: relógio do jogo (padrão: tempo acumulado do próprio clima)
 */
export function stepWeather(w, dt, mode = 'auto', options = {}) {
  w.time += dt;
  const seconds = options.seconds ?? w.time,
    cal = gameCalendar(seconds, options.startSeason);
  w.season = SEASONS.includes(options.season ?? '') ? options.season : cal.season;
  w.dayOfSeason = cal.dayOfSeason;
  w.kind = weatherTarget(seconds, mode, { ...options, seed: w.seed });
  const [rain, fog, storm] = profiles[w.kind],
    k = 1 - Math.exp(-dt / 4);
  w.rain += (rain - w.rain) * k;
  w.fog += (fog - w.fog) * k;
  w.storm += (storm - w.storm) * k;
  w.wet = clamp(w.wet + dt * (w.rain * 0.045 - (1 - w.rain) * 0.008));
  w.flash = Math.max(0, w.flash - dt * 2.5);
  w.thunder = false;
  if (w.storm > 0.65 && w.time >= w.nextFlash) {
    w.flash = 0.65;
    w.thunder = true;
    w.nextFlash = w.time + 9 + (Math.sin(w.time * 17) + 1) * 5;
  }
  return w;
}
export function drawWetRoad(g, o, wet) {
  if (wet < 0.02) return;
  g.save();
  g.strokeStyle = 'rgba(112,149,166,' + wet * 0.2 + ')';
  g.lineWidth = o.w * 0.88;
  g.lineCap = 'round';
  g.beginPath();
  o.p.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.stroke();
  g.restore();
}
export function drawWetReflection(g, x, y, a, wet, night) {
  if (wet < 0.04 || night < 0.1) return;
  g.save();
  g.translate(x, y);
  g.rotate(a);
  const grad = g.createLinearGradient(0, 0, 8, 0);
  grad.addColorStop(0, 'rgba(255,221,157,' + wet * night * 0.22 + ')');
  grad.addColorStop(1, 'rgba(255,221,157,0)');
  g.fillStyle = grad;
  g.fillRect(0, -0.7, 8, 1.4);
  g.restore();
}
export function paintWeather(g, W, H, w) {
  g.save();
  if (w.rain > 0.02) {
    g.fillStyle = 'rgba(48,65,79,' + w.rain * 0.12 + ')';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(196,222,239,' + (0.12 + w.rain * 0.24) + ')';
    g.lineWidth = 1;
    g.beginPath();
    const count = Math.min(280, Math.floor(((W * H) / 4200) * w.rain));
    for (let i = 0; i < count; i++) {
      const x = ((((i * 137.39 + w.time * 115) % (W + 40)) + W + 40) % (W + 40)) - 20,
        y = ((i * 89.71 + w.time * (420 + w.rain * 160)) % (H + 50)) - 25;
      g.moveTo(x, y);
      g.lineTo(x - 5, y + 12 + w.rain * 12);
    }
    g.stroke();
  }
  if (w.fog > 0.01) {
    g.fillStyle = 'rgba(193,207,210,' + w.fog * 0.53 + ')';
    g.fillRect(0, 0, W, H);
    const r = Math.max(W, H) * 0.65,
      grad = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.12, W / 2, H / 2, r);
    grad.addColorStop(0, 'rgba(218,224,224,0)');
    grad.addColorStop(1, 'rgba(218,224,224,' + w.fog * 0.35 + ')');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  }
  if (w.flash > 0.01) {
    g.fillStyle = 'rgba(226,237,255,' + w.flash * 0.35 + ')';
    g.fillRect(0, 0, W, H);
  }
  g.restore();
}
