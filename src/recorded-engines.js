// @ts-check
// Local CC0 engine recordings. Playback pitch tracks the simulated gearbox.
export const engineAssets = {
  car: 'car.ogg',
  suv: 'car.ogg',
  sport: 'car.ogg',
  moto: 'moto.wav',
  truck: 'diesel-van.ogg',
  bus: 'bus.ogg',
};
export function sampleRateFor(kind, frame, profile) {
  const base = { car: 1, suv: 0.86, sport: 1.18, moto: 1, truck: 0.86, bus: 1 }[kind] || 1;
  return Math.max(
    0.65,
    Math.min(
      kind === 'moto' ? 3.1 : 2.55,
      base * (1 + 0.65 * Math.max(0, frame.freq / profile.idle - 1)),
    ),
  );
}
export function smoothSeam(buffer) {
  const n = Math.min(Math.floor(buffer.sampleRate * 0.035), Math.floor(buffer.length / 8));
  if (n < 2) return buffer;
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const d = buffer.getChannelData(ch);
    for (let i = 0; i < n; i++) {
      const a = i / (n - 1);
      d[i] = d[buffer.length - n + i] * (1 - a) + d[i] * a;
    }
  }
  return buffer;
}

export const carLayers = ['car-low.wav', 'car-mid.wav', 'car-high.wav'];
export function carBlend(kind, frame, profile) {
  const rpm = Math.max(0, Math.min(1, (frame.freq - profile.idle) / (profile.max - profile.idle)));
  const x = Math.min(2, rpm * (kind === 'sport' ? 2.5 : 2.05));
  return carLayers.map((name, i) => ({
    name,
    gain: Math.sqrt(Math.max(0, 1 - Math.abs(x - i))),
    rate: Math.max(0.8, Math.min(1.3, (kind === 'suv' ? 0.94 : 1) * (1 + 0.23 * (x - i)))),
  }));
}
