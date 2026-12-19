import { useEffect, useState } from 'react'
import { Field } from '../components/Field.jsx'
import Modal from '../components/Modal.jsx'
import { friendlyError } from '../lib/format.js'
import { DESIGN_NUMBER_HINT, callSampleAction, fetchNextDesignNumber } from '../lib/sampleData.js'

// Give an approved sample its design number: the next number is suggested and can be changed.
export default function DesignNumberDialog({ sample, onClose, onDone }) {
  const [value, setValue] = useState('')
  const [suggested, setSuggested] = useState(null) // null while it is being fetched
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    fetchNextDesignNumber()
      .then((next) => {
        if (!alive) return
        setSuggested(next)
        setValue((typed) => typed || next)
      })
      .catch((failure) => {
        if (!alive) return
        setSuggested('')
        setError(friendlyError(failure))
      })
    return () => {
      alive = false
    }
  }, [])

  const save = async (event) => {
    event.preventDefault()
    const typed = value.trim()
    if (!typed) return setError(suggested === '' ? 'Type a design number. The starting design number is not set yet in Masters, under Numbering.' : 'Type a design number.')
    setBusy(true)
    setError('')
    try {
      const number = await callSampleAction('assign_design_number', { p_sample_id: sample.id, p_design_no: typed })
      await onDone(number)
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={`Design number for ${sample.sample_no}`}
      onClose={onClose}
      dirty={suggested !== null && value.trim() !== suggested}
      width={420}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Not now
          </button>
          <button type="submit" form="design-number-form" className="btn btn--primary" disabled={busy || suggested === null}>
            {busy ? 'Saving…' : 'Assign design number'}
          </button>
        </>
      )}
    >
      <form id="design-number-form" onSubmit={save}>
        <Field
          label="Design number"
          htmlFor="design-number"
          required
          hint={DESIGN_NUMBER_HINT}
          note={suggested === null ? 'Finding the next number…' : suggested ? `Next in line: ${suggested}` : 'No starting design number is set in Masters, under Numbering, so there is nothing to suggest.'}
        >
          <input id="design-number" className="input" maxLength={40} value={value} onChange={(event) => setValue(event.target.value)} autoComplete="off" />
        </Field>
        {error && (
          <p className="hint error-text" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
