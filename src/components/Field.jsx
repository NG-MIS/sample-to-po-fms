import InfoTip from './InfoTip.jsx'

// A labelled form row. Used by every form so labels, hints and errors look the same.
//   hint - how to fill it: kept behind a small "i" button beside the label
//   note - something about what is in the box right now: stays visible under it
export function Field({ label, htmlFor, required = false, hint, note, error, children }) {
  return (
    <div className="field">
      <div className="field-head">
        <label className="field-label" htmlFor={htmlFor}>
          {label}
          {required && <span className="field-required"> *</span>}
        </label>
        <InfoTip>{hint}</InfoTip>
      </div>
      {children}
      {error ? <p className="hint error-text">{error}</p> : note ? <p className="hint">{note}</p> : null}
    </div>
  )
}

// A tick box with its label on the same line.
export function Tick({ id, label, checked, onChange, disabled = false, hint }) {
  return (
    <div className="field">
      <label className="tick" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span>{label}</span>
        <InfoTip>{hint}</InfoTip>
      </label>
    </div>
  )
}

// Coloured label for yes/no values in tables.
export function Badge({ on, onText, offText }) {
  return <span className={`badge ${on ? 'badge--on' : 'badge--off'}`}>{on ? onText : offText}</span>
}
