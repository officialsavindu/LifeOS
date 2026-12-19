import { useSettings } from '../store/settings'
export type OpenMode = 'same' | 'new' | 'background'
export function openUrl(url: string, mode: OpenMode = useSettings.getState().openMode) {
  if (mode === 'same') { location.href = url; return }
  const w = window.open(url, '_blank', 'noopener')
  if (mode === 'background') { w?.blur(); window.focus() } // browsers may still focus the new tab; Ctrl/middle-click is the reliable way
}
/** Try an app protocol (steam://, discord://, spotify:) then fall back to the web URL if the page never lost focus. */
export function launch(url: string, appUrl?: string, mode?: OpenMode) {
  if (!appUrl || !useSettings.getState().preferApp) return openUrl(url, mode)
  let left = false
  const onBlur = () => (left = true)
  window.addEventListener('blur', onBlur, { once: true })
  const iframe = Object.assign(document.createElement('iframe'), { src: appUrl, style: 'display:none' })
  document.body.appendChild(iframe)
  setTimeout(() => { iframe.remove(); window.removeEventListener('blur', onBlur); if (!left && document.visibilityState === 'visible') openUrl(url, mode) }, 1200)
}
