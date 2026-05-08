import { useEffect, useMemo, useState } from 'react'
import {
  applyThemeClass,
  computeIsDark,
  getStoredTheme,
  setStoredTheme,
  type ThemeMode,
} from '../lib/theme'
import { Button } from './ui'

function nextMode(mode: ThemeMode): ThemeMode {
  if (mode === 'system') return 'light'
  if (mode === 'light') return 'dark'
  return 'system'
}

function label(mode: ThemeMode) {
  if (mode === 'dark') return 'Dark'
  if (mode === 'light') return 'Light'
  return 'System'
}

export function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>(() => getStoredTheme())

  useEffect(() => {
    const isDark = computeIsDark(mode)
    applyThemeClass(isDark)
    setStoredTheme(mode)
  }, [mode])

  useEffect(() => {
    if (mode !== 'system') return
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyThemeClass(computeIsDark('system'))
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [mode])

  const buttonText = useMemo(() => `Theme: ${label(mode)}`, [mode])

  return (
    <Button variant="secondary" onClick={() => setMode((m) => nextMode(m))}>
      {buttonText}
    </Button>
  )
}

