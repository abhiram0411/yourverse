import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent, type ReactNode } from 'react'
import { Camera, Image, Link2, Type } from 'lucide-react'
import { PhotoStack } from '../design'
import { device, image } from '../api'
import type { Entry } from '../model'
import { changeTag } from '../organize'
import { product } from './product'
import workerPath from 'tesseract.js/dist/worker.min.js?url'
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url'
import langFile from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url'
import './camera.css'

export default function PhotoEditor({
  row,
  patch,
  setPhoto,
  processing,
  price,
  details,
  shortcut,
  children,
}: {
  row: Entry
  patch: (data: Partial<Entry>) => void
  setPhoto: (v?: string) => void
  processing: (busy: boolean) => void
  price: (v: string) => void
  details: boolean
  shortcut: (key: 'title' | 'url', form: HTMLFormElement | null) => void
  children: ReactNode
}) {
  const [message, tell] = useState('')
  const [preview, show] = useState('')
  const [existing, saved] = useState('')
  const [tool, choose] = useState<'Erase' | 'Restore'>('Erase')
  const [working, wait] = useState(false)
  const [brush, size] = useState(24)
  const canvas = useRef<HTMLCanvasElement>(null)
  const original = useRef<HTMLCanvasElement>(null)
  const stop = useRef<() => void>(() => {})
  const generation = useRef(0)
  const drawing = useRef(false)
  useEffect(() => {
    const counter = generation
    let live = true
    if (row.photo)
      image(row.photo)
        .then((src) => {
          if (live) saved(src)
        })
        .catch(() => {
          if (live) tell('Could not load the photo.')
        })
    return () => {
      live = false
      counter.current++
      stop.current()
    }
  }, [row.photo])
  const surface = () => canvas.current!.getContext('2d', { willReadFrequently: true })!
  function update() {
    const data = canvas.current!.toDataURL('image/webp', 0.84)
    if (!data.startsWith('data:image/webp;') || data.length > 1398100) {
      tell('Use a smaller image or a browser supporting WebP.')
      setPhoto(undefined)
      show('')
      return
    }
    setPhoto(data)
    show(data)
  }
  function reset() {
    const c = surface()
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    c.drawImage(original.current!, 0, 0)
    update()
  }
  async function load(file: File) {
    processing(true)
    tell('')
    const id = ++generation.current
    let scanning = false
    try {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5242880)
        throw Error('Choose a PNG, JPEG or WebP image up to 5 MiB.')
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      try {
        if (id !== generation.current) return
        if (bitmap.width * bitmap.height > 25000000 || Math.max(bitmap.width, bitmap.height) > 10000)
          throw Error('Choose an image under 25 megapixels.')
        const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height))
        for (const c of [original.current!, canvas.current!]) {
          c.width = Math.max(1, Math.round(bitmap.width * scale))
          c.height = Math.max(1, Math.round(bitmap.height * scale))
        }
        original
          .current!.getContext('2d')!
          .drawImage(bitmap, 0, 0, original.current!.width, original.current!.height)
        reset()
        if (row.garment && details) {
          cut()
          scanning = true
        }
      } finally {
        bitmap.close()
      }
    } catch (e) {
      tell(e instanceof Error ? e.message : 'Invalid image.')
    } finally {
      if (id === generation.current && !scanning) processing(false)
    }
  }
  async function importProduct(file: File) {
    if (file.size > 750000) {
      tell('Choose a product file under 750 KB.')
      return
    }
    processing(true)
    try {
      const info = product(await file.text())
      patch({
        tags: changeTag(
          changeTag(row, 'stock', info.availability || ''),
          'imported',
          'Product file ' + new Date().toISOString().slice(0, 10),
        ).tags,
        title: info.title,
        url: row.url || info.url,
        category: info.category || row.category,
        currency: info.offer?.currency || row.currency,
      })
      if (info.offer) price(String(info.offer.price / 100))
      tell('Review the imported details and target price before saving. External images stay blocked.')
      if (info.image) {
        const blob = await (await fetch(info.image)).blob()
        await load(new File([blob], 'product', { type: blob.type }))
      }
    } catch {
      tell('Could not import this product. Enter the listing manually instead.')
    } finally {
      processing(false)
    }
  }
  function cut() {
    const c = surface()
    const worker = new Worker(new URL('./cutout.worker.ts', import.meta.url), { type: 'module' })
    processing(true)
    wait(true)
    tell('Removing the background…')
    stop.current = () => worker.terminate()
    worker.onmessage = (e) => {
      const mask: ImageData = e.data
      let count = 0
      for (let i = 3; i < mask.data.length; i += 4) if (mask.data[i]) count++
      if (count < mask.width * mask.height * 0.01 || count === mask.width * mask.height) {
        reset()
        tell('Could not separate the garment. Try a contrasting backdrop or use the eraser.')
      } else {
        c.putImageData(mask, 0, 0)
        tell('Review edges and correct them with the brush.')
        update()
      }
      wait(false)
      processing(false)
      worker.terminate()
    }
    worker.onerror = () => {
      tell('Try the manual brush instead.')
      wait(false)
      processing(false)
      worker.terminate()
    }
    worker.postMessage(
      original.current!.getContext('2d')!.getImageData(0, 0, c.canvas.width, c.canvas.height),
    )
  }
  function paint(e: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || working) return
    const c = surface(),
      bounds = c.canvas.getBoundingClientRect()
    const scale = c.canvas.width / bounds.width
    c.save()
    c.beginPath()
    c.arc(
      (e.clientX - bounds.left) * scale,
      (e.clientY - bounds.top) * scale,
      (brush * scale) / 2,
      0,
      Math.PI * 2,
    )
    c.clip()
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    if (tool === 'Restore') c.drawImage(original.current!, 0, 0)
    c.restore()
  }
  async function ocr() {
    const id = ++generation.current
    processing(true)
    wait(true)
    tell('Loading local text recognition…')
    try {
      const { createWorker, OEM } = await import('tesseract.js')
      if (id !== generation.current) return
      const worker = await createWorker('eng', OEM.LSTM_ONLY, {
        workerPath,
        corePath,
        langPath: new URL('.', new URL(langFile, location.href)).href,
        workerBlobURL: false,
        cacheMethod: 'none',
        logger: (m) => {
          if (id === generation.current) tell(m.status + ' · ' + Math.round(m.progress * 100) + '%')
        },
      })
      if (id !== generation.current) {
        await worker.terminate()
        return
      }
      stop.current = () => {
        void worker.terminate()
      }
      const { data } = await worker.recognize(preview || existing)
      if (id === generation.current) {
        const text = data.text.trim().slice(0, 5000)
        patch({ ocr: text, ...(!row.title && text ? { title: text.split('\n')[0].slice(0, 200) } : {}) })
        tell(
          text
            ? 'Review the suggested text before saving.'
            : 'No readable text found. Enter a title manually.',
        )
      }
    } catch {
      if (id === generation.current) tell('Recognition unavailable. Enter the details manually.')
    } finally {
      if (id === generation.current) {
        stop.current()
        processing(false)
        wait(false)
      }
    }
  }
  const garment = !!row.garment
  const quick = !!children
  const editingCutout = !!preview && garment && details
  const picker = {
    type: 'file',
    accept: 'image/jpeg,image/webp,image/png',
    disabled: working,
    onChange(e: ChangeEvent<HTMLInputElement>) {
      const file = e.target.files?.[0]
      if (file) void load(file)
      e.target.value = ''
    },
  }
  const remove = (
    <button
      type="button"
      onClick={() => {
        setPhoto(undefined)
        show('')
        saved('')
        patch({ photo: undefined })
        tell('')
      }}
    >
      Remove photo
    </button>
  )
  return (
    <div className="stack wide">
      {quick || garment ? (
        <div className="capture-choices" role="group" aria-label="Quick capture">
          <label className="capture-file camera-pane">
            {quick && preview && !editingCutout && <img src={preview} alt="Selected photo" />}
            <span>
              <Camera size={24} aria-hidden="true" />
              {preview ? 'Retake' : 'Take a photo'}
            </span>
            <input {...picker} capture="environment" aria-label="Take a photo" />
          </label>
          <label className="capture-file">
            <Image size={18} aria-hidden="true" />
            Gallery
            <input {...picker} aria-label="Photo" />
          </label>
          {quick && !preview && (
            <>
              <button type="button" onClick={(e) => shortcut('title', e.currentTarget.form)}>
                <Type size={18} aria-hidden="true" />
                Text
              </button>
              {!garment && (
                <button type="button" onClick={(e) => shortcut('url', e.currentTarget.form)}>
                  <Link2 size={18} aria-hidden="true" />
                  Link
                </button>
              )}
            </>
          )}
          {quick && preview && !working && remove}
        </div>
      ) : (
        <label>
          Photo
          <input {...picker} aria-label="Photo" />
        </label>
      )}
      {children}
      {details && row.kind === 'wishes' && (
        <details>
          <summary>Import product details</summary>
          <p className="muted">
            Use a permitted Schema.org Product JSON file. Embedded photos are processed here. Remote
            image URLs stay blocked.
          </p>
          <label>
            Product JSON
            <input
              type="file"
              accept=".json,.jsonld,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void importProduct(file)
                e.target.value = ''
              }}
            />
          </label>
        </details>
      )}
      {details && (
        <small className="muted">
          Up to 5 MiB.{' '}
          {device
            ? 'The optimized photo stays in this browser.'
            : 'Only the optimized image uploads when you save.'}
        </small>
      )}
      <canvas hidden ref={original} />
      <div className="cutout-frame" hidden={!editingCutout} data-scanning={editingCutout && working}>
        <canvas
          className="mask-editor"
          ref={canvas}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            drawing.current = true
            paint(e)
          }}
          onPointerMove={paint}
          onPointerUp={() => {
            drawing.current = false
            update()
          }}
          onPointerCancel={() => {
            drawing.current = false
            update()
          }}
        />
      </div>
      {editingCutout ? (
        <>
          <div className="row">
            <button type="button" disabled={working} onClick={cut}>
              Remove background
            </button>
            <button
              type="button"
              disabled={working}
              onClick={() => {
                const download = document.createElement('a')
                download.href = canvas.current!.toDataURL('image/png')
                download.download = 'yourverse-garment.png'
                download.click()
              }}
            >
              Download PNG
            </button>
            <button type="button" disabled={working} onClick={reset}>
              Use original
            </button>
            {(['Erase', 'Restore'] as const).map((t) => (
              <button key={t} type="button" aria-pressed={t === tool} onClick={() => choose(t)}>
                {t}
              </button>
            ))}
          </div>
          <label>
            Brush size
            <input type="range" min="5" max="80" value={brush} onChange={(e) => size(+e.target.value)} />
          </label>
          <small>Best with a plain background. Drag over the preview to correct the cutout.</small>
        </>
      ) : (
        !quick &&
        (preview || existing) && (
          <PhotoStack photos={[{ src: preview || existing, title: row.title || 'Selected image' }]} />
        )
      )}
      {(preview || existing) && (!quick || working || (details && row.kind === 'captures')) && (
        <div className="row">
          {details && row.kind === 'captures' && !working && (
            <button type="button" onClick={ocr}>
              Read text on device
            </button>
          )}
          {working ? (
            <button
              type="button"
              onClick={() => {
                generation.current++
                stop.current()
                processing(false)
                wait(false)
                tell('Processing cancelled.')
              }}
            >
              Cancel processing
            </button>
          ) : (
            !quick && remove
          )}
        </div>
      )}
      {message && <small role="status">{message}</small>}
    </div>
  )
}
