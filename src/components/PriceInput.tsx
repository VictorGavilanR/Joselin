import type { ComponentProps } from 'react'
import { Input } from '@/components/ui/input'
import { formatCLP } from '../lib/currency.ts'

type PriceInputProps = Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  /** Whole-peso digits, e.g. "1990". */
  value: string
  onChange: (digits: string) => void
  /** Highest amount that may be typed; its digit count limits the input. */
  max: number
}

/** Shows the stored digits as CLP, e.g. "1990" as "$1.990". */
function formatPriceInput(digits: string) {
  return digits ? formatCLP(Number(digits)) : ''
}

/** Keeps only the whole-peso digits of what was typed or pasted. */
function toPriceDigits(value: string, max: number) {
  const [pesos] = value.split(',')
  const digits = pesos.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  return digits.slice(0, String(max).length)
}

/** Amount in whole CLP: digits only, shown with the peso format. */
function PriceInput({ value, onChange, max, ...props }: PriceInputProps) {
  return (
    <Input
      placeholder="$0"
      {...props}
      inputMode="numeric"
      value={formatPriceInput(value)}
      onChange={(event) => onChange(toPriceDigits(event.target.value, max))}
    />
  )
}

export default PriceInput
