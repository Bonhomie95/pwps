// src/pages/ServicesPage.jsx
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { serviceAPI } from '../lib/api'
import { naira } from '../lib/format'
import PageMeta from '../components/ui/PageMeta'
import { PageLoader } from '../components/ui/Spinner'

export default function ServicesPage() {
  const { data, isPending } = useQuery({ queryKey: ['services'], queryFn: serviceAPI.getAll })
  const services = data?.services ?? []

  return (
    <div className="pt-25">
      <PageMeta
        title="Services & Pricing"
        description="Wedding, pre-wedding, model, corporate, maternity, graduation and editorial photography in Lagos. See starting prices and book a session online."
      />

      <section className="section-sm">
        <div className="container-page">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="badge badge-gold mb-4">What We Offer</span>
            <h1 className="display mb-4 text-[clamp(2.5rem,6vw,4.5rem)]">
              Our <em className="not-italic text-gold italic">Services</em>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-subtle">
              Every session crafted with precision, passion, and artistry. Pick a category to compare
              its packages and book the one that suits you.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container-page">
          {isPending ? (
            <PageLoader label="Loading services…" />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] gap-0.5">
              {services.map((service, index) => (
                <motion.article
                  key={service.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.06 }}
                  className="flex flex-col border border-line bg-surface p-8 transition-colors hover:border-gold hover:bg-surface-2"
                >
                  <p className="mb-3 text-[11px] uppercase tracking-[0.15em] text-gold">
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <h2 className="mb-3 font-display text-[26px]">{service.name}</h2>
                  <p className="mb-6 flex-1 text-[13px] leading-relaxed text-subtle">
                    {service.description}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                    <div>
                      <p className="mb-0.5 text-[11px] text-muted">Starting from</p>
                      <p className="text-xl font-medium text-gold">{naira(service.basePrice)}</p>
                    </div>
                    {service.packages?.length ? (
                      <Link to={`/services/${service.slug}`} className="btn btn-gold btn-sm">
                        View Packages <ArrowRight size={14} />
                      </Link>
                    ) : (
                      <Link to={`/book?service=${service.id}`} className="btn btn-gold btn-sm">
                        Book Now <ArrowRight size={14} />
                      </Link>
                    )}
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-line bg-surface py-20">
        <div className="container-page text-center">
          <h2 className="display mb-3 text-4xl">Not sure what you need?</h2>
          <p className="mx-auto mb-7 max-w-md text-[15px] text-subtle">
            Send us a message and we&apos;ll help you choose the perfect package.
          </p>
          <Link to="/contact" className="btn btn-outline">
            Get in Touch
          </Link>
        </div>
      </section>
    </div>
  )
}
