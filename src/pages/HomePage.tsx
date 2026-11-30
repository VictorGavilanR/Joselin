import { useState } from 'react'
import {
  errorBoxClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/classNames.ts'
import OfflineNotice from '../components/OfflineNotice.tsx'
import ProductList from '../components/ProductList.tsx'
import { supabase } from '../lib/supabase.ts'
import type { Product } from '../types/product.ts'
import ProductFormPage from './ProductFormPage.tsx'

/** `product` is `null` when creating a new one. */
type Editor = { product: Product | null }

function HomePage() {
  const [editor, setEditor] = useState<Editor | null>(null)
  const [wasSaved, setWasSaved] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [hasError, setHasError] = useState(false)

  async function handleSignOut() {
    setHasError(false)
    setIsSigningOut(true)

    // Local scope clears this device's session even without a connection.
    const { error } = await supabase.auth.signOut({ scope: 'local' })

    if (error) setHasError(true)
    setIsSigningOut(false)
  }

  function openEditor(product: Product | null) {
    setWasSaved(false)
    setEditor({ product })
    window.scrollTo(0, 0)
  }

  function closeEditor(saved: boolean) {
    setWasSaved(saved)
    setEditor(null)
    window.scrollTo(0, 0)
  }

  if (editor) {
    return (
      <ProductFormPage
        product={editor.product}
        onSaved={() => closeEditor(true)}
        onCancel={() => closeEditor(false)}
      />
    )
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col gap-4 p-4">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold text-primary">Joselin</h1>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className={secondaryButtonClass}
        >
          {isSigningOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </button>
      </header>

      {hasError && (
        <p role="alert" className={errorBoxClass}>
          No se pudo cerrar la sesión. Inténtalo de nuevo.
        </p>
      )}

      <OfflineNotice />

      {wasSaved && (
        <p role="status" className="rounded-lg border-2 border-success bg-white p-3 font-medium">
          Producto guardado.
        </p>
      )}

      <button type="button" onClick={() => openEditor(null)} className={primaryButtonClass}>
        Agregar producto
      </button>

      <ProductList onSelect={openEditor} />
    </main>
  )
}

export default HomePage
