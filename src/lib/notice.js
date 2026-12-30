// The short green message shown after something was saved ("LB-2001 sent to CAD.").
// Any screen or box calls notify(words); the Notice component, mounted once for the whole
// app, shows the latest one. Keep the words short: what was done, and to what.
let current = null
const listeners = new Set()
const tell = () => listeners.forEach((listener) => listener())

export function notify(text) {
  if (!text || typeof text !== 'string') return
  current = { text, at: Date.now() + Math.random() }
  tell()
}
export function clearNotice() {
  if (!current) return
  current = null
  tell()
}
export const readNotice = () => current
export function watchNotice(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
