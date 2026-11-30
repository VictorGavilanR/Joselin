import type { ComponentProps } from 'react'
import { Input } from '@/components/ui/input'
import { MAX_QUANTITY } from '../lib/stockSchema.ts'

const DIGITS = new RegExp(`^\\d{0,${String(MAX_QUANTITY).length}}$`)

type QuantityInputProps = Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  value: string
  onChange: (digits: string) => void
}

/**
 * Digits only. A change with anything else (typed or pasted) is ignored as a
 * whole: stripping characters would turn "1.5" into 15.
 */
function QuantityInput({ onChange, ...props }: QuantityInputProps) {
  return (
    <Input
      {...props}
      inputMode="numeric"
      onChange={(event) => {
        if (DIGITS.test(event.target.value)) onChange(event.target.value)
      }}
    />
  )
}

export default QuantityInput
