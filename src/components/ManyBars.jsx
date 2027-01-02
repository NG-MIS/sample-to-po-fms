// Adding several at once in one box: every entry that is not open is a folded bar.
// A bar opens its entry again (it can be changed until everything is saved) and
// has a cross that takes the entry off.
//   items    - [{ key, label }] one per entry, in order
//   at       - position of the entry that is open
//   noun     - what one entry is called: "vendor", "sample"
//   onOpen(position), onRemove(position)
export default function ManyBars({ items, at, noun, onOpen, onRemove, disabled = false }) {
  if (items.length < 2) return null
  return (
    <ol className="many-bars" data-many-bars aria-label={`The ${items.length} being added`}>
      {items.map((item, position) => (
        <li key={item.key} className={`many-bar ${position === at ? 'many-bar--open' : ''}`} data-many-bar={position + 1}>
          <button type="button" className="many-bar-open" disabled={disabled || position === at} onClick={() => onOpen(position)} title={position === at ? 'Open below' : 'Open this one to change it'}>
            <span className="many-bar-no">{position + 1}</span>
            <span className="many-bar-label">{item.label || `New ${noun}, not filled yet`}</span>
            <span className="many-bar-state">{position === at ? 'Open below' : 'Change'}</span>
          </button>
          <button type="button" className="many-bar-remove" disabled={disabled} aria-label={`Take ${noun} ${position + 1} off`} title="Take this one off" onClick={() => onRemove(position)}>
            ×
          </button>
        </li>
      ))}
    </ol>
  )
}
