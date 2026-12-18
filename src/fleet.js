// @ts-check
// Frota com cara de São Paulo: cores na proporção da frota brasileira (muito branco, prata e
// preto), motos nas cores das populares, caminhões com pintura de empresas (fictícias, para
// não usar marcas reais) e viaturas da polícia.

/** Cores de carro com peso aproximado da frota brasileira (cada uma com variações de tom). */
export const CAR_COLORS = [
  { name: 'branco', w: 34, tones: ['#f1f1ee', '#e9e9e4', '#f4f2ea'] },
  { name: 'prata', w: 22, tones: ['#bfc3c6', '#aeb2b5', '#c9cbcb'] },
  { name: 'preto', w: 15, tones: ['#1d2023', '#26292c'] },
  { name: 'cinza', w: 12, tones: ['#62676b', '#73787b', '#4f5458'] },
  { name: 'vermelho', w: 6, tones: ['#a8282a', '#c0392b', '#8e1f24'] },
  { name: 'azul', w: 4, tones: ['#2f4f7f', '#23395d', '#3c6aa8'] },
  { name: 'bege', w: 3, tones: ['#c8b79a', '#b9a37f'] },
  { name: 'verde', w: 2, tones: ['#3d5a46', '#56705c'] },
  { name: 'marrom', w: 1.5, tones: ['#5b4337', '#6e5444'] },
  { name: 'amarelo', w: 0.5, tones: ['#e2b52d'] },
];
/** Motos: as populares saem muito em vermelho, preto, branco e azul. */
export const MOTO_COLORS = [
  { name: 'vermelho', w: 30, tones: ['#c0262d', '#a81f25'] },
  { name: 'preto', w: 28, tones: ['#1f2225'] },
  { name: 'branco', w: 14, tones: ['#eeeeea'] },
  { name: 'azul', w: 12, tones: ['#2453a3', '#1d3f7a'] },
  { name: 'prata', w: 10, tones: ['#b4b8bb'] },
  { name: 'laranja', w: 6, tones: ['#e06a1f'] },
];

function pick(list, r) {
  const total = list.reduce((s, c) => s + c.w, 0);
  let t = r * total;
  for (const c of list) {
    t -= c.w;
    if (t <= 0) return c;
  }
  return list.at(-1);
}

/**
 * Cor de um veículo do trânsito.
 * @param {boolean} moto
 * @param {number} r1 aleatório 0–1 (cor)
 * @param {number} r2 aleatório 0–1 (tom)
 */
export function fleetColor(moto, r1 = Math.random(), r2 = Math.random()) {
  const c = pick(moto ? MOTO_COLORS : CAR_COLORS, r1);
  return c.tones[Math.min(c.tones.length - 1, Math.floor(r2 * c.tones.length))];
}

/**
 * Pinturas de empresas fictícias com jeito de zona leste. `kinds` diz em que caminhões a
 * pintura aparece; `body` é a cor da carroceria/tanque, `cab` a da cabine.
 */
export const LIVERIES = [
  {
    name: 'Transportes Guaianás',
    short: 'GUAIANÁS',
    kinds: ['boxtruck', 'delivery'],
    body: '#f3f1ea',
    cab: '#1f5aa6',
    ink: '#1f5aa6',
    band: '#f2b21c',
  },
  {
    name: 'Lajeado Logística',
    short: 'LAJEADO LOG',
    kinds: ['boxtruck'],
    body: '#f4f4f0',
    cab: '#2c7a3f',
    ink: '#2c7a3f',
    band: '#2c7a3f',
  },
  {
    name: 'Mercadão Leste',
    short: 'MERCADÃO',
    kinds: ['delivery', 'boxtruck'],
    body: '#d93a2b',
    cab: '#d93a2b',
    ink: '#ffffff',
    band: '#ffd23f',
  },
  {
    name: 'Frigorífico Tietê',
    short: 'FRIGO TIETÊ',
    kinds: ['boxtruck'],
    body: '#eef3f6',
    cab: '#7a1f2b',
    ink: '#7a1f2b',
    band: '#7a1f2b',
  },
  {
    name: 'Mudanças Itaquera',
    short: 'MUDANÇAS',
    kinds: ['boxtruck'],
    body: '#f2b21c',
    cab: '#f2b21c',
    ink: '#1d2023',
    band: '#1d2023',
  },
  {
    name: 'Entrega Rápida ZL',
    short: 'ENTREGA ZL',
    kinds: ['delivery'],
    body: '#5a2a82',
    cab: '#5a2a82',
    ink: '#ffffff',
    band: '#ff8a1f',
  },
  {
    name: 'Água Serra Azul',
    short: 'SERRA AZUL',
    kinds: ['tanker'],
    body: '#2f7fc1',
    cab: '#f4f4f0',
    ink: '#ffffff',
    band: '#ffffff',
  },
  {
    name: 'Gás Leste',
    short: 'GÁS LESTE',
    kinds: ['tanker'],
    body: '#f4f4f0',
    cab: '#e07b1a',
    ink: '#e07b1a',
    band: '#e07b1a',
  },
  {
    name: 'Combustíveis Paulista',
    short: 'COMBUSTÍVEIS',
    kinds: ['tanker'],
    body: '#d9dcde',
    cab: '#2a6b38',
    ink: '#2a6b38',
    band: '#f2c230',
  },
];
/** Caminhões sem empresa: cores lisas mais comuns. */
const PLAIN_TRUCKS = ['#f1f1ee', '#e9e9e4', '#c0392b', '#1f5aa6', '#2c7a3f', '#f2b21c', '#62676b'];

