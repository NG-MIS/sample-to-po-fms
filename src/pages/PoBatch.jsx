import { useRef, useState } from 'react'
import InfoTip from '../components/InfoTip.jsx'
import Modal from '../components/Modal.jsx'
import { Field } from '../components/Field.jsx'
import { digitsTyped } from '../lib/calc.js'
import { sizeLabel } from '../lib/cad.js'
import { friendlyError, todayLocal } from '../lib/format.js'
import { KIND_LABEL, familyOf, orderableItems, vendorLabel, vendorOfItem } from '../lib/materials.js'
import { callSampleAction } from '../lib/sampleData.js'
import { fullSetsNote, toFullSets } from '../lib/wishlist.js'
import { PoForm } from './PoParts.jsx'

// "Raise all POs" of one list of a wishlist item, when what is left to order is with
// more than one vendor. On top: the design and the wishlist quantity, which can be
// changed (every section is worked out again). Below: one section per vendor; each
// becomes a PO of its own. A section can be removed to raise its PO later.
//   kind          - the list: a PO is either primary or secondary, so one list at a time
//   onSaved(numbers, problem) - the PO numbers raised, and what went wrong if not all were
//   onListChanged - called after a material was marked not required from a section
export function PoBatchForm({ entry, kind, data, onClose, onSaved, onListChanged }) {
  const family = familyOf(kind)
  const sample = entry.sample
  const combination = data.sizeRatios.find((row) => row.id === entry.size_ratio_id)
  const allVendors = family === 'fabric' ? data.fabricVendors : data.accessoryVendors
  // the vendors that still have something to order on this list, in the order of the list
  const vendorIds = [...new Set(orderableItems(entry, family).filter((item) => item.kind === kind).map(vendorOfItem).filter(Boolean))]
  const [qty, setQty] = useState(String(entry.qty))
  const [raisedFrom, setRaisedFrom] = useState(null)
  const [orderDate, setOrderDate] = useState(todayLocal())
  const [removed, setRemoved] = useState([])
  const [carries, setCarries] = useState({}) // what was typed in each section, kept over a reload
  const [nonce, setNonce] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const sections = useRef({})
  const [figures, setFigures] = useState({}) // vendor id -> the pieces its section covers, and the material that holds it back
  const live = vendorIds.filter((id) => !removed.includes(id))
  const code = (id) => allVendors.find((row) => row.id === id)?.code ?? ''
  const qtyChanged = String(entry.qty) !== qty.trim()
  // all POs together cover what the section that covers the fewest allows
  const least = live.map((id) => ({ id, ...figures[id] })).filter((row) => row.covers !== null && row.covers !== undefined).reduce((low, row) => (low === null || row.covers < low.covers ? row : low), null)
  const lotQty = Number(qty) > 0 ? Number(qty) : null

  const typedEverywhere = () => Object.fromEntries(live.filter((id) => sections.current[id]).map((id) => [id, sections.current[id].typed()]))

  const raiseAll = async () => {
    if (!orderDate) return setError('Enter the order date.')
    if (orderDate > todayLocal()) return setError('Order date cannot be in the future.')
    if (!/^\d{1,7}$/.test(qty.trim()) || Number(qty) < 1) return setError('Wishlist qty must be a whole number, 1 or more.')
    if (live.length === 0) return setError('Every section was removed, so there is nothing to raise.')
    // every section is checked before anything is raised
    const problems = live.map((id) => [id, sections.current[id]?.check() ?? '']).filter(([, problem]) => problem)
    if (problems.length > 0) return setError(`Not raised yet. ${problems.map(([id, problem]) => `${code(id)}: ${problem}`).join(' ')}`)
    setBusy(true)
    setError('')
    const numbers = []
    try {
      if (qtyChanged) await callSampleAction('set_wishlist_qty', { p_id: entry.id, p_qty: Number(qty) })
      for (const id of live) numbers.push(await sections.current[id].raise())
      await onSaved(numbers, '')
    } catch (failure) {
      const problem = friendlyError(failure)
      // what was raised before the failure stays raised: say so, and show those POs
      if (numbers.length > 0) return onSaved(numbers, `${numbers.join(', ')} raised. The PO to ${code(live[numbers.length])} was not raised: ${problem}`)
      setError(problem)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={`Raise all POs: ${KIND_LABEL[kind].toLowerCase()} of ${entry.wishlist_no}`}
      onClose={onClose}
      dirty
      width={1280}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="button" className="btn btn--primary" data-raise-all-save disabled={busy || live.length === 0} onClick={raiseAll}>
            {busy ? 'Raising…' : `Raise ${live.length} ${live.length === 1 ? 'PO' : 'POs'}`}
          </button>
        </>
      )}
    >
      <div data-po-batch>
        <dl className="details po-fixed">
          <div>
            <dt>Design no</dt>
            <dd>{sample.design_no ?? '—'}</dd>
          </div>
          <div>
            <dt>Sample</dt>
            <dd>{sample.sample_no}</dd>
          </div>
          <div>
            <dt>Wishlist item</dt>
            <dd>
              {entry.wishlist_no}, {sizeLabel(combination)}
            </dd>
          </div>
          <div>
            <dt>List</dt>
            <dd>{KIND_LABEL[kind]}</dd>
          </div>
        </dl>
        <div className="po-head">
          <Field
            label="Wishlist qty (pcs)"
            htmlFor="po-batch-qty"
            required
            note={`${raisedFrom ? `${fullSetsNote(raisedFrom, combination.pieces_per_set)} ` : ''}${qtyChanged ? `Was ${entry.qty}. Saved on the wishlist item when the POs are raised.` : ''}`}
          >
            <input
              id="po-batch-qty"
              className="input"
              data-no-calc
              inputMode="numeric"
              value={qty}
              onChange={(event) => {
                setQty(digitsTyped(event.target.value))
                setRaisedFrom(null)
              }}
              onBlur={() => {
                const full = String(toFullSets(qty, combination?.pieces_per_set))
                if (full === qty) return
                setRaisedFrom(qty)
                setQty(full)
              }}
            />
          </Field>
          <Field label="Order date" htmlFor="po-batch-date" required>
            <input id="po-batch-date" type="date" className="input" max={todayLocal()} value={orderDate} onChange={(event) => setOrderDate(event.target.value)} />
          </Field>
        </div>
        {least && (
          <div className="po-live" data-po-batch-live>
            <span className="po-live-item">
              <span className="po-live-label">Lot qty</span>
              <strong>{lotQty !== null ? `${lotQty} pcs` : '—'}</strong>
            </span>
            <span className={`po-live-item${lotQty !== null ? (least.covers < lotQty ? ' po-live-item--short' : ' po-live-item--ok') : ''}`}>
              <span className="po-live-label">All {live.length} POs together cover</span>
              <strong>
                {least.covers}
                {lotQty !== null ? ` of ${lotQty}` : ''} pcs
              </strong>
              {lotQty !== null && least.covers < lotQty && (
                <span className="po-live-note">
                  {lotQty - least.covers} pcs less, held back by {least.by} ({code(least.id)})
                </span>
              )}
            </span>
          </div>
        )}
        <InfoTip>
          One section per vendor; each becomes a purchase order of its own, with its own WhatsApp message. Changing the wishlist qty works
          out every section again. Remove a section to raise that PO later: its materials stay pending on the list.
        </InfoTip>

        {live.map((id) => (
          <PoForm
            key={`${id}-${nonce}`}
            ref={(handle) => {
              sections.current[id] = handle
            }}
            batch={{
              qty,
              orderDate,
              heading: vendorLabel(allVendors.find((row) => row.id === id)),
              onRemove: () => setRemoved((previous) => [...previous, id]),
              onFigures: (covers, by) => setFigures((previous) => (previous[id]?.covers === covers && previous[id]?.by === by ? previous : { ...previous, [id]: { covers, by } })),
            }}
            entry={entry}
            family={family}
            vendorId={id}
            ofKind={kind}
            carry={carries[id]}
            data={data}
            onListChanged={async () => {
              // a material was marked not required: keep what was typed, load again
              const typed = typedEverywhere()
              await onListChanged()
              setCarries(typed)
              setNonce((number) => number + 1)
            }}
          />
        ))}

        {removed.filter((id) => vendorIds.includes(id)).length > 0 && (
          <p className="po-batch-removed" data-po-removed>
            Left for later:{' '}
            {removed
              .filter((id) => vendorIds.includes(id))
              .map((id) => (
                <button key={id} type="button" className="btn btn--small" onClick={() => setRemoved((previous) => previous.filter((other) => other !== id))}>
                  {code(id)}: put back
                </button>
              ))}
          </p>
        )}
        {live.length === 0 && <p className="hint">Nothing is left to raise here.</p>}
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}
      </div>
    </Modal>
  )
}
