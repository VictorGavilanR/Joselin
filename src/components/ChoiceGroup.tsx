import { cn } from '@/lib/utils'

interface ChoiceGroupProps<T extends string> {
  /** Radio group name; each option's input gets the id `<name>-<value>`. */
  name: string
  legend: string
  options: readonly { value: T; label: string }[]
  /** `''` when nothing is chosen yet. */
  value: T | ''
  onChange: (value: T) => void
  error?: string
  disabled?: boolean
  className?: string
}

/**
 * A few options side by side, one of which is chosen: native radio buttons
 * shown as 44px segments. The error id is `<name>-error`.
 */
function ChoiceGroup<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  error,
  disabled,
  className,
}: ChoiceGroupProps<T>) {
  return (
    <fieldset
      className={cn('flex min-w-0 flex-col gap-1.5', className)}
      disabled={disabled}
      aria-describedby={error ? `${name}-error` : undefined}
    >
      <legend className="mb-1.5 text-sm leading-snug font-semibold select-none">{legend}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg border border-input bg-card p-1 shadow-xs">
        {options.map((option) => (
          <label
            key={option.value}
            htmlFor={`${name}-${option.value}`}
            className="flex min-h-11 cursor-pointer items-center justify-center rounded-md px-3 text-center text-base font-medium text-muted-foreground transition-colors duration-150 ease-out select-none hover:bg-muted hover:text-foreground has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50"
          >
            <input
              type="radio"
              id={`${name}-${option.value}`}
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              aria-invalid={error ? true : undefined}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
      {error && (
        <p id={`${name}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  )
}

export default ChoiceGroup
