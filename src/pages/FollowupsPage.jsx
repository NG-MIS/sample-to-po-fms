import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DataTable from '../components/DataTable.jsx'
import Tabs from '../components/Tabs.jsx'
import TabNote from '../components/TabNote.jsx'
import { PageHead } from '../components/Layout.jsx'
import { useAuth } from '../lib/auth.jsx'
import { nameMap, useLoad } from '../lib/data.js'
import { dueOf, followAgainOn, isDue, lastFollowupText, promisedIn } from '../lib/followups.js'
import { formatDate, friendlyError, todayLocal } from '../lib/format.js'
import { poLineName, poLookups, poVendor } from '../lib/materials.js'
import { PO_RECEIVE_BADGE, PO_RECEIVE_LABEL, RECEIVE_KINDS, daysLate, poReceiveStatus, promisedDateOf } from '../lib/receiving.js'
import { PIECE_LABEL, daysOut, loadSampleData } from '../lib/sampleData.js'
import { EntryFollowupBox, PoFollowupBox } from './FollowupParts.jsx'

const PLACE = { inhouse: 'In-house', outhouse: 'Out-house' }
const NOTES = {
  pos: 'Every PO that is raised and not fully received. Those to follow up today and the overdue ones are on top. A PO leaves this list by itself once it is fully received.',
  samples: 'Every sample piece that is out at a process vendor. Those to follow up today and the overdue ones are on top. A piece leaves this list by itself once it is received back.',
}

// The columns about the follow-ups themselves, the same on both tabs.
const followupColumns = (today) => [
  {
    key: 'due',
    header: 'DUE',
    value: (row) => dueOf(row.followups, today).label,
    sortValue: (row) => dueOf(row.followups, today).order,
    render: (row) => {
      const due = dueOf(row.followups, today)
      return <span className={`badge badge--${due.badge}`}>{due.label}</span>
    },
  },
]
const historyColumns = () => [
  { key: 'followups', header: 'FOLLOW-UPS', align: 'right', value: (row) => row.followups.length || '' },
  { key: 'last_followup', header: 'LAST FOLLOW-UP', value: (row) => lastFollowupText(row.followups) },
  { key: 'again', header: 'FOLLOW UP AGAIN ON', value: (row) => formatDate(followAgainOn(row.followups)), sortValue: (row) => followAgainOn(row.followups) ?? '' },
]
const action = (onOpen) => ({
  key: 'actions',
  header: '',
  align: 'right',
  render: (row) => (
    <button type="button" className="btn btn--small btn--primary" onClick={() => onOpen(row)}>
      Follow up
    </button>
  ),
})

