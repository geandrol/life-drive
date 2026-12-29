import { decodeMap } from './map-format.js';
import {
  fullscreenSupported,
  isFullscreen,
  enterFullscreen,
  toggleFullscreen,
  autoFullscreenPreference,
  saveAutoFullscreen,
  onFullscreenChange,
} from './fullscreen.js';
import { pointIndex, nearby, pixelRatio, adaptiveRatio } from './spatial-index.js';
import {
  selectHouses,
  housingState,
  acquire,
  advanceHousing,
  storeCar,
  retrieveCar,
  money,
  MONTH_SECONDS,
  makeHouse,
} from './housing.js';
import { redSignalClearance } from './signals.js';
import {
  vehicleBox,
  boxesOverlap,
  pointHitsVehicle,
  movingCollision,
  followingGap,
  drawCollisionBox,
} from './vehicle-collision.js';
import { GameAudio } from './game-audio.js';
import {
  weatherState,
  stepWeather,
  WEATHER_NAMES,
  drawWetRoad,
  drawWetReflection,
  paintWeather,
  SEASON_NAMES,
  seasonOfDate,
} from './weather.js';
import {
  gameHour,
  skyAt,
  clockText,
  paintSky,
  lampGlow,
  headlight,
  windowGlow,
} from './day-night.js';
import {
  sunlight,
  drawBuildingShadows,
  drawObjectShadow,
  drawPoleShadow,
  drawAmbientLight,
} from './lighting.js';
import { parkPlants, clearPlant, drawPlant } from './vegetation-art.js';
import { makeStreetProps, drawStreetProp } from './street-props.js';
import { projection as roadProjection } from './roads.js';
import {
  drawRoadBases,
  drawRoadCenter,
  drawRoadDetails,
  drawCrosswalk,
  clearRoadDecoration,
  SIDEWALK_WIDTH,
  roadStyle,
} from './road-art.js';
import { buildingStyle, drawFacades, drawRoofDetails } from './building-art.js';
import { cameraProjection, roofLift, drawBuildingWalls } from './camera-tilt.js';
import { drawDamageMarker, damageMarker } from './damage-marker.js';
import { damageStage, damageLabels } from './vehicle-damage-art.js';
import { buildGPS, findGPS, mapClick, routeDistance, drawGPSRoute, drawRadar } from './gps.js';
import { bindStick, contextAction, bindSecondary, secondaryAction, bindHold } from './gamepad.js';
import {
  createServiceZones,
  zoneAt,
  serviceRoad,
  pumpBlocked,
  drawServiceZones,
} from './service-zones.js';
import {
  vehicleCondition,
  impactDamage,
  scrapeDamage,
  powerFactor,
  repairVehicle,
  impactZone,
} from './damage.js';
import {
  TANK,
  fuelState,
  consumeFuel,
  fillFuel,
  fuelRange,
  nearestFuel,
  canRefuel,
  fuelStatus,
} from './fuel.js';
import { drawMapIcon } from './map-icons.js';
import { alignStops } from './stop-placement.js';
import { fitMap, panMap, zoomMap } from './map-view.js';
import {
  attachInteriors,
  makeWorldRoom,
  worldWalkable,
  drawWorldRoom,
  drawDoor,
} from './world-interiors.js';
import { ridePosition, openStop, rideOptions, exitCandidates } from './player-transit.js';
import {
  chooseModel,
  drawRoadVehicle,
  models,
  isHeavy,
  isTwoWheel,
  modelAllowed,
  vehicleSize,
  vehicleGap,
  busColor,
} from './vehicle-art.js';
import { walkingVector, nearPolygon, nearBox, exitPosition, drawPlayer } from './player.js';
import { surfaceAt, surfaceBump, sidewalkDrag, pedestrianInTheWay } from './curb.js';
import {
  storeStyle,
  frontGeometry,
  drawStorefront,
  drawOutdoorTables,
  drawRoofMark,
  isOpen,
} from './storefront.js';
import { collectStations, exchangePassengers } from './passengers.js';
import { buildRelief, drawShade, drawContours } from './relief.js';
import { inclineLevel, terrainZoom } from './incline.js';
import { loadVehicleSprites } from './vehicle-sprites.js';
import { fleetColor, truckPaint, wantsPolice, POLICE_COLOR } from './fleet.js';
import { makeRider } from './riders.js';
import { updateLaneChange } from './lane-change.js';
import { createJunctions, requestJunction, holdsJunction, releaseJunctions } from './junctions.js';
import { clipToRoads, ringArea } from './clip-buildings.js';
import { isWaterway, isWaterArea, waterWidth, waterAt, drawWater } from './water.js';
import { handling, vehicleName, withArticle } from './handling.js';
import { personLook, drawPerson } from './pedestrians.js';
import {
  collectCalming,
  bumpAhead,
  bumpJolt,
  afterBump,
  bumpSpeed,
  drawBump,
  drawTrafficSign,
} from './traffic-calming.js';
import {
  makeTerrain,
  altitude,
  grade,
  playerSpeed,
  slopeTarget,
  slopeAcceleration,
  walkingSpeed,
} from './terrain.js';
import {
  walkingPaths,
  buildWalkGraph,
  makePeople,
  updateIdlers,
  crowdFactor,
  updatePeople,
  drawPeople,
  pedestrianLimit,
} from './pedestrians.js';
import { prepareBusData, busPosition, stepOfficial, drawStops, drawLine } from './official-bus.js';
import {
  railPosition,
  makeTrains,
  stepTrains,
  drawTrains,
  drawBus,
  busRoad,
  drawTrack,
} from './transit.js';
import { loadLogos } from './logos.js';
import { attachSigns, attachDoorSigns, drawSign, drawTree, signage, insidePoly } from './urban.js';
import {
  directions,
  laneCount,
  roadWidth,
  driveable,
  pickRoad,
  pickRoadAlong,
  matchBusRoad,
  coveredByDeck,
  joinDrawLayer,
  isAccessWay,
  busOnly,
  lanePosition,
  roadJoinPatches,
  laneOffset,
  crossesExit,
} from './roads.js';
import { makeTextures, roofType, collectPlaces, isCanopy } from './art.js';
import { phase, approachGroup, collectSignals } from './signals.js';
import { makeBoundary } from './boundary.js';
import { VehicleRadio } from './vehicle-radio.js';
import { districtLabels, districtLabelOpacity } from './district-labels.js';
const $ = (id) => document.getElementById(id),
  c = $('c'),
  ctx = c.getContext('2d'),
  keys = new Set();
let roadJoins = [],
  arcIndex,
  signalIndex,
  stopIndex,
  joinIndex,
  adaptiveDpr = 1.5,
  perfFrames = 0,
  perfCost = 0,
  perfClock = 0,
  hudClock = 0;
let roads = [],
  buildings = [],
  rails = [],
  greens = [],
  terminals = [],
  waters = [],
  stationHalls = [],
  platforms = [],
  segments = [],
  grid = new Map(),
  tiles = new Map(),
  arcs = [],
  outgoing = new Map(),
  nodeLinks = new Map(),
  nodeRadius = new Map(),
  junctions = createJunctions(),
  traffic = [],
  current,
  spawn,
  ready = false,
  loading = false,
  x = 0,
  y = 0,
  a = 0,
  v = 0,
  zoom = 14,
  last = performance.now(),
  tick = 0,
  layers = [0],
  mini = null;
const audio = new GameAudio();
let audioThrottle = 0;
let terrain = null,
  relief = null,
  playerPitch = 0,
  altRef = null,
  altZoom = 1,
  altClock = 0,
  altLast = [0, 0];
let ride = null,
  requested = false,
  lastRideStop = null,
  ridePanelClock = 0;
let menuOpen = true,
  loadComplete = false;
let room = null,
  houses = [],
  housing = housingState(),
  houseSelected = null;
try {
  housing = housingState(JSON.parse(localStorage.getItem('life-drive:housing:v1') || 'null'));
} catch {}
function saveHousing() {
  try {
    localStorage.setItem('life-drive:housing:v1', JSON.stringify(housing));
  } catch {}
}
let streetProps = [],
  vegetationCache = new Map(),
  plantProtected = [];
let serviceZones = [],
  condition = vehicleCondition(),
  repairing = false,
  lastImpact = -Infinity,
  surface = 'road';
// Veículo que o jogador dirige agora: o carro dele ou um roubado do trânsito. Enquanto
// dirige outro, condição e combustível do carro próprio ficam guardados em ownState.
const OWN_CAR = { model: 'sedan', color: '#e4b92f', owned: true, livery: null, moto: false };
const PLAYER_RIDER = {
  female: false,
  skin: '#c99268',
  hair: '#2a1d16',
  jacket: '#e5b638',
  helmet: '#1d2023',
  longHair: false,
  box: null,
};
let startHold = false,
  clippedBuildings = 0,
  startHouse = null;
let pv = OWN_CAR,
  ownState = null,
  abandoned = [],
  escapees = [];
let fuel = fuelState(),
  refueling = false,
  fuelSaveClock = 0,
  fuelHudClock = 0,
  fuelAlert = null;

let mapView = null,
  drag = null,
  settingsOpen = false,
  stick = { x: 0, y: 0 };
let gpsGraph = null,
  gpsTarget = null,
  gpsRoute = null,
  gpsClock = 0,
  gpsRemaining = null;
let mode = 'drive',
  parked = null,
  walkPhase = 0,
  walkMoving = false;
let people = makePeople(),
  walkPaths = [];
let stations = [],
  boarded = 0,
  alighted = 0;
let trains = [],
  official = { routes: [], stops: [], buses: [], clock: 0 };
let calming = { bumps: [], signs: [] },
  bumpIndex = null,
  trafficSignIndex = null,
  bounce = { t: -1e9, amp: 0, id: null },
  signals = { lights: new Map(), crossings: [] },
  simTime = 0,
  dayTime = 0,
  worldSky = skyAt(8),
  weather = weatherState();
const textures = makeTextures(ctx);
let places = [],
  placeTiles = new Map();
let boundary = null,
  districts = [],
  exits = [],
  notice = '',
  noticeUntil = 0;
const lat = -23.5423,
  lon = -46.4156,
  project = (p) => [
    (p.lon - lon) * 111320 * Math.cos((lat * Math.PI) / 180),
    (lat - p.lat) * 111132,
  ];
const level = (t) =>
  Number(t.layer) || (t.bridge && t.bridge !== 'no' ? 1 : t.tunnel && t.tunnel !== 'no' ? -1 : 0);
