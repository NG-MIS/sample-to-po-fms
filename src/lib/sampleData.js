import { fetchRoutineRows, fetchRows } from './data.js'
import { todayLocal } from './format.js'
import { lineDone } from './receiving.js'
import { supabase } from './supabase.js'

// Everything the sample screens need, loaded once and shared by the
// Samples screen and the Process log screen.

export const BUCKET = 'samples'

export const PIECES = [
  { value: 1, label: '1st sample' },
  { value: 2, label: '2nd sample' },
]
export const PIECE_LABEL = { 1: '1st sample', 2: '2nd sample' }
export const PIECE_STATUS_LABEL = { pending: 'Pending', at_vendor: 'At vendor', completed: 'Completed' }
export const FABRIC_STATUS_LABEL = { pending: 'Pending', incomplete: 'Incomplete', completed: 'Completed' }
// The colour of each fabric status badge.
export const FABRIC_STATUS_BADGE = { pending: 'pending', incomplete: 'maybe', completed: 'completed' }

export const ACCESSORY_STATUS_LABEL = { pending: 'Pending', added: 'Added' }
export const ACCESSORY_STATUS_BADGE = { pending: 'pending', added: 'completed' }
// Accessory status of a sample: pending while it has no accessory line.
export const accessoryStatus = (sample) => (sample.accessories.length === 0 ? 'pending' : 'added')

// Approved for production: the final approval is Yes.
export const isApproved = (sample) => sample.approvals.final?.decision === 'yes'

// Ready for the CAD team: the final approval is Yes, or the sample was sent to CAD
// (its own step, for a sample that is not final approved yet but needs its drawing).
export const isReadyForCad = (sample) => isApproved(sample) || (Boolean(sample.sent_to_cad_at) && sample.approvals.initial?.decision !== 'no')

// The next design number that would be given, or null while the starting
// number has not been set in Masters.
export const nextDesignNumber = (series) =>
  series?.start_number ? (series.last_number ?? series.start_number - 1) + 1 : null

// The components of a sample that no fabric line is for yet.
export const componentsWithoutFabric = (sample) => {
  const covered = new Set(sample.fabrics.flatMap((line) => line.component_ids))
  return sample.component_ids.filter((id) => !covered.has(id))
}

// Fabric status of a sample:
//   pending    - no fabric at all
//   incomplete - some fabric, but at least one component has none
//   completed  - every component of the sample has a fabric
export const fabricStatus = (sample) =>
  sample.fabrics.length === 0 ? 'pending' : componentsWithoutFabric(sample).length > 0 ? 'incomplete' : 'completed'

// The four stage images, lowest priority first. The picture shown for a
// sample is always the highest one that exists.
export const STAGES = [
  { key: 'concept', label: 'Concept' },
  { key: 'first', label: '1st sample' },
  { key: 'second', label: '2nd sample' },
  { key: 'photoshoot', label: 'Photoshoot' },
]

// A sample number as shown in lists: "LB-2466" of series LB is 2466. The number itself is not
// changed; a number that does not start with the prefix of its series (an imported "SW-511", or
// a plain "1") is shown as it is, so two samples never look the same.
export function shortSampleNo(sampleNo, prefix) {
  const lead = prefix ? `${prefix}-`.toLowerCase() : null
  const rest = lead && String(sampleNo).toLowerCase().startsWith(lead) ? String(sampleNo).slice(lead.length) : ''
  return rest || sampleNo
}

export const DECISION_LABEL = { yes: 'Yes', no: 'No', maybe: 'Maybe' }
// A given approval in words: "Yes", "No" or "Maybe".
export const decisionLabel = (approval) => DECISION_LABEL[approval.decision]

// A sample is closed when its latest initial approval is No. Everything stops on it.
export const isClosed = (sample) => sample.approvals.initial?.decision === 'no'
// Rejected: closed by an initial approval No, or its final approval is No. A rejected sample
// is not waiting for any work, so it stays off the work tabs of the Samples screen.
export const isRejected = (sample) => isClosed(sample) || sample.approvals.final?.decision === 'no'

