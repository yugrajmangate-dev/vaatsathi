// Pink Line 3D: an elevated viaduct on piers through a lit night city, station platforms with canopies
// and a three-car train shuttling Maan ↔ District Court. Procedural only: no models, textures or network.
// Station facts come from /pink-line-stations.json (Wikidata CC0 + Wikipedia CC BY-SA; docs in data/).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { logActivity } from '/history.mjs';
import { lines as NET } from '/network.mjs';
import { stationCoordinates } from '/station-data.mjs';

const T = {
  en: { goto: 'Go to station', tour: 'Tour the line', stopTour: 'Stop tour', prev: 'Towards Maan', next: 'Towards District Court', network: 'Purple & Blue lines meet the Pink Line at District Court', ride: 'Ride the train', overview: 'Overview', sub: '3D', hint: 'Tap a station · drag to rotate · pinch to zoom', ask: 'Ask VaatSathi here', plan: 'Plan a trip', closed: 'Not open yet', back: '← VaatSathi' },
  mr: { goto: 'स्टेशनवर जा', tour: 'लाईनची सफर', stopTour: 'सफर थांबवा', prev: 'माणकडे', next: 'जिल्हा न्यायालयाकडे', network: 'जांभळी व निळी लाईन जिल्हा न्यायालय येथे पिंक लाईनला मिळतात', ride: 'गाडीतून प्रवास', overview: 'संपूर्ण लाईन', sub: '3D नकाशा', hint: 'स्टेशनवर टॅप करा · फिरवण्यासाठी ओढा · झूम करा', ask: 'इथे वाटसाथीला विचारा', plan: 'प्रवास ठरवा', closed: 'अजून सुरू नाही', back: '← वाटसाथी' },
  hi: { goto: 'स्टेशन पर जाएँ', tour: 'लाइन की सैर', stopTour: 'सैर रोकें', prev: 'माण की ओर', next: 'ज़िला न्यायालय की ओर', network: 'पर्पल और ब्लू लाइन ज़िला न्यायालय पर पिंक लाइन से मिलती हैं', ride: 'ट्रेन में सफ़र', overview: 'पूरी लाइन', sub: '3D नक्शा', hint: 'स्टेशन पर टैप करें · घुमाने के लिए खींचें · ज़ूम करें', ask: 'यहाँ वाटसाथी से पूछें', plan: 'यात्रा तय करें', closed: 'अभी शुरू नहीं', back: '← वाटसाथी' }
};
let lang = new URLSearchParams(location.search).get('lang') || localStorage.getItem('vaatsathi-language') || 'mr';
if (!T[lang]) lang = 'mr';

const canvas = document.getElementById('scene');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DECK_Y = 0.62;
const PINK = new THREE.Color('#ff2e88');
const CYAN = new THREE.Color('#22d3ee');
const GREY = new THREE.Color('#5a5a6e');

function webglOK() {
  try { return !!(document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl')); }
  catch { return false; }
}
if (!webglOK()) {
  document.getElementById('fallback').style.display = 'grid';
  throw new Error('no webgl');
}

const data = await (await fetch('/pink-line-stations.json')).json();
const STATIONS = data.stations.slice().sort((a, b) => a.order - b.order);
const nameOf = (s, l = lang) => (l === 'mr' ? s.name_mr : l === 'hi' ? s.name_hi : s.name_en);

// --- renderer, scene, camera -------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#07070d');
scene.fog = new THREE.Fog('#07070d', 10, 34);
const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 140);
camera.position.set(-6, 9, 13);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.85, 0.5, 0.62);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enablePan: false, enableDamping: true, minDistance: 1.5, maxDistance: 30, minPolarAngle: 0.3, maxPolarAngle: 1.32, autoRotate: !reduced, autoRotateSpeed: 0.3 });

scene.add(new THREE.HemisphereLight('#5a6a9a', '#0b0b12', 0.7));
const moon = new THREE.DirectionalLight('#c9d4ff', 1.0);
moon.position.set(-8, 12, 6);
scene.add(moon);

// --- geometry of the line (DESIGN.md §5 projection, ~20 units wide) -----------------------
const lat0 = STATIONS.reduce((a, s) => a + s.lat, 0) / STATIONS.length;
const lng0 = STATIONS.reduce((a, s) => a + s.lng, 0) / STATIONS.length;
const raw = STATIONS.map(s => [(s.lng - lng0) * Math.cos(lat0 * Math.PI / 180), -(s.lat - lat0)]);
const span = Math.max(Math.max(...raw.map(p => p[0])) - Math.min(...raw.map(p => p[0])), Math.max(...raw.map(p => p[1])) - Math.min(...raw.map(p => p[1]))) || 1;
const points = raw.map(([x, z]) => new THREE.Vector3(x * 20 / span, 0, z * 20 / span));
const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
const length = curve.getLength();

