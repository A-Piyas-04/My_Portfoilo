'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const PARTICLES = 2200
const DEPTH = 80
const RINGS = 14
const SPEED = 9

// The particle tunnel moves on the GPU: every point keeps its start position
// and the vertex shader offsets it by uTime, so no buffer is rewritten or
// re-uploaded per frame.
function Particles() {
  const ref = useRef()
  const { positions, colors } = useMemo(() => {
    const positions = new Float32Array(PARTICLES * 3)
    const colors = new Float32Array(PARTICLES * 3)
    const red = new THREE.Color('#E50914')
    const white = new THREE.Color('#ffffff')
    for (let i = 0; i < PARTICLES; i++) {
      const angle = Math.random() * Math.PI * 2
      const radius = 2.5 + Math.random() * 9
      positions[i * 3] = Math.cos(angle) * radius
      positions[i * 3 + 1] = Math.sin(angle) * radius
      positions[i * 3 + 2] = -Math.random() * DEPTH
      const c = Math.random() > 0.82 ? white : red
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }
    return { positions, colors }
  }, [])

  const material = useMemo(() => {
    const mat = new THREE.PointsMaterial({
      size: 0.07,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const uTime = { value: 0 }
    mat.userData.uTime = uTime
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          transformed.z = mod(transformed.z + uTime * ${SPEED.toFixed(1)} + ${(DEPTH - 5).toFixed(1)}, ${DEPTH.toFixed(1)}) - ${(DEPTH - 5).toFixed(1)};`
        )
    }
    return mat
  }, [])

  useEffect(() => () => material.dispose(), [material])

  useFrame((_, delta) => {
    material.userData.uTime.value += Math.min(delta, 0.05)
    ref.current.rotation.z += delta * 0.03
  })

  return (
    <points ref={ref} material={material} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={PARTICLES} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={PARTICLES} array={colors} itemSize={3} />
      </bufferGeometry>
    </points>
  )
}

function Rings() {
  const group = useRef()
  const spacing = DEPTH / RINGS
  const geometry = useMemo(() => new THREE.TorusGeometry(11, 0.025, 8, 120), [])
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05) * 6
    const rings = group.current.children
    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i]
      ring.position.z += step
      if (ring.position.z > 5) ring.position.z -= DEPTH
      const t = THREE.MathUtils.clamp((ring.position.z + DEPTH) / DEPTH, 0, 1)
      ring.material.opacity = t * t * 0.55
    }
  })

  return (
    <group ref={group}>
      {Array.from({ length: RINGS }).map((_, i) => (
        <mesh key={i} geometry={geometry} position={[0, 0, -i * spacing]}>
          <meshBasicMaterial color="#E50914" transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

function CameraRig() {
  useFrame((state, delta) => {
    const { camera, pointer } = state
    // Frame-rate independent easing (same feel as 0.04 per frame at 60 fps).
    const k = 1 - Math.pow(0.96, Math.min(delta, 0.05) * 60)
    camera.position.x += (pointer.x * 1.8 - camera.position.x) * k
    camera.position.y += (pointer.y * 1.2 - camera.position.y) * k
    camera.lookAt(0, 0, -30)
  })
  return null
}

export default function HeroScene({ paused = false }) {
  const wrapRef = useRef(null)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0 })
    if (wrapRef.current) observer.observe(wrapRef.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={wrapRef} className="absolute inset-0">
      <Canvas
        frameloop={visible && !paused ? 'always' : 'never'}
        camera={{ position: [0, 0, 6], fov: 70 }}
        dpr={[1, 1.5]}
        gl={{ antialias: false, alpha: true, powerPreference: 'high-performance', stencil: false }}
        eventSource={typeof document !== 'undefined' ? document.body : undefined}
        eventPrefix="client"
      >
        <fog attach="fog" args={['#0a0a0a', 10, 60]} />
        <Particles />
        <Rings />
        <CameraRig />
      </Canvas>
    </div>
  )
}
