import { create } from 'zustand';

export type TemplateType = 
  | 'linear_pipeline'
  | 'hub_spoke'
  | 'warehouse_grid'
  | 'branching'
  | 'event_driven_mesh'
  | 'cqrs_event_sourcing'
  | 'microservices_dag'
  | 'serverless_edge';

export interface Stage {
  id: string;
  title: string;
  description: string;
  icon: string | null;
  color: string;
  mediaAssetId: string | null;
  orderIndex: number;
}

interface SceneState {
  stages: Stage[];
  template: TemplateType;
  isDirty: boolean;
  addStage: (stage: Omit<Stage, 'id' | 'orderIndex'>) => void;
  removeStage: (id: string) => void;
  updateStage: (id: string, partial: Partial<Omit<Stage, 'id' | 'orderIndex'>>) => void;
  reorderStages: (fromIndex: number, toIndex: number) => void;
  setTemplate: (template: TemplateType) => void;
  markClean: () => void;
  reset: () => void;
}

export const useSceneStore = create<SceneState>((set, get) => ({
  stages: [],
  template: 'linear_pipeline',
  isDirty: false,

  addStage: (stage) => {
    const newStage = {
      ...stage,
      id: Math.random().toString(36).substring(2, 9),
      orderIndex: get().stages.length,
    };
    set((state) => ({
      stages: [...state.stages, newStage],
      isDirty: true,
    }));
  },

  removeStage: (id) => {
    set((state) => {
      const updated = state.stages.filter((s) => s.id !== id);
      const reindexed = updated.map((s, i) => ({ ...s, orderIndex: i }));
      return { stages: reindexed, isDirty: true };
    });
  },

  updateStage: (id, partial) => {
    set((state) => ({
      stages: state.stages.map((s) => (s.id === id ? { ...s, ...partial } : s)),
      isDirty: true,
    }));
  },

  reorderStages: (fromIndex, toIndex) => {
    set((state) => {
      const newStages = Array.from(state.stages);
      const [moved] = newStages.splice(fromIndex, 1);
      newStages.splice(toIndex, 0, moved);
      const reindexed = newStages.map((s, i) => ({ ...s, orderIndex: i }));
      return { stages: reindexed, isDirty: true };
    });
  },

  setTemplate: (template) => {
    set({ template, isDirty: true });
  },

  markClean: () => {
    set({ isDirty: false });
  },

  reset: () => {
    set({ stages: [], template: 'linear_pipeline', isDirty: false });
  },
}));