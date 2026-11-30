import { Archive } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Product } from '../types/product.ts'
import DeactivateDialog from './DeactivateDialog.tsx'

interface DeactivateProductProps {
  product: Product
  disabled: boolean
  /** Explains why not, if the product cannot be deactivated right now. */
  canDeactivate: () => boolean
  /** Reports the write synchronously, before and after it. */
  onSavingChange: (isSaving: boolean) => void
  /** The server confirmed that the product is no longer active. */
  onDeactivated: () => void
}

/** Action of the edit page, saved apart from the product form. */
function DeactivateProduct({
  product,
  disabled,
  canDeactivate,
  onSavingChange,
  onDeactivated,
}: DeactivateProductProps) {
  const [isAsking, setIsAsking] = useState(false)

  return (
    <section aria-labelledby="deactivate-title" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="deactivate-title" className="font-heading text-xl font-semibold">
          Desactivar
        </h2>
        <p className="text-sm text-muted-foreground">
          Si ya no vendes este producto, puedes dejar de mostrarlo. No se borra.
        </p>
      </div>

      <Button
        variant="outline"
        disabled={disabled}
        onClick={() => {
          if (canDeactivate()) setIsAsking(true)
        }}
        className="sm:self-start"
      >
        <Archive aria-hidden="true" />
        Desactivar producto
      </Button>

      <DeactivateDialog
        product={product}
        open={isAsking}
        onClose={() => setIsAsking(false)}
        onSavingChange={onSavingChange}
        onDeactivated={onDeactivated}
      />
    </section>
  )
}

export default DeactivateProduct
