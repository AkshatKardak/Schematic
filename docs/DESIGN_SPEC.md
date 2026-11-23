# Schematic — Complete Frontend UX Redesign Specification

> **Tagline:** Turn technical systems into immersive interactive stories.

---

## Design Philosophy (Inspired by Sazabi's Approach — Not Copied)

The Sazabi reference site was studied for its design **philosophy only**:

| Principle | How Schematic Applies It |
|---|---|
| Scroll storytelling | Each scroll increment reveals exactly one concept — never two |
| Cinematic pacing | Slow, intentional motion. No bouncy springs. Camera moves like a documentary |
| Section transitions | Each section fades or slides in with a 600–900ms ease-out — no cuts |
| Immersive environment | The visitor feels they are *inside* a technical system, not reading a brochure |
| Minimal UI | No decorative chrome. Every element earns its place |
| One idea per section | Cognitive load never exceeds one new concept per viewport |
| Interaction rhythm | Hover → subtle response. Scroll → environmental shift. Click → committed action |
| Whitespace as breathing room | Dense sections are wrong. Space is a design element |
| The product IS the demo | The website itself is the first Schematic explainer |

---

## Design Tokens

```
Blueprint Ink    #0E2238   (primary background)
Blueprint Paper  #F4F2EC   (light surfaces, contrast sections)
Chalk Line       #C9D6E3   (secondary text, wireframe edges)
Graphite Text    #1A2530   (body text on light backgrounds)
Brass Accent     #A67C3D   (primary accent, CTAs, highlights)
Signal Cyan      #4CB8C4   (system events, connection flashes, data packets)
```

**Rules:**
- No gradients
- No glassmorphism
- No neon
- No purple AI aesthetic
- Everything feels engineered, precise, industrial

---

## Typography

- **Display / Headings:** Space Grotesk Bold/700 — large, uppercase, tight tracking
- **Body:** Space Grotesk Regular/400 — minimal copy, never more than 2–3 sentences per section
- **Mono / Labels:** JetBrains Mono — system labels, coordinates, metadata, counters
- **Inter** — utility text, form inputs, navigation items

**Loading:** Google Fonts via `<link>` in `index.html`. Already configured.

---

## Animation Principles

| Property | Value |
|---|---|
| Library | GSAP + React Three Fiber (R3F) |
| Easing | `power2.out`, `expo.out` — never `elastic`, never `bounce` |
| Duration range | 400ms (micro) → 1200ms (scene transitions) |
| Scroll driver | GSAP ScrollTrigger with `scrub: 1.5` for smooth following |
| Idle animations | Extremely slow (0.04–0.08 rad/s rotation) |
| `prefers-reduced-motion` | All scroll/assembly animations disabled; render final state immediately |
| Mobile | Simplified static versions — no full scroll-driven 3D on viewport < 768px |

---

## File / Folder Structure

```
frontend/src/
├── components/
│   ├── Nav.tsx
│   ├── HeroCanvas.tsx             (3D blueprint hero scene)
│   ├── SchematicEngine.tsx        (Interactive 3D Three.js engine)
│   ├── FlowPacket.tsx
│   ├── Spinner.tsx
│   ├── StatusBadge.tsx
│   ├── TemplatePreview.tsx
│   ├── TemplatesSection.tsx
│   ├── ProblemSection.tsx         (Section 3)
│   ├── HowItWorks.tsx             (Section 4)
│   ├── TemplateGallery.tsx        (Section 5)
│   ├── SceneBuilderPreview.tsx    (Section 6)
│   ├── PresentationModePreview.tsx (Section 7)
│   ├── AnalyticsPreview.tsx       (Section 8)
│   ├── PricingSection.tsx         (Section 9)
│   ├── Footer.tsx                 (Section 10)
│   ├── AICopilotDrawer.tsx        (3D copilot & ML radar)
│   ├── ChaosControlDeck.tsx       (Simulation lab controls)
│   ├── CommandPalette.tsx         (Ctrl+K launcher)
│   ├── ToastContainer.tsx         (Toast notifications)
│   └── editor/
│       └── Hierarchy.tsx          (Scene node tree hierarchy)
├── pages/
│   ├── Landing.tsx                (Homepage & 3D vector explainer)
│   ├── Login.tsx
│   ├── Register.tsx               (Multi-step onboarding)
│   ├── Dashboard.tsx              (Project manager workspace)
│   ├── Templates.tsx              (8 Parametric topologies browser)
│   ├── SceneBuilder.tsx           (Integrated 3D CAD studio)
│   ├── SimulationLabPage.tsx      (Chaos & resilience lab)
│   ├── VersionTimelinePage.tsx    (Time-travel snapshots)
│   ├── AnalyticsDashboard.tsx     (Funnel drop-off & feedback)
│   ├── PresentationMode.tsx       (Full-screen presenter)
│   ├── Viewer.tsx                 (Public interactive 3D viewer)
│   ├── AIGenerateWorkspace.tsx    (AI pipeline generation)
│   ├── Examples.tsx
│   └── Pricing.tsx
├── stores/                        (Zustand stores: authStore, sceneStore)
├── lib/                           (API client, sound engine, types)
└── styles/                        (Blueprint design tokens & animations)
```

