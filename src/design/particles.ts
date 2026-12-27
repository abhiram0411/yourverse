import type { Gesture } from './OrbScene'
import { coastlines } from './land'

export const radius = 0.916
const radians = Math.PI / 180
export const initialLongitude = -49 * radians
export const tilt = 16 * radians
export const roll = -12 * radians
const speed = (2 * Math.PI) / 90

export function advance(input: Gesture, delta: number) {
  const dt = Math.min(delta, 0.25)
  input.pulse = Math.max(0, input.pulse - dt)
  const angle = input.longitude ?? initialLongitude
  input.longitude = input.zooming || input.held ? angle : angle - speed * dt
  return input.longitude
}

// Keep a visible gap between points at phone and desktop sizes.
export function latitudeBands(width: number) {
  return Math.max(96, Math.round(Math.sqrt(width) / 2) * 16)
}

export function particles(bands: number) {
  const xyz: number[] = []
  const land: number[] = []
  // Stagger rows on a triangular grid. Keep the coastline samples finer than the dots.
  const pitch = (Math.PI * radius * 2) / (bands * Math.sqrt(3))
  for (let row = 0; row < bands; row++) {
    const fraction = (row + 0.5) / bands
    const edges = coastlines[Math.floor(fraction * coastlines.length)]
    const latitude = (fraction - 0.5) * Math.PI
    const ring = radius * Math.cos(latitude)
    const y = radius * Math.sin(latitude)
    const count = Math.round((2 * Math.PI * ring) / pitch)
    let crossing = 0
    for (let i = 0; i < count; i++) {
      const turn = (i + (row % 2) * 0.5) / count - 0.5
      const angle = turn * 2 * Math.PI
      while (crossing < edges.length && edges[crossing] <= turn * 36000) crossing++
      land.push(crossing % 2)
      xyz.push(ring * Math.sin(angle), y, ring * Math.cos(angle))
    }
  }

  // Use the WebGL sphere's ZXY orientation for both the lightweight view and scroll targeting.
  function project(angle: number, visit: (x: number, y: number, z: number, dry: number) => void) {
    const sin = Math.sin(angle)
    const cos = Math.cos(angle)
    for (let i = 0; i < xyz.length; i += 3) {
      const depth = xyz[i + 2] * cos - xyz[i] * sin
      const z = depth * Math.cos(tilt) + xyz[i + 1] * Math.sin(tilt)
      if (z <= 0) continue
      const east = xyz[i] * cos + xyz[i + 2] * sin
      const north = xyz[i + 1] * Math.cos(tilt) - depth * Math.sin(tilt)
      const x = east * Math.cos(roll) - north * Math.sin(roll)
      const y = east * Math.sin(roll) + north * Math.cos(roll)
      visit(x, y, z, land[i / 3])
    }
  }

  function pick(angle: number, x: number, y: number) {
    let best = Infinity
    let target = { x, y }
    project(angle, (px, py, _, dry) => {
      if (!dry) return
      const distance = (px - x) ** 2 + (py - y) ** 2
      if (distance < best) {
        best = distance
        target = { x: px, y: py }
      }
    })
    return target
  }
  return { xyz, land, pitch, project, pick }
}

export const vertexShader = `
  attribute float land;
  uniform vec2 pointer;
  uniform float time, strength, pitch;
  varying vec3 tint;
  varying float diameter;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.);
    if (p.z <= 0.) {
      gl_Position = vec4(2., 2., 2., 1.);
      gl_PointSize = 1.;
      return;
    }
    vec3 n = normalize(p.xyz);
    float light = max(0., dot(n, vec3(-.57, .56, .60)));
    vec3 sea = mix(vec3(.20,.40,.64), vec3(.48,.72,.95), light);
    vec3 coast = mix(vec3(.42,.78,1.), vec3(.96,1.,1.), light);
    tint = mix(sea, coast, land);

    vec2 delta = p.xy - pointer;
    float dist = length(delta);
    float force = strength * (1. - smoothstep(0., .246, dist));
    float wave = sin(47. * dist - 4. * time);
    vec2 tangent = vec2(-delta.y, delta.x);
    p.xy += force * (.051 * delta / (dist + .025) + .37 * wave * tangent);
    p.z += force * (.16 + wave * .05);
    tint = mix(tint, vec3(.85, .98, 1.), force * .48);
    gl_Position = projectionMatrix * viewMatrix * p;
    // Taper individual dots where the globe curves away instead of merging into a lit rim.
    diameter = pitch * mix(.20, .435, land) * sqrt(n.z) * (1. + force * .28);
    gl_PointSize = diameter + 1.;
  }
`

export const fragmentShader = `
  varying vec3 tint;
  varying float diameter;
  void main() {
    float distancePx = length(gl_PointCoord - .5) * (diameter + 1.);
    float coverage = 1. - smoothstep(-.5, .5, distancePx - .5 * diameter);
    gl_FragColor = vec4(tint, coverage * min(1., diameter));
  }
`
