import EditButton from '../components/EditButton.jsx'
import InfoTip from '../components/InfoTip.jsx'
import OldDesignImport from './OldDesignImport.jsx'
import DesignNumberDialog from './DesignNumberDialog.jsx'
import BulkDesignNumbers from './BulkDesignNumbers.jsx'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ManyBars from '../components/ManyBars.jsx'
import { useSearchParams } from 'react-router-dom'
import ClickableImage from '../components/ClickableImage.jsx'
import DataTable from '../components/DataTable.jsx'
import DoneBox from '../components/DoneBox.jsx'
import HoverCard from '../components/HoverCard.jsx'
import StatusSymbol from '../components/StatusSymbol.jsx'
import ImageUpload from '../components/ImageUpload.jsx'
import Modal, { ConfirmDialog } from '../components/Modal.jsx'
import PickList from '../components/PickList.jsx'
import { RemarksEditor } from '../components/Remarks.jsx'
import Tabs from '../components/Tabs.jsx'
import { Field, Tick } from '../components/Field.jsx'
import { PageHead } from '../components/Layout.jsx'
import { useAuth } from '../lib/auth.jsx'
import { nameMap, useLoad } from '../lib/data.js'
import { cleanTagName, formatDate, formatDateTime, friendlyError, todayLocal } from '../lib/format.js'
import { copyStoredImage, uploadFile } from '../lib/images.js'
import { nextSampleNo } from '../lib/numbering.js'
import { cadMasterOptions } from '../lib/wishlist.js'
import { remarksSummary } from '../lib/remarks.js'
import {
  BUCKET,
  decisionLabel,
  FABRIC_STATUS_LABEL,
  PIECE_STATUS_LABEL,
  fabricStatus,
  DESIGN_NUMBER_HINT,
  fetchNextDesignNumber,
  nextDesignNumber,
  callSampleAction,
  canGetDesignNumber,
  isApproved,
  isClosed,
  latestImage,
  loadSampleData,
  pieceStatus,
  referenceSampleName,
  sampleReferences,
  sampleTags,
  ACCESSORY_STATUS_LABEL,
  accessoryStatus,
} from '../lib/sampleData.js'
import { accessoryPayload, checkAccessoryLines, toAccessoryLines } from '../lib/sampleAccessories.js'
import { checkFabricLines, fabricPayload, toFabricLines } from '../lib/sampleFabrics.js'
import {
  accessoryRows,
  approvalRows,
  completeRows,
  designRows,
  fabricRows,
  imageRows,
  processRows,
} from '../lib/sampleTabs.js'
import { supabase } from '../lib/supabase.js'
import SampleDetail, { ApprovalDialog, CompletePieceDialog, EntryDialog, SampleBody } from './SampleDetail.jsx'
import { AccessoryDialog, AccessoryLinesEditor } from './SampleAccessories.jsx'
import { FabricDialog, FabricLinesEditor } from './SampleFabrics.jsx'
import {
  AccessoryTab,
  ApprovalTab,
  CompleteTab,
  DesignTab,
  FabricTab,
  ImagesTab,
  ProcessTab,
  ReceiveChooser,
} from './SampleWorkTabs.jsx'
import { notify } from '../lib/notice.js'
import { EntryFollowupBox } from './FollowupParts.jsx'

// The references of a sample, each with its picture from Masters.
function ReferenceList({ references, size, stacked = false }) {
  if (!references.length) return null
  return (
    <span className={`reference-list ${stacked ? 'reference-list--stacked' : ''}`}>
      {references.map((reference) => (
        <span key={reference.id} className="reference-item">
          {reference.image_path ? (
            <ClickableImage bucket={BUCKET} path={reference.image_path} alt={`Reference ${reference.name}`} size={size} />
          ) : (
            stacked && <span className="thumb thumb--empty reference-no-picture" style={{ width: size, height: size }}>No picture</span>
          )}
          <span className="reference-name">{reference.name}</span>
        </span>
      ))}
    </span>
  )
}

function TagList({ tags }) {
  if (!tags.length) return null
  return (
    <span className="tag-list">
      {tags.map((tag) => (
        <span key={tag} className="tag-chip">
          {tag}
        </span>
      ))}
    </span>
  )
}

const DENIM_OPTIONS = [
  { value: 'denim', label: 'Denim' },
  { value: 'non_denim', label: 'Non denim' },
]
const DENIM_LABEL = { denim: 'Denim', non_denim: 'Non denim' }
// The All samples tab shows each sample as a bar that opens. These details are
// left off the bar to keep it short; the person can add them back with Columns.
const BAR_HIDDEN = ['series', 'old_design', 'pre_approved_sample', 'sl_no', 'creation_date', 'components', 'pcs_type', 'denim_type', 'changes_requested', 'reference', 'tags', 'fabrics', 'accessories', 'remarks', 'entered_by', 'timestamp']
// The Samples lists stay short: a sample is listed while it is recent (created in the last
// four months) or still ongoing. Older settled samples are found by search, and a person
// with authority All can list them all.
const RECENT_MONTHS = 4
const recentFrom = () => {
  const day = new Date()
  day.setMonth(day.getMonth() - RECENT_MONTHS)
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
}
// Ongoing: not closed, and a piece is not completed yet, or the final approval is not given
// yet, or it is approved and still waits for its design number.
const isOngoing = (sample) =>
  !isClosed(sample) && (!(sample.completions[1] && sample.completions[2]) || !sample.approvals.final || (isApproved(sample) && !sample.design_no))
// A sample with no creation date (some old ones) counts as older.
const isOlderSettled = (sample, from) => !isOngoing(sample) && !(sample.creation_date && sample.creation_date >= from)

// PCS type is worked out from the number of components: 2 components = 2PCS.
const pcsType = (componentIds) => (componentIds.length ? `${componentIds.length} PCS` : '')

