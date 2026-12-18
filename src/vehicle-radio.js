// @ts-check
export function shuffledTracks(n, last = -1, random = Math.random) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (n > 1 && a[0] === last) [a[0], a[1]] = [a[1], a[0]];
  return a;
}
export class VehicleRadio {
  constructor(audio, onChange) {
    this.audio = audio;
    this.onChange = onChange;
    this.stations = [];
    this.index = 0;
    this.states = new Map();
    this.active = false;
    this.unlocked = false;
    this.master = 0.9;
    this.volume = 0.35;
    this.enabled = true;
    this.source = '';
    this.errors = 0;
    this.blocked = false;
    try {
      const v = JSON.parse(localStorage.getItem('life-drive:radio:v1') || '{}');
      this.preferred = v.station;
      this.index = v.off ? -1 : 0;
      if (Number.isFinite(v.volume)) this.volume = Math.max(0, Math.min(1, v.volume));
    } catch {}
    audio.preload = 'none';
    audio.addEventListener('ended', () => {
      this.errors = 0;
      this.next();
    });
    audio.addEventListener('error', () => {
      if (!this.source || this.index < 0) return;
      if (this.state()?.jingle >= 0) {
        this.next(true);
        return;
      }
      if (++this.errors >= this.station()?.tracks.length) {
        this.blocked = true;
        this.audio.pause();
        this.notify('Áudio indisponível');
        return;
      }
      this.next(true);
    });
    this.applyVolume();
  }
  station() {
    return this.stations[this.index];
  }
  state() {
    const s = this.station();
    if (!s) return null;
    if (!this.states.has(s.name)) {
      const queue = shuffledTracks(s.tracks.length);
      this.states.set(s.name, {
        queue,
        current: queue.shift(),
        time: 0,
        jingle: -1,
        jingleQueue: [],
        lastJingle: -1,
      });
    }
    return this.states.get(s.name);
  }
  async load() {
    try {
      const r = await fetch('/radio-stations.json', { cache: 'no-cache' });
      if (!r.ok) throw Error();
      const data = await r.json();
      this.stations = Array.isArray(data) ? data.filter((s) => s.name && s.tracks?.length) : [];
      if (this.index !== -1)
        this.index = Math.max(
          0,
          this.stations.findIndex((s) => s.name === this.preferred),
        );
      this.sync();
      this.notify();
    } catch {
      this.notify('Catálogo indisponível');
    }
  }
  notify(message) {
    const s = this.station(),
      state = this.state();
    this.onChange({
      name: this.index === -1 ? 'Desligado' : s?.name || 'Sem estações',
      title:
        state?.jingle >= 0
          ? 'Vinheta · ' + s.jingles[state.jingle].title
          : s?.tracks[state?.current]?.title || '',
      volume: this.volume,
      message,
      count: this.stations.length,
    });
  }
  save() {
    try {
      localStorage.setItem(
        'life-drive:radio:v1',
        JSON.stringify({
          station: this.station()?.name || this.preferred,
          off: this.index === -1,
          volume: this.volume,
        }),
      );
    } catch {}
  }
  applyVolume() {
    this.audio.volume = this.enabled ? Math.min(1, this.volume * this.master) : 0;
  }
  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    this.applyVolume();
    this.save();
    this.notify();
  }
  setMaster(v, enabled) {
    if (this.master === v && this.enabled === enabled) return;
    this.master = v;
    this.enabled = enabled;
    this.applyVolume();
    this.sync();
  }
  setActive(v) {
    if (v === this.active) return;
    this.active = v;
    this.sync();
    this.notify();
  }
  unlock() {
    this.unlocked = true;
    this.sync();
  }
  choose(i) {
    if (!this.stations.length) return;
    const old = this.state();
    if (old && this.source) old.time = this.audio.currentTime || 0;
    this.audio.pause();
    this.source = '';
    this.index = i;
    this.errors = 0;
    this.blocked = false;
    this.unlocked = true;
    if (this.station()) this.preferred = this.station().name;
    this.save();
    this.sync();
    this.notify();
  }
  cycle(d) {
    const n = this.stations.length;
    if (n) this.choose(((this.index + 1 + d + n + 1) % (n + 1)) - 1);
  }
  toggle() {
    this.choose(
      this.index === -1
        ? Math.max(
            0,
            this.stations.findIndex((s) => s.name === this.preferred),
          )
        : -1,
    );
  }
  next(skipJingle = false) {
    const s = this.station(),
      st = this.state();
    if (!s || !st) return;
    if (st.jingle >= 0) {
      st.jingle = -1;
    } else {
      if (!st.queue.length) st.queue = shuffledTracks(s.tracks.length, st.current);
      st.current = st.queue.shift();
      if (!skipJingle && s.jingles?.length) {
        if (!st.jingleQueue.length)
          st.jingleQueue = shuffledTracks(s.jingles.length, st.lastJingle);
        st.jingle = st.jingleQueue.shift();
        st.lastJingle = st.jingle;
      }
    }
    st.time = 0;
    this.source = '';
    this.sync();
    this.notify();
  }
  sync() {
    const s = this.station(),
      st = this.state();
    if (!this.active || !this.enabled || !this.unlocked || !s || this.blocked) {
      this.audio.pause();
      return;
    }
    const url = (st.jingle >= 0 ? s.jingles[st.jingle] : s.tracks[st.current])?.url;
    if (!url) return;
    if (this.source !== url) {
      this.source = url;
      this.audio.src = url;
      if (st.time > 0) {
        try {
          this.audio.currentTime = st.time;
        } catch {}
      }
    }
    if (this.audio.paused) this.audio.play().catch(() => {});
  }
}
