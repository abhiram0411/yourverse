import { createRaster, type FrameInput } from './globeRaster'

let raster: ReturnType<typeof createRaster>
self.onmessage = ({ data }: MessageEvent<{ bands: number; input: FrameInput; frame: ImageData }>) => {
  const { bands, input, frame } = data
  if (!raster) {
    const context = new OffscreenCanvas(frame.width, frame.width).getContext('2d')
    if (!context) throw Error('Cannot initialize the globe canvas')
    raster = createRaster(context, bands, frame.width)
  }
  raster.paint(input, frame)
  self.postMessage(frame, { transfer: [frame.data.buffer] })
}