let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// ground + street grid
const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: '#0d0d14', roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.02;
scene.add(ground);
scene.add(new THREE.GridHelper(90, 130, '#191924', '#13131b'));

// stars
{
  const g = new THREE.BufferGeometry();
  const pos = [];
  for (let i = 0; i < 1400; i++) {
    const th = rnd() * Math.PI * 2, ph = rnd() * 0.45 * Math.PI, r = 60;
    pos.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) + 4, r * Math.sin(ph) * Math.sin(th));
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#cfd8ff', size: 0.12, fog: false })));
}

// city: instanced blocks with a procedural lit-window facade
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
  const pts = curve.getSpacedPoints(160);
  pts.forEach((p, i) => {
    const tan = curve.getTangentAt(i / (pts.length - 1));
    const side = new THREE.Vector3(-tan.z, 0, tan.x);
    for (let k = 0; k < 3; k++) {
      const dist = 0.55 + rnd() * 3.4;
      const q = p.clone().addScaledVector(side, (rnd() > 0.5 ? 1 : -1) * dist);
      q.x += (rnd() - 0.5) * 0.4; q.z += (rnd() - 0.5) * 0.4;
      const h = 0.12 + Math.pow(rnd(), 2.4) * (dist < 1.3 ? 0.45 : dist < 2.2 ? 1.1 : 2.4); // low near the viaduct
      blocks.push([q, new THREE.Vector3(0.22 + rnd() * 0.3, h, 0.22 + rnd() * 0.3)]);
    }
  });
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(), mat, blocks.length);
  const o = new THREE.Object3D();
  blocks.forEach(([q, s], i) => { o.position.set(q.x, s.y / 2 - 0.02, q.z); o.scale.copy(s); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
  scene.add(inst);
}

// viaduct: deck segments, piers and the glowing pink stripe
{
  const seg = Math.ceil(length / 0.12), piers = Math.ceil(length / 0.45);
  const deck = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: '#8b8b99', roughness: 0.8 }), seg);
  const pier = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.05, 1, 8), new THREE.MeshStandardMaterial({ color: '#6f6f7c', roughness: 0.9 }), piers);
  const o = new THREE.Object3D();
  for (let i = 0; i < seg; i++) {
    const u = i / seg, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    o.position.set(p.x, DECK_Y - 0.05, p.z); o.rotation.set(0, Math.atan2(t.x, t.z), 0); o.scale.set(0.2, 0.1, 0.14);
    o.updateMatrix(); deck.setMatrixAt(i, o.matrix);
  }
  for (let i = 0; i < piers; i++) {
    const p = curve.getPointAt(i / piers);
    o.position.set(p.x, (DECK_Y - 0.1) / 2, p.z); o.rotation.set(0, 0, 0); o.scale.set(1, DECK_Y - 0.1, 1);
    o.updateMatrix(); pier.setMatrixAt(i, o.matrix);
  }
  scene.add(deck, pier);
  const stripePts = curve.getSpacedPoints(400).map(p => p.clone().setY(DECK_Y + 0.02));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stripePts), 400, 0.02, 6, false),
    new THREE.MeshBasicMaterial({ color: PINK })));
}

// the rest of the metro network (Purple Line 1, Blue Line 2), same projection, meeting at District Court
const project = (lat, lng) => new THREE.Vector3((lng - lng0) * Math.cos(lat0 * Math.PI / 180) * 20 / span, 0, -(lat - lat0) * 20 / span);
for (const [key, color] of [['purple', '#a78bfa'], ['blue', '#38bdf8']]) {
  const pts = NET[key].stations.map(([id]) => stationCoordinates[id]).filter(Boolean).map(([la, lo]) => project(la, lo).setY(DECK_Y - 0.12));
  if (pts.length < 2) continue;
  const route = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(route, 360, 0.045, 6, false), new THREE.MeshBasicMaterial({ color })));
  const dotGeo = new THREE.SphereGeometry(0.1, 14, 14);
  const dotMat = new THREE.MeshBasicMaterial({ color });
  const pierMat = new THREE.MeshStandardMaterial({ color: '#5d5d6a', roughness: 0.9 });
  pts.forEach(p => {
    const dot = new THREE.Mesh(dotGeo, dotMat);
    dot.position.copy(p);
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, p.y, 6), pierMat);
    pier.position.set(p.x, p.y / 2, p.z);
    scene.add(dot, pier);
  });
}

