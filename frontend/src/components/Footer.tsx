// Section 10 — Footer
const FOOTER_LINKS = [
  { group: 'Product',   links: [{ label: 'Templates', href: '/templates' }, { label: 'API', href: '/docs/api' }, { label: 'Roadmap', href: '#' }, { label: 'Status', href: '#' }] },
  { group: 'Resources', links: [{ label: 'Docs', href: '/docs' }, { label: 'GitHub', href: 'https://github.com/AkshatKardak/Schematic' }, { label: 'Changelog', href: '#' }] },
]

export default function Footer() {
  return (
    <footer className="bg-blueprint-ink border-t border-chalk-line/20 px-6 md:px-16 lg:px-32 py-16">
      <div className="flex flex-col md:flex-row gap-12 md:gap-24">
        {/* Brand */}
        <div className="flex flex-col gap-3 md:min-w-[200px]">
          <div className="flex items-center gap-0.5">
            <span className="font-display font-bold text-brass   text-base tracking-tight">SCH</span>
            <span className="font-display font-bold text-chalk-line text-base tracking-tight">EMATIC</span>
          </div>
          <p className="font-mono text-xs text-chalk-line/40 uppercase tracking-widest leading-relaxed">
            Product Explainer Engine
          </p>
          <p className="font-mono text-xs text-chalk-line/30 mt-4">© 2026 Schematic</p>
        </div>

        {/* Links */}
        {FOOTER_LINKS.map(({ group, links }) => (
          <div key={group} className="flex flex-col gap-4">
            <p className="font-mono text-xs text-chalk-line/40 uppercase tracking-widest">{group}</p>
            <ul className="flex flex-col gap-2.5" role="list">
              {links.map(({ label, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    target={href.startsWith('http') ? '_blank' : undefined}
                    rel={href.startsWith('http') ? 'noreferrer' : undefined}
                    className="font-body text-sm text-chalk-line/50 hover:text-chalk-line/90 transition-colors duration-200"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  )
}
