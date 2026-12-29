import EditButton from '../components/EditButton.jsx'
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ClickableImage from '../components/ClickableImage.jsx'
import DataTable from '../components/DataTable.jsx'
import Tabs from '../components/Tabs.jsx'
import { PageHead } from '../components/Layout.jsx'
import { useAuth } from '../lib/auth.jsx'
import { nameMap, useLoad } from '../lib/data.js'
import { formatDate, formatDateTime, friendlyError } from '../lib/format.js'
import { BUCKET, isApproved, latestImage, loadSampleData } from '../lib/sampleData.js'
import HoverCard from '../components/HoverCard.jsx'
import { PRIMARY_STATE_LABEL, cadTitle, cadsOfEntry, primaryGist, primaryLinesFor, primaryListState, primaryNoneFor, rowsMissingFabricDetails } from '../lib/cad.js'
import StatusSymbol from '../components/StatusSymbol.jsx'
import { KINDS, LIST_STATUS_LABEL, ORDER_STATE_LABEL, RECEIVE_STATE_LABEL, listStatus, orderState, receiveState } from '../lib/materials.js'
import { ListStatusTip } from './MaterialParts.jsx'
import { setsText, wishlistKind } from '../lib/wishlist.js'
import SampleDetail from './SampleDetail.jsx'
import { WishlistCorrectDialog, WishlistDialog } from './WishlistParts.jsx'
import TabNote from '../components/TabNote.jsx'

// What an opened bar of the wishlist shows; the bar itself shows the rest.
const ENTRY_INSIDE = ['wishlist_no', 'sample_no', 'design_no', 'sets', 'cad', 'cad_master', ...KINDS.map((kind) => `list_${kind.key}`), 'designer', 'product_type', 'collection', 'added_by', 'added_on']

// Short headings for the sign columns, so fifteen fields fit on one bar.
const SIGN_HEAD = { primary_fabric: 'PRI. FABRIC', primary_accessory: 'PRI. ACC.', secondary_fabric: 'SEC. FABRIC', secondary_accessory: 'SEC. ACC.' }

// Columns that say which sample a row is about.
function sampleColumns(lookups, onOpen, getSample) {
  return [
    {
      key: 'sample_no',
      header: 'SAMPLE NO',
      value: (row) => getSample(row).sample_no,
      render: (row) => (
        <button type="button" className="link link--strong" onClick={() => onOpen(getSample(row))}>
          {getSample(row).sample_no}
        </button>
      ),
    },
    { key: 'design_no', header: 'DESIGN NO', value: (row) => getSample(row).design_no ?? '' },
    {
      key: 'image',
      header: 'IMAGE',
      value: (row) => latestImage(getSample(row))?.label ?? '',
      render: (row) => {
        const image = latestImage(getSample(row))
        return (
          image && (
            <ClickableImage
              bucket={BUCKET}
              path={image.path}
              alt={`${getSample(row).sample_no} ${image.label.toLowerCase()} image`}
              size={44}
            />
          )
        )
      },
    },
  ]
}

const contextColumns = (lookups, getSample) => [
  { key: 'designer', header: 'DESIGNER', value: (row) => lookups.person.get(getSample(row).designer_id) ?? '' },
  { key: 'product_type', header: 'PRODUCT TYPE', value: (row) => lookups.productType.get(getSample(row).product_type_id) ?? '' },
  { key: 'collection', header: 'COLLECTION', value: (row) => lookups.collection.get(getSample(row).collection_id) ?? '' },
]