---

# SECTION-BY-SECTION SPECIFICATION

---

## Section 1 — Navigation

### Purpose
Silent wayfinding. Never compete with the canvas.

### Layout
```
[SCHEMATIC logo]  .........  [Product] [Templates] [Examples] [Pricing] [Docs]  [Get Started →]
```
- Fixed top, full width
- `bg-blueprint-ink/80 backdrop-blur-sm` on scroll; fully transparent at top of page
- Height: 56px
- Border bottom: 1px `chalk-line` at 20% opacity — appears only on scroll

### Component Hierarchy
```
<Nav>
  <Logo />              // "SCH" in brass + "EMATIC" in chalk
  <NavLinks>            // Product, Templates, Examples, Pricing, Docs
  <CTAButton />         // "Get Started" — brass bg, ink text, rounded-sm
```

### Motion
- On page load: Nav fades in over 600ms (opacity 0→1), `delay: 1200ms` so hero canvas loads first
- On scroll past 20px: border-bottom fades in over 300ms
- Active link: thin brass underline slides in from left

### Hover States
- Nav links: `text-chalk-line` → `text-blueprint-paper`, transition 200ms
- CTA: subtle brightness lift (+5%)

### Accessibility
- `role="navigation"`, `aria-label="Main navigation"`
- Keyboard navigable with visible focus rings (brass outline, 2px offset)
- Mobile: hamburger → slide-down drawer with same links

### Responsive
- Desktop (>1024px): horizontal row as shown
- Tablet (768–1024px): hide middle links, show logo + CTA + hamburger
- Mobile (<768px): full hamburger menu; drawer slides from right

---

## Section 2 — Hero

### Purpose
The visitor enters the product. The canvas IS the hero. Not a decoration around it.

### Layout
```
┌────────────────────────────────────────────────┐
│  [R3F CANVAS — full 100vw × 100vh background]  │
│                                                  │
│          YOUR PRODUCT                           │
│          IS A SYSTEM.                           │
│          SHOW PEOPLE                            │
│          HOW IT WORKS.                          │
│                                                  │
│          [Start Building →]                     │
│                                                  │
│               ↓  scroll to assemble             │
└────────────────────────────────────────────────┘
```

### Canvas Scene (HeroCanvas.tsx — already implemented)
- **Initial state:** 8–10 wireframe icosahedron nodes scattered in 3D space, varied z-depth (−3 to +2.5)
- **On first scroll:** nodes converge to pipeline formation; brass edges draw in staggered (~180ms apart); final edge flashes signal-cyan for 220ms then settles brass
- **After assembly:** slow idle Y-axis rotation (0.06 rad/s)
- **Camera:** static at `z:10, fov:60` — the scene moves, not the camera
- **Node count:** 10 max — performance cap
- **DPR:** capped at 1.5

### Text Layer
- `z-10`, `pointer-events-none` for H1/tagline, `pointer-events-auto` for CTA button only
- H1: Space Grotesk 700, 5xl–7xl, uppercase, tight tracking, white
- Subtext: JetBrains Mono, xs, uppercase, letter-spacing 0.25em, signal-cyan — "Product Explainer Engine"
- CTA: single brass button "Start Building →"

### Motion
- H1 words stagger-fade in on page load: each word opacity 0→1, translateY 20px→0, stagger 120ms
- CTA fades in last, delay 800ms from first word
- "Scroll to assemble" hint: animate-pulse, disappears when assembly fires

### Vignette
- `radial-gradient` overlay: transparent center → `rgba(14,34,56,0.55)` edges — text stays legible

### Scroll Behavior
- First `wheel/scroll/touchmove` event with `scrollY > 10` triggers assembly
- One-time event, listener removed after firing

### Accessibility
- `prefers-reduced-motion`: skip assembly animation, render connected state immediately
- H1 is actual `<h1>` — not image/canvas text
- Canvas has `aria-hidden="true"`

### Responsive
- Desktop/Tablet: full scene as described
- Mobile (<768px): simplified static connected graph (no scroll-driven assembly); canvas still full-bleed but uses 6 nodes instead of 10

---

## Section 3 — The Problem

### Purpose
Camera conceptually moves closer to one broken subsystem. One sentence per failure mode. No cards.

### Layout
```
┌────────────────────────────────────────────────┐
│  [CONTEXT label — mono cyan]                   │
│                                                  │
│  Technical systems                              │
│  deserve better than slides.                   │
│                                                  │
│  ── Why screenshots fail ──────────────────    │
│  A static image cannot show sequence,          │
│  causality, or scale.                          │
│                                                  │
│  ── Why slides fail ────────────────────────   │
│  Bullet points cannot convey interdependence.  │
│                                                  │
│  ── Why diagrams fail ──────────────────────   │
│  2D boxes cannot communicate depth or flow.   │
│                                                  │
│  ── What systems deserve ───────────────────   │
│  Interactive. Navigable. Spatial. Honest.      │
└────────────────────────────────────────────────┘
```

