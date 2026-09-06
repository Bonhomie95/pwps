import { Link } from 'react-router-dom'
import PageMeta from '../components/ui/PageMeta'

export default function NotFoundPage() {
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center text-center">
      <PageMeta title="Page not found" />
      <p className="eyebrow">404</p>
      <h1 className="display mt-4 text-5xl md:text-7xl">This page doesn&apos;t exist</h1>
      <span className="gold-line mx-auto" />
      <p className="mt-2 max-w-md text-[15px] text-subtle">
        The link may be out of date. Try the portfolio, or book a session directly.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn btn-gold">
          Back home
        </Link>
        <Link to="/gallery" className="btn btn-ghost">
          View portfolio
        </Link>
      </div>
    </div>
  )
}
