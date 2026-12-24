// src/pages/ServicePage.jsx — one service category and its packages.
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { apiErrorMessage, serviceAPI } from '../lib/api'
import { naira } from '../lib/format'
import PackageGrid from '../components/services/PackageGrid'
import PageMeta from '../components/ui/PageMeta'
import EmptyState from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import { PageLoader } from '../components/ui/Spinner'

export default function ServicePage() {
  const { slug } = useParams()

  // Read from the shared services list, so arriving from another page is instant.
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['services'],
    queryFn: serviceAPI.getAll,
  })
  const service = data?.services.find((s) => s.slug === slug)
  const packages = service?.packages ?? []

  if (isPending) return <PageLoader label="Loading packages…" />

  if (!service) {
    return (
      <div className="container-page py-40">
        {error ? (
          <ErrorState message={apiErrorMessage(error)} onRetry={refetch} />
        ) : (
          <EmptyState
            title="Service not found"
            description="It may have been renamed or is no longer offered."
            action={
              <Link to="/services" className="btn btn-gold btn-sm">
                See all services
              </Link>
            }
          />
        )}
      </div>
    )
  }

  return (
    <div className="pt-25">
      <PageMeta title={service.name} description={service.description} />

      <div className="container-page pb-20">
        <motion.header
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 pt-10"
        >
          <Link
            to="/services"
            className="link-muted mb-6 inline-flex items-center gap-2 py-2 text-[13px]"
          >
            <ArrowLeft size={14} aria-hidden="true" /> All services
          </Link>
          <h1 className="display mb-4 text-[clamp(2.5rem,6vw,4.5rem)]">{service.name}</h1>
          <p className="max-w-xl text-base leading-relaxed text-subtle">{service.description}</p>
        </motion.header>

        {packages.length > 0 ? (
          <section>
            <h2 className="mb-6 font-display text-[28px]">Compare packages</h2>
            <PackageGrid
              packages={packages}
              className="lg:grid-cols-[repeat(auto-fit,minmax(13.5rem,1fr))]"
              action={(pkg) => (
                <Link
                  to={`/book?service=${service.id}&package=${pkg.id}`}
                  className="btn btn-outline w-full !px-4"
                >
                  Choose {pkg.name}
                </Link>
              )}
            />
          </section>
        ) : (
          <div className="flex flex-wrap items-center gap-8 border-t border-line pt-8">
            <div>
              <p className="mb-0.5 text-[13px] text-subtle">Starting from</p>
              <p className="text-2xl font-medium text-gold">{naira(service.basePrice)}</p>
            </div>
            <Link to={`/book?service=${service.id}`} className="btn btn-gold">
              Book Now <ArrowRight size={16} />
            </Link>
          </div>
        )}

        <p className="mt-12 text-sm text-subtle">
          Need something different?{' '}
          <Link to="/contact" className="text-gold underline-offset-4 hover:underline">
            Tell us what you have in mind
          </Link>
        </p>
      </div>
    </div>
  )
}
