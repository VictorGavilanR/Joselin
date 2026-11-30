import { SearchX } from 'lucide-react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyMedia } from '@/components/ui/empty'
import { cn } from '@/lib/utils'

interface NotFoundStateProps {
  title: string
  message: string
  to: string
  action: string
}

function NotFoundState({ title, message, to, action }: NotFoundStateProps) {
  return (
    <Empty className="flex-none border border-secondary bg-card px-6 py-14">
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-14 rounded-full text-primary">
          <SearchX aria-hidden="true" />
        </EmptyMedia>
        <h1 className="font-heading text-2xl font-semibold">{title}</h1>
        <p className="text-base text-muted-foreground">{message}</p>
      </EmptyHeader>
      <EmptyContent>
        <Link to={to} className={cn(buttonVariants({ variant: 'outline' }))}>
          {action}
        </Link>
      </EmptyContent>
    </Empty>
  )
}

export default NotFoundState
