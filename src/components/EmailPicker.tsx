import { useEffect, useState, type ReactNode } from 'react'
import {
  isAllowedEmail,
  selectionForEmail,
  type EmailSelection,
} from '../lib/accessRules'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface EmailPickerProps {
  label: string
  required?: boolean
  error?: string
  hint?: string
  value: string
  placeholder: string
  invalidText: string
  unauthorizedText: string
  icon?: ReactNode
  onChange: (selection: EmailSelection | null) => void
}

export function EmailPicker({
  label,
  required,
  error,
  hint,
  value,
  placeholder,
  invalidText,
  unauthorizedText,
  icon,
  onChange,
}: EmailPickerProps) {
  const [query, setQuery] = useState(value)
  const [localError, setLocalError] = useState<string | undefined>()

  useEffect(() => {
    setQuery(value)
  }, [value])

  function commit(raw: string) {
    const email = raw.trim().toLowerCase()
    if (!email) {
      setLocalError(undefined)
      if (value) onChange(null)
      setQuery('')
      return
    }
    if (!EMAIL_RE.test(email)) {
      setLocalError(invalidText)
      onChange(null)
      setQuery(raw.trim())
      return
    }
    if (!isAllowedEmail(email)) {
      setLocalError(unauthorizedText)
      onChange(null)
      setQuery(email)
      return
    }

    const selection = selectionForEmail(email)
    if (!selection) {
      setLocalError(unauthorizedText)
      onChange(null)
      setQuery(email)
      return
    }

    setLocalError(undefined)
    onChange(selection)
    setQuery(selection.email)
  }

  const shownError = error || localError

  return (
    <label className={`fx email-field${shownError ? ' fx-error' : ''}`}>
      <span className="fx-label">
        {label}
        {required && <span className="fx-req">*</span>}
      </span>
      <span className={`fx-control${icon ? ' has-icon' : ''}`}>
        {icon && <span className="fx-icon">{icon}</span>}
        <input
          className="fx-input"
          type="email"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="off"
          aria-invalid={!!shownError}
          placeholder={placeholder}
          value={query}
          onChange={(event) => {
            const next = event.target.value
            setQuery(next)
            setLocalError(undefined)
            if (next.trim().toLowerCase() !== value) onChange(null)
          }}
          onBlur={() => commit(query)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              commit(query)
            }
          }}
        />
      </span>
      {hint && !shownError && <span className="fx-hint">{hint}</span>}
      {shownError && (
        <span className="fx-error-text" role="alert">
          {shownError}
        </span>
      )}
    </label>
  )
}