export default function SamplesPage() {
  const { isAdmin, profile } = useAuth()
  const { data, loading, error, reload } = useLoad(() => loadSampleData(profile), `sample-data:${profile.id}`)
  const [editing, setEditing] = useState(null) // null = closed, {} = new, sample = edit
  const [viewingId, setViewingId] = useState(null)
  const [created, setCreated] = useState(null) // the number of the sample just created
  const [work, setWork] = useState(null) // the action open from a work tab
  const [workError, setWorkError] = useState('')
  const [params, setParams] = useSearchParams()

  const samples = useMemo(() => data?.samples ?? [], [data])
  const viewing = samples.find((sample) => sample.id === viewingId)
  const canCreate = isAdmin || Boolean(data?.designerIds.has(profile.id))

  const lookups = useMemo(
    () => ({
      person: nameMap(data?.people),
      component: nameMap(data?.components),
      productType: nameMap(data?.productTypes),
      collection: nameMap(data?.collections),
      process: nameMap(data?.processes),
      vendor: nameMap(data?.vendors),
      fabric: nameMap(data?.fabrics),
      // A fabric vendor is shown by its code.
      fabricVendor: new Map((data?.fabricVendors ?? []).map((vendor) => [vendor.id, vendor.code])),
      accessory: nameMap(data?.accessories),
      accessoryVendor: new Map((data?.accessoryVendors ?? []).map((vendor) => [vendor.id, vendor.code])),
      combination: new Map((data?.sizeRatios ?? []).map((row) => [row.id, row])),
    }),
    [data],
  )

  // ----- work tabs: what is waiting, for this person -----
  const waiting = useMemo(
    () =>
      data
        ? {
            process: processRows(data, profile),
            complete: completeRows(data, profile),
            images: imageRows(data, profile),
            fabrics: fabricRows(data, profile),
            accessories: accessoryRows(data, profile),
            approval: approvalRows(data),
            design: designRows(data, profile),
          }
        : { process: [], complete: [], images: [], fabrics: [], accessories: [], approval: [], design: [] },
    [data, profile],
  )
  const worksOnSamples = Boolean(data?.access.manages || data?.designerIds.has(profile.id))
  // Completed: both pieces are marked completed. Running: at least one is not.
  // Maybe: the latest initial approval is Maybe (changes asked for) and there is no final approval yet.
  const byPieces = useMemo(() => {
    const isCompleted = (sample) => Boolean(sample.completions[1] && sample.completions[2])
    return {
      all: samples,
      completed: samples.filter(isCompleted),
      running: samples.filter((sample) => !isCompleted(sample)),
      maybe: samples.filter((sample) => sample.approvals.initial?.decision === 'maybe' && !sample.approvals.final),
    }
  }, [samples])
  // Older settled samples are left off these lists until searched for (or, for authority
  // All, until "Show older samples" is ticked).
  const [showOlder, setShowOlder] = useState(false)
  const olderIds = useMemo(() => {
    const from = recentFrom()
    return new Set(samples.filter((sample) => isOlderSettled(sample, from)).map((sample) => sample.id))
  }, [samples])
  const listAll = isAdmin && showOlder
  const isQuiet = useCallback((sample) => olderIds.has(sample.id), [olderIds])
  const listed = (rows) => (listAll ? rows.length : rows.filter((sample) => !olderIds.has(sample.id)).length)

  const tabs = [
    { key: 'all', label: 'All samples', count: listed(byPieces.all) },
    { key: 'completed', label: 'Completed', count: listed(byPieces.completed) },
    { key: 'running', label: 'Running', count: listed(byPieces.running) },
    { key: 'maybe', label: 'Maybe', count: listed(byPieces.maybe) },
    (worksOnSamples || waiting.process.length > 0) && { key: 'process', label: 'Process', count: waiting.process.length },
    (worksOnSamples || waiting.complete.length > 0) && { key: 'complete', label: 'Mark completed', count: waiting.complete.length },
    (worksOnSamples || waiting.images.length > 0) && { key: 'images', label: 'Images', count: waiting.images.length },
    (worksOnSamples || waiting.fabrics.length > 0) && {
      key: 'fabrics',
      label: 'Fabrics',
      count: waiting.fabrics.filter((row) => row.status !== 'completed').length,
    },
    (worksOnSamples || waiting.accessories.length > 0) && {
      key: 'accessories',
      label: 'Accessories',
      count: waiting.accessories.filter((row) => row.status === 'pending').length,
    },
    data?.access.management && { key: 'approval', label: 'Approval', count: waiting.approval.length },
    (worksOnSamples || waiting.design.length > 0) && { key: 'design', label: 'Design no', count: waiting.design.length },
  ].filter(Boolean)
  const wanted = params.get('tab') ?? 'all'
  const tab = tabs.some((item) => item.key === wanted) ? wanted : 'all'

  const openSample = useCallback((sample) => setViewingId(sample.id), [])
  // the piece being followed up, read afresh so the box shows a note just added or removed
  const followingSample = work?.type === 'followup' ? data?.samples.find((sample) => sample.id === work.sample.id) : null
  const followingEntry = followingSample?.entries.find((entry) => entry.id === work.entryId)
  const sendFrom = useCallback((row) => setWork({ type: 'send', sample: row.sample, pieces: row.sendPieces }), [])
  const receiveFrom = useCallback(
    (row) =>
      setWork(
        row.open.length === 1
          ? { type: 'receive', sample: row.sample, entry: row.open[0] }
          : { type: 'choose', row },
      ),
    [],
  )
  const followFrom = useCallback((row) => setWork(row.open.length === 1 ? { type: 'followup', sample: row.sample, entryId: row.open[0].id } : { type: 'choose-followup', row }), [])
  const completeFrom = useCallback((row) => setWork({ type: 'complete', sample: row.sample, piece: row.piece }), [])
  const fabricsFrom = useCallback((sample) => setWork({ type: 'fabrics', sample }), [])
  const accessoriesFrom = useCallback((sample) => setWork({ type: 'accessories', sample }), [])
  const designFrom = useCallback((sample) => setWork({ type: 'design', sample }), [])
  const approveFrom = useCallback((sample, stage) => setWork({ type: 'approval', sample, stage }), [])
  const sendToCadFrom = useCallback((sample) => setWork({ type: 'to-cad', sample }), [])

  const workSaved = useCallback(async () => {
    setWork(null)
    setWorkError('')
    await reload()
  }, [reload])

  const confirmSendToCad = async () => {
    const { sample } = work
    setWork(null)
    try {
      await callSampleAction('send_sample_to_cad', { p_sample_id: sample.id, p_undo: false })
      setWorkError('')
      notify(`${sample.sample_no} sent to CAD.`)
      await reload()
    } catch (failure) {
      setWorkError(friendlyError(failure))
    }
  }

  const columns = useMemo(() => {
    const { person, component, productType, collection } = lookups
    const componentNames = (row) => row.component_ids.map((id) => component.get(id)).filter(Boolean).sort()
    // A status as its sign from Masters > Symbols, with the words on hover; search, filter
    // and export still use the words.
    const sign = (name, words) => (
      <HoverCard label={words} content={<p className="gist-heading">{words}</p>}>
        <span className="tip-text" data-sign={name} aria-label={words}>
          <StatusSymbol symbols={data?.statusSymbols} name={name} />
        </span>
      </HoverCard>
    )
    return [
      {
        key: 'image',
        header: 'IMAGE',
        value: (row) => latestImage(row)?.label ?? '',
        render: (row) => {
          const image = latestImage(row)
          return (
            <ClickableImage
              bucket={BUCKET}
              path={image?.path}
              alt={`${row.sample_no} ${image?.label.toLowerCase() ?? ''} image`}
              size={44}
            />
          )
        },
      },
      { key: 'sl_no', header: 'SL NO', value: (row) => row.sl_no, width: 80 },
      {
        key: 'sample_no',
        header: 'SAMPLE NO',
        value: (row) => row.short_no,
        // typing the full number (LB-2466) still finds it
        searchValue: (row) => `${row.short_no} ${row.sample_no}`,
        render: (row) => (
          <span className="sample-no-cell">
            <strong title={row.sample_no}>{row.short_no}</strong>
          </span>
        ),
      },
      { key: 'series', header: 'SERIES', value: (row) => row.series_name, newlyHidden: true },
      // Off the bar for everybody from 29 Dec 2026, also for people who had them shown: the two
      // were given new keys, so a saved choice of columns starts with them hidden. Columns can show them.
      { key: 'old_design', header: 'OLD DESIGN', value: (row) => (row.is_old ? 'Old design' : 'Made here'), newlyHidden: true },
      { key: 'pre_approved_sample', header: 'PRE-APPROVED', value: (row) => (row.is_pre_approved ? 'Pre-approved' : 'Usual steps'), newlyHidden: true },
      {
        key: 'creation_date',
        header: 'CREATION DATE',
        value: (row) => formatDate(row.creation_date),
        sortValue: (row) => row.creation_date,
      },
      { key: 'designer', header: 'DESIGNER', value: (row) => person.get(row.designer_id) ?? '' },
      { key: 'components', header: 'COMPONENTS', value: componentNames },
      { key: 'pcs_type', header: 'PCS TYPE', value: (row) => pcsType(row.component_ids) },
      { key: 'denim_type', header: 'DENIM TYPE', value: (row) => DENIM_LABEL[row.denim_type] ?? '' },
      { key: 'product_type', header: 'PRODUCT TYPE', value: (row) => productType.get(row.product_type_id) ?? '' },
      { key: 'collection', header: 'COLLECTION', value: (row) => collection.get(row.collection_id) ?? '' },
      ...[1, 2].map((piece) => ({
        key: `piece_${piece}`,
        header: piece === 1 ? '1ST PIECE' : '2ND PIECE',
        value: (row) => PIECE_STATUS_LABEL[pieceStatus(row, piece)],
        render: (row) => sign(`piece_${pieceStatus(row, piece)}`, `${piece === 1 ? '1st' : '2nd'} piece: ${PIECE_STATUS_LABEL[pieceStatus(row, piece)]}`),
      })),
      ...[
        ['initial', 'INITIAL APPROVAL'],
        ['final', 'FINAL APPROVAL'],
      ].flatMap(([stage, header]) => [
        {
          key: `approval_${stage}`,
          header,
          value: (row) => (row.approvals[stage] ? decisionLabel(row.approvals[stage]) : ''),
          render: (row) =>
            row.approvals[stage] &&
            sign(
              `approval_${row.approvals[stage].decision}`,
              `${stage === 'initial' ? 'Initial' : 'Final'} approval: ${decisionLabel(row.approvals[stage])}${row.approvals[stage].remarks ? `. ${row.approvals[stage].remarks}` : ''}`,
            ),
        },
        ...(stage === 'initial'
          ? [
              {
                key: 'changes_requested',
                header: 'CHANGES REQUESTED',
                value: (row) => (row.approvals.rounds.length ? row.approvals.changesRequested : ''),
              },
            ]
          : []),
      ]),
      {
        key: 'sample_status',
        header: 'STATUS',
        value: (row) => (isClosed(row) ? 'Closed' : 'Open'),
        render: (row) => sign(isClosed(row) ? 'sample_closed' : 'sample_open', isClosed(row) ? 'Closed: its initial approval is No' : 'Open'),
      },
      { key: 'design_no', header: 'DESIGN NO', value: (row) => row.design_no ?? '' },
      {
        key: 'reference',
        header: 'REFERENCE',
        value: (row) => sampleReferences(row, data).map((reference) => reference.name),
        render: (row) => <ReferenceList references={sampleReferences(row, data)} size={44} />,
      },
      {
        key: 'tags',
        header: 'TAGS',
        value: (row) => sampleTags(row, data),
        render: (row) => <TagList tags={sampleTags(row, data)} />,
      },
      {
        key: 'fabrics',
        header: 'FABRICS',
        value: (row) => [...new Set(row.fabrics.map((line) => lookups.fabric.get(line.fabric_id)).filter(Boolean))].sort(),
      },
      {
        key: 'fabric_status',
        header: 'FABRIC STATUS',
        value: (row) => FABRIC_STATUS_LABEL[fabricStatus(row)],
        render: (row) => sign(`fabric_${fabricStatus(row)}`, `Fabric: ${FABRIC_STATUS_LABEL[fabricStatus(row)]}`),
      },
      {
        key: 'accessories',
        header: 'ACCESSORIES',
        value: (row) =>
          [...new Set(row.accessories.map((line) => lookups.accessory.get(line.accessory_id)).filter(Boolean))].sort(),
      },
      {
        key: 'accessory_status',
        header: 'ACCESSORY STATUS',
        value: (row) => ACCESSORY_STATUS_LABEL[accessoryStatus(row)],
        render: (row) => sign(`accessory_${accessoryStatus(row)}`, `Accessories: ${ACCESSORY_STATUS_LABEL[accessoryStatus(row)]}`),
      },
      {
        // how many times the sample is in the wishlist; the entries themselves show on hover
        key: 'wishlist',
        header: 'WISHLIST',
        value: (row) => row.wishlist.map((entry) => entry.wishlist_no),
        sortValue: (row) => row.wishlist.length,
        render: (row) =>
          row.wishlist.length > 0 && (
            <HoverCard
              label={`Wishlist items of ${row.sample_no}`}
              content={
                <ul className="gist-list" data-wishlist-tip>
                  {row.wishlist.map((entry) => {
                    const combination = lookups.combination.get(entry.size_ratio_id)
                    return (
                      <li key={entry.id}>
                        <strong>{entry.wishlist_no}</strong>: {[combination?.size, combination?.ratio].filter(Boolean).join(' ')}, {entry.qty} pcs
                      </li>
                    )
                  })}
                </ul>
              }
            >
              <span className="tip-text" data-wishlist-count>
                {row.wishlist.length}
              </span>
            </HoverCard>
          ),
      },
      {
        key: 'remarks',
        header: 'REMARKS',
        value: (row) => remarksSummary(row.remarks),
        render: (row) =>
          row.remarks.length > 0 && (
            <button type="button" className="link" onClick={() => setViewingId(row.id)}>
              {remarksSummary(row.remarks)}
            </button>
          ),
      },
      { key: 'entered_by', header: 'ENTERED BY', value: (row) => person.get(row.created_by) ?? '' },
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
          isAdmin && (
            <span className="row-actions">
              <EditButton label={`Edit ${row.sample_no}`} onClick={() => setEditing(row)} />
            </span>
          ),
      },
    ]
  }, [lookups, isAdmin, data])

  // On a phone the bar of a sample is laid out by hand:
  //   banner 1 - the sample number (and design number), and Edit as a settings sign
  //   banner 2 - status, initial and final approval, times in the wishlist
  //   below    - image | designer, product type, collection | pieces, fabric, accessory
  // While a sample waits on a Maybe, what was asked for is shown at the foot of its bar: on a
  // phone in every list, on a computer in the Maybe tab.
  const maybeBanner = (row) => {
    const maybe = row.approvals.initial?.decision === 'maybe' && !row.approvals.final ? row.approvals.initial : null
    return (
      maybe && (
        <div className="sp-banner sp-banner--maybe" data-field="maybe_remark">
          <span className="bar-label">
            MAYBE REMARK · {[lookups.person.get(maybe.decided_by), formatDateTime(maybe.decided_at)].filter(Boolean).join(', ')}
          </span>
          <span className={maybe.remarks ? 'sp-maybe-text' : 'sp-maybe-text sp-none'}>{maybe.remarks || 'No remark was written with this Maybe.'}</span>
        </div>
      )
    )
  }
  const phoneBar = (row) => {
    const show = (key) => {
      const column = columns.find((item) => item.key === key)
      const text = [column.value(row)].flat().join(', ')
      const content = text === '' ? null : column.render ? column.render(row) : text
      return content === null || content === undefined || content === false ? <span className="sp-none">—</span> : content
    }
    const field = (key, label) => (
      <div className="sp-field" data-field={key}>
        <span className="bar-label">{label}</span>
        <span className="sp-value">{show(key)}</span>
      </div>
    )
    return (
      <div className="sample-phone" data-sample-phone={row.sample_no}>
        <div className="sp-banner sp-banner--main">
          <strong className="sp-no" data-field="sample_no" title={row.sample_no}>
            {row.short_no}
          </strong>
          {row.design_no && (
            <span className="sp-design" data-field="design_no">
              {row.design_no}
            </span>
          )}
          {isAdmin && (
            <EditButton inBar label={`Edit ${row.sample_no}`} onClick={() => setEditing(row)} />
          )}
        </div>
        <div className="sp-banner sp-banner--status">
          {field('sample_status', 'STATUS')}
          {field('approval_initial', 'INITIAL')}
          {field('approval_final', 'FINAL')}
          {field('wishlist', 'WISHLIST')}
        </div>
        <div className="sp-grid">
          <div className="sp-image" data-field="image">
            {show('image')}
          </div>
          <div className="sp-stack">
            {field('designer', 'DESIGNER')}
            {field('product_type', 'PRODUCT TYPE')}
            {field('collection', 'COLLECTION')}
          </div>
          <div className="sp-stack">
            {field('piece_1', '1ST PIECE')}
            {field('piece_2', '2ND PIECE')}
            {field('fabric_status', 'FABRIC')}
            {field('accessory_status', 'ACCESSORY')}
          </div>
        </div>
        {maybeBanner(row)}
      </div>
    )
  }

  return (
    <>
      <PageHead
        title="Samples"
        note={canCreate || loading ? null : 'Only people with the role Designer or authority All can create a sample.'}
      />
      {error && (
        <p className="alert alert--error" role="alert">
          {friendlyError(error)}
        </p>
      )}
      {workError && (
        <p className="alert alert--error" role="alert">
          {workError}
        </p>
      )}
      <Tabs settled={!loading}
        tabs={tabs}
        value={tab}
        label="Sample views"
        onChange={(key) => setParams(key === 'all' ? {} : { tab: key }, { replace: true })}
      />
      {tab === 'process' && (
        <ProcessTab data={data} onChanged={reload} rows={waiting.process} lookups={lookups} loading={loading} onOpen={openSample} onSend={sendFrom} onReceive={receiveFrom} onFollowUp={followFrom} />
      )}
      {tab === 'complete' && (
        <CompleteTab data={data} onChanged={reload} rows={waiting.complete} lookups={lookups} loading={loading} onOpen={openSample} onComplete={completeFrom} />
      )}
      {tab === 'images' && (
        <ImagesTab data={data} onChanged={reload} rows={waiting.images} lookups={lookups} loading={loading} onOpen={openSample} onSaved={workSaved} onError={setWorkError} />
      )}
      {tab === 'fabrics' && (
        <FabricTab data={data} onChanged={reload} rows={waiting.fabrics} lookups={lookups} loading={loading} onOpen={openSample} onEdit={fabricsFrom} />
      )}
      {tab === 'accessories' && (
        <AccessoryTab data={data} onChanged={reload} rows={waiting.accessories} lookups={lookups} loading={loading} onOpen={openSample} onEdit={accessoriesFrom} />
      )}
      {tab === 'design' && (
        <DesignTab
          data={data}
          onChanged={reload}
          rows={waiting.design}
          lookups={lookups}
          loading={loading}
          nextNumber={nextDesignNumber(data?.designSeries)}
          onOpen={openSample}
          onAssign={designFrom}
          onBulk={isAdmin ? () => setWork({ type: 'design-bulk' }) : undefined}
          bulkCount={samples.filter(canGetDesignNumber).length}
        />
      )}
      {tab === 'approval' && (
        <ApprovalTab data={data} onChanged={reload} rows={waiting.approval} lookups={lookups} loading={loading} onOpen={openSample} onApprove={approveFrom} onSendToCad={sendToCadFrom} />
      )}
      {byPieces[tab] && !loading && !listAll && olderIds.size > 0 && (
        <p className="hint" data-older-note>
          {olderIds.size} older finished {olderIds.size === 1 ? 'sample is' : 'samples are'} not listed. Search finds them.{' '}
          <InfoTip>
            Listed here: samples created in the last {RECENT_MONTHS} months, and every sample that is still ongoing (a piece not completed, the final
            approval not given, or approved and waiting for its design number). Typing a sample or design number in Search also finds the older
            ones.
          </InfoTip>
        </p>
      )}
      {byPieces[tab] && (
      <DataTable
        key={tab}
        tableId="samples-bars"
        title={{ all: 'Samples', completed: 'Completed samples', running: 'Running samples', maybe: 'Samples with initial approval Maybe' }[tab]}
        columns={columns}
        rows={byPieces[tab]}
        quietRow={listAll ? undefined : isQuiet}
        rowLabel={(row) => row.sample_no}
        defaultHidden={BAR_HIDDEN}
        renderPhoneBar={phoneBar}
        renderBarFoot={tab === 'maybe' ? maybeBanner : undefined}
        renderExpanded={(row) => <SampleBody sample={row} data={data} onChanged={reload} />}
        loading={loading}
        emptyText={{ all: 'No sample has been created yet.', completed: 'No sample has both its pieces completed yet.', running: 'No sample is running.', maybe: 'No sample is waiting on a Maybe. A sample is listed here while its latest initial approval is Maybe and it has no final approval.' }[tab]}
        searchPlaceholder="Search samples…"
        toolbar={
          (canCreate || isAdmin) && (
            <div className="toolbar-actions">
              {isAdmin && (
                <label className="tick tick--inline" data-show-older>
                  <input type="checkbox" checked={showOlder} onChange={(event) => setShowOlder(event.target.checked)} /> Show older samples
                </label>
              )}
              {isAdmin && data && <OldDesignImport data={data} onDone={reload} />}
              {canCreate && (
                <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
                  New sample
                </button>
              )}
            </div>
          )
        }
      />
      )}
      {work?.type === 'send' && (
        <EntryDialog
          mode="send"
          sample={work.sample}
          data={data}
          pieces={work.pieces}
          onClose={() => setWork(null)}
          onSaved={workSaved}
        />
      )}
      {work?.type === 'choose' && (
        <ReceiveChooser
          row={work.row}
          lookups={lookups}
          onClose={() => setWork(null)}
          onPick={(entry) => setWork({ type: 'receive', sample: work.row.sample, entry })}
        />
      )}
      {work?.type === 'choose-followup' && (
        <ReceiveChooser
          row={work.row}
          lookups={lookups}
          question="which one to follow up?"
          action="Follow up"
          onClose={() => setWork(null)}
          onPick={(entry) => setWork({ type: 'followup', sample: work.row.sample, entryId: entry.id })}
        />
      )}
      {work?.type === 'followup' && followingEntry && (
        <EntryFollowupBox entry={followingEntry} sample={followingSample} data={data} isAdmin={isAdmin} onClose={() => setWork(null)} onChanged={reload} />
      )}
      {work?.type === 'receive' && (
        <EntryDialog mode="receive" sample={work.sample} data={data} entry={work.entry} onClose={() => setWork(null)} onSaved={workSaved} />
      )}
      {work?.type === 'fabrics' && (
        <FabricDialog sample={work.sample} data={data} onClose={() => setWork(null)} onSaved={workSaved} />
      )}
      {work?.type === 'accessories' && (
        <AccessoryDialog sample={work.sample} data={data} onClose={() => setWork(null)} onSaved={workSaved} />
      )}
      {work?.type === 'to-cad' && (
        <ConfirmDialog
          title={`Send ${work.sample.sample_no} to CAD?`}
          message="The CAD team can then make its drawing and primary accessory list, before the final approval."
          confirmLabel="Send to CAD"
          cancelLabel="Cancel"
          onCancel={() => setWork(null)}
          onConfirm={confirmSendToCad}
        />
      )}
      {work?.type === 'design-bulk' && (
        <BulkDesignNumbers
          data={data}
          lookups={lookups}
          onClose={() => setWork(null)}
          onDone={async (given) => {
            setWork(null)
            setWorkError('')
            notify(`${given} design ${given === 1 ? 'number' : 'numbers'} given.`)
            await reload()
          }}
        />
      )}
      {work?.type === 'design' && (
        <DesignNumberDialog
          sample={work.sample}
          onClose={() => setWork(null)}
          onDone={async (number) => {
            const { sample } = work
            setWork(null)
            setWorkError('')
            notify(`Design ${number} given to ${sample.sample_no}.`)
            await reload()
          }}
        />
      )}
      {work?.type === 'approval' && (
        <ApprovalDialog
          sample={work.sample}
          stage={work.stage}
          sizeRatios={data.sizeRatios}
          cadMasters={cadMasterOptions(data)}
          onClose={() => setWork(null)}
          onSaved={workSaved}
        />
      )}
      {work?.type === 'complete' && (
        <CompletePieceDialog
          sample={work.sample}
          piece={work.piece}
          onClose={() => setWork(null)}
          onSaved={async () => {
            setWork(null)
            setWorkError('')
            await reload()
          }}
        />
      )}
      {viewing && (
        <SampleDetail
          sample={viewing}
          data={data}
          onChanged={reload}
          onEdit={() => {
            setEditing(viewing)
            setViewingId(null)
          }}
          onClose={() => setViewingId(null)}
        />
      )}
      {created && (
        <DoneBox
          title={created.count > 1 ? `${created.count} samples created` : 'Sample created'}
          text={created.count > 1 ? 'The samples were created. Their sample numbers are' : 'The sample was created. Its sample number is'}
          number={created.number}
          note={created.note}
          onClose={() => setCreated(null)}
        />
      )}
      {editing && (
        <SampleForm
          sample={editing}
          lists={data}
          isAdmin={isAdmin}
          onClose={() => setEditing(null)}
          onCreatedSome={reload}
          onSaved={async (sampleNo, designNo, count = 1) => {
            const wasNew = !editing.id
            setEditing(null)
            notify(!wasNew ? `Sample ${sampleNo} updated.` : count > 1 ? `${count} samples created.` : `Sample ${sampleNo} created.`)
            if (wasNew) setCreated({ number: sampleNo, count, note: designNo ? `Pre-approved. Design number ${designNo}.` : undefined })
            await reload()
          }}
        />
      )}
    </>
  )
}

