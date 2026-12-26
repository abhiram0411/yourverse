import type { Context } from '../workspace'
import { changeTag } from '../organize'
import { money, type Entry } from '../model'

export function RestTimer({ row, ctx }: { row: Entry; ctx: Context }) {
  return (
    <div className="between rest">
      <span>Rest between sets</span>
      <div className="row">
        {[30, 60, 90].map((seconds) => (
          <button
            key={seconds}
            disabled={ctx.busy}
            onClick={() => ctx.write([changeTag(row, 'restUntil', String(Date.now() + seconds * 1000))])}
          >
            {seconds} s
          </button>
        ))}
      </div>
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
