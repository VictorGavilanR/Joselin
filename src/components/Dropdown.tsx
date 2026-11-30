import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { iconButtonClass } from './classNames.ts'

interface DropdownProps {
  /** Accessible name of the icon button. */
  label: string
  /** Accessible name of the panel. */
  title: string
  icon: ReactNode
  /** `close` returns the focus to the button. */
  children: (close: () => void) => ReactNode
}

/**
 * Icon button with a panel. It closes with Escape, with a click outside and
 * when the focus moves elsewhere. The panel is placed against the nearest
 * positioned ancestor, so it stays inside narrow screens.
 */
function Dropdown({ label, title, icon, children }: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonId = useId()
  const panelId = useId()

  const close = useCallback(() => {
    setIsOpen(false)
    document.getElementById(buttonId)?.focus()
  }, [buttonId])

  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(event: PointerEvent) {
      if (!(event.target instanceof Node)) return
      if (!containerRef.current?.contains(event.target)) setIsOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, close])

  return (
    <div
      ref={containerRef}
      onBlur={(event) => {
        const next = event.relatedTarget
        if (next && !event.currentTarget.contains(next)) setIsOpen(false)
      }}
    >
      <button
        id={buttonId}
        type="button"
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={() => setIsOpen((current) => !current)}
        // `relative` places the badge some icons carry.
        className={`${iconButtonClass} relative`}
      >
        {icon}
      </button>

      {isOpen && (
        <div
          id={panelId}
          role="group"
          aria-label={title}
          className="absolute top-full right-3 flex max-h-[70dvh] w-80 max-w-[calc(100%-1.5rem)] flex-col gap-2 overflow-y-auto rounded-lg border border-secondary bg-white p-3 shadow-lg"
        >
          {children(close)}
        </div>
      )}
    </div>
  )
}

export default Dropdown
