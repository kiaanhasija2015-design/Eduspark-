import { useMemo, useState, type ChangeEvent } from 'react'

interface Props {
  options: string[]
  value: string[]
  onChange: (next: string[]) => void
  disabled?: boolean
  loading?: boolean
  placeholder?: string
}

export default function SubjectMultiSelect({
  options,
  value,
  onChange,
  disabled,
  loading,
  placeholder = 'Add a subject',
}: Props) {
  const [picker, setPicker] = useState('')

  const remaining = useMemo(
    () => options.filter((name) => !value.includes(name)),
    [options, value],
  )

  const addFromPicker = (event: ChangeEvent<HTMLSelectElement>) => {
    const name = event.target.value
    if (!name || value.includes(name)) return
    onChange([...value, name])
    setPicker('')
  }

  const remove = (name: string) => {
    onChange(value.filter((item) => item !== name))
  }

  const blocked = disabled || loading || remaining.length === 0

  return (
    <div className={`subject-multi${disabled ? ' is-disabled' : ''}`}>
      <div className="subject-chips" role="list" aria-live="polite">
        {value.length === 0 && (
          <span className="subject-chips__empty">
            {loading ? 'Loading subjects…' : 'No subjects selected yet.'}
          </span>
        )}
        {value.map((name) => (
          <span key={name} className="subject-chip" role="listitem">
            {name}
            {!disabled && (
              <button
                type="button"
                className="subject-chip__remove"
                aria-label={`Remove ${name}`}
                onClick={() => remove(name)}
              >
                ×
              </button>
            )}
          </span>
        ))}
      </div>
      <select
        className="subject-multi__select"
        value={picker}
        disabled={blocked}
        onChange={addFromPicker}
        aria-label="Add subject to study"
      >
        <option value="">{loading ? 'Loading…' : blocked && value.length ? 'All subjects added' : placeholder}</option>
        {remaining.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </div>
  )
}