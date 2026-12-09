// A wash is any process with "wash" in its name. A piece sent to a wash says which
// wash it is to get: one wash type, and a second if needed.
export const isWashName = (name) => /wash/i.test(name ?? '')

// The default promise days of a PO line: one number for each kind of PO, kept in
// Masters > Numbering. 7 where none is set.
export const PROMISE_TYPES = [
  { key: 'promise_days_primary_fabric', label: 'Primary fabric' },
  { key: 'promise_days_secondary_fabric', label: 'Secondary fabric' },
  { key: 'promise_days_primary_accessory', label: 'Primary accessory' },
  { key: 'promise_days_secondary_accessory', label: 'Secondary accessory' },
  { key: 'promise_days_open_fabric', label: 'Open order: fabric' },
  { key: 'promise_days_open_accessory', label: 'Open order: accessory' },
]
//   family - 'fabric' | 'accessory';  level - 'primary' | 'secondary' | null (an open order)
export function defaultPromiseDays(settings, family, level) {
  const key = `promise_days_${level ? level : 'open'}_${family}`
  const days = settings?.[key]
  return days === null || days === undefined ? 7 : Number(days)
}