### Background
- Blueprint Paper (`#F4F2EC`) — contrast break from dark hero
- Text: Graphite (`#1A2530`)

### Motion
- Each failure block `ScrollTrigger` fade-in: opacity 0→1, translateX −30px→0, `start: "top 80%"`, stagger 200ms between rows
- The brass rule (`──`) draws from left to right as section enters viewport (GSAP `scaleX` 0→1)

### Scroll Behavior
- `pin: false` — normal scroll
- Each text block enters independently as user scrolls through

### Hover States
- None — this is a reading section

### Responsive
- Single column on all breakpoints
- Padding adjusts: 8rem desktop → 4rem mobile

---

## Section 4 — How It Works

### Purpose
One continuous animated sequence. Four stages physically transform into each other.

### Layout
```
┌────────────────────────────────────────────────┐
│  01  DESCRIBE                                   │
│  ─────────────────────────────────────────     │
│  Write your system as plain language stages.   │
│                                                  │
│       ↓  (transition)
│
│  02  GENERATE                                   │
│  The engine maps stages onto a 3D topology.    │
│                                                  │
│       ↓
│
│  03  PREVIEW                                    │
│  Navigate your explainer before publishing.    │
│                                                  │
│       ↓
│
│  04  PUBLISH                                    │
│  Share a link. Embed an iframe.                │
└────────────────────────────────────────────────┘
```

### Motion
- Section is `position: sticky` pinned for `400vh` of scroll
- Stage indicator (01→02→03→04) advances based on `scrollProgress` from ScrollTrigger
- At each stage transition, previous stage number fades to brass ("completed") while new stage fades in
- A thin vertical brass line grows downward connecting stages as user scrolls
- Background stays Blueprint Ink; text is chalk

### Component Hierarchy
```
<HowItWorks>
  <StickyContainer>          // min-height: 400vh
    <StickyPanel>            // position: sticky, top: 0
      <StageCounter />       // 01 / 02 / 03 / 04
      <StageLabel />         // DESCRIBE / GENERATE / PREVIEW / PUBLISH
      <StageBody />          // 1–2 sentence description
      <VerticalConnector />  // brass line animates downward
```

### Accessibility
- Full text content always in DOM (not animated in/out of DOM — only opacity/transform)
- `aria-live="polite"` on stage label for screen reader updates

### Responsive
- Mobile: disable sticky pin; render as simple vertical stacked list with entrance animations

---

## Section 5 — Template Gallery

### Purpose
Camera teleports between different technical worlds. Each world is animated.

### Templates
1. Cloud Architecture
2. Manufacturing
3. Warehouse
4. Energy Grid
5. Healthcare
6. Cybersecurity
7. Robotics
8. API Pipeline

### Layout
```
┌─────────────────────────────────────────────────────────┐
│  [Template name — large display]                        │
│  [Industry tag — mono]                                  │
│                                                           │
│  [← prev]  [Full R3F canvas preview]  [next →]         │
│                                                           │
│  [Dot nav: ● ○ ○ ○ ○ ○ ○ ○]                            │
└─────────────────────────────────────────────────────────┘
```

### Canvas Preview
- Each template has its own minimal R3F scene (100–200 lines max per scene)
- Scenes use the Schematic color palette only
- Each scene auto-rotates slowly; on hover, rotation speeds up slightly
- `Suspense` with `<Spinner />` fallback while scene loads

### Motion
- Template switch: current scene fades out (opacity 1→0, scale 1→0.95) over 300ms; new scene fades in (0→1, 0.95→1) — a camera-cut feel, not a carousel slide
- Template name: translateY −10px→0, opacity 0→1, 400ms
- Keyboard: left/right arrows cycle templates

### Scroll Behavior
- Section is NOT pinned — normal scroll
- ScrollTrigger: when section enters viewport, first template auto-activates

### Accessibility
- `role="tablist"` on dot nav; each dot is `role="tab"`
- Arrow key navigation between templates
- Each canvas has descriptive `aria-label`

### Responsive
- Desktop: full canvas + side arrows
- Tablet: canvas + dot nav only (hide side arrows)
- Mobile: simplified flat card per template (no 3D canvas) with title + tag + "View →" link

---

## Section 6 — Scene Builder Preview

### Purpose
Show the actual product UI. Large viewport. Feels like professional engineering software.

### Layout
```
┌────────────────────────────────────────────────────────────────┐
│  TOOLBAR: [Select] [Add Node] [Connect] [Camera] [Play] [Save] │
├──────────┬─────────────────────────────────────┬───────────────┤
│          │                                     │  PROPERTIES   │
│HIERARCHY │         3D VIEWPORT                 │  ─────────    │
│          │    [live Three.js scene]            │  Name         │
│ ▸ Scene  │                                     │  Position XYZ │
│   ▸ Node │                                     │  Rotation     │
│   ▸ Edge │                                     │  Material     │
│   ▸ ...  │                                     │  Connections  │
│          │                                     │               │
│ASSETS    │                                     │               │
├──────────┴─────────────────────────────────────┴───────────────┤
│  TIMELINE: [◄◄] [▶] [■]  ──●────────────────  00:04 / 00:12   │
└────────────────────────────────────────────────────────────────┘
```