const width = roadWidth;
function addIndex(map, o, b, size) {
  for (let i = Math.floor(b[0] / size); i <= Math.floor(b[2] / size); i++)
    for (let j = Math.floor(b[1] / size); j <= Math.floor(b[3] / size); j++) {
      let k = i + ',' + j;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(o);
    }
}
function nearest(X, Y, from, oldX, oldY) {
  const list = grid.get(Math.floor(X / 40) + ',' + Math.floor(Y / 40)) || [];
  return Number.isFinite(oldX) && Number.isFinite(oldY)
    ? pickRoadAlong(X, Y, from, list, oldX, oldY)
    : pickRoad(X, Y, from, list);
}
function streetRoadsAt(X, Y) {
  const list = [];
  for (let i = -1; i <= 1; i++)
    for (let k = -1; k <= 1; k++)
      list.push(...(grid.get(Math.floor(X / 40) + i + ',' + (Math.floor(Y / 40) + k)) || []));
  return list;
}
function rebuildStreetProps() {
  const protectedPoints = [
    ...signals.crossings.map((o) => o.p),
    ...signals.heads.map((o) => o.p),
    ...places.flatMap((o) => (o.interior?.door?.outer ? [o.interior.door.outer] : [])),
    ...official.stops.map((s) => s.p),
  ];
  streetProps = makeStreetProps(
    segments,
    streetRoadsAt,
    (X, Y, r) => {
      if (
        !boundary.inside(X, Y) ||
        protectedPoints.some((p) => Math.hypot(X - p[0], Y - p[1]) < r + 0.65) ||
        serviceZones.some((z) => Math.hypot(X - z.center[0], Y - z.center[1]) < 9 + r)
      )
        return true;
      for (const o of tiles.get(Math.floor(X / 250) + ',' + Math.floor(Y / 250)) || []) {
        if (
          o.kind === 'building' &&
          nearBox(o.box, X, Y, r + 0.3) &&
          nearPolygon(X, Y, o.p, r + 0.3)
        )
          return true;
        if (o.kind === 'rail' && o.l === 0)
          for (let i = 1; i < o.p.length; i++)
            if (roadProjection(X, Y, { p: o.p[i - 1], q: o.p[i] }).distance < r + 2.5) return true;
      }
      return false;
    },
    official.stops,
  );
  plantProtected = protectedPoints;
  vegetationCache.clear();
}
function buildingsNear(X, Y) {
  return (tiles.get(Math.floor(X / 250) + ',' + Math.floor(Y / 250)) || []).some(
    (o) => o.kind === 'building' && nearBox(o.box, X, Y, 0.3) && nearPolygon(X, Y, o.p, 0.3),
  );
}
async function ingest(data) {
  if (!Array.isArray(data.elements)) throw Error('JSON inválido');
  ready = false;
  streetProps = [];
  vegetationCache.clear();
  plantProtected = [];
  roads = [];
  buildings = [];
  rails = [];
  greens = [];
  terminals = [];
  waters = [];
  stationHalls = [];
  platforms = [];
  segments = [];
  grid = new Map();
  tiles = new Map();
  clippedBuildings = 0;
  traffic = [];
  arcs = [];
  outgoing = new Map();
  nodeLinks = new Map();
  nodeRadius = new Map();
  junctions = createJunctions();
  let processed = 0,
    deadline = performance.now() + 12;
  for (const e of data.elements) {
    if (++processed % 128 === 0 && performance.now() >= deadline) {
      await yieldLoading();
      deadline = performance.now() + 12;
    }
    if (
      e.type !== 'way' ||
      !Array.isArray(e.geometry) ||
      e.geometry.length < 2 ||
      e.geometry.some((p) => !p || !Number.isFinite(p.lat) || !Number.isFinite(p.lon))
    )
      continue;
    const t = e.tags || {},
      p = e.geometry.map(project),
      o = {
        p,
        t,
        nodes: e.nodes || [],
        l: level(t),
        w: width(t),
        box: p.reduce(
          (b, [X, Y]) => [
            Math.min(b[0], X),
            Math.min(b[1], Y),
            Math.max(b[2], X),
            Math.max(b[3], Y),
          ],
          [Infinity, Infinity, -Infinity, -Infinity],
        ),
      };
    // Área do terminal de ônibus (só ônibus entram de carro) e plataformas de trem (a pé).
    const closed = p.length > 3 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1];
    if (closed && t.amenity === 'bus_station' && !t.building) terminals.push(p);
    if (closed && t.railway === 'platform') platforms.push(p);
    if (driveable(t)) {
      o.kind = 'road';
      roads.push(o);
      for (let i = 1; i < p.length; i++) {
        const r = {
          p: p[i - 1],
          q: p[i],
          w: o.w,
          t,
          l: o.l,
          id: e.id,
          nodes: o.nodes.slice(i - 1, i + 1),
        };
        if (Math.hypot(r.q[0] - r.p[0], r.q[1] - r.p[1]) < 0.1) continue;
        segments.push(r);
        addIndex(
          grid,
          r,
          [
            Math.min(r.p[0], r.q[0]) - r.w,
            Math.min(r.p[1], r.q[1]) - r.w,
            Math.max(r.p[0], r.q[0]) + r.w,
            Math.max(r.p[1], r.q[1]) + r.w,
          ],
          40,
        );
      }
    } else if (t.building) {
      o.kind = 'building';
      o.id = e.id;
      o.canopy = isCanopy(t);
      // Estação de trem: o prédio é o saguão/passarela sobre os trilhos. A pé dá para entrar.
      if (t.building === 'train_station') {
        o.station = true;
        stationHalls.push(o);
      }
      o.roof = roofType(t, Number(e.id) || 0);
      buildings.push(o);
    } else if (t.railway) {
      o.kind = 'rail';
      rails.push(o);
    } else if (
      ['park', 'garden', 'recreation_ground'].includes(t.leisure) ||
      ['grass', 'village_green', 'forest'].includes(t.landuse) ||
      t.natural === 'wood'
    ) {
      o.kind = 'green';
      greens.push(o);
    } else if (
      (t.amenity === 'parking' && t.parking !== 'underground' && t.parking !== 'multi-storey') ||
      t.amenity === 'fuel'
    ) {
      // pátio pavimentado real (estacionamento, área do posto); só piso, sem colisão
      o.kind = 'lot';
    } else if (isWaterway(t)) {
      // rio/córrego na superfície (os trechos em galeria correm por baixo e não aparecem)
      o.kind = 'water';
      o.w = waterWidth(t);
      o.l = 0;
      waters.push(o);
    } else if (closed && isWaterArea(t)) {
      o.kind = 'water';
      o.area = true;
      o.l = 0;
      waters.push(o);
    } else continue;
    addIndex(
      tiles,
      o,
      o.box.map((n, i) => n + (i < 2 ? -20 : 20)),
      250,
    );
  }
  if (!segments.length) throw Error('Sem vias navegáveis');
  await yieldLoading('Organizando conexões');
  roadJoins = roadJoinPatches(segments);
  layers = [...new Set([0, ...roads.map((o) => o.l), ...rails.map((o) => o.l)])].sort(
    (a, b) => a - b,
  );
  exits = [];
  for (const r of segments) {
    for (const h of crossesExit(boundary, r.p, r.q)) {
      if (!exits.some((e) => e.name === h.name && Math.hypot(e.x - h.x, e.y - h.y) < 6))
        exits.push({ ...h, w: r.w });
    }
  }
  const insideSegments = segments.filter((r) =>
    boundary.inside((r.p[0] + r.q[0]) / 2, (r.p[1] + r.q[1]) / 2),
  );
  if (!insideSegments.length) throw Error('Sem ruas internas');
  const choices = insideSegments.filter(
    (r) => r.l === 0 && r.t.name && r.w >= 6 && Math.hypot(r.q[0] - r.p[0], r.q[1] - r.p[1]) > 12,
  );
  const score = (r) => Math.hypot((r.p[0] + r.q[0]) / 2, (r.p[1] + r.q[1]) / 2);
  spawn = (choices.length ? choices : insideSegments).reduce((b, r) =>
    score(r) < score(b) ? r : b,
  );
  // Casas que avançam sobre o asfalto (erro comum do mapeamento): recorta a parte que cai
  // na rua. Se sobrar pouco da casa, ela fica inteira mas desenhada por baixo da rua.
  await yieldLoading('Ajustando casas às ruas');
  let clipDeadline = performance.now() + 12;
  for (const o of buildings) {
    if (performance.now() >= clipDeadline) {
      await yieldLoading();
      clipDeadline = performance.now() + 12;
    }
    if (o.canopy || o.l !== 0) continue;
    const near = new Set();
    for (let gx = Math.floor((o.box[0] - 8) / 40); gx <= Math.floor((o.box[2] + 8) / 40); gx++)
      for (let gy = Math.floor((o.box[1] - 8) / 40); gy <= Math.floor((o.box[3] + 8) / 40); gy++)
        for (const r of grid.get(gx + ',' + gy) || []) {
          // só trechos cuja faixa (asfalto + calçada) alcança a caixa do prédio
          const m = r.w / 2 + 2;
          if (
            r.l === 0 &&
            Math.max(r.p[0], r.q[0]) + m > o.box[0] &&
            Math.min(r.p[0], r.q[0]) - m < o.box[2] &&
            Math.max(r.p[1], r.q[1]) + m > o.box[1] &&
            Math.min(r.p[1], r.q[1]) - m < o.box[3]
          )
            near.add(r);
        }
    if (!near.size) continue;
    // asfalto + 1,5 m de calçada (de 2 m) onde a rua tem calçada; acessos sem calçada, só o asfalto
    const res = clipToRoads(o.p, [...near], (r) =>
      r.t.highway !== 'service' &&
      r.t.sidewalk !== 'no' &&
      !/motorway|trunk/.test(r.t.highway || '')
        ? SIDEWALK_WIDTH * 0.75
        : 0.15,
    );
    if (!res) continue;
    const area = Math.abs(ringArea(o.p)),
      left = area - res.cut;
    if (res.p.length < 4 || left < Math.max(12, area * 0.4)) {
      o.invadesRoad = true;
      continue;
    }
    o.p = res.p;
    o.box = res.p.reduce(
      (b, [X, Y]) => [Math.min(b[0], X), Math.min(b[1], Y), Math.max(b[2], X), Math.max(b[3], Y)],
      [Infinity, Infinity, -Infinity, -Infinity],
    );
    o.clipped = true;
    clippedBuildings++;
  }
  // Prédio cruzado por uma via marcada como coberta (covered=yes) é uma cobertura — a das
  // bombas de um posto, por exemplo — e não um prédio fechado: o carro passa por baixo.
  for (const r of segments) {
    if (r.l !== 0 || r.t.covered !== 'yes') continue;
    const mid = [(r.p[0] + r.q[0]) / 2, (r.p[1] + r.q[1]) / 2];
    for (const o of tiles.get(Math.floor(mid[0] / 250) + ',' + Math.floor(mid[1] / 250)) || [])
      if (o.kind === 'building' && !o.canopy && [r.p, mid, r.q].some((q) => insidePoly(q, o.p))) {
        o.canopy = true;
        o.roof = 'metal';
      }
  }
  await yieldLoading('Identificando locais');
  places = collectPlaces(data, project, boundary.inside);
  attachSigns(places, tiles);
  await yieldLoading('Preparando serviços');
  serviceZones = createServiceZones(
    places,
    segments,
    (X, Y) =>
      boundary.inside(X, Y) &&
      !(tiles.get(Math.floor(X / 250) + ',' + Math.floor(Y / 250)) || []).some(
        (o) =>
          (o.kind === 'building' &&
            !o.canopy &&
            nearBox(o.box, X, Y, 0.4) &&
            nearPolygon(X, Y, o.p, 0.4)) ||
          (o.kind === 'rail' &&
            o.l === 0 &&
            o.p.some(
              (p, i) => i > 0 && roadProjection(X, Y, { p: o.p[i - 1], q: p }).distance < 3,
            )),
      ),
    buildings.filter((o) => o.canopy),
  );
  await yieldLoading('Preparando interiores');
  attachInteriors(places, tiles, (X, Y) => {
    const list = [];
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        list.push(...(grid.get(Math.floor(X / 40) + i + ',' + (Math.floor(Y / 40) + j)) || []));
    return list;
  });
  attachDoorSigns(places);
  await yieldLoading('Preparando imóveis');
  houses = selectHouses(
    buildings.filter((o) => !o.canopy),
    streetRoadsAt,
    (X, Y) => boundary.inside(X, Y) && !buildingsNear(X, Y),
  );
  places.push(...houses);
  // Casa inicial: a mais próxima do centro com a porta virada para uma rua com nome. O jogo
  // começa com o carro na garagem dela, e ela é a casa do jogador.
  startHouse = pickStartHouse(
    buildings.filter((o) => !o.canopy && !o.interiorPlace && !o.sign && isHomeBuilding(o)),
    spawn,
  );
  if (startHouse) {
    startHouse.interior.building.interiorPlace = startHouse;
    houses.push(startHouse);
    places.push(startHouse);
  }
  if (startHouse && !Object.keys(housing.contracts).length && !housing.garage) {
    housing.contracts[startHouse.id] = {
      type: 'sale',
      rent: startHouse.rent,
      next: housing.time + MONTH_SECONDS,
      starter: true,
    };
    saveHousing();
  }
  if (startHouse && housing.contracts[startHouse.id])
    startHouse.name = 'Sua casa · ' + startHouse.name.split(' · ').slice(1).join(' · ');
  placeTiles = new Map();
  for (const o of places) addIndex(placeTiles, o, [...o.p, ...o.p], 250);
  await yieldLoading('Preparando semáforos');
  signals = collectSignals(data, segments, project, boundary.inside);
  calming = collectCalming(data, segments, project, boundary.inside, signals.crossings);
  bumpIndex = pointIndex(calming.bumps, (o) => o.p, 64);
  trafficSignIndex = pointIndex(calming.signs, (o) => [o.x, o.y], 128);
  await yieldLoading('Preparando caminhos de pedestres');
  walkPaths = buildWalkGraph(
    walkingPaths(segments, signals.crossings, boundary.inside),
    boundary.inside,
    [...signals.lights.values()],
    segments,
  );
  people = makePeople();
  simTime = 0;
  await yieldLoading('Preparando estações');
  stations = collectStations(data, project, boundary.inside);
  trains = makeTrains(rails, stations);
  boarded = 0;
  alighted = 0;
  await yieldLoading('Preparando trânsito');
  buildTraffic();
  arcIndex = pointIndex(arcs, (r) => [(r.p[0] + r.q[0]) / 2, (r.p[1] + r.q[1]) / 2], 256);
  signalIndex = pointIndex(signals.heads, (h) => h.stopLine || h.p, 64);
  joinIndex = pointIndex(roadJoins, (o) => o.p[1]);
  await yieldLoading('Preparando GPS');
  gpsGraph = buildGPS(segments, boundary.inside);
  clearDestination();
  reset();
  if (housing.garage) {
    const home = houses.find((p) => p.id === housing.garage.id);
    if (home) {
      mode = 'walk';
      x = home.p[0];
      y = home.p[1];
      parked = null;
    } else {
      housing.garage = null;
      saveHousing();
    }
  }
  await yieldLoading('Preparando minimapa');
  makeMini();
  ready = true;
  $('status').textContent =
    boundary.coverage.join(' + ') +
    ' · ' +
    roads.length +
    ' vias navegáveis · ' +
    buildings.length +
    ' construções · ' +
    signals.lights.size +
    ' semáforos · ' +
    signals.crossings.length +
    ' travessias · ' +
    places.length +
    ' locais · ' +
    stations.length +
    ' estações · ' +
    trains.reduce((n, t) => n + t.stops.length, 0) +
    ' paradas ferroviárias associadas';
}
async function load() {
  if (loading) return false;
  loading = true;
  loadComplete = false;
  ready = false;
  await loadingStage(8, 'Baixando mapa e limites');
  const spritesReady = loadVehicleSprites();
  $('status').textContent = 'Carregando mapa publicado…';
  try {
    const [r, b] = await Promise.all([
      fetch('/maps/guaianases.map.json'),
      fetch('/maps/boundary-osm.json'),
    ]);
    if (!r.ok || !b.ok) throw Error('Falha no mapa ou limite');
    const [bounds, data] = await Promise.all([b.json(), r.json().then(decodeMap)]);
    boundary = makeBoundary(bounds, project);
    districts = districtLabels(bounds, project);
    await spritesReady;
    await loadingStage(38, 'Preparando ruas, construções, GPS e interiores');
    await ingest(data);
    await yieldLoading();
    walkPaths.spawnIndex = pointIndex(walkPaths.edges, (e) => e.a.p, 128);
    await loadingStage(65, 'Preparando relevo');
    terrain = null;
    relief = null;
    try {
      const e = await fetch('/maps/elevation.json');
      if (!e.ok) throw Error('Sem relevo');
      terrain = makeTerrain(await e.json());
      relief = buildRelief(terrain);
      makeMini();
      $('status').textContent += ' · Relevo ' + terrain.source + ' (' + terrain.step + ' m)';
    } catch (e) {
      terrain = null;
      relief = null;
      makeMini();
      $('status').textContent += ' · Relevo indisponível: ' + e.message;
    }
    await loadingStage(78, 'Preparando ônibus e pontos');
    official = { routes: [], stops: [], buses: [], clock: 0 };
    try {
      const t = await fetch('/maps/sptrans.json');
      if (!t.ok) throw Error('GTFS ausente');
      official = {
        ...alignStops(
          prepareBusData(await t.json(), project),
          busPosition,
          (X, Y) => {
            const out = [];
            for (let i = -1; i <= 1; i++)
              for (let j = -1; j <= 1; j++)
                out.push(
                  ...(grid.get(Math.floor(X / 40) + i + ',' + (Math.floor(Y / 40) + j)) || []),
                );
            return out;
          },
          (X, Y) =>
            boundary.inside(X, Y) &&
            !(tiles.get(Math.floor(X / 250) + ',' + Math.floor(Y / 250)) || []).some(
              (o) =>
                o.kind === 'building' && nearBox(o.box, X, Y, 0.25) && nearPolygon(X, Y, o.p, 0.25),
            ),
        ),
        buses: [],
        clock: 0,
      };
      $('status').textContent +=
        ' · ' +
        official.routes.length +
        ' trajetos SPTrans · ' +
        official.stops.length +
        ' pontos (' +
        official.stops.filter((s) => s.adjusted).length +
        ' ajustados)';
    } catch {
      $('status').textContent += ' · GTFS pendente de importação';
    }
    await loadingStage(92, 'Preparando mobiliário urbano');
    rebuildStreetProps();
    await loadingStage(100, 'Mapa pronto');
    loadComplete = true;
    return true;
  } catch (e) {
    ready = false;
    $('status').textContent = 'Falha: ' + e.message + ' · tente novamente';
    $('loading-text').textContent = 'Falha: ' + e.message;
    return false;
  } finally {
    loading = false;
  }
}
function saveFuel() {
  // só o carro do jogador é salvo; veículo roubado não substitui o dele
  const own = pv.owned ? { condition, fuel } : ownState;
  if (!own) return;
  try {
    localStorage.setItem('life-drive:condition:v1', JSON.stringify(own.condition));
    localStorage.setItem('life-drive:fuel:v1', JSON.stringify({ liters: own.fuel.liters }));
  } catch {}
}
function currentFuelStation() {
  return zoneAt(serviceZones, x, y, 'fuel');
}
function currentWorkshop() {
  return zoneAt(serviceZones, x, y, 'repair');
}
function stopRepair(msg) {
  if (!repairing) return;
  repairing = false;
  saveFuel();
  if (msg) say(msg);
}
function toggleRepair() {
  if (!ready || mapView) return;
  if (repairing) {
    stopRepair('Reparo encerrado');
    return;
  }
  if (
    refueling ||
    mode !== 'drive' ||
    Math.abs(v) >= 0.25 ||
    (current?.l || 0) !== 0 ||
    !currentWorkshop()
  ) {
    say('Pare na área marcada da oficina');
    return;
  }
  if (condition.health >= 100) {
    say('Veículo em perfeito estado');
    return;
  }
  repairing = true;
  keys.clear();
  v = 0;
  say('Reparando veículo');
}
function crash(
  speed,
  now,
  dx = Math.cos(a) * Math.sign(speed),
  dy = Math.sin(a) * Math.sign(speed),
  other = null,
) {
  if (now - lastImpact < 900) return;
  const loss = impactDamage(condition, speed, impactZone(a, dx, dy));
  if (other && loss > 0.1) {
    other.condition = other.condition || vehicleCondition();
    impactDamage(
      other.condition,
      Math.max(0, Math.abs(speed) * 0.65),
      impactZone(other.r?.angle ?? 0, -dx, -dy),
    );
  }
  if (loss > 0.1) {
    audio.event('crash', loss);
    lastImpact = now;
    say('Colisão · condição ' + Math.round(condition.health) + '%');
    saveFuel();
  }
}
/**
 * Movimento fora do asfalto da via atual (camada térrea): superfície de destino
 * ({kind, s}) ou {blocked} — prédio, trilho ou pessoa. null em pontes/viadutos.
 */
function offroadMove(X, Y) {
  const level = current?.l ?? 0;
  if (level !== 0) return null;
  const list = [];
  for (let i = -1; i <= 1; i++)
    for (let k = -1; k <= 1; k++)
      list.push(...(grid.get(Math.floor(X / 40) + i + ',' + (Math.floor(Y / 40) + k)) || []));
  const surf = surfaceAt(X, Y, new Set(list), level);
  const near = tiles.get(Math.floor(X / 250) + ',' + Math.floor(Y / 250)) || [];
  if (
    near.some(
      (o) =>
        o.kind === 'building' &&
        !o.canopy &&
        nearBox(o.box, X, Y, 0.9) &&
        nearPolygon(X, Y, o.p, 0.9),
    )
  )
    return { blocked: 'building' };
  if (
    surf.kind !== 'road' &&
    near.some(
      (o) =>
        o.kind === 'rail' &&
        o.l === 0 &&
        o.t.railway === 'rail' &&
        nearBox(o.box, X, Y, 2) &&
        o.p.some((p, i) => i > 0 && roadProjection(X, Y, { p: o.p[i - 1], q: p }).distance < 2),
    )
  )
    return { blocked: 'rail' };
  if (surf.kind !== 'road' && terminals.some((q) => insidePoly([X, Y], q)))
    return { blocked: 'terminal' };
  if (surf.kind !== 'road' && vehicleHitsPlant(X, Y, a, pv.model)) return { blocked: 'tree' };
  if (surf.kind !== 'road' && waterAt(tileObjects(X, Y), X, Y, 0.8)) return { blocked: 'water' };
  if (pedestrianInTheWay(X, Y, [...people.people, ...people.idle], level))
    return { blocked: 'person' };
  return surf;
}
/** O polígono do prédio invade o asfalto de alguma via térrea (erro comum do mapeamento)? */
function invadesRoad(o) {
  for (const v of o.p)
    for (const r of grid.get(Math.floor(v[0] / 40) + ',' + Math.floor(v[1] / 40)) || [])
      if (r.l === 0 && r.w / 2 - roadProjection(v[0], v[1], r).distance > 0.3) return true;
  return false;
}
function stopRefuel(message) {
  if (!refueling) return;
  refueling = false;
  saveFuel();
  if (message) say(message);
}
function toggleRefuel() {
  if (!ready || mapView) return;
  if (refueling) {
    stopRefuel('Abastecimento encerrado');
    return;
  }
  if (repairing) return;
  const station = currentFuelStation();
  if (!canRefuel(mode, v, current?.l || 0, station)) {
    say('Pare dentro da área amarela de abastecimento ⛽');
    return;
  }
  if (fuel.liters >= fuel.capacity - 0.001) {
    say('Tanque cheio');
    return;
  }
  refueling = true;
  audio.event('service');
  v = 0;
  keys.clear();
  say('Abastecendo · ' + station.place.name);
  updateFuelHud(1);
}
function updateFuelHud(dt) {
  $('wallet').textContent = money(housing.cash);
  $('housing-open').hidden = !(mode === 'walk' || mode === 'interior');
  fuelHudClock += dt;
  if (fuelHudClock < 0.2) return;
  fuelHudClock = 0;
  $('condition-meter').value = condition.health;
  $('condition-level').textContent =
    damageMarker(condition).label + ' · ' + damageLabels[damageStage(condition.health)];
  $('repair').disabled =
    !repairing &&
    (mode !== 'drive' ||
      Math.abs(v) >= 0.25 ||
      !currentWorkshop() ||
      condition.health >= 100 ||
      refueling);
  $('repair').textContent = repairing ? 'Encerrar reparo' : 'H · Reparar';
  const status = fuelStatus(fuel),
    pct = (100 * fuel.liters) / fuel.capacity;
  const station = nearestFuel(
    serviceZones.filter((z) => z.type === 'fuel').map((z) => ({ ...z.place, p: z.center })),
    x,
    y,
  );
  $('fuel-meter').value = pct;
  $('fuel-meter').dataset.state = status;
  $('fuel-level').textContent =
    fuel.liters.toFixed(1) + ' / ' + fuel.capacity + ' L · ' + Math.round(pct) + '%';
  $('fuel-range').textContent = 'Autonomia estimada: ' + fuelRange(fuel) + ' km';
  $('fuel-warning').textContent =
    status === 'empty'
      ? 'Tanque vazio · sem tração'
      : status === 'low'
        ? 'Reserva de combustível'
        : '';
  $('fuel-station').textContent = station
    ? '⛽ ' + station.place.name + ' · ' + Math.round(station.distance) + ' m (linha reta)'
    : 'Nenhum posto cadastrado';
  $('refuel').textContent = refueling ? 'Parar abastecimento' : 'G · Abastecer';
  $('refuel').disabled =
    !refueling &&
    (!canRefuel(mode, v, current?.l || 0, currentFuelStation()) ||
      fuel.liters >= fuel.capacity - 0.001);
  if (status !== fuelAlert) {
    if (status === 'low') say('Combustível na reserva');
    if (status === 'empty') say('Combustível acabou · procure assistência');
    fuelAlert = status;
  }
}
function updateFuel(dt, oldX, oldY, throttle, slope) {
  if (refueling || pv.model === 'bike') return; // bicicleta não gasta combustível
  consumeFuel(fuel, { distance: Math.hypot(x - oldX, y - oldY), speed: v, throttle, slope, dt });
}
window.addEventListener('pagehide', saveFuel);
function reset() {
  if (!spawn) return;
  clearInputs();
  stopRepair();
  stopRefuel();
  closeMap();
  room = null;
  if (ride) ride.playerRiding = false;
  ride = null;
  requested = false;
  lastRideStop = null;
  mode = 'drive';
  parked = null;
  if (ownState) {
    condition = ownState.condition;
    fuel = ownState.fuel;
  }
  pv = OWN_CAR;
  ownState = null;
  abandoned = [];
  escapees = [];
  walkPhase = 0;
  walkMoving = false;
  current = spawn;
  surface = 'road';
  x = (spawn.p[0] + spawn.q[0]) / 2;
  y = (spawn.p[1] + spawn.q[1]) / 2;
  a =
    Math.atan2(spawn.q[1] - spawn.p[1], spawn.q[0] - spawn.p[0]) +
    (directions(spawn.t)[0] === -1 ? Math.PI : 0);
  const off = laneOffset(spawn.t, spawn.w);
  x -= Math.sin(a) * off;
  y += Math.cos(a) * off;
  if (startHouse) {
    const g = garageSpot(startHouse);
    x = g.x;
    y = g.y;
    a = g.a;
    current = g.road || spawn;
    surface = 'sidewalk';
    startHold = true; // freio de mão puxado na garagem até acelerar
  }
  v = 0;
  keys.clear();
  traffic = [];
}
/** Casa de verdade: residencial no OSM, ou prédio genérico com tamanho e formato de casa. */
function isHomeBuilding(o) {
  const t = o.t?.building;
  if (['house', 'detached', 'residential', 'semidetached_house', 'terrace'].includes(t))
    return true;
  if (t !== 'yes' || o.t.shop || o.t.amenity || o.t.name) return false;
  const w = o.box[2] - o.box[0],
    h = o.box[3] - o.box[1],
    area = Math.abs(ringArea(o.p));
  return area >= 50 && area <= 220 && Math.max(w, h) / Math.max(1, Math.min(w, h)) < 3;
}
/**
 * Casa inicial: prédio residencial perto do ponto de partida antigo, com a porta a poucos
 * metros de uma rua com nome (a calçada vira a entrada da garagem).
 */
