import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { photoQuery } from './photo'
import { available, matches, type Entry } from '../model'
import type { Context } from '../workspace'
import './stage.css'

function Garment({ item }: { item: Entry }) {
  const [failed, setFailed] = useState(false)
  const { data, isError } = useQuery(photoQuery(item))
  return (
    <figure>
      {data?.startsWith('data:image/png;base64,') && !failed ? (
        <img src={data} alt={item.title} onError={() => setFailed(true)} />
      ) : (
        <span>
          {item.title}
          {(isError || failed) && <small>Photo unavailable</small>}
        </span>
      )}
      <figcaption>{item.garment}</figcaption>
    </figure>
  )
}

export function WardrobeStage({
  ctx,
  pieces,
  reason,
  season = '',
}: {
  ctx: Context
  pieces: Entry[]
  reason: string
  season?: string
}) {
  const [swaps, setSwaps] = useState<Record<string, string>>({})
  const owned = ctx.rows.filter((r) => available(r) && (!season || !r.season || r.season === season))
  const slots = pieces.map((piece) => {
    const options = owned.filter((r) => r.garment === piece.garment)
    const id = swaps[piece.id] ?? piece.id
    return { piece, options, selected: options.find((r) => r.id === id) }
  })
  const chosen = slots.flatMap(({ selected }) => (selected ? [selected] : []))
  const ids = chosen.map((item) => item.id)
  const valid = ids.length === pieces.length && new Set(ids).size === ids.length
  const changed = pieces.some((piece) => swaps[piece.id] && swaps[piece.id] !== piece.id)
  const title = chosen.map((item) => item.title).join(' + ')
  const saved = ctx.rows.some(
    (r) =>
      r.kind === 'outfits' &&
      r.pieces?.length === ids.length &&
      ids.every((id) => r.pieces?.includes(id)),
  )
  return (
    <section className="card stack wardrobe-stage">
      <div className="flat-lay" data-count={chosen.length}>
        {chosen.map((item) => (
          <Garment item={item} key={item.id + item.photo} />
        ))}
      </div>
      <h3 aria-live="polite">{title || 'Outfit unavailable'}</h3>
      <p className="muted">
        {!valid
          ? 'A piece is no longer available. Choose another or reset the outfit.'
          : changed
            ? (matches(chosen, '', season)[0]?.reason ?? 'Available pieces')
            : reason}
      </p>
      {slots.map(({ piece, options, selected }) =>
        options.length > 1 || !selected ? (
          <label key={piece.id}>
            Swap {piece.garment}
            <select
              value={selected?.id ?? ''}
              onChange={(event) => setSwaps({ ...swaps, [piece.id]: event.target.value })}
            >
              {!selected && (
                <option value="" disabled>
                  Unavailable
                </option>
              )}
              {options.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
        ) : null,
      )}
      <div className="row stage-actions">
        {changed && (
          <button type="button" onClick={() => setSwaps({})}>
            Reset outfit
          </button>
        )}
        <button
          type="button"
          className="primary"
          disabled={!valid || saved || ctx.busy}
          onClick={() => ctx.add('outfits', { pieces: ids, title: title.slice(0, 200) })}
        >
          {saved ? 'Outfit saved' : 'Save outfit'}
        </button>
      </div>
    </section>
  )
}
