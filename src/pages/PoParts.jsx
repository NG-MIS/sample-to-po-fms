import EditButton from '../components/EditButton.jsx'
import InfoTip from '../components/InfoTip.jsx'
import { defaultPromiseDays } from '../lib/wash.js'
import { useEffect, useImperativeHandle, useMemo, useState } from 'react'
import { digitsTyped, numberTyped } from '../lib/calc.js'
import Modal from '../components/Modal.jsx'
import PickList from '../components/PickList.jsx'
import { Field } from '../components/Field.jsx'
import { addLabelFor, cleanName, formatPrimaryQty, isTypedValue, namedOptions, pickValue, primaryLinesFor, sizeLabel, typedName } from '../lib/cad.js'
import { formatDate, formatDateTime, friendlyError, todayLocal } from '../lib/format.js'
import {
  KIND_LABEL,
  LENGTH_MODES,
  PO_KINDS,
  PO_KIND_LABEL,
  accessoryGroupsText,
  accessoryItemsPayload,
  checkPoLines,
  itemsOf,
  mergePoLines,
  piecesCovered,
  primaryLinesToBring,
  primaryStarted,
  toAccessoryItems,
  formatMoney,
  formatQty,
  newPoLine,
  orderableItems,
  poAmount,
  poLineColours,
  poLineName,
  poLookups,
  poVendor,
  poLinesForAccessoryItem,
  poLinesForFabricItem,
  poLinesPayload,
  promisedDate,
  readQty,
  withColours,
  toPoLines,
  vendorLabel,
  vendorOfItem,
} from '../lib/materials.js'
import { QTY_TYPE_LABEL } from '../lib/sampleAccessories.js'
import { callSampleAction } from '../lib/sampleData.js'
import { NotRequiredDialog } from './MaterialParts.jsx'
import { fullSetsNote, toFullSets } from '../lib/wishlist.js'

const numberOnly = numberTyped
const digitsOnly = digitsTyped
const TYPE_LABEL = { primary: 'Primary', secondary: 'Secondary' }
const text = (value) => (value === null || value === undefined || String(value).trim() === '' ? '' : String(Number(value)))

// A PO form is a box of its own, or (batch) one vendor's section of "Raise all POs".
function PoShell({ batch, children, ...box }) {
  if (!batch) return <Modal {...box}>{children}</Modal>
  return (
    <section className="po-batch-section" data-po-section aria-label={box.title}>
      <div className="po-batch-head">
        <h3 className="section-title">{batch.heading}</h3>
        <button type="button" className="btn btn--small" data-po-section-remove onClick={batch.onRemove}>
          Remove, raise later
        </button>
      </div>
      {children}
    </section>
  )
}

