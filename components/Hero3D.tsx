
"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import RecyclingScene from "./RecyclingScene";

export default function Hero3D() {
  return (
    <div className="relative h-[350px] w-full sm:h-[420px] md:h-[480px]">

      {/* Soft green background glow */}
      <div
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(168,213,181,0.45) 0%, transparent 70%)",
        }}
      />

      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{
          position: [4, 2.5, 7],
          fov: 40,
        }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "default",
        }}
        fallback={
          <div className="flex h-full items-center justify-center text-[#3A8D5D]">
            Recycle. Earn. Repeat.
          </div>
        }
      >
        <Suspense fallback={null}>
          <RecyclingScene />
        </Suspense>
      </Canvas>
    </div>
  );
}
