import { useState } from 'react'
import InfoTip from '../components/InfoTip.jsx'
import { PageHead } from '../components/Layout.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useLoad } from '../lib/data.js'
import { formatDateTime, friendlyError } from '../lib/format.js'
import { sheetScript } from '../lib/sheetScript.js'
import { supabase, supabaseKey, supabaseUrl } from '../lib/supabase.js'
import { notify } from '../lib/notice.js'

const STEPS = [
  'Open the Google Sheet that is to hold the copy (a new, empty one).',
  'Extensions > Apps Script. Remove what is there, paste the script copied from here, and save.',
  'Reload the sheet. A menu "FMS copy" appears.',
  'FMS copy > Set the key, and paste the key made here.',
  'FMS copy > Refresh now. Allow the permissions Google asks for, the first time.',
  'FMS copy > Refresh automatically, and choose how often.',
]

// A copy of the data in a Google Sheet, kept up to date by a script in the sheet. This
// screen gives the two things that script needs: the script itself, and the key that
// lets it read. Authority All only.
export default function SheetCopyPage() {
  const { isAdmin } = useAuth()
  const { data: status, loading, error, reload } = useLoad(async () => {
    if (!isAdmin) return null
    const { data, error: failure } = await supabase.rpc('sheet_copy_status')
    if (failure) throw failure
    return data
  })
  const [key, setKey] = useState('') // the key just made; it is shown once
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState('')
  const [problem, setProblem] = useState('')

  const copy = async (what, text) => {
    setProblem('')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      setTimeout(() => setCopied((now) => (now === what ? '' : now)), 2500)
    } catch {
      setProblem('The browser did not allow copying. Select the text and copy it by hand.')
    }
  }
  const makeKey = async () => {
    setBusy(true)
    setProblem('')
    setAsking(false)
    const { data, error: failure } = await supabase.rpc('new_sheet_copy_key')
    setBusy(false)
    if (failure) return setProblem(friendlyError(failure))
    setKey(data)
    notify('New sheet copy key made.')
    await reload()
  }

  if (!isAdmin) {
    return (
      <>
        <PageHead title="Google Sheet copy" />
        <p className="alert">Only people with authority All can set up the Google Sheet copy.</p>
      </>
    )
  }

  return (
    <>
      <PageHead
        title="Google Sheet copy"
        note="A Google Sheet can hold a copy of all the data here, refreshed by a script inside the sheet. The copy only reads: work is done in this app, and whatever is typed in the sheet is overwritten at the next refresh."
      />
      {error && <p className="alert alert--error">{friendlyError(error)}</p>}
      {problem && <p className="alert alert--error">{problem}</p>}
      <section className="design-box sheet-copy" aria-label="Google Sheet copy">
        <dl className="details" data-sheet-status>
          <div>
            <dt>Key</dt>
            <dd>{loading ? '…' : status?.has_key ? `Made by ${status.created_by ?? 'someone'} on ${formatDateTime(status.created_at)}` : 'Not made yet'}</dd>
          </div>
          <div>
            <dt>The sheet last asked for the data</dt>
            <dd>{loading ? '…' : status?.last_run_at ? formatDateTime(status.last_run_at) : 'Not yet'}</dd>
          </div>
        </dl>

        <div className="sheet-copy-actions">
          <button type="button" className="btn btn--primary" data-copy-script onClick={() => copy('script', sheetScript(supabaseUrl, supabaseKey))}>
            {copied === 'script' ? 'Script copied ✓' : 'Copy the script'}
          </button>
          <button type="button" className="btn" data-make-key disabled={busy} onClick={() => (status?.has_key ? setAsking(true) : makeKey())}>
            {busy ? 'Making…' : status?.has_key ? 'Make a new key' : 'Make the key'}
          </button>
          <InfoTip>
            <ol className="gist-list">
              {STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </InfoTip>
        </div>

        {asking && (
          <div className="alert alert--warn" data-key-ask>
            A new key stops the old one: the sheet will not refresh until the new key is put in it (FMS copy &gt; Set the key).
            <span className="row-actions">
              <button type="button" className="btn btn--small btn--danger" onClick={makeKey}>
                Make a new key
              </button>
              <button type="button" className="btn btn--small" onClick={() => setAsking(false)}>
                Keep the old key
              </button>
            </span>
          </div>
        )}

        {key && (
          <div className="sheet-key" data-new-key>
            <p>
              <strong>The key.</strong> It is shown this once: copy it now and paste it in the sheet (FMS copy &gt; Set the key).
            </p>
            <code>{key}</code>
            <button type="button" className="btn btn--small" onClick={() => copy('key', key)}>
              {copied === 'key' ? 'Copied ✓' : 'Copy the key'}
            </button>
          </div>
        )}
      </section>
    </>
  )
}