function pickStartHouse(list, seg) {
  if (!seg) return null;
  const c = [(seg.p[0] + seg.q[0]) / 2, (seg.p[1] + seg.q[1]) / 2];
  const sorted = list
    .filter(
      (b) => Math.hypot((b.box[0] + b.box[2]) / 2 - c[0], (b.box[1] + b.box[3]) / 2 - c[1]) < 600,
    )
    .sort(
      (p, q) =>
        Math.hypot((p.box[0] + p.box[2]) / 2 - c[0], (p.box[1] + p.box[3]) / 2 - c[1]) -
        Math.hypot((q.box[0] + q.box[2]) / 2 - c[0], (q.box[1] + q.box[3]) / 2 - c[1]),
    );
  let best = null;
  for (const b of sorted.slice(0, 400)) {
    const h = makeHouse(b, streetRoadsAt, (X, Y) => boundary.inside(X, Y));
    const door = h?.interior?.door;
    if (!door) continue;
    const road = streetRoadsAt(...door.outer)
      .filter(
        (r) =>
          r.l === 0 &&
          r.t?.name &&
          ['residential', 'living_street', 'unclassified', 'tertiary'].includes(r.t.highway),
      )
      .map((r) => ({ r, d: roadProjection(...door.outer, r).distance - r.w / 2 }))
      .sort((a, b) => a.d - b.d)[0];
    if (!road || road.d > 7 || road.d < 1.5) continue;
    best = { h, road: road.r };
    break;
  }
  if (best) best.h.startRoad = best.road;
  return best?.h || null;
}
/** Carro na garagem (frente da casa), de bico para a rua. */
function garageSpot(h) {
  const door = h.interior.door,
    [L] = vehicleSize('sedan'),
    back = L / 2 + 0.35;
  return {
    x: door.mid[0] + door.n[0] * back,
    y: door.mid[1] + door.n[1] * back,
    a: Math.atan2(door.n[1], door.n[0]),
    road: h.startRoad,
  };
}
function newGame() {
  if (!spawn) return;
  if (housing.garage) {
    say('Retire seu veículo da garagem antes de reiniciar');
    return;
  }
  reset();
  dayTime = 0;
  weather = weatherState();
  condition = vehicleCondition();
  fuel = fuelState();
  lastImpact = -Infinity;
  fuelAlert = null;
  fuelSaveClock = 0;
  fuelHudClock = 0;
  clearDestination();
  saveFuel();
  updateFuelHud(1);
  say('Novo jogo · veículo intacto');
}
function obstacles() {
  if (mode === 'ride' || mode === 'interior')
    return parked ? [{ ...parked, l: parked.road?.l || 0, speed: 0 }] : [];
  return mode === 'walk'
    ? [
        ...(parked ? [{ ...parked, l: parked.road?.l || 0, speed: 0 }] : []),
        ...abandoned.map((o) => ({ ...o, l: o.road?.l || 0, speed: 0 })),
        { x, y, a, l: 0, pedestrian: true, speed: walkMoving ? 1.5 : 0 },
      ]
    : [
        { x, y, a, l: current?.l || 0, model: pv.model, speed: Math.abs(v) },
        ...abandoned.map((o) => ({ ...o, l: o.road?.l || 0, speed: 0 })),
      ];
}
function canWalk(X, Y, ignoreCar = false) {
  if (pumpBlocked(serviceZones, X, Y)) return false;
  if (!boundary.inside(X, Y) || crossesExit(boundary, [x, y], [X, Y]).length) return false;
  // Dentro da estação (saguão/passarela sobre os trilhos) ou numa plataforma: livre dos trilhos.
  const atStation =
    stationHalls.some((o) => nearBox(o.box, X, Y, 0) && insidePoly([X, Y], o.p)) ||
    platforms.some((q) => insidePoly([X, Y], q));
  for (const o of tiles.get(Math.floor(X / 250) + ',' + Math.floor(Y / 250)) || []) {
    if (
      o.kind === 'building' &&
      !o.canopy &&
      !o.station &&
      nearBox(o.box, X, Y) &&
      nearPolygon(X, Y, o.p)
    )
      return false;
    if (o.kind === 'rail' && o.l === 0 && o.t.railway === 'rail' && !atStation) {
      for (let i = 1; i < o.p.length; i++) {
        const p = o.p[i - 1],
          q = o.p[i],
          dx = q[0] - p[0],
          dy = q[1] - p[1],
          f = Math.max(
            0,
            Math.min(1, ((X - p[0]) * dx + (Y - p[1]) * dy) / (dx * dx + dy * dy || 1)),
          );
        if (Math.hypot(X - p[0] - f * dx, Y - p[1] - f * dy) < 1.9) return false;
      }
    }
  }
  if (walkBlocked(X, Y)) return false;
  if (!ignoreCar && parked && pointHitsVehicle(X, Y, parked)) return false;
  if (!ignoreCar && abandoned.some((o) => pointHitsVehicle(X, Y, o))) return false;
  return ![...traffic, ...official.buses].some((b) => b.l === 0 && pointHitsVehicle(X, Y, b));
}
function tileObjects(X, Y) {
  return tiles.get(Math.floor(X / 250) + ',' + Math.floor(Y / 250)) || [];
}
/** A planta do parque existe (não cai em rua, prédio, trilho, posto…)? Fica em cache. */
function plantAllowed(p) {
  const key = p.x + ',' + p.y;
  if (vegetationCache.has(key)) return vegetationCache.get(key);
  const objects = tiles.get(Math.floor(p.x / 250) + ',' + Math.floor(p.y / 250)) || [];
  const ok =
    boundary.inside(p.x, p.y) &&
    !waterAt(objects, p.x, p.y, p.r * 0.6) &&
    clearPlant(
      p,
      streetRoadsAt(p.x, p.y),
      objects.filter((o) => o.kind === 'building'),
      objects.filter((o) => o.kind === 'rail'),
      serviceZones,
      plantProtected,
      streetProps,
    );
  if (vegetationCache.size > 20000) vegetationCache.clear();
  vegetationCache.set(key, ok);
  return ok;
}
// tronco das árvores e moita dos arbustos (flores rasteiras não seguram ninguém)
const PLANT_SOLID = { broadleaf: 0.45, flowering: 0.4, palm: 0.35, shrub: 0.85 };
/**
 * Árvore ou arbusto em (X, Y), considerando um corpo de raio `body`. Segue o mesmo
 * desenho da tela: plantas detalhadas ou a grade simples de árvores.
 */
function plantAt2(X, Y, body = 0) {
  for (const o of tiles.get(Math.floor(X / 250) + ',' + Math.floor(Y / 250)) || []) {
    if (o.kind !== 'green' || !nearBox(o.box, X, Y, 3)) continue;
    if ($('detailed-vegetation').checked) {
      for (const pl of parkPlants(o, [X - 3, Y - 3, X + 3, Y + 3], plantAllowed)) {
        const r = PLANT_SOLID[pl.type];
        if (r && Math.hypot(pl.x - X, pl.y - Y) < r + body) return pl;
      }
    } else {
      const tx = Math.round(X / 13) * 13,
        ty = Math.round(Y / 13) * 13,
        seed = Math.abs(Math.sin(tx * 12.9898 + ty * 78.233) * 43758.5453) % 1;
      if (seed > 0.36 && Math.hypot(tx - X, ty - Y) < 0.45 + body && insidePoly([tx, ty], o.p))
        return { x: tx, y: ty, type: 'broadleaf' };
    }
  }
  return null;
}
/** O veículo em (X, Y, ângulo) encosta numa árvore ou arbusto? (frente, cantos e meio) */
function vehicleHitsPlant(X, Y, ang, model) {
  const [L, W] = vehicleSize(model),
    c = Math.cos(ang),
    s = Math.sin(ang);
  for (const [f, sd] of [
    [0.5, 0],
    [0.45, 0.45],
    [0.45, -0.45],
    [0, 0.5],
    [0, -0.5],
    [-0.45, 0.45],
    [-0.45, -0.45],
    [0, 0],
  ]) {
    const px = X + c * f * L - s * sd * W,
      py = Y + s * f * L + c * sd * W;
    if (plantAt2(px, py, 0.05)) return true;
  }
  return false;
}
/**
 * Objetos do mapa que o personagem não atravessa: postes, lixeiras, bancos, floreiras,
 * placas, semáforos e troncos de árvore dos parques.
 */
function walkBlocked(X, Y) {
  const body = 0.28;
  for (const p of streetProps) {
    if (Math.abs(p.x - X) > 2 || Math.abs(p.y - Y) > 2) continue;
    const r = p.type === 'shelter' ? 0 : p.type === 'bench' ? 0.55 : (p.radius ?? 0.28);
    if (r && Math.hypot(p.x - X, p.y - Y) < r + body) return true;
  }
  if (trafficSignIndex)
    for (const o of nearby(trafficSignIndex, X, Y, 2))
      if (Math.hypot(o.x - X, o.y - Y) < 0.14 + body) return true;
  if (signalIndex)
    for (const h of nearby(signalIndex, X, Y, 12)) {
      const px = h.p[0] - Math.sin(h.angle) * (h.w / 2 + 0.9),
        py = h.p[1] + Math.cos(h.angle) * (h.w / 2 + 0.9);
      if (Math.hypot(px - X, py - Y) < 0.18 + body) return true;
    }
  if (plantAt2(X, Y, body)) return true;
  if (waterAt(tileObjects(X, Y), X, Y, body)) return true; // rio e córrego: só pela ponte
  return false;
}
function say(s) {
  notice = s;
  noticeUntil = performance.now() + 2500;
}
function toggleCar() {
  if (!ready) return;
  if (housing.garage && mode === 'walk') {
    say('Seu carro está guardado na garagem');
    return;
  }
  if (refueling || repairing) {
    say('Encerre o serviço primeiro');
    return;
  }
  if (mode === 'interior') {
    say('Use E perto da saída');
    return;
  }
  if (mode === 'ride') {
    requestStop();
    return;
  }
  if (mode === 'drive') {
    if (Math.abs(v) > 0.5) {
      say('Pare o carro antes de sair');
      return;
    }
    if (current?.l !== 0) {
      say('Saída disponível apenas na superfície');
      return;
    }
    const car = { x, y, a, road: current, surface },
      p = exitPosition(car, (X, Y) => canWalk(X, Y, true));
    if (!p) {
      say('Sem espaço seguro para sair');
      return;
    }
    if (pv.owned) {
      parked = car;
      say('A pé · F para voltar ao carro');
    } else {
      // veículo roubado fica onde foi largado; o carro do jogador volta a valer
      abandoned.push({
        ...car,
        model: pv.model,
        color: pv.color,
        livery: pv.livery,
        condition,
        fuel,
      });
      if (abandoned.length > 4) abandoned.shift();
      condition = ownState.condition;
      fuel = ownState.fuel;
      ownState = null;
      say('Você largou ' + withArticle(pv.model) + ' · F perto de qualquer veículo para pegar');
      pv = OWN_CAR;
    }
    mode = 'walk';
    x = p.x;
    y = p.y;
    v = 0;
    walkPhase = 0;
    keys.clear();
  } else {
    if (!parked || Math.hypot(x - parked.x, y - parked.y) > 3.2) {
      takeVehicle();
      return;
    }
    const car = parked;
    x = car.x;
    y = car.y;
    a = car.a;
    current = car.road;
    surface = car.surface || 'road';
    mode = 'drive';
    parked = null;
    v = 0;
    keys.clear();
    say('Você entrou no carro');
  }
}
/** Entra num veículo que não é o do jogador (largado antes ou roubado agora). */
function enterOther(veh, road, surf = 'road') {
  ownState = { condition, fuel };
  condition = veh.condition || vehicleCondition({ health: 82 + Math.random() * 18 });
  fuel = veh.fuel || fuelState({ liters: 12 + Math.random() * 28 });
  pv = {
    model: veh.model,
    color: veh.color,
    livery: veh.livery || null,
    owned: false,
    moto: isTwoWheel(veh.model),
  };
  x = veh.x;
  y = veh.y;
  a = veh.a;
  current = road || nearest(x, y, null).s;
  surface = surf;
  mode = 'drive';
  v = 0;
  keys.clear();
}
/**
 * F a pé longe do carro próprio: pega um veículo largado ou rouba um do trânsito. O
 * motorista (ou piloto) desce pelo lado esquerdo e sai correndo.
 */
