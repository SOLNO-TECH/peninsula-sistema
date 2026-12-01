import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

function loadRecords() {
  const candidates = [
    path.join(here, 'authorized-emails.json'),
    path.join(here, '../src/data/authorized-emails.json'),
  ]
  for (const file of candidates) {
    try {
      const data = JSON.parse(readFileSync(file, 'utf8'))
      if (!Array.isArray(data)) throw new Error('Lista de correos inválida')
      return data
    } catch (err) {
      if (err && err.code === 'ENOENT') continue
      throw err
    }
  }
  throw new Error('No se encontró la lista de correos autorizados')
}

const records = loadRecords().map((record) => ({
  email: String(record.email || '').trim().toLowerCase(),
  status: String(record.status || '').trim(),
  unit: String(record.unit || '').trim(),
}))

const allowed = new Set(records.map((record) => record.email))

export const MAX_WORK_DAYS = 15

export function isAllowedEmail(email) {
  return allowed.has(String(email || '').trim().toLowerCase())
}

export function isAuthorizedAssignment(email, unit, status) {
  const needle = String(email || '').trim().toLowerCase()
  const unitValue = String(unit || '').trim()
  const statusValue = String(status || '').trim()
  return records.some(
    (record) =>
      record.email === needle && record.unit === unitValue && record.status === statusValue,
  )
}

export function parseIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''))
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

export function inclusiveDays(start, end) {
  const from = parseIsoDate(start)
  const to = parseIsoDate(end)
  if (!from || !to) return null
  return Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1
}

export function accessError(submission) {
  if (!isAllowedEmail(submission.email)) {
    return 'El correo no está autorizado. Elige uno de la lista del residencial.'
  }
  if (
    !isAuthorizedAssignment(submission.email, submission.departamento, submission.autorizado)
  ) {
    return 'La unidad y el estatus no coinciden con ese correo.'
  }
  const days = inclusiveDays(submission.fechaInicio, submission.fechaFin)
  if (days == null) return 'Las fechas no son válidas.'
  if (days < 1) return 'La fecha fin no puede ser anterior al inicio.'
  if (days > MAX_WORK_DAYS) return 'El periodo no puede ser mayor a 15 días.'
  return null
}
