// One of the symbols that say where a list stands, in the sign and colour set in
// Masters, under Symbols.
//   symbols - the rows of the Symbols master
//   name    - which one: order_full, order_part, order_pending, order_none, order_na,
//             receive_full, receive_part, receive_due, receive_na
export default function StatusSymbol({ symbols, name }) {
  const row = (symbols ?? []).find((item) => item.key === name)
  // the text form of a sign, so it takes the colour chosen for it (a picture emoji would not)
  return (
    <span className="status-symbol" style={{ color: row?.colour ?? '#7c3aed' }} data-symbol={name}>
      {row?.symbol ?? '?'}
      {'︎'}
    </span>
  )
}
