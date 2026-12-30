import { useEffect, useSyncExternalStore } from 'react'
import { clearNotice, readNotice, watchNotice } from '../lib/notice.js'

const STAYS = 8000 // milliseconds a message stays, unless the pointer rests on it

// The one place every "saved" message of the app is shown: a small green strip on top of the
// screen, over any open box, so it is seen wherever the person is working. It goes by itself
// after a few seconds, when the next message comes, or with its ✕.
export default function Notice() {
  const notice = useSyncExternalStore(watchNotice, readNotice)
  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(clearNotice, STAYS)
    return () => clearTimeout(timer)
  }, [notice])
  if (!notice) return null
  return (
    <div className="notice-strip" role="status" data-notice key={notice.at}>
      <span className="notice-tick" aria-hidden="true">
        ✓
      </span>
      <span className="notice-text">{notice.text}</span>
      <button type="button" className="notice-close" aria-label="Close the message" onClick={clearNotice}>
        ✕
      </button>
    </div>
  )
}
