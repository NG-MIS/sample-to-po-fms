import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ClickableImage from '../components/ClickableImage.jsx'
import DataTable from '../components/DataTable.jsx'
import Tabs from '../components/Tabs.jsx'
import { PageHead } from '../components/Layout.jsx'
import { useAuth } from '../lib/auth.jsx'
import { nameMap, useLoad } from '../lib/data.js'
import { friendlyError } from '../lib/format.js'
import PoMessageBox, { PoMessagesBox } from '../components/PoMessageBox.jsx'
import { cadsOfEntry, primaryLinesFor } from '../lib/cad.js'
import {
  KINDS,
  KIND_LABEL,
  LIST_STATUS_LABEL,
  accessoryItemFromPrimaryLine,
  accessoryItemsPayload,
  isConfirmed,
  itemsOf,
  listDrawingChanged,
  listOrdered,
  listProgress,
  listStatus,
  orderState,
  orderableItems,
  poLookups,
  primaryLinesToBring,
  primaryStarted,
  toAccessoryItems,
} from '../lib/materials.js'
import { BUCKET, callSampleAction, canWorkOn, latestImage, loadSampleData } from '../lib/sampleData.js'
import StatusSymbol from '../components/StatusSymbol.jsx'
import { CadCountTip, ListStatusTip, MaterialListDialog } from './MaterialParts.jsx'
import { PoForm } from './PoParts.jsx'
import { PoBatchForm } from './PoBatch.jsx'
import { MaterialItemPanel } from './MaterialPanel.jsx'
import { wishlistKind } from '../lib/wishlist.js'
import SampleDetail from './SampleDetail.jsx'
import TabNote from '../components/TabNote.jsx'

const NOTES = {
  primary_fabric: 'Wishlist items whose primary fabric is still to be listed or ordered. Its PO comes first: the POs of the other three lists wait for it.',
  primary_accessory: 'Wishlist items whose primary accessories are still to be listed or ordered. The list can be filled and confirmed at any time; its PO waits for a primary fabric to be ordered.',
  secondary_fabric: 'Wishlist items whose secondary fabric is still to be listed or ordered. The list can be filled and confirmed at any time; its PO waits for a primary fabric to be ordered.',
  secondary_accessory: 'Wishlist items whose secondary accessories are still to be listed or ordered. The list can be filled and confirmed at any time; its PO waits for a primary fabric to be ordered.',
}
// What an opened bar shows; the bar itself shows the rest.
const INSIDE = ['wishlist_no', 'sample_no', 'design_no', 'designer']
// Short headings for the sign columns, so the four lists fit on one bar.
const SIGN_HEAD = { primary_fabric: 'PRI. FABRIC', primary_accessory: 'PRI. ACC.', secondary_fabric: 'SEC. FABRIC', secondary_accessory: 'SEC. ACC.' }

