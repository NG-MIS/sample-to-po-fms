import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DataTable from '../components/DataTable.jsx'
import Tabs from '../components/Tabs.jsx'
import { PageHead } from '../components/Layout.jsx'
import { useAuth } from '../lib/auth.jsx'
import { nameMap, useLoad } from '../lib/data.js'
import { formatDate, formatDateTime, friendlyError } from '../lib/format.js'
import Modal from '../components/Modal.jsx'
import PickList from '../components/PickList.jsx'
import { Field } from '../components/Field.jsx'
import { PIECES, PIECE_LABEL, canWorkOn, daysOut, isClosed, loadSampleData } from '../lib/sampleData.js'
import SampleDetail, { EntryDialog } from './SampleDetail.jsx'
import TabNote from '../components/TabNote.jsx'
import { followAgainOn, lastFollowupText } from '../lib/followups.js'
import { EntryFollowupBox } from './FollowupParts.jsx'

// Every process entry of every sample the person can see, in one list.
// Tabs: All, Completed (received back), Running (still at the vendor).
export default function ProcessLogPage() {
  const { profile, isAdmin } = useAuth()
  const [followingId, setFollowingId] = useState(null) // the entry whose follow-ups are open
  const { data, loading, error, reload } = useLoad(() => loadSampleData(profile), `sample-data:${profile.id}`)
  const [viewingId, setViewingId] = useState(null)
  const [sending, setSending] = useState(null) // null, or { sampleId } while a process is being sent from here

  const rows = useMemo(
    () => (data?.samples ?? []).flatMap((sample) => sample.entries.map((entry) => ({ ...entry, sample }))),
    [data],
  )
  const viewing = data?.samples.find((sample) => sample.id === viewingId)
  const following = followingId && rows.find((row) => row.id === followingId)
  // The samples this person may send to a process: theirs to work on, not closed,
  // with at least one piece not yet completed.
  const openPieces = (sample) => PIECES.filter((piece) => !sample.completions[piece.value])
  const sendable = useMemo(
    () => (data?.samples ?? []).filter((sample) => canWorkOn(sample, data, profile) && !isClosed(sample) && openPieces(sample).length > 0),
    [data, profile],
  )
  const sendingSample = sending && sendable.find((sample) => sample.id === sending.sampleId)
  const [params, setParams] = useSearchParams()
  const lists = useMemo(
    () => ({ all: rows, completed: rows.filter((row) => row.received_date), running: rows.filter((row) => !row.received_date) }),
    [rows],
  )
  const tabs = [
    { key: 'all', label: 'All', count: lists.all.length },
    { key: 'completed', label: 'Completed', count: lists.completed.length },
    { key: 'running', label: 'Running', count: lists.running.length },
  ]
  const tab = lists[params.get('tab')] ? params.get('tab') : 'all'

  const columns = useMemo(() => {
    const person = nameMap(data?.people)
    const process = nameMap(data?.processes)
    const vendor = nameMap(data?.vendors)
    return [
      { key: 'sl_no', header: 'SL NO', value: (row) => row.sl_no, width: 80 },
      {
        key: 'sample_no',
        header: 'SAMPLE NO',
        value: (row) => row.sample.sample_no,
        render: (row) => (
          <button type="button" className="link link--strong" onClick={() => setViewingId(row.sample.id)}>
            {row.sample.sample_no}
          </button>
        ),
      },
      { key: 'piece', header: 'PIECE', value: (row) => PIECE_LABEL[row.piece] },
      { key: 'process', header: 'PROCESS', value: (row) => process.get(row.process_id) ?? '' },
      { key: 'vendor', header: 'VENDOR', value: (row) => vendor.get(row.vendor_id) ?? '' },
      {
        key: 'sent_date',
        header: 'SENT DATE',
        value: (row) => formatDate(row.sent_date),
        sortValue: (row) => row.sent_date,
      },
      {
        key: 'received_date',
        header: 'RECD DATE',
        value: (row) => formatDate(row.received_date),
        sortValue: (row) => row.received_date ?? '',
      },
      {
        key: 'status',
        header: 'STATUS',
        value: (row) => (row.received_date ? 'Received' : 'At vendor'),
        render: (row) => (
          <span className={`badge badge--${row.received_date ? 'completed' : 'at_vendor'}`}>
            {row.received_date ? 'Received' : 'At vendor'}
          </span>
        ),
      },
      { key: 'days', header: 'DAYS', value: (row) => daysOut(row) },
      { key: 'wash', header: 'WASH TYPE', value: (row) => row.washText ?? '' },
      { key: 'remarks', header: 'REMARKS', value: (row) => row.remarks ?? '' },
      { key: 'followups', header: 'FOLLOW-UPS', align: 'right', value: (row) => row.followups.length || '' },
      { key: 'last_followup', header: 'LAST FOLLOW-UP', value: (row) => lastFollowupText(row.followups) },
      {
        key: 'again',
        header: 'FOLLOW UP AGAIN ON',
        value: (row) => (row.received_date ? '' : formatDate(followAgainOn(row.followups))),
        sortValue: (row) => (row.received_date ? '' : (followAgainOn(row.followups) ?? '')),
      },
      { key: 'designer', header: 'DESIGNER', value: (row) => person.get(row.sample.designer_id) ?? '' },
      { key: 'sent_by', header: 'SENT BY', value: (row) => person.get(row.created_by) ?? '' },
      { key: 'received_by', header: 'RECD BY', value: (row) => person.get(row.received_by) ?? '' },
      {
        key: 'timestamp',
        header: 'TIMESTAMP',
        value: (row) => formatDateTime(row.created_at),
        sortValue: (row) => row.created_at,
      },
      {
        key: 'actions',
        header: '',
        align: 'right',
        render: (row) =>
          (!row.received_date || row.followups.length > 0) && (
            <button type="button" className="btn btn--small" onClick={() => setFollowingId(row.id)}>
              {row.received_date ? 'Follow-ups' : 'Follow up'}
            </button>
          ),
      },
    ]
  }, [data])

  return (
    <>
      <PageHead title="Process log" note="Send a sample to a process from here, follow up a piece that is out, or open a sample to receive it back or mark a piece completed." />
      {error && (
        <p className="alert alert--error" role="alert">
          {friendlyError(error)}
        </p>
      )}
      <Tabs settled={!loading} tabs={tabs} value={tab} label="Process log views" onChange={(key) => setParams(key === 'all' ? {} : { tab: key }, { replace: true })} />
      <TabNote>
        {tab === 'all' ? 'Every process entry.' : tab === 'completed' ? 'Processes that have been received back.' : 'Processes still at the vendor, not received back yet.'}
      </TabNote>
      <DataTable
        key={tab}
        tableId="process-log"
        title={tab === 'all' ? 'Process log' : tab === 'completed' ? 'Process log, completed' : 'Process log, running'}
        columns={columns}
        rows={lists[tab]}
        loading={loading}
        onRowClick={(row) => setViewingId(row.sample.id)}
        emptyText={tab === 'all' ? 'Nothing has been sent to a process yet.' : tab === 'completed' ? 'Nothing has been received back yet.' : 'Nothing is at a vendor right now.'}
        searchPlaceholder="Search the process log…"
        toolbar={
          sendable.length > 0 && (
            <div className="toolbar-actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setSending({ sampleId: null })
                }}
              >
                Send to process
              </button>
            </div>
          )
        }
      />
      {sending && !sendingSample && (
        <Modal
          title="Send to process"
          onClose={() => setSending(null)}
          width={420}
          footer={(requestClose) => (
            <button type="button" className="btn" onClick={requestClose}>
              Cancel
            </button>
          )}
        >
          <Field label="Sample" htmlFor="send-sample" required hint="Samples you can work on, with a piece that is not completed yet.">
            <PickList
              id="send-sample"
              options={sendable.map((sample) => ({ value: sample.id, label: sample.sample_no })).sort((a, b) => a.label.localeCompare(b.label))}
              value={null}
              clearable={false}
              onChange={(sampleId) => setSending({ sampleId })}
            />
          </Field>
        </Modal>
      )}
      {sendingSample && (
        <EntryDialog
          mode="send"
          sample={sendingSample}
          data={data}
          pieces={openPieces(sendingSample)}
          onClose={() => setSending(null)}
          onSaved={async () => {
            setSending(null)
            await reload()
          }}
        />
      )}
      {following && <EntryFollowupBox entry={following} sample={following.sample} data={data} isAdmin={isAdmin} onClose={() => setFollowingId(null)} onChanged={reload} />}
      {viewing && (
        <SampleDetail sample={viewing} data={data} onChanged={reload} onClose={() => setViewingId(null)} />
      )}
    </>
  )
}
