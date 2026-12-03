export const FEATURE_FLAGS = {
  analyticsTab: import.meta.env.VITE_ENABLE_ANALYTICS_TAB === 'true',
  versionsTab: import.meta.env.VITE_ENABLE_VERSIONS_TAB === 'true',
  spatialInspectMode: import.meta.env.VITE_ENABLE_XR_VIEWER === 'true',
} as const
