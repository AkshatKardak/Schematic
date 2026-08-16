export interface EngineProgressState {
  progress: number
}

type EngineProgressListener = (progress: number) => void

export const engineProgress: EngineProgressState = { progress: 0 }
const listeners = new Set<EngineProgressListener>()

export function setEngineProgress(progress: number): void {
  engineProgress.progress = progress
  listeners.forEach((listener) => listener(progress))
}

export function subscribeToEngineProgress(listener: EngineProgressListener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
