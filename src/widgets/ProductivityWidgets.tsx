import { useEffect, useRef, useState } from 'react'
import { Trash2, Plus, Play, Pause, RotateCcw, Copy, Check, Wifi, WifiOff, BatteryCharging, Battery } from 'lucide-react'
import { useData, newId, type Todo } from '../store/data'
import { useHotAction } from '../lib/hotkeys'
import { useNow } from '../components/Header'
import { Tabs, Chips } from '../components/ui'
import { cn, countdown, fmtDate, today } from '../lib/utils'

const PRIO = { high: 'border-l-rose-400', med: 'border-l-amber-400', low: 'border-l-sky-400' }
export function Todos() {
  const { todos, add, upsert, remove } = useData()
  const [text, setText] = useState(''); const [prio, setPrio] = useState<Todo['priority']>('med'); const [due, setDue] = useState(''); const [tag, setTag] = useState<string | null>(null); const [showDone, setShowDone] = useState(false)
  const tags = [...new Set(todos.flatMap((t) => t.tags))]
  const order = { high: 0, med: 1, low: 2 }
  const list = todos.filter((t) => (showDone || !t.done) && (!tag || t.tags.includes(tag))).sort((a, b) => +a.done - +b.done || order[a.priority] - order[b.priority] || (a.due ?? '9').localeCompare(b.due ?? '9'))
  return (
    <>
      <form className="mb-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; add('todos', { id: newId(), text: text.replace(/#\w+/g, '').trim(), tags: [...text.matchAll(/#(\w+)/g)].map((m) => m[1]), priority: prio, due: due || undefined, done: false }); setText(''); setDue('') }}>
        <input className="input" aria-label="New to-do (use #tags)" placeholder="Add task… #tag" value={text} onChange={(e) => setText(e.target.value)} />
        <select aria-label="Priority" className="input w-20" value={prio} onChange={(e) => setPrio(e.target.value as any)}><option value="high">High</option><option value="med">Med</option><option value="low">Low</option></select>
        <input aria-label="Due date" type="date" className="input w-32" value={due} onChange={(e) => setDue(e.target.value)} />
        <button className="btn" aria-label="Add task"><Plus size={14} /></button>
      </form>
      <div className="flex items-start gap-2">{tags.length > 0 && <Chips label="Tags" options={tags} value={tag} onChange={setTag} />}<label className="ml-auto flex shrink-0 items-center gap-1 text-[11px] text-muted"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> done</label></div>
      <ul className="space-y-1.5">{list.map((t) => {
        const overdue = t.due && !t.done && t.due < today()
        return (
          <li key={t.id} className={cn('group flex items-center gap-2 rounded-lg border-l-2 bg-fg/5 px-2 py-1.5', PRIO[t.priority])}>
            <input type="checkbox" aria-label={`Done: ${t.text}`} checked={t.done} onChange={() => upsert('todos', t.id, { done: !t.done })} className="accent-[rgb(var(--accent))]" />
            <span className={cn('min-w-0 flex-1 truncate text-sm', t.done && 'text-muted line-through')}>{t.text}</span>
            {t.tags.map((g) => <span key={g} className="rounded bg-accent/10 px-1 text-[10px] text-accent">#{g}</span>)}
            {t.due && <span className={cn('text-[10px]', overdue ? 'font-bold text-rose-400' : 'text-muted')}>{fmtDate(t.due)}</span>}
            <button className="icon-btn opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label="Delete task" onClick={() => remove('todos', t.id)}><Trash2 size={13} /></button>
          </li>
        )
      })}</ul>
      {!list.length && <p className="py-4 text-center text-sm text-muted">All clear. 🎉</p>}
    </>
  )
}

function notify(title: string, body: string) {
  if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body, icon: '/icon.svg' })
  try { const a = new AudioContext(); const o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.25) } catch { /* no audio */ }
}
export function FocusTimer() {
  const [mode, setMode] = useState<'Pomodoro' | 'Gaming session'>('Pomodoro')
  const [phase, setPhase] = useState<'focus' | 'break'>('focus'); const [running, setRunning] = useState(false)
  const [left, setLeft] = useState(25 * 60); const [elapsed, setElapsed] = useState(0); const [remindEvery, setRemindEvery] = useState(60)
  const tick = useRef<number>()
  const reset = (m = mode) => { setRunning(false); setPhase('focus'); setLeft(25 * 60); setElapsed(0); if (m !== mode) setMode(m) }
  const start = () => { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); setRunning((r) => !r) }
  useHotAction({ id: 'timer.toggle', label: 'Start / pause focus timer', group: 'Productivity', defaultKeys: 'p', run: start })
  useEffect(() => { const h = () => setRunning(true); window.addEventListener('lifeos:timer', h); return () => window.removeEventListener('lifeos:timer', h) }, [])
  useEffect(() => {
    if (!running) return
    tick.current = window.setInterval(() => {
      if (mode === 'Pomodoro') setLeft((l) => {
        if (l > 1) return l - 1
        const next = phase === 'focus' ? 'break' : 'focus'; setPhase(next); notify(next === 'break' ? 'Break time! ☕' : 'Back to focus 💪', next === 'break' ? '5 minute break.' : '25 minute focus block.')
        return next === 'break' ? 5 * 60 : 25 * 60
      })
      else setElapsed((e) => { const n = e + 1; if (n % (remindEvery * 60) === 0) notify('Gaming break 🎮', `You've played ${Math.round(n / 60)} min. Stretch, drink water, rest your eyes.`); return n })
    }, 1000)
    return () => clearInterval(tick.current)
  }, [running, mode, phase, remindEvery])
  const shown = mode === 'Pomodoro' ? left : elapsed
  const mm = String(Math.floor(shown / 60)).padStart(2, '0'), ss = String(shown % 60).padStart(2, '0')
  const pct = mode === 'Pomodoro' ? 1 - left / ((phase === 'focus' ? 25 : 5) * 60) : (elapsed % (remindEvery * 60)) / (remindEvery * 60)
  return (
    <>
      <Tabs tabs={['Pomodoro', 'Gaming session'] as const} value={mode} onChange={(m) => reset(m)} />
      <div className="flex items-center gap-5">
        <div className="relative h-28 w-28 shrink-0">
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden><circle cx="50" cy="50" r="44" fill="none" stroke="rgb(var(--fg) / .08)" strokeWidth="7" /><circle cx="50" cy="50" r="44" fill="none" stroke="rgb(var(--accent))" strokeWidth="7" strokeLinecap="round" strokeDasharray={276.5} strokeDashoffset={276.5 * (1 - pct)} style={{ transition: 'stroke-dashoffset 1s linear', filter: 'drop-shadow(0 0 6px rgb(var(--accent)))' }} /></svg>
          <div className="absolute inset-0 grid place-items-center text-center"><div><p className="font-display text-2xl font-bold tabular-nums" role="timer" aria-live="off">{mm}:{ss}</p><p className="text-[10px] uppercase tracking-widest text-muted">{mode === 'Pomodoro' ? phase : 'played'}</p></div></div>
        </div>
        <div className="space-y-2">
          <div className="flex gap-2"><button className="btn" onClick={start}>{running ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Start</>}</button><button className="btn-ghost" onClick={() => reset()}><RotateCcw size={14} /> Reset</button></div>
          {mode === 'Gaming session' && <label className="flex items-center gap-2 text-xs text-muted">Break reminder every <select aria-label="Reminder interval" className="input w-20 py-0.5" value={remindEvery} onChange={(e) => setRemindEvery(+e.target.value)}>{[30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m}m</option>)}</select></label>}
          <p className="text-[10px] text-muted">Browser notifications {('Notification' in window && Notification.permission === 'granted') ? 'on ✓' : 'will be requested on start'}</p>
        </div>
      </div>
    </>
  )
}

