import EditButton from '../components/EditButton.jsx'
import { useMemo, useState } from 'react'
import ClickableImage from '../components/ClickableImage.jsx'
import ImageUpload from '../components/ImageUpload.jsx'
import DataTable from '../components/DataTable.jsx'
import HoverCard from '../components/HoverCard.jsx'
import ImportButton from '../components/ImportButton.jsx'
import Modal from '../components/Modal.jsx'
import PickList from '../components/PickList.jsx'
import { Badge, Field, Tick } from '../components/Field.jsx'
import { PageHead } from '../components/Layout.jsx'
import { useAuth } from '../lib/auth.jsx'
import { fetchRoutineRows, fetchRows, nameMap, useLoad } from '../lib/data.js'
import { readYesNo } from '../lib/exportFiles.js'
import { cleanTagName, formatDateTime, friendlyError } from '../lib/format.js'
import { uploadFile } from '../lib/images.js'
import { storePictureFromLink, tidyPictureLink } from '../lib/pictureLinks.js'
import { supabase } from '../lib/supabase.js'
import { notify } from '../lib/notice.js'

// The import column that holds a link to the picture of a row (masters with pictures).
const PICTURE_LINK = 'PICTURE LINK'

const IMPORT_FIELDS = [
  { header: 'NAME', required: true, hint: 'The name exactly as it should appear. Each name can be used once.' },
  { header: 'ACTIVE', required: false, hint: 'Yes or No. Leave blank for Yes.' },
]

