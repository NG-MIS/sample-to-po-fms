import EditButton from '../components/EditButton.jsx'
import InfoTip from '../components/InfoTip.jsx'
import { Fragment, useMemo, useState } from 'react'
import { digitsTyped, numberTyped } from '../lib/calc.js'
import ClickableImage from '../components/ClickableImage.jsx'
import HoverCard from '../components/HoverCard.jsx'
import Modal from '../components/Modal.jsx'
import PickList from '../components/PickList.jsx'
import { Tick } from '../components/Field.jsx'
import {
  FABRIC_TYPES,
  COLOUR_FOLLOWS,
  FABRIC_TYPE_LABEL,
  colourText,
  accessoryUseCounts,
  addLabelFor,
  byProductPerGarment,
  byProductText,
  cadTitle,
  formatByProduct,
  newByProduct,
  rowByProduct,
  cadFabricPayload,
  cadRowPayload,
  cadUsedIn,
  checkCadFabricRows,
  checkCadRows,
  checkPrimaryLines,
  cleanName,
  formatPrimaryQty,
  groupSizes,
  isTypedValue,
  namedOptions,
  newCadRow,
  isPrimaryPending,
  linesForOtherSize,
  newPrimaryLine,
  primaryDetailsPending,
  primaryGist,
  primaryListState,
  primaryNoneFor,
  pickValue,
  primaryLinesFor,
  primaryPayload,
  rowsMissingFabricDetails,
  setGroupEnd,
  sizeLabel,
  sizeSpan,
  toCadFabricRows,
  toCadRows,
  withSetPcs,
  toPrimaryLines,
  typedName,
  typedValue,
} from '../lib/cad.js'
import { formatDateTime, friendlyError } from '../lib/format.js'
import { QTY_TYPES, QTY_TYPE_LABEL } from '../lib/sampleAccessories.js'
import { BUCKET, callSampleAction, isReadyForCad, latestImage } from '../lib/sampleData.js'
import { defaultCombination, ratioOptions, sizeOptions } from '../lib/wishlist.js'
import { notify } from '../lib/notice.js'

const numberOnly = numberTyped
const digitsOnly = digitsTyped
const formatNumber = (value) => (value === null || value === undefined ? '' : String(Number(value)))
const componentName = (data, id) => data.components.find((component) => component.id === id)?.name ?? ''
const formatRate = (value) => (value === null || value === undefined ? '' : Number(value).toFixed(2))

// ---------- One CAD, shown as a table like the CAD sheet ----------

