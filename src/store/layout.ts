import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Layout } from 'react-grid-layout'
import { PRESETS, WIDGETS, MINIMAL_ONLY, type PresetId } from '../widgets/registry'
type PresetState = { layout: Layout[]; hidden: string[] }
type St = {
  preset: PresetId; presets: Record<PresetId, PresetState>; locked: boolean
  setPreset: (p: PresetId) => void; saveLayout: (l: Layout[]) => void; toggleHidden: (id: string) => void; toggleLock: () => void; resetPreset: () => void
}
const fresh = () => Object.fromEntries(Object.entries(PRESETS).map(([k, v]) => [k, { layout: v.layout(), hidden: k === 'minimal' ? Object.keys(WIDGETS).filter((w) => !MINIMAL_ONLY.includes(w)) : [] }])) as Record<PresetId, PresetState>
export const useLayout = create<St>()(persist((set) => ({
  preset: 'gaming', presets: fresh(), locked: false,
  setPreset: (preset) => set({ preset }),
  saveLayout: (layout) => set((s) => ({ presets: { ...s.presets, [s.preset]: { ...s.presets[s.preset], layout } } })),
  toggleHidden: (id) => set((s) => { const p = s.presets[s.preset]; const hidden = p.hidden.includes(id) ? p.hidden.filter((h) => h !== id) : [...p.hidden, id]; return { presets: { ...s.presets, [s.preset]: { ...p, hidden } } } }),
  toggleLock: () => set((s) => ({ locked: !s.locked })),
  resetPreset: () => set((s) => ({ presets: { ...s.presets, [s.preset]: fresh()[s.preset] } })),
}), { name: 'lifeos-layout', version: 1 }))
