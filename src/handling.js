// @ts-check
// Como cada veículo anda nas mãos do jogador: aceleração (m/s²), velocidade máxima (m/s),
// ré, frenagem e esterço. O carro do jogador (sedã) é a referência de sempre.
const BASE = { accel: 5, top: 23, reverse: 5, brake: 9, steer: 1.8 };
const TABLE = {
  hatch: { accel: 4.6, top: 21 },
  compact: { accel: 4.4, top: 20 },
  sedan: {},
  coupe: { accel: 5.6, top: 25 },
  wagon: { accel: 4.8, top: 22 },
  convertible: { accel: 5.6, top: 25 },
  sport: { accel: 7.2, top: 31, steer: 2 },
  suv: { accel: 4.6, top: 23, steer: 1.65 },
  minivan: { accel: 4.2, top: 21, steer: 1.6 },
  van: { accel: 3.8, top: 20, steer: 1.5 },
  pickup: { accel: 4.6, top: 23, steer: 1.6 },
  taxi: {},
  police: { accel: 6, top: 27 },
  delivery: { accel: 3.2, top: 19, brake: 7.5, steer: 1.35 },
  boxtruck: { accel: 2.4, top: 17, brake: 6.5, steer: 1.15, reverse: 3.5 },
  flatbed: { accel: 2.3, top: 17, brake: 6.5, steer: 1.1, reverse: 3.5 },
  dump: { accel: 2.2, top: 16, brake: 6.5, steer: 1.1, reverse: 3.5 },
  tanker: { accel: 2.1, top: 16, brake: 6, steer: 1.05, reverse: 3 },
  semi: { accel: 1.9, top: 16, brake: 6, steer: 0.95, reverse: 3 },
  moto: { accel: 6.4, top: 26, steer: 2.3, reverse: 1.5 },
  scooter: { accel: 4.8, top: 19, steer: 2.4, reverse: 1.5 },
  cruiser: { accel: 6, top: 27, steer: 2.1, reverse: 1.5 },
  sportbike: { accel: 8.5, top: 33, steer: 2.3, reverse: 1.5 },
  trail: { accel: 6.2, top: 25, steer: 2.4, reverse: 1.5 },
  bike: { accel: 2.6, top: 9, brake: 6, steer: 2.6, reverse: 1 },
};
/** @param {string} model */
export function handling(model) {
  return { ...BASE, ...(TABLE[model] || {}) };
}
/** Nome do veículo para mensagens. */
export function vehicleName(model) {
  return (
    {
      hatch: 'hatch',
      compact: 'carro compacto',
      sedan: 'sedã',
      coupe: 'cupê',
      wagon: 'perua',
      convertible: 'conversível',
      sport: 'esportivo',
      suv: 'SUV',
      minivan: 'minivan',
      van: 'van',
      pickup: 'picape',
      taxi: 'táxi',
      police: 'viatura',
      delivery: 'caminhão de entrega',
      boxtruck: 'caminhão baú',
      flatbed: 'caminhão prancha',
      dump: 'caminhão-caçamba',
      tanker: 'caminhão-tanque',
      semi: 'carreta',
      moto: 'moto',
      scooter: 'scooter',
      cruiser: 'moto custom',
      sportbike: 'moto esportiva',
      trail: 'moto de trilha',
      bike: 'bicicleta',
    }[model] || 'veículo'
  );
}

const FEMININE = new Set([
  'van',
  'minivan',
  'pickup',
  'police',
  'semi',
  'moto',
  'cruiser',
  'sportbike',
  'trail',
  'bike',
  'wagon',
]);
/** "um sedã", "uma moto". */
export function withArticle(model) {
  return (FEMININE.has(model) ? 'uma ' : 'um ') + vehicleName(model);
}
