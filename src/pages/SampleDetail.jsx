import { isWashName } from '../lib/wash.js'
import CameraButton from '../components/CameraButton.jsx'
import InfoTip from '../components/InfoTip.jsx'
import { useMemo, useRef, useState } from 'react'
import ClickableImage from '../components/ClickableImage.jsx'
import DataTable from '../components/DataTable.jsx'
import Fold from '../components/Fold.jsx'
import { ProcessRemarkCard, ProcessRemarkDialog } from './ProcessRemarkParts.jsx'
import ImageEditor from '../components/ImageEditor.jsx'
import ImageUpload from '../components/ImageUpload.jsx'
import Modal, { ConfirmDialog } from '../components/Modal.jsx'
import PickList from '../components/PickList.jsx'
import { RemarksView } from '../components/Remarks.jsx'
import { cadMasterOptions, checkWishlistLines, wishlistPayload } from '../lib/wishlist.js'
import { AccessoryDialog, AccessoryTable } from './SampleAccessories.jsx'
import { WishlistLinesEditor } from './WishlistParts.jsx'
import { FabricDialog, FabricTable } from './SampleFabrics.jsx'
import { Field } from '../components/Field.jsx'
import { useAuth } from '../lib/auth.jsx'
import { nameMap } from '../lib/data.js'
import { formatDate, formatDateTime, friendlyError, todayLocal } from '../lib/format.js'
import { checkImageFile, uploadFile } from '../lib/images.js'
import {
  APPROVAL_STAGES,
  BUCKET,
  DECISION_LABEL,
  decisionLabel,
  isApproved,
  PIECES,
  PIECE_LABEL,
  PIECE_STATUS_LABEL,
  STAGES,
  callSampleAction as call,
  canWorkOn,
  daysOut,
  isClosed,
  latestImage,
  ACCESSORY_STATUS_BADGE,
  ACCESSORY_STATUS_LABEL,
  FABRIC_STATUS_BADGE,
  FABRIC_STATUS_LABEL,
  accessoryStatus,
  fabricStatus,
  pieceStatus,
  sampleReferences,
  sampleTags,
  stageImagePath,
} from '../lib/sampleData.js'
import { notify } from '../lib/notice.js'

const DENIM_LABEL = { denim: 'Denim', non_denim: 'Non denim' }

// One sample in a popup. Used by the screens that are not the sample list.
//   onChanged - reloads the data after something was saved
//   onEdit    - optional; opens the edit form (authority All)
export default function SampleDetail({ sample, data, onChanged, onEdit, onClose }) {
  const { isAdmin } = useAuth()
  return (
    <Modal
      title={`Sample ${sample.sample_no}`}
      onClose={onClose}
      width={1040}
      footer={() => (
        <>
          {onEdit && isAdmin && (
            <button type="button" className="btn" onClick={onEdit}>
              Edit details
            </button>
          )}
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Close
          </button>
        </>
      )}
    >
      <SampleBody sample={sample} data={data} onChanged={onChanged} />
    </Modal>
  )
}

const REMARK_WORDS = { text: ['text', 'text'], voice: ['voice note', 'voice notes'], image: ['picture', 'pictures'] }

