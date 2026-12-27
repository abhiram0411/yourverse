import { particles, radius } from './particles'
import type { Gesture } from './OrbScene'

export type FrameInput = Pick<Gesture, 'x' | 'y' | 'hover' | 'pulse'> & { angle: number }

export function createRaster(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  bands: number,
  width: number,
) {
  const half = width / 2
  const { project, pick, pitch } = particles(bands)
  // Cache both gradients at screen coordinates. Upload one pixel buffer per frame
  // instead of issuing a canvas command and changing fill style for every dot.
  const swatch = (fill: CanvasGradient | string) => {
    ctx.clearRect(-1, -1, 2, 2)
    ctx.fillStyle = fill
    ctx.fillRect(-1, -1, 2, 2)
    return new Uint32Array(ctx.getImageData(0, 0, width, width).data.buffer)
  }
  ctx.setTransform(half, 0, 0, -half, half, half)
  const colors = ctx.createLinearGradient(-0.72, 0.45, 0.5, -0.3)
  colors.addColorStop(0, '#f3ffff')
  colors.addColorStop(0.55, '#92d8ff')
  colors.addColorStop(1, '#468bd1')
  const water = ctx.createLinearGradient(-0.72, 0.45, 0.5, -0.3)
  water.addColorStop(0, '#75d9ffcf')
  water.addColorStop(1, '#2045808c')
  const landPixels = swatch(colors)
  const seaPixels = swatch(water)
  const glint = swatch('#c4e9ffae')[0]
  ctx.resetTransform()
  function paint(input: FrameInput, data: ImageData) {
    const pixels = new Uint32Array(data.data.buffer)
    pixels.fill(0)
    project(input.angle, (x, y, z, landDot, grain) => {
      let r = pitch * (landDot ? 0.22 : 0.16) * (0.55 + 0.9 * grain) * Math.min(1, 0.75 + z / radius)
      if (input.hover || input.pulse) {
        r *= 1 + Math.max(0, 1 - 16 * ((x - input.x) ** 2 + (y - input.y) ** 2)) * 0.4
      }
      const side = Math.max(1, Math.round(r * width))
      const left = Math.round((x + 1) * half - side / 2)
      const top = Math.round((1 - y) * half - side / 2)
      if (left < 0 || top < 0 || left + side > width || top + side > width) return
      let offset = top * width + left
      const color = grain > 0.95 ? glint : landDot ? landPixels[offset] : seaPixels[offset]
      for (let row = 0; row < side; row++, offset += width) {
        for (let col = 0; col < side; col++) pixels[offset + col] = color
      }
    })
  }
  return { paint, pick }
}
