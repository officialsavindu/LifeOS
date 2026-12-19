import { useMemo, useState } from 'react'
import { Command, CornerDownLeft } from 'lucide-react'
import { useUI } from '../store/ui'
import { useData } from '../store/data'
import { useShortcuts } from '../store/shortcuts'
import { useKeybindings } from '../store/keybindings'
import { useActions, keysFor, prettyKeys } from '../lib/hotkeys'
import { WIDGETS } from '../widgets/registry'
import { launch, openUrl } from '../lib/open'
import { runSearch } from '../lib/search'
import { cn } from '../lib/utils'
import { Kbd } from './ui'

type Item = { id: string; label: string; group: string; hint?: string; run: () => void }
export function jumpTo(id: string) { const el = document.getElementById(`w-${id}`); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.focus(); el?.animate?.([{ boxShadow: '0 0 0 2px rgb(var(--accent))' }, { boxShadow: 'none' }], { duration: 1200 }) }

export function CommandPalette() {
  const palette = useUI((s) => s.palette); const set = useUI((s) => s.set)
  const [q, setQ] = useState(palette?.initial ?? ''); const [idx, setIdx] = useState(0)
  const actions = useActions(); const overrides = useKeybindings((s) => s.overrides)
  const data = useData(); const shortcuts = useShortcuts((s) => s.items)
  const close = () => set({ palette: null })

  const items: Item[] = useMemo(() => {
    const s = q.toLowerCase().trim(); const m = (t: string) => !s || t.toLowerCase().includes(s)
    const out: Item[] = []
    actions.filter((a) => !a.id.startsWith('shortcut:') && m(a.label)).forEach((a) => out.push({ id: a.id, label: a.label, group: 'Actions', hint: prettyKeys(keysFor(a.id, overrides)), run: () => a.run() }))
    Object.entries(WIDGETS).filter(([, w]) => m(`jump ${w.title}`)).forEach(([id, w]) => out.push({ id: 'jump' + id, label: `Jump to ${w.title}`, group: 'Widgets', run: () => jumpTo(id) }))
    if (s) {
      shortcuts.filter((x) => m(x.name)).forEach((x) => out.push({ id: 'sc' + x.id, label: x.name, group: 'Shortcuts', hint: x.group, run: () => launch(x.url, x.appUrl) }))
      data.watchlist.filter((x) => m(x.title)).forEach((x) => out.push({ id: 'wl' + x.id, label: x.title, group: 'Watchlist', hint: x.watched ? 'Watched' : 'To watch', run: () => jumpTo('watchlist') }))
      data.backlog.filter((x) => m(x.name)).forEach((x) => out.push({ id: 'bl' + x.id, label: x.name, group: 'Backlog', hint: x.status, run: () => jumpTo('backlog') }))
      data.bookmarks.filter((x) => m(x.title + x.url)).forEach((x) => out.push({ id: 'bm' + x.id, label: x.title, group: 'Bookmarks', run: () => openUrl(x.url) }))
      data.notes.filter((x) => m(x.text)).forEach((x) => out.push({ id: 'n' + x.id, label: x.text.split('\n')[0].replace(/^#+\s*/, '').slice(0, 60) || 'Untitled note', group: 'Notes', run: () => jumpTo('notes') }))
      data.todos.filter((x) => m(x.text)).forEach((x) => out.push({ id: 't' + x.id, label: x.text, group: 'To-dos', run: () => jumpTo('todo') }))
      out.push({ id: 'web', label: `Search the web for “${q}”`, group: 'Web', run: () => runSearch(q) })
    }
    return out.slice(0, 60)
  }, [q, actions, overrides, data, shortcuts])

  const choose = (it?: Item) => { if (!it) return; close(); setTimeout(it.run, 0) }
  let lastGroup = ''
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-[12vh] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-label="Command palette" className="glass-strong w-full max-w-2xl overflow-hidden rounded-2xl animate-fadeUp">
        <div className="flex items-center gap-3 border-b border-line/50 px-4 py-3">
          <Command size={18} className="text-accent" />
          <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setIdx(0) }} placeholder="Type a command, widget, or search your stuff…" aria-label="Command"
            className="flex-1 bg-transparent text-base outline-none placeholder:text-muted/60" role="combobox" aria-expanded="true" aria-controls="palette-list"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, items.length - 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)) }
              if (e.key === 'Enter') { e.preventDefault(); choose(items[idx]) }
              if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close() }
            }} />
          <Kbd>Esc</Kbd>
        </div>
        <ul id="palette-list" role="listbox" className="max-h-[55vh] overflow-y-auto py-2 scroll-thin">
          {items.map((it, i) => {
            const header = it.group !== lastGroup ? (lastGroup = it.group) : null
            return (
              <li key={it.id} role="presentation">
                {header && <p className="px-4 pb-1 pt-2 text-[10px] font-bold uppercase tracking-widest text-muted">{header}</p>}
                <div role="option" aria-selected={i === idx} onMouseEnter={() => setIdx(i)} onClick={() => choose(it)} className={cn('mx-2 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm', i === idx && 'bg-accent/15 text-accent')}>
                  <span className="truncate">{it.label}</span>
                  {it.hint && <span className="ml-auto shrink-0 text-xs text-muted">{it.hint}</span>}
                  {i === idx && <CornerDownLeft size={14} className={cn(!it.hint && 'ml-auto')} />}
                </div>
              </li>
            )
          })}
          {!items.length && <li className="px-4 py-6 text-center text-sm text-muted">No matches</li>}
        </ul>
      </div>
    </div>
  )
}
