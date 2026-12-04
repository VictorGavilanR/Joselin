import { useState } from 'react'
import { useParams } from 'react-router'
import { Skeleton } from '@/components/ui/skeleton'
import { LoadingStatus } from '../components/Spinner.tsx'
import LoadError from '../components/LoadError.tsx'
import NotFoundState from '../components/NotFoundState.tsx'
import { useCloseForm } from '../hooks/useCloseForm.ts'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { NO_FILTERS } from '../lib/productFilters.ts'
import { paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'
import ProductFormPage from './ProductFormPage.tsx'

export function NewProductPage() {
  const { products, setFilters, formRef } = useLayoutData()
  const close = useCloseForm(paths.products)

  return (
    <ProductFormPage
      ref={formRef}
      product={null}
      onSaved={() => {
        // The search or a filter could hide the new product.
        setFilters(NO_FILTERS)
        close()
      }}
      onCancel={close}
      onStockChanged={products.refresh}
      onSavedAndStay={() => {
        // The list shows the new product when the user goes back to it.
        setFilters(NO_FILTERS)
        products.refresh()
      }}
    />
  )
}

function EditProduct({ id }: { id: string }) {
  const { products, formRef } = useLayoutData()
  const close = useCloseForm(paths.products)
  const { state } = products
  const found =
    state.status === 'ready' ? state.data.find((product) => product.id === id) : undefined

  // Kept once found: a later reload must not close a form being filled in.
  const [product, setProduct] = useState<ProductWithNames | null>(null)
  if (!product && found) setProduct(found)

  if (product) {
    return (
      <ProductFormPage
        ref={formRef}
        product={product}
        onSaved={close}
        onCancel={close}
        onStockChanged={products.refresh}
      />
    )
  }

  if (state.status === 'loading') {
    return (
      <LoadingStatus label="Cargando producto…" className="mx-auto w-full max-w-2xl gap-5">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-96 rounded-xl" />
      </LoadingStatus>
    )
  }

  if (state.status === 'error') {
    return <LoadError message="No se pudo cargar el producto." onRetry={products.retry} />
  }

  return (
    <NotFoundState
      title="Producto no encontrado"
      message="Este producto no existe o está desactivado. Si lo desactivaste, puedes reactivarlo en Desactivados."
      to={paths.products}
      action="Ir a la lista de productos"
    />
  )
}

export function EditProductPage() {
  const { id = '' } = useParams()
  // Each product gets its own form state.
  return <EditProduct key={id} id={id} />
}