// stations: platform, canopy, lit canopy edge, invisible tap target, DOM label
const samples = curve.getSpacedPoints(800);
const stationNodes = STATIONS.map((s, i) => {
  let best = 0, d = Infinity;
  samples.forEach((q, k) => { const dd = q.distanceToSquared(points[i]); if (dd < d) { d = dd; best = k / 800; } });
  const t = curve.getTangentAt(best);
  const g = new THREE.Group();
  g.position.set(points[i].x, DECK_Y, points[i].z);
  g.rotation.y = Math.atan2(t.x, t.z);
  const platform = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.5), new THREE.MeshStandardMaterial({ color: s.isOpen ? '#a5a5b3' : '#4a4a56', roughness: 0.7 }));
  platform.position.y = 0.03;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.52), new THREE.MeshStandardMaterial({ color: '#d8d8e2', roughness: 0.5 }));
  roof.position.y = 0.2;
  const edgeMat = new THREE.MeshBasicMaterial({ color: s.isOpen ? PINK : GREY });
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.012, 0.53), edgeMat);
  edge.position.y = 0.18;
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.9), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.1;
  hit.userData.index = i;
  g.add(platform, roof, edge, hit);
  scene.add(g);
  const label = document.createElement('div');
  label.className = 'label' + (s.isOpen ? '' : ' closed');
  document.getElementById('labels').appendChild(label);
  return { s, g, edgeMat, hit, label, u: best };
});

// light beam above every open station (cyan when focused), visible from the overview
const beamGeo = new THREE.CylinderGeometry(0.035, 0.11, 2.2, 12, 1, true);
stationNodes.forEach(n => {
  const mat = new THREE.MeshBasicMaterial({ color: n.s.isOpen ? PINK : GREY, transparent: true, opacity: n.s.isOpen ? 0.28 : 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(beamGeo, mat);
  beam.position.y = 1.3;
  n.g.add(beam);
  n.beamMat = mat;
});

// street traffic: warm headlights and red tail lights gliding along a few streets near the line
const CARS = 220;
const carMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.025, 0.09), new THREE.MeshBasicMaterial({ color: '#ffffff' }), CARS);
const streets = [];
for (let i = 0; i < 26; i++) {
  const p = curve.getPointAt(rnd());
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

// train: three rounded cars with a lit window band and pink livery
const train = [0, 1, 2].map((_, carIndex) => {
  const car = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.14, 4, 12), new THREE.MeshStandardMaterial({ color: '#e9e9ef', metalness: 0.3, roughness: 0.35 }));
  body.rotation.x = Math.PI / 2;
  const windows = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.03, 0.17), new THREE.MeshBasicMaterial({ color: new THREE.Color('#cfeeff').multiplyScalar(1.6) }));
  windows.position.y = 0.015;
  const livery = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.012, 0.2), new THREE.MeshBasicMaterial({ color: PINK }));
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

