import { useState } from 'react'
import { createPortal } from 'react-dom'
import InfoTip from './InfoTip.jsx'

// What a tab is for, kept behind an "i" button so the screen shows only live
// information. The button sits beside the name of the screen; on a screen with
// no heading it sits where the note is written.
export default function TabNote({ children }) {
  // set once this note is on the page, so the row of tabs can be looked for
  const [anchor, setAnchor] = useState(null)
  const slot = anchor ? document.querySelector('.page-title .tab-note-slot') : null
  const note = (
    <span className="tab-note" data-tab-note>
      <InfoTip>{children}</InfoTip>
    </span>
  )
  return (
    <>
      <span ref={setAnchor} hidden />
      {anchor && (slot ? createPortal(note, slot) : note)}
    </>
  )
}
