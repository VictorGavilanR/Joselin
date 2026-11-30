export const paths = {
  home: '/',
  products: '/inventario',
  newProduct: '/inventario/nuevo',
  inactiveProducts: '/inventario/desactivados',
  product: (id: string) => `/inventario/${id}`,
}

/** Link state of a form opened from the list, so that closing it goes back. */
export const FROM_LIST = { fromList: true }
