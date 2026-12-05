import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { syncRecords } from './accessRules.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data')
const FILE = path.join(DATA_DIR, 'authorized-emails.json')
const SEED = path.join(here, 'authorized-emails.json')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function normalizeRecord(record, id = record?.id) {
  return {
    id: String(id || randomUUID()),
    email: String(record?.email || '')
      .trim()
      .toLowerCase(),
    status: String(record?.status || '').trim(),
    unit: String(record?.unit || '').trim(),
  }
}

function validateRecord(record, { requireId = false } = {}) {
  const next = normalizeRecord(record, requireId ? record?.id : record?.id || randomUUID())
  if (requireId && !String(record?.id || '').trim()) {
    const err = new Error('Falta el id del registro')
    err.status = 400
    throw err
  }
  if (!EMAIL_RE.test(next.email)) {
    const err = new Error('Correo no válido')
    err.status = 400
    throw err
  }
  if (!next.status) {
    const err = new Error('El estatus es obligatorio')
    err.status = 400
    throw err
  }
  if (!next.unit) {
    const err = new Error('La unidad es obligatoria')
    err.status = 400
    throw err
  }
  return next
}

function sameAssignment(a, b) {
  return a.email === b.email && a.unit === b.unit && a.status === b.status
}

function assertUnique(items, candidate, exceptId = null) {
  const clash = items.find(
    (item) => item.id !== exceptId && sameAssignment(item, candidate),
  )
  if (clash) {
    const err = new Error('Ya existe ese correo con la misma unidad y estatus')
    err.status = 409
    throw err
  }
}

function readSeed() {
  const data = JSON.parse(readFileSync(SEED, 'utf8'))
  if (!Array.isArray(data)) throw new Error('Semilla de correos inválida')
  return data.map((record) => normalizeRecord(record))
}

async function ensure() {
  await mkdir(DATA_DIR, { recursive: true })
  try {
    await readFile(FILE, 'utf8')
  } catch (err) {
    if (err?.code !== 'ENOENT') throw err
    await writeFile(FILE, JSON.stringify(readSeed(), null, 2), 'utf8')
  }
}

async function readAll() {
  await ensure()
  try {
    const raw = await readFile(FILE, 'utf8')
    const data = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    return data.map((record) => normalizeRecord(record, record.id || randomUUID()))
  } catch {
    return []
  }
}

async function writeAll(items) {
  await ensure()
  const normalized = items.map((record) => normalizeRecord(record, record.id))
  const tmp = `${FILE}.${process.pid}.tmp`
  await writeFile(tmp, JSON.stringify(normalized, null, 2), 'utf8')
  await rename(tmp, FILE)
  syncRecords(normalized)
  return normalized
}

export async function initAuthorizedEmails() {
  const items = await readAll()
  // Reescribe si faltaban ids en un archivo viejo
  const missingIds = items.some((item) => !item.id)
  const next = missingIds ? await writeAll(items) : items
  syncRecords(next)
  return next
}

export async function listAuthorizedEmails() {
  return readAll()
}

export async function createAuthorizedEmail(payload) {
  const all = await readAll()
  const next = validateRecord(payload)
  assertUnique(all, next)
  all.push(next)
  all.sort((a, b) => a.email.localeCompare(b.email) || a.unit.localeCompare(b.unit))
  await writeAll(all)
  return next
}

export async function updateAuthorizedEmail(id, payload) {
  const all = await readAll()
  const index = all.findIndex((item) => item.id === id)
  if (index === -1) return null
  const next = validateRecord({ ...all[index], ...payload, id }, { requireId: true })
  assertUnique(all, next, id)
  all[index] = next
  all.sort((a, b) => a.email.localeCompare(b.email) || a.unit.localeCompare(b.unit))
  await writeAll(all)
  return next
}

export async function removeAuthorizedEmail(id) {
  const all = await readAll()
  const next = all.filter((item) => item.id !== id)
  if (next.length === all.length) return false
  await writeAll(next)
  return true
}

/**
 * Reemplaza todas las unidades de un correo (alta, edición y bajas en un solo paso).
 * `previousEmail` sirve cuando se cambia el correo de un registro existente.
 */
export async function syncAuthorizedEmailAccount(payload) {
  const email = String(payload?.email || '')
    .trim()
    .toLowerCase()
  const previousEmail = String(payload?.previousEmail || email)
    .trim()
    .toLowerCase()
  const rawAssignments = Array.isArray(payload?.assignments) ? payload.assignments : []

  if (!EMAIL_RE.test(email)) {
    const err = new Error('Correo no válido')
    err.status = 400
    throw err
  }
  if (rawAssignments.length === 0) {
    const err = new Error('Agrega al menos una unidad')
    err.status = 400
    throw err
  }

  const assignments = rawAssignments.map((item) =>
    validateRecord({
      id: item?.id,
      email,
      unit: item?.unit,
      status: item?.status,
    }),
  )

  const seen = new Set()
  for (const item of assignments) {
    const key = `${item.unit}|${item.status}`
    if (seen.has(key)) {
      const err = new Error('Hay unidades duplicadas con el mismo estatus')
      err.status = 409
      throw err
    }
    seen.add(key)
  }

  const all = await readAll()
  const keepIds = new Set(assignments.map((item) => item.id).filter(Boolean))
  const withoutAccount = all.filter((item) => {
    if (item.email === previousEmail || item.email === email) {
      return keepIds.has(item.id)
    }
    return true
  })

  for (const item of assignments) {
    assertUnique(withoutAccount, item, item.id)
  }

  const byId = new Map(withoutAccount.map((item) => [item.id, item]))
  for (const item of assignments) {
    byId.set(item.id, item)
  }

  const next = [...byId.values()].sort(
    (a, b) => a.email.localeCompare(b.email) || a.unit.localeCompare(b.unit),
  )
  await writeAll(next)
  return next.filter((item) => item.email === email)
}

export async function removeAuthorizedEmailAccount(email) {
  const needle = String(email || '')
    .trim()
    .toLowerCase()
  if (!needle) {
    const err = new Error('Correo no válido')
    err.status = 400
    throw err
  }
  const all = await readAll()
  const next = all.filter((item) => item.email !== needle)
  if (next.length === all.length) return false
  await writeAll(next)
  return true
}