function takeVehicle() {
  // alcance de qualquer lado do veículo (calçada ou meio da rua)
  const reach = (o) => pointHitsVehicle(x, y, o, 2.6);
  const left = abandoned.find(reach);
  if (left) {
    abandoned = abandoned.filter((o) => o !== left);
    enterOther(left, left.road, left.surface);
    say('Você pegou ' + withArticle(left.model) + ' de volta');
    return;
  }
  const target = traffic
    .filter((t) => !t.bus && t.l === 0 && reach(t))
    .sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
  if (!target) {
    say('Aproxime-se de um veículo · F para pegar');
    return;
  }
  if (target.speed > 9) {
    say('Rápido demais para pegar');
    return;
  }
  traffic = traffic.filter((t) => t !== target);
  const [, W] = vehicleSize(target.model),
    ang = target.r.angle,
    // o motorista desce do lado em que o jogador está e sai correndo
    toPlayer = -Math.sin(ang) * (x - target.x) + Math.cos(ang) * (y - target.y),
    side = ang + (toPlayer >= 0 ? Math.PI / 2 : -Math.PI / 2),
    look = target.rider
      ? { ...personLook(Math.random), ...target.rider, color: target.rider.jacket }
      : personLook(Math.random);
  escapees.push({
    ...look,
    x: target.x + Math.cos(side) * (W / 2 + 0.6),
    y: target.y + Math.sin(side) * (W / 2 + 0.6),
    a: side,
    life: 16,
    phase: 0,
  });
  enterOther(
    {
      x: target.x,
      y: target.y,
      a: ang,
      model: target.model,
      color: target.color,
      livery: target.livery,
      condition: target.condition,
    },
    target.r.s,
  );
  audio.event('crash', 0.2);
  say('Você pegou ' + withArticle(target.model) + ' · F para sair');
}
/** Motoristas que perderam o veículo correm para longe do jogador e somem. */
function updateEscapees(dt) {
  for (const p of escapees) {
    p.life -= dt;
    const away = Math.atan2(p.y - y, p.x - x);
    let best = null;
    for (const turn of [0, 0.6, -0.6, 1.3, -1.3, 2.2, -2.2]) {
      const ang = away + turn,
        X = p.x + Math.cos(ang) * 3.2 * dt,
        Y = p.y + Math.sin(ang) * 3.2 * dt;
      const blocked = (tiles.get(Math.floor(X / 250) + ',' + Math.floor(Y / 250)) || []).some(
        (o) =>
          o.kind === 'building' && !o.canopy && nearBox(o.box, X, Y) && nearPolygon(X, Y, o.p, 0.3),
      );
      if (!blocked && boundary.inside(X, Y)) {
        best = { X, Y, ang };
        break;
      }
    }
    if (best) {
      p.x = best.X;
      p.y = best.Y;
      p.a = best.ang;
      p.phase += dt * 11;
    }
  }
  escapees = escapees.filter((p) => p.life > 0);
}
function interact() {
  if (mode === 'drive' && (refueling || currentFuelStation())) {
    toggleRefuel();
    return;
  }
  if (mode === 'interior') {
    if (Math.hypot(x - room.door.inner[0], y - room.door.inner[1]) > 1.8) {
      say('Vá até a saída verde');
      return;
    }
    const oldX = x,
      oldY = y;
    const [X, Y] = room.door.outer;
    x = X;
    y = Y;
    if (!canWalk(X, Y)) {
      x = oldX;
      y = oldY;
      say('Saída ocupada · aguarde');
      return;
    }
    room = null;
    mode = 'walk';
    keys.clear();
    say('Você saiu do estabelecimento');
    return;
  }
  if (mode === 'ride') {
    requestStop();
    return;
  }
  if (!ready || mode !== 'walk') {
    say('Saia do carro para interagir');
    return;
  }
  let best = null,
    d = 3;
  for (const p of places) {
    if (!p.interior) continue;
    const n = Math.hypot(x - p.interior.door.outer[0], y - p.interior.door.outer[1]);
    if (n < d) {
      best = p;
      d = n;
    }
  }
  if (best) {
    if (best.kind[0] === 'house' && !housing.contracts[best.id]) {
      openHouse(best);
      return;
    }
    room = makeWorldRoom(best);
    if (room) {
      x = room.x;
      y = room.y;
      a = room.angle;
      mode = 'interior';
      keys.clear();
      v = 0;
      say('Você entrou em ' + best.name);
      return;
    }
  }
  say('Aproxime-se da entrada verde do estabelecimento');
}
function boardRide() {
  if (mode !== 'walk') return;
  const opts = rideOptions(official.buses, trains, x, y),
    key = $('ride-choice').value,
    o = opts.find((q) => q.v === rideChoices.get(key));
  if (!o) {
    say('Aguarde o transporte parar no ponto');
    return;
  }
  ride = o.v;
  ride.playerRiding = true;
  requested = false;
  lastRideStop = o.s.id;
  mode = 'ride';
  keys.clear();
  say('Embarcou · E para solicitar parada');
}
let rideChoices = new Map();
function requestStop() {
  if (!ride) return;
  requested = true;
  say('Parada solicitada');
  if (openStop(ride) && openStop(ride).id !== lastRideStop) leaveRide(openStop(ride));
}
function leaveRide(stop) {
  if (!ride || !stop) return false;
  const oldX = x,
    oldY = y;
  for (const [X, Y] of exitCandidates(ride, stop)) {
    x = X;
    y = Y;
    if (canWalk(X, Y)) {
      ride.playerRiding = false;
      ride = null;
      requested = false;
      mode = 'walk';
      v = 0;
      keys.clear();
      say('Desembarcou · ' + stop.name);
      return true;
    }
  }
  x = oldX;
  y = oldY;
  say('Sem saída segura nesta parada');
  return false;
}
function stepRide() {
  if (!ride) return;
  const p = ridePosition(ride);
  x = p.x;
  y = p.y;
  a = p.angle;
  v = ride.speed || 0;
  const stop = openStop(ride);
  if (stop && stop.id !== lastRideStop) {
    if (requested) leaveRide(stop);
    if (mode === 'ride') lastRideStop = stop.id;
  }
  if (mode === 'ride' && ride.bus && ride.d >= ride.route.length - 0.5) {
    const s = ride.route.halt.at(-1);
    if (s && leaveRide(s)) return;
    ride.playerRiding = false;
    ride = null;
    mode = 'walk';
    requested = false;
    reset();
    say('Fim do trecho · retorno ao carro inicial');
  }
}
function updateRidePanel(dt) {
  ridePanelClock += dt;
  if (ridePanelClock < 0.4) return;
  ridePanelClock = 0;
  const panel = $('ride-panel'),
    select = $('ride-choice');
  panel.hidden = mode === 'drive' || mode === 'interior';
  $('board-ride').hidden = mode !== 'walk';
  select.hidden = mode !== 'walk';
  $('request-stop').hidden = mode !== 'ride';
  if (mode === 'walk') {
    const opts = rideOptions(official.buses, trains, x, y),
      prior = rideChoices.get(select.value);
    rideChoices = new Map(opts.map((o, i) => [String(i), o.v]));
    select.replaceChildren(...opts.map((o, i) => new Option(o.label, String(i))));
    const match = opts.findIndex((o) => o.v === prior);
    if (match >= 0) select.value = String(match);
    $('board-ride').disabled = !opts.length;
    $('ride-status').textContent = opts.length
      ? 'Transporte disponível para embarque'
      : 'Aproxime-se de um ponto ou estação e aguarde';
  } else if (mode === 'ride' && ride) {
    const next = ride.bus
      ? ride.route.halt[ride.next]
      : ride.stops
          .filter((s) => (s.at - ride.d) * ride.dir > 1)
          .sort((a, b) => (a.at - b.at) * ride.dir)[0];
    $('ride-status').textContent =
      (ride.bus ? 'Linha ' + ride.route.line : 'Trem') +
      ' · ' +
      (next ? 'Próxima: ' + next.name : 'Fim do trecho') +
      (requested ? ' · Parada solicitada' : '');
  }
}
function stepInterior(dt) {
  const dx = Number(pressed('ArrowRight', 'KeyD')) - Number(pressed('ArrowLeft', 'KeyA')) + stick.x,
    dy = Number(pressed('ArrowDown', 'KeyS')) - Number(pressed('ArrowUp', 'KeyW')) + stick.y,
    speed = pressed('ShiftLeft', 'ShiftRight') ? 3.2 : 1.65,
    m = walkingVector(dx, dy, speed, dt);
  v = 0;
  if (m.angle !== null) {
    a = m.angle;
    let moved = false;
    if (worldWalkable(room, x + m.dx, y + m.dy)) {
      x += m.dx;
      y += m.dy;
      moved = true;
    } else if (m.dx && worldWalkable(room, x + m.dx, y)) {
      x += m.dx;
      moved = true;
    } else if (m.dy && worldWalkable(room, x, y + m.dy)) {
      y += m.dy;
      moved = true;
    }
    if (moved) {
      walkPhase += dt * 9;
      v = speed;
    }
  }
}
function stepWalk(dt) {
  const dx = Number(pressed('ArrowRight', 'KeyD')) - Number(pressed('ArrowLeft', 'KeyA')) + stick.x,
    dy = Number(pressed('ArrowDown', 'KeyS')) - Number(pressed('ArrowUp', 'KeyW')) + stick.y;
  const ang = Math.atan2(dy, dx),
    speed = walkingSpeed(
      pressed('ShiftLeft', 'ShiftRight') ? 4.2 : 1.65,
      grade(terrain, x, y, ang, 0),
    ),
    m = walkingVector(dx, dy, speed, dt);
  walkMoving = false;
  v = 0;
  if (m.angle !== null) {
    a = m.angle;
    const X = x + m.dx,
      Y = y + m.dy;
    if (canWalk(X, Y)) {
      x = X;
      y = Y;
      walkMoving = true;
    } else if (m.dx && canWalk(X, y)) {
      x = X;
      walkMoving = true;
    } else if (m.dy && canWalk(x, Y)) {
      y = Y;
      walkMoving = true;
    }
    if (walkMoving) {
      v = speed;
      walkPhase += dt * (speed > 2 ? 15 : 9);
    }
  }
}
function buildTraffic() {
  for (const s of segments) {
    if (
      !boundary.inside(s.p[0], s.p[1]) ||
      !boundary.inside(s.q[0], s.q[1]) ||
      boundary.crossings(s.p, s.q).length ||
      s.nodes.length !== 2 ||
      s.t.motorcar === 'no' ||
      s.t.vehicle === 'no' ||
      s.t.highway === 'track' ||
      // tráfego não entra em garagens, postos, estacionamentos, vielas nem nas pistas
      // exclusivas dos terminais de ônibus
      isAccessWay(s.t) ||
      busOnly(s.t)
    )
      continue;
    for (const dir of directions(s.t)) {
      let p = dir > 0 ? s.p : s.q,
        q = dir > 0 ? s.q : s.p,
        from = s.nodes[dir > 0 ? 0 : 1],
        to = s.nodes[dir > 0 ? 1 : 0],
        r = {
          s,
          p,
          q,
          from,
          to,
          len: Math.hypot(q[0] - p[0], q[1] - p[1]),
          angle: Math.atan2(q[1] - p[1], q[0] - p[0]),
          limit: Math.min(16, Math.max(3, (parseFloat(s.t.maxspeed) || 30) / 3.6)),
        };
      arcs.push(r);
      if (!outgoing.has(from)) outgoing.set(from, []);
      outgoing.get(from).push(r);
    }
    // vizinhos de cada nó (sem sentido): 3 ou mais = cruzamento
    for (const [a2, b2] of [
      [s.nodes[0], s.nodes[1]],
      [s.nodes[1], s.nodes[0]],
    ]) {
      if (!nodeLinks.has(a2)) nodeLinks.set(a2, new Set());
      nodeLinks.get(a2).add(b2);
      // raio do cruzamento: metade da via mais larga que chega nele + folga
      nodeRadius.set(a2, Math.max(nodeRadius.get(a2) || 0, s.w / 2 + 1.2));
    }
  }
}
function nextTrafficArc(b, r) {
  let opts = (outgoing.get(r.to) || []).filter(
    (n) => n.to !== r.from && modelAllowed(b.model, n.s),
  );
  if (!opts.length) return null;
  return opts[(Math.random() * opts.length) | 0];
}
function pos(b) {
  const r = b.r,
    p = lanePosition(r, b.d, b.previousArc, b.nextArc);
  // deslocamento lateral de troca de faixa/desvio (positivo = direita de quem anda)
  const sh = b.shift || 0;
  b.x = p.x - Math.sin(r.angle) * sh;
  b.y = p.y + Math.cos(r.angle) * sh;
  b.l = r.s.l;
}
/** Semáforo fechado logo à frente na mesma direção (fila normal, não é para desviar). */
function redAhead(b) {
  if (!signalIndex) return false;
  const c = Math.cos(b.r.angle),
    s = Math.sin(b.r.angle);
  return nearby(signalIndex, b.x, b.y, 70).some((h) => {
    const ahead = (h.p[0] - b.x) * c + (h.p[1] - b.y) * s;
    return (
      ahead > 0 &&
      ahead < 70 &&
      Math.cos(h.angle - b.r.angle) > 0.8 &&
      phase(h.group, simTime, h.offset) !== 'green'
    );
  });
}
function exchange(vehicle, stop, future) {
  if (vehicle === ride && requested && stop.id !== lastRideStop) leaveRide(stop);
  const r = exchangePassengers(vehicle, stop, future, people, walkPaths, vehicle.bus ? 40 : 160);
  boarded += r.boarded;
  alighted += r.alighted;
}
function busSignalLimit(b) {
  const gap = redSignalClearance(
    b,
    signalIndex ? nearby(signalIndex, b.x, b.y, 45) : signals.heads,
    simTime,
    11,
  );
  return { speed: Math.sqrt(4 * gap), gap };
}
function updateTraffic(dt) {
  simTime += dt;
  stepTrains(trains, dt, exchange);
  updatePeople(
    people,
    dt,
    x,
    y,
    walkPaths,
    [...official.stops, ...stations],
    [...traffic, ...official.buses, ...obstacles()],
    boundary.inside,
    Math.round(Number($('ped-density').value) * crowdFactor(worldSky.hour, weather.rain)),
    simTime,
    terrain,
  );
  if (Number($('ped-density').value) > 0)
    updateIdlers(people, places, x, y, worldSky.hour, weather.rain, (place) => {
      const look = storeStyle(place),
        b = place.interior.building;
      b.front ??= frontGeometry(b, place.interior.door, look);
      return { open: isOpen(look, worldSky.hour), front: b.front };
    });
  else people.idle = [];
  stepOfficial(
    official,
    dt,
    x,
    y,
    [...traffic, ...(parked ? [{ ...parked, l: parked.road?.l || 0, speed: 0 }] : [])],
    mode === 'ride' || mode === 'interior'
      ? { x: Infinity, y: Infinity, l: -999 }
      : {
          x,
          y,
          a,
          model: pv.model,
          pedestrian: mode === 'walk',
          l: mode === 'walk' ? 0 : current?.l || 0,
        },
    (X, Y, base, previous) =>
      base ? matchBusRoad(base, streetRoadsAt(X, Y), previous) : nearest(X, Y, null).s,
    people.people,
    terrain,
    exchange,
    busSignalLimit,
  );
  let count = Number($('density').value);
  traffic = traffic.filter((b) => Math.hypot(b.x - x, b.y - y) < 950).slice(0, count);
  tick += dt;
  if (tick > 0.45) {
    tick = 0;
    let pool = (arcIndex ? nearby(arcIndex, x, y, 650) : arcs).filter(
      (r) => r.len > 12 && Math.hypot((r.p[0] + r.q[0]) / 2 - x, (r.p[1] + r.q[1]) / 2 - y) < 650,
    );
    for (let i = 0; i < 35 && pool.length && traffic.length < count; i++) {
      let r = pool[(Math.random() * pool.length) | 0],
        b = {
          r,
          d: r.len * (0.15 + Math.random() * 0.7),
          speed: 0,
          moto: Math.random() < 0.28,
          color: '',
        };
      b.bus = false;
      b.model = chooseModel(b.moto, Math.random(), r.s);
      // cores na proporção da frota brasileira; caminhões com pintura de empresa; viaturas
      b.color = fleetColor(b.moto);
      b.seed = (Math.random() * 2 ** 31) | 0;
      if (b.moto) b.rider = makeRider(b.seed, b.model);
      if (!b.moto && wantsPolice(traffic)) b.model = 'police';
      if (b.model === 'taxi') b.color = '#f2b21c';
      else if (b.model === 'police') b.color = POLICE_COLOR;
      else if (['boxtruck', 'delivery', 'tanker'].includes(b.model)) {
        const paint = truckPaint(b.model);
        b.color = paint.color;
        b.livery = paint.livery;
      }
      b.nextArc = nextTrafficArc(b, r);
      pos(b);
      if (
        Math.hypot(b.x - x, b.y - y) > 18 &&
        ![...traffic, ...official.buses, ...obstacles()].some((t) =>
          boxesOverlap(vehicleBox(b), vehicleBox(t)),
        )
      )
        traffic.push(b);
    }
    $('count').textContent =
      traffic.filter((b) => !b.moto && !b.bus).length +
      ' carros · ' +
      traffic.filter((b) => b.moto).length +
      ' motos · ' +
      official.buses.length +
      ' ônibus · ' +
      trains.length +
      ' trens (' +
      trains.filter((t) => t.atStation).length +
      ' na estação) · ' +
      people.people.length +
      ' pedestres · ' +
      boarded +
      ' embarques · ' +
      alighted +
      ' desembarques';
  }
  const allVehicles = [...traffic, ...official.buses, ...obstacles()];
  for (const b of traffic) {
    const old = { ...b };
    let r = b.r,
      slope = grade(terrain, b.x, b.y, r.angle, b.l),
      target = Math.min(
        slopeTarget(
          Math.min(r.limit * 0.85, b.bus || isHeavy(b.model) ? 10 : 16),
          slope,
          b.moto ? 'moto' : 'car',
        ),
        pedestrianLimit(b, people.people, r.angle),
      ),
      ux = Math.cos(r.angle),
      uy = Math.sin(r.angle);
    // Destravando: depois de muito tempo parado sem semáforo, passa devagar pelo bloqueio.
    const squeezing = b.squeeze > 0;
    let blocker = null;
    for (const t of allVehicles) {
      if (t === b || t.l !== b.l || Math.abs(t.x - b.x) > 45 || Math.abs(t.y - b.y) > 45) continue;
      const gap = followingGap(b, t);
      if (!Number.isFinite(gap)) continue;
      // um "vê" o outro à frente e vice-versa (encostados no fim da curva): só um cede
      if (gap < 1 && t.r && goesFirst(b, t) && Number.isFinite(followingGap(t, b))) continue;
      if (gap < 4 && (!blocker || gap < blocker.gap)) blocker = { t, gap };
      if (!squeezing) target = Math.min(target, Math.max(0, (gap - 1.2) * 0.8));
    }
    if (squeezing) target = Math.min(target, 2.5);
    // obstáculo parado na faixa: troca de faixa ou desvia pela contramão livre
    const changing = updateLaneChange(
      b,
      dt,
      blocker,
      allVehicles.filter((t) => t !== b && Math.abs(t.x - b.x) < 50 && Math.abs(t.y - b.y) < 50),
      redAhead(b),
    );
    if (changing && b.bypass && blocker && blocker.gap > 1.5) target = Math.max(target, 2);
    const remaining = redSignalClearance(
        b,
        signalIndex ? nearby(signalIndex, b.x, b.y, 45) : signals.heads,
        simTime,
        vehicleSize(b.model)[0],
      ),
      red = Number.isFinite(remaining),
      stop = b.d + remaining;
    if (red) target = Math.min(target, Math.sqrt(10 * remaining));
    if (b.model === 'bike') target = Math.min(target, 5.5); // ciclista
    // Lombada à frente: reduz antes e passa devagar.
    const hump = bumpIndex && bumpAhead(nearby(bumpIndex, b.x, b.y, 30), b.x, b.y, r.angle, 28);
    if (hump) target = Math.min(target, bumpSpeed(hump.bump.kind) + Math.max(0, hump.dist) * 0.55);
    // Cruzamento: só entra com a vez (ninguém cruzando o caminho) e com espaço na saída.
    const toEnd = r.len - b.d,
      half = vehicleSize(b.model)[0] / 2,
      // para antes da borda da rua transversal (não dentro do cruzamento)
      stopAt = toEnd - half - Math.min(9, nodeRadius.get(r.to) || 4);
    if (
      b.nextArc &&
      stopAt < 5 &&
      (nodeLinks.get(r.to)?.size || 0) >= 3 &&
      !holdsJunction(junctions, b, r.to)
    ) {
      if (stopAt < 0.4 || requestJunction(junctions, b, simTime, (arc) => exitBlocked(b, arc)))
        requestJunction(junctions, b, simTime, () => false);
      else target = Math.min(target, Math.sqrt(8 * Math.max(0, stopAt - 0.3)));
    }
    const next = b.nextArc ? [b.nextArc] : [];
    if (next.length && next.every((n) => Math.cos(n.angle - r.angle) < 0.75) && r.len - b.d < 12)
      target = Math.min(target, isHeavy(b.model) ? 2.5 : 4);
    b.speed += Math.max(
      -7 * dt,
      Math.min(slopeAcceleration(isHeavy(b.model) ? 1.2 : 3, slope) * dt, target - b.speed),
    );
    b.d += b.speed * dt;
    if (red && b.d >= stop) {
      b.d = stop;
      b.speed = 0;
    }
    let guard = 0;
    while (b.d >= b.r.len && guard++ < 12) {
      r = b.r;
      const n = b.nextArc;
      if (!n) {
        b.dead = true;
        break;
      }
      b.d -= r.len;
      b.previousArc = r;
      b.r = n;
      b.nextArc = nextTrafficArc(b, n);
    }
    b.d = Math.min(b.d, b.r.len);
    pos(b);
    // Ao destravar, só atravessa outro veículo do trânsito; carro do jogador, veículos
    // largados e pedestres continuam sólidos.
    const hit =
      !b.dead &&
      movingCollision(
        old,
        b,
        allVehicles.filter(
          (t) =>
            t !== b &&
            Math.abs(t.x - b.x) < 40 &&
            Math.abs(t.y - b.y) < 40 &&
            (!squeezing || !(t.r || t.route || t.bus)),
        ),
      );
    if (hit) {
      Object.assign(b, old);
      b.speed = 0;
      // preso na curva por outro carro do trânsito que também entrou no cruzamento: em vez
      // de os dois se esperarem para sempre, destrava (passa devagar) depois de 1,5 s
      if (hit.r && old.r.len - old.d < 10) b.jammed = (b.jammed || 0) + dt;
      if (b.jammed > 1.5 && !(b.squeeze > 0) && !solidNear(b)) {
        b.squeeze = 2;
        b.jammed = 0;
      }
    } else if (b.speed > 1) b.jammed = 0;
    // depois da colisão: carro barrado por quem cruza também conta como travado
    unstick(b, dt, red, blocker);
  }
  traffic = traffic.filter((b) => !b.dead);
  releaseJunctions(junctions, new Set(traffic), simTime);
}
/** Desempate entre dois carros do trânsito que se bloqueiam mutuamente. */
function goesFirst(b, t) {
  if (b.r === t.r) return b.d > t.d;
  const hb = holdsJunction(junctions, b, b.r.to),
    ht = holdsJunction(junctions, t, t.r.to);
  if (hb !== ht) return hb;
  return (b.seed || 0) > (t.seed || 0);
}
/** Fila parada logo na saída do cruzamento: entrar agora fecharia o cruzamento. */
function exitBlocked(b, arc) {
  const need = vehicleSize(b.model)[0] + 2.5;
  return traffic.some((t) => t !== b && t.r === arc && t.d < need && t.speed < 1.5);
}
/**
 * Trânsito travado: quem está parado atrás de outro veículo buzina; depois de 5 s tenta
 * outro caminho; depois de 9 s passa devagar pelo bloqueio (destrava cruzamentos
 * empatados); longe da vista, some depois de 20 s e o trânsito repõe.
 */
