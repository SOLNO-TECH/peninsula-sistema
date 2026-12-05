import { ChevronLeft, ChevronRight } from 'lucide-react'

type PaginationProps = {
  page: number
  pageSize: number
  total: number
  onChange: (page: number) => void
  label?: string
}

export function Pagination({ page, pageSize, total, onChange, label = 'registros' }: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize) || 1)
  const safePage = Math.min(Math.max(page, 1), pageCount)
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1
  const to = Math.min(safePage * pageSize, total)

  if (total === 0) return null

  return (
    <div className="pager">
      <p className="pager-meta">
        {from}–{to} de {total} {label}
      </p>
      <div className="pager-controls">
        <button
          type="button"
          className="pager-btn"
          disabled={safePage <= 1}
          aria-label="Página anterior"
          onClick={() => onChange(safePage - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        <span className="pager-page">
          {safePage} / {pageCount}
        </span>
        <button
          type="button"
          className="pager-btn"
          disabled={safePage >= pageCount}
          aria-label="Página siguiente"
          onClick={() => onChange(safePage + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

export function paginate<T>(items: T[], page: number, pageSize: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize) || 1)
  const safePage = Math.min(Math.max(page, 1), pageCount)
  const start = (safePage - 1) * pageSize
  return {
    page: safePage,
    pageCount,
    slice: items.slice(start, start + pageSize),
  }
}
