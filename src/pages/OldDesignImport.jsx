import ImportButton from '../components/ImportButton.jsx'
import { readYesNo, splitList } from '../lib/exportFiles.js'
import { todayLocal } from '../lib/format.js'
import { storePictureFromLink, tidyPictureLink } from '../lib/pictureLinks.js'
import { BUCKET } from '../lib/sampleData.js'
import { supabase } from '../lib/supabase.js'

// Import of old designs, and of samples still running in the earlier system.
// One row of the file is one sample:
//   with a DESIGN NO    - an old design: it comes in final approved with both pieces completed,
//                         marked Old, and only needs its sample number and brand
//   without a DESIGN NO - a sample still running: it goes on with its work here, so it needs
//                         what any sample needs, and comes in at the stage the file gives
// The database checks every row again when it is saved (import_old_sample).

const PICTURES = [
  { header: 'CONCEPT PICTURE LINK', key: 'concept_path', folder: 'concept' },
  { header: '1ST SAMPLE PICTURE LINK', key: 'first_path', folder: 'stage' },
  { header: '2ND SAMPLE PICTURE LINK', key: 'second_path', folder: 'stage' },
  { header: 'PHOTOSHOOT PICTURE LINK', key: 'photoshoot_path', folder: 'stage' },
]
const LINK_HINT =
  'Optional. A Google link to the picture (https://lh3.googleusercontent.com/d/… or a Drive link), shared as "Anyone with the link". It is copied into the app. If it cannot be fetched, the row is not imported.'

const FIELDS = [
  { header: 'SAMPLE NO', required: true, hint: 'Required. Kept exactly as typed; letters and dashes are allowed. Each one can be in the system once.' },
  { header: 'DESIGN NO', required: false, hint: 'Filled: an old design, which comes in final approved and marked Old. Blank: a sample that is still running. Letters are allowed.' },
  { header: 'BRAND', required: true, hint: 'Required. The name of a series in Masters, under Numbering (for example LILLYBELL).' },
  { header: 'DATE OF CREATION', required: false, hint: 'A date, or text like 2-2-26 (day-month-year). Required for a sample that is still running.' },
  { header: 'DESIGNER', required: false, hint: 'A name that is not in the user master is added as an inactive person with no sign-in. N/A is read as blank. For a sample that is still running: required, and an active designer.' },
  { header: 'COMPONENTS', required: false, hint: 'Names separated by commas, like TOP, PANT. A new name is added to Components. Required for a sample that is still running.' },
  { header: 'DENIM / NON DENIM', required: false, hint: 'Denim or Non denim. Required for a sample that is still running.' },
  { header: 'PRODUCT TYPE', required: false, hint: 'A new name is added to Product types. Required for a sample that is still running.' },
  { header: 'COLLECTION', required: false, hint: 'A name that is not in the Collections master is added to it. May be left blank, also for a sample that is still running; it can be set later by editing the sample.' },
  { header: 'APPROVAL', required: false, hint: 'Full, Partial or blank. Full = final approval Yes. Partial = initial approval Yes, final still to be given. A row with a design number is always Full.' },
  { header: '1ST PIECE DONE', required: false, hint: 'Yes or blank. Only read for a sample that is still running; an old design has both pieces completed.' },
  { header: '2ND PIECE DONE', required: false, hint: 'Yes or blank. Only read for a sample that is still running. The 2nd piece cannot be done before the 1st.' },
  ...PICTURES.map((picture) => ({
    header: picture.header,
    required: false,
    hint: picture.key === 'concept_path' ? `${LINK_HINT} Required for a sample that is still running.` : LINK_HINT,
  })),
]

const same = (a, b) => (a ?? '').replace(/\s+/g, ' ').trim().toLowerCase() === (b ?? '').replace(/\s+/g, ' ').trim().toLowerCase()

// A date as typed in the file: 2026-02-02, or day-month-year like 2-2-26 or 02/02/2026.
// Gives { value: 'YYYY-MM-DD' | null } or { error }.
function readDate(typed) {
  const text = (typed ?? '').trim()
  if (!text) return { value: null }
  let year
  let month
  let day
  let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (match) [, year, month, day] = match.map(Number)
  else {
    match = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/)
    if (!match) return { error: 'DATE OF CREATION is not a date. Write it as day-month-year, like 2-2-26.' }
    ;[, day, month, year] = match.map(Number)
    if (year < 100) year += 2000
  }
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return { error: 'DATE OF CREATION is not a real date.' }
  }
  const value = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  if (value > todayLocal()) return { error: 'DATE OF CREATION cannot be in the future.' }
  return { value }
}

// what people type in DESIGNER when the designer is not known
const NO_DESIGNER = /^\s*(n\s*[/.\\]?\s*a\.?|-+)?\s*$/i

