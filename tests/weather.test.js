import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  weatherState,
  weatherTarget,
  stepWeather,
  gameCalendar,
  seasonOfDate,
  climateChances,
  SEASONS,
  SEASON_DAYS,
  BLOCK_HOURS,
} from '../src/weather.js';

const DAY = 1440,
  BLOCK = BLOCK_HOURS * 60;

test('weather transitions and wetness dry gradually', () => {
  const w = weatherState(1);
  for (let i = 0; i < 100; i++) stepWeather(w, 0.2, 'rain');
  assert.ok(w.rain > 0.5 && w.wet > 0);
  const wet = w.wet;
  for (let i = 0; i < 1000; i++) stepWeather(w, 0.2, 'clear');
  assert.ok(w.rain < 0.01 && w.wet < wet);
});

test('storm produces bounded flashes', () => {
  const w = weatherState(1);
  let thunder = 0;
  for (let i = 0; i < 200; i++) {
    stepWeather(w, 0.2, 'storm');
    if (w.thunder) thunder++;
    assert.ok(w.flash >= 0 && w.flash <= 0.65);
  }
  assert.ok(thunder > 0);
});

test('São Paulo seasons by real date', () => {
  assert.equal(seasonOfDate(new Date(2026, 11, 18)), 'primavera');
  assert.equal(seasonOfDate(new Date(2026, 11, 21)), 'verao');
  assert.equal(seasonOfDate(new Date(2027, 0, 15)), 'verao');
  assert.equal(seasonOfDate(new Date(2027, 2, 20)), 'outono');
  assert.equal(seasonOfDate(new Date(2027, 6, 1)), 'inverno');
  assert.equal(seasonOfDate(new Date(2027, 8, 23)), 'primavera');
});

test('game calendar advances one season every SEASON_DAYS days', () => {
  const start = gameCalendar(0, 'primavera');
  assert.equal(start.season, 'primavera');
  assert.equal(start.dayOfSeason, 1);
  assert.equal(Math.round(start.hour), 8);
  // o jogo começa às 8h: o dia 2 começa 16 h depois
  const day2 = gameCalendar((16 * DAY) / 24, 'primavera');
  assert.equal(day2.day, 1);
  assert.equal(day2.dayOfSeason, 2);
  const next = gameCalendar((16 * DAY) / 24 + (SEASON_DAYS - 1) * DAY, 'primavera');
  assert.equal(next.season, 'verao');
  assert.equal(next.dayOfSeason, 1);
  const wrap = gameCalendar((16 * DAY) / 24 + (4 * SEASON_DAYS - 1) * DAY, 'primavera');
  assert.equal(wrap.season, 'primavera');
});

test('the first morning is always sunny', () => {
  for (let seed = 1; seed <= 300; seed++)
    for (const s of [0, 60, 200, 239])
      assert.equal(weatherTarget(s, 'auto', { seed, season: 'verao' }), 'clear');
});

test('weather is stable within a block and fixed modes still work', () => {
  const opts = { seed: 42, season: 'verao' };
  // blocos seguem o relógio do jogo (0h, 3h, 6h…); o jogo começa às 8h: 9h00 e 11h59 caem no mesmo bloco
  // (testado no segundo dia, já que a manhã do primeiro é sempre de sol)
  const day2 = DAY;
  assert.equal(gameCalendar(day2 + 60).block, gameCalendar(day2 + 239).block);
  for (let seed = 1; seed <= 50; seed++) {
    const o = { ...opts, seed };
    assert.equal(weatherTarget(day2 + 239, 'auto', o), weatherTarget(day2 + 60, 'auto', o));
  }
  assert.notEqual(gameCalendar(day2 + 241).block, gameCalendar(day2 + 239).block);
  assert.equal(weatherTarget(123, 'fog'), 'fog');
  assert.equal(weatherTarget(123, 'nada'), 'clear');
});

test('rain frequency follows the season: rainy summer, dry winter', () => {
  const share = (season) => {
    let wet = 0,
      n = 0;
    for (let seed = 1; seed <= 150; seed++)
      for (let b = 0; b < 80; b++) {
        const k = weatherTarget(DAY + b * BLOCK + 1, 'auto', { seed, season });
        if (k === 'rain' || k === 'storm') wet++;
        n++;
      }
    return wet / n;
  };
  const s = Object.fromEntries(SEASONS.map((k) => [k, share(k)]));
  assert.ok(s.verao > 0.28 && s.verao < 0.42, 'verão ' + s.verao);
  assert.ok(s.inverno < 0.1, 'inverno ' + s.inverno);
  assert.ok(s.verao > s.primavera && s.primavera > s.outono && s.outono > s.inverno);
  // muito menos chuva que o ciclo fixo antigo (43%)
  const mean = SEASONS.reduce((t, k) => t + s[k], 0) / SEASONS.length;
  assert.ok(mean < 0.3, 'média ' + mean);
});

test('summer storms concentrate in the afternoon, fog in the morning', () => {
  const tarde = climateChances('verao', 15),
    manha = climateChances('verao', 9);
  assert.ok(tarde.storm + tarde.rain > 2 * (manha.storm + manha.rain));
  assert.ok(climateChances('inverno', 6).fog > 4 * climateChances('inverno', 15).fog);
  for (const season of SEASONS)
    for (const h of [0, 6, 12, 18]) {
      const total = Object.values(climateChances(season, h)).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(total - 1) < 1e-9);
    }
});

test('stepWeather follows the game clock and reports the season', () => {
  const w = weatherState(7);
  stepWeather(w, 0.1, 'auto', { seconds: 0, startSeason: 'inverno' });
  assert.equal(w.season, 'inverno');
  assert.equal(w.dayOfSeason, 1);
  stepWeather(w, 0.1, 'auto', { seconds: 0, season: 'verao', startSeason: 'inverno' });
  assert.equal(w.season, 'verao', 'estação fixa nas configurações');
  stepWeather(w, 0.1, 'auto', { seconds: (16 * DAY) / 24 + 3 * DAY, startSeason: 'inverno' });
  assert.equal(w.season, 'primavera');
});