// ---------- Raising or changing a PO ----------
// Three ways in:
//   { entry, family, vendorId } - a PO from the material lists of a wishlist item
//   { entry, family, listKind } - the same, for one list with the vendor chosen here
//   ofKind - with a vendor: the one list the PO is for. A PO is either primary or
//            secondary, never both, so it carries the materials of one list only.
//   { open: true }              - an open order: anything, for any vendor
//   { po }                      - changing a raised PO (authority All)
//   batch - { qty, orderDate, heading, onRemove }: the form is one vendor's section of
//           "Raise all POs". The wishlist quantity and the order date are set once on top
//           for every section, and the sections are checked and raised together through
//           ref: { check(), raise(), typed() }.
// A PO from the lists is a short list, one row per material, like a shopping list:
//   carry      - what was typed before the form was put aside to change a list
//   onEditList - called with (kind, what was typed) to change the list of a row
//   onListChanged - called with what was typed, after a row was marked not required
export function PoForm({ entry, family, vendorId, listKind, ofKind, carry, onEditList, onListChanged, open = false, po, data, onClose, onSaved, batch = null, ref }) {
  const lookups = useMemo(() => poLookups(data), [data])
  const editing = Boolean(po)
  const isOpen = editing ? po.is_open : open
  const fromList = !isOpen
  const grocery = fromList && !editing
  const chooseVendor = grocery && !vendorId
  const linkedEntry = editing ? lookups.entry.get(po.wishlist_entry_id) : entry
  const tolerance = data.purchaseSettings?.fabric_tolerance ?? 0

  const [kind, setKind] = useState(editing ? po.kind : (family ?? 'fabric'))
  // The materials this PO carries, when it comes from the lists.
  const items = useMemo(
    () =>
      grocery
        ? orderableItems(entry, family).filter((item) => (chooseVendor ? !listKind || item.kind === listKind : vendorOfItem(item) === vendorId && (!ofKind || item.kind === ofKind)))
        : [],
    [grocery, chooseVendor, entry, family, vendorId, listKind, ofKind],
  )
  // With the vendor chosen here, it starts as the vendor the list already names, when it names one only.
  const listVendors = [...new Set(items.map(vendorOfItem).filter(Boolean))]
  const [vendor, setVendor] = useState(
    editing ? (po.fabric_vendor_id ?? po.accessory_vendor_id) : (vendorId ?? carry?.vendor ?? (listVendors.length === 1 ? listVendors[0] : null)),
  )
  const [qty, setQty] = useState(carry?.qty ?? (entry ? String(entry.qty) : ''))
  const [viewing, setViewing] = useState(null)
  const [skipping, setSkipping] = useState(null) // the material being marked not required
  const [wishlistId, setWishlistId] = useState(editing ? po.wishlist_entry_id : null)
  const [sampleId, setSampleId] = useState(editing ? po.sample_id : null)
  const [orderDate, setOrderDate] = useState(editing ? po.order_date : (carry?.orderDate ?? todayLocal()))
  const [remarks, setRemarks] = useState(editing ? (po.remarks ?? '') : (carry?.remarks ?? ''))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const combination = linkedEntry ? lookups.combination.get(linkedEntry.size_ratio_id) : null
  // The lines the materials come to for a wishlist quantity. A Length accessory keeps
  // the way it was being ordered (pieces or whole length).
  const linesFor = (pieces, previous) => {
    const forQty = { ...entry, qty: Number(pieces) > 0 ? Number(pieces) : entry.qty }
    return items.flatMap((item) =>
      family === 'fabric'
        ? poLinesForFabricItem(item, forQty, tolerance)
        : poLinesForAccessoryItem(item, forQty, combination, previous.find((line) => line.material_item_id === item.id)?.lengthMode ?? 'pcs'),
    )
  }
  // The promise days a line gets when none are typed: the number of its kind of PO,
  // from Masters > Numbering (primary or secondary, fabric or accessory, or an open order).
  const dayDefault = (line, ofKind = kind) => String(defaultPromiseDays(data.purchaseSettings, ofKind, line.material_item_id ? (line.item_type ?? 'primary') : null))
  const withDays = (list, ofKind = kind) => list.map((line) => (line.promise_days === '' ? { ...line, promise_days: dayDefault(line, ofKind) } : line))
  const initial = useMemo(() => {
    if (editing) return toPoLines(po, lookups.item)
    if (!fromList) return withDays([newPoLine({ unit: family === 'accessory' ? 'pcs' : 'mtr' })])
    const fresh = linesFor(carry?.qty ?? entry.qty, carry?.lines ?? [])
    return withDays(carry ? mergePoLines(fresh, carry.lines) : fresh)
    // The form starts from what is given.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [lines, setLines] = useState(initial)
  const dirty = editing || isOpen ? JSON.stringify(lines) !== JSON.stringify(initial) || remarks !== (po?.remarks ?? '') : true

  const setLine = (key, changes) => setLines((previous) => previous.map((line) => (line.key === key ? { ...line, ...changes } : line)))
  // Promise days: what is typed on the first line fills the lines that have none of their own.
  const setDays = (key, value) =>
    setLines((previous) => {
      const first = previous[0].key === key
      return previous.map((line) =>
        line.key === key ? { ...line, promise_days: value, daysOwn: true } : first && !line.daysOwn ? { ...line, promise_days: value } : line,
      )
    })
  // A Length accessory: pieces of each length, or its whole length in inches.
  const setLengthMode = (itemId, mode) =>
    setLines((previous) => {
      const at = previous.findIndex((line) => line.material_item_id === itemId)
      const old = previous[at]
      const fresh = poLinesForAccessoryItem(lookups.item.get(itemId), linkedEntry, combination, mode).map((line) => ({
        ...line,
        colours: old.colours,
        promise_days: old.promise_days,
        daysOwn: old.daysOwn,
      }))
      const rest = previous.filter((line) => line.material_item_id !== itemId)
      return [...rest.slice(0, at), ...fresh, ...rest.slice(at)]
    })

  const vendors = kind === 'fabric' ? data.fabricVendors : data.accessoryVendors
  const vendorOptions = vendors
    .filter((row) => row.is_active || row.id === vendor)
    .map((row) => ({ value: row.id, label: vendorLabel(row) }))
    .sort((a, b) => a.label.localeCompare(b.label))
  const masterItems = kind === 'fabric' ? data.fabrics : data.accessories
  const typedNames = [...new Set(lines.map((line) => line.new_name).filter(Boolean))]
  const itemOptions = namedOptions(masterItems, lines.map((line) => line.fabric_id ?? line.accessory_id).filter(Boolean), typedNames)
  const addItemLabel = addLabelFor(masterItems, typedNames)
  const typedColours = [...new Set(lines.flatMap((line) => line.colours))]
  const colourOptions = [...new Set([...data.colours.filter((row) => row.is_active).map((row) => row.name), ...typedColours])]
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({ value: name, label: name }))
  const addColourLabel = (typed) => {
    const name = cleanName(typed)
    if (!name || name.length > 60) return null
    return colourOptions.some((option) => option.label.toLowerCase() === name.toLowerCase()) ? null : `Add "${name}"`
  }
  const entryOptions = [...lookups.entry.values()]
    .map((row) => ({ value: row.id, label: row.wishlist_no }))
    .sort((a, b) => a.label.localeCompare(b.label))
  const sampleOptions = data.samples.map((row) => ({ value: row.id, label: row.sample_no })).sort((a, b) => a.label.localeCompare(b.label))

  const totals = lines.map((line) => readQty(line.qty_text, line.colourSpecific === false ? 0 : line.colours.length))
  const amounts = lines.map((line, index) =>
    totals[index].total !== undefined && /^\d+(\.\d+)?$/.test(line.rate.trim()) ? totals[index].total * Number(line.rate) : null,
  )
  const chosen = lines.filter((line) => line.on)
  const chosenAmounts = amounts.filter((_, index) => lines[index].on)
  const grandTotal = chosenAmounts.length && chosenAmounts.every((amount) => amount !== null) ? chosenAmounts.reduce((sum, amount) => sum + amount, 0) : null

  // Live figures of a PO from a list. For every line: how many pieces its total qty covers,
  // and how far it is from what the lot needs (extra or short). For the PO: the pieces all its
  // ticked lines cover together, which is what the line that covers the fewest allows.
  const lotQty = grocery && Number(qty) > 0 ? Number(qty) : null
  const figures = lines.map((line, index) => {
    const total = totals[index].total
    return {
      covers: total !== undefined ? piecesCovered(total, line.perPiece) : null,
      balance: total !== undefined && line.needed !== null ? Math.round((total - line.needed) * 100) / 100 : null,
    }
  })
  const counted = lines.map((line, index) => ({ line, covers: figures[index].covers })).filter((row) => row.line.on && row.line.perPiece > 0)
  const leastCovered = counted.filter((row) => row.covers !== null).reduce((least, row) => (least === null || row.covers < least.covers ? row : least), null)
  const poCovers = leastCovered?.covers ?? null
  const heldBackBy = leastCovered ? [poLineName(leastCovered.line, lookups), leastCovered.line.dimension].filter(Boolean).join(' ') : ''
  const withoutQty = counted.filter((row) => row.covers === null).length
  // a section of "Raise all POs" tells the top what it covers
  const tellFigures = batch?.onFigures
  useEffect(() => {
    tellFigures?.(poCovers, heldBackBy)
    // only a change of the figures is told
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poCovers, heldBackBy])

  // The wishlist quantity can be changed here: everything needed is worked out again.
  const qtyChanged = grocery && String(entry.qty) !== qty.trim()
  const [raisedFrom, setRaisedFrom] = useState(null)
  const changeQty = (value) => {
    setQty(value)
    setRaisedFrom(null)
    if (Number(value) > 0) setLines((previous) => withDays(mergePoLines(linesFor(value, previous), previous)))
  }
  // What was typed so far, to carry over while a list is changed.
  const typedSoFar = () => ({ lines, qty, vendor, orderDate, remarks })
  // Accessories of the CAD list that cannot be ordered yet: their details are pending there.
  const waiting =
    grocery && listKind === 'primary_accessory'
      ? primaryLinesToBring(primaryLinesFor(entry.sample, entry.size_ratio_id), itemsOf(entry, 'primary_accessory')).waiting
      : []

  // What is wrong with the form, or '' when the PO can be raised.
  const check = () => {
    if (!vendor) return 'Choose the vendor.'
    if (!orderDate) return 'Enter the order date.'
    if (orderDate > todayLocal()) return 'Order date cannot be in the future.'
    if (grocery && !/^\d{1,7}$/.test(qty.trim())) return 'Wishlist qty must be a whole number.'
    if (grocery && Number(qty) < 1) return 'Wishlist qty must be 1 or more.'
    if (grocery && chosen.length === 0) return 'Tick at least one line to order.'
    // the other fabrics and accessories wait for a primary fabric to be ordered
    if (grocery && !primaryStarted(entry) && !chosen.some((line) => lookups.item.get(line.material_item_id)?.kind === 'primary_fabric')) {
      return 'Order at least one primary fabric of this item first.'
    }
    return checkPoLines(grocery ? chosen : lines, kind, isOpen)
  }
  // Raises (or saves) the PO and gives its number. In a batch the wishlist quantity is
  // saved once by "Raise all POs", not by every section.
  const raise = async () => {
      if (qtyChanged && !batch) await callSampleAction('set_wishlist_qty', { p_id: entry.id, p_qty: Number(qty) })
      if (chooseVendor) {
        // the vendor and rate chosen here go on the list first: a PO is for the vendor its materials name
        const picked = new Map(chosen.map((line) => [line.material_item_id, line.rate.trim()]))
        for (const listOf of [...new Set(items.filter((item) => picked.has(item.id)).map((item) => item.kind))]) {
          const saved = itemsOf(entry, listOf)
          if (!saved.some((item) => picked.has(item.id) && (vendorOfItem(item) !== vendor || text(item.rate) !== text(picked.get(item.id))))) continue
          await callSampleAction('save_material_list', {
            p_wishlist_id: entry.id,
            p_kind: listOf,
            p_items: accessoryItemsPayload(toAccessoryItems(saved).map((line) => (picked.has(line.id) ? { ...line, vendor_id: vendor, rate: picked.get(line.id) } : line))),
            p_confirm: true,
          })
        }
      }
      const number = await callSampleAction('save_purchase_order', {
        p_id: po?.id ?? null,
        p_po: {
          kind,
          is_open: isOpen,
          wishlist_id: fromList ? entry?.id : wishlistId,
          sample_id: wishlistId ? null : sampleId,
          vendor_id: vendor,
          order_date: orderDate,
          remarks,
          // a line left with no promise days takes the default of its kind
          lines: poLinesPayload(withDays(grocery ? chosen : lines), kind),
        },
      })
      return number
  }
  const save = async (event) => {
    event.preventDefault()
    const problem = check()
    if (problem) return setError(problem)
    setBusy(true)
    setError('')
    try {
      await onSaved(await raise())
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }
  // One section of "Raise all POs": it follows the quantity and date set on top, and is
  // checked and raised from there.
  const batchQty = batch?.qty
  const batchDate = batch?.orderDate
  useEffect(() => {
    if (batchQty !== undefined && batchQty !== qty) changeQty(batchQty)
    if (batchDate !== undefined && batchDate !== orderDate) setOrderDate(batchDate)
    // only what is set on top moves a section
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchQty, batchDate])
  useImperativeHandle(ref, () => ({
    check: () => {
      const problem = check()
      setError(problem)
      return problem
    },
    raise,
    typed: typedSoFar,
  }))

  const title = editing
    ? `Change ${po.po_no}`
    : isOpen
      ? family ? `Open order: ${PO_KIND_LABEL[family].toLowerCase()}` : 'Open order'
      : chooseVendor
        ? `${listKind ? KIND_LABEL[listKind] : PO_KIND_LABEL[family]} PO: ${entry.wishlist_no}`
        : `${PO_KIND_LABEL[family]} PO: ${entry.wishlist_no}, ${vendors.find((row) => row.id === vendorId)?.code ?? ''}`

  return (
    <PoShell
      batch={batch}
      title={title}
      onClose={onClose}
      dirty={dirty}
      width={grocery ? 1240 : 1080}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="submit" form="po-form" className="btn btn--primary" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Raise PO'}
          </button>
        </>
      )}
    >
      <form id={batch ? undefined : 'po-form'} onSubmit={batch ? (event) => event.preventDefault() : save} noValidate>
        {isOpen && !editing && (
          <InfoTip>
            An order for anything: something lost, something to reorder, or something that was never on a material list.
          </InfoTip>
        )}
        <div className="po-head">
          {isOpen && !editing ? (
            <>
              {/* opened from the Fabric POs or Accessory POs screen, it is that kind */}
              {!family && (
                <Field label="Fabric or accessory" htmlFor="po-kind" required>
                  <PickList
                    id="po-kind"
                    options={PO_KINDS}
                    value={kind}
                    clearable={false}
                    onChange={(value) => {
                      if (value === kind) return
                      setKind(value)
                      setVendor(null)
                      setLines(withDays([newPoLine({ unit: value === 'fabric' ? 'mtr' : 'pcs' })], value))
                    }}
                  />
                </Field>
              )}
              <Field label="Vendor" htmlFor="po-vendor" required>
                <PickList id="po-vendor" options={vendorOptions} value={vendor} onChange={setVendor} />
              </Field>
              <Field label="For wishlist item" htmlFor="po-wishlist" hint="Optional.">
                <PickList
                  id="po-wishlist"
                  options={entryOptions}
                  value={wishlistId}
                  onChange={(value) => {
                    setWishlistId(value)
                    if (value) setSampleId(null)
                  }}
                />
              </Field>
              <Field label="Or for sample" htmlFor="po-sample" hint="Optional.">
                <PickList id="po-sample" options={sampleOptions} value={sampleId} disabled={Boolean(wishlistId)} onChange={setSampleId} />
              </Field>
            </>
          ) : (
            <dl className="details po-fixed" style={batch ? { display: 'none' } : undefined}>
              {!chooseVendor && (
                <div>
                  <dt>Vendor</dt>
                  <dd>{vendorLabel(vendors.find((row) => row.id === vendor))}</dd>
                </div>
              )}
              {linkedEntry && (
                <div>
                  <dt>Wishlist item</dt>
                  <dd>
                    {linkedEntry.wishlist_no}, {sizeLabel(combination)}
                    {grocery ? '' : `, ${linkedEntry.qty} pcs`}
                  </dd>
                </div>
              )}
              {editing && (
                <div>
                  <dt>PO</dt>
                  <dd>
                    {po.po_no}
                    {po.is_open ? ' (open order)' : ''}
                  </dd>
                </div>
              )}
            </dl>
          )}
          {chooseVendor && (
            <Field label="Vendor" htmlFor="po-vendor" required>
              <PickList id="po-vendor" options={vendorOptions} value={vendor} onChange={setVendor} />
            </Field>
          )}
          {grocery && !batch && (
            <Field label="Wishlist qty (pcs)" htmlFor="po-wishlist-qty" required note={`${raisedFrom ? `${fullSetsNote(raisedFrom, combination.pieces_per_set)} ` : ''}${qtyChanged ? `Was ${entry.qty}. Saved on the wishlist item when the PO is raised.` : ''}`}>
              <input id="po-wishlist-qty" className="input" data-no-calc inputMode="numeric" value={qty}
                onChange={(event) => changeQty(digitsOnly(event.target.value))}
                onBlur={() => {
                  const full = String(toFullSets(qty, combination?.pieces_per_set))
                  if (full === qty) return
                  const typed = qty
                  changeQty(full)
                  setRaisedFrom(typed)
                }}
              />
            </Field>
          )}
          {!batch && (
            <Field label="Order date" htmlFor="po-date" required>
              <input id="po-date" type="date" className="input" max={todayLocal()} value={orderDate} onChange={(event) => setOrderDate(event.target.value)} />
            </Field>
          )}
          <Field label={batch ? 'Remarks for this vendor' : 'Remarks'} htmlFor={`po-remarks${batch ? `-${vendorId}` : ''}`}>
            <input id={`po-remarks${batch ? `-${vendorId}` : ''}`} className="input" value={remarks} onChange={(event) => setRemarks(event.target.value)} />
          </Field>
        </div>

        {grocery && lines.length > 0 && (
          <div className="po-live" data-po-live>
            <span className="po-live-item">
              <span className="po-live-label">Lot qty</span>
              <strong data-live-lot>{lotQty !== null ? `${lotQty} pcs` : '—'}</strong>
            </span>
            <span className={`po-live-item${poCovers !== null && lotQty !== null ? (poCovers < lotQty ? ' po-live-item--short' : ' po-live-item--ok') : ''}`} data-live-covers>
              <span className="po-live-label">This PO covers</span>
              <strong>{poCovers !== null ? `${poCovers}${lotQty !== null ? ` of ${lotQty}` : ''} pcs` : '—'}</strong>
              {poCovers !== null && lotQty !== null && poCovers < lotQty && <span className="po-live-note">{lotQty - poCovers} pcs less, held back by {heldBackBy}</span>}
              {withoutQty > 0 && (
                <span className="po-live-note">
                  {withoutQty} {withoutQty === 1 ? 'line has' : 'lines have'} no qty yet
                </span>
              )}
            </span>
            <span className="po-live-item">
              <span className="po-live-label">Ticked lines</span>
              <strong>
                {chosen.length} of {lines.length}
              </strong>
            </span>
            <span className="po-live-item">
              <span className="po-live-label">Total amount</span>
              <strong data-live-amount>{grandTotal !== null ? formatMoney(grandTotal) : '—'}</strong>
            </span>
          </div>
        )}
        {grocery && (
          <div className="table-scroll">
            <table className="cad-table material-table po-grocery" data-po-grocery>
              <thead>
                <tr>
                  <th aria-label="On this PO" />
                  <th>{kind === 'fabric' ? 'FABRIC' : 'ACCESSORY'}</th>
                  <th>NEEDED</th>
                  <th>COLOURS</th>
                  <th title="For one colour when there is more than one colour">QTY *</th>
                  <th>TOTAL QTY</th>
                  <th>RATE *</th>
                  <th>AMOUNT</th>
                  <th>PROMISE DAYS</th>
                  {kind === 'fabric' && <th>FOLDS</th>}
                  {kind === 'fabric' && <th>PAINA</th>}
                  <th aria-label="Details" />
                </tr>
              </thead>
              <tbody>
                {lines.map((line, index) => {
                  const noColours = line.colourSpecific === false
                  const firstOfItem = lines.findIndex((other) => other.material_item_id === line.material_item_id) === index
                  const total = totals[index]
                  const item = lookups.item.get(line.material_item_id)
                  const name = poLineName(line, lookups)
                  const single = /^\d+(\.\d+)?$/.test(line.qty_text.trim()) ? Number(line.qty_text) : null
                  const eachCovers = single !== null ? piecesCovered(single, line.perPiece) : null
                  const allCovers = figures[index].covers
                  const balance = figures[index].balance
                  // one qty per colour (100+200+300): the pieces each colour covers
                  const parts = !total.error && line.qty_text.includes('+') ? line.qty_text.replace(/\s/g, '').split('+').map(Number) : []
                  const perColour = parts.length === line.colours.length ? parts.map((part, at) => ({ colour: line.colours[at], covers: piecesCovered(part, line.perPiece) })).filter((row) => row.covers !== null) : []
                  return (
                    <tr key={line.key} data-po-line={index + 1} className={line.on ? undefined : 'po-grocery-off'}>
                      <td data-label="On this PO">
                        <input
                          type="checkbox"
                          aria-label={`Order ${name} on this PO`}
                          checked={line.on}
                          onChange={(event) => setLine(line.key, { on: event.target.checked })}
                        />
                      </td>
                      <td data-label={kind === 'fabric' ? 'Fabric' : 'Accessory'} className="po-grocery-name">
                        <span className="po-line-name">
                        <strong>{name}</strong>
                        {line.item_type && <span className="badge badge--maybe">{TYPE_LABEL[line.item_type]}</span>}
                        {line.dimension && <span className="po-line-dimension">{line.dimension}</span>}
                        {firstOfItem && line.lengthMode && (
                          <span className="po-line-mode">
                            <PickList
                              id={`po-${line.key}-mode`}
                              options={LENGTH_MODES}
                              value={line.lengthMode}
                              clearable={false}
                              onChange={(value) => value !== line.lengthMode && setLengthMode(line.material_item_id, value)}
                            />
                          </span>
                        )}
                        </span>
                      </td>
                      <td data-label="Needed" data-needed title={line.required}>
                        {line.needed !== null ? (
                          <>
                            <strong data-needed-qty>
                              {formatQty(line.needed)} {line.unit}
                            </strong>
                            {lotQty !== null && (
                              <span className="po-grocery-under" data-needed-for>
                                for {lotQty} pcs
                              </span>
                            )}
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td data-label="Colours">
                        {noColours ? (
                          <span className="hint" data-colour-note={line.colourNote ? '' : undefined}>{line.colourNote ? `${line.colourNote}.` : 'No colour'}</span>
                        ) : (
                          <div className="po-line-colours">
                            <PickList
                              id={`po-${line.key}-colours`}
                              multiple
                              options={colourOptions}
                              value={line.colours}
                              onChange={(value) => setLine(line.key, withColours(line, value))}
                              onCreate={(typed) => setLine(line.key, withColours(line, [...line.colours, ...[].concat(typed).map(cleanName)]))}
                              createLabel={addColourLabel}
                            />
                            <span className="po-grocery-under">
                              <span data-colour-count>{line.colours.length}</span> {line.colours.length === 1 ? 'colour' : 'colours'}
                            </span>
                            {line.colourNote && (
                              <span className="po-grocery-under" data-colour-note>
                                {line.colourNote}.
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td data-label={line.colours.length > 1 ? 'Qty per colour' : 'Qty'}>
                        <input
                          id={`po-${line.key}-qty`}
                          className="input"
                          aria-label={`${line.colours.length > 1 ? 'Qty per colour' : 'Qty'} of ${name} (${line.unit})`}
                          value={line.qty_text}
                          onChange={(event) => setLine(line.key, { qty_text: event.target.value.replace(/[^\d.+\s]/g, '').replace(/(^|\+)(\s*)\./g, '$1$20.'), qtyOwn: true })}
                        />
                        <span className="po-grocery-under">
                          {line.unit}
                          {eachCovers !== null && line.colours.length > 1 && <span data-covers>, {eachCovers} pcs each colour</span>}
                        </span>
                        {perColour.length > 0 && (
                          <span className="po-grocery-under po-grocery-under--wrap" data-covers-colours>
                            {perColour.map((row) => `${row.colour} ${row.covers} pcs`).join(', ')}
                          </span>
                        )}
                        {line.needed !== null && !line.qtyOwn && line.colours.length > 1 && (
                          <span className="po-grocery-under" data-qty-split title="What is needed is divided equally between the colours, each share rounded up to the next 5. Type a qty to set it yourself.">
                            {formatQty(line.needed)} ÷ {line.colours.length}
                          </span>
                        )}
                        {line.qty_text.trim() !== '' && total.error && <span className="po-grocery-under error-text">{total.error}</span>}
                      </td>
                      <td data-label="Total qty">
                        <span data-total-qty>{total.total !== undefined ? `${formatQty(total.total)} ${line.unit}` : '—'}</span>
                        {allCovers !== null && (
                          <span className={`po-pill${lotQty !== null ? (allCovers < lotQty ? ' po-pill--short' : ' po-pill--ok') : ''}`} data-covers-total>
                            Covers {allCovers} pcs
                          </span>
                        )}
                        {balance !== null && balance !== 0 && (
                          <span className={`po-grocery-under ${balance < 0 ? 'po-balance--short' : 'po-balance--extra'}`} data-balance>
                            {formatQty(Math.abs(balance))} {line.unit} {balance < 0 ? 'short' : 'extra'}
                          </span>
                        )}
                      </td>
                      <td data-label="Rate">
                        <input
                          id={`po-${line.key}-rate`}
                          className="input"
                          aria-label={`Rate of ${name}`}
                          inputMode="decimal"
                          value={line.rate}
                          onChange={(event) => setLine(line.key, { rate: numberOnly(event.target.value), rateOwn: true })}
                        />
                      </td>
                      <td data-label="Amount">
                        <span data-amount>{amounts[index] !== null ? formatMoney(amounts[index]) : '—'}</span>
                      </td>
                      <td data-label="Promise days">
                        <input
                          id={`po-${line.key}-days`}
                          className="input"
                          aria-label={`Promise days of ${name}`}
                          inputMode="numeric"
                          value={line.promise_days}
                          placeholder={dayDefault(line)}
                          onChange={(event) => setDays(line.key, digitsOnly(event.target.value))}
                        />
                        <span className="po-grocery-under" data-promised>
                          {formatDate(promisedDate(orderDate, line.promise_days || dayDefault(line))) || '—'}
                        </span>
                      </td>
                      {kind === 'fabric' && (
                        <td data-label="Folds">
                          <input id={`po-${line.key}-folds`} className="input" aria-label={`Folds of ${name}`} value={line.folds} onChange={(event) => setLine(line.key, { folds: event.target.value })} />
                        </td>
                      )}
                      {kind === 'fabric' && (
                        <td data-label="Paina">
                          <input
                            id={`po-${line.key}-paina`}
                            className="input"
                            aria-label={`Paina of ${name}`}
                            inputMode="decimal"
                            value={line.paina}
                            onChange={(event) => setLine(line.key, { paina: numberOnly(event.target.value) })}
                          />
                        </td>
                      )}
                      <td data-label="Details" className="po-grocery-buttons">
                        <button type="button" className="btn btn--small" aria-label={`View ${name}`} onClick={() => setViewing(line)}>
                          View
                        </button>
                        {onEditList && item && (
                          <EditButton label={`Edit ${name}`} onClick={() => onEditList(item.kind, typedSoFar())} />
                        )}
                        {onListChanged && item && firstOfItem && (
                          <button type="button" className="btn btn--small" aria-label={`Mark ${name} not required`} onClick={() => setSkipping({ item, name })}>
                            Not required
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {waiting.map((line) => (
                  <tr key={line.id} className="po-grocery-off" data-po-waiting>
                    <td />
                    <td className="po-grocery-name">
                      <strong>{lookups.accessory.get(line.accessory_id)?.name}</strong>
                    </td>
                    <td colSpan={kind === 'fabric' ? 10 : 8}>
                      <span className="badge badge--pending">Details pending</span> <span className="hint">on the CAD list, so it cannot be ordered yet.</span>
                    </td>
                  </tr>
                ))}
                {lines.length === 0 && waiting.length === 0 && (
                  <tr>
                    <td colSpan={kind === 'fabric' ? 12 : 10} className="table-empty">
                      Nothing is waiting for a PO.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {!grocery && lines.map((line, index) => {
          const fromItem = Boolean(line.material_item_id)
          const noColours = line.colourSpecific === false
          const firstOfItem = fromItem && lines.findIndex((other) => other.material_item_id === line.material_item_id) === index
          const total = totals[index]
          return (
            <div key={line.key} className="po-line" data-po-line={index + 1}>
              <div className="po-line-top">
                <div className="po-line-name">
                  {fromItem || editing ? (
                    <>
                      <strong>{poLineName(line, lookups)}</strong>
                      {line.item_type && <span className="badge badge--maybe">{TYPE_LABEL[line.item_type]}</span>}
                      {line.dimension && fromItem && <span className="po-line-dimension">{line.dimension}</span>}
                    </>
                  ) : (
                    <div className="fabric-cell">
                      <label className="field-label" htmlFor={`po-${line.key}-item`}>
                        {kind === 'fabric' ? 'Fabric name' : 'Accessory name'}
                        <span className="field-required"> *</span>
                      </label>
                      <PickList
                        id={`po-${line.key}-item`}
                        options={itemOptions}
                        value={pickValue(line.fabric_id ?? line.accessory_id, line.new_name)}
                        onChange={(value) =>
                          setLine(
                            line.key,
                            isTypedValue(value)
                              ? { fabric_id: null, accessory_id: null, new_name: typedName(value) }
                              : { fabric_id: kind === 'fabric' ? value : null, accessory_id: kind === 'accessory' ? value : null, new_name: '' },
                          )
                        }
                        onCreate={(typed) => setLine(line.key, { fabric_id: null, accessory_id: null, new_name: cleanName(typed) })}
                        createLabel={addItemLabel}
                      />
                    </div>
                  )}
                </div>
                {firstOfItem && line.lengthMode && !editing && (
                  <div className="fabric-cell po-line-mode">
                    <label className="field-label" htmlFor={`po-${line.key}-mode`}>
                      Order the length
                    </label>
                    <PickList
                      id={`po-${line.key}-mode`}
                      options={LENGTH_MODES}
                      value={line.lengthMode}
                      clearable={false}
                      onChange={(value) => value !== line.lengthMode && setLengthMode(line.material_item_id, value)}
                    />
                  </div>
                )}
                {(isOpen || editing) && lines.length > 1 && (
                  <button
                    type="button"
                    className="btn btn--small fabric-remove"
                    aria-label={`Remove line ${index + 1}`}
                    onClick={() => setLines((previous) => previous.filter((other) => other.key !== line.key))}
                  >
                    Remove
                  </button>
                )}
              </div>
              {line.required && <p className="hint po-line-required">Needed: {line.required}.</p>}
              {line.colourNote && <p className="hint po-line-required" data-colour-note>{line.colourNote}.</p>}
              <div className="po-line-fields">
                {kind === 'accessory' && (!fromItem || editing) && (
                  <div className="fabric-cell">
                    <label className="field-label" htmlFor={`po-${line.key}-dimension`}>
                      Dimension
                    </label>
                    <input
                      id={`po-${line.key}-dimension`}
                      className="input"
                      value={line.dimension}
                      onChange={(event) => setLine(line.key, { dimension: event.target.value })}
                    />
                  </div>
                )}
                {kind === 'accessory' && !fromItem && (
                  <div className="fabric-cell">
                    <label className="field-label" htmlFor={`po-${line.key}-unit`}>
                      Ordered in
                    </label>
                    <PickList
                      id={`po-${line.key}-unit`}
                      options={[
                        { value: 'pcs', label: 'Pieces' },
                        { value: 'inch', label: 'Inches' },
                      ]}
                      value={line.unit}
                      clearable={false}
                      onChange={(value) => setLine(line.key, { unit: value })}
                    />
                  </div>
                )}
                {!noColours && (
                  <div className="fabric-cell po-line-colours">
                    <label className="field-label" htmlFor={`po-${line.key}-colours`}>
                      Colours name
                      {(kind === 'fabric' || line.colourSpecific) && <span className="field-required"> *</span>}
                    </label>
                    <PickList
                      id={`po-${line.key}-colours`}
                      multiple
                      options={colourOptions}
                      value={line.colours}
                      onChange={(value) => setLine(line.key, withColours(line, value))}
                      onCreate={(typed) => setLine(line.key, withColours(line, [...line.colours, ...[].concat(typed).map(cleanName)]))}
                      createLabel={addColourLabel}
                    />
                  </div>
                )}
                {!noColours && (
                  <div className="po-line-fact">
                    <span className="field-label">No. of colours</span>
                    <span data-colour-count>{line.colours.length}</span>
                  </div>
                )}
                <div className="fabric-cell">
                  <label className="field-label" htmlFor={`po-${line.key}-qty`}>
                    {line.colours.length > 1 ? "Qty per colour" : "Qty"} ({line.unit})<span className="field-required"> *</span>
                  </label>
                  <input
                    id={`po-${line.key}-qty`}
                    className="input"
                    value={line.qty_text}
                    onChange={(event) => setLine(line.key, { qty_text: event.target.value.replace(/[^\d.+\s]/g, '').replace(/(^|\+)(\s*)\./g, '$1$20.'), qtyOwn: true })}
                  />
                </div>
                <div className="po-line-fact">
                  <span className="field-label">Total qty</span>
                  <span data-total-qty>{total.total !== undefined ? `${formatQty(total.total)} ${line.unit}` : '—'}</span>
                </div>
                <div className="fabric-cell">
                  <label className="field-label" htmlFor={`po-${line.key}-rate`}>
                    Rate<span className="field-required"> *</span>
                  </label>
                  <input
                    id={`po-${line.key}-rate`}
                    className="input"
                    inputMode="decimal"
                    value={line.rate}
                    onChange={(event) => setLine(line.key, { rate: numberOnly(event.target.value) })}
                  />
                </div>
                <div className="po-line-fact">
                  <span className="field-label">Amount</span>
                  <span data-amount>{amounts[index] !== null ? formatMoney(amounts[index]) : '—'}</span>
                </div>
                <div className="fabric-cell">
                  <label className="field-label" htmlFor={`po-${line.key}-days`}>
                    Promise days
                  </label>
                  <input
                    id={`po-${line.key}-days`}
                    className="input"
                    inputMode="numeric"
                    value={line.promise_days}
                    placeholder={dayDefault(line)}
                    onChange={(event) => setDays(line.key, digitsOnly(event.target.value))}
                  />
                </div>
                <div className="po-line-fact">
                  <span className="field-label">Promised date</span>
                  <span data-promised>{formatDate(promisedDate(orderDate, line.promise_days || dayDefault(line))) || '—'}</span>
                </div>
                {kind === 'fabric' && (
                  <>
                    <div className="fabric-cell">
                      <label className="field-label" htmlFor={`po-${line.key}-folds`}>
                        Folds
                      </label>
                      <input id={`po-${line.key}-folds`} className="input" value={line.folds} onChange={(event) => setLine(line.key, { folds: event.target.value })} />
                    </div>
                    <div className="fabric-cell">
                      <label className="field-label" htmlFor={`po-${line.key}-paina`}>
                        Paina
                      </label>
                      <input
                        id={`po-${line.key}-paina`}
                        className="input"
                        inputMode="decimal"
                        value={line.paina}
                        onChange={(event) => setLine(line.key, { paina: numberOnly(event.target.value) })}
                      />
                    </div>
                  </>
                )}
              </div>
              {line.qty_text.trim() !== '' && total.error && <p className="hint error-text">{total.error}</p>}
              {line.needed !== null && !line.qtyOwn && line.colours.length > 1 && (
                <p className="hint" data-qty-split>
                  {formatQty(line.needed)} {line.unit} needed, divided between the {line.colours.length} colours and rounded up to the next 5:{' '}
                  {line.qty_text} {line.unit} of each colour. Type a qty to set it yourself.
                </p>
              )}
            </div>
          )
        })}
        {isOpen && (
          <button type="button" className="btn btn--add" onClick={() => setLines((previous) => [...previous, newPoLine({ unit: kind === 'fabric' ? 'mtr' : 'pcs', promise_days: previous[0]?.promise_days ?? '' })])}>
            Add line
          </button>
        )}
        <p className="po-total">
          Total amount: <strong data-po-total>{grandTotal !== null ? formatMoney(grandTotal) : '—'}</strong>
        </p>
        <InfoTip>
          {grocery ? 'Untick a line to leave it for another PO. The strip on top is live: the lot qty, the pieces this PO covers (what its ticked line that covers the fewest allows) and the amount. On each line, Needed is what the lot qty requires, Covers is how many pieces the qty you are ordering is enough for, and extra or short is the difference from Needed. ' : ''}
          Qty is for one colour: one number is taken for every colour (100 with 3 colours = 300). Or write one number
          per colour joined with +, like 100+200+300. Until you type a qty, what is needed is divided equally between
          the colours, each share rounded up to the next 5.
        </InfoTip>
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}
      </form>
      {skipping && (
        <NotRequiredDialog
          item={skipping.item}
          name={skipping.name}
          onClose={() => setSkipping(null)}
          onDone={() => {
            setSkipping(null)
            onListChanged(typedSoFar())
          }}
        />
      )}
      {viewing && (
        <Modal
          title={poLineName(viewing, lookups)}
          onClose={() => setViewing(null)}
          width={460}
          footer={(requestClose) => (
            <button type="button" className="btn btn--primary" autoFocus onClick={requestClose}>
              OK
            </button>
          )}
        >
          <PoLineDetails line={viewing} item={lookups.item.get(viewing.material_item_id)} sizes={combination?.sizes ?? []} />
        </Modal>
      )}
    </PoShell>
  )
}

// The full details of one row of the short list: what the material list says about it.
function PoLineDetails({ line, item, sizes }) {
  const facts = !item
    ? []
    : item.fabric_id
      ? [
          ['Msrmnt', text(item.msrmnt)],
          ['No. of pcs in layer', text(item.pcs_in_layer)],
          ['Paina', text(item.paina)],
          ['By-product cloth per garment', Number(item.by_product) ? `${text(item.by_product)} mtr` : ''],
          ['Cloth for one garment', line.perPiece ? `${formatQty(Math.round(line.perPiece * 10000) / 10000)} mtr` : ''],
        ]
      : [
          ['Measured in', QTY_TYPE_LABEL[item.qty_type] ?? ''],
          ['By size', accessoryGroupsText(item, sizes, formatPrimaryQty)],
          ['Colour', line.colourNote],
          ['Size of this line', line.dimension],
        ]
  return (
    <dl className="details details--stacked" data-po-line-details>
      {facts
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      <div>
        <dt>Needed</dt>
        <dd>{line.required || '—'}</dd>
      </div>
    </dl>
  )
}

// ---------- Cancelling a PO (authority All) ----------

function PoCancelDialog({ po, onClose, onDone }) {
  const [remarks, setRemarks] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await callSampleAction('cancel_purchase_order', { p_id: po.id, p_remarks: remarks })
      await onDone()
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }
  return (
    <Modal
      title={`Cancel ${po.po_no}`}
      onClose={onClose}
      dirty={remarks.trim() !== ''}
      width={440}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Keep the PO
          </button>
          <button type="submit" form="po-cancel-form" className="btn btn--danger" disabled={busy}>
            {busy ? 'Cancelling…' : 'Cancel the PO'}
          </button>
        </>
      )}
    >
      <form id="po-cancel-form" onSubmit={save} noValidate>
        <InfoTip>
          A cancelled PO stays in the list, marked Cancelled, and its number is not used again. Its materials can then be
          ordered again.
        </InfoTip>
        <Field label="Why it is cancelled" htmlFor="po-cancel-remarks">
          <input id="po-cancel-remarks" className="input" value={remarks} onChange={(event) => setRemarks(event.target.value)} />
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

// ---------- Looking at one PO ----------

export function PoView({ po, data, isAdmin, onClose, onEdit, onChanged, onTrack, onMessage }) {
  const lookups = useMemo(() => poLookups(data), [data])
  const [cancelling, setCancelling] = useState(false)
  const [error, setError] = useState('')
  const entry = lookups.entry.get(po.wishlist_entry_id)
  const sample = lookups.sample.get(po.sample_id)

  const pdf = async () => {
    setError('')
    try {
      const { exportPoPdf } = await import('../lib/poPdf.js')
      await exportPoPdf(po, lookups)
    } catch (failure) {
      setError(friendlyError(failure))
    }
  }

  return (
    <Modal
      title={`${po.po_no}${po.status === 'cancelled' ? ' (cancelled)' : ''}`}
      onClose={onClose}
      width={1080}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Close
          </button>
          {isAdmin && po.status === 'raised' && (
            <>
              <button type="button" className="btn btn--danger" onClick={() => setCancelling(true)}>
                Cancel PO
              </button>
              <button type="button" className="btn" onClick={onEdit}>
                Change
              </button>
            </>
          )}
          {onTrack && po.status === 'raised' && (
            <button type="button" className="btn" onClick={onTrack}>
              Receiving and follow-ups
            </button>
          )}
          {onMessage && po.status === 'raised' && (
            <button type="button" className="btn" onClick={onMessage}>
              WhatsApp message
            </button>
          )}
          <button type="button" className="btn btn--primary" onClick={pdf}>
            PDF
          </button>
        </>
      )}
    >
      <dl className="details">
        <div>
          <dt>PO number</dt>
          <dd>{po.po_no}</dd>
        </div>
        <div>
          <dt>Order date</dt>
          <dd>{formatDate(po.order_date)}</dd>
        </div>
        <div>
          <dt>Type</dt>
          <dd>
            {PO_KIND_LABEL[po.kind]}
            {po.is_open ? ', open order' : ''}
          </dd>
        </div>
        <div>
          <dt>Vendor</dt>
          <dd>{vendorLabel(poVendor(po, lookups))}</dd>
        </div>
        <div>
          <dt>Wishlist item</dt>
          <dd>{entry?.wishlist_no ?? <span className="hint">None</span>}</dd>
        </div>
        <div>
          <dt>Sample</dt>
          <dd>{sample?.sample_no ?? <span className="hint">None</span>}</dd>
        </div>
        <div>
          <dt>Raised by</dt>
          <dd>
            {lookups.person.get(po.created_by)?.name}, {formatDateTime(po.created_at)}
          </dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>
            <span className={`badge badge--${po.status === 'raised' ? 'completed' : 'skip'}`}>{po.status === 'raised' ? 'Raised' : 'Cancelled'}</span>
            {po.status === 'cancelled' && po.cancel_remarks ? ` ${po.cancel_remarks}` : ''}
          </dd>
        </div>
        {po.remarks && (
          <div>
            <dt>Remarks</dt>
            <dd>{po.remarks}</dd>
          </div>
        )}
      </dl>
      <PoLinesTable po={po} lookups={lookups} />
      <p className="po-total">
        Total amount: <strong>{formatMoney(poAmount(po))}</strong>
      </p>
      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}
      {cancelling && <PoCancelDialog po={po} onClose={() => setCancelling(false)} onDone={() => onChanged(`${po.po_no} cancelled.`)} />}
    </Modal>
  )
}

// The lines of a PO as a table: what, which colours, how much, at what rate, by when.
export function PoLinesTable({ po, lookups }) {
  const fabric = po.kind === 'fabric'
  return (
    <div className="po-view-scroll">
      <table className="cad-table po-view-table">
        <thead>
          <tr>
            <th>{fabric ? 'FABRIC NAME' : 'ACCESSORY NAME'}</th>
            <th>{fabric ? 'FABRIC TYPE' : 'TYPE'}</th>
            {!fabric && <th>DIMENSION</th>}
            <th>NO. OF COLOURS</th>
            <th>COLOURS NAME</th>
            <th>QTY</th>
            <th>TOTAL QTY</th>
            <th>RATE</th>
            <th>AMOUNT</th>
            <th>PROMISED DATE OF DELIVERY</th>
            {fabric && <th>FOLDS</th>}
            {fabric && <th>PAINA</th>}
          </tr>
        </thead>
        <tbody>
          {po.lines.map((line) => (
            <tr key={line.id}>
              <td>{poLineName(line, lookups)}</td>
              <td>{TYPE_LABEL[line.item_type] ?? ''}</td>
              {!fabric && <td>{line.dimension ?? ''}</td>}
              <td>{line.colours.length || ''}</td>
              <td>{poLineColours(line, lookups)}</td>
              <td>{line.qty_text}</td>
              <td>
                {formatQty(line.total_qty)} {line.unit}
              </td>
              <td>{formatMoney(line.rate)}</td>
              <td>{formatMoney(line.amount)}</td>
              <td>{formatDate(line.promised_date)}</td>
              {fabric && <td>{line.folds ?? ''}</td>}
              {fabric && <td>{line.paina === null ? '' : formatQty(line.paina)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
