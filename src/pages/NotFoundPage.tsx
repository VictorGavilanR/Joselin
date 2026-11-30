import NotFoundState from '../components/NotFoundState.tsx'
import { paths } from '../lib/routes.ts'

function NotFoundPage() {
  return (
    <NotFoundState
      title="Página no encontrada"
      message="La dirección que abriste no existe."
      to={paths.home}
      action="Ir a Inicio"
    />
  )
}

export default NotFoundPage
