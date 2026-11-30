import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { secondaryLinkClass } from '../components/classNames.ts'
import LoadError from '../components/LoadError.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'
import ProductFormPage from './ProductFormPage.tsx'

/** Closes a form: back to the list it came from, or in its place. */
function useCloseForm() {
  const navigate = useNavigate()
  const { state } = useLocation()

  return () => {
    if (state?.fromList === FROM_LIST.fromList) navigate(-1)
    else navigate(paths.products, { replace: true })
  }
}

export function NewProductPage() {
  const { products, setQuery, formRef } = useLayoutData()
  const close = useCloseForm()

  return (
    <ProductFormPage
      ref={formRef}
      product={null}
      onSaved={() => {
        // The search could hide the new product.
        setQuery('')
        close()
      }}
      onCancel={close}
      onStockChanged={products.refresh}
    />
  )
}

function EditProduct({ id }: { id: string }) {
  const { products, formRef } = useLayoutData()
  const close = useCloseForm()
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

  if (state.status === 'loading') return <p role="status">Cargando producto…</p>

  if (state.status === 'error') {
    return <LoadError message="No se pudo cargar el producto." onRetry={products.retry} />
  }

  return (
    <>
      <h1 className="text-2xl font-semibold text-primary">Producto no encontrado</h1>
      <p>Este producto no existe o ya no está activo.</p>
      <Link to={paths.products} className={secondaryLinkClass}>
        Ir a Productos
      </Link>
    </>
  )
}

export function EditProductPage() {
  const { id = '' } = useParams()
  // Each product gets its own form state.
  return <EditProduct key={id} id={id} />
}
