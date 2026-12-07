export const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function turnSpeed(angle, distance=10){return Math.min(9,Math.sqrt(1.8*Math.max(2,distance/Math.max(.05,Math.abs(angle)))))}
export function busStep(speed,target,dt,slope=0){const g=Number.isFinite(slope)?Math.max(-.35,Math.min(.35,slope)):0;const accel=Math.max(.25,1.35-5*g);return Math.max(0,speed+Math.max(-3.8*dt,Math.min(accel*dt,target-speed)))}
export function smoothHeading(a,b,dt){return a+Math.max(-1.1*dt,Math.min(1.1*dt,angleDelta(a,b)))}
export function followLimit(bus,other){if(other===bus||other.l!==bus.l)return Infinity;const a=bus.r.angle,dx=other.x-bus.x,dy=other.y-bus.y,front=dx*Math.cos(a)+dy*Math.sin(a),side=Math.abs(-dx*Math.sin(a)+dy*Math.cos(a));if(front<=0||front>35||side>2.05)return Infinity;const gap=front-(other.bus?12:8);return Math.sqrt(Math.max(0,2*2.4*gap))}
