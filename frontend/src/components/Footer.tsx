// Footer — full redesign
// Three-zone layout: brand column, nav links, bottom bar with legal.
// Schematic grid line motif as background decoration.
const FOOTER_LINKS = [
  {
    group: 'Product',
    links: [
      { label: 'Templates',  href: '/templates' },
      { label: 'How It Works', href: '#how-it-works' },
      { label: 'Pricing',    href: '#pricing' },
      { label: 'API Docs',   href: '/docs/api' },
      { label: 'Roadmap',    href: '#' },
    ],
  },
  {
    group: 'Resources',
    links: [
      { label: 'Documentation', href: '/docs' },
      { label: 'Changelog',     href: '#' },
      { label: 'GitHub',        href: 'https://github.com/AkshatKardak/Schematic' },
      { label: 'Status',        href: '#' },
    ],
  },
  {
    group: 'Company',
    links: [
      { label: 'About',   href: '#' },
      { label: 'Blog',    href: '#' },
      { label: 'Contact', href: '#' },
      { label: 'Privacy', href: '#' },
    ],
  },
]

export default function Footer() {
  return (
    <footer
      className="bg-blueprint-ink"
      style={{ borderTop: '1px solid rgba(201,214,227,0.1)' }}
    >
      {/* ── Grid decoration */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute', left: 0, right: 0,
          height: '1px',
          background: 'linear-gradient(to right, transparent 0%, rgba(166,124,61,0.3) 50%, transparent 100%)',
        }}
      />

      {/* ── Main body */}
      <div className="px-6 md:px-16 lg:px-32 pt-20 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto_auto] gap-12 md:gap-16">

          {/* Brand */}
          <div className="flex flex-col gap-4 max-w-xs">
            <div className="flex items-center gap-2">
              <img src="/Fav.png" alt="Schematic Favicon" className="h-6 w-auto object-contain" />
              <div className="flex items-baseline gap-0.5">
                <span
                  style={{
                    fontFamily: "'Space Grotesk', system-ui, sans-serif",
                    fontWeight: 700, fontSize: '1.375rem',
                    letterSpacing: '-0.02em', color: '#A67C3D',
                  }}
                >
                  SCH
                </span>
                <span
                  style={{
                    fontFamily: "'Space Grotesk', system-ui, sans-serif",
                    fontWeight: 700, fontSize: '1.375rem',
                    letterSpacing: '-0.02em', color: '#C9D6E3',
                  }}
                >
                  EMATIC
                </span>
              </div>
            </div>

            <p
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.625rem', letterSpacing: '0.18em',
                textTransform: 'uppercase', color: 'rgba(201,214,227,0.3)',
                lineHeight: 1.7,
              }}
            >
              Product Explainer Engine<br />
              Turn systems into stories.
            </p>

            {/* Brass rule */}
            <div style={{ width: '40px', height: '1px', background: '#A67C3D', marginTop: '0.5rem' }} />

            <p
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.5625rem', letterSpacing: '0.12em',
                textTransform: 'uppercase', color: 'rgba(201,214,227,0.2)',
                marginTop: '1rem',
              }}
            >
              Built for engineers,<br />by engineers.
            </p>
          </div>

          {/* Link columns */}
          {FOOTER_LINKS.map(({ group, links }) => (
            <div key={group} className="flex flex-col gap-5">
              <p
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '0.5625rem', letterSpacing: '0.2em',
                  textTransform: 'uppercase', color: 'rgba(201,214,227,0.3)',
                }}
              >
                {group}
              </p>
              <ul className="flex flex-col gap-3" role="list">
                {links.map(({ label, href }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target={href.startsWith('http') ? '_blank' : undefined}
                      rel={href.startsWith('http') ? 'noreferrer' : undefined}
                      style={{
                        fontFamily: "'Inter', system-ui, sans-serif",
                        fontSize: '0.8125rem',
                        color: 'rgba(201,214,227,0.45)',
                        textDecoration: 'none',
                        transition: 'color 180ms',
                        display: 'inline-flex', alignItems: 'center', gap: '6px',
                      }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#C9D6E3' }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'rgba(201,214,227,0.45)' }}
                    >
                      {label}
                      {href.startsWith('http') && (
                        <span style={{ fontSize: '0.5rem', opacity: 0.5 }}>↗</span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* ── Bottom bar */}
      <div
        className="px-6 md:px-16 lg:px-32 py-6"
        style={{
          borderTop: '1px solid rgba(201,214,227,0.06)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: '1rem',
        }}
      >
        <p
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.5625rem', letterSpacing: '0.15em',
            textTransform: 'uppercase', color: 'rgba(201,214,227,0.2)',
          }}
        >
          © 2026 Schematic. All rights reserved.
        </p>

        {/* System status dot */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div
            style={{
              width: 5, height: 5, borderRadius: '50%',
              background: '#6E8B5C',
              boxShadow: '0 0 6px rgba(110,139,92,0.6)',
            }}
          />
          <p
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.5625rem', letterSpacing: '0.15em',
              textTransform: 'uppercase', color: 'rgba(201,214,227,0.2)',
            }}
          >
            All systems operational
          </p>
        </div>
      </div>
    </footer>
  )
}
