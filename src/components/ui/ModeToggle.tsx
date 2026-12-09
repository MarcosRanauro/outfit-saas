'use client'

import { useState, useSyncExternalStore } from 'react'

const emptySubscribe = () => () => {}

interface ModeToggleProps {
  compact?: boolean
}

export default function ModeToggle({ compact = false }: ModeToggleProps) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const [mode, setMode] = useState<'claire' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'claire'
    return (localStorage.getItem('mia-mode') as 'claire' | 'dark' | null) ?? 'claire'
  })

  const handleChange = (newMode: 'claire' | 'dark') => {
    setMode(newMode)
    localStorage.setItem('mia-mode', newMode)
    localStorage.setItem('mia_theme', newMode === 'dark' ? 'dark' : 'light')
    document.documentElement.classList.toggle('mode-dark', newMode === 'dark')
    document.documentElement.setAttribute('data-theme', newMode === 'dark' ? 'dark' : 'light')
  }

  if (!mounted) return null

  return (
    <div className="mode-toggle" role="group" aria-label="Alternar Tema Visual">
      <button
        type="button"
        id="opt-claire"
        className={`toggle-opt toggle-option${mode === 'claire' ? ' active' : ''}`}
        onClick={() => handleChange('claire')}
      >
        <span className={compact ? '' : 'mode-label-desktop'}>{compact ? 'Claire' : 'Édition Claire'}</span>
        {!compact && <span className="mode-label-mobile">Claire</span>}
      </button>
      <button
        type="button"
        id="opt-dark"
        className={`toggle-opt toggle-option${mode === 'dark' ? ' active' : ''}`}
        onClick={() => handleChange('dark')}
      >
        <span className={compact ? '' : 'mode-label-desktop'}>{compact ? 'Dark' : 'Dark Edition'}</span>
        {!compact && <span className="mode-label-mobile">Dark</span>}
      </button>
    </div>
  )
}
