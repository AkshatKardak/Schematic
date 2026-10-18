import { useState, useEffect } from 'react'
import { subscribeToSound, toggleSound, isSoundMuted } from '../lib/soundEngine'

interface SoundToggleProps {
  className?: string
  showLabel?: boolean
}

/**
 * Unique on-brand 4-bar equalizer sound control for Schematic.
 * Subscribes to soundEngine state and toggles audio playback.
 */
export default function SoundToggle({ className = '', showLabel = true }: SoundToggleProps) {
  const [muted, setMuted] = useState(isSoundMuted)

  useEffect(() => {
    // subscribeToSound immediately invokes the callback with current mute state
    const unsubscribe = subscribeToSound((newMuted) => {
      setMuted(newMuted)
    })
    return () => unsubscribe()
  }, [])

  return (
    <button
      type="button"
      data-testid="sound-toggle-btn"
      onClick={toggleSound}
      aria-pressed={!muted}
      aria-label={muted ? 'Enable sound' : 'Mute sound'}
      className={`group relative flex items-center gap-2 rounded-sm border px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest transition-all focus:outline-none focus:ring-1 focus:ring-brass focus:border-brass ${
        muted
          ? 'border-chalk-line/15 bg-blueprint-ink text-chalk-line/60 hover:border-chalk-line/30 hover:text-chalk-line'
          : 'border-brass/40 bg-blueprint-ink text-brass hover:border-brass'
      } ${className}`}
    >
      {/* 4-bar Animated Equalizer Glyph */}
      <span className="flex h-3 w-4 items-end justify-between gap-0.5" aria-hidden="true">
        <span
          className={`w-0.5 rounded-none transition-all duration-300 ${
            muted ? 'h-1 bg-chalk-line/30' : 'h-3 bg-brass animate-pulse'
          }`}
          style={{ animationDuration: '450ms' }}
        />
        <span
          className={`w-0.5 rounded-none transition-all duration-300 ${
            muted ? 'h-1 bg-chalk-line/30' : 'h-2 bg-signal-cyan animate-pulse'
          }`}
          style={{ animationDuration: '650ms', animationDelay: '100ms' }}
        />
        <span
          className={`w-0.5 rounded-none transition-all duration-300 ${
            muted ? 'h-1 bg-chalk-line/30' : 'h-3 bg-brass animate-pulse'
          }`}
          style={{ animationDuration: '500ms', animationDelay: '200ms' }}
        />
        <span
          className={`w-0.5 rounded-none transition-all duration-300 ${
            muted ? 'h-1 bg-chalk-line/30' : 'h-2 bg-signal-cyan animate-pulse'
          }`}
          style={{ animationDuration: '750ms', animationDelay: '150ms' }}
        />
      </span>

      {showLabel && (
        <span className="text-[9px] font-mono tracking-wider">
          {muted ? 'AUDIO: OFF' : 'AUDIO: LIVE'}
        </span>
      )}
    </button>
  )
}
