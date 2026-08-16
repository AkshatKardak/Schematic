import { create } from 'zustand'
import type { SimulationDefinition, SimulationRun, SimulationEvent } from '../lib/types'

interface SimulationState {
  definition: SimulationDefinition | null
  activeRun: SimulationRun | null
  events: SimulationEvent[]
  currentStepIndex: number
  isPlaying: boolean
  speed: number // 0.5, 1.0, 2.0, 4.0
  activeInspectorTab: 'payload' | 'headers' | 'response' | 'logs'
  
  setDefinition: (def: SimulationDefinition | null) => void
  setActiveRun: (run: SimulationRun | null) => void
  setEvents: (events: SimulationEvent[]) => void
  setCurrentStepIndex: (index: number) => void
  setIsPlaying: (playing: boolean) => void
  setSpeed: (speed: number) => void
  setActiveInspectorTab: (tab: 'payload' | 'headers' | 'response' | 'logs') => void
  
  play: () => void
  pause: () => void
  stepForward: () => void
  stepBackward: () => void
  reset: () => void
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  definition: null,
  activeRun: null,
  events: [],
  currentStepIndex: 0,
  isPlaying: false,
  speed: 1.0,
  activeInspectorTab: 'payload',

  setDefinition: (def) => set({ definition: def }),
  setActiveRun: (run) => set({ activeRun: run }),
  setEvents: (events) => set({ events }),
  setCurrentStepIndex: (index) => set({ currentStepIndex: index }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setSpeed: (speed) => set({ speed }),
  setActiveInspectorTab: (tab) => set({ activeInspectorTab: tab }),

  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  stepForward: () => {
    const { currentStepIndex, events } = get()
    const max = events.length > 0 ? events.length - 1 : 0
    if (currentStepIndex < max) {
      set({ currentStepIndex: currentStepIndex + 1 })
    } else {
      set({ isPlaying: false })
    }
  },
  stepBackward: () => {
    const { currentStepIndex } = get()
    if (currentStepIndex > 0) {
      set({ currentStepIndex: currentStepIndex - 1 })
    }
  },
  reset: () => set({ currentStepIndex: 0, isPlaying: false }),
}))
