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
      { path: paths.home, Component: HomePage, handle: { title: 'Inicio' } },
      {
        path: paths.products,
        Component: ProductListPage,
        handle: { title: 'Lista de productos' },
      },
      {
        path: paths.newProduct,
        Component: NewProductPage,
        handle: { title: 'Añadir producto' },
      },
      {
        path: paths.inactiveProducts,
        Component: DeactivatedProductsPage,
        handle: { title: 'Productos desactivados' },
      },
      {
        path: paths.product(':id'),
        Component: EditProductPage,
        handle: { title: 'Editar producto' },
      },
      { path: '*', Component: NotFoundPage, handle: { title: 'Página no encontrada' } },
    ],
  },
])
