import { Pencil, Plus, Tags } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import CatalogNameDialog from '../components/CatalogNameDialog.tsx'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import { EmptyList } from '../components/ProductList.tsx'
import { LoadingStatus } from '../components/Spinner.tsx'
import { useLoad } from '../hooks/useLoad.ts'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import { createCategory, renameCategory } from '../services/catalog.ts'
import { listCategories } from '../services/products.ts'
import type { Category } from '../types/product.ts'

const DUPLICATE_MESSAGE = 'Ya existe una categoría con ese nombre.'
const UNCONFIRMED_MESSAGE =
  'No pudimos confirmar que se guardó la categoría. Revisa tu conexión y la lista antes de intentarlo de nuevo.'

/** What the dialog is doing: adding a category or renaming one. */
type Editing = { kind: 'new' } | { kind: 'rename'; category: Category }

/** Lists the product categories, to add new ones and change their names. */
function CategoriesPage() {
  const { state, retry, refresh } = useLoad(listCategories)
  const isOnline = useOnlineStatus()
  // Kept while the dialog closes, so its text does not change.
  const [editing, setEditing] = useState<Editing>({ kind: 'new' })
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  function open(next: Editing) {
    setEditing(next)
    setIsDialogOpen(true)
  }

  const isRename = editing.kind === 'rename'

  return (
    <>
      <PageHeader
        title="Categorías"
        detail="Sirven para ordenar y filtrar tus productos. Al cambiar un nombre, sus productos lo mantienen."
      >
        <Button size="lg" onClick={() => open({ kind: 'new' })}>
          <Plus aria-hidden="true" />
          Nueva categoría
        </Button>
      </PageHeader>

      <OfflineNotice />

      {state.status === 'loading' && (
        <LoadingStatus label="Cargando categorías…">
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-14 rounded-xl" />
          ))}
        </LoadingStatus>
      )}

      {state.status === 'error' && (
        <LoadError message="No se pudieron cargar las categorías." onRetry={retry} />
      )}

      {state.status === 'ready' && state.data.length === 0 && (
        <EmptyList icon={Tags}>Todavía no hay categorías. Agrega la primera.</EmptyList>
      )}

      {state.status === 'ready' && state.data.length > 0 && (
        <Card className="gap-0 py-0">
          <p className="sr-only" role="status">
            {state.data.length === 1 ? '1 categoría' : `${state.data.length} categorías`}
          </p>
          <ul className="divide-y divide-border">
            {state.data.map((category, index) => (
              <li
                key={category.id}
                style={{ '--stagger': Math.min(index, 6) } as CSSProperties}
                className="stagger flex min-h-14 animate-in items-center justify-between gap-3 py-1 pr-2 pl-4 duration-300 ease-out fill-mode-both fade-in-0"
              >
                <span className="min-w-0 font-medium break-words">{category.name}</span>
                <Button
                  variant="ghost"
                  className="shrink-0 text-primary hover:text-primary"
                  aria-label={`Cambiar nombre de ${category.name}`}
                  disabled={!isOnline}
                  focusableWhenDisabled
                  onClick={() => open({ kind: 'rename', category })}
                >
                  <Pencil aria-hidden="true" />
                  <span className="max-sm:sr-only">Cambiar nombre</span>
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <CatalogNameDialog<Category>
        open={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        title={isRename ? 'Cambiar nombre' : 'Nueva categoría'}
        description={
          isRename
            ? `Los productos de «${editing.category.name}» quedan con el nombre nuevo.`
            : 'La categoría queda disponible para todos tus productos.'
        }
        label="Nombre de la categoría"
        initialName={isRename ? editing.category.name : ''}
        duplicateMessage={DUPLICATE_MESSAGE}
        successMessage={isRename ? 'Nombre cambiado' : 'Categoría guardada'}
        unconfirmedMessage={UNCONFIRMED_MESSAGE}
        save={(name) =>
          isRename ? renameCategory(editing.category.id, name) : createCategory(name)
        }
        onSaved={() => {
          setIsDialogOpen(false)
          refresh()
        }}
        // Shows what the server has.
        onUnconfirmed={refresh}
      />
    </>
  )
}

export default CategoriesPage
