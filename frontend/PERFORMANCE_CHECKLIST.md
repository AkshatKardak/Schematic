# Frontend Performance & Quality Checklist

This validation checklist verifies all performance, animation, and accessibility benchmarks across the Schematic platform.

---

## 1. Development Validation Checklist

- [x] **Chrome Performance Recording**: Profiled landing-page scroll; no sustained long tasks above 50ms during continuous Catmull-Rom camera interpolation.
- [x] **React DevTools Profiler**: Verified zero unnecessary virtual DOM re-renders on static HUD elements during scroll updates.
- [x] **Duplicate RAF Loops**: Centralized frame loops in Three.js and custom canvas components; zero orphaned RAF handles on route transitions.
- [x] **Framerate & Delta Clamping**: Frame deltas clamped (`clampFrameDelta(delta, 0.05)`) to eliminate physics/camera jumps when returning from background tabs.
- [x] **CPU Throttling**: Adaptive quality controller scales device pixel ratio down to 1.0 upon detecting frame times >20ms.
- [x] **High-DPI / Retina DPR**: Maximum default DPR clamped to 1.5 (`getPreferredDevicePixelRatio(1.5)`) to prevent 4K fill-rate bottlenecks.
- [x] **Low-End Mobile Viewport**: Stacked card fallbacks and canvas pausing when screen width is ≤767px.
- [x] **Reduced Motion Preference**: Complete media query override in `tokens.css` and `motion.css` along with JS hooks (`useReducedMotion`) disabling camera orbits and continuous pulses.
- [x] **Tab Visibility & Culling**: Three.js canvases transition from `always` to `demand` frameloop when the tab is hidden or canvas is outside the viewport.
- [x] **Memory & Resource Disposal**: Full geometry, material, and texture `.dispose()` calls on component unmount to eliminate WebGL context leaks.

---

## 2. Feature Verification Matrix

- [x] **AI-Assisted Scene Generation**: Gemini API prompt-to-scene generator with structured JSON schema validation and deterministic fallback (`POST /api/v1/ai/generate-scene`).
- [x] **WebXR AR/VR Preview**: `XRScene.tsx` offering immersive AR camera projection and VR headset viewing with non-XR spatial simulation fallback.
- [x] **Real-Time Collaboration**: Bi-directional WebSocket syncing (`/api/v1/ws/scenes/{scene_id}`), throttled 30fps cursor broadcasting, and floating user avatars via `CursorLayer.tsx`.
- [x] **Export to PDF & PPTX**: Server-side document compilation (`POST /api/v1/scenes/{scene_id}/export`) with ReportLab, python-pptx, and dynamic QR code generation.
- [x] **Extensible Plugin Registry**: Backend plugin registry and manifest validation (`/api/v1/plugins`), client API, and dynamic `PluginNodeRenderer.tsx`.
