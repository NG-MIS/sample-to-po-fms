// Where you are, as a trail of steps: "Material lists › Primary fabric list › CAD-2".
// Every step but the last is a button that takes you back to it.
//   steps - [{ label, onClick }]; the last one is where you are now
export default function Trail({ steps }) {
  if (!steps || steps.length < 2) return null
  return (
    <nav className="trail" aria-label="You are here" data-trail>
      {steps.map((step, index) =>
        index === steps.length - 1 ? (
          <span key={index} className="trail-here" aria-current="page">
            {step.label}
          </span>
        ) : (
          <span key={index} className="trail-step">
            <button type="button" className="link" onClick={step.onClick}>
              {step.label}
            </button>
            <span aria-hidden="true"> › </span>
          </span>
        ),
      )}
    </nav>
  )
}
