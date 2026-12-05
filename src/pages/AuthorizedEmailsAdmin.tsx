import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import {
  createAuthorizedEmail,
  deleteAuthorizedEmail,
  listManagedAuthorizedEmails,
  updateAuthorizedEmail,
  type ManagedAuthorizedEmail,
} from '../services/authorizedEmails'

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

type Draft = {
  email: string
  status: string
  unit: string
}

const EMPTY: Draft = { email: '', status: 'Propietario', unit: '' }

export function AuthorizedEmailsAdmin() {
  const [items, setItems] = useState<ManagedAuthorizedEmail[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<ManagedAuthorizedEmail | null>(null)
  const [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (item) =>
        item.email.includes(q) ||
        item.unit.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q),
    )
  }, [items, query])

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
    setEditing(null)
    setCreating(true)
    setDraft(EMPTY)
    setFormError('')
  }

  function openEdit(item: ManagedAuthorizedEmail) {
    setCreating(false)
    setEditing(item)
    setDraft({ email: item.email, status: item.status, unit: item.unit })
    setFormError('')
  }

  function closeForm() {
    setCreating(false)
    setEditing(null)
    setDraft(EMPTY)
    setFormError('')
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      if (editing) {
        await updateAuthorizedEmail(editing.id, draft)
      } else {
        await createAuthorizedEmail(draft)
      }
      closeForm()
      await refresh()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item: ManagedAuthorizedEmail) {
    if (!confirm(`¿Eliminar ${item.email} · ${item.unit}?`)) return
    try {
      await deleteAuthorizedEmail(item.id)
      if (editing?.id === item.id) closeForm()
      await refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'No se pudo eliminar')
    }
  }

  const showForm = creating || !!editing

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
        <div className="ad-list-panel">
          <div className="ae-list-head desktop-only">
            <span>Correo</span>
            <span>Unidad</span>
            <span>Estatus</span>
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
            <div className="ad-list">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className={`ae-row${editing?.id === item.id ? ' selected' : ''}`}
                >
                  <div className="ae-row-main">
                    <strong className="ae-row-email">{item.email}</strong>
                    <span className="ae-row-meta">
                      {item.unit} · {item.status}
                    </span>
                  </div>
                  <span className="ae-row-unit desktop-only">{item.unit}</span>
                  <span className="ae-row-status desktop-only">{item.status}</span>
                  <div className="ae-row-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Editar"
                      onClick={() => openEdit(item)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Eliminar"
                      onClick={() => void handleDelete(item)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className={`ad-detail desktop-panel${showForm ? '' : ' ae-detail-empty'}`}>
          {showForm ? (
            <EmailForm
              title={editing ? 'Editar registro' : 'Nuevo registro'}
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
              <span>O pulsa Nuevo para agregar uno.</span>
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
              <h3>{editing ? 'Editar' : 'Nuevo'}</h3>
              <button type="button" className="icon-btn" aria-label="Cerrar" onClick={closeForm}>
                <X size={20} />
              </button>
            </div>
            <div className="sheet-body">
              <EmailForm
                title={editing ? 'Editar registro' : 'Nuevo registro'}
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

      <label className="ae-field">
        <span>Unidad / Departamento</span>
        <input
          type="text"
          required
          value={draft.unit}
          onChange={(e) => onChange({ ...draft, unit: e.target.value })}
          placeholder="1DF1"
        />
      </label>

      <label className="ae-field">
        <span>Estatus</span>
        <select
          required
          value={draft.status}
          onChange={(e) => onChange({ ...draft, status: e.target.value })}
        >
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
          {!STATUS_OPTIONS.includes(draft.status as (typeof STATUS_OPTIONS)[number]) &&
            draft.status && <option value={draft.status}>{draft.status}</option>}
        </select>
      </label>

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
