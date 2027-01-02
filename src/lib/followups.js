// Follow-ups with a vendor. The same rules for a PO and for a sample piece that is out at a
// process vendor: a list of notes, newest last (by SL NO).
import { formatDate } from './format.js'

const byNewest = (list) => [...(list ?? [])].sort((a, b) => b.sl_no - a.sl_no)

// The newest note.
export const lastFollowup = (list) => byNewest(list)[0] ?? null

// The date to follow up again: the one written in the newest note. A newer note without a
// date means nobody has to call on a set day.
export const followAgainOn = (list) => lastFollowup(list)?.next_date ?? null

// The date the vendor promised in the newest note that gave one.
export const promisedIn = (list) => byNewest(list).find((note) => note.promised_date)?.promised_date ?? null

export const lastFollowupText = (list) => {
  const note = lastFollowup(list)
  return note ? `${formatDate(note.followup_date)}: ${note.remark}` : ''
}

const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000)

// When is the next call due. `order` puts overdue first (longest overdue on top), then today,
// then what nobody has followed up yet, then no date set, then the later dates.
export function dueOf(list, today) {
  const again = followAgainOn(list)
  if (!list?.length) return { key: 'never', label: 'No follow-up yet', badge: 'pending', order: 2e6 }
  if (!again) return { key: 'none', label: 'No date set', badge: 'skip', order: 3e6 }
  const days = daysBetween(again, today)
  if (days > 0) return { key: 'overdue', label: `Overdue by ${days} ${days === 1 ? 'day' : 'days'}`, badge: 'maybe', order: -days }
  if (days === 0) return { key: 'today', label: 'Today', badge: 'at_vendor', order: 1e6 }
  return { key: 'later', label: `On ${formatDate(again)}`, badge: 'completed', order: 4e6 - days }
}
export const isDue = (list, today) => ['overdue', 'today'].includes(dueOf(list, today).key)