// The wishlist: what approved samples are to be produced in.
//   Wishlist       - every entry
//   Newly approved - samples with final approval Yes that are not in the wishlist yet
//   Old designs    - old designs (brought in with their design number) not in the wishlist yet;
//                    they are kept apart so that thousands of them do not bury the new ones
//   Add repeat     - samples already in the wishlist, to add another entry
// Entries are added by the people who approve samples.
export default function WishlistPage() {
  const { profile, isAdmin } = useAuth()
  const { data, loading, error, reload } = useLoad(() => loadSampleData(profile), `sample-data:${profile.id}`)
  const [viewingId, setViewingId] = useState(null)
  const [adding, setAdding] = useState(null) // the sample being added to the wishlist
  const [correcting, setCorrecting] = useState(null) // the entry being corrected
  const [notice, setNotice] = useState('')
  const [params, setParams] = useSearchParams()

  const samples = useMemo(() => data?.samples ?? [], [data])
  const viewing = samples.find((sample) => sample.id === viewingId)
  const canAdd = Boolean(data?.access.management)

  const lookups = useMemo(
    () => ({
      person: nameMap(data?.people),
      productType: nameMap(data?.productTypes),
      collection: nameMap(data?.collections),
      combination: new Map((data?.sizeRatios ?? []).map((row) => [row.id, row])),
      accessory: nameMap(data?.accessories),
    }),
    [data],
  )

  const entries = useMemo(
    () => samples.flatMap((sample) => sample.wishlist.map((entry) => ({ ...entry, sample }))),
    [samples],
  )
  const newlyApproved = useMemo(
    () => samples.filter((sample) => isApproved(sample) && sample.wishlist.length === 0 && !sample.is_old),
    [samples],
  )
  const oldDesigns = useMemo(
    () => samples.filter((sample) => sample.is_old && isApproved(sample) && sample.wishlist.length === 0),
    [samples],
  )
  const inWishlist = useMemo(() => samples.filter((sample) => sample.wishlist.length > 0), [samples])

  const tabs = [
    { key: 'entries', label: 'Wishlist', count: entries.length },
    (canAdd || newlyApproved.length > 0) && { key: 'new', label: 'Newly approved', count: newlyApproved.length },
    canAdd && { key: 'repeat', label: 'Add repeat' },
    canAdd && oldDesigns.length > 0 && { key: 'old', label: 'Old designs', count: oldDesigns.length },
  ].filter(Boolean)
  const wanted = params.get('tab') ?? 'entries'
  const tab = tabs.some((item) => item.key === wanted) ? wanted : 'entries'

  const openSample = useCallback((sample) => setViewingId(sample.id), [])

  const cadTip = (row) => {
    const assigned = cadsOfEntry(row.sample, row)
    return assigned.length ? (
      <HoverCard
        label={`CAD drawings of ${row.wishlist_no}`}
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
        <span className="tip-text">{assigned.map((cad) => cad.cad_no).join(', ')}</span>
      </HoverCard>
    ) : (
      <span className="badge badge--pending">Pending</span>
    )
  }
  const primaryState = (row) => primaryListState(primaryLinesFor(row.sample, row.size_ratio_id), primaryNoneFor(row.sample, row.size_ratio_id))
  // The CAD accessory list of an item with its details on hover; `children` is what the box hangs on.
  const primaryTip = (row, children) => {
    const list = primaryLinesFor(row.sample, row.size_ratio_id)
    const sizes = lookups.combination.get(row.size_ratio_id)?.sizes ?? []
    return (
      <HoverCard
        label={`CAD accessory list of ${row.wishlist_no}`}
        content={
          <div data-primary-tip>
            <p className="gist-title">CAD accessory list: {PRIMARY_STATE_LABEL[primaryState(row)]}</p>
            {list.length > 0 && (
              <ul className="gist-list" data-primary-gist>
                {list.map((line) => (
                  <li key={line.id}>
                    <strong>{lookups.accessory.get(line.accessory_id)}</strong>: {primaryGist(line, sizes)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        }
      >
        {children}
      </HoverCard>
    )
  }

  // The bar of an item shows the design (or sample) number, image, type, size, ratio, qty,
  // and a symbol for the ordering and the receiving of each of its four lists. Everything
  // else is inside the bar; Columns can put any of it on the bar.
  const entryColumns = useMemo(
    () => [
      {
        key: 'number',
        header: 'DESIGN / SAMPLE NO',
        value: (row) => row.sample.design_no ?? row.sample.sample_no,
        render: (row) => (
          <button type="button" className="link link--strong" title={row.sample.design_no ? `Design number of sample ${row.sample.sample_no}` : 'Sample number: no design number yet'} onClick={() => openSample(row.sample)}>
            {row.sample.design_no ?? row.sample.sample_no}
          </button>
        ),
      },
      sampleColumns(lookups, openSample, (row) => row.sample)[2],
      {
        key: 'kind',
        header: 'TYPE',
        value: (row) => wishlistKind(row),
        render: (row) => <span className={`badge badge--${row.repeat_no === 0 ? 'completed' : 'maybe'}`}>{wishlistKind(row)}</span>,
      },
      { key: 'size', header: 'SIZE', value: (row) => lookups.combination.get(row.size_ratio_id)?.size ?? '' },
      { key: 'ratio', header: 'RATIO', value: (row) => lookups.combination.get(row.size_ratio_id)?.ratio ?? '' },
      { key: 'qty', header: 'QTY (PCS)', align: 'right', value: (row) => row.qty },
      {
        key: 'primary_accessory',
        header: 'CAD ACC. LIST',
        value: (row) => (['added', 'details'].includes(primaryState(row)) ? 'Yes' : 'No'),
        render: (row) => primaryTip(row, <span className="yes-no" data-cad-accessory>{['added', 'details'].includes(primaryState(row)) ? 'Yes' : 'No'}</span>),
      },
      // each list: a symbol for its ordering and one for its receiving
      ...KINDS.flatMap((kind) => [
        {
          key: `order_${kind.key}`,
          header: `${SIGN_HEAD[kind.key]} ORDER`,
          value: (row) => ORDER_STATE_LABEL[orderState(row, kind.key)],
          render: (row) => (
            <ListStatusTip entry={row} kind={kind.key} data={data} heading={`Order: ${ORDER_STATE_LABEL[orderState(row, kind.key)].toLowerCase()}`}>
              <StatusSymbol symbols={data?.statusSymbols} name={`order_${orderState(row, kind.key)}`} />
            </ListStatusTip>
          ),
        },
        {
          key: `receive_${kind.key}`,
          header: `${SIGN_HEAD[kind.key]} RECD`,
          value: (row) => RECEIVE_STATE_LABEL[receiveState(row, kind.key)],
          render: (row) => (
            <ListStatusTip entry={row} kind={kind.key} data={data} heading={`Receive: ${RECEIVE_STATE_LABEL[receiveState(row, kind.key)].toLowerCase()}`}>
              <StatusSymbol symbols={data?.statusSymbols} name={`receive_${receiveState(row, kind.key)}`} />
            </ListStatusTip>
          ),
        },
      ]),
      // ----- inside the bar -----
      { key: 'wishlist_no', header: 'WISHLIST ID', value: (row) => row.wishlist_no },
      { key: 'sample_no', header: 'SAMPLE NO', value: (row) => row.sample.sample_no },
      { key: 'design_no', header: 'DESIGN NO', value: (row) => row.sample.design_no ?? '' },
      { key: 'sets', header: 'SETS', value: (row) => setsText(row.qty, lookups.combination.get(row.size_ratio_id)?.pieces_per_set) },
      {
        key: 'cad',
        header: 'CAD DRAWINGS',
        value: (row) => (cadsOfEntry(row.sample, row).length ? cadsOfEntry(row.sample, row).map((cad) => cad.cad_no) : 'Pending'),
        render: cadTip,
      },
      ...KINDS.map((kind) => ({
        key: `list_${kind.key}`,
        header: kind.short,
        value: (row) => LIST_STATUS_LABEL[listStatus(row, kind.key)],
        render: (row) => <ListStatusTip entry={row} kind={kind.key} data={data} />,
      })),
      ...contextColumns(lookups, (row) => row.sample),
      { key: 'cad_master', header: 'CAD MASTER', value: (row) => lookups.person.get(row.cad_master_id) ?? '' },
      { key: 'added_by', header: 'ADDED BY', value: (row) => lookups.person.get(row.created_by) ?? '' },
      { key: 'added_on', header: 'ADDED ON', value: (row) => formatDateTime(row.created_at), sortValue: (row) => row.created_at },
      ...(isAdmin
        ? [
            {
              key: 'actions',
              header: '',
              align: 'right',
              render: (row) => (
                <EditButton onClick={() => setCorrecting(row)} />
              ),
            },
          ]
        : []),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lookups, openSample, isAdmin, data],
  )
  // What is inside an opened bar: everything the bar itself does not show.
  const entryBody = (row) => (
    <dl className="details wishlist-body" data-wishlist-body>
      {entryColumns
        .filter((column) => ENTRY_INSIDE.includes(column.key))
        .map((column) => {
          const content = column.render ? column.render(row) : [column.value(row)].flat().join(', ')
          return (
            <div key={column.key} data-field={column.key}>
              <dt>{column.header}</dt>
              <dd>{content === '' || content === null || content === undefined ? '—' : content}</dd>
            </div>
          )
        })}
    </dl>
  )

  const newColumns = useMemo(
    () => [
      ...sampleColumns(lookups, openSample, (row) => row),
      {
        key: 'approved_on',
        header: 'FINAL APPROVAL ON',
        value: (row) => formatDate(row.approvals.final?.decided_at?.slice(0, 10)),
        sortValue: (row) => row.approvals.final?.decided_at ?? '',
      },
      { key: 'approved_by', header: 'APPROVED BY', value: (row) => lookups.person.get(row.approvals.final?.decided_by) ?? '' },
      ...contextColumns(lookups, (row) => row),
      ...(canAdd
        ? [
            {
              key: 'actions',
              header: '',
              align: 'right',
              render: (row) => (
                <button type="button" className="btn btn--small btn--primary" onClick={() => setAdding(row)}>
                  Add to wishlist
                </button>
              ),
            },
          ]
        : []),
    ],
    [lookups, openSample, canAdd],
  )

  const repeatColumns = useMemo(
    () => [
      ...sampleColumns(lookups, openSample, (row) => row),
      { key: 'times', header: 'TIMES IN WISHLIST', align: 'right', value: (row) => row.wishlist.length },
      { key: 'last', header: 'LAST WISHLIST ID', value: (row) => row.wishlist[row.wishlist.length - 1].wishlist_no },
      {
        key: 'total',
        header: 'TOTAL QTY (PCS)',
        align: 'right',
        value: (row) => row.wishlist.reduce((sum, entry) => sum + entry.qty, 0),
      },
      ...contextColumns(lookups, (row) => row),
      {
        key: 'actions',
        header: '',
        align: 'right',
        render: (row) => (
          <button type="button" className="btn btn--small btn--primary" onClick={() => setAdding(row)}>
            Add repeat
          </button>
        ),
      },
    ],
    [lookups, openSample],
  )

  return (
    <>
      <PageHead
        title="Wishlist"
        note="What approved samples are to be produced in: size, ratio and quantity. The first entry of a sample is NEW, every later one a repeat."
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
        label="Wishlist views"
        onChange={(key) => setParams(key === 'entries' ? {} : { tab: key }, { replace: true })}
      />
      {tab === 'entries' && (
        <DataTable
          tableId="wishlist-bars"
          title="Wishlist"
          columns={entryColumns}
          rows={entries}
          rowLabel={(row) => row.wishlist_no}
          defaultHidden={ENTRY_INSIDE}
          renderExpanded={entryBody}
          loading={loading}
          emptyText="Nothing is in the wishlist yet."
          searchPlaceholder="Search the wishlist…"
        />
      )}
      {tab === 'new' && (
        <>
          <TabNote>
            Samples with final approval Yes that have not been added to the wishlist yet. A sample leaves this list
            once its first entry is added.
          </TabNote>
          <DataTable
            tableId="wishlist-newly-approved"
            title="Newly approved samples"
            columns={newColumns}
            rows={newlyApproved}
            loading={loading}
            emptyText="No approved sample is waiting to be added to the wishlist."
            searchPlaceholder="Search samples…"
          />
        </>
      )}
      {tab === 'old' && (
        <>
          <TabNote>
            Old designs that are not in the wishlist yet. Search one by its sample number or design number and add it;
            from then on it is in the wishlist like any other design, and further entries are made under Add repeat.
          </TabNote>
          <DataTable
            tableId="wishlist-old-designs"
            title="Old designs"
            columns={newColumns}
            rows={oldDesigns}
            loading={loading}
            emptyText="No old design is waiting to be added to the wishlist."
            searchPlaceholder="Search by sample number or design number…"
          />
        </>
      )}
      {tab === 'repeat' && (
        <>
          <TabNote>Samples that are already in the wishlist. Add another entry here; it becomes a repeat.</TabNote>
          <DataTable
            tableId="wishlist-add-repeat"
            title="Samples in the wishlist"
            columns={repeatColumns}
            rows={inWishlist}
            loading={loading}
            emptyText="No sample is in the wishlist yet."
            searchPlaceholder="Search samples…"
          />
        </>
      )}
      {adding && (
        <WishlistDialog
          sample={adding}
          data={data}
          onClose={() => setAdding(null)}
          onSaved={async (given) => {
            setAdding(null)
            setNotice(given.length ? `Added to the wishlist: ${given.join(', ')}.` : 'Added to the wishlist.')
            await reload()
          }}
        />
      )}
      {correcting && (
        <WishlistCorrectDialog
          entry={correcting}
          data={data}
          onClose={() => setCorrecting(null)}
          onSaved={async () => {
            const number = correcting.wishlist_no
            setCorrecting(null)
            setNotice(`${number} changed.`)
            await reload()
          }}
        />
      )}
      {viewing && <SampleDetail sample={viewing} data={data} onChanged={reload} onClose={() => setViewingId(null)} />}
    </>
  )
}
