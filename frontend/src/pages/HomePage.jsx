// src/pages/HomePage.jsx
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Camera, Play, Star } from 'lucide-react'
import { galleryAPI, serviceAPI } from '../lib/api'
import HeroShot from '../components/home/HeroShot'
import PageMeta from '../components/ui/PageMeta'
import StudioClip from '../components/ui/StudioClip'

const fadeUp = { hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0 } }
const stagger = { show: { transition: { staggerChildren: 0.12 } } }

const STATS = [
  ['500+', 'Shoots Completed'],
  ['12+', 'Service Categories'],
  ['100%', 'Client Satisfaction'],
  ['1', 'Private Jet Studio Set'],
]

/** Heading with the final word set in italic gold. */
function SplitHeading({ lead, accent }) {
  return (
    <h2 className="display text-[clamp(2.25rem,5vw,3.75rem)]">
      {lead} <em className="not-italic text-gold italic">{accent}</em>
    </h2>
  )
}

export default function HomePage() {
  const navigate = useNavigate()

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: galleryAPI.getCategories,
  })
  const { data: featuredData } = useQuery({
    queryKey: ['featured-media'],
    queryFn: galleryAPI.getFeatured,
  })
  const { data: servicesData } = useQuery({
    queryKey: ['services'],
    queryFn: serviceAPI.getAll,
  })

  const categories = categoriesData?.categories ?? []
  const featured = featuredData?.media ?? []
  const services = servicesData?.services?.slice(0, 6) ?? []

  // The hero ends on a featured model photo, or any featured photo if there isn't one.
  const photos = featured.filter((item) => item.type === 'IMAGE')
  const heroPhoto = photos.find((item) => item.category?.slug?.includes('model')) ?? photos[0]

  return (
    <div>
      <PageMeta description="Lagos' premier photography studio. Wedding, model, birthday, corporate and editorial shoots — plus Lagos' only private jet interior set. Book online." />

      {/* ── HERO ── */}
      <section className="relative flex min-h-screen items-center overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#060606_0%,#0d0d0d_40%,#1a1208_100%)]" />
        <HeroShot photo={heroPhoto} />

        <div className="container-page relative z-10 pb-20 pt-[42svh] lg:pb-12 lg:pt-30">
          <motion.div variants={stagger} initial="hidden" animate="show">
            <motion.div variants={fadeUp} className="mb-4 lg:mb-6">
              <span className="eyebrow inline-block rounded-sm border border-gold/30 px-4 py-1.5">
                Lagos Premier Photography Studio
              </span>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              className="display mb-4 text-[clamp(2rem,10.4vw,3.25rem)] sm:text-[8vw] lg:mb-6 lg:text-[clamp(4rem,6.2vw,6rem)]"
            >
              Where Every
              <br />
              <em className="not-italic text-gold italic">Moment</em>{' '}
              <br className="hidden lg:block" />
              Becomes Art
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="mb-7 max-w-xl leading-relaxed text-subtle sm:text-lg lg:mb-10 lg:max-w-[46%]"
            >
              Award-winning photography studio featuring Lagos&apos; only Private Jet interior set.
              From weddings to model shoots — we craft visual stories that last forever.
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-wrap gap-4">
              <Link to="/book" className="btn btn-gold">
                Book a Shoot <ArrowRight size={16} />
              </Link>
              <Link to="/gallery" className="btn btn-outline">
                View Portfolio
              </Link>
            </motion.div>

            <motion.dl
              variants={fadeUp}
              className="mt-16 flex flex-wrap gap-x-12 gap-y-8 border-t border-line pt-10 lg:mt-12 lg:w-fit lg:pt-8"
            >
              {STATS.map(([value, label]) => (
                <div key={label}>
                  <dt className="sr-only">{label}</dt>
                  <dd>
                    <p className="font-display text-4xl font-light text-gold">{value}</p>
                    <p className="text-xs text-subtle">{label}</p>
                  </dd>
                </div>
              ))}
            </motion.dl>
          </motion.div>
        </div>
      </section>

      {/* ── FEATURED WORK ── */}
      {featured.length > 0 && (
        <section className="section bg-surface">
          <div className="container-page">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <SplitHeading lead="Featured" accent="Works" />
              <Link to="/gallery" className="btn btn-ghost btn-sm">
                View All <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-2.5">
              {featured.slice(0, 9).map((item, index) => (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => navigate('/gallery')}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.05 }}
                  className={`group relative overflow-hidden rounded-sm ${
                    index % 5 === 0 ? 'aspect-4/5' : 'aspect-3/4'
                  }`}
                >
                  <img
                    src={item.thumbnailUrl || item.url}
                    alt={item.altText || item.caption || 'Studio work'}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {item.type === 'VIDEO' && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <span className="flex size-11 items-center justify-center rounded-full bg-gold/90">
                        <Play size={16} className="fill-ink text-ink" />
                      </span>
                    </span>
                  )}
                </motion.button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── SERVICES ── */}
      <section className="section">
        <div className="container-page">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <SplitHeading lead="Our" accent="Services" />
            <Link to="/services" className="btn btn-ghost btn-sm">
              All Services <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-0.5">
            {services.map((service, index) => (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.07 }}
              >
                <Link
                  to={
                    service.packages?.length
                      ? `/services/${service.slug}`
                      : `/book?service=${service.id}`
                  }
                  className="flex h-full flex-col border border-line bg-surface px-8 py-7 transition-colors hover:border-gold hover:bg-surface-2"
                >
                  <p className="mb-2.5 text-[11px] uppercase tracking-[0.1em] text-gold">
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <h3 className="mb-2.5 font-display text-[22px]">{service.name}</h3>
                  <p className="mb-4 flex-1 text-[13px] leading-relaxed text-subtle">
                    {service.description}
                  </p>
                  <p className="flex items-center gap-2 text-[13px] text-gold">
                    {service.packages?.length ? 'View packages' : 'Book now'}{' '}
                    <ArrowRight size={14} aria-hidden="true" />
                  </p>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── INSIDE THE STUDIO ── */}
      <section className="section pt-0 md:pt-0">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2">
          <div>
            <SplitHeading lead="Inside the" accent="Studio" />
            <p className="mb-8 mt-5 max-w-md text-base leading-relaxed text-subtle">
              Glowing walls, a frame of coloured pampas grass, a golden throne. Take a quick look
              around before you book.
            </p>
            <Link to="/about" className="btn btn-outline">
              About the Studio
            </Link>
          </div>
          <StudioClip
            name="studio-tour"
            label="Short tour of the studio: a large softbox beside lit alcoves, a wall shaped like a sunset over clouds, a frame of pampas grass under a woven lamp, and a golden throne against red drapes"
            className="mx-auto aspect-9/16 max-w-80"
          />
        </div>
      </section>

      {/* ── PRIVATE JET ── */}
      <section className="border-y border-line bg-surface py-20">
        <div className="container-page">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mx-auto max-w-2xl text-center"
          >
            <Star size={24} className="mx-auto mb-4 text-gold" aria-hidden="true" />
            <h2 className="display mb-4 text-[clamp(2rem,5vw,3.5rem)]">
              Lagos&apos; Only <em className="not-italic text-gold italic">Private Jet</em> Studio Set
            </h2>
            <p className="mb-8 text-base leading-relaxed text-subtle">
              Step aboard our iconic Private Jet interior — fully dressed with premium props, ambient
              lighting rigs, and the most exclusive studio backdrop in Nigeria.
            </p>
            <Link to="/book" className="btn btn-gold">
              Book the Jet Set <ArrowRight size={16} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── CATEGORIES ── */}
      {categories.length > 0 && (
        <section className="section">
          <div className="container-page">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <SplitHeading lead="Browse the" accent="Gallery" />
              <Link to="/gallery" className="btn btn-ghost btn-sm">
                Full Gallery <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] gap-3.5">
              {categories.map((category, index) => (
                <motion.div
                  key={category.id}
                  initial={{ opacity: 0, scale: 0.96 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Link
                    to={`/gallery/${category.slug}`}
                    className="group relative block aspect-4/3 w-full overflow-hidden rounded-sm"
                  >
                    {category.coverImage ? (
                      <img
                        src={category.coverImage}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <span className="flex size-full items-center justify-center bg-surface-3">
                        <Camera size={32} className="text-line-strong" aria-hidden="true" />
                      </span>
                    )}
                    <span className="absolute inset-0 bg-linear-to-b from-transparent from-40% to-black/80" />
                    <span className="absolute inset-x-0 bottom-0 p-3.5 text-left">
                      <span className="block font-display text-lg text-cream">{category.name}</span>
                      <span className="mt-0.5 block text-[11px] text-cream/55">
                        {category.mediaCount ?? 0} works
                      </span>
                    </span>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── FINAL CTA ── */}
      <section className="bg-[linear-gradient(135deg,#0d0d0d_0%,#1a1208_50%,#0d0d0d_100%)] py-25">
        <div className="container-page text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <Camera size={28} className="mx-auto mb-5 text-gold" aria-hidden="true" />
            <h2 className="display mb-4 text-[clamp(2.5rem,6vw,4.5rem)]">
              Ready to Create
              <br />
              <em className="not-italic text-gold italic">Something Iconic?</em>
            </h2>
            <p className="mx-auto mb-10 max-w-md text-base leading-relaxed text-subtle">
              Book your session today. Pick your date, choose your service, and let us handle the rest.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/book" className="btn btn-gold">
                Book Now <ArrowRight size={16} />
              </Link>
              <Link to="/contact" className="btn btn-outline">
                Get in Touch
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
