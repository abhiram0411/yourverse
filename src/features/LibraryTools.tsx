import { useState } from 'react'
import { cleanUrl, money, parseMoney, type Entry } from '../model'
import { changeTag, mark } from '../organize'
import { linkDetails } from './product'
import type { Context } from '../workspace'
import { blank } from '../model'

export function memoryType(row: Entry) {
  if (row.kind === 'shows') return 'Movies & shows'
  if (row.kind === 'notes') return 'Notes'
  if (row.kind === 'captures') return row.photo ? 'Screenshot' : row.url ? 'Link' : 'Quick capture'
  return row.category || 'Other'
}
export function MemoryTools({ ctx }: { ctx: Context }) {
  return (
    <div className="memory-tools row" aria-label="Save to Supermemory">
      {(['Screenshot', 'Chat', 'Link'] as const).map((category) => (
        <button key={category} onClick={() => ctx.add('discoveries', { category })}>
          {category}
        </button>
      ))}
      {!ctx.profile.hidden?.includes('Entertainment') && (
        <button onClick={() => ctx.add('shows')}>Movie or series</button>
      )}
      {!ctx.profile.hidden?.includes('Notes') && (
        <button onClick={() => ctx.add('notes')}>Text note</button>
      )}
    </div>
  )
}

export function Cart({ ctx }: { ctx: Context }) {
  const [link, enter] = useState('')
  const [error, report] = useState('')
  const active = ctx.rows.filter(
    (r) => r.kind === 'wishes' && mark(r, 'cart') && !['Archived', 'Purchased'].includes(r.status || ''),
  )
  const totals = new Map<string, number>()
  for (const r of active)
    if (r.price != null && r.currency) totals.set(r.currency, (totals.get(r.currency) || 0) + r.price)
  const missing = active.filter((r) => r.price == null || !r.currency).length
  const info = linkDetails(link)
  return (
    <section className="stack cart">
      <div className="between">
        <h2>Cart · {active.length}</h2>
        <strong>
          {[...totals].map(([currency, total]) => money(total, currency)).join(' + ')}
          {missing > 0 && ' · ' + missing + ' without a price'}
        </strong>
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          try {
            const url = cleanUrl(link)
            if (!url || !info) throw Error('Paste an HTTPS product link.')
            const existing = ctx.rows.find(
              (r) => r.kind === 'wishes' && r.url === url && r.status !== 'Purchased',
            )
            const item =
              existing ||
              blank('wishes', {
                url,
                title: info.title || info.hostname,
                price: info.offer ? parseMoney(info.offer.price) : undefined,
                currency: info.offer?.currency || ctx.profile.currency,
              })
            const review = changeTag(
              { ...item, status: item.status === 'Archived' ? 'Saved' : item.status || 'Saved' },
              'cart',
              'yes',
            )
            ctx.edit(existing ? review : changeTag(review, 'imported', 'Shared link ' + ctx.today))
            enter('')
            report('')
          } catch (e) {
            report((e as Error).message)
          }
        }}
      >
        <input
          type="url"
          aria-label="Product link"
          placeholder="Paste a product link"
          value={link}
          maxLength={2048}
          required
          onChange={(e) => {
            enter(e.target.value)
            report('')
          }}
        />
        <button className="primary">Review for cart</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {info && (
        <small>
          {info.hostname} · {info.title || 'Add a product name'} ·{' '}
          {info.offer ? info.offer.currency + ' ' + info.offer.price : 'Price unavailable'}
        </small>
      )}
      <small className="muted">
        Review details from the link before saving. Check current prices and place orders at the store.
      </small>
    </section>
  )
}
