import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Popover from './Popover.jsx'
import { useIsPhone } from '../lib/screen.js'

// A row of tabs, each with an optional count of what is waiting in it.
//   tabs: [{ key, label, count }]
//   sub:  a second, smaller row of tabs inside one tab of the screen
//   settled: false while the screen is still loading, so nothing is said too early: the counts
//            show … until then, never a 0 that is not true
// When a link asks for a tab that this person does not have, a plain line says so.
// On a phone a row of more than three tabs would take several lines, so it is shown as one
// button with the name (and count) of the tab that is open; tapping it lists every tab.
export default function Tabs({ tabs, value, onChange, label = 'Views', sub = false, settled = true }) {
  const [params] = useSearchParams()
  const asked = sub ? null : params.get('tab')
  const notMine = settled && asked && !tabs.some((tab) => tab.key === asked)
  const isPhone = useIsPhone()
  const pickerRef = useRef(null)
  const [picking, setPicking] = useState(false)
  const current = tabs.find((tab) => tab.key === value)
  const asPicker = isPhone && !sub && tabs.length > 3
  return (
    <>
    {asPicker ? (
      <div className="tabs tabs--picker">
        <button
          type="button"
          ref={pickerRef}
          className="tab tab--on tab-picker"
          aria-haspopup="listbox"
          aria-expanded={picking}
          aria-label={`${label}: ${current?.label ?? ''}. Tap to choose another`}
          data-tab-picker
          onClick={() => setPicking(true)}
        >
          <span className="tab-picker-name">{current?.label}</span>
          {current?.count !== undefined && <span className="tab-count">{settled ? current.count : '…'}</span>}
          <span className="tab-picker-arrow" aria-hidden="true">
            ▾
          </span>
        </button>
        {picking && (
          <Popover anchorRef={pickerRef} onClose={() => setPicking(false)} matchAnchorWidth className="popover--list">
            <ul className="option-list" role="listbox" aria-label={label}>
              {tabs.map((tab) => (
                <li key={tab.key} role="option" aria-selected={tab.key === value}>
                  <button
                    type="button"
                    className={`option ${tab.key === value ? 'option--on' : ''}`}
                    onClick={() => {
                      setPicking(false)
                      onChange(tab.key)
                    }}
                  >
                    <span>{tab.label}</span>
                    {tab.count !== undefined && <span className="tab-count tab-count--list">{settled ? tab.count : '…'}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </Popover>
        )}
      </div>
    ) : (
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
          {tab.count !== undefined && <span className="tab-count">{settled ? tab.count : '…'}</span>}
        </button>
      ))}
    </div>
    )}
    {notMine && (
      <p className="access-note" role="status" data-tab-not-mine>
        The tab this link opens is not available with your access, so “{tabs.find((tab) => tab.key === value)?.label ?? 'this tab'}” is shown instead.
      </p>
    )}
    </>
  )
}
