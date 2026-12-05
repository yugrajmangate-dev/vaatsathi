"use client";

import { Html, OrbitControls, RoundedBox, Stars } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { t } from "@/lib/i18n";
import { STATIONS, stationName } from "@/lib/stations";
import type { Lang } from "@/lib/types";

/*
 * "The Pink Line" at night: an elevated viaduct on pillars through a lit city, station platforms
 * with canopies, and a three-car train. Everything is procedural (no models, textures or network).
 * Stylised scale: the 23 km line is ~20 units wide; heights are exaggerated so the viaduct reads.
 */

const PINK = new THREE.Color("#ff2e88");
const CYAN = new THREE.Color("#22d3ee");
const GREY = new THREE.Color("#5a5a6e");
const DECK_Y = 0.62;

// DESIGN.md §5: x = (lng − lng₀)·cos(lat₀), z = −(lat − lat₀), normalised to ~20 units wide.
function project() {
  const lat0 = STATIONS.reduce((a, s) => a + s.lat, 0) / STATIONS.length;
  const lng0 = STATIONS.reduce((a, s) => a + s.lng, 0) / STATIONS.length;
  const raw = STATIONS.map((s) => [(s.lng - lng0) * Math.cos((lat0 * Math.PI) / 180), -(s.lat - lat0)]);
  const xs = raw.map((p) => p[0]);
  const zs = raw.map((p) => p[1]);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) || 1;
  const k = 20 / span;
  return raw.map(([x, z]) => new THREE.Vector3(x * k, 0, z * k));
}

