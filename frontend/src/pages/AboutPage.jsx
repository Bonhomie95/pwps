// src/pages/AboutPage.jsx
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Award, Camera, Star, Users } from 'lucide-react'
import PageMeta from '../components/ui/PageMeta'
import StudioClip from '../components/ui/StudioClip'

const SETS = [
  ['pampas-wall', 'Pampas grass in several colours, in a lit frame under a woven lamp'],
  ['sunset-wall', 'Wall shaped like a red sunset over clouds, outlined in light'],
  ['alcove-wall', 'Lilac wall with lit alcoves holding gold ornaments'],
  ['halo-wall', 'Round textured wall panel with light glowing behind it'],
]

const JET_FEATURES = [
  'Leather cabin seating',
  'Authentic overhead panels',
  'Porthole window lighting',
  'Removable prop luggage',
  'Full aisle walkway',
  'Custom ambient lighting',
]

const VALUES = [
  {
    icon: Camera,
    title: 'Technical Mastery',
    body: 'Every camera angle, every lighting setup, every edit — executed with professional precision.',
  },
  {
    icon: Star,
    title: 'Artistic Vision',
    body: "We don't just document moments. We craft images that tell a story and evoke emotion.",
  },
  {
    icon: Users,
    title: 'Client Experience',
    body: 'From booking to delivery, your experience with us is as premium as the final product.',
  },
  {
    icon: Award,
    title: 'Studio Quality',
    body: 'World-class equipment, premium sets, and a curated space built for extraordinary results.',
  },
]

export default function AboutPage() {
  return (
    <div className="pt-25">
      <PageMeta
        title="About the Studio"
        description="Prince White Photography Studio is a full-scale Lagos content house with multiple themed sets, professional lighting, and Nigeria's iconic private jet interior set."
      />

      <section className="section-sm">
        <div className="container-page">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="badge badge-gold mb-4">Our Story</span>
            <h1 className="display max-w-3xl text-[clamp(2.5rem,6vw,5rem)]">
              A Studio Built for <em className="not-italic text-gold italic">Excellence</em>
            </h1>
          </motion.div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container-page">
          <div className="grid items-center gap-16 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <div className="grid grid-cols-2 gap-3">
                {SETS.map(([name, label]) => (
                  <StudioClip key={name} name={name} label={label} className="aspect-4/5" />
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="display mb-5 text-4xl">Prince White Photography Studio</h2>
              <p className="mb-4 text-[15px] leading-loose text-subtle">
                Founded with a vision to redefine visual storytelling in Lagos, Prince White
                Photography Studio has grown into one of Nigeria&apos;s most sought-after photography
                and content creation spaces.
              </p>
              <p className="mb-6 text-[15px] leading-loose text-subtle">
                Our studio is more than a set — it&apos;s a full-scale content house equipped with
                multiple themed sets, professional lighting rigs, and a team obsessed with perfection.
              </p>
              <span className="gold-line" />
              <p className="text-[15px] leading-loose text-subtle">
                Every shoot we do is approached with the same intensity: meticulous attention to
                light, composition, and the unique story of every client we work with.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Private jet set */}
      <section className="border-y border-line bg-surface py-20">
        <div className="container-page">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mx-auto mb-15 max-w-2xl text-center"
          >
            <Star size={28} className="mx-auto mb-4 text-gold" aria-hidden="true" />
            <h2 className="display mb-4 text-[clamp(2rem,5vw,3.5rem)]">
              The Signature <em className="not-italic text-gold italic">Private Jet Set</em>
            </h2>
            <p className="text-base leading-relaxed text-subtle">
              Nigeria&apos;s most iconic studio set. A meticulously recreated private jet interior —
              complete with plush leather seating, overhead panels, porthole windows, and ambient
              lighting — available for photography, music videos, content creation, and brand shoots.
            </p>
          </motion.div>

          <ul className="grid grid-cols-1 gap-0.5 sm:grid-cols-2 lg:grid-cols-3">
            {JET_FEATURES.map((feature, index) => (
              <motion.li
                key={feature}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
                className="border border-line bg-surface-2 p-6 text-center text-[13px] uppercase tracking-[0.08em] text-gold"
              >
                {feature}
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {/* Values */}
      <section className="section">
        <div className="container-page">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="display mb-12 text-[clamp(2rem,4vw,3.25rem)]"
          >
            What We Stand For
          </motion.h2>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] gap-0.5">
            {VALUES.map(({ icon: Icon, title, body }) => (
              <div key={title} className="border border-line bg-surface p-8">
                <Icon size={24} className="mb-4 text-gold" aria-hidden="true" />
                <h3 className="mb-2.5 font-display text-[22px]">{title}</h3>
                <p className="text-[13px] leading-relaxed text-subtle">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 text-center">
        <div className="container-page">
          <h2 className="display mb-4 text-4xl">Ready to Work Together?</h2>
          <p className="mx-auto mb-8 max-w-md text-[15px] text-subtle">
            Book your session or reach out with any questions. We&apos;d love to create something
            iconic with you.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/book" className="btn btn-gold">
              Book a Shoot <ArrowRight size={14} />
            </Link>
            <Link to="/contact" className="btn btn-outline">
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
