type Motion =
  | 'press'
  | 'row'
  | 'curl'
  | 'burpee'
  | 'squat'
  | 'push'
  | 'deadlift'
  | 'lunge'
  | 'overhead'
  | 'lateral'
  | 'front'
  | 'bridge'
  | 'jack'
  | 'calf'

function movement(
  motion: Motion,
  name: string,
  equipment: string,
  muscle: string,
  secondary: string[],
  ...steps: string[]
) {
  return { motion, name, equipment, muscle, secondary, steps }
}

const press = [
  'Plant your feet and rest your head and upper back on the bench.',
  'Bring the weight down towards your chest with your wrists over your elbows.',
  'Press back up with both arms together.',
]
const curl = [
  'Stand tall with your palms facing forwards.',
  'Keep your upper arms close to your sides as you curl the weight up.',
  'Lower slowly without swinging your torso.',
]
const squat = [
  'Stand with your feet about shoulder width apart.',
  'Bend your hips and knees, keeping your feet flat and your knees in line with your toes.',
  'Push through the floor to return to standing.',
]

export const exercises = [
  movement(
    'press',
    'Bench Press (Barbell)',
    'Barbell',
    'Chest',
    ['Shoulders', 'Triceps'],
    'Have a spotter help you unrack and re-rack the bar.',
    ...press,
  ),
  movement('press', 'Bench Press (Dumbbell)', 'Dumbbell', 'Chest', ['Shoulders', 'Triceps'], ...press),
  movement(
    'row',
    'Bent Over Row (Barbell)',
    'Barbell',
    'Upper Back',
    ['Biceps', 'Lats'],
    'Soften your knees and hinge at your hips, keeping your back straight.',
    'Pull the bar towards your lower ribs, leading with your elbows.',
    'Extend your arms again without changing the angle of your torso.',
  ),
  movement('curl', 'Bicep Curl (Dumbbell)', 'Dumbbell', 'Biceps', ['Forearms'], ...curl),
  movement(
    'burpee',
    'Burpee',
    'None',
    'Full Body',
    ['Chest', 'Quadriceps', 'Core'],
    'Squat and put your hands on the floor in front of your feet.',
    'Move both feet back into a high plank. Lower your chest and press back up.',
    'Bring your feet in, jump with your hands overhead and land softly.',
  ),
  movement('squat', 'Squat', 'None', 'Quadriceps', ['Glutes', 'Hamstrings'], ...squat),
  movement(
    'push',
    'Push Up',
    'None',
    'Chest',
    ['Triceps', 'Core'],
    'Start in a high plank with your hands just wider than your shoulders.',
    'Bend your elbows to lower your chest, keeping your hips in line with your shoulders.',
    'Push the floor away until your arms are straight.',
  ),
  movement(
    'squat',
    'Squat (Barbell)',
    'Barbell',
    'Quadriceps',
    ['Glutes', 'Hamstrings'],
    'Set the bar across your upper back with a spotter or rack safeties in place.',
    ...squat,
  ),
  movement(
    'squat',
    'Goblet Squat (Dumbbell)',
    'Dumbbell',
    'Quadriceps',
    ['Glutes', 'Core'],
    'Hold one dumbbell close to your chest with both hands.',
    ...squat,
  ),
  movement(
    'deadlift',
    'Romanian Deadlift (Barbell)',
    'Barbell',
    'Hamstrings',
    ['Glutes', 'Lower Back'],
    'Stand with the bar in front of your thighs and your knees slightly bent.',
    'Move your hips back and lower the bar close to your legs, keeping your spine neutral.',
    'Stand by extending your hips, keeping your arms long.',
  ),
  movement(
    'lunge',
    'Reverse Lunge',
    'None',
    'Quadriceps',
    ['Glutes', 'Hamstrings'],
    'Stand tall and step one foot back, keeping the rear heel lifted.',
    'Bend both knees, lowering the back knee towards the floor.',
    'Press into the front foot and bring the rear foot forwards. Repeat on the other side.',
  ),
  movement(
    'overhead',
    'Shoulder Press (Dumbbell)',
    'Dumbbell',
    'Shoulders',
    ['Triceps'],
    'Hold a dumbbell above each shoulder with your forearms upright.',
    'Press overhead while keeping your ribs stacked over your hips.',
    'Bring the dumbbells back to shoulder height.',
  ),
  movement(
    'lateral',
    'Lateral Raise (Dumbbell)',
    'Dumbbell',
    'Shoulders',
    [],
    'Stand upright with a dumbbell on each side.',
    'Lead with the elbows as you raise your arms out to shoulder level.',
    'Lower both weights without swinging.',
  ),
  movement(
    'front',
    'Front Raise (Dumbbell)',
    'Dumbbell',
    'Shoulders',
    [],
    'Hold the dumbbells in front of your thighs.',
    'Raise your arms forwards to shoulder height, keeping a slight bend in your elbows.',
    'Lower slowly to the starting position.',
  ),
  movement(
    'bridge',
    'Glute Bridge',
    'None',
    'Glutes',
    ['Hamstrings', 'Core'],
    'Lie on your back with your knees bent, feet flat and arms at your sides.',
    'Lift your hips until your shoulders, hips and knees form a line.',
    'Lower your hips gently to the floor.',
  ),
  movement(
    'jack',
    'Jumping Jack',
    'None',
    'Full Body',
    ['Calves', 'Shoulders'],
    'Stand with your arms by your sides and feet together.',
    'Hop your feet apart while raising both arms overhead.',
    'Hop back to your starting position, bringing your arms down.',
  ),
  movement(
    'calf',
    'Standing Calf Raise',
    'None',
    'Calves',
    [],
    'Stand tall with your feet parallel.',
    'Press into the balls of both feet, lifting your heels together.',
    'Pause briefly, then lower your heels to the floor.',
  ),
  movement('curl', 'Bicep Curl (Barbell)', 'Barbell', 'Biceps', ['Forearms'], ...curl),
]

