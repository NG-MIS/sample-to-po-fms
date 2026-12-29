import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DataTable from '../components/DataTable.jsx'
import Tabs from '../components/Tabs.jsx'
import { PageHead } from '../components/Layout.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useLoad } from '../lib/data.js'
import { formatDate, formatDateTime, friendlyError } from '../lib/format.js'
import { formatQty, poAmount, poLineName, poLookups, poVendor } from '../lib/materials.js'
import { loadSampleData } from '../lib/sampleData.js'
import PoMessageBox from '../components/PoMessageBox.jsx'
import { poMessage } from '../lib/poMessage.js'
import { PoForm, PoLinesTable, PoView } from './PoParts.jsx'
import { PoStandingBadge, PoTrackDialog } from './ReceivingParts.jsx'
import { PO_RECEIVE_LABEL, poReceiveStatus } from '../lib/receiving.js'

const STATUS_LABEL = { raised: 'Raised', cancelled: 'Cancelled' }
const TYPE_LABEL = { primary: 'Primary', secondary: 'Secondary' }
const money = (value) => Math.round(Number(value) * 100) / 100

const FAMILY_TITLE = { fabric: 'Fabric POs', accessory: 'Accessory POs' }
// What the bar of a PO does not show; it is inside the bar.
const PO_INSIDE = ['wishlist_no', 'amount', 'receiving', 'remarks', 'raised_by', 'raised_on']
// Primary or secondary: a PO is one or the other, by what is on its lines. An open
// order has neither.
const levelOfPo = (po) => (po.is_open ? 'open' : (po.lines.find((line) => line.item_type)?.item_type ?? 'open'))

