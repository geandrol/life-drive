import {
  Engine,
  Scene,
  ArcRotateCamera,
  Vector3,
  HemisphericLight,
  MeshBuilder,
  StandardMaterial,
  Color3,
  Mesh,
} from '@babylonjs/core';
const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const status = document.querySelector<HTMLElement>('#status')!;
const engine = new Engine(canvas, true);
const scene = new Scene(engine);
const camera = new ArcRotateCamera('aerial', -Math.PI / 2, 0.48, 65, Vector3.Zero(), scene);
camera.lowerRadiusLimit = 15;
camera.upperRadiusLimit = 200;
camera.attachControl(canvas, true);
camera.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');
new HemisphericLight('sun', new Vector3(0, 1, 0), scene);
const material = (name: string, c: Color3) => {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = c;
  m.specularColor = Color3.Black();
  return m;
};
const groundMat = material('ground', new Color3(0.25, 0.38, 0.24)),
  roadMat = material('road', new Color3(0.22, 0.23, 0.24)),
  roofMat = material('buildings', new Color3(0.65, 0.43, 0.32)),
  carMat = material('car', new Color3(0.1, 0.55, 0.95));
const ground = MeshBuilder.CreateGround('ground', { width: 12000, height: 12000 }, scene);
ground.material = groundMat;
const car = MeshBuilder.CreateBox('player', { width: 1.8, height: 1.5, depth: 4.2 }, scene);
car.material = carMat;
car.position.y = 0.85;
type Point = { lat: number; lon: number };
type Way = { type: string; tags?: Record<string, string>; geometry?: Point[] };
let world: Mesh[] = [];
let ready = false;
const keys = new Set<string>();
let speed = 0;
const controls = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
window.addEventListener('keydown', (e) => {
  if (controls.includes(e.key.toLowerCase()) && document.activeElement === canvas) {
    e.preventDefault();
    keys.add(e.key.toLowerCase());
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());
canvas.addEventListener('blur', () => keys.clear());
async function loadMap(data: { elements: Way[] }) {
  try {
    const ways = data.elements.filter(
      (w) => w.type === 'way' && w.geometry && w.geometry.length > 1,
    );
    const roads = ways.filter(
      (w) =>
        w.tags?.highway &&
        [
          'primary',
          'secondary',
          'tertiary',
          'residential',
          'unclassified',
          'service',
          'living_street',
          'primary_link',
          'secondary_link',
          'tertiary_link',
          'trunk',
          'trunk_link',
        ].includes(w.tags.highway),
    );
    if (!roads.length) throw Error('Nenhuma via navegável encontrada.');
    const origin = roads[0].geometry![0];
    const project = (p: Point) =>
      new Vector3(
        (p.lon - origin.lon) * 111320 * Math.cos((origin.lat * Math.PI) / 180),
        0,
        (p.lat - origin.lat) * 111320,
      );
    world.forEach((m) => m.dispose());
    world = [];
    ready = false;
    let count = 0;
    for (const w of roads) {
      const points = w.geometry!.map(project);
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i],
          d = b.subtract(a);
        if (d.length() < 0.01) continue;
        const width = Math.max(3, Math.min(18, (Number(w.tags?.lanes) || 2) * 3.2));
        const m = MeshBuilder.CreateBox(
          'road',
          { width, height: 0.1, depth: d.length() + 0.15 },
          scene,
        );
        m.position = a.add(b).scale(0.5);
        m.position.y = 0.06;
        m.rotation.y = Math.atan2(d.x, d.z);
        m.material = roadMat;
        world.push(m);
      }
    }
    for (const w of ways) {
      if (!w.tags?.building) continue;
      const ps = w.geometry!.map(project);
      const xs = ps.map((p) => p.x),
        zs = ps.map((p) => p.z);
      const minX = Math.min(...xs),
        maxX = Math.max(...xs),
        minZ = Math.min(...zs),
        maxZ = Math.max(...zs);
      const h = Math.max(2, Math.min(100, parseFloat(w.tags.height) || 4));
      if (maxX - minX < 0.3 || maxZ - minZ < 0.3) continue;
      const m = MeshBuilder.CreateBox(
        'building',
        { width: maxX - minX, height: h, depth: maxZ - minZ },
        scene,
      );
      m.position.set((minX + maxX) / 2, h / 2, (minZ + maxZ) / 2);
      m.material = roofMat;
      world.push(m);
      count++;
    }
    const preferred = roads.find((w) => w.tags?.name === 'Rua Salvador Gianetti') ?? roads[0];
    const start = preferred.geometry!.map(project);
    const a = start[0],
      b = start[1];
    car.position.copyFrom(a.add(b).scale(0.5));
    car.position.y = 0.85;
    car.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    speed = 0;
    ready = true;
    canvas.focus();
    status.textContent =
      roads.length + ' vias · ' + count + ' volumes aproximados · protótipo sem colisões';
  } catch (err) {
    status.textContent = 'Erro: ' + String(err);
  }
}
document.querySelector<HTMLInputElement>('#map')!.addEventListener('change', async (e) => {
  try {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) await loadMap(JSON.parse(await file.text()));
  } catch (err) {
    status.textContent = 'JSON inválido: ' + String(err);
  }
});
async function boot() {
  try {
    status.textContent = 'Carregando mapa publicado…';
    const r = await fetch('/maps/guaianases.json');
    if (!r.ok || !r.headers.get('content-type')?.includes('json'))
      throw Error('Mapa ainda não publicado');
    await loadMap(await r.json());
  } catch {
    status.textContent = 'Mapa ainda não publicado. Importe o JSON manualmente.';
  }
}
void boot();
const pressed = (...k: string[]) => k.some((x) => keys.has(x));
engine.runRenderLoop(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
  if (ready) {
    const throttle = Number(pressed('w', 'arrowup')) - Number(pressed('s', 'arrowdown'));
    speed = Math.max(-8, Math.min(20, (speed + throttle * 9 * dt) * Math.exp(-dt * 0.7)));
    const turn = Number(pressed('d', 'arrowright')) - Number(pressed('a', 'arrowleft'));
    car.rotation.y += turn * 1.6 * dt * Math.sign(speed) * Math.min(1, Math.abs(speed));
    car.position.x += Math.sin(car.rotation.y) * speed * dt;
    car.position.z += Math.cos(car.rotation.y) * speed * dt;
  }
  camera.target.copyFrom(car.position);
  scene.render();
});
window.addEventListener('resize', () => engine.resize());
