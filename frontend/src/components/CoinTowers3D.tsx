import React, { useMemo, useRef } from 'react';
import { View } from 'react-native';
import { Canvas, useFrame } from '@react-three/fiber/native';
import * as THREE from 'three';

// Four towers of gold coins that grow like a rising bar chart.
const TOWERS = [3, 5, 4, 7];
const COIN_H = 0.13;
const GAP = 0.86;
const CYCLE = 10;
// Timeline (s): coins drop & stack 0–3.8 · growth arrow draws 3.8–4.6 · hold
// · trend turns down (red) 5.8–6.8 · everything shatters 6.9–8.6 · rest → loop
const T_LINE = 3.8, T_DOWN = 5.8, T_SHATTER = 6.9;
const UP_Y = [0.55, 0.85, 0.75, 1.15];
const DOWN_Y = [1.15, 0.7, 0.4, 0.12];
const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const Y_AXIS = new THREE.Vector3(0, 1, 0);

type CoinSpec = { tower: number; level: number; delay: number };

function Scene() {
  const root = useRef<THREE.Group>(null);
  const coins = useRef<(THREE.Group | null)[]>([]);
  const glow = useRef<THREE.Mesh>(null);
  const shadows = useRef<(THREE.Mesh | null)[]>([]);
  const segs = useRef<(THREE.Mesh | null)[]>([]);
  const head = useRef<THREE.Mesh>(null);
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), up: new THREE.Color('#3BE39B'), down: new THREE.Color('#FF4D6A'), col: new THREE.Color() }), []);

  const specs = useMemo<CoinSpec[]>(() => {
    const out: CoinSpec[] = [];
    let n = 0;
    const max = Math.max(...TOWERS);
    for (let level = 0; level < max; level++)
      TOWERS.forEach((h, tower) => { if (level < h) out.push({ tower, level, delay: n++ * 0.16 }); });
    return out;
  }, []);

  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FFCF5C', metalness: 0.55, roughness: 0.24, emissive: '#7A4800', emissiveIntensity: 0.5 }), []);
  const rim = useMemo(() => new THREE.MeshStandardMaterial({ color: '#E39A34', metalness: 0.6, roughness: 0.3, emissive: '#5A3300', emissiveIntensity: 0.45 }), []);
  const face = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FFE08A', metalness: 0.55, roughness: 0.14, emissive: '#8A5A10', emissiveIntensity: 0.45 }), []);
  const lineMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3BE39B', emissive: '#1A7A50', emissiveIntensity: 0.9, metalness: 0.2, roughness: 0.3 }), []);
  const plate = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6A1FB8', metalness: 0.2, roughness: 0.45, transparent: true, opacity: 0.55 }), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const c = t % CYCLE;
    if (root.current) {
      root.current.rotation.y = -0.5 + Math.sin(t * 0.28) * 0.28;
      root.current.position.y = -0.1 + Math.sin(t * 0.8) * 0.03;
    }
    const x0 = -((TOWERS.length - 1) * GAP) / 2;
    const shatterT = Math.max(0, c - T_SHATTER);
    const G = 6;

    specs.forEach((s, i) => {
      const g = coins.current[i];
      if (!g) return;
      const FALL = 0.62;                       // seconds to fall 3 units under gravity
      const since = c - s.delay;
      const local = THREE.MathUtils.clamp(since / FALL, 0, 1);
      const restY = s.level * COIN_H;
      let x = x0 + s.tower * GAP, y: number, z = 0, rx: number, ry: number, rz: number;
      if (local < 1) {
        y = restY + 3 * (1 - local * local);      // accelerating fall
        rx = (1 - local) * 1.4 * (hash(i + 2) - 0.5);
        ry = (1 - local) * 5 + s.level * 0.4;
        rz = (1 - local) * 0.9 * (hash(i + 9) - 0.5);
      } else {
        const tau = since - FALL;                 // after impact: damped bounce + wobble settling flat
        y = restY + 0.07 * Math.exp(-7 * tau) * Math.abs(Math.sin(16 * tau));
        rx = 0.22 * Math.exp(-5 * tau) * Math.sin(19 * tau);
        rz = 0.16 * Math.exp(-5 * tau) * Math.cos(17 * tau);
        ry = s.level * 0.4;
      }
      if (shatterT > 0) {
        // burst outward from the centre, then fall under gravity while tumbling
        // shock travels down from the top of each tower, so it crumbles rather than pops
        const tt = Math.max(0, shatterT - (TOWERS[s.tower] - s.level) * 0.035);
        const vx = (hash(i) - 0.5) * 3 + x * 0.6, vy = 1.2 + hash(i + 7) * 2.2, vz = 0.6 + hash(i + 13) * 2.6;
        x += vx * tt; y += vy * tt - 0.5 * G * tt * tt; z += vz * tt;
        rx += tt * (4 + hash(i + 3) * 8); rz += tt * (3 + hash(i + 5) * 6);
      }
      g.position.set(x, y, z);
      g.rotation.set(rx, ry, rz);
      const fade = 1 - THREE.MathUtils.smoothstep(shatterT, 0.9, 1.6);
      g.scale.setScalar(since > 0 ? Math.max(0.001, fade) : 0.001);
    });

    // Trend line: draws upward, then bends down and turns red, then breaks apart
    const draw = THREE.MathUtils.clamp((c - T_LINE) / 0.8, 0, 1);
    const turn = THREE.MathUtils.smoothstep(c, T_DOWN, T_DOWN + 1);
    tmp.col.copy(tmp.up).lerp(tmp.down, turn);
    lineMat.color.copy(tmp.col); lineMat.emissive.copy(tmp.col).multiplyScalar(0.45);
    const pt = (k: number, out: THREE.Vector3) =>
      out.set(x0 + k * GAP, THREE.MathUtils.lerp(UP_Y[k], DOWN_Y[k], turn) + (TOWERS[k] - 1) * COIN_H * (1 - turn) * 0, 0.45);
    for (let k = 0; k < 3; k++) {
      const m = segs.current[k];
      if (!m) continue;
      const segDraw = THREE.MathUtils.clamp(draw * 3 - k, 0, 1);
      pt(k, tmp.a); pt(k + 1, tmp.b);
      tmp.d.subVectors(tmp.b, tmp.a);
      const len = tmp.d.length() * segDraw;
      tmp.d.normalize();
      m.position.copy(tmp.a).addScaledVector(tmp.d, len / 2);
      m.quaternion.setFromUnitVectors(Y_AXIS, tmp.d);
      m.scale.set(1, Math.max(0.001, len), 1);
      if (shatterT > 0) {
        const tt = shatterT;
        m.position.x += (k - 1) * 1.2 * tt; m.position.y += 1.2 * tt - 0.5 * G * tt * tt; m.position.z += 1.5 * tt;
        m.rotateZ(tt * (k - 1 || 1) * 3);
      }
      m.visible = segDraw > 0 && shatterT < 1.6;
      if (shatterT > 0) m.scale.multiplyScalar(Math.max(0.001, 1 - THREE.MathUtils.smoothstep(shatterT, 0.8, 1.5)));
    }
    if (head.current) {
      pt(3, tmp.b); pt(2, tmp.a);
      tmp.d.subVectors(tmp.b, tmp.a).normalize();
      head.current.position.copy(tmp.b);
      head.current.quaternion.setFromUnitVectors(Y_AXIS, tmp.d);
      if (shatterT > 0) { head.current.position.y += 1.8 * shatterT - 0.5 * G * shatterT * shatterT; head.current.position.x += 1.4 * shatterT; }
      head.current.visible = draw > 0.98 && shatterT < 1.6;
      head.current.scale.setScalar(Math.max(0.001, THREE.MathUtils.smoothstep(draw, 0.9, 1) * (1 - THREE.MathUtils.smoothstep(shatterT, 0.8, 1.5))));
    }
    const grown = THREE.MathUtils.smoothstep(c, 0.3, 3.6) * (1 - THREE.MathUtils.smoothstep(shatterT, 0, 0.6));
    shadows.current.forEach(m => m && m.scale.setScalar(Math.max(0.001, grown)));
    if (glow.current) glow.current.scale.setScalar(1 + Math.sin(t * 2) * 0.03);
  });

  return (
    <group ref={root}>
      <mesh ref={glow} material={plate} position={[0, -0.09, 0]}>
        <cylinderGeometry args={[1.75, 1.75, 0.05, 64]} />
      </mesh>
      {TOWERS.map((_, k) => (
        <mesh key={`sh${k}`} ref={el => { shadows.current[k] = el; }} position={[-((TOWERS.length - 1) * GAP) / 2 + k * GAP, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.42, 32]} />
          <meshBasicMaterial color="#1A0333" transparent opacity={0.45} />
        </mesh>
      ))}
      {specs.map((s, i) => (
        <group key={i} ref={el => { coins.current[i] = el; }}>
          <mesh material={[rim, face, face]}>
            <cylinderGeometry args={[0.34, 0.34, COIN_H * 0.92, 48]} />
          </mesh>
          <mesh material={gold} position={[0, COIN_H * 0.47, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.26, 0.022, 10, 48]} />
          </mesh>
        </group>
      ))}
      {[0, 1, 2].map(k => (
        <mesh key={`seg${k}`} ref={el => { segs.current[k] = el; }} material={lineMat} visible={false}>
          <cylinderGeometry args={[0.045, 0.045, 1, 16]} />
        </mesh>
      ))}
      <mesh ref={head} material={lineMat} visible={false}>
        <coneGeometry args={[0.13, 0.28, 24]} />
      </mesh>
    </group>
  );
}

export default function CoinTowers3D({ size = 240 }: { size?: number }) {
  return (
    <View style={{ width: size * 1.35, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <Canvas camera={{ position: [0, 1.9, 5.2], fov: 38 }} gl={{ antialias: true }}
        onCreated={({ camera, gl, scene }) => {
          camera.lookAt(0, 0.2, 0);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}>
        <ambientLight intensity={1.6} />
        <directionalLight position={[3, 5, 4]} intensity={3.4} color="#FFF4DC" />
        <pointLight position={[-3, 1.5, 2]} intensity={14} color="#C58BFF" />
        <pointLight position={[2, 0.5, -2]} intensity={10} color="#FFD27A" />
        <pointLight position={[0, 3, 2.5]} intensity={9} color="#FFFFFF" />
        <Scene />
      </Canvas>
    </View>
  );
}
