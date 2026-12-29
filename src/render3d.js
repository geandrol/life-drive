// Modo 3D (beta). Mesmo mundo e mesma lógica do jogo 2D: o 2D continua calculando trânsito,
// colisões e física no plano; aqui só se desenha em 3D com Three.js. Coordenadas: x do jogo →
// X, y do jogo → Z, altura → Y. Carregado sob demanda (import dinâmico) para não pesar no 2D.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  CAR_MODELS_3D,
  carHeight3d,
  carModel3d,
  dashes,
  height3d,
  openRing,
  ribbon,
  roofColor,
  seedOf,
  signedArea,
  wallColor,
} from './world3d-shapes.js';

const BASE = '/models3d/';
const TILE = 250;
const tmpColor = new THREE.Color();

/** Linha subdividida em trechos de no máximo `max` metros (para acompanhar o relevo). */
function densify(p, max = 8) {
  const out = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1],
      b = p[i],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / max));
    for (let k = 1; k <= n; k++)
      out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

/** Acumulador de triângulos com cor por vértice, um por bloco do mapa e material. */
class Batch {
  constructor() {
    this.pos = [];
    this.col = [];
    this.uv = [];
  }
  tri(a, b, c, color, uva = null, uvb = null, uvc = null) {
    this.pos.push(...a, ...b, ...c);
    tmpColor.set(color);
    for (let i = 0; i < 3; i++) this.col.push(tmpColor.r, tmpColor.g, tmpColor.b);
    this.uv.push(...(uva || [0, 0]), ...(uvb || [0, 0]), ...(uvc || [0, 0]));
  }
  quad(a, b, c, d, color, uv = null) {
    this.tri(a, b, c, color, uv?.[0], uv?.[1], uv?.[2]);
    this.tri(a, c, d, color, uv?.[0], uv?.[2], uv?.[3]);
  }
  mesh(material) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return new THREE.Mesh(g, material);
  }
}

/** Textura das fachadas: parede branca com janelas, repetida a cada 3 m × 1 andar. */
function facadeTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#5d6a72';
  g.fillRect(18, 16, 28, 22);
  g.fillStyle = '#87959c';
  g.fillRect(20, 18, 11, 18);
  g.fillStyle = '#d9d9d9';
  g.fillRect(16, 38, 32, 3);
  g.fillStyle = '#e8e8e8';
  g.fillRect(0, 60, 64, 4);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Estica o modelo para o tamanho real (comprimento em Z, largura em X) com as rodas no chão. */
function fit(o, L, W, H) {
  const box = new THREE.Box3().setFromObject(o);
  const sx = W / Math.max(0.01, box.max.x - box.min.x),
    sy = H / Math.max(0.01, box.max.y - box.min.y),
    sz = L / Math.max(0.01, box.max.z - box.min.z);
  o.scale.set(sx, sy, sz);
  o.position.set(
    -((box.max.x + box.min.x) / 2) * sx,
    -box.min.y * sy,
    -((box.max.z + box.min.z) / 2) * sz,
  );
}

/** Desenho simples para o que ainda não tem modelo (motos, bicicletas, ônibus). */
function boxVehicle(L, W, H, color, windows = false) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(W, H, L),
    new THREE.MeshLambertMaterial({ color }),
  );
  body.position.y = H / 2 + 0.25;
  body.castShadow = true;
  g.add(body);
  if (windows) {
    const glass = new THREE.MeshLambertMaterial({ color: '#2b3a44' });
    const band = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, H * 0.32, L * 0.92), glass);
    band.position.set(0, H * 0.7 + 0.25, -L * 0.02);
    g.add(band);
    const front = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, H * 0.45, 0.06), glass);
    front.position.set(0, H * 0.62 + 0.25, L / 2 + 0.01);
    g.add(front);
  }
  return g;
}

