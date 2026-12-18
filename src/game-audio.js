// @ts-check
import { engineKind, engineProfile, engineFrame, mixTraffic } from './engine-sound.js';
import {
  engineAssets,
  sampleRateFor,
  smoothSeam,
  carLayers,
  carBlend,
} from './recorded-engines.js';
// Local recordings with original synthesis as fallback.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function spatialSound(dx, dy, range = 65) {
  const distance = Math.hypot(dx, dy);
  return {
    gain: Math.pow(clamp(1 - distance / range), 2),
    pan: clamp(dx / Math.max(12, distance), -1, 1),
  };
}
export function enginePitch(speed, throttle = 0, heavy = false) {
  return (
    (heavy ? 33 : 55) +
    Math.min(26, Math.abs(speed)) * (heavy ? 2.2 : 4.2) +
    Math.abs(throttle) * 27
  );
}
export function audioMix(s) {
  const indoor = s.mode === 'interior' ? 0.22 : 1,
    driving = s.mode === 'drive' && s.fuel > 0 && s.health > 0 && !s.refueling && !s.repairing;
  return {
    engine: driving
      ? 0.16 + Math.min(Math.abs(s.speed || 0) / 30, 1) * 0.095
      : s.mode === 'ride'
        ? 0.12
        : 0,
    rain: (s.rain || 0) * 0.085 * indoor,
    city: (0.038 + (s.night ? 0 : 0.027)) * indoor,
    service: s.refueling ? 0.045 : s.repairing ? 0.06 : 0,
    brake: driving && s.brake && Math.abs(s.speed) > 4 ? 0.065 : 0,
  };
}
export class GameAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volumes = {
      master: 0.9,
      player: 0.35,
      vehicles: 0.75,
      environment: 0.65,
      weather: 0.75,
      effects: 0.85,
    };
    this.loops = {};
    this.engineBuffers = new Map();
    this.lastStep = 0;
    this.lastTraffic = 0;
    this.lastMode = null;
    this.nextBird = 0;
  }
  async unlock() {
    if (!this.enabled) return false;
    try {
      if (!this.ctx) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return false;
        this.ctx = new Audio();
        const c = this.ctx;
        this.master = c.createGain();
        this.master.gain.value = this.volumes.master;
        const boost = c.createGain();
        boost.gain.value = 1.85;
        const limiter = c.createDynamicsCompressor();
        limiter.threshold.value = -16;
        limiter.knee.value = 18;
        limiter.ratio.value = 5;
        limiter.attack.value = 0.005;
        limiter.release.value = 0.18;
        this.master.connect(boost);
        boost.connect(limiter);
        limiter.connect(c.destination);
        this.channels = {};
        for (const k of ['player', 'vehicles', 'environment', 'weather', 'effects']) {
          const g = c.createGain();
          g.gain.value = this.volumes[k];
          g.connect(this.master);
          this.channels[k] = g;
        }
        this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
        const d = this.noise.getChannelData(0);
        let n = 1937;
        for (let i = 0; i < d.length; i++) {
          n = (Math.imul(n, 1664525) + 1013904223) | 0;
          d[i] = ((n >>> 0) / 4294967296) * 2 - 1;
        }
        this.loops.engine = this.engineLoop('player', 'car');
        this.loops.rain = this.noiseLoop('weather', 'highpass', 1800);
        this.loops.city = this.noiseLoop('environment', 'lowpass', 190);
        this.loops.service = this.noiseLoop('effects', 'bandpass', 1000);
        this.loops.brake = this.noiseLoop('player', 'bandpass', 2400);
        for (let i = 0; i < 4; i++)
          this.loops['traffic' + i] = this.engineLoop('vehicles', 'car', true);
        void this.loadEngineSamples();
      }
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return this.ctx.state === 'running';
    } catch {
      return false;
    }
  }
  engineLoop(channel, kind, spatial = false) {
    const c = this.ctx,
      l = this.toneLoop(channel, 'sine', 28, 680, spatial);
    l.channel = channel;
    l.kind = null;
    l.noise = this.noiseLoop(channel, 'bandpass', 310);
    this.setEngineKind(l, kind);
    return l;
  }
  setEngineKind(l, kind) {
    if (l.kind === kind) return;
    const p = engineProfile(kind),
      imag = new Float32Array([0, ...p.harmonics]),
      real = new Float32Array(imag.length);
    l.source.setPeriodicWave(this.ctx.createPeriodicWave(real, imag));
    l.kind = kind;
    l.noise.filter.frequency.setTargetAtTime(
      kind === 'train'
        ? 900
        : kind === 'moto'
          ? 850
          : kind === 'truck' || kind === 'bus'
            ? 240
            : 380,
      this.ctx.currentTime,
      0.12,
    );
  }
  async loadEngineSamples() {
    await Promise.all(
      [...new Set([...Object.values(engineAssets), ...carLayers])].map(async (name) => {
        try {
          const r = await fetch('/assets/audio/' + name);
          if (!r.ok) return;
          const b = await this.ctx.decodeAudioData(await r.arrayBuffer());
          this.engineBuffers.set(name, smoothSeam(b));
        } catch {}
      }),
    );
  }
  setRecording(l, kind, gain, rate, pan, frame) {
    const c = this.ctx,
      t = c.currentTime,
      isCar = ['car', 'sport', 'suv'].includes(kind),
      layers =
        isCar && carLayers.every((n) => this.engineBuffers.has(n))
          ? carBlend(kind, frame, engineProfile(kind))
          : [
              {
                name: engineAssets[kind],
                gain: 1,
                rate: kind === 'truck' ? Math.min(1.55, 0.82 + (rate - 0.86) * 0.48) : rate,
              },
            ];
    l.samples ??= new Map();
    const active = new Set(layers.filter((s) => this.engineBuffers.has(s.name)).map((s) => s.name));
    for (const [name, old] of l.samples) {
      if (active.has(name)) continue;
      l.samples.delete(name);
      old.g.gain.setTargetAtTime(0, t, 0.04);
      old.source.stop(t + 0.25);
      old.source.onended = () => {
        old.source.disconnect();
        old.g.disconnect();
        old.pan?.disconnect();
      };
    }
    if (!active.size) return false;
    for (const layer of layers) {
      const buffer = this.engineBuffers.get(layer.name);
      if (!buffer) continue;
      let s = l.samples.get(layer.name);
      if (!s) {
        const source = c.createBufferSource(),
          g = c.createGain();
        source.buffer = buffer;
        source.loop = true;
        source.playbackRate.value = layer.rate;
        g.gain.value = 0;
        source.connect(g);
        let p = null;
        if (l.pan && c.createStereoPanner) {
          p = c.createStereoPanner();
          g.connect(p);
          p.connect(this.channels[l.channel]);
        } else g.connect(this.channels[l.channel]);
        source.start(t, Math.random() * buffer.duration);
        s = { source, g, pan: p };
        l.samples.set(layer.name, s);
      }
      s.source.playbackRate.setTargetAtTime(layer.rate, t, 0.13);
      s.g.gain.setTargetAtTime(
        gain * layer.gain * (isCar ? 1.1 : kind === 'truck' ? 1.45 : 1.65),
        t,
        0.09,
      );
      if (s.pan) s.pan.pan.setTargetAtTime(pan, t, 0.12);
    }
    return true;
  }
  setEngine(k, kind, speed, load, gain, pan = 0) {
    const l = this.loops[k];
    if (!l) return;
    this.setEngineKind(l, kind);
    const f = engineFrame(kind, speed, load),
      t = this.ctx.currentTime;
    const recorded = this.setRecording(
      l,
      kind,
      gain,
      sampleRateFor(kind, f, engineProfile(kind)),
      pan,
      f,
    );
    const synth = recorded ? 0 : gain;
    this.setLoop(k, synth, f.freq, pan, true);
    l.filter.frequency.setTargetAtTime(f.cutoff, t, 0.16);
    l.noise.g.gain.setTargetAtTime(synth * f.noise, t, 0.12);
  }
  toneLoop(channel, type, freq, cutoff, spatial = false) {
    const c = this.ctx,
      o = c.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = c.createGain();
    g.gain.value = 0;
    o.connect(filter);
    filter.connect(g);
    let pan = null;
    if (spatial && c.createStereoPanner) {
      pan = c.createStereoPanner();
      g.connect(pan);
      pan.connect(this.channels[channel]);
    } else g.connect(this.channels[channel]);
    o.start();
    return { source: o, filter, g, pan };
  }
  noiseLoop(channel, type, freq) {
    const c = this.ctx,
      o = c.createBufferSource();
    o.buffer = this.noise;
    o.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = 0;
    o.connect(filter);
    filter.connect(g);
    g.connect(this.channels[channel]);
    o.start();
    return { source: o, filter, g };
  }
  volume(k, v) {
    this.volumes[k] = clamp(v);
    if (!this.ctx) return;
    const g = k === 'master' ? this.master : this.channels[k];
    if (g)
      g.gain.setTargetAtTime(
        k === 'master' && !this.enabled ? 0 : this.volumes[k],
        this.ctx.currentTime,
        0.08,
      );
  }
  toggle(enabled) {
    this.enabled = !!enabled;
    if (this.ctx)
      this.master.gain.setTargetAtTime(
        enabled ? this.volumes.master : 0,
        this.ctx.currentTime,
        0.07,
      );
  }
  setLoop(k, gain, freq, pan, keepRecording = false) {
    const l = this.loops[k];
    if (!l || !this.ctx) return;
    const t = this.ctx.currentTime;
    l.g.gain.setTargetAtTime(gain, t, 0.09);
    if (!keepRecording && l.samples)
      for (const s of l.samples.values()) s.g.gain.setTargetAtTime(0, t, 0.09);
    if (gain === 0 && l.noise) l.noise.g.gain.setTargetAtTime(0, t, 0.09);
    if (freq !== undefined && l.source.frequency) l.source.frequency.setTargetAtTime(freq, t, 0.12);
    if (pan !== undefined && l.pan) l.pan.pan.setTargetAtTime(pan, t, 0.15);
  }
  silence() {
    if (!this.ctx) return;
    for (const k of Object.keys(this.loops)) this.setLoop(k, 0);
  }
  burst(channel, duration, gain, freq, type = 'noise', end = freq) {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const c = this.ctx,
      t = c.currentTime,
      g = c.createGain(),
      f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = type === 'noise' ? freq : 2200;
    let o;
    if (type === 'noise') {
      o = c.createBufferSource();
      o.buffer = this.noise;
      o.loop = true;
    } else {
      o = c.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + duration);
    }
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.002, gain), t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    o.connect(f);
    f.connect(g);
    g.connect(this.channels[channel]);
    o.start(t);
    o.stop(t + duration + 0.03);
    o.onended = () => {
      o.disconnect();
      f.disconnect();
      g.disconnect();
    };
  }
  event(name, value = 1) {
    switch (name) {
      case 'crash':
        this.burst('effects', 0.3, Math.min(0.3, 0.08 + value * 0.007), 420, 'noise');
        this.burst('effects', 0.2, 0.08, 78, 'triangle', 35);
        break;
      case 'curb':
        this.burst('effects', 0.16, Math.min(0.14, 0.05 + value * 0.02), 64, 'triangle', 32);
        this.burst('effects', 0.08, 0.04, 300, 'noise');
        break;
      case 'door':
        this.burst('effects', 0.13, 0.085, 650, 'noise');
        break;
      case 'step':
        this.burst('effects', 0.09, 0.075, 750, 'noise');
        break;
      case 'thunder':
        this.burst('weather', 1.6, 0.27, 260, 'noise');
        break;
      case 'horn':
        this.burst('vehicles', 0.4, 0.19, 380, 'triangle', 330);
        break;
      case 'traffic-horn': {
        // buzina de outro carro, mais baixa com a distância e com tom variado
        const f = 300 + Math.random() * 160;
        this.burst(
          'vehicles',
          0.25 + Math.random() * 0.3,
          0.13 * Math.min(1, value || 0.5),
          f + 60,
          'triangle',
          f,
        );
        break;
      }
      case 'service':
        this.burst('effects', 0.18, 0.045, 940, 'triangle', 700);
        break;
      case 'bird':
        this.burst('environment', 0.16, 0.018, 1600, 'sine', 2400);
        break;
    }
  }
  update(s) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled) return;
    if (s.paused) {
      this.silence();
      return;
    }
    const m = audioMix(s),
      t = this.ctx.currentTime;
    const ownKind = engineKind(s.ownVehicle);
    this.setEngine('engine', ownKind, s.speed, s.throttle, ownKind === 'bike' ? 0 : m.engine);
    this.setLoop('rain', m.rain);
    this.setLoop('city', m.city);
    this.setLoop('service', m.service);
    this.setLoop('brake', m.brake);
    if (s.mode !== this.lastMode) {
      if (this.lastMode !== null) this.event('door');
      this.lastMode = s.mode;
    }
    if (
      (s.mode === 'walk' || s.mode === 'interior') &&
      Math.abs(s.speed) > 0.3 &&
      t - this.lastStep > (Math.abs(s.speed) > 2 ? 0.28 : 0.43)
    ) {
      this.lastStep = t;
      this.event('step');
    }
    if (s.thunder) this.event('thunder');
    if (!s.night && s.rain < 0.15 && s.mode !== 'interior' && t >= this.nextBird) {
      this.nextBird = t + 12;
      this.event('bird');
    }
    if (t - this.lastTraffic >= 0.18) {
      this.lastTraffic = t;
      const near = mixTraffic(s.traffic || [], s.x, s.y, s.mode, m.engine > 0);
      for (let i = 0; i < 4; i++) {
        const n = near[i];
        this.setEngine(
          'traffic' + i,
          n?.kind || 'car',
          n?.v.speed || 0,
          0,
          n?.gain || 0,
          n?.pan || 0,
        );
      }
    }
  }
}
