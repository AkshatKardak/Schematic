/**
 * introConfig.ts — Intro Story Narrative Configuration & Scenes
 * ───────────────────────────────────────────────────────────────
 * Defines the 6 chapters that explain Schematic's value proposition:
 * 1. INPUT: Natural language product requirement enters
 * 2. PARSE: AST interpretation identifies actors, services, databases & queues
 * 3. MAP: Living 3D/2D System Graph forms with semantic nodes & conduits
 * 4. SIMULATE: Real scenario runs, notification outage strikes, SPOF isolated
 * 5. HEAL: Explainable self-healing inserts retry queue, health score rebounds
 * 6. EXPLORE: Multi-perspective views unlock full product workspace
 */

export interface IntroChapter {
  id: 'input' | 'parse' | 'map' | 'simulate' | 'heal' | 'explore'
  stepNumber: string
  eyebrow: string
  title: string
  description: string
  technicalMetric: string
  statusLabel: string
  stageAction: string
}

export const INTRO_CHAPTERS: readonly IntroChapter[] = [
  {
    id: 'input',
    stepNumber: '01',
    eyebrow: '01 / INPUT',
    title: 'Start with the raw product idea.',
    description:
      'Bring requirements, architecture docs, or natural language prompts. Schematic begins by ingesting your team’s unstructured thinking without requiring manual diagram drafting.',
    technicalMetric: 'NATURAL LANGUAGE INGESTION',
    statusLabel: 'PARSING INTENT',
    stageAction: 'Slide in requirement prompt card',
  },
  {
    id: 'parse',
    stepNumber: '02',
    eyebrow: '02 / INTERPRET',
    title: 'Find the structure inside the noise.',
    description:
      'Schematic extracts actors, API boundaries, services, databases, and dependencies. Important terms transform into typed entities with clear provenance and confidence scoring.',
    technicalMetric: 'AST ENTITY EXTRACTION (94% CONFIDENCE)',
    statusLabel: 'MAPPING SYSTEM BOUNDARIES',
    stageAction: 'Highlight keywords & generate nodes',
  },
  {
    id: 'map',
    stepNumber: '03',
    eyebrow: '03 / LIVING GRAPH',
    title: 'Make every relationship visible.',
    description:
      'Watch your system assemble into a living, connected graph. Semantic edges define data flows, synchronous dependencies, and asynchronous event channels along deterministic splines.',
    technicalMetric: 'SEMANTIC TOPOLOGY MESH',
    statusLabel: 'GRAPH ASSEMBLED · ALL EDGES TYPED',
    stageAction: 'Draw glowing conduits & flow packets',
  },
  {
    id: 'simulate',
    stepNumber: '04',
    eyebrow: '04 / RESILIENCE RADAR',
    title: 'Simulate workflows and detect single points of failure.',
    description:
      'Subject the living graph to real conditions. When a third-party notification service fails, Schematic isolates the affected critical path and triggers an immediate health drop.',
    technicalMetric: 'SPOF DETECTED · HEALTH DROPS TO 64%',
    statusLabel: 'ALERT: NOTIFICATION SPOF DETECTED',
    stageAction: 'Simulate low-stock flow & trigger failure',
  },
  {
    id: 'heal',
    stepNumber: '05',
    eyebrow: '05 / EXPLAINABLE RECOVERY',
    title: 'Explain the risk and self-heal the architecture.',
    description:
      'Schematic provides explainable recommendations backed by source references. Inserting an asynchronous dead-letter retry queue decouples the service and restores graph health.',
    technicalMetric: 'HEALTH RESTORED TO 96% (GOOD)',
    statusLabel: 'ASYNC DEAD-LETTER QUEUE APPLIED',
    stageAction: 'Insert retry queue node & restore packet flow',
  },
  {
    id: 'explore',
    stepNumber: '06',
    eyebrow: '06 / MULTI-PERSPECTIVE',
    title: 'Inspect, test, and explore from every angle.',
    description:
      'Switch between Architecture, Security, Reliability, and Data Flow views. Trace requirements to code and export verified blueprints your team can build from.',
    technicalMetric: '9 VIEW PROJECTIONS READY',
    statusLabel: 'WORKSPACE READY TO EXPLORE',
    stageAction: 'Unlock multi-perspective controls',
  },
]
