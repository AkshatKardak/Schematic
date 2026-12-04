import { create } from 'zustand'
import type { PerformanceTier } from '../three/performanceTier'

// ---------------------------------------------------------------------------
// Toast
// ---------------------------------------------------------------------------

export type ToastVariant = 'success' | 'error' | 'info'

export interface Toast {
  id: string
  message: string
  variant: ToastVariant
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

interface UIState {
  // Global overlay loader (e.g. publishing a scene, initial auth check)
  isLoading: boolean

  // Mobile sidebar open/closed
  isSidebarOpen: boolean

  // Toast queue
  toasts: Toast[]

  // Intro overlay active state
  isIntroActive: boolean

  // Manual GPU tier override for 3D World ('high' | 'mid' | 'low' | null)
  tierOverride: PerformanceTier | null

  // Single Expert View toggle across editor & generator (off by default for everyday users)
  expertView: boolean

  // Interactive landing controls synced with the continuous 3D world
  breakItNodeIdx: number
  activeTemplatePreset: number

  // --- Actions ---
  setLoading: (v: boolean) => void
  setIntroActive: (v: boolean) => void
  toggleSidebar: () => void
  setSidebarOpen: (v: boolean) => void
  setTierOverride: (tier: PerformanceTier | null) => void
  setExpertView: (v: boolean) => void
  toggleExpertView: () => void
  setBreakItNodeIdx: (idx: number) => void
  setActiveTemplatePreset: (idx: number) => void

  // Show a toast (auto-dismissed after `durationMs`)
  showToast: (message: string, variant?: ToastVariant, durationMs?: number) => void
  dismissToast: (id: string) => void
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useUIStore = create<UIState>((set) => ({
  isLoading: false,
  isSidebarOpen: false,
  isIntroActive: true,
  toasts: [],
  tierOverride: null,
  expertView: false,
  breakItNodeIdx: 2,
  activeTemplatePreset: 0,

  setLoading: (v) => set({ isLoading: v }),
  setIntroActive: (v) => set({ isIntroActive: v }),
  setTierOverride: (tier) => set({ tierOverride: tier }),
  setExpertView: (v) => set({ expertView: v }),
  toggleExpertView: () => set((s) => ({ expertView: !s.expertView })),
  setBreakItNodeIdx: (idx) => set({ breakItNodeIdx: idx }),
  setActiveTemplatePreset: (idx) => set({ activeTemplatePreset: idx }),

  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  setSidebarOpen: (v) => set({ isSidebarOpen: v }),

  showToast: (message, variant = 'info', durationMs = 4000) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`
    set((s) => ({ toasts: [...s.toasts, { id, message, variant }] }))
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
    }, durationMs)
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

export const useUiStore = useUIStore
