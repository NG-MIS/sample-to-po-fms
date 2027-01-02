import { useState } from 'react'
import Modal, { ConfirmDialog } from '../components/Modal.jsx'
import { Field } from '../components/Field.jsx'
import { nameMap } from '../lib/data.js'
import { formatDate, formatDateTime, friendlyError, todayLocal } from '../lib/format.js'
import { dueOf } from '../lib/followups.js'
import { notify } from '../lib/notice.js'
import { poLineName, poLookups, poVendor, vendorLabel } from '../lib/materials.js'
import { daysLate, poReceiveStatus, promisedDateOf, PO_RECEIVE_LABEL } from '../lib/receiving.js'
import { PIECE_LABEL, callSampleAction, daysOut } from '../lib/sampleData.js'

// ---------- The follow-up box: the notes so far, and a new note ----------
// The same box for a PO and for a sample piece that is out at a process vendor.
//   title      - heading of the box
//   subject    - what the short success message names (a PO number, a sample number)
//   facts      - [{ label, value }] shown in a strip on top
//   followups  - the notes so far
//   people     - id -> name
//   canAdd     - false once there is nothing more to follow up (received)
//   closedNote - said in place of the form when canAdd is false
//   isAdmin    - authority All can remove a wrong note
//   minDate    - a note cannot be dated before this
//   onAdd(values)  - saves a note; values = { date, remark, promised, next }
//   onRemove(id)   - removes a note
//   onChanged(words) - the screen reads its data again; words = the short message already shown
export function FollowupBox({ title, subject, facts, followups, people, canAdd, closedNote, isAdmin, minDate, onAdd, onRemove, onChanged, onClose }) {
  const today = todayLocal()
  const [date, setDate] = useState(today)
  const [remark, setRemark] = useState('')
  const [promised, setPromised] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState(null)
  const notes = [...followups].sort((a, b) => b.sl_no - a.sl_no)
  const due = dueOf(followups, today)

  const save = async (event) => {
    event.preventDefault()
    if (!date) return setError('Enter the follow-up date.')
    if (date > today) return setError('Follow-up date cannot be in the future.')
    if (minDate && date < minDate) return setError(`Follow-up date cannot be before ${formatDate(minDate)}.`)
    if (!remark.trim()) return setError('Write what the vendor said.')
    if (next && next <= date) return setError('The date to follow up again must be after the follow-up date.')
    setBusy(true)
    setError('')
    try {
      await onAdd({ date, remark: remark.trim(), promised: promised || null, next: next || null })
      notify(`Follow-up added: ${subject}.`)
      await onChanged(`Follow-up added: ${subject}.`)
      onClose()
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }
  const remove = async () => {
    const note = removing
    setRemoving(null)
    setBusy(true)
    setError('')
    try {
      await onRemove(note.id)
      notify(`Follow-up removed: ${subject}.`)
      await onChanged(`Follow-up removed: ${subject}.`)
    } catch (failure) {
      setError(friendlyError(failure))
    }
    setBusy(false)
  }

  return (
    <Modal
      title={title}
      onClose={onClose}
      dirty={remark.trim() !== '' || promised !== '' || next !== ''}
      width={680}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            {canAdd ? 'Cancel' : 'Close'}
          </button>
          {canAdd && (
            <button type="submit" form="followup-form" className="btn btn--primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save follow-up'}
            </button>
          )}
        </>
      )}
    >
      <dl className="details" data-followup-facts>
        {facts
          .filter((fact) => fact.value !== null && fact.value !== undefined && fact.value !== '')
          .map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        <div>
          <dt>Follow up again</dt>
          <dd>
            <span className={`badge badge--${due.badge}`}>{due.label}</span>
          </dd>
        </div>
      </dl>

      <h3 className="section-title section-title--next">Follow-ups so far</h3>
      {notes.length === 0 && <p className="hint">No follow-up has been written yet.</p>}
      {notes.length > 0 && (
        <div className="po-view-scroll">
          <table className="cad-table po-view-table" data-followups>
            <thead>
              <tr>
                <th>DATE</th>
                <th>WHAT THE VENDOR SAID</th>
                <th>NEW PROMISED DATE</th>
                <th>FOLLOW UP AGAIN ON</th>
                <th>ENTERED BY</th>
                {isAdmin && <th aria-label="Remove" />}
              </tr>
            </thead>
            <tbody>
              {notes.map((note) => (
                <tr key={note.id}>
                  <td>{formatDate(note.followup_date)}</td>
                  <td>{note.remark}</td>
                  <td>{formatDate(note.promised_date)}</td>
                  <td>{formatDate(note.next_date)}</td>
                  <td>
                    {people.get(note.created_by) ?? ''}, {formatDateTime(note.created_at)}
                  </td>
                  {isAdmin && (
                    <td>
                      <button type="button" className="btn btn--small" disabled={busy} title="Remove this follow-up (authority All)" onClick={() => setRemoving(note)}>
                        Remove
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canAdd ? (
        <>
          <h3 className="section-title section-title--next">New follow-up</h3>
          <form id="followup-form" className="form-grid" onSubmit={save} noValidate>
            <Field label="Follow-up date" htmlFor="followup-date" required>
              <input id="followup-date" type="date" className="input" min={minDate || undefined} max={today} value={date} onChange={(event) => setDate(event.target.value)} />
            </Field>
            <Field label="Follow up again on" htmlFor="followup-next" hint="The day to call again. It shows as due on the Follow-ups screen from that day.">
              <input id="followup-next" type="date" className="input" value={next} onChange={(event) => setNext(event.target.value)} />
            </Field>
            <div className="form-wide">
              <Field label="What the vendor said" htmlFor="followup-remark" required>
                <textarea id="followup-remark" className="input" rows={3} value={remark} onChange={(event) => setRemark(event.target.value)} />
              </Field>
            </div>
            <Field label="New promised date" htmlFor="followup-promised" hint="Only when the vendor gave a new date.">
              <input id="followup-promised" type="date" className="input" value={promised} onChange={(event) => setPromised(event.target.value)} />
            </Field>
          </form>
        </>
      ) : (
        <p className="hint">{closedNote}</p>
      )}
      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}
      {removing && (
        <ConfirmDialog
          title="Remove this follow-up?"
          message={`${formatDate(removing.followup_date)}: ${removing.remark}. It is removed for everyone and cannot be brought back.`}
          confirmLabel="Remove"
          cancelLabel="Keep"
          danger
          onConfirm={remove}
          onCancel={() => setRemoving(null)}
        />
      )}
    </Modal>
  )
}

// ---------- Follow-ups of a PO ----------
export function PoFollowupBox({ po, data, isAdmin, onClose, onChanged }) {
  const lookups = poLookups(data)
  const allowance = data.purchaseSettings?.receive_allowance ?? 0
  const status = poReceiveStatus(po, allowance)
  const late = daysLate(po, allowance, todayLocal())
  const sample = lookups.sample.get(po.sample_id)
  const items = [...new Set(po.lines.map((line) => poLineName(line, lookups)))]
  return (
    <FollowupBox
      title={`Follow-up: ${po.po_no}`}
      subject={po.po_no}
      facts={[
        { label: 'Vendor', value: vendorLabel(poVendor(po, lookups)) },
        { label: 'Sample', value: sample ? [sample.sample_no, sample.design_no].filter(Boolean).join(' / ') : po.is_open ? 'Open order' : '' },
        { label: 'Items', value: items.length > 3 ? `${items.slice(0, 3).join(', ')} + ${items.length - 3} more` : items.join(', ') },
        { label: 'Order date', value: formatDate(po.order_date) },
        { label: 'Promised date', value: formatDate(promisedDateOf(po)) },
        { label: 'Late by', value: late > 0 ? `${late} ${late === 1 ? 'day' : 'days'}` : '' },
        { label: 'Receiving', value: PO_RECEIVE_LABEL[status] },
      ]}
      followups={po.followups}
      people={nameMap(data.people)}
      canAdd={po.status === 'raised' && status !== 'received'}
      closedNote={po.status === 'raised' ? 'This PO is fully received. Nothing more to follow up.' : 'This PO is cancelled.'}
      isAdmin={isAdmin}
      minDate={po.order_date}
      onAdd={(values) => callSampleAction('add_po_followup', { p_po_id: po.id, p_date: values.date, p_remark: values.remark, p_promised_date: values.promised, p_next_date: values.next })}
      onRemove={(id) => callSampleAction('delete_po_followup', { p_followup_id: id })}
      onChanged={onChanged}
      onClose={onClose}
    />
  )
}

// ---------- Follow-ups of a sample piece that is out at a process vendor ----------
const PLACE = { inhouse: 'In-house', outhouse: 'Out-house' }
export function EntryFollowupBox({ entry, sample, data, isAdmin, onClose, onChanged }) {
  const vendor = data.vendors.find((item) => item.id === entry.vendor_id)
  const process = data.processes.find((item) => item.id === entry.process_id)
  const days = daysOut(entry)
  return (
    <FollowupBox
      title={`Follow-up: ${sample.sample_no}, ${PIECE_LABEL[entry.piece].toLowerCase()}`}
      subject={sample.sample_no}
      facts={[
        { label: 'Sample', value: [sample.sample_no, sample.design_no].filter(Boolean).join(' / ') },
        { label: 'Piece', value: PIECE_LABEL[entry.piece] },
        { label: 'Process', value: [process?.name, entry.washText].filter(Boolean).join(': ') },
        { label: 'Vendor', value: [vendor?.name, PLACE[vendor?.place]].filter(Boolean).join(' · ') },
        { label: 'Sent on', value: formatDate(entry.sent_date) },
        { label: 'Days out', value: entry.received_date ? '' : String(days) },
      ]}
      followups={entry.followups ?? []}
      people={nameMap(data.people)}
      canAdd={!entry.received_date}
      closedNote={`This piece was received back on ${formatDate(entry.received_date)}. Nothing more to follow up.`}
      isAdmin={isAdmin}
      minDate={entry.sent_date}
      onAdd={(values) =>
        callSampleAction('add_process_followup', { p_entry_id: entry.id, p_date: values.date, p_remark: values.remark, p_promised_date: values.promised, p_next_date: values.next })
      }
      onRemove={(id) => callSampleAction('delete_process_followup', { p_followup_id: id })}
      onChanged={onChanged}
      onClose={onClose}
    />
  )
}