// Deterministic pseudo-random so the city looks the same on every load.
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** Procedural facade: dark concrete with a scatter of warm and cool lit windows. */
function windowTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#14141c";
  g.fillRect(0, 0, 64, 128);
  const r = rng(7);
  for (let y = 4; y < 128; y += 8) {
    for (let x = 4; x < 64; x += 8) {
      const v = r();
      g.fillStyle = v > 0.72 ? (v > 0.93 ? "#bfe9ff" : "#ffcf7a") : "#1d1d28";
      g.fillRect(x, y, 4, 5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function City({ curve }: { curve: THREE.CatmullRomCurve3 }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tex = useMemo(() => windowTexture(), []);
  const blocks = useMemo(() => {
    const r = rng(42);
    const out: { p: THREE.Vector3; s: THREE.Vector3 }[] = [];
    const pts = curve.getSpacedPoints(160);
    for (let i = 0; i < pts.length; i++) {
      const tan = curve.getTangentAt(i / (pts.length - 1));
      const side = new THREE.Vector3(-tan.z, 0, tan.x);
      for (let k = 0; k < 3; k++) {
        const dir = r() > 0.5 ? 1 : -1;
        const dist = 0.55 + r() * 3.4;
        const p = pts[i].clone().addScaledVector(side, dir * dist);
        p.x += (r() - 0.5) * 0.4;
        p.z += (r() - 0.5) * 0.4;
        const h = 0.12 + Math.pow(r(), 2.4) * (dist < 1.3 ? 0.45 : dist < 2.2 ? 1.1 : 2.4); // low near the viaduct
        out.push({ p, s: new THREE.Vector3(0.22 + r() * 0.3, h, 0.22 + r() * 0.3) });
      }
    }
    return out;
  }, [curve]);

  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    blocks.forEach((b, i) => {
      o.position.set(b.p.x, b.s.y / 2 - 0.02, b.p.z);
      o.scale.copy(b.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [blocks]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, blocks.length]}>
      <boxGeometry />
      <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.9} roughness={0.9} />
    </instancedMesh>
  );
}

function Viaduct({ curve, length }: { curve: THREE.CatmullRomCurve3; length: number }) {
  const deck = useRef<THREE.InstancedMesh>(null);
  const piers = useRef<THREE.InstancedMesh>(null);
  const seg = Math.ceil(length / 0.12);
  const pierCount = Math.ceil(length / 0.45);
  const stripe = useMemo(() => {
    const pts = curve.getSpacedPoints(400).map((p) => p.clone().setY(DECK_Y + 0.02));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.018, 6, false);
  }, [curve]);

  useEffect(() => {
    const o = new THREE.Object3D();
    for (let i = 0; i < seg; i++) {
      const u = i / seg;
      const p = curve.getPointAt(u);
      const tan = curve.getTangentAt(u);
      o.position.set(p.x, DECK_Y - 0.05, p.z);
      o.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
      o.scale.set(0.2, 0.1, 0.14);
      o.updateMatrix();
      deck.current?.setMatrixAt(i, o.matrix);
    }
    for (let i = 0; i < pierCount; i++) {
      const p = curve.getPointAt(i / pierCount);
      o.position.set(p.x, (DECK_Y - 0.1) / 2, p.z);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, DECK_Y - 0.1, 1);
      o.updateMatrix();
      piers.current?.setMatrixAt(i, o.matrix);
    }
    if (deck.current) deck.current.instanceMatrix.needsUpdate = true;
    if (piers.current) piers.current.instanceMatrix.needsUpdate = true;
  }, [curve, seg, pierCount]);

  return (
    <group>
      <instancedMesh ref={deck} args={[undefined, undefined, seg]}>
        <boxGeometry />
        <meshStandardMaterial color="#8b8b99" roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={piers} args={[undefined, undefined, pierCount]}>
        <cylinderGeometry args={[0.035, 0.05, 1, 8]} />
        <meshStandardMaterial color="#6f6f7c" roughness={0.9} />
      </instancedMesh>
      {/* the pink line itself: an emissive stripe along the deck */}
      <mesh geometry={stripe}>
        <meshStandardMaterial color={PINK} emissive={PINK} emissiveIntensity={2.2} toneMapped={false} />
      </mesh>
    </group>
  );
}

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function Train({ curve }: { curve: THREE.CatmullRomCurve3 }) {
  const cars = useRef<(THREE.Group | null)[]>([]);
  const still = useMemo(() => reducedMotion(), []);
  const len = useMemo(() => curve.getLength(), [curve]);
  useFrame(({ clock }) => {
    const u = still ? 0.42 : (clock.elapsedTime * 0.018) % 1;
    const head = u < 0.5 ? u * 2 : 2 - u * 2; // shuttle Maan ↔ District Court
    const forward = u < 0.5 ? 1 : -1;
    cars.current.forEach((g, i) => {
      if (!g) return;
      const at = THREE.MathUtils.clamp(head - (forward * (i * 0.26)) / len, 0.001, 0.999);
      const p = curve.getPointAt(at);
      const tan = curve.getTangentAt(at);
      g.position.set(p.x, DECK_Y + 0.07, p.z);
      g.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
    });
  });
  return (
    <group>
      {[0, 1, 2].map((i) => (
        <group
          key={i}
          ref={(g) => {
            cars.current[i] = g;
          }}
        >
          <RoundedBox args={[0.1, 0.1, 0.24]} radius={0.025} smoothness={2}>
            <meshStandardMaterial color="#e9e9ef" metalness={0.3} roughness={0.35} />
          </RoundedBox>
          {/* lit window band + pink livery stripe */}
          <mesh position={[0, 0.018, 0]}>
            <boxGeometry args={[0.102, 0.03, 0.2]} />
            <meshStandardMaterial color="#0c0c14" emissive="#cfeeff" emissiveIntensity={1.4} toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.025, 0]}>
            <boxGeometry args={[0.103, 0.012, 0.23]} />
            <meshStandardMaterial color={PINK} emissive={PINK} emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function Scene({
  focusId,
  selectedId,
  onFocus,
  onSlow,
  lang,
}: {
  focusId: string | null;
  selectedId: string | null;
  onFocus: (id: string) => void;
  onSlow: () => void;
  lang: Lang;
}) {
  const points = useMemo(() => project(), []);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points, false, "centripetal"), [points]);
  const length = useMemo(() => curve.getLength(), [curve]);
  // curve parameter nearest each station (orients the platforms along the line)
  const stationRot = useMemo(() => {
    const samples = curve.getSpacedPoints(800);
    return points.map((p) => {
      let best = 0;
      let d = Infinity;
      samples.forEach((s, i) => {
        const dd = s.distanceToSquared(p);
        if (dd < d) {
          d = dd;
          best = i / 800;
        }
      });
      const tan = curve.getTangentAt(best);
      return Math.atan2(tan.x, tan.z);
    });
  }, [curve, points]);
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();
  const still = useMemo(() => reducedMotion(), []);
  const fps = useRef({ frames: 0, since: 0, lowFor: 0 });
  const focusIdx = STATIONS.findIndex((s) => s.id === focusId);

  useEffect(() => {
    camera.position.set(-6, 9, 13);
  }, [camera]);

  useFrame((_, dt) => {
    // FPS watchdog: under 30 FPS for 2 s → fall back to the list (DESIGN.md §5)
    const f = fps.current;
    const now = performance.now();
    if (!f.since) f.since = now;
    f.frames++;
    if (now - f.since > 500) {
      const rate = (f.frames * 1000) / (now - f.since);
      f.lowFor = rate < 30 ? f.lowFor + (now - f.since) : 0;
      f.frames = 0;
      f.since = now;
      if (f.lowFor > 2000) onSlow();
    }
    // fly-to: ease target and camera towards the focused station (instant with reduced motion)
    const c = controls.current as unknown as { target: THREE.Vector3; update: () => void } | null;
    if (focusIdx >= 0 && c) {
      const p = points[focusIdx];
      const k = still ? 1 : 1 - Math.exp(-dt * 2.5);
      c.target.lerp(new THREE.Vector3(p.x, DECK_Y, p.z + 0.6), k);
      const goalCam = new THREE.Vector3(p.x - 1.6, 2.4, p.z + 3.4);
      if (camera.position.distanceTo(goalCam) > 0.05) camera.position.lerp(goalCam, k * 0.6);
      c.update();
    }
  });

  return (
    <>
      <color attach="background" args={["#07070d"]} />
      <fog attach="fog" args={["#07070d", 10, 34]} />
      <hemisphereLight args={["#5a6a9a", "#0b0b12", 0.55]} />
      <directionalLight position={[-8, 12, 6]} intensity={0.9} color="#c9d4ff" />
      <Stars radius={60} depth={20} count={1200} factor={2.2} fade speed={still ? 0 : 0.3} />

      <mesh rotation-x={-Math.PI / 2} position-y={-0.02}>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#0d0d14" roughness={1} />
      </mesh>
      <gridHelper args={[80, 120, "#191924", "#13131b"]} />

      <City curve={curve} />
      <Viaduct curve={curve} length={length} />

      {points.map((p, i) => {
        const s = STATIONS[i];
        const isFocus = i === focusIdx;
        const accent = s.id === selectedId || isFocus ? CYAN : s.isOpen ? PINK : GREY;
        const showLabel = focusIdx >= 0 ? Math.abs(i - focusIdx) <= 1 : i % 4 === 0 || i === STATIONS.length - 1;
        return (
          <group key={s.id} position={[p.x, DECK_Y, p.z]} rotation-y={stationRot[i]}>
            {/* platform + canopy roof with a lit edge */}
            <mesh position={[0, 0.03, 0]}>
              <boxGeometry args={[0.32, 0.04, 0.5]} />
              <meshStandardMaterial color={s.isOpen ? "#a5a5b3" : "#4a4a56"} roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <boxGeometry args={[0.36, 0.02, 0.52]} />
              <meshStandardMaterial color="#d8d8e2" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.18, 0]}>
              <boxGeometry args={[0.37, 0.01, 0.53]} />
              <meshStandardMaterial
                color={accent}
                emissive={accent}
                emissiveIntensity={s.isOpen || isFocus ? 2 : 0.4}
                toneMapped={false}
              />
            </mesh>
            {/* invisible tap target */}
            <mesh
              position={[0, 0.1, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onFocus(s.id);
              }}
              onPointerOver={() => (document.body.style.cursor = "pointer")}
              onPointerOut={() => (document.body.style.cursor = "")}
            >
              <boxGeometry args={[0.9, 0.6, 0.9]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <Html
              position={[0, 0.55, 0]}
              center
              distanceFactor={2.6}
              zIndexRange={[20, 0]}
              style={{ pointerEvents: "none", opacity: showLabel ? 1 : 0, transition: "opacity 0.3s" }}
            >
              <div
                className={`rounded-md border px-2 py-1 text-center whitespace-nowrap ${
                  isFocus ? "border-cyan bg-bg text-ink" : "border-line bg-bg/85 text-muted"
                }`}
              >
                <div lang={lang} className="text-sm font-bold">
                  {stationName(s, lang)}
                </div>
                {lang !== "en" && <div className="text-[0.68rem]">{s.name_en}</div>}
              </div>
            </Html>
          </group>
        );
      })}

      <Train curve={curve} />

      <OrbitControls
        ref={controls}
        enablePan={false}
        minDistance={1.5}
        maxDistance={30}
        minPolarAngle={0.3}
        maxPolarAngle={1.32}
        autoRotate={!still && focusIdx < 0}
        autoRotateSpeed={0.3}
        makeDefault
      />

      <EffectComposer multisampling={0}>
        <Bloom intensity={0.9} luminanceThreshold={0.55} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette offset={0.3} darkness={0.6} />
      </EffectComposer>
    </>
  );
}

