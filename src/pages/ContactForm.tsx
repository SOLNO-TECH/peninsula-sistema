import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { InputField, SelectField, TextAreaField } from '../components/FormField'
import { EmailPicker } from '../components/EmailPicker'
import { loadAuthorizedEmails } from '../services/authorizedEmails'
import { addSubmission } from '../services/submissions'
import { sendSubmissionEmail } from '../services/email'
import {
  IconBuilding,
  IconBriefcase,
  IconUsers,
  IconUser,
  IconMail,
  IconPhone,
  IconCalendar,
  IconClipboard,
  IconSend,
  IconReset,
  IconCheck,
  IconDoor,
} from '../components/Icons'
import { PoweredBy } from '../components/PoweredBy'
import {
  getFormCopy,
  LANG_KEY,
  readLang,
  statusLabel,
  tipoIngresoOptions,
  type Lang,
} from '../i18n/form'
import {
  addIsoDays,
  distinctUnits,
  inclusiveDays,
  isAllowedEmail,
  isAuthorizedAssignment,
  MAX_WORK_DAYS,
  recordsForEmail,
  sharedStatus,
  statusForUnit,
  type EmailSelection,
} from '../lib/accessRules'

const INITIAL = {
  departamento: '',
  empresa: '',
  trabajadores: '',
  autorizado: '',
  email: '',
  telefono: '',
  fechaInicio: '',
  fechaFin: '',
  tipoIngreso: '',
  descripcion: '',
}

type FormErrors = Partial<Record<keyof typeof INITIAL, string>>

