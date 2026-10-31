import { useState } from 'react'
import { Brain, ChevronDown } from 'lucide-react'

interface MLPredictionCardProps {
  title: string
  label: string
  color: string
  confidence: number
  probabilities: Record<string, number>
  recommendation?: string
  /** Short chips shown only when expanded (risk factors, conditions...) */
  details?: string[]
  detailsTitle?: string
  /** One-line extra metric, e.g. team availability */
  meta?: { label: string; value: string }
}

/**
 * Compact AI prediction summary: headline + one stacked probability bar.
 * Everything else (recommendation, factors) is tucked behind a toggle so the
 * card stays small.
 */
export default function MLPredictionCard({
  title, label, color, confidence, probabilities,
  recommendation, details = [], detailsTitle = 'Factors', meta,
}: MLPredictionCardProps) {
  const [open, setOpen] = useState(false)
  const entries = Object.entries(probabilities)
  const hasMore = !!recommendation || details.length > 0 || !!meta

  return (
    <div className="rounded-xl border p-3.5 space-y-3" style={{ borderColor: `${color}55`, background: `${color}10` }}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Brain size={14} className="text-brand-400 flex-shrink-0" />
          <span className="label truncate">{title}</span>
        </div>
        <span className="text-xs flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
          {confidence.toFixed(0)}% confidence
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: color }} />
        <span className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>{label}</span>
      </div>

      {/* single stacked bar instead of one bar per class */}
      <div>
        <div className="flex h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-muted)' }}>
          {entries.map(([k, pct]) => (
            <div
              key={k}
              title={`${k}: ${pct.toFixed(1)}%`}
              style={{ width: `${pct}%`, background: color, opacity: k === label ? 1 : 0.3 }}
            />
          ))}
        </div>
        <div className="flex justify-between mt-1.5 gap-2 flex-wrap">
          {entries.map(([k, pct]) => (
            <span key={k} className="text-xs" style={{ color: k === label ? 'var(--text-primary)' : 'var(--text-hint)' }}>
              {k} {pct.toFixed(0)}%
            </span>
          ))}
        </div>
      </div>

      {hasMore && (
        <>
          <button
            type="button"
            onClick={() => setOpen(o => !o)}
            className="flex items-center gap-1 text-xs font-medium text-brand-500 hover:text-brand-400"
          >
            {open ? 'Hide details' : 'Show details'}
            <ChevronDown size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
          {open && (
            <div className="space-y-2 pt-1 animate-fade-in">
              {meta && (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {meta.label}: <span style={{ color: 'var(--text-primary)' }} className="font-medium">{meta.value}</span>
                </p>
              )}
              {recommendation && (
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{recommendation}</p>
              )}
              {details.length > 0 && (
                <div className="flex flex-wrap gap-1.5 items-center">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{detailsTitle}:</span>
                  {details.map((d, i) => (
                    <span key={i} className="text-xs px-2 py-0.5 rounded-full border"
                      style={{ borderColor: 'var(--surface-border)', color: 'var(--text-secondary)', background: 'var(--surface)' }}>
                      {d}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
