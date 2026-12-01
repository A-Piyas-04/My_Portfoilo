'use client'

import { useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import RobotModel from './RobotModel'
import { PALETTE } from './materials'

function Lights() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={2.1} color="#ffffff" />
      <directionalLight position={[-4, 1, 3]} intensity={0.55} color="#9db4ff" />
      <directionalLight position={[0.5, 2, -4]} intensity={3.2} color={PALETTE.glow} />
      <directionalLight position={[-3, 3, -3]} intensity={1.1} color="#ffffff" />
    </>
  )
}

// Compiles every shader before the first frame is drawn. Without this, three
// compiles the robot's physical materials synchronously on its first render,
// which freezes the main thread (and the scroll) for a noticeable moment.
// compileAsync uses KHR_parallel_shader_compile where available.
function Warmup({ onReady }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let cancelled = false
    const done = () => { if (!cancelled) onReady() }
    const task = gl.compileAsync ? gl.compileAsync(scene, camera) : Promise.resolve()
    task.then(done, done)
    return () => { cancelled = true }
  }, [gl, scene, camera, onReady])
  return null
}

export default function RobotCanvas({ active, reduced }) {
  const [ready, setReady] = useState(false)
  const [onReady] = useState(() => () => setReady(true))
  const loop = !ready ? 'never' : reduced ? 'demand' : active ? 'always' : 'never'
  return (
    <Canvas
      aria-hidden="true"
      frameloop={loop}
      camera={{ fov: 30, position: [0, 0, 10], near: 0.1, far: 50 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, stencil: false, toneMapping: THREE.ACESFilmicToneMapping, powerPreference: 'high-performance' }}
      style={{ pointerEvents: 'none', opacity: ready ? 1 : 0, transition: 'opacity 700ms ease' }}
    >
      <Lights />
      <RobotModel />
      <Warmup onReady={onReady} />
    </Canvas>
  )
}
