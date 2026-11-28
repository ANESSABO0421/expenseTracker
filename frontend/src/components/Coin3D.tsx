import React, { useMemo, useRef } from 'react';
import { View } from 'react-native';
import { Canvas, useFrame } from '@react-three/fiber/native';
import * as THREE from 'three';

/** A real 3D coin: metal body, raised rims and a rising-bars relief, lit by three lights. */
function Coin() {
  const group = useRef<THREE.Group>(null);
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: '#C489FF', metalness: 0.35, roughness: 0.3, emissive: '#3A0866', emissiveIntensity: 0.35 }), []);
  const edge = useMemo(() => new THREE.MeshStandardMaterial({ color: '#9B4FE0', metalness: 0.4, roughness: 0.35 }), []);
  const relief = useMemo(() => new THREE.MeshStandardMaterial({ color: '#F4E6FF', metalness: 0.55, roughness: 0.2 }), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!group.current) return;
    group.current.rotation.y = t * 0.9;
    group.current.rotation.x = 0.25 + Math.sin(t * 1.3) * 0.12;
    group.current.position.y = Math.sin(t * 1.6) * 0.08;
  });

  const face = (z: number, flip = false) => (
    <group position={[0, 0, z]} rotation={[0, flip ? Math.PI : 0, 0]}>
      <mesh material={edge}><torusGeometry args={[0.92, 0.07, 24, 96]} /></mesh>
      <mesh material={edge} position={[0, 0, 0.005]}><torusGeometry args={[0.72, 0.025, 16, 96]} /></mesh>
      {[0.32, 0.5, 0.72].map((h, i) => (
        <mesh key={i} material={relief} position={[-0.28 + i * 0.28, -0.32 + h / 2, 0.05]}>
          <boxGeometry args={[0.18, h, 0.1]} />
        </mesh>
      ))}
    </group>
  );

  return (
    <group ref={group}>
      <mesh material={[edge, metal, metal]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1, 1, 0.22, 96]} />
      </mesh>
      {face(0.11)}
      {face(-0.11, true)}
    </group>
  );
}

export default function Coin3D({ size = 220 }: { size?: number; symbol?: string }) {
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <Canvas camera={{ position: [0, 0, 3.2], fov: 45 }} gl={{ antialias: true }}>
        <ambientLight intensity={1.4} />
        <directionalLight position={[2.5, 3, 4]} intensity={3.2} color="#FFFFFF" />
        <pointLight position={[-3, -1, 2]} intensity={12} color="#C58BFF" />
        <pointLight position={[0, 2, -3]} intensity={8} color="#FFFFFF" />
        <Coin />
      </Canvas>
    </View>
  );
}
