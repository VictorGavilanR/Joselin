import {
  Archive,
  CalendarDays,
  CalendarPlus,
  House,
  Package,
  PackagePlus,
  Receipt,
  Search,
  ShoppingBag,
  Tags,
  Ticket,
  TicketPlus,
  UserPlus,
  Users,
  UserX,
  Wallet,
  ReceiptText,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox'
import { InputGroupAddon } from '@/components/ui/input-group'
import { paths } from '../lib/routes.ts'
import { matchesSearch } from '../lib/search.ts'

interface Section {
  label: string
  path: string
  Icon: typeof House
  /** Other words that find it. */
  keywords: string
}

const SECTIONS: Section[] = [
  { label: 'Inicio', path: paths.home, Icon: House, keywords: 'resumen portada' },
  {
    label: 'Lista de productos',
    path: paths.products,
    Icon: Package,
    keywords: 'inventario stock buscar filtrar',
  },
  {
    label: 'Añadir producto',
    path: paths.newProduct,
    Icon: PackagePlus,
    keywords: 'agregar nuevo crear inventario',
  },
  {
    label: 'Desactivados',
    path: paths.inactiveProducts,
    Icon: Archive,
    keywords: 'productos desactivados reactivar inventario',
  },
  {
    label: 'Categorías',
    path: paths.categories,
    Icon: Tags,
    keywords: 'categorias tipos grupos productos inventario',
  },
  {
    label: 'Lista de clientes',
    path: paths.customers,
    Icon: Users,
    keywords: 'clientes clientas compradores buscar',
  },
  {
    label: 'Añadir cliente',
    path: paths.newCustomer,
    Icon: UserPlus,
    keywords: 'agregar nuevo crear clientes clientas',
  },
  {
    label: 'Clientes desactivados',
    path: paths.inactiveCustomers,
    Icon: UserX,
    keywords: 'desactivados reactivar clientes clientas',
  },
  {
    label: 'Lista de ventas',
    path: paths.sales,
    Icon: Receipt,
    keywords: 'ventas historial vendido buscar',
  },
  {
    label: 'Nueva venta',
    path: paths.newSale,
    Icon: ShoppingBag,
    keywords: 'vender registrar venta agregar',
  },
  {
    label: 'Reuniones',
    path: paths.meetings,
    Icon: CalendarDays,
    keywords: 'recordatorios agenda citas reunion',
  },
  {
    label: 'Nueva reunión',
    path: paths.newMeeting,
    Icon: CalendarPlus,
    keywords: 'recordatorios agregar crear agenda cita reunion',
  },
  {
    label: 'Pagos',
    path: paths.payments,
    Icon: Wallet,
    keywords: 'recordatorios pagar natura esika pedidos deudas',
  },
  {
    label: 'Nuevo pago',
    path: paths.newPayment,
    Icon: ReceiptText,
    keywords: 'recordatorios agregar crear pagar natura esika pedido',
  },
  {
    label: 'Lista de sorteos',
    path: paths.raffles,
    Icon: Ticket,
    keywords: 'sorteo sorteos rifa ruleta azar ganador',
  },
  {
    label: 'Nuevo sorteo',
    path: paths.newRaffle,
    Icon: TicketPlus,
    keywords: 'sorteo sorteos rifa ruleta azar ganador crear agregar',
  },
]

/** Search box of the top bar: finds a section of the app and opens it. */
function QuickNav() {
  const navigate = useNavigate()
  const [text, setText] = useState('')

  return (
    <Combobox<Section>
      items={SECTIONS}
      // Nothing stays selected: choosing a section only opens it.
      value={null}
      onValueChange={(section) => {
        if (!section) return
        setText('')
        navigate(section.path)
      }}
      inputValue={text}
      onInputValueChange={setText}
      itemToStringLabel={(section) => section.label}
      filter={(section, query) =>
        matchesSearch(`${section.label} ${section.keywords}`, query)
      }
      autoHighlight
    >
      <ComboboxInput
        aria-label="Ir a una sección"
        placeholder="Ir a…"
        showTrigger={false}
        className="h-11 w-full max-w-md rounded-full bg-background"
      >
        <InputGroupAddon align="inline-start" className="pl-3.5">
          <Search aria-hidden="true" />
        </InputGroupAddon>
      </ComboboxInput>
      <ComboboxContent className="min-w-64">
        <ComboboxEmpty>No hay secciones con ese nombre.</ComboboxEmpty>
        <ComboboxList>
          {(section: Section) => (
            <ComboboxItem key={section.path} value={section}>
              <section.Icon aria-hidden="true" className="text-primary" />
              {section.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

export default QuickNav
