// @ts-check
import { followingGap } from './vehicle-collision.js';
export const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export function turnSpeed(angle, distance = 10) {
  return Math.min(9, Math.sqrt(1.8 * Math.max(2, distance / Math.max(0.05, Math.abs(angle)))));
}
export function busStep(speed, target, dt, slope = 0) {
  const g = Number.isFinite(slope) ? Math.max(-0.35, Math.min(0.35, slope)) : 0;
  const accel = Math.max(0.25, 1.35 - 5 * g);
  return Math.max(0, speed + Math.max(-3.8 * dt, Math.min(accel * dt, target - speed)));
}
export function smoothHeading(a, b, dt) {
  return a + Math.max(-1.1 * dt, Math.min(1.1 * dt, angleDelta(a, b)));
}
export function followLimit(bus, other) {
  if (other === bus) return Infinity;
  const gap = followingGap({ ...bus, bus: true }, other);
  return Number.isFinite(gap) ? Math.sqrt(Math.max(0, 2 * 2.4 * (gap - 1.2))) : Infinity;
}
