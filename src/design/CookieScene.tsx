import {
  CanvasTexture,
  Color,
  DirectionalLight,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshPhongMaterial,
  Object3D,
  OrthographicCamera,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three'

// Paint the crumb, toasted rim, cheek tint and soft contact shadows once per finish.
function bake([light, mid, edge]: string[], tier: string, chips: number[][]) {
  const toasted = tier === 'cookie'
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 256
  const c = sheet.getContext('2d')!
  c.setTransform(120, 0, 0, -120, 128, 128)
  const g = toasted
    ? c.createRadialGradient(-0.14, 0.23, 0.13, 0, 0, 1.02)
    : c.createLinearGradient(-0.8, 0.4, 0.85, -0.5)
  g.addColorStop(0, light)
  g.addColorStop(0.68, mid)
  g.addColorStop(1, edge)
  if (!toasted) {
    g.addColorStop(0.18, mid)
    g.addColorStop(0.28, light)
    g.addColorStop(0.44, mid)
    g.addColorStop(0.51, light)
    g.addColorStop(0.86, light)
  }
  c.fillStyle = g
  c.fillRect(-1.1, -1.1, 2.2, 2.2)
  if (tier === 'diamond') {
    // Cut-glass facets along the rim, leaving the face clear.
    c.save()
    for (let i = 0; i < 20; i++) {
      c.rotate(Math.PI / 10)
      c.fillStyle = i % 2 ? '#2b52d839' : '#ffffffa6'
      c.fill(new Path2D('M-.18 1.02L0 .71L.18 1.02Z'))
    }
    c.restore()
  }
  let seed = 547
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function spot(x: number, y: number, r: number, fill: string | CanvasGradient) {
    c.fillStyle = fill
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  for (let i = 0; i < 1600; i++) {
    c.globalAlpha = (0.08 + random() * 0.25) * (toasted ? 1 : 0.3)
    spot(
      random() * 2 - 1,
      random() * 2 - 1,
      0.004 + random() ** 4 * 0.026,
      random() > 0.48 ? edge : light,
    )
  }
  c.globalAlpha = 1
  for (const [x, y, r] of chips) {
    const shade = c.createRadialGradient(x, y - 0.03, 0, x, y - 0.03, r * 1.6)
    shade.addColorStop(0.35, '#4c1702a0')
    shade.addColorStop(1, '#41170000')
    spot(x, y - 0.03, r * 1.6, shade)
  }
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    c.lineCap = 'round'
    c.lineWidth = 0.051
    c.strokeStyle = '#4a200f'
    c.beginPath()
    c.moveTo(0.23, 0.295)
    c.quadraticCurveTo(0.34, 0.39, 0.44, 0.305)
    c.stroke()
    c.scale(1, 0.6)
    const tint = c.createRadialGradient(0.53, -0.32, 0.022, 0.53, -0.32, 0.2)
    tint.addColorStop(0, '#ff7770')
    tint.addColorStop(1, '#f5432000')
    spot(0.53, -0.32, 0.2, tint)
    c.restore()
  }
  c.fillStyle = '#3c1410'
  c.fill(new Path2D('M-.2 -.19 Q0 -.23 .2 -.19 C.15 -.49 -.15 -.49 -.2 -.19'))
  c.fillStyle = '#ff8777'
  c.fill(new Path2D('M-.11 -.37 Q0 -.28 .11 -.37 Q0 -.46 -.11 -.37'))
  const map = new CanvasTexture(sheet)
  map.colorSpace = SRGBColorSpace
  return map
}

function biscuit() {
  const geometry = new SphereGeometry(1, 48, 32)
  const { position, uv } = geometry.attributes
  // A gently domed face, blunt edge and irregular baked silhouette.
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const crust =
      1 + 0.013 * Math.cos(16 * x + 5 * y) * Math.sin(y * 15 - 6 * x) + 0.01 * Math.sin(25 * y + x * 16)
    position.setXYZ(i, x * crust, y * crust, 0.32 * Math.sign(z) * Math.sqrt(Math.abs(z)))
    uv.setXY(i, 0.5 + (x * 120) / 256, 0.5 + (y * 120) / 256)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function createCookie(
  gl: WebGL2RenderingContext,
  tier: string,
  finish: string[],
  chips: number[][],
  power: number,
  reaction: number,
) {
  const canvas = gl.canvas as HTMLCanvasElement
  const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true })
  renderer.setSize(256, 256, false)
  canvas.style.cssText = 'display:block;width:100%;height:100%'
  const scene = new Scene()
  const camera = new OrthographicCamera(-1.7, 1.7, 1.52, -1.88, 0.1, 12)
  camera.position.z = 5
  const key = new DirectionalLight('#fff7ec', 2.1)
  key.position.set(-3, 6, 6)
  const rim = new DirectionalLight('#fff4dc', 2.4)
  rim.position.set(4, 2, -4)
  scene.add(key, rim, new HemisphereLight('#fffcfd', '#e7b399', 1.67))
  const model = new Object3D()
  scene.add(model)
  const map = bake(finish, tier, chips)
  const disk = new Mesh(
    biscuit(),
    new MeshPhongMaterial({
      map,
      specular: tier === 'cookie' ? '#150b03' : '#737381',
      shininess: 42,
    }),
  )
  const morsels = new InstancedMesh(
    new IcosahedronGeometry(1, 0),
    new MeshPhongMaterial({ color: '#572d20', flatShading: true }),
    chips.length,
  )
  const piece = new Object3D()
  chips.forEach(([x, y, r], i) => {
    piece.position.set(x, y, 0.32 * (1 - x * x - y * y) ** 0.25)
    piece.rotation.set(i, 2 * i, i * 0.41)
    piece.scale.set(r * 1.18, r * 0.94, r * 1.05)
    piece.updateMatrix()
    morsels.setMatrixAt(i, piece.matrix)
  })
  // One more draw call for all the articulated parts, including eyes and gloves.
  const parts = new InstancedMesh(
    new SphereGeometry(1, 16, 10),
    new MeshPhongMaterial({ shininess: 34 }),
    34,
  )
  const paint = new Color()
  model.add(disk, morsels, parts)
  let count = 0
  function ball(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    color: string,
    roll = 0,
  ) {
    piece.position.set(x, y, z)
    piece.scale.set(rx, ry, rz)
    piece.rotation.set(0, 0, roll)
    piece.updateMatrix()
    parts.setMatrixAt(count, piece.matrix)
    parts.setColorAt(count++, paint.set(color))
  }

  const [, crust, brown] = finish
  const chocolate = '#472318'
  const cream = '#ffedce'
  let pointerX = 0,
    pointerY = 0,
    lookX = 0,
    lookY = 0,
    strength = power
  function draw(t: number, cheer: number, blink: number) {
    lookX += (pointerX - lookX) * 0.25
    lookY += (pointerY - lookY) * 0.25
    strength += (power - strength) * 0.14
    const breath = Math.sin(t * 2)
    const lift = 0.22 * cheer + 0.018 * breath
    model.position.y = lift
    model.rotation.set(
      -lookY * 0.16,
      -0.09 + lookX * 0.25 + 0.05 * Math.sin(t),
      0.04 * breath + 0.1 * cheer,
    )
    disk.scale.x = morsels.scale.x = 1 + 0.055 * strength
    count = 0
    for (const s of [-1, 1]) {
      const eye = s * 0.34 + lookX * 0.038
      const y = 0.035 + lookY * 0.035
      ball(eye, y, 0.301, 0.132, 0.174 * blink, 0.112 * blink, '#23100e')
      ball(
        eye - 0.04,
        y + 0.063 * blink,
        0.301 + 0.107 * blink,
        0.044 * blink,
        0.044 * blink,
        0.024 * blink,
        '#ffffff',
      )
      ball(
        eye + 0.042,
        y - 0.032 * blink,
        0.301 + 0.11 * blink,
        0.017 * blink,
        0.017 * blink,
        0.01 * blink,
        '#ffffff',
      )

      const foot = s * (0.46 + 0.13 * strength + 0.08 * cheer)
      const ankle = -1.24 - 0.018 * breath + 0.1 * cheer
      ball(0.84 * foot, -1.02, 0.01, 0.11 + 0.055 * strength, 0.34, 0.11, crust, s * 0.33)
      ball(foot, ankle, 0.04, 0.16, 0.096, 0.16, cream)
      ball(foot * 1.09, ankle - 0.14, 0.08, 0.27, 0.17, 0.32, chocolate, s * 0.06)
      ball(foot * 1.09, ankle - 0.239, 0.08, 0.27, 0.08, 0.32, brown)
      const flex = Math.max(strength, cheer)
      const raise = s > 0 ? 1 : flex
      const elbow = s * (1.16 + 0.1 * raise + 0.12 * flex)
      const joint = -0.35 + 0.15 * raise + 0.14 * flex
      const hand = s * (1.295 + 0.027 * flex + 0.083 * Math.sin(t * 3 + cheer * 7) * raise)
      const wrist = joint - 0.27 + 0.71 * raise + 0.11 * flex + 0.08 * cheer
      ball(
        s * 0.97,
        (joint - 0.14) / 2,
        0,
        0.31,
        0.11 + 0.09 * strength,
        0.135 + 0.1 * strength,
        crust,
        s * (joint + 0.15) * 2,
      )
      ball(
        s * 1.09,
        joint + 0.2 * strength,
        0.025,
        0.102 + 0.16 * strength,
        0.104 + 0.158 * strength,
        0.115 + 0.126 * strength,
        crust,
      )
      ball(
        elbow,
        joint,
        0,
        0.119 + 0.056 * strength,
        0.124 + 0.05 * strength,
        0.114 + 0.05 * strength,
        brown,
      )
      ball(
        (elbow + hand) / 2,
        (joint + wrist) / 2,
        0.03,
        0.101 + 0.047 * strength,
        Math.abs(wrist - joint) * 0.5 + 0.083,
        0.154 + 0.087 * strength,
        crust,
        Math.atan2(elbow - hand, wrist - joint),
      )
      const up = 2 * raise - 1
      ball(hand, wrist - up * 0.148, 0.07, 0.185, 0.092, 0.157, '#f8ce88')
      ball(hand, wrist, 0.08, 0.2, 0.195, 0.166, cream)
      ball(hand - s * 0.138, wrist, 0.162, 0.093, 0.124, 0.09, cream, s * 0.5)
      for (const finger of [-1, 0, 1])
        ball(
          hand + 0.102 * finger,
          wrist + up * (0.162 - 0.032 * Math.abs(finger) - strength * 0.069),
          0.101,
          0.074,
          0.12,
          0.075,
          cream,
          -finger * 0.21,
        )
    }
    parts.instanceMatrix.needsUpdate = true
    parts.instanceColor!.needsUpdate = true
    renderer.render(scene, camera)
  }

  let active = false,
    timer = 0,
    wakeAt = 0,
    cheerAt = -1000,
    lastFrame = 0,
    phase = 0
  // Breathe and blink in short bursts. Rest without drawing between them.
  function frame() {
    if (!active) return
    const now = performance.now()
    const elapsed = now - wakeAt
    const cheer = Math.sin(Math.PI * Math.min(1, (now - cheerAt) / 750))
    const blink = Math.min(1, 0.09 + Math.abs(elapsed - 1200) / 110)
    phase += Math.min(80, now - lastFrame) / 1000
    lastFrame = now
    draw(phase, cheer, blink)
    timer =
      elapsed < 1570
        ? window.setTimeout(frame, cheer > 0.001 || blink < 1 ? 34 : 65)
        : window.setTimeout(wake, 3000)
  }
  function wake() {
    clearTimeout(timer)
    wakeAt = performance.now()
    frame()
  }
  function move(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    pointerX = event.type === 'pointerleave' ? 0 : ((event.clientX - rect.left) * 2) / rect.width - 1
    pointerY = event.type === 'pointerleave' ? 0 : 1 - ((event.clientY - rect.top) * 2) / rect.height
    if (performance.now() - wakeAt > 950) wake()
  }
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerleave', move)
  return {
    update(next: number, signal: number) {
      power = next
      if (signal !== reaction) {
        reaction = signal
        cheerAt = performance.now()
      }
      wake()
    },
    play(next: boolean) {
      if (active === next) return
      active = next
      if (active) wake()
      else clearTimeout(timer)
    },
    dispose() {
      clearTimeout(timer)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', move)
      for (const mesh of [disk, parts, morsels]) {
        mesh.material.dispose()
        mesh.geometry.dispose()
      }
      parts.dispose()
      morsels.dispose()
      map.dispose()
      renderer.dispose()
      if (!gl.isContextLost()) renderer.forceContextLoss()
    },
  }
}
