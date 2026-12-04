export const paths = {
  home: '/',
  products: '/inventario',
  newProduct: '/inventario/nuevo',
  inactiveProducts: '/inventario/desactivados',
  categories: '/inventario/categorias',
  product: (id: string) => `/inventario/${id}`,
  customers: '/clientas',
  newCustomer: '/clientas/nueva',
  inactiveCustomers: '/clientas/desactivadas',
  customer: (id: string) => `/clientas/${id}`,
  sales: '/ventas',
  newSale: '/ventas/nueva',
}

/** Link state of a form opened from the list, so that closing it goes back. */
export const FROM_LIST = { fromList: true }