let lastTrafficHorn = 0;
/** Carro do jogador, veículo largado ou pedestre perto (o travamento pode ser por eles). */
function solidNear(b) {
  return obstacles().some((o) => Math.hypot(o.x - b.x, o.y - b.y) < 9);
}
function unstick(b, dt, red, blocker) {
  if (b.squeeze > 0) b.squeeze -= dt;
  if (red || b.speed > 0.4) {
    b.stuck = 0;
    b.rerouted = false;
    return;
  }
  b.stuck = (b.stuck || 0) + dt;
  const now = performance.now() / 1000;
  if (
    blocker &&
    !b.bus &&
    b.model !== 'bike' &&
    b.stuck > 2.5 &&
    now - lastTrafficHorn > 0.9 &&
    Math.random() < dt * 0.6
  ) {
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < 70) {
      lastTrafficHorn = now;
      audio.event('traffic-horn', Math.max(0.15, 1 - d / 70));
    }
  }
  if (b.stuck > 5 && !b.rerouted) {
    const opts = (outgoing.get(b.r.to) || []).filter(
      (n) => n.to !== b.r.from && n !== b.nextArc && modelAllowed(b.model, n.s),
    );
    if (opts.length) b.nextArc = opts[(Math.random() * opts.length) | 0];
    b.rerouted = true;
  }
  // nunca atravessa o jogador nem pedestres: aí só buzina
  const aiBlock = blocker ? blocker.t.r || blocker.t.route : !solidNear(b),
    playerNear = mode !== 'ride' && mode !== 'interior' && Math.hypot(b.x - x, b.y - y) < 7;
  if (b.stuck > 9 && !(b.squeeze > 0) && aiBlock && !playerNear) {
    b.squeeze = 2.5;
    b.stuck = 5;
  }
  if (b.stuck > 20 && Math.hypot(b.x - x, b.y - y) > 80) b.dead = true;
}
function path(g, o, close = false) {
  g.beginPath();
  o.p.forEach(([X, Y], i) => (i ? g.lineTo(X, Y) : g.moveTo(X, Y)));
  if (close) g.closePath();
}
function line(g, o, color, w, cap = 'round') {
  path(g, o);
  g.strokeStyle = color;
  g.lineWidth = w;
  g.lineCap = cap;
  g.stroke();
}
function makeMini() {
  const b = roads.reduce(
    (b, o) => [
      Math.min(b[0], o.box[0]),
      Math.min(b[1], o.box[1]),
      Math.max(b[2], o.box[2]),
      Math.max(b[3], o.box[3]),
    ],
    [Infinity, Infinity, -Infinity, -Infinity],
  );
  const scale = 108 / Math.max(b[2] - b[0], b[3] - b[1]);
  let m = document.createElement('canvas');
  m.width = m.height = 120;
  let g = m.getContext('2d');
  g.fillStyle = '#14221e';
  g.fillRect(0, 0, 120, 120);
  g.translate(6 - b[0] * scale, 6 - b[1] * scale);
  g.scale(scale, scale);
  if (relief && ['contours', 'topo'].includes($('relief-mode').value)) {
    drawShade(g, relief);
    drawContours(g, relief, scale);
  }
  for (const o of waters)
    if (o.area) {
      path(g, o, true);
      g.fillStyle = '#3a789f';
      g.fill();
    } else line(g, o, '#3a789f', Math.max(8, o.w * 1.5));
  for (const o of roads) line(g, o, '#a3ada0', 13);
  path(g, { p: boundary.ring }, true);
  g.strokeStyle = '#f4bd58';
  g.lineWidth = 1.5 / scale;
  g.stroke();
  mini = { m, b, scale };
}
function drawVehicle(
  X,
  Y,
  angle,
  color,
  moto = false,
  player = false,
  model,
  state = null,
  layer = 0,
  livery = null,
  rider = null,
) {
  // Ladeira: o carro se inclina para cima ou para baixo conforme o relevo no sentido em que anda.
  let pitch =
    mode === 'interior' ? 0 : player ? playerPitch : (grade(terrain, X, Y, angle, layer) ?? 0);
  pitch += player ? bouncePitch() : bumpPitch(X, Y, angle);
  if (mode !== 'interior' && $('detailed-lighting').checked) {
    const [L, W] = vehicleSize(model || (moto ? 'moto' : 'sedan'));
    drawObjectShadow(ctx, X, Y, angle, L, W, moto ? 1.1 : L > 5.5 ? 2.8 : 1.35, worldSky.light);
  }
  drawRoadVehicle(
    ctx,
    X,
    Y,
    angle,
    color,
    model || (moto ? 'moto' : 'sedan'),
    player,
    zoom,
    state,
    simTime,
    pitch,
    livery,
    rider,
  );
}
// Tranco da lombada: o carro sobe a frente, depois a traseira, e balança até assentar.
function bouncePitch() {
  const t = (performance.now() - bounce.t) / 1000;
  if (t < 0 || t > 0.9) return 0;
  return bounce.amp * 0.3 * Math.sin((t * Math.PI * 2) / 0.42) * Math.exp(-4.5 * t);
}
// Carros do trânsito passando pela lombada: frente sobe, depois desce.
function bumpPitch(X, Y, angle) {
  if (!bumpIndex) return 0;
  for (const b of nearby(bumpIndex, X, Y, 4)) {
    const along = (b.p[0] - X) * Math.cos(angle) + (b.p[1] - Y) * Math.sin(angle);
    if (Math.abs(along) < 2.2 && Math.abs(Math.cos(b.angle - angle)) > 0.5)
      return 0.16 * Math.sin((along / 2.2) * Math.PI);
  }
  return 0;
}
// Passou numa lombada entre (x0, y0) e (x1, y1)? Aplica tranco e perda de velocidade.
function crossBump(x0, y0, x1, y1, now) {
  if (!bumpIndex || (current?.l || 0) !== 0) return;
  for (const b of nearby(bumpIndex, x1, y1, 8)) {
    const ux = Math.cos(b.angle),
      uy = Math.sin(b.angle),
      a0 = (x0 - b.p[0]) * ux + (y0 - b.p[1]) * uy,
      a1 = (x1 - b.p[0]) * ux + (y1 - b.p[1]) * uy,
      side = Math.abs(-(x1 - b.p[0]) * uy + (y1 - b.p[1]) * ux);
    if (side > b.w / 2 + 0.8 || a0 * a1 > 0 || (a0 === 0 && a1 === 0)) continue;
    if (bounce.id === b.id && now - bounce.t < 1500) continue;
    const jolt = bumpJolt(b.kind, v);
    bounce = { t: now, amp: Math.max(0.3, jolt), id: b.id };
    v = afterBump(b.kind, v);
    audio.event('curb', 0.6 + jolt * 3);
    if (jolt > 0.85 && now - lastImpact > 900) {
      scrapeDamage(condition, 0.4 + jolt * 0.8, 'front');
      lastImpact = now;
      say('Lombada em alta velocidade · condição ' + Math.round(condition.health) + '%');
      saveFuel();
    } else if (jolt > 0.45) say('Lombada! Passe devagar');
    return;
  }
}
let shadowCanvas = null;
function drawWorldShadows(g, visible, projection, W, H, dpr, x, y, zoom, light) {
  if (!shadowCanvas) shadowCanvas = document.createElement('canvas');
  const w = Math.round(W * dpr),
    h = Math.round(H * dpr);
  if (shadowCanvas.width !== w || shadowCanvas.height !== h) {
    shadowCanvas.width = w;
    shadowCanvas.height = h;
  }
  const s = shadowCanvas.getContext('2d');
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.clearRect(0, 0, w, h);
  s.setTransform(dpr, 0, 0, dpr, 0, 0);
  s.translate(W / 2, H / 2);
  s.scale(zoom, zoom * projection.groundY);
  s.translate(-x, -y);
  const houses = visible.filter((o) => o.kind === 'building');
  drawBuildingShadows(s, houses, light);
  s.globalCompositeOperation = 'destination-out';
  s.fillStyle = '#000';
  for (const o of houses) {
    path(s, o, true);
    s.fill();
    s.save();
    s.translate(0, -roofLift(o, projection));
    path(s, o, true);
    s.fill();
    s.restore();
  }
  s.globalCompositeOperation = 'source-over';
  g.save();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.drawImage(shadowCanvas, 0, 0, W, H);
  g.restore();
}
/**
 * Câmera que acompanha o relevo: a câmera fica a uma altura que segue o terreno devagar, então
 * numa subida o chão se aproxima (a imagem aproxima) e numa descida se afasta. No alto do morro
 * ou no fundo do vale ela volta ao normal aos poucos.
 */
function followTerrain() {
  const now = performance.now() / 1000,
    dt = Math.min(0.1, altClock ? now - altClock : 0);
  altClock = now;
  const level = mode === 'drive' ? current?.l || 0 : 0,
    elev = mode === 'drive' || mode === 'walk' ? altitude(terrain, x, y) : null;
  const pitchNow = mode === 'drive' ? (grade(terrain, x, y, a, level) ?? 0) : 0;
  playerPitch += (pitchNow - playerPitch) * Math.min(1, dt * 4);
  let target = 1;
  if (elev !== null && level === 0 && $('relief-mode').value !== 'off') {
    // Teleporte, troca de modo ou início: a referência recomeça no chão atual, sem salto de zoom.
    if (altRef === null || Math.hypot(x - altLast[0], y - altLast[1]) > 60) {
      altRef = elev;
      altZoom = 1;
    }
    altRef += (elev - altRef) * Math.min(1, dt / 9);
    target = terrainZoom(elev, altRef);
  } else altRef = null;
  altZoom += (target - altZoom) * Math.min(1, dt * 1.5);
  altLast = [x, y];
}
function render() {
  followTerrain();
  const base = zoom;
  if (!mapView && mode !== 'interior') zoom = base * altZoom;
  try {
    renderFrame();
  } finally {
    zoom = base;
  }
}
// Modo 3D (beta): o mesmo jogo desenhado com Three.js, carregado só quando ligado.
let world3d = null,
  world3dLoading = null;
