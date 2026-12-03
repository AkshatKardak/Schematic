export type PerformanceTier = 'high' | 'mid' | 'low'

export interface TierConfig {
  tier: PerformanceTier
  bloom: boolean
  shadows: 'contact' | 'off'
  dpr: [number, number]
  particleFraction: number
  antialias: boolean
}

export const TIER_CONFIGS: Record<PerformanceTier, TierConfig> = {
  high: {
    tier: 'high',
    bloom: true,
    shadows: 'contact',
    dpr: [1, 1.5],
    particleFraction: 1.0,
    antialias: true,
  },
  mid: {
    tier: 'mid',
    bloom: false,
    shadows: 'off',
    dpr: [1, 1.0],
    particleFraction: 0.5,
    antialias: true,
  },
  low: {
    tier: 'low',
    bloom: false,
    shadows: 'off',
    dpr: [1, 1.0],
    particleFraction: 0.2,
    antialias: false,
  },
}

const DISCRETE_GPU_RE = /(nvidia|geforce|rtx|gtx|radeon|rx\s?\d|apple\s?m[2-9]|arc\s?a)/i
const SOFTWARE_GPU_RE = /(swiftshader|llvmpipe|software|microsoft basic)/i

function probeGpuClass(): 'discrete' | 'software' | 'integrated' {
  if (typeof document === 'undefined') return 'integrated'
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return 'integrated'
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    if (!ext) return 'integrated'
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
    if (SOFTWARE_GPU_RE.test(renderer)) return 'software'
    if (DISCRETE_GPU_RE.test(renderer)) return 'discrete'
    return 'integrated'
  } catch {
    return 'integrated'
  }
}

export function detectPerformanceTier(options: {
  isMobile: boolean
  reducedMotion: boolean
  override?: PerformanceTier | null
}): PerformanceTier {
  if (options.override) return options.override
  if (options.isMobile || options.reducedMotion) return 'low'

  const gpuClass = probeGpuClass()
  if (gpuClass === 'software') return 'mid'
  if (gpuClass === 'discrete') return 'high'

  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4
  const mem =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4
      : 4

  if (cores >= 8 && mem >= 8) {
    return 'high'
  }
  return 'mid'
}
