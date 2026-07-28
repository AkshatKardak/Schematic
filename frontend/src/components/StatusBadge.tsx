import clsx from 'clsx'
import type { SceneStatus } from '../lib/types'

const MAP: Record<SceneStatus, string> = {
  draft:     'text-graphite-muted border-graphite-muted',
  published: 'text-olive-success border-olive-success',
  archived:  'text-oxide-red border-oxide-red',
}

export default function StatusBadge({ status }: { status: SceneStatus }) {
  return (
    <span
      className={clsx(
        'font-mono text-[11px] uppercase tracking-widest px-2 py-0.5 border rounded',
        MAP[status],
      )}
    >
      {status}
    </span>
  )
}
