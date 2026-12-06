// Pune Metro 3D: the three lines as they are actually built, in one night scene.
//  • Pink Line (Line 3, Maan ↔ District Court): elevated viaduct.               Stations: /pink-line-stations.json
//  • Purple Line (Line 1, PCMC ↔ Swargate): elevated PCMC → Khadki, then a ramp (where Range Hill is being built)
//    into a tunnel; underground through Shivajinagar, District Court, Kasba Peth, Mandai and Swargate.
//  • Blue / Aqua Line (Line 2, Vanaz ↔ Ramwadi): fully elevated.
//  • District Court (Civil Court) is the interchange of all three: Line 1 platforms underground, Lines 2 and 3 elevated.
// Sources: Wikipedia "Pune Metro", "Civil Court metro station", "Aqua Line (Pune Metro)"; Construction World (2024).
// Purple/Blue coordinates: public/station-data.mjs (OpenStreetMap). Range Hill has no public coordinates and is not
// open yet, so it is not drawn as a station; only the ramp is shown. Procedural only: no models, textures or network.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { logActivity } from '/history.mjs';
import { isBoardable, lineName, lines as NET, stationName } from '/network.mjs';
import { stationCoordinates } from '/station-data.mjs';

const T = {
  en: { goto: 'Go to station', tour: 'Tour this line', stopTour: 'Stop tour', stopRide: 'Stop ride', close: 'Close', network: 'Purple & Blue lines meet the Pink Line at District Court', ride: 'Ride the train', overview: 'Whole network', sub: '3D', hint: 'Tap a station · drag to rotate · pinch to zoom', ask: 'Ask VaatSathi here', plan: 'Plan a trip', closed: 'Not open yet', back: '← VaatSathi', elevated: 'Elevated', underground: 'Underground', interchange: 'Interchange', towards: 'Towards', pink: 'Pink Line' },
  mr: { goto: 'स्टेशनवर जा', tour: 'या लाईनची सफर', stopTour: 'सफर थांबवा', stopRide: 'प्रवास थांबवा', close: 'बंद करा', network: 'जांभळी व निळी लाईन जिल्हा न्यायालय येथे पिंक लाईनला मिळतात', ride: 'गाडीतून प्रवास', overview: 'संपूर्ण नेटवर्क', sub: '3D नकाशा', hint: 'स्टेशनवर टॅप करा · फिरवण्यासाठी ओढा · झूम करा', ask: 'इथे वाटसाथीला विचारा', plan: 'प्रवास ठरवा', closed: 'अजून सुरू नाही', back: '← वाटसाथी', elevated: 'उन्नत', underground: 'भूमिगत', interchange: 'बदल स्थानक', towards: 'कडे', pink: 'पिंक लाईन' },
  hi: { goto: 'स्टेशन पर जाएँ', tour: 'इस लाइन की सैर', stopTour: 'सैर रोकें', stopRide: 'सफ़र रोकें', close: 'बंद करें', network: 'पर्पल और ब्लू लाइन ज़िला न्यायालय पर पिंक लाइन से मिलती हैं', ride: 'ट्रेन में सफ़र', overview: 'पूरा नेटवर्क', sub: '3D नक्शा', hint: 'स्टेशन पर टैप करें · घुमाने के लिए खींचें · ज़ूम करें', ask: 'यहाँ वाटसाथी से पूछें', plan: 'यात्रा तय करें', closed: 'अभी शुरू नहीं', back: '← वाटसाथी', elevated: 'एलिवेटेड', underground: 'भूमिगत', interchange: 'इंटरचेंज', towards: 'की ओर', pink: 'पिंक लाइन' }
};
let lang = new URLSearchParams(location.search).get('lang') || localStorage.getItem('vaatsathi-language') || 'mr';
if (!T[lang]) lang = 'mr';
const L = k => T[lang][k] ?? T.en[k];

const canvas = document.getElementById('scene');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DECK_Y = 0.62;          // elevated deck height (stylised)
const TUNNEL_Y = -0.42;       // tunnel depth (stylised)
const CYAN = new THREE.Color('#22d3ee');
const GREY = new THREE.Color('#5a5a6e');
const LINE_COLOR = { pink: '#ff2e88', purple: '#b38cff', blue: '#3aa8ff' };