const MODE3D_KEY = 'life-drive:mode3d:v1';
try {
  const saved = JSON.parse(localStorage.getItem(MODE3D_KEY) || 'null');
  if (saved) {
    $('mode-3d').checked = !!saved.on;
    if (saved.camera) $('camera-3d').value = saved.camera;
  }
} catch {}
function save3d() {
  try {
    localStorage.setItem(
      MODE3D_KEY,
      JSON.stringify({ on: $('mode-3d').checked, camera: $('camera-3d').value }),
    );
  } catch {}
}
$('mode-3d').onchange = () => {
  save3d();
  if ($('mode-3d').checked) start3d();
};
$('camera-3d').onchange = save3d;
function ground3d() {
  const ref = altitude(terrain, x, y) ?? 0;
  return (X, Y) => (altitude(terrain, X, Y) ?? ref) - ref;
}
function start3d() {
  if (!ready || world3d || world3dLoading) return;
  say('Montando o Modo 3D…');
  world3dLoading = (async () => {
    try {
      const { World3D } = await import('./render3d.js');
      const w = new World3D($('c3d'));
      const unique = new Set();
      for (const list of tiles.values()) for (const o of list) unique.add(o);
      const objects = [...unique];
      const plants = [];
      for (const o of greens) plants.push(...parkPlants(o, o.box, plantAllowed));
      const box = roads.reduce(
        (b, o) => [
          Math.min(b[0], o.box[0]),
          Math.min(b[1], o.box[1]),
          Math.max(b[2], o.box[2]),
          Math.max(b[3], o.box[3]),
        ],
        [Infinity, Infinity, -Infinity, -Infinity],
      );
      await w.build(
        {
          ground: ground3d(),
          layerHeight: (l) => l * 6,
          terrain,
          bounds: box,
          roads,
          rails,
          greens,
          waters,
          buildings,
          lots: objects.filter((o) => o.kind === 'lot'),
          plants,
          props: streetProps,
          heads: signals.heads,
          platforms,
          roadStyle,
        },
        async (n, label) => {
          if (n % 10 === 0 || n === 100) say(label);
          await yieldLoading();
        },
      );
      world3d = w;
    } catch (e) {
      console.error(e);
      say('Modo 3D indisponível: ' + (e?.message || e));
      $('mode-3d').checked = false;
    } finally {
      world3dLoading = null;
    }
  })();
}
function render3d() {
  const on =
    $('mode-3d').checked && world3d && !mapView && mode !== 'interior' && ready && !menuOpen;
  $('c3d').hidden = !on;
  c.style.visibility = on ? 'hidden' : '';
  if (!on) {
    if ($('mode-3d').checked && ready) start3d();
    return false;
  }
  const parkedList = [];
  if (parked)
    parkedList.push({
      key: parked,
      x: parked.x,
      y: parked.y,
      a: parked.a,
      l: parked.road?.l || 0,
      model: 'sedan',
      color: OWN_CAR.color,
    });
  for (const o of abandoned)
    parkedList.push({
      key: o,
      x: o.x,
      y: o.y,
      a: o.a,
      l: o.road?.l || 0,
      model: o.model,
      color: o.color,
    });
  world3d.frame({
    x,
    y,
    a,
    v,
    mode,
    pv,
    zoom,
    camera: $('camera-3d').value,
    playerLevel: current?.l || 0,
    walkMoving,
    running: pressed('ShiftLeft', 'ShiftRight'),
    traffic,
    buses: official.buses,
    parked: parkedList,
    trains,
    people: [...people.people, ...(people.idle || [])],
    sky: worldSky,
    shadows: $('detailed-lighting').checked,
    dpr: pixelRatio(devicePixelRatio, $('graphics-quality').value, adaptiveDpr),
    size: vehicleSize,
    busColor: (b) => busColor(b.route, b.paintVariant || 0),
    railPosition,
  });
  return true;
}
function renderFrame() {
  if (render3d()) {
    worldSky = skyAt(gameHour(dayTime, $('day-night-mode').value));
    $('game-clock').textContent = '🕒 ' + clockText(worldSky.hour) + ' · ' + worldSky.period;
    return;
  }
  let W = c.clientWidth,
    H = c.clientHeight,
    dpr = pixelRatio(devicePixelRatio, $('graphics-quality').value, adaptiveDpr);
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#788d68';
  ctx.fillRect(0, 0, W, H);
  if (!ready) return;
  if (mapView) {
    renderMap(W, H);
    return;
  }
  ctx.save();
  ctx.translate(W / 2, H / 2);
  const projection = cameraProjection(mode === 'interior' || !$('camera-tilt').checked ? 0 : 15),
    sy = projection.groundY;
  ctx.scale(zoom, zoom * sy);
  ctx.translate(-x, -y);
  // Tranco da lombada sacode a câmera de leve.
  const shakeT = (performance.now() - bounce.t) / 1000;
  if (shakeT >= 0 && shakeT < 0.5 && mode === 'drive') {
    const k = bounce.amp * 0.22 * Math.exp(-7 * shakeT);
    ctx.translate(Math.sin(shakeT * 61) * k, Math.cos(shakeT * 47) * k);
  }
  ctx.lineJoin = 'round';
  let b = [
      x - W / 2 / zoom - 25,
      y - H / 2 / (zoom * sy) - 25,
      x + W / 2 / zoom + 25,
      y + H / 2 / (zoom * sy) + 25,
    ],
    seen = new Set();
  for (let i = Math.floor(b[0] / 250); i <= Math.floor(b[2] / 250); i++)
    for (let j = Math.floor(b[1] / 250); j <= Math.floor(b[3] / 250); j++)
      for (const o of tiles.get(i + ',' + j) || [])
        if (o.box[0] < b[2] && o.box[2] > b[0] && o.box[1] < b[3] && o.box[3] > b[1]) seen.add(o);
  let visible = [...seen];
  worldSky = skyAt(gameHour(dayTime, $('day-night-mode').value));
  $('game-clock').textContent = '🕒 ' + clockText(worldSky.hour) + ' · ' + worldSky.period;
  $('weather-hud').textContent = WEATHER_NAMES[weather.kind] + ' · ' + SEASON_NAMES[weather.season];
  const lighting = mode !== 'interior' && $('detailed-lighting').checked,
    light = worldSky.light;
  if (zoom >= 2) {
    ctx.fillStyle = textures.grass;
    ctx.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
  }
  // Rios e córregos no chão, antes das ruas: pontes e viadutos passam sempre por cima.
  const waterHere = visible.filter((o) => o.kind === 'water');
  if (waterHere.length) drawWater(ctx, waterHere, simTime, zoom);
  for (const o of visible.filter((o) => o.kind === 'lot')) {
    path(ctx, o, true);
    ctx.fillStyle = zoom >= 2 ? textures.roadCement : '#a3a196';
    ctx.fill();
    ctx.strokeStyle = '#8b8d83';
    ctx.lineWidth = 0.3;
    ctx.stroke();
  }
  for (const o of visible.filter((o) => o.kind === 'green')) {
    path(ctx, o, true);
    ctx.fillStyle = zoom >= 2 ? textures.park : '#547b45';
    ctx.fill();
    if (zoom >= 3) {
      if ($('detailed-vegetation').checked) {
        for (const p of parkPlants(o, b, plantAllowed))
          drawPlant(
            ctx,
            p,
            simTime,
            projection.heightY / projection.groundY,
            zoom,
            lighting ? light : null,
          );
      } else {
        if (zoom >= 3) {
          const [x0, y0, x1, y1] = o.box;
          for (let tx = Math.ceil(Math.max(x0, b[0]) / 13) * 13; tx < Math.min(x1, b[2]); tx += 13)
            for (
              let ty = Math.ceil(Math.max(y0, b[1]) / 13) * 13;
              ty < Math.min(y1, b[3]);
              ty += 13
            ) {
              const seed = Math.abs(Math.sin(tx * 12.9898 + ty * 78.233) * 43758.5453) % 1;
              if (seed > 0.36 && insidePoly([tx, ty], o.p))
                drawTree(ctx, tx, ty, 2 + seed * 1.5, seed * 6);
            }
        }
      }
    }
  }
  if (relief && $('relief-mode').value !== 'off') drawShade(ctx, relief);
  // Prédios são desenhados depois do que está no chão (ruas, pessoas, veículos), para a
  // câmera inclinada esconder quem passa atrás de uma casa. Aqui só se preparam as fachadas
  // e as portas; a sala em que o jogador está entra agora, por baixo dele.
  const buildings = visible
      .filter((o) => o.kind === 'building')
      .sort((a, b) => a.box[3] - b.box[3]),
    detailedBuildings = $('detailed-buildings').checked,
    storefronts = [],
    doors = [];
  for (const o of buildings) {
    if (mode === 'interior' && room?.building === o) {
      drawWorldRoom(ctx, room, zoom);
      continue;
    }
    // Toldos e mesinhas ficam sobre a calçada. Câmera inclinada: em fachada virada para
    // baixo da tela (visível) o toldo fica a meia altura da parede; em fachada virada para
    // cima, na borda do telhado deslocado.
    if (o.interiorPlace?.interior?.door && detailedBuildings) {
      const look = storeStyle(o.interiorPlace);
      o.front ??= frontGeometry(o, o.interiorPlace.interior.door, look);
      const up = o.interiorPlace.interior.door.n[1] < 0;
      if (o.front)
        storefronts.push({ o, look, up, lift: roofLift(o, projection) * (up ? 1 : 0.5) });
    }
    if (o.interiorPlace && zoom >= 2.5) doors.push(o.interiorPlace);
  }
  // Cobertura (posto, garagem): pilares e telhado metálico translúcido, sem paredes,
  // para ver os carros embaixo.
  const drawCanopy = (o) => {
    const lift = roofLift(o, projection);
    ctx.fillStyle = '#4b5355';
    for (const [px, py] of o.p.slice(0, -1)) {
      ctx.fillRect(px - 0.18, py - lift, 0.36, lift);
      ctx.fillRect(px - 0.25, py - 0.25, 0.5, 0.5);
    }
    ctx.save();
    ctx.translate(0, -lift);
    ctx.globalAlpha = 0.72;
    path(ctx, o, true);
    ctx.fillStyle = zoom >= 2 ? textures.metal : '#c9ced0';
    ctx.fill();
    ctx.globalAlpha = 1;
    path(ctx, o, true);
    ctx.strokeStyle = '#e9e7de';
    ctx.lineWidth = 0.35;
    ctx.stroke();
    if (o.sign) drawSign(ctx, o.sign, zoom);
    ctx.restore();
  };
  const drawBuilding = (o, shadow = true) => {
    {
      if (!lighting && shadow) {
        ctx.save();
        ctx.translate(1.4, 1.8);
        path(ctx, o, true);
        ctx.fillStyle = '#4d5548';
        ctx.fill();
        ctx.restore();
      }
      if (o.canopy) {
        drawCanopy(o);
        return;
      }
      const lift = roofLift(o, projection),
        detailed = detailedBuildings,
        style = detailed ? (o.visualStyle ??= buildingStyle(o)) : null;
      if (detailed) drawFacades(ctx, o, lift, zoom, style);
      else drawBuildingWalls(ctx, o, lift);
      ctx.save();
      ctx.translate(0, -lift);
      path(ctx, o, true);
      ctx.fillStyle =
        zoom >= 2
          ? textures[o.roof]
          : { clay: '#b87e64', metal: '#9ba7aa', concrete: '#aaa79e', commercial: '#81929a' }[
              o.roof
            ];
      ctx.fill();
      if (detailed) drawRoofDetails(ctx, o, zoom, style);
      const place = o.interiorPlace || o.signPlace;
      if (place) drawRoofMark(ctx, o, storeStyle(place), place.named ? place.name : '', zoom);
      path(ctx, o, true);
      ctx.strokeStyle = '#786c60';
      ctx.lineWidth = 0.5;
      ctx.stroke();
      if (o.sign) drawSign(ctx, o.sign, zoom);
      ctx.restore();
    }
  };
  // Prédios que invadem o asfalto (erro de mapeamento, ~3,5%) ficam por baixo das ruas, como
  // antes; os demais são desenhados depois de quem está no chão (abaixo), para o telhado
  // inclinado cobrir quem passa atrás da casa.
  for (const o of buildings)
    if (
      !(mode === 'interior' && room?.building === o) &&
      (o.invadesRoad ??= !o.canopy && invadesRoad(o))
    )
      drawBuilding(o);
  // O personagem embaixo de um toldo: o toldo fica translúcido para ele continuar visível.
  const playerUnder = (f) => {
    const g = f.o.front;
    if (!g || (mode !== 'walk' && mode !== 'drive')) return false;
    for (const yy of [y, y + f.lift]) {
      const dx = x - g.mid[0],
        dy = yy - g.mid[1],
        along = dx * g.ux + dy * g.uy,
        out = dx * g.nx + dy * g.ny;
      if (Math.abs(along) < g.width / 2 + 0.6 && out > -0.6 && out < g.depth + 1.2) return true;
    }
    return false;
  };
  const drawAwnings = (up) => {
    for (const f of storefronts) {
      if (f.up !== up) continue;
      ctx.save();
      if (playerUnder(f)) ctx.globalAlpha = 0.5;
      ctx.translate(0, -f.lift);
      drawStorefront(ctx, f.o.front, f.look, zoom);
      ctx.restore();
    }
  };
  const underDeck = (X, Y, L) => coveredByDeck(X, Y, L, streetRoadsAt(X, Y));
  // Camada de desenho dos veículos: sobe para a camada da ponte perto das emendas.
  const drawLevel = (X, Y, L, half = 2.3) =>
    joinIndex ? joinDrawLayer(X, Y, L, nearby(joinIndex, X, Y, 25), half) : L;
  const playerLevel = drawLevel(x, y, current?.l || 0),
    parkedLevel = parked ? drawLevel(parked.x, parked.y, parked.road?.l || 0) : 0;
  for (const t of [...official.buses, ...traffic])
    t.drawL =
      t.x >= b[0] - 12 && t.x <= b[2] + 12 && t.y >= b[1] - 12 && t.y <= b[3] + 12
        ? drawLevel(t.x, t.y, t.l, t.bus ? 5.5 : 2.3)
        : t.l;
  for (const l of layers) {
    let rr = visible.filter((o) => o.kind === 'road' && o.l === l);
    if (l > 0) {
      ctx.save();
      ctx.translate(2, 3);
      for (const o of rr) line(ctx, o, '#26312e88', o.w + 2, 'butt');
      ctx.restore();
    }
    let cap = 'round';
    if ($('detailed-roads').checked) {
      drawRoadBases(ctx, rr, textures, zoom, l);
      for (const o of joinIndex ? nearby(joinIndex, x, y, Math.max(W, H) / zoom + 30) : roadJoins)
        if (
          o.l === l &&
          o.p[1][0] >= b[0] &&
          o.p[1][0] <= b[2] &&
          o.p[1][1] >= b[1] &&
          o.p[1][1] <= b[3]
        )
          line(ctx, o, zoom >= 2 ? textures.asphalt : '#484d4d', o.w, 'round');
      for (const o of rr) {
        drawRoadDetails(ctx, o, b, zoom, (d, road) => {
          if (d.clear !== undefined) return d.clear;
          const candidates = [];
          for (let i = -1; i <= 1; i++)
            for (let k = -1; k <= 1; k++)
              candidates.push(
                ...(grid.get(Math.floor(d.x / 40) + i + ',' + (Math.floor(d.y / 40) + k)) || []),
              );
          return (d.clear = clearRoadDecoration(
            d,
            road,
            candidates,
            signals.crossings,
            serviceZones,
          ));
        });
        drawRoadCenter(ctx, o, cap);
      }
    } else {
      for (const o of rr)
        line(ctx, o, zoom >= 2 ? textures.walk : '#c1b8a2', o.w + 2 * SIDEWALK_WIDTH + 0.28, cap);
      for (const o of rr) line(ctx, o, zoom >= 2 ? textures.asphalt : '#484d4d', o.w, cap);
      ctx.setLineDash([3, 4]);
      for (const o of rr) if (directions(o.t).length === 2) line(ctx, o, '#d6bb72', 0.23, cap);
      ctx.setLineDash([]);
    }
    if (mode !== 'interior') for (const o of rr) drawWetRoad(ctx, o, weather.wet);
    for (const o of rr) {
      if (zoom < 2.5 || isAccessWay(o.t)) continue; // acessos de serviço não têm setas
      const dirs = directions(o.t);
      for (let i = 1; i < o.p.length; i++) {
        const p = o.p[i - 1],
          q = o.p[i],
          dx = q[0] - p[0],
          dy = q[1] - p[1],
          len = Math.hypot(dx, dy);
        if (len < 14) continue;
        const ang = Math.atan2(dy, dx);
        for (const dir of dirs) {
          ctx.save();
          ctx.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
          ctx.rotate(ang + (dir < 0 ? Math.PI : 0));
          ctx.translate(0, laneOffset(o.t, o.w));
          ctx.fillStyle = '#deddd0';
          ctx.fillRect(-1.2, -0.09, 1.5, 0.18);
          ctx.beginPath();
          ctx.moveTo(1.25, 0);
          ctx.lineTo(0.35, -0.45);
          ctx.lineTo(0.35, 0.45);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }
    if (l === 0 && bumpIndex && zoom >= 2 && mode !== 'interior')
      for (const o of nearby(
        bumpIndex,
        (b[0] + b[2]) / 2,
        (b[1] + b[3]) / 2,
        Math.max(b[2] - b[0], b[3] - b[1]) / 2 + 8,
      ))
        drawBump(ctx, o);
    if (l === 0) {
      if (lighting && light.alpha > 0.005) {
        drawWorldShadows(ctx, visible, projection, W, H, dpr, x, y, zoom, light);
        for (const p of streetProps)
          if (
            $('street-props').checked &&
            zoom >= 2.8 &&
            p.x >= b[0] &&
            p.x <= b[2] &&
            p.y >= b[1] &&
            p.y <= b[3]
          )
            drawPoleShadow(ctx, p, light);
      }
      drawServiceZones(ctx, serviceZones, b, zoom, projection.heightY / projection.groundY);
      if (mode !== 'interior' && zoom >= 2.8 && $('street-props').checked)
        for (const p of streetProps)
          if (p.x >= b[0] && p.x <= b[2] && p.y >= b[1] && p.y <= b[3])
            drawStreetProp(ctx, p, projection.heightY / projection.groundY);
      if (mode !== 'interior' && zoom >= 2.5 && trafficSignIndex)
        for (const o of nearby(
          trafficSignIndex,
          (b[0] + b[2]) / 2,
          (b[1] + b[3]) / 2,
          Math.max(b[2] - b[0], b[3] - b[1]) / 2 + 6,
        ))
          drawTrafficSign(ctx, o, projection.heightY / projection.groundY);
    }
    for (const o of signals.crossings) {
      if (o.l !== l || o.p[0] < b[0] || o.p[0] > b[2] || o.p[1] < b[1] || o.p[1] > b[3]) continue;
      if ($('detailed-roads').checked) drawCrosswalk(ctx, o);
      else {
        ctx.save();
        ctx.translate(...o.p);
        ctx.rotate(o.angle);
        ctx.fillStyle = '#e7e5d8';
        for (let j = -o.w / 2; j < o.w / 2 - 0.25; j += 0.85) ctx.fillRect(-1.5, j, 3, 0.42);
        ctx.restore();
      }
    }
    for (const o of signals.heads) {
      if (o.l !== l || o.p[0] < b[0] || o.p[0] > b[2] || o.p[1] < b[1] || o.p[1] > b[3]) continue;
      ctx.save();
      ctx.translate(...o.p);
      ctx.rotate(o.angle);
      ctx.fillStyle = '#e7e5d8';
      ctx.fillRect(-0.13, 0, 0.26, o.w / 2 - 0.2);
      ctx.translate(0, o.w / 2 + 0.9);
      ctx.fillStyle = '#171d20';
      ctx.fillRect(-0.65, -1.15, 1.3, 2.3);
      const active = phase(o.group, simTime, o.offset);
      for (const [i, color] of ['red', 'yellow', 'green'].entries()) {
        ctx.fillStyle =
          active === color
            ? { red: '#ff4c42', yellow: '#ffcf38', green: '#49ee78' }[color]
            : '#414a45';
        ctx.beginPath();
        ctx.arc(0, -0.75 + i * 0.75, 0.3, 0, 7);
        ctx.fill();
      }
      ctx.restore();
    }
    for (const o of visible.filter((o) => o.kind === 'rail' && o.l === l))
      drawTrack(ctx, o, zoom, textures.ballast);
    drawTrains(ctx, trains, l, b);
    if (l === 0) {
      // Mesinhas das fachadas no chão, antes de pessoas e veículos. Os toldos ficam acima da
      // cabeça e são desenhados depois de quem está no chão (abaixo).
      for (const { o, look } of storefronts)
        drawOutdoorTables(
          ctx,
          o.front,
          look,
          zoom,
          Number(o.id) || 0,
          weather.rain > 0.3 || !isOpen(look, worldSky.hour),
        );
    }
    drawPeople(ctx, people, l, b, zoom, weather.rain);
    for (const t of official.buses)
      if (
        t.drawL === l &&
        t.x >= b[0] - 12 &&
        t.x <= b[2] + 12 &&
        t.y >= b[1] - 12 &&
        t.y <= b[3] + 12
      ) {
        t.damageTime = simTime;
        if (lighting) drawObjectShadow(ctx, t.x, t.y, t.r.angle, 11, 2.6, 3.1, light);
        drawBus(ctx, t);
        if (!underDeck(t.x, t.y, t.l)) drawLine(ctx, t, zoom);
      }
    for (const t of traffic)
      if (t.drawL === l) {
        if (t.bus) {
          t.damageTime = simTime;
          if (lighting) drawObjectShadow(ctx, t.x, t.y, t.r.angle, 11, 2.6, 3.1, light);
          drawBus(ctx, t);
        } else
          drawVehicle(
            t.x,
            t.y,
            t.r.angle + (t.yaw || 0),
            t.color,
            t.moto,
            false,
            t.model,
            t.condition,
            t.l,
            t.livery,
            t.rider,
          );
      }
    if (mode === 'drive' && playerLevel === l)
      drawVehicle(
        x,
        y,
        a,
        pv.color,
        pv.moto,
        true,
        pv.model,
        condition,
        current?.l || 0,
        pv.livery,
        pv.moto ? PLAYER_RIDER : null,
      );
    if (parked && parkedLevel === l)
      drawVehicle(
        parked.x,
        parked.y,
        parked.a,
        '#e4b92f',
        false,
        false,
        'sedan',
        pv.owned ? condition : (ownState?.condition ?? condition),
        parked.road?.l || 0,
      );
    for (const o of abandoned)
      if ((o.road?.l || 0) === l)
        drawVehicle(
          o.x,
          o.y,
          o.a,
          o.color,
          isTwoWheel(o.model),
          false,
          o.model,
          o.condition,
          l,
          o.livery,
        );
    if (l === 0)
      for (const p of escapees) {
        if (p.x < b[0] || p.x > b[2] || p.y < b[1] || p.y > b[3]) continue;
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life / 2);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        drawPerson(ctx, p, Math.sin(p.phase) * 0.3, weather.rain, false);
        ctx.restore();
      }
    if ((mode === 'walk' || mode === 'interior') && l === 0) {
      if (lighting) drawObjectShadow(ctx, x, y, a, 0.75, 0.55, 1.65, light);
      drawPlayer(ctx, x, y, a, walkPhase, zoom);
    }
    if (l === 0) {
      // Toldos acima de quem está na calçada (os de fachadas viradas para cima ficam atrás do
      // telhado). Prédios depois de ruas, pessoas e veículos: quem passa atrás de uma casa some
      // debaixo do telhado deslocado pela câmera inclinada. Toldos de fachadas visíveis na frente.
      drawAwnings(true);
      for (const o of buildings) {
        if ((mode === 'interior' && room?.building === o) || o.invadesRoad) continue;
        // Dentro da estação a pé: o telhado fica translúcido para ver plataformas e trens.
        if (o.station && mode === 'walk' && nearBox(o.box, x, y, 0) && insidePoly([x, y], o.p)) {
          ctx.save();
          ctx.globalAlpha = 0.35;
          drawBuilding(o);
          ctx.restore();
        } else drawBuilding(o);
      }
      drawAwnings(false);
    }
  }
  // Etiquetas de entrada por cima dos toldos.
  for (const place of doors)
    drawDoor(
      ctx,
      place.interior.door,
      zoom,
      place.kind[0] === 'house'
        ? (housing.contracts[place.id]
            ? 'SUA CASA'
            : place.offer === 'rent'
              ? 'ALUGA-SE'
              : 'VENDE-SE') + ' · E'
        : undefined,
    );
  ctx.save();
  ctx.beginPath();
  ctx.rect(b[0] - 100, b[1] - 100, b[2] - b[0] + 200, b[3] - b[1] + 200);
  boundary.ring.forEach(([X, Y], i) => (i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y)));
  ctx.closePath();
  ctx.fillStyle = '#14221e66';
  ctx.fill('evenodd');
  ctx.restore();
  ctx.setLineDash([4, 3]);
  line(ctx, { p: boundary.ring }, '#f2bc55', 0.6);
  ctx.setLineDash([]);
  for (const e of exits) {
    if (Math.hypot(e.x - x, e.y - y) > Math.max(W, H) / zoom) continue;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);
    ctx.fillStyle = '#f1b643';
    ctx.fillRect(-0.6, -e.w / 2, 1.2, e.w);
    ctx.fillStyle = '#252a2b';
    for (let i = -e.w / 2; i < e.w / 2 - 1; i += 2) ctx.fillRect(-0.6, i, 1.2, 1);
    ctx.restore();
    ctx.save();
    ctx.translate(e.x, e.y - 7);
    ctx.scale(1 / zoom, 1 / zoom);
    ctx.font = 'bold 12px system-ui';
    ctx.textAlign = 'center';
    let w = Math.max(112, ctx.measureText(e.name).width + 20);
    ctx.fillStyle = '#182820';
    ctx.fillRect(-w / 2, -34, w, 34);
    ctx.strokeStyle = '#f2bc55';
    ctx.lineWidth = 1;
    ctx.strokeRect(-w / 2, -34, w, 34);
    ctx.fillStyle = '#fff';
    ctx.fillText(e.name, 0, -19);
    ctx.fillStyle = '#f2bc55';
    ctx.fillText('EM BREVE', 0, -5);
    ctx.restore();
  }
  drawStops(ctx, official.stops, b, zoom);
  if (zoom >= 2) {
    const nearby = [];
    for (let i = Math.floor(b[0] / 250); i <= Math.floor(b[2] / 250); i++)
      for (let j = Math.floor(b[1] / 250); j <= Math.floor(b[3] / 250); j++)
        for (const o of placeTiles.get(i + ',' + j) || [])
          if (o.p[0] >= b[0] && o.p[0] <= b[2] && o.p[1] >= b[1] && o.p[1] <= b[3]) nearby.push(o);
    const labels = [];
    for (const o of nearby
      .filter((o) => room?.place !== o && (!o.roofSign || zoom < 2.8))
      .sort((a, b) => Math.hypot(a.p[0] - x, a.p[1] - y) - Math.hypot(b.p[0] - x, b.p[1] - y))
      .slice(0, 70)) {
      ctx.save();
      ctx.translate(...o.p);
      ctx.scale(1 / zoom, 1 / zoom);
      ctx.fillStyle = '#182820';
      ctx.strokeStyle = o.kind[2];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = o.kind[2];
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.kind[3], 0, 0);
      if (
        zoom >= 4 &&
        !labels.some(
          (p) => Math.abs(p[0] - o.p[0]) * zoom < 130 && Math.abs(p[1] - o.p[1]) * zoom < 25,
        )
      ) {
        ctx.font = '11px system-ui';
        const display = signage(o).name;
        const name = display.length > 32 ? display.slice(0, 30) + '…' : display;
        let w = ctx.measureText(name).width;
        ctx.fillStyle = '#14221ee8';
        ctx.fillRect(-w / 2 - 4, -27, w + 8, 16);
        ctx.fillStyle = '#fff';
        ctx.fillText(name, 0, -19);
        labels.push(o.p);
      }
      ctx.restore();
    }
  }
  if (zoom > 2) {
    // Nomes de rua como num mapa: tamanho fixo na tela, ao longo da via, com contorno.
    const px = 1 / zoom;
    ctx.save();
    ctx.font = `600 ${12.5 * px}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    let names = new Set();
    for (const o of visible.filter((o) => o.kind === 'road')) {
      if (!o.t.name || names.has(o.t.name) || o.p.length < 2) continue;
      const i = Math.max(1, Math.floor(o.p.length / 2)),
        p = o.p[i - 1],
        q = o.p[i],
        len = Math.hypot(q[0] - p[0], q[1] - p[1]),
        mx = (p[0] + q[0]) / 2,
        my = (p[1] + q[1]) / 2;
      const width = ctx.measureText(o.t.name).width;
      if (len < width * 0.6 || Math.hypot(mx - x, my - y) < 8 || Math.hypot(mx - x, my - y) > 180)
        continue;
      let ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
      if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI; // sempre de pé
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);
      ctx.lineWidth = 3.5 * px;
      ctx.strokeStyle = 'rgba(30,34,34,0.85)';
      ctx.strokeText(o.t.name, 0, 0);
      ctx.fillStyle = '#f1f0e8';
      ctx.fillText(o.t.name, 0, 0);
      ctx.restore();
      names.add(o.t.name);
    }
    ctx.restore();
  }
  if (relief && $('relief-mode').value === 'topo') drawContours(ctx, relief, zoom); // Draw upright markers after the world, above roofs and vehicles.
  if (mode !== 'interior') {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintSky(ctx, W, H, worldSky);
    ctx.restore();
    if (worldSky.lamps) {
      const strength = worldSky.dark;
      for (const p of streetProps)
        if (
          $('street-props').checked &&
          p.type === 'lamp' &&
          p.x >= b[0] &&
          p.x <= b[2] &&
          p.y >= b[1] &&
          p.y <= b[3]
        )
          lampGlow(ctx, p.x, p.y, 7, strength);
      for (const z of serviceZones)
        if (
          z.type === 'fuel' &&
          z.center[0] >= b[0] &&
          z.center[0] <= b[2] &&
          z.center[1] >= b[1] &&
          z.center[1] <= b[3]
        )
          lampGlow(ctx, ...z.center, 8, strength);
      if (zoom >= 3)
        for (const o of visible)
          if (o.kind === 'building' && !o.canopy)
            windowGlow(ctx, o, roofLift(o, projection), strength);
      for (const t of [...traffic, ...official.buses])
        if (t.x >= b[0] && t.x <= b[2] && t.y >= b[1] && t.y <= b[3] && !underDeck(t.x, t.y, t.l)) {
          const [L, W] = t.bus ? [11, 2.6] : vehicleSize(t.model);
          drawWetReflection(ctx, t.x, t.y, t.r?.angle || 0, weather.wet, strength);
          headlight(ctx, t.x, t.y, t.r?.angle || 0, L, W, strength);
        }
      if (mode === 'drive' && !underDeck(x, y, current?.l || 0)) {
        drawWetReflection(ctx, x, y, a, weather.wet, strength);
        headlight(ctx, x, y, a, 4.55, 1.82, strength);
      }
    }
  }
  if (mode !== 'interior') {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintWeather(ctx, W, H, weather);
    ctx.restore();
  }
  if ($('show-hitboxes').checked) {
    for (const t of [...traffic, ...official.buses])
      if (t.x >= b[0] && t.x <= b[2] && t.y >= b[1] && t.y <= b[3])
        if (!underDeck(t.x, t.y, t.l)) drawCollisionBox(ctx, t, zoom);
    if (mode === 'drive' && !underDeck(x, y, current?.l || 0))
      drawCollisionBox(ctx, { x, y, a, l: current?.l || 0 }, zoom);
    else if (parked) drawCollisionBox(ctx, parked, zoom);
  }
  if ($('show-damage-markers').checked) {
    const visibleCar = (t) => t.x >= b[0] && t.x <= b[2] && t.y >= b[1] && t.y <= b[3];
    for (const t of [...traffic, ...official.buses]) {
      if (!t.condition || t.condition.health >= 100 || !visibleCar(t) || underDeck(t.x, t.y, t.l))
        continue;
      const [length, width] = t.bus ? [11, 2.6] : vehicleSize(t.model);
      drawDamageMarker(ctx, t.x, t.y, zoom, t.condition, { length, width, angle: t.r?.angle || 0 });
    }
    if (mode === 'drive' && !underDeck(x, y, current?.l || 0))
      drawDamageMarker(ctx, x, y, zoom, condition, { angle: a, owned: true });
    else if (parked && visibleCar(parked))
      drawDamageMarker(ctx, parked.x, parked.y, zoom, condition, { angle: parked.a, owned: true });
  }
  ctx.restore();
  if (lighting && worldSky.day > 0.85) drawAmbientLight(ctx, W, H);
  if ($('show-mini').checked) {
    const local = new Set(),
      poi = [];
    for (let i = Math.floor((x - 160) / 250); i <= Math.floor((x + 160) / 250); i++)
      for (let j = Math.floor((y - 160) / 250); j <= Math.floor((y + 160) / 250); j++) {
        for (const o of tiles.get(i + ',' + j) || [])
          if (o.kind === 'road' || o.kind === 'rail') local.add(o);
        for (const o of placeTiles.get(i + ',' + j) || []) poi.push(o);
      }
    const items = [...local];
    drawRadar(ctx, {
      W,
      H,
      x,
      y,
      a,
      roads: items.filter((o) => o.kind === 'road'),
      rails: items.filter((o) => o.kind === 'rail'),
      places: poi,
      stations,
      stops: official.stops,
      parked,
      route: gpsRoute,
      target: gpsTarget?.p,
      rect: radarRect,
    });
  }
}
function refreshGPS() {
  if (!gpsTarget || !gpsGraph) return;
  gpsRoute = findGPS(gpsGraph, [x, y], gpsTarget.p, mode === 'drive' ? (current?.l ?? 0) : 0);
  gpsRemaining = gpsRoute?.distance ?? null;
  syncGPS();
}
function syncGPS() {
  const msg = gpsTarget
    ? gpsTarget.name +
      ' · ' +
      (gpsRemaining === null
        ? 'Sem rota disponível'
        : gpsRemaining >= 1000
          ? (gpsRemaining / 1000).toFixed(2) + ' km'
          : Math.round(gpsRemaining) + ' m')
    : 'Clique no mapa para escolher o destino';
  $('gps-info').textContent = msg;
  $('gps-hud').textContent = gpsTarget ? 'GPS · ' + msg : '';
  $('clear-destination').disabled = !gpsTarget;
}
function clearDestination() {
  gpsTarget = null;
  gpsRoute = null;
  gpsRemaining = null;
  syncGPS();
}
function selectDestination(p) {
  if (!boundary.inside(...p)) {
    say('Destino fora do mapa');
    return;
  }
  const filter = $('map-category').value;
  let best = null,
    d = Math.min(35, 18 / mapView.zoom);
  const candidates = [
    ...places.filter((o) => filter === 'all' || o.kind[0] === filter),
    ...(filter === 'all' || filter === 'transport' ? [...stations, ...official.stops] : []),
  ];
  for (const o of candidates) {
    const n = Math.hypot(o.p[0] - p[0], o.p[1] - p[1]);
    if (n < d) {
      best = o;
      d = n;
    }
  }
  gpsTarget = { p: best?.p || p, name: best?.name || 'Destino marcado' };
  refreshGPS();
}
function updateGPS(dt) {
  if (!gpsTarget) return;
  gpsClock += dt;
  if (gpsClock < 1.25) return;
  gpsClock = 0;
  if (gpsRoute) {
    const d = routeDistance(gpsRoute.points, x, y);
    gpsRemaining = d.remaining;
    if (Math.hypot(x - gpsRoute.target[0], y - gpsRoute.target[1]) < 12) {
      clearDestination();
      say('Você chegou ao destino');
      return;
    }
    if (d.off > 20) refreshGPS();
    else syncGPS();
  } else refreshGPS();
}
function mapBounds() {
  return boundary.ring.reduce(
    (b, p) => [
      Math.min(b[0], p[0]),
      Math.min(b[1], p[1]),
      Math.max(b[2], p[0]),
      Math.max(b[3], p[1]),
    ],
    [Infinity, Infinity, -Infinity, -Infinity],
  );
}
function syncMap() {
  $('map-zoom').textContent = mapView ? mapView.zoom.toFixed(2) + '×' : '';
}
function openMap() {
  if (!ready) return;
  setSettings(false);
  clearInputs();
  mapView = fitMap(mapBounds(), c.clientWidth, c.clientHeight);
  $('map-toolbar').hidden = false;
  $('hud').hidden = true;
  $('controls').hidden = true;
  $('right').hidden = true;
  $('top-tools').hidden = true;
  c.style.cursor = 'grab';
  syncMap();
}
function closeMap() {
  mapView = null;
  drag = null;
  keys.clear();
  $('map-toolbar').hidden = true;
  $('hud').hidden = false;
  $('top-tools').hidden = false;
  syncControls();
  c.style.cursor = '';
}
function toggleMap() {
  mapView ? closeMap() : openMap();
}
function mapZoom(f, px = 0, py = 0) {
  if (!mapView) return;
  zoomMap(mapView, f, px, py);
  syncMap();
}
function renderMap(W, H) {
  const m = mapView,
    z = m.zoom,
    b = [m.x - W / 2 / z, m.y - H / 2 / z, m.x + W / 2 / z, m.y + H / 2 / z];
  ctx.fillStyle = '#192c25';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-m.x, -m.y);
  path(ctx, { p: boundary.ring }, true);
  ctx.fillStyle = '#566d50';
  ctx.fill();
  if (relief && $('relief-mode').value !== 'off') drawShade(ctx, relief);
  const visible = (o) => o.box[0] < b[2] && o.box[2] > b[0] && o.box[1] < b[3] && o.box[3] > b[1];
  for (const o of greens)
    if (visible(o)) {
      path(ctx, o, true);
      ctx.fillStyle = '#3d754b';
      ctx.fill();
    }
  if (z > 0.6)
    for (const o of buildings)
      if (visible(o)) {
        path(ctx, o, true);
        ctx.fillStyle = '#a49f8e';
        ctx.fill();
      }
  for (const l of layers) {
    const rr = roads.filter((o) => o.l === l && visible(o));
    for (const o of rr) line(ctx, o, '#a8ad9e', Math.max(o.w + 1.4, 1.6 / z));
    for (const o of rr) line(ctx, o, '#495653', Math.max(o.w, 0.8 / z));
  }
  for (const o of rails) if (visible(o)) line(ctx, o, '#c6a36a', Math.max(1.8, 1.3 / z));
  path(ctx, { p: boundary.ring }, true);
  ctx.strokeStyle = '#f4c76a';
  ctx.lineWidth = 2 / z;
  ctx.stroke();
  if (z > 0.25) {
    ctx.font = 11 / z + 'px system-ui';
    ctx.fillStyle = '#eee';
    ctx.textAlign = 'center';
    const named = new Set();
    for (const o of roads) {
      if (!visible(o) || !o.t.name || named.has(o.t.name)) continue;
      const p = o.p[Math.floor(o.p.length / 2)];
      if (z < 1 && o.w < 8) continue;
      ctx.fillText(o.t.name, p[0], p[1] - 3 / z);
      named.add(o.t.name);
    }
  }
  const filter = $('map-category').value,
    occupied = new Set();
  const visiblePoint = (p) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];
  const add = (p, type, name, color, size = 18, force = false) => {
    if (!visiblePoint(p)) return;
    const cell = Math.floor(((p[0] - b[0]) * z) / 30) + ':' + Math.floor(((p[1] - b[1]) * z) / 30);
    if (!force && occupied.has(cell)) return;
    occupied.add(cell);
    drawMapIcon(ctx, p, z, type, z >= 1.5 ? name.slice(0, 32) : '', color, size);
  };
  if (filter === 'all' || filter === 'transport') {
    for (const s of stations) add(s.p, 'station', s.name, '#a4ceff', 19);
    if (z > 0.18) for (const s of official.stops) add(s.p, 'bus', s.name, '#74c5ff', 16);
  }
  if (filter !== 'transport')
    for (const o of places) {
      if (o.kind[0] === 'station' || (filter !== 'all' && o.kind[0] !== filter)) continue;
      add(o.p, o.kind[0], o.name, o.kind[2]);
    }
  const districtAlpha = districtLabelOpacity(z, fitMap(mapBounds(), W, H).zoom);
  if (districtAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = districtAlpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.max(17, Math.min(32, W * 0.032)) / z + 'px system-ui';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5 / z;
    ctx.strokeStyle = '#17251f';
    ctx.fillStyle = '#fff2c9';
    for (const d of districts) {
      if (!visiblePoint(d.p)) continue;
      ctx.strokeText(d.name.toUpperCase(), ...d.p);
      ctx.fillText(d.name.toUpperCase(), ...d.p);
    }
    ctx.restore();
  }
  drawGPSRoute(ctx, gpsRoute?.points, z);
  if (gpsTarget) {
    ctx.save();
    ctx.fillStyle = '#c892ff';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2 / z;
    ctx.beginPath();
    ctx.arc(...gpsTarget.p, 7 / z, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (parked) drawMapIcon(ctx, [parked.x, parked.y], z, 'car', 'Seu carro', '#67c7ff', 22);
  drawMapIcon(ctx, [x, y], z, 'player', 'Você', '#f9d34b', 22);
  ctx.restore();
}
c.addEventListener('pointerdown', (e) => {
  if (!mapView || e.button !== 0) return;
  c.setPointerCapture(e.pointerId);
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    startX: e.clientX,
    startY: e.clientY,
    moved: false,
  };
  c.style.cursor = 'grabbing';
});
c.addEventListener('pointermove', (e) => {
  if (!mapView || drag?.id !== e.pointerId) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 7) return;
  drag.moved = true;
  panMap(mapView, e.clientX - drag.x, e.clientY - drag.y);
  drag.x = e.clientX;
  drag.y = e.clientY;
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
  c.addEventListener(event, (e) => {
    if (drag?.id === e.pointerId) {
      if (event === 'pointerup' && mapView && !drag.moved) {
        const r = c.getBoundingClientRect();
        selectDestination(
          mapClick(mapView, r.width, r.height, e.clientX - r.left, e.clientY - r.top),
        );
      }
      drag = null;
      c.style.cursor = mapView ? 'grab' : '';
    }
  });
const clearStick = bindStick($('stick'), $('stick-knob'), (v) => {
  stick = v;
});
let padBrake = false,
  padGas = false;
const clearSecondary = bindSecondary(
  $('pad-b'),
  () => mode,
  (held) => {
    padBrake = held;
  },
  () => {
    if (ready && !mapView && !settingsOpen) cancelAction();
  },
);
function clearInputs() {
  keys.clear();
  clearStick();
  clearSecondary();
  padGas = false;
}
function syncControls() {
  const hidden = menuOpen || loading || !!mapView || settingsOpen || !$('show-controls').checked;
  $('controls').hidden = hidden;
  $('right').hidden = hidden;
}
function setSettings(open) {
  settingsOpen = open;
  $('settings').hidden = !open;
  clearInputs();
  syncControls();
}
function openHouse(p) {
  houseSelected = p;
  clearInputs();
  $('housing-panel').hidden = false;
  $('housing-name').textContent = p.name;
  $('housing-detail').textContent =
    Math.round(p.area) +
    ' m² · ' +
    p.size +
    ' · ' +
    (housing.contracts[p.id]
      ? 'Seu imóvel'
      : p.offer === 'rent'
        ? money(p.rent) + '/mês'
        : money(p.price));
  $('housing-buy').hidden = !!housing.contracts[p.id];
  $('housing-buy').textContent = p.offer === 'rent' ? 'Alugar' : 'Comprar';
  $('housing-store').hidden = !(
    housing.contracts[p.id] &&
    parked &&
    !housing.garage &&
    Math.hypot(parked.x - p.p[0], parked.y - p.p[1]) < 18
  );
  $('housing-retrieve').hidden = housing.garage?.id !== p.id;
  $('housing-message').textContent = 'Saldo: ' + money(housing.cash);
}
function closeHouse() {
  houseSelected = null;
  $('housing-panel').hidden = true;
  clearInputs();
}
$('housing-close').onclick = closeHouse;
$('housing-open').onclick = () => {
  const p =
    room?.place?.kind[0] === 'house'
      ? room.place
      : houses.find((p) => Math.hypot(x - p.p[0], y - p.p[1]) < 3);
  if (p) openHouse(p);
  else say('Aproxime-se de uma casa anunciada');
};
$('housing-buy').onclick = () => {
  const p = houseSelected;
  if (!p) return;
  const error = acquire(housing, p);
  if (error) {
    $('housing-message').textContent = error;
    return;
  }
  saveHousing();
  openHouse(p);
};
$('housing-store').onclick = () => {
  const p = houseSelected;
  if (!p || !parked || Math.hypot(parked.x - p.p[0], parked.y - p.p[1]) >= 18) return;
  if (
    storeCar(housing, p.id, {
      x: parked.x,
      y: parked.y,
      a: parked.a,
      condition: { ...condition },
      liters: fuel.liters,
    })
  ) {
    parked = null;
    saveHousing();
    openHouse(p);
  }
};
$('housing-retrieve').onclick = () => {
  const p = houseSelected,
    car = housing.garage?.car;
  if (!p || !car || housing.garage.id !== p.id) return;
  const road = nearest(car.x, car.y, null).s;
  if (
    !road ||
    road.l !== 0 ||
    [...traffic, ...official.buses].some((t) =>
      boxesOverlap(vehicleBox({ ...car, l: 0 }), vehicleBox(t)),
    )
  ) {
    $('housing-message').textContent = 'Saída da garagem ocupada · tente novamente';
    return;
  }
  retrieveCar(housing, p.id);
  parked = { x: car.x, y: car.y, a: car.a, road };
  condition = vehicleCondition(car.condition);
  fuel = fuelState({ liters: car.liters });
  saveHousing();
  openHouse(p);
};
window.addEventListener('pagehide', saveHousing);
function actionState() {
  return contextAction({
    mode,
    refueling,
    repairing,
    fuel: !!currentFuelStation() && Math.abs(v) < 0.25,
    repair: !!currentWorkshop() && Math.abs(v) < 0.25,
    board: mode === 'walk' && rideOptions(official.buses, trains, x, y).length > 0,
  });
}
function primaryAction() {
  if (!ready || settingsOpen || mapView) return;
  switch (actionState()) {
    case 'stopFuel':
    case 'fuel':
      toggleRefuel();
      break;
    case 'stopRepair':
    case 'repair':
      toggleRepair();
      break;
    case 'request':
      requestStop();
      break;
    case 'board':
      boardRide();
      break;
    case 'interact':
      interact();
      break;
    default:
      say('Use o analógico para dirigir');
  }
}
function cancelAction() {
  if (refueling) stopRefuel('Abastecimento encerrado');
  else if (repairing) stopRepair('Reparo encerrado');
  else if (mode === 'ride' && requested) {
    requested = false;
    say('Parada cancelada');
  } else if (mode === 'interior') interact();
  else clearInputs();
}
let controlClock = 0;
function updateControls(dt) {
  controlClock += dt;
  if (controlClock < 0.15) return;
  controlClock = 0;
  const labels = {
    stopFuel: 'Parar',
    fuel: 'Abastecer',
    stopRepair: 'Parar',
    repair: 'Reparar',
    request: 'Parada',
    board: 'Embarcar',
    interact: mode === 'interior' ? 'Sair' : 'Entrar',
    none: 'Ação',
  };
  $('action-label').textContent = labels[actionState()];
  const brakeMode = secondaryAction(mode) === 'brake';
  $('pad-b').setAttribute('aria-label', brakeMode ? 'B · Segure para frear' : 'B · Cancelar');
  if (!brakeMode && padBrake) clearSecondary();
  $('run').hidden = mode !== 'walk' && mode !== 'interior';
  $('pad-y').disabled = mode === 'ride' || mode === 'interior';
  $('x-label').textContent = mode === 'drive' ? 'Acelerar' : 'Interagir';
  $('b-label').textContent = brakeMode ? 'Freio · Ré' : 'Cancelar';
  if (mode !== 'drive' && padGas) padGas = false;
}
$('settings-open').onclick = () => setSettings(!settingsOpen);
$('settings-close').onclick = () => setSettings(false);
$('show-controls').onchange = () => {
  clearInputs();
  syncControls();
};
$('control-opacity').oninput = (e) =>
  document.body.style.setProperty('--pad-opacity', Number(e.target.value) / 100);
$('pad-a').onclick = primaryAction;
// X: dirigindo, segure para acelerar; a pé, interage.
bindHold(
  $('pad-x'),
  () => mode === 'drive' && !mapView && !settingsOpen,
  (held) => {
    padGas = held;
  },
);
$('pad-x').onclick = (e) => {
  if (mode === 'drive' || mapView || settingsOpen) return e.preventDefault();
  interact();
};
$('pad-y').onclick = () => {
  if (!mapView && !settingsOpen) toggleCar();
};
// Minimapa: desenhado no canvas na área que o CSS reserva em #radar-slot.
let radarRect = null;
function updateRadarRect() {
  const slot = $('radar-slot').getBoundingClientRect(),
    box = c.getBoundingClientRect();
  radarRect = slot.width
    ? { x: slot.left - box.left, y: slot.top - box.top, size: Math.min(slot.width, slot.height) }
    : null;
}
updateRadarRect();
new ResizeObserver(updateRadarRect).observe($('radar-slot'));
addEventListener('resize', updateRadarRect);
// Tela cheia: botão nas ferramentas e opção de entrar automaticamente ao jogar.
const touchScreen = matchMedia('(pointer: coarse)').matches;
$('fullscreen').hidden = !fullscreenSupported();
$('fullscreen-hint').hidden = fullscreenSupported() || !touchScreen;
$('auto-fullscreen').checked =
  fullscreenSupported() && autoFullscreenPreference(localStorage, touchScreen);
$('auto-fullscreen').disabled = !fullscreenSupported();
$('auto-fullscreen').onchange = () =>
  saveAutoFullscreen(localStorage, $('auto-fullscreen').checked);
$('fullscreen').onclick = () => void toggleFullscreen();
onFullscreenChange(document, () => {
  const on = isFullscreen();
  $('fullscreen').toggleAttribute('data-active', on);
  $('fullscreen').setAttribute('aria-label', on ? 'Sair da tela cheia' : 'Tela cheia');
  $('fullscreen').title = on ? 'Sair da tela cheia' : 'Tela cheia';
  updateRadarRect();
});
// O calendário do jogo começa na estação real de São Paulo no dia em que a página abriu.
const startSeason = seasonOfDate(new Date());
const pressed = (...k) => k.some((i) => keys.has(i));
const radio = new VehicleRadio(new Audio(), (s) => {
  $('radio-station').textContent = s.name;
  $('radio-track').textContent =
    s.message || s.title || (!s.count ? 'Adicione músicas ao jogo' : '');
  $('radio-volume').value = Math.round(s.volume * 100);
  for (const id of ['radio-prev', 'radio-next', 'radio-toggle']) $(id).disabled = !s.count;
  $('radio-panel').toggleAttribute('data-off', s.name === 'Desligado');
});
void radio.load();
$('radio-prev').onclick = () => radio.cycle(-1);
$('radio-next').onclick = () => radio.cycle(1);
$('radio-toggle').onclick = () => radio.toggle();
$('radio-expand').onclick = () => {
  const open = $('radio-extra').hidden;
  $('radio-extra').hidden = !open;
  $('radio-expand').setAttribute('aria-expanded', String(open));
};
$('radio-volume').oninput = () => radio.setVolume(Number($('radio-volume').value) / 100);
document.addEventListener('pointerdown', () => radio.unlock(), { passive: true });
document.addEventListener('keydown', () => radio.unlock());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) radio.setActive(false);
});
function frame(now) {
  const radioActive =
    ready &&
    !menuOpen &&
    !loading &&
    !document.hidden &&
    !mapView &&
    !settingsOpen &&
    !houseSelected &&
    (mode === 'drive' || (mode === 'ride' && ride?.bus));
  $('radio-panel').hidden = !radioActive;
  radio.setMaster(audio.volumes.master, audio.enabled);
  radio.setActive(!!radioActive);
  const started = performance.now();
  let dt = Math.max(0, Math.min(0.08, (now - last) / 1000));
  last = now;
  if (menuOpen || loading || document.hidden) {
    audio.silence();
    requestAnimationFrame(frame);
    return;
  }
  if (mapView || settingsOpen || houseSelected) {
    audio.silence();
    if (now - perfClock > 66) {
      render();
      perfClock = now;
    }
    requestAnimationFrame(frame);
    return;
  }
  if (ready) {
    audioThrottle = 0;
    dayTime += dt;
    const expired = advanceHousing(housing, dt);
    if (expired.length) {
      saveHousing();
      say('Aluguel vencido · contrato encerrado');
    }
    stepWeather(weather, dt, $('weather-mode').value, {
      seconds: dayTime,
      season: $('season-mode').value === 'auto' ? undefined : $('season-mode').value,
      startSeason,
    });
    updateTraffic(dt);
    updateEscapees(dt);
    if (mode === 'interior') {
      stepInterior(dt);
    } else if (mode === 'ride') {
      stepRide();
    } else if (mode === 'walk') {
      stepWalk(dt);
    } else if (repairing) {
      v = 0;
      if (!currentWorkshop()) stopRepair('Reparo interrompido');
      else if (repairVehicle(condition, dt) >= 100) stopRepair('Veículo reparado!');
    } else if (refueling) {
      v = 0;
      if (!canRefuel(mode, v, current?.l || 0, currentFuelStation()))
        stopRefuel('Abastecimento interrompido');
      else {
        fillFuel(fuel, dt);
        if (fuel.liters >= TANK - 0.001) {
          fuel.liters = TANK;
          stopRefuel('Tanque cheio!');
        }
      }
    } else {
      const oldX = x,
        oldY = y,
        roadSlope = grade(terrain, x, y, a, current?.l || 0);
      const oldAngle = a;
      let off = null;
      if (surface !== 'road') v = sidewalkDrag(v, dt);
      let throttle = Math.max(
          -1,
          Math.min(
            1,
            // no toque: X acelera; o analógico só esterça
            Number(pressed('ArrowUp', 'KeyW')) -
              Number(pressed('ArrowDown', 'KeyS')) +
              Number(padGas),
          ),
        ),
        steer = Math.max(
          -1,
          Math.min(
            1,
            Number(pressed('ArrowRight', 'KeyD')) - Number(pressed('ArrowLeft', 'KeyA')) + stick.x,
          ),
        );
      // B: freia; parado (ou já de ré) e ainda segurando B, engata a ré
      let braking = pressed('Space') || padBrake;
      if (padBrake && !padGas && v <= 0.4) {
        throttle = -1;
        braking = false;
      }
      if (fuel.liters <= 0.00001 && pv.model !== 'bike') throttle = 0;
      throttle *= powerFactor(condition);
      audioThrottle = throttle;
      v = playerSpeed(v, throttle, braking, dt, roadSlope, handling(pv.model));
      if (startHold) {
        if (throttle !== 0) startHold = false;
        else v = 0;
      }
      a +=
        steer *
        (Math.abs(v) < 0.3 ? 1 : Math.min(1, Math.abs(v) / 3) * Math.sign(v)) *
        handling(pv.model).steer *
        dt;
      crossBump(x, y, x + Math.cos(a) * v * dt, y + Math.sin(a) * v * dt, now);
      let X = x + Math.cos(a) * v * dt,
        Y = y + Math.sin(a) * v * dt,
        n = nearest(X, Y, current, x, y),
        service = serviceRoad(serviceZones, X, Y),
        hitVehicle = null;
      if (service && !pumpBlocked(serviceZones, X, Y) && (n.s?.l ?? current?.l) === 0 && n.d > 0.15)
        n = { s: service, d: 0 };
      hitVehicle = movingCollision(
        { x, y, a: oldAngle, l: current?.l || 0, model: pv.model },
        { x: X, y: Y, a, l: n.s?.l ?? current?.l ?? 0, model: pv.model },
        [...traffic, ...official.buses],
      );
      if (!boundary.inside(X, Y) || crossesExit(boundary, [x, y], [X, Y]).length) {
        const hit = boundary.crossings([x, y], [X, Y])[0];
        notice = (hit?.name || 'Nova região') + ' — Em breve';
        noticeUntil = now + 2200;
        v = 0;
      } else if (pumpBlocked(serviceZones, X, Y) && current?.l === 0) {
        crash(v, now);
        v = 0;
      } else if (hitVehicle) {
        crash(v, now, hitVehicle.x - x, hitVehicle.y - y, hitVehicle);
        a = oldAngle;
        v = 0;
      } else if (n.d <= 0.15 && busOnly(n.s.t) && !busOnly(current?.t)) {
        // pista exclusiva do terminal: carro particular para na entrada
        v = 0;
        say('Terminal de ônibus · entrada só para ônibus');
      } else if (n.d <= 0.15) {
        x = X;
        y = Y;
        current = n.s;
        if (surface !== 'road') {
          v = surfaceBump(v, surface, 'road').speed;
          surface = 'road';
          audio.event('curb', 0.5);
        }
      } else if ((off = offroadMove(X, Y))) {
        // Calçada e terreno (grama, terra): pode andar, com solavanco e velocidade limitada.
        // Prédios e trilhos são colisão; pedestre só faz o carro parar.
        if (off.blocked === 'person') v = 0;
        else if (off.blocked === 'water') {
          v = 0;
          say('Rio · passe pela ponte');
        } else if (off.blocked === 'terminal') {
          v = 0;
          say('Terminal de ônibus · entrada só para ônibus');
        } else if (off.blocked) {
          crash(v, now);
          v = 0;
        } else {
          x = X;
          y = Y;
          if (off.s) current = off.s;
          if (off.kind !== surface) {
            const bump = surfaceBump(v, surface, off.kind);
            v = bump.speed;
            audio.event('curb', Math.abs(v));
            if (bump.damage > 0 && now - lastImpact > 900) {
              scrapeDamage(condition, bump.damage * 0.4, 'front');
              lastImpact = now;
              say(
                (off.kind === 'sidewalk' ? 'Subiu na calçada' : 'Saiu da pista') +
                  ' · condição ' +
                  Math.round(condition.health) +
                  '%',
              );
              saveFuel();
            }
            surface = off.kind;
          }
        }
      } else {
        let nx = nearest(X, y, current, x, y),
          ny = nearest(x, Y, current, x, y);
        if (
          nx.d <= 0.15 &&
          !movingCollision(
            { x, y, a: oldAngle, l: current?.l || 0 },
            { x: X, y, a, l: nx.s?.l ?? current?.l ?? 0 },
            [...traffic, ...official.buses],
          ) &&
          boundary.inside(X, y) &&
          !crossesExit(boundary, [x, y], [X, y]).length
        ) {
          x = X;
          current = nx.s;
          v *= 0.8;
        } else if (
          ny.d <= 0.15 &&
          !movingCollision(
            { x, y, a: oldAngle, l: current?.l || 0 },
            { x, y: Y, a, l: ny.s?.l ?? current?.l ?? 0 },
            [...traffic, ...official.buses],
          ) &&
          boundary.inside(x, Y) &&
          !crossesExit(boundary, [x, y], [x, Y]).length
        ) {
          y = Y;
          current = ny.s;
          v *= 0.8;
        } else {
          crash(v, now);
          v = 0;
        }
      }
      updateFuel(dt, oldX, oldY, throttle, roadSlope);
    }
    fuelSaveClock += dt;
    if (fuelSaveClock >= 5) {
      fuelSaveClock = 0;
      saveFuel();
      saveHousing();
    }
    audio.update({
      mode,
      ownVehicle:
        mode === 'ride' ? (ride?.bus ? { bus: true } : { train: true }) : { model: pv.model },
      speed: mode === 'ride' ? ride?.speed || 0 : v,
      throttle: audioThrottle,
      fuel: fuel.liters,
      health: condition.health,
      refueling,
      repairing,
      brake: pressed('Space') || padBrake,
      rain: weather.rain,
      thunder: weather.thunder,
      night: worldSky.lamps,
      x,
      y,
      traffic: [
        ...traffic,
        ...official.buses.filter((t) => t !== ride),
        ...trains
          .filter((t) => t !== ride)
          .map((t) => ({ ...railPosition(t.route, t.d), speed: t.speed, train: true })),
      ],
    });
    updateFuelHud(dt);
    updateRidePanel(dt);
    updateControls(dt);
    updateGPS(dt);
    hudClock += dt;
    if (hudClock >= 0.15) {
      hudClock = 0;
      $('mode').textContent = repairing
        ? '🔧 Reparando'
        : refueling
          ? '⛽ Abastecendo'
          : mode === 'interior'
            ? 'Interior · ' + room.place.name
            : mode === 'ride'
              ? 'No transporte público'
              : mode === 'walk'
                ? 'A pé · ' +
                  (parked ? Math.round(Math.hypot(x - parked.x, y - parked.y)) + ' m do carro' : '')
                : 'Dirigindo';
      $('speed').textContent = Math.round(Math.abs(v) * 3.6) + ' km/h';
      const elev = altitude(terrain, x, y),
        slope = grade(terrain, x, y, a, mode === 'walk' ? 0 : current?.l || 0);
      const inc = $('incline');
      if (slope === null || elev === null || mode === 'interior' || mode === 'ride')
        inc.hidden = true;
      else {
        const level = inclineLevel(slope);
        inc.hidden = level === 'flat';
        inc.className = 'incline-' + level;
        inc.textContent = (slope > 0 ? '▲ ' : '▼ ') + Math.round(Math.abs(slope) * 100) + '%';
        inc.title = slope > 0 ? 'Subida' : 'Descida';
      }
      $('elevation').textContent =
        elev === null
          ? 'Relevo não importado'
          : 'Solo: ' +
            Math.round(elev) +
            ' m · ' +
            (slope === null
              ? 'nível elevado/subterrâneo'
              : 'Inclinação: ' + (slope >= 0 ? '+' : '') + (slope * 100).toFixed(1) + '%');
      $('street').textContent =
        now < noticeUntil
          ? notice
          : mode === 'interior'
            ? 'Explore o local · E na saída'
            : mode === 'ride'
              ? 'Viajando no transporte público'
              : mode === 'walk'
                ? nearest(x, y, null).s?.t.name || 'Explorando a cidade'
                : (current?.t.name || 'Via sem nome') +
                  ' · ' +
                  (current?.l > 0 ? 'Viaduto' : current?.l < 0 ? 'Túnel' : 'Superfície') +
                  ' · ' +
                  (current && directions(current.t).length === 2 ? 'Mão dupla' : 'Mão única');
    }
  }
  render();
  perfCost += performance.now() - started;
  perfFrames++;
  if (perfFrames >= 45) {
    const ms = perfCost / perfFrames;
    adaptiveDpr = adaptiveRatio(adaptiveDpr, ms);
    $('perf-info').textContent =
      'CPU/quadro: ' +
      ms.toFixed(1) +
      ' ms · escala ' +
      pixelRatio(devicePixelRatio, $('graphics-quality').value, adaptiveDpr).toFixed(2) +
      '×';
    perfFrames = 0;
    perfCost = 0;
  }
  requestAnimationFrame(frame);
}
function z(d) {
  zoom = Math.max(0.65, Math.min(24, zoom * d));
  $('zoom-value').textContent = zoom.toFixed(1) + '×';
}
c.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    mapView
      ? mapZoom(
          e.deltaY < 0 ? 1.2 : 1 / 1.2,
          e.clientX - c.getBoundingClientRect().left - c.clientWidth / 2,
          e.clientY - c.getBoundingClientRect().top - c.clientHeight / 2,
        )
      : z(e.deltaY < 0 ? 1.15 : 1 / 1.15);
  },
  { passive: false },
);
const valid = [
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'Equal',
  'Minus',
  'KeyF',
  'KeyE',
  'KeyG',
  'KeyH',
  'KeyJ',
  'ShiftLeft',
  'ShiftRight',
];
window.addEventListener('keydown', (e) => {
  if (menuOpen || loading) return;
  if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
  if (e.code === 'Escape' && !mapView) {
    e.preventDefault();
    if (!e.repeat) setSettings(!settingsOpen);
    return;
  }
  if (houseSelected) {
    if (e.code === 'Escape') closeHouse();
    return;
  }
  if (settingsOpen) return;
  if (e.code === 'KeyM' || (e.code === 'Escape' && mapView)) {
    e.preventDefault();
    if (!e.repeat) toggleMap();
    return;
  }
  if (mapView) {
    if (e.code === 'Equal' || e.code === 'Minus') {
      e.preventDefault();
      mapZoom(e.code === 'Equal' ? 1.25 : 0.8);
    }
    return;
  }
  if (e.code === 'KeyR' || e.code === 'KeyT') {
    if (!e.repeat && (mode === 'drive' || (mode === 'ride' && ride?.bus))) {
      e.preventDefault();
      e.code === 'KeyR' ? radio.cycle(1) : radio.toggle();
    }
    return;
  }
  if (!valid.includes(e.code) || e.target instanceof HTMLSelectElement) return;
  e.preventDefault();
  if (e.code === 'KeyJ') {
    if (!e.repeat && mode === 'drive') audio.event('horn');
    return;
  }
  if (e.code === 'KeyH') {
    if (!e.repeat) toggleRepair();
    return;
  }
  if (e.code === 'KeyG') {
    if (!e.repeat) toggleRefuel();
    return;
  }
  if (e.code === 'KeyF' || e.code === 'KeyE') {
    if (!e.repeat) (e.code === 'KeyF' ? toggleCar : interact)();
    return;
  }
  keys.add(e.code);
  if (e.code === 'Equal') z(1.1);
  if (e.code === 'Minus') z(0.9);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', clearInputs);
for (const b of document.querySelectorAll('[data-key]')) {
  let k = b.dataset.key;
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys.add(k);
  };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => keys.delete(k);
}
$('plus').onclick = () => z(1.25);
$('minus').onclick = () => z(0.8);
$('clear-destination').onclick = clearDestination;
$('view-map').onclick = toggleMap;
$('close-map').onclick = closeMap;
$('map-plus').onclick = () => mapZoom(1.25);
$('map-minus').onclick = () => mapZoom(0.8);
$('map-center').onclick = () => {
  if (mapView) {
    mapView.x = x;
    mapView.y = y;
    syncMap();
  }
};
$('map-fit').onclick = () => {
  mapView = fitMap(mapBounds(), c.clientWidth, c.clientHeight);
  syncMap();
};
$('refuel').onclick = toggleRefuel;
$('repair').onclick = toggleRepair;
$('reset').onclick = newGame;
$('enter-exit').onclick = toggleCar;
$('interact').onclick = interact;
$('board-ride').onclick = boardRide;
$('request-stop').onclick = requestStop;
$('reload').onclick = () => startGame(true);
$('relief-mode').onchange = () => {
  if (ready) makeMini();
};
const unlockAudio = () => {
  if ($('audio-enabled').checked)
    void audio.unlock().then((ok) => {
      $('audio-status').textContent = ok ? 'Áudio ativo' : 'Toque para ativar o som';
    });
};
document.addEventListener('pointerdown', unlockAudio, { passive: true });
document.addEventListener('keydown', unlockAudio);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) audio.silence();
});
$('audio-enabled').onchange = () => {
  audio.toggle($('audio-enabled').checked);
  if ($('audio-enabled').checked) unlockAudio();
  else $('audio-status').textContent = 'Áudio desativado';
};
for (const k of ['master', 'player', 'vehicles', 'environment', 'weather', 'effects'])
  $('audio-' + k).oninput = () => audio.volume(k, Number($('audio-' + k).value) / 100);
$('horn').onclick = () => {
  if (ready && mode === 'drive' && !settingsOpen && !mapView) audio.event('horn');
}; // CSS opacity animation runs independently of JS timers when compositor resources allow.
const slidePaths = Array.from(
  { length: 5 },
  (_, i) => '/assets/loading/loading-' + (i + 1) + '.webp',
);
const slideImages = slidePaths.map((url) => {
  const img = new Image();
  img.src = url;
  return img;
});
function stopLoadingSlides() {
  const art = $('loading-art');
  art.classList.remove('playing');
  art.replaceChildren();
}
function startLoadingSlides() {
  stopLoadingSlides();
  const art = $('loading-art'),
    offset = Math.floor(Math.random() * slideImages.length);
  for (let i = 0; i < slideImages.length; i++) {
    const img = slideImages[(offset + i) % slideImages.length];
    img.alt = '';
    img.style.animationDelay = i * 5 - 25 + 's';
    art.append(img);
  }
  art.classList.add('playing');
}
async function yieldLoading(label) {
  if (label) $('loading-text').textContent = label;
  await new Promise((resolve) => setTimeout(resolve, 0));
}
async function loadingStage(n, label) {
  $('loading-progress').value = n;
  $('loading-text').textContent = label;
  $('loading-percent').textContent = n + '%';
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}
function showMenu() {
  stopLoadingSlides();
  menuOpen = true;
  clearInputs();
  setSettings(false);
  $('main-menu').hidden = false;
  $('loading-screen').hidden = true;
  $('hud').hidden = true;
  $('top-tools').hidden = true;
  syncControls();
  $('play').textContent = loadComplete ? 'Continuar' : 'Jogar';
}
async function startGame(force = false) {
  if (loading) return;
  menuOpen = true;
  setSettings(false);
  $('main-menu').hidden = true;
  $('loading-screen').hidden = false;
  $('loading-back').hidden = true;
  syncControls();
  if (force || !loadComplete) {
    startLoadingSlides();
    let ok = false;
    try {
      ok = await load();
    } finally {
      stopLoadingSlides();
    }
    if (!ok) {
      $('loading-back').hidden = false;
      return;
    }
  }
  $('loading-screen').hidden = true;
  menuOpen = false;
  $('hud').hidden = false;
  $('top-tools').hidden = false;
  last = performance.now();
  syncControls();
}
$('play').onclick = () => {
  // Precisa acontecer dentro do toque/clique: navegadores só liberam tela cheia com gesto.
  if ($('auto-fullscreen').checked) void enterFullscreen();
  startGame();
};
$('menu-options').onclick = () => setSettings(true);
$('return-menu').onclick = showMenu;
$('loading-back').onclick = showMenu;
showMenu();
requestAnimationFrame(frame);
void loadLogos();

window.addEventListener('keydown', (e) => {
  if (
    e.code === 'Enter' &&
    !e.repeat &&
    menuOpen &&
    !loading &&
    !settingsOpen &&
    !$('main-menu').hidden
  ) {
    e.preventDefault();
    $('play').click();
  }
});