### This section is a STATIC PREVIEW on the landing page
- Rendered as a pixel-perfect mockup using HTML/CSS/Three.js
- Does NOT need to be functional here — just look real
- The real editor is at `/scene-editor`

### Motion
- On scroll into view: the editor chrome fades in first (200ms)
- Then the 3D viewport scene fades in (400ms delay) with a node assembling in real-time
- A fake cursor moves to a node, selects it, Properties panel updates
- Timeline scrubber moves slowly left to right on a 4s loop

### Copy
- Above section: "Built for engineers. Not marketers."
- Below: single link "Open the Editor →"

### Responsive
- Desktop: full 4-panel layout as shown
- Tablet: hide Hierarchy panel; show Viewport + Properties + Timeline
- Mobile: full-width screenshot of editor (static image fallback) + link to open editor

---

## Section 7 — Presentation Mode Preview

### Purpose
Show what the generated presentation looks like from the viewer's perspective.

### Layout
```
┌────────────────────────────────────────────────┐
│  [Fullscreen dark overlay simulation]           │
│                                                  │
│  [Camera moves through a pipeline in R3F]       │
│                                                  │
│  [Text caption appears stage by stage]          │
│  "Stage 2 — Data Validation"                   │
│                                                  │
│  [Progress: ────●────────── 2/6 stages]        │
└────────────────────────────────────────────────┘
```

### Motion
- Section enters: fade to near-black (Blueprint Ink with vignette)
- Camera path: pre-defined GSAP-driven camera movement through a sample pipeline
- Stage labels fade in one word at a time (JetBrains Mono)
- Progress bar advances with camera movement
- On scroll out: scene fades back to page background

### Copy
- "Your audience navigates the system. Not your slides."

### Responsive
- Desktop/Tablet: full animated scene
- Mobile: autoplay short video loop (fallback) or static screenshot

---

## Section 8 — Analytics Preview

### Purpose
Show engagement intelligence. Where viewers stopped. What they revisited.

### Layout
```
┌──────────────────────────────────────────────────┐
│  REPLAY VIEWER SESSIONS                          │
│                                                    │
│  [Session heatmap — node color intensity]         │
│  Nodes with more dwell time = brighter brass      │
│                                                    │
│  ┌─────────────────────────────────────────┐     │
│  │  Completion rate    78%                 │     │
│  │  Avg time on stage  0:34               │     │
│  │  Most replayed      Stage 3             │     │
│  │  Drop-off point     Stage 5             │     │
│  └─────────────────────────────────────────┘     │
└──────────────────────────────────────────────────┘
```

### Visual Treatment
- Blueprint Paper background
- Stats in JetBrains Mono
- Heatmap: a small R3F scene where node `color.lerp` from chalk → brass based on mock engagement data
- Counter animations: numbers count up on scroll-into-view (GSAP `countTo`)

### Motion
- Stats counter: 0 → final value, 1200ms, `power2.out`
- Heatmap nodes: color-lerp animates on section enter

---

## Section 9 — Pricing

### Purpose
Minimal. Engineering blueprint style. Three tiers. No colorful cards.

### Layout
```
┌──────────────────────────────────────────────────────────────┐
│  PRICING                                                      │
│                                                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ FREE         │  │ PRO          │  │ ENTERPRISE   │       │
│  │ ──────────── │  │ ──────────── │  │ ──────────── │       │
│  │ $0           │  │ $29/mo       │  │ Custom       │       │
│  │              │  │              │  │              │       │
│  │ 3 scenes     │  │ Unlimited    │  │ SSO          │       │
│  │ 1 user       │  │ 5 members    │  │ SLA          │       │
│  │ Public share │  │ Private share│  │ On-prem      │       │
│  │              │  │              │  │              │       │
│  │ [Get Started]│  │ [Start Trial]│  │ [Contact Us] │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└──────────────────────────────────────────────────────────────┘
```

### Visual Treatment
- Background: Blueprint Ink
- Cards: `border: 1px solid chalk-line at 30% opacity`
- Pro tier: brass border (1px), no filled background — differentiated by border weight not color fill
- No shadows. No rounded-xl. `rounded-sm` only.
- Prices in Space Grotesk Bold, 3xl
- Features in JetBrains Mono, xs

### Motion
- Cards stagger-fade on scroll: left → center → right, 150ms stagger
- Hover: card border opacity 30%→80%, transition 200ms

### Accessibility
- Each pricing card has `aria-label="Free plan"` etc.
- CTA buttons clearly labeled

---

## Section 10 — Footer

### Purpose
Simple. Engineering stamp.