// --- interaction -------------------------------------------------------------------------
let focus = -1;
let tour = false;
let tourTimer = null;
let ride = false;
let intro = reduced ? 1 : 0; // 0 → 1 cinematic fly-in
const card = document.getElementById('card');
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('.langs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.getElementById('title-sub').textContent = T[lang].sub;
  document.getElementById('hint').textContent = T[lang].hint;
  document.getElementById('back').textContent = T[lang].back;
  document.getElementById('card-ask').textContent = T[lang].ask;
  document.getElementById('card-plan').textContent = T[lang].plan;
  document.getElementById('btn-ride').textContent = T[lang].ride;
  document.getElementById('btn-overview').textContent = T[lang].overview;
  document.getElementById('btn-tour').textContent = tour ? T[lang].stopTour : T[lang].tour;
  document.getElementById('goto-label').textContent = T[lang].goto;
  document.getElementById('network-note').textContent = T[lang].network;
  const pick = document.getElementById('goto');
  pick.replaceChildren(new Option('—', ''), ...STATIONS.map((st, k) => new Option(`${String(st.order).padStart(2, '0')} · ${nameOf(st)}${st.isOpen ? '' : ' (' + T[lang].closed + ')'}`, String(k))));
  if (focus >= 0) pick.value = String(focus);
  stripDots.forEach((dot, k) => dot.setAttribute('aria-label', nameOf(STATIONS[k])));
  stationNodes.forEach(({ s, label }) => {
    label.innerHTML = '';
    label.append(nameOf(s));
    if (lang !== 'en') { const sm = document.createElement('small'); sm.textContent = s.name_en; label.append(sm); }
  });
  if (focus >= 0) showCard(focus);
}
function showCard(i) {
  const s = STATIONS[i];
  document.getElementById('card-meta').innerHTML = '';
  document.getElementById('card-meta').append(`${String(s.order).padStart(2, '0')}/${STATIONS.length}`);
  if (!s.isOpen) { const b = document.createElement('b'); b.textContent = T[lang].closed; document.getElementById('card-meta').append(b); }
  const nm = document.getElementById('card-name');
  nm.textContent = nameOf(s); nm.lang = lang;
  document.getElementById('card-alt').textContent = [...new Set([s.name_mr, s.name_hi, s.name_en])].join(' · ');
  const prev = STATIONS[i - 1], nxt = STATIONS[i + 1];
  document.getElementById('card-next').textContent = [prev && `↑ ${T[lang].prev}: ${nameOf(prev)}`, nxt && `↓ ${T[lang].next}: ${nameOf(nxt)}`].filter(Boolean).join('   ');
  const q = encodeURIComponent(s.name_en);
  document.getElementById('card-ask').href = `/?station=${q}#sign-assistant`;
  document.getElementById('card-plan').href = `/?station=${q}#journey`;
  card.classList.add('open');
}
function setFocus(i, quiet = false) {
  focus = i;
  if (!quiet) { stopTour(); logActivity('line3d', 'Explored station in 3D', { station: STATIONS[i].name_en }); }
  document.getElementById('goto').value = String(i);
  stripDots.forEach((dot, k) => dot.classList.toggle('on', k === i));
  controls.autoRotate = false;
  ride = false;
  stationNodes.forEach((n, k) => { n.edgeMat.color.copy(k === i ? CYAN : n.s.isOpen ? PINK : GREY); n.beamMat.color.copy(k === i ? CYAN : n.s.isOpen ? PINK : GREY); n.beamMat.opacity = k === i ? 0.55 : n.s.isOpen ? 0.28 : 0.1; });
  showCard(i);
}
document.querySelectorAll('.langs button').forEach(b => b.addEventListener('click', () => {
  lang = b.dataset.lang;
  try { localStorage.setItem('vaatsathi-language', lang); } catch {}
  applyLang();
}));

// bottom line strip: every station at its true position along the line, the train moving on it
const strip = document.getElementById('strip-dots');
const stripTrain = document.getElementById('strip-train');
const stripDots = stationNodes.map((n, k) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.className = 'strip-dot' + (n.s.isOpen ? '' : ' closed') + (k === 0 || k === STATIONS.length - 1 ? ' end' : '');
  dot.style.left = (n.u * 100).toFixed(2) + '%';
  dot.addEventListener('click', () => setFocus(k));
  strip.append(dot);
  return dot;
});
document.getElementById('goto').addEventListener('change', e => { if (e.target.value !== '') setFocus(Number(e.target.value)); });

// tour: visit every open station in order
function stopTour() {
  if (!tour) return;
  tour = false;
  clearInterval(tourTimer);
  document.getElementById('btn-tour').textContent = T[lang].tour;
}
document.getElementById('btn-tour').addEventListener('click', () => {
  if (tour) return stopTour();
  tour = true;
  ride = false;
  document.getElementById('btn-tour').textContent = T[lang].stopTour;
  const open = STATIONS.map((st, k) => (st.isOpen ? k : -1)).filter(k => k >= 0);
  let step = Math.max(0, open.indexOf(focus) + 1);
  const go = () => { setFocus(open[step % open.length], true); step++; };
  go();
  tourTimer = setInterval(go, reduced ? 4000 : 3200);
  logActivity('line3d', 'Toured the line in 3D');
});
canvas.addEventListener('pointerdown', () => stopTour());

const ray = new THREE.Raycaster();
const ptr = new THREE.Vector2();
let down = null;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return; // a drag, not a tap
  ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(stationNodes.map(n => n.hit))[0];
  if (hit) setFocus(hit.object.userData.index);
});

// --- loop ----------------------------------------------------------------------------------
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  composer.setSize(innerWidth, innerHeight);
  bloom.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();
applyLang();