function webglOK() {
  try { return !!(document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl')); }
  catch { return false; }
}
if (!webglOK()) {
  document.getElementById('fallback').style.display = 'grid';
  throw new Error('no webgl');
}

// --- station data for the three lines -----------------------------------------------------------
const pinkData = (await (await fetch('/pink-line-stations.json')).json()).stations.slice().sort((a, b) => a.order - b.order);
const LINES = [
  { key: 'pink', stations: pinkData.map(s => ({ id: s.id, names: { en: s.name_en, mr: s.name_mr, hi: s.name_hi }, lat: s.lat, lng: s.lng, open: s.isOpen })) },
  ...['purple', 'blue'].map(key => ({
    key,
    stations: NET[key].stations.map(([id]) => id).filter(id => stationCoordinates[id]).map(id => ({
      id, names: { en: stationName(id, 'en'), mr: stationName(id, 'mr'), hi: stationName(id, 'hi') },
      lat: stationCoordinates[id][0], lng: stationCoordinates[id][1], open: isBoardable(id)
    }))
  }))
];
const lineLabel = key => (key === 'pink' ? L('pink') : lineName(key, lang));
const nameOf = (s, l = lang) => s.names[l] || s.names.en;
const towards = place => (lang === 'mr' ? `${place}कडे` : lang === 'hi' ? `${place} की ओर` : `Towards ${place}`);

// --- renderer, scene, camera ----------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.25 : 1.5)); // phones: lighter, so taps stay responsive
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#07070d');
scene.fog = new THREE.Fog('#07070d', 12, 46);
const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 160);
const BASE_FOV = camera.fov;
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.85, 0.5, 0.62);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enablePan: true, screenSpacePanning: false, enableDamping: true, minDistance: 1.2, maxDistance: 42, minPolarAngle: 0.2, maxPolarAngle: 1.45, autoRotate: !reduced, autoRotateSpeed: 0.25 });

scene.add(new THREE.HemisphereLight('#5a6a9a', '#0b0b12', 0.7));
const moon = new THREE.DirectionalLight('#c9d4ff', 1.0);
moon.position.set(-8, 12, 6);
scene.add(moon);

// --- projection (DESIGN.md §5): Pink Line ~20 units wide, the same transform for every line -----------
const lat0 = pinkData.reduce((a, s) => a + s.lat, 0) / pinkData.length;
const lng0 = pinkData.reduce((a, s) => a + s.lng, 0) / pinkData.length;
const rawXZ = (lat, lng) => [(lng - lng0) * Math.cos(lat0 * Math.PI / 180), -(lat - lat0)];
const pinkRaw = pinkData.map(s => rawXZ(s.lat, s.lng));
const span = Math.max(Math.max(...pinkRaw.map(p => p[0])) - Math.min(...pinkRaw.map(p => p[0])), Math.max(...pinkRaw.map(p => p[1])) - Math.min(...pinkRaw.map(p => p[1]))) || 1;
const project = (lat, lng) => { const [x, z] = rawXZ(lat, lng); return new THREE.Vector3(x * 20 / span, 0, z * 20 / span); };

let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// build each line's alignment curve and elevation profile
for (const line of LINES) {
  line.color = new THREE.Color(LINE_COLOR[line.key]);
  line.points = line.stations.map(s => project(s.lat, s.lng));
  line.curve = new THREE.CatmullRomCurve3(line.points, false, 'centripetal');
  line.length = line.curve.getLength();
  const samples = line.curve.getSpacedPoints(1000);
  line.stations.forEach((s, i) => {
    let best = 0, d = Infinity;
    samples.forEach((q, k) => { const dd = q.distanceToSquared(line.points[i]); if (dd < d) { d = dd; best = k / 1000; } });
    s.u = best;
  });
  line.heightAt = () => DECK_Y;
  if (line.key === 'purple') {
    // elevated PCMC → Khadki → (Range Hill, under construction) → ramp → tunnel from before Shivajinagar to Swargate
    const a = line.stations.find(s => s.id === 'khadki')?.u ?? 0.55;
    const b = line.stations.find(s => s.id === 'shivajinagar')?.u ?? 0.65;
    const r0 = a + (b - a) * 0.42, r1 = a + (b - a) * 0.8;
    line.heightAt = u => (u <= r0 ? DECK_Y : u >= r1 ? TUNNEL_Y : THREE.MathUtils.lerp(DECK_Y, TUNNEL_Y, THREE.MathUtils.smoothstep(u, r0, r1)));
  }
  line.stations.forEach(s => { s.y = line.heightAt(s.u); s.under = s.y < 0; });
}
const ALL_POINTS = LINES.flatMap(l => l.points);
const box = new THREE.Box3().setFromPoints(ALL_POINTS);
const NET_CENTER = box.getCenter(new THREE.Vector3());
const NET_SIZE = box.getSize(new THREE.Vector3());
const pink = LINES[0];

// ground (semi-transparent so tunnels glow through) + street grid
const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: '#0d0d14', roughness: 1, transparent: true, opacity: 0.62 }));
ground.rotation.x = -Math.PI / 2;
ground.position.set(NET_CENTER.x, -0.02, NET_CENTER.z);
ground.renderOrder = 2;
scene.add(ground);
const grid = new THREE.GridHelper(120, 170, '#191924', '#13131b');
grid.position.set(NET_CENTER.x, 0, NET_CENTER.z);
scene.add(grid);

// stars
{
  const g = new THREE.BufferGeometry();
  const pos = [];
  for (let i = 0; i < 1600; i++) {
    const th = rnd() * Math.PI * 2, ph = rnd() * 0.45 * Math.PI, r = 75;
    pos.push(NET_CENTER.x + r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) + 4, NET_CENTER.z + r * Math.sin(ph) * Math.sin(th));
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#cfd8ff', size: 0.12, fog: false })));
}

