import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { isSoundMuted, toggleSound, subscribeToSound } from '../lib/soundEngine'

const NAV_LINKS = [
  { label: 'Story',      href: '#intro-story-container' },
  { label: 'Platform',   href: '#product' },
  { label: 'Process',    href: '#how-it-works' },
  { label: 'Showcase',   href: '#examples' },
  { label: 'Topologies', href: '#templates' },
  { label: 'Pricing',    href: '#pricing' },
]

export default function Nav() {
  const [scrolled, setScrolled]   = useState(false)
  const [menuOpen, setMenuOpen]   = useState(false)
  const [muted, setMuted]         = useState(isSoundMuted())
  const location = useLocation()
  const navRef   = useRef<HTMLElement>(null)

  useEffect(() => {
    return subscribeToSound((m) => setMuted(m))
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close drawer on route change
  useEffect(() => setMenuOpen(false), [location])

  const handleSoundToggle = () => {
    toggleSound()
  }

  return (
    <>
      <nav
        ref={navRef}
        role="navigation"
        aria-label="Main navigation"
        className={[
          'fixed top-0 left-0 right-0 z-50 h-14 flex items-center justify-between px-4 sm:px-8 md:px-10',
          'transition-all duration-300',
          scrolled
            ? 'bg-blueprint-ink/90 backdrop-blur-md border-b border-chalk-line/15 shadow-lg'
            : 'bg-gradient-to-b from-blueprint-ink/80 to-transparent border-b border-transparent',
        ].join(' ')}
      >
        {/* Left: Brand Logo + Sound Control */}
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center shrink-0" aria-label="Home">
            <img src="/Navbar.png" alt="Logo" className="h-7 sm:h-8 w-auto object-contain" />
          </Link>

          {/* Sound Toggle (Sazabi style) */}
          <button
            type="button"
            onClick={handleSoundToggle}
            aria-label={muted ? 'Enable sound' : 'Mute sound'}
            className="hidden sm:flex items-center gap-2 rounded border border-chalk-line/15 bg-blueprint-ink/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-chalk-line/70 hover:text-brass hover:border-brass/40 transition-colors"
          >
            <div className="flex h-3 w-3.5 items-center justify-between">
              <div className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`} style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(0.9)' }} />
              <div className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`} style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(0.5)' }} />
              <div className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`} style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(1.0)' }} />
            </div>
            <span className="text-[9px]">Sound: {muted ? 'locked' : 'live'}</span>
          </button>
        </div>

        {/* Center Desktop Links */}
        <ul className="hidden lg:flex items-center gap-8" role="list">
          {NAV_LINKS.map((link) => (
            <li key={link.label}>
              <NavLink href={link.href} label={link.label} />
            </li>
          ))}
        </ul>

        {/* Right Desktop CTAs */}
        <div className="hidden lg:flex items-center gap-3">
          <Link
            to="/login"
            className="font-mono text-xs uppercase tracking-widest text-chalk-line/80 hover:text-chalk-line transition-colors px-3 py-1.5"
          >
            Sign In
          </Link>

          <Link
            to="/register"
            className="btn-brass text-xs py-2 px-4 shadow"
          >
            Start Building Free →
          </Link>
        </div>

        {/* Hamburger for Mobile */}
        <button
          className="lg:hidden flex flex-col gap-1.5 p-2 text-chalk-line"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          <span className={`block w-5 h-px bg-current transition-transform duration-200 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
          <span className={`block w-5 h-px bg-current transition-opacity duration-200 ${menuOpen ? 'opacity-0' : ''}`} />
          <span className={`block w-5 h-px bg-current transition-transform duration-200 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
        </button>
      </nav>

      {/* Mobile Drawer */}
      <div
        className={[
          'fixed inset-0 z-40 lg:hidden transition-opacity duration-300',
          menuOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        ].join(' ')}
      >
        <div
          className="absolute inset-0 bg-blueprint-ink/80 backdrop-blur-sm"
          onClick={() => setMenuOpen(false)}
        />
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
          <div className="pt-4 flex flex-col gap-3">
            <Link
              to="/login"
              className="rounded border border-chalk-line/20 py-2.5 text-center font-mono text-xs uppercase tracking-widest text-chalk-line"
              onClick={() => setMenuOpen(false)}
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="btn-brass justify-center text-xs py-2.5"
              onClick={() => setMenuOpen(false)}
            >
              Start Building Free →
            </Link>
          </div>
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
      <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-brass group-hover:w-full transition-all duration-300 origin-left" />
    </Tag>
  )
}
