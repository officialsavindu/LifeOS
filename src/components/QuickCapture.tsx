import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useUI } from '../store/ui'
import { useData, newId, type Todo } from '../store/data'
import { Modal, Tabs } from './ui'
export function QuickCaptureFab() {
  const set = useUI((s) => s.set)
  return <button aria-label="Quick capture (Ctrl+Shift+N)" title="Quick capture (Ctrl+Shift+N)" onClick={() => set({ capture: 'note' })} className="fixed bottom-6 right-6 z-40 grid h-14 w-14 place-items-center rounded-full bg-accent text-bg shadow-neon transition hover:scale-110"><Plus size={26} /></button>
}
export function QuickCapture() {
  const mode = useUI((s) => s.capture); const set = useUI((s) => s.set); const add = useData((s) => s.add)
  const [text, setText] = useState(''); const [prio, setPrio] = useState<Todo['priority']>('med'); const [due, setDue] = useState('')
  if (!mode) return null
  const close = () => { set({ capture: null }); setText('') }
  const save = () => {
    if (!text.trim()) return
    if (mode === 'note') add('notes', { id: newId(), text, updated: Date.now() })
    else { const tags = [...text.matchAll(/#(\w+)/g)].map((m) => m[1]); add('todos', { id: newId(), text: text.replace(/#\w+/g, '').trim(), done: false, priority: prio, due: due || undefined, tags }) }
    close()
  }
  return (
    <Modal open onClose={close} title="Quick capture">
      <Tabs tabs={['Note', 'To-do'] as const} value={mode === 'note' ? 'Note' : 'To-do'} onChange={(t) => set({ capture: t === 'Note' ? 'note' : 'todo' })} />
      <textarea autoFocus aria-label={mode === 'note' ? 'Note (markdown)' : 'To-do text, use #tags'} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || mode === 'todo')) { e.preventDefault(); save() } }}
        rows={mode === 'note' ? 6 : 2} className="input font-mono" placeholder={mode === 'note' ? 'Markdown supported… (Ctrl+Enter to save)' : 'Buy GTA VI pre-order #gaming (Enter to save)'} />
      {mode === 'todo' && <div className="mt-3 grid grid-cols-2 gap-3"><select aria-label="Priority" className="input" value={prio} onChange={(e) => setPrio(e.target.value as any)}><option value="low">Low</option><option value="med">Medium</option><option value="high">High</option></select><input aria-label="Due date" type="date" className="input" value={due} onChange={(e) => setDue(e.target.value)} /></div>}
      <div className="mt-4 flex justify-end gap-2"><button className="btn-ghost" onClick={close}>Cancel</button><button className="btn" onClick={save}>Save</button></div>
    </Modal>
  )
}
