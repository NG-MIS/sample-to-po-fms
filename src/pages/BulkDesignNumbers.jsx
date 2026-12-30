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

// Design numbers for many samples at once (authority All). Every sample that can get one has
// an empty box: a number is typed straight into it. Only the rows with a number typed are
// saved; an empty row is left as it is. Nothing is saved until "Assign" is pressed and
// confirmed, and then all of them are saved together or none.
//   data   - everything loaded; its samples say which design numbers are taken
//   onDone - called with how many were given
export default function BulkDesignNumbers({ data, lookups, onClose, onDone }) {
  const rows = useMemo(() => data.samples.filter(canGetDesignNumber).sort((a, b) => collator.compare(a.sample_no, b.sample_no)), [data])
  const taken = useMemo(() => new Set(data.samples.map((sample) => (sample.design_no ?? '').toLowerCase()).filter(Boolean)), [data])
  const [next, setNext] = useState(null) // the next free number of the series, shown as a help; '' when none is set
  const [typed, setTyped] = useState({}) // sample id -> the design number typed for it
  const [search, setSearch] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    fetchNextDesignNumber()
      .then((value) => alive && setNext(value))
      .catch(() => alive && setNext(''))
    return () => {
      alive = false
    }
  }, [])

  // The rows that will be saved: those with a design number typed, also when a search hides them.
  const filled = rows.filter((sample) => tidy(typed[sample.id]))

  const q = search.trim().toLowerCase()
  const shown = q
    ? rows.filter((sample) => [sample.sample_no, lookups.person.get(sample.designer_id), lookups.productType.get(sample.product_type_id), stageOf(sample)].some((text) => (text ?? '').toLowerCase().includes(q)))
    : rows

  // Says what is wrong with the numbers, or '' when they can be saved.
  const problem = () => {
    if (filled.length === 0) return 'Type at least one design number.'
    const seen = new Map()
    for (const sample of filled) {
      const number = tidy(typed[sample.id])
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
      const items = filled.map((sample) => ({ sample_id: sample.id, design_no: tidy(typed[sample.id]) }))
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
      dirty={filled.length > 0}
      width={980}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="button" className="btn btn--primary" data-bulk-assign disabled={busy || filled.length === 0} onClick={ask}>
            {busy ? 'Assigning…' : `Assign ${filled.length} design ${filled.length === 1 ? 'number' : 'numbers'}`}
          </button>
        </>
      )}
    >
      <div data-bulk-design>
        <div className="bulk-design-top">
          <input type="search" className="input" aria-label="Search the samples" placeholder="Search sample, designer, product type, stage…" value={search} onChange={(event) => setSearch(event.target.value)} />
          <span className="hint" data-bulk-count>
            {filled.length} of {rows.length} filled
            {next ? `. Next free number: ${next}` : next === '' ? '. No starting design number is set in Masters' : ''}
          </span>
          <InfoTip>
            Every sample that has no design number and is not rejected, whatever its stage. Type the design number straight into the row. Only the rows with a
            number typed are saved; a row left empty stays as it is. Nothing is saved until you press Assign and confirm. A design number cannot be changed or
            taken back afterwards.
          </InfoTip>
        </div>
        {rows.length === 0 ? (
          <p className="hint">No sample is waiting for a design number.</p>
        ) : (
          <div className="table-scroll bulk-design-scroll">
            <table className="cad-table material-table" data-bulk-table>
              <thead>
                <tr>
                  <th>SAMPLE NO</th>
                  <th>DESIGNER</th>
                  <th>PRODUCT TYPE</th>
                  <th>STAGE</th>
                  <th>DESIGN NUMBER</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((sample, index) => {
                  return (
                    <tr key={sample.id} data-bulk-row={sample.sample_no} className={index % 2 ? 'row--alt' : undefined}>
                      <td>
                        <strong>{sample.sample_no}</strong>
                      </td>
                      <td>{lookups.person.get(sample.designer_id) ?? ''}</td>
                      <td>{lookups.productType.get(sample.product_type_id) ?? ''}</td>
                      <td>{stageOf(sample)}</td>
                      <td>
                        <input
                          className="input bulk-design-number"
                          data-no-calc
                          maxLength={40}
                          aria-label={`Design number of ${sample.sample_no}`}
                          value={typed[sample.id] ?? ''}
                          onChange={(event) => setTyped((previous) => ({ ...previous, [sample.id]: event.target.value }))}
                        />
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
          title={`Give ${filled.length} ${filled.length === 1 ? 'sample its design number' : 'samples their design numbers'}?`}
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