### Layout
```
┌──────────────────────────────────────────────────────────┐
│  SCHEMATIC                    Product    Templates        │
│  Product Explainer Engine     API        Docs             │
│                               Roadmap    GitHub           │
│  © 2026 Schematic             Status                      │
└──────────────────────────────────────────────────────────┘
```

### Visual Treatment
- `border-top: 1px solid chalk-line at 20%`
- Blueprint Ink background
- All text in chalk-line or graphite-muted
- No social icons. No newsletter form.

---

# AUTHENTICATION PAGES

---

## Login Page

### Purpose
Split layout. Left: environment. Right: form. Feels like entering a professional platform.

### Layout
```
┌──────────────────────────┬────────────────────────────┐
│                          │                             │
│  [Animated wireframe     │  SCHEMATIC                  │
│   environment — R3F]     │  ─────────────────          │
│                          │  Sign in to your workspace  │
│  Nodes slowly drift.     │                             │
│  Connections pulse.      │  Email ─────────────────    │
│  No interaction.         │  Password ───────────────   │
│                          │                             │
│                          │  [Sign In →]                │
│                          │                             │
│                          │  Forgot password?           │
│                          │  Don't have an account?     │
│                          │  [Create one →]             │
└──────────────────────────┴────────────────────────────┘
```

### Left Panel
- Full-height R3F canvas: 6 wireframe nodes drifting slowly, edges pulsing opacity
- Blueprint Ink background
- Logo watermark centered, 20% opacity

### Right Panel
- Blueprint Paper background
- Logo top-left
- Form: clean, no borders on inputs — only bottom border (1px chalk)
- Focus state: brass bottom border
- Submit button: full-width brass
- Error state: signal-cyan message text (not red — keep brand)

### Motion
- Page enter: left panel slides from left (-20px → 0), right panel from right; both 600ms `expo.out`
- Error messages: shake animation, 300ms

### Loading State
- Submit button: text changes to "Signing in…" + spinner replaces arrow

### Responsive
- Desktop: 50/50 split
- Tablet: 40/60 split
- Mobile: right panel only (full width); no 3D canvas

---

## Register / Onboarding (Multi-Step)

### Purpose
Not a form. An onboarding ritual. 3 steps.

### Step 1 — Who are you?

```
┌──────────────────────────────────────────────────┐
│  Step 1 of 3            ●○○                      │
│                                                    │
│  Tell us about yourself.                         │
│                                                    │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  │
│  │ Startup    │  │ Enterprise │  │ Agency     │  │
│  └────────────┘  └────────────┘  └────────────┘  │
│  ┌────────────┐                                   │
│  │ Student    │                                   │
│  └────────────┘                                   │
│                                                    │
│                              [Continue →]         │
└──────────────────────────────────────────────────┘
```

- Options are large touch targets (min 80px height)
- Selected: brass border (2px) + subtle brass background tint (5% opacity)
- Unselected: chalk border at 30% opacity

### Step 2 — What are you explaining?

```
Software  Manufacturing  Hardware
Energy    Healthcare     Education
```

- Multi-select (can pick multiple)
- Same visual treatment as Step 1

### Step 3 — Create your workspace

```
Workspace name: _____________________
Your name:      _____________________
Email:          _____________________
Password:       _____________________
                [Create Workspace →]
```

- Blueprint Paper background
- Each step has its own R3F mini-scene in top half of screen
  - Step 1: scattered nodes
  - Step 2: partially assembled network
  - Step 3: fully assembled, rotating
- This mirrors the hero assembly — onboarding completes the metaphor

### Motion
- Step transitions: current step slides out left; next step slides in from right; 400ms `expo.out`
- Progress dots: brass fill spreads from left as steps complete

### Validation
- Inline, below each field
- Signal-cyan text (not red)
- No toast modals — inline always

---

# APPLICATION PAGES

---

## Dashboard

### Purpose
The mission control. Overview of all projects and recent activity.

### Layout
```
┌─────────┬──────────────────────────────────────────┐
│         │  Good morning, Akshat.                   │
│  NAV    │  ─────────────────────────────────────── │
│  SIDE   │  RECENT PROJECTS              [+ New]    │
│  BAR    │                                           │
│         │  [Project card] [Project card] [...]      │
│  Home   │                                           │
│  Proj.  │  ─────────────────────────────────────── │
│  Templ. │  ACTIVITY                                │
│  Assets │  Node added to Cloud Architecture  2m    │
│  Anal.  │  API Pipeline published             1h   │
│  Docs   │  New team member joined             3h   │
│         │                                           │
│  ─────  │  ─────────────────────────────────────── │
│  Sett.  │  QUICK STATS                             │
│  Billing│  Scenes: 7  |  Viewers: 142  |  Avg: 78% │
└─────────┴──────────────────────────────────────────┘
```

### Sidebar
- Width: 220px desktop, 60px collapsed (icon-only)
- Blueprint Ink background
- Active item: brass left border (2px) + background tint
- Collapse toggle: `<` icon at bottom

