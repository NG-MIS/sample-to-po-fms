import { quickCompress } from './imageEdit.js'
import { uploadFile } from './images.js'
import { supabase, supabaseKey, supabaseUrl } from './supabase.js'

// Picture links in an import file: a Google link is typed in the file, and the import
// fetches the picture once, compresses it and keeps the app's own copy.

const NOT_A_PICTURE = 'The link did not give a picture. Check that the file is shared as "Anyone with the link".'

// A Google link as typed, made ready to fetch: { value } (null when left empty) or { error }.
// A Drive link of any usual shape becomes the direct picture link of that file.
export function tidyPictureLink(typed) {
  const text = (typed ?? '').trim()
  if (!text) return { value: null }
  let url
  try {
    url = new URL(text)
  } catch {
    return { error: 'PICTURE LINK is not a link. It must start with https://' }
  }
  const host = url.hostname.toLowerCase()
  if (url.protocol !== 'https:') return { error: 'PICTURE LINK must start with https://' }
  if (host === 'googleusercontent.com' || host.endsWith('.googleusercontent.com')) return { value: url.toString() }
  if (host === 'drive.google.com' || host === 'drive.usercontent.google.com' || host === 'docs.google.com') {
    const id = url.pathname.match(/\/d\/([\w-]{10,})/)?.[1] ?? url.searchParams.get('id')
    if (!id || !/^[\w-]{10,}$/.test(id)) return { error: 'PICTURE LINK is a Drive link without a file in it.' }
    return { value: `https://lh3.googleusercontent.com/d/${id}` }
  }
  return { error: 'PICTURE LINK must be a Google link (lh3.googleusercontent.com or drive.google.com).' }
}

// The picture behind a link, as a file. The browser reads it directly when Google lets it;
// otherwise the app's own fetcher reads it.
async function readPicture(link) {
  try {
    const response = await fetch(link, { credentials: 'omit', referrerPolicy: 'no-referrer' })
    if (response.ok) {
      const blob = await response.blob()
      if (blob.type.startsWith('image/')) return blob
    }
  } catch {
    // not readable from the browser: the fetcher is tried next
  }
  const { data: auth } = await supabase.auth.getSession()
  let response
  try {
    response = await fetch(`${supabaseUrl}/functions/v1/fetch-picture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: supabaseKey, Authorization: `Bearer ${auth.session?.access_token ?? ''}` },
      body: JSON.stringify({ url: link }),
    })
  } catch {
    throw new Error('The picture could not be fetched from its link. Check the internet connection and try again.')
  }
  if (!response.ok) {
    const message = await response.json().then((body) => body?.error ?? body?.message ?? '').catch(() => '')
    throw new Error(message || 'The picture could not be fetched from its link. Try again, or add the picture by hand.')
  }
  const blob = await response.blob()
  if (!blob.type.startsWith('image/')) throw new Error(NOT_A_PICTURE)
  return blob
}

// Fetches the picture of a link, compresses it like any uploaded picture and stores it.
// Gives back where it was stored.
export async function storePictureFromLink(bucket, folder, link) {
  const blob = await readPicture(link)
  let file
  try {
    file = await quickCompress(new File([blob], 'picture', { type: blob.type }))
  } catch {
    throw new Error(NOT_A_PICTURE)
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error(NOT_A_PICTURE)
  return uploadFile(bucket, file, folder)
}
