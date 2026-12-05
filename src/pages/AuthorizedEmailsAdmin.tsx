import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { Pagination, paginate } from '../components/Pagination'
import {
  deleteAuthorizedEmailAccount,
  listManagedAuthorizedEmails,
  syncAuthorizedEmailAccount,
  type ManagedAuthorizedEmail,
} from '../services/authorizedEmails'

const PAGE_SIZE = 10

const STATUS_OPTIONS = [
  'Propietario',
  'Administrador',
  'Fam. Aut.',
  'Mantenimiento',
  'Asistente',
  'RLP',
  'Amancay',
  'Otro',
] as const

type AssignmentDraft = {
  key: string
  id?: string
  unit: string
  status: string
}

type Draft = {
  email: string
  previousEmail: string | null
  assignments: AssignmentDraft[]
}

type EmailGroup = {
  email: string
  items: ManagedAuthorizedEmail[]
}

function newAssignment(partial?: Partial<AssignmentDraft>): AssignmentDraft {
  return {
    key: partial?.key || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    id: partial?.id,
    unit: partial?.unit || '',
    status: partial?.status || 'Propietario',
  }
}

const EMPTY: Draft = {
  email: '',
  previousEmail: null,
  assignments: [newAssignment()],
}

function groupByEmail(items: ManagedAuthorizedEmail[]): EmailGroup[] {
  const map = new Map<string, ManagedAuthorizedEmail[]>()
  for (const item of items) {
    const list = map.get(item.email)
    if (list) list.push(item)
    else map.set(item.email, [item])
  }
  return [...map.entries()]
    .map(([email, rows]) => ({
      email,
      items: rows
        .slice()
        .sort(
          (a, b) =>
            a.unit.localeCompare(b.unit, 'es', { numeric: true }) ||
            a.status.localeCompare(b.status, 'es'),
        ),
    }))
    .sort((a, b) => a.email.localeCompare(b.email))
}