// city: instanced blocks with a procedural lit-window facade, along every line
{
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#14141c'; g.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) {
    const v = rnd();
    g.fillStyle = v > 0.72 ? (v > 0.93 ? '#bfe9ff' : '#ffcf7a') : '#1d1d28';
    g.fillRect(x, y, 4, 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.9 });
  const blocks = [];
  for (const line of LINES) {
    const n = Math.max(60, Math.round(line.length * 8)); // same density on every line
    const per = 3;
    const pts = line.curve.getSpacedPoints(n);
    pts.forEach((p, i) => {
      const tan = line.curve.getTangentAt(i / n);
      const side = new THREE.Vector3(-tan.z, 0, tan.x);
      const central = line.heightAt(i / n) < 0; // old city above the tunnel: denser, lower
      for (let k = 0; k < per; k++) {
        const dist = 0.5 + rnd() * (central ? 2.4 : 3.4);
        const q = p.clone().addScaledVector(side, (rnd() > 0.5 ? 1 : -1) * dist);
        q.x += (rnd() - 0.5) * 0.4; q.z += (rnd() - 0.5) * 0.4;
        const h = 0.12 + Math.pow(rnd(), 2.4) * (central ? 0.9 : dist < 1.3 ? 0.45 : dist < 2.2 ? 1.1 : 2.4);
        blocks.push([q, new THREE.Vector3(0.22 + rnd() * 0.3, h, 0.22 + rnd() * 0.3)]);
      }
    });
  }
  // keep clear of the alignments
  // keep a clear corridor along every alignment and a plaza around every station
  const corridor = LINES.flatMap(line => line.curve.getSpacedPoints(Math.ceil(line.length / 0.2)));
  const plazas = LINES.flatMap(line => line.points);
  const clear = blocks.filter(([q]) => corridor.every(p => p.distanceToSquared(q) > 0.38 * 0.38) && plazas.every(p => p.distanceToSquared(q) > 0.8 * 0.8));
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(), mat, clear.length);
  const o = new THREE.Object3D();
  clear.forEach(([q, s], i) => { o.position.set(q.x, s.y / 2 - 0.02, q.z); o.scale.copy(s); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
  scene.add(inst);
}

// --- alignments: viaducts for elevated sections, a glowing tunnel for underground sections ---------
const deckMat = new THREE.MeshStandardMaterial({ color: '#8b8b99', roughness: 0.8 });
const pierMat = new THREE.MeshStandardMaterial({ color: '#6f6f7c', roughness: 0.9 });
for (const line of LINES) {
  const { curve, length } = line;
  const seg = Math.ceil(length / 0.12), piers = Math.ceil(length / 0.45);
  const deck = new THREE.InstancedMesh(new THREE.BoxGeometry(), deckMat, seg);
  const pier = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.05, 1, 8), pierMat, piers);
  const o = new THREE.Object3D();
  let d = 0, pc = 0;
  for (let i = 0; i < seg; i++) {
    const u = i / seg, p = curve.getPointAt(u), t = curve.getTangentAt(u), y = line.heightAt(u);
    if (y < 0.04) continue; // ramp below ground: no deck
    const pitch = Math.atan2(line.heightAt(Math.min(1, u + 0.002)) - y, 0.002 * length); // slopes down the ramp
    o.position.set(p.x, y - 0.05, p.z); o.rotation.set(-pitch, Math.atan2(t.x, t.z), 0, 'YXZ');
    o.scale.set(0.2, 0.1, 0.14);
    o.updateMatrix(); deck.setMatrixAt(d++, o.matrix);
  }
  for (let i = 0; i < piers; i++) {
    const u = i / piers, p = curve.getPointAt(u), y = line.heightAt(u);
    if (y < 0.15) continue;
    o.position.set(p.x, (y - 0.1) / 2, p.z); o.rotation.set(0, 0, 0); o.scale.set(1, y - 0.1, 1);
    o.updateMatrix(); pier.setMatrixAt(pc++, o.matrix);
  }
  deck.count = d; pier.count = pc;
  scene.add(deck, pier);
  // the line's glowing stripe follows the profile (on the deck, down the ramp, through the tunnel)
  const stripe = curve.getSpacedPoints(600).map((p, i) => p.clone().setY(line.heightAt(i / 600) + 0.02));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stripe), 600, 0.022, 6, false), new THREE.MeshBasicMaterial({ color: line.color })));
  if (line.key === 'purple') {
    // tunnel shell around the underground section
    const under = curve.getSpacedPoints(600).map((p, i) => [p, line.heightAt(i / 600)]).filter(([, y]) => y < -0.05).map(([p, y]) => p.clone().setY(y + 0.02));
    if (under.length > 3) {
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(under), 300, 0.11, 10, false),
        new THREE.MeshBasicMaterial({ color: line.color, transparent: true, opacity: 0.16, depthWrite: false })));
    }
    // ramp portal where the line dives underground
    const rampU = curve.getSpacedPoints(600).findIndex((p, i) => line.heightAt(i / 600) < 0.02) / 600;
    const pp = curve.getPointAt(Math.max(0, rampU));
    const portal = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 24, Math.PI), new THREE.MeshBasicMaterial({ color: line.color }));
    const tt = curve.getTangentAt(Math.max(0, rampU));
    portal.position.set(pp.x, 0.01, pp.z);
    portal.rotation.y = Math.atan2(tt.x, tt.z) + Math.PI / 2;
    scene.add(portal);
  }
}

