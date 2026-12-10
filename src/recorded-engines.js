// Local CC0 engine recordings. Playback pitch tracks the simulated gearbox.
export const engineAssets={car:'car.ogg',suv:'car.ogg',sport:'car.ogg',moto:'moto.wav',truck:'truck.ogg',bus:'bus.ogg'};
export function sampleRateFor(kind,frame,profile){const base={car:1,suv:.86,sport:1.18,moto:1,truck:.86,bus:1}[kind]||1;return Math.max(.65,Math.min(kind==='moto'?3.1:2.55,base*(1+.65*Math.max(0,frame.freq/profile.idle-1))))}
export function smoothSeam(buffer){const n=Math.min(Math.floor(buffer.sampleRate*.035),Math.floor(buffer.length/8));if(n<2)return buffer;for(let ch=0;ch<buffer.numberOfChannels;ch++){const d=buffer.getChannelData(ch);for(let i=0;i<n;i++){const a=i/(n-1);d[i]=d[buffer.length-n+i]*(1-a)+d[i]*a}}return buffer}
