import { setAuthorizedEmails, type AuthorizedEmail } from '../lib/accessRules'
import { getAdminToken, setAdminSession } from './submissions'

export type ManagedAuthorizedEmail = AuthorizedEmail & { id: string }

function authHeaders(): HeadersInit {
  const token = getAdminToken()
  return token
    ? { Authorization: `Bearer ${token}`, Accept: 'application/json' }
    : { Accept: 'application/json' }
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string }
    if (data?.error) return data.error
  } catch {
    /* ignore */
  }
  return `Error ${res.status}`
}

function assertSession(res: Response) {
  if (res.status === 401) {
    setAdminSession(null, null)
    throw new Error('Sesión expirada')
  }
}

export async function loadAuthorizedEmails(): Promise<AuthorizedEmail[]> {
  const res = await fetch('/api/authorized-emails', {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new Error(await parseError(res))
  const items = (await res.json()) as AuthorizedEmail[]
  setAuthorizedEmails(items)
  return items
}

export async function listManagedAuthorizedEmails(): Promise<ManagedAuthorizedEmail[]> {
  const res = await fetch('/api/authorized-emails', { headers: authHeaders() })
  assertSession(res)
  if (!res.ok) throw new Error(await parseError(res))
  const items = (await res.json()) as ManagedAuthorizedEmail[]
  setAuthorizedEmails(items)
  return items
}

export async function createAuthorizedEmail(payload: {
  email: string
  status: string
  unit: string
}): Promise<ManagedAuthorizedEmail> {
  const res = await fetch('/api/authorized-emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
    },
    body: JSON.stringify(payload),
  })
  assertSession(res)
  if (!res.ok) throw new Error(await parseError(res))
  return (await res.json()) as ManagedAuthorizedEmail
}

export async function updateAuthorizedEmail(
  id: string,
  payload: { email: string; status: string; unit: string },
): Promise<ManagedAuthorizedEmail> {
  const res = await fetch(`/api/authorized-emails/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
    },
    body: JSON.stringify(payload),
  })
  assertSession(res)
  if (!res.ok) throw new Error(await parseError(res))
  return (await res.json()) as ManagedAuthorizedEmail
}

export async function deleteAuthorizedEmail(id: string): Promise<void> {
  const res = await fetch(`/api/authorized-emails/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  assertSession(res)
  if (!res.ok) throw new Error(await parseError(res))
}

export async function syncAuthorizedEmailAccount(payload: {
  email: string
  previousEmail?: string
  assignments: { id?: string; unit: string; status: string }[]
}): Promise<ManagedAuthorizedEmail[]> {
  const res = await fetch('/api/authorized-emails/account', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
    },
    body: JSON.stringify(payload),
  })
  assertSession(res)
  if (!res.ok) throw new Error(await parseError(res))
  return (await res.json()) as ManagedAuthorizedEmail[]
}

export async function deleteAuthorizedEmailAccount(email: string): Promise<void> {
  const res = await fetch(`/api/authorized-emails/account/${encodeURIComponent(email)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  assertSession(res)
  if (!res.ok) throw new Error(await parseError(res))
}
