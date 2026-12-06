/**
 * openingAssembly.ts — Shared timing helpers for Phase B1 (opening assembly)
 * and Phase B2 (simulated failure / Break-it sequence).
 * Pure math, zero per-frame allocations.
 */

export interface OpeningPlan {
  actorStaggerS: number
  actorDurS: number
  linkStartS: number
  linkStaggerS: number
  linkDurS: number
  swoopStartS: number
  swoopDurS: number
  totalS: number
}

export function computeOpeningPlan(actorCount: number, linkCount: number): OpeningPlan {
  const nActors = Math.max(1, actorCount)
  const nLinks = Math.max(1, linkCount)
  const actorStaggerS = Math.min(0.07, 0.9 / nActors)
  const actorDurS = 0.34
  const actorEndS = (nActors - 1) * actorStaggerS + actorDurS

  const linkStartS = Math.min(0.35, actorStaggerS * 2.5)
  const linkStaggerS = Math.min(0.06, 0.65 / nLinks)
  const linkDurS = 0.28
  const linkEndS = linkStartS + (nLinks - 1) * linkStaggerS + linkDurS

  const swoopStartS = Math.min(1.65, Math.max(actorEndS, linkEndS) * 0.72)
  const swoopDurS = Math.min(0.75, 2.4 - swoopStartS)
  const totalS = Math.min(2.45, Math.max(actorEndS, linkEndS, swoopStartS + swoopDurS))

  return {
    actorStaggerS,
    actorDurS,
    linkStartS,
    linkStaggerS,
    linkDurS,
    swoopStartS,
    swoopDurS,
    totalS,
  }
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t))
  return 1 - Math.pow(1 - c, 3)
}

export function getActorReveal(
  elapsedS: number,
  index: number,
  plan: OpeningPlan,
  reducedMotion: boolean,
  skipped: boolean,
): { progress: number; yOffset: number; scale: number } {
  if (reducedMotion || skipped) {
    return { progress: 1, yOffset: 0, scale: 1 }
  }
  const start = index * plan.actorStaggerS
  const raw = (elapsedS - start) / plan.actorDurS
  const progress = easeOutCubic(raw)
  return {
    progress,
    yOffset: 0.9 * (1 - progress),
    scale: 0.01 + 0.99 * progress,
  }
}

export function getLinkReveal(
  elapsedS: number,
  index: number,
  plan: OpeningPlan,
  reducedMotion: boolean,
  skipped: boolean,
): { progress: number; visible: boolean } {
  if (reducedMotion || skipped) {
    return { progress: 1, visible: true }
  }
  const start = plan.linkStartS + index * plan.linkStaggerS
  const raw = (elapsedS - start) / plan.linkDurS
  const progress = easeOutCubic(raw)
  return {
    progress,
    visible: progress > 0.01,
  }
}

export function getOpeningCameraSwoop(
  elapsedS: number,
  plan: OpeningPlan,
  reducedMotion: boolean,
  skipped: boolean,
): { active: boolean; swoopT: number } {
  if (reducedMotion || skipped || elapsedS >= plan.totalS) {
    return { active: false, swoopT: 1 }
  }
  const raw = (elapsedS - plan.swoopStartS) / Math.max(0.01, plan.swoopDurS)
  return {
    active: true,
    swoopT: easeOutCubic(raw),
  }
}

export interface FailureSequenceState {
  crackScaleMul: number
  crackEmissiveBoost: number
  fragmentT: number
  rippleT: number
  backupPulseT: number
  recoveryT: number
  recovered: boolean
}

export function computeFailureSequence(
  failElapsedS: number,
  reducedMotion: boolean,
): FailureSequenceState {
  if (reducedMotion) {
    return {
      crackScaleMul: 1,
      crackEmissiveBoost: 1.5,
      fragmentT: 0,
      rippleT: 1,
      backupPulseT: 0.5,
      recoveryT: 0,
      recovered: false,
    }
  }
  const t = Math.max(0, failElapsedS)

  // 0..0.55s: brief scale pulse & emissive spike on failing node
  let crackScaleMul = 1
  let crackEmissiveBoost = 0
  if (t < 0.55) {
    const p = t / 0.55
    crackScaleMul = 1 + 0.28 * Math.sin(p * Math.PI)
    crackEmissiveBoost = 2.6 * Math.sin(p * Math.PI)
  }

  // 0.05..1.25s: pooled fragment burst
  const fragmentT = t >= 0.05 && t <= 1.25 ? (t - 0.05) / 1.2 : t > 1.25 ? 1 : 0

  // 0.25..1.65s: red ripple along affected conduits
  const rippleT = t >= 0.25 && t <= 1.65 ? (t - 0.25) / 1.4 : t > 1.65 ? 1 : 0

  // 1.15..2.25s: backup/redundant node ring pulse
  const backupPulseT = t >= 1.15 && t <= 2.25 ? (t - 1.15) / 1.1 : 0

  // 2.15..3.0s: recovery blend back to normal colour & resumed packets
  const recoveryT = t >= 2.15 ? Math.min(1, (t - 2.15) / 0.85) : 0

  return {
    crackScaleMul,
    crackEmissiveBoost,
    fragmentT,
    rippleT,
    backupPulseT,
    recoveryT,
    recovered: t >= 3.0,
  }
}