// Everything about one sample after it is created, as sections that open and
// close: details, stage images, fabrics, accessories, the two pieces and their
// process log, approval and remarks. Every section starts closed; its bar
// shows the important things. Shown in the popup and inside the sample list.
export function SampleBody({ sample, data, onChanged }) {
  const { profile, isAdmin } = useAuth()
  const [dialog, setDialog] = useState(null)
  const [error, setError] = useState('')
  const [openFolds, setOpenFolds] = useState(() => new Set())
  const fold = (id) => ({
    id,
    open: openFolds.has(id),
    onToggle: () =>
      setOpenFolds((previous) => {
        const next = new Set(previous)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      }),
  })

  const closed = isClosed(sample)
  const mayWork = canWorkOn(sample, data, profile)
  // On a closed sample everything stops; a piece already at a vendor can still be received back.
  const canWork = mayWork && !closed
  const canReceive = mayWork
  // pieces are marked completed by the people who work on the sample: its designer too
  const canComplete = mayWork && !closed
  const canApprove = data.access.management && !closed

  const names = useMemo(
    () => ({
      person: nameMap(data.people),
      process: nameMap(data.processes),
      vendor: nameMap(data.vendors),
      component: nameMap(data.components),
      productType: nameMap(data.productTypes),
      collection: nameMap(data.collections),
      fabric: nameMap(data.fabrics),
      fabricVendor: new Map(data.fabricVendors.map((vendor) => [vendor.id, vendor.code])),
      accessory: nameMap(data.accessories),
      accessoryVendor: new Map(data.accessoryVendors.map((vendor) => [vendor.id, vendor.code])),
    }),
    [data],
  )

  const saved = async () => {
    setDialog(null)
    setError('')
    await onChanged()
  }

  const runConfirmed = async (name, args, message) => {
    setDialog(null)
    try {
      await call(name, args)
      setError('')
      notify(message)
      await onChanged()
    } catch (failure) {
      setError(friendlyError(failure))
    }
  }

  const entryColumns = useMemo(
    () => [
      { key: 'piece', header: 'PIECE', value: (entry) => PIECE_LABEL[entry.piece] },
      { key: 'process', header: 'PROCESS', value: (entry) => names.process.get(entry.process_id) ?? '' },
      { key: 'vendor', header: 'VENDOR', value: (entry) => names.vendor.get(entry.vendor_id) ?? '' },
      {
        key: 'sent_date',
        header: 'SENT DATE',
        value: (entry) => formatDate(entry.sent_date),
        sortValue: (entry) => entry.sent_date,
      },
      {
        key: 'received_date',
        header: 'RECD DATE',
        value: (entry) => formatDate(entry.received_date),
        sortValue: (entry) => entry.received_date ?? '',
      },
      {
        key: 'status',
        header: 'STATUS',
        value: (entry) => (entry.received_date ? 'Received' : 'At vendor'),
        render: (entry) => (
          <span className={`badge badge--${entry.received_date ? 'completed' : 'at_vendor'}`}>
            {entry.received_date ? 'Received' : 'At vendor'}
          </span>
        ),
      },
      { key: 'days', header: 'DAYS', value: (entry) => daysOut(entry) },
      { key: 'wash', header: 'WASH TYPE', value: (entry) => entry.washText ?? '' },
      { key: 'remarks', header: 'REMARKS', value: (entry) => entry.remarks ?? '' },
      { key: 'sent_by', header: 'SENT BY', value: (entry) => names.person.get(entry.created_by) ?? '' },
      {
        key: 'actions',
        header: '',
        align: 'right',
        render: (entry) => (
          <span className="row-actions">
            {canReceive && !entry.received_date && (
              <button type="button" className="btn btn--small btn--primary" onClick={() => setDialog({ type: 'receive', entry })}>
                Receive
              </button>
            )}
            {isAdmin && (
              <button type="button" className="btn btn--small" onClick={() => setDialog({ type: 'correct', entry })}>
                Correct
              </button>
            )}
          </span>
        ),
      },
    ],
    [names, canReceive, isAdmin],
  )

  const componentNames = sample.component_ids
    .map((id) => names.component.get(id))
    .filter(Boolean)
    .sort()
  const references = sampleReferences(sample, data)
  const tags = sampleTags(sample, data)
  const openPieces = PIECES.filter((piece) => pieceStatus(sample, piece.value) !== 'completed')

  const atVendor = sample.entries.filter((entry) => !entry.received_date).length
  const remarkCounts = ['text', 'voice', 'image']
    .map((kind) => [kind, sample.remarks.filter((remark) => remark.kind === kind).length])
    .filter(([, count]) => count > 0)
    .map(([kind, count]) => `${count} ${REMARK_WORDS[kind][count === 1 ? 0 : 1]}`)
  const count = (number, one, many) => `${number} ${number === 1 ? one : many}`

  return (
    <div className="sample-body" data-sample-body={sample.sample_no}>
      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}

      {closed && (
        <p className="alert alert--closed" role="status">
          <strong>This sample is closed.</strong> Its initial approval is No, so nothing more can be done on it.
          {sample.entries.some((entry) => !entry.received_date) && ' A piece that is still at a vendor can be received back.'}
        </p>
      )}

      <Fold
        {...fold('details')}
        title="Details"
        summary={[names.person.get(sample.designer_id), names.productType.get(sample.product_type_id), names.collection.get(sample.collection_id), componentNames.join(', ')]
          .filter(Boolean)
          .join(' · ')}
      >
      <dl className="details details--three">
        <Detail label="Sample no">{sample.sample_no}</Detail>
        <Detail label="Design no">{sample.design_no}</Detail>
        <Detail label="Wishlist">
          {sample.wishlist.length > 0 && (
            <span className="tag-list">
              {sample.wishlist.map((entry) => (
                <span key={entry.id} className="tag-chip">
                  {entry.wishlist_no}
                </span>
              ))}
            </span>
          )}
        </Detail>
        <Detail label="Creation date">{formatDate(sample.creation_date)}</Detail>
        <Detail label="Designer">{names.person.get(sample.designer_id)}</Detail>
        <Detail label="Components">{componentNames.join(', ')}</Detail>
        <Detail label="PCS type">{componentNames.length ? `${componentNames.length} PCS` : ''}</Detail>
        <Detail label="Denim type">{DENIM_LABEL[sample.denim_type]}</Detail>
        <Detail label="Product type">{names.productType.get(sample.product_type_id)}</Detail>
        <Detail label="Collection">{names.collection.get(sample.collection_id)}</Detail>
        <Detail label="Entered by">
          {names.person.get(sample.created_by)}, {formatDateTime(sample.created_at)}
        </Detail>
        <Detail label="Tags">
          {tags.length > 0 && (
            <span className="tag-list">
              {tags.map((tag) => (
                <span key={tag} className="tag-chip">
                  {tag}
                </span>
              ))}
            </span>
          )}
        </Detail>
        <Detail label="References">
          {references.length > 0 && (
            <span className="reference-list">
              {references.map((reference) => (
                <span key={reference.id} className="reference-item">
                  {reference.image_path && (
                    <ClickableImage
                      bucket={BUCKET}
                      path={reference.image_path}
                      alt={`Reference ${reference.name}`}
                      size={56}
                    />
                  )}
                  <span className="reference-name">{reference.name}</span>
                </span>
              ))}
            </span>
          )}
        </Detail>
      </dl>
      </Fold>

      <Fold
        {...fold('images')}
        title="Stage images"
        summary={STAGES.map((stage) => (
          <span key={stage.key} className={`badge badge--${stageImagePath(sample, stage.key) ? 'completed' : 'pending'}`}>
            {stage.label}
            {stageImagePath(sample, stage.key) ? '' : ': none'}
          </span>
        ))}
      >
      <InfoTip>The highest one available is shown as the sample&rsquo;s picture.</InfoTip>
      <div className="stage-grid">
        {STAGES.map((stage) => (
          <StageTile
            key={stage.key}
            sample={sample}
            stage={stage}
            canWork={canWork}
            people={names.person}
            onSaved={saved}
            onError={setError}
          />
        ))}
      </div>
      </Fold>

      <Fold
        {...fold('fabrics')}
        title="Fabrics"
        summary={
          <>
            <span className={`badge badge--${FABRIC_STATUS_BADGE[fabricStatus(sample)]}`}>
              {FABRIC_STATUS_LABEL[fabricStatus(sample)]}
            </span>
            {sample.fabrics.length > 0 && count(sample.fabrics.length, 'fabric', 'fabrics')}
          </>
        }
        action={
          canWork && (
            <button type="button" className="btn btn--small" onClick={() => setDialog({ type: 'fabrics' })}>
              {sample.fabrics.length ? 'Change fabrics' : 'Add fabrics'}
            </button>
          )
        }
      >
      <FabricTable sample={sample} lookups={names} />
      </Fold>

      <Fold
        {...fold('accessories')}
        title="Accessories"
        summary={
          <>
            <span className={`badge badge--${ACCESSORY_STATUS_BADGE[accessoryStatus(sample)]}`}>
              {ACCESSORY_STATUS_LABEL[accessoryStatus(sample)]}
            </span>
            {sample.accessories.length > 0 && count(sample.accessories.length, 'accessory', 'accessories')}
          </>
        }
        action={
          canWork && (
            <button type="button" className="btn btn--small" onClick={() => setDialog({ type: 'accessories' })}>
              {sample.accessories.length ? 'Change accessories' : 'Add accessories'}
            </button>
          )
        }
      >
      <AccessoryTable sample={sample} lookups={names} />
      </Fold>

      <Fold
        {...fold('pieces')}
        title="Pieces and process log"
        summary={
          <>
            {PIECES.map((piece) => (
              <span key={piece.value} className={`badge badge--${pieceStatus(sample, piece.value)}`}>
                {piece.label}: {PIECE_STATUS_LABEL[pieceStatus(sample, piece.value)]}
              </span>
            ))}
            {sample.entries.length > 0 && count(sample.entries.length, 'process', 'processes')}
            {atVendor > 0 && `, ${atVendor} at vendor`}
          </>
        }
      >
      <div className="piece-grid">
        {PIECES.map((piece) => {
          const status = pieceStatus(sample, piece.value)
          const completion = sample.completions[piece.value]
          // The pieces are completed in order: the 2nd only after the 1st, and reopened the other way round.
          const firstNotDone = piece.value === 2 && status !== 'completed' && !sample.completions[1]
          const secondDone = piece.value === 1 && Boolean(sample.completions[2])
          return (
            <div key={piece.value} className="piece-card" data-piece={piece.value}>
              <div className="piece-head">
                <strong>{piece.label} piece</strong>
                <span className={`badge badge--${status}`}>{PIECE_STATUS_LABEL[status]}</span>
              </div>
              {completion && (
                <p className="hint">
                  Completed by {names.person.get(completion.completed_by)}, {formatDateTime(completion.completed_at)}
                </p>
              )}
              <div className="piece-actions">
                {canWork && status !== 'completed' && (
                  <button type="button" className="btn btn--small" onClick={() => setDialog({ type: 'send', piece: piece.value })}>
                    Send to process
                  </button>
                )}
                {canComplete && status !== 'completed' && (
                  <button
                    type="button"
                    className="btn btn--small btn--primary"
                    disabled={status === 'at_vendor' || firstNotDone}
                    title={status === 'at_vendor' ? 'Receive it back from the vendor first' : firstNotDone ? 'Complete the 1st sample first' : undefined}
                    onClick={() => setDialog({ type: 'complete', piece: piece.value })}
                  >
                    Mark completed
                  </button>
                )}
                {isAdmin && status === 'completed' && (
                  <button
                    type="button"
                    className="btn btn--small"
                    disabled={secondDone}
                    title={secondDone ? 'Reopen the 2nd sample first' : undefined}
                    onClick={() => setDialog({ type: 'reopen', piece: piece.value })}
                  >
                    Reopen
                  </button>
                )}
              </div>
              {canComplete && status === 'at_vendor' && (
                <p className="hint">It cannot be marked completed while it is at a vendor.</p>
              )}
              {canComplete && status !== 'at_vendor' && firstNotDone && (
                <p className="hint" data-first-needed>
                  The 2nd sample can be marked completed only after the 1st sample is completed.
                </p>
              )}
            </div>
          )
        })}
      </div>
      <DataTable
        tableId="sample-process-entries"
        title={`${sample.sample_no} process log`}
        columns={entryColumns}
        rows={sample.entries}
        emptyText="Nothing has been sent to a process yet."
      />
      </Fold>

      <Fold
        {...fold('approval')}
        title="Approval"
        summary={
          <>
            {Object.entries(APPROVAL_STAGES).map(([stage, info]) => {
              const approval = sample.approvals[stage]
              return (
                <span key={stage} className={`badge badge--${approval ? approval.decision : 'pending'}`}>
                  {info.label.replace(' approval', '')}: {approval ? decisionLabel(approval) : 'Not given'}
                </span>
              )
            })}
            {sample.sent_to_cad_at && !isApproved(sample) && <span className="badge badge--completed">Sent to CAD</span>}
            {sample.approvals.changesRequested > 0 && `Changes requested: ${sample.approvals.changesRequested}`}
          </>
        }
      >
      <div className="piece-grid">
        {Object.entries(APPROVAL_STAGES).map(([stage, info]) => {
          const approval = sample.approvals[stage]
          const rounds = stage === 'initial' ? sample.approvals.rounds : []
          const hasFinal = Boolean(sample.approvals.final)
          const blockedByFinal = stage === 'initial' && hasFinal
          // Initial approval can be given again while the latest one is Maybe.
          const canGive =
            canApprove && !hasFinal && (stage === 'final' ? true : !approval || approval.decision === 'maybe')
          return (
            <div key={stage} className="piece-card" data-approval={stage}>
              <div className="piece-head">
                <strong>{info.label}</strong>
                {approval ? (
                  <span className={`badge badge--${approval.decision}`}>{decisionLabel(approval)}</span>
                ) : (
                  <span className="badge badge--pending">Not given</span>
                )}
              </div>
              {approval && (
                <>
                  {approval.remarks && <p className="approval-remarks">{approval.remarks}</p>}
                  <p className="hint">
                    By {names.person.get(approval.decided_by)}, {formatDateTime(approval.decided_at)}
                  </p>
                </>
              )}
              {stage === 'initial' && rounds.length > 0 && (
                <p className="approval-count">
                  Changes requested: <strong>{sample.approvals.changesRequested}</strong>
                  {' · '}
                  {rounds.length} {rounds.length === 1 ? 'round' : 'rounds'}
                </p>
              )}
              {rounds.length > 1 && (
                <ol className="approval-rounds">
                  {rounds.map((round) => (
                    <li key={round.id}>
                      <span className={`badge badge--${round.decision}`}>{decisionLabel(round)}</span>
                      <span className="approval-round-text">
                        {round.remarks && <span className="approval-remarks">{round.remarks}</span>}
                        <span className="hint">
                          {names.person.get(round.decided_by)}, {formatDateTime(round.decided_at)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              {!approval && blockedByFinal && (
                <p className="hint">The final approval was given directly, so no initial approval is needed.</p>
              )}
              {stage === 'final' && !approval && closed && (
                <p className="hint">Not needed: the sample was closed at the initial approval.</p>
              )}
              <div className="piece-actions">
                {canGive && (
                  <button type="button" className="btn btn--small btn--primary" onClick={() => setDialog({ type: 'approval', stage })}>
                    Give {info.label.toLowerCase()}
                    {approval ? ' again' : ''}
                  </button>
                )}
                {approval && isAdmin && (
                  <button type="button" className="btn btn--small" onClick={() => setDialog({ type: 'approval', stage, correct: true })}>
                    Change
                  </button>
                )}
                {stage === 'final' && approval && (data.access.management || isAdmin) && !sample.is_old && !sample.is_pre_approved && (
                  <button type="button" className="btn btn--small" data-take-back onClick={() => setDialog({ type: 'take-back' })}>
                    Change to initial
                  </button>
                )}
              </div>
            </div>
          )
        })}
        {/* Send to CAD: its own step, for a sample that needs its drawing before the final approval. */}
        <div className="piece-card" data-approval="cad">
          <div className="piece-head">
            <strong>Send to CAD</strong>
            {isApproved(sample) ? (
              <span className="badge badge--completed">With CAD</span>
            ) : sample.sent_to_cad_at ? (
              <span className="badge badge--completed">Sent to CAD</span>
            ) : (
              <span className="badge badge--pending">Not sent</span>
            )}
          </div>
          {isApproved(sample) ? (
            <p className="hint">The final approval is Yes, so the sample is with CAD already.</p>
          ) : sample.sent_to_cad_at ? (
            <p className="hint">
              By {names.person.get(sample.sent_to_cad_by)}, {formatDateTime(sample.sent_to_cad_at)}. CAD can make the drawing before the final approval.
            </p>
          ) : (
            <InfoTip>For a sample that is not final approved yet but needs its CAD drawing. It then shows in Pending drawing.</InfoTip>
          )}
          <div className="piece-actions">
            {!closed && !isApproved(sample) && !sample.sent_to_cad_at && (canApprove || isAdmin) && (
              <button type="button" className="btn btn--small btn--primary" onClick={() => setDialog({ type: 'to-cad' })}>
                Send to CAD
              </button>
            )}
            {!isApproved(sample) && sample.sent_to_cad_at && isAdmin && (
              <button type="button" className="btn btn--small" onClick={() => setDialog({ type: 'from-cad' })}>
                Take back
              </button>
            )}
          </div>
        </div>
      </div>
      </Fold>

      <Fold {...fold('remarks')} title="Remarks" summary={remarkCounts.length ? remarkCounts.join(', ') : 'None'}>
      <RemarksView bucket={BUCKET} remarks={sample.remarks} people={names.person} />
      </Fold>

      <Fold
        {...fold('process-remarks')}
        title="Process remarks"
        summary={sample.processRemarks.length ? `${sample.processRemarks.length} for production` : 'None'}
        action={
          mayWork && (
            <button type="button" className="btn btn--small btn--primary" onClick={() => setDialog({ type: 'process-remark' })}>
              Add process remark
            </button>
          )
        }
      >
        {sample.processRemarks.length === 0 && <p className="hint">No process remark. These tell production what to follow, by department and process.</p>}
        {sample.processRemarks.map((remark) => (
          <ProcessRemarkCard
            key={remark.id}
            remark={remark}
            data={data}
            canEdit={mayWork}
            onEdit={(item) => setDialog({ type: 'process-remark', remark: item })}
            onDelete={(item) => setDialog({ type: 'process-remark-delete', remark: item })}
          />
        ))}
      </Fold>

      {dialog?.type === 'send' && (
        <EntryDialog mode="send" sample={sample} data={data} piece={dialog.piece} pieces={openPieces} onClose={() => setDialog(null)} onSaved={saved} />
      )}
      {dialog?.type === 'receive' && (
        <EntryDialog mode="receive" sample={sample} data={data} entry={dialog.entry} onClose={() => setDialog(null)} onSaved={saved} />
      )}
      {dialog?.type === 'correct' && (
        <EntryDialog mode="correct" sample={sample} data={data} entry={dialog.entry} pieces={PIECES} onClose={() => setDialog(null)} onSaved={saved} />
      )}
      {dialog?.type === 'accessories' && (
        <AccessoryDialog sample={sample} data={data} onClose={() => setDialog(null)} onSaved={saved} />
      )}
      {dialog?.type === 'fabrics' && (
        <FabricDialog sample={sample} data={data} onClose={() => setDialog(null)} onSaved={saved} />
      )}
      {dialog?.type === 'approval' && (
        <ApprovalDialog sample={sample} stage={dialog.stage} correct={Boolean(dialog.correct)} sizeRatios={data.sizeRatios} cadMasters={cadMasterOptions(data)} onClose={() => setDialog(null)} onSaved={saved} />
      )}
      {dialog?.type === 'take-back' && <TakeBackDialog sample={sample} onClose={() => setDialog(null)} onSaved={saved} />}
      {dialog?.type === 'complete' && <CompletePieceDialog sample={sample} piece={dialog.piece} onClose={() => setDialog(null)} onSaved={saved} />}
      {dialog?.type === 'process-remark' && (
        <ProcessRemarkDialog remark={dialog.remark ?? null} sample={sample} data={data} onClose={() => setDialog(null)} onSaved={saved} />
      )}
      {dialog?.type === 'process-remark-delete' && (
        <ConfirmDialog
          title={`Delete this process remark of ${sample.sample_no}?`}
          message="Its notes, voice notes and pictures are removed. This cannot be undone."
          confirmLabel="Delete"
          cancelLabel="Cancel"
          onCancel={() => setDialog(null)}
          onConfirm={() => runConfirmed('delete_process_remark', { p_id: dialog.remark.id }, `Process remark of ${sample.sample_no} deleted.`)}
        />
      )}
      {dialog?.type === 'to-cad' && (
        <ConfirmDialog
          title={`Send ${sample.sample_no} to CAD?`}
          message="The CAD team can then make its drawing and primary accessory list, before the final approval."
          confirmLabel="Send to CAD"
          cancelLabel="Cancel"
          onCancel={() => setDialog(null)}
          onConfirm={() => runConfirmed('send_sample_to_cad', { p_sample_id: sample.id, p_undo: false }, `${sample.sample_no} sent to CAD.`)}
        />
      )}
      {dialog?.type === 'from-cad' && (
        <ConfirmDialog
          title={`Take ${sample.sample_no} back from CAD?`}
          message="It leaves Pending drawing until it is sent again or gets its final approval."
          confirmLabel="Take back"
          cancelLabel="Cancel"
          onCancel={() => setDialog(null)}
          onConfirm={() => runConfirmed('send_sample_to_cad', { p_sample_id: sample.id, p_undo: true }, `${sample.sample_no} taken back from CAD.`)}
        />
      )}
      {dialog?.type === 'reopen' && (
        <ConfirmDialog
          title={`Reopen the ${PIECE_LABEL[dialog.piece]} piece?`}
          message="It will go back to Pending and can be sent to processes again."
          confirmLabel="Reopen"
          cancelLabel="Cancel"
          onCancel={() => setDialog(null)}
          onConfirm={() => runConfirmed('reopen_sample_piece', { p_sample_id: sample.id, p_piece: dialog.piece }, `${PIECE_LABEL[dialog.piece] ?? 'Piece'} of ${sample.sample_no} opened again.`)}
        />
      )}
    </div>
  )
}

function Detail({ label, children }) {
  const empty = children === null || children === undefined || children === '' || children === false
  return (
    <div>
      <dt>{label}</dt>
      <dd>{empty ? <span className="hint">Not set</span> : children}</dd>
    </div>
  )
}

// One of the four stage images, with its upload button.
function StageTile({ sample, stage, canWork, people, onSaved, onError }) {
  const path = stageImagePath(sample, stage.key)
  const record = sample.stageImages[stage.key]
  const isMain = latestImage(sample)?.key === stage.key
  // the concept picture is replaced by authority All only; the other pictures by the people who work on the sample
  const { isAdmin } = useAuth()
  const canUpload = stage.key === 'concept' ? isAdmin : canWork

  return (
    <div className={`stage-tile ${isMain ? 'stage-tile--main' : ''}`} data-stage={stage.key}>
      <div className="stage-name">
        <strong>{stage.label}</strong>
        {isMain && <span className="badge badge--on">Main picture</span>}
      </div>
      <ClickableImage bucket={BUCKET} path={path} alt={`${sample.sample_no} ${stage.label.toLowerCase()} image`} size={132} />
      {record && (
        <p className="hint">
          {people.get(record.created_by)}, {formatDateTime(record.created_at)}
        </p>
      )}
      {!path && !canUpload && <p className="hint">Not added yet</p>}
      {canUpload && <StageImageButton sample={sample} stage={stage} onSaved={onSaved} onError={onError} />}
    </div>
  )
}

// The button that adds or replaces one stage image: choose a picture, edit it,
// upload it and save it against the sample. Used in the opened sample and in the Images tab.
export function StageImageButton({ sample, stage, onSaved, onError, label }) {
  const fileRef = useRef(null)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const path = stageImagePath(sample, stage.key)

  const choose = (event) => {
    const chosen = event.target.files?.[0]
    event.target.value = ''
    if (!chosen) return
    const problem = checkImageFile(chosen)
    if (problem) onError(problem)
    else setEditing(chosen)
  }

  const upload = async (file) => {
    setEditing(null)
    setBusy(true)
    try {
      if (stage.key === 'concept') {
        const filePath = await uploadFile(BUCKET, file, 'concept')
        await call('set_sample_concept_image', { p_sample_id: sample.id, p_file_path: filePath })
      } else {
        const filePath = await uploadFile(BUCKET, file, 'stage')
        await call('set_sample_stage_image', { p_sample_id: sample.id, p_stage: stage.key, p_file_path: filePath })
      }
      notify(`${stage.label} picture of ${sample.sample_no} ${path ? 'replaced' : 'added'}.`)
      await onSaved()
    } catch (failure) {
      onError(friendlyError(failure))
    }
    setBusy(false)
  }

  return (
    <>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={choose} />
      <button type="button" className="btn btn--small" disabled={busy} onClick={() => fileRef.current?.click()}>
        {busy ? 'Uploading…' : (label ?? (path ? 'Replace picture' : 'Add picture'))}
      </button>
      <CameraButton onChange={choose} disabled={busy} className="btn btn--small" />
      {editing && <ImageEditor file={editing} onCancel={() => setEditing(null)} onDone={upload} />}
    </>
  )
}

// Send a piece to a process, receive it back, or (authority All) correct an entry.
export function EntryDialog({ mode, sample, data, entry, piece, pieces, onClose, onSaved }) {
  const today = todayLocal()
  const names = useMemo(() => ({ process: nameMap(data.processes), vendor: nameMap(data.vendors) }), [data])
  const initial = useMemo(
    () => ({
      piece: entry?.piece ?? piece ?? pieces?.[0]?.value ?? null,
      // on sending: the pieces ticked, one or both
      pieces: [piece ?? pieces?.[0]?.value].filter(Boolean),
      process_id: entry?.process_id ?? null,
      vendor_id: entry?.vendor_id ?? null,
      sent_date: entry?.sent_date ?? today,
      received_date: mode === 'receive' ? today : (entry?.received_date ?? ''),
      // the first wash types: one or more, in the order ticked
      wash_type_ids: entry?.wash_type_ids?.length ? entry.wash_type_ids : entry?.wash_type_id ? [entry.wash_type_id] : [],
      wash_type_2_id: entry?.wash_type_2_id ?? null,
      remarks: entry?.remarks ?? '',
    }),
    [entry, piece, pieces, mode, today],
  )
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (key) => (value) => setForm((previous) => ({ ...previous, [key]: value }))
  const dirty = JSON.stringify(form) !== JSON.stringify(initial)
  // a wash is a process with "wash" in its name: it needs to know which wash
  const isWash = isWashName(names.process.get(form.process_id))
  // wash types added from this form, until the screen is loaded again
  const [addedWash, setAddedWash] = useState([])
  const washTypes = useMemo(() => [...(data.washTypes ?? []), ...addedWash], [data, addedWash])
  // A wash type typed new is added to the master at once. In the tick list of the first wash
  // types, names typed with commas come as a list and each is added and ticked.
  const addWash = (key) => async (typed) => {
    setError('')
    try {
      for (const text of [].concat(typed)) {
        const id = await call('add_wash_type', { p_name: text, p_sample_id: sample.id })
        const name = text.trim().replace(/\s+/g, ' ').toUpperCase()
        setAddedWash((previous) => (previous.some((item) => item.id === id) || (data.washTypes ?? []).some((item) => item.id === id) ? previous : [...previous, { id, name, is_active: true }]))
        setForm((previous) => (key === 'wash_type_ids' ? { ...previous, wash_type_ids: previous.wash_type_ids.includes(id) ? previous.wash_type_ids : [...previous.wash_type_ids, id] } : { ...previous, [key]: id }))
      }
    } catch (failure) {
      setError(friendlyError(failure))
    }
  }

  const options = (items, current) =>
    items
      .filter((item) => item.is_active || [].concat(current ?? []).includes(item.id))
      .map((item) => ({ value: item.id, label: item.is_active ? item.name : `${item.name} (inactive)` }))
      .sort((a, b) => a.label.localeCompare(b.label))

  // Vendors are tied to processes in the Vendors master: once a process is chosen, only its
  // vendors are offered. A vendor with no process ticked there is offered for every process.
  const vendorDoes = (vendorId, processId) => {
    const vendor = data.vendors.find((item) => item.id === vendorId)
    return !vendor || !processId || !(vendor.process_ids ?? []).length || vendor.process_ids.includes(processId)
  }
  const PLACE = { inhouse: 'In-house', outhouse: 'Out-house' }
  const vendorOptions = data.vendors
    .filter((item) => (item.is_active && vendorDoes(item.id, form.process_id)) || item.id === entry?.vendor_id)
    .map((item) => ({ value: item.id, label: [item.is_active ? item.name : `${item.name} (inactive)`, PLACE[item.place]].filter(Boolean).join(' · ') }))
    .sort((a, b) => a.label.localeCompare(b.label))

  const save = async (event) => {
    event.preventDefault()
    if (mode !== 'receive') {
      if (mode === 'send' ? form.pieces.length === 0 : !form.piece) return setError(mode === 'send' ? 'Choose the piece: 1st sample, 2nd sample, or both.' : 'Choose the piece.')
      if (!form.process_id) return setError('Choose the process.')
      if (!form.vendor_id) return setError('Choose the vendor.')
      if (!form.sent_date) return setError('Sent date is required.')
      if (form.sent_date > today) return setError('Sent date cannot be in the future.')
      if (isWash && form.wash_type_ids.length === 0) return setError('Choose the wash type.')
      if (isWash && form.wash_type_2_id && form.wash_type_ids.includes(form.wash_type_2_id)) return setError('The second wash type must be different from the first ones.')
      if (form.remarks.trim().length > 500) return setError('Remarks can be up to 500 letters.')
    }
    const extra = {
      p_wash_type_id: isWash ? (form.wash_type_ids[0] ?? null) : null,
      p_wash_type_ids: isWash ? form.wash_type_ids : null,
      p_wash_type_2_id: isWash ? form.wash_type_2_id : null,
      p_remarks: form.remarks.trim() || null,
    }
    if (mode === 'receive' && !form.received_date) return setError('Received date is required.')
    if (form.received_date) {
      if (form.received_date < form.sent_date) return setError('Received date cannot be before the sent date.')
      if (form.received_date > today) return setError('Received date cannot be in the future.')
    }

    setBusy(true)
    setError('')
    try {
      if (mode === 'send') {
        // one entry for each piece ticked, saved together or not at all
        await call('send_sample_pieces_to_process', {
          p_sample_id: sample.id,
          p_pieces: [...form.pieces].sort(),
          p_process_id: form.process_id,
          p_vendor_id: form.vendor_id,
          p_sent_date: form.sent_date,
          p_wash_type_ids: extra.p_wash_type_ids,
          p_wash_type_2_id: extra.p_wash_type_2_id,
          p_remarks: extra.p_remarks,
        })
      } else if (mode === 'receive') {
        await call('receive_sample_process', { p_entry_id: entry.id, p_received_date: form.received_date })
      } else {
        await call('correct_sample_entry', {
          p_entry_id: entry.id,
          p_piece: form.piece,
          p_process_id: form.process_id,
          p_vendor_id: form.vendor_id,
          p_sent_date: form.sent_date,
          p_received_date: form.received_date || null,
          ...extra,
        })
      }
      const processName = names.process.get(mode === 'receive' ? entry.process_id : form.process_id) ?? 'process'
      notify(mode === 'send' ? `${sample.sample_no}${form.pieces.length > 1 ? ', both pieces,' : ''} sent to ${processName}.` : mode === 'receive' ? `${sample.sample_no} received from ${processName}.` : `${processName} entry of ${sample.sample_no} corrected.`)
      await onSaved()
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  const titles = {
    send: `Send ${sample.sample_no} to a process`,
    receive: `Receive ${sample.sample_no} back`,
    correct: `Correct a process entry of ${sample.sample_no}`,
  }
  const buttons = { send: 'Send', receive: 'Receive', correct: 'Save' }

  return (
    <Modal
      title={titles[mode]}
      onClose={onClose}
      dirty={dirty}
      width={520}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="submit" form="entry-form" className="btn btn--primary" disabled={busy}>
            {busy ? 'Saving…' : buttons[mode]}
          </button>
        </>
      )}
    >
      <form id="entry-form" className="form-grid" noValidate onSubmit={save}>
        {mode === 'receive' ? (
          <dl className="details form-wide">
            <Detail label="Piece">{PIECE_LABEL[entry.piece]}</Detail>
            <Detail label="Process">{names.process.get(entry.process_id)}</Detail>
            <Detail label="Vendor">{names.vendor.get(entry.vendor_id)}</Detail>
            <Detail label="Sent date">{formatDate(entry.sent_date)}</Detail>
            {entry.washText && <Detail label="Wash type">{entry.washText}</Detail>}
            {entry.remarks && <Detail label="Remarks">{entry.remarks}</Detail>}
          </dl>
        ) : (
          <>
            {mode === 'send' ? (
              <Field label="Piece" htmlFor="entry-piece" required hint={pieces.length > 1 ? 'Tick one or both. Each piece gets its own entry.' : null}>
                <PickList id="entry-piece" multiple options={pieces} value={form.pieces} onChange={set('pieces')} />
              </Field>
            ) : (
              <Field label="Piece" htmlFor="entry-piece" required>
                <PickList id="entry-piece" clearable={false} options={pieces} value={form.piece} onChange={set('piece')} />
              </Field>
            )}
            <Field label="Sent date" htmlFor="entry-sent" required>
              <input
                id="entry-sent"
                className="input"
                type="date"
                max={today}
                value={form.sent_date}
                onChange={(event) => set('sent_date')(event.target.value)}
              />
            </Field>
            <Field label="Process" htmlFor="entry-process" required>
              <PickList
                id="entry-process"
                clearable={false}
                options={options(data.processes, entry?.process_id)}
                value={form.process_id}
                onChange={(value) => setForm((previous) => ({ ...previous, process_id: value, vendor_id: vendorDoes(previous.vendor_id, value) ? previous.vendor_id : null }))}
                placeholder={data.processes.some((item) => item.is_active) ? 'Select…' : 'No process in Masters yet'}
              />
            </Field>
            <Field label="Vendor" htmlFor="entry-vendor" required>
              <PickList
                id="entry-vendor"
                clearable={false}
                options={vendorOptions}
                value={form.vendor_id}
                onChange={set('vendor_id')}
                placeholder={!data.vendors.some((item) => item.is_active) ? 'No vendor in Masters yet' : vendorOptions.length ? 'Select…' : 'No vendor is tied to this process'}
              />
            </Field>
            {isWash && (
              <>
                <Field label="Wash type" htmlFor="entry-wash" required hint="Tick one or more.">
                  <PickList
                    id="entry-wash"
                    multiple
                    options={options(washTypes, form.wash_type_ids).filter((item) => item.value !== form.wash_type_2_id)}
                    value={form.wash_type_ids}
                    onChange={set('wash_type_ids')}
                    onCreate={addWash('wash_type_ids')}
                  />
                </Field>
                <Field label="Wash type" htmlFor="entry-wash-2" hint="A second wash, if the piece gets two.">
                  <PickList
                    id="entry-wash-2"
                    options={options(washTypes, entry?.wash_type_2_id).filter((item) => !form.wash_type_ids.includes(item.value))}
                    value={form.wash_type_2_id}
                    onChange={set('wash_type_2_id')}
                    onCreate={addWash('wash_type_2_id')}
                  />
                </Field>
              </>
            )}
            <div className="form-wide">
            <Field label="Remarks" htmlFor="entry-remarks">
              <textarea
                id="entry-remarks"
                className="input"
                rows={2}
                maxLength={500}
                value={form.remarks}
                onChange={(event) => set('remarks')(event.target.value)}
              />
            </Field>
            </div>
          </>
        )}
        {mode !== 'send' && (
          <Field
            label="Received date"
            htmlFor="entry-received"
            required={mode === 'receive'}
            hint={mode === 'correct' ? 'Leave empty if it has not come back yet.' : null}
          >
            <input
              id="entry-received"
              className="input"
              type="date"
              min={form.sent_date}
              max={today}
              data-autofocus
              value={form.received_date}
              onChange={(event) => set('received_date')(event.target.value)}
            />
          </Field>
        )}
        {error && (
          <p className="alert alert--error form-wide" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}

// Mark a piece completed, and in the same step add or replace its picture: the 1st sample
// picture with the 1st piece, the 2nd sample picture with the 2nd. The picture is optional.
// Used in the opened sample and on the Mark completed tab.
export function CompletePieceDialog({ sample, piece, onClose, onSaved }) {
  const stage = STAGES.find((item) => item.key === (piece === 1 ? 'first' : 'second'))
  const path = stageImagePath(sample, stage.key)
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      if (file) {
        const filePath = await uploadFile(BUCKET, file, 'stage')
        await call('set_sample_stage_image', { p_sample_id: sample.id, p_stage: stage.key, p_file_path: filePath })
      }
      await call('complete_sample_piece', { p_sample_id: sample.id, p_piece: piece })
      notify(`${stage.label} of ${sample.sample_no} completed${file ? ', picture added' : ''}.`)
      await onSaved()
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={`Mark the ${PIECE_LABEL[piece]} piece of ${sample.sample_no} completed?`}
      onClose={onClose}
      dirty={Boolean(file)}
      width={480}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Not yet
          </button>
          <button type="button" className="btn btn--primary" data-complete-piece disabled={busy} onClick={save}>
            {busy ? 'Saving…' : file ? 'Mark completed and save the picture' : 'Mark completed'}
          </button>
        </>
      )}
    >
      <p>After this, nothing more can be sent to a process for this piece. Only a person with authority All can reopen it.</p>
      <Field label={`${stage.label} picture (optional)`} hint={path ? 'This sample already has this picture. Choose another one to replace it, or leave it as it is.' : 'Add it now if it is ready. The piece can be completed without it.'}>
        <ImageUpload bucket={BUCKET} path={path} file={file} onFileChange={setFile} onRemove={() => setFile(null)} alt={`${sample.sample_no} ${stage.label.toLowerCase()} picture`} />
      </Field>
      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  )
}

// Change a final approval back to initial (the people who approve, at any time): the
// final approval is taken off and the sample waits for it again on the Approval tab.
// What the sample already has (design number, wishlist, drawings, lists, POs) stays.
export function TakeBackDialog({ sample, onClose, onSaved }) {
  const [remarks, setRemarks] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const final = sample.approvals.final
  const has = [
    sample.design_no && `design number ${sample.design_no}`,
    sample.wishlist?.length > 0 && `${sample.wishlist.length} wishlist ${sample.wishlist.length === 1 ? 'item' : 'items'}`,
    sample.cads?.length > 0 && `${sample.cads.length} CAD ${sample.cads.length === 1 ? 'drawing' : 'drawings'}`,
  ].filter(Boolean)

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await call('take_back_final_approval', { p_sample_id: sample.id, p_remarks: remarks })
      notify(`${sample.sample_no} back to initial approval.`)
      await onSaved()
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={`Change the final approval of ${sample.sample_no} back to initial?`}
      onClose={onClose}
      dirty={remarks.trim() !== ''}
      width={480}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="submit" form="take-back-form" className="btn btn--primary" disabled={busy}>
            {busy ? 'Changing…' : 'Change to initial'}
          </button>
        </>
      )}
    >
      <form id="take-back-form" onSubmit={save}>
        <p data-take-back-note>
          The final approval ({final ? DECISION_LABEL[final.decision] : ''}) is taken off. The sample shows as initial approval Yes, with the
          final approval still to give, and comes back on the Approval tab.
        </p>
        {has.length > 0 && (
          <p className="hint" data-take-back-keeps>
            It keeps its {has.join(', ').replace(/, ([^,]*)$/, ' and $1')}, and work on them carries on as usual.
          </p>
        )}
        <Field label="Remarks (optional)" htmlFor="take-back-remarks">
          <textarea id="take-back-remarks" className="input" rows={3} maxLength={1000} value={remarks} onChange={(event) => setRemarks(event.target.value)} />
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

// Give an approval, or (correct = true, authority All) change the latest one.
// sizeRatios: the Sizes and ratios master. When given, a final approval of Yes
// can add the sample to the wishlist in the same step.
//   cadMasters - the choices of the CAD master box of a wishlist entry (cadMasterOptions)
export function ApprovalDialog({ sample, stage, correct = false, sizeRatios, cadMasters = [], onClose, onSaved }) {
  const info = APPROVAL_STAGES[stage]
  const latest = sample.approvals[stage]
  const current = correct ? latest : null
  const [decision, setDecision] = useState(current?.decision ?? null)
  const [remarks, setRemarks] = useState(current?.remarks ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [wishLines, setWishLines] = useState([])
  const offersWishlist = Boolean(sizeRatios) && !correct && stage === 'final' && decision === 'yes'
  const dirty =
    decision !== (current?.decision ?? null) || remarks !== (current?.remarks ?? '') || wishLines.length > 0

  const save = async (event) => {
    event.preventDefault()
    if (!decision) return setError(`Choose ${info.decisions.map((key) => DECISION_LABEL[key]).join(', ').replace(/, ([^,]*)$/, ' or $1')}.`)
    const wishProblem = offersWishlist ? checkWishlistLines(wishLines, cadMasters.length > 0) : ''
    if (wishProblem) return setError(wishProblem)
    const wishEntries = offersWishlist ? wishlistPayload(wishLines) : []
    setBusy(true)
    setError('')
    try {
      if (wishEntries.length > 0) {
        await call('approve_final_with_wishlist', {
          p_sample_id: sample.id,
          p_remarks: remarks,
          p_entries: wishEntries,
        })
      } else {
        await call('set_sample_approval', {
          p_sample_id: sample.id,
          p_stage: stage,
          p_decision: decision,
          p_remarks: remarks,
          p_correct: correct,
        })
      }
      notify(wishEntries.length > 0 ? `${sample.sample_no}: final Yes, added to wishlist.` : `${sample.sample_no}: ${info.label.replace(' approval', '').toLowerCase()} ${DECISION_LABEL[decision] ?? decision}.`)
      await onSaved()
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={`${correct ? 'Change the' : 'Give the'} ${info.label.toLowerCase()} for ${sample.sample_no}`}
      onClose={onClose}
      dirty={dirty}
      width={offersWishlist ? 760 : 480}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="submit" form="approval-form" className="btn btn--primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save approval'}
          </button>
        </>
      )}
    >
      <form id="approval-form" onSubmit={save}>
        <div className="field">
          <span className="field-label">
            Decision<span className="field-required"> *</span>
          </span>
          <div className="editor-compress" role="radiogroup" aria-label="Decision">
            {info.decisions.map((key) => (
              <label key={key} className={`editor-preset ${decision === key ? 'editor-preset--on' : ''}`}>
                <input type="radio" name="approval-decision" checked={decision === key} onChange={() => setDecision(key)} />
                <span>{DECISION_LABEL[key]}</span>
              </label>
            ))}
          </div>
        </div>
        <Field label="Remarks (optional)" htmlFor="approval-remarks">
          <textarea
            id="approval-remarks"
            className="input"
            rows={3}
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
          />
        </Field>
        {!correct && stage === 'initial' && (
          <p className="hint">
            {latest ? `Changes were requested ${sample.approvals.changesRequested} ${sample.approvals.changesRequested === 1 ? 'time' : 'times'} so far. ` : ''}
            <InfoTip>Maybe asks for changes and lets you approve again later. No closes the sample: everything on it stops.</InfoTip>
          </p>
        )}
        {!correct && stage === 'final' && (
          <InfoTip>Once saved, only a person with authority All can change the final approval.</InfoTip>
        )}
        {offersWishlist && (
          <div className="approval-wishlist">
            <h3 className="section-title section-title--next">
              Add to wishlist now <span className="hint">optional</span>
            </h3>
            <InfoTip>
              Add the size, ratio and quantity to produce. Without it, the sample waits under Wishlist, Newly approved.
            </InfoTip>
            <WishlistLinesEditor
              lines={wishLines}
              onChange={setWishLines}
              sizeRatios={sizeRatios}
              sample={sample}
              idPrefix="approval-wish"
              cadMasters={cadMasters}
            />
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
