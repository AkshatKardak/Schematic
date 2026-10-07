import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { toggleSound } from '../lib/soundEngine'

interface CommandItem {
  id: string
  label: string
  category: string
  action: () => void
  shortcut?: string
}

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const commands: CommandItem[] = [
    {
      id: 'dashboard',
      label: 'Go to Workspace Dashboard',
      category: 'Navigation',
      action: () => navigate('/dashboard'),
      shortcut: 'G D',
    },
    {
      id: 'templates',
      label: 'Explore 3D Topologies',
      category: 'Navigation',
      action: () => navigate('/templates'),
      shortcut: 'G T',
    },
    {
      id: 'pricing',
      label: 'View Pricing & Plans',
      category: 'Navigation',
      action: () => navigate('/pricing'),
      shortcut: 'G P',
    },
    {
      id: 'examples',
      label: 'Browse Production Showcase',
      category: 'Navigation',
      action: () => navigate('/examples'),
      shortcut: 'G E',
    },
    {
      id: 'audio',
      label: 'Toggle Acoustic Telemetry Sound',
      category: 'System',
      action: () => toggleSound(),
      shortcut: 'M',
    },
    {
      id: 'docs',
      label: 'Read System Architecture Docs',
      category: 'Documentation',
      action: () => {
        const el = document.getElementById('problem') || document.getElementById('main-content')
        if (el) el.scrollIntoView({ behavior: 'smooth' })
        else navigate('/')
      },
    },
  ]

  const filtered = commands.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase()) ||
    c.category.toLowerCase().includes(query.toLowerCase())
  )

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsOpen((prev) => !prev)
      } else if (e.key === 'Escape' && isOpen) {
        e.preventDefault()
        setIsOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  const handleKeyNav = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0))
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault()
      filtered[selectedIndex].action()
      setIsOpen(false)
    }
  }

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-blueprint-ink/70 pt-20 px-4"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="w-full max-w-[480px] rounded-sm border border-chalk-line/25 bg-blueprint-ink p-4 text-chalk-line"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative mb-3">
          <label htmlFor="command-palette-input" className="sr-only">Search commands</label>
          <input
            id="command-palette-input"
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelectedIndex(0)
            }}
            onKeyDown={handleKeyNav}
            placeholder="Type a command or navigate (Esc to close)..."
            className="w-full bg-transparent border-0 border-b border-brass py-2 px-1 font-mono text-xs text-chalk-line placeholder:text-chalk-line/40 outline-none"
          />
        </div>

        <ul role="listbox" className="space-y-1 max-h-64 overflow-y-auto">
          {filtered.length === 0 ? (
            <li className="py-4 text-center font-mono text-xs text-chalk-line/40">
              No matching commands.
            </li>
          ) : (
            filtered.map((cmd, idx) => (
              <li
                key={cmd.id}
                role="option"
                aria-selected={idx === selectedIndex}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => {
                  cmd.action()
                  setIsOpen(false)
                }}
                className={`flex items-center justify-between px-3 py-2 rounded-sm cursor-pointer font-mono text-xs transition-colors ${
                  idx === selectedIndex
                    ? 'border-l-2 border-brass bg-chalk-line/5 text-blueprint-paper'
                    : 'text-chalk-line/70 hover:text-chalk-line'
                }`}
              >
                <span>{cmd.label}</span>
                <span className="text-[10px] uppercase text-chalk-line/40 font-mono">
                  {cmd.shortcut || cmd.category}
                </span>
              </li>
            ))
          )}
        </ul>

        <div className="mt-3 pt-2 border-t border-chalk-line/10 flex items-center justify-between text-[10px] font-mono text-chalk-line/40">
          <span>↑↓ Navigate</span>
          <span>↵ Execute</span>
          <span>Esc Close</span>
        </div>
      </div>
    </div>
  )
}
