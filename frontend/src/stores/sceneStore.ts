import { create } from 'zustand'
import type { Scene, Stage, TemplateType, SceneConfig } from '../lib/types'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface StageForm {
  id?: string          // undefined = new (unsaved) stage
  title: string
  description: string
  color: string
  icon_asset_id: string | null
  media_asset_id: string | null
}

interface SceneState {
  // The scene currently open in the builder (null = nothing loaded)
  activeScene: Scene | null

  // The in-progress form representation of stages (mirrors DB order)
  stageForms: StageForm[]

  // Which stage index the live preview is focused on
  focusedStageIndex: number

  // Dirty flag — true when unsaved changes exist
  isDirty: boolean

  // Selected template (used before scene is persisted)
  selectedTemplate: TemplateType

  // --- Actions ---
  loadScene: (scene: Scene) => void
  clearScene: () => void

  setTemplate: (t: TemplateType) => void

  addStage: () => void
  removeStage: (index: number) => void
  updateStage: (index: number, patch: Partial<StageForm>) => void
  reorderStages: (from: number, to: number) => void

  setFocusedStageIndex: (index: number) => void
  markClean: () => void

  // Derives the scene config_json payload from current stageForms
  deriveConfigJson: () => SceneConfig
}

// ---------------------------------------------------------------------------
// Default / blank stage
// ---------------------------------------------------------------------------

const blankStage = (): StageForm => ({
  title: '',
  description: '',
  color: '#B08D57',
  icon_asset_id: null,
  media_asset_id: null,
})

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useSceneStore = create<SceneState>((set, get) => ({
  activeScene: null,
  stageForms: [blankStage()],
  focusedStageIndex: 0,
  isDirty: false,
  selectedTemplate: 'linear_pipeline',

  // --- Load an existing scene from the API into the builder ---
  loadScene: (scene) => {
    const stageForms: StageForm[] = [...scene.stages]
      .sort((a, b) => a.order_index - b.order_index)
      .map((s) => ({
        id: s.id,
        title: s.title,
        description: s.description,
        color: s.color,
        icon_asset_id: s.icon_asset_id,
        media_asset_id: s.media_asset_id,
      }))
    set({
      activeScene: scene,
      stageForms: stageForms.length > 0 ? stageForms : [blankStage()],
      selectedTemplate: scene.template_type,
      focusedStageIndex: 0,
      isDirty: false,
    })
  },

  clearScene: () =>
    set({
      activeScene: null,
      stageForms: [blankStage()],
      focusedStageIndex: 0,
      isDirty: false,
      selectedTemplate: 'linear_pipeline',
    }),

  setTemplate: (t) => set({ selectedTemplate: t, isDirty: true }),

  // --- Stage CRUD ---
  addStage: () =>
    set((s) => ({
      stageForms: [...s.stageForms, blankStage()],
      focusedStageIndex: s.stageForms.length, // focus the new stage
      isDirty: true,
    })),

  removeStage: (index) =>
    set((s) => {
      if (s.stageForms.length <= 1) return s // always keep at least one
      const next = s.stageForms.filter((_, i) => i !== index)
      return {
        stageForms: next,
        focusedStageIndex: Math.min(s.focusedStageIndex, next.length - 1),
        isDirty: true,
      }
    }),

  updateStage: (index, patch) =>
    set((s) => ({
      stageForms: s.stageForms.map((st, i) =>
        i === index ? { ...st, ...patch } : st,
      ),
      isDirty: true,
    })),

  // Simple array swap reorder (drag-and-drop handler feeds this)
  reorderStages: (from, to) =>
    set((s) => {
      const next = [...s.stageForms]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      return { stageForms: next, isDirty: true }
    }),

  setFocusedStageIndex: (index) => set({ focusedStageIndex: index }),

  markClean: () => set({ isDirty: false }),

  // Derives the payload that goes into scene config_json
  deriveConfigJson: (): SceneConfig => {
    const { selectedTemplate, stageForms, activeScene } = get()
    return {
      template: selectedTemplate,
      stages: stageForms.map((sf) => ({
        title: sf.title,
        icon: sf.icon_asset_id ?? 'default',
        description: sf.description,
      })),
      theme: activeScene?.config_json.theme ?? {
        primary: '#B08D57',
        background: '#0E2238',
      },
    }
  },
}))
