
"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Float,
  RoundedBox,
  ContactShadows,
} from "@react-three/drei";
import * as THREE from "three";

// 3D Recycling Bin
function RecyclingBin() {
  return (
    <group position={[0, -0.3, 0]}>
      {/* Main body */}
      <RoundedBox
        args={[1.65, 2.1, 1.45]}
        radius={0.15}
        smoothness={4}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#3A8D5D"
          roughness={0.35}
          metalness={0.1}
        />
      </RoundedBox>

      {/* Top lid */}
      <RoundedBox
        args={[1.85, 0.22, 1.65]}
        radius={0.08}
        position={[0, 1.12, 0]}
        castShadow
      >
        <meshStandardMaterial color="#253B2C" />
      </RoundedBox>

      {/* Opening */}
      <RoundedBox
        args={[1.1, 0.035, 0.65]}
        radius={0.015}
        position={[0, 1.245, 0]}
      >
        <meshStandardMaterial color="#14291D" />
      </RoundedBox>

      {/* Front circular badge */}
      <mesh
        position={[0, 0.1, 0.74]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.48, 0.48, 0.045, 48]} />
        <meshStandardMaterial color="#A8D5B5" />
      </mesh>

      {/* Leaf emblem */}
      <mesh
        position={[0.07, 0.15, 0.78]}
        rotation={[0, 0, -0.65]}
        scale={[0.18, 0.32, 0.04]}
      >
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial color="#253B2C" />
      </mesh>

      <mesh
        position={[-0.13, 0.03, 0.78]}
        rotation={[0, 0, 0.65]}
        scale={[0.13, 0.23, 0.04]}
      >
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial color="#3A8D5D" />
      </mesh>

      {/* Wheels */}
      {[-0.65, 0.65].map((x) => (
        <mesh
          key={x}
          position={[x, -1.1, -0.45]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.22, 0.22, 0.18, 32]} />
          <meshStandardMaterial color="#253B2C" />
        </mesh>
      ))}
    </group>
  );
}

// Floating Plastic Bottle
function Bottle() {
  return (
    <Float speed={2} rotationIntensity={0.8} floatIntensity={0.8}>
      <group
        position={[-1.65, 1.2, 0.2]}
        rotation={[0.2, 0.1, -0.5]}
      >
        <mesh castShadow>
          <cylinderGeometry args={[0.23, 0.28, 0.85, 32]} />
          <meshStandardMaterial
            color="#A8D5B5"
            transparent
            opacity={0.8}
            roughness={0.15}
          />
        </mesh>

        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.1, 0.23, 0.18, 32]} />
          <meshStandardMaterial color="#A8D5B5" />
        </mesh>

        <mesh position={[0, 0.64, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.13, 32]} />
          <meshStandardMaterial color="#253B2C" />
        </mesh>

        <mesh>
          <cylinderGeometry args={[0.26, 0.27, 0.25, 32]} />
          <meshStandardMaterial color="#F8FAF5" />
        </mesh>
      </group>
    </Float>
  );
}

// Floating Metal Can
function MetalCan() {
  return (
    <Float speed={2.5} rotationIntensity={1} floatIntensity={0.7}>
      <group
        position={[1.65, 1.05, 0.3]}
        rotation={[0.2, 0, 0.45]}
      >
        <mesh castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.75, 32]} />
          <meshStandardMaterial
            color="#B7C7BB"
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>

        <mesh position={[0, 0.38, 0]}>
          <cylinderGeometry args={[0.29, 0.29, 0.045, 32]} />
          <meshStandardMaterial
            color="#DCE5DD"
            metalness={0.8}
          />
        </mesh>

        <mesh>
          <cylinderGeometry args={[0.285, 0.285, 0.35, 32]} />
          <meshStandardMaterial color="#3A8D5D" />
        </mesh>
      </group>
    </Float>
  );
}

// Floating Paper
function Paper() {
  return (
    <Float speed={1.8} rotationIntensity={1.2} floatIntensity={0.8}>
      <group
        position={[-1.6, -0.25, 0.65]}
        rotation={[0.2, 0.3, -0.4]}
      >
        {[0, 0.055, 0.11].map((y) => (
          <RoundedBox
            key={y}
            args={[0.65, 0.045, 0.85]}
            radius={0.015}
            position={[0, y, 0]}
            castShadow
          >
            <meshStandardMaterial color="#E9E6D7" />
          </RoundedBox>
        ))}
      </group>
    </Float>
  );
}

// Rotating Green Coin
function GreenCoin({
  position,
  size = 1,
}: {
  position: [number, number, number];
  size?: number;
}) {
  const coin = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (coin.current) {
      coin.current.rotation.y += delta * 0.8;
    }
  });

  return (
    <Float speed={2} floatIntensity={0.7}>
      <group position={position} scale={size}>
        <group ref={coin}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.35, 0.09, 48]} />
            <meshStandardMaterial
              color="#3A8D5D"
              metalness={0.55}
              roughness={0.25}
            />
          </mesh>

          <mesh
            position={[0, 0, 0.05]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry args={[0.29, 0.025, 16, 48]} />
            <meshStandardMaterial color="#A8D5B5" />
          </mesh>

          <mesh
            position={[0, 0, 0.065]}
            rotation={[0, 0, -0.6]}
            scale={[0.12, 0.22, 0.025]}
          >
            <sphereGeometry args={[1, 24, 16]} />
            <meshStandardMaterial color="#A8D5B5" />
          </mesh>
        </group>
      </group>
    </Float>
  );
}

// Complete 3D Scene
export default function RecyclingScene() {
  const scene = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!scene.current) return;

    scene.current.rotation.y = THREE.MathUtils.damp(
      scene.current.rotation.y,
      state.pointer.x * 0.35,
      4,
      delta
    );

    scene.current.rotation.x = THREE.MathUtils.damp(
      scene.current.rotation.x,
      -state.pointer.y * 0.12,
      4,
      delta
    );
  });

  return (
    <>
      <ambientLight intensity={1.4} />

      <directionalLight
        position={[5, 6, 5]}
        intensity={2.5}
        castShadow
      />

      <directionalLight
        position={[-4, 3, -3]}
        intensity={1}
        color="#A8D5B5"
      />

      <group ref={scene}>
        <Float
          speed={1.5}
          rotationIntensity={0.08}
          floatIntensity={0.15}
        >
          <RecyclingBin />
        </Float>

        <Bottle />
        <MetalCan />
        <Paper />

        <GreenCoin position={[1.55, -0.4, 0.9]} />
        <GreenCoin position={[0.8, 2, -0.2]} size={0.7} />
        <GreenCoin position={[-0.9, 2.05, 0]} size={0.6} />
      </group>

      <ContactShadows
        position={[0, -1.75, 0]}
        opacity={0.3}
        scale={8}
        blur={2.5}
        far={4}
        resolution={256}
      />
    </>
  );
}
