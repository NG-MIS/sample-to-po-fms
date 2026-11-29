// A purchase order as a WhatsApp message for the vendor, and the link that opens
// WhatsApp with the message already typed.

import { formatQty, poAmount, poLineName } from './materials.js'

const RULE = '━━━━━━━━━━━━━━━━━━'
const UNIT = { mtr: 'm', pcs: 'pcs', inch: 'inch' }
const rupees = (value) => Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const plain = (value) => String(Number(value))
// 2026-11-29 -> 29-11-2026, or 29-11-26 when short
const dayFirst = (value, short = false) => {
  if (!value) return ''
  const [year, month, day] = value.split('-')
  return `${day}-${month}-${short ? year.slice(2) : year}`
}

// The quantity of each colour of a line: one number is for every colour, numbers
// joined with + are one per colour.
function colourQuantities(line) {
  const parts = line.qty_text.split('+').map(Number)
  return line.colours.map((colour, index) => ({ colour, qty: parts.length === 1 ? parts[0] : parts[index] }))
}

//   po        - the PO with its lines
//   lookups   - poLookups(data)
//   tolerance - the fabric tolerance in percent, from the purchase settings
export function poMessage(po, lookups, tolerance) {
  const fabric = po.kind === 'fabric'
  const vendor = fabric ? lookups.fabricVendor.get(po.fabric_vendor_id) : lookups.accessoryVendor.get(po.accessory_vendor_id)
  const sample = lookups.sample.get(po.sample_id)
  const dates = [...new Set(po.lines.map((line) => line.promised_date).filter(Boolean))]
  const oneDate = dates.length === 1 && po.lines.every((line) => line.promised_date)
  const out = [RULE, '🧾 PURCHASE ORDER', RULE]
  out.push(`📅 DATE   : ${dayFirst(po.order_date)}`)
  out.push(`🏭 VENDOR : ${vendor?.name ?? ''}`)
  out.push(`📋 PO NO  : ${po.po_no}`)
  if (sample) out.push(`👕 SAMPLE NO  : ${sample.sample_no}`)
  if (sample?.design_no) out.push(`🎨 DESIGN NO  : ${sample.design_no}`)

  po.lines.forEach((line) => {
    const unit = UNIT[line.unit] ?? line.unit
    out.push(`▪ ${poLineName(line, lookups)}${line.dimension ? ` (${line.dimension})` : ''}`)
    if (line.colours.length) {
      colourQuantities(line).forEach(({ colour, qty }) => out.push(`  🎨 ${colour}  — ${formatQty(qty)} ${unit} @ ₹${plain(line.rate)}`))
    } else {
      const colour = lookups.item.get(line.material_item_id)?.colour
      out.push(`  ${colour ? `🎨 ${colour}  — ` : ''}${formatQty(line.total_qty)} ${unit} @ ₹${plain(line.rate)}`)
    }
    const facts = [
      fabric && Number(tolerance) ? `Tol: ${plain(tolerance)}%` : '',
      line.folds ? `Fold: ${line.folds}` : '',
      line.paina !== null && line.paina !== undefined ? `Paina: ${plain(line.paina)}` : '',
    ].filter(Boolean)
    if (facts.length) out.push(`  📐 ${facts.join('  ·  ')}`)
    out.push(`  TOTAL : ${formatQty(line.total_qty)} ${unit} | ₹ ${rupees(line.amount)}/-`)
    if (!oneDate && line.promised_date) out.push(`  🚚 DELIVERY BY : ${dayFirst(line.promised_date, true)}`)
  })

  if (po.lines.length > 1) out.push(`💰 PO TOTAL : ₹ ${rupees(poAmount(po))}/-`)
  if (oneDate) out.push(`🚚 DELIVERY BY : ${dayFirst(dates[0], true)}`)
  if (po.remarks) out.push(`📝 ${po.remarks}`)
  out.push(RULE)
  return out.join('\n')
}

// The vendor's number as WhatsApp wants it: digits only, with the country code.
// A 10-digit number is taken as an Indian one.
export function whatsappNumber(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  return digits.length >= 11 && digits.length <= 15 ? digits : ''
}

// What was typed as a WhatsApp number, tidied for saving: { value } (digits, or null
// when left empty) or { error }.
export function tidyWhatsapp(typed) {
  const text = String(typed ?? '').trim()
  if (!text) return { value: null }
  const digits = text.replace(/[\s+\-()]/g, '')
  if (!/^\d{10,15}$/.test(digits)) return { error: 'WhatsApp number must be 10 to 15 digits. Add the country code when it is not an Indian number.' }
  return { value: digits }
}

export const whatsappLink = (number, message) => `https://wa.me/${whatsappNumber(number)}?text=${encodeURIComponent(message)}`
