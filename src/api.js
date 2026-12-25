let owner = ''
export async function api(path, body) {
  const res = await fetch(
    '/api/' + path,
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Book-User': owner },
          body: JSON.stringify(body),
        }
      : { cache: 'no-store', headers: { 'X-Book-User': owner } },
  )
  const data = await res.json()
  if (!res.ok) {
    if (owner && [401, 403].includes(res.status)) location.reload()
    throw Object.assign(new Error(data.error), { status: res.status })
  }
  if (path === 'book') {
    if (owner && owner !== data.user.id) {
      location.reload()
      throw Error('登入帳號已變更')
    }
    owner = data.user.id
  }
  return data
}
