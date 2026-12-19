import { useMemo, useRef } from 'react'
import { Responsive, WidthProvider, type Layout } from 'react-grid-layout'
import { useLayout } from '../store/layout'
import { useUI } from '../store/ui'
import { WIDGETS } from '../widgets/registry'
import { WidgetCard } from './ui'

const RGL = WidthProvider(Responsive)
export function Grid() {
  const { preset, presets, saveLayout, locked, toggleHidden } = useLayout(); const edit = useUI((s) => s.edit)
  const bp = useRef('lg')
  const { layout, hidden } = presets[preset]
  const visible = Object.keys(WIDGETS).filter((id) => !hidden.includes(id))
  const lg: Layout[] = useMemo(() => visible.map((id) => layout.find((l) => l.i === id) ?? { i: id, x: 0, y: 999, w: 4, h: 8, minW: 2, minH: 3 }), [layout, visible.join()]) // eslint-disable-line
  const canEdit = edit && !locked
  return (
    <>
      {edit && hidden.length > 0 && (
        <div className="glass flex flex-wrap items-center gap-2 rounded-xl p-3 text-xs"><span className="label mb-0">Hidden widgets — click to show:</span>
          {hidden.map((id) => <button key={id} className="chip" onClick={() => toggleHidden(id)}>{WIDGETS[id]?.icon} {WIDGETS[id]?.title}</button>)}</div>
      )}
      {edit && locked && <p className="text-center text-xs text-amber-300">Layout is locked — unlock it to drag or resize.</p>}
      <RGL className="-mx-2.5" layouts={{ lg }} breakpoints={{ lg: 1200, md: 900, sm: 600, xs: 0 }} cols={{ lg: 12, md: 8, sm: 4, xs: 1 }} rowHeight={34} margin={[14, 14]}
        isDraggable={canEdit} isResizable={canEdit} draggableHandle=".drag-handle" compactType="vertical" useCSSTransforms
        onBreakpointChange={(b) => (bp.current = b)} onLayoutChange={(cur) => { if (bp.current === 'lg' && canEdit) saveLayout([...cur, ...layout.filter((l) => hidden.includes(l.i))]) }}>
        {visible.map((id) => { const W = WIDGETS[id]; return <div key={id} tabIndex={-1}><WidgetCard id={id} title={W.title} icon={W.icon} section={W.section}><W.Comp /></WidgetCard></div> })}
      </RGL>
    </>
  )
}
