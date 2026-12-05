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
