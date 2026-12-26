import { useEffect, useState } from 'react'
import type { Context } from '../workspace'
import { mark, changeTag } from '../organize'
import { money, type Entry } from '../model'

export function RestTimer({ row, ctx }: { row: Entry; ctx: Context }) {
  const end = Number(mark(row, 'restUntil')) || 0
  const finish = (at: number) => void ctx.write([changeTag(row, 'restUntil', at ? String(at) : '')])
  const [now, tick] = useState(Date.now)
  const remaining = Math.max(0, Math.ceil((end - now) / 1000))
  const running = remaining > 0
  useEffect(() => {
    if (!running) return
    const refresh = () => tick(Date.now())
    const id = window.setInterval(refresh, 1000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [running])
  return (
    <div className="between rest">
      <span role="timer">
        {running ? 'Rest · ' + remaining + ' s' : end ? 'Rest complete' : 'Rest between sets'}
      </span>
      {running ? (
        <button disabled={ctx.busy} onClick={() => finish(0)}>
          End rest
        </button>
      ) : (
        <div className="row">
          {[30, 60, 90].map((seconds) => (
            <button
              key={seconds}
              disabled={ctx.busy}
              onClick={() => {
                const start = Date.now()
                tick(start)
                finish(start + seconds * 1000)
              }}
            >
              {seconds} s
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function CategoryTotals({
  rows,
  month,
  currency,
}: {
  rows: Entry[]
  month: string
  currency: string
}) {
  const totals = new Map<string, number>()
  for (const r of rows) {
    if (
      r.kind !== 'transactions' ||
      r.currency !== currency ||
      !r.day?.startsWith(month) ||
      (r.status !== 'Expense' && r.status !== 'Refund')
    )
      continue
    const key = r.category?.trim() || 'Other'
    totals.set(key, (totals.get(key) ?? 0) + (r.status === 'Expense' ? 1 : -1) * (r.amount ?? 0))
  }
  if (!totals.size) return null
  return (
    <details className="categories">
      <summary>Net spending by category</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Expenses less refunds</th>
          </tr>
        </thead>
        <tbody>
          {[...totals]
            .sort((a, b) => b[1] - a[1])
            .map(([category, total]) => (
              <tr key={category}>
                <th scope="row">{category}</th>
                <td>{money(total, currency)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </details>
  )
}
