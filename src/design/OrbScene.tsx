import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Vector2, Points, ShaderMaterial, BufferGeometry, Float32BufferAttribute } from 'three'
import {
  particles,
  latitudeBands,
  initialLongitude,
  tilt,
  roll,
  advance,
  vertexShader,
  fragmentShader,
} from './particles'

export type Gesture = {
  x: number
  y: number
  hover: boolean
  held?: boolean
  pulse: number
  redraw?: () => void
  pick?: (x: number, y: number) => { x: number; y: number }
  aimed?: boolean
  zooming?: boolean
  longitude?: number
}
export type Props = {
  gesture: RefObject<Gesture>
  onReady: () => void
  onLost: () => void
}

function Globe({ gesture, onReady, onLost }: Props) {
  const globe = useRef<Points>(null)
  const { gl, camera, size, invalidate } = useThree()
  const bands = latitudeBands(size.width)
  const { geometry, pitch, pick } = useMemo(() => {
    const { xyz, land, grain, pitch, pick } = particles(bands)
    const geometry = new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(xyz, 3))
      .setAttribute('land', new Float32BufferAttribute(land, 1))
      .setAttribute('grain', new Float32BufferAttribute(grain, 1))
    return { geometry, pitch, pick }
  }, [bands])
  const [material] = useState(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          pointer: { value: new Vector2() },
          time: { value: 0 },
          strength: { value: 0 },
          pitch: { value: 1 },
        },
      }),
  )
  const uniforms = material.uniforms
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => {
    const el = gl.domElement
    const input = gesture.current
    globe.current!.rotation.set(tilt, input.longitude ?? initialLongitude, roll, 'ZXY')
    input.pick = (x, y) => pick(input.longitude ?? initialLongitude, x, y)
    input.redraw = invalidate
    el.addEventListener('webglcontextlost', onLost)
    return () => {
      input.pick = undefined
      input.redraw = undefined
      el.removeEventListener('webglcontextlost', onLost)
      geometry.dispose()
    }
  }, [gl, gesture, invalidate, geometry, pick, onLost])
  useEffect(() => {
    camera.zoom = size.width / 2
    camera.updateProjectionMatrix()
    uniforms.pitch.value = pitch * camera.zoom * gl.getPixelRatio()
    invalidate()
  }, [camera, gl, size, uniforms, pitch, invalidate])
  const first = useRef(true)
  useFrame((_, delta) => {
    if (first.current) {
      first.current = false
      onReady()
    }
    const input = gesture.current
    const dt = Math.min(delta, 0.1)
    globe.current!.rotation.y = advance(input, delta)
    const active = input.hover || input.pulse > 0.48
    uniforms.pointer.value.set(input.x, input.y)
    uniforms.time.value += dt
    const force = uniforms.strength
    force.value += (Number(active) - force.value) * (1 - Math.exp(-dt * 16))
    if (!input.zooming || force.value > 0.002) invalidate()
  })
  return <points ref={globe} geometry={geometry} material={material} />
}

export default function OrbScene(props: Props) {
  return (
    <Canvas
      orthographic
      resize={{ offsetSize: true, scroll: false }}
      camera={{ position: [0, 0, 5] }}
      frameloop="demand"
      dpr={[1.5, 2]}
      gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}
    >
      <Globe {...props} />
    </Canvas>
  )
}
