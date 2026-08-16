import { useEffect, useRef, useState } from 'react'

const FEATURES = [
  {
    num: 'FEATURE 01',
    title: 'Describe in Plain Language',
    body: 'No diagram tools. No syntax. Write your system as plain-language stages and let the engine do the rest.',
  },
  {
    num: 'FEATURE 02',
    title: 'Dynamic 3D Topology',
    body: "Don't get lost in 2D boxes. Schematic generates an immersive 3D node graph — exactly what your system needs, nothing more.",
  },
  {
    num: 'FEATURE 03',
    title: 'Publish & Share Instantly',
    body: 'One link. One iframe. Your audience navigates the system themselves — scroll, click, explore.',
  },
]

export default function FeatureTrio() {
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const [visible, setVisible] = useState<boolean[]>([false, false, false])

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const i = Number((e.target as HTMLElement).dataset.fi)
          if (e.isIntersecting) setVisible((v) => { const n = [...v]; n[i] = true; return n })
        })
      },
      { threshold: 0.2 }
    )
    refs.current.forEach((el) => el && obs.observe(el))
    return () => obs.disconnect()
  }, [])

  return (
    <section className="bg-blueprint-ink border-t border-chalk-line/10 py-24 md:py-36 px-6 md:px-16 lg:px-32">
      <p className="section-label mb-10">Features</p>
      <h2 className="font-display font-bold uppercase text-blueprint-paper mb-20"
        style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', lineHeight: 1.1, letterSpacing: '-0.01em' }}
      >Ready for action.</h2>
      <div className="flex flex-col divide-y divide-chalk-line/10">
        {FEATURES.map(({ num, title, body }, i) => (
          <div
            key={num}
            ref={(el) => { refs.current[i] = el }}
            data-fi={i}
            style={{
              opacity:    visible[i] ? 1 : 0,
              transform:  visible[i] ? 'translateX(0)' : 'translateX(-32px)',
              transition: `opacity 700ms ${i * 120}ms cubic-bezier(0.16,1,0.3,1), transform 700ms ${i * 120}ms cubic-bezier(0.16,1,0.3,1)`,
            }}
            className="group flex flex-col md:flex-row md:items-start gap-6 md:gap-16 py-10 cursor-default"
          >
            <p className="font-mono text-xs text-chalk-line/30 uppercase tracking-widest flex-shrink-0 md:w-28 pt-1">{num}</p>
            <div className="flex-1">
              <h3 className="font-display font-bold text-blueprint-paper uppercase mb-3 group-hover:text-brass transition-colors duration-300"
                style={{ fontSize: 'clamp(1.25rem, 2.5vw, 1.75rem)', letterSpacing: '-0.01em' }}
              >{title}</h3>
              <p className="body-dark max-w-lg">{body}</p>
            </div>
            <div className="hidden md:flex items-center self-center text-chalk-line/20 group-hover:text-brass transition-[color,background-color,border-color,opacity,transform] duration-300 group-hover:translate-x-1">
              <span className="font-mono text-sm">→</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
