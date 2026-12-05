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
  meetings: '/recordatorios/reuniones',
  newMeeting: '/recordatorios/reuniones/nueva',
  meeting: (id: string) => `/recordatorios/reuniones/${id}`,
  payments: '/recordatorios/pagos',
  newPayment: '/recordatorios/pagos/nuevo',
  payment: (id: string) => `/recordatorios/pagos/${id}`,
  raffles: '/sorteos',
  newRaffle: '/sorteos/nuevo',
  raffle: (id: string) => `/sorteos/${id}`,
}

/** Link state of a form opened from the list, so that closing it goes back. */
export const FROM_LIST = { fromList: true }
