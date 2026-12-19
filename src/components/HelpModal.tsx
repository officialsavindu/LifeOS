import { useUI } from '../store/ui'
import { useKeybindings } from '../store/keybindings'
import { useActions, keysFor, prettyKeys } from '../lib/hotkeys'
import { Modal, Kbd } from './ui'
export function HelpModal() {
  const open = useUI((s) => s.help); const set = useUI((s) => s.set); const actions = useActions(); const o = useKeybindings((s) => s.overrides)
  const groups = actions.reduce<Record<string, typeof actions>>((acc, a) => ((acc[a.group] ??= []).push(a), acc), {})
  return (
    <Modal open={open} onClose={() => set({ help: false })} title="Keyboard shortcuts" wide>
      <p className="mb-4 text-sm text-muted">Single-key shortcuts are ignored while typing. Rebind anything in Settings → Keyboard.</p>
      <div className="grid gap-6 md:grid-cols-2">
        {Object.entries(groups).map(([g, list]) => (
          <div key={g}><h3 className="label">{g}</h3>
            <ul className="space-y-1">{list.map((a) => { const k = keysFor(a.id, o); return <li key={a.id} className="flex items-center justify-between gap-3 text-sm"><span className="truncate">{a.label}</span>{k ? <Kbd>{prettyKeys(k)}</Kbd> : <span className="text-xs text-muted">unbound</span>}</li> })}</ul>
          </div>
        ))}
      </div>
    </Modal>
  )
}
