import InfoTip from '../components/InfoTip.jsx'
import { Fragment, useMemo, useState } from 'react'
import { digitsTyped, numberTyped } from '../lib/calc.js'
import HoverCard from '../components/HoverCard.jsx'
import Modal from '../components/Modal.jsx'
import PickList from '../components/PickList.jsx'
import { Field } from '../components/Field.jsx'
import {
  addLabelFor,
  cadTitle,
  cadsOfEntry,
  checkPrimaryLines,
  colourText,
  formatPrimaryQty,
  isTypedValue,
  linesForOtherSize,
  namedOptions,
  pickValue,
  primaryDetailsPending,
  primaryLinesFor,
  rowsMissingFabricDetails,
  sizeLabel,
  typedName,
  typedValue,
} from '../lib/cad.js'
import { friendlyError } from '../lib/format.js'
import {
  KIND_LABEL,
  LIST_STATUS_BADGE,
  LIST_STATUS_LABEL,
  NOT_REQUIRED_LABEL,
  NOT_REQUIRED_REASONS,
  accessoryGroupsText,
  accessoryItemFromPrimaryLine,
  accessoryItemsPayload,
  accessoryRequiredText,
  cadRowsToBring,
  drawingChanges,
  drawingOfItems,
  checkAccessoryRates,
  checkFabricItems,
  fabricItemFromCadRow,
  fabricItemsPayload,
  fabricRequired,
  familyOf,
  formatQty,
  isConfirmed,
  isFabricKind,
  itemState,
  itemsOf,
  levelOf,
  listProgress,
  listStatus,
  newAccessoryItem,
  newFabricItem,
  orderableItems,
  primaryLinesToBring,
  primaryStarted,
  toAccessoryItems,
  toFabricItems,
  vendorOfItem,
} from '../lib/materials.js'
import { QTY_TYPE_LABEL } from '../lib/sampleAccessories.js'
import { callSampleAction } from '../lib/sampleData.js'
import { AccessoryLineEditor, CadCard, CadFabricDialog, CadForm, PrimaryAccessoryDialog } from './CadParts.jsx'

const numberOnly = numberTyped
const digitsOnly = digitsTyped

// The status of one material list as a coloured label.
export function ListStatusBadge({ entry, kind }) {
  const status = listStatus(entry, kind)
  return <span className={`badge badge--${LIST_STATUS_BADGE[status]}`}>{LIST_STATUS_LABEL[status]}</span>
}

// The status of a list with its details in a small box on hover, like a shopping
// list: every material, how much of it is needed, and where it stands.
//   heading  - an extra first line, such as what a symbol means
//   children - what the box hangs on; the status badge when left out
// How many CAD drawings a wishlist item has, with the drawings on hover. Nothing
// (a dash in a list) when it has none.
export function CadCountTip({ entry }) {
  const assigned = cadsOfEntry(entry.sample, entry)
  if (assigned.length === 0) return null
  return (
    <HoverCard
      label={`CAD drawings of ${entry.wishlist_no}`}
      content={
        <ul className="gist-list" data-cad-tip>
          {assigned.map((cad) => (
            <li key={cad.id}>
              <strong>{cadTitle(cad)}</strong>: {cad.rows.length} {cad.rows.length === 1 ? 'row' : 'rows'}, {rowsMissingFabricDetails(cad).length === 0 ? 'fabric filled' : 'fabric pending'}
            </li>
          ))}
        </ul>
      }
    >
      <span className="tip-text" data-cad-count>
        {assigned.length}
      </span>
    </HoverCard>
  )
}

