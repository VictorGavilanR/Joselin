import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  /** Shown before the title, such as a photo. */
  media?: ReactNode
  /** Line under the title. */
  detail?: ReactNode
  /** Main action of the page. */
  children?: ReactNode
}

function PageHeader({ title, media, detail, children }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        {media}
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{title}</h1>
          {detail && <p className="text-muted-foreground first-letter:uppercase">{detail}</p>}
        </div>
      </div>
      {children}
    </div>
  )
}

export default PageHeader
