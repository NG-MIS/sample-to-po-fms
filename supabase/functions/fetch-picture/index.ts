// Fetches one picture from a Google link and hands it back to the app.
// Used by the import of a master with pictures (Mumbai samples) when the browser itself is
// not allowed to read the link. It stores nothing: the app compresses and stores the picture.
//
// Who: only a signed-in person with authority All (the people who may import).
// What: only https links on Google's picture and Drive addresses, only pictures, up to 25 MB.

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const MAX_BYTES = 25 * 1024 * 1024
const MAX_HOPS = 5

const allowedHost = (host: string) =>
  host === 'googleusercontent.com' || host.endsWith('.googleusercontent.com') || host === 'drive.google.com' || host === 'drive.usercontent.google.com'

const reply = (status: number, message: string) =>
  new Response(JSON.stringify({ error: message }), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return reply(405, 'Only POST is accepted')

  const base = Deno.env.get('SUPABASE_URL') ?? ''
  const key = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const authorization = req.headers.get('Authorization') ?? ''
  if (!authorization.toLowerCase().startsWith('bearer ')) return reply(401, 'You are not signed in')

  // who is asking: the signed-in person, read with their own sign-in
  const who = await fetch(`${base}/auth/v1/user`, { headers: { apikey: key, Authorization: authorization } })
  if (!who.ok) return reply(401, 'You are not signed in')
  const user = await who.json()
  if (!user?.id) return reply(401, 'You are not signed in')
  const people = await fetch(
    `${base}/rest/v1/app_users?auth_user_id=eq.${encodeURIComponent(user.id)}&select=authority,is_active,can_sign_in`,
    { headers: { apikey: key, Authorization: authorization } },
  )
  const rows = people.ok ? await people.json() : []
  const person = Array.isArray(rows) ? rows[0] : null
  if (!person || person.authority !== 'all' || !person.is_active || !person.can_sign_in) {
    return reply(403, 'Only a person with authority All can fetch pictures for an import')
  }

  let link = ''
  try {
    link = String((await req.json())?.url ?? '')
  } catch {
    return reply(400, 'No link was given')
  }

  // follow the link, one step at a time, never leaving Google's addresses
  let response: Response | null = null
  for (let hop = 0; hop <= MAX_HOPS; hop += 1) {
    let url: URL
    try {
      url = new URL(link)
    } catch {
      return reply(400, 'This is not a link')
    }
    if (url.protocol !== 'https:' || !allowedHost(url.hostname.toLowerCase())) {
      return reply(400, 'Only Google picture or Drive links can be fetched')
    }
    const step = await fetch(url, { redirect: 'manual' })
    if (step.status >= 300 && step.status < 400 && step.headers.get('location')) {
      link = new URL(step.headers.get('location') as string, url).toString()
      await step.body?.cancel()
      continue
    }
    response = step
    break
  }
  if (!response) return reply(502, 'The link sends on too many times')
  if (!response.ok) {
    await response.body?.cancel()
    return reply(502, `Google answered ${response.status} for this link. Check it is shared as "Anyone with the link"`)
  }
  const type = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
  if (!type.startsWith('image/')) {
    await response.body?.cancel()
    return reply(415, 'The link did not give a picture. Check it is shared as "Anyone with the link"')
  }
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (bytes.byteLength > MAX_BYTES) return reply(413, 'The picture is larger than 25 MB')
  return new Response(bytes, { status: 200, headers: { ...cors, 'Content-Type': type, 'Cache-Control': 'no-store' } })
})
