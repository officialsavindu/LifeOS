export type IcsEvent = { title: string; date: string; description?: string; url?: string }
const d8 = (d: string) => d.slice(0, 10).replace(/-/g, '')
const esc = (s = '') => s.replace(/[\\;,]/g, (m) => '\\' + m).replace(/\n/g, '\\n')
export function buildIcs(events: IcsEvent[]) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const body = events.map((e, i) => {
    const end = new Date(new Date(e.date).getTime() + 864e5).toISOString()
    return ['BEGIN:VEVENT', `UID:${d8(e.date)}-${i}-${Math.random().toString(36).slice(2)}@lifeos`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d8(e.date)}`, `DTEND;VALUE=DATE:${d8(end)}`, `SUMMARY:${esc(e.title)}`, e.description ? `DESCRIPTION:${esc(e.description)}` : '', e.url ? `URL:${e.url}` : '', 'BEGIN:VALARM', 'TRIGGER:-PT12H', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'END:VALARM', 'END:VEVENT'].filter(Boolean).join('\r\n')
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LifeOS//Geek Calendar//EN', 'CALSCALE:GREGORIAN', ...body, 'END:VCALENDAR'].join('\r\n')
}
export function downloadIcs(events: IcsEvent[], name = 'lifeos-event') {
  const url = URL.createObjectURL(new Blob([buildIcs(events)], { type: 'text/calendar' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${name.replace(/\W+/g, '-').toLowerCase()}.ics` })
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
