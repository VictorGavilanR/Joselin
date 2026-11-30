import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import ProductList from '../components/ProductList.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'

function ProductListPage() {
  const { products, query } = useLayoutData()

  return (
    <>
      <PageHeader title="Productos">
        <Link to={paths.newProduct} state={FROM_LIST} className={buttonVariants({ size: 'lg' })}>
          <Plus aria-hidden="true" />
          Agregar producto
        </Link>
      </PageHeader>

      <OfflineNotice />

      <ProductList products={products.state} query={query} onRetry={products.retry} />
    </>
  )
}

export default ProductListPage
