export const paths = {
  home: '/',
  products: '/inventario',
  newProduct: '/inventario/nuevo',
  inactiveProducts: '/inventario/desactivados',
  categories: '/inventario/categorias',
  product: (id: string) => `/inventario/${id}`,
  customers: '/clientes',
  newCustomer: '/clientes/nuevo',
  inactiveCustomers: '/clientes/desactivados',
  customer: (id: string) => `/clientes/${id}`,
  sales: '/ventas',
  newSale: '/ventas/nueva',
  raffles: '/sorteos',
  newRaffle: '/sorteos/nuevo',
  raffle: (id: string) => `/sorteos/${id}`,
}

/** Link state of a form opened from the list, so that closing it goes back. */
export const FROM_LIST = { fromList: true }
