import { expect, it } from 'vitest'
import { advance, initialLongitude } from '../src/design/particles'
import type { Gesture } from '../src/design/OrbScene'

it('rotates once in 90 seconds while hovering and resumes after a press or camera zoom', () => {
  const input: Gesture = { x: 0, y: 0, hover: true, pulse: 0.85 }
  for (let i = 0; i < 90 * 30; i++) advance(input, 1 / 30)
  expect(input.longitude).toBeCloseTo(initialLongitude - 2 * Math.PI, 6)
  const before = input.longitude!
  input.held = true
  expect(advance(input, 0.1)).toBe(before)
  input.held = false
  input.zooming = true
  expect(advance(input, 0.1)).toBe(before)
  input.zooming = false
  expect(advance(input, 0.1)).toBeLessThan(before)
})
