import records from '../../server/authorized-emails.json'

export const MAX_WORK_DAYS = 15

export type AuthorizedEmail = {
  email: string
  status: string
  unit: string
}

export const AUTHORIZED_EMAILS: AuthorizedEmail[] = records

const allowed = new Set(AUTHORIZED_EMAILS.map((record) => record.email))

const byEmail = new Map<string, AuthorizedEmail[]>()
for (const record of AUTHORIZED_EMAILS) {
  const key = record.email.trim().toLowerCase()
  const list = byEmail.get(key)
  if (list) list.push(record)
  else byEmail.set(key, [record])
}

export type EmailSelection = {
  email: string
  unit: string | null
  status: string | null
}

export function isAllowedEmail(email: string) {
  return allowed.has(email.trim().toLowerCase())
}

export function recordsForEmail(email: string) {
  return byEmail.get(email.trim().toLowerCase())?.slice() ?? []
}

export function distinctUnits(email: string) {
  const units: string[] = []
  const seen = new Set<string>()
  for (const record of recordsForEmail(email)) {
    if (seen.has(record.unit)) continue
    seen.add(record.unit)
    units.push(record.unit)
  }
  return units
}

export function sharedStatus(records: readonly Pick<AuthorizedEmail, 'status'>[]) {
  if (records.length === 0) return null
  const status = records[0].status
  return records.every((record) => record.status === status) ? status : null
}

export function statusForUnit(email: string, unit: string) {
  return sharedStatus(recordsForEmail(email).filter((record) => record.unit === unit))
}

/**
 * Un solo departamento se llena solo.
 * Con más de uno, la unidad queda vacía para que la persona la elija.
 * `ambiguous` es un departamento con varios estatus y sin fila elegida.
 */
export function selectionForEmail(
  email: string,
  preferred?: Pick<AuthorizedEmail, 'unit' | 'status'> | null,
): EmailSelection | 'ambiguous' | null {
  const records = recordsForEmail(email)
  if (records.length === 0) return null
  if (distinctUnits(email).length > 1) {
    return {
      email: records[0].email,
      unit: null,
      status: sharedStatus(records),
    }
  }
  if (records.length === 1) {
    return {
      email: records[0].email,
      unit: records[0].unit,
      status: records[0].status,
    }
  }
  if (
    preferred &&
    records.some((record) => record.unit === preferred.unit && record.status === preferred.status)
  ) {
    return {
      email: records[0].email,
      unit: preferred.unit,
      status: preferred.status,
    }
  }
  return 'ambiguous'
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