// --- stations ------------------------------------------------------------------------------------------
const nodes = []; // every station on every line
const labelsHost = document.getElementById('labels');
for (const line of LINES) {
  line.stations.forEach((s, i) => {
    const t = line.curve.getTangentAt(s.u);
    const g = new THREE.Group();
    g.position.set(line.points[i].x, s.y, line.points[i].z);
    g.rotation.y = Math.atan2(t.x, t.z);
    const col = s.open ? line.color : GREY;
    const edgeMat = new THREE.MeshBasicMaterial({ color: col, transparent: true });
    let canopy = null;
    if (!s.under) {
      const platform = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.5), new THREE.MeshStandardMaterial({ color: s.open ? '#a5a5b3' : '#4a4a56', roughness: 0.7 }));
      platform.position.y = 0.03;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.52), new THREE.MeshStandardMaterial({ color: '#d8d8e2', roughness: 0.5, transparent: true }));
      canopy = [roof.material, edgeMat];
      roof.position.y = 0.2;
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.012, 0.53), edgeMat);
      edge.position.y = 0.18;
      g.add(platform, roof, edge);
    } else {
      // underground box station + shaft to a glowing street entrance
      const hall = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.56), new THREE.MeshBasicMaterial({ color: line.color, transparent: true, opacity: 0.22, depthWrite: false }));
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.015, 0.58), edgeMat);
      edge.position.y = 0.075;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, -s.y, 8), new THREE.MeshBasicMaterial({ color: line.color, transparent: true, opacity: 0.35, depthWrite: false }));
      shaft.position.y = -s.y / 2;
      const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.1), new THREE.MeshStandardMaterial({ color: '#d8d8e2', emissive: line.color, emissiveIntensity: 0.6 }));
      kiosk.position.set(0.12, -s.y + 0.035, 0);
      g.add(hall, edge, shaft, kiosk);
    }
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = s.under ? -s.y / 2 : 0.1;
    g.add(hit);
    // light beam (pink: every open station; other lines: smaller)
    const beamMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: s.open ? 0.28 : 0.08, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.11, 2.2, 12, 1, true), beamMat);
    beam.position.y = (s.under ? -s.y : 0) + 1.3;
    g.add(beam);
    scene.add(g);
    const label = document.createElement('div');
    label.className = 'label' + (s.open ? '' : ' closed');
    label.style.setProperty('--line', LINE_COLOR[line.key]);
    labelsHost.appendChild(label);
    const node = { line, s, i, g, edgeMat, beamMat, beam, hit, label, canopy, index: nodes.length, base: col.clone() };
    hit.userData.node = node.index;
    nodes.push(node);
  });
}
let stripLine = LINES[0]; // the line shown on the strip, toured and ridden
let stripNodes = nodes.filter(n => n.line === stripLine);

// District Court: one interchange for all three lines (Lines 2 & 3 elevated, Line 1 underground)
{
  const dc = nodes.filter(n => n.s.id === 'district-court');
  const c = dc.reduce((a, n) => a.add(n.g.position.clone().setY(0)), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, dc.length));
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 8, 48), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(c.x, 0.02, c.z);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, DECK_Y - TUNNEL_Y + 0.6, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 }));
  core.position.set(c.x, (DECK_Y + TUNNEL_Y) / 2 + 0.3, c.z);
  scene.add(ring, core);
  nodes.forEach(n => { if (n.s.id === 'district-court') n.interchange = true; });
}

// street traffic around the lines
const CARS = 260;
const carMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.025, 0.09), new THREE.MeshBasicMaterial({ color: '#ffffff' }), CARS);
const streets = [];
for (let i = 0; i < 34; i++) {
  const line = LINES[i % 3 === 0 ? 0 : i % 3];
  const p = line.curve.getPointAt(rnd());
  const vertical = rnd() > 0.5;
  const off = (rnd() - 0.5) * 6;
  streets.push({ x: vertical ? p.x + off : p.x - 9, z: vertical ? p.z - 9 : p.z + off, vertical });
}
const cars = Array.from({ length: CARS }, (_, i) => ({ st: streets[i % streets.length], u: rnd(), speed: 0.02 + rnd() * 0.04, dir: rnd() > 0.5 ? 1 : -1 }));
cars.forEach((c, i) => carMesh.setColorAt(i, new THREE.Color(c.dir > 0 ? '#ffe2a8' : '#ff3b3b')));
scene.add(carMesh);
{
  const roadMat = new THREE.MeshBasicMaterial({ color: '#1b1b26' });
  streets.forEach(st => {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(st.vertical ? 0.16 : 18, st.vertical ? 18 : 0.16), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(st.vertical ? st.x : st.x + 9, 0.001, st.vertical ? st.z + 9 : st.z);
    scene.add(road);
  });
}