export type Exercise = (typeof exercises)[number]
export function findExercise(name: string) {
  const key = name.trim().toLowerCase().replaceAll('-', ' ')
  return exercises.find((exercise) => exercise.name.toLowerCase() === key)
}

// A posed figure in the sagittal plane. The final coordinate is the distance
// from that plane, so the nearer hand and foot can pass in front of the body.
type Point = [number, number, number]
const point = (x: number, y: number, depth = 0): Point => [x, y, depth]
const rad = Math.PI / 180
const offset = ([x, y, z]: Point, length: number, angle: number): Point =>
  point(x + length * Math.sin(angle * rad), y + length * Math.cos(angle * rad), z)
const side = ([x, y]: Point, z: number) => point(x, y, z)
const mix = (a: Point, b: Point, t: number) =>
  point(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)
function ease(a: number, b: number, t: number) {
  const f = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return f * f * (3 - 2 * f)
}

// Find the knee or elbow between two planted endpoints of an equal-length chain.
function joint(a: Point, b: Point, length: number, direction: number) {
  const x = b[0] - a[0]
  const y = b[1] - a[1]
  const d = Math.max(0.01, Math.hypot(x, y))
  const reach = Math.sqrt(Math.max(0, length * length - (d * d) / 4)) * direction
  return point((a[0] + b[0]) / 2 - (y * reach) / d, (a[1] + b[1]) / 2 + (x * reach) / d, a[2])
}

