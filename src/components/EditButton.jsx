// The Edit sign used everywhere in the app: a small gear. Hovering shows "Edit";
// `label` names what it edits for screen readers (for example "Edit LB-2466").
// `inBar` is the one at the right end of a sample bar, which pushes itself to the edge.
export default function EditButton({ onClick, label = 'Edit', inBar = false, disabled = false, ...rest }) {
  return (
    <button type="button" className={inBar ? 'icon-gear' : 'icon-gear icon-gear--row'} aria-label={label} title="Edit" disabled={disabled} onClick={onClick} data-edit-button {...rest}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3.2" />
        <path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.5-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.6 7.6 0 0 0 7 6.5l-2.4-1-2 3.5 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.5 2.4-1a7.6 7.6 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.5z" />
      </svg>
    </button>
  )
}
