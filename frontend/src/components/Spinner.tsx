// Minimal line-draw skeleton — no spinners per product spec.
// Use this only for inline lazy-boundary fallback.
export default function InlinePulse({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-3 bg-steel-border/20 rounded"
          style={{ width: `${70 - i * 12}%` }}
        />
      ))}
    </div>
  )
}
