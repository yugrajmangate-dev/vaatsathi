"use client";

import { Html, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { t } from "@/lib/i18n";
import { STATIONS, stationName } from "@/lib/stations";
import type { Lang } from "@/lib/types";

const PINK = new THREE.Color("#ff2e88");
const CYAN = new THREE.Color("#22d3ee");
const GREY = new THREE.Color("#5a5a6e");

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

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
}: {
  focusId: string | null;
  selectedId: string | null;
  onFocus: (id: string) => void;
  onSlow: () => void;
}) {
  const points = useMemo(() => project(), []);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points, false, "centripetal"), [points]);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 200, 0.16, 8, false), [curve]);
  const train = useRef<THREE.Mesh>(null);
  const nodes = useRef<(THREE.Mesh | null)[]>([]);
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();
  const still = reducedMotion();
  const fps = useRef({ frames: 0, since: 0, lowFor: 0 });
  const focusIdx = STATIONS.findIndex((s) => s.id === focusId);
  const target = useRef(new THREE.Vector3());

  useFrame((state, dt) => {
    // FPS watchdog: under 30 FPS for 2 s → fall back to the list (DESIGN.md §5)
    const f = fps.current;
    f.frames++;
    const now = performance.now();
    if (!f.since) f.since = now;
    if (now - f.since > 500) {
      const rate = (f.frames * 1000) / (now - f.since);
      f.lowFor = rate < 30 ? f.lowFor + (now - f.since) : 0;
      f.frames = 0;
      f.since = now;
      if (f.lowFor > 2000) onSlow();
    }

    const time = state.clock.elapsedTime;
    if (train.current) {
      const u = still ? 0.5 : (time * 0.035) % 1;
      const ping = u < 0.5 ? u * 2 : 2 - u * 2; // shuttle Maan ↔ District Court
      const p = curve.getPointAt(ping);
      const ahead = curve.getPointAt(Math.min(0.999, Math.max(0.001, ping + (u < 0.5 ? 0.01 : -0.01))));
      train.current.position.copy(p).setY(0.25);
      train.current.lookAt(ahead.setY(0.25));
    }
    nodes.current.forEach((m, i) => {
      if (!m) return;
      const s = STATIONS[i];
      const base = i === focusIdx ? 1.8 : 1;
      const pulse = s.isOpen && !still ? 1 + Math.sin(time * 2.4 + i * 0.6) * 0.08 : 1;
      const k = THREE.MathUtils.damp(m.scale.x, base * pulse, 8, dt);
      m.scale.setScalar(k);
    });
    // fly-to: ease the orbit target towards the focused station
    if (focusIdx >= 0 && controls.current) {
      target.current.copy(points[focusIdx]).add(new THREE.Vector3(0, 0, 3.2)); // keep the stop above the StationCard
      const c = controls.current as unknown as { target: THREE.Vector3; update: () => void };
      if (still) c.target.copy(target.current);
      else c.target.lerp(target.current, 1 - Math.exp(-dt * 4));
      c.update();
    }
  });

  useEffect(() => {
    camera.position.set(0, 22, 17);
    camera.lookAt(0, 0, 0);
  }, [camera]);

  return (
    <>
      <color attach="background" args={["#0b0b12"]} />
      <fog attach="fog" args={["#0b0b12", 22, 48]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[6, 12, 4]} intensity={1.1} />

      {/* ground grid: faint, like a map sheet */}
      <gridHelper args={[60, 30, "#1d1d2a", "#16161f"]} position={[0, -0.3, 0]} />

      <mesh geometry={tube}>
        <meshStandardMaterial color={PINK} emissive={PINK} emissiveIntensity={0.9} roughness={0.4} />
      </mesh>

      {points.map((p, i) => {
        const s = STATIONS[i];
        const isSel = s.id === selectedId;
        const color = isSel ? CYAN : s.isOpen ? PINK : GREY;
        const showLabel = focusIdx >= 0 ? Math.abs(i - focusIdx) <= 1 : i === 0 || i === STATIONS.length - 1;
        return (
          <group key={s.id} position={p}>
            <mesh
              ref={(m) => {
                nodes.current[i] = m;
              }}
              onClick={(e) => {
                e.stopPropagation();
                onFocus(s.id);
              }}
              onPointerOver={() => (document.body.style.cursor = "pointer")}
              onPointerOut={() => (document.body.style.cursor = "")}
            >
              <icosahedronGeometry args={[0.38, 1]} />
              <meshStandardMaterial
                color={s.isOpen ? "#0b0b12" : "#20202b"}
                emissive={color}
                emissiveIntensity={s.isOpen ? 0.55 : 0.15}
                roughness={0.3}
              />
            </mesh>
            {/* bigger invisible hit target for fingers */}
            <mesh visible={false} onClick={(e) => (e.stopPropagation(), onFocus(s.id))}>
              <sphereGeometry args={[0.9, 8, 8]} />
            </mesh>
            {(
              <Html position={[0, 0.9, 0]} center distanceFactor={14} zIndexRange={[20, 0]} style={{ pointerEvents: "none", opacity: showLabel ? 1 : 0, transition: "opacity 0.3s" }}>
                <div
                  className={`rounded-md border px-2 py-1 text-center whitespace-nowrap ${
                    i === focusIdx ? "border-cyan bg-bg text-ink" : "border-line bg-bg/90 text-muted"
                  }`}
                >
                  <div lang="mr" className="text-sm font-bold">
                    {s.name_mr}
                  </div>
                  <div className="text-[0.7rem]">{s.name_en}</div>
                </div>
              </Html>
            )}
          </group>
        );
      })}

      <mesh ref={train}>
        <capsuleGeometry args={[0.18, 0.7, 4, 8]} />
        <meshStandardMaterial color="#f5f5f7" emissive={CYAN} emissiveIntensity={0.35} />
      </mesh>

      <OrbitControls
        ref={controls}
        enablePan={false}
        minDistance={6}
        maxDistance={34}
        minPolarAngle={0.25}
        maxPolarAngle={1.2}
        autoRotate={!still && focusIdx < 0}
        autoRotateSpeed={0.35}
        makeDefault
      />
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
      <div className="h-[62vh] min-h-[420px] w-full touch-none" aria-hidden="true">
        <Canvas dpr={[1, 1.5]} camera={{ fov: 45, near: 0.1, far: 120 }} gl={{ antialias: true, powerPreference: "low-power" }}>
          <Scene focusId={focusId} selectedId={selectedId} onFocus={setFocusId} onSlow={onFail} />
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
      <p className="sr-only">{t(lang, "chooseStation")}: use the station list for screen readers.</p>
    </div>
  );
}