export default function OldDesignImport({ data, onDone }) {
  // every sample in the system, also the ones this person cannot open
  const known = data.referenceSamples ?? []

  const prepare = (cells, memo) => {
    const sampleNo = cells['SAMPLE NO']
    if (!sampleNo) return { error: 'SAMPLE NO is empty.' }
    memo.samples ??= new Set()
    memo.designs ??= new Set()
    const sampleKey = sampleNo.toLowerCase()
    if (memo.samples.has(sampleKey)) return { error: 'This sample number is repeated in the file.' }
    memo.samples.add(sampleKey)
    if (known.some((item) => item.sample_no.toLowerCase() === sampleKey)) return { skip: 'This sample number is already in the system.' }

    const designNo = cells['DESIGN NO'] || null
    if (designNo) {
      const designKey = designNo.toLowerCase()
      if (memo.designs.has(designKey)) return { error: 'This design number is repeated in the file.' }
      memo.designs.add(designKey)
      if (known.some((item) => String(item.design_no ?? '').toLowerCase() === designKey)) return { error: 'This design number is already in the system.' }
    }
    if (sampleNo.length > 40 || (designNo ?? '').length > 40) return { error: 'A sample number or design number can be at most 40 characters long.' }

    const brand = cells.BRAND
    if (!brand) return { error: 'BRAND is empty.' }
    const series = data.series.find((item) => same(item.name, brand))
    if (!series) return { error: `BRAND "${brand}" is not a series in Masters, under Numbering.` }

    const date = readDate(cells['DATE OF CREATION'])
    if (date.error) return { error: date.error }

    const denimText = (cells['DENIM / NON DENIM'] ?? '').replace(/[\s_-]+/g, ' ').trim().toLowerCase()
    const denim = denimText === '' ? null : denimText === 'denim' ? 'denim' : denimText === 'non denim' ? 'non_denim' : undefined
    if (denim === undefined) return { error: 'DENIM / NON DENIM must be Denim or Non denim.' }

    const approvalText = (cells.APPROVAL ?? '').trim().toLowerCase()
    if (!['', 'full', 'partial'].includes(approvalText)) return { error: 'APPROVAL must be Full, Partial or blank.' }
    const piece1 = readYesNo(cells['1ST PIECE DONE'], false)
    const piece2 = readYesNo(cells['2ND PIECE DONE'], false)
    if (piece1 === null || piece2 === null) return { error: '1ST PIECE DONE and 2ND PIECE DONE must be Yes or blank.' }

    const links = {}
    for (const picture of PICTURES) {
      const link = tidyPictureLink(cells[picture.header])
      if (link.error) return { error: link.error.replace('PICTURE LINK', picture.header) }
      links[picture.key] = link.value
    }

    const components = [...new Map(splitList(cells.COMPONENTS).map((name) => [name.toLowerCase(), name])).values()]
    // "N/A" (also NA, N.A., a dash) in DESIGNER means the designer is not known: the same as blank
    const designer = NO_DESIGNER.test(cells.DESIGNER ?? '') ? null : cells.DESIGNER
    const productType = cells['PRODUCT TYPE'] || null
    const collection = cells.COLLECTION || null

    // a sample that is still running needs what any sample needs
    if (!designNo) {
      const missing = [
        !date.value && 'DATE OF CREATION',
        !designer && 'DESIGNER',
        components.length === 0 && 'COMPONENTS',
        !denim && 'DENIM / NON DENIM',
        !productType && 'PRODUCT TYPE',
        !links.concept_path && 'CONCEPT PICTURE LINK',
      ].filter(Boolean)
      if (missing.length) return { error: `No design number, so this sample is still running and also needs: ${missing.join(', ')}.` }
      if (!data.designers.some((person) => same(person.name, designer))) {
        return { error: 'For a sample that is still running, DESIGNER must be an active person in department Sample with the role Designer.' }
      }
      if (piece2 && !piece1) return { error: 'The 2nd piece cannot be done before the 1st.' }
    }

    // what this row would add to the masters, so a wrong spelling is seen before importing
    const adds = [
      ...components.filter((name) => !data.components.some((item) => same(item.name, name))).map((name) => `component ${name}`),
      productType && !data.productTypes.some((item) => same(item.name, productType)) && `product type ${productType}`,
      collection && !data.collections.some((item) => same(item.name, collection)) && `collection ${collection}`,
      designer && !data.people.some((person) => same(person.name, designer)) && `designer ${designer} (inactive, no sign-in)`,
    ].filter(Boolean)

    return {
      note: [designNo ? 'Old design' : 'Still running', adds.length ? `Adds to masters: ${adds.join('; ')}` : ''].filter(Boolean).join('. '),
      record: {
        links,
        row: {
          sample_no: sampleNo,
          design_no: designNo,
          brand: series.name,
          creation_date: date.value,
          designer,
          components,
          denim_type: denim,
          product_type: productType,
          collection,
          approval: designNo ? 'full' : approvalText || null,
          piece1_done: piece1,
          piece2_done: piece2,
        },
      },
    }
  }

  // The pictures of a row are fetched and stored first; if one cannot be fetched the row is
  // not imported, so its link can be put right in the file and the file imported again.
  const saveRecord = async ({ links, row }) => {
    const paths = {}
    for (const picture of PICTURES) {
      if (links[picture.key]) paths[picture.key] = await storePictureFromLink(BUCKET, picture.folder, links[picture.key])
    }
    const { error } = await supabase.rpc('import_old_sample', { p: { ...row, ...paths } })
    if (error) throw error
  }

  return (
    <ImportButton
      label="Import old designs"
      title="Import old designs"
      templateTitle="Old designs"
      fields={FIELDS}
      prepare={prepare}
      saveRecord={saveRecord}
      onDone={onDone}
    />
  )
}
