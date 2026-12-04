import { useState } from 'react'
import StatusSymbol from '../components/StatusSymbol.jsx'
import { PageHead } from '../components/Layout.jsx'
import { useAuth } from '../lib/auth.jsx'
import { fetchRows, useLoad } from '../lib/data.js'
import { friendlyError } from '../lib/format.js'
import { supabase } from '../lib/supabase.js'

// The symbols that say where a list stands on the wishlist: the sign of each, and
// its colour. Everyone can see them; a person with authority All changes them.
export default function StatusSymbolsPage() {
  const { isAdmin, profile } = useAuth()
  const { data, loading, error, reload } = useLoad(() => fetchRows('status_symbols', 'position'))
  const [typed, setTyped] = useState({}) // key -> { symbol, colour } being changed
  const [busy, setBusy] = useState(null)
  const [notice, setNotice] = useState('')
  const [problem, setProblem] = useState('')
  const rows = data ?? []
  const shown = (row) => ({ symbol: row.symbol, colour: row.colour, ...typed[row.key] })
  const change = (row, values) => {
    setNotice('')
    setTyped((previous) => ({ ...previous, [row.key]: { ...shown(row), ...values } }))
  }
  const changed = (row) => shown(row).symbol !== row.symbol || shown(row).colour.toLowerCase() !== row.colour.toLowerCase()

  const save = async (row) => {
    const next = shown(row)
    const symbol = next.symbol.trim()
    if (!symbol) return setProblem('Type the symbol.')
    if ([...symbol].length > 2) return setProblem('A symbol is one sign, two at most.')
    setBusy(row.key)
    setProblem('')
    const { error: failure } = await supabase
      .from('status_symbols')
      .update({ symbol, colour: next.colour, updated_at: new Date().toISOString(), updated_by: profile.id })
      .eq('key', row.key)
    if (failure) setProblem(friendlyError(failure))
    else {
      await reload()
      setTyped((previous) => ({ ...previous, [row.key]: undefined }))
      setNotice('Symbol saved.')
    }
    setBusy(null)
  }

  return (
    <>
      <PageHead
        title="Symbols"
        note="The signs that show on the wishlist where each list stands, and the colour of each. Type or paste any sign, and pick its colour. A plain sign such as ✔ ■ ◯ ✖ takes the colour; a picture emoji keeps its own colours."
      />
      {(error || problem) && (
        <p className="alert alert--error" role="alert">
          {problem || friendlyError(error)}
        </p>
      )}
      {notice && (
        <p className="alert alert--ok" role="status">
          {notice}
        </p>
      )}
      <div className="table-scroll">
        <table className="table" data-symbols>
          <thead>
            <tr>
              <th>MEANING</th>
              <th>SYMBOL</th>
              <th>COLOUR</th>
              <th>LOOKS LIKE</th>
              {isAdmin && <th aria-label="Save" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const now = shown(row)
              return (
                <tr key={row.key} data-symbol-row={row.key} className={index % 2 ? 'row--alt' : undefined}>
                  <td>{row.meaning}</td>
                  <td>
                    {isAdmin ? (
                      <input
                        className="input symbol-input"
                        aria-label={`Symbol for ${row.meaning}`}
                        maxLength={4}
                        value={now.symbol}
                        onChange={(event) => change(row, { symbol: event.target.value })}
                      />
                    ) : (
                      row.symbol
                    )}
                  </td>
                  <td>
                    {isAdmin ? (
                      <input type="color" className="colour-input" aria-label={`Colour for ${row.meaning}`} value={now.colour} onChange={(event) => change(row, { colour: event.target.value })} />
                    ) : (
                      row.colour
                    )}
                  </td>
                  <td>
                    <StatusSymbol symbols={[{ key: row.key, symbol: now.symbol, colour: now.colour }]} name={row.key} />
                  </td>
                  {isAdmin && (
                    <td>
                      <button type="button" className="btn btn--small btn--primary" disabled={!changed(row) || busy !== null} onClick={() => save(row)}>
                        {busy === row.key ? 'Saving…' : 'Save'}
                      </button>
                    </td>
                  )}
                </tr>
              )
            })}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={isAdmin ? 5 : 4} className="table-empty">
                  No symbol is set up.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}