// A sample that can be given a design number in bulk (authority All): it has none, and it is
// not rejected (not closed by an initial approval No, and its final approval is not No). Its
// stage does not matter: running, waiting for approval, or approved.
export const canGetDesignNumber = (sample) => !sample.design_no && !isRejected(sample)
export const APPROVAL_STAGES = {
  initial: { label: 'Initial approval', decisions: ['yes', 'no', 'maybe'] },
  final: { label: 'Final approval', decisions: ['yes', 'no'] },
}

const sameName = (value, name) => (value || '').trim().toLowerCase() === name

// Pending, At vendor or Completed, for one of the two pieces of a sample.
export function pieceStatus(sample, piece) {
  if (sample.completions[piece]) return 'completed'
  return sample.entries.some((entry) => entry.piece === piece && !entry.received_date) ? 'at_vendor' : 'pending'
}

export function stageImagePath(sample, stageKey) {
  return stageKey === 'concept' ? sample.concept_image_path : (sample.stageImages[stageKey]?.file_path ?? null)
}

// The highest stage image the sample has: { key, label, path }.
export function latestImage(sample) {
  for (let index = STAGES.length - 1; index >= 0; index -= 1) {
    const path = stageImagePath(sample, STAGES[index].key)
    if (path) return { ...STAGES[index], path }
  }
  return null
}

// Whole days between the sent date and the received date (or today if still out).
export function daysOut(entry) {
  const toDay = (text) => {
    const [year, month, day] = text.split('-').map(Number)
    return Date.UTC(year, month - 1, day)
  }
  return Math.round((toDay(entry.received_date || todayLocal()) - toDay(entry.sent_date)) / 86400000)
}

// Initial approval can be given several times. `initial` is the latest round,
// `rounds` is every round in order, and `changesRequested` counts the Maybe rounds.
function arrangeApprovals(rows = []) {
  const rounds = rows.filter((row) => row.stage === 'initial').sort((a, b) => a.round - b.round)
  return {
    initial: rounds[rounds.length - 1],
    final: rows.find((row) => row.stage === 'final'),
    rounds,
    changesRequested: rounds.filter((row) => row.decision === 'maybe').length,
  }
}

function groupBy(rows, key) {
  const groups = new Map()
  rows.forEach((row) => {
    if (!groups.has(row[key])) groups.set(row[key], [])
    groups.get(row[key]).push(row)
  })
  return groups
}

