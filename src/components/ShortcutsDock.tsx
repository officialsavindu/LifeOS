import { useEffect, useMemo, useState } from 'react'
import { Plus, ChevronDown, Pencil, Copy, FolderInput, Trash2 } from 'lucide-react'
import { useShortcuts, GROUPS, type Shortcut } from '../store/shortcuts'
import { useUI } from '../store/ui'
import { launch, type OpenMode } from '../lib/open'
import { registerAction } from '../lib/hotkeys'
import { cn, favicon } from '../lib/utils'
import { Modal } from './ui'

export function ShortcutIcon({ s, size = 28 }: { s: Shortcut; size?: number }) {
  const [err, setErr] = useState(false)
  if (s.icon.type === 'emoji') return <span style={{ fontSize: size * 0.85 }} aria-hidden>{s.icon.value}</span>
  const src = s.icon.type === 'image' ? s.icon.value : favicon(s.url)
  if (!src || err) return <span className="grid place-items-center rounded-md bg-accent/20 font-display font-bold text-accent" style={{ width: size, height: size }} aria-hidden>{s.name[0]}</span>
  return <img src={src} alt="" width={size} height={size} loading="lazy" onError={() => setErr(true)} className="rounded-md" />
}

/** Registers Alt+1…9 for the first nine pinned shortcuts plus any custom per-shortcut hotkeys. */
function useShortcutHotkeys(items: Shortcut[], track: (id: string) => void) {
  useEffect(() => {
    const pinned = items.filter((s) => s.pinned)
    const offs = pinned.map((s, i) => registerAction({ id: `shortcut:${s.id}`, label: `Open ${s.name}`, group: 'Shortcuts', defaultKeys: s.hotkey || (i < 9 ? `alt+${i + 1}` : ''), allowInInputs: true, run: () => { track(s.id); launch(s.url, s.appUrl) } }))
    return () => offs.forEach((o) => o())
  }, [items, track])
}