// trains: three cars per line, livery in the line colour, shuttling end to end
function makeTrain(color) {
  return [0, 1, 2].map((_, carIndex) => {
    const car = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.14, 4, 12), new THREE.MeshStandardMaterial({ color: '#e9e9ef', metalness: 0.3, roughness: 0.35 }));
    body.rotation.x = Math.PI / 2;
    const windows = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.03, 0.17), new THREE.MeshBasicMaterial({ color: new THREE.Color('#cfeeff').multiplyScalar(1.6) }));
    windows.position.y = 0.015;
    const livery = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.012, 0.2), new THREE.MeshBasicMaterial({ color }));
    livery.position.y = -0.025;
    car.add(body, windows, livery);
    if (carIndex === 0) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), new THREE.MeshBasicMaterial({ color: '#fffbe6' }));
      lamp.position.set(0, 0, 0.13);
      car.add(lamp);
    }
    scene.add(car);
    return car;
  });
}
LINES.forEach((line, k) => { line.train = makeTrain(line.color); line.phase = [0, 0.33, 0.66][k]; line.speed = [0.018, 0.02, 0.022][k]; });

// --- interaction -----------------------------------------------------------------------------------------
let focus = -1; // index into nodes
let tour = false;
let tourTimer = null;
let ride = false;
let intro = reduced ? 1 : 0; // 0 → 1 cinematic fly-in
let flying = false; // flying to the focused station; stops on arrival or when the rider drags/pinches
let glide = 1; // 0 → 1 glide back to the whole-network view
const glideFrom = { cam: new THREE.Vector3(), target: new THREE.Vector3() };
const card = document.getElementById('card');
const pick = document.getElementById('goto');

// Tour / Ride buttons show their current state (Stop … while running) for touch users who can't hover
function syncButtons() {
  const t = document.getElementById('btn-tour'), r = document.getElementById('btn-ride');
  t.textContent = tour ? L('stopTour') : L('tour');
  r.textContent = ride ? L('stopRide') : L('ride');
  t.setAttribute('aria-pressed', String(tour));
  r.setAttribute('aria-pressed', String(ride));
}
function closeCard() { card.classList.remove('open'); }
function clearFocus() {
  focus = -1;
  flying = false;
  closeCard();
  pick.value = '';
  stripDots.forEach(dot => dot.classList.remove('on'));
  nodes.forEach(m => { m.edgeMat.color.copy(m.base); m.beamMat.color.copy(m.base); m.beamMat.opacity = m.s.open ? 0.28 : 0.08; });
}
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('.langs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.getElementById('title-sub').textContent = L('sub');
  document.getElementById('hint').textContent = L('hint');
  document.getElementById('back').textContent = L('back');
  document.getElementById('card-ask').textContent = L('ask');
  document.getElementById('card-plan').textContent = L('plan');
  syncButtons();
  document.getElementById('card-close').setAttribute('aria-label', L('close'));
  document.getElementById('btn-overview').textContent = L('overview');
  document.getElementById('goto-label').textContent = L('goto');
  document.getElementById('network-note').textContent = L('network');
  pick.replaceChildren(new Option('—', ''), ...LINES.map(line => {
    const group = document.createElement('optgroup');
    group.label = lineLabel(line.key);
    nodes.filter(n => n.line === line).forEach(n => group.append(new Option(
      `${String(n.i + 1).padStart(2, '0')} · ${nameOf(n.s)}${n.s.under ? ' ⇣' : ''}${n.s.open ? '' : ' (' + L('closed') + ')'}`, String(n.index))));
    return group;
  }));
  if (focus >= 0) pick.value = String(focus);
  renderStripMeta();
  nodes.forEach(({ s, label, interchange }) => {
    label.innerHTML = '';
    label.append(nameOf(s) + (interchange ? ' ⇄' : ''));
    if (lang !== 'en') { const sm = document.createElement('small'); sm.textContent = s.names.en; label.append(sm); }
  });
  if (focus >= 0) showCard(focus);
}
function showCard(index) {
  const n = nodes[index];
  const { s, line } = n;
  const meta = document.getElementById('card-meta');
  meta.innerHTML = '';
  const chip = document.createElement('span');
  chip.className = 'line-chip';
  chip.style.setProperty('--line', LINE_COLOR[line.key]);
  chip.textContent = lineLabel(line.key);
  meta.append(chip, ` ${String(n.i + 1).padStart(2, '0')}/${line.stations.length} · ${s.under ? L('underground') : L('elevated')}`);
  if (n.interchange) { const b = document.createElement('b'); b.className = 'ix'; b.textContent = L('interchange') + ' · ' + LINES.map(l => lineLabel(l.key)).join(' · '); meta.append(b); }
  if (!s.open) { const b = document.createElement('b'); b.textContent = L('closed'); meta.append(b); }
  const nm = document.getElementById('card-name');
  nm.textContent = nameOf(s); nm.lang = lang;
  document.getElementById('card-alt').textContent = [...new Set([s.names.mr, s.names.hi, s.names.en])].join(' · ');
  const st = line.stations;
  const prev = st[n.i - 1], nxt = st[n.i + 1];
  document.getElementById('card-next').textContent = [
    prev && `↑ ${towards(nameOf(st[0]))}: ${nameOf(prev)}`,
    nxt && `↓ ${towards(nameOf(st[st.length - 1]))}: ${nameOf(nxt)}`
  ].filter(Boolean).join('   ');
  const q = encodeURIComponent(s.names.en);
  document.getElementById('card-ask').href = `/?station=${q}#sign-assistant`;
  document.getElementById('card-plan').href = `/?station=${q}#journey`;
  card.classList.add('open');
}
function setFocus(index, quiet = false) {
  focus = index;
  flying = true;
  glide = 1;
  const n = nodes[index];
  if (!quiet) { stopTour(); logActivity('line3d', 'Explored station in 3D', { station: n.s.names.en, line: n.line.key }); }
  pick.value = String(index);
  if (n.line !== stripLine) selectLine(n.line, false);
  stripDots.forEach((dot, k) => dot.classList.toggle('on', stripNodes[k] === n));
  controls.autoRotate = false;
  ride = false;
  syncButtons();
  nodes.forEach(m => {
    const on = m === n;
    m.edgeMat.color.copy(on ? CYAN : m.base);
    m.beamMat.color.copy(on ? CYAN : m.base);
    m.beamMat.opacity = on ? 0.55 : m.s.open ? 0.28 : 0.08;
  });
  showCard(index);
}
document.querySelectorAll('.langs button').forEach(b => b.addEventListener('click', () => {
  lang = b.dataset.lang;
  try { localStorage.setItem('vaatsathi-language', lang); } catch {}
  applyLang();
}));