export async function loadSampleData(profile) {
  const [
    samples,
    remarks,
    sampleComponents,
    sampleReferences,
    sampleTags,
    sampleFabrics,
    sampleFabricComponents,
    sampleAccessories,
    wishlistEntries,
    cads,
    cadRows,
    primaryLines,
    primaryNone,
    processRemarks,
    processRemarkItems,
    materialLists,
    materialItems,
    purchaseOrders,
    poLines,
    colours,
    purchaseSettings,
    lotSeries,
    poReceipts,
    poReceiptItems,
    poFollowups,
    entries,
    entryFollowups,
    completions,
    stageImages,
    approvals,
    components,
    productTypes,
    collections,
    series,
    references,
    tags,
    fabrics,
    fabricVendors,
    accessories,
    accessoryVendors,
    designSeries,
    sizeRatios,
    cadParticulars,
    processes,
    vendors,
    people,
    departments,
    roles,
    userRoles,
    authorityDepartments,
    statusSymbols,
    washTypes,
    sampleSampleReferences,
    referenceSamples,
    mumbaiUse,
    designations,
  ] = await Promise.all([
    fetchRows('samples'),
    fetchRows('sample_remarks', 'created_at'),
    fetchRows('sample_components', null),
    fetchRows('sample_references', null),
    fetchRows('sample_tags', null),
    fetchRows('sample_fabrics'),
    fetchRows('sample_fabric_components', null),
    fetchRows('sample_accessories'),
    fetchRows('wishlist_entries'),
    fetchRows('cads'),
    fetchRows('cad_rows', 'position'),
    fetchRows('primary_accessory_lines', 'position'),
    fetchRows('primary_accessory_none', null),
    fetchRows('process_remarks', 'created_at'),
    fetchRows('process_remark_items', 'position'),
    fetchRows('material_lists', null),
    fetchRows('material_items', 'position'),
    fetchRows('purchase_orders'),
    fetchRows('po_lines', 'position'),
    fetchRows('colours'),
    fetchRows('purchase_settings', null),
    fetchRows('lot_series'),
    fetchRows('po_receipts'),
    fetchRows('po_receipt_items', null),
    fetchRows('po_followups'),
    fetchRows('sample_process_entries'),
    fetchRows('sample_process_followups'),
    fetchRows('sample_piece_completions', null),
    fetchRows('sample_stage_images', null),
    fetchRows('sample_approvals', null),
    fetchRows('components'),
    fetchRows('product_types'),
    fetchRows('collections'),
    fetchRows('sample_series'),
    fetchRows('sample_reference_options'),
    fetchRows('tags'),
    fetchRows('fabrics'),
    fetchRows('fabric_vendors'),
    fetchRows('accessories'),
    fetchRows('accessory_vendors'),
    fetchRows('design_series', null),
    fetchRows('size_ratios'),
    fetchRows('cad_particulars'),
    fetchRows('processes'),
    fetchRows('vendors'),
    fetchRows('app_users'),
    fetchRows('departments'),
    fetchRows('roles'),
    fetchRows('user_roles', null),
    fetchRows('user_authority_departments', null),
    fetchRows('status_symbols', 'position'),
    fetchRows('wash_types'),
    fetchRows('sample_sample_references', null),
    // every sample that can be picked as a reference, also the ones this person cannot open:
    // its number, design number and current picture only
    fetchRoutineRows('sample_reference_choices', 'id'),
    // how many samples use each Mumbai sample, counted over every sample
    fetchRoutineRows('mumbai_sample_use', 'reference_id'),
    fetchRows('designations'),
  ])

  const seriesById = new Map(series.map((item) => [item.id, item]))
  const remarksBySample = groupBy(remarks, 'sample_id')
  const componentsBySample = groupBy(sampleComponents, 'sample_id')
  const referencesBySample = groupBy(sampleReferences, 'sample_id')
  const referenceSamplesBySample = groupBy(sampleSampleReferences, 'sample_id')
  const tagsBySample = groupBy(sampleTags, 'sample_id')
  const fabricsBySample = groupBy(sampleFabrics, 'sample_id')
  const componentsByFabricLine = groupBy(sampleFabricComponents, 'sample_fabric_id')
  const accessoriesBySample = groupBy(sampleAccessories, 'sample_id')
  const wishlistBySample = groupBy(wishlistEntries, 'sample_id')
  const cadsBySample = groupBy(cads, 'sample_id')
  const rowsByCad = groupBy(cadRows, 'cad_id')
  const primaryBySample = groupBy(primaryLines, 'sample_id')
  const noneBySample = groupBy(primaryNone, 'sample_id')
  const remarkItemsByRemark = groupBy(processRemarkItems, 'remark_id')
  const processRemarksBySample = groupBy(processRemarks, 'sample_id')
  // Which of its lists a wishlist item does not need, so they show "Not required" and
  // do not wait as pending:
  //   secondary fabric    - its drawing has no secondary fabric row (the drawing its primary
  //                         fabric list was made from, or else every CAD of its size)
  //   primary accessory   - the CAD team marked the sample and size as having none
  //   secondary accessory - the list itself was marked as not required
  const notRequiredFor = (entry, items, lists) => {
    const sized = (cadsBySample.get(entry.sample_id) ?? []).filter((cad) => cad.size_ratio_id === entry.size_ratio_id)
    const usedRows = new Set(items.filter((item) => item.kind === 'primary_fabric' && item.cad_row_id).map((item) => item.cad_row_id))
    const drawing = sized.find((cad) => (rowsByCad.get(cad.id) ?? []).some((row) => usedRows.has(row.id)))
    const drawings = drawing ? [drawing] : sized
    return {
      secondary_fabric: drawings.length > 0 && drawings.every((cad) => !(rowsByCad.get(cad.id) ?? []).some((row) => row.fabric_type === 'secondary')),
      primary_accessory: (noneBySample.get(entry.sample_id) ?? []).some((mark) => mark.size_ratio_id === entry.size_ratio_id),
      secondary_accessory: Boolean(lists.find((list) => list.kind === 'secondary_accessory')?.not_required_at),
    }
  }
  const listsByEntry = groupBy(materialLists, 'wishlist_entry_id')
  const itemsByEntry = groupBy(materialItems, 'wishlist_entry_id')
  const linesByPo = groupBy(poLines, 'po_id')
  // every PO with its lines (each with what has been received of it), receipts and follow-ups
  const allowance = purchaseSettings[0]?.receive_allowance ?? 0
  const receiptItemsByLine = groupBy(poReceiptItems, 'po_line_id')
  const receiptItemsByReceipt = groupBy(poReceiptItems, 'receipt_id')
  const receiptsByPo = groupBy(poReceipts, 'po_id')
  const followupsByPo = groupBy(poFollowups, 'po_id')
  const orders = purchaseOrders.map((po) => ({
    ...po,
    lines: (linesByPo.get(po.id) ?? []).map((line) => ({ ...line, receiptItems: receiptItemsByLine.get(line.id) ?? [] })),
    receipts: (receiptsByPo.get(po.id) ?? []).map((receipt) => ({ ...receipt, items: receiptItemsByReceipt.get(receipt.id) ?? [] })),
    followups: followupsByPo.get(po.id) ?? [],
  }))
  // the raised POs every material is on: item id -> [{ id, po_no }]
  const ordersByItem = new Map()
  orders
    .filter((po) => po.status === 'raised')
    .forEach((po) =>
      po.lines.forEach((line) => {
        if (!line.material_item_id) return
        const list = ordersByItem.get(line.material_item_id) ?? []
        const order = list.find((item) => item.id === po.id) ?? { id: po.id, po_no: po.po_no, received: true, started: false }
        // received: every line of this material on the PO has come, or was closed short
        order.received = order.received && lineDone(line, allowance)
        // started: something of it has come
        order.started = order.started || line.receiptItems.length > 0
        if (!list.includes(order)) list.push(order)
        ordersByItem.set(line.material_item_id, list)
      }),
    )
  // a sending to a wash carries its wash types; their names are kept on the entry as one text
  // A vendor code is optional (from 2 Jan 2027). Wherever a vendor is shown by its code, the full
  // name is shown when there is no code: `code` is made to hold what is shown, `has_code` says
  // whether a real code exists.
  ;[fabricVendors, accessoryVendors].forEach((list) =>
    list.forEach((vendor) => {
      if (vendor.has_code !== undefined) return // already done
      vendor.has_code = Boolean(vendor.code)
      vendor.code = vendor.code || vendor.name
    }),
  )
  const washName = new Map(washTypes.map((row) => [row.id, row.name]))
  const followupsByEntry = groupBy(entryFollowups, 'entry_id')
  entries.forEach((entry) => {
    // the follow-ups with the vendor while the piece is out
    entry.followups = followupsByEntry.get(entry.id) ?? []
    // the first wash types (one or more) with commas, then " + " and the second
    const first = (entry.wash_type_ids?.length ? entry.wash_type_ids : [entry.wash_type_id]).map((id) => washName.get(id)).filter(Boolean).join(', ')
    entry.washText = [first, washName.get(entry.wash_type_2_id)].filter(Boolean).join(' + ')
  })
  const entriesBySample = groupBy(entries, 'sample_id')
  const completionsBySample = groupBy(completions, 'sample_id')
  const imagesBySample = groupBy(stageImages, 'sample_id')
  const approvalsBySample = groupBy(approvals, 'sample_id')
  const keyed = (rows, key) => Object.fromEntries((rows ?? []).map((row) => [row[key], row]))

  // DESIGNER pick-list rule: department "Sample" + role "Designer".
  const sampleDepartment = departments.find((department) => sameName(department.name, 'sample'))?.id
  const managementDepartment = departments.find((department) => sameName(department.name, 'management'))?.id
  const cadDepartment = departments.find((department) => sameName(department.name, 'cad'))?.id
  const departmentId = (name) => departments.find((department) => sameName(department.name, name))?.id
  const designerRole = roles.find((role) => sameName(role.name, 'designer'))?.id
  const designerIds = new Set(userRoles.filter((link) => link.role_id === designerRole).map((link) => link.user_id))

  // What the signed-in person may do. The database enforces the same rules.
  const isAll = profile.authority === 'all'
  const looksAfterSample =
    profile.authority === 'departments' &&
    authorityDepartments.some((link) => link.user_id === profile.id && link.department_id === sampleDepartment)

  return {
    samples: samples.map((sample) => ({
      ...sample,
      // its series by name, and its number as shown in lists: without the prefix of its series
      series_name: seriesById.get(sample.series_id)?.name ?? '',
      short_no: shortSampleNo(sample.sample_no, seriesById.get(sample.series_id)?.prefix),
      remarks: remarksBySample.get(sample.id) ?? [],
      component_ids: (componentsBySample.get(sample.id) ?? []).map((link) => link.component_id),
      reference_ids: (referencesBySample.get(sample.id) ?? []).map((link) => link.reference_id),
      // the earlier samples it takes as references
      reference_sample_ids: (referenceSamplesBySample.get(sample.id) ?? []).map((link) => link.reference_sample_id),
      tag_ids: (tagsBySample.get(sample.id) ?? []).map((link) => link.tag_id),
      fabrics: (fabricsBySample.get(sample.id) ?? []).map((line) => ({
        ...line,
        component_ids: (componentsByFabricLine.get(line.id) ?? []).map((link) => link.component_id),
      })),
      accessories: accessoriesBySample.get(sample.id) ?? [],
      // the wishlist entries of the sample: the NEW one first, then its repeats
      // each with its four material lists and their items
      wishlist: [...(wishlistBySample.get(sample.id) ?? [])]
        .sort((a, b) => a.repeat_no - b.repeat_no)
        .map((entry) => ({
          ...entry,
          lists: Object.fromEntries((listsByEntry.get(entry.id) ?? []).map((list) => [list.kind, list])),
          materials: (itemsByEntry.get(entry.id) ?? []).map((item) => ({ ...item, orders: ordersByItem.get(item.id) ?? [] })),
          notRequired: notRequiredFor(entry, itemsByEntry.get(entry.id) ?? [], listsByEntry.get(entry.id) ?? []),
        })),
      // the CADs of the sample, each with its drawing rows and the wishlist items it is for:
      // every wishlist item of the sample with the same size and ratio, with no assigning step
      cads: [...(cadsBySample.get(sample.id) ?? [])]
        .sort((a, b) => a.seq - b.seq)
        .map((cad) => ({
          ...cad,
          rows: rowsByCad.get(cad.id) ?? [],
          wishlist_ids: (wishlistBySample.get(sample.id) ?? []).filter((entry) => entry.size_ratio_id === cad.size_ratio_id).map((entry) => entry.id),
        })),
      // the lines of its primary accessory lists, for every size (+ ratio)
      primaryLines: primaryBySample.get(sample.id) ?? [],
      // process remarks: instructions for production, tagged to departments and processes;
      // each one is made of typed notes, voice notes and pictures
      processRemarks: (processRemarksBySample.get(sample.id) ?? []).map((remark) => ({
        ...remark,
        items: (remarkItemsByRemark.get(remark.id) ?? []).map((item) => ({ ...item, created_at: remark.created_at, created_by: remark.created_by })),
      })),
      // the sizes (+ ratio) the CAD team marked as needing no primary accessory
      primaryNone: (noneBySample.get(sample.id) ?? []).map((mark) => mark.size_ratio_id),
      entries: entriesBySample.get(sample.id) ?? [],
      completions: keyed(completionsBySample.get(sample.id), 'piece'),
      stageImages: keyed(imagesBySample.get(sample.id), 'stage'),
      approvals: arrangeApprovals(approvalsBySample.get(sample.id)),
    })),
    components,
    productTypes,
    collections,
    series,
    references,
    referenceSamples,
    referenceUse: new Map(mumbaiUse.map((item) => [item.reference_id, Number(item.times_used)])),
    tags,
    fabrics,
    fabricVendors,
    accessories,
    accessoryVendors,
    designSeries: designSeries[0] ?? null,
    purchaseOrders: orders,
    colours,
    purchaseSettings: purchaseSettings[0] ?? null,
    statusSymbols,
    washTypes,
    lotSeries,
    sizeRatios,
    cadParticulars,
    processes,
    departments,
    vendors,
    people,
    designerIds,
    // The CAD masters a wishlist entry can be given to: active people of department CAD with
    // the designation "CAD master". pending = the wishlist items given to the person that still
    // have no drawing of their size and ratio.
    cadMasters: people
      .filter(
        (person) =>
          person.is_active &&
          Boolean(cadDepartment) &&
          person.department_id === cadDepartment &&
          designations.some((designation) => designation.id === person.designation_id && sameName(designation.name, 'cad master')),
      )
      .map((person) => ({
        id: person.id,
        name: person.name,
        pending: wishlistEntries.filter(
          (entry) => entry.cad_master_id === person.id && !cads.some((cad) => cad.sample_id === entry.sample_id && cad.size_ratio_id === entry.size_ratio_id),
        ).length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    designers: people.filter(
      // designers of department Sample, and every person with authority All
      (person) => person.is_active && ((person.department_id === sampleDepartment && designerIds.has(person.id)) || person.authority === 'all'),
    ),
    access: {
      // Looks after the Sample department: may mark pieces completed, and work on any sample.
      manages: isAll || looksAfterSample,
      // May approve samples.
      management: isAll || (Boolean(managementDepartment) && profile.department_id === managementDepartment),
      // Makes CADs and sets up primary accessory lists.
      cad: isAll || (Boolean(cadDepartment) && profile.department_id === cadDepartment),
      // Receives material: the Fabric store for fabric POs, the Accessory store for accessory POs.
      receive: {
        fabric: isAll || (Boolean(departmentId('fabric store')) && profile.department_id === departmentId('fabric store')),
        accessory: isAll || (Boolean(departmentId('accessory store')) && profile.department_id === departmentId('accessory store')),
      },
    },
  }
}

// A sample as a reference, in words: "LB-2466", or "LB-2466 · Design 4500" once it has a design number.
export const referenceSampleName = (choice) => (choice.design_no ? `${choice.sample_no} · Design ${choice.design_no}` : choice.sample_no)

// The references of a sample: its Mumbai samples (from Masters) by name, then the earlier
// samples it refers to: [{ id, name, image_path, kind }], kind 'mumbai' or 'sample'.
export function sampleReferences(sample, data) {
  const mumbai = sample.reference_ids
    .map((id) => data.references.find((reference) => reference.id === id))
    .filter(Boolean)
    .map((reference) => ({ ...reference, kind: 'mumbai' }))
    .sort((a, b) => a.name.localeCompare(b.name))
  const earlier = (sample.reference_sample_ids ?? [])
    .map((id) => (data.referenceSamples ?? []).find((choice) => choice.id === id))
    .filter(Boolean)
    .map((choice) => ({ id: choice.id, name: referenceSampleName(choice), image_path: choice.image_path, kind: 'sample' }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  return [...mumbai, ...earlier]
}

// The tags of a sample as shown on screen: ["#Party wear", "#Summer"].
export function sampleTags(sample, data) {
  return sample.tag_ids
    .map((id) => data.tags.find((tag) => tag.id === id)?.name)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => `#${name}`)
}

// May update the process log and stage images of this sample.
export function canWorkOn(sample, data, profile) {
  return data.access.manages || sample.designer_id === profile.id
}

// Runs one of the sample database routines; a refusal comes back as an error.
export async function callSampleAction(name, args) {
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw error
  return data
}

// The next free design number, as text ('' while the starting number is not set in Masters).
// It only suggests: the number is taken when the sample is saved with it.
export async function fetchNextDesignNumber() {
  return (await callSampleAction('next_design_number', {})) ?? ''
}

export const DESIGN_NUMBER_HINT =
  'The next number in line is filled in for you. Leave it, or type your own (letters, numbers, dashes, dots and slashes). A number already used by another design is refused. A design number cannot be changed or taken back afterwards.'
