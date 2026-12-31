import { pageLabel } from '../contract'
import { useCallback, useRef, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowLeft, ZoomIn, ZoomOut } from 'lucide-react'
import { plainTags, mark } from '../organize'
import { NoteText } from '../features/Writing'
import { modules, type Entry } from '../model'
import './inspector.css'

function DetailPhoto({ src, title, fail }: { src: string; title: string; fail: () => void }) {
  const [zoom, setZoom] = useState(100)
  const viewport = useRef<HTMLDivElement>(null)
  function resize(next: number) {
    const frame = viewport.current
    if (!frame) return
    // Preserve the point under the viewport centre, including after a pan.
    const scale = next / zoom
    const left = (frame.scrollLeft + frame.clientWidth / 2) * scale - frame.clientWidth / 2
    const top = (frame.scrollTop + frame.clientHeight / 2) * scale - frame.clientHeight / 2
    frame.style.setProperty('--photo-scale', next + '%')
    frame.scrollTo(left, top)
    setZoom(next)
  }
  return (
    <div>
      <div
        className="detail-photo"
        ref={viewport}
        role="region"
        aria-label="Photo viewer"
        tabIndex={zoom > 100 ? 0 : -1}
      >
        <img alt={title} src={src} onError={fail} />
      </div>
      <div className="detail-tools">
        <button
          type="button"
          aria-label="Zoom out"
          className="icon-btn"
          onClick={() => resize(zoom - 25)}
          disabled={zoom <= 100}
        >
          <ZoomOut />
        </button>
        <output aria-label="Photo zoom">{zoom}%</output>
        <button
          type="button"
          aria-label="Zoom in"
          className="icon-btn"
          onClick={() => resize(zoom + 25)}
          disabled={zoom >= 300}
        >
          <ZoomIn />
        </button>
        <button type="button" onClick={() => resize(100)} disabled={zoom === 100}>
          Reset
        </button>
      </div>
    </div>
  )
}

export function Inspector({
  entry,
  photo,
  photoError,
  close,
}: {
  photoError: boolean
  entry: Entry
  photo?: string
  close: () => void
}) {
  const [open, setOpen] = useState(true)
  const [failed, fail] = useState(false)
  const trigger = useRef<HTMLElement | null>(null)
  const image =
    !failed && photo?.startsWith(entry.garment ? 'data:image/png;base64,' : 'data:image/webp;base64,')
      ? photo
      : undefined
  // Measure before the opening animation. Keep all text at its native size
  // while the clipping rectangle travels from the selected card and back.
  const measure = useCallback(
    (panel: HTMLDivElement | null) => {
      if (!panel) return
      const button = document.querySelector<HTMLElement>('[data-origin="' + CSS.escape(entry.id) + '"]')
      trigger.current = button ?? document.getElementById('main')
      if (!button) return
      const from = button.getBoundingClientRect()
      if (!from.width || from.bottom < 0 || from.top > innerHeight) return
      const to = panel.getBoundingClientRect()
      const x = from.left + from.width / 2 - to.left - to.width / 2
      const y = from.top + from.height / 2 - to.top - to.height / 2
      panel.style.setProperty('--origin-x', x + 'px')
      panel.style.setProperty('--origin-y', y + 'px')
      panel.style.setProperty('--crop-x', Math.max(0, (to.width - from.width) / 2) + 'px')
      panel.style.setProperty('--crop-y', Math.max(0, (to.height - from.height) / 2) + 'px')
      panel.dataset.measured = 'true'
    },
    [entry.id],
  )

  const metadata = [
    ['Status', entry.status],
    ['Category', entry.category],
    ['Year', entry.year],
    ['Date', entry.day],
    ['Item', entry.garment],
    ['Colour', entry.color],
    ['Season', entry.season],
    ['Occasion', entry.occasion],
    ['Location', entry.location],
    ['Folder', mark(entry, 'folder')],
    ['Tags', plainTags(entry)],
  ].filter(([, value]) => value != null && value !== '')
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay detail-dim" />
        <Dialog.Content
          className="dialog inspector"
          ref={measure}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const source = trigger.current
            if (source?.isConnected) source.focus({ preventScroll: true })
            close()
          }}
        >
          <div className="detail-bar">
            <Dialog.Close className="ghost">
              <ArrowLeft size={18} /> Back
            </Dialog.Close>
            <span>{pageLabel(modules[entry.kind])}</span>
          </div>
          <div className="detail-body" role="region" aria-label="Entry details" tabIndex={0}>
            <Dialog.Title className={image ? undefined : 'detail-cover'}>{entry.title}</Dialog.Title>
            {entry.reason && (
              <section>
                <h3>Why I saved this</h3>
                <p>{entry.reason}</p>
              </section>
            )}
            {image && <DetailPhoto src={image} title={entry.title} fail={() => fail(true)} />}
            {(photoError || failed || (photo && !image)) && <p role="status">Photo unavailable</p>}
            {metadata.length > 0 && (
              <dl>
                {metadata.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {entry.notes && (
              <section>
                <h3>Notes</h3>
                {entry.kind === 'notes' ? <NoteText text={entry.notes} /> : <p>{entry.notes}</p>}
              </section>
            )}
            {entry.ocr && (
              <section>
                <h3>Recognized text</h3>
                <p>{entry.ocr}</p>
              </section>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