/**
 * Pintura de um caminhão: empresa (70 %) ou cor lisa.
 * @param {string} model
 * @param {number} r1
 * @param {number} r2
 * @returns {{ color: string, livery: any | null }}
 */
export function truckPaint(model, r1 = Math.random(), r2 = Math.random()) {
  const options = LIVERIES.filter((l) => l.kinds.includes(model));
  if (options.length && r1 < 0.7) {
    const l = options[Math.min(options.length - 1, Math.floor(r2 * options.length))];
    return { color: l.body, livery: l };
  }
  return {
    color: PLAIN_TRUCKS[Math.min(PLAIN_TRUCKS.length - 1, Math.floor(r2 * PLAIN_TRUCKS.length))],
    livery: null,
  };
}

/** Viatura: branca com faixas e giroflex; no máximo `max` no trânsito ao mesmo tempo. */
export const POLICE_COLOR = '#f2f3f0';
export function wantsPolice(traffic, r = Math.random(), max = 3, chance = 0.04) {
  return r < chance && traffic.filter((t) => t.model === 'police').length < max;
}

/**
 * Pintura da empresa no teto da carroceria (vista de cima), frente para +x.
 * @param {CanvasRenderingContext2D} g
 * @param {any} l pintura
 * @param {string} model
 * @param {number} L comprimento do veículo
 * @param {number} W largura
 */
export function drawLivery(g, l, model, L, W) {
  // trecho da carroceria/tanque (atrás da cabine), em metros a partir do centro
  const [x0, x1] =
    model === 'tanker'
      ? [-L / 2 + 0.6, L * 0.22]
      : model === 'delivery'
        ? [-L / 2 + 0.25, L * 0.12]
        : [-L / 2 + 0.25, L * 0.16];
  const w = W * 0.78;
  g.save();
  g.fillStyle = l.band;
  g.globalAlpha = 0.95;
  g.fillRect(x0 + 0.2, -w / 2, x1 - x0 - 0.4, 0.22);
  g.fillRect(x0 + 0.2, w / 2 - 0.22, x1 - x0 - 0.4, 0.22);
  g.globalAlpha = 1;
  // nome da empresa ao longo do teto (lido de quem está ao lado direito)
  // no tanque, o nome fica na metade de trás para não cobrir a boca de carga do meio
  const [t0, t1] = model === 'tanker' ? [x0, (x0 + x1) / 2 - 0.5] : [x0, x1];
  const len = t1 - t0 - 0.6,
    size = Math.min(w * 0.42, (len / Math.max(5, l.short.length)) * 1.6);
  g.fillStyle = l.ink;
  g.font = `bold ${size.toFixed(2)}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(l.short, (t0 + t1) / 2, 0, len);
  g.restore();
}

/**
 * Viatura: faixas pretas no capô e portas, "POLÍCIA" no teto e giroflex piscando.
 * @param {CanvasRenderingContext2D} g
 * @param {number} L
 * @param {number} W
 * @param {number} time segundos (pisca)
 */
export function drawPoliceMarks(g, L, W, time = 0) {
  g.save();
  g.fillStyle = '#1d2023';
  g.fillRect(L * 0.3, -W * 0.36, L * 0.16, W * 0.72); // capô preto
  g.fillStyle = 'rgba(29,32,35,0.85)';
  g.fillRect(-L * 0.42, -W * 0.36, L * 0.12, W * 0.72); // tampa traseira
  // teto com o nome
  g.fillStyle = '#1d2023';
  g.font = `bold ${(W * 0.2).toFixed(2)}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('POLÍCIA', -L * 0.06, 0, L * 0.34);
  // giroflex: barra no teto, vermelho e azul alternando
  const on = Math.floor(time * 4) % 2 === 0;
  g.fillStyle = '#2a2f33';
  g.fillRect(L * 0.08, -W * 0.3, L * 0.07, W * 0.6);
  g.fillStyle = on ? '#ff3b3b' : '#5a1414';
  g.fillRect(L * 0.085, -W * 0.28, L * 0.06, W * 0.26);
  g.fillStyle = on ? '#16204a' : '#3b7bff';
  g.fillRect(L * 0.085, W * 0.02, L * 0.06, W * 0.26);
  g.restore();
}