export function ListStatusTip({ entry, kind, data, heading, children }) {
  const items = itemsOf(entry, kind)
  const combination = data?.sizeRatios.find((row) => row.id === entry.size_ratio_id)
  const tolerance = data?.purchaseSettings?.fabric_tolerance ?? 0
  const standing = (item) => {
    const state = itemState(item)
    if (state === 'ordered') return item.orders.map((order) => `${order.po_no}${order.received ? ' received' : order.started ? ' part received' : ''}`).join(', ')
    return state === 'not_required' ? NOT_REQUIRED_LABEL[item.not_required] : 'to order'
  }
  const line = (item) => {
    if (isFabricKind(kind)) {
      const needed = fabricRequired(item, entry.qty, tolerance)
      return [data.fabrics.find((row) => row.id === item.fabric_id)?.name ?? '', needed ? `${needed.order} mtr` : 'qty not worked out']
    }
    return [data.accessories.find((row) => row.id === item.accessory_id)?.name ?? '', combination ? accessoryRequiredText(item, combination, entry.qty) : '']
  }
  const status = listStatus(entry, kind)
  const empty =
    status === 'not_required'
      ? 'This item does not need this list.'
      : isConfirmed(entry, kind)
        ? 'Confirmed with nothing to order.'
        : 'Nothing is on this list yet.'
  const content = data && (
    <div data-list-tip={kind}>
      {heading && <p className="gist-heading">{heading}</p>}
      <p className="gist-title">
        {KIND_LABEL[kind]} of {entry.wishlist_no}: {LIST_STATUS_LABEL[status]}
        {items.length > 0 && !isConfirmed(entry, kind) ? ' (draft)' : ''}
      </p>
      {items.length === 0 ? (
        <p className="hint">{empty}</p>
      ) : (
        <ul className="gist-list">
          {items.map((item) => {
            const [name, needed] = line(item)
            return (
              <li key={item.id}>
                <strong>{name}</strong>: {needed} <span className="gist-standing">({standing(item)})</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
  return (
    <HoverCard content={content} label={`${KIND_LABEL[kind]} of ${entry.wishlist_no}`}>
      {children ?? <ListStatusBadge entry={entry} kind={kind} />}
    </HoverCard>
  )
}

// Where one material stands: its PO, or why it is not required.
function ItemStanding({ item }) {
  const state = itemState(item)
  if (state === 'ordered') return <span className="badge badge--completed">{item.orders.map((order) => order.po_no).join(', ')}</span>
  if (state === 'not_required') {
    return (
      <span className="badge badge--skip" title={item.not_required_remark ?? ''}>
        {NOT_REQUIRED_LABEL[item.not_required]}
      </span>
    )
  }
  return <span className="hint">To order</span>
}

// ---------- Marking one material not required ----------

export function NotRequiredDialog({ item, name, onClose, onDone }) {
  const [reason, setReason] = useState(null)
  const [remark, setRemark] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const save = async (event) => {
    event.preventDefault()
    if (!reason) return setError('Choose the reason.')
    setBusy(true)
    setError('')
    try {
      await callSampleAction('mark_material_not_required', { p_item_id: item.id, p_reason: reason, p_remark: remark })
      await onDone()
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={`Not required: ${name}`}
      onClose={onClose}
      dirty={Boolean(reason) || remark.trim() !== ''}
      width={440}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="submit" form="not-required-form" className="btn btn--primary" disabled={busy}>
            {busy ? 'Marking…' : 'Mark not required'}
          </button>
        </>
      )}
    >
      <form id="not-required-form" onSubmit={save} noValidate>
        <InfoTip>No PO will be raised for this material. Only a person with authority All can take the mark off again.</InfoTip>
        <Field label="Reason" htmlFor="not-required-reason" required>
          <PickList id="not-required-reason" options={NOT_REQUIRED_REASONS} value={reason} onChange={setReason} clearable={false} />
        </Field>
        <Field label="Remark" htmlFor="not-required-remark">
          <input id="not-required-remark" className="input" value={remark} onChange={(event) => setRemark(event.target.value)} />
        </Field>
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}

// A material list is shown in a box of its own, or (inline) inside the opened bar of
// its wishlist item on the Material lists screen, with its buttons underneath.
function ListShell({ inline, kind, foot, children, ...box }) {
  if (!inline) return <Modal {...box} footer={(requestClose) => foot(requestClose)}>{children}</Modal>
  const buttons = foot(null)
  return (
    <div className="material-inline" data-material-inline={kind}>
      {children}
      {buttons && <div className="material-inline-foot">{buttons}</div>}
    </div>
  )
}

let copied = 0
const nextCopyKey = () => `copied-${++copied}`

// The latest earlier list of the same kind on another wishlist item of this design,
// to copy from: one of the same size and ratio first, then the latest repeat.
function earlierListOf(sample, entry, kind) {
  return (
    [...(sample.wishlist ?? [])]
      .filter((other) => other.id !== entry.id && itemsOf(other, kind).length > 0)
      .sort((a, b) => Number(b.size_ratio_id === entry.size_ratio_id) - Number(a.size_ratio_id === entry.size_ratio_id) || b.repeat_no - a.repeat_no)[0] ?? null
  )
}

// ---------- One material list of a wishlist item ----------
//   inline         - shown inside the bar of the wishlist item, not in a box
//   forceDrawing   - (fabric, inline) the drawing this list takes its rows from
//   entry / sample - the wishlist item and its sample
//   kind           - which of the four lists
//   canEdit        - may change the list, mark not required and raise POs
//   onChanged      - called after every save; the screen then loads again
//   onRaise        - called with { family, vendorId } to raise a PO
export function MaterialListDialog({ entry, sample, kind, data, canEdit, isAdmin, onClose = () => {}, onChanged, onRaise, onReload, inline = false, forceDrawing = null }) {
  const fabric = isFabricKind(kind)
  // The drawing looked at or changed from here: { mode: 'view' | 'edit' | 'fabric' }. The list stays
  // open underneath, so what was typed is still there on coming back.
  const [drawingBox, setDrawingBox] = useState(null)
  const [cadList, setCadList] = useState(false) // the CAD accessory list, set up or changed from here
  const cadLookups = useMemo(
    () => ({
      person: new Map(data.people.map((row) => [row.id, row.name])),
      particular: new Map(data.cadParticulars.map((row) => [row.id, row.name])),
      component: new Map(data.components.map((row) => [row.id, row.name])),
      fabric: new Map(data.fabrics.map((row) => [row.id, row.name])),
      vendor: new Map(data.fabricVendors.map((row) => [row.id, row.code])),
      combination: new Map(data.sizeRatios.map((row) => [row.id, row])),
    }),
    [data],
  )
  // The other lists wait for the primary fabric before a PO.
  const waitsForPrimary = kind !== 'primary_fabric' && !primaryStarted(entry)
  const combination = data.sizeRatios.find((row) => row.id === entry.size_ratio_id)
  const sizes = combination.sizes
  const saved = itemsOf(entry, kind)
  const savedById = new Map(saved.map((item) => [item.id, item]))
  const confirmed = isConfirmed(entry, kind)
  const tolerance = data.purchaseSettings?.fabric_tolerance ?? 0

  const toLines = fabric ? toFabricItems : toAccessoryItems
  const payload = fabric ? fabricItemsPayload : accessoryItemsPayload
  // The form starts from the saved list.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initial = useMemo(() => toLines(saved), [])
  const [lines, setLines] = useState(() => {
    // An empty fabric list shown inside its drawing starts with the rows of that drawing,
    // as a draft: nothing is saved until Save draft or Confirm list is pressed.
    const forced = fabric && forceDrawing && canEdit && saved.length === 0 && !entry.lists[kind] ? cadsOfEntry(sample, entry).find((cad) => cad.id === forceDrawing) : null
    return forced ? cadRowsToBring([forced], levelOf(kind), []).ready.map(fabricItemFromCadRow) : initial
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [marking, setMarking] = useState(null)
  // The list opens as a short list. A line shows its details when it is clicked; a line
  // added here by hand or by ticking starts open, since its details are still to fill.
  const [shown, setShown] = useState({})
  const isOpen = (line) => shown[line.key] ?? Boolean(line.startOpen || (line.ticked && !line.id))
  const toggle = (line) => setShown((previous) => ({ ...previous, [line.key]: !isOpen(line) }))
  const rowClick = (line) => (event) => {
    if (!event.target.closest('button, input, a, label, select, textarea, .picklist')) toggle(line)
  }
  const setLine = (key, changes) => setLines((previous) => previous.map((line) => (line.key === key ? { ...line, ...changes } : line)))
  const removeLine = (key) => setLines((previous) => previous.filter((line) => line.key !== key))
  const dirty = JSON.stringify(payload(lines)) !== JSON.stringify(payload(initial))
  const locked = (line) => Boolean(line.id) && itemState(savedById.get(line.id)) !== 'open'

  const fabricName = (id) => data.fabrics.find((row) => row.id === id)?.name ?? ''
  const accessoryName = (id) => data.accessories.find((row) => row.id === id)?.name ?? ''
  const vendors = fabric ? data.fabricVendors : data.accessoryVendors
  const vendorCode = (id) => vendors.find((row) => row.id === id)?.code ?? ''
  const usedVendors = saved.map(vendorOfItem)
  const vendorOptions = vendors
    .filter((vendor) => vendor.is_active || usedVendors.includes(vendor.id))
    .map((vendor) => ({ value: vendor.id, label: vendor.is_active ? vendor.code : `${vendor.code} (inactive)` }))
    .sort((a, b) => a.label.localeCompare(b.label))

  const fabricOptions = namedOptions(data.fabrics, saved.map((item) => item.fabric_id), [])
  const typedNames = fabric ? [] : [...new Set(lines.map((line) => line.new_accessory).filter(Boolean))]
  const accessoryOptions = namedOptions(data.accessories, saved.map((item) => item.accessory_id), typedNames)
  const addLabel = addLabelFor(data.accessories, typedNames)
  // Secondary accessories are ticked first, from the whole accessories master (a new name
  // can be typed), and then one table opens for each of them, all at once.
  const tickValue = (line) => pickValue(line.accessory_id, line.new_accessory)
  const tickedValues = fabric ? [] : [...new Set(lines.map(tickValue).filter((value) => value !== null))]
  const setTicked = (values) =>
    setLines((previous) => {
      // a table already ordered or marked not required stays, whatever is unticked
      const kept = previous.filter((line) => tickValue(line) === null || locked(line) || values.includes(tickValue(line)))
      const have = kept.map(tickValue)
      const added = values
        .filter((value) => !have.includes(value))
        .map((value) => {
          const accessory = isTypedValue(value) ? null : data.accessories.find((item) => item.id === value)
          return newAccessoryItem(sizes, accessory ? { accessory_id: accessory.id, qty_type: accessory.default_qty_type ?? null, ticked: true } : { new_accessory: typedName(value), ticked: true })
        })
      return [...kept, ...added]
    })
  // one name, or several when they were typed with commas; names are kept in capitals
  const tickTyped = (typed) => {
    const values = [].concat(typed).map((one) => {
      const name = one.trim().replace(/\s+/g, ' ').toUpperCase()
      const known = data.accessories.find((item) => item.name.toLowerCase() === name.toLowerCase())
      return known ? known.id : typedValue(name)
    })
    setTicked([...new Set([...tickedValues, ...values])])
  }
  const tickedName = (line) => (line.accessory_id ? (data.accessories.find((item) => item.id === line.accessory_id)?.name ?? '') : line.new_accessory)

  // What can be brought in instead of typing.
  const assignedCads = cadsOfEntry(sample, entry)
  // A drawing is a complete fabric list, so the rows come from one CAD only.
  // The secondary fabric list follows the drawing of the primary fabric list.
  const primaryDrawing = kind === 'secondary_fabric' ? drawingOfItems(assignedCads, itemsOf(entry, 'primary_fabric')) : null
  const otherDrawing = kind === 'primary_fabric' ? drawingOfItems(assignedCads, itemsOf(entry, 'secondary_fabric')) : null
  const [pickedDrawing, setPickedDrawing] = useState(() => drawingOfItems(assignedCads, saved) ?? otherDrawing)
  const drawingId = forceDrawing ?? (assignedCads.length === 1 ? assignedCads[0].id : (primaryDrawing ?? pickedDrawing))
  const drawing = assignedCads.find((cad) => cad.id === drawingId) ?? null
  const cadOfRow = (rowId) => assignedCads.find((cad) => cad.rows.some((row) => row.id === rowId))
  // rows that came from another drawing than the chosen one
  const fromOther = (line) => Boolean(line.cad_row_id) && Boolean(drawing) && cadOfRow(line.cad_row_id) && cadOfRow(line.cad_row_id).id !== drawing.id
  const staleLines = fabric ? lines.filter(fromOther) : []
  // a row of a drawing already ordered or marked not required keeps the list on that drawing
  const drawingFixed = fabric && lines.some((line) => line.cad_row_id && locked(line))
  // Takes the rows of one drawing: open rows of the other drawings go, its own rows come in.
  const takeDrawing = (cad) => {
    setPickedDrawing(cad.id)
    setLines((previous) => {
      const kept = previous.filter((line) => !line.cad_row_id || locked(line) || cadOfRow(line.cad_row_id)?.id === cad.id || !cadOfRow(line.cad_row_id))
      return [...kept, ...cadRowsToBring([cad], levelOf(kind), kept).ready.map(fabricItemFromCadRow)]
    })
  }
  const cadRows = fabric ? cadRowsToBring(drawing ? [drawing] : [], levelOf(kind), lines) : null
  const cadRowById = new Map(assignedCads.flatMap((cad) => cad.rows.map((row) => [row.id, { ...row, cad_no: cad.cad_no }])))
  const particular = (id) => data.cadParticulars.find((row) => row.id === id)?.name ?? ''
  // Rows that no longer say what their drawing says: the drawing was changed after the list was saved.
  const changeNames = { fabric: (id) => fabricName(id), vendor: (id) => vendorCode(id) }
  const changesOf = (line) => (fabric && line.cad_row_id && cadRowById.has(line.cad_row_id) ? drawingChanges(line, cadRowById.get(line.cad_row_id), changeNames) : [])
  // The secondary fabric of the same drawing, to look at from the primary fabric list.
  const secondarySaved = itemsOf(entry, 'secondary_fabric')
  const secondaryShown =
    kind === 'primary_fabric' && drawing
      ? secondarySaved.length
        ? toFabricItems(secondarySaved)
        : drawing.rows.filter((row) => row.fabric_type === 'secondary').map(fabricItemFromCadRow)
      : []
  // From the drawing, back to this list or all the way out (not past unsaved work).
  const drawingTrail = [
    {
      label: 'Material lists',
      onClick: () => {
        setDrawingBox(null)
        if (!dirty) onClose()
      },
    },
    { label: `${KIND_LABEL[kind]} list: ${entry.wishlist_no}`, onClick: () => setDrawingBox(null) },
  ]
  const takeChanges = (line) => setLine(line.key, Object.fromEntries(changesOf(line).map((change) => [change.field, change.value])))
  const changedLines = fabric ? lines.filter((line) => changesOf(line).length > 0) : []
  const changedOpen = changedLines.filter((line) => !locked(line))
  const primaryList = primaryLinesFor(sample, entry.size_ratio_id)
  // An accessory can be on the CAD list more than once: of each accessory, as many
  // lines are left to bring in as are not here yet.
  const primaryToBring = kind === 'primary_accessory' ? primaryLinesToBring(primaryList.filter((line) => !primaryDetailsPending(line)), lines).ready : []
  // accessories on the CAD list whose details are still to be filled there: they cannot be brought in yet
  const primaryWaiting =
    kind === 'primary_accessory'
      ? primaryList.filter(primaryDetailsPending)
      : []
  // Shown on top of the secondary accessory list, to look at only.
  const primaryShown =
    kind === 'secondary_accessory'
      ? itemsOf(entry, 'primary_accessory').length
        ? itemsOf(entry, 'primary_accessory')
        : primaryList
      : []

  // An empty list can be copied from the latest earlier item of the same design. What comes
  // in is a draft on screen: it can be changed before it is saved.
  const earlier = canEdit && saved.length === 0 ? earlierListOf(sample, entry, kind) : null
  const copyEarlier = () => {
    const from = itemsOf(earlier, kind)
    const sameSize = earlier.size_ratio_id === entry.size_ratio_id
    if (fabric) {
      const rowsHere = new Set(assignedCads.flatMap((cad) => cad.rows.map((row) => row.id)))
      setLines(
        toFabricItems(from).map((line) => newFabricItem({ ...line, key: nextCopyKey(), id: null, cad_row_id: sameSize && rowsHere.has(line.cad_row_id) ? line.cad_row_id : null })),
      )
    } else {
      const fromSizes = data.sizeRatios.find((row) => row.id === earlier.size_ratio_id)?.sizes ?? sizes
      const fitted = sameSize ? toAccessoryItems(from) : linesForOtherSize(from, fromSizes, sizes)
      setLines(
        fitted.map((line, index) =>
          newAccessoryItem(sizes, { ...line, key: nextCopyKey(), id: null, vendor_id: from[index].accessory_vendor_id, rate: from[index].rate === null || from[index].rate === undefined ? '' : String(Number(from[index].rate)), ticked: true }),
        ),
      )
    }
    setError('')
  }

  // What the designer marked Primary (or Secondary) on the sample's own fabric or accessory
  // list is offered here as chips, like the chips of the CAD accessory list: a click adds it
  // as a new line with the designer's vendor and rate, to change before saving; a second
  // click takes that unsaved line off again.
  const itemIdOf = (line) => (fabric ? line.fabric_id : line.accessory_id)
  const suggested = (fabric ? (sample.fabrics ?? []) : (sample.accessories ?? []))
    .filter((line) => line.level === levelOf(kind) && itemIdOf(line))
    .filter((line, index, all) => all.findIndex((other) => itemIdOf(other) === itemIdOf(line)) === index)
  const numberText = (value) => (value === null || value === undefined || value === '' ? '' : String(Number(value)))
  const suggestionOn = (line) => lines.some((other) => itemIdOf(other) === itemIdOf(line))
  const toggleSuggestion = (line) => {
    if (suggestionOn(line)) return setLines((previous) => previous.filter((other) => !(other.suggestedFrom === line.id && !other.id)))
    const shared = { vendor_id: line.vendor_id ?? null, rate: numberText(line.rate), suggestedFrom: line.id, startOpen: true }
    if (fabric) return setLines((previous) => [...previous, newFabricItem({ ...shared, fabric_id: line.fabric_id })])
    const group = { ...newAccessoryItem(sizes).groups[0] }
    if (line.qty_type === 'quantity') group.pcs = numberText(line.qty)
    else group.qty = numberText(line.qty)
    if (line.qty_type === 'dimension') group.breadth = numberText(line.breadth)
    return setLines((previous) => [...previous, newAccessoryItem(sizes, { ...shared, accessory_id: line.accessory_id, qty_type: line.qty_type ?? null, groups: [group], ticked: true })])
  }

  // A list the item does not need shows "Not required". Only the secondary accessory
  // list is marked here by hand; the other two follow the drawing and the CAD team.
  const skipped = Boolean(entry.notRequired?.[kind]) && lines.length === 0
  const markListNotRequired = async (notRequired) => {
    setBusy(true)
    setError('')
    try {
      await callSampleAction('set_material_list_not_required', { p_wishlist_id: entry.id, p_kind: kind, p_not_required: notRequired })
      await onChanged(notRequired ? `${KIND_LABEL[kind]} list of ${entry.wishlist_no} marked not required.` : `${KIND_LABEL[kind]} list of ${entry.wishlist_no} is needed again.`)
    } catch (failure) {
      setError(friendlyError(failure))
    } finally {
      setBusy(false)
    }
  }

  const save = async (confirm) => {
    const problem = fabric
      ? checkFabricItems(lines)
      : checkPrimaryLines(lines.filter((line) => !locked(line))) || checkAccessoryRates(lines)
    if (problem) {
      // what is wrong may be in the details: open every line that can be changed
      setShown(Object.fromEntries(lines.filter((line) => !locked(line)).map((line) => [line.key, true])))
      return setError(problem)
    }
    setBusy(true)
    setError('')
    try {
      await callSampleAction('save_material_list', {
        p_wishlist_id: entry.id,
        p_kind: kind,
        p_items: payload(lines),
        p_confirm: confirm,
      })
      // the secondary fabric list follows the drawing of the primary one
      const follow =
        kind === 'primary_fabric' && drawing && otherDrawing && otherDrawing !== drawing.id && lines.some((line) => line.cad_row_id)
          ? ` The secondary fabric list still has rows of ${assignedCads.find((cad) => cad.id === otherDrawing).cad_no}: open it to take the rows of ${drawing.cad_no}.`
          : ''
      await onChanged((confirm ? `${KIND_LABEL[kind]} list of ${entry.wishlist_no} confirmed.` : `${KIND_LABEL[kind]} list of ${entry.wishlist_no} saved.`) + follow)
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  const undoNotRequired = async (item) => {
    setBusy(true)
    setError('')
    try {
      await callSampleAction('mark_material_not_required', { p_item_id: item.id, p_reason: null, p_remark: null })
      await onChanged('The Not required mark was taken off.')
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  // The buttons of one saved material: Not required, or (authority All) taking the mark off.
  const itemButtons = (line, name) => {
    const item = line.id ? savedById.get(line.id) : null
    if (!item) return null
    const state = itemState(item)
    if (state === 'not_required' && isAdmin) {
      return (
        <button type="button" className="btn btn--small" disabled={busy} onClick={() => undoNotRequired(item)}>
          Undo not required
        </button>
      )
    }
    if (state === 'open' && canEdit && confirmed) {
      return (
        <button
          type="button"
          className="btn btn--small"
          disabled={dirty}
          title={dirty ? 'Save your changes first' : ''}
          onClick={() => setMarking({ item, name })}
        >
          Not required
        </button>
      )
    }
    return null
  }

  // One PO per vendor: the vendors that still have something to order.
  const family = familyOf(kind)
  // a PO is either primary or secondary: only the materials of this list go on it
  const open = orderableItems(entry, family).filter((item) => item.kind === kind)
  const byVendor = new Map()
  open.forEach((item) => {
    const vendor = vendorOfItem(item)
    if (vendor) byVendor.set(vendor, (byVendor.get(vendor) ?? 0) + 1)
  })
  const withoutVendor = saved.filter((item) => itemState(item) === 'open' && !vendorOfItem(item)).length
  // an empty list that can be filled shows its ways to start as cards, in place of a row of buttons
  const starting = canEdit && lines.length === 0
  const allVendors = family === 'fabric' ? data.fabricVendors : data.accessoryVendors

  return (
    <ListShell
      inline={inline}
      kind={kind}
      title={`${KIND_LABEL[kind]} list: ${entry.wishlist_no}`}
      trail={[{ label: 'Material lists' }]}
      onClose={onClose}
      dirty={canEdit && dirty}
      width={1080}
      foot={(requestClose) => (!requestClose && !canEdit ? null : (
        <>
          {requestClose && (
            <button type="button" className="btn" onClick={requestClose}>
              {canEdit ? 'Cancel' : 'Close'}
            </button>
          )}
          {!requestClose && dirty && (
            <button type="button" className="btn" disabled={busy} data-inline-undo onClick={() => { setLines(initial); setError('') }}>
              Undo changes
            </button>
          )}
          {canEdit && (
            <button type="button" className="btn" disabled={busy || (!dirty && Boolean(entry.lists[kind]))} onClick={() => save(false)}>
              {busy ? 'Saving…' : confirmed ? 'Save changes' : 'Save draft'}
            </button>
          )}
          {canEdit && !confirmed && (
            <button type="button" className="btn btn--primary" disabled={busy} onClick={() => save(true)}>
              Confirm list
            </button>
          )}
        </>
      ))}
    >
      <div data-material-list={kind}>
        {inline && (
          <p className="material-inline-status">
            <ListStatusBadge entry={entry} kind={kind} /> <span className="hint">{listProgress(entry, kind)}</span>
            {dirty && <span className="badge badge--pending" data-inline-unsaved>Not saved yet</span>}
          </p>
        )}
        <dl className="details material-head" style={inline ? { display: 'none' } : undefined}>
          <div>
            <dt>Sample</dt>
            <dd>{sample.sample_no}</dd>
          </div>
          <div>
            <dt>Size</dt>
            <dd>{sizeLabel(combination)}</dd>
          </div>
          <div>
            <dt>Qty</dt>
            <dd>{entry.qty} pcs</dd>
          </div>
          <div>
            <dt>List</dt>
            <dd>
              <ListStatusBadge entry={entry} kind={kind} /> <span className="hint">{listProgress(entry, kind)}</span>
            </dd>
          </div>
        </dl>
        <InfoTip>
          {confirmed
            ? 'This list is confirmed. A material can still be changed until it is on a PO or marked not required.'
            : 'Fill the list, then press Confirm list. POs can be raised only from a confirmed list. A list with nothing in it can be confirmed too, when there is nothing to order.'}
        </InfoTip>

        {!inline && primaryShown.length > 0 && (
          <section className="material-view" aria-label="Primary accessory list, to look at only">
            <h3 className="section-title">Primary accessory list (view only)</h3>
            <ul className="material-view-list">
              {primaryShown.map((line) => (
                <li key={line.id}>
                  <strong>{accessoryName(line.accessory_id)}</strong>
                  {primaryDetailsPending(line) ? (
                    <>
                      : <span className="badge badge--pending">Details pending</span>
                    </>
                  ) : (
                    <>
                      {' '}
                      ({QTY_TYPE_LABEL[line.qty_type]}): {accessoryGroupsText(line, sizes, formatPrimaryQty)}
                      {colourText(line) ? `. ${colourText(line)}` : ''}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {fabric && assignedCads.length > 0 && (
          <div className="material-drawing" data-material-drawing>
            <label className="field-label" htmlFor="material-drawing">
              Drawing
            </label>
            {canEdit && !primaryDrawing && !forceDrawing && assignedCads.length > 1 ? (
              <PickList
                id="material-drawing"
                options={assignedCads.map((cad) => ({ value: cad.id, label: `${cadTitle(cad)} (${cad.rows.length} ${cad.rows.length === 1 ? 'row' : 'rows'})` }))}
                value={drawingId}
                clearable={false}
                disabled={drawingFixed}
                onChange={(id) => takeDrawing(assignedCads.find((cad) => cad.id === id))}
                placeholder="Choose the drawing…"
              />
            ) : (
              <strong data-drawing-fixed>{drawing ? cadTitle(drawing) : 'Not chosen yet'}</strong>
            )}
            {drawing && (
              <span className="cell-buttons" data-drawing-buttons>
                <button type="button" className="btn btn--small" onClick={() => setDrawingBox({ mode: 'view' })}>
                  View drawing
                </button>
                {data.access.cad && (
                  <button type="button" className="btn btn--small" onClick={() => setDrawingBox({ mode: 'edit' })}>
                    Edit drawing
                  </button>
                )}
                {canEdit && (
                  <button type="button" className="btn btn--small" onClick={() => setDrawingBox({ mode: 'fabric' })}>
                    Change fabric
                  </button>
                )}
              </span>
            )}
            <span className="hint">
              {assignedCads.length === 1 || forceDrawing
                ? ''
                : primaryDrawing
                ? 'Same drawing as the primary fabric list.'
                : drawingFixed
                  ? 'A row of this drawing is already ordered or marked not required, so the drawing cannot be changed.'
                  : 'This item has more than one drawing. Each is a complete fabric list, so the rows are taken from one drawing only.'}
            </span>
          </div>
        )}
        {fabric && changedLines.length > 0 && (
          <p className="alert alert--warn" role="status" data-drawing-changed>
            The drawing has changed since this list was saved, on {changedLines.length} {changedLines.length === 1 ? 'row' : 'rows'}.{' '}
            {canEdit && changedOpen.length > 0 && (
              <button type="button" className="link link--strong" onClick={() => changedOpen.forEach(takeChanges)}>
                Update all from drawing
              </button>
            )}
          </p>
        )}
        {canEdit && fabric && staleLines.length > 0 && (
          <p className="alert alert--error" role="alert" data-drawing-stale>
            {staleLines.length} {staleLines.length === 1 ? 'row is' : 'rows are'} from another drawing than {drawing.cad_no}.{' '}
            {staleLines.every((line) => !locked(line)) ? (
              <button type="button" className="link link--strong" onClick={() => takeDrawing(drawing)}>
                Replace with the rows of {drawing.cad_no}
              </button>
            ) : (
              'Some of them are already ordered or marked not required and stay.'
            )}
          </p>
        )}
        {canEdit && fabric && !starting && (
          <div className="material-bring">
            <button
              type="button"
              className="btn"
              disabled={cadRows.ready.length === 0}
              onClick={() => setLines((previous) => [...previous, ...cadRows.ready.map(fabricItemFromCadRow)])}
            >
              Bring in from {drawing && assignedCads.length > 1 ? drawing.cad_no : 'CADs'}{cadRows.ready.length ? ` (${cadRows.ready.length})` : ''}
            </button>
            <span className="hint">
              {assignedCads.length === 0
                ? 'No CAD has been made for this sample, size and ratio yet.'
                : !drawing
                  ? 'Choose the drawing first.'
                  : cadRows.ready.length === 0
                  ? `Every ${levelOf(kind)} drawing row that has a fabric is already here.`
                  : `${levelOf(kind) === 'primary' ? 'Primary' : 'Secondary'} drawing rows of ${drawing.cad_no}.`}
              {cadRows.withoutFabric > 0 && ` ${cadRows.withoutFabric} drawing ${cadRows.withoutFabric === 1 ? 'row has' : 'rows have'} no fabric yet and cannot be brought in.`}
            </span>
          </div>
        )}
        {canEdit && kind === 'primary_accessory' && !starting && (
          <div className="material-bring">
            <button
              type="button"
              className="btn"
              disabled={primaryToBring.length === 0}
              onClick={() => setLines((previous) => [...previous, ...primaryToBring.map((line) => accessoryItemFromPrimaryLine(line, sizes))])}
            >
              Bring in primary accessory list{primaryToBring.length ? ` (${primaryToBring.length})` : ''}
            </button>
            {data.access.cad && (
              <button type="button" className="btn" data-cad-list-here onClick={() => setCadList(true)}>
                {primaryList.length === 0 ? 'Set up the CAD accessory list' : 'Change the CAD accessory list'}
              </button>
            )}
            <span className="hint">
              {primaryList.length === 0
                ? 'No primary accessory list has been set up with the CADs for this size yet.'
                : primaryToBring.length === 0
                  ? 'Everything on the primary accessory list is already here.'
                  : 'The list set up with the CADs. Review it, then add the vendor and rate.'}
              {primaryWaiting.length > 0 && (
                <strong data-primary-waiting>
                  {' '}
                  {primaryWaiting.length} {primaryWaiting.length === 1 ? 'accessory has' : 'accessories have'} details pending on the CAD list and
                  cannot be brought in yet: {primaryWaiting.map((line) => data.accessories.find((item) => item.id === line.accessory_id)?.name).join(', ')}.
                </strong>
              )}
            </span>
          </div>
        )}

        {canEdit && suggested.length > 0 && (
          <div className="primary-chips" data-suggested-chips>
            <span className="field-label">
              Suggested by the designer{' '}
              <InfoTip>
                What the designer marked {levelOf(kind) === 'primary' ? 'Primary' : 'Secondary'} on the sample, with the vendor code. Click one to add it to this list with the
                designer's vendor and rate; change what you need before saving. Click it again to take it off, while it is not saved.
              </InfoTip>
            </span>
            <div className="primary-chip-list">
              {suggested.map((line, at) => {
                const on = suggestionOn(line)
                const code = vendorCode(line.vendor_id)
                return (
                  <button
                    key={line.id}
                    type="button"
                    className={`chip-button chip-button--${at % 2 ? 'pista' : 'amber'} ${on ? 'chip-button--on' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggleSuggestion(line)}
                  >
                    {(fabric ? fabricName(line.fabric_id) : accessoryName(line.accessory_id)) + (code ? ` (${code})` : '')}
                  </button>
                )
              })}
            </div>
          </div>
        )}
        {lines.length === 0 && !starting && <p className="hint">Nothing is on this list yet.</p>}
        {starting && (
          <section className="start-choices" data-start-choices aria-label="Ways to start this list">
            <h3 className="start-title">Nothing is on this list yet. How do you want to start?</h3>
            <p className="hint">Pick one. Whatever comes in can be changed before you save.</p>
            <div className="start-grid">
              {earlier && !skipped && (
                <div className="start-tile" data-copy-earlier>
                  <strong>Copy from an earlier item</strong>
                  <span className="start-text">
                    {earlier.wishlist_no} has {itemsOf(earlier, kind).length} {itemsOf(earlier, kind).length === 1 ? 'line' : 'lines'}. {itemsOf(earlier, kind).length === 1 ? 'It comes' : 'They come'} in as a draft.
                  </span>
                  <button type="button" className="btn btn--primary" onClick={copyEarlier}>
                    Copy from {earlier.wishlist_no} ({itemsOf(earlier, kind).length})
                  </button>
                </div>
              )}
              {fabric && (
                <div className="start-tile" data-start-bring>
                  <strong>Bring in from the drawing</strong>
                  <span className="start-text">
                    {assignedCads.length === 0
                      ? 'No CAD has been made for this sample, size and ratio yet.'
                      : !drawing
                        ? 'Choose the drawing first.'
                        : cadRows.ready.length === 0
                          ? `No ${levelOf(kind)} drawing row of ${drawing.cad_no} has a fabric yet.`
                          : `${levelOf(kind) === 'primary' ? 'Primary' : 'Secondary'} drawing rows of ${drawing.cad_no}.`}
                    {cadRows.withoutFabric > 0 && ` ${cadRows.withoutFabric} drawing ${cadRows.withoutFabric === 1 ? 'row has' : 'rows have'} no fabric yet and cannot be brought in.`}
                  </span>
                  <button
                    type="button"
                    className={earlier && !skipped ? 'btn' : 'btn btn--primary'}
                    disabled={cadRows.ready.length === 0}
                    onClick={() => setLines((previous) => [...previous, ...cadRows.ready.map(fabricItemFromCadRow)])}
                  >
                    Bring in from {drawing && assignedCads.length > 1 ? drawing.cad_no : 'CADs'}{cadRows.ready.length ? ` (${cadRows.ready.length})` : ''}
                  </button>
                </div>
              )}
              {kind === 'primary_accessory' && (
                <div className="start-tile" data-start-bring>
                  <strong>Bring in the CAD accessory list</strong>
                  <span className="start-text">
                    {primaryList.length === 0
                      ? 'No primary accessory list has been set up with the CADs for this size yet.'
                      : primaryToBring.length === 0
                        ? 'Nothing on the CAD accessory list can be brought in yet.'
                        : 'The list set up with the CADs. Review it, then add the vendor and rate.'}
                    {primaryWaiting.length > 0 && (
                      <strong data-primary-waiting>
                        {' '}
                        {primaryWaiting.length} {primaryWaiting.length === 1 ? 'accessory has' : 'accessories have'} details pending on the CAD list and
                        cannot be brought in yet: {primaryWaiting.map((line) => data.accessories.find((item) => item.id === line.accessory_id)?.name).join(', ')}.
                      </strong>
                    )}
                  </span>
                  <span className="start-buttons">
                    {(primaryToBring.length > 0 || !data.access.cad) && (
                      <button
                        type="button"
                        className={earlier && !skipped ? 'btn' : 'btn btn--primary'}
                        disabled={primaryToBring.length === 0}
                        onClick={() => setLines((previous) => [...previous, ...primaryToBring.map((line) => accessoryItemFromPrimaryLine(line, sizes))])}
                      >
                        Bring in primary accessory list{primaryToBring.length ? ` (${primaryToBring.length})` : ''}
                      </button>
                    )}
                    {data.access.cad && (
                      <button type="button" className="btn" data-cad-list-here onClick={() => setCadList(true)}>
                        {primaryList.length === 0 ? 'Set up the CAD accessory list' : 'Change the CAD accessory list'}
                      </button>
                    )}
                  </span>
                </div>
              )}
              <div className="start-tile" data-start-hand>
                <strong>Add by hand</strong>
                <span className="start-text">
                  {fabric ? 'Pick a fabric and fill in its vendor and rate yourself.' : 'Pick an accessory and fill in its vendor, quantity and rate yourself.'}
                </span>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setLines((previous) => [...previous, { ...(fabric ? newFabricItem() : newAccessoryItem(sizes)), startOpen: true }])}
                >
                  {fabric ? 'Add fabric' : 'Add accessory'}
                </button>
              </div>
            </div>
          </section>
        )}
        {earlier && lines.length === 0 && !skipped && !starting && (
          <div className="material-bring" data-copy-earlier>
            <button type="button" className="btn" onClick={copyEarlier}>
              Copy from {earlier.wishlist_no} ({itemsOf(earlier, kind).length})
            </button>
            <InfoTip>
              The {KIND_LABEL[kind].toLowerCase()} list of the earlier item of this design is brought in as a draft. Change what you need, then save or
              confirm it.
            </InfoTip>
          </div>
        )}

        {fabric && lines.length > 0 && (
          <table className="cad-table cad-table--edit material-table material-short" data-short-list>
            <thead>
              <tr>
                <th>FABRIC NAME</th>
                <th>PARTICULARS</th>
                <th>VENDOR CODE</th>
                <th>RATE</th>
                <th>TO ORDER (MTR)</th>
                <th>STATUS</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => {
                const fixed = !canEdit || locked(line)
                const row = cadRowById.get(line.cad_row_id)
                const needed = fabricRequired(line, entry.qty, tolerance)
                const item = line.id ? savedById.get(line.id) : null
                const changes = changesOf(line)
                const open = isOpen(line)
                return (
                  <Fragment key={line.key}>
                  <tr data-material-item={index + 1} className={`material-line ${index % 2 ? 'row--alt' : ''} ${item && itemState(item) === 'not_required' ? 'material-line--off' : ''}`} onClick={rowClick(line)}>
                    <td data-label="Fabric name">
                      <button type="button" className="material-toggle" aria-expanded={open} aria-label={`Details of line ${index + 1}`} onClick={() => toggle(line)}>
                        <span aria-hidden="true">{open ? '▾' : '▸'}</span> <span data-line-name>{fabricName(line.fabric_id) || 'Choose the fabric'}</span>
                      </button>
                    </td>
                    <td data-label="Particulars">{row ? particular(row.particular_id) : line.cad_row_id ? 'CAD' : 'Added by hand'}</td>
                    <td data-label="Vendor code">
                      {fixed ? (
                        vendorCode(line.vendor_id)
                      ) : (
                        <PickList
                          id={`material-${line.key}-vendor`}
                          options={vendorOptions}
                          value={line.vendor_id}
                          onChange={(value) => setLine(line.key, { vendor_id: value })}
                          placeholder={vendorOptions.length ? 'Select…' : 'No fabric vendor in Masters'}
                        />
                      )}
                    </td>
                    <td data-label="Rate">
                      {fixed ? (
                        line.rate
                      ) : (
                        <input
                          className="input"
                          inputMode="decimal"
                          aria-label={`Rate, line ${index + 1}`}
                          value={line.rate}
                          onChange={(event) => setLine(line.key, { rate: numberOnly(event.target.value) })}
                        />
                      )}
                    </td>
                    <td data-label="To order (mtr)" data-to-order title={needed ? `${formatQty(needed.base)} mtr before the extra${needed.byProduct ? `, of which ${formatQty(needed.byProduct)} mtr for by-products` : ''}` : ''}>
                      {needed ? needed.order : <span className="hint">—</span>}
                    </td>
                    <td data-label="Status">{item ? <ItemStanding item={item} /> : <span className="hint">Not saved</span>}</td>
                    <td className="material-actions">
                      {itemButtons(line, fabricName(line.fabric_id))}
                      {!fixed && (
                        <button type="button" className="btn btn--small" aria-label={`Remove line ${index + 1}`} onClick={() => removeLine(line.key)}>
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                  {open && (
                    <tr className="material-details" data-material-details={index + 1}>
                      <td colSpan={7}>
                        <div className="material-detail-grid">
                          <div className="fabric-cell">
                            <label className="field-label" htmlFor={`material-${line.key}-fabric`}>
                              Fabric name
                            </label>
                            {fixed ? (
                              <span>{fabricName(line.fabric_id)}</span>
                            ) : (
                              <PickList
                                id={`material-${line.key}-fabric`}
                                options={fabricOptions}
                                value={line.fabric_id}
                                clearable={false}
                                onChange={(value) => setLine(line.key, { fabric_id: value })}
                              />
                            )}
                          </div>
                          {[
                            ['msrmnt', 'Msrmnt', numberOnly],
                            ['pcs_in_layer', 'Pcs in layer', digitsOnly],
                            ['paina', 'Paina', numberOnly],
                            ['by_product', 'By-product', numberOnly, 'By-product (mtr / pc)'],
                          ].map(([field, label, clean, shownAs]) => (
                            <div key={field} className="fabric-cell" data-label={label}>
                              <span className="field-label">{shownAs ?? label}</span>
                              {fixed ? (
                                <span>{line[field] || '—'}</span>
                              ) : (
                                <input
                                  className="input"
                                  inputMode="decimal"
                                  aria-label={`${label}, line ${index + 1}`}
                                  value={line[field]}
                                  onChange={(event) => setLine(line.key, { [field]: clean(event.target.value) })}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                  {changes.length > 0 && (
                    <tr className="material-changed" data-row-changed={index + 1}>
                      <td colSpan={7}>
                        <strong>{locked(line) ? 'The drawing was changed after this was ordered or marked not required' : 'The drawing has changed'}:</strong>{' '}
                        {changes.map((change) => `${change.label} ${change.was || 'empty'} → ${change.now || 'empty'}`).join('; ')}.{' '}
                        {canEdit && !locked(line) && (
                          <button type="button" className="btn btn--small" onClick={() => takeChanges(line)}>
                            Update from drawing
                          </button>
                        )}
                      </td>
                    </tr>
                  )}
                  {line.cad_row_id && !cadRowById.has(line.cad_row_id) && (
                    <tr className="material-changed" data-row-gone={index + 1}>
                      <td colSpan={7}>
                        <strong>This row is no longer on a drawing of this item.</strong>
                        {canEdit && !locked(line) ? ' Remove it if it is not needed any more.' : ''}
                      </td>
                    </tr>
                  )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        )}
        {fabric && (
          <InfoTip>
            To order = Msrmnt ÷ No. of pcs in layer × {entry.qty} pcs
            {Number(tolerance) ? `, plus ${formatQty(tolerance)}% more,` : ','} rounded up to the next 10.
          </InfoTip>
        )}

        {skipped && (
          <p className="alert alert--ok" data-list-not-required>
            {kind === 'secondary_fabric' && 'Not required: the drawing of this item has no secondary fabric. A fabric can still be added by hand if needed.'}
            {kind === 'primary_accessory' && 'Not required: the CAD team marked this design as having no primary accessory.'}
            {kind === 'secondary_accessory' && (
              <>
                Marked as not required: this item has no secondary accessory.{' '}
                {canEdit && (
                  <button type="button" className="link link--strong" disabled={busy} onClick={() => markListNotRequired(false)}>
                    It needs one after all
                  </button>
                )}
              </>
            )}
          </p>
        )}
        {kind === 'secondary_accessory' && canEdit && !entry.notRequired?.secondary_accessory && saved.length === 0 && lines.length === 0 && (
          <div className="primary-add" data-list-skip>
            <button type="button" className="btn" disabled={busy} onClick={() => markListNotRequired(true)}>
              Not required
            </button>
            <InfoTip>For an item with no secondary accessory, in place of a list.</InfoTip>
          </div>
        )}
        {kind === 'secondary_accessory' && canEdit && (
          <div className="primary-pick" data-secondary-pick>
            <label className="field-label" htmlFor="secondary-pick">
              Secondary accessories of this item
            </label>
            <PickList
              id="secondary-pick"
              multiple
              options={accessoryOptions}
              value={tickedValues}
              onChange={setTicked}
              onCreate={tickTyped}
              createLabel={addLabel}
              placeholder="Tick the accessories…"
            />
            <InfoTip>
              Tick them from the accessories master, or type a new name to add it. A table opens below for each one to fill
              its details.
            </InfoTip>
          </div>
        )}
        {!fabric && lines.length > 0 && (
          <table className="cad-table cad-table--edit material-table material-short" data-short-list>
            <thead>
              <tr>
                <th>ACCESSORY</th>
                <th>NEEDED FOR {entry.qty} PCS</th>
                <th>VENDOR CODE</th>
                <th>RATE</th>
                <th>STATUS</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => {
                const fixed = !canEdit || locked(line)
                const item = line.id ? savedById.get(line.id) : null
                const whole = line.qty_type && !checkPrimaryLines([line])
                const open = isOpen(line)
                const name = line.accessory_id ? accessoryName(line.accessory_id) : line.new_accessory
                return (
                  <Fragment key={line.key}>
                    <tr data-material-item={index + 1} className={`material-line ${index % 2 ? 'row--alt' : ''} ${item && itemState(item) === 'not_required' ? 'material-line--off' : ''}`} onClick={rowClick(line)}>
                      <td data-label="Accessory">
                        <button type="button" className="material-toggle" aria-expanded={open} aria-label={`Details of line ${index + 1}`} onClick={() => toggle(line)}>
                          <span aria-hidden="true">{open ? '▾' : '▸'}</span> <span data-line-name>{name || 'Choose the accessory'}</span>
                        </button>
                      </td>
                      <td data-label={`Needed for ${entry.qty} pcs`} data-needed>
                        {whole ? accessoryRequiredText(line, combination, entry.qty) : <span className="hint">Details to fill</span>}
                      </td>
                      <td data-label="Vendor code">
                        <PickList
                          id={`material-${line.key}-vendor`}
                          options={vendorOptions}
                          value={line.vendor_id}
                          disabled={fixed}
                          onChange={(value) => setLine(line.key, { vendor_id: value })}
                          placeholder={vendorOptions.length ? 'Select…' : 'No accessory vendor in Masters'}
                        />
                      </td>
                      <td data-label="Rate">
                        <input
                          id={`material-${line.key}-rate`}
                          className="input"
                          inputMode="decimal"
                          aria-label={`Rate, line ${index + 1}`}
                          disabled={fixed}
                          value={line.rate}
                          onChange={(event) => setLine(line.key, { rate: numberOnly(event.target.value) })}
                        />
                      </td>
                      <td data-label="Status">{item ? <ItemStanding item={item} /> : <span className="hint">Not saved</span>}</td>
                      <td className="material-actions">
                        {itemButtons(line, name)}
                        {!fixed && (
                          <button type="button" className="btn btn--small" aria-label={`Remove line ${index + 1}`} onClick={() => removeLine(line.key)}>
                            Remove
                          </button>
                        )}
                      </td>
                    </tr>
                    {open && (
                      <tr className="material-details" data-material-details={index + 1}>
                        <td colSpan={6}>
                          <AccessoryLineEditor
                            line={line}
                            index={index}
                            sizes={sizes}
                            canEdit={!fixed}
                            fixedName={kind === 'secondary_accessory' && (line.ticked || line.id) ? tickedName(line) : null}
                            accessoryOptions={accessoryOptions}
                            addLabel={addLabel}
                            colours={data.colours}
                            onChange={(changes) => setLine(line.key, changes)}
                            onRemove={() => removeLine(line.key)}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        )}

        {canEdit && !starting && (
          <button
            type="button"
            className="btn btn--add"
            onClick={() => setLines((previous) => [...previous, { ...(fabric ? newFabricItem() : newAccessoryItem(sizes)), startOpen: true }])}
          >
            {fabric ? 'Add fabric' : 'Add accessory'}
          </button>
        )}

        {!inline && kind === 'primary_fabric' && drawing && (
          <section className="material-view" aria-label="Secondary fabric, to look at only" data-secondary-view>
            <h3 className="section-title">Secondary fabric (view only)</h3>
            {secondaryShown.length === 0 ? (
              <p className="hint">This drawing has no secondary fabric.</p>
            ) : (
              <table className="cad-table material-table">
                <thead>
                  <tr>
                    <th>FABRIC NAME</th>
                    <th>PARTICULARS</th>
                    <th>VENDOR CODE</th>
                    <th>RATE</th>
                    <th>TO ORDER (MTR)</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {secondaryShown.map((line) => {
                    const row = cadRowById.get(line.cad_row_id)
                    const needed = fabricRequired(line, entry.qty, tolerance)
                    const item = line.id ? secondarySaved.find((other) => other.id === line.id) : null
                    return (
                      <tr key={line.key}>
                        <td data-label="Fabric name">{fabricName(line.fabric_id) || <span className="badge badge--pending">Pending</span>}</td>
                        <td data-label="Particulars">{row ? particular(row.particular_id) : 'Added by hand'}</td>
                        <td data-label="Vendor code">{vendorCode(line.vendor_id) || '—'}</td>
                        <td data-label="Rate">{line.rate || '—'}</td>
                        <td data-label="To order (mtr)">{needed ? needed.order : '—'}</td>
                        <td data-label="Status">{item ? <ItemStanding item={item} /> : <span className="hint">Not on its list yet</span>}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
            <InfoTip>Its PO is raised from the secondary fabric list, once at least one primary fabric of this item is ordered.</InfoTip>
          </section>
        )}

        {confirmed && canEdit && (
          <section className="material-orders" aria-label="Purchase orders">
            <h3 className="section-title">Raise purchase orders</h3>
            {byVendor.size === 0 && <p className="hint">Nothing is waiting for a PO.</p>}
            {byVendor.size > 0 && waitsForPrimary && (
              <p className="hint" data-waits-primary>
                A PO can be raised here once at least one primary fabric of this item is ordered.
              </p>
            )}
            {byVendor.size > 0 && (
              <InfoTip>
                One PO per vendor. It carries everything on this list that is confirmed and still to order from that vendor. A PO
                is either primary or secondary, never both.
              </InfoTip>
            )}
            <div className="material-order-buttons">
              {byVendor.size > 1 && (
                <button
                  type="button"
                  className="btn btn--primary"
                  data-raise-all
                  disabled={dirty || waitsForPrimary}
                  title={dirty ? 'Save your changes first' : waitsForPrimary ? 'Order a primary fabric first' : ''}
                  onClick={() => onRaise({ family, ofKind: kind, all: true })}
                >
                  Raise all POs ({byVendor.size} vendors)
                </button>
              )}
              {[...byVendor.entries()].map(([vendorId, count]) => {
                const vendor = allVendors.find((row) => row.id === vendorId)
                return (
                  <button
                    key={vendorId}
                    type="button"
                    className={byVendor.size > 1 ? 'btn' : 'btn btn--primary'}
                    disabled={dirty || waitsForPrimary}
                    title={dirty ? 'Save your changes first' : waitsForPrimary ? 'Order a primary fabric first' : ''}
                    onClick={() => onRaise({ family, vendorId, ofKind: kind })}
                  >
                    Raise PO to {vendor?.code} ({count} {count === 1 ? 'item' : 'items'})
                  </button>
                )
              })}
            </div>
            {withoutVendor > 0 && (
              <p className="hint">
                {withoutVendor} {withoutVendor === 1 ? 'material has' : 'materials have'} no vendor yet. Choose the vendor
                to raise its PO, or mark it not required.
              </p>
            )}
            {dirty && byVendor.size > 0 && <p className="hint">Save your changes first, then raise the PO.</p>}
          </section>
        )}

        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}
      </div>
      {marking && (
        <NotRequiredDialog
          item={marking.item}
          name={marking.name}
          onClose={() => setMarking(null)}
          onDone={() => onChanged(`${marking.name} marked not required.`)}
        />
      )}
      {cadList && (
        <PrimaryAccessoryDialog
          sample={sample}
          sizeRatioId={entry.size_ratio_id}
          data={data}
          canEdit
          onClose={() => setCadList(false)}
          onSaved={async () => {
            await onReload()
            setCadList(false)
          }}
        />
      )}
      {drawingBox && drawing && drawingBox.mode === 'view' && (
        <Modal
          title={cadTitle(drawing)}
          trail={drawingTrail}
          onClose={() => setDrawingBox(null)}
          width={1100}
          footer={(requestClose) => (
            <button type="button" className="btn btn--primary" autoFocus onClick={requestClose}>
              Back to the list
            </button>
          )}
        >
          <div data-drawing-view>
            <CadCard cad={drawing} sample={sample} data={data} lookups={cadLookups} canCad={false} canFabric={false} onPrimary={() => {}} />
          </div>
        </Modal>
      )}
      {drawingBox && drawing && drawingBox.mode === 'edit' && (
        <CadForm
          cad={drawing}
          data={data}
          trail={drawingTrail}
          onClose={() => setDrawingBox(null)}
          onSaved={async () => {
            await onReload()
            setDrawingBox(null)
          }}
        />
      )}
      {drawingBox && drawing && drawingBox.mode === 'fabric' && (
        <CadFabricDialog
          cad={drawing}
          data={data}
          lookups={cadLookups}
          trail={drawingTrail}
          onClose={() => setDrawingBox(null)}
          onSaved={async () => {
            await onReload()
            setDrawingBox(null)
          }}
        />
      )}
    </ListShell>
  )
}
