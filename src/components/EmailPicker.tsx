import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import {
  distinctUnits,
  getAuthorizedEmails,
  recordsForEmail,
  selectionForEmail,
  type AuthorizedEmail,
  type EmailSelection,
} from '../lib/accessRules'
import { statusLabel, type Lang } from '../i18n/form'

const RESULT_LIMIT = 8

type PickerOption = {
  key: string
  email: string
  record: AuthorizedEmail | null
}

interface EmailPickerProps {
  label: string
  required?: boolean
  error?: string
  hint?: string
  value: string
  lang: Lang
  placeholder: string
  emptyText: string
  noMatchText: string
  moreText: string
  unitLabel: string
  ambiguousText: string
  severalText: string
  emails?: AuthorizedEmail[]
  icon?: ReactNode
  onChange: (selection: EmailSelection | null) => void
}

export function EmailPicker({
  label,
  required,
  error,
  hint,
  value,
  lang,
  placeholder,
  emptyText,
  noMatchText,
  moreText,
  unitLabel,
  ambiguousText,
  severalText,
  emails,
  icon,
  onChange,
}: EmailPickerProps) {
  const rootRef = useRef<HTMLLabelElement>(null)
  const choosingRef = useRef(false)
  const listId = useId()
  const [query, setQuery] = useState(value)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [ambiguous, setAmbiguous] = useState(false)

  useEffect(() => {
    setQuery(value)
  }, [value])

  const directory = emails ?? getAuthorizedEmails()
  const needle = query.trim().toLowerCase()
  const { matches, hidden } = useMemo(() => {
    if (needle.length < 2) return { matches: [] as PickerOption[], hidden: 0 }
    const ranked = directory
      .filter(
        (record) =>
          record.email.includes(needle) ||
          record.unit.toLowerCase().includes(needle) ||
          record.status.toLowerCase().includes(needle),
      )
      .sort((a, b) => {
        const score = (record: AuthorizedEmail) =>
          record.email.startsWith(needle) ? 0 : record.email.includes(needle) ? 1 : 2
        return score(a) - score(b) || a.email.localeCompare(b.email) || a.unit.localeCompare(b.unit)
      })
    const options: PickerOption[] = []
    const grouped = new Set<string>()
    for (const record of ranked) {
      if (distinctUnits(record.email).length > 1) {
        if (grouped.has(record.email)) continue
        grouped.add(record.email)
        options.push({ key: record.email, email: record.email, record: null })
      } else {
        options.push({
          key: `${record.email}|${record.unit}|${record.status}`,
          email: record.email,
          record,
        })
      }
    }
    return {
      matches: options.slice(0, RESULT_LIMIT),
      hidden: Math.max(0, options.length - RESULT_LIMIT),
    }
  }, [directory, needle])

  useEffect(() => {
    setActive(0)
  }, [needle])

  function applyEmail(email: string, preferred?: AuthorizedEmail | null) {
    const selection = selectionForEmail(email, preferred)
    if (selection === 'ambiguous') {
      setAmbiguous(true)
      onChange(null)
      return
    }
    setAmbiguous(false)
    if (!selection) {
      onChange(null)
      return
    }
    onChange(selection)
    setQuery(selection.email)
  }

  function choose(option: PickerOption) {
    choosingRef.current = true
    applyEmail(option.email, option.record)
    setOpen(false)
  }

  function commitQuery() {
    if (needle === value && value) {
      setOpen(false)
      return
    }
    const exact = recordsForEmail(needle)
    if (exact.length > 0) applyEmail(exact[0].email)
    else if (needle !== value) {
      setAmbiguous(false)
      onChange(null)
    }
    setOpen(false)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((index) => Math.min(index + 1, Math.max(matches.length - 1, 0)))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' && open && matches[active]) {
      event.preventDefault()
      choose(matches[active])
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  const shownError = error || (ambiguous ? ambiguousText : '')

  return (
    <label className={`fx email-field${shownError ? ' fx-error' : ''}`} ref={rootRef}>
      <span className="fx-label">
        {label}
        {required && <span className="fx-req">*</span>}
      </span>
      <span className={`fx-control email-picker${icon ? ' has-icon' : ''}`}>
        {icon && <span className="fx-icon">{icon}</span>}
        <input
          className="fx-input"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-invalid={!!shownError}
          aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined}
          placeholder={placeholder}
          value={query}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputMode="email"
          autoComplete="off"
          onChange={(event) => {
            const next = event.target.value
            setQuery(next)
            setOpen(true)
            setAmbiguous(false)
            if (next.trim().toLowerCase() !== value) onChange(null)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            window.setTimeout(() => {
              if (choosingRef.current) {
                choosingRef.current = false
                setOpen(false)
                return
              }
              commitQuery()
            }, 120)
          }}
          onKeyDown={onKeyDown}
        />
        {open && (
          <div className="email-menu" id={listId} role="listbox">
            {needle.length < 2 && <p className="email-menu-note">{emptyText}</p>}
            {needle.length >= 2 && matches.length === 0 && (
              <p className="email-menu-note">{noMatchText}</p>
            )}
            {matches.map((option, index) => (
              <div
                key={option.key}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                className={`email-option${index === active ? ' active' : ''}`}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(option)}
              >
                <strong>{option.email}</strong>
                <small>
                  {option.record
                    ? `${unitLabel} ${option.record.unit} · ${statusLabel(option.record.status, lang)}`
                    : severalText}
                </small>
              </div>
            ))}
            {hidden > 0 && <p className="email-menu-note">{moreText}</p>}
          </div>
        )}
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
