import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

const NAV_LINKS = [
  { label: 'Product',   href: '#product' },
  { label: 'Templates', href: '/templates' },
  { label: 'Examples',  href: '#examples' },
  { label: 'Pricing',   href: '#pricing' },
  { label: 'Docs',      href: '/docs' },
]

export default function Nav() {
  const [scrolled, setScrolled]   = useState(false)
  const [menuOpen, setMenuOpen]   = useState(false)
  const location = useLocation()
  const navRef   = useRef<HTMLElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close drawer on route change
  useEffect(() => setMenuOpen(false), [location])

  return (
    <>
      <nav
        ref={navRef}
        role="navigation"
        aria-label="Main navigation"
        className={[
          'fixed top-0 left-0 right-0 z-50 h-14 flex items-center justify-between px-6 md:px-10',
          'transition-[color,background-color,border-color,opacity,transform] duration-300',
          scrolled
            ? 'bg-blueprint-ink/80 backdrop-blur-sm border-b border-chalk-line/20'
            : 'bg-transparent border-b border-transparent',
          // Fade in on load
          'animate-fade-in [animation-delay:1200ms]',
        ].join(' ')}
      >
        {/* Logo */}
        <Link to="/" className="flex items-center shrink-0" aria-label="Home">
          <img src="/Navbar.png" alt="Logo" className="h-8 w-auto object-contain" />
        </Link>

        {/* Desktop links */}
        <ul className="hidden lg:flex items-center gap-8" role="list">
          {NAV_LINKS.map((link) => (
            <li key={link.label}>
              <NavLink href={link.href} label={link.label} />
            </li>
          ))}
        </ul>

        {/* CTA */}
        <div className="hidden lg:flex items-center">
          <Link
            to="/register"
            className="btn-brass text-xs py-2 px-4"
          >
            Get Started →
          </Link>
        </div>

        {/* Hamburger */}
        <button
          className="lg:hidden flex flex-col gap-1.5 p-2 text-chalk-line"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          <span className={`block w-5 h-px bg-current transition-[color,background-color,border-color,opacity,transform] duration-200 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
          <span className={`block w-5 h-px bg-current transition-[color,background-color,border-color,opacity,transform] duration-200 ${menuOpen ? 'opacity-0' : ''}`} />
          <span className={`block w-5 h-px bg-current transition-[color,background-color,border-color,opacity,transform] duration-200 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
        </button>
      </nav>

      {/* Mobile drawer */}
      <div
        className={[
          'fixed inset-0 z-40 lg:hidden transition-[color,background-color,border-color,opacity,transform] duration-300',
          menuOpen ? 'pointer-events-auto' : 'pointer-events-none',
        ].join(' ')}
      >
        {/* Backdrop */}
        <div
          className={`absolute inset-0 bg-blueprint-ink/70 transition-opacity duration-300 ${menuOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setMenuOpen(false)}
        />
        {/* Drawer */}
        <div
          className={[
            'absolute top-0 right-0 h-full w-72 bg-blueprint-ink border-l border-chalk-line/20',
            'flex flex-col gap-2 pt-20 px-6',
            'transition-transform duration-300 ease-expo-out',
            menuOpen ? 'translate-x-0' : 'translate-x-full',
          ].join(' ')}
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="font-display text-chalk-line/70 hover:text-chalk-line text-sm uppercase tracking-widest py-3 border-b border-chalk-line/10 transition-colors duration-200"
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
          <Link
            to="/register"
            className="btn-brass mt-4 justify-center"
            onClick={() => setMenuOpen(false)}
          >
            Get Started →
          </Link>
        </div>
      </div>
    </>
  )
}

function NavLink({ href, label }: { href: string; label: string }) {
  const isExternal = href.startsWith('http')
  const Tag = isExternal ? 'a' : Link
  const props = isExternal
    ? { href, target: '_blank', rel: 'noreferrer' }
    : { to: href }

  return (
    <Tag
      {...(props as any)}
      className="group relative font-display text-chalk-line/60 hover:text-blueprint-paper text-sm uppercase tracking-widest transition-colors duration-200"
    >
      {label}
      {/* Brass underline */}
      <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-brass group-hover:w-full transition-[color,background-color,border-color,opacity,transform] duration-300 origin-left" />
    </Tag>
  )
}