export default function PinkLine3D({
  lang,
  selectedId,
  onSelect,
  onFail,
}: {
  lang: Lang;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onFail: () => void;
}) {
  const [focusId, setFocusId] = useState<string | null>(selectedId);
  const [ok] = useState(() => hasWebGL());
  useEffect(() => {
    if (!ok) onFail();
  }, [ok, onFail]);
  const focus = STATIONS.find((s) => s.id === focusId);
  if (!ok) return null;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line">
      <div className="h-[64vh] min-h-[440px] w-full touch-none" aria-hidden="true">
        <Canvas dpr={[1, 1.5]} camera={{ fov: 42, near: 0.05, far: 120 }} gl={{ antialias: true, powerPreference: "high-performance" }}>
          <Scene focusId={focusId} selectedId={selectedId} onFocus={setFocusId} onSlow={onFail} lang={lang} />
        </Canvas>
      </div>

      {/* StationCard: slides up when a station is tapped */}
      <div
        className={`absolute inset-x-3 bottom-3 rounded-xl border border-line bg-bg/95 p-4 transition-transform duration-300 ${
          focus ? "translate-y-0" : "translate-y-[140%]"
        }`}
      >
        {focus && (
          <>
            <p className="sign-label">
              {String(focus.order).padStart(2, "0")}/{STATIONS.length}
              {!focus.isOpen && <span className="ml-2 text-[var(--vs-amber)]">{t(lang, "notOpenYet")}</span>}
            </p>
            <p lang={lang} className="mt-1 text-2xl font-extrabold">
              {stationName(focus, lang)}
            </p>
            <p className="text-sm text-muted">
              {[focus.name_mr, focus.name_hi, focus.name_en].filter((n, i, a) => a.indexOf(n) === i).join(" · ")}
            </p>
            <button
              onClick={() => onSelect(focus.id)}
              className="mt-3 min-h-12 w-full rounded-xl bg-pink px-4 text-lg font-extrabold text-bg"
            >
              {t(lang, "imHere")}
            </button>
          </>
        )}
      </div>
      {!focus && (
        <p className="pointer-events-none absolute top-3 left-3 rounded-md bg-bg/80 px-2 py-1 text-xs font-semibold text-muted">
          {t(lang, "chooseStation")}
        </p>
      )}
    </div>
  );
}
