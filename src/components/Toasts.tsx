/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from 'react'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { clsx } from 'clsx'

type ToastType = 'success' | 'info' | 'error'

type Toast = {
  id: string
  type: ToastType
  message: string
}

type ToastContextValue = {
  push: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

function randomId() {
  return Math.random().toString(36).slice(2)
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const push = useCallback((message: string, type: ToastType = 'info') => {
    const id = randomId()
    setToasts((t) => [...t, { id, type, message }])
    window.setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id))
    }, 2500)
  }, [])

  const value = useMemo(() => ({ push }), [push])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed right-4 top-4 z-[1000] flex w-[min(420px,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={clsx(
              'rounded-xl border px-3 py-2 text-sm shadow-sm backdrop-blur',
              'bg-white/90 dark:bg-zinc-900/80',
              t.type === 'success' &&
                'border-emerald-200 text-emerald-800 dark:border-emerald-900 dark:text-emerald-200',
              t.type === 'info' &&
                'border-zinc-200 text-zinc-800 dark:border-zinc-800 dark:text-zinc-100',
              t.type === 'error' &&
                'border-rose-200 text-rose-800 dark:border-rose-900 dark:text-rose-200',
            )}
            role="status"
            aria-live="polite"
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToasts() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToasts must be used within ToastProvider')
  return ctx
}