export function ContactForm() {
  const [lang, setLang] = useState<Lang>(readLang)
  const t = useMemo(() => getFormCopy(lang), [lang])
  const [form, setForm] = useState(INITIAL)
  const [errors, setErrors] = useState<FormErrors>({})
  const [success, setSuccess] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [, setDirectoryReady] = useState(0)

  useEffect(() => {
    let alive = true
    void loadAuthorizedEmails()
      .then(() => {
        if (alive) setDirectoryReady((n) => n + 1)
      })
      .catch(() => {
        /* se queda la semilla empaquetada */
      })
    return () => {
      alive = false
    }
  }, [])

  function switchLang(next: Lang) {
    setLang(next)
    try {
      localStorage.setItem(LANG_KEY, next)
    } catch {
      /* ignore */
    }
    setErrors({})
  }

  const emailRecords = useMemo(() => recordsForEmail(form.email), [form.email])
  const mustChooseDepartment = distinctUnits(form.email).length > 1
  const statusOptions = useMemo(() => {
    const statuses = new Set<string>()
    for (const record of emailRecords) {
      if (!form.departamento || record.unit === form.departamento) statuses.add(record.status)
    }
    return [...statuses].sort((a, b) => a.localeCompare(b, 'es'))
  }, [emailRecords, form.departamento])
  const mustChooseStatus = Boolean(form.email && form.departamento && statusOptions.length > 1)
  const departmentOptions = useMemo(() => {
    const mixed = sharedStatus(emailRecords) == null
    return distinctUnits(form.email)
      .slice()
      .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
      .map((unit) => {
        const status = statusForUnit(form.email, unit)
        return {
          value: unit,
          label: mixed && status ? `${unit} · ${statusLabel(status, lang)}` : unit,
        }
      })
  }, [emailRecords, form.email, lang])

  function applySelection(selection: EmailSelection | null) {
    setForm((prev) => ({
      ...prev,
      email: selection?.email ?? '',
      departamento: selection?.unit ?? '',
      autorizado: selection?.status ?? '',
    }))
    setErrors((prev) => ({
      ...prev,
      email: undefined,
      departamento: undefined,
      autorizado: undefined,
    }))
    setSuccess(false)
    setSubmitError('')
  }

  function chooseDepartment(unit: string) {
    setForm((prev) => {
      const records = recordsForEmail(prev.email)
      const status = unit ? (statusForUnit(prev.email, unit) ?? '') : (sharedStatus(records) ?? '')
      return { ...prev, departamento: unit, autorizado: status }
    })
    setErrors((prev) => ({ ...prev, departamento: undefined, autorizado: undefined }))
    setSuccess(false)
    setSubmitError('')
  }

  function setField<K extends keyof typeof INITIAL>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      const next = { ...prev, [key]: undefined }
      if (key === 'fechaInicio' || key === 'fechaFin') {
        next.fechaInicio = undefined
        next.fechaFin = undefined
      }
      return next
    })
    setSuccess(false)
    setSubmitError('')
  }

  function validate(): FormErrors {
    const next: FormErrors = {}
    const email = form.email.trim()
    const severalUnits = distinctUnits(email).length > 1
    const severalStatuses =
      Boolean(email && form.departamento) &&
      new Set(
        recordsForEmail(email)
          .filter((record) => record.unit === form.departamento)
          .map((record) => record.status),
      ).size > 1

    if (!email) next.email = t.errEmail
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t.errEmailInvalid
    else if (!isAllowedEmail(email)) next.email = t.errEmailUnauthorized

    if (!form.departamento.trim()) {
      next.departamento = severalUnits ? t.errDepartamentoChoose : t.errDepartamento
    }
    if (!form.empresa.trim()) next.empresa = t.errEmpresa
    if (!form.autorizado) {
      next.autorizado = severalStatuses
        ? t.errAutorizadoStatus
        : severalUnits && !form.departamento.trim()
          ? t.errAutorizadoChoose
          : t.errAutorizado
    }
    if (
      !next.email &&
      form.departamento.trim() &&
      form.autorizado &&
      !isAuthorizedAssignment(email, form.departamento, form.autorizado)
    ) {
      next.email = t.errEmailUnit
    }
    if (!form.fechaInicio) next.fechaInicio = t.errFechaInicio
    if (!form.fechaFin) next.fechaFin = t.errFechaFin
    if (form.fechaInicio && form.fechaFin) {
      const days = inclusiveDays(form.fechaInicio, form.fechaFin)
      if (days == null) next.fechaFin = t.errFechaFin
      else if (days < 1) next.fechaFin = t.errFechaOrden
      else if (days > MAX_WORK_DAYS) next.fechaFin = t.errFechaRango
    }
    if (!form.tipoIngreso) next.tipoIngreso = t.errTipo
    if (!form.descripcion.trim()) next.descripcion = t.errDescripcion
    return next
  }

  function handleClear() {
    setForm(INITIAL)
    setErrors({})
    setSuccess(false)
    setSubmitError('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length > 0) {
      document.querySelector('.fx-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    setSubmitting(true)
    setSubmitError('')
    try {
      await addSubmission({ ...form })
      try {
        await sendSubmissionEmail({ ...form })
      } catch {
        // La solicitud ya quedó guardada; el correo es secundario
      }
      setForm(INITIAL)
      setSuccess(true)
      document.querySelector('.gate-form')?.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      const message = err instanceof Error ? err.message : t.errSubmit
      setSubmitError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="gate" lang={lang}>
      <aside className="gate-hero">
        <div className="gate-hero-media" aria-hidden="true" />
        <div className="gate-hero-veil" aria-hidden="true" />

        <div className="gate-hero-top">
          <p className="gate-brand">Península</p>
          <div className="lang-switch" role="group" aria-label="Language">
            <button
              type="button"
              className={`lang-btn${lang === 'es' ? ' active' : ''}`}
              onClick={() => switchLang('es')}
            >
              ES
            </button>
            <button
              type="button"
              className={`lang-btn${lang === 'en' ? ' active' : ''}`}
              onClick={() => switchLang('en')}
            >
              EN
            </button>
          </div>
        </div>

        <div className="gate-hero-copy">
          <p className="gate-eyebrow">{t.brandPlace}</p>
          <h1 className="gate-title">
            {t.heroTitle}
            <em>{t.heroTitleEm}</em>
          </h1>
          <p className="gate-lead">{t.heroLead}</p>
        </div>
      </aside>

      <main className="gate-form">
        <div className="gate-form-inner">
          <header className="gate-form-head">
            <h2>{t.formTitle}</h2>
            <p>{t.formIntro}</p>
          </header>

          {success && (
            <div className="gate-success" role="status">
              <IconCheck size={20} />
              <div>
                <strong>{t.successTitle}</strong>
                <span>{t.successBody}</span>
              </div>
            </div>
          )}

          {submitError && (
            <div className="alert alert-error" role="alert">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="fx-grid">
              <div className="fx-span-2">
                <EmailPicker
                  label={t.email}
                  required
                  icon={<IconMail />}
                  placeholder={t.emailPh}
                  hint={t.emailHint}
                  invalidText={t.errEmailInvalid}
                  unauthorizedText={t.errEmailUnauthorized}
                  value={form.email}
                  onChange={applySelection}
                  error={errors.email}
                />
              </div>

              {mustChooseDepartment ? (
                <SelectField
                  label={t.departamento}
                  required
                  icon={<IconBuilding />}
                  placeholder={t.departamentoChoosePh}
                  hint={t.departamentoChooseHint}
                  options={departmentOptions}
                  value={form.departamento}
                  onChange={(e) => chooseDepartment(e.target.value)}
                  error={errors.departamento}
                />
              ) : (
                <InputField
                  label={t.departamento}
                  required
                  readOnly
                  icon={<IconBuilding />}
                  placeholder={t.departamentoPh}
                  value={form.departamento}
                  hint={t.lockedHint}
                  error={errors.departamento}
                />
              )}

              {mustChooseStatus ? (
                <SelectField
                  label={t.autorizado}
                  required
                  icon={<IconUser />}
                  placeholder={t.autorizadoStatusPh}
                  hint={t.autorizadoStatusHint}
                  options={statusOptions.map((status) => ({
                    value: status,
                    label: statusLabel(status, lang),
                  }))}
                  value={form.autorizado}
                  onChange={(e) => setField('autorizado', e.target.value)}
                  error={errors.autorizado}
                />
              ) : (
                <InputField
                  label={t.autorizado}
                  required
                  readOnly
                  icon={<IconUser />}
                  placeholder={
                    mustChooseDepartment && !form.autorizado ? t.autorizadoChoosePh : t.autorizadoPh
                  }
                  value={form.autorizado ? statusLabel(form.autorizado, lang) : ''}
                  hint={
                    mustChooseDepartment && !form.autorizado ? t.autorizadoChoosePh : t.lockedHint
                  }
                  error={errors.autorizado}
                />
              )}

              <InputField
                label={t.empresa}
                required
                icon={<IconBriefcase />}
                placeholder={t.empresaPh}
                value={form.empresa}
                onChange={(e) => setField('empresa', e.target.value)}
                error={errors.empresa}
              />

              <InputField
                label={t.trabajadores}
                icon={<IconUsers />}
                placeholder={t.trabajadoresPh}
                value={form.trabajadores}
                onChange={(e) => setField('trabajadores', e.target.value)}
              />

              <InputField
                label={t.telefono}
                type="tel"
                inputMode="tel"
                icon={<IconPhone />}
                placeholder={t.telefonoPh}
                value={form.telefono}
                onChange={(e) => setField('telefono', e.target.value)}
                autoComplete="tel"
              />

              <InputField
                label={t.fechaInicio}
                required
                type="date"
                icon={<IconCalendar />}
                value={form.fechaInicio}
                onChange={(e) => setField('fechaInicio', e.target.value)}
                error={errors.fechaInicio}
              />

              <InputField
                label={t.fechaFin}
                required
                type="date"
                icon={<IconCalendar />}
                min={form.fechaInicio || undefined}
                max={
                  form.fechaInicio
                    ? (addIsoDays(form.fechaInicio, MAX_WORK_DAYS - 1) ?? undefined)
                    : undefined
                }
                value={form.fechaFin}
                onChange={(e) => setField('fechaFin', e.target.value)}
                error={errors.fechaFin}
              />
              <p className="fx-span-2 fx-hint">{t.fechaHint}</p>

              <div className="fx-span-2">
                <SelectField
                  label={t.tipoIngreso}
                  required
                  icon={<IconDoor />}
                  placeholder={t.selectPlaceholder}
                  options={tipoIngresoOptions(lang)}
                  value={form.tipoIngreso}
                  onChange={(e) => setField('tipoIngreso', e.target.value)}
                  error={errors.tipoIngreso}
                />
              </div>

              <div className="fx-span-2">
                <TextAreaField
                  label={t.descripcion}
                  required
                  icon={<IconClipboard />}
                  rows={4}
                  placeholder={t.descripcionPh}
                  value={form.descripcion}
                  onChange={(e) => setField('descripcion', e.target.value)}
                  error={errors.descripcion}
                />
              </div>
            </div>

            <div className="gate-actions">
              <button type="button" className="gate-btn gate-btn-ghost" onClick={handleClear}>
                <IconReset size={17} />
                {t.clear}
              </button>
              <button
                type="submit"
                className="gate-btn gate-btn-solid"
                disabled={submitting}
              >
                <IconSend size={17} />
                {submitting ? t.sending : t.send}
              </button>
            </div>
          </form>

          <PoweredBy />
          <p className="app-build" aria-hidden="true">
            build {typeof __APP_BUILD__ !== 'undefined' ? __APP_BUILD__ : 'dev'}
          </p>
        </div>
      </main>
    </div>
  )
}
