import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase.js'

// The database hands over at most this many rows in one answer, however many there are.
const PAGE = 1000

// Columns that put the rows of a list in an order that is the same on every request, so that
// reading it a part at a time neither skips a row nor reads one twice.
function steadyOrder(row, orderBy) {
  const columns = Object.keys(row ?? {})
  const keys = columns.includes('id') ? ['id'] : [...columns.filter((name) => name.endsWith('_id')), ...['piece', 'stage', 'kind', 'key'].filter((name) => columns.includes(name))]
  return [...new Set([orderBy, ...keys].filter(Boolean))]
}

// Reads every row that `ask(from, to, order)` can give, a part at a time. Most lists fit in one
// answer; a long one (samples, their components, pictures, approvals) is read to its end.
async function readAll(ask, orderBy) {
  const first = await ask(0, PAGE - 1, orderBy ? [orderBy] : [])
  if (first.error) throw first.error
  const rows = first.data ?? []
  const total = first.count ?? null
  if (rows.length === 0 || (total !== null ? rows.length >= total : rows.length < PAGE)) return rows

  const order = steadyOrder(rows[0], orderBy)
  const all = []
  for (;;) {
    const part = await ask(all.length, all.length + PAGE - 1, order)
    if (part.error) throw part.error
    const got = part.data ?? []
    all.push(...got)
    const size = part.count ?? total
    if (got.length === 0 || (size !== null ? all.length >= size : got.length < PAGE)) return all
  }
}

const inOrder = (query, order) => order.reduce((ordered, column) => ordered.order(column), query)

// Reads every row of one table, oldest first.
export function fetchRows(table, orderBy = 'sl_no') {
  return readAll((from, to, order) => inOrder(supabase.from(table).select('*', { count: 'exact' }), order).range(from, to), orderBy)
}

// Reads every row a database routine gives back as a list.
export function fetchRoutineRows(name, orderBy) {
  return readAll((from, to, order) => inOrder(supabase.rpc(name, {}, { count: 'exact' }), order).range(from, to), orderBy)
}

// What was read last, kept while the app is open, so the next screen that reads the same thing
// shows at once and is brought up to date in the background.
const kept = new Map()
export const forgetLoaded = () => kept.clear()

// Runs a loader when the screen opens and gives back { data, loading, error, reload }.
//   key - optional. Screens that read the same thing give the same key: a screen opened later
//         starts with what the earlier one read (loading is false), and reads it again quietly.
export function useLoad(loader, key = null) {
  const [state, setState] = useState(() => (key && kept.has(key) ? { data: kept.get(key), loading: false, error: null } : { data: null, loading: true, error: null }))
  const loaderRef = useRef(loader)
  useEffect(() => {
    loaderRef.current = loader
  })

  const run = useCallback(async () => {
    try {
      const data = await loaderRef.current()
      if (key) kept.set(key, data)
      setState({ data, loading: false, error: null })
    } catch (error) {
      setState((previous) => ({ ...previous, loading: false, error }))
    }
  }, [key])

  const reload = useCallback(() => {
    setState((previous) => ({ ...previous, loading: true, error: null }))
    return run()
  }, [run])

  useEffect(() => {
    run()
  }, [run])

  return { ...state, reload }
}

// Lookup of id -> name, used to show names instead of ids.
export function nameMap(rows) {
  return new Map((rows || []).map((row) => [row.id, row.name]))
}
