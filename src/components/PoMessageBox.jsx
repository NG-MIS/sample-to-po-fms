import { useState } from 'react'
import Modal from './Modal.jsx'
import { poMessage, whatsappLink, whatsappNumber } from '../lib/poMessage.js'
import { poVendor } from '../lib/materials.js'

// The WhatsApp message of a PO: to read, to copy, and to send straight to the
// vendor when the vendor's WhatsApp number is in the master.
//   raised - true just after the PO was raised: the box then also confirms it
export default function PoMessageBox({ po, lookups, tolerance, raised = false, onClose }) {
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const message = poMessage(po, lookups, tolerance)
  const vendor = poVendor(po, lookups)
  const number = whatsappNumber(vendor?.whatsapp)

  const copy = async () => {
    setError('')
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
    } catch {
      setError('The message could not be copied. Select it and copy it by hand.')
    }
  }

  return (
    <Modal
      title={raised ? 'PO raised' : `WhatsApp message of ${po.po_no}`}
      onClose={onClose}
      width={460}
      footer={() => (
        <>
          <button type="button" className="btn" onClick={copy} data-po-copy>
            {copied ? 'Copied ✓' : 'Copy message'}
          </button>
          {number && (
            <a className="btn btn--whatsapp" href={whatsappLink(number, message)} target="_blank" rel="noreferrer" data-po-whatsapp>
              Send on WhatsApp
            </a>
          )}
          <button type="button" className="btn btn--primary" autoFocus onClick={onClose}>
            OK
          </button>
        </>
      )}
    >
      {raised && (
        <div className="created-box" role="status">
          <span className="created-tick" aria-hidden="true">
            ✓
          </span>
          <p>The purchase order was raised. Its number is</p>
          <p className="created-number" data-created-number>
            {po.po_no}
          </p>
        </div>
      )}
      <pre className="po-message" data-po-message>
        {message}
      </pre>
      {!number && (
        <p className="hint" data-po-no-number>
          {vendor ? `${vendor.name} has no WhatsApp number in the vendor master, so copy the message and send it yourself.` : ''}
        </p>
      )}
      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  )
}