export class World3D {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.5, 1600);
    this.hemi = new THREE.HemisphereLight('#dfeaff', '#5b6b4b', 1.4);
    this.sun = new THREE.DirectionalLight('#fff3dc', 2.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -90;
    sc.right = sc.top = 90;
    sc.near = 1;
    sc.far = 500;
    this.sun.shadow.camera.layers.enableAll();
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.4;
    this.hemi.layers.enableAll();
    this.sun.layers.enableAll();
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.scene.fog = new THREE.Fog('#c9d8e6', 260, 780);
    this.scene.background = new THREE.Color('#c9d8e6');
    this.loader = new GLTFLoader();
    this.models = new Map();
    this.carPaint = new Map();
    this.live = new Map(); // veículo/pessoa do jogo → objeto 3D
    this.seen = new Set();
    this.camYaw = null;
    this.camPos = new THREE.Vector3();
    this.camTarget = new THREE.Vector3();
    this.clock = performance.now();
    this.mixers = new Set();
    this.deck = new Map(); // pontos do tabuleiro dos viadutos, para a altura dos veículos
    this.ghost = new THREE.MeshBasicMaterial({
      color: '#ffe7a0',
      transparent: true,
      opacity: 0.5,
      depthFunc: THREE.GreaterDepth,
      depthWrite: false,
    });
  }

  /** Carrega um GLB uma vez só. */
  async model(path) {
    if (!this.models.has(path)) {
      const p = this.loader.loadAsync(BASE + path);
      p.then((v) => (p.__value = v));
      this.models.set(path, p);
    }
    return this.models.get(path);
  }

  /**
   * Monta o mundo estático. `w` traz os objetos do mapa e funções do jogo.
   * @param {any} w
   * @param {(n: number, label: string) => Promise<void>} progress
   */
  async build(w, progress = async () => {}) {
    this.ground = w.ground;
    this.layerHeight = w.layerHeight;
    const materials = {
      flat: new THREE.MeshLambertMaterial({ vertexColors: true }),
      road: new THREE.MeshLambertMaterial({
        vertexColors: true,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
      mark: new THREE.MeshLambertMaterial({
        vertexColors: true,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
      wall: new THREE.MeshLambertMaterial({ vertexColors: true, map: facadeTexture() }),
      water: new THREE.MeshLambertMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    };
    this.materials = materials;
    const tiles = new Map();
    const batch = (x, y, kind) => {
      const k = Math.floor(x / TILE) + ',' + Math.floor(y / TILE) + ':' + kind;
      if (!tiles.has(k)) tiles.set(k, new Batch());
      return tiles.get(k);
    };
    const G = (x, y) => this.ground(x, y);
    const V = (x, y, h) => [x, h, y];

    // Chão: grade do relevo com cor de grama.
    await progress(5, 'Modo 3D: relevo');
    this.scene.add(this.terrainMesh(w));

    // Pisos: praças, pátios, rios.
    await progress(15, 'Modo 3D: praças e rios');
    for (const o of w.greens) this.fillPolygon(batch, o.p, 0.06, '#5f8a4c', 'flat');
    for (const o of w.lots) this.fillPolygon(batch, o.p, 0.05, '#a3a196', 'flat');
    for (const o of w.waters) {
      if (o.area) this.fillPolygon(batch, o.p, 0.04, '#3f7fa6', 'water');
      else this.strip(batch, densify(o.p), o.w / 2, (x, y) => G(x, y) + 0.04, '#3f7fa6', 'water');
    }

    for (const p of w.platforms || []) this.fillPolygon(batch, p, 0.95, '#b9b4a8', 'flat');
    // Ruas: calçada (mais larga, por baixo), asfalto e faixa central.
    await progress(30, 'Modo 3D: ruas e calçadas');
    for (const o of w.roads) {
      if (o.l < 0) continue;
      const p = densify(o.p, 6),
        z = this.roadHeights(o, p);
      const zAt = (i) => z[Math.min(z.length - 1, i)];
      const style = w.roadStyle(o);
      if (style.sidewalk) this.strip(batch, p, o.w / 2 + 2, zAt, '#b7b1a5', 'road', 0.05);
      const color =
        style.surface === 'earth'
          ? '#9b7d5b'
          : style.surface === 'cement' || style.surface === 'pavers'
            ? '#a6a49c'
            : style.main
              ? '#4b4e52'
              : '#57595c';
      this.strip(batch, p, o.w / 2, zAt, color, 'road', 0.09, o.l > 0 ? 1.1 : 0);
      if (o.w >= 6 && style.surface === 'asphalt' && o.t.oneway !== 'yes') {
        const zLine = (x, y) => this.surfaceHeight(o, x, y, p, z) + 0.12;
        for (const [a, b] of dashes(p, 3, 4)) {
          const { left, right } = ribbon([a, b], 0.08);
          if (left.length < 2) continue;
          batch(a[0], a[1], 'mark').quad(
            V(left[0][0], left[0][1], zLine(...a)),
            V(left[1][0], left[1][1], zLine(...b)),
            V(right[1][0], right[1][1], zLine(...b)),
            V(right[0][0], right[0][1], zLine(...a)),
            '#e7c24a',
          );
        }
      }
    }
    // Trilhos: lastro e dois trilhos.
    for (const o of w.rails) {
      if (o.l < 0 || !['rail', 'light_rail', 'subway', 'narrow_gauge'].includes(o.t.railway))
        continue;
      const p = densify(o.p, 6),
        z = this.roadHeights(o, p),
        zAt = (i) => z[Math.min(z.length - 1, i)];
      this.strip(batch, p, 1.7, zAt, '#7b746a', 'road', 0.08, o.l > 0 ? 1.1 : 0);
      for (const off of [-0.72, 0.72]) {
        const side = ribbon(p, Math.abs(off))[off < 0 ? 'left' : 'right'];
        this.strip(batch, side, 0.06, zAt, '#3b3d40', 'mark', 0.2);
      }
    }

    // Construções: paredes com janelas e laje/telhado.
    await progress(50, 'Modo 3D: construções');
    let n = 0;
    for (const o of w.buildings) {
      if (o.invadesRoad || o.p.length < 4) continue;
      this.building(batch, o);
      if (++n % 800 === 0)
        await progress(50 + Math.round((n / w.buildings.length) * 30), 'Modo 3D: construções');
    }
    for (const [k, b] of tiles) {
      const kind = k.split(':')[1];
      const mesh = b.mesh(materials[kind]);
      if (!mesh) continue;
      mesh.receiveShadow = true;
      mesh.castShadow = kind === 'wall';
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      this.scene.add(mesh);
    }

    // Árvores e mobiliário com os modelos da Kenney (instanciados).
    await progress(85, 'Modo 3D: árvores e postes');
    await this.props(w);
    await progress(92, 'Modo 3D: veículos');
    await Promise.all([
      ...CAR_MODELS_3D.map((m) => this.model('cars/' + m + '.glb')),
      ...['a', 'b', 'c'].map((s) => this.model('train/train-electric-city-' + s + '.glb')),
      this.loadCharacters(),
    ]);
    await progress(100, 'Modo 3D pronto');
  }

  terrainMesh(w) {
    const t = w.terrain;
    const [x0, y0, x1, y1] = w.bounds;
    const step = 10,
      nx = Math.max(2, Math.ceil((x1 - x0) / step) + 1),
      ny = Math.max(2, Math.ceil((y1 - y0) / step) + 1);
    const pos = [],
      colors = [],
      index = [];
    const base = new THREE.Color('#738a5c'),
      dry = new THREE.Color('#8c9365');
    for (let iy = 0; iy < ny; iy++)
      for (let ix = 0; ix < nx; ix++) {
        const X = x0 + ix * step,
          Y = y0 + iy * step;
        pos.push(X, t ? this.ground(X, Y) - 0.2 : -0.2, Y);
        tmpColor.copy(base).lerp(dry, (seedOf(ix * 7919 + iy) % 100) / 300);
        colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
        if (ix && iy) {
          const k = iy * nx + ix;
          // y do jogo vira Z: este sentido deixa a face virada para cima
          index.push(k - nx - 1, k - 1, k - nx, k - nx, k - 1, k);
        }
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.receiveShadow = true;
    return m;
  }

  /** Altura de cada ponto da via: chão, ou rampa reta entre as cabeceiras nas pontes. */
  roadHeights(o, p) {
    const z = p.map(([x, y]) => this.ground(x, y));
    if (o.l > 0 && p.length > 1) {
      const lift = this.layerHeight(o.l);
      let total = 0;
      const acc = [0];
      for (let i = 1; i < p.length; i++)
        acc.push((total += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])));
      const za = z[0],
        zb = z.at(-1);
      for (let i = 0; i < p.length; i++) {
        const f = total ? acc[i] / total : 0;
        // sobe até a altura do viaduto e desce de novo nas pontas (rampa de 25 m)
        const ramp = Math.min(1, acc[i] / 25, (total - acc[i]) / 25);
        z[i] = Math.max(za + (zb - za) * f + lift * (o.t.bridge ? 1 : ramp), z[i] + 0.02);
      }
      o.z3d = { p, z };
      for (let i = 0; i < p.length; i++) {
        const k = Math.floor(p[i][0] / 10) + ',' + Math.floor(p[i][1] / 10);
        if (!this.deck.has(k)) this.deck.set(k, []);
        this.deck.get(k).push({ x: p[i][0], y: p[i][1], z: z[i], l: o.l });
      }
    }
    return z;
  }
  surfaceHeight(o, x, y, p, z) {
    let best = 0,
      d = Infinity;
    for (let i = 0; i < p.length; i++) {
      const e = (p[i][0] - x) ** 2 + (p[i][1] - y) ** 2;
      if (e < d) {
        d = e;
        best = i;
      }
    }
    return z[best];
  }

  /** Faixa ao longo da linha `p` com altura por ponto (função de índice ou de x,y). */
  strip(batch, p, half, zAt, color, kind, lift = 0, skirt = 0) {
    if (p.length < 2) return;
    const h = (i) =>
      (typeof zAt === 'function' && zAt.length >= 2 ? zAt(p[i][0], p[i][1]) : zAt(i)) + lift;
    // um retângulo por trecho (sem emenda em ângulo, que espeta nas curvas fechadas) e um
    // disco em cada dobra e nas pontas: curvas e cruzamentos ficam arredondados e sem buracos
    for (let i = 1; i < p.length; i++) {
      const dx = p[i][0] - p[i - 1][0],
        dy = p[i][1] - p[i - 1][1],
        len = Math.hypot(dx, dy);
      if (len < 0.01) continue;
      const nx = (-dy / len) * half,
        ny = (dx / len) * half;
      const b = batch(p[i][0], p[i][1], kind);
      const a0 = [p[i - 1][0] + nx, h(i - 1), p[i - 1][1] + ny],
        a1 = [p[i][0] + nx, h(i), p[i][1] + ny],
        b1 = [p[i][0] - nx, h(i), p[i][1] - ny],
        b0 = [p[i - 1][0] - nx, h(i - 1), p[i - 1][1] - ny];
      b.quad(a0, a1, b1, b0, color);
      if (skirt) {
        // laterais do viaduto (mureta e espessura do tabuleiro)
        const dn = (v, k) => [v[0], v[1] - k, v[2]];
        const w = batch(p[i][0], p[i][1], 'flat');
        w.quad(
          dn(a0, skirt),
          dn(a1, skirt),
          [a1[0], a1[1] + 0.9, a1[2]],
          [a0[0], a0[1] + 0.9, a0[2]],
          '#b9b6ad',
        );
        w.quad(
          [b0[0], b0[1] + 0.9, b0[2]],
          [b1[0], b1[1] + 0.9, b1[2]],
          dn(b1, skirt),
          dn(b0, skirt),
          '#b9b6ad',
        );
        w.quad(dn(b0, skirt), dn(b1, skirt), dn(a1, skirt), dn(a0, skirt), '#8f8c84');
      }
    }
    for (let i = 0; i < p.length; i++) {
      if (i > 0 && i < p.length - 1) {
        const ax = p[i][0] - p[i - 1][0],
          ay = p[i][1] - p[i - 1][1],
          bx = p[i + 1][0] - p[i][0],
          by = p[i + 1][1] - p[i][1];
        const cross = Math.abs(ax * by - ay * bx) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1);
        if (cross < 0.05) continue; // trecho reto: sem disco
      }
      this.disc(batch(p[i][0], p[i][1], kind), p[i][0], p[i][1], half, h(i), color);
    }
  }
  disc(b, x, y, r, z, color, n = 12) {
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2,
        a1 = ((k + 1) / n) * Math.PI * 2;
      b.tri(
        [x, z, y],
        [x + Math.cos(a1) * r, z, y + Math.sin(a1) * r],
        [x + Math.cos(a0) * r, z, y + Math.sin(a0) * r],
        color,
      );
    }
  }

  fillPolygon(batch, poly, lift, color, kind) {
    const ring = openRing(poly);
    if (ring.length < 3) return;
    const pts = ring.map(([x, y]) => new THREE.Vector2(x, y));
    let tris;
    try {
      tris = THREE.ShapeUtils.triangulateShape(pts, []);
    } catch {
      return;
    }
    const cx = ring[0][0],
      cy = ring[0][1];
    const b = batch(cx, cy, kind);
    for (const [i, j, k] of tris) {
      const v = (n) => [ring[n][0], this.ground(ring[n][0], ring[n][1]) + lift, ring[n][1]];
      // sentido para a face ficar virada para cima (y do jogo vira Z)
      b.tri(v(i), v(k), v(j), color);
    }
  }

  building(batch, o) {
    let ring = openRing(o.p);
    if (ring.length < 3) return;
    if (signedArea(ring) < 0) ring = ring.slice().reverse();
    const seed = seedOf(o.id || ring[0][0] * 31 + ring[0][1]);
    const gs = ring.map(([x, y]) => this.ground(x, y));
    const base = Math.min(...gs) - 0.3;
    let top = Math.max(...gs) + height3d(o.t, seed);
    const wall = wallColor(o.t, seed),
      roof = roofColor(o.roof, seed >>> 3);
    const b = batch(ring[0][0], ring[0][1], 'wall');
    const canopy = o.canopy;
    // estação: saguão/passarela por cima dos trilhos, o trem passa por baixo
    if (o.station) {
      top = Math.max(...gs) + 10.5;
    }
    const bottom = canopy ? top - 0.5 : o.station ? top - 4.5 : base;
    let u = 0;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i],
        q = ring[(i + 1) % ring.length],
        len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      // y do jogo para baixo: com o contorno anti-horário em x/y, a face fica para fora assim
      const u0 = u / 3,
        u1 = (u + len) / 3,
        v0 = canopy ? 0.95 : (bottom - base - 0.3) / 2.9,
        v1 = canopy ? 1 : (top - base - 0.3) / 2.9;
      b.quad(
        [p[0], bottom, p[1]],
        [p[0], top, p[1]],
        [q[0], top, q[1]],
        [q[0], bottom, q[1]],
        wall,
        [
          [u0, v0],
          [u0, v1],
          [u1, v1],
          [u1, v0],
        ],
      );
      u += len;
    }
    const pts = ring.map(([x, y]) => new THREE.Vector2(x, y));
    let tris;
    try {
      tris = THREE.ShapeUtils.triangulateShape(pts, []);
    } catch {
      return;
    }
    const roofUv = [0.5, 0.97];
    const r = batch(ring[0][0], ring[0][1], 'wall');
    for (const [i, j, k] of tris)
      r.tri(
        [ring[i][0], top, ring[i][1]],
        [ring[k][0], top, ring[k][1]],
        [ring[j][0], top, ring[j][1]],
        roof,
        roofUv,
        roofUv,
        roofUv,
      );
    // colunas do posto/cobertura
    if (canopy || o.station)
      for (let i = 0; i < ring.length; i += Math.max(1, Math.floor(ring.length / 4))) {
        const [x, y] = ring[i];
        const g = this.ground(x, y);
        b.quad([x - 0.2, g, y], [x - 0.2, top, y], [x + 0.2, top, y], [x + 0.2, g, y], '#d8d8d2', [
          roofUv,
          roofUv,
          roofUv,
          roofUv,
        ]);
      }
  }

  /** Une as partes de um GLB numa geometria só (para instanciar). */
  merged(gltf, scale = 1) {
    const geos = [];
    let material = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((m) => {
      if (!m.isMesh) return;
      const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
      for (const k of Object.keys(g.attributes))
        if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      geos.push(g);
      material ||= m.material;
    });
    const g = mergeGeometries(geos, false);
    g.scale(scale, scale, scale);
    return { geometry: g, material };
  }

  /** Várias cópias do modelo, com `height` metros de altura. */
  instanced(model, items, height) {
    if (!items.length) return;
    const { geometry, material } = this.merged(model);
    geometry.computeBoundingBox();
    const bb = geometry.boundingBox;
    geometry.translate(0, -bb.min.y, 0);
    const k = height / Math.max(0.01, bb.max.y - bb.min.y);
    geometry.scale(k, k, k);
    const mesh = new THREE.InstancedMesh(geometry, material, items.length);
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      s = new THREE.Vector3();
    items.forEach((it, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.rot || 0);
      s.setScalar(it.s || 1);
      m.compose(new THREE.Vector3(it.x, this.ground(it.x, it.y), it.y), q, s);
      mesh.setMatrixAt(i, m);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    this.scene.add(mesh);
  }

  async props(w) {
    const [treeL, treeS, lamp, pole, light, sign] = await Promise.all([
      this.model('trees/tree-large.glb'),
      this.model('trees/tree-small.glb'),
      this.model('props/light-curved.glb'),
      this.model('props/electricity-pole.glb'),
      this.model('props/traffic-light.glb'),
      this.model('props/road-sign-street.glb'),
    ]);
    const big = [],
      small = [];
    for (const p of w.plants) {
      if (p.type === 'shrub') continue;
      const it = {
        x: p.x,
        y: p.y,
        rot: (p.seed % 628) / 100,
        s: Math.max(0.75, Math.min(1.4, (p.r || 2.5) / 2.5)),
      };
      (p.seed % 3 ? big : small).push(it);
    }
    // os modelos da Kenney têm 1 unidade ≈ 1 m de largura no chão; árvores ficam com ~5–6 m
    this.instanced(treeL, big, 7);
    this.instanced(treeS, small, 5);
    const lamps = [],
      poles = [],
      signs = [];
    for (const p of w.props) {
      // braço do poste virado para a rua
      const it = { x: p.x, y: p.y, rot: -(p.a || 0) + (p.side > 0 ? Math.PI : 0) };
      if (p.type === 'lamp') lamps.push(it);
      else if (p.type === 'utility') poles.push(it);
      else if (p.type === 'sign') signs.push(it);
    }
    this.instanced(lamp, lamps, 6.5);
    this.instanced(pole, poles, 8.5);
    this.instanced(sign, signs, 2.8);
    this.instanced(
      light,
      w.heads
        .filter((h) => !h.ped && h.l === 0)
        .map((h) => {
          // poste na calçada à direita de quem chega (mão de direção brasileira)
          const off = (h.w || 7) / 2 + 0.8;
          return {
            x: h.p[0] - Math.sin(h.angle) * off,
            y: h.p[1] + Math.cos(h.angle) * off,
            rot: -Math.PI / 2 - h.angle,
          };
        }),
      4.8,
    );
  }

  async loadCharacters() {
    const [male, female, ...anims] = await Promise.all([
      this.model('chars/character-medium.glb'),
      this.model('chars/character-feminine.glb'),
      this.model('chars/anim-idle.glb'),
      this.model('chars/anim-walk.glb'),
      this.model('chars/anim-run.glb'),
    ]);
    const pick = (g) => g.animations.find((a) => !/pose/i.test(a.name)) || g.animations[0];
    this.clips = { idle: pick(anims[0]), walk: pick(anims[1]), run: pick(anims[2]) };
    const tex = new THREE.TextureLoader();
    const load = (n) => {
      const t = tex.load(BASE + 'chars/' + n + '.png');
      t.flipY = false;
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    this.skins = ['skater-masculine', 'skater-feminine', 'criminal-masculine'].map(load);
    this.bodies = { male, female };
  }

  /** Personagem animado; `female` escolhe o corpo, `skin` a roupa. */
  character(female, skin) {
    const src = female ? this.bodies.female : this.bodies.male;
    const o = cloneSkinned(src.scene);
    const box = new THREE.Box3().setFromObject(o);
    const s = 1.72 / Math.max(0.01, box.max.y - box.min.y);
    o.scale.setScalar(s);
    const mat = new THREE.MeshLambertMaterial({ map: this.skins[skin % this.skins.length] });
    o.traverse((m) => {
      if (m.isMesh) {
        m.material = mat;
        m.castShadow = true;
        m.frustumCulled = false;
      }
    });
    const mixer = new THREE.AnimationMixer(o);
    const actions = Object.fromEntries(
      Object.entries(this.clips).map(([k, c]) => [k, mixer.clipAction(c)]),
    );
    actions.idle.play();
    const g = new THREE.Group();
    g.add(o);
    g.userData = { mixer, actions, state: 'idle' };
    this.mixers.add(mixer);
    return g;
  }
  setAnim(g, state) {
    const u = g.userData;
    if (u.state === state) return;
    u.actions[u.state].fadeOut(0.2);
    u.actions[state].reset().fadeIn(0.2).play();
    u.state = state;
  }

  /** Material do Car Kit com a pintura trocada para `color`. */
  paint(path, gltf, color) {
    const key = path + color;
    if (this.carPaint.has(key)) return this.carPaint.get(key);
    let body = null;
    gltf.scene.traverse((m) => {
      if (m.isMesh && /body/.test(m.name + (m.parent?.name || ''))) body ||= m;
    });
    const src = body?.material?.map?.image;
    let mat = body?.material;
    if (src && color) {
      // célula da paleta mais usada pela carroceria = cor da pintura
      if (!gltf.userData.cell) {
        // célula da paleta com mais área na carroceria, sem contar os cinzas de para-choque,
        // caixa de roda e chassi = cor da pintura
        const geo = body.geometry,
          uv = geo.attributes.uv,
          pos = geo.attributes.position,
          idx = geo.index,
          area = new Map(),
          A = new THREE.Vector3(),
          B = new THREE.Vector3(),
          C = new THREE.Vector3();
        const n = idx ? idx.count : pos.count;
        for (let t = 0; t < n; t += 3) {
          const i = idx ? idx.getX(t) : t,
            j = idx ? idx.getX(t + 1) : t + 1,
            k = idx ? idx.getX(t + 2) : t + 2;
          const cx = Math.floor(uv.getX(i) * 8),
            cy = Math.floor(uv.getY(i) * 4);
          if (cy === 2 && cx >= 2 && cx <= 5) continue;
          A.fromBufferAttribute(pos, i);
          B.fromBufferAttribute(pos, j).sub(A);
          C.fromBufferAttribute(pos, k).sub(A);
          const key = cx + ',' + cy;
          area.set(key, (area.get(key) || 0) + B.cross(C).length());
        }
        gltf.userData.cell = [...area]
          .sort((a, b) => b[1] - a[1])[0][0]
          .split(',')
          .map(Number);
      }
      const [cx, cy] = gltf.userData.cell;
      const c = document.createElement('canvas');
      c.width = src.width;
      c.height = src.height;
      const g = c.getContext('2d');
      g.drawImage(src, 0, 0);
      const w = c.width / 8,
        h = c.height / 4;
      const img = g.getImageData(cx * w, cy * h, w, h);
      const target = new THREE.Color(color);
      let sum = 0;
      for (let i = 0; i < img.data.length; i += 4)
        sum += img.data[i] + img.data[i + 1] + img.data[i + 2];
      const avg = sum / (img.data.length / 4) || 1;
      for (let i = 0; i < img.data.length; i += 4) {
        const k = (img.data[i] + img.data[i + 1] + img.data[i + 2]) / avg;
        img.data[i] = Math.min(255, target.r * 255 * k);
        img.data[i + 1] = Math.min(255, target.g * 255 * k);
        img.data[i + 2] = Math.min(255, target.b * 255 * k);
      }
      g.putImageData(img, cx * w, cy * h);
      const t = new THREE.CanvasTexture(c);
      t.flipY = false;
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.NearestFilter;
      mat = body.material.clone();
      mat.map = t;
    }
    this.carPaint.set(key, mat);
    return mat;
  }

  /** Objeto 3D de um veículo do jogo (cria na primeira vez). */
  vehicle(v, model, color, bus = false, length = 4.5, width = 1.8) {
    let o = this.live.get(v);
    if (o && o.userData.kind === (bus ? 'bus' : model) && o.userData.color === color) return o;
    if (o) this.scene.remove(o);
    const file = bus ? null : carModel3d(model);
    if (file) {
      const path = 'cars/' + file + '.glb';
      const gltf = this.models.get(path)?.__value;
      if (gltf) {
        o = gltf.scene.clone(true);
        fit(o, length, width, carHeight3d(model));
        const mat = this.paint(path, gltf, color);
        const wheels = [];
        o.traverse((m) => {
          if (m.isMesh) {
            m.castShadow = true;
            if (/body/.test(m.name + (m.parent?.name || '')) && mat) m.material = mat;
          }
          if (/wheel/.test(m.name)) wheels.push(m);
        });
        const g = new THREE.Group();
        g.add(o);
        o = g;
        o.userData.wheels = wheels;
      }
    }
    if (!o) {
      o = bus
        ? boxVehicle(11.5, 2.55, 2.9, color, true)
        : length < 2.6
          ? boxVehicle(length, Math.min(0.8, width), 0.9, color)
          : boxVehicle(length, width, 1.3, color, true);
      o.userData.wheels = [];
    }
    o.userData.kind = bus ? 'bus' : model;
    o.userData.color = color;
    this.scene.add(o);
    this.live.set(v, o);
    return o;
  }

  place(o, x, y, angle, z) {
    o.position.set(x, z, y);
    o.rotation.y = Math.PI / 2 - angle;
    this.seen.add(o);
  }

  /** Altura de um veículo do jogo: chão ou tabuleiro do viaduto. */
  heightAt(x, y, l = 0) {
    const g = this.ground(x, y);
    if (!l || l < 0) return g + 0.09;
    // em cima do viaduto: altura do tabuleiro mais perto (a mesma usada para desenhá-lo)
    let best = null,
      d = 15 * 15;
    const cx = Math.floor(x / 10),
      cy = Math.floor(y / 10);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const q of this.deck.get(cx + i + ',' + (cy + j)) || []) {
          const e = (q.x - x) ** 2 + (q.y - y) ** 2;
          if (q.l === l && e < d) {
            d = e;
            best = q;
          }
        }
    return best ? best.z + 0.09 : g + 0.09;
  }

  /**
   * Desenha um quadro.
   * @param {any} s estado do jogo
   */
  frame(s) {
    const now = performance.now(),
      dt = Math.min(0.1, (now - this.clock) / 1000);
    this.clock = now;
    const W = this.canvas.clientWidth,
      H = this.canvas.clientHeight,
      dpr = Math.min(devicePixelRatio, s.dpr || 1.5);
    if (this.canvas.width !== Math.round(W * dpr) || this.canvas.height !== Math.round(H * dpr)) {
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(W, H, false);
    }
    this.camera.aspect = W / Math.max(1, H);
    this.camera.updateProjectionMatrix();

    // luz do dia/noite
    const sky = s.sky;
    const day = sky.day;
    this.sun.intensity = 0.15 + 2.3 * day;
    this.hemi.intensity = 0.35 + 1.1 * day;
    tmpColor.set('#0e1626').lerp(new THREE.Color(sky.warm > 0.3 ? '#f0c39a' : '#c9d8e6'), day);
    this.scene.background.copy(tmpColor);
    this.scene.fog.color.copy(tmpColor);
    this.sun.color.set(sky.warm > 0.3 ? '#ffd2a1' : '#fff3dc');
    this.shadowsOn = s.shadows !== false;
    this.renderer.shadowMap.enabled = this.shadowsOn;

    this.seen.clear();
    const px = s.x,
      py = s.y,
      pz = this.heightAt(px, py, s.playerLevel);
    const near = (o, r = 260) => Math.abs(o.x - px) < r && Math.abs(o.y - py) < r;

    // trânsito, ônibus, carros largados
    for (const t of s.traffic) {
      if (!near(t)) continue;
      const [len, wid] = t.bus ? [11.5, 2.55] : s.size(t.model);
      const o = this.vehicle(t, t.model, t.bus ? s.busColor(t) : t.color, !!t.bus, len, wid);
      this.place(o, t.x, t.y, t.r.angle + (t.yaw || 0), this.heightAt(t.x, t.y, t.l));
      this.spin(o, t.speed || 0, dt);
    }
    for (const t of s.buses) {
      if (!near(t)) continue;
      const o = this.vehicle(t, 'bus', s.busColor(t), true, 11.5);
      this.place(o, t.x, t.y, t.r.angle, this.heightAt(t.x, t.y, t.l));
    }
    for (const t of s.parked) {
      if (!near(t)) continue;
      const o = this.vehicle(t.key, t.model, t.color, false, ...s.size(t.model).slice(0, 2));
      this.place(o, t.x, t.y, t.a, this.heightAt(t.x, t.y, t.l));
    }
    // veículo do jogador
    if (s.mode === 'drive') {
      const o = this.vehicle(
        'player',
        s.pv.model,
        s.pv.color,
        false,
        ...s.size(s.pv.model).slice(0, 2),
      );
      this.place(o, px, py, s.a, pz);
      this.xray(o);
      this.spin(o, s.v, dt);
    }
    // trens: 3 carros de 21 m
    for (const t of s.trains)
      for (let i = -1; i <= 1; i++) {
        const p = s.railPosition(t.route, t.d + i * 21);
        if (!near(p, 320) || p.l < 0) continue;
        const key = t.__k3 || (t.__k3 = [{}, {}, {}]);
        let o = this.live.get(key[i + 1]);
        if (!o) {
          const gltf = this.models.get(
            'train/train-electric-city-' + 'cba'[i + 1] + '.glb',
          )?.__value;
          if (!gltf) continue;
          o = gltf.scene.clone(true);
          // trem da CPTM: 20 m de comprimento, ~3 m de largura, ~4 m de altura
          fit(o, 20.4, 3, 4);
          o.traverse((m) => m.isMesh && (m.castShadow = true));
          const g = new THREE.Group();
          g.add(o);
          o = g;
          this.scene.add(o);
          this.live.set(key[i + 1], o);
        }
        this.place(o, p.x, p.y, p.angle, this.heightAt(p.x, p.y, p.l) + 0.2);
      }
    // pessoas: jogador a pé + pedestres mais próximos
    if (this.bodies) {
      if (s.mode === 'walk') {
        let o = this.live.get('walker');
        if (!o) {
          o = this.character(false, 2);
          this.scene.add(o);
          this.live.set('walker', o);
        }
        this.place(o, px, py, s.a, this.ground(px, py));
        this.xray(o);
        this.setAnim(o, !s.walkMoving ? 'idle' : s.running ? 'run' : 'walk');
      }
      const folks = s.people
        .filter((p) => (p.l || 0) === 0 && near(p, 70))
        .sort((a, b) => (a.x - px) ** 2 + (a.y - py) ** 2 - ((b.x - px) ** 2 + (b.y - py) ** 2))
        .slice(0, 24);
      for (const p of folks) {
        let o = this.live.get(p);
        if (!o) {
          o = this.character(!!p.female, seedOf((p.x * 13) | 0));
          this.scene.add(o);
          this.live.set(p, o);
        }
        const ang = p.path
          ? Math.atan2(p.path.q[1] - p.path.p[1], p.path.q[0] - p.path.p[0]) +
            (p.dir < 0 ? Math.PI : 0)
          : p.a || 0;
        this.place(o, p.x, p.y, ang, this.ground(p.x, p.y));
        this.setAnim(o, p.wait || p.seated || !p.path ? 'idle' : 'walk');
      }
    }
    for (const m of this.mixers) m.update(dt);
    // some quem saiu de perto
    for (const [k, o] of this.live)
      if (!this.seen.has(o)) {
        this.scene.remove(o);
        if (o.userData.mixer) this.mixers.delete(o.userData.mixer);
        this.live.delete(k);
      }

    this.updateCamera(s, px, py, pz, dt, W, H);
    const t = this.camTarget;
    this.sun.position.set(t.x - s.sky.light.dx * 120, t.y + 120, t.z - s.sky.light.dy * 120);
    this.sun.target.position.copy(t);
    // 1) mundo; 2) silhueta do jogador onde um prédio ou viaduto fica na frente; 3) jogador
    this.renderer.render(this.scene, this.camera);
    this.renderer.autoClear = false;
    this.camera.layers.set(1);
    const bg = this.scene.background;
    this.scene.background = null;
    this.scene.overrideMaterial = this.ghost;
    this.renderer.render(this.scene, this.camera);
    this.scene.overrideMaterial = null;
    this.renderer.render(this.scene, this.camera);
    this.scene.background = bg;
    this.camera.layers.set(0);
    this.renderer.autoClear = true;
  }
  xray(o) {
    if (o.userData.xray) return;
    o.userData.xray = true;
    o.traverse((m) => m.isMesh && m.layers.set(1));
  }

  spin(o, speed, dt) {
    for (const w of o.userData.wheels || []) w.rotation.x += (speed * dt) / 0.33;
  }

  updateCamera(s, px, py, pz, dt, W, H) {
    const target = new THREE.Vector3(px, pz + 1, py);
    // zoom do 2D (pixels por metro) → distância da câmera
    const span = H / Math.max(1, s.zoom);
    let pos;
    if (s.camera === 'chase' && s.mode === 'drive') {
      if (this.camYaw == null) this.camYaw = s.a;
      const d = Math.atan2(Math.sin(s.a - this.camYaw), Math.cos(s.a - this.camYaw));
      this.camYaw += d * Math.min(1, dt * 3.5);
      const back = 8 + span * 0.12;
      pos = new THREE.Vector3(
        px - Math.cos(this.camYaw) * back,
        pz + 3.4 + span * 0.05,
        py - Math.sin(this.camYaw) * back,
      );
      target.set(px + Math.cos(this.camYaw) * 6, pz + 1.2, py + Math.sin(this.camYaw) * 6);
    } else {
      this.camYaw = null;
      // norte para cima, como no 2D (os controles a pé continuam iguais)
      const dist = span * 1.05,
        tilt = (52 * Math.PI) / 180;
      pos = new THREE.Vector3(px, pz + dist * Math.sin(tilt), py + dist * Math.cos(tilt));
    }
    const k = Math.min(1, dt * 6);
    if (this.camPos.lengthSq() === 0) {
      this.camPos.copy(pos);
      this.camTarget.copy(target);
    }
    this.camPos.lerp(pos, k);
    this.camTarget.lerp(target, k);
    // não entra no chão
    this.camPos.y = Math.max(this.camPos.y, this.ground(this.camPos.x, this.camPos.z) + 1.5);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
  }

  dispose() {
    this.renderer.dispose();
  }
}