### Project Cards
- 300×200px
- Blueprint Ink bg with chalk border
- Top: R3F mini-scene thumbnail (low-res, static, lazy-loaded)
- Bottom: project name (Space Grotesk Medium) + last edited (JetBrains Mono xs)
- Hover: border becomes brass, faint scale(1.01) transform

### Empty State
- Full-width panel: "No scenes yet." + "[Create your first scene →]" button
- Behind the text: faint scattered wireframe nodes (CSS/SVG, not R3F, for performance)

### Loading State
- Skeleton cards: Blueprint Ink bg + animated chalk shimmer (scaleX keyframe)

---

## Projects

### Purpose
All projects. Filter, sort, search.

### Layout
- Same sidebar
- Top bar: `[Search ─────────────]  [Filter ▾]  [Sort ▾]  [Grid | List]  [+ New Scene]`
- Grid view: same cards as dashboard
- List view: table — Name | Template | Last edited | Status | Actions

### Motion
- View toggle (grid ↔ list): items cross-fade in new layout, 300ms

---

## Templates

### Purpose
Browse and start from a template.

### Layout
```
[All] [Cloud] [Manufacturing] [Warehouse] [Energy] [Healthcare] ...  (filter chips)

[Template card] [Template card] [Template card] ...
```

### Template Card
- 340×240px
- Full-bleed R3F mini preview (lazy loaded, `Suspense`)
- On hover: overlay appears — template name + "Use Template →" button
- On click: navigate to Scene Builder with template pre-loaded

---

## Scene Builder (Editor)

### Purpose
The heart of the application. Professional engineering tool feel.

### Layout
```
┌──────────────────────────────────────────────────────────────────┐
│  TOOLBAR: [Cursor] [Node+] [Edge+] [Camera] [▶ Preview] [↑ Pub] │
├───────────────┬────────────────────────────────┬─────────────────┤
│               │                                │                 │
│  HIERARCHY    │      3D VIEWPORT               │   PROPERTIES    │
│  ─────────    │   (React Three Fiber)          │   ─────────     │
│  ▸ Scene Root │                                │   Name          │
│    ▸ Node_01  │   [Selected node highlighted   │   ─────────     │
│    ▸ Node_02  │    in brass outline]           │   Position      │
│    ▸ Edge_01  │                                │   X  Y  Z       │
│    ▸ Group_A  │                                │   Rotation      │
│               │                                │   X  Y  Z       │
│  ASSETS       │                                │   ─────────     │
│  ─────────    │                                │   Material      │
│  Nodes ▸      │                                │   Color ██      │
│  Edges ▸      │                                │   Wireframe ☑   │
│  Labels ▸     │                                │   ─────────     │
│               │                                │   Connections   │
│               │                                │   → Node_03     │
│               │                                │   → Node_07     │
├───────────────┴────────────────────────────────┴─────────────────┤
│  TIMELINE: [◄◄] [▶] [■]  |──────●──────────────|  00:04 / 00:14 │
│  Stage 1 ──── Stage 2 ──── Stage 3 ──── Stage 4                  │
└──────────────────────────────────────────────────────────────────┘
```

### Panel Details

**Toolbar**
- Tools: Cursor (V), Add Node (N), Add Edge (E), Camera (C)
- Actions: Preview (space), Publish (Shift+P), Save (Ctrl+S)
- Blueprint Ink bg, chalk-line icons, active tool: brass background

**Hierarchy Panel**
- 220px wide
- Tree view: indented, collapsible
- Selected item: brass text + left border
- Right-click context menu: Rename, Duplicate, Delete, Group

**3D Viewport**
- Full R3F canvas
- Grid overlay: subtle chalk dots, 1px, 5% opacity
- Gizmo: bottom-right — XYZ orientation cube
- Selection: brass wireframe outline around selected object
- Camera controls: orbit (left drag), pan (middle drag), zoom (scroll)
- Multi-select: shift+click

**Properties Panel**
- 260px wide
- Inputs: bottom-border only, chalk at 40%
- Focus: brass border
- Color swatch: opens a minimal inline picker
- Numeric inputs: increment/decrement on arrow keys

**Timeline**
- 48px height
- Stage blocks: rectangular, brass, labeled
- Scrubber: drag to preview animation at any point
- Keyboard: space = play/pause, left/right = step frame

### Keyboard Shortcuts
| Key | Action |
|---|---|
| V | Select tool |
| N | Add node |
| E | Add edge |
| C | Camera tool |
| Space | Play / Pause |
| Ctrl+S | Save |
| Ctrl+Z | Undo |
| Delete | Remove selected |
| F | Frame selected |
| G | Toggle grid |

### Loading State
- Editor chrome renders immediately
- Viewport shows `<Spinner />` while scene loads
- Hierarchy shows skeleton rows

### Empty State
- Viewport: "No nodes yet." centered + "[Add your first node]"
- Hierarchy: "Scene is empty"

### Responsive
- Desktop (>1280px): full 4-panel layout
- Tablet (768–1280px): collapse hierarchy to icon rail; properties in bottom drawer
- Mobile: not recommended — show prompt to open on desktop

