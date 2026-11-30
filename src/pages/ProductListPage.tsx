import { Link } from 'react-router'
import { primaryLinkClass } from '../components/classNames.ts'
import OfflineNotice from '../components/OfflineNotice.tsx'
import ProductList from '../components/ProductList.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'

function ProductListPage() {
  const { products, query } = useLayoutData()

  return (
    <>
      <h1 className="text-2xl font-semibold text-primary">Productos</h1>

      <OfflineNotice />

      <Link to={paths.newProduct} state={FROM_LIST} className={primaryLinkClass}>
        Agregar producto
      </Link>

      <ProductList products={products.state} query={query} onRetry={products.retry} />
    </>
  )
}

export default ProductListPage
