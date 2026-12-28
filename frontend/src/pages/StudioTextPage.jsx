// src/pages/StudioTextPage.jsx — the FAQ and the studio policies.
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MessageCircle, Plus } from 'lucide-react'
import { apiErrorMessage } from '../lib/api'
import { savedItems, STUDIO_PAGES } from '../lib/studioPages'
import { studioQuery, useStudio } from '../lib/useStudio'
import { whatsappLink } from '../lib/whatsapp'
import ErrorState from '../components/ui/ErrorState'
import PageMeta from '../components/ui/PageMeta'
import { PageLoader } from '../components/ui/Spinner'

export default function StudioTextPage({ page }) {
  const { settingKey, name, badge, title, description, items: defaults } = STUDIO_PAGES[page]
  const { data, isPending, error, refetch } = useQuery(studioQuery)
  const { whatsapp } = useStudio()

  const askUs = (about) => (
    <a
      href={whatsappLink(whatsapp, `Hello, I have a question about: ${about}`)}
      target="_blank"
      rel="noreferrer noopener"
      className="text-gold underline-offset-4 hover:underline"
    >
      Ask us on WhatsApp
    </a>
  )

  const answer = (item) =>
    item.text ? (
      <p className="whitespace-pre-line text-[15px] leading-relaxed text-subtle">{item.text}</p>
    ) : (
      <p className="text-[15px] leading-relaxed text-subtle">
        {whatsapp ? askUs(item.title) : <Link to="/contact" className="text-gold">Ask us</Link>} and
        we&apos;ll tell you before you book.
      </p>
    )

  return (
    <div className="pt-25">
      <PageMeta title={name} description={description} />

      <div className="container-page max-w-3xl pb-24">
        <motion.header
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 pt-10"
        >
          <span className="badge badge-gold mb-4">{badge}</span>
          <h1 className="display text-[clamp(2.5rem,6vw,4.5rem)]">
            {title[0]} <em className="not-italic text-gold italic">{title[1]}</em>
          </h1>
        </motion.header>

        {/* The studio's own words may differ from the ones built in, so wait for them. */}
        {isPending ? (
          <PageLoader label="Loading…" />
        ) : error ? (
          <ErrorState message={apiErrorMessage(error)} onRetry={refetch} />
        ) : (
          (savedItems(data.settings[settingKey]) ?? defaults).map((item) =>
            page === 'faq' ? (
              <details key={item.title} className="group border-b border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 transition-colors hover:text-gold [&::-webkit-details-marker]:hidden">
                  <h2 className="text-xl">{item.title}</h2>
                  <Plus
                    size={18}
                    aria-hidden="true"
                    className="shrink-0 text-gold transition-transform duration-200 group-open:rotate-45"
                  />
                </summary>
                <div className="pb-6 pr-10">{answer(item)}</div>
              </details>
            ) : (
              <section key={item.title} className="border-t border-line py-8">
                <h2 className="mb-3 text-[26px]">{item.title}</h2>
                {answer(item)}
              </section>
            ),
          )
        )}

        <div className="panel mt-12 flex flex-wrap items-center justify-between gap-5 p-6">
          <p className="font-display text-xl">Something else on your mind?</p>
          <div className="flex flex-wrap gap-3">
            {whatsapp && (
              <a
                href={whatsappLink(whatsapp, 'Hello, I have a question.')}
                target="_blank"
                rel="noreferrer noopener"
                className="btn btn-outline btn-sm min-h-11"
              >
                <MessageCircle size={14} aria-hidden="true" /> Ask on WhatsApp
              </a>
            )}
            <Link to="/book" className="btn btn-gold btn-sm min-h-11">
              Book a Shoot
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