---

## Presentation Mode (Viewer)

### Purpose
Fullscreen. Immersive. The viewer navigates the system.

### Layout
```
┌──────────────────────────────────────────────────┐
│  [Full R3F canvas — camera follows path]         │
│                                                    │
│  [Stage caption: JetBrains Mono, bottom-left]    │
│  "Stage 2 — Data Ingestion"                      │
│                                                    │
│  [Progress bar: thin brass line, bottom]         │
│  Stage 1 ── Stage 2 ── Stage 3 ── Stage 4        │
│                         ▲ (current)               │
│                                                    │
│  [← prev]                          [next →]       │
└──────────────────────────────────────────────────┘
```

### Navigation
- Arrow keys: advance/rewind stages
- Click anywhere on right half: advance; left half: rewind
- Escape: exit to editor or dashboard
- `F` key: toggle fullscreen

### Motion
- Stage advance: camera smoothly tweens to next stage position (GSAP, `power2.inOut`, 800ms)
- Stage caption: previous fades out (300ms), new fades in (300ms) after camera settles
- Progress bar segment fills as stage activates

### Accessibility
- All caption text is actual DOM text (not canvas text)
- Keyboard navigable
- `aria-live="polite"` on stage caption

---

## Analytics Dashboard

### Purpose
Replay viewer sessions. Understand engagement.

### Layout
```
[Scene selector dropdown]  [Date range]  [Export CSV]

┌──────────────────────────────────────────────────┐
│  OVERVIEW                                         │
│  Views: 284  |  Avg completion: 78%  |  Shares: 12│
├──────────────────────────────────────────────────┤
│  STAGE HEATMAP                                    │
│  [Visual pipeline — node brightness = dwell time]│
│  Stage 1 ████  Stage 2 ████████  Stage 3 ██       │
├──────────────────────────────────────────────────┤
│  SESSION TIMELINE                                 │
│  [Scrollable list of viewer sessions]            │
│  Session #1  ████████████████████░░░  4:12       │
│  Session #2  █████████░░░░░░░░░░░░░  1:47        │
└──────────────────────────────────────────────────┘
```

### Visual Treatment
- Blueprint Paper background
- Stats: JetBrains Mono, graphite text
- Heatmap bars: fill from chalk → brass based on relative dwell time
- Session rows: hover reveals "Replay" button (signal-cyan)

---

# GLOBAL INTERACTION PATTERNS (IMPLEMENTED)

## Command Palette (Ctrl+K)
- Overlay: dark Blueprint Ink bg, 80% opacity backdrop (`CommandPalette.tsx`)
- Input field: brass bottom border, live keyboard filtering
- Results: quick actions, topology templates, studio navigation, and documentation references
- Keyboard navigable (up/down arrows, Enter to select, Escape to close)

## Toasts / Notifications
- Bottom-right, Blueprint Ink bg, chalk border (`ToastContainer.tsx`)
- JetBrains Mono text, xs typography
- Success: brass left border
- Error: signal-cyan left border
- Auto-dismiss: 4 seconds

## Modals
- Centered dialogs with dark blueprint backdrop (70% opacity)
- Implemented: `ExportModal.tsx`, `PublishChecklistModal.tsx`, `PluginManagerModal.tsx`, `DraftFromDocsModal.tsx`, `ViewerFeedbackModal.tsx`
- Keyboard dismiss with Escape, click-outside handling

---

# ROADMAP — NOT YET IMPLEMENTED

> The following sections specify features and views planned for future phases that are not yet built or wired into the current production interface.

## 1. Drag and Drop Tree Reordering (Editor)
- **Status:** Roadmap (Current editor uses click-to-select hierarchy in `frontend/src/components/editor/Hierarchy.tsx`)
- Dragging node: 80% opacity, brass outline
- Valid drop target: chalk border pulses
- Invalid: no visual change (silent rejection)

## 2. Organization Workspace Settings
- **Status:** Roadmap (Current workspace settings route redirects to SceneBuilder project parameters)
- Layout:
```
[Profile]  [Workspace]  [Notifications]  [Security]  (tab row)
```
- Simple form pages
- Same input style as rest of app (bottom border only)
- Save changes button: full-width brass, bottom of form section

## 3. Workspace Members & Role Delegation
- **Status:** Roadmap
- Layout:
  - Table: Avatar | Name | Email | Role | Status | Actions
  - Role: dropdown (Admin, Editor, Viewer)
  - `[+ Invite Member]` button top-right → modal with email input
  - Pending invites shown in separate section

## 4. Billing & Subscription Management
- **Status:** Roadmap
- Layout:
  - Current plan card (blueprint ink, brass border for active tier)
  - Payment method: masked card number, update button
  - Invoice table: Date | Amount | Status | Download
  - `[Upgrade Plan]` button → pricing modal