// One screen for every follow-up still to be made: open POs, and sample pieces out at a vendor.
export default function FollowupsPage() {
  const { profile, isAdmin } = useAuth()
  const { data, loading, error, reload } = useLoad(() => loadSampleData(profile), `sample-data:${profile.id}`)
  const [params, setParams] = useSearchParams()
  const [open, setOpen] = useState(null) // { type: 'po' | 'entry', id }
  const today = todayLocal()
  const allowance = data?.purchaseSettings?.receive_allowance ?? 0
  const lookups = useMemo(() => (data ? poLookups(data) : null), [data])
  const byDue = (a, b) => dueOf(a.followups, today).order - dueOf(b.followups, today).order

  const poRows = useMemo(
    () => (data?.purchaseOrders ?? []).filter((po) => po.status === 'raised' && poReceiveStatus(po, allowance) !== 'received').sort(byDue),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, allowance, today],
  )
  const entryRows = useMemo(
    () =>
      (data?.samples ?? [])
        .flatMap((sample) => sample.entries.filter((entry) => !entry.received_date).map((entry) => ({ ...entry, followups: entry.followups ?? [], sample })))
        .sort(byDue),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, today],
  )
  const dueCount = (rows) => rows.filter((row) => isDue(row.followups, today)).length
  const tabs = [
    { key: 'pos', label: 'Purchase orders', count: poRows.length },
    { key: 'samples', label: 'Samples at vendors', count: entryRows.length },
  ]
  const tab = params.get('tab') === 'samples' ? 'samples' : 'pos'

  const poColumns = useMemo(() => {
    if (!lookups) return []
    return [
      ...followupColumns(today),
      { key: 'po_no', header: 'PO NO', value: (row) => row.po_no, sortValue: (row) => row.sl_no },
      { key: 'kind', header: 'KIND', value: (row) => RECEIVE_KINDS[row.kind]?.label ?? '' },
      { key: 'vendor_code', header: 'VENDOR CODE', value: (row) => poVendor(row, lookups)?.code ?? '' },
      { key: 'vendor', header: 'VENDOR NAME', value: (row) => poVendor(row, lookups)?.name ?? '' },
      { key: 'sample_no', header: 'SAMPLE NO', value: (row) => lookups.sample.get(row.sample_id)?.sample_no ?? '' },
      { key: 'design_no', header: 'DESIGN NO', value: (row) => lookups.sample.get(row.sample_id)?.design_no ?? '' },
      { key: 'items', header: 'ITEMS', value: (row) => [...new Set(row.lines.map((line) => poLineName(line, lookups)))] },
      { key: 'order_date', header: 'ORDER DATE', value: (row) => formatDate(row.order_date), sortValue: (row) => row.order_date },
      { key: 'promised', header: 'PROMISED DATE', value: (row) => formatDate(promisedDateOf(row)), sortValue: (row) => promisedDateOf(row) ?? '' },
      { key: 'late', header: 'LATE BY (DAYS)', align: 'right', value: (row) => daysLate(row, allowance, today) || '' },
      {
        key: 'status',
        header: 'RECEIVING',
        value: (row) => PO_RECEIVE_LABEL[poReceiveStatus(row, allowance)],
        render: (row) => {
          const status = poReceiveStatus(row, allowance)
          return <span className={`badge badge--${PO_RECEIVE_BADGE[status]}`}>{PO_RECEIVE_LABEL[status]}</span>
        },
      },
      ...historyColumns(),
      action((row) => setOpen({ type: 'po', id: row.id })),
    ]
  }, [lookups, allowance, today])

  const entryColumns = useMemo(() => {
    const person = nameMap(data?.people)
    const process = nameMap(data?.processes)
    const vendor = new Map((data?.vendors ?? []).map((item) => [item.id, item]))
    return [
      ...followupColumns(today),
      { key: 'sample_no', header: 'SAMPLE NO', value: (row) => row.sample.sample_no },
      { key: 'design_no', header: 'DESIGN NO', value: (row) => row.sample.design_no ?? '' },
      { key: 'piece', header: 'PIECE', value: (row) => PIECE_LABEL[row.piece] },
      { key: 'process', header: 'PROCESS', value: (row) => process.get(row.process_id) ?? '' },
      { key: 'vendor', header: 'VENDOR', value: (row) => vendor.get(row.vendor_id)?.name ?? '' },
      { key: 'place', header: 'IN-HOUSE / OUT-HOUSE', value: (row) => PLACE[vendor.get(row.vendor_id)?.place] ?? '' },
      { key: 'sent_date', header: 'SENT ON', value: (row) => formatDate(row.sent_date), sortValue: (row) => row.sent_date },
      { key: 'days', header: 'DAYS OUT', align: 'right', value: (row) => daysOut(row) },
      { key: 'promised', header: 'PROMISED DATE', value: (row) => formatDate(promisedIn(row.followups)), sortValue: (row) => promisedIn(row.followups) ?? '' },
      ...historyColumns(),
      { key: 'designer', header: 'DESIGNER', value: (row) => person.get(row.sample.designer_id) ?? '' },
      action((row) => setOpen({ type: 'entry', id: row.id })),
    ]
  }, [data, today])

  const openPo = open?.type === 'po' && (data?.purchaseOrders ?? []).find((po) => po.id === open.id)
  const openEntry = open?.type === 'entry' && entryRows.find((row) => row.id === open.id)
  const rows = tab === 'pos' ? poRows : entryRows
  const due = dueCount(rows)

  return (
    <>
      <PageHead title="Follow-ups" note="Whom to call today: open POs and sample pieces out at a vendor, with what the vendor said last and when to call again." />
      {error && (
        <p className="alert alert--error" role="alert">
          {friendlyError(error)}
        </p>
      )}
      <Tabs settled={!loading} tabs={tabs} value={tab} label="Follow-up views" onChange={(key) => setParams(key === 'pos' ? {} : { tab: key }, { replace: true })} />
      <TabNote>{NOTES[tab]}</TabNote>
      {!loading && (
        <p className="hint" data-due-count>
          {due === 0 ? 'Nothing is due today.' : `${due} to follow up today or overdue.`}
        </p>
      )}
      {tab === 'pos' ? (
        <DataTable
          key="pos"
          tableId="followups-pos"
          title="Follow-ups, purchase orders"
          columns={poColumns}
          rows={poRows}
          loading={loading}
          onRowClick={(row) => setOpen({ type: 'po', id: row.id })}
          emptyText="No PO is waiting for material."
          searchPlaceholder="Search POs…"
        />
      ) : (
        <DataTable
          key="samples"
          tableId="followups-samples"
          title="Follow-ups, samples at vendors"
          columns={entryColumns}
          rows={entryRows}
          loading={loading}
          onRowClick={(row) => setOpen({ type: 'entry', id: row.id })}
          emptyText="Nothing is at a vendor right now."
          searchPlaceholder="Search samples…"
        />
      )}
      {openPo && <PoFollowupBox po={openPo} data={data} isAdmin={isAdmin} onClose={() => setOpen(null)} onChanged={reload} />}
      {openEntry && <EntryFollowupBox entry={openEntry} sample={openEntry.sample} data={data} isAdmin={isAdmin} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  )
}
