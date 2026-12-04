import { useId, useState, type ComponentProps } from 'react'
import { Input } from '@/components/ui/input'
import { MAX_QUANTITY } from '../lib/stockSchema.ts'

const MAX_DIGITS = String(MAX_QUANTITY).length
const DIGITS = new RegExp(`^\\d{0,${MAX_DIGITS}}$`)

const NOT_DIGITS_MESSAGE = 'Solo se pueden escribir números enteros, sin puntos, comas ni letras.'
const TOO_LONG_MESSAGE = `Se pueden escribir hasta ${MAX_DIGITS} dígitos.`

type QuantityInputProps = Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  value: string
  onChange: (digits: string) => void
}

/**
 * Digits only. A change with anything else (typed or pasted) is ignored as a
 * whole: stripping characters would turn "1.5" into 15. A short line below
 * explains why it was not written, until the next accepted change.
 */
function QuantityInput({ onChange, id, ...props }: QuantityInputProps) {
  const fallbackId = useId()
  const hintId = `${id ?? fallbackId}-digits`
  const [refusal, setRefusal] = useState<string | null>(null)
  const describedBy =
    [props['aria-describedby'], refusal && hintId].filter(Boolean).join(' ') || undefined

  return (
    <>
      <Input
        {...props}
        id={id}
        inputMode="numeric"
        aria-describedby={describedBy}
        onChange={(event) => {
          const text = event.target.value
          if (DIGITS.test(text)) {
            setRefusal(null)
            onChange(text)
          } else {
            setRefusal(/^\d*$/.test(text) ? TOO_LONG_MESSAGE : NOT_DIGITS_MESSAGE)
          }
        }}
      />
      {/* Always rendered, so screen readers announce the message when it appears. */}
      <p
        id={hintId}
        role="status"
        className={refusal ? 'text-sm text-muted-foreground' : 'sr-only'}
      >
        {refusal}
      </p>
    </>
  )
}

export default QuantityInput