// Material lists: what has to be bought for every wishlist item, in four
// lists, and the purchase orders raised from them.
//   A list is Pending until it is confirmed, Updated once confirmed, and
//   Ordered when every material has a PO or is marked not required.
export default function MaterialsPage() {
  const { profile, isAdmin } = useAuth()
  const { data, loading, error, reload } = useLoad(() => loadSampleData(profile), `sample-data:${profile.id}`)
  const [viewingId, setViewingId] = useState(null)
  const [opened, setOpened] = useState(null) // { entryId, kind } - the list on screen
  // The PO being raised from it: { family, vendorId } for one vendor of a list, or
  // { family, listKind } with the vendor chosen on the PO. While a list is changed from
  // the PO, the PO is put aside (paused) and what was typed is kept (carry).
  const [raising, setRaising] = useState(null)
  const [raisedNo, setRaisedNo] = useState(null) // the PO just raised, shown with its WhatsApp message
  const [raisingAll, setRaisingAll] = useState(null) // { entryId, kind }: "Raise all POs" of one list
  const [raisedAll, setRaisedAll] = useState(null) // { numbers, problem }: the POs just raised together
  const [working, setWorking] = useState(null) // the wishlist item being made ready for a PO
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const [params, setParams] = useSearchParams()

  const samples = useMemo(() => data?.samples ?? [], [data])
  const viewing = samples.find((sample) => sample.id === viewingId)
  const entries = useMemo(
    () => samples.flatMap((sample) => sample.wishlist.map((entry) => ({ ...entry, sample }))),
    [samples],
  )
  const lookups = useMemo(
    () => ({
      person: nameMap(data?.people),
      combination: new Map((data?.sizeRatios ?? []).map((row) => [row.id, row])),
    }),
    [data],
  )

  // Every list can be filled and confirmed at any time, so an item is pending on a tab
  // until that list is dealt with. Only the PO of the other lists waits for a primary fabric.
  const pending = useMemo(() => {
    const lists = {}
    KINDS.forEach(({ key }) => {
      lists[key] = entries.filter((entry) => !listOrdered(entry, key))
    })
    return lists
  }, [entries])

  const tabs = [
    ...KINDS.map((kind) => ({ key: kind.key, label: `${kind.label} pending`, count: pending[kind.key].length })),
    { key: 'all', label: 'All wishlist items', count: entries.length },
  ]
  const wanted = params.get('tab') ?? 'primary_fabric'
  const tab = tabs.some((item) => item.key === wanted) ? wanted : 'primary_fabric'

  const openSample = useCallback((sample) => setViewingId(sample.id), [])
  const openList = useCallback((entry, kind) => {
    setNotice('')
    setRaising(null)
    setOpened({ entryId: entry.id, kind })
  }, [])
  // A PO asked for from a list inside an opened bar: one vendor, or all of them together.
  const raiseFromBar = useCallback((entry, kind, what) => {
    setNotice('')
    if (what.all) return setRaisingAll({ entryId: entry.id, kind })
    setOpened({ entryId: entry.id, kind, hidden: true })
    setRaising(what)
  }, [])

  // Primary accessories go straight to the PO: the list set up with the CADs is taken
  // in and confirmed by itself, and the PO opens with the vendor to choose.
  const raisePrimaryAccessories = useCallback(
    async (entry) => {
      setNotice('')
      const kind = 'primary_accessory'
      const saved = itemsOf(entry, kind)
      const combination = lookups.combination.get(entry.size_ratio_id)
      const { ready } = primaryLinesToBring(primaryLinesFor(entry.sample, entry.size_ratio_id), saved)
      const somethingToOrder = ready.length > 0 || orderableItems(entry, 'accessory').some((item) => item.kind === kind) || (!isConfirmed(entry, kind) && saved.length > 0)
      if (!somethingToOrder) return openList(entry, kind)
      setWorking(entry.id)
      try {
        if (ready.length > 0 || !isConfirmed(entry, kind)) {
          await callSampleAction('save_material_list', {
            p_wishlist_id: entry.id,
            p_kind: kind,
            p_items: accessoryItemsPayload([...toAccessoryItems(saved), ...ready.map((line) => accessoryItemFromPrimaryLine(line, combination.sizes))]),
            p_confirm: true,
          })
          await reload()
        }
        setOpened({ entryId: entry.id, kind })
        setRaising({ family: 'accessory', listKind: kind })
      } catch (failure) {
        setNotice(friendlyError(failure))
      }
      setWorking(null)
    },
    [lookups, openList, reload],
  )

  const columns = useMemo(() => {
    const first = [
      {
        key: 'image',
        header: 'IMAGE',
        value: (row) => latestImage(row.sample)?.label ?? '',
        render: (row) => {
          const image = latestImage(row.sample)
          return image && <ClickableImage bucket={BUCKET} path={image.path} alt={`${row.sample.sample_no} ${image.label.toLowerCase()} image`} size={44} />
        },
      },
      {
        key: 'design',
        header: 'DESIGN NO',
        // the sample number until the design has its number
        value: (row) => row.sample.design_no ?? row.sample.sample_no,
        searchValue: (row) => `${row.wishlist_no} ${row.sample.sample_no}`,
        render: (row) => (
          <button type="button" className="link link--strong" title={`${row.wishlist_no}: open the sample`} onClick={() => openSample(row.sample)}>
            {row.sample.design_no ?? row.sample.sample_no}
          </button>
        ),
      },
      { key: 'type', header: 'TYPE', value: (row) => (row.repeat_no === 0 ? wishlistKind(row) : `${wishlistKind(row)} ${row.repeat_no}`) },
      { key: 'wishlist_no', header: 'WISHLIST ID', value: (row) => row.wishlist_no },
      {
        key: 'sample_no',
        header: 'SAMPLE NO',
        value: (row) => row.sample.sample_no,
        render: (row) => (
          <button type="button" className="link link--strong" onClick={() => openSample(row.sample)}>
            {row.sample.sample_no}
          </button>
        ),
      },
      { key: 'design_no', header: 'DESIGN NO (ONLY)', value: (row) => row.sample.design_no ?? '' },
      { key: 'size', header: 'SIZE', value: (row) => lookups.combination.get(row.size_ratio_id)?.size ?? '' },
      { key: 'ratio', header: 'RATIO', value: (row) => lookups.combination.get(row.size_ratio_id)?.ratio ?? '' },
      { key: 'qty', header: 'QTY (PCS)', align: 'right', value: (row) => row.qty },
      {
        key: 'cad',
        header: 'CAD DRAWINGS',
        // how many drawings; the drawings themselves show on hover and are still searched
        value: (row) => cadsOfEntry(row.sample, row).map((cad) => cad.cad_no),
        sortValue: (row) => cadsOfEntry(row.sample, row).length,
        render: (row) => <CadCountTip entry={row} />,
      },
    ]
    const statusColumn = (kind) => ({
      key: kind.key,
      header: SIGN_HEAD[kind.key],
      // one sign for where the list stands; the status in words, the progress and the
      // materials show on hover, and are what search, filter and export use
      value: (row) => [LIST_STATUS_LABEL[listStatus(row, kind.key)], listProgress(row, kind.key)].filter(Boolean).join(', '),
      render: (row) => (
        <button type="button" className="link material-status" aria-label={`${kind.label} list of ${row.wishlist_no}`} onClick={() => openList(row, kind.key)}>
          <ListStatusTip entry={row} kind={kind.key} data={data} heading={[LIST_STATUS_LABEL[listStatus(row, kind.key)], listProgress(row, kind.key)].filter(Boolean).join(' · ')}>
            <StatusSymbol symbols={data?.statusSymbols} name={`order_${orderState(row, kind.key)}`} />
          </ListStatusTip>
          {listDrawingChanged(row, kind.key, cadsOfEntry(row.sample, row)) > 0 && (
            <span className="badge badge--pending" data-drawing-changed-mark>
              Drawing changed
            </span>
          )}
        </button>
      ),
    })
    const last = [{ key: 'designer', header: 'DESIGNER', value: (row) => lookups.person.get(row.sample.designer_id) ?? '' }]
    if (tab === 'all') return [...first, ...KINDS.map(statusColumn), ...last]
    const kind = KINDS.find((item) => item.key === tab)
    return [
      ...first,
      statusColumn(kind),
      ...last,
      {
        key: 'actions',
        header: '',
        align: 'right',
        render: (row) =>
          tab === 'primary_accessory' && canWorkOn(row.sample, data, profile) ? (
            <span className="cell-buttons">
              <button
                type="button"
                className="btn btn--small btn--primary"
                disabled={working !== null || !primaryStarted(row)}
                title={primaryStarted(row) ? '' : 'Order a primary fabric of this item first'}
                onClick={() => raisePrimaryAccessories(row)}
              >
                {working === row.id ? 'Opening…' : 'Raise PO'}
              </button>
            </span>
          ) : null,
      },
    ]
  }, [tab, lookups, openSample, openList, data, profile, working, raisePrimaryAccessories])

  const openedEntry = opened && entries.find((entry) => entry.id === opened.entryId)
  const raisedPo = raisedNo && data?.purchaseOrders.find((po) => po.po_no === raisedNo)
  const listShown = openedEntry && !opened.hidden && !raisingAll && (!raising || raising.paused)
  const batchEntry = raisingAll && entries.find((entry) => entry.id === raisingAll.entryId)
  const raisedPos = raisedAll ? raisedAll.numbers.map((number) => data?.purchaseOrders.find((po) => po.po_no === number)).filter(Boolean) : []
  const panel = (row) => (
    <MaterialItemPanel
      entry={row}
      data={data}
      profile={profile}
      isAdmin={isAdmin}
      focus={tab}
      version={version}
      onReload={reload}
      onNotice={setNotice}
      onRaise={raiseFromBar}
    />
  )

  return (
    <>
      <PageHead
        title="Material lists"
        note="What has to be bought for every wishlist item: primary and secondary fabric, primary and secondary accessories. Click a bar to open its drawings and lists. Fill and confirm a list there, then raise its POs or mark a material not required."
      />
      {error && (
        <p className="alert alert--error" role="alert">
          {friendlyError(error)}
        </p>
      )}
      {notice && (
        <p className="alert alert--ok" role="status">
          {notice}
        </p>
      )}
      <Tabs settled={!loading}
        tabs={tabs}
        value={tab}
        label="Material list views"
        onChange={(key) => setParams(key === 'primary_fabric' ? {} : { tab: key }, { replace: true })}
      />
      <TabNote>
        {tab === 'all' ? 'Every wishlist item with its four lists. Click a bar to open its drawings and lists; a sign opens that one list in a box.' : NOTES[tab]}
      </TabNote>
      <DataTable
        key={tab}
        tableId={`materials-${tab}-bars`}
        title={tab === 'all' ? 'Material lists' : `${KIND_LABEL[tab]} pending`}
        columns={columns}
        rows={tab === 'all' ? entries : pending[tab]}
        rowLabel={(row) => row.wishlist_no}
        defaultHidden={INSIDE}
        renderExpanded={panel}
        loading={loading}
        emptyText={tab === 'all' ? 'Nothing is in the wishlist yet.' : 'Nothing is pending here.'}
        searchPlaceholder="Search wishlist items…"
      />
      {listShown && (
        <MaterialListDialog
          key={`${opened.entryId}-${opened.kind}-${version}`}
          entry={openedEntry}
          sample={openedEntry.sample}
          kind={opened.kind}
          data={data}
          canEdit={canWorkOn(openedEntry.sample, data, profile)}
          isAdmin={isAdmin}
          onReload={reload}
          onClose={() => (raising?.paused ? setRaising({ ...raising, paused: false }) : setOpened(null))}
          onChanged={async (message) => {
            await reload()
            setNotice(message)
            setVersion((number) => number + 1)
          }}
          onRaise={(what) => (what.all ? setRaisingAll({ entryId: opened.entryId, kind: opened.kind }) : setRaising(what))}
        />
      )}
      {openedEntry && raising && !raising.paused && (
        <PoForm
          key={raising.nonce ?? 0}
          entry={openedEntry}
          family={raising.family}
          vendorId={raising.vendorId}
          listKind={raising.listKind}
          ofKind={raising.ofKind}
          carry={raising.carry}
          data={data}
          onListChanged={async (carry) => {
            await reload()
            setRaising({ ...raising, carry, nonce: Date.now() })
          }}
          onClose={() => {
            setRaising(null)
            if (raising.listKind || opened.hidden) setOpened(null)
          }}
          onSaved={async (number) => {
            await reload()
            if (raising.listKind || opened.hidden) setOpened(null)
            setRaising(null)
            setNotice(`${number} raised.`)
            setRaisedNo(number)
            setVersion((value) => value + 1)
          }}
        />
      )}
      {batchEntry && (
        <PoBatchForm
          entry={batchEntry}
          kind={raisingAll.kind}
          data={data}
          onListChanged={reload}
          onClose={() => setRaisingAll(null)}
          onSaved={async (numbers, problem) => {
            await reload()
            setRaisingAll(null)
            setOpened(null)
            setNotice(`${numbers.join(', ')} raised.`)
            setRaisedAll({ numbers, problem })
            setVersion((value) => value + 1)
          }}
        />
      )}
      {raisedAll && raisedPos.length > 0 && (
        <PoMessagesBox pos={raisedPos} lookups={poLookups(data)} tolerance={data.purchaseSettings?.fabric_tolerance ?? 0} problem={raisedAll.problem} onClose={() => setRaisedAll(null)} />
      )}
      {raisedPo && (
        <PoMessageBox po={raisedPo} lookups={poLookups(data)} tolerance={data.purchaseSettings?.fabric_tolerance ?? 0} raised onClose={() => setRaisedNo(null)} />
      )}
      {viewing && <SampleDetail sample={viewing} data={data} onChanged={reload} onClose={() => setViewingId(null)} />}
    </>
  )
}
