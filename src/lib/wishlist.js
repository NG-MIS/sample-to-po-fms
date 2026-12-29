// Helpers for the wishlist: what an approved sample is to be produced in.
// A wishlist entry = sample + size (+ ratio) + quantity in pieces.

let counter = 0

// The wishlist number an entry gets: the first of a sample is NEW, the rest repeats.
export const wishlistNo = (sampleNo, repeatNo) => `${sampleNo}-${repeatNo === 0 ? 'NEW' : `REPEAT-${repeatNo}`}`
export const wishlistKind = (entry) => (entry.repeat_no === 0 ? 'New' : 'Repeat')

// The numbers the next `count` entries of a sample will get.
export function nextWishlistNos(sample, count) {
  const next = sample.wishlist.length ? Math.max(...sample.wishlist.map((entry) => entry.repeat_no)) + 1 : 0
  return Array.from({ length: count }, (_, index) => wishlistNo(sample.sample_no, next + index))
}

// The sizes that can be picked: every size with an active row, plus `keep`.
export function sizeOptions(sizeRatios, keep) {
  const sizes = [...new Set(sizeRatios.filter((row) => row.is_active || row.id === keep).map((row) => row.size))]
  return sizes.sort((a, b) => a.localeCompare(b)).map((size) => ({ value: size, label: size }))
}

// The ratios of a size. Empty when the size is not made in ratios.
export function ratioOptions(sizeRatios, size, keep) {
  return sizeRatios
    .filter((row) => row.size === size && row.ratio && (row.is_active || row.id === keep))
    .sort((a, b) => a.ratio.localeCompare(b.ratio))
    .map((row) => ({ value: row.id, label: row.is_active ? row.ratio : `${row.ratio} (inactive)` }))
}

// The combination a line gets when its size is picked: 1:1 when the size has
// it, else its first ratio, else the size's one row without a ratio.
export function defaultCombination(sizeRatios, size) {
  const rows = sizeRatios.filter((row) => row.size === size && row.is_active)
  const withRatio = rows.filter((row) => row.ratio).sort((a, b) => a.ratio.localeCompare(b.ratio))
  return (withRatio.find((row) => row.ratio === '1:1') ?? withRatio[0] ?? rows[0])?.id ?? null
}

export const newWishlistLine = () => ({ key: `wish-${++counter}`, size: null, size_ratio_id: null, qty: '', cad_master_id: null })

// The CAD masters as choices of a pick-list, each with its pending tasks: "Asha (3 pending)".
// keep - a person to offer although no longer a CAD master (the one an entry already has)
export function cadMasterOptions(data, keep = null) {
  const options = (data?.cadMasters ?? []).map((person) => ({ value: person.id, label: `${person.name} (${person.pending} pending)` }))
  if (keep && !options.some((option) => option.value === keep)) {
    const person = (data?.people ?? []).find((row) => row.id === keep)
    if (person) options.push({ value: person.id, label: `${person.name} (no longer a CAD master)` })
  }
  return options
}
export const isBlankWishlistLine = (line) => !line.size && line.qty.trim() === ''

// Says what is wrong with the lines, or '' when they can be saved.
// needsCadMaster - true when there is at least one CAD master to choose: every entry then needs one.
export function checkWishlistLines(lines, needsCadMaster = false) {
  for (const line of lines) {
    if (isBlankWishlistLine(line)) continue
    if (!line.size) return 'Choose the size of every wishlist entry.'
    if (!line.size_ratio_id) return 'Choose the ratio of every wishlist entry.'
    if (!/^\d{1,9}$/.test(line.qty.trim()) || Number(line.qty) < 1) {
      return 'Quantity must be a whole number of pieces, 1 or more.'
    }
    if (needsCadMaster && !line.cad_master_id) return 'Choose the CAD master of every wishlist entry.'
  }
  return ''
}

// The lines in the form the database expects. Empty lines are left out.
export const wishlistPayload = (lines) =>
  lines
    .filter((line) => !isBlankWishlistLine(line))
    .map((line) => ({ size_ratio_id: line.size_ratio_id, qty: Number(line.qty), cad_master_id: line.cad_master_id ?? null }))

// A wishlist quantity is always full sets: one that is not goes up to the next full set.
// 1000 with 9 pcs in a set is 1008. Anything that is not a quantity is left as it is.
export function toFullSets(qty, piecesPerSet) {
  const pieces = Number(qty)
  if (!Number.isInteger(pieces) || pieces < 1 || !(piecesPerSet > 0)) return qty
  return Math.ceil(pieces / piecesPerSet) * piecesPerSet
}

// What to tell the person when a typed quantity was raised to full sets.
export const fullSetsNote = (typed, piecesPerSet) => {
  const full = toFullSets(typed, piecesPerSet)
  return `${typed} is not full sets of ${piecesPerSet}, so it is set to ${full} (${full / piecesPerSet} sets).`
}

// "100 sets of 9" for a quantity, or a note when it is not a whole number of sets.
export function setsText(qty, piecesPerSet) {
  if (!qty || !piecesPerSet) return ''
  const sets = Number(qty) / piecesPerSet
  return Number.isInteger(sets)
    ? `${sets} ${sets === 1 ? 'set' : 'sets'} of ${piecesPerSet}`
    : `${sets.toFixed(1)} sets of ${piecesPerSet} (not a whole number of sets)`
}
