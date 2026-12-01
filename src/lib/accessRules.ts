import records from '../../server/authorized-emails.json'

export const MAX_WORK_DAYS = 15

export type AuthorizedEmail = {
  email: string
  status: string
  unit: string
}

export const AUTHORIZED_EMAILS: AuthorizedEmail[] = records

const allowed = new Set(AUTHORIZED_EMAILS.map((record) => record.email))

export function isAllowedEmail(email: string) {
  return allowed.has(email.trim().toLowerCase())
}

export function recordsForEmail(email: string) {
  const needle = email.trim().toLowerCase()
  return AUTHORIZED_EMAILS.filter((record) => record.email === needle)
}

/** La unidad y el estatus tienen que ser los de una fila de ese correo. */
export function isAuthorizedAssignment(email: string, unit: string, status: string) {
  const needle = email.trim().toLowerCase()
  const unitValue = unit.trim()
  const statusValue = status.trim()
  return AUTHORIZED_EMAILS.some(
    (record) =>
      record.email === needle && record.unit === unitValue && record.status === statusValue,
  )
}

export function parseIsoDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return date
}

/** Días de trabajo contando el inicio y el fin. El mismo día cuenta como 1. */
export function inclusiveDays(start: string, end: string): number | null {
  const from = parseIsoDate(start)
  const to = parseIsoDate(end)
  if (!from || !to) return null
  return Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1
}

export function addIsoDays(iso: string, days: number): string | null {
  const date = parseIsoDate(iso)
  if (!date) return null
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