export function Snippets() {
  const { snippets, add, remove } = useData(); const [label, setLabel] = useState(''); const [text, setText] = useState(''); const [copied, setCopied] = useState<string | null>(null)
  return (
    <>
      <form className="mb-3 grid grid-cols-[1fr_2fr_auto] gap-2" onSubmit={(e) => { e.preventDefault(); if (!text) return; add('snippets', { id: newId(), label: label || text.slice(0, 20), text }); setLabel(''); setText('') }}>
        <input className="input" aria-label="Label" placeholder="Label" value={label} onChange={(e) => setLabel(e.target.value)} /><input className="input font-mono" aria-label="Snippet text" placeholder="Server IP, command, gamertag…" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn" aria-label="Save snippet"><Plus size={14} /></button>
      </form>
      <ul className="space-y-1.5">{snippets.map((s) => (
        <li key={s.id} className="group flex items-center gap-2 rounded-lg bg-fg/5 px-2 py-1.5">
          <span className="w-24 shrink-0 truncate text-xs font-semibold">{s.label}</span><code className="min-w-0 flex-1 truncate text-xs text-muted">{s.text}</code>
          <button className="icon-btn" aria-label={`Copy ${s.label}`} onClick={() => { navigator.clipboard.writeText(s.text); setCopied(s.id); setTimeout(() => setCopied(null), 1200) }}>{copied === s.id ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}</button>
          <button className="icon-btn opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label={`Delete ${s.label}`} onClick={() => remove('snippets', s.id)}><Trash2 size={13} /></button>
        </li>))}</ul>
    </>
  )
}

