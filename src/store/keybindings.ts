import { create } from 'zustand'
import { persist } from 'zustand/middleware'
export const useKeybindings = create<{ overrides: Record<string, string>; bind: (id: string, keys: string) => void; reset: (id?: string) => void }>()(persist((set) => ({
  overrides: {},
  bind: (id, keys) => set((s) => ({ overrides: { ...s.overrides, [id]: keys } })),
  reset: (id) => set((s) => { if (!id) return { overrides: {} }; const o = { ...s.overrides }; delete o[id]; return { overrides: o } }),
}), { name: 'lifeos-keybindings' }))
