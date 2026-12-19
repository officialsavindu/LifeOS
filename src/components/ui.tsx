import { Component, Suspense, useEffect, useRef, type ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { RefreshCw, X, GripVertical, EyeOff } from 'lucide-react'
import { cn } from '../lib/utils'
import { useUI } from '../store/ui'
import { useLayout } from '../store/layout'

export const Skeleton = ({ className }: { className?: string }) => <div className={cn('skeleton rounded-lg', className)} />
export const SkeletonList = ({ rows = 5, thumb = true }: { rows?: number; thumb?: boolean }) => (
  <div className="space-y-3" aria-busy="true" aria-label="Loading">{Array.from({ length: rows }).map((_, i) => <div key={i} className="flex gap-3">{thumb && <Skeleton className="h-14 w-24 shrink-0" />}<div className="flex-1 space-y-2"><Skeleton className="h-3 w-5/6" /><Skeleton className="h-3 w-1/3" /></div></div>)}</div>
)
export const SkeletonPosters = ({ n = 6 }: { n?: number }) => <div className="flex gap-3 overflow-hidden">{Array.from({ length: n }).map((_, i) => <Skeleton key={i} className="h-48 w-32 shrink-0" />)}</div>

export function ErrorState({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 py-6 text-center">
      <p className="text-sm text-muted">⚠️ Couldn't load this widget<br /><span className="text-xs opacity-70">{error instanceof Error ? error.message : String(error)}</span></p>
      <button className="btn" onClick={retry}><RefreshCw size={14} /> Retry</button>
    </div>
  )
}
/** Renders skeleton → error(retry) → children for a TanStack query. */
export function Q<T>({ q, skeleton, children }: { q: UseQueryResult<T>; skeleton?: ReactNode; children: (d: T) => ReactNode }) {
  if (q.isPending) return <>{skeleton ?? <SkeletonList />}</>
  if (q.isError) return <ErrorState error={q.error} retry={() => q.refetch()} />
  return <>{(q.data as any)?.__mock && <MockBadge />}{children(q.data)}</>
}
export const MockBadge = () => <span className="mb-2 inline-block rounded bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">Mock data — add API key</span>

class Boundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown }
  static getDerivedStateFromError(error: unknown) { return { error } }
  render() { return this.state.error ? <ErrorState error={this.state.error} retry={() => this.setState({ error: null })} /> : this.props.children }
}

export function WidgetCard({ id, title, icon, section, actions, children }: { id: string; title: string; icon: string; section: string; actions?: ReactNode; children: ReactNode }) {
  const edit = useUI((s) => s.edit); const toggleHidden = useLayout((s) => s.toggleHidden)
  return (
    <section id={`w-${id}`} data-section={section} aria-label={title} className="glass group flex h-full flex-col overflow-hidden rounded-2xl animate-fadeUp">
      <header className="flex items-center gap-2 border-b border-line/50 px-4 py-2.5">
        {edit && <span className="drag-handle cursor-grab text-muted" aria-hidden><GripVertical size={16} /></span>}
        <span aria-hidden>{icon}</span>
        <h2 className="font-display text-xs font-bold uppercase tracking-[0.18em] text-fg/90">{title}</h2>
        <div className="ml-auto flex items-center gap-1">{actions}{edit && <button className="icon-btn" aria-label={`Hide ${title}`} onClick={() => toggleHidden(id)}><EyeOff size={14} /></button>}</div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 scroll-thin">
        <Boundary><Suspense fallback={<SkeletonList />}>{children}</Suspense></Boundary>
      </div>
    </section>
  )
}

export function Chips<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T | null; onChange: (v: T | null) => void; label: string }) {
  return <div role="group" aria-label={label} className="mb-3 flex flex-wrap gap-1.5">{options.map((o) => <button key={o} aria-pressed={value === o} onClick={() => onChange(value === o ? null : o)} className={cn('chip', value === o && 'chip-on')}>{o}</button>)}</div>
}
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: readonly T[]; value: T; onChange: (t: T) => void }) {
  return <div role="tablist" className="mb-3 flex gap-1 rounded-xl bg-fg/5 p-1">{tabs.map((t) => <button role="tab" aria-selected={value === t} key={t} onClick={() => onChange(t)} className={cn('flex-1 rounded-lg px-2 py-1 text-xs font-semibold transition', value === t ? 'bg-accent/20 text-accent shadow-neon' : 'text-muted hover:text-fg')}>{t}</button>)}</div>
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('input,button,textarea,select,[tabindex]')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose() }
      if (e.key === 'Tab' && ref.current) { // focus trap
        const f = [...ref.current.querySelectorAll<HTMLElement>('a[href],button,input,textarea,select,[tabindex]:not([tabindex="-1"])')].filter((x) => !x.hasAttribute('disabled'))
        if (!f.length) return; const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => { window.removeEventListener('keydown', onKey, true); prev?.focus() }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 pt-[8vh] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={cn('glass-strong w-full rounded-2xl animate-fadeUp', wide ? 'max-w-4xl' : 'max-w-lg')}>
        <div className="flex items-center border-b border-line/50 px-5 py-3"><h2 className="font-display text-sm font-bold uppercase tracking-widest">{title}</h2><button className="icon-btn ml-auto" aria-label="Close" onClick={onClose}><X size={16} /></button></div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
export const Kbd = ({ children }: { children: ReactNode }) => <kbd className="rounded border border-line bg-fg/5 px-1.5 py-0.5 font-mono text-[11px] text-muted">{children}</kbd>