// bottom line strip: the selected line's stations at their true positions, with its train moving on it
const strip = document.getElementById('strip-dots');
const stripTrain = document.getElementById('strip-train');
const stripBox = document.querySelector('.strip');
let stripDots = [];
let stripPos = []; // where each dot sits on the strip (0–1)
// the strip train follows the real train: map its position along the line onto the (maybe evenly spaced) dots
function stripAt(u) {
  const us = stripNodes.map(n => n.s.u);
  if (u <= us[0]) return stripPos[0];
  for (let k = 1; k < us.length; k++) {
    if (u <= us[k]) return stripPos[k - 1] + (stripPos[k] - stripPos[k - 1]) * ((u - us[k - 1]) / ((us[k] - us[k - 1]) || 1));
  }
  return stripPos.at(-1);
}
function buildStrip() {
  stripNodes = nodes.filter(n => n.line === stripLine);
  const even = (stripBox.clientWidth || innerWidth) / stripNodes.length < 24;
  stripPos = stripNodes.map((n, k) => (even ? k / Math.max(1, stripNodes.length - 1) : n.s.u));
  stripDots = stripNodes.map((n, k) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'strip-dot' + (n.s.open ? '' : ' closed') + (k === 0 || k === stripNodes.length - 1 ? ' end' : '') + (n.s.under ? ' under' : '');
    dot.style.left = (stripPos[k] * 100).toFixed(2) + '%';
    dot.classList.toggle('on', nodes[focus] === n);
    dot.addEventListener('click', () => setFocus(n.index));
    return dot;
  });
  strip.replaceChildren(...stripDots);
  stripBox.style.setProperty('--strip', LINE_COLOR[stripLine.key]);
  renderStripMeta();
}
function renderStripMeta() {
  stripDots.forEach((dot, k) => dot.setAttribute('aria-label', nameOf(stripNodes[k].s)));
  document.getElementById('strip-start').textContent = nameOf(stripNodes[0].s);
  document.getElementById('strip-end').textContent = nameOf(stripNodes.at(-1).s);
  document.querySelectorAll('#strip-tabs button').forEach(b => {
    b.textContent = lineLabel(b.dataset.line);
    b.setAttribute('aria-pressed', String(b.dataset.line === stripLine.key));
  });
}
function selectLine(line, log = true) {
  if (line === stripLine) return;
  stripLine = line;
  stopTour();
  buildStrip();
  if (log) logActivity('line3d', 'Switched to ' + line.key + ' line in 3D');
}
document.querySelectorAll('#strip-tabs button').forEach(b => b.addEventListener('click', () => {
  const line = LINES.find(l => l.key === b.dataset.line);
  selectLine(line);
  if (ride) { ride = false; document.getElementById('btn-ride').click(); }
}));
buildStrip();
pick.addEventListener('change', e => { if (e.target.value !== '') setFocus(Number(e.target.value)); });

// tour: every open station of the selected line, in order
function stopTour() {
  if (!tour) return;
  tour = false;
  clearInterval(tourTimer);
  syncButtons();
}
document.getElementById('btn-tour').addEventListener('click', () => {
  if (tour) return stopTour();
  tour = true;
  ride = false;
  syncButtons();
  const open = stripNodes.filter(n => n.s.open).map(n => n.index);
  let step = Math.max(0, open.indexOf(focus) + 1);
  const go = () => { setFocus(open[step % open.length], true); step++; };
  go();
  tourTimer = setInterval(go, reduced ? 4000 : 3200);
  logActivity('line3d', 'Toured the line in 3D');
});
canvas.addEventListener('pointerdown', () => stopTour());
controls.addEventListener('start', () => { flying = false; intro = 1; glide = 1; controls.autoRotate = false; });

