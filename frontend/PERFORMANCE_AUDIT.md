# Frontend Performance Audit & Optimization Strategy

This document provides a component-by-component performance and animation audit of Schematic's frontend architecture, analyzing rendering cycles, GPU/CPU overhead, memory allocations, and accessibility compliance.

---

## Performance Matrix

| File | Current Problem | User Impact | Fix Strategy | Priority |
| :--- | :--- | :--- | :--- | :--- |
| `frontend/src/components/HeroCanvas.tsx` | Unbounded DPR on retina displays, allocations inside RAF frame loops, non-disposed Three.js geometries/textures on remount | High CPU/GPU load, frame drops below 30 FPS on integrated GPUs | Clamp DPR to 1.5 (adaptive down to 1.0), reuse vector/color instances, pause RAF when offscreen/hidden, full WebGL disposal | High |
| `frontend/src/components/CockpitHero.tsx` | Monolithic component re-rendering all sub-panels, multiple backdrop-filters, un-memoized telemetry updates | Layout recalculation and render jank during interactions | Decompose into memoized subcomponents (`CockpitFrame`, `StatusPanel`, `MetricReadout`), apply `will-change: transform`, scope GSAP | High |
| `frontend/src/components/StorySection.tsx` | Dynamic inline style objects generated on each render, scroll listeners updating React state without throttling | Scroll stutter and GC pauses during landing page scroll | Data-drive into static `STORY_STEPS`, memoize cards, use CSS classes/tokens, single-fire `IntersectionObserver` | Medium |
| `frontend/src/components/SchematicEngine.tsx` | Full scene re-render on progress update, large node graphs without frustum/distance culling | Main thread blocking on high node counts | Split into modular engine layers, cull off-camera entities, decouple transient drag updates from scene state | High |
| `frontend/src/components/EngineHUD.tsx` | High-frequency state propagation from global scroll progress triggering React reconciliation | Unnecessary virtual DOM diffing on static control widgets | Separate static HUD controls from dynamic readouts, wrap in `React.memo`, utilize CSS transitions | High |
| `frontend/src/components/Loader.tsx` | Complex continuous canvas particle loop before initial render | Initial load delay and CPU contention during boot | Keep lightweight brand indicator, CSS transform/opacity progress, `aria-live="polite"`, immediate skip support | High |
| `frontend/src/components/Nav.tsx` | Re-renders on parent state changes, unmemoized inline style allocations | Micro-stutter during route transitions and scroll events | Wrap in `React.memo`, replace inline styles with design token classes | Low |
| `frontend/src/components/3d/FlowPacket.tsx` | Vector allocations inside `useFrame` hook, lack of delta clamping | Garbage collection spikes, packet jumping after background tab switch | Reuse static vector references, scale by delta time, pause under reduced-motion | Medium |
| `frontend/src/pages/Dashboard.tsx` | Unvirtualized project list, un-debounced search input filtering large lists synchronously | Input latency and jank with >50 projects | Add debounced search query (300ms), 20-item sliced pagination, skeleton loaders | Medium |
| `frontend/src/App.tsx` | Synchronous eager loading of all heavyweight route modules | Large initial JavaScript bundle size, longer TTI | Implement React `lazy` + `Suspense` for complex studio and simulation routes | High |
| `frontend/src/index.css` | Ad-hoc animation timings and unconstrained layout-affecting keyframes | Inconsistent animation feel, potential layout shifts | Standardize on CSS custom properties (`--motion-normal`, etc.) and transform/opacity only | Medium |
| `frontend/tailwind.config.js` | Lack of semantic motion timing utilities | Disjointed animation durations across components | Extend Tailwind configuration with centralized motion tokens and cubic-bezier easings | Low |

---

## Detailed Findings

### 1. WebGL & Animation Loop Allocations
- **Issue**: Creation of new `THREE.Vector3` or `THREE.Color` inside `useFrame` callbacks causes frequent minor garbage collections, manifesting as periodic micro-stutters.
- **Remediation**: Allocate reusable mutable vectors and matrices in component refs or module scope; use `.copy()` and `.set()`.

### 2. Tab Visibility & Off-Screen Throttling
- **Issue**: Three.js canvases continue rendering at 60–120 FPS when scrolled out of view or when browser tab is inactive.
- **Remediation**: Attach `IntersectionObserver` to canvas parent wrappers and listen to `document.visibilitychange` to switch `@react-three/fiber` frameloop between `always` and `demand`.

### 3. Layout Trashing in Loops
- **Issue**: Animating properties such as `width`, `height`, `top`, `left`, `margin`, or `box-shadow` forces the browser engine to perform layout and paint passes on every frame.
- **Remediation**: Restrict continuous animations strictly to `transform` (`translate3d`, `scale`, `rotate`) and `opacity`.

### 4. Accessibility Compliance (`prefers-reduced-motion`)
- **Issue**: Certain complex camera travel paths and radar scanners continue rotating when users have OS-level reduced-motion preferences enabled.
- **Remediation**: Implement a unified `useReducedMotion()` hook and global CSS media queries to zero out transitions and freeze decorative orbits.
