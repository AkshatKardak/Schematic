export type StoryVisual = 'problem' | 'input' | 'build' | 'validate' | 'version' | 'present'

export interface StoryStep {
  id: string
  eyebrow: string
  title: string
  description: string
  visual: StoryVisual
  metric?: string
}

export const STORY_STEPS: readonly StoryStep[] = [
  {
    id: 'problem',
    eyebrow: 'Step 01 · The Problem',
    title: 'Complex systems are hard to explain, maintain, and present.',
    description: 'Static screenshots hide sequence, ownership, and the decisions that connect a real product system.',
    visual: 'problem',
    metric: 'System Fragmentation',
  },
  {
    id: 'input',
    eyebrow: 'Step 02 · Structured Input',
    title: 'Start from a concept, Markdown, a template, or a blank canvas.',
    description: 'Bring the source material your team already has. Schematic turns it into a structured starting point.',
    visual: 'input',
    metric: 'Multi-Source Parsing',
  },
  {
    id: 'build',
    eyebrow: 'Step 03 · Scene Construction',
    title: 'Construct a scene from nodes, stages, relationships, assets, and annotations.',
    description: 'Compose the system at the right level of detail, without losing the path people need to follow.',
    visual: 'build',
    metric: 'Spatial Topology Graph',
  },
  {
    id: 'validate',
    eyebrow: 'Step 04 · Validation & Health',
    title: 'Evaluate completeness with health scoring and publishing checks.',
    description: 'Catch missing context before a presentation or share link leaves the workspace.',
    visual: 'validate',
    metric: 'Real-Time Health Checks',
  },
  {
    id: 'version',
    eyebrow: 'Step 05 · Version History',
    title: 'Preserve, compare, and recover every important change.',
    description: 'Keep a reliable decision record while the system evolves, so collaborators can move with confidence.',
    visual: 'version',
    metric: 'Deterministic Timeline',
  },
  {
    id: 'present',
    eyebrow: 'Step 06 · Interactive Presentation',
    title: 'Share a polished interactive scene and observe how it is used.',
    description: 'Publish a guided experience, then use analytics to improve the story your audience receives.',
    visual: 'present',
    metric: 'Interactive Walkthrough',
  },
]
