import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Vector2, Vector3, Points, ShaderMaterial, BufferGeometry, Float32BufferAttribute } from 'three'
import { particles, vertexShader, fragmentShader } from './particles'

export type Gesture = {
  x: number
  y: number
  hover: boolean
  pulse: number
  redraw?: () => void
  pick?: (x: number, y: number) => { x: number; y: number }
  aimed?: boolean
  zooming?: boolean
  longitude?: number
}
type Props = {
  gesture: RefObject<Gesture>
  onReady: () => void
  onLost: () => void
}

const radians = Math.PI / 180
const speed = (2 * Math.PI) / 120

function Globe({ gesture, onReady, onLost }: Props) {
  const globe = useRef<Points>(null)
  const { gl, camera, size, invalidate } = useThree()
  const bands = size.width < 436 ? 96 : 144
  const { geometry, pitch } = useMemo(() => {
    const { xyz, land, pitch } = particles(bands)
    const geometry = new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(xyz, 3))
      .setAttribute('land', new Float32BufferAttribute(land, 1))
    return { geometry, pitch }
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
    const mesh = globe.current!
    mesh.rotation.set(16 * radians, input.longitude ?? -49 * radians, -12 * radians, 'ZXY')
    // Pick once at the start of the zoom, using the same rotation as the visible hemisphere.
    input.pick = (x, y) => {
      const { position, land } = geometry.attributes
      const point = new Vector3()
      let target = { x, y }
      let best = Infinity
      for (let i = 0; i < position.count; i++) {
        if (!land.getX(i)) continue
        point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
        if (point.z <= 0) continue
        const distance = (point.x - x) ** 2 + (point.y - y) ** 2
        if (distance < best) {
          best = distance
          target = { x: point.x, y: point.y }
        }
      }
      return target
    }
    input.redraw = invalidate
    el.addEventListener('webglcontextlost', onLost)
    return () => {
      input.pick = undefined
      input.redraw = undefined
      el.removeEventListener('webglcontextlost', onLost)
      geometry.dispose()
    }
  }, [gl, gesture, invalidate, geometry, onLost])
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
    // Hold the map briefly while pointing, then keep turning under a resting cursor.
    if (!input.zooming && !(input.hover && input.pulse > 0)) {
      globe.current!.rotation.y -= speed * dt
      input.longitude = globe.current!.rotation.y
    }
    input.pulse = Math.max(0, input.pulse - dt)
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
