import { useState } from 'react'
import SpatialCard from './SpatialCard'

export default function ProductSection() {
  const [activeFeature, setActiveFeature] = useState(0)

  const features = [
    {
      label: 'PARAMETRIC CURVE COMPILER',
      title: 'Scroll-Driven 3D Interpolation',
      description:
        'Camera trajectories and packet movement are calculated deterministically along Catmull-Rom splines as the visitor scrolls — yielding agency-level 3D storytelling with zero video rendering required.',
      metrics: ['100% Deterministic', 'Sub-millisecond lerp', '60 FPS Canvas'],
      color: '#4CB8C4',
    },
    {
      label: 'VECTOR NODE TOPOLOGIES',
      title: 'Preset & Custom 3D Topologies',
      description:
        'Select from 4 pre-calculated 3D topologies — Linear Pipeline, Hub & Spoke, Warehouse Spatial Grid, or Branching Logic Trees — or compile custom node graph arrays.',
      metrics: ['Linear Pipelines', 'Hub & Spoke', 'Warehouse Grid', 'Branching Logic'],
      color: '#A67C3D',
    },
    {
      label: 'MARKDOWN TO SCENE COMPILER',
      title: 'Documentation-Driven Generation',
      description:
        'Version control your 3D explainer directly alongside product docs. Schematic parses structured Markdown and YAML specs into validated 3D stage scenes automatically.',
      metrics: ['Markdown Headings', 'YAML Frontmatter', 'AST Stage Extraction'],
      color: '#6E8B5C',
    },
    {
      label: 'REAL-TIME TELEMETRY ANALYTICS',
      title: 'Stage Drop-Off & Scroll Funnels',
      description:
        'Track genuine visitor engagement signal. Measure exact view counts, average scroll-completion rates, and per-stage drop-off heatmaps to refine your product message.',
      metrics: ['Scroll Funnels', 'Heatmap Heatmaps', 'Zero Decorative Charts'],
      color: '#C9D6E3',
    },
  ]

  return (
    <section id="product" className="relative z-20 py-28 px-6 md:px-12 bg-blueprint-ink/95 border-t border-chalk-line/10 backdrop-blur-lg text-blueprint-paper">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-16">
          <p className="font-mono text-xs uppercase tracking-widest text-brass mb-3">
            PLATFORM CAPABILITIES & ARCHITECTURE
          </p>
          <h2 className="font-heading text-3xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line max-w-3xl">
            A system is not a static screenshot.
          </h2>
          <p className="font-body text-sm text-chalk-line/60 max-w-xl mt-4">
            Static screenshots fail when your product is a process. Schematic turns complex data pipelines, logistics grids, and system architectures into scroll-driven 3D explainers.
          </p>
        </div>

        {/* Features & Interactive Inspector Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Feature Selector */}
          <div className="lg:col-span-5 space-y-4">
            {features.map((feat, i) => {
              const isActive = activeFeature === i
              return (
                <button
                  key={feat.label}
                  onClick={() => setActiveFeature(i)}
                  className={`w-full text-left p-6 rounded border transition-[color,background-color,border-color,opacity,transform] duration-300 ${
                    isActive
                      ? 'border-brass bg-brass/10 shadow-lg'
                      : 'border-chalk-line/10 bg-blueprint-ink/40 hover:border-chalk-line/30'
                  }`}
                >
                  <span className="font-mono text-[10px] uppercase tracking-widest text-brass block mb-1">
                    {feat.label}
                  </span>
                  <h3 className="font-heading font-bold text-lg text-chalk-line uppercase tracking-tight">
                    {feat.title}
                  </h3>
                </button>
              )
            })}
          </div>

          {/* Right Column: Feature Deep Dive Card with Spatial 3D Tilt */}
          <div className="lg:col-span-7">
            <SpatialCard className="rounded border border-chalk-line/20 bg-blueprint-ink/80 p-8 md:p-10 shadow-2xl relative overflow-hidden">
              <div className="flex items-center justify-between mb-6">
                <span className="font-mono text-xs uppercase tracking-widest text-brass">
                  {features[activeFeature].label}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40 rounded border border-chalk-line/15 px-2 py-1">
                  SYS ENGINE FEATURE
                </span>
              </div>

              <h3 className="font-heading text-2xl md:text-3xl font-bold uppercase tracking-tight text-chalk-line mb-4">
                {features[activeFeature].title}
              </h3>

              <p className="font-body text-sm text-chalk-line/70 leading-relaxed mb-8">
                {features[activeFeature].description}
              </p>

              {/* Metrics Pills */}
              <div className="flex flex-wrap gap-3 border-t border-chalk-line/10 pt-6">
                {features[activeFeature].metrics.map((m) => (
                  <div
                    key={m}
                    className="flex items-center gap-2 rounded bg-blueprint-ink px-4 py-2 border border-chalk-line/15 font-mono text-xs text-brass"
                  >
                    <span className="w-2 h-2 rounded-full bg-brass inline-block" />
                    <span>{m}</span>
                  </div>
                ))}
              </div>
            </SpatialCard>
          </div>
        </div>
      </div>
    </section>
  )
}