export function Countdowns() {
  const { countdowns, add, remove } = useData(); useNow(60_000)
  const [label, setLabel] = useState(''); const [target, setTarget] = useState('')
  return (
    <>
      <form className="mb-3 grid grid-cols-[1fr_auto_auto] gap-2" onSubmit={(e) => { e.preventDefault(); if (!label || !target) return; add('countdowns', { id: newId(), label, target, created: Date.now() }); setLabel(''); setTarget('') }}>
        <input className="input" aria-label="Countdown label" placeholder="GTA VI launch, exam…" value={label} onChange={(e) => setLabel(e.target.value)} /><input type="datetime-local" aria-label="Target date" className="input w-48" value={target} onChange={(e) => setTarget(e.target.value)} /><button className="btn" aria-label="Add countdown"><Plus size={14} /></button>
      </form>
      <ul className="space-y-3">{countdowns.map((c) => {
        const total = +new Date(c.target) - c.created; const pct = Math.min(100, Math.max(0, ((Date.now() - c.created) / total) * 100))
        return (
          <li key={c.id} className="group">
            <div className="flex items-baseline gap-2 text-sm"><span className="font-semibold">{c.label}</span><span className="ml-auto font-display text-xs font-bold text-accent">{countdown(c.target)}</span><button className="icon-btn opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label={`Delete ${c.label}`} onClick={() => remove('countdowns', c.id)}><Trash2 size={12} /></button></div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-fg/10" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={`${c.label} progress`}><div className="h-full rounded-full bg-gradient-to-r from-accent2 to-accent shadow-neon" style={{ width: `${pct}%` }} /></div>
          </li>
        )
      })}</ul>
      {!countdowns.length && <p className="text-center text-sm text-muted">No countdowns yet.</p>}
    </>
  )
}

const started = Date.now()
export function SystemInfo() {
  const now = useNow(); const [online, setOnline] = useState(navigator.onLine); const [bat, setBat] = useState<{ level: number; charging: boolean } | null>(null)
  useEffect(() => { const on = () => setOnline(true), off = () => setOnline(false); addEventListener('online', on); addEventListener('offline', off); return () => { removeEventListener('online', on); removeEventListener('offline', off) } }, [])
  useEffect(() => { (navigator as any).getBattery?.().then((b: any) => { const u = () => setBat({ level: b.level, charging: b.charging }); u(); b.addEventListener('levelchange', u); b.addEventListener('chargingchange', u) }) }, [])
  const up = Math.floor((+now - started) / 1000)
  const cells: [React.ReactNode, string, string][] = [
    [online ? <Wifi className="text-emerald-400" size={18} /> : <WifiOff className="text-rose-400" size={18} />, online ? 'Online' : 'Offline', 'Network'],
    [bat?.charging ? <BatteryCharging className="text-accent" size={18} /> : <Battery size={18} />, bat ? `${Math.round(bat.level * 100)}%` : 'N/A', 'Battery'],
    ['🕒', now.toLocaleTimeString('en-GB'), 'Local time'],
    ['⏲️', `${Math.floor(up / 3600)}h ${Math.floor((up % 3600) / 60)}m ${up % 60}s`, 'Session uptime'],
  ]
  return <ul className="grid grid-cols-2 gap-2">{cells.map(([i, v, l]) => <li key={l} className="flex items-center gap-2 rounded-xl bg-fg/5 p-2.5"><span aria-hidden>{i}</span><div><p className="text-sm font-semibold tabular-nums">{v}</p><p className="text-[10px] text-muted">{l}</p></div></li>)}</ul>
}

const dayKey = (offset = 0) => new Date(Date.now() - offset * 864e5).toISOString().slice(0, 10)
const streak = (days: string[]) => { let n = 0; const set = new Set(days); let i = set.has(dayKey()) ? 0 : 1; while (set.has(dayKey(i))) { n++; i++ } return n }
export function Habits() {
  const { habits, add, upsert, remove } = useData(); const [name, setName] = useState('')
  const week = Array.from({ length: 7 }, (_, i) => dayKey(6 - i))
  return (
    <>
      <form className="mb-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!name) return; add('habits', { id: newId(), name, days: [] }); setName('') }}><input className="input" aria-label="New habit" placeholder="New habit…" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn" aria-label="Add habit"><Plus size={14} /></button></form>
      <table className="w-full text-sm"><thead><tr><th className="sr-only">Habit</th>{week.map((d) => <th key={d} className="text-[10px] font-normal text-muted">{new Date(d).toLocaleDateString('en-GB', { weekday: 'narrow' })}</th>)}<th className="text-[10px] font-normal text-muted">🔥</th><th /></tr></thead>
        <tbody>{habits.map((h) => (
          <tr key={h.id} className="group"><td className="max-w-[8rem] truncate py-1 pr-2">{h.name}</td>
            {week.map((d) => { const on = h.days.includes(d); return <td key={d} className="text-center"><button aria-label={`${h.name} on ${d}`} aria-pressed={on} onClick={() => upsert('habits', h.id, { days: on ? h.days.filter((x) => x !== d) : [...h.days, d] })} className={cn('h-5 w-5 rounded-md border transition', on ? 'border-accent bg-accent shadow-neon' : 'border-line/60 hover:border-accent')} /></td> })}
            <td className="text-center font-display text-xs font-bold text-accent">{streak(h.days)}</td>
            <td><button className="icon-btn opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label={`Delete ${h.name}`} onClick={() => remove('habits', h.id)}><Trash2 size={12} /></button></td></tr>
        ))}</tbody></table>
    </>
  )
}
