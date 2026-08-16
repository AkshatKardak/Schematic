# Frontend Performance Audit

Audit date: 2026-08-16. This review is based on the current `frontend/src` implementation, including the landing page's active `SchematicEngine` + `EngineHUD` path. `HeroCanvas`, `CockpitHero`, and `StorySection` currently have no imports in the application route tree, but are included because they are animation-heavy components in the repository.

| File | Current Problem | User Impact | Fix Strategy | Priority |
|---|---|---|---|---|
| `src/pages/Landing.tsx` | Mounts the persistent WebGL engine and HUD for the full landing scroll; reads reduced motion directly during render; also mounts a pointer hook. | Expensive landing navigation and duplicate pointer work. | Use the shared reduced-motion hook, isolate the canvas with an error boundary, and keep decorative motion out of React render state. | High |
| `src/lib/useSpatialPointer.ts` | Starts a perpetual RAF and calls `setState` every frame. It is mounted by both `Landing` and `EngineHUD`. | Re-renders large landing subtrees at display refresh rate. | Change it to schedule React updates only for actual pointer input and respect reduced motion. | High |
| `src/components/EngineHUD.tsx` | A perpetual RAF copies `scrollAtom.progress` into React state every frame; several decorative timers and panel tilt values then re-render. It also uses `any` for pointer/navigation props and heavy blur on panels. | Scroll and HUD compete with WebGL for main-thread/GPU time. | Publish throttled engine progress updates, update only at useful precision/chapter changes, remove decorative timers/blur, and type panel props. | High |
| `src/components/SchematicEngine.tsx` | One fixed R3F Canvas runs continuously; GSAP cleanup kills every page `ScrollTrigger`; uses antialiasing; several `useFrame` paths allocate vectors or normalize axes every frame; particle field has 1,800 points. | Sustained GPU cost, possible interference with unrelated GSAP triggers, and frame drops on mid-range hardware. | Scope GSAP cleanup, clamp DPR, disable antialiasing, pause/demand-render when hidden or reduced-motion, precompute vectors, reduce particles, and adapt DPR on sustained slow frames. | High |
| `src/components/Loader.tsx` | Current dirty implementation combines multiple intervals, a RAF progress loop, a canvas animation with O(n²) connection checks, full-screen blur/glow effects, and another pointer hook. The progress RAF's exit timeout is not retained for effect cleanup. | Heavy first paint and duplicate input/RAF work before the landing page is usable. | Replace with a brief accessible, transform/opacity-only loader and one owned timeout. | High |
| `src/components/HeroCanvas.tsx` | Uses R3F with antialiasing and a continuous frame loop; assembly drives React state from GSAP `onUpdate`, creates nested timers without cleanup, and retains device-orientation listeners. Random rotation values are generated per mount. | If mounted, assembly can cause many React commits and GPU work; hidden tabs/sections still animate. | Use one GSAP timeline over mesh refs, a shared geometry/material/edge draw call, deterministic node metadata, visibility-aware `frameloop`, adaptive DPR, and static fallback. | High |
| `src/components/CockpitHero.tsx` | Has an always-running RAF recreated whenever scroll percentage changes; a scroll listener calls React state updates for every scroll event; background uses 130 stars plus dense SVG building windows and several backdrop blurs/glows. | Main-thread churn and high compositing cost if it is reintroduced. | Split static/memoized layers, reveal at chapter boundaries only, use observer/RAF-throttled input transforms, remove blur-heavy cards, and honor reduced motion. | High |
| `src/components/StorySection.tsx` | Uses an observer correctly, but derives active scroll state for visual swapping, recreates many inline style objects, and has a timeout-led visual crossfade. Its content describes an older four-step story. | Moderate rendering churn and an inconsistent product narrative. | Convert to typed `STORY_STEPS`, use one reveal-once observer, memoized cards, CSS classes/variables, and the requested six-step narrative. | Medium |
| `src/components/ProblemSection.tsx`, `FeatureTrio.tsx`, `HowItWorks.tsx` | Each creates a component-local observer; some transitions animate `width` or use `transition: all`. | Small individually, but inconsistent movement and layout work accumulate on the marketing page. | Migrate new/edited reveal work to the shared hook and replace continuous layout transitions with transform/opacity. | Medium |
| `src/index.css`, `tailwind.config.js` | Defines duplicated legacy duration/easing scales, `transition-all` utility use, and infinite shimmer/pulse effects. | Inconsistent motion timing and unnecessary paint/compositing. | Add central tokens/motion CSS, remove `transition: all` from shared components, and keep only restrained transform/opacity effects. | Medium |
| `src/pages/SceneBuilder.tsx`, `AnalyticsDashboard.tsx`, `PresentationMode.tsx`, `Templates.tsx` | Heavy route modules and R3F dependencies are eagerly imported from `App.tsx`. | Marketing/auth routes pay for workspace and 3D code earlier than needed. | Lazy-load heavyweight route modules behind a lightweight Suspense fallback. | Medium |

## Observed lifecycle and accessibility gaps

- `Loader` cleans up its intervals and canvas RAF, but the completion timeout created inside the progress RAF is not stored for cleanup.
- `HeroCanvas` cleans up its pointer listeners, but its assembly `setTimeout` calls and GSAP tweens are not scoped/killed on unmount.
- `SchematicEngine` kills all registered ScrollTriggers on unmount, not only the trigger it owns.
- `useSpatialPointer`, `CockpitHero`, and the active `EngineHUD` keep their animation work running without checking `document.visibilityState`, viewport visibility, or reduced-motion preference.
- The global CSS media query shortens CSS animations, but JavaScript, GSAP, R3F, and canvas loops do not consistently honor it.
- Existing `EngineHUD` uses several `any` prop annotations; the new motion utilities and edited components will avoid introducing further `any`.

## Rendering and allocation notes

- `SchematicEngine` has several existing unused/duplicated scene helpers alongside the live scene helpers. The active `CameraController` calls `Curve.getPoint(...).clone()` twice on every frame, and `WorldRingsLive` allocates/normalizes a `Vector3` per ring on every frame.
- `HeroCanvas` currently writes line endpoints into React state while GSAP is ticking; that is an avoidable render loop. Its randomized mesh rotation refs are mount-stable but not deterministic across mounts.
- `Loader` renders about 48 canvas nodes and checks all node pairs on every canvas frame. It also applies canvas shadow blur while drawing.
- `CockpitHero`'s SVG city expands every building into window-row/window-column elements during render. This is a DOM/SVG-count concern, not a claim about a measured frame rate.

## Validation baseline

No test script or test runner is declared in `frontend/package.json`; validation will therefore run the available `npm run lint` and `npm run build` commands after the refactor. Manual browser profiling remains required for final frame-time confirmation.
