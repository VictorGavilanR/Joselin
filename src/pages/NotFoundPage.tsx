import { Link } from 'react-router'
import { secondaryLinkClass } from '../components/classNames.ts'
import { paths } from '../lib/routes.ts'

function NotFoundPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold text-primary">Página no encontrada</h1>
      <p>La dirección que abriste no existe.</p>
      <Link to={paths.home} className={secondaryLinkClass}>
        Ir a Inicio
      </Link>
    </>
  )
}

export default NotFoundPage