export function AuthorizedEmailsAdmin() {
  const [items, setItems] = useState<ManagedAuthorizedEmail[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [editingEmail, setEditingEmail] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const groups = useMemo(() => groupByEmail(items), [items])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return groups
    return groups.filter(
      (group) =>
        group.email.includes(q) ||
        group.items.some(
          (item) =>
            item.unit.toLowerCase().includes(q) || item.status.toLowerCase().includes(q),
        ),
    )
  }, [groups, query])

  const { page: safePage, slice } = useMemo(
    () => paginate(filtered, page, PAGE_SIZE),
    [filtered, page],
  )

  useEffect(() => {
    setPage(1)
  }, [query])

  useEffect(() => {
    if (page !== safePage) setPage(safePage)
  }, [page, safePage])

  async function refresh() {
    setLoadError('')
    try {
      const next = await listManagedAuthorizedEmails()
      setItems(next)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Error al cargar')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  function openCreate() {
    setEditingEmail(null)
    setCreating(true)
    setDraft({
      email: '',
      previousEmail: null,
      assignments: [newAssignment()],
    })
    setFormError('')
  }

  function openEdit(group: EmailGroup) {
    setCreating(false)
    setEditingEmail(group.email)
    setDraft({
      email: group.email,
      previousEmail: group.email,
      assignments: group.items.map((item) =>
        newAssignment({ id: item.id, unit: item.unit, status: item.status }),
      ),
    })
    setFormError('')
  }

  function closeForm() {
    setCreating(false)
    setEditingEmail(null)
    setDraft(EMPTY)
    setFormError('')
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      const assignments = draft.assignments
        .map((item) => ({
          id: item.id,
          unit: item.unit.trim(),
          status: item.status.trim(),
        }))
        .filter((item) => item.unit && item.status)

      if (assignments.length === 0) {
        setFormError('Agrega al menos una unidad')
        setSaving(false)
        return
      }

      await syncAuthorizedEmailAccount({
        email: draft.email.trim(),
        previousEmail: draft.previousEmail || undefined,
        assignments,
      })
      closeForm()
      await refresh()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(group: EmailGroup) {
    const units = group.items.map((item) => item.unit).join(', ')
    if (!confirm(`¿Eliminar ${group.email} y sus unidades (${units})?`)) return
    try {
      await deleteAuthorizedEmailAccount(group.email)
      if (editingEmail === group.email) closeForm()
      await refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'No se pudo eliminar')
    }
  }

  const showForm = creating || !!editingEmail

  return (
    <section className="ae">
      <div className="ad-intro">
        <h1>Correos autorizados</h1>
        <p>Agrega, edita o elimina correos, estatus y departamentos del residencial.</p>
      </div>

      <div className="ae-toolbar">
        <label className="ad-search">
          <Search size={17} />
          <input
            type="search"
            placeholder="Buscar correo, unidad o estatus…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <button type="button" className="ad-btn ad-btn-ok ae-add" onClick={openCreate}>
          <Plus size={16} />
          Nuevo
        </button>
      </div>

      {loadError && (
        <div className="alert alert-error" role="alert">
          {loadError}
        </div>
      )}

      <div className="ae-workspace">
        <div className="ad-list-panel ae-list-panel">
          <div className="ae-list-head desktop-only">
            <span>Correo</span>
            <span>Unidades</span>
            <span />
          </div>

          {loading ? (
            <div className="ad-empty">
              <p>Cargando correos…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="ad-empty">
              <p>No hay correos para mostrar</p>
              <span>Prueba otra búsqueda o agrega un registro nuevo.</span>
            </div>
          ) : (
            <>
              <div className="ad-list ae-list">
                {slice.map((group) => (
                  <div
                    key={group.email}
                    className={`ae-row ae-row-group${editingEmail === group.email ? ' selected' : ''}`}
                  >
                    <div className="ae-row-main">
                      <strong className="ae-row-email">{group.email}</strong>
                      <div className="ae-chips">
                        {group.items.map((item) => (
                          <span key={item.id} className="ae-chip">
                            {item.unit}
                            <em>{item.status}</em>
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="ae-row-units desktop-only">
                      <div className="ae-chips">
                        {group.items.map((item) => (
                          <span key={item.id} className="ae-chip">
                            {item.unit}
                            <em>{item.status}</em>
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="ae-row-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Editar"
                        onClick={() => openEdit(group)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Eliminar"
                        onClick={() => void handleDelete(group)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <Pagination
                page={safePage}
                pageSize={PAGE_SIZE}
                total={filtered.length}
                onChange={setPage}
                label="correos"
              />
            </>
          )}
        </div>

        <aside className={`ad-detail desktop-panel${showForm ? '' : ' ae-detail-empty'}`}>
          {showForm ? (
            <EmailForm
              title={editingEmail ? 'Editar correo' : 'Nuevo correo'}
              draft={draft}
              error={formError}
              saving={saving}
              onChange={setDraft}
              onClose={closeForm}
              onSave={handleSave}
            />
          ) : (
            <div className="ad-empty compact">
              <p>Selecciona un correo</p>
              <span>O pulsa Nuevo para agregar uno con una o varias unidades.</span>
            </div>
          )}
        </aside>
      </div>

      {showForm && (
        <div className="sheet-root mobile-only" role="dialog" aria-modal="true">
          <button
            type="button"
            className="sheet-backdrop"
            aria-label="Cerrar formulario"
            onClick={closeForm}
          />
          <div className="sheet-panel animate-sheet">
            <div className="sheet-handle" aria-hidden="true" />
            <div className="sheet-toolbar">
              <h3>{editingEmail ? 'Editar' : 'Nuevo'}</h3>
              <button type="button" className="icon-btn" aria-label="Cerrar" onClick={closeForm}>
                <X size={20} />
              </button>
            </div>
            <div className="sheet-body">
              <EmailForm
                title={editingEmail ? 'Editar correo' : 'Nuevo correo'}
                draft={draft}
                error={formError}
                saving={saving}
                onChange={setDraft}
                onClose={closeForm}
                onSave={handleSave}
                compact
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function EmailForm({
  title,
  draft,
  error,
  saving,
  compact,
  onChange,
  onClose,
  onSave,
}: {
  title: string
  draft: Draft
  error: string
  saving: boolean
  compact?: boolean
  onChange: (next: Draft) => void
  onClose: () => void
  onSave: (event: FormEvent) => void
}) {
  function updateAssignment(key: string, patch: Partial<AssignmentDraft>) {
    onChange({
      ...draft,
      assignments: draft.assignments.map((item) =>
        item.key === key ? { ...item, ...patch } : item,
      ),
    })
  }

  function removeAssignment(key: string) {
    if (draft.assignments.length <= 1) return
    onChange({
      ...draft,
      assignments: draft.assignments.filter((item) => item.key !== key),
    })
  }

  function addAssignment() {
    onChange({
      ...draft,
      assignments: [...draft.assignments, newAssignment()],
    })
  }

  return (
    <form className="ae-form" onSubmit={onSave}>
      {!compact && (
        <div className="ad-detail-head">
          <div>
            <p className="ad-eyebrow">Directorio</p>
            <h2>{title}</h2>
          </div>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
      )}

      <label className="ae-field">
        <span>Correo</span>
        <input
          type="email"
          required
          autoComplete="off"
          value={draft.email}
          onChange={(e) => onChange({ ...draft, email: e.target.value })}
          placeholder="correo@ejemplo.com"
        />
      </label>

      <div className="ae-assignments">
        <div className="ae-assignments-head">
          <span>Unidades</span>
          <button type="button" className="ae-link-btn" onClick={addAssignment}>
            <Plus size={14} />
            Agregar unidad
          </button>
        </div>

        {draft.assignments.map((item, index) => (
          <div key={item.key} className="ae-assignment">
            <label className="ae-field">
              <span>Unidad {index + 1}</span>
              <input
                type="text"
                required
                value={item.unit}
                onChange={(e) => updateAssignment(item.key, { unit: e.target.value })}
                placeholder="1DF1"
              />
            </label>
            <label className="ae-field">
              <span>Estatus</span>
              <select
                required
                value={item.status}
                onChange={(e) => updateAssignment(item.key, { status: e.target.value })}
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
                {!STATUS_OPTIONS.includes(item.status as (typeof STATUS_OPTIONS)[number]) &&
                  item.status && <option value={item.status}>{item.status}</option>}
              </select>
            </label>
            <button
              type="button"
              className="icon-btn ae-assignment-remove"
              aria-label="Quitar unidad"
              disabled={draft.assignments.length <= 1}
              onClick={() => removeAssignment(item.key)}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="ad-detail-actions">
        <button type="button" className="ad-btn ad-btn-mute" onClick={onClose} disabled={saving}>
          Cancelar
        </button>
        <button type="submit" className="ad-btn ad-btn-ok" disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}