const clock = new THREE.Clock();
const v = new THREE.Vector3();
let frames = 0, since = performance.now(), lowFor = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  // train shuttles Maan ↔ District Court
  const u = reduced ? 0.42 : (t * 0.018) % 1;
  const head = u < 0.5 ? u * 2 : 2 - u * 2, dir = u < 0.5 ? 1 : -1;
  stripTrain.style.left = (head * 100).toFixed(2) + '%';
  stripTrain.classList.toggle('back', dir < 0);
  train.forEach((car, i) => {
    const at = THREE.MathUtils.clamp(head - dir * i * 0.26 / length, 0.001, 0.999);
    const p = curve.getPointAt(at), tan = curve.getTangentAt(at);
    car.position.set(p.x, DECK_Y + 0.07, p.z);
    car.rotation.y = Math.atan2(tan.x, tan.z);
  });
  // street traffic
  const o3 = new THREE.Object3D();
  cars.forEach((c, i) => {
    c.u = (c.u + c.dir * c.speed * dt * 0.25 + 1) % 1;
    const along = c.u * 18;
    if (c.st.vertical) { o3.position.set(c.st.x + c.dir * 0.04, 0.02, c.st.z + along); o3.rotation.set(0, 0, 0); }
    else { o3.position.set(c.st.x + along, 0.02, c.st.z + c.dir * 0.04); o3.rotation.set(0, Math.PI / 2, 0); }
    o3.updateMatrix();
    carMesh.setMatrixAt(i, o3.matrix);
  });
  carMesh.instanceMatrix.needsUpdate = true;
  // cinematic fly-in: from high above Maan sweeping to the overview
  if (intro < 1 && focus < 0 && !ride) {
    intro = Math.min(1, intro + dt / 4.5);
    const e = 1 - Math.pow(1 - intro, 3);
    const start = points[0];
    camera.position.set(THREE.MathUtils.lerp(start.x - 2, -6, e), THREE.MathUtils.lerp(22, 9, e), THREE.MathUtils.lerp(start.z + 2, 13, e));
    controls.target.set(THREE.MathUtils.lerp(start.x, 0, e), 0, THREE.MathUtils.lerp(start.z, 0, e));
  }
  // ride the train: chase camera behind the first car
  const wantBloom = ride ? 0.35 : focus >= 0 ? 0.45 : 0.85; // softer glow close up
  bloom.strength += (wantBloom - bloom.strength) * Math.min(1, dt * 3);
  stationNodes.forEach((n, k) => { n.g.children[n.g.children.length - 1].visible = !ride && (focus < 0 || Math.abs(k - focus) > 1 || k === focus); });
  if (ride) {
    const head = train[0];
    const back = new THREE.Vector3(0.12, 0.3, -0.85).applyEuler(head.rotation).add(head.position);
    camera.position.lerp(back, reduced ? 1 : 1 - Math.exp(-dt * 3));
    controls.target.lerp(v.copy(head.position).add(new THREE.Vector3(0, 0.05, 0.6).applyEuler(head.rotation)), 1 - Math.exp(-dt * 4));
  }
  // fly to the focused station
  if (focus >= 0 && !ride) {
    const p = points[focus];
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.5);
    controls.target.lerp(v.set(p.x, DECK_Y, p.z + 0.6), k);
    camera.position.lerp(v.set(p.x - 1.6, 2.4, p.z + 3.4), k * 0.6);
  }
  controls.update();
  composer.render();
  // DOM labels: termini + every 4th stop, or the focused stop and its neighbours
  stationNodes.forEach((n, i) => {
    const show = focus >= 0 ? Math.abs(i - focus) <= 1 : i % 4 === 0 || i === STATIONS.length - 1;
    v.set(n.g.position.x, DECK_Y + 0.45, n.g.position.z).project(camera);
    const visible = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    n.label.style.opacity = visible ? '1' : '0';
    n.label.classList.toggle('focus', i === focus);
    n.label.style.left = `${(v.x + 1) / 2 * innerWidth}px`;
    n.label.style.top = `${(1 - v.y) / 2 * innerHeight}px`;
  });
  // FPS watchdog: drop pixel ratio if a phone struggles
  frames++;
  const now = performance.now();
  if (now - since > 1000) {
    lowFor = frames < 30 ? lowFor + 1 : 0;
    if (lowFor === 2) renderer.setPixelRatio(1);
    frames = 0; since = now;
  }
});

// ride / overview buttons
document.getElementById('btn-ride').addEventListener('click', () => {
  stopTour();
  ride = !ride;
  focus = -1;
  card.classList.remove('open');
  controls.autoRotate = false;
  intro = 1;
  logActivity('line3d', ride ? 'Rode the train in 3D' : 'Stopped riding');
});
document.getElementById('btn-overview').addEventListener('click', () => {
  stopTour();
  ride = false;
  focus = -1;
  intro = reduced ? 1 : 0;
  card.classList.remove('open');
  controls.autoRotate = !reduced;
});
