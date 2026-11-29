import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// A small box of details that shows while the mouse rests on something, or
// while it has the keyboard focus. It never takes a click: what is under it
// keeps working as before, and on a touch screen it simply does not show.
//   content - what the box shows; nothing is shown when this is empty
//   label   - said to screen readers as the name of the box
export default function HoverCard({ content, label, children }) {
  const anchorRef = useRef(null)
  const panelRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(null)

  useLayoutEffect(() => {
    if (!open) return
    const anchor = anchorRef.current?.getBoundingClientRect()
    const panel = panelRef.current
    if (!anchor || !panel) return
    const width = panel.offsetWidth
    const height = panel.offsetHeight
    const left = Math.max(8, Math.min(anchor.left + anchor.width / 2 - width / 2, window.innerWidth - width - 8))
    const below = anchor.bottom + 6
    const top = below + height > window.innerHeight - 8 && anchor.top - 6 - height >= 8 ? anchor.top - 6 - height : below
    setPosition({ left, top })
  }, [open])

  if (!content) return children
  const show = () => setOpen(true)
  const hide = () => {
    setOpen(false)
    setPosition(null)
  }
  return (
    <span className="hover-anchor" ref={anchorRef} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      {children}
      {open &&
        createPortal(
          <div ref={panelRef} className="hover-card" role="tooltip" aria-label={label} data-hover-card style={position ?? { visibility: 'hidden' }}>
            {content}
          </div>,
          document.body,
        )}
    </span>
  )
}
