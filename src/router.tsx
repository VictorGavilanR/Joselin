import { createBrowserRouter } from 'react-router'
import { paths } from './lib/routes.ts'
import AppLayout from './pages/AppLayout.tsx'
import DeactivatedProductsPage from './pages/DeactivatedProductsPage.tsx'
import HomePage from './pages/HomePage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import { EditProductPage, NewProductPage } from './pages/ProductEditorPages.tsx'
import ProductListPage from './pages/ProductListPage.tsx'

// Created once, outside React. It is only rendered with a session.
export const router = createBrowserRouter([
  {
    Component: AppLayout,
    children: [
      { path: paths.home, Component: HomePage },
      { path: paths.products, Component: ProductListPage },
      { path: paths.newProduct, Component: NewProductPage },
      { path: paths.inactiveProducts, Component: DeactivatedProductsPage },
      { path: paths.product(':id'), Component: EditProductPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
])
