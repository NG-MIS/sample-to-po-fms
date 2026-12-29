import { useMemo, useState } from 'react'
import Fold from '../components/Fold.jsx'
import StatusSymbol from '../components/StatusSymbol.jsx'
import { cadTitle, cadsOfEntry, rowsMissingFabricDetails } from '../lib/cad.js'
import { KIND_LABEL, LIST_STATUS_LABEL, drawingOfItems, isFabricKind, isLocked, itemsOf, listProgress, listStatus, orderState } from '../lib/materials.js'
import { canWorkOn } from '../lib/sampleData.js'
import { setsText } from '../lib/wishlist.js'
import { CadCard, CadFabricDialog } from './CadParts.jsx'
import { ListStatusTip, MaterialListDialog } from './MaterialParts.jsx'

// What the opened bar of a wishlist item shows on the Material lists screen:
//   its drawings, each opening on its own - the drawing in use holds the primary and the
//   secondary fabric list, to fill, change and confirm right there;
//   then its two accessory lists, one each.
//   focus   - the list of the tab the bar was opened on: that part starts open
//   version - goes up when the screen has loaded again after a PO, so the lists start afresh
//   onRaise(entry, kind, what) - to raise a PO from a list
export function MaterialItemPanel({ entry, data, profile, isAdmin, focus, version, onReload, onNotice, onRaise }) {
  const sample = entry.sample
  const canEdit = canWorkOn(sample, data, profile)
  const combination = data.sizeRatios.find((row) => row.id === entry.size_ratio_id)
  const cads = cadsOfEntry(sample, entry)
  const fabricItems = [...itemsOf(entry, 'primary_fabric'), ...itemsOf(entry, 'secondary_fabric')]
  // A drawing is a complete fabric list, so both fabric lists take their rows from one drawing.
  const savedDrawing = drawingOfItems(cads, fabricItems) ?? (cads.length === 1 ? cads[0].id : null)
  const [picked, setPicked] = useState(null)
  const activeId = picked ?? savedDrawing
  // a row of the drawing already ordered or marked not required keeps the lists on that drawing
  const drawingFixed = fabricItems.some((item) => item.cad_row_id && isLocked(item))
  // fabric lists with no drawing to sit in: no drawing made yet, or only rows added by hand
  const byHand = cads.length === 0 || (activeId === null && fabricItems.length > 0)
  const [bump, setBump] = useState(0)
  const [filling, setFilling] = useState(null) // the drawing whose fabric, vendor and rate are being filled
  const [open, setOpen] = useState(() => {
    if (!focus || focus === 'all') return new Set()
    if (!isFabricKind(focus)) return new Set([focus])
    return new Set([activeId ? `cad-${activeId}` : focus])
  })
  const fold = (id) => ({
    id,
    open: open.has(id),
    onToggle: () =>
      setOpen((previous) => {
        const next = new Set(previous)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      }),
  })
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

  // Where a list stands, as its sign with the words beside it.
  const standing = (kind) => (
    <>
      <ListStatusTip entry={entry} kind={kind} data={data}>
        <StatusSymbol symbols={data.statusSymbols} name={`order_${orderState(entry, kind)}`} />
      </ListStatusTip>
      <span>{[LIST_STATUS_LABEL[listStatus(entry, kind)], listProgress(entry, kind)].filter(Boolean).join(' · ')}</span>
    </>
  )
  const list = (kind, forceDrawing = null) => (
    <MaterialListDialog
      key={`${kind}-${forceDrawing ?? 'none'}-${bump}-${version}`}
      inline
      forceDrawing={forceDrawing}
      entry={entry}
      sample={sample}
      kind={kind}
      data={data}
      canEdit={canEdit}
      isAdmin={isAdmin}
      onReload={onReload}
      onChanged={async (message) => {
        await onReload()
        onNotice(message)
        setPicked(null)
        setBump((number) => number + 1)
      }}
      onRaise={(what) => onRaise(entry, kind, what)}
    />
  )
  const rowsOf = (cad, level) => cad.rows.filter((row) => row.fabric_type === level).length

  return (
    <div className="material-panel" data-material-panel={entry.wishlist_no}>
      <p className="material-panel-facts">
        <span>
          Wishlist id <strong>{entry.wishlist_no}</strong>
        </span>
        <span>
          Sample <strong>{sample.sample_no}</strong>
        </span>
        <span>{setsText(entry.qty, combination?.pieces_per_set)}</span>
      </p>

      <h3 className="material-panel-title">Fabric, from the drawings · {cads.length}</h3>
      {cads.length === 0 && <p className="hint">No CAD drawing has been made for this sample, size and ratio yet. Fabric can still be added by hand below.</p>}
      {cads.map((cad) => {
        const active = cad.id === activeId
        const missing = rowsMissingFabricDetails(cad).length
        return (
          <Fold
            key={cad.id}
            {...fold(`cad-${cad.id}`)}
            title={cadTitle(cad)}
            action={
              canEdit && (
                <button type="button" className="btn btn--small" data-fill-fabric onClick={() => setFilling(cad.id)}>
                  Fill fabric
                </button>
              )
            }
            summary={
              <>
                {active ? <span className="badge badge--completed">In use for this item</span> : <span className="hint">Not in use</span>}
                <span>
                  Primary {rowsOf(cad, 'primary')} · Secondary {rowsOf(cad, 'secondary')}
                </span>
                {missing > 0 && (
                  <span className="error-text">
                    Fabric not filled on {missing} {missing === 1 ? 'row' : 'rows'}
                  </span>
                )}
                {active && standing('primary_fabric')}
              </>
            }
          >
            {active ? (
              <>
                <h4 className="material-panel-sub">Primary fabric</h4>
                {list('primary_fabric', cad.id)}
                <h4 className="material-panel-sub">
                  Secondary fabric <span className="material-panel-standing">{standing('secondary_fabric')}</span>
                </h4>
                {list('secondary_fabric', cad.id)}
              </>
            ) : (
              <>
                {canEdit && (
                  <div className="material-bring">
                    <button
                      type="button"
                      className="btn"
                      data-use-drawing
                      disabled={drawingFixed}
                      title={drawingFixed ? 'A row of the drawing in use is already ordered or marked not required, so the drawing cannot be changed' : ''}
                      onClick={() => {
                        setPicked(cad.id)
                        setOpen((previous) => new Set([...previous, `cad-${cad.id}`]))
                      }}
                    >
                      Use this drawing {savedDrawing ? 'instead' : 'for this item'}
                    </button>
                    <span className="hint">Each drawing is a complete fabric list, so the fabric lists of an item are taken from one drawing only.</span>
                  </div>
                )}
                <CadCard cad={cad} sample={sample} data={data} lookups={cadLookups} canCad={false} canFabric={false} onPrimary={() => {}} />
              </>
            )}
          </Fold>
        )
      })}
      {byHand &&
        ['primary_fabric', 'secondary_fabric'].map((kind) => (
          <Fold key={kind} {...fold(kind)} title={`${KIND_LABEL[kind]} list`} summary={standing(kind)}>
            {list(kind)}
          </Fold>
        ))}

      <h3 className="material-panel-title">Accessories · one list each</h3>
      {['primary_accessory', 'secondary_accessory'].map((kind) => (
        <Fold key={kind} {...fold(kind)} title={`${KIND_LABEL[kind]} list`} summary={standing(kind)}>
          {list(kind)}
        </Fold>
      ))}
      {filling && cads.some((cad) => cad.id === filling) && (
        <CadFabricDialog
          cad={cads.find((cad) => cad.id === filling)}
          data={data}
          lookups={cadLookups}
          onClose={() => setFilling(null)}
          onSaved={async () => {
            // the lists of the bar start afresh, so a list not saved yet takes the fabric just filled
            await onReload()
            setFilling(null)
            setBump((number) => number + 1)
          }}
        />
      )}
    </div>
  )
}
