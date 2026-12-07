// Timings are simulated, not municipal signal plans.
export function phase(group,time,offset=0){const t=((time+offset)%46+46)%46;return group===0?(t<18?'green':t<21?'yellow':'red'):(t>=23&&t<41?'green':t>=41&&t<44?'yellow':'red')}
export function approachGroup(angle){return Math.abs(Math.cos(angle))>=Math.abs(Math.sin(angle))?0:1}
export function collectSignals(data,segments,project,inside){
 const byNode=new Map(),lights=new Map(),crossings=[];
 for(const s of segments)for(let i=0;i<s.nodes.length;i++){const id=s.nodes[i];if(!byNode.has(id))byNode.set(id,[]);byNode.get(id).push({s,i})}
 for(const e of data.elements){const t=e.tags||{};if(e.type==='node'&&Number.isFinite(e.lat)&&Number.isFinite(e.lon)&&(t.highway==='traffic_signals'||t.highway==='crossing')){const p=project(e);if(!inside(...p))continue;const connected=byNode.get(e.id)||[];if(!connected.length)continue;const s=connected[0].s;const o={p,l:s.l,w:s.w,angle:Math.atan2(s.q[1]-s.p[1],s.q[0]-s.p[0]),offset:Number(e.id)%46};if(t.highway==='traffic_signals')lights.set(e.id,o);else if(t.crossing!=='unmarked'&&t.crossing!=='no')crossings.push(o)}
 else if(e.type==='way'&&t.highway==='footway'&&t.footway==='crossing'&&Array.isArray(e.geometry)&&e.geometry.length>1){const p=e.geometry.map(project),a=p[0],b=p.at(-1),len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<2||len>35||!inside((a[0]+b[0])/2,(a[1]+b[1])/2)||t.crossing==='unmarked')continue;crossings.push({p:[(a[0]+b[0])/2,(a[1]+b[1])/2],l:Number(t.layer)||0,w:len,angle:Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2})}}
 return {lights,crossings};
}