const ray = new THREE.Raycaster();
const ptr = new THREE.Vector2();
let down = null;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return; // a drag, not a tap
  ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(nodes.map(n => n.hit))[0];
  if (hit) setFocus(hit.object.userData.node);
});

// --- loop -------------------------------------------------------------------------------------------------
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  composer.setSize(innerWidth, innerHeight);
  bloom.setSize(innerWidth / (phone ? 2 : 1), innerHeight / (phone ? 2 : 1)); // glow at half resolution on phones
}
addEventListener('resize', resize);
resize();
applyLang();

// overview framing: the whole network
const OVER_TARGET = new THREE.Vector3(NET_CENTER.x, 0, NET_CENTER.z);
const OVER_CAM = new THREE.Vector3();
// Landscape: the original three-quarter view. Portrait (phones): look from the east so the long west–east
// network runs top to bottom, and back off until it fits the narrow width.
function fitOverview() {
  const a = innerWidth / innerHeight, M = Math.max(NET_SIZE.x, NET_SIZE.z);
  if (a >= 0.9) OVER_CAM.set(NET_CENTER.x - NET_SIZE.x * 0.28, M * 0.62, NET_CENTER.z + M * 0.62);
  else {
    const half = THREE.MathUtils.degToRad(BASE_FOV / 2), hHalf = Math.atan(Math.tan(half) * a);
    const d = Math.max((NET_SIZE.z / 2 + 1) / Math.tan(hHalf), (NET_SIZE.x * 0.42 + 1) / Math.tan(half));
    const dir = new THREE.Vector3(0.55, 0.82, 0.16).normalize();
    OVER_CAM.copy(dir.multiplyScalar(d)).add(OVER_TARGET);
  }
  controls.maxDistance = Math.max(42, OVER_CAM.distanceTo(OVER_TARGET) * 1.25);
}
fitOverview();
addEventListener('resize', () => { fitOverview(); buildStrip(); });
camera.position.copy(OVER_CAM);
controls.target.copy(OVER_TARGET);
const START = pink.points[0];

