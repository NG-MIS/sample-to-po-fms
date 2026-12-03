import HoverCard from './HoverCard.jsx'

// A small "i" button that holds a line of help. The help shows while the mouse
// rests on the button, or after a tap or a Tab onto it, so the screen itself
// stays free of instructions.
export default function InfoTip({ children, className = '', ...rest }) {
  if (!children) return null
  return (
    <HoverCard content={<span data-info-card>{children}</span>} label="Information">
      <button type="button" className={`info-tip ${className}`} aria-label="Information" {...rest}>
        <span aria-hidden="true">i</span>
      </button>
      <span className="sr-only" data-info>
        {children}
      </span>
    </HoverCard>
  )
}
