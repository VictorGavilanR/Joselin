import { createBrowserRouter } from 'react-router'
import { paths } from './lib/routes.ts'
import AppLayout from './pages/AppLayout.tsx'
import { EditCustomerPage, NewCustomerPage } from './pages/CustomerEditorPages.tsx'
import CustomerListPage from './pages/CustomerListPage.tsx'
import DeactivatedCustomersPage from './pages/DeactivatedCustomersPage.tsx'
import CategoriesPage from './pages/CategoriesPage.tsx'
import DeactivatedProductsPage from './pages/DeactivatedProductsPage.tsx'
import HomePage from './pages/HomePage.tsx'
import MeetingListPage from './pages/MeetingListPage.tsx'
import PaymentListPage from './pages/PaymentListPage.tsx'
import {
  EditMeetingPage,
  EditPaymentPage,
  NewMeetingPage,
  NewPaymentPage,
} from './pages/ReminderEditorPages.tsx'
import NewRafflePage from './pages/NewRafflePage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import { EditProductPage, NewProductPage } from './pages/ProductEditorPages.tsx'
import ProductListPage from './pages/ProductListPage.tsx'
import RaffleListPage from './pages/RaffleListPage.tsx'
import RafflePage from './pages/RafflePage.tsx'
import NewSalePage from './pages/NewSalePage.tsx'
import SaleListPage from './pages/SaleListPage.tsx'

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
        path: paths.categories,
        Component: CategoriesPage,
        handle: { title: 'Categorías' },
      },
      {
        path: paths.product(':id'),
        Component: EditProductPage,
        handle: { title: 'Editar producto' },
      },
      {
        path: paths.customers,
        Component: CustomerListPage,
        handle: { title: 'Lista de clientes' },
      },
      {
        path: paths.newCustomer,
        Component: NewCustomerPage,
        handle: { title: 'Añadir cliente' },
      },
      {
        path: paths.inactiveCustomers,
        Component: DeactivatedCustomersPage,
        handle: { title: 'Clientes desactivados' },
      },
      {
        path: paths.customer(':id'),
        Component: EditCustomerPage,
        handle: { title: 'Editar cliente' },
      },
      { path: paths.sales, Component: SaleListPage, handle: { title: 'Lista de ventas' } },
      { path: paths.newSale, Component: NewSalePage, handle: { title: 'Nueva venta' } },
      { path: paths.meetings, Component: MeetingListPage, handle: { title: 'Reuniones' } },
      { path: paths.newMeeting, Component: NewMeetingPage, handle: { title: 'Nueva reunión' } },
      {
        path: paths.meeting(':id'),
        Component: EditMeetingPage,
        handle: { title: 'Editar reunión' },
      },
      { path: paths.payments, Component: PaymentListPage, handle: { title: 'Pagos' } },
      { path: paths.newPayment, Component: NewPaymentPage, handle: { title: 'Nuevo pago' } },
      { path: paths.payment(':id'), Component: EditPaymentPage, handle: { title: 'Editar pago' } },
      { path: paths.raffles, Component: RaffleListPage, handle: { title: 'Lista de sorteos' } },
      { path: paths.newRaffle, Component: NewRafflePage, handle: { title: 'Nuevo sorteo' } },
      { path: paths.raffle(':id'), Component: RafflePage, handle: { title: 'Sorteo' } },
      { path: '*', Component: NotFoundPage, handle: { title: 'Página no encontrada' } },
    ],
  },
])