const clock = new THREE.Clock();
const v = new THREE.Vector3();
const o3 = new THREE.Object3D();
let frames = 0, since = performance.now(), lowFor = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  // trains shuttle end to end on every line, following the elevation profile (into the tunnel on Line 1)
  for (const line of LINES) {
    const u = reduced ? 0.42 : (t * line.speed + line.phase) % 1;
    const head = u < 0.5 ? u * 2 : 2 - u * 2, dir = u < 0.5 ? 1 : -1;
    line.head = head;
    line.train.forEach((car, i) => {
      const at = THREE.MathUtils.clamp(head - dir * i * 0.26 / line.length, 0.001, 0.999);
      const p = line.curve.getPointAt(at), tan = line.curve.getTangentAt(at);
      car.position.set(p.x, line.heightAt(at) + 0.07, p.z);
      car.rotation.set(0, Math.atan2(tan.x * dir, tan.z * dir), 0);
    });
    if (line === stripLine) {
      stripTrain.style.left = (stripAt(head) * 100).toFixed(2) + '%';
      stripTrain.classList.toggle('back', dir < 0);
    }
  }
  // street traffic
  cars.forEach((c, i) => {
    c.u = (c.u + c.dir * c.speed * dt * 0.25 + 1) % 1;
    const along = c.u * 18;
    if (c.st.vertical) { o3.position.set(c.st.x + c.dir * 0.04, 0.02, c.st.z + along); o3.rotation.set(0, 0, 0); }
    else { o3.position.set(c.st.x + along, 0.02, c.st.z + c.dir * 0.04); o3.rotation.set(0, Math.PI / 2, 0); }
    o3.updateMatrix();
    carMesh.setMatrixAt(i, o3.matrix);
  });
  carMesh.instanceMatrix.needsUpdate = true;
  // cinematic fly-in: from high above Maan sweeping out to the whole network
  if (intro < 1 && focus < 0 && !ride) {
    intro = Math.min(1, intro + dt / 4.5);
    const e = 1 - Math.pow(1 - intro, 3);
    camera.position.set(THREE.MathUtils.lerp(START.x - 2, OVER_CAM.x, e), THREE.MathUtils.lerp(26, OVER_CAM.y, e), THREE.MathUtils.lerp(START.z + 2, OVER_CAM.z, e));
    controls.target.set(THREE.MathUtils.lerp(START.x, OVER_TARGET.x, e), 0, THREE.MathUtils.lerp(START.z, OVER_TARGET.z, e));
  }
  const wantBloom = ride ? 0.35 : focus >= 0 ? 0.45 : 0.85; // softer glow close up
  bloom.strength += (wantBloom - bloom.strength) * Math.min(1, dt * 3);
  const f = nodes[focus];
  nodes.forEach(n => { n.beam.visible = !ride && (!f || n === f || n.line !== f.line || Math.abs(n.i - f.i) > 1); });
  // ride the Pink Line train: chase camera behind the first car
  const phoneRide = ride && camera.aspect < 0.9; // portrait phones only; desktop riding is unchanged
  const wantFov = phoneRide ? 62 : BASE_FOV; // wider lens so the train and track ahead fit the narrow screen
  if (camera.fov !== wantFov) { camera.fov = wantFov; camera.updateProjectionMatrix(); }
  const rideAt = phoneRide ? stripLine.train[0].position : null;
  for (const n of nodes) {
    if (!n.canopy) continue;
    const want = rideAt && n.g.position.distanceTo(rideAt) < 1.7 ? 0.12 : 1; // canopies near the ridden train: glass
    const now = n.canopy[0].opacity;
    if (now !== want) {
      const next = Math.abs(want - now) < 0.02 ? want : now + (want - now) * Math.min(1, dt * 8);
      n.canopy.forEach(m => { m.opacity = next; m.depthWrite = next > 0.9; });
    }
  }
  if (ride) {
    const head = stripLine.train[0];
    const back = new THREE.Vector3(0.1, 0.5, -1.05).applyEuler(head.rotation).add(head.position); // above station roofs
    camera.position.lerp(back, reduced ? 1 : 1 - Math.exp(-dt * 3));
    controls.target.lerp(v.copy(head.position).add(new THREE.Vector3(0, 0.05, 0.6).applyEuler(head.rotation)), 1 - Math.exp(-dt * 4));
  }
  // fly to the focused station (underground stations: look down through the ground)
  if (f && !ride && flying) {
    const p = f.g.position;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.5);
    const aim = new THREE.Vector3(p.x, f.s.under ? p.y : DECK_Y, p.z + 0.6);
    const spot = f.s.under ? new THREE.Vector3(p.x - 1.2, 3.1, p.z + 2.4) : new THREE.Vector3(p.x - 1.6, 2.4, p.z + 3.4);
    controls.target.lerp(aim, k);
    camera.position.lerp(spot, k * 0.6);
    if (camera.position.distanceTo(spot) < 0.03 && controls.target.distanceTo(aim) < 0.03) flying = false; // arrived: hand control back
  }
  // "Whole network": a short glide from wherever the camera is (no replay of the opening fly-in)
  if (glide < 1 && focus < 0 && !ride) {
    glide = Math.min(1, glide + dt / 1.4);
    const e = 1 - Math.pow(1 - glide, 3);
    camera.position.lerpVectors(glideFrom.cam, OVER_CAM, e);
    controls.target.lerpVectors(glideFrom.target, OVER_TARGET, e);
  }
  controls.update();
  const camDist = camera.position.distanceTo(controls.target);
  scene.fog.near = Math.max(12, camDist * 0.6);
  scene.fog.far = Math.max(46, camDist * 2.4);
  composer.render();
  // DOM labels: overview → every 4th Pink stop, line termini and the interchange; focus → that stop and neighbours
  nodes.forEach(n => {
    const ends = n.i === 0 || n.i === n.line.stations.length - 1;
    const show = rideAt ? n.g.position.distanceTo(rideAt) < 3.2 // phone ride: only stations close to the train
      : f ? (n === f || (n.line === f.line && Math.abs(n.i - f.i) <= 1))
      : n.i % 4 === 0 || (ends && !(n.interchange && n.line !== pink)) || (n.interchange && n.line === pink);
    v.set(n.g.position.x, (n.s.under ? 0 : n.g.position.y) + 0.45, n.g.position.z).project(camera);
    const visible = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    n.label.style.opacity = visible ? '1' : '0';
    n.label.classList.toggle('focus', n === f);
    n.label.style.left = `${(v.x + 1) / 2 * innerWidth}px`;
    n.label.style.top = `${(1 - v.y) / 2 * innerHeight}px`;
  });
  // FPS watchdog: drop pixel ratio if a phone struggles
  frames++;
  const now = performance.now();
  if (now - since > 1000) {
    lowFor = frames < 30 ? lowFor + 1 : 0;
    if (lowFor === 2) renderer.setPixelRatio(1);
    if (lowFor === 4) bloom.enabled = false; // still slow: drop the glow, keep the app usable
    frames = 0; since = now;
  }
});

// ride / overview buttons
document.getElementById('btn-ride').addEventListener('click', () => {
  stopTour();
  ride = !ride;
  clearFocus();
  glide = 1;
  syncButtons();
  controls.autoRotate = false;
  intro = 1;
  logActivity('line3d', ride ? 'Rode the train in 3D' : 'Stopped riding');
});
document.getElementById('btn-overview').addEventListener('click', () => {
  stopTour();
  ride = false;
  clearFocus();
  intro = 1;
  glideFrom.cam.copy(camera.position);
  glideFrom.target.copy(controls.target);
  glide = reduced ? 1 : 0;
  if (reduced) { camera.position.copy(OVER_CAM); controls.target.copy(OVER_TARGET); }
  syncButtons();
  controls.autoRotate = !reduced;
});

document.getElementById('card-close').addEventListener('click', () => {
  stopTour();
  clearFocus();
});
