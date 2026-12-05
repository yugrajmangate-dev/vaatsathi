// Pink Line 3D: an elevated viaduct on piers through a lit night city, station platforms with canopies
// and a three-car train shuttling Maan ↔ District Court. Procedural only: no models, textures or network.
// Station facts come from /pink-line-stations.json (Wikidata CC0 + Wikipedia CC BY-SA; docs in data/).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const T = {
  en: { sub: '3D', hint: 'Tap a station · drag to rotate · pinch to zoom', ask: 'Ask VaatSathi here', plan: 'Plan a trip', closed: 'Not open yet', back: '← VaatSathi' },
  mr: { sub: '3D नकाशा', hint: 'स्टेशनवर टॅप करा · फिरवण्यासाठी ओढा · झूम करा', ask: 'इथे वाटसाथीला विचारा', plan: 'प्रवास ठरवा', closed: 'अजून सुरू नाही', back: '← वाटसाथी' },
  hi: { sub: '3D नक्शा', hint: 'स्टेशन पर टैप करें · घुमाने के लिए खींचें · ज़ूम करें', ask: 'यहाँ वाटसाथी से पूछें', plan: 'यात्रा तय करें', closed: 'अभी शुरू नहीं', back: '← वाटसाथी' }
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
  return { s, g, edgeMat, hit, label };
});

// train: three rounded cars with a lit window band and pink livery
const train = [0, 1, 2].map(() => {
  const car = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.14, 4, 12), new THREE.MeshStandardMaterial({ color: '#e9e9ef', metalness: 0.3, roughness: 0.35 }));
  body.rotation.x = Math.PI / 2;
  const windows = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.03, 0.17), new THREE.MeshBasicMaterial({ color: '#cfeeff' }));
  windows.position.y = 0.015;
  const livery = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.012, 0.2), new THREE.MeshBasicMaterial({ color: PINK }));
  livery.position.y = -0.025;
  car.add(body, windows, livery);
  scene.add(car);
  return car;
});

// --- interaction -------------------------------------------------------------------------
let focus = -1;
const card = document.getElementById('card');
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('.langs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.getElementById('title-sub').textContent = T[lang].sub;
  document.getElementById('hint').textContent = T[lang].hint;
  document.getElementById('back').textContent = T[lang].back;
  document.getElementById('card-ask').textContent = T[lang].ask;
  document.getElementById('card-plan').textContent = T[lang].plan;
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
  card.classList.add('open');
}
function setFocus(i) {
  focus = i;
  controls.autoRotate = false;
  stationNodes.forEach((n, k) => n.edgeMat.color.copy(k === i ? CYAN : n.s.isOpen ? PINK : GREY));
  showCard(i);
}
document.querySelectorAll('.langs button').forEach(b => b.addEventListener('click', () => {
  lang = b.dataset.lang;
  try { localStorage.setItem('vaatsathi-language', lang); } catch {}
  applyLang();
}));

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
  train.forEach((car, i) => {
    const at = THREE.MathUtils.clamp(head - dir * i * 0.26 / length, 0.001, 0.999);
    const p = curve.getPointAt(at), tan = curve.getTangentAt(at);
    car.position.set(p.x, DECK_Y + 0.07, p.z);
    car.rotation.y = Math.atan2(tan.x, tan.z);
  });
  // fly to the focused station
  if (focus >= 0) {
    const p = points[focus];
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.5);
    controls.target.lerp(v.set(p.x, DECK_Y, p.z + 0.6), k);
    camera.position.lerp(v.set(p.x - 1.6, 2.4, p.z + 3.4), k * 0.6);
  }
  controls.update();
  renderer.render(scene, camera);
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