function pose({ motion, equipment }: Exercise, phase: number) {
  const rep = (1 - Math.cos(phase * 2 * Math.PI)) / 2
  const onBench = motion === 'press'
  const burpee = motion === 'burpee'
  const jack = motion === 'jack'
  const push = motion === 'push'
  const bridge = motion === 'bridge'
  const squat = motion === 'squat'
  const row = motion === 'row'
  const lunge = motion === 'lunge'
  const deadlift = motion === 'deadlift'
  const dip = burpee ? ease(0, 0.17, phase) - ease(0.65, 0.81, phase) : 0
  const plank = push ? 1 : burpee ? ease(0.17, 0.31, phase) - ease(0.51, 0.65, phase) : 0
  const lower = push ? rep : ease(0.31, 0.41, phase) - ease(0.41, 0.51, phase)
  const reach = burpee ? ease(0.65, 0.83, phase) - ease(0.87, 1, phase) : 0
  const jump = burpee
    ? 9 * Math.max(0, 1 - ((phase - 0.85) / 0.08) ** 2)
    : jack
      ? 4 * Math.abs(Math.sin(phase * 2 * Math.PI))
      : 0
  const calfLift = motion === 'calf' ? 4 * rep : 0
  let hip = point(0, 46 + jump + calfLift)
  let tilt = 0
  let foot = point(0, 4 + jump + calfLift)
  if (onBench) {
    hip = point(9, 23)
    tilt = -90
    foot = point(31, 4)
  } else if (bridge) {
    tilt = -90 - 21 * rep
    hip = offset(point(-23, 6), -26, tilt)
    foot = point(17, 4)
  } else if (row || deadlift) {
    const bend = row ? 1 : rep
    hip = point(-13 * bend, 46 - (row ? 10 : 6) * bend)
    tilt = (row ? 55 : 64) * bend
  } else if (squat) {
    hip = point(-14 * rep, 46 - 23 * rep)
    tilt = 32 * rep
  } else if (push || burpee) {
    const origin = push ? 28 : 20
    const shoulder = point(origin + 2 * lower, 31 - 20 * lower)
    const toe = point(origin - 65, 8)
    hip = mix(mix(hip, point(-6, 22), dip), mix(toe, shoulder, 42 / 68), plank)
    hip[1] += Math.sin(plank * Math.PI) * 8
    tilt = 80 * (push ? 1 : dip) + (10 - Math.atan2(shoulder[1] - 8, shoulder[0] - toe[0]) / rad) * plank
    foot = mix(foot, toe, plank)
    foot[1] += 6 * Math.sin(plank * Math.PI)
  } else if (lunge) {
    hip = point(-17 * rep, 46 - 22 * rep)
    tilt = 6 * rep
  } else if (jack) hip[1] -= 4 * rep
  const shoulder = offset(hip, 26, tilt)
  function limbs(sign: number) {
    const thigh = side(hip, sign * 4.5)
    const rear = lunge && sign === -1
    const ankle = rear
      ? point(-36 * rep, 4 + 4 * rep, -5)
      : side(foot, sign * (5 + (jack ? 17 * rep : 0)))
    const knee = mix(joint(thigh, ankle, 21, 1), mix(thigh, ankle, 0.5), jack ? 1 : plank)
    const arm = side(shoulder, sign * 8)
    let elbow = offset(arm, 15, 178)
    let hand = offset(elbow, 14, 167)
    if (onBench) {
      const grip = equipment === 'Dumbbell' ? 8 + 9 * rep : 15
      hand = point(-17 + 7 * rep, 51 - 15 * rep, grip * sign)
      elbow = offset(hand, 14, 180)
      elbow[2] += sign * (2 + 4 * rep)
    } else if (row) {
      hand = point(8 - 9 * rep, shoulder[1] - 29 + 21 * rep, sign * 10)
      elbow = joint(arm, hand, 14.6, -1)
    } else if (deadlift) {
      hand = point(8 + 3 * rep, shoulder[1] - 28.5, sign * 10)
      elbow = mix(arm, hand, 0.5)
    } else if (motion === 'curl') {
      hand = offset(elbow, 14, 165 - 139 * rep)
    } else if (push || burpee) {
      const f = 1 - (ease(0.04, 0.17, phase) - ease(0.65, 0.78, phase))
      const planted = point(push ? 28 : 20, 2, 9 * sign)
      const swing = 172 - 165 * reach - 45 * dip
      hand = mix(planted, offset(arm, 29, swing), push ? 0 : f)
      elbow = joint(arm, hand, 14.5, -1)
    } else if (squat && equipment === 'Barbell') {
      hand = offset(side(arm, sign * 15), 2, tilt - 90)
      elbow = offset(arm, 14, tilt + 185)
    } else if (squat && equipment === 'None') {
      elbow = offset(arm, 15, 174 - 84 * rep)
      hand = offset(elbow, 14, 165 - 79 * rep)
    } else if (squat || lunge) {
      hand = offset(side(arm, sign * 2), 11, tilt + 108)
      elbow = joint(arm, hand, 14, -1)
    } else if (bridge) {
      elbow = point(-9, 3, sign * 10)
      hand = point(5, 2, sign * 11)
    } else if (motion === 'overhead') {
      elbow = point(1, 64 + 23 * rep, (20 - 10 * rep) * sign)
      hand = offset(elbow, 14, 0)
    } else if (motion === 'lateral' || jack) {
      const degrees = 172 - rep * (jack ? 158 : 82)
      const raise = (radius: number) =>
        point(
          0,
          arm[1] + radius * Math.cos(degrees * rad),
          sign * (8 + radius * Math.sin(degrees * rad)),
        )
      elbow = raise(15)
      hand = raise(29)
      hand[0] += 3
    } else if (motion === 'front') {
      elbow = offset(arm, 15, 170 - 76 * rep)
      hand = offset(elbow, 14, 161 - 75 * rep)
    }
    const toes = rear ? 65 * rep : 70 * plank + calfLift * 8
    return { thigh, knee, ankle, arm, elbow, hand, toes }
  }
  return { hip, shoulder, front: limbs(1), back: limbs(-1) }
}