// The POs of fabric, or of accessories (family): every PO raised from the material
// lists, and open orders.
//   Primary, Secondary, Open orders, All - one bar per PO
//   PO lines - one row per line, for filtering by item, colour or date
export default function PurchaseOrdersPage({ family }) {
  const { profile, isAdmin } = useAuth()
  const { data, loading, error, reload } = useLoad(() => loadSampleData(profile), `sample-data:${profile.id}`)
  const [viewingId, setViewingId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [adding, setAdding] = useState(false)
  const [trackingId, setTrackingId] = useState(null)
  const [notice, setNotice] = useState('')
  const [messageNo, setMessageNo] = useState(null) // the PO whose WhatsApp message is shown
  const [raised, setRaised] = useState(false) // it was raised just now
  const [copiedNo, setCopiedNo] = useState(null) // the PO whose message was copied just now
  const [params, setParams] = useSearchParams()

  const orders = useMemo(() => (data?.purchaseOrders ?? []).filter((po) => po.kind === family), [data, family])
  const byLevel = useMemo(() => ({ primary: orders.filter((po) => levelOfPo(po) === 'primary'), secondary: orders.filter((po) => levelOfPo(po) === 'secondary'), open: orders.filter((po) => levelOfPo(po) === 'open'), all: orders }), [orders])
  const lookups = useMemo(() => (data ? poLookups(data) : null), [data])
  const lines = useMemo(() => orders.flatMap((po) => po.lines.map((line) => ({ ...line, po }))), [orders])
  // An open order can be raised by the people who look after samples, and by the designer of any sample.
  const canOpen = Boolean(data) && (data.access.manages || data.samples.some((sample) => sample.designer_id === profile.id))
  const viewing = orders.find((po) => po.id === viewingId)
  const editing = orders.find((po) => po.id === editingId)
  const messagePo = messageNo && orders.find((po) => po.po_no === messageNo)
  const tracking = orders.find((po) => po.id === trackingId)
  const allowance = data?.purchaseSettings?.receive_allowance ?? 0

  const tabs = [
    { key: 'primary', label: 'Primary', count: byLevel.primary.length },
    { key: 'secondary', label: 'Secondary', count: byLevel.secondary.length },
    { key: 'open', label: 'Open orders', count: byLevel.open.length },
    { key: 'all', label: 'All', count: orders.length },
    { key: 'lines', label: 'PO lines', count: lines.length },
  ]
  const tab = tabs.some((item) => item.key === params.get('tab')) ? params.get('tab') : 'primary'

  const poColumns = useMemo(() => {
    const po = (row) => row.po ?? row
    return [
      {
        key: 'po_no',
        header: 'PO NO',
        value: (row) => po(row).po_no,
        sortValue: (row) => po(row).sl_no,
        render: (row) => (
          <button type="button" className="link link--strong" onClick={() => setViewingId(po(row).id)}>
            {po(row).po_no}
          </button>
        ),
      },
      { key: 'order_date', header: 'ORDER DATE', value: (row) => formatDate(po(row).order_date), sortValue: (row) => po(row).order_date },
      {
        // sample number and design number together: VM-511 – LB-3001
        key: 'sample_design',
        header: 'SAMPLE NO – DESIGN NO',
        value: (row) => {
          const sample = lookups.sample.get(po(row).sample_id)
          return sample ? [sample.sample_no, sample.design_no].filter(Boolean).join(' – ') : ''
        },
      },
    ]
  }, [lookups])
  // the vendor is shown by its code only
  const tailColumns = useMemo(() => {
    const po = (row) => row.po ?? row
    return [
      { key: 'vendor_code', header: 'VENDOR CODE', value: (row) => poVendor(po(row), lookups)?.code ?? '' },
      { key: 'open', header: 'OPEN ORDER', value: (row) => (po(row).is_open ? 'Yes' : 'No') },
    ]
  }, [lookups])
  const wishlistColumn = useMemo(() => ({ key: 'wishlist_no', header: 'WISHLIST ID', value: (row) => lookups.entry.get((row.po ?? row).wishlist_entry_id)?.wishlist_no ?? '' }), [lookups])

  const orderColumns = useMemo(
    () => [
      ...poColumns,
      {
        key: 'status',
        header: 'STATUS',
        value: (row) => STATUS_LABEL[row.status],
        render: (row) => <span className={`badge badge--${row.status === 'raised' ? 'completed' : 'skip'}`}>{STATUS_LABEL[row.status]}</span>,
      },
      ...tailColumns,
      { key: 'items', header: 'LINES', align: 'right', value: (row) => row.lines.length },
      // ----- inside the bar -----
      wishlistColumn,
      { key: 'amount', header: 'AMOUNT', align: 'right', value: (row) => money(poAmount(row)) },
      {
        key: 'receiving',
        header: 'RECEIVING',
        value: (row) => PO_RECEIVE_LABEL[poReceiveStatus(row, allowance)],
        render: (row) => <PoStandingBadge po={row} allowance={allowance} />,
      },
      { key: 'remarks', header: 'REMARKS', value: (row) => row.remarks ?? '' },
      { key: 'raised_by', header: 'RAISED BY', value: (row) => lookups.person.get(row.created_by)?.name ?? '' },
      { key: 'raised_on', header: 'RAISED ON', value: (row) => formatDateTime(row.created_at), sortValue: (row) => row.created_at },
    ],
    [poColumns, tailColumns, wishlistColumn, lookups, allowance],
  )

  // Inside an opened bar: what the bar does not show, and the lines of the PO.
  const orderBody = (row) => (
    <div data-po-body={row.po_no}>
      <dl className="details wishlist-body">
        {orderColumns
          .filter((column) => PO_INSIDE.includes(column.key))
          .map((column) => {
            const content = column.render ? column.render(row) : [column.value(row)].flat().join(', ')
            return (
              <div key={column.key} data-field={column.key}>
                <dt>{column.header}</dt>
                <dd>{content === '' || content === null || content === undefined || content === false ? '—' : content}</dd>
              </div>
            )
          })}
      </dl>
      <PoLinesTable po={row} lookups={lookups} />
    </div>
  )

  // Copies the WhatsApp message of a PO straight from its bar. If the browser will
  // not let it, the message box opens so it can be copied by hand.
  const copyMessage = async (po) => {
    try {
      await navigator.clipboard.writeText(poMessage(po, lookups, data.purchaseSettings?.fabric_tolerance ?? 0))
      setCopiedNo(po.po_no)
      setTimeout(() => setCopiedNo((now) => (now === po.po_no ? null : now)), 2500)
    } catch {
      setMessageNo(po.po_no)
    }
  }
  const barColumns = [
    ...orderColumns,
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) =>
        row.status === 'raised' && (
          <button
            type="button"
            className={`icon-copy ${copiedNo === row.po_no ? 'icon-copy--done' : ''}`}
            data-copy-message={row.po_no}
            aria-label={`Copy the WhatsApp message of ${row.po_no}`}
            title={copiedNo === row.po_no ? 'Copied' : 'Copy WhatsApp message'}
            onClick={() => copyMessage(row)}
          >
            {copiedNo === row.po_no ? (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="9" width="11" height="11" rx="2" />
                <path d="M5 15V6a2 2 0 0 1 2-2h9" />
              </svg>
            )}
          </button>
        ),
    },
  ]

  const lineColumns = useMemo(
    () => [
      ...poColumns,
      ...tailColumns,
      wishlistColumn,
      { key: 'item', header: 'ITEM NAME', value: (row) => poLineName(row, lookups) },
      { key: 'item_type', header: 'TYPE', value: (row) => TYPE_LABEL[row.item_type] ?? '' },
      { key: 'dimension', header: 'DIMENSION', value: (row) => row.dimension ?? '' },
      { key: 'colour_count', header: 'NO. OF COLOURS', align: 'right', value: (row) => row.colours.length || '' },
      { key: 'colours', header: 'COLOURS NAME', value: (row) => row.colours },
      { key: 'qty', header: 'QTY', value: (row) => row.qty_text },
      { key: 'total_qty', header: 'TOTAL QTY', align: 'right', value: (row) => Number(formatQty(row.total_qty)) },
      { key: 'unit', header: 'UNIT', value: (row) => row.unit },
      { key: 'rate', header: 'RATE', align: 'right', value: (row) => money(row.rate) },
      { key: 'amount', header: 'AMOUNT', align: 'right', value: (row) => money(row.amount) },
      { key: 'promise_days', header: 'PROMISE DAYS', align: 'right', value: (row) => row.promise_days ?? '' },
      { key: 'promised', header: 'PROMISED DATE OF DELIVERY', value: (row) => formatDate(row.promised_date), sortValue: (row) => row.promised_date ?? '' },
      { key: 'folds', header: 'FOLDS', value: (row) => row.folds ?? '' },
      { key: 'paina', header: 'PAINA', align: 'right', value: (row) => (row.paina === null ? '' : Number(row.paina)) },
      { key: 'status', header: 'STATUS', value: (row) => STATUS_LABEL[row.po.status] },
    ],
    [poColumns, tailColumns, wishlistColumn, lookups],
  )

  const openButton = canOpen && (
    <div className="toolbar-actions">
      <button type="button" className="btn btn--primary" onClick={() => setAdding(true)}>
        Open order
      </button>
    </div>
  )

  return (
    <>
      <PageHead
        title={FAMILY_TITLE[family]}
        note="POs raised from the material lists, one per wishlist item and vendor, and open orders. A PO is raised from Material lists; only a person with authority All can change or cancel one."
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
      <Tabs settled={!loading} tabs={tabs} value={tab} label="Purchase order views" onChange={(key) => setParams(key === 'primary' ? {} : { tab: key }, { replace: true })} />
      {tab !== 'lines' && (
        <DataTable
          key={tab}
          tableId={`${family}-pos-bars`}
          title={`${FAMILY_TITLE[family]}${tab === 'all' ? '' : ` ${tab}`}`}
          columns={barColumns}
          rows={byLevel[tab]}
          loading={loading}
          rowLabel={(row) => row.po_no}
          defaultHidden={PO_INSIDE}
          renderExpanded={orderBody}
          emptyText={tab === 'all' ? 'No PO has been raised yet.' : tab === 'open' ? 'There is no open order.' : `No ${tab} PO has been raised yet.`}
          searchPlaceholder="Search POs…"
          toolbar={openButton}
        />
      )}
      {tab === 'lines' && (
        <DataTable
          tableId={`${family}-po-lines`}
          title="PO lines"
          columns={lineColumns}
          rows={lines}
          loading={loading}
          onRowClick={(row) => setViewingId(row.po.id)}
          emptyText="No PO has been raised yet."
          searchPlaceholder="Search PO lines…"
          toolbar={openButton}
        />
      )}
      {viewing && !editing && !tracking && (
        <PoView
          onTrack={() => setTrackingId(viewing.id)}
          onMessage={() => setMessageNo(viewing.po_no)}
          po={viewing}
          data={data}
          isAdmin={isAdmin}
          onClose={() => setViewingId(null)}
          onEdit={() => setEditingId(viewing.id)}
          onChanged={async (message) => {
            await reload()
            setViewingId(null)
            setNotice(message)
          }}
        />
      )}
      {editing && (
        <PoForm
          po={editing}
          data={data}
          onClose={() => setEditingId(null)}
          onSaved={async (number) => {
            await reload()
            setEditingId(null)
            setNotice(`${number} changed.`)
          }}
        />
      )}
      {tracking && (
        <PoTrackDialog
          po={tracking}
          data={data}
          profile={profile}
          isAdmin={isAdmin}
          onClose={() => setTrackingId(null)}
          onChanged={async (message) => {
            await reload()
            setNotice(message)
          }}
        />
      )}
      {messagePo && (
        <PoMessageBox
          po={messagePo}
          lookups={poLookups(data)}
          tolerance={data.purchaseSettings?.fabric_tolerance ?? 0}
          raised={raised}
          onClose={() => {
            setMessageNo(null)
            setRaised(false)
          }}
        />
      )}
      {adding && (
        <PoForm
          open
          family={family}
          data={data}
          onClose={() => setAdding(false)}
          onSaved={async (number) => {
            await reload()
            setAdding(false)
            setNotice(`${number} raised.`)
            setRaised(true)
            setMessageNo(number)
          }}
        />
      )}
    </>
  )
}
