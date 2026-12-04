/**
 * Shared 3D storytelling forms resolution, 9 per-action procedural animations,
 * and zero-allocation frame helpers for Editor & Public Viewer canvases.
 */

export const ACTOR_KINDS = [
  'person',
  'phone',
  'website',
  'shop',
  'brain',
  'vault',
  'payment',
  'message',
  'delivery',
  'team',
  'clock',
] as const

export type ActorKind = (typeof ACTOR_KINDS)[number]

export const CHAPTER_ACTIONS = [
  'arrives',
  'pays',
  'checks',
  'stores',
  'notifies',
  'delivers',
  'approves',
  'fails',
  'recovers',
] as const

export type ChapterAction = (typeof CHAPTER_ACTIONS)[number]

export type NarrativeShape = 'journey' | 'hub' | 'city_blocks'

export interface ActionTransformState {
  offsetX: number
  offsetY: number
  offsetZ: number
  rotX: number
  rotY: number
  rotZ: number
  scaleMul: number
  emissiveMul: number
}

const KIND_SET = new Set<string>(ACTOR_KINDS)
const ACTION_SET = new Set<string>(CHAPTER_ACTIONS)

/** Resolve canonical 3D shape kind from explicit story kind, node_type, or title keywords. */
export function resolveActorKind(rawType?: string | null, label?: string | null): ActorKind {
  const clean = (rawType || '').trim().toLowerCase()
  if (KIND_SET.has(clean)) {
    return clean as ActorKind
  }

  // Legacy engineering/domain node type mapping
  switch (clean) {
    case 'actor':
    case 'customer':
    case 'user':
    case 'patient':
    case 'student':
    case 'rider':
      return 'person'
    case 'mobile':
    case 'ios':
    case 'android':
    case 'handheld':
      return 'phone'
    case 'client':
    case 'frontend':
    case 'gateway':
    case 'ingress':
    case 'edge':
    case 'browser':
    case 'web':
      return 'website'
    case 'system':
    case 'kitchen':
    case 'storefront':
    case 'restaurant':
      return 'shop'
    case 'service':
    case 'core':
    case 'ai':
    case 'worker':
    case 'router':
    case 'validation':
    case 'intake':
      return 'brain'
    case 'database':
    case 'storage':
    case 'ledger':
    case 's3':
    case 'archive':
      return 'vault'
    case 'external':
    case 'stripe':
    case 'billing':
    case 'checkout':
      return 'payment'
    case 'queue':
    case 'event':
    case 'kafka':
    case 'notification':
    case 'alert':
    case 'email':
      return 'message'
    case 'courier':
    case 'van':
    case 'shipping':
    case 'dispatch':
    case 'execution':
      return 'delivery'
    case 'approval':
    case 'review':
    case 'desk':
    case 'support':
      return 'team'
    case 'cache':
    case 'redis':
    case 'timer':
    case 'schedule':
    case 'calendar':
    case 'clock':
      return 'clock'
  }

  const lbl = (label || '').toLowerCase()
  if (/(diner|shopper|patient|student|rider|fan|customer|member|person|user)/.test(lbl)) return 'person'
  if (/(phone|mobile|ios|android)/.test(lbl)) return 'phone'
  if (/(pay|card|billing|checkout|stripe|copay|fare|payout|tuition)/.test(lbl)) return 'payment'
  if (/(delivery|driver|van|parcel|courier|shipping|pass|diploma)/.test(lbl)) return 'delivery'
  if (/(vault|book|ledger|chart|grade|stock|record|cabinet|database|store room)/.test(lbl)) return 'vault'
  if (/(clock|timer|calendar|window|deadline|eta|schedule)/.test(lbl)) return 'clock'
  if (/(message|text|mail|alert|bell|reminder|chat|ping|updates)/.test(lbl)) return 'message'
  if (/(team|desk|crew|teacher|mentor|manager|front desk|care|safety)/.test(lbl)) return 'team'
  if (/(shop|kitchen|store|storefront|counter|office|venue)/.test(lbl)) return 'shop'
  if (/(site|website|portal|browser|gate|form|ingress)/.test(lbl)) return 'website'
  return 'brain'
}

export function resolveChapterAction(
  rawAction?: string | null,
  stageIndex = 0,
  titleOrDesc?: string | null
): ChapterAction {
  const clean = (rawAction || '').trim().toLowerCase()
  if (ACTION_SET.has(clean)) {
    return clean as ChapterAction
  }
  const text = (titleOrDesc || '').toLowerCase()
  if (/(pay|card|checkout|copay|fare|charge|purchase|tuition)/.test(text)) return 'pays'
  if (/(fail|error|expire|outage|hiccup|timeout|drop)/.test(text)) return 'fails'
  if (/(recover|restore|fix|guarantee|fallback|retry)/.test(text)) return 'recovers'
  if (/(approv|sign-off|sign off|review|consent)/.test(text)) return 'approves'
  if (/(deliver|ship|van|driver|door|courier|send out)/.test(text)) return 'delivers'
  if (/(notif|alert|email|text|remind|bell|ping|message)/.test(text)) return 'notifies'
  if (/(store|save|vault|record|chart|pack|archive|commit)/.test(text)) return 'stores'
  if (/(check|verif|lock|validate|match|rule|filter|inspect)/.test(text)) return 'checks'
  if (stageIndex === 0) return 'arrives'
  return CHAPTER_ACTIONS[stageIndex % 6]
}

