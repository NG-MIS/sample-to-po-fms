import { useSearchParams } from 'react-router-dom'

// A row of tabs, each with an optional count of what is waiting in it.
//   tabs: [{ key, label, count }]
//   sub:  a second, smaller row of tabs inside one tab of the screen
//   settled: false while the screen is still loading, so nothing is said too early
// When a link asks for a tab that this person does not have, a plain line says so.
export default function Tabs({ tabs, value, onChange, label = 'Views', sub = false, settled = true }) {
  const [params] = useSearchParams()
  const asked = sub ? null : params.get('tab')
  const notMine = settled && asked && !tabs.some((tab) => tab.key === asked)
  return (
    <>
    <div className={sub ? 'subtabs' : 'tabs'} role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={tab.key === value}
          className={`tab ${tab.key === value ? 'tab--on' : ''}`}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}
          {tab.count !== undefined && <span className="tab-count">{tab.count}</span>}
        </button>
      ))}
    </div>
    {notMine && (
      <p className="access-note" role="status" data-tab-not-mine>
        The tab this link opens is not available with your access, so “{tabs.find((tab) => tab.key === value)?.label ?? 'this tab'}” is shown instead.
      </p>
    )}
    </>
  )
}
