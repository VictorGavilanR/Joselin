import { Copy, MapPin, MessageCircle, Navigation, Phone, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface ContactLink {
  label: string
  icon: LucideIcon
  href: string
  /** Opens in a new tab: web pages, not `tel:` links. */
  isExternal?: boolean
}

interface ContactMenuProps {
  /** The phone or address, shown as the trigger's text. */
  value: string
  icon: LucideIcon
  /** Read in the button's name, e.g. "Dirección de «Ana»". */
  description: string
  links: ContactLink[]
  copyLabel: string
  copiedMessage: string
  copyFailedMessage: string
}

async function copyText(text: string, copied: string, failed: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(copied)
  } catch {
    toast.error(failed)
  }
}

/**
 * A phone or address shown as text that opens a menu: links that use it
 * (call, map…) and "Copiar". On a phone the links open the app when installed.
 */
function ContactMenu({
  value,
  icon: Icon,
  description,
  links,
  copyLabel,
  copiedMessage,
  copyFailedMessage,
}: ContactMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${description}: ${value}. Ver opciones`}
        className="-mx-1 inline-flex min-h-11 items-center gap-1.5 rounded-sm px-1 text-left text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:text-foreground"
      >
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        <span className="wrap-anywhere tabular-nums">{value}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-auto min-w-56">
        {links.map(({ label, icon: LinkIcon, href, isExternal }) => (
          <DropdownMenuItem
            key={label}
            render={
              isExternal ? (
                <a href={href} target="_blank" rel="noopener noreferrer" />
              ) : (
                <a href={href} />
              )
            }
          >
            <LinkIcon aria-hidden="true" />
            {label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem onClick={() => void copyText(value, copiedMessage, copyFailedMessage)}>
          <Copy aria-hidden="true" />
          {copyLabel}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface OwnedValueProps {
  value: string
  /** Whose phone or address it is, read in the button's name. */
  ownerName: string
}

export function AddressMenu({ value, ownerName }: OwnedValueProps) {
  const query = encodeURIComponent(value)
  return (
    <ContactMenu
      value={value}
      icon={MapPin}
      description={`Dirección de «${ownerName}»`}
      links={[
        {
          label: 'Abrir en Google Maps',
          icon: MapPin,
          href: `https://www.google.com/maps/search/?api=1&query=${query}`,
          isExternal: true,
        },
        {
          label: 'Abrir en Waze',
          icon: Navigation,
          href: `https://waze.com/ul?q=${query}&navigate=yes`,
          isExternal: true,
        },
      ]}
      copyLabel="Copiar dirección"
      copiedMessage="Dirección copiada"
      copyFailedMessage="No se pudo copiar la dirección."
    />
  )
}

/**
 * The phone's digits with Chile's country code, as `tel:` and WhatsApp need
 * them. Saved phones are "+569 12345678"; older ones may lack the prefix.
 */
function internationalDigits(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 8) return `569${digits}`
  if (digits.length === 9 && digits.startsWith('9')) return `56${digits}`
  return digits
}

export function PhoneMenu({ value, ownerName }: OwnedValueProps) {
  const digits = internationalDigits(value)
  return (
    <ContactMenu
      value={value}
      icon={Phone}
      description={`Teléfono de «${ownerName}»`}
      links={[
        { label: 'Llamar', icon: Phone, href: `tel:+${digits}` },
        {
          label: 'Escribir por WhatsApp',
          icon: MessageCircle,
          href: `https://wa.me/${digits}`,
          isExternal: true,
        },
      ]}
      copyLabel="Copiar teléfono"
      copiedMessage="Teléfono copiado"
      copyFailedMessage="No se pudo copiar el teléfono."
    />
  )
}