// One screen for every simple list (departments, designations, roles).
// The list is only a name plus active/inactive.
//   table    - where the list is stored
//   title    - heading, e.g. "Departments"
//   singular - one item, e.g. "department"
//   picture  - optional { bucket, folder }: every item also carries one picture
//   hash     - optional: names are tags, shown with a # in front
//   extra    - optional { key, label, header, hint }: a second required text
//              that must also be different on every item, such as a code
//   optional - optional { key, label, header, hint, tidy }: one more text that may be left
//              empty. tidy(typed) gives { value } or { error }.
//   choice   - optional { key, label, header, options: [{ value, label, word }] }: one
//              required pick from a few fixed answers. `word` is how it is typed in an import.
//              With `optional: true` it may be left unsaid.
//   picks    - optional { key, table, label, header, hint }: several ticks from another list
//              (`table`), kept as a list of its ids; may be left empty. In an import: the names,
//              with commas between them.
//   usage    - optional { rpc, header, label }: a column that counts how many times each item is
//              used. `rpc` is a database routine giving rows of { reference_id, times_used,
//              sample_nos }; the sample numbers show on hover, under `label`.
//   nameLabel, nameHeader - optional other wording for the name
export default function SimpleListPage({
  table,
  title,
  singular,
  picture,
  hash = false,
  extra,
  optional,
  choice,
  picks,
  usage,
  nameLabel = 'Name',
  nameHeader = 'NAME',
}) {
  const { isAdmin } = useAuth()
  const { data, loading, error, reload } = useLoad(async () => {
    const [rows, people, used, pickRows] = await Promise.all([
      fetchRows(table),
      fetchRows('app_users'),
      usage ? fetchRoutineRows(usage.rpc, 'reference_id') : [],
      picks ? fetchRows(picks.table) : [],
    ])
    return { rows, people: nameMap(people), used: new Map(used.map((item) => [item.reference_id, item])), pickRows }
  })
  const [editing, setEditing] = useState(null) // null = closed, {} = new, row = edit

  const rows = data?.rows ?? []
  const people = data?.people
  const used = data?.used
  const pickRows = useMemo(() => data?.pickRows ?? [], [data])
  const pickNames = (ids) => (ids ?? []).map((id) => pickRows.find((item) => item.id === id)?.name).filter(Boolean).sort((a, b) => a.localeCompare(b))

  const prepareImport = (cells, memo) => {
    const name = hash ? cleanTagName(cells[nameHeader]) : cells[nameHeader]
    if (!name) return { error: `${nameHeader} is empty.` }
    const key = name.toLowerCase()
    memo.seen ??= new Set()
    if (memo.seen.has(key)) return { error: 'This name is repeated in the file.' }
    memo.seen.add(key)
    if (rows.some((row) => row.name.trim().toLowerCase() === key)) return { skip: 'Already in the list.' }
    const isActive = readYesNo(cells.ACTIVE, true)
    if (isActive === null) return { error: 'ACTIVE must be Yes or No.' }
    const picked = {}
    // a picture link is fetched when the row is imported; here it is only checked as a link
    if (picture) {
      const link = tidyPictureLink(cells[PICTURE_LINK])
      if (link.error) return { error: link.error }
      if (link.value) picked.pictureLink = link.value
    }
    if (optional) {
      const tidied = optional.tidy(cells[optional.header] ?? '')
      if (tidied.error) return { error: tidied.error }
      picked[optional.key] = tidied.value
    }
    if (choice) {
      const typed = (cells[choice.header] ?? '').trim().toLowerCase()
      const option = choice.options.find((item) => item.word.toLowerCase() === typed || item.label.toLowerCase() === typed)
      if (!option && !(choice.optional && typed === '')) return { error: `${choice.header} must be ${choice.options.map((item) => item.word).join(' or ')}.` }
      picked[choice.key] = option?.value ?? null
    }
    if (picks) {
      const typedNames = (cells[picks.header] ?? '').split(',').map((part) => part.trim()).filter(Boolean)
      const ids = []
      for (const typedName of typedNames) {
        const found = pickRows.find((item) => item.name.trim().toLowerCase() === typedName.toLowerCase())
        if (!found) return { error: `${picks.header}: "${typedName}" is not in the ${picks.label.toLowerCase()} list.` }
        if (!ids.includes(found.id)) ids.push(found.id)
      }
      picked[picks.key] = ids
    }
    if (extra) {
      const value = cells[extra.header]
      if (!value) return { error: `${extra.header} is empty.` }
      const valueKey = value.toLowerCase()
      memo.extras ??= new Set()
      if (memo.extras.has(valueKey)) return { error: `This ${extra.label.toLowerCase()} is repeated in the file.` }
      memo.extras.add(valueKey)
      if (rows.some((row) => (row[extra.key] || '').trim().toLowerCase() === valueKey)) {
        return { error: `This ${extra.label.toLowerCase()} already exists.` }
      }
      return { record: { name, [extra.key]: value, ...picked, is_active: isActive } }
    }
    return { record: { name, ...picked, is_active: isActive } }
  }

  // A row with a picture link gets its picture first: when the picture cannot be fetched the
  // row is not added, so the link can be put right in the file and imported again.
  const saveImported = async ({ pictureLink, ...record }) => {
    if (pictureLink) record.image_path = await storePictureFromLink(picture.bucket, picture.folder, pictureLink)
    const { error: failure } = await supabase.from(table).insert(record)
    if (failure) throw failure
  }

  const columns = useMemo(() => {
    const list = [
      { key: 'sl_no', header: 'SL NO', value: (row) => row.sl_no, width: 90 },
      { key: 'name', header: nameHeader, value: (row) => (hash ? `#${row.name}` : row.name) },
      ...(extra ? [{ key: extra.key, header: extra.header, value: (row) => row[extra.key] ?? '' }] : []),
      ...(optional ? [{ key: optional.key, header: optional.header, value: (row) => row[optional.key] ?? '' }] : []),
      ...(choice
        ? [{ key: choice.key, header: choice.header, value: (row) => choice.options.find((item) => item.value === row[choice.key])?.label ?? '' }]
        : []),
      ...(picks ? [{ key: picks.key, header: picks.header, value: (row) => pickNames(row[picks.key]).join(', ') }] : []),
      ...(picture
        ? [
            {
              key: 'picture',
              header: 'PICTURE',
              value: (row) => (row.image_path ? 'Yes' : 'No picture'),
              render: (row) =>
                row.image_path ? (
                  <ClickableImage bucket={picture.bucket} path={row.image_path} alt={row.name} size={44} />
                ) : (
                  <span className="hint">No picture</span>
                ),
            },
          ]
        : []),
      ...(usage
        ? [
            {
              key: 'times_used',
              header: usage.header,
              width: 110,
              value: (row) => Number(used?.get(row.id)?.times_used ?? 0),
              render: (row) => {
                const item = used?.get(row.id)
                if (!item) return 0
                return (
                  <HoverCard
                    label={`${usage.label} ${row.name}`}
                    content={
                      <ul className="gist-list" data-used-tip>
                        {item.sample_nos.map((sampleNo) => (
                          <li key={sampleNo}>{sampleNo}</li>
                        ))}
                      </ul>
                    }
                  >
                    <span className="tip-text" data-times-used>
                      {item.times_used}
                    </span>
                  </HoverCard>
                )
              },
            },
          ]
        : []),
      {
        key: 'status',
        header: 'STATUS',
        value: (row) => (row.is_active ? 'Active' : 'Inactive'),
        render: (row) => <Badge on={row.is_active} onText="Active" offText="Inactive" />,
      },
      { key: 'entered_by', header: 'ENTERED BY', value: (row) => people?.get(row.created_by) ?? '' },
      {
        key: 'timestamp',
        header: 'TIMESTAMP',
        value: (row) => formatDateTime(row.created_at),
        sortValue: (row) => row.created_at,
      },
    ]
    if (isAdmin) {
      list.push({
        key: 'actions',
        header: '',
        width: 80,
        align: 'right',
        render: (row) => (
          <EditButton onClick={() => setEditing(row)} />
        ),
      })
    }
    return list
  // pickNames reads pickRows
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people, used, usage, isAdmin, picture, hash, extra, optional, choice, picks, pickRows, nameHeader])

  // The import template follows the list: its own heading for the name, the
  // extra text when there is one, and a note about pictures.
  const importFields = IMPORT_FIELDS.flatMap((field) => {
    if (field.header !== 'NAME') return [field]
    const nameField = {
      ...field,
      header: nameHeader,
      hint: picture ? `${field.hint} Its picture comes from PICTURE LINK, or is added afterwards by opening the ${singular}.` : field.hint,
    }
    return [
      nameField,
      ...(extra ? [{ header: extra.header, required: true, hint: `${extra.hint ?? ''} Each one can be used once.`.trim() }] : []),
      ...(optional ? [{ header: optional.header, required: false, hint: optional.hint ?? '' }] : []),
      ...(choice ? [{ header: choice.header, required: !choice.optional, hint: `${choice.options.map((item) => item.word).join(' or ')}.${choice.optional ? ' May be left blank.' : ''}` }] : []),
      ...(picks ? [{ header: picks.header, required: false, hint: `Optional. Names from the ${picks.label.toLowerCase()} list, with commas between them.` }] : []),
      ...(picture
        ? [
            {
              header: PICTURE_LINK,
              required: false,
              hint: 'Optional. A Google link to the picture, like https://lh3.googleusercontent.com/d/… or a Drive link, shared as "Anyone with the link". The picture is copied into the app when the row is imported. If it cannot be fetched, the row is not imported.',
            },
          ]
        : []),
    ]
  })

  return (
    <>
      <PageHead title={title} note={isAdmin ? null : 'Only people with authority All can add or change this list.'} />
      {error && (
        <p className="alert alert--error" role="alert">
          {friendlyError(error)}
        </p>
      )}
      <DataTable
        tableId={table}
        onRowClick={isAdmin ? setEditing : undefined}
        title={title}
        columns={columns}
        rows={rows}
        loading={loading}
        emptyText={`No ${singular} has been added yet.`}
        toolbar={
          isAdmin && (
            <div className="toolbar-actions">
              <ImportButton
                title={`Import ${title.toLowerCase()}`}
                templateTitle={title}
                fields={importFields}
                prepare={prepareImport}
                saveRecord={saveImported}
                onDone={reload}
              />
              <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
                Add {singular}
              </button>
            </div>
          )
        }
      />
      {editing && (
        <SimpleListForm
          table={table}
          singular={singular}
          picture={picture}
          hash={hash}
          extra={extra}
          optional={optional}
          choice={choice}
          picks={picks}
          pickRows={pickRows}
          nameLabel={nameLabel}
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
        />
      )}
    </>
  )
}