type Limb = ReturnType<typeof pose>['front']

// Orthographic projection keeps the grip, weights and body on the same rig.
// Each drawing uses the same coordinates for the thumbnail and full playback.
export function drawExercise(c: CanvasRenderingContext2D, exercise: Exercise, phase: number) {
  const { motion, muscle, equipment } = exercise
  const { hip, shoulder, front, back } = pose(exercise, phase)
  const bench = motion === 'press'
  const low = motion === 'bridge' || motion === 'push'
  const overhead = ['jack', 'overhead', 'burpee'].includes(motion)
  const frontal = ['lateral', 'jack', 'overhead'].includes(motion)
  const view = (frontal ? 78 : motion === 'curl' ? 46 : bench ? 32 : 24) * rad
  const project = ([x, y, z]: Point) => ({
    x: x * Math.cos(view) - z * Math.sin(view),
    y: -y + z * 0.17,
  })
  const active = (part: string) => muscle === part || muscle === 'Full Body'
  const { width, height } = c.canvas
  const preview = width === height
  const zoom = Math.min(
    width / (low || bench ? 96 : 85),
    height / (low ? 55 : bench ? 76 : overhead ? 126 : 101),
  )
  c.save()
  c.clearRect(0, 0, width, height)
  if (!preview) {
    const light = c.createLinearGradient(0, 0, 0, height)
    light.addColorStop(0, '#f7fafe')
    light.addColorStop(1, '#dce9fc')
    c.fillStyle = light
    c.fillRect(0, 0, width, height)
  }
  const centre = low ? 21 : bench ? 32 : overhead ? 54 : 44
  c.translate(width / 2 + (motion === 'burpee' ? 5 : 0) * zoom, height / 2 + centre * zoom)
  c.scale(zoom, zoom)
  c.lineCap = c.lineJoin = 'round'
  c.lineWidth = 0.32
  c.strokeStyle = '#12223b88'
  const warm = '#ff7441'
  const navy = '#273e61'
  const suit = '#7991ad'
  const skin = '#b77757'
  function shape(path: string, fill: string | CanvasGradient, stroke = true) {
    const p = new Path2D(path)
    c.fillStyle = fill
    c.fill(p)
    if (stroke) c.stroke(p)
  }
  function oval(x: number, y: number, w: number, h: number, fill: string | CanvasGradient) {
    c.fillStyle = fill
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
    c.fill()
  }
  function shade(w: number, color: string) {
    const g = c.createLinearGradient(-w, 0, w, 0)
    const edge = color === warm ? '#a5301e' : color === skin ? '#6b392c' : '#152a47'
    const shine =
      color === warm ? '#ffb068' : color === skin ? '#e2a179' : color === navy ? '#44648f' : '#c3d5e4'
    g.addColorStop(0, edge)
    g.addColorStop(0.42, color)
    g.addColorStop(0.77, shine)
    g.addColorStop(1, color)
    return g
  }
  // Draw in a local frame where +y follows this bone.
  function bone(a: Point, b: Point, draw: (length: number) => void) {
    const p = project(a)
    const q = project(b)
    const dx = q.x - p.x
    const dy = q.y - p.y
    c.save()
    c.translate(p.x, p.y)
    c.rotate(Math.atan2(-dx, dy))
    draw(Math.hypot(dx, dy))
    c.restore()
  }
  function segment(a: Point, b: Point, w: number, end: number, color: string) {
    bone(a, b, (length) => {
      // Taper from muscle belly to joint without stretching the joint radius.
      const path = new Path2D()
      path.moveTo(-w * 0.8, 0)
      path.bezierCurveTo(-w * 0.7, -w * 1.15, w * 0.7, -w * 1.15, w * 0.8, 0)
      path.bezierCurveTo(1.22 * w, length * 0.36, end, length * 0.8, end, length)
      path.bezierCurveTo(end, length + end, -end, length + end, -end, length)
      path.bezierCurveTo(-end, length * 0.66, -1.4 * w, length * 0.48, -w * 0.8, 0)
      c.fillStyle = shade(w, color)
      c.fill(path)
      c.stroke(path)
    })
  }
  function leg({ thigh, knee, ankle, toes }: Limb) {
    segment(thigh, knee, 5.4, 2.9, active('Quadriceps') || active('Hamstrings') ? warm : navy)
    segment(thigh, mix(thigh, knee, 0.45), 5.8, 4.9, muscle === 'Glutes' ? warm : navy)
    segment(knee, ankle, 3.6, 1.8, active('Calves') ? warm : suit)
    const p = project(ankle)
    c.save()
    c.translate(p.x, p.y)
    c.rotate(toes * rad)
    c.scale(frontal ? 0.7 : 1, 1)
    shape('M-2.3-1.8 Q0-.4 2-1 L4 0 7 1 Q9 1.5 8.5 3 L-2.5 3Z', '#fdfefe')
    shape('M-2.5 2.5 Q1.5 3.6 8.5 2 L8.4 3.5 Q4 4.6-2.5 4Z', navy)
    shape('M0 0 L4 1 1 2Z', '#3382ec', false)
    c.restore()
  }
  function torso() {
    const h = project(hip)
    const s = project(shoulder)
    const rotation = Math.atan2(s.x - h.x, h.y - s.y)
    const length = Math.hypot(s.x - h.x, h.y - s.y)
    c.save()
    c.translate(s.x, s.y)
    c.rotate(rotation)
    c.save()
    c.scale(frontal ? 1.18 : 1, length / 26)
    shape(
      'M-6 -2 Q-11 1-6 11 Q-4 15-6 22 L6 22 Q5 18 7 12 Q11 4 7 0 Q2-4-6-2Z',
      shade(9, active('Upper Back') ? warm : suit),
    )
    shape('M-6 11 Q-3 15 6.5 13 L5.8 18 Q-1 17-5 19Z', '#33567f70', false)
    shape('M-5 1 Q1-2 7 0 Q10 3 7 8 Q3 11-4 7Z', shade(9, active('Chest') ? warm : suit))
    if (frontal) shape('M1 1 V9 H0Z', '#233f6b66', false)
    shape(
      'M-6 20 L6.3 20 Q9 24 4 30 Q-1 33-7 30 Q-10 27-6 20Z',
      shade(7, active('Glutes') ? warm : navy),
    )
    shape('M-6 20 H6 V21.5 H-6Z', '#699df6', false)
    c.restore()
    c.rotate(motion === 'bridge' ? -Math.PI / 2 - rotation : 0)
    shape('M-2.7-7 L-3-1 Q0 1 3-1 L2-6Z', shade(3, skin))
    shape('M-4-10 Q-4-16 1-16 Q5-16 5-11 L6-9 5-8 4.5-5 Q2-3-2-6 L-4-10Z', shade(5, skin))
    shape('M-4-7 Q-8-13-3-16 Q0-18 6-16 Q7-12 4-12 L1-12 0-9 Q-2-10-2-7Z', '#142842')
    oval(0, -8.8, 0.87, 1.25, '#cd8960')
    oval(3.7, -10, 0.5, 0.32, '#261819')
    c.restore()
  }
  function plate(p: Point, radius: number) {
    const { x, y } = project(p)
    const width = radius * Math.cos(view)
    oval(x, y, width + 0.9, radius, '#0b182f')
    oval(x - 0.6, y, width, radius - 0.2, '#35537c')
    oval(x - 0.8, y, width * 0.8, radius * 0.8, '#182843')
    oval(x - 0.8, y, width * 0.36, radius * 0.33, '#a0c1ef')
  }
  function handle(a: Point, b: Point) {
    bone(a, b, (len) => {
      c.fillStyle = shade(1, suit)
      c.fillRect(-0.85, 0, 1.7, len)
      c.strokeRect(-0.85, 0, 1.7, len)
    })
  }
  function arm({ arm, elbow, hand }: Limb) {
    const lift = equipment === 'Dumbbell' && motion !== 'squat'
    segment(arm, elbow, 3.75, 2.24, active('Biceps') ? warm : suit)
    const a = project(arm)
    c.save()
    c.translate(a.x, a.y)
    oval(0, 0, 4.3, 4.2, shade(4.3, active('Shoulders') ? warm : suit))
    c.restore()
    segment(elbow, hand, 2.97, 1.6, skin)
    if (lift) {
      const far = side(hand, hand[2] - 4.6)
      handle(far, side(hand, hand[2] + 4.6))
      plate(far, 4)
    }
    const p = project(hand)
    if (motion === 'push' || (motion === 'burpee' && hand[1] < 4))
      oval(p.x + 1.5, p.y + 0.7, 3.8, 1.3, skin)
    else oval(p.x, p.y, 2.2, 2.2, skin)
    if (lift) plate(side(hand, hand[2] + 4.6), 4)
  }
  oval(0, 0.7, low || bench || motion === 'burpee' ? 38 : 23, 2.7, '#536e9c26')
  if (bench) {
    shape('M-25-16 H-21 V-2 H-25Z M8-16 H12 V-2 H8Z M-30-2 H-16 V0 H-30Z M4-2 H18 V0 H4Z', navy)
    shape('M-33-18 H16 V-14.5 H-33Z', '#152843')
    shape('M-33-18 H16 V-17 H-33Z', '#5183c6')
  }
  leg(back)
  arm(back)
  torso()
  leg(front)
  if (motion === 'squat' && equipment === 'Dumbbell') {
    const top = offset(front.hand, 1, 0)
    const bottom = offset(front.hand, 9, 180)
    handle(top, bottom)
    plate(top, 3.7)
    plate(bottom, 3.7)
  }
  const barWidth = motion === 'squat' || motion === 'row' ? 39 : 29
  if (equipment === 'Barbell') {
    const far = side(back.hand, -barWidth)
    handle(far, side(front.hand, barWidth))
    plate(far, bench ? 7 : 6)
  }
  arm(front)
  if (equipment === 'Barbell') plate(side(front.hand, barWidth), bench ? 7 : 6)
  c.restore()
}
