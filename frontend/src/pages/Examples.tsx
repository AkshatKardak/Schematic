import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const EXAMPLES = [
  {
    id: 'data-pipeline',
    label: '01',
    industry: 'Data Engineering',
    name: 'ETL Data Pipeline',
    description:
      'Raw events arrive from a Kafka topic, pass through a transform layer, land in a warehouse, and surface in a BI dashboard. Four stages, one scroll.',
    template: 'Linear Pipeline',
    stages: ['Ingest', 'Transform', 'Load', 'Visualise'],
    color: '#4CB8C4',
  },
  {
    id: 'order-fulfillment',
    label: '02',
    industry: 'E-Commerce',
    name: 'Order Fulfillment Flow',
    description:
      'From checkout click to doorstep: order capture, warehouse pick, packing, dispatch, last-mile. Scroll shows the parcel moving in real time.',
    template: 'Linear Pipeline',
    stages: ['Order placed', 'Picking', 'Packing', 'Dispatch', 'Delivered'],
    color: '#B08D57',
  },
  {
    id: 'iot-gateway',
    label: '03',
    industry: 'IoT / Hardware',
    name: 'IoT Device Gateway',
    description:
      'An ESP32 fleet reports sensor readings to a central MQTT broker, which fans out to dashboards, alerting systems, and a time-series database.',
    template: 'Hub & Spoke',
    stages: ['ESP32 nodes', 'MQTT Broker', 'Dashboard', 'Alerts', 'TSDB'],
    color: '#6E8B5C',
  },
  {
    id: 'approval-pipeline',
    label: '04',
    industry: 'Enterprise SaaS',
    name: 'Document Approval Pipeline',
    description:
      'A submitted document routes to legal or finance depending on value threshold. Each branch has its own review step before final sign-off.',
    template: 'Branching Flow',
    stages: ['Submit', 'Route', 'Legal review', 'Finance review', 'Sign-off'],
    color: '#C9D6E3',
  },
  {
    id: 'warehouse-pick',
    label: '05',
    industry: 'Logistics',
    name: 'Warehouse Pick-Path',
    description:
      'A picker navigates zones A → B → C → dispatch bay. The grid template places each zone on a literal floor plan so investors see the physical flow.',
    template: 'Warehouse Grid',
    stages: ['Zone A', 'Zone B', 'Zone C', 'QC', 'Dispatch'],
    color: '#B08D57',
  },
  {
    id: 'ml-inference',
    label: '06',
    industry: 'AI / ML',
    name: 'ML Inference Pipeline',
    description:
      'A request hits a load balancer, gets preprocessed, passes through the model server, and returns a scored response — all animated stage by stage.',
    template: 'Linear Pipeline',
    stages: ['Request', 'Preprocess', 'Model', 'Postprocess', 'Response'],
    color: '#4CB8C4',
  },
]

export default function Examples() {
  const [expanded, setExpanded] = useState<string | null>(null)
  const headerRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    if (headerRef.current) {
      gsap.fromTo(headerRef.current,
        { opacity: 0, y: 32 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out',
          scrollTrigger: { trigger: headerRef.current, start: 'top 85%' } })
    }
    cardRefs.current.forEach((el, i) => {
      if (!el) return
      gsap.fromTo(el,
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out', delay: (i % 3) * 0.1,
          scrollTrigger: { trigger: el, start: 'top 90%' } }
      )
    })
    return () => { ScrollTrigger.getAll().forEach(t => t.kill()) }
  }, [])

  return (
    <main className="min-h-screen bg-blueprint-ink">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-chalk-line/10 bg-blueprint-ink/90 backdrop-blur-sm">
        <Link to="/" className="font-display font-bold text-brass text-xl tracking-widest uppercase">SCHEMATIC</Link>
        <div className="flex items-center gap-8">
          <Link to="/templates" className="font-mono text-xs text-chalk-line/60 uppercase tracking-widest hover:text-chalk-line transition-colors">Templates</Link>
          <Link to="/examples" className="font-mono text-xs text-brass uppercase tracking-widest">Examples</Link>
          <Link to="/pricing" className="font-mono text-xs text-chalk-line/60 uppercase tracking-widest hover:text-chalk-line transition-colors">Pricing</Link>
          <Link to="/login" className="btn-ghost !py-2 !px-4 !text-xs">Login</Link>
          <Link to="/register" className="btn-brass !py-2 !px-4 !text-xs">Get started</Link>
        </div>
      </nav>

      <div className="pt-28 pb-24 px-6 md:px-12 max-w-7xl mx-auto">
        {/* Header */}
        <div ref={headerRef} className="mb-20 opacity-0">
          <p className="section-label mb-4">Real-World Examples</p>
          <h1 className="heading-display mb-6 max-w-3xl">
            What does your product flow look like when someone scrolls through it?
          </h1>
          <p className="body-dark max-w-xl">
            These are representative flows built with Schematic templates.
            Click any card to see the stage breakdown.
          </p>
        </div>

        {/* Examples grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {EXAMPLES.map((ex, i) => (
            <div
              key={ex.id}
              ref={el => { cardRefs.current[i] = el }}
              className="card-dark overflow-hidden opacity-0 cursor-pointer"
              onClick={() => setExpanded(expanded === ex.id ? null : ex.id)}
            >
              {/* Colour bar */}
              <div className="h-1" style={{ backgroundColor: ex.color }} />

              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="label-mono">{ex.label} — {ex.industry}</span>
                  <span className="tag">{ex.template}</span>
                </div>

                <h2 className="font-display font-bold text-blueprint-paper text-lg uppercase tracking-tight mb-3">
                  {ex.name}
                </h2>
                <p className="body-dark text-sm mb-4">{ex.description}</p>

                {/* Stage pills — visible when expanded */}
                <div
                  className="overflow-hidden transition-all duration-500"
                  style={{ maxHeight: expanded === ex.id ? '120px' : '0px' }}
                >
                  <div className="pt-2 pb-1 border-t border-chalk-line/10 mt-2">
                    <p className="label-mono mb-3">Stage sequence</p>
                    <div className="flex flex-wrap gap-2">
                      {ex.stages.map((s, si) => (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm border font-mono text-xs"
                          style={{ borderColor: `${ex.color}55`, color: ex.color }}
                        >
                          <span className="opacity-40">{String(si + 1).padStart(2, '0')}</span>
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <button className="font-mono text-xs text-chalk-line/50 hover:text-chalk-line transition-colors">
                    {expanded === ex.id ? '↑ Collapse' : '↓ See stages'}
                  </button>
                  <Link
                    to="/register"
                    className="font-mono text-xs text-brass hover:text-polished-brass transition-colors"
                    onClick={e => e.stopPropagation()}
                  >
                    Build this →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-24 border border-chalk-line/20 rounded-sm p-12 flex flex-col md:flex-row items-center justify-between gap-8">
          <div>
            <p className="label-mono mb-3">Your product has a flow too</p>
            <h2 className="heading-section max-w-md">
              Describe it in plain text.<br />We animate it.
            </h2>
          </div>
          <Link to="/register" className="btn-brass px-10 py-4 whitespace-nowrap">
            Start for free →
          </Link>
        </div>
      </div>
    </main>
  )
}