/**
 * Compute zero-allocation procedural motion offset/rotation for an actor based on its active ChapterAction.
 * When reducedMotion is true, writes an instant clean static composed pose.
 */
export function computeActionTransform(
  action: ChapterAction,
  elapsed: number,
  isFocused: boolean,
  reducedMotion: boolean,
  out: ActionTransformState
): void {
  out.offsetX = 0
  out.offsetY = 0
  out.offsetZ = 0
  out.rotX = 0
  out.rotY = 0
  out.rotZ = 0
  out.scaleMul = 1
  out.emissiveMul = isFocused ? 1.2 : 0.4

  if (reducedMotion) {
    if (action === 'fails' && isFocused) {
      out.rotZ = 0.08
      out.emissiveMul = 1.4
    } else if (action === 'approves' && isFocused) {
      out.offsetY = 0.08
      out.emissiveMul = 1.35
    }
    return
  }

  const intensity = isFocused ? 1.0 : 0.35

  switch (action) {
    case 'arrives': {
      // Gentle forward wave & welcoming scale pulse
      const s = Math.sin(elapsed * 2.1)
      out.offsetZ = s * 0.14 * intensity
      out.offsetY = Math.max(0, s) * 0.08 * intensity
      out.scaleMul = 1 + 0.05 * s * intensity
      out.emissiveMul = isFocused ? 1.15 + 0.25 * s : 0.35
      break
    }
    case 'pays': {
      // Coin/card double bounce & crisp gold shimmer turn
      const hop = Math.abs(Math.sin(elapsed * 3.0))
      out.offsetY = hop * 0.16 * intensity
      out.rotY = Math.sin(elapsed * 1.8) * 0.45 * intensity
      out.scaleMul = 1 + (hop * 0.06 * intensity)
      out.emissiveMul = isFocused ? 1.2 + 0.4 * hop : 0.4
      break
    }
    case 'checks': {
      // Radar/scanner swivel checking left-to-right
      const sweep = Math.sin(elapsed * 2.6)
      out.rotY = sweep * 0.55 * intensity
      out.rotZ = Math.cos(elapsed * 2.6) * 0.06 * intensity
      out.emissiveMul = isFocused ? 1.0 + 0.35 * Math.abs(sweep) : 0.35
      break
    }
    case 'stores': {
      // Weighted vault press & calm solid lock pulse
      const press = 0.5 - 0.5 * Math.cos(elapsed * 1.9)
      out.offsetY = -press * 0.09 * intensity
      out.scaleMul = 1 + (1 - press) * 0.03 * intensity
      out.emissiveMul = isFocused ? 0.95 + 0.3 * press : 0.35
      break
    }
    case 'notifies': {
      // Crisp chime hop + quick bell tilt
      const chime = Math.pow(Math.max(0, Math.sin(elapsed * 3.8)), 2)
      out.offsetY = chime * 0.18 * intensity
      out.rotZ = Math.sin(elapsed * 7.6) * 0.1 * chime * intensity
      out.scaleMul = 1 + chime * 0.08 * intensity
      out.emissiveMul = isFocused ? 1.25 + 0.5 * chime : 0.4
      break
    }
    case 'delivers': {
      // Smooth forward travel glide with Slight lean
      const glide = Math.sin(elapsed * 2.2)
      out.offsetX = glide * 0.18 * intensity
      out.offsetY = Math.abs(Math.cos(elapsed * 2.2)) * 0.07 * intensity
      out.rotZ = -glide * 0.08 * intensity
      out.emissiveMul = isFocused ? 1.1 + 0.3 * Math.abs(glide) : 0.35
      break
    }
    case 'approves': {
      // Proud upward float & continuous smooth stamp turn
      out.offsetY = (0.08 + 0.06 * Math.sin(elapsed * 2.0)) * intensity
      out.rotY = (elapsed * 0.9) * intensity
      out.scaleMul = 1 + 0.06 * intensity
      out.emissiveMul = isFocused ? 1.3 + 0.25 * Math.sin(elapsed * 3.0) : 0.45
      break
    }
    case 'fails': {
      // Alert shake & warning strobe
      const tremor = Math.sin(elapsed * 18.0) * Math.cos(elapsed * 7.0)
      out.offsetX = tremor * 0.06 * intensity
      out.offsetZ = Math.cos(elapsed * 16.0) * 0.04 * intensity
      out.rotZ = tremor * 0.12 * intensity
      out.emissiveMul = isFocused ? 1.1 + 0.7 * Math.abs(Math.sin(elapsed * 8.0)) : 0.55
      break
    }
    case 'recovers': {
      // Settling upward sway restoring balance
      const settle = Math.sin(elapsed * 2.0) * 0.65
      out.offsetY = (0.07 + 0.05 * Math.sin(elapsed * 2.4)) * intensity
      out.rotZ = settle * 0.05 * intensity
      out.rotY = Math.sin(elapsed * 1.2) * 0.25 * intensity
      out.emissiveMul = isFocused ? 1.15 + 0.35 * Math.cos(elapsed * 2.4) : 0.4
      break
    }
  }
}