function SimpleListForm({ table, singular, picture, hash, extra, optional, choice, picks, pickRows = [], nameLabel, row, onClose, onSaved }) {
  const isNew = !row.id
  const [name, setName] = useState(row.name ?? '')
  const [extraValue, setExtraValue] = useState((extra && row[extra.key]) ?? '')
  const [optionalValue, setOptionalValue] = useState((optional && row[optional.key]) ?? '')
  const [picked, setPicked] = useState((choice && row[choice.key]) ?? null)
  const [ticked, setTicked] = useState((picks && row[picks.key]) ?? [])
  const [imagePath, setImagePath] = useState(row.image_path ?? null)
  const [imageFile, setImageFile] = useState(null)
  const [isActive, setIsActive] = useState(row.is_active ?? true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const dirty =
    name !== (row.name ?? '') ||
    extraValue !== ((extra && row[extra.key]) ?? '') ||
    isActive !== (row.is_active ?? true) ||
    picked !== ((choice && row[choice.key]) ?? null) ||
    JSON.stringify([...ticked].sort()) !== JSON.stringify([...((picks && row[picks.key]) ?? [])].sort()) ||
    optionalValue !== ((optional && row[optional.key]) ?? '') ||
    imageFile !== null ||
    imagePath !== (row.image_path ?? null)

  const save = async (event) => {
    event.preventDefault()
    // names are kept in capitals (the database does the same)
    const clean = (hash ? cleanTagName(name) : name.trim().replace(/\s+/g, ' ')).toUpperCase()
    if (!clean) return setError(`${nameLabel} is required.`)
    if (extra && !extraValue.trim()) return setError(`${extra.label} is required.`)
    const tidied = optional ? optional.tidy(optionalValue) : null
    if (tidied?.error) return setError(tidied.error)
    if (choice && !choice.optional && !picked) return setError(`Choose: ${choice.label.toLowerCase()}.`)
    if (picture && !imageFile && !imagePath) return setError('Add the picture.')
    setBusy(true)
    setError('')
    try {
      const values = { name: clean, is_active: isActive }
      if (extra) values[extra.key] = extraValue.trim()
      if (choice) values[choice.key] = picked
      if (picks) values[picks.key] = ticked
      if (optional) values[optional.key] = tidied.value
      if (picture) values.image_path = imageFile ? await uploadFile(picture.bucket, imageFile, picture.folder) : imagePath
      const { error: failure } = isNew
        ? await supabase.from(table).insert(values)
        : await supabase.from(table).update(values).eq('id', row.id)
      if (failure) throw failure
      notify(`${clean} ${isNew ? 'added' : 'saved'}.`)
      onSaved()
    } catch (failure) {
      setError(friendlyError(failure))
      setBusy(false)
    }
  }

  const formId = `${table}-form`

  return (
    <Modal
      title={isNew ? `Add ${singular}` : `Edit ${singular}`}
      onClose={onClose}
      dirty={dirty}
      width={440}
      footer={(requestClose) => (
        <>
          <button type="button" className="btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="submit" form={formId} className="btn btn--primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </>
      )}
    >
      <form id={formId} onSubmit={save}>
        <Field label={nameLabel} htmlFor={`${formId}-name`} required hint={hash ? 'With or without the # sign.' : null}>
          <input
            id={`${formId}-name`}
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        {extra && (
          <Field label={extra.label} htmlFor={`${formId}-${extra.key}`} required hint={extra.hint}>
            <input
              id={`${formId}-${extra.key}`}
              className="input"
              value={extraValue}
              onChange={(event) => setExtraValue(event.target.value)}
            />
          </Field>
        )}
        {optional && (
          <Field label={optional.label} htmlFor={`${formId}-${optional.key}`} hint={optional.hint}>
            <input id={`${formId}-${optional.key}`} className="input" value={optionalValue} onChange={(event) => setOptionalValue(event.target.value)} />
          </Field>
        )}
        {choice && (
          <Field label={choice.label} required={!choice.optional}>
            <div className="editor-compress" role="radiogroup" aria-label={choice.label}>
              {choice.optional && (
                <label className={`editor-preset ${picked === null ? 'editor-preset--on' : ''}`}>
                  <input type="radio" name={`${formId}-${choice.key}`} checked={picked === null} onChange={() => setPicked(null)} />
                  <span>Not said</span>
                </label>
              )}
              {choice.options.map((option) => (
                <label key={option.value} className={`editor-preset ${picked === option.value ? 'editor-preset--on' : ''}`}>
                  <input type="radio" name={`${formId}-${choice.key}`} checked={picked === option.value} onChange={() => setPicked(option.value)} />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </Field>
        )}
        {picks && (
          <Field label={picks.label} htmlFor={`${formId}-${picks.key}`} hint={picks.hint}>
            <PickList
              id={`${formId}-${picks.key}`}
              multiple
              options={pickRows
                .filter((item) => item.is_active || ticked.includes(item.id))
                .map((item) => ({ value: item.id, label: item.is_active ? item.name : `${item.name} (inactive)` }))
                .sort((a, b) => a.label.localeCompare(b.label))}
              value={ticked}
              onChange={setTicked}
              placeholder="Tick…"
            />
          </Field>
        )}
        {picture && (
          <Field label="Picture" required hint={`Shown wherever this ${singular} is picked.`}>
            <ImageUpload
              bucket={picture.bucket}
              path={imagePath}
              file={imageFile}
              alt={name || 'Picture'}
              size={96}
              onFileChange={setImageFile}
              onRemove={() => {
                setImageFile(null)
                setImagePath(null)
              }}
            />
          </Field>
        )}
        <Tick
          id={`${formId}-active`}
          label="Active"
          checked={isActive}
          onChange={setIsActive}
          hint="Inactive items stay on old records but no longer appear in pick-lists."
        />
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