export function CadCard({ alt, cad, sample, data, lookups, canCad, canFabric, onEdit, onCopy, onFabric, onPrimary }) {
  const combination = lookups.combination.get(cad.size_ratio_id)
  const image = latestImage(sample)
  const primary = primaryLinesFor(sample, cad.size_ratio_id)
  const assigned = sample.wishlist.filter((entry) => cad.wishlist_ids.includes(entry.id))
  const missing = rowsMissingFabricDetails(cad).length
  const usedIn = cadUsedIn(sample, cad)
  const accessoryNameOf = (id) => data.accessories.find((item) => item.id === id)?.name ?? ''

  return (
    <section className={alt ? 'cad-card cad-card--alt' : 'cad-card'} data-cad={cad.cad_no} aria-label={`CAD ${cad.cad_no}`}>
      <div className="cad-card-head">
        <h3 className="cad-no">
          {cad.name && <span className="cad-name" data-cad-name>{cad.name}</span>}
          <span className={cad.name ? 'cad-no-small' : undefined}>{cad.cad_no}</span>
        </h3>
        <span className="cad-entered" data-cad-entered>
          Entered by {lookups.person.get(cad.created_by) || 'someone not in the user master'}, {formatDateTime(cad.created_at)}
        </span>
        {/* how many wishlist items this drawing serves; which ones show on hover */}
        <span className="cad-used" data-cad-wishlist>
          Wishlist items:{' '}
          {assigned.length === 0 ? (
            <strong title="No wishlist item of this size yet">—</strong>
          ) : (
            <HoverCard
              label={`Wishlist items of ${cad.cad_no}`}
              content={
                <ul className="gist-list" data-cad-wishlist-tip>
                  {assigned.map((entry) => (
                    <li key={entry.id}>
                      <strong>{entry.wishlist_no}</strong>: {sizeLabel(lookups.combination.get(entry.size_ratio_id))}, {entry.qty} pcs
                    </li>
                  ))}
                </ul>
              }
            >
              <strong className="tip-text">{assigned.length}</strong>
            </HoverCard>
          )}
        </span>
        <span className="cad-used" data-cad-used title={usedIn.map((entry) => entry.wishlist_no).join(', ') || 'No material list has been made from this CAD yet'}>
          Used in material lists: <strong>{usedIn.length}</strong>
        </span>
        <span className="row-actions">
          {canFabric && (
            <button type="button" className={`btn btn--small ${missing ? 'btn--primary' : ''}`} onClick={() => onFabric(cad, sample)}>
              {missing ? 'Fill fabric' : 'Change fabric'}
            </button>
          )}
          {canCad && (
            <>
              <button type="button" className="btn btn--small" onClick={() => onCopy(cad, sample)}>
                Copy as new CAD
              </button>
              <EditButton onClick={() => onEdit(cad, sample)} />
            </>
          )}
        </span>
      </div>
      <div className="cad-sheet">
        <div className="cad-picture">
          {image ? (
            <ClickableImage bucket={BUCKET} path={image.path} alt={`${sample.sample_no} ${image.label.toLowerCase()} image`} size={120} />
          ) : (
            <span className="hint">No picture</span>
          )}
        </div>
        <div className="cad-tables">
          <table className="cad-table cad-table--head">
            <thead>
              <tr>
                <th>SAMPLE NUMBER</th>
                <th>DESIGN NUMBER</th>
                <th>SIZE</th>
                <th>RATIO</th>
                <th>NO. OF DRAWING</th>
                <th>PRIMARY ACCESSORY</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{sample.sample_no}</td>
                <td>{sample.design_no ?? <span className="hint">Not given yet</span>}</td>
                <td>{combination?.size}</td>
                <td>{combination?.ratio ?? <span className="hint">Not applicable</span>}</td>
                <td>{cad.rows.length}</td>
                <td>
                  {primary.length ? (
                    <span className="cell-buttons">
                      <HoverCard
                        label={`Primary accessories of ${sample.sample_no}, ${sizeLabel(combination)}`}
                        content={
                          <ul className="gist-list" data-primary-gist>
                            {primary.map((line) => (
                              <li key={line.id}>
                                <strong>{accessoryNameOf(line.accessory_id)}</strong>: {primaryGist(line, combination?.sizes ?? [])}
                              </li>
                            ))}
                          </ul>
                        }
                      >
                        <button type="button" className="btn btn--small" onClick={() => onPrimary(sample, cad.size_ratio_id, true)}>
                          View ({primary.length}){primaryListState(primary) === 'details' ? ', details pending' : ''}
                        </button>
                      </HoverCard>
                      {canCad && (
                        <EditButton data-primary-edit onClick={() => onPrimary(sample, cad.size_ratio_id)} />
                      )}
                    </span>
                  ) : (
                    <button type="button" className="btn btn--small" onClick={() => onPrimary(sample, cad.size_ratio_id)}>
                      {primaryNoneFor(sample, cad.size_ratio_id) ? 'Not required' : canCad ? 'Assign' : 'Not added yet'}
                    </button>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
          <table className="cad-table cad-table--rows">
            <thead>
              <tr>
                <th>PARTICULARS</th>
                <th>FABRIC TYPE</th>
                <th>MSRMNT</th>
                <th>PAINA</th>
                <th>NO. OF PCS IN LAYER</th>
                <th>NO OF PANELS</th>
                <th>COMPONENTS</th>
                <th>EFFICIENCY</th>
                <th>FABRIC</th>
                <th>VENDOR</th>
                <th>RATE</th>
              </tr>
            </thead>
            <tbody>
              {cad.rows.map((row, at) => (
                <Fragment key={row.id}>
                <tr className={at % 2 ? 'row--alt' : undefined}>
                  <td>{lookups.particular.get(row.particular_id)}</td>
                  <td>{FABRIC_TYPE_LABEL[row.fabric_type]}</td>
                  <td>{formatNumber(row.msrmnt)}</td>
                  <td>{formatNumber(row.paina)}</td>
                  <td>{formatNumber(row.pcs_in_layer)}</td>
                  <td>{formatNumber(row.panels)}</td>
                  <td>{(row.component_ids ?? []).map((id) => componentName(data, id)).join(', ')}</td>
                  <td>{row.efficiency === null || row.efficiency === undefined ? '' : `${formatNumber(row.efficiency)}%`}</td>
                  <td>{lookups.fabric.get(row.fabric_id) ?? <span className="badge badge--pending">Pending</span>}</td>
                  <td>{data.fabricVendors.find((vendor) => vendor.id === row.vendor_id)?.code}</td>
                  <td>{formatRate(row.rate)}</td>
                </tr>
                {(row.by_products ?? []).length > 0 && (
                  <tr className={`cad-by-row ${at % 2 ? 'row--alt' : ''}`} data-cad-by>
                    <td colSpan={11}>
                      <span className="cad-by-text">
                        <strong>By-product:</strong> {row.by_products.map(byProductText).join('; ')}. Extra cloth: {formatByProduct(rowByProduct(row))} mtr per garment.
                      </span>
                    </td>
                  </tr>
                )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

// ---------- The drawing rows of one CAD, as an editable table ----------

//   components - the components of the sample: [{ value, label }]
function CadRowsEditor({ rows, onChange, particulars, typedNames, idPrefix, components, setPcs = null }) {
  const setRow = (key, changes) => onChange(rows.map((row) => (row.key === key ? { ...row, ...changes } : row)))
  const usedIds = rows.map((row) => row.particular_id).filter(Boolean)
  const options = namedOptions(particulars, usedIds, typedNames)
  const addLabel = addLabelFor(particulars, typedNames)

  return (
    <div className="cad-edit">
      <table className="cad-table cad-table--edit cad-table--rows">
        <thead>
          <tr>
            <th>PARTICULARS *</th>
            <th>FABRIC TYPE *</th>
            <th>MSRMNT *</th>
            <th>PAINA *</th>
            <th title="Filled with the pcs in a set of the chosen size and ratio. Type over it to change it.">NO. OF PCS IN LAYER *</th>
            <th>NO OF PANELS *</th>
            <th>COMPONENTS *</th>
            <th>EFFICIENCY % *</th>
            <th aria-label="Remove" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <Fragment key={row.key}>
            <tr data-cad-row={index + 1} className={index % 2 ? 'row--alt' : undefined}>
              <td data-label="Particulars">
                <PickList
                  id={`${idPrefix}-${row.key}-particular`}
                  options={options}
                  value={pickValue(row.particular_id, row.new_particular)}
                  onChange={(value) =>
                    setRow(
                      row.key,
                      isTypedValue(value)
                        ? { particular_id: null, new_particular: typedName(value) }
                        : { particular_id: value, new_particular: '' },
                    )
                  }
                  onCreate={(typed) => setRow(row.key, { particular_id: null, new_particular: cleanName(typed) })}
                  createLabel={addLabel}
                />
              </td>
              <td data-label="Fabric type">
                <PickList
                  id={`${idPrefix}-${row.key}-type`}
                  options={FABRIC_TYPES}
                  value={row.fabric_type}
                  clearable={false}
                  onChange={(value) => setRow(row.key, { fabric_type: value })}
                />
              </td>
              <td data-label="Msrmnt">
                <input className="input" inputMode="decimal" aria-label={`Msrmnt, row ${index + 1}`} value={row.msrmnt} onChange={(event) => setRow(row.key, { msrmnt: numberOnly(event.target.value) })} />
              </td>
              <td data-label="Paina">
                <input className="input" inputMode="decimal" aria-label={`Paina, row ${index + 1}`} value={row.paina} onChange={(event) => setRow(row.key, { paina: numberOnly(event.target.value) })} />
              </td>
              <td data-label="No. of pcs in layer">
                <input className="input" inputMode="numeric" aria-label={`No. of pcs in layer, row ${index + 1}`} value={row.pcs_in_layer} onChange={(event) => setRow(row.key, { pcs_in_layer: digitsOnly(event.target.value), pcsAuto: false })} />
              </td>
              <td data-label="No of panels">
                <input className="input" inputMode="numeric" aria-label={`No of panels, row ${index + 1}`} value={row.panels} onChange={(event) => setRow(row.key, { panels: digitsOnly(event.target.value) })} />
              </td>
              <td data-label="Components">
                <PickList
                  id={`${idPrefix}-${row.key}-components`}
                  multiple
                  options={components}
                  value={row.component_ids}
                  onChange={(value) => setRow(row.key, { component_ids: value })}
                  placeholder={components.length === 0 ? 'Choose the sample first' : components.length === 1 ? components[0].label : 'Select…'}
                  disabled={components.length === 0}
                />
              </td>
              <td data-label="Efficiency %">
                <input className="input" inputMode="decimal" aria-label={`Efficiency, row ${index + 1}`} value={row.efficiency} onChange={(event) => setRow(row.key, { efficiency: numberOnly(event.target.value) })} />
              </td>
              <td>
                <span className="row-actions">
                  <button
                    type="button"
                    className="btn btn--small"
                    aria-label={`Add a by-product to row ${index + 1}`}
                    title="Cloth this row needs that is not in the drawing, such as a flower or piping"
                    onClick={() => setRow(row.key, { by_products: [...row.by_products, newByProduct()] })}
                  >
                    + By-product
                  </button>
                  <button
                    type="button"
                    className="btn btn--small"
                    aria-label={`Remove drawing row ${index + 1}`}
                    onClick={() => onChange(rows.filter((item) => item.key !== row.key))}
                  >
                    Remove
                  </button>
                </span>
              </td>
            </tr>
            {row.by_products.length > 0 && (
              <tr className={`cad-by-row ${index % 2 ? 'row--alt' : ''}`} data-cad-by={index + 1}>
                <td colSpan={9}>
                  <div className="cad-by">
                    <strong>By-product consumption</strong>
                    {row.by_products.map((item, at) => {
                      const setItem = (changes) =>
                        setRow(row.key, { by_products: row.by_products.map((other) => (other.key === item.key ? { ...other, ...changes } : other)) })
                      const label = (what) => `${what}, by-product ${at + 1} of row ${index + 1}`
                      return (
                        <div key={item.key} className="cad-by-line" data-by-line={at + 1}>
                          <input className="input cad-by-name" aria-label={label('Item')} placeholder="Item, e.g. flower" value={item.name} onChange={(event) => setItem({ name: event.target.value })} />
                          <span>in</span>
                          <input className="input cad-by-num" inputMode="decimal" aria-label={label('Metres of cloth')} placeholder="mtr" value={item.mtr} onChange={(event) => setItem({ mtr: numberOnly(event.target.value) })} />
                          <span>mtr there are</span>
                          <input className="input cad-by-num" inputMode="numeric" aria-label={label('Pieces made')} placeholder="pcs" value={item.pcs} onChange={(event) => setItem({ pcs: digitsOnly(event.target.value) })} />
                          <span>pcs made, and</span>
                          <input className="input cad-by-num" inputMode="numeric" aria-label={label('Pieces per garment')} value={item.per_garment} onChange={(event) => setItem({ per_garment: digitsOnly(event.target.value) })} />
                          <span>pcs go on one garment</span>
                          <span className="hint" data-by-result>
                            {byProductPerGarment(item) > 0 ? `= ${formatByProduct(byProductPerGarment(item))} mtr per garment` : ''}
                          </span>
                          <button
                            type="button"
                            className="btn btn--small"
                            aria-label={`Remove by-product ${at + 1} of row ${index + 1}`}
                            onClick={() => setRow(row.key, { by_products: row.by_products.filter((other) => other.key !== item.key) })}
                          >
                            Remove
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </td>
              </tr>
            )}
            </Fragment>
          ))}
        </tbody>
      </table>
      <button type="button" className="btn btn--small" onClick={() => onChange(withSetPcs([...rows, newCadRow()], setPcs))}>
        Add drawing row
      </button>
    </div>
  )
}

let tableCounter = 0
// A new table starts with 5 empty rows; the ones left empty are dropped when it is saved.
const blankRows = () => Array.from({ length: 5 }, newCadRow)
const newTable = (changes = {}) => ({ key: `table-${++tableCounter}`, id: null, name: '', size: null, size_ratio_id: null, rows: blankRows(), ...changes })

// ---------- New CAD (one or several tables at once), or edit one CAD ----------
//   cad    - the CAD being edited, or null for new
//   start  - for a new CAD: { sample, sizeRatioId, copyFrom } to begin from
export function CadForm({ cad, start, data, onClose, onSaved, onPrimary, trail }) {
  const isNew = !cad
  const combinationOf = (id) => data.sizeRatios.find((row) => row.id === id)
  // Pcs in a set of a size and ratio, from the Sizes and ratios master.
  const piecesOf = (id) => combinationOf(id)?.pieces_per_set ?? null
  const approved = useMemo(
    () => data.samples.filter(isReadyForCad),
    [data],
  )
  const [sampleId, setSampleId] = useState(cad?.sample_id ?? start?.sample?.id ?? null)
  const sample = data.samples.find((item) => item.id === sampleId)
  const sampleComponentIds = useMemo(() => sample?.component_ids ?? [], [sample])
  const componentOptions = sampleComponentIds
    .map((id) => ({ value: id, label: componentName(data, id) }))
    .sort((a, b) => a.label.localeCompare(b.label))
  const picture = sample ? latestImage(sample) : null

  const initial = useMemo(() => {
    if (cad) {
      return [newTable({ id: cad.id, name: cad.name ?? '', size: combinationOf(cad.size_ratio_id)?.size ?? null, size_ratio_id: cad.size_ratio_id, rows: toCadRows(cad) })]
    }
    const from = start?.copyFrom
    const sizeRatioId = from?.size_ratio_id ?? start?.sizeRatioId ?? null
    return [
      newTable({
        size: combinationOf(sizeRatioId)?.size ?? null,
        size_ratio_id: sizeRatioId,
        rows: from ? toCadRows(from, false) : withSetPcs(blankRows(), piecesOf(sizeRatioId)),
      }),
    ]
    // The form starts from what it was opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [tables, setTables] = useState(initial)
  const [savedKeys, setSavedKeys] = useState([]) // tables already saved, when a later one failed
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // A change of size or ratio also refills No. of pcs in layer on the rows where it was not typed.
  const setTable = (key, changes) =>
    setTables((previous) =>
      previous.map((table) => {
        if (table.key !== key) return table
        const next = { ...table, ...changes }
        return 'size_ratio_id' in changes ? { ...next, rows: withSetPcs(next.rows, piecesOf(next.size_ratio_id)) } : next
      }),
    )
  const typedNames = [...new Set(tables.flatMap((table) => table.rows.map((row) => row.new_particular)).filter(Boolean))]
  const snapshot = (list) => JSON.stringify(list.map((table) => [table.name.trim(), table.size_ratio_id, cadRowPayload(table.rows)]))
  // Components belong to a sample, so another sample starts with none picked.
  const changeSample = (id) => {
    setSampleId(id)
    setTables((previous) => previous.map((table) => ({ ...table, rows: table.rows.map((row) => ({ ...row, component_ids: [] })) })))
  }
  const dirty = sampleId !== (cad?.sample_id ?? start?.sample?.id ?? null) || snapshot(tables) !== snapshot(initial)
  const sampleOptions = approved
    .map((item) => ({ value: item.id, label: item.design_no ? `${item.sample_no} · design ${item.design_no}` : item.sample_no }))
    .sort((a, b) => a.label.localeCompare(b.label))

  const save = async (event) => {
    event.preventDefault()
    if (!sampleId) return setError('Choose the sample.')
    // a drawing name is used once in a sample: not by another drawing saved for it, and not twice here
    const sameName = (a, b) => a.trim().replace(/\s+/g, ' ').toLowerCase() === b.trim().replace(/\s+/g, ' ').toLowerCase()
    const savedNames = (sample?.cads ?? []).filter((other) => other.name && !tables.some((table) => table.id === other.id)).map((other) => other.name)
    for (const [index, table] of tables.entries()) {
      const name = tables.length > 1 ? `CAD ${index + 1}: ` : ''
      if (!table.name.trim()) return setError(`${name}Give the drawing a name.`)
      if (savedNames.some((other) => sameName(other, table.name)) || tables.some((other, at) => at < index && sameName(other.name, table.name))) {
        return setError(`${name}This sample already has a drawing named ${table.name.trim()}. Give this drawing another name.`)
      }
      if (!table.size_ratio_id) return setError(`${name}Choose the size, and the ratio when the size has ratios.`)
      const problem = checkCadRows(table.rows, sampleComponentIds)
      if (problem) return setError(name + problem)
    }
    setBusy(true)
    setError('')
    const done = [...savedKeys]
    const numbers = []
    const sizes = []
    try {
      for (const table of tables) {
        if (done.includes(table.key)) continue
        const number = await callSampleAction('save_cad', {
          p_id: table.id,
          p_sample_id: sampleId,
          p_size_ratio_id: table.size_ratio_id,
          p_rows: cadRowPayload(table.rows, sampleComponentIds),
          p_name: table.name.trim().replace(/\s+/g, ' '),
        })
        numbers.push(number)
        done.push(table.key)
        sizes.push(table.size_ratio_id)
      }
      // the wishlist items that pick these CADs up: same sample, size and ratio
      const serves = sample.wishlist.filter((entry) => sizes.includes(entry.size_ratio_id)).map((entry) => entry.wishlist_no)
      notify(`${numbers.join(', ')} saved.`)
      await onSaved(numbers, serves)
    } catch (failure) {
      setSavedKeys(done)
      setError(
        (numbers.length ? `Saved ${numbers.join(', ')}. The next one was not saved: ` : '') + friendlyError(failure),
      )
      setBusy(false)
    }
  }

  return (
    <Modal
      title={isNew ? 'New CAD' : `Edit ${cad.cad_no}`}
      trail={trail}
      onClose={onClose}
      dirty={dirty}
      width={1100}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="submit" form="cad-form" className="btn btn--primary" disabled={busy}>
            {busy ? 'Saving…' : tables.length > 1 ? `Save ${tables.length} CADs` : 'Save CAD'}
          </button>
        </>
      )}
    >
      <form id="cad-form" onSubmit={save} noValidate>
        <div className="field cad-sample-field">
          <label className="field-label" htmlFor="cad-sample">
            Sample<span className="field-required"> *</span>
          </label>
          <PickList
            id="cad-sample"
            options={isNew ? sampleOptions : [{ value: sample.id, label: sample.sample_no }]}
            value={sampleId}
            clearable={false}
            disabled={!isNew}
            onChange={changeSample}
            placeholder={sampleOptions.length ? 'Select…' : 'No sample has its final approval yet'}
          />
          {isNew && <InfoTip>Only samples whose final approval is Yes are listed.</InfoTip>}
        </div>
        {sample && (
          <div className="cad-form-picture" data-cad-picture>
            {picture ? (
              <ClickableImage bucket={BUCKET} path={picture.path} alt={`${sample.sample_no} ${picture.label.toLowerCase()} image`} size={110} />
            ) : (
              <span className="hint">No picture</span>
            )}
            <span className="hint">
              {sample.sample_no}
              {picture ? `, ${picture.label.toLowerCase()} image` : ''}
            </span>
          </div>
        )}

        {tables.map((table, index) => {
          const ratios = table.size ? ratioOptions(data.sizeRatios, table.size, table.size_ratio_id) : []
          const locked = Boolean(cad) && cadUsedIn(sample, cad).length > 0
          const primary = sample && table.size_ratio_id ? primaryLinesFor(sample, table.size_ratio_id) : null
          const others = sample ? sample.cads.filter((item) => item.id !== table.id) : []
          const saved = savedKeys.includes(table.key)
          return (
            <fieldset key={table.key} className="cad-form-table" data-cad-table={index + 1} disabled={saved}>
              <legend>
                {isNew ? `CAD ${index + 1}` : cad.cad_no}
                {saved && ' (saved)'}
              </legend>
              <div className="cad-form-top">
                <div className="field">
                  <label className="field-label" htmlFor={`cad-${table.key}-name`}>
                    Drawing name<span className="field-required"> *</span>
                  </label>
                  <input
                    id={`cad-${table.key}-name`}
                    className="input"
                    maxLength={80}
                    value={table.name}
                    onChange={(event) => setTable(table.key, { name: event.target.value })}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor={`cad-${table.key}-size`}>
                    Size<span className="field-required"> *</span>
                  </label>
                  <PickList
                    id={`cad-${table.key}-size`}
                    options={sizeOptions(data.sizeRatios, table.size_ratio_id)}
                    value={table.size}
                    clearable={false}
                    disabled={locked}
                    onChange={(size) => setTable(table.key, { size, size_ratio_id: defaultCombination(data.sizeRatios, size) })}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor={`cad-${table.key}-ratio`}>
                    Ratio
                  </label>
                  <PickList
                    id={`cad-${table.key}-ratio`}
                    options={ratios}
                    value={ratios.length ? table.size_ratio_id : null}
                    clearable={false}
                    disabled={locked || ratios.length === 0}
                    onChange={(value) => setTable(table.key, { size_ratio_id: value })}
                    placeholder={table.size ? 'Not applicable' : 'Pick the size first'}
                  />
                </div>
                {isNew && (
                  <div className="field">
                    <label className="field-label" htmlFor={`cad-${table.key}-copy`}>
                      Copy rows from
                    </label>
                    <PickList
                      id={`cad-${table.key}-copy`}
                      options={others.map((item) => ({
                        value: item.id,
                        label: `${cadTitle(item)} (${sizeLabel(combinationOf(item.size_ratio_id))})`,
                      }))}
                      value={null}
                      onChange={(id) => {
                        const from = others.find((item) => item.id === id)
                        if (from) setTable(table.key, { rows: toCadRows(from, false) })
                      }}
                      placeholder={others.length ? 'An existing CAD of this sample…' : 'This sample has no CAD yet'}
                      disabled={others.length === 0}
                    />
                  </div>
                )}
                <div className="field">
                  <span className="field-label">Primary accessory list</span>
                  {primary === null ? (
                    <p className="hint cad-primary-state">Choose the sample and size first.</p>
                  ) : (
                    <p className="cad-primary-state">
                      <span className={`badge badge--${['added', 'none'].includes(primaryListState(primary, primaryNoneFor(sample, table.size_ratio_id))) ? 'completed' : 'pending'}`}>
                        {primary.length ? `Added (${primary.length})${primaryListState(primary) === 'details' ? ', details pending' : ''}` : primaryNoneFor(sample, table.size_ratio_id) ? 'Not required' : 'Not added yet'}
                      </span>{' '}
                      <button type="button" className="btn btn--small" onClick={() => onPrimary(sample, table.size_ratio_id)}>
                        {primary.length ? 'View or change' : 'Add primary accessory now'}
                      </button>
                    </p>
                  )}
                </div>
              </div>
              {locked && <p className="hint">A material list was made from this CAD, so its size and ratio are locked.</p>}
              <CadRowsEditor
                rows={table.rows}
                onChange={(rows) => setTable(table.key, { rows })}
                particulars={data.cadParticulars}
                typedNames={typedNames}
                idPrefix={`cad-${table.key}`}
                components={componentOptions}
                setPcs={piecesOf(table.size_ratio_id)}
              />
              {isNew && tables.length > 1 && !saved && (
                <button
                  type="button"
                  className="btn btn--small cad-remove-table"
                  onClick={() => setTables((previous) => previous.filter((item) => item.key !== table.key))}
                >
                  Remove CAD {index + 1}
                </button>
              )}
            </fieldset>
          )
        })}

        {isNew && (
          <button type="button" className="btn" onClick={() => setTables((previous) => [...previous, newTable()])}>
            Add another CAD for this sample
          </button>
        )}
        <InfoTip>
          Fabric name, vendor and rate of each row are filled in afterwards by the people who look after the sample.
        </InfoTip>
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}

// ---------- Fabric, vendor and rate of the rows of one CAD ----------

export function CadFabricDialog({ cad, data, lookups, onClose, onSaved, trail }) {
  const initial = useMemo(() => toCadFabricRows(cad), [cad])
  const [rows, setRows] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const setRow = (id, changes) => setRows((previous) => previous.map((row) => (row.id === id ? { ...row, ...changes } : row)))
  const dirty = JSON.stringify(cadFabricPayload(rows)) !== JSON.stringify(cadFabricPayload(initial))

  const typedNames = [...new Set(rows.map((row) => row.new_fabric).filter(Boolean))]
  const fabricOptions = namedOptions(data.fabrics, cad.rows.map((row) => row.fabric_id).filter(Boolean), typedNames)
  const addLabel = addLabelFor(data.fabrics, typedNames)
  const savedVendors = cad.rows.map((row) => row.vendor_id)
  const vendorOptions = data.fabricVendors
    .filter((vendor) => vendor.is_active || savedVendors.includes(vendor.id))
    .map((vendor) => ({ value: vendor.id, label: vendor.is_active ? vendor.code : `${vendor.code} (inactive)` }))
    .sort((a, b) => a.label.localeCompare(b.label))

  const save = async (event) => {
    event.preventDefault()
    const problem = checkCadFabricRows(rows)
    if (problem) return setError(problem)
    setBusy(true)
    setError('')
    try {
      await callSampleAction('save_cad_fabrics', { p_cad_id: cad.id, p_rows: cadFabricPayload(rows) })
      notify(`Fabric of ${cad.cad_no} saved.`)
      await onSaved()
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={`Fabric of ${cad.cad_no}`}
      trail={trail}
      onClose={onClose}
      dirty={dirty}
      width={900}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="submit" form="cad-fabric-form" className="btn btn--primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save fabric'}
          </button>
        </>
      )}
    >
      <form id="cad-fabric-form" onSubmit={save} noValidate>
        <table className="cad-table cad-table--edit">
          <thead>
            <tr>
              <th>PARTICULARS</th>
              <th>FABRIC TYPE</th>
              <th>FABRIC NAME</th>
              <th>VENDOR CODE</th>
              <th>RATE</th>
            </tr>
          </thead>
          <tbody>
            {cad.rows.map((saved, index) => {
              const row = rows.find((item) => item.id === saved.id)
              return (
                <tr key={saved.id} data-fabric-row={index + 1}>
                  <td data-label="Particulars">{lookups.particular.get(saved.particular_id)}</td>
                  <td data-label="Fabric type">{FABRIC_TYPE_LABEL[saved.fabric_type]}</td>
                  <td data-label="Fabric name">
                    <PickList
                      id={`cad-fabric-${saved.id}-name`}
                      options={fabricOptions}
                      value={pickValue(row.fabric_id, row.new_fabric)}
                      onChange={(value) =>
                        setRow(saved.id, isTypedValue(value) ? { fabric_id: null, new_fabric: typedName(value) } : { fabric_id: value, new_fabric: '' })
                      }
                      onCreate={(typed) => setRow(saved.id, { fabric_id: null, new_fabric: cleanName(typed) })}
                      createLabel={addLabel}
                    />
                  </td>
                  <td data-label="Vendor code">
                    <PickList
                      id={`cad-fabric-${saved.id}-vendor`}
                      options={vendorOptions}
                      value={row.vendor_id}
                      onChange={(value) => setRow(saved.id, { vendor_id: value })}
                      placeholder={vendorOptions.length ? 'Select…' : 'No fabric vendor in Masters'}
                    />
                  </td>
                  <td data-label="Rate">
                    <input className="input" inputMode="decimal" aria-label={`Rate, row ${index + 1}`} value={row.rate} onChange={(event) => setRow(saved.id, { rate: numberOnly(event.target.value) })} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}

// ---------- The size boxes of one group: click the last size of the group ----------

function SizeBoxes({ sizes, covered, firstFree, onPick, label, disabled }) {
  return (
    <span className="size-boxes" role="group" aria-label={label}>
      {sizes.map((size, index) => {
        const on = covered.includes(size)
        const taken = index < firstFree
        return (
          <button
            key={size}
            type="button"
            className={`size-box ${on ? 'size-box--on' : ''} ${taken ? 'size-box--taken' : ''}`}
            aria-pressed={on}
            disabled={disabled || taken}
            onClick={() => onPick(size)}
          >
            {size}
          </button>
        )
      })}
    </span>
  )
}

// ---------- One accessory with its qty type and size groups ----------
// Used for the primary accessory list and for the accessory material lists.
//   line     - { key, accessory_id, new_accessory, qty_type, groups }
//   onChange - gets the changes to the line
//   children - more fields of the line, shown under the size groups
//   colours  - the Colours list, for naming the colour of a general accessory
//   fixedName - the accessory was chosen before the table opened: its name is shown, not picked
//   marker    - 'pending' or 'filled': whether the details of the line are filled yet
export function AccessoryLineEditor({ line, index, sizes, canEdit, accessoryOptions, addLabel, colours = [], onChange, onRemove, children, fixedName = null, marker = null }) {
  const covered = groupSizes(line.groups, sizes)
  // With "same pcs per size group" ticked, the pieces typed in one group go to every group.
  const setGroup = (groupKey, changes) =>
    onChange({
      groups: line.groups.map((group) =>
        group.key === groupKey ? { ...group, ...changes } : line.same_pcs && 'pcs' in changes ? { ...group, pcs: changes.pcs } : group,
      ),
    })
  const withSamePcs = (groups) => (line.same_pcs ? groups.map((group) => ({ ...group, pcs: groups[0].pcs })) : groups)
  const colourOptions = [...new Set([...colours.filter((row) => row.is_active).map((row) => row.name), line.colour].filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({ value: name, label: name }))
  const addColourLabel = (typed) => {
    const name = cleanName(typed)
    if (!name || name.length > 60) return null
    return colourOptions.some((option) => option.label.toLowerCase() === name.toLowerCase()) ? null : `Add "${name}"`
  }
  return (
    <div className="primary-line" data-primary-line={index + 1}>
              <div className="primary-line-top">
                <div className="fabric-cell">
                  <label className="field-label" htmlFor={`primary-${line.key}-name`}>
                    Accessory name{fixedName === null && <span className="field-required"> *</span>}
                    {fixedName === null && marker && (
                      <span className={`badge badge--${marker === 'filled' ? 'completed' : 'pending'}`} data-primary-marker>
                        {marker === 'filled' ? 'Details filled' : 'Details pending'}
                      </span>
                    )}
                  </label>
                  {fixedName !== null ? (
                    <strong className="primary-line-name" data-primary-name>
                      {fixedName}{' '}
                      {marker && (
                        <span className={`badge badge--${marker === 'filled' ? 'completed' : 'pending'}`} data-primary-marker>
                          {marker === 'filled' ? 'Details filled' : 'Details pending'}
                        </span>
                      )}
                    </strong>
                  ) : (
                  <PickList
                    id={`primary-${line.key}-name`}
                    options={accessoryOptions}
                    value={pickValue(line.accessory_id, line.new_accessory)}
                    disabled={!canEdit}
                    onChange={(value) =>
                      onChange(isTypedValue(value) ? { accessory_id: null, new_accessory: typedName(value) } : { accessory_id: value, new_accessory: '' })
                    }
                    onCreate={(typed) => onChange({ accessory_id: null, new_accessory: cleanName(typed) })}
                    createLabel={addLabel}
                  />
                  )}
                </div>
                <div className="fabric-cell">
                  <label className="field-label" htmlFor={`primary-${line.key}-type`}>
                    {fixedName !== null ? 'Unit' : 'Qty type'}<span className="field-required"> *</span>
                  </label>
                  <PickList
                    id={`primary-${line.key}-type`}
                    options={QTY_TYPES}
                    value={line.qty_type}
                    clearable={false}
                    disabled={!canEdit}
                    onChange={(value) => onChange({ qty_type: value })}
                  />
                </div>
                {canEdit && (
                  <button
                    type="button"
                    className="btn btn--small fabric-remove"
                    aria-label={`Remove accessory ${index + 1}`}
                    onClick={onRemove}
                  >
                    Remove
                  </button>
                )}
              </div>
      <div className="primary-colour" data-primary-colour>
        <Tick
          id={`primary-${line.key}-same-pcs`}
          label="Same pcs per size group"
          checked={line.same_pcs}
          disabled={!canEdit}
          onChange={(value) => onChange({ same_pcs: value, groups: value ? line.groups.map((group) => ({ ...group, pcs: line.groups[0].pcs })) : line.groups })}
        />
        <Tick
          id={`primary-${line.key}-colour-specific`}
          label="Colour specific"
          checked={line.colour_specific}
          disabled={!canEdit}
          onChange={(value) => onChange({ colour_specific: value, colour_follows: value ? line.colour_follows : null, colour: value ? '' : line.colour, neutral_colour: value ? line.neutral_colour : '' })}
        />
        {line.colour_specific ? (
          <div className="fabric-cell">
            <label className="field-label" htmlFor={`primary-${line.key}-follows`}>
              Colour follows<span className="field-required"> *</span>
            </label>
            <PickList
              id={`primary-${line.key}-follows`}
              options={COLOUR_FOLLOWS}
              value={line.colour_follows}
              clearable={false}
              disabled={!canEdit}
              onChange={(value) => onChange({ colour_follows: value, neutral_colour: value === 'neutral' ? line.neutral_colour : '' })}
            />
          </div>
        ) : (
          <div className="fabric-cell">
            <label className="field-label" htmlFor={`primary-${line.key}-colour`}>
              Colour it comes in
            </label>
            <PickList
              id={`primary-${line.key}-colour`}
              options={colourOptions}
              value={line.colour || null}
              disabled={!canEdit}
              onChange={(value) => onChange({ colour: value ?? '' })}
              onCreate={(typed) => onChange({ colour: cleanName(typed) })}
              createLabel={addColourLabel}
              placeholder="Optional"
            />
          </div>
        )}
        {line.colour_specific && line.colour_follows === 'neutral' && (
          <div className="fabric-cell" data-neutral-colour>
            <label className="field-label" htmlFor={`primary-${line.key}-neutral`}>
              Neutral colour name<span className="field-required"> *</span>
            </label>
            <input
              id={`primary-${line.key}-neutral`}
              className="input"
              maxLength={60}
              disabled={!canEdit}
              value={line.neutral_colour ?? ''}
              onChange={(event) => onChange({ neutral_colour: event.target.value })}
            />
          </div>
        )}
      </div>
              {line.groups.map((group, groupIndex) => {
                const firstFree = covered.slice(0, groupIndex).reduce((sum, list) => sum + list.length, 0)
                return (
                  <div key={group.key} className="primary-group" data-primary-group={groupIndex + 1}>
                    <div className="primary-group-sizes">
                      <span className="field-label">Sizes {sizeSpan(covered[groupIndex])}</span>
                      <SizeBoxes
                        sizes={sizes}
                        covered={covered[groupIndex]}
                        firstFree={firstFree}
                        disabled={!canEdit}
                        label={`Sizes of group ${groupIndex + 1}, accessory ${index + 1}`}
                        onPick={(size) => onChange({ groups: withSamePcs(setGroupEnd(line.groups, groupIndex, size, sizes)) })}
                      />
                    </div>
                    <div className="primary-group-qty">
                      <label className="field-label" htmlFor={`primary-${group.key}-pcs`}>
                        {line.qty_type === 'quantity' || !line.qty_type ? 'Qty (pcs)' : 'No. of pcs'}
                      </label>
                      <input
                        id={`primary-${group.key}-pcs`}
                        className="input"
                        inputMode="numeric"
                        disabled={!canEdit || (line.same_pcs && groupIndex > 0)}
                        value={group.pcs}
                        onChange={(event) => setGroup(group.key, { pcs: digitsOnly(event.target.value) })}
                      />
                    </div>
                    {(line.qty_type === 'length' || line.qty_type === 'dimension') && (
                      <div className="primary-group-qty">
                        <label className="field-label" htmlFor={`primary-${group.key}-qty`}>
                          Length (inch)
                        </label>
                        <input
                          id={`primary-${group.key}-qty`}
                          className="input"
                          inputMode="decimal"
                          disabled={!canEdit}
                          value={group.qty}
                          onChange={(event) => setGroup(group.key, { qty: numberOnly(event.target.value) })}
                        />
                      </div>
                    )}
                    {line.qty_type === 'dimension' && (
                      <div className="primary-group-qty">
                        <label className="field-label" htmlFor={`primary-${group.key}-breadth`}>
                          Breadth (inch)
                        </label>
                        <input
                          id={`primary-${group.key}-breadth`}
                          className="input"
                          inputMode="decimal"
                          disabled={!canEdit}
                          value={group.breadth}
                          onChange={(event) => setGroup(group.key, { breadth: numberOnly(event.target.value) })}
                        />
                      </div>
                    )}
                  </div>
                )
              })}
      {children}
    </div>
  )
}

// ---------- The primary accessory list of a sample + size (+ ratio) ----------

export function PrimaryAccessoryDialog({ sample, sizeRatioId, data, canEdit, onClose, onSaved }) {
  const combination = data.sizeRatios.find((row) => row.id === sizeRatioId)
  const sizes = combination.sizes
  const saved = primaryLinesFor(sample, sizeRatioId)
  const initial = useMemo(() => {
    return toPrimaryLines(saved, sizes)
    // The form starts from the saved list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [lines, setLines] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const setLine = (key, changes) => setLines((previous) => previous.map((line) => (line.key === key ? { ...line, ...changes } : line)))
  const dirty = JSON.stringify(primaryPayload(lines)) !== JSON.stringify(primaryPayload(toPrimaryLines(saved, sizes)))

  // Step 1: the accessories of this design are ticked from the primary accessory master
  // (a new one can be typed). Step 2: one table per ticked accessory, all open at once.
  const typedNames = [...new Set(lines.map((line) => line.new_accessory).filter(Boolean))]
  const masterList = data.accessories.filter((item) => item.is_primary)
  // Each accessory with the number of designs it is used on, the most used first.
  const useCounts = useMemo(() => accessoryUseCounts(data.samples), [data.samples])
  const accessoryOptions = namedOptions(masterList, lines.map((line) => line.accessory_id).filter(Boolean), typedNames)
    .map((option) => (isTypedValue(option.value) ? { ...option, used: -1 } : { ...option, used: useCounts.get(option.value) ?? 0, label: `${option.label} (${useCounts.get(option.value) ?? 0})` }))
    .sort((a, b) => b.used - a.used || a.label.localeCompare(b.label))
  const chips = accessoryOptions.filter((option) => option.used >= 0)
  const addLabel = addLabelFor(masterList, typedNames)
  const nameOf = (line) => (line.accessory_id ? (data.accessories.find((item) => item.id === line.accessory_id)?.name ?? '') : line.new_accessory)
  const valueOf = (line) => pickValue(line.accessory_id, line.new_accessory)
  const pickedValues = [...new Set(lines.map(valueOf).filter((value) => value !== null))]
  // Ticking adds the table of an accessory, with the unit from the master; unticking takes
  // away every table of that accessory. A table added by hand with no name yet stays.
  const setPicked = (values) =>
    setLines((previous) => {
      const kept = previous.filter((line) => valueOf(line) === null || values.includes(valueOf(line)))
      const have = kept.map(valueOf)
      const added = values
        .filter((value) => !have.includes(value))
        .map((value) => newPrimaryLine(sizes, isTypedValue(value) ? { name: typedName(value) } : data.accessories.find((item) => item.id === value)))
      return [...kept, ...added]
    })
  // one name, or several when they were typed with commas
  const addTyped = (typed) => {
    const values = [].concat(typed).map((one) => {
      const name = cleanName(one)
      // a name that is in the accessories list, but not yet a primary accessory, is taken from there
      const known = data.accessories.find((item) => item.name.toLowerCase() === name.toLowerCase())
      return known ? known.id : typedValue(name)
    })
    setPicked([...new Set([...pickedValues, ...values])])
  }
  const pendingCount = lines.filter(isPrimaryPending).length
  // The lists this sample already has for other sizes: one of them can be brought in here.
  const otherSizes = [...new Set(sample.primaryLines.map((line) => line.size_ratio_id))]
    .filter((id) => id !== sizeRatioId)
    .map((id) => data.sizeRatios.find((row) => row.id === id))
    .filter(Boolean)
  // Of each accessory, as many tables come in as are not here yet, so nothing is doubled.
  const bringFrom = (fromId) => {
    const from = data.sizeRatios.find((row) => row.id === fromId)
    const coming = linesForOtherSize(primaryLinesFor(sample, fromId), from.sizes, sizes)
    setLines((previous) => {
      const here = new Map()
      previous.forEach((line) => line.accessory_id && here.set(line.accessory_id, (here.get(line.accessory_id) ?? 0) + 1))
      return [
        ...previous,
        ...coming.filter((line) => {
          const have = here.get(line.accessory_id) ?? 0
          if (have > 0) here.set(line.accessory_id, have - 1)
          return have === 0
        }),
      ]
    })
  }
  // A table added by hand: when its accessory is picked, the unit comes from the master
  // unless one was already chosen. A typed name that is already an accessory is taken from the list.
  const withMasterUnit = (line, changes) => {
    const known = changes.accessory_id
      ? data.accessories.find((item) => item.id === changes.accessory_id)
      : data.accessories.find((item) => item.name.toLowerCase() === (changes.new_accessory ?? '').toLowerCase())
    if (!known) return changes
    return { accessory_id: known.id, new_accessory: '', qty_type: line.qty_type ?? known.default_qty_type ?? null }
  }

  // The CAD team can say this design has no primary accessory: the list then shows
  // "Not required" everywhere instead of waiting as pending.
  const none = primaryNoneFor(sample, sizeRatioId)
  const markNone = async (notRequired) => {
    setBusy(true)
    setError('')
    try {
      await callSampleAction('set_primary_accessory_not_required', { p_sample_id: sample.id, p_size_ratio_id: sizeRatioId, p_not_required: notRequired })
      notify(`${sample.design_no ?? sample.sample_no}: CAD accessories ${notRequired ? 'not required' : 'needed again'}.`)
      await onSaved()
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  const save = async (event) => {
    event.preventDefault()
    const problem = checkPrimaryLines(lines, true)
    if (problem) return setError(problem)
    setBusy(true)
    setError('')
    try {
      await callSampleAction('save_primary_accessories', {
        p_sample_id: sample.id,
        p_size_ratio_id: sizeRatioId,
        p_lines: primaryPayload(lines),
      })
      notify(`CAD accessory list of ${sample.design_no ?? sample.sample_no} saved.`)
      await onSaved()
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  // an empty list that can be filled shows its ways to start as cards
  const starting = canEdit && lines.length === 0

  return (
    <Modal
      title={`Primary accessory list: ${sample.sample_no}, ${sizeLabel(combination)}`}
      onClose={onClose}
      dirty={canEdit && dirty}
      width={980}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            {canEdit ? 'Cancel' : 'Close'}
          </button>
          {canEdit && (
            <button type="submit" form="primary-form" className="btn btn--primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save list'}
            </button>
          )}
        </>
      )}
    >
      <form id="primary-form" onSubmit={save} noValidate>
        {none && lines.length === 0 && (
          <p className="alert alert--ok" data-primary-none>
            Marked as not required: this design has no primary accessory.{' '}
            {canEdit && (
              <button type="button" className="link link--strong" disabled={busy} onClick={() => markNone(false)}>
                It needs one after all
              </button>
            )}
          </p>
        )}
        {starting ? (
          <section className="start-choices" data-start-choices aria-label="Ways to start this list">
            <h3 className="start-title">No primary accessory has been added yet. How do you want to start?</h3>
            <p className="hint">Use one or more. Everything can be changed before you save.</p>
            <div className="start-grid">
              <div className="start-tile start-tile--wide" data-start-tick>
                <strong>Tick the accessories of this design</strong>
                <span className="start-text">From the primary accessory master, or type a new name to add it. A table opens for each one.</span>
                {canEdit && chips.length > 0 && (
                  <div className="primary-chips" data-primary-chips>
                    <span className="field-label">
                      Most used <InfoTip>The most used accessories come first. Click one to add it, click again to take it away.</InfoTip>
                    </span>
                    <div className="primary-chip-list">
                      {chips.map((option, at) => {
                        const on = pickedValues.includes(option.value)
                        return (
                          <button
                            key={option.value}
                            type="button"
                            className={`chip-button chip-button--${at % 2 ? 'pista' : 'amber'} ${on ? 'chip-button--on' : ''}`}
                            aria-pressed={on}
                            onClick={() => setPicked(on ? pickedValues.filter((value) => value !== option.value) : [...pickedValues, option.value])}
                          >
                            {option.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
                {canEdit && (
                  <div className="primary-pick" data-primary-pick>
                    <div className="field-head">
                      <label className="field-label" htmlFor="primary-pick">
                        Primary accessories of this design
                      </label>
                      <InfoTip>
                        One list for every wishlist item of {sample.sample_no} in {sizeLabel(combination)}. Tick the accessories from the
                        primary accessory master, or type a new name to add it. A table opens below for each one; the details can be
                        filled now or later. The qty is for one garment piece. If it changes with the size, click the last size of the
                        first group; the next group starts after it.
                      </InfoTip>
                    </div>
                    <PickList
                      id="primary-pick"
                      multiple
                      options={accessoryOptions}
                      value={pickedValues}
                      onChange={setPicked}
                      onCreate={addTyped}
                      createLabel={addLabel}
                      placeholder="Tick the accessories…"
                    />
                  </div>
                )}
              </div>
              {otherSizes.length > 0 && (
                <div className="start-tile" data-primary-import>
                  <strong>Bring in from another size</strong>
                  <span className="start-text">Copies that list here, fitted to these sizes. Change anything afterwards.</span>
                  <span className="start-buttons">
                    {otherSizes.map((other) => (
                      <button key={other.id} type="button" className="btn" onClick={() => bringFrom(other.id)}>
                        {sizeLabel(other)} ({primaryLinesFor(sample, other.id).length})
                      </button>
                    ))}
                  </span>
                </div>
              )}
              <div className="start-tile" data-start-hand>
                <strong>Add by hand</strong>
                <span className="start-text">One empty table to fill yourself: for an accessory that is not ticked above.</span>
                <button type="button" className="btn" onClick={() => setLines((previous) => [...previous, { ...newPrimaryLine(sizes), byHand: true }])}>
                  Add accessory
                </button>
              </div>
              {!none && saved.length === 0 && (
                <div className="start-tile" data-primary-skip>
                  <strong>No primary accessory</strong>
                  <span className="start-text">This design has none. The list then shows "Not required" instead of pending.</span>
                  <button type="button" className="btn" disabled={busy} onClick={() => markNone(true)}>
                    Not required
                  </button>
                </div>
              )}
            </div>
          </section>
        ) : (
          <>
          {canEdit && chips.length > 0 && (
            <div className="primary-chips" data-primary-chips>
              <span className="field-label">
                Most used <InfoTip>The most used accessories come first. Click one to add it, click again to take it away.</InfoTip>
              </span>
              <div className="primary-chip-list">
                {chips.map((option, at) => {
                  const on = pickedValues.includes(option.value)
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={`chip-button chip-button--${at % 2 ? 'pista' : 'amber'} ${on ? 'chip-button--on' : ''}`}
                      aria-pressed={on}
                      onClick={() => setPicked(on ? pickedValues.filter((value) => value !== option.value) : [...pickedValues, option.value])}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          {canEdit && (
            <div className="primary-pick" data-primary-pick>
              <div className="field-head">
                <label className="field-label" htmlFor="primary-pick">
                  Primary accessories of this design
                </label>
                <InfoTip>
                  One list for every wishlist item of {sample.sample_no} in {sizeLabel(combination)}. Tick the accessories from the
                  primary accessory master, or type a new name to add it. A table opens below for each one; the details can be
                  filled now or later. The qty is for one garment piece. If it changes with the size, click the last size of the
                  first group; the next group starts after it.
                </InfoTip>
              </div>
              <PickList
                id="primary-pick"
                multiple
                options={accessoryOptions}
                value={pickedValues}
                onChange={setPicked}
                onCreate={addTyped}
                createLabel={addLabel}
                placeholder="Tick the accessories…"
              />
            </div>
          )}
          {canEdit && otherSizes.length > 0 && (
            <div className="primary-add" data-primary-import>
              <span className="field-label">Bring in from another size</span>
              {otherSizes.map((other) => (
                <button key={other.id} type="button" className="btn btn--small" onClick={() => bringFrom(other.id)}>
                  {sizeLabel(other)} ({primaryLinesFor(sample, other.id).length})
                </button>
              ))}
              <InfoTip>Copies that list here, fitted to these sizes. Change anything afterwards.</InfoTip>
            </div>
          )}
          </>
        )}
        {lines.length === 0 && !starting && <p className="hint">No primary accessory has been added yet.</p>}
        {lines.length > 0 && (
          <p className="hint" data-primary-count>
            {lines.length} {lines.length === 1 ? 'accessory' : 'accessories'}: {lines.length - pendingCount} with details filled, {pendingCount} with
            details pending.
          </p>
        )}
        {lines.map((line, index) => (
          <AccessoryLineEditor
            key={line.key}
            line={line}
            index={index}
            sizes={sizes}
            canEdit={canEdit}
            fixedName={line.byHand ? null : nameOf(line)}
            marker={isPrimaryPending(line) ? 'pending' : 'filled'}
            accessoryOptions={accessoryOptions}
            addLabel={addLabel}
            colours={data.colours}
            onChange={(changes) => setLine(line.key, 'accessory_id' in changes ? withMasterUnit(line, changes) : changes)}
            onRemove={() => setLines((previous) => previous.filter((item) => item.key !== line.key))}
          />
        ))}
        {canEdit && !starting && (
          <div className="primary-add">
            <button type="button" className="btn btn--add" onClick={() => setLines((previous) => [...previous, { ...newPrimaryLine(sizes), byHand: true }])}>
              Add accessory
            </button>
            <InfoTip>For one more table: the same accessory again, or one that is not ticked above.</InfoTip>
          </div>
        )}
        {canEdit && !starting && !none && saved.length === 0 && lines.length === 0 && (
          <div className="primary-add" data-primary-skip>
            <button type="button" className="btn" disabled={busy} onClick={() => markNone(true)}>
              Not required
            </button>
            <span className="hint">Click Not required if there is no primary accessory.</span>
            <InfoTip>The list then shows "Not required" instead of pending.</InfoTip>
          </div>
        )}
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}

// One line of a saved primary accessory list as text: "Chain: 22-24 2 pcs × 6 inch; 26-30 …".
export function PrimaryLineText({ line, sizes, accessoryName }) {
  if (primaryDetailsPending(line)) {
    return (
      <span>
        {accessoryName}
        {line.qty_type ? ` (${QTY_TYPE_LABEL[line.qty_type]})` : ''}: <span className="badge badge--pending">Details pending</span>
      </span>
    )
  }
  const covered = groupSizes(line.groups, sizes)
  return (
    <span>
      {accessoryName} ({QTY_TYPE_LABEL[line.qty_type]}):{' '}
      {line.groups.map((group, index) => `${sizeSpan(covered[index])}: ${formatPrimaryQty(line.qty_type, group)}`).join('; ')}
      {colourText(line) ? `. ${colourText(line)}` : ''}
    </span>
  )
}

