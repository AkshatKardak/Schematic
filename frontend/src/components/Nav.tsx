import { SignedIn, SignedOut, UserButton } from '@clerk/clerk-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import SoundToggle from './SoundToggle'
import { useUIStore } from '../stores/uiStore'

const NAV_LINKS = [
  { label: 'Story', href: '#engine-scroll-spacer' },
  { label: 'Problem', href: '#problem' },
  { label: 'Process', href: '#how-it-works' },
  { label: 'Platform', href: '#product' },
  { label: 'Topologies', href: '#templates' },
  { label: 'Studio', href: '#scene-builder-preview' },
]

interface NavProps {
  hideSoundToggle?: boolean
}

export default function Nav({ hideSoundToggle = false }: NavProps) {
  const isIntroActive = useUIStore((s) => s.isIntroActive)
  const shouldHideSoundToggle = hideSoundToggle || isIntroActive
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
          'fixed top-0 left-0 right-0 z-50 h-14 flex items-center justify-between px-4 sm:px-8 md:px-10',
          'transition-all duration-300',
          scrolled
            ? 'bg-blueprint-ink/80 backdrop-blur-sm border-b border-chalk-line/15'
            : 'bg-transparent border-b border-transparent',
        ].join(' ')}
      >
        {/* Left: Brand Logo + Sound Control */}
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center shrink-0" aria-label="Home">
            <img src="/Navbar.png" alt="Logo" className="h-7 sm:h-8 w-auto object-contain" />
          </Link>

          {/* Single Shared Sound Toggle */}
          {!shouldHideSoundToggle && (
            <SoundToggle className="hidden sm:flex" />
          )}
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
          <SignedIn>
            <Link
              to="/dashboard"
              className="btn-brass text-xs py-2 px-4"
            >
              Dashboard →
            </Link>
            <UserButton afterSignOutUrl="/" appearance={{ elements: { avatarBox: 'w-8 h-8 rounded border border-brass/50' } }} />
          </SignedIn>
          <SignedOut>
            <Link
              to="/login"
              className="font-mono text-xs uppercase tracking-widest text-chalk-line/80 hover:text-chalk-line transition-colors px-3 py-1.5"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="btn-brass text-xs py-2 px-4"
            >
              Start Building Free →
            </Link>
          </SignedOut>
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
          className="absolute inset-0 bg-blueprint-ink/80"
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
            <SignedIn>
              <Link
                to="/dashboard"
                className="btn-brass justify-center text-xs py-2.5"
                onClick={() => setMenuOpen(false)}
              >
                Dashboard →
              </Link>
              <div className="flex justify-center pt-2">
                <UserButton afterSignOutUrl="/" appearance={{ elements: { avatarBox: 'w-8 h-8 rounded border border-brass/50' } }} />
              </div>
            </SignedIn>
            <SignedOut>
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
            </SignedOut>
          </div>
</div>
      </div>
    </>
  )
}

function NavLink({ href, label }: { href: string; label: string }) {
  const isHash = href.startsWith('#')
  const isExternal = href.startsWith('http')
  const Tag = isHash || isExternal ? 'a' : Link
  const props = isExternal
    ? { href, target: '_blank', rel: 'noreferrer' }
    : isHash
    ? { href }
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
