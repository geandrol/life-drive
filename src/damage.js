export function vehicleCondition(saved){return {health:Number.isFinite(saved?.health)?Math.max(0,Math.min(100,saved.health)):100}}
export function impactDamage(state,speed){const d=Math.max(0,Math.abs(speed)-1.8);const loss=Math.min(state.health,d*d*.18);state.health=Math.max(0,state.health-loss);return loss}
export function powerFactor(state){return state.health<=0?0:.25+.75*state.health/100}
export function repairVehicle(state,dt){state.health=Math.min(100,state.health+Math.max(0,dt)*12);return state.health}