function SampleForm({ sample, lists, isAdmin = false, onClose, onSaved, onCreatedSome }) {
  const isNew = !sample.id
  // Pre-approved (authority All, new samples only): saved as final approved with its design
  // number, skipping the process, piece and approval steps.
  const [preApproved, setPreApproved] = useState(false)
  const [designNo, setDesignNo] = useState('')
  const [nextDesign, setNextDesign] = useState(null) // null until asked for
  const tickPreApproved = (on) => {
    setPreApproved(on)
    if (!on || nextDesign !== null) return
    fetchNextDesignNumber()
      .then((next) => {
        setNextDesign(next)
        setDesignNo((typed) => typed || next)
      })
      .catch(() => setNextDesign(''))
  }
  const initial = useMemo(
    () => ({
      series_id: null,
      creation_date: sample.creation_date ?? (sample.id ? '' : todayLocal()),
      designer_id: sample.designer_id ?? null,
      component_ids: sample.component_ids ?? [],
      denim_type: sample.denim_type ?? null,
      product_type_id: sample.product_type_id ?? null,
      collection_id: sample.collection_id ?? null,
      concept_image_path: sample.concept_image_path ?? null,
      reference_ids: sample.reference_ids ?? [],
      reference_sample_ids: sample.reference_sample_ids ?? [],
      tag_ids: sample.tag_ids ?? [],
    }),
    [sample],
  )
  const initialRemarks = useMemo(
    () => (sample.remarks ?? []).map((remark) => ({ ...remark, key: remark.id })),
    [sample],
  )

  const [form, setForm] = useState(initial)
  const [conceptFile, setConceptFile] = useState(null)
  const [newTags, setNewTags] = useState([]) // tag names typed here that are not in the list yet
  // On a closed sample the fabric list can no longer be changed.
  const fabricsLocked = !isNew && isClosed(sample)
  const initialFabrics = useMemo(() => toFabricLines(sample), [sample])
  const [fabricLines, setFabricLines] = useState(initialFabrics)
  const initialAccessories = useMemo(() => toAccessoryLines(sample), [sample])
  const [accessoryLines, setAccessoryLines] = useState(initialAccessories)
  const [remarks, setRemarks] = useState(initialRemarks)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // several samples in one go: the ones being made (see further down), and which one is open
  const nextKey = useRef(2)
  const [drafts, setDrafts] = useState([{ key: 1 }])
  const [at, setAt] = useState(0)
  // when another sample is opened, the box goes back to its top, where the bars are
  const openKey = drafts[at].key
  const firstShow = useRef(true)
  useEffect(() => {
    if (firstShow.current) firstShow.current = false
    else document.getElementById('sample-form')?.scrollIntoView({ block: 'start' })
  }, [openKey])

  const set = (key) => (value) => setForm((previous) => ({ ...previous, [key]: value }))

  const dirty =
    drafts.length > 1 ||
    preApproved ||
    conceptFile !== null ||
    newTags.length > 0 ||
    JSON.stringify(fabricPayload(fabricLines)) !== JSON.stringify(fabricPayload(initialFabrics)) ||
    JSON.stringify(accessoryPayload(accessoryLines)) !== JSON.stringify(accessoryPayload(initialAccessories)) ||
    draft.trim() !== '' ||
    JSON.stringify(form) !== JSON.stringify(initial) ||
    remarks.length !== initialRemarks.length ||
    remarks.some((remark) => !remark.id)

  const seriesOptions = lists.series
    .filter((series) => series.is_active)
    .map((series) => ({ value: series.id, label: series.name }))
    .sort((a, b) => a.label.localeCompare(b.label))
  const chosenSeries = lists.series.find((series) => series.id === form.series_id)

  // On edit, the current designer stays pickable even if they no longer qualify.
  const designerOptions = lists.people
    .filter((person) => lists.designers.includes(person) || person.id === sample.designer_id)
    .map((person) => ({ value: person.id, label: person.name }))
    .sort((a, b) => a.label.localeCompare(b.label))

  // Active components, plus any already on this sample even if now inactive.
  const componentOptions = lists.components
    .filter((item) => item.is_active || (sample.component_ids ?? []).includes(item.id))
    .map((item) => ({ value: item.id, label: item.is_active ? item.name : `${item.name} (inactive)` }))
    .sort((a, b) => a.label.localeCompare(b.label))

  // Active entries of a list, plus the one already on this sample even if now inactive.
  const listOptions = (items, currentId) =>
    items
      .filter((option) => option.is_active || option.id === currentId)
      .map((option) => ({ value: option.id, label: option.is_active ? option.name : `${option.name} (inactive)` }))
      .sort((a, b) => a.label.localeCompare(b.label))

  // Active entries of a list, plus the ones already on this sample even if now inactive.
  const manyOptions = (items, currentIds = [], show = (name) => name) =>
    items
      .filter((option) => option.is_active || currentIds.includes(option.id))
      .map((option) => ({ value: option.id, label: option.is_active ? show(option.name) : `${show(option.name)} (inactive)` }))
      .sort((a, b) => a.label.localeCompare(b.label))

  // A fabric line can only be for components chosen on this sample, so a
  // component taken off the sample is taken off the fabric lines too.
  const chosenComponentOptions = componentOptions.filter((option) => form.component_ids.includes(option.value))
  const setComponents = (ids) => {
    set('component_ids')(ids)
    setFabricLines((previous) =>
      previous.map((line) => ({ ...line, component_ids: line.component_ids.filter((id) => ids.includes(id)) })),
    )
  }

  // References are picked in one box from two kinds, each named with its kind so that typing a
  // sample number, a design number or the name of a Mumbai sample finds it.
  // Mumbai samples (from Masters) come with the number of samples each is used on (counted over
  // every sample, also the ones this person cannot open), the least
  // used first, since new ones are mostly picked. Then every other sample, the newest first.
  const referenceUse = (id) => lists.referenceUse?.get(id) ?? 0
  const mumbaiPicture = new Map(lists.references.map((reference) => [reference.id, reference.image_path]))
  const mumbaiOptions = manyOptions(lists.references, sample.reference_ids)
    .map((option) => ({ ...option, used: referenceUse(option.value) }))
    .sort((a, b) => a.used - b.used || a.label.localeCompare(b.label))
    .map((option) => ({ ...option, label: `${option.label} · Mumbai sample (${option.used})`, image: { bucket: BUCKET, path: mumbaiPicture.get(option.value) } }))
  const earlierSampleOptions = (lists.referenceSamples ?? [])
    .filter((choice) => choice.id !== sample.id)
    .map((choice) => ({ value: choice.id, label: `${referenceSampleName(choice)} · Sample`, image: { bucket: BUCKET, path: choice.image_path } }))
  const referenceOptions = [...mumbaiOptions, ...earlierSampleOptions]
  const mumbaiIds = new Set(lists.references.map((reference) => reference.id))
  const setReferences = (ids) =>
    setForm((previous) => ({
      ...previous,
      reference_ids: ids.filter((id) => mumbaiIds.has(id)),
      reference_sample_ids: ids.filter((id) => !mumbaiIds.has(id)),
    }))
  const chosenReferences = sampleReferences(form, lists)
  // The picture of a chosen reference can be taken as the concept image, with no upload.
  const referencePictures = chosenReferences.filter((reference) => reference.image_path)
  const [copying, setCopying] = useState(null)
  const takeReferencePicture = async (reference) => {
    setCopying(reference.id)
    setError('')
    try {
      setConceptFile(await copyStoredImage(BUCKET, reference.image_path))
    } catch (failure) {
      setError(friendlyError(failure))
    }
    setCopying(null)
  }

  // Tags: the list from Masters, plus the ones typed here. A typed tag is
  // added to the list when the sample is saved.
  const NEW = 'new:'
  const tagOptions = [
    ...manyOptions(lists.tags, sample.tag_ids, (name) => `#${name}`),
    ...newTags.map((name) => ({ value: NEW + name, label: `#${name} (new)` })),
  ]
  const tagValue = [...form.tag_ids, ...newTags.map((name) => NEW + name)]
  const setTags = (values) => {
    set('tag_ids')(values.filter((value) => !value.startsWith(NEW)))
    setNewTags(values.filter((value) => value.startsWith(NEW)).map((value) => value.slice(NEW.length)))
  }
  const sameTag = (a, b) => a.toLowerCase() === b.toLowerCase()
  const addTagLabel = (text) => {
    const name = cleanTagName(text)
    if (!name || name.length > 40) return null
    const known = lists.tags.some((tag) => tag.is_active && sameTag(tag.name, name)) || newTags.some((tag) => sameTag(tag, name))
    return known ? null : `Add #${name}`
  }
  // one tag, or several when they were typed with commas
  const addTag = (text) => setNewTags((previous) => [...previous, ...[].concat(text).map(cleanTagName)])
  const productTypeOptions = listOptions(lists.productTypes, sample.product_type_id)
  const collectionOptions = listOptions(lists.collections, sample.collection_id)

  // ---------- Several samples in one go (new samples only) ----------
  // Everything typed for one sample, as one bundle. The open sample lives in the boxes of
  // this form; the others wait in `drafts` as folded bars and can be opened again until saved.
  const snapshot = () => ({ form, conceptFile, newTags, fabricLines, accessoryLines, remarks, draft, preApproved, designNo })
  const load = (one) => {
    setForm(one.form)
    setConceptFile(one.conceptFile)
    setNewTags(one.newTags)
    setFabricLines(one.fabricLines)
    setAccessoryLines(one.accessoryLines)
    setRemarks(one.remarks)
    setDraft(one.draft)
    setPreApproved(one.preApproved)
    setDesignNo(one.designNo)
  }
  // every sample being made, the open one with what is in the boxes right now
  const everyDraft = () => drafts.map((one, position) => (position === at ? { ...snapshot(), key: one.key } : one))
  // a fresh form: the series, date and designer of the one before are kept, as they mostly repeat
  const freshDraft = (from) => ({
    form: { ...initial, series_id: from.form.series_id, creation_date: from.form.creation_date, designer_id: from.form.designer_id },
    conceptFile: null,
    newTags: [],
    fabricLines: initialFabrics,
    accessoryLines: initialAccessories,
    remarks: [],
    draft: '',
    preApproved: false,
    designNo: '',
  })
  // nothing of its own typed yet (only what was carried over): left out when the others are saved
  const untouched = (one) =>
    one.form.component_ids.length === 0 &&
    !one.form.denim_type &&
    !one.form.product_type_id &&
    !one.form.collection_id &&
    !one.conceptFile &&
    !one.form.concept_image_path &&
    one.form.reference_ids.length + one.form.reference_sample_ids.length + one.form.tag_ids.length + one.newTags.length + one.remarks.length === 0 &&
    !one.draft.trim() &&
    !one.preApproved

  // What is wrong with one sample, in words; '' when it can be saved.
  const problemOf = (one) => {
    if (isNew && !one.form.series_id) return 'Choose a series.'
    // An old design may be saved without what it never had.
    const old = Boolean(sample.is_old)
    if (!old && !one.form.creation_date) return 'Creation date is required.'
    if (one.form.creation_date > todayLocal()) return 'Creation date cannot be in the future.'
    if (!old && !one.form.designer_id) return 'Choose a designer.'
    if (!old && one.form.component_ids.length === 0) return 'Choose at least one component.'
    if (!old && !one.form.denim_type) return 'Choose the denim type.'
    if (!old && !one.form.product_type_id) return 'Choose the product type.'
    if (!old && !one.form.collection_id) return 'Choose the collection.'
    if (!old && !one.conceptFile && !one.form.concept_image_path) return 'Add the concept image.'
    if (one.preApproved && !one.designNo.trim()) return 'Type the design number of this pre-approved sample.'
    const fabricProblem = fabricsLocked ? '' : checkFabricLines(one.fabricLines)
    if (fabricProblem) return fabricProblem
    return fabricsLocked ? '' : checkAccessoryLines(one.accessoryLines)
  }
  const nameOf = (list, id) => list.find((item) => item.id === id)?.name
  const barLabel = (one) =>
    untouched(one)
      ? ''
      : [nameOf(lists.series, one.form.series_id), nameOf(lists.productTypes, one.form.product_type_id), nameOf(lists.collections, one.form.collection_id), nameOf(lists.people, one.form.designer_id), one.preApproved && `Pre-approved ${one.designNo.trim()}`]
          .filter(Boolean)
          .join(' · ')
  // "+ Add another sample": the open one is folded into a bar (it must be complete first) and a fresh form opens
  const addAnother = () => {
    const open = snapshot()
    const problem = problemOf(open)
    if (problem) return setError(problem)
    setError('')
    setDrafts([...everyDraft(), { key: nextKey.current++ }])
    load(freshDraft(open))
    setAt(drafts.length)
  }
  const openAt = (position) => {
    const all = everyDraft()
    setError('')
    setDrafts(all)
    load(all[position])
    setAt(position)
  }
  const removeAt = (position) => {
    const all = everyDraft()
    const left = all.filter((_, index) => index !== position)
    const next = position < at ? at - 1 : Math.min(at, left.length - 1)
    setError('')
    setDrafts(left)
    if (position === at) load(left[next])
    setAt(next)
  }

  // Saves one sample; gives back what the database answered.
  const saveOne = async (one) => {
    const conceptPath = one.conceptFile ? await uploadFile(BUCKET, one.conceptFile, 'concept') : one.form.concept_image_path

    // A note that was typed but not added yet still counts.
    const all = one.draft.trim() ? [...one.remarks, { kind: 'text', body: one.draft.trim() }] : one.remarks
    const payload = []
    for (const remark of all) {
      if (remark.id) payload.push({ id: remark.id })
      else if (remark.kind === 'text') payload.push({ kind: 'text', body: remark.body })
      else payload.push({ kind: remark.kind, file_path: await uploadFile(BUCKET, remark.file, 'remarks') })
    }

    const { data: saved, error: failure } = await supabase.rpc(one.preApproved ? 'save_pre_approved_sample' : 'save_sample_with_materials', {
      ...(one.preApproved ? { p_design_no: one.designNo.trim() } : { p_id: sample.id ?? null }),
      p_series_id: one.form.series_id,
      p_creation_date: one.form.creation_date || null,
      p_designer_id: one.form.designer_id,
      p_concept_image_path: conceptPath,
      p_reference_ids: one.form.reference_ids,
      p_remarks: payload,
      p_component_ids: one.form.component_ids,
      p_denim_type: one.form.denim_type,
      p_product_type_id: one.form.product_type_id,
      p_collection_id: one.form.collection_id,
      p_tag_ids: one.form.tag_ids,
      p_new_tags: one.newTags,
      p_fabrics: fabricsLocked ? null : fabricPayload(one.fabricLines),
      p_accessories: fabricsLocked ? null : accessoryPayload(one.accessoryLines),
      p_reference_sample_ids: one.form.reference_sample_ids,
    })
    if (failure) throw failure
    return one.preApproved ? saved : { sample_no: saved, design_no: null }
  }

  const save = async (event) => {
    event.preventDefault()
    const all = everyDraft()
    // an untouched form left open is not a sample, when there are others
    const wanted = all.map((one, position) => ({ one, position })).filter((item) => all.length === 1 || !untouched(item.one))
    for (const item of wanted) {
      const problem = problemOf(item.one)
      if (problem) {
        if (item.position !== at) openAt(item.position)
        return setError(wanted.length > 1 ? `Sample ${item.position + 1}: ${problem}` : problem)
      }
    }
    const designNumbers = wanted.filter((item) => item.one.preApproved).map((item) => item.one.designNo.trim().toUpperCase())
    const twice = designNumbers.find((one, index) => designNumbers.indexOf(one) !== index)
    if (twice) return setError(`Design number ${twice} is typed on more than one sample.`)

    setBusy(true)
    setError('')
    const made = []
    try {
      // one after another, so the sample numbers follow the order of the bars
      for (const item of wanted) made.push(await saveOne(item.one))
      if (made.length === 1) await onSaved(made[0].sample_no, made[0].design_no)
      else await onSaved(made.map((one) => one.sample_no).join(', '), null, made.length)
    } catch (failure) {
      // the ones already created stay created: they leave the box, the one that failed is opened
      const left = wanted.slice(made.length).map((item) => item.one)
      if (made.length > 0) {
        setDrafts(left)
        load(left[0])
        setAt(0)
        onCreatedSome?.()
      } else if (wanted[0].position !== at) {
        openAt(wanted[0].position)
      }
      setError(
        made.length > 0
          ? `${made.length} created (${made.map((one) => one.sample_no).join(', ')}). The next one was not: ${friendlyError(failure)}`
          : friendlyError(failure),
      )
      setBusy(false)
    }
  }
  const beingMade = drafts.length > 1 ? everyDraft().filter((one) => !untouched(one)).length : 1
  // samples of the same series in the bars before this one take the numbers before it
  const sameSeriesBefore = drafts.length > 1 ? everyDraft().slice(0, at).filter((one) => one.form.series_id === form.series_id && !untouched(one)).length : 0

  return (
    <Modal
      title={isNew ? 'New sample' : `Edit sample ${sample.sample_no}`}
      onClose={onClose}
      dirty={dirty}
      width={720}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="submit" form="sample-form" className="btn btn--primary" disabled={busy}>
            {busy ? 'Saving…' : beingMade > 1 ? `Create ${beingMade} samples` : preApproved ? 'Create pre-approved sample' : isNew ? 'Create sample' : 'Save'}
          </button>
        </>
      )}
    >
      <form id="sample-form" key={drafts[at].key} className="form-grid" onSubmit={save}>
        <ManyBars items={everyDraft().map((one) => ({ key: one.key, label: barLabel(one) }))} at={at} noun="sample" onOpen={openAt} onRemove={removeAt} disabled={busy} />
        <h3 className="section-title form-wide">Sample details{drafts.length > 1 ? `: sample ${at + 1} of ${drafts.length}` : ''}</h3>
        {isNew && isAdmin && (
          <div className="form-wide pre-approved-box" data-pre-approved-box>
            <Tick
              id="sample-pre-approved"
              label="Pre-approved sample"
              checked={preApproved}
              onChange={tickPreApproved}
              hint="For a design that is already approved. It is saved as final approved in your name with its design number, and skips sending to processes, completing the pieces and the approvals. Fabrics, accessories, remarks, wishlist, CAD and PO work as for any approved sample. Only a person with authority All sees this."
            />
            {preApproved && (
              <Field
                label="Design number"
                htmlFor="sample-design-no"
                required
                hint={DESIGN_NUMBER_HINT}
                note={nextDesign === null ? 'Finding the next number…' : nextDesign ? `Next in line: ${nextDesign}` : 'No starting design number is set in Masters, under Numbering, so there is nothing to suggest.'}
              >
                <input id="sample-design-no" className="input" maxLength={40} value={designNo} onChange={(event) => setDesignNo(event.target.value)} autoComplete="off" />
              </Field>
            )}
          </div>
        )}
        {isNew ? (
          <Field
            label="Series"
            htmlFor="sample-prefix"
            required
            hint="The sample number is made from the prefix of the series."
            note={chosenSeries ? (sameSeriesBefore > 0 ? `Gets the number ${sameSeriesBefore} after ${nextSampleNo(chosenSeries)}, as ${sameSeriesBefore} before this one ${sameSeriesBefore === 1 ? 'is' : 'are'} of the same series.` : `Next number: ${nextSampleNo(chosenSeries)}`) : null}
          >
            <PickList
              id="sample-prefix"
              options={seriesOptions}
              value={form.series_id}
              onChange={set('series_id')}
              placeholder={seriesOptions.length ? 'Select…' : 'No active series in the Numbering master'}
            />
          </Field>
        ) : (
          <Field label="Sample no" htmlFor="sample-no" hint="Never changes.">
            <input id="sample-no" className="input" value={sample.sample_no} disabled readOnly />
          </Field>
        )}
        <Field label="Creation date" htmlFor="sample-date" required>
          <input
            id="sample-date"
            className="input"
            type="date"
            max={todayLocal()}
            value={form.creation_date}
            onChange={(event) => set('creation_date')(event.target.value)}
          />
        </Field>
        <Field
          label="Designer"
          htmlFor="sample-designer"
          required
          note={designerOptions.length ? null : 'Nobody qualifies yet. A designer is an active person in department Sample with the role Designer, or a person with authority All.'}
        >
          <PickList
            id="sample-designer"
            clearable={false}
            options={designerOptions}
            value={form.designer_id}
            onChange={set('designer_id')}
          />
        </Field>
        <Field
          label="References (optional)"
          htmlFor="sample-reference"
          hint="Type a sample number, a design number or the name of a Mumbai sample. Pick one or more, of either kind. Mumbai samples are added in Masters."
          note={referenceOptions.length ? null : 'Nothing to pick yet. Mumbai samples are added in Masters, under Mumbai samples.'}
        >
          <PickList
            id="sample-reference"
            multiple
            options={referenceOptions}
            value={[...form.reference_ids, ...form.reference_sample_ids]}
            onChange={setReferences}
          />
        </Field>

        <div className="form-wide">
          <Field
            label="Components"
            htmlFor="sample-components"
            required
            hint="Pick one or more."
            note={componentOptions.length ? null : 'No active component yet. Add them in Masters, under Components.'}
          >
            <PickList
              id="sample-components"
              multiple
              options={componentOptions}
              value={form.component_ids}
              onChange={setComponents}
            />
          </Field>
        </div>

        <div className="form-wide">
          <Field
            label="Tags (optional)"
            htmlFor="sample-tags"
            hint="Pick one or more. If a tag is not in the list, type it in the search box and add it."
          >
            <PickList
              id="sample-tags"
              multiple
              options={tagOptions}
              value={tagValue}
              onChange={setTags}
              onCreate={addTag}
              createLabel={addTagLabel}
            />
          </Field>
        </div>

        <h3 className="section-title section-title--next form-wide">Category details</h3>
        <Field label="PCS type" htmlFor="sample-pcs" hint="Worked out from the number of components.">
          <input
            id="sample-pcs"
            className="input"
            value={pcsType(form.component_ids) || 'Pick components first'}
            disabled
            readOnly
          />
        </Field>
        <Field label="Denim type" htmlFor="sample-denim" required>
          <PickList
            id="sample-denim"
            clearable={false}
            options={DENIM_OPTIONS}
            value={form.denim_type}
            onChange={set('denim_type')}
          />
        </Field>
        <Field label="Product type" htmlFor="sample-product-type" required>
          <PickList
            id="sample-product-type"
            clearable={false}
            options={productTypeOptions}
            value={form.product_type_id}
            onChange={set('product_type_id')}
          />
        </Field>
        <Field label="Collection" htmlFor="sample-collection" required>
          <PickList
            id="sample-collection"
            clearable={false}
            options={collectionOptions}
            value={form.collection_id}
            onChange={set('collection_id')}
          />
        </Field>

        <h3 className="section-title section-title--next form-wide">Pictures</h3>
        <div className="picture-box">
          <Field label="Concept image" required>
            <ImageUpload
              bucket={BUCKET}
              path={form.concept_image_path}
              file={conceptFile}
              alt="Concept image"
              size={96}
              onFileChange={setConceptFile}
              onRemove={() => {
                setConceptFile(null)
                set('concept_image_path')(null)
              }}
            />
            {referencePictures.length > 0 && (
              <div className="concept-from-reference" data-concept-from-reference>
                <span className="hint">Or use the picture of a chosen reference:</span>
                {referencePictures.map((reference) => (
                  <button key={reference.id} type="button" className="btn btn--small" disabled={copying !== null} onClick={() => takeReferencePicture(reference)}>
                    {copying === reference.id ? 'Taking…' : reference.name}
                  </button>
                ))}
              </div>
            )}
          </Field>
        </div>
        <div className="picture-box">
          <Field label="Reference pictures">
            {chosenReferences.length ? (
              <ReferenceList references={chosenReferences} size={96} stacked />
            ) : (
              <p className="hint reference-none">Pick a reference above to see its picture here.</p>
            )}
          </Field>
        </div>

        {!fabricsLocked && (
          <div className="form-wide">
            <h3 className="section-title section-title--next">
              Fabrics <InfoTip>optional, can also be added later from the Fabrics tab</InfoTip>
            </h3>
            <FabricLinesEditor
              lines={fabricLines}
              onChange={setFabricLines}
              lists={lists}
              componentOptions={chosenComponentOptions}
              saved={sample.fabrics}
              idPrefix="sample-fabric"
            />
          </div>
        )}

        {!fabricsLocked && (
          <div className="form-wide">
            <h3 className="section-title section-title--next">
              Accessories <InfoTip>optional, can also be added later from the Accessories tab</InfoTip>
            </h3>
            <AccessoryLinesEditor
              lines={accessoryLines}
              onChange={setAccessoryLines}
              lists={lists}
              saved={sample.accessories}
              idPrefix="sample-accessory"
            />
          </div>
        )}

        <div className="form-wide">
          <h3 className="section-title section-title--next">
            Remarks <InfoTip>optional, add as many as you need</InfoTip>
          </h3>
          <RemarksEditor bucket={BUCKET} items={remarks} onChange={setRemarks} draft={draft} onDraftChange={setDraft} />
        </div>

        {error && (
          <p className="alert alert--error form-wide" role="alert">
            {error}
          </p>
        )}
        {isNew && (
          <button type="button" className="btn btn--add" data-add-another disabled={busy} onClick={addAnother} title="Folds this sample into a bar on top and opens a fresh form. All are created together with the Create button.">
            Add another sample
          </button>
        )}
      </form>
    </Modal>
  )
}