export function ShortcutsDock() {
  const { items, usage, recent, move, track, remove, update } = useShortcuts()
  const setUI = useUI((s) => s.set)
  const [group, setGroup] = useState<string>('All'); const [collapsed, setCollapsed] = useState(false)
  const [drag, setDrag] = useState<number | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; s: Shortcut } | null>(null)
  const [moveFor, setMoveFor] = useState<Shortcut | null>(null)
  useShortcutHotkeys(items, track)
  useEffect(() => { const c = () => setMenu(null); window.addEventListener('click', c); window.addEventListener('scroll', c, true); return () => { window.removeEventListener('click', c); window.removeEventListener('scroll', c, true) } }, [])

  const shown = items.map((s, i) => ({ s, i })).filter(({ s }) => s.pinned && (group === 'All' || s.group === group))
  const pinnedIndex = (id: string) => items.filter((x) => x.pinned).findIndex((x) => x.id === id)
  const mostUsed = useMemo(() => [...items].filter((s) => usage[s.id]).sort((a, b) => (usage[b.id] ?? 0) - (usage[a.id] ?? 0)).slice(0, 6), [items, usage])
  const recents = recent.map((id) => items.find((s) => s.id === id)).filter(Boolean).slice(0, 6) as Shortcut[]
  const open = (s: Shortcut, e?: React.MouseEvent) => { track(s.id); const mode: OpenMode | undefined = e && (e.ctrlKey || e.metaKey || e.button === 1) ? 'background' : undefined; launch(s.url, s.appUrl, mode) }

  return (
    <section aria-label="Quick launch shortcuts" className="glass rounded-2xl p-3">
      <div className="mb-2 flex items-center gap-1 overflow-x-auto" role="tablist">
        {['All', ...GROUPS].map((g) => <button key={g} role="tab" aria-selected={group === g} onClick={() => setGroup(g)} className={cn('chip', group === g && 'chip-on')}>{g}</button>)}
        <div className="ml-auto flex items-center gap-1">
          <button className="btn-ghost" onClick={() => setUI({ shortcutEditor: {} })}><Plus size={14} /> Add</button>
          <button className="icon-btn" aria-label={collapsed ? 'Expand shortcuts' : 'Collapse shortcuts'} aria-expanded={!collapsed} onClick={() => setCollapsed((c) => !c)}><ChevronDown size={16} className={cn('transition', collapsed && '-rotate-90')} /></button>
        </div>
      </div>
      {!collapsed && (
        <>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2">
            {shown.map(({ s, i }) => {
              const pi = pinnedIndex(s.id)
              return (
                <li key={s.id} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag !== null && drag !== i) move(drag, i); setDrag(null) }}
                  className={cn('group relative', drag === i && 'opacity-40')}>
                  <a href={s.url} onClick={(e) => { e.preventDefault(); open(s, e) }} onAuxClick={(e) => { e.preventDefault(); open(s, e) }} onContextMenu={(e) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY, s }) }}
                    className="flex flex-col items-center gap-1.5 rounded-xl p-2.5 transition hover:-translate-y-0.5 hover:bg-accent/10 hover:shadow-neon" title={`${s.name}${s.appUrl ? ' (opens app if installed)' : ''}`}>
                    <ShortcutIcon s={s} />
                    <span className="w-full truncate text-center text-[11px] font-medium">{s.name}</span>
                  </a>
                  {pi > -1 && pi < 9 && !s.hotkey && <span className="pointer-events-none absolute right-1 top-1 rounded bg-fg/10 px-1 text-[9px] text-muted opacity-0 group-hover:opacity-100">Alt+{pi + 1}</span>}
                </li>
              )
            })}
          </ul>
          {(recents.length > 0 || mostUsed.length > 0) && (
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 border-t border-line/40 pt-2 text-xs text-muted">
              {[['Recently opened', recents], ['Most used', mostUsed]].map(([label, list]) => (list as Shortcut[]).length > 0 && (
                <div key={label as string} className="flex items-center gap-2"><span className="font-semibold uppercase tracking-wider">{label as string}</span>
                  {(list as Shortcut[]).map((s) => <button key={s.id} onClick={() => open(s)} className="flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-fg/10 hover:text-fg"><ShortcutIcon s={s} size={14} />{s.name}{label === 'Most used' && <span className="opacity-60">·{usage[s.id]}</span>}</button>)}
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {menu && (
        <ul role="menu" style={{ left: menu.x, top: menu.y }} className="glass-strong fixed z-50 w-44 rounded-xl py-1 text-sm" onClick={(e) => e.stopPropagation()}>
          {[
            [<Pencil size={14} />, 'Edit', () => setUI({ shortcutEditor: { id: menu.s.id } })],
            [<Copy size={14} />, 'Copy link', () => navigator.clipboard.writeText(menu.s.url)],
            [<FolderInput size={14} />, 'Move to group', () => setMoveFor(menu.s)],
            [<Trash2 size={14} />, 'Delete', () => confirm(`Delete ${menu.s.name}?`) && remove(menu.s.id)],
          ].map(([icon, label, fn]) => <li key={label as string}><button role="menuitem" className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-accent/15 hover:text-accent" onClick={() => { (fn as () => void)(); setMenu(null) }}>{icon as React.ReactNode}{label as string}</button></li>)}
        </ul>
      )}
      <Modal open={!!moveFor} onClose={() => setMoveFor(null)} title={`Move ${moveFor?.name ?? ''}`}>
        <div className="grid grid-cols-2 gap-2">{GROUPS.map((g) => <button key={g} className={cn('btn justify-center', moveFor?.group === g && 'shadow-neon')} onClick={() => { update(moveFor!.id, { group: g }); setMoveFor(null) }}>{g}</button>)}</div>
      </Modal>
    </section>
  )
}

export function ShortcutEditor() {
  const ed = useUI((s) => s.shortcutEditor); const set = useUI((s) => s.set)
  const { items, add, update } = useShortcuts()
  const existing = items.find((s) => s.id === ed?.id)
  const [f, setF] = useState<Omit<Shortcut, 'id'>>(existing ?? { name: '', url: 'https://', group: 'Gaming', pinned: true, icon: { type: 'favicon' } })
  const [capturing, setCapturing] = useState(false)
  const close = () => set({ shortcutEditor: null })
  const save = (e: React.FormEvent) => { e.preventDefault(); if (!f.name || !/^https?:\/\//.test(f.url)) return; existing ? update(existing.id, f) : add(f); close() }
  const onUpload = (file?: File) => { if (!file) return; const r = new FileReader(); r.onload = () => setF({ ...f, icon: { type: 'image', value: String(r.result) } }); r.readAsDataURL(file) }
  return (
    <Modal open onClose={close} title={existing ? 'Edit shortcut' : 'Add shortcut'}>
      <form onSubmit={save} className="grid gap-3">
        <div><label className="label" htmlFor="sc-name">Name</label><input id="sc-name" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
        <div><label className="label" htmlFor="sc-url">URL</label><input id="sc-url" className="input" type="url" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} required /></div>
        <div><label className="label" htmlFor="sc-app">App protocol (optional)</label><input id="sc-app" className="input" placeholder="steam://  discord://  spotify:" value={f.appUrl ?? ''} onChange={(e) => setF({ ...f, appUrl: e.target.value || undefined })} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="sc-group">Group</label><select id="sc-group" className="input" value={f.group} onChange={(e) => setF({ ...f, group: e.target.value })}>{GROUPS.map((g) => <option key={g}>{g}</option>)}</select></div>
          <div><label className="label" htmlFor="sc-icon">Icon</label><select id="sc-icon" className="input" value={f.icon.type} onChange={(e) => setF({ ...f, icon: { type: e.target.value as any, value: e.target.value === 'emoji' ? '🎮' : undefined } })}><option value="favicon">Auto favicon</option><option value="emoji">Emoji</option><option value="image">Upload</option></select></div>
        </div>
        {f.icon.type === 'emoji' && <input aria-label="Emoji" className="input" value={f.icon.value ?? ''} onChange={(e) => setF({ ...f, icon: { type: 'emoji', value: e.target.value } })} />}
        {f.icon.type === 'image' && <input aria-label="Upload icon" type="file" accept="image/*" className="text-sm" onChange={(e) => onUpload(e.target.files?.[0])} />}
        <div>
          <span className="label">Custom hotkey</span>
          <div className="flex gap-2">
            <button type="button" className="input text-left" onKeyDown={(e) => { if (!capturing) return; e.preventDefault(); if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return; const mods = [e.ctrlKey && 'ctrl', e.altKey && 'alt', e.shiftKey && 'shift'].filter(Boolean); const k = /^Key/.test(e.code) ? e.code.slice(3).toLowerCase() : /^Digit/.test(e.code) ? e.code.slice(5) : e.key.toLowerCase(); setF({ ...f, hotkey: [...mods, k].join('+') }); setCapturing(false) }} onClick={() => setCapturing(true)}>
              {capturing ? 'Press a key combo…' : f.hotkey || 'Default (Alt+position)'}
            </button>
            {f.hotkey && <button type="button" className="btn-ghost" onClick={() => setF({ ...f, hotkey: undefined })}>Clear</button>}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.pinned} onChange={(e) => setF({ ...f, pinned: e.target.checked })} /> Pinned to dock</label>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={close}>Cancel</button><button className="btn">Save</button></div>
      </form>
    </Modal>
  )
}
