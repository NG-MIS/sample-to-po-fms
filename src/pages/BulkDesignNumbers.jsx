import { useEffect, useMemo, useState } from 'react'
import InfoTip from '../components/InfoTip.jsx'
import Modal, { ConfirmDialog } from '../components/Modal.jsx'
import { friendlyError } from '../lib/format.js'
import { callSampleAction, canGetDesignNumber, decisionLabel, fetchNextDesignNumber } from '../lib/sampleData.js'

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
const FORMAT = /^[A-Za-z0-9][A-Za-z0-9 ./_-]*$/
const tidy = (value) => (value ?? '').trim().replace(/\s+/g, ' ')

// Where a sample stands, in a few words.
const stageOf = (sample) => {
  if (sample.approvals.final) return `Final approval ${decisionLabel(sample.approvals.final)}`
  if (sample.approvals.initial) return `Initial approval ${decisionLabel(sample.approvals.initial)}`
  return 'No approval yet'
}

// Design numbers for many samples at once (authority All). The samples ticked get the next
// free numbers in a run, in the order of their sample numbers; any number can be typed over.
// Nothing is saved until "Assign" is pressed and confirmed, and then all of them are saved
// together or none.
//   data   - everything loaded; its samples say which design numbers are taken
//   onDone - called with how many were given
export default function BulkDesignNumbers({ data, lookups, onClose, onDone }) {
  const rows = useMemo(() => data.samples.filter(canGetDesignNumber).sort((a, b) => collator.compare(a.sample_no, b.sample_no)), [data])
  const taken = useMemo(() => new Set(data.samples.map((sample) => (sample.design_no ?? '').toLowerCase()).filter(Boolean)), [data])
  const [next, setNext] = useState(null) // the next free number of the series; '' when none is set
  const [ticked, setTicked] = useState(() => new Set())
  const [typed, setTyped] = useState({}) // sample id -> a number typed over the suggested one
  const [search, setSearch] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    fetchNextDesignNumber()
      .then((value) => alive && setNext(value))
      .catch((failure) => {
        if (!alive) return
        setNext('')
        setError(friendlyError(failure))
      })
    return () => {
      alive = false
    }
  }, [])

  // The number each ticked sample gets: what was typed for it, else the next free number of
  // the run. The run passes over numbers already used by a design and numbers typed here.
  const numbers = useMemo(() => {
    const out = new Map()
    const own = new Set()
    rows.forEach((sample) => {
      if (ticked.has(sample.id) && tidy(typed[sample.id])) own.add(tidy(typed[sample.id]).toLowerCase())
    })
    let cursor = /^\d+$/.test(next ?? '') ? Number(next) : null
    rows.forEach((sample) => {
      if (!ticked.has(sample.id)) return
      const mine = tidy(typed[sample.id])
      if (mine) return out.set(sample.id, mine)
      if (cursor === null) return out.set(sample.id, '')
      while (taken.has(String(cursor)) || own.has(String(cursor))) cursor += 1
      out.set(sample.id, String(cursor))
      cursor += 1
    })
    return out
  }, [rows, ticked, typed, next, taken])

  const q = search.trim().toLowerCase()
  const shown = q
    ? rows.filter((sample) => [sample.sample_no, lookups.person.get(sample.designer_id), lookups.productType.get(sample.product_type_id), stageOf(sample)].some((text) => (text ?? '').toLowerCase().includes(q)))
    : rows
  const allShownTicked = shown.length > 0 && shown.every((sample) => ticked.has(sample.id))
  const tick = (ids, on) =>
    setTicked((previous) => {
      const set = new Set(previous)
      ids.forEach((id) => (on ? set.add(id) : set.delete(id)))
      return set
    })

  const backToRun = (id) =>
    setTyped((previous) => {
      const rest = { ...previous }
      delete rest[id]
      return rest
    })

  // Says what is wrong with the numbers, or '' when they can be saved.
  const problem = () => {
    if (ticked.size === 0) return 'Tick at least one sample.'
    const seen = new Map()
    for (const sample of rows) {
      if (!ticked.has(sample.id)) continue
      const number = numbers.get(sample.id)
      if (!number) return `Type the design number of ${sample.sample_no}. The starting design number is not set in Masters, under Numbering, so nothing can be suggested.`
      if (number.length > 40) return `${sample.sample_no}: a design number can be at most 40 characters long.`
      if (!FORMAT.test(number)) return `${sample.sample_no}: a design number can have letters, numbers, spaces, dashes, dots and slashes only.`
      if (taken.has(number.toLowerCase())) return `${sample.sample_no}: design number ${number} is already used by another design.`
      if (seen.has(number.toLowerCase())) return `Design number ${number} is given twice here: to ${seen.get(number.toLowerCase())} and to ${sample.sample_no}.`
      seen.set(number.toLowerCase(), sample.sample_no)
    }
    return ''
  }

  const ask = () => {
    const wrong = problem()
    setError(wrong)
    if (!wrong) setConfirming(true)
  }
  const save = async () => {
    setConfirming(false)
    setBusy(true)
    setError('')
    try {
      const items = rows.filter((sample) => ticked.has(sample.id)).map((sample) => ({ sample_id: sample.id, design_no: numbers.get(sample.id) }))
      const given = await callSampleAction('assign_design_numbers_in_bulk', { p_items: items })
      await onDone(given ?? items.length)
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Assign design numbers in bulk"
      onClose={onClose}
      dirty={ticked.size > 0}
      width={980}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="button" className="btn btn--primary" data-bulk-assign disabled={busy || next === null || ticked.size === 0} onClick={ask}>
            {busy ? 'Assigning…' : `Assign ${ticked.size} design ${ticked.size === 1 ? 'number' : 'numbers'}`}
          </button>
        </>
      )}
    >
      <div data-bulk-design>
        <div className="bulk-design-top">
          <input type="search" className="input" aria-label="Search the samples" placeholder="Search sample, designer, product type, stage…" value={search} onChange={(event) => setSearch(event.target.value)} />
          <span className="hint" data-bulk-count>
            {ticked.size} of {rows.length} ticked
            {next ? `. Next free number: ${next}` : next === '' ? '. No starting design number is set in Masters' : ''}
          </span>
          <InfoTip>
            Every sample that has no design number and is not rejected, whatever its stage. Tick the ones to number: they get the next free numbers in a run, in
            the order of their sample numbers, passing over numbers already used. Type over a number to give your own. Nothing is saved until you press Assign
            and confirm. A design number cannot be changed or taken back afterwards.
          </InfoTip>
        </div>
        {rows.length === 0 ? (
          <p className="hint">No sample is waiting for a design number.</p>
        ) : (
          <div className="table-scroll bulk-design-scroll">
            <table className="cad-table material-table" data-bulk-table>
              <thead>
                <tr>
                  <th>
                    <input type="checkbox" aria-label={q ? 'Tick every sample found' : 'Tick every sample'} checked={allShownTicked} onChange={(event) => tick(shown.map((sample) => sample.id), event.target.checked)} />
                  </th>
                  <th>SAMPLE NO</th>
                  <th>DESIGNER</th>
                  <th>PRODUCT TYPE</th>
                  <th>STAGE</th>
                  <th>DESIGN NUMBER</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((sample, index) => {
                  const on = ticked.has(sample.id)
                  const own = tidy(typed[sample.id])
                  return (
                    <tr key={sample.id} data-bulk-row={sample.sample_no} className={index % 2 ? 'row--alt' : undefined}>
                      <td>
                        <input type="checkbox" aria-label={`Give ${sample.sample_no} a design number`} checked={on} onChange={(event) => tick([sample.id], event.target.checked)} />
                      </td>
                      <td>
                        <strong>{sample.sample_no}</strong>
                      </td>
                      <td>{lookups.person.get(sample.designer_id) ?? ''}</td>
                      <td>{lookups.productType.get(sample.product_type_id) ?? ''}</td>
                      <td>{stageOf(sample)}</td>
                      <td>
                        {on ? (
                          <input
                            className="input bulk-design-number"
                            data-no-calc
                            maxLength={40}
                            aria-label={`Design number of ${sample.sample_no}`}
                            // while a number is being typed the box shows exactly what is typed, also when
                            // it is empty for a moment; left empty, it goes back to the run
                            value={typed[sample.id] !== undefined ? typed[sample.id] : (numbers.get(sample.id) ?? '')}
                            onChange={(event) => setTyped((previous) => ({ ...previous, [sample.id]: event.target.value }))}
                            onBlur={() => {
                              if (!tidy(typed[sample.id])) backToRun(sample.id)
                            }}
                          />
                        ) : (
                          <span className="hint">—</span>
                        )}
                        {on && own && (
                          <button type="button" className="link" onClick={() => backToRun(sample.id)}>
                            Use the run
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}
      </div>
      {confirming && (
        <ConfirmDialog
          title={`Give ${ticked.size} ${ticked.size === 1 ? 'sample its design number' : 'samples their design numbers'}?`}
          message="A design number cannot be changed or taken back afterwards. They are saved together: if one is refused, none is given."
          confirmLabel="Assign"
          cancelLabel="Not yet"
          onCancel={() => setConfirming(false)}
          onConfirm={save}
        />
      )}
    </Modal>
  )
}
