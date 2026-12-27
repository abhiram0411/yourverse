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

// Scale particle density with the display size.
export function latitudeBands(width: number) {
  return Math.max(96, Math.round(Math.sqrt(width) / 2) * 16)
}

export function particles(bands: number) {
  const xyz: number[] = []
  const land: number[] = []
  const count = 4 * bands * bands
  const pitch = radius * Math.sqrt((4 * Math.PI) / count)
  const grain: number[] = []
  // Seed once so the same flecks turn with the map in both renderers.
  let seed = 42
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < count; i++) {
    // Equal areas from pole to pole, with a few particles drifting above the surface.
    const y = (2 * (i + 0.5)) / count - 1
    const turn = random() - 0.5
    const angle = turn * 2 * Math.PI
    const fraction = Math.asin(y) / Math.PI + 0.5
    const edges = coastlines[Math.floor(fraction * coastlines.length)]
    let crossing = 0
    while (crossing < edges.length && edges[crossing] <= turn * 36000) crossing++
    // Retain more flecks on land so the continents read through the mist.
    const dry = crossing % 2
    if (!dry && i % 2 === 0) continue
    land.push(dry)
    grain.push(random())
    const shell = radius + 0.016 * (random() - 0.5) + 0.064 * random() ** 24
    const ring = shell * Math.sqrt(1 - y * y)
    xyz.push(ring * Math.sin(angle), shell * y, ring * Math.cos(angle))
  }

  // Use the WebGL sphere's ZXY orientation for both the lightweight view and scroll targeting.
  function project(
    angle: number,
    visit: (x: number, y: number, z: number, dry: number, size: number) => void,
  ) {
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
      visit(x, y, z, land[i / 3], grain[i / 3])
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
  return { xyz, land, grain, pitch, project, pick }
}

export const vertexShader = `
  attribute float land, grain;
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
    float light = smoothstep(-.25, .95, dot(n, vec3(-.82, .51, .23)));
    float rim = 1. - smoothstep(.0, .54, n.z);
    vec3 sea = mix(vec3(.08,.18,.36), vec3(.27,.71,.98), light);
    vec3 coast = mix(vec3(.22,.53,.86), vec3(.93,1.,1.), light);
    tint = mix(sea, coast, land) * (.62 + .38 * grain);
    tint = mix(tint, vec3(.86,.97,1.), .64 * pow(grain, 10.) + rim * (.10 + .25 * light));

    vec2 delta = p.xy - pointer;
    float dist = length(delta);
    float force = strength * (1. - smoothstep(0., .246, dist));
    float wave = sin(47. * dist - 4. * time);
    vec2 tangent = vec2(-delta.y, delta.x);
    p.xy += force * (.051 * delta / (dist + .025) + .37 * wave * tangent);
    p.z += force * (.16 + wave * .05);
    tint = mix(tint, vec3(.85, .98, 1.), force * .48);
    gl_Position = projectionMatrix * viewMatrix * p;
    diameter = pitch * mix(.40, .54, land) * (.55 + .9 * grain)
      * (1. + force * .28 - rim * .25);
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
