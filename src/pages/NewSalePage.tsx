import { useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import LoadError from '../components/LoadError.tsx'
import { LoadingStatus } from '../components/Spinner.tsx'
import { useCloseForm } from '../hooks/useCloseForm.ts'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'
import SaleFormPage from './SaleFormPage.tsx'

function NewSalePage() {
  const { products, customers, formRef } = useLayoutData()
  const close = useCloseForm(paths.sales)

  // Kept once loaded: a later reload must not close a form being filled in.
  const [shownProducts, setShownProducts] = useState<ProductWithNames[] | null>(null)
  const latest = products.state.status === 'ready' ? products.state.data : null
  if (latest && latest !== shownProducts) setShownProducts(latest)

  if (shownProducts && customers.state.status === 'ready') {
    return (
      <SaleFormPage
        ref={formRef}
        products={shownProducts}
        customers={customers.state.data}
        onSaved={close}
        onCancel={close}
        onStockChanged={products.refresh}
      />
    )
  }

  if (products.state.status === 'error' || customers.state.status === 'error') {
    return (
      <LoadError
        message="No se pudieron cargar los productos y los clientes."
        onRetry={() => {
          if (products.state.status === 'error') products.retry()
          if (customers.state.status === 'error') customers.retry()
        }}
      />
    )
  }

  return (
    <LoadingStatus label="Cargando productos y clientes…" className="mx-auto w-full max-w-3xl gap-5">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-40 rounded-xl" />
      <Skeleton className="h-64 rounded-xl" />
    </LoadingStatus>
  )
}

export default NewSalePage