## 5. User API Keys & Developer Tokens
- **Status:** Roadmap
- Layout:
```
[+ Generate New Key]

Key Name         Created       Last Used    Actions
────────────     ──────────    ──────────   ───────
Production       2026-01-12    2 hours ago  [Copy] [Revoke]
Staging          2026-03-04    Never        [Copy] [Revoke]
```
- Key values always masked: `sch_live_••••••••••••3a7f`
- Copy: button copies to clipboard, changes to "Copied ✓" for 2s (signal-cyan)
- Revoke: confirmation modal before action

## 6. Built-in In-App Documentation Portal
- **Status:** Roadmap
- Layout:
```
┌──────────────┬──────────────────────────────────────┐
│  DOCS NAV    │  [Page content]                       │
│  ─────────   │                                       │
│  Quick Start │  # Getting Started                    │
│  Concepts    │  [Prose + code blocks]                │
│  API Ref.    │                                       │
│  Tutorials   │                                       │
│  Changelog   │                                       │
└──────────────┴──────────────────────────────────────┘
```
- Code blocks: JetBrains Mono, Blueprint Ink bg, chalk text, brass line numbers
- Left nav: 240px, same sidebar style as app
- Search: `Ctrl+K` opens command palette

---

# PERFORMANCE GUIDELINES

| Concern | Rule |
|---|---|
| R3F scenes | Max 10–15 nodes per hero; max 6 per template preview card |
| DPR cap | `dpr={[1, 1.5]}` on all Canvases |
| Lazy loading | All non-hero R3F scenes use `React.lazy` + `Suspense` |
| Mobile 3D | If `window.innerWidth < 768`, render static SVG fallbacks for non-hero canvases |
| GSAP | Kill all ScrollTriggers on component unmount |
| Fonts | Already loaded via Google Fonts in index.html ✅ |
| Images | WebP, lazy-loaded, explicit width/height |
| Bundle | Code-split per route with `React.lazy` |

---

# ACCESSIBILITY BASELINE

- All interactive elements keyboard navigable
- Visible focus rings: 2px brass outline, 2px offset
- Color contrast: all text meets WCAG AA (4.5:1 minimum)
- `aria-label` on all icon-only buttons
- `prefers-reduced-motion`: all scroll/assembly animations disabled; render final states
- Screen reader: all canvas elements have `aria-hidden="true"` + adjacent text descriptions
- Forms: `<label>` elements always associated with inputs

---

# KNOWN LIMITATIONS

- **WebSocket Collaboration**: Real-time collaboration operates via WebSocket presence channels with room broadcasting and last-write-wins at the stage snapshot level. It does not yet employ Conflict-free Replicated Data Types (CRDTs) like Yjs or Automerge for concurrent sub-node property editing convergence.
- **Trace Replay Simulation**: System trace replay is a client-side deterministic visual simulation modeling latency, traffic surging, and node outages. It is not an active collector or ingester for live production OpenTelemetry/Jaeger traces.
- **Asset Storage & Multi-Instance Scaling**: Assets are validated via magic bytes and streamed to local persistent disk storage (`UPLOAD_DIR`). Operating Schematic across multiple load-balanced worker instances requires mounting a shared distributed file system or configuring an S3-compatible object store.

---

# IMPLEMENTATION STATUS & CODEBASE RECONCILIATION

1. ✅ `HeroCanvas.tsx` — full-bleed, 3D depth, GSAP assembly, idle rotation
2. ✅ `Landing.tsx` — single CTA nav, scroll trigger, vignette, 3D vector explainer
3. ✅ `Nav.tsx` — standalone component with dark blueprint tokens and accessible links
4. ✅ `ProblemSection.tsx` — Section 3
5. ✅ `HowItWorks.tsx` — Section 4 (sticky scroll)
6. ✅ `TemplateGallery.tsx` — Section 5 (all 8 topologies)
7. ✅ `Login.tsx` — split layout with accessible label/input bindings
8. ✅ `Register.tsx` — multi-step redesign with accessible label/input bindings
9. ✅ `SceneBuilder.tsx` — full dark blueprint CAD studio UI with real 3D mesh projection
10. ✅ Design System Tokens — 6 core semantic tokens (`tokens.css`), zero purple AI styling, zero arbitrary blurs
11. ✅ Resilient AI Pipeline — Multi-provider cascade (Gemini + Groq → Template) with structured parsers
12. ✅ Accessibility & Chaos Simulation — Deterministic simulation lab with 12 technical & a11y modes
13. ✅ Trained ML Classifier — Scikit-learn GBDT on 8 topological graph features with measured blast radius/throughput labels (92.8% precision, 96.9% recall, 94.8% F1, 97.0% deployed accuracy)
14. ✅ Grounded Conversational 3D Copilot — Grounded cascade answering from topology facts with camera highlight sync
15. ✅ Hardened Storage & Asset Security — Authenticated streaming uploads, project ownership check, magic bytes, traversal guard
16. ✅ Session-gated Collaboration & JWT Types — Strict access/refresh token differentiation, refresh rotation with jti, ownership-gated room joins

---

*Specification reconciled: 2026-10-18*
*Schematic — Turn technical systems into immersive interactive stories.*
